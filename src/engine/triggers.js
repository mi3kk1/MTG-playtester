// Triggers
const RNG=[[],['k:D,1,Y','k:Q,1,Y'],['k:D,1,Y','k:Q,1,Y'],['k:D,1,Y','k:Q,1,Y','h:L,3,O']];
// N:gt,FILTER,TRIGGER,o,SCOPE: other permanents have a triggered ability of their own ("Equipped creature has …", "All Slivers
// have …", "Commander creatures you own have …"). FILTER X: what the source is attached to. o: not the source itself.
// SCOPE: empty = what the source's controller controls, A = every player's, C = commander creatures its controller owns.
// The list of sources is kept until something enters or leaves or the next effect starts.
let GTS=null;
// quick test on the printed card; anything transformed, copied or renamed is looked at in full
const mayGrant=s=>s.f||s.vr||s.ck||s.copyFx||s.sl>0||(s.t!=null?!!TOK[s.t]?.gT:s.k==null||!dbk(s.k)||dbk(s.k).gT);
function triggerGrantors(){
  const P=G.players;let c=GTS;
  if(c&&c.g===G&&c.an===G.an&&c.n.length===P.length){
    let k=P.length;
    while(k--){const b=P[k].bf;if(c.n[k]!==b.length||c.l[k]!==b[b.length-1]?.id)break}
    if(k<0)return c.L;
  }
  GTS={g:G,an:G.an,n:P.map(q=>q.bf.length),l:P.map(q=>q.bf.at(-1)?.id),L:all().filter(s=>mayGrant(s)&&card(s).gT)};
  return GTS.L;
}
// The triggers a permanent has from others, as rules. gtL: fixed as it leaves the battlefield (last known information).
function grantedTriggers(i){
  if(i.gtL)return i.gtL;
  const L=triggerGrantors();
  if(!L.length&&!G.enc||i.c==null||byId(i.id)!==i)return NOGT;
  const r=encodedRules(i);
  for(const s of L)for(const f of card(s).fx){
    if(f.tr!=='N'||f.op!=='gt')continue;
    const [F,rule,other,scope]=f.a,P=G.players[s.c];
    if(other&&s.id===i.id)continue;
    if(F==='X'?s.at!==i.id:F==='Q'?!inPair(s,i):scope==='C'?!(i.cmd&&i.o===s.c&&card(i).cr&&(!F||fit(i,F,P))):scope!=='A'&&s.c!==i.c||!fit(i,F,P))continue;
    if(f.cnd&&!cond(f.cnd,P,s)||!survivesLoss(i,'gt',s.layerStamp))continue;
    // "only once each turn" is counted for each source of the ability
    r.push(withGiver(sh2(rule),s).replace('o1!9','o1!g'+s.id));
  }
  return r;
}
const NOGT=[];
// every rule that can hold a trigger of this card: printed, until end of turn, granted
// the chosen creature of a passing effect (wtg in its filters)
const boundRules=i=>card(i).fx.map(f=>f.flt?.includes('wtg')?{...f,flt:f.flt.replace(/\bwtg\b/g,'obj:'+i.wt)}:f);
const trigRules=i=>{if(i.wt!=null)return boundRules(i);if(i.em1)return card(i).fx.filter(f=>/(^|[>&])emi(&|$)/.test(f.cnd||''));const g=grantedTriggers(i);return i.gx||g.length?[...card(i).fx,...(i.gx||[]).map(pfx),...g.map(pfx)]:card(i).fx};
const fl=(i,tr)=>{
  if(tr==='N')return i.gx?[...card(i).fx,...i.gx.map(pfx)].filter(f=>f.tr===tr):card(i).fx.filter(f=>f.tr===tr);
  const L=trigRules(i);
  return(i.ring&&(tr==='k'||tr==='h')?[...L,...RNG[Math.min(3,(G.players[i.c].ring||1)-1)].map(pfx)]:L).filter(f=>f.tr===tr);
};
// event for your own cards (evp) or with an affected card and filter (ev)
function lgiB(){for(const b of(G.bk2||[]).splice(0)){const w=where(b.id);if(w?.z==='ex'){const x=move(w.c,'bf',{c:w.c.o});if(x){x.kw='H';etb(x)}}}}
// the beginning of combat: bc on the active player's turn, bcO on every other player's
const countCombat=()=>{G.cbn={t:G.turns,n:(G.cbn?.t===G.turns?G.cbn.n:0)+1}}; // combat phases of this turn; a person's counts with the attack
function combatBegins(p){
  if(p.ai)countCombat();
  if(G.xcu>0){G.xcu--;for(const i of p.bf)if(card(i).cr)unt(i)}
  evp('bc',p);
  for(const q of alive())if(q!==p)evp('bcO',q,{xc:p.i});
}
// still a permanent, or an emblem, which never leaves
const onDuty=s=>G.players[s.c]?.em?.includes(s)||where(s.id)?.z===(s.em1?'cmd':'bf');
function evp(tr,p,it={}){if(tr==='bc'&&G.bk2?.length)lgiB();if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;for(const s of[...p.gy])if(card(s).gR)queue(p,s,fl(s,tr).filter(f=>f.op==='bre'||fromGY(f)),{...it});for(const s of withCmd(p))if(fl(s,tr).length&&onDuty(s)){if(tr==='gl'){if(s.gla===G.an)continue;const L=fl(s,tr).filter(f=>fit(it.gf,f.flt,p));if(L.length){s.gla=G.an;queue(p,s,L,{subj:it.subj})}continue}queue(p,s,fl(s,tr).filter(f=>f.op!=='bre'),s.atp!=null&&tr.length>1&&tr.endsWith('A')?{...it,xc:s.atp}:{...it})}G.ed--} // each player's upkeep or end step: for a Curse "that player" is the one it enchants
function ev(tr,p,i,u,it={}){if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;for(const s of[...p.gy])if(card(s).gR)queue(p,s,fl(s,tr).filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,p)),{...it,subj:u});for(const s of withEm(p)){if(!onDuty(s))continue;queue(p,s,fl(s,tr).filter(f=>fit(i,f.flt,p)&&!(s.atp!=null&&s.atp!==i.c)),{...it,subj:u})}G.ed--}
// g: the person's choices for the cost
const payable=(p,f,src,g,n=0)=>{if(f.pay[0]==='^'&&!f.tgs)return reanL(p,f,{...src}).some(i=>i.id!==src.id)&&exOk(p,extras(f.pay.split('|')[1]),src.id)?{first:1}:null;const x=extras(f.pay.split('|')[1]),pl=varyPlan(p,x,g,src.id,()=>planPay(p,payCost(p,f,n)));if(!pl||!exOk(p,x,src.id)||x.fl.includes('x'))return null;return{pl,ex:x}};
function aiSac(p,s,self){if(s.pair)return sacPair(p,s)||[];return sacPool(p,s,self).sort((a,b)=>val(a)-val(b)).slice(0,s.n)}
const isAb=f=>/^[aqgGL]/.test(f.tr),onStk=f=>!/^[SNo]/.test(f.tr)&&!['M','cln','ben','mlm'].includes(f.op)&&!(f.op==='ckw'&&f.a[2]==='e');
function resolvingCondition(f){
  return f.tr==='S'&&f.cnd&&f.cnd[0]!=='>'?{...f,cnd:'>'+f.cnd}:f;
}
// effects that always wait on the stack, for a person too (compare trOnStk in ui-flow.js)
const lateOk=f=>onStk(f)&&!f.m&&f.pay?.[0]!=='^'&&!['?','at','dg','pk','eva','brw','kpa','dar','v','w','nec','wld','wmf','mo'].includes(f.op);
const DEFP=/(^|[./])defp(?=$|[./])/g;
// Request 213: "If CAUSE causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time".
// N:xtr,CAUSE,CAUSING,SOURCE,FLAGS: CAUSE k attacking, d dying, e entering, h combat damage to a player, c casting or copying a spell,
// g gaining life, w drawing, t becoming a target, empty for any; CAUSING types of the object that does it; SOURCE a filter for the permanent with the
// ability (@a: ~ or what is attached to it, @x: the permanent ~ is attached to, @t: the chosen type); FLAGS m that object is yours, o another source than ~.
const CAUSES={
  k:/^(?:k|k2|kE|kOw?|kYw?|kW|kp|kpW|kpYw?|kpOw?|kqO|kA|ka[OPC]?|xk)$/,
  d:/^(?:d[SYAO]|xd|dbd|lv|lb|xlv)$/,
  e:/^(?:e|n|nA|m|mq)$/,
  h:/^(?:h|H|Hc|HO|xh|xhp|hpE|dpS)$/,
  c:/^(?:[cC]A?2?|mg|hr)$/,
  g:/^lg$/,
  w:/^(?:wd|w[23]|wO2?)$/,
  t:/^(?:zsa?|zia?|zo)$/,
};
// N:nbt,CAUSES,CAUSING,WHO: such objects entering (e) or dying (d) don't cause abilities to trigger; WHO O: only not those of permanents of its opponents
// Leaves-the-battlefield triggers look back (CR 603.10a): what died in the same event, the dying creature itself included, still counts.
let DYING=null;
const lateRules=(cause,key)=>cause!=='d'||!LBK&&!DYING?[]:[...(LBK?.rules||[]),...(DYING?[DYING]:[])].filter(s=>card(s)[key]&&where(s.id)?.z!=='bf');
// riot is a choice as the creature enters, not a triggered ability
const riot=(src,f0)=>f0.op==='ckw'&&f0.a[2]==='e'||f0.tr==='e'&&f0.m===1&&(f0.op==='P'||f0.op==='b')&&(L=>L.some(f=>f.op==='P'&&f.a[1]==='S')&&L.some(f=>f.op==='b'&&f.a[2]==='H'))(card(src).fx.filter(f=>f.tr==='e'&&f.m===1));
function triggerSilenced(p,src,f0,it){
  const cause='ed'.split('').find(k=>CAUSES[k].test(f0.tr));
  if(!cause||!onStk(f0)||riot(src,f0))return false;
  const u=f0.tr==='e'?it.subj??info(src):it.subj;
  const late=lateRules(cause,'nbt');
  return alive().some(q=>[...q.bf,...late.filter(s=>s.c===q.i)].some(s=>card(s).nbt&&card(s).fx.some(f=>{
    if(f.op!=='nbt'||!f.a[0].includes(cause)||f.a[2]==='O'&&q===p)return false;
    if(cause==='d'&&/^l|^xl/.test(f0.tr)&&!isTok(src)&&where(u?.id)?.z!=='gy')return false;
    return!f.a[1]||f.a[1].split('/').some(k=>(u?.t||'').split(' ').includes(k));
  })));
}
function extraTriggers(p,src,f0,it){
  if(f0.tr==='N'||f0.tr==='S'||f0.tr==='cs'||f0.tr==='ctr'||/^[aLqoyg]/.test(f0.tr)||!onStk(f0))return 0;
  if(riot(src,f0)||where(src.id)?.z==='gy'&&fromGY(f0))return 0; // not an ability of a permanent
  if(/(^|&)o1(?!!f)(?=!|&|$)/.test(f0.cnd||''))return 0; // "triggers only once each turn" stays once
  let n=0;
  const late=lateRules(CAUSES.d.test(f0.tr)?'d':'','xtr').filter(s=>s.c===p.i).flatMap(s=>card(s).fx.filter(f=>f.op==='xtr'&&(!f.cnd||cond(f.cnd,p,s))).map(f=>({s,f})));
  for(const {s,f} of [...stat(p,'xtr'),...late]){
    const [cause='',kinds='',own='',flags='']=f.a,u=cause==='k'&&f0.tr==='k'||f0.tr==='e'?it.subj??info(src):it.subj;
    if(cause&&!CAUSES[cause].test(f0.tr))continue;
    if(cause==='h'&&/^(?:dpS|xhp)$/.test(f0.tr)&&!/Damage$/.test(G.step||''))continue;
    if(cause==='d'&&(!u?.t?.includes('Creature')||!isTok(src)&&/^l|^xl/.test(f0.tr)&&where(u.id)?.z!=='gy'))continue;
    if(cause==='k'&&flags.includes('m')&&G.active!==p.i)continue;
    if(cause!=='k'&&flags.includes('m')&&(u?.c??p.i)!==p.i)continue;
    if(kinds&&!kinds.split('/').some(k=>(u?.t||'').split(' ').includes(k)))continue;
    if(flags.includes('o')&&src.id===s.id)continue;
    if(own==='@a'?src.id!==s.id&&src.at!==s.id:own==='@x'?s.at!==src.id:own==='@t'?!fit(src,'@',p):own&&!fit(src,own,p))continue;
    n++;
  }
  return n;
}
function queue(p,src,fs,it={}){
  if(fs[0]?.op==='rso'&&it.ctr==null)fs=[spellOrPermanent(p,src,fs[0],it={...it,g:it.g??G.nid++}),...fs.slice(1)];
  if(fs.some(f=>f.cnd))fs=fs.map(f=>{
    if(it.activated&&f.cnd&&isAb(f))return {...f,cnd:f.cnd.split('&').filter(x=>x!=='srs'&&x!=='beforeAttack').join('&')};
    return resolvingCondition(f);
  });
  if(it.sac?.qc===0)fs=fs.filter(f=>!(f.op==='K'&&f.a[2]==='qc'));
  // A linked life gain needs a legal target even if the trigger has a subject.
  if(fs.length===2&&fs[0].tr==='e'&&['t','J','h','K'].includes(fs[0].op)&&
      fs[1].op==='H'&&['tp','tt','tm'].includes(fs[1].a[0]))
    fs=[fs[0],{...fs[1],a:['T'+fs[1].a[0].slice(1),...fs[1].a.slice(1)],needsTarget:true}];
  if(fs.some(f=>f.a?.some(x=>typeof x==='string'&&/(^|[./])oth($|[./])/.test(x))))
    fs=fs.map(f=>({...f,a:f.a?.map(x=>typeof x==='string'?sourceFilter(x,src.id):x)}));
  // defp in a filter: only what the attacked, damaged or active player of this trigger controls
  if(fs.some(f=>f.a?.some(x=>typeof x==='string'&&x.search(DEFP)>=0))){
    const seat=it.def??it.xc??G.active;
    fs=fs.map(f=>({...f,a:f.a?.map(x=>typeof x==='string'?x.replace(DEFP,(_,sep)=>sep+'ctl'+seat):x)}));
  }
  if(fs.some(f=>f.op==='U'&&f.a[2]==='namedSelf'))
    fs=fs.map(f=>f.op==='U'&&f.a[2]==='namedSelf'?{...f,a:f.a.map((x,j)=>j===2?'name:'+encodeURIComponent(card(src).n).replaceAll('.','%2E'):x)}:f);
  // an additional time (request 213): the conditions have been checked for the first one
  const repeated=it.repeated;if(repeated){it={...it};delete it.repeated}
  if(!repeated&&fs.some(f=>f.cnd)){const C={};fs=fs.filter(f=>!f.cnd||f.cnd[0]==='>'||(C[f.cnd]??=cond(f.cnd,p,src,it)))}
  if(!fs.length||p.dead)return;
  if(src?.once&&!it.db){ // only the first time: all its parts for the same event
    const e=it.sid??it.subj?.id??-1;
    if(src.did==null){src.did=e;p.em=(p.em||[]).filter(x=>x.id!==src.id)}
    else if(src.did!==e)return;
  }
  if(/^[demnlx]/.test(fs[0].tr)&&triggerSilenced(p,src,fs[0],it))return;
  if(src?.spent&&it.paid==null&&fs.some(f=>f.a?.some(x=>typeof x==='string'&&x.includes('manaIt'))))it={...it,paid:paidMana(src.spent)}; // the source may be gone on resolution
  // A rule that works from the graveyard ("if ~ is in your graveyard, you may pay …") is checked again on
  // resolution, and only then is its cost offered (CR 603.4). See lateGate.
  if(fs.some(fromGY)&&fs.every(lateOk))
    fs=fs.map(f=>fromGY(f)?{...f,cnd:null,again:f.cnd.replace(/^>/,''),pay:null,...(f.pay&&{price:f.pay})}:f);
  // double triggers (Harmonic Prodigy, Wayta)
  if(!it.db&&!riot(src,fs[0])&&fs[0].tr!=='S'&&!/^[aLqoy]/.test(fs[0].tr)&&!/(^|&)o1(?!!f)(?=!|&|$)/.test(fs[0].cnd||''))for(const{s,f}of stat(p,'db'))if((!f.a[0]||fit(src,f.a[0],p)&&s.id!==src.id)&&(!f.a[1]||f.a[1]===fs[0].tr)&&(!f.a[2]||f.a[2].split('/').some(x=>(it.subj?.t||'').includes(x))))queue(p,src,fs,{...it,db:1,g:null});
  if(!it.db&&(p.bf.some(s=>card(s).xtr)||DYING||LBK?.rules))for(let n=extraTriggers(p,src,fs[0],it);n>0;n--)queue(p,src,fs,{...it,db:1,repeated:1,g:null});
  it={...it,g:it.g??G.nid++,sourceName:card(src).n};
  // "Counter that spell" on a cast trigger names no target, and its open clauses are handled by hand.
  if(/^[cC]/.test(fs[0].tr)&&it.sid!=null&&it.ctr==null&&!card(src).un&&fs.some(f=>f.op==='C'||f.op==='tx'&&f.a.includes('C')))it.ctr=it.sid; // "counter that spell"
  if(fs[0].tr!=='S'&&fs[0].op==='C'&&!fs[0].m&&it.ctr==null&&!(/^[cC]/.test(fs[0].tr)&&card(src).un)){
    const targets=G.stack.filter(s=>ctrOk(fs[0],s)).reverse();
    if(!targets.length)return;
    const k=rulePick(p,['counterTrigger',src.id,targets.map(s=>s.id)],'Choose a spell for '+card(src).n,
      targets.map(s=>card(s.c).n+' #'+s.id),Math.max(0,targets.findIndex(s=>s.p!==p.i)),null,
      targets.map(s=>({...cardChoice(s.c),stackId:s.id})));
    it.ctr=targets[k].id;
  }
  if(fs[0].tr!=='S'&&!isAb(fs[0])&&gyShort(p,src,fs[0],{...it,id:src.id}))return;
  if(fs[0].op==='divide'&&fs[0].tr!=='S'){
    const shares=divideDamage(p,src,fs[0],it.x,it);
    if(!shares.length)return;
    const entry={id:G.nid++,trig:1,ab:isAb(fs[0])?1:0,p:p.i,c:{...src},it,
      divided:true,fx:shares,shareCount:shares.length,after:fs.slice(1)};
    // "You may pay. If you do, … divided": targets are chosen now, the cost is offered on resolution.
    if(fs[0].pay)entry.price=fs[0].pay;
    G.stack.push(markAbility(entry));
    for(const f of shares)if(f.tg!=null){
      zielA(p,byId(f.tg));
      if(!wardPay(p,f.tg))entry.wardFailed=true;
    }
    if(!aimPlayers(p,shares))entry.wardFailed=true;
    return;
  }
  if(!p.ai){const gs={};let mo=null;for(const f of fs){const g=f.pay?(gs[f.pay]??=G.nid++):0;
      if('DOLHP'.includes(f.op)&&/^(n|a|g|sp|st|dn|o2|eau|lg|c1|cs|c:|tc|pe)/.test(f.a[0])&&!f.pay&&f.m!==1&&!fs.slice(0,fs.indexOf(f)).some(g=>['P','ct','J','O','I','E','U'].includes(g.op))&&num(f.a[0],p,{...it,id:src.id})===0)continue;
      if(f.m===1){if(!mo){const x=card(src).fx.find(f=>f.op==='mx')?.a[0];mo={id:G.nid++,s:src.id,n:card(src).n,src:{...src},f:{tr:f.tr,op:'mo',a:[String(modeCount(x,p,src,it,card(src).fx.filter(g=>g.m===1).length)),card(src).fx.find(f=>f.op==='mx')?.a[1]].filter(Boolean),pay:f.pay,cnd:f.cnd},it:{...it},x:it.x,ctl:it.ctl,g,opts:[]};const pw=card(src).fx.find(f=>f.op==='pw');if(pw)mo.pw=pw.a.map(Number);p.tr.push(mo)}const mu=card(src).fx.some(f=>f.op==='mxu')&&byId(src.id);if(mu&&modesUsed(mu).includes(modeKey(f))){mo.skip=1;continue}mo.skip=0;mo.opts.push([{...f,m:0,pay:null}]);continue}
      if(f.m===2&&mo){if(mo.skip)continue;mo.opts.at(-1).push({...f,m:0,pay:null});continue}
      const o=p.tr.find(t=>t.s===src.id&&t.f.tr===f.tr&&t.f.op===f.op&&t.f.a.join()===f.a.join()&&!f.pay&&!f.cnd&&fs.length===1&&JSON.stringify(t.it.subj?.p)===JSON.stringify(it.subj?.p)&&t.it.amt===it.amt&&t.it.xc===it.xc);
      if(o&&'OLHDPIb'.includes(f.op)&&f.a[0]!=='@'&&!needT2(f)){o.k=(o.k||1)+1;continue}
      p.tr.push({id:G.nid++,s:src.id,n:card(src).n,src:{...src},f:{...f},it:{...it},x:it.x,ctl:it.ctl,g})}return}
  if(fs[0].pay){/* an optional loop (two copies of Omarthis): the computer declines once the chain no longer shrinks */const F=fs.filter(f=>f.pay===fs[0].pay),q=G.chainSteps>60?null:payAI(p,src,F,it);if(q){if(q.sac)it.sac=q.sac;Object.assign(cxo(it),{did:1,dc:q.dc});for(const f of F)if(F[0].tgs)f.tgs=F[0].tgs}else{fs=fs.filter(f=>f.pay!==F[0].pay);if(!fs.length)return}fs=fs.map(f=>f.pay===F[0].pay?{...f,pay:null}:f)}
  const c0={...src,...it,id:src.id},tf=aim(p,fs,c0);if(G.fix?.id===src.id){const f=tf.find(f=>'KS'.includes(f.op));if(f){f.tg=G.fix.tg;f.tf=G.fix.tf;if(f.tgs)f.tgs=null}}for(const f of tf){if(f.tg!=null&&!wardPay(p,f.tg))f.tg=f.tgs=null;for(const id of f.tgs||(f.tg!=null?[f.tg]:[]))if(typeof id==='number')zielA(p,byId(id))}
  if(!tf.length)return;
  if(tf[1]?.needsTarget&&tf[0].tg==null)return;
  const warded=!aimPlayers(p,tf);
  // triggered and activated abilities go on the stack (spell effects, statics and mana abilities don't), so players can respond
  if(onStk(tf[0])||tf.some(f=>hits0(f,{p:p.i,it})))G.stack.push(markAbility({id:G.nid++,p:p.i,c:{...src},trig:1,ab:isAb(tf[0])?1:0,fx:tf,ai:0,it,...(warded&&{wardFailed:true})}));
  else if(!warded)runFx(p,src,tf,{...it,id:src.id})
}
const needT2=f=>f.a.includes('T')||f.op==='cp'&&/^[AT]?$/.test(f.a[0]||'');
const trigs=fl;
function recordEntry(p,i){
  if(!p.etl||p.etl.t!==G.turns)p.etl={t:G.turns,L:[]};
  const {id,k,t,tk,t2,cu,f,c,o,vr}=i;
  p.etl.L.push({id,k,t,tk,t2,cu,f,c,o,vr});
}
function arrive(i){ // other cards react to something entering
  if(i.pe){const n=i.pe;delete i.pe;ctEv(i,n)}
  const p=G.players[i.c],u={...info(i),...(i.wasCast&&{cast:1}),enb:i.enb=G.ev};if(card(i).land)p.le=(p.le||0)+1;
  for(const s of withCmd(p))if(s.id!==i.id)queue(p,s,fl(s,'n').filter(f=>fit(i,f.flt,p)),{subj:u});
  for(const s of all())if(s.id!==i.id)queue(G.players[s.c],s,fl(s,'nA').filter(f=>fit(i,f.flt,G.players[s.c])&&!(s.atp!=null&&s.atp!==i.c)),{subj:u}); // a Curse: only what the enchanted player controls
  for(const s of[...p.gy])if(card(s).gR)queue(p,s,fl(s,'n').filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,p)),{subj:u}); // "return ~ from your graveyard" triggers work from the graveyard
  for(const q of alive())for(const s of[...q.gy])if(card(s).gR)queue(q,s,fl(s,'nA').filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,q)),{subj:u});
  if(G.plg){ev('pyl',p,i,u);for(const q of alive())ev('pylA',q,i,u)} // pylA: any player; "whenever you play a land"
  for(const q of foes(p)){ev('m',q,i,u);ev(G.plg?'mp':'mq',q,i,u)}
}
// prompt if part of your card doesn't run automatically and there is no stop of its own for it
function hint(p,i,c){if(!p.ai&&c.un&&!i.tk&&!c.fx.some(f=>f.op==='?'))p.tr.push({id:G.nid++,s:i.id,n:c.n,src:{...i},f:{tr:'S',op:'?',a:[]},it:{}})}
// devour N: as it enters, sacrifice any number of other creatures; it gets N +1/+1 counters for each
function devour(p,i,n,F){const L=p.bf.filter(x=>x.id!==i.id&&(F?fit(x,F,p):card(x).cr));if(!L.length)return;
  if(!p.ai){G.prompts.unshift({t:'sac',ts:F?'acdelp':'c',flt:F||'',n:L.length,any:1,dv:i.id,dvn:n,no:i.id,h:p.i,s:`${card(i).n}: devour ${n}, sacrifice any number of other creatures`});return}
  const S=L.filter(x=>!x.cmd&&!card(x).t.includes('Legendary')&&(F&&F!=='Creature'?isTok(x):isTok(x)?pow(x)+tou(x)<=2*n+1:pow(x)+tou(x)<2*n&&val(x)<2));devoured(p,i,n,S.map(x=>x.id))}
