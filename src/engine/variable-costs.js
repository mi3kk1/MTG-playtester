// ---------- A number of cards or permanents that its player chooses (requests 347 to 349) ----------
// In a cost string the number is x (0 or more) or x1 (at least one): &S!Creature!x sacrifice, &T!Artifact!x tap, &D!x!Land discard,
// &G!Creature!x exile from the graveyard, &H!White!x exile from the hand, &R!Swamp!x return to hand. How many were chosen is X.
// x-2 (or x1-2): X stays what it is, but the spell costs {2} less for each.
// extras() leaves x.vary={ty,min,less}; varyTo fills in the number: from here on it is a cost like any other.
function varyOf(o,ty,s){
  const m=/^x(\d?)(?:-(\d+))?$/.exec(s||'');
  if(!m)return +s;
  o.vary={ty,min:+m[1]||0,less:+m[2]||0};
  return o.vary.min;
}
const VARYC=/&[STDGHR]![^&]*?\bx\d?(?:-\d+)?(?=[!&]|$)/;
const VARYP={S:'sac',T:'tapc',G:'gyx',H:'hx',R:'ret'};
function varyPool(p,x,self){
  switch(x.vary.ty){
    case'S':return sacPool(p,x.sac,x.sac.o?self:null);
    case'T':return tapPool(p,x.tapc,self);
    case'R':return retPool(p,x.ret,self);
    case'G':return p.gy.filter(i=>i.id!==self&&fit(i,x.gyx.flt,p));
    case'H':return p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p));
    default:return p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p)));
  }
}
function varyTo(x,n,most){
  const k=VARYP[x.vary.ty],y={...x,varied:n,most};
  if(k)y[k]={...x[k],n};else y.disc=n;
  return y;
}
// what a computer player loses with one of them
const varyLoss=(p,ty,i)=>ty==='S'?card(i).land?lands(p)>7?1.4:3:val(i)*.8+.1:ty==='T'?.15+(card(i).cr&&!i.sick&&G.active===p.i&&G.step==='precombatMain'?Math.max(0,pow(i))*.35:0):
  ty==='R'?.3+val(i)*(card(i).land&&i.tap?.2:.5):ty==='G'?graveUse(i)*.35:ty==='X'?-.1:.4+hv(p,i)*.7;
