// landwalk: K forestwalk, Q mountainwalk, P plainswalk (w islandwalk and s swampwalk are older)
const LWK={K:'Forest',Q:'Mountain',P:'Plains'},walkT=(p,t)=>p.bf.some(i=>card(i).t.includes(t))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]===t&&f.a[1]==='A'));
const swampy=p=>p.bf.some(i=>card(i).t.includes('Swamp'))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]==='Swamp'&&f.a[1]==='A'));
const atuOk=(i,d)=>{const f=(i.gx?fl(i,'N'):card(i).fx).find(f=>f.op==='atu'&&f.tr==='N');if(!f)return true;const Q=d!=null?[G.players[d]]:foes(G.players[i.c]);return Q.some(q=>q&&q.bf.some(x=>fit(x,f.a[0],q)))};
// "can't attack you or planeswalkers you control": Auras with N:nay, and i.nay entries {p,k} while the creature has a k counter
const nayBoth=(i,d)=>atts(i).some(s=>s.c===d&&card(s).fx.some(f=>f.tr==='N'&&f.op==='nay'))||!!i.nay?.some(x=>x.p===d&&cnt(i,x.k)>0)||!!G.players[i.c].nat?.includes(d)||noAttack(i,d,true); // nat: seats this player's creatures can't attack until that seat's next turn
// "Creatures [that fit FILTER] can't attack you [or planeswalkers you control]": N:ncat,FILTER[,p] on a permanent of seat d
const noAttack=(i,d,walkers)=>withEm(G.players[d]).some(s=>(s.k==null||s.t!=null||s.f||s.cu||dbk(s.k)?.nC)&&card(s).nC&&
  card(s).fx.some(f=>f.tr==='N'&&f.op==='ncat'&&(!walkers||f.a[1]==='p')&&fit(i,f.a[0],G.players[d])&&(!f.cnd||cond(f.cnd,G.players[d],s))));
const nay=(i,d)=>nayBoth(i,d)||noAttack(i,d);
const nayAll=i=>{const F=foes(G.players[i.c]);return F.length>0&&F.every(q=>nay(i,q.i))&&!atkW(G.players[i.c]).some(w=>card(byId(w.id)).bat||!nayBoth(i,w.d))};
/* Creatures that enter attacking: their controller chooses which player, planeswalker or battle each one attacks (CR 508.4),
   `fix` is the seat when the card names it ("attacking that player"). A computer player joins the attack that caused it. */
function joinAttack(p,L,it,src,fix){
  L=L.filter(i=>i&&byId(i.id));if(G.cb?.p!==p.i||!L.length)return;
  const live=d=>d!=null&&G.players[d]&&!G.players[d].dead,def=[fix,it?.def,G.cb.atks[0]?.def,foes(p)[0]?.i].find(live);if(def==null)return;
  const O=[{def},...foes(p).filter(q=>q.i!==def).map(q=>({def:q.i})),...atkW(p).map(w=>({def:w.d,pw:w.id}))],T=O.map(o=>o.pw!=null?card(byId(o.pw)).n:G.players[o.def].name);
  const ask=(what,k,more=[])=>rulePick(p,['joinAttack',src?.id??0,k],`${what} attacking. Whom?`,[...T,...more],0);
  let all=0;if(fix==null&&L.length>1)all=ask(`${L.length} creatures enter`,'all',['Choose for each one']);
  for(const i of L)G.cb.atks.push({id:i.id,...O[fix!=null?0:all<O.length&&L.length>1?all:ask(`${card(i).n} enters`,i.id)]});
}
const canAtk=i=>card(i).cr&&!attackBan(i)&&mayAttackSeat(i)&&attackCostOk(i)&&!nayAll(i)&&!i.tap&&!has(i,'7')&&atuOk(i)&&!(G.players[i.c].sp>0&&all().some(s=>s.c!==i.c&&card(s).fx.some(f=>f.tr==='N'&&f.op==='arb')))&&(!i.sick||has(i,'H'))&&!(has(i,'d')&&i.adf!==G.turns&&!has(i,'a')&&!card(i).fx.some(f=>f.tr==='N'&&f.op==='adq'&&(!f.cnd||cond(f.cnd,G.players[i.c],i))))&&!locked(i,'a')&&!G.players[i.c].bf.some(s=>card(s).nya)&&!(!has(i,'F')&&!has(i,'w')&&all().some(s=>card(s).fx.some(f=>f.op==='St')));
// N:ub,FILTER — "can't be blocked by FILTER" ('>' = creatures with greater power)
const ubBy=(a,b)=>fl(a,'N').some(f=>f.op==='ub'&&(!f.cnd||cond(f.cnd,G.players[a.c],a))&&(f.a[0]==='>'?pow(b)>pow(a):f.a[0]==='<'?pow(b)<pow(a):costHit(card(b),f.a[0],null,b)));
/* nbk,BLOCKER,ATTACKER,BLOCKER SIDE,ATTACKER SIDE (request 195): "BLOCKER can't block ATTACKER". Each of the two is empty (any
   creature), S the source, E what it is attached to, or a filter; ^filter everything else; <X and >X less or more power than X (S or
   E; #N a number). Sides: Y the controller of the rule, O the opponents. As a static, or as an effect for this turn (G.nbr), where
   ATTACKER may be T, the target (f.a[4] its filter, f.a[5] its side), or Z, the earlier target. */
