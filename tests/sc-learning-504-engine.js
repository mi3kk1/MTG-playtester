// Requests 504 to 508: countering abilities, and what a spell or ability targets.
// A person: tests/server/learning-504.test.mjs. Run from src after the build.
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
// puts an ability of i on the stack; an opponent's card without mana and hand, so nobody answers
const abl=(i,tr,x={})=>{const s=E.card(now(i)),n=g.stack.length;E.queue(g.players[now(i).c],now(i),s.fx.filter(f=>f.tr===tr),{g:g.nid++,...(/^[aL]/.test(tr)&&{activated:true}),...x});assert.equal(g.stack.length,n+1,'on the stack');return g.stack.at(-1)};
const ready=()=>E.prepareStack();
const clean5=()=>{for(const x of g.players){x.bf=[];x.hand=[];x.pool={}}g.stack=[];g.prompts=[];filler()};
const counterW=(k,s,o={})=>{const i=put(k,p,'hand');full(p);const a=E.canCast(p,i,undefined,{x:o.x});if(!a)return false;E.cast(p,i,{pay:a,x:a.x||0,ctr:s.id,fx:E.aim(p,E.card(i).fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!f.m),{})});done();return i};
const ok=(k,s)=>{const i=put(k,p,'hand');const r=!!s&&E.card(i).fx.some(f=>f.op==='C'&&E.ctrOk(f,s,p,i.id));p.hand.pop();return r};
const spellOf=(k,fx=[])=>{const c={k,id:g.nid++,objectId:g.nid++,o:1,c:1},s={id:g.nid++,p:1,c,fx,x:0,from:'hand'};s.g=s.id;g.stack.push(s);return s};
check('Stifle counters an activated ability; the cost stays paid, no graveyard change',()=>{clean5();const[i]=[put('Prodigal Sorcerer',q)],n=p.life;abl(i,'a|T',{}).fx=[{...g.stack.at(-1).fx[0],tg:undefined,tf:0}];const s=g.stack.at(-1);assert(counterW('Stifle',s));assert.equal(p.life,n);assert(now(i));assert.equal(q.gy.some(x=>x.id===i.id),false);assert.equal(g.stack.length,0)});
check('Without the counterspell the same ability deals its damage',()=>{clean5();const i=put('Prodigal Sorcerer',q),n=p.life;abl(i,'a|T').fx=[{...g.stack.at(-1).fx[0],tg:undefined,tf:0}];done();assert.equal(p.life,n-1)});
check('Which kind of ability each card counters',()=>{clean5();const a=abl(put('Prodigal Sorcerer',q),'a|T'),t=abl(put('Mulldrifter',q),'e'),s=spellOf('Hill Giant'),b=spellOf('Divination'),l=spellOf('Isamaru, Hound of Konda');
  const want={Stifle:'11000',Repudiate:'11000',Squelch:'10000',Bind:'10000',Disallow:'11111','Tale\'s End':'11001','Spider-Sense':'01010','Louisoix\'s Sacrifice':'11010','Interdict':'10000',Rust:'00000',Defabricate:'11000',Voidslime:'11111',Counterspell:'00111',Negate:'00010','Sublime Epiphany':'11111'};
  for(const k in want)assert.equal([a,t,s,b,l].map(x=>ok(k,x)?1:0).join(''),want[k],k)});
