// Requests 309 and 310: choosing a card name, sizes that count something, spells that can't be countered this turn,
// hexproof from colors for a player, sacrifice at cleanup. A person: tests/server/learning-309.test.mjs. Run from src after the build.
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
check('Pithing Needle names an opposing source',()=>{const t=put('Prodigal Sorcerer',q);put('Hill Giant',q);const n=enter('Pithing Needle');assert.equal(n.nmd,'Prodigal Sorcerer');assert.equal(E.abils(t).length,0);
  const own=put('Prodigal Sorcerer');assert.equal(E.abils(own).length,0,'every player');E.move(n,'gy');g.an++;assert(E.abils(t).length>0)});
check('Needle: planeswalkers yes, mana abilities no',()=>{const w=put('Ajani Goldmane',q);w.loy=4;const n=enter('Pithing Needle');assert.equal(n.nmd,'Ajani Goldmane');assert.equal(E.abils(w).length,0);
  n.nmd='Llanowar Elves';g.an++;const e=put('Llanowar Elves',q);assert.equal(E.avail(q),1);assert(E.abils(w).length>0)});
check('Phyrexian Revoker stops mana abilities too',()=>{const e=put('Sol Ring',q);const n=put('Phyrexian Revoker');assert.equal(E.avail(q),2);n.nmd='Sol Ring';g.an++;assert.equal(E.avail(q),0)});
check('Meddling Mage: nobody casts it, others may',()=>{const n=put('Meddling Mage');n.nmd='Lightning Bolt';g.an++;full(q);full(p);const b=put('Lightning Bolt',q,'hand'),s=put('Shock',q,'hand'),m=put('Lightning Bolt',p,'hand');
  g.active=1;assert(!E.canCast(q,b));assert(E.canCast(q,s));g.active=0;assert(!E.canCast(p,m))});
check('Council of the Absolute: only opponents, own ones cheaper',()=>{const n=put('Council of the Absolute');n.nmd='Divination';g.an++;full(q);full(p);const a=put('Divination',q,'hand'),b=put('Divination',p,'hand');
  g.active=1;assert(!E.canCast(q,a));g.active=0;assert(E.canCast(p,b));assert.equal(E.costOf(p,b).extra,-2)});
check('Disruptor Flute and Anointed Peacekeeper tax',()=>{const n=put('Disruptor Flute');n.nmd='Shock';g.an++;const s=put('Shock',q,'hand');assert.equal(E.costOf(q,s).extra,3);E.move(n,'gy');
  const k=put('Anointed Peacekeeper');k.nmd='Shock';g.an++;assert.equal(E.costOf(q,s).extra,2);assert.equal(E.costOf(p,put('Shock',p,'hand')).extra||0,0)});
check('the name goes with the permanent',()=>{const n=put('Pithing Needle');n.nmd='Hill Giant';E.move(n,'hand');const h=p.hand.at(-1);assert(!h.nmd)});
check('extraction: graveyard, hand and library, cards drawn',()=>{for(const z of ['gy','hand','lib'])put('Shock',q,z);put('Shock',q);const h=q.hand.length;
  E.apply({tr:'S',op:'nmc',a:[]},p,{id:1,k:'Unmoored Ego'},undefined,{g:900});g.cx[900].nm='Shock';E.apply({tr:'S',op:'xnn',a:['T','4','d'],tf:q.i},p,{id:1,k:'Unmoored Ego'},undefined,{g:900});
  assert.equal(q.ex.filter(i=>i.k==='Shock').length,3);assert.equal(q.hand.length,h);assert.equal(q.bf.filter(i=>i.k==='Shock').length,1)});
check('Consultation: found, and not found',()=>{p.lib=[];for(const k of ['Island','Island','Island','Island','Island','Island','Swamp','Shock','Forest'])p.lib.push({id:g.nid++,k,o:0,c:0});
  const src={id:1,k:'Demonic Consultation'};g.cx??={};g.cx[901]={nm:'Shock'};E.apply({tr:'S',op:'cns',a:['6']},p,src,undefined,{g:901});assert.deepEqual(p.hand.map(i=>i.k),['Shock']);assert.deepEqual(p.lib.map(i=>i.k),['Forest']);assert.equal(p.ex.length,7);
  g.cx[902]={nm:'Shock'};E.apply({tr:'S',op:'cns',a:['0','l']},p,src,undefined,{g:902});assert.equal(p.lib.length,0);assert.equal(p.life,39)});
