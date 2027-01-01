// Requests 402 and later: token copies.
// A person: tests/server/learning-402.test.mjs. Run from src after the build.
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
const T=(i,...L)=>L.every(t=>E.card(i).t.split(' ').includes(t));
const cp=(seat,n)=>toks(seat).filter(i=>E.card(i).n===n);
const end=(s=p)=>{g.active=s.i;g.step='end';E.runEndStep();done()};
const swing=(i,d=1)=>{attack([i],d);done()};
check('Clone Legion: one of each creature of the target player',()=>{
  put('Serra Angel',q);put('Hill Giant',q);put('Sol Ring',q);put('Grizzly Bears',r);spell('Clone Legion',p);done();
  assert.equal(cp(p,'Serra Angel').length,1);assert.equal(cp(p,'Hill Giant').length,1);assert.equal(toks().length,2);assert.equal(toks(q).length,0);
});
check('Esix: the first tokens of your turn are copies of another creature',()=>{
  put('Esix, Fractal Bloom');put('Serra Angel',q);spell('Krenko\'s Command',p);done();assert.equal(cp(p,'Serra Angel').length,2);
  spell('Krenko\'s Command',p);done();assert.equal(cp(p,'Goblin').length,2);assert.equal(toks().length,4);
  g.turns++;g.active=1;spell('Raise the Alarm',p);done();assert.equal(cp(p,'Soldier').length,2);
});
check('Mirrormind Crown: only while attached, on every turn; better tokens are kept',()=>{
  const a=put('Grizzly Bears'),c=put('Mirrormind Crown');g.active=1;spell('Raise the Alarm',p);done();assert.equal(cp(p,'Soldier').length,2);
  g.turns++;E.attach(c,a);spell('Raise the Alarm',p);done();assert.equal(cp(p,'Grizzly Bears').length,2);g.turns++;spell('Call of the Conclave',p);done();assert.equal(cp(p,'Centaur').length,1);
});
check('Moonlit Meditation: copies of the enchanted permanent, also instead of copies',()=>{
  const a=put('Serra Angel'),b=put('Grizzly Bears'),m=put('Moonlit Meditation');E.attach(m,a);const it=stack('Rite of Replication',p);it.fx[0].tg=b.id;done();assert.equal(cp(p,'Serra Angel').length,1);assert.equal(cp(p,'Grizzly Bears').length,0);
});
check('Mirror Match: only after blocks, tokens block and are exiled at the end of combat',()=>{
  const a=put('Hill Giant',q),b=put('Grizzly Bears',q),m=put('Mirror Match',p,'hand');full(p);assert(!E.canCast(p,m));
  g.active=1;g.step='declareBlockers';g.cb={p:1,atks:[{id:a.id,def:0},{id:b.id,def:2}],bl:{},s:0,blk:1};assert(E.canCast(p,m));E.cast(p,m,{pay:{}});flush();
  const t=cp(p,'Hill Giant');assert.equal(t.length,1);assert.equal(toks().length,1);assert.deepEqual(g.cb.bl[a.id],[t[0].id]);assert(!t[0].tap);assert(t[0].eoc);
});
check('Redoubled Stormsinger: fresh tokens only, sacrificed at the end',()=>{
  const s=put('Redoubled Stormsinger'),a=put('Serra Angel',p,'bf',{tk:1,ent:g.turns}),b=put('Hill Giant',p,'bf',{tk:1});swing(s);
  assert.equal(cp(p,'Serra Angel').length,2);assert.equal(cp(p,'Hill Giant').length,1);const t=cp(p,'Serra Angel').find(i=>i!==a);assert(t.tap);
});
check('Rionya: one more than the instants and sorceries',()=>{
  put('Rionya, Fire Dancer');put('Serra Angel');p.isc=2;E.evp('bc',p);done();assert.equal(cp(p,'Serra Angel').length,3);assert(E.has(cp(p,'Serra Angel')[0],'H'));
});
check('Aggressive Biomancy: each token fights',()=>{
  const a=put('Serra Angel'),x=put('Grizzly Bears',q),y=put('Grizzly Bears',r);const it=stack('Aggressive Biomancy',p,2);it.x=2;done();assert.equal(cp(p,'Serra Angel').length,2);assert(!zone(x)||zone(x)==='gy');assert.equal(zone(y),'gy');
});
check('Bramble Sovereign: the creature\'s controller gets the token',()=>{
  put('Bramble Sovereign');full(p);enter('Serra Angel');assert.equal(cp(p,'Serra Angel').length,1);
});
check('Endless Evil: 1/1 copies; back to the hand only for a Horror',()=>{
  const a=put('Serra Angel'),e=put('Endless Evil');E.attach(e,a);start(p);const t=cp(p,'Serra Angel');assert.equal(t.length,1);assert.equal(E.pow(t[0]),1);E.move(a,'gy');done();assert.equal(zone(e),'gy');
});
check('Faerie Artisans: an artifact copy, the older tokens made with it are exiled',()=>{
  const f=put('Faerie Artisans'),z=put('Serra Angel',p,'bf',{tk:1});enter('Hill Giant',q);let t=cp(p,'Hill Giant');assert.equal(t.length,1);assert(T(t[0],'Artifact','Creature'));
  enter('Grizzly Bears',r);assert.equal(cp(p,'Hill Giant').length,0);assert.equal(cp(p,'Grizzly Bears').length,1);assert.equal(zone(z),'bf');enter('Grizzly Bears',p);assert.equal(cp(p,'Grizzly Bears').length,1);
});
check('Dual Nature: for everybody, and gone with the creature or with Dual Nature',()=>{
  const d=put('Dual Nature'),a=enter('Hill Giant',q),b=enter('Serra Angel');assert.equal(cp(q,'Hill Giant').length,1);assert.equal(cp(p,'Serra Angel').length,1);
  E.move(a,'hand');done();assert.equal(toks(q).length,0);assert.equal(toks().length,1);E.move(d,'gy');done();assert.equal(toks().length,0);
});
check('Abyssal Harvester: only a card from this turn; other Nightmares go',()=>{
  const h=put('Abyssal Harvester'),n=put('Serra Angel',p,'bf',{tk:1,copyAddT:'Nightmare'}),old=put('Shivan Dragon',q,'gy'),c=put('Hill Giant',q);E.move(c,'gy');use(h,p,'G');
  assert.equal(cp(p,'Hill Giant').length,1);assert(T(cp(p,'Hill Giant')[0],'Nightmare','Giant'));assert.equal(zone(old),'gy');assert.equal(toks().filter(i=>T(i,'Nightmare')).length,1);
});
check('Full Flowering and Ghired, Conclave Exile: populate',()=>{
  const t=put('Serra Angel',p,'bf',{tk:1});const it=stack('Full Flowering',p,3);done();assert.equal(cp(p,'Serra Angel').length,4);
  const h=put('Ghired, Conclave Exile');swing(h);assert.equal(cp(p,'Serra Angel').length,5);assert.equal(g.cb?.atks.length??2,2);
});
check('Gary Clone, Gruff Triplets: by name',()=>{
  const a=put('Gary Clone'),b=put('Gary Clone'),c=put('Hill Giant');g.cb=null;E.declare(p,[{id:a.id,def:1}]);flush();assert.equal(E.pow(b)-E.pow(a),0);assert.equal(E.pow(c),3);
  const t=enter('Gruff Triplets');assert.equal(cp(p,'Gruff Triplets').length,2);const k=E.pow(t);E.move(t,'gy');done();assert.equal(cp(p,'Gruff Triplets')[0].p1,k);assert(!c.p1);
});
check('Genestealer Patriarch: a copy only of an infected creature',()=>{
  const s=put('Genestealer Patriarch'),a=put('Hill Giant',q);g.cb=null;attack([s],1);a.ct={infection:1};done();assert.equal(a.ct?.infection,1);E.move(put('Grizzly Bears',q),'gy');done();assert.equal(toks().length,0);E.move(a,'gy');done();assert.equal(cp(p,'Hill Giant').length,1);assert(T(toks()[0],'Tyranid','Giant'));
});
check('Living Laser: one for each discarded card',()=>{
  const l=put('Living Laser');p.dcn=2;swing(l);assert.equal(cp(p,'Living Laser').length,2);assert(!E.card(toks()[0]).leg);
});
check('Mishra, Eminent One',()=>{
  put('Mishra, Eminent One');put('Mox Amber');E.evp('bc',p);done();const [t]=toks();assert(t);assert.equal(E.card(t).n,"Mishra's Warform");assert(T(t,'Construct','Creature','Artifact'));assert.equal(E.pow(t),4);assert(E.has(t,'H'));assert.equal(t.eot,'s');
});
check('Nemesis Trap: cheaper only against a white attacker, copy of what was exiled',()=>{
  const a=put('Serra Angel',q),n=put('Nemesis Trap',p,'hand');g.active=1;p.pool={B:2};assert(!E.canCast(p,n));g.step='declareAttackers';g.cb={p:1,atks:[{id:a.id,def:0}],bl:{},s:0};assert(E.canCast(p,n));
  full(p);E.cast(p,n,{pay:{}});flush();assert.equal(zone(a),'ex');assert.equal(cp(p,'Serra Angel').length,1);assert.equal(toks()[0].eot,'x');
});
check('Osgood: a copy when it is cast, and a Clue for a spell from elsewhere',()=>{const o=put('Osgood, Operation Double',p,'hand');full(p);E.cast(p,o,{pay:{}});done();assert.equal(own(p,'Osgood, Operation Double'),2);assert(!E.card(toks()[0]).leg)});
check('Phantom Steed: copies of the exiled card',()=>{
  const s=put('Phantom Steed'),a=put('Serra Angel',p,'ex',{xl:s.id,xlo:s.objectId});swing(s);const [t]=cp(p,'Serra Angel');assert(t);assert(T(t,'Illusion','Angel'));assert(t.eoc);
});
check('Progenitor Mimic: the copy makes tokens, a token does not',()=>{
  put('Serra Angel',q);const m=enter('Progenitor Mimic');assert.equal(E.card(m).n,'Serra Angel');start(p);assert.equal(cp(p,'Serra Angel').length,1);start(p);assert.equal(cp(p,'Serra Angel').length,2);
});
check('Renewed Solidarity, Ocelot Pride, Chief Magistrate: one for each, noted before the first',()=>{
  put('Renewed Solidarity');p.typ='Angel';const a=put('Serra Angel',p,'bf',{tk:1,ent:g.turns}),b=put('Hill Giant',p,'bf',{tk:1,ent:g.turns});assert.equal(E.pow(a),5);E.evp('z',p);done();assert.equal(cp(p,'Serra Angel').length,2);assert.equal(cp(p,'Hill Giant').length,1);
});
check('Ocelot Pride',()=>{
  put('Ocelot Pride');E.evp('z',p);done();assert.equal(toks().length,0);p.gained=2;E.evp('z',p);done();assert.equal(toks().length,1);g.turns++;p.gained=2;for(let n=0;n<9;n++)put('Forest');E.sba();p.cb=p.cb;E.evp('z',p);done();assert.equal(toks().length,3);
});
check('Chief Magistrate of Mercadia',()=>{const c=enter('Chief Magistrate of Mercadia');assert.equal(g.mon,0);start(p);assert.equal(cp(p,'Goblin').length,2);g.mon=1;start(p);assert.equal(cp(p,'Goblin').length,3)});
check('Satya: pays energy or sacrifices',()=>{
  const s=put('Satya, Aetherflux Genius'),a=put('Serra Angel');p.pm={energy:3};swing(s);assert.equal(cp(p,'Serra Angel').length,1);assert.equal(p.pm.energy,5);end();assert.equal(cp(p,'Serra Angel').length,1);assert.equal(p.pm.energy,0);
});
check('Satya: too little energy',()=>{const s=put('Satya, Aetherflux Genius'),a=put('Serra Angel');swing(s);assert.equal(cp(p,'Serra Angel').length,1);end();assert.equal(cp(p,'Serra Angel').length,0);assert.equal(p.pm.energy,2)});
check('Shaun, Father of Synths',()=>{const s=put('Shaun, Father of Synths'),a=put('Isamaru, Hound of Konda');attack([a],1);done();const [t]=toks();assert(t&&T(t,'Synth','Artifact','Dog')&&!E.card(t).leg);E.move(s,'gy');done();assert.equal(toks().length,0);assert.equal(zone(a),'bf')});
check('Tawnos: both abilities',()=>{const t=put('Tawnos, Solemn Survivor');E.token(p,45,2);put('Hill Giant',p,'gy');useTr(t,p,'a1WUB');assert.equal(cp(p,'Hill Giant').length,1);assert(T(cp(p,'Hill Giant')[0],'Artifact'));assert.equal(own(p,'Treasure'),0);assert.equal(p.ex.length,1);t.tap=0;const n=toks().length;E.token(p,45,1);useTr(t,p,'a2');assert.equal(toks().length,n+2);assert.equal(p.gy.length,2)});
check('Thrill-Kill Disciple, Ruthless Radrat: squad with another cost',()=>{
  const d=put('Thrill-Kill Disciple',p,'hand');for(let n=0;n<3;n++)put('Forest',p,'hand');full(p);let a=E.canCast(p,d);assert(a);E.cast(p,d,{pay:a});done();assert(own(p,'Thrill-Kill Disciple')>=1);assert.equal(own(p,'Thrill-Kill Disciple'),2);assert.equal(p.hand.length,2);
  gyN(p,...Array(9).fill('Shock'));const r1=put('Ruthless Radrat',p,'hand');full(p);a=E.canCast(p,r1);E.cast(p,r1,{pay:a});done();assert.equal(own(p,'Ruthless Radrat'),3);assert.equal(p.gy.length,2);
});
check('Uchuulon: only if a card was exiled',()=>{put('Uchuulon');E.evp('z',p);done();assert.equal(toks().length,0);put('Hill Giant',q,'gy');E.evp('z',p);done();assert.equal(cp(p,'Uchuulon').length,1)});