let NBKc=null;
const nbkAll=()=>{const k=bfKey();if(NBKc?.g!==G||NBKc.k!==k)NBKc={g:G,k,L:all().filter(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='nbk'))};return NBKc.L};
function nbkFits(i,spec,side,c,s,at){
  if(side&&(side==='Y')!==(i.c===c))return false;
  if(!spec)return true;
  if(spec==='S')return i.id===s;
  if(spec==='E')return at!=null&&i.id===at;
  const P=G.players[c];
  if(/^[<>]/.test(spec)){
    const ref=spec.slice(1),x=ref[0]==='#'?null:byId(ref==='E'?at:s),n=ref[0]==='#'?num(ref.slice(1),P,byId(s)):x?pow(x):null;
    return n!=null&&(spec[0]==='<'?pow(i)<n:pow(i)>n);
  }
  return spec[0]==='^'?!fit(i,spec.slice(1),P):fit(i,spec,P);
}
function noBlockRule(b,a){
  for(const s of nbkAll())for(const f of card(s).fx)if(f.tr==='N'&&f.op==='nbk'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))&&nbkFits(b,f.a[0],f.a[2],s.c,s.id,s.at)&&nbkFits(a,f.a[1],f.a[3],s.c,s.id,s.at))return true;
  return!!G.nbr&&G.nbr.some(r=>r.t===G.turns&&nbkFits(b,r.b,r.bs,r.c,r.s)&&(r.q==null||b.c===r.q)&&nbkFits(a,r.a,r.as,r.c,r.s)&&(r.on==null||a.id===r.on&&a.objectId===r.obj));
}
function noBlockTurn(f,p,src,X,t,sn){
  const [b='',a='',bs='',as='']=f.a,aim=a==='T'?t:a==='Z'?byId(X.tg?.id):null;
  if((a==='T'||a==='Z')&&!aim)return;
  if(a==='T')X.tg=info(t);
  if(a==='S'&&!byId(src.id))return;
  const on=aim||(a==='S'?byId(src.id):null);
  (G.nbr??=[]).push({t:G.turns,c:p.i,s:src.id,b,a:on?'':a,...(bs&&{bs}),...(as&&!on&&{as}),...(on&&{on:on.id,obj:on.objectId})});
  log(p.i,`${sn}: ${noBlockT(on?[b,'S',bs]:f.a).replace('this creature',on?card(on).n:'this creature')} this turn.`,p.i!==HU?'bad':'good');
}
// a filter for creatures in words: "White.Creature.pw2" → "white creatures with power 2 or greater"
function kindTxt(flt,side=''){
  const plural=w=>w==='Dwarf'?'Dwarves':w==='Elf'?'Elves':w==='Wolf'?'Wolves':w==='Mercenary'?'Mercenaries':w+'s';
  return flt.split('/').map(alt=>{
    const front=[],back=[];let noun='creatures';
    for(const w of alt.split('.')){
      const m=w.match(/^(p[wl])(\d+)$/),k=w.match(/^(n?)kw(.)$/);
      if(m)back.push(m[1]==='pw'?`with power ${m[2]} or greater`:`with power ${m[2]-1} or less`);
      else if(k)back.push(`${k[1]?'without':'with'} ${KWN[k[2]]||k[2]}`);
      else if(w==='fly'||w==='nofly')back.push(w==='fly'?'with flying':'without flying');
      else if(w==='Creature')continue;
      else if(/^(non)?(White|Blue|Black|Red|Green|Colorless|Artifact|Enchantment|Legendary|[Tt]oken)$/.test(w))front.push(w.toLowerCase());
      else if(/^non[A-Z]/.test(w))front.push('non-'+w.slice(3));
      else noun=plural(w);
    }
    return[...front,noun+side,back.join(' and ').replace(/ and with(out)? /g,(x,o)=>o?' and without ':' and ')].filter(Boolean).join(' ');
  }).join(' or ');
}
function noBlockT(a){
  const [b='',t='',bs='',as='']=a,side=s=>s==='Y'?' you control':s==='O'?' your opponents control':'';
  const who=(x,s)=>x==='S'?'this creature':x==='E'?'the attached creature':x==='T'?'target creature':x==='Z'?'that creature':/^[<>]/.test(x)?`creatures${side(s)} with ${x[0]==='<'?'less':'greater'} power than ${x[1]==='#'?'the number of '+(x[2]==='n'?kindTxt(x.slice(3)):flTxt(x.slice(2))):x[1]==='E'?'the attached creature':'this creature'}`:x[0]==='^'?`creatures${side(s)} other than ${kindTxt(x.slice(1))}`:x?kindTxt(x,side(s)):`creatures${side(s)}`;
  return`${who(b,bs)} can’t block${t||as?' '+who(t,as):''}`;
}
// N:mb,K: this creature can block K additional creatures each combat
const mbN=i=>card(i).fx.reduce((a,f)=>f.tr==='N'&&f.op==='mb'&&(!f.cnd||cond(f.cnd,G.players[i.c],i))?a+(+f.a[0]||num(f.a[0],G.players[i.c],i)||0):a,0)+moreBlocks(i)+(i.mbt?.t===G.turns?i.mbt.n:0);
const canBlock=(b,a)=>!noBlockRule(b,a)&&!seatRulesBlock(b,a)&&!card(b).fx.some(f=>f.tr==='N'&&f.op==='blockBelow'&&pow(a)>=+f.a[0])&&!(G.nob===G.turns)&&!(b.nbs&&b.nbs.t===G.turns&&b.nbs.id===a.id)&&!((has(a,'5')||has(b,'5'))&&has(a,'5')!==has(b,'5'))&&!(has(a,'6')&&!has(b,'6'))&&!(card(b).unl&&b.p1>0)&&!ubBy(a,b)&&!(has(a,'q')&&isTok(b))&&!(has(a,'y')&&!card(b).t.includes('Spirit'))&&!(has(a,'x')&&tou(b)>=3)&&!(has(a,'g')&&G.mon===b.c)&&!(a.ring&&pow(b)>pow(a))&&!b.tap&&card(b).cr&&!(has(a,'w')&&(G.players[b.c].bf.some(i=>card(i).t.includes('Island'))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]==='Island'&&f.a[1]==='A'))))&&!(has(a,'S')&&!costHit(card(b),SEA4))&&!fromChosen(a,b.c)&&!protL(a).some(f=>costHit(card(b),f.a[0],null,b))&&!has(b,'j')&&!locked(b,'b')&&!has(a,'0')&&!(has(a,'s')&&swampy(G.players[b.c]))&&!(has(b,'E')&&!has(a,'F'))&&!Object.keys(LWK).some(k=>has(a,k)&&walkT(G.players[b.c],LWK[k]))&&!(has(a,'i')&&!card(b).t.includes('Artifact')&&![...card(a).col].some(x=>card(b).col.includes(x)))&&!(has(a,'8')&&!card(b).t.includes('Artifact')&&!card(b).col.includes('B'))&&!(has(a,'F')&&!has(b,'F')&&!has(b,'R'));
function kiCrew(p){for(const i of[...p.bf])for(const f of card(i).fx)if(f.op==='cw'&&!i.ac&&!i.tap&&!i.sick){const C=crew(p,i,+f.a[0]);if(C&&C.reduce((a,id)=>{const x=byId(id);return a+(x.sick?0:pow(x))},0)<numAI(card(i).p,p,i)){tapAll(C.map(byId));i.cwl=C;apply(f,p,i,undefined,{})}}}
function aiAttack(p){
  if(smart(p))return kiAttack(p);kiCrew(p);const L=pure(()=>pickAtk(p));if(!L)return false;declare(p,L);return true}
