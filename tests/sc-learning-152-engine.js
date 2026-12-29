// Requests 152 to 157, the computer side (a person: tests/server/learning-152.test.mjs). Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{},land:0});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const enter=(k,seat=p)=>{const i=put(k,seat);E.etb(i);flush();return i};
const lives=()=>g.players.map(x=>x.life);
const fx=k=>E.find(k).fx;
const drawStep=seat=>{g.active=seat.i;E.drawStep(seat);flush()};

check('152 "target opponent" from the data is never the player themselves',()=>{
  for(const [k,op] of [['Tezzeret, Master of Metal','L'],['Essence Depleter','L'],['Flayer Drone','L'],['Ravenous Rats','Q'],['Mind Sculpt','I'],['Cruel Edict','E'],['Hunted Dragon','O'],['Secret Rendezvous','D']])
    assert(fx(k).some(f=>f.op===op&&f.foe),k);
  for(const k of ['Kiss of Death','Searing Flesh','Mogg Maniac'])assert(fx(k).some(f=>f.op==='K'&&f.foe),k);
  // "target player" keeps every player
  for(const [k,op] of [['Mind Rot','Q'],['Tome Scour','I'],['Ancestral Recall','D'],['Lava Spike','K']])
    assert(fx(k).some(f=>f.op===op&&!f.foe),k);
  // both words on one card: each part has its own
  assert(fx('Cult Guildmage').some(f=>f.op==='Q'&&!f.foe)&&fx('Cult Guildmage').some(f=>f.op==='K'&&f.foe));
  assert(fx('Witherbloom Command').some(f=>f.op==='I'&&!f.foe)&&fx('Witherbloom Command').some(f=>f.op==='L'&&f.foe));
});
check('152 a computer passes over opponents with hexproof and never picks itself',()=>{
  put('Leyline of Sanctity',q);put('Leyline of Sanctity',r);
  const before=lives();enter('Geralf\'s Messenger');
  assert.deepEqual(lives().map((x,i)=>before[i]-x),[0,0,0,2]);
  put('Leyline of Sanctity',s);const again=lives();enter('Geralf\'s Messenger');
  assert.deepEqual(lives(),again,'no legal target: nothing happens');
});
check('153 fear: only artifact or black creatures block it',()=>{
  const a=put('Hooded Kavu',p),n=put('Fear'),bears=put('Grizzly Bears',p);n.at=bears.id;
  const green=put('Hill Giant',q),black=put('Gravedigger',q),art=put('Ornithopter',q);
  assert(E.has(bears,'8'));assert(!E.has(a,'8'));
  assert.deepEqual([green,black,art].map(b=>!!E.canBlock(b,bears)),[false,true,true]);
  // intimidate still asks for a shared color or an artifact
  assert(/i/.test(E.find('Bladetusk Boar').kw));
});
check('153 shroud stops its own controller too; hexproof doesn\'t',()=>{
  const elite=put('Kashi-Tribe Elite'),b=put('Grizzly Bears'),n=put('Lightning Greaves');n.at=b.id;
  assert(E.has(b,'9')&&E.has(b,'X'));
  const spell={...fx('Giant Growth').find(f=>f.op==='p')};
  assert(!E.fit(b,'Creature.kwT',p));
  const h=put('Slippery Bogle');
  assert(E.has(h,'X')&&!E.has(h,'9'));
  void elite;void spell;
});
check('153 shroud: a computer player does not aim at its own creature either',()=>{
  // [card in hand or on the battlefield, zone, what is measured on a creature]
  const got=(k,zone,read,hosts=['Blastoderm','Llanowar Elves'])=>{
    for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],pool:{}});
    const L=hosts.map(h=>put(h));put(k,p,zone);
    for(let n=0;n<4;n++)put('Forest');
    for(let n=0;n<4;n++)E.aiAct(p);
    flush();return L.map(read);
  };
  const holds=k=>i=>p.bf.some(x=>x.k===k&&x.at===i.id);
  assert.deepEqual(got('Rancor','hand',holds('Rancor')),[false,true]);
  assert.deepEqual(got('Rancor','hand',holds('Rancor'),['Slippery Bogle']),[true]); // hexproof doesn't stop its controller
  assert.deepEqual(got('Rancor','hand',holds('Rancor'),['Blastoderm']),[false]);
  assert.equal(p.hand.length,1,'without a legal host the Aura stays in hand');
  assert.deepEqual(got('Bonesplitter','bf',holds('Bonesplitter')),[false,true]);
  assert.deepEqual(got('Giant Growth','hand',i=>i.mp||0,['Blastoderm']),[0]);
  // an Aura put onto the battlefield doesn't target
  assert.equal(E.auraHost(p,put('Rancor')).k,'Blastoderm');
});
check('review: "hexproof from" is a keyword that Arcane Lighthouse removes; Midnight Oil draws once',()=>{
  for(const k of ['Sporeweb Weaver','General Ferrous Rokiric','Breaker of Creation'])assert(fx(k).some(f=>f.op==='hxf'&&f.a.at(-1)==='h'),k);
  const oil=put('Midnight Oil',p,'bf',{qc:7}),n=p.hand.length;
  drawStep(p);
  assert.deepEqual([p.hand.length-n,oil.qc],[2,5]);
  assert.equal(fx('Wave of Terror').filter(f=>f.tr==='dr').length,1);
});

