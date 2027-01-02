/* Tokens that are copies, beyond one copy of one target (that is cp, effects.js).
   tcp,SRC,FILTER,WHO,HOW,EXCEPT,END,KW,N
   SRC: F every permanent that fits; T every permanent of the target player that fits (To: an opponent); C one you choose, no
     target; J the object of the event, Z the earlier target, N what this effect put onto the battlefield, X what this is or was
     attached to, S this card; G each card this effect exiled (Gc: up to one of them that you choose), L one of the cards exiled with this permanent; K each permanent
     this effect destroyed; D a card just discarded, which is exiled for it; B everything
     that entered together with the object of the event (Bc: one of them, you choose); W one of the permanents the spell of the event targets.
     With a FILTER the object has to fit it. All are noted before the first token is made.
   WHO creates them: empty you, c the controller of each object, or a player letter (O each opponent, X …).
   HOW: t tapped, a tapped and attacking like the original, o one for each opponent, tapped and attacking that player,
     e the same for each opponent except the attacked one, b blocking the attacker it copies.
   EXCEPT, END, KW as for cp. N: that often (for C a new choice each time). */
function tokenOriginals(f,p,src,X,it,sn){
  const [from='',flt0='']=f.a,flt=dynF(flt0,p,it),me=byId(src.id);
  const one=(u,o)=>o?[{o,c:u?.c??o.c}]:[],seen=u=>one(u,copySource(u));
  const fits=L=>L.filter(x=>!flt||fit(x.o,flt,p));
  const chosen=(L,opt)=>chooseLinked(L.sort((x,y)=>copyValue(p,y)-copyValue(p,x)),1,p,src,it,`${sn}: copy what?`,opt).map(i=>({o:i,c:i.c??p.i}));
  const here=L=>L.map(i=>({o:i,c:i.c}));
  switch(from[0]){
    case'F':return here(all().filter(i=>fit(i,flt,p)));
    case'T':{const q=G.players[f.tf??-1];return q&&!q.dead?here(q.bf.filter(i=>fit(i,flt,p))):[]}
    case'J':return fits(seen(it?.subj));
    case'Z':return fits(seen(X.tg));
    case'N':return fits(here([byId(X.tok)].filter(Boolean)));
    case'S':return fits(one(null,me||src));
    case'X':return fits(here([byId(me?me.at:src.at)].filter(Boolean)));
    case'G':if(from==='Gc')break;return (X.xl||[]).map(e=>where(e.id)).filter(w=>w?.z==='ex').map(w=>({o:w.c,c:p.i})).filter(x=>!flt||fit(x.o,flt,p));
    case'K':return (X.kl||[]).map(e=>({o:copySource({...e,id:e.x0,lk:isTok(e)||e.k0?copyValues(e):undefined}),c:e.c,e})).filter(x=>x.o&&(!flt||fit({...x.e,id:-1},flt,p)));
    case'D':{
      const w=X.dc?.at(-1)&&where(X.dc.at(-1).id);
      if(w?.z!=='gy'||flt&&!fit(w.c,flt,p))return[];
      recordExile(X,w.c);move(w.c,'ex');
      const now=where(w.c.id);
      return now?.z==='ex'?[{o:now.c,c:p.i}]:[];
    }
  }
  if(from==='Gc')return chosen(tokenOriginals({...f,a:['G',flt0]},p,src,X,it,sn).map(x=>x.o),true);
  const same=u=>all().filter(i=>u?.enb!=null&&i.enb===u.enb&&fit(i,flt,p));
  if(from==='B')return here(same(it?.subj));
  const pool=from[0]==='B'?same(it?.subj):from[0]==='L'?exiledWith(src,flt,p):from[0]==='W'?[...new Set(it?.tgs||[])].map(byId).filter(i=>i&&fit(i,flt,p)&&i.id!==src.id):all().filter(i=>fit(i,flt,p));
  return chosen(pool);
}
// what cp copies
function copyOriginal(f,p,src,t,it){
  const [w='',flt0,,,pt]=f.a,x=w==='J'&&it.subj?.id!=null?where(it.subj.id):null;
  switch(w){
    case'=':return f.of;
    case'J':return it.subj?.lk&&!byId(it.subj.id)?it.subj.lk:x&&(x.z==='bf'||x.z==='gy'||x.z==='ex')?x.c:null;
    case'S':return byId(src.id)||src;
    case'X':{const me=byId(src.id);return me?.at!=null?byId(me.at):null}
  }
  return t||(/^[AT]$/.test(w)&&f.tg!=null?null:copyPick(p,w,dynF(flt0,p,it.id!=null?it:{...it,id:src.id}),src,pt,f.a[7]));
}
// what a token copy of i is worth to a computer player: a second legendary permanent of its own only replaces the first
const copyValue=(p,i)=>card(i).leg&&i.c===p.i?.1:val(i.c==null?{...i,c:p.i}:i)+(i.p1>0?-i.p1:0); // an exiled card has no controller
function copyTokens(f,p,src,X,it,sn){
  const [from='',flt='',who='',how='',ex='',end='',kw='',count='']=f.a,times=count?num(count,p,it)||0:1;
  const own={},again=from[0]==='C',L=again?null:tokenOriginals(f,p,src,X,it,sn).map(x=>({c:x.c,o:{...x.o}}));
  for(let k=0;k<Math.min(times,200);k++){
    for(const {o,c} of again?tokenOriginals(f,p,src,X,{...it,g:`${it?.g}-${k}`},sn):L){
      const makers=!who?[p]:who==='c'?[G.players[c]].filter(q=>q&&!q.dead):whoP(who,p,f,it);
      for(const q of makers){
        const attacked=it?.def??G.cb?.atks.find(a=>a.id===src.id)?.def;
        const sides=how[0]==='o'||how[0]==='e'?foes(q).filter(r=>how[0]==='o'||r.i!==attacked).map(r=>'a'+r.i):[how];
        for(const side of sides)apply0({...f,op:'cp',a:['=','',end,kw,'','',side,ex],of:o,tg:undefined,tgs:undefined},q,src,undefined,own[q.i]??=swapOnce({...it,swd:0,swap:undefined},q,sn));
      }
    }
  }
}
/* xtk,WHICH,FILTER,ACT: exile (ACT s: sacrifice) tokens. WHICH: m those created with this permanent, n the ones you control
   except what this effect has just created, mn both, j those named like the object of the event. */
