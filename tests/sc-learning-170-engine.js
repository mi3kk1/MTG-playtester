// Requests 170 to 172, the computer side (a person: tests/server/learning-170.test.mjs). Run from src after the build.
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
const flush=()=>{for(let n=0;g.stack.length&&n<40;n++)E.resolve();assert.equal(g.stack.length,0)};
const enter=(k,seat=p,extra={})=>{const i=put(k,seat,'bf',extra);E.etb(i);flush();return i};
const lives=()=>g.players.map(x=>x.life),total=()=>lives().reduce((a,x)=>a+x);
const named=(seat,name)=>seat.bf.filter(i=>E.card(i).n===name);
const event=(tr,seat,it={})=>{E.evp(tr,seat,it);flush()};
// the token or emblem a card's effect with that operation makes
function make(k,op='O',seat=p){
  const src=put(k,seat,'gy'),c=E.find(k),f=[...c.fx,...c.back?.fx||[]].find(f=>f.op===op);
  assert(f,k+' '+op);
  E.apply({...f,tr:'S'},seat,src,undefined,{g:g.nid++});flush();
  seat.gy=seat.gy.filter(i=>i!==src);
  return op==='emb'?seat.em.at(-1):seat.bf.at(-1);
}
const emblem=(k,seat)=>make(k,'emb',seat);

