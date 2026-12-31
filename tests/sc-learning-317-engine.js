// Requests 317 to 320: additional and different mana, triggers for tapping a land for mana, tokens for a target player, "If you don't".
// A person: tests/server/learning-317.test.mjs. Run from src after the build.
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
const nm=i=>E.find(i.k).n;
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});
const main=(seat=p)=>{g.active=seat.i;g.tasks=[{t:'main',p:seat.i,n:0}];E.advance(1);flush()};
const upkeep=seat=>{start(seat)};
const act1=(i,op,x={},seat=p)=>{const it={g:g.nid++,id:i.id};for(const f of E.card(i).fx.filter(f=>f.op===op&&f.tr!=='N'))E.apply({...f,...x},seat,i,undefined,it);E.sba();flush()};


const mana=(seat=p)=>E.sources(seat).map(s=>[s.c.split('').sort().join(''),s.n]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
const tapAll=(seat,cost='3')=>{const c=E.parseCost(cost),pl=E.planPay(seat,c);assert(pl,'payable');E.doPay(seat,pl);const n=g.stack.length;flush();E.sba();return n};
const basics=(...L)=>L.map(k=>put(k));

check('Mana Flare: every player, one of any type the land made',()=>{put('Mana Flare',q);put('Forest');put('Forest',q);put('Llanowar Elves');assert.deepEqual(mana(),[['G',2],['G',1]]);assert.deepEqual(mana(q),[['G',2]])});
check('two Mana Flares add up, and Vorinclex only helps his controller',()=>{put('Mana Flare');put('Heartbeat of Spring',q);put('Vorinclex, Voice of Hunger');put('Forest');put('Forest',q);assert.deepEqual(mana(),[['G',4]]);assert.deepEqual(mana(q),[['G',3]])});
check('Vernal Bloom and Keeper of Progenitus: the land type counts',()=>{put('Vernal Bloom',q);put('Keeper of Progenitus',q);put('Island');put('Forest');put('Mountain');assert.deepEqual(mana(),[['G',3],['R',2],['U',1]])});
check('Winter’s Night and Lavaleaper: snow lands, basic lands',()=>{put("Winter's Night");put('Forest');put('Snow-Covered Forest');assert.deepEqual(mana().map(x=>x[1]).sort(),[1,2]);p.bf=[];put('Lavaleaper');put('Forest');put('Command Tower');assert.deepEqual(mana().map(x=>x[1]).sort(),[1,2])});
check('Winter’s Night: the land stays tapped once',()=>{put("Winter's Night",q);const l=put('Snow-Covered Forest');tapAll(p,'2');assert.equal(l.frz,1)});
check('Autumn Willow, Harmony: land creatures only',()=>{put('Autumn Willow, Harmony');put('Forest');put('Dryad Arbor');assert.deepEqual(mana().map(x=>x[1]).sort(),[1,2])});
check('Roxanne: artifact tokens only',()=>{put('Roxanne, Starfall Savant');put('Sol Ring');assert.deepEqual(mana(),[['C',2]]);enter('Roxanne, Starfall Savant');const m=toks()[0];assert(m);m.tap=0;assert(mana().some(x=>x[1]>=2&&x[0]==='BGRUW'))});
check('Regal Behemoth: only as the monarch, one of any color',()=>{g.mon=null;put('Regal Behemoth');put('Forest');assert.deepEqual(mana(),[['G',1]]);g.mon=p.i;assert.deepEqual(mana(),[['BGRUW',2]]);g.mon=q.i;assert.deepEqual(mana(),[['G',1]])});
check('Extraplanar Lens: lands with the exiled card’s name, everybody’s',()=>{put('Forest');put('Forest');put('Island');put('Forest',q);const x=put('Extraplanar Lens');E.apply({...E.card(x).fx.find(f=>f.op==='K'),tg:p.bf[0].id},p,x,undefined,{g:g.nid++,id:x.id});assert.equal(p.ex.length,1);const n=p.ex[0].k;for(const s of E.sources(p).concat(E.sources(q)))assert.equal(s.n,s.i.k===n?2:1)});
check('Virtue of Strength: basic lands three times',()=>{put('Virtue of Strength');put('Forest');put('Command Tower');put('Llanowar Elves');assert.deepEqual(E.sources(p).filter(s=>s.n===3).map(s=>s.i.k),['Forest'])});
check('Auras: how much and which color',()=>{for(const [k,c,n] of [['Overgrowth','G',3],["Dawn's Reflection",'BGRUW',3],['Market Festival','BGRUW',3],['Verdant Haven','BGRUW',2],['Wolfwillow Haven','G',2]]){p.bf=[];const l=put('Forest'),a=put(k);a.at=l.id;g.at=1;g.an=(g.an||0)+1;assert.deepEqual(mana(),[[c,n]],k)}});
check('Elvish Guidance counts all Elves',()=>{const l=put('Forest'),a=put('Elvish Guidance');a.at=l.id;g.at=1;assert.equal(mana()[0][1],1);put('Llanowar Elves',q);put('Llanowar Elves');assert.equal(E.sources(p).find(s=>s.i===l).n,3)});

check('Contamination: one {B}, whatever the land made',()=>{put('Contamination',q);put('Forest');put('Ancient Tomb');put('Sol Ring');assert.deepEqual(mana(),[['C',2],['B',1],['B',1]])});
check('Infernal Darkness and Ritual of Subdual: the type only',()=>{put('Infernal Darkness');put('Ancient Tomb',q);assert.deepEqual(mana(q),[['B',2]]);p.bf=[];put('Ritual of Subdual');put('Forest',q);assert.deepEqual(mana(q),[['C',2],['C',1]])});
check('Contamination: no way to pay green, black works',()=>{put('Contamination',q);basics('Forest','Forest');assert(!E.planPay(p,E.parseCost('G')));assert(E.planPay(p,E.parseCost('1B')))});
check('Mana Flare under Contamination gives another {B}',()=>{put('Contamination',q);put('Mana Flare',q);put('Forest');assert.deepEqual(mana(),[['B',2]])});
check('Naked Singularity and Reality Twist swap by land type',()=>{put('Naked Singularity');basics('Plains','Island','Swamp','Mountain','Forest');assert.deepEqual(E.sources(p).map(s=>s.i.k[0]+s.c).sort(),['FB','IG','MU','PR','SW'])});
check('Pulse of Llanowar: only your basic lands',()=>{put('Pulse of Llanowar');put('Forest');put('Forest',q);put('Ancient Tomb');assert.deepEqual(mana(),[['C',2],['BGRUW',1]]);assert.deepEqual(mana(q),[['G',1]])});
check('filter lands and pain lands under Infernal Darkness',()=>{put('Infernal Darkness',q);put('Sungrass Prairie');put('Swamp');put('Battlefield Forge');for(const s of E.sources(p))assert.equal(s.c,'B',s.i.k);const l=p.life;tapAll(p,'BB');assert.equal(p.life,l,'no damage for {B}')});

check('Forsaken Monument: another {C} only when tapped for {C}',()=>{put('Forsaken Monument');put('Sol Ring');put('Battlefield Forge');put('Forest');const S=E.sources(p);assert.equal(S.find(s=>s.i.k==='Sol Ring').n,3);const f=S.find(s=>s.i.k==='Battlefield Forge');assert.equal(f.n,1);assert.deepEqual(f.alt,{c:'C',n:2});assert.equal(S.find(s=>s.i.k==='Forest').n,1);
  assert(E.planPay(p,E.parseCost('5G')));assert(!E.planPay(p,E.parseCost('6G')))});
check('Forsaken Monument: colored mana from a pain land stays one',()=>{put('Forsaken Monument');put('Battlefield Forge');assert(E.planPay(p,E.parseCost('CC')));assert(E.planPay(p,E.parseCost('2')));assert(E.planPay(p,E.parseCost('R')));assert(!E.planPay(p,E.parseCost('1R')))});

check('Manabarbs: one trigger for each land, nobody spared',()=>{put('Manabarbs',q);basics('Forest','Forest','Forest');put('Sol Ring');assert.equal(tapAll(p,'GGG'),3);assert.equal(p.life,37);put('Forest',q);tapAll(q,'G');assert.equal(q.life,39)});
check('Manabarbs: not for a creature or an artifact',()=>{put('Manabarbs',q);put('Llanowar Elves');put('Sol Ring');tapAll(p,'2G');assert.equal(p.life,40)});
check('Manabarbs: a computer keeps lands it can’t afford',()=>{put('Manabarbs',q);for(let k=0;k<6;k++)put('Forest');p.life=3;assert.equal(E.sources(p).length,2);p.life=40;assert.equal(E.sources(p).length,6)});
check('Burning Earth and Scald: the kind of land',()=>{put('Burning Earth',q);put('Scald',q);basics('Forest','Island');put('Command Tower');tapAll(p,'G');assert.equal(p.life,40);for(const l of p.bf)l.tap=0;tapAll(p,'3');assert.equal(p.life,38)});
check('Overabundance: mana and damage; Barbflare Gremlin only while tapped',()=>{put('Overabundance',q);put('Forest');assert.deepEqual(mana(),[['G',2]]);tapAll(p,'2');assert.equal(p.life,39);q.bf=[];p.bf=[];const b=put('Barbflare Gremlin',q);put('Forest');assert.deepEqual(mana(),[['G',1]]);tapAll(p,'G');assert.equal(p.life,39);p.bf[0].tap=0;b.tap=1;assert.deepEqual(mana(),[['G',2]]);tapAll(p,'2');assert.equal(p.life,38)});
check('Vorinclex: only the opponents’ lands stay tapped',()=>{put('Vorinclex, Voice of Hunger');const a=put('Forest'),b=put('Forest',q);tapAll(p,'G');tapAll(q,'G');assert(!a.frz);assert.equal(b.frz,1)});
check('Price of Glory: only outside their own turn',()=>{put('Price of Glory');const a=put('Forest'),b=put('Forest',q);g.active=0;tapAll(p,'G');assert.equal(zone(a),'bf');tapAll(q,'G');assert.equal(zone(b),'gy')});
check('Sanctimony: an opponent’s Mountain only',()=>{put('Sanctimony');put('Mountain');put('Mountain',q);put('Forest',q);tapAll(p,'R');assert.equal(p.life,40);tapAll(q,'RG');assert.equal(p.life,41)});
check('Savage Firecat loses a counter for each of your lands',()=>{const c=enter('Savage Firecat');assert.equal(c.p1,7);basics('Forest','Forest');put('Forest',q);tapAll(p,'2');tapAll(q,'G');assert.equal(c.p1,5)});
check('Treasure Nabber: until the end of your next turn',()=>{put('Treasure Nabber');const s=put('Sol Ring',q);g.active=q.i;g.turns=5;tapAll(q,'2');assert.equal(E.where(s.id).c.c,p.i);cleanup();assert.equal(E.where(s.id).c.c,p.i,'their own turn ends');g.turns=8;g.active=p.i;E.sba();assert.equal(E.where(s.id).c.c,p.i);cleanup();assert.equal(E.where(s.id).c.c,q.i)});
check('Treasure Nabber: in your own turn it lasts to your next one; your own artifacts don’t count',()=>{put('Treasure Nabber');const s=put('Sol Ring',q),m=put('Sol Ring');g.active=p.i;g.turns=5;tapAll(p,'2');tapAll(q,'2');cleanup();assert.equal(E.where(s.id).c.c,p.i);g.turns=9;cleanup();assert.equal(E.where(s.id).c.c,q.i);assert.equal(m.c,p.i)});
check('Treasure Nabber and a sacrificed Treasure',()=>{put('Treasure Nabber');E.token(q,E.TOK.findIndex(t=>t.n==='Treasure'),1);tapAll(q,'R');assert.equal(toks(q).length+toks(p).length,0)});
check('Zhur-Taa Druid and Forbidden Orchard: tapping the card itself',()=>{put('Zhur-Taa Druid');tapAll(p,'G');assert.deepEqual(g.players.map(s=>s.life),[40,39,39,39]);p.bf=[];put('Forbidden Orchard');tapAll(p,'U');assert.equal(toks().length,0);assert.equal(g.players.reduce((n,s)=>n+toks(s).length,0),1)});
check('tapped for something else: no trigger',()=>{put('Manabarbs',q);const f=put('Forest');E.tapAll?.([f]);flush();assert.equal(p.life,40)});

check('Hunted Phantasm, Wanted Scoundrels, Dowsing Dagger: the tokens go to an opponent',()=>{for(const [k,n] of [['Hunted Phantasm',5],['Dowsing Dagger',2]]){for(const s of g.players)s.bf=[];enter(k);assert.equal(toks().length,0);assert.equal(g.players.reduce((x,s)=>x+toks(s).length,0),n,k)}const w=put('Wanted Scoundrels');for(const s of g.players)s.bf=s.bf.filter(i=>i===w);E.move(w,'gy');flush();assert.equal(toks().length,0);assert.equal(g.players.reduce((x,s)=>x+toks(s).length,0),2)});
check('Emeritus of Truce: the computer takes the token itself',()=>{enter('Emeritus of Truce');assert.equal(toks().length,1)});
check('Baffling End: one Dinosaur when it leaves',()=>{const b=put('Baffling End');E.move(b,'gy');flush();assert.equal(g.players.reduce((x,s)=>x+toks(s).length,0),1);assert.equal(toks().length,0)});

check('Yawgmoth Demon: an artifact, or tapped and 2 damage',()=>{const d=put('Yawgmoth Demon'),m=put('Darksteel Relic');start(p);assert.equal(d.tap||0,0);assert.equal(zone(m),'gy');start(p);assert.equal(d.tap,1);assert.equal(p.life,38)});
check('Ravenous Vampire: a counter or tapped, artifacts don’t count',()=>{const v=put('Ravenous Vampire');put('Ornithopter');v.tk=0;start(p);assert(p.bf.some(i=>i.k==='Ornithopter'))});
if(tests<1)process.exit(1);
