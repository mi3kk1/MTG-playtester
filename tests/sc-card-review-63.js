// Findings R63 to R66 and E14 of the card review: discard costs with a card type, "only once each turn" per ability. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const token=(spec,seat=p,extra={})=>{const i={id:g.nid++,objectId:g.nid++,k:null,t:E.tokIx(spec),o:seat.i,c:seat.i,...extra};delete i.k;seat.bf.push(i);return i};
const on=i=>g.players.some(x=>x.bf.includes(i)),kill=i=>{g.ev=(g.ev||0)+1;E.move(i,'gy');E.sba();flush()};
const etb=k=>{g.ev=(g.ev||0)+1;const i=E.move(put(k,p,'hand'),'bf');E.etb(i);E.sba();flush();return i};
const usable=(k,...hand)=>{const i=put(k);p.hand=[];for(const h of hand)put(h,p,'hand');p.pool={W:9,U:9,B:9,R:9,G:9,C:9};return E.abils(i).filter(f=>f.tr.includes('D!1')&&E.abil(p,i,f,{x:1})).length};
check('R64 a discard cost with a card type only takes that type',()=>{
  for(const k of ['Survival of the Fittest','Fauna Shaman','Erstwhile Trooper','Skyshroud Vampire','Vampire Hounds','Lotleth Troll']){
    assert.equal(usable(k,'Forest','Shock'),0,k);assert.equal(usable(k,'Grizzly Bears'),1,k+' with a creature card');p.bf=[];
  }
  for(const k of ['Seismic Assault','Molten Vortex','Borborygmos Enraged','Ayula\'s Influence','Simian Brawler','Living Twister']){
    assert.equal(usable(k,'Grizzly Bears','Shock'),0,k);assert.equal(usable(k,'Forest'),1,k+' with a land card');p.bf=[];
  }
});
check('E14 two abilities that each trigger only once each turn do not block each other',()=>{
  const a=put('Elvish Archivist');for(let j=0;j<6;j++)put('Forest',p,'lib');
  etb('Sol Ring');assert.equal(a.p1,2);etb('Sol Ring');assert.equal(a.p1,2,'the first one only once');
  p.hand=[];etb('Glorious Anthem');assert.equal(p.hand.length,1);etb('Glorious Anthem');assert.equal(p.hand.length,1,'the second one only once');
  g.turns++;etb('Sol Ring');etb('Glorious Anthem');assert.equal(a.p1,4);assert.equal(p.hand.length,2,'both again next turn');
});
check('E14 one ability in several entries still works once each turn',()=>{
  const v=put('Vraan, Executioner Thane');
  for(let j=0;j<2;j++)kill(put('Grizzly Bears'));
  assert.equal(p.life,42);assert.equal(q.life,38);assert(on(v));
});
check('E14 an activated ability once each turn',()=>{
  const t=put('Erstwhile Trooper');p.hand=[];put('Grizzly Bears',p,'hand');const f=E.abils(t).find(f=>f.cnd==='o1');
  assert(E.abil(p,t,f));t.oc=g.turns;assert(!E.abil(p,t,f));g.turns++;assert(E.abil(p,t,f));
});
check('R65 Marionette Apprentice does not see itself, but another creature or artifact',()=>{
  const m=put('Marionette Apprentice'),b=put('Grizzly Bears'),r0=put('Sol Ring');
  kill(b);assert.equal(q.life,39);kill(r0);assert.equal(q.life,38);kill(m);assert.equal(q.life,38);
});
check('R63 Klauth\'s Will offers both modes with a commander',()=>{
  assert.deepEqual(E.card({k:'Klauth\'s Will'}).fx.find(f=>f.op==='mx')?.a,['c']);
});
check('R66 Amarant Coral and Mogis\'s Warhound have to attack',()=>{
  for(const k of ['Amarant Coral','Mogis\'s Warhound'])assert(E.has(put(k),'A'),k);
  assert(!E.has(put('Grizzly Bears'),'A'));
});
check("R67 fear instead of intimidate, R68 proliferate twice",()=>{
  for(const k of ["Jhessian Zombies","Painwracker Oni"])assert(E.has(put(k),"8")&&!E.has(put(k),"i"),k);
  const b=put("Grizzly Bears",p,"bf",{p1:1});kill(put("Roalesk, Apex Hybrid"));assert.equal(b.p1,3);
});
const combat=(i,d)=>{g.cb={p:p.i,atks:[{id:i.id,def:d.i}],bl:{},s:0};g.once={};E.combatDmg();E.sba();flush();g.cb=null};
check('R70 landwalk grants name the land of the text, R71 shadow, R72 shroud',()=>{
  const has=(k,op)=>E.card({k}).fx.filter(f=>f.op===op).flatMap(f=>f.a).filter(v=>v.length===1).join('');
  for(const [k,op,w] of [['Master of the Pearl Trident','N','w'],['Shore Snapper','b','w'],['Cave Sense','A','Q'],['Enslaved Scout','b','Q'],['Ivy Dancer','p','K'],['Tattermunge Duo','b','K'],['Shadow Rift','p','5']])
    assert(has(k,op).includes(w)&&!has(k,op).includes('s'),k+' '+has(k,op));
  assert(E.card({k:'Wormwood Dryad'}).fx.some(f=>f.a.includes('s')),'real swampwalk stays');
  const f=put('Shore Snapper'),b=put('Grizzly Bears',q);E.apply(E.card(f).fx.find(x=>x.op==='b'),p,f,undefined,{});
  put('Swamp',q);assert(E.canBlock(b,f));put('Island',q);assert(!E.canBlock(b,f));
  for(const k of ['Gigapede','Helix Pinnacle'])assert(E.has(put(k),'9'),k);
});
check('R73 the damaged player loses the cards, not another opponent',()=>{
  for(const x of [q,r,s])for(let j=0;j<4;j++)put('Forest',x,'lib');
  const at=[q,r,s].map(x=>x.lib.length);combat(put('Merfolk Windrobber'),r);
  assert.deepEqual([q,r,s].map((x,j)=>at[j]-x.lib.length),[0,1,0]);
  const c=put('Grizzly Bears',q),d=put('Grizzly Bears',s);combat(put('Cabal Executioner'),s);assert(on(c)&&!on(d));
});
check('R74 "deals damage to an opponent" is any damage, but only to an opponent, and once',()=>{
  for(let j=0;j<9;j++)put('Forest',p,'lib');p.hand=[];
  const m=put('Thieving Magpie');combat(m,r);assert.equal(p.hand.length,1);
  const ping=x=>{E.apply({tr:'S',op:'K',a:['cpf','#1','1','',''],tf:x.i},p,m,undefined,{g:g.nid++,id:m.id,p:0});E.sba();flush()};
  ping(q);assert.equal(q.life,39);assert.equal(p.hand.length,2);ping(p);assert.equal(p.life,39);assert.equal(p.hand.length,2);
});
check('R69 Arcbound Slasher: riot is a choice',()=>{
  assert.deepEqual(E.card({k:'Arcbound Slasher'}).fx.filter(f=>f.tr==='e').map(f=>f.op),['P','b']);
  const a=etb('Arcbound Slasher');assert(!!E.has(a,'H')!==(a.p1===5),'one of the two');
});
check('E15 the restriction of the text stays: power 2 or less, a token',()=>{
  const f=k=>E.card({k}).fx.find(f=>f.op==='p').a;
  assert(/pl3/.test(f('Apocalypse Runner')[4])&&f('Apocalypse Runner')[2].includes('0'));
  assert(/token/.test(f('Temmet, Vizier of Naktamun')[4]));
});
check('R75, R76 support on a creature and "another target creature": never the card itself',()=>{
  const r=etb('Expedition Raptor');assert(!r.p1);p.bf=[];
  const b=put('Grizzly Bears'),x=etb('Relief Captain');assert(!x.p1);assert.equal(b.p1,1);p.bf=[];
  const e=put('Ezuri, Claw of Progress');(p.ct??={}).experience=3;p.experience=3;E.evp('bc',p,{});E.sba();flush();assert(!e.p1);
  for(const c of [E.card({k:'Ezuri, Claw of Progress'}),E.find('Venat, Heart of Hydaelyn').back])assert.equal(c.fx.find(f=>f.op==='P').a[2],'Creature.oth');
  assert.equal(E.card({k:'Lead by Example'}).fx[0].a[2],'','an instant has no "other"');
});
check('R77 Necromancy knows its cleanup sentence',()=>{const c=E.find('Necromancy');assert(!c.un);assert(c.fx.some(f=>f.op==='sfl'))});
console.log(tests+' tests');
