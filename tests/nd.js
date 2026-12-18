// computer games using only the friends' decks
const E=require('../src/engine.js'),{PRE,preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const K=['giada','krenko','lathril','meren','talrand'],err={},W={};let lim=0,t0=Date.now(),g=0,R=[];
while(Date.now()-t0<(+process.argv[2]||60)*1000){const k=K.slice().sort(()=>Math.random()-.5).slice(0,4);
 E.newGame(k.map(n=>({name:n,ai:true,deck:E.parseDeck(preList(n))})),{lvl:2,stop:'smart',start:'rnd'});
 try{let r,j=0;const t=Date.now();for(;j<900;j++){r=E.advance(50);if(r==='over'||E.G.round>50)break;if(Date.now()-t>20000){err['slow '+k]=1;break}}if(r!=='over'){lim++}else{const w=E.G.players.filter(p=>!p.dead&&!p.lost);w.forEach(p=>W[p.name]=(W[p.name]||0)+1);R.push(E.G.round)}
 if(/NaN|"life":null/.test(JSON.stringify(E.G)))err.NaN=(err.NaN||0)+1}catch(e){const q=e.stack.split('\n').slice(0,3).join(' ');err[q]=(err[q]||0)+1}g++}
console.log(g,'games, without an end',lim,'rounds on average',R.reduce((a,b)=>a+b,0)/R.length,W,err);
