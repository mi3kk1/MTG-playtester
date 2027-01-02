// ---------- Zones ----------
// id stays stable for the physical card, tax, damage and linked returns.
// Each new zone object gets a different identity even after a round trip.
function nextObject(){return G.objectSeq=(G.objectSeq||0)+1}
function bindTargets(entry){
  for(const f of entry.fx||[]){
    if(!f)continue;
    for(const id of f.tgs||[f.tg]){
      if(typeof id!=='number')continue;
      const obj=where(id)?.c;
      if(obj)(entry.targetObjects??={})[id]=obj.objectId??0;
    }
  }
  return entry;
}
function checkTargets(entry){
  if(!entry.targetObjects)return;
  const valid=id=>{
    if(!(id in entry.targetObjects))return true;
    const w=where(id);
    return !!w && (w.c.objectId??0)===entry.targetObjects[id];
  };
  entry.fx=entry.fx.map(f=>{
    if(f.tgs){
      const tgs=f.tgs.filter(valid);
      return {...f,tgs,tg:tgs[0]??-1};
    }
    return f.tg!=null&&!valid(f.tg)?{...f,tg:-1}:f;
  });
}
// CR 903.9a. The option belongs only to the object that just arrived.
function commanderChoice(n,z,extra={}){
  const choice={t:'cmz',h:n.o,id:n.id,objectId:n.objectId,z,s:card(n).n,...extra};
  if(z==='gy'||z==='ex')(G.commanderArrivals??=[]).push(choice);
  else G.prompts.push(choice);
}
// A partner can be waiting in the same zone. Validate the specific arrival
// and the available choices before consuming anything from the prompt queue.
function commanderDecision(seat,action,objectId){
  const choice=G.prompts[0];
  if(choice?.t!=='cmz'||choice.h!==seat||objectId==null||choice.objectId!==objectId)return false;
  if(action!=='cmzcz'&&action!==(choice.un?'cmzret':'cmzno'))return false;
  const w=where(choice.id);
  return w?.z===choice.z&&w.c.cmd&&w.c.o===seat&&w.c.objectId===objectId;
}
function answerCommander(seat,action,objectId){
  if(!commanderDecision(seat,action,objectId))return false;
  const choice=G.prompts.shift();
  if(action==='cmzret')undyRet({id:choice.id},choice.c,choice.un);
  else if(action==='cmzcz'){
    move(where(choice.id).c,'cmd',{force:1});
    log(seat,`${choice.s} goes to the command zone.`);
  }else{
    const zone={gy:'in the graveyard',ex:'in exile',hand:'in the hand',lib:'in the library'};
    log(seat,`${choice.s} stays ${zone[choice.z]}.`);
  }
  return true;
}
function commanderCheckpoint(){
  if(!G.commanderArrivals?.length)return;
  const entries=G.commanderArrivals;
  delete G.commanderArrivals;
  for(const seat of apnapSeats())for(const entry of entries){
    if(entry.h!==seat)continue;
    const w=where(entry.id);
    if(w?.z!==entry.z || w.c.objectId!==entry.objectId)continue;
    if(G.players[seat].ai)move(w.c,'cmd',{force:1});
    else G.prompts.push(entry);
  }
}
// N:dxc,FILTER[,TOKEN[,WHO]]: "if a creature an opponent controls would die, exile it instead" (and create the token).
// WHO: Y a creature you control, A any other creature, P any permanent, this one too (Samurai of the Pale Curtain).
// N:dxc,FILTER,,WHO,FX[,PAY]: with the exile FX happens ("exile it instead. When you do, …"); @ stands for the comma in FX, and
// ! in front of it means that it is part of the replacement and doesn't use the stack. WHO o: a creature an opponent owns.
// Sources that die in the same event still count. With several, the creature's controller chooses (CR 616.1): one that
// gives the opponent no token.
const dxcFor=(who,s,i,c)=>who==='P'||c.cr&&s.id!==i.id&&(who==='A'||(who==='o'?s.c!==i.o:who==='Y'?s.c===i.c:s.c!==i.c));
// xdt[,O]: "if a creature (an opponent controls) would die this turn, exile it instead", a rule for the rest of the turn
const dieExiled=(i,c)=>!!c.cr&&!!G.xdt?.some(e=>e.t===G.turns&&(e.w!=='O'||e.p!==i.c));
// N:dxb: "if a creature dealt damage by ~ (or, on an Aura, by enchanted creature) this turn would die, exile it instead". The source has to be there still, or to leave in the same event.
const hitExiled=(i,c)=>!!c.cr&&i.dbt===G.turns&&(i.dby||[]).some(id=>{
  const s=byId(id)||(LBK||[]).find(x=>x.s.id===id)?.s;
  return !!s&&(card(s).dxb||!!G.at&&atts(s).some(a=>card(a).dxb));
});
function exiledInstead(i,c){
  const L=[];
  for(const s of [...all(),i,...(LBK||[]).map(x=>({...x.s,c:x.c}))])if(card(s).dxc) // i itself is no longer in all()
    for(const f of card(s).fx)if(f.tr==='N'&&f.op==='dxc'&&dxcFor(f.a[2],s,i,c)&&(!f.a[0]||costHit(c,f.a[0],G.players[s.c],i)))L.push({s,f});
  return L.find(x=>!x.f.a[1]&&!x.f.a[3])||L[0];
}
// N:Y,WHO[,FILTER[,FLAGS]]: cards that would be put into a graveyard from anywhere are exiled instead. WHO: A everyone's, Y your own, O your
// opponents'. FLAGS: h not from the battlefield, t tokens as well (they don't die either). own: the seat whose graveyard it is.
// A permanent that leaves is no longer in all(): its rule still counts for itself and for what leaves together with it (LBK.yx).
function graveExiles(i,own,from){
  for(const s of [...all(),...(from==='bf'?[i,...(LBK?.yx||[])]:[])])for(const f of card(s).fx){
    if(f.op!=='Y'||f.tr!=='N'||f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;
    const [who,flt,F]=[f.a[0],f.a[1],f.a[2]||''];
    if(who!=='A'&&(who==='Y')!==(s.c===own)||isTok(i)&&!F.includes('t')||F.includes('h')&&from==='bf')continue;
    if(!flt||fit(i,flt,G.players[s.c]))return s;
  }
  return null;
}
// flag v: exiled with a void counter on it (voi, free-casting.js)
const voidMark=s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='Y'&&(f.a[2]||'').includes('v'));
// N:dxl,Z: "if ~ would die, put it on top (top) or on the bottom (lib) of its owner's library, or shuffle it into it (shl), instead"
const diesTo=c=>c.cr&&c.fx.find(f=>f.tr==='N'&&f.op==='dxl')?.a[0];
/* N:enb,ZONES,FILTER: matching cards in those zones can't enter the battlefield (Grafdigger's Cage). N:enb,,FILTER,ex: they are
   exiled instead (Containment Priest). A resolving permanent spell doesn't come through move, so everything here wasn't cast. */
