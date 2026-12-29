// Requests 158 to 169, the computer side (a person: tests/server/learning-158.test.mjs). Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  if(z==='top')seat.lib.unshift(i);else seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<40;n++)E.resolve();assert.equal(g.stack.length,0)};
const enter=(k,seat=p,extra={})=>{const i=put(k,seat,'bf',extra);E.etb(i);flush();return i};
const lives=()=>g.players.map(x=>x.life);
const count=(seat,name)=>seat.bf.filter(i=>E.card(i).n===name).length;
const run=(k,seat=p,it={g:g.nid++})=>{const src=put(k,seat,'gy');for(const f of E.find(k).fx.filter(f=>f.tr==='S'))E.apply(f,seat,src,undefined,it);flush();return src};
const event=(tr,seat,it={})=>{E.evp(tr,seat,it);flush()};
const libs=seat=>seat.lib.map(i=>i.k);

check('158 a siege has only the abilities of the chosen word',()=>{
  const i=enter('Palace Siege');
  assert.equal(i.anchor,'Khans');
  put('Hill Giant',p,'gy');
  event('u',p);
  assert.deepEqual(lives(),[40,40,40,40]);assert(p.hand.some(x=>x.k==='Hill Giant'));
  i.anchor='Dragons';put('Hill Giant',p,'gy');
  event('u',p);
  assert.deepEqual(lives(),[42,38,38,38]);assert.equal(p.gy.filter(x=>x.k==='Hill Giant').length,1);
});
check('158 static abilities and leaving the battlefield follow the word',()=>{
  const i=enter('Frostcliff Siege'),b=put('Grizzly Bears');
  assert.equal(E.pow(b),2);i.anchor='Temur';E.sba();
  assert.equal(E.pow(b),3);assert(E.has(b,'H'));
  const o=enter('Outpost Siege');o.anchor='Dragons';
  const before=lives().reduce((a,x)=>a+x);E.move(b,'hand');flush();
  assert.equal(lives().reduce((a,x)=>a+x),before-1);
  o.anchor='Khans';const c=put('Grizzly Bears');E.move(c,'hand');flush();
  assert.equal(lives().reduce((a,x)=>a+x),before-1);
});
check('158 Citadel Siege taps a creature of the active opponent only',()=>{
  const i=enter('Citadel Siege');i.anchor='Dragons';
  const mine=put('Hill Giant'),a=put('Hill Giant',q),b=put('Hill Giant',r);
  g.active=1;E.evp('bcO',p,{xc:1});flush();
  assert(a.tap&&!b.tap&&!mine.tap);
});
check('159 comparing with each opponent',()=>{
  put('Grizzly Bears');put('Grizzly Bears');
  put('Grizzly Bears',q);put('Grizzly Bears',r);put('Grizzly Bears',r);
  const h=p.hand.length;enter('Voice of Many');
  assert.equal(p.hand.length-h,3,'all three control fewer than three creatures');
  for(let n=0;n<4;n++)put('Forest',s);
  enter('Oreskos Explorer');
  const beza=()=>{enter('Beza, the Bounding Spring')};
  q.life=41;const c=count(p,'Treasure'),l=p.life;beza();
  assert.equal(count(p,'Treasure'),c+1);assert.equal(p.life,l+4);assert.equal(count(p,'Fish'),0);
});
check('159 Keeper of the Accord looks at the player whose turn it is',()=>{
  put('Keeper of the Accord');
  put('Hill Giant',q);put('Hill Giant',q);put('Forest',r);
  put('Plains',p,'top');
  E.evp('zO',p,{xc:1});flush();assert.equal(count(p,'Soldier'),1);
  E.evp('zO',p,{xc:3});flush();assert.equal(count(p,'Soldier'),1);assert.equal(count(p,'Plains'),0);
  E.evp('zO',p,{xc:2});flush();assert.equal(count(p,'Plains'),1);assert(p.bf.find(i=>i.k==='Plains').tap);
});
check('160 damage to each other opponent leaves out the player who was hit',()=>{
  const h=put('Hydra Omnivore');
  E.apply(E.find('Hydra Omnivore').fx[0],p,h,undefined,{def:2,xc:2,amt:8});
  assert.deepEqual(lives(),[40,32,40,32]);
});
check('161 every player pays for their own creatures',()=>{
  put('Hill Giant');put('Hill Giant',q);put('Hill Giant',q);put('Darksteel Colossus',q);
  run('Deadly Tempest');
  assert.deepEqual(lives(),[39,38,40,40]);assert.equal(q.bf.length,1);
  put('Hill Giant');put('Hill Giant',r);const l=p.life;run('Kaya\'s Wrath');assert.equal(p.life,l+1);
});
check('162 reveal the top card: where it goes',()=>{
  put('Forest',p,'top');enter('Coiling Oracle');assert.equal(count(p,'Forest'),1);assert(!p.bf.find(i=>i.k==='Forest').tap);
  put('Hill Giant',p,'top');enter('Coiling Oracle');assert(p.hand.some(i=>i.k==='Hill Giant'));
  put('Forest',p,'top');enter('Neurok Familiar');assert.equal(p.gy.at(-1).k,'Forest');
  put('Hill Giant',p,'top');put('Lurking Predators');E.evp('C=',p,{xc:1});
  const n=p.lib.length;put('Forest',p,'top');put('Track Down',p,'gy');
  const h=p.hand.length;E.apply(E.find('Track Down').fx.find(f=>f.op==='rvt'),p,put('Track Down',p,'gy'),undefined,{});
  assert.equal(p.hand.length,h+1);assert.equal(p.lib.length,n);
  p.lib=[];enter('Coiling Oracle');
});
check('163 double every kind of counter',()=>{
  const b=put('Hill Giant',p,'bf',{p1:2,ct:{shield:1}}),e=put('Hill Giant',q,'bf',{p1:3});
  put('Grizzly Bears');
  enter('Deepglow Skate');
  assert.equal(b.p1,4);assert.equal(b.ct.shield,2);assert.equal(e.p1,3);
  const f=E.find('Vorel of the Hull Clade').fx[0];
  E.apply({...f,tg:e.id},p,put('Vorel of the Hull Clade'),undefined,{g:g.nid++});assert.equal(e.p1,6);
});
check('164 a counter that reaches the number triggers once',()=>{
  const c=put('Midnight Clock',p,'bf',{qc:10});put('Forest',p,'gy');put('Forest',p,'hand');
  E.put(c,'qc',1);flush();assert.equal(p.gy.length,1);
  E.put(c,'qc',1);flush();assert.equal(p.hand.length,7);assert.equal(p.gy.length,0);assert(p.ex.some(i=>i.k==='Midnight Clock'));
  const t=put('Political Triumph',p,'bf',{qc:3});put('Hill Giant');
  E.put(t,'qc',2);flush();assert(!p.bf.includes(t));assert.equal(p.bf.find(i=>i.k==='Hill Giant').p1,1);
});
check('164 Treasure Map: tokens, transform and no counters left',()=>{
  const m=put('Treasure Map',p,'bf',{qc:1}),act=()=>{for(const f of E.find('Treasure Map').fx.filter(f=>f.tr[0]==='a'))E.apply(f,p,{...m},undefined,{})};
  act();assert(!m.f);assert.equal(m.qc,2);
  act();assert(m.f);assert.equal(count(p,'Treasure'),3);assert(!m.qc);
});
check('165 Academy Manufactor makes one of each',()=>{
  put('Academy Manufactor');enter('Thraben Inspector');
  assert.deepEqual(['Clue','Food','Treasure'].map(n=>count(p,n)),[1,1,1]);
  put('Academy Manufactor');enter('Thraben Inspector');
  assert.deepEqual(['Clue','Food','Treasure'].map(n=>count(p,n)),[4,4,4]);
  enter('Thraben Inspector',q);assert.deepEqual(['Clue','Food','Treasure'].map(n=>count(q,n)),[1,0,0]);
});
check('166 the greatest power is sacrificed, not the weakest creature',()=>{
  put('Grizzly Bears',q);put('Hill Giant',q);put('Serra Angel',q);
  run('Crackling Doom');
  assert.deepEqual(q.bf.map(i=>i.k),['Grizzly Bears','Hill Giant']);assert.deepEqual(lives(),[40,38,38,38]);
});
check('167 cards milled this way and in graveyards',()=>{
  for(const k of ['Forest','Hill Giant','Forest','Hill Giant'])put(k,p,'top');
  enter('Gorging Vulture');assert.equal(p.life,42);
  put('Hill Giant',q,'gy');put('Hill Giant',q,'gy');put('Hill Giant',q,'gy');
  const h=p.hand.length,a=put('Corpse Augur');E.move(a,'gy');flush();
  assert.equal(p.hand.length-h,3);assert.equal(p.life,39);
  put('Shock',p,'gy');put('Shock',p,'ex');put('Shock',q,'gy');
  assert.equal(E.pow(put('Crackling Drake')),2);
  for(const k of ['Forest','Forest','Forest'])put(k,p,'top');
  assert.equal(enter('Ravenous Gigamole').p1,1);
  put('Hill Giant',p,'top');assert(!enter('Ravenous Gigamole').p1);
});
check('168 five copies with kicker, one without',()=>{
  const t=put('Hill Giant',q),f=E.find('Rite of Replication').fx.find(f=>f.op==='cp');
  E.apply({...f,tg:t.id},p,put('Rite of Replication',p,'gy'),undefined,{kick:1});flush();
  assert.equal(count(p,'Hill Giant'),5);
  E.apply({...f,tg:t.id},p,put('Rite of Replication',p,'gy'),undefined,{});flush();
  assert.equal(count(p,'Hill Giant'),6);
});
check('168 Mirage Mirror is itself again at the end of the turn',()=>{
  const m=put('Mirage Mirror'),t=put('Serra Angel',q);
  E.apply({...E.find('Mirage Mirror').fx[0],tg:t.id},p,m,undefined,{});
  assert.equal(E.card(m).n,'Serra Angel');assert(!E.has(m,'H'));
  E.cleanup?.(p);assert.equal(E.card(m).n,'Mirage Mirror');
});
check('169 the smaller effects',()=>{
  put('Shock',q,'gy');put('Shock',p,'gy');
  E.apply(E.find('Soul-Guide Lantern').fx.find(f=>f.op==='G'&&f.a[0]==='O'),p,put('Soul-Guide Lantern'),undefined,{});
  assert.equal(q.gy.length,0);assert.equal(p.gy.length,1);
  put('Patron of the Vein');const v=put('Vampire Nighthawk'),d=put('Hill Giant',q);
  E.move(d,'gy');flush();assert.equal(q.gy.length,0);assert(q.ex.some(i=>i.k==='Hill Giant'));assert.equal(v.p1,1);
  const safe=put('Hill Giant',r,'bf',{ct:{fate:1}}),gone=put('Hill Giant',r);
  for(const f of E.find('Oblivion Stone').fx.filter(f=>f.tr==='a5|Ts'))E.apply(f,p,put('Oblivion Stone'),undefined,{});
  assert(r.bf.includes(safe)&&!r.bf.includes(gone));assert(!safe.ct?.fate);
});
check('169 Oblation: the owner draws, not the controller',()=>{
  const t=put('Hill Giant',q);t.o=2;const h=[q.hand.length,r.hand.length];
  const src=put('Oblation',p,'gy'),it={g:g.nid++};
  E.find('Oblation').fx.forEach((f,n)=>E.apply(n?f:{...f,tg:t.id},p,src,undefined,it));
  assert.deepEqual([q.hand.length-h[0],r.hand.length-h[1]],[0,2]);
});
check('169 Thunderbreak Regent hits the player whose spell targets a Dragon',()=>{
  const d=put('Thunderbreak Regent',q),shot=seat=>{
    const i=put('Murder',seat,'hand');E.cast(seat,i,{pay:{},x:0,free:1});
    const n=g.stack.length;flush();return n;
  };
  assert.equal(shot(r),2,'the spell and the trigger');
  assert.deepEqual(lives(),[40,40,37,40]);assert(!q.bf.includes(d));
  const own=put('Thunderbreak Regent',q);put('Hill Giant',q);
  own.kw='';E.move(own,'hand');
});
check('168 a computer aims Mirage Mirror when it activates it, not past hexproof',()=>{
  const m=put('Mirage Mirror');put('Slippery Bogle',q);const t=put('Hill Giant',q);
  const L=E.aim(p,E.find('Mirage Mirror').fx.map(f=>({...f})),{id:m.id});
  assert.equal(L[0].tg,t.id);
});
check('Detection Tower lifts hexproof only, Arcane Lighthouse shroud too',()=>{
  const bogle=put('Slippery Bogle',q),shroud=put('Argothian Enchantress',q);
  const use=k=>E.apply(E.find(k).fx.find(f=>f.op==='nh'),p,put(k),undefined,{});
  use('Detection Tower');assert(!E.has(bogle,'X'));assert(E.has(shroud,'9'));
  use('Arcane Lighthouse');assert(!E.has(shroud,'9'));
});
