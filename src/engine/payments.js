// ---------- Extended rules ----------
// shared context of all effects of a trigger: target hit (tg), milled cards (ml), discarded cards (dc), new token (tok)
const cxo=it=>it?.g!=null?((G.cx??={})[it.g]??={}):{};
function sourceFilter(flt,id){
  // notX: not the permanent this is attached to
  return flt?.replace(/(^|[./])(oth|hitBy|blkMe|blkBy|notX)(?=$|[./])/g,(_,sep,word)=>sep+(word==='notX'?'no'+(byId(id)?.at??0):(word==='oth'?'no':word)+id));
}
// "died": a card this effect destroyed; "nsac": not one that was sacrificed this way. The ids take the place of the word.
const wayIds=L=>(L||[]).map(i=>i.x0).join('_')||'0';
const wayFilter=(flt,it)=>/(?:^|[./])(?:died|nsac)(?=$|[./])/.test(flt)?flt.replace(/(^|[./])died(?=$|[./])/g,(_,s)=>s+'is_'+wayIds(cxo(it).kl)).replace(/(^|[./])nsac(?=$|[./])/g,(_,s)=>s+'nis_'+wayIds(cxo(it).sl)):flt;
// the filter words nmJ, nmZ, nmS (named like the permanent of the event, the target, what was sacrificed), tyS and clS (shares a creature type,
// a colour with what was sacrificed), nmY (named like another creature you control), clM (with this card), clL (with a legendary creature you control) become fixed words
const LINKWORDS=/(^|[./])(nm[JZSYM]|ty[S]|cl[SML])(?=$|[./])/g;
function linkedFilter(flt,p,it){
  if(!/(?:^|[./])(?:nm[JZSYM]|tyS|cl[SML])(?=$|[./])/.test(flt))return flt;
  const me=byId(it?.c?.id??it?.id),o={J:it?.subj,Z:cxo(it).tg,S:it?.sac,M:me&&{n:card(me).n}};
  return flt.replace(LINKWORDS,(_,s,w)=>{
    const k=w.slice(0,2),x=o[w[2]];
    if(w==='nmY')return s+'nms_'+p.bf.filter(i=>card(i).cr&&i.id!==(it?.c?.id??it?.id)).map(i=>encodeURIComponent(card(i).n).replaceAll('.','%2E')).join('_');
    if(k==='nm')return s+'nm_'+encodeURIComponent(x?.n||'-').replaceAll('.','%2E');
    if(k==='ty')return s+'tys_'+(x?(x.t.split('—')[1]||x.t).trim().split(/\s+/).filter(t=>!/^(Legendary|Artifact|Creature|Enchantment|Land|Basic|Snow|Kindred|Token|Planeswalker)$/.test(t)).join('_'):'');
    return s+'cls_'+(w[2]==='S'?x?.col||'':w[2]==='M'?card(byId(it?.id)||it?.c||{k:'Forest'}).col:[...new Set(p.bf.filter(i=>card(i).cr&&card(i).t.includes('Legendary')).flatMap(i=>[...card(i).col||'']))].join(''));
  });
}
const dynF=(flt,p,it)=>flt?sourceFilter(wayFilter(linkedFilter(flt,p,it),it),it?.c?.id??it?.id).replace(/#([\w@]+(?:[*+]-?\d+)?)/g,(_,c)=>num(c,p,it)??0):flt;
// "another target": filter word ntg on a later part of the same spell or ability. The targets chosen before, as ids and 'p2' for a
// player: for a spell being cast those of its other parts, otherwise those of the parts that were already carried out.
const NTG=/(?:^|[./])ntg(?=$|[./])/,otherTarget=f=>!!f&&f.a.some(x=>typeof x==='string'&&NTG.test(x));
const aimsOf=f=>f.tgs?[...f.tgs]:f.tf!=null?['p'+f.tf]:f.tg!=null&&f.tg!==-1?[f.tg]:[];
function aimedBefore(t){
  if(!t?.f)return [];
  if(t.ann!=null){
    const own=otherTarget(t.f);
    return (G.stack.find(s=>s.id===t.ann)?.fx||[]).filter(o=>o.ax!==t.f.ax&&(own||otherTarget(o)&&o.ax>t.f.ax)).flatMap(aimsOf);
  }
  return otherTarget(t.f)&&cxo(t.it).aims||[];
}
const tgo=x=>typeof x==='string'?{tf:+x.slice(1),tg:null}:{tg:x,tf:null};
const NOLOOP=new Set(['pk','dg','dev','kd','e','mo','fof','fg','gcp','cgc','fc','zx','cpg','gsh','brw','kpa','dar','gxt','mbs','swc','mvc','rca','eqa','apl','mco','mny','cbt','gd']);
const landMax=p=>1+all().reduce((a,s)=>a+card(s).fx.filter(f=>f.tr==='N'&&f.op==='xl'&&(f.a[1]==='A'||s.c===p.i)&&(!f.cnd||cond(f.cnd,G.players[s.c],s))).reduce((b,f)=>b+ +f.a[0],0),0);
const stat=(p,op)=>withEm(p).flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op===op&&(!f.cnd||cond(f.cnd,p,s))).map(f=>({s,f})));
const sh2=s=>s.replace(/@/g,',');
/* changes when a permanent enters or leaves (cache key for whole-table scans) */const bfKey=()=>G.an+'/'+G.players.map(q=>q.bf.length+':'+(q.bf.at(-1)?.id??'')).join(',');
let GAc=null;const gaAll=()=>{const k=bfKey();if(GAc?.g!==G||GAc.k!==k)GAc={g:G,k,L:all().filter(s=>card(s).fx.some(f=>f.op==='ga'&&f.a[3]==='A'))};return GAc.L};
const grants=(i,from)=>{const r=[],add=(k,g)=>{r.push(g);from?.push(k)};/* from: filled with the id of the granting card for each entry */const P=G.players[i.c];for(const s of[...withEm(P),...gaAll().filter(s=>s.c!==i.c)])for(const f of card(s).fx)if(f.op==='ga'&&f.tr==='N'&&f.a[0]!=='X'&&(s.c===i.c||f.a[3]==='A')&&(!f.cnd||cond(f.cnd,G.players[s.c],s))&&(f.a[0]==='Q'?inPair(s,i):fit(i,f.a[0],P))&&!(f.a[2]&&s.id===i.id))add(s.id,pfx(withGiver(sh2(f.a[1]),s)));/* a[3]=A: "All Slivers have …" reaches every player's Slivers */for(const s of atts(i))for(const f of card(s).fx)if(f.op==='ga'&&f.tr==='N'&&f.a[0]==='X'&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))add(s.id,pfx(withGiver(sh2(f.a[1]),s))); // X: the enchanted or equipped creature
  for(const g of i.gx||[])add('gx',pfx(g));for(const x of linkedAbilities(i))add(x.k,x.f);return r};
