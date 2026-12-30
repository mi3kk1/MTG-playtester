// Requests 253 to 259: attacking on arrival, who puts counters, triggers for a while, events for any permanent, riders
// and copies, library and/or graveyard, exchanges. A person: tests/server/learning-253.test.mjs. Run from src after the build.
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
const event=(tr,seat,it={})=>{g.ev=(g.ev||0)+1;E.evp(tr,seat,it);E.sba();flush()};

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const passes=(seat=p)=>(seat.em||[]).length;
const cleanup=()=>{E.cleanup();E.sba()};
check('253: a creature that enters attacking joins against the weakest opponent, not the one attacked by others',()=>{
  const a=put('Hill Giant');g.step='combat';const h=put('Hero of Bladehold');g.cb={p:0,atks:[{id:a.id,def:2}],bl:{},s:0};
  E.evp('k',p,{subj:{id:h.id,c:0},id:h.id,def:2});flush();
  assert.deepEqual(g.cb.atks.map(x=>x.def),[2,2,2]);
});
check('254: who puts the counters decides about "if you would put" (Vorinclex); Primal Vigor counts for everyone',()=>{
  const b=put('Hill Giant',q);put('Vorinclex, Monstrous Raider');let h;
  const f=(P,s)=>{E.apply({tr:'S',op:'P',a:['2','T'],m:0,tg:b.id},P,s,undefined,{})};
  f(p,h=put('Opt'));assert.equal(b.p1,4);b.p1=0;f(q,put('Opt',q));assert.equal(b.p1,1);
  p.bf=[];put('Primal Vigor',r);b.p1=0;f(q,h);assert.equal(b.p1,4);
});
check('255: "whenever … this turn" ends with the turn and counts only its own player\'s spells (Glimpse of Nature)',()=>{
  full(p);spell('Glimpse of Nature',p);flush();assert.equal(passes(),1);
  const n=p.hand.length;
  spell('Hill Giant',p);flush();spell('Hill Giant',q);flush();assert.equal(p.hand.length,n+1);
  spell('Lightning Strike',p);flush();assert.equal(p.hand.length,n+1);
  cleanup();assert.equal(passes(),0);
  spell('Hill Giant',p);flush();assert.equal(p.hand.length,n+1);
});
check('255: two of them both count, and the source may be gone',()=>{
  for(let k=0;k<2;k++)spell('Glimpse of Nature',p);flush();p.gy=[];
  const n=p.hand.length;spell('Hill Giant',p);flush();assert.equal(p.hand.length,n+2);
});
check('255: "when you next cast" happens once (Galvanic Iteration)',()=>{
  spell('Galvanic Iteration',p);flush();q.life=r.life=s4().life=40;
  const sum=()=>q.life+r.life+s4().life;
  spell('Hill Giant',p);flush();assert.equal(passes(),1); // a creature spell doesn't use it up
  spell('Lightning Strike',p);flush();assert.equal(sum(),114);assert.equal(passes(),0);
  spell('Lightning Strike',p);flush();assert.equal(sum(),111);
});
check('255: "until your next turn" survives the opponents\' turns (Don\'t Move)',()=>{
  const a=put('Hill Giant',q),b=put('Hill Giant',q),c=put('Hill Giant',r);a.tap=1;
  spell("Don't Move",p);flush();assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');
  cleanup();assert.equal(passes(),1);
  g.active=1;E.declare(q,[{id:b.id,def:2}]);flush();E.sba();assert.equal(zone(b),'gy'); // attacking taps it
  g.cb=null;start(p);assert.equal(passes(),0);
  E.apply({tr:'S',op:'t',a:['c'],m:0,tg:c.id},p,put('Opt'),undefined,{});flush();assert.equal(zone(c),'bf');
});
check('256: becomes tapped: whose, which, attack or effect',()=>{
  put("Gideon's Avenger");const av=p.bf[0],a=put('Hill Giant',q),b=put('Hill Giant');
  const tap=i=>{E.apply({tr:'S',op:'t',a:['c'],m:0,tg:i.id},p,put('Opt',p,'gy'),undefined,{});flush()};
  tap(a);assert.equal(av.p1,1);tap(a);assert.equal(av.p1,1); // already tapped
  tap(b);assert.equal(av.p1,1);
  a.tap=0;g.active=1;E.declare(q,[{id:a.id,def:2}]);flush();assert.equal(av.p1,2);
});
check('256: Verity Circle looks away while attackers are declared',()=>{
  put('Verity Circle');const a=put('Hill Giant',q),b=put('Hill Giant',q),n=p.hand.length;
  g.active=1;E.declare(q,[{id:a.id,def:2}]);flush();assert.equal(p.hand.length,n);
  E.apply({tr:'S',op:'t',a:['c'],m:0,tg:b.id},p,put('Opt',p,'gy'),undefined,{});flush();assert.equal(p.hand.length,n+1);
});
check('256: "one or more" is one event (Deeproot Pilgrimage)',()=>{
  put('Deeproot Pilgrimage');const L=[put('Merfolk of the Pearl Trident'),put('Merfolk of the Pearl Trident')];
  attack(L);assert.equal(toks().length,1);
});
check('256: any creature that is dealt damage (Death Pits of Rath, Repercussion), planeswalkers don\'t count',()=>{
  put('Repercussion');const a=put('Shivan Dragon',q),l=q.life;
  E.apply({tr:'S',op:'K',a:['c','#2','1'],m:0,tg:a.id},p,put('Opt',p,'gy'),undefined,{});flush();
  assert.equal(q.life,l-2);
  p.bf=[];put('Death Pits of Rath');E.apply({tr:'S',op:'K',a:['c','#1','1'],m:0,tg:a.id},p,put('Opt',p,'gy'),undefined,{});flush();E.sba();
  assert.equal(zone(a),'gy');
});
check('256: a blocking creature, once however many it blocks (Heat of Battle)',()=>{
  put('Heat of Battle');const a=put('Hill Giant'),b=put('Hill Giant',q),l=q.life;
  g.step='declareBlockers';g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[b.id]},s:0};E.blocked(q);flush();
  assert.equal(q.life,l-1);
});
check('257: copies of a spell, two at once (Complete the Circuit)',()=>{
  spell('Complete the Circuit',p);flush();
  const sum=()=>q.life+r.life+s4().life,n=sum();
  spell('Lightning Strike',p);flush();assert.equal(sum(),n-9);
});
check('257: a creature spell enters with one more counter (Chocobo Camp), another spell doesn\'t',()=>{
  const i=put('Chocobo Camp');E.queue(p,i,E.card(i).fx.filter(f=>f.op==='emb'),{});flush();assert.equal(passes(),1);
  const b='Birds of Paradise';
  const giant=spell('Hill Giant',p);flush();assert.equal(p.bf.find(x=>E.card(x).n==='Hill Giant').p1||0,0);
  spell(b,p);flush();assert.equal(p.bf.find(x=>E.card(x).n===b).p1,1);
  spell(b,p);flush();assert.equal(p.bf.filter(x=>E.card(x).n===b).map(x=>x.p1||0).join(),'1,0');
});
check('258: library or graveyard; the library is only shuffled if it was searched',()=>{
  put('Hill Giant',p,'gy');const order=p.lib.map(i=>i.id).join();
  stack('Finale of Devastation',p,4);flush();
  assert.equal(own(p,'Hill Giant'),1);assert.equal(p.lib.map(i=>i.id).join(),order);
  put('Shivan Dragon',p,'lib');stack('Finale of Devastation',p,6);flush();assert.equal(own(p,'Shivan Dragon'),1);
  put('Shivan Dragon',p,'lib');stack('Finale of Devastation',p,5);flush();assert.equal(own(p,'Shivan Dragon'),1); // mana value 6
});
check('258: where the library can\'t be searched the graveyard still can (Tower Winder)',()=>{
  put('Aven Mindcensor',q);const s=put('Ashiok, Dream Render',q);put('Command Tower',p,'lib');
  enter('Tower Winder');assert.equal(count(p.hand,'Command Tower'),0);
  put('Command Tower',p,'gy');enter('Tower Winder');assert.equal(count(p.hand,'Command Tower'),1);
});
check('259: an exchange (Switcheroo), for good',()=>{
  const a=put('Memnite'),b=put('Shivan Dragon',q);full(p);spell('Switcheroo',p);flush();
  assert.equal(b.c,0);assert.equal(a.c,1);cleanup();start(q);assert.equal(b.c,0);
});
check('259: nothing happens when one of the two is gone or both have the same controller (CR 701.12)',()=>{
  const a=put('Memnite'),b=put('Shivan Dragon',q);full(p);
  spell('Switcheroo',p);E.move(a,'gy');flush();assert.equal(b.c,1);
  const c=put('Memnite');spell('Switcheroo',p);E.apply({tr:'S',op:'dnt',a:['J','X'],m:0},p,put('Opt',p,'gy'),undefined,{subj:{id:c.id,c:0},xc:1});
  assert.equal(c.c,1);flush();assert.equal(b.c,1);assert.equal(c.c,1);
});
check('259: Gilded Drake: exchange, or sacrifice it, even when the target is gone',()=>{
  const b=put('Shivan Dragon',q);full(p);
  const d=spell('Gilded Drake',p);flush();assert.equal(b.c,0);assert.equal(E.where(d.id).c.c,1);
  p.bf=[];q.bf=[];const e=spell('Gilded Drake',p);flush();assert.equal(zone(e),'gy');
  const x=put('Shivan Dragon',q),f=put('Gilded Drake',p,'hand'),i=E.move(f,'bf',{c:0});E.etb(i);
  assert.equal(g.stack.at(-1).fx[0].tg,x.id);E.move(x,'gy');flush();assert.equal(zone(i),'gy');
});
check('259: a target that gained hexproof in the meantime is not exchanged',()=>{
  const a=put('Memnite'),b=put('Shivan Dragon',q);full(p);spell('Switcheroo',p);b.kw='X';flush();assert.equal(b.c,1);assert.equal(a.c,0);
  b.kw='';p.bf=[];const c=put('Memnite');spell('Switcheroo',p);flush();assert.equal(b.c,0);assert.equal(c.c,1);
});
check('255: Aphelia takes half of the life, rounded up',()=>{
  const a=put('Aphelia, Viper Whisperer');full(p);const f=E.card(a).fx.find(f=>f.op==='emb');E.apply(f,p,a,undefined,{});q.life=22;g.step='combatDamage';g.cb={p:0,atks:[{id:a.id,def:1}],bl:{},s:0};
  E.combatDmg();E.sba();flush();assert.equal(q.life,10);
});
check('255: Ether is exiled when it is tapped for mana, its effect stays',()=>{
  const e=put('Ether');p.pool={};const i=put('Opt',p,'hand');E.cast(p,i,{pay:E.canCast(p,i)});assert.equal(zone(e),'ex');flush();assert.equal(zone(e),'ex');
});
check('Ral, Storm Conduit offers planeswalkers, too',()=>{assert.equal(E.find('Ral, Storm Conduit').fx.find(f=>f.tr==='mg').op,'K')});
check('259: relations: a shared type, mana value, hexproof; no exchange that costs more than it brings',()=>{
  const id=(k,...a)=>{const s=put(k);return E.aim(p,[E.card(s).fx.find(f=>f.op==='swc')],{id:s.id})[0]};
  put('Sol Ring');const d=put('Shivan Dragon',q);
  assert.equal(id('Daring Thief').tgs.includes(d.id),true); // Daring Thief itself is a creature
  p.bf=[];put('Sol Ring');assert.equal(id("Puca's Mischief").tgs.includes(d.id),false); // mana value 6 for 1 or 4
  q.bf=[];p.bf=[];put('Shivan Dragon');put('Memnite',q);assert.deepEqual(id('Vedalken Plotter').tgs,[]);
  const s=put('Phyrexian Infiltrator');assert.ok(!(E.aim(p,[E.card(s).fx.find(f=>f.op==='swc')],{id:s.id})[0].tg>0)); // a Memnite for it
});
check('Harsh Justice: the damage goes back to the attacker\'s controller',()=>{
  const a=put('Hill Giant',q);g.active=1;g.step='declareAttackers';g.cb={p:1,atks:[{id:a.id,def:0}],bl:{},s:0};
  full(p);spell('Harsh Justice',p);flush();assert.equal(passes(),1);const l=q.life;
  E.combatDmg();E.sba();flush();assert.equal(q.life,l-3);assert.equal(p.life,37);
});
console.log(tests+' tests ok');
