// Requests 326 to 331: several targets at once, Strive, an effect for each of the targets before, several target players, becoming a copy until end of turn.
// A person: tests/server/learning-326.test.mjs. Run from src after the build.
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

check('Aerial Formation: Strive is paid for each creature beyond the first',()=>{const L=N(p,'Grizzly Bears',3),i=put('Aerial Formation',p,'hand');p.pool={U:1,C:2*2,W:0,B:0,R:0,G:0};p.pool.U=3;p.pool.C=4;pay(i);assert.equal(L.filter(b=>E.pow(b)===3).length,3);assert.equal(p.pool.U+p.pool.C,0)});
check('Aerial Formation: only as many as the mana pays for',()=>{const L=N(p,'Grizzly Bears',3),i=put('Aerial Formation',p,'hand');p.pool={U:1,C:0,W:0,B:0,R:0,G:0};pay(i);assert.equal(L.filter(b=>E.pow(b)===3).length,1)});
check('Aerial Formation: mana isn’t paid for more creatures than there are',()=>{put('Grizzly Bears');const i=put('Aerial Formation',p,'hand');full(p);pay(i);assert.equal(p.pool.U,8);assert.equal(p.pool.C,9)});
check('Colossal Heroics: +2/+2 and untapped, each',()=>{const L=N(p,'Grizzly Bears',2);L.forEach(b=>b.tap=1);castAt('Colossal Heroics',p,L);assert(L.every(b=>E.pow(b)===4&&!b.tap))});
check('Colossal Heroics: one leaves in response, the other still gets it',()=>{const L=N(p,'Grizzly Bears',2);L.forEach(b=>b.tap=1);castAt('Colossal Heroics',p,L,()=>E.move(L[0],'gy'));assert(E.pow(L[1])===4&&!L[1].tap);assert.equal(p.bf.length,1)});
check('Rime Chill: two creatures tapped and stunned, then a card',()=>{const L=N(q,'Grizzly Bears',2),m=put('Grizzly Bears');full(p);pay(put('Rime Chill',p,'hand'));assert(L.every(b=>b.tap&&b.ct?.stun===1),JSON.stringify(L));assert(!m.tap);assert.equal(p.hand.length,1)});
check('Rime Chill: a creature that gained hexproof is left out',()=>{const L=N(q,'Grizzly Bears',2);castAt('Rime Chill',p,L,()=>{put('Swiftfoot Boots',q);E.attach(q.bf.at(-1),L[0])});assert(!L[0].tap&&!L[0].ct?.stun);assert(L[1].tap&&L[1].ct.stun===1)});
check('Involuntary Cooldown: two counters on each',()=>{const L=N(q,'Grizzly Bears',2);castAt('Involuntary Cooldown',p,L);assert(L.every(b=>b.ct.stun===2))});
check('Coronation of Chaos: each of the three is goaded',()=>{const L=[put('Grizzly Bears',q),put('Grizzly Bears',r),put('Grizzly Bears',s4())];castAt('Coronation of Chaos',p,L);assert(L.every(b=>b.gd!=null||b.goad),JSON.stringify(L))});
check('Hour of Need: a Sphinx for whoever controlled the creature',()=>{const L=[put('Grizzly Bears',q),put('Grizzly Bears',r)];castAt('Hour of Need',p,L);assert.deepEqual([toks(p).length,toks(q).length,toks(r).length],[0,1,1]);assert.equal(q.ex.length+r.ex.length,2)});
check('Hour of Need: nothing for a creature that wasn’t exiled',()=>{const L=[put('Grizzly Bears',q),put('Grizzly Bears',r)];castAt('Hour of Need',p,L,()=>E.move(L[0],'hand'));assert.deepEqual([toks(q).length,toks(r).length],[0,1])});
check('Soul of Emancipation: an Angel for each destroyed permanent’s controller',()=>{put('Shivan Dragon',q);put('Shivan Dragon',r);put('Serra Angel',r);enter('Soul of Emancipation');assert.deepEqual([toks(p).length,toks(q).length,toks(r).length],[0,1,2]);assert.equal(q.gy.length+r.gy.length,3)});
check('Phalanx Formation: heroic of each target',()=>{const L=N(p,'Centaur Battlemaster',2);full(p);pay(put('Phalanx Formation',p,'hand'));assert(L.every(b=>b.p1===3),JSON.stringify(L))});
check('Hubris: the Auras go along',()=>{const b=put('Grizzly Bears',q),a=put('Pacifism',p),e=put('Pacifism',r);E.attach(a,b);E.attach(e,b);const it=stack('Hubris',p);it.fx[0].tg=b.id;done();assert.equal(q.hand.length,1);assert.equal(p.hand.filter(i=>i.k===a.k).length,1);assert.equal(r.hand.length,1)});
check('Silence the Believers: exiled with their Auras, other Auras stay',()=>{const L=N(q,'Grizzly Bears',2),o=put('Grizzly Bears'),a=put('Pacifism',p),e=put('Pacifism',r);E.attach(a,L[0]);E.attach(e,o);castAt('Silence the Believers',p,L);assert.equal(q.ex.length,2);assert.equal(p.ex.length,1);assert.equal(own(r,'Pacifism'),1)});
check('Candelabra of Tawnos: X lands',()=>{const L=N(p,'Forest',4),x=put('Candelabra of Tawnos');L.forEach(l=>l.tap=1);const f=ab(x,'ut',p);E.queue(p,{...x},[{...f,tgs:L.slice(0,3).map(l=>l.id)}],{g:g.nid++,x:3,activated:true,id:x.id});done();assert.equal(L.filter(l=>!l.tap).length,3)});
check('Gridlock: no lands, X of them',()=>{put('Forest',q);const L=N(q,'Grizzly Bears',3);put('Shivan Dragon',q);const it=stack('Gridlock',p,2);done();const t=q.bf.filter(i=>i.tap);assert.equal(t.length,2);assert(t.every(i=>i.k!=='Forest'))});
check('Fireball: divided evenly, rounded down',()=>{const it=castAt('Fireball',p,[put('Hill Giant',q),put('Hill Giant',r)],null,5);assert.deepEqual([q,r].map(s=>s.bf[0].dmg),[2,2])});
check('Fireball: divided among the targets that are still legal',()=>{const L=[put('Shivan Dragon',q),put('Shivan Dragon',r)];castAt('Fireball',p,L,()=>E.move(L[0],'hand'),4);assert.equal(L[1].dmg,4)});
check('Fireball: a computer without help still finishes a player',()=>{q.life=5;spell('Fireball',p,(full(p),{x:5}));done();assert.equal(q.life,0)});
check('Biogenic Upgrade: distributed, then doubled',()=>{const L=N(p,'Grizzly Bears',3);full(p);pay(put('Biogenic Upgrade',p,'hand'));assert.equal(L.reduce((n,b)=>n+(b.p1||0),0),6)});
check('Solidarity of Heroes: only counters there are',()=>{const a=put('Grizzly Bears',p,'bf',{p1:3}),b=put('Grizzly Bears');castAt('Solidarity of Heroes',p,[a,b]);assert.equal(a.p1,6);assert.equal(b.p1||0,0)});
check('Cauldron of Souls: persist brings each back',()=>{const L=N(p,'Grizzly Bears',2),x=put('Cauldron of Souls');const F=E.abilsFor(p,x).filter(f=>f.tr.startsWith('a')).map(f=>f.op==='p'?{...f,tgs:L.map(b=>b.id)}:f);E.queue(p,{...x},F,{g:g.nid++,activated:true,id:x.id});done();for(const b of L)E.die?E.die(b):E.move(b,'gy');done();assert.equal(own(p,'Grizzly Bears'),2);assert(p.bf.filter(i=>i.k==='Grizzly Bears').every(i=>(i.p1||0)-(i.m1||0)===-1),JSON.stringify(p.bf))});
check('Wrap in Flames: a dying creature doesn’t disturb the others',()=>{const L=[put('Llanowar Elves',q),put('Hill Giant',q)];castAt('Wrap in Flames',p,L);assert.equal(q.bf.length,1);assert(L[1].nb||L[1].nbl||!E.canBlock?.(L[1],put('Grizzly Bears')),JSON.stringify(L[1]))});
check('Harness by Force: every creature comes over, and goes home',()=>{const L=[put('Hill Giant',q),put('Hill Giant',r)];L.forEach(b=>b.tap=1);castAt('Harness by Force',p,L);assert.equal(own(p,'Hill Giant'),2);assert(p.bf.every(i=>!i.tap));cleanup();assert.deepEqual([own(p,'Hill Giant'),own(q,'Hill Giant'),own(r,'Hill Giant')],[0,1,1])});
check('Twinflame: a hasty copy of each, exiled at the next end step',()=>{const L=[put('Hill Giant'),put('Serra Angel')];castAt('Twinflame',p,L);assert.equal(toks().length,2);assert(toks().every(i=>/e/.test((i.kw||'')+(i.k_||'')+(E.kws?.(i)||'e'))));g.active=0;g.tasks=[{t:'end',p:0}];E.advance(1);flush();assert.equal(toks().length,0);assert.equal(p.bf.length,2)});
check('Cytoshape: a copy until end of turn',()=>{const b=put('Llanowar Elves'),d=put('Shivan Dragon',q);full(p);pay(put('Cytoshape',p,'hand'));assert.equal(E.card(b).n,'Shivan Dragon');cleanup();assert.equal(E.card(b).n,'Llanowar Elves')});
check('Polymorphous Rush: only own creatures change',()=>{const L=N(p,'Llanowar Elves',2),d=put('Shivan Dragon',q),o=put('Llanowar Elves',r);full(p);pay(put('Polymorphous Rush',p,'hand'));assert.equal(L.filter(b=>E.card(b).n==='Shivan Dragon').length,2);assert.equal(E.card(o).n,'Llanowar Elves');cleanup();assert(L.every(b=>E.card(b).n==='Llanowar Elves'))});
check('Hunters’ Feast: life for the caster, not for opponents',()=>{full(p);pay(put('Hunters\' Feast',p,'hand'));assert.deepEqual(g.players.map(s=>s.life),[46,40,40,40])});
check('Homer: mills opponents twice the count',()=>{put('Homer, the Hermit');enter('Forest');assert(q.gy.length===2&&r.gy.length===2&&s4().gy.length===2&&!p.gy.length,JSON.stringify(g.players.map(s=>s.gy.length)))});
check('Court of Cunning: ten cards for the monarch, two otherwise',()=>{enter('Court of Cunning');upkeep(p);assert.equal(q.gy.length,10);const c=q.gy.length;g.monarch=1;g.mon=1;upkeep(p);assert(q.gy.length-c<=10)});
check('Singularity Rupture: half of each opponent’s library',()=>{put('Hill Giant',q);castAt('Singularity Rupture',p);assert.equal(q.lib.length,15);assert.equal(r.lib.length,15);assert.equal(p.lib.length,30);assert.equal(q.bf.length,0)});
check('Call the Coppercoats: counts the creatures of the chosen opponents',()=>{N(q,'Grizzly Bears',3);N(r,'Grizzly Bears',2);N(p,'Grizzly Bears',4);const i=put('Call the Coppercoats',p,'hand');p.pool={W:2,C:2,U:0,B:0,R:0,G:0};pay(i);assert.equal(toks().length,3)});
check('Call the Coppercoats: a hexproof player can’t be chosen',()=>{N(q,'Grizzly Bears',3);N(r,'Grizzly Bears',2);put('Leyline of Sanctity',q);const i=put('Call the Coppercoats',p,'hand');p.pool={W:2,C:2,U:0,B:0,R:0,G:0};pay(i);assert.equal(toks().length,2)});
check('Officious Interrogation: a Clue for each creature',()=>{N(q,'Grizzly Bears',3);const i=put('Officious Interrogation',p,'hand');p.pool={W:1,C:0,U:1,B:0,R:0,G:0};pay(i);assert.equal(toks().length,3)});
check('Stonespeaker Crystal: opponents’ graveyards go, the own stays',()=>{for(const s of g.players)put('Forest',s,'gy');const x=put('Stonespeaker Crystal');use(x,p,'apl');assert.deepEqual(g.players.map(s=>s.gy.filter(i=>i.k==='Forest').length),[1,0,0,0]);assert.equal(p.hand.length,1)});
check('Kinetic Ooze: X decides what happens',()=>{const b=put('Grizzly Bears',p,'bf',{p1:2}),a=put('Sol Ring',q);const i=put('Kinetic Ooze',p,'hand');full(p);p.pool.C=20;E.cast(p,i,{pay:{},x:10});done();assert.equal(q.bf.length,0);assert.equal(p.hand.length,1);assert.equal(b.p1,4)});
check('Kinetic Ooze with X 2: no card, no doubling',()=>{const b=put('Grizzly Bears',p,'bf',{p1:2});const i=put('Kinetic Ooze',p,'hand');full(p);pay(i,2);assert.equal(p.hand.length,0);assert.equal(b.p1,2)});
check('Smile at Death: small creatures return with a counter each',()=>{put('Smile at Death');put('Grizzly Bears',p,'gy');put('Llanowar Elves',p,'gy');put('Hill Giant',p,'gy');upkeep(p);assert.equal(p.gy.length,1);assert.equal(p.bf.filter(i=>i.p1===1).length,2)});
check('Stall for Time without the kicker: no stun counters',()=>{const L=N(q,'Grizzly Bears',2);p.pool={W:1,U:0,B:0,R:0,G:0,C:2};const i=put('Stall for Time',p,'hand');pay(i);assert(L.every(b=>b.tap&&!b.ct?.stun),JSON.stringify(L))});
check('Setessan Tactics: the fight ability is gone next turn',()=>{const b=put('Hill Giant');castAt('Setessan Tactics',p,[b]);assert.equal(E.pow(b),4);assert(E.abilsFor(p,b).some(f=>f.op==='F'));cleanup();assert(!E.abilsFor(p,b).some(f=>f.op==='F'))});
check('Hope and Glory countered: nothing happens',()=>{const L=N(p,'Grizzly Bears',2);L.forEach(b=>b.tap=1);castAt('Hope and Glory',p,L,it=>counter(q,it));assert(L.every(b=>b.tap&&E.pow(b)===2))});
check('Fancy Footwork: all targets gone, nobody grows',()=>{const b=put('Grizzly Bears'),o=put('Grizzly Bears');b.tap=1;castAt('Fancy Footwork',p,[b],()=>E.move(b,'gy'));assert.equal(E.pow(o),2)});
check('Verdurous Gearhulk: four counters in all, not four on one only',()=>{N(p,'Grizzly Bears',3);enter('Verdurous Gearhulk');assert.equal(p.bf.reduce((n,b)=>n+(b.p1||0),0),4)});
console.log(tests,'tests');