check('170 a token has the abilities its creator prints',()=>{
  const bird=make('Choco-Comet');
  assert.equal(E.pow(bird),2);enter('Forest');assert.equal(E.pow(bird),3);
  enter('Forest',q);assert.equal(E.pow(bird),3,'only your lands');
  const devil=make('Dance with Devils');
  const before=total();E.move(devil,'gy');flush();
  assert.equal(total(),before-1);
});
check('170 a token without the text stays apart from the one with it',()=>{
  const a=make('Dance with Devils'),plain=E.tokIx('{Devil~1/1~R~~Token Creature Devil');
  assert(E.card(a).fx.length);
  assert.notEqual(plain,a.t);assert.equal(E.TOK[plain].fx.length,0);
});
check('170 tokens and emblems keep working in a loaded game',()=>{
  make('Choco-Comet');emblem('Vivien Reid');
  E.G=JSON.parse(JSON.stringify(g));g=E.G;p=g.players[0];
  const bird=p.bf[0];assert.equal(E.pow(bird),4);enter('Forest');assert.equal(E.pow(bird),5);
});
check('170 a mana token',()=>{
  const elf=make('Llanowar Mentor');
  assert.equal(E.card(elf).n,'Llanowar Elves');assert.equal(E.card(elf).mana.c,'G');
});
check('170 an equipment token',()=>{
  const axe=make('Iron Hills Blacksmith'),b=put('Grizzly Bears');
  assert(E.card(axe).eq);axe.at=b.id;assert.equal(E.pow(b),3);
});
check('170 emblems: static abilities reach only your creatures',()=>{
  const b=put('Grizzly Bears'),o=put('Grizzly Bears',q);
  emblem('Vivien Reid');E.sba();
  assert.equal(E.pow(b),4);assert(E.has(b,'V')&&E.has(b,'T')&&E.has(b,'I'));
  assert.equal(E.pow(o),2);assert(!E.has(o,'T'));
});
check('170 emblems: two of them add up and survive a sweep',()=>{
  emblem('Vivien Reid');emblem('Vivien Reid');
  const b=put('Grizzly Bears');assert.equal(E.pow(b),6);
  E.apply({tr:'S',op:'W',a:['caepl','x','A']},p,put('Grizzly Bears',p,'gy'),undefined,{});flush();
  assert.equal(p.em.length,2);assert.equal(E.pow(put('Grizzly Bears')),6);
});
check('170 emblems: triggers for a land, life, an upkeep and the end step',()=>{
  emblem('Koth, Fire of Resistance');
  let t=total();enter('Forest');assert.equal(total(),t);
  enter('Mountain',q);assert.equal(total(),t,'not for an opponent\'s Mountain');
  enter('Mountain');assert.equal(total(),t-4);
  emblem('Ajani, Adversary of Tyrants');
  event('z',q);assert.equal(named(p,'Cat').length,0);
  event('z',p);assert.equal(named(p,'Cat').length,3);
});
check('170 an emblem for each opponent works for its owner',()=>{
  const src=put('Chandra, Awakened Inferno',p,'gy'),f=E.find('Chandra, Awakened Inferno').fx.find(f=>f.op==='emb');
  E.apply(f,p,src,undefined,{});
  assert.deepEqual(g.players.map(x=>x.em.length),[0,1,1,1]);
  event('u',q);assert.deepEqual(lives(),[40,39,40,40]);
  event('u',p);assert.deepEqual(lives(),[40,39,40,40]);
});
const pay=n=>{for(let k=0;k<n;k++)for(const l of ['Mountain','Island','Swamp','Forest','Plains'])put(l)};
const cast=(k,seat=p)=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:E.canCast(seat,i),x:0});flush();return i};
check('170 emblems: a creature dies, a card is drawn, a spell is cast',()=>{
  emblem('Liliana, Heretical Healer');
  const b=put('Grizzly Bears',q);E.move(b,'gy');flush();
  E.runEndStep(p);flush();
  assert(p.bf.includes(p.bf.find(i=>i.id===b.id)),'back at the end step, under your control');
  p.em=[];emblem('Teferi, Hero of Dominaria');
  const o=put('Hill Giant',q);E.draw(p,1);flush();
  assert(!q.bf.includes(o),'the drawn card exiles an opponent\'s permanent');
  const n=q.hand.length;E.draw(q,1);flush();assert.equal(q.hand.length,n+1);
});
check('170 emblems: spells cast, cheaper artifacts, granted abilities',()=>{
  pay(2);emblem('Chandra, Torch of Defiance');
  const t=total();cast('Grizzly Bears');assert.equal(total(),t-5);
  const ring=put('Mind Stone',p,'hand'),was=E.costOf(p,ring).extra;
  emblem('Saheeli, Filigree Master');
  assert.equal(E.costOf(p,ring).extra,was-1);
  assert.equal(E.costOf(q,put('Mind Stone',q,'hand')).extra,was);
  const land=put('Mountain');assert.equal(E.abils(land).length,0);
  emblem('Koth of the Hammer');
  assert.equal(E.abils(land).length,1);assert.equal(E.abils(put('Forest')).length,0);
  assert.equal(E.abils(put('Mountain',q)).length,0);
});
check('170 emblems: "at the beginning of each opponent\'s upkeep"',()=>{
  emblem('Sorin, Solemn Visitor');
  const a=put('Grizzly Bears',q),b=put('Grizzly Bears',r);
  event('uO',p,{xc:1});assert(!q.bf.includes(a)&&r.bf.includes(b));
});
check('170 emblems: the other triggers in use',()=>{
  const n=(k,run,want,msg)=>{p.em=[];emblem(k);const f=E.card(p.em[0]).fx;assert(f.length,k);const a=run();assert.deepEqual(a,want,k+(msg||''))};
  n('Domri, Chaos Bringer',()=>{event('zA',p,{xc:0});event('zA',p,{xc:1});return p.bf.length},2);
  p.bf=[];n('Professor Dellian Fel',()=>{const t=total();E.gain(p,3);flush();return total()-t},0);
  for(let k=0;k<4;k++)put('Forest');
  n('Wrenn and One',()=>{event('f1',p);return p.pool.G||0},0);
  n('Garruk, Caller of Beasts',()=>{p.lib.push(put('Hill Giant',p,'hand'));p.hand=[];const b=p.bf.length;cast('Grizzly Bears');return p.bf.length>b},true);
  n('Kaito, Bane of Nightmares',()=>{const b=put('Ninja of the Deep Hours');return E.pow(b)},3);
  n('Narset of the Ancient Way',()=>{const t=total();put('Island');put('Island');cast('Opt');return total()-t},-2);
});
check('170 a player who is out of the game has no emblem triggers',()=>{
  emblem('Koth, Fire of Resistance');p.dead=true;
  const t=total();put('Mountain');event('n',p,{});assert.equal(total(),t);
});
check('171 a size that counts, also on a token',()=>{
  put('Forest');put('Forest');
  const t=enter('Kalonian Twingrove'),k=named(p,'Treefolk Warrior')[0];
  assert.deepEqual([E.pow(t),E.tou(t),E.pow(k),E.tou(k)],[2,2,2,2]);
  put('Forest',q);assert.equal(E.pow(k),2);
  put('Forest');assert.deepEqual([E.pow(k),E.tou(k)],[3,3]);
  p.bf=p.bf.filter(i=>E.card(i).n!=='Forest');E.sba();
  assert.equal(named(p,'Treefolk Warrior').length,0,'0/0 dies');
});
check('171 "1 plus" is counted once',()=>{
  const a=put('Allosaurus Rider');for(let n=0;n<3;n++)put('Forest');
  assert.deepEqual([E.pow(a),E.tou(a)],[4,4]);
  const v=put("Gaea's Avenger");put('Sol Ring');put('Sol Ring',q);put('Sol Ring',r);
  assert.equal(E.pow(v),3);
  const m=put('Mwonvuli Ooze',p,'bf',{age:2});assert.deepEqual([E.pow(m),E.tou(m)],[5,5]);
});
check('172 the sum of two counts',()=>{
  const d=put('Dauntless Dourbark');put('Forest');put('Forest');put('Forest',q);
  assert.equal(E.pow(d),3);assert(!E.has(d,'T'));
  put('Dauntless Dourbark');assert.equal(E.pow(d),4);assert(E.has(d,'T'));
  put('Grizzly Bears',q);put('Sol Ring');
  E.apply(E.find('War Report').fx[0],p,put('War Report',p,'gy'),undefined,{});flush();
  assert.equal(p.life,44);
});
check('173 a planeswalker pays the X of "−X"',()=>{
  const c=put('Chandra, Awakened Inferno',p,'bf',{loy:6}),f=E.card(c).fx.find(f=>f.tr==='L-X');
  assert.equal(E.abil(p,c,f,{x:4}).loy,-4);assert.equal(E.abil(p,c,f,{x:7}),null);assert.equal(E.abil(p,c,f,{x:-1}),null);assert.equal(E.abil(p,c,f,{x:1.5}),null);
  put('Hill Giant',q);
  assert.deepEqual([E.abil(p,c,f).x,E.abil(p,c,f).loy],[3,-3],'a computer player takes just enough');
});
check('170 "a permanent card" from the library is no instant, and the Fish comes with the tapping',()=>{
  emblem('Tezzeret, Artifice Master');
  p.lib=[];put('Cruel Ultimatum',p,'lib');put('Grizzly Bears',p,'lib');event('z',p);
  assert.deepEqual([named(p,'Grizzly Bears').length,p.hand.length],[1,0]);
  p.em=[];p.lib=[];put('Cruel Ultimatum',p,'lib');emblem('Tezzeret, Artifice Master');event('z',p);
  assert.deepEqual([p.hand.length,p.lib.length],[0,1],'nothing to find');
  const own=put('Craw Wurm'),b=put('Hill Giant',q);
  assert(!E.find('Sleep with the Fishes').un);enter('Sleep with the Fishes');
  assert(b.tap&&!own.tap,'an Aura that keeps a creature tapped goes on an opponent\'s');assert.equal(named(p,'Fish').length,1);
  put('Island');put('Island');put('Island');const g2=put('Hill Giant',r);r.bf=[g2];q.bf=[];cast('Claustrophobia');
  assert(g2.tap&&!own.tap);
});
console.log(tests+' checks passed');
