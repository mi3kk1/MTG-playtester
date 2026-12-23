// Requests 120 and 124 to 127 (engine package 5).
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

const die=i=>{E.move(i,'gy');flush()};
// runs the active player's end step only
const toEnd=()=>{g.tasks=[{t:'end',p:0}];E.advance(1);flush()};

check('124 a creature that died returns at the next end step, not before',()=>{
  const a=put('Loyal Cathar');die(a);
  assert.deepEqual([names(p),names(p,'gy')],[[],['Loyal Cathar']]);
  toEnd();assert.deepEqual(names(p),['Unhallowed Cathar']);
});
check('124 Avacyn also brings back another nontoken creature, under your control',()=>{
  put('Avacyn, Angel of Horror');const b=put('Grizzly Bears',p,'bf',{o:1});die(b);
  assert.equal(names(q,'gy')[0],'Grizzly Bears');toEnd();
  assert.deepEqual(names(p),['Avacyn, Angel of Horror','Grizzly Bears']);
});
check('124 a card that left the graveyard in between does not return',()=>{
  const a=put('Loyal Cathar');die(a);E.move(a,'ex');toEnd();
  assert.deepEqual([names(p),names(p,'ex')],[[],['Loyal Cathar']]);
});
check('124 a card that left and came back is a new object',()=>{
  const a=put('Loyal Cathar');die(a);
  E.move(p.gy[0],'hand');E.move(p.hand.find(i=>i.k==='Loyal Cathar'),'gy');toEnd();
  assert.deepEqual([names(p),names(p,'gy')],[[],['Loyal Cathar']]);
});
check('124 The Locust God returns to its owner\'s hand',()=>{
  const a=put('The Locust God',p,'bf',{o:1});q.hand=[];die(a);
  toEnd();assert.deepEqual([names(q,'hand').includes('The Locust God'),p.hand.length],[true,0]);
});
check('124 Sneak Attack: haste, then sacrificed',()=>{
  const s=put('Sneak Attack');put('Serra Angel',p,'hand');lands('Mountain',1);
  const f=E.card(s).fx.filter(f=>f.tr[0]==='a');E.queue(p,s,f,{});flush();
  const c=p.bf.find(i=>i.k==='Serra Angel');assert(c);assert(E.has(c,'H'));
  toEnd();assert.deepEqual([spells(p),names(p,'gy')],[['Sneak Attack'],['Serra Angel']]);
});
check('124 a creature someone else took is not sacrificed by you',()=>{
  const s=put('Sneak Attack');put('Serra Angel',p,'hand');
  E.queue(p,s,E.card(s).fx.filter(f=>f.tr[0]==='a'),{});flush();
  const c=p.bf.find(i=>i.k==='Serra Angel');p.bf.splice(p.bf.indexOf(c),1);c.c=1;q.bf.push(c);
  toEnd();assert(q.bf.includes(c));
});
check('124 Otherworldly Journey brings the card back with a counter; a token stays away',()=>{
  const b=put('Grizzly Bears');
  const f=E.card(put('Otherworldly Journey',p,'gy')).fx;
  E.queue(p,p.gy[0],f.map(x=>({...x,tr:'e',tg:x.op==='K'?b.id:undefined})),{});flush();
  assert.equal(names(p,'ex')[0],'Grizzly Bears');toEnd();
  assert.deepEqual([names(p),p.bf[0].p1],[['Grizzly Bears'],1]);
});
check('120 creatures that die are seen from the graveyard, and the cost is paid once',()=>{
  lands('Swamp',3);put('Nether Traitor',p,'gy');const a=put('Grizzly Bears');die(a);
  assert.deepEqual([spells(p),p.bf.filter(i=>i.tap).length],[['Nether Traitor'],1]);
});
check('120 dying together or an opponent\'s creature is not enough',()=>{
  lands('Swamp',3);put('Nether Traitor');put('Grizzly Bears');
  const w=put('Wrath of God',p,'hand');p.pool={W:9};E.cast(p,w,{pay:E.canCast(p,w),x:0});flush();
  assert.deepEqual([names(p,'gy').includes('Nether Traitor'),names(p,'gy').includes('Grizzly Bears'),spells(p)],[true,true,[]]);
  die(put('Grizzly Bears',q));assert.deepEqual(spells(p),[]);
});
check('120 Boneyard Scourge only for a Dragon; Furious Forebear goes to the hand',()=>{
  lands('Swamp',4);put('Boneyard Scourge',p,'gy');die(put('Grizzly Bears'));
  assert.deepEqual(spells(p),[]);die(put('Shivan Dragon'));
  assert.deepEqual(spells(p),['Boneyard Scourge']);
  p.gy=[];lands('Plains',3);put('Furious Forebear',p,'gy');die(put('Grizzly Bears'));
  assert.deepEqual(names(p,'hand'),['Furious Forebear']);
});
check('125 a full party needs four creatures for the four roles',()=>{
  const a=put('Archpriest of Iona');const f=()=>E.cond('party',p,a,{});
  assert.equal(f(),false);
  for(const k of ['Goblin Piker','Elvish Warrior','Merfolk Looter'])put(k);
  assert.equal(f(),false);assert.equal(E.pow(a),3);put('Fugitive Wizard');assert.deepEqual([f(),E.pow(a)],[true,4]);
});
check('126 flash as long as you control a Desert',()=>{
  const w=put('Colossal Rattlewurm',p,'hand');assert.equal(E.hasFlash(p,w),false);
  put('Desert');assert.equal(E.hasFlash(p,w),true);assert.equal(E.hasFlash(p,put('Grizzly Bears',p,'hand')),false);
});
check('127 a computer names the color its own cards need, never the printed one',()=>{
  p.lib=[];for(let j=0;j<6;j++)put('Lightning Bolt',p,'lib');for(let j=0;j<2;j++)put('Grizzly Bears',p,'hand');
  const t=put('Thriving Bluff',p,'hand');E.playLand(p,t);flush();
  assert.equal(p.bf.find(i=>i.k==='Thriving Bluff').chosenColor,'G');
});
check('128 a token for the controller of the subject goes to that player',()=>{
  const T=()=>[p,q].map(seat=>seat.bf.filter(i=>i.t!=null).length);
  put('Seed the Land');E.etb(put('Forest',q));flush();assert.deepEqual(T(),[0,1]);
  E.etb(put('Forest'));flush();assert.deepEqual(T(),[1,1]);
});
check('129 "at the beginning of each combat" also triggers on another player\'s turn',()=>{
  put('Sentinel of the Eternal Watch',q);const a=put('Serra Angel'),b=put('Serra Angel',r);
  g.tasks=[{t:'attack',p:0}];E.advance(1);
  assert.equal(g.stack.length,1);flush();
  assert.deepEqual([!!a.tap,!!b.tap],[true,false]);
});
check('129 it stays quiet on its controller\'s own turn',()=>{
  put('Sentinel of the Eternal Watch');put('Serra Angel',q);
  g.tasks=[{t:'attack',p:0}];E.advance(1);assert.equal(g.stack.length,0);
});
check('124 the creature sacrificed as a cost returns, not the source',()=>{
  const s=put('The Guardian of Forever'),b=put('Grizzly Bears',p,'bf',{o:1});lands('Forest',4);
  const f=E.card(s).fx.find(f=>f.op==='nes'),a=E.abil(p,s,f);assert(a);
  const sac=E.payAbil(p,s,a);E.queue(p,{...s},[f],{sac});flush();
  assert.deepEqual(names(q,'gy'),['Grizzly Bears']);toEnd();
  assert.deepEqual([names(q),spells(p),b.o],[['Grizzly Bears'],['The Guardian of Forever'],1]);
});
