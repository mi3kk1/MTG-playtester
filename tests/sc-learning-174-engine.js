// Requests 174 and 175 (prevented damage), the computer side (a person: tests/server/learning-174.test.mjs). Run from src after the build.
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
const flush=()=>{E.sba();for(let n=0;g.stack.length&&n<40;n++)E.resolve();E.sba();assert.equal(g.stack.length,0)};
const enter=(k,seat=p,extra={})=>{const i=put(k,seat,'bf',extra);E.etb(i);flush();return i};
const lives=()=>g.players.map(x=>x.life),total=()=>lives().reduce((a,x)=>a+x);
const named=(seat,name)=>seat.bf.filter(i=>E.card(i).n===name);
const event=(tr,seat,it={})=>{E.evp(tr,seat,it);flush()};
// the effects of a card with one trigger, in order, as one resolving ability
function use(k,seat=p,{t,tp,tr,src=put(k,seat,'gy')}={}){
  const it={g:g.nid++,id:src.id,x:3},L=E.find(k).fx.filter(f=>f.tr!=='N'&&(!tr||f.tr===tr)&&f.op!=='?');
  assert(L.length,k);
  L.forEach((f,ax)=>E.apply({...f,ax,tr:'S',...(tp!=null?{tf:tp}:t&&!f.a.includes('Z')?{tg:t.id}:{})},seat,src,undefined,it));
  flush();return src;
}
const hit=(src,seat,n,to)=>{const f={tr:'S',op:'L',a:[String(n),'T','d'],tf:to.i};E.apply(f,seat,src,undefined,{g:g.nid++,id:src.id});flush()};
const burn=(src,seat,n,t)=>{E.apply({tr:'S',op:'K',a:['c','#'+n,'1','',''],m:0,tg:t.id},seat,src,undefined,{g:g.nid++,id:src.id});flush()};
function fight(atk,blocks={},def=q){
  const seat=g.players[atk[0].c];
  g.active=seat.i;g.step='declareBlockers';g.cb={p:seat.i,atks:atk.map(i=>({id:i.id,def:def.i})),bl:Object.fromEntries(Object.entries(blocks).map(([a,L])=>[a,L.map(b=>b.id)]))};
  for(const i of atk){i.tap=1;i.atk=g.turns}
  E.combatDmg();flush();g.cb=null;g.step='postcombatMain';
}
const on=i=>g.players.some(x=>x.bf.includes(i));