check('154 draw step triggers come after the draw, not at upkeep',()=>{
  put('Howling Mine',q);const f=fx('Howling Mine')[0];
  assert.equal(f.tr,'drA');
  p.hand=[];drawStep(p);assert.equal(p.hand.length,2);
  q.bf[0].tap=1;p.hand=[];drawStep(p);assert.equal(p.hand.length,1,'tapped: nothing more');
});
check('154 a skipped draw step has no triggers',()=>{
  put('Howling Mine');put('Yawgmoth\'s Bargain');p.hand=[];drawStep(p);assert.equal(p.hand.length,0);
});
check('154 Mana Vault hurts in the draw step only while it is tapped',()=>{
  const v=put('Mana Vault',p,'bf',{tap:1}),l=p.life;drawStep(p);assert.equal(p.life,l-1);
  v.tap=0;drawStep(p);assert.equal(p.life,l-1);
});
check('154 Well of Ideas: two for you, one for each other player in their own step',()=>{
  put('Well of Ideas');p.hand=[];q.hand=[];
  drawStep(p);assert.deepEqual([p.hand.length,q.hand.length],[3,0]);
  drawStep(q);assert.deepEqual([p.hand.length,q.hand.length],[3,2]);
});
check('155 Teferi\'s Puzzle Box: the hand goes under the library, as many are drawn',()=>{
  put('Teferi\'s Puzzle Box',q);p.hand=[];const a=put('Hill Giant',p,'hand'),b=put('Shock',p,'hand'),n=p.lib.length,other=q.hand.length;
  drawStep(p);
  assert.equal(p.hand.length,3);assert.equal(p.lib.length,n-1);assert.equal(q.hand.length,other);
  assert(!p.hand.some(i=>i.id===a.id||i.id===b.id));
  assert(p.lib.slice(-3).some(i=>i.id===a.id)&&p.lib.slice(-3).some(i=>i.id===b.id));
});
check('155 The Immortal Sun: nobody activates loyalty abilities while it is there',()=>{
  const w=put('Liliana Vess',p,'bf',{loy:5}),f=fx('Liliana Vess').find(f=>f.tr==='L+1');
  assert(E.abil(p,w,f));
  const sun=put('The Immortal Sun',q);assert.equal(E.abil(p,w,f),null);
  q.bf.splice(q.bf.indexOf(sun),1);assert(E.abil(p,w,f));
});
check('156 "that many" from one event counts once',()=>{
  const w=put('Woodland Champion'),art=put('Ingenious Artillerist');
  g.ev=5;const l=q.life;
  for(const f of fx('Raise the Alarm').filter(f=>f.tr==='S'))E.apply(f,p,null,undefined,{});
  flush();
  assert.equal(E.pow(w),4);assert.equal(q.life,l);void art;
});
check('156 the wrong half of a card no longer happens',()=>{
  const sg=put('Sengir Vampire',q),b=put('Grizzly Bears',q);
  enter('Sharpshooter Elf');
  assert(q.bf.includes(b),'only a creature with flying');void sg;
});
check('156 exile until Prison Realm leaves',()=>{
  const b=put('Serra Angel',q),i=enter('Prison Realm');
  assert(!q.bf.includes(b));
  E.sacr(i);E.sba();flush();
  assert(q.bf.some(x=>x.k==='Serra Angel'));
});
check('157 tokens that are enchantments',()=>{
  for(const k of ['Aerie Worshippers','Forlorn Pseudamma','God-Favored General','Pheres-Band Raiders','Satyr Nyx-Smith'])
    assert(/Enchantment/.test(E.TOK[+fx(k).find(f=>f.op==='O').a[1]].t),k);
});
console.log(tests+' tests');
