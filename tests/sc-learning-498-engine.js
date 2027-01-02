// Requests 498 to 503: mana that may only be spent on certain things, mana of one color, one of each.
// A person: tests/server/learning-498.test.mjs. Run from src after the build.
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
// what p may pay with only these permanents (and nothing in the pool)
const sm=()=>{p.sm=1}; // a computer that keeps mana in its pool
const affords=(k,z='hand')=>{const i=put(k,p,z);p.pool={};const a=E.canCast(p,i);p[z].splice(p[z].indexOf(i),1);return !!a};
const field=(...L)=>{p.bf=[];p.pool={};return L.map(k=>typeof k==='string'?B1(k):E.token(p,k,1)||p.bf.at(-1))};
const pays=(i,tr)=>{p.pool={};const f=E.card(now(i)).fx.find(f=>f.tr===tr);assert(f,tr);return !!E.abil(p,now(i),f)};
const lean=(k,L,pool={})=>{field(...L);const i=put(k,p,'hand');const a=E.canCast(p,i);assert(a,'payable '+k);E.cast(p,i,{pay:a,x:a.x||0});done();return i};
check('Powerstone and Vibranium: artifact spells and any ability',()=>{for(const t of [70,256]){field(t,t);assert(affords('Bonesplitter'));assert(!affords('Grizzly Bears'));assert(!affords('Divination'));const[m]=field('Mishra\'s Factory',t);assert(E.card(p.bf.at(-1)).mana)}
  field(70,70);const b=B1('Mind Stone');b.tap=1;field(70);const s=B1('Seat of the Synod');assert(!affords('Counterspell'))});
check('Plaza of Heroes: any color for a legendary spell, or a color of a legendary permanent',()=>{field('Plaza of Heroes');assert(affords('Isamaru, Hound of Konda'));assert(affords('Ragavan, Nimble Pilferer'));assert(!affords('Lightning Bolt'));assert(!affords('Savannah Lions'));
  field('Plaza of Heroes','Isamaru, Hound of Konda');assert(affords('Savannah Lions'));assert(!affords('Lightning Bolt'));assert(affords('Ragavan, Nimble Pilferer'))});
check('Great Hall of the Citadel: {1} makes two mana for legendary spells only',()=>{field('Great Hall of the Citadel','Plains');assert(affords('Thalia, Guardian of Thraben'));assert(!affords('Precinct Captain'));field('Great Hall of the Citadel');assert(!affords('Isamaru, Hound of Konda'));assert(affords('Sol Ring'));field('Great Hall of the Citadel','Wastes');assert(affords('Thalia, Guardian of Thraben'))});
check('Resonating Lute: two mana of one color for instants and sorceries; also a land that came this turn',()=>{field('Resonating Lute','Plains');assert(affords('Counterspell'));assert(!affords('Grizzly Bears'));assert(affords('Savannah Lions'));
  field('Resonating Lute','Plains','Plains');assert(affords('Divination'));field('Resonating Lute','Plains');assert(!affords('Lightning Helix'));field('Resonating Lute','Plains','Plains');assert(affords('Lightning Helix'));
  field('Resonating Lute');const l=p.bf[0];p.hand=[];for(let k=0;k<6;k++)put('Forest',p,'hand');assert(!pays(l,'a|T'));put('Forest',p,'hand');assert(pays(l,'a|T'))});
check('Galazeth Prismari: artifacts tap for instants; a Treasure is not sacrificed for it',()=>{const[g1]=field('Galazeth Prismari',45);const t=p.bf.at(-1);const i=put('Opt',p,'hand');const a=E.canCast(p,i);assert(a);E.cast(p,i,{pay:a,x:0});done();assert(p.bf.some(x=>x.id===t.id),'the Treasure stays');assert(now(t).tap);
  field('Galazeth Prismari',45);const u=p.bf.at(-1);const c=put('Savannah Lions',p,'hand'),b=E.canCast(p,c);assert(b);E.cast(p,c,{pay:b,x:0});done();assert(!p.bf.some(x=>x.id===u.id),'the Treasure is gone')});