// the number that is worth most: worth(n) is the gain from n of them
function varyBest(p,ty,L,min,most,worth){
  const loss=L.map(i=>varyLoss(p,ty,i)).sort((a,b)=>a-b);
  let best=null,top=-Infinity,sum=0;
  for(let n=0;n<=Math.min(most,L.length,20);n++){
    if(n)sum+=loss[n-1];
    if(n<min)continue;
    const s=worth(n)-sum;
    if(s>top+1e-9){top=s;best=n}
  }
  return best==null?null:{n:best,s:top};
}
// the person's own choice, if it fits
function varyChosen(x,ch,pool){
  const L=ch?.[x.vary.ty];
  return Array.isArray(L)&&L.length>=x.vary.min&&new Set(L).size===L.length&&L.every(id=>pool.some(i=>i.id===id))?L.length:null;
}
// What effects are worth whose amounts depend on the number: more targets count one by one, and nothing is gained beyond the last of them.
function varyWorth(p,fx,it){
  return fx.reduce((s,f)=>{
    const a=f.a,counted=/^(?:x|mn)\b/;
    if(f.op==='wyd')return s+varyWorth(p,a.slice(1).map(x=>x.replace(/^\?mn!1:/,'')).map(x=>({tr:'S',op:x.split('@')[0],a:x.split('@').slice(1),m:0})),it)*((cxo(it).mn??1)?1:0);
    if(f.op==='B'&&(a[3]||'').includes('#')){ // which creatures get it depends on the number
      const flt=dynF(a[3],p,it),L=p.bf.filter(i=>card(i).cr&&fit(i,flt,p));
      return s+L.reduce((v,i)=>v+(/I/.test(a[2]||'')?val(i)*.8:.5),0);
    }
    if(f.op==='O'&&a[4]==='size')return s+(numAI(a[0],p,it)||0)*((numAI(a[5],p,it)||0)*.9);
    if(f.op==='divide'){ // creatures it can kill, cheapest first; what is left goes to a player
      let n=numAI(a[0],p,it)||0,v=0;
      if(a[2]!=='c'&&foes(p).some(q=>q.life<=n&&!pHx(q)))v+=20;
      for(const i of foes(p).flatMap(q=>q.bf).filter(i=>divideLegal(p,it,i,a[2],sourceFilter(a[3],it.id))).map(i=>[tou(i)-(i.dmg||0),i]).sort((x,y)=>x[0]-y[0]))if(i[0]>0&&i[0]<=n){n-=i[0];v+=val(i[1])}
      return s+v+(a[2]==='c'?0:n*.45);
    }
    // the targets are known already: a number chosen while the effect happens
    if(f.op==='K'&&(f.tf!=null||f.tg!=null)){
      const n=a[1][0]==='#'?numAI(a[1].slice(1),p,it)||0:0,q=f.tf!=null&&G.players[f.tf];
      if(q)return s+(q===p?-1:1)*(n*.5+(q.life<=n?20:0));
      return s+(f.tgs||[f.tg]).map(id=>byId(id)).reduce((t,i)=>t+(i&&kills(i,a[1],p,it)?(i.c===p.i?-1:1)*(val(i)+danger(i,p))*.9:0),0);
    }
    if(f.op==='K'&&!/^[Ee]$/.test(a[6]||'')){
      const most=counted.test(a[2])?numAI(a[2],p,it)||0:+a[2]||1,no=[];let v=0;
      for(let t;no.length<most&&(t=bestTarget(p,{...f,no},it))&&t.s>=2.2;no.push(t.i.id))v+=t.s*.9;
      if(a[0].includes('f')&&a[1][0]==='#'){const n=numAI(a[1].slice(1),p,it)||0;v=Math.max(v,n*.5+(foes(p).some(q=>q.life<=n&&!pHx(q))?20:0))}
      return s+v;
    }
    if((f.op==='h'||f.op==='J')&&counted.test(a[0])){
      const flt=dynF(a[f.op==='h'?1:2],p,it),L=p.gy.filter(i=>i.id!==it.id&&(!flt||fit(i,flt,p))).map(val).sort((x,y)=>y-x);
      return s+L.slice(0,numAI(a[0],p,it)||0).reduce((t,v)=>t+v*(f.op==='h'?.6:.9)+.2,0);
    }
    return s+(fxScore(p,{...f,m:0},it)||0);
  },0);
}
// The cost with its number filled in, or null. fx: what the X is for; most: how many the mana allows.
function varyFill(p,x,i,fx,ch,most=99){
  const L=varyPool(p,x,i.id),top=Math.min(L.length,most);
  if(top<x.vary.min)return null;
  if(!p.ai){
    const n=varyChosen(x,ch,L);
    return ch?.[x.vary.ty]&&n==null||n>most?null:varyTo(x,n??x.vary.min,top);
  }
  const b=varyBest(p,x.vary.ty,L,x.vary.min,top,n=>varyWorth(p,fx,{...i,x:n}));
  return b&&(b.n||b.s>0)?varyTo(x,b.n,top):null;
}
// One permanent can't be tapped or sacrificed for the cost and give its mana for the same cost: plan the mana without them.
// x: the cost beside the mana, ch: the person's choices, self: the source.
function varyPlan(p,x,ch,self,plan){
  const rest=()=>x?.tapc?.n?tapPlan(p,x.tapc,ch?.T,self,plan):plan();
  return x?.sac?.n&&!x.sac.pair?sacPlan(p,x,ch?.S,self,rest):rest();
}
function tapPlan(p,t,ids,self,plan){
  const pool=tapPool(p,t,self),own=ids?pool.filter(i=>ids.includes(i.id)):[];
  if(own.length>=t.n)return withoutThem(own,plan);
  const r=plan(),used=r&&((r.pl||r).tap||[]);
  if(!r||pool.filter(i=>!used.includes(i.id)).length>=t.n)return r;
  // the ones that give no mana first
  const mana=new Set(sources(p).map(s=>s.i.id));
  return withoutThem([...pool.filter(i=>!mana.has(i.id)),...pool.filter(i=>mana.has(i.id))].slice(0,t.n),plan);
}
function withoutThem(L,plan){
  const was=L.map(i=>i.tap);
  for(const i of L)i.tap=1;
  try{return plan()}finally{L.forEach((i,k)=>{if(was[k]===undefined)delete i.tap;else i.tap=was[k]})}
}
// A Treasure can be sacrificed for its mana or for the cost, not for both. (A land may give its mana first.)
function sacPlan(p,x,ids,self,plan){
  const pool=sacPool(p,x.sac,x.sac.o?self:null),burn=new Set(sources(p).filter(s=>s.s).map(s=>s.i.id));
  if(!pool.some(i=>burn.has(i.id)))return plan();
  const own=ids?pool.filter(i=>ids.includes(i.id)):[];
  let L=own.length>=x.sac.n?own:null;
  if(!L){
    const r=plan(),used=r&&((r.pl||r).tap||[]);
    if(!r||pool.filter(i=>!(burn.has(i.id)&&used.includes(i.id))).length>=x.sac.n)return r;
    L=aiSac(p,x.sac,x.sac.o?self:null);
  }
  return withoutThem(L.filter(i=>burn.has(i.id)),plan);
}
// "costs {N} less for each": as few as make the spell payable. A person's own number counts; a computer player gives up no more than the spell is worth.
function varyLess(p,x,i,ch,plan){
  const L=varyPool(p,x,i.id),k=x.vary.less,own=p.ai?null:varyChosen(x,ch,L);
  if(!p.ai&&ch?.[x.vary.ty]&&own==null)return null;
  const loss=p.ai?L.map(j=>varyLoss(p,x.vary.ty,j)).sort((a,b)=>a-b):null;
  let sum=0;
  for(let n=own??x.vary.min;n<=(own??Math.min(L.length,20));n++){
    if(loss&&n){sum+=loss[n-1];if(sum>card(i).cmc*.6)return null}
    const y=varyTo(x,n,L.length),r=varyPlan(p,y,ch,i.id,()=>plan(n*k));
    if(r)return{x:y,r};
  }
  return null;
}

