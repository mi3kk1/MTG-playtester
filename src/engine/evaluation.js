// ---------- Evaluation ----------
const FXV={K:2.2,W:4,C:1,D:1.2,O:1.1,L:.8,E:1.6,J:2.5,U:1.8,S:3,N:1.6,R:1,Z:5,G:.8,Q:1,B:2,H:.3,P:.6};
const val=i=>{const c=card(i);if(c.land)return .6+c.fx.length*.2;if((i.t!=null||i.cu)&&!i.ck)return c.cr?pow(i)*.5+.3:.5;
  return c.cmc*.5+(c.cr?pow(i)*.55:c.cmc*.25)+c.fx.filter(f=>'uzcCdnNaLkhHmX'.includes(f.tr[0])).reduce((a,f)=>a+(FXV[f.op]||.4),0)*.7+(c.eq?.6:0)+(i.p1||0)*.3+(i.cmd?1.5:0)+(i.loy||0)*.4+((i.qc||0)+Object.entries(i.ct||{}).reduce((a,[k,n])=>a+(k==='stun'||k==='finality'||k==='defense'?-.6:.6)*n,0))*.3};
const board=p=>pure(()=>p.bf.reduce((a,i)=>a+val(i),0));
function threat(p){return board(p)+Math.max(0,p.life)*.08+p.hand.length*.4+(!p.ai?[-4,0,5][G.opts.lvl]:0)}
const isTop=p=>pure(()=>threat(p)>=Math.max(...alive().map(threat))-.01);
const K=(c,op,tr)=>c.fx.filter(f=>f.op===op&&(tr==null||f.tr===tr));
function worst(p){return [...p.hand].sort((a,b)=>hv(p,a)-hv(p,b))[0]}
function hv(p,i){const c=card(i),l=p.bf.filter(x=>card(x).land).length;if(c.land)return l+p.hand.filter(x=>card(x).land).length>6?0:5-l*.4;return c.cmc<=l+2?c.cmc*.6+c.fx.length+1:1}
function kills(i,m,p,it){
  if(has(i,'X')&&i.c!==p.i)return false;
  if(m==='d')return !has(i,'I');
  if(m[0]==='#')return card(i).loy!=null?(i.loy<=numAI(m.slice(1),p,it)):tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it)&&!has(i,'I');
  if(m[0]==='-')return tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it);
  return true;
}
const srcC=it=>it?.c&&typeof it.c==='object'?card(it.c):it?.k||it?.t!=null?card(it):it?.self?card(it.self):null;
const PCN={W:'White',U:'Blue',B:'Black',R:'Red',G:'Green'};
function pcAI(p,i){const m={W:0,U:0,B:0,R:0,G:0};for(const s of G.stack)if(s.p!==p.i){const c=srcC(s);if(c)for(const x of c.col||'')if(x in m)m[x]+=5}for(const q of foes(p))for(const x of q.bf)if(!card(x).land)for(const y of card(x).col||'')if(y in m)m[y]++;return PCN[Object.keys(m).sort((a,b)=>m[b]-m[a])[0]]} // protection from the color of your choice: the color the opponents use most
// the color a computer player's own cards need most, compared with the lands that already make it
function ownColor(p,colors){
  const need=k=>[...p.cmd,...p.hand,...p.lib].reduce((n,i)=>n+(card(i).c?.pips||[]).filter(x=>x.includes(k)).length,0);
  const have=k=>p.bf.filter(i=>{const m=card(i).mana;return m&&(i.chosenColor?i.chosenColor===k||card(i).fx.some(f=>f.op==='chosenMana'&&f.a[1]===k):m.c.includes(k))}).length;
  const worth=Object.fromEntries(colors.map(k=>[k,need(k)/(1+have(k))]));
  return [...colors].sort((a,b)=>worth[b]-worth[a])[0];
}
// permanents that give protection to a kind of permanents: "Cats you control have protection from Rats" (N:ga,Cat,N:pr2@Rat)
let PGc=null;
const protGivers=()=>{const k=bfKey();if(PGc?.g!==G||PGc.k!==k)PGc={g:G,k,L:all().flatMap(s=>card(s).fx.filter(f=>f.op==='ga'&&f.tr==='N'&&f.a[1].startsWith('N:pr2@')).map(f=>({s,f})))};return PGc.L};
const givenProt=i=>{const L=protGivers();return L.length?L.filter(({s,f})=>(s.c===i.c||f.a[3]==='A')&&!(f.a[2]&&s.id===i.id)&&fit(i,f.a[0],G.players[i.c])).map(({f})=>pfx(sh2(f.a[1]))):L};
// N:xp,noid: protection from each color that isn't in your commander's color identity
const outsideColors=p=>{const C=identityOf(p);return C==null?'nothing':Object.keys(PCN).filter(k=>!C.includes(k)).map(k=>PCN[k]).join('/')||'nothing'};
const protL=i=>[...givenProt(i),...fl(i,'N').filter(f=>f.op==='pr2'&&(f.a[0]!=='chosen'||i.chosenColor)&&(!f.cnd||cond(f.cnd,G.players[i.c],i))).map(f=>f.a[0]==='chosen'?{...f,a:[PCN[i.chosenColor]]}:f),...atts(i).flatMap(s=>card(s).fx.filter(f=>f.op==='xp').map(f=>f.a[0]==='noid'?{...f,a:[outsideColors(G.players[s.c]),...f.a.slice(1)]}:f))];
// Protection makes an Aura or Equipment that has the quality fall off (CR 702.16c-d). xp's second field is the card's own
// exception: "This effect doesn't remove this Aura" (self) or "… doesn't remove Auras" (auras).
const repels=(h,s)=>{
  if(fromChosen(h,s.c))return true;
  const L=protL(h);if(!L.length)return false;
  const c=card(s),own=new Set(card(s).fx.filter(f=>f.op==='xp'&&/^(self|mine)$/.test(f.a[1])));
  // mine: "… doesn't remove Auras and Equipment you control that are already attached to it" (Benevolent Blessing)
  if(s.at===h.id)for(const z of atts(h))if(z.c===s.c)for(const f of card(z).fx)if(f.op==='xp'&&f.a[1]==='mine')own.add(f);
  return L.some(f=>!own.has(f)&&!(f.op==='xp'&&f.a[1]==='auras'&&c.aura)&&costHit(c,f.a[0]));
};
const enchants=c=>c.fx.find(f=>f.op==='K'&&f.tr==='N');
// The Aura's "Enchant …" restriction, seen from the player who controls the Aura. "With another Aura attached" doesn't count the Aura itself.
function mayEnchant(p,s,h){
  const k=enchants(card(s)),flt=k?.a[4],side=k?.a[5];
  if(side&&(h.c===p.i)!==(side==='Y'))return false;
  if(k&&!(k.a[0]==='l'||k.a[0]==='L'?card(h).land:k.a[0]!=='P'&&(flt||card(h).cr)))return false;
  if(!flt)return true;
  if(/\benchanted\b/.test(flt)&&!atts(h).some(x=>x.id!==s.id&&card(x).aura))return false;
  return fit(h,flt,p);
}
const canHold=(h,s,p=G.players[s.c])=>!repels(h,s)&&(!card(s).aura||mayEnchant(p,s,h));
// a computer player's equip ability or Aura spell targets the host, so its own creature with shroud is no host
// "gets -0/-X", "+1/-1", "-2/-0": people may aim it at any creature; what only weakens, a computer player aims at an opponent's
const weakens=a=>/^-/.test(a[0])||a[0]==='0'&&/^-/.test(a[1]||'');
const canEquip=(h,s)=>!has(h,'9')&&canHold(h,s);
// "Equip legendary creature {1}", "Equip Knight {1}": at,leg or at,=FILTER
const equipFits=(f,h,p)=>f.a[0]==='leg'?card(h).leg:f.a[0]?.[0]!=='='||fit(h,f.a[0].slice(1),p);
// 9: shroud. Nobody can target it, its controller neither (X beside it covers the opponents)
const prot=(i,it)=>{if(has(i,'9'))return true;if(i.chp!=null&&it&&fromChosen(i,it.p??(typeof it.c==='number'?it.c:it.c?.c)))return true;const L=protL(i),H=fl(i,'N').filter(f=>f.op==='hxf');if(!L.length&&!H.length)return false;const c=srcC(it);return!!c&&(L.some(f=>costHit(c,f.a[0]))||H.some(f=>hexFrom(i,f,c,it)))};
// N:hxf,FILTER: opponents can't target it with spells that fit or abilities of sources that fit. N:hxf,FILTER,h is the
// keyword "hexproof from" (CR 702.11d), which effects that remove hexproof also remove.
function hexFrom(i,f,c,it){
  const seat=it.p??(typeof it.c==='number'?it.c:it.c?.c);
  if(seat==null||seat===i.c||!costHit(c,f.a[0]))return false;
  return f.a[1]!=='h'||!(G.nohx!=null&&i.c!==G.nohx)&&survivesLoss(i,'X',nextGrant(i));
}
const nextGrant=i=>i.kwStamp?.X||0;
// how dangerous a creature is to p: power that can get through, lifelink, commander damage (only for opponents that think ahead)
function danger(i,p){if(!G.opts.lvl||OLD(p)||!card(i).cr)return 0;const w=Math.max(0,pow(i))*(has(i,'2')?2:1);let v=w*(pure(()=>evas(i,p))?.35:.15);if(has(i,'L'))v+=w*.1;if(i.cmd)v+=((p.cd?.[i.id]||0)+w>=21?6:(p.cd?.[i.id]||0)/7);return v}
function bestTarget(p,f,it,only){
  const [ts,m,,ex,fx2]=f.a;let b=null,bs=0;
  for(const q of foes(p)){const w=isTop(q)?1.25:1;
    for(const i of q.bf){if(only&&!only(i))continue;if(!matches(i,ts)||!kills(i,m,p,it))continue;if(ex&&[...ex].some(x=>card(i).col.includes(x)))continue;if(fx2&&!fit(i,dynF(fx2,p,it),p))continue;if(locked(i,'a')&&locked(i,'b')&&m!=='d')continue;if(prot(i,it))continue;if(!wardPay(p,i.id,1,it?.k!=null&&!byId(it.id)))continue;if(f.a[5]==='Y')continue;if(f.no?.includes(i.id)||f.a[6]==='D'&&f.no?.some(x=>byId(x)?.c===i.c))continue;
      if(!(card(i).cr||card(i).loy!=null)&&/^[#-]/.test(m))continue;
      const s=(val(i)+danger(i,p)+(q.ai?0:[-1.5,0,1][G.opts.lvl]))*w*(m==='h'?.75:m==='o'?.3:1);if(s>bs){bs=s;b=i}}}
  return b?{i:b,s:bs}:null;
}
// Exile until the next end step: a token doesn't return, a card of yours enters again, a creature of an opponent is only away for a while.
function blinkTarget(p,f,it){
  const src=it?.id!=null?byId(it.id)||it:it;let best=null;
  for(const i of all()){
    if(!costTargetLegal(p,src,f,i)||i.id===it?.id||i.c!==p.i&&!wardPay(p,i.id,1,f.tr==='S'))continue;
    const s=i.c===p.i?(isTok(i)?-val(i):fl(i,'e').length*1.5-(atts(i).length?1:0)-(card(i).land?.4:.2))
      :isTok(i)?val(i):card(i).cr&&!i.tap?val(i)*.2:val(i)*.1;
    if(!best||s>best.s)best={i,s};
  }
  return best;
}
function wipeDelta(p,f,it){
  const [ts,m,sc]=f.a,ft=dynF(f.a[3],p,it);let mine=0,th=0;
  for(const i of all()){if(!matches(i,ts)||(ft&&!fit(i,ft,p)))continue;const me=i.c===p.i;if(me&&sc==='O')continue;
    const x={...i};if(!me&&sc==='Y')continue;if(m!=='q'&&m!=='x'&&m!=='h'&&m!=='s'&&!killsW(x,m,p,it))continue;
    const v=val(i)*(m==='h'?.6:m==='o'?.15:1);if(me)mine+=v;else th+=isTop(G.players[i.c])?v*1.1:v*.8}
  return th-mine*1.4;
}
const killsW=(i,m,p,it)=>m==='d'?!has(i,'I'):m[0]==='#'?tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it)&&!has(i,'I'):m[0]==='-'?tou(i)<=numAI(m.slice(1),p,it):m[0]==='~'?tou(i)+ +m.split('/')[1]<=0:true;
// benefit when one of your creatures dies (Atla's Eggs, Grave Pact …) or is dealt damage (enrage)
let DB0=0;
function deathBonus(p,i){if(DB0)return 0;DB0=1;let v=0;const it={subj:info(i)};for(const s of p.bf)for(const f of card(s).fx)if((f.tr==='dY'||f.tr==='dA')&&fit(i,f.flt,p))v+=Math.max(0,fxScore(p,f,it));for(const f of card(i).fx)if(f.tr==='dS')v+=Math.max(0,fxScore(p,f,it));DB0=0;return Math.min(5,v)}
function rageBonus(p,i,n){if(DB0||tou(i)-(i.dmg||0)<=n)return 0;DB0=1;let v=0;for(const f of card(i).fx)if(f.tr==='dd'&&f.flt==null)v+=Math.max(0,fxScore(p,f,{...i,subj:info(i)}));for(const s of p.bf)for(const f of card(s).fx)if(f.tr==='dd'&&f.flt!=null&&fit(i,f.flt,p))v+=.7;DB0=0;return Math.min(4,v)}
// how likely roll!A!B is before the roll, for a d6 or a d20 (the condition doesn't name the die)
function rollChance(c){
  const m=/(^|[>&])(\^?)roll!(\d*)!?(\d*)/.exec(c||'');
  if(!m)return 1;
  const a=+(m[3]||1),b=+(m[4]||0),faces=Math.max(a,b)>6?20:6,v=Math.max(0,Math.min(b||faces,faces)-a+1)/faces;
  return m[2]?1-v:v;
}
function fxScore(p,f,it){return pure(()=>fxScore0(p,f,it))*(/(^|[>&^])(won|lost|flip|clash|fwn)\b/.test(f.cnd||'')?.5:rollChance(f.cnd))} // half the coin flips are won
function fxScore0(p,f,it){
  const a=f.a,n=numAI(a[0],p,it);
  switch(f.op){
    case'dtn':return Math.min(10,all().filter(i=>i.c!==p.i&&fit(i,a[0],p)).reduce((s,i)=>s+Math.min(4,val(i)*.6),0));case'shp':return a[0]==='T'?Math.max(0,...foes(p).map(q=>shapeSum(p,f,it,[q]))):shapeSum(p,f,it,a[0]==='J'?[]:whoP(a[0],p,f,it));case'tgp':{const t=grantAim(p,f,it);return t?a[2]==='lock'?Math.min(4,val(t)*.6):a[2]==='type'?(p.bf.some(s=>card(s).fx.some(g=>g.tr[0]==='a'&&g.op==='S'))?2:.2):a[2]==='anim'&&t.c!==p.i?val(t):a[2]==='look'?a[3][0]==='t'?moreGain(t,a[3]):.05:a[2]==='shape'?shapeGain(p,f,t):1.5:0}case'epl':{if((a[2]||'').includes('u')){const no=eplFx((a[5]||'').replace(/^\^/,'')),W=a[0][0]==='T'?(f.tf!=null?[G.players[f.tf]]:[lifeAim(p,f,it)].filter(Boolean)):whoP(a[0],p,f,it);return W.reduce((s,q)=>s+(q===p?-1:.45)*(a[5][0]==='^'?lifeLossWorth(q,no[0].a[0]):-eplWorth(q,no[0],it)),0)}const g=(q,L)=>L.reduce((s,e)=>s+eplWorth(q,e,it),0),L=eplFx(a[3]),M=a[2]||'';let s=0;const W0=a[0]==='c'?foes(p).slice(0,1):a[0]==='T'?(f.tf!=null?[G.players[f.tf]]:[lifeAim(p,f,it)].filter(Boolean)):a[0]==='G'?[]:whoP(a[0],p,f,it);for(const q of M.includes('n')?alive().filter(q=>!W0.includes(q)):M.includes('b')?[p,...W0]:W0)if(!a[1]||cond(a[1],q,byId(it?.id),it)){const v=g(q,L);s+=(q===p?1:-.5)*(M.includes('m')?Math.max(0,v):v);if(a[4]?.[0]==='^')s+=.4*g(p,eplFx(a[4].slice(1)));if(a[5]&&a[5][0]!=='^')s+=.5}return s}case'rvh':return .1;case'clr':return Math.min(12,bestColor(p,f,it)[1]);case'pho':case'lok':case'flg':return 0;case'dtd':return .4;case'rgy':return p.gy.filter(i=>fit(i,a[1],p)).length?Math.min(n||1,3)*(a[2]==='h'?1.3:3):0;case'frp':return a[1]==='Y'?-1.5:a[1]==='T'?2.5:.3;case'bec':return becomeWorth(p,f,it);case'bcp':{if((a[4]||'')[0]==='J')return .8;const i=copyAim(p,f,it);return i?Math.min(6,copyGain(p,f,i,it?.id)):-1}case'gyx':return .5;case'pst':case'lsg':case'lse':case'lsx':return whoP(a[0],p,f.a[0]==='T'?{...f,tf:f.tf??lifeAim(p,f,it)?.i}:f,it).reduce((s,q)=>s+lifeWorth(p,f,q,it),0);case'xnm':return .6;
    case'srd':return n*.75;case'pen':{const b=penBest(p,f,it?.id!=null?byId(it.id)||it.self||null:it?.self||null,it);return b?.3*b:0}case'mny':return Math.max(0,mnyBest(p,f,it?.id!=null?byId(it.id)||it.self||null:it?.self||null,it)?.s||0);case'slg':{const F=dynF(a[0],p,it);return p.gy.some(i=>!F||fit(i,F,p))||!searchBarred(p)&&p.lib.some(i=>!F||fit(i,F,p))?3:0}case'mvc':case'rca':case'eck':case'dbp':case'pcs':return counterOpWorth(p,f,it);case'swc':return swapAim(p,f,it).v;case'eqa':return Math.min(4,attachAim(p,f,it).v);case'gcm':return massControlGain(p,f,it);case'own':return all().reduce((s,i)=>s+(i.c!==i.o?val(i)*(i.o===p.i?1:i.c===p.i?-1:0):0),0);case'ply':return 0;
    case'dnt':{if(a[0]!=='T'){const i=a[0]==='S'?byId(it?.id):null;return i?-val(i):0}const L=p.bf.filter(i=>!a[2]||fit(i,a[2],p)).map(val);return L.length?-Math.min(...L):-1}
    case'slf':return all().reduce((s,i)=>s+(card(i).cr&&!has(i,'I')&&pow(i)>=tou(i)-(i.dmg||0)&&(!f.a[0]||fit(i,f.a[0],p))?(i.c===p.i?-1:.8)*val(i):0),0);
    case'gyr':return p.gy.length?1.5:0;case'jf':return .1;case'ttr':return p.ex.some(i=>i.sus>0)||p.bf.some(i=>cnt(i,'time')>0)?1.5:.1;case'sxt':return .3;case'sxh':return 1;
    case'die':return .05;case'rol':return roleScore(p,f,it);case'blt':return whoP(a[1]||'Y',p,f,it).reduce((s,q)=>{const L=q.bf.filter(i=>card(i).cr).map(i=>blightLoss(i,+a[0]||1));return s+(L.length?Math.min(...L)*(q===p?-1:.8):0)},0);case'wyd':return a.slice(1).reduce((s,x)=>s+Math.max(0,fxScore(p,pfx('wy'+sh2(x)),it)),0);case'cdm':{const c=f.tg!=null?byId(f.tg):cdmAim(p,f,it);return c?cdmWorth(p,f,c):-1}
    case'nbk':return G.active===p.i&&!G.nbr?.some(r=>r.s===it?.id)&&G.step!=='postcombatMain'?1.1:.1;case'xpl':return n*(f.a[5]?.includes('f')?2:1.1)*(f.a[2]?1/Math.max(1,n):1)*(f.a[0]==='O'?foes(p).length:1);case'ltk':return /^see/.test(f.a[2]||'see')?.1:.7;case'lt1':return 1.3;case'dsl':return -.4;case'cla':return .3;case'coin':return .05;case'xcn':return Math.max(1,n)*(f.a[3]==='1'?2/Math.max(1,n)+.3:.9);case'xfc':return a[4]==='w'?(a[0]==='Y'?3:-2):a[4]==='p'?1.4:a[0]==='O'?2.5*foes(p).length:3;
    case'apc':{const Q=/^T/.test(a[2])?[boardAim(p,f,it)]:whoP(a[2],p,f,it);return Q.reduce((s,q)=>s+(q?boardWorth(p,f,it,q):0),0)}
    case'nsr':return p.hand.some(h=>fit(h,a[0],p)&&card(h).cmc>lands(p)-2)&&num(a[1],p,it)>0?1.5:0;
    case'xup':return 1;
    case'ckw':return a[2]?2:a[1]==='S'?(G.active===p.i&&!G.cb&&byId(it?.id)&&canAtk(byId(it.id))?1:0):G.active===p.i&&!G.cb&&p.bf.some(canAtk)?1.5:0;
    case'ueq':return -1;
    // another combat after this main phase only helps creatures that already attacked and are untapped with it
    case'xcm':return a[0]!=='-'?2:G.active===p.i&&G.step==='postcombatMain'?p.bf.filter(i=>i.tap&&i.atk===G.turns).reduce((n,i)=>n+Math.max(0,pow(i)),0)*.7:-6;
    case'spa':return it.entryCopy?.p===p.i?p.bf.filter(i=>card(i).cr&&i.id!==it.id).length*.9:0; // its own ability helps, one of an opponent mostly harms
    case'K':{if(/^[Ee]$/.test(f.a[6]||'')){const b=blinkTarget(p,f,it);return b?Math.max(0,b.s):0}const t=bestTarget(p,f,it);if(t)return t.s>=2.2?t.s*.9:0;return f.a[0].includes('f')?1:0}
    case'tpo':if(f.a[1]==='Y')return 0;return alive().filter(q=>q.i!==p.i).reduce((a,q)=>a+q.bf.filter(i=>card(i).cr&&!i.tap).length,0)*.6-(f.a[1]==='A'?p.bf.filter(i=>card(i).cr&&!i.tap).length*.6:0); // tap the opponents' creatures
    case'W':{const d=wipeDelta(p,f,it);if(f.a[1]==='#1'){const e=p.bf.filter(i=>card(i).cr&&matches(i,f.a[0])).reduce((a,i)=>a+rageBonus(p,i,1),0);if(d+e>1.5)return d+e}return d>7?d:-6}
    case'pds':{const y=pdZ(p);return y&&y.p!==p.i&&card(y.c).fx.some(f=>f.tr==='S'&&f.a.some(a=>(''+a)[0]==='#'))?4:0}case'ltp':return 3;case'hnd':case'gdc':case'dhd':case'vil':return handWorth(f,p);case'tcp':return f.a[0][0]==='T'?Math.max(0,...foes(p).concat(p).map(q=>copiesWorth(p,f,it,[q]))):copiesWorth(p,f,it);case'xtk':return f.a[2]==='s'?-2:-1;case'kro':return kroWorth(p,f);case'kpo':return keepWorth(p);case'tff':return foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr).length*2.5;case'cmh':return 1;case'fch':return 3;case'mxb':return 0;case'nbn':return 1.5;case'rdo':return(num(f.a[0],p,it)||2)*.6;case'xsj':return .8;case'rbi':return returnedWorth(p,f,it);case'rch':return chosenWorth(p,f,it||{});case'xgc':return .8;case'xhd':return .3;case'xr':case'xcs':case'xpu':case'xcp':return linkedWorth(p,f,it);case'zfk':return 1;case'kin':return 1.2;case'rop':return .1;case'ctm':return 0;case'lpw':return .6;case'dntog':return p.bf.some(i=>fl(i,'swi').length)?1:.1;case'bra':return 3;case'crf':return 2.4;case'hfr':return 3.2;case'stn':return .9;case'fcx':return 3;case'pbi':return 2;case'ncp':return 0;case'rfc':case'mc':return 0;case'brd':return 3.4;case'im':return n*1.1;case'pk':return f.a[3]==='bf'?3:1.5;case'dg':return f.a[2]==='bf'||f.a[2]==='cast'?3:1.3*numAI(f.a[1]||'1',p,it);case'fg':{const L=pool(f,p,it||{});return L.length?Math.max(0,...L.map(i=>castWorth(p,i,f.a[3]||'')))*.8:0}case'gcp':return pool(f,p,it||{}).length?1.5:0;case'gcs':return p.gy.filter(i=>!f.a[0]||fit(i,f.a[0],p)).length?1.5:0;case'fc':return 3;case'cfr':case'cgc':case'fcp':case'ccy':case'cph':case'rpl':case'rbs':case'plx':case'hcf':case'nst':case'xut':case'voi':case'hw':return freeWorth(p,f,it);case'xdt':return .1;case'cpy':return .5;case'cn':return .9*n;case'kb':{const m=Math.max(0,...foes(p).map(q=>q.bf.filter(i=>matches(i,f.a[0])).length))-p.bf.filter(i=>matches(i,f.a[0])).length;return m>2?m*2:-3}case'kp':return 8;case'tx':return .8;case'dly':return f.a[1]==='pct'?-1.2:.7*fxScore0(p,{tr:'S',op:f.a[1],a:f.a.slice(2)},it);case'ech':return 1.5*fxScore0(p,{tr:'S',op:f.a[0],a:f.a.slice(1)},it);case'apl':{const L=aimSeats(p,f,it),F=aplSum(f);return F?.7*L.reduce((s,q)=>s+q.bf.filter(i=>fit(i,F,q)).length,0):L.reduce((s,q)=>s+Math.max(0,fxScore0(p,aplOne(f,q),it)),0)}case'mco':{const b=mcoBest(p,f);return b?Math.max(-1,...p.bf.filter(i=>i!==b&&fit(i,f.a[1]||'Creature',p)).map(i=>val(b)-val(i)-1)):-1}case'mayd':return Math.max(0,fxScore0(p,{tr:'S',op:f.a[0],a:f.a.slice(1)},it));case'lw':return 2;case'vd':return 1.5;case'ini':return 3;case'mbk':{const me=byId(it?.id);return me&&foes(p).some(q=>q.bf.some(i=>card(i).cr&&!i.tap&&pow(me)>=tou(i)))?.8:-1}case'nbs':return foes(p).some(q=>q.bf.some(i=>card(i).cr&&!i.tap))?.6:-1;case'mbt':return .2;case'bpt':{if(f.a[2]==='T')return 1;if(/^A[AO]$/.test(f.a[2])){const P=+f.a[0],L=(f.a[2]==='AO'?foes(p).flatMap(q=>q.bf):all()).filter(i=>card(i).cr&&(!f.a[3]||fit(i,f.a[3],p)));if(!G.cb)return 0;return L.reduce((s,i)=>s+(P-pow(i))*(i.c===p.i?.6:-.6),0)}const me=byId(it?.id);return me&&powR(me)<+f.a[0]&&G.cb?1:-.5}case'utl':return Math.min(n||1,p.bf.filter(i=>card(i).land&&i.tap).length)*.8;case'nby':return f.a[4]==='n'?1.5:G.cb&&G.cb.p!==p.i&&G.cb.atks.some(a=>a.def===p.i)?1.5:-1;case'tlb':return /^(?:dS|exS)/.test(f.tr)?1:-.5;case'sux':return -1;case'eoc':return -1;case'wt':{const L=f.a[0]==='p'?p.bf:foes(p).flatMap(q=>q.bf),b=L.filter(i=>matches(i,f.a[4]||'c')&&(!f.a[5]||fit(i,f.a[5],p))&&(f.a[0]!=='f'||!i.tap)&&(i.c===p.i||!has(i,'X'))).sort((x,y)=>val(y)-val(x))[0];return b?(f.a[0]==='s'?val(b)*1.2:f.a[0]==='f'?val(b)*.6:1):0}case'nbA':return G.active===p.i&&!G.cb&&p.bf.some(i=>card(i).cr&&!i.sick&&!i.tap)?2:-1;case'wgm':return 99;case'lgm':return -99;case'xse':return -.5;case'lac':return 1;case'nac':{const i=byId(it?.id);return i?-.3*Math.max(0,pow(i)):0}case'nrt':return foes(p).some(q=>q.bf.some(i=>i.rg))?.8:-1;case'dss':{const i=byId(it?.id);return i?(i.c===p.i?-1:1)*val(i):0}case'skt':return whoP(f.a[0]||'Y',p,f,it).reduce((s,q)=>s+(q===p?-7:5),0);case'lab':{if(f.a[0]==='A')return .3;const i=byId(f.a[0]==='S'?it?.id:f.tg??it?.subj?.id);return i&&i.c===p.i?-.3:.3}case'lkw':if(f.a[1])return .3;return foes(p).some(q=>q.bf.some(i=>card(i).cr&&[...f.a[0]].some(k=>has(i,k))))?1:-1;case'fu':{const me=byId(it?.id);return me?.vr==='fd'?Math.max(.5,val({...me,vr:null})-val(me)):0}case'ox':return numAI(f.a[2],p,it)*.7;case'fof':return 4;case'kd':return 3.5;case'shc':case'rg':return .3;case'gd':return f.a[0]==='O'?2.5:1.2;case'cbt':return orderValue(p,f,it);case'oac':return f.a[1]==='o'?G.active===p.i&&!G.cb&&p.bf.some(canAtk)?2:.1:1.2;case'vtp':{const L=foes(p).flatMap(q=>q.bf).filter(i=>fit(i,a[1]||'nonLand',p));return L.length?Math.max(...L.map(val))*(a[0]==='x'?.8:.3):0}case'vt':{const sc=F=>F.reduce((s,g)=>s+fxScore0(p,g,it),0),A=sc(voteFx(f.a[3])),B=sc(voteFx(f.a[4]));return f.a[0]==='d'?(A+B)*alive().length/2:Math.min(A,B)*.6+Math.max(A,B)*.4}case'fz':return 1;case'obs':return 3;case'tsh':return 3;case'xi':return .5;case'ben':return 5;case'sa':return-1;case'dm':return 1;case'cs':return spellCopyWorth(p,f,it);case'spc':return spreadWorth(p,f,it);case'rse':{const s=eventSpell(it);return s?(s.p===p.i?-.5:1)*imp(s):0}case'cln':return 2;case'ncO':return G.active===p.i?1.5:.3;case'cfd':return 0;case'tho':return num('vU',p,it)>=p.lib.length?50:-2;case'pvn':if(f.a[7]||f.a[1]==='0')return replacingWorth(p,f,it);return G.cb||p.life<10?.8:.1;case'rdt':case'sdm':case'ndr':case'tdt':return replacingWorth(p,f,it);case'pva':return G.cb?1.2:.1;case'rva':return .1;case'ru':{const w=f.a[0]||'Y',b=/^[by]/.test(f.a[3]||''),k=f.a[2]?num(f.a[2],p,it)??1:1,own=w==='Y'||w==='Z'&&byId(f.tg??-1)?.c===p.i;if(f.a[3]?.[0]==='y')return 3.5*k;return own?(b?3.5:f.a[3]==='g'?.3:1.3)*k:b?-2.5*k:f.a[3]==='g'?.9*k:-1.3*k}case'psh':{if(/Z/.test(f.a[0]+f.a[1])||f.tr==='N')return .1;if(!G.cb&&!G.stack.length)return -1;const s=it?.id!=null&&(byId(it.id)||it),W=x=>shieldGain(p,{...shieldOf(p,f,s,cxo(it),x),...(f.a[3]>0?{n:+f.a[3]}:{})});return Math.max(-1,...(f.a[1]?.[0]==='?'?damageSources(p,f.a[1].slice(1)).slice(0,30).map(W):[W(null)]))-.5}case'npv':return .05;case'bre':return !it?.k?0:f.a[0]==='0'?Math.max(1,val(it)*.8):f.a[0]==='h'?Math.max(1.4,val(it)*.6):0;case'ss':return -val(it?.id!=null&&byId(it.id)||{k:'Forest',id:-1,o:0,c:0})*.6;case'pr':return 1;case'ep':return 1.4;case'D':return f.a[1]==='T'?n*.8:n*1.4;case'h':{const best=Math.max(0,...p.gy.filter(i=>fit(i,f.a[1],p)).map(i=>val(i)));return p.gy.some(i=>fit(i,f.a[1],p))?Math.min(3,Math.max(1.8,best*.5)):0}case'v':case'w':return .5*n;case'm':return G.mon===p.i?0:3;case't':return .6;case'tpx':{const me=byId(it?.id),i=me&&byId(me.at);return!i||i.tap?0:i.c===p.i?-.6:.6}case'e':return f.a[0]==='1'?f.tgs?.8*f.tgs.length:f.tg===-1?-1:.8:-3;case'i':return 1.5;case'b':{const d=+f.a[1];if(d<0&&(!f.a[3]||f.a[3]==='I')){const i=byId(it?.id);if(!i||tou(i)+d<=0)return -3}if(!f.a[2]&&(+f.a[0]||0)<=0&&d<=0&&((+f.a[0]||0)<0||d<0))return -1;return .5}case'p':return f.a[2]==='A'&&!+f.a[0]&&!+f.a[1]?-1:.3;case'nec':return p.life>22&&p.hand.length<5?4:0;case'zg':return 0;case'pl':return p.hand.some(h=>card(h).land)?2.5:0;case'tf':return 3;case'qc':return 1;case'px':return 4;case'n':return .5;case'at':return 0;case'F':{const m=f.a[0]==='S'?it?.id!=null&&byId(it.id):p.bf.filter(i=>card(i).cr).sort((x,y)=>pow(y)-pow(x))[0];const P=m?pow(m):it?.self?+card(it.self).p||0:0;const b=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&tou(i)<=P);return b.length?Math.max(...b.map(val))*.8:0}case'dc':return numAI(f.a[0],p,it)*.9;case'du':return 4;case'et2':return 5;case'cp':{if(/^(J|Jx|Z|V|E)$/.test(f.a[0]))return 3;if(f.a[0]==='F')return all().filter(i=>fit(i,f.a[1],p)).reduce((s,i)=>s+val(i),0)-1;const L=(f.a[0]==='A'?all():p.bf).filter(i=>fit(i,f.a[1],p)&&!card(i).land);return f.a[0]==='S'?3:L.length?Math.max(...L.map(val))*(f.a[2]?.7:1)+1:0}case'ut':return .7;case'pa':{const L=p.hand.filter(h=>fit(h,f.a[1],p)&&card(h).perm);return L.length?Math.max(...L.map(val))*.9:0}case'cw':return 0;case'et':return -1;case'sv':return 3;case'dt':return (G.dt||[]).length>1?3:-2;case'R':return(f.a[1]==='b'?3:1.8)+(G.round<6?3:0);
    case'bcr':{const good=(f.a[5]||'').includes('p'),v=+f.a[1].split('/')[0]||2;if(f.a[0][0]==='S'){const i=byId(it?.id);return !i?0:card(i).cr?good?growWorth(f,i):0:good?v*1.2:/[bstce]/.test(f.a[5]||'')?.8:.3}return f.a[0][0]==='T'?becomeAim(p,f,it||{})?good?v*1.1:v*.4:0:f.a[0]==='A'?G.active===p.i&&!G.cb?1.5:.1:good?v:.3}
    case'uct':return .3;case'hxc':return G.stack.some(s=>s.p!==p.i)?1.5:.1;case'xlb':return whoP(a[0],p,f,it).includes(p)?-30:20;case'hlb':return 0;case'rgn':return -.8;case'nmc':return 0;case'xnn':return .7;case'sch':return f.a[0][0]==='T'&&f.tf==null?Math.max(0,...alive().map(q=>searchWorth(p,f,it,q))):searchWorth(p,f,it,f.a[0][0]==='T'?G.players[f.tf]:null);case'dnn':return .5;case'nrv':return a[0]==='M'?0:a[0]==='T'?.6:.3;case'tnn':return 1.5;case'tnv':return .4;case'cns':return -9; // a computer player doesn't gamble its library
    case'emb':if(f.a[2])return f.a[2][1]?1.6:2.4;return f.a[1]==='O'?10:14; // stays for the rest of the game
    case'O':return f.a[2]==='C'||f.a[2]==='E'?0:n*(TOK[+f.a[1]].cr?((f.a[4]==='size'?num(f.a[5],p,it):+TOK[+f.a[1]].p)||1)*.9+.3:.8);
    case'L':if(perPlayer(a[0]))return whoP(a[1],p,f,it).reduce((s,q)=>{const k=num(a[0],q,it)||0;return s+(q===p?-(k>=p.life?30:k*.6):k*.5+(q.life<=k?20:0))},0);if(a[1]==='S'&&byId(it?.id)?.c===p.i)return n>=p.life-3?-30:-.35*n;return f.a[1]==='Y'?-.2:n*.5+(foes(p).some(q=>q.life<=n)?20:0);case'H':return f.a[2]==='O'?-n*.1:f.a[0]==='a'?.5:n*.2;case'nes':{const back={b:3,B:3.5,h:1.5}[f.a[1]];if(f.a[0]==='J'&&back)return back;if(f.a[0]==='S'){const me=byId(it?.id);return f.a[1]==='h'?-1:me?-.8*val(me):0}return f.a[1]==='h'?-.8:back||-2.5}case'atl':return f.a[0]==='S'?hostGain(p,it):.3;
    case'E':return f.a[2]==='X'||f.a[2]==='P'?2:foes(p).some(q=>q.bf.some(i=>card(i).cr&&(!f.a[3]||fit(i,f.a[3],q))))?2.6:0;case'Q':return f.a[2]==='g'?.3:f.a[1]==='Y'&&f.a[2]==='x'?-1:1.5;
    case'U':if(searchBarred(p)||searchRules(p,['sag']).length)return 0;return f.a[0]==='t'?2.2:3.4;case'J':{if(f.a[3]==='=')return 0;const g=reanT(p,{...f,a:[f.a[0],f.a[1],dynF(f.a[2],p,it||{})]},null,it);return g?val(g)*1.1:-3}
    case'S':{const t=bestTarget(p,{a:[f.a[0],'x']});return t?t.s*(f.a[1]==='u'?.4:1.5):0}
    case'G':{if(f.a[0]==='1'){const L=gyAim(p,f,it);return L.length?.2+.1*L.length:/^u|^[^=]/.test(f.a[3]||'')?0:-3}const g=Math.max(0,...foes(p).map(q=>q.gy.filter(i=>card(i).cr).length));return g>3?g*.6:.2}
    case'B':return p.bf.filter(i=>card(i).cr&&!i.sick).length*numAI(f.a[0],p,it)*.5;
    case'clv':return p.bf.filter(i=>card(i).loy!=null&&i.lu===G.turns).length*2;case'adn':return 6;case'tpk':return 2.5;case'imp':return 1;
    case'X':{const g=q=>gv(q)-q.bf.filter(i=>card(i).cr).reduce((a,i)=>a+val(i),0);const d=g(p)-Math.max(0,...foes(p).map(g));return d>5?d:-6}case'P':case'ct':case'dbc':{const w=ctWho(f),L=w==='A'?p.bf.filter(i=>card(i).cr).length:1,k=f.op==='ct'?1:f.op==='dbc'?3:Math.abs(n);return w==='T'&&f.op!=='ct'&&!ctAim(p,f,it).length?-1:k*.75*Math.min(8,L)}case'mnf':return n*2;case'mnd':return 2.4*(a[1]?Math.max(1,num(a[1],p,it)||0):1);
    case'fdc':return n;
    case'mnl':return 2.2*(num(a[1],p,it)||1);
    case'fdp':return a[0]==='H'?1.5:a[0]==='M'?2:a[0][0]==='l'?2*(+a[0].slice(1)||1):(a[1]||'').includes('o')&&it?.subj?.c!==p.i&&it?.subj?.c!=null?-1:1.5;
    case'pil':if(a[0]==='T'){const q=f.tf!=null?G.players[f.tf]:null;return q?q.gy.filter(i=>card(i).cr).length*2+(q===p?0:.5):-1}
      if(a[0]==='c')return f.tg==null||f.tg<0?-1:4-.3*val(byId(f.tg)||{});
      return a[0]==='D'?p.bf.some(i=>!i.vr&&morphOf(card(i))?.a[1]==='d'&&fl(i,'tu').length)?.8:0:1.5;
    case'tdn':if(a[0]==='S'){const me=byId(it?.id);return me?downWorth(p,me,a[2]):-1}
      if(a[0]==='O')return all().filter(i=>i.id!==it?.id&&!isTok(i)&&fit(i,a[1]||'Creature',p)).reduce((s,i)=>s+downWorth(p,i,a[2]),0);
      return(f.tgs||[f.tg]).reduce((s,x)=>s+(byId(x)?downWorth(p,byId(x),a[2]):0),0)||-1;
    case'tup':{const i=a[0]==='T'?byId(f.tg):a[0]==='N'?null:p.bf.filter(x=>canTurnUp(x)&&(!a[1]||fit(x,a[1],p))).sort((x,y)=>upGain(y)-upGain(x))[0];return i?canTurnUp(i)?upGain(i)*(i.c===p.i?1:-1)-(a[2]==='s'?2:0):-1:a[0]==='N'?1:-1}
    case'lkd':return -.5;case'skn':return 3*whoP(a[0],p,f,it).reduce((s,q)=>s+(q===p?-1:1),0);case'nab':return 1;case'C':{const s=it?.ctr!=null?G.stack.find(s=>s.id===it.ctr):counterPool(p,f,it?.id)[0];return !s?0:s.p===p.i?-1:Math.min(8,s.trig?abilityWorth(s):imp(s))}case'cts':case'nax':return .5;case'inc':return a[1]&&a[1]!=='Y'?-.5*n-.5:n*.8+.4;case'itr':return Math.max(-1,...p.bf.filter(isIncubator).map(i=>(i.p1||0)*(a[0]==='S'&&i.id!==it?.id?0:1)));case'ecr':return foes(p).length*3;case'sbp':return 1.5;case'scr':return rackJunk(p).length*.9;case'syl':return 2.5;case'cci':{const L=imprinted({id:it?.id,objectId:byId(it?.id)?.objectId});return L.length?Math.max(-1,...L.map(i=>copyWorth(p,i))):0}case'cab':{const w=L=>L.reduce((s,g)=>s+fxScore(p,g,it.act?.it||{}),0);return a[0]==='T'?Math.max(-1,...abilitiesOf(p,a[1],it?.id).map(s=>w(s.fx||[])))*(a[2]?n:1):it.act?w(it.act.fs):0}case'tup':return a[0]==='N'?2:Math.max(-1,...p.bf.filter(i=>canTurnUp(i)&&(!a[1]||fit(i,a[1],p))&&(a[2]!=='c'||dbk(i.k0||i.k).cr)).map(i=>val({...i,vr:null})-val(i)));case'bol':case'adp':case'mons':return n*.75;case'spm':return n*(f.a[0]==='poison'?1.2:.4);case'sdl':return.2;case'brw':return 3;case'nop':return a[0]==='k'?(p.bf.some(s=>fl(s,'evd').length||fl(s,'frg').length)?3:-1):a[0]==='n'?2:6;case'xp':return n*1.1;case'kpa':return wipeDelta(p,{a:['caep','q','A','']},it)>4?5:-5;case'kln':return 2;case'dpw':return 1.5;case'emb':return 6;case'rng':return 1.2;case'wmf':return p.hand.length<3?3:-1;case'rsk':return 3;case'cgh':return 3.5;case'dar':return 2;case'xtf':return 2;case'ulk':return 2.2;case'win':return 50;case'htk':return 5;case'thl':return 2;case'xgy':case'grp':return 1.5;case'swp':return a0swp(p,f);case'bku':return 1.5+(+f.a[0]||1);case'grf':return .5;case'fba':return Math.min(6,p.gy.filter(i=>fit(i,f.a[0],p)&&!card(i).land).length*1.5);case'zar':return 4;case'anv':case'ana':return .3;case'mwc':return 0;case'lgi':return-5;case'jc1':return 1.5;case'j8':return 8;case'gxt':return .8;case'par':return 2;case'enc':return 4;case'cbn':return hasCmd(p)?-1:.2;case'mbs':return 2;case'fcl':return 1;case'ez':return 0;case'ren':return n*.75;case'van':return 0;case'rmc':return-.2;case'Z':return 9;case'N':return 2;default:return 0;
  }
}
// whose graveyards J looks at: Y yours, A any, O an opponent's
const reanZone=(p,w,it)=>w==='F'?G.players[it?.def??-1]?.gy||[]:w==='A'?G.players.flatMap(q=>q.gy):w==='O'?foes(p).flatMap(q=>q.gy):p.gy;
const reanT=(p,f,ok,it)=>{const z=reanZone(p,f.a[1],it);return z.filter(i=>(!ok||ok(i))&&(f.a[2]?fit(i,f.a[2],p)&&card(i).perm:card(i).cr)).sort((a,b)=>val(b)-val(a))[0]};
function imp(it){ // how important is a spell on the stack?
  const p=G.players[it.p],c=card(it.c);let s=c.cmc*.75+(it.c.cmd?1.5:0);
  if(c.cr)s+=Math.max(0,(+c.p||c.cmc)-3)*.4;
  for(const f of c.fx){if(f.m)continue;if(f.op==='W'||f.op==='X')s+=3.5;else if('JUSZ'.includes(f.op))s+=2;else if(f.op==='K'||f.op==='D')s+=.8;else if(f.op==='L'&&f.a[1]!=='Y')s+=numAI(f.a[0],p,it)*.35;else if(f.op==='N'||f.op==='B')s+=1}
  return s;
}
// ckw: the keyword a computer player takes, as a place in the list. One that the creatures don't have yet and that helps now:
// evasion and damage while it attacks, protection otherwise.
function keywordChoice(p,L,keys){
  const attack=G.active===p.i&&['upkeep','draw','precombatMain','beginCombat'].includes(G.step),i=L[0],big=pow(i)>=3;
  const W=attack?{2:9,F:7,I:5,M:4,L:big?6:3,T:big?5:2,H:i.sick?8:0,D:3,X:2,1:3,V:2,'+':3,5:6}:{I:9,X:8,'+':6,F:6,L:5,2:5,D:4,V:4,M:3,1:3,T:3,H:0,R:2};
  const worth=k=>k!=='+'&&L.every(x=>has(x,k))?-1:W[k]??1;
  return keys.reduce((b,k,n)=>worth(k)>worth(keys[b])?n:b,0);
}
// what further types with a base size and keywords (tTYPES/COLORS/P/Q/KEYWORDS) are worth to a computer player
function moreGain(i,spec){
  const [,,P='',,kw='']=spec.split('/'),c=card(i);
  return .05+(P==='mv'?c.cr?0:c.cmc*.7:/^\d/.test(P)?Math.max(0,+P-(c.cr?pow(i):0))*.5:0)+kw.length*.5;
}
