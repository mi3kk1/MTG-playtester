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
check('85 Mystic Genesis reads X on the countered spell',()=>{
  const h=put('Fireball',q,'hand'),target=E.cast(q,h,{x:4});
  const i=put('Mystic Genesis',p,'hand');
  E.card(i).fx=['S:C,A,','S:O,1,214,Y,,size,tm'].map(x=>E.parseFx(x));
  E.cast(p,i,{ctr:target.id});flush();
  assert.equal(E.where(h.id).z,'gy');assert.equal(E.pow(p.bf[0]),5);
});
check('85 counter trigger uses spell, not entering creature',()=>{
  const h=put('Grizzly Bears',q,'hand');E.cast(q,h);
  const i=put('Draining Whelk');E.card(i).fx=['e:C,A,','e:P,tm,S'].map(x=>E.parseFx(x));
  E.etb(i);flush();assert.equal(E.where(h.id).z,'gy');assert.equal(i.p1,2);
});
check('85 removed target cannot fabricate a token',()=>{
  const t=E.cast(q,put('Opt',q,'hand')),i=put('Mystic Genesis',p,'hand');
  E.card(i).fx=['S:C,A,','S:O,1,214,Y,,size,tm'].map(x=>E.parseFx(x));
  E.cast(p,i,{ctr:t.id});g.stack.splice(g.stack.indexOf(t),1);flush();assert.equal(p.bf.length,0);
});
check('84 token batch, removal, controller and turn boundary',()=>{
  const i=put('Idol of Oblivion'),a=E.token(p,2,2);
  assert(E.cond('etc!2!token',p,i));assert(!E.cond('etc!3!token',p,i));
  E.move(a[0],'gy');assert.equal(E.num('etn.token',p,{}),2);
  assert.equal(E.num('etn.token',q,{}),0);g.turns++;assert(!E.cond('etc!1!token',p,i));
});
check('90 destruction counts tokens but not regeneration, shields or indestructible',()=>{
  const i=put('Phyrexian Rebirth',p,'hand'),it={g:g.nid++};
  put('Grizzly Bears');put('Hill Giant',q,'bf',{rg:1});put('Darksteel Myr',q);
  const shield=put('Serra Angel',q);E.put(shield,'shield',1);
  E.token(p,2,2);rule(i,'S:W,c,d,A,Creature',p,it);
  assert.equal(E.num('wk',p,it),3);assert.equal(q.bf.length,3);
  assert.equal(E.num('wk',p,{g:g.nid++}),0);
});
check('90 AI discard and sacrifice count actual choices only',()=>{
  const i=put('Syphon Mind',p,'hand'),it={g:g.nid++};
  put('Opt',q,'hand');put('Ponder',r,'hand');put('Forest',r,'hand');
  rule(i,'S:Q,1,O',p,it);assert.equal(E.num('discarded',p,it),2);
  E.token(q,2,2);put('Grizzly Bears',r);
  rule(i,'S:E,c,1,O,Creature',p,it);assert.equal(E.num('sacrificed',p,it),2);
});
check('86 values are live, deduplicated and filterable',()=>{
  put('Opt',p,'gy');put('Ponder',q,'gy');put('Grizzly Bears',r,'gy');
  put('Forest');put('Forest');put('Island');put('Watchwolf');put('Grizzly Bears');put('Sol Ring');
  p.life=13;
  for(const [k,v] of Object.entries({allGY:3,'allGY.Creature':1,'allGY.Creature*2':2,landNames:2,lifeTotal:13,colorCount:2}))
    assert.equal(E.num(k,p,{}),v,k);
});
check('87 only matching target gets a generic discount',()=>{
  const i=put('Bury in Books',p,'hand'),a=put('Grizzly Bears',q),b=put('Hill Giant',q);
  E.card(i).fx=['N:targetLess,atkr/blkr,3','S:K,c,h,1,,Creature'].map(x=>E.parseFx(x));
  g.cb={p:q.i,atks:[{id:a.id,def:p.i}],bl:{}};p.pool={U:2};
  assert(!E.canCast(p,i,null,{target:b.id}));
  const pay=E.canCast(p,i,null,{target:a.id});assert(pay);assert.equal(pay.n,2);
  E.cast(p,i,{pay});g.cb=null;flush();assert.equal(E.where(a.id).z,'hand');
});
check('88 before attack includes beginning of combat, never later or off-turn',()=>{
  const i=put('Apprentice Sorcerer'),f=E.parseFx('a|T?beforeAttack:H,1');
  for(const step of ['upkeep','draw','precombatMain','beginCombat']){g.step=step;assert(E.abil(p,i,f),step)}
  g.active=q.i;assert(!E.abil(p,i,f));g.active=p.i;E.declare(p,[]);
  for(const step of ['declareAttackers','postcombatMain','beginCombat']){g.step=step;assert(!E.abil(p,i,f))}
});
check('89 reprepare once per object and ignore a blinked source',()=>{
  const i=put('Blazing Firesinger');rule(i,'u:prepare');rule(i,'u:prepare');assert.equal(p.ex.length,1);
  const h=p.ex[0];p.pool={R:3};E.cast(p,h,{pay:E.canCast(p,h)});flush();assert(!i.prepared);
  rule(i,'u:prepare');assert.equal(p.ex.length,1);assert.notEqual(p.ex[0].id,h.id);
  E.move(i,'ex');E.move(E.where(i.id).c,'bf',{c:p.i});rule(i,'u:prepare');assert.equal(p.ex.length,0);
});