// Request 348: "Sacrifice any number of lands. …": mny,ACTION,FILTER,MIN. ACTION s sacrifice, d discard, t tap, x exile from your graveyard,
// h return to hand. The number is the amount mn (and mn!N the condition "N or more") for the rest of the ability.
const MNY={s:'S',d:'D',t:'T',x:'G',h:'R'};
function mnyPool(p,f,it){
  const act=f.a[0],flt=dynF(f.a[1],p,it),L=act==='d'?p.hand:act==='x'?p.gy:p.bf;
  return L.filter(i=>(!flt||fit(i,flt,p))&&!(act==='t'&&i.tap));
}
function mnyBest(p,f,src,it){
  const X=cxo(it),had=X.mn,L=mnyPool(p,f,it),own=it?.fx?.filter(g=>g!==f&&g.op!=='mny'&&g.tr===f.tr),rest=own?.length?own:src?card(src).fx.filter(g=>g.tr===f.tr&&g!==f&&g.op!=='mny'):[];
  try{
    return varyBest(p,MNY[f.a[0]],L,Math.min(+f.a[2]||0,L.length),99,n=>{
      X.mn=n;
      return rest.reduce((s,g)=>s+(g.cnd&&!cond(g.cnd.replace(/^>/,''),p,src,it)?0:varyWorth(p,[g],it)),0);
    });
  }finally{if(had==null)delete X.mn;else X.mn=had}
}
function anyNumber(f,p,src,it){
  const act=f.a[0],pool=mnyPool(p,f,it),ids=f.tgs;
  let L;
  if(p.ai&&!ids){
    const b=mnyBest(p,f,src,it);
    L=pool.sort((a,b)=>varyLoss(p,MNY[act],a)-varyLoss(p,MNY[act],b)).slice(0,b?.n||0);
  }else L=pool.filter(i=>ids?.includes(i.id));
  cxo(it).mn=L.length;
  if(!L.length)return;
  const who=vai(p)?p.name:'You',s=vai(p)?'s':'',names=group(L.map(i=>card(i).n));
  log(p.i,`${who} ${{s:'sacrifice',d:'discard',t:'tap',x:'exile',h:'return'}[act]}${s} ${names}${act==='h'?' to hand':''}.`,'q');
  if(act==='t'){for(const i of L)i.tap=1;tapMany(L);return}
  together(()=>{for(const i of L)act==='s'?sacr(i):move(i,{d:'gy',x:'ex',h:'hand'}[act],act==='x'?{force:1}:{})});
}

