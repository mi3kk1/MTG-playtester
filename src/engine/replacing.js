// Replacement effects that change what happens, not only how much of it (requests 431 to 435): other or additional tokens,
// redirected damage, something else instead of drawing, and rules about life, energy, mill and unspent mana.

/* ---- tokens (431) ----
   N:tkx,HOW,FILTER,TOKEN,N[,WHO]: if tokens that fit FILTER would be created under your control (WHO O: an opponent's),
   HOW +  those tokens plus N TOKENs        *  those tokens plus that many TOKENs
       =  that many TOKENs instead           ?  the same, if the player wants; a second kind to choose from as sixth argument
   N:tdb[,WHO[,FILTER[,FACTOR]]]: FACTOR (2) times that many tokens that fit. */
const tkxToken=t=>/^\d+$/.test(t)?+t:tokIx(t);
function tokenRules(p,how){
  const L=[];
  for(const s of all())if(card(s).aT)card(s).fx.forEach((f,k)=>{
    if(f.op==='tkx'&&f.tr==='N'&&how.includes(f.a[0])&&(f.a[4]==='O')!==(s.c===p.i)&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))L.push({s,f,key:s.id+':'+k});
  });
  return L;
}
// a token that is about to be created, for filters; a copy brings its own card values
const tokenProbe=(p,t)=>({id:-1,o:p.i,c:p.i,...(typeof t==='number'?{t}:{k:t.k,...(t.t!=null&&{t:t.t}),...(t.cu!=null&&{cu:t.cu}),tk:1})});
function tokenFactor(p,t){
  let n=p.tdt&&p.tdt.t===G.turns?p.tdt.n:1,probe=null;
  for(const s of all())if(card(s).aT)for(const f of card(s).fx){
    if(f.op!=='tdb'||f.tr!=='N'||f.a[0]!=='A'&&s.c!==p.i||f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;
    if(f.a[1]&&!fit(probe??=tokenProbe(p,t),f.a[1],G.players[s.c]))continue;
    n*=+(f.a[2]||2);
  }
  return n;
}
/* The rules are applied in the order that gives the most: first what replaces the tokens, then fixed extras, then "that many"
   extras; doubling comes last, in token. Every rule changes the same event once (CR 614.5). used: rules that already did. */
function tokenPlan(p,t,n,used,worth){
  const first={t,n,own:1},groups=[first],hit=(x,f,s)=>!f.a[1]||fit(tokenProbe(p,x.t),f.a[1],G.players[s.c]);
  const swapped=x=>{for(;;){
    const r=tokenRules(p,'=?').find(({s,f,key})=>!used.includes(key)&&hit(x,f,s));
    if(!r)return;
    const {s,f}=r,K=[f.a[2],f.a[5]].filter(Boolean).map(tkxToken),w=k=>TOK[k].cr?(+TOK[k].p||0)+(+TOK[k].q||0)+1:1;
    used.push(r.key);
    if(f.a[0]==='?'){
      const L=[...K.map(k=>TOK[k].n),'No'],best=K.reduce((a,k,j)=>w(k)>w(K[a])?j:a,0);
      const o=rulePick(p,['tokensAs',s.id,G.an,x.n],`${card(s).n}: create ${x.n>1?x.n+' other tokens':'another token'} instead?`,L,w(K[best])>worth?best:K.length);
      if(o===K.length)continue;
      x.t=K[o];
    }else x.t=K[0];
    x.own=0;
  }};
  swapped(first);
  for(const how of '+*')for(let again=true;again;){
    again=false;
    for(const {s,f,key} of tokenRules(p,how)){
      if(used.includes(key))continue;
      const k=groups.filter(x=>hit(x,f,s)).reduce((a,x)=>a+x.n*(how==='*'&&!f.a[1]?setSize(p,x.t):1),0);
      if(!k)continue;
      used.push(key);
      groups.push({t:tkxToken(f.a[2]),n:(how==='*'?k:1)*(+f.a[3]||1)});
      again=true;
    }
  }
  return groups;
}
// how many tokens one token becomes with Academy Manufactor (token in tokens.js makes the set); "that many" extras count them all
function setSize(p,t){
  if(!TOK[t]||TOK[t].cr||!trinkets.includes(TOK[t].n))return 1;
  const k=p.bf.filter(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='manuf')).length;
  return k?3**Math.min(k,5):1;
}
// what a copy effect would create: another token instead (the number of each), or null
function copySwap(p,o,it){
  if(!tokenRules(p,'=?').length)return null;
  const used=cxo(it).tku??=[],before=tokenProbe(p,o),c=card(before);
  const g=tokenPlan(p,o,1,used.slice(),c.cr?(+c.p||0)+(+c.q||0)+1:1)[0];
  return g.own?null:g.t;
}
// the extra tokens that come with a copy
function copyExtras(p,n,it,tap){
  if(!tokenRules(p,'+*').length)return;
  const used=cxo(it).tku??=[],mine=used.slice(),groups=tokenPlan(p,n,1,mine,99).slice(1);
  // "plus an additional" counts once for the whole effect, "plus that many" for every copy
  for(const {key} of tokenRules(p,'+'))if(mine.includes(key)&&!used.includes(key))used.push(key);
  for(const g of groups)token(p,g.t,g.n,tap,undefined,'k');
}
// tdt,N: until end of turn, N times that many tokens are created under your control
function tokensThisTurn(f,p,sn){
  p.tdt={t:G.turns,n:(p.tdt?.t===G.turns?p.tdt.n:1)*(+f.a[0]||2)};
  log(p.i,`${sn}: ${vai(p)?p.name+' creates':'you create'} ${p.tdt.n===2?'twice':p.tdt.n+' times'} as many tokens this turn.`,p.i!==HU?'bad':'');
}