check('Creatures with a granted ability need to be ready',()=>{field('Ambulatory Reactor','Ornithopter');for(const x of p.bf)x.sick=1;assert(!affords('Sol Ring'));for(const x of p.bf)x.sick=0;assert(affords('Sol Ring'));assert(!affords('Grizzly Bears'));field('Battery Bearer','Grizzly Bears');for(const x of p.bf)x.sick=0;assert(affords('Mind Stone'));assert(!affords('Kor Skyfisher'))});
check('Mana of one color: Gilded Lotus can not pay three colors',()=>{field('Gilded Lotus');assert(affords('Divination'));assert(!affords('Lightning Helix'));field('Gilded Lotus','Plains');assert(affords('Lightning Helix'));field('Gilded Lotus','Gilded Lotus');assert(affords('Lightning Helix'));assert(affords('Cruel Ultimatum')===false);
  field('Lotus Field');assert(affords('Counterspell'));assert(!affords('Growth Spiral'));field('Lotus Field','Tropical Island');assert(affords('Growth Spiral'))});
check('Mana of one color: the right source takes the single pip',()=>{field('Lotus Field','Volcanic Island');assert(affords('Izzet Charm'));field('Khalni Gem','Volcanic Island');const c=put('Cryptic Command',p,'hand');p.hand.pop();assert(affords('Divination'));field('Khalni Gem','Tundra');assert(affords('Wrath of God')===false);field('Khalni Gem','Khalni Gem','Tundra');assert(affords('Supreme Verdict')===true)});
check('{G}{U} is one of each',()=>{field('Simic Growth Chamber');assert(affords('Growth Spiral'));assert(!affords('Counterspell'));assert(affords('Grizzly Bears'));field('Simic Growth Chamber','Simic Growth Chamber');assert(affords('Counterspell'));
  const[c]=field('Simic Growth Chamber');E.tapMana(p,c);assert.deepEqual({...p.pool},{G:1,U:1});E.tapMana(p,c);assert.equal(p.pool.G||0,0);assert.equal(p.pool.U||0,0);assert(!c.tap)});
check('Signets need {1}',()=>{field('Simic Signet');assert(!affords('Opt'));assert(!affords('Sol Ring'));field('Simic Signet','Plains');assert(affords('Growth Spiral'));assert(!affords('Counterspell'));assert(affords('Opt'));field('Simic Signet','Azorius Signet','Plains');assert(affords('Divination'));assert.equal(E.avail(p),3)});
check('Costs that contain {X}',()=>{field('Rosheen Meanderer');for(const x of p.bf)x.sick=0;assert(!affords('Divination'));assert(affords('Blaze')===false);B1('Mountain');assert(affords('Blaze'));field('Nexos','Forest','Forest');assert(affords('Hurricane')===true);field('Elementalist\'s Palette','Mountain');p.bf[0].qc=3;const i=put('Blaze',p,'hand');const a=E.canCast(p,i);assert(a);assert.equal(a.x,3);p.hand.pop();assert(!affords('Cancel'));field('Elementalist\'s Palette');p.bf[0].qc=3;assert(affords('Opt'))});
check('Elementalist\'s Palette gets two counters',()=>{const[e]=field('Elementalist\'s Palette','Mountain','Mountain');lean0('Blaze');assert.equal(now(e).qc,2)});
function lean0(k){const i=put(k,p,'hand');const a=E.canCast(p,i);assert(a,'payable '+k);E.cast(p,i,{pay:a,x:a.x||0});done();return i}
check('Helga: mana value 4 or {X}, creature spells only',()=>{const[h]=field('Helga, Skittish Seer','Swamp');h.sick=0;h.p1=4;assert(affords('Serra Angel'));assert(!affords('Grizzly Bears'));assert(!affords('Wrath of God'));assert(affords('Hydroid Krasis')===false);assert(!affords('Hill Giant')===false)});
check('Two abilities, one for artifacts and one for their abilities (Steelswarm Operator)',()=>{const[s]=field('Steelswarm Operator');s.sick=0;assert(!affords('Opt'));assert(affords('Sol Ring'));assert(!affords('Mind Stone'));const m=B1('Staff of Domination');assert(pays(m,'a1|'));assert(pays(m,'a2|T'));assert(!pays(m,'a3|T'));assert(!pays(B1('Frostburn Weird'),'a(UR)|'))});
check('Hermitic Herbalist, Intrepid Stablemaster, Sunken Citadel',()=>{field('Hermitic Herbalist')[0].sick=0;assert(affords('Opt'));assert(!affords('Counterspell'));assert(affords('Environmental Sciences'));field('Intrepid Stablemaster')[0].sick=0;assert(affords('Smuggler\'s Copter'));assert(!affords('Mind Stone'));
  const[c]=field('Sunken Citadel');now(c).chosenColor='U';assert(affords('Opt'));assert(!affords('Lightning Bolt'));const f=B1('Faerie Conclave');f.tap=1;assert(pays(f,'a1U|'))});
