// Casting spells without paying their mana costs (requests 407 to 413)
// ---- what every free cast goes through: freeCast (payments.js) asks freeOk and freeCosted here
// A rule that forbids the spell also holds for an effect that casts it: "can't cast noncreature spells", one spell each turn …
const freeOk=(p,i,copy)=>{const c=card(i);return !c.land&&!splitSecondActive()&&(copy||!forbid(p,c,i,1))&&!!freeWays(p,i).length&&(!freeTax(p,i)||!!planPay(p,parseCost(''+freeTax(p,i))))};
// what is left to pay: the commander tax and what makes spells cost more, minus what makes them cost less (CR 118.9d, 601.2f)
const freeTax=(p,i)=>{const {cost,extra}=costOf(p,i,'0');return Math.max(0,cost.g+extra-flashFee(p,i))};
// The additional costs of a spell have to be paid even then (CR 118.8d). The ways to pay one: [null] without such a cost.
function freeWays(p,i){
  const L=addL(card(i));
  if(!L)return [null];
  return L.filter(x=>x.vary||exOk(p,x,i.id)&&(!x.m||planPay(p,parseCost(x.m),freeTax(p,i))));
}
// What an alternative cost (e: its part that isn't mana) is paid together with: it takes the place of the mana cost only, so the
// additional cost stays (CR 118.9d). k: the way a person chose. null: it can't be paid. A card cast face down has no such text.
function altExtras(p,i,g,e,k){
  const L=!e&&g.a[1]!=='fd'&&addL(card(i));
  if(!L)return extras(e);
  if(k!=null&&!L[k])return null;
  const x=k!=null?L[k]:freeWays(p,i)[0];
  return x?.vary?extras(''):x||null;
}
// pays it and returns what cast expects as the payment; a person chooses the way and what is given up
function freeCosted(p,i){
  const tax=freeTax(p,i),L=freeWays(p,i).filter(x=>x&&!x.vary);
  if(tax){doPay(p,planPay(p,parseCost(''+tax)));log(p.i,`${card(i).n} still costs {${tax}}.`,'q')}
  if(!L.length)return {};
  const n=card(i).n,x=L[L.length>1?rulePick(p,['freeWay',i.id],`${n} — additional cost`,L.map(x=>x.m?'Pay '+x.m.replace(/(\d+|[A-Z])/g,'{$1}'):costWords(x)),0):0];
  if(x.m){doPay(p,planPay(p,parseCost(x.m)));return {}}
  const ask=(key,pool,k,word)=>{
    if(p.ai||pool.length<=k)return;
    const left=[...pool],got=[];
    for(let j=0;j<k;j++){const o=rulePick(p,['freeCost',i.id,key,j],`${n} — ${word}`,left.map(b=>card(b).n),0,null,left.map(cardChoice),`${n} — ${word}`);got.push(left.splice(o,1)[0].id)}
    return got;
  };
  const S=x.sac&&!x.sac.pair&&ask('S',sacPool(p,x.sac,null),x.sac.n,'sacrifice'),D=x.disc&&!x.drnd&&ask('D',p.hand.filter(h=>h.id!==i.id&&(!x.dfl||fit(h,x.dfl,p))),x.disc,'discard');
  return {ex:x,ch:{...(S&&{S}),...(D&&{D})}};
}
const costWords=x=>x.sac?'Sacrifice':x.disc?'Discard':x.life?`Pay ${x.life} life`:x.gyx?'Exile from your graveyard':x.rv?'Reveal a card':'Pay the other cost';
// would a computer player cast it right now?
// (removal has no score of its own: it is good as soon as an opponent has something it can hit)
const freeGood=(p,i)=>{
  const c=card(i);
  if(K(c,'C','S').length)return false;
  return pure(()=>spellScore(p,i)>0||!c.perm&&(['M','V'].some(o=>K(c,o,'S').length)||K(c,'K','S').some(f=>f.a[0].includes('f')&&f.a[1]?.[0]==='#'||bestTarget(p,f,{x:0,self:i}))));
};
const noteFree=(it,mv)=>{if(it){const X=cxo(it);X.cfn=(X.cfn||0)+1;X.cfm=mv}};
/* cfr,POOL,N,FILTER,REST,FLAGS,TOTAL (request 408): cast up to N spells (empty: any number) from POOL right now without paying.
   POOL, one letter or several: h your hand, g your graveyard, c your commanders in the command zone, x the cards this effect has
   exiled, m the cards it milled, d the cards it discarded, e cards you own in exile, t the top card of your library (everyone sees it), w the cards exiled with the source.
   FILTER: as for ru, also with ~card / ~lt / ~gt and ~le against the card of the event.
   REST, what happens to a card of x, m, d or t that wasn't cast (with N 0: only to those that fit FILTER): h into your hand, b to the bottom in a random order, g into the graveyard.
   FLAGS: c copies of them (the cards stay), e exiled afterwards instead of going to a graveyard, 1 one of each card type,
   H a creature cast this way has haste.
   TOTAL: the highest total mana value.
   Afterwards: amount cfn how many were cast, mvCast the mana value of the last one. */