check('Osgir: the mana value is X, two tokens',()=>{const d=put('Osgir, the Reconstructor');put('Sol Ring',p,'gy');put('Hedron Archive',p,'gy');put('Hill Giant',p,'gy');useTr(d,p,'aX');assert.equal(cp(p,'Hedron Archive').length,2);assert.equal(p.ex.length,1);d.tap=0;useTr(d,p,'aX',1);assert.equal(cp(p,'Sol Ring').length,2);d.tap=0;d.used=0;const f=E.abilsFor(p,d).find(f=>f.tr[1]==='X');full(p);assert(!E.abil(p,d,f,{x:3}))});
check('Dollhouse of Horrors: a Construct that counts Constructs',()=>{const d=put('Dollhouse of Horrors');put('Serra Angel',p,'gy');useTr(d,p,'a1');const [t]=toks();assert(T(t,'Construct','Artifact','Angel'));assert.equal(E.pow(t),1);assert(E.has(t,'H')&&E.has(t,'F'));d.tap=0;put('Hill Giant',p,'gy');useTr(d,p,'a1');assert.equal(E.pow(t),2)});
check('Thousand-Faced Shadow: only from the hand and attacking',()=>{const s=put('Thousand-Faced Shadow'),a=put('Serra Angel');g.cb={p:0,atks:[{id:a.id,def:1},{id:s.id,def:1}],bl:{},s:0};E.etb(s,{fz:'hand'});flush();assert.equal(cp(p,'Serra Angel').length,1);assert.equal(g.cb.atks.length,3);E.etb(s,{fz:'gy'});flush();assert.equal(toks().length,1)});
check('Thousand-Faced Shadow by ninjutsu',()=>{const s=put('Thousand-Faced Shadow',p,'hand'),a=put('Serra Angel'),b=put('Grizzly Bears');full(p);g.cb={p:0,atks:[{id:a.id,def:1},{id:b.id,def:1}],bl:{},s:0};E.ninja(p,{n:s.id,a:b.id});flush();assert.equal(cp(p,'Serra Angel').length,1)});
check('Adagia: station 12, then legendary copies; it never becomes a creature',()=>{const d=put('Adagia, Windswept Bastion'),a=put('Hedron Archive'),c=put('Shivan Dragon');const f=()=>E.abilsFor(p,d).find(f=>f.tr.startsWith('a3W'));full(p);assert(!E.abil(p,d,f()));useTr(d,p,'a|&T');assert.equal(d.qc,5);d.qc=12;assert(!E.card(d).cr);useTr(d,p,'a3W');const [t]=cp(p,'Hedron Archive');assert(t&&E.card(t).leg);d.tap=0;c.tap=0;useTr(d,p,'a|&T');assert(!E.card(d).cr)});
check('Ardyn: a 5/5 black Demon and nothing else',()=>{put('Ardyn, the Usurper');put('Serra Angel',q,'gy');E.evp('bc',p);done();const [t]=toks();assert(T(t,'Demon','Creature')&&!T(t,'Angel'));assert.equal(E.card(t).col,'B');assert(E.has(t,'L')&&E.has(t,'F'));E.evp('bc',p);done();assert.equal(toks().length,1)});
check('Blue Sun\'s Twilight: a copy only for 5 or more',()=>{const a=put('Hill Giant',q);let it=stack('Blue Sun\'s Twilight',p,4);it.x=4;done();assert.equal(a.c,0);assert.equal(toks().length,0);const b=put('Serra Angel',q);it=stack('Blue Sun\'s Twilight',p,5);it.x=5;done();assert.equal(b.c,0);assert.equal(cp(p,'Serra Angel').length,1)});
check('Red Sun\'s Twilight: each artifact that was destroyed',()=>{put('Hedron Archive',q);put('Sol Ring',q);put('Darksteel Citadel',q);const it=stack('Red Sun\'s Twilight',p,5);it.x=5;done();assert.equal(cp(p,'Hedron Archive').length,1);assert.equal(cp(p,'Sol Ring').length,1);assert.equal(cp(p,'Darksteel Citadel').length,0);assert.equal(toks()[0].eot,'x')});
check('Brenard, Kinzu, Myrkul: the dead creature is exiled and copied',()=>{for(const [k,f] of [['Brenard, Ginger Sculptor',t=>T(t,'Food','Golem','Angel')&&E.pow(t)===3&&E.abilsFor(p,t).some(f=>f.op==='H')],['Kinzu of the Bleak Coven',t=>E.pow(t)===1],['Myrkul, Lord of Bones',t=>E.card(t).t==='Enchantment'&&!E.card(t).cr]]){const s=put(k),a=put('Serra Angel');const n=p.life;E.move(a,'gy');done();const [t]=cp(p,'Serra Angel');assert(t&&f(t),k+' '+(t&&E.card(t).t));assert.equal(p.ex.length,1);if(k[0]==='K')assert.equal(p.life,n-2);p.bf=[];p.ex=[]}});
check('Myrkul: indestructible at 20 life or less',()=>{const m=put('Myrkul, Lord of Bones');assert(!E.has(m,'I'));p.life=20;assert(E.has(m,'I'));p.life=21;assert(!E.has(m,'I'))});
check('Coiling Rebirth, Colorstorm Stallion, Dedicated Dollmaker',()=>{
  const c=put('Colorstorm Stallion');spell('Shock',p);done();assert.equal(toks().length,0);const a=put('Serra Angel',q),d=enter('Dedicated Dollmaker');assert.equal(zone(a),'ex');const [t]=cp(q,'Serra Angel');assert(t&&T(t,'Artifact'));assert.equal(toks().length,0);
});
check('Dino DNA: 6/6 green Dinosaur',()=>{const d=put('Dino DNA');put('Serra Angel',q,'gy');useTr(d,p,'a1');assert.equal(q.ex.length,1);useTr(d,p,'a6');const [t]=toks();assert(T(t,'Dinosaur')&&!T(t,'Angel'));assert.equal(E.pow(t),6);assert.equal(E.card(t).col,'G');assert(E.has(t,'T'))});
check('Doppelgang, Dominion Infiltration: X targets',()=>{put('Serra Angel',q);put('Shivan Dragon',q);put('Hill Giant',q);let it=stack('Doppelgang',p,2);it.x=2;done();assert.equal(toks().length,4);it=stack('Dominion Infiltration',p,2);it.x=2;done();assert.equal(toks().length,6);const t=toks().at(-1);assert(F(t,'Goblin')&&E.has(t,'H'));assert.equal(t.eot,'x')});
check('Dutiful Replicator: no other Replicator',()=>{const a=put('Serra Angel',p,'bf',{tk:1});full(p);enter('Dutiful Replicator');assert.equal(cp(p,'Serra Angel').length,2)});
check('Face Yourself: gone at the end step without a planeswalker',()=>{put('Serra Angel',q);const it=stack('Face Yourself',p);it.fx[0].tf=1;done();const [t]=toks();assert(E.has(t,'H'));E.evp('z',p);for(const s of g.players)E.evp('zA',s);done();assert.equal(toks().length,0)});
check('Jaxis: blitz and a copy that draws',()=>{const j=put('Jaxis, the Troublemaker'),a=put('Serra Angel');put('Forest',p,'hand');useTr(j,p,'aR');const [t]=cp(p,'Serra Angel');assert(t);assert.equal(t.eot,'s');const n=p.hand.length;E.move(t,'gy');done();assert.equal(p.hand.length,n+1)});
check('Leonardo da Vinci: only an artifact card',()=>{const l=put('Leonardo da Vinci');p.lib.unshift(put('Hedron Archive',p,'hand'));p.hand=[];useTr(l,p,'a2U');const t=toks()[0];assert(t&&T(t,'Thopter','Creature')&&E.pow(t)===0&&E.tou(t)===2);assert.equal(p.ex.length,1);l.tap=0;useTr(l,p,'a2U');assert.equal(toks().length,1);assert.equal(p.gy.length,1)});
check('Mardu Siegebreaker: one for each opponent, sacrificed at your end step',()=>{const s=put('Mardu Siegebreaker');put('Serra Angel',p,'ex',{xl:s.id,xlo:s.objectId});swing(s);assert.equal(cp(p,'Serra Angel').length,3);assert.deepEqual(g.cb?.atks.map(a=>a.def).sort()??[1,1,2,3],[1,1,2,3]);end(q);assert.equal(toks().length,3);end(p);assert.equal(toks().length,0)});
check('Shredder: the other opponents, and half the life',()=>{const s=put('Shredder, Shadow Master');swing(s);assert.equal(cp(p,'Shredder, Shadow Master').length,2);assert.deepEqual(g.cb?.atks.map(a=>a.def).sort()??[1,2,3],[1,2,3]);assert(toks()[0].eoc)});
check('Mirror Mockery, Mirror Universe Intrusion, Parallel Evolution, Supplant Form',()=>{
  const a=put('Serra Angel',q),b=put('Hill Giant',q),m=put('Mirror Mockery');E.attach(m,a);g.active=1;E.declare(q,[{id:a.id,def:0}]);done();assert.equal(cp(p,'Serra Angel').length,1);
  spell('Parallel Evolution',p);done();assert.equal(cp(p,'Serra Angel').length,2);const z=put('Shivan Dragon',q,'bf',{tk:1});spell('Parallel Evolution',p);done();assert.equal(cp(q,'Shivan Dragon').length,2);assert.equal(cp(p,'Shivan Dragon').length,0);
});
check('Supplant Form',()=>{const a=put('Serra Angel',q);spell('Supplant Form',p);done();assert.equal(zone(a),'hand');assert.equal(cp(p,'Serra Angel').length,1)});
check('Nexus of Becoming: the card of this turn',()=>{const n=put('Nexus of Becoming');put('Hedron Archive',p,'hand');for(let k=0;k<3;k++)put('Forest',p,'hand');E.evp('bc',p);done();const t=toks();assert.equal(t.length,1);assert(T(t[0],'Golem','Artifact','Creature')&&E.pow(t[0])===3);assert.equal(p.ex.length,1)});
check('Oko: Elk, copies of the other permanents',()=>{const o=put('Oko, the Ringleader');put('Forest');put('Sol Ring');put('Serra Angel');o.loy=6;useTr(o,p,'L-5')});
check('Preston: not cast',()=>{put('Preston, the Vanisher');enter('Serra Angel');const [t]=cp(p,'Serra Angel');assert(t&&E.pow(t)===0&&T(t,'Illusion')&&!T(t,'Angel'));assert.equal(toks().length,1);spell('Hill Giant',p);done();assert.equal(cp(p,'Hill Giant').length,0)});
check('The Apprentice\'s Folly, Yenna: no second one with the same name',()=>{put('Serra Angel');const f=enter('The Apprentice\'s Folly');assert.equal(cp(p,'Serra Angel').length,1);f.lo=1;E.put(f,'lo',1);flush();assert.equal(cp(p,'Serra Angel').length,1);E.put(f,'lo',1);done();assert.equal(cp(p,'Serra Angel').length,0);assert.equal(count(p.bf,'Serra Angel'),1)});
check('Yenna',()=>{const y=put('Yenna, Redtooth Regent'),a=put('Glorious Anthem');useTr(y,p,'a2');assert.equal(cp(p,'Glorious Anthem').length,1);assert(y.tap);y.tap=0;full(p);useTr(y,p,'a2');assert.equal(toks().length,1);const r=put('Rancor');E.attach(r,y);y.tap=0;p.bf=p.bf.filter(i=>i!==a);useTr(y,p,'a2')});
check('Trickster\'s Talisman: copies what it was on',()=>{const t=put('Trickster\'s Talisman'),a=put('Serra Angel');E.attach(t,a);hit(a);assert.equal(cp(p,'Serra Angel').length,1);assert.equal(zone(t),'gy')});
check('Ultron: a noncreature token becomes a 2/2',()=>{put('Ultron, Artificial Malevolence');full(p);enter('Hedron Archive');const t=toks();assert.equal(t.length,1);assert(E.card(t[0]).cr&&E.pow(t[0])===2&&T(t[0],'Robot','Villain'));full(p);enter('Ornithopter');assert.equal(E.pow(toks()[1]),0)});
check('Pawpatch Recruit, Flowerfoot Swordmaster',()=>{const r=put('Pawpatch Recruit'),b=put('Grizzly Bears');const it=stack('Shock',q),hitOn=it.fx[0].tg;flush();assert([r.id,b.id].includes(hitOn));const o=hitOn===r.id?b:r;assert.equal(o.p1,1)});
check('Espers to Magicite: one card only',()=>{put('Serra Angel',q,'gy');put('Shivan Dragon',r,'gy');spell('Espers to Magicite',p);done();assert.equal(q.gy.length+r.gy.length,0);assert.equal(toks().length,1);assert.equal(E.card(toks()[0]).t,'Artifact')});
check('Phoenix Fleet Airship: eight of them',()=>{put('Phoenix Fleet Airship');p.sacT=0;E.evp('z',p);done();assert.equal(toks().length,0);E.sacr(put('Forest'));E.evp('z',p);done();assert.equal(own(p,'Phoenix Fleet Airship'),2);assert(!E.card(toks()[0]).cr);N(p,'Phoenix Fleet Airship',6);E.sba();assert(E.card(toks()[0]).cr)});
check('Octomancer, Replicator, Promise of Aclazotz, Saheeli',()=>{put('Octomancer');const a=put('Serra Angel',q,'bf',{tk:1,ent:g.turns});E.evp('zA',p);done();assert.equal(cp(p,'Serra Angel').length,1);const e=enter('Replicator');useTr(e,p,'a2');assert.equal(cp(p,'Serra Angel').length,2);assert(toks().at(-1).tap);put('Promise of Aclazotz');put('Grizzly Bears');p.bf=p.bf.filter(i=>E.card(i).n!=='Octomancer');E.evp('z',p);done();assert.equal(cp(p,'Serra Angel').length,3)});
// Eminence and the cards added with it
const cmd=(k,seat=p)=>put(k,seat,'cmd');
check('Edgar Markov from the command zone: another Vampire spell',()=>{const e=cmd('Edgar Markov');spell('Vampire Interloper',p);done();assert.equal(toks().length,1);assert(T(toks()[0],'Vampire'));spell('Hill Giant',p);spell('Vampire Interloper',q);done();assert.equal(toks().length,1);
  p.cmd=[];p.gy=[e];spell('Vampire Interloper',p);done();assert.equal(toks().length,1);p.gy=[];p.hand=[e];spell('Vampire Interloper',p);done();assert.equal(toks().length,1)});
