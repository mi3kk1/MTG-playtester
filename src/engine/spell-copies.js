// ---------- Copies of spells, costs that copy them, playing from the top of the library (requests 468 to 472) ----------
/* cs,WHICH,N,FILTER,WHO,MODS,AFTER: copy a spell on the stack; whoever copies it may choose new targets.
   WHICH: nothing an instant or sorcery of yours, a anybody's, O an opponent's, p a permanent spell of yours, y any spell of yours,
   ya anybody's, n one of yours that wasn't cast, q an instant or sorcery that targets you, e the spell of the event.
   WHO copies: you, c its controller, o each other player than its controller, o? each of them who wants to.
   MODS, joined with +: what copyExcept knows (nl not legendary, pt:1/1, t:Spirit …), hst haste, eos sacrificed at the next end step.
   AFTER: hand, the original then returns to its owner's hand. */
const copyWays={'':s=>!card(s.c).perm,a:s=>!card(s.c).perm,O:(s,p)=>s.p!==p.i&&!card(s.c).perm,p:s=>card(s.c).perm,y:()=>true,ya:()=>true,
  n:s=>!!s.copy&&!s.prepareCast,q:(s,p)=>!card(s.c).perm&&(s.fx||[]).some(f=>f.tf===p.i||f.tgs?.includes('p'+p.i))};
const copyable=(p,w,flt)=>[...G.stack].reverse().filter(s=>(s.p===p.i||['a','ya','O','q'].includes(w))&&!s.trig&&!s.ab&&s.ctr==null&&!csNur(card(s.c))&&
  !cantCopySpell(s)&&(copyWays[w]||copyWays[''])(s,p)&&(!flt||spellFits(s,flt,p)));
