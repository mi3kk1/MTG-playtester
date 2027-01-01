// Role tokens and permanents that become something else for longer than a turn (requests 464-467).

// rol,TOKEN,WHO,FILTER,SIDE,MAX,KEYWORDS (request 464): create a Role (or another Aura token) attached to a creature. WHO: S this card,
// J the creature the trigger is about, Z the one named or returned before, X the one ~ is attached to, K the tokens just created, T a target
// that fits FILTER, A each one that fits FILTER. SIDE: Y you control, O an opponent controls, otherwise anybody's. MAX: up to that many
// targets. KEYWORDS: the creature also gains them until end of turn.
const isRole=c=>/\bRole\b/.test(c.t);
const roleFits=(p,f,i,it)=>card(i).cr&&!(f.a[3]==='Y'&&i.c!==p.i)&&!(f.a[3]==='O'&&i.c===p.i)&&(!f.a[2]||fit(i,dynF(f.a[2],p,it),p));
const roleTarget=(p,f,i,it)=>roleFits(p,f,i,it)&&(i.c===p.i||!has(i,'X'))&&!prot(i,it);
// what the token is worth to p on this creature
function roleGain(p,t,i){
  const c=TOK[t],size=c.fx.find(f=>f.op==='bea'),up=c.fx.find(f=>f.op==='A'),mine=i.c===p.i?1:-1;
  const old=atts(i).find(s=>s.c===p.i&&isRole(card(s)));
  let v=size?(2-Math.max(0,pow(i))-Math.max(0,tou(i)))*.45:1.1+(up?(numAI(up.a[0],p,{id:-1})||0)*.4:0)+(i.tap||i.sick?0:.3);
  if(!size&&(has(i,'d')||locked(i,'a')))v*=.5;
  if(old)v-=old.t===t?.9:.5;
  return v*mine;
}
function roleAim(p,f,it){
  return all().filter(i=>roleTarget(p,f,i,it)).map(i=>[i,roleGain(p,+f.a[0],i)]).sort((x,y)=>y[1]-x[1]);
}
function roleScore(p,f,it){
  const t=+f.a[0],w=f.a[1];
  if(w==='T'){
    if(f.tg!=null||f.tgs)return(f.tgs||[f.tg]).map(byId).filter(Boolean).reduce((s,i)=>s+roleGain(p,t,i),0);
    const L=roleAim(p,f,it);
    return f.a[4]?L.filter(x=>x[1]>0).slice(0,numAI(f.a[4],p,it)||1).reduce((s,x)=>s+x[1],0):L[0]?.[1]??0;
  }
  if(w==='A')return all().filter(i=>roleFits(p,f,i,it)).reduce((s,i)=>s+roleGain(p,t,i),0);
  const i=w==='S'?byId(it?.id):w==='J'?byId(it?.subj?.id):null;
  return i?roleGain(p,t,i):1.2;
}
function createRoles(f,p,t,X,it,src,sn){
  const a=f.a,me=byId(src?.id),same=x=>{const i=byId(x?.id);return i&&(x.objectId==null||i.objectId===x.objectId)?i:null},kind=+a[0];
  const self={...it,id:src?.id,c:it?.c??src};
  const L=a[1]==='T'?(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&roleTarget(p,f,i,self)):a[1]==='A'?all().filter(i=>roleFits(p,f,i,self))
    :a[1]==='K'?(X.made||[]).map(byId):[a[1]==='S'?same(src):a[1]==='J'?same(it?.subj):a[1]==='Z'?byId(X.tg?.id):me?.at!=null?byId(me.at):null];
  let last=null;
  for(const h of L){
    if(!h||!card(h).cr)continue;
    if(a[5])grantUntilCleanup(h,a[5]);
    last=h;
    // a token that couldn't be attached to it isn't created (CR 303.4g, 111.11)
    if(!canHold(h,{id:-1,t:kind,o:p.i,c:p.i})){log(p.i,`${sn}: no ${TOK[kind].n} Role can be attached to ${card(h).n}.`,'q');continue}
    const R=token(p,kind,1);
    for(const r of R)if(byId(r.id)&&card(r).aura)attach(r,h);
    if(R.length)log(p.i,`${sn}: ${TOK[kind].n} Role on ${card(h).n}.`,h.c===HU&&p.i!==HU?'bad':'q');
  }
  if(last&&a[1]!=='A')X.tg={...info(last),o:last.o};
}
// "If a permanent has more than one Role controlled by the same player attached to it, each of those except the newest is put into its
// owner's graveyard" (CR 704.5y)
function spareRoles(){
  const newest=new Map(),L=[];
  for(const s of all()){
    if(s.at==null||!isRole(card(s)))continue;
    const k=s.at+':'+s.c,o=newest.get(k);
    if(!o)newest.set(k,s);
    else if((s.layerStamp||0)>=(o.layerStamp||0)){L.push(o);newest.set(k,s)}
    else L.push(s);
  }
  return L;
}

