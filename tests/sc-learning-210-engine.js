// Request 210: more amounts (opponents attacked, mana spent, "that player's" hand and permanents, last known power),
// cdm and dice. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
const random=Math.random;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}finally{E.RND=random}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const many=(k,n,seat=p,z='bf')=>Array.from({length:n},()=>put(k,seat,z));
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const on=i=>g.players.some(x=>x.bf.includes(i));
const lib=seat=>{seat.lib=[];many('Forest',40,seat,'lib')};
const cast=(k,seat=p,x)=>{const i=put(k,seat,'gy'),it={g:g.nid++,id:i.id,p:seat.i};E.card(i).fx.filter(f=>f.tr==='S').forEach((f,n)=>E.apply(x&&!n?{...f,tg:x.id}:f,seat,i,undefined,it));E.sba();flush();return i};
const etb=(k,extra)=>{g.ev=(g.ev||0)+1;const i=E.move(put(k,p,'hand'),'bf',extra);E.etb(i);E.sba();flush();return i};
const event=(tr,seat,it={})=>{E.evp(tr,seat,it);E.sba();flush()};
const use=(i,n=0)=>{const seat=g.players[i.c],it={g:g.nid++,id:i.id,p:seat.i};E.card(i).fx.filter(f=>f.tr[0]==='a').slice(n).forEach(f=>E.apply(f,seat,i,undefined,it));E.sba();flush()};
const attack=(seat,...L)=>{Object.assign(g,{active:seat.i,stack:[],cb:null});E.declare(seat,L.map(([i,d])=>({id:i.id,def:d.i})));E.sba();flush()};
const hit=(seat,i,d)=>{Object.assign(g,{active:seat.i,stack:[],once:{},cb:{p:seat.i,atks:[{id:i.id,def:d.i}],bl:{},s:0}});E.combatDmg();E.sba();flush();g.cb=null};
const creatures=seat=>seat.bf.filter(i=>E.card(i).cr).length;
// the next dice show these numbers
const dice=(faces,...L)=>{E.RND=()=>L.length?(L.shift()-.5)/faces:.5};

