// ---------- Smart opponents ----------
// The AI plays through its options on a copy of the game and takes the best one. It doesn't use other players' hidden cards or the order of libraries.
// on huge boards the AI no longer works everything out and plays by simple rules instead
const smart=p=>!G.sim&&p.ai&&(p.sm??G.opts.lvl>0)&&G.players.reduce((a,q)=>a+q.bf.length,0)<260;
const cl=x=>{if(x===null||typeof x!=='object')return x;if(Array.isArray(x)){const r=new Array(x.length);for(let i=0;i<x.length;i++)r[i]=cl(x[i]);return r}const r={};for(const k in x)r[k]=cl(x[k]);return r};
const THINK=.6; // share of the thinking time below that computer players use: 1 = up to 0.8 s per decision, .6 = up to 0.48 s
let NS=0,DL=0;const uhr=()=>performance.now(),frist=(ms,p)=>{DL=uhr()+ms*(G.opts.lvl>1&&!OLD(p)?1.6:1)*THINK},spaet=()=>uhr()>DL; // think for at most this long
// evaluation weights, tuned in comparison games
let KP={wA:.2,wB:.5,hand:1.6,mana:.1,life:4.5,risk:26,tempo:.45,thr:.12,land:7,rsv:1.5,big:.75};const KV={};const KQ=()=>KV[G.sm]||KP;
// KV[name]={...KP,old:1} with p.sm=name plays without the newer improvements, for comparison games
const OLD=p=>!!KV[p?.sm]?.old;
// run f on a copy; p is the player whose point of view is used
function sim(p,f,base){
  const g=G,ad=AD;NS++;AC=ATC=ANC=null;const L=g.log;g.log=[];G=cl(base||g);g.log=L;
  if(!G.sim){G.sim=1;G.mi=0;G.me=p.i;G.sm=p.sm;G.prompts=[];G.kn=null;for(const q of G.players){q.ai=true;q.tr=[];shuffle(q.lib)}for(const it of G.stack)if(!it.fx){const c=card(it.c);it.fx=c.perm?[]:aim(G.players[it.p],c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&f.op!=='C'),it)}for(const h of G.players[p.i].hand)h.kn=1}
  try{return f(G.players[p.i])}catch(e){if(globalThis.KIERR)throw e;return null}finally{G=g;AD=ad;AC=ATC=ANC=null}}
const flush=()=>{for(let n=0;n<200&&G.stack.length&&!G.over;n++)resolve();G.prompts=[]};
// ---- position value
const lifeV=l=>l<=0?0:KQ().life*Math.sqrt(l);
function sval(i){const c=card(i);let v;
  if(c.aura)return i.at!=null||i.atp!=null?c.cmc*.35:0;
  v=val(i);if(c.land)return c.fx.length*.15;if(c.mana&&!c.cr)return .4+c.fx.length*.2;
  if(c.cr){const w=pow(i);if(has(i,'F')||has(i,'0')||has(i,'w')||has(i,'s'))v+=w*.16;if(has(i,'T'))v+=w*.06;if(has(i,'D'))v+=.6;if(has(i,'I'))v+=1;if(has(i,'X'))v+=.6;if(has(i,'L'))v+=w*.12;if(has(i,'2'))v+=w*.35;if(i.frz)v*=.8;
    if(G.at){const a=locked(i,'a'),b=locked(i,'b');if(a&&b)v*=locked(i,'x')?.15:.35;else if(a||b)v*=.65}}
  if(i.eot)v*=i.eot==='h'?.5:.12;return v}
