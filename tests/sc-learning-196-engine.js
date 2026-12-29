// Requests 196 to 198, the computer side (a person: tests/server/learning-196.test.mjs). Run from src after the build.
// the engine keeps Math.random from its start: coins() sets the next flips (1 = won), then every flip is lost
const chance=Math.random;let coinTape=null;
Math.random=()=>coinTape?(coinTape.shift()?.9:.1):chance();
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const token=(spec,seat=p,extra={})=>{const i={id:g.nid++,objectId:g.nid++,k:null,t:E.tokIx(spec),o:seat.i,c:seat.i,...extra};delete i.k;seat.bf.push(i);return i};
// all effects of a card with one trigger, the first one aimed at tg
function run(k,tg,seat=p,tr='S',src=put(k,seat,'gy'),it={}){
  it={g:g.nid++,id:src.id,p:seat.i,...it};
  E.card(src).fx.filter(f=>f.tr===tr||tr==='a'&&f.tr[0]==='a').forEach((f,n)=>E.apply({...f,...(n===(it.at||0)&&tg!=null&&(typeof tg==='object'?tg:{tg}))},seat,src,undefined,it));
  E.sba();flush();
  return src;
}
const on=i=>g.players.some(x=>x.bf.includes(i)),name=i=>E.card(i).n;
const turn=seat=>{g.turns++;g.active=seat.i;E.startTurn(seat);E.sba();flush()};
const kill=i=>{E.move(i,'gy');E.sba();flush()};

const lib=(seat,...L)=>{seat.lib=[];for(const k of L)put(k,seat,'lib');return [...seat.lib]};
const at=(L,i)=>L.some(x=>x.id===i.id),now=i=>g.players.flatMap(x=>[...x.ex,...x.hand,...x.bf,...x.gy,...x.lib]).find(x=>x.id===i.id);
const control=i=>g.players.find(x=>x.bf.includes(i))?.i;
const tokens=(seat=p)=>seat.bf.filter(i=>i.t!=null||i.ck||i.tk);
const can=(seat,i)=>E.xpL(seat).some(x=>x.id===i.id);
const stage=(seat,step='precombatMain')=>{g.active=seat.i;g.step=step};
const coins=(L,run)=>{coinTape=[...L];try{return run()}finally{coinTape=null}};
const counters=i=>now(i).ct?.p1||now(i).p1||0;

