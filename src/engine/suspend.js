// Time counters: suspend, cards that go into exile with time counters, time travel (request 378).
// A suspended card is a card in exile with i.sus time counters; the upkeep of its owner removes one (turns.js).
/* Remove n time counters from a suspended card. Triggers of that card: tmo for each counter, tml for the last one.
   After the last one its owner casts it without paying its mana cost. */
function timeOff(p,i,n=1){
  for(let k=0;k<n&&i.sus>0;k++){
    i.sus--;
    log(p.i,`${card(i).n}: ${i.sus} time counter${i.sus===1?'':'s'} left.`,'q');
    const s={...i,c:i.o},L=[...fl(i,'tmo'),...(i.sus?[]:fl(i,'tml'))];
    if(L.length)queue(p,s,L,{});
  }
  if(i.sus)return;
  delete i.sus;
  freeCast(p,i,{sus:1});
}
/* ttr[,N]: time travel N times. For each suspended card you own and each permanent you control with a time counter on it,
   you may add or remove a time counter. A computer player speeds up its cards and keeps its permanents. */
function timeTravel(f,p,src,it,sn){
  for(let k=0;k<(+f.a[0]||1);k++){
    const cards=[...p.ex.filter(i=>i.sus>0),...p.bf.filter(i=>cnt(i,'time')>0)],ways=[];
    for(const i of cards){
      const inEx=i.sus>0;
      ways.push(rulePick(p,['timeTravel',src?.id,it?.g,k,i.id],`${sn}: ${card(i).n} (${inEx?i.sus:cnt(i,'time')} time counters)`,['Remove a time counter','Add a time counter','Leave it as it is'],inEx?0:1,null,[cardChoice(i),cardChoice(i),null]));
    }
    cards.forEach((i,j)=>{
      const w=ways[j];
      if(w===2)return;
      if(i.sus>0){if(w===0)timeOff(p,i);else{i.sus++;log(p.i,`${card(i).n}: ${i.sus} time counters.`,'q')}}
      else if(byId(i.id)===i){
        if(w===1){put(i,'time',1);return}
        take(i,'time',1);
        log(p.i,`${card(i).n}: ${cnt(i,'time')} time counters left.`,'q');
        if(!cnt(i,'time')&&card(i).fx.some(f=>f.op==='van'&&f.a[0]!=='f'))sacr(i); // vanishing
      }
    });
  }
}
// the card i in exile gets n time counters and suspend
function suspendCard(i,n,sn){
  const w=where(i.id);
  if(w?.z!=='ex'||!(n>0))return;
  w.c.sus=(w.c.sus||0)+n;
  log(w.c.o,`${sn}: ${card(w.c).n} is suspended with ${w.c.sus} time counter${w.c.sus===1?'':'s'}.`,'q');
}
/* sxt,N[,FILTER]: each card this effect exiled gets N time counters (mv: as many as its mana value) and suspend. */
function suspendExiled(f,p,X,N,sn){
  for(const e of X.xl||(X.tg?[X.tg]:[])){
    const w=where(e.id);
    if(w?.z!=='ex'||f.a[1]&&!fit(w.c,f.a[1],p))continue;
    suspendCard(w.c,f.a[0]==='mv'?card(w.c).cmc:N(f.a[0]),sn);
  }
}
/* sxh,N,FILTER,WHO: that player may exile a card from their hand with N time counters (mv: its mana value) and suspend. */
function suspendFromHand(f,p,src,X,it,N,sn){
  const [n,flt,who='Y']=f.a;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    const time=i=>n==='mv'?card(i).cmc:N(n),L=q.hand.filter(i=>(!flt||fit(i,flt,q))&&time(i)>0).sort((x,y)=>hv(q,y)-hv(q,x));
    if(!L.length)continue;
    // a computer player suspends what it can't cast soon
    const late=L.findIndex(i=>card(i).cmc>lands(q)+1&&time(i)<=6);
    const k=rulePick(q,['handPick',src?.id,it?.g,q.i],`${sn}: exile a card from your hand with time counters on it?`,[...L.map(i=>card(i).n),'None'],late<0?L.length:late,{seat:q.i,names:q.hand.map(i=>card(i).n).sort()});
    if(k===L.length)continue;
    const i=L[k];
    recordExile(X,i);
    move(i,'ex',{force:1});
    suspendCard(i,time(i),sn);
  }
}
