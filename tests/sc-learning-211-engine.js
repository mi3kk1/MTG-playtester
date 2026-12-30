// Request 211: flicker several permanents at once; under whose control they return. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q]=g.players;p.lib=[];for(let n=0;n<20;n++)put('Forest',p,'lib');
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const fx=k=>E.card({k}).fx.find(f=>f.op==='e'&&f.tr!=='N');
const run=(k,ids)=>{const s=put(k,p,'gy'),f=fx(k);E.apply(ids?{...f,tgs:ids}:E.aim(p,[f],{g:g.nid++,id:s.id})[0],p,s,undefined,{g:g.nid++,id:s.id});E.sba();flush()};
const onBf=(seat,k)=>seat.bf.filter(i=>i.k===k);

check('Two creatures leave and return together: each sees the other enter',()=>{
  const a=put('Soul Warden',p,'bf',{tap:1,p1:2}),b=put('Wall of Omens');
  run('Displace',[a.id,b.id]);
  assert.equal(p.life,41);assert.equal(p.hand.length,1);
  const n=onBf(p,'Soul Warden')[0];assert(!n.tap&&!n.p1);assert.notEqual(n.objectId,a.objectId);
});
check('The computer takes at most two, and no token',()=>{
  for(let n=0;n<3;n++)put('Wall of Omens');const t=put('Wall of Omens',p,'bf',{tk:1});
  run('Displace');assert.equal(p.hand.length,2);assert(p.bf.includes(t));
});
check('A target that changed sides or left in response stays out of it; a lone legal one still works',()=>{
  const a=put('Wall of Omens'),b=put('Wall of Omens'),c=put('Wall of Omens');
  p.bf.splice(p.bf.indexOf(b),1);b.c=1;q.bf.push(b);E.move(c,'gy');
  run('Displace',[a.id,b.id,c.id]);assert.equal(p.hand.length,1);assert(q.bf.includes(b));assert(p.gy.some(i=>i.id===c.id));
});
check("Under the owner's control, or yours where the text says so",()=>{
  let x=put('Grizzly Bears',p,'bf',{o:1});E.apply({...fx('Acrobatic Maneuver'),tg:x.id},p,put('Acrobatic Maneuver',p,'gy'),undefined,{g:g.nid++});
  assert.equal(onBf(q,'Grizzly Bears').length,1);assert.equal(onBf(p,'Grizzly Bears').length,0);
  x=put('Craw Wurm',p,'bf',{o:1});E.apply({...fx('Cloudshift'),tg:x.id},p,put('Cloudshift',p,'gy'),undefined,{g:g.nid++});
  assert.equal(onBf(p,'Craw Wurm').length,1);
});
check('Any number (Brago): all that do something, no land; a token is gone if a person takes it',()=>{
  put('Wall of Omens');put('Wall of Omens');put('Forest');const l=p.bf[2];
  run('Brago, King Eternal');assert.equal(p.hand.length,2);assert(p.bf.includes(l));
  const t=put('Grizzly Bears',p,'bf',{tk:1});run('Brago, King Eternal',[t.id]);assert.equal(onBf(p,'Grizzly Bears').length,0);
});
check('Until the next end step (Temporal Tribulation)',()=>{
  const a=put('Craw Wurm'),b=put('Forest');run('Temporal Tribulation',[a.id,b.id]);
  assert.equal(p.bf.length,0);assert.equal(g.blk.length,2);assert(g.blk.every(x=>x.c===0));
});
check('Only creatures where the text says creature',()=>{
  for(const k of ['Cloudshift','Displace','Ephemerate','Restoration Angel'])assert(/Creature/.test(fx(k).a[2]),k);
  assert.equal(fx('Displacer Kitten').a[2]||'','');
});
console.log(tests+' tests');
