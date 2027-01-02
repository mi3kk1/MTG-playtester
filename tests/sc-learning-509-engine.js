// Requests 509 to 513: filter lands, lost abilities until your next turn, cards exiled by a sweep.
// A person: tests/server/learning-509.test.mjs. Run from src after the build.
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
const clean=()=>{for(const x of g.players){x.bf=[];x.hand=[];x.gy=[];x.ex=[];x.pool={};x.tr=[]}g.stack=[];g.prompts=[];g.cb=null;filler()};
// which cost can be paid with these lands (and nothing else)
const pays9=(cost,...L)=>{clean();L.forEach(k=>put(k,p));const pl=E.planPay(p,E.parseCost(cost));return pl&&pl.tap.length};
check('Filter lands: one {G/U} in, two mana in any combination out',()=>{
  assert.equal(pays9('GG','Flooded Grove','Forest'),2);assert.equal(pays9('UU','Flooded Grove','Forest'),2);assert.equal(pays9('GU','Flooded Grove','Island'),2);
  assert(!pays9('GG','Flooded Grove','Plains'),'the fee needs green or blue');assert(!pays9('G','Flooded Grove'),'alone it only makes {C}');assert.equal(pays9('1','Flooded Grove'),1);assert(!pays9('GUU','Flooded Grove','Forest'),'two lands, two mana');assert(!pays9('WW','Flooded Grove','Forest'));
});
check('Filter lands: the fee takes the right color',()=>{
  assert.equal(pays9('GGU','Flooded Grove','Forest','Island'),3);assert.equal(pays9('GUU','Flooded Grove','Forest','Island'),3);assert.equal(pays9('GGGU','Flooded Grove','Forest','Forest','Forest'),4);assert.equal(pays9('UUUG','Flooded Grove','Forest','Island','Island'),4);assert.equal(pays9('1GG','Flooded Grove','Plains','Island'),3);
});
check('Filter lands: one pays for the other, in either order',()=>{
  assert.equal(pays9('UBB','Flooded Grove','Sunken Ruins','Forest'),3);assert.equal(pays9('UBB','Sunken Ruins','Flooded Grove','Forest'),3);assert(!pays9('BBB','Flooded Grove','Sunken Ruins','Forest'));assert.equal(pays9('2','Flooded Grove','Sunken Ruins'),2);
});
check('Filter lands: paying a real spell taps both lands once and leaves nothing',()=>{clean();const a=put('Flooded Grove',p),b=put('Forest',p),i=put('Kalonian Tusker',p,'hand');const c=E.canCast(p,i);assert(c);E.cast(p,i,{pay:c});done();assert(now(i));assert(now(a).tap&&now(b).tap);assert.equal(Object.values(p.pool).reduce((x,y)=>x+y,0),0)});
check('{2} or {5} for other colors: Celestial Prism, Henge of Ramos, Crystal Quarry, Cascading Cataracts',()=>{
  const W5=Array(5).fill('Wastes'),W2=W5.slice(0,2);assert.equal(pays9('R','Celestial Prism',...W2),3);assert(!pays9('R','Celestial Prism','Wastes'));assert(!pays9('1','Celestial Prism'),'nothing without the fee');assert.equal(pays9('R','Henge of Ramos',...W2),3);assert.equal(pays9('3','Henge of Ramos',...W2),3);assert(!pays9('4','Henge of Ramos',...W2));
  assert.equal(pays9('WUBRG','Crystal Quarry',...W5),6);assert(!pays9('WWWWW','Crystal Quarry',...W5));assert.equal(pays9('WWWWW','Cascading Cataracts',...W5),6);assert(!pays9('WUBRG','Crystal Quarry',...W5.slice(1)));assert.equal(pays9('6','Crystal Quarry',...W5),6)});
