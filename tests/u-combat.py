# Solo combat in the browser: "Pass for this combat" and the summary afterwards, for every tempo and priority setting.
# Usage: cd src && python3 ../tests/u-combat.py   (after a build)
import os
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
SET="""([mine,tempo,full,hold])=>TT.E(`(()=>{newGame(['You','Opp'].map((name,j)=>({name,ai:!!j,deck:parseDeck(preList(['shil','rith'][j]))})),{lvl:0,stop:'smart',start:'me'});
 U=U0();undo=[];G.prompts=[];G.stack=[];S.tempo='${tempo}';S.tmom=0;S.fullPriority=${full};S.tstop7=[[],[4]];G.fullPriority={0:${full}};G.stops={0:{1:16}};if(${hold})G.cstop={0:${hold}};
 for(const p of G.players){p.bf=[];p.hand=[];p.tr=[]}
 for(const k of ['Forest','Forest'])TT.put(k,'bf',0);TT.put('Giant Growth','hand',0);if(!${mine})TT.put('Serra Angel','bf',0);
 TT.put('Drana, Liberator of Malakir','bf',${mine}?0:1);TT.put('Grizzly Bears','bf',${mine}?0:1);for(const p of G.players)for(const i of p.bf)i.sick=0;
 const s=${mine}?0:1,A=G.players[s].bf.filter(i=>card(i).cr).map(i=>({id:i.id,def:1-s}));G.turns=3;G.round=2;G.active=s;G.mine=${mine}?1:0;G.tasks=[{t:'end',p:s}];G.step='precombatMain';
 if(${mine})act('atk',{A});else{declare(G.players[1],A);go()}})()`)"""
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1920,'height':1000});er=[];pg.set_default_timeout(5000)
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000);pg.add_style_tag(content='#toast{display:none!important}')
  W=lambda js:pg.wait_for_function("js=>TT.E(js)",arg=js,timeout=15000)
  for mine in(1,0):
    for tempo in('k','0'):
      for full in('false','true'):
        T=f'{"attack" if mine else "defence"}, tempo {tempo}, manual {full}: ';pg.evaluate(SET,[mine,tempo,full,0]);W("U.wait==='stop'")
        pg.click('[data-a=passc]');W("!!U.wait")
        if not mine:A(T+'blocks are still asked',pg.evaluate("()=>TT.E('G.prompts[0]?.t')")=='block');pg.click('[data-a=blkgo]');W("!!U.wait&&!G.prompts.length")
        A(T+'nothing else stops the combat',pg.evaluate("()=>TT.E('!G.cb&&!G.stack.length&&!G.cpass')"),pg.evaluate("()=>TT.E('U.wait+G.step')"))
        A(T+'all damage is dealt',pg.evaluate(f"()=>TT.E('G.players[{1 if mine else 0}].life')")==35)
        if mine:t=pg.locator('.kbx').first.inner_text();A(T+'the summary shows it','5 damage to Opp' in t and '0 damage' not in t,t)
  pg.evaluate(SET,[1,'k','false',2]);W("U.wait==='stop'");A('the button names the own stop',pg.locator('[data-a=passc]').first.inner_text().strip()=='Pass until before damage')
  pg.click('[data-a=passc]');W("U.wait==='stop'&&G.tasks[0].cs===2");A('the stop is reached before any damage',pg.evaluate("()=>TT.E('G.players[1].life')")==40)
  A('from there the button passes for the combat',pg.locator('[data-a=passc]').first.inner_text().strip()=='Pass for this combat')
  pg.click('[data-a=passc]');W("!!U.wait");A('and does so, first strike included',pg.evaluate("()=>TT.E('!G.cb&&G.players[1].life')")==35)
  A('no page errors',not er,er[:2]);b.close()
print('ok',ok,'FAIL' if bad else 'failed',bad)
