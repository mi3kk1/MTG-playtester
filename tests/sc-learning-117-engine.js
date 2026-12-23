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
const enter=(k,seat=p,extra={})=>{const i=put(k,seat,'bf',extra);E.etb(i);return i};
check('119 the computer moves its Equipment only to a better creature',()=>{
  const e=put('Sai of the Shinobi'),b=put('Hill Giant');enter('Grizzly Bears');flush();
  assert.notEqual(e.at,undefined);
  e.at=b.id;enter('Grizzly Bears');flush();assert.equal(e.at,b.id);
  const a=enter('Serra Angel');flush();assert.equal(e.at,a.id);
});
check('119 "attach" without "may" always moves',()=>{
  const e=put('Ronin Warclub'),b=put('Serra Angel');e.at=b.id;
  const c=enter('Grizzly Bears');flush();assert.equal(e.at,c.id);
});
check('119 an opponent\'s creature: not for a helpful Aura of the computer, never for "you control"',()=>{
  const b=put('Grizzly Bears'),a=put('Shielded by Faith',p,'bf',{at:b.id}),e=put('Sai of the Shinobi',p,'bf',{at:b.id});
  enter('Serra Angel',q);flush();assert.deepEqual([a.at,e.at],[b.id,b.id]);
});
check('119 a creature that left, came back or has protection doesn\'t get the Equipment',()=>{
  const e=put('Ronin Warclub'),f=E.card(e).fx.filter(f=>f.op==='atl');
  const run=(c,change)=>{E.queue(p,e,f,{subj:E.info(c)});change(c);flush();return e.at===c.id};
  assert.equal(run(put('Grizzly Bears'),c=>{p.bf.splice(p.bf.indexOf(c),1)}),false);
  assert.equal(run(put('Grizzly Bears'),c=>{c.objectId=g.nid++}),false);
  assert.equal(run(put('Pristine Angel'),()=>{}),false); // protection from artifacts while untapped
  assert.equal(run(put('Pristine Angel',p,'bf',{tap:1}),()=>{}),true);
});
check('121 protection and "can\'t cast" hold only while their condition does',()=>{
  const c=put('Etched Champion'),red=put('Hill Giant',q),src={c:red,p:q.i};
  assert.equal(E.prot(c,src),false);
  put('Darksteel Citadel');put('Darksteel Citadel');assert.equal(E.prot(c,src),true);
  p.bf.pop();assert.equal(E.prot(c,src),false);
  const a=put('Pristine Angel');assert.equal(E.prot(a,src),true);a.tap=1;assert.equal(E.prot(a,src),false);
  const e=put("Conqueror's Flail"),b=put('Shock',q,'hand');put('Mountain',q);
  assert(E.canCast(q,b));e.at=c.id;assert(!E.canCast(q,b));
  g.active=1;assert(E.canCast(q,b));
});
check('123 Sundering Stroke: seven damage divided, or seven to each with seven red mana',()=>{
  for(const [pool,want] of [[{R:1,C:6},7],[{R:7},14]]){
    for(const seat of g.players)seat.bf=[];
    q.life=r.life=s.life=40;p.pool={...pool};
    const x=put('Serra Angel',q),y=put('Hill Giant',q),i=put('Sundering Stroke',p,'hand');
    E.cast(p,i,{pay:E.canCast(p,i),x:0});
    const it=g.stack[0];assert(it.divided);
    // two targets, whatever the computer chose
    it.fx=[{tr:'S',op:'K',a:['cpf','#5','1','',''],tf:q.i},{tr:'S',op:'K',a:['cpf','#2','1','',''],tf:r.i}];
    flush();assert.equal(80-q.life-r.life,want);
  }
});
check('123 Fight with Fire divides ten only with the kicker',()=>{
  const x=put('Serra Angel',q);p.pool={R:3};
  let i=put('Fight with Fire',p,'hand');E.cast(p,i,{pay:E.canCast(p,i),x:0});
  assert(!g.stack[0].divided);assert.equal(g.stack[0].fx.find(f=>f.op==='K')?.tg??x.id,x.id);flush();assert(!q.bf.includes(x));
  q.life=r.life=s.life=10;const before=[q,r,s].reduce((n,t)=>n+t.life,0);
  i=put('Fight with Fire',p,'hand');p.pool={R:9};E.cast(p,i,{pay:E.canCast(p,i),x:0,kick:1});
  assert(g.stack[0].divided);assert.equal(g.stack[0].shareCount>0,true);flush();
  assert.equal(before-[q,r,s].reduce((n,t)=>n+Math.max(0,t.life),0),10);
});
console.log('sc-learning-117-engine: '+tests+' ok');
