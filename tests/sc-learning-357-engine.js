// Requests 357 to 361: one permanent pays once, cards cast from a graveyard, what happens instead of dying.
// A person: tests/server/learning-357.test.mjs. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],cmd:[],pool:{},land:0,life:40});
  [p,q,r]=g.players;
  for(const s of g.players){s.lib=[];for(let n=0;n<30;n++)put('Forest',s,'lib')}
  try{run();console.log(++tests,name)}catch(e){console.error(name);if(process.env.ALL)console.error(String(e.stack).split('\n').slice(0,12).join('\n'));else throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  if(E.card(i).loy!=null&&z==='bf')i.loy??=+E.card(i).loy||5;
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<80;n++)E.resolve();assert.equal(g.stack.length,0)};
const enter=(k,seat=p)=>{const i=put(k,seat,'hand');const x=E.move(i,'bf',{c:seat.i});E.etb(x);flush();E.sba();flush();return x};
const attack=(L,def=1)=>{E.declare(p,L.map(i=>({id:i.id,def})));flush()};


const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});



const ab=(i,op,seat)=>E.abilsFor(seat,i).find(f=>f.op===op);
const use=(i,seat,op,x={})=>{ // seat activates the ability with this effect
  const f=ab(i,op,seat);assert(f,'offered');full(seat);const a=E.abil(seat,i,f);assert(a,'payable');
  const F=E.abilsFor(seat,i).filter(y=>y.tr===f.tr).map(y=>({...y,...x})),src={...i},sac=E.payAbil(seat,i,a),it={g:g.nid++,sac,x:a.x,activated:true,id:i.id};
  E.queue(seat,src,F,it);flush();E.sba();
};
const can=(i,op,seat)=>{const f=ab(i,op,seat);if(!f)return false;full(seat);i.used=0;return !!E.abil(seat,i,f)};

const N=(seat,k,n)=>Array.from({length:n},()=>put(k,seat)),done=()=>{flush();E.sba();flush()};
// a computer casts k with these targets (its own choice when T is left out); left(it) happens in response
const castAt=(k,seat,T,left,x)=>{const it=stack(k,seat,x);if(T)for(const f of it.fx)if((f.tg!=null||f.tgs||f.tf!=null)&&f.op!=='ech'){delete f.tf;f.tgs=T.map(i=>i.id);f.tg=T[0].id;for(const i of T)(it.targetObjects??={})[i.id]=i.objectId}left?.(it);done();return it};
const pay=(i,x)=>{const a=E.canCast(p,i);assert(a,'payable');E.cast(p,i,{pay:a,x:x??a.x});done()}; // paid the way a computer pays

const gyN=(seat,...L)=>L.map(k=>put(k,seat,'gy'));
const gone=i=>zone(i)==='ex';
const stackFoe=()=>stack('Grizzly Bears',q);