check('The source of the ability: Rust, Interdict, Green Slime, Nimble Obstructionist',()=>{clean5();const a=abl(put('Mind Stone',q),'a1|Ts'),c=abl(put('Prodigal Sorcerer',q),'a|T');assert(ok('Rust',a));assert(!ok('Rust',c));assert(ok('Interdict',a));assert(ok('Interdict',c));assert(ok('Green Slime',a));assert(!ok('Green Slime',c));const m=abl(put('Mind Stone',p),'a1|Ts');assert(!ok('Nimble Obstructionist',m));assert(ok('Nimble Obstructionist',a));assert(ok('Green Slime',m))});
check('Loyalty abilities only for Verdant Command',()=>{clean5();const w=put('Liliana Vess',q,'bf',{loy:5}),tr=E.card(w).fx.find(f=>f.tr[0]==='L').tr,s=abl(w,tr),a=abl(put('Prodigal Sorcerer',q),'a|T');assert(ok('Verdant Command',s));assert(!ok('Verdant Command',a));assert(ok('Stifle',s));assert(!ok('Interdict',s))});
check('What it targets: you, a player, your permanents',()=>{clean5();const mine=B1('Grizzly Bears'),his=put('Hill Giant',q),land=B1('Forest'),f={tr:'S',op:'K',a:['c','d','1']};
  const A=spellOf('Terminate',[{...f,tg:mine.id}]),B=spellOf('Terminate',[{...f,tg:his.id}]),C=spellOf('Lightning Bolt',[{...f,tf:0}]),D=spellOf('Lightning Bolt',[{...f,tf:2}]),F=spellOf('Stone Rain',[{...f,tg:land.id}]),N=spellOf('Divination'),G2=spellOf('Terminate',[{...f,tgs:[his.id,mine.id],tg:his.id}]);
  const want={'Turn Aside':'1000101','Intervene':'1100001',Outwit:'0011000','Hindering Light':'1010101','Cerulean Drake':'0010000','Hydromorph Gull':'1000001','Teferi\'s Response':'0000100','Fugitive Droid':'1000001','Siren Stormtamer':'1010001','Vigilant Martyr':'0000000','Avoid Fate':'1000001'};
  for(const k in want)assert.equal([A,B,C,D,F,N,G2].map(x=>ok(k,x)?1:0).join(''),want[k],k);
  const au=spellOf('Pacifism',[{tr:'S',op:'at',a:[],tg:mine.id}]);assert(ok('Avoid Fate',au));const m=B1('Mistfolk');assert(!E.ctrOk(E.card(m).fx.find(f=>f.op==='C'),A,p,m.id));assert(E.ctrOk(E.card(m).fx.find(f=>f.op==='C'),spellOf('Terminate',[{...f,tg:m.id}]),p,m.id))});
check('A spell whose target left is no longer a target of Turn Aside',()=>{clean5();const mine=B1('Grizzly Bears'),A=spellOf('Terminate',[{tr:'S',op:'K',a:['c','d','1'],tg:mine.id}]);assert(ok('Turn Aside',A));E.move(mine,'hand');assert(!ok('Turn Aside',A))});
check('Interdict and Trickbind: no more activated abilities this turn',()=>{for(const k of ['Interdict','Trickbind']){clean5();const i=put('Prodigal Sorcerer',q,'bf',{sick:0}),o=put('Prodigal Sorcerer',q,'bf',{sick:0}),f=E.card(i).fx.find(f=>f.tr==='a|T');assert(counterW(k,abl(i,'a|T')));assert(!E.abil(q,now(i),f),k);assert(E.abil(q,now(o),f));g.turns++;assert(E.abil(q,now(i),f));g.turns--}
  clean5();const w=put('Liliana Vess',q,'bf',{loy:5}),f=E.card(w).fx.find(f=>f.tr[0]==='L');g.active=1;g.step='precombatMain';assert(E.abil(q,now(w),f));const s=abl(w,f.tr);assert(counterW('Trickbind',s));assert(!E.abil(q,now(w),f));g.active=0});
check('Green Slime, Ouphe Vandals and Teferi\'s Response destroy the source',()=>{clean5();const m=put('Mind Stone',q);abl(m,'a1|Ts');enter0('Green Slime');assert(!now(m));assert(q.gy.some(x=>x.id===m.id));
  clean5();const l=B1('Forest'),d=put('Strip Mine',q);const s=abl(d,E.card(d).fx.find(f=>f.op==='K').tr);s.fx=[{...s.fx[0],tg:l.id}];assert(counterW('Teferi\'s Response',s));assert(now(l));assert(!now(d));assert.equal(p.hand.length,2);
  clean5();const r=B1('Forest');const t=spellOf('Stone Rain',[{tr:'S',op:'K',a:['l','d','1'],tg:r.id}]);assert(counterW('Teferi\'s Response',t));assert(now(r));assert(q.gy.some(x=>x.id===t.c.id))});
