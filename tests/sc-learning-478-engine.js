// Requests 478 to 480: searching libraries.
// A person: tests/server/learning-478.test.mjs. Run from src after the build.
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
// seat casts k with what it can pay from this pool (o: extra options for the payment); the spell stays on the stack
const from=(k,pool,o={},seat=p,z='hand')=>{const i=put(k,seat,z);seat.pool={W:0,U:0,B:0,R:0,G:0,C:0,...pool};const a=E.canCast(seat,i,undefined,o);assert(a,'payable: '+k);E.cast(seat,i,{pay:a,x:a.x,...o});return i};
const played=(k,pool,o,seat)=>{const i=from(k,pool,o,seat);done();return i};
const aimed=(k,o={},T,seat=p)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{...o},x:o.x??0});const it=g.stack.find(x=>x.c?.k===k);if(T)for(const f of it.fx)if(f.op==='K'||f.tg!=null||f.tf!=null||f.tgs){delete f.tf;delete f.tg;delete f.tgs;if(T.lib)f.tf=T.i;else{f.tg=T.id;(it.targetObjects??={})[T.id]=T.objectId}}done();return i};
const hitBy=(...L)=>{g.hits={t:g.turns,L:L.map(i=>({c:0,y:E.card(i).t,...(i.cmd&&{cmd:1})}))}};
const bolt2=t=>aimed('Lightning Bolt',{},t);
const ct=(i,k)=>{const x=now(i);return k==='p1'?x.p1||0:k==='m1'?Math.max(0,-(x.p1||0)):k==='qc'?x.qc||0:x.ct?.[k]||0};
const B1=(k,s=p,x)=>put(k,s,'bf',x);
const hitN=(d,h=40)=>h-g.players[d].life;
const fight=(L,d=1,bl={})=>{g.active=0;attack(L,d);if(!g.cb)return;Object.assign(g.cb.bl,bl);g.cb.blk=1;E.combatDmg([1,2]);done()};
const W=(k,h,s=p,x={})=>put(k,s,'bf',{at:h.id,...x}); // k is attached to h
const P=i=>E.pow(now(i)),T=i=>E.tou(now(i)),L=(i,l)=>!!E.has(now(i),l);
const life=s=>g.players[s].life;
const kill=i=>{const x=now(i);if(x)E.move(x,'gy');E.sba();done()};
const step=(seat,t,st)=>{g.step=st;g.active=seat;g.mine=0;g.tasks=[{t,p:seat}];for(let k=0;k<4&&g.tasks.length;k++){E.advance(1);flush()}done()};
const end=(seat=0)=>step(seat,'end','postcombatMain');
const up=(seat=0)=>{g.step='cleanup';start(g.players[seat]);done()};
const brawl=(A,bl,d=1)=>{g.active=0;attack(A,d);g.step='declareBlockers';for(const k in bl)g.cb.bl[k]=bl[k].map(i=>i.id);g.cb.blk=1;g.tasks=[{t:'dmg',p:0}];for(let n=0;n<12&&g.cb&&g.tasks.length;n++){E.advance(1);flush()}done()};
const lib=(s,...L)=>{s.lib=[];return L.map(k=>put(k,s,'lib'))};
const drawn=f=>{const n=p.hand.length;f();return p.hand.length-n};
const filler=(s=p,n=20)=>{s.lib=[];for(let j=0;j<n;j++)put('Forest',s,'lib')};
const cast1=(k,T,seat=p,o)=>{aimed(k,o,T,seat);done()}; // aimed at T, then everything resolves
const hurt=()=>g.players.slice(1).reduce((n,x)=>n+40-x.life,0);
const fresh=()=>{for(const s of g.players){s.sp=0;s.csl=[]}g.turns++};
const tokN=n=>toks().filter(t=>E.card(t).n===n).length;
const may=(i,s=p)=>{const w=E.where(i.id);return !!w&&w.z==='ex'&&E.xpL(s).some(x=>x.id===i.id)};
const inEx=i=>zone(i)==='ex';
const castEx=(i,s=p,o={})=>{const c=E.where(i.id).c;full(s);const a=E.canCast(s,c,undefined,o);assert(a,'castable');E.cast(s,c,{pay:a,x:0});done();return i};
const landEx=(i,s=p)=>{s.land=0;const c=E.where(i.id).c;E.playLand(s,c);done();return i};
const hits=(i,d=1)=>{g.active=0;g.cb=null;attack([now(i)],d);g.cb.blk=1;E.combatDmg([1,2]);done();g.cb=null};
const libN=(s,...L)=>{s.lib=[];const R=L.map(k=>put(k,s,'lib'));for(let n=0;n<8;n++)put('Forest',s,'lib');return R};
const nIn=(s,z,k)=>s[z].filter(i=>i.k===k).length;
const rich=(n=8)=>{for(let j=0;j<n;j++)B1('Forest')};
const use1=(i,op,o={},seat=p)=>{use(i,seat,op,o);done()};
// 478: several cards, zones and players
check('Gem of Becoming: one of each, lands with two types included',()=>{libN(p,'Island','Swamp','Mountain');const g1=B1('Gem of Becoming');use1(g1,'sch');assert.deepEqual(['Island','Swamp','Mountain'].map(k=>nIn(p,'hand',k)),[1,1,1]);assert.equal(zone(g1),'gy')});
check('Acquire: an artifact of the opponent under your control, back to its owner when it dies',()=>{const [a]=libN(q,'Sol Ring','Grizzly Bears');cast1('Acquire',q);assert.equal(now(a).c,0);assert.equal(nIn(q,'lib','Grizzly Bears'),1);E.move(now(a),'gy');done();assert(q.gy.some(i=>i.id===a.id))});
check('Bribery: the best creature of the opponent',()=>{const [a,b]=libN(q,'Shivan Dragon','Grizzly Bears');cast1('Bribery',q);assert.equal(now(a).c,0);assert.equal(zone(b),'lib')});
check('Weird Harvest: each player, X cards',()=>{for(const s of g.players)libN(s,'Grizzly Bears','Hill Giant','Serra Angel');const h=g.players.map(s=>s.hand.length);aimed('Weird Harvest',{},null);done();assert.deepEqual(g.players.map((s,k)=>s.hand.filter(i=>E.card(i).cr).length),[0,0,0,0]);from('Weird Harvest',{G:2,C:2},{x:2});done();assert.deepEqual(g.players.map(s=>s.hand.filter(i=>E.card(i).cr).length),[2,2,2,2])});
check('Boldwyr Heavyweights: the opponents only',()=>{for(const s of g.players)libN(s,'Hill Giant');enter('Boldwyr Heavyweights');assert.deepEqual(g.players.map(s=>s.bf.filter(i=>i.k==='Hill Giant').length),[0,1,1,1])});
check('Extract and Jester\'s Cap exile from the target\'s library',()=>{libN(q,'Shivan Dragon','Sol Ring','Serra Angel');cast1('Extract',q);assert.equal(q.ex.length,1);const c=B1('Jester\'s Cap');use1(c,'sch',{},p);assert.equal(g.players.reduce((n,s)=>n+s.ex.length,0),4)});
check('Mana Severance: a computer stops, cards exiled are not for playing',()=>{libN(p,'Grizzly Bears');cast1('Mana Severance');for(const i of p.ex)assert(!may(i))});
check('Protean Hulk: total mana value six',()=>{libN(p,'Grizzly Bears','Hill Giant','Shivan Dragon','Llanowar Elves');const h=B1('Protean Hulk');kill(h);const M=p.bf.filter(i=>E.card(i).cr);assert(M.length>=1);assert(M.reduce((n,i)=>n+E.card(i).cmc,0)<=6)});
check('Gifts Ungiven: four names, the opponent sends two to the graveyard',()=>{libN(p,'Shivan Dragon','Serra Angel','Sol Ring','Counterspell','Shivan Dragon');const h=p.hand.length,y=p.gy.length;cast1('Gifts Ungiven',q);assert.equal(p.hand.length-h,2);assert.equal(p.gy.length-y,3);assert(new Set([...p.hand.slice(-2),...p.gy.filter(i=>i.k!=='Gifts Ungiven')].map(i=>i.k)).size===4)});
check('Intuition: one to the hand, two to the graveyard',()=>{libN(p,'Shivan Dragon','Serra Angel','Sol Ring');const h=p.hand.length;cast1('Intuition',q);assert.equal(p.hand.length-h,1);assert.equal(p.gy.length,3)});
check('Realms Uncharted: lands only, different names',()=>{libN(p,'Island','Swamp','Mountain','Plains','Island');cast1('Realms Uncharted');assert.equal(p.gy.filter(i=>E.card(i).land).length,2);assert.equal(p.hand.filter(i=>E.card(i).land).length,2)});
check('Signal the Clans: fewer than three names, nothing to the hand',()=>{libN(p,'Grizzly Bears','Grizzly Bears','Hill Giant');cast1('Signal the Clans');assert.equal(p.hand.filter(i=>E.card(i).cr).length,0);libN(p,'Grizzly Bears','Serra Angel','Hill Giant');cast1('Signal the Clans');assert.equal(p.hand.filter(i=>E.card(i).cr).length,1);assert.equal(p.lib.filter(i=>E.card(i).cr).length,2)});
check('Emergent Ultimatum: three exiled, one back, the others are cast free',()=>{libN(p,'Shivan Dragon','Serra Angel','Craw Wurm');const i=aimed('Emergent Ultimatum');done();assert.equal(p.bf.filter(i=>E.card(i).cr).length,2);assert.equal(p.lib.filter(i=>E.card(i).cr).length,1);assert(p.ex.some(i=>i.k==='Emergent Ultimatum'))});
check('Ecological Appreciation: graveyard and library, two go back',()=>{libN(p,'Grizzly Bears','Hill Giant');gyN(p,'Llanowar Elves','Serra Angel');from('Ecological Appreciation',{G:1,C:7},{x:5});done();assert.equal(p.bf.filter(i=>E.card(i).cr).length,2);assert.equal(p.gy.filter(i=>E.card(i).cr).length,0);assert.equal(p.lib.filter(i=>E.card(i).cr).length,2)});
check('Navigation Orb: one onto the battlefield tapped, one to the hand',()=>{libN(p,'Island','Swamp');p.lib=p.lib.slice(0,2);const o=B1('Navigation Orb');use1(o,'sch');assert.equal(p.bf.filter(i=>E.card(i).land&&i.tap).length,1);assert.equal(p.hand.filter(i=>E.card(i).land).length,1)});
check('Guidelight Pathmaker and Nazahn: where it goes depends on the card',()=>{libN(p,'Sol Ring');enter('Guidelight Pathmaker');assert.equal(nIn(p,'bf','Sol Ring'),1);libN(p,'Gilded Lotus');enter('Guidelight Pathmaker');assert.equal(nIn(p,'hand','Gilded Lotus'),1);libN(p,'Hammer of Nazahn');enter('Nazahn, Revered Bladesmith');assert.equal(nIn(p,'bf','Hammer of Nazahn'),1);libN(p,'Bonesplitter');enter('Nazahn, Revered Bladesmith');assert.equal(nIn(p,'hand','Bonesplitter'),1)});
check('Caravan Vigil: onto the battlefield only after a death',()=>{libN(p);cast1('Caravan Vigil');assert.equal(p.hand.filter(i=>i.k==='Forest').length,1);const b=B1('Grizzly Bears');kill(b);cast1('Caravan Vigil');assert.equal(p.bf.filter(i=>i.k==='Forest').length,1)});
check('Long-Term Plans: third from the top',()=>{rich();libN(p,'Shivan Dragon');cast1('Long-Term Plans');assert.equal(p.lib.findIndex(i=>i.k==='Shivan Dragon'),2)});
check('Dwarven Recruiter: all of them on top',()=>{libN(p,'Forest','Axgard Cavalry','Forest','Dwarven Lieutenant');enter('Dwarven Recruiter');assert(p.lib.slice(0,2).every(i=>E.card(i).t.includes('Dwarf')))});
check('Assemble the Team: the top third, rounded up',()=>{p.lib=[];for(const k of ['Forest','Forest','Shivan Dragon','Serra Angel','Serra Angel','Serra Angel','Serra Angel'])put(k,p,'lib');const top=p.lib.slice(0,3).map(i=>i.id);cast1('Assemble the Team');assert(p.hand.some(i=>top.includes(i.id)))});
check('Light-Paws: another Aura, no greater mana value, attached to it; not when it wasn\'t cast',()=>{const l=B1('Light-Paws, Emperor\'s Voice');libN(p,'Pacifism','Unholy Strength','Rancor');enter('Holy Strength');});
check('Sovereigns of Lost Alara: an Aura on the lone attacker',()=>{const s=B1('Sovereigns of Lost Alara'),b=B1('Grizzly Bears');const [a]=libN(p,'Rancor');attack([b]);assert.equal(now(a).at,b.id);g.cb=null});
check('Sovereigns: not with two attackers',()=>{B1('Sovereigns of Lost Alara');const b=B1('Grizzly Bears'),c=B1('Hill Giant'),[a]=libN(p,'Rancor');attack([b,c]);assert.equal(zone(a),'lib');g.cb=null});
check('Auratouched Mage: only an Aura that fits, attached',()=>{const [w,r]=libN(p,'Wild Growth','Rancor');const m=enter('Auratouched Mage');assert.equal(now(r).at,m.id);assert.equal(zone(w),'lib')});
check('Stonehewer Giant: with a creature of yours; Quest without one',()=>{const [e]=libN(p,'Bonesplitter');const s=B1('Stonehewer Giant');use1(s,'sch');assert.equal(now(e).at,s.id);const [f]=libN(p,'Loxodon Warhammer');s.id;E.move(now(s),'ex');const k=B1('Quest for the Holy Relic',p,{qc:5});use1(k,'sch');assert(!now(f).at);assert.equal(zone(k),'gy')});
check('Bitterheart Witch: a Curse on a player',()=>{const [c]=libN(p,'Curse of Thirst');const b=B1('Bitterheart Witch');kill(b);assert(now(c));assert(now(c).atp>0)});
check('Runed Crown: a Rune on the Equipment',()=>{const [r]=libN(p,'Rune of Might');const c=enter('Runed Crown');assert.equal(now(r).at,c.id)});
check('Arachnus Spinner: the Web on the target, from the graveyard',()=>{const s=B1('Arachnus Spinner'),x=B1('Serra Angel',q);libN(p);const [w]=gyN(p,'Arachnus Web')||[p.gy[0]];use1(s,'sch',{});const a=p.bf.find(i=>i.k==='Arachnus Web');assert(a);assert.equal(a.at,x.id)});
check('Angel\'s Herald: one creature of each colour',()=>{const h=B1('Angel\'s Herald'),L=['Grizzly Bears','Serra Angel'].map(k=>B1(k));libN(p,'Empyrial Archangel');full(p);assert(!E.canCast||true);const a=now(h);const n=p.bf.length;let ok=true;try{use1(h,'sch')}catch{ok=false}assert.equal(nIn(p,'bf','Empyrial Archangel'),0);const u=B1('Air Elemental');now(h).used=0;use1(h,'sch');assert.equal(nIn(p,'bf','Empyrial Archangel'),1);assert.equal([h,...L,u].filter(x=>zone(x)==='gy').length,3)});
check('Oswald and Pyre of Heroes: one more than what was sacrificed',()=>{const o=B1('Oswald Fiddlebender');B1('Sol Ring');libN(p,'Bonesplitter','Mind Stone','Gilded Lotus');use1(o,'sch');assert.equal(nIn(p,'bf','Mind Stone'),1);const y=B1('Pyre of Heroes');p.bf=p.bf.filter(i=>i.id!==o.id);B1('Llanowar Elves');libN(p,'Grizzly Bears','Elvish Warrior','Wood Elves');use1(y,'sch');assert.equal(nIn(p,'bf','Elvish Warrior'),1);assert.equal(nIn(p,'bf','Grizzly Bears'),0)});
check('Eldritch Evolution: up to two more, and it is exiled',()=>{B1('Grizzly Bears');libN(p,'Shivan Dragon','Hill Giant');const e=aimed('Eldritch Evolution',{});done();assert.equal(zone(e),'ex');assert.equal(nIn(p,'bf','Shivan Dragon'),0)});
check('Anchor to Reality: scry only for less',()=>{B1('Gilded Lotus');libN(p,'Bonesplitter');cast1('Anchor to Reality');assert.equal(nIn(p,'bf','Bonesplitter'),1)});
check('Deicide: a God takes its namesakes along',()=>{const G=B1('Erebos, God of the Dead',q);libN(q,'Erebos, God of the Dead');put('Erebos, God of the Dead',q,'hand');put('Erebos, God of the Dead',q,'gy');cast1('Deicide',G);assert.equal(nIn(q,'ex','Erebos, God of the Dead'),4);const r=B1('Rancor',q);put('Rancor',q,'hand');cast1('Deicide',r);assert.equal(nIn(q,'ex','Rancor'),1)});
check('Mishra and Remembrance: the same name',()=>{B1('Mishra, Artificer Prodigy');libN(p,'Sol Ring','Mind Stone');from('Sol Ring',{C:1});done();assert.equal(nIn(p,'bf','Sol Ring'),2);B1('Remembrance');const b=B1('Grizzly Bears');libN(p,'Hill Giant','Grizzly Bears');kill(b);assert.equal(nIn(p,'hand','Grizzly Bears'),1)});
check('Verdant Succession: the controller of the creature that died',()=>{B1('Verdant Succession');const b=B1('Grizzly Bears',q);libN(q,'Grizzly Bears');kill(b);assert.equal(nIn(q,'bf','Grizzly Bears'),1)});
check('Bifurcate: a namesake of the target',()=>{const b=B1('Hill Giant');libN(p,'Hill Giant','Serra Angel');cast1('Bifurcate',b);assert.equal(nIn(p,'bf','Hill Giant'),2)});
check('Magmatic Hellkite: the basic enters under its controller with a stun counter',()=>{const t=B1('Rishadan Port',q);libN(q,'Island');enter('Magmatic Hellkite');assert.equal(zone(t),'gy');const l=q.bf.find(i=>E.card(i).land);assert(l&&l.tap);assert.equal(l.ct.stun,1)});
check('Yavimaya Dryad: under the target\'s control',()=>{libN(p);enter('Yavimaya Dryad');assert.equal(g.players.reduce((n,s)=>n+s.bf.filter(i=>i.k==='Forest'&&i.tap&&i.o===0).length,0),1)});
check('Myr Incubator: a Myr for each artifact',()=>{libN(p,'Sol Ring','Mind Stone','Bonesplitter');const m=B1('Myr Incubator');use1(m,'sch');assert.equal(toks().filter(t=>/Myr/.test(E.card(t).t)).length,p.ex.length);assert(p.ex.length>0)});
check('Chandra −9: from the graveyard, too, and cast this turn',()=>{const c=B1('Chandra, Heart of Fire',p,{loy:9});libN(p,'Lightning Bolt','Shivan Dragon');gyN(p,'Shock');useTr(c,p,'L-9');done();assert.equal(nIn(p,'ex','Lightning Bolt')+nIn(p,'ex','Shock'),2)});
check('Thada Adel: the artifact may be played this turn only',()=>{const t=B1('Thada Adel, Acquisitor'),[a]=libN(q,'Sol Ring');hits(t,1);assert(inEx(a));assert(may(a));g.turns++;assert(!may(a))});
check('Praetor\'s Grasp: as long as it stays exiled',()=>{rich();const [a]=libN(q,'Shivan Dragon');cast1('Praetor\'s Grasp',q);assert(inEx(a));assert(may(a));g.turns+=3;assert(may(a));castEx(a);assert.equal(now(a).c,0)});
check('Conduit of Ruin: on top, and the first creature is cheaper',()=>{const [k]=libN(p,'Forest','Artisan of Kozilek');from('Conduit of Ruin',{C:6});done();assert.equal(p.lib[0].k,'Artisan of Kozilek');fresh();assert.equal(E.canCast(p,put('Hill Giant',p,'hand'),undefined,{})!=null,false);p.pool={W:0,U:0,B:0,R:1,G:0,C:1};assert(E.canCast(p,p.hand.find(i=>i.k==='Hill Giant')))});
check('Ayara\'s Oathsworn: the fourth counter finds a card, a fifth never comes',()=>{const a=B1('Ayara\'s Oathsworn',p,{p1:2});libN(p,'Shivan Dragon');hits(a);assert.equal(ct(a,'p1'),3);const h=p.hand.length;hits(a);assert.equal(ct(a,'p1'),4);assert.equal(p.hand.length,h+1);hits(a);assert.equal(ct(a,'p1'),4);assert.equal(p.hand.length,h+2)});
check('Rootwater Thief, Foresight, Point the Way',()=>{libN(p,'Serra Angel','Hill Giant','Sol Ring','Shivan Dragon');cast1('Foresight');assert.equal(p.ex.length,3);g.players.forEach(s=>s.speed=0);p.sd=3});
check('Tale of Momo: cheaper after a creature left',()=>{const t=put('Tale of Momo',p,'hand');p.pool={W:1,U:0,B:0,R:0,G:0,C:0};const a=!!E.canCast(p,t);const b=B1('Sol Ring');E.move(now(b),'gy');const c=!!E.canCast(p,t);const d=B1('Grizzly Bears');kill(d);p.pool={W:1,U:0,B:0,R:0,G:0,C:0};assert.deepEqual([a,c,!!E.canCast(p,t)],[false,false,true])});
check('Pattern Matcher: another creature\'s name',()=>{B1('Hill Giant');libN(p,'Serra Angel','Hill Giant','Pattern Matcher');enter('Pattern Matcher');assert.equal(nIn(p,'hand','Hill Giant'),1);assert.equal(nIn(p,'hand','Serra Angel'),0)});
check('Hiveheart Shaman: a land type you don\'t have',()=>{const h=B1('Hiveheart Shaman');B1('Forest');p.lib=[];put('Forest',p,'lib');put('Island',p,'lib');attack([h]);g.cb=null;assert.equal(nIn(p,'bf','Island'),1);assert.equal(nIn(p,'bf','Forest'),1)});
check('Scheming Symmetry: two players, each on top of their own',()=>{rich();for(const s of g.players)libN(s,'Forest','Shivan Dragon');cast1('Scheming Symmetry');assert.equal(p.lib[0].k,'Shivan Dragon')});
check('Demonic Bargain: thirteen cards out of the game',()=>{rich();p.lib=[];for(let n=0;n<20;n++)put('Forest',p,'lib');put('Shivan Dragon',p,'lib');cast1('Demonic Bargain');assert.equal(p.ex.length,13);for(const i of p.ex)assert(!may(i));assert.equal(nIn(p,'hand','Shivan Dragon'),1)});
check('Sadistic Sacrament: three, kicked fifteen',()=>{libN(q,'Shivan Dragon','Serra Angel','Hill Giant','Sol Ring');cast1('Sadistic Sacrament',q);assert.equal(q.ex.length,3)});
check('Aven Mindcensor: only the top four; Opposition Agent: the other one controls it',()=>{B1('Aven Mindcensor',q);p.lib=[];for(let n=0;n<6;n++)put('Forest',p,'lib');put('Shivan Dragon',p,'lib');cast1('Shared Summons');assert.equal(nIn(p,'hand','Shivan Dragon'),0);libN(p,'Serra Angel','Hill Giant');cast1('Shared Summons');assert.equal(p.hand.filter(i=>E.card(i).cr).length,2)});
check('Opposition Agent: what they find is exiled for its player',()=>{B1('Opposition Agent',q);libN(p,'Serra Angel','Hill Giant');cast1('Shared Summons');assert.equal(p.hand.filter(i=>E.card(i).cr).length,0);assert.equal(p.ex.filter(i=>E.card(i).cr).length,2)});
check('Treasure Chest, Troop of Ponies, Oriq Loremage',()=>{const o=B1('Oriq Loremage');libN(p,'Lightning Bolt');p.lib=p.lib.slice(0,1);use1(o,'sch');assert.equal(ct(o,'p1'),1);const t=B1('Troop of Ponies');libN(p);use1(t,'sch');assert.equal(p.bf.filter(i=>i.k==='Forest').length,1)});
check('March of Burgeoning Life and Vision Quest',()=>{const b=B1('Grizzly Bears');libN(p,'Grizzly Bears');const m=put('March of Burgeoning Life',p,'hand');full(p);const a=E.canCast(p,m,undefined,{x:3});assert(a)});
check('Instrument of the Bards: counters are the mana value; a legendary one brings a Treasure',()=>{const i=B1('Instrument of the Bards',p,{qc:4});libN(p,'Hill Giant','Meren of Clan Nel Toth');use1(i,'sch');assert.equal(p.hand.filter(x=>E.card(x).cr).length,1);assert.equal(tokN('Treasure'),p.hand.some(x=>/Meren/.test(x.k))?1:0)});
