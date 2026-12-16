# Two browsers play an online game against each other through the self-hosted server (needs Bun and a build).
# Checks: no script errors, and no message the server sends to a browser contains another player's hand or any library
# beyond what that player may see.   Usage: python3 tests/online.py [decisions]   (from the repository root)
# AI=1 adds a computer opponent; DEBUG=1 prints every step; PUB=folder serves another build (e.g. with test.html).
# CLOCK=8 sets 8 seconds per decision and checks that the computer steps in and the seat can be taken back.
import sys,json,os,subprocess,time,socket,re
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 120
HID='Face-down card'
s=socket.socket();s.bind(('127.0.0.1',0));port=s.getsockname()[1];s.close()
srv=subprocess.Popen(['bun','server/index.mjs'],env={**os.environ,**({'PUBLIC_DIR':os.environ['PUB']} if os.environ.get('PUB') else {}),'PORT':str(port),'HOST':'127.0.0.1','DECKS_REFRESH_HOURS':'0'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
url=f'http://127.0.0.1:{port}/'
for _ in range(100):
  try:socket.create_connection(('127.0.0.1',port),timeout=.2).close();break
  except OSError:time.sleep(.1)
bad=[];frames={};sent=[]
def watch(pg,who):
  frames[who]=[]
  def ws(w):
    w.on('framereceived',lambda f:frames[who].append(f if isinstance(f,str) else f.decode('utf8','replace')))
    w.on('framesent',lambda f:sent.append(who+' '+(f if isinstance(f,str) else '')[:200]))
  pg.on('websocket',ws)
  pg.on('pageerror',lambda e:bad.append(f'{who}: {e}'))
  pg.on('console',lambda m:bad.append(f'{who}: {m.text[:300]}') if m.type=='error' and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    A=b.new_page(viewport={'width':1300,'height':850});B=b.new_page(viewport={'width':1300,'height':850})
    for pg in (A,B):pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    watch(A,'A');watch(B,'B')
    A.goto(url);A.click('[data-a=ontab][data-k=online]');A.fill('#onn','Ann');A.click('[data-a=onnew]')
    A.wait_for_selector('#onlink');code=A.input_value('#onlink')[-6:]
    B.goto(url+'?table='+code);B.wait_for_selector('#onc');B.fill('#onn','Ben');B.click('[data-a=onjoin]')
    B.wait_for_selector('[data-a=onready]:not([disabled])');B.click('[data-a=onready]')
    if os.environ.get('AI'):A.click('[data-a=onaddai]');A.wait_for_selector('.onp li.ai')  # a computer opponent as well
    if os.environ.get('CLOCK'):  # a short time per decision (seconds): wait until it runs out for someone, then take the seat back
      A.evaluate("s=>{const e=document.querySelector('#clock');const o=document.createElement('option');o.value=s;o.textContent=s+' s';e.append(o);e.value=s;e.dispatchEvent(new Event('change',{bubbles:true}))}",os.environ['CLOCK'])
    A.wait_for_selector('[data-a=onstart]:not([disabled])');A.click('[data-a=onstart]')
    A.wait_for_selector('#netbar',timeout=30000);B.wait_for_selector('#netbar',timeout=30000)
    if os.environ.get('CLOCK'):
      pg=A.wait_for_selector('#netbar [data-a=netback]',timeout=60000) and A
      print('A: time ran out:',A.inner_text('#netbar').replace('\n',' '))
      A.click('#netbar [data-a=netback]');A.wait_for_selector('#netbar [data-a=netback]',state='detached',timeout=20000)
      print('A: seat taken back:',A.inner_text('#netbar').replace('\n',' '))
    done=0;idle=0;clicks=[]
    while done<N and idle<200:
      acted=False
      for who,pg in (('A',A),('B',B)):
        if pg.locator('.dlg').count():
          c=pg.locator('.dlg .c.ok:not(.pkd), .dlg .g .c:not(.pkd)')
          k=pg.locator('.dlg [data-a=pkok]:not([disabled]), .dlg [data-a=costok]:not([disabled])')
          try:
            mv=pg.locator('#pop [data-a=mv]:not([disabled]), #pop [data-a=srch]:not([disabled])')
            if mv.count():mv.first.click(timeout=1500);clicks.append(who+':'+mv.first.get_attribute('data-a') if mv.count() else who+':mv')
            elif k.count():k.first.click(timeout=1500);clicks.append(who+':confirm')
            elif c.count():c.first.click(position={'x':9,'y':7},timeout=1500);clicks.append(who+':dlgpick')
            else:pg.locator('.dlg [data-a=dclose], .dlg [data-a=cancel]').first.click(timeout=1500);clicks.append(who+':close')
            acted=True;done+=1
          except Exception:pass
          pg.wait_for_timeout(100);continue
        m=pg.locator('.mb:not([disabled])')
        if not m.count():
          # a choice of cards (discard, sacrifice, targets): pick the first one that is allowed
          if pg.locator('.mb[disabled]').count() and 'Waiting' not in pg.locator('.mb').first.inner_text():
            c=pg.locator('.det [data-a=mopt]:not([disabled]), .det [data-a=pkp]:not(.p), .hand .c.ok:not(.pkd), .fld .c.ok:not(.pkd), .foe .c.ok:not(.pkd)')
            if c.count():
              try:c.first.click(position={'x':9,'y':7},timeout=1500);clicks.append(who+':pick');acted=True;pg.wait_for_timeout(100)
              except Exception:pass
          continue
        a=m.first.get_attribute('data-a')
        if a in('noop','again'):continue
        if a=='end' and pg.locator('[data-a=cast]').count()==0:
          # try a land from hand first
          L=pg.locator('.hand .c.ok')
          if L.count():
            L.first.click(position={'x':9,'y':7});pg.wait_for_timeout(60)
            c=pg.locator('#pop [data-a=land]:not([disabled]), #pop [data-a=cast]:not([disabled])')
            if c.count():c.first.click();clicks.append(who+':play');done+=1;acted=True;pg.wait_for_timeout(150);continue
            pg.keyboard.press('Escape')
        try:m.first.click(timeout=1500);clicks.append(who+':'+a);done+=1;acted=True
        except Exception as e:pass
        pg.wait_for_timeout(80)
      if os.environ.get('DEBUG'):print(time.strftime('%X'),done,idle,clicks[-2:],flush=True)
      if not acted:idle+=1;A.wait_for_timeout(100)
      else:idle=0
      if 'over' in A.locator('#netbar').inner_text().lower():break
    print('decisions',done,'idle',idle,'|',' '.join(clicks[-12:]))
    if os.environ.get('DEBUG'):
      for pg in (A,B):print(pg.evaluate("()=>{const U=TT.U,G=TT.G;return JSON.stringify({dlgN:document.querySelectorAll('.dlg').length,mb:document.querySelector('.mb')?.outerHTML,sp:U.mode?.sp&&{z:U.mode.sp.z,L:U.mode.sp.L?.length,max:U.mode.sp.max,min:U.mode.sp.min},cx:G.cx,mode:U.mode&&{k:U.mode.k,t:U.mode.t?.id,f:U.mode.f},dlg:U.dlg,wait:U.wait,tr:G.players[TT.E('HU')].tr.map(t=>[t.id,t.n,t.f.op,t.f.a]),gy:G.players[TT.E('HU')].gy.map(i=>[i.id,i.k])}).slice(0,1500)}"))
    print('A bar:',A.locator('#netbar').inner_text()[:120]);print('B bar:',B.locator('#netbar').inner_text()[:120])
    d=os.environ.get('SHOTS','/tmp');A.screenshot(path=d+'/online_A.png');B.screenshot(path=d+'/online_B.png')
    b.close()
finally:
  srv.terminate()
# what each browser was sent
views={w:[json.loads(f) for f in F if f.startswith('{"t":"view"')] for w,F in frames.items()}
leaks=0
for w,V in views.items():
  for v in V:
    g=v['g'];me=v['seat']
    for q in g['players']:
      if q['i']!=me and any(c['k']!=HID for c in q['hand']):leaks+=1
      n=len(q['lib'])
      if q['i']!=me and any(c['k']!=HID for c in q['lib']):leaks+=1
      if q['i']==me:
        pk=(g.get('pk') or {}).get(str(me))
        shown=sum(c['k']!=HID for c in q['lib'])
        names=[c['k'] for c in q['lib'] if c['k']!=HID]
        # more than a few top cards only while searching, and then in name order, which says nothing about the order
        if pk!='all' and shown>max(pk if isinstance(pk,int) else 0,5) and sum(x.lower()<=y.lower() for x,y in zip(names,names[1:]))<.9*(len(names)-1):leaks+=1
print('views',{w:len(V) for w,V in views.items()},'leaks',leaks)
print('errors',bad[:5])
if os.environ.get('DEBUG'):
  print('\n'.join(sent[-8:]));print([f[:300] for f in frames['B'][-4:] if not f.startswith('{"t":"view"')])
sys.exit(1 if leaks or bad or not all(views.values()) else 0)
