// Counters that move, are taken away or are given again (requests 442 to 447)
// Every kind of counter on a permanent or in its last known state: [name, how many, the key it is stored under]. The card's own
// kind goes by its printed name, so that it is the same kind on another card.
function counterKinds(i){
  if(!i)return [];
  const L=[],own=card(i).qn||'charge',add=(name,n,key=name)=>{if(n>0)L.push([name,n,key])};
  add('p1',i.p1);add('m1',-(i.p1||0));add('loy',i.loy);add('lore',i.lo,'lo');add(own,i.qc,'qc');
  // the age counters of a cumulative upkeep are kept apart
  add('age',i.age,'age');
  add('slumber',i.sl);
  for(const k in i.ct||{})if(k!==own||!i.qc)add(k,i.ct[k]);
  return L;
}
const kindFits=(kind,[name,,key])=>!kind||kind===name||kind===key;
const counterMayLand=(i,name)=>!(name==='m1'&&noMinus(i));
function dropCounters(i,key,n){if(key==='age')i.age=Math.max(0,(i.age||0)-n);else take(i,key,n)}
// what one counter of a kind is worth to the controller of i
function kindWorth(i,name){
  const c=card(i);
  if(name==='p1')return c.cr?1:.05;
  if(name==='m1')return c.cr?-1:0;
  if(name==='stun')return -1.2;
  if(name==='finality')return -.3;
  if(name==='loy')return c.loy!=null?1:0;
  if(name==='shield')return 1.5;
  if(name.length===1)return c.cr?has(i,name)?.05:1:0;
  return c.qn===name?.6:.1;
}
const sideOf=(p,i)=>i.c===p.i?1:-1;
// what it is worth to p that a counter goes from x to y
const moveWorth=(p,x,y,name)=>sideOf(p,y)*kindWorth(y,name)-sideOf(p,x)*kindWorth(x,name)+(x.c===p.i&&y.c===p.i?(val(y)-val(x))*.01*kindWorth(y,name):0);
const numberWords=n=>Array.from({length:n+1},(_,j)=>String(j));

/* Moves counters from x to y and returns how many. HOW: a all, u any number, o one or more, e one of each kind that y doesn't
   have, else a number. The player who moves them chooses the kinds and the numbers. */
function moveCounters(p,x,y,kind,how,key,sn){
  if(!x||!y||x===y)return 0;
  let L=counterKinds(x).filter(k=>kindFits(kind,k)&&counterMayLand(y,k[0]));
  if(how==='e')L=L.filter(([name])=>!counterKinds(y).some(k=>k[0]===name)).map(([name,,k])=>[name,1,k]);
  const moves=[],of=(name,n)=>`${n}× ${ctN(name)}`;
  if(how==='a'||how==='e')moves.push(...L);
  else if(how==='u'||how==='o')for(const [name,n,k] of L){
    const last=how==='o'&&!moves.length&&L.at(-1)[0]===name?1:0,good=moveWorth(p,x,y,name)>0;
    const m=rulePick(p,['moveCounters',...key,x.id,y.id,name],`${sn}: how many ${ctN(name)} counters move from ${card(x).n} to ${card(y).n}?`,numberWords(n).slice(last),good||!p.ai?n-last:0)+last;
    if(m)moves.push([name,m,k]);
  }else{
    let n=Math.max(0,+how||0);
    L=L.map(k=>[...k]);
    for(let j=0;n>0&&L.some(k=>k[1]>0);j++){
      const C=L.filter(k=>k[1]>0),best=C.map((k,i)=>[moveWorth(p,x,y,k[0]),i]).sort((a,b)=>b[0]-a[0])[0][1];
      const k=C.length>1?C[rulePick(p,['moveKind',...key,x.id,y.id,j],`${sn}: which counter moves from ${card(x).n} to ${card(y).n}?`,C.map(k=>of(k[0],k[1])),best)]:C[0];
      const m=C.length>1?1:Math.min(n,k[1]);
      k[1]-=m;n-=m;
      const was=moves.find(z=>z[2]===k[2]);
      if(was)was[1]+=m;else moves.push([k[0],m,k[2]]);
    }
  }
  for(const [name,m,k] of moves){dropCounters(x,k,m);put(y,name,m,undefined,p.i)}
  if(moves.length)log(p.i,`${sn}: ${moves.map(([name,m])=>of(name,m)).join(', ')} from ${card(x).n} to ${card(y).n}.`);
  return moves.reduce((s,k)=>s+k[1],0);
}

