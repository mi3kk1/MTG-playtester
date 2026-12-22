// Rule tests: triggered and activated abilities use the stack
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let bad=0;const A=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x)};let id=9e5,g,P,Q;
const neu=()=>{E.RND=Math.random;E.newGame([{name:'You',ai:false,deck:E.parseDeck(preList('shil'))},{name:'Geg',ai:true,deck:E.parseDeck(preList('rith'))}],{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.tr=[]});g.stack=[];g.turns=g.turns||1;P=g.players[0];Q=g.players[1]};
const put=(k,z='bf',o=0,x={})=>{const i={id:id++,k,o,c:o,...x};if(!E.find(k))throw k;g.players[o][z].push(i);return i};

// a computer's enter trigger waits on the stack and does its work when it resolves
neu();const ev=put('Elvish Visionary','bf',1),h0=Q.hand.length;E.etb(ev);
A('enter trigger goes on the stack',g.stack.length===1&&g.stack[0].trig===1&&!g.stack[0].ab,JSON.stringify(g.stack.map(s=>s.c.k)));
A('nothing drawn before it resolves',Q.hand.length===h0);
E.resolve();A('draws when it resolves',Q.hand.length===h0+1&&!g.stack.length);
A('it does not stop you when it does not concern you',!E.needMe({...g.stack[0]||{p:1,trig:1,fx:[],c:ev}},0));

// a computer's activated ability is on the stack, marked as activated, and you may answer when it targets your creature
neu();const ps=put('Prodigal Sorcerer','bf',1),me=put('Elvish Visionary','bf',0);
const F=E.abils(ps).filter(f=>f.tr[0]==='a'),a=E.abil(Q,ps,F[0]);E.payAbil(Q,ps,a);E.queue(Q,{...ps},F,{});
const it=g.stack.at(-1);
A('activated ability goes on the stack',!!it&&it.trig===1&&it.ab===1);
A('without an instant or ability you are not stopped',!!it&&!E.needMe(it,0));
put('Forest','bf',0);P.hand=[{id:id++,k:'Giant Growth',o:0,c:0}];
A('your creature is the target and you can answer, so you get to',!!it&&E.needMe(it,0));
E.resolve();E.sba();A('the creature dies when it resolves',!P.bf.some(i=>i.id===me.id));

// "as it enters" copies stay immediate (a 0/0 Clone must not die first)
neu();put('Serra Angel','bf',0);const cl=put('Clone','bf',1);E.etb(cl);E.sba();
A('Clone copies at once, without the stack',Q.bf.some(i=>i.id===cl.id)&&E.card(Q.bf.find(i=>i.id===cl.id)).n==='Serra Angel');

// your own ability: the further steps of the same ability come back after it resolves
neu();const v=put('Elvish Visionary','bf',0),h1=P.hand.length,rest=[{id:1,s:v.id,n:'x',src:{...v},f:{tr:'e',op:'D',a:['1','Y']},it:{g:5},nst:1}];
g.stack.push({id:2,p:0,c:{...v},trig:1,hum:1,fx:[{tr:'e',op:'D',a:['1','Y']}],k:1,it:{g:5},rest});
E.resolve();A('your ability resolves',P.hand.length===h1+1);
A('its next step waits for you',P.tr.length===1&&P.tr[0].nst===1);

// A long but finite batch must resolve without silently discarding entries.
neu();put('Elvish Visionary','bf',1);for(let k=0;k<450;k++)g.stack.push({id:id++,p:1,c:{k:'Elvish Visionary',id:id++},trig:1,fx:[],ai:1,ok:1,it:{}});
g.mine=1;const startEvent=g.ev||0;E.advance(2000);A('all 450 triggers resolve',!g.stack.length&&g.ev-startEvent===450);

process.exit(bad?1:0);
