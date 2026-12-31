// Choices among cards and permanents while an effect resolves (requests 382-385)
/* ltp,PLACES: look at the top cards of your library, one for each letter of PLACES, and put one into each place, in that order:
   h your hand, t the top, b the bottom of the library, x exile (you may play it this turn), g your graveyard. */
function spreadTop(f,p,src,it,sn){
  const L=p.lib.slice(0,f.a[0].length),W={h:'into your hand',t:'on top of your library',b:'on the bottom of your library',x:'into exile, to play it this turn',g:'into your graveyard'},to=[];
  const playable=i=>card(i).land?p.land<landMax(p):card(i).cmc<=avail(p);
  const best=c=>{
    const v=i=>hv(p,i),order=[...L].sort((x,y)=>v(y)-v(x));
    return c==='x'?order.find(playable)||order.at(-1):c==='b'||c==='g'?order.at(-1):order[0];
  };
  const places=p.ai?[...f.a[0]].sort((x,y)=>'xhtgb'.indexOf(x)-'xhtgb'.indexOf(y)):[...f.a[0]]; // a computer looks first for what it can play now
  for(const c of places){
    if(!L.length)break;
    const auto=L.indexOf(best(c)),k=L.length>1?rulePick(p,['spreadTop',src?.id,it?.g,to.length],`${sn}: which card goes ${W[c]}?`,L.map(i=>card(i).n),auto,null,L.map(cardChoice)):0;
    to.push([c,L.splice(k,1)[0]]);
  }
  for(const [c,i] of to){
    if(c==='t')continue; // stays: the others leave from above and below it
    move(i,{h:'hand',b:'lib',x:'ex',g:'gy'}[c],{force:1});
    if(c==='x'){const w=where(i.id);if(w?.z==='ex')w.c.xp={p:p.i,t:G.turns,s:src?.id}}
  }
  const x=to.find(([c])=>c==='x');
  log(p.i,`${sn}: ${vai(p)?p.name+' sorts':'you sort'} the top ${to.length} cards${x?`; ${card(x[1]).n} is exiled and can be played this turn`:''}.`,'q');
}
/* kro,FILTER,N,HOW: choose up to N permanents that fit; all others that fit are destroyed (d) or exiled (x) */
function strikeRest(f,p,src,it,sn){
  const [flt='Creature',n='1',how='d']=f.a,L=all().filter(i=>fit(i,flt,p)),own=i=>val(i)*(i.c===p.i?1:-1),keep=[];
  for(let k=0;k<+n;k++){
    const left=L.filter(i=>!keep.includes(i)).sort((x,y)=>own(y)-own(x));
    if(!left.length)break;
    const o=rulePick(p,['strikeRest',src?.id,it?.g,k],`${sn}: which one stays?`,[...left.map(i=>`${card(i).n} (${G.players[i.c].name})`),'None'],own(left[0])>0?0:left.length,null,[...left.map(cardChoice),null]);
    if(o>=left.length)break;
    keep.push(left[o]);
  }
  if(keep.length)log(p.i,`${sn}: ${group(keep.map(i=>card(i).n))} ${keep.length>1?'stay':'stays'}.`,'q');
  together(()=>{for(const i of L)if(!keep.includes(i)&&byId(i.id)===i)strike(i,how,p,it,sn)});
}
/* kpo: for each player, you choose an artifact, a creature, an enchantment and a planeswalker that player controls; then each
   player sacrifices all other nonland permanents they control (Tragic Arrogance). One permanent can be chosen for two types. */