// ward: additional cost for opponents' targets
function wardOf(i){const c=card(i);let f=(i.gx?fl(i,'N'):c.fx).find(f=>f.op==='wd'&&f.tr==='N');if(f)return f.a[0];for(const s of atts(i))for(const g of card(s).fx)if(g.op==='ga'&&g.a[0]==='X'&&/^N:wd@/.test(g.a[1]))return g.a[1].slice(5);/* equipped creature has ward */const P=G.players[i.c];for(const s of P.bf)for(const g of card(s).fx)if(g.op==='wa'&&(!g.cnd||cond(g.cnd,P,s))&&fit(i,g.a[0],P)&&!(g.a[2]&&s.id===i.id))return g.a[1];return null}
// N:tgc,N,LIFE: spells your opponents cast that target ~ cost {N} more, or that much life. N:tga,FLT,N,LIFE: the same for all those
// permanents of yours (request 264). cast: it is a spell being cast, no ability and no copy.
function targetTax(i){
  const T={n:0,life:0},add=(n,l)=>{T.n+=+n||0;T.life+=+l||0};
  for(const f of card(i).fx)if(f.tr==='N'&&f.op==='tgc')add(f.a[0],f.a[1]);
  for(const{f}of stat(G.players[i.c],'tga'))if(fit(i,f.a[0],G.players[i.c]))add(f.a[1],f.a[2]);
  return T;
}
function wardPay(p,id,dry,cast){
  const i=id!=null&&byId(id);
  if(!i||i.c===p.i)return true;
  const w=wardOf(i),tax=cast?targetTax(i):{n:0,life:0};
  if(!w&&!tax.n&&!tax.life)return true;
  const [m,e]=(w||'0').split('|'),x=extras(e),pl=varyPlan(p,x,null,null,()=>planPay(p,parseCost(m),tax.n));
  x.life+=tax.life;
  if(!pl||!exOk(p,x,null))return false;
  if(!dry){
    doPay(p,pl);
    exPay(p,x,null);
    log(p.i,`${vai(p)?p.name+' pays':'You pay'} the ${w?'ward cost':'higher cost'} of ${card(i).n}.`,'q');
  }
  return true;
}
function wardPlayer(p,P,dry){
  for(const{s,f}of stat(P,'wdp')){
    const [m,e]=f.a[0].split('|'),x=extras(e),pl=varyPlan(p,x,null,null,()=>planPay(p,parseCost(m||'0')));
    if(!pl||!exOk(p,x,null))return false;
    if(dry)continue;
    doPay(p,pl);exPay(p,x,null);
    log(p.i,`${vai(p)?p.name+' pays':'You pay'} for targeting ${P.i===HU&&!G.net?'you':P.name} (${card(s).n}).`,'q');
  }
  return true;
}
// check and pay additional costs
// o: "another untapped …", not the permanent whose ability it is
const tapPool=(p,t,self)=>p.bf.filter(i=>fit(i,t.flt,p)&&!i.tap&&!(t.o&&i.id===self)).sort((a,b)=>val(a)-val(b));
const eachPick=p=>p.bf.filter(i=>card(i).cr&&i.p1>0).sort((a,b)=>(tou(a)<2)-(tou(b)<2)||b.p1-a.p1);
// N:nsc: players can't pay life or sacrifice nonland permanents to cast spells or activate abilities. PAYC says that
// a spell or an activated ability is being paid for; ward and "you may pay" are not affected.
const noLifeOrSacrifice=()=>all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='nsc'));
function costForbidden(x,self){
  if(!PAYC||!noLifeOrSacrifice())return false;
  if(x.life||(x.ssf||x.fl.includes('s'))&&!card(where(self)?.c||PAYC).land)return true;
  if(x.sac&&!x.sac.landsOnly)x.sac={...x.sac,landsOnly:1,flt:x.sac.flt==='Permanent'||!x.sac.flt?'Land':x.sac.flt.split('/').map(s=>s+'.Land').join('/')};
  return false;
}
// &S!Swamp/Forest!2!!p: one permanent for each filter, a land with both types counts for only one of them
function sacPair(p,s,L=sacPool(p,s,null)){
  const F=s.flt.split('/');
  L=[...L].sort((x,y)=>val(x)-val(y));
  const rest=(k,got)=>{if(k===F.length)return got;for(const x of L)if(!got.includes(x)&&fit(x,F[k],p)){const r=rest(k+1,[...got,x]);if(r)return r}return null};
  return rest(0,[]);
}
// permanents that can be returned to hand as a cost (o: another one than the source)
const retPool=(p,r,self)=>p.bf.filter(i=>fit(i,r.flt==='Permanent'?'':r.flt,p)&&!(r.o&&i.id===self));
function exOk(p,x,self){if(costForbidden(x,self)||!keywordCostOk(p,x,self))return false;if(x.sac?.pair&&!sacPair(p,x.sac)||x.worn&&!wornCostOk(p,x,self))return false;if((x.ssf||x.m1||x.own||x.home)&&where(self)?.z!=='bf')return false;if((x.mill||0)+(x.topx||0)>p.lib.length)return false;
  if(x.sac&&sacPool(p,x.sac,x.sac.o?self:null).length<x.sac.n)return false;if(x.ret&&retPool(p,x.ret,self).length<x.ret.n)return false;
  if(x.tapc&&tapPool(p,x.tapc,self).length<x.tapc.n)return false;if(x.gyx&&p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self).length<x.gyx.n)return false;
  if(x.zx&&p.bf.filter(i=>i.id!==self&&fit(i,x.zx.flt,p)).length<x.zx.n)return false;
  if(x.hx&&p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)).length<x.hx.n)return false;/* reveal from the hand; b (behold): or choose one you control */if(x.rv&&p.hand.filter(h=>h.id!==self&&fit(h,x.rv.flt,p)).length+(x.rv.b?p.bf.filter(i=>fit(i,x.rv.flt,p)).length:0)<x.rv.n)return false;
  if(x.ctr&&x.ctr.n!=='X'&&cnt(byId(self),x.ctr.k)<x.ctr.n||x.en&&x.en!=='X'&&(p.pm?.energy||0)<x.en||x.each&&eachPick(p).length<x.each||x.any&&anyPick(p,x.anyo,self).reduce((a,i)=>a+allC(i)-(i.loy||0)-(i.lo||0),0)<x.any)return false;
  if(x.disc>p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p))).length)return false;if(x.life&&(lifeFixed(p)||(p.ai?x.life>=p.life:x.life>p.life)))return false;if(x.fl.includes('X')&&where(self)?.z!=='gy')return false;return true}
