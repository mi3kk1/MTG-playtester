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

function cast(name,target){
  const c=put(p,name,{},'hand');
  E.cast(p,c,{pay:{}});
  const P=g.prompts[0];
  assert.equal(P.t,'textChoice');
  assert.equal(E.textDecision(1,P.seq,target.id),false);
  assert.equal(E.textDecision(0,P.seq,-1),false);
  assert.equal(E.textDecision(0,P.seq,target.id),true);
  assert.equal(g.stack.at(-1).fx[0].tg,target.id);
}
function change(name,target,from,to){
  cast(name,target);E.resolve();
  const P=g.prompts[0];
  assert.equal(P.t,'textChoice');
  assert.equal(E.textDecision(0,P.seq,from),true);
  assert.equal(E.textDecision(0,P.seq,from),false);
  assert.equal(E.textDecision(0,P.seq,from==='White'?'Island':'White'),false);
  assert.equal(E.textDecision(0,P.seq,to),true);
}
reset();
const crusade=enter('Crusade'),angel=enter('Serra Angel'),elf=enter('Llanowar Elves');
const base=JSON.stringify(E.find('Crusade'));
assert.equal(E.pow(angel),5);
change('Mind Bend',crusade,'White','Green');
assert.equal(E.pow(angel),4);
assert.equal(E.pow(elf),2);
assert.equal(E.card(crusade).col,'W');
assert.equal(JSON.stringify(E.find('Crusade')),base);
const copy=put(p,'Copy Enchantment');
E.apply({op:'cln',a:['Enchantment'],tg:crusade.id},p,copy);
assert.equal(E.card(copy).fx[0].a[0],'White.Creature');
assert.equal(E.pow(angel),5);
const island=enter('Island');
change('Whim of Volrath',island,'Island','Mountain');
assert.equal(E.card(island).n,'Island');
assert.ok(E.fit(island,'Mountain',p));
assert.equal(E.sources(p).find(x=>x.i===island).c,'R');
E.cleanup();
assert.ok(E.fit(island,'Island',p));
assert.equal(E.pow(elf),2);
cast('Mind Bend',crusade);
E.move(crusade,'ex');
const fresh=E.move(E.where(crusade.id).c,'bf');
E.resolve();
assert.equal(g.prompts.length,0);
assert.equal(E.card(fresh).fx[0].a[0],'White.Creature');
console.log('ok typed text changes, cleanup, copies and target identity');
