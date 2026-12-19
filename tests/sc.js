const E=require('../src/engine.js'),{PRE,preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const A=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,x);
const p=E.parseDeck(`1x Shilgengar, Sire of Famine (MH3) 110 *F* *CMDR*
1 Sol Ring (C21) 263
1x Reanimate [Reanimation]
2 Swamp (SLD) 1
1 Malakir Rebirth // Malakir Mire (ZNR) 111
1 Lim-Dul's Vault
1 Lightnig Bolt

SIDEBOARD:
1 Duress`);
A('Moxfield/Archidekt-Format',p.n===7&&p.cmd[0].startsWith('Shil')&&p.unknown.length===1,JSON.stringify([p.n,p.cmd,p.cards,p.unknown,E.suggest('Lightnig Bolt')]));
const q=E.parseDeck('1 Sol Ring\n30 Swamp\n\n1 Zul Ashur, Lich Lord');A('commander without a heading',q.cmd[0]==='Zul Ashur, Lich Lord');
const D=k=>E.parseDeck(preList(k));
function game(){E.newGame([{name:'You',ai:false,deck:D('zul')},{name:'Talrand',ai:true,sm:false,deck:D('talrand')}],{lvl:2,stop:'smart',start:'me'});E.G.prompts=[];E.advance();return E.G}
let id=9e5;const inst=(k,o,z,x={})=>{const i={id:id++,k,o,c:o,...x};E.G.players[o][z].push(i);return i};
const lands=(o,k,n)=>{for(let j=0;j<n;j++)inst(k,o,'bf')};
E.RND=()=>.3;
let g=game();g.players[1].hand=[];g.players[0].hand=[];lands(0,'Swamp',6);lands(1,'Island',2);inst('Counterspell',1,'hand');let s=inst('Sheoldred, the Apocalypse',0,'hand');inst('Dark Ritual',0,'hand'); // something to answer with (else the game passes on)
E.cast(g.players[0],s,{pay:E.canCast(g.players[0],s)});let r=E.advance();
A('opponent counters my spell, game stops',r==='stack'&&g.stack.length===2&&g.stack[1].ctr);
const isl=lands(0,'Island',2),cs=inst('Counterspell',0,'hand');E.cast(g.players[0],cs,{pay:E.canCast(g.players[0],cs),ctr:g.stack[1].id});r=E.advance();
A('I counter the counterspell, Sheoldred enters',r==='main'&&g.players[0].bf.some(i=>i.k.startsWith('Sheol')));
A('6 Swamps, 4 tapped',g.players[0].bf.filter(i=>i.k==='Swamp'&&i.tap).length===4);
g=game();g.players[1].hand=[];g.players[0].hand=[];lands(0,'Swamp',6);lands(1,'Plains',1);inst('Swords to Plowshares',1,'hand');s=inst('Gray Merchant of Asphodel',0,'hand');inst('Dark Ritual',0,'hand');E.cast(g.players[0],s,{pay:E.canCast(g.players[0],s)});r=E.advance();
A('removal on a fresh creature',r==='stack'&&g.stack[0].fx[0].tg===s.id,g.log.at(-1).s);A('Gary trigger waits, devotion 2',g.players[0].tr.length===2&&g.players[0].tr[0].f.op==='L');
g.stack[0].ok=1;r=E.advance();A('exiliert',g.players[0].ex.some(i=>i.k.startsWith('Gray'))&&r==='main');
g=game();g.players[0].gy=[];inst('Rest in Peace',1,'bf');s=inst('Diregraf Colossus',0,'bf');s.dmg=99;g.mine=1;E.advance();E.cast(g.players[0],inst('Swamp',0,'hand'),{pay:{}});E.advance();
A('Rest in Peace exiles instead of graveyard',g.players[0].ex.some(i=>i.k==='Diregraf Colossus')&&!g.players[0].gy.length);
g=game();const lord=inst('Lord of the Accursed',0,'bf'),z=inst('Diregraf Colossus',0,'bf');A('lord pumps other Zombies',E.pow(z)===3&&E.pow(lord)===2,E.pow(z)+' '+E.pow(lord));
g=game();g.players[0].bf=[];g.players[1].bf=[];const a=inst('Zul Ashur, Lich Lord',0,'bf',{cmd:1});g.cb=null;
A('commander dies → its owner chooses the zone',(()=>{a.dmg=50;E.cast(g.players[0],inst('Swamp',0,'hand'),{pay:{}});E.advance();return g.players[0].gy.some(i=>i.id===a.id)&&g.prompts.some(P=>P.t==='cmz'&&P.id===a.id&&P.z==='gy')})());
A('JSON round trip (undo)',(()=>{const j=JSON.stringify(E.G);E.G=JSON.parse(j);return ['main','prompt','stack'].includes(E.advance())})());
