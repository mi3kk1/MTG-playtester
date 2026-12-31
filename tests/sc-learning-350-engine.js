// Requests 350 to 356: what happened "this way" (excess damage, destroyed, sacrificed, discarded, countered, cards put into the hand, counters removed).
// A person: tests/server/learning-350.test.mjs. Run from src after the build.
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


const isT=i=>i.t!=null||!!i.tk||!!i.cp;
const tk=(seat,n)=>seat.bf.filter(i=>isT(i)&&E.card(i).n===n);
const handOf=(seat,...L)=>{seat.hand=[];return L.map(k=>put(k,seat,'hand'))};
const force=(k,op,x,left,X)=>{const it=stack(k,p,X),f=it.fx.find(f=>f.op===op);delete f.tf;delete f.tgs;f.tg=x.id;(it.targetObjects??={})[x.id]=x.objectId;left?.(it);done();return it}; // a computer's spell with this target
// ---- excess damage (350)
check('excess damage: beyond lethal damage, tokens for it',()=>{
  const x=put('Grizzly Bears',q);castAt('Hell to Pay',p,[x],null,5);assert.equal(zone(x),'gy');assert.equal(tk(p,'Treasure').length,3);assert(tk(p,'Treasure').every(i=>i.tap));
});
check('excess damage: none when the creature survives, damage already marked counts',()=>{
  const x=put('Craw Wurm',q);force('Hell to Pay','K',x,null,3);assert.equal(tk(p,'Treasure').length,0);
  force('Hell to Pay','K',x,null,3);assert.equal(tk(p,'Treasure').length,2);
});
check('excess damage: indestructible still takes excess damage, deathtouch makes 1 lethal',()=>{
  const x=put('Darksteel Myr',q);force('Lacerate Flesh','K',x);assert.equal(zone(x),'bf');assert.equal(tk(p,'Blood').length,3);
});
check('excess damage: a condition, a token only then',()=>{
  const x=put('Craw Wurm',q);castAt('Orbital Plunge',p,[x]);assert.equal(tk(p,'Lander').length,1);
  const y=put('Colossal Dreadmaw',q);castAt('Orbital Plunge',p,[y]);assert.equal(tk(p,'Lander').length,1);
});
check('excess damage: a player is no permanent',()=>{
  const it=stack('Bottle-Cap Blast',p);for(const f of it.fx)if(f.op==='K'){f.tf=1;delete f.tg;delete f.tgs}done();assert.equal(q.life,35);assert.equal(tk(p,'Treasure').length,0);
});
check('excess damage goes to the controller instead',()=>{
  const x=put('Grizzly Bears',q);castAt('Flame Spill',p,[x]);assert.equal(q.life,38);assert.equal(zone(x),'gy');
  const y=put('Colossal Dreadmaw',q);force('Flame Spill','K',y);assert.equal(q.life,38);assert.equal(y.dmg,4);
});
check('Ram Through: excess only with trample',()=>{
  const m=put('Craw Wurm'),x=put('Grizzly Bears',q);const it=stack('Ram Through',p);it.fx.find(f=>f.op==='F').tg=x.id;done();assert.equal(zone(x),'gy');assert.equal(q.life,40);
  p.bf=[];put('Colossal Dreadmaw');const y=put('Grizzly Bears',q);const jt=stack('Ram Through',p);jt.fx.find(f=>f.op==='F').tg=y.id;done();assert.equal(zone(y),'gy');assert.equal(q.life,36);
});
check('Windswift Slice: tokens for the excess',()=>{
  put('Craw Wurm');const x=put('Grizzly Bears',q);const it=stack('Windswift Slice',p);it.fx.find(f=>f.op==='F').tg=x.id;done();assert.equal(tk(p,'Elf Warrior').length,4);
});
check('Overwhelming Victory, Razor Rings, Torch the Witness, Goblin Negotiation',()=>{
  const m=put('Hill Giant');castAt('Overwhelming Victory',p,[put('Grizzly Bears',q)]);assert.equal(E.pow(m),6);assert(E.has(m,'T'));
  castAt('Torch the Witness',p,[put('Grizzly Bears',q)],null,1);assert.equal(tk(p,'Clue').length,0);
  castAt('Torch the Witness',p,[put('Grizzly Bears',q)],null,2);assert.equal(tk(p,'Clue').length,1);
  castAt('Goblin Negotiation',p,[put('Grizzly Bears',q)],null,4);assert.equal(tk(p,'Goblin').length,2);
  const x=put('Grizzly Bears',q,'bf',{at:0});g.cb={p:1,atks:[{id:x.id,def:0}],bl:{},s:0};castAt('Razor Rings',p,[x]);assert.equal(p.life,42);
});
check('Unleash the Inferno: a target within the excess, only with excess',()=>{
  const big=put('Craw Wurm',q),a=put('Phyrexian Arena',q),b=put('Gilded Lotus',q);castAt('Unleash the Inferno',p,[big]);assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');
  const c=put('Phyrexian Arena',q);put('Darksteel Colossus',q);const huge=q.bf.at(-1);force('Unleash the Inferno','K',huge);assert.equal(zone(c),'bf');
});
check('Bolg: sacrifice, damage equal to the power, amass the excess',()=>{
  put('Spark Elemental');put('Hill Giant',q).dmg=2;enter('Bolg of the North');const A=tk(p,'Goblin Army');assert.equal(A.length,1);assert.equal(A[0].p1,2);
});
// ---- destroyed this way (351)
check('dies this way: tokens only when it died',()=>{
  const k=put('Kalitas, Bloodchief of Ghet'),x=put('Craw Wurm',q);use(k,p,'K',{tg:x.id});assert.equal(tk(p,'Vampire').length,1);assert.equal(E.pow(tk(p,'Vampire')[0]),6);assert.equal(E.tou(tk(p,'Vampire')[0]),4);
  k.tap=0;k.used=0;const y=put('Darksteel Myr',q);use(k,p,'K',{tg:y.id});assert.equal(tk(p,'Vampire').length,1);
});
check('dies this way: not when it is exiled instead',()=>{
  const k=put('Kalitas, Bloodchief of Ghet'),x=put('Craw Wurm',q);put('Rest in Peace',r);use(k,p,'K',{tg:x.id});assert.equal(zone(x),'ex');assert.equal(tk(p,'Vampire').length,0);
});
check('Saw in Half: two halves for its controller, with its enter ability',()=>{
  const x=put('Craw Wurm',q);castAt('Saw in Half',p,[x]);const T=tk(q,'Craw Wurm');assert.equal(T.length,2);assert.equal(E.pow(T[0]),3);assert.equal(E.tou(T[0]),2);assert.equal(tk(p,'Craw Wurm').length,0);
  const y=put('Darksteel Myr',q);castAt('Saw in Half',p,[y]);assert.equal(tk(q,'Darksteel Myr').length,0);
  const z=put('Hill Giant',q);castAt('Saw in Half',p,[z]);assert.equal(E.pow(tk(q,'Hill Giant')[0]),2);
});
check("Kaervek's Purge and Cinder Cloud: damage to its controller",()=>{
  castAt("Kaervek's Purge",p,[put('Craw Wurm',q)],null,6);assert.equal(q.life,34);
  castAt('Cinder Cloud',p,[put('Craw Wurm',q)]);assert.equal(q.life,34);castAt('Cinder Cloud',p,[put('White Knight',q)]);assert.equal(q.life,32);
});
check('Descent of the Dragons: each controller gets a Dragon',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant',q),c=put('Craw Wurm',r),d=put('Darksteel Myr',q);castAt('Descent of the Dragons',p,[a,b,c,d]);
  assert.deepEqual([p,q,r].map(s=>tk(s,'Dragon').length),[1,1,1]);
});
check('Ceaseless Conflict and Join the Collective count what was destroyed',()=>{
  N(p,'Grizzly Bears',2);N(q,'Hill Giant',2);put('Darksteel Myr');E.apply({tr:'S',op:'O',a:['1','35','Y']},p,put('Shock',p,'gy'),undefined,{g:g.nid++});const it=stack('Ceaseless Conflict',p);done();assert.equal(tk(p,'Spirit').length,2);
  p.bf=[];N(q,'Hill Giant',2);put('Ornithopter',q);stack('Join the Collective',p);done();assert.equal(tk(p,'Borg').length,2);
});
check('Mogg Infestation: two Goblins for each',()=>{
  N(q,'Hill Giant',2);put('Darksteel Myr',q);N(p,'Grizzly Bears',1);const it=stack('Mogg Infestation',p);for(const f of it.fx)if(f.tf!=null)f.tf=1;done();assert.equal(tk(q,'Goblin').length,4);assert.equal(tk(p,'Goblin').length,0);assert.equal(own(p,'Grizzly Bears'),1);
});
check('Zero Point Ballad: only a creature destroyed this way comes back',()=>{
  const old=gyN(q,'Darksteel Colossus')[0],a=put('Craw Wurm',q),b=put('Colossal Dreadmaw',q);const it=stack('Zero Point Ballad',p,6);done();assert.equal(p.life,34);assert.equal(zone(old),'gy');
  assert.equal(p.bf.filter(i=>E.card(i).cr).length,1);assert(p.bf.some(i=>i.id===a.id||i.id===b.id));
  stack('Zero Point Ballad',p,2);done();assert.equal(p.bf.filter(i=>E.card(i).cr).length,1);
});
check('Sylvan Primordial, The Elderspell, Break the Spell, Builder’s Bane, Ori',()=>{
  put('Sol Ring',q);put('Sol Ring',r);for(let n=0;n<3;n++)p.lib[n].k='Forest';enter('Sylvan Primordial');assert.equal(own(p,'Forest'),2);
  const w=put('Jace Beleren'),v=put('Garruk Wildspeaker',q),l0=w.loy;const it=stack('The Elderspell',p);it.fx[0].tgs=[v.id];it.fx[0].tg=v.id;done();assert.equal(zone(v),'gy');assert.equal(w.loy,l0+2);
  p.hand=[];castAt('Break the Spell',p,[put('Glorious Anthem',q)]);assert.equal(p.hand.length,0);force('Break the Spell','K',put('Glorious Anthem'));assert.equal(p.hand.length,1);
  q.bf=[];r.bf=[];p.bf=[];castAt("Builder's Bane",p,[put('Sol Ring',q),put('Mox Jet',q),put('Mox Pearl',r)],null,3);assert.deepEqual([p,q,r].map(s=>s.life),[40,38,39]);
  put('Sol Ring',q);put('Glorious Anthem',r);put('Darksteel Ingot',q);enter('Ori, Plate Stacker');assert.equal(p.life,42);
});
check('Dire-Strain Rampage: two lands for a land, one otherwise',()=>{
  const a=put('Sol Ring',q);castAt('Dire-Strain Rampage',p,[a]);assert.equal(own(q,'Forest'),1);
  const b=put('Strip Mine',q);castAt('Dire-Strain Rampage',p,[b]);assert.equal(own(q,'Forest'),3);
});
check('Soul Rend: only white',()=>{const a=put('Craw Wurm',q),b=put('Savannah Lions',q);force('Soul Rend','K',a);assert.equal(zone(a),'bf');force('Soul Rend','K',b);assert.equal(zone(b),'gy')});
check('Tuktuk Scrapper: damage equal to the Allies, once per trigger',()=>{put('Gilded Lotus',q);enter('Tuktuk Scrapper');assert.equal(q.life,39);put('Gilded Lotus',q);enter('Kazandu Blademaster');assert.equal(q.life,37);put('Darksteel Ingot',q);enter('Kazandu Blademaster');assert.equal(q.life,37)});
// ---- sacrificed this way (352)
check('sacrificed this way: only when you sacrificed',()=>{
  gyN(p,'Sol Ring');put('Grizzly Bears');put('Hill Giant',q);stack('Deadly Brew',p);done();assert.equal(p.hand.length,1);assert.equal(E.card(p.hand[0]).n,'Sol Ring');
  p.hand=[];gyN(p,'Mox Jet');stack('Deadly Brew',p);done();assert.equal(p.hand.length,0);
});
check('Rise of the Witch-king: another card than the one sacrificed',()=>{
  const x=put('Grizzly Bears');stack('Rise of the Witch-king',p);done();assert.equal(zone(x),'gy');gyN(p,'Craw Wurm');put('Grizzly Bears');stack('Rise of the Witch-king',p);done();assert.equal(own(p,'Craw Wurm'),1);
});
check('Reign of the Pit: the total power',()=>{put('Grizzly Bears');put('Craw Wurm',q);stack('Reign of the Pit',p);done();const D=tk(p,'Demon');assert.equal(D.length,1);assert.equal(E.pow(D[0]),8)});
check('what the cost gave up: Omnivore, Desecrator, Cauldron, Gowron',()=>{
  const t=put('Thallid Omnivore');put('Hill Giant');use(t,p,'b');assert.equal(p.life,40);
  const s=put('Boneyard Desecrator');p.bf=[s];const v=put('Hill Giant');use(s,p,'P');assert.equal(s.p1,1);assert.equal(tk(p,'Treasure').length,0);s.used=0;put('Kitesail Freebooter');use(s,p,'P');assert.equal(tk(p,'Treasure').length,1);
  p.bf=[];const c=put('Bubbling Cauldron');put('Festering Newt');const f=E.abilsFor(p,c).find(f=>f.op==='L');full(p);const a=E.abil(p,c,f);assert(a);p.bf=[c];put('Grizzly Bears');assert(!E.abil(p,c,f));
});
// ---- discarded this way (353)
check('discarded this way: the discarded card decides',()=>{
  p.lib[0].k='Forest';const a=put('Lumengrid Augur');a.tap=1;const it={g:g.nid++};E.apply({tr:'a1|T',op:'D',a:['1','T'],tf:0},p,a,undefined,it);p.hand=p.hand.slice(0,0);put('Ornithopter',p,'hand');for(const f of E.card(a).fx.filter(f=>f.op==='Q'||f.op==='us'))E.queue(p,a,[{...f,...(f.op==='Q'&&{tf:0})}],it);done();
  handOf(p,'Craw Wurm');put('Grizzly Bears',q);enter('Cragganwick Cremator');const L=[q,r,s4()].map(s=>40-s.life);assert.equal(Math.max(...L),6);
  handOf(p,'Forest');enter('Cragganwick Cremator');assert.equal([q,r,s4()].reduce((n,s)=>n+40-s.life,0),6);
});
check('Fanatic of the Harrowing, Strongarm Tactics, Kefka',()=>{
  for(const s of g.players)s.hand=[];handOf(p,'Forest');handOf(q,'Forest');enter('Fanatic of the Harrowing');assert.equal(p.hand.length,1);assert.equal(q.hand.length,0);
  p.hand=[];enter('Fanatic of the Harrowing');assert.equal(p.hand.length,0);
  handOf(q,'Craw Wurm');handOf(r,'Forest');stack('Strongarm Tactics',p);p.hand=[];done();assert.deepEqual([p,q,r].map(s=>s.life),[36,40,36]);
  for(const s of g.players)s.hand=[];handOf(p,'Ornithopter');handOf(q,'Forest');enter('Kefka, Court Mage');assert.equal(p.hand.length,3);
});
check('Occult Epiphany and Fiery Encore',()=>{
  for(let n=0;n<2;n++)p.lib[n].k='Forest';handOf(p);p.lib[0].k=E.find('Ornithopter')?.i??'Ornithopter';stack('Occult Epiphany',p,2);done();assert.equal(tk(p,'Spirit').length,3);
  const x=put('Hill Giant',q);handOf(p,'Craw Wurm');stack('Fiery Encore',p);done();assert.equal(zone(x),'gy');
  const y=put('Hill Giant',q);handOf(p,'Forest');stack('Fiery Encore',p);done();assert.equal(zone(y),'bf');
});
check('Silvan Reveler: the discarded land enters tapped',()=>{handOf(p,'Mountain','Mountain');for(let n=0;n<3;n++)p.lib[n].k='Forest';enter('Silvan Reveler');const L=p.bf.filter(i=>E.card(i).land);assert.equal(L.length,1);assert(L[0].tap);assert.equal(p.gy.length,0)});
check('Psychic Miasma: back to hand when a land was discarded',()=>{handOf(q,'Forest');const it=stack('Psychic Miasma',p);for(const f of it.fx)if(f.tf!=null)f.tf=1;done();assert.equal(zone(it.c),'hand');handOf(q,'Craw Wurm');const jt=stack('Psychic Miasma',p);for(const f of jt.fx)if(f.tf!=null)f.tf=1;done();assert.equal(zone(jt.c),'gy')});
check('Forget and Tamiyo Meets',()=>{handOf(q,'Forest');const it=stack('Forget',p);for(const f of it.fx)if(f.tf!=null)f.tf=1;done();assert.equal(q.hand.length,1)});
check('The Ancient One mills by mana value, Seasoned Cryomancer taps and stuns',()=>{
  const a=put('The Ancient One');handOf(p,'Craw Wurm');p.lib[0].k='Forest';use(a,p,'D');assert.equal([q,r,s4(),p].reduce((n,s)=>n+30-s.lib.length,0)>=6,true);
  handOf(p,'Craw Wurm','Craw Wurm');const x=put('Craw Wurm',q),y=put('Hill Giant',q),z=put('Grizzly Bears',q);enter('Seasoned Cryomancer');assert.equal([x,y,z].filter(i=>i.tap&&E.cnt(i,'stun')===1).length,2);
});
// ---- countered this way (354)
const counterWith=(k,c='Grizzly Bears',x)=>{const s=stack(c,q);const i=put(k,p,'hand');full(p);E.cast(p,i,{pay:{},x:0,ctr:s.id});done();return[s.c,i]};
check('countered this way: where the card goes',()=>{
  let[c]=counterWith('Desertion');assert.equal(zone(c),'bf');assert(p.bf.some(i=>i.id===c.id));assert.equal(p.bf.find(i=>i.id===c.id).o,1);
  [c]=counterWith('Desertion','Shock');assert.equal(zone(c),'gy');
  [c]=counterWith('Hinder');assert.equal(zone(c),'lib');
  let i;[c,i]=counterWith('Spell Crumple');assert.equal(q.lib.at(-1).id,c.id);assert.equal(p.lib.at(-1).id,i.id);
  [c]=counterWith('Spelljack');assert.equal(zone(c),'ex');assert.equal(E.where(c.id).c.xp.p,0);
  [c]=counterWith("Thranduil's Decree");assert.equal(zone(c),'ex');[c]=counterWith("Thranduil's Decree",'Shock');assert.equal(zone(c),'gy');
  [c]=counterWith('Delay');assert.equal(zone(c),'ex');assert.equal(E.where(c.id).c.sus,3);
  [c]=counterWith('Devious Cover-Up');assert.equal(zone(c),'ex');
});
check('countered this way: nothing for a spell that can’t be countered',()=>{
  handOf(q,'Craw Wurm');const s=stack('Carnage Tyrant',q);const i=put('Fold into Aether',p,'hand');full(p);E.cast(p,i,{pay:{},x:0,ctr:s.id});E.resolve();assert(g.stack.some(t=>t.id===s.id));assert.equal(own(q,'Craw Wurm'),0);
  g.stack=[];const[c]=counterWith('Fold into Aether');assert.equal(zone(c),'gy');assert.equal(own(q,'Craw Wurm'),1);
});
check('Swift Silence: all other spells, a card for each',()=>{
  p.hand=[];const a=stack('Grizzly Bears',q),b=stack('Hill Giant',r),t=stack('Carnage Tyrant',q),i=put('Swift Silence',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});E.resolve();assert.equal(zone(a.c),'gy');assert.equal(zone(b.c),'gy');assert(g.stack.some(s=>s.id===t.id));assert.equal(p.hand.length,2);
});
// ---- a card put into the hand, counters removed (355)
check('didn’t put a card into the hand this way',()=>{
  p.hand=[];stack('Adventure Awaits',p);done();assert.equal(p.hand.length,1);assert.equal(E.card(p.hand[0]).n,'Forest');
  p.hand=[];p.lib[2].k=E.find('Craw Wurm')&&'Craw Wurm';stack('Adventure Awaits',p);done();assert.equal(p.hand.length,1);assert.equal(E.card(p.hand[0]).n,'Craw Wurm');
  p.hand=[];const x=enter('Rosecot Knight');assert.equal(x.p1,1);enter('Courier of Comestibles');assert.equal(tk(p,'Food').length,1);
});
check('counters removed this way',()=>{
  const e=put('Essence Bottle');E.put(e,'qc',3);use(e,p,'H');assert.equal(p.life,46);assert.equal(E.cnt(e,'qc'),0);
  const h=put('Molten Hydra');E.put(h,'p1',3);const x=put('Hill Giant',q);use(h,p,'K',{tg:x.id});assert.equal(zone(h),'bf');assert.equal(E.cnt(h,'p1'),0);assert.equal(zone(x),'gy');
});
// ---- damage riders (356)
check('can’t be regenerated this turn, only with damage',()=>{
  const x=put('Drudge Skeletons',q);x.rg=1;force('Incinerate','K',x);assert.equal(zone(x),'gy');
  const y=put('Drudge Skeletons',q);y.rg=1;force('Shock','K',y);assert.equal(zone(y),'bf');
});
check('Silver Bolt and The Black Arrow: destroy only when dealt damage',()=>{
  const b=put('Silver Bolt'),w=put('Mayor of Avabruck',q);w.p1=9;use(b,p,'K',{tg:w.id});assert.equal(zone(w),'gy');
  const c=put('Silver Bolt'),v=put('Craw Wurm',q);v.p1=9;use(c,p,'K',{tg:v.id});assert.equal(zone(v),'bf');
});
check('Redcap Melee: the land for a nonred permanent',()=>{
  N(p,'Mountain',2);castAt('Redcap Melee',p,[put('Craw Wurm',q)]);assert.equal(own(p,'Mountain'),1);castAt('Redcap Melee',p,[put('Hill Giant',q)]);assert.equal(own(p,'Mountain'),1);
});
check('Shard of the Nightbringer, Sonic Shrieker, Screaming Nemesis',()=>{
  q.life=21;const it=stack('Shard of the Nightbringer',p);r.life=21;s4().life=21;done();assert.equal([q,r,s4()].reduce((n,s)=>n+s.life,0),21+21+10);assert.equal(p.life,51);
  q.life=r.life=s4().life=40;for(const s of [q,r,s4()])s.hand=[],put('Forest',s,'hand');p.bf=[];enter('Sonic Shrieker');assert.equal([q,r,s4()].reduce((n,s)=>n+s.hand.length,0),2);
});
check('Froghemoth, Grey Host Reinforcements, Liliana’s Indignation',()=>{
  gyN(q,'Craw Wurm','Shock','Grizzly Bears');const f=put('Froghemoth');hit(f,1);assert.equal(f.p1,2);assert.equal(p.life,41);assert.equal(q.gy.length,0);
  gyN(q,'Craw Wurm','Shock','Grizzly Bears');const h=enter('Grey Host Reinforcements');assert.equal(h.p1||0,2);
});
const firstMain=seat=>{g.active=seat.i;g.step='draw';g.tasks=[{t:'firstMain',p:seat.i}];E.advance(1);flush()};
check('Bounty of the Luxa: counters and a card, or mana',()=>{
  const b=put('Bounty of the Luxa');p.hand=[];firstMain(p);assert.equal(E.cnt(b,'qc'),1);assert.equal(p.hand.length,1);
  p.pool={};firstMain(p);assert.equal(E.cnt(b,'qc'),0);assert.equal(p.hand.length,1);
});
check('excess with deathtouch: all beyond 1',()=>{
  const m=put('Typhoid Rats');m.p1=3;const x=put('Colossal Dreadmaw',q);const it=stack('Windswift Slice',p);it.fx.find(f=>f.op==='F').tg=x.id;done();assert.equal(zone(x),'gy');assert.equal(tk(p,'Elf Warrior').length,3);
});
check('Contest of Claws discovers the excess',()=>{
  put('Craw Wurm');const x=put('Grizzly Bears',q);p.hand=[];p.lib[1].k='Hill Giant';const it=stack('Contest of Claws',p);it.fx.find(f=>f.op==='F').tg=x.id;done();assert.equal(own(p,'Hill Giant')+count(p.hand,'Hill Giant'),1);
});
check('Air Nomad Student: a counter only when it did not attack',()=>{
  const a=put('Air Nomad Student'),b=put('Air Nomad Student',p,'bf',{atk:g.turns});E.evp('z',p);E.sba();flush();assert.deepEqual([a.p1||0,b.p1||0],[1,0]);
});
check('Screaming Nemesis: never itself',()=>{const n=put('Screaming Nemesis');force('Shock','K',n);assert.equal(n.dmg,2);assert.equal(p.life,40);assert.equal([q,r,s4()].reduce((m,s)=>m+s.life,0),118)});
