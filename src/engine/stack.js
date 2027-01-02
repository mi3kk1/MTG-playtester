// ---------- Stack ----------
const mgc=(p,c)=>{if(c.inst||c.sorc)for(const s of withEm(p))queue(p,s,fl(s,'mg'),{subj:{id:-1,c:p.i,n:c.n,mv:c.cmc,t:c.t,p:0,q:0}})};
// CR 601.2d. Announce the division before paying. Store one ordinary
// target per share so a departed target never redirects its damage.
function divideLegal(p,i,t,kind,filter){
  return !!t&&(kind==='c'?card(t).cr:card(t).cr||card(t).loy!=null||card(t).bat)&&
    (!filter||fit(t,filter,p))&&!prot(t,i)&&(t.c===p.i||!has(t,'X'));
}
function divideDamage(p,i,f,x,context={}){
  let left=num(f.a[0],p,{...context,id:i.id,x}),limit=+f.a[1]||left;
  if(!Number.isSafeInteger(left)||left<1||limit<1)return [];
  const kind=f.a[2]||'cpf',filter=dynF(f.a[3],p,{...context,id:i.id,x});
  const targets=all().filter(t=>divideLegal(p,i,t,kind,filter))
    .map(t=>({tg:t.id,label:card(t).n+' #'+t.id+' ('+G.players[t.c].name+')',own:t.c===p.i,need:card(t).cr?Math.max(1,tou(t)-(t.dmg||0)):Infinity}));
  if(kind.includes('f'))for(const q of alive())if(mayAim(p,q))targets.push({tf:q.i,label:q.name,own:q===p,need:Math.max(1,q.life)});
  const result=[];
  while(left&&targets.length&&limit>0){
    const key=['divide',i.id,result.length,left];
    let best=targets.findIndex(t=>!t.own&&t.need<=left);
    if(best<0)best=targets.findIndex(t=>!t.own&&t.tf!=null);
    const j=rulePick(p,key,card(i).n+' — '+left+' damage left',targets.map(t=>t.label),p.ai?Math.max(0,best):0,null,
      targets.map(t=>t.tf!=null?{seat:t.tf}:cardChoice(byId(t.tg))));
    const t=targets.splice(j,1)[0];limit--;
    let n=left;
    if(limit&&targets.length&&left>1){
      if(p.ai)n=Math.min(left,t.need);
      else {
        // A page is bounded even when a large X was announced.
        let lo=1,hi=left;
        while(hi-lo>=32){
          const mid=lo+Math.floor((hi-lo)/2);
          if(rulePick(p,[...key,lo,hi],'Damage to '+t.label,[lo+'–'+mid,(mid+1)+'–'+hi]))lo=mid+1;else hi=mid;
        }
        n=lo+rulePick(p,[...key,lo],'Damage to '+t.label,Array.from({length:hi-lo+1},(_,k)=>String(lo+k)));
      }
    }
    result.push({tr:f.tr,op:'K',a:[kind,'#'+n,'1','',filter||''],...(t.tf!=null?{tf:t.tf}:{tg:t.tg})});
    left-=n;
  }
  return result;
}
// Offers the cost of a divided trigger while it resolves. A person decides
// through rulePick, a computer player weighs it like any other optional cost.
function payDivided(p,it,ctx){
  const f={tr:'e',op:'K',pay:it.price,a:[]},x=extras(it.price.split('|')[1]);
  if(p.ai){
    // Each share counts, but only the first one carries the cost.
    const worth=it.fx.reduce((sum,s)=>sum+(s.tf!=null?+s.a[1].slice(1)*.5:divideWorth(p,byId(s.tg),+s.a[1].slice(1))),0);
    const sac=x.sac?aiSac(p,x.sac,x.sac.o?it.c.id:null):[];
    if(worth<=sac.reduce((sum,i)=>sum+val(i)*.8,0))return false;
  }
  const plan=ids=>varyPlan(p,x,ids&&{S:ids},it.c.id,()=>planPay(p,parseCost(payStr(p,f))));
  let mana=plan();
  if(!mana||!exOk(p,x,it.c.id))return false;
  const S=[];
  if(!p.ai){
    let L=x.sac?sacPool(p,x.sac,x.sac.o?it.c.id:null):[];
    if(x.sac?.n===1)L=L.filter(i=>plan([i.id])); // not the Treasure whose mana is needed
    if(rulePick(p,['payDivided',it.c.id,it.id],card(it.c).n+' — pay the cost?',['Pay','Decline'])===1)return false;
    if(x.sac)for(let k=0;k<x.sac.n;k++){
      const j=rulePick(p,['payDivided',it.c.id,it.id,k,L.map(i=>i.id)],card(it.c).n+' — sacrifice',
        L.map(i=>card(i).n+' #'+i.id),0,null,L.map(cardChoice));
      S.push(L.splice(j,1)[0].id);
    }
  }
  if(S.length)mana=plan(S)||mana;
  doPay(p,mana);
  const paid=exPay(p,x,it.c.id,S.length?{S}:{});
  if(paid.sac)ctx.sac=paid.sac;
  return true;
}
const divideWorth=(p,t,n)=>!t?0:t.c===p.i?-val(t):card(t).cr&&tou(t)-(t.dmg||0)>n?.2*n:val(t);
// These effects ask nothing, so they belong to the same resolution as the divided damage before them.
const quietAfter=f=>!f.m&&!f.pay&&(f.op==='P'&&f.a[1]==='S'||f.op==='b'||f.op==='H'&&!f.a[1]||f.op==='D'&&(!f.a[1]||f.a[1]==='Y'));
function cast(p,i,o={}){
  if(splitSecondActive())return null;
  if(!o.copy&&(zoneBan(p,i)||!o.pay?.pl&&(timeBan(p,1)||i.vr!=='fd'&&noCastNow(p,o.f?card(i).back||card(i):card(i),i))))return null; // free spells of an effect, too (cascade under Drannith Magistrate)
  // disturb: the back face is cast from the graveyard
  if(o.pay?.gk==='Di'&&card(i).back)o={...o,f:1};
  if(o.f&&card(i).mode==='Pre')return null;
  const prepared=i.preparedBy!=null?preparedSource(i):null;
  if(i.preparedBy!=null&&(!prepared||prepared.c!==p.i||!p.ex.includes(i)||!o.pay?.pl||!canCast(p,i)))return null;
  if(o.pay?.target!=null&&card(i).fx.some(f=>f.tr==='N'&&f.op==='targetLess')){
    const target=byId(o.pay.target),f=card(i).fx.find(f=>f.tr==='S'&&f.op==='K');
    if(!target||!f||(target.objectId??0)!==o.pay.objectId||!costTargetLegal(p,i,f,target))return null;
  }
  const requiredCounter=[counterOf(o.f?card(i).back:card(i),o.kick||o.pay?.kick)].find(f=>f&&(!f.cnd||KIK.test(f.cnd)));
  if(requiredCounter&&!o.alt&&!o.copy&&!ctrOk(requiredCounter,G.stack.find(s=>s.id===o.ctr),p,i.id))return null;
  // o: {pay, x, alt, f(face), gk(from the graveyard), em(emerge)}
  if(o.pay?.fd&&morphOf(card(i)))i.vr='fd';G.an=(G.an||0)+1;const w=where(i.id),c=o.f?card(i).back:card(i);let sc=o.sacs||[];
  // S?kik:divide,… counts only with the kicker; what was spent is known later (divide,…,COND in the last place)
  const split=c.fx.find(f=>f.tr==='S'&&f.op==='divide'&&(!f.cnd||cond(f.cnd,p,i,{kick:o.kick||o.pay?.kick,x:o.x,surge:o.pay?.surge})));
  const shares=split&&divideDamage(p,i,split,o.x??o.pay?.x??0);
  if(split&&!shares.length&&num(split.a[0],p,{x:o.x??0})!==0)return null;
  const copyCosts=o.copy?[]:copyCostsOf(p,i,c),extraCopies=copyCosts.length?chooseCopyCosts(p,i,c,copyCosts,[...sc,...(o.pay?.tp||[])]):[];
  const ms=c.ecp||c.fx.some(f=>f.op==='e'&&f.a[0]==='ms')?(o.pay?.pl?total(costOf(p,i),o.x||0):0):null;
  const byLife=w.z==='lib'&&topLife(p,i)&&!!o.pay?.pl,topExtra=w.z==='lib'&&!o.copy&&w.p===p&&w.i===0&&o.pay?.pl?useTop(p,i,!c.inst&&!normalTiming(p)):'';
  if(w.z==='cmd')p.tax[i.id]=(p.tax[i.id]||0)+2;w.p[w.z].splice(w.i,1);if(w.z==='gy')gyDeparture(w.p,w.c);const spent=o.pay?.pl?doPay(p,o.pay.pl,i):null;if(byLife&&c.cmc)hurt(p,c.cmc,c.n);if(o.pay?.xl)hurt(p,o.x||0,c.n);if(i.xp?.pl&&o.pay?.pl&&c.cmc){hurt(p,c.cmc,c.n)}p.nx=0;if(p.nsr)p.nsr.L=p.nsr.L.filter(r=>r.all||!costHit(i.vr==='fd'?FDSPELL:c,r.flt,p,i));if(i.xp?.one!=null)clearOne(i.xp.one);if(i.xp?.ot){const s=byId(i.xp.s);if(s)s.lpu=G.turns}let ep={};if(o.pay?.gr)useGyRule(p,i,o.pay.gr);
  if(o.pay?.ex)ep=exPay(p,o.pay.ex,i.id,{S:sc,D:o.discs,...o.ch});else for(const id of sc){const x=byId(id);if(x){log(p.i,`${card(x).n} is sacrificed.`,'q');ep.sac=sacr(x)}}
  const helped=(o.pay?.tp||[]).map(byId).filter(h=>h&&!h.tap);for(const h of helped)h.tap=1;if(o.pay?.tp?.length)log(p.i,`Tapped to help: ${group(o.pay.tp.map(id=>card(byId(id)).n))}.`,'q');
  for(const id of o.pay?.dv||[]){const h=where(id);if(h?.z==='gy'){move(h.c,'ex',{force:1});const y=where(id);if(y)y.c.av=i.id}}
  if(o.pay?.pitch){const h=p.hand.find(x=>x.id===o.pay.pitch);if(h){move(h,'ex');p.life--}}
  const paidCopies=payCopyCosts(p,i,c,extraCopies);
  const it={id:G.nid++,p:p.i,c:{id:i.id,objectId:nextObject(),k:i.k,o:i.o,c:p.i,cmd:i.cmd,t:i.t},x:o.x||0,from:w.z};if(i.vr==='fd'){it.c.vr='fd';delete i.vr}if(o.pay?.bw)it.c.vr='bw';if(ms!=null)it.ms=ms;if(o.pay?.pl?.life>0&&c.fx.some(f=>f.op==='cpt'))it.cpl=Math.min(o.pay.pl.life/2,c.c.pips.filter(x=>x.includes('P')).length);if(o.pay?.pt)it.c.pt=o.pay.pt;if(o.pay?.ev)it.evk=1;if(o.pay?.gk==='Es')it.esc=1;if(i.xp?.fo)it.ftd=1;if(o.pay?.warp){it.warp=1;G.wrp=G.turns}if(o.pay?.dash)it.dash=1;if(o.sus)it.hasty=1;if(o.pay?.blz)it.blz=1;if(o.pay?.tp)it.cvo=o.pay.tp;if((c.inst||c.sorc)&&p.ovm){it.nc=1;p.ovm=0}if(p.uct&&!o.copy)nextUncounterable(p,it);if(c.fx.some(f=>f.tr==='N'&&f.op==='sfl')&&(G.resolving||!normalTiming(p)))it.sfl=1;it.g=it.id;if(spent&&!o.copy){it.spent=spent;manaRiders(p,i,c,it)}if(o.pay?.surge)it.surge=true;if(o.pay?.snk&&ep.ret?.[0]?.atk)it.snk=ep.ret[0].atk;if(o.pay?.surge&&ep.ret?.length)it.rmv=ep.ret[0].mv||0;if(o.pay?.fcs<0)usePermit(p,o.pay.fcs);else if(o.pay?.fcs){const s=byId(o.pay.fcs);if(s)s.fct=G.turns}if(ep.sac)it.sac=ep.sac;if(ep.dc?.some(d=>d.k))cxo(it).dc=ep.dc.filter(d=>d.k);/* "the discarded card" of an additional cost */if(o.kick||o.pay?.kick){const k=squadOf(c)?o.pay?.kick||0:o.kick||o.pay.kick;it.kick=kickTimes(c,k);if(twoKicks(kickOf(c)))it.km=k;if(it.kick&&isKicked(c))it.c.kkd=it.kick}if(!paidMana(spent))it.c.npd=1;if(o.copy)it.copy=1;if(o.pay?.md)it.md=o.pay.md;if(o.ex)it.fb=1;if(o.pay?.gr)it.gyn=o.pay.gr.F;if(!c.cr)p.ns=(p.ns||0)+1;if(c.inst||c.sorc){p.isc=(p.isc||0)+1;if(p.rbn===G.turns&&w.z==='hand'&&!o.copy){it.rb=1;delete p.rbn}}
  if(o.pay?.gk==='Fl'||o.pay?.gk==='Ha'||o.pay?.gk==='Js'||o.pay?.gk==='Bm'||(w.z==='gy'&&!c.perm&&!i.gc&&!['Es','Rt'].includes(o.pay?.gk)&&(o.pay?.gk!=='sp'||o.pay.gr.F.includes('x')))||i.xp?.ex||c.fx.some(f=>f.op==='fbx'))it.fb=1;if(o.nx)delete it.fb; // nx: cast from a graveyard and goes back there (Memory Plunder)
  if(o.em)it.em=1;p.sp=(p.sp||0)+1;noteCast(p,it.c,o.f,w.z);if(w.z==='ex'&&!o.copy)p.pfx=G.turns;if(p.flg)p.flg.L=p.flg.L.filter(e=>!(e.one&&(!e.f||fit(i,e.f,p))));if(!c.cr)p.spn=(p.spn||0)+1;
  if(prepared){delete prepared.prepared;it.c.f=1;it.copy=1;it.prepareCast=true}
  if(o.f)it.c.f=1;if(it.x)it.c.x=it.x;if(topExtra)it.gyn=(it.gyn||'')+topExtra;
  if(split){
    it.divided=true;it.shareCount=shares.length;it.fx=shares;
    if(split.a[4])it.fullIf=[split.a[4],split.a[0]];
    for(const f of shares)if(f.tg!=null){
      const t=byId(f.tg);zielt(p,t);
      if(t.c===p.i)queue(p,t,fl(t,'hr'));
      if(!wardPay(p,t.id,0,!o.copy))it.wardFailed=true;
    }
    if(!aimPlayers(p,shares))it.wardFailed=true;
  }
  else if(o.pay?.target!=null&&c.fx.some(f=>f.op==='targetLess')){
    const id=o.pay.target,t=byId(id);
    it.priced=true;
    it.fx=c.fx.filter(f=>f.tr==='S').map(f=>f.op==='K'?{...f,tg:id}:{...f});
    it.targetObjects={[id]:o.pay.objectId};
    if(t){it.ctl=t.c;zielt(p,t);if(t.c===p.i)queue(p,t,fl(t,'hr'))}
    if(!wardPay(p,id,0,!o.copy))it.wardFailed=true;
  }
  else if(p.ai){const fs=c.fx.filter(f=>o.alt?f.tr==='o'+o.alt:f.tr==='S');it.fx=aim(p,mdFx(c,it.md,fs.filter(f=>f.op!=='C')),it);if(o.fx)it.fx=o.fx;const aimedAt=new Set();for(const f of it.fx){const ids=f.tg==null?[]:(f.tgs||[f.tg]).filter(x=>typeof x==='number');if(!ids.every(id=>wardPay(p,id,0,!o.copy))){f.tg=f.tgs=null;continue}for(const id of ids){const t=byId(id);if(!t||aimedAt.has(id))continue;aimedAt.add(id);if(t.c===p.i)queue(p,t,fl(t,'hr'));zielt(p,t)}}if(!aimPlayers(p,it.fx))it.wardFailed=true}
  else if(o.alt)it.alt=o.alt;
  if(o.ctr!=null){
    it.ctr=o.ctr;it.ctl=G.stack.find(s=>s.id===o.ctr)?.p;
    const cost=counterOf(c,it.kick)?.a[1];
    if(cost)it.un=num(cost,p,it);
  }
  if(p.ai&&c.perm)aimAura(p,it);
  G.priorityStart = p.i;
  G.stack.push(bindTargets(it));
  const announced=announce(p,it);
  if(c.fx.some(f=>f.op==='txt')){
    const targets=all().filter(t=>textTarget(p,it.c,t));
    if(p.ai)setTextTarget(it,targets.find(t=>t.c!==p.i&&card(t).land)||targets[0]);
    else if(targets.length)G.prompts.unshift({t:'textChoice',h:p.i,st:it.id,seq:G.nid++,ids:targets.map(t=>t.id)});
  }
  if(c.fx.some(f=>f.tr==='S'&&f.op==='cty')){it.ty=p.ai&&c.fx.some(f=>f.a.includes('non@'))?sparedType(p):p.typ||'';if(!p.ai)G.prompts.unshift({t:'cty',h:p.i,s:c.n,st:it.id})} // "choose a creature type" on a spell: kept on the spell (it.ty)
  log(p.i,`${vai(p)?p.name+' casts':'You cast'} ${c.n}${it.x?` (X=${it.x})`:''}.`);
  const u={id:i.id,c:p.i,o:i.o??p.i,n:c.n,p:+c.p||0,q:+c.q||0,mv:c.cmc+it.x*(c.c.x||0),...(c.c.x&&{x:it.x||0}),nth:p.csl.L.length,san:alive().reduce((n,q)=>n+(q.sp||0),0),t:c.t,paid:paidMana(it.spent),sc:[...'WUBRG'].filter(k=>it.spent?.colors?.[k]>0).length,...(it.c.kkd&&{kk:it.kick}),cols:c.col.length},X={subj:u,xc:p.i,sid:it.id,fz:w.z,...(w.z==='ex'&&i.xl!=null&&{xlk:[i.xl,i.xlo]}),tgs:(it.fx||[]).flatMap(f=>f.tgs||(f.tg!=null?[f.tg]:[])),...((it.fx||[]).some(f=>f.tf!=null)&&{tpl:new Set(it.fx.filter(f=>f.tf!=null).map(f=>f.tf)).size})},S0=G.stack.length;
  const seen=it.c.kkd||it.c.npd?{...i,kkd:it.c.kkd,npd:it.c.npd}:i; // the card as cast: kicked, cast without mana
  if(p.nst)spellRules(p,i,it,w.z,X);
  tapMany(helped); // tapped for convoke, improvise or crew-like help
  queue(p,{...it.c,bf:0},c.fx.filter(f=>f.tr==='cs'),{...X,...(it.kick&&{kick:it.kick}),...(c.c?.x&&{x:it.x||0})});
  for(const m of riderSources(it.spent))if(m.when)queue(p,byId(m.id)?.objectId===m.when.objectId?byId(m.id):m.when,m.rules.map(parseFx).filter(f=>f.tr==='msp'&&costHit(c,f.flt,p,i)),X);
  if(!p.ai)for(const t of[...p.tr])if(t.f.op==='cq'&&t.s===i.id&&!t.f.pay){p.tr=p.tr.filter(y=>y!==t);apply(t.f,p,{...it.c},undefined,{...t.it})}
  for(const q of alive())for(const s of withCmd(q)){if(s.sl>0&&q===p){s.sl--;if(!s.sl)log(p.i,`${card(s).n} awakens.`)}
    const rules=trigRules(s);
    for(const f of rules){const e=f.tr;if(!/^[cC](A|2|A2)?$/.test(e))continue;if(e.endsWith('2')&&p.sp!==2)continue;
      if(!e.includes('A')&&(e[0]==='c')!==(q===p))continue;if(!costHit(c,f.flt,q,seen))continue;const once=/(^|&)o1(!|&|$)/.test(f.cnd||'');
      const own=rules.filter(g=>g.tr===f.tr&&g.flt===f.flt);
      // "tap target creature and put a stun counter on it": a part that uses the target (Z) or the power after a counter (op) belongs to the same ability
      const linked=!f.pay&&!f.m&&!once&&own.slice(1).some(g=>!g.m&&g.cnd===f.cnd&&g.pay===f.pay&&(own[0].op==='die'||g.a?.includes('Z')||g.a?.includes('op')||g.a?.includes('N')||g.op==='xcs'||g.op==='cfr'&&/[xmdt]/.test(g.a?.[0])));
      // "put a counter on ~. Then if it has seven, …": a part whose condition is checked on resolution (>) belongs to the ability before it
      const late=g=>g.cnd?.[0]==='>',under=(b,g)=>(g.cnd||'')===(b.cnd||'')||late(g)&&(!b.cnd||late(b)||g.cnd.slice(1).startsWith(b.cnd+'&'));
      const plain=g=>!g.m&&!g.pay,head=!f.m&&!once&&!f.pay&&own.some(g=>plain(g)&&late(g))&&own.find(g=>plain(g)&&(g===f||under(g,f)));
      const group=head&&own.some(g=>plain(g)&&late(g)&&under(head,g))?own.filter(g=>plain(g)&&under(head,g)):f.m||once||f.pay||linked?own.filter(g=>
        f.m?g.m:once?g.cnd===f.cnd:linked?!g.m&&g.cnd===f.cnd&&g.pay===f.pay:g.pay===f.pay):[f];
      if(group[0]===f)queue(q,s,group,X)}}
  for(const s of[...p.gy])if(card(s).gR&&s.id!==i.id)for(const f of card(s).fx)if(f.op==='bre'&&f.tr==='c'&&costHit(c,f.flt,p,i))queue(p,s,[f],X); // "whenever you cast …, return ~ from your graveyard"
  copyCostTriggers(p,it,paidCopies);
  p.tr.unshift(...announced);
  mgc(p,c);return it;
}
// ---- targets of a person's spell (CR 601.2b–c): modes and targets are chosen when the spell is cast, before
// anyone can respond. Each choice waits in p.tr like the effects of a resolving spell, marked with the spell's stack
// id (ann). The answer is kept on the spell: it.fx carries the targets, so everyone sees them, and it.ann what else was said.
const announceOps=new Set(['K','P','p','b','Q','L','F','t','D','G','S','E','I','H','J','h','ut','cp','ct','dbc','pvn','nbl','pc','fz','rg','gd','bpt',
  'swp','hnd','gdc','dhd','vil','cn','bcr','shp','tup','tdn','pil','lkd','itr','shuffleGY','tou','rt','lkw','nby','nbs','mbk','hi','ana','anv','shc','kd','nrt','gxt','cdm','dpw','xse','zg','ncO','e','lookHand','tn','xp','lac','wkt','mva','mc','at','k','rsk','mvc','rca','eck','pcs','cbt','oac','tgp','apc','ru','pst','lsg','lse','lsx','bcp','frp','ply','gcm','dnt','swc','eqa','xfc','xpl','xcn','nbk','ltk','una','Z','xnn','sch','dnn','nrv','tnv','xlb','apl','mco','clr','tcp','hcf','cgc','rch','rol']);
