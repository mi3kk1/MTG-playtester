// Request 209: triggered abilities that a permanent has from another card ("Equipped creature has …", "All Slivers have …",
// "Commander creatures you own have …") or until end of turn. Run from src after the build.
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

const cast=(k,seat=p,x)=>{const i=put(k,seat,'gy'),it={g:g.nid++,id:i.id,p:seat.i};E.card(i).fx.filter(f=>f.tr==='S').forEach((f,n)=>E.apply(x&&!n?{...f,tg:x.id}:f,seat,i,undefined,it));E.sba();flush();return i};
const hit=(seat,...L)=>{Object.assign(g,{active:seat.i,stack:[],once:{}});g.cb={p:seat.i,atks:L.map(([i,d])=>({id:i.id,def:d.i})),bl:{},s:0};E.combatDmg();E.sba();flush();g.cb=null};
const event=(tr,seat,it={})=>{E.evp(tr,seat,it);E.sba();flush()};
const lib=seat=>{seat.lib=[];for(let n=0;n<20;n++)put('Forest',seat,'lib')};
const cmd=(k,seat=p,extra={})=>put(k,seat,'bf',{cmd:1,...extra});

check('Background: only commander creatures you own, whoever controls them',()=>{
  lib(p);lib(q);put('Candlekeep Sage');
  E.etb(put('Grizzly Bears'));flush();assert.equal(p.hand.length,0,'not a commander');
  E.etb(cmd('Grizzly Bears'));flush();assert.equal(p.hand.length,1);
  E.etb(cmd('Grizzly Bears',q));flush();assert.equal(q.hand.length,0,"an opponent's commander");
  const mine=cmd('Grizzly Bears');p.bf.pop();q.bf.push(mine);mine.c=1;
  E.etb(mine);flush();assert.equal(q.hand.length,1,'its controller draws');assert.equal(p.hand.length,1);
});
check('Background: leaves the battlefield, and none without the Background',()=>{
  lib(p);const c=cmd('Grizzly Bears'),b=put('Candlekeep Sage');kill(c);assert.equal(p.hand.length,1);
  const d=cmd('Grizzly Bears');kill(b);kill(d);assert.equal(p.hand.length,1);
});
check('Agent of the Iron Throne: the commander also sees itself and artifacts die',()=>{
  const c=cmd('Grizzly Bears');put('Agent of the Iron Throne');
  kill(put('Sol Ring'));assert.equal(q.life,39);kill(put('Forest'));assert.equal(q.life,39);
  kill(put('Sol Ring',q));assert.equal(q.life,39,'only what you control');kill(c);assert.equal(q.life,38);
});
check('Popular Entertainer: once for each player that was hit',()=>{
  put('Popular Entertainer');cmd('Grizzly Bears');const a=put('Craw Wurm'),b=put('Craw Wurm'),x=put('Grizzly Bears',q),y=put('Grizzly Bears',r);
  hit(p,[a,q],[b,q]);assert(E.goaders(x).length);assert(!E.goaders(y).length);
});
check('Aura on an opponent\'s creature: its controller draws',()=>{
  lib(p);lib(q);const x=put('Grizzly Bears',q);put('Snake Umbra',p,'bf',{at:x.id});
  hit(q,[x,r]);assert.equal(q.hand.length,1);assert.equal(p.hand.length,0);
  const z=put('Grizzly Bears',q);hit(q,[z,r]);assert.equal(q.hand.length,1,'only the enchanted creature');
});
check('Equipment: attacks and blocks count, unattached nothing',()=>{
  const x=put('Grizzly Bears'),e=put("Veteran's Armaments",p,'bf',{at:x.id}),y=put('Grizzly Bears');
  g.stack=[];E.declare(p,[{id:x.id,def:1},{id:y.id,def:1}]);E.sba();flush();assert.equal(E.pow(x),4);assert.equal(E.pow(y),2);
  g.cb=null;delete e.at;const z=put('Grizzly Bears');E.declare(p,[{id:z.id,def:1}]);flush();assert.equal(E.pow(z),2);
});
check('Slivers: everyone\'s, for their controllers, and the lord itself',()=>{
  lib(p);lib(q);const d=put('Dormant Sliver');E.etb(d);flush();assert.equal(p.hand.length,1);
  E.etb(put('Plated Sliver',q));flush();assert.equal(q.hand.length,1);assert.equal(p.hand.length,1);
  E.etb(put('Grizzly Bears'));flush();assert.equal(p.hand.length,1);
});
check('Plague Sliver: every upkeep its own Slivers, not those of others',()=>{
  put('Plague Sliver');put('Plated Sliver');put('Plated Sliver',q);event('u',p);assert.equal(p.life,38);assert.equal(q.life,40);
  event('u',q);assert.equal(q.life,39);assert.equal(p.life,38);
});
check('Two lords give the ability twice',()=>{
  lib(p);put('Dormant Sliver');put('Dormant Sliver');E.etb(put('Plated Sliver'));flush();assert.equal(p.hand.length,2);
});
check('A creature that loses its abilities later has no trigger, one that got it afterwards has',()=>{
  lib(p);const aura=(k,x)=>{const a=put(k);E.attach(a,x);return a},x=put('Grizzly Bears'),y=put('Grizzly Bears');
  aura('Snake Umbra',x);aura('Lignify',x);assert.equal(E.pow(x),1);hit(p,[x,q]);assert.equal(p.hand.length,0);
  aura('Lignify',y);aura('Snake Umbra',y);hit(p,[y,q]);assert.equal(p.hand.length,1);
});
check('until end of turn: dies this turn comes back, next turn not',()=>{
  const x=put('Grizzly Bears');cast('Supernatural Stamina',p,x);assert.equal(E.pow(x),4);kill(x);
  const y=p.bf.find(i=>i.k==='Grizzly Bears');assert(y);assert(y.tap);assert(!y.gx);
  kill(y);assert(!p.bf.some(i=>i.k==='Grizzly Bears'),'the new object has no ability');
  const z=put('Craw Wurm');cast('Supernatural Stamina',p,z);E.cleanup(p);kill(z);assert(!p.bf.some(i=>i.k==='Craw Wurm'));
});
check('until end of turn on a stolen creature: back under its owner\'s control',()=>{
  const x=put('Grizzly Bears',p,'bf',{o:1});cast('Undying Malice',p,x);kill(x);assert(!p.bf.length);assert.equal(q.bf.length,1);assert.equal(q.bf[0].p1,1);
});
check('Verdant Rebirth returns the card to the hand',()=>{
  lib(p);const x=put('Grizzly Bears');cast('Verdant Rebirth',p,x);assert.equal(p.hand.length,1);kill(x);assert(p.hand.some(i=>i.k==='Grizzly Bears'));
});
check('Passionate Archaeologist: spells from exile only, by mana value',()=>{
  put('Passionate Archaeologist');cmd('Grizzly Bears');const c=put('Craw Wurm',p,'hand');E.cast(p,c,{pay:{},x:0,free:1});flush();
  assert.equal(q.life+r.life+s.life,120);const e=put('Craw Wurm',p,'ex');e.fex=1;E.cast(p,e,{pay:{},x:0,free:1});flush();
  assert.equal(q.life+r.life+s.life,114,'6 damage to one opponent');
});
check('Vile Consumption: pay 1 life or sacrifice, each creature for its controller',()=>{
  put('Vile Consumption',q);put('Grizzly Bears');put('Craw Wurm');put('Grizzly Bears',q);p.life=20;event('u',p);
  assert.equal(p.life,18);assert.equal(p.bf.length,2);assert.equal(q.life,40);
});
check('a wipe: a commander that leaves together with the Background',()=>{
  lib(p);put('Candlekeep Sage');const a=cmd('Grizzly Bears');
  g.ev=(g.ev||0)+1;const w=put('Planar Cleansing',p,'gy');for(const f of E.card(w).fx.filter(f=>f.tr==='S'))E.apply(f,p,w,undefined,{g:g.nid++,id:w.id,p:0});E.sba();flush();
  assert(!p.bf.length);assert(!on(a));assert.equal(p.hand.length,1,'the Background left at the same time');
});
check('names stay plain JSON: nothing of the grants is left behind',()=>{
  put('Dormant Sliver');const x=put('Plated Sliver');cast('Supernatural Stamina',p,x);kill(x);assert(!JSON.stringify(g).includes('gtL'));
});
check('Livewire Lash and Opaline Sliver: becoming a target',()=>{
  const x=put('Craw Wurm');put('Livewire Lash',p,'bf',{at:x.id});lib(p);
  const go=(seat,k)=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,free:1});flush()};
  go(q,'Murder');assert(!on(x));assert.equal(q.life+r.life+s.life,118,'the damage comes first');
  const y=put('Opaline Sliver');go(q,'Murder');assert(!on(y));assert.equal(p.hand.length,1);
  put('Grizzly Bears');go(q,'Murder');assert.equal(p.hand.length,1,'no Sliver');
});
check('Ruin Ghost: the computer flickers a land of its own',()=>{
  const g0=put('Ruin Ghost'),l=put('Island',p,'bf',{tap:1}),f=E.card(g0).fx.find(f=>f.op==='e');put('Grizzly Bears');
  assert.equal(E.aim(p,[f],{g:g.nid++,id:g0.id})[0].tg,l.id);
});
console.log(tests+' tests');