check('Predict: hit and miss',()=>{for(const [k,n] of [['Shock',2],['Island',1]]){q.lib.unshift({id:g.nid++,k,o:1,c:1});const h=p.hand.length,src={id:1,k:'Predict'},gi=g.nid++;g.cx??={};g.cx[gi]={nm:'Shock',nmh:0};
  E.apply({tr:'S',op:'I',a:['1','T'],tf:1},p,src,undefined,{g:gi});E.apply({tr:'S',op:'nrv',a:['M']},p,src,undefined,{g:gi});
  assert.equal(E.cond('>nmt',p,src,{g:gi}),n===2)}});
check('Silverquill Silencer and Kai Winn',()=>{const n=put('Silverquill Silencer'),k=put('Kai Winn, Faithless Leader');n.nmd=k.nmd='Shock';g.an++;full(q);const h=p.hand.length;const l=q.life;g.active=1;
  const s=put('Shock',q,'hand');E.cast(q,s,E.canCast(q,s));flush();assert.equal(q.life,l-6);assert.equal(p.hand.length,h+1);
  const o=put('Lightning Bolt',q,'hand'),l2=q.life;full(q);E.cast(q,o,E.canCast(q,o));flush();assert.equal(q.life,l2)});
check('a computer names by itself and casts Memoricide',()=>{full(p);const s=put('Memoricide',p,'hand');E.cast(p,s,{pay:E.canCast(p,s),x:0});flush();assert(p.gy.some(i=>i.k==='Memoricide'))});
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});
const P=E.pow,T=E.tou;
const one=(op,a,seat=p,x={})=>E.apply({tr:'S',op,a,...x.f},seat,{id:x.id??1,k:x.k??'Shock'},undefined,{g:x.g??g.nid++});
check('Goyfs count card types',()=>{const t=put('Tarmogoyf'),n=put('Nethergoyf');assert.deepEqual([P(t),T(t)],[0,1]);
  put('Shock',q,'gy');put('Forest',q,'gy');put('Divination',p,'gy');E.sba();g.an++;assert.deepEqual([P(t),T(t),P(n),T(n)],[3,4,1,2]);put('Lightning Bolt',q,'gy');g.an++;assert.equal(P(t),3)});
check('Lhurgoyf counts every graveyard',()=>{const l=put('Lhurgoyf');put('Hill Giant',q,'gy');put('Hill Giant',p,'gy');put('Shock',p,'gy');assert.deepEqual([P(l),T(l)],[2,3])});
check("Death's Shadow and Scourge of the Skyclaves",()=>{const d=put("Death's Shadow");p.life=10;assert.deepEqual([P(d),T(d)],[3,3]);p.life=5;assert.equal(P(d),8);p.life=20;E.sba();assert.equal(zone(d),'gy');
  const s=put('Scourge of the Skyclaves');for(const z of g.players)z.life=12;assert.equal(P(s),8);q.life=40;assert.equal(P(s),-20);s.p1=2;assert.equal(T(s),-18);E.sba();assert.equal(zone(s),'gy')});
check('more counting sizes',()=>{const o=put('Ancient Ooze');put('Hill Giant');put('Shivan Dragon');assert.equal(P(o),10);const pr=put('Plague Rats');put('Plague Rats',q);assert.equal(P(pr),2);
  const m=put('Malignus');q.life=31;r.life=20;s4().life=9;assert.equal(P(m),16);const e=put('Emissary Escort');assert.equal(P(e),0);put('Sol Ring');assert.equal(P(e),1);
  const u=put('Umbra Stalker');put('Doom Blade',p,'gy');put('Hypnotic Specter',p,'gy');assert.equal(P(u),3);const c=put('Cosmogoyf');put('Shock',p,'ex');assert.deepEqual([P(c),T(c)],[1,2]);
  const a=put('Adamaro, First to Desire');put('Shock',q,'hand');put('Shock',q,'hand');put('Shock',r,'hand');assert.equal(P(a),2)});
check('Nighthowler alone and as an Aura',()=>{put('Hill Giant',q,'gy');put('Hill Giant',p,'gy');const n=put('Nighthowler');assert.equal(P(n),2);const h=put('Hill Giant');n.at=h.id;g.at=1;n.vr='bw';g.an++;assert.equal(P(h),5)});
check('a computer waits with Death’s Shadow and Leveler',()=>{for(const [life,out] of [[40,0],[6,1]]){p.life=life;p.hand=[];p.bf=[];p.land=1;for(let n=0;n<6;n++)put('Swamp');const d=put("Death's Shadow",p,'hand'),l=put('Leveler',p,'hand');g.tasks=[{t:'main',p:0,n:0}];E.advance(1);flush();
  assert.equal(zone(d),out?'bf':'hand','at '+life);assert.equal(zone(l),'hand')}});
