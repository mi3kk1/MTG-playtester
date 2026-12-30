// Exercise merged card rules. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const rule=(s,fx,seat=p,it={},extra={})=>E.apply({...E.parseFx(fx),...extra},seat,s,undefined,it);
const flush=()=>{for(let n=0;g.stack.length&&n<20;n++)E.resolve();assert.equal(g.stack.length,0)};
check('56 empty modal choice is a no-op',()=>{
  const i=put('Ojutai Exemplars'),f=E.card(i).fx.filter(f=>f.m===2);assert(f.length);
  E.queue(p,i,f);assert.equal(g.stack.length,0);
});
check('54 becoming tapped triggers once',()=>{
  const i=put('Immersturm Predator');rule(i,'a:tps');rule(i,'a:tps');
  assert(i.tap);assert.equal(g.stack.length,1);flush();assert.equal(i.p1,1);
});
for(const [name,op,z] of [['Beacon of Creation','shs','lib'],['View from Above','i','hand'],['Temporal Mastery','xs','ex']])
check('58 '+name+' destination',()=>{
  const i=put(name,p,'hand');E.card(i).fx=[E.parseFx('S:'+op)];
  E.cast(p,i);flush();assert.equal(E.where(i.id).z,z);
  assert.equal(['hand','lib','gy','ex'].flatMap(k=>p[k]).filter(x=>x.id===i.id).length,1);
});
check('59 distinct event and target snapshots',()=>{
  const i=put('Terror of the Peaks'),a=put('Grizzly Bears'),b=put('Serra Angel',q);
  const it={g:g.nid++,subj:E.info(a)};
  rule(i,'n=Creature:K,cpf,#tp,1,',p,it,{tg:b.id});
  assert.equal(b.dmg,2);assert.equal(E.num('Tm',p,it),5);assert.equal(E.num('tm',p,it),2);
});
check('57 modal cast trigger selects one mode',()=>{
  const i=put('Djinn of the Fountain');E.card(i).fx=['c=Instant:!H,1','c=Instant:!H,2'].map(x=>E.parseFx(x));
  const life=p.life;E.cast(p,put('Opt',p,'hand'));assert.equal(g.stack.length,2);
  assert.equal(g.stack.at(-1).fx.length,1);flush();assert([1,2].includes(p.life-life));
});
check('61 sunburst without payment',()=>{
  const i=put('Pentad Prism',p,'hand');const b=E.move(i,'bf',{c:p.i});E.etb(b);assert.equal(E.cnt(b,'qc'),0);
});
check('63 another creature blinks, source stays',()=>{
  const i=put('Grizzly Bears'),b=put('Llanowar Elves'),old=b.objectId;
  E.queue(p,i,[E.parseFx('e:e,1,,Creature.oth')],{subj:E.info(i)});flush();
  assert.equal(E.byId(i.id).objectId,i.objectId);assert.notEqual(E.byId(b.id).objectId,old);
});
check('64 sj follows the pump target',()=>{
  const i=put('Burning Cloak',p,'hand'),b=put('Grizzly Bears'),it={g:g.nid++};
  rule(i,'S:p,2,0,',p,it,{tg:b.id});rule(i,'S:sj,#2',p,it);E.sba();assert.equal(E.where(b.id).z,'gy');
});
check('65 return all filtered cards',()=>{
  const i=put('Metallurgic Summonings');for(const k of ['Opt','Ponder','Opt','Sol Ring'])put(k,p,'gy');
  rule(i,'a:h,all,Instant/Sorcery');assert.equal(p.hand.length,3);assert.equal(p.gy[0].k,'Sol Ring');
});
check('68 only graveyard copy returns',()=>{
  const a=put('Squee, Goblin Nabob'),b=put(a.k,p,'gy');E.card(a).fx=[E.parseFx('u:bre,h')];E.card(a).gR=true;
  E.evp('u',p);flush();assert(E.byId(a.id));assert.equal(E.where(b.id).z,'hand');
});
check('69 no non-token copy after removal',()=>{
  const i=put('Sundering Growth',p,'hand'),b=put('Darksteel Ingot'),it={g:g.nid++};
  rule(i,'S:K,a,d,1',p,it,{tg:b.id});rule(i,'S:cp,T,Creature.token',p,it,{tg:b.id});assert.equal(p.bf.length,1);
});
check('70 both Academy Wall parts trigger only once',()=>{
  put('Academy Wall');E.cast(p,put('Opt',p,'hand'));
  assert.deepEqual(g.stack.at(-1).fx.map(f=>f.op+' '+f.a),['epl Y,,m,D@1@Y,Q@1@Y']);flush();
  E.cast(p,put('Opt',p,'hand'));assert.equal(g.stack.length,1);
});
check('71 infect instead of life loss or marked damage',()=>{
  const i=put('Fallen Ferromancer'),b=put('Grizzly Bears',q),life=q.life;
  rule(i,'a:K,cpf,#1,1',p,{}, {tf:q.i});assert.equal(q.life,life);assert.equal(q.pm.poison,1);
  rule(i,'a:K,cpf,#1,1',p,{}, {tg:b.id});assert.equal(E.tou(b),1);assert(!b.dmg);
});
check('72 shuffle every graveyard card',()=>{
  const i=put('Perpetual Timepiece');for(const k of ['Opt','Runeclaw Bear'])put(k,p,'gy');
  rule(i,'a:gsh');assert.equal(p.gy.length,0);
});
check('73 zero and nonzero sacrifice receipts',()=>{
  for(const n of [0,4]){
    const i=put('Wall of Limbs',p,'bf',{p1:n,qc:n}),sac=E.payAbil(p,i,{sac:true});
    assert.equal(E.num('sp',p,{sac}),n);assert.equal(E.num('qc',p,{sac}),n);
  }
});
check('74 attached only to the affected permanent',()=>{
  const b=put('Kor Spiritdancer'),other=put('Grizzly Bears');g.at=1;
  put('Pacifism',p,'bf',{at:b.id});put('Pacifism',p,'bf',{at:other.id});assert.equal(E.pow(b),2);
});
check('76 target graveyard only, optional source shuffled too',()=>{
  const i=put('Elixir of Immortality');put('Opt',p,'gy');put('Ponder',q,'gy');
  rule(i,'S:shuffleGY,T',p,{}, {tf:q.i});assert.equal(q.gy.length,0);assert.equal(p.gy.length,1);
  rule(i,'a:shuffleGY,Y,self');assert.equal(p.gy.length,0);assert.equal(E.where(i.id).z,'lib');
});
check('78 sorcery timing checked before cost, not again',()=>{
  const i=put('Implement of Malice'),f=E.parseFx('aB|s?srs:H,3');p.pool={B:1};const life=p.life;
  const a=E.abil(p,i,f);assert(a);const sac=E.payAbil(p,i,a);
  assert(g.stack.length);E.queue(p,i,[f],{sac,activated:true});flush();assert.equal(p.life-life,3);
});
check('79 snapshot land count',()=>{
  const i=put('Boundless Realms',p,'hand');p.lib=[];
  for(let n=0;n<6;n++)put('Forest',p,'lib');put('Plains');put('Island');
  rule(i,'S:R,nLand,b');assert.equal(p.bf.length,4);
});
check('80 changeling shares types and is Human',()=>{
  put('Coat of Arms');const b=put('Universal Automaton'),a=put('Bonds of Faith',p,'bf',{at:b.id});
  for(let n=0;n<6;n++)put('Grizzly Bears',q);
  assert(E.cond('hh',p,a));assert.equal(E.pow(b),7);
});
check('81 granted deathtouch in a fight',()=>{
  const i=put('Undercity Uprising',p,'hand'),a=put('Grizzly Bears'),b=put('Hill Giant',q);
  rule(i,'S:B,0,0,D');rule(i,'S:F,C',p,{}, {tg:b.id,me:a.id});E.sba();assert(!E.byId(b.id));
});
check('83 colorless Eldrazi copy and end combat exile',()=>{
  const i=put('Benthic Anomaly',p,'hand');put('Hill Giant',q);
  rule(i,'cs:ben');assert.equal(E.card(p.bf[0]).col,'');assert(E.fit(p.bf[0],'Eldrazi',p));
  const kari=put('Kari Zev, Skyship Raider');g.cb={p:p.i,atks:[],bl:{}};g.xc=1;
  E.apply(E.card(kari).fx.find(f=>f.op==='O'),p,kari,undefined,{def:q.i});
  const tok=p.bf.at(-1);assert(tok.my);E.combatDmg([2]);assert(!E.byId(tok.id));
});
check('60 exile from graveyard paid by AI, no second use',()=>{
  const i=put('Mother Bear',p,'gy'),f=E.gyAb(i)[0];g.step='precombatMain';g.tasks=[];
  assert(f.tr.includes('|E'),f.tr);p.pool={G:5};const a=E.abil(p,i,f);assert(a);
  E.payAbil(p,i,a);assert.equal(E.where(i.id).z,'ex');assert(!E.abil(p,i,f));
  E.queue(p,i,[f],{activated:true});flush();assert.equal(p.bf.length,2);
});
for(const tr of ['e','a2R|T&D!1','L-2'])check('62 '+tr+' divide among creatures only',()=>{
  const i=put('Arc Mage'),a=put('Llanowar Elves',q),b=put('Llanowar Elves',r);
  E.queue(p,i,[E.parseFx(tr+':divide,2,2,c')]);assert.equal(g.stack.at(-1).fx.length,2);
  assert(g.stack.at(-1).fx.every(f=>f.tg!=null));E.move(b,'ex');flush();
  assert.equal(E.where(a.id).z,'gy');assert.equal(E.where(b.id).z,'ex');assert(E.byId(i.id));
});
check('77 choices on individual permanents drive mana, cost and protection',()=>{
  const a=put('Coldsteel Heart'),b=put('Coldsteel Heart');
  E.card(a).fx=['N:chooseColor','N:chosenMana,1','N:pr2,chosen','N:c,chosen,-1,Y'].map(x=>E.parseFx(x));
  E.etb(a);E.etb(b);assert(a.chosenColor);a.chosenColor='G';b.chosenColor='R';
  assert.equal(E.sources(p).find(x=>x.i===a).c,'G');
  assert.equal(E.sources(p).find(x=>x.i===b).c,'R');
  assert.equal(E.costOf(p,put('Grizzly Bears',p,'hand')).extra,-1);
  assert.equal(E.costOf(p,put('Serra Angel',p,'hand')).extra,0);
});
check('83 Lazotep Quarry creates a black Zombie copy',()=>{
  const i=put('Lazotep Quarry');put('Hill Giant',p,'gy');rule(i,'a:cpg,Creature,4/4');
  const b=p.bf.at(-1);assert.equal(E.card(b).col,'B');assert(E.fit(b,'Zombie',p));assert.equal(E.pow(b),4);
});