// the creature type a computer player names when creatures of every other type are hit: the one that keeps most of
// its own side and least of the others'
function sparedType(p){
  const T=new Set(p.bf.filter(i=>card(i).cr).flatMap(i=>ctyp(card(i))).filter(t=>t!=='*'));
  let best=p.typ||'',top=0;
  for(const t of T){
    const v=all().filter(i=>card(i).cr&&isT(card(i),t)).reduce((n,i)=>n+val(i)*(i.c===p.i?1:-.8),0);
    if(v>top){top=v;best=t}
  }
  return best;
}
// the effects a person's instant or sorcery has when it resolves, each with its number (ax)
function spellEffects(it){
  const c=card(it.c),counters=!c.perm&&modalCtr(c);
  return mdFx(c,it.md,c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&(f.op!=='C'||counters&&f.m))).map((f,ax)=>({...f,ax}));
}
function announces(t){ // is this waiting effect chosen for while casting?
  const f=t.f,why=untargetedChoices[t.n]||'';
  if(f.op==='mo')return !f.pay&&!t.pw;
  if(f.pay||!announceOps.has(f.op)||f.op==='e'&&f.a[0]!=='1'||f.op==='eqa'&&(f.a[3]||'').includes('n'))return false;
  if(why.includes('g')&&'Jh'.includes(f.op)||why.includes('p')&&f.op==='cp'||why.includes('u')&&f.op==='ut'||why.includes('k')&&f.op==='k')return false;
  return typeof choosesTarget==='function'&&choosesTarget(t);
}
function announce(p,it){
  if(p.ai||G.sim||it.trig||it.divided||it.priced||typeof choosesTarget!=='function')return [];
  const c=card(it.c),own=p.tr;
  let fs,T;
  if(c.perm){
    if(!c.aura||c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')))return [];
    fs=[{...auraTarget(c),ax:0}];
    T=[{id:G.nid++,s:it.c.id,n:c.n,src:{...it.c},f:fs[0],it:{}}];
  }else{
    if(c.fx.some(f=>f.op==='txt'))return [];
    fs=spellEffects(it);
    p.tr=[];
    try{queue(p,it.c,fs,it);T=p.tr}finally{p.tr=own}
  }
  T=T.filter(t=>(t.ann=it.id,announces(t)));
  if(T.length){it.ann={x:{}};it.fx=fs.map(f=>({...f}))}
  return T;
}
// A copy keeps the modes and the targets; its controller may choose new ones right away (CR 707.10c). Skipping keeps them.
function announceCopy(p,it){
  if(it.priced||it.trig)return;
  const old=it.ann;
  delete it.ann;
  if(p.ai||typeof choosesTarget!=='function')return;
  it.c.c=p.i;
  if(!old){delete it.fx;p.tr.unshift(...announce(p,it));return}
  it.ann=structuredClone(old);it.fx=structuredClone(it.fx);
  const own=p.tr;
  p.tr=[];
  try{queue(p,it.c,it.fx.filter(f=>it.ann.x[f.ax]),it);own.unshift(...p.tr.filter(t=>(t.ann=it.id,announces(t))))}finally{p.tr=own}
}
// the computer's choices for a spell a person has cast but not finished (the seat changed hands)
function finishCast(p,it){
  const c=card(it.c);
  delete it.ann;
  if(c.perm)aimAura(p,it);
  else it.fx=aim(p,mdFx(c,it.md,c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&f.op!=='C')),it);
  bindTargets(it);
}
// the computer names what its Aura spell enchants when it casts it
function aimAura(p,it){
  const c=card(it.c);
  if(!c.aura||c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')))return;
  const h=auraHost(p,it.c,true);
  if(h)it.fx=[{...auraTarget(c),...(h.pl!=null?{tf:h.pl}:{tg:h.id})}];
}
// the answer x to one of these choices: {tg, tgs, tf, …}, {skip} or {modes}
// The effects of the chosen modes in printed order. A mode chosen again gets its own numbers (ax), so that every
// repetition keeps its own target.
const REPEAT=100;
const chosenModes=(opts,ids)=>{
  const seen={};
  return [...ids].sort((a,b)=>a-b).flatMap(n=>{
    const k=seen[n]=(seen[n]??-1)+1;
    return opts[n].map(f=>f.ax==null||!k?{...f}:{...f,ax:f.ax+k*REPEAT});
  });
};
function announceAnswer(p,t,x){
  const it=G.stack.find(s=>s.id===t.ann);
  if(!it?.ann)return;
  if(x.modes){
    it.ann.modes=[...x.modes].sort((a,b)=>a-b);
    const at=it.fx.findIndex(f=>f.m),plain=it.fx.filter(f=>!f.m);
    const parts=chosenModes(t.opts,it.ann.modes).map(f=>({...it.fx.find(y=>y.ax===f.ax%REPEAT),ax:f.ax,m:0}));
    it.fx=[...plain.slice(0,at),...parts,...plain.slice(at)];
    return;
  }
  const {tg,tgs,tf,...rest}=x,f=it.fx.find(f=>f.ax===t.f.ax);
  if(x.skip&&it.copy&&it.ann.x[t.f.ax])return; // a copy keeps its target
  it.ann.x[t.f.ax]=rest;
  if(!f)return;
  if(x.skip){it.fx=it.fx.filter(y=>y!==f);return}
  delete f.tg;delete f.tgs;delete f.tf;
  Object.assign(f,tgs?{tgs,tg:typeof tgs[0]==='number'?tgs[0]:null}:tf!=null?{tf}:{tg});
  bindTargets(it);
  const names=(tgs||[tf!=null?'p'+tf:tg]).map(id=>typeof id==='string'?nm(G.players[+id.slice(1)]):where(id)?card(where(id).c).n:'').filter(Boolean);
  if(names.length)log(p.i,`${t.n} targets ${group(names)}.`,'q');
}
// hand the choices made while casting to the effects that wait now that the spell resolves
function giveChoices(p,it,{x,modes}){
  for(const t of p.tr)if(t.s===it.c.id&&!t.ann&&(t.f.ax!=null||t.opts||t.f.op==='at')){
    if(t.f.op==='at'&&t.f.ax==null)t.f.ax=0;
    t.chosen=x;
    if(t.opts&&modes)t.modes=modes;
  }
}
// at resolution: what was chosen for every effect, without the targets that are no longer legal (CR 608.2b)
function announcedChoices(p,it){
  if(!it.ann)return null;
  const legal=id=>{
    if(typeof id==='string'){const q=G.players[+id.slice(1)];return mayAim(p,q)}
    const w=where(id);
    if(!w||it.targetObjects&&id in it.targetObjects&&(w.c.objectId??0)!==it.targetObjects[id])return false;
    return w.z!=='bf'||(w.c.c===p.i||!has(w.c,'X'))&&!prot(w.c,it.c);
  };
  const x={};
  let all=0,left=0;
  for(const k in it.ann.x){
    const a=it.ann.x[k],f=(it.fx||[]).find(f=>f.ax===+k);
    if(a.skip){x[k]=a;continue}
    const ids=f?f.tgs||[f.tf!=null?'p'+f.tf:f.tg]:[],ok=ids.filter(legal);
    all++;
    if(!ok.length){x[k]={gone:1};continue}
    left++;
    x[k]={...a,...(f.tgs?{tgs:ok}:f.tf!=null?{tf:f.tf}:{tg:f.tg})};
  }
  return {x,modes:it.ann.modes,fizzles:all>0&&!left};
}
// "whenever you cast a spell that targets …" for a spell whose targets are chosen after casting (your own spells): fired once its target is known
// more: the spell has other targets too
function stgFire(p,sp,ids,more){
  const c=card(sp);
  if(!c)return;
  const X={subj:{id:sp.id,c:p.i,n:c.n,mv:c.cmc,t:c.t,p:+c.p||0,q:+c.q||0},xc:p.i,tgs:ids,...(more&&{tpl:+more})};
  for(const q of alive())for(const s of withEm(q)){
    const rules=card(s).fx.filter(f=>(f.tr==='cA'||f.tr===(q===p?'c':'C'))&&f.cnd?.includes('stg')&&costHit(c,f.flt,q,sp)),seen=new Set();
    // the parts of one ability stay together, if a cost is paid for them or they belong to "once each turn"
    for(const f of rules){
      const key=f.pay||/(^|&)o1/.test(f.cnd)?f.tr+'|'+(f.flt||'')+'|'+f.cnd+'|'+(f.pay||''):null;
      if(key&&seen.has(key))continue;
      if(key)seen.add(key);
      queue(q,s,key?rules.filter(g=>g.tr===f.tr&&g.flt===f.flt&&g.cnd===f.cnd&&g.pay===f.pay):[f],X);
    }
  }
}
// zty: you or a permanent you control becomes the target of a spell or ability an opponent controls, once for each such target
function youAimed(p,P){for(const s of [...P.bf])queue(P,s,fl(s,'zty'),{xc:p.i})}
// A player becomes the target. N:wdp,COST: ward for that player. False: the cost wasn't paid, the spell or ability is countered.
function aimPlayers(p,fs){
  let ok=true;
  for(const k of new Set(fs.map(f=>f.tf).filter(k=>k!=null&&k!==p.i))){
    const P=G.players[k];
    if(!P||P.dead)continue;
    youAimed(p,P);
    if(!wardPlayer(p,P))ok=false;
  }
  return ok;
}
// becoming the target of a spell or ability: zsa on the permanent itself, zia on another card for an opponent's spell or ability
const zielA=(p,i)=>{
  if(!i)return;
  const P=G.players[i.c];
  if(i.c!==p.i)youAimed(p,P);
  const L=fl(i,'zsa');
  queue(P,i,L,{subj:info(i),xc:p.i,...(L.some(f=>f.op==='cts')&&{onTrigger:1})}); // "counter that spell or ability" waits above it
  if(i.c!==p.i)for(const s of [...P.bf])queue(P,s,fl(s,'zia').filter(f=>fit(i,f.flt,P)),{subj:info(i),xc:p.i});
  targeted('zta',p,i);
};
// zta=FILTER: any permanent becomes the target of a spell or ability, zts=FILTER: of a spell. Who controls the source: condition tby!Y, tby!O
function targeted(tr,p,i){
  for(const q of alive())for(const s of [...q.bf]){
    const L=fl(s,tr).filter(f=>fit(i,f.flt,q));
    if(L.length)queue(q,s,L,{subj:info(i),xc:p.i});
  }
}
// zi=FILTER: a permanent you control becomes the target of an opponent's spell
function foeSpellAims(p,i){const P=G.players[i.c];for(const s of [...P.bf])queue(P,s,fl(s,'zi').filter(f=>fit(i,f.flt,P)),{subj:info(i),xc:p.i})}
const zielt=(p,i)=>{queue(G.players[i.c],i,fl(i,'zs'),{subj:info(i),xc:p.i});targeted('zts',p,i);zielA(p,i);if(i.c!==p.i)foeSpellAims(p,i)};
/* a counter effect can hit this spell: its kind (a[0]) and an optional filter (a[2], "spell with mana value 2") */
// "Counter target spell unless …. If ~ was kicked, counter it instead" (request 341): the counter effect that counts
const KIK=/^\^?kik$/,counterOf=(c,kick,it,p)=>{const A=K(c,'C','S'),L=A.filter(f=>!f.m);return L.find(f=>f.cnd===(kick?'kik':'^kik'))||L.find(f=>!KIK.test(f.cnd||''))||(it&&!modalCtr(c)?A.find(f=>ctrOk(f,it,p)):undefined)}; // it: for a card whose modes all counter something
// What the counter effect f of p can hit. C,KIND+LETTERS,UNLESS,FILTER,DEST,DESTFILTER,AIMS,SOURCE,WHO (requests 504 and 505). KIND - : no
// spells; LETTERS: a activated, t triggered, l loyalty abilities, from a source that fits SOURCE. AIMS: what the spell or ability targets,
// see aimsFit. WHO with O: an opponent controls it; with u: "up to one". self: the permanent with the effect.
function ctrOk(f,it,p,self){
  if(!it)return false;
  const [k,which='']=f.a[0].split('+'),aims=f.a[5],from=f.a[6],who=f.a[7]||'';
  if(who.includes('O')&&it.p===p?.i||aims&&!aimsFit(it,aims,p,self))return false;
  if(it.trig||it.ab)return !!which&&it.fx?.[0]?.tr!=='S'&&(which.includes(it.ab?'a':'t')||which.includes('l')&&!!it.ab&&it.fx?.[0]?.tr[0]==='L')&&(!from||fit(it.c,from,p));
  const c=card(it.c);
  return(k==='A'||(k==='c'&&c.cr)||(k==='n'&&!c.cr)||(k==='i'&&(c.inst||c.sorc))||(k==='s'&&!c.cr&&!c.land))&&(!f.a[2]||costHit(c.c?.x&&it.x?{...c,cmc:c.cmc+it.x*c.c.x}:c,f.a[2],G.players[it.p],it.c)); // on the stack an X spell's mana value includes X
}
// AIMS, joined with +: Y you, P a player, S the permanent with the effect, otherwise a filter for a permanent, from p's point of view
const aimsFit=(it,aims,p,self)=>{
  const T=targetsOf(it);
  return aims.split('+').some(a=>T.some(t=>typeof t==='string'?a==='P'||a==='Y'&&+t.slice(1)===p?.i:a==='S'?t===self:a!=='P'&&a!=='Y'&&!!byId(t)&&fit(byId(t),a,p)));
};
// What a person carries out without the stack (attaching an Equipment, a choice made while resolving) is stopped at once
// by a "counter that spell or ability" trigger of the permanent just chosen.
function counteredAtOnce(p,x,src){
  const ids=x.tgs||[x.tg],hit=(s,f)=>f?.op==='cts'&&s.it?.xc===p.i&&ids.includes(s.it.subj?.id);
  for(const q of [null,...G.players]){
    const L=q?q.tr||[]:G.stack,k=L.findIndex(s=>!q?s.pendingAP&&hit(s,s.fx[0]):hit(s,s.f));
    if(k<0)continue;
    const s=L.splice(k,1)[0];
    log(s.p??q.i,`${card(s.c||s.src).n} counters an ability of ${card(src).n}.`,p.i===HU?'bad':'good');
    return true;
  }
  return false;
}
// what an ability on the stack is worth to the player who controls it
let worthDepth=0; // a counter ability is worth what it counters
function abilityWorth(it){
  if(worthDepth>3)return 0;
  worthDepth++;
  try{return (it.fx||[]).concat((it.rest||[]).map(t=>t.f)).reduce((s,f)=>s+Math.max(0,fxScore(G.players[it.p],f,{...it.it,id:it.c.id})||0),0)}finally{worthDepth--}
}
// what p could counter with this effect, the best of the opponents' first; own things last
function counterPool(p,f,self){
  const L=G.stack.filter(s=>ctrOk(f,s,p,self)).reverse();
  return p.ai?L.map(s=>[s,s.p===p.i?-1:s.trig?abilityWorth(s):imp(s)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]):L;
}
// asks which one; null: none (there is nothing, or "up to one")
function chooseCounter(p,src,f,g,optional){
  const L=counterPool(p,f,src.id);
  if(!L.length)return null;
  const none=optional||(f.a[7]||'').includes('u'),foe=L.findIndex(s=>s.p!==p.i);
  const k=rulePick(p,['counterTrigger',src.id,g,L.map(s=>s.id)],'Choose what to counter with '+card(src).n,
    [...L.map(s=>card(s.c).n+(s.trig?' (ability)':'')+' #'+s.id),...(none?['None']:[])],foe<0&&none?L.length:Math.max(0,foe),null,
    [...L.map(s=>({...cardChoice(s.c),stackId:s.id})),...(none?[null]:[])]);
  return L[k]||null;
}
// a non-modal counter spell's instruction with a target of its own ("Return target permanent to its owner's hand")
const otherCounterTarget=f=>f.tr==='S'&&!f.m&&('KSJt'.includes(f.op)||f.op==='ut'||f.op==='h'&&f.a[3]==='t'||'Pp'.includes(f.op)&&f.a.includes('T'));
function counterTargets(c,kick,p=G.players[HU]){ // kick undefined: with or without the kicker
  const one=kick==null?null:counterOf(c,kick),modes=one?[one]:K(c,'C','S');
  return G.stack.filter(s=>modes.some(f=>f&&ctrOk(f,s,p))).reverse();
}
function canCounter(q,it){
  const c=card(it.c);if(ucnt(it))return null;
  const L=[];
  for(const h of q.hand)for(const f of K(card(h),'C','S')){
    if(!ctrOk(f,it,q,h.id))continue;
    const pay=withCountered(it,()=>canCast(q,h));if(pay&&KIK.test(f.cnd||'')&&counterOf(card(h),pay.kick)!==f)continue;if(pay)L.push({h,f,pay});
  }
  return L.sort((a,b)=>card(a.h).cmc-card(b.h).cmc)[0]||null;
}
// a spell a copy spell can hit; copy spells themselves don't count, otherwise they copy each other forever
const csNur=c=>c.fx.some(f=>f.tr==='S'&&f.op==='cs'&&!f.m);
const csZiel=(p,w)=>copyable(p,w)[0];
const pdZ=p=>{const L=[...G.stack].reverse().filter(s=>!s.trig&&s.ctr==null&&!card(s.c).perm);return L.find(s=>s.p!==p.i)||L[0]};
function aiCounter(it,q){
    const who=G.players[it.p];
    if(smart(q))return kiCounter(it,q);
    const x=canCounter(q,it);if(!x)return false;
    let go=false;
    if(it.ctr!=null){const t=G.stack.find(s=>s.id===it.ctr);go=!!t&&t.p===q.i&&imp(t)>=5&&rnd()<.75}
    else{
      let s=it.trig?abilityWorth(it):imp(it);const aimMe=(it.fx||[]).some(f=>f.tg!=null&&byId(f.tg)?.c===q.i);
      if(aimMe)s+=1.5;if(isTop(who))s+=.7;else s-=.8;
      if(!who.ai)s+=[-1,0,.8][G.opts.lvl];
      go=s>=CT[G.opts.lvl]&&rnd()<[.6,.8,.95][G.opts.lvl];
    }
    if(go){const u=x.f.a[1];cast(q,x.h,{pay:x.pay,ctr:it.id,fx:aim(q,card(x.h).fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!f.m),it)});if(u)G.stack.at(-1).un=numAI(u,q);return true}
  return false;
}
// can this human do anything at instant speed now: cast an instant or flash card, or use an ability that isn't a mana
// ability. Only skip a response when we can rule it out. The coarse 's'
// encoding includes ability counters; 'i' also covers some enchantments.
function smartStackTarget(c,p){
  if(c.un||c.back||c.fx.some(f=>f.m||f.tr[0]==='y'||f.tr[0]==='o'||f.op==='?'))return true;
  const counter=c.fx.find(f=>f.tr==='S'&&f.op==='C'&&!f.cnd);
  if(!counter)return !csNur(c)||G.stack.length>0;
  const kind=counter.a[0];
  if(!kind.includes('+')&&!['A','c','n'].includes(kind))return true;
  // Even an uncounterable spell can be targeted. Check below the top too.
  return G.stack.some(s=>ctrOk(counter,s,p));
}
function canAnswer(p){
  if(splitSecondActive())return false;
  return [...p.hand,...p.ex.filter(i=>i.preparedBy!=null),...(sneakTime(p)?p.cmd.filter(sneakAlt):[])].some(h=>{
    const c=card(h);
    if(sneakPay(p,h))return true;
    if(!c.inst&&!c.fx.some(f=>f.op==='flashCost')&&!hasFlash(p,h))return false;
    return smartStackTarget(c,p)&&!!canCast(p,h,null,{checkAlternatives:true});
  })||[...p.bf,...openAb(p)].some(i=>abilsFor(p,i).some(f=>f.tr[0]==='a'&&!manaActivation(f)&&!card(i).fx.some(g=>g.op==='sor')&&!!abil(p,i,f)));
}
function needMe(it,k=HU,available=()=>canAnswer(G.players[k])){
  if (G.priority && G.priority.id === it.id && G.priority.seat !== k) return false;
  const me=G.players[k];if(me.ai||me.dead||it.okh?.[k])return false;if(it.hold?.[k])return true;
  if(it.p===k)return!it.trig&&!it.copy&&copyChance(me,it);
  if(G.opts.stop!=='all'&&!available())return false;
  if(it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===k)return true;
  if((it.fx||[]).some(f=>hits0(f,it,k)))return true;
  if(it.trig&&countersAbility(me,it))return true;
  if(it.trig)return G.opts.stop==='all'&&it.p!==k&&me.hand.some(h=>{const c=card(h);return(c.inst||c.kw.includes('f'))&&!!canCast(me,h)});
  if(G.opts.stop==='all')return true;
  return imp(it)>=3&&(!!canCounter(me,it)||copyChance(me,it));
}
// can this person counter this ability with a card in hand or an ability of a permanent?
function countersAbility(p,it){
  const hits=(i,f)=>f.op==='C'&&f.a[0].includes('+')&&ctrOk(f,it,p,i.id);
  return p.hand.some(h=>(card(h).inst||hasFlash(p,h)||card(h).kw.includes('f'))&&card(h).fx.some(f=>/^[Se]$/.test(f.tr)&&hits(h,f))&&!!canCast(p,h,null,{checkAlternatives:true}))||
    p.hand.some(h=>card(h).fx.some(f=>/^y./.test(f.tr)&&hits(h,f)))||
    p.bf.some(i=>card(i).fx.some(f=>f.tr[0]==='a'&&hits(i,f)&&!!abil(p,i,f)));
}
// A checkpoint belongs after the whole resolution, including nested effects.
function resolve(){
  const previous = G.resolving;
  G.resolving = true;
  try { resolveEntry(); } finally { G.resolving = previous || false; }
  sba();
}
function resolveEntry(){const t=G.stack.at(-1);if(t&&!t.trig&&card(t.c).cpy)G.rsp=structuredClone({...t,spent:undefined});if(t?.ty==null)return resolve1();const p=G.players[t.p],o=p.typ;p.typ=t.ty;try{return resolve1()}finally{p.typ=o}} // a spell's chosen type stands in for the player's (@) while it resolves
// Effects such as drawing or small life gain write no line of their own. An ability that left none gets one with what
// everyone at the table can see: life totals and hand sizes, never which cards.
function abilityLog(p,it){
  if(G.sim)return()=>{};
  const lines=G.lc,before=G.players.map(q=>[q.life,q.hand.length]),name=card(it.c).n;
  return()=>{
    if(G.lc!==lines||G.prompts.length)return;
    const L=G.players.flatMap((q,k)=>{
      const life=q.life-before[k][0],cards=q.hand.length-before[k][1],who=G.net||q.ai?q.name:'you',R=[];
      if(life)R.push(`${who} ${life>0?'+':'−'}${Math.abs(life)} life`);
      if(cards)R.push(`${who} ${cards>0?'+':'−'}${Math.abs(cards)} card${Math.abs(cards)>1?'s':''} in hand`);
      return R});
    log(p.i,`${name}: ${L.join(', ')||'ability resolves'}.`,'q');
  };
}
// a computer player's spell or ability whose targets are all gone does nothing (CR 608.2b). One that never had a target
// ("up to two target creatures", nobody there) carries out the rest.
function targetsGone({fx,targetObjects}){
  // target cards in a graveyard that have to be there (G,1 without "up to"): without any, nothing could be cast or triggered
  if(!Object.keys(targetObjects||{}).length&&[fx?.[0]].some(f=>f?.op==='G'&&f.a[0]==='1'&&f.tg===-1&&!/^[^=]/.test(f.a[3]||'')))return true;
  if(!Object.keys(targetObjects||{}).length||fx?.some(f=>f?.op==='swc'&&f.a[4]==='x'))return false; // swc…x: "this ability still resolves if its target becomes illegal"
  const aimed=(fx||[]).filter(f=>f.tg!=null||f.tf!=null||f.tgs);
  return aimed.length>0&&aimed.every(f=>f.tf==null&&(f.tgs?!f.tgs.length:f.tg===-1));
}
function resolve1(){
  nextEvent(); // event number: what happens while one spell or ability resolves counts as one event ("whenever one or more …")
  for(const s of G.stack)if(s.hb)delete s.hb;
  const it=G.stack.pop();if(!it)return;checkTargets(it);if(it.fx?.some(f=>f.tf!=null&&!G.players[f.tf].dead&&!mayAim(G.players[it.p],G.players[f.tf],it))){it.fx=it.fx.filter(f=>!(f.tf!=null&&!G.players[f.tf].dead&&!mayAim(G.players[it.p],G.players[f.tf],it)));log(it.p,'That player can’t be targeted.','q')}if(G.players[it.p].ai)for(const f of it.fx||[])if(f.tg!=null){const lost=(f.tgs||[f.tg]).filter(id=>{const t=byId(id),hx=t&&t.c!==it.p&&has(t,'X');return t&&(hx||prot(t,it.trig?{...it.c,c:it.p}:it))&&(log(it.p,`${card(t).n} has ${hx?'hexproof':'protection'}, ${card(it.c).n} loses this target.`,'q'),1)});if(lost.length){if(f.tgs){f.tgs=f.tgs.filter(id=>!lost.includes(id));f.tg=f.tgs[0]??-1}else f.tg=-1}}
  const p=G.players[it.p],c=card(it.c);
  if(it.trig&&!it.divided){const source=byId(it.c.id),src=source&&source.objectId===it.c.objectId?source:it.c;
    const h={...it.it,id:it.c.id,g:it.it?.g??it.id};
    const counter=h.ctr!=null&&it.fx[0]?.op==='C'&&!it.fx[0].m?it.fx[0]:null;
    if(counter){
      if(!ctrOk(counter,G.stack.find(s=>s.id===h.ctr),p,it.c.id)&&![...it.fx,...(it.rest||[]).map(t=>t.f)].some(f=>f.tg!=null||otherCounterTarget({...f,tr:'S'})))return;
      if(it.counterPaid)it.fx=it.fx.filter(f=>f!==counter);
    }
    if(!lateGate(p,it,src,h))return;
    if(it.wardFailed){log(p.i,`${card(it.c).n} is countered: the cost for its target wasn’t paid.`,'q');return}
    if(p.ai&&targetsGone(it)){log(p.i,`${card(it.c).n}: its target is no longer legal, it does nothing.`,'q');return}
    const quiet=abilityLog(p,it);
    if(it.hum){for(let k=it.k||1;k-->0;)for(const f of it.fx)apply(f,p,src,it.v,h);if(it.fx[0]?.op==='L')G.drain=h.drain??it.v;
      if(it.rest){for(const t of it.rest)t.it={...t.it,g:h.g,targetController:h.targetController};if(p.ai){for(const t of it.rest)for(let k=t.k||1;k-->0;)apply({...t.f,pay:null},p,byId(t.s)||t.src,undefined,{...t.it,id:t.s})}else p.tr.unshift(...it.rest)}}else runFx(p,src,it.fx,h);quiet();return}
  if(it.divided){
    const shares=it.fx.filter(f=>{
      if(f.tf!=null)return mayAim(p,G.players[f.tf],it);
      const t=byId(f.tg);
      return divideLegal(p,it.c,t,f.a[0],f.a[4]);
    });
    if(!it.wardFailed&&(shares.length||it.shareCount===0)){
      const ctx=it.trig?{...it.it,id:it.c.id}:it;
      if(it.price&&!payDivided(p,it,ctx))return;
      const rest=it.trig?it.after||[]:c.fx.filter(f=>f.tr==='S'&&f.op!=='divide'),quiet=rest.every(quietAfter);
      together(()=>{
        // "If …, instead it deals 7 damage to each of those permanents and/or players"
        const full=it.fullIf&&cond(it.fullIf[0],p,it.c,ctx)?'#'+num(it.fullIf[1],p,ctx):null;
        runFx(p,it.c,full?shares.map(f=>({...f,a:[f.a[0],full,...f.a.slice(2)]})):shares,ctx);
        if(quiet)runFx(p,it.c,rest,ctx);
      });
      if(rest.length&&!quiet)queue(p,it.c,rest,ctx);
      if(it.trig)return;
    }
    if(!it.trig&&!it.copy)spDone(it,c);
    return;
  }
  if(it.priced){
    const f=it.fx.find(f=>f.op==='K'),target=byId(f.tg);
    if(!it.wardFailed&&costTargetLegal(p,it.c,f,target))
      runFx(p,it.c,it.fx.map(resolvingCondition),it);
    if(!it.copy)spDone(it,c);
    return;
  }
  if(c.fx.some(f=>f.op==='txt')){
    resolveText(it,p,c);
    if(!it.copy)spDone(it,c);
    return;
  }
  const mdC=!p.ai&&!c.perm&&modalCtr(c); // a person's modal spell: "counter" is one of the modes, chosen when it resolves
  if(it.ctr!=null&&!mdC&&!it.counterPaid){
    const aimed=G.stack.find(s=>s.id===it.ctr),fx=counterOf(c,it.kick,aimed,p)||counterOf(c,it.kick)||(modalCtr(c)?undefined:K(c,'C','S')[0]);
    // Only a spell without any other target is removed for its illegal counter target (CR 608.2b).
    if(fx&&!ctrOk(fx,aimed,p)){
      if(!c.fx.some(otherCounterTarget)){
        if(!it.copy)unresolved(it);
        return;
      }
    }else counterIt(p,it.ctr,it.un,c.n,fx,it,c.fx);
  }
  if(it.wardFailed){
    log(p.i,`${c.n} is countered: the cost for its target wasn’t paid.`,'q');
    if(!it.copy)unresolved(it);
    return;
  }
  const chosen=!p.ai&&announcedChoices(p,it);
  const host=p.ai&&c.aura&&it.fx?.find(f=>f.op==='at');
  const gone=p.ai&&!c.perm&&targetsGone(it);
  if(chosen?.fizzles||gone||host&&(host.tf!=null?G.players[host.tf].dead:!byId(host.tg)||!canHold(byId(host.tg),it.c,p))){
    log(p.i,`${c.n}: its target is no longer legal, it does nothing.`,'q');
    if(!it.copy)unresolved(it);
    return;
  }
  if(c.perm&&!it.copy&&!payEntry(it.c,p)){toZone(it.c,'gy');return}
  if(c.perm){
    const i={id:it.c.id,objectId:nextObject(),k:it.c.k,o:it.c.o,c:p.i,sick:1};if(G.hst?.[i.id]===G.turns)i.kw=(i.kw||'')+'H';if(it.c.cmd&&!it.copy)i.cmd=1;if(it.copy)i.tk=1;else if(it.spent)i.spent=it.spent;if(it.surge)i.surge=true;if(it.c.kkd)i.wk=it.km||1;if(it.c.vr==='fd'||it.c.vr==='bw')i.vr=it.c.vr;if(it.c.f)i.f=1;
    if(it.c.pt)[i.bp,i.bq]=it.c.pt.split('/').map(Number);if(it.c.pt)i.prt=1;if(it.sfl)i.sfl=1;if(it.warp)i.eot='w';if(it.hasty)i.kw=(i.kw||'')+'H';if(it.dash){i.eot='h';i.kw=(i.kw||'')+'H'}if(it.blz){i.eot='s';i.kw=(i.kw||'')+'H';(i.gx??=[]).push('dS:D,1,Y')}enter(i,it.x,{cast:{from:it.from,kick:it.kick,...(it.km&&{km:it.km}),...(it.surge&&{surge:true}),...(it.rmv!=null&&{rmv:it.rmv}),...(it.esc&&{esc:1}),ms:it.ms,...(it.cpl&&{cpl:it.cpl}),rider:it.rider}});if(it.cex)copyExcept(i,it.cex,it);if(it.eosac)i.eot='s';if(it.gyn&&!it.copy)gyEnter(i,it.gyn);if(it.from&&!it.copy)i.cff=it.from;if(!it.copy)i.wasCast=1;p.bf.push(i);if(it.snk)sneakIn(i,it);if(chosen&&c.aura)i.aimed=1;etb(i,host?{...it,host:host.tf!=null?{pl:host.tf}:byId(host.tg)}:it);
    if(chosen)giveChoices(p,it,chosen);
    if(byId(i.id)&&!c.land)aiInstants('perm',i);
  }else{
    if(p.ai){for(const f of it.fx||[])if(f.tg!=null)it.ctl=byId(f.tg)?.c??it.ctl;runFx(p,it.c,(it.fx||[]).map(resolvingCondition),it);if(!it.copy)spDone(it,c)}
    else{if(mdC)it.mdc=1;queue(p,it.c,spellEffects(it),it);if(chosen)giveChoices(p,it,chosen);if(!it.copy)hint(p,it.c,c);if(!it.copy)spDone(it,c)}
    if(!p.ai&&c.fx.some(f=>f.op==='W'))G.wiped=1;
  }
  sba();
}
// where a resolved instant or sorcery goes: flashback exile, buyback hand, rebound exile (cast again next upkeep)
// The stack entry is already popped, but a human may still have to choose
// targets or finish later instructions. Keep the card out of all zones until then.
function spellPending(end){
  const p=G.players[end.p];
  return !p.dead&&(p.tr.some(t=>t.it?.g===end.g&&t.s===end.c.id)||
    G.prompts.some(t=>t.t!=='block'));
}
// a spell that didn't resolve: no buyback, no rebound, and an adventure doesn't stay in exile to be cast
const unresolved=it=>toZone(it.c,it.fb?'ex':'gy',true);
function spDone(it,c){
  const pdg=paradigm(c,it),rb=!pdg&&rebounds(it,c);
  const end={p:it.p,g:it.g,c:it.c,...(it.returnTo&&{back:it.returnTo}),...(it.exw&&{exw:it.exw}),rb,...(pdg&&{pdg:1}),z:it.fb||rb||pdg?'ex':it.kick&&kickOf(c)?.a[1]==='b'?'hand':'gy'};
  if(spellPending(end))(G.spellEnds??=[]).push(end);
  else finishSpell(end);
}
function finishSpell(end){
  const dest=G.cx?.[end.g]?.spellZone;
  // Flashback replaces any departure. Rebound only replaces a graveyard move.
  const z=end.z==='ex'&&!end.rb?'ex':dest||end.z;
  // "exile that card instead of putting it into your graveyard as it resolves. If you do, return it to your hand …"
  const back=end.back&&(z==='gy'||z==='ex'&&end.z==='ex'&&!end.rb);
  const held=end.exw&&!back&&z==='gy';
  toZone(end.c,back||held?'ex':z==='bot'?'lib':z);
  if(held){const w=where(end.c.id);if(w?.z==='ex'){w.c.xl=end.exw.id;if(end.exw.o!=null)w.c.xlo=end.exw.o;if(end.exw.n)w.c.xct=end.exw.n}}
  const sus=G.cx?.[end.g]?.spellSus;
  if(sus&&z==='ex'&&!end.rb){const w=where(end.c.id);if(w?.z==='ex')suspendCard(w.c,sus,card(end.c).n)}
  if(back){const w=where(end.c.id);if(w?.z==='ex')(G.nes??=[]).push({id:w.c.id,object:w.c.objectId??0,z:'ex',p:end.back.p,act:'h',how:'',n:end.back.n})}
  if(dest==='lib')shuffle(G.players[end.c.o].lib);
  if(end.rb&&!dest){const w=where(end.c.id);if(w?.z==='ex')w.c.rbd=1}
  if(end.pdg)beginParadigm(end.c,G.players[end.p]);
  if(G.cx?.[end.g]?.enc)encodeCard(end.c,G.cx[end.g].enc);
}
function finishReadySpells(){
  const pending=G.spellEnds;
  delete G.spellEnds;
  for(const end of pending){
    if(spellPending(end))(G.spellEnds??=[]).push(end);
    else finishSpell(end);
  }
}
function toZone(c,z,failed){ // move a card from the stack to a zone
  if(c.t!=null)return;const own=G.players[c.o],n={id:c.id,objectId:nextObject(),k:c.k,o:c.o,c:c.o};
  if(c.cmd)n.cmd=1;
  if(!failed&&c.f&&z==='gy'&&card({k:c.k}).mode==='Adv'){z='ex';n.adv=1}
  // Nexus of Fate: shuffled into the library instead, also from the stack (move() does the same for every other zone)
  const shuffled=z==='gy'&&!!dbk(c.k)?.fx.some(f=>f.op==='shl');if(shuffled){z='lib';log(c.o,`${card(c).n} is shuffled into the library.`,'q')}
  if(z==='gy'&&card(c).dxA)z='ex';
  const by=z==='gy'&&graveExiles(c,c.o,'stack');
  if(by||z==='gy'&&own.fcl===G.turns){z='ex';if(by&&voidMark(by))n.voi=1}
  z=commanderDestination(n,z);
  if(z==='top')own.lib.unshift(n);else own[z].push(n);
  if(shuffled&&z==='lib')shuffle(own.lib);
  if(z==='gy'){n.gz='stack'+G.turns;gyArrival(n,'stack')}
  if(n.cmd && !own.dead && z!=='cmd'){
    if(own.ai&&z!=='gy'&&z!=='ex')move(n,'cmd',{force:1});
    else if(!decisionFrame||z==='gy'||z==='ex')commanderChoice(n,z==='top'?'lib':z);
  }
}