check('All ten filter lands',()=>{const T={'Mystic Gate':'WU','Sunken Ruins':'UB','Graven Cairns':'BR','Fire-Lit Thicket':'RG','Wooded Bastion':'GW','Fetid Heath':'WB','Cascade Bluffs':'UR','Twilight Mire':'BG','Rugged Prairie':'RW','Flooded Grove':'GU'},B={W:'Plains',U:'Island',B:'Swamp',R:'Mountain',G:'Forest'};
  for(const k in T){const[a,b]=T[k];for(const x of[a,b])for(const y of[a+a,a+b,b+b])assert.equal(pays9(y,k,B[x]),2,k+y);const no=Object.keys(B).find(c=>!T[k].includes(c));assert(!pays9(a+a,k,B[no]),k)}});
const atk=(k,x)=>{const i=put(k,p);i.sick=0;return i};
check('Azure Beastbinder: no abilities and 2/2 until the next turn of its controller, and it ends',()=>{clean();const a=atk('Azure Beastbinder'),t=put('Serra Angel',q);assert(L(t,'F'));g.active=0;g.step='precombatMain';attack([a],1);done();
  assert(!L(t,'F')&&!L(t,'V'));assert.equal(P(t),2);assert.equal(T(t),2);g.cb=null;E.cleanup();assert.equal(P(t),2,'the turn is over');assert(!L(t,'F'));
  up(1);assert.equal(P(t),2,'in the turn of its controller, too');assert(!L(t,'F'));g.turns++;up(0);assert.equal(P(t),4);assert(L(t,'F')&&L(t,'V'));assert(!now(t).lok&&!now(t).ynt)});
check('Azure Beastbinder: an artifact loses its mana ability and gets no size; what comes later stays',()=>{clean();const a=atk('Azure Beastbinder'),t=put('Gilded Lotus',q);attack([a],1);done();assert(!E.card(now(t)).mana);assert(!now(t).ynt.some(e=>e.bp!=null));g.cb=null;up(0);assert(E.card(now(t)).mana);
  q.bf=[];const b=put('Serra Angel',q);now(a).tap=0;attack([now(a)],1);done();const W1=put('Flight',q,'bf',{at:b.id});E.sba();assert.equal(P(b),2);g.cb=null});
check('Azure Beastbinder: +1/+1 counters count on top of 2/2, its own permanents are never taken',()=>{clean();const a=atk('Azure Beastbinder'),m=put('Serra Angel',p),t=put('Serra Angel',q,'bf',{p1:2});attack([a],1);done();assert.equal(P(t),4);assert(L(m,'F'))});
check('Inkfathom Witch: every unblocked creature is 4/1, blocked and resting ones are not',()=>{clean();const w=put('Inkfathom Witch',p),a=atk('Grizzly Bears'),b=atk('Runeclaw Bear'),x=put('Hill Giant',q);g.active=0;attack([a,b],1);g.cb.bl[b.id]=[x.id];g.cb.blk=1;g.step='declareBlockers';E.queue(p,now(w),E.card(w).fx.filter(f=>f.op==='bpt'),{g:g.nid++,activated:true});done();
  assert.equal(P(a),4);assert.equal(T(a),1);assert.equal(P(b),2);assert.equal(P(w),1);assert.equal(P(x),3);E.cleanup();assert.equal(P(a),2);g.cb=null});