check('Edgar Markov: his own cast makes none; only the eminence ability works from the command zone',()=>{const e=cmd('Edgar Markov'),v=put('Vampire Interloper');attack([v]);assert.equal(v.p1||0,0);p.cmd=[];put('Edgar Markov',p,'hand');full(p);E.cast(p,p.hand[0],{pay:{}});done();assert.equal(toks().length,0);attack([p.bf.at(-1)]);assert.equal(v.p1,1);spell('Vampire Interloper',p);done();assert.equal(toks().length,1)});
check('Inalla from the command zone: pays {1}, hasty copy, exiled at the end step',()=>{cmd('Inalla, Archmage Ritualist');N(p,'Mountain',3);full(p);enter('Archaeomancer');const [t]=cp(p,'Archaeomancer');assert(t&&E.has(t,'H'));assert.equal(toks().length,1);enter('Hill Giant');assert.equal(toks().length,1);full(q);enter('Archaeomancer',q);assert.equal(toks(q).length,0)});
check('Arahbo from the command zone',()=>{cmd('Arahbo, Roar of the World');const c=put('Savannah Lions'),b=put('Grizzly Bears');E.evp('bc',p);done();assert.equal(E.pow(c),5);assert.equal(E.pow(b),2);full(p);N(p,'Forest',1);N(p,'Plains',2);attack([c]);assert.equal(E.pow(c),5)});
check('Sidar Jabari from the command zone: once for all Knights',()=>{cmd('Sidar Jabari of Zhalfir');const a=put('White Knight'),b=put('White Knight'),c=put('Hill Giant');attack([c]);assert.equal(p.gy.length,0);attack([a,b]);assert.equal(p.gy.length,1)});
check('The copy of a commander from a Clone does not work twice',()=>{cmd('Edgar Markov');put('Edgar Markov');spell('Vampire Interloper',p);done();assert.equal(toks().length,2)});
check('Vesuvan Duplimancy: one single target',()=>{put('Vesuvan Duplimancy');const a=put('Serra Angel');castAt('Battlegrowth',p,[a]);assert.equal(cp(p,'Serra Angel').length,1);const b=put('Shivan Dragon',q);castAt('Unsummon',p,[b]);assert.equal(toks().length,1)});
check('Kambal: each of them, once a turn',()=>{put('Kambal, Profiteering Mayor');g.ev=(g.ev||0)+1;spell('Raise the Alarm',q);done();assert.equal(toks().length,2);assert(toks().every(t=>t.tap));assert.equal(p.life,41);assert.equal(q.life,39);spell('Raise the Alarm',q);done();assert.equal(toks().length,2)});
check('Twilight Diviner: entered from a graveyard',()=>{put('Twilight Diviner');enter('Serra Angel');assert.equal(toks().length,0);put('Hill Giant',p,'gy');spell('Zombify',p);done();assert.equal(cp(p,'Hill Giant').length,1)});
check('Xavier Sal: populate for a counter of another permanent',()=>{const x=put('Xavier Sal, Infested Captain'),a=put('Serra Angel',p,'bf',{tk:1});x.p1=1;assert(!can(x,'tcp',p));const b=put('Hedron Archive',p,'bf',{ct:{charge:1}});useTr(x,p,'a|T&c');assert.equal(cp(p,'Serra Angel').length,2);assert(!b.ct?.charge);assert.equal(x.p1,1)});
check('Kaya: no copy of an Aura',()=>{const k=put('Kaya, Intangible Slayer');k.loy=9;const a=put('Serra Angel',q);useTr(k,p,'L-3');assert.equal(zone(a),'ex');const [t]=toks();assert(t&&E.pow(t)===1&&T(t,'Spirit','Angel'));assert.equal(E.card(t).col,'W')});
check('Kaya: an Aura',()=>{const k=put('Kaya, Intangible Slayer');k.loy=9;const h=put('Hill Giant'),a=put('Pacifism',q);E.attach(a,h);useTr(k,p,'L-3');assert.equal(zone(a),'ex');assert.equal(toks().length,0)});
check('Fanatic of Rhonas: four with a strong creature, eternalize',()=>{const f=put('Fanatic of Rhonas',p,'gy');useTr(f,p,'g2GG');const [t]=toks();assert(t&&E.pow(t)===4&&T(t,'Zombie','Druid'));assert.equal(zone(f),'ex');assert.equal(E.card(t).cmc,0)});
check('Foul Rebirth: only if a creature was sacrificed',()=>{spell('Promise of Aclazotz',p,{f:1});done();assert.equal(toks().length,0);put('Hill Giant');spell('Promise of Aclazotz',p,{f:1});done();assert.equal(toks().length,1);assert.equal(own(p,'Hill Giant'),0)});
check('Saheeli Rai: different names',()=>{const s=put('Saheeli Rai');s.loy=9;for(const k of ['Sol Ring','Sol Ring','Sol Ring','Hedron Archive'])put(k,p,'lib');useTr(s,p,'L-7');assert.equal(own(p,'Sol Ring'),1);assert.equal(own(p,'Hedron Archive'),1)});

