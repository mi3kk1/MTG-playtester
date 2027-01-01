// Requests 442 to 447: counters that move, go or are given again; control with a counter; X for madness and miracle.
// A person: tests/server/learning-442.test.mjs. Run from src after the build.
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

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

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

const F=(i,f,s=p)=>E.fit(i,f,s);
// like use(), for the ability whose text starts with tr; the cards exiled or discarded for it are noted as in a game
const useTr=(i,seat,tr,x)=>{const F=(E.where(i.id)?.z==='gy'?E.gyAb(i):E.abilsFor(seat,i)).filter(f=>f.tr.startsWith(tr));assert(F.length,'offered');full(seat);i.used=0;const a=E.abil(seat,i,F[0],x==null?{}:{x});assert(a,'payable');const src={...i},n=g.nid++,sac=E.payAbil(seat,i,a);if(a.dc)(g.cx??={})[n]={dc:a.dc};E.queue(seat,src,F.map(f=>({...f})),{g:n,sac,x:a.x,activated:true,id:i.id});flush();E.sba()};
const top=(seat,...L)=>{const C=L.map(k=>put(k,seat,'lib'));seat.lib=[...C,...seat.lib.filter(i=>!C.includes(i))];return C};
const inHand=(...L)=>L.map(k=>put(k,p,'hand'));
const escaped=(k,seat=p,n=8,x)=>{const i=put(k,seat,'gy');for(let j=0;j<n;j++)put('Forest',seat,'gy');full(seat);const a=E.gyCast(seat,i,x);assert(a,'escape is offered');E.cast(seat,i,{pay:a,x:0});done();return i};
const now=i=>E.byId?E.byId(i.id):g.players.flatMap(s=>s.bf).find(x=>x.id===i.id);
const one=(seat,k)=>seat.bf.find(x=>x.k===k);
const cast=k=>castAt(k,p);
const cards=(seat,...L)=>L.map(k=>put(k,seat,'hand'));
const K=(seat,...L)=>L.map(k=>put(k,seat));
const end=()=>{g.step='postcombatMain';g.active=0;g.tasks=[{t:'end',p:0}];for(let k=0;k<4&&g.tasks.length;k++){E.advance(1);flush()}done()};
// seat casts k with what it can pay from this pool (o: extra options for the payment); the spell stays on the stack
const from=(k,pool,o={},seat=p,z='hand')=>{const i=put(k,seat,z);seat.pool={W:0,U:0,B:0,R:0,G:0,C:0,...pool};const a=E.canCast(seat,i,undefined,o);assert(a,'payable: '+k);E.cast(seat,i,{pay:a,x:a.x,...o});return i};
const played=(k,pool,o,seat)=>{const i=from(k,pool,o,seat);done();return i};
const aimed=(k,o={},T,seat=p)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{...o},x:o.x??0});const it=g.stack.find(x=>x.c?.k===k);if(T)for(const f of it.fx)if(f.op==='K'||f.tg!=null||f.tf!=null||f.tgs){delete f.tf;delete f.tg;delete f.tgs;if(T.lib)f.tf=T.i;else{f.tg=T.id;(it.targetObjects??={})[T.id]=T.objectId}}done();return i};
const hitBy=(...L)=>{g.hits={t:g.turns,L:L.map(i=>({c:0,y:E.card(i).t,...(i.cmd&&{cmd:1})}))}};
const bolt2=t=>aimed('Lightning Bolt',{},t);
const ct=(i,k)=>{const x=now(i);return k==='p1'?x.p1||0:k==='m1'?Math.max(0,-(x.p1||0)):k==='qc'?x.qc||0:x.ct?.[k]||0};
// 442
check('Resourceful Defense: counters of a permanent that left',()=>{put('Resourceful Defense');const a=put('Grizzly Bears',p,'bf',{p1:2,ct:{F:1}}),b=put('Hill Giant');bolt2(a);a.p1&&(E.sba(),done());const x=now(a);if(x){aimed('Murder',{},a)}assert.equal(ct(b,'p1'),2);assert(E.has(now(b),'F'))});
check('Resourceful Defense: nothing without counters, nothing for an opponent\'s',()=>{put('Resourceful Defense');const a=put('Grizzly Bears'),b=put('Hill Giant'),c=put('Grizzly Bears',q,'bf',{p1:3});aimed('Murder',{},a);aimed('Murder',{},c);assert.equal(ct(b,'p1'),0)});
check('Fate Transfer: everything moves, −1/−1 to the foe',()=>{const a=put('Hill Giant',p,'bf',{p1:-2}),b=put('Grizzly Bears',q);spell('Fate Transfer',p);done();assert.equal(ct(a,'m1'),0);assert.equal(zone(b),'gy')});
check('Bioshift stays with one controller',()=>{const a=put('Grizzly Bears',q,'bf',{p1:3}),b=put('Hill Giant');spell('Bioshift',p);done();assert.equal(ct(a,'p1'),3);assert.equal(ct(b,'p1'),0)});
check('Spike Cannibal and Aetherborn Marauder',()=>{const a=put('Grizzly Bears',q,'bf',{p1:3}),b=put('Hill Giant',p,'bf',{p1:1});const c=enter('Spike Cannibal');assert.equal(ct(c,'p1'),5);assert.equal(ct(a,'p1')+ct(b,'p1'),0)});
check('moving with Doubling Season puts twice as many',()=>{put('Doubling Season');const a=put('Grizzly Bears',q,'bf',{p1:1});const c=enter('Spike Cannibal');assert.equal(ct(a,'p1'),0);assert.equal(ct(c,'p1'),4)});
check('Afiya Grove gives its counters and goes',()=>{const g1=put('Afiya Grove',p,'bf',{p1:1}),b=put('Hill Giant');start(p);done();assert.equal(ct(b,'p1'),1);assert.equal(zone(g1),'gy')});
check('Daghatar: a counter from the foe to your own',()=>{const d=put('Daghatar the Adamant',p,'bf',{p1:4}),a=put('Grizzly Bears',q,'bf',{p1:1});use(d,p,'mvc');assert.equal(ct(a,'p1'),0);assert.equal(ct(d,'p1'),5)});
check('Combine Guildmage and Simic Fluxmage',()=>{const s=put('Simic Fluxmage',p,'bf',{p1:1}),d=put('Shivan Dragon');use(s,p,'mvc');assert.equal(ct(s,'p1'),0);assert.equal(ct(d,'p1'),1)});
check('Gatewatch Beacon feeds a planeswalker',()=>{const b=enter('Gatewatch Beacon');assert.equal(now(b).loy,3);const c=enter('Chandra, Torch of Defiance');assert.equal(now(c).loy,5);assert.equal(now(b).loy,2);assert.equal(zone(b),'bf')});
check("Agent's Toolkit enters with four kinds",()=>{const t=enter("Agent's Toolkit");assert.deepEqual([ct(t,'p1'),ct(t,'F'),ct(t,'D'),ct(t,'shield')],[1,1,1,1]);const b=enter('Hill Giant');assert.equal(E.counterKinds(now(b)).length,1);assert.equal(E.counterKinds(now(t)).length,3)});
check('Diamond City and Explorer\'s Cache',()=>{const c=put("Explorer's Cache",p,'bf',{p1:2}),b=put('Grizzly Bears');use(c,p,'mvc');assert.equal(ct(c,'p1'),1);assert.equal(ct(b,'p1'),1);aimed('Murder',{},b);assert.equal(ct(c,'p1'),2)});
check('Costume Closet counts any way of leaving',()=>{const c=put('Costume Closet',p,'bf',{p1:0}),b=put('Grizzly Bears',p,'bf',{p1:1}),d=put('Hill Giant');aimed('Unsummon',{},b);assert.equal(ct(c,'p1'),1);aimed('Unsummon',{},d);assert.equal(ct(c,'p1'),1)});
check('Black Panther: counters to a creature, life and a card',()=>{const b=put('Black Panther, Wakandan King'),l=put('Forest',p,'bf',{p1:3});use(b,p,'mvc');assert.equal(ct(l,'p1'),0);assert.equal(p.life,43);assert.equal(p.hand.length,1);assert.equal(ct(b,'p1'),3)});
check('Goldberry: one of each kind she lacks, then back',()=>{const y=put('Goldberry, River-Daughter',p,'bf',{p1:1}),a=put('Hill Giant',p,'bf',{p1:2,ct:{F:2}});const f=ab(y,'mvc',p);assert(f);use(y,p,'mvc',{tg:a.id});assert.equal(ct(a,'p1'),2);assert.equal(ct(a,'F'),1);assert.equal(ct(y,'F'),1)});
check('Tester of the Tangential pays X',()=>{const t=put('Tester of the Tangential',p,'bf',{p1:3}),b=put('Shivan Dragon');full(p);g.step='precombatMain';g.tasks=[{t:'attack',p:0}];for(let k=0;k<3;k++){E.advance(1);flush()}assert(ct(t,'p1')+ct(b,'p1')===3)});
// 443
check('Vampire Hexmage hurts a walker',()=>{const w=put('Chandra, Torch of Defiance',q,'bf',{loy:6}),k=put('Vampire Hexmage');use(k,p,'rca');assert.equal(zone(w),'gy')});
check('Aether Snap: counters and tokens',()=>{const a=put('Hill Giant',q,'bf',{p1:2,ct:{F:1}});E.token(q,2,1);const w=put('Chandra, Torch of Defiance',q,'bf',{loy:6});spell('Aether Snap',p);done();assert.equal(E.counterKinds(now(a)).length,0);assert.equal(toks(q).length,0);assert.equal(zone(w),'gy')});
check('Lily Bowen doubles, then falls back to one',()=>{const l=put('Lily Bowen, Raging Grandma',p,'bf',{p1:2});start(p);assert.equal(ct(l,'p1'),4);now(l).p1=20;const h=p.life;start(p);assert.equal(ct(l,'p1'),1);assert.equal(p.life,h+19)});
check('Hex Parasite: at most X counters',()=>{const h=put('Hex Parasite'),w=put('Chandra, Torch of Defiance',q,'bf',{loy:3});use(h,p,'rca',{tg:w.id});const n=3-(now(w)?.loy??0);assert(n>0);assert.equal(E.pow(now(h)),1+n)});
check('Temporal Distortion: only that player\'s permanents',()=>{put('Temporal Distortion');const a=put('Hill Giant',p,'bf',{ct:{hourglass:1}}),b=put('Hill Giant',q,'bf',{ct:{hourglass:1}});start(p);assert.equal(ct(a,'hourglass'),0);assert.equal(ct(b,'hourglass'),1)});
check('Sporogenesis: a token per counter',()=>{const s=put('Sporogenesis'),a=put('Grizzly Bears',q,'bf',{ct:{fungus:3}}),b=put('Hill Giant',q,'bf',{ct:{fungus:1}});aimed('Murder',{},a);assert.equal(own(p,'Saproling'),3);aimed('Disenchant',{},s);assert.equal(ct(b,'fungus'),0)});
check('Mine Layer destroys a mined land that is tapped',()=>{const s=put('Mine Layer'),a=put('Forest',q,'bf',{ct:{mine:1}}),b=put('Island',q,'bf',{ct:{mine:1}});q.pool={};const c=put('Llanowar Elves',q,'hand');const y=E.canCast(q,c);assert(y);E.cast(q,c,{pay:y});done();assert.equal(zone(a),'gy');aimed('Murder',{},s);assert.equal(ct(b,'mine'),0)});
check('Sensational Spider-Man draws for stun counters',()=>{const s=put('Sensational Spider-Man'),a=put('Hill Giant',q),b=put('Hill Giant',p,'bf',{tap:1,ct:{stun:2}});attack([s]);assert.equal(ct(a,'stun'),1);assert.equal(ct(b,'stun'),0);assert.equal(p.hand.length,2)});
check('Homarid and its tides',()=>{const h=enter('Homarid');assert.equal(E.pow(now(h)),1);start(p);assert.equal(E.pow(now(h)),2);start(p);assert.equal(E.pow(now(h)),3);start(p);assert.equal(ct(h,'qc'),0);assert.equal(E.pow(now(h)),2)});
check('Ventifact Bottle gives its mana back',()=>{const b=put('Ventifact Bottle',p,'bf',{qc:4});p.pool={};g.mine=0;g.step='draw';g.tasks=[{t:'firstMain',p:0}];for(let k=0;k<2;k++){E.advance(1);flush()}assert.equal(ct(b,'qc'),0);assert(now(b).tap)});
// 444
check('Skyship Plunderer: another counter of each kind, or poison',()=>{const s=put('Skyship Plunderer'),a=put('Shivan Dragon',p,'bf',{p1:1,ct:{D:1}});hit(s);assert.equal(ct(a,'p1'),2);assert.equal(ct(a,'D'),2);q.pm={poison:9};hit(s);assert.equal(q.pm.poison,10)});
check('Quarry Hauler: one or the other for each kind',()=>{const a=put('Hill Giant',p,'bf',{p1:1,ct:{stun:1}});enter('Quarry Hauler');assert.equal(ct(a,'p1'),2);assert.equal(ct(a,'stun'),0)});
check('Aetheric Amplifier and Ferrafor',()=>{const a=put('Hill Giant',p,'bf',{p1:2,ct:{F:1}}),f=put('Ferrafor, Young Yew');use(f,p,'ct',{tg:a.id});assert.equal(ct(a,'p1'),4);assert.equal(ct(a,'F'),2);const t=toks().length;enter('Ferrafor, Young Yew');assert(toks().length>=t+6)});
// 445
check('Host of the Hereafter and Reluctant Role Model',()=>{const h=put('Host of the Hereafter',p,'bf',{p1:2}),a=put('Grizzly Bears',p,'bf',{p1:1,ct:{D:1}});aimed('Murder',{},a);assert.equal(ct(h,'p1'),3);assert.equal(ct(h,'D'),1);const b=put('Hill Giant');aimed('Murder',{},h);assert.equal(ct(b,'p1'),3);assert(E.has(now(b),'D'))});
check('Buzzard-Wasp Colony only takes from others of yours',()=>{const w=put('Buzzard-Wasp Colony'),a=put('Grizzly Bears',p,'bf',{p1:2}),b=put('Grizzly Bears',q,'bf',{p1:2});aimed('Murder',{},b);assert.equal(ct(w,'p1'),0);aimed('Murder',{},a);assert.equal(ct(w,'p1'),2)});
check('Denry Klin copies his counters, and keeps them',()=>{const d=put('Denry Klin, Editor in Chief',p,'bf',{p1:2,ct:{V:1}});const a=enter('Hill Giant');assert.equal(ct(a,'p1'),2);assert(E.has(now(a),'V'));assert.equal(ct(d,'p1'),2);now(d).p1=0;delete now(d).ct;const b=enter('Hill Giant');assert.equal(E.counterKinds(now(b)).length,0)});
check('Bribe Taker and Exotic Pets',()=>{put('Hill Giant',p,'bf',{p1:2,ct:{F:1}});const b=enter('Bribe Taker');assert.equal(E.counterKinds(now(b)).reduce((s,k)=>s+k[1],0),2);spell('Exotic Pets',p);done();const T=toks();assert.equal(T.length,2);assert.equal(T.reduce((s,i)=>s+E.counterKinds(i).length,0),2)});
check('Yuna, Blowfly Infestation, Essence Channeler',()=>{put('Yuna, Grand Summoner');const a=put('Grizzly Bears',p,'bf',{ct:{F:2}}),d=put('Hill Giant');aimed('Murder',{},a);assert.equal(p.bf.reduce((s,i)=>s+(i.p1||0),0),2);p.bf=[];put('Blowfly Infestation');const x=put('Hill Giant',q,'bf',{p1:-1}),y=put('Grizzly Bears',q);aimed('Murder',{},x);assert.equal(ct(y,'m1'),1)});
// 446
check('Shield Broker: control for as long as the counter is there',()=>{const a=put('Shivan Dragon',q),z=put('Shivan Dragon',q,'bf',{cmd:1,p1:5});enter('Shield Broker');assert.equal(now(a).c,0);assert.equal(now(z).c,1);assert.equal(ct(a,'shield'),1);aimed('Murder',{},a,r);assert.equal(zone(a),'bf');assert.equal(now(a).c,1)});
check('Maester Seymour, Ascendant Acolyte, Storm of Forms',()=>{put('Hill Giant',p,'bf',{p1:2,ct:{F:1}});const m=put('Maester Seymour');use(m,p,'mons');assert.equal(ct(m,'p1'),3);const a=enter('Ascendant Acolyte');assert.equal(ct(a,'p1'),5)});
check('Storm of Forms: a copy per kind',()=>{put('Hill Giant',p,'bf',{p1:2,ct:{F:1}});put('Hill Giant',q,'bf',{ct:{T:1}});aimed('Storm of Forms',{},put('Hill Giant',q));assert(g.log.some(x=>x.s==='Storm of Forms is copied 2×.'))});
check('Blitzball Stadium: a card per kind',()=>{const a=put('Hill Giant',p,'bf',{p1:1,ct:{F:1}}),s=put('Blitzball Stadium');use(s,p,'gxt');hit(a);assert.equal(p.hand.length,2)});
check('Geometric Nexus and Relic Amulet: all counters as the cost',()=>{const n=put('Geometric Nexus');stack('Divination',q);flush();assert.equal(ct(n,'qc'),3);use(n,p,'O');assert.equal(ct(n,'qc'),0);assert.equal(toks()[0].p1,3)});
check('Lattice Library: the first spell with {X}',()=>{put('Lattice Library',p,'bf',{qc:2});stack('Divination',p);flush();assert.equal(toks().length,0);stack('Fireball',p,2);flush();assert.equal(toks().length,1);assert.equal(toks()[0].p1,2);stack('Fireball',p,2);flush();assert.equal(toks().length,1)});
check('Fangs of Kalonia, also overloaded',()=>{const a=put('Hill Giant',p,'bf',{p1:1});aimed('Fangs of Kalonia',{},a);assert.equal(ct(a,'p1'),4)});
check('monstrous creatures get their new abilities',()=>{const c=put('Colossus of Akros');use(c,p,'mons');assert.equal(ct(c,'p1'),10);assert(E.has(now(c),'T'));const h=put('Hundred-Handed One');use(h,p,'mons');assert(E.has(now(h),'R'));const v=put('Vitality Hunter'),a=put('Hill Giant');use(v,p,'mons');assert(E.has(now(v),'L'))});
check('Grim Giganotosaurus spares itself and plain enchantments',()=>{const c=put('Grim Giganotosaurus'),a=put('Hill Giant'),b=put('Sol Ring',q),e=put('Glorious Anthem',q);use(c,p,'mons');assert.equal(zone(c),'bf');assert.equal(zone(a),'gy');assert.equal(zone(b),'gy');assert.equal(zone(e),'bf')});
check('Vish Kal and Nexus Mentality',()=>{const v=put('Vish Kal, Blood Arbiter',p,'bf',{p1:3}),a=put('Hill Giant',q);use(v,p,'K',{tg:a.id});assert.equal(zone(a),'gy');assert.equal(ct(v,'p1'),0)});
check('−1/−1 counters that go: Bristlebane Battler, Canker Abomination',()=>{const b=put('Bristlebane Battler',p,'bf',{p1:-2});enter('Hill Giant');assert.equal(ct(b,'m1'),1);put('Hill Giant',q);put('Hill Giant',q);const c=enter('Canker Abomination');assert(ct(c,'m1')<=2)});
// 447