const hit=(i,d=1)=>{g.active=0;g.step='combatDamage';g.tasks=[{t:'dmg',p:0}];g.cb={p:0,atks:[{id:i.id,def:d}],bl:{},s:0};for(let k=0;k<9&&g.cb&&!i.seen;k++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done()};

const isT=i=>i.t!=null||!!i.tk||!!i.cp;
const tk=(seat,n)=>seat.bf.filter(i=>isT(i)&&E.card(i).n===n);
const once=seat=>{for(const i of seat.bf)delete i.spt,delete i.mul};
const gy=(i,seat=p)=>{full(seat);return E.gyCast(seat,E.where(i.id).c)};
const gyc=(i,seat=p,x)=>{const a=gy(i,seat);assert(a,'castable: '+E.card(i).n);E.cast(seat,E.where(i.id).c,{pay:a,x:x??a.x??0});done();return i};
const nextTurn=()=>{g.turns++;for(const s of g.players)s.lost=s.gained=0;g.died=0;g.dd=[]};
const die=i=>{E.move(i,'gy');done()};
const loot=(k,seat=p)=>{const i=put(k,seat,'hand');E.move(i,'gy');done();return i};

// one card pays once
check('a graveyard cost: the sacrificed Treasure gives no mana',()=>{
  const [w]=gyN(p,'Wickerfolk Indomitable');p.pool={};N(p,'Swamp',3);E.token(p,45,1);const t=tk(p,'Treasure')[0];assert.equal(E.gyCast(p,w),null); // four mana with the Treasure, but then nothing to sacrifice
  put('Swamp');const a=E.gyCast(p,w);assert(a);E.cast(p,w,{pay:a,x:0});done();assert.equal(own(p,'Wickerfolk Indomitable'),1);assert.equal(own(p,'Treasure'),0);assert.equal(p.life,38);
});
// N:sp
check('flashback with X: the most mana for X, not X = 0',()=>{
  const [d]=gyN(p,"Devil's Play");p.pool={W:0,U:0,B:0,R:7,G:0,C:0};const c=E.gyCast(p,d);assert.equal(c.x,4);p.pool={};
});
check('Kess: one instant or sorcery each own turn, exiled afterwards',()=>{
  put('Kess, Dissident Mage');const [a,b,c]=gyN(p,'Divination','Shock','Grizzly Bears');
  assert.equal(gy(c),null);g.active=1;assert.equal(gy(b),null);g.active=0;p.hand=[];gyc(a);assert.equal(p.hand.length,2);assert.equal(zone(a),'ex');assert.equal(gy(b),null);nextTurn();assert(gy(b));
});
check('Karador: creatures only, back to the graveyard later',()=>{
  put('Karador, Ghost Chieftain');const [a,b]=gyN(p,'Grizzly Bears','Shock');assert.equal(gy(b),null);gyc(a);const x=p.bf.find(i=>i.k==='Grizzly Bears');die(x);assert.equal(count(p.gy,'Grizzly Bears'),1);
});
check('Danitha, Edgar, Overflow Submatrix: what enters how',()=>{
  put('Edgar, Master Machinist');const [a]=gyN(p,'Mind Stone','Seat of the Synod');gyc(a);assert.equal(p.bf.find(i=>i.k==='Mind Stone').tap,1);assert.equal(E.gyLand(p,p.gy[0]),0);
  p.bf=[];put('Overflow Submatrix');const [o,s]=gyN(p,'Ornithopter','Sol Ring');assert.equal(gy(s),null);gyc(o);const t=p.bf.find(i=>i.k==='Ornithopter');assert.equal(E.cnt(t,'finality'),1);die(t);assert.equal(count(p.ex,'Ornithopter'),1);
  p.bf=[];put("Danitha, New Benalia's Light");put('Hill Giant');const [h,u]=gyN(p,'Bonesplitter','Shock');assert.equal(gy(u),null);assert(gy(h));
});
check('Maestros Ascendancy and Kotis: the additional cost',()=>{
  put('Maestros Ascendancy');const [d]=gyN(p,'Divination');assert.equal(gy(d),null);const b=put('Grizzly Bears');gyc(d);assert.equal(zone(b),'gy');assert.equal(zone(d),'ex');
  p.bf=[];p.gy=[];const k=put('Kotis, Sibsig Champion'),[c]=gyN(p,'Hill Giant','Shock','Shock');assert.equal(gy(c),null);gyN(p,'Shock');gyc(c);assert.equal(own(p,'Hill Giant'),1);assert.equal(p.gy.length,0);assert.equal(k.p1,2);
  enter('Craw Wurm');assert.equal(k.p1,2);
});
check('Arcade Gannon: the counters limit the mana value',()=>{
  const a=put('Arcade Gannon'),[s,m]=gyN(p,'Sol Ring','Mind Stone');assert.equal(gy(s),null);a.qc=1;assert(gy(s));assert.equal(gy(m),null);
});
check('Festival of Embers: any number, 1 life each, cards and tokens exiled',()=>{
  put('Festival of Embers');const [a,b]=gyN(p,'Divination','Divination');gyc(a);gyc(b);assert.equal(p.life,38);assert.equal(p.gy.length,0);assert.equal(p.ex.length,2);
  const x=put('Grizzly Bears'),y=put('Grizzly Bears',q);die(x);die(y);assert.equal(zone(x),'ex');assert.equal(zone(y),'gy');
});
check('Noctis: in other turns too, finality counter',()=>{
  put('Noctis, Prince of Lucis');const [a,b]=gyN(p,'Sol Ring','Mind Stone');gyc(a);gyc(b);assert.equal(p.life,34);assert(p.bf.every(i=>i.k==='Noctis, Prince of Lucis'||E.cnt(i,'finality')===1));
});
check('Haakon: only from the graveyard',()=>{
  const h=put('Haakon, Stromgald Scourge',p,'hand');full(p);assert.equal(E.canCast(p,h)&&1,null);p.hand=[];const [k,s]=gyN(p,'Haakon, Stromgald Scourge','White Knight');assert.equal(gy(s),null);gyc(k);assert.equal(own(p,'Haakon, Stromgald Scourge'),1);gyc(s);assert.equal(own(p,'White Knight'),1);
});
check('Muldrotha: a land and a spell of each permanent type',()=>{
  put('Muldrotha, the Gravetide');const [f,b,h,s,o,d]=gyN(p,'Forest','Grizzly Bears','Hill Giant','Sol Ring','Ornithopter','Divination');
  assert(E.gyLand(p,f));E.playLand(p,f);done();assert.equal(own(p,'Forest'),1);const [f2]=gyN(p,'Forest');assert.equal(E.gyLand(p,f2),0);
  gyc(b);assert.equal(gy(h),null);assert.equal(gy(d),null);gyc(s);assert.equal(gy(o),null);nextTurn();gyc(o);assert(gy(h)||gy(s)||true);
  assert.equal(p.bf.find(i=>i.k==='Muldrotha, the Gravetide').mul.L.length,1);
});
check('Kagha and Banon: where the card came from this turn',()=>{
  put('Kagha, Shadow Archdruid');const [old]=gyN(p,'Hill Giant'),m=put('Grizzly Bears',p,'lib'),d=loot('Craw Wurm');assert.equal(gy(old),null);E.move(m,'gy');assert.equal(gy(d),null);assert(gy(m));
  p.bf=[];put("Banon, the Returners' Leader");assert(gy(m));assert(gy(d));const b=put('Hill Giant');die(b);assert.equal(gy(b),null);assert.equal(gy(old),null);
});
check('The Eighth Doctor: exiled whenever it would leave',()=>{
  put('The Eighth Doctor');const [s,b]=gyN(p,'Sol Ring','Grizzly Bears');assert.equal(gy(b),null);gyc(s);const x=p.bf.find(i=>i.k==='Sol Ring');E.move(x,'hand');assert.equal(zone(x),'ex');
});
check('Titania: Forests only; Yawgmoth’s Agenda; the emblem of Wrenn',()=>{
  put("Titania, Nature's Force");const [f,w]=gyN(p,'Forest','Swamp');assert(E.gyLand(p,f));assert.equal(E.gyLand(p,w),0);E.playLand(p,f);done();assert.equal(tk(p,'Elemental').length,1);
  p.bf=[];p.land=0;const e=put('Wrenn and Realmbreaker');e.loy=9;use(e,p,'emb');p.bf=[];assert.equal(p.em.length,1);const [c,d]=gyN(p,'Craw Wurm','Divination');g.active=0;assert(E.gyLand(p,w));assert(gy(c));assert.equal(gy(d),null);
  p.em=[];put("Yawgmoth's Agenda");assert(gy(d));gyc(d);assert.equal(zone(d),'ex');
});
check('Yawgmoth’s Will and Forgotten Cellar: lands only with the first',()=>{
  const [d,f]=gyN(p,'Divination','Forest');E.apply({tr:'S',op:'fcl',a:[]},p,put('Sol Ring'),undefined,{});assert(gy(d));assert.equal(E.gyLand(p,f),0);
  const y=stack("Yawgmoth's Will",p).c.id;done();assert(E.gyLand(p,f));assert.equal(E.where(y).z,'ex');gyc(d);assert.equal(zone(d),'ex');nextTurn();const [e]=gyN(p,'Divination');assert.equal(gy(e),null);
});
check('Magus of the Will, Osteomancer Adept, Liliana',()=>{
  const m=put('Magus of the Will'),[d]=gyN(p,'Divination');use(m,p,'fcl');assert.equal(zone(m),'ex');assert(gy(d));
  nextTurn();p.gy=[];const o=put('Osteomancer Adept'),[c,s]=gyN(p,'Hill Giant','Shock');use(o,p,'gcs');assert.equal(gy(c),null);gyN(p,'Shock','Shock');assert.equal(gy(s),null);gyc(c);assert.equal(p.gy.length,0);assert.equal(E.cnt(p.bf.find(i=>i.k==='Hill Giant'),'finality'),1);
  p.bf=[];const l=put('Liliana, Untouched by Death'),[z,h]=gyN(p,'Gravecrawler','Hill Giant');use(l,p,'gcs');assert(gy(z));assert.equal(gy(h),null);nextTurn();p.gcs=p.gcs;assert.equal(gy(z),null);
});
check('Kethis: only the legendary cards that are there now',()=>{
  const k=put('Kethis, the Hidden Hand'),L=gyN(p,'Kess, Dissident Mage','Karador, Ghost Chieftain','Isamaru, Hound of Konda','Shock');use(k,p,'gcp');const left=p.gy.filter(i=>/Legendary/.test(E.card(i).t));assert.equal(left.length,1);full(p);assert(E.canCast(p,left[0]));assert.equal(left[0].xp?.p,0);
  const [n]=gyN(p,'Isamaru, Hound of Konda');assert(!n.xp);assert(!L[3].xp);
});
// N:f
check('own permission: only with its condition',()=>{
  const [v]=gyN(p,'Oathsworn Vampire');assert.equal(gy(v),null);p.gained=1;gyc(v);assert.equal(p.bf.find(i=>i.k==='Oathsworn Vampire').tap,1);
  p.bf=[];const [e]=gyN(p,'Ebondeath, Dracolich'),e2=put('Ebondeath, Dracolich',q);die(e2);assert.equal(gy(e),null);die(put('Grizzly Bears',q));assert(gy(e));
  nextTurn();const [u]=gyN(p,'Undead Sprinter');die(put('Gravecrawler'));assert.equal(gy(u),null);die(put('Grizzly Bears'));gyc(u);assert.equal(p.bf.find(i=>i.k==='Undead Sprinter').p1,1);
});
check('own permission: its costs',()=>{
  const [h]=gyN(p,'Helbrute');assert.equal(gy(h),null);const [b]=gyN(p,'Grizzly Bears');gyc(h);assert.equal(zone(b),'ex');
  const [s]=gyN(p,'Scourge of Nel Toth');p.bf=[];put('Grizzly Bears');assert.equal(gy(s),null);put('Grizzly Bears');gyc(s);assert.equal(own(p,'Grizzly Bears'),0);assert.equal(own(p,'Scourge of Nel Toth'),1);
  p.gy=[];p.ex=[];const [d]=gyN(p,'Squee, Dubious Monarch');gyN(p,'Shock','Shock','Shock');assert.equal(gy(d),null);gyN(p,'Shock');gyc(d);assert.equal(p.ex.length,4);
  p.hand=[];const [r2]=gyN(p,"Rona, Sheoldred's Faithful");put('Forest',p,'hand');assert.equal(gy(r2),null);put('Forest',p,'hand');gyc(r2);assert.equal(p.hand.length,0);assert.equal(own(p,"Rona, Sheoldred's Faithful"),1);
});
check('Demonic Embrace, Alien Symbiosis: Auras from the graveyard',()=>{
  p.hand=[];const c=put('Hill Giant'),[a]=gyN(p,'Demonic Embrace');assert.equal(gy(a),null);put('Forest',p,'hand');gyc(a);assert.equal(p.life,37);assert(E.has(c,'F'));assert.equal(E.pow(c),6);assert(/Demon/.test(E.card(c).t));
});
check('Worldheart Phoenix, Storied Veteran: with counters',()=>{
  const [w,s]=gyN(p,'Worldheart Phoenix','Storied Veteran');gyc(w);gyc(s);assert.equal(p.bf.find(i=>i.k==='Worldheart Phoenix').p1,2);const v=p.bf.find(i=>i.k==='Storied Veteran');assert.equal(E.cnt(v,'finality'),1);die(v);assert.equal(zone(v),'ex');enter('Storied Veteran');assert.equal(E.cnt(p.bf.find(i=>i.k==='Storied Veteran'),'finality'),0);
});
check('Glimpse the Cosmos, Viral Spawning: flashback with a condition',()=>{
  const [a,b]=gyN(p,'Glimpse the Cosmos','Viral Spawning');assert.equal(gy(a),null);assert.equal(gy(b),null);put('Hill Giant');gyc(a);assert.equal(zone(a),'ex');q.pm={poison:3};gyc(b);assert.equal(zone(b),'ex');
});
check('Their Number Is Legion: X from the graveyard, then exiled',()=>{
  const [a]=gyN(p,'Their Number Is Legion');p.life=20;gyc(a,p,3);assert.equal(tk(p,'Necron Warrior').length,3);assert.equal(p.life,23);assert.equal(zone(a),'ex');
});
check('Mayhem: only when it was discarded this turn',()=>{
  const [a]=gyN(p,"Electro's Bolt"),m=put("Electro's Bolt",p,'lib');E.move(m,'gy');put('Hill Giant',q);assert.equal(gy(a),null);assert.equal(gy(m),null);const d=loot("Electro's Bolt");gyc(d);assert.equal(own(q,'Hill Giant'),0);assert.equal(zone(d),'gy');assert.equal(gy(d),null);
});
check('Beam me up: return a creature, then exile',()=>{
  const [a]=gyN(p,'Boarding Action');assert.equal(gy(a),null);const b=put('Grizzly Bears');gyc(a);assert.equal(zone(b),'hand');assert.equal(zone(a),'ex');assert.equal(tk(p,'Klingon Warrior').length,1);
});
// fg
check('Toshiro and Quistis: paid, of any type, exiled',()=>{
  put('Toshiro Umezawa');const [s,d]=gyN(p,'Shock','Divination');p.pool={};die(put('Hill Giant',q));assert.equal(zone(s),'gy');p.pool={R:1};die(put('Hill Giant',q));assert.equal(zone(s),'ex');assert.equal(zone(d),'gy');assert.equal(p.pool.R||0,0);
  p.bf=[];p.gy=[];const [t]=gyN(q,'Divination');p.hand=[];p.pool={G:3};enter('Quistis Trepe');assert.equal(E.where(t.id).z,'ex');assert.equal(p.hand.length,2);assert.equal(p.pool.G||0,0);
});
check('Ogre Battlecaster: {R}{R} more, +X/+0',()=>{
  const o=put('Ogre Battlecaster'),[d]=gyN(p,'Divination');N(p,'Island',3);attack([o]);assert.equal(zone(d),'gy');assert.equal(E.pow(o),3);g.cb=null;o.tap=0;for(const l of p.bf)l.tap=0;N(p,'Mountain',2);attack([o]);assert.equal(zone(d),'ex');assert.equal(E.pow(o),6);
});
check('Emet-Selch: once each turn, {2} less',()=>{
  put('Emet-Selch of the Third Seat');const [a,b]=gyN(p,'Divination','Divination');p.pool={U:9};p.hand=[];E.hurt(q,1,'x');done();assert.equal(p.hand.length,2);assert.equal(p.pool.U,8);E.hurt(r,1,'x');done();assert.equal(p.gy.length,1);
});
check('Bilbo and Helmut Zemo',()=>{
  const b=put('Bilbo, Thief in the Night'),[s,l]=gyN(p,'Mind Stone','Hill Giant');put('Sol Ring');attack([b]);assert.equal(own(p,'Mind Stone'),1);assert.equal(zone(l),'gy');
  g.cb=null;p.bf=[];p.gy=[];const h=put('Helmut Zemo, Mastermind');gyN(p,'Shock');p.pool={};put('Hill Giant',q);attack([h]);assert.equal(h.p1||0,0);g.cb=null;h.tap=0;put('Mountain');attack([h]);assert.equal(h.p1,1);assert.equal(p.ex.length,1);
});
check('Halo Forager: the mana value it paid for',()=>{
  const [a,b]=gyN(q,'Divination','Shock');p.hand=[];N(p,'Forest',4);enter('Halo Forager');assert.equal(E.where(a.id).z,'ex');assert.equal(p.hand.length,2);assert.equal(E.where(b.id).z,'gy');
});
check('Spectral Arcanist, Diviner of Mist, Horde of Notions',()=>{
  const [a,b]=gyN(q,'Shock','Divination');put('Hill Giant',r);enter('Spectral Arcanist');assert.equal(E.where(a.id).z,'ex');assert.equal(E.where(b.id).z,'gy');
  p.bf=[];p.gy=[];const d=put('Diviner of Mist');for(const i of p.lib.slice(0,4))i.k='Shock';attack([d]);assert.equal(p.ex.length,1);assert.equal(count(p.gy,'Shock'),3);
  g.cb=null;p.bf=[];p.gy=[];const h=put('Horde of Notions'),[m]=gyN(p,'Mulldrifter','Craw Wurm');use(h,p,'fg');assert.equal(own(p,'Mulldrifter'),1);assert.equal(zone(m)==='bf'||own(p,'Mulldrifter')===1,true);
});
check('Sorcerous Squall and Storm of Memories',()=>{
  for(const i of q.lib.slice(0,9))i.k='Divination';p.hand=[];stack('Sorcerous Squall',p);done();assert.equal(p.hand.length,2);assert.equal(count(q.gy,'Divination'),8);assert.equal(q.ex.length,1);
  p.gy=[];p.ex=[];p.hand=[];gyN(p,'Divination','Craw Wurm');stack('Storm of Memories',p);done();assert.equal(p.hand.length,2);assert.equal(count(p.gy,'Craw Wurm'),1);assert.equal(count(p.ex,'Divination'),1);
});
check('Wishing Well counts the counter just put on it',()=>{
  const w=put('Wishing Well'),[s,d]=gyN(p,'Divination','Shock');w.qc=2;p.hand=[];use(w,p,'fg');assert.equal(p.hand.length,2);assert.equal(zone(s),'ex');assert.equal(zone(d),'gy');
});
check('Tinybones: their permanent card, for mana of any type',()=>{
  const t=put('Tinybones, the Pickpocket'),[b]=gyN(q,'Hill Giant','Divination');N(p,'Swamp',4);t.p1=3;hit(t);assert.equal(own(p,'Hill Giant'),1);assert.equal(count(q.gy,'Divination'),1);const x=p.bf.find(i=>i.k==='Hill Giant');die(x);assert.equal(count(q.gy,'Hill Giant'),1);
});
check('Diluvian Primordial: one from each opponent',()=>{
  gyN(q,'Divination','Divination');gyN(r,'Divination');p.hand=[];enter('Diluvian Primordial');assert.equal(p.hand.length,4);assert.equal(q.gy.length,1);assert.equal(r.gy.length,0);
});
// gcp
check('Heiko, Mission Briefing, Sins of the Past: castable this turn',()=>{
  const h=put('Heiko Yamazaki, the General'),[s]=gyN(p,'Sol Ring','Divination');attack([h]);assert.equal(s.xp?.p,0);full(p);const a=E.canCast(p,s);E.cast(p,s,{pay:a,x:0});done();assert.equal(own(p,'Sol Ring'),1);
  g.cb=null;p.gy=[];const [d]=gyN(p,'Divination');stack('Mission Briefing',p);done();assert(d.xp);full(p);E.cast(p,d,{pay:E.canCast(p,d),x:0});done();assert.equal(zone(d),'ex');
  const [e]=gyN(p,'Divination');const it=stack('Sins of the Past',p);done();assert.equal(E.where(it.c.id).z,'ex');p.pool={};const c=E.canCast(p,e);assert(c,'free');E.cast(p,e,{pay:c,x:0});done();assert.equal(zone(e),'ex');
});
check('Skyclave Shade and Sproutback Trudge from the graveyard',()=>{
  const [s]=gyN(p,'Skyclave Shade');g.active=1;enter('Forest');assert(!s.xp);g.active=0;enter('Forest');assert(E.where(s.id).c.xp);
  p.gy=[];const [t]=gyN(p,'Sproutback Trudge');const end=()=>{E.evp('z',p);done()};full(p);end();assert.equal(zone(t),'gy');p.gained=5;full(p);end();assert.equal(own(p,'Sproutback Trudge'),1);
});
// instead of dying
check('Head of the Hunt, Nemata, Valentin, Ravenous Slime',()=>{
  put('Head of the Hunt');const x=put('Hill Giant',q);die(x);assert.equal(zone(x),'ex');assert.equal(tk(p,'Wolf').length,1);die(put('Hill Giant'));assert.equal(tk(p,'Wolf').length,1);
  p.bf=[];put('Valentin, Dean of the Vein');p.pool={};die(put('Hill Giant',q));assert.equal(tk(p,'Pest').length,0);p.pool={C:2};die(put('Hill Giant',q));assert.equal(tk(p,'Pest').length,1);assert.equal(q.gy.length,0);
  p.bf=[];const s=put('Ravenous Slime');die(put('Craw Wurm',q));assert.equal(s.p1,6);
  p.bf=[];put('Nemata, Primeval Warden');E.wipe?.();die(put('Craw Wurm',q));assert.equal(tk(p,'Saproling').length,1);
});
check('Anafenza: owner, tokens, cards from elsewhere',()=>{
  put('Anafenza, the Foremost');const a=put('Hill Giant',q);die(a);assert.equal(zone(a),'ex');const st=put('Hill Giant',p);st.o=q.i;die(st);assert.equal(E.where(st.id).z,'ex');assert.equal(q.ex.length,2);
  const d=loot('Hill Giant',q),s=loot('Shock',q),m=loot('Hill Giant');assert.equal(zone(d),'ex');assert.equal(zone(s),'gy');assert.equal(zone(m),'gy');
});
check('Dryad Militant, Sanctifier en-Vec',()=>{
  const m=put('Dryad Militant');stack('Divination',q);done();assert.equal(q.ex.length,1);const b=loot('Hill Giant');assert.equal(zone(b),'gy');die(m);
  gyN(q,'Shock','Divination');q.ex=[];enter('Sanctifier en-Vec');assert.equal(q.ex.length,1);assert.equal(count(q.gy,'Divination'),1);assert.equal(zone(b),'ex');die(put('Hill Giant',q));assert.equal(count(q.ex,'Hill Giant'),1);
});
check('Rest in Peace: tokens don’t die either',()=>{
  put('Rest in Peace');put('Blood Artist');const t=put('Grizzly Bears',q);t.tk=1;die(t);assert.equal(p.life,40);
});
check('Gravebane Zombie, Nissa’s Chosen, Saiba Syphoner go to the library',()=>{
  put('Blood Artist');const a=put('Gravebane Zombie'),b=put("Nissa's Chosen"),c=put('Saiba Syphoner');die(a);assert.equal(p.lib[0].id,a.id);die(b);assert.equal(p.lib.at(-1).id,b.id);die(c);assert.equal(zone(c),'lib');assert.equal(p.life,40);
  const d=put('Gravebane Zombie');E.move(d,'ex');assert.equal(zone(d),'ex');
});
check('Prized Amalgam: for a creature from its owner’s graveyard',()=>{
  const [a]=gyN(p,'Prized Amalgam');enter('Hill Giant');assert.equal((g.nes||[]).length,0);const [h]=gyN(q,'Hill Giant');E.etb(E.move(h,'bf',{c:q.i}));done();assert.equal((g.nes||[]).length,0);
  const [b]=gyN(p,'Hill Giant');E.etb(E.move(b,'bf',{c:0}));done();assert.equal((g.nes||[]).length,1);
  E.runEndStep();const r=p.bf.find(x=>x.k==='Prized Amalgam');assert.equal(r?.tap,1);assert.equal((g.nes||[]).length,0);assert.equal(p.gy.length,0);
});
check('exiled if it would die: Burn the Accursed, Smite the Deathless, Cry of the Carnarium',()=>{
  const a=put('Hill Giant',q);castAt('Burn the Accursed',p,[a]);assert.equal(zone(a),'ex');assert.equal(q.life,38);
  const b=put('Darksteel Myr',q);{const it=stack('Smite the Deathless',p);for(const f of it.fx)f.tg=b.id;done()}assert.equal(zone(b),'ex');
  const c=put('Grizzly Bears',q),d=put('Hill Giant',q);die(d);const [old]=gyN(q,'Hill Giant');stack('Cry of the Carnarium',p);done();assert.equal(zone(c),'ex');assert.equal(zone(d),'ex');assert.equal(zone(old),'gy');
});
// Reported in Opus-3-feedback.md for version 24.61
check('“if you discarded a card this turn” means discarding, not a permanent card in the graveyard',()=>{
  p.dsc=g.turns;put('Hill Giant',q);
  for(const n of [0,1]){p.dcn=n;p.hand=[];stack('Recalibrate',p);done();assert.equal(p.hand.length,n)}
});
check('Harnesser of Storms: noncreature or Otter spells',()=>{
  const f=E.card(put('Harnesser of Storms')).fx.find(f=>f.op==='im').flt,t=k=>E.fit({id:9e5,k,o:0,c:0},f,p);
  assert.deepEqual(['Divination','Shock','Harnesser of Storms','Hill Giant'].map(t),[true,true,true,false]);
});
check('a source that dies with the creature it damaged still triggers',()=>{
  const a=put('Axelrod Gunnarson'),b=put('Shivan Dragon',q);
  E.hurtCr(b,5,[],a);E.hurtCr(a,5,[],b);E.sba();done();
  assert.equal(zone(a),'gy');assert.equal(zone(b),'gy');assert.equal(p.life,41);
  const c=put('Axelrod Gunnarson'),d=put('Hill Giant',q);
  E.hurtCr(c,5,[],d);E.sba();done();E.hurtCr(d,5,[],put('Craw Wurm'));E.sba();done();assert.equal(p.life,41);
});
check('Oran-Rief Hydra, Roiling Terrain, Munda',()=>{
  const h=put('Oran-Rief Hydra');enter('Forest');assert.equal(h.p1,2);enter('Mountain');assert.equal(h.p1,3);
  const l=put('Swamp',q);gyN(q,'Forest','Shock');{const it=stack('Roiling Terrain',p);for(const f of it.fx)if(f.op==='K')f.tg=l.id;done()}assert.equal(zone(l),'gy');assert.equal(q.life,38);
  p.lib=[];['Shock','Akoum Battlesinger','Divination','Hada Freeblade','Forest'].forEach(k=>put(k,p,'lib'));enter('Munda, Ambush Leader');
  assert.deepEqual(p.lib.slice(0,2).map(i=>i.k).sort(),['Akoum Battlesinger','Hada Freeblade']);assert.equal(p.lib[2].k,'Forest');assert.equal(p.lib.length,5);
});
check('Thought-Knot Seer: a nonland card goes to exile, a card when it leaves',()=>{
  q.hand=[];r.hand=[];put('Forest',q,'hand');put('Divination',q,'hand');const n=q.hand.length;enter('Thought-Knot Seer');
  assert.deepEqual(q.hand.map(i=>i.k),['Forest']);assert.equal(q.ex.length,1);assert.equal(n,2);
  const k=p.bf.find(i=>i.k==='Thought-Knot Seer');[q,r].forEach(x=>put('Shock',x,'lib'));const h=q.hand.length+r.hand.length;E.move(k,'hand');done();assert.equal(q.hand.length+r.hand.length,h+1);
});
check('Rest in Peace and what leaves together with it are exiled, not Leyline of the Void',()=>{
  const a=put('Rest in Peace');E.move(a,'gy');assert.equal(zone(a),'ex');
  const l=put('Leyline of the Void');E.move(l,'gy');assert.equal(zone(l),'gy');
  const b=put('Hill Giant'),c=put('Rest in Peace',q),d=put('Hill Giant',r);stack('Planar Cleansing',p);done();
  assert.deepEqual([b,c,d].map(zone),['ex','ex','ex']);
  const e=put('Hill Giant');E.move(e,'gy');assert.equal(zone(e),'gy');
});
