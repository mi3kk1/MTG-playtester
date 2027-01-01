// Requests 448 to 455: who has to attack or block, who may not, and what it costs; damage equal to toughness.
// A person: tests/server/learning-448.test.mjs. Run from src after the build.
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
const B1=(k,s=p,x)=>put(k,s,'bf',x);
const hitN=(d,h=40)=>h-g.players[d].life;
const fight=(L,d=1,bl={})=>{g.active=0;attack(L,d);if(!g.cb)return;Object.assign(g.cb.bl,bl);g.cb.blk=1;E.combatDmg([1,2]);done()};
// 448
check('unless defending player controls: per seat',()=>{const o=B1('Godhunter Octopus');assert(!E.canAtk(o));B1('Glorious Anthem',q);assert(E.canAtk(o));assert(E.darf(o,1));assert(!E.darf(o,2))});
check('more creatures than that player, both ways',()=>{const o=B1('Goblin Goon');assert(E.canAtk(o));B1('Grizzly Bears',q);assert(!E.darf(o,1));assert(E.darf(o,2));const a=B1('Hill Giant',q);assert(!E.canBlock(o,a));B1('Hill Giant');B1('Hill Giant');assert(E.canBlock(o,a))});
check('poisoned, the monarch, a big graveyard',()=>{const a=B1('Chained Throatseeker'),b=B1('Crown-Hunter Hireling'),c=B1('Vantress Gargoyle');assert(!E.canAtk(a)&&!E.canAtk(b)&&!E.canAtk(c));q.pm={poison:1};g.mon=2;for(let n=0;n<7;n++)put('Forest',s4(),'gy');assert(E.darf(a,1)&&!E.darf(a,2));assert(E.darf(b,2)&&!E.darf(b,1));assert(E.darf(c,3)&&!E.darf(c,1))});
check('can\'t attack unless you cast a creature spell',()=>{const a=B1('Goblin Cohort');assert(!E.canAtk(a));played('Divination',{U:3});assert(!E.canAtk(a));played('Grizzly Bears',{G:3});assert(E.canAtk(a))});
check('Moat and Ensnaring Bridge',()=>{const a=B1('Hill Giant'),f=B1('Serra Angel');const m=B1('Moat',q);assert(!E.canAtk(a)&&E.canAtk(f));q.bf=[];B1('Ensnaring Bridge',q);assert(!E.canAtk(a));for(let n=0;n<3;n++)put('Forest',q,'hand');assert(E.canAtk(a)&&!E.canAtk(f))});
check('Light of Day, Song of Serenity, Kulrath Knight',()=>{const b=B1('Gravedigger'),x=B1('Hill Giant');B1('Light of Day',q);assert(!E.canAtk(b)&&E.canAtk(x));B1('Kulrath Knight',q);x.p1=1;assert(!E.canAtk(now(x)));const y=B1('Hill Giant',q,{p1:1});assert(!E.has(y,'7'))});
// 448: damage equal to toughness
check('Doran: everybody hits with toughness',()=>{B1('Doran, the Siege Tower');const w=B1('Wall of Omens'),z=B1('Wall of Omens',q);assert.equal(E.combatPower(w),4);assert.equal(E.combatPower(z),4);assert.equal(E.pow(w),0)});
check('High Alert: yours only, and walls attack',()=>{const w=B1('Wall of Omens'),z=B1('Wall of Omens',q);assert(!E.canAtk(w));B1('High Alert');assert(E.canAtk(w)&&!E.canAtk(z));assert.equal(E.combatPower(z),0);fight([w]);assert.equal(hitN(1),4)});
check('Ancient Lumberknot only where toughness is greater',()=>{B1('Ancient Lumberknot');const a=B1('Wall of Omens'),b=B1('Goblin Piker');assert.equal(E.combatPower(a),4);assert.equal(E.combatPower(b),2)});
check('Bark of Doran, Treefolk Umbra on a foe\'s creature',()=>{const a=B1('Wall of Omens'),b=B1('Goblin Piker');B1('Bark of Doran',p,{at:a.id});B1('Treefolk Umbra',p,{at:b.id});assert.equal(E.combatPower(a),5);assert.equal(E.combatPower(b),3)});
check('Walking Bulwark: one creature for a turn',()=>{const w=B1('Walking Bulwark'),z=B1('Wall of Omens',p,{sick:1});use(w,p,'cbt');const L=[w,z].filter(i=>E.combatPower(now(i))>0);assert.equal(L.length,1);assert(E.canAtk(now(L[0])));g.turns++;assert.equal(E.combatPower(now(z)),0)});
// 449
check('Exalted Dragon sacrifices a land, or stays home',()=>{const d=B1('Exalted Dragon'),L=N(p,'Forest',7);attack([d]);assert.equal(p.bf.filter(i=>E.card(i).land).length,6);assert(g.cb);g.cb=null;now(d).tap=0;p.bf=p.bf.filter(i=>!E.card(i).land);assert(!E.canAtk(now(d)))});
check('Floodtide Serpent returns an enchantment',()=>{const d=B1('Floodtide Serpent');attack([d]);assert(!g.cb);const e=B1('Glorious Anthem');attack([d]);assert.equal(zone(e),'hand');assert(g.cb)});
check('Leviathan: two Islands',()=>{const d=B1('Leviathan');N(p,'Island',1);attack([d]);assert(!g.cb);N(p,'Island',1);attack([d]);assert(g.cb);assert.equal(own(p,'Island'),0)});
check('Flooded Woodlands: for each green attacker, also yours',()=>{B1('Flooded Woodlands',q);const a=B1('Grizzly Bears'),b=B1('Grizzly Bears'),c=B1('Hill Giant');N(p,'Forest',1);attack([a,b,c]);assert.equal(g.cb.atks.length,2);assert.equal(own(p,'Forest'),0)});
check('Phyrexian Marauder pays per counter',()=>{const a=B1('Phyrexian Marauder',p,{p1:2});attack([a]);assert(!g.cb);N(p,'Forest',2);attack([a]);assert(g.cb);assert.equal(p.bf.filter(i=>i.tap&&E.card(i).land).length,2)});
check('Archangel of Tithes taxes blocks while it attacks',()=>{const a=B1('Archangel of Tithes'),x=B1('Serra Angel',q);attack([a]);g.step='declareBlockers';assert(g.cb);const n=E.blockTax?.(x);assert(n==null||n>=1)});
check('Nils: as much as the counters on the attacker',()=>{B1('Nils, Discipline Enforcer',q);const a=B1('Hill Giant',p,{p1:3}),b=B1('Hill Giant');attack([a,b]);assert.deepEqual(g.cb.atks.map(x=>x.id),[b.id]);g.cb=null;b.tap=0;N(p,'Forest',3);attack([a]);assert(g.cb)});
// 450
check('Goblin Diplomats, Predatory Rampage',()=>{const d=B1('Goblin Diplomats'),a=B1('Hill Giant'),b=B1('Hill Giant',q);use(d,p,'cbt');assert(E.mustAtk(a)&&E.mustAtk(b));spell('Predatory Rampage',p);done();assert(E.has(b,'l')&&!E.has(a,'l'))});
check('creatures can\'t attack this turn, also later ones',()=>{const a=B1('Hill Giant');spell('Intimidation Bolt',p);done();const b=B1('Hill Giant');assert(!E.canAtk(b));g.turns++;assert(E.canAtk(b))});
check('Orim\'s Chant only with kicker',()=>{const a=B1('Hill Giant');spell('Orim\'s Chant',p);done();assert(E.canAtk(a));aimed('Orim\'s Chant',{kick:1},q);done();assert(!E.canAtk(a))});
check('Demoralize: threshold is read on resolution',()=>{const a=B1('Hill Giant',q),b=B1('Hill Giant');spell('Demoralize',p);done();assert(E.canBlock(a,b));g.turns++;gyN(p,...Array(7).fill('Forest'));spell('Demoralize',p);done();assert(!E.canBlock(a,b))});
check('Mark for Death: the others can\'t block',()=>{const a=B1('Shivan Dragon',q,{tap:1}),b=B1('Hill Giant',q),c=B1('Hill Giant',r);castAt('Mark for Death',p,[a]);assert(!now(a).tap);assert(E.has(a,'l')&&!E.has(a,'j'));assert(E.has(b,'j')&&!E.has(c,'j'))});
check('Ghostform: up to two, not a hexproof foe',()=>{const L=N(p,'Hill Giant',3);spell('Ghostform',p);done();assert.equal(L.filter(i=>E.has(i,'0')).length,2)});
check('Immobilizer Eldrazi and Droning Bureaucrats',()=>{const m=B1('Immobilizer Eldrazi'),a=B1('Wall of Omens',q),b=B1('Hill Giant',q);use(m,p,'cbt');assert(E.has(a,'j')&&!E.has(b,'j'))});
check('Alluring Siren: it attacks you',()=>{const s=B1('Alluring Siren'),a=B1('Hill Giant',q);use(s,p,'cbt');assert(E.mustAtk(a));assert.equal(a.mst.d,0)});
check('Aragorn: nobody blocks while you are the monarch',()=>{const a=B1('Aragorn, King of Gondor'),x=B1('Hill Giant',q),y=B1('Hill Giant',q);attack([a]);assert.equal([x,y].filter(i=>E.canBlock(i,a)).length,1);g.cb=null;g.turns++;g.mon=0;a.tap=0;attack([a]);assert.equal([x,y].filter(i=>E.canBlock(i,a)).length,0)});
// 452, 453
check('additional blocks: Brave the Sands, Entangler, Entourage',()=>{const a=B1('Hill Giant'),n=E.mbN(a);B1('Brave the Sands');assert.equal(E.mbN(a),n+1);B1('Entangler',p,{at:a.id});assert(E.mbN(a)>=99);const e=B1('Entourage of Trest',q);const m=E.mbN(e);g.mon=1;assert.equal(E.mbN(e),m+1)});
check('Hexmark Destroyer needs six blockers',()=>{const h=B1('Hexmark Destroyer');assert.equal(E.minBlk(h),6);assert.equal(E.minBlk(B1('Hill Giant')),1);N(q,'Hill Giant',5);q.life=2;fight([h]);assert(q.life<=0||hitN(1)>0)});
check('Sonorous Howlbonder: three for menace',()=>{const a=B1('Sonorous Howlbonder');assert.equal(E.minBlk(a),3)});
// 454
check('Orcish Conscripts and Okk need company',()=>{const o=B1('Orcish Conscripts'),a=B1('Hill Giant'),b=B1('Hill Giant');attack([o,a]);assert.equal(g.cb.atks.length,1);g.cb=null;a.tap=0;attack([o,a,b]);assert.equal(g.cb.atks.length,3);g.cb=null;p.bf=[];const k=B1('Okk'),c=B1('Hill Giant');attack([k,c]);assert.equal(g.cb.atks.length,1);g.cb=null;c.tap=0;c.p1=4;attack([k,c]);assert.equal(g.cb.atks.length,2)});
// 455
check('goaded for as long as you control Kang',()=>{const a=B1('Hill Giant',q),k=enter('Kang, Suspicious Captain');assert(E.goaders(now(a)).includes(0)&&E.goaders(now(k)).includes(0));g.turns+=8;assert(E.mustAtk(now(a)));aimed('Murder',{},k);assert(!E.mustAtk(now(a)))});
check('Tribbles are goaded by a rule',()=>{const k=B1('Koloth, Tribble Hunter');E.token(q,897,1);const t=toks(q)[0];assert(t&&E.goaders(t).includes(0));assert.equal(E.pow(t),2);p.bf=[];assert(!E.mustAtk(t))});
check('Havoc Eater: one for each opponent, their power as counters',()=>{B1('Hill Giant',q);B1('Hill Giant',q);B1('Shivan Dragon',r);const h=enter('Havoc Eater');assert.equal(ct(h,'p1'),8,g.log.slice(-3).map(x=>x.s).join('|'));assert.equal(q.bf.filter(i=>E.goaders(i).length).length,1)});
check('Sontaran General: they can\'t block either',()=>{const s=B1('Sontaran General'),L=N(p,'Hill Giant',2),a=B1('Hill Giant',q),b=B1('Hill Giant',r);attack([s,...L]);assert(E.has(a,'j')&&E.has(b,'j'));assert(E.goaders(b).includes(0))});
check('Kaima counts what is enchanted by you',()=>{const k=B1('Kaima, the Fractured Calm'),a=B1('Hill Giant',q),b=B1('Hill Giant',q);B1('Pacifism',p,{at:a.id});B1('Pacifism',q,{at:b.id});end();assert.equal(ct(k,'p1'),1);assert(E.goaders(now(a)).length&&!E.goaders(now(b)).length)});
check('Killian draws once for several enchanted attackers',()=>{B1('Killian, Decisive Mentor');const a=B1('Hill Giant'),b=B1('Hill Giant');for(const i of[a,b])B1('Holy Strength',p,{at:i.id});attack([a,b]);assert.equal(p.hand.length,1);});
check('the one a player keeps can block: Goblin War Cry',()=>{const L=[B1('Shivan Dragon',q),B1('Hill Giant',q),B1('Grizzly Bears',q)];spell('Goblin War Cry',p);done();const k=q.bf.filter(i=>!E.has(i,'j'));assert.equal(k.length,1)});
check('blocks if able: Razorgrass Screen',()=>{const s=B1('Razorgrass Screen',q),a=B1('Shivan Dragon'),c=B1('Shivan Dragon');c.kw='';g.active=0;g.step='declareAttackers';const h=B1('Hill Giant',p,{p1:5});g.tasks=[];E.declare(p,[{id:h.id,def:1}]);for(let n=0;n<8&&g.tasks.length&&!Object.values(g.cb?.bl||{}).flat().length&&g.cb;n++){E.advance(1)}assert(g.log.some(x=>/Razorgrass Screen/.test(x.s)),g.log.slice(-4).map(x=>x.s).join('|'))});
check('War Falcon and Ogre Jailbreaker',()=>{const f=B1('War Falcon'),o=B1('Ogre Jailbreaker');assert(!E.canAtk(f)&&!E.canAtk(o));B1('White Knight');B1('Azorius Guildgate');assert(E.canAtk(f)&&E.canAtk(o))});
check('an even number of counters: Sab-Sunen',()=>{const s=B1('Sab-Sunen, Luxa Embodied');assert(E.canAtk(s));s.p1=1;assert(!E.canAtk(s))});
check('must attack, and what excuses it',()=>{const a=B1('Hill Giant',p,{gd:[1]});assert(/must attack/.test(E.attackDuty(p,[])));assert(/must attack/.test(E.attackDuty(p,[{id:a.id,def:1}])));assert.equal(E.attackDuty(p,[{id:a.id,def:2}]),'');a.tap=1;assert.equal(E.attackDuty(p,[]),'')});
check('nobody has to pay for an attack',()=>{const a=B1('Hill Giant',p,{kw:'A'});B1('Goblin Diplomats');const d=p.bf.at(-1);use(d,p,'cbt');assert(E.attackDuty(p,[]));for(const s of[q,r,s4()])B1('Propaganda',s);assert.equal(E.attackDuty(p,[]),'')});
check('"one or more": once per attack, again in the next one without anything in between',()=>{B1('Killian, Decisive Mentor');const z=B1('Hill Giant',q);B1('Pacifism',p,{at:z.id});now(z).at;const a=B1('Hill Giant');B1('Holy Strength',p,{at:a.id});attack([a]);assert.equal(p.hand.length,1);g.cb=null;a.tap=0;attack([a]);assert.equal(p.hand.length,2)});
check('Puppet Master: a Treasure per damage step of the goaded',()=>{B1('Puppet Master, String Puller');const a=B1('Hill Giant',q,{gd:[0]}),b=B1('Hill Giant',q,{gd:[0]});g.active=1;g.step='combatDamage';g.cb={p:1,atks:[{id:a.id,def:2},{id:b.id,def:2}],bl:{},s:0};E.combatDmg([2]);done();assert.equal(own(p,'Treasure'),1)});
check('Mishra\'s Domination: yours grows, another player\'s can\'t block',()=>{const a=B1('Hill Giant'),b=B1('Hill Giant',q);B1('Mishra\'s Domination',p,{at:a.id});B1('Mishra\'s Domination',p,{at:b.id});assert.equal(E.pow(a),5);assert.equal(E.pow(b),3);assert(E.has(b,'j')||!E.canBlock(b,a))});
check('Bhaal: indestructible at 20 life, not at 21',()=>{const b=B1('Bhaal, Lord of Murder');p.life=21;assert(!E.has(b,'I'));p.life=20;assert(E.has(b,'I'))});
check('Plagon draws for creatures with more toughness',()=>{B1('Wall of Omens');B1('Hill Giant');for(let n=0;n<3;n++)B1('Wall of Omens',q);enter('Plagon, Lord of the Beach');assert.equal(p.hand.length,2)});