const manaCap=q=>{let m=0;for(const i of q.bf){const c=card(i);if(c.land)m+=/^\d+$/.test(c.mana?.n||'')?+c.mana.n:1;else if(c.mana&&!/token/i.test(c.t))m+=parseInt(c.mana.n)||1;else if(c.mana)m+=.35}return m};
function strength(q,me){
  if(q.dead)return 0;let b=0;for(const i of q.bf)b+=sval(i);for(const i of q.ph||[])b+=val(i)*.85;if(b>26)b=26+(b-26)*KQ().big;let s=b+lifeV(q.life)+KQ().land*Math.log(1+manaCap(q));
  if(me){let h=0,n=0;const l=lands(q);for(const i of q.hand){n++;const c=card(i);h+=(i.tu?3.4:!i.kn?2:c.land?(l<6?1.7:.6):c.cmc>l+4?KQ().hand*.7:KQ().hand)*(n>6?.45:1)}s+=h}else s+=2*Math.min(q.hand.length,7);
  if(G.mon===q.i)s+=3;if(q.rea&&q.gy.length){let a=0,c=0;for(const i of q.gy)if(card(i).cr){const v=card(i).cmc;if(v>a){c=a;a=v}else if(v>c)c=v}s+=(a+c*.5)*q.rea}
  for(const k in q.cd){const d=q.cd[k];s-=10*(d/21)**2}return s}
const evas=(i,d)=>{const B=d.bf;for(const b of B)if(card(b).cr&&!b.tap&&canBlock(b,i))return false;return true};
// how much damage could q get through next round?
function threatOf(q,p){let un=0,cmd=0;const R=[];for(const i of q.bf){if(!card(i).cr||has(i,'d')||locked(i,'a'))continue;const w=pow(i)*(has(i,'2')?2:1);if(w<=0)continue;if(evas(i,p)){un+=w;if(!OLD(p)&&i.cmd&&(p.cd[i.id]||0)+w>=21)cmd=1}else R.push(w)}
  if(cmd)return Math.max(p.life,1);let b=0;for(const i of p.bf)if(card(i).cr&&!i.tap&&!has(i,'j')&&!locked(i,'b'))b++;R.sort((x,y)=>y-x);return un+R.slice(b).reduce((a,x)=>a+x,0)}
const evalS=p=>{AC=ATC=ANC=null;return pure(()=>evalS0(p))};
function evalS0(p){
  if(p.dead)return-400;const F=G.players.filter(q=>q!==p&&!q.dead);if(!F.length)return 400;
  const S=F.map(q=>strength(q)+(G.grud?.[p.i+'-'+q.i]||0)),T=S.reduce((a,x)=>a+x*x,0)||1;let v=strength(p,1)+(G.mi||0);
  const mx=Math.max(...S),lead=v>=mx;F.forEach((q,k)=>{v-=S[k]*(KQ().wA+KQ().wB*S[k]*S[k]/T);});v-=F.length*7;
  if(p.skt)v-=9*p.skt;for(const q of F)if(q.skt)v+=5*q.skt; // a turn that will be skipped
  let worst=0;for(const q of F){const d=threatOf(q,p),pr=lead?.6:.42;if(d>=p.life)worst=Math.max(worst,KQ().risk*pr);else v-=pr*KQ().tempo*(lifeV(p.life)-lifeV(p.life-d))}v-=worst;
  if(G.active===p.i||G.rsv)for(const h of p.hand){const c=card(h);if(c.inst&&!c.kw.includes('Z')&&(K(c,'C','S').length||K(c,'K','S').length)&&canCast(p,h)){v+=KQ().rsv;break}}
  return v}
// evaluate the position after a sensible attack (counts haste, pumps, removed blockers)
function fight(p){if(G.active!==p.i||G.m2===G.turns||G.atkd2===G.turns)return;aiAttack(p);if(!G.cb)return;runCb()}
function runCb(skip){flush();if(!G.cb)return;for(const d of new Set(G.cb.atks.map(a=>a.def)))if(d!==skip&&!G.players[d].dead)aiBlock(G.players[d]);if(Object.values(G.cb.bl).some(b=>b.length)){blocked();flush()}if(G.cb)combatDmg();flush()}
// ---- list and carry out plays
const isM=f=>f.op==='M';
function targetsFor(p,f,it,n){const L=[];if(!'KS'.includes(f.op)||f.a[5]==='Y')return L;const no=[];for(let k=0;k<n;k++){const t=bestTarget(p,f.op==='S'?{a:[f.a[0],'x'],no}:{...f,no},it);if(!t)break;L.push({tg:t.i.id});no.push(t.i.id)}
  if(f.a[0].includes('f')&&f.a[1]?.[0]==='#')for(const q of foes(p))L.push({tf:q.i});return L}