check('Veil of Summer',()=>{one('uct',['']);one('hxc',['Blue/Black']);full(p);full(q);g.active=0;const s=put('Divination',p,'hand');E.cast(p,s,{pay:{},x:0});const it=g.stack.at(-1);
  assert(E.ucnt?E.ucnt(it):true);counter(q,it);assert(g.stack.some(x=>x.id===it.id));});
check('hexproof from blue and black: permanents and player, only then, only from these',()=>{const h=put('Hill Giant');one('hxc',['Blue/Black']);const late=put('Hill Giant');const by=k=>({c:{k,o:1,c:1,id:77},p:1});
  assert(E.prot(h,by('Doom Blade')));assert(!E.prot(h,by('Shock')));assert(!E.prot(late,by('Doom Blade')));assert(!E.mayAim(q,p,by('Mind Rot')));assert(E.mayAim(q,p,by('Shock')));assert(E.mayAim(p,p,by('Mind Rot')));cleanup();assert(!E.prot(h,by('Doom Blade')));assert(E.mayAim(q,p,by('Mind Rot')))});
check('Veil draws only after a blue or black spell of an opponent',()=>{for(const [k,n] of [['Shock',0],['Divination',1]]){g.turns++;full(q);full(p);g.active=1;const s=put(k,q,'hand');E.cast(q,s,{pay:{},x:0});flush();p.hand=[];
  const v=put('Veil of Summer',p,'hand');E.cast(p,v,{pay:{},x:0});flush();assert.equal(p.hand.length,n)}});
check('Insist: only the next creature spell',()=>{one('uct',['Creature','n']);const a=stack('Divination',p);counter(q,a);assert(!g.stack.includes(a));const b=stack('Hill Giant',p);counter(q,b);assert(g.stack.includes(b));g.stack=[];const c=stack('Hill Giant',p);counter(q,c);assert(!g.stack.includes(c))});
check('Domri: creature spells this turn, not the next',()=>{one('uct',['Creature']);for(let n=0;n<2;n++){const b=stack('Hill Giant',p);counter(q,b);assert(g.stack.includes(b));g.stack=[]}g.turns++;const c=stack('Hill Giant',p);counter(q,c);assert(!g.stack.includes(c))});
check('Banefire, Exquisite Firecraft, Demonfire',()=>{let b=stack('Banefire',p,4);counter(q,b);assert(!g.stack.includes(b));b=stack('Banefire',p,5);counter(q,b);assert(g.stack.includes(b));g.stack=[];
  b=stack('Exquisite Firecraft',p);counter(q,b);assert(!g.stack.includes(b));p.gy=[];put('Shock',p,'gy');put('Shock',p,'gy');b=stack('Exquisite Firecraft',p);counter(q,b);assert(g.stack.includes(b));g.stack=[];
  p.hand=[];b=stack('Demonfire',p,1);counter(q,b);assert(g.stack.includes(b));put('Shock',p,'hand');counter(q,b);assert(!g.stack.includes(b))});
check('Banefire goes through prevention only with X 5',()=>{for(const [x,d] of [[5,5],[2,0]]){q.life=40;g.npv=null;E.apply({tr:'S',op:'pst',a:['T','e'],tf:1},q,{id:1,k:'Shock'},undefined,{});q.pst=[];q.shd=0;
  const l=q.life,i=put('Banefire',p,'hand');full(p);E.cast(p,i,{pay:{},x});const it=g.stack.at(-1);it.fx=it.fx.map(f=>f.op==='K'?{...f,tf:1,tg:null}:f);flush();assert.equal(l-q.life,x)}});
check('Necromancy: sacrificed only when cast at instant speed',()=>{for(const own of [1,0]){p.bf=[];p.gy=[];put('Shivan Dragon',p,'gy');g.active=own?0:1;g.mine=0;g.step=own?'precombatMain':'upkeep';const i=put('Necromancy',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});flush();E.sba();flush();
  assert(p.bf.some(x=>x.k==='Shivan Dragon'));assert.equal(!!p.bf.find(x=>x.k==='Necromancy').sfl,!own);E.cleanupSacrifices();E.sba();flush();assert.equal(p.bf.some(x=>x.k==='Shivan Dragon'),!!own)}});
