const CT={0:6,1:4.2,2:2.9};
const THR={0:6.2,1:4.8,2:3.4};
// online games: the log is shared, so it speaks of everyone by name ("Ann draws") instead of "you"
const vai=p=>p.ai||!!G.net;
const VB3={are:'is',have:'has',can:'can','can’t':'can’t',may:'may',do:'does'};
const third=(s,n)=>s.replace(/\b[Yy]ou (are|have|can’t|can|may|do|[a-z]+)\b/g,(m,v)=>n+' '+(VB3[v]||(/(s|sh|ch|x|o)$/.test(v)?v+'es':v+'s'))).replace(/\b[Yy]ours\b/g,'theirs').replace(/\b[Yy]our\b/g,n+'’s').replace(/\b[Yy]ou\b/g,n);
// statistics against a player (end screen): solo G.st for the human, online one set per seat
const stOf=i=>G.net?((G.sts??={})[i]??={ctr:0,rem:0,wipe:0,dmg:0}):G.st;
// x: what the other players read instead in online games, when s names a card only p may know
const log=(p,s,k,x)=>{G.lc=(G.lc||0)+1;if(G.net&&typeof s==='string')s=third(s,G.players[HU]?.name||'');const e={p,s,k,r:G.round,n:G.lc};if(G.net&&x!=null)e.x=x;G.log.push(e);if(G.log.length>700)G.log.shift()};
const mk=(k,o)=>({id:G.nid++,k,o,c:o});
function newGame(decks,opts){
  G={round:0,active:-1,players:[],stack:[],tasks:[],prompts:[],log:[],nid:1,opts,cb:null,over:null,st:{ctr:0,rem:0,wipe:0,dmg:0}};if(opts.net)G.net=opts.net;else HU=0;
  decks.forEach((d,i)=>{
    const p={i,name:d.name,ai:d.ai,sm:d.sm,life:40,lib:[],hand:[],bf:[],gy:[],ex:[],cmd:[],tax:{},cd:{},land:0,pool:{},dead:false,tr:[],mull:0};
    G.players.push(p);
    for(const [n,q] of d.deck.cards)for(let j=0;j<q;j++)p.lib.push(mk(n,i));
    for(const n of d.deck.cmd){const c=mk(n,i);c.cmd=1;p.cmd.push(c)}
    {const m={};for(const c of p.lib){const x=card(c);if(x.cr)for(const t of(x.t.split('Creature ')[1]||'').split(' '))if(t&&!/Human/.test(t))m[t]=(m[t]||0)+1}p.typ=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'Human'}
    {const m={};for(const c of[...p.lib,...p.cmd])for(const x of card(c).col)if(card(c).cr)m[x]=(m[x]||0)+1;p.mcol=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'W'}
    p.ctl=p.lib.filter(c=>card(c).fx.some(f=>f.op==='C')).length;p.rea=Math.min(.35,[...p.lib,...p.cmd].filter(c=>card(c).fx.some(f=>f.op==='J'||f.op==='zg')).length*.035);
    shuffle(p.lib);p.hand=p.lib.splice(0,7);
  });
  for(const p of G.players)if(p.ai){
    for(let m=0;m<(opts.mull==='free'?6:3);m++){const l=p.hand.filter(c=>card(c).land).length;if(smart(p)?kiMull(p.hand,p):l>=2&&l<=5)break;p.lib.push(...p.hand);shuffle(p.lib);p.hand=p.lib.splice(0,7);p.mull=m+1}
    if(opts.mull!=='free')for(let k=1;k<p.mull;k++){const w=worst(p);p.lib.push(...p.hand.splice(p.hand.indexOf(w),1))}
  }
  for(const p of G.players)if(p.cmd.some(c=>c.k==='The Noble Serpent'))for(let k=4;k-->0;)p.gy.push(p.lib.shift());
  G.start=opts.start==='me'?0:Math.floor(rnd()*G.players.length);
  for(const p of G.players)if(!p.ai)G.prompts.push({t:'mull',h:p.i});
  G.tasks=[{t:'turn',p:G.start}];
  log(-1,`${G.players[G.start].name} ${vai(G.players[G.start])?'starts':'start'}.`);
  return G;
}
const alive=()=>G.players.filter(p=>!p.dead),foes=p=>alive().filter(q=>q!==p);
const all=()=>G.players.flatMap(p=>p.em?.length?[...p.bf,...p.em]:p.bf);
// what a player's triggers and static rules come from: the battlefield and the emblems (CR 114.4)
const withEm=p=>p.em?.length?[...p.bf,...p.em]:[...p.bf];
// eminence: a commander in the command zone with a trigger whose condition is emi. The copy only has those triggers (trigRules).
const withCmd=p=>p.cmd.some(i=>i.k!==HIDK&&card(i).emn)?[...withEm(p),...p.cmd.filter(i=>i.k!==HIDK&&card(i).emn).map(i=>({...i,em1:1}))]:withEm(p);
const byId=id=>{if(id==null)return;for(const p of G.players)for(const c of p.bf)if(c.id===id)return c};
let AC=null,ATC=null,ANC=null; // cache, valid while the battlefield doesn't change
function pure(f){if(AC)return f();const A=all();{const B=gyAnthems();AC=A.filter(i=>card(i).aN);if(B)AC.push(...B)}ANC=new Map();if(G.at){ATC=new Map();for(const s of A)if(s.at!=null)ATC.has(s.at)?ATC.get(s.at).push(s):ATC.set(s.at,[s])}try{return f()}finally{AC=ATC=ANC=null}}
function where(id){for(const p of G.players)for(const z of['bf','hand','gy','ex','lib','cmd']){const i=p[z].findIndex(c=>c.id===id);if(i>=0)return{p,z,i,c:p[z][i]}}return null}
const CW={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G'};
const OUTL=['Assassin','Mercenary','Pirate','Rogue','Warlock'];/* "Outlaw" is a batch of creature types */
const isT=(c,w)=>w==='Outlaw'?OUTL.some(x=>isT(c,x)):c.chg&&CTY.has(w)?true:CW[w]?c.col.includes(CW[w]):w==='Legendary'?c.leg:w==='Creature'?c.cr:w==='Permanent'?true:c.t.split(' ').includes(w)||(w[0]==='C'&&c.t.includes(w));
function atts(i){return ATC?ATC.get(i.id)||[]:G.at?all().filter(s=>s.at===i.id):[]}