/* mvc,FROM,TO,KIND,HOW,FILTER1,FILTER2,c (request 442): move counters. FROM: S this card, T a target that fits FILTER1, A any
   number of permanents that fit it. TO: S, T a target that fits FILTER2, J the permanent of the trigger, Z the earlier target.
   KIND empty: any kind. HOW as above. c: both targets have the same controller. With two targets the first gives. */
const moveTargets=f=>f.op==='mvc'?(f.a[0]==='T')+(f.a[1]==='T'):0;
const moveSide=(p,f,i,k)=>fit(i,f.a[4+k]||'Creature',p);
const moveFor=(f,id)=>id==null?f:{...f,a:f.a.map((x,k)=>(k===4||k===5)&&x?sourceFilter(x,id):x)};
const movePair=(p,f,x,y)=>!!x&&!!y&&x.id!==y.id&&moveSide(p,f,x,0)&&moveSide(p,f,y,1)&&(f.a[6]!=='c'||x.c===y.c);
const hasKind=(i,kind)=>counterKinds(i).some(k=>kindFits(kind,k));
// the two targets in the order they were chosen; turned round if only the other way is possible or moves anything
function moveOrder(p,f,[x,y]){
  const a=movePair(p,f,x,y),b=movePair(p,f,y,x);
  return a&&!(b&&!hasKind(x,f.a[2])&&hasKind(y,f.a[2]))?[x,y]:b?[y,x]:null;
}
const moveGain=(p,f,x,y)=>{
  const W=counterKinds(x).filter(k=>kindFits(f.a[2],k)&&counterMayLand(y,k[0])).map(([name,n])=>[moveWorth(p,x,y,name),n]),how=f.a[3]||'1';
  if(how==='a'||how==='e')return W.reduce((s,[w,n])=>s+w*(how==='e'?1:n),0);
  if(how==='u'||how==='o')return W.reduce((s,[w,n])=>s+Math.max(0,w*n),0);
  return W.length?Math.max(...W.map(([w,n])=>w*Math.min(n,+how||1))):0;
};
function moveAim(p,f0,it){
  const f=moveFor(f0,it?.id),self=it?.id!=null?byId(it.id):null,best={v:0,ids:[]};
  const free=i=>!prot(i,it)&&(i.c===p.i||!has(i,'X')),near=L=>L.sort((a,b)=>val(b)-val(a)).slice(0,20);
  const X=f.a[0]==='S'?[self]:near(all().filter(i=>(f.a[0]!=='T'||free(i))&&hasKind(i,f.a[2])&&moveSide(p,f,i,0)));
  const Y=f.a[1]==='S'?[self]:f.a[1]==='J'?[byId(it?.subj?.id)]:f.a[1]==='Z'?[byId(cxo(it).tg?.id)]:near(all().filter(i=>free(i)&&moveSide(p,f,i,1)));
  for(const x of X)for(const y of Y){
    if(!x||!y||x===y||f.a[6]==='c'&&x.c!==y.c)continue;
    const v=moveGain(p,f,x,y);
    if(v>best.v){best.v=v;best.ids=[...(f.a[0]==='T'?[x.id]:[]),...(f.a[1]==='T'?[y.id]:[])]}
  }
  return best;
}
function moveEffect(f0,p,t,src,X,it,sn){
  const f=moveFor(f0,src.id),[from,to,kind='',how='1']=f.a,key=[src.id,it.g],s=byId(src.id),self=s&&(src.objectId==null||s.objectId===src.objectId)?s:null;
  const n=/^[auoe]$/.test(how)?how:num(how,p,it)??0;
  let x=self,y=self;
  if(from==='T'&&to==='T'){
    if(f.tgs?.length!==2)return; // one of them is gone: nothing can move
    [x,y]=f.tgs.map(byId);
    if(!movePair(p,f,x,y)||[x,y].some(i=>i.c!==p.i&&has(i,'X')||prot(i,{...it,id:src.id,c:it?.c??src})))return;
  }else{
    if(from==='T')x=t&&moveSide(p,f,t,0)?t:null;
    if(to==='T')y=t&&moveSide(p,f,t,1)?t:null;
  }
  if(to==='J')y=byId(it?.subj?.id);
  if(to==='Z')y=byId(X.tg?.id);
  if(!y)return;
  if(from!=='A'){X.rmd=(X.rmd||0)+moveCounters(p,x,y,kind,n,key,sn);return}
  const L=all().filter(i=>i!==y&&moveSide(p,f,i,0)&&hasKind(i,kind));
  if(!L.length)return;
  let each=n;
  if(n==='u'){
    const good=L.filter(i=>counterKinds(i).some(k=>kindFits(kind,k)&&moveWorth(p,i,y,k[0])>0));
    const w=p.ai?2:rulePick(p,['moveAmong',...key],`${sn}: which counters move to ${card(y).n}?`,['All of them','None','Choose for each permanent'],0);
    if(w===1)return;
    each=w?'u':'a';
    if(p.ai)L.splice(0,L.length,...good);
  }
  for(const i of L)X.rmd=(X.rmd||0)+moveCounters(p,i,y,kind,each,key,sn);
}

