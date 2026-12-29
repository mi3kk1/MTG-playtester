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
console.log(tests+' tests');