function pickAtk(p){
  const A=p.bf.filter(i=>canAtk(i)&&(combatPower(i)>0||mustAtk(i)));
  if(!A.length)return false;
  let best=null;const avgL=foes(p).reduce((a,q)=>a+q.life,0)/foes(p).length;
  for(const d of foes(p)){
    const er=stat(d,'er').length,B=d.bf.filter(i=>card(i).cr&&!i.tap),set=[];let dmg=0;
    const tot=A.reduce((s,a)=>s+combatPower(a),0),thru=[...A].sort((x,y)=>combatPower(x)-combatPower(y)).slice(0,Math.max(0,A.length-B.length)).reduce((s,a)=>s+combatPower(a),0);
    const alpha=thru>=d.life||(A.length>B.length*2+2&&tot>d.life*.5);
    for(const a of A){if(nay(a,d.i)||er&&atts(a).some(s=>card(s).aura&&s.c===d.i))continue;
      const bl=B.filter(b=>canBlock(b,a)),kill=bl.filter(b=>combatPower(b)>=tou(a)||has(b,'D')),trade=kill.length&&kill.every(b=>(combatPower(a)>=tou(b)||has(a,'D'))&&val(b)>=val(a)*.8);
      const safe=!kill.length||has(a,'I')||minBlk(a)>Math.max(1,B.length);
      if(mustAtk(a)){if(!goadDefs(a,foes(p)).includes(d))continue;set.push(a);dmg+=combatPower(a)*(bl.length?.3:1);continue}
      if(alpha||safe||(trade&&rnd()<.6)){set.push(a);if(!bl.length||minBlk(a)>Math.max(1,B.length))dmg+=combatPower(a);else dmg+=has(a,'T')?combatPower(a)*.5:combatPower(a)*.15}
    }
    if(!set.length)continue;
    const s=dmg*1.2+(dmg>=d.life?100:0)+(isTop(d)?5:0)+(d.life-avgL)*.22+(d.ai?0:[-4,-1,3][G.opts.lvl])+rnd()*6;
    if(!best||s>best.s)best={s,d,set,alpha,dmg};
  }
  const F0=A.filter(a=>mustAtk(a)&&!best?.set.includes(a)),forced=()=>F0.map(a=>({id:a.id,def:goadDefs(a,foes(p)).sort((x,y)=>x.life-y.life)[0]?.i})).filter(a=>a.def!=null);
  if(!best||best.dmg<1&&!best.alpha)return F0.length?forced():false;
  // hold back defenders
  const inc=Math.max(0,...foes(p).map(q=>q.bf.filter(i=>card(i).cr&&!i.tap).reduce((s,i)=>s+combatPower(i),0)));
  if(!best.alpha&&inc>=p.life*.6){const keep=best.set.filter(a=>!has(a,'V')).sort((a,b)=>tou(b)-tou(a)).slice(0,Math.ceil(best.set.length/2));best.set=best.set.filter(a=>!keep.includes(a)||mustAtk(a))}
  if(!best.set.length&&!F0.length)return false;
  const tg={};if(best.dmg<best.d.life&&!best.alpha){const fr=best.set.filter(a=>!mustAtk(a)&&!best.d.bf.some(b=>canBlock(b,a))).sort((a,b)=>combatPower(a)-combatPower(b));
    for(const w of atkW(p).filter(w=>w.d===best.d.i).map(w=>byId(w.id)).sort((x,y)=>(y.c===p.i)-(x.c===p.i)||val(y)-val(x))){const need=card(w).bat?cnt(w,'defense'):w.loy;let n=0;const U=[];for(const a of fr)if(tg[a.id]==null&&n<need){U.push(a);n+=combatPower(a)}if(n>=need||w.c===p.i&&U.length)for(const a of U)tg[a.id]=w.id}}
  return [...best.set.map(a=>tg[a.id]!=null?{id:a.id,def:best.d.i,pw:tg[a.id]}:{id:a.id,def:best.d.i}),...forced()];
}
// battles: a Siege is protected by an opponent of its controller (the one with the least untapped power), other battles by their controller
const protOf=(p,c)=>{if(!/\bSiege\b/.test(c.t))return p.i;const F=foes(p);if(!F.length)return p.i;const P=q=>q.bf.reduce((s,i)=>s+(card(i).cr&&!i.tap?Math.max(0,pow(i)):0),0);return F.reduce((b,q)=>P(q)<P(b)?q:b).i};
// permanents p can attack: opponents' planeswalkers and battles that another player protects; d = the defending player
const atkW=p=>{const R=[];for(const q of alive())for(const i of q.bf){const c=card(i);if(c.loy!=null&&q!==p)R.push({id:i.id,d:q.i});else if(c.bat&&i.pr!=null&&i.pr!==p.i&&!G.players[i.pr]?.dead)R.push({id:i.id,d:i.pr})}return R};
const wOk=(p,a)=>{if(a.pw==null)return true;const w=byId(a.pw);return!!w&&a.def!==p.i&&(card(w).loy!=null?w.c===a.def:!!card(w).bat&&w.pr===a.def)};
// the player or permanent an attacker attacks, for the log
const atkT=a=>{const w=a.pw!=null&&byId(a.pw);return w?card(w).n:nm(G.players[a.def])};
const darf=(i,d,pw)=>!!i&&atuOk(i,d)&&mayAttackSeat(i,d)&&!(pw==null?nay(i,d):nayBoth(i,d)&&!card(byId(pw)||i).bat)&&!(i.agz?.[0]===G.turns&&i.agz.includes('d'+d))&&!(G.mwc?.t===G.turns&&G.mwc.p===d);
// N:atm,N: no more than N creatures can attack you each combat; N:atm,N,A: no more than N creatures can attack at all.
// A computer keeps its strongest attackers.
function attackLimit(p,atks){
  const L=p.ai?[...atks].sort((x,y)=>pow(byId(y.id))-pow(byId(x.id))):atks,count={},R=[];
  let all1=Infinity;const lim={};
  for(const q of alive())for(const{f}of stat(q,'atm')){
    if(f.a[1]==='A')all1=Math.min(all1,+f.a[0]);
    else lim[q.i]=Math.min(lim[q.i]??Infinity,+f.a[0]);
  }
  for(const a of L){
    if(R.length>=all1)break;
    if(a.pw==null){if((count[a.def]||0)>=(lim[a.def]??Infinity))continue;count[a.def]=(count[a.def]||0)+1}
    R.push(a);
  }
  return atks.filter(a=>R.includes(a));
}
// a new event for "whenever one or more …" (condition ob)
const nextEvent=()=>{G.ev=(G.ev||0)+1};
function declare(p,atks){
  G.step='declareAttackers';G.declaredTurn=G.turns;
  emptyMana();
  const N0=atks.length;atks=atks.filter(a=>darf(byId(a.id),a.def,a.pw)&&wOk(p,a)).map(a=>a.pw!=null?{id:a.id,def:a.def,pw:a.pw}:{id:a.id,def:a.def});if(N0>atks.length&&!p.ai)log(HU,'An attack was not allowed and is cancelled.','q');if(!atks.length)return;if(atks.length===1&&has(byId(atks[0].id),'J')){log(p.i,`${card(byId(atks[0].id)).n} can’t attack alone.`,'q');return}
  {const AE=atxE(),D={},ok=[];let tot=gCost(0),nd=0;for(const a of atks){const sum=addTax(tot,atxOf(byId(a.id),a.def,AE,D,a.pw));if(sum.cmc>tot.cmc&&!planPay(p,sum)){nd++;continue}tot=sum;ok.push(a)}
   if(nd)log(p.i,`${vai(p)?p.name+' cannot':'You cannot'} pay the attack tax for ${nd} creature${nd>1?'s':''}; ${nd>1?'they stay':'it stays'} home.`,'q');atks=ok;if(!atks.length)return;if(tot.cmc){doPay(p,planPay(p,tot));log(p.i,`${vai(p)?p.name+' pays':'You pay'} ${tot.g?`{${tot.g}}`:''}${'{W/P}'.repeat(tot.pips.length)} to attack.`,'q')}}
  {const n=atks.length;atks=attackLimit(p,atks);if(n>atks.length)log(p.i,`Only ${atks.length} creature${atks.length===1?'':'s'} can attack.`,'q');if(!atks.length)return}
  {const n=atks.length,L=new Set(inCompany(atks.map(a=>byId(a.id)),'atw').map(i=>i.id));atks=atks.filter(a=>L.has(a.id));if(n>atks.length)log(p.i,'A creature that can’t attack without others stays home.','q');atks=payAttackCosts(p,atks);if(!atks.length)return}
  for(const a of atks){const i=byId(a.id);if(mustAtk(i))i.hta=G.turns;if(card(i).fx.some(f=>f.op==='noag')){if(i.agz?.[0]!==G.turns)i.agz=[G.turns];i.agz.push('d'+a.def)}const J=G.players[a.def];if(J.jc>=G.turns)i.mp=(i.mp||0)-1}
  delete G.cpass;
  if(!p.ai)countCombat();
  G.cb={p:p.i,atks,bl:{},s:0};p.rd=G.turns;
  if(p.atkd?.t!==G.turns)p.atkd={t:G.turns,L:[]};
  for(const a of atks){const o=byId(a.id);if(a.pw==null&&card(o).fx.some(f=>f.op==='rop'))o.la=a.def}
  for(const a of atks){const o=byId(a.id),k=o.id+':'+(o.objectId??0);if(!p.atkd.L.includes(k))p.atkd.L.push(k);if(isTok(o))p.atkd.tok=1;(p.atkd.A??=[]).push({...cardSeen(o),...(o.cmd&&{cmd:1})});o.atn={t:G.turns,n:o.atn?.t===G.turns?o.atn.n+1:1}} // every creature declared as an attacker this turn
  for(const a of atks)if(a.pw==null&&a.def!==p.i&&!(p.atkd.foes??=[]).includes(a.def))p.atkd.foes.push(a.def); // opponents attacked this turn, not their planeswalkers
 
  {const T=atks.map(a=>byId(a.id)).filter(i=>!has(i,'V')&&!i.tap);for(const i of T)i.tap=1;tapMany(T,1)}
  for(const a of atks){
    const i=byId(a.id);
    if(!i||!card(i).fx.some(f=>f.tr==='N'&&f.op==='enlist'))continue;
    const L=p.bf.filter(b=>card(b).cr&&!b.tap&&(!b.sick||has(b,'H'))&&!atks.some(x=>x.id===b.id));
    const pick=rulePick(p,['enlist',i.id,L.map(b=>b.id)],card(i).n+' — Enlist',
      ['Decline',...L.map(b=>'Tap '+card(b).n+' ('+pow(b)+'/'+tou(b)+')')],p.ai?L.findIndex(b=>pow(b)>0)+1:0,null,[null,...L.map(cardChoice)]);
    const b=L[pick-1];if(!b)continue;
    b.tap=1;
    G.stack.push(markAbility({id:G.nid++,p:p.i,trig:1,c:{...i},fx:[{tr:'enlisted',op:'enlistBoost',a:[]}],
      it:{helper:b.id,helperObject:b.objectId,helperPower:pow(b)}}));
    btEv(p,b);
  }
  const d=[...new Set(atks.map(a=>a.def))],dt=[...new Set(atks.map(atkT))];
  log(p.i,`${vai(p)?p.name+' attacks':'You attack'} ${dt.join(' and ')}: ${group(atks.map(a=>card(byId(a.id)).n))}.`,d.includes(HU)?'bad':'');
  for(const d of new Set(atks.map(a=>a.def)))for(const s of all())if(s.atp===d){
    // Enchanted player is attacked: ka for you, kaO for an attacking opponent of yours, kaP for the attacking player, kaC for each attacking creature.
    const own=G.players[s.c],on=atks.filter(a=>a.def===d&&a.pw==null);
    if(!on.length)continue;
    queue(own,s,fl(s,'ka'),{xc:d});
    if(s.c!==p.i)queue(p,s,fl(s,'kaO'),{xc:d});
    queue(p,s,fl(s,'kaP'),{xc:d});
    for(const a of on){const i=byId(a.id);if(i)queue(own,s,fl(s,'kaC').filter(f=>fit(i,f.flt,own)),{subj:info(i)})} // X is the creature's controller
  }
  nextEvent();
  const declared=[...atks]; // without the creatures that enter attacking below
  for(const a of[...atks]){const i=byId(a.id);if(!i)continue;i.atk=G.turns;const u=info(i);queue(p,i,trigs(i,'k').filter(f=>f.flt==null||fit(i,f.flt,p)),{def:a.def,subj:u});
    for(const s of withEm(p))queue(p,s,fl(s,'k').length&&s.id===i.id?[]:fl(s,'k').filter(f=>f.flt!=null&&fit(i,f.flt,p)),{subj:u,def:a.def});
    for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xk'),{subj:u,xc:p.i,def:a.def});
    if(has(i,'&'))for(let my=card(i).fx.some(f=>f.op==='my2')?2:1;my-->0;)for(const q of foes(p))if(q.i!==a.def&&G.cb){const n={id:G.nid++,k:i.k,o:p.i,c:p.i,tk:1,tap:1,my:1};if(i.t!=null)n.t=i.t;p.bf.push(n);G.cb.atks.push({id:n.id,def:q.i})}}
  {const nk=f=>f.flt==null?atks.length:atks.filter(a=>{const x=byId(a.id);return!!x&&fit(x,f.flt,p)}).length;for(const i of[...withCmd(p),...p.gy.filter(z=>card(z).gR)]){const F=(p.gy.includes(i)?fl(i,'k2').filter(f=>f.op==='bre'||fromGY(f)):trigs(i,'k2')).filter(f=>nk(f)>0);if(F.length)queue(p,i,F,{def:atks[0].def,amt:nk(F[0])})}} // k2=filter: one or more matching creatures attack; amt: how many
  whoAttacksWhom(p,declared);
  for(const q of alive())for(const s of withEm(q))queue(q,s,fl(s,'kA'),{xc:p.i,def:atks[0].def,amt:atks.length});
  G.tasks.unshift({t:'stp',k:4,p:p.i,beforeBlocks:true,cs:1},{t:'atkwin'},{t:'block'},{t:'nj'},{t:'dmg'});
}
// Triggers that ask who is attacked. xc is always the attacking player, def the attacked one, amt how many creatures matched.
//   kE=F  any matching creature attacks                  kp=F   you attack a player with one or more F (once for each player)
//   kY=F  a matching creature attacks you                kpY=F  you are attacked by one or more F (once)
//   kO=F  a matching creature attacks one of your opponents   kpO=F  the same for one or more F, once for each opponent
//   kqO=F one or more of your opponents are attacked (once for all of them)
// w at the end (kYw, kOw, kpYw, kpOw): planeswalkers that player controls count as well.
//   kpW   an opponent attacks one or more planeswalkers you control; kW: the same, once for each planeswalker
const ATTACK_TRIGGER=/^k(?:E|p|W|pW|[pq]?[YO]w?)$/;
function whoAttacksWhom(p,declared){
  const walker=a=>{const w=a.pw!=null&&byId(a.pw);return!!w&&card(w).loy!=null};
  for(const q of alive())for(const s of[...withEm(q)]){
    const own=(s.ring||s.gx?[...card(s).fx,...(s.gx||[]).map(pfx)]:card(s).fx).filter(f=>ATTACK_TRIGGER.test(f.tr));
    const kinds={}; // the effects of one ability stay together
    for(const f of own)(kinds[f.tr+'='+(f.flt||'')]??=[]).push(f);
    for(const F of Object.values(kinds)){
      const f=F[0];
      const wide=f.tr.endsWith('w'),kind=f.tr.replace(/w$/,'');
      if(kind==='kp'&&q!==p)continue;
      const L=declared.filter(a=>{
        const i=byId(a.id);
        if(!i||!fit(i,f.flt,q))return false;
        if(kind==='kE')return true;
        if(kind.endsWith('W'))return a.def===q.i&&walker(a);
        if(a.pw!=null&&!(wide&&walker(a)))return false;
        return kind.endsWith('Y')?a.def===q.i:a.def!==q.i;
      });
      if(!L.length)continue;
      if(/^k[EYO]$/.test(kind))for(const a of L)queue(q,s,F,{subj:info(byId(a.id)),xc:p.i,def:a.def});
      else if(kind==='kW')for(const w of new Set(L.map(a=>a.pw)))queue(q,s,F,{xc:p.i,def:q.i,amt:L.filter(a=>a.pw===w).length});
      else if(kind==='kqO'||kind==='kpY'||kind==='kpW')queue(q,s,F,{xc:p.i,def:L[0].def,amt:L.length});
      else for(const d of new Set(L.map(a=>a.def)))queue(q,s,F,{xc:kind==='kp'?d:p.i,def:d,amt:L.filter(a=>a.def===d).length});
    }
  }
}
// Combat damage to a player, seen from the other side of the table. xc is the creature's controller, def the damaged player.
//   HO=F a matching creature (anyone's) damages one of your opponents; hY=F damages you; hpY=F one or more of them damage you
//   (once for each of the two damage steps and attacking player)
function combatHit(watch,s,t,n,pass){
  for(const[q,z]of watch){
    const X={subj:info(s),xc:s.c,def:t.i,amt:n};
    if(t!==q)queue(q,z,fl(z,'HO').filter(f=>fit(s,f.flt,q)),X);
    else{
      queue(q,z,fl(z,'hY').filter(f=>fit(s,f.flt,q)),X);
      queue(q,z,fl(z,'pds').filter(f=>fit(s,f.flt,q)),X);
      const L=fl(z,'hpY').filter(f=>fit(s,f.flt,q)),k='hpY'+z.id+':'+s.c+':'+pass;
      if(L.length&&!(G.once??={})[k]){G.once[k]=1;queue(q,z,L,X)}
    }
  }
}
const group=L=>{const m={};for(const n of L)m[n]=(m[n]||0)+1;return Object.entries(m).map(([n,q])=>q>1?`${q}× ${n}`:n).join(', ')};
// "all creatures able to block it do so" (kw Y) and "must be blocked if able" (kw k): applied to the declared blocks of every defender
// N:blm,N: no more than N creatures can block each combat (all defending players together, in turn order)
const blockMax=()=>Math.min(Infinity,...all().flatMap(s=>card(s).blm?card(s).fx.filter(f=>f.tr==='N'&&f.op==='blm').map(f=>+f.a[0]):[]));
function blockersLeft(){
  const n=blockMax();
  return n===Infinity?n:n-new Set(Object.values(G.cb.bl).flat()).size;
}
function capBlocks(){
  const max=blockMax();
  if(max===Infinity)return;
  const bl=G.cb.bl,n=G.players.length,turn=i=>(i.c-G.cb.p+n)%n;
  const L=[...new Set(Object.values(bl).flat())].map(byId).filter(Boolean).sort((a,b)=>turn(a)-turn(b)),out=new Set(L.slice(max).map(i=>i.id));
  if(!out.size)return;
  for(const k in bl)bl[k]=bl[k].filter(id=>!out.has(id));
  for(const k in bl){const A=byId(+k),need=A?minBlk(A):1;if(bl[k].length&&bl[k].length<need)bl[k]=[]}
  log(G.cb.p,`Only ${max} creature${max===1?'':'s'} can block each combat.`,'q');
}
function blReq(){if(!G.cb)return;capBlocks();blReq1();capBlocks()}
function blReq1(){const bl=G.cb.bl,on=b=>Object.keys(bl).find(k=>bl[k].includes(b.id)),off=b=>{const k=on(b);if(k!=null)bl[k]=bl[k].filter(x=>x!==b.id)};
  for(let pass=0;pass<2;pass++){for(const a of G.cb.atks){const A=byId(a.id),d=G.players[a.def];if(!A||!d||d.dead||!(has(A,'Y')||has(A,'k')))continue;const able=d.bf.filter(b=>card(b).cr&&!b.tap&&!has(b,'j')&&canBlock(b,A));
    if(has(A,'Y')){for(const b of able){const k=on(b);if(k!=null&&(+k===A.id||(byId(+k)&&has(byId(+k),'Y'))))continue;off(b);(bl[A.id]??=[]).push(b.id);log(d.i,`${card(b).n} has to block ${card(A).n}.`,'q')}}
    else if(!(bl[A.id]||[]).length&&able.length){const b=able.find(b=>on(b)==null)||[...able].sort((x,y)=>val(x)-val(y))[0];off(b);(bl[A.id]??=[]).push(b.id);log(d.i,`${card(b).n} has to block ${card(A).n}.`,'q')}}
   for(const k in bl){const A=byId(+k);if(!A||!bl[k].length)continue;const need=minBlk(A);if(bl[k].length<need){if(need>2)log(A.c,`${card(A).n} can only be blocked by ${need===3?'three':need} or more creatures.`,'q');bl[k]=[]}}} // menace: one blocker alone is not allowed
  dutyBlocks(bl,on);
  for(const a of G.cb.atks){const A=byId(a.id),d=G.players[a.def];if(!A||!d)continue;for(const b of d.bf)if(b.mbk?.t===G.turns&&b.mbk.id===A.id&&card(b).cr&&!b.tap&&canBlock(b,A)&&on(b)!=a.id){off(b);(bl[A.id]??=[]).push(b.id);log(d.i,`${card(b).n} has to block ${card(A).n}.`,'q')}} // "target creature blocks ~ this turn if able"
  for(const d of new Set(G.cb.atks.map(a=>a.def))){const L=Object.values(bl).flat().map(byId).filter(b=>b&&b.c===d);if(L.length===1&&has(L[0],'N')){off(L[0]);log(d,`${card(L[0]).n} can’t block alone.`,'q')}const C=new Set(L),K=new Set(inCompany(L,'blw'));for(const b of C)if(!K.has(b)){off(b);log(d,`${card(b).n} can’t block without the others.`,'q')}}} // "can't block alone" (kw N)
