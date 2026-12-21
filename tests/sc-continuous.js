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
for(const reverse of [false,true]){
  reset();
  const elf=enter('Llanowar Elves');
  const group=['Favorable Winds',"Sephara, Sky's Blade",'Levitation'];
  for(const name of reverse?group.reverse():group)enter(name);
  const check=on=>{
    assert.equal(!!E.has(elf,'F'),on);
    assert.equal(!!E.has(elf,'I'),on);
    assert.equal(E.fit(elf,'fly',p),on);
    assert.equal(E.pow(elf),on?2:1);
  };
  check(true);
  affect(elf,'lkw','F');
  check(false);
  affect(elf,'p','0','0','F');
  check(true);
  affect(elf,'lkw','F');
  check(false);
  E.rawC(elf,'F',1);
  check(true);
  E.rawC(elf,'F',-1);
  check(false);
  g.turns++;
  check(true);
}

reset();
const eagle=enter('Empyrean Eagle'),angel=enter('Serra Angel');
assert.equal(E.pow(angel),5);
affect(eagle,'wkt');
assert.equal(E.pow(angel),4);
assert.ok(!E.has(eagle,'F'));
affect(eagle,'p','0','0','F');
assert.ok(E.has(eagle,'F'));
g.turns++;
assert.equal(E.pow(angel),5);

reset();
const bird=enter('Serra Angel');
const aura=k=>{const a=put(q,k);E.attach(a,bird);return a};
const frog=aura('Frogify');
const elk=aura("Kenrith's Transformation");
const stats=()=>[E.card(bird).t,E.card(bird).col,E.pow(bird),E.tou(bird)];
assert.deepEqual(stats(),['Creature Elk','G',3,3]);
p.bf.reverse();q.bf.reverse();E.sba();
assert.deepEqual(stats(),['Creature Elk','G',3,3]);
E.move(elk,'gy');E.sba();
assert.deepEqual(stats(),['Creature Frog','U',1,1]);
affect(bird,'bpt','2','3','T');
assert.equal(E.tou(bird),3);
const size=aura("Kasmina's Transmutation");
assert.deepEqual(stats(),['Creature Frog','U',1,1]);
E.move(size,'gy');E.sba();
assert.equal(E.tou(bird),3);
E.move(frog,'gy');E.sba();
assert.ok(E.has(bird,'F'));

reset();
const vehicle=enter("Smuggler's Copter");
const original=E.card(vehicle),before=JSON.stringify(original);
vehicle.ac=1;
assert.ok(E.card(vehicle).cr);
assert.equal(JSON.stringify(original),before);
reset();
const land=enter('Celestial Colonnade');
const animate=()=>E.apply({op:'an',a:['4/4','FV','Elemental','WU']},p,land);
animate();
assert.equal(E.card(land).col,'WU');
assert.ok(E.has(land,'F'));
affect(land,'lkw','F');
affect(land,'bpt','1','1','T');
assert.equal(E.pow(land),1);
assert.ok(!E.has(land,'F'));
animate();
assert.ok(E.has(land,'F'));
assert.equal(E.pow(land),4);
const shrink=put(q,'Frogify');
E.attach(shrink,land);
assert.equal(E.card(land).col,'U');
assert.equal(E.pow(land),1);
assert.ok(!E.has(land,'F'));
E.move(shrink,'gy');E.sba();
assert.ok(E.has(land,'F'));
assert.equal(E.pow(land),4);

// Two conditional grants form a loop. The earliest one applies first.
// Synthetic definitions are local to this test process.
function grant(name,filter,key){
  E.DB.set(E.norm(name),E.mkCard([name,'','Enchantment','','','','','N:N,'+filter+',0,0,'+key+','].join('\t')));
  enter(name);
}
for(const first of ['F','R']){
  reset();
  const elf=enter('Llanowar Elves');
  const other=first==='F'?'R':'F';
  grant('First','nkw'+other,first);
  grant('Second','nkw'+first,other);
  p.bf.reverse();
  assert.ok(E.has(elf,first));
  assert.ok(!E.has(elf,other));
}
console.log('ok continuous effects, flying dependencies, ability loss and stacked auras');