function exPay(p,x,self,ch={}){
  // a choice that doesn't fit the cost (someone else's permanent, too few, "another" with the source itself) is not taken: the usual pick pays instead
  const legal=(L,pool,n)=>(L?.length||L&&!n)&&!(new Set(L).size<n)&&L.every(id=>pool.some(i=>i.id===id));
  if(ch.S&&x.sac&&!x.sac.pair&&!legal(ch.S,sacPool(p,x.sac,x.sac.o?self:null),x.sac.n))ch={...ch,S:null};
  if(ch.G&&x.gyx&&!legal(ch.G,p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self),x.gyx.n))ch={...ch,G:null};
  if(ch.T&&x.tapc&&!legal(ch.T,tapPool(p,x.tapc,self?.id??self),x.tapc.n))ch={...ch,T:null};
  if(ch.H&&x.hx&&!legal(ch.H,p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)),x.hx.n))ch={...ch,H:null};
  if(ch.R&&x.ret&&!legal(ch.R,retPool(p,x.ret,self),x.ret.n))ch={...ch,R:null};
  const r={};if(x.rv){const L=[...(x.rv.b?p.bf.filter(i=>fit(i,x.rv.flt,p)):[]),...p.hand.filter(h=>h.id!==self&&fit(h,x.rv.flt,p))].slice(0,x.rv.n);if(L.length)log(p.i,`${vai(p)?p.name+' reveals':'You reveal'} ${L.map(h=>card(h).n).join(', ')}.`,'q')}if(x.ssf){const i=byId(self);if(i&&where(i.id)?.z==='bf'){r.sac=info(i);log(p.i,`${card(i).n} is sacrificed.`,'q');sacr(i)}}if(x.life)hurt(p,x.life,'life payment');if(x.ctr)take(byId(self),x.ctr.k,x.ctr.n);if(x.en)payEnergy(p,x.en);for(let k=0;k<(x.any||0);k++){const i=byId(ch.M?.[k])||anyPick(p,x.anyo,self)[0],z=i&&anyKind(i);if(z){take(i,z,1);log(p.i,`Removed a counter from ${card(i).n}.`,'q')}}
  if(x.each)for(const id of ch.K||eachPick(p).slice(0,x.each).map(i=>i.id)){const i=byId(id);if(i){take(i,'p1',1);log(p.i,`Removed a +1/+1 counter from ${card(i).n}.`,'q')}}
  if(x.tapc){const L=(ch.T||tapPool(p,x.tapc,self?.id??self).slice(0,x.tapc.n).map(i=>i.id)).map(byId).filter(Boolean);for(const i of L){i.tap=1;r.sac=info(i)}tapMany(L)}
  if(x.ret)for(const id of ch.R||retPool(p,x.ret,self).sort((a,b)=>(b.tap||0)-(a.tap||0)||val(a)-val(b)).slice(0,x.ret.n).map(i=>i.id)){const i=byId(id);if(i){const atk=G.cb?.atks.find(a=>a.id===id);(r.ret??=[]).push({...info(i),...(atk&&{atk:{def:atk.def,...(atk.pw!=null&&{pw:atk.pw})}})});move(i,'hand')}}
  if(x.gyx)for(const i of ch.G?ch.G.map(id=>where(id)?.c).filter(Boolean):p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self).sort((a,b)=>val(a)-val(b)).slice(0,x.gyx.n)){(r.dc??=[]).push(info(i));log(p.i,`${card(i).n} is exiled from the graveyard.`,'q');move(i,'ex',{force:1})}
  if(x.sac)for(const id of ch.S&&(ch.S.length||!x.sac.n)&&(!x.sac.pair||sacPair(p,x.sac,[...new Set(ch.S)].map(byId).filter(i=>i?.c===p.i)))?ch.S.slice(0,x.sac.pair?x.sac.n:undefined):aiSac(p,x.sac,x.sac.o?self:null).map(i=>i.id)){const i=byId(id);if(i){log(p.i,`${card(i).n} is sacrificed.`,'q');const sk=goneSnap(i);r.sac=sacr(i);if(r.sac)r.sac={...r.sac,sk}}}
  if(x.disc){r.dc=[];for(let k=0;k<x.disc;k++){const H=p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p))),h=x.drnd?pick(H):H.find(h=>h.id===ch.D?.[k])||H.sort((a,b)=>hv(p,a)-hv(p,b))[0];if(h){r.dc.push({...info(h),k:h.k});log(p.i,`${card(h).n} is discarded${x.drnd?' at random':''}.`,'q');move(h,'gy')}}}
  if(x.zx){r.zx=[];for(const id of ch.Z||p.bf.filter(i=>i.id!==self&&fit(i,x.zx.flt,p)).sort((a,b)=>val(a)-val(b)).slice(0,x.zx.n).map(i=>i.id)){const i=byId(id);if(i){log(p.i,`${card(i).n} is exiled.`,'q');move(i,'ex',{force:1});r.zx.push(id)}}G.zxl=r.zx}
  if(x.hx)for(const id of ch.H||p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)).sort((a,b)=>hv(p,a)-hv(p,b)).slice(0,x.hx.n).map(h=>h.id)){const h=where(id)?.c;if(h){log(p.i,`${card(h).n} is exiled from hand.`,'q');move(h,'ex',{force:1})}}
  if(x.fl.includes('X')){const w=where(self);if(w)move(w.c,'ex',{force:1})}
  payKeywordCosts(p,x,self,ch,r);
  if(x.worn)payWornCost(p,x,self,r);
  plainCosts(p,x,self,r);
  return r}
