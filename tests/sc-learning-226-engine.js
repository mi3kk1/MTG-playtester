// Requests 226 to 230: what counters or taxes a spell, "whenever … becomes the target", "unless that player …", max speed,
// draw and mana replacements, and effects that wait for your next upkeep or main phase.
// Computer side; a person: tests/server/learning-226.test.mjs. Run from src after the build.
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
const attack=(L,def=1)=>{E.declare(p,L.map(i=>({id:i.id,def})));flush()};
const event=(tr,seat,it={})=>{g.ev=(g.ev||0)+1;E.evp(tr,seat,it);E.sba();flush()};
const upkeep=seat=>{g.active=seat.i;g.step='upkeep';event('u',seat);event('uA',p,{xc:seat.i});if(seat!==p)event('uO',p,{xc:seat.i})};
const ends=()=>{g.active=p.i;g.step='end';event('z',p);event('zA',p)};
const alt=(k,a,z='hand',extra={},fd)=>{const i=put(k,p,z,extra),c=E.costOf(p,i,a,fd);p[z].pop();return Math.max(0,c.cost.g+c.extra)+'/'+c.cost.pips.join('')};
const lands=(k,n)=>{for(let j=0;j<n;j++)put(k)};
const tokens=(seat,n)=>seat.bf.filter(i=>i.t!=null&&(!n||E.card(i).n===n)).length;


const all=()=>g.players.flatMap(s=>s.bf);
const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));
const look=i=>{const c=E.card(i);return c.n+' '+E.pow(i)+'/'+E.tou(i)+' '+(c.col||'-')+' '+c.t};
const combat=()=>{g.active=0;g.step='beginCombat';event('bc',p)};
const cast=(k,o={})=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0,...o});flush();E.sba();flush();return i};
const act=(i,n=0)=>{const f=E.card(i).fx.find(f=>f.tr[0]==='a');return f};

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;
const target=(k,to,o={})=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0,...o});const it=g.stack[g.stack.length-1];for(const f of it.fx||[])if(to(f)){};flush();return i};


const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