// switching power and toughness: the computer aims it at an opposing creature that dies from it (power 0), or at its own creature that hits harder
const swpT=p=>foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&powR(i)<=0&&touR(i)>0).sort((x,y)=>val(y)-val(x))[0]||null;
const a0swp=(p,f)=>f.a[0]==='T'&&swpT(p)?4:0;
// Smart skips only the declaration UI. The blockers step and priority still run.
function hasBlockChoice(d){
  if(blockersLeft()<1)return false;
  return G.cb.atks.some(({id,def})=>{
    if(def!==d.i)return false;
    const a=byId(id);
    if(!a)return false;
    let need=minBlk(a);
    if(need>1&&has(a,'O'))return false;
    for(const b of d.bf)if(canBlock(b,a)&&!--need)return true;
    return false;
  });
}
function aiBlock(d){if(smart(d))return kiBlock(d);return pure(()=>aiBlock0(d))}
function aiBlock0(d){
  const A=G.cb.atks.filter(a=>a.def===d.i).map(a=>byId(a.id)).filter(Boolean).sort((a,b)=>combatPower(b)-combatPower(a));
  let free=d.bf.filter(i=>card(i).cr&&!i.tap),inc=A.reduce((s,a)=>s+combatPower(a),0);
  const use=(a,b)=>{(G.cb.bl[a.id]??=[]).push(b.id);free=free.filter(x=>x!==b)};
  for(const a of A){
    const L=free.filter(b=>canBlock(b,a));if(!L.length)continue;if(minBlk(a)>1){const k=minBlk(a);if(L.length>=k&&inc>=d.life){for(const b of L.slice(0,k))use(a,b);inc-=combatPower(a)}continue}
    const kl=b=>(combatPower(b)>=tou(a)-(a.dmg||0)||has(b,'D'))&&!has(a,'I'),sv=b=>has(b,'I')||(combatPower(a)<tou(b)&&!has(a,'D'));
    let b=L.filter(b=>kl(b)&&sv(b)).sort((x,y)=>val(x)-val(y))[0]||L.filter(sv).sort((x,y)=>val(x)-val(y))[0]||L.filter(b=>kl(b)&&val(b)<=val(a)*1.1).sort((x,y)=>val(x)-val(y))[0];
    if(!b&&inc>=d.life-(d.life>15?0:4))b=L.sort((x,y)=>val(x)-val(y))[0];
    if(b){use(a,b);inc-=combatPower(a)}
  }
}
const main2=p=>{if(!p||p.dead||G.m2===G.turns)return;G.step='postcombatMain';emptyMana();G.m2=G.turns;delayed(p,'m');evp('M',p)}; // second main phase
// attack and block taxes: N:atx,amount[,attacker filter][,scope] on the defender's permanents. Without a scope only attacks on the
// player cost something (Ghostly Prison, Propaganda), w: on the player or their planeswalkers (Sphere of Safety), W: only on their
// planeswalkers. The amount is generic mana, or wp for {W/P}. Auras like Brainwash and Cowed by Wisdom (N:atxe,amount[,b]) count
// for the creature they enchant, the amount from the Aura's controller.
const gCost=n=>({g:n,pips:[],x:0,cmc:n});
const atxE=b=>alive().flatMap(q=>stat(q,'atxe').filter(({f})=>!b||f.a[1]==='b').map(x=>({...x,q})));
const addTax=(x,y)=>({g:x.g+y.g,pips:[...x.pips,...y.pips],x:0,cmc:x.cmc+y.cmc});
function atxOf(i,d,AE,D={},pw){
  let cost=gCost(0);
  if(!i)return cost;
  // N:blx,AMOUNT[,FILTER[,SIDE]]: creatures can't block unless their controller pays; @ in front: counted for the blocker
  if(d==null)for(const s of all())if(card(s).fx.some(f=>f.op==='blx'))for(const f of ruleOf(s,'blx'))if((!f.a[1]||fit(i,f.a[1],G.players[s.c]))&&(!f.a[2]||(f.a[2]==='Y')===(i.c===s.c)))cost=addTax(cost,gCost(num(f.a[0].replace('@',''),G.players[s.c],f.a[0][0]==='@'?i:s)||0));
  const P=G.players[d],target=pw==null?null:byId(pw);
  if(P&&!(target&&card(target).bat))for(const{s,f}of D[d]??=stat(P,'atx')){
    if(target?!f.a[2]:f.a[2]==='W')continue;
    if(f.a[1]&&!fit(i,f.a[1],P))continue;
    cost=addTax(cost,f.a[0]==='wp'?{g:0,pips:['WP'],cmc:1}:gCost(num(f.a[0].replace('@',''),P,f.a[0][0]==='@'?i:s)||0));
  }
  for(const{s,f,q}of AE)if((f.a[2]==='S'?s.id:s.at)===i.id)cost=addTax(cost,gCost(num(f.a[0],q,s)||0));
  return cost;
}
function blTax(){if(!G.cb||G.cb.btx)return;G.cb.btx=1;const AE=atxE(1);if(!AE.length&&!all().some(s=>card(s).fx.some(f=>f.op==='blx')))return;const paid=new Set(),no=new Set();
  for(const k in G.cb.bl)for(const b of G.cb.bl[k]){if(paid.has(b)||no.has(b))continue;const i=byId(b),t=atxOf(i,null,AE).cmc;if(!t){paid.add(b);continue}const P=G.players[i.c],pl=planPay(P,gCost(t));if(pl){doPay(P,pl);paid.add(b);log(P.i,`${vai(P)?P.name+' pays':'You pay'} {${t}} so ${card(i).n} can block.`,'q')}else{no.add(b);log(P.i,`${card(i).n} cannot block: ${vai(P)?P.name+' cannot':'you cannot'} pay {${t}}.`,'q')}}
  if(no.size)for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(b=>!no.has(b))}