const payStr=(p,f)=>{let m=f.pay.split('|')[0].replace('^','');if(m==='T'){const w=where(f.tgs?.[0]??f.tg);m=String(w?card(w.c).cmc:0)}return m.replace(/X/g,'')};
// "you may pay {X}": how often X stands in the price, the cost with X = n, the most that can be paid, and a person's choice
const payXs=f=>f.pay[0]==='^'?0:(f.pay.split('|')[0].match(/X/g)||[]).length;
const payCost=(p,f,n=0)=>{const c=parseCost(payStr(p,f));return n?{...c,g:c.g+n*payXs(f)}:c};
const maxPayX=(p,x,g,self,f)=>{let n=0;while(n<200&&varyPlan(p,x,g,self,()=>planPay(p,payCost(p,f,n+1))))n++;return n};
function askPayX(p,x,g,src,f){
  if(!payXs(f))return 0;
  const m=maxPayX(p,x,g,src.id,f);
  return m-rulePick(p,['payX',src.id],`${card(src).n} — choose X`,Array.from({length:m+1},(_,k)=>'X = '+(m-k)));
}
// the AI pays for "you may …, then"
// Costs that need no choice: mill, exile the top cards, -1/-1 counters on ~, discard the hand, return ~ to hand (last, ~ leaves).
function plainCosts(p,x,self,r){
  if(x.mill||x.topx){
    const n=x.mill||x.topx,L=p.lib.slice(0,n);
    together(()=>{for(const i of L)move(i,x.mill?'gy':'ex',{force:1})});
    log(p.i,`${vai(p)?p.name+(x.mill?' mills':' exiles'):'You '+(x.mill?'mill':'exile')} ${group(L.map(i=>card(i).n))}.`,'q');
  }
  if(x.hand){
    r.dc=[];
    for(const h of p.hand.filter(h=>h.id!==self)){r.dc.push({...info(h),k:h.k});move(h,'gy')}
    log(p.i,`${vai(p)?p.name+' discards their':'You discard your'} hand (${r.dc.length}).`,'q');
  }
  const i=byId(self);
  if(x.m1&&i)put(i,'m1',x.m1);
  if(x.own&&i)put(i,x.own.k,x.own.n);
  if(x.home&&i){log(p.i,`${card(i).n} returns to hand.`,'q');move(i,'hand')}
}
// what an effect is worth before it has a target ("you may sacrifice ~. When you do, it deals 2 damage to any target"): with the target it would get
function payGain(p,f,src,h){
  const it={...src,...h,id:src.id},plain=fxScore(p,f,{...src,...h});
  if(f.op!=='K'||f.tg!=null||f.tf!=null||f.tgs)return plain;
  const g=aim(p,[{...f,pay:null}],it)[0];
  return g&&(g.tg!=null||g.tf!=null)?Math.max(plain,fxScore(p,g,it)):plain;
}
function payAI(p,src,F,h){
  const f=F[0],x=extras(f.pay.split('|')[1]);
  if(f.pay[0]==='^'){const L=reanL(p,f,h).filter(i=>i.id!==src.id),n=Math.max(1,numAI(f.a[0],p,h)||1),pick=payStr(p,{...f,tgs:null})==='0'&&f.pay.startsWith('^T')?L.filter(i=>planPay(p,parseCost(String(card(i).cmc)))):L;f.tgs=pick.slice(0,n).map(i=>i.id);if(!f.tgs.length)return null}
  if(!exOk(p,x,src.id))return null;
  if(payXs(f)){ // "you may pay {X}": the amount that is worth most
    let best=0,top=0;
    for(let n=1,m=Math.min(20,avail(p));n<=m&&planPay(p,payCost(p,f,n));n++){
      const v=F.reduce((a,g)=>a+fxScore(p,{...g,tg:null,tgs:null},{...src,...h,x:n}),0)-n*payXs(f)*.25;
      if(v>top){top=v;best=n}
    }
    if(!best)return null;
    h.x=best;
  }
  const pl=varyPlan(p,x,null,src.id,()=>planPay(p,payCost(p,f,payXs(f)&&h.x)));if(!pl)return null;
  let ch;
  if(x.gyx){ // "you may exile two cards from your graveyard. When you do, return target creature card": keep the best target
    const back=F.find(g=>g.op==='J'&&g.a[1]==='Y'||g.op==='h'&&g.a[0]!=='all');
    if(back){
      const flt=dynF(back.a[back.op==='J'?2:1],p,h),keep=p.gy.find(i=>i.id===(back.tg??back.tgs?.[0]))||p.gy.filter(i=>i.id!==src.id&&(!flt||fit(i,flt,p))).sort((a,b)=>val(b)-val(a))[0];
      const G=p.gy.filter(i=>i!==keep&&i.id!==src.id&&fit(i,x.gyx.flt,p)).sort((a,b)=>val(a)-val(b)).slice(0,x.gyx.n);
      if(!keep||G.length<x.gyx.n)return null;
      ch={G:G.map(i=>i.id)};
    }
  }
  const S=x.sac?aiSac(p,x.sac,x.sac.o?src.id:null):[],v=f.tgs?f.tgs.reduce((a,id)=>a+val(where(id).c),0):F.reduce((a,g)=>a+payGain(p,g,src,h),0);
  if(v<(f.pay==='|'||keywordCost(x)?.1:1.2)+S.reduce((a,i)=>a+val(i)*.8,0)+pl.tap.length*.25+(x.life||0)*(p.life<12?.8:.2)+(x.disc||0)+plainWorth(p,x,src)+(x.ssf?val(src)*.8:0))return null;
  doPay(p,pl);return exPay(p,x,src.id,ch)}
