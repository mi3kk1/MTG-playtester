// Requests 183 to 188, the computer side (a person: tests/server/learning-183.test.mjs). Run from src after the build.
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
// all effects of a card with one trigger, the first one aimed at tg
function run(k,tg,seat=p,tr='S',src=put(k,seat,'gy'),it={}){
  it={g:g.nid++,id:src.id,p:seat.i,...it};
  E.card(src).fx.filter(f=>f.tr===tr||tr==='a'&&f.tr[0]==='a').forEach((f,n)=>E.apply({...f,...(n===(it.at||0)&&tg!=null&&(typeof tg==='object'?tg:{tg}))},seat,src,undefined,it));
  E.sba();flush();
  return src;
}
const on=i=>g.players.some(x=>x.bf.includes(i)),name=i=>E.card(i).n;
const turn=seat=>{g.turns++;g.active=seat.i;E.startTurn(seat);E.sba();flush()};
const kill=i=>{E.move(i,'gy');E.sba();flush()};

// ---------- 183 when that creature dies this turn ----------
check('183 the creature that was chosen, whoever controls it, only this turn and only once',()=>{
  const bear=put('Grizzly Bears'),other=put('Hill Giant');
  run('Otherworldly Outburst',bear.id);
  kill(other);assert.equal(p.bf.filter(i=>i.t!=null).length,0,'another creature does not count');
  kill(bear);assert.equal(p.bf.filter(i=>i.t!=null).length,1);
  const late=put('Grizzly Bears');run('Otherworldly Outburst',late.id);E.cleanup();assert(!late.dtd);
  turn(q);kill(late);assert.equal(p.bf.filter(i=>i.t!=null).length,1,'not on a later turn');
});
check('183 exile is not dying; a gone target sets up nothing; two spells both work',()=>{
  const a=put('Grizzly Bears');run('Otherworldly Outburst',a.id);E.move(a,'ex');flush();
  assert.equal(p.bf.length,0);
  run('Otherworldly Outburst',-1);
  const b=put('Grizzly Bears');run('Otherworldly Outburst',b.id);run('Otherworldly Outburst',b.id);kill(b);
  assert.equal(p.bf.filter(i=>i.t!=null).length,2);
});
check('183 Searing Blood: 3 damage to the controller of the creature that died',()=>{
  const x=put('Grizzly Bears',q);run('Searing Blood',x.id);
  assert(!on(x));assert.equal(q.life,37);assert.equal(p.life,40);assert.equal(r.life,40);
});
check('183 Burn Away: that player\'s whole graveyard, nobody else\'s',()=>{
  const x=put('Grizzly Bears',q);put('Forest',q,'gy');put('Forest',r,'gy');
  run('Burn Away',x.id);
  assert(!on(x));assert.equal(q.gy.length,0);assert.equal(q.ex.length,2);assert.equal(r.gy.length,1);
});
check('183 Adarkar Valkyrie brings back an opponent\'s creature under its own controller\'s hand, a token never',()=>{
  const v=put('Adarkar Valkyrie'),x=put('Grizzly Bears',q),t=token('{Soldier~1/1~W~~Token Creature Soldier',q);
  run(null,x.id,p,'a',v);kill(x);
  assert(p.bf.some(i=>i.k==='Grizzly Bears'));assert.equal(q.gy.length,0);
  run(null,t.id,p,'a',v);kill(t);assert.equal(p.bf.length,2);
});
check('183 a commander that dies: the promise still counts once',()=>{
  const c=put('Grizzly Bears',p,'bf',{cmd:1});run('A Good Day to Die',c.id);
  const h=p.hand.length;kill(c);
  assert(!on(c));assert.equal(p.hand.length,h+1);
});

