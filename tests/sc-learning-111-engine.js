// Requests 111 to 113: party and life payments, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const names=seat=>seat.bf.map(i=>i.k).sort();
// the source hits or attacks seat: its triggers go on the stack
function hit(i,seat){E.queue(p,i,E.card(i).fx.filter(f=>f.tr==='h'),{subj:{...i},xc:seat.i,def:seat.i,amt:2});flush()}
function attack(i,seat,tr='k'){E.queue(p,i,E.card(i).fx.filter(f=>f.tr===tr),{subj:{...i},def:seat.i});flush()}

check('111 Trygon Predator destroys only something of the player it hit',()=>{
  const i=put('Trygon Predator');
  put('Sol Ring',q);put('Rhystic Study',r);put('Smothering Tithe',r);
  hit(i,q);
  assert.deepEqual([names(q),names(r)],[[],['Rhystic Study','Smothering Tithe']]);
  hit(i,q);assert.equal(r.bf.length,2,'nothing left at the player hit: no target');
  hit(i,r);assert.equal(r.bf.length,1);
});
check('111 Throat Slitter keeps its color exclusion',()=>{
  const i=put('Throat Slitter');put('Vampire Nighthawk',q);put('Grizzly Bears',r);
  hit(i,q);assert.deepEqual([names(q),names(r)],[['Vampire Nighthawk'],['Grizzly Bears']]);
});
check('111 an attack trigger taps a creature of the defending player',()=>{
  const i=put('Star-Crowned Stag'),a=put('Grizzly Bears',q),b=put('Serra Angel',r),mine=put('Hill Giant');
  attack(i,q);assert(a.tap);assert(!b.tap&&!mine.tap);
});
check('111 goad and gain control follow the player too',()=>{
  const i=put('Goblin Racketeer'),a=put('Grizzly Bears',q),b=put('Serra Angel',r);
  attack(i,q);assert.deepEqual([a.gd,b.gd],[[0],undefined]);
});
check('111 Skymark Roc: toughness 2 or less and the defending player',()=>{
  const i=put('Skymark Roc');put('Hill Giant',q);put('Grizzly Bears',r);
  attack(i,q);assert.deepEqual([names(q),names(r)],[['Hill Giant'],['Grizzly Bears']]);
  put('Grizzly Bears',q);attack(i,q);assert.deepEqual([names(q),names(r)],[['Hill Giant'],['Grizzly Bears']]);
});
check('111 a trigger that targets anything stays free',()=>{
  for(const k of ['Inferno Titan','Sower of Temptation'])assert(!E.find(k).fx.some(f=>f.a.some(x=>/defp/.test(x))),k);
});
check('112 the party is as large as possible',()=>{
  const n=()=>E.num('pty',p);
  assert.equal(n(),0);
  put('Mothdust Changeling');assert.equal(n(),1);
  const cleric=k=>E.card(k).t.includes('Cleric');
  const c=put('Soul Warden');assert(cleric(c));assert.equal(n(),2,'the changeling takes another role');
  put('Soul Warden');assert.equal(n(),2,'two Clerics, one role');
  put('Grizzly Bears');assert.equal(n(),2);
  put('Mothdust Changeling');put('Mothdust Changeling');assert.equal(n(),4);put('Mothdust Changeling');assert.equal(n(),4);
});
check('113 people may pay life down to 0, computers keep at least 1, nobody pays more than they have',()=>{
  const x=E.extras('p4');
  for(const [ai,life,ok] of [[false,3,false],[false,4,true],[true,4,false],[true,5,true]]){
    p.ai=ai;p.life=life;assert.equal(E.exOk(p,x,null),ok,`${ai?'computer':'person'} at ${life}`);
  }
});
console.log('sc-learning-111-engine: '+tests+' ok');