check('174 a fog lasts through both damage steps and only this turn',()=>{
  const ds=put('Boros Swiftblade'),bear=put('Grizzly Bears');
  use('Fog');fight([ds,bear]);assert.equal(q.life,40);
  g.turns++;g.fog=0;fight([bear]);assert.equal(q.life,38);
});
check('174 prevent all damage by creatures, not by spells',()=>{
  const bear=put('Grizzly Bears'),bolt=put('Shock',p,'gy');
  use('Ethereal Haze',q);
  fight([bear]);assert.equal(q.life,40);
  hit(bolt,p,2,q);assert.equal(q.life,38);
  g.turns++;fight([bear]);assert.equal(q.life,36,'gone next turn');
});
check('174 only the filter the text names',()=>{
  const bear=put('Grizzly Bears'),elf=put('Llanowar Elves'),big=put('Craw Wurm');
  use("Hunter's Ambush",q);fight([bear,big]);assert.equal(q.life,32,'green creatures still deal damage');
  g.turns++;use('Vine Snare',q);fight([elf,big]);assert.equal(q.life,26,'power 4 or less');
});
check('174 sides are seen from the caster',()=>{
  const mine=put('Grizzly Bears',q),theirs=put('Grizzly Bears'),third=put('Grizzly Bears',r);
  use('Obscuring Haze',q);
  fight([theirs]);assert.equal(q.life,40);
  fight([third]);assert.equal(q.life,40);
  fight([mine],{},p);assert.equal(p.life,38);
});
check('174 a shield for you and your permanents leaves the others alone',()=>{
  const own=put('Grizzly Bears',q),other=put('Grizzly Bears',r),src=put('Prodigal Sorcerer');
  use('Endure',q);
  hit(src,p,3,q);burn(src,p,3,own);assert.equal(q.life,40);assert(on(own));
  hit(src,p,3,r);burn(src,p,3,other);assert.equal(r.life,37);assert(!on(other));
});
check('174 the computer picks the source that hurts it, once',()=>{
  const big=put('Craw Wurm'),bear=put('Grizzly Bears'),rock=put('Mind Stone');
  g.active=0;g.step='declareBlockers';g.cb={p:0,atks:[{id:bear.id,def:1},{id:big.id,def:1}],bl:{}};
  use('Circle of Protection: Green',q);
  assert.equal(g.psh.length,1);assert.equal(g.psh[0].from.id,big.id);
  E.combatDmg();flush();assert.equal(q.life,38);
  g.cb=null;hit(big,p,6,q);assert.equal(q.life,32,'only the next time');
});
check('174 no source of that color, no shield',()=>{
  put('Grizzly Bears');use('Circle of Protection: Red',q);assert.equal((g.psh||[]).length,0);
});
check('174 the life for prevented damage is what was prevented',()=>{
  const big=put('Craw Wurm');g.cb={p:0,atks:[{id:big.id,def:1}],bl:{}};g.step='declareBlockers';
  use('Reverse Damage',q);E.combatDmg();flush();assert.equal(q.life,46);
});
check('174 the next N damage is used up',()=>{
  const src=put('Prodigal Sorcerer');
  use('Decorated Griffin',q);hit(src,p,1,q);assert.equal(q.life,39,'combat damage only');
  const bear=put('Grizzly Bears');fight([bear]);assert.equal(q.life,38);fight([bear]);assert.equal(q.life,36);
});
check('174 counters for prevented damage, for that creature only',()=>{
  const bear=put('Grizzly Bears',q),src=put('Prodigal Sorcerer');
  use('Test of Faith',q,{t:bear});burn(src,p,5,bear);
  assert.equal(bear.p1,3);assert.equal(bear.dmg,2);assert(on(bear));
});
check('174 a filtered target is refused',()=>{
  const bear=put('Grizzly Bears',q),f=E.find('Godtoucher').fx.find(f=>f.op==='pvn'),src=put('Godtoucher',q);
  g.cb={p:0,atks:[],bl:{99:[bear.id]}};
  const pick=()=>{const L=[{...f}];E.aim(q,L,{id:src.id,c:src});return L[0].tg};
  assert(!(pick()>=0),'power 2');const big=put('Craw Wurm',q);g.cb.bl[99].push(big.id);assert.equal(pick(),big.id);
});
check('174 maze: untapped, neither deals nor takes combat damage',()=>{
  const big=put('Craw Wurm'),wall=put('Grizzly Bears',q);
  g.cb={p:0,atks:[{id:big.id,def:1}],bl:{[big.id]:[wall.id]}};big.tap=1;g.step='declareBlockers';
  use('Maze of Ith',q,{t:big,tr:'a'+(E.find('Maze of Ith').fx.find(f=>f.op==='ut').tr.slice(1))});
  assert(!big.tap);E.combatDmg();flush();assert(on(wall));assert(!big.dmg);
  g.cb=null;burn(big,p,6,wall);assert(!on(wall),'other damage goes through');
});
check('174 "it" without a target is the card itself',()=>{
  const s1=put('Ignoble Soldier'),w=put('Craw Wurm',q);
  use('Ignoble Soldier',p,{src:s1});fight([s1],{[s1.id]:[w]});assert(!w.dmg);assert(!on(s1));
});
check('174 the target is gone: no shield, not even for the card itself',()=>{
  const m=put('Maze of Ith',q),it={g:g.nid++,id:m.id};
  E.find('Maze of Ith').fx.filter(f=>f.tr[0]==='a').forEach((f,ax)=>E.apply({...f,ax,...(f.op==='ut'?{tg:-1}:{})},q,m,undefined,it));
  assert.equal((g.psh||[]).length,0);
});
check('174 a creature that left and came back is a new object',()=>{
  const bear=put('Grizzly Bears',q),src=put('Prodigal Sorcerer');
  use('Leap of Faith',q,{t:bear});burn(src,p,3,bear);assert(on(bear));
  E.move(bear,'hand');E.move(bear,'bf');flush();const b2=q.bf.find(i=>i.k==='Grizzly Bears');burn(src,p,3,b2);assert(!on(b2));
});
check('174 standing prevention: amounts, sides, kinds',()=>{
  const src=put('Prodigal Sorcerer'),red=put('Goblin Balloon Brigade');
  put("Urza's Armor",q);hit(src,p,3,q);assert.equal(q.life,38);hit(src,p,3,r);assert.equal(r.life,37);
  put('Sphere of Law',q);hit(red,p,4,q);assert.equal(q.life,37);hit(src,p,2,q);assert.equal(q.life,36);
});
check('174 noncombat damage only',()=>{
  const c=put('Grizzly Bears',q),src=put('Prodigal Sorcerer'),att=put('Craw Wurm');put('Mark of Asylum',q);
  burn(src,p,5,c);assert(on(c));fight([att],{[att.id]:[c]});assert(!on(c));
});
check('174 what follows prevented damage',()=>{
  const src=put('Prodigal Sorcerer'),cap=put('Stormwild Capridor',q),swan=put('Swans of Bryn Argoll',q),n=p.hand.length;
  burn(src,p,3,cap);assert.equal(cap.p1,3);assert(!cap.dmg);
  burn(src,p,2,swan);assert.equal(p.hand.length,n+2);assert(!swan.dmg);
  put('Purity',q);hit(src,p,4,q);assert.equal(q.life,44);
});
check('174 the mindskinner mills each opponent instead',()=>{
  const m=put('The Mindskinner'),L=g.players.map(x=>x.gy.length);
  fight([m]);const n=E.pow(m);
  assert.deepEqual(g.players.map((x,k)=>x.gy.length-L[k]),[0,n,n,n]);assert.equal(q.life,40);
});
check('174 only the attached creature is protected',()=>{
  const a=put('Grizzly Bears',q),b=put('Grizzly Bears',q),src=put('Prodigal Sorcerer');
  put('Inviolability',q,'bf',{at:a.id});burn(src,p,3,a);burn(src,p,3,b);assert(on(a));assert(!on(b));
});
check('174 a prevented hit has no deathtouch, infect or lifelink',()=>{
  const dt=put('Typhoid Rats'),inf=put('Glistener Elf'),x=put('Craw Wurm',q),y=put('Craw Wurm',q);put('Bubble Matrix',r);
  fight([dt,inf],{[dt.id]:[x],[inf.id]:[y]});
  assert(on(x)&&on(y));assert(!y.p1&&!y.m1);
});
check("175 damage that can't be prevented ignores every shield",()=>{
  const src=put('Prodigal Sorcerer'),c=put('Grizzly Bears',q);put('Bubble Matrix',q);put("Urza's Armor",q);
  use('Flaring Pain');hit(src,p,3,q);assert.equal(q.life,37);burn(src,p,3,c);assert(!on(c));
  g.turns++;hit(src,p,3,q);assert.equal(q.life,35);
});
check("175 a spell whose own damage can't be prevented",()=>{
  const c=put('Craw Wurm',q),d=put('Craw Wurm',q),src=put('Prodigal Sorcerer');put('Bubble Matrix',q);
  use('Pinpoint Avalanche',p,{t:c});assert(!on(c));burn(src,p,4,d);assert(!d.dmg);
});
check("175 combat damage of your creatures only",()=>{
  const bear=put('Grizzly Bears'),src=put('Prodigal Sorcerer');put('Questing Beast');put('Energy Field',q);
  fight([bear]);assert.equal(q.life,38);hit(src,p,2,q);assert.equal(q.life,38);
  const th=put('Grizzly Bears',r);fight([th]);assert.equal(q.life,38,'not another player\u2019s creature');
});
check("175 swans: nothing was prevented, so nobody draws (CR 615.12)",()=>{
  const src=put('Prodigal Sorcerer'),swan=put('Swans of Bryn Argoll',q);put('Leyline of Punishment');
  const n=p.hand.length;burn(src,p,2,swan);assert.equal(swan.dmg,2);assert.equal(p.hand.length,n);
});
console.log(tests+' tests');