// ---------- 184 states of a player ----------
check('184 Teferi\'s Protection: no damage, no life change, no targets, until the next turn',()=>{
  const bear=put('Grizzly Bears');
  run("Teferi's Protection");
  assert(!on(bear)&&p.ph.includes(bear));
  assert(g.log.some(l=>/1 permanent phases out/.test(l.s||''))&&!g.log.some(l=>/sweeps the board/.test(l.s||'')),'not reported as a board wipe');
  E.hurt(p,5,'x',1);E.gain(p,5);E.hurt(p,3,'x');assert.equal(p.life,40);
  E.cleanup();turn(q);E.hurt(p,5,'x');assert.equal(p.life,40,'lasts through the turns of the others');
  turn(p);assert(on(bear));E.hurt(p,5,'x');assert.equal(p.life,35);
});
check('184 Skullcrack stops everybody\'s life gain for one turn',()=>{
  run('Skullcrack',{tf:1},p,'S',undefined,{at:2});
  for(const x of g.players)E.gain(x,4);
  assert.deepEqual(g.players.map(x=>x.life),[40,37,40,40]);
  E.cleanup();E.gain(p,4);assert.equal(p.life,44);
});
check('184 Atarka\'s Command: only the opponents',()=>{
  const c=put("Atarka's Command",p,'gy');
  E.apply({...E.card(c).fx.find(f=>f.op==='pst')},p,c,undefined,{g:g.nid++,id:c.id,p:0});
  E.gain(p,2);E.gain(q,2);assert.equal(p.life,42);assert.equal(q.life,40);
});
check('184 Stigma Lasher: for the rest of the game, only that player',()=>{
  const l=put('Stigma Lasher');
  E.apply({...E.card(l).fx.find(f=>f.op==='pst')},p,l,undefined,{g:g.nid++,id:l.id,p:0,xc:1});
  E.cleanup();turn(q);turn(r);E.gain(q,5);E.gain(r,5);assert.equal(q.life,40);assert.equal(r.life,45);
});
check('184 Angel\'s Grace: damage stops at 1, losing life does not, and nobody loses',()=>{
  run("Angel's Grace");p.life=3;
  E.hurt(p,9,'x',1);assert.equal(p.life,1);
  E.hurt(p,2,'x');assert.equal(p.life,-1);E.sba();assert(!p.dead);
  E.cleanup();E.sba();assert(p.dead);
});
check('184 Worship needs a creature, Ali does not; loss of life passes',()=>{
  put('Worship');const b=put('Grizzly Bears');p.life=2;
  E.hurt(p,9,'x',1);assert.equal(p.life,1);
  kill(b);E.hurt(p,1,'x',1);E.sba();assert(p.dead);
  put('Ali from Cairo',q);q.life=2;E.hurt(q,9,'x',1);assert.equal(q.life,1);E.hurt(q,1,'x');E.sba();assert(q.dead);
});
check('184 Platinum Emperion: the total stays, damage is still dealt; Abyssal Persecutor holds the others up',()=>{
  put('Platinum Emperion');
  E.hurt(p,5,'x',1);E.gain(p,5);assert.equal(p.life,40);assert.equal(p.dmgd,5);
  const a=put('Abyssal Persecutor');q.life=0;r.life=-3;E.sba();assert(!q.dead&&!r.dead);
  kill(a);E.sba();assert(q.dead&&r.dead&&!s.dead);
});
check('184 Progenitus can not be the target of anybody',()=>{
  const x=put('Progenitus');
  const k=put('Doom Blade',q,'hand');q.pool={B:9,C:9};
  const f=E.card(k).fx.find(f=>f.op==='K');
  assert(E.prot(x,k));assert(!E.canCast(q,k)||!E.aim(q,[{...f}],{id:k.id,p:1,c:k})[0].tg);
});

// ---------- 185 life totals ----------
check('185 totals become a number for one, several and all players',()=>{
  p.life=7;q.life=22;r.life=3;s.life=50;
  run('Arbiter of Knollridge',null,p,'e');assert.deepEqual(g.players.map(x=>x.life),[50,50,50,50]);
  s.life=11;run('Repay in Kind');assert.deepEqual(g.players.map(x=>x.life),[11,11,11,11]);
  run('Magister Sphinx',{tf:2},p,'e');assert.equal(r.life,10);
  put('Grizzly Bears');put('Grizzly Bears');put('Hill Giant',q);put('Hill Giant',r);put('Hill Giant',s);
  run('Biorhythm');assert.deepEqual(g.players.map(x=>x.life),[2,1,1,1]);
  run('Beacon of Immortality',{tf:0});assert.equal(p.life,4);
  p.life=9;run("Oketra's Last Mercy");assert.equal(p.life,40);
});
check('185 Touch of the Eternal counts the permanents',()=>{
  const t=put('Touch of the Eternal');put('Forest');token('{Soldier~1/1~W~~Token Creature Soldier');put('Forest',q);
  run(null,null,p,'u',t);assert.equal(p.life,3);
});
check('185 exchange: both or none',()=>{
  p.life=5;q.life=33;const m=()=>put('Mirror Universe',p,'gy');
  run(null,{tf:1},p,'a',m());assert.equal(p.life,33);assert.equal(q.life,5);
  put('Platinum Emperion',q);run(null,{tf:1},p,'a',m());assert.equal(p.life,33);assert.equal(q.life,5);
  r.life=2;r.pst=[{f:'z',t:g.turns}];run(null,{tf:2},p,'a',m());assert.equal(p.life,33);assert.equal(r.life,2,'one half alone does not happen');
});
check('185 the computer exchanges only when it helps',()=>{
  const m=put('Mirror Universe'),f=E.card(m).fx.find(f=>f.op==='lsx'),aim=()=>E.aim(p,[{...f}],{id:m.id,p:0,c:m})[0].tf;
  p.life=4;q.life=9;r.life=30;s.life=12;assert.equal(aim(),2,'the highest total');
  r.pst=[{f:'h',t:g.turns}];assert.equal(aim(),3,'never a player with hexproof');
});