const madeWith=s=>s.id+'-'+(s.objectId??0);
function removeTokens(f,p,src,X,it,sn){
  const [which='',flt='',act='x']=f.a,fresh=X.toks||[],name=it?.subj?.n;
  const L=all().filter(i=>isTok(i)&&(!which.includes('m')||i.mw===madeWith(src))&&(!which.includes('n')||!fresh.includes(i.id))&&(which.includes('m')||which.includes('j')||i.c===p.i)&&
    (!which.includes('j')||card(i).n===name)&&(!flt||fit(i,flt,p)));
  if(L.length)log(p.i,`${sn}: ${group(L.map(i=>card(i).n))} ${L.length>1?'are':'is'} ${act==='s'?'sacrificed':'exiled'}.`,'q');
  for(const i of L)if(act==='s'){if(i.c===p.i)sacr(i)}else move(i,'ex',{force:1});
}
/* N:tcr,WHAT[,my]: "the first time you would create one or more tokens each turn, you may instead create that many tokens that
   are copies of …" WHAT: X the attached permanent, C a creature other than this one. my: only during your turns.
   Called before tokens are made; the object to copy, or nothing. */
function tokensInstead(p,worth,sn){
  const first=p.tkt!==G.turns;
  p.tkt=G.turns;
  if(!first)return null;
  for(const s of p.bf)if(card(s).tcr)for(const r of card(s).fx){
    if(r.tr!=='N'||r.op!=='tcr'||r.a[1]&&G.active!==p.i)continue;
    const L=(r.a[0]==='X'?[byId(s.at)]:all().filter(i=>i.id!==s.id&&card(i).cr)).filter(Boolean).sort((x,y)=>copyValue(p,y)-copyValue(p,x));
    if(!L.length||p.ai&&copyValue(p,L[0])<=worth)continue;
    const [o]=chooseLinked(L,1,p,s,{g:'t'+G.turns},`${card(s).n}: create copies instead? (${sn})`,true);
    if(o)return{...o};
  }
  return null;
}
// cp asks once for all tokens of one effect: it.swd says that it did, it.swap is what is copied instead
const swapOnce=(it,p,sn)=>{if(it?.swd)return it;const swap=tokensInstead(p,3,sn);return{...it,swd:1,...(swap&&{swap})}};
// what a tcp is worth to a computer player; for a target player Q only counts that player's permanents
function copiesWorth(p,f,it,Q){
  const [from='',flt0='',who='',how='',,end='']=f.a,flt=dynF(flt0,p,it||{}),times=f.a[7]?numAI(f.a[7],p,it||{})||0:1;
  const gain=(i,c)=>(who==='c'?c===p.i?1:-1:who==='O'||who==='X'&&it?.xc!==p.i?-1:1)*Math.max(0,copyValue(p,i))*(end&&end[0]!=='y'?.6:1);
  if('FT'.includes(from[0]))return times*all().filter(i=>fit(i,flt,p)&&(!Q||Q.includes(G.players[i.c]))).reduce((s,i)=>s+gain(i,i.c),0);
  if(from[0]==='C')return times*Math.max(0,...all().filter(i=>fit(i,flt,p)).map(i=>gain(i,i.c)));
  return times*3*(how[0]==='o'||how[0]==='e'?Math.max(1,foes(p).length-(how[0]==='e'?1:0)):1)*(who==='O'?-1:1);
}
// what a computer player copies when no target was announced: the best one; a legendary one of its own only if the token has another name or isn't legendary
const copyPick=(p,w,flt,src,pt,ex)=>(w==='A'?all():p.bf).filter(i=>fit(i,flt,p)&&i.id!==src.id&&!card(i).land&&!card(i).aura&&!(card(i).leg&&!pt&&!/(^|\+)(nl|name:)/.test(ex||'')&&i.c===p.i))
  .sort((x,y)=>val(y)+fl(y,'e').length*1.5-val(x)-fl(x,'e').length*1.5)[0];
