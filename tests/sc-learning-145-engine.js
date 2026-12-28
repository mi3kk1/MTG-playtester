// Requests 145 to 151, the computer side (a person: tests/server/learning-145.test.mjs). Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const names=seat=>seat.bf.map(i=>i.k).sort();
// the source hits or attacks seat: its triggers go on the stack
function hit(i,seat){E.queue(p,i,E.card(i).fx.filter(f=>f.tr==='h'),{subj:{...i},xc:seat.i,def:seat.i,amt:2});flush()}
function attack(i,seat,tr='k'){E.queue(p,i,E.card(i).fx.filter(f=>f.tr===tr),{subj:{...i},def:seat.i});flush()}

check('111 Trygon Predator destroys only something of the player it hit',()=>{
  const i=put('Trygon Predator');
  put('Sol Ring',q);put('Rhystic Study',r);put('Smothering Tithe',r);
  hit(i,q);
  assert.deepEqual([names(q),names(r)],[[],['Rhystic Study','Smothering Tithe']]);
  hit(i,q);assert.equal(r.bf.length,2,'nothing left at the player hit: no target');
  hit(i,r);assert.equal(r.bf.length,1);
});

// casts k from hand (or the graveyard with its flashback) for free as the computer player p and resolves everything
function cast(k,o={}){
  const i=put(k,p,o.gy?'gy':'hand');
  p.pool={W:20,U:20,B:20,R:20,G:20,C:20};
  const pay=o.gy?E.gyCast(p,i):{pl:{debits:[],tap:[],pool:{...p.pool},life:0,over:{}},x:o.x||0,...o.pay};
  assert(pay,'castable '+k);
  E.cast(p,i,{pay,x:pay.x});
  return o.wait?i:(flush(),i);
}
const enter=k=>{const i=put(k);E.etb(i);flush();return i};
const activate=(i,n,x)=>{
  p.pool={C:20,G:5,U:5,B:5,W:5,R:5};
  const f=E.abils(i).filter(f=>f.tr[0]==='a')[n],a=E.abil(p,i,f,{x});
  assert(a,'can activate');
  const src={...i};E.payAbil(p,i,a);E.queue(p,src,[f],{x:a.x,activated:true});flush();
};

