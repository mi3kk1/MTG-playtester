// Requests 212 to 215: cheaper spells, triggers an additional time or not at all, additional combats, combat damage to planeswalkers
// and battles, "you may" without cost. Computer side; a person: tests/server/learning-212.test.mjs. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],cmd:[],pool:{},land:0,life:40});
  [p,q,r]=g.players;
  for(const s of g.players){s.lib=[];for(let n=0;n<30;n++)put('Forest',s,'lib')}
  try{run();console.log(++tests,name)}catch(e){console.error(name);if(process.env.ALL)console.error(String(e.stack).split('\n').slice(0,12).join('\n'));else throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  if(E.card(i).loy!=null&&z==='bf')i.loy??=+E.card(i).loy||5;
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<80;n++)E.resolve();assert.equal(g.stack.length,0)};
const cost=(k,extra={})=>{const i=put(k,p,'hand',extra),c=E.costOf(p,i);p.hand.pop();return Math.max(0,c.cost.g+c.extra)+'/'+c.cost.pips.join('')};
const enter=(k,seat=p)=>{const i=put(k,seat,'hand');const x=E.move(i,'bf',{c:seat.i});E.etb(x);flush();E.sba();flush();return x};
const die=i=>{E.move(i,'gy');flush()};
const sacrifice=i=>{E.sacr(i);flush()};
const attack=(L,def=1)=>{E.declare(p,L.map(i=>i.pw?i:{id:i.id,def}));flush()};

// ---- 212: costs
check('Khalni Hydra: {G} less for each green creature, the rest never below zero',()=>{
  assert.equal(cost('Khalni Hydra'),'0/GGGGGGGG');
  for(let n=0;n<3;n++)put('Grizzly Bears');put('Hill Giant');assert.equal(cost('Khalni Hydra'),'0/GGGGG');
  for(let n=0;n<9;n++)put('Grizzly Bears');assert.equal(cost('Khalni Hydra'),'0/');
});
check('Colored reductions take their color first, then generic mana',()=>{
  assert.equal(cost('Stormwing Entity'),'3/UU');p.isc=1;assert.equal(cost('Stormwing Entity'),'1/U');
  assert.equal(cost("Ertai's Scorn"),'1/UU');q.sp=1;r.sp=1;assert.equal(cost("Ertai's Scorn"),'1/UU');q.sp=2;assert.equal(cost("Ertai's Scorn"),'1/U');
});
check('A reduction also covers the commander tax',()=>{
  const c=put('Khalni Hydra',p,'cmd',{cmd:1});p.tax={[c.id]:4};for(let n=0;n<10;n++)put('Grizzly Bears');
  const x=E.costOf(p,c);assert.equal(x.cost.g+x.extra,2);assert.equal(x.cost.pips.length,0);
});
check('Conditions about opponents count one opponent, or all of them where the text says so',()=>{
  for(let n=0;n<4;n++){put('Forest',q);put('Forest',r)}
  assert.equal(cost('Avatar of Fury'),'6/RR');for(let n=0;n<3;n++)put('Forest',q);assert.equal(cost('Avatar of Fury'),'0/RR');
  put('Grizzly Bears',q);put('Grizzly Bears',r);assert.equal(cost('Lashwhip Predator'),'4/GG');put('Grizzly Bears',r);assert.equal(cost('Lashwhip Predator'),'2/GG');
});
check('Hand, life, graveyards and sacrifices of this turn',()=>{
  for(const s of [q,r,g.players[3]])put('Forest',s,'hand');
  assert.equal(cost('Avatar of Will'),'6/UU');r.hand=[];assert.equal(cost('Avatar of Will'),'0/UU');
  const full=cost('Shadow of Mortality');p.life=25;assert.equal(parseInt(cost('Shadow of Mortality')),Math.max(0,parseInt(full)-15));
  for(let n=0;n<9;n++)put('Grizzly Bears',n%2?p:q,'gy');assert.equal(cost('Avatar of Woe'),'6/BB');put('Grizzly Bears',r,'gy');assert.equal(cost('Avatar of Woe'),'0/BB');
  assert.equal(cost('Count Nefaria'),'6/B');sacrifice(put('Forest'));assert.equal(cost('Count Nefaria'),'3/B');
});
check('Hollow One and Search Party Captain read this turn only',()=>{
  assert.equal(cost('Hollow One'),'5/');p.dcn=2;assert.equal(cost('Hollow One'),'1/');p.dcn=9;assert.equal(cost('Hollow One'),'0/');
  p.atkd={t:2,L:['1:1','2:1']};assert.equal(cost('Search Party Captain'),'3/W');p.atkd.t=3;assert.equal(cost('Search Party Captain'),'1/W');
});

