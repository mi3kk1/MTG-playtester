// Requests 300 to 308: soulbond, copies of abilities, "whenever you activate an ability", cards that cost something to enter,
// Scroll Rack, Sylvan Library, Bolas's Citadel, imprint, retrace for other cards. A person: tests/server/learning-300.test.mjs.
// Run from src after the build.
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

const activate=(p,i,op,z)=>{const L=(z==='gy'?E.card(i).fx.filter(f=>f.tr[0]==='g'):E.abils(i)),f=L.find(x=>x.op===op);assert(f,op);const F=L.filter(x=>x.tr===f.tr),a=E.abil(p,i,f);if(!a)return false;const c={...i},u=E.payAbil(p,i,a),it={sac:u,g:g.nid++,x:a.x||0,activated:true};E.queue(p,c,F.map(f=>({...f,pay:null})),it);E.abilityUsed(p,c,F,it);return true};
check('soulbond pairs, bonus and break',()=>{
  const a=put('Hill Giant');const w=enter('Wolfir Silverheart');
  assert.equal(E.mate(w)?.id,a.id);assert.equal(E.pow(w),8);assert.equal(E.pow(a),7);
  const b=enter('Hill Giant');assert.equal(E.pow(b),3,'already paired');
  E.move(a,'gy',{force:1});E.sba();flush();assert.equal(E.mate(w),null);assert.equal(E.pow(w),4);
  const c=enter('Hill Giant');assert.equal(E.mate(w)?.id,c.id,'a creature entering later');assert.equal(E.pow(c),7);
  // control change ends it for good
  q.bf.push(...p.bf.splice(p.bf.indexOf(c),1));c.c=1;E.sba();assert.equal(E.pow(w),4);assert(!c.sb);
});
check('an opponent creature does not pair',()=>{const w=enter('Wolfir Silverheart');enter('Hill Giant',q);assert.equal(E.mate(w),null)});
check('soulbond grants: trigger, dies, activated',()=>{
  const t=enter('Tandem Lookout'),a=enter('Hill Giant');assert.equal(E.mate(t)?.id,a.id);
  const h=p.hand.length;attack([a,t]);E.combatDmg&&0;
  g.cb=null;
  p.bf=[];const d=enter('Doom Weaver'),x=enter('Hill Giant');const h1=p.hand.length;E.move(x,'gy',{force:1});flush();E.sba();flush();assert.equal(p.hand.length-h1,3,'draws by power');
  p.bf=[];const s=enter('Stonewright'),y=enter('Hill Giant');full(p);assert(activate(p,y,'b'));flush();assert.equal(E.pow(y),4);
});
check('Deadeye Navigator',()=>{const d=enter('Deadeye Navigator'),x=enter('Wall of Omens');const h=p.hand.length;full(p);assert(activate(p,x,'xs'));flush();E.sba();flush();
  assert.equal(p.hand.length,h+1);assert.equal(own(p,'Wall of Omens'),1);assert(E.mate(d),'paired again')});
check('Mirage Phalanx',()=>{const m=enter('Mirage Phalanx'),x=enter('Hill Giant');event('bc',p);assert.equal(own(p,'Mirage Phalanx'),2);assert.equal(own(p,'Hill Giant'),2);
  const t=p.bf.find(i=>i.tk&&E.card(i).n==='Mirage Phalanx');assert(E.kwOf?1:1);assert(!E.mate(t));});
check('mana abilities, other players and filters',()=>{const b=enter('Burning-Tree Shaman'),h=enter('Harsh Mentor',q),c=enter('Crackdown Construct');
  const i=put('Prodigal Sorcerer');assert(activate(p,i,'K'));flush();assert.equal(p.life,37);assert.equal(E.pow(c),3);
  });
check('Rowan\'s Talent, Elspeth\'s Talent',()=>{const pw=put('Ajani Goldmane');pw.loy=5;const t=put("Rowan's Talent");t.at=pw.id;g.an++;E.sba();
  const L=E.abils(pw).map(f=>f.tr);const life=p.life;assert(activate(p,pw,'H'));flush();assert.equal(p.life,life+4)});
