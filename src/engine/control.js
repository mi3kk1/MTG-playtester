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
function gainControl(i,seat,mode,src,session){
  const e={seat,stamp:nextLayerStamp()};
  if(mode==='e'||mode==='u')e.untilCleanup=true;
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
        if(G.players[e.seat]?.dead||cleaning&&e.untilCleanup)return false;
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