/* rca,WHO,FILTER,KIND,HOW,MAX (request 443): remove counters. WHO: T a target that fits FILTER, Tf such a target or a target player, V permanents of "that player",
   To the same with an opponent, A every permanent that fits, S, Z, J, H the permanent this is attached to. KIND empty: every kind.
   HOW empty: all of them; b all but one; u any number, uN up to N, together. rmd is how many this effect removed. */
const counterPlayers=f=>['rca','eck'].includes(f.op)&&/^T[fo]$/.test(f.a[0]);
const counterTarget=(p,f,i)=>fit(i,f.a[1]||'Permanent',p);
function removeCounters(f,p,t,src,X,it,sn){
  const [who,flt='',kind='',how='']=f.a,self=byId(src.id),out=[];
  let gone=0;
  if(f.tf!=null&&counterPlayers(f)){
    const q=G.players[f.tf],m=q.pm||{};
    for(const k of Object.keys(m))if((!kind||k===kind)&&m[k]>0){gone+=m[k];m[k]=0}
    if(gone)log(p.i,`${sn}: ${vai(q)?q.name+' loses':'you lose'} ${gone} counter${gone>1?'s':''}.`);
    X.rmd=gone;return;
  }
  const L=who[0]==='T'?(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&counterTarget(p,f,i)):who==='A'||who==='V'?(who==='V'?eventPlayer(it)?.bf||[]:all()).filter(i=>!flt||fit(i,flt,p))
    :[who==='S'?self:who==='H'?byId((self||src).at):who==='J'?byId(it?.subj?.id):byId(X.tg?.id)];
  const num0=how==='u'?Infinity:how[0]==='u'?num(how.slice(1),p,it)??0:null;
  let left=num0;
  for(const i of L)if(i)for(const [name,n,k] of counterKinds(i)){
    if(!kindFits(kind,[name,n,k]))continue;
    let m=how==='b'?n-1:n;
    if(num0!=null){
      const most=Math.min(n,left),bad=sideOf(p,i)*kindWorth(i,name)<0||i.c===p.i&&name!=='p1'&&name!=='loy'&&kindWorth(i,name)<=.1;
      m=most>0?rulePick(p,['removeCounters',src.id,it.g,i.id,name],`${sn}: how many ${ctN(name)} counters do you remove from ${card(i).n}?`,numberWords(most),bad?most:0):0;
      left-=m;
    }
    if(m>0){dropCounters(i,k,m);gone+=m;out.push(`${m}× ${ctN(name)} from ${card(i).n}`)}
  }
  X.rmd=gone;
  if(out.length)log(p.i,`${sn} removes ${out.length>6?gone+' counters':out.join(', ')}.`);
}
// what it is worth to p to remove the counters of i, or to add one of each kind to it
const removeWorth=(p,i,kind)=>-sideOf(p,i)*counterKinds(i).filter(k=>kindFits(kind,k)).reduce((s,[name,n])=>s+n*kindWorth(i,name),0);
const againWorth=(p,i,either)=>counterKinds(i).reduce((s,[name])=>{const w=sideOf(p,i)*kindWorth(i,name);return s+(either?Math.abs(w):w)},0);
const PMW={poison:-2,rad:-1,energy:.5,experience:2};
const seatAgain=(p,q)=>Object.entries(q.pm||{}).reduce((s,[k,n])=>s+(n>0?(q===p?1:-1)*(PMW[k]??.3)*(k==='poison'&&n>=9?20:1):0),0);
const seatGone=(p,q)=>Object.entries(q.pm||{}).reduce((s,[k,n])=>s-(q===p?1:-1)*(PMW[k]??.3)*n,0);
function counterAim(p,f,it){
  const free=i=>!prot(i,it)&&(i.c===p.i||!has(i,'X')),w=i=>f.op==='rca'?removeWorth(p,i,f.a[2]):againWorth(p,i,f.a[2]==='r'),best={v:0,tg:-1};
  for(const i of all()){
    if(!i.p1&&!i.ct&&!i.qc&&!i.loy&&!i.lo&&!i.age&&!i.sl||!free(i)||!counterTarget(p,f,i))continue;
    const v=w(i);if(v>best.v){best.v=v;best.tg=i.id}
  }
  if(counterPlayers(f))for(const q of alive()){
    if(!mayAim(p,q,it)||f.a[0]==='To'&&q===p)continue;
    const v=f.op==='rca'?seatGone(p,q):seatAgain(p,q);if(v>best.v){best.v=v;delete best.tg;best.tf=q.i}
  }
  return best;
}