function devoured(p,i,n,ids){let k=0;for(const id of ids){const x=byId(id);if(!x||x.id===i.id||x.c!==p.i)continue;sacr(x);k++}const j=byId(i.id);if(j)j.dvk=k;if(k&&j){put(j,'p1',k*n);log(p.i,`${card(j).n} devours ${k} creature${k>1?'s':''} and gets ${k*n} +1/+1 counter${k*n>1?'s':''}.`,'q')}}
// "as this enters, choose": a color, a card name, one of two words, a player. A Clone does it as the card it becomes (cln).
function entryChoices(p,i,c){
  const colorChoice=c.fx.find(f=>f.tr==='N'&&f.op==='chooseColor');
  if(colorChoice&&!i.chosenColor){
    // N:chooseColor,R: "choose a color other than red". For mana a computer looks at its own deck, otherwise at the opponents.
    const colors=Object.keys(PCN).filter(k=>k!==colorChoice.a[0]);
    const threat=p.ai&&pcAI(p),preferred=!p.ai?PCN[colors[0]]:
      c.fx.some(f=>f.op==='chosenMana'||f.op==='xm')||threat===PCN[colorChoice.a[0]]?PCN[ownColor(p,colors)]:homeColor(c)?PCN[mostlyPlayed(p,i,c,colors)]:threat;
    const pick=rulePick(p,['chooseColor',i.id,i.objectId],c.n+' — choose a color',
      colors.map(k=>PCN[k]),colors.findIndex(k=>PCN[k]===preferred));
    i.chosenColor=colors[pick];
    PGc=GAc=null; // what its rules give to others depends on the color
  }
  chooseEntryName(p,i,c);
  // N:anchor,Khans,Dragons: "as it enters, choose Khans or Dragons"; the abilities ask with the condition chs!WORD
  const anchor=c.fx.find(f=>f.tr==='N'&&f.op==='anchor');
  if(anchor&&i.anchor==null){
    // among card types a computer player takes the one it has the most of
    const have=t=>[...p.lib,...p.hand].filter(x=>isT(card(x),t)).length,types=p.ai&&anchor.a.every(t=>nonCreatureTypes.has(t)||/^(Creature|Instant|Sorcery)$/.test(t));
    const best=types?anchor.a.map(have).reduce((b,n,j,L)=>n>L[b]?j:b,0):0;
    i.anchor=anchor.a[rulePick(p,['anchor',i.id,i.objectId],c.n+' — choose one',anchor.a,best)];
    log(p.i,`${c.n}: ${vai(p)?p.name+' chooses':'you choose'} ${i.anchor}.`);
  }
  choosePlayer(p,i,c);
  for(const f of c.fx)if(f.tr==='N'&&f.op==='tdn')turnsDown(f,p,i); // "as it enters, turn all other … face down" (Ixidron)
}
function etb(i,it={}){
  i.layerStamp=nextLayerStamp();
  if(globalRules.has(i.k))refreshLayers();
  if(G.tty||card0(i)?.tty)syncWear();
  if(dnB(i)){if(!G.dn)dnSet('day');else i.f=G.dn==='night'?1:0}else if(!G.dn&&card(i).fx.some(f=>f.tr==='N'&&f.op==='mkd'))dnSet('day');
  if(i.vr==='bw'&&!all().some(x=>x.id!==i.id&&card(x).cr))delete i.vr; // bestow without a creature to enchant: it enters as a creature
  const p=G.players[i.c],c=card(i);if(!where(i.id))return;
  if(i.cpr)copiedEntry(p,i);
  entryChoices(p,i,c);
  if(c.mode==='Pre'&&c.fx.some(f=>f.tr==='N'&&f.op==='prepared'))preparePermanent(i);
  it={...it,g:null};
  recordEntry(p,i);
  if(!p.ai&&c.fx.some(f=>f.tr==='N'&&f.op==='cct'))G.prompts.unshift({t:'cty',h:p.i,s:c.n}); // "as it enters, choose a creature type": the player's chosen type (@)
  {const f=c.fx.find(f=>f.tr==='N'&&f.op==='dvr');if(f&&!i.dvd){i.dvd=1;devour(p,i,+f.a[0]||1,f.a[1])}}
  if(c.aura&&c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')));else if(c.aura&&!p.ai&&!it.host)p.tr.push({id:G.nid++,s:i.id,n:c.n,src:{...i},f:auraTarget(c),it:{}});
  const worn=c.aura&&(p.ai||it.host)&&!c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')),host=worn?it.host||auraHost(p,i):null;
  // an Aura enters attached: conditions of its own trigger about the enchanted permanent (hst, att) look at the host it gets right after this.
  // A person picks the host as the first thing after this, so there the condition waits until the ability resolves.
  const later=c.aura&&!worn&&!p.ai,hostCnd=f=>f.cnd&&/^\^?(?:hst|att)\b/.test(f.cnd);
  const seen=host&&c.fx.some(f=>f.tr==='e'&&hostCnd(f))?{...i,at:host.id}:i;
  queue(p,seen,fl(i,'e').filter(f=>it.kick||f.op!=='cp'||f.a[0]!=='S'||f.a[1]!=='kk').map(f=>later&&hostCnd(f)?{...f,cnd:'>'+f.cnd}:f),{...it,subj:info(i)});
  if(it.em)queue(p,i,p.bf.flatMap(s=>fl(s,'ne')),it);if(c.t.includes('Room'))queue(p,i,fl(i,'ul'),it);
  if(worn)attach(i,host);
  if(lastChapter(c))put(i,'lo',1);
  hint(p,i,c);arrive(i);sba();
}
// CR 714.2: every chapter whose number the lore counters reach or pass triggers, whatever put them there
function chapters(i,was){
  const p=G.players[i.c],c=card(i);
  for(let k=was+1;k<=i.lo&&k<=lastChapter(c);k++){log(p.i,`${c.n}: chapter ${k}.`,'q');queue(p,i,fl(i,'C'+k))}
}
// CR 714.4: a Saga is sacrificed once it has its final number of lore counters, but not while one of its
// chapter abilities waits, is on the stack or still asks for choices
function finishedSagas(){
  const ofChapter=t=>/^C\d/.test(t?.f?.tr||'');
  return all().filter(i=>{
    if(!i.lo)return false;
    const end=lastChapter(card(i));
    if(!end||i.lo<end)return false;
    return !G.prompts.some(t=>t.t!=='block')&&
      !G.players.some(q=>q.tr.some(t=>t.s===i.id&&ofChapter(t)))&&
      !G.stack.some(s=>s.trig&&s.c.id===i.id&&((s.fx||[]).some(f=>ofChapter({f}))||(s.rest||[]).some(ofChapter)));
  });
}
// what an Aura can be put on, as the effect a person chooses for
const auraTarget=c=>{const k=enchants(c);return{tr:'e',op:'at',a:[k?.a[0]==='L'||k?.a[0]==='l'?'l':k?.a[0]==='P'?'P':'','',k?.a[4]||'',k?.a[5]||'']}};
function hostile(c){const k=c.fx.find(f=>f.op==='K'&&f.tr==='N');return k?.a[0]==='-'||c.fx.some(f=>f.op==='cta'||f.op==='lza')||c.fx.some(f=>f.op==='A'&&(/^-/.test(f.a[0])||/[ab]/.test(f.a[3]||'')||f.a[2]?.includes('e')))||c.fx.some(f=>/^x(?:[ukz]|dr)/.test(f.tr)&&f.op==='L'||/^xh[ac]$/.test(f.tr)&&(f.op==='sj'||f.op==='L'&&f.a[1]==='X'))}
// the best host for a computer player's Aura, only among the permanents it may enchant
// aimed: for an Aura spell, which targets its host (an Aura put onto the battlefield doesn't, so shroud is no obstacle)
function auraHost(p,i,aimed){
  const c=card(i),kind=enchants(c)?.a[0],flt=enchants(c)?.a[4],has1=op=>c.fx.some(f=>f.op===op);
  if(kind==='P')return{pl:top(p).i};
  const legal=x=>(x.c===p.i||!has(x,'X'))&&!(aimed&&has(x,'9'))&&!repels(x,i)&&mayEnchant(p,i,x),best=(a,b)=>val(b)-val(a);
  const foesBf=()=>foes(p).flatMap(q=>q.bf).filter(legal),own=()=>p.bf.filter(x=>x.id!==i.id&&legal(x));
  if(kind==='l'||kind==='L'){
    const land=x=>card(x).land,basic=x=>card(x).t.includes('Basic')?0:1,forest=x=>card(x).t.includes('Forest')?1:0;
    if(kind==='l'&&has1('isw'))return foesBf().filter(land).sort((a,b)=>basic(b)-basic(a)||best(a,b))[0];
    if(kind==='l'&&has1('cta'))return foesBf().filter(land).sort(best)[0];
    if(kind==='L')return foesBf().filter(land)[0];
    return own().filter(land).sort((a,b)=>atts(a).length-atts(b).length||forest(b)-forest(a))[0];
  }
  const side=enchants(c)?.a[5],fits=x=>flt||card(x).cr;
  if(side==='O'||hostile(c)&&side!=='Y'){
    const D=c.fx.find(f=>f.op==='A'),dq=D&&/^-\d/.test(D.a[1])?-D.a[1]:0,worth=x=>val(x)+(dq&&card(x).cr&&tou(x)<=dq?2:0);
    return foesBf().filter(x=>fits(x)&&!locked(x,'a')).sort((a,b)=>worth(b)-worth(a))[0];
  }
  // a creature first, if the Aura can also go on something else
  return own().filter(fits).sort((a,b)=>(card(b).cr?1:0)-(card(a).cr?1:0)||best(a,b))[0];
}
// nes,WHO,ACT[,HOW]: something happens to one object at the beginning of the next end step.
// WHO: S this card, Z the earlier target, N what an earlier part created or put onto the battlefield, J the trigger's subject or the permanent sacrificed as a cost.
// ACT: s sacrifice (S: whoever controls it), d destroy, x exile, h to its owner's hand, b back to the battlefield (B under your control).
// HOW for b and B: t tapped, f transformed, c with a +1/+1 counter. Only this object counts, not the card after a zone change (CR 603.7c).
function planEndStep(p,src,[who,act,how=''],it,X){
  const id=who==='S'?src.id:who==='Z'?X.tg?.id:who==='N'?X.tok:it.subj?.id??it.sac?.id??src.id,w=id!=null&&where(id);
  if(!w)return;
  // The object the effect means: still the same permanent, the card that went to the graveyard, or what the effect itself exiled.
  // Anything else has already moved on, for example a commander that went to the command zone.
  const from=who==='S'?src:who==='J'?it.subj:null;
  // a card whose ability works in the graveyard returns itself later (Prized Amalgam)
  const own=who==='S'&&w.z==='gy'&&/^b$/i.test(act)&&(src.objectId??0)===(w.c.objectId??0);
  if(w.z==='bf'?from&&(from.objectId??0)!==(w.c.objectId??0):!(own||who==='J'&&w.z==='gy'||who==='Z'&&w.z==='ex'))return;
  (G.nes??=[]).push({id,object:w.c.objectId??0,z:w.z,p:p.i,act,how,n:card(src).n});
}
function runEndStep(){
  for(const e of (G.nes||[]).splice(0)){
    if((e.how||'').includes('y')&&G.active!==e.p&&!G.players[e.p].dead){G.nes.push(e);continue} // "at the beginning of your next end step"
    const w=where(e.id),p=G.players[e.p],i=w?.c;
    if(!w||p.dead||w.z!==e.z||(i.objectId??0)!==e.object)continue;
    const back=e.act==='b'||e.act==='B';
    if(back?w.z==='bf':w.z!=='bf'&&e.act!=='h')continue;
    if(e.act==='E'){ // sacrifice it unless you pay energy equal to its mana value
      const n=card(i).cmc,can=i.c===p.i&&(marks(p).energy||0)>=n;
      if(can&&rulePick(p,['energyKeep',i.id,G.turns],`${e.n}: pay ${n} energy to keep ${card(i).n}?`,['Pay','Sacrifice it'],val(i)>n*.3?0:1)===0){payEnergy(p,n);log(p.i,`${e.n}: ${n} energy is paid for ${card(i).n}.`,'q');continue}
      e.act='s';
    }
    log(e.p,`${e.n}: ${card(i).n} ${({s:'is sacrificed',S:'is sacrificed',d:'is destroyed',x:'is exiled',h:'returns to hand'})[e.act]||'returns to the battlefield'}.`,'q');
    if(e.act==='S'||e.act==='s'){if(e.act==='S'||i.c===e.p)sacr(i)}
    else if(e.act==='d')strike(i,'d',p,{});
    else if(e.act==='x')move(i,'ex',{force:1});
    else if(e.act==='h')move(i,'hand');
    else{
      const r=move(i,'bf',{c:e.act==='B'?e.p:i.o,tap:e.how.includes('t')?1:0,...(e.how.includes('f')&&{tf:1})});
      if(!r)continue;
      if(e.how.includes('t'))r.tap=1;
      if(e.how.includes('c'))put(r,'p1',1);
      etb(r);
    }
  }
}
// atl,S: the creature that entered, if this Aura or Equipment can be attached to it now (CR 701.3)
function enteredHost(s,subj){
  const o=s&&byId(subj?.id);
  if(!o||o===s||s.at===o.id||(o.objectId??0)!==(subj.objectId??0)||!card(o).cr||prot(o,s))return null;
  return card(s).aura||!card(s).cr?o:null;
}
// What the move is worth to a computer player: a better creature of its own, or a dangerous one for a harmful Aura.
function hostGain(p,it){
  const s=byId(it?.id),o=enteredHost(s,it?.subj);
  if(!o)return 0;
  const harmful=card(s).aura&&hostile(card(s)),worth=i=>i&&card(i).cr?(val(i)+(has(i,'F')?1:0))*((i.c===p.i)===!harmful?1:-1):0;
  return worth(o)-worth(s.at!=null&&byId(s.at))-.5;
}
function attach(i,h){G.at=1;const aimed=i.aimed;delete i.aimed; // its host became a target while it was cast
  // it can't be attached to something it couldn't stay on: it stays where it is, a new Aura goes to the graveyard (CR 701.3b, 303.4i)
  if(h&&h.id!=null&&!canHold(h,i)){
    log(i.c,`${card(i).n} can't be attached to ${card(h).n}.`,'q');
    if(card(i).aura&&i.at==null)move(i,'gy');
    return;
  }
  if(!h){if(card(i).aura)move(i,'gy');return}if(h.pl!=null){i.atp=h.pl;log(i.c,`${card(i).n} curses ${nm(G.players[h.pl])}.`,h.pl===HU?'bad':'');return}const oldHost=i.at!=null&&byId(i.at);
  const moved=i.at!==h.id;
  if(moved)i.layerStamp=nextLayerStamp();
  i.at=h.id;i.ra=0;
  if(moved){unattached(i,oldHost);nowAttached(i,h)}
  if(card(i).fx.some(f=>f.op==='moon'||f.op==='lza')){
    if(oldHost&&oldHost!==h)syncAuras(oldHost);
    syncAuras(h);
  }
  if(card(i).bea||h.wear)syncWear();
  if(card(i).aura&&h.c===i.c&&!aimed)queue(G.players[h.c],h,fl(h,'hr'));log(i.c,`${card(i).n} → ${card(h).n}.`,h.c===HU&&i.c!==HU?'bad':'');sba()}
// deaths of one event (a board wipe, one round of state-based actions): {s:snapshot,c:controller}. Not part of G.
let LBK=null;const together=fn=>{
  const o=LBK;LBK=o||[];
  let r,mine;
  // What leaves together still has what the others gave it (a Sliver that dies with the Sliver that granted the trigger).
  const kept=o||!triggerGrantors().length?[]:all().filter(i=>!i.gtL);
  for(const i of kept)i.gtL=grantedTriggers(i);
  try{r=fn();mine=!o&&LBK.toGY}finally{LBK=o;for(const i of kept)delete i.gtL}
  // Cards that arrived together are seen by what is still there afterwards.
  for(const[n,from]of mine||[])gyArrival(n,from);
  return r;
};
// "Whenever a card is put into a graveyard from anywhere": pgA any, pgO an opponent's, pgY your graveyard, pgs ~ itself.
// it.fz is the zone it came from (condition zone!…), it.xc the graveyard's owner. Tokens aren't cards.
function gyArrival(n,from){
  if(G.active<0||isTok(n))return;
  if(LBK){(LBK.toGY??=[]).push([n,from]);return}
  const own=G.players[n.o];
  own.gyN=own.gyN?.[0]===G.turns?[G.turns,own.gyN[1]+1]:[G.turns,1]; // how many cards this turn (gyIn)
  n.gev=from+G.ev; // the event that put it there, for "one of them" (rch,v)
  let it;
  // "When ~ is put into a graveyard from anywhere": the card itself, controlled by its owner
  const self=own.dead?[]:card(n).fx.filter(f=>f.tr==='pgs');
  if(self.length)queue(own,n,self,{subj:{...info(n),c:n.o},xc:n.o,fz:from});
  for(const q of alive())for(const s of withEm(q)){
    if(!card(s).gE)continue;
    const L=card(s).fx.filter(f=>(f.tr==='pgA'||f.tr===(q===own?'pgY':'pgO'))&&fit(n,f.flt,q));
    if(L.length)queue(q,s,L,it??={subj:{...info(n),c:n.o},xc:n.o,fz:from,gev:from+G.ev});
  }
}
// "Whenever a card leaves your graveyard": lgE for each card, gl once for one or more
function gyDeparture(own,i){
  own.lgy=G.turns;
  if(own.dead)return;
  const u={...info(i),t:card(i).t};
  for(const s of withEm(own))if(card(s).gE)queue(own,s,fl(s,'lgE').filter(f=>fit(i,f.flt,own)),{subj:u});
  evp('gl',own,{subj:u,gf:i});
}
// i.dtd: "When that creature dies this turn, …" (dtd,d,EFFECTS) or "… leaves the battlefield this turn" (dtd,l,EFFECTS).
// The effects are known when the creature is chosen; they happen for whoever controlled that spell or ability.
function laterDeath(L,ctrl,u,dies){
  for(const e of L){
    if(e.t!==G.turns||e.m==='d'&&!dies||G.players[e.p].dead)continue;
    queue(G.players[e.p],{...e.s},e.fx.map(x=>({...pfx('dS:'+sh2(x))})),{subj:u,xc:ctrl.i,db:1});
  }
}
function fireDeath(i,p,u,A=[]){
  const outer=DYING;DYING=card(i).xtr||card(i).nbt?i:null;
  try{deathTriggers(i,p,u,A)}finally{DYING=outer}
}
function deathTriggers(i,p,u,A){
  if((G.dep||0)>6)return;G.dep=(G.dep||0)+1;const it={subj:u,au:A.filter(s=>card(s).aura).map(s=>s.c)};
  // "return ~ from your graveyard" works only while the card is there, not from the battlefield (CR 113.6k)
  const sees=(f,q)=>f.op!=='bre'&&fit(i,f.flt,q);
  for(const s of A)if(where(s.id))queue(G.players[s.c],s,fl(s,'xd'),{...it,xc:p.i});
  if(i.dbt===G.turns&&card(i).cr)for(const id of i.dby||[]){const s=byId(id);if(s&&s.id!==i.id)queue(G.players[s.c],s,fl(s,'dbd'),it)}
  {const D=fl(i,'dS'),same=f=>D.some(g=>g.op===f.op&&g.a.join()===f.a.join());queue(p,i,[...D,...[...fl(i,'dY'),...fl(i,'dA')].filter(f=>sees(f,p)&&!same(f))],it)}
  for(const q of alive())for(const s of withEm(q)){if(!onDuty(s))continue;
    if(q===p&&card(i).cr)for(const a of atts(s))if(card(a).fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('w')))s.tap=0;
    if(q!==p&&card(i).cr)for(const a of atts(s))if(card(a).fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('w')))s.tap=0;
    queue(q,s,fl(s,'dA').filter(f=>sees(f,q)&&(s.atp==null||s.atp===p.i)),it);if(q===p)queue(q,s,fl(s,'dY').filter(f=>sees(f,q)),it);else queue(q,s,fl(s,'dO').filter(f=>sees(f,q)),it)}
  // cards that wait in a graveyard; one that died in the same event was still on the battlefield
  for(const q of alive())for(const s of[...q.gy])if(card(s).gR&&s.id!==i.id&&!(LBK||[]).some(e=>e.s.id===s.id))
    queue(q,s,[...fl(s,'dA'),...fl(s,q===p?'dY':'dO')].filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,q)),it);
  /* 603.10a: permanents that died in the same event still see this death ("look back in time") */
  for(const e of LBK||[]){const s=e.s,q=G.players[e.c];if(s.id===i.id||where(s.id)?.z==='bf'||q.dead)continue;
    if(i.dbt===G.turns&&card(i).cr&&(i.dby||[]).includes(s.id))queue(q,s,fl(s,'dbd'),it); // it dealt damage to the creature this turn
    queue(q,s,fl(s,'dA').filter(f=>sees(f,q)&&(s.atp==null||s.atp===p.i)),it);queue(q,s,fl(s,q===p?'dY':'dO').filter(f=>sees(f,q)),it)}
  G.dep--;
}

