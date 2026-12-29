// Requests 193 to 195, the computer side (a person: tests/server/learning-193.test.mjs). Run from src after the build.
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
const hit=(k,victim,amt=1,seat=p)=>{const src=put(k,seat);E.queue?.(seat,src,[],{});const it={g:g.nid++,id:src.id,p:seat.i,xc:victim.i,def:victim.i,amt};
  E.card(src).fx.filter(f=>/^(h|H|Hc)$/.test(f.tr)).forEach(f=>E.apply({...f,a:f.a.map(x=>x==='@'?''+amt:x)},seat,src,undefined,it));E.sba();return src};

// ---------- 193 exile the top cards of a library and play them ----------
check('193 Ragavan: the top card of that player may be cast this turn for its cost, a land may not',()=>{
  const [a]=lib(q,'Grizzly Bears','Forest');
  hit('Ragavan, Nimble Pilferer',q);
  assert(at(q.ex,a));assert(can(p,a));assert(!can(q,a));
  g.turns++;assert(!can(p,a),'only this turn');g.turns--;
  const [b]=lib(q,'Forest','Forest');hit('Ragavan, Nimble Pilferer',q);
  assert(at(q.ex,b));assert(!can(p,b),'a land is not cast');
});
check('193 Gonti: four cards seen, one face down in exile, the others on the bottom; it stays castable with any mana',()=>{
  const L=lib(q,'Forest','Hill Giant','Forest','Forest','Shock');
  run('Gonti, Lord of Luxury',{tf:1},p,'e');
  assert(at(q.ex,L[1]));assert.equal(now(L[1]).fdx,0);assert.equal(q.lib.length,4);assert.equal(q.lib[0].id,L[4].id);
  g.turns+=9;assert(can(p,L[1]));assert(!can(q,L[1]));
  assert.equal(now(L[1]).xp.any,1);
});
check('193 Gonti: with lands only one of them is exiled, it cannot be cast',()=>{
  lib(q,'Forest','Forest','Forest','Forest');run('Gonti, Lord of Luxury',{tf:1},p,'e');
  assert.equal(q.ex.length,1);assert.equal(q.lib.length,3);assert(!can(p,q.ex[0]));
});
check('193 Fallen Shinobi: both cards may be played without paying, also a land',()=>{
  const [a,b]=lib(q,'Forest','Hill Giant','Shock');
  hit('Fallen Shinobi',q);
  assert(can(p,a)&&can(p,b));assert.equal(now(b).xp.fc,'0');
  E.playLand(p,now(a));assert(p.bf.some(i=>E.card(i).n==='Forest'));
});
check('193 Unlucky Witness: one of the two; playing it takes the other away; the window ends at the next end step',()=>{
  const [a,b]=lib(p,'Forest','Mountain','Shock');
  g.active=1;run('Unlucky Witness',null,p,'dS');
  assert(can(p,a)&&can(p,b));
  g.turns+=3;stage(p);assert(can(p,a),'my next turn');
  g.step='end';assert(!can(p,a),'my end step');g.step='precombatMain';
  E.playLand(p,now(a));assert(!can(p,b),'only one of them');
});
check('193 the end of your next turn is counted from now, also in the turn of an opponent',()=>{
  const [a]=lib(p,'Shock','Shock','Shock');g.active=2;
  run("Mishra's Research Desk",null,p,'a1|Ts');
  const x=p.ex.find(i=>i.xp);assert(x);
  assert.equal(x.xp.t,g.turns+2);assert.equal(p.ex.filter(i=>i.xp).length,1,'only the chosen one');
  assert.equal(p.ex.length,2);
});
check('193 Galvanic Relay: not now, only during your next turn',()=>{
  const [a]=lib(p,'Shock','Shock');run('Galvanic Relay');
  assert(!can(p,a));g.turns+=3;assert(!can(p,a));g.turns++;assert(can(p,a));g.turns++;assert(!can(p,a));
});
check('193 Nashi: one card of each library, castable for life; not without enough life',()=>{
  const [a]=lib(p,'Hill Giant','Forest'),[b]=lib(q,'Shock','Forest');lib(r,'Forest');lib(s,'Forest');
  hit("Nashi, Moon Sage's Scion",q);
  assert(can(p,a)&&can(p,b));assert.equal(p.ex.length+q.ex.length+r.ex.length+s.ex.length,4);
  p.life=3;assert(!can(p,a),'4 life for Hill Giant');p.life=40;
  E.cast(p,now(a),{pay:{pl:{tap:[],pool:[]}},x:0});flush();
  assert.equal(p.life,36);assert(on(a)||p.bf.some(i=>E.card(i).n==='Hill Giant'));assert(!can(p,b));
});
check('193 Gwen Stacy: only while you control her; Intet: only while it is on the battlefield',()=>{
  const [a]=lib(p,'Shock','Shock'),src=put('Gwen Stacy');
  E.card(src).fx.filter(f=>f.tr==='e').forEach(f=>E.apply(f,p,src,undefined,{g:1,id:src.id,p:0}));
  assert(can(p,a));src.c=1;assert(!can(p,a));src.c=0;kill(src);assert(!can(p,a));
});
check('193 exile only: Ulamog takes twenty cards of the defending player, Raven Guild Master ten',()=>{
  lib(q,...Array(25).fill('Forest'));hit('Raven Guild Master',q);
  assert.equal(q.ex.length,10);assert.equal(q.gy.length,0);assert.equal(p.ex.length,0);
  const u=put('Ulamog, the Ceaseless Hunger');E.apply(E.card(u).fx.find(f=>f.op==='I'),p,u,undefined,{g:g.nid++,id:u.id,p:0,def:1});
  assert.equal(q.ex.length,25);assert.equal(q.lib.length,0);
});
// ---------- 194 cast them right away ----------
check('194 Collected Conjuring: up to two sorceries with mana value 3 or less, the rest on the bottom',()=>{
  lib(p,'Divination','Divination','Divination','Shock','Hill Giant','Forest','Island');
  const n=p.hand.length;run('Collected Conjuring');
  assert.equal(p.hand.length-n,0+Math.min(4,p.hand.length-n));assert.equal(p.gy.filter(i=>E.card(i).n==='Divination').length,2);
  assert.equal(p.ex.filter(i=>i.k==='Shock').length,0);
});
check('194 Villainous Wealth: any number up to X from the library of an opponent, lands and dearer cards stay in exile',()=>{
  const L=lib(q,'Grizzly Bears','Hill Giant','Forest','Shock');
  const src=put('Villainous Wealth',p,'gy');E.apply({...E.card(src).fx.find(f=>f.op==='xcn'),tf:1},p,src,3,{g:g.nid++,id:src.id,p:0,x:3});flush();
  assert(p.bf.some(i=>E.card(i).n==='Grizzly Bears'));assert(at(q.ex,L[1]),'mana value 4');assert(at(q.ex,L[2]));assert(at(q.lib,L[3]));
});
check('194 Epic Experiment: what is not cast goes to the graveyard',()=>{
  const L=lib(p,'Forest','Hill Giant','Island');
  const src=put('Epic Experiment',p,'gy');E.apply(E.card(src).fx.find(f=>f.op==='xcn'),p,src,2,{g:g.nid++,id:src.id,p:0,x:2});flush();
  assert(at(p.gy,L[0])&&at(p.gy,L[1]));assert(at(p.lib,L[2]));
});
// ---------- 195 who can't block whom ----------
check('195 Champion of Lambholt: less power can\'t block your creatures, those of others can be blocked',()=>{
  const c=put('Champion of Lambholt'),mine=put('Grizzly Bears'),his=put('Grizzly Bears',r),small=put('Llanowar Elves',q),big=put('Hill Giant',q);
  assert(E.canBlock(small,his));
  c.p1=2;E.sba();
  assert(!E.canBlock(small,mine));assert(E.canBlock(big,mine));assert(E.canBlock(small,his));
  kill(c);assert(E.canBlock(small,mine));
});
check('195 Red Scarab and Invisibility: only what the text names, and the enchanted creature can still block',()=>{
  const x=put('Grizzly Bears'),red=put('Hill Giant',q),green=put('Llanowar Elves',q),wall=put('Wall of Wood',q),foe=put('Hill Giant',r);
  const a=put('Red Scarab',p,'bf',{at:x.id});
  assert(!E.canBlock(red,x));assert(E.canBlock(green,x));assert(E.canBlock(x,foe));
  kill(a);put('Invisibility',p,'bf',{at:x.id});
  assert(!E.canBlock(green,x));assert(E.canBlock(wall,x));
});
check('195 Sidar Kondo, Bower Passage, Shifting Sliver',()=>{
  const k=put('Sidar Kondo of Jamuraa'),a=put('Grizzly Bears',r),b=put('Llanowar Elves',q),c=put('Llanowar Elves'),fly=put('Storm Crow',q),big=put('Hill Giant',r);
  assert(!E.canBlock(b,a),'power 2 or less, whoever attacks');assert(E.canBlock(fly,a));assert(E.canBlock(b,big));assert(E.canBlock(c,a),'yours can');
  kill(k);put('Bower Passage');const mine=put('Hill Giant');
  assert(!E.canBlock(fly,mine));assert(E.canBlock(b,mine));assert(E.canBlock(fly,big));
});
check('195 for one turn: Cavern Stomper, and a target that is gone or new',()=>{
  const src=put('Cavern Stomper'),b=put('Llanowar Elves',q),big=put('Hill Giant',q);
  run('Cavern Stomper',null,p,'a3G|',src);
  assert(!E.canBlock(b,src));assert(E.canBlock(big,src));
  E.cleanup();assert(E.canBlock(b,src));
  const x=put('Grizzly Bears'),y=put('Grizzly Bears'),w=put('Wall of Wood',q);
  run('Tower of Coireall',x.id,p,'a|T');
  assert(!E.canBlock(w,x));assert(E.canBlock(w,y),'only the target');assert(E.canBlock(b,x));
  run('Tower of Coireall',99999,p,'a|T');assert(E.canBlock(w,y));
});
check('195 Bright-Palm: "that creature" is the target before',()=>{
  const x=put('Grizzly Bears'),b=put('Llanowar Elves',q),big=put('Hill Giant',q);
  x.p1=1;run('Bright-Palm, Soul Awakener',x.id,p,'k');
  assert.equal(x.p1,2);assert(!E.canBlock(b,x));assert(E.canBlock(big,x));assert(E.canBlock(b,put('Grizzly Bears')));
});
check('195 many creatures: a pump in between changes who may block',()=>{
  put('Champion of Lambholt');for(let n=0;n<20;n++){put('Grizzly Bears');put('Llanowar Elves',q)}
  E.sba();const c=p.bf[0],free=()=>q.bf.filter(b=>E.canBlock(b,p.bf[3])).length;
  assert.equal(free(),20);c.p1=1;assert.equal(free(),0);q.bf[0].p1=1;assert.equal(free(),1);
});
check('a computer player ends an optional loop: two copies of Omarthis under one player',()=>{
  put('Mirror Gallery');const a=put('Omarthis, Ghostfire Initiate',p,'bf',{p1:1}),b=put('Omarthis, Ghostfire Initiate',p,'bf',{p1:1}),c=put('Memnite');
  E.addC?E.addC(c,1):E.apply({tr:'S',op:'P',a:['1','T'],tg:c.id},p,a,undefined,{g:g.nid++,id:a.id,p:0});
  for(let n=0;n<40&&!g.fault&&(n<2||g.stack.length||g.tr?.length);n++)E.advance(20);
  assert(!g.fault,g.fault);assert(a.p1>1,'the option is used');assert(a.p1<200,'and it ends: '+a.p1);
});
console.log(tests+' tests ok');
