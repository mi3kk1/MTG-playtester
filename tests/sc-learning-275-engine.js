// Requests 275 to 279: snow mana, what casting and activating costs, "cast this spell only if", day and night.
// A person: tests/server/learning-275.test.mjs. Run from src after the build.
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
const pl=(c,x=0)=>E.planPay(p,E.parseCost(c),x);
check('{S} takes a snow land of any color and no Wastes',()=>{
  const w=put('Wastes');assert.equal(pl('S'),null);
  const f=put('Snow-Covered Forest');assert.deepEqual(pl('S').tap,[f.id]);
  assert.equal(pl('SS'),null);assert.ok(pl('1S'));
  put('Forest');assert.equal(pl('SS'),null);
});
check('colored mana leaves the snow lands to {S}',()=>{
  const f=put('Snow-Covered Forest'),g1=put('Forest');
  assert.deepEqual(pl('SG').tap.sort(),[f.id,g1.id].sort());
  const i=put('Snow-Covered Island');assert.ok(pl('SUG'));assert.equal(pl('SSUG'),null);
  assert.ok(i);
});
check('only the snow source has the color: {S} takes the other snow land',()=>{
  put('Snow-Covered Forest');put('Snow-Covered Island');put('Wastes');
  assert.ok(pl('1SG'));assert.ok(pl('1SU'));assert.equal(pl('SSG'),null);
});
check('extra mana from an Aura on a snow land is not snow mana',()=>{
  const f=put('Snow-Covered Forest');put('Wild Growth',p,'bf',{at:f.id});
  assert.ok(pl('1S'));assert.equal(pl('SS'),null);
});
check('mana in the pool remembers its snow source, colorless cost reads as before',()=>{
  const f=put('Snow-Covered Forest');E.tapMana(p,f);assert.equal(p.pool.G,1);assert.ok(pl('S'));
  p.pool={G:1};p.manaOrigins={};assert.equal(pl('S'),null);
  put('Forest');assert.equal(pl('C'),null);put('Wastes');assert.ok(pl('C'));
});
check('Arcum\'s Astrolabe costs {S} and its own mana is snow mana',()=>{
  put('Forest');const a=put("Arcum's Astrolabe",p,'hand');assert.ok(!E.canCast(p,a));
  put('Snow-Covered Swamp');assert.ok(E.canCast(p,a));
  p.hand=[];put("Arcum's Astrolabe");p.bf.find(i=>E.card(i).n==='Snow-Covered Swamp').tap=1;
  assert.ok(pl('S'));
});
check('Graven Lore counts snow mana spent, Tundra Fumarole gives it back',()=>{
  for(let n=0;n<3;n++)put('Snow-Covered Island');for(let n=0;n<2;n++)put('Island');
  const c=put('Graven Lore',p,'hand');E.cast(p,c,{pay:E.canCast(p,c),x:0});
  assert.equal(E.num('spentSnow',p,g.stack.at(-1)),3);flush();assert.equal(p.hand.length,3);
  const t=put('Grizzly Bears',q);for(let n=0;n<2;n++)put('Snow-Covered Mountain');put('Mountain');
  const d=put('Tundra Fumarole',p,'hand');E.cast(p,d,{pay:E.canCast(p,d),x:0});
  assert.equal(E.num('spentSnow',p,g.stack.at(-1)),2);flush();assert.ok(!E.where(t.id)||zone(t)!=='bf');
});
check('Glacial Plating: cumulative upkeep {S} and +3/+3 for each age counter',()=>{
  const b=put('Grizzly Bears'),a=put('Glacial Plating',p,'bf',{at:b.id});for(let n=0;n<2;n++)put('Snow-Covered Plains');
  start(p);assert.equal(a.age,1);assert.equal(E.pow(b),5);start(p);assert.equal(E.pow(b),8);
  start(p);assert.equal(zone(a),'gy');
});
check('Berg Strider freezes only with snow mana',()=>{
  for(const land of['Snow-Covered Island','Island']){const t=put('Hill Giant',q);p.bf=[];p.hand=[];for(let n=0;n<5;n++)put(land);
    const c=put('Berg Strider',p,'hand');E.cast(p,c,{pay:E.canCast(p,c),x:0});flush();E.sba();flush();
    assert.equal(t.tap,1);start(q);assert.equal(!!t.tap,land!=='Island',land);q.bf=[]}
});
const gen=(seat,i,alt,fd)=>E.total(E.costOf(seat,i,alt,fd)),inHand=(k,seat=p)=>put(k,seat,'hand');
const ab=(seat,i,op,x)=>{const f=E.card(i).fx.find(f=>f.op===op&&/^[ay]/.test(f.tr));assert(f,op);return E.abilityCost(seat,i,f,E.parseCost(f.tr.slice(1).split('|')[0]),x)};
check('Training Grounds: two less, never below one mana, not for lands or opponents',()=>{
  const a=put('Shivan Dragon'),b=put('Llanowar Elves'),k=put('Prodigal Pyromancer');put('Training Grounds');
  const m=put('Merfolk Looter');assert.ok(m&&b&&k);
  assert.equal(ab(p,a,'b').cmc,1); // {R}
  const c=put('Whitemane Lion');assert.ok(c);
  const cr=put('Azure Mage');assert.equal(ab(p,cr,'D').cmc,2);
  const o=put('Azure Mage',q);assert.equal(ab(q,o,'D').cmc,4);
  put('Training Grounds');assert.equal(ab(p,cr,'D').cmc,1);
});
check('Heartstone counts for everybody',()=>{
  put('Heartstone');const o=put('Azure Mage',q);assert.equal(ab(q,o,'D').cmc,3);
});
check('Agatha: as much as her power',()=>{
  const a=put('Agatha of the Vile Cauldron'),i=put('Azure Mage');assert.equal(ab(p,i,'D').cmc,4-E.pow(a));
  a.p1=3;assert.equal(ab(p,i,'D').cmc,1);
});
check('Power Artifact only on its host',()=>{
  const m=put('Mind Stone'),n=put('Mind Stone');put('Power Artifact',p,'bf',{at:m.id});
  const s=put('Staff of Domination'),f=E.card(s);assert.ok(f&&n);
  const t=p.bf.find(i=>i.at===m.id);t.at=s.id;assert.ok(ab(p,s,'D').cmc===3);t.at=m.id;assert.equal(ab(p,s,'D').cmc,5);
});
check('a commander land from the hand: Boseiju costs one less per legendary creature',()=>{
  const b=inHand('Boseiju, Who Endures');assert.equal(ab(p,b,'K').cmc,2);put('Isamaru, Hound of Konda');assert.equal(ab(p,b,'K').cmc,1);
  put('Isamaru, Hound of Konda',q);assert.equal(ab(p,b,'K').cmc,1);
});
check('Fluctuator: cycling only, down to nothing',()=>{
  const c=inHand('Windcaller Aven'),i=put('Azure Mage');const before=E.card(c).fx.find(f=>f.tr[0]==='y');assert.ok(before);
  const cost=E.parseCost(before.tr.slice(1).split('|')[0]);const x=E.abilityCost(p,c,before,cost).cmc;put('Fluctuator');
  assert.equal(E.abilityCost(p,c,before,cost).cmc,Math.max(cost.pips.length,x-2));assert.equal(ab(p,i,'D').cmc,4);
});
check('Hylda\'s Crown: only the first ability, only in your turn',()=>{
  const h=put('Hylda\'s Crown of Winter');assert.equal(ab(p,h,'t').cmc,0);assert.equal(ab(p,h,'D').cmc,3);
  g.active=1;assert.equal(ab(p,h,'t').cmc,1);
});
check('Sewer Crocodile needs five mana values',()=>{
  const c=put('Sewer Crocodile');for(const k of['Forest','Llanowar Elves','Grizzly Bears','Hill Giant'])put(k,p,'gy');
  assert.equal(ab(p,c,'b').cmc,4);put('Llanowar Elves',p,'gy');assert.equal(ab(p,c,'b').cmc,4);put('Air Elemental',p,'gy');assert.equal(ab(p,c,'b').cmc,1);
});
check('Goreclaw, Spectacle Mage, Goblin Anarchomancer look at power, mana value and color',()=>{
  put('Goreclaw, Terror of Qal Sisma');assert.equal(gen(p,inHand('Air Elemental')),3);assert.equal(gen(p,inHand('Hill Giant')),4);
  put('Spectacle Mage');assert.equal(gen(p,inHand('Opportunity')),5);assert.equal(gen(p,inHand('Divination')),3);
  assert.equal(gen(q,inHand('Air Elemental',q)),5);
});
check('Edgewalker takes only colored mana, Morophon all five colors',()=>{
  put('Edgewalker');const c=inHand('Cabal Archon');const o=E.costOf(p,c);assert.equal(o.cost.pips.length,0);assert.equal(E.total(o),E.card(c).cmc-1);
  const w=inHand('Hill Giant');assert.equal(gen(p,w),4);
  p.typ='Dragon';put('Morophon, the Boundless');assert.equal(gen(p,inHand('Shivan Dragon')),5);assert.equal(gen(p,inHand('The Ur-Dragon')),4);
});
check('The Ur-Dragon discounts other Dragons from the command zone too',()=>{
  const u=put('The Ur-Dragon',p,'cmd',{cmd:1}),d=inHand('Shivan Dragon');assert.equal(gen(p,d),5);assert.equal(gen(p,u),9);assert.equal(gen(p,inHand('Hill Giant')),4);
  assert.equal(gen(q,inHand('Shivan Dragon',q)),6);p.cmd=[];p.bf.push(u);assert.equal(gen(p,d),5);
});
check('Cloud Key: the computer picks the type it has most of',()=>{
  p.lib=[];for(let n=0;n<5;n++)put('Divination',p,'lib');put('Hill Giant',p,'lib');const k=enter('Cloud Key');assert.equal(k.anchor,'Sorcery');
  assert.equal(gen(p,inHand('Divination')),2);assert.equal(gen(p,inHand('Hill Giant')),4);
});
check('Mystical Dispute: cheaper only against a blue spell',()=>{
  const m=inHand('Mystical Dispute');assert.equal(gen(p,m),3);const r1=stack('Hill Giant',q);assert.equal(gen(p,m),3);
  const b=stack('Air Elemental',q);assert.equal(gen(p,m),1);assert.equal(E.withCountered(r1,()=>gen(p,m)),3);assert.equal(E.withCountered(b,()=>gen(p,m)),1);
  const o=inHand('Brush Off');assert.equal(gen(p,o),4);stack('Divination',q);assert.equal(E.withCountered(g.stack.at(-1),()=>gen(p,o)),2);
});
check('Patrician Geist and Gonti: from the graveyard, not owned',()=>{
  put('Patrician Geist');assert.equal(gen(p,put('Hill Giant',p,'gy')),3);assert.equal(gen(p,inHand('Hill Giant')),4);
  put('Gonti, Canny Acquisitor');const x=put('Hill Giant',q,'ex');assert.equal(gen(p,x),3);
});
check('Locket of Yesterdays counts the same name; Semblance Anvil shares a type; Sami affinity',()=>{
  put('Locket of Yesterdays');put('Hill Giant',p,'gy');put('Hill Giant',p,'gy');put('Divination',p,'gy');assert.equal(gen(p,inHand('Hill Giant')),2);
  p.bf=[];p.gy=[];const a=put('Semblance Anvil');put('Ornithopter',p,'ex',{av:a.id});assert.equal(gen(p,inHand('Hill Giant')),2);assert.equal(gen(p,inHand('Divination')),3);
  p.bf=[];put('Sami, Wildcat Captain');put('Ornithopter');put('Mind Stone');assert.equal(gen(p,inHand('Hill Giant')),2);
});
check('first of a kind each turn: Kadena, Zimone, Momo',()=>{
  const k=put('Kadena, Slinking Sorcerer');assert.ok(k);const c=inHand('Exalted Angel');assert.equal(gen(p,c,'3',1),0);assert.equal(gen(p,c),6);
  p.csl={t:g.turns,L:[{k:'Exalted Angel',fd:1}]};assert.equal(gen(p,c,'3',1),3);
  p.csl=null;const z=put('Zimone, Infinite Analyst',p,'bf',{p1:2});const f=inHand('Blaze');assert.equal(E.costOf(p,f).extra,-2);
  p.bf=[z];full(p);E.cast(p,f,{pay:{},x:2,tg:null});flush();assert.equal(z.p1,4);assert.equal(E.costOf(p,inHand('Blaze')).extra,0);
});
check('spells this turn and the next spell',()=>{
  const w=put('Rowan, Scion of War');p.lost=3;E.apply(E.card(w).fx.find(f=>f.op==='nsr'),p,w,undefined,{});
  const r1=inHand('Hill Giant'),b=inHand('Air Elemental');assert.equal(gen(p,r1),1);assert.equal(gen(p,b),5);
  spell('Hill Giant',p);flush();assert.equal(gen(p,r1),1);g.turns++;assert.equal(gen(p,r1),4);
  E.apply({op:'nsr',a:['Dragon.Creature','2','g'],tr:'S'},p,w,undefined,{});g.turns++;const d=inHand('Shivan Dragon');assert.equal(gen(p,d),4);
  spell('Hill Giant',p);flush();assert.equal(gen(p,d),4);spell('Shivan Dragon',p);flush();assert.equal(gen(p,d),6);
});
check('Visions are cheaper only from the graveyard, and Dominance doubles',()=>{
  put('Shivan Dragon',p,'cmd',{cmd:1});const v=inHand('Visions of Glory');assert.equal(gen(p,v),5);p.hand=p.hand.filter(i=>i!==v);p.gy.push(v);assert.equal(gen(p,v,'8WW'),4);
  p.cmd=[];p.gy=[];const b=put('Grizzly Bears',p,'bf',{p1:1});spell('Visions of Dominance',p);flush();assert.equal(b.p1,4);
});
check('cast only if …: an opponent lost life, another spell, own fourth turn',()=>{
  for(let n=0;n<4;n++){put('Swamp');put('Mountain');put('Plains');put('Island')}
  const k=inHand('Rakdos, Lord of Riots');assert.equal(E.canCast(p,k),null);q.lost=1;assert.ok(E.canCast(p,k));
  const a=inHand('Illusory Angel');assert.equal(E.canCast(p,a),null);p.csl={t:g.turns,L:[{k:'Hill Giant'}]};assert.ok(E.canCast(p,a));
  const s=inHand('Serra Avenger');p.tno=3;assert.equal(E.canCast(p,s),null);p.tno=4;assert.ok(E.canCast(p,s));p.tno=3;g.active=1;assert.ok(E.canCast(p,s));
  assert(!E.card(k).kw.includes('U'));
});
check('day becomes night: Vadrik grows, but not when it first becomes day',()=>{
  const v=enter('Vadrik, Astral Archmage');assert.equal(g.dn,'day');assert.equal(v.p1||0,0);
  g.sp0=0;E.dnSet('night');E.sba();flush();assert.equal(v.p1,1);assert.equal(gen(p,inHand('Divination')),1);
});
check('Mizzix gains experience only for a greater mana value',()=>{
  put('Mizzix of the Izmagnus');p.pm={};spell('Shock',p,{tg:null});flush();assert.equal(p.pm?.experience||0,1);
  spell('Shock',p);flush();assert.equal(p.pm?.experience||0,1);assert.equal(gen(p,inHand('Divination')),2);
});
check('The Celestus turns day into night and back',()=>{
  const c=enter('The Celestus');assert.equal(g.dn,'day');E.apply(E.card(c).fx.find(f=>f.op==='dntog'),p,c,undefined,{});E.sba();flush();assert.equal(g.dn,'night');assert.equal(p.life,41);
  E.apply(E.card(c).fx.find(f=>f.op==='dntog'),p,c,undefined,{});assert.equal(g.dn,'day');
});
check('Bard Class, Crown of Gondor, Temur Battlecrier',()=>{
  const b=put('Bard Class',p,'bf',{lv:2,qc:2});const c=E.costOf(p,inHand('Radha, Heir to Keld'));assert.ok(b);assert.equal(c.cost.pips.length,0);
  p.bf=[];const w=put('Crown of Gondor'),eq=E.card(w).fx.find(f=>f.op==='at'),cost=E.parseCost('4');assert.equal(E.abilityCost(p,w,eq,cost).cmc,4);
  g.mon=null;enter('Isamaru, Hound of Konda');assert.equal(g.mon,0);assert.equal(E.abilityCost(p,w,eq,cost).cmc,1);
  g.mon=1;enter('Kari Zev, Skyship Raider');assert.equal(g.mon,1);
  p.bf=[];put('Temur Battlecrier');put('Air Elemental');put('Shivan Dragon');assert.equal(gen(p,inHand('Hill Giant')),1);g.active=1;assert.equal(gen(p,inHand('Hill Giant')),4);
});
check('night falls as a turn starts after a turn without spells: the trigger goes on the stack',()=>{
  put('Firmament Sage');g.dn='day';for(const s of g.players)s.sp=0;g.active=0;const h=q.hand.length;put('Vadrik, Astral Archmage',q);
  start(q);assert.equal(g.dn,'night');assert.equal(p.hand.length,1);assert.equal(q.bf[0].p1,1);
});
check('an effect can\'t cast Serra Avenger too early either',()=>{
  const free=()=>{const i=put('Serra Avenger',p,'ex');E.cast(p,i,{pay:{},x:0});flush();return count(p.bf,'Serra Avenger')};
  p.tno=2;assert.equal(free(),0);p.tno=4;assert.equal(free(),1);
});
check('Power Artifact of another player counts, too',()=>{
  const s=put('Staff of Domination');put('Power Artifact',q,'bf',{at:s.id});assert.equal(ab(p,s,'D').cmc,3);
});
check('reductions that stop at one mana come first',()=>{
  const s=put('Training Grounds'),e=put('Mind Stone',p,'bf');put('Power Artifact',p,'bf',{at:e.id});
  const f={tr:'a3|',op:'D',a:[]},cost=()=>E.abilityCost(p,e,f,E.parseCost('3')).cmc;assert.ok(s);
  assert.equal(cost(),1);put('Zirda, the Dawnwaker');assert.equal(cost(),1);
  const l=put('Mutavault');l.tmp='';assert.equal(E.abilityCost(p,l,f,E.parseCost('3')).cmc,1);
  put('Blossoming Tortoise');assert.equal(E.abilityCost(p,l,f,E.parseCost('3')).cmc,0);
});
console.log(tests,'tests passed');