/* ---- damage dealt to something else instead (432) ----
   N:rdr,TO,FROM,KIND,DEST: damage that would be dealt to TO by FROM is dealt to DEST instead.
   rdt,TO,FROM,KIND,AMOUNT,DEST: the same for the rest of the turn. TO, FROM, KIND and AMOUNT are written as for psh; FROM can
   also be ub, an unblocked creature. 1 stands for the target of an earlier pvn,TYPES,0, Z for the latest one.
   pvn,…,TO>DEST aims and makes such a rule (Z is its target).
   DEST: S this card, H what it is attached to, C the source's controller, M the source itself, V or W the controller or owner of what
   would be dealt damage, Y you, Z, 1, ?FILTER a permanent of yours that you choose on resolution. TO O: your opponents. */
let RDU=[],RDHIT=null; // for the next damage: rules that already changed this damage; the running list of combat damage
function redirectPart(x,p,me,X){
  const perm=i=>({w:'id',id:i?.id,obj:i?.objectId??0});
  if(x==='S')return perm(me);
  if(x==='H')return perm(byId(me?.at));
  if(x==='Y')return {w:'pl',seat:p.i};
  if(/^[CMVW]$/.test(x))return {w:x};
  if(x==='1'){const a=X.rd1;return !a?null:a.seat!=null?{w:'pl',seat:a.seat}:byId(a.id)&&perm(byId(a.id))}
  if(x==='Z')return X.tgl==='p'||X.tg==null&&X.tp!=null?{w:'pl',seat:X.tp}:X.tg&&byId(X.tg.id)?perm(byId(X.tg.id)):null;
  if(x[0]==='O'&&x.length===1)return {w:'O'};
  // several parts: this card is written as its id
  return {w:x.split('&').map(y=>y==='S'?'is_'+(me?.id??-1):y==='H'?'is_'+(me?.at??-1):y).join('&')};
}
function redirectRules(P,s,q,t,cb,used){
  const L=[],ok=r=>(r.kind!=='c'||cb)&&(r.kind!=='n'||!cb)&&shieldPart(r.to.w,{...r.to,c:r.c},q,t,null)
    &&(r.from.w===''||!!s&&(r.from.w==='ub'?!!cb&&!!G.cb?.atks.some(a=>a.id===s.id&&!isBlocked(G.cb,a)):shieldPart(r.from.w,{...r.from,c:r.c},null,null,s)));
  for(const z of all())if(card(z).rdr)for(const [j,f] of card(z).fx.entries())if(f.op==='rdr'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z))){
    const p=G.players[z.c],it={id:z.id},part=(x='')=>redirectPart(dynF(x,p,it),p,z,{});
    const r={key:'s'+z.id+':'+j,c:z.c,n:null,sn:card(z).n,to:part(f.a[0]),from:part(f.a[1]),kind:f.a[2]||'',dest:redirectPart(f.a[3],p,z,{})};
    if(!used.includes(r.key)&&ok(r))L.push(r);
  }
  for(const r of G.rdr||[])if(r.t===G.turns&&!used.includes(r.key)&&r.n!==0&&(r.n!=='1x'||r.used==null||r.used===damageEvent(cb))&&ok(r))L.push(r);
  return L.filter(r=>{const d=redirectTo(r,P,s,t);return d&&d!==(t||q)});
}
// the permanent or player that takes the damage, null if it can't (CR 614.9)
function redirectTo(r,P,s,t){
  const d=r.dest;
  if(!d)return null;
  const q=d.w==='pl'?G.players[d.seat]:d.w==='C'?P:d.w==='V'||d.w==='W'?t&&G.players[d.w==='V'?t.c:t.o]:null;
  if(q)return q.dead?null:q;
  const i=byId(d.w==='M'?s?.id:d.id);
  if(!i||d.w!=='M'&&(i.objectId??0)!==d.obj)return null;
  const c=card(i);
  return c.cr||c.loy!=null||c.bat?i:null;
}
// returns how much of the damage stays where it was
function redirect(P,s,q,t,n,cb,preview){
  const used=RDU;RDU=[];
  if(!G.rdr?.length&&!all().some(z=>card(z).rdr))return n;
  const from=s&&s.c==null?{...s,c:P?.i}:s;
  while(n>0){
    const L=redirectRules(P,from,q,t,cb,used);
    if(!L.length)break;
    const same=L.every(r=>r.sn===L[0].sn&&redirectTo(r,P,s,t)===redirectTo(L[0],P,s,t));
    const r=preview||same?L[0]:L[rulePick(t?G.players[t.c]:q,['redirect',s?.id,t?.id??q.i,L.map(r=>r.key)],`${n} damage: apply first`,L.map(r=>r.sn+' → '+destName(redirectTo(r,P,s,t))),0)];
    const k=r.n==null||r.n==='1x'?n:Math.min(n,r.n),to=redirectTo(r,P,s,t);
    n-=k;
    if(preview){used.push(r.key);continue}
    if(r.n==='1x'){if(cb&&G.cb)G.cb.sh??=G.nid++;r.used=damageEvent(cb)}else if(r.n!=null)r.n-=k;
    log(r.c,`${r.sn}: ${k} damage goes to ${destName(to)} instead.`,'q');
    const U=[...used,r.key];
    used.push(r.key);
    if(cb&&RDHIT)RDHIT.push([s,to,k,undefined,!to.lib&&!card(to).cr?1:0,U]);
    else{
      RDU=U;
      if(to.lib)dmgP(to,k,P,s,r.sn);
      else{const old=SRC;SRC=s;try{strike(to,'#0',P,null,r.sn,k)}finally{SRC=old}}
      RDU=[];
    }
  }
  return n;
}
const destName=d=>d.lib?nm(d):card(d).n;
function redirectEffect(f,p,src,X,N,sn){
  const [to='',fr='',kind='',amt='',dest='S']=f.a,me=src&&(byId(src.id)||src);let from;
  let D;
  if(dest[0]==='?'){
    const L=p.bf.filter(i=>fit(i,dest.slice(1),p)).sort((x,y)=>(has(y,'I')-has(x,'I'))||tou(y)-tou(x));
    if(!L.length)return;
    const i=L[L.length>1?rulePick(p,['redirectTo',src?.id,f.ax??0],sn+': which one takes the damage?',L.map(i=>card(i).n),0,null,L.map(cardChoice)):0];
    D={w:'id',id:i.id,obj:i.objectId??0};
  }else D=redirectPart(dest,p,me,X);
  const T=redirectPart(to,p,me,X);
  if(!T||!D||D.w==='id'&&!byId(D.id))return;
  if(fr[0]==='?'){
    const L=damageSources(p,fr.slice(1));if(!L.length)return;
    let best=0;
    if(p.ai){const S=L.map(i=>shieldGain(p,{to:T,from:{w:'id',id:i.id},kind,n:null}));best=S.indexOf(Math.max(...S))}
    const k=rulePick(p,['source',src?.id,f.ax??0],sn+': choose a source',L.map(i=>card(i).n+(i.c!==p.i?' ('+G.players[i.c].name+')':'')),best,null,L.map(cardChoice));
    from={w:'id',id:L[k].id};
  }else from=redirectPart(fr,p,me,X);
  if(!from)return;
  const n=amt===''||amt==='*'?null:amt==='1x'?'1x':N(amt);
  if(n!==null&&n!=='1x'&&!(n>0))return;
  G.rdr=(G.rdr||[]).filter(r=>r.t===G.turns);
  G.rdr.push({t:G.turns,key:'t'+G.nid++,c:p.i,sn,to:T,from,kind,n,dest:D});
  const d=D.w==='id'?card(byId(D.id)).n:D.w==='pl'?nm(G.players[D.seat]):({C:'its source’s controller',V:'its controller',W:'its owner'})[D.w]||'its source';
  log(p.i,`${sn}: ${n===null?'damage':n==='1x'?'the next damage':'the next '+n+' damage'} is dealt to ${d} instead this turn.`,'q');
}