function enterBan(i,from){
  if(isTok(i))return null;
  for(const s of all())if(card(s).ban)for(const f of card(s).fx)
    if(f.op==='enb'&&f.tr==='N'&&(!f.a[0]||f.a[0].split('/').includes(from))&&fit(i,f.a[1],G.players[s.c]))return f.a[2]==='ex'?'ex':'stay';
  return null;
}
function move(i,z,o={}){
  let w=where(i.id);if(!w)return;i=w.c;
  if(i.tmpc)return;
  if(z==='bf'&&w.z!=='bf'&&!o.mf&&!payEntry(i,G.players[o.c??i.o])){if(w.z==='gy')return;z='gy'}
  w=where(i.id);if(!w)return; // the payment may have moved other cards
  if(z==='bf'&&w.z!=='bf'){const ban=enterBan(i,w.z);if(ban==='stay')return;if(ban)z='ex'}
  if(i.prepared!=null){const h=where(i.prepared);if(h?.z==='ex')h.p.ex.splice(h.i,1);delete i.prepared}
  if(i.preparedBy!=null){const s=preparedSource(i);if(s)delete s.prepared;w.p.ex.splice(w.i,1);return}
  if(i.cmd)G.prompts=G.prompts.filter(t=>t.t!=='cmz'||t.id!==i.id);
  if(!o.force)z=commanderDestination(i,z);
  if(z==='gy'&&w.z==='hand'&&CAUSE!=null&&!o.nomad){const r=discardOntoBattlefield(i);if(r)return r}
  const from=w.z,ctrl=G.players[i.c],c=card(i),u=from==='bf'?info(i):null,un=from==='bf'&&z==='gy'&&c.cr&&!isTok(i)&&((has(i,'u')&&!(i.p1>0))?1:(has(i,'p')&&!(i.p1<0))?-1:0);
  if(u&&c.cr)(G.lk??={})[i.id]={o:i.objectId,p:u.p,q:u.q}; // last power and toughness, for effects that resolve later this turn
  if(from==='bf')for(const s of G.stack)if(s.it?.helper===i.id&&s.it.helperObject===i.objectId)s.it.helperPower=pow(i);
  if(from==='bf'&&!i.gtL){const L=grantedTriggers(i);if(L.length)i.gtL=L}
  const A=from==='bf'?atts(i):[];if(from==='bf'&&z==='gy'&&!isTok(i)&&(cnt(i,'finality')||i.spx||i.lvx||i.xit===G.turns||c.fx.some(f=>f.op==='dxi'&&f.tr==='N'))){z='ex';if(i.spx)gain(ctrl,2)}if(from==='hand'&&z==='gy'&&stat(G.players[i.o],'dx').length)z='ex';if(z==='gy'&&!isTok(i)&&c.dxA)z='ex';if(from==='bf'&&i.lvx===1&&!isTok(i)&&z!=='bf')z='ex';let mad=null;if(from==='hand'&&z==='gy'&&!isTok(i)&&G.active>=0&&!o.nomad){mad=c.fx.find(f=>f.op==='mad'&&f.tr==='N');if(mad)z='ex'}w.p[w.z].splice(w.i,1);
  if(u&&A.length){const eq=A.filter(s=>card(s).t.includes('Equipment')).map(s=>s.id);if(eq.length)u.eq=eq}
  if(from==='bf'&&G.layers&&globalRules.has(i.k))refreshLayers();
  const own=G.players[i.o];
  const wb=from==='bf'&&!!G.cb?.bl&&Object.values(G.cb.bl).some(b=>b.includes(i.id)); // it was blocking when it left
  const wa=from==='bf'&&!!G.cb?.atks.some(a=>a.id===i.id);if(from==='bf'&&G.cb){G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(x=>x!==i.id)}
  if(z==='gy'&&!isTok(i)&&dbk(i.k0||i.k)?.fx.some(f=>f.op==='shl')){z='lib';log(i.o,`${c.n} is shuffled into the library.`,'q');own.shl=1}
  if(z==='gy'&&!isTok(i)&&(own.fcl===G.turns))z='ex';
  if(from==='bf'&&z==='gy'&&!isTok(i)&&diesTo(c)){
    const to=diesTo(c);z=to==='top'?'top':'lib';if(to==='shl')own.shl=1;
    log(i.o,`${c.n} ${to==='shl'?'is shuffled into':to==='top'?'goes on top of':'goes on the bottom of'} the library instead of dying.`,'q');
  }
  let voided;
  if(z==='gy'&&(voided=graveExiles(i,i.o,from)))z='ex';
  if(LBK&&from==='bf'&&c.fx.some(f=>f.op==='Y'&&f.tr==='N'))(LBK.yx??=[]).push({...i});
  const taker=from==='bf'&&z==='gy'?exiledInstead(i,c):null;if(taker||from==='bf'&&z==='gy'&&(dieExiled(i,c)||hitExiled(i,c)))z='ex';
  /* per-turn marks: revolt, a nonland permanent left, a card left your graveyard, a creature card went to your graveyard */if(from==='bf'){ctrl.rvt=G.turns;if(c.cr)ctrl.rvc=G.turns;if(!c.land)G.nlb=G.turns}if(z==='gy'&&c.cr&&!isTok(i))own.cgy=G.turns;if(from==='bf'&&z==='hand')own.hfb=G.turns;
  if(from==='bf'){if(i.ra&&i.at!=null){const h=byId(i.at);if(h)sacr(h)}for(const s of A)if(byId(s.id))queue(G.players[s.c],s,fl(s,'xlv'),{subj:u,xc:ctrl.i});ev('lb',ctrl,i,u);for(const q of alive())for(const s of[...q.bf])if(card(s).aLb)queue(q,s,fl(s,'lA').filter(f=>fit(i,f.flt,q)),{subj:u,xc:ctrl.i})}
  if(from==='bf'&&i.at!=null)unattached(i,byId(i.at));if(from==='bf'&&fl(i,'lv').length)queue(ctrl,{...i},fl(i,'lv'),{subj:u});if(from==='bf'&&z==='ex'&&fl(i,'exS').length)queue(ctrl,{...i},fl(i,'exS'),{subj:u}); // exS: ~ is put into exile from the battlefield
  if(from==='bf'&&G.players.some(q=>q.ex.some(x=>x.xu&&x.xw===i.id)))(G.xq??=[]).push(i.id);
  const snap=wa?{...i,wa:1}:wb?{...i,wb:1}:{...i},died=from==='bf'&&(z==='gy'||(isTok(i)&&z==='gy'));let ret;
  if(!isTok(i)){
    const n={id:i.id,objectId:nextObject(),k:i.k0||i.k,o:i.o,c:i.o};if(i.cmd)n.cmd=1;if(voided&&voidMark(voided))n.voi=1;
    if(i.mel!=null){const m=where(i.mel);if(m?.z==='ex'){m.p.ex.splice(m.i,1);G.players[m.c.o][z==='bf'?'bf':z==='top'||z==='lib'?'lib':z].push(m.c)}}
    if(from==='gy'&&z!=='gy')gyDeparture(own,i);
    if(from==='bf'&&z==='hand'&&!c.cr)evp('rb',ctrl);
    if(z==='bf'){Object.assign(n,{c:o.c??i.o,sick:1});if(i.f)n.f=i.f;if(o.f)n.f=1;if(o.tf)n.f=1;if(o.mf){n.vr='fd';n.mf=o.mf;if(o.fdk)n.fdk=o.fdk}n.ff=from;enter(n,o.x??i.x,o);G.players[n.c].bf.push(n)}
    else if(n.cmd&&un&&!o.force&&z==='gy'&&from==='bf')own.gy.push(n); // a commander with undying/persist: the owner chooses below (903.9a)
    // a commander going anywhere else: a person chooses between that zone and the command zone (903.9), the computer takes the command zone
    else if(n.cmd&&!o.force&&z!=='cmd'&&from!=='cmd'&&((own.ai&&z!=='gy'&&z!=='ex')||own.dead||!/^(gy|ex|hand|lib|top)$/.test(z))){own.cmd.push(n);if(from==='bf')log(own.i,`${c.n} goes to the command zone.`)}
    else if(z==='top')own.lib.unshift(n);else if(z==='lib')own.lib.push(n);
    else own[z].push(n);
    if(n.cmd&&!o.force&&from!=='cmd'&&!own.dead&&!(un&&died) &&
       (z==='gy'||z==='ex'||(!decisionFrame&&!own.ai&&/^(hand|lib|top)$/.test(z))))commanderChoice(n,z==='top'?'lib':z);
    if(z==='ex'&&SRC?.id!=null&&SRC.id!==i.id){if(from==='bf')n.xw=SRC.id;n.xl=SRC.id;if(SRC.objectId!=null)n.xlo=SRC.objectId} // the source of the effect (exile-links.js)
    if(z==='bf')ret=n;
    if(z==='ex'&&(from==='lib'||from==='gy'))exiledFromPiles(own);
    if(z==='gy'&&from!=='gy')gyArrival(n,from);
    if(own.shl){own.shl=0;shuffle(own.lib)}if(z==='gy'){if(from==='hand'||from==='lib')n.gd=G.turns;n.gz=from+G.turns;if(dbk(n.k)?.perm){own.dscN=own.dscT===G.turns?(own.dscN||0)+1:1;own.dsc=own.dscT=G.turns}if(G.active>=0&&!own.dead)for(const s of withEm(own)){if(s.iga!=null&&s.iga===G.an)continue;const L=fl(s,'ig').filter(f=>fit(n,f.flt,own));if(L.length){s.iga=G.an;queue(own,s,L,{subj:{...info(n),t:dbk(n.k)?.t||''}})}}}if(died)(G.dt??=[]).push(i.id);if(from==='hand'&&(z==='gy'||z==='ex'&&(mad||stat(own,'dx').length))&&!own.dead&&G.active>=0)discardedEvents(own,n);if(mad)madness(own,n,mad.a[0]);
  }
  if(taker){log(taker.s.c,`${c.n} is exiled instead of dying (${card(taker.s).n}).`,'q');if(taker.f.a[1])token(G.players[taker.s.c],/^\d+$/.test(taker.f.a[1])?+taker.f.a[1]:tokIx(taker.f.a[1]),1);
    if(taker.f.a[3]){
      const s=taker.s,P=G.players[s.c],now=taker.f.a[3][0]==='!',g=pfx('dS'+(taker.f.a[4]?'~'+taker.f.a[4]:'')+':'+sh2(taker.f.a[3].slice(now?1:0)));
      if(now)apply(g,P,s,undefined,{subj:u,xc:ctrl.i,g:G.nid++});else queue(P,s,[g],{subj:u,xc:ctrl.i});
    }
  }
  if(i.ebk&&from==='bf'&&(z==='gy'||z==='ex')&&!isTok(i))for(const e of i.ebk)if(!G.players[e.p].dead)queue(G.players[e.p],{...e.s},[{...pfx('dS:rbi,t,,y')}],{subj:u,xc:ctrl.i,db:1});
  if(i.dtd)laterDeath(i.dtd,ctrl,u,died&&c.cr);
  if(died){G.pgyN=G.pgyT===G.turns?G.pgyN+1:1;G.pgyT=G.turns}
  if(died){if(c.cr){G.died=(G.died||0)+1;(G.dd??=[]).push({n:c.n,t:c.t,kw:c.kw,col:c.col,cr:1,...(c.chg&&{chg:1}),...(c.leg&&{leg:1})});ctrl.cdd=(ctrl.cdd||0)+1;if(snap.o!=null){const own=G.players[snap.o];own.cdg=(own.cdg||0)+1;if(!isTok(snap))own.cdn=(own.cdn||0)+1}}fireDeath(snap,ctrl,u,A);if(LBK){LBK.push({s:snap,c:ctrl.i});if(c.xtr||c.nbt)(LBK.rules??=[]).push(snap)}
    if(un&&where(i.id)?.z==='gy'){
      // a commander dies into the graveyard; its owner may put it into the command zone (rule 903.9a). Left in the
      // graveyard, undying or persist returns it. The computer always lets it return; a person is asked.
      if(i.cmd&&!own.ai&&!own.dead)commanderChoice(where(i.id).c,'gy',{c:ctrl.i,un});
      else undyRet(i,ctrl.i,un)}}
  return ret;
}
// how a permanent enters the battlefield
// CR 614.12: existing continuous effects also affect how a permanent enters.
const enteringView=i=>G.layers?globalView(i,card0(i)):card(i);
function enter(n,x,o={}){
  const p=G.players[n.c];entersAsCopy(p,n,o.cast);
  const c=enteringView(n);if(c.sl){n.sl=c.sl;n.tap=1}
  if(c.kw.includes('t')||o.tap)n.tap=1;if(x)n.x=x;
  if(c.loy!=null)n.loy=c.loy;
  if(c.bat){rawC(n,'defense',ctMore(n,'defense',c.dfn,'',n.c));n.pr=protOf(p,c);if(n.pr!==p.i&&G.active>=0)log(p.i,`${G.players[n.pr].name} protects ${c.n}.`,'q')}
  for(const f of c.fx)if(f.tr==='N'){if(f.op==='y')n.loy=num(f.a[0],p)||0;
    if(f.op==='t'&&c.land&&!o.tap){const k=f.a[0],L=p.bf.filter(i=>card(i).land&&i.id!==n.id);
      if(k[0]==='$'){if(!lifeFixed(p)&&(p.ai?p.life>12&&G.round<9:o.pay)){hurt(p,+k.slice(1)||2,c.n)}else{n.tap=1;if(!p.ai&&o.pay===undefined&&G.active>=0&&!lifeFixed(p))G.prompts.push({t:'shock',h:p.i,id:n.id,n:+k.slice(1)||2,s:c.n})}}
      else if(k[0]==='#'?L.filter(i=>card(i).t.includes(k.slice(1,-1))).length<+k.at(-1):k==='b2'?L.filter(i=>card(i).t.startsWith('Basic')).length<2:k==='o2'?foes(p).length<2:k==='l13'?!alive().some(q=>q.life<=13):k==='ol8'?foes(p).reduce((a,q)=>a+lands(q),0)<8:k==='lc'?!p.bf.some(i=>card(i).cr&&card(i).leg):/^f\d$/.test(k)?L.length>+k[1]:k==='s2'?L.length<2:k[0]==='h'?!p.hand.some(h=>k.split('/').slice(1).some(t=>card(h).t.includes(t))):!k.split('/').some(t=>L.some(i=>card(i).t.includes(t))))n.tap=1}}
  if(c.unl&&c.cr){if(p.ai){if(!(p.life<15&&G.round>4))rawC(n,'p1',1)}else if(G.active>=0)G.prompts.push({t:'unl',h:p.i,id:n.id,s:c.n})}
  if(c.fx.some(f=>f.op==='e'&&f.tr==='N'&&/^cj\./.test(f.a[0])))choosePlayer(p,n,c); // the counters it enters with depend on the chosen player (Canker Abomination)
  entC(n,p,x,o.cast);if(c.p==='0'&&c.cr&&x&&!n.p1&&!c.fx.some(f=>f.tr==='e'&&f.op==='cln'))n.p1=n.pe=x;
  if(c.cr&&all().some(s=>s.atp===n.c&&card(s).fx.some(f=>f.op==='tt')))n.tap=1;if(ttO(n,p))n.tap=1;if(n.tap&&stat(p,'av').some(({f})=>!f.a[0]||fit(n,f.a[0],p)))n.tap=0;if(c.fx.some(f=>f.op==='spd'))p.spd??=1;
}
const ttO=(n,p)=>foes(p).some(q=>q.bf.some(s=>card(s).fx.some(f=>f.op==='tto'&&fit(n,f.a[0],p))));
// madness: the discarded card waits in exile; it is cast for its madness cost or put into the graveyard
function madness(p,n,cost){const c=flatCost(p,n,cost),nm=card(n).n;c.cmc??=c.g+c.pips.length;if(p.dead){madGy(n);return}
  if(p.ai){const q=mirPay(p,c),pl=q?.pl;if(pl){log(p.i,`${p.name} casts ${nm} for its madness cost${q.x?` with X=${q.x}`:''}.`,'q');cast(p,n,{pay:{pl,surge:1},x:q.x});return}madGy(n);return}
  G.prompts.push({t:'mad',h:p.i,id:n.id,c,s:nm,k:cost})}
