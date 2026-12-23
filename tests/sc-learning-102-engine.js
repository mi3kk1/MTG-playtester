// Requests 94, 96, 98, 99, 101 and 102-107, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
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
const act=(i,op,x)=>{
  const f=E.card(i).fx.find(f=>f.op===op&&/^a/.test(f.tr)),a=E.abil(p,i,f,x==null?{}:{x});assert(a,'can activate');
  E.payAbil(p,i,a);E.queue(p,i,E.card(i).fx.filter(z=>z.tr===f.tr),{id:i.id,activated:1,x:a.x});flush();
};

// ---- Second Chance
check('Second Chance: nothing above 5 life, one extra turn at 5, then it is gone',()=>{
  const s=put('Second Chance');p.life=6;E.evp('u',p);flush();assert(on(s));
  const before=JSON.stringify(g.extra??g.xt??null);
  p.life=5;E.evp('u',p);flush();assert(!on(s),'sacrificed');
  assert(g.log.some(l=>/extra turn/.test(JSON.stringify(l))),'extra turn '+before);
});

// ---- 98: exile, return at the next end step
check('98 Flickerwisp exiles another permanent, never itself, and a token is gone for good',()=>{
  const t=put('Grizzly Bears',q,'bf',{t:2,tk:1}),w=enter('Flickerwisp');
  assert(on(w));assert(!on(t));assert.equal((g.blk||[]).length,0,'a token does not return');
});
check('98 a card returns under its owner\'s control',()=>{
  const b=put('Grizzly Bears',p);b.o=q.i;
  E.apply({...E.parseFx('S:K,c,x,1,,Creature,,E'),tg:b.id},p,put('Forest'),undefined,{});
  assert(!on(b));assert.deepEqual(g.blk,[{id:b.id,c:q.i}]);
});
check('98 Mistmeadow Witch may exile itself, Roon may not',()=>{
  const f=k=>E.find(k).fx.find(f=>f.op==='K');
  assert(E.fit({...put('Grizzly Bears')},'Creature',p));
  assert.equal(f('Mistmeadow Witch').a[4],'Creature');assert.equal(f('Roon of the Hidden Realm').a[4],'Creature.oth');
});

// ---- 99: base power and toughness of a group
check('99 Biomass Mutation: X/X, counters still add, later creatures and opponents are unaffected',()=>{
  const a=put('Grizzly Bears',p,'bf',{p1:1}),b=put('Shivan Dragon'),foe=put('Grizzly Bears',q);
  E.apply(E.parseFx('S:bpt,x,x,A'),p,put('Forest'),undefined,{x:3});
  assert.deepEqual([E.pow(a),E.tou(a),E.pow(b),E.tou(b),E.pow(foe)],[4,4,3,3,2]);
  assert.equal(E.pow(put('Shivan Dragon')),5,'entered later');
  g.turns++;assert.equal(E.pow(b),5,'next turn');
});
check('99 Mirror Entity gives all creature types for the turn',()=>{
  const bear=put('Grizzly Bears'),m=put('Mirror Entity');lands('Plains',4);
  assert(!E.fit(bear,'Goblin',p));act(m,'bpt',4);
  assert(E.fit(bear,'Goblin',p));assert.equal(E.pow(bear),4);assert.equal(E.pow(m),4);
  g.turns++;assert(!E.fit(bear,'Goblin',p));
});

// ---- 96: Steel Hellkite
function hellkite(){
  const h=put('Steel Hellkite'),two=put('Grizzly Bears',q),three=put('Hill Giant',q),other=put('Grizzly Bears',r);
  const land=put('Forest',q),mine=put('Grizzly Bears');lands('Mountain',6);return{h,two,three,other,land,mine};
}
check('96 Steel Hellkite destroys only permanents of the player it hit, with exactly that mana value',()=>{
  const x=hellkite();E.noteHit(x.h,q);act(x.h,'W',2);
  assert(!on(x.two));assert(on(x.three)&&on(x.other)&&on(x.land)&&on(x.mine));
});
check('96 without damage this turn it destroys nothing; X=0 spares lands',()=>{
  const x=hellkite();act(x.h,'W',2);assert(on(x.two));
  E.noteHit(x.h,q);g.turns++;x.h.oc=null;x.h.used=0;for(const i of p.bf)i.tap=0;act(x.h,'W',2);assert(on(x.two),'last turn');
  const y=hellkite();E.noteHit(y.h,q);act(y.h,'W',0);assert(on(y.land));
});
check('96 a new Steel Hellkite does not remember, and the computer names a useful X',()=>{
  const x=hellkite();E.noteHit(x.h,q);x.h.objectId=g.nid++;assert(!E.fit(x.two,'hitBy'+x.h.id,p));
  E.noteHit(x.h,q);for(const i of [1,2])put('Shivan Dragon',q);lands('Mountain',3);
  assert.equal(E.abil(p,x.h,E.card(x.h).fx.find(f=>f.op==='W')).x,6);
});

// ---- 101: Decimate
check('101 Decimate can\'t be cast without all four targets',()=>{
  lands('Mountain',2);lands('Forest',2);const d=put('Decimate',p,'hand');
  put('Sol Ring',q);put('Grizzly Bears',q);put('Forest',q);assert(!E.canCast(p,d));
  put('Pacifism',q);assert(E.canCast(p,d));
});
check('101 Decimate destroys one of each',()=>{
  lands('Mountain',2);lands('Forest',2);const L=[put('Sol Ring',q),put('Grizzly Bears',q),put('Forest',q),put('Glorious Anthem',q)];
  const y=E.cast(p,put('Decimate',p,'hand'),{pay:E.canCast(p,p.hand[0])});assert(y);flush();
  assert(L.every(i=>!on(i)));
});