/* ---- damage that does something else instead: sd,i,WHO,TO,KIND,SOURCE,TARGET,oth,THEN ---- steps joined by +:
   mill that player mills that many, exl exiles that many cards from the top of the library, p1 that many +1/+1 counters on ~,
   qc that many of its own counters on ~, m1 that many −1/−1 counters on the creature */
function damageBecomes(z,then,n,s,t,q,P){
  const sn=card(z).n;
  log(z.c,`${sn} replaces ${n} damage.`,'q');
  for(const x of then.split('+')){
    if(x==='mill'||x==='exl')millCards(q,n,x==='exl'?'ex':'gy',sn);
    else if(x==='p1'||x==='qc')put(byId(z.id),x,n);
    else if(x==='m1'&&t&&byId(t.id))put(t,'m1',n,'',P?.i);
  }
}
// The rules "this turn, if a source … would deal damage" (sdm,OP,WHO,TO,KIND,SOURCE,TARGET,oth), written like sd
function damageThisTurn(f,p,src,it,X,N,sn){
  const a=[...f.a];
  if(/^\+/.test(a[0])&&!/^\+\d+$/.test(a[0]))a[0]='+'+(N(a[0].slice(1))||0);
  if(a[4]==='Z'){if(!X.tg)return;a[4]='is_'+X.tg.id}
  const until=a[7]==='n';a.length=Math.min(a.length,7); // n: until your next turn
  G.sdm=(G.sdm||[]).filter(r=>r.t===G.turns||r.u>=G.turns);
  G.sdm.push({t:G.turns,...(until&&{u:playWindow(p,'u').t}),...(a[2]==='E'&&{seat:it?.xc??X.tp}),c:p.i,id:src?.id??-1,k:src?.k,...(src?.t!=null&&{tk:src.t}),n:sn,a});
  log(p.i,`${sn}: damage is changed for the rest of the turn.`,'q');
}

