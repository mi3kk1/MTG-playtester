// CR 400.7, 704 and 903. Game actions use stable card handles plus zone object identity.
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

reset();
q.life=1;
g.stack.push({id:g.nid++,p:1,trig:1,c:{k:'Sol Ring',id:900,o:1,c:1},
  fx:[{tr:'e',op:'L',a:['2','Y']},{tr:'e',op:'H',a:['3','Y']}]});
E.resolve();
assert.equal(q.life,2);assert.equal(q.dead,false);

reset();
q.lib=[];E.draw(q,1);assert.equal(q.dead,false);
E.sba();assert.equal(q.dead,true);

reset();
for(const x of g.players)x.life=0;
E.sba();assert.equal(g.over.draw,true);assert.equal(g.over.w,-1);

reset();
const target=put(p,'Grizzly Bears',{cmd:1}), spell=put(q,'Swords to Plowshares',{},'hand');
p.tax[target.id]=4;q.cd[target.id]=20;
E.cast(q,spell,{pay:{},fx:[{tr:'S',op:'K',a:['c','x'],tg:target.id}]});
E.move(target,'ex');
const ex=E.where(target.id).c;
const returned=E.move(ex,'bf');
assert.notEqual(returned.objectId,ex.objectId);
assert.equal(returned.id,target.id);
E.resolve();
assert.equal(E.where(target.id).z,'bf');
assert.equal(g.prompts.some(t=>t.t==='cmz'),false);
assert.equal(p.tax[returned.id],4);assert.equal(q.cd[returned.id],20);

reset();
const commander=put(p,'Grizzly Bears',{cmd:1},'cmd');
const lower=E.cast(p,commander,{pay:{}});
E.cast(q,put(q,'Counterspell',{},'hand'),{pay:{},ctr:lower.id});
E.resolve();
assert.equal(E.where(commander.id).z,'gy');
assert.equal(g.prompts[0].t,'cmz');
assert.equal(g.prompts[0].h,0);
g.prompts.shift();E.sba();assert.equal(g.prompts.length,0);

for(const prevent of [true,false]){
  reset();
  const c=put(p,'Grizzly Bears',{cmd:1});
  q.cd[c.id]=19;
  if(prevent)g.pva=[{t:g.turns,w:'yP',p:1}];
  E.declare(p,[{id:c.id,def:1}]);E.combatDmg();
  assert.equal(q.cd[c.id],prevent?19:21);
  assert.equal(q.dead,!prevent);
}

reset();
const stolen=put(q,'Grizzly Bears',{o:0,rb:0});
const gone=put(p,'Llanowar Elves',{o:1});
q.life=0;E.sba();
assert.equal(E.byId(stolen.id).c,0);
assert.equal(E.byId(gone.id),undefined);
console.log('ok checkpoint, loss, commander, zone and ownership cases');