// ---------- 186 a permanent becomes a copy ----------
check('186 Thespian\'s Stage becomes the land and keeps its ability; counters and tapping stay, nothing enters',()=>{
  const st=put("Thespian's Stage",p,'bf',{tap:1,p1:1}),l=put('Radiant Fountain',q);
  run(null,l.id,p,'a',st);
  assert.equal(name(st),'Radiant Fountain');assert.equal(p.life,40);assert(st.tap);assert.equal(st.p1,1);
  assert(E.card(st).fx.some(f=>f.op==='bcp'));assert(!E.card(l).fx.some(f=>f.op==='bcp'));
  E.cleanup();assert.equal(name(st),'Radiant Fountain');
  const again=put('Forest',q);
  E.apply({...E.card(st).fx.find(f=>f.op==='bcp'),tg:again.id},p,st,undefined,{g:g.nid++,id:st.id,p:0});
  assert.equal(name(st),'Forest');assert.equal(E.card(st).fx.filter(f=>f.op==='bcp').length,1);
  E.move(st,'gy');assert.equal(name(p.gy.find(i=>i.id===st.id)),"Thespian's Stage");
});
check('186 until end of turn: Mirage Mirror goes back, a gone target changes nothing',()=>{
  const m=put('Mirage Mirror'),x=put('Mulldrifter',q),h=p.hand.length;
  run(null,-1,p,'a',m);assert.equal(name(m),'Mirage Mirror');
  run(null,x.id,p,'a',m);assert.equal(name(m),'Mulldrifter');assert.equal(p.hand.length,h,'no enters trigger');
  E.cleanup();assert.equal(name(m),'Mirage Mirror');
});
check('186 Mirrorweave: every other creature, tokens too, and back at end of turn',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant',q),t=token('{Soldier~1/1~W~~Token Creature Soldier',r),l=put('Forest');
  run('Mirrorweave',b.id);
  assert.equal(name(a),'Hill Giant');assert.equal(name(t),'Hill Giant');assert.equal(name(l),'Forest');assert.equal(E.pow(t),3);
  E.cleanup();assert.equal(name(a),'Grizzly Bears');assert.equal(E.pow(t),1);assert.equal(name(b),'Hill Giant');
});
check('186 exceptions: name, legendary, size, one more ability',()=>{
  const h=put('Hulkling, Young Avenger'),x=put('Grizzly Bears',q);
  run(null,x.id,p,'c',h);
  assert.equal(name(h),'Hulkling, Young Avenger');assert.equal(+E.pow(h),4);assert(E.has(h,'F'));
  E.cleanup();assert.equal(name(h),'Hulkling, Young Avenger');assert(!h.copyFx);
  const sk=put('Sarkhan, Soul Aflame'),d=put('Shivan Dragon');
  run(null,null,p,'n',sk,{subj:d});
  assert.equal(name(sk),'Sarkhan, Soul Aflame');assert(E.card(sk).leg);assert.equal(E.pow(sk),5);E.sba();assert(on(sk)&&on(d));
});
check('186 a legend copied without exception obeys the legend rule',()=>{
  const c=put('Cryptoplasm'),l=put('Isamaru, Hound of Konda');
  run(null,l.id,p,'u',c);
  assert.equal(p.bf.filter(i=>name(i)==='Isamaru, Hound of Konda').length,1);
});
check('186 the computer wants the better creature and never takes a worse one',()=>{
  const c=put('Cryptoplasm');put('Shivan Dragon',q);put('Llanowar Elves',q);
  const f={...E.card(c).fx.find(f=>f.op==='bcp')};assert.equal(E.byId(E.aim(p,[f],{id:c.id,p:0,c})[0].tg)?.k,'Shivan Dragon');
  q.bf=q.bf.filter(i=>i.k!=='Shivan Dragon');const h={...E.card(c).fx.find(f=>f.op==='bcp')};assert.equal(E.aim(p,[h],{id:c.id,p:0,c})[0].tg,-1);
  put('Progenitus');put('Jodah, Archmage Eternal');q.bf=[];const l={...E.card(c).fx.find(f=>f.op==='bcp')};assert.equal(E.aim(p,[l],{id:c.id,p:0,c})[0].tg,-1,'not its own legend');
});

