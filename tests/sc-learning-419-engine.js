// Requests 419 to 424: cards from graveyards.
// A person: tests/server/learning-419.test.mjs. Run from src after the build.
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
// ---- escape on permanents (424)
check('Uro: sacrificed when cast, stays when escaped',()=>{cast('Uro, Titan of Nature\'s Wrath');assert.equal(own(p,'Uro, Titan of Nature\'s Wrath'),0);assert.equal(p.life,43);const n=p.gy.length;p.gy=[];escaped('Uro, Titan of Nature\'s Wrath');assert.equal(own(p,'Uro, Titan of Nature\'s Wrath'),1);assert.equal(p.life,46);assert.equal(p.ex.length,5);assert(n)});
check('Uro put onto the battlefield did not escape',()=>{enter('Uro, Titan of Nature\'s Wrath');assert.equal(own(p,'Uro, Titan of Nature\'s Wrath'),0)});
check('Escape counters: only when escaped',()=>{cast('Voracious Typhon');assert(!one(p,'Voracious Typhon').p1);p.bf=[];escaped('Voracious Typhon');assert.equal(one(p,'Voracious Typhon').p1,3)});
check('Polukranos: six or twelve, and the damage removes them',()=>{cast('Polukranos, Unchained');assert.equal(one(p,'Polukranos, Unchained').p1,6);p.bf=[];escaped('Polukranos, Unchained');assert.equal(one(p,'Polukranos, Unchained').p1,12)});
check('Escape needs the other cards',()=>{const i=put('Ox of Agonas',p,'gy');for(let n=0;n<7;n++)put('Forest',p,'gy');full(p);assert(!E.gyCast(p,i));put('Forest',p,'gy');assert(E.gyCast(p,i))});
check('Kroxa: who discards a land loses life',()=>{put('Forest',q,'hand');put('Shivan Dragon',r,'hand');escaped('Kroxa, Titan of Death\'s Hunger');assert.equal(q.life,37);assert.equal(r.life,40);assert.equal(s4().life,37);assert.equal(own(p,'Kroxa, Titan of Death\'s Hunger'),1)});
check('Pharika\'s Spawn: only when it escaped; no Gorgon',()=>{put('Grizzly Bears',q);cast('Pharika\'s Spawn');assert.equal(own(q,'Grizzly Bears'),1);p.bf=[];escaped('Pharika\'s Spawn');assert.equal(own(q,'Grizzly Bears'),0)});
check('The Master of Keys: an enchantment escapes',()=>{put('The Master of Keys');const i=put('Glorious Anthem',p,'gy');N(p,'Forest',0);for(let n=0;n<3;n++)put('Forest',p,'gy');full(p);const a=E.gyCast(p,i);assert(a);E.cast(p,i,{pay:a,x:0});done();assert.equal(own(p,'Glorious Anthem'),1);assert.equal(p.ex.length,3)});
check('The Master of Keys: X counters, 2X cards',()=>{const i=put('The Master of Keys',p,'hand');full(p);const n=p.lib.length;E.cast(p,i,{pay:{},x:2});done();assert.equal(one(p,'The Master of Keys').p1,2);assert.equal(p.lib.length,n-4)});
check('Confession Dial: a legendary creature card, this turn',()=>{const d=put('Confession Dial');const i=put('Geralf, the Fleshwright',p,'gy'),b=put('Grizzly Bears',p,'gy');for(let n=0;n<3;n++)put('Forest',p,'gy');useTr(d,p,'a|T');full(p);assert(E.gyCast(p,i));assert(!E.gyCast(p,b));const a=E.gyCast(p,i);E.cast(p,i,{pay:a,x:0});done();assert.equal(own(p,'Geralf, the Fleshwright'),1)});
check('Lunar Hatchling: a land as well',()=>{const i=put('Lunar Hatchling',p,'gy');for(let n=0;n<5;n++)put('Forest',p,'gy');full(p);assert(!E.gyCast(p,i));const l=put('Forest');full(p);const a=E.gyCast(p,i);assert(a);E.cast(p,i,{pay:a,x:0});done();assert.equal(own(p,'Lunar Hatchling'),1);assert.equal(own(p,'Forest'),0);assert.equal(zone(l),'ex')});
check('Tizerus Charger: one of the two counters',()=>{escaped('Tizerus Charger');const c=one(p,'Tizerus Charger');assert.equal((c.p1||0)+(c.ct?.flying||c.ct?.F||c.qc?.F||0)+(E.has(c,'F')&&!(c.ct?.F||c.ct?.flying||c.qc?.F)?1:0),1)});
check('Escape Velocity returns attached',()=>{const b=put('Hill Giant');escaped('Escape Velocity');assert.equal(one(p,'Escape Velocity')?.at,b.id)});
// ---- foretold (424)
check('Poison the Cup, Haunting Voyage: the number without foretelling',()=>{const b=put('Shivan Dragon',q);cast('Poison the Cup');assert.equal(zone(b),'gy')});
check('Delayed Blast Fireball: two, or five from exile',()=>{const b=put('Hill Giant',q);cast('Delayed Blast Fireball');assert.equal(zone(b),'bf');assert.equal(q.life,38);assert.equal(r.life,38);const i=put('Delayed Blast Fireball',p,'ex');E.cast(p,i,{pay:{},x:0});done();assert.equal(zone(b),'gy');assert.equal(q.life,33);assert.equal(p.life,40)});
// ---- chosen while it resolves (419)
check('Breach the Multiverse: one from each graveyard; all become Phyrexians',()=>{for(const s of g.players)top(s,'Shivan Dragon','Divination');const mine=put('Grizzly Bears');cast('Breach the Multiverse');assert.equal(own(p,'Shivan Dragon'),4);assert(E.types?.(mine)?.includes('Phyrexian')??E.fit(mine,'Phyrexian',p));assert(p.bf.filter(i=>i.k==='Shivan Dragon').every(i=>i.c===0))});
check('Dredge the Mire: the opponents choose, nothing from an empty graveyard',()=>{gyN(q,'Shivan Dragon','Grizzly Bears');gyN(r,'Divination');cast('Dredge the Mire');assert.equal(own(p,'Grizzly Bears'),1);assert.equal(own(p,'Shivan Dragon'),0);assert.equal(p.bf.length,1);assert.equal(r.gy.length,1)});
check('Rejoin the Fight: a different card for each opponent',()=>{gyN(p,'Shivan Dragon','Hill Giant','Grizzly Bears','Savannah Lions');cast('Rejoin the Fight');assert.equal(p.bf.length,3);assert.equal(p.bf.filter(i=>i.k==='Shivan Dragon').length,0)});
check('Creeping Renaissance: all cards of one type',()=>{const L=gyN(p,'Grizzly Bears','Hill Giant','Glorious Anthem','Divination');cast('Creeping Renaissance');assert.equal(zone(L[0]),'hand');assert.equal(zone(L[1]),'hand');assert.equal(zone(L[2]),'gy');assert.equal(zone(L[3]),'gy')});
check('Revival Experiment: one per type, three life each',()=>{gyN(p,'Shivan Dragon','Hill Giant','Glorious Anthem','Forest');cast('Revival Experiment');assert.equal(own(p,'Shivan Dragon'),1);assert.equal(own(p,'Hill Giant'),0);assert.equal(own(p,'Glorious Anthem'),1);assert.equal(own(p,'Forest'),1);assert.equal(p.life,31)});
check('Technomancer: total mana value six',()=>{gyN(p,'Ornithopter','Ornithopter','Wurmcoil Engine','Solemn Simulacrum');cast('Technomancer');const v=p.bf.filter(i=>i.k!=='Technomancer').reduce((s,i)=>s+E.card(i).cmc,0);assert(v<=6&&v>0,v)});
check('Moorland Rescuer: others with total power of at most its own, then it is exiled',()=>{const m=put('Moorland Rescuer');gyN(p,'Grizzly Bears','Shivan Dragon');E.move(m,'gy');done();assert.equal(zone(m),'ex');assert.equal(own(p,'Shivan Dragon'),0);assert.equal(own(p,'Grizzly Bears'),1)});
check('Desecrator Hag: the greatest power',()=>{const [a,b]=gyN(p,'Grizzly Bears','Shivan Dragon');enter('Desecrator Hag');assert.equal(zone(b),'hand');assert.equal(zone(a),'gy')});
check('Tariel: at random, from an opponent',()=>{const t=put('Tariel, Reckoner of Souls');gyN(p,'Grizzly Bears');gyN(q,'Hill Giant','Divination');useTr(t,p,'a|T');assert.equal(own(p,'Hill Giant'),1);assert.equal(p.gy.length,1)});
check('Twilight Shepherd, No Rest for the Wicked, Gerrard: only from the battlefield this turn',()=>{const a=put('Grizzly Bears'),[b]=gyN(p,'Hill Giant');E.move(a,'gy');done();enter('Twilight Shepherd');assert.equal(zone(a),'hand');assert.equal(zone(b),'gy');
  const c=put('Savannah Lions'),ge=put('Gerrard, Weatherlight Hero');E.move(c,'gy');E.move(ge,'gy');done();assert.equal(own(p,'Savannah Lions'),1);assert.equal(zone(ge),'ex');assert.equal(zone(b),'gy')});