// miracle: the first card drawn this turn may be cast right away for its miracle cost
// miracle with {X}: X is the largest amount the player can pay, as for normal casts
// x: exactly this X, 0 too, if it can be paid
function mirPay(p,c,x0){if(c.x&&x0!=null){const pl=planPay(p,c,0,x0);return pl&&{pl,x:x0}}if(!c.x){const pl=planPay(p,c);return pl&&{pl,x:0}}for(let x=Math.floor((avail(p)-c.cmc)/c.x);x>0;x--){const pl=planPay(p,c,0,x);if(pl)return{pl,x}}return null}
function miracle(p,h,cost){const c=flatCost(p,h,cost),nm=card(h).n;c.cmc??=c.g+c.pips.length;
  if(p.ai){const q=mirPay(p,c),f=card(h).fx.filter(f=>f.tr==='S');if(q&&!card(h).land&&f.reduce((a,f)=>a+fxScore(p,f,{}),0)>0){log(p.i,`${p.name} reveals ${nm} and casts it for its miracle cost${q.x?` with X=${q.x}`:''}.`,'q');cast(p,h,{pay:{pl:q.pl},x:q.x})}return}
  G.prompts.push({t:'mad',mir:1,h:p.i,id:h.id,c,s:nm,k:cost})}
// undying / persist: back onto the battlefield with a +1/+1 or -1/-1 counter
function undyRet(i,c,un){const w=where(i.id);if(w?.z!=='gy')return;const n=move(w.c,'bf',{c});if(!n)return;(un>0?put:rawC)(n,'p1',un);log(c,`${card(n).n} returns (${un>0?'Undying':'Persist'}).`);etb(n)}
function madGy(n){const w=where(n.id);if(w?.z==='ex')move(w.c,'gy',{force:1,nomad:1})}
function sacr(i){const p=G.players[i.c],u=info(i);if(sacrificeBanned(p)||unsacrificed(i))return u;const tk=isTok(i),sn={...i};if(!tk)p.snt=G.turns;if(p.sct?.t!==G.turns)p.sct={t:G.turns,L:[]};if(p.sct.L.length<200)p.sct.L.push(u.t||'');move(i,'gy');
  ev('X',p,sn,u);for(const q of alive())ev('XA',q,sn,u);
  // The sacrificed permanent sees its own sacrifice: leaves-the-battlefield triggers look back (CR 603.10a). "Another" is the condition oth.
  const seen=['X','XA'].flatMap(tr=>fl(sn,tr).filter(f=>!fromGY(f)&&fit(sn,f.flt,p)));
  if(seen.length)queue(p,sn,seen,{subj:u});
  return u}
