# Which sounds play for what happens at the table (src/ui-sound.js).
# Usage: cd src && python3 ../tests/u-sound.py   (after a build)
import os
from playwright.sync_api import sync_playwright
ok=bad=0
def A(n,c,x=''):
  global ok,bad
  if c:ok+=1
  else:bad+=1;print('FAIL',n,x)
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1920,'height':1080});er=[]
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort());pg.on('pageerror',lambda e:er.append(str(e)[:300]))
  pg.on('console',lambda m:er.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
  pg.goto('file://'+os.path.abspath('out/test.html'));pg.wait_for_selector('.seat',timeout=30000)
  E=lambda s:pg.evaluate("s=>TT.E(s)",s)
  E("S.snd='';S.tempo='0'");pg.evaluate("TT.neu()");pg.mouse.click(5,5);A('off: no sound',E("Object.keys(SOUND.count).length")==0)
  # settings page
  E("U.view='settings';render()");A('settings: three choices',pg.locator('#snd option').all_inner_texts()==['Off','Notices only','All sounds'])
  pg.select_option('#snd','all');pg.wait_for_timeout(300);A('switching on plays one',E("SOUND.count.turn")==1,E("SOUND.count"));A('kept',E("LS.get('setup',{}).snd")=='all')
  pg.locator('#sndv').fill('35');pg.wait_for_timeout(100);A('volume kept',str(E("LS.get('setup',{}).sndv"))=='35')
  A('old setting "on" still counts',E("S.snd=true,/value=.all. selected/.test(SOUND.controls())"));E("S.snd='all'")
  pg.evaluate("TT.neu()")
  # a step at the table and the sounds it makes, most important first
  def step(js,mode='all'):
    E("render()");return E("(()=>{const o=SOUND.snap();G.lc=(G.lc||0);(()=>{%s})();return SOUND.plan(SOUND.changes(o,SOUND.snap())).map(x=>x[0])})()"%js)
  P="const put=(k,z='bf',p=HU,x={})=>TT.put(k,z,p,x),me=G.players[HU],op=G.players[1];"
  for name,js,want in[
    ('Plains',"put('Plains')",['landW']),('Island',"put('Island')",['landU']),('Swamp',"put('Swamp')",['landB']),('Mountain',"put('Mountain')",['landR']),('Forest',"put('Forest')",['landG']),
    ('a colourless land',"put('Wastes')",['landC']),('a creature',"put('Grizzly Bears')",['creature']),('a flying creature',"put('Storm Crow')",['flyer']),('a big creature',"put('Craw Wurm')",['big']),('an artifact',"put('Sol Ring')",['artifact']),
    ('an enchantment',"put('Rhystic Study')",['enchantment']),('a commander',"put('Grizzly Bears','bf',HU,{cmd:1})",['commander']),('three tokens',"TT.tok('Zombie 2/2',3)",['token']),
    ('draw two',"me.hand.push(me.lib.shift(),me.lib.shift())",['draw','draw']),('discard',"if(!me.hand.length)throw 1;me.gy.push(me.hand.pop())",['discard']),('mill',"me.gy.push(me.lib.shift(),me.lib.shift())",['mill']),
    ('small damage',"me.life-=2",['hit']),('heavy damage',"op.life-=7",['crush']),('life',"me.life+=3",['gain']),('poison',"op.pm={poison:1}",['poison']),
    ('dies',"me.gy.push(me.bf.splice(me.bf.findIndex(i=>i.k==='Craw Wurm'),1)[0])",['dies']),('exiled',"me.ex.push(me.bf.splice(me.bf.findIndex(i=>i.k==='Sol Ring'),1)[0])",['exile']),
    ('two lands tapped',"me.bf[0].tap=1;me.bf[1].tap=1",['mana']),('a creature tapped',"me.bf.find(i=>card(i).cr).tap=1",['tap']),('untapped',"for(const i of me.bf)i.tap=0",['untap']),('counters',"const i=me.bf.find(i=>card(i).cr);i.p1=(i.p1||0)+1",['counters']),
    ('a die',"CM.die()",['dice']),('nothing',"",[]),
    ('attack',"const i=me.bf.find(i=>card(i).cr);i.tap=1;G.cb={p:HU,atks:[{id:i.id,def:1}],bl:{}}",['attack']),('no attack any more',"G.cb=null",[]),
    ('board wipe',"for(let j=0;j<5;j++)me.gy.push(me.bf.splice(me.bf.findIndex(i=>card(i).cr),1)[0])",['wipe']),
    ('a player is out',"op.dead=true",['out'])]:
    if name=='board wipe':E("for(let j=0;j<5;j++)TT.put('Grizzly Bears')")
    r=step(P+js);A(name,r==want,r)
  E("G.players[1].dead=false")
  # stack, with the engine
  r=E("""(()=>{G.players[1].dead=false;const id=TT.put('Grizzly Bears','hand');const o=SOUND.snap();G.stack.push({id:9001,p:HU,c:G.players[HU].hand.pop(),fx:[]});const n=SOUND.snap();
    const a=SOUND.changes(o,n).map(x=>x[0]);const s=G.stack.pop();G.players[HU].gy.push(s.c);log(1,'Opp counters Grizzly Bears.');const m=SOUND.snap();return[a,SOUND.changes(n,m).map(x=>x[0])]})()""")
  A('cast',r[0]==['cast'],r);A('countered',r[1]==['counter'],r)
  r=E("""(()=>['Lightning Bolt','Counterspell','Murder','Giant Growth','Swords to Plowshares','Terminate'].map((k,j)=>{const id=TT.put(k,'hand');G.stack.push({id:9100+j,p:HU,c:G.players[HU].hand.pop(),fx:[]});const n=SOUND.snap();G.players[HU].gy.push(G.stack.pop().c);return SOUND.changes(n,SOUND.snap()).map(x=>x[0]).join()}))()""")
  A('spells by colour',r==['spellR','spellU','spellB','spellG','spellW','resolve'],r)
  A('ticks per land',E("SOUND.plan([['mana',HU,3]])[0][1].n")==3)
  # undo and a new game are silent, except for the shuffle
  E("SOUND.snap();render()");E("for(const k in SOUND.count)delete SOUND.count[k]")
  E("G.lc-=1;G.players[HU].life-=9;render()");A('a step back is silent',E("Object.keys(SOUND.count).length")==0,E("SOUND.count"))
  E("G.players[HU].life-=1;render()");A('then heard again',E("SOUND.count.hit")==1,E("SOUND.count"))
  E("S.snd='note';render();G.players[HU].life-=1;render()");A('notices only',E("SOUND.count.hit")==1)
  # a whole game of the computer: no errors, and the sounds come from real play
  E("S.snd='all';for(const k in SOUND.count)delete SOUND.count[k];newGame(['shil','rith','hamza','iroas'].map((d,j)=>({name:'P'+j,ai:j>0,deck:parseDeck(preList(d))})),{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];U.view='game';render()")
  A('a new game is shuffled',E("SOUND.count.shuffle")==1,E("SOUND.count"))
  ms=E("(()=>{for(let j=0;j<200;j++)TT.put('Grizzly Bears');const t=performance.now();for(let j=0;j<50;j++)SOUND.snap();return(performance.now()-t)/50})()")
  A('fast with 200 creatures',ms<8,ms);print('comparison takes',round(ms,2),'ms')
  A('no errors',not er,er[:3]);b.close()
print(ok,'ok',bad,'bad')
raise SystemExit(bad>0)