// ninjutsu: after blockers, return an unblocked attacker you control to hand and put a Ninja from your hand onto the battlefield tapped and attacking
// N:nj,COST,FILTER,z: commander ninjutsu works from the command zone too and costs no commander tax, because nothing is cast
const njF=h=>h.k===HIDK?null:card(h).fx.find(f=>f.op==='nj'&&f.tr==='N');
const njZone=p=>[...p.hand,...p.cmd.filter(h=>njF(h)?.a[2]==='z')];
// CR 509.1h: a blocked attacker stays blocked, even when all its blockers have left combat. a: entry in G.cb.atks;
// a.bk is set once the blocks are final. Before that the declared blocks count.
const isBlocked=(cb,a)=>!!(a.bk||cb.bl[a.id]?.length);
const fixBlocks=cb=>{for(const a of cb.atks)if(cb.bl[a.id]?.length)a.bk=1};
function njOpts(p){if(!G.cb||G.cb.p!==p.i)return[];const U=G.cb.atks.filter(a=>!isBlocked(G.cb,a)&&byId(a.id)?.c===p.i);if(!U.length)return[];const R=[];for(const h of njZone(p)){const f=njF(h);if(!f||nameBanned(h)||!planPay(p,parseCost(f.a[0])))continue;for(const a of U)if(!f.a[1]||fit(byId(a.id),f.a[1],p))R.push({n:h.id,a:a.id})}return R}
function ninja(p,o){const h=njZone(p).find(x=>x.id===o.n),A=G.cb?.atks.find(x=>x.id===o.a),i=A&&byId(o.a);if(!h||!i||isBlocked(G.cb,A))return;const f=njF(h),pl=f&&(!f.a[1]||fit(i,f.a[1],p))&&planPay(p,parseCost(f.a[0]));if(!pl)return;doPay(p,pl);abilityUsed(p,h,null,{});const d=A.def,pw=A.pw,fz=where(h.id)?.z;
  log(p.i,`${vai(p)?p.name+' returns':'You return'} ${card(i).n} to ${vai(p)?'their':'your'} hand: ${f.a[1]?'':'ninjutsu, '}${card(h).n} enters tapped and attacking.`,'q');move(i,'hand');const r=move(h,'bf',{c:p.i,tap:1});if(!r)return;G.cb.atks.push(pw!=null?{id:r.id,def:d,pw}:{id:r.id,def:d});etb(r,{fz})}
