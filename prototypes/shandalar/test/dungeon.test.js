const {makeCards}=require('../src/cards.js'),C=makeCards({find:()=>null,NAMES:[]}),W=require('../src/world.js').makeWorld(C.rng, require('../src/atlas.js').ATLAS);let bad=0,t=Date.now();
const O=[{},{gw:4,gh:3,guards:3,chests:4,down:1,altar:0},{gw:3,gh:4,guards:3,chests:4,dark:1,well:0},{gw:4,gh:4,guards:3,chests:5,down:1}];
for(let s=1;s<=300;s++){const d=W.dungeon(s*31,'WUBRG'[s%5],'ruin',O[s%4]),N=W.N,I=(x,y)=>Math.floor(y)*N+Math.floor(x);
 for(const q of [...d.sites.filter(q=>q.id!=='down'),...d.chests,...d.guards,...d.spots])if(!d.reach[I(q.x,q.y)]){bad++;console.log(s,'unreachable',q)}
 if(d.spots.length<(s%4?3:1)){bad++;console.log(s,'few spots',d.spots.length)}
 if(d.reach[I(d.boss.x,d.boss.y)]||W.blocked(d,...d.start)||W.blocked(d,d.boss.x,d.boss.y)){bad++;console.log(s,'boss or start')}
 // with the gates open the last room can be reached
 const R=new Uint8Array(N*N),Q=[I(...d.start)];R[Q[0]]=1;while(Q.length){const i=Q.pop();for(const j of [i+1,i-1,i+N,i-N])if(!R[j]&&d.ter[j]!==6)R[j]=1,Q.push(j)}if(!R[I(d.boss.x,d.boss.y)]){bad++;console.log(s,'sealed forever')}}
const w=W.generate(977);console.log('events',w.spots.length,'bad',bad,Date.now()-t+'ms');
if (bad) process.exitCode = 1;