check('Flatline: only creatures of the opponents',()=>{clean();const a=put('Serra Angel',p),b=put('Serra Angel',q),c=put('Hill Giant',g.players[2]);aimed('Flatline');done();assert.equal(P(a),4);assert.equal(P(b),0);assert.equal(T(c),1);assert(L(b,'F'));E.cleanup();assert.equal(P(b),4)});
const costs=(i,o)=>{const{cost,extra}=E.costOf(p,i,o);return Math.max(0,cost.g+extra)+cost.pips.length};
check('Doc Aurlock: your graveyard and exile {2} less, the hand not, another graveyard not',()=>{clean();put('Doc Aurlock, Grizzled Genius',p);const k='Hill Giant';assert.equal(costs(put(k,p,'hand')),4);assert.equal(costs(put(k,p,'gy')),2);assert.equal(costs(put(k,p,'ex')),2);assert.equal(costs(put(k,q,'gy')),4);assert.equal(costs(put(k,q,'ex')),2);assert.equal(costs(put('Lightning Bolt',p,'ex')),1,'only generic mana')});
check('Doc Aurlock: plotting costs {2} less, cycling does not',()=>{clean();put('Doc Aurlock, Grizzled Genius',p);const h=put('Djinn of Fool\'s Fall',p,'hand'),c=put('Hieroglyphic Illumination',p,'hand');const C=i=>{const f=E.card(i).fx.find(f=>f.tr[0]==='y');return E.abilityCost(p,i,f,E.parseCost(f.tr.slice(1).split('|')[0])).cmc};const n=C(h),m=C(c);p.bf=[];assert.equal(C(h),n+2);assert.equal(C(c),m)});
check('Dream-Thief\'s Bandana and Klaw: the card lies face down and its finder may play it with any mana',()=>{for(const k of['bandana','Klaw, Master of Sound']){clean();const a=atk(k==='bandana'?'Hill Giant':k);if(k==='bandana')W('Dream-Thief\'s Bandana',a);const[t]=lib(q,'Serra Angel','Forest');hits(a);assert(inEx(t),k);const e=E.where(t.id).c;assert.equal(e.fdx,0);assert(may(t));assert(!may(t,q));p.pool={R:9};assert(E.canCast(p,e));castEx(t);assert.equal(E.where(t.id).p.i,0)}});
check('Klaw: a card played from exile makes it indestructible, one from the hand does not',()=>{clean();const a=atk('Klaw, Master of Sound');played('Hill Giant',{R:9});assert(!L(a,'I'));const[t]=lib(q,'Hill Giant');hits(a);castEx(t);assert(L(a,'I'));E.cleanup();assert(!L(a,'I'))});
check('Pia Nalaar: a land and a spell from exile, nothing from the hand',()=>{clean();put('Pia Nalaar, Consul of Revival',p);const ex=k=>put(k,p,'ex',{xp:{p:0,t:null}});castEx(ex('Hill Giant'));assert.equal(tokN('Thopter'),1);landEx(ex('Forest'));assert.equal(tokN('Thopter'),2);const tk=toks().find(t=>E.card(t).n==='Thopter');assert(L(tk,'F')&&L(tk,'H'));played('Hill Giant',{R:9});assert.equal(tokN('Thopter'),2)});
check('Siphon Insight: one of two exiled face down, the other on the bottom, flashback works',()=>{clean();const[a,b]=lib(q,'Hill Giant','Serra Angel','Forest');for(const x of g.players.slice(2))x.lib=[];aimed('Siphon Insight',{},q);done();const e=[a,b].filter(inEx);assert.equal(e.length,1);assert(may(e[0]));const r=[a,b].find(x=>!inEx(x));assert.equal(q.lib.at(-1).id,r.id);assert(E.card(p.gy.find(x=>E.card(x).n==='Siphon Insight')).fx.some(f=>f.op==='f'))});
check('Heartless Conscription: you may play every exiled creature card, tokens are gone, the spell is exiled',()=>{clean();const a=put('Serra Angel',q),b=put('Hill Giant',p),l=put('Forest',q);E.token(q,20,1);aimed('Heartless Conscription');done();assert(inEx(a)&&inEx(b));assert(now(l));assert.equal(toks().filter(t=>E.card(t).cr).length,0);assert(may(a)&&may(b));assert(!may(a,q));assert(p.ex.some(x=>E.card(x).n==='Heartless Conscription'));assert(!may(p.ex.find(x=>E.card(x).n==='Heartless Conscription')));
  g.turns+=5;assert(may(a),'as long as it stays there');p.pool={R:9};assert(E.canCast(p,E.where(a.id).c));castEx(a);assert.equal(E.where(a.id).p.i,0);assert.equal(now(a).o,1)});
