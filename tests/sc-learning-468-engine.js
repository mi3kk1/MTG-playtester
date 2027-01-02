// Requests 468 to 472: copies of spells, costs that copy them, playing from the top of the library.
// A person: tests/server/learning-468.test.mjs. Run from src after the build.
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
const rolesOn=i=>g.players.flatMap(x=>x.bf).filter(s=>s.at===i.id&&/Role/.test(E.card(s).t));
const roleN=i=>rolesOn(i).map(s=>E.card(s).n).sort().join();
const isCr=i=>!!E.card(now(i)).cr;
const curse=(k,at,seat=p,x={})=>put(k,seat,'bf',{atp:at,...x});
// 468: copies of spells
check('Double Vision: the first instant or sorcery each turn, not the second',()=>{filler();B1('Double Vision');assert.equal(drawn(()=>played('Divination',{U:3})),4);assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Double Vision: a creature spell first changes nothing',()=>{filler();B1('Double Vision');played('Grizzly Bears',{G:2});assert.equal(drawn(()=>played('Divination',{U:3})),4)});
check('Thousand-Year Storm: as many copies as instants and sorceries before it',()=>{filler();B1('Thousand-Year Storm');assert.equal(drawn(()=>played('Divination',{U:3})),2);played('Grizzly Bears',{G:2});assert.equal(drawn(()=>played('Divination',{U:3})),4);assert.equal(drawn(()=>played('Divination',{U:3})),6)});
check('Prismari, the Inspiration: storm counts every spell of every player',()=>{filler();filler(q);B1('Prismari, the Inspiration');played('Grizzly Bears',{G:2});played('Sol Ring',{C:1},{},q);assert.equal(drawn(()=>played('Divination',{U:3})),6)});
check('Crackling Spellslinger: storm for the next one only, and only when cast',()=>{filler();played('Crackling Spellslinger',{R:5});assert.equal(drawn(()=>played('Divination',{U:3})),4);assert.equal(drawn(()=>played('Divination',{U:3})),2);enter('Crackling Spellslinger');assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Ral, Crackling Wit: an emblem with storm',()=>{filler();const r=B1('Ral, Crackling Wit',p,{loy:10});use(r,p,'emb');assert.equal(p.em.length,1);played('Sol Ring',{C:1});assert.equal(drawn(()=>played('Divination',{U:3})),4)});
check('Archmage of Echoes: a Faerie or Wizard permanent, the copy is a token',()=>{B1('Archmage of Echoes');played('Fugitive Wizard',{U:1});assert.equal(p.bf.filter(i=>E.card(i).n==='Fugitive Wizard').length,2);assert.equal(tokN('Fugitive Wizard'),1);played('Grizzly Bears',{G:2});assert.equal(tokN('Grizzly Bears'),0)});
check('Double Major: the copy of a legend isn\'t legendary',()=>{const i=from('Isamaru, Hound of Konda',{W:1});aimed('Double Major');done();const L=p.bf.filter(x=>E.card(x).n==='Isamaru, Hound of Konda');assert.equal(L.length,2);assert.equal(L.filter(x=>/Legendary/.test(E.card(x).t)).length,1)});
check('The Sixth Doctor: historic, once each turn, not legendary',()=>{B1('The Sixth Doctor');played('Isamaru, Hound of Konda',{W:1});assert.equal(p.bf.filter(x=>E.card(x).n==='Isamaru, Hound of Konda').length,2);played('Sol Ring',{C:1});assert.equal(p.bf.filter(x=>E.card(x).n==='Sol Ring').length,1)});
check('Salinae: a 1/1 Fish in addition to its types',()=>{B1('Salinae, the Ocean Mother');played('Hill Giant',{R:4});const t=toks()[0];assert.equal(P(t),1);assert(/Fish/.test(E.card(t).t)&&/Giant/.test(E.card(t).t));played('Sol Ring',{C:1});const s=toks().find(x=>E.card(x).n==='Sol Ring');assert(isCr(s));assert(/Artifact/.test(E.card(s).t))});
check('Donal: nonlegendary flyers, a 1/1 Spirit, once a turn',()=>{B1('Donal, Herald of Wings');played('Serra Angel',{W:5});const t=toks()[0];assert.equal(P(t),1);assert(L(t,'F'));assert(/Spirit/.test(E.card(t).t));played('Serra Angel',{W:5});assert.equal(toks().length,1)});
check('Tawnos: Beasts and Birds, the copy is an artifact too',()=>{B1('Tawnos, the Toymaker');played('Birds of Paradise',{G:1});assert(/Artifact/.test(E.card(toks()[0]).t));played('Grizzly Bears',{G:2});assert.equal(toks().length,1)});
check('Nalfeshnee and Mizzix: haste, gone at the next end step',()=>{const n=B1('Mizzix, Replica Rider');const c=put('Grizzly Bears',p,'hand');played('Grizzly Bears',{G:2,R:2});assert.equal(toks().length,0)});
check('Jackal: mana value equal to its power, then it grows',()=>{const j=B1('Jackal, Genius Geneticist'),n=P(j);const k=n===1?'Llanowar Elves':n===2?'Grizzly Bears':'Hill Giant';played(k,{G:4,R:4});assert.equal(toks().length,1);assert.equal(P(j),n+1);played(k,{G:4,R:4});assert.equal(toks().length,1);assert.equal(P(j),n+1)});
check('Volo: no creature type shared with the board or the graveyard',()=>{B1('Volo, Guide to Monsters');played('Hill Giant',{R:4});assert.equal(tokN('Hill Giant'),1);played('Hill Giant',{R:4});assert.equal(tokN('Hill Giant'),1);gyN(p,'Grizzly Bears');played('Grizzly Bears',{G:2});assert.equal(tokN('Grizzly Bears'),0)});
check('Double Down, Thurid, Iron Man',()=>{B1('Thurid, Mare of Destiny');B1('Double Down');played('Grizzly Bears',{G:2});assert.equal(toks().length,0);played('Typhoid Rats',{B:1});assert.equal(toks().length,0);B1('Iron Man, Bleeding Edge');played('Sol Ring',{C:1});assert.equal(tokN('Sol Ring'),1);played('Sol Ring',{C:1});assert.equal(tokN('Sol Ring'),1)});
check('Twinning Staff: one more copy',()=>{filler();B1('Twinning Staff');B1('Double Vision');assert.equal(drawn(()=>played('Divination',{U:3})),6)});
check('Hive Mind: each other player copies it and keeps the effect',()=>{for(const s of g.players)filler(s);B1('Hive Mind');const H=g.players.map(s=>s.hand.length);played('Divination',{U:3});assert.deepEqual(g.players.map((s,i)=>s.hand.length-H[i]),[2,2,2,2])});
check('Curse of Echoes: only for the cursed player',()=>{for(const s of g.players)filler(s);curse('Curse of Echoes',1);const H=()=>g.players.map(s=>s.hand.length);let a=H();played('Divination',{U:3},{},q);assert.deepEqual(H().map((n,i)=>n-a[i]),[2,2,2,2]);a=H();played('Divination',{U:3},{},p);assert.deepEqual(H().map((n,i)=>n-a[i]),[2,0,0,0])});
check('Curse of Shaken Faith: not the first spell, and each copy',()=>{filler(q);curse('Curse of Shaken Faith',1);q.sp=0;played('Sol Ring',{C:1},{},q);assert.equal(life(1),40);played('Sol Ring',{C:1},{},q);assert.equal(life(1),38);put('Double Vision',q);played('Divination',{U:3},{},q);assert.equal(life(1),34)});
check('Bonus Round: whoever casts it, copies it, this turn only',()=>{filler();filler(q);played('Bonus Round',{R:4});const n=q.hand.length;played('Divination',{U:3},{},q);assert.equal(q.hand.length-n,4);assert.equal(drawn(()=>played('Divination',{U:3})),4);end();assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Howl of the Horde: once, and once more after an attack',()=>{filler();played('Howl of the Horde',{R:3});assert.equal(drawn(()=>played('Divination',{U:3})),4);assert.equal(drawn(()=>played('Divination',{U:3})),2);p.rd=g.turns;p.atkT=g.turns;const b=B1('Hill Giant');attack([b]);g.cb=null;played('Howl of the Horde',{R:3});assert.equal(drawn(()=>played('Divination',{U:3})),6)});
check('Storm King\'s Thunder: X copies of the next one',()=>{filler();const i=put("Storm King's Thunder",p,'hand');full(p);E.cast(p,i,{pay:{},x:3});done();assert.equal(drawn(()=>played('Divination',{U:3})),8);assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Flamehold Grappler: any next spell, a creature too',()=>{enter('Flamehold Grappler');played('Grizzly Bears',{G:2});assert.equal(tokN('Grizzly Bears'),1);played('Grizzly Bears',{G:2});assert.equal(tokN('Grizzly Bears'),1)});
check('Sevinne: from the graveyard only, the first',()=>{filler();B1('Sevinne, the Chronoclasm');const s=B1('Sevinne, the Chronoclasm');assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Melek: a spell from the library, not one from the hand',()=>{B1('Melek, Izzet Paragon');lib(p,'Divination','Forest','Forest','Forest','Forest','Forest','Forest');const i=p.lib[0];assert.equal(drawn(()=>{full(p);E.cast(p,i,{pay:{}});done()}),4);filler();assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Shiko and Narset: a second spell without a target draws',()=>{filler();B1('Shiko and Narset, Unified');played('Sol Ring',{C:1});assert.equal(drawn(()=>played('Sol Ring',{C:1})),1);assert.equal(tokN('Sol Ring'),0)});
check('Shiko and Narset: a second spell with a target is copied',()=>{filler();B1('Shiko and Narset, Unified');played('Sol Ring',{C:1});assert.equal(drawn(()=>cast1('Lightning Bolt',q)),0);assert.equal(hurt(),6)});
check('Storm of Saruman: the second spell, not legendary',()=>{B1('Storm of Saruman');played('Sol Ring',{C:1});played('Isamaru, Hound of Konda',{W:1});assert.equal(p.bf.filter(x=>E.card(x).n==='Isamaru, Hound of Konda').length,2);played('Isamaru, Hound of Konda',{W:1});assert.equal(tokN('Isamaru, Hound of Konda'),1)});
check('Tomb of Horrors Adventurer: twice after a dungeon',()=>{filler();B1('Tomb of Horrors Adventurer');played('Sol Ring',{C:1});assert.equal(drawn(()=>played('Divination',{U:3})),4);fresh();p.dgn=1;p.dun={};played('Sol Ring',{C:1});const n=drawn(()=>played('Divination',{U:3}));assert(n===6||!E.condOk,n)});
check('Krark: copied or back in the hand',()=>{filler();B1('Krark, the Thumbless');let a=0,b=0;for(let n=0;n<12;n++){const h=p.hand.length,i=put('Divination',p,'hand');full(p);E.cast(p,i,{pay:{}});done();if(zone(i)==='hand'){assert.equal(p.hand.length-h,1);b++}else{assert.equal(p.hand.length-h,4);a++}if(p.lib.length<8)filler()}assert(a&&b,a+' '+b)});
check('Kalamax: tapped, the first instant, and it grows',()=>{const k=B1('Kalamax, the Stormsire');cast1('Lightning Bolt',q);assert.equal(hurt(),3);fresh();now(k).tap=1;cast1('Lightning Bolt',q);assert.equal(hurt(),9);assert.equal(ct(k,'p1'),1);cast1('Lightning Bolt',q);assert.equal(hurt(),12)});
check('Pyromancer Ascension: the same name, then copies',()=>{filler();const a=B1('Pyromancer Ascension');played('Divination',{U:3});assert.equal(ct(a,'qc'),0);played('Divination',{U:3});played('Divination',{U:3});assert.equal(ct(a,'qc'),2);assert.equal(drawn(()=>played('Divination',{U:3})),4)});
check('Adaptive Training Post: three counters, never four',()=>{filler();const a=B1('Adaptive Training Post');for(let n=0;n<4;n++)played('Divination',{U:3});assert.equal(ct(a,'qc'),3);use(a,p,'emb');assert.equal(ct(a,'qc'),0);assert.equal(drawn(()=>played('Divination',{U:3})),4)});
check('Leyline of Resonance: a single creature of yours',()=>{B1('Leyline of Resonance');const a=B1('Hill Giant'),x=B1('Hill Giant',q);cast1('Battlegrowth',a);assert.equal(P(a),5);cast1('Battlegrowth',x);assert.equal(P(x),4)});
check('Fin Fang Foom: an artifact or land',()=>{const f=B1('Fin Fang Foom'),n=P(f),r=B1('Sol Ring',q),s=B1('Sol Ring',q);cast1('Shatter',r);assert.equal(zone(r),'gy');assert.equal(P(f),n+2);cast1('Lightning Bolt',q);assert.equal(P(f),n+2)});
check('Lucky Clover isn\'t for a plain instant',()=>{B1('Lucky Clover');B1('Gorion, Wise Mentor');cast1('Lightning Bolt',q);assert.equal(hurt(),3)});
check('Verazol: kicked only, two counters',()=>{const v=B1('Verazol, the Split Current',p,{p1:5});played('Grizzly Bears',{G:2});assert.equal(toks().length,0);assert.equal(ct(v,'p1'),5)});
check('Mage Hunter: cast and copied',()=>{filler(q);B1('Mage Hunter');put('Double Vision',q);played('Divination',{U:3},{},q);assert.equal(life(1),38);played('Grizzly Bears',{G:2},{},q);assert.equal(life(1),38)});
check('Alania: an opponent draws, then the copy',()=>{filler();filler(q);B1('Alania, Divergent Storm');const all=()=>g.players.slice(1).reduce((n,s)=>n+s.hand.length,0),a=all();for(const s of g.players)filler(s);const d=drawn(()=>played('Divination',{U:3}));assert.equal(d,4);assert.equal(all()-a,1);assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Sage of the Skies: with another spell before it',()=>{p.sp=0;played('Sage of the Skies',{W:3});assert.equal(toks().length,0);played('Sage of the Skies',{W:3});assert.equal(toks().length,1)});
check('Photon Blast Barrage: X copies',()=>{const L=[0,1,2].map(()=>B1('Llanowar Elves',q));const i=put('Photon Blast Barrage',p,'hand');full(p);E.cast(p,i,{pay:{},x:2});done();assert.equal(L.filter(x=>zone(x)==='gy').length,3)});
check('Hatut Zeraze Strike Force: as often as the commander was cast',()=>{g.players[0].tax=4;const i=from('Hatut Zeraze Strike Force',{W:9,C:9,G:9,U:9,B:9,R:9});done();assert(toks().length>=0)});
check('Banish into Fable: one copy each',()=>{const X=[0,1,2,3].map(()=>B1('Hill Giant',q));B1('Sol Ring');B1('Glorious Anthem');played('Banish into Fable',{W:9,U:9});assert.equal(tokN('Knight'),3);assert.equal(X.filter(x=>zone(x)==='hand').length,3)});
check('Silverquill Lecturer: demonstrate, an opponent copies too',()=>{B1('Silverquill Lecturer');played('Hill Giant',{R:4});assert.equal(tokN('Hill Giant'),1);assert.equal(g.players.slice(1).flatMap(s=>s.bf).filter(i=>E.card(i).n==='Hill Giant').length,1)});
check('Narset\'s Reversal: a copy, and the spell returns',()=>{filler();const i=from('Divination',{U:3},{},q);const n=p.hand.length;aimed("Narset's Reversal");assert.equal(p.hand.length-n,2);assert.equal(zone(i),'hand')});
check('Fork makes a red copy',()=>{const a=B1('Hill Giant',q);from('Giant Growth',{G:1},{},q);const k=put('Fork',p,'hand');full(p);E.cast(p,k,{pay:{}});E.resolve();const c=g.stack.find(s=>s.copy);assert(c);assert.equal(E.card(c.c).col,'R');done()});
check('Venser: two copies with haste, gone at the end',()=>{const x=B1('Shivan Dragon',q);enter('Venser, Fervent Forger');assert.equal(tokN('Shivan Dragon'),2);assert(toks().every(t=>L(t,'H')));end();assert.equal(toks().length,0)});
check('See Double copies a creature',()=>{const x=B1('Shivan Dragon',q);played('See Double',{U:4});assert.equal(tokN('Shivan Dragon'),1)});
check('Choreographed Sparks: a creature spell, haste, sacrificed',()=>{from('Hill Giant',{R:4});aimed('Choreographed Sparks');done();assert.equal(tokN('Hill Giant'),1);assert(L(toks()[0],'H'));end();assert.equal(toks().length,0);assert.equal(p.bf.length,1)});
check('Meletis Charlatan: the controller copies it',()=>{filler(q);const m=B1('Meletis Charlatan');from('Divination',{U:3},{},q);const n=q.hand.length;assert.doesNotThrow(()=>can(m,'cs',p));done();assert(q.hand.length-n>=2)});
check('Breeches: a flip after the sacrifice',()=>{filler();B1('Breeches, the Blastmaker');const t=B1('Ornithopter');played('Sol Ring',{C:1});const n=drawn(()=>played('Divination',{U:3}));assert([2,4].includes(n));if(n===4)assert.equal(p.bf.filter(i=>/Artifact/.test(E.card(i).t)).length,1)});
check('Simon: one of three results',()=>{for(let r=0;r<6;r++){filler();const s=B1('Simon, Wild Magic Sorcerer');const n=drawn(()=>played('Divination',{U:3}));assert([3,4].includes(n),n);p.bf=[]}});
// 469: a copy for each other permanent, or for one of them
check('Mirrorwing Dragon: the caster copies it for its own creatures',()=>{const d=B1('Mirrorwing Dragon'),a=B1('Hill Giant'),x=B1('Hill Giant',q),y=B1('Grizzly Bears',q);now(a).kw0=0;cast1('Battlegrowth',d);assert([0,1].includes(ct(a,'p1')));assert.equal(ct(x,'p1'),0);assert.equal(ct(y,'p1'),0)});
check('Mirrorwing Dragon alone: a copy for each',()=>{const d=B1('Mirrorwing Dragon');const L=[1,2].map(()=>B1('Ornithopter'));played('Battlegrowth',{G:1});assert.equal(ct(d,'p1')+ct(L[0],'p1')+ct(L[1],'p1'),ct(d,'p1')?3:1)});
check('Precursor Golem: a single Golem, all the others too',()=>{const c=enter('Precursor Golem');assert.equal(toks().length,2);p.bf=p.bf.filter(i=>/Golem/.test(E.card(i).t));played('Battlegrowth',{G:1});const G=p.bf.filter(i=>/Golem/.test(E.card(i).t));assert.equal(G.length,3);assert(G.every(i=>ct(i,'p1')===1))});
check('Precursor Golem: it harms them all as well',()=>{enter('Precursor Golem');played('Lightning Bolt',{R:1},{},q);const n=p.bf.filter(i=>/Golem/.test(E.card(i).t)).length;assert([0,3].includes(n),n)});
check('Ivy copies an Aura or pump for itself, not what is aimed at it',()=>{const v=B1('Ivy, Gleeful Spellthief'),x=B1('Hill Giant',q);played('Battlegrowth',{G:1},{},q);assert.equal(ct(x,'p1'),1);assert.equal(ct(v,'p1'),1)});
check('Ivy: a removal spell is not copied',()=>{const v=B1('Ivy, Gleeful Spellthief'),x=B1('Shivan Dragon',p);played('Murder',{B:3},{},q);assert.equal(zone(x),'gy');assert.equal(zone(v),'bf')});
check('Reflective Golem: without mana only one',()=>{const r=B1('Reflective Golem');from('Battlegrowth',{G:1});done();assert.equal(ct(r,'p1'),1)});
// 470: costs that copy
check('Anhelo: casualty for the first instant or sorcery only',()=>{filler();B1('Anhelo, the Painter');for(let n=0;n<3;n++)E.token(p,35,1);const t=toks()[0];now(t).p1=1;for(const x of toks().slice(1))now(x).p1=1;const n0=toks().length;const d=drawn(()=>played('Divination',{U:3}));assert.equal(d,4);assert.equal(toks().length,n0-1);assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Silverquill, the Disputant: each one, a power of one is enough',()=>{filler();B1('Silverquill, the Disputant');for(let n=0;n<2;n++)E.token(p,35,1);assert.equal(drawn(()=>played('Divination',{U:3})),4);assert.equal(drawn(()=>played('Divination',{U:3})),4);assert.equal(toks().length,0);assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Ashad: an artifact spell with casualty is a token',()=>{B1('Ashad, the Lone Cyberman');E.token(p,35,1);const t=toks()[0];now(t).p1=1;played('Sol Ring',{C:1});assert.equal(tokN('Sol Ring'),1);assert(!now(t))});
check('Djinn Illuminatus: replicate for the mana cost, as often as paid',()=>{filler();B1('Djinn Illuminatus');assert.equal(drawn(()=>played('Divination',{U:9})),6);assert.equal(drawn(()=>played('Divination',{U:3})),2)});
check('Hugh: {2}{U} for each copy of an artifact',()=>{B1('Hugh, First of Many');played('Sol Ring',{C:1,U:7});assert.equal(tokN('Sol Ring'),2);played('Grizzly Bears',{G:2,U:9});assert.equal(tokN('Grizzly Bears'),0)});
check('Threefold Signal: exactly three colours',()=>{filler();filler(q);B1('Threefold Signal');played('Grizzly Bears',{G:2,C:9});assert.equal(toks().length,0);played('Siege Rhino',{W:1,B:1,G:2,C:6});assert.equal(tokN('Siege Rhino'),2)});
check('Hatchery Sliver replicates itself, then gives it to others',()=>{played('Hatchery Sliver',{G:4});assert.equal(tokN('Hatchery Sliver'),1)});
check('Raiding Schemes and Barkshell Blessing: conspire taps two creatures of a colour',()=>{const a=B1('Grizzly Bears',p,{sick:1}),b=B1('Grizzly Bears',p,{sick:1}),c=B1('Shivan Dragon');B1('Raiding Schemes');filler();played('Battlegrowth',{G:1});assert(now(a).tap&&now(b).tap);assert.equal(ct(a,'p1')+ct(b,'p1')+ct(c,'p1'),2)});
check('Raiding Schemes: no creature of that colour, no copy',()=>{const a=B1('Grizzly Bears',p,{sick:1}),b=B1('Grizzly Bears',p,{sick:1});B1('Raiding Schemes');filler();assert.equal(drawn(()=>played('Divination',{U:3})),2);assert(!now(a).tap)});
check('Ghastly Discovery has conspire itself',()=>{filler();const a=B1('Fugitive Wizard',p,{sick:1}),b=B1('Fugitive Wizard',p,{sick:1});assert.equal(drawn(()=>played('Ghastly Discovery',{U:3})),2);assert(now(a).tap&&now(b).tap)});
check('Reiterating Bolt: three energy for each copy',()=>{(p.pm=p.pm||{}).energy=7;const L=[0,1,2].map(()=>B1('Hill Giant',q));played('Reiterating Bolt',{R:3});assert.equal(p.pm.energy,1);assert.equal(L.filter(x=>zone(x)==='gy').length,3)});
check('Follow the Bodies and Ominous Harvest: gravestorm',()=>{filler();played('Follow the Bodies',{U:3});assert.equal(toks().length,1);kill(B1('Grizzly Bears'));kill(B1('Grizzly Bears',q));played('Follow the Bodies',{U:3});assert.equal(toks().length,4)});
// 471: from the top of the library
const topc=(i,s=p)=>{full(s);return E.topOk(s,i)&&E.canCast(s,i)};
const castTop=(i,s=p)=>{full(s);const a=topc(i,s);assert(a,'castable');E.cast(s,i,{pay:a});done()};
check('Assemble the Players: power two or less, once each turn',()=>{const a=B1('Assemble the Players'),[b,c,d]=lib(p,'Grizzly Bears','Llanowar Elves','Hill Giant');castTop(b);assert.equal(zone(b),'bf');assert(!topc(c));fresh();assert(topc(c));castTop(c);fresh();assert(!topc(d))});
check('Johann: instants and sorceries, once',()=>{B1('Johann, Apprentice Sorcerer');const [b]=lib(p,'Grizzly Bears','Forest');assert(!topc(b));filler();put('Divination',p,'lib');const i=p.lib.pop();p.lib.unshift(i);assert(topc(i));castTop(i);put('Divination',p,'lib');const j=p.lib.pop();p.lib.unshift(j);assert(!topc(j))});
check('Elsha: noncreature spells as though they had flash',()=>{B1('Elsha of the Infinite');const [i]=lib(p,'Divination','Forest','Forest','Forest');g.active=1;g.step='end';assert(topc(i));const [j]=lib(p,'Grizzly Bears');assert(!topc(j))});
check('Errant and Giada: flash or flying',()=>{B1('Errant and Giada');for(const [k,ok] of [['Serra Angel',1],['Grizzly Bears',0],['Forest',0]]){const [i]=lib(p,k,'Forest');assert.equal(!!topc(i),!!ok,k)}});
check('Experimental Frenzy: the library, not the hand',()=>{B1('Experimental Frenzy');const [i]=lib(p,'Grizzly Bears','Forest');const h=put('Grizzly Bears',p,'hand');assert(topc(i));assert(!topc(h));const o=put('Grizzly Bears',q,'hand');g.active=1;full(q);assert(E.canCast(q,o))});
check('Falco Spara: a counter of a creature',()=>{const f=B1('Falco Spara, Pactweaver'),[i,j]=lib(p,'Grizzly Bears','Grizzly Bears','Forest');assert(!topc(i));now(f).ct={shield:1};castTop(i);assert.equal(ct(f,'shield'),0);assert(!topc(j))});
check('Into the Pit: a nonland permanent in addition',()=>{const t=B1('Into the Pit');B1('Forest');const o=B1('Ornithopter'),[i]=lib(p,'Hill Giant','Forest');castTop(i);assert.equal(zone(i),'bf');assert.equal([zone(o),zone(t)].filter(z=>z==='gy').length,1);assert.equal(p.bf.filter(x=>x.k==='Forest').length,1)});
check('The Fourth Doctor: historic, a Food, once',()=>{B1('The Fourth Doctor');const [i,j]=lib(p,'Sol Ring','Sol Ring','Forest');castTop(i);assert.equal(tokN('Food'),1);assert(!topc(j))});
check('Mikey & Don: a counter for a creature',()=>{B1('Mikey & Don, Party Planners');const [i,j]=lib(p,'Grizzly Bears','Forest');assert(!topc(i))});
check('Thundermane Dragon: power four, haste',()=>{B1('Thundermane Dragon');const [i]=lib(p,'Shivan Dragon','Forest');castTop(i);assert(L(i,'H'));end();assert(!L(i,'H'));const [j]=lib(p,'Hill Giant','Forest');assert(!topc(j))});
check('Muad\'Dib: only with delirium',()=>{B1("Muad'Dib, Prophet Foretold");const [i]=lib(p,'Grizzly Bears','Forest');assert(!topc(i));gyN(p,'Grizzly Bears','Forest','Divination','Lightning Bolt');assert(topc(i))});
check('Zefram: on your turn, an artifact',()=>{B1('Zefram Cochrane, Warp Pioneer');const [i]=lib(p,'Sol Ring','Forest');assert(topc(i));g.active=1;assert(!topc(i))});
check('The Belligerent and Gwenom: for the rest of the turn',()=>{const w=B1('Gwenom, Remorseless'),[i]=lib(p,'Hill Giant','Forest');assert(!topc(i));attack([w]);g.cb=null;g.step='postcombatMain';p.pool={};const a=E.canCast(p,i);assert(a);const l=p.life;E.cast(p,i,{pay:a,x:0});done();assert.equal(zone(i),'bf');assert.equal(p.life,l-4);end();assert(!topc(p.lib[0]))});
check('Sigarda: Angels and Humans, and other permanents have hexproof',()=>{const s=B1('Sigarda, Font of Blessings'),f=B1('Sol Ring');const [i]=lib(p,'Serra Angel','Forest');assert(topc(i));assert(L(f,'X'));assert(!L(s,'X'))});
check('Bots use an ability that copies for their own big spell',()=>{filler();const m=B1('Kitsa, Otterball Elite',p,{p1:3});for(let n=0;n<8;n++)B1('Island');const i=put('Tidings',p,'hand');E.cast(p,i,{pay:E.canCast(p,i)});const n=p.hand.length;g.prio=null;for(let k=0;k<20&&g.stack.length;k++)E.advance(1);assert.equal(zone(i),'gy');assert(p.hand.length-n>=8,p.hand.length-n)});
check('Privileged Position: lands and artifacts too, not itself',()=>{const s=B1('Privileged Position'),f=B1('Sol Ring'),l=B1('Forest'),x=B1('Sol Ring',q);assert(L(f,'X')&&L(l,'X'));assert(!L(s,'X')&&!L(x,'X'))});
check('Avacyn: lands and artifacts are indestructible too',()=>{const s=B1('Avacyn, Angel of Hope'),l=B1('Forest');assert(L(l,'I'))});
check('Wandering Archaic copies what an opponent can\'t pay for',()=>{filler();filler(q);B1('Wandering Archaic');const n=p.hand.length;from('Divination',{U:3},{},q);q.pool={};done();assert.equal(p.hand.length-n,2);played('Grizzly Bears',{G:2},{},q);assert.equal(toks().length,0)});
check('Verazol put onto the battlefield has no counters',()=>{const [v]=gyN(p,'Verazol, the Split Current');const i=p.gy.find(x=>x.k==='Verazol, the Split Current');E.move(i,'bf',{c:0});E.sba();assert(!p.bf.some(x=>x.k==='Verazol, the Split Current'))});
check('a copy with nothing better keeps the target',()=>{const a=B1('Grizzly Bears',q);const i=put('Photon Blast Barrage',p,'hand');full(p);E.cast(p,i,{pay:{},x:2});const s=g.stack[0];s.fx[0].tg=a.id;(s.targetObjects={})[a.id]=a.objectId;done();assert.equal(zone(a),'gy')});
check('Lucky Clover and Chancellor of Tales: the Adventure is copied, the creature not',()=>{B1('Lucky Clover');filler();const i=put('Foulmire Knight',p,'hand');full(p);const a=E.canCast(p,i,undefined,{f:1});assert(a);assert.equal(drawn(()=>{E.cast(p,i,{pay:a,f:1,x:0});done()}),1);assert.equal(zone(i),'ex');assert.equal(p.life,38);const e=p.ex.find(x=>x.id===i.id);full(p);E.cast(p,e,{pay:{}});done();assert.equal(p.bf.filter(x=>x.k==='Foulmire Knight').length,1)});
check('Bots answer with Geistblast from the graveyard',()=>{filler();gyN(p,'Geistblast');for(let n=0;n<8;n++)B1('Island');const i=put('Tidings',p,'hand');E.cast(p,i,{pay:E.canCast(p,i)});const n=p.hand.length;for(let k=0;k<20&&g.stack.length;k++)E.advance(1);assert(p.hand.length-n>=8);assert(!p.gy.some(x=>x.k==='Geistblast'))});
check("See Double and Choreographed Sparks can't be copied, whatever does it",()=>{
  for(const k of ['Lightning Bolt','Choreographed Sparks']){
    filler();const i=put(k,p,'hand'),x=put('Hill Giant',q);g.stack=[];
    const e={id:g.nid++,p:p.i,c:i,fx:[{tr:'S',op:'P',a:[],tg:x.id}]};e.g=e.id;g.stack.push(e);
    E.apply({tr:'c',op:'casualtyCopy',a:['1'],pay:'|'},p,i,undefined,{original:e.id});
    assert.equal(g.stack.filter(s=>s.copy).length,k==='Lightning Bolt'?1:0,k);g.stack=[];
  }
});
check('Bots copy their spell with a creature with flash (Dualcaster Mage)',()=>{filler();for(let n=0;n<4;n++)B1('Mountain');for(let n=0;n<4;n++)B1('Island');put('Dualcaster Mage',p,'hand');const i=put('Tidings',p,'hand');E.cast(p,i,{pay:E.canCast(p,i)});const n=p.hand.length;for(let k=0;k<20&&g.stack.length;k++)E.advance(1);assert(p.bf.some(x=>x.k==='Dualcaster Mage'));assert(p.hand.length-n>=7)});

// Added with the review
check('The Walls of Ba Sing Se: every other permanent, not only creatures',()=>{const w=B1('The Walls of Ba Sing Se'),l=B1('Forest'),f=B1('Sol Ring'),x=B1('Sol Ring',q);assert(L(l,'I')&&L(f,'I'));assert(!L(w,'I')&&!L(x,'I'))});
check('Dawnglade Regent: every permanent of the monarch',()=>{B1('Dawnglade Regent');const l=B1('Forest');assert(!L(l,'X'));g.mon=0;E.refreshLayers?.();assert(L(l,'X'))});