// a spell on the stack and a filter; its mana value includes X
const spellFits=(s,flt,p)=>{const c=card(s.c);return costHit(c.c?.x&&s.x?{...c,cmc:c.cmc+s.x*c.c.x}:c,flt,p,s.c)};
// Twinning Staff: N:cpl, one more copy whenever you would copy a spell
// N:ucp: this spell can't be copied; every way to copy a spell asks
const cantCopySpell=s=>!s.trig&&card(s.c).fx.some(f=>f.tr==='N'&&f.op==='ucp');
const copyCount=(p,n)=>n>0?n+stat(p,'cpl').length:0;
const eventSpell=it=>G.stack.find(s=>!s.trig&&s.c?.id===it?.subj?.id)||it?.lastSpell;
const isCopyOf=op=>op==='spc'||op==='cs'||op==='dm';
/* One copy of the spell y for the player q. A copy wasn't cast, isn't a commander and remembers nothing of the payment. */
function makeSpellCopy(q,y,mods=''){
  const z=structuredClone(y),own=q.i===y.p;
  Object.assign(z,{id:G.nid++,p:q.i,copy:1,sh:1,c:{...z.c,id:G.nid++,c:q.i,o:q.i,objectId:nextObject()}});
  z.g=z.id;
  for(const k of ['spent','wardFailed','ok','okh','hold','mw','mwe','fb','returnTo','prepareCast','rb','exw','rider'])delete z[k];
  const ex=mods.split('+').filter(m=>m&&!/^(?:hst|eos)$/.test(m)).join('+');
  if(ex){z.cex=ex;copyExcept(z.c,ex,z)}
  if(/(?:^|\+)hst/.test(mods))z.hasty=1;
  if(/(?:^|\+)eos/.test(mods))z.eosac=1;
  G.stack.push(z);
  // shares that were divided and targets that set the price stay; the computer aims its copy anew
  if(!z.divided&&!z.priced){
    if(q.ai){finishCast(q,z);if(own)keepAim(q,y,z);otherAim(q,z)}
    else{
      // without what a person said when casting it, the targets were a computer's: this player starts anew
      if(!own&&!y.ann)delete z.fx;
      announceCopy(q,z);
    }
  }
  spellCopied(q,z);
  return z;
}
// where the computer finds nothing better, a copy keeps the target of the spell
function keepAim(q,y,z){
  let kept=0;
  for(const [n,f] of (z.fx||[]).entries()){
    const g=y.fx?.[n];
    if(g?.op!==f.op||f.tf!=null||f.tgs||f.tg>=0||!(g.tg>=0)||!couldTarget(q,z,f,byId(g.tg)))continue;
    f.tg=g.tg;kept=1;
  }
  if(kept)bindTargets(z);
}
// the computer doesn't aim every copy at the permanent that another one removes already
function otherAim(q,z){
  const taken=new Set(G.stack.filter(s=>s!==z&&s.p===q.i&&s.c.k===z.c.k).flatMap(targetsOf));
  let moved=0;
  for(const f of z.fx||[]){
    if(f.op!=='K'||f.tg==null||!taken.has(f.tg))continue;
    const n=f.a[1]?.[0]==='#'?numAI(f.a[1].slice(1),q,z):null,falls=i=>n==null||card(i).cr&&!has(i,'I')&&n>=tou(i)-(i.dmg||0);
    const L=all().filter(i=>!taken.has(i.id)&&i.c!==q.i&&falls(i)&&couldTarget(q,z,f,i)).sort((a,b)=>val(b)-val(a))[0];
    if(L){f.tg=L.id;moved=1}
  }
  if(moved)bindTargets(z);
}
// "whenever you copy a spell": trigger xcp=FILTER (xcpO: an opponent does), after magecraft
function spellCopied(q,z){
  const c=card(z.c);
  mgc(q,c);
  for(const o of alive())for(const s of withEm(o)){
    const L=fl(s,o===q?'xcp':'xcpO').filter(f=>spellFits(z,f.flt,q));
    if(L.length)queue(o,s,L,{xc:q.i,subj:{id:z.c.id,c:q.i,n:c.n,mv:c.cmc+(z.x||0)*(c.c?.x||0),t:c.t,p:+c.p||0,q:+c.q||0}});
  }
}
function copySpells(f,p,src,it,sn,N){
  const [w0='',n='',flt='',who='',mods='',after='']=f.a,w=!w0&&/^c[2A]?$/.test(f.tr)&&eventSpell(it)?'e':w0; // in a cast trigger it is always that spell
  const F=dynF(flt,p,it);
  let y;
  if(w==='e'){y=eventSpell(it);if(y&&F&&!spellFits(y,F,p))y=null}
  else{
    const L=copyable(p,w,F);
    y=L.length<2||p.ai?L[0]:L[rulePick(p,['copySpell',src.id,L.map(s=>s.id)],sn+' — which spell do you copy?',L.map(s=>`${card(s.c).n} (${G.players[s.p].name})`+(s.x?`, X = ${s.x}`:'')))];
  }
  if(!y||cantCopySpell(y)){log(p.i,`${sn}: there is no spell to copy.`,'q');return 0}
  const name=card(y.c).n,k=n===''?1:n==='emx'?src.x||0:N(n);
  const Q=who[0]==='c'?[G.players[y.p]]:who[0]==='o'?apnapSeats(y.p).map(i=>G.players[i]).filter(q=>q.i!==y.p):[p];
  let made=0;
  for(const q of Q){
    if(!q||q.dead)continue;
    if(who==='o?'&&rulePick(q,['copyToo',src.id,it.g,q.i],`${sn}: copy ${name}?`,['Copy it','No'],0)===1)continue;
    for(let j=copyCount(q,k);j-->0;){makeSpellCopy(q,y,mods);made++}
    if(k>0)log(q.i,(who?`${sn}: ${vai(q)||G.net?q.name+' copies':'you copy'} `:`${sn} copies `)+`${name}${k>1?` ${k} times`:''}.`,q.i!==HU&&q.i!==p.i?'bad':'q');
  }
  const at=after==='hand'?G.stack.indexOf(y):-1;
  if(at>=0){
    G.stack.splice(at,1);
    log(p.i,`${sn}: ${name} returns to its owner’s hand.`,y.p===HU&&p.i!==HU?'bad':'');
    if(!y.copy)toZone(y.c,y.fb?'ex':'hand');
  }
  return made;
}
// what can copy a spell on the stack right now: cards in hand with flash speed and activated abilities ("copy target … spell")
function copySources(p){
  const own=f=>f.op==='cs'&&f.a[0]!=='e';
  return [
    ...p.hand.flatMap(i=>{const c=card(i);return c.inst||c.kw.includes('f')?c.fx.filter(f=>(f.tr==='S'||f.tr==='e'&&c.perm)&&own(f)).map(f=>({i,f,hand:1})):[]}),
    ...[...p.bf,...openAb(p)].filter(i=>card(i).fx.some(f=>f.tr[0]==='a'&&own(f))).flatMap(i=>abilsFor(p,i).filter(f=>f.tr[0]==='a'&&own(f)).map(f=>({i,f}))),
    ...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&own(f))).flatMap(i=>gyAb(i).filter(f=>f.tr[0]==='g'&&own(f)).map(f=>({i,f})))
  ];
}
// the payment with which this source can copy the spell it; a filter with X asks for X = its mana value
function canCopy(p,it,{i,f,hand}){
  const flt=f.a[2]||'',x=/#x/.test(flt)?card(it.c).cmc+(it.x||0)*(card(it.c).c?.x||0):undefined;
  if(!copyable(p,f.a[0]||'',flt?dynF(flt,p,{id:i.id,x}):'').includes(it)||f.cnd&&!cond(f.cnd,p,i))return null;
  return hand?canCast(p,i):abil(p,i,f,x==null?{}:{x});
}
const copyChance=(p,it)=>copySources(p).some(s=>!!canCopy(p,it,s));
// the computer copies its own spell, if that is worth a card or a cost
function aiKopie(it){
  const q=G.players[it.p],c=card(it.c);
  if(!q.ai||q.dead||it.trig||it.copy||it.ctr!=null||csNur(c)||imp(it)<3)return false;
  for(const s of copySources(q)){
    if(s.f.m||s.hand&&s.f.tr==='S'&&!csNur(card(s.i))||spellCopyWorth(q,s.f,{id:s.i.id,x:c.cmc})<1.2)continue;
    const a=canCopy(q,it,s);
    if(!a||s.f.a[5]==='hand')continue; // Narset's Reversal is for the spells of the others
    if(s.hand){cast(q,s.i,{pay:a,x:0});return true}
    const src=abilitySource(s.i,a),F=(s.f.tr[0]==='g'?gyAb(s.i):abilsFor(q,s.i)).filter(f=>f.tr===s.f.tr),n=G.nid++;
    log(q.i,`${q.name} activates ${card(src).n}.`);
    const sac=payAbil(q,s.i,a),h={sac,g:n,x:a.x,activated:true};
    if(a.dc)(G.cx??={})[n]={dc:a.dc};
    queue(q,src,F,h);abilityUsed(q,src,F,h);
    return true;
  }
  return false;
}
// what a copy is worth to a computer player
function spellCopyWorth(p,f,it){
  const [w0='',n='',flt='',who='',mods='']=f.a,w=!w0&&/^c[2A]?$/.test(f.tr)&&eventSpell(it)?'e':w0;
  const y=w==='e'?eventSpell(it):copyable(p,w,flt?dynF(flt,p,it):'')[0];
  if(!y)return 0;
  const c=card(y.c),k=n===''||n==='emx'?1:Math.min(5,numAI(n,p,it)||0);
  const one=c.perm?(/Legendary/.test(c.t)&&!/(?:^|\+)nl/.test(mods)?0:/(?:^|\+)eos/.test(mods)?.5:1)*val(y.c):Math.max(.5,imp(y)*.6);
  return (who==='c'?y.p===p.i?1:-1:who[0]==='o'?-.5*foes(p).length:1)*k*one;
}
function spreadWorth(p,f,it){
  const s=eventSpell(it),T=s&&[...new Set(targetsOf(s))];
  if(!s||T.length!==1)return 0;
  if(f.a[1]!=='S')return 1;
  const i=byId(it?.id),L=s.fx.filter(g=>g.tg===T[0]||g.tgs?.includes(T[0]));
  return i?L.reduce((v,g)=>v+fxScore(p,{...g,tg:i.id,tgs:null},{...s,id:s.c.id}),0):0;
}
/* spc,OTHERS,WHO,PRICE: the spell of the event targets one object only; a copy of it for each other permanent that fits OTHERS
   (Creature without it) and that it could target. WHO: nothing your permanents, A everybody's, P those of the player who cast it,
   who then makes the copies (PA everybody's); O an opponent's other than that of the first target; S this permanent itself, one copy.
   PRICE: 1 only one of them, chosen by the one who copies; a cost in mana: any number of them, this much for each. */