check('Heartless Conscription: what was in exile before stays out of reach',()=>{clean();const o=put('Serra Angel',q,'ex');put('Hill Giant',q);aimed('Heartless Conscription');done();assert(!may(o))});
check('Gonti, Night Minister: a Treasure for whoever casts a spell of another player',()=>{clean();put('Gonti, Night Minister',p);const n=s=>s.bf.filter(t=>E.card(t).n==='Treasure').length;
  const cast=(s,o)=>{const i=put('Hill Giant',o,'ex',{xp:{p:s.i,t:null}});castEx(i,s)};cast(p,p);assert.equal(n(p),0);cast(p,q);assert.equal(n(p),1);cast(q,p);assert.equal(n(q),1);assert.equal(n(p),1);cast(q,g.players[2]);assert.equal(n(q),2);cast(q,q);assert.equal(n(q),2)});
check('Gonti, Night Minister: the controller of the creature gets the card',()=>{clean();put('Gonti, Night Minister',p);const a=atk('Hill Giant'),[t]=lib(q,'Serra Angel');hits(a);assert(inEx(t)&&may(t));const b=put('Hill Giant',q),[u]=lib(g.players[2],'Serra Angel');b.sick=0;g.active=1;attack([b],2);g.cb.blk=1;E.combatDmg([1,2]);done();g.cb=null;assert(inEx(u));assert(may(u,q)&&!may(u));assert.equal(E.where(u.id).c.fdx,1);
  const[w]=lib(p,'Serra Angel');b.tap=0;attack([b],0);g.cb.blk=1;E.combatDmg([1,2]);done();g.cb=null;assert(!inEx(w),'damage to you is not meant');g.active=0});
check('Thieving Skydiver: the kicked X limits the artifact, an Equipment is attached at once',()=>{clean();const s=put('Short Sword',q),l=put('Gilded Lotus',q);p.pool={U:3};const i=put('Thieving Skydiver',p,'hand');const a=E.canCast(p,i,undefined,{kick:1});assert(a&&a.kick===1&&a.x===1);E.cast(p,i,{pay:a,x:a.x,kick:1});done();assert.equal(now(s).c,0);assert.equal(now(s).at,i.id);assert.equal(now(l).c,1)});
check('Thieving Skydiver: not kicked nothing happens, an artifact without Equipment is only taken',()=>{clean();const s=put('Sol Ring',q);p.pool={U:2};const i=put('Thieving Skydiver',p,'hand');const a=E.canCast(p,i);assert(a&&!a.kick);E.cast(p,i,{pay:a,x:0});done();assert.equal(now(s).c,1);p.pool={U:4};const j=put('Thieving Skydiver',p,'hand'),b=E.canCast(p,j);assert(b.kick);E.cast(p,j,{pay:b,x:b.x,kick:b.kick});done();assert.equal(now(s).c,0);assert(!now(s).at)});
check('Base power and toughness: Gigantomancer, Sorceress Queen, Voice of the Vermin, Omnibian',()=>{clean();const a=put('Gigantomancer',p),m=put('Hill Giant',p),t=put('Serra Angel',q),z=(k,op)=>{const i=put(k,p);return i};
  use(now(a),p,'bpt');assert.equal(P(a),7,'the smallest own creature');assert.equal(P(t),4);const s=put('Sorceress Queen',p);use(now(s),p,'bpt',{tg:t.id});assert.equal(P(t),0);assert.equal(T(t),2);E.cleanup();assert.equal(P(a),1);p.bf=[];const o=put('Omnibian',p),y=put('Ornithopter',p);use(now(o),p,'bcr');const e=[o,y].find(i=>P(i)===3);assert(e&&/Frog/.test(E.card(now(e)).t));if(e===y)assert(L(e,'F')&&!/Thopter/.test(E.card(now(e)).t));E.cleanup();assert.equal(P(y),0)});
console.log(`filter lands and lost abilities: ${tests} checks passed.`);