// ---------- 196 coin flips and clashes ----------
check('196 a won flip runs only the winning branch, a lost one only the losing branch',()=>{
  const x=put('Forest',q),i=put('Bottle of Suleiman');
  coins([1],()=>run('Bottle of Suleiman',null,p,'a',i));assert.equal(tokens().length,1);assert.equal(p.life,40);
  coins([0],()=>run('Bottle of Suleiman',null,p,'a',i));assert.equal(tokens().length,1);assert.equal(p.life,35);
  assert(on(x));
});
check('196 Crazed Firecat: flips until one is lost and counts the wins',()=>{
  const i=put('Crazed Firecat');
  coins([1,1,1,0],()=>run('Crazed Firecat',null,p,'e',i));assert.equal(E.pow(i),7);
  const j=put('Crazed Firecat');coins([0],()=>run('Crazed Firecat',null,p,'e',j));assert.equal(E.pow(j),4);
});
check('196 Two-Headed Giant: two heads, two tails, or neither',()=>{
  for(const [L,dbl,men] of [[[1,1],true,false],[[0,0],false,true],[[1,0],false,false]]){
    const i=put('Two-Headed Giant');coins(L,()=>run('Two-Headed Giant',null,p,'k',i));
    assert.equal(!!E.has(i,'2'),dbl);assert.equal(!!E.has(i,'M'),men);
  }
});
check('196 heads and tails without a call do not count as winning a flip',()=>{
  put('Tavern Scoundrel');const i=put('Two-Headed Giant');
  coins([1,1],()=>run('Two-Headed Giant',null,p,'k',i));assert.equal(tokens().length,0);
});
check('196 each won flip triggers Tavern Scoundrel; Zndrsplt sees the flips of every player',()=>{
  put('Tavern Scoundrel');put('Zndrsplt, Eye of Wisdom',q);lib(q,'Forest','Forest','Forest','Forest');
  const i=put('Crazed Firecat');coins([1,1,0],()=>run('Crazed Firecat',null,p,'e',i));
  assert.equal(tokens().length,4);assert.equal(q.hand.length,2);
});
check('196 Okaun doubles its power and toughness for every won flip',()=>{
  const i=put('Okaun, Eye of Chaos'),j=put('Crazed Firecat');
  coins([1,1,0],()=>run('Crazed Firecat',null,p,'e',j));assert.equal(E.pow(i),12);assert.equal(E.tou(i),12);
});
check("196 Krark's Thumb: the computer takes the won coin of the two",()=>{
  put("Krark's Thumb");const i=put('Goblin Archaeologist'),x=put('Sol Ring',q);
  coins([0,1],()=>run('Goblin Archaeologist',x.id,p,'a',i));assert(!on(x));assert(on(i));
  const y=put('Sol Ring',q);coins([0,0],()=>run('Goblin Archaeologist',y.id,p,'a',i));assert(on(y));assert(!on(i));
});
check('196 Edgar: only the first flips of a turn are won for certain',()=>{
  put('Edgar, King of Figaro');const i=put('Skyclaw Thrash'),j=put('Skyclaw Thrash');
  coins([0],()=>run('Skyclaw Thrash',null,p,'k',i));assert.equal(E.pow(i),E.pow({...j})+1);
  coins([0],()=>run('Skyclaw Thrash',null,p,'k',j));assert(!E.has(j,'F'));
});
check('196 Goblin Bangchuckers: the target takes damage or the Bangchuckers do',()=>{
  const i=put('Goblin Bangchuckers'),x=put('Hill Giant',q);
  coins([1],()=>run('Goblin Bangchuckers',x.id,p,'a',i));assert.equal(now(x).dmg||0,2);assert.equal(now(i).dmg||0,0);
  coins([0],()=>run('Goblin Bangchuckers',x.id,p,'a',i));assert.equal(now(x).dmg||0,2);assert(!on(i)||now(i).dmg===2);
});
check('196 a clash: the higher mana value wins, a tie and an empty library do not',()=>{
  for(const [a,b,won] of [['Hill Giant','Forest',1],['Forest','Hill Giant',0],['Hill Giant','Hill Giant',0]]){
    for(const f of [q,r,s])lib(f,b);lib(p,a);const i=put('Oaken Brawler');run('Oaken Brawler',null,p,'e',i);
    assert.equal(counters(i)>0,!!won,`${a} against ${b}`);
  }
  p.lib=[];const i=put('Oaken Brawler');run('Oaken Brawler',null,p,'e',i);assert.equal(counters(i),0);
});
check('196 clash triggers: Sylvan Echoes only for a win, on both sides of the clash',()=>{
  put('Sylvan Echoes');put('Sylvan Echoes',q);r.dead=s.dead=1;
  lib(p,'Forest','Forest','Forest');lib(q,'Hill Giant','Forest','Forest');
  run('Oaken Brawler',null,p,'e');assert.equal(p.hand.length,0);assert.equal(q.hand.length,1);
});
check('196 Pollen Lullaby: only the creatures of the player who lost the clash stay tapped',()=>{
  r.dead=s.dead=1;lib(p,'Hill Giant');lib(q,'Forest','Forest');const x=put('Hill Giant',q,'bf',{tap:1});
  run('Pollen Lullaby');turn(q);assert(now(x).tap);turn(q);assert(!now(x).tap);
});
check('196 Toothy draws once for its counters when it dies',()=>{
  const i=put('Toothy, Imaginary Friend');lib(p,...Array(6).fill('Forest'));E.put(i,'p1',2);kill(i);assert.equal(p.hand.length,2);
});