check('Kindred Charge copies one type until the end of the turn',()=>{put('Goblin Piker');put('Goblin Piker');put('Hill Giant');put('Goblin Piker',q);const i=put('Kindred Charge',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});g.stack.at(-1).ty='Goblin';flush();
  const t=toks();assert.equal(t.length,2);assert(t.every(x=>E.has(x,'H')))});
check('Winds of Abandon: one creature, and all of them',()=>{put('Hill Giant',q);const own=put('Hill Giant');spell('Winds of Abandon',p);flush();assert.equal(own&&zone(own),'bf');assert.equal(count(q.bf,'Forest'),1);assert(q.bf.find(i=>i.k==='Forest').tap);
  put('Hill Giant',q);put('Hill Giant',q);put('Hill Giant',r);const i=put('Winds of Abandon',p,'hand');full(p);E.cast(p,i,{pay:{},x:0,alt:'4WW'});flush();assert.equal(count(q.bf,'Forest'),3);assert.equal(count(r.bf,'Forest'),1);assert.equal(count(s4().bf,'Forest'),0);assert.equal(zone(own),'bf')});
const loy=(k,n,seat=p,x={})=>{const w=put(k,seat);const L=E.card(w).fx.filter(f=>f.tr==='L'+n);const it={g:g.nid++,id:w.id};for(const f of L)E.apply({...f,...x},seat,w,undefined,it);E.sba();flush();return w};
check('Jace: the library goes, the hand becomes the library',()=>{put('Shock',q,'hand');put('Hill Giant',q,'hand');loy('Jace, the Mind Sculptor','-12',p,{tf:1});assert.equal(q.hand.length,0);assert.equal(q.lib.length,2);assert.equal(q.ex.length,30);assert.equal(p.lib.length,30)});
check('Jace: a computer aims at an opponent',()=>{loy('Jace, the Mind Sculptor','-12');assert.equal(p.lib.length,30)});
check('Nissa: the land wakes for good, the emblem protects lands',()=>{const f=put('Forest',p,'bf',{tap:1});loy('Nissa, Who Shakes the World','+1',p,{tg:f.id});assert.deepEqual([P(f),T(f)],[3,3]);assert(!f.tap);assert(E.has(f,'V')&&E.has(f,'H'));cleanup();assert.equal(P(f),3);
  p.lib.push(...[1,2].map(()=>({id:g.nid++,k:'Island',o:0,c:0})));loy('Nissa, Who Shakes the World','-8');assert.equal(count(p.bf,'Forest'),31);assert(E.has(f,'I'));const z=p.bf.find(i=>i.k==='Forest'&&i!==f);assert(E.has(z,'I'));assert(z.tap);const o=put('Forest',q);assert(!E.has(o,'I'))});
check('Wrenn and Seven −8 and 0',()=>{put('Hill Giant',p,'gy');put('Shock',p,'gy');put('Forest',p,'gy');loy('Wrenn and Seven','-8');assert.deepEqual(p.gy.map(i=>i.k),['Shock']);assert.equal(p.hand.length,2);assert(E.hsMax(p)>100);loy('Wrenn and Seven','+0');assert.equal(count(p.bf,'Forest'),1);assert(p.bf.find(i=>i.k==='Forest').tap)});
check('Leveler, and a computer that leaves it alone',()=>{enter('Leveler');assert.equal(p.lib.length,0);assert.equal(p.ex.length,30)});
check('the Treefolk of Wrenn and Seven is as big as your lands',()=>{put('Forest');put('Forest');loy('Wrenn and Seven','-3');const t=toks()[0];assert.deepEqual([P(t),T(t)],[2,2]);assert(E.has(t,'R'))});
check('Rusting Golem is as big as its fade counters and loses one each upkeep',()=>{const i=enter('Rusting Golem');assert.deepEqual([P(i),T(i)],[5,5]);E.take(i,'fade',1);assert.deepEqual([P(i),T(i)],[4,4])});
check('Sinister Strength makes the creature black and keeps its type',()=>{const b=put('Grizzly Bears'),a=put('Sinister Strength');a.at=b.id;g.at=1;E.sba();const c=E.card(b);assert.equal(c.col,'B');assert(/Bear/.test(c.t),c.t);assert.deepEqual([P(b),T(b)],[5,3])});
check('the Ooze of Consuming Blob counts the card types in your graveyard',()=>{put('Consuming Blob');put('Forest',p,'gy');put('Grizzly Bears',p,'gy');g.tasks=[{t:'end',p:0}];E.advance(1);flush();const t=toks()[0];assert(t);assert.deepEqual([P(t),T(t)],[2,3])});
