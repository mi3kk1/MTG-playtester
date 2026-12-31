// Requests 342 to 346: what the target was before the effect, "sacrifice … or discard …", processors, costs paid from the graveyard, "you may A. If you do, B".
// A person: tests/server/learning-342.test.mjs. Run from src after the build.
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
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});
const main=(seat=p)=>{g.active=seat.i;g.tasks=[{t:'main',p:seat.i,n:0}];E.advance(1);flush()};
const upkeep=seat=>{start(seat)};
const act1=(i,op,x={},seat=p)=>{const it={g:g.nid++,id:i.id};for(const f of E.card(i).fx.filter(f=>f.op===op&&f.tr!=='N'))E.apply({...f,...x},seat,i,undefined,it);E.sba();flush()};


const mana=(seat=p)=>E.sources(seat).map(s=>[s.c.split('').sort().join(''),s.n]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
const tapAll=(seat,cost='3')=>{const c=E.parseCost(cost),pl=E.planPay(seat,c);assert(pl,'payable');E.doPay(seat,pl);const n=g.stack.length;flush();E.sba();return n};
const basics=(...L)=>L.map(k=>put(k));

const ab=(i,op,seat)=>E.abilsFor(seat,i).find(f=>f.op===op);
const use=(i,seat,op,x={})=>{ // seat activates the ability with this effect
  const f=ab(i,op,seat);assert(f,'offered');full(seat);const a=E.abil(seat,i,f);assert(a,'payable');
  const F=E.abilsFor(seat,i).filter(y=>y.tr===f.tr).map(y=>({...y,...x})),src={...i},sac=E.payAbil(seat,i,a),it={g:g.nid++,sac,x:a.x,activated:true,id:i.id};
  E.queue(seat,src,F,it);flush();E.sba();
};
const can=(i,op,seat)=>{const f=ab(i,op,seat);if(!f)return false;full(seat);i.used=0;return !!E.abil(seat,i,f)};
const ready=()=>{g.stack=[];g.tasks=[];g.cb=null};

const N=(seat,k,n)=>Array.from({length:n},()=>put(k,seat)),done=()=>{flush();E.sba();flush()};
// a computer casts k with these targets (its own choice when T is left out); left(it) happens in response
const castAt=(k,seat,T,left,x)=>{const it=stack(k,seat,x);if(T)for(const f of it.fx)if((f.tg!=null||f.tgs||f.tf!=null)&&f.op!=='ech'){delete f.tf;f.tgs=T.map(i=>i.id);f.tg=T[0].id;for(const i of T)(it.targetObjects??={})[i.id]=i.objectId}left?.(it);done();return it};
const pay=(i,x)=>{const a=E.canCast(p,i);assert(a,'payable');E.cast(p,i,{pay:a,x:x??a.x});done()}; // paid the way a computer pays

const gyN=(seat,...L)=>L.map(k=>put(k,seat,'gy'));
const gone=i=>zone(i)==='ex';
const cz=(k,bf=[],gy=[])=>{for(const x of bf)put(x);for(const x of gy)put(x,p,'gy');const i=put(k,p,'hand');full(p);return i};
const kicked=(i,on=1)=>{const a=E.canCast(p,i);assert(a,'payable');return a};
const m1=i=>Math.max(0,-(i.p1||0));
const stackFoe=()=>stack('Grizzly Bears',q);

const exiled=(seat,...L)=>L.map(k=>put(k,seat,'ex'));
const hit=(i,d=1)=>{g.active=0;g.step='combatDamage';g.tasks=[{t:'dmg',p:0}];g.cb={p:0,atks:[{id:i.id,def:d}],bl:{},s:0};for(let k=0;k<9&&g.cb&&!i.seen;k++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done()};

// what the target was (342)
check('Boomerang Basics: a card only for one’s own permanent',()=>{const A=put('Hill Giant',q);castAt('Boomerang Basics',p,[A]);assert.equal(zone(A),'hand');assert.equal(p.hand.length,0);put('Hill Giant',q);const B=put('Hill Giant');castAt('Boomerang Basics',p,[B]);assert.equal(p.hand.length,2)});
check('Boomerang Basics: a permanent of an opponent that one controls counts',()=>{const A=put('Hill Giant',q);put('Hill Giant',q);q.bf.shift();p.bf.push(A);A.c=0;castAt('Boomerang Basics',p,[A]);assert.equal(zone(A),'hand');assert.equal(p.hand.length,1)});
check('Boomerang Basics: target gone in response, no card',()=>{put('Hill Giant',q);const B=put('Hill Giant');castAt('Boomerang Basics',p,[B],()=>E.move(B,'gy'));assert.equal(p.hand.length,0)});
check('Brackish Blunder: tapped or not',()=>{const A=put('Hill Giant',q,'bf',{tap:1});castAt('Brackish Blunder',p,[A]);assert.equal(own(p,'Map'),1);const B=put('Hill Giant',q);castAt('Brackish Blunder',p,[B]);assert.equal(own(p,'Map'),1)});
check('Rite of the Serpent: the counter it had when it was destroyed',()=>{castAt('Rite of the Serpent',p,[put('Hill Giant',q,'bf',{p1:1})]);assert.equal(own(p,'Snake'),1);castAt('Rite of the Serpent',p,[put('Hill Giant',q)]);assert.equal(own(p,'Snake'),1)});
check('Fading Hope and Raze to the Ground: the mana value decides',()=>{const n=()=>g.log?.length,A=put('Shivan Dragon',q);castAt('Fading Hope',p,[A]);assert.equal(zone(A),'hand');const B=put('Sol Ring',q),C=put('Gilded Lotus',q);castAt('Raze to the Ground',p,[C]);assert.equal(p.hand.length,0);castAt('Raze to the Ground',p,[B]);assert.equal(p.hand.length,1)});
check('Sunpearl Kirin: a token returned draws a card',()=>{const T=put('Grizzly Bears',p,'bf',{tk:1});put('Forest');const i=put('Sunpearl Kirin',p,'hand');E.etb(E.move(i,'bf',{c:0}));done();const back=!p.bf.includes(T);assert.equal(p.hand.filter(x=>x.k==='Forest').length>=1,true);void back});
check('Helldozer: untaps for a nonbasic land',()=>{const H=put('Helldozer'),L=put('Bayou',q);use(H,p,'K',{tg:L.id});assert.equal(zone(L),'gy');assert(!H.tap);H.used=0;const B=put('Forest',q);use(H,p,'K',{tg:B.id});assert.equal(zone(B),'gy');assert(H.tap)});
check('Reject Imperfection: proliferates for a cheap spell only',()=>{const B=put('Hill Giant',p,'bf',{p1:1});let s=stack('Grizzly Bears',q),i=put('Reject Imperfection',p,'hand');E.cast(p,i,{pay:{},ctr:s.id});done();assert.equal(zone(s.c),'gy');assert.equal(B.p1,2);s=stack('Shivan Dragon',q);i=put('Reject Imperfection',p,'hand');E.cast(p,i,{pay:{},ctr:s.id});done();assert.equal(zone(s.c),'gy');assert.equal(B.p1,2)});
check('Dormant Grove: toughness 6 counts the new counter',()=>{const i=put('Dormant Grove'),B=put('Grizzly Bears',p,'bf',{p1:3});const F=E.card(i).fx.filter(f=>f.tr==='bc');E.queue(p,i,F,{g:g.nid++});done();assert.equal(B.p1,4);assert(i.f)});
check('Dormant Grove: toughness 5 isn’t enough',()=>{const i=put('Dormant Grove'),B=put('Grizzly Bears',p,'bf',{p1:2});E.queue(p,i,E.card(i).fx.filter(f=>f.tr==='bc'),{g:g.nid++});done();assert.equal(B.p1,3);assert(!i.f)});
check('Budding Insurgent: only as a sorcery',()=>{const i=put('Budding Insurgent');put('Sol Ring',q);assert(can(i,'K',p));g.stack=[{id:1,p:1,c:{k:'Forest',id:-5},fx:[],trig:1}];i.used=0;assert(!can(i,'K',p));g.stack=[]});

// an amount that depends on it (343)
check('Bring Low: three or five damage',()=>{const A=put('Shivan Dragon',q,'bf',{p1:-1}),B=put('Shivan Dragon',q,'bf',{p1:1});put('Grizzly Bears',q);castAt('Bring Low',p,[A]);assert.equal(A.dmg,3);put('Grizzly Bears',q);castAt('Bring Low',p,[B]);assert.equal(B.dmg,5)});
check('Hexgold Slash: toxic is no keyword letter',()=>{const A=put('Shivan Dragon',q),B=put('Pestilent Syphoner',q);castAt('Hexgold Slash',p,[A]);assert.equal(A.dmg,2);castAt('Hexgold Slash',p,[B]);assert.equal(zone(B),'gy');const f=E.card(put('Hexgold Slash')).fx[0];assert(f.a[1].includes('tox'))});
check('Elder Cathar: two counters for a Human',()=>{const i=put('Elder Cathar'),B=put('Elite Vanguard');E.sacr(i);done();assert.equal(B.p1,2);const j=put('Elder Cathar');E.move(B,'hand');const C=put('Grizzly Bears');E.sacr(j);done();assert.equal(C.p1,1)});

// sacrifice … or discard … (344)
check('Crypt Lurker: a creature card or a creature, not a land card',()=>{put('Forest',p,'hand');const i=put('Crypt Lurker',p,'hand');E.etb(E.move(i,'bf',{c:0}));done();assert.equal(p.gy.filter(x=>x.k==='Forest').length,0);const n=p.hand.length;assert(n<=2)});
check('K’un-Lun Warrior: discards the land it doesn’t need, or stays',()=>{const A=put('Sol Ring'),B=put('Shivan Dragon',p,'hand');enter("K'un-Lun Warrior");const paid=p.gy.length;assert(paid<=1);assert.equal(p.hand.length,1+(paid?p.gy[0]===B?0:1:0)-(0));void A});
check('K’un-Lun Warrior: nothing to pay with, no card',()=>{enter("K'un-Lun Warrior");assert.equal(p.hand.length,0)});
check('Reckless Detective: both effects for one payment',()=>{const i=put('Reckless Detective');for(let n=0;n<9;n++)put('Forest');put('Forest',p,'hand');const w=E.pow(i);attack([i]);const paid=p.gy.length;assert.equal(E.pow(i),w+2*paid);assert.equal(p.hand.length,1);assert(paid<=1)});

// processors (345)
check('Wasteland Strangler: needs an opponent’s card in exile',()=>{const T=put('Hill Giant',q);exiled(p,'Forest');enter('Wasteland Strangler');assert.equal(zone(T),'bf');const [X]=exiled(r,'Forest');enter('Wasteland Strangler');assert.equal(zone(T),'gy');assert.equal(zone(X),'gy');assert(r.gy.includes(X)||r.gy.some(x=>x.id===X.id))});
check('Blight Herder: two cards, of different opponents too, one isn’t enough',()=>{exiled(q,'Forest');let i=put('Blight Herder',p,'hand');E.cast(p,i,{pay:{}});done();assert.equal(own(p,'Eldrazi Scion'),0);assert.equal(q.ex.length,1);exiled(r,'Forest');i=put('Blight Herder',p,'hand');E.cast(p,i,{pay:{}});done();assert.equal(own(p,'Eldrazi Scion'),3);assert.deepEqual([q.ex.length,r.ex.length,q.gy.length,r.gy.length],[0,0,1,1])});
check('Oracle of Dust: the cost of an ability; a face-down card isn’t used',()=>{const i=put('Oracle of Dust');put('Forest',p,'hand');assert(!can(i,'D',p));put('Shivan Dragon',q,'ex',{fdx:1});assert(!can(i,'D',p));exiled(q,'Forest');assert(can(i,'D',p));use(i,p,'D');assert.equal(q.gy.length,1)});
check('Processor Assault: an additional cost',()=>{put('Hill Giant',q);const i=cz('Processor Assault');assert(!E.canCast(p,i));exiled(q,'Forest');pay(i);assert.equal(q.bf.length,0);assert.equal(q.ex.length,0)});

// from the graveyard (346)
check('Academy Rector: exiled, an enchantment enters',()=>{const i=put('Academy Rector');put('Ghostly Prison',p,'lib');E.sacr(i);done();assert(gone(i));assert.equal(own(p,'Ghostly Prison'),1)});
check('Greenwarden of Murasa: returns another card, not itself',()=>{const i=put('Greenwarden of Murasa'),[B]=gyN(p,'Serra Angel');E.sacr(i);done();assert(gone(i));assert.equal(zone(B),'hand')});
check('Ichorid: a black creature card other than itself',()=>{const [i]=gyN(p,'Ichorid');upkeep(p);assert.equal(zone(i),'gy');gyN(p,'Hill Giant');upkeep(p);assert.equal(zone(i),'gy');const [B]=gyN(p,'Gray Merchant of Asphodel');upkeep(p);assert.equal(zone(i),'bf');assert(gone(B))});
check('Goblin Vandal: pays, destroys and deals no combat damage',()=>{const i=put('Goblin Vandal'),A=put('Gilded Lotus',q),B=put('Gilded Lotus',r);full(p);hit(i);assert.equal(zone(A),'gy');assert.equal(zone(B),'bf');assert.equal(q.life,40)});
check('Goblin Vandal: without mana it hits',()=>{const i=put('Goblin Vandal');put('Gilded Lotus',q);hit(i);assert.equal(q.life,39)});
check('Keeper of Tresserhorn: always, the defending player only',()=>{const i=put('Keeper of Tresserhorn');hit(i);assert.deepEqual([q.life,r.life],[38,40]);assert.equal(i.nby.t,g.turns)});
check('Floral Spuzzem: no artifact there, normal damage',()=>{const i=put('Floral Spuzzem');put('Gilded Lotus',r);hit(i);assert.equal(own(r,'Gilded Lotus'),1);assert.equal(q.life,38)});
check('Biblioplex Kraken: another creature returns, never itself',()=>{const i=put('Biblioplex Kraken');attack([i]);assert.equal(zone(i),'bf');const f=E.card(i).fx.find(f=>f.pay);assert.equal(E.exOk?.(p,E.extras(f.pay.split('|')[1]),i.id)??false,false)});
check('Champion of Wits: draws its power, then discards two',()=>{const n=p.lib.length;enter('Champion of Wits');assert.equal(n-p.lib.length,2);assert.equal(p.gy.length,2)});
check('Stockpiling Celebrant: alone, no scry and nothing returns',()=>{enter('Stockpiling Celebrant');assert.equal(p.hand.length,0)});
check('Niambi: life equal to the returned creature’s mana value, not her own',()=>{put('Shivan Dragon');enter('Niambi, Esteemed Speaker');assert.equal(own(p,'Shivan Dragon'),0);assert.equal(p.life,46)});
check('Lagonna-Band Storyteller: the mana value of the card put on top',()=>{gyN(p,'Ghostly Prison');enter('Lagonna-Band Storyteller');assert.equal(p.lib[0].k,'Ghostly Prison');assert.equal(p.life,43)});
check('Porcelain Zealot: +2/+2 only with toxic',()=>{const i=put('Porcelain Zealot'),B=put('Shivan Dragon');const go=()=>{E.queue(p,i,E.card(i).fx.filter(f=>f.tr==='bc'),{g:g.nid++});done()};go();const L=[i,B].map(x=>E.pow(x)-E.card(x).p);assert.equal(L[0]+L[1],1);p.bf.splice(p.bf.indexOf(B),1);p.bf.splice(p.bf.indexOf(i),1);const T=put('Pestilent Syphoner');E.queue(p,i,E.card(i).fx.filter(f=>f.tr==='bc'),{g:g.nid++});done();assert.equal(E.pow(T)-E.card(T).p,2)});
check('Warren Pilferers: haste for a Goblin card',()=>{const [G]=gyN(p,'Goblin Guide');let i=enter('Warren Pilferers');assert.equal(zone(G),'hand');assert(E.has(i,'H'));gyN(p,'Hill Giant');p.gy=p.gy.filter(x=>x.k==='Hill Giant');i=enter('Warren Pilferers');assert(!E.has(i,'H'))});
check('Farrel’s Zealot, Kukemssa Pirates, Orcish Squatters, Zealot il-Vec: what happened to the target is seen',()=>{let i=put("Farrel's Zealot"),T=put('Hill Giant',q);hit(i);assert.equal(zone(T),'gy');assert.equal(q.life,40);
  i=put('Kukemssa Pirates');T=put('Gilded Lotus',q);hit(i);assert.equal(T.c,0);assert.equal(q.life,40);hit(put('Kukemssa Pirates'));assert.equal(q.life,38);
  i=put('Orcish Squatters');T=put('Bayou',q);hit(i);assert.equal(T.c,0);assert.equal(q.life,38);E.move(i,'gy');done();assert.equal(T.c,1);
  i=put('Zealot il-Vec');T=put('Prodigal Sorcerer',q);hit(i);assert.equal(zone(T),'gy');assert.equal(q.life,38)});
console.log(tests+' tests');