// life gain replacements (Rhox Faithmender, Angel of Vitality): "plus N" first, then doubling, the order that helps the player most
function lgMod(p,n){
  const mods=stat(p,'lgm').map(({s,f})=>modifier(s,f.a[0]));
  mods.sort((a,b)=>Number(a.op[0]==='x')-Number(b.op[0]==='x'));
  return replaceAmount(p,'Life gain',n,mods);
}
function gain(p,n){if(n<=0||p.dead||noGain(p))return;if(G.players.some(q=>stat(q,'ngl').some(({f})=>f.a[0]==='A'||q!==p)))return;if(gainReplaced(p,n))return;n=lgMod(p,n);p.life+=n;p.gained=(p.gained||0)+n;evp('lg',p,{amt:n});if(p.vz)for(const q of foes(p))hurt(q,n*p.vz,'Vizkopa Guildmage',0,false,p.i)}
// Offer eligible dredge cards before inspecting the library.
function replaceDraw(p){
  if(p.ai||G.sim||!decisionFrame||G.active<0||p.dead||!p.gy.length)return false;
  const eligible=[];
  for(const i of p.gy){
    const d=card(i).fx.find(f=>f.op==='drg');
    if(d&&p.lib.length>=+d.a[0])eligible.push({i,count:+d.a[0]});
  }
  if(!eligible.length)return false;
  const pick=rulePick(p,['dredge',eligible.map(e=>e.i.id)],'Replace your next draw?',
    ['Draw a card',...eligible.map(e=>card(e.i).n+' · dredge '+e.count)],0,null,[null,...eligible.map(e=>cardChoice(e.i))]);
  if(!pick)return false;
  const {i,count}=eligible[pick-1],milled=p.lib.slice(0,count);
  together(()=>{for(const x of milled)move(x,'gy')});
  if(p.gy.includes(i))move(i,'hand');
  log(p.i,`Dredge: ${card(i).n}, ${count} milled.`);
  return true;
}
/* "If … would draw a card, instead …": N:dwr,WHO,WHEN,WHAT. WHO: Y you, O an opponent, A any player. WHEN: '' every card,
   nfd not the first one of that player's draw step, two an instruction to draw two or more cards. WHAT: a number (that many
   cards instead), you (its controller draws instead), each (that player and its controller draw one card each), else an effect
   of its controller with @ for commas. N:mxd,WHO,N: no more than N cards each turn.
   Every rule replaces the same draw only once (CR 614.5); the drawing player chooses the order (CR 616.1). */