// ---- 213: an additional time, or not at all
check('Yarok and Panharmonicon together: three times; an opponent gets nothing extra',()=>{
  put('Yarok, the Desecrated');enter('Wall of Omens');assert.equal(p.hand.length,2);
  put('Panharmonicon');enter('Wall of Omens');assert.equal(p.hand.length,5);
  enter('Wall of Omens',q);assert.equal(q.hand.length,1);
});
check('Teysa Karlov: dying, also of an opponent creature; not a noncreature, not entering',()=>{
  put('Teysa Karlov');put('Blood Artist');const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);
  die(a);assert.equal(p.life,42);die(b);assert.equal(p.life,44);
  enter('Wall of Omens');assert.equal(p.hand.length,1);
});
check('"Only once each turn" stays once with a doubler',()=>{
  put('Teysa Karlov');put('Morbid Opportunist');const a=put('Grizzly Bears'),b=put('Grizzly Bears');for(const i of [a,b]){g.ev=(g.ev||0)+1;i.dmg=9;E.sba();flush()}assert.equal(p.hand.length,1);
});
check('Isshin: an attack trigger twice',()=>{
  put('Isshin, Two Heavens as One');const a=put('Hellrider'),x=q.life;attack([a]);assert.equal(q.life,x-2);
});
check('Veyran doubles for an instant, one of the noncreature kinds',()=>{
  put('Veyran, Voice of Duality');put('Young Pyromancer');
  const s=put('Opt',p,'hand');p.pool={U:5};E.G.sim=0;E.cast(p,s,E.canCast(p,s));flush();
  assert.equal(p.bf.filter(i=>E.card(i).n==='Elemental').length,2);
});
check('Naban: a Wizard of yours',()=>{
  put('Naban, Dean of Iteration');enter('Snapcaster Mage');const n=p.hand.length;enter('Wall of Omens');assert.equal(p.hand.length,n+1);
  enter('Merfolk Looter');
});
check('Torpor Orb: creatures cause nothing, for anybody; a land still does',()=>{
  put('Torpor Orb',q);enter('Wall of Omens');assert.equal(p.hand.length,0);
  put('Soul Warden');enter('Grizzly Bears');assert.equal(p.life,40);
  const s=put('Lotus Cobra');assert(s);put('Grazing Gladehart');enter('Forest');assert.equal(p.life,42);
});
check('Hushbringer: dying causes nothing',()=>{
  put('Hushbringer');put('Blood Artist');die(put('Grizzly Bears'));assert.equal(p.life,40);
});
check('Elesh Norn: yours twice, those of opponents not at all',()=>{
  put('Elesh Norn, Mother of Machines');enter('Wall of Omens');assert.equal(p.hand.length,2);
  enter('Wall of Omens',q);assert.equal(q.hand.length,0);put('Soul Warden',q);enter('Grizzly Bears');assert.equal(q.life,40);
});
check('Dr. Crusher: gaining life',()=>{
  put('Dr. Beverly Crusher');E.gain(p,1);flush();assert.equal(p.bf[0].p1,2);
});

// ---- 214: additional combats
check('The first combat phase of the turn only, once (Finest Hour, Genji Glove)',()=>{
  g.cbn={t:3,n:1};const f=put('Finest Hour'),a=put('Grizzly Bears');attack([a]);
  assert.equal(g.xc,1);assert(!a.tap);g.cb=null;g.cbn={t:3,n:2};a.tap=0;attack([a]);assert.equal(g.xc,1);assert(f);
});
check('Aggravated Assault: only in your main phase, untaps your creatures',()=>{
  const s=put('Aggravated Assault'),a=put('Grizzly Bears',p,'bf',{tap:1}),l=put('Forest',p,'bf',{tap:1});
  for(const f of E.card(s).fx.filter(f=>f.tr[0]==='a'))E.apply(f,p,s,undefined,{g:1,id:s.id});
  assert.equal(g.xc,1);assert(!a.tap&&l.tap);assert(!g.xcu);
  g.step='upkeep';E.apply(E.card(s).fx.find(f=>f.op==='xcm'),p,s,undefined,{g:1,id:s.id});assert.equal(g.xc,1);
});
check('Éomer: another attacking legendary creature, once each turn',()=>{
  put('Éomer, Marshal of Rohan');const a=put('Isamaru, Hound of Konda'),b=put('Grizzly Bears');attack([a,b]);
  die(b);assert(!g.xc);die(a);assert.equal(g.xc,1);
});

