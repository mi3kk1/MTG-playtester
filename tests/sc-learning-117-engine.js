// Requests 117 and later (engine package 4).
// The computer's side, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],pool:{}});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const names=(seat,z='bf')=>seat[z].map(i=>E.card(i).n).sort();
const lands=(k,n,seat=p)=>{for(let j=0;j<n;j++)put(k,seat)};
const spells=seat=>names(seat).filter(n=>!E.find(n).land);

check('117 the computer repeats the best mode of Fiery Confluence',()=>{
  q.life=r.life=s.life=6;lands('Mountain',4);
  const i=put('Fiery Confluence',p,'hand');E.cast(p,i,{pay:E.canCast(p,i),x:0});
  assert.equal(g.stack[0].fx.length,3);flush();
  assert.deepEqual([q.life,r.life,s.life],[0,0,0]);
});
check('117 repeated removal takes different targets',()=>{
  const L=['Hill Giant','Serra Angel','Vampire Nighthawk'].map(k=>put(k,q));lands('Forest',8);
  put('Plains',p);put('Swamp',p);
  const i=put('Moment of Reckoning',p,'hand');p.pool={W:9,B:9};
  E.cast(p,i,{pay:E.canCast(p,i),x:0});
  const T=g.stack[0].fx.filter(f=>f.op==='K').map(f=>f.tg);
  assert(T.length>=3);assert.equal(new Set(T.slice(0,3)).size,3);
  flush();assert.equal(q.bf.length,0);
});
check('117 a player targeted twice draws and loses twice',()=>{
  lands('Swamp',5);p.life=20;
  const i=put('Wretched Confluence',p,'hand');E.cast(p,i,{pay:E.canCast(p,i),x:0});
  const F=g.stack[0].fx;assert(F.filter(f=>f.op==='L').length===F.filter(f=>f.op==='D').length);
  flush();
});
check('118 costs a computer can and can\'t pay',()=>{
  const i=put('Devoted Druid'),h=put('Devoted Druid',p,'hand');
  const ok=(e,x=i)=>E.exOk(p,E.extras(e),x.id);
  assert.deepEqual([ok('&n!1'),ok('&n!1',h),ok('&h'),ok('&h',h),ok('&A')],[true,false,true,false,true]);
  p.lib.length=3;assert.deepEqual([ok('&m!3'),ok('&m!4'),ok('&t!4')],[true,false,false]);
});
check('118 the computer doesn\'t return or exile its cards for nothing',()=>{
  const c=put('Cranial Archive'),b=put('Broken Fall');put('Grizzly Bears');lands('Forest',1);
  E.aiAct(p);flush();
  assert(p.bf.includes(c)&&p.bf.includes(b));
});
check('118 Rot Farm Skeleton comes back after milling four, with itself still in the graveyard',()=>{
  const i=put('Rot Farm Skeleton',p,'gy');lands('Swamp',3);lands('Forest',2);
  const f=E.card(i).fx.find(f=>f.op==='bre'),a=E.abil(p,i,f);assert(a);
  E.payAbil(p,i,a);assert.equal(p.gy.length,5);
  E.queue(p,{...i},[f],{});flush();
  assert(p.bf.some(x=>x.k==='Rot Farm Skeleton'));
  p.lib.length=3;p.bf.forEach(x=>x.tap=0);const j=put('Rot Farm Skeleton',p,'gy');assert.equal(E.abil(p,j,f),null);
});
console.log('sc-learning-117-engine: '+tests+' ok');
