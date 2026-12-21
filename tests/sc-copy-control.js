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

reset();
const angel=enter('Serra Angel');
angel.p1=3;angel.mp=5;angel.kw='T';
const frog=put(q,'Frogify');
E.attach(frog,angel);
const mirror=put(p,'Cursed Mirror');
E.apply({op:'cln',a:['Creature','','e'],tg:angel.id},p,mirror);
assert.equal(E.card(mirror).n,'Serra Angel');
assert.equal(E.pow(mirror),4);
assert.ok(E.has(mirror,'H')&&!E.has(mirror,'T'));
const clone=put(p,'Clone');
E.apply({op:'cln',a:['Creature'],tg:mirror.id},p,clone);
E.cleanup();
assert.equal(E.card(mirror).n,'Cursed Mirror');
assert.equal(E.card(clone).n,'Serra Angel');
assert.ok(E.has(clone,'H'));
E.move(clone,'gy');
assert.equal(E.card(p.gy.at(-1)).n,'Clone');
const morph=put(q,'Serra Angel',{vr:'fd'});
const hidden=put(p,'Clone');
E.apply({op:'cln',a:['Creature'],tg:morph.id},p,hidden);
assert.equal(E.pow(hidden),2);
assert.equal(E.card(hidden).n,'');
assert.equal(E.card(hidden).fx.length,0);

reset();
const elf=enter('Llanowar Elves'),[,,r,d]=g.players;
const steal=owner=>{const s=put(owner,'Control Magic');E.attach(s,elf);return s};
const check=seat=>{
  E.sba();assert.equal(elf.c,seat);
  assert.deepEqual(g.players.map(x=>x.bf.includes(elf)),g.players.map(x=>x.i===seat));
};
const a=steal(r),b=steal(q);
check(1);
elf.sick=0;check(1);assert.equal(elf.sick,0);
E.apply({op:'S',a:['c','e'],tg:elf.id},d,{k:'Act of Treason',id:g.nid++,o:3,c:3});
check(3);
E.cleanup();check(1);
E.move(b,'gy');check(2);
E.move(a,'gy');check(0);
const src=put(q,'Serra Angel',{objectId:150});
E.apply({op:'S',a:['c','c'],tg:elf.id},q,src);
check(1);
const later=steal(r);
check(2);
E.move(later,'gy');check(1);
src.objectId++;
check(0);
console.log('ok copiable values, face down, temporary copy, overlapping controls');
