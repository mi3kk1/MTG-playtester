// Cards read with the operations of requests 94, 98, 99 and 110, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run,ai=true){
  E.newGame(['A','B','C','D'].map(name=>({name,ai,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const enter=(k,seat=p)=>{const i=put(k,seat);E.etb(i);flush();return i};
const lands=(k,n,seat=p)=>{for(let j=0;j<n;j++)put(k,seat)};
const on=i=>E.byId(i.id)===i;
const count=(k,seat=p)=>seat.bf.filter(i=>E.card(i).n===k).length;
const curse=(k,victim,seat=p)=>{const c=put(k,seat);c.atp=victim.i;return c};
const attack=(who,victim,n)=>{g.cb=null;const L=[];for(let j=0;j<n;j++)L.push(put('Grizzly Bears',who));g.active=who.i;E.declare(who,L.map(i=>({id:i.id,def:victim.i})));flush()};
const effect=(k,op)=>{const f=E.card({k}).fx.find(f=>f.op===op);assert(f,k+' has '+op);return f};
const run=(k,op,targets,seat=p)=>{const s=put(k,seat);E.apply({...effect(k,op),...targets},seat,s,undefined,{});return s};

check('blink: every card has the exile with the return at the next end step',()=>{
  for(const k of ['Skyskipper Duo','Ghost of Illyria','Guardian of Ghirapur','Voyager Staff','Skybind','Astral Slide','Abuelo, Ancestral Echo','Liberate','Explosive Getaway']){
    const f=effect(k,'K');assert.equal(f.a[1],'x',k);assert.equal(f.a[6],'E',k);
    assert(!E.find(k).un,k+' is automatic');
  }
  for(const k of ['Skyskipper Duo','Ghost of Illyria','Guardian of Ghirapur','Liberate'])assert.equal(effect(k,'K').a[5],'Y',k+' only takes your own');
  assert.notEqual(effect('Skybind','K').a[5],'Y');
});
check('blink: exiled now, back under the owner at the next end step, not earlier',()=>{
  const b=put('Grizzly Bears',p,'bf',{p1:2});run('Skyskipper Duo','K',{tg:b.id});
  assert(!p.bf.some(i=>i.k==='Grizzly Bears'));assert.deepEqual(g.blk,[{id:b.id,c:p.i}]);
});
check('up to two target creatures: both get the bonus, a third does not',()=>{
  const [a,b,c]=[0,1,2].map(()=>put('Grizzly Bears'));
  run('Press the Advantage','p',{tgs:[a.id,b.id],tg:a.id});
  assert.deepEqual([a,b,c].map(E.pow),[4,4,2]);assert(E.has(a,'T')&&E.has(b,'T')&&!E.has(c,'T'));
});
check('up to two target creatures: one target is enough, the computer picks its own',()=>{
  const a=put('Grizzly Bears'),foe=put('Grizzly Bears',q);
  lands('Plains',3);const s=put('Dauntless Onslaught',p,'hand'),y=E.canCast(p,s);assert(y);E.cast(p,s,{pay:y});flush();
  assert.equal(E.pow(a),4);assert.equal(E.pow(foe),2);
});
check('Markov Waltzer: only your creatures',()=>{assert.equal(effect('Markov Waltzer','p').a[4],'mine')});
check('Curse of Vitality: you and every attacking opponent gain 2 life, the cursed player none',()=>{
  curse('Curse of Vitality',q);let l=g.players.map(x=>x.life);attack(p,q,2);
  assert.deepEqual(g.players.map((x,n)=>x.life-l[n]),[2,0,0,0]);
});
check('Curse of Vitality: an opponent attacks the cursed player',()=>{
  curse('Curse of Vitality',q);const l=g.players.map(x=>x.life);attack(r,q,1);
  assert.deepEqual(g.players.map((x,n)=>x.life-l[n]),[2,0,2,0]);
});
check('The Meep: base size is the mana value of the sacrificed creature',()=>{assert.deepEqual(effect('The Meep','bpt').a.slice(0,3),['sm','sm','A'])});
// a person chooses the targets
check('person: Skyskipper Duo waits for the target',()=>{
  put('Grizzly Bears');const s=put('Skyskipper Duo');E.etb(s);for(let n=0;g.stack.length&&n<9;n++)E.resolve();
  assert(p.tr.some(t=>t.f.op==='K'&&t.f.a[6]==='E'));assert(p.bf.some(i=>i.k==='Grizzly Bears'));
},false);