const moves=(p,inst)=>pure(()=>moves0(p,inst));
// effects a computer player gains nothing from: flash for this turn, a color or land type, and, in its own main phase, phasing out its own permanents
// also: a copy of something that is no better, a life exchange that does not help, protection while nothing threatens, and a promise for a creature that is not about to die
const idleAb=(f,own,p,i)=>f.op==='eqa'&&attachAim(p,f,i).v<1||f.op==='clv'&&!p.bf.some(x=>card(x).loy!=null&&x.lu===G.turns)||f.op==='lka'||f.op==='nbk'&&(!own||G.step==='postcombatMain'||!!G.nbr?.some(r=>r.s===i.id)||f.a[1]==='S'&&!canAtk(i))||f.op==='ply'||f.op==='una'||f.op==='unb'||f.op==='dnt'||f.op==='gcm'&&massControlGain(p,f,i)<=1||f.op==='own'&&!all().some(x=>x.c!==x.o&&x.o===p.i)||f.op==='bcp'&&(f.a[4]||'')[0]!=='J'&&!copyAim(p,f,i)||f.op==='lsx'&&lifeWorth(p,f,lifeAim(p,f,i)||p,i)<2||f.op==='pst'&&!f.a[1].includes('z')&&!lifeDanger(p)||own&&(f.op==='dtd'||f.op==='p'&&f.a[0]==='0'&&f.a[1]==='0'&&!f.a[2])||f.op==='flg'||f.op==='lok'||f.op==='tgp'&&f.a[2]==='look'||own&&(f.op==='pho'||f.op==='K'&&f.a[1]==='o'&&f.a[5]==='Y');
function moves0(p,inst){
  const R=[],own=G.active===p.i&&!inst;
  for(const h of[...p.hand,...p.cmd,...p.gy.filter(h=>gyInfo(p,h)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])]){
    const ig=p.gy.includes(h),gk=ig&&gyInfo(p,h).k,c=card(castFace(h,gk));if(c.land||K(c,'C','S').length||c.fx.some(f=>f.op==='V'))continue;if(!own&&!c.inst&&!hasFlash(p,h))continue;if(own&&c.inst&&c.fx.some(f=>f.tr==='S'&&['pho','K','pst'].includes(f.op)&&idleAb(f,own,p,h)))continue;if(c.leg&&c.perm&&p.bf.some(b=>b.k===h.k))continue;
    if(ig&&!['Fl','Ha','gc','Di','Un','sp'].includes(gk))continue;if(gk==='Un'&&!own)continue;
    for(const alt of[null,...(ig?[]:new Set(c.fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1))))]){
      const pay=ig?gyCast(p,h):canCast(p,h,alt);if(!pay||pay.pitch)continue;const f=alt||c.perm?null:c.fx.find(f=>f.tr==='S'&&'KS'.includes(f.op)&&!f.m&&!f.pay);
      const T=f?targetsFor(p,f,{x:pay.x,self:h},inst?3:4):[];if(T.length)for(const t of T)R.push({k:'c',id:h.id,alt,t});else R.push({k:'c',id:h.id,alt})}}
  for(const i of[...p.bf,...openAb(p),...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl'))]){const on=!p.gy.includes(i),seen=new Set();const A=on?abilsFor(p,i):gyAb(i);for(const f of A){if(seen.has(f.tr)||['cw','?','et','sr','cs'].includes(f.op))continue;seen.add(f.tr);if(A.every(g=>g.tr!==f.tr||idleAb(g,own,p,i)||on&&i.c!==p.i&&giftOnly(g)))continue;
    if(A.some(g=>g.tr===f.tr&&g.op==='xcm'&&g.a[0]==='-')&&fxScore(p,{tr:f.tr,op:'xcm',a:['-'],m:0},{id:i.id})<2)continue; // another combat: once the attackers are tapped
    if(!own&&(f.tr[0]!=='a'||card(i).fx.some(f=>f.op==='sor')))continue;if(!abil(p,i,f))continue;
    if(f.op==='at'){if(i.used)continue;for(const x of p.bf.filter(x=>card(x).cr&&x.id!==i.at&&x.id!==i.id&&equipFits(f,x,p)&&canEquip(x,i)).sort((x,y)=>val(y)-val(x)).slice(0,3))R.push({k:'a',id:i.id,tr:f.tr,h:x.id});continue}
    const T=!f.m&&'KS'.includes(f.op)?targetsFor(p,f,{...i},3):[];if(T.length)for(const t of T)R.push({k:'a',id:i.id,tr:f.tr,t});else R.push({k:'a',id:i.id,tr:f.tr})}}
  return R}
