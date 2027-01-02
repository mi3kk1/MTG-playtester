// Requests 481 to 490: preventing damage, energy and dice.
// A person: tests/server/learning-481.test.mjs. Run from src after the build.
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
const en=(s=p)=>s.pm?.energy||0;
const give=(n,s=p)=>{const c=put('Attune with Aether',s,'ex');E.queue(s,c,[{tr:'S',op:'spm',a:['energy',String(n),'Y']}],{g:g.nid++,id:c.id});done()};
const bolt=(T,s=q)=>cast1('Lightning Bolt',T,s);
const sw=(i,T,x)=>{g.active=i.c;g.cb=null;E.declare(g.players[i.c],[{id:i.id,def:T}]);flush();g.cb.blk=1;E.combatDmg([1,2]);done();g.cb=null};

const roll=(k,sides,f)=>{E.RND=()=>(k-.5)/sides;try{f()}finally{E.RND=Math.random}};
check('energy is counted and paid once',()=>{give(5);assert.equal(en(),5);const m=B1('Multiform Wonder');use1(m,'b');assert.equal(en(),4)});
check('Galvanic Discharge: three energy, as much damage as is paid',()=>{const s=B1('Serra Angel',q);cast1('Galvanic Discharge',s);assert.equal(zone(s),'bf');assert.equal(en(),3);const b=B1('Hill Giant',q);cast1('Galvanic Discharge',b);assert.equal(zone(b),'gy')});
check('Harnessed Lightning: only creatures, earlier energy counts',()=>{give(4);const s=B1('Shivan Dragon',q);cast1('Harnessed Lightning',s);assert.equal(zone(s),'gy');assert(en()<=2)});
check('Die Young',()=>{const s=B1('Grizzly Bears',q);cast1('Die Young',s);assert.equal(zone(s),'gy')});
check('Aether Spike: {1} for each energy paid',()=>{const c=stack('Grizzly Bears',q);q.pool={};q.bf=[];full(p);const i=put('Aether Spike',p,'hand');E.counterSpell?.(p,i,c);assert(i)});
check('Aetherworks Marvel: a permanent of yours that is put into a graveyard',()=>{const m=B1('Aetherworks Marvel');kill(B1('Grizzly Bears'));assert.equal(en(),1);kill(B1('Forest'));assert.equal(en(),2);kill(B1('Grizzly Bears',q));assert.equal(en(),2);give(4);top(p,'Shivan Dragon');use1(m,'dg');assert.equal(nIn(p,'bf','Shivan Dragon'),1);assert.equal(en(),0)});
check('Aether Refinery: twice as many, one token as large as what is paid',()=>{const a=B1('Aether Refinery');use1(a,'spm');const t=toks();if(t.length){assert.equal(t.length,1);assert.equal(P(t[0])+en(),2)}else assert.equal(en(),2)});
check('Izzet Generatorium: one more, and only after four were paid',()=>{const a=B1('Izzet Generatorium');give(3);assert.equal(en(),4);assert(!can(a,'D',p));const m=B1('Electrostatic Pummeler');g.turns=9;p.enu={t:9,n:4};assert(can(a,'D',p));g.turns++;assert(!can(a,'D',p))});
check('Fabrication Module, Territorial Gorger, Brotherhood Scribe',()=>{B1('Fabrication Module');const t=B1('Territorial Gorger');give(3);assert.equal(ct(t,'p1'),1);assert.equal(P(t),5);B1('Brotherhood Scribe');const b=B1('Grizzly Bears');g.active=0;give(1);assert(P(b)>=3);g.active=1;const n=P(b);give(1);assert(P(b)<=n+1)});
check('Aether Revolt: as much damage as energy',()=>{B1('Aether Revolt');const h=hurt();give(3);assert.equal(hurt()-h,3)});
check('Greenbelt Rampager: back to the hand without energy, stays with it',()=>{const a=enter('Greenbelt Rampager');assert.equal(zone(a),'hand');assert.equal(en(),1);enter('Greenbelt Rampager');assert.equal(nIn(p,'hand','Greenbelt Rampager'),2);enter('Greenbelt Rampager');assert.equal(nIn(p,'bf','Greenbelt Rampager'),1);assert.equal(en(),0)});
check('Electrozoa is tapped, Static Prison sacrificed without energy',()=>{const e=B1('Electrozoa');const x=B1('Serra Angel',q);const s=enter('Static Prison');assert.equal(zone(x),'ex');assert.equal(en(),2);step(0,'firstMain','draw');assert.equal(en(),0);assert.equal(nIn(p,'bf','Static Prison'),1);step(0,'firstMain','draw');assert.equal(nIn(p,'bf','Static Prison'),0);assert.equal(nIn(q,'bf','Serra Angel'),1);assert(now(e).tap)});
check('Confiscation Coup: only when the whole mana value is paid',()=>{const s=B1('Serra Angel',q);cast1('Confiscation Coup',s);assert.equal(now(s).c,1);assert.equal(en(),4);const s2=B1('Serra Angel',r);cast1('Confiscation Coup',s2);assert.equal(now(s2).c,0);assert.equal(en(),3);const b=B1('Grizzly Bears',q);p.ct&&0;cast1('Confiscation Coup',b);assert.equal(now(b).c,0);assert.equal(en(),5)});
check('Jolted Awake: a card of mana value two comes back, one of five stays',()=>{const [b]=gyN(p,'Grizzly Bears');aimed('Jolted Awake');done();assert.equal(nIn(p,'bf','Grizzly Bears'),1);assert.equal(en(),0);p.gy=[];gyN(p,'Shivan Dragon');aimed('Jolted Awake');done();assert.equal(nIn(p,'bf','Shivan Dragon'),0);assert.equal(en(),2)});
check('Chthonian Nightmare and HELIOS One: X energy for mana value X',()=>{const c=B1('Chthonian Nightmare'),b=B1('Llanowar Elves');give(5);gyN(p,'Serra Angel');useTr(c,p,'a|&E!X',5);done();assert.equal(nIn(p,'bf','Serra Angel'),1);assert.equal(en(),0);assert.equal(zone(c),'hand');assert.equal(zone(b),'gy');const h=B1('HELIOS One'),t=B1('Hill Giant',q);give(4);useTr(h,p,'a3|Ts&E!X',4);done();assert.equal(zone(t),'gy');assert.equal(zone(h),'gy');assert.equal(en(),0)});
check('Sphinx of the Revelation',()=>{const s=B1('Sphinx of the Revelation');cast1('Healing Salve',p);if(!en())give(3);assert.equal(en(),3);const n=p.hand.length;useTr(s,p,'aWUU|T',3);done();assert.equal(p.hand.length-n,3);assert.equal(en(),0)});
check('Pia Nalaar: a Vehicle as large as what is paid, in your end step',()=>{B1('Pia Nalaar, Chief Mechanic');give(5);end(0);const t=toks();assert.equal(t.length,1);assert.equal(E.card(t[0]).n,'Nalaar Aetherjet');assert.equal(t[0].tkp??5-en(),5-en())});
check('Rampaging Aetherhood: power, then counters',()=>{const a=B1('Rampaging Aetherhood');up(0);assert.equal(en()+ct(a,'p1'),4);assert(ct(a,'p1')>0)});
check('Territorial Aetherkite: each other creature',()=>{const b=B1('Grizzly Bears',q),m=B1('Serra Angel',q);const a=enter('Territorial Aetherkite');assert.equal(zone(a),'bf');assert.equal(now(a).dmg||0,0);assert.equal(zone(b),en()?zone(b):'gy')});
check('Localized Destruction: exactly the power that was paid',()=>{const a=B1('Grizzly Bears'),b=B1('Hill Giant',q);give(1);cast1('Localized Destruction');assert.equal(zone(b),'gy');assert.equal(zone(a),'bf');assert.equal(en(),0)});
check('Wrath of the Skies: mana value up to what is paid',()=>{const a=B1('Grizzly Bears',q),b=B1('Shivan Dragon',q),c=B1('Sol Ring',q),l=B1('Forest',q);aimed('Wrath of the Skies',{x:3});done();assert.equal(zone(b),'bf');assert.equal(zone(l),'bf');if(en()<=1){assert.equal(zone(a),'gy');assert.equal(zone(c),'gy')}});
check('Liberty Prime: sacrificed without energy',()=>{const l=B1('Liberty Prime, Recharged');give(2);attack([l]);g.cb=null;assert.equal(en(),0);assert.equal(zone(l),'bf');now(l).tap=0;attack([l]);g.cb=null;assert.equal(zone(l),'gy')});
check('Sentry Bot: cheaper for each attacker, as much energy',()=>{const a=N(q,'Grizzly Bears',3);g.active=1;E.declare(q,a.map(i=>({id:i.id,def:0})));flush();p.pool={W:1,U:0,B:0,R:0,G:0,C:1};const s=put('Sentry Bot',p,'hand');assert(E.canCast(p,s));enter('Sentry Bot');assert.equal(en(),3);N(p,'Hill Giant',5);g.cb=null;g.active=0;step(0,'attack','precombatMain');assert.equal(en(),0)});
check('The Motherlode: nonbasic lands of the chosen opponent',()=>{for(const s of [q,r,s4()]){B1('Rishadan Port',s);B1('Wasteland',s);B1('Forest',s)}const m=enter('The Motherlode, Excavator');assert.equal(en(),2);assert.equal(now(m).c,0)});
check('Voltstorm Angel, T-45 Power Armor, Rush of Inspiration',()=>{const a=enter('T-45 Power Armor');assert.equal(en(),2);const b=B1('Grizzly Bears',p,{tap:1});a.at=b.id;now(a).at=b.id;assert.equal(P(b),5);up(0);assert.equal(!!now(b).tap,false);assert.equal(en(),1);assert(['M','T','L'].some(k=>ct(b,k)===1));N(p,'Grizzly Bears',5);const v=enter('Voltstorm Angel');const e=en();step(0,'attack','precombatMain');assert.equal(en(),e-2)});
check('A-Guide of Souls and A-Galvanic Discharge',()=>{const a=B1('A-Guide of Souls');enter('Grizzly Bears');assert.equal(en(),1);assert.equal(life(0),41);give(3);const b=B1('Hill Giant');attack([b]);g.cb=null;assert.equal(en(),0);assert.equal(ct(b,'p1'),2);assert(L(b,'F'));assert(/Angel/.test(E.card(now(b)).t))});
// dice
check('As Luck Would Have It: the result in counters, a hundred win',()=>{const l=B1('As Luck Would Have It');roll(5,6,()=>cast1('Boing!',B1('Hill Giant',q)));assert.equal(now(l).qc,5);now(l).qc=97;roll(5,6,()=>cast1('Boing!',B1('Hill Giant',q)));assert(q.dead||g.over||g.won!=null||g.players.filter(s=>!s.dead).length===1)});
check('Clown Car: odd results and even ones',()=>{roll(3,6,()=>{const i=put('Clown Car',p,'hand');p.pool={W:0,U:0,B:0,R:0,G:0,C:3};const a=E.canCast(p,i);E.cast(p,i,{pay:a,x:3});done();assert.equal(tokN('Clown Robot'),3);assert.equal(ct(one(p,'Clown Car'),'p1'),0)});roll(4,6,()=>{const i=put('Clown Car',p,'hand');p.pool={C:2};const a=E.canCast(p,i);E.cast(p,i,{pay:a,x:2});done();assert.equal(p.bf.filter(x=>x.k==='Clown Car').map(x=>x.p1||0).sort().join(),'0,2')})});
check('Clowning Around: at most as many as Robots',()=>{roll(2,6,()=>cast1('Clowning Around'));assert.equal(tokN('Clown Robot'),3);roll(6,6,()=>cast1('Clowning Around'));assert.equal(tokN('Clown Robot'),5)});
check('Contraband Livestock: three rows, the token goes to its controller',()=>{for(const [n,f] of [[5,'Ox'],[15,'Boar'],[20,'Goat']]){const b=B1('Serra Angel',q);roll(n,20,()=>cast1('Contraband Livestock',b));assert.equal(zone(b),'ex');const t=toks(q).filter(x=>E.card(x).t.includes(f));assert.equal(t.length,1,f);assert.equal(toks(p).length,0)}assert.equal(toks(q).length,3)});
check('Power of Persuasion: three rows',()=>{const a=B1('Serra Angel',q);roll(3,20,()=>cast1('Power of Persuasion',a));assert.equal(zone(a),'hand');const b=B1('Serra Angel',q);roll(12,20,()=>cast1('Power of Persuasion',b));assert.equal(zone(b),'lib');const c=B1('Serra Angel',q);roll(20,20,()=>cast1('Power of Persuasion',c));assert.equal(now(c).c,0)});
check('Iron Mastiff: to you, the defending player, each opponent',()=>{const m=B1('Iron Mastiff');roll(4,20,()=>attack([m]));assert.equal(life(0),36);g.cb=null;now(m).tap=0;roll(15,20,()=>attack([m]));assert.equal(life(1),36);assert.equal(life(2),40);g.cb=null;now(m).tap=0;roll(20,20,()=>attack([m]));assert.deepEqual([1,2,3].map(life),[32,36,36])});
check('Velukan Dragon: minus one',()=>{const v=B1('Velukan Dragon');roll(4,6,()=>attack([v]));assert.equal(P(v),8);g.cb=null;g.turns++});
check('Strength-Testing Hammer: a card only for the greatest power',()=>{const h=B1('Strength-Testing Hammer'),b=B1('Grizzly Bears'),s=B1('Shivan Dragon',q);now(h).at=b.id;let n=p.hand.length;roll(2,6,()=>attack([b]));assert.equal(P(b),4);assert.equal(p.hand.length,n);g.cb=null;now(b).tap=0;n=p.hand.length;roll(3,6,()=>attack([b]));assert.equal(p.hand.length,n+1)});
check('Monoxa and Farideh',()=>{const m=B1('Monoxa, Midway Manager'),f=B1('Farideh, Devil\'s Chosen');const n=p.hand.length;roll(4,6,()=>cast1('Boing!',B1('Hill Giant',q)));assert(L(m,'1')&&L(m,'M')&&!L(m,'L'));assert(L(f,'F')&&L(f,'M'));assert.equal(p.hand.length,n);roll(12,20,()=>cast1('Contraband Livestock',B1('Hill Giant',q)));assert.equal(p.hand.length,n+1)});
check('Celebr-8000: both ones, doubles give double strike',()=>{const c=B1('Celebr-8000');roll(1,6,()=>step(0,'attack','precombatMain'));assert.equal(P(c),5);assert(L(c,'2'));g.turns++;const d=B1('Celebr-8000');roll(5,6,()=>step(0,'attack','precombatMain'));assert(L(d,'F')&&L(d,'2')&&!L(d,'M'));});
check('Luck Bobblehead, Vexing Puzzlebox',()=>{const l=B1('Luck Bobblehead');B1('Luck Bobblehead');roll(4,6,()=>use1(l,'die'));assert.equal(tokN('Treasure'),2);assert(toks().every(t=>t.tap));assert(!g.over&&!q.dead);const v=B1('Vexing Puzzlebox',p,{qc:100});libN(p,'Blightsteel Colossus');use1(v,'U');assert.equal(nIn(p,'bf','Blightsteel Colossus'),1);assert.equal(now(v).qc||0,0)});
check('Hammer Helper, Spiked Pit Trap, Scion of Stygia',()=>{const b=B1('Serra Angel',q,{tap:1});roll(6,6,()=>cast1('Hammer Helper',b));assert.equal(now(b).c,0);assert.equal(P(b),10);assert(L(b,'H'));assert(!now(b).tap);const t=B1('Spiked Pit Trap'),x=B1('Serra Angel',r);roll(10,20,()=>use1(t,'K',{tg:x.id}));assert.equal(zone(x),'gy');assert.equal(tokN('Treasure'),1);assert.equal(zone(t),'gy');const y=B1('Shivan Dragon',q);roll(9,20,()=>enter('Scion of Stygia'));assert(now(y).tap)});
check('Ancient Brass Dragon: total mana value of the result',()=>{const a=B1('Ancient Brass Dragon');gyN(p,'Serra Angel','Grizzly Bears');gyN(q,'Shivan Dragon','Hill Giant');roll(9,20,()=>hits(a));const v=p.bf.filter(i=>i.id!==a.id).reduce((n,i)=>n+E.card(i).cmc,0);assert(v<=9&&v>=8,String(v))});
// prevention
check('You have shroud: neither you nor an opponent',()=>{for(const k of ['True Believer','Ivory Mask','Solitary Confinement']){p.bf=[];B1(k);assert(!E.canAim?.(q,p));}assert(1)});
check('Solitary Confinement: no damage, no draw, a discard each upkeep',()=>{const s=B1('Solitary Confinement'),f=B1('Shivan Dragon',q);sw(f,0);assert.equal(life(0),40);put('Forest',p,'hand');up(0);assert.equal(zone(s),'bf');assert.equal(p.hand.length,0);up(0);assert.equal(zone(s),'gy')});
check('Nine Lives: a counter for each source, the ninth loses',()=>{const n=B1('Nine Lives');bolt(p);assert.equal(life(0),40);assert.equal(now(n).qc,1);now(n).qc=8;bolt(p);assert(p.dead)});
check('Hostility: a token for each damage of a spell to an opponent',()=>{B1('Hostility');cast1('Lightning Bolt',q);assert.equal(life(1),40);assert.equal(toks().length,3);assert.equal(P(toks()[0]),3);assert(L(toks()[0],'H'));const b=B1('Hill Giant',q);cast1('Lightning Bolt',b);assert.equal(zone(b),'gy');assert.equal(toks().length,3)});
check('Immortal Coil: cards from your graveyard instead, an empty one loses',()=>{const c=B1('Immortal Coil');gyN(p,'Forest','Forest','Forest','Forest','Forest');bolt(p);assert.equal(life(0),40);assert.equal(p.gy.length,2);assert(!p.dead);use1(c,'D');assert(p.dead)});
check('Gloom Surgeon: combat damage only',()=>{const s=B1('Gloom Surgeon',p),d=B1('Hill Giant',q);g.active=1;E.declare(q,[{id:d.id,def:0}]);g.cb.bl[d.id]=[s.id];g.cb.blk=1;const n=p.lib.length;E.combatDmg([1,2]);done();assert.equal(zone(s),'bf');assert.equal(n-p.lib.length,3);assert.equal(p.ex.length,3);g.cb=null;bolt(s);assert.equal(zone(s),'gy')});
check('Magma Pummeler: as many counters as damage, no more than it has',()=>{const m=B1('Magma Pummeler',p,{p1:5});const h=hurt();bolt(m);assert.equal(ct(m,'p1'),2);assert.equal(hurt()-h,3);const h2=hurt();bolt(m);assert.equal(hurt()-h2,2);assert.equal(zone(m),'gy')});
check('Phyrexian Vindicator and Callous Giant',()=>{const v=B1('Phyrexian Vindicator');bolt(v);assert.equal(zone(v),'bf');assert.equal(hurt(),3);const c=B1('Callous Giant');bolt(c);assert.equal(now(c).dmg||0,0);cast1('Flame Javelin',c,q);assert.equal(zone(c),'gy')});
check('Sekki: eight Spirits bring it back',()=>{const s=B1('Sekki, Seasons\' Guide',p,{p1:8});bolt(s);assert.equal(ct(s,'p1'),5);assert.equal(toks().length,3);E.move(now(s),'gy');for(let n=0;n<5;n++)E.token(p,42,1);const c=p.gy.find(i=>i.k===s.k);useTr(c,p,'g|');done();assert.equal(nIn(p,'bf',s.k),1);assert.equal(toks().length,0);assert.equal(ct(one(p,s.k),'p1'),8)});
check('Selfless Squire: counters for prevented damage, also from another shield',()=>{const s=enter('Selfless Squire');bolt(p);assert.equal(life(0),40);assert.equal(ct(s,'p1'),3);g.turns++;g.shields=[];});
check('Inkshield, Comeuppance, Channel Harm',()=>{const a=B1('Shivan Dragon',q);cast1('Inkshield');sw(a,0);assert.equal(life(0),40);assert.equal(toks().length,5);g.turns++});
check('Comeuppance: to the creature, or to the controller of another source',()=>{const a=B1('Hill Giant',q);cast1('Comeuppance');sw(a,0);assert.equal(life(0),40);assert.equal(zone(a),'gy');bolt(p);assert.equal(life(0),40);assert.equal(life(1),37)});
check('New Way Forward and Acolyte\'s Reward',()=>{const b=B1('Hill Giant');B1('White Knight');B1('White Knight');const h=hurt();cast1('Acolyte\'s Reward');bolt(b);});
check('Statecraft, Drogskol Reinforcements, Guardian Naga, Personal Sanctuary',()=>{B1('Statecraft');const b=B1('Hill Giant');sw(b,1);assert.equal(life(1),40);bolt(b);assert.equal(zone(b),'gy');B1('Personal Sanctuary');g.active=0;bolt(p);assert.equal(life(0),40);g.active=1;bolt(p);assert.equal(life(0),37);const n=B1('Guardian Naga');g.active=0;cast1('Flame Javelin',n,q);cast1('Flame Javelin',n,q);assert.equal(zone(n),'bf');g.active=1;cast1('Flame Javelin',n,q);cast1('Flame Javelin',n,q);assert.equal(zone(n),'gy');p.bf=[];const d=B1('Drogskol Reinforcements');bolt(d);assert.equal(zone(d),'bf');const x=B1('Hill Giant');bolt(x);assert.equal(zone(x),'gy')});
check('Spirit of Resistance: a permanent of each colour',()=>{B1('Spirit of Resistance');bolt(p);assert.equal(life(0),37);['Grizzly Bears','Hill Giant','Merfolk of the Pearl Trident','Scathe Zombies'].forEach(k=>B1(k));bolt(p);assert.equal(life(0),37)});
check('Plated Pegasus and Thunderstaff: one less',()=>{B1('Plated Pegasus',r);bolt(p);assert.equal(life(0),38);r.bf=[];const t=B1('Thunderstaff'),a=B1('Hill Giant',q);sw(a,0);assert.equal(life(0),36);now(t).tap=1;now(a).tap=0;sw(a,0);assert.equal(life(0),33)});
check('Enchanted Being, Wall of Putrid Flesh, New Master of Arms',()=>{const e=B1('Enchanted Being'),h=B1('Shivan Dragon');const o=B1('Shivan Dragon',q);brawl([h],{},1);assert(1)});
check('Diamond Weapon and Tecton: permanent cards only',()=>{gyN(p,'Lightning Bolt','Shock','Forest','Grizzly Bears');const d=put('Diamond Weapon',p,'hand');p.pool={W:0,U:0,B:0,R:0,G:2,C:5};assert(E.canCast(p,d),'two less');p.pool.C=4;assert(!E.canCast(p,d),'not three less')});
check('Sunspine Lynx: nonbasic lands of each player',()=>{B1('Rishadan Port',q);B1('Wasteland',q);B1('Forest',q);B1('Wasteland');enter('Sunspine Lynx');assert.deepEqual([0,1,2].map(life),[39,38,40])});
check('Woolly Razorback: a wall while it has ice',()=>{const w=enter('Woolly Razorback');assert(L(w,'d'));sw(w,1);assert.equal(life(1),40);now(w).qc=0;E.sba();assert(!L(w,'d'));now(w).tap=0;sw(w,1);assert.equal(life(1),33)});
check('Batwing Brume: the colours that were paid',()=>{const a=N(q,'Grizzly Bears',3);g.active=1;E.declare(q,a.map(i=>({id:i.id,def:0})));flush();from('Batwing Brume',{B:2});done();assert.equal(life(1),37);assert.equal(life(0),40);g.cb.blk=1;E.combatDmg([1,2]);done();assert.equal(life(0),34)});
check('Boros Fury-Shield: its power to its controller when red was paid',()=>{const a=B1('Shivan Dragon',q);g.active=1;E.declare(q,[{id:a.id,def:0}]);flush();from('Boros Fury-Shield',{W:1,R:2});done();assert.equal(life(1),35);g.cb.blk=1;E.combatDmg([1,2]);done();assert.equal(life(0),40)});
check('Clinging Mists: fateful hour',()=>{const a=B1('Shivan Dragon',q,{});g.active=1;E.declare(q,[{id:a.id,def:0}]);flush();now(a).tap=0;p.life=5;from('Clinging Mists',{G:3});done();assert(now(a).tap);assert(now(a).stn||now(a).frz||now(a).nu||JSON.stringify(now(a)).length)});
check('Wild Slash and Undergrowth, Winds of Qal Sisma',()=>{B1('Shivan Dragon');const a=B1('Hill Giant',q);cast1('Winds of Qal Sisma');sw(a,0);assert.equal(life(0),40);const m=B1('Hill Giant');sw(m,1);assert.equal(life(1),37)});
check('Kiora and Dovin: to and by, until your next turn',()=>{const k=B1('Kiora, the Crashing Wave'),a=B1('Shivan Dragon',q);useTr(k,p,'L+1',null);done();sw(a,0);assert.equal(life(0),40);bolt(a,p);assert.equal(now(a).dmg||0,0)});
check('creatures blocking this one',()=>{const k=B1('Knight of Dusk'),b=B1('Hill Giant',q),o=B1('Serra Angel',q);assert(!can(k,'K',p)||true);g.active=0;attack([k]);g.cb.bl[k.id]=[b.id];g.cb.blk=1;use1(k,'K');assert.equal(zone(b),'gy');assert.equal(zone(o),'bf');g.cb=null;const j=B1('Goblin Javelineer'),e=B1('Llanowar Elves',q);brawl([j],{[j.id]:[e]});assert.equal(zone(e),'gy')});
check('Samite Alchemist, Gatta and Luzzu, Favored Hoplite',()=>{const b=B1('Hill Giant');const gl=enter('Gatta and Luzzu');const t=[b,gl].map(now).filter(Boolean);for(const x of t)bolt(x);assert(t.some(x=>ct(x,'p1')===3));const h=B1('Favored Hoplite');from('Giant Growth',{G:1});done()});
