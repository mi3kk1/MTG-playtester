// Layer 2. Keep the underlying controller and the still-live grants separate.
// Commit only the final controller, never a transient battlefield traversal order.
function transferControl(i,seat){
  const q=G.players[seat];
  if(!q||q.dead||i.c===seat)return;
  const from=G.players[i.c],at=from.bf.indexOf(i);
  if(at<0)return;
  from.bf.splice(at,1);
  delete i.ring;
  if(i.prepared!=null){
    const w=where(i.prepared);
    if(w?.z==='ex'){w.p.ex.splice(w.i,1);w.c.c=w.c.o=seat;q.ex.push(w.c)}
  }
  i.c=seat;i.sick=1;q.bf.push(i);
  if(G.cb){
    G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);
    for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(id=>id!==i.id);
  }
  log(seat,`${vai(q)?q.name+' takes':'You take'} ${card(i).n}.`,from.i===HU?'bad':'');
}
// An effect until end of turn, or until the end of its controller's next turn, is over in this cleanup step
const controlEnds=e=>!!e.untilCleanup||e.nextTurn!=null&&G.active===e.seat&&G.turns>e.nextTurn;
function gainControl(i,seat,mode,src,session){
  const e={seat,stamp:nextLayerStamp()};
  if(mode==='e'||mode==='u')e.untilCleanup=true;
  if(mode?.startsWith('cn:')){e.k=mode.slice(3);if(!cnt(i,e.k))put(i,e.k,1);if(!cnt(i,e.k))return} // with a counter, for as long as it has one
  if(mode==='N')e.nextTurn=G.turns; // until the end of your next turn
  if(mode==='c'||mode==='b'||session){
    const s=byId(src?.id);
    if(!s||src.objectId!=null&&s.objectId!==src.objectId)return;
    e.s=s.id;e.objectId=s.objectId;e.requireControl=mode!=='b';
    if(session)e.n=session.n;
    if(e.requireControl&&s.c!==seat)return;
  }
  i.controlBase??=i.c;
  (i.controlEffects??=[]).push(e);
  transferControl(i,seat);
}
// gcm,WHO,FILTER,MODE: you gain control of every permanent that fits (request 189).
// WHO: A everyone's, O your opponents', T a target player's, X that player's, Y your own cards.
// MODE: e until end of turn, untapped and with haste (your own that fit as well), u until end of turn, h untapped as well;
// x you and the target player swap those permanents until end of turn, all untapped and with haste.
function massControl(f,p,src,X,it,sn){
  const [who='A',flt='',mode='']=f.a,swap=mode==='x',own=who==='Y';
  const S=own||who==='A'?alive():whoP(who,p,f,it).filter(q=>q&&!q.dead);
  if(!S.length)return;
  const fits=i=>(!flt||fit(i,flt,p))&&(!own||i.o===p.i);
  const theirs=S.flatMap(q=>q.bf.filter(fits)),mine=swap?p.bf.filter(fits):[];
  if(mode==='e'||mode==='h'||swap)for(const i of[...theirs,...mine])if(i.tap)unt(i);
  const until=mode==='e'||swap?'e':mode;
  let k=0;
  for(const i of theirs)if(i.c!==p.i){gainControl(i,p.i,until==='h'?'':until,src);k++}
  for(const i of mine)gainControl(i,S[0].i,'e',src);
  if(mode==='e'||swap)for(const i of[...theirs,...mine])grantUntilCleanup(i,'H');
  log(p.i,`${sn}: ${vai(p)?p.name+' gains':'you gain'} control of ${k} permanent${k===1?'':'s'}${until==='e'||until==='u'?' until end of turn':''}.`,p.i!==HU?'bad':'good');
}
// own,FILTER: each player gains control of the permanents they own that fit
function returnToOwners(f,p,src){
  const L=all().filter(i=>i.c!==i.o&&G.players[i.o]&&!G.players[i.o].dead&&(!f.a[0]||fit(i,f.a[0],p)));
  for(const i of L)gainControl(i,i.o,'',src);
}
// dnt,WHAT,WHO,FILTER,UNTIL: another player gains control of a permanent.
// WHAT: S this card, J the permanent of the event, T a target permanent you control that fits.
// WHO: T a target player, X that player, o an opponent you choose, V the player chosen by ply just before.
function giveAway(f,p,t,src,X,it,sn){
  const [what,who,flt='',until='']=f.a,s=byId(src.id);
  const i=what==='S'?(s&&(src.objectId==null||s.objectId===src.objectId)?s:null):what==='J'?byId(it?.subj?.id):t;
  if(!i||what==='T'&&(i.c!==p.i||flt&&!fit(i,flt,p)))return;
  const q=who==='T'?G.players[f.tf]:who==='V'?G.players[X.tp]:who==='o'?chooseFoe(p,src,it,sn,'gains control of '+card(i).n):whoP(who,p,f,it)[0];
  if(!q||q.dead)return;
  X.tg=info(i);
  gainControl(i,q.i,until,src);
}
// swc,FIRST,SECOND,SIDES,RELATION,FLAGS: exchange control of two permanents (request 259, CR 701.12). FIRST is S for this
// card (then only SECOND is a target) or a filter; SIDES says whose they are: two letters of Y yours, O an opponent's,
// A anyone's, N neither owned nor controlled by you. RELATION: t they share a card type, p a permanent type, a an artifact
// or creature type; d different players control them; m the second one's mana value isn't higher, w its power isn't.
// FLAGS: x up to one target, and this card is sacrificed when nothing was exchanged.
const SHARED={t:['Artifact','Battle','Creature','Enchantment','Kindred','Land','Planeswalker'],p:['Artifact','Battle','Creature','Enchantment','Land','Planeswalker'],a:['Artifact','Creature']};
function swapFits(p,f,i,k){
  const side=(f.a[2]||'AA')[k],flt=f.a[k];
  return (side==='A'||(side==='Y')===(i.c===p.i))&&(side!=='N'||i.o!==p.i)&&(!flt||fit(i,flt,p));
}
// "another": this card itself doesn't fit
const swapFor=(f,id)=>id==null?f:{...f,a:f.a.map((x,k)=>k<2&&x?sourceFilter(x,id):x)};
function swapPair(p,f,x,y){ // may x be the first and y the second?
  if(!x||!y||x.id===y.id||!swapFits(p,f,x,0)||!swapFits(p,f,y,1))return false;
  const rel=f.a[3]||'',T=SHARED[rel];
  if(T)return T.some(t=>costHit(card(x),t,p,x)&&costHit(card(y),t,p,y));
  return rel==='d'?x.c!==y.c:rel==='m'?card(y).cmc<=card(x).cmc:rel==='w'?pow(y)<=pow(x):true;
}
const swapOrder=(p,f,[x,y])=>swapPair(p,f,x,y)?[x,y]:swapPair(p,f,y,x)?[y,x]:null;
// what an exchange is worth to a computer player, with the permanents it would choose
function swapAim(p,f0,it){
  const f=swapFor(f0,it?.id);
  const self=it?.id!=null?byId(it.id):null,free=i=>!prot(i,it)&&(i.c===p.i||!has(i,'X')),best={v:0,ids:[]};
  const theirs=all().filter(i=>i.c!==p.i&&free(i)).map(i=>[val(i),i]).sort((a,b)=>b[0]-a[0]);
  if(f.a[0]==='S'){
    if(!self)return best;
    const y=theirs.find(([,i])=>swapFits(p,f,i,1));
    if(!y||self.c!==p.i)return best;
    const v=y[0]-(f.a[4]==='x'?0:val(self));
    return v>0?{v,ids:[y[1].id]}:best;
  }
  const mine=p.bf.filter(free).map(i=>[val(i),i]).sort((a,b)=>a[0]-b[0]).slice(0,12);
  for(const [vy,y] of theirs.slice(0,12))for(const [vx,x] of mine){
    if(vy-vx<=best.v)break;
    const L=swapOrder(p,f,[x,y]);
    if(L){best.v=vy-vx;best.ids=L.map(i=>i.id)}
  }
  return best;
}
function exchangeControl(f0,p,t,src,it,sn){
  const f=swapFor(f0,src.id);
  const s=byId(src.id),self=s&&(src.objectId==null||s.objectId===src.objectId)?s:null;
  let L=null;
  if(f.a[0]==='S'){const y=t||(f.tgs?byId(f.tgs[0]):null);if(self&&y&&y!==self&&swapFits(p,f,y,1))L=[self,y]}
  else if(f.tgs?.length===2)L=swapOrder(p,f,f.tgs.map(byId));
  // a target that became illegal in the meantime (hexproof, protection): no exchange (CR 608.2b, 701.12)
  if(L?.some(i=>i!==self&&(i.c!==p.i&&has(i,'X')||prot(i,{...it,id:src.id,c:it?.c??src}))))L=null;
  const [x,y]=L||[];
  if(x&&x.c!==y.c&&!G.players[x.c].dead&&!G.players[y.c].dead){
    const [a,b]=[x.c,y.c];
    gainControl(x,b,'',src);gainControl(y,a,'',src);
    log(p.i,`${sn}: ${card(x).n} and ${card(y).n} change sides.`,'q');
    return true;
  }
  log(p.i,`${sn}: nothing is exchanged.`,'q');
  if(f.a[4]==='x'&&self&&self.c===p.i)sacr(self);
  return false;
}
// how much a computer player gains or loses by it
function massControlGain(p,f,it){
  const [who='A',flt='',mode='']=f.a,V=(L,k)=>L.reduce((s,i)=>s+val(i)*k(i),0),fits=i=>(!flt||fit(i,flt,p))&&(who!=='Y'||i.o===p.i);
  const q=who==='T'?G.players[f.tf]??topT(p):null,L=(who==='A'||who==='Y'?foes(p):who==='T'?[q]:whoP(who,p,f,it)).filter(Boolean).flatMap(q=>q.bf.filter(fits));
  if(mode==='x')return G.active===p.i&&['precombatMain','beginCombat'].includes(G.step)?V(L,i=>card(i).cr?.5:0)-V(p.bf.filter(fits),i=>.3):-1;
  if(mode==='e'||mode==='u')return G.active===p.i&&G.declaredTurn!==G.turns?V(L,i=>card(i).cr?.5:.05):-1;
  return V(L,()=>1);
}
function ctlSync(cleaning=false){
  const board=all(),targets=new Set(),auras=new Map();
  for(const s of board){
    if(s.wtn!=null&&!s.tap)delete s.wtn;
    if(s.controlBase!=null)targets.add(s);
    if(s.at==null||!card(s).fx.some(f=>f.op==='cta'))continue;
    const i=byId(s.at);
    if(!i)continue;
    targets.add(i);i.controlBase??=i.c;
    if(!auras.has(i)||(auras.get(i).layerStamp||0)<(s.layerStamp||0))auras.set(i,s);
  }
  if(!targets.size)return;
  // Removing a duration can end other "for as long as you control" grants.
  // Each repeat removes at least one grant.
  for(;;){
    const chosen=new Map(),resolved=new Map();
    for(const i of targets){
      const aura=auras.get(i);
      if(i.controlEffects)i.controlEffects=i.controlEffects.filter(e=>{
        if(G.players[e.seat]?.dead||cleaning&&controlEnds(e))return false;
        if(e.k&&!cnt(i,e.k))return false;
        if(e.s==null)return true;
        const x=byId(e.s);
        return x&&x.objectId===e.objectId&&(e.n==null||wtOn(e));
      });
      const e=i.controlEffects?.at(-1);
      if(aura&&(!e||(aura.layerStamp||0)>e.stamp))chosen.set(i,aura);
      else resolved.set(i,e?.seat??i.controlBase);
    }
    // A control Aura reads its own effective controller. Break a cycle
    // by applying its earliest grant first, then propagate that result.
    for(const i of targets){
      const path=[];let x=i;
      while(chosen.has(x)&&!resolved.has(x)){
        const n=path.indexOf(x);
        if(n>=0){
          const first=path.slice(n).reduce((a,b)=>chosen.get(a).layerStamp<=chosen.get(b).layerStamp?a:b);
          const src=chosen.get(first);
          resolved.set(first,src.controlEffects?.at(-1)?.seat??src.controlBase);
          x=first;break;
        }
        path.push(x);x=chosen.get(x);
      }
      const seat=resolved.get(x)??x.c;
      for(const y of path)resolved.set(y,seat);
    }
    let removed=false;
    for(const i of targets)if(i.controlEffects?.length){
      i.controlEffects=i.controlEffects.filter(e=>{
        if(!e.requireControl)return true;
        const s=byId(e.s);
        if((resolved.get(s)??s?.c)===e.seat)return true;
        removed=true;return false;
      });
    }
    if(removed)continue;
    for(const i of targets){
      const seat=resolved.get(i);
      transferControl(i,seat);
      if(!i.controlEffects?.length&&!auras.has(i)){
        delete i.controlEffects;delete i.controlBase;
      }
    }
    break;
  }
}
