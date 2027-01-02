// Requests 492 to 499: entering as a copy and becoming a copy.
// A person: tests/server/learning-492.test.mjs. Run from src after the build.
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
const use1=(i,op,o={},seat=p)=>{use(i,seat,op,o);done()};
const N1=i=>E.card(now(i)).n,Ty=i=>E.card(now(i)).t;
const ent=(k,s=p)=>{const i=enter(k,s);done();return i};
const clean=()=>{E.cleanup();E.sba();done()};
const nIn=(s,z,k)=>s[z].filter(i=>i.k===k).length;
const libN=(s,...L)=>{s.lib=[];const R=L.map(k=>put(k,s,'lib'));for(let n=0;n<8;n++)put('Forest',s,'lib');return R};
// entering as a copy
check('Body Double: the best creature card of any graveyard, not a permanent',()=>{gyN(q,'Shivan Dragon');gyN(p,'Grizzly Bears','Sol Ring');B1('Serra Angel',q);const b=ent('Body Double');assert.equal(N1(b),'Shivan Dragon');assert.equal(P(b),5);assert(L(b,'F'));assert.equal(nIn(q,'gy','Shivan Dragon'),1);kill(b);assert.equal(nIn(p,'gy','Body Double'),1);assert.equal(E.card(p.gy.at(-1)).n,'Body Double')});
check('Body Double: nothing there, it stays 0/0 and dies',()=>{const b=ent('Body Double');assert.equal(zone(b),'gy')});
check('Body Double copies a card that enters as a copy and asks again',()=>{gyN(p,'Body Double');gyN(q,'Serra Angel');const b=ent('Body Double');assert(['Serra Angel'].includes(N1(b)),N1(b))});
check('Body Double: enters triggers and counters are those of the copy',()=>{gyN(p,'Mulldrifter');const n=p.hand.length;ent('Body Double');assert.equal(p.hand.length-n,2);p.gy=[];gyN(p,'Triskelion');const t=ent('Body Double');assert.equal(ct(t,'p1'),3)});
check('Activated Sleeper, Ezri Dax: only what died this turn',()=>{const a=B1('Shivan Dragon',q);gyN(q,'Serra Angel');gyN(p,'Serra Angel');const e0=ent('Ezri Dax, Newly Joined');assert.equal(P(e0),2);kill(a);const s=ent('Activated Sleeper');assert.equal(N1(s),'Shivan Dragon');assert(/Phyrexian/.test(Ty(s))&&/Dragon/.test(Ty(s)));kill(e0);const m=B1('Hill Giant');kill(m);const e=ent('Ezri Dax, Newly Joined');assert.equal(N1(e),'Ezri Dax, Newly Joined');assert(/Legendary/.test(Ty(e))&&/Trill/.test(Ty(e))&&/Giant/.test(Ty(e)));assert.equal(P(e),3)});
check('Superior Spider-Man: 4/4 with its name, the card is exiled',()=>{const [d]=gyN(q,'Shivan Dragon');const s=ent('Superior Spider-Man');assert.equal(N1(s),'Superior Spider-Man');assert.equal(P(s),4);assert.equal(T(s),4);assert(L(s,'F'));assert(/Spider Human Hero/.test(Ty(s)));assert.equal(zone(d),'ex')});
check('Echoing Deeps and Vesuva: a land, tapped',()=>{gyN(q,'Wasteland');const e=ent('Echoing Deeps');assert.equal(N1(e),'Wasteland');assert(/Cave/.test(Ty(e)));assert(now(e).tap);B1('Rishadan Port',q);const v=ent('Vesuva');assert(['Rishadan Port','Wasteland'].includes(N1(v)));assert(now(v).tap);p.bf=[];q.bf=[];const w=ent('Vesuva');assert.equal(N1(w),'Vesuva');assert(!now(w).tap)});
check('Mockingbird: mana value up to the mana spent',()=>{B1('Shivan Dragon',q);B1('Hill Giant',q);const i=put('Mockingbird',p,'hand');p.pool={W:0,U:4,B:0,R:0,G:0,C:0};const a=E.canCast(p,i,undefined,{x:3});E.cast(p,i,{pay:a,x:3});done();assert.equal(N1(i),'Hill Giant');assert(L(i,'F'));assert(/Bird/.test(Ty(i)));const m=ent('Mockingbird');assert.equal(N1(m),'Mockingbird')});
check('Moritte: counters and changeling only for a creature',()=>{B1('Hill Giant');const m=ent('Moritte of the Frost');assert.equal(N1(m),'Hill Giant');assert.equal(P(m),5);assert(/Snow/.test(Ty(m))&&/Legendary/.test(Ty(m)));assert(E.isType?.(now(m),'Goblin')??E.card(now(m)).chg);p.bf=[];B1('Gilded Lotus');const l=ent('Moritte of the Frost');assert.equal(N1(l),'Gilded Lotus');assert.equal(ct(l,'p1'),0);assert(/Legendary/.test(Ty(l)))});
check('Callidus Assassin: destroys another one of that name',()=>{const d=B1('Shivan Dragon',q);const c=ent('Callidus Assassin');assert.equal(N1(c),'Shivan Dragon');assert(now(c).tap);assert.equal(zone(d),'gy');assert.equal(zone(c),'bf')});
check('The Mimeoplasm: two cards are exiled, the power of the other one in counters',()=>{gyN(p,'Shivan Dragon');gyN(q,'Serra Angel','Sol Ring');const m=ent('The Mimeoplasm');assert(['Shivan Dragon','Serra Angel'].includes(N1(m)));assert(ct(m,'p1')>=4);assert.equal(p.ex.length+q.ex.length,2);assert.equal(q.gy.length,1);p.gy=[];q.gy=[];gyN(p,'Hill Giant');const n=ent('The Mimeoplasm');assert.equal(zone(n),'gy')});
check('Sakashima\'s Protege: only what entered this turn',()=>{B1('Shivan Dragon',q);const a=ent('Serra Angel',q);const s=ent('Sakashima\'s Protege');assert.equal(N1(s),'Serra Angel')});
check('Essence of the Wild: creatures you control, tokens, too',()=>{const e=B1('Essence of the Wild');const b=ent('Grizzly Bears');assert.equal(N1(b),'Essence of the Wild');assert.equal(P(b),6);const c=ent('Grizzly Bears',q);assert.equal(P(c),2);E.token(p,35,1);assert.equal(own(p,'Essence of the Wild'),3);ent('Sol Ring');assert.equal(own(p,'Sol Ring'),1)});
check('Thunderbond Vanguard: creature tokens only',()=>{const v=B1('Thunderbond Vanguard');E.token(p,35,2);done();assert.equal(own(p,'Thunderbond Vanguard'),3);assert.equal(P(v),3);E.token(p,45,1);assert.equal(own(p,'Treasure'),1);ent('Grizzly Bears');assert.equal(own(p,'Grizzly Bears'),1)});
check('Infinite Reflection: the others, and later ones as they enter',()=>{const a=B1('Shivan Dragon'),b=B1('Grizzly Bears'),x=B1('Hill Giant',q);E.token(p,35,1);const i=put('Infinite Reflection',p,'hand');const y=E.move(i,'bf',{c:0});E.etb(y,{host:now(a)});done();assert.equal(N1(b),'Shivan Dragon');assert.equal(N1(x),'Hill Giant');assert.equal(own(p,'Goblin'),1);const c=ent('Llanowar Elves');assert.equal(N1(c),'Shivan Dragon');kill(y);assert.equal(N1(b),'Shivan Dragon');const d=ent('Llanowar Elves');assert.equal(N1(d),'Llanowar Elves')});
check('Evil Twin destroys its original',()=>{const d=B1('Shivan Dragon',q),o=B1('Serra Angel',q);const e=ent('Evil Twin');assert.equal(N1(e),'Shivan Dragon');now(e).sick=0;use1(e,'K',{tg:d.id});assert.equal(zone(d),'gy')});
check('Mercurial Pretender, Sakashima: back to the hand',()=>{B1('Serra Angel');const m=ent('Mercurial Pretender');assert.equal(N1(m),'Serra Angel');use1(m,'i');assert.equal(zone(m),'hand');const s=ent('Sakashima the Impostor');assert.equal(N1(s),'Sakashima the Impostor');assert(/Legendary/.test(Ty(s)));assert.equal(P(s),4);use1(s,'nes');end(0);assert.equal(zone(s),'hand')});
check('Gigantoplasm, Quicksilver Gargantuan, Colossal Clone Master: sizes',()=>{B1('Shivan Dragon',q);const a=ent('Gigantoplasm');useTr(a,p,'aX',7);done();assert.equal(P(a),7);assert.equal(T(a),7);const b=ent('Quicksilver Gargantuan');assert.equal(P(b),7);assert.equal(N1(b),'Shivan Dragon');B1('Forest');B1('Forest');B1('Island');B1('Swamp');const c=ent('Colossal Clone Master');assert(!/Legendary/.test(Ty(c)));assert.equal(P(c),3);B1('Plains');E.sba();assert.equal(P(c),4)});
check('Pirated Copy: also when one of the same name deals the damage',()=>{const d=B1('Shivan Dragon'),o=B1('Hill Giant');const c=ent('Pirated Copy');assert.equal(N1(c),'Shivan Dragon');assert(/Pirate/.test(Ty(c)));let n=p.hand.length;hits(c);assert.equal(p.hand.length-n,1);n=p.hand.length;hits(d);assert.equal(p.hand.length-n,1);n=p.hand.length;hits(o);assert.equal(p.hand.length,n)});
check('Undercover Operative: a shield only for your own',()=>{B1('Shivan Dragon',q);const a=ent('Undercover Operative');assert.equal(ct(a,'shield'),0);q.bf=[];p.bf=[];B1('Shivan Dragon');const b=ent('Undercover Operative');assert.equal(ct(b,'shield'),1)});
check('Dominion Saboteur: the same counters, not legendary',()=>{B1('Shivan Dragon',q,{p1:3,ct:{stun:1,M:1}});const a=ent('Dominion Saboteur');assert.equal(N1(a),'Shivan Dragon');assert.equal(ct(a,'p1'),3);assert.equal(ct(a,'stun'),1);assert.equal(ct(a,'M'),1)});
check('Dack\'s Duplicate, Copycrook, Flesh Duplicate',()=>{B1('Hill Giant',q);q.life=50;const d=ent('Dack\'s Duplicate');assert(L(d,'H'));attack([d],1);assert.equal(ct(d,'p1'),1);g.cb=null;const c=ent('Copycrook');now(c).sick=0;const n=p.gy.length;attack([c],2);assert.equal(p.gy.length,n+1);g.cb=null;const f=ent('Flesh Duplicate');assert.equal(ct(f,'time'),3);up(0);up(0);assert.equal(zone(f),'bf');up(0);assert.equal(zone(f),'gy')});
check('Chameleon: a creature of yours, keeps its name',()=>{B1('Shivan Dragon',q);B1('Serra Angel');const c=ent('Chameleon, Master of Disguise');assert.equal(N1(c),'Chameleon, Master of Disguise');assert.equal(P(c),4);assert(L(c,'F'))});
check('Vesuvan Doppelganger: blue, and a new form in each upkeep',()=>{const a=B1('Shivan Dragon',q);const v=ent('Vesuvan Doppelganger');assert.equal(N1(v),'Shivan Dragon');assert.equal(E.card(now(v)).col,'U');kill(a);B1('Blightsteel Colossus',q);up(0);assert.equal(N1(v),'Blightsteel Colossus');assert.equal(E.card(now(v)).col,'U');assert.equal(E.card(now(v)).fx.filter(f=>f.tr==='u').length,1)});
check('Naga Fleshcrafter: renew makes the others copies until the turn ends',()=>{const d=B1('Shivan Dragon'),b=B1('Grizzly Bears'),[n]=gyN(p,'Naga Fleshcrafter');useTr(n,p,'g2U');done();assert.equal(zone(n),'ex');const x=[d,b].find(i=>ct(i,'p1'));assert.equal(N1(d),N1(b));clean();assert.equal(N1(d),'Shivan Dragon');assert.equal(N1(b),'Grizzly Bears')});
check('Sakashima of a Thousand Faces: two legends stay',()=>{B1('Shivan Dragon');const k=B1('Kiki-Jiki, Mirror Breaker');p.bf=p.bf.filter(i=>i.id===k.id);const s=ent('Sakashima of a Thousand Faces');E.sba();assert.equal(zone(k),'bf');assert.equal(zone(s),'bf')});
check('Estrid\'s Invocation: an enchantment of yours, leaves and returns',()=>{B1('Honden of Seeing Winds');const e=ent('Estrid\'s Invocation');assert(['Honden of Seeing Winds','Estrid\'s Invocation'].includes(N1(e)));p.bf=[];B1('Glorious Anthem');const f=ent('Estrid\'s Invocation');assert.equal(N1(f),'Glorious Anthem');up(0);assert.equal(own(p,'Glorious Anthem'),2)});
check('Surgical Metamorph: any permanent, also an artifact',()=>{B1('Glorious Anthem',q);const s=ent('Surgical Metamorph');assert.equal(N1(s),'Glorious Anthem');assert(/Artifact/.test(Ty(s)))});
// becoming a copy
check('Lazav, Dimir Mastermind: keeps name, hexproof and the ability',()=>{const l=B1('Lazav, Dimir Mastermind');const d=B1('Shivan Dragon',q);kill(d);assert.equal(N1(l),'Lazav, Dimir Mastermind');assert.equal(P(l),5);assert(L(l,'F')&&L(l,'X'));const t=put('Blightsteel Colossus',q,'hand');const c=put('Colossal Dreadmaw',q,'hand');E.move(c,'gy');E.sba();done();assert([5,6].includes(P(l)))});
check('Lazav, the Multifarious and Likeness Looter: mana value X',()=>{gyN(p,'Hill Giant');const l=B1('Lazav, the Multifarious');useTr(l,p,'aX',4);done();assert.equal(N1(l),'Lazav, the Multifarious');assert.equal(P(l),3);assert.equal(nIn(p,'gy','Hill Giant'),1);const k=B1('Likeness Looter');useTr(k,p,'aX',4);done();assert.equal(N1(k),'Hill Giant');assert(L(k,'F'));clean();assert.equal(N1(k),'Hill Giant')});
check('Dimir Doppelganger: the card is exiled',()=>{const d=B1('Dimir Doppelganger'),[x]=gyN(q,'Shivan Dragon');use1(d,'G');assert.equal(zone(x),'ex');assert.equal(N1(d),'Shivan Dragon');gyN(q,'Serra Angel');assert(E.card(now(d)).fx.some(f=>f.op==='bec'))});
check('Shifting Woodland: a permanent card, until the turn ends',()=>{const w=B1('Shifting Woodland');gyN(p,'Shivan Dragon','Sol Ring','Glorious Anthem','Lightning Bolt');useTr(w,p,'a2GG');done();assert.notEqual(N1(w),'Shifting Woodland');clean();assert.equal(N1(w),'Shifting Woodland')});
check('Scion of the Ur-Dragon: the card that was found',()=>{const s=B1('Scion of the Ur-Dragon');libN(p,'Shivan Dragon','Serra Angel');use1(s,'U');assert.equal(nIn(p,'gy','Shivan Dragon'),1);assert.equal(N1(s),'Shivan Dragon');clean();assert.equal(N1(s),'Scion of the Ur-Dragon')});
check('The Ever-Changing \'Dane: what was sacrificed',()=>{const d=B1('The Ever-Changing \'Dane');const x=B1('Shivan Dragon');use1(d,'bec');assert.equal(zone(x),'gy');assert.equal(N1(d),'Shivan Dragon');assert(E.card(now(d)).fx.some(f=>f.op==='bec'))});
check('Permeating Mass: the creature it fights becomes one',()=>{const m=B1('Permeating Mass'),d=B1('Serra Angel',q);brawl([m],{[m.id]:[d]});assert.equal(N1(d),'Permeating Mass');assert.equal(now(d).c,1)});
check('Identity Thief: exiled, copied, back at the end of turn',()=>{const t=B1('Identity Thief'),d=B1('Shivan Dragon',q);attack([t],1);assert.equal(N1(t),'Shivan Dragon');assert.equal(zone(d),'ex');g.cb=null;end(0);assert.equal(own(q,'Shivan Dragon'),1);clean();assert.equal(N1(t),'Identity Thief')});
check('Zygon Infiltrator: as long as the other one stays tapped',()=>{const z=B1('Zygon Infiltrator'),d=B1('Shivan Dragon',q);use1(z,'t',{tg:d.id});assert.equal(N1(z),'Shivan Dragon');assert.equal(ct(d,'stun'),1);clean();assert.equal(N1(z),'Shivan Dragon');now(d).tap=0;E.sba();assert.equal(N1(z),'Zygon Infiltrator')});
check('Reflection Net: the exiled creature, once',()=>{const d=B1('Shivan Dragon',q);const n=ent('Reflection Net');assert.equal(zone(d),'ex');const b=B1('Grizzly Bears');useTr(n,p,'a2|');done();assert.equal(N1(b),'Shivan Dragon');assert(!can(n,'bec',p));kill(n);assert.equal(own(q,'Shivan Dragon'),1);assert.equal(N1(b),'Shivan Dragon')});
check('Assimilation Aegis: as long as it is attached',()=>{const d=B1('Shivan Dragon',q),b=B1('Grizzly Bears');const a=ent('Assimilation Aegis');assert.equal(zone(d),'ex');use1(a,'at',{tg:b.id});assert.equal(N1(b),'Shivan Dragon');clean();assert.equal(N1(b),'Shivan Dragon');const c=B1('Hill Giant');now(a).used=0;use1(a,'at',{tg:c.id});E.sba();assert.equal(N1(b),'Grizzly Bears');assert.equal(N1(c),'Shivan Dragon');kill(a);assert.equal(N1(c),'Hill Giant')});
check('Blade of Shared Souls: the bearer becomes another creature',()=>{const d=B1('Shivan Dragon');const b=ent('Blade of Shared Souls');const t=toks()[0];assert.equal(N1(t),'Shivan Dragon');kill(b);assert.equal(N1(t),'Rebel')});
check('Secret Invasion: until it leaves',()=>{const d=B1('Shivan Dragon',q),b=B1('Grizzly Bears');const i=put('Secret Invasion',p,'hand');const y=E.move(i,'bf',{c:0});E.etb(y,{host:now(b)});done();assert.equal(zone(d),'ex');assert.equal(N1(b),'Shivan Dragon');clean();assert.equal(N1(b),'Shivan Dragon');kill(y);assert.equal(N1(b),'Grizzly Bears');assert.equal(own(q,'Shivan Dragon'),1)});
check('Absorb Identity: Shapeshifters for a turn',()=>{const d=B1('Shivan Dragon',q),s=B1('Shapesharer'),b=B1('Grizzly Bears');cast1('Absorb Identity',d);assert.equal(zone(d),'hand');assert.equal(N1(s),'Shivan Dragon');assert.equal(N1(b),'Grizzly Bears');clean();assert.equal(N1(s),'Shapesharer')});
check('Shapesharer: until your next turn',()=>{const s=B1('Shapesharer'),d=B1('Shivan Dragon',q);useTr(s,p,'a2U');done();assert.equal(N1(s),'Shivan Dragon');clean();assert.equal(N1(s),'Shivan Dragon');up(1);assert.equal(N1(s),'Shivan Dragon');up(0);assert.equal(N1(s),'Shapesharer')});
check('Absorbing Man: an artifact or land, a creature all the same',()=>{const a=B1('Absorbing Man');B1('Gilded Lotus',q);step(0,'firstMain','draw');assert.equal(N1(a),'Absorbing Man');assert.equal(P(a),4);assert(/Artifact/.test(Ty(a))&&/Creature/.test(Ty(a)));clean();assert(/Artifact/.test(Ty(a)));up(0);assert(!/Artifact/.test(Ty(a)))});
check('Cephalid Facetaker, Crystalline Resonance, Volrath',()=>{B1('Shivan Dragon',q);const c=B1('Cephalid Facetaker');step(0,'attack','precombatMain');assert.equal(N1(c),'Shivan Dragon');assert.equal(P(c),1);clean();assert.equal(N1(c),'Cephalid Facetaker');const v=B1('Volrath, the Shapestealer');B1('Blightsteel Colossus',q,{p1:1});useTr(v,p,'a1');done();assert.equal(N1(v),'Blightsteel Colossus');assert.equal(P(v),7);assert(E.card(now(v)).fx.some(f=>f.op==='bcp'));clean();up(1);assert.equal(N1(v),'Blightsteel Colossus');up(0);assert.equal(N1(v),'Volrath, the Shapestealer')});
check('Fleeting Reflection, True Polymorph, Shuri, Saheeli: two targets',()=>{B1('Shivan Dragon',q);const b=B1('Grizzly Bears',p,{tap:1});aimed('Fleeting Reflection');done();assert.equal(N1(b),'Shivan Dragon');assert(!now(b).tap&&L(b,'X'));clean();assert.equal(N1(b),'Grizzly Bears');aimed('True Polymorph');done();assert.equal(own(p,'Shivan Dragon')+own(q,'Shivan Dragon')+own(q,'Grizzly Bears'),2);q.bf=[];p.bf=[];const s=B1('Shuri, Wakandan Inventor'),o=B1('Ornithopter'),l=B1('Gilded Lotus');useTr(s,p,'a1');done();assert.equal(own(p,'Ornithopter')+2*own(p,'Gilded Lotus'),4);clean();assert.equal(own(p,'Ornithopter')+own(p,'Gilded Lotus'),2)});
check('The Mycosynth Gardens: mana value X',()=>{const m=B1('The Mycosynth Gardens'),l=B1('Gilded Lotus'),s=B1('Sol Ring');useTr(m,p,'aX',5);done();assert.equal(N1(m),'Gilded Lotus');clean();assert.equal(N1(m),'Gilded Lotus')});
check('Oko, the Trickster',()=>{const o=B1('Oko, the Trickster',p,{loy:9}),d=B1('Shivan Dragon');use(o,p,'bcp',{tg:d.id});done();assert.equal(N1(o),'Shivan Dragon');clean();assert.equal(N1(o),'Oko, the Trickster');assert.equal(now(o).loy,9);g.turns++;useTr(o,p,'L-7');done();assert.equal(P(d),10);assert(L(d,'T'));clean();assert.equal(P(d),5)});
check('Silent Hallcreeper: each choice once',()=>{const s=B1('Silent Hallcreeper');for(let k=0;k<2;k++){now(s).tap=0;hits(s)}assert.equal(ct(s,'p1'),2);assert.equal(N1(s),'Silent Hallcreeper');B1('Shivan Dragon');now(s).tap=0;hits(s);assert.equal(N1(s),'Shivan Dragon')});
check('Vesuvan Drifter and Deepfathom Echo at the beginning of combat',()=>{const v=B1('Vesuvan Drifter');top(p,'Shivan Dragon');step(0,'attack','precombatMain');assert.equal(N1(v),'Shivan Dragon');clean();assert.equal(N1(v),'Vesuvan Drifter');top(p,'Forest');step(0,'attack','precombatMain');assert.equal(N1(v),'Vesuvan Drifter');p.bf=[];const e=B1('Deepfathom Echo');B1('Shivan Dragon');step(0,'attack','precombatMain');assert(['Shivan Dragon','Deepfathom Echo'].includes(N1(e)));clean();assert.equal(N1(e),'Deepfathom Echo')});
check('Lazav, Wearer of Faces: a creature card it exiled',()=>{const l=B1('Lazav, Wearer of Faces'),[d]=gyN(q,'Shivan Dragon');attack([l]);assert.equal(zone(d),'ex');g.cb=null;const c=toks()[0];assert.equal(E.card(c).n,'Clue');use1(c,'D');assert.equal(N1(l),'Shivan Dragon');clean();assert.equal(N1(l),'Lazav, Wearer of Faces')});
check('Kimahri: the tapped creature',()=>{const k=B1('Kimahri, Valiant Guardian'),d=B1('Shivan Dragon',q);step(0,'attack','precombatMain');assert(now(d).tap);assert.equal(ct(k,'p1'),1);assert.equal(N1(k),'Kimahri, Valiant Guardian');assert.equal(P(k),6);assert(L(k,'V')&&L(k,'F'));clean();assert.equal(P(k),6)});
// token copies
check('Orvar: a permanent of yours that the spell targets',()=>{B1('Orvar, the All-Form');const b=B1('Serra Angel');const i=put('Giant Growth',p,'hand');full(p);E.cast(p,i,{pay:{},x:0,tg:b.id});done();assert(own(p,'Serra Angel')>=1)});
check('The Notary Hobbits, Gyrus: copies',()=>{const n=ent('The Notary Hobbits');assert.equal(own(p,'The Notary Hobbits'),3);p.bf=[];const gy=B1('Gyrus, Waker of Corpses',p,{p1:5});gyN(p,'Serra Angel');attack([gy]);assert.equal(own(p,'Serra Angel'),1);assert.equal(nIn(p,'ex','Serra Angel'),1);g.cb=null});
check('Norin and Feldon: an artifact with haste that leaves when anyone casts a spell',()=>{gyN(p,'Hill Giant');const f=B1('Norin and Feldon');useTr(f,p,'a2R');done();const t=toks()[0];assert.equal(N1(t),'Hill Giant');assert(/Artifact/.test(Ty(t))&&L(t,'H'));assert.equal(nIn(p,'gy','Hill Giant'),1);cast1('Lightning Bolt',q);assert.equal(toks().length,0)});
check('Calix: Calix itself or an enchanted creature',()=>{const c=B1('Calix, Guided by Fate'),a=B1('Glorious Anthem');hits(c);assert.equal(own(p,'Glorious Anthem'),2);g.turns++;const b=B1('Hill Giant');hits(b);assert.equal(own(p,'Glorious Anthem'),2)});
check('Tempt with Reflections, Tamiyo',()=>{const b=B1('Serra Angel');aimed('Tempt with Reflections');done();const o=g.players.slice(1).reduce((n,s)=>n+own(s,'Serra Angel'),0);assert.equal(o,3);assert.equal(own(p,'Serra Angel'),5);p.bf=[];const t=B1('Tamiyo, Compleated Sage',p,{loy:6});gyN(p,'Hill Giant');useTr(t,p,'L-X',4);done();assert.equal(own(p,'Hill Giant'),1);assert.equal(now(t).loy,2)});
check('Copies of copies do not collect the kept ability',()=>{const a=B1('Volrath, the Shapestealer'),b=B1('Volrath, the Shapestealer',q),rules=i=>E.card(now(i)).fx.filter(f=>f.op==='bcp');for(let k=0;k<6;k++){const[i,o,s]=k%2?[now(b),now(a),q]:[now(a),now(b),p];E.queue(s,i,[{...rules(i)[0],tg:o.id}],{g:g.nid++});done();assert.equal(rules(i).length,1)}assert.equal(rules(a).length,1)});
check('Compleated: two fewer loyalty counters only if life was paid',()=>{for(const[pool,loy,life]of[[{U:1,G:1,C:2},3,38],[{U:2,G:1,C:2},5,40]]){p.life=40;p.bf=[];p.pool=pool;const i=put('Tamiyo, Compleated Sage',p,'hand'),a=E.canCast(p,i);assert(a);E.cast(p,i,{pay:a,x:0});done();assert.equal(now(i).loy,loy);assert.equal(p.life,life)}});
check('Zygon stops copying a token when it untaps or leaves',()=>{
  for(const leave of [false,true]){
    const z=B1('Zygon Infiltrator'),d=B1('Shivan Dragon',q,{tk:1,copyType:'Zombie',copyColor:'B'});
    use1(z,'t',{tg:d.id});
    assert.equal(N1(z),'Shivan Dragon');
    assert.match(Ty(z),/Zombie/);
    if(leave)kill(d);else{now(d).tap=0;E.sba()}
    assert.equal(N1(z),'Zygon Infiltrator');
    assert.doesNotMatch(Ty(z),/Zombie/);
    assert.equal(E.card(now(z)).col,'U');
  }
});
for(const first of ['aegis','dragon'])check('Overlapping copies: end '+first+' first',()=>{
  const z=B1('Zygon Infiltrator'),d=B1('Shivan Dragon',q);
  use1(z,'t',{tg:d.id});
  const h=B1('Blightsteel Colossus',r),a=ent('Assimilation Aegis');
  assert.equal(zone(h),'ex');
  use1(a,'at',{tg:z.id});
  assert.equal(N1(z),'Blightsteel Colossus');
  if(first==='dragon'){
    now(d).tap=0;E.sba();
    now(d).tap=1;E.sba();
    assert.equal(N1(z),'Blightsteel Colossus');
  }
  kill(a);
  if(first==='aegis'){
    assert.equal(N1(z),'Shivan Dragon');
    now(d).tap=0;E.sba();
  }
  assert.equal(N1(z),'Zygon Infiltrator');
});
console.log(`copies: ${tests} checks passed.`);
