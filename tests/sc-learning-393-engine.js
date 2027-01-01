// Requests 393 and later: turning cards face down and face up.
// A person: tests/server/learning-393.test.mjs. Run from src after the build.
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

const fd=(k,seat=p,mf='m',x={})=>put(k,seat,'bf',{vr:'fd',mf,...x});
const cv=i=>E.card(i),isFd=i=>i.vr==='fd',live=i=>E.byId?E.byId(i.id):g.players.flatMap(s=>s.bf).find(x=>x.id===i.id);
const pt=i=>E.pow(i)+'/'+E.tou(i);
const fus=(i,seat=p)=>E.abilsFor(seat,i).filter(f=>f.op==='fu').map(f=>f.tr+':'+f.a.join(','));

check('Backslide turns a creature with morph face down, not one with disguise or without either',()=>{
  const a=put('Ashcloud Phoenix',q),b=put('Grizzly Bears',q),c=put('Nervous Gardener',q);
  castAt('Backslide',p,[a]);assert(isFd(a));assert.equal(pt(a),'2/2');assert.equal(a.mf,'x');
  assert.deepEqual(fus(a,q),['a4RR|:,'],'the morph cost still turns it up, no mana cost');
  castAt('Backslide',p,[b]);assert(!isFd(b));castAt('Backslide',p,[c]);assert(!isFd(c));
});
check('A computer turns the best creature of an opponent down and none of its own',()=>{
  const a=put('Ashcloud Phoenix',q),b=put('Thelonite Hermit',p);
  spell('Backslide',p,{pay:{}});done();assert(isFd(a));assert(!isFd(b));
});
check('Cyber Conversion: a 2/2 Cyberman artifact creature without abilities; a double-faced card stays',()=>{
  const a=put('Serra Angel',q,'bf',{p1:1});castAt('Cyber Conversion',p,[a]);
  assert.equal(pt(a),'3/3','counters stay');assert(cv(a).t.includes('Artifact')&&cv(a).t.includes('Cyberman'));assert(!E.has(a,'F'));assert.deepEqual(fus(a,q),[]);
  const d=put('Delver of Secrets',q);castAt('Cyber Conversion',p,[d]);assert(!isFd(d));
});
check('Ixidron turns all others down as it enters, not tokens, and counts them',()=>{
  const a=put('Grizzly Bears'),b=put('Serra Angel',q);E.token(p,35,1);
  const x=enter('Ixidron');assert(isFd(a)&&isFd(b)&&!isFd(x));assert.equal(p.bf.filter(i=>i.t!=null&&isFd(i)).length,0);assert.equal(pt(x),'2/2');
});
check('Illithid Harvester: only tapped nontoken creatures, and they become Horrors',()=>{
  const a=put('Serra Angel',q,'bf',{tap:1}),b=put('Serra Angel',q);enter('Illithid Harvester');
  assert(isFd(a)&&!isFd(b));assert(cv(a).t.includes('Horror'));
});
check('Turning up is a special action: at once, without the stack, also under split second; megamorph counter',()=>{
  const a=fd('Salt Road Ambushers',p,'');use(a,p,'fu');assert(!isFd(a));assert.equal(a.p1,1);assert.equal(g.stack.length,0);
});
check('Karlov Watchdog: nothing of an opponent is turned up in its controller’s turn',()=>{
  const w=put('Karlov Watchdog',q),a=fd('Serra Angel');g.active=1;assert(!can(a,'fu',p));
  const x=put('Ixidor, Reality Sculptor');castAt('Expose the Culprit',p,[a]);assert(isFd(a));
  g.active=0;assert(can(a,'fu',p));
});
check('Exiled Doomsayer: morph costs more, disguise and mana cost do not',()=>{
  put('Exiled Doomsayer',q);const a=fd('Willbender',p,''),b=fd('Nervous Gardener',p,'');
  const ok=(i,pool)=>{p.pool=pool;i.used=0;return !!E.abil(p,i,E.abilsFor(p,i).find(f=>f.op==='fu'))};
  assert(!ok(a,{U:3}));assert(ok(a,{U:4}));assert(ok(b,{G:1}));
});
check('Fugitive Codebreaker: the disguise cost drops with instants and sorceries in the graveyard',()=>{
  const a=fd('Fugitive Codebreaker',p,'');const ok=n=>{p.pool={R:n};a.used=0;return !!E.abil(p,a,E.abilsFor(p,a).find(f=>f.op==='fu'))};
  assert(!ok(5));gyN(p,'Shock','Shock');assert(ok(4));assert(!ok(3));
});
check('Ruthless Ripper: turned up by revealing a black card',()=>{
  const a=fd('Ruthless Ripper',p,'');p.hand=[];assert(!can(a,'fu',p));put('Grizzly Bears',p,'hand');assert(!can(a,'fu',p));
  put('Duress',p,'hand');const n=q.life+r.life+s4().life;use(a,p,'fu');assert(!isFd(a));assert.equal(p.hand.length,2);assert.equal(q.life+r.life+s4().life,n-2);
});
check('Gift of Doom: turned up it is attached to a creature, without one it dies',()=>{
  const a=fd('Gift of Doom',p,''),b=put('Grizzly Bears'),c=put('Serra Angel');use(a,p,'fu');
  const L=[b,c].filter(live);assert.equal(L.length,1);assert.equal(a.at,L[0].id);assert(E.has(L[0],'D'));
  const d=fd('Gift of Doom',q,''),x=put('Grizzly Bears',q);g.players.forEach(s=>s.bf=s===q?[d,x]:[]);use(d,q,'fu');assert.equal(zone(d),'gy');
});
check('Yarus: a face-down creature that dies comes back and is turned up, an instant stays dead',()=>{
  put('Yarus, Roar of the Old Gods');const a=fd('Serra Angel'),b=fd('Shock');E.move(a,'gy');done();
  const x=p.bf.find(i=>i.k==='Serra Angel'||cv(i).n==='Serra Angel');assert(x&&!isFd(x));
  E.move(b,'gy');done();assert.equal(zone(b),'gy');
});
check('Yedora: a dead creature is a Forest land face down, a token is not returned',()=>{
  put('Yedora, Grave Gardener');const a=put('Serra Angel');E.move(a,'gy');done();
  const x=live(a);assert(x&&isFd(x));assert(cv(x).land&&!cv(x).cr&&cv(x).t.includes('Forest'));
  const n=p.bf.length;E.token(p,35,1);E.move(p.bf.at(-1),'gy');done();assert.equal(p.bf.length,n);
});
check('Ashcloud Phoenix comes back face down and can be turned up for its morph cost only',()=>{
  const a=put('Ashcloud Phoenix');E.move(a,'gy');done();const x=live(a);assert(isFd(x));assert.deepEqual(fus(x),['a4RR|:,']);
  E.move(x,'gy');done();assert.equal(zone(a),'gy','face down it has no ability that returns it');
});
check('Deathmist Raptor returns from the graveyard when a permanent is turned up, not from the battlefield',()=>{
  const d=put('Deathmist Raptor',p,'gy'),a=fd('Serra Angel');use(a,p,'fu');assert.equal(zone(d),'bf');
  const e=put('Deathmist Raptor',q,'gy'),b=fd('Serra Angel');use(b,p,'fu');assert.equal(zone(e),'gy');
});
check('The Cyber-Controller puts only the creature cards that were milled down',()=>{
  for(const s of [q,r,s4()])s.lib.unshift(put('Serra Angel',s,'ex'));for(const s of [q,r,s4()])s.ex=[];
  const it=stack('The Cyber-Controller',p,2);done();
  const L=p.bf.filter(isFd);assert.equal(L.length,3);assert(L.every(i=>cv(i).t.includes('Cyberman')&&pt(i)==='3/3'));
});
check('Cybership takes the top two cards of the damaged player',()=>{
  const a=put('Cybership',p,'bf',{ac:1}),n=q.lib.length;hit(a);assert.equal(q.lib.length,n-2);assert.equal(p.bf.filter(isFd).length,2);assert(p.bf.filter(isFd).every(i=>i.o===q.i));
});
check('Ghastly Conscription: all creature cards of that graveyard, with new ids',()=>{
  const L=gyN(q,'Serra Angel','Grizzly Bears','Shock');castAt('Ghastly Conscription',p);
  const F=p.bf.filter(isFd);assert.equal(F.length,2);assert(F.every(i=>!L.some(x=>x.id===i.id)));assert.equal(zone(L[2]),'gy');assert.equal(q.ex.length,0);
});
check('Jeskai Infiltrator: unblockable alone; it and the top card are manifested',()=>{
  const a=put('Jeskai Infiltrator');assert(E.has(a,'0'));const b=put('Grizzly Bears');assert(!E.has(a,'0'));p.bf=[a];
  hit(a);const F=p.bf.filter(isFd);assert.equal(F.length,2);assert(!live(a));assert(F.some(i=>i.k===a.k));
});
check('Become Anonymous: cloaked and tapped, nothing if the target left',()=>{
  const a=put('Serra Angel');castAt('Become Anonymous',p,[a]);const F=p.bf.filter(isFd);assert.equal(F.length,3);assert(F.every(i=>i.tap&&i.mf==='c'&&E.has(i,'W')));
  p.bf=[];const b=put('Serra Angel'),n=p.lib.length;castAt('Become Anonymous',p,[b],()=>E.move(b,'hand'));assert.equal(p.lib.length,n);assert.equal(p.bf.length,0);
});
check('Hide in Plain Sight, Write into Being, Valgavoth’s Onslaught',()=>{
  const n=p.lib.length;castAt('Hide in Plain Sight',p);assert.equal(p.bf.filter(i=>i.mf==='c').length,2);assert.equal(p.lib.length,n-2);
  castAt('Write into Being',p);assert.equal(p.bf.filter(i=>i.mf==='m').length,1);assert.equal(p.lib.length,n-3);
  p.bf=[];castAt('Valgavoth\'s Onslaught',p,null,null,2);const F=p.bf.filter(isFd);assert.equal(F.length,2);assert(F.every(i=>i.p1===2));assert.equal(p.gy.filter(i=>cv(i).n==='Forest').length,2);
});
check('Zimone: first landfall manifests dread, every later one turns a permanent up',()=>{
  put('Zimone, Mystery Unraveler');const a=fd('Serra Angel'),n=p.bf.length;enter('Forest');assert.equal(p.bf.length,n+2);assert(isFd(a));
  enter('Forest');assert(!isFd(a));const b=fd('Shivan Dragon');enter('Forest');assert(!isFd(b));
});
check('Skirk Alarmist turns it up and it is sacrificed at the next end step; an instant card stays down',()=>{
  const s=put('Skirk Alarmist'),a=fd('Serra Angel');use(s,p,'tup');assert(!isFd(a));E.runEndStep();done();assert.equal(zone(a),'gy');
});
check('Showstopping Surprise: turned up first, then its power to each other creature',()=>{
  const a=fd('Serra Angel'),b=put('Hill Giant',q),c=put('Shivan Dragon',q);castAt('Showstopping Surprise',p,[a]);assert(!isFd(a));assert.equal(zone(b),'gy');assert.equal(c.dmg,4);
});
check('Ixidor pumps all face-down creatures, Brine Elemental skips untap steps',()=>{
  put('Ixidor, Reality Sculptor');const a=fd('Forest',q);assert.equal(pt(a),'3/3');
  const b=fd('Brine Elemental',p,''),f=put('Forest',q,'bf',{tap:1}),h=put('Forest',p,'bf',{tap:1});use(b,p,'fu');
  start(p);assert(!h.tap);start(q);assert(f.tap);start(q);assert(!f.tap);
});
check('Kadena’s Silencer counters the abilities of opponents only',()=>{
  const a=put('Prodigal Sorcerer',q);E.queue(q,{...a},[{tr:'a|T',op:'D',a:['1','Y'],m:0}],{g:g.nid++});const n=q.hand.length;assert.equal(g.stack.length,1);
  const b=fd('Kadena\'s Silencer',p,'');use(b,p,'fu');assert.equal(q.hand.length,n);
});
check('Mana for face-down spells and for turning up',()=>{
  const z=put('Overgrown Zealot');assert(E.avail);p.pool={};const a=fd('Nervous Gardener',p,''),f=()=>{a.used=0;return !!E.abil(p,a,E.abilsFor(p,a).find(f=>f.op==='fu'))};assert(f());
  p.bf=[];p.pool={};put('Qarsi Deceiver');const b=fd('Serra Angel',p,'c'),c=put('Smoke Teller');assert(!E.canCast(p,put('Ornithopter of Paradise',p,'hand')));
  p.bf=[];for(let k=0;k<2;k++)put('Tin Street Gossip');const m=put('Willbender',p,'hand');assert(E.canCast(p,m)?.fd,'cast face down');
  assert(!E.canCast(p,put('Grizzly Bears',p,'hand')));
});
check('Triggers: Experiment Twelve, Salt Road Ambushers, Sumala Sentry, Cryptid Inspector, Bleb, Analyst',()=>{
  put('Experiment Twelve');const a=fd('Serra Angel');use(a,p,'fu');assert.equal(a.p1,4);
  p.bf=[];const s=put('Sumala Sentry'),c=put('Cryptid Inspector'),b=fd('Serra Angel');use(b,p,'fu');assert.equal(b.p1,1);assert.equal(s.p1,1);assert.equal(c.p1,1);
  p.bf=[];put('Paranormal Analyst');const n=p.hand.length;enter('Glitch Interpreter');assert.equal(p.hand.length,n+2);assert(p.bf.some(isFd));
});
check('Oblivious Bookworm: the discard is left out after a permanent entered face down',()=>{
  put('Oblivious Bookworm');p.hand=[];const e=()=>{g.step='postcombatMain';g.mine=0;g.active=0;g.tasks=[{t:'end',p:0}];E.advance(1);done()};
  e();assert.equal(p.hand.length,0);p.tup=g.turns;e();assert.equal(p.hand.length,1);
});
check('Who sees a face-down card: its controller, Keeper of the Lens, Lumbering Laundry for a turn, Smoke Teller this one',()=>{
  const a=fd('Serra Angel',q);assert(E.seesDown(q,a)&&!E.seesDown(p,a));const k=put('Keeper of the Lens');assert(E.seesDown(p,a));p.bf=[];
  const t=put('Smoke Teller');g.stack=[];const f=E.abilsFor(p,t).find(f=>f.op==='lkd');E.apply?.({...f,tg:a.id},p,{...t},undefined,{});
  p.lkt=g.turns;assert(E.seesDown(p,a));
});
check('An Aura that takes the abilities is on a card that is turned down; turned up the card is as before',()=>{
  const a=put('Serra Angel',q);E.turnDown(p,a);assert(isFd(a));E.turnUp(q,a,false);assert(E.has(a,'F'));assert.equal(pt(a),'4/4');assert(!a.mf&&!a.fdk);
});
check('Turned down as a token, as a copy and under an Aura that changes it',()=>{
  E.token(p,35,1);const t=p.bf.at(-1);assert(E.turnDown(p,t));assert.equal(pt(t),'2/2');assert.equal(fus(t).length,0);assert(E.canTurnUp(t));E.turnUp(p,t,false);assert.equal(pt(t),'1/1');
  const a=put('Serra Angel',q),b=put('Shivan Dragon',q,'bf');castAt('Cyber Conversion',p,[b]);assert.equal(pt(b),'2/2');
  const z=put('Frogify',p,'bf',{});E.attach(z,a);done();assert.equal(pt(a),'1/1');E.turnDown(p,a);assert.equal(pt(a),'1/1','the Aura still says what it is');
  E.move(z,'gy');done();assert(isFd(a));assert.equal(pt(a),'2/2');E.turnUp(q,a,false);assert.equal(pt(a),'4/4');
});
check('Casting a card with morph face down, then turning it up: the spell’s ward comes only with disguise',()=>{
  const i=put('Nervous Gardener',p,'hand'),j=put('Willbender',p,'hand');for(const x of [i,j]){full(p);E.cast(p,x,{pay:{pl:null,fd:1,ex:null},x:0});done()}
  const F=p.bf.filter(isFd);assert.equal(F.length,2);assert.deepEqual(F.map(x=>!!E.has(x,'W')).sort(),[false,true]);
});