// ---------- 197 looking at the top cards of a library ----------
check("197 Elemental Augury on an opponent: the worst card goes on top, nothing else moves",()=>{
  const L=lib(q,'Hill Giant','Shivan Dragon','Forest','Shock','Shock');for(let n=0;n<6;n++)put('Mountain',q);
  run('Elemental Augury',{tf:1},p,'a');assert.deepEqual(new Set(q.lib.slice(0,3).map(i=>i.id)),new Set(L.slice(0,3).map(i=>i.id)));assert.equal(q.lib[3].id,L[3].id);assert.equal(q.lib.length,5);
});
check('197 Thoughtpicker Witch exiles one of two; with one card left it exiles that one, with none nothing happens',()=>{
  const i=put('Thoughtpicker Witch');lib(q,'Forest','Shivan Dragon','Shock');
  run('Thoughtpicker Witch',{tf:1},p,'a',i);assert.equal(q.ex.length,1);assert.equal(q.lib.length,2);assert.equal(q.lib[1].k,'Shock');
  lib(q,'Forest');run('Thoughtpicker Witch',{tf:1},p,'a',i);assert.equal(q.lib.length,0);run('Thoughtpicker Witch',{tf:1},p,'a',i);assert.equal(q.ex.length,2);
});
check('197 Gurmag Nightwatch: at most one card stays on top, the others go to the graveyard',()=>{
  lib(p,'Forest','Hill Giant','Forest','Shock');run('Gurmag Nightwatch',null,p,'e');
  assert(p.gy.filter(i=>i.k!=='Gurmag Nightwatch').length>=2);assert(p.lib.length>=1&&p.lib.length<=2);assert.equal(p.lib.at(-1).k,'Shock');
});
check('197 Risen Reef: a land enters tapped, any other card goes to the hand; an empty library is fine',()=>{
  const L=lib(p,'Forest','Shock');const i=put('Risen Reef');
  run('Risen Reef',null,p,'e',i);assert(at(p.bf,L[0]));assert(now(L[0]).tap);run('Risen Reef',null,p,'e',i);assert(at(p.hand,L[1]));run('Risen Reef',null,p,'e',i);assert.equal(p.hand.length,1);
});
check('197 Delver of Secrets turns only for an instant or sorcery, and the card stays on top',()=>{
  const i=put('Delver of Secrets');lib(p,'Hill Giant');run('Delver of Secrets',null,p,'u',i);assert(!i.f);
  const [a]=lib(p,'Shock');run('Delver of Secrets',null,p,'u',i);assert(i.f);assert.equal(p.lib[0].id,a.id);
});
check('197 Loot: the limit is the number of lands, counted when it resolves',()=>{
  const i=put('Loot, Exuberant Explorer');for(let n=0;n<4;n++)put('Forest');
  const L=lib(p,'Shivan Dragon','Hill Giant','Shock','Shock','Shock','Shock','Forest');
  run('Loot, Exuberant Explorer',null,p,'a',i);assert(at(p.bf,L[1]));assert(!at(p.bf,L[0]));assert.equal(p.lib.length,6);assert.equal(p.lib[0].k,'Forest');
});
check('197 Velomachus casts an instant or sorcery up to its power for free',()=>{
  const i=put('Velomachus Lorehold');const L=lib(p,'Hill Giant','Divination','Forest','Forest','Forest','Forest','Forest');
  run('Velomachus Lorehold',null,p,'k',i);assert(at(p.gy,L[1]));assert(!at(p.gy,L[0]));
});
check('197 Genesis Ultimatum: permanents enter, the rest goes to the hand',()=>{
  const L=lib(p,'Forest','Hill Giant','Shock','Forest','Divination','Shock');run('Genesis Ultimatum');
  assert(at(p.bf,L[0]));assert(at(p.bf,L[1]));assert(at(p.hand,L[2]));assert(at(p.hand,L[4]));assert.equal(p.lib.length,1);
});