let effectList=null; // the effects that happen now, with their targets: a computer that pays energy in between looks at them
function runFx(p,src,fs,h,D={}){
  cxo(h).on=1; // it resolves now: nothing is estimated anymore
  for(const [index,f] of fs.entries()){
    if(f.pay){
      if(!(f.pay in D)){
        D[f.pay]=f.cnd?.[0]==='>'&&!cond(f.cnd,p,src,h)?null:payAI(p,src,fs.filter(g=>g.pay===f.pay),h);
        if(D[f.pay]){
          Object.assign(h,D[f.pay].sac?{sac:D[f.pay].sac}:{});
          Object.assign(cxo(h),{did:1,dc:D[f.pay].dc});
        }
      }
      if(!D[f.pay])continue;
    }
    effectList=fs;
    apply({...f,pay:null},p,src,undefined,h);
    // Human choices in a bot's effect complete before the next instruction.
    if(index+1<fs.length&&(f.op==='Q'||f.op==='E')&&h?.g!=null&&
        G.prompts.some(t=>t.discardGroup===h.g||t.sacGroup===h.g)){
      (G.afterChoices??=[]).push({p:p.i,src,fs:fs.slice(index+1),h,D});
      return;
    }
  }
}
// The condition and the cost of a trigger that waited on the stack (f.again, f.price, set in queue).
// Returns whether the effect happens. Nothing is offered or paid once the condition is false or the target is gone.
function lateGate(p,it,src,h){
  const f=it.fx.find(f=>f.again||f.price);
  if(!f)return true;
  if(f.again&&!cond(f.again,p,src,h))return false;
  if(f.tg===-1||'Jh'.includes(f.op)&&f.tg!=null&&where(f.tg)?.z!=='gy')return false;
  if(!f.price)return true;
  const F=it.fx.filter(g=>g.price===f.price);
  let paid;
  if(p.ai)paid=payAI(p,src,F.map(g=>({...g,pay:g.price})),h);
  else{
    const x=extras(f.price.split('|')[1]),plan=varyPlan(p,x,null,src.id,()=>planPay(p,parseCost(payStr(p,{...f,pay:f.price}))));
    if(!plan||!exOk(p,x,src.id))return false;
    if(rulePick(p,['latePay',src.id,it.id],f.price==='|'?card(src).n+' — use its ability?':card(src).n+' — pay '+symbols(f.price.split('|')[0]).map(x=>'{'+x+'}').join('')+'?',[f.price==='|'?'Yes':'Pay','Decline'])===1)return false;
    const g={pay:f.price},n=askPayX(p,x,null,src,g);
    if(payXs(g))h.x=n;
    doPay(p,n?varyPlan(p,x,null,src.id,()=>planPay(p,payCost(p,g,n))):plan);paid=exPay(p,x,src.id);
  }
  if(!paid)return false;
  if(paid.sac)h.sac=paid.sac;
  Object.assign(cxo(h),{did:1,dc:paid.dc});
  for(const t of it.rest||[])if(t.f.price===f.price){t.f={...t.f,price:null,again:null};if(payXs({pay:f.price}))t.it={...t.it,x:h.x}}
  return true;
}
function resumeChoices(){
  while(G.afterChoices?.length){
    const {p,src,fs,h,D}=G.afterChoices[0];
    if(G.prompts.some(t=>t.discardGroup===h.g||t.sacGroup===h.g))return false;
    G.afterChoices.shift();
    G.resolving=true;
    try{if(!G.players[p].dead)runFx(G.players[p],src,fs,h,D)}
    finally{G.resolving=false}
  }
  delete G.afterChoices;
  return true;
}
const reanL=(p,f,it)=>{const z=reanZone(p,f.a[1],it),F=dynF(f.a[2],p,it);return z.filter(i=>F?fit(i,F,p)&&card(i).perm:card(i).cr).sort((a,b)=>val(b)-val(a))};
// candidates for a choice from the graveyard, milled cards or cards on top
function pool(f,p,it){const X=cxo(it);switch(f.op){
  case'pk':if(f.a[0]==='ex')return p.ex.filter(i=>i.av===it?.id&&fit(i,f.a[1],p));return(X.ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&fit(w.c,dynF(f.a[1],p,it),p)).map(w=>w.c);
  case'dg':{const F=dynF(f.a[4],p,it);return p.lib.slice(0,num(f.a[0],p,it)||0).filter(i=>!F||fit(i,F,p))}
  case'fg':case'gcp':if(f.a[0]==='S'){const w=where(it?.c?.id??it?.id);return w?.z==='gy'?[w.c]:[]}return(/^[UVPT]$/.test(f.a[0])?whoP(f.a[0],p,f,it):f.a[0]==='X'?[G.players[it?.xc??it?.subj?.c??-1]].filter(Boolean):f.a[0]==='Y'?[p]:f.a[0]==='A'?alive():foes(p)).flatMap(q=>q.gy).filter(i=>(!card(i).land||(f.a[3]||'').includes('e'))&&fit(i,dynF(f.a[1],p,it),p)&&(f.op!=='fg'||castable(p,i,f)));
  case'cgc':return(f.a[0]==='Y'?[p]:f.a[0]==='A'?alive():f.a[0]==='R'?[]:/^[UVPT]$/.test(f.a[0])?whoP(f.a[0],p,f,it):foes(p)).flatMap(q=>q.gy).filter(i=>!card(i).land&&fit(i,dynF(f.a[1],p,it),p));
  case'fc':return p.hand.filter(i=>!card(i).land&&!K(card(i),'C','S').length&&fit(i,dynF(f.a[0],p,it),p));
  case'crf':return[...p.gy.filter(i=>fit(i,f.a[0],p)),...p.bf.filter(i=>fit(i,f.a[0],p)&&i.id!==it?.id)];case'eva':return p.hand.filter(i=>card(i).aura&&card(i).cmc<=(it?.x||0));
  case'zx':return p.gy.filter(i=>card(i).inst);
  case'cpg':return p.gy.filter(i=>fit(i,dynF(f.a[0],p,it),p));
  case'grp':return G.players.flatMap(q=>q.gy).filter(i=>i.gd===G.turns);
  case'xgy':return foes(p).flatMap(q=>q.gy).filter(i=>fit(i,f.a[0],p));
  case'nrf':return G.players.flatMap(q=>q.gy).filter(i=>card(i).cr||card(i).loy!=null);
  case'zar':return(G.players[it?.def??-1]?.hand||[]).filter(i=>card(i).cr);
  case'dar':return p.hand.filter(h=>h.id!==it?.id);
  case'gsh':return p.gy}return[]}