function doMove(p,m,o={}){
  const w=where(m.id);if(!w)return false;const i=w.c;
  if(m.k==='c'){const ig=w.z==='gy',pay=ig?gyCast(p,i):canCast(p,i,m.alt);if(!pay)return false;if(pay.gk==='Un'){unearth(p,i,pay.pl);return true}
    let fx;if(m.t||o.ctr!=null){const c=card(i),it={x:pay.x,self:i,kick:pay.kick};fx=aim(p,c.fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!(o.ctr!=null&&f.m)),it);if(m.t){const f=fx.find(f=>'KS'.includes(f.op));if(f){f.tg=m.t.tg;f.tf=m.t.tf;if(f.tgs)f.tgs=[m.t.tg,...f.tgs.filter(x=>x!==m.t.tg)].slice(0,f.tgs.length)}}}
    cast(p,i,{pay,x:pay.x,alt:m.alt,fx,ctr:o.ctr});if(o.ctr!=null){const u=(counterOf(card(i),pay.kick)||card(i).fx.find(f=>f.op==='C'))?.a[1];if(u)G.stack.at(-1).un=numAI(u,p)}return true}
  const F=(w.z==='gy'?gyAb(i):abilsFor(p,i)).filter(f=>f.tr===m.tr),a=F.length&&abil(p,i,F[0]);if(!a)return false;
  if(m.h!=null){payAbil(p,i,a);abilityUsed(p,i,null,{});const h=byId(m.h);if(h&&byId(i.id))attach(i,h);return true}
  const src=abilitySource(i,a);log(p.i,`${p.name} activates ${card(src).n}.`);const u=payAbil(p,i,a),g=G.nid++;if(a.dc)((G.cx??={})[g]={dc:a.dc});
  if(F.every(isM)||F.every(isUp)){for(const f of F)apply(f,p,src,undefined,{sac:u,x:a.x});return true}
  if(m.t)G.fix={id:src.id,...m.t};const it={sac:u,g,x:a.x};queue(p,src,F,it);G.fix=null;abilityUsed(p,src,F,it);return true}