function enter0(k){const i=put(k,p,'hand');full(p);const a=E.canCast(p,i);assert(a,k);E.cast(p,i,{pay:a,x:0});done();return i}
check('Green Slime leaves a source alone that came back as another object',()=>{clean5();const m=put('Mind Stone',q);abl(m,'a1|Ts');now(m).objectId=g.nid++;enter0('Green Slime');assert(now(m));assert.equal(g.stack.length,0)});
check('Tishana\'s Tidebinder takes the abilities while it stays',()=>{clean5();const i=put('Serra Angel',q);const s=abl(put('Mulldrifter',q),'e');const m=q.bf.find(x=>x.k==='Mulldrifter');assert(L(m,'F'));const t=enter0('Tishana\'s Tidebinder');assert.equal(q.hand.length,0);assert(!L(now(m),'F'));assert.equal(E.card(now(m)).fx.length,0);assert(L(i,'F'));E.cleanup();assert(!L(now(m),'F'),'not only this turn');E.move(now(t),'gy');E.sba();assert(L(now(m),'F'));assert(s)});
check('Tidebinder: an enchantment keeps its abilities; its own ability is not taken',()=>{clean5();const e=put('Phyrexian Arena',q);abl(e,'u');const t=enter0('Tishana\'s Tidebinder');assert(E.card(now(e)).fx.length>0);assert.equal(g.stack.length,0);clean5();const m=B1('Mulldrifter');abl(m,'e');enter0('Tishana\'s Tidebinder');assert.equal(p.hand.length,2,'my own draw stays')});
check('Ertai Resurrected and T\'Pol choose the better mode',()=>{clean5();abl(put('Mulldrifter',q),'e');enter0('Ertai Resurrected');assert(q.hand.length<=1||!q.bf.length);assert(q.hand.length>0);clean5();const b=put('Serra Angel',q);enter0('Ertai Resurrected');assert(!now(b));assert.equal(q.hand.length,1);clean5();const c=put('Serra Angel',q);enter0('Subcommander T\'Pol');assert(now(c).tap);assert.equal(now(c).ct.stun,1)});
check('Kira and the Glasskites: only the first time each turn, own spells too',()=>{for(const own of [0,1]){clean5();put('Kira, Great Glass-Spinner',q);const b=put('Hill Giant',q),c=put('Craw Wurm',q),who=own?q:p;
  const hit=t=>{const i=put('Terminate',who,'hand');full(who);const a=E.canCast(who,i);E.cast(who,i,{pay:a,x:0,fx:[{...E.card(i).fx.find(f=>f.op==='K'),tg:t.id}]});ready();done()};hit(b);assert(now(b),'countered');hit(c);assert(now(c),'another creature has its own first time');hit(b);assert(!now(b),'second time')}
  clean5();const k=put('Shimmering Glasskite',q),s=B1('Prodigal Sorcerer');const f=E.card(s).fx.find(f=>f.tr==='a|T');const zap=()=>{g.fix={id:s.id,tg:k.id,tf:null};E.queue(p,now(s),[f],{g:g.nid++,activated:true});g.fix=null;ready();done()};zap();assert.equal(now(k).dmg||0,0);zap();assert.equal(now(k).dmg,1)});
check('An uncounterable spell goes through; the trigger counters without its source, too',()=>{for(const [n,gone,alive] of [['Abrupt Decay',0,false],['Terminate',1,true]]){clean5();const k=put('Kira, Great Glass-Spinner',q),b=put('Grizzly Bears',q),i=put(n,p,'hand');full(p);const a=E.canCast(p,i);E.cast(p,i,{pay:a,x:0,fx:[{...E.card(i).fx.find(f=>f.op==='K'),tg:b.id}]});ready();if(gone)E.move(now(k),'gy');done();assert.equal(!!now(b),alive,n)}});
check('Diffusion Sliver: {2} for each Sliver of yours',()=>{clean5();put('Diffusion Sliver',q);const s=put('Muscle Sliver',q),o=put('Hill Giant',q);p.pool={};assert(!E.wardPay||true);const cost=t=>{const i=put('Terminate',p,'hand');p.pool={B:1,R:1};const a=E.canCast(p,i);E.cast(p,i,{pay:a,x:0,fx:[{...E.card(i).fx.find(f=>f.op==='K'),tg:t.id}]});done()};cost(s);assert(now(s));cost(o);assert(!now(o))});
check('Not of This World is free against something aimed at a big creature',()=>{clean5();const b=B1('Craw Wurm'),d=B1('Darksteel Colossus'),f={tr:'S',op:'K',a:['c','d','1']},i=put('Not of This World',p,'hand');p.pool={};assert(!E.canCast(p,i));const s=spellOf('Terminate',[{...f,tg:b.id}]);assert(!E.canCast(p,i));g.stack=[];spellOf('Terminate',[{...f,tg:d.id}]);assert(E.canCast(p,i));p.pool={};assert(s)});
check('Mirrorshell Crab, Deny the Witch, Overcharged Amalgam',()=>{clean5();B1('Hill Giant');B1('Hill Giant');const n=q.life;assert(counterW('Deny the Witch',abl(put('Mulldrifter',q),'e')));assert.equal(q.life,n-2);assert.equal(q.hand.length,0);
  clean5();B1('Ornithopter');abl(put('Mulldrifter',q),'e');enter0('Overcharged Amalgam');assert.equal(q.hand.length+p.bf.filter(x=>x.k==='Ornithopter').length,0)});
