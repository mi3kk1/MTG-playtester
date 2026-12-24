# Turn, step and priority on the table, and the opponents' panels, at every supported size.
# Usage: cd src && python3 ../tests/u-priority.py   (after a build)
import os
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
# four players, this browser in seat hu, `per` different permanents for everyone
SET="""([hu,per])=>TT.E(`(()=>{const mk=['Ann','Ben','Cal','Dee'].map((n,j)=>({name:n,ai:j!==${hu},deck:parseDeck(preList(['shil','rith','hamza','iroas'][j]))}));
 newGame(mk,{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];advance();G.prompts=[];HU=${hu};S.tempo='0';S.tmom=0;
 const N=['Grizzly Bears','Serra Angel','Llanowar Elves','Craw Wurm','Air Elemental','Goblin King','Elvish Visionary','Mogg Fanatic','Goblin Guide','Solemn Simulacrum','Wood Elves','Shivan Dragon','Hill Giant','Goblin Matron','Goblin Warchief','Lyra Dawnbringer','Baneslayer Angel','Emeria Angel','Sol Ring','Mind Stone'];
 for(const p of G.players){p.bf=[];for(let k=0;k<${per};k++)TT.put(N[k%N.length],'bf',p.i,{p1:Math.floor(k/N.length)})}
 G.turns=1;G.round=1;G.mine=0;G.stack=[];G.active=(${hu}+1)%4;G.tasks=[{t:'main',p:G.active,n:99},{t:'end',p:G.active}];
 const it=k=>({id:G.nid++,p:G.active,c:{id:G.nid++,k,o:G.active,c:G.active},x:0,pay:{}});G.stack=[it('Hill Giant'),it('Craw Wurm'),it('Shivan Dragon')];
 G.fullPriority={[${hu}]:true};S.fullPriority=true;})()`)"""
with sync_playwright() as p:
  b=p.chromium.launch()
  for w,h in((1440,900),(1920,1080),(2560,1440),(3440,1440),(390,844)):
    pg=b.new_page(viewport={'width':w,'height':h});er=[]
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}')
    for hu in range(4):
      pg.evaluate(SET,[hu,20]);T=f'{w}x{h} seat {hu}: '
      act=pg.evaluate("()=>TT.E('G.players[G.active].name')")
      pg.evaluate("()=>TT.E(`G.priority={id:G.stack.at(-1).id,seat:HU,passed:[],seq:1,wait:'stack'};U.wait='stack';render()`)")
      A(T+'turn is named',act in pg.inner_text('.tturn'));A(T+'own priority is named',pg.inner_text('.tpri')=='You have priority',pg.inner_text('.tpri'))
      pg.evaluate("()=>TT.E(`G.priority.seat=(HU+2)%4;render()`)");n=pg.evaluate("()=>TT.E('G.players[(HU+2)%4].name')")
      A(T+'another seat’s priority is separate from the turn',pg.inner_text('.tpri')==n+' has priority' and pg.locator('.foe.prio').count()==1 and act in pg.inner_text('.tturn'),pg.inner_text('.tpri'))
    A(f'{w}: nothing wider than the window',pg.evaluate('document.documentElement.scrollWidth')<=w)
    # the engine's fields: a decision without priority, priority with an empty stack, every step
    pg.evaluate(SET,[0,2]);pg.evaluate("()=>TT.E(`G.stack=[];G.priority=null;G.prompts=[{t:'disc',n:1,h:2}];render()`)")
    A(f'{w}: a decision is not called priority',pg.inner_text('.tpri')=='Cal decides',pg.inner_text('.tpri'))
    pg.evaluate("()=>TT.E(`G.prompts=[];G.tasks.unshift({t:'stp',k:4,p:G.active,w:[HU],bw:1});G.step='declareBlockers';render()`)")
    A(f'{w}: priority with an empty stack',pg.inner_text('.tpri')=='You have priority',pg.inner_text('.tpri'))
    for st,ph,sm in(('upkeep','Upkeep',''),('draw','Draw',''),('precombatMain','Main 1',''),('beginCombat','Combat','beginning of combat'),('declareAttackers','Combat','declare attackers'),('declareBlockers','Combat','declare blockers'),('firstStrikeDamage','Combat','first-strike damage'),('combatDamage','Combat','combat damage'),('endCombat','Combat','end of combat'),('postcombatMain','Main 2',''),('end','End',''),('cleanup','End','cleanup')):
      t=pg.evaluate("s=>{TT.G.step=s;TT.E('render()');return(document.querySelector('.ptn>span')||document.querySelector('.ph .on'))?.textContent}",st);A(f'{w}: step {st}',(t.startswith(ph) and sm.split(' ')[-1] in t) if w<900 else t==ph+sm,t)
    A(f'{w}: the steps fit',pg.evaluate('document.documentElement.scrollWidth')<=w)
    # one double click passes one window
    pg.evaluate(SET,[0,2]);pg.evaluate("()=>TT.go()");pg.wait_for_function("TT.U.wait==='stack'",timeout=15000)
    s0=pg.evaluate('TT.G.stack.length');pg.locator('.mb').dblclick();pg.wait_for_timeout(120);s1=pg.evaluate('TT.G.stack.length');A(f'{w}: double click passes once',s0-s1==1,[s0,s1])
    # commander tax and damage
    pg.evaluate("()=>{TT.neu();TT.E(`{const q=G.players[1],c=q.cmd[0];q.tax[c.id]=4;const d={...c,id:TT.id++};q.cmd.push(d);G.players[0].cd={[c.id]:11,[d.id]:12};render()}`)}")
    A(f'{w}: tax of an opponent',pg.locator('.foe[data-pl="1"] .tax').first.inner_text()=='+4');A(f'{w}: partners are not added up',pg.evaluate("()=>TT.E('cdBy(G.players[1])')")==12)
    # the actions keep their size next to the switches
    pg.evaluate("()=>{TT.neu();TT.put('Grizzly Bears');TT.go()}");r=pg.locator('.act .alt [data-a=atk]').bounding_box();A(f'{w}: Attack is readable',r and r['width']>=80 and r['y']+r['height']<=h,r)
    if w>=1100:
      pg.evaluate(SET,[0,60]);pg.evaluate("()=>TT.E('render()')")
      A(f'{w}: no opponent card is cut off',pg.evaluate("()=>[...document.querySelectorAll('.foe .fc')].every(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1)"))
      if pg.locator('.tmore').count():pg.evaluate("()=>document.querySelector('.tmore').click()");A(f'{w}: +N opens the whole board',pg.locator('#tzm').count()==1)
      else:A(f'{w}: +N is shown',False)
    A(f'{w}: no script errors',not er,er[:3]);pg.close()
  b.close()
print('ok',ok,'failed',bad)