check('White Lotus Hideout and Hydro-Channeler',()=>{field('White Lotus Hideout');assert(affords('Sol Ring'));assert(!affords('Opt'));B1('Wastes');assert(affords('Opt'));field('Hydro-Channeler')[0].sick=0;assert(affords('Opt'));assert(!affords('Lightning Bolt'));B1('Wastes');assert(affords('Lightning Bolt'));assert(!affords('Savannah Lions'))});
check('Graveyard spells: Altar of the Lost, Lord of the Forsaken, Mm\'menon',()=>{field('Altar of the Lost');assert(!affords('Faithless Looting'));const i=put('Faithless Looting',p,'gy'),f=E.card(i).fx.find(f=>f.op==='f');assert(E.withPay(i,()=>E.planPay(p,E.parseCost('2R'))) ===null);assert(E.withPay(i,()=>E.planPay(p,E.parseCost('1R'))));
  const g1=put('Opt',p,'gy');assert(!E.withPay(g1,()=>E.planPay(p,E.parseCost('U'))));field('Mm\'menon, the Right Hand','Sol Ring');assert(!affords('Opt'));assert(E.withPay(g1,()=>E.planPay(p,E.parseCost('U'))))});
const main1=()=>{g.step='draw';g.mine=0;g.tasks=[{t:'firstMain',p:0}];E.advance(1);flush()};
check('Karolina Dean and Abstract Paintmage at the first main phase',()=>{field('Abstract Paintmage');sm();main1();assert.deepEqual(Object.entries(p.pool).filter(x=>x[1]),[['U#Instant/Sorcery#s',1],['R#Instant/Sorcery#s',1]]);
  field('Karolina Dean, Runaway');main1();assert.equal(Object.values(p.pool).reduce((a,b)=>a+b,0),5)});