function copyForOthers(f,p,src,it,sn){
  const s=eventSpell(it);
  if(!s)return;
  const T=[...new Set(targetsOf(s))],[flt='Creature',who='',price='']=f.a;
  if(T.length!==1||typeof T[0]!=='number')return;
  const first=byId(T[0]),q=who[0]==='P'?G.players[s.p]:p,F=dynF(flt||'Creature',q,it);
  if(!q||q.dead)return;
  const aimedAt=s.fx.filter(g=>g.tg===T[0]||g.tgs?.includes(T[0]));
  let L=(who==='S'?[byId(src.id)]:/A|O/.test(who)?all():q.bf).filter(i=>i&&i.id!==T[0]&&(who==='S'||fit(i,F,q))&&(who!=='O'||i.c!==q.i&&i.c!==(first?.c??-1))&&
    aimedAt.every(g=>couldTarget(q,{...s,p:q.i},g,i)));
  // a computer player doesn't spread what harms its own creatures, or helps those of the others
  const good=i=>aimedAt.reduce((v,g)=>v+fxScore(q,{...g,tg:i.id,tgs:null},{...s,id:s.c.id}),0);
  if(price==='1'&&L.length>1){
    const best=q.ai?L.reduce((a,b)=>good(b)>good(a)?b:a):L[0];
    L=[L[rulePick(q,['copyFor',src.id,it.g,...L.map(i=>i.id)],`${sn}: for which one is the copy?`,L.map(i=>`${card(i).n} (${G.players[i.c].name})`),L.indexOf(best),null,L.map(cardChoice))]];
  }else if(price&&price!=='1'){
    const pool=L;L=[];
    for(;;){
      const C=pool.filter(i=>!L.includes(i)),cost=addCost(parseCost('0'),parseCost(price),L.length+1);
      if(!C.length||!planPay(q,cost))break;
      const best=q.ai?C.reduce((a,b)=>good(b)>good(a)?b:a):null;
      const k=rulePick(q,['copyFor',src.id,it.g,L.map(i=>i.id),C.map(i=>i.id)],`${sn}: copy it for ${L.length?'another':'a'} creature ({${price}} each)?`,[...C.map(i=>`${card(i).n} (${G.players[i.c].name})`),'No more'],q.ai&&good(best)>.5?C.indexOf(best):C.length,null,[...C.map(cardChoice),null]);
      if(k>=C.length)break;
      L.push(C[k]);
    }
    if(!L.length)return;
    doPay(q,planPay(q,addCost(parseCost('0'),parseCost(price),L.length)));
  }
  if(!L.length||cantCopySpell(s))return;
  const more=copyCount(q,L.length)-L.length;
  for(const i of L)copyAimed(q,s,T[0],i);
  for(let j=0;j<more;j++)copyAimed(q,s,T[0],L[0]);
  log(q.i,`${sn}: ${L.length+more} cop${L.length+more===1?'y':'ies'} of ${card(s.c).n}.`,'q');
}
// a copy of the spell s of q that targets i instead of old
function copyAimed(q,s,old,i){
  const z=structuredClone(s);
  Object.assign(z,{id:G.nid++,p:q.i,copy:1,sh:1,ctl:i.c,c:{...z.c,id:G.nid++,c:q.i,o:q.i,objectId:nextObject()}});
  z.g=z.id;
  for(const k of ['spent','wardFailed','ok','okh','hold','mw','mwe','fb','targetObjects','returnTo','prepareCast','rb','exw','rider'])delete z[k];
  for(const f of z.fx){if(f.tg===old)f.tg=i.id;if(f.tgs)f.tgs=f.tgs.map(x=>x===old?i.id:x)}
  G.stack.push(bindTargets(z));
  zielt(q,i);
  spellCopied(q,z);
}
/* ---- costs paid while casting that copy the spell: N:cpc,KIND,ARG on the spell itself, N:gcs,KIND,ARG,FILTER on a permanent
   for the spells its controller casts (with ?fst!FILTER!1: only the first such spell each turn).
   KIND cas: casualty ARG, sacrifice a creature with power ARG or greater. con: conspire, tap two untapped creatures that share a
   colour with it. rep: replicate for the cost ARG, any number of times: mana, T!FILTER an untapped permanent, EN energy,
   nothing the mana cost of the spell. The choices come after the mana is paid. */