/* eck,WHO,FILTER,r (request 444): another counter of each kind that is there. WHO: T, Tf (or a target player), S, Z, J. r: put one
   there or remove one, for each kind. dbp,WHO: double each kind of counter those players have. */
function counterAgain(f,p,t,src,X,it,sn){
  if(f.tf!=null&&counterPlayers(f)){const q=G.players[f.tf];for(const [k,n] of Object.entries({...q.pm}))if(n>0)putP(q,k,1,p.i);return}
  const who=f.a[0],i=who[0]==='T'?t&&counterTarget(p,f,t)?t:null:who==='S'?byId(src.id):who==='J'?byId(it?.subj?.id):byId(X.tg?.id);
  if(!i)return;
  const done=[];
  for(const [name,,k] of counterKinds(i)){
    const off=f.a[2]==='r'&&rulePick(p,['counterAgain',src.id,it.g,i.id,name],`${sn}: ${ctN(name)} on ${card(i).n}`,['Put another one on it','Remove one from it'],sideOf(p,i)*kindWorth(i,name)<0?1:0);
    if(off)dropCounters(i,k,1);else put(i,name,1,undefined,p.i);
    done.push((off?'−1 ':'+1 ')+ctN(name));
  }
  if(done.length)log(p.i,`${sn}: ${card(i).n} ${done.join(', ')}.`);
}
function doubleSeat(p,q){for(const [k,n] of Object.entries({...q.pm}))if(n>0)putP(q,k,n,p.i)}

/* pcs,FROM,TO,FILTER,KIND (request 445): put the same counters on another permanent, as new ones. FROM: X the object of the trigger
   as it last was, S this card (as it is, or as it last was), K,… one of each kind among your permanents that fit FILTER. TO: T a
   target that fits FILTER, S, J the permanent of the trigger; with K: S or N one of the tokens this effect made, for each kind.
   KIND: only those; with K: p also offers a +1/+1 counter instead. */
