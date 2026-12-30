// Creatures that die at the same time still see each other die (603.10a "look back in time").
// Example: Atla Palani and an Egg die to the same board wipe: Atla's Egg trigger still happens.
// Anger of the Gods isn't in the list: it exiles the Egg, so nothing dies (tests/sc-learning-313-engine.js).
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let id=9e5,g,P,Q;const A=(ok,m)=>console.log((ok?'ok ':'FAIL ')+m);
const neu=()=>{E.newGame([{name:'You',ai:false,deck:E.parseDeck(preList('atla'))},{name:'Opp',ai:true,deck:E.parseDeck(preList('rith'))}],{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.gy=[]});E.advance();g.players.forEach(p=>{p.hand=[];p.tr=[]});P=g.players[0];Q=g.players[1];g.stack=[];g.tasks=[]};
const put=(k,o=0)=>{const i={id:id++,k,o,c:o};g.players[o].bf.push(i);return i};
const drain=()=>{for(let n=0;n<20&&P.tr.length;n++){const x=P.tr.shift();E.apply(x.f,P,E.byId(x.s)||x.src,undefined,{...x.it,id:x.s})}};
const cast=(k,o=0)=>{const p=g.players[o],h={id:id++,k,o,c:o};p.hand.push(h);for(const f of E.find(k).fx.filter(f=>f.tr==='S'))E.apply(f,p,h,undefined,{id:h.id});E.advance()};
const egg=at=>{E.apply(E.find('Atla Palani, Nest Tender').fx.find(f=>f.op==='O'),P,at,undefined,{id:at.id});E.advance();drain();return P.bf.find(i=>i.t!=null)};
for(const w of ['Blasphemous Act','Wrath of God','Sweltering Suns']){
  neu();const at=put('Atla Palani, Nest Tender');A(!!egg(at),w+': Atla makes an Egg');
  cast(w);A(!E.byId(at.id)||E.where(at.id).z!=='bf',w+': Atla is gone');
  A(P.tr.some(t=>t.n==='Atla Palani, Nest Tender'&&t.f.op==='du'),w+': Atla still sees the Egg die');
  const n0=P.bf.length;drain();E.advance();A(P.bf.length>n0,w+': the trigger resolves without Atla and a creature enters');
}
// Blood Artist and two other creatures die together: three triggers (itself and both others)
neu();put('Blood Artist');put('Grizzly Bears');put('Grizzly Bears');cast('Wrath of God');
{const n=P.tr.filter(t=>t.n==='Blood Artist'&&t.f.op==='L').length;A(n===3,'Blood Artist sees itself and both creatures that died with it ('+n+')')}
// one at a time: a creature that died earlier does not see later deaths
neu();const ba=put('Blood Artist');const gb=put('Grizzly Bears');E.move(ba,'gy');E.advance();P.tr=[];E.move(gb,'gy');E.advance();
A(!P.tr.some(t=>t.n==='Blood Artist'),'a creature that died earlier does not see a later death');
console.log(JSON.stringify(E.G).length>0?'ok state stays plain JSON':'FAIL json');