// ---------- Energy (requests 486 to 489) ----------
// Every payment goes through here: cards ask how much was paid this turn (condition enu!N).
function payEnergy(p,n){
  if(!(n>0))return;
  marks(p).energy-=n;
  p.enu={t:G.turns,n:(p.enu?.t===G.turns?p.enu.n:0)+n};
}
// pen: while the ability resolves, its player may pay any amount of energy; pen,AMOUNT: that amount or nothing (pen,AMOUNT,!: it has to be paid if it can be). Like the number of mny
// the amount paid is mn (for a fixed amount 1 if it was paid, so that a cost of 0 counts, too), and mn!1 asks whether something was paid.
function penBest(p,f,src,it,more=0){
  const X=cxo(it),had=X.mn,have=(marks(p).energy||0)+more,own=(X.on&&effectList||it?.fx)?.filter(g=>g!==f&&g.op!=='pen'&&g.op!=='spm'&&g.tr===f.tr);
  const rest=own?.length?own:src?card(src).fx.filter(g=>g.tr===f.tr&&g!==f&&g.op!=='pen'&&g.op!=='spm'):[];
  const fix=f.a[0]?num(f.a[0],p,it):null,sum=n=>{
    X.mn=n;
    return rest.reduce((s,g)=>s+(g.cnd&&!cond(g.cnd.replace(/^>/,''),p,src,it)?0:varyWorth(p,[g],it)),0);
  };
  try{
    if(f.a[0])return fix!=null&&fix<=have&&sum(1)-sum(0)>fix*.3?1:0;
    let best=0,top=sum(0);
    for(let n=1;n<=Math.min(have,30);n++){const v=sum(n)-n*.3;if(v>top+1e-9){top=v;best=n}}
    return best;
  }finally{if(had==null)delete X.mn;else X.mn=had}
}
function payAnyEnergy(f,p,src,it,sn){
  const X=cxo(it);
  if(/^T[mpt]$/.test(f.a[0]||'')&&!X.tg){ // "equal to that permanent's mana value": the target belongs to a later part
    const back=p.ai&&effectList?.find(g=>g.op==='J'&&g.tg==null); // a computer picks the card it returns only now: the best one it can pay for
    if(back)back.tg=reanT(p,{...back,a:[back.a[0],back.a[1],dynF(back.a[2],p,it)]},i=>card(i).cmc<=(marks(p).energy||0),it)?.id;
    const picked=p.ai?null:Object.values(p.tr.find(t=>t.chosen&&t.s===src?.id)?.chosen||{}).find(c=>c.tg!=null); // what a person chose while casting
    const id=p.ai?effectList?.find(g=>g.tg!=null)?.tg:picked?.tg,w=id!=null&&where(id);if(w)X.tg={...info(w.c),o:w.c.o};
  }
  const have=marks(p).energy||0,fix=f.a[0]?num(f.a[0],p,it):null,best=p.ai?penBest(p,f,src,it):0;
  let n=0;
  if(f.a[0]){
    if(fix!=null&&fix<=have&&(f.a[1]==='!'||rulePick(p,['pen',src?.id,it?.g,f.ax??0],`${sn}: pay ${fix} energy?`,['Pay '+fix,'Don’t pay'],p.ai&&best?0:1)===0)){n=fix;X.mn=1}
    else X.mn=0;
  }else X.mn=n=have?rulePick(p,['pen',src?.id,it?.g,f.ax??0],`${sn}: how much energy do you pay?`,Array.from({length:have+1},(_,k)=>String(k)),best):0;
  payEnergy(p,n);
  if(n)log(p.i,`${sn}: ${vai(p)?p.name+' pays':'You pay'} ${n} energy.`,'q');
}
// "Pay X {E}" in the cost of an ability (&E!X): what a computer player pays
function energyX(p,i,f,most){
  let best=null,top=.05;
  for(let n=1;n<=Math.min(most,30);n++){
    const fs=card(i).fx.filter(g=>g.tr===f.tr).map(g=>({...g,a:[...g.a]})),it={...i,x:n,self:i},v=varyWorth(p,aim0(p,fs,it),it)-n*.3;
    if(v>top){top=v;best=n}
  }
  return best;
}