const jit=()=>G.opts.lvl>1?0:rnd()*1.1-.3;
function kiAct(p){
  if(p.land<landMax(p)){const L=[...p.hand,...p.gy.filter(i=>gyLand(p,i)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])].filter(i=>card(i).land&&!noLandFrom(p,i));let l=bestLand(p,L),f=0;
    if(!l&&(lands(p)<7)){l=p.hand.find(i=>card(i).back?.land);f=1}if(l){playLand(p,l,f);return true}}
  const M=moves(p);if(!M.length)return aiCycle(p);frist(450,p);
  const pre=G.m2!==G.turns,v0=sim(p,q=>{const a=evalS(q);if(pre){fight(q);return Math.max(a,evalS(q))}return a});
  // step 1: each play on its own, step 2: the best ones with a follow-up
  const run=(m,b,full)=>sim(p,q=>{const a=avail(q);if(!doMove(q,m))return null;flush();if(q.dead)return-400;const sp=Math.max(0,a-avail(q))*KQ().mana;G.mi+=sp;let v=evalS(q);const st=G;if(full===1&&pre){fight(q);v=Math.max(v,evalS(q))}return full===2?{v,g:st}:v},b);
  let R=M.slice(0,40).map(m=>({m,v:run(m,null,0)})).filter(x=>x.v!=null);if(!R.length)return aiCycle(p);
  R.sort((a,b)=>b.v-a.v);
  const deep=G.opts.lvl>1&&!OLD(p);for(const x of R.slice(0,deep?8:6))if(pre)x.v=run(x.m,null,1)??x.v;
  const ri=R.filter(x=>x.m.k==='a'?card(where(x.m.id).c).fx.some(f=>f.tr===x.m.tr&&isM(f)):card(where(x.m.id).c).fx.some(f=>f.tr==='S'&&isM(f))).slice(0,2);
  for(const x of[...new Set([...R.slice(0,deep?4:3),...ri])]){if(spaet())break;const s=run(x.m,null,2);if(!s)continue;let b=x.v,bm=null;
    const Q=sim(p,q=>moves(q).filter(y=>!(y.id===x.m.id&&y.k===x.m.k)).slice(0,ri.includes(x)?14:8),s.g)||[];for(const y of Q){if(spaet())break;const v=run(y,s.g,0);if(v!=null&&v>b){b=v;bm=y}}if(bm&&pre)b=Math.max(b,run(bm,s.g,1)??-999);x.v2=b}
  for(const x of R)x.s=Math.max(x.v,(x.v2??-999)-.15)+jit();R.sort((a,b)=>b.s-a.s);
  if(R[0].s<=v0+KP.thr)return aiCycle(p);
  return doMove(p,R[0].m)||aiCycle(p)}
// ---- attack
function kiAttack(p){
  kiCrew(p);frist(500,p);const A=p.bf.filter(i=>canAtk(i)&&(combatPower(i)>0||mustAtk(i)||card(i).fx.some(f=>f.tr==='k'))).sort((a,b)=>pow(b)-pow(a));if(!A.length)return false;const F=foes(p);
  const key=s=>A.map(a=>s[a.id]??'-').join(),seen=new Map();let n=0;
  // a target is a player's seat or 'w'+id for a planeswalker or battle (WD: its defending player)
  const W=atkW(p).slice(0,4),WD=Object.fromEntries(W.map(w=>['w'+w.id,w.d])),tA=(id,d)=>typeof d==='string'?{id,def:WD[d],pw:+d.slice(1)}:{id,def:d};
  const er=d=>stat(G.players[d],'er').length,legal=(a,d)=>typeof d==='string'?!(er(WD[d])&&atts(a).some(s=>card(s).aura&&s.c===WD[d]))&&!mustAtk(a):!nay(a,d)&&!(er(d)&&atts(a).some(s=>card(s).aura&&s.c===d))&&(!mustAtk(a)||goadDefs(a,F).some(q=>q.i===d));
  const ev=s=>{const k=key(s);if(seen.has(k))return seen.get(k);n++;const L=Object.entries(s).map(([id,d])=>tA(+id,d));const v=sim(p,q=>{if(L.length){declare(q,L);runCb()}return evalS(q)})??-999;seen.set(k,v);return v};
  const v0=ev({});let C=[{}];const h=sim(p,q=>{aiAttack(q);return G.cb?G.cb.atks.filter(a=>A.some(x=>x.id===a.id)).map(a=>[a.id,a.pw!=null?'w'+a.pw:a.def]):null});if(h)C.push(Object.fromEntries(h));
  for(const d of F)C.push(Object.fromEntries(A.filter(a=>legal(a,d.i)).map(a=>[a.id,d.i])));for(const d of F)C.push(Object.fromEntries(A.filter(a=>legal(a,d.i)&&evas(a,d)).map(a=>[a.id,d.i])));for(const w of W)C.push(Object.fromEntries(A.filter(a=>legal(a,'w'+w.id)&&evas(a,G.players[w.d])).map(a=>[a.id,'w'+w.id])));
  C=C.map(s=>[ev(s),s]).sort((a,b)=>b[0]-a[0]);let[v,s]=C[0];const X=A.slice(0,9),cap=G.opts.lvl>1?90:55;
  for(let r=0;r<2;r++){let ch=false;for(const a of X){for(const d of[null,...F.map(q=>q.i),...W.map(w=>'w'+w.id)]){if(n>cap||spaet())break;if((s[a.id]??null)===d||d!=null&&!legal(a,d))continue;const t={...s};if(d==null)delete t[a.id];else t[a.id]=d;const w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}}if(!ch)break}
  // forced attackers
  for(const a of A)if((mustAtk(a)||G.frc===G.turns)&&s[a.id]==null){const d=goadDefs(a,F)[0];if(d)s[a.id]=d.i}
  const L=Object.entries(s).map(([id,d])=>tA(+id,d));if(!L.length||v<=v0+.05&&G.frc!==G.turns&&!A.some(a=>mustAtk(a)))return false;declare(p,L);return true}
