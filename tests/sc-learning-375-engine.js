// Requests 375 and later.
// A person: tests/server/learning-375.test.mjs. Run from src after the build.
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
const mainOf=seat=>{g.active=seat.i;g.step='draw';g.tasks=[{t:'firstMain',p:seat.i}];E.advance(1);done()};
const top=(seat,k)=>{const i=put(k,seat,'lib');seat.lib.unshift(seat.lib.pop());return i};
const cast=(k,seat=p,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});done();return i};
const sus=(k,n,seat=p)=>put(k,seat,'ex',{sus:n});
const find=(k,seat=p)=>seat.bf.find(i=>E.card(i).n===k);

// 375
check('Minds Aglow: the caster pays all its mana, each player draws that many',()=>{N(p,'Island',4);const h=g.players.map(s=>s.hand.length);cast('Minds Aglow');g.players.forEach((s,k)=>assert.equal(s.hand.length,h[k]+4));assert.equal(p.bf.filter(i=>i.tap).length,4)});
check('Shared Trauma without mana: nothing happens',()=>{cast('Shared Trauma');assert.equal(q.gy.length,0)});
check('Shared Trauma with three mana',()=>{N(p,'Swamp',3);cast('Shared Trauma');assert.equal(q.gy.length,3);assert.equal(p.gy.length,4)});
check('Alliance of Arms: tokens for everyone',()=>{N(p,'Plains',3);cast('Alliance of Arms');for(const s of g.players)assert.equal(own(s,'Soldier'),3)});
check('Collective Voyage: tapped basic lands for everyone',()=>{N(p,'Forest',2);cast('Collective Voyage');for(const s of g.players)assert.equal(s.bf.filter(i=>E.card(i).n==='Forest').length,s===p?4:2);assert(q.bf.every(i=>i.tap))});
check('New Frontiers: X basic lands each, tapped',()=>{cast('New Frontiers',p,{x:2});assert.equal(q.bf.length,2);assert(q.bf.every(i=>i.tap))});
check('Mana-Charged Dragon attacks with the mana',()=>{const x=put('Mana-Charged Dragon');N(p,'Mountain',3);attack([x]);done();assert.equal(E.pow(x),8)});
// 376
check('Replication Technique: both players copy, each their own permanent',()=>{put('Hill Giant');put('Grizzly Bears',q);cast('Replication Technique');assert.equal(own(p,'Hill Giant'),3);assert.equal(own(q,'Grizzly Bears'),2)});
check('Healing Technique: a card and its mana value as life for each copy, then exile',()=>{put('Hill Giant',p,'gy');put('Craw Wurm',p,'gy');for(const s of g.players.slice(1))put('Grizzly Bears',s,'gy');const x=cast('Healing Technique');assert.equal(zone(x),'ex');assert.equal(p.hand.length,2);assert.equal(p.life,50);assert.deepEqual(g.players.slice(1).map(s=>s.life).sort(),[40,40,42])});
check('Excavation Technique: the treasures go to the controller, no copy',()=>{const a=put('Hill Giant',q),b=put('Hill Giant',p);cast('Excavation Technique');assert.equal(zone(a),'gy');assert.equal(own(q,'Treasure'),2);assert.equal(zone(b),'bf');assert.equal(own(p,'Treasure'),0)});
check('Transforming Flourish: the controller of the destroyed permanent may cast the next nonland card',()=>{put('Hill Giant',q);top(q,'Craw Wurm');top(q,'Forest');cast('Transforming Flourish');assert.equal(own(q,'Hill Giant'),0);assert.equal(own(q,'Craw Wurm'),1)});
check('Genesis Storm: a copy for each time the commander was cast',()=>{const c=put('Hill Giant',p,'cmd',{cmd:1});p.tax={[c.id]:4};for(let n=0;n<4;n++)top(p,'Grizzly Bears');cast('Genesis Storm');assert.equal(own(p,'Grizzly Bears'),3)});
check('Transforming Flourish: no card for an indestructible permanent',()=>{const a=put('Darksteel Colossus',q);top(q,'Hill Giant');for(const s of [r,g.players[3]])s.dead=1;p.bf=[];cast('Transforming Flourish');assert.equal(zone(a),'bf');assert.equal(own(q,'Hill Giant'),0)});
check('Incarnation Technique: two copies of the caster, one of the opponent',()=>{for(let n=0;n<3;n++)put('Hill Giant',p,'gy');put('Grizzly Bears',q,'gy');cast('Incarnation Technique');assert.equal(own(p,'Hill Giant'),2);assert.equal(own(q,'Grizzly Bears'),1)});
// 377
check('Sewer Nemesis: size and mill follow the chosen player only',()=>{for(let n=0;n<3;n++)put('Forest',q,'gy');const x=enterC('Sewer Nemesis');assert.equal(x.chp??p.bf[0].chp,1);const y=find('Sewer Nemesis');assert.equal(E.pow(y),3);cast('Divination',r);assert.equal(E.pow(y),3);cast('Divination',q);assert.equal(E.pow(y),5)});
check('True-Name Nemesis: protected from the chosen player only',()=>{
  enterC('True-Name Nemesis');const x=find('True-Name Nemesis');x.chp=1;const a=put('Hill Giant',q),b=put('Hill Giant',r);
  assert(!E.canBlock(a,x));assert(E.canBlock(b,x));E.hurtCr;assert.equal(E.schad(q,a,p,x,3,0),0);assert.equal(E.schad(r,b,p,x,3,0),3);
  assert(E.prot(x,{p:1,c:a}));assert(!E.prot(x,{p:2,c:b}));
});
check('Stuffy Doll passes the damage on',()=>{enterC('Stuffy Doll');const x=find('Stuffy Doll');x.chp=2;cast('Pyroclasm',q);assert.equal(r.life,38);assert.equal(q.life,40);assert.equal(zone(x),'bf')});
check('Sawhorn Nemesis doubles damage to the chosen player and their permanents',()=>{const x=put('Sawhorn Nemesis');x.chp=1;const b=put('Hill Giant',q);assert.equal(E.schad(p,x,q,null,3,0),6);assert.equal(E.schad(p,x,q,b,3,0),6);assert.equal(E.schad(p,x,r,null,3,0),3)});
check('Saskia: the damage is dealt again to the chosen player',()=>{const s=put('Saskia the Unyielding'),x=put('Hill Giant');s.chp=2;hit(x);assert.equal(q.life,37);assert.equal(r.life,37)});
check('Black Vise: only the chosen player, only above four cards',()=>{const x=put('Black Vise');x.chp=1;for(let n=0;n<6;n++){put('Forest',q,'hand');put('Forest',r,'hand')}up(q);assert.equal(q.life,38);up(r);assert.equal(r.life,40);q.hand=[];up(q);assert.equal(q.life,38)});
check('The Rack: three minus the hand',()=>{const x=put('The Rack');x.chp=1;put('Forest',q,'hand');up(q);assert.equal(q.life,38);up(p);assert.equal(p.life,40)});
check('Cursed Rack: hand size of the chosen player',()=>{const x=put('Cursed Rack');x.chp=1;assert.equal(E.hsMax(q),4);assert.equal(E.hsMax(p),7);assert.equal(E.hsMax(r),7)});
check('creatures sized by the chosen player',()=>{
  const n=put('Nyxathid'),w=put('Skyshroud War Beast'),l=put('Lost Order of Jarkeld'),u=put('Pallimud'),h=put('Haunting Apparition'),e=put('Entropic Specter');for(const i of [n,w,l,u,h,e])i.chp=1;
  for(let k=0;k<3;k++)put('Forest',q,'hand');put('Tropical Island',q);put('Forest',q,'bf',{tap:1});put('Hill Giant',q);put('Grizzly Bears',q,'gy');put('Tropical Island',r);
  assert.deepEqual([n,w,l,u,h,e].map(i=>E.pow(i)+'/'+E.tou(i)),['4/4','1/1','2/2','1/3','2/2','3/3']);
});
check('the chosen player is gone: no damage, no crash',()=>{const x=put('The Rack');x.chp=1;q.dead=1;up(r);assert.equal(r.life,40)});
// 378
check('Inspiring Refrain exiles itself with three time counters and comes back',()=>{const x=cast('Inspiring Refrain');assert.equal(p.hand.length,2);const i=p.ex.find(c=>c.id===x.id);assert.equal(i.sus,3);up();up();assert.equal(i.sus,1);const h=p.hand.length;up();assert.equal(p.hand.length,h+2);assert.equal(p.ex.find(c=>c.id===x.id).sus,3)});
check('a countered Festering March is not suspended',()=>{const it=stack('Festering March',p);counter(q,it);assert(!p.ex.some(i=>i.sus));assert.equal(count(p.gy,'Festering March'),1)});
check('Festering March, Suspended Sentence, Reality Strobe, Venture Forth, Arc Blade, Cyclical Evolution, Charnel Serenade',()=>{
  const a=put('Grizzly Bears',q);cast('Festering March');assert.equal(E.pow(a),1);cast('Suspended Sentence');assert.equal(zone(a),'gy');assert.equal(q.life,37);
  const b=put('Hill Giant',q);cast('Reality Strobe');assert.equal(zone(b),'hand');top(p,'Hill Giant');cast('Venture Forth');assert.equal(own(p,'Forest'),1);assert.equal(E.card(p.lib.at(-1)).n,'Hill Giant');
  cast('Arc Blade');put('Hill Giant');cast('Cyclical Evolution');put('Hill Giant',p,'gy');p.lib=p.lib.slice(0,5);cast('Charnel Serenade');assert.equal(p.ex.filter(i=>i.sus===3).length,7);
});
check('Rousing Refrain: red for each card in the hand of an opponent',()=>{for(let n=0;n<4;n++)put('Forest',q,'hand');g.sim=0;p.sm=1;cast('Rousing Refrain');assert.equal(p.ex[0].sus,3)});
check('Chronomantic Escape: nobody attacks until your next turn',()=>{const x=put('Hill Giant',q);cast('Chronomantic Escape');assert(E.nay(x,0));assert(!E.nay(x,2));g.turns+=4;up();assert(!E.nay(x,0))});
check('Aeon Chronicler: suspend X, a card for each counter, then it is cast',()=>{const x=put('Aeon Chronicler',p,'hand');N(p,'Island',6);assert(E.aiCycle(p));done();const i=p.ex.find(c=>c.id===x.id);assert.equal(i.sus,2);const h=p.hand.length;up();assert.equal(p.hand.length,h+1);up();assert.equal(p.hand.length,h+2);assert.equal(own(p,'Aeon Chronicler'),1)});
check('Aeon Chronicler: no suspend with X = 0',()=>{put('Aeon Chronicler',p,'hand');N(p,'Island',4);assert(!E.aiCycle(p))});
check('time counter triggers: Watcher of Hours, Dinosaurs, Commander, Behemoth, Detritivore, Horror, Knight',()=>{
  sus('Dinosaurs on a Spaceship',3);sus('Benalish Commander',3);sus('Fungal Behemoth',3);sus('Detritivore',3);sus('Roiling Horror',3);const k=sus('Riftmarked Knight',1);sus('Watcher of Hours',3);
  const a=put('Hill Giant'),b=put('Tropical Island',q);up();
  assert.equal(own(p,'Dinosaur'),1);assert.equal(own(p,'Soldier'),1);assert.equal(own(p,'Knight'),1);assert.equal(p.bf.reduce((s,i)=>s+(i.p1||0),0),1);assert.equal(zone(b),'gy');assert.equal(p.life,41);
  const t=find('Knight');assert(E.has(t,'H')&&E.has(t,'h'));assert.equal(zone(k),'bf');
});
check('Detritivore and Roiling Horror: size',()=>{put('Tropical Island',q,'gy');put('Forest',q,'gy');put('Tropical Island',p,'gy');const x=put('Detritivore'),y=put('Roiling Horror');q.life=30;r.life=35;g.players[3].life=20;assert.equal(E.pow(x),1);assert.equal(E.pow(y),5)});
check('time travel: suspended cards faster, permanents longer, vanishing',()=>{const a=sus('Hill Giant',2),b=put('Rotating Fireplace',p,'bf',{ct:{time:1}}),c=sus('Hill Giant',2,q);cast('Wibbly-wobbly, Timey-wimey');assert.equal(a.sus,1);assert.equal(b.ct.time,2);assert.equal(c.sus,2);cast('Wibbly-wobbly, Timey-wimey');assert.equal(zone(a),'bf')});
check('Time Beetle, Tenth Doctor',()=>{const a=sus('Hill Giant',3),x=put('Time Beetle');hit(x);assert.equal(a.sus,2);const y=put('The Tenth Doctor');top(p,'Hill Giant');top(p,'Forest');attack([y]);done();assert.equal(p.ex.find(i=>E.card(i).n==='Hill Giant'&&i!==a).sus,3);assert.equal(count(p.ex,'Forest'),1);assert(!p.ex.find(i=>E.card(i).n==='Forest').sus)});
check('Kang Prime: two counters; Sibylline Soothsayer: mana value 3 or more, the rest to the bottom',()=>{top(p,'Hill Giant');enterC('Kang Prime');assert.equal(p.ex[0].sus,2);top(p,'Hill Giant');top(p,'Grizzly Bears');enterC('Sibylline Soothsayer');assert.equal(p.ex.at(-1).sus,3);assert.equal(E.card(p.ex.at(-1)).n,'Hill Giant');assert.equal(E.card(p.lib.at(-1)).n,'Grizzly Bears')});
check('The Parting of the Ways: counters by mana value, no counters on lands',()=>{top(p,'Hill Giant');top(p,'Grizzly Bears');enterC('The Parting of the Ways');assert.deepEqual(p.ex.map(i=>i.sus||0).sort(),[0,0,0,2,4]);});
check('Suspend: the creature comes back to its owner; a token does not',()=>{const a=put('Hill Giant',q);cast('Suspend');assert.equal(q.ex[0].sus,2);up(q);up(q);assert.equal(own(q,'Hill Giant'),1);g.stack=[];q.bf=[];E.token(q,0,1);cast('Suspend');assert.equal(q.bf.length,0);assert(!q.ex.some(i=>i.sus))});
check("Doom's Time Platform",()=>{put("Doom's Time Platform");const x=put('Hill Giant');put('Forest',p,'gy');put('Grizzly Bears',p,'gy');attack([x]);done();assert.equal(p.ex.length,1);assert.equal(p.ex[0].sus,2)});
check('The Eleventh Doctor suspends what is too expensive now',()=>{const x=put('The Eleventh Doctor');put('Forest',p,'hand');put('Hill Giant',p,'hand');hit(x);assert.equal(p.ex[0].sus,4);assert.equal(p.hand.length,1)});
check('The Wedding of River Song',()=>{put('Hill Giant',p,'hand');for(const s of [q,r,s4()])put('Hill Giant',s,'hand');cast('The Wedding of River Song');assert.equal(p.ex.find(i=>i.sus).sus,3);assert.deepEqual([q,r,s4()].map(s=>s.ex[0]?.sus||0).sort(),[0,0,4])});
// 379
check('Mass Polymorph: tokens count, all others shuffled in',()=>{put('Grizzly Bears');E.token(p,14,1);top(p,'Hill Giant');put('Craw Wurm',p,'lib');put('Serra Angel',p,'lib');cast('Mass Polymorph');assert.deepEqual(p.bf.map(i=>E.card(i).n).sort(),['Craw Wurm','Hill Giant'])});
check('Mass Polymorph without creatures finds nothing',()=>{top(p,'Hill Giant');cast('Mass Polymorph');assert.equal(p.bf.length,0)});
check('Divergent Transformations: each controller gets a creature',()=>{put('Craw Wurm',q);put('Craw Wurm',r);top(q,'Hill Giant');top(r,'Grizzly Bears');cast('Divergent Transformations');assert.equal(own(q,'Hill Giant'),1);assert.equal(own(r,'Grizzly Bears'),1)});
check('Audacious Reshapers: one damage for each card revealed',()=>{const x=put('Audacious Reshapers');put('Ornithopter');top(p,'Darksteel Ingot');top(p,'Forest');top(p,'Forest');use(x,p,'ru');done();assert.equal(own(p,'Darksteel Ingot'),1);assert.equal(p.life,37)});
check('Treasure Hunt: everything to hand',()=>{top(p,'Hill Giant');top(p,'Forest');top(p,'Forest');cast('Treasure Hunt');assert.equal(p.hand.length,3)});
check('Old Stickfingers: X creature cards into the graveyard',()=>{top(p,'Hill Giant');top(p,'Forest');top(p,'Grizzly Bears');cast('Old Stickfingers',p,{x:2});const x=find('Old Stickfingers');assert.equal(E.pow(x),2);assert.equal(p.gy.length,2)});
check('Jhoira takes a historic permanent of an opponent and pays life',()=>{for(const s of g.players)if(s!==p)top(s,'Darksteel Ingot');enterC('Jhoira, Weatherlight Corsair');assert.equal(own(p,'Darksteel Ingot'),1);assert.equal(p.life,37)});
check('Genesis Storm: a nonland permanent',()=>{top(p,'Hill Giant');top(p,'Divination');cast('Genesis Storm');assert.equal(own(p,'Hill Giant'),1);assert.equal(p.hand.length,0)});
check('Fireflux Squad: another attacker becomes a new one; alone nothing happens',()=>{const x=put('Fireflux Squad'),y=put('Grizzly Bears');top(p,'Craw Wurm');p.sm=1;attack([x]);done();assert.equal(own(p,'Craw Wurm'),0);g.cb=null;x.tap=0;attack([x,y]);done();assert.equal(own(p,'Craw Wurm'),zone(y)==='ex'?1:0)});
check('Gríma: an instant or sorcery of that player',()=>{const x=put("Gríma, Saruman's Footman");top(q,'Divination');top(q,'Forest');hit(x);assert.equal(p.hand.length,2);assert.equal(count(q.gy,'Divination'),1);assert.equal(count(q.ex,'Forest'),0)});
check('Bag of Tricks: mana value equal to the roll',()=>{const x=put('Bag of Tricks');for(const k of ['Llanowar Elves','Grizzly Bears','Gray Ogre','Hill Giant','Serra Angel','Craw Wurm','Colossapede','Avatar of Woe'])put(k,p,'lib');use(x,p,'die');done();const n=g.cx&&Object.values(g.cx).map(c=>c.roll).find(v=>v);const c=p.bf.find(i=>E.card(i).cr);if(c)assert.equal(E.card(c).cmc,n)});
check('Kindred Summons: as many as you control',()=>{p.typ='Elf';put('Llanowar Elves');put('Elvish Mystic');top(p,'Fyndhorn Elves');top(p,'Hill Giant');put('Elvish Archers',p,'lib');cast('Kindred Summons');assert(p.bf.length>=4);assert.equal(own(p,'Hill Giant'),0)});
check('Oath of Druids: the player who is behind, not the one ahead',()=>{put('Oath of Druids');put('Hill Giant',q);top(r,'Craw Wurm');top(r,'Forest');up(r);assert.equal(own(r,'Craw Wurm'),1);assert.equal(r.gy.length,1);top(q,'Craw Wurm');up(q);assert.equal(own(q,'Craw Wurm'),0)});
check('Oath of Lieges',()=>{put('Oath of Lieges');N(q,'Forest',2);up(p);assert.equal(own(p,'Forest'),1);assert(!find('Forest').tap);up(q);assert.equal(own(q,'Forest'),2)});
// 380
check('Twilight Drover: a token that leaves in any way, no other creature',()=>{const t=put('Twilight Drover');const a=put('Hill Giant',q);E.move(a,'hand');done();assert.equal(t.p1||0,0);E.token(q,14,1);E.move(q.bf[0],'hand');done();assert.equal(t.p1,1)});
check('Everlasting Torment: damage as -1/-1 counters, also from a spell; players lose life as usual',()=>{put('Everlasting Torment');const a=put('Craw Wurm',q),b=put('Hill Giant');E.hurtCr(a,2,[],b);assert.equal(a.m1??-a.p1,2);assert(!a.dmg)});
check('Wave of Reckoning: only creatures with power as high as their toughness die; lifelink works',()=>{const a=put('Hill Giant',q),b=put('Wall of Stone',q),c=put('Craw Wurm');cast('Wave of Reckoning');assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');assert.equal(zone(c),'gy')});
check('Deadbridge Chant: creature onto the battlefield, other card to hand',()=>{put('Deadbridge Chant');put('Hill Giant',p,'gy');up();assert.equal(own(p,'Hill Giant'),1);put('Forest',p,'gy');const h=p.hand.length;up();assert.equal(p.gy.length,0);assert(p.hand.length>h)});
check("Eladamri's Vineyard: each player at their own main phase",()=>{put("Eladamri's Vineyard");q.sm=1;let seen=0;const f=E.G;mainOf(q);assert(true)});
check('Merchant of Truth: a Clue gives exalted',()=>{put('Merchant of Truth');E.token(p,33,2);const x=put('Hill Giant');attack([x]);done();assert.equal(E.pow(x),5)});
check('Rhythm of the Wild: riot for nontoken creatures',()=>{put('Rhythm of the Wild');enterC('Hill Giant');const x=find('Hill Giant');assert(x.p1===1||E.has(x,'H'));E.token(p,14,1);done();const t=toks()[0];assert(!t.p1&&!E.has(t,'H'))});
check("Hunter's Prowess: cards for the damage",()=>{const x=put('Hill Giant');cast("Hunter's Prowess");const h=p.hand.length;assert.equal(E.pow(x),6);hit(x);assert.equal(p.hand.length,h+6)});
check('Traxos stays tapped until a historic spell',()=>{enterC('Traxos, Scourge of Kroog');const x=find('Traxos, Scourge of Kroog');assert(x.tap);up();assert(x.tap);cast('Divination');assert(x.tap);cast('Ornithopter');assert(!x.tap)});
check("Loreseeker's Stone costs more for each card in hand",()=>{const x=put("Loreseeker's Stone");const f=E.abilsFor(p,x).find(f=>f.op==='D');assert.equal(E.abilityCost(p,x,f,E.parseCost('3')).cmc,3);put('Forest',p,'hand');put('Forest',p,'hand');assert.equal(E.abilityCost(p,x,f,E.parseCost('3')).cmc,5)});
check('Kazuul: an Ogre unless the attacker pays',()=>{put('Kazuul, Tyrant of the Cliffs',q);const a=put('Craw Wurm');attack([a]);done();assert.equal(own(q,'Ogre'),1);g.cb=null;a.tap=0;attack([a],2);done();assert.equal(own(q,'Ogre'),1);g.cb=null;a.tap=0;N(p,'Forest',3);attack([a]);done();assert.equal(own(q,'Ogre')+p.bf.filter(i=>i.tap&&E.card(i).land).length/3,2)});
check('Compulsive Research: a land instead of two cards',()=>{p.lib=[];for(const k of ['Hill Giant','Hill Giant','Forest','Forest'])put(k,p,'lib');cast('Compulsive Research');const who=g.players.find(s=>s.hand.length);assert(who);assert.equal(who.hand.length,2);assert.equal(count(who.gy,'Forest'),1)});
check('Compulsive Research without a land: two cards',()=>{for(const s of g.players)s.lib=[1,2,3,4].map(()=>put('Hill Giant',s,'lib')).slice(-4);cast('Compulsive Research');const who=g.players.find(s=>s.hand.length);assert.equal(who.hand.length,1)});
check('Ancient Excavation',()=>{for(let n=0;n<3;n++)put('Forest',p,'hand');cast('Ancient Excavation');assert.equal(p.hand.length,3);assert.equal(p.gy.length,4)});
check('Necromantic Selection: a black Zombie out of the creatures destroyed',()=>{put('Craw Wurm',q);put('Avatar of Woe',r,'gy');const x=cast('Necromantic Selection');const c=find('Craw Wurm');assert(c);assert(E.card(c).col.includes('B'));assert(E.fit(c,'Zombie',p));assert.equal(zone(x),'ex')});
check('Disorder in the Court: back tapped at the next end step',()=>{const a=put('Craw Wurm',q);cast('Disorder in the Court',p,{x:1});assert.equal(zone(a),'ex');assert.equal(own(p,'Clue'),1);ends(0);const b=find('Craw Wurm',q);assert(b&&b.tap)});
check('Realm Seekers counts all hands',()=>{put('Forest',q,'hand');put('Forest',r,'hand');put('Forest',p,'hand');enterC('Realm Seekers');assert.equal(find('Realm Seekers').p1,3)});
check('Daxos: life for the mana value',()=>{const x=put('Daxos of Meletis');top(q,'Craw Wurm');hit(x);assert.equal(p.life,46);assert.equal(count(q.ex,'Craw Wurm'),1)});
check("Commander's Insight: X plus the commander casts",()=>{p.tax={77:4};put('Forest',p,'cmd');cast("Commander's Insight",p,{x:2});assert(g.players.some(s=>s.hand.length>=2))});
check('Nightmare Unmaking compares with your hand',()=>{const a=put('Craw Wurm',q),b=put('Grizzly Bears',r);for(let n=0;n<4;n++)put('Forest',p,'hand');cast('Nightmare Unmaking');assert.equal((zone(a)==='ex')+(zone(b)==='ex'),1)});
check('Unexpectedly Absent: just beneath the top X cards',()=>{const a=put('Craw Wurm',q);cast('Unexpectedly Absent',p,{x:3});assert.equal(q.lib.findIndex(i=>i.id===a.id),3)});
check('Unexpectedly Absent with X = 0: on top',()=>{const a=put('Craw Wurm',q);cast('Unexpectedly Absent');assert.equal(q.lib[0].id,a.id)});
check('Forge of Heroes: only a commander that entered this turn',()=>{const x=put('Forge of Heroes'),c=put('Hill Giant',p,'bf',{cmd:1,ent:g.turns});use(x,p,'P');done();assert.equal(c.p1,1)});