// ---------- 198 coming back from the graveyard ----------
const enter=(k,seat=p)=>{const i=put(k,seat,'hand'),x=E.move(i,'bf',{c:seat.i});E.etb(x);E.sba();flush();return x};
check('198 Dragon Breath comes back on the big creature that entered, also on that of an opponent only if it may enchant it',()=>{
  const a=put('Dragon Breath',p,'gy');enter('Hill Giant');assert(at(p.gy,a),'mana value too low');
  const x=enter('Shivan Dragon');assert(at(p.bf,a));assert.equal(now(a).at,x.id);assert(E.has(now(x),'H'));
});
check('198 Dragon Breath stays in the graveyard when the creature has left or has protection from red',()=>{
  const a=put('Dragon Breath',p,'gy'),src=a,f=E.card(a).fx.find(f=>f.op==='bre'),x=put('Shivan Dragon',p,'gy');
  E.apply({...f,pay:null},p,src,undefined,{g:g.nid++,id:a.id,subj:{id:x.id}});assert(at(p.gy,a));
});
check('198 Vengevine: only with the second creature spell of the turn, not with other spells',()=>{
  const a=put('Vengevine',p,'gy');Object.assign(p,{sp:0,spn:0,pool:{G:20,R:20,C:20}});
  const cast=k=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0});flush()};
  cast('Grizzly Bears');assert(at(p.gy,a));cast('Divination');assert(at(p.gy,a));cast('Grizzly Bears');assert(at(p.bf,a));
  E.move(now(a),'gy');const gone=p.gy.at(-1);cast('Grizzly Bears');assert(at(p.gy,gone),'the third does nothing');
});
check('198 Darklight Phoenix and Lightning Phoenix look at this turn',()=>{
  const a=put('Darklight Phoenix',p,'gy');g.died=1;E.evp('bc',p);E.sba();flush();assert(at(p.gy,a));
  g.died=2;E.evp('bc',p);E.sba();flush();assert(at(p.bf,a));
  p.pool={R:5};const b=put('Lightning Phoenix',p,'gy');q.dmgd=2;E.evp('z',p);E.sba();flush();assert(at(p.gy,b));
  put('Mountain');q.dmgd=3;E.evp('z',p);E.sba();flush();assert(at(p.bf,b));
});
check('198 Retrofitted Transmogrant enters tapped with two counters',()=>{
  const a=put('Retrofitted Transmogrant',p,'gy'),f=E.card(a).fx.find(f=>f.op==='bre');
  E.apply(f,p,a,undefined,{g:g.nid++,id:a.id});assert(at(p.bf,a));assert(now(a).tap);assert.equal(counters(now(a)),2);
});
check('196 Orcish Captain: only an Orc can be chosen; the same Orc gets +2/+0 or -0/-2; without an Orc nothing is flipped',()=>{
  const i=put('Orcish Captain'),x=put('Orcish Oriflamme'),o=put('Ironclaw Orcs');
  coins([1],()=>run('Orcish Captain',o.id,p,'a',i));assert.equal(E.pow(now(o)),4);
  coins([0],()=>run('Orcish Captain',o.id,p,'a',i));assert(!on(o));assert(on(x));
  const v=put('Serra Angel');coins([1],()=>run('Orcish Captain',v.id,p,'a',i));assert.equal(E.pow(now(v)),4);coins([1],()=>run('Orcish Captain',null,p,'a',i));assert.equal(E.pow(now(v)),4);
});
check('196 Mana Crypt still deals 3 damage only after a lost flip, and it counts as a flip',()=>{
  const i=put('Mana Crypt');put('Tavern Scoundrel');
  coins([0],()=>run('Mana Crypt',null,p,'u',i));assert.equal(p.life,37);coins([1],()=>run('Mana Crypt',null,p,'u',i));assert.equal(p.life,37);assert.equal(tokens().length,2);
});
check('196 Entangling Trap keeps the creature tapped only after a won clash',()=>{
  r.dead=s.dead=1;
  for(const [a,b,won] of [['Hill Giant','Forest',1],['Forest','Hill Giant',0]]){
    p.bf=[];q.bf=[];put('Entangling Trap');const x=put('Serra Angel',q);
    lib(p,a,'Forest');lib(q,b,'Forest');run('Oaken Brawler',null,p,'e');
    assert(now(x).tap);assert.equal(!!now(x).frz,!!won);
  }
});
check('196 Goblin King also helps the Goblins of others, but not itself',()=>{
  const k=put('Goblin King'),x=put('Raging Goblin',q),a=put('Serra Angel',q);
  assert.equal(E.pow(x),2);assert.equal(E.pow(k),2);assert.equal(E.pow(a),4);
});
check('review R58: the channel of Ghost-Lit Stalker carries its sorcery timing',()=>{
  const f=E.card(put('Ghost-Lit Stalker',p,'hand')).fx.find(f=>f.tr[0]==='y');assert.equal(f.cnd,'srs');
});
check('review R59: Wayspeaker Bodyguard returns only permanent cards',()=>{
  const b=put('Lightning Bolt',p,'gy');run('Wayspeaker Bodyguard',null,p,'e');assert(!at(p.hand,b));
  const i=put('Sol Ring',p,'gy');run('Wayspeaker Bodyguard',null,p,'e');assert(at(p.hand,i));assert(!at(p.hand,b));
});
check('review R60: the caster takes the best card that fits, not the opponent a land',()=>{
  for(const [k,best] of [["Auntie's Sentence",'Serra Angel'],['Cerebral Confiscation','Serra Angel'],['Entomber Exarch','Day of Judgment'],['Poison the Waters','Serra Angel'],['Splitting Headache','Serra Angel']]){
    q.hand=[];q.gy=[];r.dead=s.dead=1;for(const c of ['Forest','Serra Angel','Day of Judgment'])if(c===best||c!=='Day of Judgment'||k==='Entomber Exarch')put(c,q,'hand');
    const i=put(k,p,'gy'),f=E.card(i).fx.filter(f=>f.op==='Q').at(-1);
    E.apply({...f,m:0,tp:1,tf:1},p,i,undefined,{g:g.nid++,id:i.id,p:0});flush();assert.deepEqual(q.gy.map(name),[best],k);
  }
});