function freePool(p,pool,X,it,src){
  const ids=L=>(L||[]).map(e=>where(e.id??e)).filter(Boolean),L=[];
  for(const k of pool){
    if(k==='h')L.push(...p.hand);
    if(k==='g')L.push(...p.gy);
    if(k==='c')L.push(...p.cmd.filter(i=>i.cmd));
    if(k==='e')L.push(...p.ex.filter(i=>i.o===p.i&&i.k!==HIDK));
    if(k==='x')L.push(...ids((X.xl||[]).map(e=>e.id)).filter(w=>w.z==='ex').map(w=>w.c));
    if(k==='m')L.push(...ids(X.ml).filter(w=>w.z==='gy').map(w=>w.c));
    if(k==='d')L.push(...ids((X.dc||[]).map(e=>e.id)).filter(w=>w.z==='gy').map(w=>w.c));
    if(k==='t'&&p.lib[0])L.push(p.lib[0]);
    if(k==='w')L.push(...exiledWith(src,'',p));
  }
  return L;
}
function freeFrom(f,p,src,X,it,N,sn){
  const [pool='h',count='',flt='',rest='',fl='',sum='']=f.a,most=count===''?Infinity:N(count),has=k=>fl.includes(k),hidden=pool.includes('h');
  const fits=revealFits(dynF(flt,p,it),p,it?.sac??X.countered??X.tg??it?.subj),tried=new Set(),kinds=new Set();
  let left=sum===''?Infinity:N(sum);
  const start=freePool(p,pool,X,it,src).filter(i=>count!=='0'||fits(i)).map(i=>i.id),top=pool.includes('t')?p.lib[0]:null;
  if(top)log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${card(top).n}.`,'q');
  X.cfn??=0;
  const type=c=>['Creature','Artifact','Enchantment','Planeswalker','Battle','Instant','Sorcery'].filter(t=>c.t.includes(t)&&!kinds.has(t));
  for(let n=0;n<most;n++){
    const L=start.map(id=>where(id)).filter(Boolean).map(w=>w.c).filter(i=>!tried.has(i.id)&&where(i.id).z!=='bf'&&fits(i)&&card(i).cmc<=left&&(!has('1')||type(card(i)).length)&&freeOk(p,i,has('c')))
      .sort((x,y)=>card(y).cmc-card(x).cmc);
    if(!L.length)break;
    let auto=L.findIndex(i=>freeGood(p,i));if(auto<0)auto=L.length;
    const o=rulePick(p,['castFrom',src?.id,it?.g,f.ax??0,n],`${sn}: cast a ${has('c')?'copy':'card'} without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null],hidden?`${sn}: cast a spell without paying?`:undefined);
    if(o>=L.length)break;
    const i=L[o],c=card(i);
    tried.add(i.id);
    if(!(has('c')?castCopy(p,i.k):freeCast(p,i,{...(has('e')?{ex:1}:where(i.id).z==='gy'&&{nx:1}),...(has('H')&&{sus:1})})))continue;
    left-=c.cmc;noteFree(it,c.cmc);
    if(has('1'))kinds.add(type(c)[0]);
  }
  if(!rest)return;
  const from=pool.includes('x')?'ex':pool.includes('t')?'lib':'gy',stay=start.map(id=>where(id)).filter(w=>w&&w.z===from).map(w=>w.c);
  if(rest==='b'&&from==='lib'){const S=new Set(stay);p.lib=[...p.lib.filter(i=>!S.has(i)),...stay];return}
  for(const i of shuffle([...stay]))move(i,rest==='h'?'hand':rest==='g'?'gy':'lib',{force:1});
}
/* cgc,WHO,FILTER,COUNT,COPIES (request 409): exile up to COUNT (all: every one) instant, sorcery … cards from a graveyard, copy each of them COPIES times;
   you may cast the copies without paying. WHO as for fg; R a player chosen at random, who chooses the card. */
