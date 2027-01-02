# Two browsers play an online game against each other through the self-hosted server (needs Bun and a build).
# Checks: no script errors, and no message the server sends to a browser contains another player's hand or any library
# beyond what that player may see.   Usage: python3 tests/online.py [decisions]   (from the repository root)
# AI=1 adds a computer opponent; DEBUG=1 prints every step; PUB=folder serves another build (e.g. with test.html).
# PLAYERS=4 seats four browsers; RELOAD=30 reloads Ben's page after 30 decisions.
# SPECTATE=1 lets a third browser join the running game as a spectator.
# PHONE=1 gives Ben a phone-sized window.
# STOPS=1 sets stops and Moment! for every player and counts the halts.
# OPERATOR=1 lets the host set the table by hand (operator mode) before the game goes on.
# CLOCK=8 sets 8 seconds per decision and checks that the computer steps in and the seat can be taken back.
import sys,json,os,subprocess,time,socket,re
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 120
K=max(2,min(4,int(os.environ.get('PLAYERS','2'))));RELOAD=int(os.environ.get('RELOAD','0'));NAMES=dict(A='Ann',B='Ben',C='Cal',D='Dee')
HID='Face-down card'
s=socket.socket();s.bind(('127.0.0.1',0));port=s.getsockname()[1];s.close()
srv=subprocess.Popen(['bun','server/index.mjs'],env={**os.environ,**({'PUBLIC_DIR':os.environ['PUB']} if os.environ.get('PUB') else {}),'PORT':str(port),'HOST':'127.0.0.1','DECKS_REFRESH_HOURS':'0','ACCOUNTS':'off'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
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
    W='ABCD'[:K];PG={w:b.new_page(viewport={'width':390,'height':844} if os.environ.get('PHONE') and w=='B' else {'width':1300,'height':850},has_touch=bool(os.environ.get('PHONE')) and w=='B') for w in W};A=PG['A'];B=PG['B']
    for w,pg in PG.items():pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort());watch(pg,w)
    A.goto(url);A.click('[data-a=ontab][data-k=online]');A.fill('#onn','Ann');A.click('[data-a=onnew]')
    A.wait_for_selector('#onlink');code=A.input_value('#onlink')[-6:]
    for w in W[1:]:
      pg=PG[w];pg.goto(url+'?table='+code);pg.wait_for_selector('#onc');pg.fill('#onn',NAMES[w]);pg.click('[data-a=onjoin]')
      pg.wait_for_selector('[data-a=onready]:not([disabled])');pg.click('[data-a=onready]')
    if os.environ.get('AI'):A.click('[data-a=onaddai]');A.wait_for_selector('.onp li.ai')  # a computer opponent as well
    if os.environ.get('CLOCK'):  # a short time per decision (seconds): wait until it runs out for someone, then take the seat back
      A.evaluate("s=>{const e=document.querySelector('#clock');const o=document.createElement('option');o.value=s;o.textContent=s+' s';e.append(o);e.value=s;e.dispatchEvent(new Event('change',{bubbles:true}))}",os.environ['CLOCK'])
    A.wait_for_selector('[data-a=onstart]:not([disabled])');A.click('[data-a=onstart]')
    for pg in PG.values():pg.wait_for_selector('#netbar',timeout=30000)
    if os.environ.get('SPECTATE'):  # someone joins the running game and watches
      S=b.new_page(viewport={'width':1300,'height':850});S.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort());watch(S,'S')
      S.goto(url+'?table='+code);S.wait_for_selector('#onc');S.fill('#onn','Sue');S.click('[data-a=onjoin]')
      try:S.wait_for_selector('#netbar:has-text("watching")',timeout=20000);print('S:',S.inner_text('#netbar')[:100].replace('\n',' '))
      except Exception as e:bad.append('spectator: '+str(e)[:150])
    # table chat: Ann writes, Ben sees an unread mark and reads it
    A.click('#netbar [data-a=chtoggle]');A.fill('#chatp .chin','Good luck, have fun');A.press('#chatp .chin','Enter')
    try:
      B.wait_for_selector('#netbar [data-a=chtoggle] .tag',timeout=10000);B.click('#netbar [data-a=chtoggle]')
      B.wait_for_selector('#chatp .chl:has-text("Good luck, have fun")',timeout=5000)
    except Exception as e:bad.append('chat: '+str(e)[:200])
    A.click('#netbar [data-a=chtoggle]');B.click('#netbar [data-a=chtoggle]')
    # opening hands: everyone is asked at the same time, and a mulligan of one leaves the others' choice alone
    if not os.environ.get('CLOCK'):
      for w in W:
        try:PG[w].wait_for_selector('[data-a=keep]:not([disabled])',timeout=8000)
        except Exception:bad.append('opening hand: '+w+' is not asked with the others')
      B.click('[data-a=mull]')
      try:B.wait_for_selector('.det:has-text("Mulligan 1"), .game:has-text("Mulligan 1")',timeout=8000)
      except Exception as e:bad.append('mulligan: '+str(e)[:150])
      if A.locator('[data-a=keep]:not([disabled])').count()!=1:bad.append('opening hand: a mulligan closed the choice of another player')
      if os.environ.get('SHOT'):B.screenshot(path=os.environ['SHOT']+'.mulligan.png')
    if os.environ.get('STOPS'):  # every player sets stops in everyone's upkeep and end step and 2 seconds of "Moment!"
      for pg in PG.values():
        sheet=pg.locator('.pbt [data-a=tstops]')  # on a phone the stops lie in a sheet
        if sheet.count():sheet.click()
        for r in range(K+1):
          if not pg.locator(f'[data-a=tstg][data-r="{r}"]').count():continue
          for k in(1,6):pg.click(f'[data-a=tstg][data-r="{r}"][data-k="{k}"]')
        pg.click('[data-a=tmom]')
        if sheet.count():pg.click('.pss .pcl')
    if os.environ.get('CLOCK'):
      pg=A.wait_for_selector('#netbar [data-a=netback]',timeout=60000) and A
      print('A: time ran out:',A.inner_text('#netbar').replace('\n',' '))
      A.click('#netbar [data-a=netback]');A.wait_for_selector('#netbar [data-a=netback]',state='detached',timeout=20000)
      print('A: seat taken back:',A.inner_text('#netbar').replace('\n',' '))
    if os.environ.get('OPERATOR'):  # the host sets the table by hand; SHOT=prefix saves pictures
      ck=lambda n,c:None if c else bad.append('operator: '+n)
      def has(pg,sel,n):
        try:pg.wait_for_selector(sel,timeout=8000)
        except Exception:bad.append('operator: '+n)
      op=lambda t:A.click(f'#oper button:has-text("{t}")')
      ck('only the host has the button',A.locator('[data-a=operator]').count()==1 and B.locator('[data-a=operator]').count()==0)
      A.click('[data-a=operator]');op('Switch on operator mode');has(B,'#netbar .optag:has-text("Ann")','everyone sees the mode')
      for t in('Back to the main phase','Pause the game'):op(t);A.wait_for_timeout(400)
      has(B,'#netbar:has-text("Paused by the operator")','everyone sees the pause')
      A.click('#oper [data-opt=player]');A.locator('#oper [data-opp]').nth(1).click();op('−5');has(A,'#oper [data-opp].on:has-text("35")','life')
      A.fill('#optk','Soldier 2/2');A.fill('#optq','2');op('Create token')
      A.locator('#oper [data-opp]').nth(0).click();A.fill('#optk','Knight 3/3');A.fill('#optq','1');op('Create token')
      if not os.environ.get('PHONE'):has(B,'.c[aria-label^="Soldier"]','token')  # a phone shows only the opening hand while it is being chosen
      A.click('#oper [data-opa=side]');A.locator('.c[aria-label^="Knight"]').first.click();has(A,'#oper p b:has-text("Knight")','a click chooses the card')
      A.fill('#opx','7');A.fill('#opy','6');op('Set');op('+1/+1')
      has(A,'.c[aria-label^="Knight"]:has-text("8/7")','power and toughness')
      for w,h in((1920,1080),(1300,850),(390,844)):
        A.set_viewport_size({'width':w,'height':h});A.wait_for_timeout(400);r=A.evaluate("(()=>{const e=document.querySelector('#oper'),r=e.getBoundingClientRect();return[r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1,e.scrollWidth<=e.clientWidth+1]})()")
        ck(f'the panel fits {w}x{h} {r}',all(r))
        for k in('flow','player','card','team'):
          A.click(f'#oper [data-opt={k}]')
          if os.environ.get('SHOT'):A.screenshot(path=os.environ['SHOT']+f'.op{w}{k}.png')
      A.set_viewport_size({'width':1300,'height':850});op('Step back');A.wait_for_timeout(400)
      op('Go on');has(B,'#netbar:not(:has-text("Paused"))','the game goes on')
      # a sub-operator gets the panel, the role can be handed over and taken back
      bop=lambda t:B.click(f'#oper button:has-text("{t}")')
      A.click('#oper [data-opt=team]');op('Make sub-operator');has(B,'#netbar [data-a=operator]','a sub-operator gets the button')
      B.click('#netbar [data-a=operator]');B.click('#oper [data-opt=player]');ck('sub-operators cannot remove players or name others',B.locator('#oper [data-opa=kick], #oper [data-opt=team]').count()==0)
      B.locator('#oper [data-opp]').nth(0).click();bop('+5');has(A,'#netbar .optag:has-text("Ann, Ben")','both are named');has(B,'#oper [data-opp].on:has-text("45")','a sub-operator changes the table')
      if os.environ.get('SHOT'):A.screenshot(path=os.environ['SHOT']+'.team.png')
      op('Hand over the role');op('Really hand over?');has(B,'#oper [data-opt=team]','the new operator names operators');has(A,'#oper button:has-text("Take the role back")','the host can take it back')
      ck('without the role the tools are gone',A.locator('#oper [data-opt]').count()==0)
      if os.environ.get('SHOT'):A.screenshot(path=os.environ['SHOT']+'.handed.png');B.screenshot(path=os.environ['SHOT']+'.newop.png')
      op('Take the role back');has(A,'#oper [data-opt=team]','taken back')
      try:B.wait_for_selector('#netbar [data-a=operator]',state='detached',timeout=8000)
      except Exception:bad.append('operator: the button stays after the role is gone')
      op('Switch off');has(A,'#oper button:has-text("Switch on operator mode")','off');A.click('[data-a=operator]');ck('closed',A.locator('#oper').count()==0)
      print('operator mode checked')
    done=0;idle=0;clicks=[]
    while done<N and idle<200:
      acted=False
      if RELOAD and done==RELOAD:  # a player reloads the page in the middle of the game and must get their seat back
        PG['B'].reload();PG['B'].wait_for_selector('#netbar',timeout=30000);print('B reloaded:',PG['B'].inner_text('#netbar')[:80].replace('\n',' '));done+=1
      for who,pg in PG.items():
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
            # the main button can be off for a good reason (not enough mana to pay): take the other choice then
            alt=pg.locator('[data-a=dueno]:not([disabled])')
            if alt.count():
              try:alt.first.click(timeout=1500);clicks.append(who+':dueno');acted=True;done+=1;pg.wait_for_timeout(100);continue
              except Exception:pass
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
    if os.environ.get('STOPS'):
      n={k:sum(1 for c in clicks if c.endswith(':'+k)) for k in('pass','moment','mpass')};print('stops:',n,'stops sent:',sum(1 for x in sent if '"stops"' in x))
      if not n['pass']:bad.append('no stop was reached')
    if os.environ.get('DEBUG'):
      for pg in PG.values():print(pg.evaluate("()=>{const U=TT.U,G=TT.G;return JSON.stringify({dlgN:document.querySelectorAll('.dlg').length,mb:document.querySelector('.mb')?.outerHTML,sp:U.mode?.sp&&{z:U.mode.sp.z,L:U.mode.sp.L?.length,max:U.mode.sp.max,min:U.mode.sp.min},cx:G.cx,mode:U.mode&&{k:U.mode.k,t:U.mode.t?.id,f:U.mode.f},dlg:U.dlg,wait:U.wait,tr:G.players[TT.E('HU')].tr.map(t=>[t.id,t.n,t.f.op,t.f.a]),gy:G.players[TT.E('HU')].gy.map(i=>[i.id,i.k])}).slice(0,1500)}"))
    for w,pg in PG.items():print(w,'bar:',pg.locator('#netbar').inner_text()[:120].replace('\n',' '))
    if 'over' in A.locator('#netbar').inner_text().lower():  # the host takes everyone back to the table
      try:B.click('[data-a=onagain]',timeout=5000)  # a guest asks for another game first
      except Exception as e:bad.append('no "Play again" for the guest: '+str(e)[:120])
      A.click('#netbar [data-a=onend]')
      for w,pg in PG.items():
        try:pg.wait_for_selector('#onl',timeout=15000)
        except Exception:bad.append(w+': not back at the table after the game')
      try:B.wait_for_selector('[data-a=onready]:has-text("Not ready")',timeout=10000)
      except Exception:bad.append('guest not ready again after "Play again": '+B.inner_text('#onl')[:300].replace('\n',' | ')+' SENT '+' '.join(x for x in sent[-6:] if x.startswith('B')))
    if os.environ.get('MEASURE'):print((B if os.environ.get('PHONE') else A).evaluate("()=>JSON.stringify({sy:scrollY,ih:innerHeight,sh:document.documentElement.scrollHeight,nb:document.querySelector('#netbar')?.getBoundingClientRect().height,nbh:getComputedStyle(document.documentElement).getPropertyValue('--nbh'),g:document.querySelector('.game')?.getBoundingClientRect().toJSON(),bodyMargin:getComputedStyle(document.body).margin})"))
    d=os.environ.get('SHOTS','/tmp')
    for w,pg in PG.items():pg.screenshot(path=d+f'/online_{w}.png')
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
        look=(q.get('tr') or [{}])[0].get('f',{}).get('op') in ('dg','fof') # "look at / reveal the top N" shows N cards in library order
        if pk!='all' and not look and shown>max(pk if isinstance(pk,int) else 0,5) and sum(x.lower()<=y.lower() for x,y in zip(names,names[1:]))<.9*(len(names)-1):leaks+=1
print('views',{w:len(V) for w,V in views.items()},'leaks',leaks)
print('errors',bad[:5])
if os.environ.get('DEBUG'):
  print('\n'.join(sent[-8:]));print([f[:300] for f in frames['B'][-4:] if not f.startswith('{"t":"view"')])
sys.exit(1 if leaks or bad or not all(views.values()) else 0)