// ---- 94: enchanted player
const attack=(seat,victim,n,k='Grizzly Bears')=>{g.active=seat.i;g.cb=null;const L=[];for(let j=0;j<n;j++)L.push(put(k,seat));E.declare(seat,L.map(i=>({id:i.id,def:victim.i})));flush();return L};
check('94 Curse of Opulence: once per attack, and an attacking opponent gets one too',()=>{
  curse('Curse of Opulence',q);attack(p,q,3);assert.equal(count('Gold'),1,'you attack: only you');
  attack(r,q,1);assert.equal(count('Gold'),2);assert.equal(count('Gold',r),1);
});
check('94 another player attacked, or a planeswalker: nothing',()=>{
  curse('Curse of Opulence',q);attack(p,r,2);assert.equal(count('Gold'),0);
  const w=put('Jace Beleren',q,'bf',{loy:3}),b=put('Grizzly Bears');g.cb=null;
  E.declare(p,[{id:b.id,def:q.i,pw:w.id}]);flush();assert.equal(count('Gold'),0);
});
check('94 Curse of Predation, Curse of the Forsaken: each attacking creature',()=>{
  curse('Curse of Predation',q);curse('Curse of the Forsaken',q);const life=r.life,mine=p.life;
  const L=attack(r,q,2);assert(L.every(i=>i.p1===1));assert.equal(r.life,life+2);assert.equal(p.life,mine);
  assert(attack(r,p,1).every(i=>!i.p1),'you are attacked');
});
check('94 Curse of Death\'s Hold shrinks only the creatures of enchanted player',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant',q),c=put('Hill Giant',r);curse('Curse of Death\'s Hold',q);
  assert.deepEqual([a,b,c].map(E.pow),[3,2,3]);
});

// ---- 102, 103: divided damage with a cost and with a second part
check('102 Kuldotha Flamefiend: no artifact, no damage; a cheap artifact is sacrificed',()=>{
  const foe=put('Shivan Dragon',q,'bf',{dmg:1});enter('Kuldotha Flamefiend');assert(on(foe));assert(!foe.dmg||foe.dmg===1);
  const gold=put('Ornithopter');enter('Kuldotha Flamefiend');assert(!on(gold),'paid');assert(!on(foe));
});
check('103 Iron Fist: the counters arrive in the same resolution',()=>{
  const i=put('Iron Fist, Hero for Hire'),foe=put('Shivan Dragon',q);lands('Mountain',8);
  const f=E.card(i).fx.find(f=>f.op==='divide'),a=E.abil(p,i,f);E.payAbil(p,i,a);
  E.queue(p,i,E.card(i).fx.filter(z=>z.tr===f.tr),{id:i.id,activated:1});
  assert.equal(g.stack.length,1);E.resolve();assert.equal(i.p1,5);assert.equal(g.stack.length,0);assert(!on(foe));
});

// ---- 104: counting what is attached to the equipped creature
check('104 Golem-Skin Gauntlets count Equipment on the creature, not elsewhere',()=>{
  const b=put('Grizzly Bears'),e=put('Golem-Skin Gauntlets'),s=put('Bonesplitter');E.attach(e,b);assert.equal(E.pow(b),3);
  E.attach(s,b);assert.equal(E.pow(b),2+2+2);const c=put('Hill Giant');E.attach(s,c);assert.equal(E.pow(b),3);
});

// ---- 105-107
check('105 the source of a cast trigger returns, not the spell',()=>{
  const o=put('Ojutai Exemplars'),spell=put('Opt',p,'gy');
  for(const x of ['xs','rbi,t,,o'])E.apply(E.parseFx('c=nonCreature:'+x),p,o,undefined,{id:o.id,g:77,subj:{id:spell.id,c:0}});
  const back=p.bf.find(i=>i.k==='Ojutai Exemplars');assert(back&&back.tap);assert.equal(p.gy.length,1);
});
check('106 Burning Cloak: the damage hits the pumped creature',()=>{
  const foe=put('Grizzly Bears',q),mine=put('Hill Giant');put('Mountain');
  E.cast(p,put('Burning Cloak',p,'hand'),{});flush();assert(!on(foe));assert(on(mine)&&!mine.dmg);
});
check('106 without a creature that dies the computer pumps one of its own that survives',()=>{
  const foe=put('Shivan Dragon',q),mine=put('Hill Giant');
  E.cast(p,put('Burning Cloak',p,'hand'),{});flush();assert(on(foe)&&!foe.dmg);assert.equal(mine.dmg,2);assert.equal(E.pow(mine),5);
});
check('107 Prismabasher pumps at most as many creatures as there are colors',()=>{
  const L=[put('Hill Giant'),put('Grizzly Bears'),put('Grizzly Bears')],foe=put('Shivan Dragon',q);enter('Prismabasher');
  const up=p.bf.filter(i=>i.mp);assert.equal(up.length,2,'red and green');assert(up.every(i=>i.mp===2&&i.mq===2));assert(!foe.mp);assert(L.some(i=>!i.mp));
});

// ---- the cards are automatic, what is still missing asks
check('cards of these requests are automatic',()=>{
  for(const k of ['Second Chance','Flickerwisp','Steel Hellkite','Mirror Entity','Decimate','Curse of Opulence','Kuldotha Flamefiend',
    'Iron Fist, Hero for Hire','Golem-Skin Gauntlets','Ojutai Exemplars','Burning Cloak','Prismabasher','Profane Command'])assert(!E.find(k).un,k);
  for(const k of ['Curse of Echoes','Curse of Bloodletting','Chaotic Transformation','Venser, the Sojourner'])assert(E.find(k).un,k);
});
console.log('sc-learning-102-engine: '+tests+' ok');
