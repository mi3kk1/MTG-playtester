// Cards chosen from a revealed hand, discards caused by an opponent, connive and villainous choices (requests 425 to 430)
/* hnd,WHO,FILTER,N,TO,FLAGS,REVEAL (request 425): that player reveals their hand and you choose N cards (that fit FILTER) from it.
   WHO: a player code; T target player, To target opponent.   N: how many, or all.
   TO: d discarded, x exiled, u exiled until ~ leaves the battlefield, p exiled and you may play it while it stays exiled (pa: with mana of
   any type, pc: only while you control ~), o exiled and its owner may play it for {2} more, b on the bottom of the library, t on top,
   3 third from the top, s shuffled into the library.
   FLAGS: l only you look at the hand, m you may, u up to N, r the chosen card is revealed (with l), g from the hand or the graveyard (G: any card of the graveyard), y only from the graveyard.
   REVEAL: the player reveals only so many cards, which they choose themselves.
   Afterwards "did" says whether a card was taken; taken cards are "discarded" or "exiled this way". */
function chooseFromHand(f,p,src,X,it,N,sn){
  const [who='To',flt='',count='1',to='d',fl='',reveal='']=f.a,F=dynF(flt,p,it);
  X.did=0;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const all1=count==='all',n=all1?99:N(count),may=/[mu]/.test(fl),secret=fl.includes('l');
    let seen=[...q.hand];
    if(fl.includes('y'))seen=[];
    else if(reveal){
      const left=[...q.hand].sort((a,b)=>hv(q,a)-hv(q,b)),k=N(reveal);
      seen=[];
      while(seen.length<k&&left.length)seen.push(left.splice(left.length<=k-seen.length?0:rulePick(q,['handShow',src?.id??0,it?.g,seen.length],`${sn}: reveal a card from your hand.`,left.map(i=>card(i).n),0,null,left.map(cardChoice)),1)[0]);
    }
    if(fl.includes('y'));
    else if(!secret)log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'you reveal'} ${seen.length?group(seen.map(i=>card(i).n)):q.hand.length?'no card':'an empty hand'}.`,'q');
    else log(p.i,`${sn}: ${vai(p)?p.name+' looks':'you look'} at the hand of ${vai(q)?q.name:'you'}.`,'q');
    const worth=i=>(card(i).cmc+val(i)*.3+(to==='d'&&welcomesDiscard(p,i)?-20:0))*(q===p?-1:1);
    const C=[...seen.filter(i=>!F||fit(i,F,p)),...(/[gGy]/.test(fl)?q.gy.filter(i=>!F||fl.includes('G')||fit(i,F,p)):[])].sort((a,b)=>worth(b)-worth(a)),took=[];
    const view=fl.includes('y')?null:{seat:q.i,names:seen.map(i=>card(i).n).sort()};
    let shown=false;
    while(C.length&&took.length<n){
      const names=[...C.map(i=>card(i).n+(q.gy.includes(i)?' (graveyard)':'')),...(may?['None']:[])];
      const forced=!may&&C.length<=n-took.length;
      // whoever chooses sees the hand once, also when there is nothing to decide
      if(all1&&!shown&&q!==p)rulePick(p,['lookHand',src?.id??0,q.i,it?.g],`${sn}: these cards are taken.`,['Continue'],0,view);
      const k=forced&&(shown||all1||q===p||!view)?0:rulePick(p,['handPick',src?.id??0,q.i,it?.g,took.length],`${sn}: choose a card from ${q===p?'your':q.name+'’s'} hand.`,names,may&&worth(C[0])<0?C.length:0,view);
      shown=true;
      if(k>=C.length)break;
      took.push(C.splice(k,1)[0]);
    }
    // a hand without a fitting card is looked at, too
    if(!shown&&q!==p&&q.hand.length&&!fl.includes('y'))rulePick(p,['lookHand',src?.id??0,q.i,it?.g],`${sn}: no card to choose.`,['Continue'],0,view);
    if(took.length)X.did=1;
    takeFromHand(took,to,q,p,src,X,sn,secret&&!fl.includes('r'));
  }
}
function takeFromHand(L,to,q,p,src,X,sn,secret){
  if(!L.length||to[0]==='d'&&discardBanned(q))return;
  const word={d:'is discarded',b:'goes to the bottom of the library',t:'goes on top of the library',3:'goes into the library, third from the top',s:'is shuffled into the library'}[to[0]]||'is exiled';
  for(const i of L){
    const n=card(i).n;
    if(to[0]==='d')recordDiscard(X,i);
    else if('xupo'.includes(to[0])){X.tg=info(i);X.exiledMV=card(i).cmc;recordExile(X,i)}
    // on the way from a hand that only you have seen into the library, nobody else learns what the card is
    log(p.i,`${sn}: ${secret&&'bt3s'.includes(to[0])?'a card':n} ${word}.`,q.i===HU?'bad':'');
    if(to[0]==='d'){move(i,'gy');continue}
    if('bt3s'.includes(to[0])){
      move(i,to==='t'?'top':'lib',{force:1});
      const w=where(i.id);
      if(to==='3'&&w?.z==='lib'){q.lib.splice(q.lib.indexOf(w.c),1);q.lib.splice(2,0,w.c)}
      continue;
    }
    if(to==='u'&&!byId(src?.id))continue; // ~ has already left: nothing is exiled
    move(i,'ex',{force:1});
    const w=where(i.id);
    if(w?.z!=='ex')continue;
    w.c.xw=src?.id;
    if(to==='u')w.c.xu='h';
    if(to[0]==='p')w.c.xp={p:p.i,t:null,s:src?.id,...(to.includes('a')&&{any:1}),...(to.includes('c')&&{ws:1})};
    if(to==='o')w.c.xp={p:w.c.o,t:null,s:src?.id,em:'2'};
  }
  if(to==='s')shuffle(q.lib);
}
// N:ndc: spells and abilities your opponents control can't cause you to discard cards (request 427)
const discardBanned=q=>CAUSE!=null&&CAUSE!==q.i&&stat(q,'ndc').length>0;
// a card its owner would like to discard to an effect of p
const welcomesDiscard=(p,i)=>p.i!==i.o&&card(i).fx.some(f=>f.op==='dcb'&&f.tr==='N'||f.tr==='wxd');
/* Discards caused by an opponent (request 427). N:dcb[,COUNTERS]: the card enters the battlefield instead of going to the graveyard.
   wxs: when you discard this card. wxd: when a spell or ability an opponent controls causes you to discard this card (X is that player).
   Condition dcf on wx: an opponent caused it. */
function discardedEvents(own,n){
  own.dcn=(own.dcn||0)+1;
  const u=info(n),foe=CAUSE!=null&&CAUSE!==own.i?CAUSE:null,self={...n},L=[...fl(self,'wxs'),...(foe!=null?fl(self,'wxd'):[])];
  if(L.length)queue(own,self,L,{subj:u,xc:foe??own.i});
  ev('wx',own,n,u,foe!=null?{by:foe}:undefined);
  for(const q of foes(own))ev('wxO',q,n,u,{xc:own.i});
}
function discardOntoBattlefield(i){
  const f=CAUSE!=null&&CAUSE!==i.o&&!G.players[i.o].dead&&card(i).fx.find(f=>f.op==='dcb'&&f.tr==='N');
  if(!f)return null;
  log(i.o,`${card(i).n} enters the battlefield instead of going to the graveyard.`,i.o===HU?'':'bad');
  const r=move(i,'bf',{c:i.o});
  if(!r)return null;
  if(f.a[0])put(r,'p1',+f.a[0]);
  discardedEvents(G.players[i.o],r);
  etb(r);
  return r;
}
// Connive (CR 701.50, request 426): cn,N,WHO with WHO empty ~, T target (FILTER, COUNT), J the trigger's creature, Z the earlier target.
// Its controller draws N cards and discards N, and it gets a +1/+1 counter for each nonland card. wcv: when a creature connives.
function connive(i,n,p,sn){
  const q=i?G.players[i.c]:p;
  if(!(n>0)||q.dead)return;
  const name=i?card(i).n:sn;
  const more=stat(q,'cnd').length;if(i&&more)draw(q,more); // N:cnd: you draw a card first
  draw(q,n);
  log(q.i,`${name}: Connive ${n}.`,'q');
  if(q.ai){
    for(let j=0;j<n&&q.hand.length;j++){
      const h=worst(q),land=card(h).land;
      move(h,'gy');
      if(!land&&i&&byId(i.id))put(i,'p1',1);
    }
  }else if(q.hand.length)G.prompts.push({t:'disc',h:q.i,n:Math.min(n,q.hand.length),s:`Connive (${name})`,cn:i?.id});
  if(i&&!q.dead)ev('wcv',q,i,info(i));
}
const conniver=(f,src,t,X,it)=>{
  const w=f.a[1]||'';
  if(w==='T')return t;
  return byId(w==='J'?it?.subj?.id:w==='Z'?X.tg?.id:src?.id);
};
/* dhd,WHO,MORE,TOKEN (request 428): each of these players discards their hand, then draws that many cards plus MORE (may be negative);
   with TOKEN they create that many of these tokens instead. */
function discardAndDraw(f,p,X,it,sn){
  const L=whoP(f.a[0]||'Y',p,f,it).filter(q=>!q.dead),got=new Map();
  for(const q of L){
    const had=discardBanned(q)?0:q.hand.length;
    got.set(q,had);
    if(had)log(q.i,`${sn}: ${vai(q)?q.name+' discards':'you discard'} ${had} card${had>1?'s':''}.`,'q');
    for(let k=had;k-->0&&q.hand.length;){const h=q.hand[0];recordDiscard(X,h);move(h,'gy')}
  }
  for(const q of L){
    const n=Math.max(0,got.get(q)+(+f.a[1]||0));
    if(n&&!q.dead)f.a[2]?token(q,+f.a[2],n):draw(q,n);
  }
}
/* vil,WHO,LABEL=EFFECTS,LABEL=EFFECTS (request 429): these players, in turn order, each face a villainous choice (CR 701.55). EFFECTS are written as
   in epl; ^ in front: you carry them out, and X is that player. A player may choose what is impossible. */
function villainous(f,p,src,it,sn){
  const part=s=>{const k=s.indexOf('='),fx=s.slice(k+1),mine=fx[0]==='^';return{label:s.slice(0,k),mine,L:eplFx(mine?fx.slice(1):fx)}};
  const A=f.a.slice(1,3).map(part),W=whoP(f.a[0],p,f,it),I={...it,epl:1,sid:src.id};
  for(const k of apnapSeats()){
    const q=G.players[k];
    if(!W.includes(q)||q.dead)continue;
    for(let r=0,z=1+(foes(q).some(x=>stat(x,'vlm').length)?1:0);r<z&&!q.dead;r++){
      const cost=o=>o.L.reduce((s,e)=>s+(o.mine?-fxScore(p,{...e,tr:f.tr},{...I,id:src.id,xc:q.i}):eplWorth(q,e,{...I,id:src.id})),0);
      const o=A[rulePick(q,['villainous',src.id,it.g??0,q.i,r],`${sn}: you face a villainous choice.`,A.map(x=>x.label),q.ai?cost(A[1])>cost(A[0])?1:0:0)];
      log(q.i,`${sn}: ${vai(q)?q.name+' chooses':'you choose'} “${o.label}”.`,'q');
      eplRun(o.L,o.mine?p:q,src,o.mine?{...I,xc:q.i}:I,sn,p);
    }
  }
}
// gdc,WHO,FILTER (request 430): that player discards a card (that fits) with the greatest mana value in their hand
function discardGreatest(f,p,X,it,sn){
  for(const q of whoP(f.a[0]==='To'?'T':f.a[0],p,f,it)){
    if(q.dead||discardBanned(q))continue;
    const C=q.hand.filter(i=>!f.a[1]||fit(i,f.a[1],q)),m=Math.max(...C.map(i=>card(i).cmc)),L=C.filter(i=>card(i).cmc===m).sort((a,b)=>hv(q,a)-hv(q,b));
    if(!L.length)continue;
    const i=L[rulePick(q,['greatest',it?.g,q.i],`${sn}: discard which card?`,L.map(i=>card(i).n),0,null,L.map(cardChoice))];
    recordDiscard(X,i);
    log(q.i,`${sn}: ${vai(q)?q.name+' discards':'you discard'} ${card(i).n}.`,q.i===HU?'bad':'q');
    move(i,'gy');
  }
}
// what these effects are worth to a computer
function handWorth(f,p){
  const foe=q=>q!==p&&!q.dead,L=f.tf!=null?[G.players[f.tf]]:G.players.filter(foe),cards=Math.max(0,...L.filter(foe).map(q=>q.hand.length));
  if(f.op==='hnd')return cards?2.2+(/^[pu]/.test(f.a[3]||'')?.6:0):0;
  if(f.op==='gdc')return cards?2.2:0;
  if(f.op==='vil')return 2;
  const mine=/^[AY]/.test(f.a[0]||'Y')?p.hand.length:null,gain=q=>{const n=q.hand.length,m=+f.a[1]||0;return f.a[2]?n*.6:m*1.2+(n?.4:0)};
  return (mine!=null?gain(p)-(f.a[2]?p.hand.reduce((s,i)=>s+hv(p,i),0)*.5:0):0)-(f.a[0]==='A'||f.a[0]==='O'?foes(p).reduce((s,q)=>s+gain(q)*.5-(f.a[2]?q.hand.length*.8:0),0):0);
}