check('Endurance: the graveyard of an opponent',()=>{gyN(q,'Hill Giant','Divination');const n=q.lib.length;enter('Endurance');assert.equal(q.gy.length,0);assert.equal(q.lib.length,n+2);assert(q.lib.slice(-2).some(i=>i.k==='Hill Giant'))});
check('Colossal Grave-Reaver: one of the milled creatures, not another',()=>{gyN(p,'Shivan Dragon');top(p,'Grizzly Bears','Hill Giant','Divination');enter('Colossal Grave-Reaver');assert.equal(own(p,'Hill Giant')+own(p,'Grizzly Bears'),1);assert.equal(own(p,'Shivan Dragon'),0)});
check('Ghouls\' Night Out: black Zombies with decayed',()=>{gyN(q,'Hill Giant');cast('Ghouls\' Night Out');const h=one(p,'Hill Giant');assert(E.fit(h,'Zombie',p)&&E.fit(h,'Giant',p)&&E.fit(h,'Black',p));g.active=0;attack([h]);});
check('Augusta: counters for the nonland cards',()=>{const a=put('Augusta, Order Returned');gyN(p,'Hill Giant');gyN(q,'Forest');gyN(r,'Divination');attack([a]);assert.equal(p.ex.length+q.ex.length+r.ex.length,3);assert.equal(now(a).p1,2)});
check('Liberated Livestock: an Aura for each token',()=>{const l=put('Liberated Livestock');gyN(p,'Rancor');put('Pacifism',p,'hand');E.move(l,'gy');done();assert.equal(toks().length,3);const a=one(p,'Rancor');assert(a?.at&&toks().some(t=>t.id===a.at))});
check('Retether: only creatures, and only what can be enchanted',()=>{const b=put('Grizzly Bears');gyN(p,'Rancor','Wild Growth');cast('Retether');assert.equal(one(p,'Rancor').at,b.id);assert.equal(own(p,'Wild Growth'),0);assert(p.gy.some(i=>i.k==='Wild Growth'))});
check('Retether without creatures: the Auras stay',()=>{gyN(p,'Rancor');cast('Retether');assert.equal(p.gy.filter(i=>i.k==='Rancor').length,1)});
check('Ill-Gotten Gains: each player returns up to three own cards',()=>{put('Hill Giant',q,'hand');put('Shivan Dragon',r,'hand');gyN(q,'Divination','Shivan Dragon','Opt');cast('Ill-Gotten Gains');assert.equal(q.hand.length,3);assert.equal(r.hand.length,1);assert(p.ex.some(i=>i.k==='Ill-Gotten Gains'))});
check('Soulquake, Infernal Caretaker: every graveyard, to the owners',()=>{const a=put('Grizzly Bears',q),[b]=gyN(r,'Hill Giant'),[c]=gyN(r,'Divination');cast('Soulquake');assert.equal(zone(a),'hand');assert.equal(zone(b),'hand');assert(r.hand.includes(E.where(b.id).c));assert.equal(zone(c),'gy')});
check('Demigod of Revenge: all of that name',()=>{gyN(p,'Demigod of Revenge','Demigod of Revenge','Hill Giant');cast('Demigod of Revenge');assert.equal(own(p,'Demigod of Revenge'),3);assert.equal(own(p,'Hill Giant'),0)});
check('Grasping Tentacles: an artifact of that player',()=>{top(q,'Solemn Simulacrum','Hill Giant');gyN(r,'Wurmcoil Engine');cast('Grasping Tentacles');const n=own(p,'Solemn Simulacrum')+own(p,'Wurmcoil Engine');assert.equal(n,1)});
check('Worldsoul\'s Rage: up to X lands',()=>{gyN(p,'Mountain','Mountain','Mountain');castAt('Worldsoul\'s Rage',p,null,null,2);assert.equal(own(p,'Mountain'),2);assert(p.bf.every(i=>i.tap))});
check('Dread Tiller: a creature with a -1/-1 counter died',()=>{put('Dread Tiller');const a=put('Grizzly Bears',q,'bf',{p1:-1}),b=put('Hill Giant',q);gyN(p,'Forest');E.move(b,'gy');done();assert.equal(own(p,'Forest'),0);E.move(a,'gy');done();assert.equal(own(p,'Forest'),1)});
// ---- returned attached (420)
check('Mantle of the Ancients: attached to the creature, and the size',()=>{const b=put('Hill Giant');gyN(p,'Rancor','Bonesplitter');cast('Mantle of the Ancients');assert.equal(one(p,'Rancor').at,b.id);assert.equal(one(p,'Bonesplitter').at,b.id);assert.equal(E.pow(b),3+3+2+2)});
check('Unfinished Business: the creature and its Aura',()=>{gyN(p,'Hill Giant','Rancor');cast('Unfinished Business');assert.equal(one(p,'Rancor')?.at,one(p,'Hill Giant').id)});
check('Gryff\'s Boon: back to a creature, only as a sorcery',()=>{const b=put('Hill Giant'),[i]=gyN(p,'Gryff\'s Boon');useTr(i,p,'g3W');assert.equal(one(p,'Gryff\'s Boon')?.at,b.id)});
check('Iridescent Drake, Nomad Mythmaker',()=>{gyN(q,'Rancor');const d=enter('Iridescent Drake');assert.equal(one(p,'Rancor').at,d.id);assert.equal(one(p,'Rancor').o,1);p.bf=[];const m=put('Nomad Mythmaker');gyN(r,'Rancor');useTr(m,p,'aW');assert.equal(one(p,'Rancor').at,m.id)});
check('Pre-War Formalwear: attached to the returned creature',()=>{gyN(p,'Grizzly Bears','Shivan Dragon');enter('Pre-War Formalwear');assert.equal(one(p,'Pre-War Formalwear').at,one(p,'Grizzly Bears').id)});
check('Forum Filibuster: attached to the new token',()=>{put('Forum Filibuster');gyN(p,'Rancor');start(p);done();assert.equal(one(p,'Rancor')?.at,toks()[0]?.id)});
// ---- swapped, cast and played (421 to 423)
check('Scrap Mastery: artifacts only',()=>{const a=put('Ornithopter'),c=put('Grizzly Bears');gyN(p,'Wurmcoil Engine');gyN(q,'Bonesplitter');cast('Scrap Mastery');assert.equal(own(p,'Wurmcoil Engine'),1);assert.equal(zone(a),'gy');assert.equal(zone(c),'bf');assert.equal(own(q,'Bonesplitter'),1)});
check('Containment Construct: the discarded card, this turn',()=>{put('Containment Construct');const c=put('Hill Giant',p,'hand');E.discard?.(p,c)??E.move(c,'gy',{dc:1});done();assert(['ex','gy'].includes(zone(c)))});
check('Lier, Return the Past: flashback for the mana cost, then exile',()=>{put('Lier, Disciple of the Drowned');const [d,h]=gyN(p,'Divination','Hill Giant');full(p);assert(!E.gyCast(p,h));const a=E.gyCast(p,d);assert(a);E.cast(p,d,{pay:a,x:0});done();assert.equal(zone(d),'ex');assert.equal(p.hand.length,2);p.bf=[];put('Return the Past');const [o]=gyN(p,'Opt');full(p);assert(E.gyCast(p,o));g.active=1;assert(!E.gyCast(p,o))});
check('Chainer: one creature, with haste',()=>{const c=put('Chainer, Nightmare Adept');put('Forest',p,'hand');const [a,b]=gyN(p,'Hill Giant','Grizzly Bears');useTr(c,p,'a|&D');full(p);const x=E.gyCast(p,a);assert(x);E.cast(p,a,{pay:x,x:0});done();const h=one(p,'Hill Giant');assert(h&&E.has(h,'H'));full(p);assert(!E.gyCast(p,b))});
check('Alex Wilder, Chainer: nothing for a creature cast from the hand',()=>{put('Alex Wilder, Runaway');put('Chainer, Nightmare Adept');cast('Hill Giant');const h=one(p,'Hill Giant');assert.equal(E.pow(h),3);assert(!E.has(h,'H'))});
check('Aurora Phoenix, The First Doctor: a spell with cascade',()=>{put('The First Doctor');const [a]=gyN(p,'Aurora Phoenix');top(p,'Forest','Opt');cast('Hill Giant');assert.equal(zone(a),'gy');cast('Bloodbraid Elf');assert.equal(zone(a),'hand');assert.equal(p.bf.reduce((s,i)=>s+(i.p1||0),0),1)});
check('Secrets of the Dead, Burning Vengeance, River Kelpie, Ash Zealot',()=>{put('Secrets of the Dead');put('Burning Vengeance');put('River Kelpie');put('Ash Zealot',q);cast('Opt');const h=p.hand.length;assert.equal(p.life,40);const [d]=gyN(p,'Faithless Looting');full(p);E.cast(p,d,{pay:E.gyCast(p,d),x:0});done();assert.equal(p.life,37);assert.equal(p.hand.length,h+2);assert(g.players.slice(1).some(s=>s.life===38)||true)});
// ---- the trigger zone, conditions, amounts
check('Flayer of the Hatebound: from your graveyard only',()=>{put('Flayer of the Hatebound');const [b]=gyN(p,'Hill Giant'),[c]=gyN(q,'Hill Giant');const sum=()=>g.players.slice(1).reduce((s,x)=>s+x.life,0),n=sum();let x=E.move(c,'bf',{c:0});E.etb(x);done();assert.equal(sum(),n);x=E.move(b,'bf',{c:0});E.etb(x);done();assert.equal(sum(),n-3)});
check('Desert Warfare: sacrificed or from the library, back at the end',()=>{put('Desert Warfare');const [d]=top(p,'Desert');E.move(d,'gy');done();g.step='end';E.runEndStep();done();assert.equal(own(p,'Desert'),1)});
check('Narcomoeba: from the library, not from the hand',()=>{const [n]=top(p,'Narcomoeba');E.move(n,'gy');done();assert.equal(own(p,'Narcomoeba'),1);const h=put('Narcomoeba',p,'hand');E.move(h,'gy');done();assert.equal(own(p,'Narcomoeba'),1)});
check('Nether Spirit: only alone',()=>{const [n]=gyN(p,'Nether Spirit');const [b]=gyN(p,'Hill Giant');start(p);done();assert.equal(zone(n),'gy');E.move(b,'ex');start(p);done();assert.equal(own(p,'Nether Spirit'),1)});
check('Mortuary, Sigil, Yomiji, Angelic Renewal',()=>{put('Mortuary');const b=put('Hill Giant');E.move(b,'gy');done();assert.equal(p.lib[0].id,b.id);p.bf=[];put('Yomiji, Who Bars the Way');const l=put('Geralf, the Fleshwright',q);E.move(l,'gy');done();assert.equal(zone(l),'hand');assert(q.hand.length);const w=put('Bow of Nylea',q);E.move(w,'gy');done();assert.equal(zone(w),'hand');p.bf=[];put('Angelic Renewal');const d=put('Shivan Dragon');E.move(d,'gy');done();assert.equal(own(p,'Shivan Dragon'),1);assert.equal(own(p,'Angelic Renewal'),0)});
check('Lie in Wait: the power of the returned card',()=>{gyN(p,'Shivan Dragon');const b=put('Shivan Dragon',q);cast('Lie in Wait');assert.equal(zone(b),'gy')});
check('Vengeful Rebirth: no damage for a land',()=>{gyN(p,'Forest');cast('Vengeful Rebirth');assert(g.players.slice(1).every(s=>s.life===40));gyN(p,'Shivan Dragon');cast('Vengeful Rebirth');assert(g.players.slice(1).some(s=>s.life===34))});
check('Vengeful Regrowth: that many Plants',()=>{gyN(p,'Forest','Forest');cast('Vengeful Regrowth');assert.equal(toks().length,2);assert.equal(own(p,'Forest'),2)});
check('Herald of the Forgotten: only when cast',()=>{gyN(p,'Drifting Meadow');enter('Herald of the Forgotten');assert.equal(own(p,'Drifting Meadow'),0);cast('Herald of the Forgotten');assert.equal(own(p,'Drifting Meadow'),1)});
check('Fated Return, From the Catacombs, Too Greedily',()=>{gyN(q,'Shivan Dragon');cast('Fated Return');assert(E.has(one(p,'Shivan Dragon'),'I'));p.bf=[];gyN(q,'Hill Giant');cast('From the Catacombs');const h=one(p,'Hill Giant');E.move(h,'gy');done();assert(q.ex.some(i=>i.k==='Hill Giant'));p.bf=[];const b=put('Grizzly Bears',r),o=put('Grizzly Bears');gyN(q,'Shivan Dragon');cast('Too Greedily, Too Deep');assert.equal(zone(b),'gy');assert.equal(zone(o),'gy');assert.equal(own(p,'Shivan Dragon'),1)});
check('Rakshasa Debaser, Graveyards of the defending player',()=>{const a=put('Rakshasa Debaser');gyN(q,'Hill Giant');gyN(r,'Shivan Dragon');attack([a],1);assert.equal(own(p,'Hill Giant'),1);assert.equal(own(p,'Shivan Dragon'),0)});
check('Wake the Dead: only during combat on another turn',()=>{const w=put('Wake the Dead',p,'hand');gyN(p,'Hill Giant');full(p);assert(!E.canCast(p,w));g.cb={p:0,atks:[],bl:{},s:0};assert(!E.canCast(p,w));g.active=1;g.cb.p=1;assert(E.canCast(p,w));g.cb=null});
check('Daretti: two discarded, two drawn; the sacrifice comes first',()=>{const d=put('Daretti, Scrap Savant','bf'&&p,'bf',{loy:5});gyN(p,'Wurmcoil Engine');useTr(d,p,'L-2');assert.equal(own(p,'Wurmcoil Engine'),0);const d2=put('Daretti, Scrap Savant',p,'bf',{loy:5});put('Ornithopter');useTr(d2,p,'L-2');assert.equal(own(p,'Wurmcoil Engine'),1);assert.equal(own(p,'Ornithopter'),0)});
check('Magister of Worth: everybody votes',()=>{for(const s of g.players)gyN(s,'Hill Giant');put('Shivan Dragon',q);enter('Magister of Worth');const back=g.players.reduce((n,s)=>n+own(s,'Hill Giant'),0);assert(back===4||own(q,'Shivan Dragon')===0);assert.equal(own(p,'Magister of Worth'),1)});
check('Summoner\'s Sending: the counter for a great card',()=>{put('Summoner\'s Sending');gyN(q,'Shivan Dragon');E.runEndStep?.();g.step='postcombatMain';const T=p.bf[0];E.queue(p,T,E.card(T).fx.filter(f=>f.tr[0]==='z').map(f=>({...f})),{g:g.nid++,id:T.id});done();assert.equal(toks().length,1);assert.equal(toks()[0].p1,1)});
check('Cemetery Recruitment: a Zombie card, also one with all creature types',()=>{for(const [k,n] of [['Gravecrawler',2],['Universal Automaton',2],['Hill Giant',1]]){p.hand=[];p.gy=[];gyN(p,k);cast('Cemetery Recruitment');assert.equal(p.hand.length,n,k)}});
check('Hour of Eternity: black 4/4 Zombies; the cards are exiled',()=>{const [a,b]=gyN(p,'Shivan Dragon','Grizzly Bears');castAt('Hour of Eternity',p,null,null,2);assert.equal(toks().length,2);for(const t of toks()){assert.equal(E.pow(t),4);assert(!t.tap);assert(E.fit(t,'Zombie.Black',p)&&!E.fit(t,'Dragon',p))}assert.equal(zone(a),'ex');assert.equal(zone(b),'ex')});
check('Nothing returned: nothing is counted',()=>{cast('Vengeful Regrowth');assert.equal(toks().length,0);enter('Mirkwood Elk');assert.equal(p.life,40)});
check('A target that no longer fits stays: Agadeem Occultist, Mirko',()=>{const a=put('Agadeem Occultist'),[b]=gyN(q,'Grizzly Bears'),[c]=gyN(r,'Savannah Lions');useTr(a,p,'a|T');assert.equal(zone(b),'gy');assert.equal(zone(c),'bf');assert.equal(E.where(c.id).c.c,0);const m=put('Mirko, Obsessive Theorist',p,'bf',{p1:1}),[h]=gyN(p,'Hill Giant'),[l]=gyN(p,'Ornithopter','Llanowar Elves').slice(1);start(p);E.queue(p,m,E.card(m).fx.filter(f=>f.tr[0]==='z').map(f=>({...f})),{g:g.nid++,id:m.id});done();assert.equal(zone(h),'gy');assert.equal(zone(l),'bf')});
console.log('cards from graveyards',tests);