/* ---- mill ---- N:mlx,WHO,OP: that player mills OP (x2, +4) cards when they would mill. WHO: O your opponents, Y you, A everyone */
function millAmount(q,n){
  if(!(n>0))return n;
  const mods=[];
  for(const p of alive())for(const {s,f} of stat(p,'mlx'))if(f.a[0]==='A'||(f.a[0]==='Y')===(p===q))mods.push(modifier(s,f.a[1]));
  if(!mods.length)return n;
  mods.sort((a,b)=>Number(a.op[0]==='x')-Number(b.op[0]==='x'));
  return replaceAmount(q,'Mill',n,mods);
}
function millCards(q,n,z,sn){
  const L=[];
  if(z==='gy')n=millAmount(q,n);
  for(;n-->0&&q.lib.length;){L.push(card(q.lib[0]).n);move(q.lib[0],z,{force:1})}
  if(L.length)log(q.i,`${sn}: ${vai(q)?q.name+(z==='ex'?' exiles ':' mills '):z==='ex'?'you exile ':'you mill '}${L.length>4?L.length+' cards':group(L)}.`,'q');
}

/* ---- life ---- N:lgl,WHO: life that player would gain is lost instead (O an opponent, A anyone, C only if their own spell or
   ability causes it). N:llx,OP,WHO: life loss is multiplied. */