function copyCounters(f,p,t,src,X,it,sn){
  const [from,to,flt='',kind='']=f.a,key=[src.id,it.g],self=byId(src.id);
  if(from==='K'){
    const kinds=new Set(p.bf.filter(i=>!flt||fit(i,flt,p)).flatMap(i=>counterKinds(i).map(k=>k[0]))),T=to==='N'?(X.made||[]).map(byId).filter(Boolean):[self].filter(Boolean);
    if(!T.length)return;
    for(const name of kinds){
      const i=T[T.length>1?rulePick(p,['whichToken',...key,name],`${sn}: which token gets the ${ctN(name)} counter?`,T.map((x,n)=>`${card(x).n} ${n+1}`),0):0];
      const w=kindWorth(i,name),c=kind==='p'?rulePick(p,['kindOrPlus',...key,name],`${sn}: ${ctN(name)} counter`,name==='p1'?['+1/+1 counter','No counter']:['+1/+1 counter','No counter',ctN(name)+' counter'],name!=='p1'&&w>1?2:0):2;
      if(c!==1)put(i,c?name:'p1',1,undefined,p.i);
    }
    return;
  }
  const x=from==='X'?it?.subj:self||src,y=to==='T'?t&&moveSide(p,{a:[,,,,flt]},t,0)?t:null:to==='S'?self:byId(it?.subj?.id);
  if(!x||!y)return;
  const L=(from==='X'?x.cl||[]:counterKinds(x)).filter(([k])=>!kind||k===kind);
  for(const [k,n] of L)put(y,k,n,undefined,p.i);
  if(L.length)log(p.i,`${sn}: ${card(y).n} gets ${L.map(([k,n])=>`${n}× ${ctN(k)}`).join(', ')}.`);
}
const giftWorth=(y,L)=>L.reduce((s,[k,n])=>s+n*kindWorth(y,k),0);
function recountAim(p,f,it){
  const src=byId(it?.id),L=(f.a[0]==='X'||!src?it?.subj?.cl||[]:counterKinds(src)).filter(([k])=>!f.a[3]||k===f.a[3]),best={v:0,tg:-1};
  for(const i of all())if((i.c===p.i||!has(i,'X'))&&!prot(i,it)&&fit(i,f.a[2]||'Creature',p)){
    const v=sideOf(p,i)*giftWorth(i,L)+(i.c===p.i?val(i)*.02:0);if(L.length&&v>best.v){best.v=v;best.tg=i.id}
  }
  return best;
}
// Amounts: kn.FILTER kinds of counters among your permanents, knS on this card, cts.FILTER counters on your permanents, ctn.FILTER
// on those of the target player; with :KIND only those (cts.Creature:p1). ctx:KIND on the object of the trigger as it last was
function counterAmount(s,p,it){
  if(s==='knS')return counterKinds(byId(it?.id)||it?.self).length;
  if(s[2]==='x')return(it?.subj?.cl||[]).find(k=>k[0]===s.slice(4))?.[1]||0;
  const [flt,kind]=s.slice(s.indexOf('.')+1).split(':'),q=s[2]==='n'?G.players[it?.tf??cxo(it).tp??p.i]:p;
  const L=q.bf.filter(i=>fit(i,flt,p));
  if(s[0]==='k')return new Set(L.flatMap(i=>counterKinds(i).map(k=>k[0]))).size;
  return L.reduce((n,i)=>n+counterKinds(i).reduce((m,k)=>m+(kindFits(kind,k)?k[1]:0),0),0);
}
const counterOpWorth=(p,f,it)=>{
  switch(f.op){
    case'mvc':return Math.min(6,moveAim(p,f,it).v);
    case'rca':case'eck':if(/^T/.test(f.a[0]))return Math.min(6,counterAim(p,f,it).v);return f.a[0]==='A'&&f.op==='rca'?Math.max(-6,Math.min(6,all().filter(i=>!f.a[1]||fit(i,f.a[1],p)).reduce((s,i)=>s+removeWorth(p,i,f.a[2]),0))):.5;
    case'dbp':return Math.min(6,seatAgain(p,p));
    case'pcs':return f.a[1]==='T'?Math.min(6,recountAim(p,f,it).v):1;
  }
  return 0;
};