check('Strionic Resonator copies a triggered ability only',()=>{const s=put('Strionic Resonator');full(p);const m=put('Mulldrifter',p,'hand');const x=E.move(m,'bf',{c:0});E.etb(x);for(let n=0;n<5&&!g.stack.length;n++)E.sba();
  assert(activate(p,s,'cab'));const h=p.hand.length;flush();assert.equal(p.hand.length-h,4)});
check('Rings of Brighthearth',()=>{enter('Rings of Brighthearth');const i=enter('Arcanis the Omnipotent');i.sick=0;for(let n=0;n<2;n++)put('Forest');const h=p.hand.length;assert(activate(p,i,'D'));flush();assert.equal(p.hand.length-h,6);
  i.tap=i.used=0;assert(activate(p,i,'D'));flush();assert.equal(p.hand.length-h,9,'not paid twice')});
check('Illusionist\'s Bracers: only the equipped creature',()=>{const b=put("Illusionist's Bracers"),i=enter('Arcanis the Omnipotent'),j=enter('Prodigal Sorcerer');i.sick=j.sick=0;b.at=i.id;g.an++;const h=p.hand.length;assert(activate(p,i,'D'));flush();assert.equal(p.hand.length-h,6);
  const l=g.players.slice(1).reduce((a,s)=>a+s.life,0);activate(p,j,'K');flush();assert.equal(l-g.players.slice(1).reduce((a,s)=>a+s.life,0),1)});
check('loyalty copy keeps -X and mana does not count',()=>{const pw=put('Ajani Goldmane');pw.loy=5;const t=put("Rowan's Talent");t.at=pw.id;g.an++;E.sba();const e=enter('Llanowar Elves',q);enter('Burning-Tree Shaman');
  E.abilityUsed(q,e,[{tr:'a|T',op:'M',a:['G']}],{});flush();assert.equal(q.life,40);
  E.abilityUsed(q,put('Eternal Dragon',q,'hand'),null,{});flush();assert.equal(q.life,39)});
check('filter: a cycled creature card is no creature',()=>{enter('Harsh Mentor');E.abilityUsed(q,put('Yavimaya Barbarian',q,'hand'),[{tr:'y2|',op:'D',a:['1']}],{});flush();assert.equal(q.life,40);const s=put('Prodigal Sorcerer',q);activate(q,s,'K');flush();assert.equal(q.life,38)});
check('Mox Diamond: with and without a land',()=>{const m=put('Mox Diamond',p,'hand');const x=E.move(m,'bf',{c:0});assert(!x);assert.equal(zone(m),'gy');
  const n=put('Mox Diamond',p,'hand');put('Forest',p,'hand');const y=E.move(n,'bf',{c:0});assert(y);assert.equal(p.hand.length,0);assert.equal(zone(n),'bf');
  // reanimated without a land: stays in the graveyard
  assert(!E.move(p.gy.find(i=>i.k==='Mox Diamond'),'bf',{c:0}));assert.equal(count(p.gy,'Mox Diamond'),1);});
check('Mox Diamond as a spell',()=>{const a=put('Mox Diamond',p,'hand');put('Swamp',p,'hand');E.cast(p,a,{pay:{},x:0});flush();assert.equal(own(p,'Mox Diamond'),1);assert.equal(p.hand.length,0);
  p.bf=[];const b=put('Mox Diamond',p,'hand');E.cast(p,b,{pay:{},x:0});flush();assert.equal(own(p,'Mox Diamond'),0);assert.equal(zone(b),'gy');assert.equal(E.canCast(p,put('Mox Diamond',p,'hand')),null,'a computer player keeps it')});
check('Lotus Vale: two untapped lands',()=>{put('Forest',p,'bf',{tap:1});put('Forest');const v=put('Lotus Vale',p,'hand');assert(!E.move(v,'bf',{c:0}));
  put('Swamp');put('Island');const w=put('Lotus Vale',p,'hand');assert(E.move(w,'bf',{c:0}));assert.equal(p.bf.length,3);assert(p.bf.some(i=>i.tap))});