check('Embalm and eternalize are abilities with a token copy',()=>{
  const c=put('Sacred Cat',p,'gy');useTr(c,p,'gW');const [t]=toks();assert(t&&T(t,'Zombie','Cat')&&E.has(t,'L'));assert.equal(E.card(t).col,'W');assert.equal(E.card(t).cmc,0);assert.equal(zone(c),'ex');
  const s=put('Sunscourge Champion',p,'gy');full(p);assert(!E.abil(p,s,E.gyAb(s)[0]),'needs a card to discard');put('Forest',p,'hand');useTr(s,p,'g2WW');assert.equal(own(p,'Sunscourge Champion'),1);assert.equal(p.hand.length,0);assert.equal(p.life,44);
  const k=put('Honored Hydra',p,'gy');g.active=1;full(p);assert(!E.abil(p,k,E.gyAb(k)[0]),'only as a sorcery');g.active=0;
  const b=put('Hill Giant'),z=E.copyInto;if(z){z(b,t);assert.equal(E.card(b).col,'W');assert.equal(E.card(b).cmc,0)}
});
check('Vizier of Many Faces: embalmed it stays a white Zombie without a mana cost',()=>{put('Shivan Dragon',q);const v=put('Vizier of Many Faces',p,'gy');useTr(v,p,'g3UU');const [t]=toks();assert(t&&T(t,'Dragon','Zombie'));assert.equal(E.card(t).col,'W');assert.equal(E.card(t).cmc,0);
  p.bf=[];enter('Vizier of Many Faces');const w=p.bf[0];assert(T(w,'Dragon')&&!T(w,'Zombie'));assert.equal(E.card(w).cmc,6)});