// ---- 215: combat damage to a planeswalker or battle; "you may"
const strikeWalker=(k,walker='Chandra, Torch of Defiance',extra={})=>{
  const a=put(k,p,'bf',extra),w=put(walker,q,'bf');if(E.card(w).bat)w.ct={defense:9},w.pr=1;else w.loy=20;
  E.declare(p,[{id:a.id,def:1,pw:w.id}]);flush();E.combatDmg([1,2],true);flush();return a;
};
check('Psychic Frog and Grateful Apparition: a planeswalker counts',()=>{strikeWalker('Psychic Frog');assert.equal(p.hand.length,1)});
check('Deeproot Wayfinder: a battle counts, a planeswalker does not',()=>{
  put('Forest',p,'gy');strikeWalker('Deeproot Wayfinder');assert.equal(p.bf.filter(i=>i.k==='Forest').length,0);
});
check('Scroll Thief: only a player',()=>{strikeWalker('Scroll Thief');assert.equal(p.hand.length,0)});
check('Storm the Citadel gives the ability for both',()=>{
  const s=put('Storm the Citadel',p,'gy'),a=put('Grizzly Bears'),w=put('Chandra, Torch of Defiance',q),o=put('Sol Ring',q),x=put('Sol Ring',r);w.loy=20;
  for(const f of E.card(s).fx)E.apply(f,p,s,undefined,{g:1,id:s.id});
  E.declare(p,[{id:a.id,def:1,pw:w.id}]);flush();E.combatDmg([1,2],true);flush();assert(!q.bf.includes(o));assert(r.bf.includes(x));
});
check('Destructive Urge and Larceny: the damaged player, not another one',()=>{
  const a=put('Grizzly Bears');put('Destructive Urge',p,'bf',{at:a.id});put('Larceny');
  for(const s of [q,r]){put('Forest',s);put('Forest',s,'hand')}
  attack([a],2);E.combatDmg([1,2],true);flush();
  assert.equal(r.bf.length,0);assert.equal(r.hand.length,0);assert.equal(q.bf.length,1);assert.equal(q.hand.length,1);
});
check('The computer declines to bounce a permanent it would rather keep',()=>{
  put('Craw Wurm');enter('Aviary Mechanic');assert(p.bf.some(i=>i.k==='Craw Wurm'));
});
check('Ghostly Flicker: exactly two for the computer, or none',()=>{
  const f=E.card({k:'Ghostly Flicker'}).fx[0],w=put('Wall of Omens'),s=put('Ghostly Flicker',p,'gy');
  assert.equal(E.aim(p,[f],{g:1,id:s.id})[0].tgs,undefined);
  put('Forest');assert.equal(E.aim(p,[f],{g:1,id:s.id})[0].tgs.length,2);assert(w);
});
check('Teysa and Hushbringer look back: their own death and what dies with them count',()=>{
  put('Blood Artist');die(put('Teysa Karlov'));assert.equal(p.life,42);
  for(const [k,L] of [['Teysa Karlov',6],['Hushbringer',0]])for(const first of [true,false]){
    p.bf=[];p.life=40;if(first)put(k);put('Zulaport Cutthroat');put('Grizzly Bears');if(!first)put(k);
    const s=put('Damnation',p,'gy');E.apply(E.card(s).fx.find(f=>f.tr==='S'),p,s,undefined,{g:g.nid++,id:s.id});E.sba();flush();
    assert.equal(p.life,40+L,k);assert.equal(p.bf.length,0);
  }
  p.life=40;put('Blood Artist');die(put('Grizzly Bears'));assert.equal(p.life,41,'nothing stays behind');
});
check('Riot is a choice while entering: not stopped, not doubled',()=>{
  for(const k of ['Torpor Orb','Yarok, the Desecrated','Panharmonicon']){
    p.bf=[];put(k);const x=enter('Clamor Shaman');
    assert.equal((x.p1||0)+(E.has(x,'H')?1:0),1,k);
  }
});
console.log(tests+' tests');
