// During a nested condition read, expose only the grants already applied.
const readingAnthems=new WeakMap();
function anthems(i){
  const cached=ANC?.get(i.id)||readingAnthems.get(i);
  if(cached)return cached;
  const r={p:0,q:0,k:''};
  readingAnthems.set(i,r);
  try{anthems0(i,r);ANC?.set(i.id,r);return r}
  finally{readingAnthems.delete(i)}
}
// Coat of Arms: other creatures that share a creature type; counted once per battlefield state (per type set)
const ctyp=c=>c.chg?['*']:c.cr?(c.t.split('Creature ')[1]||'').split(' ').filter(Boolean):[],COAW=new WeakMap();
function coaN(i){const T=ctyp(card(i));if(!T.length)return 0;let C=AC&&COAW.get(AC);if(!C){C={L:G.players.flatMap(p=>p.bf).filter(x=>card(x).cr).map(x=>({id:x.id,T:ctyp(card(x))})),m:new Map()};if(AC)COAW.set(AC,C)}
  const k=[...T].sort().join(' ');let n=C.m.get(k);if(n==null){n=C.L.filter(x=>x.T.length&&(x.T.includes('*')||T.includes('*')||x.T.some(t=>T.includes(t)))).length;C.m.set(k,n)}return n-1}
// Resolve conditional anthem grants only after their keyword providers.
// A mutual dependency cannot block its own group (CR 613.8b).
function dependentAnthems(pending,c,i,P,r){
  while(pending.length){
    const waiting=pending.map(x=>pending.filter(y=>x!==y&&
      x.read.some(k=>y.keys.includes(k)&&!has(i,k,r)&&survivesLoss(i,k,y.s.layerStamp))));
    const reaches=(x,to,seen=new Set())=>{
      if(x===to)return true;
      if(seen.has(x))return false;
      seen.add(x);
      return waiting[pending.indexOf(x)].some(y=>reaches(y,to,seen));
    };
    let pick;
    for(let n=0;n<pending.length;n++){
      const x=pending[n];
      if(waiting[n].some(y=>!reaches(y,x)))continue;
      if(!pick||(x.s.layerStamp||0)<(pick.s.layerStamp||0))pick=x;
    }
    pending.splice(pending.indexOf(pick),1);
    const {s,f}=pick;
    if(costHit(c,f.a[0],P,i,r))addAnthem(i,P,r,s,f);
  }
}
function addAnthem(i,P,r,s,f){
  const [,p,q,k]=f.a;
  // "you" in the amount is the controller of the static, also when it changes an opponent's creature (Meishin)
  const mine=G.players[s.c]||P,v=x=>{const ref=x.includes('.Attached')||x==='attacks'?i:s;return x[0]==='-'?-(num(x.slice(1),mine,ref)||0):num(x,mine,ref)||0};
  r.p+=v(p);r.q+=v(q);grantStatic(r,i,s,k);
}
// Cards in graveyards whose static ability works there (N?inGY:N,…). Kept per graveyard until its contents change.
const gyStatics=new WeakMap();
function gyAnthems(){
  let found;
  for(const p of G.players){
    const z=p.gy,last=z.at(-1);
    if(!last)continue;
    let c=gyStatics.get(z);
    if(!c||c.n!==z.length||c.last!==last)gyStatics.set(z,c={n:z.length,last,L:z.filter(i=>card(i).aG)});
    if(c.L.length)(found??=[]).push(...c.L);
  }
  return found;
}
const anthemSources=()=>{const B=gyAnthems();return B?[...all(),...B]:all()};
function anthems0(i,r){
  let pending;
  const c=card(i),NC=!c.cr;/* what a static gives a noncreature only counts if something can: a rule of its controller, or an Aura on it ("doesn't untap") */if(NC&&!i.kw&&!(AC||anthemSources()).some(s=>card(s).aN&&s.c===i.c)&&!(G.at&&atts(i).length))return r;const P=G.players[i.c];
  for(const s of AC||anthemSources()){if(!card(s).aN)continue;if(s.c===i.c)for(const f of card(s).fx)if(f.op==='bs'&&costHit(c,f.a[0],P,i)){if(!r.b||(s.layerStamp||0)>=r.b.stamp)r.b={stamp:s.layerStamp||0,p:+f.a[1],q:+f.a[2]};grantStatic(r,i,s,f.a[3])}for(const f of card(s).fx)if(f.op==='coa'&&f.tr==='N'&&c.cr){const n=coaN(i);r.p+=n;r.q+=n}else if(f.tr==='N'&&f.op==='N'&&(f.a[5]==='E'?s.atp===i.c:f.a[5]==='O'?s.c!==i.c:s.c===i.c||f.a[5]==='A')){
    const [w,p,q,k,o]=f.a;if(o&&s.id===i.id)continue;if(f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;if(NC&&!/Artifact|perm|Land|Enchantment|Equipment|Vehicle|Spacecraft|Treasure|Planeswalker|Food|Clue|Shrine/.test(w||''))continue;if(w&&/(^|[./])(n?kw.|fly|nofly|dfd)([./]|$)/.test(w)){
      const read=w.split(/[./]/).filter(t=>/^(n?kw.|fly|nofly|dfd)$/.test(t)).map(t=>t.endsWith('fly')?'F':t.at(-1));
      (pending??=[]).push({s,f,read,keys:k||''});continue;
    }
    if(w==='Q'?inPair(s,i):!w||costHit(c,w,P,i))addAnthem(i,P,r,s,f);
  }}
  for(const f of i.gx?[...c.fx,...i.gx.map(pfx)]:c.fx)if(f.tr==='N'&&f.op==='B'&&(!f.cnd||cond(f.cnd,P,i))){const v=x=>x[0]==='-'?-(num(x.slice(1),P,i)||0):num(x,P,i)||0;r.p+=v(f.a[0]);r.q+=v(f.a[1]);grantStatic(r,i,i,f.a[2])}
  for(const s of atts(i))if(card(s).t.includes('Treasure')&&stat(G.players[s.c],'gem').length)r.p+=2;
  for(const s of atts(i))for(const f of card(s).fx)if(f.op==='A'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))){/* .Attached counts on the creature, not on the Aura or Equipment itself */const v=x=>{const ref=x.includes('.Attached')?i:s;return x[0]==='-'?-(num(x.slice(1),G.players[s.c],ref)||0):num(x,G.players[s.c],ref)||0};r.p+=v(f.a[0]);r.q+=v(f.a[1]);grantStatic(r,i,s,f.a[2]);r.f=(r.f||'')+(f.a[3]||'')}
  if(pending)dependentAnthems(pending,c,i,P,r);
  return r;
}
const locked=(i,k)=>!!i.held?.length&&'abx'.includes(k)||k==='x'&&i.nax!=null&&i.nax===G.turns||!!G.at&&(anthems(i).f||'').includes(k);
