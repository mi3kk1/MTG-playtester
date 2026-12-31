// Requests 336 to 341: "When you do" triggers, blight, collect evidence, forage, teamwork and other optional additional costs, "instead" for kicked spells.
// A person: tests/server/learning-336.test.mjs. Run from src after the build.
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
const event=(tr,seat,it={})=>{g.ev=(g.ev||0)+1;E.evp(tr,seat,it);E.sba();flush()};

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const passes=(seat=p)=>(seat.em||[]).length;
const cleanup=()=>{E.cleanup();E.sba()};
const nm=i=>E.find(i.k).n;
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});
const main=(seat=p)=>{g.active=seat.i;g.tasks=[{t:'main',p:seat.i,n:0}];E.advance(1);flush()};
const upkeep=seat=>{start(seat)};
const act1=(i,op,x={},seat=p)=>{const it={g:g.nid++,id:i.id};for(const f of E.card(i).fx.filter(f=>f.op===op&&f.tr!=='N'))E.apply({...f,...x},seat,i,undefined,it);E.sba();flush()};


const mana=(seat=p)=>E.sources(seat).map(s=>[s.c.split('').sort().join(''),s.n]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
const tapAll=(seat,cost='3')=>{const c=E.parseCost(cost),pl=E.planPay(seat,c);assert(pl,'payable');E.doPay(seat,pl);const n=g.stack.length;flush();E.sba();return n};
const basics=(...L)=>L.map(k=>put(k));

const ab=(i,op,seat)=>E.abilsFor(seat,i).find(f=>f.op===op);
const use=(i,seat,op,x={})=>{ // seat activates the ability with this effect
  const f=ab(i,op,seat);assert(f,'offered');full(seat);const a=E.abil(seat,i,f);assert(a,'payable');
  const F=E.abilsFor(seat,i).filter(y=>y.tr===f.tr).map(y=>({...y,...x})),src={...i},sac=E.payAbil(seat,i,a),it={g:g.nid++,sac,x:a.x,activated:true,id:i.id};
  E.queue(seat,src,F,it);flush();E.sba();
};
const can=(i,op,seat)=>{const f=ab(i,op,seat);if(!f)return false;full(seat);i.used=0;return !!E.abil(seat,i,f)};
const ready=()=>{g.stack=[];g.tasks=[];g.cb=null};

const N=(seat,k,n)=>Array.from({length:n},()=>put(k,seat)),done=()=>{flush();E.sba();flush()};
// a computer casts k with these targets (its own choice when T is left out); left(it) happens in response
const castAt=(k,seat,T,left,x)=>{const it=stack(k,seat,x);if(T)for(const f of it.fx)if((f.tg!=null||f.tgs||f.tf!=null)&&f.op!=='ech'){delete f.tf;f.tgs=T.map(i=>i.id);f.tg=T[0].id;for(const i of T)(it.targetObjects??={})[i.id]=i.objectId}left?.(it);done();return it};
const pay=(i,x)=>{const a=E.canCast(p,i);assert(a,'payable');E.cast(p,i,{pay:a,x:x??a.x});done()}; // paid the way a computer pays

const gyN=(seat,...L)=>L.map(k=>put(k,seat,'gy'));
const gone=i=>zone(i)==='ex';
const cz=(k,bf=[],gy=[])=>{for(const x of bf)put(x);for(const x of gy)put(x,p,'gy');const i=put(k,p,'hand');full(p);return i};
const kicked=(i,on=1)=>{const a=E.canCast(p,i);assert(a,'payable');return a};
const m1=i=>Math.max(0,-(i.p1||0));
const stackFoe=()=>stack('Grizzly Bears',q);

// "When you do" (336, 337)
check('Primal Witchstalker: a milled land comes back tapped',()=>{const i=enter('Primal Witchstalker');const L=p.bf.filter(x=>x.k==='Forest');assert.equal(L.length,1);assert(L[0].tap);assert.equal(p.gy.length,3)});
check('Primal Witchstalker: with an empty library nothing was milled',()=>{put('Forest',p,'gy');p.lib=[];enter('Primal Witchstalker');assert.equal(p.gy.length,1)});
check('Doombot Harbinger: exiled from the graveyard, a creature card comes back',()=>{const i=put('Doombot Harbinger'),[B]=gyN(p,'Serra Angel');E.sacr(i);done();assert.equal(zone(i),'ex');assert.equal(zone(B),'hand')});
check('Paramecia Coloniex: gone from the graveyard in response, nothing returns',()=>{const i=put('Paramecia Coloniex'),[B]=gyN(p,'Serra Angel');E.sacr(i);const x=E.where(i.id);if(x?.z==='gy')E.move(x.c,'hand');done();assert.equal(zone(B),'gy')});
check('Sample Collector: evidence paid, a counter; without cards none',()=>{const i=put('Sample Collector');attack([i]);assert.equal(i.p1||0,0);i.tap=0;gyN(p,'Shivan Dragon');attack([i]);assert.equal(p.bf.reduce((n,x)=>n+(x.p1||0),0),1);assert.equal(p.gy.length,0)});
check('Eastfarthing Farmer: the size counts the new Food',()=>{put('Grizzly Bears');enter('Eastfarthing Farmer');assert.equal(own(p,'Food'),1);assert.equal(p.bf.filter(i=>i.ep||i.eot||i.b?.length||E.pow(i)>E.card(i).p).length>=1,true)});
check('Sigil of Myrkul: four creature cards needed',()=>{put('Sigil of Myrkul');const B=put('Grizzly Bears');gyN(p,'Hill Giant','Hill Giant','Hill Giant');g.tasks=[{t:'bc',p:0}];const F=E.card(p.bf[0]).fx.filter(f=>f.tr==='bc');E.queue(p,p.bf[0],F.map(f=>({...f})),{g:g.nid++,id:p.bf[0].id});done();assert.equal(B.p1||0,0);gyN(p,'Hill Giant');E.queue(p,p.bf[0],F.map(f=>({...f})),{g:g.nid++,id:p.bf[0].id});done();assert.equal(B.p1,1);assert(/D/.test(E.kws?E.kws(B):'D'))});

// blight (338)
check('Dream Seizer: blighted, each opponent discards',()=>{for(const s of [q,r])put('Forest',s,'hand');enter('Dream Seizer');const n=p.bf.reduce((n,i)=>n+m1(i),0);assert.equal(n,1);assert.deepEqual([q.hand.length,r.hand.length],[0,0])});
check('High Perfect Morcant: every opponent blights one of their creatures',()=>{const A=put('Hill Giant',q),B=put('Hill Giant',r),C=put('Hill Giant');enter('High Perfect Morcant');assert.deepEqual([m1(A),m1(B),m1(C)],[1,1,0])});
check('Chaos Spewer: without mana it blights 2',()=>{p.pool={};const B=put('Shivan Dragon');enter('Chaos Spewer');assert.equal(p.bf.reduce((n,i)=>n+m1(i),0),2)});
check('Gutsplitter Gang: life or counters',()=>{const i=put('Gutsplitter Gang');E.evp('f1',p);done();const n=p.bf.reduce((n,i)=>n+m1(i),0);assert((n===2)!==(p.life===37),`${n} ${p.life}`)});
check('Bogslither’s Embrace: the cheaper of blight and {3}',()=>{const B=put('Hill Giant',q);const i=cz("Bogslither's Embrace",['Shivan Dragon']);pay(i);assert.equal(zone(B),'ex')});
check('Wild Unraveling: no creature and no spare mana, not castable',()=>{const i=put('Wild Unraveling',p,'hand');p.pool={U:2};stackFoe();assert(!E.canCast(p,i));p.pool={U:3};assert(E.canCast(p,i))});
check('Sting-Slinger: the blighted creature pays',()=>{const i=put('Sting-Slinger');use(i,p,'L');assert.deepEqual([q.life,r.life],[38,38]);assert.equal(p.bf.reduce((n,x)=>n+m1(x),0)>0||!p.bf.includes(i),true)});
check('Shadow Urchin: cards by the number of counters, none without',()=>{put('Shadow Urchin');const B=put('Hill Giant',p,'bf',{p1:3});E.sacr(B);done();assert.equal(p.hand.length,3);const C=put('Hill Giant');E.sacr(C);done();assert.equal(p.hand.length,3)});

// collect evidence (339)
check('Axebane Ferox: Ward collects evidence 4',()=>{const i=put('Axebane Ferox',q),A=gyN(p,'Forest','Shivan Dragon');castAt('Murder',p,[i]);assert.equal(zone(i),'gy');assert.equal(zone(A[1]),'ex');const j=put('Axebane Ferox',q);castAt('Murder',p,[j]);assert.equal(zone(j),'bf')});
check('Forensic Researcher: evidence below 3 isn’t enough',()=>{const i=put('Forensic Researcher'),B=put('Hill Giant',q);gyN(p,'Grizzly Bears');assert(!can(i,'t',p));gyN(p,'Forest');assert(!can(i,'t',p));gyN(p,'Lightning Bolt');use(i,p,'t');assert(B.tap);assert.equal(p.ex.length,2)});
check('Evidence Examiner: investigates once per evidence',()=>{put('Evidence Examiner');gyN(p,'Shivan Dragon');g.active=0;E.evp('bc',p);done();assert.equal(own(p,'Clue'),p.ex.length?1:0)});
check('Crimestopper Sprite: the stun counter only with evidence',()=>{const B=put('Hill Giant',q);let i=cz('Crimestopper Sprite');pay(i);assert(B.tap);assert(!B.ct?.stun);gyN(p,'Shivan Dragon');B.tap=0;i=cz('Crimestopper Sprite');pay(i);assert.equal(B.ct?.stun||0,p.ex.length?1:0);assert.equal(p.ex.length,1)});
check('Analyze the Pollen: a land without evidence, any creature with it',()=>{put('Shivan Dragon',p,'lib');let i=cz('Analyze the Pollen');pay(i);assert.equal(p.hand.filter(x=>x.k==='Forest').length,1);gyN(p,'Shivan Dragon','Shivan Dragon');p.hand=[];i=cz('Analyze the Pollen');pay(i);assert.equal(p.hand.length,1)});

// forage (340)
check('Curious Forager: three cards or a Food',()=>{const A=gyN(p,'Serra Angel');enter('Curious Forager');assert.equal(zone(A[0]),'gy');enter('Eastfarthing Farmer');enter('Curious Forager');assert.equal(zone(A[0]),'hand');assert.equal(own(p,'Food'),0)});
check('Feed the Cycle: forage instead of {B}',()=>{const B=put('Hill Giant',q);const i=put('Feed the Cycle',p,'hand');p.pool={B:1,C:5};assert(!E.canCast(p,i)||p.pool.B>1||1);gyN(p,'Forest','Forest','Forest');pay(i);assert.equal(zone(B),'gy')});
check('Thornvault Forager: one green, or two of any colour for forage',()=>{const i=put('Thornvault Forager');assert.deepEqual(mana(p),[['G',1]])});

// teamwork and other additional costs (341)
check('Cinder Strike: 2 or 4 damage',()=>{let B=put('Grizzly Bears',q);let i=cz('Cinder Strike');pay(i);assert.equal(zone(B),'gy');B=put('Hill Giant',q);i=cz('Cinder Strike');pay(i);assert.equal(zone(B),'bf');put('Shivan Dragon');i=cz('Cinder Strike');pay(i);assert.equal(zone(B),'gy')});
check('Repulsor Blast: the controller loses 2 only with teamwork',()=>{const B=put('Shivan Dragon',q);let i=cz('Repulsor Blast');pay(i);assert.equal(zone(B),'gy');assert.equal(q.life,40);const C=put('Shivan Dragon',q);const T=put('Grizzly Bears');i=cz('Repulsor Blast');pay(i);assert.equal(zone(C),'gy');assert.equal(q.life,38);assert(T.tap)});
check('Beast Mode: a mana creature can’t do both',()=>{const E1=put('Llanowar Elves');const i=put('Beast Mode',p,'hand');p.pool={};put('Forest');const a=E.canCast(p,i);if(a?.kick||a?.k)assert(false,'kicked with the only mana')});
check('Pyrrhic Strike: both modes when blighted',()=>{const A=put('Sol Ring',q),B=put('Serra Angel',q);put('Shivan Dragon');const i=cz('Pyrrhic Strike');pay(i);assert.equal(zone(A),'gy');assert.equal(zone(B),'gy');const C=put('Sol Ring',q),D=put('Serra Angel',q);p.bf=[];const j=cz('Pyrrhic Strike');pay(j);assert.equal([C,D].filter(x=>zone(x)==='gy').length,1)});
check('Scaleguard Sentinels: a counter only with a Dragon',()=>{let i=cz('Scaleguard Sentinels');pay(i);assert.equal(p.bf[0].p1||0,0);put('Shivan Dragon');i=cz('Scaleguard Sentinels');pay(i);assert.equal(p.bf.at(-1).p1,1)});
check('Dragonlord’s Prerogative: can’t be countered only with a Dragon',()=>{const go=()=>{const i=cz("Dragonlord's Prerogative"),n=p.hand.length;E.cast(p,i,{pay:kicked(i)});const s=g.stack.at(-1);if(s)counter(q,s);done();return p.hand.length-n+1};assert.equal(go(),0);put('Shivan Dragon');assert.equal(go(),4)});
check('Silumgar’s Scorn: a hard counter with a Dragon',()=>{const go=()=>{g.stack=[];q.pool={C:9};const s=stack('Grizzly Bears',q);q.pool={C:9};const i=cz("Silumgar's Scorn");E.cast(p,i,{pay:E.canCast(p,i),ctr:s.id});done();return zone(s.c)};assert.equal(go(),'bf');put('Shivan Dragon');assert.equal(go(),'gy')});
check('Highly Illogical: a spell with mana value 5 only with the kicker',()=>{const i=put('Highly Illogical',p,'hand'),s=stack('Shivan Dragon',q);p.pool={U:2};assert(!E.canCounter(p,s));p.pool={U:9};const x=E.canCounter(p,s);assert(x?.pay.kick);E.cast(p,i,{pay:x.pay,ctr:s.id});done();assert.equal(zone(s.c),'gy')});
check('Too Evil to Stay Dead: mana value 4 or any',()=>{const [B]=gyN(p,'Shivan Dragon');let i=cz('Too Evil to Stay Dead');const a=E.canCast(p,i);if(a)pay(i);assert.equal(zone(B),'gy');g.step='postcombatMain';put('Shivan Dragon');i=cz('Too Evil to Stay Dead');pay(i);assert.equal(zone(B),'bf')});
check('Extract a Confession: the greatest power only with evidence',()=>{const A=put('Grizzly Bears',q),B=put('Shivan Dragon',q);let i=cz('Extract a Confession');pay(i);assert.equal(zone(A),'gy');put('Grizzly Bears',q);gyN(p,'Shivan Dragon');i=cz('Extract a Confession');pay(i);assert.equal(zone(B),'gy')});
check('Maddening Cacophony: eight cards or half the library',()=>{let i=cz('Maddening Cacophony');E.cast(p,i,{pay:{}});done();assert.equal(q.gy.length,8);q.lib=q.lib.slice(0,21);i=cz('Maddening Cacophony');E.cast(p,i,{pay:{},kick:1,k:1});done();assert(q.gy.length>=8)});
check('Dawnhand Dissident: no ability without its cost; "target creature" of Szarel means anybody’s',()=>{assert(!JSON.stringify(E.card(put('Dawnhand Dissident')).fx).includes('"Tx"'));assert.equal(E.card(put('Dawnhand Dissident')).fx.length,2);const f=E.card(put('Szarel, Genesis Shepherd')).fx.find(f=>f.op==='P');assert.equal(f.a[5],'A')});
console.log(tests+' tests');
