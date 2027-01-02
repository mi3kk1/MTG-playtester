// revealing cards from the top of libraries (requests 176 and 177)
/* ru,WHO,FILTER,COUNT,DEST,REST,MOD: WHO reveals cards from the top of the library until COUNT cards fit.
   WHO: a player code of whoP, T target player, To target opponent. FILTER may end in '~' and a comparison with the sacrificed
   card, the earlier target or the card of the event: ct shares a creature type, card shares a card type, gt / lt / le / eq
   higher, lower, at most the same or the same mana value.
   DEST: h hand, g graveyard, b battlefield, y battlefield under your control; t tapped, a attacking as well.
   sN exile with N time counters and suspend; with H after b or y you may put it onto the battlefield, otherwise into the
   hand, with B otherwise it stays with the rest.
   REST: b bottom in a random order, g graveyard, s shuffled into the library, x exile, h hand. MOD may: you may do it.
   Afterwards: revealed is the number of cards turned over, mvRevealed the mana value of those that fit. */
function revealFits(flt,p,ref){
  const [plain,rel,...more]=flt.split('~');
  if(more.length){const A=revealFits(plain+'~'+rel,p,ref),B=revealFits('~'+more.join('~'),p,ref);return i=>A(i)&&B(i)} // both: ~lt~card
  if(!rel)return i=>fit(i,plain,p);
  if(!ref)return()=>false;
  const words=t=>(t||'').split(' // ')[0].split(' ').filter(w=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(w));
  const kinds=t=>((t||'').split('Creature ')[1]||'').split(' ').filter(Boolean),had=kinds(ref.t),all1=had.length&&!!find(ref.n)?.chg;
  const test={
    ct:i=>{const T=ctyp(card(i));return T.length>0&&(T.includes('*')?had.length>0||all1:all1||T.some(t=>had.includes(t)))},
    card:i=>words(card(i).t).some(t=>words(ref.t).includes(t)),
    gt:i=>card(i).cmc>ref.mv,lt:i=>card(i).cmc<ref.mv,le:i=>card(i).cmc<=ref.mv,eq:i=>card(i).cmc===ref.mv,
  }[rel];
  return i=>fit(i,plain,p)&&test(i);
}
function revealUntil(f,p,src,X,it,N,sn){
  const [who='Y',flt='',count='',dest='h',rest='b',mod='']=f.a,want=count===''?1:N(count);
  if(!(want>0))return;
  if(mod==='may'&&rulePick(p,['reveal',src?.id,f.ax??0],sn+': reveal cards until you find one?',['Yes','No'],0)===1)return;
  const fits=revealFits(dynF(flt,p,it),p,it?.sac??X.tg??it?.subj),got=[];
  X.revealed=0;X.revealedMV=0;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const hits=[],others=[];
    for(const i of q.lib){(fits(i)?hits:others).push(i);if(hits.length>=want)break}
    X.revealed+=hits.length+others.length;
    const n=hits.length+others.length;
    log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${n} card${n===1?'':'s'}: ${hits.length?hits.map(i=>card(i).n).join(', '):'none fits'}.`,'q');
    X.revealedMV+=hits.reduce((s,i)=>s+card(i).cmc,0);
    // "you may put that card onto the battlefield"
    const no=/[HB]/.test(dest)?hits.filter(i=>rulePick(p,['revealPut',src?.id,it?.g,i.id],`${sn}: ${card(i).n}`,['Put it onto the battlefield',dest.includes('H')?'Put it into your hand':'Leave it with the rest'],p.ai&&card(i).aura&&!auraHost(p,i)?1:0,null,[cardChoice(i),cardChoice(i)])===1):[];
    if(dest.includes('B'))for(const i of no){hits.splice(hits.indexOf(i),1);others.push(i)}
    if(rest==='g'||rest==='x'||rest==='h')for(const i of others)move(i,{g:'gy',x:'ex',h:'hand'}[rest],{force:1});
    if(rest==='b'){const L=new Set(others);q.lib=[...q.lib.filter(i=>!L.has(i)),...shuffle(others)]}
    for(const i of hits){
      if(dest==='h'||dest.includes('H')&&no.includes(i)){move(i,'hand');continue}
      if(dest[0]==='s'){move(i,'ex',{force:1});suspendCard(i,+dest.slice(1),sn);continue}
      if(dest==='g'){move(i,'gy');continue}
      const c=dest[0]==='y'?p:q,tap=/[ta]/.test(dest.slice(1)),x=move(i,'bf',{c:c.i,tap:tap?1:0});
      if(!x)continue;
      if(dest.includes('a'))joinAttack(c,[x],it,src);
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
   MODE: empty now, t any time this turn, p this turn for its normal cost, w its owner may cast it, not you, l now for life and e now for
   energy equal to its mana value, q nobody casts it (the next effect uses the cards exiled this way, xl). NUMBER: so many cards that fit. */
function exileUntil(f,p,src,X,it,N,sn){
  const [who='Y',flt='',rest='',cnd='',mode='',number='1']=f.a,fits=revealFits(dynF(flt,p,it),p,it?.sac??it?.subj),hits=[],want=N(number);
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const L=[];let hit=null,left=want;
    for(const i of q.lib){L.push(i);if(fits(i)){hit=i;if(--left<=0)break}}
    if(!L.length)continue;
    log(q.i,`${sn}: ${vai(q)?q.name+' exiles':'You exile'} ${L.length} card${L.length===1?'':'s'}: ${hit?card(hit).n:'none fits'}.`,'q');
    const others=[];
    for(const i of L){const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w?.z!=='ex')continue;if(mode==='q')recordExile(X,w.c);if(i!==hit)others.push(id)}
    if(hit)X.exiledMV=card(hit).cmc;
    hits.push({q,id:hit?.id,others});
  }
  for(const h of hits){
    const w=h.id!=null?where(h.id):null,r=mode==='w'?h.q:p;
    if(w?.z!=='ex'||mode==='q')continue;
    const i=w.c,c=card(i),limit=cnd?N(cnd.slice(2)):0,ok=!c.land&&(!cnd||(cnd.startsWith('le')?c.cmc<=limit:c.cmc<limit));
    if(mode==='t'||mode==='p'){
      i.xp={p:r.i,t:G.turns,s:src.id,...(mode==='t'&&{fc:'0'})};
      log(r.i,`${sn}: ${c.n} can be ${c.land?'played':'cast'} this turn${mode==='t'?' without paying':''}.`,r.i!==HU?'bad':'good');continue}
    if(!ok||mode==='l'&&!canPayLife(r,c.cmc)||mode==='e'&&(r.pm?.energy||0)<c.cmc)continue;
    const good=!K(c,'C','S').length&&pure(()=>spellScore(r,i))>0&&!(mode==='l'&&r.life-c.cmc<8);
    const price=mode==='l'?`for ${c.cmc} life`:mode==='e'?`for ${c.cmc} energy`:'without paying its mana cost';
    if(rulePick(r,['castFree',src?.id,it?.g,i.id],`${sn}: cast ${c.n} ${price}?`,['Yes','No'],good?0:1,null,[cardChoice(i),null])===0&&freeCast(r,i)){
      noteFree(it,c.cmc);
      if(c.cmc&&mode==='l')hurt(r,c.cmc,sn);
      if(mode==='e')r.pm.energy-=c.cmc;
    }
  }
  for(const h of hits){
    const L=h.others.filter(id=>where(id)?.z==='ex'),left=!['t','p','q'].includes(mode)&&h.id!=null&&where(h.id)?.z==='ex';
    if(rest==='h'&&left)move(where(h.id).c,'hand');
    if(rest!=='b'&&rest!=='s')continue;
    if(left)L.push(h.id);
    for(const id of shuffle(L))move(where(id).c,'lib',{force:1});
    if(rest==='s'){h.q.lib=shuffle([...h.q.lib]);log(h.q.i,`${vai(h.q)?h.q.name+' shuffles':'You shuffle'}.`,'q')}
  }
}
/* xpl,WHO,N,PICK,FILTER,UNTIL,OPTS,COND (requests 193, 473): the top N cards of WHO's library go to exile and you may play them.
   PICK: empty all of them; cK exile all, then choose K of them; kK and a letter: look at them, exile K that fit FILTER
   (k0K: up to K), the others go to the bottom in a random order (b) or to the graveyard (g); r: N random cards of the library that fit
   FILTER instead of the top ones.
   FILTER: only a spell of that kind may be cast, no land; empty: any card may be played.
   UNTIL: 0 this turn, n end of your next turn, z your next end step, u your next turn begins, d only during your next turn,
   w as long as you control the source, b as long as the source is on the battlefield, * as long as they stay in exile,
   c only right now, without paying, C only right now for its costs, m until the end of combat on your next turn, r until the source exiles
   another card this way.
   COND (as in ?COND, about the source): the cards can be played only while it holds.
   OPTS: a mana of any type, a digit: only so many of them, P their owner may play them (R too, but the time counts for you), f without paying, l pay life equal to the mana value instead, d face down (only you may look at them), o only one of them, s shuffle first,
   q no permission (another effect gives it), x with kK: any card may be exiled, FILTER only says what may be cast, n with d: nobody may look at them. */
function playWindow(p,code){
  let k=1;
  for(let s=nextP(orderSeat());s!==p.i&&k<=G.players.length;s=nextP(s))k++;
  const next=G.turns+k;
  return code==='*'?{t:null}:code==='r'?{t:null,rr:1}:code==='m'?{t:next,ce:1}:code==='n'?{t:next}:code==='z'?{t:G.turns+turnsToEnd(p),ue:1}:code==='u'?{t:next-1,u:1}:code==='d'?{t:next,nt:next-1}:code==='w'?{t:null,ws:1}:code==='b'?{t:null,ws:2}:{t:G.turns};
}
// one of a group was played: the others stay in exile (on: so many of them may still be played)
function clearOne(k){for(const q of G.players)for(const h of q.ex)if(h.xp?.one===k){if(h.xp.on>1)h.xp.on--;else delete h.xp}}
const WINDOW_T={n:'until the end of your next turn',z:'until your next end step',u:'until your next turn',d:'during your next turn',w:'as long as you control the source',b:'as long as the source stays on the battlefield','*':'as long as it stays in exile',m:'until the end of combat on your next turn',r:'until another card is exiled this way'};
function exilePlay(f,p,src,X,it,N,sn){
  const [who='Y',count='1',pick='',flt='',until='0',opts='',cnd='']=f.a,want=N(count);
  if(!(want>0))return;
  const has=o=>opts.includes(o),most1=+(/\d/.exec(opts)?.[0]||(has('o')?1:0)),group1=most1?G.nid++:null,own=has('P')||has('R'),down=has('d'),me=vai(p)?p.name:'You';
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    if(has('s'))q.lib=shuffle([...q.lib]);
    const random=pick==='r',top=random?shuffle(q.lib.filter(i=>!flt||fit(i,dynF(flt,p,it),p))).slice(0,want):q.lib.slice(0,want),K1=pick&&!random?+pick.slice(1).replace(/\D+$/,''):0,look=pick[0]==='k',most=pick.startsWith('k0');
    if(!top.length)continue;
    const r=own?q:p,fits=i=>random||!flt||!card(i).land&&fit(i,flt,p),got=[],worth=i=>card(i).land?1:2+card(i).cmc;
    const choose=L=>{
      let left=[...L].sort((x,y)=>worth(y)-worth(x));
      for(let n=0;n<K1&&left.length;n++){
        const names=left.map(i=>card(i).n),may=look&&most,o=rulePick(p,['exilePlay',src?.id,it?.g,q.i,n],`${sn}: which card ${look?'do you exile':'may you play'}?`,may?[...names,'None']:names,0,null,may?[...left.map(cardChoice),null]:left.map(cardChoice),`${sn}: choose a card`);
        if(o>=left.length)break;
        got.push(left[o]);left.splice(o,1);
      }
    };
    if(look)choose(flt==='nonLand'&&!most||has('x')?top:top.filter(fits)); // "exile one of them … you may cast it": it can be a land
    const out=(look?got:top).map(i=>i.id),rest=look?top.filter(i=>!got.includes(i)):[];
    if(top.length&&out.length)X.exiledMV=card(where(out[0]).c).cmc;
    for(const id of out)move(where(id).c,'ex',{force:1});
    if(pick.endsWith('g'))for(const i of rest)move(i,'gy',{force:1});
    else if(rest.length){const L=new Set(rest);q.lib=[...q.lib.filter(i=>!L.has(i)),...shuffle(rest)]}
    const there=out.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c);
    if(!there.length)continue;
    for(const i of there)recordExile(X,i); // "for each red card exiled this way"
    if(until==='r')for(const o of G.players)for(const h of o.ex)if(h.xp?.rr&&h.xp.s===src.id)delete h.xp;
    if(until==='C'){castThere(p,there.filter(i=>!card(i).land&&fits(i)),src,it,sn,has('a')?'kpy':'kp',most1||Infinity);continue}
    if(until==='c'){for(const i of there){i.av=src.id;const c=card(i),good=freeGood(p,i);if(!c.land&&rulePick(p,['castFree',src?.id,it?.g,i.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Yes','No'],good?0:1,null,[cardChoice(i),null])===0)freeCast(p,i)}continue}
    got.length=0;if(!look&&K1)choose(there);else got.push(...there);
    for(const i of there){
      i.av=src.id;
      if(down)i.fdx=has('n')?-1:p.i;
      if(!has('q')&&got.includes(i))i.xp={p:r.i,s:src.id,...playWindow(has('P')?q:p,until),...(has('a')&&{any:1}),...((has('f')||has('l'))&&{fc:'0'}),...(has('l')&&{pl:1}),...(flt&&!random&&{flt}),...(group1!=null&&{one:group1}),...(most1>1&&{on:most1}),...(cnd&&{cnd,k:src.k,...(src.objectId!=null&&{so1:src.objectId})})};
    }
    // face down: the line may not tell the others whether it is a card that can be cast
    const names=down?`${there.length} card${there.length===1?'':'s'} face down`:group(there.map(i=>card(i).n)),free=down?got:got.filter(fits),many=free.length>1;
    const what=down?(many?'them':'it'):most1&&free.length>most1?most1>1?`${most1} of them`:'one of them':free.length<there.length?group(free.map(i=>card(i).n)):many?'them':'it';
    const may=free.length&&!has('q')?`; ${vai(r)?r.name:'you'} may ${flt?'cast':'play'} ${what}${down&&flt?` if ${many?'they are':'it is a'} spell${many?'s':''}`:''} (${cnd?'under a condition':until==='0'?'this turn':WINDOW_T[until]})`:'';
    log(p.i,`${sn}: ${names} in exile${q===p?'':` from ${q.i===HU?'your library':'the library of '+q.name}`}${may}.`,q!==p&&q.i===HU?'bad':'');
  }
}
// the player may cast up to `most` of those exiled cards right now for their costs (F as for castNow: y mana of any type)
function castThere(p,L,src,it,sn,F,most){
  cxo(it).cfn??=0;
  let left=L.map(i=>i.id);
  for(let n=0;n<most;n++){
    const C=left.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c).filter(i=>castable(p,i,{a:['','','',F]})&&(!p.ai||castWorth(p,i,F)>0));
    if(!C.length)break;
    const worth=C.map(i=>castWorth(p,i,F)),best=worth.indexOf(Math.max(...worth));
    const o=rulePick(p,['castPaid',src?.id,it?.g,n],`${sn}: cast a card now for its costs?`,[...C.map(i=>card(i).n),'None'],worth[best]>0?best:C.length,null,[...C.map(cardChoice),null]);
    if(o>=C.length)break;
    const mv=card(C[o]).cmc;left=left.filter(id=>id!==C[o].id);
    if(castNow(p,C[o],F))noteFree(it,mv);
  }
}
/* xcn,WHO,N,FILTER,K,COND,REST (request 194): the top N cards of WHO's library go to exile; you may cast K of them that fit
   (empty: any number) right away without paying. COND: mana value at most N (leN) or less (ltN). REST for what wasn't cast:
   b bottom in a random order, g graveyard, h your hand; otherwise it stays in exile. s before WHO: shuffle first. */
function exileCastNow(f,p,src,X,it,N,sn){
  const [who0='Y',count='1',flt='',k='',cnd='',rest='']=f.a,mix=who0[0]==='s',who=mix?who0.slice(1)||'Y':who0,want=N(count),most=k===''?Infinity:+k,limit=cnd?N(cnd.slice(2)):0,ids=[],tried=new Set();
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    if(mix)q.lib=shuffle([...q.lib]);
    const L=q.lib.slice(0,Math.max(0,want||0)).map(i=>i.id),names=L.map(id=>card(where(id).c).n);
    if(L.length)log(q.i,`${sn}: ${group(names)} in exile.`,'q');
    for(const id of L){move(where(id).c,'ex',{force:1});if(where(id)?.z==='ex')ids.push(id)}
  }
  const open=()=>ids.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c),ok=i=>{const c=card(i);return!c.land&&!tried.has(i.id)&&(!flt||fit(i,flt,p))&&(!cnd||(cnd.startsWith('le')?c.cmc<=limit:c.cmc<limit))};
  castFromExile(p,ids,src,it,sn,ok,most,tried);
  if(rest)for(const i of shuffle(open()))move(i,rest==='g'?'gy':rest==='h'?'hand':'lib',{force:1});
}
// the player may cast those exiled cards (at most `most` of them that are ok) right now without paying
function castFromExile(p,ids,src,it,sn,ok=i=>!card(i).land&&!tried.has(i.id),most=Infinity,tried=new Set()){
  const open=()=>ids.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c);
  for(let n=0;n<most;n++){
    const L=open().filter(ok).sort((x,y)=>card(y).cmc-card(x).cmc);
    if(!L.length)break;
    let auto=L.findIndex(i=>freeGood(p,i));if(auto<0)auto=L.length;
    const o=rulePick(p,['castNow',src?.id,it?.g,n],`${sn}: cast a card without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null]);
    if(o>=L.length)break;
    const mv=card(L[o]).cmc;if(freeCast(p,L[o]))noteFree(it,mv);
    tried.add(L[o].id);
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