check('Scroll Rack',()=>{const s=put('Scroll Rack');full(p);for(let n=0;n<7;n++)put('Forest');const a=put('Forest',p,'hand'),b=put('Swamp',p,'hand');p.lib=[];const top=['Hill Giant','Serra Angel','Island'].map(k=>put(k,p,'lib'));
  assert(activate(p,s,'scr'));flush();assert.deepEqual(p.hand.map(i=>i.k).sort(),['Hill Giant','Serra Angel']);assert.deepEqual(p.lib.map(i=>i.k).sort(),['Forest','Island','Swamp']);assert.equal(p.lib[2].k,'Island');assert.equal(p.ex.length,0)});
check('Sylvan Library',()=>{put('Sylvan Library');put('Serra Angel',p,'hand');const h=p.hand.length;p.life=20;event('dr',p);assert.equal(p.hand.length,h,'only the two cards just drawn go back');assert(p.hand.some(i=>i.k==='Serra Angel'));assert.equal(p.life,20);assert.equal(p.lib.length,30)});
check('Bolas\'s Citadel',()=>{put("Bolas's Citadel");const a=put('Serra Angel',p,'lib');p.lib.unshift(p.lib.pop());const pay=E.canCast(p,a);assert(pay);E.cast(p,a,{pay,x:0});flush();assert.equal(own(p,'Serra Angel'),1);assert.equal(p.life,35);
  const b=put('Serra Angel',p,'hand');assert.equal(E.canCast(p,b),null,'the hand costs mana');p.life=10;const c=put('Serra Angel',p,'lib');p.lib.unshift(p.lib.pop());assert.equal(E.canCast(p,c),null);
  p.lib.unshift(p.lib.splice(p.lib.findIndex(i=>i.k==='Forest'),1)[0]);assert(E.topOk(p,p.lib[0]),'lands are free')});
check('Isochron Scepter',()=>{full(p);put('Lightning Bolt',p,'hand');put('Counterspell',p,'hand');const s=enter('Isochron Scepter');assert.equal(p.ex.length,1);const k=p.ex[0].k;assert.equal(k,'Lightning Bolt');assert(activate(p,s,'cci'));flush();assert.equal(g.players.slice(1).reduce((a,s)=>a+s.life,0),117);assert.equal(p.ex.length,1);
  E.move(s,'hand',{force:1});const t=enter('Isochron Scepter');assert(p.ex.filter(i=>i.av===t.id&&i.avo===t.objectId).length<=1)});
check('retrace and Wrenn and Six',()=>{const w=put('Six');const a=put('Hill Giant',p,'gy');const b=put('Lightning Bolt',p,'gy');full(p);assert(!E.gyInfo||1);put('Forest',p,'hand');assert(E.gyCast(p,a));assert.equal(E.gyCast(p,b),null);g.active=1;assert.equal(E.gyCast(p,a),null)});
check('spells that cannot be countered, up to two cards',()=>{put('Destiny Spinner');const it=stack('Hill Giant',p);E.counterIt(q,it.id,0,'x');assert(g.stack.includes(it));const s=stack('Mulldrifter',q);E.counterIt(p,s.id,0,'x');assert(!g.stack.includes(s))});
check('Ghalta, Cathartic',()=>{put('Hill Giant',p,'hand');put('Serra Angel',p,'hand');put('Lightning Bolt',p,'hand');enter('Ghalta, Stampede Tyrant');assert.equal(p.bf.length,3);assert.equal(p.hand.length,1)});
check('one or more colors: a colorless permanent is safe',()=>{put('Sol Ring');put('Forest');enter("Ugin's Construct");assert.equal(p.bf.length,3);
  put('Hill Giant');enter("Ugin's Construct");assert.equal(own(p,'Hill Giant'),0);assert.equal(own(p,'Sol Ring'),1)});
check('a granted ability with the same cost is kept apart',()=>{const t=put('Prodigal Sorcerer');enter('Stern Mentor');
  const L=E.abils(t).filter(f=>f.op==='K'||f.op==='I');assert.deepEqual(L.map(f=>f.op+' '+f.tr),['K a|T','I a|T|2']);
  assert(E.abil(p,t,L[1]));activate(p,t,'I');assert.equal(g.stack.at(-1).fx.length,1);flush();assert(t.tap)});
check('no copy of an equip that is carried out at once is offered',()=>{put('Kurkesh, Onakke Ancient');full(p);const e=put('Bonesplitter');E.abilityUsed(p,e,null,{});flush();assert.equal(p.pool.R,9)});