// ---- blocking, also with several creatures
function kiBlock(d){
  const at=G.cb.atks.filter(a=>a.def===d.i).map(a=>byId(a.id)).filter(Boolean),B=d.bf.filter(i=>card(i).cr&&!i.tap).sort((a,b)=>pow(b)-pow(a)).slice(0,9);if(!at.length||!B.length)return;frist(450,d);
  const can={};for(const b of B)can[b.id]=at.filter(a=>canBlock(b,a)).map(a=>a.id);const seen=new Map();let n=0;
  const ev=s=>{const bl={};for(const b in s)(bl[s[b]]??=[]).push(+b);for(const a of at)if(bl[a.id]?.length&&bl[a.id].length<minBlk(a)||bl[a.id]?.length>1&&has(a,'O'))return-999;const k=B.map(b=>s[b.id]??'-').join();if(seen.has(k))return seen.get(k);n++;
    const v=sim(d,q=>{for(const a of at)delete G.cb.bl[a.id];for(const a in bl)G.cb.bl[a]=bl[a];for(const e of new Set(G.cb.atks.map(a=>a.def)))if(e!==d.i&&!G.players[e].dead&&!G.cb.atks.some(a=>a.def===e&&G.cb.bl[a.id]?.length))aiBlock(G.players[e]);if(Object.values(G.cb.bl).some(b=>b.length)){blocked();flush()}if(G.cb)combatDmg();flush();return evalS(q)})??-999;seen.set(k,v);return v};
  const h=sim(d,q=>{aiBlock(q);const r={};for(const a in G.cb.bl)for(const b of G.cb.bl[a])if(B.some(x=>x.id===b))r[b]=+a;return r})||{};let s={},v=ev(s);const vh=ev(h);if(vh>v){v=vh;s=h}
  for(let r=0;r<2;r++){let ch=false;for(const b of B)for(const a of[null,...can[b.id]]){if(n>70||spaet())break;if((s[b.id]??null)===a)continue;const t={...s};if(a==null)delete t[b.id];else t[b.id]=a;const w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}
    // two blockers together
    if(!r)for(const a of at.slice(0,3)){const fr=B.filter(b=>s[b.id]==null&&can[b.id].includes(a.id)).slice(0,4);for(let x=0;x<fr.length;x++)for(let y=x+1;y<fr.length;y++){if(n>70||spaet())break;const t={...s,[fr[x].id]:a.id,[fr[y].id]:a.id},w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}}
    if(!ch)break}
  for(const b in s)(G.cb.bl[s[b]]??=[]).push(+b)}
