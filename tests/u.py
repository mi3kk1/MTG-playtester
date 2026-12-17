# Play single cards through the interface: setup, action, choices in order, check
import sys,json,re
from playwright.sync_api import sync_playwright
TS=json.load(open(sys.argv[1]));only=sys.argv[2] if len(sys.argv)>2 else ''
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});er=[]
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
  pg.on('pageerror',lambda e:er.append(str(e.stack)[:400]));pg.on('console',lambda m:er.append(m.text[:400]) if m.type=='error' and 'ERR_' not in m.text else None)
  pg.goto('file://'+__import__('os').path.abspath('out/test.html')+'');pg.wait_for_selector('.seat',timeout=20000)
  ok=bad=0
  for t in TS:
    if only and only.lower() not in t['n'].lower():continue
    er.clear();tr=[]
    try:
      pg.evaluate("s=>{TT.neu(...(s.d||[]));TT.E('S.tempo=\"k\"');(new Function('P','Q','G','TT',s.s||''))(TT.G.players[0],TT.G.players[1],TT.G,TT);TT.go()}",t)
      if t.get('a'):pg.evaluate("s=>(new Function('P','Q','G','TT',s))(TT.G.players[0],TT.G.players[1],TT.G,TT)",t['a'])
      q=list(t.get('q',[]))
      for step in range(70):
        pg.mouse.move(5,5)
        if q and q[0].startswith('sel:'):
          n=q[0][4:];c=pg.locator(f'.hand [title="{n}"], .fld [title="{n}"], .cz [title="{n}"], .piles .ptopw [aria-label="{n}"]');c.first.click(timeout=2000,position={'x':9,'y':7});q.pop(0);tr.append('sel '+n);continue
        if q and q[0].startswith('x:'):
          pg.fill('#xv',q[0][2:]);pg.press('#xv','Tab');q.pop(0);tr.append('X');continue
        if q and q[0].startswith('btn:'):
          n=q[0][4:];c=pg.locator('button.b:not([disabled]):visible',has_text=re.compile(re.escape(n)));c=pg.locator('.mb:not([disabled])',has_text=re.compile('^'+re.escape(n))) if pg.locator('.mb:not([disabled])',has_text=re.compile('^'+re.escape(n))).count() else c
          if c.count():c.first.click(timeout=2000);q.pop(0);tr.append('['+n+']');continue
        elif q and q[0].startswith('off:'):
          n=q[0][4:];tr.append('off '+n+str(pg.locator('button[disabled]',has_text=re.compile(re.escape(n))).count()));assert pg.locator('button[disabled]',has_text=re.compile(re.escape(n))).count(),'button not disabled: '+n;q.pop(0);continue
        elif q:
          n=q[0];c=pg.locator(f'.dlg .c.ok:not(.atk):not(.pkd)[title="{n}"]') if pg.locator('.dlg').count() else pg.locator(f'.foe .c.ok[title="{n}"], .fld .c.ok:not(.atk):not(.pkd)[title="{n}"], .hand .c.ok:not(.atk):not(.pkd)[title="{n}"]')
          if pg.locator('.dlg .g .c').count() and not c.count() and not pg.locator('.dlg [data-a=pkok]').count():c=pg.locator(f'.dlg .g .c[title="{n}"]')
          main=pg.locator('.mb').get_attribute('data-a')
          if c.count() and (main!='end' or pg.locator('.dlg').count()):c.first.click(timeout=2000,position={'x':9,'y':7});q.pop(0);tr.append(n);continue
        if pg.locator('.dlg [data-a=pkok]').count():m=pg.locator('.dlg [data-a=pkok]')
        elif pg.locator('.dlg [data-a=costok]').count():m=pg.locator('.dlg [data-a=costok]')
        elif pg.locator('.dlg [data-a=dclose], .dlg [data-a=cancel]').count():m=pg.locator('.dlg [data-a=dclose], .dlg [data-a=cancel]')
        else:m=pg.locator('.mb')
        a=m.first.get_attribute('data-a')
        if a in('end','again'):
          break
        if not m.first.is_enabled():tr.append('DISABLED '+m.first.inner_text());break
        tr.append('<'+m.first.inner_text()+'>');m.first.click(timeout=2000)
      r=pg.evaluate("s=>{try{return (new Function('P','Q','G','TT','return ('+s+')'))(TT.G.players[0],TT.G.players[1],TT.G,TT)}catch(e){return 'Error '+e.message}}",t['c'])
      good=r is True and not er and not q
    except Exception as e:r=str(e)[:200];good=False
    if good:ok+=1
    else:
      bad+=1;pg.screenshot(path='u_fail.png')
      info=pg.evaluate("()=>({tr:TT.G.players[0].tr.map(t=>t.n+':'+t.f.op+':'+t.f.a),life:TT.G.players.map(p=>p.life),log:TT.G.log.slice(-8).map(l=>l.s),bf:TT.E('G.players.map(p=>p.bf.map(i=>card(i).n+(i.tap?\"(t)\":\"\")).join(\",\"))'),hand:TT.E('ME().hand.map(i=>card(i).n)'),gy:TT.E('ME().gy.map(i=>card(i).n).slice(-12)')})")
      print('FAIL',t['n'],'→',r,'| open',q,'|',er[:2],'\n   ',' '.join(tr)[:500],'\n   ',json.dumps(info,ensure_ascii=False)[:900])
  print('ok',ok,'failed',bad)
