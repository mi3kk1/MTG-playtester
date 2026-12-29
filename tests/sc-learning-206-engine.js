// Requests 206 to 208: mana with "instead" and "that a land you control could produce", halves of a life total, library or hand,
// abilities as though with haste. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const token=(spec,seat=p,extra={})=>{const i={id:g.nid++,objectId:g.nid++,k:null,t:E.tokIx(spec),o:seat.i,c:seat.i,...extra};delete i.k;seat.bf.push(i);return i};
const on=i=>g.players.some(x=>x.bf.includes(i)),kill=i=>{g.ev=(g.ev||0)+1;E.move(i,'gy');E.sba();flush()};
const etb=k=>{g.ev=(g.ev||0)+1;const i=E.move(put(k,p,'hand'),'bf');E.etb(i);E.sba();flush();return i};

const makes=i=>{const x=E.sources(p).find(x=>x.i===i);return x?x.n+x.c.split('').sort().join(''):''};
check('206 River of Tears: {B} instead only in the turn you played a land',()=>{
  const r=put('River of Tears');p.land=0;assert.equal(makes(r),'1U');p.land=1;assert.equal(makes(r),'1B');
  g.active=1;assert.equal(makes(r),'1U','the land was played in your own turn');
});
check('206 Urza\'s lands need both others, on your side',()=>{
  const t=put('Urza\'s Tower'),m=put('Urza\'s Mine');assert.equal(makes(t),'1C');
  put('Urza\'s Power Plant',q);assert.equal(makes(t),'1C');
  const w=put('Urza\'s Power Plant');assert.deepEqual([t,m,w].map(makes),['3C','2C','2C']);
});
check('206 Leafkin Druid counts four creatures, Ilysian Caryatid power 4',()=>{
  const l=put('Leafkin Druid'),c=put('Ilysian Caryatid');put('Grizzly Bears');assert.equal(makes(l),'1G');assert.equal(makes(c),'1BGRUW');
  const b=put('Craw Wurm');assert.equal(makes(l),'2G');assert.equal(makes(c),'2BGRUW');kill(b);assert.equal(makes(l),'1G');assert.equal(makes(c),'1BGRUW');
});
check('206 Reflecting Pool adds only what your lands add, {C} too, and nothing alone',()=>{
  const r=put('Reflecting Pool'),r2=put('Reflecting Pool');put('Forest',q);assert.equal(makes(r),'');
  put('Island');assert.equal(makes(r),'1U');assert.equal(makes(r2),'1U');
  put('Wastes');assert.equal(makes(r),'1CU');put('Llanowar Elves');assert.equal(makes(r),'1CU','only lands count');
});
check('206 Reflecting Pool knows mana abilities with a cost of their own, Auras and Chromatic Lantern',()=>{
  const r=put('Reflecting Pool'),m=put('Gemstone Mine');assert.equal(makes(r),'1BGRUW');p.bf.splice(p.bf.indexOf(m),1);
  const h=put('Peat Bog');assert.equal(makes(r),'1B');p.bf.splice(p.bf.indexOf(h),1);
  const i=put('Island');assert.equal(makes(r),'1U');const a=put('Evil Presence',p,'bf',{at:i.id});assert.equal(makes(r),'1B');p.bf.splice(p.bf.indexOf(a),1);
  put('Wastes');put('Chromatic Lantern');assert(E.sources(p).find(x=>x.i===r).c.length>=5);
});
check('206 Harvester Druid adds a color, so never {C}',()=>{
  const d=put('Harvester Druid');put('Wastes');assert.equal(makes(d),'');put('Swamp');assert.equal(makes(d),'1B');
});
check('206 Exotic Orchard looks at the lands of the opponents',()=>{
  const o=put('Exotic Orchard');put('Forest');assert.equal(makes(o),'');put('Island',q);put('Reflecting Pool',r);assert.equal(makes(o),'1U');
});
check('206 Incubation Druid: three mana of one of these types with a +1/+1 counter',()=>{
  const d=put('Incubation Druid');put('Forest');assert.equal(makes(d),'1G');d.p1=1;assert.equal(makes(d),'3G');
});
check('208 Thousand-Year Elixir: {T} abilities at once, but no attack',()=>{
  const e=put('Llanowar Elves',p,'bf',{sick:1});assert.equal(makes(e),'');
  const x=put('Thousand-Year Elixir',q);assert.equal(makes(e),'','an opponent\'s does nothing');
  put('Thousand-Year Elixir');assert.equal(makes(e),'1G');assert(!E.canAtk(e));
});
// all effects of the first ability with this trigger
function run(k,tr,it={},tf){
  const src=put(k,p,'gy');it={g:g.nid++,id:src.id,p:0,...it};
  for(const f of E.card(src).fx.filter(f=>f.tr===tr))E.apply({...f,...(tf!=null&&{tf})},p,src,undefined,it);E.sba();flush();
}
const fill=(seat,z,n,k='Forest')=>{seat[z]=[];for(let j=0;j<n;j++)put(k,seat,z)};
check('207 half of the life, rounded up, of the damaged player only',()=>{
  q.life=17;run('Virtus the Veiled','h',{xc:1});assert.deepEqual([p.life,q.life,r.life],[40,8,40]);
  q.life=1;run('Virtus the Veiled','h',{xc:1});assert.equal(q.life,0);
});
check('207 Heartless Hidetsugu: every player on their own, rounded down',()=>{
  p.life=9;q.life=20;r.life=1;s.life=7;run('Heartless Hidetsugu','a|T');assert.deepEqual([p.life,q.life,r.life,s.life],[5,10,1,4]);
});
check('207 Traumatize and Fleet Swallower: half of that library',()=>{
  fill(q,'lib',9);run('Traumatize','S',{},1);assert.equal(q.lib.length,5);assert.equal(q.gy.length,4);
  run('Fleet Swallower','k',{},1);assert.equal(q.lib.length,2);
});
check('207 Fraying Omnipotence: life, hand and creatures of each player, rounded up',()=>{
  g.players.forEach((x,n)=>{x.life=10+n;fill(x,'hand',n+1);for(let j=0;j<=n;j++)put('Grizzly Bears',x)});
  run('Fraying Omnipotence','S');
  assert.deepEqual(g.players.map(x=>x.life),[5,5,6,6]);assert.deepEqual(g.players.map(x=>x.hand.length),[0,1,1,2]);
  assert.deepEqual(g.players.map(x=>x.bf.length),[0,1,1,2]);
});
check('207 Pox Plague counts all permanents and rounds down',()=>{
  for(let j=0;j<2;j++)put('Forest',q);put('Sol Ring',q);put('Grizzly Bears',q);put('Grizzly Bears',q);put('Forest',r);
  for(const x of g.players)x.hand=[];run('Pox Plague','S');assert.equal(q.bf.length,3);assert.equal(r.bf.length,1);
});
check('207 Peer into the Abyss: the same player draws and loses',()=>{
  fill(q,'lib',9);q.hand=[];q.life=13;fill(p,'lib',30);p.hand=[];
  const src=put('Peer into the Abyss',p,'gy'),it={g:g.nid++,id:src.id,p:0};
  E.card(src).fx.filter(f=>f.tr==='S').forEach((f,n)=>E.apply({...f,...(!n&&{tf:1})},p,src,undefined,it));
  assert.equal(q.hand.length,5);assert.equal(q.life,6);assert.equal(p.life,40);assert.equal(p.hand.length,0);
});
console.log(tests+' tests');
