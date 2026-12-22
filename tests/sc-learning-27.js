// Isolate engine semantics from the card reader. Run from src after the build.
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
check('43 spell counts the graveyard before leaving the stack',()=>{
  const i=put('Immolating Gyre',p,'hand'),b=put('Grizzly Bears',q);
  put('Lightning Bolt',p,'gy');
  E.cast(p,i);flush();
  assert.equal(b.dmg,1);assert.equal(p.gy.length,2);
});
check('45 simultaneous power and toughness',()=>{
  const i=put('Auriok Bladewarden');
  rule(i,'a|T:p,op,op,',p,{id:i.id},{tg:i.id});
  assert.deepEqual([E.pow(i),E.tou(i)],[2,2]);
});
check('46 off-turn cast uses caster, not active player',()=>{
  const imp=put('Soot Imp',q);
  E.card(imp).fx=[E.parseFx('cA=nonBlack:L,1,P')];
  const life=r.life;
  E.cast(r,put('Sol Ring',r,'hand'));flush();
  assert.equal(r.life,life-1);assert.equal(q.life,life);assert.equal(p.life,life);
});
check('49 changeling has creature types only',()=>{
  const i=put('Universal Automaton');
  E.card(i).chg=true;
  assert(E.fit(i,'Elf',p));
  for(const t of ['Equipment','Island','Forest','Saga','Shrine','Food'])assert(!E.fit(i,t,p),t);
});

check('40 another target excludes source in play and in graveyard',()=>{
  const i=put('Grizzly Bears'),j=put('Llanowar Elves');
  p.ai=false;E.queue(p,i,[E.parseFx('e:p,1,1,F,*,Creature.oth')]);
  const filter=p.tr[0].f.a[4];
  assert(!E.fit(i,filter,p));assert(E.fit(j,filter,p));
  rule(i,'e:K,c,d,1,,Creature.oth',p,{}, {tg:i.id});assert(E.byId(i.id));
  rule(i,'e:p,1,1,F,*,Creature.oth',p);assert.equal(E.pow(j),2);assert.equal(E.pow(i),2);
  p.ai=true;
  const d=put('Dutiful Attendant',p,'gy');
  rule(d,'d:h,1,Creature.oth');
  assert.equal(p.gy[0],d);
});
check('42 face colour is independent of identity',()=>{
  const i=put('Eldrazi Obligator');
  assert.equal(E.card(i).col,'');assert.equal(E.card(i).ci,'R');
  const a=put('Ayara, Widow of the Realm');
  assert.equal(E.card(a).col,'B');a.f=1;assert.equal(E.card(a).col,'BR');
});
check('44 token size fixed before entry, shared definition unchanged',()=>{
  const src=put('Ooze Flux'),t=E.tokIx('{Ooze~1/1~G~~Creature Ooze');
  rule(src,'a:O,2,'+t+',Y,,size,x',p,{x:4});
  for(const i of p.bf.slice(1))assert.deepEqual([E.pow(i),E.tou(i)],[4,4]);
  assert.equal(E.pow(E.token(p,t,1)[0]),1);
});
check('39 exact counter filter controls priority, casting and resolution',()=>{
  const target=E.cast(q,put('Sol Ring',q,'hand'));
  const h=put('Dispel',p,'hand');p.pool={U:3};
  E.card(h).fx=[E.parseFx('S:C,A,,Instant')];E.card(h).un=0;
  assert.equal(E.canAnswer(p),false);assert.equal(E.cast(p,h,{ctr:target.id}),null);
  for(const [filter,want] of [['Red',false],['Artifact/Enchantment',true],['Creature/Planeswalker',false],['multi',false]]){
    E.card(h).fx=[E.parseFx('S:C,A,,'+filter)];assert.equal(E.canAnswer(p),want);
  }
  E.card(h).fx=[E.parseFx('S:C,A,,Artifact/Enchantment')];
  assert(E.cast(p,h,{ctr:target.id}));flush();assert.equal(q.gy[0].k,'Sol Ring');
});