function copyFromGraves(f,p,src,X,it,N,sn,L){
  const [who,flt='',count='1',copies='1']=f.a,ks=[];
  if(who==='R'){
    const q=pick(alive()),C=q.gy.filter(i=>fit(i,dynF(flt,p,it),q)).sort((x,y)=>card(x).cmc-card(y).cmc);
    log(p.i,`${sn}: ${q.i===HU&&!G.net?'you were':q.name+' was'} chosen at random.`,'q');
    L=C.length?[C[rulePick(q,['cgcPick',src?.id,it?.g],`${sn}: exile which card?`,C.map(i=>card(i).n),0,null,C.map(cardChoice))]]:[];
  }else if(count==='all')L=pool(f,p,it);
  else L=L.sort((x,y)=>p.ai?freeGood(p,y)-freeGood(p,x)||card(y).cmc-card(x).cmc:0).slice(0,N(count));
  X.did=L.length?1:0;
  for(const i of L){
    recordExile(X,i);X.exiledMV=card(i).cmc;
    log(p.i,`${sn} exiles ${card(i).n} and copies it.`,p.i!==HU?'bad':'');
    for(let k=N(copies);k-->0;)ks.push(i.k);
    move(i,'ex',{force:1});
  }
  for(let n=0;ks.length;n++){
    const C=ks.map(k=>({id:-1,k,o:p.i,c:p.i}));
    let auto=C.findIndex(i=>freeGood(p,i));if(auto<0)auto=C.length;
    const o=rulePick(p,['copyFrom',src?.id,it?.g,n],`${sn}: cast a copy without paying its mana cost?`,[...C.map(i=>card(i).n),'None'],auto,null,[...C.map(cardChoice),null]);
    if(o>=C.length)break;
    if(castCopy(p,ks[o]))noteFree(it,card(C[o]).cmc);
    ks.splice(o,1);
  }
}
/* fcp,FILTER,FLAGS (request 410): this turn you may cast spells from your hand that fit without paying. FLAGS 1: only one of them. */
function permitFree(f,p,it,sn){
  p.fcp=[...(p.fcp||[]).filter(e=>e.t===G.turns),{t:G.turns,f:dynF(f.a[0]||'',p,it),...((f.a[1]||'').includes('1')&&{one:1}),n:sn}];
  log(p.i,`${sn}: ${vai(p)?p.name:'you'} can cast ${f.a[0]?'some ':''}spells from the hand without paying this turn.`,p.i!==HU?'bad':'good');
}
// the free permission was used
function usePermit(p,k){const e=p.fcp?.[-2-k];if(e?.one)p.fcp=p.fcp.filter(x=>x!==e)}
/* hcf,WHO,FILTER,FLAGS,N (request 415): look at the hand of that player (T target player, To target opponent, X the one of the event) and cast
   a spell from it without paying. FLAGS: v they reveal it to everyone, c cast a copy of an instant or sorcery, the card stays.
   N: that player chooses N cards of it first. */
