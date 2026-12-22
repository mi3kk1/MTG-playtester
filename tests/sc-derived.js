// Continuous effects, CR 613.4, 613.7 and 613.8.
const assert=require('node:assert/strict');
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let g,p,q;
function reset(){
  E.newGame([0,1,2,3].map(i=>({name:'P'+i,ai:i!==0,deck:E.parseDeck(preList('rith'))})),
    {net:{},start:'me',lvl:0,stop:'smart'});
  g=E.G; g.active=0;g.turns=3;g.prompts=[];g.tasks=[];
  [p,q]=g.players;
  for(const x of g.players){x.bf=[];x.hand=[];x.tr=[];x.cmd=[];}
}
function put(owner,k,fields={},zone='bf'){
  const o=owner.i,i={k,id:g.nid++,c:o,o,...fields};
  owner[zone].push(i);
  return i;
}

const enter=k=>{const x=put(p,k);E.etb(x);return x};
const affect=(x,op,...a)=>E.apply({op,a,tg:x.id},q,{k:'Canopy Claws',id:g.nid++,o:1,c:1});

for(const newerHum of [false,true]){
  reset();
  const names=['Opalescence','Humility'];
  if(!newerHum)names.reverse();
  const cards=names.map(enter),hum=cards[+newerHum],opal=cards[+!newerHum];
  const angel=enter('Serra Angel');
  E.sba();
  assert.equal(E.card(opal).cr,false);
  assert.equal(E.card(hum).cr,true);
  assert.equal(E.pow(hum),newerHum?1:4);
  assert.equal(E.tou(hum),E.pow(hum));
  assert.equal(E.pow(angel),1);
  assert.ok(!E.has(angel,'F'));
  const before=JSON.stringify(g);
  for(let n=0;n<10;n++)assert.equal(E.pow(hum),newerHum?1:4);
  assert.equal(JSON.stringify(g),before);
  E.move(hum,'gy');
  assert.equal(E.pow(angel),4);
  assert.ok(E.has(angel,'F'));
}
for(const first of [true,false]){
  reset();
  const names=['Blood Moon','Urborg, Tomb of Yawgmoth'];
  if(!first)names.reverse();
  const pair=names.map(enter),moon=pair[+!first],urborg=pair[+first];
  const island=enter('Island'),dual=enter('Breeding Pool');
  const mana=x=>E.sources(p).find(s=>s.i===x)?.c;
  E.sba();
  assert.equal(mana(urborg),'R');
  assert.equal(mana(island),'U');
  assert.ok(!E.fit(island,'Swamp',p));
  assert.ok(!E.fit(dual,'Forest',p)&&E.fit(dual,'Mountain',p));
  const shock=put(p,'Breeding Pool',{},'hand');
  const landed=E.move(shock,'bf');
  assert.ok(!landed.tap&&!g.prompts.some(x=>x.t==='shock'));
  E.move(moon,'gy');
  assert.ok(E.fit(island,'Swamp',p));
  assert.ok(mana(island).includes('B')&&mana(island).includes('U'));
  assert.ok(E.fit(dual,'Forest',p));
}
reset();
const small=enter('Llanowar Elves');
small.mp=-4;
assert.equal(E.pow(small),-3);
g.cb={p:0,atks:[{id:small.id,def:1}],bl:{}};
const life=q.life;
E.combatDmg();
assert.equal(q.life,life);
console.log('ok T14, negative power and damage');

reset();
const dryad=enter('Dryad of the Ilysian Grove'),land=enter('Breeding Pool');
enter('Humility');
assert.ok(E.fit(land,'Swamp',p));
enter('Blood Moon');
assert.ok(!E.fit(land,'Swamp',p));
enter('Blanket of Night');
assert.ok(E.fit(land,'Swamp',p));
reset();
const tokens=E.token(p,E.tokIx('{Soldier~1/1~W~~Token Creature Soldier'),41);
assert.equal(tokens.length,41);
assert.equal(new Set(tokens.map(x=>x.objectId)).size,41);
assert.ok(tokens.every(x=>x.layerStamp));
affect(tokens[0],'bpt','4','4','T');
assert.equal(E.pow(tokens[0]),4);
E.cleanup();
assert.equal(E.pow(tokens[0]),1);
