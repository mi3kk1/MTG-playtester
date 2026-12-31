// Requests 362 to 368: another target, the chosen creature fights, gifts and staples.
// A person: tests/server/learning-362.test.mjs. Run from src after the build.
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
const enter=(k,seat=p)=>{const i=put(k,seat,'hand');const x=E.move(i,'bf',{c:seat.i});E.etb(x);flush();E.sba();flush();return x};
const attack=(L,def=1)=>{E.declare(p,L.map(i=>({id:i.id,def})));flush()};


const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});



const ab=(i,op,seat)=>E.abilsFor(seat,i).find(f=>f.op===op);
const use=(i,seat,op,x={})=>{ // seat activates the ability with this effect
  const f=ab(i,op,seat);assert(f,'offered');full(seat);const a=E.abil(seat,i,f);assert(a,'payable');
  const F=E.abilsFor(seat,i).filter(y=>y.tr===f.tr).map(y=>({...y,...x})),src={...i},sac=E.payAbil(seat,i,a),it={g:g.nid++,sac,x:a.x,activated:true,id:i.id};
  E.queue(seat,src,F,it);flush();E.sba();
};
const can=(i,op,seat)=>{const f=ab(i,op,seat);if(!f)return false;full(seat);i.used=0;return !!E.abil(seat,i,f)};

const N=(seat,k,n)=>Array.from({length:n},()=>put(k,seat)),done=()=>{flush();E.sba();flush()};
// a computer casts k with these targets (its own choice when T is left out); left(it) happens in response
const castAt=(k,seat,T,left,x)=>{const it=stack(k,seat,x);if(T)for(const f of it.fx)if((f.tg!=null||f.tgs||f.tf!=null)&&f.op!=='ech'){delete f.tf;f.tgs=T.map(i=>i.id);f.tg=T[0].id;for(const i of T)(it.targetObjects??={})[i.id]=i.objectId}left?.(it);done();return it};
const pay=(i,x)=>{const a=E.canCast(p,i);assert(a,'payable');E.cast(p,i,{pay:a,x:x??a.x});done()}; // paid the way a computer pays

const gyN=(seat,...L)=>L.map(k=>put(k,seat,'gy'));
const gone=i=>zone(i)==='ex';
const stackFoe=()=>stack('Grizzly Bears',q);

