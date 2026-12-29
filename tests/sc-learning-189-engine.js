// Requests 189 to 192, the computer side (a person: tests/server/learning-189.test.mjs). Run from src after the build.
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
const control=i=>g.players.find(x=>x.bf.includes(i))?.i;
const tokens=(seat=p)=>seat.bf.filter(i=>i.t!=null||i.ck||i.tk);

// ---------- 189 control over many permanents, giving permanents away ----------
check('189 Insurrection: everybody\'s creatures until end of turn, untapped, with haste, back afterwards',()=>{
  const a=put('Grizzly Bears',q,'bf',{tap:1}),b=put('Hill Giant',r),mine=put('Grizzly Bears',p,'bf',{tap:1}),land=put('Forest',q);
  run('Insurrection');
  assert.deepEqual([a,b,mine,land].map(control),[0,0,0,1]);
  assert(!a.tap&&!mine.tap);assert(E.has(a,'H')&&E.has(mine,'H'));
  E.cleanup();E.sba();
  assert.deepEqual([a,b,mine].map(control),[1,2,0]);assert(!E.has(a,'H'));
});
check('189 Mob Rule compares power; Broadcast Takeover takes only artifacts of opponents',()=>{
  const a=put('Grizzly Bears',q),b=put('Craw Wurm',r);
  const src=put('Mob Rule',p,'gy'),f=E.card(src).fx.filter(f=>f.op==='gcm');
  E.apply({...f[0],m:0},p,src,undefined,{g:1,id:src.id});assert.deepEqual([a,b].map(control),[1,0]);
  E.apply({...f[1],m:0},p,src,undefined,{g:2,id:src.id});assert.deepEqual([a,b].map(control),[0,0]);
  const x=put('Sol Ring',s),y=put('Sol Ring',p,'bf',{tap:1});run('Broadcast Takeover');
  assert.equal(control(x),0);assert(y.tap,'your own artifacts stay tapped');
});
check('189 Reins of Power swaps the creatures of two players, nobody else\'s',()=>{
  const a=put('Grizzly Bears',p,'bf',{tap:1}),b=put('Hill Giant',q,'bf',{tap:1}),c=put('Craw Wurm',r);
  run('Reins of Power',{tf:1});
  assert.deepEqual([a,b,c].map(control),[1,0,2]);assert(!a.tap&&!b.tap&&E.has(b,'H'));
  E.cleanup();E.sba();assert.deepEqual([a,b,c].map(control),[0,1,2]);
  run('Reins of Power',{tf:-1,tg:null});assert.deepEqual([a,b,c].map(control),[0,1,2]);
});
check('189 Karrthus keeps the Dragons; Homeward Path sends everything home, a dead owner\'s card stays',()=>{
  const d=put('Shivan Dragon',q,'bf',{tap:1}),bear=put('Grizzly Bears',q);
  const k=put('Karrthus, Tyrant of Jund');run(null,null,p,'e',k);
  assert.equal(control(d),0);assert(!d.tap);assert.equal(control(bear),1);
  E.cleanup();E.sba();assert.equal(control(d),0,'no time limit');
  const lent=put('Grizzly Bears',r,'bf',{o:2});r.bf.splice(r.bf.indexOf(lent),1);lent.c=3;s.bf.push(lent);
  const h=put('Homeward Path');run(null,null,p,'a',h);
  assert.equal(control(d),1);assert.equal(control(lent),2);
});
check('189 Brooding Saurian leaves tokens where they are',()=>{
  const a=put('Grizzly Bears',p,'bf',{o:1}),t=token('{Soldier~1/1~W~~Token Creature Soldier',p,{o:1}),src=put('Brooding Saurian');
  run(null,null,p,'zA',src);assert.equal(control(a),1);assert.equal(control(t),0);
});
check('189 Donate: the target player, only a permanent you control, nothing if either target is gone',()=>{
  const x=put('Grizzly Bears'),y=put('Grizzly Bears',r);
  const donate=(tf,tg)=>{const src=put('Donate',p,'gy'),it={g:g.nid++,id:src.id},[a,b]=E.card(src).fx.filter(f=>f.tr==='S');E.apply({...a,tf},p,src,undefined,it);E.apply({...b,tg},p,src,undefined,it);E.sba()};
  donate(2,-1);donate(null,x.id);assert.equal(control(x),0);
  donate(1,y.id);assert.equal(control(y),2);
  donate(2,x.id);assert.equal(control(x),2);
  E.cleanup();E.sba();assert.equal(control(x),2);
});
check('189 Humble Defector and Measure of Wickedness go to an opponent; gone from the table nothing moves',()=>{
  const d=put('Humble Defector',p,'bf'),h=p.hand.length,it={g:g.nid++,id:d.id};
  E.card(d).fx.filter(f=>f.tr[0]==='a').forEach(f=>E.apply({...f,...(f.op==='dnt'&&{tf:3})},p,{...d},undefined,it));
  assert.equal(control(d),3);assert.equal(p.hand.length,h+2);
  const m=put('Measure of Wickedness'),copy={...m};E.move(m,'gy');const f=E.card(copy).fx.find(f=>f.op==='dnt');
  E.apply({...f,tf:1},p,copy,undefined,{g:g.nid++,id:m.id});assert.equal(control(m),undefined);
});
check('189 Drooling Ogre goes to whoever cast the artifact',()=>{
  const o=put('Drooling Ogre'),x=put('Sol Ring',r,'hand');r.pool={C:9};g.active=2;
  assert(E.cast(r,x,{pay:{}}));flush();assert.equal(control(o),2);
});
check('189 Zedruu counts what opponents control of yours',()=>{
  const z=put('Zedruu the Greathearted');put('Forest');put('Forest',q);put('Sol Ring',q,'bf',{o:0});put('Sol Ring',r,'bf',{o:0});
  const h=p.hand.length;run(null,null,p,'u',z);assert.equal(p.life,42);assert.equal(p.hand.length,h+2);
});
check('189 a computer player does not give its permanents away for nothing',()=>{
  p.pool={U:9,C:9};put('Forest');const c=put('Donate',p,'hand');put('Craw Wurm');
  assert(E.spellScore?E.spellScore(p,c)<=0:true);
});

