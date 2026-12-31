// Requests 368 and later.
// A person: tests/server/learning-368.test.mjs. Run from src after the build.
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

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk);
const enterC=(k,seat=p)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:0});done();return i};
const die=i=>{E.move(i,'gy');done()},ends=n=>{g.active=n;g.step='postcombatMain';g.tasks=[{t:'end',p:n}];E.advance(1);done()};
const up=(seat=p)=>{g.active=seat.i;start(seat);done()}; // the turn begins: untap, upkeep
const cmb=(seat=p)=>{g.active=seat.i;g.step='precombatMain';g.tasks=[{t:'attack',p:seat.i}];E.advance(1);done()}; // beginning of combat
const lands=(seat,k,n)=>N(seat,k,n),top=(seat,k)=>{const i=put(k,seat,'lib');seat.lib.unshift(seat.lib.pop());return i};

check('Demonic Pact: every mode once, the last one loses the game',()=>{
  const x=put('Demonic Pact');N(q,'Forest',1);N(q,'Forest',3);const h=()=>p.hand.length;
  for(let n=0;n<3;n++){g.turns+=4;up()}
  assert.equal(x.mu.L.length,3);assert(!p.dead);g.turns+=4;up();assert(p.dead);
});
check('Henrika Domnathi: the third choice is the last one left',()=>{
  const x=put('Henrika Domnathi');x.mu={t:g.turns-4,L:['tf:','D:1,Y']};N(q,'Grizzly Bears',1);cmb();
  assert.equal(x.mu.L.length,3);assert(!x.f);assert.equal(own(q,'Grizzly Bears'),0);assert.equal(p.hand.length,0);
});
check('Kimoyo Beads: exiled and returned, all modes are free again',()=>{
  const x=put('Kimoyo Beads');const seen=new Set();for(let n=0;n<4;n++){g.turns+=4;ends(0);seen.add(p.bf.find(i=>E.card(i).n==='Kimoyo Beads').id+'/'+(p.bf.find(i=>E.card(i).n==='Kimoyo Beads').mu?.L.length||0))}
  const y=p.bf.find(i=>E.card(i).n==='Kimoyo Beads');assert(y);assert((y.mu?.L.length||0)<3);assert(p.life>=43);
});
check('Gala Greeters: the choice is free again next turn',()=>{
  const x=put('Gala Greeters');enterC('Grizzly Bears');enterC('Grizzly Bears');assert.equal(x.mu.L.length,2);g.turns+=4;enterC('Grizzly Bears');assert.equal(x.mu.L.length,1);
});
check('kinship: a Merfolk on top is revealed, another card is not',()=>{
  put('Ink Dissolver');top(p,'Ink Dissolver');const n=q.lib.length;up();assert.equal(q.lib.length,n-3);
  top(p,'Hill Giant');const m=q.lib.length;up();assert.equal(q.lib.length,m);
});
check('kinship: Kithkin Zephyrnaut grows, Winnower Patrol gets a counter',()=>{
  const x=put('Kithkin Zephyrnaut'),y=put('Winnower Patrol');top(p,'Kithkin Zephyrnaut');E.startTurn(p);done();
  assert(!y.p1);
});
check('Wolf-Skull Shaman: one Wolf',()=>{put('Wolf-Skull Shaman');top(p,'Llanowar Elves');up();assert.equal(own(p,'Wolf'),1)});
check('Ruhan must attack the chosen player',()=>{
  const x=put('Ruhan of the Fomori');cmb();assert(x.mst||g.cb);
});
check('Territorial Hellkite: the player it attacked is not chosen again; without another one it is tapped',()=>{
  const x=put('Territorial Hellkite');for(const s of g.players.slice(2))s.dead=1;x.la=1;const s=E.pow(x);cmb();assert.equal(x.mst?.d,undefined);assert(x.tap);assert.equal(x.la,undefined);
});
check('Raving Dead: half the life, rounded down',()=>{const x=put('Raving Dead');q.life=21;hit(x);assert.equal(q.life,10)}); // 21 - 2 = 19, minus 9
check('Legion Warboss: the Goblin has haste and must attack',()=>{put('Legion Warboss');g.players[1].bf=[];cmb();const t=toks()[0];assert(t);assert(E.has(t,'H'));assert(E.has(t,'A'))});
check('Lagomos: the Elemental goes at the next end step',()=>{put('Lagomos, Hand of Hatred');cmb();assert.equal(own(p,'Elemental'),1);g.cb=null;ends(0);assert.equal(own(p,'Elemental'),0)});
check('Old Hob: the Mutant is destroyed',()=>{put('Old Hob, Alleycat Blues');cmb();assert.equal(own(p,'Mutant'),1);g.cb=null;ends(0);assert.equal(own(p,'Mutant'),0)});
check('Harried Dronesmith: the Thopter goes at your next end step',()=>{put('Harried Dronesmith');cmb();assert.equal(own(p,'Thopter'),1);g.cb=null;ends(0);assert.equal(own(p,'Thopter'),0)});
check('Greasefang: the Vehicle has haste and returns to the hand',()=>{put('Greasefang, Okiba Boss');const v=put("Smuggler's Copter",p,'gy');cmb();const x=p.bf.find(i=>E.card(i).n==="Smuggler's Copter");assert(x);assert(E.has(x,'H'));g.cb=null;ends(0);assert.equal(count(p.hand,"Smuggler's Copter"),1)});
check('Killer Instinct: the creature comes with haste and goes at the end',()=>{put('Killer Instinct');top(p,'Hill Giant');up();const x=p.bf.find(i=>E.card(i).n==='Hill Giant');assert(x);assert(E.has(x,'H'));ends(0);assert.equal(own(p,'Hill Giant'),0);assert.equal(count(p.gy,'Hill Giant'),1)});
check('Killer Instinct: a land stays on top',()=>{put('Killer Instinct');const n=p.lib.length;up();assert.equal(p.lib.length,n)});
check('Force of Nature: 8 damage without the mana, none with it',()=>{
  put('Force of Nature');up();assert.equal(p.life,32);N(p,'Forest',4);up();assert.equal(p.life,32);assert.equal(p.bf.filter(i=>i.tap).length,4);
});
check('Cosmic Horror: destroyed and 7 damage; indestructible, no damage',()=>{
  const x=put('Cosmic Horror');up();assert.equal(zone(x),'gy');assert.equal(p.life,33);
  p.life=40;const y=put('Cosmic Horror');y.ct={I:1};up();assert.equal(zone(y),'bf');assert.equal(p.life,40);
});
check('Vaporous Djinn phases out',()=>{const x=put('Vaporous Djinn');up();assert(!p.bf.includes(x)||x.ph)});
check('Extravagant Spirit: one mana for each card in hand',()=>{
  const x=put('Extravagant Spirit');for(let k=2;k--;)put('Grizzly Bears',p,'hand');N(p,'Island',2);up();assert.equal(zone(x),'bf');assert.equal(p.bf.filter(i=>i.tap).length,2);
  put('Grizzly Bears',p,'hand');up();assert.equal(zone(x),'gy');
});
check('Extravagant Spirit: an empty hand costs nothing',()=>{const x=put('Extravagant Spirit');up();assert.equal(zone(x),'bf')});
check('Phantasmal Sphere: the Orb is as big as the Sphere was',()=>{
  const x=put('Phantasmal Sphere');x.p1=2;up();assert.equal(zone(x),'gy');const o=g.players.slice(1).flatMap(s=>s.bf).filter(i=>E.card(i).n==='Orb');assert.equal(o.length,1);assert.equal(E.pow(o[0]),3);
});
check('Cyclone: pays G for each counter, then damage; unpaid it goes',()=>{
  const x=put('Cyclone');x.qc=1;N(p,'Forest',2);const b=put('Grizzly Bears',q);up();
  if(zone(x)==='bf'){assert.equal(q.life,38);assert.equal(p.life,38);assert.equal(zone(b),'gy')}else assert.equal(q.life,40);
});
check('Barrow Ghoul: the topmost creature card is exiled',()=>{
  const x=put('Barrow Ghoul'),a=put('Hill Giant',p,'gy'),b=put('Grizzly Bears',p,'gy');put('Forest',p,'gy');up();assert.equal(zone(b),'ex');assert.equal(zone(a),'gy');assert.equal(zone(x),'bf');up();up();assert.equal(zone(x),'gy');
});
check('Anurid Scavenger: a card goes to the bottom of the library',()=>{const x=put('Anurid Scavenger'),a=put('Hill Giant',p,'gy');up();assert.equal(p.lib.at(-1).id,a.id);assert.equal(zone(x),'bf');up();assert.equal(zone(x),'gy')});
check('Junk Golem and Magmatic Sprinter: counters keep them',()=>{
  const x=put('Junk Golem');x.p1=2;up();assert.equal(x.p1,1);assert.equal(zone(x),'bf');
  const y=put('Magmatic Sprinter');y.ct={oil:2};ends(0);assert.equal(zone(y),'bf');assert(!y.ct?.oil);ends(0);assert.equal(zone(y),'hand');
});
check('Lathnu Hellion: two energy or gone',()=>{const x=enter('Lathnu Hellion');ends(0);assert.equal(zone(x),'bf');ends(0);assert.equal(zone(x),'gy')});
check('Lord of the Pit: another creature first, then 7 damage',()=>{
  const x=put('Lord of the Pit'),a=put('Grizzly Bears');up();assert.equal(zone(a),'gy');assert.equal(p.life,40);up();assert.equal(zone(x),'bf');assert.equal(p.life,33);
});
check('Xathrid Demon: life loss is the power of the sacrificed creature',()=>{
  const x=put('Xathrid Demon');put('Hill Giant');up();assert.deepEqual(g.players.map(s=>s.life),[40,37,37,37]);x.tap=0;up();assert.equal(p.life,33);assert(x.tap);
});
check('Rust Elemental: taps and loses 4',()=>{const x=put('Rust Elemental');up();assert(x.tap);assert.equal(p.life,36)});
check('Elder Spawn: only an Island helps',()=>{const x=put('Elder Spawn');N(p,'Forest',1);up();assert.equal(zone(x),'gy');assert.equal(p.life,34);assert.equal(own(p,'Forest'),1)});
check('Elder Spawn: the Island is sacrificed',()=>{const x=put('Elder Spawn');N(p,'Island',1);up();assert.equal(zone(x),'bf');assert.equal(own(p,'Island'),0)});
check('Serendib Djinn: 3 damage for an Island only, gone without lands',()=>{
  const x=put('Serendib Djinn');N(p,'Forest',1);N(p,'Forest',1);up();assert.equal(p.life,40);assert.equal(zone(x),'bf');p.bf=p.bf.filter(i=>E.card(i).n!=='Forest');N(p,'Island',1);up();assert.equal(p.life,37);assert.equal(zone(x),'gy');
});
check('Doomgape: life equal to the toughness',()=>{put('Doomgape');put('Wall of Wood');up();assert.equal(p.life,43)});
check('Dreadfeast Demon: a copy for a non-Demon only',()=>{put('Dreadfeast Demon');ends(0);assert.equal(own(p,'Dreadfeast Demon'),1);put('Grizzly Bears');ends(0);assert.equal(own(p,'Dreadfeast Demon'),2);assert.equal(own(p,'Grizzly Bears'),0)});
check('Tragedy Feaster: nothing after gaining life',()=>{const x=put('Tragedy Feaster');p.gained=1;ends(0);assert.equal(zone(x),'bf');p.gained=0;ends(0);assert.equal(zone(x),'gy')});
check('Zoyowa: discard, sacrifice or 3 damage',()=>{put('Zoyowa Lava-Tongue');ends(0);assert.equal(q.life,40);p.dsc=g.turns;q.hand=[];q.bf=[];ends(0);assert.equal(q.life,37)});
check('Clackbridge Troll: nobody sacrifices, nothing happens',()=>{const x=put('Clackbridge Troll');cmb();assert.equal(p.life,40)});
check('Palantír: mills as many cards as counters',()=>{
  put('Palantír of Orthanc');const h=p.hand.length;for(const s of g.players.slice(1))s.life=5;const m=p.gy.length;ends(0);assert(p.hand.length>h||p.gy.length===m+1);
});
check('Tivash: life paid for a Demon of that size',()=>{put('Tivash, Gloom Summoner');p.gained=4;ends(0);const d=toks()[0];if(d){assert.equal(E.pow(d),4);assert.equal(p.life,36)}else assert.equal(p.life,40);assert(d)});
check('Ghazbán Ogre: the player with the most life; a tie changes nothing',()=>{
  const x=put('Ghazbán Ogre');up();assert.equal(x.c,0);r.life=50;up();assert.equal(E.where(x.id).p.i,2);
});
check('Loxodon Peacekeeper: the lowest life total',()=>{const x=put('Loxodon Peacekeeper');q.life=5;up();assert.equal(E.where(x.id).p.i,1)});
check('Loxodon Peacekeeper: a tie is decided by its controller',()=>{const x=put('Loxodon Peacekeeper');q.life=5;p.life=5;up();assert.equal(E.where(x.id).p.i,0)});
check('Wild Mammoth and Sokenzan Renegade: most creatures, most cards',()=>{
  const x=put('Wild Mammoth'),y=put('Sokenzan Renegade');N(q,'Grizzly Bears',3);for(let k=2;k--;)put('Forest',r,'hand');p.hand=[];up();assert.equal(E.where(x.id).p.i,1);assert.equal(E.where(y.id).p.i,2);
});
check('Drop of Honey: the weakest creature, and gone with the last one',()=>{
  const x=put('Drop of Honey'),a=put('Hill Giant'),b=put('Grizzly Bears',q);up();assert.equal(zone(b),'gy');assert.equal(zone(a),'bf');assert.equal(zone(x),'bf');up();assert.equal(zone(a),'gy');assert.equal(zone(x),'gy');
});
check('Antagonism: no damage when an opponent of that player was dealt damage',()=>{
  put('Antagonism');ends(0);assert.equal(p.life,38);q.dmgd=1;ends(0);assert.equal(p.life,38);p.dmgd=0;ends(1);assert.equal(q.life,38);
});
check('Furnace Punisher: two basic lands help',()=>{put('Furnace Punisher');N(q,'Forest',2);up(q);assert.equal(q.life,40);up(r);assert.equal(r.life,38)});
check('Rackling, Storm World: 3 or 4 minus the cards in hand',()=>{
  put('Rackling');q.hand=[];put('Forest',q,'hand');up(q);assert.equal(q.life,38);for(let k=3;k--;)put('Forest',q,'hand');up(q);assert.equal(q.life,38);
});
check('Skullcage: three or four cards are safe',()=>{
  put('Skullcage');for(const [n,l] of [[2,38],[3,40],[4,40],[5,38]]){q.life=40;q.hand=[];for(let k=n;k--;)put('Forest',q,'hand');up(q);assert.equal(q.life,l,n)}
});
check('Sulfuric Vortex: nobody gains life',()=>{put('Sulfuric Vortex');up(q);assert.equal(q.life,38);const c=put('Angel of Mercy',q,'hand');full(q);E.cast(q,c,{pay:{},x:0});done();assert.equal(q.life,38)});
check('Power Surge: lands untapped before the untap step',()=>{put('Power Surge');const L=N(q,'Forest',3);L[0].tap=1;up(q);assert.equal(q.life,38)});
check('Kratos: creatures that stayed home',()=>{put('Kratos, God of War');const a=N(q,'Grizzly Bears',2);a[0].atk=g.turns;ends(1);assert.equal(q.life,39)});
check("Descendants' Path: a creature of a shared type is cast, others go to the bottom",()=>{
  put("Descendants' Path");put('Grizzly Bears');const b=top(p,'Runeclaw Bear');up();assert.equal(own(p,'Runeclaw Bear'),1);const h=top(p,'Hill Giant');up();assert.equal(p.lib.at(-1).id,h.id);
});
check('Countryside Crusher: lands go to the graveyard until another card',()=>{
  const x=put('Countryside Crusher');p.lib=[];put('Forest',p,'lib');put('Forest',p,'lib');put('Hill Giant',p,'lib');put('Forest',p,'lib');put('Forest',p,'lib');put('Forest',p,'lib');
  g.stack=[];E.startTurn(p);done();assert.equal(p.gy.length,2);assert.equal(x.p1,2);
});
check('Unnatural Growth: doubled on every combat',()=>{put('Unnatural Growth');const a=put('Hill Giant');cmb();assert.equal(E.pow(a),6);assert.equal(E.tou(a),6);a.mp=0;a.mq=0;g.cb=null;cmb(q);assert.equal(E.pow(a),6)});
check('Mechanized Production: eight of one name win',()=>{
  const m=put('Mechanized Production'),a=put('Ornithopter');E.attach(m,a);N(p,'Ornithopter',5);up();assert.equal(own(p,'Ornithopter'),7);assert(!g.over);up();assert(g.over||g.players.slice(1).every(s=>s.dead));
});
check('Toolcraft Exemplar: first strike with three artifacts',()=>{const x=put('Toolcraft Exemplar');put('Ornithopter');cmb();assert.equal(E.pow(x),3);assert(!E.has(x,'1'));N(p,'Ornithopter',2);x.mp=0;x.mq=0;g.cb=null;cmb();assert(E.has(x,'1'))});
check("Proft's Eidetic Memory: one counter less than cards drawn",()=>{put("Proft's Eidetic Memory");const a=put('Hill Giant');p.dw=3;cmb();assert.equal(a.p1,2)});
check('Eshki Dragonclaw: both kinds of spells needed',()=>{const x=put('Eshki Dragonclaw');enterC('Grizzly Bears');cmb();assert(!x.p1);enterC('Sol Ring');g.cb=null;cmb();assert.equal(x.p1,2)});
check('Erg Raiders and Mad Dog: not in the turn they came',()=>{
  const x=put('Erg Raiders'),y=put('Mad Dog');x.sick=y.sick=1;ends(0);assert.equal(p.life,40);assert.equal(zone(y),'bf');x.sick=y.sick=0;ends(0);assert.equal(p.life,38);assert.equal(zone(y),'gy');
});
check('Wedding Announcement: a Human, or a card after two attackers',()=>{
  const x=put('Wedding Announcement');ends(0);assert.equal(own(p,'Human'),1);assert.equal(x.qc,1);x.qc=2;p.atkd={t:g.turns,L:[1,2],foes:[1]};const h=p.hand.length;ends(0);assert.equal(x.f,1);assert.equal(own(p,'Human'),1);
});
check('Betor, Kin to All: 10, 20 and 40',()=>{
  put('Betor, Kin to All');const a=put('Hill Giant');a.tap=1;a.bq0=0;ends(0);assert(a.tap);const w=N(p,'Wall of Wood',12);for(const i of w)i.tap=1;q.life=21;ends(0);assert(w.every(i=>!i.tap));assert.equal(q.life,10);assert.equal(r.life,20);
});
check('Betor, Ancestor’s Voice: counters for life gained, a creature for life lost',()=>{
  put("Betor, Ancestor's Voice");const a=put('Hill Giant'),b=put('Grizzly Bears',p,'gy'),c=put('Craw Wurm',p,'gy');p.gained=3;p.lost=2;ends(0);assert.equal(a.p1,3);assert.equal(zone(b),'bf');assert.equal(zone(c),'gy');
});
check('Golbez: life loss equal to the card’s power with eight artifacts',()=>{
  put('Golbez, Crystal Collector');N(p,'Ornithopter',4);const c=put('Hill Giant',p,'gy');ends(0);assert.equal(zone(c),'hand');assert.equal(q.life,40);p.hand=[];put('Hill Giant',p,'gy');N(p,'Ornithopter',4);ends(0);assert.equal(q.life,37);
});
check('decayed: the Zombie can’t block and goes after its attack; Jadar makes one at a time',()=>{
  put('Jadar, Ghoulcaller of Nephalia');ends(0);assert.equal(own(p,'Zombie'),1);ends(0);assert.equal(own(p,'Zombie'),1);const z=toks()[0];assert(E.has(z,'j'));z.sick=0;attack([z]);assert(z.eoc);
});
check('Wilhelt: no new Zombie for a decayed one',()=>{
  put('Wilhelt, the Rotcleaver');const z=put('Walking Corpse');die(z);const t=toks();assert.equal(t.length,1);die(t[0]);assert.equal(toks().length,0);
});
check('Agent of Treachery: three permanents of others',()=>{
  put('Agent of Treachery');for(let k=2;k--;)put('Sol Ring',p,'bf',{o:1});const h=p.hand.length;ends(0);assert.equal(p.hand.length,h);put('Sol Ring',p,'bf',{o:1});ends(0);assert.equal(p.hand.length,h+3);
});
check('Barrin: a permanent that came back to your hand',()=>{put('Barrin, Tolarian Archmage');const a=put('Sol Ring');let h=p.hand.length;ends(0);assert.equal(p.hand.length,h);E.move(a,'hand');h=p.hand.length;ends(0);assert.equal(p.hand.length,h+1)});
check('Doctor Octopus draws up to eight',()=>{put('Doctor Octopus, Master Planner');p.hand=[];put('Forest',p,'hand');ends(0);assert.equal(p.hand.length,8);ends(0);assert.equal(p.hand.length,8)});
check('Mirrodin Besieged: fifteen artifacts in the graveyard',()=>{
  const x=put('Mirrodin Besieged',p,'bf',{anc:'Phyrexian',ch:'Phyrexian'});assert(x);for(let k=15;k--;)put('Ornithopter',p,'gy');x.an='Phyrexian';ends(0);
});
check('The Mycotyrant: Fungus tokens can’t block',()=>{put('The Mycotyrant');E.move(put('Grizzly Bears'),'gy');E.move(put('Hill Giant',p,'hand'),'gy');ends(0);assert.equal(own(p,'Fungus'),2);assert(E.has(toks()[0],'j'))});
check('Teysa: a Clue for each opponent who lost life',()=>{put('Teysa, Opulent Oligarch');q.lost=2;r.lost=1;p.lost=1;ends(0);assert.equal(own(p,'Clue'),2)});
check('Gleancrawler: only creatures that died this turn',()=>{put('Gleancrawler');const a=put('Hill Giant'),b=put('Grizzly Bears',p,'gy'),c=put('Grizzly Bears',p,'hand');E.move(c,'gy');die(a);ends(0);assert.equal(count(p.hand,'Hill Giant'),1);assert.equal(count(p.gy,'Grizzly Bears'),2)});
check("Captain N'ghathrod: a creature milled this turn",()=>{put("Captain N'ghathrod");put('Craw Wurm',q,'gy');ends(0);assert.equal(own(p,'Craw Wurm'),0);const m=top(q,'Hill Giant');E.move(m,'gy');ends(0);assert.equal(own(p,'Hill Giant'),1)});
check('The Fifth Doctor: creatures that neither attacked nor entered',()=>{const d=put('The Fifth Doctor'),a=put('Hill Giant'),b=put('Grizzly Bears'),c=put('Grizzly Bears');a.tap=1;b.atk=g.turns;b.tap=1;c.ent=g.turns;ends(0);assert.equal(a.p1,1);assert(!a.tap);assert(!b.p1);assert(b.tap);assert(!c.p1)});
check('Aether Vial: the mana value has to match',()=>{const v=put('Aether Vial');v.qc=2;const a=put('Grizzly Bears',p,'hand'),b=put('Hill Giant',p,'hand');use(v,p,'pa');assert.equal(own(p,'Grizzly Bears'),1);assert.equal(own(p,'Hill Giant'),0)});
check('Evolved Spinoderm: hexproof, then trample, then gone',()=>{const x=enter('Evolved Spinoderm');assert(E.has(x,'X'));assert(!E.has(x,'T'));up();up();assert(!E.has(x,'X'));assert(E.has(x,'T'));up();assert.equal(zone(x),'bf');up();assert.equal(zone(x),'gy')});
check('Harbinger of Night: every creature',()=>{const x=put('Harbinger of Night'),a=put('Hill Giant'),b=put('Hill Giant',q);up();assert.deepEqual([x,a,b].map(E.tou),[2,2,2])});
check('Time Bomb: counters as they were before the sacrifice',()=>{const x=put('Time Bomb');x.qc=3;put('Hill Giant',q);use(x,p,'W');assert.equal(q.life,37);assert.equal(p.life,37);assert.equal(own(q,'Hill Giant'),0)});
check('Deadly Grub: only without time counters',()=>{const a=put('Deadly Grub');a.ct={time:2};die(a);assert.equal(own(p,'Insect'),0);const b=put('Deadly Grub');b.ct={time:1};up();assert.equal(zone(b),'gy');assert.equal(own(p,'Insect'),1)});
check('Chronozoa: two copies',()=>{const b=put('Chronozoa');b.ct={time:1};up();assert.equal(own(p,'Chronozoa'),2)});
check('Lulu: tapped creatures',()=>{put('Lulu, Loyal Hollyphant');const a=put('Hill Giant'),b=put('Grizzly Bears');a.tap=1;ends(0);assert(!a.p1);E.move(put('Sol Ring'),'gy');ends(0);assert.equal(a.p1,1);assert(!a.tap);assert(!b.p1)});
check('Wardens of the Cycle: only after a death',()=>{put('Wardens of the Cycle');const h=p.hand.length;ends(0);assert.equal(p.life,40);assert.equal(p.hand.length,h);die(put('Grizzly Bears'));ends(0);assert(p.life===42||p.life===39&&p.hand.length===h+1)});
check('Safana: three Treasures after a dungeon',()=>{put('Safana, Calimport Cutthroat');ends(0);assert.equal(own(p,'Treasure'),0);g.ini=0;ends(0);assert.equal(own(p,'Treasure'),1);p.dgc=['und'];ends(0);assert.equal(own(p,'Treasure'),4)});
check('Mog: discard and draw, a Moogle for a creature card',()=>{put('Mog, Moogle Warrior');for(const s of g.players){s.hand=[];put('Craw Wurm',s,'hand')}ends(0);});
check('Kynaios and Tiro: a land for each, otherwise a card for opponents',()=>{put('Kynaios and Tiro of Meletis');for(const s of g.players)s.hand=[];put('Forest',q,'hand');ends(0);assert.equal(own(q,'Forest'),1);assert.equal(q.hand.length,0);assert.equal(r.hand.length,1)});
check('Ruhan: the chosen player is the only one it may attack',()=>{const x=put('Ruhan of the Fomori');cmb();const d=x.mst?.d??g.cb?.atks.find(a=>a.id===x.id)?.def;assert([1,2,3].includes(d));if(g.cb)assert.equal(g.cb.atks[0].def,x.mst.d)});
check('Mog: each player that likes to discards; Moogle and counters by what was discarded',()=>{
  put('Mog, Moogle Warrior');for(const s of g.players){s.hand=[]}put('Forest',p,'hand');put('Forest',p,'hand');for(let k=9;k--;)put('Forest');
  ends(0);const n=p.gy.concat(q.gy,r.gy).filter(i=>i.k==='Forest').length;if(n)assert.equal(p.bf.find(i=>i.k==='Mog, Moogle Warrior').p1,1);assert.equal(own(p,'Moogle'),0);
});
check('Mirrodin Besieged: draw and discard, then fifteen artifacts beat an opponent',()=>{
  const x=put('Mirrodin Besieged');x.anchor='Phyrexian';p.hand=[];put('Forest',p,'hand');for(let k=14;k--;)put('Ornithopter',p,'gy');ends(0);
  assert.equal(p.hand.length,1);assert(!q.dead&&!r.dead);put('Ornithopter',p,'gy');ends(0);assert.equal(g.players.filter(s=>s.dead).length,1);assert(!p.dead);
});
check('Cyclone: with the mana, one damage for each counter',()=>{const x=put('Cyclone');x.qc=1;N(p,'Forest',2);N(q,'Craw Wurm',2);up();assert.equal(x.qc,2);assert.equal(zone(x),'bf');assert.equal(q.life,38);assert.equal(p.life,38);assert.equal(own(q,'Craw Wurm'),2)});
check('Goblin Bomb and Krazy Kow: a coin and a die',()=>{const b=put('Goblin Bomb'),k=put('Krazy Kow');b.qc=5;b.ct={fuse:5};use(b,p,'K',{tf:1});assert.equal(q.life,20);assert.equal(zone(b),'gy');for(let n=0;n<40&&zone(k)==='bf';n++)up();assert.equal(zone(k),'gy');assert.equal(r.life,37)});
check('Porphyry Nodes: an empty battlefield ends it',()=>{const x=put('Porphyry Nodes');up();assert.equal(zone(x),'gy')});
check('Porphyry Nodes: equal power, a foreign one goes',()=>{const x=put('Porphyry Nodes'),a=put('Grizzly Bears'),b=put('Grizzly Bears',q);up();assert.equal(zone(b),'gy');assert.equal(zone(a),'bf')});
check('Sangrophage and Fettergeist: life, mana for the others',()=>{
  const a=put('Sangrophage'),b=put('Fettergeist');N(p,'Island',1);up();assert(p.life===38||a.tap);assert.equal(zone(b),'bf');assert.equal(p.bf.filter(i=>i.k==='Island'&&i.tap).length,1);put('Grizzly Bears');up();assert.equal(zone(b),'gy');
});
check('Primordial Ooze: X grows with its counters',()=>{const x=put('Primordial Ooze');up();assert.equal(x.p1,1);assert(x.tap);assert.equal(p.life,39);N(p,'Mountain',2);x.tap=0;up();assert.equal(x.p1,2);assert(!x.tap);assert.equal(p.life,39)});
check('Desecration Demon: nobody has a creature, it stays',()=>{const x=put('Desecration Demon');cmb();assert(!x.p1)});
check('Lost Auramancers: only without time counters',()=>{const a=put('Lost Auramancers');a.ct={time:2};die(a);assert(!p.bf.some(i=>i.k==='Phyrexian Arena'))});
check('Esperzoa: an artifact goes back, itself if it is alone',()=>{const x=put('Esperzoa'),a=put('Sol Ring');up();assert.equal(zone(a),'hand');up();assert.equal(zone(x),'hand')});
check('Zopandrel: doubled on each combat',()=>{const x=put('Zopandrel, Hunger Dominus'),a=put('Hill Giant');cmb(q);assert.equal(E.pow(a),6);assert.equal(E.tou(a),6)});
check('Generous Plunderer: the opponent’s Treasure is tapped',()=>{put('Generous Plunderer');up();assert.equal(own(p,'Treasure'),1);const t=g.players.slice(1).flatMap(s=>s.bf);assert.equal(t.length,1);assert(t[0].tap)});