function castFromHandOf(f,p,src,it,N,sn){
  const [who,flt='',fl='',n='']=f.a;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead||!q.hand.length)continue;
    let L=[...q.hand];
    if(n!==''){
      const left=L.sort((x,y)=>hv(q,x)-hv(q,y)),got=[];
      for(let k=0;k<N(n)&&left.length;k++){const o=rulePick(q,['handFor',src?.id,it?.g,k],`${sn}: which card do you show?`,left.map(i=>card(i).n),0,null,left.map(cardChoice),`${sn}: choose a card`);got.push(left.splice(o,1)[0])}
      L=got;
    }
    if(fl.includes('v'))log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${group(L.map(i=>card(i).n))}.`,'q');
    const names=L.map(i=>card(i).n).sort(),C=L.filter(i=>!card(i).land&&(!flt||fit(i,dynF(flt,p,it),p))&&freeOk(p,i,fl.includes('c'))).sort((x,y)=>card(y).cmc-card(x).cmc);
    let auto=C.findIndex(i=>freeGood(p,i));if(auto<0)auto=C.length;
    const o=rulePick(p,['castTheirs',src?.id,it?.g],`${sn}: cast a card from the hand of ${q.name} without paying its mana cost?`,[...C.map(i=>card(i).n),'None'],auto,{seat:q.i,names},[...C.map(cardChoice),null]);
    if(o<C.length){const mv=card(C[o]).cmc;if(fl.includes('c')?castCopy(p,C[o].k):freeCast(p,C[o]))noteFree(it,mv)}
  }
}
/* nst,FILTER,RULE,FLAGS (request 416): the next spell that fits its player casts this turn has the rule RULE (an effect with @ for commas), as
   if it were printed on it: "has cascade" is dc@tm+-1@c. FLAGS: * every such spell, h only from the hand. */
function nextSpellRule(f,p,it,sn){
  const [flt='',rule,fl='']=f.a,e={t:G.turns,f:dynF(flt,p,it),r:rule.replaceAll('@',','),...(fl.includes('*')&&{all:1}),...(fl.includes('h')&&{h:1})};
  p.nst=[...(p.nst||[]).filter(x=>x.t===G.turns),e];
  log(p.i,`${sn}: ${e.all?'spells':'the next spell'} ${vai(p)?p.name+' casts':'you cast'} this turn ${e.all?'have':'has'} another ability.`,'q');
}
function spellRules(p,i,it,from,X){
  const L=p.nst.filter(e=>e.t===G.turns&&(!e.h||from==='hand')&&(!e.f||fit(i,e.f,p)));
  p.nst=p.nst.filter(e=>!L.includes(e)||e.all);
  for(const e of L)queue(p,{...it.c,bf:0},[pfx('cs:'+e.r)],X);
}
/* xut,WHO,TOTAL,FILTER: those players exile cards from the top of their library until their total mana value is TOTAL or more,
   or (FILTER) until one fits. What may be done with them comes after it (cfr,x …). */
function exileUpTo(f,p,src,X,it,N,sn){
  const [who='Y',sum='',flt='']=f.a,most=sum===''?Infinity:N(sum);
  for(const q of whoP(who,p,f,it)){
    if(!q||q.dead)continue;
    const names=[];let n=0;
    while(q.lib.length&&n<most){
      const i=q.lib[0],c=card(i),hit=flt&&fit(i,dynF(flt,p,it),p);
      names.push(c.n);n+=c.cmc;recordExile(X,i);X.exiledMV=c.cmc;
      move(i,'ex',{force:1});
      if(hit)break;
    }
    if(names.length)log(q.i,`${sn}: ${group(names)} in exile.`,'q');
  }
}
/* voi (request 417): choose a card an opponent owns that a rule like "instead exile it with a void counter on it" (N:Y) has exiled;
   you may play it this turn without paying. */
function playVoid(f,p,src,it,sn){
  const L=foes(p).flatMap(q=>q.ex.filter(i=>i.voi&&i.k!==HIDK)).sort((x,y)=>freeGood(p,y)-freeGood(p,x)||card(y).cmc-card(x).cmc);
  if(!L.length)return;
  const i=L[L.length>1?rulePick(p,['void',src?.id,it?.g],`${sn}: which card may you play?`,L.map(i=>card(i).n),0,null,L.map(cardChoice)):0];
  i.xp={p:p.i,t:G.turns,s:src.id,fc:'0'};
  log(p.i,`${sn}: ${vai(p)?p.name:'you'} may play ${card(i).n} this turn without paying.`,p.i!==HU?'bad':'');
}
/* hw[,N[,c]] (hideaway): you may play the cards exiled with the source without paying, N: only so many of them. c: cast, no lands.
   A land only while you could play one. */
function playHidden(f,p,src,it,sn){
  const [n='',how='']=f.a,tried=new Set();
  for(let k=n===''?99:+n;k-->0;){
    const L=p.ex.filter(i=>i.av===src.id&&!tried.has(i.id)&&(card(i).land?how!=='c'&&G.active===p.i&&p.land<landMax(p):freeOk(p,i)));
    if(!L.length)return;
    const good=i=>card(i).land||freeGood(p,i);
    let auto=L.findIndex(good);if(auto<0)auto=L.length;
    const o=rulePick(p,['hidden',src.id,it?.g,tried.size],`${sn}: play ${L.length>1?'an exiled card':card(L[0]).n} without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null]);
    if(o>=L.length)return;
    const i=L[o],mv=card(i).cmc;
    tried.add(i.id);
    if(!card(i).land){if(freeCast(p,i))noteFree(it,mv);continue}
    noteFree(it,0);playLand(p,i);
  }
}
// ---- rebound (request 411): N:rbd on the spell, N:rbg,FILTER on a permanent, rbs on the spell of the event
// (rbs,n: on the next instant or sorcery its player casts from the hand this turn)
function giveRebound(f,p,it,sn){
  if(f.a[0]==='n'){p.rbn=G.turns;log(p.i,`${sn}: the next instant or sorcery spell from the hand gains rebound.`,'q');return}
  const s=G.stack.find(s=>s.id===it?.sid);
  if(s&&!s.copy){s.rb=1;log(p.i,`${sn}: ${card(s.c).n} gains rebound.`,'q')}
}
const rebounds=(it,c)=>!c.perm&&!it.fb&&it.from==='hand'&&(!!it.rb||c.fx.some(f=>f.tr==='N'&&f.op==='rbd')||stat(G.players[it.p],'rbg').some(({f})=>fit(it.c,f.a[0],G.players[it.p])));
function rebound(p,i){
  delete i.rbd;
  log(p.i,`${card(i).n} rebounds.`,'q');
  if(freeOk(p,i)&&rulePick(p,['rebound',i.id],`${card(i).n}: cast it without paying its mana cost?`,['Cast it','Leave it in exile'],0,null,[cardChoice(i),null])===0)freeCast(p,i);
}
/* sxl,COUNTER (request 418): the spell of the event is exiled as it resolves instead of going to a graveyard; it is then "exiled with ~".
   COUNTER: a counter of that name lies on it (filter word xct_COUNTER). */