// ---- responses to the stack
function kiCounter(it,q){
  const me=it.p===q.i;if(me)return false;const aimed=(it.fx||[]).some(f=>f.tg!=null&&byId(f.tg)?.c===q.i)||it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===q.i,able=[...q.hand,...q.bf].filter(i=>card(i).fx.some(f=>f.op==='C'&&/^(?:e$|a)/.test(f.tr)&&ctrOk(f,it,q,i.id))); // permanents and their abilities that counter it
  const ct=canCounter(q,it);if(!aimed&&(it.trig?!ct&&!able.length||abilityWorth(it)<1.5:imp(it)<2.4))return false;
  const M=[];if(ct)M.push({k:'c',id:ct.h.id,ctr:it.id});if(able.length)M.push(...moves(q,1).filter(m=>able.some(i=>i.id===m.id)));
  if(aimed||card(it.c).fx.some(f=>'WXE'.includes(f.op)))M.push(...moves(q,1).slice(0,10));if(!M.length)return false;
  const v0=sim(q,p=>{flush();return evalS(p)});if(v0==null)return false;let b=null,thr=G.opts.lvl>1?.5:1.2;
  for(const m of M){const v=sim(q,p=>{if(!doMove(p,m,{ctr:m.ctr}))return null;flush();return evalS(p)});if(v!=null&&v>(b?.v??v0+thr))b={v,m}}
  if(!b||G.opts.lvl<2&&rnd()<.12)return false;return doMove(q,b.m,{ctr:b.m.ctr})}
// ---- instants and abilities on other players' turns
function kiInstants(ev,i,q){
  const nx=ev==='end'&&nextP(G.active)===q.i,M=moves(q,1).slice(0,14);if(!M.length)return false;const thr=nx?.1:ev==='end'?2.2:ev==='perm'?2.4:.9;
  const fin=p=>{if(ev==='atk')runCb();else flush();return evalS(p)},v0=sim(q,fin);if(v0==null)return false;let b=null;
  for(const m of M){const v=sim(q,p=>{if(!doMove(p,m))return null;flush();return fin(p)});if(v!=null&&v>(b?.v??v0+thr))b={v,m}}
  if(!b||G.opts.lvl<2&&!nx&&rnd()<.15)return false;return doMove(q,b.m)}
// ---- searching: the card that helps most right now
function kiTutor(p,C,z){
  const l=lands(p);if((z==='hand'||z==='t')&&l<4&&!p.hand.some(h=>card(h).land)){const L=C.filter(i=>card(i).land);if(L.length)return bestLand(p,L)}
  const seen=new Set(),U=C.filter(i=>!card(i).land&&!seen.has(i.k)&&seen.add(i.k));if(!U.length)return C[0];const h=i=>{const c=card(i);return spellScore(p,i)-(Math.max(0,c.cmc-l-2))*1.5};U.sort((a,b)=>h(b)-h(a));if(G.sim||z!=='hand'&&z!=='t')return U[0];
  let b=U[0],bv=-999;for(const i of U.slice(0,10)){const v=sim(p,q=>{const w=where(i.id);if(!w)return null;if(card(w.c).cmc>l+3)return-500+card(w.c).cmc*.1;q.pool={WUBRG:card(w.c).cmc+1};cast(q,w.c,{pay:{},x:0});flush();return evalS(q)-card(i).cmc*.35});if(v!=null&&v>bv){bv=v;b=i}}return b}
// keep a hand with 2 to 5 mana sources and at least one early spell that its lands can actually pay for
const kiMull=(h,p)=>{if(OLD(p)){const l=h.filter(c=>card(c).land).length,r=h.filter(c=>card(c).mana&&!card(c).land&&card(c).cmc<3).length,s=h.filter(c=>!card(c).land&&card(c).cmc<=4).length;return l>=2&&l<=5&&l+r>=3&&s>=1||l===2&&r>=1}const C=h.map(card),src=C.filter(c=>c.land||c.mana&&c.cmc<3).map(c=>c.mana?.c??'WUBRG').join(''),pay=c=>c.c.pips.every(s=>[...s].some(x=>!'WUBRG'.includes(x)||src.includes(x))),l=C.filter(c=>c.land).length,r=C.filter(c=>c.mana&&!c.land&&c.cmc<3).length,s=C.filter(c=>!c.land&&c.cmc<=4&&pay(c)).length;return l>=2&&l<=5&&l+r>=3&&s>=1||l===2&&r>=1};
