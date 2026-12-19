// Regression tests from player feedback: commander damage over several turns, and a table of four (one person,
// three computer opponents) that runs through many rounds with a plain-JSON state.
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let bad=0;const A=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x)};let id=9e5,g,P,Q;
const run=()=>{let r;for(let n=0;n<60;n++){r=E.advance(1);if(r==='stop'&&g.tasks[0]?.t==='stp'){g.tasks[0].w=[];continue}if(r!=='limit')break}return r};

// commander damage adds up over turns, and 21 from one commander ends the game for that player even with life left
E.RND=Math.random;
E.newGame([{name:'You',ai:false,deck:E.parseDeck(preList('shil'))},{name:'Opp',ai:true,deck:E.parseDeck(preList('rith'))}],{lvl:0,stop:'smart',start:'me'});
g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.tr=[]});g.stack=[];g.tasks=[];g.cb=null;g.turns=1;g.round=1;g.active=0;[P,Q]=g.players;
const cmd={id:id++,k:'Grizzly Bears',o:0,c:0,cmd:1,p1:5};P.bf.push(cmd);Q.life=100; // a 7/7 commander
const hit=()=>{g.stack=[];g.tasks=[];g.prompts=[];g.mine=0;const c=E.byId(cmd.id);for(const k of ['tap','sick','atk','hy'])delete c[k];E.declare(P,[{id:c.id,def:1}]);run();g.cb=null};
hit();A('first hit: 7 commander damage',(Q.cd?.[cmd.id]||0)===7&&Q.life===93,JSON.stringify(Q.cd)+' '+Q.life);
g.turns++;g.round++;hit();A('next turn: 14 in total',(Q.cd?.[cmd.id]||0)===14,JSON.stringify(Q.cd));
g.turns++;g.round++;hit();A('third hit: 21 → out, though life is left',Q.dead&&Q.life>0,JSON.stringify({cd:Q.cd,life:Q.life,dead:Q.dead}));

// four players, one of them a person played here by the computer's own choices: many rounds without an error
const keys=['shil','rith','mish','zul'];let rounds=0,err='';
for(let k=0;k<3&&!err;k++){
  E.newGame(keys.map((d,i)=>({name:'P'+i,ai:i>0,deck:E.parseDeck(preList(d))})),{lvl:1,stop:'smart',start:'rnd'});g=E.G;
  g.players[0].ai=true; // the person's seat makes the computer's choices: same engine, same rules
  try{for(let n=0;n<4000&&!g.over&&g.round<25;n++){const r=E.advance(50);if(r==='prompt'||r==='main'||r==='stack'||r==='stop'){g.prompts=[];g.tasks=g.tasks.filter(t=>t.t!=='stp');g.mine=0}
      if(n%100===0)JSON.parse(JSON.stringify(g))}}catch(e){err=String(e.stack||e).split('\n').slice(0,3).join(' | ')}
  rounds+=g.round}
A('four players: games run without an error',!err,err);A('…and get somewhere',rounds>=15,'rounds '+rounds);
if(bad)process.exit(1);