function copyCostsOf(p,i,c){
  const own=c.fx.filter(f=>f.tr==='N'&&f.op==='cpc').map(f=>({k:f.a[0],arg:f.a[1]||'',n:c.n}));
  for(const f of c.fx)if(f.tr==='N'&&f.op==='casualty')own.push({k:'cas',arg:f.a[0],n:c.n});
  return [...own,...stat(p,'gcs').filter(({f})=>!f.a[2]||fit(i,f.a[2],p)).map(({s,f})=>({k:f.a[0],arg:f.a[1]||'',n:card(s).n}))];
}
// what is used for it, asked before the card leaves its zone: {k, n: number of copies, ids}
function chooseCopyCosts(p,i,c,L,used){
  const R=[],gone=new Set(used);
  for(const [k,x] of L.entries()){
    if(x.k==='cas'){
      const n=+x.arg,C=p.bf.filter(b=>card(b).cr&&pow(b)>=n&&!gone.has(b.id)&&(card(b).land||!noLifeOrSacrifice())&&!unsacrificed(b));
      const pick=rulePick(p,['casualty',i.id,k,C.map(b=>b.id)],c.n+' — Casualty '+n,
        ['Decline',...C.map(b=>'Sacrifice '+card(b).n+' ('+pow(b)+'/'+tou(b)+')')],p.ai?C.findIndex(b=>isTok(b)&&pow(b)===n)+1:0,null,[null,...C.map(cardChoice)]);
      if(pick){gone.add(C[pick-1].id);R.push({k:'cas',n:1,ids:[C[pick-1].id]})}
    }else if(x.k==='con'){
      const ids=[];
      for(let j=0;j<2;j++){
        const C=p.bf.filter(b=>card(b).cr&&!b.tap&&!gone.has(b.id)&&!ids.includes(b.id)&&[...card(b).col||''].some(q=>(c.col||'').includes(q)));
        if(C.length<2-j)break;
        // the computer taps creatures that can't attack any more
        const idle=C.filter(b=>p.ai&&(b.sick&&!has(b,'H')||G.step==='postcombatMain')).sort((a,b)=>val(a)-val(b))[0];
        const pick=rulePick(p,['conspire',i.id,k,ids.length,C.map(b=>b.id)],`${c.n} — Conspire: ${j?'the second':'the first'} creature to tap`,
          ['Decline',...C.map(b=>card(b).n)],idle&&C.filter(b=>b.sick&&!has(b,'H')||G.step==='postcombatMain').length>=2-j?C.indexOf(idle)+1:0,null,[null,...C.map(cardChoice)]);
        if(!pick)break;
        ids.push(C[pick-1].id);
      }
      if(ids.length===2){for(const id of ids)gone.add(id);R.push({k:'con',n:1,ids})}
    }else if(x.k==='rep')R.push({...x,n:0,ids:[],ask:k});
  }
  return R;
}
// after the mana is paid: sacrifices and taps, then replicate for what is left
function payCopyCosts(p,i,c,R){
  const taps=[];
  for(const x of R){
    if(x.k==='cas'){
      const b=byId(x.ids[0]),s=b&&b.c===p.i?sacr(b):null;
      if(s)log(p.i,card(b).n+' sacrificed for casualty.');else x.n=0;
    }else if(x.k==='con'){
      const B=x.ids.map(byId);
      if(B.some(b=>!b||b.tap)){x.n=0;continue} // it gave mana for the spell
      taps.push(...B);log(p.i,`Conspire: ${group(x.ids.map(id=>card(byId(id)).n))} tapped.`,'q');
    }else{
      const [t,flt='']=x.arg.split('!'),E=/^E(\d+)$/.exec(x.arg);
      const pool=t==='T'?p.bf.filter(b=>!b.tap&&!taps.includes(b)&&fit(b,flt,p)):null;
      const unit=pool||E?null:x.arg?parseCost(x.arg):c.c;
      if(unit&&!unit.pips.length&&!unit.g)continue; // a cost of nothing: no end to it
      let max=pool?pool.length:E?Math.floor((marks(p).energy||0)/+E[1]):0;
      if(unit)while(max<20&&planPay(p,addCost(parseCost('0'),{...unit,x:0},max+1)))max++;
      if(!max)continue;
      x.n=rulePick(p,['replicate',i.id,x.ask],`${c.n} — Replicate: how many times?`,Array.from({length:max+1},(_,n)=>String(n)),p.ai&&!pool?max:0);
      if(!x.n)continue;
      if(pool)for(let j=0;j<x.n;j++){
        const C=pool.filter(b=>!taps.includes(b)),b=C[C.length===1?0:rulePick(p,['replicateTap',i.id,x.ask,j],`${c.n} — tap which one?`,C.map(b=>card(b).n),0,null,C.map(cardChoice))];
        taps.push(b);
      }else if(E)payEnergy(p,x.n*+E[1]);
      else doPay(p,planPay(p,addCost(parseCost('0'),{...unit,x:0},x.n)));
      log(p.i,`${c.n}: replicated ${x.n}×.`,'q');
    }
  }
  tapAll(taps);
  return R.filter(x=>x.n>0);
}
// "when you do, copy it": one triggered ability for each of these costs
function copyCostTriggers(p,it,R){
  const names={cas:'casualty',con:'conspire',rep:'replicate'};
  for(const x of R)G.stack.push(markAbility({id:G.nid++,p:p.i,trig:1,c:{...it.c},fx:[{tr:names[x.k],op:'casualtyCopy',a:[String(x.n)]}],
    it:{original:it.id,lastSpell:structuredClone(it)}}));
}
/* ---- playing from the top of the library: N:tp,FILTER,FLAGS,COST. FLAGS: pl life instead of mana, o only once each turn, f as though
   it had flash, h a creature has haste this turn, cN it enters with N +1/+1 counters. COST is paid in addition: S!FILTER sacrifice
   such a permanent, C!FILTER remove a counter from one. Trigger tpu on the same permanent: "when you do". */
