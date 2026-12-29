// Requests 176 and 177 (revealing from libraries), the computer side (a person: tests/server/learning-176.test.mjs). Run from src after the build.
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
function use(k,seat=p,{t,tp,tr,src=put(k,seat,'gy'),...it0}={}){
  const it={g:g.nid++,id:src.id,x:3,...it0},L=E.find(k).fx.filter(f=>f.tr!=='N'&&(!tr||f.tr===tr)&&f.op!=='?');
  assert(L.length,k);
  L.forEach((f,ax)=>E.apply({...f,ax,tr:'S',...(tp!=null?{tf:tp}:t&&!f.a.includes('Z')?{tg:t.id}:{})},seat,src,undefined,it));
  flush();return src;
}
const lib=(seat,...L)=>{seat.lib=[];for(const k of L)put(k,seat,'lib')};
const names=(seat,z='bf')=>seat[z].map(i=>i.k).sort();

check('176 to hand, the rest to the bottom',()=>{
  lib(p,'Forest','Shock','Grizzly Bears','Hill Giant');
  use('Heirloom Blade',p,{tr:'xd',subj:{id:9999,c:0,n:'Craw Wurm',t:'Creature Bear',p:1,q:1,mv:1}});
  assert.deepEqual(names(p,'hand'),['Grizzly Bears']);assert.equal(p.lib[0].k,'Hill Giant');assert.equal(p.lib.length,3);
});
check('176 the shared creature type decides',()=>{
  lib(p,'Grizzly Bears','Hill Giant','Forest');
  use('Heirloom Blade',p,{tr:'xd',subj:{id:9999,c:0,n:'x',t:'Creature Giant',p:1,q:1,mv:1}});
  assert.deepEqual(names(p,'hand'),['Hill Giant']);
});
check('176 nothing fits: the whole library is revealed and nothing is found',()=>{
  lib(p,'Forest','Shock');use('Heirloom Blade',p,{tr:'xd',subj:{id:9999,c:0,n:'x',t:'Creature Elf',mv:1}});
  assert.equal(p.hand.length,0);assert.equal(p.lib.length,2);
  lib(q);use('Undercity Informer',p,{tp:1});assert.equal(q.gy.length,0,'empty library');
});
check('176 onto the battlefield tapped, or tapped and attacking',()=>{
  lib(p,'Shock','Forest','Forest');use('Clifftop Lookout');
  assert.equal(p.bf.length,1);assert(p.bf[0].tap);
  lib(p,'Shock','Grizzly Bears');const a=put('Raph & Mikey, Troublemakers');
  g.cb={p:0,atks:[{id:a.id,def:2}],bl:{}};use('Raph & Mikey, Troublemakers',p,{src:a,def:2});
  const b=p.bf.find(i=>i.k==='Grizzly Bears');assert(b.tap);assert.equal(g.cb.atks.find(x=>x.id===b.id).def,2);
});
check('176 the controller of the target reveals',()=>{
  const giant=put('Hill Giant',r);lib(r,'Forest','Craw Wurm','Shock');lib(p,'Grizzly Bears');
  use('Transmogrify',p,{t:giant});
  assert.deepEqual(names(r),['Craw Wurm']);assert.equal(r.ex.length,1);assert.equal(r.lib.length,2);assert.equal(p.bf.length,0);
});
check('176 the target is gone: nobody reveals',()=>{
  lib(p,'Grizzly Bears');lib(q,'Grizzly Bears');const L=E.find('Transmogrify').fx.filter(f=>f.tr==='S'),src=put('Transmogrify',p,'gy'),it={g:g.nid++,id:src.id};
  L.forEach((f,ax)=>E.apply({...f,ax,...(f.op==='K'?{tg:-1}:{})},p,src,undefined,it));
  assert.equal(p.bf.length+q.bf.length,0);
});
check('176 a card type shared with the destroyed permanent',()=>{
  const m=put('Mind Stone',q);lib(q,'Grizzly Bears','Sol Ring','Forest');
  use('Wild Magic Surge',p,{t:m});assert.deepEqual(names(q),['Sol Ring']);
});
check('176 under your control, the rest to their graveyard',()=>{
  lib(q,'Shock','Forest','Grizzly Bears','Forest');use('Telemin Performance',p,{tp:1});
  assert.deepEqual(names(p),['Grizzly Bears']);assert.equal(p.bf[0].o,1);assert.equal(q.gy.length,2);assert.equal(q.lib.length,1);
});
check('176 milling: everything revealed goes, for each opponent',()=>{
  for(const x of [p,q,r,s])lib(x,'Shock','Forest','Shock','Forest','Forest');
  use('Consuming Aberration');
  assert.deepEqual([p,q,r,s].map(x=>x.gy.filter(i=>i.k!=='Consuming Aberration').length),[0,2,2,2]);
  use('Mind Grind');assert.deepEqual([q,r,s].map(x=>x.gy.length),[5,5,5]);
});
check('176 lesser mana value than the sacrificed creature',()=>{
  lib(p,'Craw Wurm','Hill Giant','Grizzly Bears');
  use('Kethek, Crucible Goliath',p,{sac:{id:9999,c:0,n:'Hill Giant',t:'Creature Giant',mv:4}});
  assert.deepEqual(names(p),['Grizzly Bears']);
});
check('176 an instant is no nonland permanent',()=>{
  lib(p,'Shock','Forest','Mind Stone');use('Dreamshaper Shaman');assert.deepEqual(names(p),['Mind Stone']);
});
check('177 parley counts what everybody revealed, then everybody draws',()=>{
  lib(p,'Shock','Shock');lib(q,'Forest','Shock');lib(r,'Grizzly Bears','Shock');lib(s);
  const h=[p,q,r].map(x=>x.hand.length);use('Rousing of Souls');
  assert.equal(p.bf.length,2);assert.deepEqual([p,q,r].map((x,k)=>x.hand.length-h[k]),[1,1,1]);
});
check('177 lands and other cards are counted apart',()=>{
  const bear=put('Grizzly Bears');lib(p,'Forest','Shock');lib(q,'Forest','Shock');lib(r,'Shock','Shock');lib(s,'Shock','Shock');
  use("Phabine, Boss's Confidant");assert.equal(p.bf.length,3);assert.equal(E.pow(bear),4);
});
check('177 drawn cards still count as revealed',()=>{
  const k=put("Ambassador K'Ehleyr");lib(p,'Shock','Shock');lib(q,'Shock','Shock');lib(r,'Forest','Shock');lib(s,'Forest','Shock');
  use("Ambassador K'Ehleyr",p,{src:k});assert.equal(k.p1,2);
});
check('177 the seer: each player loses their own card\'s mana value',()=>{
  lib(p,'Forest');lib(q,'Craw Wurm');lib(r,'Shock');lib(s);
  use('Duskmantle Seer');assert.deepEqual(g.players.map(x=>x.life),[40,34,39,40]);
  assert.deepEqual(names(q,'hand'),['Craw Wurm']);assert(!s.dead);
});
console.log(tests+' tests');