// How long a permanent stays what bcr made of it (request 465): i.anw={k,s,o,n,spec,stamp}. k: b while the source is on the battlefield,
// s while you control it, t while it is tapped, e until the end of combat, c while the permanent itself has a counter of kind n. spec and
// stamp: what it was for good before.
function becomeWhile(i,k,src,p,kind){
  const was=i.anw;
  i.anw={k,s:src?.id,o:byId(src?.id)?.objectId??src?.objectId,p:p.i,...(kind&&{n:kind}),spec:was?was.spec:i.anp,stamp:was?was.stamp:i.anpStamp};
  i.anp=i.an;i.anpStamp=i.anStamp;
  delete i.anu;
}
const fightSteps=new Set(['beginCombat','declareAttackers','declareBlockers','firstStrikeDamage','combatDamage','endCombat']);
function stillBecome(i){
  const w=i.anw;
  if(w.k==='c')return cnt(i,w.n)>0;
  if(w.k==='e')return fightSteps.has(G.step)||!!G.cb;
  const s=byId(w.s);
  return !!s&&(w.o==null||s.objectId===w.o)&&(w.k!=='t'||!!s.tap)&&(w.k!=='s'||s.c===w.p);
}
function endBecome(){
  let any=false;
  for(const i of all())if(i.anw&&!stillBecome(i)){
    const w=i.anw,now=i.anStamp===i.anpStamp;
    delete i.anw;
    if(w.spec){i.anp=w.spec;i.anpStamp=w.stamp}else{delete i.anp;delete i.anpStamp}
    if(now){if(w.spec){i.an=w.spec;i.anStamp=w.stamp}else{delete i.an;delete i.anStamp}}
    any=true;
    log(i.c,`${card(i).n} is what it was before.`,'q');
  }
  return any;
}
// Abilities a permanent gained for good (request 466): i.gxp holds the rules, i.gx what it has right now.
function gainForGood(i,rule){(i.gxp??=[]).push(rule);(i.gx??=[]).push(rule)}
const dropGained=i=>{if(i.gxp)i.gx=[...i.gxp];else delete i.gx};

// crs,WHO (request 467): attach this Aura to a player. R: another opponent of its controller, chosen at random (not the player it enchants).
function moveCurse(f,p,src,it,sn){
  const me=byId(src?.id);
  if(!me||src.objectId!=null&&me.objectId!==src.objectId)return;
  const L=foes(p).filter(q=>q.i!==me.atp);
  if(!L.length)return;
  me.layerStamp=nextLayerStamp();
  me.atp=pick(L).i;
  log(p.i,`${sn} is attached to ${nm(G.players[me.atp])} now.`,me.atp===HU?'bad':'');
}

// unb (request 465): ~ is only what it is printed as again ("becomes an enchantment")
function unbecome(i,src,sn){
  if(!i||src.objectId!=null&&i.objectId!==src.objectId||!i.an&&!i.anp)return;
  delete i.an;delete i.anStamp;delete i.anp;delete i.anpStamp;delete i.anu;delete i.anw;
  refreshLayers();
  log(i.c,`${sn} isn't a creature anymore.`,'q');
}
// a creature that becomes something bigger for good (Figure of Destiny): what the new size and abilities are worth
function growWorth(f,i){
  const old=card(i),types=(f.a[3]||'').replace('=','').split(' ').filter(Boolean),[P,Q=P]=f.a[1].split('/');
  const same=types.every(t=>isT(old,t)),size=f.a[1]==='-'?0:(+P||0)+(+Q||0)-(+old.p||0)-(+old.q||0);
  if(size<0||size===0&&same)return -1;
  return size*.45+(same?0:.5)+(f.a[8]?1:0);
}
