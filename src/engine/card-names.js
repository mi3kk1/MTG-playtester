// ---- choosing a card name (requests 309 and 310) ----
// N:cnm,KIND[,look]: as ~ enters, its controller chooses the name of a card that fits KIND; look: they look at an
// opponent's hand first. The filter word nmd stands for that name in every ability of the permanent (namedView).
// nmc,KIND: choose a name while a spell or ability resolves. cxo(it).nm keeps it for the effects after it, cxo(it).nmh
// counts the cards with that name they found: condition nmt, amount nmt.
const nameFits=(n,kind)=>{const c=typeof n==='string'&&n.length<200&&n!==HIDK?find(n):null;return !!c&&(!kind||costHit(c,kind))};
// the name as printed; the back of a double-faced card has its own one
const printedName=n=>{const c=find(n);return c.back&&norm(c.back.n)===norm(n)?c.back.n:c.n};
const nameKind=k=>k?k.toLowerCase().split('.').join(' ')+' ':'';
// what everybody can see: a list of suggestions must not give a hidden card away
function publicNames(p,kind){
  const L=[];
  for(const q of [...foes(p),p])for(const i of [...q.cmd,...q.bf,...q.gy,...q.ex])if(i.fdx==null&&i.vr!=='fd'&&(!i.tk||find(card(i).n)))L.push(card(i).n);
  for(const s of G.stack)if(!s.trig&&s.c.vr!=='fd')L.push(card(s.c).n);
  return [...new Set(L)].filter(n=>nameFits(n,kind)).slice(0,40);
}
// a decision whose answer is a name: one of the options by its number, or any other fitting name as text
function askName(player,key,title,kind,fallback,look=null){
  const f=decisionFrame;
  if(!f||G.sim||player.dead)return fallback;
  const options=publicNames(player,kind),previous=f.tape.answers[f.index],sig=JSON.stringify([player.i,key,options,kind]);
  if(previous?.sig===sig){f.index++;return typeof previous.pick==='string'?printedName(previous.pick):options[previous.pick]}
  if(player.ai)return fallback;
  f.tape.answers.length=f.index;
  f.pending={h:player.i,title,options,names:kind||'',fallback,sig,...(look&&{privateHand:look})};
  throw pendingRule;
}
// Computer players only guess: what they name has to come from what they can see, never from a hidden card.
const NAME_GUESSES=['Cyclonic Rift','Rhystic Study','Smothering Tithe','Swords to Plowshares','Demonic Tutor','Toxic Deluge','Eternal Witness','Beast Within','Blasphemous Act',
  'Dockside Extortionist','Solemn Simulacrum','Sol Ring','Arcane Signet','Command Tower','Reliquary Tower','Forest'];