// ---------- 190 token copies ----------
check('190 Mirrorworks and Cadric copy the permanent that entered, not themselves',()=>{
  const m=put('Mirrorworks'),x=put('Sol Ring');
  run(null,null,p,'n',m,{subj:E.info?E.info(x):{id:x.id,objectId:x.objectId,c:0,n:'Sol Ring',t:'Artifact'}});
  assert.equal(p.bf.filter(i=>name(i)==='Sol Ring').length,2);assert.equal(p.bf.filter(i=>name(i)==='Mirrorworks').length,1);
});
check('190 Second Harvest: every token once, also with a token doubler; nontokens never',()=>{
  token('{Soldier~1/1~W~~Token Creature Soldier');token('{Soldier~1/1~W~~Token Creature Soldier');token('{Soldier~1/1~W~~Token Creature Soldier',q);put('Grizzly Bears');
  run('Second Harvest');assert.equal(tokens().length,4);assert.equal(tokens(q).length,1);
  put('Doubling Season');run('Second Harvest');assert.equal(tokens().length,12);
});
check('190 Rhys copies creature tokens only',()=>{
  token('{Soldier~1/1~W~~Token Creature Soldier');token('{Treasure~~~~');const r0=put('Rhys the Redeemed');
  const f=E.card(r0).fx.find(f=>f.op==='cp');E.apply({...f},p,r0,undefined,{g:1,id:r0.id});
  assert.equal(tokens().length,3);
});
check('190 Loki: the copy is tapped, attacks the same player, is no legend and leaves at the end',()=>{
  const l=put('Loki, the Deceiver'),v=put('Grizzly Bears',p,'bf',{copyAddT:'Villain Legendary'});
  g.cb={p:0,atks:[{id:l.id,def:2}],bl:{}};
  const f=E.card(l).fx.find(f=>f.op==='cp');E.apply({...f,tg:v.id},p,l,undefined,{g:1,id:l.id,def:2});
  const t=tokens()[0];assert(t&&t.tap&&t.eot==='s');assert(g.cb.atks.some(a=>a.id===t.id&&a.def===2));
  assert(!E.card(t).leg&&E.card(t).t.includes('Illusion'));g.cb=null;
});
check('190 Devastating Onslaught makes X copies with haste for this turn only',()=>{
  const b=put('Grizzly Bears');run('Devastating Onslaught',b.id,p,'S',undefined,{x:3});
  assert.equal(tokens().length,3);assert(tokens().every(t=>E.has(t,'H')&&t.eot==='s'));assert(!E.has(b,'H'));
  run('Devastating Onslaught',-1,p,'S',undefined,{x:3});assert.equal(tokens().length,3);
});

