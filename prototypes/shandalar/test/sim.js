// AI plays against AI: node test/sim.js [games] — checks every deck and shows how tiers compare
const fs=require('fs'),zlib=require('zlib'),R=process.env.ENGINE||require('./pw.cjs').ENGINE;
const E=require(R+'/src/engine.js');E.loadDB(zlib.gunzipSync(fs.readFileSync(R+'/src/cards.gz')).toString());
const C=require('../src/cards.js').makeCards(E),L0=require('./load.cjs'),ST=L0.STORIES.find(q=>q.id===(process.env.STORY||'shandalar')),F={...L0,FOES:ST.foes,LORDS:ST.lords,LASTS:ST.lasts,STARTERS:ST.starters,LAWS:ST.laws,RELICS:ST.relics};C.init();
let bad=0;for(const f of [...F.FOES,...F.LORDS,...F.LASTS]){const c=E.find(f.cmd);if(!c||c.un||c.n!==f.cmd)console.log('COMMANDER',f.cmd,c?.n,c?.un,++bad);
 const d=C.build({cmd:f.cmd,tribe:f.tribe,tier:F.DECKTIER[f.tier],seed:7,ci:f.ci}),e=C.check(d).filter(x=>!(/commander/.test(x)&&(!c.leg||f.ci)));if(e.length)console.log(f.n,e,++bad)}
for(const [n,t,,o] of F.STARTERS){const c=E.find(n);if(!c||c.un)console.log('STARTER',n,c?.un,++bad);const d=C.build({cmd:n,tribe:t,tier:1,seed:3,ci:o}),e=C.check(d);if(e.length)console.log(n,e,++bad)}
console.log('bad',bad);
const O=+(process.argv[4]||0),N=+process.argv[2]||30,L=F.LIFE,W={},t0=Date.now(),err={};
for(let g=0;g<N;g++){const r=C.rng(g+99+O),s=r.pick(F.STARTERS),tier=+process.env.TIER||1+g%5,f=tier===5?r.pick(F.LASTS):tier===4?r.pick(F.LORDS):r.pick(F.FOES.filter(f=>f.tier===tier));
 const pt=+(process.argv[3]||1),ds=[C.build({cmd:s[0],tribe:s[1],tier:pt,seed:g,ci:s[3]}),C.build({cmd:f.cmd,tribe:f.tribe,tier:F.DECKTIER[tier],seed:g+1,ci:f.ci})];
 try{E.newGame(ds.map((d,i)=>({name:i?f.n:'Hero',ai:true,deck:C.toEngine(d)})),{lvl:1,stop:'smart',start:'rnd'});E.G.players[0].life=[25,25,31,37][pt];E.G.players[1].life=f.life||L[tier];const ex=tier===4?F.RELICS[f.c]:g%2?F.LAWS[E.find(f.cmd).ci[0]]:null;if(ex)E.G.players[1].bf.push({id:E.G.nid++,k:ex,o:1,c:1});
 let x;for(let j=0;j<900;j++){x=E.advance(50);if(x==='over'||E.G.round>60)break}
 const w=(W[tier]??={hero:0,foe:0,none:0,r:0});x==='over'?w[E.G.over.w===0?'hero':'foe']++:w.none++;w.r+=E.G.round}catch(e){const q=e.stack.split('\n').slice(0,3).join(' ');err[q]=(err[q]||0)+1}}
for(const k in W)console.log('tier',k,JSON.stringify(W[k]),'rounds',(W[k].r/(W[k].hero+W[k].foe+W[k].none)).toFixed(1));console.log((Date.now()-t0)/1000+'s',err);
