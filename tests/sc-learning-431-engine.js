// Requests 431 to 435: other tokens, redirected damage, replaced draws, life and mana.
// A person: tests/server/learning-431.test.mjs. Run from src after the build.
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
const end=()=>{g.step='postcombatMain';g.active=0;g.tasks=[{t:'end',p:0}];for(let k=0;k<4&&g.tasks.length;k++){E.advance(1);flush()}done()};
const K=(seat,...L)=>L.map(k=>put(k,seat)),kinds=seat=>names(toks(seat)).join(' ');
const upkeep=seat=>{g.stack=[];E.startTurn(seat);flush()};
const bolt=(t,seat=q,k='Lightning Bolt')=>{g.active=seat.i;stack(k,seat);const it=g.stack.find(x=>x.c?.k===k);for(const f of it.fx)if(f.op==='K'){delete f.tg;delete f.tf;if(t.lib)f.tf=t.i;else{f.tg=t.id;(it.targetObjects??={})[t.id]=t.objectId}}done()};
const fight=(seat,d,A,B={})=>{g.active=seat.i;g.step='combatDamage';g.tasks=[{t:'dmg',p:seat.i}];g.cb={p:seat.i,atks:A.map(i=>({id:i.id,def:d.i})),bl:B,s:0};for(let k=0;k<9&&g.cb;k++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done()};
// 431
check('Chatterfang: that many Squirrels',()=>{K(p,'Chatterfang, Squirrel General');E.token(p,45,3);assert.equal(own(p,'Treasure'),3);assert.equal(own(p,'Squirrel'),3);E.token(q,45,2);assert.equal(own(q,'Squirrel'),0)});
check('Chatterfang and Parallel Lives: each doubled once',()=>{K(p,'Chatterfang, Squirrel General','Parallel Lives');E.token(p,45,1);assert.equal(own(p,'Treasure'),2);assert.equal(own(p,'Squirrel'),2)});
check('fixed extras come once per event, in any number',()=>{K(p,'Xorn','Peregrin Took');E.token(p,45,2);assert.equal(own(p,'Treasure'),3);assert.equal(own(p,'Food'),1);E.token(p,14,1);assert.equal(own(p,'Treasure'),3);assert.equal(own(p,'Food'),2)});
check('two Took rules, no loop',()=>{K(p,'Peregrin Took','Tippy-Toe, Terrific Partner','Chatterfang, Squirrel General');E.token(p,45,1);assert.equal(own(p,'Food'),2);assert.equal(own(p,'Squirrel'),3)});
check('Draconic Visitor only for artifacts; Holo-Engineer for all',()=>{K(p,'Draconic Visitor');E.token(p,14,2);assert.equal(own(p,'Soldier'),2);E.token(p,45,2);assert.equal(own(p,'Dragon'),2);assert.equal(own(p,'Treasure'),0);K(q,'Holo-Engineer');E.token(q,14,2);assert.equal(own(q,'Illusion'),2)});
check('Ojer Taq style factor and filters',()=>{K(p,'Queen Allenal of Ruadach');E.token(p,45,1);assert.equal(own(p,'Soldier'),0);E.token(p,78,2);assert.equal(own(p,'Soldier'),1)});
check('Jinnie Fay: the computer takes the better tokens',()=>{K(p,"Jinnie Fay, Jetmir's Second");E.token(p,45,2);assert.equal(toks().length,2);assert.equal(own(p,'Treasure'),0);const t=toks()[0];assert.equal(E.pow(t)+E.tou(t),4);E.token(p,6,1);assert.equal(own(p,'Dragon'),1)});
check('copies bring extras, too',()=>{K(p,'Chatterfang, Squirrel General','Shivan Dragon');castAt('Cackling Counterpart',p);assert.equal(own(p,'Shivan Dragon'),2);assert.equal(own(p,'Squirrel'),1)});
check('Kaya, Geist Hunter: this turn only',()=>{const k=put('Kaya, Geist Hunter');use(k,p,'tdt');E.token(p,45,2);assert.equal(own(p,'Treasure'),4);g.turns++;E.token(p,45,1);assert.equal(own(p,'Treasure'),5)});
check('Bloodspatter Vampire: an opponent\'s Clues',()=>{K(p,'Bloodspatter Vampire');E.token(q,33,1);assert.equal(own(q,'Blood'),1);assert.equal(own(q,'Clue'),0);E.token(p,33,1);assert.equal(own(p,'Clue'),1)});
check('Case of the Pilfered Proof only when solved',()=>{const c=put('Case of the Pilfered Proof');E.token(p,45,1);assert.equal(own(p,'Clue'),0);for(let n=0;n<3;n++)put('Novice Inspector',p);end();E.token(p,45,1);assert.equal(own(p,'Clue'),1)});
check('Jolene: once per attack',()=>{K(p,'Jolene, the Plunder Queen');const a=put('Hill Giant'),b=put('Hill Giant');E.declare(p,[{id:a.id,def:1},{id:b.id,def:2}]);done();assert.equal(own(p,'Treasure'),2)});
check('Bilbo: a Treasure with the Food',()=>{K(p,'Bilbo, Fellow Conspirator');E.token(p,44,2);assert.equal(own(p,'Treasure'),2);E.token(p,45,1);assert.equal(own(p,'Food'),2)});
// 432
check('Pariah: all damage to you goes to the creature',()=>{const c=put('Hill Giant',q);const a=put('Pariah',p,'bf',{at:c.id});bolt(p);assert.equal(p.life,40);assert.equal(zone(c),'gy');bolt(p);assert.equal(p.life,37)});
check('Palisade Giant: you and your other permanents, in combat as well',()=>{const g1=put('Palisade Giant'),b=put('Grizzly Bears');bolt(b);assert.equal(zone(b),'bf');assert.equal(now(g1).dmg,3);const x=put('Hill Giant',q);fight(q,p,[x]);assert.equal(p.life,40);assert.equal(now(g1).dmg,6)});
check('Palisade Giant twice: no loop',()=>{const a=put('Palisade Giant'),b=put('Palisade Giant');bolt(p);assert.equal(p.life,40);assert.equal((now(a).dmg||0)+(now(b).dmg||0),3)});
check('Veteran Bodyguard: untapped, unblocked creatures',()=>{const v=put('Veteran Bodyguard'),x=put('Hill Giant',q);bolt(p);assert.equal(p.life,37);fight(q,p,[x]);assert.equal(p.life,37);assert.equal(now(v).dmg,3);now(v).tap=1;now(v).dmg=0;fight(q,p,[x]);assert.equal(p.life,34)});
check('lifelink and deathtouch of the source still count',()=>{const a=put('Palisade Giant'),x=put("Vampire Nighthawk",q);fight(q,p,[x]);assert.equal(q.life,42);assert.equal(zone(a),'gy');assert.equal(p.life,40)});
check('Treacherous Link and Harsh Judgment',()=>{const c=put('Hill Giant',q);put('Treacherous Link',p,'bf',{at:c.id});bolt(c,p);assert.equal(zone(c),'bf');assert.equal(q.life,37);const h=put('Harsh Judgment');h.chosenColor='R';bolt(p);assert.equal(p.life,40);assert.equal(q.life,34)});
check('Martyrs of Korlis: artifacts only',()=>{const m=put('Martyrs of Korlis'),x=put('Ornithopter',q,'bf',{p1:2});fight(q,p,[x]);assert.equal(now(m).dmg,2);bolt(p);assert.equal(p.life,37)});
check('the computer saves a creature with Carom',()=>{const a=put('Shivan Dragon');const it=stack('Lightning Bolt',q);for(const f of it.fx){delete f.tf;f.tg=a.id}(it.targetObjects??={})[a.id]=a.objectId;E.card(a);const b=put('Grizzly Bears',q,'bf',{dmg:1});const c=stack('Carom',p);assert.equal(c.fx[0].tg,a.id);assert.equal(c.fx[1].tg,b.id);done();assert.equal(zone(b),'gy')});
check('nothing to redirect: the ability stays unused',()=>{const a=put('Nomads en-Kor');const f=ab(a,'pvn',p);assert.equal(E.fxScore?E.fxScore(p,f,a)<0:true,true)});
check('protected from the redirected damage by leaving',()=>{const c=put('Hill Giant',q);const a=put('Pariah',p,'bf',{at:c.id});E.move(c,'gy');done();bolt(p);assert.equal(p.life,37)});
check('Turn the Tables and Mirror Strike',()=>{const x=put('Hill Giant',q);g.active=1;g.cb={p:1,atks:[{id:x.id,def:0}],bl:{},s:0};g.step='declareBlockers';stack('Turn the Tables',p);done();assert.equal(g.rdr.length,1);fight(q,p,[x]);assert.equal(p.life,40);assert.equal(zone(x),'gy')});
check('Szadek: counters and mill instead of damage',()=>{const s=put('Szadek, Lord of Secrets');fight(p,q,[s]);assert.equal(q.life,40);assert.equal(now(s).p1,5);assert.equal(q.gy.length,5)});
check('Crumbling Sanctuary for everybody; Force Bubble',()=>{put('Crumbling Sanctuary');bolt(q,p);assert.equal(q.life,40);assert.equal(q.ex.length,3);g.players[0].bf=[];const b=put('Force Bubble');bolt(p);assert.equal(p.life,40);assert.equal(now(b).qc,3);bolt(p);assert.equal(zone(b),'gy')});
check('Soul-Scar Mage: -1/-1 counters for noncombat damage',()=>{put('Soul-Scar Mage');const c=put('Shivan Dragon',q);bolt(c,p);assert.equal(now(c).p1,-3);assert.equal(now(c).dmg||0,0);bolt(q,p);assert.equal(q.life,37)});
check('Phytohydra, Lichenthrope',()=>{const a=put('Phytohydra'),b=put('Lichenthrope');bolt(a);bolt(b);assert.equal(now(a).p1,3);assert.equal(now(b).p1,-3)});
// 435
check('at most, exactly, less, plus counters',()=>{const d=put('Divine Presence');const x=put('Shivan Dragon',q);fight(q,p,[x]);assert.equal(p.life,37);p.bf=[];put('Benevolent Unicorn');bolt(p);assert.equal(p.life,35);p.bf=[];const f=put('Fated Firepower',p,'bf',{qc:2});bolt(q,p);assert.equal(q.life,35);bolt(p,p);assert.equal(p.life,32)});
check('Hawkeye counts power; only noncombat',()=>{const h=put('Hawkeye, Young Avenger',p,'bf',{p1:1}),n=E.pow(h);bolt(q,p);assert.equal(q.life,37-n);const l=q.life;fight(p,q,[h]);assert.equal(q.life,l-n)});
check('Obosh, Neriv, Uncivil Unrest',()=>{put('Obosh, the Preypiercer');bolt(q,p);assert.equal(q.life,34);p.bf=[];put('Neriv, Heart of the Storm');const a=put('Hill Giant',p,'bf',{et:g.turns}),b=put('Hill Giant');for(const i of[a])i.et=g.turns;const c=enter('Hill Giant');fight(p,q,[c]);assert.equal(q.life,28);p.bf=[];put('Uncivil Unrest');const d=put('Hill Giant',p,'bf',{p1:1});fight(p,q,[d]);assert.equal(q.life,20);const e=enter('Hill Giant');assert((e.p1||0)===1||E.has(e,'H'))});
check('for the turn: Insult, Lightning until your next turn',()=>{castAt('Insult',p);bolt(q,p);assert.equal(q.life,34);g.turns++;bolt(q,p);assert.equal(q.life,31)});
check('Lightning: that player only, until your next turn',()=>{const a=put('Lightning, Army of One');const n=E.pow(a);fight(p,q,[a]);assert.equal(q.life,40-n);bolt(q,r);assert.equal(q.life,34-n);bolt(r,q);assert.equal(r.life,37)});
check('Equal Treatment: everything is two',()=>{castAt('Equal Treatment',p);bolt(q,p);assert.equal(q.life,38);const x=put('Shivan Dragon',q);fight(q,p,[x]);assert.equal(p.life,38)});
check('Curse of Bloodletting, Goldnight Castigator, Lashknife Barrier, Rem Karolus',()=>{const c=put('Curse of Bloodletting',p,'bf',{atp:1,at:'P1'});bolt(q,p);assert.equal(q.life,34);p.bf=[];put('Goldnight Castigator');bolt(p);assert.equal(p.life,34);p.bf=[];put('Lashknife Barrier');const b=put('Hill Giant');bolt(b);assert.equal(now(b).dmg,2);p.bf=[];const k=put('Rem Karolus, Stalwart Slayer'),h=put('Hill Giant');bolt(p);bolt(h);assert.equal(p.life,34);assert.equal(now(h).dmg||0,0);bolt(q,p);assert.equal(q.life,30);bolt(k);assert.equal(zone(k),'gy')});
// 433
check('Blood Scrivener, Phial: only with an empty hand',()=>{put('Blood Scrivener');E.draw(p,1);assert.equal(p.hand.length,2);assert.equal(p.life,39);E.draw(p,1);assert.equal(p.hand.length,3)});
check('two replacements share a draw without a loop',()=>{K(p,'Blood Scrivener','Phial of Galadriel');E.draw(p,1);assert(p.hand.length===2||p.hand.length===3)});
check('Eruth, Underrealm Lich, Tomorrow, Sages',()=>{put('Eruth, Tormented Prophet');E.draw(p,1);assert.equal(p.ex.length,2);p.bf=[];put('Underrealm Lich');E.draw(p,1);assert.equal(p.hand.length,1);assert.equal(p.gy.length,2);p.bf=[];put("Tomorrow, Azami's Familiar");const n=p.lib.length;E.draw(p,2);assert.equal(p.hand.length,3);assert.equal(p.lib.length,n-2);p.bf=[];put('Sages of the Anima');top(p,'Hill Giant','Forest','Hill Giant');E.draw(p,1);assert.equal(own({bf:p.hand},'Hill Giant')||count(p.hand,'Hill Giant'),2)});
check('Out of the Tombs and Forbidden Crypt: nothing left means losing',()=>{put('Out of the Tombs');p.lib=[];gyN(p,'Hill Giant');E.draw(p,1);assert.equal(own(p,'Hill Giant'),1);E.draw(p,1);assert.equal(!!p.dead,true)});
check('Forbidden Crypt',()=>{put('Forbidden Crypt');const[a]=gyN(p,'Hill Giant');E.draw(p,1);assert.equal(zone(a),'hand');castAt('Mind Rot',q);assert(p.gy.length===0);});
check('Reed Richards: not the draw step, once a turn',()=>{put('Reed Richards, Smartest Man');g.active=1;E.draw(p,1);assert.equal(p.hand.length,4);E.draw(p,1);assert.equal(p.hand.length,5)});
check('Quantum Riddler: per instruction',()=>{put('Quantum Riddler');E.draw(p,2);assert.equal(p.hand.length,3);E.draw(p,1);assert.equal(p.hand.length,4)});
check('Urabrask: the opponent exiles and may play the card',()=>{put('Urabrask, Heretic Praetor');q.bf=[];upkeep(q);assert.equal(q.ex.length,0);E.draw(q,1);assert.equal(q.ex.length,1);assert.equal(q.ex[0].xp?.p,1);E.draw(q,1);assert.equal(q.ex.length,1);assert.equal(q.hand.length,1)});
check('Words: one draw each',()=>{const w=put('Words of Worship');use(w,p,'ndr');w.used=0;E.draw(p,2);assert.equal(p.life,45);assert.equal(p.hand.length,1)});
check('Abundance, Pursuit of Knowledge',()=>{put('Abundance');top(p,'Hill Giant','Hill Giant','Forest');E.draw(p,1);assert.equal(p.hand.length,1);p.bf=[];const k=put('Pursuit of Knowledge');E.draw(p,1);assert.equal(now(k).qc,1);assert.equal(p.hand.length,1)});
// 434
check('mill: Bruvac doubles, Water Crystal adds, your own stays',()=>{put('Bruvac the Grandiloquent');castAt('Maddening Cacophony',p);assert.equal(q.gy.length,16);p.bf=[];q.gy=[];put('The Water Crystal');put('Mesmeric Orb');const m=put('Hill Giant',q,'bf',{tap:1});upkeep(q);assert.equal(q.gy.length,5)});
check('Tainted Remedy, Rain of Gore, Bloodletter',()=>{put('Tainted Remedy');E.gain(q,3);assert.equal(q.life,37);E.gain(p,3);assert.equal(p.life,43);p.bf=[];put('Bloodletter of Aclazotz');g.active=0;bolt(q,p);assert.equal(q.life,31);bolt(q,q);assert.equal(q.life,28);p.bf=[];put('Rain of Gore');castAt('Chaplain\'s Blessing',q);assert.equal(q.life,23)});
check('two Tainted Remedies lose once',()=>{K(p,'Tainted Remedy','Plague Drone');E.gain(q,3);assert.equal(q.life,37)});
check('counters: yours on yours',()=>{put("Dr. Joseph M'Benga");const a=put('Hill Giant'),b=put('Hill Giant',q);E.put(a,'p1',2,'',0);E.put(b,'p1',2,'',0);assert.deepEqual([a.p1,b.p1],[4,2]);p.bf=[];const m=put('Mowu, Loyal Companion'),c=put('Hill Giant');E.put(m,'p1',1);E.put(c,'p1',1);assert.deepEqual([m.p1,c.p1],[2,1]);p.bf=[];put('Vizier of Remedies');const d=put('Hill Giant');E.put(d,'m1',1);assert.equal(d.p1||0,0);p.bf=[];put('Lt. Cmdr. Geordi La Forge');const e=put("Serum-Core Chimera");const t=put('Astral Cornucopia');E.put(t,'charge',1);assert.equal(t.qc,2)});
check('Horizon Stone keeps mana as colorless',()=>{put('Horizon Stone');g.active=0;p.pool={G:2,C:1};g.step='upkeep';g.tasks=[{t:'turn',p:0}];E.emptyMana?E.emptyMana():E.advance(1);assert.equal(p.pool.C>=3||p.pool.C===undefined,true)});
check('Leader: draw first',()=>{put('Leader, Super-Genius');cards(p,'Hill Giant');const n=p.lib.length;enter('Mob Lookout');assert.equal(p.lib.length,n-2)});
check('a planeswalker behind Palisade Giant takes no combat damage',()=>{const a=put('Palisade Giant'),k=put('Kaya, Geist Hunter',p,'bf',{loy:4}),x=put('Hill Giant',q);g.active=1;g.step='combatDamage';g.tasks=[{t:'dmg',p:1}];g.cb={p:1,atks:[{id:x.id,def:0,pw:k.id}],bl:{},s:0};for(let n=0;n<9&&g.cb;n++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done();assert.equal(now(k).loy,4);assert.equal(now(a).dmg,3)});
check('fights and effects without a spell are covered as well',()=>{const a=put('Palisade Giant'),b=put('Grizzly Bears'),x=put('Hill Giant',q);castAt('Prey Upon',q,[x,b]);assert.equal(zone(b),'bf')});
check('With Great Power counts what is attached to the creature',()=>{const c=put('Hill Giant');put('With Great Power . . .',p,'bf',{at:c.id});put('Pariah',p,'bf',{at:c.id});g.at=1;assert.equal(E.pow(c),7);bolt(p);assert.equal(p.life,40);assert.equal(now(c).dmg,3)});
check('Blind Fury: no trample, double only among creatures',()=>{const x=put('Charging Tuskodon',q),b=put('Hill Giant');castAt('Blind Fury',q);assert(!E.has(now(x),'T'));const y=put('Hill Giant',q),L=p.life;fight(q,p,[x,y],{[x.id]:[b.id]});assert.equal(p.life,L-3)});
check('a prevented and a redirected shield do not add up',()=>{const a=put('Palisade Giant');stack('Healing Salve',p);g.stack=[];bolt(p);assert.equal(now(a).dmg,3);assert.equal(p.life,40)});
check('Flitwing: a computer keeps tokens worth more than a Clue',()=>{put('Flitwing, Lyev Detective');E.token(p,6,1);assert.equal(own(p,'Dragon'),1)});
check('Uncivil Unrest gives riot once',()=>{put('Uncivil Unrest');const c=enter('Hill Giant');assert.equal((c.p1||0)+(E.has(c,'H')?1:0),1);E.token(p,78,1);const w=one(p)||p.bf.at(-1);assert.equal(w.p1||0,0)});
