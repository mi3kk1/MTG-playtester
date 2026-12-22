// Exercise merged card rules. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const rule=(s,fx,seat=p,it={},extra={})=>E.apply({...E.parseFx(fx),...extra},seat,s,undefined,it);
const flush=()=>{for(let n=0;g.stack.length&&n<20;n++)E.resolve();assert.equal(g.stack.length,0)};
check('51 normal cast resolves once and goes to graveyard',()=>{
  const h=put('Rift Bolt',p,'hand'),b=put('Grizzly Bears',q);
  p.pool={R:3};const it=E.cast(p,h,{pay:E.canCast(p,h)});
  assert(it);flush();assert.equal(E.where(h.id).z,'gy');assert.equal(p.ex.length,0);
  assert(!E.byId(b.id));
});
check('51 special action keeps its time counter',()=>{
  const h=put('Rift Bolt',p,'hand');
  E.cyc(p,h,E.card(h).fx.find(f=>f.op==='sus'));flush();
  assert.equal(E.where(h.id).z,'ex');assert.equal(E.where(h.id).c.sus,1);
  E.startTurn(p);flush();assert.equal(E.where(h.id).z,'gy');assert.equal(p.ex.length,0);
});
for(const [name,target,zone,amount] of [
  ['Brightmare','Serra Angel','bf',4],
  ['Sister Hospitaller','Grizzly Bears','gy',2],
  ['Razor Hippogriff','Sol Ring','gy',1],
  ['Noxious Gearhulk','Grizzly Bears','bf',2]
])check('52 '+name+' reads the selected object',()=>{
  const s=put(name),b=put(target,zone==='gy'?p:q,zone),life=p.life;
  E.etb(s);flush();assert.equal(p.life-life,amount);
  if(name==='Brightmare')assert(b.tap);
  else assert.equal(E.where(b.id).z,zone==='bf'?'gy':target==='Sol Ring'?'hand':'bf');
});
for(const name of ['Phalanx Tactics','Exhilarating Elocution'])check('52 '+name+' excludes its target',()=>{
  const h=put(name,p,'hand'),a=put('Grizzly Bears'),b=put('Grizzly Bears');
  E.cast(p,h);flush();
  assert.deepEqual([E.pow(a),E.pow(b)].sort(),[3,4]);
});
check('52 an invalidated target cannot grant life from the source',()=>{
  const s=put('Brightmare'),b=put('Serra Angel',q),life=p.life;
  E.etb(s);E.move(b,'ex');flush();assert.equal(p.life,life);
});
check('52 source-based other and event-only values still work',()=>{
  const s=put('Grizzly Bears'),b=put('Grizzly Bears');
  rule(s,'e:B,1,1,,,o');assert.equal(E.pow(s),2);assert.equal(E.pow(b),3);
  assert.equal(E.num('tp',p,{subj:E.info(b)}),3);
});
