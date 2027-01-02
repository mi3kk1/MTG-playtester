// Requests 473 to 477: playing cards from exile.
// A person: tests/server/learning-473.test.mjs. Run from src after the build.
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
check('Prosper: a Treasure for a land and for a spell from exile, none for one from hand',()=>{B1('Prosper, Tome-Bound');const [a]=lib(p,'Forest','Hill Giant','Hill Giant');end();assert(inEx(a)&&may(a));const n=tokN('Treasure');landEx(a);assert.equal(tokN('Treasure'),n+1);const [b]=lib(p,'Hill Giant','Forest');end();castEx(b);assert.equal(tokN('Treasure'),n+2);played('Hill Giant',{R:4});const h=put('Forest',p,'hand');p.land=0;E.playLand(p,h);done();assert.equal(tokN('Treasure'),n+2)});
check('Laelia: one counter for each effect',()=>{filler();const l=B1('Laelia, the Blade Reforged');attack([l]);done();assert.equal(ct(l,'p1'),1);g.cb=null;const [x,y]=gyN(p,'Forest','Forest');E.move(p.lib[0],'gy');done();assert.equal(ct(l,'p1'),1);g.an=(g.an||0)+1;const r=put('Forest',q,'lib');E.move(r,'ex');done();assert.equal(ct(l,'p1'),1)});
check('Faldorn, Ghost-Spider, Rocco: cards from exile',()=>{const s=B1('Faldorn, Dread Wolf Herald'),gs=B1('Gwen Stacy',p,{f:1}),[i,j]=lib(p,'Hill Giant','Forest','Forest');for(const x of [i,j]){E.move(x,'ex');const c=E.where(x.id).c;c.im=g.turns}castEx(i);landEx(j);assert.equal(tokN('Wolf'),2);assert.equal(ct(gs,'p1'),2);const h=put('Forest',p,'hand');p.land=0;E.playLand(p,h);done();assert.equal(tokN('Wolf'),2)});
check('Rocco: every owner plays their own card until your next end step; counter and Food for each',()=>{B1('Rocco, Street Chef');const L=g.players.map(s=>lib(s,'Hill Giant','Forest','Forest')[0]);end();assert(L.every(inEx));assert(may(L[0],p)&&may(L[1],q)&&!may(L[1],p)&&!may(L[0],q));g.active=1;g.mine=1;g.step='precombatMain';castEx(L[1],q);assert.equal(tokN('Food'),1);const [l2]=[put('Forest',q,'ex')];const c=E.where(l2.id).c;c.im=g.turns;landEx(l2,q);assert.equal(tokN('Food'),2)});
check('Visions of Phyrexia: a tapped Powerstone only if nothing was played from exile',()=>{B1('Visions of Phyrexia');filler();end();assert.equal(tokN('Powerstone'),1);assert(toks().find(t=>E.card(t).n==='Powerstone').tap);g.turns++;const x=put('Forest',p,'ex');E.where(x.id).c.im=g.turns;landEx(x);end();assert.equal(tokN('Powerstone'),1)});
check('Boros Strike-Captain: only in a turn with three attackers',()=>{const c=B1('Boros Strike-Captain'),L1=[c,B1('Hill Giant'),B1('Hill Giant')],[i]=lib(p,'Forest','Forest');attack(L1);done();assert(inEx(i)&&may(i));g.cb=null;g.turns++;assert(!may(i));for(const x of L1)now(x).tap=0;attack(L1.slice(0,2));done();assert(!may(i));g.cb=null;attack([L1[2]]);done();assert(may(i));assert.equal(p.ex.length,1)});
check('Goblin Researcher: after it attacked, even when it is gone, not for another one',()=>{const r=B1('Goblin Researcher');const k=put('Goblin Researcher',p,'hand');const [i]=lib(p,'Forest','Forest');full(p);E.cast(p,k,{pay:{}});done();assert(inEx(i)&&!may(i));attack([r]);done();assert(!may(i));g.cb=null;now(k).sick=0;attack([now(k)]);done();assert(may(i));g.cb=null;kill(k);assert(may(i));g.turns++;assert(!may(i))});
check('Neriv: names of tokens; a commander that attacked',()=>{const n=B1('Neriv, Crackling Vanguard',p,{cmd:1});E.token(p,35,2);E.token(p,45,1);filler();attack([n]);done();assert.equal(p.ex.length,2);assert(may(p.ex[0]));g.cb=null;g.turns++;assert(!may(p.ex[0]));const h=B1('Hill Giant');attack([h]);done();assert(!may(p.ex[0]))});
check('Robber of the Rich: the defender has more cards; a Rogue attacked; any mana',()=>{const r=B1('Robber of the Rich'),[i]=lib(q,'Divination','Forest');attack([r]);done();assert(!inEx(i));g.cb=null;now(r).tap=0;put('Forest',q,'hand');attack([r]);done();assert(inEx(i)&&may(i));p.pool={R:3};assert(E.canCast(p,E.where(i.id).c));g.turns++;assert(!may(i))});
check('Rahilda: a random nonland card, a Werewolf',()=>{for(const f of [0,1]){const r=B1('Rahilda, Wanted Cutthroat',p,f?{f:1}:{});lib(q,'Forest','Forest','Hill Giant','Forest');q.ex=[];hits(r);assert.equal(q.ex.length,1);assert.equal(q.ex[0].k,'Hill Giant');assert(may(q.ex[0]));E.move(now(r),'gy');g.turns++}});
check('Monk Class: after another spell',()=>{const m=B1('Monk Class',p,{lv:3}),[i]=lib(p,'Hill Giant','Forest');up();assert(inEx(i)&&!may(i));played('Ornithopter',{});assert(may(i));g.turns++;p.sp=0;p.csl=null;assert(!may(i))});
check('Possibility Technician: with a Kavu, also the next ones',()=>{const k=put('Possibility Technician',p,'hand'),[i,j]=lib(p,'Forest','Forest','Forest');full(p);E.cast(p,k,{pay:{}});done();assert(may(i)&&!inEx(j));B1('Kavu Climber');const t=put('Kavu Climber',p,'hand');full(p);E.cast(p,t,{pay:{}});done();assert(p.ex.length===2);for(const x of p.bf.filter(x=>/Kavu/.test(E.card(x).t)))E.move(x,'gy');assert(!may(i))});
check('Furious Rise, Superior Foes: until the next card',()=>{const f=B1('Furious Rise'),[i,j]=lib(p,'Forest','Forest','Forest');end();assert(!inEx(i));B1('Shivan Dragon');end();assert(may(i));g.turns+=3;assert(may(i));end();assert(may(j)&&!may(i)&&inEx(i));const s=B1('Superior Foes of Spider-Man');filler();p.ex=[];played('Hill Giant',{R:4});assert.equal(p.ex.length,1);played('Ornithopter',{});assert.equal(p.ex.length,1);assert(may(p.ex[0]))});
check('Brazen Cannonade: two life for a dying attacker; until combat ends next turn',()=>{const b=B1('Brazen Cannonade'),h=B1('Hill Giant'),[i]=lib(p,'Forest','Forest');step(0,'second','combatEnd');attack([h]);done();kill(h);assert.equal(life(1),38);assert.equal(life(3),38)});
check('March of Reckless Joy: two of them',()=>{const L=lib(p,'Ornithopter','Ornithopter','Ornithopter','Ornithopter','Forest');aimed('March of Reckless Joy',{x:4});assert.equal(p.ex.length,4);castEx(L[0]);assert(may(L[1]));castEx(L[1]);assert(!may(L[2])&&!may(L[3]))});
check('Chandra, Torch of Defiance: 2 damage without a card cast',()=>{const c=B1('Chandra, Torch of Defiance',p,{loy:4}),[i,j,l]=lib(p,'Hill Giant','Forest','Hill Giant','Forest');p.pool={};useTr(c,p,'L+1');assert.equal(zone(i),'bf');assert.equal(life(1),40);g.turns++;now(c).used=0;delete now(c).lu;useTr(now(c),p,'L+1');assert.equal(zone(j),'ex');assert(!may(j));assert.equal(life(1),38);assert.equal(life(2),38)});
check('Amped Raptor: energy; only cast from hand',()=>{const [i]=lib(p,'Grizzly Bears','Forest');const r=played('Amped Raptor',{R:2});assert.equal(zone(i),'bf');assert.equal(p.pm.energy,0);const [f,j]=lib(p,'Forest','Hill Giant','Forest');played('Amped Raptor',{R:2});assert(inEx(f)&&inEx(j));assert.equal(p.pm.energy,2);const [l]=lib(p,'Ornithopter','Forest');const x=put('Amped Raptor',p,'gy');aimed('Zombify',{},x);assert.equal(zone(x),'bf');assert(!inEx(l));assert.equal(p.pm.energy,4)});
check('Bismuth Mindrender: life instead of mana',()=>{const b=B1('Bismuth Mindrender'),[f,i]=lib(q,'Forest','Hill Giant','Forest');hits(b);assert(inEx(f));const o=p.bf.some(x=>x.id===i.id);assert(o);assert.equal(life(0),36);p.life=3;const [j]=lib(q,'Hill Giant','Forest');now(b).tap=0;g.turns++;hits(b);assert(inEx(j));assert.equal(life(0),3)});
check('Apex of Power: spells, ten mana only from hand',()=>{const L=lib(p,'Hill Giant','Forest','Forest','Forest','Forest','Forest','Hill Giant','Forest');aimed('Apex of Power');assert.equal(p.ex.length,7);assert(may(L[0])&&!may(L[1])&&may(L[6]))});
check('Boomer Scrapper: a token that leaves',()=>{const b=put('Boomer Scrapper',p,'hand');full(p);E.cast(p,b,{pay:{}});done();assert.equal(tokN('Junk'),1);assert.equal(life(0),39);const t=toks()[0];E.move(t,'hand');done();assert.equal(ct(b,'p1'),1);kill(B1('Hill Giant'));assert.equal(ct(b,'p1'),1)});
check('Brainstealer Dragon: each opponent; their owner loses life',()=>{B1('Brainstealer Dragon');const [i]=lib(q,'Hill Giant','Forest');lib(g.players[2],'Forest','Forest');lib(g.players[3],'Forest','Forest');end();assert(may(i));assert.equal(p.ex.length,0);castEx(i);assert.equal(life(1),36);played('Hill Giant',{R:4});assert.equal(life(0),40);assert.equal(life(1),36)});
check('Bre: only with life gained, up to that mana value, else into the hand',()=>{B1('Bre of Clan Stoutarm');const [i]=lib(p,'Hill Giant','Forest','Hill Giant');end();assert(!inEx(i));p.gained=3;end();assert.equal(zone(i),'hand');const [f,j]=lib(p,'Forest','Hill Giant','Forest');p.gained=4;end();assert.equal(zone(j),'bf');assert(inEx(f))});
check('Bruse Tarl: an Ox for a land, else a spell until next turn',()=>{const [f]=lib(p,'Forest','Hill Giant','Forest');const b=played('Bruse Tarl, Roving Rancher',{R:3,W:3});assert.equal(tokN('Ox'),1);assert(!may(f));const i=p.lib[0];attack([b]);done();g.cb=null;assert.equal(tokN('Ox'),1);assert(may(i));assert(toks().every(t=>L(t,'2')))});
check('Cait Sith: +X/+0 for the exiled card',()=>{const c=B1('Cait Sith, Fortune Teller');lib(p,'Hill Giant','Hill Giant','Hill Giant');const w=P(c);step(0,'attack','precombatMain');assert.equal(P(c),w+4);assert(may(p.ex[0]))});
check('Caves of Chaos Adventurer: free with a finished dungeon',()=>{const c=B1('Caves of Chaos Adventurer'),[i,j]=lib(p,'Hill Giant','Hill Giant','Forest');p.pool={};attack([c]);done();g.cb=null;assert(may(i));assert(!E.canCast(p,E.where(i.id).c));p.dgc=1;p.dgn=['x'];now(c).tap=0;attack([c]);done();assert(may(j))});
check('Chandra, Dressed to Kill: two +1 abilities and the ultimate',()=>{const c=B1('Chandra, Dressed to Kill',p,{loy:9}),[i,j]=lib(p,'Hill Giant','Grizzly Bears','Hill Giant','Forest','Hill Giant','Hill Giant','Forest');useTr(c,p,'L+1b');assert(may(i));g.turns++;now(c).used=0;useTr(now(c),p,'L-7');assert(!may(j));assert.equal(p.ex.length,6)});
check('Chandra, Flameshaper: one of three; 8 damage divided',()=>{const c=B1('Chandra, Flameshaper',p,{loy:6}),L1=lib(p,'Hill Giant','Forest','Forest','Forest');useTr(c,p,'L+2');assert.equal(p.ex.length,3);assert.equal(L1.slice(0,3).filter(x=>may(x)).length,1);g.turns++;now(c).used=0;const a=B1('Hill Giant',q),b=B1('Hill Giant',q);useTr(now(c),p,'L-4');assert.equal(zone(a)+zone(b),'gygy')});
check('Chaos Channeler: cards by the die',()=>{const c=B1('Chaos Channeler');filler();const seen=new Set();for(let n=0;n<40;n++){p.ex=[];now(c).tap=0;attack([c]);done();g.cb=null;filler();seen.add(p.ex.length)}assert.deepEqual([...seen].filter(x=>x<1||x>3),[]);assert(seen.has(1)&&seen.has(2))});
check('Commander Liara Portyr: cards and a discount for the players attacked',()=>{const L1=[B1('Commander Liara Portyr'),B1('Hill Giant')];const [i,j,k]=lib(p,'Hill Giant','Hill Giant','Forest');g.active=0;E.declare(p,[{id:L1[0].id,def:1},{id:L1[1].id,def:2}]);done();assert(may(i)&&may(j)&&!inEx(k));g.cb=null;g.step='postcombatMain';p.pool={R:2};assert(E.canCast(p,E.where(i.id).c));const h=put('Hill Giant',p,'hand');assert(!E.canCast(p,h))});
check('Daredevil: a Hero card',()=>{const d=B1('Daredevil, Man Without Fear'),w=P(d);lib(p,'Hill Giant','Forest');attack([d]);done();g.cb=null;assert(may(p.ex[0]));assert.equal(P(d),w);lib(p,'Daredevil, Man Without Fear','Forest');now(d).tap=0;attack([d]);done();assert.equal(P(d),w+2)});
check('Dead Man\'s Chest: cards equal to the power, of the owner',()=>{const h=B1('Hill Giant',q);W("Dead Man's Chest",h);const L1=lib(q,'Divination','Forest','Hill Giant','Forest');kill(h);assert.equal(q.ex.length,3);assert(may(L1[0])&&!may(L1[1]));g.turns+=5;assert(may(L1[2]));p.pool={G:3};assert(E.canCast(p,E.where(L1[0].id).c))});
check('Dogmeat: Junk for an equipped or enchanted attacker',()=>{B1('Dogmeat, Ever Loyal');const a=B1('Hill Giant'),b=B1('Hill Giant');W('Short Sword',a);attack([a,b]);done();assert.equal(tokN('Junk'),1)});
check('End-Blaze Epiphany: cards equal to its power, one of them',()=>{const h=B1('Hill Giant',q),L1=lib(p,'Forest','Hill Giant','Forest','Forest','Forest');aimed('End-Blaze Epiphany',{x:3},h);assert.equal(zone(h),'gy');assert.equal(p.ex.length,3);assert.equal(L1.filter(x=>may(x)).length,1);g.turns+=4;assert.equal(L1.filter(x=>may(x)).length,1)});
check('Etali: every player, free spells, poison on the other side',()=>{const L1=g.players.map(s=>lib(s,'Forest','Hill Giant','Forest')[1]);const e=played('Etali, Primal Conqueror',{R:7});assert(L1.every(i=>p.bf.some(x=>x.id===i.id)));now(e).f=1;hits(e);assert.equal(q.pm.poison,E.pow(now(e)))});
check('Exploratory Mission: mana from the fifth counter on',()=>{const e=B1('Exploratory Mission',p,{qc:3});const ld=()=>{lib(p,'Forest','Hill Giant','Forest');p.pool={};p.land=0;const h=put('Forest',p,'hand');E.playLand(p,h);done()};ld();assert.equal(ct(e,'qc'),4);assert.equal(p.pool.R||0,0);assert.equal(p.ex.length,2);assert.equal(p.ex.filter(x=>may(x)).length,1);ld();assert.equal(ct(e,'qc'),5)});
check('Fires of Mount Doom: Equipment and a card played this way',()=>{const h=B1('Grizzly Bears',q),e=W('Bonesplitter',h,q);aimed('Fires of Mount Doom');assert.equal(zone(e),'gy');const f=p.bf.find(x=>x.k==='Fires of Mount Doom'),[i,j]=lib(p,'Forest','Ornithopter','Forest');useTr(f,p,'a2R');landEx(i);assert.equal(life(0),38);assert.equal(life(3),38);useTr(now(f),p,'a2R');castEx(j);assert.equal(life(0),36);const x=put('Forest',p,'ex');x.im=g.turns;landEx(x);assert.equal(life(0),36)});
check('Hidetsugu: damage for a nonland card',()=>{const h=B1('Hidetsugu, Devouring Chaos');lib(p,'Hill Giant','Forest','Forest');const u=()=>{now(h).tap=0;useTr(now(h),p,'a2R');done()};const t=()=>g.players.reduce((n,s)=>n+s.life,0),t0=t();u();assert.equal(t(),t0-4);u();assert.equal(t(),t0-4)});
check('Jessica Jones: a stun counter and cards',()=>{const j=B1('Jessica Jones, Private Eye',p,{p1:1});filler();const n=P(j);useTr(j,p,'a|T');assert.equal(p.ex.length,n);assert.equal(ct(j,'stun'),1)});
check('Junkyard Scrapper and Kamachal: a random card that fits',()=>{B1('Junkyard Scrapper');lib(p,'Forest','Sol Ring','Hedron Archive','Hill Giant');played('Mind Stone',{R:2});assert.deepEqual(p.ex.map(x=>x.k),['Sol Ring']);const k=B1("Kamachal, Ship's Mascot");lib(q,'Forest','Hill Giant','Grizzly Bears','Divination');const n=P(k);hits(k);const mv={2:'Grizzly Bears',3:'Divination',4:'Hill Giant'};assert.equal(q.ex[0]?.k,mv[n]);assert(may(q.ex[0]));assert.equal(tokN('Treasure'),1)});
check('Kirk: total power eight',()=>{const a=B1('Kirk, Commanding Officer'),b=B1('Kirk, Enterprising Captain');filler();attack([a,b]);done();const s=P(a)+P(b);assert.equal(p.ex.length,s>=8?2:0);g.cb=null;p.ex=[];B1('Shivan Dragon');B1('Shivan Dragon');for(const x of [a,b])now(x).tap=0;attack([a,b]);done();assert.equal(p.ex.length,2)});
check('Krang & Shredder: free if a permanent left',()=>{const k=B1('Krang & Shredder'),L1=g.players.slice(1).map(s=>lib(s,'Forest','Hill Giant','Forest')[1]);attack([k]);done();g.cb=null;assert(L1.every(inEx));assert(!may(L1[0]));end();assert(L1.every(inEx));kill(B1('Forest'));end();assert.equal(L1.filter(i=>zone(i)==='bf').length,1)});
check('Loot: card types among the others',()=>{B1('Loot, the Key to Everything');filler();up();assert.equal(p.ex.length,0);B1('Ornithopter');B1('Hill Giant');B1('Forest');up();assert.equal(p.ex.length,2)});
check('Memorial Vault: one more than the mana value',()=>{const v=B1('Memorial Vault');B1('Mind Stone');filler();useTr(v,p,'a|T');assert.equal(p.ex.length,3)});
check('Pick Up the Pace: after attacking',()=>{const s=B1('Pick Up the Pace'),h=B1('Hill Giant',p,{ent:g.turns}),o=B1('Hill Giant',p,{ent:-5});lib(p,'Forest','Forest','Forest');attack([h,o]);done();g.cb=null;E.sba();assert.equal(p.ex.length,1);assert(may(p.ex[0]));g.turns++;E.sba();assert(!may(p.ex[0]))});
check('Rakdos, the Muscle: cards for the sacrificed creature',()=>{const r=B1('Rakdos, the Muscle');B1('Hill Giant');for(const s of g.players)filler(s);useTr(r,p,'a|');done();assert.equal(g.players.reduce((n,s)=>n+s.ex.length,0),4);assert(L(r,'I')&&now(r).tap)});
check('Showdown of the Skalds: a counter for each spell this turn',()=>{const h=B1('Hill Giant');spell('Ornithopter',p);done();assert.equal(h.p1||0,0);const w=B1('Showdown of the Skalds');E.queue(p,w,E.card(w).fx.filter(f=>f.op==='emb').slice(0,1),{});flush();assert.equal(p.em.length,1);spell('Ornithopter',p);done();assert.equal(p.bf.reduce((n,i)=>n+(i.p1||0),0),1);spell('Ornithopter',q);done();assert.equal(p.bf.reduce((n,i)=>n+(i.p1||0),0),1);assert.equal(p.em[0].eu,'t')});
check('Tavern Brawler: the commander digs',()=>{B1('Tavern Brawler');const c=B1('Hill Giant',p,{cmd:1});lib(p,'Shivan Dragon','Forest');g.step='cleanup';const w=P(c);start(p);done();assert.equal(p.ex.length,1);assert.equal(P(c),w+6)});
check('Tempest Trapper: the third spell, free',()=>{B1('Tempest Trapper');lib(p,'Hill Giant','Hill Giant','Hill Giant');for(let n=0;n<2;n++)played('Ornithopter',{});assert.equal(p.ex.length,0);played('Ornithopter',{});assert.equal(p.ex.length,1);p.pool={};assert(E.canCast(p,p.ex[0]));played('Ornithopter',{});assert.equal(p.ex.length,1)});
check('Tezzeret\'s Reckoning: one of three random cards',()=>{filler();aimed("Tezzeret's Reckoning");assert.equal(p.ex.length,3);assert(may(p.ex[0]));const k=p.ex.map(x=>x.id);landEx(p.ex[0]);assert(!k.some(id=>may({id})))});
check('The Ruinous Powers: its owner loses life for a spell, not for a land',()=>{B1('The Ruinous Powers');for(const s of g.players.slice(1))lib(s,'Hill Giant','Hill Giant');lib(p,'Forest','Forest');up();const s=g.players.find(s=>s.ex.length);assert(s&&s!==p);castEx(s.ex[0]);assert.equal(s.life,36)});
check('Vaan: cast it or a Treasure; counters for a spell you don\'t own',()=>{const v=B1('Vaan, Street Thief'),[f,i]=lib(q,'Forest','Hill Giant','Forest');p.pool={};hits(v);assert.equal(tokN('Treasure'),1);assert(!may(f));for(let n=0;n<4;n++)B1('Mountain');now(v).tap=0;hits(v);assert.equal(zone(i),'bf');assert.equal(tokN('Treasure'),1);assert.equal(ct(v,'p1'),1)});
check('Vance\'s Blasting Cannons and Voltaic Visionary transform',()=>{const v=B1("Vance's Blasting Cannons"),w=B1('Voltaic Visionary'),[i]=lib(p,'Forest','Forest');for(let n=0;n<3;n++)played('Ornithopter',{});assert.equal(E.card(now(v)).n,'Spitfire Bastion');g.step='precombatMain';g.active=0;useTr(w,p,'a|T');assert.equal(life(0),38);assert.equal(E.card(now(w)).n,'Voltaic Visionary');landEx(i);assert.equal(E.card(now(w)).n,'Volt-Charged Berserker')});
check('Vivien: one of three, face down; only a creature spell',()=>{const v=B1('Vivien, Champion of the Wilds',p,{loy:5});lib(p,'Hill Giant','Forest','Forest','Forest');useTr(v,p,'L-2');assert.equal(p.ex.length,1);assert(may(p.ex[0]));assert.equal(p.lib.length,3)});
check('Wand of Wonder: one, two or three spells',()=>{const w=B1('Wand of Wonder');const n0=[];for(let n=0;n<25;n++){for(const s of g.players.slice(1)){lib(s,'Forest','Divination','Forest');s.ex=[];s.gy=[]}filler();p.hand=[];now(w).tap=0;useTr(now(w),p,'a4');n0.push(g.players.slice(1).filter(s=>s.gy.length).length);assert(g.players.slice(1).every(s=>s.lib.length===2))}assert(n0.every(x=>x>=1&&x<=3));assert(new Set(n0).size>1)});
check('Witch-king: total power of the attacking Wraiths',()=>{const w=B1('Witch-king, Sky Scourge'),h=B1('Hill Giant');filler();attack([w,h]);done();assert.equal(p.ex.length,P(w))});
check('Howltooth Hollow and Shelldock Isle: the hidden card only under their condition',()=>{for(const [k,ok] of [['Howltooth Hollow',0],['Howltooth Hollow',1],['Shelldock Isle',0],['Shelldock Isle',1]]){p.ex=[];p.bf=[];g.players.forEach(s=>{s.hand=[]});q.lib=q.lib.slice(0,20);while(q.lib.length<20)put('Forest',q,'lib');if(!ok){if(k[0]==='H')put('Forest',q,'hand');else put('Forest',q,'lib')}const w=B1(k),c=put('Hill Giant',p,'ex',{xl:w.id,xlo:w.objectId,av:w.id,hx:1});use(w,p,'hw');assert.equal(own(p,'Hill Giant'),ok,k+ok);assert.equal(zone(c)==='ex',!ok)}});
check('Parapet Thrasher: each mode once a turn',()=>{const d=B1('Parapet Thrasher'),s=B1('Sol Ring',q);filler();hits(d);const a=zone(s)==='gy',b=life(2)===36,c=p.ex.length===1;assert.equal(a+b+c,1);assert.equal(life(1)<40,true);hits(d);hits(d);assert(zone(s)==='gy'&&life(2)===36&&life(3)===36&&p.ex.length===1);hits(d);assert(life(2)===36&&p.ex.length===1)});
check('Rose: Junk for each opponent attacked, at the end of combat',()=>{const r=B1('Rose, Cutthroat Raider'),h=B1('Hill Giant');g.active=0;E.declare(p,[{id:r.id,def:1},{id:h.id,def:2}]);done();assert.equal(tokN('Junk'),0);g.step='declareBlockers';g.cb.blk=1;g.tasks=[{t:'dmg',p:0}];for(let n=0;n<8&&g.cb;n++){E.advance(1);flush()}done();assert.equal(tokN('Junk'),2);const j=toks()[0];p.pool={};E.sacr(j);done();assert(p.pool.R===1||p.pool.R==null)});
check('Synth Eradicator, Black Widow, Reno and Rude: this or that',()=>{const s=B1('Synth Eradicator'),w=B1('Black Widow, Super Spy'),r=B1('Reno and Rude');filler();attack([s]);done();g.cb=null;const e=p.pm?.energy||0;assert((e===2)!==may(p.ex[0]));lib(q,'Forest','Hill Giant','Forest');hits(w);const i=q.ex.find(x=>x.k==='Hill Giant');assert((ct(w,'p1')===1)!==may(i));q.ex=[];lib(q,'Divination','Forest');hits(r);assert.equal(q.ex.length,1);assert(p.bf.some(x=>x.k==='Reno and Rude'))});
