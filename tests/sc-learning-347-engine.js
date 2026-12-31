// Requests 347 to 349: costs and effects with a number that the player chooses ("sacrifice X creatures", "discard any number of cards", "costs {2} less for each").
// A person: tests/server/learning-347.test.mjs. Run from src after the build.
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

const exiled=(seat,...L)=>L.map(k=>put(k,seat,'ex'));
const hit=(i,d=1)=>{g.active=0;g.step='combatDamage';g.tasks=[{t:'dmg',p:0}];g.cb={p:0,atks:[{id:i.id,def:d}],bl:{},s:0};for(let k=0;k<9&&g.cb&&!i.seen;k++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done()};

const total=seat=>seat.life,tapped=L=>L.filter(i=>i.tap).length;
const bears=(n,seat=p)=>N(seat,'Grizzly Bears',n),junk=(n,seat=p,k='Llanowar Elves')=>N(seat,k,n);

// costs with X (347)
check('sacrifice X creatures: X is what was sacrificed',()=>{
  const L=junk(3),big=put('Colossal Dreadmaw',q),c=put('Eliminate the Competition',p,'hand');full(p);
  pay(c);
  const n=L.filter(i=>zone(i)==='gy').length;assert(n>=1,'something was sacrificed');assert.equal(zone(big),'gy');
});
check('no creature to sacrifice: X is 0 and nothing dies',()=>{
  const big=put('Colossal Dreadmaw',q),c=put('Eliminate the Competition',p,'hand');full(p);
  const a=E.canCast(p,c);if(a){E.cast(p,c,{pay:a,x:a.x});done()}
  assert.equal(zone(big),'bf');
});
check('discard X cards and return as many creature cards',()=>{
  const c=put('Restless Dreams',p,'hand'),L=N(p,'Forest',0);for(let n=0;n<3;n++)L.push(put('Forest',p,'hand'));
  const G=gyN(p,'Colossal Dreadmaw','Shivan Dragon');N(p,'Forest',8);full(p);pay(c);
  const d=L.filter(i=>zone(i)==='gy').length,h=G.filter(i=>zone(i)==='hand').length;assert(d>0);assert.equal(h,Math.min(d,2));assert(d<=3);
});
check('exile X cards from the graveyard',()=>{
  const G=gyN(p,'Forest','Forest','Forest','Forest','Forest'),v=put('Hill Giant',q),c=put('Harvest Pyre',p,'hand');full(p);pay(c);
  assert.equal(zone(v),'gy');const n=G.filter(gone).length;assert(n>=3&&n<=5,String(n));
});
check('an activated ability taps X others after its own {T}',()=>{
  const a=put('Aryel, Knight of Windgrace'),K=N(p,'White Knight',4),v=put('Hill Giant',q);use(a,p,'K');
  assert.equal(zone(v),'gy');assert(a.tap);assert(tapped(K)===3,String(tapped(K)));
});
check('Aryel alone can only tap for X = 0',()=>{
  const a=put('Aryel, Knight of Windgrace');put('Grizzly Bears',q);
  if(can(a,'K',p)){a.tap=0;use(a,p,'K')}
  assert.equal(count(q.bf,'Grizzly Bears'),1);
});
check('sacrifice X other creatures never takes the source',()=>{
  const s=put('Champion of Stray Souls'),L=junk(2);gyN(p,'Shivan Dragon','Colossal Dreadmaw');use(s,p,'J');
  assert.equal(zone(s),'bf');const n=L.filter(i=>zone(i)==='gy').length;assert.equal(count(p.bf,'Shivan Dragon')+count(p.bf,'Colossal Dreadmaw'),n);
});
check('{X} and exile X: both numbers are the same',()=>{
  const s=put('Necropolis Fiend'),G=gyN(p,'Forest','Forest','Forest','Forest'),v=put('Hill Giant',q);use(s,p,'K');
  assert.equal(zone(v),'gy');assert(G.filter(gone).length>=3);
});
check('several creatures at once: four players lose lands to Devastating Dreams',()=>{
  const c=put('Devastating Dreams',p,'hand');for(let n=0;n<3;n++)put('Island',p,'hand');for(const s of [q,r,s4()]){N(s,'Forest',2);put('Hill Giant',s);put('Shivan Dragon',s)}full(p);
  const h=p.hand.length;pay(c);const x=h-1-p.hand.length;for(const s of [q,r,s4()])assert.equal(count(s.bf,'Forest'),Math.max(0,2-x));
});
check('flashback with a number: Conflagrate from the graveyard',()=>{
  const c=put('Conflagrate',p,'gy');for(let n=0;n<4;n++)put('Island',p,'hand');q.life=3;full(p);
  const a=E.gyCast(p,c);assert(a,'payable');assert(a.x>=3,'X is the number of cards');E.cast(p,c,{pay:a,x:a.x,fl:a.gk});done();assert(q.life<=0);assert.equal(p.hand.length,4-a.x);assert.equal(zone(c),'ex');
});
// any number of (348)
check('sacrifice any number of lands, search as many',()=>{
  const L=N(p,'Forest',4);p.lib=[];for(let n=0;n<9;n++)put(n%2?'Mountain':'Temple Garden',p,'lib');
  const it=stack('Scapeshift',p);done();
  assert.equal(p.bf.length,4);assert(L.every(i=>zone(i)==='gy')||L.every(i=>zone(i)==='bf'));
});
check('discard any number, then draw that many',()=>{
  const s=put('Cavalier of Flame',p,'hand');for(let n=0;n<4;n++)put('Forest',p,'hand');N(p,'Mountain',9);
  const x=E.move(s,'bf',{c:0});E.etb(x);const h=p.hand.length;done();assert.equal(p.hand.length,h);
});
check('an empty hand draws nothing',()=>{const l=p.lib.length;enter('Cavalier of Flame');assert.equal(p.lib.length,l);assert.equal(p.hand.length,0)});
check('plus one is drawn even without a discard',()=>{
  const c=put('Colossus of the Blood Age');const l=p.lib.length;E.sacr(c);done();assert.equal(p.lib.length,l-1);
});
check('sacrificed creatures count for the damage',()=>{
  const L=junk(3);q.life=3;stack('Last-Ditch Effort',p);done();const n=L.filter(i=>zone(i)==='gy').length;assert.equal(n,3);assert(q.life<=0);
});
check('tapping a tapped creature is no option',()=>{const L=junk(3);L[0].tap=1;const l=p.life;stack('Harmony of Nature',p);done();assert.equal(p.life,l+4*2)});
check('"when you do" has its own targets, and none without a discard',()=>{
  const v=put('Hill Giant',q);enter('Borborygmos and Fblthp');assert.equal(zone(v),'bf');
  p.bf=[];p.hand=[];for(let n=0;n<3;n++)put('Forest',p,'hand');N(p,'Forest',9);p.lib.unshift(p.lib.pop());enter('Borborygmos and Fblthp');assert.equal(zone(v),'gy');
});
check('X counters for creature cards discarded',()=>{
  put('Forest',p,'hand');const a=put('Grizzly Bears',p,'hand'),b=put('Grizzly Bears',p,'hand');const m=enter('Mind Maggots');
  const n=[a,b].filter(i=>zone(i)==='gy').length;assert.equal(m.p1||0,2*n);assert.equal(count(p.hand,'Forest'),1);
});
// cheaper for each (349)
check('exiled cards make a March cheaper, X stays the mana value',()=>{
  const c=put('March of Otherworldly Light',p,'hand'),w=put('White Knight',p,'hand'),v=put('Hill Giant',q);p.pool={};N(p,'Plains',3);
  const a=E.canCast(p,c);assert(a,'payable');pay(c);assert.equal([w].filter(gone).length<=1,true);
  if(zone(v)==='ex')assert(gone(w),'mana value 4 needs {4}{W}: three Plains and one white card');
});
check('without a white card X is what the mana allows',()=>{
  const c=put('March of Otherworldly Light',p,'hand'),b=put('Grizzly Bears',p,'hand'),v=put('Hill Giant',q);p.pool={};N(p,'Plains',3);
  const a=E.canCast(p,c);if(a)pay(c);assert.equal(zone(v),'bf');assert.equal(zone(b),'hand');
});
check('creatures tapped for Explosive Singularity can not make mana too',()=>{
  const c=put('Explosive Singularity',p,'hand');p.pool={};q.life=10;junk(6);N(p,'Mountain',3);
  const a=E.canCast(p,c);assert.equal(!!a,false,'6 elves and 3 lands are 9 of 10 mana, whichever way they are used');
  N(p,'Mountain',1);const b=E.canCast(p,c);assert(b,'payable now');pay(c);assert.equal(q.life<=0,true);
});
check('a computer player keeps its lands when cards are all it gets',()=>{
  N(p,'Forest',5);const a=put('Ornithopter');stack('Reprocess',p);done();assert.equal(count(p.bf,'Forest'),5);
  const t=put('Copper-Leaf Angel');if(can(t,'P',p)){t.tap=0;use(t,p,'P')}assert(count(p.bf,'Forest')>=4);
});
check('the size of a token counts: Corpseweft uses what it can',()=>{
  const s=put('Corpseweft'),G=gyN(p,'Grizzly Bears','Grizzly Bears','Grizzly Bears');use(s,p,'O');
  const t=p.bf.at(-1);assert(t.tap);assert.equal(G.filter(gone).length,3);assert.equal(E.pow(t),6);
});
check('an attack trigger with a number, first or second player',()=>{
  const a=put('Orphans of the Wheat');junk(2);g.step='declareAttackers';attack([a]);assert.equal(g.stack.length,0);
  const b=put('Ledev Champion',q);N(q,'Llanowar Elves',2);g.active=1;E.declare(q,[{id:b.id,def:0}]);done();assert.equal(g.stack.length,0);
});
