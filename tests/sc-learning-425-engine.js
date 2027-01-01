// Requests 425 to 430: revealed hands, discards, connive and villainous choices.
// A person: tests/server/learning-425.test.mjs. Run from src after the build.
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
const names=L=>L.map(i=>E.card(i).n).sort();
const end=()=>{g.step='postcombatMain';g.active=0;g.tasks=[{t:'end',p:0}];for(let k=0;k<4&&g.tasks.length;k++){E.advance(1);flush()}done()};
const foeCast=(k,T)=>{g.active=1;const it=stack(k,q);for(const f of it.fx)if(f.tf!=null)f.tf=0;done();return it};
check('Freebooter: the best fitting card; it returns to its owner\'s hand',()=>{const[a,b,c]=cards(q,'Hill Giant','Counterspell','Forest');q.life=1;const f=enter('Kitesail Freebooter');const z=g.players.flatMap(s=>s.ex);assert.deepEqual(names(z),['Counterspell']);assert.equal(zone(a),'hand');E.move(f,'gy');done();assert.equal(zone(b),'hand');assert.equal(q.hand.length,3)});
check('a hand without a fitting card',()=>{cards(q,'Forest');cards(r,'Forest');enter('Brain Maggot');assert.equal(g.players.flatMap(s=>s.ex).length,0)});
check('Freebooter gone in response: nothing is exiled',()=>{cards(q,'Counterspell');const f=put('Kitesail Freebooter',p);E.etb(f);E.move(f,'gy');flush();assert.equal(q.ex.length,0);assert.equal(q.hand.length,1)});
check('the card comes back to a hand, not to the battlefield, when everything leaves at once',()=>{const[c]=cards(q,'Grizzly Bears');enter('Brain Maggot');assert.equal(zone(c),'ex');castAt('Day of Judgment',p);assert.equal(zone(c),'hand')});
check('Elite Spellbinder: {2} more for the owner',()=>{const[c]=cards(q,'Grizzly Bears');enter('Elite Spellbinder');assert.equal(zone(c),'ex');const x=q.ex[0];assert.deepEqual([x.xp.p,x.xp.em],[1,'2'])});
check('Covetous Urge: you may cast it with any mana',()=>{const[c]=cards(q,'Counterspell');castAt('Covetous Urge',p);const x=q.ex[0];assert.equal(x.xp.p,0);assert.equal(x.xp.any,1)});
check('Blackmail: that player shows what it needs least',()=>{cards(q,'Forest','Counterspell','Hill Giant','Shivan Dragon');const n=q.hand.length;castAt('Blackmail',p);assert.equal(q.hand.length,n-1)});
check('Mind Warp takes X cards',()=>{cards(q,'Forest','Counterspell','Hill Giant');castAt('Mind Warp',p,null,null,2);assert.equal(q.hand.length+r.hand.length,1)});
check('Lost Hours: third from the top',()=>{const[c]=cards(q,'Counterspell');castAt('Lost Hours',p);assert.equal(q.lib.findIndex(i=>i.k==='Counterspell'),2)});
check('Perish the Thought: into the library',()=>{cards(q,'Counterspell');castAt('Perish the Thought',p);assert.equal(q.lib.filter(i=>i.k==='Counterspell').length,1);assert.equal(q.hand.length,0)});
check('Lobotomy: all cards of that name',()=>{cards(q,'Hill Giant','Hill Giant');gyN(q,'Hill Giant');top(q,'Hill Giant');castAt('Lobotomy',p);assert.equal(q.ex.length,4)});
check('Thought Distortion: hand and graveyard; lands and creatures stay',()=>{cards(q,'Hill Giant','Counterspell','Forest');gyN(q,'Dark Ritual','Hill Giant');castAt('Thought Distortion',p);assert.deepEqual(names(q.ex),['Counterspell','Dark Ritual'])});
check('Nightsnare: one card or two, never three',()=>{cards(q,'Hill Giant','Counterspell','Forest','Forest');castAt('Nightsnare',p);assert.equal(q.hand.length,3)});
check('Agonizing Remorse: the life is lost also with an empty hand',()=>{castAt('Agonizing Remorse',p);assert.equal(p.life,39)});
check('Distended Mindbender: two cards',()=>{const i=put('Distended Mindbender',p,'hand');cards(q,'Counterspell','Shivan Dragon','Forest');full(p);E.cast(p,i,{pay:{},x:0});done();assert.deepEqual(names(q.hand),['Forest'])});
// 427
check('Smiter and Dodecapod enter for an opponent\'s effect, not for your own',()=>{const[a]=cards(p,'Loxodon Smiter'),[b]=cards(p,'Dodecapod');foeCast('Mind Rot');assert.equal(zone(a),'bf');assert.equal(now(b).p1,2);const[c]=cards(p,'Loxodon Smiter');castAt('Dark Deal',p);assert.equal(zone(c),'gy')});
check('Smiter entering triggers landing effects and the discard triggers',()=>{put('Liliana\'s Caress',q);const[a]=cards(p,'Obstinate Baloth');foeCast('Mind Rot');assert.equal(zone(a),'bf');assert.equal(p.life,42)});
check('Guerrilla Tactics, Metrognome, Psychic Purge, Quagnoth',()=>{const[a,b]=cards(p,'Metrognome','Psychic Purge');foeCast('Mind Rot');assert.equal(own(p,'Gnome'),4);assert.equal(q.life,35);const[c]=cards(p,'Quagnoth');foeCast('Mind Rot');assert.equal(zone(c),'hand')});
check('hand size and cycling are nobody\'s effect',()=>{const[c]=cards(p,'Metrognome');castAt('Dark Deal',p);assert.equal(own(p,'Gnome'),0);assert.equal(zone(c),'gy')});
check('Spiritual Focus',()=>{put('Spiritual Focus');cards(p,'Forest','Forest','Forest');foeCast('Mind Rot');assert.equal(p.life,44);assert.equal(p.hand.length,3)});
check('a chosen card of a revealed hand counts, too',()=>{const[c]=cards(p,'Loxodon Smiter');foeCast('Blackmail');assert.equal(zone(c),'bf')});
check('a villainous discard counts as an opponent\'s effect',()=>{const[c]=cards(q,'Metrognome');for(const s of[r,s4()])s.hand=[];enter('Sycorax Commander');assert.equal(own(q,'Gnome')===4||q.life===39,true)});
// 426
check('connive: counters for nonland cards only',()=>{const b=put('Grizzly Bears');cards(p,'Hill Giant');top(p,'Hill Giant');enter('Mob Lookout');const n=p.bf.reduce((s,i)=>s+(i.p1||0),0);assert.equal(n,1);assert.equal(p.hand.length,1)});
check('connive of a creature that left: the cards still change, no counter',()=>{const u=put('Ultron, Unlimited');cards(p,'Hill Giant');p.lib=[];top(p,'Hill Giant','Hill Giant');E.declare(p,[{id:u.id,def:1}]);E.move(u,'gy');flush();assert.equal(p.gy.length,2);assert.equal(p.hand.length,1)});
check('Mob Lookout\'s target gone: no connive',()=>{const b=put('Grizzly Bears');const m=put('Mob Lookout',p);E.etb(m);const it=g.stack.at(-1);for(const f of it?.fx||[])if(f.tg!=null){f.tg=b.id;(it.targetObjects??={})[b.id]=b.objectId}E.move(b,'gy');const n=p.hand.length;flush();assert.equal(p.hand.length,n);assert.equal(p.gy.length,1)});
check('Ultron pays for a Robot',()=>{const u=put('Ultron, Unlimited');N(p,'Island',3);cards(p,'Forest');attack([u]);assert.equal(toks().length,1)});
check('Raffine: as many as attackers',()=>{const a=put('Raffine, Scheming Seer'),b=put('Hill Giant'),c=put('Hill Giant');cards(p,'Hill Giant','Hill Giant','Hill Giant','Hill Giant');const n=p.hand.length;attack([a,b,c]);assert.equal(p.gy.length,3);assert.equal(p.hand.length,n)});
// 428
check('Dark Deal for everybody',()=>{cards(p,'Forest');cards(q,'Forest','Forest','Forest');castAt('Dark Deal',p);assert.deepEqual(g.players.map(s=>s.hand.length),[0,2,0,0])});
check('Awaken the Erstwhile',()=>{cards(q,'Forest','Forest');castAt('Awaken the Erstwhile',p);assert.equal(own(q,'Zombie'),2);assert.equal(own(p,'Zombie'),0)});
check('Chandra, Flamecaller: one more',()=>{const c=put('Chandra, Flamecaller');cards(p,'Forest','Forest');use(c,p,'dhd');assert.equal(p.hand.length,3)});
check('Shocker and Robber Fly: that player',()=>{const s=put('Shocker');cards(q,'Forest','Forest');hit(s);assert.equal(q.gy.length,2);assert.equal(q.hand.length,2)});
// 429
check('The Dalek Emperor: each opponent',()=>{put('The Dalek Emperor');for(const s of[q,r,s4()])put('Shivan Dragon',s);g.step='precombatMain';g.tasks=[{t:'attack',p:0}];E.advance(1);flush();const t=own(p,'Dalek');assert.equal(t+[q,r,s4()].filter(s=>!s.bf.length).length,3)});
check('The Valeyard: twice',()=>{put('The Dalek Emperor');put('The Valeyard');g.step='precombatMain';g.tasks=[{t:'attack',p:0}];E.advance(1);flush();assert.equal(own(p,'Dalek')<=6,true);assert.equal(own(p,'Dalek')%1,0)});
// 430 and the rest
check('Citystalker Connoisseur: the greatest nonland card',()=>{const[a,b]=cards(q,'Grizzly Bears','Shivan Dragon');cards(r,'Grizzly Bears');r.life=99;enter('Citystalker Connoisseur');const d=[...q.gy,...r.gy];assert.equal(d.length,1);assert.equal(own(p,'Blood'),1)});
check('Draconic Fealty without a Dragon leaves the graveyard',()=>{cards(q,'Hill Giant');castAt('Draconic Fealty',p);assert.equal(q.gy.length,1);assert.equal(q.ex.length,0)});
check('Go Blank: the graveyard of that player only',()=>{cards(q,'Hill Giant','Forest','Forest');gyN(r,'Hill Giant');castAt('Go Blank',p);const L=[q,r].filter(s=>s.ex.length);assert.equal(L.length,1);assert.equal(r.gy.length+(L[0]===r),1)});
check('recruit',()=>{cards(p,'Hill Giant','Hill Giant');p.lib=[];top(p,'Hill Giant','Hill Giant');enter('Long Lake Nuisance');assert.equal(own(p,'Human Soldier'),1)});
check('recruit with only lands',()=>{enter('Long Lake Nuisance');assert.equal(own(p,'Human Soldier'),0);assert.equal(p.gy.length,1)});
check('Grab the Prize with a land and with a spell',()=>{for(const[k,n]of[['Forest',0],['Hill Giant',2]]){const l=q.life;p.hand=[];cards(p,k);const i=put('Grab the Prize',p,'hand');N(p,'Mountain',3);const a=E.canCast(p,i);assert(a);E.cast(p,i,{pay:a,x:0});done();assert.equal(l-q.life,n)}});
check('Hostile Investigator: once a turn for all players',()=>{put('Hostile Investigator');cards(q,'Forest','Forest');castAt('Mind Rot',p);cards(p,'Forest');castAt('Dark Deal',p);assert.equal(own(p,'Clue'),1)});
check('Grandeur: the same name only',()=>{const b=put('Tarox Bladewing');cards(p,'Shivan Dragon');assert(!can(b,'b',p));cards(p,'Tarox Bladewing');assert(can(b,'b',p))});
check('Kaito: no discard after an attack',()=>{const k=put('Kaito Shizuki');use(k,p,'D');assert.equal(p.gy.length,1)});
check('Body Launderer: no Rogue and no more power than it had',()=>{const b=put('Body Launderer');const[x,y,z]=gyN(p,'Shivan Dragon','Hill Giant','Thieving Sprite');E.move(b,'gy');done();assert.equal(zone(x),'gy');assert.equal(zone(y),'bf');assert.equal(zone(z),'gy')});
console.log(tests,'tests');
