// Online games: two humans and one AI in the same game. HU is the seat whose browser runs the engine right now.
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const A=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,x);
const D=k=>E.parseDeck(preList(k));
E.RND=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
function game(){
  E.HU=0;
  E.newGame([{name:'Ann',ai:false,deck:D('zul')},{name:'Ben',ai:false,deck:D('krenko')},{name:'Talrand',ai:true,deck:D('talrand')}],{lvl:1,stop:'smart',start:'me',mull:'cmd',net:{v:1,ids:['a','b',null]}});
  return E.G;
}
let id=9e5;const inst=(k,o,z,x={})=>{const i={id:id++,k,o,c:o,...x};E.G.players[o][z].push(i);return i};

let g=game();
A('every human gets a mulligan decision',g.prompts.map(p=>p.t+p.h).join()==='mull0,mull1',JSON.stringify(g.prompts));
g.prompts=[];let r=E.advance();
A('Ann\'s main phase is marked as hers',r==='main'&&g.mine===1&&g.active===0,r+' '+g.mine);
// Ann ends her turn: Ben (human) is next and gets his own main phase
g.players[0].hand.splice(7);g.mine=0;r=E.advance();
A('Ben\'s main phase is marked as his',r==='main'&&g.mine===2&&g.active===1,r+' '+g.mine+' '+g.active);
A('the shared log names players instead of "you"',!g.log.some(l=>/\b[Yy]ou\b/.test(l.s)),g.log.map(l=>l.s).filter(s=>/\byou\b/i.test(s)).join(' | '));
A('the log is written in the third person',g.log.some(l=>/^Ann start/.test(l.s)||/Ann/.test(l.s)),g.log.slice(0,3).map(l=>l.s).join(' | '));

// a spell of Ben's that hits Ann: Ann must be asked, Ben not
g=game();g.prompts=[];r=E.advance();g.players[0].hand.splice(7);g.mine=0;r=E.advance();
const it={id:999,p:1,c:{id:1,k:'Lightning Bolt',o:1,c:1},fx:[{op:'L',a:['3','T'],tf:0}]};g.stack.push(it);
A('Ann is not stopped while she cannot answer',!E.needMe(it,0));
inst('Mountain',0,'bf');inst('Lightning Bolt',0,'hand');
A('Ann is asked about the spell that hits her, Ben not',E.needMe(it,0)&&!E.needMe(it,1));
if(it){it.okh={0:1};A('after Ann passes nobody is asked any more',!E.needMe(it,0)&&!E.needMe(it,1))}

// combat: an AI attack on both humans asks each defender to block, one after the other
g=game();g.prompts=[];g.tasks=[{t:'block',p:2}];g.active=2;g.turns=3;
inst('Grizzly Bears',0,'bf');inst('Grizzly Bears',1,'bf');
const a1=inst('Grizzly Bears',2,'bf'),a2=inst('Grizzly Bears',2,'bf');g.cb={p:2,atks:[{id:a1.id,def:0},{id:a2.id,def:1}],bl:{}};
r=E.advance(1);
A('both humans are asked to block',g.prompts.map(p=>p.t+p.h).join()==='block0,block1',JSON.stringify(g.prompts));

// a human dies: the game goes on for the others
g=game();g.prompts=[];E.advance();g.players[0].hand.splice(7);E.hurt(g.players[0],99,'test');
A('loss waits for the SBA checkpoint',!g.players[0].dead);E.sba();
A('the game continues after one human is out',g.players[0].dead&&!g.over,JSON.stringify(g.over));
E.hurt(g.players[1],99,'test');E.sba();
A('the game ends when no human is left: the AI wins',!!g.over&&g.over.w===2,JSON.stringify(g.over));

// solo games are unchanged: no G.net, HU 0 (also after an online game left it at another seat), "you" in the log
E.HU=1;E.newGame([{name:'You',ai:false,deck:D('zul')},{name:'Talrand',ai:true,deck:D('talrand')}],{lvl:1,stop:'smart',start:'me'});
A('solo: one mulligan prompt for player 0',E.G.prompts.length===1&&E.G.prompts[0].h===0);
A('solo: newGame resets the local seat to 0',E.HU===0,E.HU);
A('solo: log still says "You start"',E.G.log.some(l=>l.s==='You start.'),E.G.log.map(l=>l.s).join('|'));