const topUsable=(p,{s,f})=>!(f.a[1]||'').includes('o')||s.tpt!==G.turns;
function topCostPool(p,f,i){
  const [k,flt='']=(f.a[2]||'').split('!');
  return k==='S'?p.bf.filter(b=>fit(b,flt,p)&&!unsacrificed(b)):k==='C'?p.bf.filter(b=>fit(b,flt,p)&&allC(b)>0):null;
}
// the permission that is used: one without a price first, then those that aren't used up
const topRank=({f})=>(f.a[2]?2:0)+((f.a[1]||'').includes('o')?1:0)+(f.a[1]==='pl'?4:0)-(/[fh]|c\d/.test(f.a[1]==='pl'?'':f.a[1]||'')?.5:0);
function useTop(p,i,flash){
  const L=topRules(p,i).filter(({f})=>!flash||f.a[1]!=='pl'&&(f.a[1]||'').includes('f')).sort((a,b)=>topRank(a)-topRank(b)),r=L[0]||topRules(p,i)[0];
  if(!r)return '';
  const {s,f}=r,own=byId(s.id)||p.em?.find(e=>e.id===s.id),F=f.a[1]==='pl'?'':f.a[1]||'';
  if(own&&F.includes('o'))own.tpt=G.turns;
  const C=topCostPool(p,f,i);
  if(C?.length){
    const sac=f.a[2][0]==='S',best=C.reduce((a,b)=>val(b)<val(a)?b:a);
    const b=C[rulePick(p,['topCost',s.id,i.id,C.map(b=>b.id)],`${card(s).n}: ${sac?'sacrifice which permanent':'remove a counter from which creature'}?`,C.map(b=>card(b).n),C.indexOf(best),null,C.map(cardChoice))];
    if(sac){log(p.i,`${card(b).n} is sacrificed.`,'q');sacr(b)}
    else{
      const K=counterKinds(b),k=K[K.length>1?rulePick(p,['topCounter',s.id,i.id,b.id],`${card(b).n}: which counter?`,K.map(x=>ctN(x[0])),0):0];
      dropCounters(b,k[2],1);log(p.i,`A counter is removed from ${card(b).n}.`,'q');
    }
  }
  if(own)queue(p,own,fl(own,'tpu').filter(g=>!g.flt||fit(i,g.flt,p)),{subj:info(i)});
  return card(i).cr?(F.match(/h|c\d/g)||[]).join(''):'';
}