check('27 converge sees mana before entry',()=>{
  const h=put('Woodland Wanderer',p,'hand');
  E.card(h).fx=[E.parseFx('N:e,spentColors')];p.pool={W:1,U:1,B:1,G:1};
  E.cast(p,h,{pay:E.canCast(p,h)});flush();assert.equal(E.byId(h.id).p1,4);
});
check('28 random discard uses selected player, not caster',()=>{
  const h=put('Hymn to Tourach',p,'hand');
  for(let n=0;n<5;n++)put('Forest',q,'hand');
  rule(h,'S:Q,2,T,r',p,{},{tf:q.i});
  assert.equal(q.hand.length,3);assert.equal(q.gy.length,2);assert.equal(p.hand[0],h);
});
check('29 draw for caster and one opponent only',()=>{
  const i=put('Secret Rendezvous',p,'hand');
  E.card(i).fx=[E.parseFx('S:D,3,T,both')];
  E.cast(p,i);flush();assert.equal(p.hand.length,3);
  assert.deepEqual(g.players.slice(1).map(x=>x.hand.length).sort(),[0,0,3]);
});
check('30 divided damage announced before resolution and lost on a blink',()=>{
  const i=put('Forked Bolt',p,'hand'),a=put('Llanowar Elves',q),b=put('Llanowar Elves',r);
  E.card(i).fx=[E.parseFx('S:divide,2,2')];
  const entry=E.cast(p,i);
  assert.deepEqual(entry.fx.map(x=>x.tg),[a.id,b.id]);
  E.move(a,'ex');E.move(E.where(a.id).c,'bf',{c:q.i});flush();
  assert(E.byId(a.id));assert(!E.byId(b.id));assert.equal(E.byId(a.id).dmg||0,0);
});
check('31 bottom of graveyard card owner library',()=>{
  const i=put('Grazing Kelpie'),h=put('Forest',q,'gy');
  rule(i,'e:h,1,,bottom,A',p,{},{tg:h.id});
  assert.equal(q.lib.at(-1).id,h.id);assert.equal(q.gy.length,0);
});
check('32 twice per turn, checks spend nothing',()=>{
  const i=put('Pit Imp'),f=E.parseFx('aB|:b,1,0,');
  E.card(i).fx=[f,E.parseFx('N:limit,aB|,twice')];p.ai=false;p.pool={B:3};
  assert(E.abil(p,i,f));for(let n=0;n<2;n++)E.payAbil(p,i,E.abil(p,i,f));
  assert.equal(E.abil(p,i,f),null);assert.equal(p.pool.B,1);g.turns++;assert(E.abil(p,i,f));
});
check('33 bearer is legendary, blocker sacrificed at end of combat',()=>{
  const i=put('Grizzly Bears'),b=put('Grizzly Bears',q);
  p.ring=2;rule(i,'S:rng');assert(i.ring);assert(E.card(i).leg);assert(!E.card(b).leg);
  g.cb={p:p.i,atks:[{id:i.id,def:q.i}],bl:{[i.id]:[b.id]}};
  E.blocked();flush();assert(E.byId(b.id));
  b.bp=1;b.bq=5;g.xc=1;E.combatDmg([2]);assert(E.byId(b.id));flush();assert(!E.byId(b.id));
});
check('34 tap up to three and freeze without hitting a fourth',()=>{
  const i=put('Choking Tethers',p,'hand');
  E.card(i).fx=[E.parseFx('S:t,c,,3,freeze')];
  for(let n=0;n<4;n++)put('Grizzly Bears',q);
  E.cast(p,i);flush();assert.equal(q.bf.filter(x=>x.tap&&x.frz).length,3);
});
check('35 search by source name',()=>{
  const i=put('Avarax');p.lib=[];const a=put('Avarax',p,'lib');put('Sol Ring',p,'lib');
  E.queue(p,i,[E.parseFx('e:U,h,1,namedSelf')]);flush();
  assert.equal(p.hand[0].id,a.id);
});
check('36 cast one prepare spell from exile and leave the permanent in play',()=>{
  const i=put('Blazing Firesinger');assert.equal(E.card(i).back.n,'Seething Song');
  E.card(i).fx=[E.parseFx('N:prepared')];E.etb(i);const h=p.ex[0];
  assert.equal(E.card(h).n,'Seething Song');p.pool={R:3};
  const it=E.cast(p,h,{pay:E.canCast(p,h)});assert(it.prepareCast);assert(!i.prepared);
  flush();assert.equal(p.gy.length,0);assert(E.byId(i.id));assert.equal(p.ex.length,0);
  assert.equal(E.cast(p,h,{pay:{pl:{}}}),null);
});
check('37 flash cost only outside main timing',()=>{
  const i=put('Rout',p,'hand');E.card(i).fx=[E.parseFx('N:flashCost,2')];
  p.ai=false;g.mine=1;p.pool={W:5};assert(E.canCast(p,i));
  g.active=1;g.mine=0;assert(!E.canAnswer(p));p.pool.W=7;assert(E.canAnswer(p));
  E.cast(p,i,{pay:E.canCast(p,i)});assert.equal(p.pool.W||0,0);
});
check('38 amass creates once then grows existing Army and adds type',()=>{
  const i=put('Sol Ring');rule(i,'e:amass,2,Zombie');rule(i,'e:amass,3,Orc');
  assert.equal(p.bf.length,2);const a=p.bf[1];assert.equal(a.p1,5);
  assert(E.fit(a,'Army.Zombie.Orc',p));
});
check('41 exhaust per object, power-up reduces matching symbols on entry turn',()=>{
  const i=put('Brave Brawler',p,'bf',{ent:g.turns}),f=E.parseFx('a4W|:P,2,S');
  E.card(i).fx=[f,E.parseFx('N:limit,a4W|,power')];p.ai=false;p.pool={C:3};
  E.payAbil(p,i,E.abil(p,i,f));assert.equal(p.pool.C||0,0);
  g.turns++;p.pool={W:5};assert(!E.abil(p,i,f));
  E.move(i,'ex');const j=E.move(E.where(i.id).c,'bf',{c:p.i});assert(E.abil(p,j,f));
});
check('47 return self when only legal choice',()=>{
  const i=put('Oni of Wild Places');rule(i,'u:k,,Creature.Red,,self');assert.equal(p.hand[0].id,i.id);
});
check('48 sweep compares mana value with X inclusively',()=>{
  const i=put('Forced March',p,'hand'),a=put('Grizzly Bears',q),b=put('Serra Angel',q);
  rule(i,'S:W,c,d,A,Creature.lt#x+1',p,{x:2});assert(!E.byId(a.id));assert(E.byId(b.id));
});
check('50 wither places counters instead of marked damage',()=>{
  const i=put('Puncture Blast',p,'hand'),a=put('Serra Angel',q);
  E.card(i).fx=[E.parseFx('N:wither')];rule(i,'S:K,c,#3,1',p,{},{tg:a.id});
  assert.equal(a.p1,-3);assert(!a.dmg);
});