function exileAsResolves(f,src,it){
  const s=G.stack.find(s=>!s.trig&&!s.copy&&s.c?.id===it?.subj?.id),c=s&&card(s.c);
  if(s&&!c.perm)s.exw={id:src.id,o:src.objectId,...(f.a[0]&&{n:f.a[0]})};
}
// ---- cipher (request 412): S:cph as the last effect of the spell; the card is exiled and encoded on a creature (enc: its id and object)
function cipher(p,src,X,it,sn){
  if(it?.copy||it?.p==null)return;
  const L=p.bf.filter(i=>card(i).cr).sort((x,y)=>cipherWorth(p,y)-cipherWorth(p,x));
  if(!L.length)return;
  const o=rulePick(p,['cipher',src?.id,it.g],`${sn}: encode it on which creature?`,[...L.map(i=>card(i).n),'None'],0,null,[...L.map(cardChoice),null]);
  if(o>=L.length)return;
  X.spellZone='ex';X.enc={id:L[o].id,o:L[o].objectId??0};
  log(p.i,`${sn} is encoded on ${card(L[o]).n}.`,p.i!==HU?'bad':'');
}
const cipherWorth=(p,i)=>(has(i,'F')?3:0)+(card(i).kw.includes('5')||has(i,'u')?4:0)+(i.sick?0:1)+val(i)*.2+(pow(i)>0?2:-5);
function encodeCard(c,enc){
  const w=where(c.id);
  if(w?.z==='ex'){w.c.enc=enc;G.enc=1}
}
// the abilities a creature has from the cards encoded on it
const encodedRules=i=>!G.enc?[]:G.players.flatMap(q=>q.ex.filter(x=>x.enc?.id===i.id&&x.enc.o===(i.objectId??0)).map(x=>'h:ccy,'+x.id));
function castEncoded(f,p,src,it,sn){
  const w=where(+f.a[0]);
  if(w?.z!=='ex')return;
  const i=w.c;
  if(rulePick(p,['encoded',src?.id,it?.g,i.id],`${sn}: cast a copy of ${card(i).n} without paying its mana cost?`,['Cast the copy','No'],freeGood(p,i)?0:1,null,[cardChoice(i),null])===0&&castCopy(p,i.k))noteFree(it,card(i).cmc);
}
// ---- paradigm (request 413): N:pdg. The first spell with this name a player resolves is exiled; from then on that player may
// cast a copy of it at the beginning of each of their first main phases.
const paradigm=(c,it)=>!it.copy&&c.fx.some(f=>f.tr==='N'&&f.op==='pdg');
function beginParadigm(c,p){
  const w=where(c.id),n=card(c).n;
  if(w?.z!=='ex'||p.pdg?.includes(n))return;
  (p.pdg??=[]).push(n);w.c.pdg=p.i;
}
function paradigms(p){
  for(const i of[...p.ex])if(i.pdg===p.i&&i.k!==HIDK&&rulePick(p,['paradigm',i.id,G.turns],`${card(i).n}: cast a copy without paying its mana cost?`,['Cast a copy','No'],freeGood(p,i)?0:1,null,[cardChoice(i),null])===0)castCopy(p,i.k);
}
/* rpl,N (ripple, CR 702.60): reveal the top N cards, cast those with the name of the spell of the event for free, the rest goes to the bottom */
function ripple(f,p,src,it,N,sn){
  const n=it?.subj?.n,L=p.lib.slice(0,N(f.a[0]));
  if(!n||!L.length||rulePick(p,['ripple',src?.id,it?.g],`${sn}: ripple ${L.length}?`,['Reveal','No'],0)===1)return;
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${group(L.map(i=>card(i).n))}.`,'q');
  const ids=L.map(i=>i.id),same=id=>{const w=where(id);return w?.z==='lib'&&card(w.c).n===n?w.c:null};
  for(const id of ids){
    const i=same(id);
    if(i&&freeOk(p,i)&&rulePick(p,['rippleCast',src?.id,it?.g,id],`${sn}: cast ${n} without paying its mana cost?`,['Cast it','No'],freeGood(p,i)?0:1,null,[cardChoice(i),null])===0)freeCast(p,i);
  }
  const rest=new Set(ids),stay=p.lib.filter(i=>rest.has(i.id));
  p.lib=[...p.lib.filter(i=>!rest.has(i.id)),...stay];
}
/* plx: the cards this effect has exiled become plotted (request 414). Each owner may cast that card as a sorcery on a later turn for free.
   Trigger bpl on the card: "when ~ becomes plotted". */
function becomePlotted(X,sn){
  for(const e of X.xl||[]){
    const w=where(e.id);
    if(w?.z==='ex'&&!card(w.c).land)plotCard(G.players[w.c.o],w.c,sn);
  }
}
function plotCard(p,i,sn){
  i.xp={p:p.i,t:null,nt:G.turns,fc:'0',so:1};
  log(p.i,`${card(i).n} is plotted: it can be cast for free on a later turn.`,'q');
  queue(p,{...i,c:p.i},fl(i,'bpl'));
}
// what these effects are worth to a computer player. Two such cards can find each other (two Mizzix's Masteries in the
// graveyard): inside one of these looks, another one counts as a fixed value.
let freeLooks=0;
function freeWorth(p,f,it){
  const best=L=>{
    if(!L.length)return 0;
    if(freeLooks)return 1;
    freeLooks++;
    try{return Math.max(0,...L.map(i=>K(card(i),'C','S').length?0:spellScore(p,i)))*.8}finally{freeLooks--}
  };
  if(f.op==='cgc')return f.a[0]==='R'?1.5:best(pool(f,p,it||{}));
  if(f.op==='hcf')return 3;
  if(f.op==='hw'){const L=p.ex.filter(i=>i.av===(it?.c?.id??it?.id??it?.sid));return L.length?Math.max(...L.map(i=>card(i).land?1.5:0),best(L.filter(i=>!card(i).land))):0}
  if(f.op==='voi')return best(foes(p).flatMap(q=>q.ex.filter(i=>i.voi&&!card(i).land)));
  if(f.op==='cfr'){
    const k=f.a[0]||'h';
    if(/[xmdt]/.test(k))return 2.5;
    return best(freePool(p,k,{},it,it?.c).filter(i=>!card(i).land&&fit(i,dynF((f.a[2]||'').split('~')[0],p,it),p)));
  }
  return{fcp:p.hand.filter(i=>!card(i).land).length>1?6:2,ccy:2,cph:.5,rpl:.3,rbs:1,plx:1.5,nst:1.5,xut:1}[f.op];
}
/* dc,N[,c]: discover N, or with c (and as cs) cascade: exile cards until a nonland card with mana value N or less. You may cast it without
   paying; otherwise it goes to the hand (discover) or to the bottom with the others (cascade). dcm: its mana value. */
function discover(f,p,src,X,it,mv,sn){
  const casc=f.tr==='cs'||f.a[1]==='c',L=[];let hit=null;
  while(p.lib.length&&!hit){const i=p.lib.shift(),c=card(i);if(!c.land&&c.cmc<=mv)hit=i;else L.push(i)}
  p.lib.push(...shuffle(L));X.dcm=hit?card(hit).cmc:0;
  if(!hit)return;
  p.lib.unshift(hit);
  const c=card(hit);
  log(p.i,`${sn}: ${casc?'Cascade':'Discover'} ${casc?'':mv+' '}finds ${c.n}.`,p.i!==HU?'bad':'');
  move(hit,'ex',{force:1});
  const w=where(hit.id);
  if(w?.z!=='ex')return;
  if(freeOk(p,w.c)&&rulePick(p,['discover',src?.id,it?.g,hit.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Cast it',casc?'Put it on the bottom':'Put it into your hand'],freeGood(p,w.c)?0:1,null,[cardChoice(w.c),null])===0&&freeCast(p,w.c)){noteFree(it,c.cmc);return}
  const x=where(hit.id);
  if(x?.z==='ex')move(x.c,casc?'lib':'hand',{force:1});
}