function aiNinja(p){for(let k=0;k<3;k++){const O=njOpts(p);let b=null,bs=0;for(const o of O){const s=val(njZone(p).find(x=>x.id===o.n))-val(byId(o.a));if(s>bs){bs=s;b=o}}if(!b)return;ninja(p,b)}}
function unbl(){ // "attacks and isn't blocked" triggers; returns how many were queued
  blTax();
  const cb=G.cb,p=G.players[cb.p];let n=0;for(const x of cb.atks){if(isBlocked(cb,x))continue;const a=byId(x.id),F=a?fl(a,'ubk'):[];if(!F.length)continue;n+=F.length;queue(p,a,F,{subj:info(a),def:x.def,xc:p.i})}return n}
// xbx[=FILTER]: the attached creature blocks or becomes blocked by a creature, xbb: only the latter. The event is about that other creature.
const metInCombat=(s,tr,z)=>queue(G.players[s.c],s,fl(s,tr).filter(f=>!f.flt||fit(z,f.flt,G.players[s.c])),{subj:info(z),xc:z.c});
function blocked(){ // triggers on blocking
  blTax();fixBlocks(G.cb);
  const cb=G.cb,p=G.players[cb.p];for(const k in cb.bl){const a=byId(+k),B=cb.bl[k].map(byId).filter(Boolean);if(!a||!B.length)continue;const d=cb.atks.find(x=>x.id===a.id)?.def,it={subj:info(a),def:d,xc:p.i};
    if(a.ring&&p.ring>=3)for(const b of B)
      G.stack.push(markAbility({id:G.nid++,trig:1,p:p.i,c:{...a},fx:[{tr:'bb',op:'ringDelay',a:[]}],it:{blocker:b.id,object:b.objectId}}));
    queue(p,a,fl(a,'bl').filter(f=>f.flt==null),it);for(const s of withEm(p))queue(p,s,fl(s,'bl').filter(f=>f.flt!=null&&fit(a,f.flt,p)),it);
    for(const s of atts(a))queue(G.players[s.c],s,fl(s,'xbl'),it); // the attached creature becomes blocked
    if(has(a,'h'))for(const b of B)if(!has(b,'h')){b.mp=(b.mp||0)-1;b.mq=(b.mq||0)-1;log(p.i,`Flanking: ${card(b).n} gets -1/-1.`,'q')}
    for(const b of B)queue(p,a,fl(a,'bb').filter(f=>!f.flt||fit(b,f.flt,p)),{subj:info(b),def:d,xc:b.c});
    for(const b of B){queue(G.players[b.c],b,fl(b,'bk').filter(f=>!f.flt||fit(a,f.flt,G.players[b.c])),{subj:info(a),xc:b.c});for(const s of atts(b)){queue(G.players[s.c],s,fl(s,'xb'),{subj:info(b),xc:b.c});metInCombat(s,'xbx',a)}for(const s of atts(a)){metInCombat(s,'xbx',b);metInCombat(s,'xbb',b)}}}
  // bkA=FILTER: every blocking creature once, whoever controls it and however many attackers it blocks
  const B=[...new Set(Object.values(cb.bl).flat())].map(byId).filter(Boolean);
  if(B.length)for(const q of alive())for(const s of withEm(q))if((card(s).aB||s.gx)&&onDuty(s))for(const b of B)queue(q,s,fl(s,'bkA').filter(f=>fit(b,f.flt,q)),{subj:info(b),xc:b.c})}
// combat rows: per attacker, what goes to blockers (b.z), what it takes (x), what reaches the player (p) and how much of that is trample (t)
const kRows=cb=>cb.atks.map(a=>{const i=byId(a.id),L=cb.bl[a.id]||[];const w=a.pw!=null?byId(a.pw):null;return i&&{id:a.id,n:card(i).n,k:pow(i)+'/'+tou(i),d:a.def,...(a.pw!=null?{w:a.pw,wn:w?card(w).n:'—'}:{}),p:0,t:0,x:0,g:isBlocked(cb,a)?1:0,b:L.map(byId).filter(Boolean).map(b=>({id:b.id,n:card(b).n,z:0}))}}).filter(Boolean);
// The summary of a combat covers both damage steps (CR 510.4): the regular step goes on with the rows of the first-strike step.
function ksRows(cb,first){
  const now=kRows(cb),before=!first&&cb.ks;
  if(!before)return cb.ks=now;
  const hit=r=>r.p||r.b.some(b=>b.z);
  return cb.ks=[...before.map(o=>{
    const r=now.find(r=>r.id===o.id);
    return r?{...o,k:hit(o)?o.k:r.k,b:[...o.b,...r.b.filter(b=>!o.b.some(x=>x.id===b.id))]}:o;
  }),...now.filter(r=>!before.some(o=>o.id===r.id))];
}
// preview: computes combat damage with the current blocks without changing anything
function kampfV(){const cb=G.cb;if(!cb)return[];return pure(()=>{
  const bl={};for(const k in cb.bl){const i=byId(+k),L=cb.bl[k];bl[k]=i&&L.length<minBlk(i)?[]:i&&L.length>1&&has(i,'O')?L.slice(0,1):L}
  const R=kRows({atks:cb.atks,bl}),dm={},tot=new Set(),weh=(s,t,n)=>{dm[t.id]=(dm[t.id]||0)+n;if((dm[t.id]+(t.dmg||0)>=tou(t)||has(s,'D'))&&!has(t,'I'))tot.add(t.id)};
  for(const pass of[1,2]){const act=i=>i.noCombat!==G.turns&&(pass===1?has(i,'1')||has(i,'2'):!has(i,'1')||has(i,'2')),H=[];
    for(const r of R){if(tot.has(r.id))continue;const i=byId(r.id),q=G.players[r.d],P=G.players[i.c],B=r.b.filter(b=>!tot.has(b.id)),W=r.w!=null?byId(r.w):null,hw=n=>r.w==null?schad(P,i,q,null,n,1,true):W?schad(P,i,G.players[W.c],W,n,1,true):0;
      if(act(i)){let n=combatPower(i);if(!r.g)r.p+=hw(n);else{for(const b of B){const c=byId(b.id),need=has(i,'D')?1:Math.max(0,tou(c)-(c.dmg||0)-(dm[c.id]||0)),k=b===B.at(-1)&&!has(i,'T')?n:Math.min(n,need),z=schad(P,i,G.players[c.c],c,k,1,true);b.z+=z;if(z>0)H.push([i,c,z]);n-=k}
        if(has(i,'T')&&n>0){const z=hw(n);r.p+=z;r.t+=z}}}
      for(const b of B){const c=byId(b.id);if(act(c)){const z=schad(G.players[c.c],c,P,i,combatPower(c),1,true);r.x+=z;if(z>0)H.push([c,i,z])}}}
    for(const x of H)weh(...x)}
  for(const r of R){if(tot.has(r.id))r.tot=1;for(const b of r.b)if(tot.has(b.id))b.tot=1}return R})}
