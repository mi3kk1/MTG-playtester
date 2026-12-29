// "Target creature gets -0/-X" and "+X/+0" for a computer player (a person: tests/server/weaken.test.mjs).
const assert=require('node:assert/strict'),E=require('../src/engine.js'),{preList}=require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
E.newGame([0,1,2,3].map(i=>({name:'P'+i,ai:true,deck:E.parseDeck(preList('rith'))})),{net:{},start:'me',lvl:0,stop:'smart'});
const g=E.G,[p,q]=g.players;g.active=0;g.turns=3;g.tasks=[];g.prompts=[];
const put=(o,k)=>{const i={k,id:g.nid++,c:o.i,o:o.i};o.bf.push(i);return i};
const clear=()=>{for(const x of g.players){x.bf=[];x.hand=[];x.gy=[]}};
const fx=k=>E.DB.get(E.norm(k)).fx,size=i=>[i.mp||0,i.mq||0];

{clear();const d=put(p,'Drana, Kalastria Bloodchief'),own=put(p,'Craw Wurm'),foe=put(q,'Serra Angel'),it={x:3,id:d.id};
for(const f of fx('Drana, Kalastria Bloodchief'))E.apply(f,p,d,undefined,it);
assert.deepEqual([size(foe),size(own),size(d)],[[0,-3],[0,0],[3,0]]);}
{clear();const own=put(p,'Craw Wurm'),foe=put(q,'Serra Angel'),hex=put(q,'Sigarda, Host of Herons');
E.apply({op:'p',a:['0','-2','']},p,own,undefined,{});assert.deepEqual([size(own),size(foe),size(hex)],[[0,0],[0,-2],[0,0]]);
// a pump, also one that costs toughness, stays with the computer's own creature
E.apply({op:'p',a:['1','-1','']},p,own,undefined,{});assert.deepEqual([size(own),size(foe)],[[1,-1],[0,-2]]);
E.apply({op:'p',a:['2','0','']},p,own,undefined,{});assert.deepEqual([size(own),size(foe)],[[3,-1],[0,-2]]);}
{clear();const own=put(p,'Craw Wurm');E.apply({op:'p',a:['0','-2','']},p,own,undefined,{});assert.deepEqual(size(own),[0,0]);} // nobody else to weaken
console.log('ok weakening effects go to an opponent, +X/+0 leaves the toughness alone');
