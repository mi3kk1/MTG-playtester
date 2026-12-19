// Temporary power and toughness: they last through combat and go away in the cleanup step, not earlier
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let bad=0;const A=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x)};let id=9e5;
E.RND=Math.random;E.newGame([{name:'You',ai:false,deck:E.parseDeck(preList('shil'))},{name:'Opp',ai:true,deck:E.parseDeck(preList('rith'))}],{lvl:0,stop:'smart',start:'me'});
const g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.tr=[]});g.stack=[];g.tasks=[];g.turns=3;g.active=0;const P=g.players[0],Q=g.players[1];
const b={id:id++,k:'Grizzly Bears',o:0,c:0};P.bf.push(b);
E.apply({...E.find('Giant Growth').fx[0],tg:b.id},P,b,undefined,{});
E.apply({...E.find('Giant Growth').fx[0],tg:b.id},P,b,undefined,{});
A('two pumps add up',E.pow(b)===8&&E.tou(b)===8,E.pow(b)+'/'+E.tou(b));
b.p1=1;A('counters and pumps add up',E.pow(b)===9,String(E.pow(b)));
const l0=Q.life;E.declare(P,[{id:b.id,def:1}]);for(let n=0;n<40;n++){const r=E.advance(1);if(r==='stop'){g.tasks[0].w=[];continue}if(r!=='limit')break}
A('the pump still counts when damage is dealt',Q.life===l0-9,String(l0-Q.life));
A('and after combat, in the same turn',E.pow(b)===9);
g.mine=0;g.tasks.push({t:'end',p:0});for(let n=0;n<200&&g.active===0;n++){const r=E.advance(1);if(r==='stop'){g.tasks[0].w=[];continue}if(r!=='limit'&&g.active===0)break}
A('gone after the cleanup step',E.pow(b)===3&&E.tou(b)===3,E.pow(b)+'/'+E.tou(b));
console.log(bad?'FAIL '+bad:'ok all');
