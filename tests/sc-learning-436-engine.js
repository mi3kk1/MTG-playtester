// Requests 436 to 441: amounts and modes that depend on how a spell was cast, kickers, alternative costs, sneak.
// A person: tests/server/learning-436.test.mjs. Run from src after the build.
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
// 436
check('if~: one amount or the other, decided on resolution',()=>{const a=put('Shivan Dragon',q);aimed('Electrostatic Bolt',{},a);assert.equal(now(a).dmg,2);const b=put('Darksteel Myr',q,'bf',{p1:5});aimed('Electrostatic Bolt',{},b);assert.equal(now(b).dmg,4)});
check('Chandra\'s Triumph needs a planeswalker',()=>{const a=put('Shivan Dragon',q);aimed("Chandra's Triumph",{},a);assert.equal(now(a).dmg,3);put('Chandra, Torch of Defiance');a.dmg=0;aimed("Chandra's Triumph",{},a);assert.equal(zone(a),'gy')});
check('Lofty Denial: 1, or 4 with a flier',()=>{const x=stack('Divination',q);q.pool={C:2};const c=put('Lofty Denial',p,'hand');put('Shivan Dragon',q);assert(E.num("if~ctl!Creature.fly!1~4~1",p,c)===1);put('Shivan Dragon',p);assert(E.num("if~ctl!Creature.fly!1~4~1",p,c)===4)});
check('Conquest and Support Mission count first',()=>{const c=put('Conquest Mission',p,'bf',{qc:4});enter('Ornithopter');assert.equal(own(p,'Borg'),1);enter('Ornithopter');assert.equal(own(p,'Borg'),3);p.bf=[];const s=put('Support Mission',p,'bf',{qc:4});const b=enter('Hill Giant');assert.equal(now(b).p1,2)});
check('Tallyman of Nurgle: deaths this turn',()=>{put('Tallyman of Nurgle');end();assert.equal(p.hand.length,0);const b=put('Grizzly Bears',q);bolt2(b);end();assert.equal(p.hand.length,1);assert.equal(p.life,39)});
check('Teachings of the Archaics: 0, 2 or 3 cards',()=>{for(const [n,k] of [[0,0],[2,2],[4,3]]){p.hand=[];q.hand=[];cards(q,...Array(n).fill('Forest'));spell('Teachings of the Archaics',p);done();assert.equal(p.hand.length,k,n+' cards')}});
check('Golden Demise with and without the blessing',()=>{const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);spell('Golden Demise',p);done();assert.equal(zone(a),'gy');assert.equal(zone(b),'gy');N(p,'Forest',10);const c=put('Grizzly Bears'),d=put('Grizzly Bears',q);spell('Golden Demise',p);done();assert.equal(zone(c),'bf');assert.equal(zone(d),'gy')});
check('Inscription of Abundance: that player\'s greatest power',()=>{put('Shivan Dragon',q);put('Grizzly Bears');assert.equal(E.num('each:gpw.Creature',q),5);assert.equal(E.num('each:gpw.Creature',p),2)});
check('Urza\'s Rage kicked can\'t be prevented',()=>{aimed("Urza's Rage",{kick:1},q);assert.equal(q.life,30);aimed("Urza's Rage",{},q);assert.equal(q.life,27)});
check('Arrow Storm and Lightning Surge: the other amount, not prevented',()=>{aimed('Arrow Storm',{},q);assert.equal(q.life,36);gyN(p,...Array(7).fill('Forest'));aimed('Lightning Surge',{},q);assert.equal(q.life,30);p.gy=[];aimed('Lightning Surge',{},q);assert.equal(q.life,26)});
check('Prohibit: mana value 2, kicked 4',()=>{const fx=E.card(put('Prohibit')).fx;const F=o=>fx.filter(f=>f.op==='C'&&E.cond(f.cnd,p,null,{kick:o})).map(f=>f.a[2]);assert.deepEqual(F(0),['lt3']);assert.deepEqual(F(1),['lt5'])});
// 437
check('Flame of Anor: two modes with a Wizard',()=>{const n=()=>{const i=stack('Flame of Anor',p);const k=i.fx.filter(f=>f.op!=='mx').length;done();return k};put('Shivan Dragon',q);put('Darksteel Myr',q);p.hand=[];const a=n();put('Prodigal Sorcerer');put('Shivan Dragon',q);assert(a===1,'one: '+a);assert.equal(n(),2)});
check('Inscription of Ruin: all modes only when kicked',()=>{gyN(p,'Grizzly Bears');cards(q,'Forest','Forest','Forest');put('Grizzly Bears',q);aimed('Inscription of Ruin',{kick:1});assert.equal(q.hand.length,1);assert.equal(own(p,'Grizzly Bears'),1);assert.equal(own(q,'Grizzly Bears'),0)});
// 440
check('two kickers: each part only for its own',()=>{for(const [k,a,b] of [[1,2,0],[2,1,0],[3,3,0]]){p.bf=[];const x=aimed('Anavolver',{kick:k});assert.equal(now(x).p1||0,k===1?2:k===2?1:3,'kick '+k);assert.equal(E.has(now(x),'F'),!!(k&1))}});
check('the computer pays both kickers when it can',()=>{const a=played('Anavolver',{U:3,B:3,G:3,C:6});assert.equal(now(a).p1,3);const b=played('Anavolver',{G:1,C:3});assert.equal(now(b).p1||0,0)});
check('Sunscape Battlemage: destroy and draw',()=>{const d=put('Shivan Dragon',q);aimed('Sunscape Battlemage',{kick:3});assert.equal(zone(d),'gy');assert.equal(p.hand.length,2);aimed('Sunscape Battlemage',{kick:1});assert.equal(p.hand.length,2)});
check('Archangel of Wrath: twice kicked',()=>{aimed('Archangel of Wrath',{kick:3});assert.equal(q.life+r.life+s4().life,116)});
check('kicked spells trigger, other additional costs do not',()=>{const h=put('Hallar, the Firefletcher');aimed('Saproling Infestation',{kick:0});aimed('Lightning Bolt',{},q);assert.equal(now(h).p1||0,0);aimed('Urza\'s Rage',{kick:1},q);assert.equal(now(h).p1,1);assert.equal(r.life,39)});
check('bargain is no kicker',()=>{const h=put('Hallar, the Firefletcher');put('Ornithopter');aimed('Torch the Tower',{kick:1},q);assert.equal(now(h).p1||0,0)});
check('Rumbling Aftershocks counts the kicks',()=>{put('Rumbling Aftershocks');const l=q.life+r.life+s4().life;aimed('Everflowing Chalice',{kick:3});assert.equal(l-(q.life+r.life+s4().life),3)});
check('a copy of a kicked creature is not kicked',()=>{const b=aimed('Skizzik',{kick:1});end();assert.equal(zone(b),'bf');const c=aimed('Skizzik',{});end();assert.equal(zone(c),'gy')});
check('Waterspout Elemental: skips the next turn',()=>{const a=put('Hill Giant',q);const w=aimed('Waterspout Elemental',{kick:1});assert.equal(zone(a),'hand');assert.equal(zone(w),'bf')});
check('Elemental Appeal: the token gets +7/+0',()=>{aimed('Elemental Appeal',{kick:1});assert.equal(E.pow(toks()[0]),14);p.bf=[];aimed('Elemental Appeal',{});assert.equal(E.pow(toks()[0]),7)});
check('Scorching Lava exiles only when kicked',()=>{const a=put('Grizzly Bears',q),b=put('Grizzly Bears',q);aimed('Scorching Lava',{kick:1},a);assert.equal(zone(a),'ex');aimed('Scorching Lava',{},b);assert.equal(zone(b),'gy')});
check('a mode with two effects counts once',()=>{p.hand=[];cards(p,'Forest');const c=aimed('Captain James T. Kirk');const n=E.card(c).fx.filter(f=>f.tr==='e'&&f.m===1).length;assert.equal(n,3)});
check('cast from hand or from elsewhere',()=>{aimed('See the Truth');assert.equal(p.hand.length,1);p.hand=[];const i=put('See the Truth',p,'gy');E.cast(p,i,{pay:{},x:0});done();assert.equal(p.hand.length,3);aimed('Otterball Antics');assert.equal(toks()[0].p1||0,0)});
check('Welcome to the Fold: too much toughness on resolution',()=>{const a=put('Hill Giant',q),b=put('Grizzly Bears',q);aimed('Welcome to the Fold',{},a);assert.equal(now(a).c,1);aimed('Welcome to the Fold',{},b);assert.equal(now(b).c,0)});
// 438
check('adamant: three mana of one color',()=>{const a=played('Ardenvale Paladin',{W:3,C:1});assert.equal(now(a).p1,1);const b=played('Ardenvale Paladin',{W:1,C:3});assert.equal(now(b).p1||0,0);const c=played('Henge Walker',{G:3});assert.equal(now(c).p1,1);const d=played('Henge Walker',{G:2,C:1});assert.equal(now(d).p1||0,0);const e=played('Henge Walker',{C:3});assert.equal(now(e).p1||0,0)});
check('mana spent on a spell: Expressive, Tellah, Shantotto',()=>{put('Shantotto, Tactician Magician');played('Divination',{U:1,C:2});assert.equal(p.hand.length,2);p.hand=[];played("Jace's Ingenuity",{U:2,C:3});assert.equal(p.hand.length,4)});
check('a free spell counts zero mana',()=>{put('Shantotto, Tactician Magician');const i=put("Jace's Ingenuity",p,'hand');E.cast(p,i,{pay:{pl:null},x:0});done();assert.equal(p.hand.length,3)});
check('Raggadragga from seven mana',()=>{const a=put('Raggadragga, Goreguts Boss'),b=put('Llanowar Elves');assert.equal(E.pow(b),3)});
check('Nix and Ertai\'s Trickery only counter what fits',()=>{const fx=E.card(put('Nix')).fx;assert.equal(fx[0].a[2],'ifUnpaid');const i=put('Divination',q,'hand');E.cast(q,i,{pay:{},x:0});const it=g.stack.at(-1);assert.equal(!!it.c.npd,true);const t=put('Nix',p,'hand');E.cast(p,t,{pay:{},x:0,ctr:it.id});done();assert.equal(zone(i),'gy');assert.equal(q.hand.length,0)});
check('Nix leaves a paid spell alone',()=>{const i=from('Divination',{U:1,C:2},{},q);const n=put('Nix',p,'hand');p.pool={U:1};E.cast(p,n,{pay:{},x:0,ctr:g.stack.find(x=>x.c?.k==='Divination').id});done();assert.equal(q.hand.length,2)});
check('Liberator: more mana than its power',()=>{const l=put("Liberator, Urza's Battlethopter");played('Divination',{U:1,C:2});assert.equal(now(l).p1,1);played('Ornithopter',{});assert.equal(now(l).p1,1)});
check('Ancient Cellarspawn, Tokka & Rahzar: less mana than its value',()=>{put('Tokka & Rahzar, Terrible Twos');const i=put('Divination',q,'hand');E.cast(q,i,{pay:{},x:0});done();assert.equal(q.life,37);played('Divination',{U:1,C:2},{},q);assert.equal(q.life,37)});
check('Mana Sculpt: mana at the next main phase',()=>{const f=E.card(put('Mana Sculpt')).fx;assert(f.some(x=>x.op==='dly'&&x.a[3]==='Tpaid'))});
// 439
check('prowl after damage by such a creature',()=>{const i=put('Notorious Throng',p,'hand');p.pool={U:1,C:5};const a=E.canCast(p,i);hitBy(put('Prodigal Sorcerer'));p.pool={U:1,C:5};assert(!E.canCast(p,i)?.surge);hitBy(put('Nightveil Specter'),put('Thieves\' Guild Enforcer'));const b=E.canCast(p,i);assert.equal(!!b?.surge,true)});
check('Latchkey Faerie draws only for prowl',()=>{hitBy(put('Thieves\' Guild Enforcer'));p.hand=[];played('Latchkey Faerie',{U:1,C:2});assert.equal(p.hand.length,1)});
check('freerunning: an Assassin or a commander',()=>{const i=put('Restart Sequence',p,'hand');gyN(p,'Hill Giant');p.pool={B:1,C:1};assert(!E.canCast(p,i));const c=put('Grizzly Bears',p,'bf',{cmd:1});hitBy(c);assert(E.canCast(p,i))});
check('Monastery Raid: X for the freerunning cost',()=>{const c=put('Grizzly Bears',p,'bf',{cmd:1});hitBy(c);const i=played('Monastery Raid',{R:1,C:4});assert.equal(p.hand.length,4);p.hand=[];g.hits=null;played('Monastery Raid',{R:1,C:2});assert.equal(p.hand.length,2)});
check('web-slinging returns a tapped creature',()=>{const t=put('Ornithopter',p,'bf',{tap:1});const s=played('Scarlet Spider, Ben Reilly',{R:1,G:1});assert.equal(zone(t),'hand');assert.equal(zone(s),'bf');const u=put('Hill Giant',p,'bf',{tap:1});const w=played('Scarlet Spider, Ben Reilly',{R:1,G:1});assert.equal(now(w).p1,4)});
check('no web-slinging without a tapped creature',()=>{put('Ornithopter');const i=put('Scarlet Spider, Ben Reilly',p,'hand');p.pool={R:1,G:1};assert(!E.canCast(p,i))});
check('spectacle: known later as its alternative cost',()=>{cards(q,'Forest','Forest');aimed('Rafter Demon',{surge:1});assert.equal(q.hand.length,1);aimed('Rafter Demon',{});assert.equal(q.hand.length,1);cards(p,'Forest','Forest');aimed('Rix Maadi Reveler',{surge:1});assert.equal(p.hand.length,3);aimed('Rix Maadi Reveler',{});assert.equal(p.hand.length,3)});
check('madness paid: From Under the Floorboards, Avacyn\'s Judgment, Welcome to the Fold',()=>{const go=(k,pool)=>{p.hand=[];const i=put(k,p,'hand');p.pool=pool;aimed('Mind Rot',{},p,q);return i};go('From Under the Floorboards',{B:2,C:5});assert.equal(own(p,'Zombie'),5);assert.equal(p.life,45);aimed('From Under the Floorboards');assert.equal(own(p,'Zombie'),8);assert.equal(p.life,48);const a=q.life+r.life+s4().life;go("Avacyn's Judgment",{R:1,C:6});assert.equal(q.life+r.life+s4().life,a-6);aimed("Avacyn's Judgment");assert.equal(q.life+r.life+s4().life,a-8);const d=put('Shivan Dragon',q);go('Welcome to the Fold',{U:2,C:5});assert.equal(now(d).c,0)});
// 441
check('sneak: the computer swaps an unblocked attacker',()=>{g.active=0;g.step='declareBlockers';const a=put('Ornithopter'),h=put('Oroku Saki, Shredder Rising',p,'hand');g.cb={p:0,atks:[{id:a.id,def:1}],bl:{},s:0,blk:1};p.pool={B:1,C:1};E.aiSneak(p);done();assert.equal(zone(a),'hand');assert.equal(zone(h),'bf');assert.equal(now(h).tap,1);assert(g.cb.atks.some(x=>x.id===h.id&&x.def===1));assert(!g.cb.atks.some(x=>x.id===a.id))});
check('sneak needs an unblocked attacker and the right moment',()=>{g.active=0;g.step='declareBlockers';const a=put('Ornithopter'),b=put('Hill Giant',q),h=put('Oroku Saki, Shredder Rising',p,'hand');g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[b.id]},s:0,blk:1};p.pool={B:1,C:1};E.aiSneak(p);assert.equal(zone(h),'hand');g.cb.bl={};g.step='declareAttackers';E.aiSneak(p);assert.equal(zone(h),'hand')});