const kSum=(L,f)=>{const m=new Map();for(const b of L)m.set(b.n,(m.get(b.n)||0)+b[f]);return[...m].filter(x=>x[1])};
// combat damage to an attacked planeswalker or battle: loyalty or defense counters go, a creature (an animated planeswalker) is also damaged
function dmgW(t,n,s,late){const c=card(t),place=c.loy!=null||!!c.bat;if(place&&n>0&&!placeHit(t,n,late,s))return;if(!c.cr&&(c.loy!=null||c.bat)&&n>0)wounded(t,{subj:info(t),amt:n});if(c.loy!=null){t.loy-=n;/* hw=FILTER: a creature of yours deals combat damage to a planeswalker */const P=G.players[s.c],X={subj:info(t),xc:t.c,amt:n};for(const z of withEm(P))queue(P,z,fl(z,'hw').filter(f=>fit(s,f.flt,P)),X)}if(c.bat)take(t,'defense',n);if(c.loy!=null||c.bat)hitPlace(t,n,s,c);if(c.cr&&(place?n>0:hurtCr(t,n,late,s))&&has(s,'D')&&!has(t,'I'))t.dmg=999}
// "… deals combat damage to a player or planeswalker" (hW, xhW; watchers of your creatures: hwp=) and "… or battle" (hB, xhB, hwb=)
function hitPlace(t,n,s,c){
  const P=G.players[s.c],k=c.loy!=null?'W':'B',def=G.cb?.atks.find(a=>a.id===s.id)?.def??t.c,X={subj:info(s),xc:def,def,amt:n};
  queue(P,s,fl(s,'h'+k),X);
  for(const z of atts(s))queue(G.players[z.c],z,fl(z,'xh'+k),X);
  for(const z of withEm(P))queue(P,z,fl(z,k==='B'?'hwb':'hwp').filter(f=>fit(s,f.flt,P)),X);
}
function assignUnblocked(p,i,pass,target){
  const grants=s=>s&&s.c===p.i&&card(s).fx.some(f=>f.tr==='N'&&f.op==='asUnblocked'&&(s===i||f.a[0]==='team'));
  if(!target||!G.cb.atks.some(a=>grants(byId(a.id)))&&!atts(i).some(z=>card(z).fx.some(f=>f.op==='asUnblocked'&&f.a[0]==='X')))return false; // X: on an Aura, the enchanted creature
  const name=target.life!=null?target.name:card(target).n;
  const yes=rulePick(p,['asUnblocked',i.id,pass],card(i).n+' — Combat damage',
    ['Assign normally','Assign to '+name],p.ai?1:0);
  if(yes)log(p.i,card(i).n+' assigns damage to '+name+' as though unblocked.');
  return yes;
}
function combatDmg(ps=[1,2],deferEnd=false){ // ps: the damage steps to run now (first strike [1], regular [2])
  const cb=G.cb;if(!cb)return;
  // CR 510.4: remember both sides at the start of the first step, even under Fog.
  if(ps[0]===1){
    cb.firstStrikers={};
    for(const id of [...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()]){
      const i=byId(id);
      if(i&&(has(i,'1')||has(i,'2')))cb.firstStrikers[id]=i.objectId??0;
    }
  }
  G.step=ps[0]===1?'firstStrikeDamage':'combatDamage';
  const fog=G.fog&&!alive().some(q=>withEm(q).some(z=>fl(z,'pdY').length))&&![...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].some(id=>{const i=byId(id);return i&&unpreventable(G.players[i.c],i,1)});
  if(fog){if(ps.includes(2)){log(cb.p,'Combat damage is prevented.');if(G.fog===2)G.fog=0}}
  else{
  for(const d of new Set(cb.atks.map(a=>a.def)))if(d!==cb.p&&cb.atks.some(a=>a.def===d&&a.pw==null&&byId(a.id)&&!isBlocked(cb,a)))for(const s of[...G.players[d].bf])if(card(s).fx.some(f=>f.op==='jwl')){const q=G.players[cb.p];gainControl(s,q.i);s.tap=0;log(q.i,`${nm(q)==='you'?'You take':q.name+' takes'} ${card(s).n} and draws three cards.`.replace('take Coveted Jewel and draws','take Coveted Jewel and draw'),d?'':'bad');draw(q,3)}
  const p=G.players[cb.p],blocked=new Set(cb.atks.filter(a=>isBlocked(cb,a)).map(a=>a.id));
  const sum={},again=!ps.includes(1)&&!!cb.ks,KS=G.sim?null:ksRows(cb,!again),here=new Set([...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].filter(id=>byId(id))),trp={},sumW={};let dop=again?1:0;
  const rec=(s,t,n,iP,tr)=>{if(!KS)return;const r=KS.find(r=>r.id===s.id);if(r){if(iP){r.p+=n;if(tr){r.t+=n;r.t1=(r.t1||0)+n;trp[t.i]=(trp[t.i]||0)+n}}else{const b=r.b.find(b=>b.id===t.id);if(b){b.z+=n;b.z1=(b.z1||0)+n}}r.j=1}else{const q=!iP&&KS.find(r=>r.id===t.id);if(q){q.x+=n;q.x1=(q.x1||0)+n;q.j=1}}};
  const zeile=pass=>{if(!KS)return;const Z={};for(const r of KS){if(r.g&&(r.j||pass===2&&!r.gz)){r.gz=1;const t=kSum(r.b,'z1').map(([n,z],k)=>`${z}${k?'':' damage'} to ${n}`);if(r.t1)t.push(`${r.t1} tramples through to ${r.wn??nm(G.players[r.d])}`);const s=`${r.n} blocked${r.b.length?' by '+group(r.b.map(b=>b.n)):''}: ${[...t,...(r.x1?[`takes ${r.x1}${t.length?'':' damage'}`]:[])].join(', ')||'no damage'}.`;Z[s]=(Z[s]||0)+1}r.j=r.t1=r.x1=0;for(const b of r.b)b.z1=0}
    for(const s in Z){log(cb.p,(dop||pass===1?(pass===1?'First strike: ':'Then: '):'')+(Z[s]>1?Z[s]+'× ':'')+s,'');G.log.at(-1).ks=1}if(pass===1)dop=1};
  const MB=new Map();{const C={};for(const k in cb.bl)for(const b of cb.bl[k])(C[b]??=[]).push(+k);for(const b in C)if(C[b].length>1)MB.set(+b,C[b])}
  for(const pass of ps){
    nextEvent();
    G.step=pass===1?'firstStrikeDamage':'combatDamage';
    const first=i=>cb.firstStrikers?.[i.id]===(i.objectId??0);
    const act=i=>i.noCombat!==G.turns&&(pass===1?first(i):!first(i)||has(i,'2'));
    if(pass===1&&![...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].some(id=>{const i=byId(id);return i&&act(i)}))continue;
    const hit=[];
    for(const a of cb.atks){const i=byId(a.id);if(!i)continue;const d=G.players[a.def],W=a.pw!=null?byId(a.pw):null,to=(n,tr)=>{if(a.pw==null)hit.push([i,d,n,tr]);else if(W)hit.push([i,W,n,tr,1])}; // a removed planeswalker or battle takes no damage
      const B=(cb.bl[a.id]||[]).map(byId).filter(Boolean);
      if(act(i)){let n=combatPower(i);
        if(!blocked.has(a.id)||n>0&&assignUnblocked(p,i,pass,a.pw==null?d:W)){to(n)}
        else{for(const b of B){const need=has(i,'D')?1:Math.max(0,tou(b)-(b.dmg||0)),k=b===B.at(-1)&&!has(i,'T')?n:Math.min(n,need);hit.push([i,b,k]);n-=k}if(has(i,'T')&&n>0)to(n,1)}}
      for(const b of B)if(act(b)&&!MB.has(b.id))hit.push([b,i,combatPower(b)]);
    }
    for(const [bid,L] of MB){const b=byId(bid);if(!b||!act(b))continue;let n=combatPower(b);const A=L.map(byId).filter(Boolean);for(const a of A){const k=a===A.at(-1)?n:Math.min(n,has(b,'D')?1:Math.max(0,tou(a)-(a.dmg||0)));if(k>0)hit.push([b,a,k]);n-=k}}
    const watch=alive().flatMap(q=>[...withEm(q)].filter(z=>z.gx||card(z).aO||grantedTriggers(z).length).map(z=>[q,z]));
    RDHIT=hit;G.adh=1;
    const late=[],dealt=new Map(),count=(s,n)=>dealt.set(s,(dealt.get(s)||0)+n);for(const [s,t,n0,tr,wq,done] of hit){RDU=done||[];const iP=t.life!==undefined&&!!t.lib,n=schad(G.players[s.c],s,iP?t:G.players[t.c],iP?null:t,n0,1);if(n<=0)continue;
      if(wq){if(!byId(t.id))continue;const r=KS?.find(r=>r.id===s.id);if(r){r.p+=n;if(tr){r.t+=n;r.t1=(r.t1||0)+n}r.j=1}const k=sumW[t.id]??={n:card(t).n,d:0,t:0,c:t.c};k.d+=n;if(tr)k.t+=n;if(has(s,'L'))gain(G.players[s.c],n);if(!card(t).cr)count(s,n);dmgW(t,n,s,late);continue}if(iP&&t.palm){t.palm=0;log(t.i,`Deflecting Palm prevents ${n} damage from ${card(s).n}.`,'good');dmgP(G.players[s.c],n,t,{k:'Deflecting Palm',id:-1,c:t.i,o:t.i},'Deflecting Palm');continue}
      if(iP && preventPlayerHit(t,n,'combat damage'))continue;
      rec(s,t,n,iP,tr);if(!iP&&byId(s.id)&&fl(s,'hcr').length)queue(G.players[s.c],s,fl(s,'hcr'),{subj:info(t),xc:t.c,amt:n});
      if(has(s,'L'))gain(G.players[s.c],n);if(iP)count(s,n);
      if(t.life!==undefined&&t.lib){t.cdt=G.turns;sum[t.i]=(sum[t.i]||0)+n;if(s.cmd){t.cd[s.id]=(t.cd[s.id]||0)+n}
        {const tx=toxic(s);if(has(s,'n'))putP(t,'poison',n+tx,s.c);else{hurt(t,n,'combat damage',1,true,s.c);if(tx&&!t.dead)putP(t,'poison',tx,s.c)}}const P=G.players[s.c];if(card(s).t.includes('Pirate')){if(t.pdn?.t!==G.turns)t.pdn={t:G.turns,L:[]};if(!t.pdn.L.includes(s.id))t.pdn.L.push(s.id)}if(!G.sim){const k=t.i+'-'+P.i;(G.grud??={})[k]=Math.min(6,(G.grud[k]||0)+n*.15)}if(n>=5)evp('d5',P);if(card(s).t.includes('Human')&&stat(t,'mik').length&&byId(s.id))strike(s,'d',t,s,'Mikaeus, the Unhallowed');if(G.mon===t.i){G.mon=P.i;log(P.i,vai(P)?`${P.name} becomes the monarch.`:'You become the monarch.')}if(card(s).t.includes('Zombie'))P.zh=1;
        if(G.over)break;const X={subj:info(s),xc:t.i,def:t.i,amt:n};queue(P,s,trigs(s,'h'),X);noteHit(s,t);for(const z of all())if(z.atp===t.i)queue(G.players[z.c],z,fl(z,'hpE').filter(f=>fit(s,f.flt,G.players[z.c])),X);for(const z of atts(s))queue(G.players[z.c],z,fl(z,'xh'),X);if(watch.length)combatHit(watch,s,t,n,pass);dmgEv(P,s,t,n,pass);const HG=P.gy.filter(z=>card(z).gR&&card(z).aH),HB=[...withEm(P).filter(z=>z.gx||z.ring||card(z).aH||grantedTriggers(z).length),...HG],hf=(z,tr)=>HG.includes(z)?fl(z,tr).filter(f=>f.op==='bre'||fromGY(f)):fl(z,tr);for(const z of HB)queue(P,z,hf(z,'Hc').filter(f=>fit(s,f.flt,P)),X);for(const z of HB)for(const f of hf(z,'H')){const key=z.id+':'+t.i;if((G.once??={})[key])continue;if(fit(s,f.flt,P)){G.once[key]=1;queue(P,z,hf(z,'H').filter(g=>fit(s,g.flt,P)),X)}}}
      else if(hurtCr(t,n,late,s)&&has(s,'D')&&!has(t,'I'))t.dmg=999}
    RDHIT=null;delete G.adh;if(G.over)break;dealAfter();for(const [,n,s] of late)count(s,n);for(const [s,n] of dealt)dealtBy(s,n,1);for(const t of new Set(late.map(x=>x[0])))enrage(t,late.filter(x=>x[0]===t).reduce((a,x)=>a+x[1],0));zeile(pass);if(G.over)break;sba();
  }
  for(const k in sumW){const w=sumW[k];log(cb.p,`${w.d} combat damage to ${w.n}${w.t?w.d===w.t?', all of it trample':`, including ${w.t} trample`:''}.`,w.c===HU?'bad':'');if(KS)G.log.at(-1).ks=1}
  for(const k in sum){log(cb.p,`${sum[k]} combat damage to ${nm(G.players[k])}${trp[k]?sum[k]===trp[k]?', all of it trample':`, including ${trp[k]} trample`:''}.`,k==='0'?'bad':'');if(KS)G.log.at(-1).ks=1}
  if(KS?.length){const w=id=>here.has(id)&&where(id)?.z!=='bf';for(const r of KS){if(w(r.id))r.tot=1;for(const b of r.b)if(w(b.id))b.tot=1;delete r.j;if(ps.includes(2))delete r.gz}G.ks={t:G.turns,n:G.lc,c:cb.p,R:KS}}
  }
  if(!ps.includes(2))return; // first-strike damage only: combat goes on
  if(deferEnd)return;
  finishCombatStep();
  if(!G.xc)main2(G.players[G.active]);
}
function finishCombatStep(){
  G.step='endCombat';
  for(const d of G.ringDelays||[]){
    if(!G.players[d.seat].dead)G.stack.push(markAbility({id:G.nid++,trig:1,p:d.seat,c:d.src,fx:[{tr:'endCombat',op:'ringSac',a:[]}],it:d}));
  }
  delete G.ringDelays;
  if(G.players[G.active]&&!G.players[G.active].dead)evp('oce',G.players[G.active]); // at end of combat on your turn
  G.once={};for(const i of all())if(i.my)move(i,'ex');for(const i of all())if(i.dec===G.turns){delete i.dec;strike(i,'d',G.players[i.c],null,'End of combat')}for(const i of all())if(i.eoc?.t===G.turns){const k=i.eoc.k;delete i.eoc;const q=G.players[i.c];if(k==='q'){log(q.i,`End of combat: ${card(i).n} is sacrificed.`,'q');sacr(i)}else if(k==='d')strike(i,'d',q,null,'End of combat');else if(k==='x'){log(q.i,`End of combat: ${card(i).n} is exiled.`,'q');move(i,'ex',{force:1})}else if(k==='h'){log(q.i,`End of combat: ${card(i).n} returns to hand.`,'q');move(i,'hand')}else if(k==='r'&&cnt(i,'p1')){take(i,'p1',1);log(q.i,`End of combat: ${card(i).n} loses a +1/+1 counter.`,'q')}}G.cb=null;sba();
}