check('"Unless its controller pays" for an ability',()=>{clean5();const i=put('Mirrorshell Crab',p,'hand'),f=E.card(i).fx.find(f=>f.op==='C');const s=abl(put('Mulldrifter',q),'e');q.pool={C:3};E.queue(p,i,[f],{g:g.nid++});done();assert.equal(q.hand.length,2,'paid');clean5();const j=put('Mirrorshell Crab',p,'hand');abl(put('Mulldrifter',q),'e');E.queue(p,j,[f],{g:g.nid++});done();assert.equal(q.hand.length,0);assert(s)});
check('Gogo, The Peregrine Dynamo and Shark Pup copy abilities',()=>{clean5();const d=B1('The Peregrine Dynamo'),f=E.card(d).fx.find(f=>f.op==='cab');const m=B1('Mulldrifter');abl(m,'e');E.queue(p,d,[f],{g:g.nid++,activated:true});done();assert.equal(p.hand.length,2,'not legendary');
  clean5();const e=B1('The Peregrine Dynamo'),l=B1('Niv-Mizzet, Parun');abl(l,E.card(l).fx.find(f=>f.op==='D').tr);E.queue(p,e,[f],{g:g.nid++,activated:true});done();assert.equal(p.hand.length,2);
  clean5();const h=B1('Gogo, Master of Mimicry'),G0=E.card(h).fx.find(f=>f.op==='cab');abl(B1('Mulldrifter'),'e');E.queue(p,h,[G0],{g:g.nid++,x:2,activated:true});done();assert.equal(p.hand.length,6);p.pool={U:1};assert(!E.abil(p,now(h),G0),'X is not 0')});
check('Every "counter target spell that targets …" can be cast and counters',()=>{const f={tr:'S',op:'K',a:['c','d','1']};for(const k of ['Turn Aside','Rebuff the Wicked','Intervene','Confound','Hindering Light','Keep Safe','Avoid Fate','Not of This World']){clean5();const b=B1('Darksteel Colossus'),s=spellOf('Terminate',[{...f,tg:b.id}]);assert(counterW(k,s),k);assert(q.gy.some(x=>x.id===s.c.id),k);assert.equal(p.hand.length,/Confound|Hindering|Keep/.test(k)?1:0,k);
  clean5();const h=put('Hill Giant',q),o=spellOf('Terminate',[{...f,tg:h.id}]),i=put(k,p,'hand');full(p);if(!/Intervene|Confound/.test(k))assert.equal(E.cast(p,i,{pay:{pl:{},x:0},ctr:o.id}),null,k+' must not hit')}
  clean5();const o=spellOf('Lightning Bolt',[{tr:'S',op:'L',a:['3'],tf:0}]);assert(counterW('Outwit',o));assert(q.gy.some(x=>x.id===o.c.id))});
check('Smart computers counter a removal trigger and keep the card for a small one',()=>{E.RND=()=>.5;for(const [src,hit] of [['Ravenous Chupacabra',1],['Elvish Visionary',0]]){clean5();g.opts.lvl=2;p.sm=1;const a=B1('Serra Angel'),i=put('Stifle',p,'hand');N(p,'Island',3);const s=abl(put(src,q),'e');if(hit)s.fx=[{...s.fx[0],tg:a.id}];assert.equal(!!E.aiCounter(s,p),!!hit,src);done();assert.equal(!!now(a),true,src);assert.equal(p.hand.some(x=>x.id===i.id),!hit)}g.opts.lvl=0;p.sm=0;E.RND=Math.random});
console.log(`countering abilities: ${tests} checks passed.`);