// ---------- 187 permanents that do not untap ----------
check('187 lands of one player: also those that come later, only the next untap step',()=>{
  const l=put('Forest',p,'bf',{tap:1}),b=put('Grizzly Bears',p,'bf',{tap:1}),o=put('Forest',q,'bf',{tap:1});
  run("Rhonas's Last Stand");
  const late=put('Forest',p,'bf',{tap:1});
  turn(q);assert(!o.tap);
  turn(p);assert(l.tap&&late.tap);assert(!b.tap);
  turn(p);assert(!l.tap&&!late.tap);
});
check('187 Exhaustion: creatures and lands of the target, no artifacts',()=>{
  const l=put('Forest',q,'bf',{tap:1}),b=put('Grizzly Bears',q,'bf',{tap:1}),a=put('Sol Ring',q,'bf',{tap:1}),x=put('Forest',r,'bf',{tap:1});
  run('Exhaustion',{tf:1});turn(r);assert(!x.tap);turn(q);assert(l.tap&&b.tap&&!a.tap);
});
check('187 one creature: tapped or not, only once',()=>{
  const k=put('Kefnet\'s Monument'),b=put('Grizzly Bears',q,'bf',{tap:1});
  E.apply({...E.card(k).fx.find(f=>f.op==='fz'),tg:b.id},p,k,undefined,{g:g.nid++,id:k.id,p:0});
  turn(q);assert(b.tap);turn(q);assert(!b.tap);
  const c=put('Grizzly Bears',q);
  E.apply({...E.card(k).fx.find(f=>f.op==='fz'),tg:c.id},p,k,undefined,{g:g.nid++,id:k.id,p:0});assert(!c.tap);
});
check('187 Fog Bank deals and takes no combat damage, other damage counts',()=>{
  const f=put('Fog Bank',q,'bf',{p1:2}),x=put('Hill Giant');
  E.declare(p,[{id:x.id,def:1}]);g.cb.bl={[x.id]:[f.id]};
  E.combatDmg();assert(on(f)&&on(x));assert(!f.dmg);assert(!x.dmg);
  g.cb=null;E.hurtCr(f,2,0,x);assert.equal(f.dmg,2);
});

// ---------- 188 random cards from the graveyard, only in the upkeep ----------
check('188 random cards: only fitting ones, never more than there are',()=>{
  put('Forest',p,'gy');const c=put('Grizzly Bears',p,'gy');put('Hill Giant',q,'gy');
  run('Haunted Fengraf',null,p,'a',put('Haunted Fengraf',p,'gy'));
  assert.deepEqual(p.hand.map(i=>i.k),['Grizzly Bears']);assert(c);
  p.gy=[];const src=put('Make a Wish',p,'ex');put('Forest',p,'gy');run(null,null,p,'S',src);
  assert.equal(p.hand.length,2);assert.equal(p.gy.length,0);assert.equal(q.gy.length,1);
});
check('188 Woodland Sleuth: only when a creature died this turn',()=>{
  const f=E.card(put('Woodland Sleuth')).fx.find(f=>f.op==='rgy');assert.equal(f.cnd,'die');
});
check('188 only during your upkeep',()=>{
  const c=(x)=>E.cond('uky',p,x);const h=put('Hammer of Bogardan',p,'gy');
  assert(!c(h));g.step='upkeep';assert(c(h));g.active=1;assert(!c(h));
});
check('188 the computer uses such abilities in its upkeep, but keeps the mana for a card in hand',()=>{
  const h=put('Hammer of Bogardan',p,'gy');for(let n=0;n<5;n++)put('Mountain');
  put('Shivan Dragon',p,'hand');g.step='upkeep';
  assert.equal(E.aiUpkeep(p),true,'the Dragon costs too much this turn');flush();assert(p.hand.some(i=>i.id===h.id));
  p.hand=[];p.gy=[h];put('Hill Giant',p,'hand');p.bf.forEach(i=>{i.tap=0});
  assert.equal(E.aiUpkeep(p),false);
});
check('the computer leaves abilities alone that give it nothing',()=>{
  for(let n=0;n<6;n++)put('Island');
  const st=put("Thespian's Stage"),mv=put('Mizzium Transreliquat'),av=put('Adarkar Valkyrie'),co=put('The Stasis Coffin'),has=i=>E.moves(p).some(m=>m.id===i.id);
  assert.deepEqual([st,mv,av,co].map(has),[false,false,false,false]);
  put('Platinum Angel',q);assert(has(mv));
  const h=put("Angel's Grace",p,'hand');put('Plains');assert(!has(h));
});
console.log(`${tests} tests ok`);
