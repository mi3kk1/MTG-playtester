# Choosing whom to attack: marked creatures follow the first pick, later picks split the attack, people can be picked like computers.
# Usage: cd src && python3 ../tests/u-attack.py   (after a build)
import os
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
# four seats, this browser in seat hu; the next seat is a computer, the two after it are people
GAME="""hu=>TT.E(`(()=>{const mk=['Ann','Ben','Cal','Dee'].map((n,j)=>({name:n,ai:j===(${hu}+1)%4,deck:parseDeck(preList(['shil','rith','hamza','iroas'][j]))}));
 newGame(mk,{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];HU=${hu};S.tempo='0';S.tview='panels';G.prompts=[];G.stack=[];G.tasks=[];G.active=${hu};G.mine=${hu}+1;G.turns=G.round=5;G.bc=1;
 for(const p of G.players){p.tr=[];p.bf=[];for(const k of ['Serra Angel','Hill Giant','Craw Wurm'])TT.put(k,'bf',p.i)}for(const i of ME().bf)i.sick=0;U.wait='main';H.atk()})()`)"""
ATK="()=>TT.E('ME().bf.map(i=>U.mode.atk[i.id]??null)')"
with sync_playwright() as p:
  b=p.chromium.launch()
  for w,h in((1920,945),(390,844)):
    mob=w<900;c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob);pg=c.new_page();er=[]
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}');pg.evaluate("()=>TT.E('busy=true')")
    for hu in(0,2):
      T=f'{w}x{h} seat {hu}: ';f1,f2,f3=[(hu+k)%4 for k in(1,2,3)]
      first=min(q for q in range(4) if q!=hu)
      pick=lambda q:(pg.locator(f'.tabs [data-pl="{q}"]') if mob else pg.locator(f'.foe[data-pl="{q}"] .hd')).first.click()
      mine=lambda n:pg.evaluate("n=>TT.E(`H.sel({id:ME().bf[${n}].id})`)",n)
      pg.evaluate(GAME,hu);A(T+'nobody attacks yet',pg.evaluate(ATK)==[None]*3)
      pg.locator('[data-a=atkall]').click();t0=pg.evaluate("TT.E('U.def')");A(T+'All marks everyone for the automatic target',pg.evaluate(ATK)==[t0]*3 and t0!=hu,pg.evaluate(ATK))
      for q in[x for x in(f2,f3) if x!=t0][:1]:
        pick(q);A(T+'All, then a person: everyone goes along',pg.evaluate(ATK)==[q]*3,pg.evaluate(ATK))
        A(T+'the prompt says where the attack goes','Attacking now' in pg.locator('.act').inner_text() or 'Attacking now' in pg.locator('body').inner_text())
        r=[x for x in(f1,f2,f3) if x!=q][0];pick(r);A(T+'a later pick moves nobody',pg.evaluate(ATK)==[q]*3,pg.evaluate(ATK))
        mine(0);A(T+'a click switches one creature to the current target',pg.evaluate(ATK)==[r,q,q],pg.evaluate(ATK))
        mine(0);A(T+'a second click takes it out',pg.evaluate(ATK)==[None,q,q],pg.evaluate(ATK))
      pg.evaluate(GAME,hu);pick(f3);mine(1);A(T+'pick first, then the creature',pg.evaluate(ATK)==[None,f3,None],pg.evaluate(ATK))
      if not mob:
        pg.evaluate(GAME,hu);t0=pg.evaluate("TT.E('U.def')");o=[x for x in(f1,f2,f3) if x!=t0][0]
        s=pg.locator('.fld .c[data-id]').first.bounding_box();d=pg.locator(f'.foe[data-pl="{t0}"] .hd').bounding_box()
        pg.mouse.move(s['x']+s['width']/2,s['y']+s['height']/2);pg.mouse.down();pg.mouse.move(d['x']+40,d['y']+10,steps=8);pg.mouse.up();pg.wait_for_timeout(400)
        A(T+'dropped on an opponent',sorted(map(str,pg.evaluate(ATK)))==sorted(['None','None',str(t0)]),pg.evaluate(ATK));k=pg.evaluate(ATK)
        pick(o);A(T+'a dropped creature keeps its target',pg.evaluate(ATK)==k,[k,pg.evaluate(ATK)])
    A(f'{w}x{h}: no page errors',not er,er);c.close()
  b.close()
print('ok',ok,'failed',bad);raise SystemExit(bool(bad))