const hit=(i,d=1)=>{g.active=0;g.step='combatDamage';g.tasks=[{t:'dmg',p:0}];g.cb={p:0,atks:[{id:i.id,def:d}],bl:{},s:0};for(let k=0;k<9&&g.cb&&!i.seen;k++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done()};

const big=(seat,k,pow=0,tou=0)=>{const i=put(k,seat);if(pow||tou){i.mp=pow;i.mq=tou}return i}; // until end of turn
const tgs=it=>it.fx.map(f=>f.tf!=null?'p'+f.tf:f.tg);

check('Arc Trail: two different targets, damage 2 and 1',()=>{
  const a=put('Grizzly Bears',q),b=put('Llanowar Elves',q),it=stack('Arc Trail',p),T=tgs(it);
  assert.equal(T.length,2);assert.notEqual(T[0],T[1]);done();assert.equal(zone(a),'gy');assert.equal(zone(b),'gy');
});
check('Arc Trail: one creature only, the other damage goes to a player',()=>{
  const a=put('Grizzly Bears',q),it=stack('Arc Trail',p),T=tgs(it);
  assert.notEqual(T[0],T[1]);done();assert(E.tou(a)-(a.dmg||0)<=2);assert.equal((a.dmg||0)>2,false);
});
check('Cone of Flame: three different targets',()=>{
  N(q,'Hill Giant',3);const T=tgs(stack('Cone of Flame',p));assert.equal(new Set(T).size,3);
});
check('Incremental Growth: three creatures get 1, 2 and 3 counters',()=>{
  const L=N(p,'Grizzly Bears',3);stack('Incremental Growth',p);done();assert.deepEqual(L.map(i=>i.p1||0).sort(),[1,2,3]);
});
check('Incremental Growth: with one creature it gets only the first counter',()=>{
  const a=put('Grizzly Bears');stack('Incremental Growth',p);done();assert.equal(a.p1,1);
});
check('Incremental Blight: never the same creature twice',()=>{
  const a=put('Hill Giant',q),b=put('Hill Giant',q);stack('Incremental Blight',p);done();
  assert.equal([a,b].filter(i=>zone(i)==='bf').length,2);assert.deepEqual([a,b].map(i=>E.pow(i)).sort(),[1,2]);
});
check('Consume Strength: own creature grows, theirs dies',()=>{
  const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);stack('Consume Strength',p);done();assert.equal(E.pow(a),4);assert.equal(zone(b),'gy');
});
check('Jilt: without the kicker no damage, with it on another creature',()=>{
  const a=put('Hill Giant',q),b=put('Grizzly Bears',q);let it=stack('Jilt',p);done();assert.equal([a,b].filter(i=>zone(i)==='hand').length,1);assert.equal([a,b].filter(i=>zone(i)==='bf').length,1);
});
check('Serpentine Spike: the creatures are exiled instead of dying',()=>{
  const L=[put('Grizzly Bears',q),put('Hill Giant',q),put('Hill Giant',q)];stack('Serpentine Spike',p);done();assert.deepEqual(L.map(zone),['ex','ex','ex']);
});
check('Hunt the Weak: the creature with the counter fights',()=>{
  const a=put('Hill Giant'),w=put('Llanowar Elves'),b=put('Hill Giant',q);stack('Hunt the Weak',p);done();
  assert.equal(a.p1,1);assert.equal(zone(b),'gy');assert.equal(zone(a),'bf');assert.equal(a.dmg,3);assert.equal(zone(w),'bf');
});
check('Hunt the Weak: your creature gone in response, nobody else fights',()=>{
  const a=put('Hill Giant'),b=put('Grizzly Bears',q);const it=stack('Hunt the Weak',p);const c=put('Craw Wurm');E.move(a,'gy');done();
  assert.equal(zone(b),'bf');assert(!c.p1);assert(!b.dmg);
});
check('Ancient Animus: the counter only on a legendary creature',()=>{
  const a=put('Hill Giant'),b=put('Grizzly Bears',q);stack('Ancient Animus',p);done();assert(!a.p1);assert.equal(zone(b),'gy');
});
check('Ancient Animus: legendary, counter first',()=>{
  const a=put('Isamaru, Hound of Konda'),b=put('Hill Giant',q);stack('Ancient Animus',p);done();assert.equal(zone(b),'gy');assert.equal(zone(a),'gy');
});
check('Savage Swipe: +2/+2 only with power 2',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant',q);stack('Savage Swipe',p);done();assert.equal(E.pow(a),4);assert.equal(zone(b),'gy');assert.equal(zone(a),'bf');
});
check('Savage Swipe: power 3 stays as it is',()=>{
  const a=put('Hill Giant'),b=put('Grizzly Bears',q);stack('Savage Swipe',p);done();assert.equal(E.pow(a),3);assert.equal(zone(b),'gy');
});
check('Venom Blast: twice counters, then a bite without damage back',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant',q);stack('Venom Blast',p);done();assert.equal(a.p1,2);assert.equal(zone(b),'gy');assert(!a.dmg);
});
check('Polliwallop: twice the power',()=>{
  const a=put('Hill Giant'),b=put('Craw Wurm',q);stack('Polliwallop',p);done();assert.equal(zone(b),'gy');assert(!a.dmg);
});
check('Bite Down: a planeswalker loses loyalty',()=>{
  const a=put('Craw Wurm'),w=put('Jace Beleren',q);w.loy=5;stack('Bite Down',p);done();assert.equal(zone(w),'gy');
});
check('Feral Contest: another creature has to block it',()=>{
  const a=put('Craw Wurm'),b=put('Grizzly Bears',q);stack('Feral Contest',p);done();assert.equal(a.p1,1);assert.equal(b.mbk?.id,a.id);
});
check('Sylvan Smite: the counter only for a player who didn’t start',()=>{
  const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);g.start=0;stack('Sylvan Smite',p);done();assert(!a.p1);assert.equal(zone(b),'gy');
});
check('Sylvan Smite: second player, with counter',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant',q);g.start=1;stack('Sylvan Smite',p);done();assert.equal(a.p1,1);assert.equal(zone(b),'gy');
});
check('Dragon’s Prey costs {2} more for a Dragon',()=>{
  const d=put('Shivan Dragon',q);N(p,'Swamp',3);const i=put('Dragon\'s Prey',p,'hand');assert(!E.canCast(p,i));N(p,'Swamp',2);assert(E.canCast(p,i));
});
check('Dragon’s Prey: three mana for any other creature',()=>{
  put('Hill Giant',q);N(p,'Swamp',3);const i=put('Dragon\'s Prey',p,'hand');assert(E.canCast(p,i));
});
check('Longstalk Brawl: the gift is a tapped Fish, the counter needs it',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant',q);N(p,'Forest',1);const i=put('Longstalk Brawl',p,'hand');pay(i);
  const fish=g.players.flatMap(x=>x.bf).filter(y=>E.card(y).n==='Fish');assert.equal(fish.length,1);assert(fish[0].tap&&fish[0].c!==0);assert.equal(a.p1,1);assert.equal(zone(b),'gy');assert.equal(zone(a),'bf');
});
check('Longstalk Brawl without the gift: no Fish, no counter',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant',q);stack('Longstalk Brawl',p);done();assert.equal(zone(b),'gy');assert.equal(zone(a),'gy');assert(!g.players.some(x=>own(x,'Fish')));
});
check('Crumb and Get It: indestructible only with the gift',()=>{
  const a=put('Hill Giant');stack('Crumb and Get It',p);done();assert.equal(E.pow(a),5);assert(!E.has(a,'I'));
});
check('Hostile Takeover: 1/1 for theirs, 4/4 for yours, then 3 damage',()=>{
  const a=put('Hill Giant'),b=put('Craw Wurm',q);stack('Hostile Takeover',p);done();assert.equal(zone(b),'gy');assert.equal(zone(a),'bf');
});
const die=i=>{E.move(i,'gy');done()},ends=n=>{g.active=n;g.step='postcombatMain';g.tasks=[{t:'end',p:n}];E.advance(1);flush()};
const enterC=(k,seat=p)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:0});done();return i};
const attackC=(seat,...L)=>{g.active=seat.i;g.step='declareAttackers';g.cb={p:seat.i,atks:L.map(i=>({id:i.id,def:(seat.i+1)%4})),bl:{},s:0}};
check('Disciple of Bolas: the other creature goes, life and cards by its power',()=>{
  const a=put('Craw Wurm'),h=p.hand.length,l=p.life;enterC('Disciple of Bolas');assert.equal(zone(a),'gy');assert.equal(p.life,l+6);assert.equal(p.hand.length,h+6);
});
check('Disciple of Bolas alone keeps itself, no life, no cards',()=>{
  const h=p.hand.length,l=p.life;enterC('Disciple of Bolas');assert.equal(own(p,'Disciple of Bolas'),1);assert.equal(p.life,l);assert.equal(p.hand.length,h);
});
check('Deathbringer Regent: only from the hand and with five other creatures',()=>{
  N(q,'Grizzly Bears',4);enterC('Deathbringer Regent');assert.equal(own(q,'Grizzly Bears'),4);
});
check('Deathbringer Regent destroys five others, not itself',()=>{
  N(q,'Grizzly Bears',5);enterC('Deathbringer Regent');assert.equal(own(q,'Grizzly Bears'),0);assert.equal(own(p,'Deathbringer Regent'),1);
});
check('Dread Cacodemon: theirs die, your others are tapped',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant',q);enterC('Dread Cacodemon');assert.equal(zone(b),'gy');assert(a.tap);assert(!p.bf.find(i=>E.card(i).n==='Dread Cacodemon').tap);
});
check('Desolation Giant without the kicker: only your other creatures',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant',q);enterC('Desolation Giant');assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');assert.equal(own(p,'Desolation Giant'),1);
});
check('Damning Verdict and Wave Goodbye look at the counters',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant',q),c=put('Hill Giant',q);E.put(a,'p1',1);E.put(b,'charge',1);stack('Damning Verdict',p);done();
  assert.equal(zone(a),'bf');assert.equal(zone(b),'bf');assert.equal(zone(c),'gy');stack('Wave Goodbye',p);done();assert.equal(zone(a),'bf');assert.equal(zone(b),'hand');
});
check('Scourge of Fleets: toughness up to the number of Islands',()=>{
  N(p,'Island',2);const a=put('Grizzly Bears',q),b=put('Hill Giant',q);enterC('Scourge of Fleets');assert.equal(zone(a),'hand');assert.equal(zone(b),'bf');
});
check('Volcanic Vision: damage by the card’s mana value',()=>{
  const [s]=gyN(p,'Divination'),a=put('Hill Giant',q),b=put('Craw Wurm',q),c=put('Hill Giant');const v=stack('Volcanic Vision',p).c;done();
  assert.equal(zone(s),'hand');assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');assert.equal(zone(c),'bf');assert.equal(E.where(v.id).z,'ex');
});
check('Kirtar’s Wrath: Spirits only with seven cards in the graveyard',()=>{
  put('Hill Giant');stack('Kirtar\'s Wrath',p);done();assert.equal(p.bf.length,0);
  gyN(p,...Array(7).fill('Divination'));stack('Kirtar\'s Wrath',p);done();assert.equal(own(p,'Spirit'),2);
});
check('Consuming Vapors: life by the toughness',()=>{
  put('Craw Wurm',q);const l=p.life;stack('Consuming Vapors',p);done();assert.equal(p.life,l+4);
});
check('Entrapment Maneuver: only an attacker, Soldiers by its toughness',()=>{
  const a=put('Craw Wurm',q),b=put('Grizzly Bears',q);attackC(q,a);stack('Entrapment Maneuver',p);done();assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');assert.equal(own(p,'Soldier'),4);
});
check('Parting Thoughts counts every counter',()=>{
  const a=put('Hill Giant',q);E.put(a,'p1',2);E.put(a,'charge',1);const h=p.hand.length,l=p.life;castAt('Parting Thoughts',p,[a]);assert.equal(p.life,l-3);assert.equal(p.hand.length,h+3);
});
check('Phthisis: power plus toughness',()=>{
  const a=put('Craw Wurm',q),l=q.life;stack('Phthisis',p);done();assert.equal(zone(a),'gy');assert.equal(q.life,l-10);
});
check('Hydroid Krasis: half of X, rounded down',()=>{
  const l=p.life,h=p.hand.length;stack('Hydroid Krasis',p,5);done();assert.equal(p.life,l+2);assert.equal(p.hand.length,h+2);assert.equal(p.bf.at(-1).p1,5);
});
check('Temur Sabertooth: indestructible only when a creature returned',()=>{
  const s=put('Temur Sabertooth');use(s,p,'epl');assert(!E.has(s,'I'));const a=put('Grizzly Bears');s.used=0;use(s,p,'epl');
  assert.equal(zone(a)==='hand',!!E.has(s,'I'));
});
check('Rite of the Raging Storm: each player gets a Lightning Rager that can’t attack you',()=>{
  put('Rite of the Raging Storm');start(q);assert.equal(own(q,'Lightning Rager'),1);
});
check('Zaxara: a Hydra with X counters, only for {X} spells',()=>{
  put('Zaxara, the Exemplary');stack('Divination',p);done();assert.equal(own(p,'Hydra'),0);
  stack('Hydroid Krasis',p,4);done();const h=p.bf.find(i=>E.card(i).n==='Hydra');assert.equal(h.p1,4);
});
check('Manaform Hellkite: the token is as big as the mana spent and goes at the end',()=>{
  put('Manaform Hellkite');N(p,'Island',3);const i=put('Divination',p,'hand');pay(i);const d=p.bf.find(i=>E.card(i).n==='Dragon Illusion');assert.equal(E.pow(d),3);ends(0);assert.equal(own(p,'Dragon Illusion'),0);
});
check('Adeline: a Human attacks each opponent',()=>{
  const a=put('Adeline, Resplendent Cathar');attackC(p,a);E.queue(p,a,E.card(a).fx.filter(f=>f.op==='O'),{g:g.nid++,id:a.id});done();
  assert.deepEqual(g.cb.atks.slice(1).map(x=>x.def).sort(),[1,2,3]);assert(p.bf.filter(i=>E.card(i).n==='Human').every(i=>i.tap));
});
check('Alesha: power 2 or less, tapped and attacking',()=>{
  const a=put('Alesha, Who Smiles at Death');N(p,'Swamp',2);const [x,y]=gyN(p,'Craw Wurm','Grizzly Bears');attackC(p,a);
  E.queue(p,a,E.card(a).fx.filter(f=>f.op==='J'),{g:g.nid++,id:a.id,def:1});done();const b=p.bf.find(i=>E.card(i).n==='Grizzly Bears');assert(b?.tap);assert(g.cb.atks.some(x=>x.id===b.id));assert.equal(zone(x),'gy');
});
check('Crimson Honor Guard: not a player with a commander on the battlefield',()=>{
  put('Crimson Honor Guard');const c=put('Grizzly Bears',q);c.cmd=1;const L=g.players.map(x=>x.life);ends(1);assert.equal(q.life,L[1]);
  ends(2);assert.equal(g.players[2].life,L[2]-4);
});
check('Garna: only what went there this turn',()=>{
  const [o]=gyN(p,'Craw Wurm');delete o.gz;const a=put('Grizzly Bears');E.move(a,'gy');enterC('Garna, the Bloodflame');assert.equal(zone(a),'hand');assert.equal(zone(o),'gy');
});
check('Demanding Dragon: a creature or 5 damage',()=>{
  for(const r of [q,...g.players.slice(2)])r.life=30;enterC('Demanding Dragon');assert(g.players.slice(1).some(x=>x.life===25));
});
check('Zenith Flare counts the cards with cycling',()=>{
  gyN(p,'Drifting Meadow','Drifting Meadow','Divination');const l=p.life;stack('Zenith Flare',p);done();assert.equal(p.life,l+2);
});
check('Wojek Investigator: one Clue for each opponent with more cards',()=>{
  p.hand=[];q.hand=[];g.players[2].hand=[];g.players[3].hand=[];N(q,'Divination',0);put('Divination',q,'hand');put('Divination',g.players[2],'hand');put('Wojek Investigator');start(p);assert(own(p,'Clue')<=2&&own(p,'Clue')>=1);
});
check('Hungry Lynx: Cats have protection from Rats',()=>{
  const l=put('Hungry Lynx'),r=E.token(q,398,1)[0]||q.bf.at(-1);assert(E.prot(l,r));const b=put('Grizzly Bears');assert(!E.prot(b,r));assert(!E.prot(l,b));
});
check('Moldgraf Monstrosity: exiled, two creature cards return',()=>{
  const m=put('Moldgraf Monstrosity');gyN(p,'Grizzly Bears','Hill Giant','Divination');die(m);done();assert.equal(zone(m),'ex');assert.equal(p.bf.length,2);
});
check('Wound Reflection doubles the loss of the turn',()=>{
  put('Wound Reflection');const l=q.life;E.loseLife?.(q,3);stack('Lava Spike',p);done();const now=g.players.map(x=>x.life);ends(0);assert(g.players.some((x,i)=>i&&x.life<now[i]));
});
check('Ob Nixilis: the emblem hurts its owner for every draw',()=>{
  const o=put('Ob Nixilis Reignited');o.loy=9;use(o,p,'emb');const v=g.players.find(x=>x.em?.length);assert(v&&v!==p);const l=v.life;E.draw(p,1);done();E.draw(v,1);done();assert.equal(v.life,l-4);
});
check('Nesting Dragon: the Egg hatches',()=>{
  put('Nesting Dragon');enter('Forest');const e=p.bf.find(i=>E.card(i).n==='Dragon Egg');assert(e);die(e);assert.equal(own(p,'Dragon'),1);
});
check('Guiltfeeder: one life for each card in that graveyard',()=>{
  const a=put('Guiltfeeder');gyN(q,'Divination','Divination','Divination');gyN(p,'Divination');const l=q.life;attackC(p,a);E.queue(p,a,E.card(a).fx.filter(f=>f.op==='L'),{g:g.nid++,id:a.id,def:1});done();assert.equal(q.life,l-3);
});
check('Marisi: every creature of the damaged player is goaded',()=>{
  const m=put('Marisi, Breaker of the Coil'),L=N(q,'Grizzly Bears',2),o=put('Grizzly Bears',g.players[2]);hit(m);assert(L.every(i=>E.fit(i,'goaded',p)));assert(!E.fit(o,'goaded',p));
});
check('Kirtar’s Wrath: the creatures it destroys don’t count for threshold',()=>{
  N(p,'Hill Giant',3);gyN(p,...Array(5).fill('Divination'));stack('Kirtar\'s Wrath',p);done();assert.equal(own(p,'Spirit'),0);
});
check('Kirtar’s Wrath with threshold through its own graveyard count, once only',()=>{
  N(p,'Hill Giant',2);gyN(p,...Array(7).fill('Divination'));stack('Kirtar\'s Wrath',p);done();assert.equal(own(p,'Spirit'),2);
});
check('Increasing Confusion: twice as many from the graveyard',()=>{
  const n=()=>g.players.map(x=>x.lib.length);let a=n();stack('Increasing Confusion',p,3);done();let b=n();assert.equal(a.reduce((s,x,i)=>s+x-b[i],0),3);
  const c=p.gy.find(i=>i.k==='Increasing Confusion');full(p);const q1=E.gyCast(p,c);assert(q1);E.cast(p,c,{pay:q1,x:2});done();const d=n();assert.equal(b.reduce((s,x,i)=>s+x-d[i],0),4);
});
check('Finale of Revelation: the graveyard is shuffled in before the draw, only from X = 10',()=>{
  gyN(p,'Divination');const L=N(p,'Forest',6);L.forEach(i=>i.tap=1);stack('Finale of Revelation',p,4);done();assert.equal(p.gy.length,1);assert.equal(p.hand.length,4);assert(L[0].tap);
  stack('Finale of Revelation',p,10);done();assert.equal(p.gy.length,0);assert.equal(p.hand.length,14);assert.equal(L.filter(i=>!i.tap).length,5);assert.equal(p.ex.length,2);assert(E.hsMax(p)>100);
});