function guessName(q,kind){
  const id=new Set(q?identityOf(q)??'WUBRG':[...'WUBRG']),seen=new Set(q?[...q.bf,...q.gy,...q.ex].filter(i=>i.fdx==null&&i.vr!=='fd').map(i=>card(i).n):[]);
  const L=NAME_GUESSES.filter(n=>nameFits(n,kind)),fit1=n=>[...(find(n).col||'')].every(k=>id.has(k));
  return L.find(n=>fit1(n)&&!seen.has(n))||L[0]||NAMES.find(n=>nameFits(n,kind))||'Sol Ring';
}
// the best name for a permanent: what its own rules do to the cards with that name
function nameWorth(p,c,kind){
  const fx=c.fx.filter(f=>f.flt==='nmd'||f.a.includes('nmd')),mine=new Set(p.bf.concat(p.cmd).map(i=>card(i).n));
  const own=fx.length>0&&fx.every(f=>f.op==='c'&&f.a[1]?.[0]==='-'),stops=fx.some(f=>f.op==='nca'||f.op==='acl'),spells=fx.some(f=>f.op!=='nca'&&f.op!=='acl');
  if(own)return guessName(p,kind);
  let best=null,top=0;
  for(const q of foes(p)){
    for(const i of [...q.cmd,...q.bf]){
      const n=card(i).n;if(mine.has(n)||i.vr==='fd'||!nameFits(n,kind))continue;
      const A=stops?(q.bf.includes(i)?abils(i):card(i).fx.filter(f=>/^[aL]/.test(f.tr))).filter(f=>f.op!=='M'&&f.op!=='at').length:0;
      const v=(A?2+val(i)+Math.min(3,A):0)+(spells&&i.cmd?(q.cmd.includes(i)?6:2)+val(i)*.5:0)+threat(q)*.01;
      if(v>top){top=v;best=n}
    }
  }
  return best||guessName(foes(p)[0],kind);
}
// as ~ enters
function chooseEntryName(p,i,c){
  const f=c.fx.find(f=>f.tr==='N'&&f.op==='cnm');
  if(!f||i.nmd)return;
  const kind=f.a[0]||'';let look=null;
  if(f.a[1]==='look'){
    const Q=foes(p),q=Q[rulePick(p,['nameLook',i.id,i.objectId],`${c.n}: look at whose hand?`,Q.map(q=>q.name),Math.max(0,Q.reduce((b,q,j)=>q.hand.length>Q[b].hand.length?j:b,0)),null,Q.map(q=>({p:q.i})))];
    if(q){look={seat:q.i,names:q.hand.map(h=>card(h).n).sort()};log(p.i,`${c.n}: ${vai(p)?p.name+' looks':'you look'} at the hand of ${nm(q)==='you'?'you':q.name}.`,q.i===HU?'bad':'q')}
  }
  // a computer player that has looked at a hand may name what it saw
  const seen=look&&p.ai?G.players[look.seat].hand.filter(h=>nameFits(card(h).n,kind)&&(!c.fx.some(f=>f.op==='nca'&&f.a[0]==='nmd')||card(h).fx.some(f=>f.tr[0]==='a'&&f.op!=='M'))).sort((x,y)=>val(y)-val(x))[0]:null;
  const best=seen&&!foes(p).some(q=>q.bf.some(x=>card(x).n===nameWorth(p,c,kind)))?card(seen).n:nameWorth(p,c,kind);
  i.nmd=askName(p,['cardName',i.id,i.objectId],`${c.n}: choose a ${nameKind(kind)}card name`,kind,best,look);
  G.an++;
  log(p.i,`${c.n}: ${vai(p)?p.name+' names':'you name'} ${i.nmd}.`,p.i!==HU?'bad':'');
}
// the abilities of a permanent with its chosen name put in
const NMV=new WeakMap(),NMD=/(^|[./])nmd(?=$|[./])/g;
function namedView(c,n){
  let M=NMV.get(c);if(!M)NMV.set(c,M=new Map());
  if(!M.has(n)){
    const w='nm_'+encodeURIComponent(n).replaceAll('.','%2E'),put1=x=>typeof x==='string'?x.replace(NMD,(_,s)=>s+w):x;
    M.set(n,c.fx.some(f=>f.flt?.includes('nmd')||f.a.some(x=>typeof x==='string'&&x.includes('nmd')))?{...c,fx:c.fx.map(f=>({...f,...(f.flt&&{flt:put1(f.flt)}),a:f.a.map(put1)}))}:c);
  }
  return M.get(n);
}
const hasName=(i,X)=>!!X.nm&&card(i).n===X.nm;
/* the effects after "choose a card name":
   nmc,KIND        choose the name
   xnn,WHO,N,MOD   search WHO's graveyard, hand and library for up to N (empty: all) cards with that name and exile them;
                   d: that player draws a card for each one from the hand, z: creates a 2/2 Zombie for each instead
   dnn,WHO,N       WHO reveals their hand and discards N (empty: all) cards with that name; N = 0: they only reveal it
   nrv,L           reveal the top card of your library;  nrv,R: a card at random from your hand
   nrv,T,N         target player reveals N cards at random from their hand and discards those with that name
   nrv,M           look for the name among the cards milled this way
   cns,N,l         exile the top N cards, then reveal until a card has the name: it goes to your hand, the others into exile;
                   l: lose 1 life for each card exiled
   tnn,N,REST      reveal the top N cards, those with the name go to your hand, the rest to REST (gy or ex)
   tnv,WHO         WHO reveals cards until one has the name; it goes on top, the others to the graveyard. Without one: shuffle */