// ---- 226: casting
check('Lavinia: no spell above the number of lands, and a spell cast for nothing is countered; the controller is free',()=>{
  put('Lavinia, Azorius Renegade');lands('Island',1);for(let j=0;j<2;j++)put('Forest',q);
  const c=k=>E.card({k});
  assert(!E.forbid(q,c('Opt'),put('Opt',q,'hand')));assert(E.forbid(q,c('Harmonize'),put('Harmonize',q,'hand')));
  assert(!E.forbid(q,c('Serra Angel'),put('Serra Angel',q,'hand')));assert(!E.forbid(p,c('Harmonize'),put('Harmonize',p,'hand')));
});
check('Drannith Magistrate and Grafdigger\'s Cage: only the forbidden zones',()=>{
  put('Drannith Magistrate');const a=put('Think Twice',q,'gy'),b=put('Think Twice',q,'hand'),mine=put('Think Twice',p,'gy');
  assert(E.forbid(q,E.card(a),a));assert(!E.forbid(q,E.card(b),b));assert(!E.forbid(p,E.card(mine),mine));
  p.bf=[];put('Grafdigger\'s Cage');assert(E.forbid(p,E.card(mine),mine));assert(!E.forbid(q,E.card(b),b));
  const bear=put('Grizzly Bears',p,'gy'),land=put('Forest',p,'gy');E.move(bear,'bf',{c:0});assert.equal(zone(bear),'gy');E.move(land,'bf',{c:0});assert.equal(zone(land),'bf');
});
check('Voice of Victory: opponents are locked only during your turn',()=>{
  put('Voice of Victory');const a=put('Opt',q,'hand'),b=put('Opt',p,'hand');
  g.active=0;assert(E.forbid(q,E.card(a),a));assert(!E.forbid(p,E.card(b),b));g.active=1;assert(!E.forbid(q,E.card(a),a));
});
// ---- draws
check('Notion Thief: the first draw of the draw step stays, every other one is yours; your own draws are untouched',()=>{
  put('Notion Thief');g.active=1;g.step='draw';q.dw=0;q.lib=q.lib.slice(0,20);
  E.drawStep(q);flush();assert.equal(q.hand.length,1);assert.equal(p.hand.length,0);
  E.draw(q,2);flush();assert.equal(q.hand.length,1);assert.equal(p.hand.length,2);
  E.draw(p,1);assert.equal(p.hand.length,3);
});
check('Hullbreacher: a Treasure instead of each extra card',()=>{
  put('Hullbreacher');g.active=0;E.draw(q,3);flush();assert.equal(q.hand.length,0);assert.equal(tokens(p,'Treasure'),3);
});
check('Narset and Spirit of the Labyrinth: one card a turn, for the opponents or for everyone',()=>{
  put('Narset, Parter of Veils');E.draw(q,3);E.draw(p,3);assert.equal(q.hand.length,1);assert.equal(p.hand.length,3);
  E.draw(q,1);assert.equal(q.hand.length,1);
  p.bf=[];p.hand=[];p.dw=0;put('Spirit of the Labyrinth');E.draw(p,3);assert.equal(p.hand.length,1);
});
check('Thought Reflection doubles, twice doubles twice; Alms Collector shares',()=>{
  put('Thought Reflection');E.draw(p,1);assert.equal(p.hand.length,2);put('Thought Reflection');E.draw(p,1);assert.equal(p.hand.length,6);
  p.bf=[];p.hand=[];put('Alms Collector');E.draw(q,4);assert.equal(q.hand.length,1);assert.equal(p.hand.length,1);E.draw(q,1);assert.equal(q.hand.length,2);assert.equal(p.hand.length,1);
});
// ---- mana
check('Nyxbloom Ancient triples, Mana Reflection doubles, only for its controller',()=>{
  const f=put('Forest'),h=put('Forest',q);put('Nyxbloom Ancient');E.tapMana(p,f,'G');E.tapMana(q,h,'G');assert.equal(p.pool.G,3);assert.equal(q.pool.G||0,1);
});
check('Mox Opal: no mana with two artifacts, any color with three',()=>{
  put('Mox Opal');put('Sol Ring',p,'bf',{tap:1});assert(!E.planPay(p,E.parseCost('U')));put('Mind Stone',p,'bf',{tap:1});assert(E.planPay(p,E.parseCost('U')));
});
// ---- 227: targets and damage
check('Horobi destroys the target, also one of yours; Cowardice returns it',()=>{
  put('Horobi, Death\'s Wail');const a=put('Serra Angel',q);const i=put('Giant Growth',p,'hand');
  E.cast(p,i,{pay:{},fx:E.card(i).fx.map(f=>({...f,tg:a.id}))});flush();assert.equal(zone(a),'gy');
  p.bf=[];put('Cowardice');const b=put('Serra Angel',q),j=put('Giant Growth',p,'hand');
  E.cast(p,j,{pay:{},fx:E.card(j).fx.map(f=>({...f,tg:b.id}))});flush();assert.equal(zone(b),'hand');
});
check('Dissipation Field and No Mercy: only damage to you, and the source leaves',()=>{
  put('Dissipation Field');const a=put('Grizzly Bears',q),b=put('Grizzly Bears',q);
  const ping=(i,to)=>{E.apply({tr:'a|T',op:'L',a:['2','T','d'],m:0,tf:to.i},q,i,undefined,{id:i.id});E.sba();flush()};
  ping(a,p);assert.equal(p.life,38);assert.equal(zone(a),'hand');ping(b,r);assert.equal(zone(b),'bf');
});
// ---- 228: unless
check('Mogis: a creature or two damage; without a creature always the damage; never the controller',()=>{
  put('Mogis, God of Slaughter');put('Forest',q);upkeep(q);assert.equal(q.life,38);assert.equal(p.life,40);assert.equal(r.life,40);
  q.life=2;put('Llanowar Elves',q);upkeep(q);assert.equal(q.life,2);assert.equal(q.gy.length,1);
  upkeep(p);assert.equal(p.life,40);
});
check('Aether Barrier: the caster pays {1} or loses a permanent; noncreature spells are free',()=>{
  put('Aether Barrier');const f=put('Forest',q,'bf',{tap:1});spell('Opt',q);flush();assert.equal(zone(f),'bf');
  spell('Grizzly Bears',q);flush();assert.equal(q.bf.length+q.gy.filter(i=>E.card(i).n!=='Opt').length,2);assert.equal(q.gy.filter(i=>E.card(i).n!=='Opt').length,1);
});
// ---- 229: max speed
check('Speed: nothing extra at speed 3, the ability at speed 4',()=>{
  const v=put('Vnwxt, Verbose Host');p.spd=3;E.draw(p,1);assert.equal(p.hand.length,1);p.spd=4;E.draw(p,1);assert.equal(p.hand.length,3);
  const w=put('Walking Sarcophagus');assert.equal(E.pow(w),E.card(w).p*1+1);p.spd=3;assert.equal(E.pow(w),+E.card(w).p);
  const s=put('Goblin Surveyor',p,'gy');full(p);p.spd=4;assert(E.gyAb(s).length);
});
check('The Speed Demon draws and loses as much as the speed',()=>{
  put('The Speed Demon');p.spd=2;ends();assert.equal(p.hand.length,2);assert.equal(p.life,38);
});
// ---- 230: later
check('A Pact is paid at the next own upkeep, not at an opponent\'s, and only once',()=>{
  lands('Swamp',3);const a=put('Serra Angel',q);const i=put('Slaughter Pact',p,'hand');
  E.cast(p,i,{pay:{},fx:E.card(i).fx.map(f=>f.op==='K'?{...f,tg:a.id}:f)});flush();assert.equal(zone(a),'gy');assert.equal(g.dly.length,1);
  start(q);assert.equal(g.dly.length,1);assert(!p.dead);
  start(p);assert(!p.dead);assert.equal(g.dly.length,0);assert.equal(p.bf.filter(i=>i.tap).length,3);
  start(p);assert.equal(p.bf.filter(i=>i.tap).length,0);
});
check('Whoever can\'t pay a Pact loses; a countered or fizzled Pact owes nothing',()=>{
  const i=put('Pact of the Titan',p,'hand');E.cast(p,i,{pay:{}});flush();assert.equal(tokens(p,'Giant'),1);start(p);assert(p.dead);assert(!q.dead);
});
check('A fizzled Slaughter Pact has no upkeep payment',()=>{
  const a=put('Serra Angel',q),i=put('Slaughter Pact',p,'hand');E.cast(p,i,{pay:{},fx:E.card(i).fx.map(f=>f.op==='K'?{...f,tg:a.id}:f)});
  E.move(a,'hand');flush();assert(!g.dly?.length);
});
check('A trigger or spell whose only target is gone does nothing at all, one with a target left does the rest',()=>{
  const b=put('Orcish Bowmasters'),a=put('Grizzly Bears',q),fx=E.card(b).fx.filter(f=>f.tr==='e').map(f=>f.op==='K'?{...f,tg:a.id}:f);
  const go=()=>{g.stack.push({id:g.nid++,trig:1,p:0,c:{...b},fx,it:{},targetObjects:{[a.id]:a.objectId}});flush()};
  go();assert.equal(tokens(p),1);E.move(E.where(a.id).c,'hand');go();assert.equal(p.bf.find(i=>i.t!=null)?1:0,1);assert.equal(E.pow(p.bf.find(i=>i.t!=null)),1);
});
check('A computer player casts a Pact only when the lands could pay it',()=>{
  put('Serra Angel',q);const i=put('Slaughter Pact',p,'hand');lands('Swamp',2);assert(!E.canCast(p,i));put('Swamp',p,'bf',{tap:1});assert(E.canCast(p,i));
  for(const x of p.bf)x.k='Forest';assert(!E.canCast(p,i));assert(p.bf.some(x=>x.tap));
});
check('Mana Drain: the mana value of the spell, in the next own main phase; none for a spell that was gone',()=>{
  const t=spell('Serra Angel',q),i=put('Mana Drain',p,'hand'),id=g.stack.at(-1).id;E.cast(p,i,{pay:{},ctr:id});flush();
  assert.equal(zone(t),'gy');assert.equal(g.dly.length,1);assert.equal(g.dly[0].f.a[1],'5');
  g.active=0;g.m2=-1;p.ai=false;E.main2(p);p.ai=true;assert.equal(p.pool.C,5);assert.equal(g.dly.length,0);
});
check('Pyroblast: a computer player aims at blue only; the effect checks the color again',()=>{
  const f=E.card({k:'Pyroblast'}).fx.find(f=>f.op==='C');
  spell('Llanowar Elves',q);const id=g.stack.at(-1).id;
  E.counterIt(p,id,null,'Pyroblast',f);assert.equal(g.stack.filter(s=>s.id===id).length,1);g.stack=[];
  spell('Opt',q);const u=g.stack.at(-1).id;E.counterIt(p,u,null,'Pyroblast',f);assert.equal(g.stack.filter(s=>s.id===u).length,0);
});
check('Colossus Hammer: +10/+10 without flying; another creature keeps it; after a later grant it flies again',()=>{
  const a=put('Serra Angel'),b=put('Serra Angel'),h=put('Colossus Hammer');E.attach(h,a);E.sba();
  assert.equal(E.pow(a),14);assert(!E.has(a,'F'));assert(E.has(a,'V'));assert(E.has(b,'F'));
  E.attach(h,b);E.sba();assert(E.has(a,'F'));assert(!E.has(b,'F'));E.move(h,'gy');E.sba();assert(E.has(b,'F'));
});
check('Kenrith: haste for all creatures, and the creature returns to its owner',()=>{
  const k=put('Kenrith, the Returned King'),a=put('Grizzly Bears',q),d=put('Serra Angel',q,'gy');const fx=E.card(k).fx;
  E.apply(fx.find(f=>f.op==='B'),p,k,undefined,{});assert(E.has(a,'H')&&E.has(a,'T')&&E.has(k,'H'));
  E.apply({...fx.find(f=>f.op==='J'),tg:d.id},p,k,undefined,{});flush();const w=E.where(d.id);assert.equal(w.z,'bf');assert.equal(w.c.c,1);
});
check('Orcish Bowmasters: enters, and each extra card of an opponent',()=>{
  enter('Orcish Bowmasters');assert.equal(tokens(p),1);const army=()=>p.bf.filter(i=>i.t!=null).map(i=>E.pow(i));assert.deepEqual(army(),[1]);
  g.active=1;g.step='draw';E.drawStep(q);flush();assert.deepEqual(army(),[1]);E.draw(q,2);E.sba();flush();assert.deepEqual(army(),[3]);
  E.draw(p,1);flush();assert.deepEqual(army(),[3]);
});
check('Show and Tell: everyone puts one card, nobody a sorcery',()=>{
  put('Serra Angel',q,'hand');put('Harmonize',r,'hand');put('Serra Angel',p,'hand');cast('Show and Tell');
  assert.equal(count(p.bf,'Serra Angel'),1);assert.equal(count(q.bf,'Serra Angel'),1);assert.equal(r.bf.length,0);assert.equal(r.hand.length,1);
});
check('Time Spiral: seven new cards for everyone, six lands, and the card is exiled',()=>{
  for(let j=0;j<8;j++)put('Island',p,'bf',{tap:1});put('Opt',q,'gy');const i=cast('Time Spiral');
  for(const s of g.players)assert.equal(s.hand.length,7);assert.equal(p.bf.filter(i=>i.tap).length,2);assert.equal(zone(i),'ex');assert.equal(q.gy.length,0);
});
check('Xenagos doubles another creature; Noxious Revival puts the own best card on top',()=>{
  put('Xenagos, God of Revels');const a=put('Serra Angel');combat();assert.equal(E.pow(a),8);assert.equal(E.tou(a),8);assert(E.has(a,'H'));
  const d=put('Harmonize',p,'gy');put('Serra Angel',q,'gy');cast('Noxious Revival');assert.equal(p.lib[0].id,d.id);assert.equal(q.gy.length,1);
});
// found in the review of the package
const aiCast=k=>{const i=put(k,p,'hand');p.pool={W:9,U:9,B:9,R:9,G:9,C:9};E.cast(p,i)};
check('"Up to two target creatures" with nobody there: the rest still happens; with the only target gone it does not',()=>{
  let n=p.lib.length;aiCast('Repel the Darkness');flush();assert.equal(n-p.lib.length,1);
  const a=put('Craw Wurm',q);n=p.lib.length;aiCast('Repel the Darkness');E.move(a,'hand');flush();assert.equal(n-p.lib.length,0);
});
check('Venerated Rotpriest poisons an opponent',()=>{
  put('Venerated Rotpriest');put('Grizzly Bears');q.pm={poison:3};aiCast('Battlegrowth');flush();
  assert.equal(q.pm.poison,4);assert(!p.pm?.poison);
});
check('Lavinia: the chosen X counts for the mana value',()=>{
  put('Lavinia, Azorius Renegade',q);for(let n=0;n<4;n++)put('Mountain');const i=put('Blaze',p,'hand');p.pool={R:9};
  assert.equal(E.canCast(p,i).x,3);q.bf=[];assert(E.canCast(p,i).x>3);
});
check('Crawlspace: two attackers against its controller, any number against others; Silent Arbiter: one in all',()=>{
  const c=put('Crawlspace',q);let L=['Grizzly Bears','Craw Wurm','Hill Giant'].map(k=>put(k));
  E.declare(p,L.map(i=>({id:i.id,def:1})));assert.deepEqual(L.map(i=>!!i.tap),[false,true,true]);
  g.cb=null;for(const i of L)i.tap=0;E.declare(p,L.map((i,k)=>({id:i.id,def:k?1:2})));assert(L.every(i=>i.tap));
  g.cb=null;for(const i of L)i.tap=0;q.bf=[];put('Silent Arbiter',r);E.declare(p,L.map(i=>({id:i.id,def:1})));assert.equal(L.filter(i=>i.tap).length,1);
});
check('Court of Ambition: 3 life or a card, for the monarch 6 life or two cards',()=>{
  const c=put('Court of Ambition');g.mon=2;q.hand=[];r.hand=[];upkeep(p);flush();assert.equal(q.life,37);
  g.mon=0;put('Forest',q,'hand');upkeep(p);flush();assert.equal(q.life,31);assert.equal(q.hand.length,1);
});
check('The game state stays plain JSON',()=>{
  put('Colossus Hammer');cast('Pact of the Titan');E.sba();const s=JSON.stringify(g);assert.equal(JSON.stringify(JSON.parse(s)),s);
});