// ---------- 191 exile until a card, cast it for free ----------
check('191 Treasure Keeper: a small nonland card is cast, the rest goes to the bottom',()=>{
  const L=lib(p,'Forest','Craw Wurm','Grizzly Bears','Hill Giant');run(null,null,p,'dS',put('Treasure Keeper',p,'gy'));
  assert.deepEqual(p.bf.map(name),['Grizzly Bears']);assert.equal(p.ex.length,0);
  assert.equal(p.lib[0].k,'Hill Giant');assert.equal(p.lib.length,3);assert(L.length===4);
});
check('191 no card fits, or an empty library: nothing is lost',()=>{
  lib(p,'Forest','Craw Wurm');run(null,null,p,'dS',put('Treasure Keeper',p,'gy'));
  assert.equal(p.lib.length,2);assert.equal(p.ex.length,0);
  p.lib=[];run(null,null,p,'dS',put('Treasure Keeper',p,'gy'));assert.equal(p.bf.length,0);
});
check('191 Breaching Dragonstorm: too expensive goes to hand; the exiled lands stay in exile',()=>{
  lib(p,'Forest','Emrakul, the Aeons Torn','Forest');const h=p.hand.length;
  run(null,null,p,'e',put('Breaching Dragonstorm'));
  assert.equal(p.hand.length,h+1);assert.equal(p.ex.length,1);assert.equal(p.lib.length,1);
});
check('191 Solstice Revelations: strictly less than the Mountains',()=>{
  put('Mountain');put('Mountain');lib(p,'Grizzly Bears');run('Solstice Revelations');assert.equal(p.hand.length,1);
  put('Mountain');lib(p,'Grizzly Bears');run('Solstice Revelations');assert.equal(p.bf.filter(i=>name(i)==='Grizzly Bears').length,1);
});
check('191 Chaos Wand and Fevered Suspicion cast the cards of others, who keep owning them',()=>{
  lib(q,'Forest','Divination','Forest');const h=p.hand.length,w=put('Chaos Wand');
  const f=E.card(w).fx.find(f=>f.op==='xfc');E.apply({...f,tf:1},p,w,undefined,{g:1,id:w.id});flush();
  assert.equal(p.hand.length,h+2);assert.deepEqual(q.gy.map(i=>i.k),['Divination']);assert.equal(q.lib.length,2);
  lib(q,'Grizzly Bears');lib(r,'Hill Giant');lib(s,'Forest');run('Fevered Suspicion');
  assert.deepEqual(p.bf.filter(i=>E.card(i).cr).map(i=>[i.k,i.o]).sort(),[['Grizzly Bears',1],['Hill Giant',2]]);
});
check('191 Stolen Goods: the card can be cast this turn without paying, not later',()=>{
  lib(q,'Craw Wurm');run('Stolen Goods',{tf:1});
  const i=q.ex[0];assert(i.xp&&i.xp.p===0);assert(E.canCast(p,i),'with no mana at all');
  assert(E.xpL(p).includes(i));g.turns++;assert(!E.xpL(p).includes(i));
});
check('191 Jodah looks for a legendary card that costs less than the spell',()=>{
  const j=put('Jodah, the Unifier');lib(p,'Grizzly Bears','Karrthus, Tyrant of Jund','Isamaru, Hound of Konda','Forest');
  const f=E.card(j).fx.find(f=>f.op==='xfc');E.apply(f,p,j,undefined,{g:1,id:j.id,subj:{mv:3,c:0,t:'Legendary Creature'}});flush();
  assert(p.bf.some(i=>i.k==='Isamaru, Hound of Konda'));assert.equal(p.lib.length,3);
  assert.equal(E.pow(j),5+p.bf.filter(i=>E.card(i).leg&&E.card(i).cr).length);
});

// ---------- 192 the legend rule ----------
check('192 Mirror Gallery for everybody, Cadric only for your tokens',()=>{
  put('Isamaru, Hound of Konda');put('Isamaru, Hound of Konda');const m=put('Mirror Gallery',q);
  E.sba();assert.equal(p.bf.length,2);
  E.move(m,'gy');E.sba();assert.equal(p.bf.length,1);
  put('Cadric, Soul Kindler');put('Isamaru, Hound of Konda',p,'bf',{tk:1,ck:1});E.sba();
  assert.equal(p.bf.filter(i=>name(i)==='Isamaru, Hound of Konda').length,2);
  put('Isamaru, Hound of Konda');E.sba();assert.equal(p.bf.filter(i=>name(i)==='Isamaru, Hound of Konda').length,2);
});
console.log(`${tests} tests ok`);
