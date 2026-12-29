// revealing cards from the top of libraries (requests 176 and 177)
/* ru,WHO,FILTER,COUNT,DEST,REST,MOD: WHO reveals cards from the top of the library until COUNT cards fit.
   WHO: a player code of whoP, T target player, To target opponent. FILTER may end in '~' and a comparison with the sacrificed
   card, the earlier target or the card of the event: ct shares a creature type, card shares a card type, gt / lt / le1
   higher, lower or at most one higher mana value.
   DEST: h hand, g graveyard, b battlefield, y battlefield under your control; t tapped, a attacking as well.
   REST: b bottom in a random order, g graveyard, s shuffled into the library, x exile. MOD may: you may do it. */
function revealFits(flt,p,ref){
  const [plain,rel]=flt.split('~');
  if(!rel)return i=>fit(i,plain,p);
  if(!ref)return()=>false;
  const words=t=>(t||'').split(' // ')[0].split(' ').filter(w=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(w));
  const kinds=t=>((t||'').split('Creature ')[1]||'').split(' ').filter(Boolean),had=kinds(ref.t),all1=had.length&&!!find(ref.n)?.chg;
  const test={
    ct:i=>{const T=ctyp(card(i));return T.length>0&&(T.includes('*')?had.length>0||all1:all1||T.some(t=>had.includes(t)))},
    card:i=>words(card(i).t).some(t=>words(ref.t).includes(t)),
    gt:i=>card(i).cmc>ref.mv,lt:i=>card(i).cmc<ref.mv,
  }[rel];
  return i=>fit(i,plain,p)&&test(i);
}
function revealUntil(f,p,src,X,it,N,sn){
  const [who='Y',flt='',count='',dest='h',rest='b',mod='']=f.a,want=count===''?1:N(count);
  if(!(want>0))return;
  if(mod==='may'&&rulePick(p,['reveal',src?.id,f.ax??0],sn+': reveal cards until you find one?',['Yes','No'],0)===1)return;
  const fits=revealFits(flt,p,it?.sac??X.tg??it?.subj),got=[];
  X.revealed=0;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const hits=[],others=[];
    for(const i of q.lib){(fits(i)?hits:others).push(i);if(hits.length>=want)break}
    X.revealed+=hits.length+others.length;
    const n=hits.length+others.length;
    log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${n} card${n===1?'':'s'}: ${hits.length?hits.map(i=>card(i).n).join(', '):'none fits'}.`,'q');
    if(rest==='g'||rest==='x')for(const i of others)move(i,rest==='g'?'gy':'ex',{force:1});
    if(rest==='b'){const L=new Set(others);q.lib=[...q.lib.filter(i=>!L.has(i)),...shuffle(others)]}
    for(const i of hits){
      if(dest==='h'){move(i,'hand');continue}
      if(dest==='g'){move(i,'gy');continue}
      const c=dest[0]==='y'?p:q,tap=/[ta]/.test(dest.slice(1)),x=move(i,'bf',{c:c.i,tap:tap?1:0});
      if(!x)continue;
      if(dest.includes('a')&&G.cb?.p===c.i){const d=it?.def??G.cb.atks[0]?.def;if(d!=null)G.cb.atks.push({id:x.id,def:d})}
      got.push(x);
    }
    if(rest==='s'){q.lib=shuffle([...q.lib]);log(q.i,`${vai(q)?q.name+' shuffles':'You shuffle'}.`,'q')}
  }
  for(const x of got)if(byId(x.id))etb(x);
}
/* xfc,WHO,FILTER,REST,COND,MODE (request 191): WHO exiles cards from the top of the library until one fits; you may cast
   it without paying its mana cost. WHO and FILTER as for ru. REST: b everything you didn't cast goes to the bottom in a
   random order, h the card goes to your hand if you don't cast it, s the library is shuffled with the rest; otherwise the
   cards stay in exile. COND: only if the mana value is at most N (leN) or less than N (ltN).
   MODE: empty now, t any time this turn, p this turn for its normal cost, w its owner may cast it, not you. */
function exileUntil(f,p,src,X,it,N,sn){
  const [who='Y',flt='',rest='',cnd='',mode='']=f.a,fits=revealFits(flt,p,it?.sac??it?.subj),hits=[];
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const L=[];let hit=null;
    for(const i of q.lib){L.push(i);if(fits(i)){hit=i;break}}
    if(!L.length)continue;
    log(q.i,`${sn}: ${vai(q)?q.name+' exiles':'You exile'} ${L.length} card${L.length===1?'':'s'}: ${hit?card(hit).n:'none fits'}.`,'q');
    const others=[];
    for(const i of L){const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w?.z==='ex'&&i!==hit)others.push(id)}
    hits.push({q,id:hit?.id,others});
  }
  for(const h of hits){
    const w=h.id!=null?where(h.id):null,r=mode==='w'?h.q:p;
    if(w?.z!=='ex')continue;
    const i=w.c,c=card(i),limit=cnd?N(cnd.slice(2)):0,ok=!c.land&&(!cnd||(cnd.startsWith('le')?c.cmc<=limit:c.cmc<limit));
    if(mode==='t'||mode==='p'){
      i.xp={p:r.i,t:G.turns,s:src.id,...(mode==='t'&&{fc:'0'})};
      log(r.i,`${sn}: ${c.n} can be ${c.land?'played':'cast'} this turn${mode==='t'?' without paying':''}.`,r.i!==HU?'bad':'good');continue}
    if(!ok)continue;
    const good=!K(c,'C','S').length&&pure(()=>spellScore(r,i))>0;
    if(rulePick(r,['castFree',src?.id,it?.g,i.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Yes','No'],good?0:1,null,[cardChoice(i),null])===0)freeCast(r,i);
  }
  for(const h of hits){
    const L=h.others.filter(id=>where(id)?.z==='ex'),left=mode!=='t'&&mode!=='p'&&h.id!=null&&where(h.id)?.z==='ex';
    if(rest==='h'&&left)move(where(h.id).c,'hand');
    if(rest!=='b'&&rest!=='s')continue;
    if(left)L.push(h.id);
    for(const id of shuffle(L))move(where(id).c,'lib',{force:1});
    if(rest==='s'){h.q.lib=shuffle([...h.q.lib]);log(h.q.i,`${vai(h.q)?h.q.name+' shuffles':'You shuffle'}.`,'q')}
  }
}
/* rva,WHO,THEN: each of those players reveals the top card of their library; it stays there. rv.FILTER counts the
   revealed cards that fit. THEN l: the player loses life equal to its mana value; h: and puts it into their hand. */
function revealTops(f,p,X,it,sn){
  const [who='A',then='']=f.a,L=whoP(who,p,f,it).filter(q=>!q.dead&&q.lib.length).map(q=>({q,i:q.lib[0]}));
  X.rv=L.map(x=>x.i.id);
  for(const {q,i} of L)log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${card(i).n}.`,'q');
  if(then.includes('l'))for(const {q,i} of L)hurt(q,card(i).cmc,sn,0,false,p.i);
  if(then.includes('h'))for(const {q,i} of L)if(q.lib.includes(i))move(i,'hand');
}
