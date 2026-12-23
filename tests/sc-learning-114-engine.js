// Requests 114 to 116: disturb, "when ~ is put into a graveyard from anywhere", "creatures can't attack you".
// The computer's side, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],pool:{}});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const names=(seat,z='bf')=>seat[z].map(i=>E.card(i).n).sort();
const lands=(k,n,seat=p)=>{for(let j=0;j<n;j++)put(k,seat)};
const spells=seat=>names(seat).filter(n=>!E.find(n).land);

check('114 disturb casts the back face, and that creature goes to exile when it dies',()=>{
  const i=put('Baithook Angler',p,'gy');lands('Island',2);
  const pay=E.gyCast(p,i);assert.equal(pay.gk,'Di');
  E.cast(p,i,{pay,x:0});
  assert.equal(E.card(g.stack[0].c).n,'Hook-Haunt Drifter');
  flush();
  assert.deepEqual([spells(p),names(p,'gy')],[['Hook-Haunt Drifter'],[]]);
  const b=p.bf.find(x=>x.k==='Baithook Angler');assert(E.has(b,'F'));
  E.move(b,'gy');
  assert.deepEqual([names(p,'gy'),names(p,'ex')],[[],['Baithook Angler']]);
});
check('114 the front face dies normally',()=>{
  const i=put('Baithook Angler');E.move(i,'gy');
  assert.deepEqual([names(p,'gy'),names(p,'ex')],[['Baithook Angler'],[]]);
});
check('114 countered: exile; returned to hand: hand',()=>{
  for(const z of ['gy','hand']){
    p.bf=[];p.gy=[];p.hand=[];p.ex=[];g.stack=[];
    const i=put('Baithook Angler',p,'gy');lands('Island',2);
    E.cast(p,i,{pay:E.gyCast(p,i),x:0});
    E.counterIt(q,g.stack[0].id,null,'Test',z==='hand'?{op:'C',a:['A','','','hand']}:undefined);
    assert.deepEqual([names(p,'ex').length,names(p,'hand').length,names(p,'gy').length],z==='hand'?[0,1,0]:[1,0,0],z);
  }
});
check('114 not without the disturb cost',()=>{
  const i=put('Baithook Angler',p,'gy');lands('Island',1);assert.equal(E.gyCast(p,i),null);
});
check('114 an Aura back needs a creature: the computer casts it only with one',()=>{
  put('Twinblade Geist',p,'gy');lands('Plains',3);
  E.aiAct(p);flush();
  assert.deepEqual(names(p,'gy'),['Twinblade Geist'],'no creature: it stays in the graveyard');
  const bear=put('Grizzly Bears');
  const i=p.gy[0];E.cast(p,i,{pay:E.gyCast(p,i),x:0});flush();
  const a=p.bf.find(x=>x.k==='Twinblade Geist');
  assert.equal(a.at,bear.id);assert(E.has(bear,'2'));
  E.move(bear,'gy');E.sba();
  assert.deepEqual([names(p,'ex'),names(p,'gy')],[['Twinblade Geist'],['Grizzly Bears']]);
});
for(const lvl of [0,2])check('114 the computer uses disturb by itself, level '+lvl,()=>{
  g.opts.lvl=lvl;
  put('Beloved Beggar',p,'gy');lands('Plains',6);
  E.aiAct(p);flush();
  assert.deepEqual(spells(p),['Generous Soul']);
});
check('115 put into a graveyard from anywhere: battlefield, hand and library',()=>{
  for(const z of ['bf','hand','lib']){
    p.gy=[];const i=put('Serra Avatar',p,z);
    E.move(i,'gy');assert.equal(g.stack.length,1,z);flush();
    assert.equal(names(p,'gy').length,0,z);assert(p.lib.some(x=>x.id===i.id),z);
    p.lib=p.lib.filter(x=>x.id!==i.id);
  }
});
check('115 a countered spell counts as well',()=>{
  const i=put('Worldspine Wurm',p,'hand');lands('Forest',11);
  E.cast(p,i,{pay:E.canCast(p,i),x:0});E.counterIt(q,g.stack[0].id,null,'Test');flush();
  assert.equal(p.gy.length,0);assert(p.lib.some(x=>x.id===i.id));
});
check('115 Kozilek shuffles its owner\'s graveyard, also when another player controlled it',()=>{
  put('Grizzly Bears',p,'gy');put('Hill Giant',q,'gy');
  const i=put('Kozilek, Butcher of Truth',q);i.o=p.i;
  const n=p.lib.length;E.move(i,'gy');flush();
  assert.deepEqual([p.gy.length,names(q,'gy'),p.lib.length],[0,['Hill Giant'],n+2]);
});
check('115 no trigger when it is exiled or already left the graveyard',()=>{
  const i=put('Serra Avatar');E.move(i,'ex');assert.equal(g.stack.length,0);
  const j=put('Serra Avatar');E.move(j,'gy');E.move(E.where(j.id).c,'hand');flush();
  assert(p.hand.some(x=>x.id===j.id));
});
check('115 a token copy triggers nothing',()=>{
  const i=put('Serra Avatar',p,'bf',{tk:1});E.move(i,'gy');flush();assert(!p.lib.some(x=>x.id===i.id));
});
check('116 creatures that fit can\'t attack the player, others and other players stay possible',()=>{
  const small=put('Grizzly Bears'),big=put('Hill Giant');
  put('Reverence',q);
  assert.deepEqual([E.darf(small,q.i),E.darf(big,q.i),E.darf(small,r.i)],[false,true,true]);
  assert(E.canAtk(small));
  for(const x of [r,s])put('Blazing Archon',x);
  assert(!E.canAtk(small));assert(E.canAtk(big));
});
check('116 a copy of a custom token among the permanents doesn\'t stop the attack',()=>{
  const i=put('Hill Giant');
  q.bf.push({id:g.nid++,o:q.i,c:q.i,copyCustom:{n:'Copy',pt:'2/2'}});
  assert.equal(E.nay(i,q.i),false);
  put('Blazing Archon',q);assert.equal(E.nay(i,q.i),true);
});
check('116 "you" leaves planeswalkers open, "or planeswalkers you control" protects them',()=>{
  const a=put('Serra Angel'),b=put('Grizzly Bears');
  const w=put('Ajani Goldmane',q,'bf',{loy:4});
  const arch=put('Blazing Archon',q);
  assert.deepEqual([E.darf(a,q.i),E.darf(a,q.i,w.id)],[false,true]);
  q.bf=q.bf.filter(x=>x!==arch);put('Sandwurm Convergence',q);
  assert.deepEqual([E.darf(a,q.i),E.darf(a,q.i,w.id),E.darf(b,q.i),E.darf(b,q.i,w.id)],[false,false,true,true]);
});
check('116 Sandwurm Convergence gives its controller the Wurm',()=>{
  const i=put('Sandwurm Convergence');E.queue(p,i,E.card(i).fx.filter(f=>f.tr==='z'),{});flush();
  assert.deepEqual([p.bf.length,q.bf.length],[2,0]);
});
check('116 the computer attacks somebody else',()=>{
  const a=put('Serra Angel');put('Blazing Archon',q);put('Blazing Archon',r);
  q.life=1;
  E.aiAttack(p);
  assert(g.cb);assert.deepEqual(g.cb.atks.map(x=>x.def),[s.i]);
});
check('116 goad: another player is chosen, and nobody at all is fine',()=>{
  const a=put('Serra Angel',p,'bf',{gd:[q.i]});put('Blazing Archon',r);
  assert.deepEqual(E.goadDefs(a,[q,r,s]).map(x=>x.i),[s.i]);
  put('Blazing Archon',s);
  assert.deepEqual(E.goadDefs(a,[q,r,s]).map(x=>x.i),[q.i]);
});
console.log('sc-learning-114-engine: '+tests+' ok');