function drawBan(p){
  for(const s of all())if(card(s).dwr)for(const f of card(s).fx)
    if(f.op==='mxd'&&f.tr==='N'&&(f.a[0]==='A'||(f.a[0]==='Y')===(s.c===p.i))&&(p.dw||0)>=+f.a[1])return s;
  return null;
}
let DRU=[]; // the rules that already changed the draw whose replacement is being carried out
function drawRules(p,used,many){
  const L=[],first=G.step==='draw'&&G.active===p.i&&p.dst!==G.turns;
  if(!many)for(const r of p.ndr||[])if(r.t===G.turns&&!used.includes(r.id))L.push({s:{...r.src,id:r.id,c:r.c,real:r.src.id},f:{a:['Y','',r.what,'']},r});
  for(const s of all())if(card(s).dwr&&!used.includes(s.id))for(const f of card(s).fx){
    if(f.op!=='dwr'||f.tr!=='N'||f.a[0]==='Y'&&s.c!==p.i||f.a[0]==='O'&&s.c===p.i)continue;
    if(/^(two|ins)$/.test(f.a[1])!==!!many||f.a[1]==='two'&&many<2||f.a[1]==='nfd'&&first)continue;
    if((f.a[3]||'').includes('1')&&(first||(p.dw||0)>(p.dst===G.turns?1:0)||s.dwx===G.turns))continue; // the first such draw each turn
    if(f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;
    L.push({s,f});
  }
  return L;
}
function drawInstead(p,used,many){
  if(p.dead||G.active<0)return false;
  const L=drawRules(p,used,many);
  if(!L.length)return false;
  const names=[...new Set(L.map(x=>card(x.s).n))];
  const k=names.length>1?rulePick(p,['drawRule',p.dw||0,used,L.map(x=>x.s.id)],'You would draw: apply first',L.map(x=>card(x.s).n),0,null,L.map(x=>cardChoice(x.s))):0;
  const {s,f,r}=L[k],q=G.players[s.c],what=f.a[2],U=[...used,s.id];
  if((f.a[3]||'').includes('?')&&rulePick(p,['drawMay',p.dw||0,s.id],`${card(s).n}: replace this draw?`,['Yes','Draw the card'],what==='0'&&p.lib.length>3?1:0))return drawInstead(p,U,many);
  if((f.a[3]||'').includes('1'))s.dwx=G.turns;
  if(r?.once)p.ndr=p.ndr.filter(x=>x!==r);
  if(/^\d+$/.test(what))draw(p,+what,U);
  else if(what==='+1')draw(p,many+1,U);
  else if(what==='you'){log(q.i,`${card(s).n}: ${vai(q)?q.name+' draws':'you draw'} instead of ${vai(p)?p.name:'you'}.`,'q');draw(q,1,U)}
  else if(what==='each'){draw(q,1,U);draw(p,1,U)}
  else{ // effects, several joined by &&; ~ in front: the drawing player carries them out
    const own=what[0]==='~',by=own?p:q,at=r?{...s,id:s.real}:s,it={g:G.nid++,xc:p.i},old=DRU;
    DRU=U;
    try{for(const x of what.slice(own?1:0).split('&&'))apply({...parseFx('S:'+x.replace(/@/g,',')),...(r?.aim||{})},by,at,undefined,it)}finally{DRU=old}
  }
  return true;
}
function draw(p,n,used=DRU){
  if(n>0&&drawInstead(p,used,n))return;
  for(let k=0;k<n;k++){if(drawBan(p))return;if(drawInstead(p,used))continue;if(!p.lib.length){if(!p.dead&&stat(p,'lmw').length){apply({tr:'N',op:'win',a:[]},p,stat(p,'lmw')[0].s,undefined,{});return}if(!p.dead)p.failedDraw=1;return}if(replaceDraw(p))continue;
    const dh=p.lib.shift();dh.objectId=nextObject();dh.dwt=G.turns+':'+dh.objectId;p.hand.push(dh);if(G.active>=0&&!p.dead){p.dw=(p.dw||0)+1;if(p.dw===1&&!G.sim){const mr=card(dh).fx.find(f=>f.op==='mir'&&f.tr==='N');if(mr)miracle(p,dh,mr.a[0])}const fd=G.step==='draw'&&G.active===p.i&&p.dst!==G.turns?1:0;if(fd)p.dst=G.turns;evp('wd',p,{fd});if(p.dw===3)evp('w3',p);if(p.dw===2){evp('w2',p);for(const q of foes(p))evp('wO2',q,{xc:p.i})}for(const q of foes(p))evp('wO',q,{xc:p.i,fd})}}
}
// N:ncl: you can't lose and your opponents can't win; N:ncl,O: your opponents can't lose; N:nwn: you can't win
const cantLose=p=>pState(p,'g')||stat(p,'ncl').some(({f})=>f.a[0]!=='O')||foes(p).some(q=>stat(q,'ncl').some(({f})=>f.a[0]==='O'));
const cantWin=p=>stat(p,'nwn').length>0||foes(p).some(q=>pState(q,'g')||stat(q,'ncl').some(({f})=>f.a[0]!=='O'));
// "Your life total becomes N": the player gains or loses the difference (CR 119.5)
function setLife(p,n,src,by){
  const d=n-p.life;
  if(d>0)gain(p,d);else if(d<0)hurt(p,-d,src,0,false,by);
}
function lose(p,why,batch=false){
  if(p.dead)return false;
  if(why!=='conceded'){
    if(cantLose(p))return false;
    const g=stat(p,'gth')[0];
    if(g){
      move(g.s,'ex');p.life=1;
      log(p.i,`${card(g.s).n} prevents the loss: ${vai(p)?p.name+' has':'You have'} 1 life.`,'good');
      return true;
    }
  }
  p.dead=true;log(p.i,vai(p)?`${p.name} is out (${why}).`:`You are out (${why}).`,'dead');
  for(const s of all())if(s.atp===p.i&&s.c!==p.i)queue(G.players[s.c],s,fl(s,'xgo'),{xc:p.i,subj:info(s)}); // "when enchanted player loses the game"
  G.stack=G.stack.filter(s=>s.p!==p.i && (s.trig || s.copy || s.c?.o!==p.i));
  if(G.cb){G.cb.atks=G.cb.atks.filter(a=>a.def!==p.i);if(G.cb.p===p.i)G.cb=null}
  // Owned objects leave the game, even under someone else's control.
  // End control-changing effects before exiling objects still controlled by p.
  for(const q of G.players)q.bf=q.bf.filter(i=>i.o!==p.i);
  ctlSync();
  phasedLeave(p);
  for(const i of [...p.bf]){
    const back=i.rb??i.wtc?.o??i.wts?.o??i.cto??i.originalController;
    const recipient=G.players[back??i.o];
    if(!recipient || recipient.dead)continue;
    if(back!=null || i.ff==null){
      delete i.rb;delete i.wtc;delete i.wts;delete i.cto;delete i.cts;
      i.c=recipient.i;i.sick=1;recipient.bf.push(i);
    }else move(i,'ex');
  }
  for(const z of ['bf','hand','gy','lib','ex','cmd','tr'])p[z]=[];
  G.prompts=G.prompts.filter(t=>(t.h??0)!==p.i);
  if (!batch) checkWinners(why);
  return true;
}
function checkWinners(why){
  const a=alive();
  if (!a.length) { G.over={win:false,draw:true,w:-1,why:'All players lost simultaneously.'}; return; }
  const p=G.players[HU];
  if(!G.net && p?.dead && !p.ai)G.over={win:false,why};
  else if(a.length===1)G.over={win:!a[0].ai,why,w:a[0].i};
  else if(G.net&&!a.some(q=>!q.ai))G.over={win:false,why,w:-1}; // online: the game goes on while a human is still in it
}
// "becomes tapped": the permanent's own triggers and those of auras on it
// (btA=FILTER, each one; bt1=FILTER, one or more at once) those of every other permanent. at: 1 while attackers are declared.
function btEv(p,i,at){tapMany([i],at)}
function tapMany(L,at){
  if(!L.length)return;
  for(const i of L){queue(G.players[i.c],i,fl(i,'bt'));if(G.at)for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xbt'),{subj:info(i),xc:i.c})}
  for(const q of alive())for(const s of withEm(q)){
    if(!card(s).aB&&!s.gx&&!grantedTriggers(s).length||!onDuty(s))continue;
    const A=fl(s,'btA'),B=fl(s,'bt1');
    if(A.length)for(const i of L)queue(q,s,A.filter(f=>fit(i,f.flt,q)),{subj:info(i),xc:i.c,decl:at?1:0});
    if(B.length)queue(q,s,B.filter(f=>L.some(i=>fit(i,f.flt,q))),{decl:at?1:0});
  }
}
// taps the untapped ones of these cards and tells everyone
function tapAll(L){const T=L.filter(i=>i&&!i.tap);for(const i of T)i.tap=1;tapMany(T);return T.length}
function preventPlayerHit(p,n,src){
  if((G.pva||[]).some(x=>x.t===G.turns&&(x.w==='ycy'&&x.p===p.i||src==='combat damage'&&(x.w==='Pc'||x.w==='yP'&&x.p===p.i)))){log(p.i,`Damage to ${nm(p)} is prevented.`,'q');heldBack(p,n);return true}
  if(p.bf.some(i=>card(i).fx.some(f=>f.op==='S'&&f.tr==='N'))){log(p.i,`Damage prevented, ${n*2} cards milled.`);heldBack(p,n);for(let k=millAmount(p,n*2);k-->0&&p.lib.length;)move(p.lib[0],'gy',{force:1});return true}
  return false;
}
// what cost a player life last, for the table: who (p) lost how much (n) to what (src) and whose it was (by; the player's own cost otherwise)
function lifeNote(p,n,src,by){
  if(G.sim)return;
  G.lhn=(G.lhn||0)+1;
  G.lh=[...(G.lh||[]).slice(-11),{id:G.lhn,p:p.i,n,src,by:by??p.i}];
}
function hurt(p,n,src,dmg,checked=false,by){
  if(n<=0||p.dead)return;
  if(dmg && !checked && preventPlayerHit(p,n,src))return;
  if(dmg)p.dmgd=(p.dmgd||0)+n;
  // damage is dealt even if the life total can't change; N:lflr and the flag m keep it from bringing the total below 1
  const floor=dmg&&p.life-n<1&&(pState(p,'m')||stat(p,'lflr').length>0),k=lifeFixed(p)?0:floor?Math.max(0,p.life-1):lossAmount(p,n);
  if(k){
    const A=G.players[G.active];
    if(A&&A!==p&&A.spd&&A.spd<4&&A.spt!==G.turns){A.spd++;A.spt=G.turns}
    p.life-=k;lifeNote(p,k,src,by);p.lost=(p.lost||0)+k;
    if(!p.ai)stOf(p.i).dmg+=k;
    evp('ll',p,{amt:k});
    // "Whenever an opponent loses life" (olz)
    for(const q of G.players)if(q!==p&&!q.dead&&q.bf.some(s=>fl(s,'olz').length))evp('olz',q,{amt:k,xc:p.i});
  }
  if(dmg){
    evp('pdd',p,{amt:n});
    if(src!=='combat damage'&&SRC)hitBySource(p,SRC,n);
  }
}
// pds=FILTER: "whenever a creature (a permanent) deals damage to you". Combat damage comes from combatHit.
function hitBySource(p,s,n){
  const i=s.id!=null&&byId(s.id);
  if(!i||(i.objectId??0)!==(s.objectId??i.objectId??0))return;
  for(const z of withEm(p)){
    const L=fl(z,'pds').filter(f=>fit(i,f.flt,p));
    if(L.length)queue(p,z,L,{subj:info(i),xc:i.c,def:p.i,amt:n});
  }
}
// cards exiled "until ~ leaves the battlefield" (xu) or returned by a leave trigger (rx) come back
function xBack(id,m,sn){for(const q of G.players)for(const x of[...q.ex]){if(m==='u'?!(x.xu&&x.xw===id):x.xw!==id&&x.av!==id)continue;const hand=m==='h'||m==='u'&&x.xu==='h';delete x.xw;delete x.xu;const n=card(x).n;if(hand){move(x,'hand');log(x.o,`${n} returns to its owner's hand.`,'q')}else{const r=move(x,'bf',{c:x.o});if(r){log(x.o,`${n} returns to the battlefield.`,'q');etb(r)}}}}
// a clone whose "enter as a copy" choice is still waiting is not a 0/0 yet
const cpW=i=>i.k0==null&&card(i).fx.some(f=>f.op==='cln'&&f.tr==='e')&&(G.players.some(q=>q.tr.some(t=>t.s===i.id&&t.f.op==='cln'))||G.stack.some(s=>s.c?.id===i.id&&s.fx?.some(f=>f.op==='cln')));
