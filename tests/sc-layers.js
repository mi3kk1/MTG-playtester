// CR 613.4: base setters, modifiers and switching.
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
const body=put(p,'Brokers Initiate',{p1:1});
const summons=()=>{const s=put(p,"Sigarda's Summons");E.etb(s);return s};
const set=()=>E.apply({op:'bpt',a:['1','1','T'],tg:body.id},q,{k:'Diminish',c:1,o:1,id:g.nid++});
const pt=(a,b)=>assert.deepEqual([E.pow(body),E.tou(body)],[a,b]);
const old=summons();
pt(5,5);
set();
pt(2,2);
assert.ok(E.has(body,'F'));
const recent=summons();
p.bf.reverse();
pt(5,5);
E.move(recent,'gy');
pt(2,2);
g.turns++;
pt(5,5);
E.move(old,'gy');
body.mp=2;
body.mq=1;
E.apply({op:'wkt',a:[],tg:body.id},q,{k:'Warkite Marauder',c:1,o:1,id:g.nid++});
pt(3,3);
body.swp=g.turns;
body.mp++;
const before=JSON.stringify(body);
pt(3,4);
assert.equal(JSON.stringify(body),before);
g.turns++;
pt(4,6);
console.log('ok layer 7, timestamps, expiry and switching');