function freeCast(p,i,o={}){
  const c=card(i),w=!c.land&&where(i.id);
  if(!w)return false;
  if(!freeOk(p,w.c)){log(p.i,`${c.n} can’t be cast.`,'q');return false}
  log(p.i,`${c.n} is cast for free.`,'q');
  const {ex,ch}=freeCosted(p,w.c);
  return !!cast(p,w.c,{pay:{...(ex&&{ex})},...(ch&&{ch}),x:0,...o});
}
// cast a copy of a spell without moving the card
function castCopy(p,k,o={}){
  const n={id:G.nid++,k,o:p.i,c:p.i,tmpc:1};
  p.ex.push(n);
  if(!freeOk(p,n,1)){p.ex=p.ex.filter(x=>x!==n);log(p.i,`${card(n).n} can’t be cast.`,'q');return false}
  const {ex,ch}=freeCosted(p,n);
  return !!cast(p,n,{pay:{...(ex&&{ex})},...(ch&&{ch}),x:0,copy:1,...o});
}
const isAtkE=i=>!!G.cb?.atks.some(a=>a.id===i.id);
const tokEx=(p,ix,P,Q,kw,eot,atk)=>{const r=token(p,ix,1,atk);const i=r[0];if(!i)return;if(P!=null){i.bp=P;i.bq=Q}if(kw)i.kx=kw;if(eot)i.eot=eot;if(atk)joinAttack(p,[i]);sba();return i};