function nameEffect(f,p,src,it,sn,X,N){
  const a=f.a,who=()=>whoP(a[0],p,f,it).filter(q=>q&&!q.dead),you=q=>nm(q)==='you';
  if(f.op==='nmc'){
    const kind=a[0]||'',rest=card(src).fx,q=foes(p)[0];
    const own=rest.some(g=>['cns','tnn'].includes(g.op)||g.op==='nrv'&&/[LR]/.test(g.a[0]));
    // the own library or hand: something that is still in it, which the player knows from the deck list
    const pool=own?(rest.some(g=>g.op==='nrv'&&g.a[0]==='R')?p.hand:[...p.lib,...p.hand]).filter(i=>nameFits(card(i).n,kind)):[];
    const count={};for(const i of pool)count[card(i).n]=(count[card(i).n]||0)+1;
    const mostly=Object.keys(count).sort((x,y)=>count[y]-count[x]||(x<y?-1:1))[0];
    X.nm=askName(p,['cardName',src.id,it.g,f.ax??0],`${sn}: choose a ${nameKind(kind)}card name`,kind,mostly||guessName(q,kind));
    X.nmh=0;
    log(p.i,`${sn}: ${vai(p)?p.name+' names':'you name'} ${X.nm}.`,p.i!==HU?'bad':'');
    return;
  }
  if(!X.nm)return;
  const reveal=(q,L)=>log(q.i,`${sn}: ${you(q)?'you reveal':q.name+' reveals'} ${L.length?group(L.map(i=>card(i).n)):'nothing'}.`,'q');
  if(f.op==='xnn'){
    for(const q of who()){
      const V=startSearch(p,sn,q===p),max=a[1]?N(a[1]):Infinity;
      const L=(V?['gy','hand','lib']:['gy','hand']).flatMap(z=>(z==='lib'?V.lookIn(q):q[z]).filter(i=>hasName(i,X))).slice(0,max),hand=L.filter(i=>q.hand.includes(i)).length;
      X.nmh=L.length;
      together(()=>{for(const i of L)move(i,'ex',{force:1})});
      shuffle(q.lib);
      log(p.i,`${sn}: ${L.length} ${X.nm} exiled from ${you(q)?'your':q.name+'’s'} graveyard, hand and library.`,q.i===HU&&p.i!==HU?'bad':'q');
      if(hand&&a[2]==='d')draw(q,hand);
      if(hand&&a[2]==='z')apply(parseFx(`S:O,${hand},{Zombie~2/2~B,Y`),q,src,undefined,{g:G.nid++});
    }
  }else if(f.op==='dnn'){
    for(const q of who()){
      reveal(q,q.hand);
      const L=q.hand.filter(i=>hasName(i,X));X.nmh=L.length;
      if(!discardBanned(q))for(const h of L.slice(0,a[1]?+a[1]:Infinity)){recordDiscard(X,h);log(p.i,`${sn}: ${card(h).n} is discarded.`,q.i===HU?'bad':'q');move(h,'gy')}
    }
  }else if(f.op==='nrv'){
    if(a[0]==='M')X.nmh=(X.ml||[]).map(id=>where(id)).filter(w=>w&&hasName(w.c,X)).length;
    else if(a[0]==='L'){const i=p.lib[0];X.nmh=0;if(i){reveal(p,[i]);X.nmh=+hasName(i,X)}}
    else for(const q of a[0]==='R'?[p]:who()){
      const L=[...q.hand],R=[];
      for(let k=a[0]==='R'?1:N(a[1]);k-->0&&L.length;)R.push(...L.splice(L.indexOf(pick(L)),1));
      reveal(q,R);
      const H1=R.filter(i=>hasName(i,X));X.nmh=H1.length;
      if(a[0]!=='R'&&!discardBanned(q))for(const h of H1){recordDiscard(X,h);log(p.i,`${sn}: ${card(h).n} is discarded.`,q.i===HU?'bad':'q');move(h,'gy')}
    }
  }else if(f.op==='cns'){
    const first=p.lib.slice(0,N(a[0])||0);
    for(const i of first)move(i,'ex',{force:1});
    const at=p.lib.findIndex(i=>hasName(i,X)),L=at<0?[...p.lib]:p.lib.slice(0,at),hit=at<0?null:p.lib[at];
    X.nmh=hit?1:0;
    log(p.i,`${sn}: ${hit?X.nm+' goes to '+(vai(p)?p.name+'’s':'your')+' hand':X.nm+' isn’t found'}, ${first.length+L.length} cards are exiled.`,p.i!==HU?'bad':'');
    for(const i of L)move(i,'ex',{force:1});
    if(hit)move(hit,'hand',{force:1});
    if(a[1]==='l'&&L.length+first.length)hurt(p,L.length+first.length,sn);
  }else if(f.op==='tnn'){
    const L=p.lib.slice(0,N(a[0])||0),H1=L.filter(i=>hasName(i,X));
    reveal(p,L);X.nmh=H1.length;
    for(const i of L)move(i,H1.includes(i)?'hand':a[1]||'gy',{force:1});
  }else if(f.op==='tnv'){
    for(const q of who()){
      const at=q.lib.findIndex(i=>hasName(i,X)),L=q.lib.slice(0,at<0?q.lib.length:at);
      X.nmh=at<0?0:1;
      log(q.i,`${sn}: ${at<0?X.nm+' isn’t in the library of '+(you(q)?'you':q.name):L.length+' cards go to '+(you(q)?'your':q.name+'’s')+' graveyard, '+X.nm+' stays on top'}.`,q.i===HU?'bad':'q');
      if(at<0)shuffle(q.lib);else for(const i of L)move(i,'gy',{force:1});
    }
  }
}