// ---------- amounts ----------
check('Opponents you attacked this turn: each once, over all combats, not a planeswalker',()=>{
  const k=put('Korok, Liberated Rage'),a=put('Grizzly Bears'),b=put('Grizzly Bears');
  attack(p,[a,q],[b,q]);assert.equal(E.num('foesHit',p,{}),1);
  for(const i of [a,b])i.tap=0;
  attack(p,[k,r],[a,q]);assert.equal(E.num('foesHit',p,{}),2);assert.equal(E.pow(a),4,'Korok: +2/+2');
  g.turns++;assert.equal(E.num('foesHit',p,{}),0,'only this turn');
  const w=put('Jace Beleren',s,'bf',{loy:3});a.tap=0;g.cb=null;E.declare(p,[{id:a.id,def:3,pw:w.id}]);flush();
  assert.equal(E.num('foesHit',p,{}),0,'attacking a planeswalker is not attacking the player');
});
check('Martok: one counter on each of up to X creatures, X opponents attacked; none against a planeswalker only',()=>{
  const m=put('Martok, Hero of the Empire'),a=put('Grizzly Bears'),b=put('Grizzly Bears'),c=put('Grizzly Bears');
  attack(p,[a,q],[b,r]);
  assert.equal([m,a,b,c].filter(i=>i.p1===1).length,2);assert(![m,a,b,c].some(i=>i.p1>1));
  for(const i of [m,a,b,c]){i.tap=0;i.p1=0}
  g.turns++;const w=put('Jace Beleren',s,'bf',{loy:3});g.cb=null;E.declare(p,[{id:a.id,def:3,pw:w.id}]);flush();
  assert.equal([m,a,b,c].filter(i=>i.p1).length,0);
});
check('Mana spent: a permanent, a trigger on a spell, a copy or a free spell has none',()=>{
  const spent={colors:{G:3,C:2},sources:[]};
  assert.equal(E.num('manaIt',p,{spent}),5);assert.equal(E.num('manaIt',p,{}),0);
  const x=put('Grizzly Bears',p,'bf',{spent});assert.equal(E.num('manaIt',p,{id:x.id}),5);
  lib(p);many('Forest',6);many('Island',6);const w=put('Aberrant Manawurm'),d=put('Divination',p,'hand');
  const pay=E.planPay(p,E.card(d).c);E.cast(p,d,{pay:{pl:pay}});flush();
  assert.equal(E.pow(w),+E.card(w).p+3,'three mana for Divination');
});
check('Memory Deluge looks at as many cards as mana was spent',()=>{
  lib(p);many('Island',8);const d=put('Memory Deluge',p,'hand'),n=p.hand.length;
  E.cast(p,d,{pay:{pl:E.planPay(p,E.card(d).c)}});flush();
  assert.equal(p.hand.length,n-1+2);assert.equal(p.lib.length,38);
});
check('That player\'s hand: Viseling, Dreamborn Muse, Price of Knowledge',()=>{
  put('Viseling');lib(q);many('Forest',6,q,'hand');many('Forest',7,p,'hand');
  g.active=1;event('uO',p,{xc:1});assert.equal(q.life,38);
  q.hand.length=3;event('uO',p,{xc:1});assert.equal(q.life,38,'never less than none');
  put('Dreamborn Muse');event('uA',p,{xc:1});assert.equal(q.lib.length,37);assert.equal(q.gy.length,3);
});
check('What the damaged or defending player controls',()=>{
  const t=put('Terra Ravager'),m=put('Emissary of Hope');many('Forest',3,q);many('Forest',5,r);many('Forest',9);many('Sol Ring',2,r);
  attack(p,[t,q]);assert.equal(E.pow(t),+E.card(t).p+3);
  hit(p,m,r);assert.equal(p.life,42);
  put('Citadel of Pain');q.bf[0].tap=1;g.active=1;const n=q.life;event('zA',p,{xc:1});assert.equal(q.life,n-2,'only untapped lands');
});
check('Graveyards: opponents\' cards, card types, and creatures that died under your control',()=>{
  const c=put('Consuming Aberration'),w=put('Wight of Precinct Six'),n=put('Nighthawk Scavenger');
  put('Grizzly Bears',q,'gy');put('Sol Ring',q,'gy');put('Forest',r,'gy');put('Murder',p,'gy');
  assert.equal(E.pow(c),3);assert.equal(E.pow(w),2);
  assert.equal(E.pow(n),4,'1 plus creature, artifact, land');assert.equal(E.tou(n),3);
  lib(p);const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);E.move(a,'gy');E.move(b,'gy');
  etb("Liliana's Standard Bearer");assert.equal(p.hand.length,1);
});
check('Commander: mana value on the battlefield or in the command zone, not in the hand',()=>{
  lib(p);p.cmd=[];put('Craw Wurm',p,'cmd',{cmd:1});cast('Stinging Study');assert.equal(p.hand.length,6);assert.equal(p.life,34);
  p.hand=[];const c=p.cmd.pop();p.hand.push(c);cast('Stinging Study');assert.equal(p.life,34);
  p.hand=[];q.bf.push({...c,c:1});cast('Stinging Study');assert.equal(p.life,28,'yours, even when someone else controls it');
});
check('Discarded and hand counts',()=>{
  lib(p);many('Forest',3,p,'hand');cast('Change of Fortune');assert.equal(p.hand.length,3);
  const m=put('Multani, Maro-Sorcerer');many('Forest',4,q,'hand');assert.equal(E.pow(m),7);
});
check('Arachnogenesis: creatures attacking you, not other players',()=>{
  const L=many('Grizzly Bears',3,q);Object.assign(g,{active:1,cb:{p:1,atks:[{id:L[0].id,def:0},{id:L[1].id,def:0},{id:L[2].id,def:2}],bl:{},s:0}});
  cast('Arachnogenesis');assert.equal(creatures(p),2);
});
check('Abzan Monument and Glint Weaver: greatest toughness; the basic land search finds only basics',()=>{
  put('Wall of Omens');cast('Kin-Tree Invocation');assert.equal(Math.max(...p.bf.filter(i=>!i.k).map(i=>E.tou(i))),4);
  p.lib=[];put('Overgrown Tomb',p,'lib');put('Swamp',p,'lib');put('Bayou',p,'lib');etb('Abzan Monument');
  assert.deepEqual(p.hand.map(i=>i.k),['Swamp']);
});
check('Its power: now, or as it last was',()=>{
  const b=put('Burning Anger'),x=put('Craw Wurm');E.attach(b,x);assert.equal(E.num('op',p,{id:x.id}),6);
  x.p1=2;assert.equal(E.num('op',p,{id:x.id}),8);const u={id:x.id,objectId:x.objectId,p:6,q:4};
  assert.equal(E.num('tp',p,{subj:u}),8,'read on resolution');
  E.move(x,'gy');assert.equal(E.num('op',p,{id:x.id}),8);assert.equal(E.num('tp',p,{subj:u}),8);assert.equal(E.num('oq',p,{id:x.id}),6);
  const back=E.move(E.where(x.id).c,'bf',{c:0});assert.equal(E.num('tp',p,{subj:u}),8,'the returned card is another object');assert.equal(E.pow(back),6);
});
check('Caldera Pyremaw: the counter comes before the damage',()=>{
  const c=put('Caldera Pyremaw'),n=E.pow(c);lib(p);many('Island',4);const d=put('Opt',p,'hand');
  E.cast(p,d,{pay:{pl:E.planPay(p,E.card(d).c)}});flush();
  assert.equal(c.p1,1);assert.equal([q,r,s].reduce((a,x)=>a+40-x.life,0),n+1);
});
// ---------- cdm ----------
check("Chandra's Ignition: the creature deals it, to every other creature and each opponent",()=>{
  const x=put('Craw Wurm'),y=put('Grizzly Bears'),z=put('Colossal Dreadmaw',q),a=put('Grizzly Bears',r);
  E.attach(put('Basilisk Collar'),x);cast("Chandra's Ignition",p,x);
  assert(on(x));assert(!on(y));assert(!on(z));assert(!on(a));
  assert.deepEqual([q,r,s].map(k=>k.life),[34,34,34]);assert.equal(p.life,40+6*6,'lifelink of the creature');
});
check("Chandra's Ignition: gone or taken over in response, nothing happens; the bot takes its best creature",()=>{
  const x=put('Grizzly Bears'),y=put('Craw Wurm',q);x.c=1;p.bf.pop();q.bf.push(x);
  E.apply({...E.card(put("Chandra's Ignition",p,'gy')).fx[0],tg:x.id},p,p.gy[0],undefined,{g:g.nid++});E.sba();assert.equal(q.life,40);assert(on(y));
  const b=put('Craw Wurm'),f={...E.card(p.gy[0]).fx[0]};put('Grizzly Bears');
  assert.equal(E.aim(p,[f],{g:g.nid++,id:p.gy[0].id})[0].tg,b.id);
});
check('Lifelink and deathtouch count in a fight and in one-sided damage',()=>{
  const x=put('Grizzly Bears'),y=put('Craw Wurm',q);E.attach(put('Basilisk Collar'),x);
  cast('Prey Upon',p,y);assert.equal(p.life,42);assert(!on(y));
  const z=put('Vampire Nighthawk'),v=put('Colossal Dreadmaw',q);x.tap=0;E.apply({op:'F',tr:'S',a:['C','','1'],tg:v.id,me:z.id},p,z,undefined,{g:g.nid++});E.sba();
  assert(!on(v));assert(on(z));assert.equal(p.life,44);
});
// ---------- dice ----------
check('A d20 table: only the row of the result',()=>{
  for(const [roll,n] of [[1,1],[9,1],[10,2],[19,2],[20,3]]){p.bf=[];const o=put('Hoarding Ogre');dice(20,roll);attack(p,[o,q]);assert.equal(p.bf.length-1,n,'rolled '+roll)}
});
check('The result as an amount: tokens, draws, a target, the other result',()=>{
  dice(6,4);cast('Box of Free-Range Goblins');assert.equal(creatures(p),4);
  const x=put('Grizzly Bears',q);dice(6,5);etb('Feisty Stegosaurus');assert(!on(x));
  dice(12,3,8);p.bf=[];const y=put('Craw Wurm',q);cast('Reckless Endeavor');assert(!on(y));assert.equal(p.bf.length,3,'kept 8, the other is 3');
  dice(6,5,2);const z=put('Colossal Dreadmaw',q),w=put('Grizzly Bears',q);p.bf=[];cast('Valiant Endeavor');assert(!on(z));assert(on(w));assert.equal(creatures(p),2);
});
check('A bonus is added to the result; a modified 15 or more is the last row',()=>{
  lib(p);many('Forest',5,p,'hand');const d=put("Diviner's Portent",p,'gy'),it={g:g.nid++,id:d.id,p:0,x:2};dice(20,9);
  for(const f of E.card(d).fx.filter(f=>f.tr==='S'))E.apply(f,p,d,undefined,it);
  assert.equal(p.hand.length,7);assert.equal(g.cx[it.g].roll,14);
});
check('Conditions with "or less", and otherwise',()=>{
  dice(6,3);etb('Dissatisfied Customer');assert.equal(p.life,37);dice(6,4);etb('Dissatisfied Customer');assert.equal(p.life,37);
  const e=put('Chicken Egg');dice(6,5);event('u',p);assert(on(e));dice(6,6);event('u',p);assert(!on(e));
  const h=put('Poultrygeist');dice(6,2);const z=put('Grizzly Bears',q);g.ev=(g.ev||0)+1;E.move(z,'gy');E.sba();flush();assert.equal(h.p1,1);
  dice(6,1);const y=put('Grizzly Bears',q);g.ev++;E.move(y,'gy');E.sba();flush();assert(!on(h));
  assert.equal(E.cond('^roll!1!1',p,h,{g:g.nid++}),false,'no roll, no otherwise');
});
check('Triggers: once for a roll, each die, a number; an opponent\'s roll doesn\'t count',()=>{
  put('Brazen Dwarf');const t=put('Willing Test Subject'),a=put('Atomwheel Acrobats'),sq=put('Steel Squirrel');
  dice(12,8,2);cast('Reckless Endeavor',p);
  assert.equal(q.life,39,'one roll of two dice');
  p.bf=p.bf.filter(on);const u=put('Willing Test Subject'),v=put('Atomwheel Acrobats'),w=put('Steel Squirrel');
  dice(6,5);use(u);assert.equal(u.p1,1);assert(!v.p1);assert.equal(E.pow(w),+E.card(w).p+5);
  dice(6,2);use(u);assert.equal(u.p1,1);assert.equal(v.p1,2,'that many');
  dice(6,6);const o=put('Willing Test Subject',q);use(o);assert.equal(o.p1,1);assert.equal(u.p1,1);
});
check('Pixie Guide: one die more, the lowest is ignored',()=>{
  put('Pixie Guide');dice(6,2,5);cast('Box of Free-Range Goblins');assert.equal(creatures(p),1+5);
  p.bf=[];put('Pixie Guide');put('Pixie Guide');dice(6,2,6,3);cast('Box of Free-Range Goblins');assert.equal(creatures(p),2+6);
});
check('Clay Golem: monstrosity with the result, only once',()=>{
  const c=put('Clay Golem'),x=put('Craw Wurm',q);dice(8,7);use(c);assert.equal(c.p1,7);assert(!on(x));dice(8,3);use(c);assert.equal(c.p1,7);
});
check('A roll in an ability that an Equipment grants: only 5 or more untaps the creature',()=>{
  const x=put('Grizzly Bears'),l=put('Lobe Lobber',p,'bf',{at:x.id});
  for(const [n,tapped] of [[4,1],[5,0]]){
    x.tap=1;dice(6,n);const it={g:g.nid++,id:x.id,p:0},F=E.abils(x);assert.equal(F.length,3);
    for(const f of F)E.apply(f.op==='K'?{...f,tf:1}:f,p,x,undefined,it);
    assert.equal(x.tap||0,tapped);
  }
  assert.equal(q.life,38);l.at=null;p.bf=[x];assert.equal(E.abils(x).length,0);
});
check('A dice table keeps the restriction that stands before it',()=>{
  assert.equal(E.find('Loathsome Troll').fx[0].tr,'g3G|','only from the graveyard');
  assert.equal(E.find("Wizard's Spellbook").fx[0].cnd,'srs','only as a sorcery');
});
console.log(tests+' tests');