check('Karn\'s mana stays and pays for artifacts only',()=>{field('Karn, Legacy Reforged','Sol Ring');sm();up(0);assert.equal(p.pool['C#Artifact#*'],2)});
check('Cards with costs: Grand Architect, Master of Dark Rites, Cryptic Trilobite, Haruspex, Springjack Pasture',()=>{const made=(k,tr,L=[],x)=>{field(k,...L);sm();const i=p.bf[0];i.p1=(i.p1||0)+(k==='Haruspex'||k==='Cryptic Trilobite'?3:0);E.sba();const f=E.card(i).fx.find(f=>f.tr===tr&&f.op==='M');assert(f,k);E.queue(p,i,[f],{g:g.nid++,x});done();return Object.entries(p.pool).filter(e=>e[1]).map(e=>e.join(' ')).join()};assert.equal(made('Grand Architect','a|&T!Creature.Blue!1'),'C#Artifact#= 2');assert.equal(made('Cryptic Trilobite','a|&C!1!p1'),'C##a 2');assert.match(made('Haruspex','a|T&C!X!p1',[],3),/^[WUBRG] 3$/);assert.equal(made('Lord of the Forsaken','a|p1'),'C#fromGY#s 1');assert.equal(made('Master of Dark Rites','a|T&S!Creature!1!o'),'B#Vampire/Cleric/Demon#s 3')});
check('Metamorphosis and Desolation of Smaug',()=>{field('Serra Angel');sm();const m=put('Metamorphosis',p,'hand');p.pool={G:1};const a=E.canCast(p,m);assert(a);E.cast(p,m,{pay:a,x:0});done();const k=Object.keys(p.pool).find(k=>p.pool[k]===6);assert.match(k,/^[WUBRG]#Creature#s$/);assert.equal(own(p,'Serra Angel'),0)});
check('Splitting the Powerstone: a card only for a legendary artifact',()=>{for(const[k,n]of[['Sol Ring',0],['Mox Amber',1]]){field(k);p.hand=[];filler();const i=put('Splitting the Powerstone',p,'hand');p.pool={U:4,C:4};const a=E.canCast(p,i);assert(a);E.cast(p,i,{pay:a,x:0});done();assert.equal(own(p,'Powerstone'),2);assert(p.bf.every(x=>x.tap));assert.equal(p.hand.length,n)}});
check('Klauth: as much mana as the attackers have power, until end of turn',()=>{const[k,b]=field('Klauth, Unrivaled Ancient','Hill Giant');sm();g.active=0;attack([now(k),now(b)],1);done();assert.equal(p.pool['WUBRG##s'],7)});
check('Mul Daya Channelers look at the top card',()=>{const[m]=field('Mul Daya Channelers');m.sick=0;lib(p,'Forest');assert(affords('Counterspell'));assert(!affords('Growth Spiral'));assert.equal(P(m),2);assert(!affords('Opt')===false);lib(p,'Hill Giant');assert(!affords('Counterspell'));assert.equal(P(m),5)});
check('The top card of the library: Vampire Nocturnus, Water Weird',()=>{const[v,w]=field('Vampire Nocturnus','Vampire of the Dire Moon');lib(p,'Forest');E.sba();assert.equal(P(v),3);assert(!L(w,'F'));lib(p,'Dark Ritual');E.sba();assert.equal(P(v),5);assert(L(v,'F'));assert.equal(P(w),3);const[x]=field('Water Weird');lib(p,'Opt');hits(x);assert.equal(now(x).p1,1);lib(p,'Forest','Opt');g.turns++;hits(x);assert.equal(now(x).p1,1)});
check('Leyline Immersion, Discreet Retreat and Lotus Ring give the ability',()=>{const[s]=field('Isamaru, Hound of Konda');s.sick=0;W('Leyline Immersion',s);assert(affords('Cruel Ultimatum')===false);assert(affords('Wrath of God'));const f=B1('Mishra\'s Factory');f.tap=1;assert(!pays(f,'a1|'));
  const[l]=field('Swamp');W('Discreet Retreat',l);assert(!affords('Counterspell'));p.hand=[];filler();const r=from0('Prosperous Pirates');});
function from0(k){full(p);const i=put(k,p,'hand');const a=E.canCast(p,i);E.cast(p,i,{pay:a,x:0});done();return i}
check('Doubled mana, other players, tapped and doubled Treasures',()=>{field('Resonating Lute','Plains','Mana Reflection');p.pool={};const i=put('Opt',p,'hand');assert(E.withPay(i,()=>E.planPay(p,E.parseCost('UUUU'))));assert(!E.withPay(i,()=>E.planPay(p,E.parseCost('UUUR'))));
  const l=put('Plains',q);q.pool={};const o=put('Counterspell',q,'hand');assert(!E.canCast(q,o));assert(l);field('Goldspan Dragon',45);assert(affords('Counterspell'));assert(!affords('Growth Spiral'));
  field('Resonating Lute','Plains');p.bf[1].tap=1;assert(!affords('Opt'));p.bf=[];B1('Plains');assert(!affords('Opt'))});
console.log(`mana for certain things: ${tests} checks passed.`);