function gainReplaced(p,n){
  for(const q of alive())for(const {s,f} of stat(q,'lgl'))if(f.a[0]==='C'?CAUSE===p.i:f.a[0]==='A'||q!==p){
    log(p.i,`${card(s).n}: ${vai(p)?p.name+' loses':'you lose'} ${n} life instead of gaining it.`,'q');
    hurt(p,n,card(s).n,0,false,q.i);
    return true;
  }
  return false;
}
function lossAmount(p,n){
  const mods=[];
  for(const q of alive())for(const {s,f} of stat(q,'llx'))if(f.a[1]==='A'||(f.a[1]==='Y')===(q===p))mods.push(modifier(s,f.a[0]));
  return mods.length?replaceAmount(p,'Life loss',n,mods):n;
}

/* ---- draws (433) ---- what dwr and ndr can put in place of a draw, for the drawing player (WHAT starting with ~) or the controller.
   A target aimed at before (pvn,TYPES,0) is used by the effect. ndr,WHO,ONCE,WHAT: until end of turn that player's next draw (ONCE 1) or every draw is replaced; #x in WHAT is the X of now. */
function drawsThisTurn(f,p,src,it,X,sn){
  const [who='Y',once='1',what='']=f.a;
  for(const q of who==='T'?[G.players[f.tf]].filter(Boolean):whoP(who,p,f,it)){
    q.ndr=(q.ndr||[]).filter(r=>r.t===G.turns);
    q.ndr.push({t:G.turns,id:'n'+G.nid++,c:p.i,src:{...src},once:once==='1'?1:0,what:what.replace(/#x/g,String(it?.x??0)),...(X.rd1&&{aim:X.rd1.seat!=null?{tf:X.rd1.seat}:{tg:X.rd1.id}})});
    log(p.i,`${sn}: ${once==='1'?'the next card':'every card'} ${vai(q)||G.net?q.name+' would draw':'you would draw'} this turn is replaced.`,'q');
  }
}
// abu[,r]: choose land or nonland, reveal cards until one turns up; it goes to your hand, the others to the bottom
function revealKind(f,p,src,it,sn){
  const need=lands(p)+p.hand.filter(i=>card(i).land).length<5?0:1;
  const land=rulePick(p,['landKind',src?.id,it?.g,p.dw||0],`${sn}: reveal cards until you find …`,['a land card','a nonland card'],need)===0;
  const at=p.lib.findIndex(i=>!!card(i).land===land),L=p.lib.slice(0,at<0?p.lib.length:at+1);
  if(!L.length)return;
  const got=at<0?null:L.at(-1),rest=L.filter(i=>i!==got);
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'you reveal'} ${L.length>4?L.length+' cards':group(L.map(i=>card(i).n))}${got?'; '+card(got).n+' goes to hand':''}.`,'q');
  if(got)move(got,'hand');
  p.lib=p.lib.filter(i=>!rest.includes(i));
  p.lib.push(...shuffle(rest));
}
// gyi,FILTER,ZONE[,L]: return a card of your choice that fits from your graveyard to ZONE (hand or bf); L: if you can't, you lose the game
function returnInstead(f,p,src,it,sn){
  const [flt='',z='hand',or='']=f.a,L=p.gy.filter(i=>!flt||fit(i,flt,p)).sort((x,y)=>val(y)-val(x));
  if(!L.length){if(or==='L'&&!cantLose(p))lose(p,sn);return}
  const i=L[L.length>1?rulePick(p,['returnInstead',src?.id,it?.g,p.dw||0],`${sn}: which card returns?`,L.map(i=>card(i).n),0,null,L.map(cardChoice)):0];
  const r=move(i,z,z==='bf'?{c:p.i}:{});
  log(p.i,`${sn}: ${card(i).n} returns ${z==='bf'?'to the battlefield':'to hand'}.`,'q');
  if(z==='bf'&&r)etb(r);
}
// sgs,N,FILTER: reveal the top N cards, all that fit go to your hand, the rest to the bottom of the library
function revealFitting(f,p,sn){
  const L=p.lib.slice(0,+f.a[0]),got=L.filter(i=>fit(i,f.a[1],p));
  if(!L.length)return;
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'you reveal'} ${group(L.map(i=>card(i).n))}.`,'q');
  for(const i of got)move(i,'hand');
  const rest=L.filter(i=>!got.includes(i));
  p.lib=p.lib.filter(i=>!rest.includes(i));
  p.lib.push(...shuffle(rest));
}
// lko,N: look at the top N cards, one stays on top, the others go to the bottom in a random order; then draw a card
function keepOneOnTop(f,p,src,it,N,sn){
  const L=p.lib.slice(0,N(f.a[0]));
  if(L.length>1){
    const best=L.reduce((a,i,k)=>hv(p,i)>hv(p,L[a])?k:a,0),k=rulePick(p,['keepTop',src?.id,it?.g],`${sn}: which card stays on top?`,L.map(i=>card(i).n),best,null,L.map(cardChoice)),rest=L.filter((_,j)=>j!==k);
    p.lib=p.lib.filter(i=>!rest.includes(i));
    p.lib.push(...shuffle(rest));
  }
  draw(p,1);
}

/* ---- computer players ---- */
// the damage that is about to be dealt in combat or by spells on the stack: {P, s source, q, t, n, cb}
function comingDamage(){
  const L=[];
  for(const a of G.cb?.atks||[]){
    const i=byId(a.id);
    if(!i)continue;
    const P=G.players[i.c],B=(G.cb.bl[a.id]||[]).map(byId).filter(Boolean);
    if(!isBlocked(G.cb,a)){if(a.pw==null)L.push({P,s:i,q:G.players[a.def],t:null,n:pow(i),cb:1})}
    else if(B.length)L.push({P,s:i,q:G.players[B[0].c],t:B[0],n:pow(i),cb:1});
    for(const b of B)L.push({P:G.players[b.c],s:b,q:P,t:i,n:pow(b),cb:1});
  }
  for(const x of G.stack)for(const f of x.fx||[]){
    const n=f.op==='K'&&f.a[1]?.[0]==='#'?num(f.a[1].slice(1),G.players[x.p],x):f.op==='L'&&f.a[2]==='d'?num(f.a[0],G.players[x.p],x):0;
    if(!(n>0))continue;
    const t=f.tg!=null&&byId(f.tg),q=f.tf!=null?G.players[f.tf]:t?G.players[t.c]:null;
    if(q)L.push({P:G.players[x.p],s:x.c,q,t:t||null,n,cb:0});
  }
  return L.filter(h=>h.n>0);
}
// what it is worth to p that k damage is dealt to a permanent or player
function hitWorth(p,d,k){
  if(d.lib)return(d===p?-1:1)*(k>=d.life?25:k*.4);
  const side=d.c===p.i?-1:1;
  return side*(!card(d).cr||has(d,'I')||k<tou(d)-(d.dmg||0)?.05*k:val(d));
}
// the worth of a rule {to,from,kind,n,dest} now
function redirectWorth(p,r,coming){
  let left=r.n==null||r.n==='1x'?Infinity:r.n,v=0,sum=0;
  for(const h of coming){
    if(left<=0||r.kind==='c'&&!h.cb||r.kind==='n'&&h.cb||r.n==='1x'&&sum)continue;
    if(!shieldPart(r.to.w,{...r.to,c:p.i},h.q,h.t,null))continue;
    if(r.from.w==='ub'?h.t||!h.cb:r.from.w!==''&&!shieldPart(r.from.w,{...r.from,c:p.i},null,null,h.s))continue;
    const to=redirectTo(r,h.P,h.s,h.t),k=Math.min(left,h.n);
    if(!to||to===(h.t||h.q))continue;
    left-=k;sum+=k;
    v+=hitWorth(p,to,k)-hitWorth(p,h.t||h.q,h.n)+(h.n>k?hitWorth(p,h.t||h.q,h.n-k):0);
  }
  return sum?v:-1;
}
// the best targets for an effect that redirects damage, [worth, first target, target]; first: the earlier part that only aims
function redirectPlan(p,f,it,first){
  const coming=comingDamage(),none=[-1];
  if(!coming.length)return none;
  const own=f.op==='rdt',[to,dest]=own?[f.a[0],f.a[4]||'S']:f.a[7].split('>'),fr=own?f.a[1]:f.a[5]||'',kind=own?f.a[2]||'':f.a[6]||'';
  const amt=own?f.a[3]||'':f.a[1],me=byId(it?.id)||it?.c;
  const hits=x=>coming.some(h=>h.t===x||h.q===x&&!h.t||h.s?.id===x.id);
  const fits=(g,hot)=>{
    const L=all().filter(i=>matches(i,g.a[0])&&(!g.a[2]||fit(i,(g.a[2]||'').replace(/(^|\.)ntg/,''),p))&&!prot(i,it)&&!(i.c!==p.i&&has(i,'X'))&&(!hot||hits(i)));
    const P=/[fp]/.test(g.a[0])?alive().filter(q=>mayAim(p,q,it)&&(!hot||hits(q))):[];
    return [...P,...L.sort((x,y)=>val(y)-val(x)).slice(0,16)];
  };
  const A=own?[null]:/1/.test(to)?fits(first||{a:['c','0','mine']},1):[null],B=own?[null]:fits(f,/Z/.test(to+fr));
  const sources=fr[0]==='?'?coming.map(h=>h.s):[null],part=(x,X)=>redirectPart(dynF(x,p,it),p,me,X);
  let best=none;
  for(const a of A)for(const b of B){
    if(a&&a===b)continue;
    const X={...(a&&{rd1:a.lib?{seat:a.i}:{id:a.id}}),...(b&&(b.lib?{tgl:'p',tp:b.i}:{tg:b}))},n=amt===''||amt==='*'?null:amt==='1x'?'1x':numAI(amt,p,it)||1;
    for(const s of sources){
      const T=part(to,X),F=s?{w:'id',id:s.id}:part(fr,X);
      const D=dest[0]==='?'?p.bf.filter(i=>fit(i,dest.slice(1),p)).map(i=>({w:'id',id:i.id,obj:i.objectId??0})):[part(dest,X)];
      if(T&&F)for(const d of D)if(d){const v=redirectWorth(p,{to:T,from:F,kind,n,dest:d},coming);if(v>best[0])best=[v,a,b]}
    }
  }
  return best;
}
function redirectAim(p,fs,it){
  const f=fs.find(f=>f.op==='pvn'&&f.a[7]),first=fs.find(f=>f.op==='pvn'&&f.a[1]==='0');
  if(!f)return;
  const [v,a,b]=redirectPlan(p,f,it,first),set=(g,x)=>{if(g&&x)if(x.lib)g.tf=x.i;else g.tg=x.id};
  if(v>0){set(first,a);set(f,b)}
}
// fxScore for the effects above
function replacingWorth(p,f,it){
  const a=f.a;
  if(f.op==='pvn'&&a[1]==='0')return 0;
  if(f.op==='pvn'||f.op==='rdt')return redirectPlan(p,f,it)[0];
  if(f.op==='tdt')return .3;
  if(f.op==='sdm'){
    if(a[0][0]==='='||a[1]!=='Y')return .2;
    const now=G.active===p.i&&G.step!=='postcombatMain'?p.bf.filter(i=>G.cb?G.cb.atks.some(x=>x.id===i.id):canAtk(i)).reduce((s,i)=>s+pow(i),0):0;
    return now?.3+now*.25:-1;
  }
  // the player's own next draw: nothing to gain without a plan; a draw of someone else is taken in their upkeep
  if(f.op==='ndr')return a[0]==='T'?G.active!==p.i&&G.step==='upkeep'?2.5:-1:a[0]==='Y'?-1:.5;
  return 0;
}