function keepOneEach(p,src,it,sn){
  const keep=new Set(),K0=[['Artifact','artifact'],['Creature','creature'],['Enchantment','enchantment'],['Planeswalker','planeswalker']];
  for(const s of apnapSeats(p.i)){
    const q=G.players[s];
    if(q.dead)continue;
    for(const [T,word] of K0){
      const L=q.bf.filter(i=>!card(i).land&&card(i).t.split(' ').includes(T)).sort((x,y)=>(q===p?-1:1)*(val(x)-val(y)));
      if(!L.length)continue;
      keep.add(L[L.length>1?rulePick(p,['keepOne',src?.id,it?.g,s,T],`${sn}: which ${word} of ${q===p?'yours':q.name} stays?`,L.map(i=>card(i).n),0,null,L.map(cardChoice)):0].id);
    }
  }
  const gone=all().filter(i=>!card(i).land&&!keep.has(i.id));
  together(()=>{for(const i of gone)if(byId(i.id)===i)sacr(i)});
  log(p.i,`${sn}: ${gone.length} permanent${gone.length===1?' is':'s are'} sacrificed.`,'bad');
}
/* tff,TOKEN: for each creature your opponents control, create that token; each of them fights a different one of those creatures */
function tokensFight(f,p,src,it,sn){
  const L=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr),made=token(p,/^\d+$/.test(f.a[0])?+f.a[0]:tokIx(f.a[0]),L.length)||[];
  log(p.i,`${sn}: ${made.length} token${made.length===1?'':'s'}.`,p.i!==HU?'bad':'');
  L.forEach((i,k)=>{const t=made[k];if(t&&byId(t.id)&&byId(i.id)===i)apply0({tr:f.tr,op:'F',a:['','','','','',''],me:t.id,tg:i.id},p,{...src,c:p.i},undefined,it)});
}
/* cmh,WHO: each commander those players control goes from the battlefield to the command zone */
function commandersHome(f,p,it,sn){
  for(const q of whoP(f.a[0]==='To'?'T':f.a[0],p,f,it))for(const i of q.bf.filter(i=>i.cmd)){
    log(p.i,`${sn}: ${card(i).n} goes to the command zone.`,i.c===HU&&p.i!==HU?'bad':'q');
    move(i,'cmd');
  }
}
/* fch[,FILTER]: look at the hand of that player (the one of the event); you may cast a spell from it without paying its mana cost */
function castFromTheirHand(f,p,src,it,sn){
  const q=G.players[it?.xc??it?.def??-1];
  if(!q||q.dead)return;
  if(!q.hand.length){log(p.i,`${sn}: ${q.name} has no cards in hand.`,'q');return}
  const L=q.hand.filter(i=>!card(i).land&&(!f.a[0]||fit(i,f.a[0],p))).sort((x,y)=>card(y).cmc-card(x).cmc),good=i=>!K(card(i),'C','S').length&&pure(()=>spellScore(p,i))>0,auto=L.findIndex(good);
  const o=rulePick(p,['castTheirs',src?.id,it?.g],`${sn}: cast a card from the hand of ${q.name} without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto<0?L.length:auto,{seat:q.i,names:q.hand.map(i=>card(i).n).sort()},[...L.map(cardChoice),null]);
  if(o<L.length)freeCast(p,L[o]);
}
/* mxb: what the effect before exiled comes back as soon as an opponent of this player becomes the monarch (Palace Jailer).
   G.mxb: the cards (ids and their objects in exile), the player, and who the monarch was. */
function exileUntilMonarch(p,X){
  for(const e of X.xl||(X.tg?[X.tg]:[])){
    const w=where(e.id);
    if(w?.z==='ex')(G.mxb??=[]).push({id:e.id,o:w.c.objectId,p:p.i,m:G.mon??null});
  }
}
function monarchReturns(){
  if(!G.mxb?.length)return;
  const back=[],left=[];
  for(const e of G.mxb){
    const now=G.mon??null;
    if(now!==e.m&&now!=null&&now!==e.p)back.push(e);
    else{e.m=now;left.push(e)}
  }
  if(!back.length)return;
  if(left.length)G.mxb=left;else delete G.mxb;
  const got=[];
  for(const e of back){
    const w=where(e.id);
    if(w?.z!=='ex'||w.c.objectId!==e.o)continue;
    const r=move(w.c,'bf',{c:w.c.o});
    if(r){log(r.o,`${card(r).n} returns to the battlefield: there is a new monarch.`,'q');got.push(r)}
  }
  for(const r of got)if(byId(r.id))etb(r);
}
/* lba,WHO,SPEC: each creature of those players loses all abilities until end of turn; SPEC as for lab (TYPE/P/Q/COLORS) */
function allLoseAbilities(f,p,it,sn){
  const L=whoP(f.a[0],p,f,it).flatMap(q=>q.bf).filter(i=>card(i).cr);
  for(const i of L)reshape(i,f.a[1],false);
  if(L.length)log(p.i,`${sn}: ${L.length} creature${L.length>1?'s lose':' loses'} all abilities until end of turn.`,p.i!==HU?'bad':'');
}
/* nbn,WHO: until your next turn, the creatures those players control now can't block */
function noBlocksUntilNextTurn(f,p,it,sn){
  const L=whoP(f.a[0],p,f,it).flatMap(q=>q.bf).filter(i=>card(i).cr);
  for(const i of L)(i.ynt??=[]).push({c:p.i,p:0,q:0,k:'j',stamp:nextLayerStamp()});
  if(L.length)log(p.i,`${sn}: ${L.length} creature${L.length>1?'s':''} can’t block until ${vai(p)?p.name+'’s':'your'} next turn.`,p.i!==HU?'bad':'');
}
/* rdo,N: N damage to an opponent chosen at random or a planeswalker of that player; you choose which */
function randomFoeDamage(f,p,src,it,N,sn){
  const q=pick(foes(p)),n=N(f.a[0]);
  if(!q||!(n>0))return;
  const L=q.bf.filter(i=>card(i).loy!=null).sort((x,y)=>(x.loy<=n)-(y.loy<=n)||y.loy-x.loy),die=L.findIndex(i=>i.loy<=n);
  const o=L.length?rulePick(p,['randomFoe',src?.id,it?.g],`${sn}: ${n} damage to …`,[q.name,...L.map(i=>card(i).n)],q.life>n*2&&die>=0?die+1:0,null,[null,...L.map(cardChoice)]):0;
  if(o)apply0({tr:'S',op:'K',a:['Fp','#'+n,'1'],tg:L[o-1].id},p,src,undefined,it);
  else apply0({tr:'S',op:'L',a:[''+n,'X','d']},p,src,undefined,{...it,xc:q.i});
}
// what kro and kpo are worth to a computer player: what the opponents lose less what it loses itself
function kroWorth(p,f){
  const L=all().filter(i=>fit(i,f.a[0]||'Creature',p)),mine=L.filter(i=>i.c===p.i).map(val).sort((x,y)=>y-x),theirs=L.filter(i=>i.c!==p.i).reduce((s,i)=>s+val(i),0);
  return theirs*.7-mine.slice(+f.a[1]||1).reduce((s,x)=>s+x,0);
}
function keepWorth(p){
  const lost=q=>{
    const L=q.bf.filter(i=>!card(i).land),V=L.map(val),keep=['Artifact','Creature','Enchantment','Planeswalker'].map(T=>L.filter(i=>card(i).t.split(' ').includes(T)).map(val)).filter(x=>x.length);
    return V.reduce((s,x)=>s+x,0)-keep.reduce((s,x)=>s+(q===p?Math.max(...x):Math.min(...x)),0);
  };
  return foes(p).reduce((s,q)=>s+Math.max(0,lost(q)),0)*.6-Math.max(0,lost(p));
}
