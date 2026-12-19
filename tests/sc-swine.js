// Curse of the Swine: exile X target creatures; for each one exiled, its controller creates a 2/2 Boar
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let bad=0;const A=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x)};let id=9e5,g,P;
const neu=()=>{E.RND=Math.random;E.newGame([{name:'You',ai:false,deck:E.parseDeck(preList('shil'))},{name:'Opp',ai:true,deck:E.parseDeck(preList('rith'))},{name:'Opp2',ai:true,deck:E.parseDeck(preList('rith'))}],{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.tr=[]});g.stack=[];g.tasks=[];P=g.players[0]};
const put=(k,o)=>{const i={id:id++,k,o,c:o};g.players[o].bf.push(i);return i};
const boars=o=>g.players[o].bf.filter(i=>i.t!=null&&E.card(i).n==='Boar').length;
const cast=tgs=>{const c={id:id++,k:'Curse of the Swine',o:0,c:0};P.hand.push(c);E.move(c,'gy');const it={g:g.nid++,x:tgs.length};for(const f of E.find('Curse of the Swine').fx)E.apply({...f,tgs:f.op==='K'?tgs.map(i=>i.id):null},P,c,undefined,it);E.sba()};
for(const n of[1,2,3]){neu();const T=[put('Grizzly Bears',1),put('Grizzly Bears',2),put('Grizzly Bears',1)].slice(0,n);cast(T);
  A(`X=${n}: ${n} creatures exiled`,T.every(i=>E.where(i.id)?.z==='ex'));
  const want1=T.filter(i=>i.o===1).length,want2=T.filter(i=>i.o===2).length;
  A(`X=${n}: Boars for each controller (${want1} and ${want2})`,boars(1)===want1&&boars(2)===want2&&boars(0)===0,`${boars(1)} ${boars(2)} ${boars(0)}`)}
// a target that is gone when it resolves gives no Boar
neu();const a=put('Grizzly Bears',1),b=put('Grizzly Bears',2);E.move(b,'gy');cast([a,b]);
A('a target gone before it resolves gives no Boar',boars(1)===1&&boars(2)===0,`${boars(1)} ${boars(2)}`);
// a creature that is stolen: the Boar goes to the one who controlled it
neu();const s=put('Grizzly Bears',1);s.c=2;g.players[1].bf.splice(g.players[1].bf.indexOf(s),1);g.players[2].bf.push(s);cast([s]);
A('the controller, not the owner, gets the Boar',boars(2)===1&&boars(1)===0);
console.log(bad?'FAIL '+bad:'ok all');
