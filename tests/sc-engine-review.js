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
const only=(i,...l)=>E.card(i).fx=l.map(x=>E.parseFx(x));
const drop=t=>g.stack.splice(g.stack.indexOf(t),1);
check('90 Blood Money: Treasures for nontoken creatures only, wk still counts tokens',()=>{
  const i=put('Blood Money',p,'hand');E.token(q,2,2);put('Grizzly Bears',q);put('Hill Giant',r);put('Darksteel Myr',r);
  E.cast(p,i);flush();assert.equal(p.bf.length,2);assert(p.bf.every(t=>t.tap));
  const it={g:g.nid++};E.token(q,2,3);rule(i,'S:W,c,d,A,Creature',p,it);
  assert.equal(E.num('wk',p,it),3);assert.equal(E.num('wkNontoken',p,it),0);
});
check('85 an uncounterable target still gives its mana value, and stays on the stack',()=>{
  const t=E.cast(q,put('Carnage Tyrant',q,'hand')),i=put('Access Denied',p,'hand');
  only(i,'S:C,A,','S:O,tm,20,Y');E.cast(p,i,{ctr:t.id});E.resolve();
  assert(g.stack.includes(t));assert.equal(p.bf.length,6);
});
for(const [name,pick,done] of [
  ['Lost in the Mist',()=>put('Serra Angel',q),b=>E.where(b.id).z==='hand'],
  ['Essence Capture',()=>put('Serra Angel'),b=>b.p1===1],
  ['Suffocating Blast',()=>put('Hill Giant',q),b=>E.where(b.id).z==='gy']
])check('85 '+name+' still affects its other target when the spell is gone',()=>{
  const t=E.cast(q,put('Grizzly Bears',q,'hand')),b=pick(),i=put(name,p,'hand');
  E.cast(p,i,{ctr:t.id});drop(t);flush();assert(done(b));
  assert.equal(p.gy.filter(c=>c.id===i.id).length,1);
});
check('85 a counter spell or trigger without another target does nothing once its target is gone',()=>{
  p.lib=[];for(let n=0;n<4;n++)put('Forest',p,'lib');
  let t=E.cast(q,put('Opt',q,'hand'));const i=put('Dismiss',p,'hand');
  E.cast(p,i,{ctr:t.id});drop(t);flush();assert.equal(p.hand.length,0);assert.equal(p.gy[0].id,i.id);
  t=E.cast(q,put('Opt',q,'hand'));const s=put('Mystic Snake');only(s,'e:C,A,','e:D,1,Y');
  E.etb(s);drop(t);flush();assert.equal(p.hand.length,0);
  t=E.cast(q,put('Opt',q,'hand'));E.etb(s);flush();
  assert.equal(p.hand.length,1);assert.equal(E.where(t.c.id).z,'gy');
});
check('85 an activated counter needs a legal target before anything is paid',()=>{
  const i=put('Deathgrip'),f=E.card(i).fx.find(f=>f.op==='C');p.pool={B:2};
  assert(!E.abil(p,i,f));
  E.cast(q,put('Opt',q,'hand'));assert(!E.abil(p,i,f));
  E.cast(q,put('Grizzly Bears',q,'hand'));assert(E.abil(p,i,f));
});
check('85 "counter that spell" with open clauses stays manual',()=>{
  put('Counterbalance'); // Nether Void, the other example here, counters by itself since request 226
  const t=E.cast(q,put('Opt',q,'hand'));
  while(g.stack.length&&g.stack.at(-1)!==t)E.resolve();
  assert(g.stack.includes(t));
  put('Nether Void');E.cast(q,put('Opt',q,'hand'));q.pool={};flush();assert.equal(q.gy.filter(i=>i.k==='Opt').length,2);
});
check('81, 71 deathtouch and infect of a token count outside combat',()=>{
  const s=E.token(p,2,1)[0],b=put('Colossal Dreadmaw',q),c=put('Colossal Dreadmaw',q);
  const ping=(t,k)=>{E.apply({...E.parseFx('a:K,c,#1,1,'),tg:t.id},p,s,undefined,{});E.sba();return E.where(t.id).z===k};
  assert(ping(c,'bf'));s.kw='D';assert(ping(b,'gy'));
  s.kw='n';const life=q.life;E.apply({...E.parseFx('a:K,f,#1,1,'),tf:q.i},p,s,undefined,{});
  assert.equal(q.pm.poison,1);assert.equal(q.life,life);
});