check('145 Sleep taps one player\'s creatures and they stay tapped for one untap step',()=>{
  const a=put('Serra Angel',q),b=put('Hill Giant',q),land=put('Forest',q),other=put('Grizzly Bears',r),mine=put('Grizzly Bears');
  cast('Sleep');
  assert.deepEqual([!!a.tap,!!b.tap,!!land.tap,!!other.tap,!!mine.tap],[true,true,false,false,false]);
  assert.deepEqual([a.frz,b.frz,other.frz],[1,1,undefined]);
});
check('145 the computer doesn\'t choose a player with hexproof, nor itself for harm',()=>{
  put('Serra Angel',q);put('Leyline of Sanctity',q);const b=put('Hill Giant',r),mine=put('Grizzly Bears');
  cast('Sleep');
  assert(b.tap);assert(!mine.tap);
});
check('145 Great Oak Guardian helps its own side: +2/+2 and untap',()=>{
  const a=put('Grizzly Bears',p,'bf',{tap:1});put('Hill Giant',q);
  const oak=enter('Great Oak Guardian');
  assert.deepEqual([E.pow(a),E.tou(a),!!a.tap,E.pow(oak)],[4,4,false,6]);
});
check('145 Overwhelming Forces counts only what was destroyed; tokens count, indestructible doesn\'t',()=>{
  put('Grizzly Bears',q);put('Darksteel Myr',q);q.bf.push({id:g.nid++,objectId:g.nid++,t:2,o:1,c:1});put('Hill Giant',r);
  const n=p.lib.length;
  cast('Overwhelming Forces');
  assert.equal(q.bf.length,1);assert.equal(r.bf.length,1);assert.equal(n-p.lib.length,2);
});
check('145 a commander destroyed by it goes to the command zone and is counted once',()=>{
  put('Rafiq of the Many',q,'bf',{cmd:1});
  const n=p.lib.length;
  cast('Overwhelming Forces');
  assert.equal(q.bf.length,0);assert.equal(n-p.lib.length,1);
});
check('145 -1/-1 counters, damage and gaining control reach one player only',()=>{
  put('Grizzly Bears',q);const giant=put('Hill Giant',q),far=put('Hill Giant',r);
  enter('Contagion Engine');assert.deepEqual([giant.p1,far.p1],[-1,undefined]);
  cast('Simoon');assert.equal(q.bf.length,1);
  const w=put('Tezzeret, Master of Metal',p,'bf',{loy:9});put('Sol Ring',q);put('Forest',q);
  const f=E.abils(w).find(f=>f.tr==='L-8');r.bf=[];E.queue(p,w,[f],{});flush();
  assert.deepEqual(q.bf.map(i=>i.k),['Forest']);assert(p.bf.some(i=>i.k==='Sol Ring'));
});
check('145 a trigger on combat damage means the damaged player',()=>{
  put('Nature\'s Will');const mine=put('Forest',p,'bf',{tap:1}),hit1=put('Island',q),other=put('Island',r),bear=put('Grizzly Bears');
  const will=p.bf[0];
  E.queue(p,will,E.card(will).fx,{subj:{...bear},xc:1,def:1,amt:2});flush();
  assert.deepEqual([!!mine.tap,!!hit1.tap,!!other.tap],[false,true,false]);
});
check('145 Marsh Casualties with and without kicker',()=>{
  const a=put('Hill Giant',q);
  cast('Marsh Casualties');assert.equal(E.tou(a),2);
  cast('Marsh Casualties',{pay:{kick:1}});assert.equal(q.bf.length,0);
});
check('146 Oran-Rief: green creatures of every player that entered this turn',()=>{
  const land=put('Oran-Rief, the Vastwood'),a=put('Grizzly Bears',p,'bf',{ent:g.turns}),old=put('Grizzly Bears'),b=put('Grizzly Bears',q,'bf',{ent:g.turns}),c=put('Hill Giant',p,'bf',{ent:g.turns});
  activate(land,0);
  assert.deepEqual([a.p1,old.p1,b.p1,c.p1],[1,undefined,1,undefined]);
});
check('146 enchanted or not: Winds of Rath and Guardian\'s Magemark',()=>{
  const a=put('Serra Angel',q),b=put('Hill Giant',q),e=put('Pacifism',p);e.at=a.id;g.at=1;
  const eq=put('Loxodon Warhammer',q);eq.at=b.id;
  cast('Winds of Rath');
  assert.deepEqual(names(q),['Loxodon Warhammer','Serra Angel']);
  const bear=put('Grizzly Bears'),mark=put('Guardian\'s Magemark');mark.at=bear.id;const free=put('Grizzly Bears');
  assert.deepEqual([E.pow(bear),E.pow(free),E.pow(a)],[3,2,4]);
});
check('146 Kindred Dominance spares the chosen type and changelings',()=>{
  for(let n=0;n<3;n++)put('Goblin Piker');
  put('Mothdust Changeling');put('Hill Giant',q);put('Goblin Piker',q);put('Forest',q);
  cast('Kindred Dominance');
  assert.equal(p.bf.length,4);assert.deepEqual(names(q),['Forest','Goblin Piker']);
});
check('146 attacking you, or a planeswalker you control',()=>{
  const a=put('Grizzly Bears',q),b=put('Hill Giant',q),c=put('Serra Angel',q),w=put('Tezzeret, Master of Metal',p,'bf',{loy:5});
  g.cb={atks:[{id:a.id,def:0},{id:b.id,def:0,pw:w.id},{id:c.id,def:2}],bl:{}};
  assert.deepEqual([a,b,c].map(i=>[E.fit(i,'atkme',p),E.fit(i,'atkmine',p)]),[[true,true],[false,true],[false,false]]);
  const life=p.life;cast('Blessed Reversal');assert.equal(p.life,life+3);
});
check('147 cast from the graveyard: the larger effect; from the hand or as a copy the smaller one',()=>{
  cast('Increasing Devotion');assert.equal(p.bf.length,5);
  p.bf=[];cast('Increasing Devotion',{gy:1});assert.equal(p.bf.length,10);
  assert.equal(E.cond('fgy',p,{id:-5},{from:'gy',copy:1}),false);
  assert.equal(E.cond('fgy',p,{id:-5},{from:'gy'}),true);
});
check('148 for each opponent, one creature each',()=>{
  const a=put('Serra Angel',q),a2=put('Grizzly Bears',q),b=put('Hill Giant',r);
  const h=put('Hammers of Moradin');attack(h,q);
  assert.deepEqual([!!a.tap,!!a2.tap,!!b.tap],[true,false,true]);
  enter('Hapatra, the Desert Frost');
  assert.deepEqual([!!a2.tap,E.cnt(a2,'stun'),E.cnt(a,'stun')],[true,1,0]);
});
check('148 Sepulchral Primordial takes one creature card from each opponent\'s graveyard, none from its own',()=>{
  put('Serra Angel',q,'gy');put('Grizzly Bears',q,'gy');put('Hill Giant',r,'gy');put('Forest',s,'gy');put('Shivan Dragon',p,'gy');
  enter('Sepulchral Primordial');
  assert.deepEqual(names(p),['Hill Giant','Sepulchral Primordial','Serra Angel']);
  assert.deepEqual([q.gy.length,s.gy.length,p.gy.length],[1,1,1]);
});
check('148 without any target nothing is taken',()=>{
  put('Shivan Dragon',p,'gy');enter('Sepulchral Primordial');assert.equal(p.bf.length,1);
});
check('149 a computer player spends stored counters only for a spell it can cast with them',()=>{
  const land=put('Molten Slagheap',p,'bf',{qc:4}),f=E.abils(land).find(f=>f.op==='M');
  p.pool={};put('Forest');
  assert.equal(E.abil(p,land,f),null,'nothing in hand');
  put('Shivan Dragon',p,'hand');assert.equal(E.abil(p,land,f),null,'six mana are out of reach');
  put('Hill Giant',p,'hand');
  const a=E.abil(p,land,f);assert(a);assert(a.x>=2&&a.x<=4);
  E.payAbil(p,land,a);assert.equal(land.qc,4-a.x);
});
check('149 X can\'t be more than the counters; zero is allowed',()=>{
  const v=put('Bottomless Vault',p,'bf',{qc:2}),f=E.abils(v).find(f=>f.op==='M');
  assert.equal(E.abil(p,v,f,{x:3}),null);
  assert.equal(E.abil(p,v,f,{x:0}).x,0);
  assert.equal(v.tap||0,0,'a refused activation leaves the land untapped');
});
check('150 Rise from the Grave: black and a Zombie in addition, until it leaves',()=>{
  put('Serra Angel',q,'gy');cast('Rise from the Grave');
  const a=p.bf[0],c=E.card(a);assert(/Angel/.test(c.t)&&/Zombie/.test(c.t));assert.deepEqual([...c.col].sort(),['B','W']);
  E.move(a,'hand');assert(!/Zombie/.test(E.card(q.hand[0]).t));
});
check('150 Puppeteer Clique: only an opponent\'s graveyard; exiled at the end step of its controller, not before',()=>{
  put('Shivan Dragon',p,'gy');put('Grizzly Bears',q,'gy');
  g.active=1;enter('Puppeteer Clique');
  assert(p.bf.some(i=>i.k==='Grizzly Bears'));assert.equal(p.gy.length,1);
  const bear=p.bf.find(i=>i.k==='Grizzly Bears');E.cleanup?.();assert(E.has(bear,'H'),'haste lasts');bear.nul=g.turns;assert(!E.has(bear,'H'));delete bear.nul;
  E.runEndStep();assert(p.bf.some(i=>i.k==='Grizzly Bears'),'the end step of another player');
  g.active=0;E.runEndStep();assert(!p.bf.some(i=>i.k==='Grizzly Bears'));assert.equal(q.ex.length,1);
});
check('151 damage and life loss are counted for each player on their own',()=>{
  for(let n=0;n<4;n++)put('Forest',q);put('Island',r);put('Forest');
  const L=g.players.map(x=>x.life);
  cast('Treacherous Terrain');assert.deepEqual(g.players.map((x,k)=>L[k]-x.life),[0,4,1,0]);
  cast('Acidic Soil');assert.deepEqual(g.players.map((x,k)=>L[k]-x.life),[1,8,2,0]);
  put('Grizzly Bears',s);cast('Stronghold Discipline');assert.equal(L[3]-s.life,1);
  cast('Price of Progress');assert.equal(L[1]-q.life,8,'basic lands don\'t count');
});
check('151 Karma looks at the player whose upkeep it is',()=>{
  const k=put('Karma');put('Swamp');put('Swamp',q);put('Swamp',q);const L=[p.life,q.life];
  E.queue(p,k,E.card(k).fx,{xc:1});flush();assert.deepEqual([L[0]-p.life,L[1]-q.life],[0,2]);
});
console.log(tests+' tests passed');
