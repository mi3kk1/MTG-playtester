const BLT=/^(Plains|Island|Swamp|Mountain|Forest)$/;
// Land type additions start in layer 4, before ability removal in layer 6.
// A type setter invalidates a grant on the land itself (dependency).
// Independent grants on other permanents instead compare timestamps.
function landGrants(seat){
  const normal=[],afterMoon=[],moon=G.layers?.moon;
  for(const s of all()){
    const c=card0(s);
    if(moon!=null&&c.land&&!/\bBasic\b/.test(c.t))continue;
    for(const f of c.fx)if(f.tr==='N'&&f.op==='l'&&(f.a[1]==='A'||s.c===seat)){
      normal.push(f.a[0]);
      if(moon!=null&&(s.layerStamp||0)>=moon)afterMoon.push(f.a[0]);
    }
  }
  return c=>moon!=null&&!/\bBasic\b/.test(c.t)?afterMoon:normal;
}
const landT=i=>{
  const r=landGrants(i.c)(card(i));
  for(const s of atts(i))for(const f of card(s).fx)if(f.op==='isw')r.push(wordGroups[1]['WUBRG'.indexOf(f.a[0]||'B')]);
  return r;
};
const hatT=(c,t,i,p)=>isT(c,t)||!!G?.oft&&offType(c,t,i,p)||!!i&&c.land&&BLT.test(t)&&i.id!=null&&byId(i.id)===i&&landT(i).includes(t);
const sharesType=(c,L)=>{const T=ctyp(c);return T.length>0&&L.some(x=>{const U=ctyp(card(x));return U.length>0&&(T.includes('*')||U.includes('*')||U.some(t=>T.includes(t)))})};
const costHit=(c,flt,p,i,partial)=>!flt||flt.split('/').some(a=>!a||a.split('.').every(m=>{
  if(m.startsWith('nm_'))return c.n===decodeURIComponent(m.slice(3)); // a card named …
  if(m.startsWith('tys_'))return m.slice(4).split('_').some(t=>t&&hatT(c,t,i,p)); // one of these types
  if(m.startsWith('cls_'))return [...c.col||''].some(k=>m.slice(4).includes(k)); // one of these colours
  if(m==='gynm')return !!p&&p.gy.some(x=>x.id!==i?.id&&card(x).n===c.n); // named like a card in your graveyard
  if(m.startsWith('nms_'))return m.slice(4).split('_').includes(encodeURIComponent(c.n).replaceAll('.','%2E')); // one of these names
  if(m==='newType')return c.land&&!!p&&!p.bf.some(x=>card(x).land&&['Plains','Island','Swamp','Mountain','Forest','Desert','Gate','Cave','Town','Lair','Locus','Mine','Power-Plant','Tower','Urza’s','Sphere','Planet'].some(t=>hatT(c,t,i,p)&&hatT(card(x),t,x,p))); // shares no land type with a land you control
  if(m==='basicType')return c.land&&['Plains','Island','Swamp','Mountain','Forest'].some(t=>hatT(c,t,i,p));
  if(m==='vanilla')return c.cr&&!c.fx.length&&!c.kw&&!c.un;
  if(m==='flsh')return (c.kw||'').includes('f');
  if(/^gyk[a-zA-Z]+$/.test(m))return c.fx.some(f=>f.op==='f'&&f.tr==='N'&&f.a[0]===m.slice(3)||f.tr===m.slice(3)); // it has this graveyard keyword
  if(m.startsWith('nnm_'))return c.n!==decodeURIComponent(m.slice(4));
  if(m.startsWith('name:'))return encodeURIComponent(c.n).replaceAll('.','%2E')===m.slice(5);
  if(m==='atkopp'){const a=i&&p&&G.cb?.atks.find(x=>x.id===i.id);return !!a&&a.def!==p.i&&a.pw==null} // attacking one of your opponents
  if(/^if[A-Z]/.test(m))return !p?.ai||costHit(c,m.slice(2),p,i); // "counter target spell if it's blue": any target is legal for a person, the effect checks it (request 230)
  if(m==='odd'||m==='even')return !!(c.cmc%2)===(m==='odd'); // its mana value (on the stack with X: cmc of the card)
  if(m==='ntg')return true; // "another target": what the earlier targets rule out is checked where targets are chosen (notAimed, aim0)
  if(/^blk(?:Me|By)\d+$/.test(m)){const id=m.slice(5),B=G.cb?.bl||{};return !!i&&(m[3]==='M'?(B[id]||[]).includes(i.id):(B[i.id]||[]).includes(+id))} // blkMe: blocking this creature, blkBy: blocked by it
  if(/^n?is_/.test(m))return !!i&&m.slice(m.indexOf('_')+1).split('_').includes(''+(i.x0??i.id))===(m[0]==='i'); // one of these objects (wayFilter)
  if(m==='goaded')return !!i&&i.id!=null&&goaders(i).length>0;
  if(m==='gyex')return !!i&&i.id!=null&&['gy','ex'].includes(where(i.id)?.z); // a spell cast from a graveyard or from exile
  if(m==='casc')return c.fx.some(f=>f.tr==='cs'&&f.op==='dc'); // it has cascade
  if(m==='nhand')return !!i&&i.id!=null&&where(i.id)?.z!=='hand'; // a spell cast from anywhere other than the hand
  if(m==='fromGY'||m==='fromEX')return !!i&&i.id!=null&&where(i.id)?.z===(m==='fromGY'?'gy':'ex'); // a spell cast from there
  // mana for turning a permanent face up (turnsMorph: for a morph cost or the mana cost of a manifested card), for unlocking a door
  if(m==='turnsUp')return !!i?.fu;if(m==='turnsMorph')return i?.fu===1;if(m==='unlocks')return !!i?.ulk;
  if(m==='faceUp')return !i||i.vr!=='fd';
  if(m==='tuT')return i?.tuT!=null&&i.tuT===G.turns; // it was turned face up this turn
  if(m==='hasMorph')return !!i&&i.vr!=='fd'&&/^m?$/.test(morphOf(c)?.a[1]??'-');
  if(m==='faceDown')return c===FDSPELL||!!i&&i.vr==='fd'; // a spell cast face down
  if(m==='tough')return c.cr&&(i&&G&&byId(i.id)===i?tou(i)>pow(i):(+c.q||0)>(+c.p||0)); // toughness greater than power
  if(/^col\d$/.test(m))return (c.col||'').length===+m[3]; // exactly N colours
  if(m==='xcost')return !!c.c?.x; // {X} in its mana cost
  if(m==='notHand')return !!i&&!(i.wasCast&&i.cff==='hand'); // it wasn't cast from the hand
  if(m==='castOut')return !!i&&!!i.wasCast&&i.cff!=='hand'; // it was cast from anywhere other than the hand
  if(m==='fromGr')return !!i&&(i.ff==='gy'||i.cff==='gy'); // it entered or was cast from a graveyard
  if(m==='fromMyGr')return !!i&&(i.ff==='gy'||i.cff==='gy')&&i.o===p?.i;
  if(m==='natkd')return !!i&&i.atk!==G.turns; // it didn't attack this turn
  if(m==='nfresh')return !!i&&i.ent!==G.turns;
  if(m==='dcy'||m==='ndcy')return (!!c.fx?.some(f=>f.tr==='k'&&f.op==='eoc')&&(c.kw||'').includes('j'))===(m==='dcy'); // it has (doesn't have) decayed
  if(m==='gyBf')return i?.gz==='bf'+G.turns; // put into the graveyard from the battlefield this turn
  if(m==='shy')return !!p&&sharesType(c,p.bf.filter(x=>card(x).cr)); // shares a creature type with a creature you control
  if(m==='gyLib')return i?.gz==='lib'+G.turns; // put into the graveyard from the library this turn
  if(m==='gyNbf'){const g=/^([a-z]+)(\d+)$/.exec(i?.gz||'');return !!g&&+g[2]===G.turns&&g[1]!=='bf'} // from anywhere but the battlefield
  if(m==='gyTurn'){const g=/^([a-z]+)(\d+)$/.exec(i?.gz||'');return !!g&&+g[2]===G.turns} // put into the graveyard this turn
  if(m==='noctr')return !i||!allC(i); // no counters
  if(m==='nop1c')return !(i?.p1>0);
  if(m==='cyc')return c.fx.some(f=>f.tr[0]==='y'&&f.op!=='sus'&&f.op!=='fts'); // it has a cycling ability
  if(m==='nosame'||m==='nosameT')return !!p&&!p.bf.some(x=>x.id!==i?.id&&(m==='nosame'||isTok(x))&&card(x).n===c.n); // you control no other permanent (no token) with its name
  if(m==='own')return !!i&&!!p&&i.o===p.i; // a permanent you own
  if(m==='fresh')return !!i&&i.ent===G.turns; // it entered this turn
  if(m==='enchanted'||m==='unenchanted')return (!!i&&atts(i).some(x=>card(x).aura))===(m==='enchanted');
  if(m==='myAura')return !!i&&!!p&&atts(i).some(x=>card(x).aura&&x.c===p.i); // enchanted by an Aura you control
  if(m==='non@')return !(p&&hatT(c,p.typ,i,p)); // not of the chosen type
  if(m==='atkme'||m==='atkmine')return attacksPlayer(i,p,m==='atkmine'); // attacking you (atkmine: or a planeswalker you control)
  if(m==='@')return !!p&&hatT(c,p.typ,i,p);if(m==='token')return!!i&&isTok(i);if(m==='fly'||m==='nofly')return(i&&G?has(i,'F',partial):c.kw.includes('F'))===(m==='fly');if(m==='nontoken')return!i||!isTok(i);
  if(m==='equipped')return !!i&&atts(i).some(x=>card(x).t.includes('Equipment'));if(m==='cmdr'||m==='noncmdr')return !!i?.cmd===(m==='cmdr');if(m.startsWith('xct_'))return i?.xct===m.slice(4);if(/^ctl\d/.test(m))return !!i&&i.c===+m.slice(3);if(/^hitBy\d/.test(m))return !!i&&wasHitBy(+m.slice(5),i.c);if(m==='cmdType')return !!p&&sharesType(c,commandersOf(p));
  if(m==='perm')return c.perm;if(m==='Kicked')return!!i?.kkd;if(m==='Unpaid')return!!i?.npd;if(m==='hasKick')return !!kickOf(c)&&isKicked(c);if(m==='manab')return !!c.mana;if(m==='hist')return/Artifact|Legendary|Saga/.test(c.t);if(m==='mono')return(c.col||'').length===1;if(m==='multi')return(c.col||'').length>1;if(m==='onc'){const h=i?.at!=null&&byId(i.at);return!!h&&card(h).cr}if(/^no\d/.test(m))return i?.id!==+m.slice(2);if(/^pl\d/.test(m))return c.cr&&(i?pow(i):+c.p||0)<+m.slice(2);if(m==='atkr')return!!i?.wa||!!G.cb?.atks.some(a=>a.id===i?.id);if(m==='ubk'||m==='bkd'){const a=G.cb?.atks.find(a=>a.id===i?.id);return!!a&&G.step!=='declareAttackers'&&isBlocked(G.cb,a)===(m==='bkd')}if(m==='blkr')return!!i?.wb||!!G.cb&&(Object.values(G.cb.bl).some(b=>b.includes(i?.id)));if(m==='tox')return i&&G?toxic(i)>0:c.fx.some(f=>f.op==='tox');if(m==='p1c')return i?.p1>0;if(m==='m1c')return i?.p1<0;if(m==='ctr')return!!i&&allC(i)>0;if(m==='mod')return!!i&&modif(i);if(m==='pgb')return!!i&&c.cr&&pow(i)>(i.bp??star(c.p,i));if(m==='dtt')return!!i&&(G.dt||[]).includes(i.id);if(m.startsWith('nocn:'))return!cnt(i,m.slice(5));if(m.startsWith('cn:')||m.startsWith('cn_'))return cnt(i,m.slice(3))>0;if(m==='even')return c.cmc%2===0;if(m==='atkd')return!!i&&i.atk===G.turns;if(m==='dmgd')return!!i&&(i.dmg>0||i.dmt===G.turns);if(m==='hme')return!!i&&i.hy===(p?.i??0)+'-'+G.turns;if(m==='dfd')return i&&G?has(i,'d',partial):c.kw.includes('d');if(m==='nown')return!!i&&i.o!==(p?.i??i.c);if(m==='pir3'){const d=i&&G.players[i.c]?.pdn;return d?.t===G.turns&&d.L.length>=3}if(m==='chc')return!!p&&c.col.includes(p.mcol);if(m==='maxs')return!!i&&G.players[i.c].spd>=4;if(m==='opp')return!!i&&!!p&&i.c!==p.i;if(m==='mine')return!!i&&!!p&&i.c===p.i;if(m.startsWith('obj:'))return !!i&&i.id+'-'+(i.objectId??0)===m.slice(4);if(m.startsWith('id:'))return i?.id===+m.slice(3);if(m==='nocmd')return !i?.cmd;if(m==='cmd')return !!i?.cmd;if(m==='tapped')return !!i?.tap;if(m==='untapped')return !!i&&!i.tap;if(/^n?kw.$/.test(m)){const k=m.at(-1);return(i&&G?has(i,k,partial):c.kw.includes(k))===(m[0]==='k')}if(m==='untapped')return!!i&&!i.tap;if(/^le\d/.test(m))return c.cmc<=+m.slice(2);if(/^eq\d/.test(m))return c.cmc===+m.slice(2);if(/^mv\d/.test(m))return c.cmc>=+m.slice(2);if(/^lt\d/.test(m))return c.cmc<+m.slice(2);if(/^pw\d/.test(m))return i?pow(i)>=+m.slice(2):(+c.p||0)>=+m.slice(2);if(/^tg\d/.test(m))return i?tou(i)>=+m.slice(2):(+c.q||0)>=+m.slice(2);if(/^tq\d/.test(m))return i?tou(i)<+m.slice(2):(+c.q||0)<+m.slice(2);
  if(m==='nonColorless')return !!c.col;return m.startsWith('non')?!hatT(c,m.slice(3),i,p):m==='Colorless'?!c.col:hatT(c,m,i,p)}));
function attacksPlayer(i,p,walkers){
  const a=i&&p&&G.cb?.atks.find(x=>x.id===i.id);
  if(!a||a.def!==p.i)return false;
  if(a.pw==null)return true;
  const w=walkers&&byId(a.pw);
  return !!w&&card(w).loy!=null;
}
const isTok=i=>i.t!=null||!!i.cu&&!i.k||!!i.tk;
/* the spells a player cast this turn, for "the first creature spell you cast each turn" (condition fst!FILTER!N: the next one
   that fits is the Nth). A face-down spell is kept without its name, since every player's list is public. */
const noteCast=(p,i,back,z)=>{const L=p.csl&&p.csl.t===G.turns?p.csl.L:[];p.csl={t:G.turns,L:[...L,i.vr==='fd'?{fd:1,z}:{k:i.k,z,...(i.vr&&{vr:i.vr}),...(i.t!=null&&{t:i.t}),...(back&&{f:1})}]}};
const castSoFar=(p,flt)=>!p.csl||p.csl.t!==G.turns?0:p.csl.L.filter(x=>costHit(x.fd?FDSPELL:x.f?card(x).back||card(x):card(x),flt,p)).length;
const fit=(i,flt,p)=>costHit(card(i),flt,p,i);
const total=(o,x=0)=>o.cost.pips.length+Math.max(0,o.cost.g+o.extra+(o.cost.x||0)*x);
function normalTiming(p){
  return G.active===p.i&&!G.stack.length&&!G.cb&&(G.mine===p.i+1||p.ai&&['precombatMain','postcombatMain','main1','main2'].includes(G.step));
}
// flash as printed, under a condition (N?ctl!Desert!1:B,0,0,f) or granted to the player's spells (N:fls,FILTER)
function hasFlash(p,i){
  const c=card(i);
  return c.kw.includes('f')||c.fx.some(f=>f.tr==='N'&&f.op==='B'&&f.cnd&&(f.a[2]||'').includes('f')&&cond(f.cnd,p,i))||
    p.flg?.t===G.turns&&p.flg.L.some(e=>!e.f||fit(i,e.f,p))|| // this turn (op flg)
    stat(p,'fls').some(({f})=>fit(i,f.a[0],p))||
    p.lib[0]?.id===i.id&&topRules(p,i).some(({f})=>f.a[1]!=='pl'&&(f.a[1]||'').includes('f'));
}
function flashFee(p,i){
  const c=card(i),f=c.fx.find(x=>x.tr==='N'&&x.op==='flashCost');
  if(!f||c.inst||normalTiming(p)||hasFlash(p,i))return 0;
  return +f.a[0];
}
function preparedSource(i){
  const s=byId(i.preparedBy);
  return s&&s.objectId===i.preparedObject&&s.prepared===i.id?s:null;
}
function preparePermanent(i){
  const c=card(i),p=G.players[i.c];
  if(c.mode!=='Pre'||!c.back||i.prepared!=null)return;
  const copy={id:G.nid++,objectId:nextObject(),k:c.n,c:p.i,o:p.i,f:1,preparedBy:i.id,preparedObject:i.objectId};
  p.ex.push(copy);i.prepared=copy.id;
}
// An alternative cost (alt: overload, evoke, flashback, madness …) takes the place of the mana cost only: the commander tax,
// increases and reductions still apply (CR 118.9d). fd: cast face down, a colorless creature spell without a name.
const FDSPELL={n:'',t:'Creature',cr:true,perm:true,col:'',ci:'',kw:'',cmc:0,fx:[],c:{g:0,pips:[],x:0,cmc:0}};
// the spell a counterspell is being cast at, for costOf
let COUNTERED=null;const withCountered=(it,fn)=>{const o=COUNTERED;COUNTERED=it||null;try{return fn()}finally{COUNTERED=o}};
const cardTypesShared=(c,L)=>new Set(L.flatMap(x=>'Artifact Battle Creature Enchantment Instant Kindred Land Planeswalker Sorcery'.split(' ').filter(t=>isT(c,t)&&isT(card(x),t)))).size;
// What activating costs: "This ability costs {N} less" (N:abr,COUNT[,COLORS][,COST of the ability it belongs to]) and
// "Activated abilities of FILTER cost {N} less" (N:acl,FILTER,N[,WHO][,FLAGS]). WHO: empty = yours, A = everybody's.
// A negative N makes them cost more. FLAGS: 0 = may drop below one mana, m = not for mana abilities, y = cycling only. FILTER @x = the permanent it is
// attached to, gy = cards in your graveyard. chosenX: the X that was chosen, if there is one.
function abilityCost(p,i,f,cost,chosenX){
  const key=f.tr.slice(1).split('|')[0],pips=[...cost.pips];
  let cut=0,keep=0;
  for(const q of card(i).fx)if(q.op==='abr'&&q.tr==='N'&&(!q.a[2]||q.a[2]===key)&&(!q.cnd||cond(q.cnd,p,i))){
    const n=num(q.a[0],p,i)||0;
    if(!q.a[1]){cut+=n;continue}
    for(let k=0;k<n;k++)for(const x of q.a[1]){const at=pips.indexOf(x);if(at>=0)pips.splice(at,1);else cut++}
  }
  // turning a permanent up: a disguise cost that gets cheaper (fu,d,N), more for morph costs (N:mpc,N), less for this one (i.fuc)
  if(f.op==='fu'){
    if(f.a[1])cut+=num(f.a[1],p,i)||0;
    if(i.fuc)cut+=i.fuc;
    if(!f.a[0])for(const q of G.players)for(const{f:r}of stat(q,'mpc'))cost={...cost,g:cost.g+ +r.a[0],cmc:cost.cmc+ +r.a[0]};
  }
  const inGY=p.gy.includes(i),onBf=byId(i.id)===i,cycling=f.tr[0]==='y';
  for(const q of G.players)for(const{s,f:r}of stat(q,'acl')){
    const [flt,n,who='',flags='']=r.a;
    if(q!==p&&who!=='A'||flags.includes('m')&&f.op==='M'||flags.includes('y')!==cycling&&!flags.includes('*')&&!flt.startsWith('nm_'))continue;
    if(flags.includes('p')&&f.op!=='plt')continue; // yp: only plotting
    if(!(flt.startsWith('nm_')?costHit(card(i),flt):flt==='@x'?s.at===i.id:flt==='gy'?inGY&&card(i).cr:flags.includes('*')||flags.includes('y')||onBf&&fit(i,flt,q)))continue;
    const k=/^-\d+$/.test(n)?+n:num(n||'1',q,s)||0; // negative: costs more
    if(k<0||flags.includes('0'))cut+=k;else keep+=k;
  }
  if(f.op==='at'&&f.tr[0]==='q'&&!card(i).fx.some(q=>q.op==='rcf')) // "Equip abilities you activate cost {N} less": eqd,N or, for other Equipment only, eqd,N,oth
    cut+=stat(p,'eqd').reduce((k,{s,f:q})=>k+(q.a[1]==='oth'&&s.id===i.id?0:+q.a[0]),0);
  if(!cut&&!keep&&pips.length===cost.pips.length)return cost;
  // generic mana: with {X} all of it can be reduced, however large X is
  const xs=cost.x?cost.x*(chosenX??99):0;
  // the reductions that stop at one mana come first, the others then take what is left (601.2f: the player picks the order)
  keep=Math.max(0,Math.min(keep,cost.g+xs,cost.g+xs+pips.length-1));
  cut=Math.min(cut+keep,cost.g+xs);
  const g=cost.g-cut;
  return{...cost,g,pips,cmc:g+pips.length};
}
function costOf(p,i,alt,fd){
  const c=fd?FDSPELL:card(i);
  let extra=i.cmd&&p.cmd.includes(i)?(p.tax[i.id]||0):0,cost=alt?parseCost(alt):topLife(p,i)?parseCost('0'):i.xp?.fc!=null&&(p.ex.includes(i)||/^(ex|gy)$/.test(where(i.id)?.z||''))?parseCost(i.xp.fc||'0'):c.c;
  // "costs {W}{B} less": one of each of these per count. What the cost lacks in that color comes off the generic part
  // (CR 118.7c), unless the text says "reduces only the amount of colored mana you pay".
  const cutPips=(n,colors,only)=>{
    const pips=[...cost.pips];
    for(;n>0;n--)for(const k of colors){
      let at=pips.indexOf(k);
      if(at<0)at=pips.findIndex(q=>q.length>1&&q.includes(k));
      if(at>=0)pips.splice(at,1);else if(!only)cut(1);
    }
    cost={...cost,pips};
  };
  const cut=n=>{extra-=Math.max(0,n)};
  // N:c,FILTER,[-]COUNT,WHO[,COLORS[!]][,em]: em (eminence) also works from the command zone, for its owner's other spells
  const price=(s,f)=>{
    const q=G.players[s.c??s.o];
    if(!(f.a[2]==='A'||(f.a[2]==='N'?G.active!==p.i:(f.a[2]==='Y')===(q.i===p.i))))return;
    if(f.a[4]==='em'&&s.id===i.id)return;
    if(!(f.a[0]==='chosen'?s.chosenColor&&c.col.includes(s.chosenColor):f.a[0]==='anchor'?s.anchor&&isT(c,s.anchor):f.a[0]==='imprint'?cardTypesShared(c,imprinted(s))>0:costHit(c,f.a[0],q,i)))return;
    if(f.cnd&&!cond(f.cnd,q,s))return;
    const less=f.a[1][0]==='-',x=less?f.a[1].slice(1):f.a[1];
    const n=(x==='sameName'?c.n&&q.gy.filter(h=>h.id!==i.id&&card(h).n===c.n).length:x==='sharedTypes'?cardTypesShared(c,imprinted(s)):num(x,q,s))||0;
    if(f.a[3]&&less)cutPips(n,f.a[3].replace('!',''),f.a[3].endsWith('!'));
    else if(less)cut(n);else extra+=n;
  };
  for(const s of all())for(const f of card(s).fx)if(f.op==='c'&&f.tr==='N')price(s,f);
  for(const s of p.cmd)for(const f of card(s).fx)if(f.op==='c'&&f.a[4]==='em')price(s,f);
  // A reduction takes generic mana: the tax, X, kicker and other additional costs included. `total` and `planPay`
  // stop at zero once everything is added up (CR 601.2f, 118.7), so extra may be lower than the printed generic mana here.
  if(p.nx)cut(p.bf.filter(i=>card(i).t.includes('Artifact')).length);if(stat(p,'kl').length&&((c.aura&&!/^[PlL]/.test(c.fx.find(f=>f.op==='K'&&f.tr==='N')?.a[0]||''))||c.fx.some(f=>f.tr==='S'&&(f.op==='p'||f.op==='K'&&f.a[0].includes('c')))))cut(2);
  for(const f of c.fx)if(f.tr==='N'&&f.op==='r'&&(!f.cnd||cond(f.cnd,p,i))){
    const n=num(f.a[0],p,i)||0;
    if(!f.a[1]){cut(n);continue}
    cutPips(n,f.a[1]); // N:r,N,PIPS: colored mana less per count
  }
  // N:counterLess,FILTER,N[,COLORS[,AIMS]]: "costs {N} less if it targets a blue spell" (Mystical Dispute). The spell it is
  // cast at is known while it is paid for; before that, any spell it could counter counts.
  for(const f of c.fx)if(f.tr==='N'&&f.op==='counterLess'){
    const counter=c.fx.find(g=>g.tr==='S'&&g.op==='C'),L=COUNTERED?[COUNTERED]:G.stack.filter(t=>ctrOk(counter,t,p));
    if(!L.some(t=>costHit(card(t.c),f.a[0],G.players[t.p],t.c)&&(!f.a[3]||aimsFit(t,f.a[3],p))))continue;
    if(+f.a[1])cut(+f.a[1]);
    if(f.a[2])cutPips(1,f.a[2]);
  }
  if(i.xp?.af)cut(p.bf.filter(x=>fit(x,'Artifact',p)).length);
  if(p.nsr)for(const r of p.nsr.L)if((r.go||p.nsr.t===G.turns)&&costHit(c,r.flt,p,i))cut(r.n);
  if(!fd)extra+=flashFee(p,i);
  if(i.xp?.em)cost=addCost(cost,parseCost(i.xp.em)); // an effect that lets it be cast adds this cost
  if(i.xp?.any){const snow=cost.pips.filter(q=>q==='S');cost={...cost,g:cost.g+cost.pips.length-snow.length,pips:snow}};return{cost,extra};
}
// one cost with everything added, for a price that is offered later (madness, miracle)
const flat=o=>{const g=Math.max(o.cost.x?-99:0,o.cost.g+o.extra);return{...o.cost,g,cmc:g+o.cost.pips.length}};
const flatCost=(p,i,alt)=>flat(costOf(p,i,alt));
// tap a source by hand: the mana goes to the pool, untapping takes it back
const feePlan=(p,s,S)=>planP(p,s.fc?[s.fc]:[],s.fc?0:s.fee,(S||sources(p)).filter(x=>!x.fee));
function tapMana(p,i,o={}){
  if(i.tap&&i.pmx!=null&&i.pmx===G.turns)return; // something has seen it (tms, tmA)
  if(i.tap){const m=i.pm,K=m&&(m.each?[...m.k]:[m.k]),n=m&&(m.each?1:m.n);if(m&&K.every(k=>(p.pool[k]||0)>=n)){for(const k of K){p.pool[k]-=n;if(p.manaOrigins?.[k])p.manaOrigins[k]=p.manaOrigins[k].filter(o=>o.id!==i.id)}if(m.l)p.life++;for(const d of m.paid||[])floatMana(p,d.key,1,byId(d.id))}i.pm=null;i.tap=0;return}
  let S=sources(p),s=S.find(x=>x.i===i),c=s?.c,n=s?.n,paid; // paid: the {1} of a signet, given back when the tap is taken back
  if(s?.fee){const q=o.pl?null:feePlan(p,s,S);if(q){doPay(p,q);paid=q.debits.filter(d=>!d.add).map(({key,id})=>({key,id}));log(p.i,`${card(i).n}: ${s.fee} mana paid, ${s.n}× ${s.c} in the pool.`,'q')}else if(s.pl){c=s.pl;n=s.pn}else return}
  if (s && G.priority?.seat === p.i) {
    // Mana abilities resolve immediately but break the chain of passes.
    G.priority = null;
    G.priorityStart = p.i;
  }
  if(s?.alt&&rulePick(p,['tapC',i.id,i.objectId,G.turns],`${card(i).n} — which mana?`,[`{${s.alt.c}} ×${s.alt.n}`,`${[...c].map(k=>`{${k}}`).join('/')} ×${n}`],0)===0){c=s.alt.c;n=s.alt.n}
  if(s?.modes){const q=s.modes[rulePick(p,['tapM',i.id,i.objectId,G.turns],`${card(i).n} — which mana?`,s.modes.map(m=>`${[...m.c].map(k=>`{${k}}`).join('/')} ×${m.n}`),0)];c=q.c;n=q.n;s={...s,...q}}
  if(s?.one&&c.length>1&&n>1)c=oneColor(p,i,c,n);
  tapForMana(p,i);if(s){const sn=Math.min(s.sn||0,n),each=s.each&&c.length===n;if(each)for(const k of c)floatMana(p,k,1,i,false,!!sn);else{if(sn)floatMana(p,c,sn,i,false,true);if(n>sn)floatMana(p,c,n-sn,i,false,false)}i.pm={k:c,n,...(each&&{each:1}),...(paid&&{paid})};if(card(i).mana?.f.includes('p')&&!s.sw&&!c.includes('C')){i.pm.l=1;hurt(p,1,card(i).n)}if(card(i).mana?.f.includes('z')&&!c.includes('C'))i.frz=1;if(s.s)sacr(i)}
}
const hasCmd=p=>p.bf.some(i=>i.cmd);
const dvv=i=>card(i).cr?5+val(i):card(i).gy?4:card(i).land?0:1;
// sacrifice and discard costs: 'T&S!Creature!3'
function extras(str){const o={fl:'',sac:null,disc:0,life:0};const[a,...b]=(str||'').split('&');o.fl=a;const l=a.match(/p(\d+)/);if(l)o.life=+l[1];for(const x of b){const q=x.split('!');if(q[0]==='S')o.sac={flt:q[1],n:varyOf(o,'S',q[2]),o:!!q[3],...(q[4]&&{pair:1})};if(q[0]==='D'){o.disc=varyOf(o,'D',q[1]);if(q[2])o.dfl=q[2];if(q[3]==='r')o.drnd=1}if(q[0]==='T')o.tapc={flt:q[1],n:varyOf(o,'T',q[2]),...(q[3]&&{o:1})};if(q[0]==='R')o.ret={flt:q[1],n:varyOf(o,'R',q[2]),...(q[3]&&{o:1})};if(q[0]==='C')o.ctr={n:q[1]==='X'||q[1]==='all'?q[1]:+q[1],k:q[2]||'qc'};if(q[0]==='c'){o.any=+q[1];o.anyo=q[2]==='p'?2:q[2]?1:0}if(q[0]==='K')o.each=+q[1];if(q[0]==='E')o.en=q[1]==='X'?'X':+q[1];if(q[0]==='Z')o.zx={flt:q[1],n:+q[2]};if(q[0]==='H')o.hx={flt:q[1],n:varyOf(o,'H',q[2])};if(q[0]==='G')o.gyx={flt:q[1],n:varyOf(o,'G',q[2])};if(q[0]==='Y')o.ssf=1;/* m!N mill, t!N exile the top cards, n!N put -1/-1 counters on ~, q!N[!KIND] put N other counters on ~, A discard the hand, h return ~ to its owner's hand */if(q[0]==='m')o.mill=+q[1];if(q[0]==='t')o.topx=+q[1];if(q[0]==='n')o.m1=+q[1];if(q[0]==='q')o.own={n:+q[1],k:q[2]||'qc'};if(q[0]==='A')o.hand=1;if(q[0]==='h')o.home=1;if(q[0]==='b')o.blight=+q[1];if(q[0]==='e')o.evidence=+q[1];if(q[0]==='f')o.forage=1;if(q[0]==='o')o.either={flt:q[1]==='Permanent'?'':q[1],dfl:q[2]||'',...(q[3]&&{o:1})};if(q[0]==='x')o.proc=+q[1];if(q[0]==='w')o.team=+q[1];if(q[0]==='W')o.worn={m:q[1],ref:q[2],...(q[3]&&{by:1})};if(q[0]==='V')o.rv={flt:q[1],n:+q[2]||1,b:q[3]==='b'}}return o}
const sacPool=(p,s,self)=>p.bf.filter(i=>fit(i,s.flt==='Permanent'?'':s.flt,p)&&!(s.o&&i.id===self)&&!unsacrificed(i));
// 1 a rule for lands (N:lg[,FILTER]) or Yawgmoth's Will, 2 a permission that is used up or adds something (N:sp)
const gyLand=(p,i)=>card(i).land&&(p.fcll===G.turns||stat(p,'lg').some(({f})=>!f.a[0]||fit(i,f.a[0],p))?1:gyRules(p,i).length?2:0);
const canPayLife=(p,n)=>!n||p.life>=n+(p.ai?8:0)&&!lifeFixed(p)&&!noLifeOrSacrifice(); // a computer player keeps some life
const xpOk=(p,i)=>{const x=i.xp;if(!x||x.p!==p.i)return false;if(x.flt&&(card(i).land||!fit(i,x.flt,p)))return false;if(x.ws&&(x.ws===2?!byId(x.s):byId(x.s)?.c!==p.i)||x.pl&&!card(i).land&&!canPayLife(p,card(i).cmc)||x.ue&&G.turns>=x.t&&['end','cleanup'].includes(G.step))return false;if(x.ls?!linkedPlayOk(p,i,x):x.cnd&&!cond(x.cnd,p,permitSource(p,x)))return false;if(x.ce&&G.turns>=x.t&&['postcombatMain','end','cleanup'].includes(G.step))return false;if(x.t==='k')return G.active===p.i&&p.atkd?.t===G.turns&&!!p.atkd?.tok;if(x.nt!=null&&(G.turns<=x.nt||x.so&&(G.active!==p.i||G.stack.length)))return false;if(x.t==='e')return G.active===p.i&&p.snt===G.turns&&!!byId(x.s);return x.t==null||G.turns<=x.t};
const xpL=p=>G.players.flatMap(q=>[...q.ex,...q.gy].filter(i=>i.xp&&xpOk(p,i)||q===p&&(i.im===G.turns||i.imE>=G.turns||i.preparedBy!=null&&preparedSource(i)?.c===p.i)));
// N:ltop,R: the top card of that library is revealed to everyone (Future Sight)
const topShown=p=>stat(p,'ltop').some(({f})=>f.a[0]==='R');
// N:tp,FILTER,pl: spells cast this way cost life equal to their mana value instead of mana (Bolas's Citadel)
const topRules=(p,i)=>stat(p,'tp').filter(r=>topUsable(p,r)&&fit(i,r.f.a[0],p)&&(topCostPool(p,r.f,i)?.length??1));
const topLife=(p,i)=>{if(p.lib[0]?.id!==i.id||card(i).land)return false;const L=topRules(p,i);return L.length>0&&L.every(({f})=>f.a[1]==='pl')};
const topOk=(p,i)=>topRules(p,i).length>0&&(!topLife(p,i)||canPayLife(p,card(i).cmc)&&(!p.ai||p.life-card(i).cmc>7));
const escL=(p,i)=>{if(card(i).land)return null;if(p.fcl===G.turns)return{k:'gc'};if(stat(p,'rtr').some(({f})=>fit(i,f.a[0],p)))return{k:'Rt',cost:card(i).cost+'|&D!1!Land'};const s=stat(p,'esc').find(({f})=>fit(i,f.a[0],p));if(s)return{k:'Es',cost:card(i).cost+'|&G!!'+s.f.a[2]};if(p.esc?.t===G.turns&&fit(i,p.esc.flt,p))return{k:'Es',cost:p.esc.cost};return null};
function gyInfo(p,i){
  const c=card(i);
  for(const g of c.gyL||[])if((!g.cnd||cond(g.cnd,p,i))&&(!g.flt||p.bf.filter(x=>fit(x,g.flt,p)).length>=(g.cnt||1)))return g;
  if((i.fbk===G.turns||i.o===p.i&&stat(p,'fbs').some(({f})=>fit(i,f.a[0],p)))&&!c.land)return{k:'Fl',cost:c.cost+'|'};
  if(i.gc===G.turns)return{k:'gc'};
  if(i.esk?.t===G.turns&&escapeGiven(i))return escapeGiven(i);
  const e=escL(p,i),r=!e&&!c.land&&gyRules(p,i)[0];
  if(e)return e;
  if(r)return{k:'sp',r,...(r.a[2]&&{cost:(c.cost||'0')+r.a[2]})};
  return c.t.includes('Artifact')&&p.bf.some(s=>card(s).fx.some(f=>f.op==='ua'))?{k:'Un',cost:'1BR|'}:null;
}
function unearth(p,i,pl){doPay(p,pl);abilityUsed(p,i,null,{});const r=move(i,'bf',{c:p.i});if(!r)return;r.kw='H';r.eot='x';r.lvx=1;log(p.i,`${card(r).n} returns with unearth until end of turn.`);etb(r)}
// disturb casts the back face
const castFace=(i,gk)=>gk==='Di'&&card(i).back?{...i,f:1}:i;
function gyCast(p,i,o={}){if(splitSecondActive())return null;const g=gyInfo(p,i);if(!g)return null;if(g.k==='Un'&&(!cond('srs',p,i)||nameBanned(i)))return null; /* unearth: only as a sorcery */if(g.k==='sp'){
    const x=g.r.a[2]?extras(g.r.a[2].slice(1)):null;
    if(x&&!exOk(p,x,i.id))return null;
    const c=varyPlan(p,x,o.ch,i.id,()=>canCast(p,i,null,{ch:o.ch,x0:!p.ai})),ex=c&&bothCosts(c.ex,x);
    return c&&ex!==false?{...c,gk:'sp',gr:gyRef(g.r),...(ex?{ex}:{})}:null;
  }
  const gr=g.enters&&{gr:{F:g.enters}};
  if(g.k==='gc'){const c=canCast(p,i,null,{x0:!p.ai});return c&&{...c,gk:'gc',...gr}}
  const [m,e]=g.cost.split('|');let x=extras(e);if(!exOk(p,x,i.id))return null;if(x.vary&&!(x=varyFill(p,x,i,card(i).fx.filter(f=>f.tr==='S'),o.ch)))return null;const co=g.k==='Un'?{cost:parseCost(m),extra:0}:costOf(p,castFace(i,g.k),m||'0');/* unearth is an ability */if(g.k==='Ha'){const C=flat(co),q=planPay(p,C);if(q)return{pl:q,x:0,gk:'Ha',ex:x};for(const h of p.bf.filter(h=>card(h).cr&&!h.tap).sort((a,b)=>pow(a)-pow(b))){h.tap=1;const y=planPay(p,C,-Math.min(C.g,pow(h)));h.tap=0;if(y)return{pl:y,x:0,gk:'Ha',ex:x,tp:[h.id]}}return null}const C=co.cost,n=C.x?Math.max(0,Math.min(maxX(p,card(i)),Math.floor((avail(p)-C.pips.length-C.g-co.extra)/C.x))):0,pl=varyPlan(p,x,o.ch,i.id,()=>planPay(p,C,co.extra,n)); // n: the most for {X}
  return pl?{pl,x:x.varied||n,gk:g.k,ex:x,...gr}:null}
const addL=c=>{const f=c.fx.find(f=>f.op==='ac');if(!f)return null;const L=f.a[0].split('/|').map((s,k)=>extras((k?'|'+s:s).split('|')[1]));if(f.a[1])L.push({...extras(''),m:f.a[1]});return L}; // m: mana paid instead of the additional cost
const addc=(c,k)=>{const L=addL(c);return L?L[k||0]:null};
const addCost=(a,b,n=1)=>{const r={g:a.g,pips:[...a.pips],x:a.x,cmc:a.cmc};for(let k=0;k<n;k++){if(b.x)r.x=(r.x||0)+b.x;r.g+=b.g;r.pips.push(...b.pips);r.cmc+=b.cmc}return r};
const squadOf=c=>c.fx.some(f=>f.tr==='e'&&f.op==='cp'&&f.a[0]==='S'&&f.a[1]==='kk');
// N:kk,MANA|EXTRA,KIND: EXTRA is a cost that isn't mana (Kicker—Sacrifice a land)
// The kicker paid n times. Several payments of a cost that isn't mana are only possible for "any number of times" (m) and for
// cards to discard or to exile from the graveyard (squad); ex is false otherwise.
const kickCost=(kk,n=1)=>{
  const [m,e]=kk.a[0].split('|'),ex=e?extras(e):null;
  if(!ex||n===1)return{mana:parseCost(m||'0'),ex};
  const often=kk.a[1]==='m'&&/^(?:&D!\d+(?:![^&]*)?|&G![^!&]*!\d+)$/.test(e);
  return{mana:parseCost(m||'0'),ex:often&&{...ex,disc:ex.disc*n,...(ex.gyx&&{gyx:{...ex.gyx,n:ex.gyx.n*n}})}};
};
const kickOf=c=>c.fx.find(f=>f.tr==='N'&&f.op==='kk');
// spree and tiered: additional cost per chosen mode
const spr=c=>{const f=c.fx.find(f=>f.op==='spr');if(!f)return null;const t=f.a.at(-1)==='t';return{t,L:(t?f.a.slice(0,-1):f.a).map(parseCost)}};
const mdL=c=>{const R=[];for(const f of c.fx)if(f.tr==='S'){if(f.m===1)R.push([f]);else if(f.m===2)R.at(-1)?.push(f)}return R};
// counter the spell or ability with stack id sid (unless its controller pays un: the computer pays when it can)
/* can't be countered: keyword U, "the next spell" (nc), or N:ucn,FILTER on a permanent its controller controls (Gaea's Herald: N:ucn,Creature,A for everyone) */
// N?COND:ucs on the spell itself (Banefire); uct,FILTER on its player for this turn (Domri)
const ucnt=t=>!t.trig&&(card(t.c).kw.includes('U')||!!t.nc||card(t.c).fx.some(f=>f.op==='ucs'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[t.p],t.c,t)))||
  !!G.players[t.p].uct?.some(e=>e.t===G.turns&&!e.n&&fit(t.c,e.f,G.players[t.p]))||all().some(s=>card(s).fx.some(f=>f.op==='ucn'&&f.tr==='N'&&(f.a[1]==='A'||s.c===t.p)&&fit(t.c,f.a[0],G.players[t.p]))));
// the "if it's blue" part of a target filter, checked while the effect is carried out
const ifMiss=(flt,i)=>{const w=flt?.split('.').find(x=>/^if[A-Z]/.test(x));return !!w&&!fit(i,w.slice(2))};
// Where a countered card goes: fx.a[3] is hand, top, lib, ex, or
//   tb  the top or the bottom of its owner's library, p chooses
//   xf  exile, and p may cast it without paying its mana cost for as long as it stays there (xF: play it)
//   xc  exile, then p may cast it that way now
//   xs  exile with three time counters, it has suspend
//   bf  the battlefield under p's control
// fx.a[4] is a filter for the spells this holds for, the others go to the graveyard.
function counterTo(p,t,fx,sn,context){
  let dest=fx?.a[3];
  const x=t.c,c=card(x);
  if(dest&&fx.a[4]&&!fit(x,fx.a[4],p))dest='';
  if(t.fb)return toZone(x,'ex');
  if(dest==='bf'){
    const i={id:x.id,objectId:nextObject(),k:x.k,o:x.o,c:x.o,...(x.cmd&&{cmd:1})};
    G.players[x.o].ex.push(i);
    const r=move(i,'bf',{c:p.i});
    if(r){log(p.i,`${card(r).n} enters the battlefield under ${vai(p)?p.name+'’s':'your'} control.`,t.p===HU&&p.i!==HU?'bad':'q');etb(r)}
    return;
  }
  if(dest==='tb')dest=rulePick(p,['counterTo',x.id,t.id],`${sn}: ${c.n}`,['On top of the library','On the bottom of the library'],t.p===p.i?0:1)?'lib':'top';
  toZone(x,['hand','top','lib','ex'].includes(dest)?dest:/^x[fFcs]$/.test(dest||'')?'ex':'gy',true);
  const w=where(x.id);
  if(w?.z!=='ex'||!/^x[fFcs]$/.test(dest||''))return;
  if(dest==='xs')w.c.sus=3;
  else if(dest==='xc'){
    const f=card(w.c),good=!f.land&&!K(f,'C','S').length&&pure(()=>spellScore(p,w.c))>0;
    if(!f.land&&rulePick(p,['castFree',context?.id,context?.g,x.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Cast it','Leave it in exile'],good?0:1)===0)freeCast(p,w.c);
  }
  else if(dest==='xF'||!card(w.c).land)w.c.xp={p:p.i,t:null,s:context?.id,fc:'0'};
}
function counterIt(p,sid,un,sn,fx,context,list){const k=G.stack.findIndex(s=>s.id===sid);if(k<0)return false;const t=G.stack[k],q=G.players[t.p];
  if(t.trig&&!fx?.a[0]?.includes('+')&&fx?.op!=='cts')return false;
  if(!t.trig)keepForCopies(t);
  // Save last known characteristics before the stack object changes zones.
  const remember=()=>{
    if(!context)return;
    // the source of an ability, as long as it is still that permanent: "destroy that permanent"
    const at=t.trig&&where(t.c.id),c=card(t.c),snap={...info(t.c),o:t.c.o,c:t.p,mv:c.cmc+(t.x||0)*(c.c.x||0),paid:paidMana(t.spent),...(t.trig&&!(at?.z==='bf'&&at.c.objectId===t.c.objectId)&&{id:-1})};
    noteWas(cxo(context),t.c,p,list,{},{...c,cmc:snap.mv}); // X counts on the stack
    Object.assign(cxo(context),{tg:snap,countered:snap});
    context.targetController=t.p;
  };
  // An uncounterable spell is still a legal target: the rest of the effect uses it (CR 608.2c).
  const ok=!fx||fx.op==='cts'||ctrOk(fx,t,p,context?.id);if(ucnt(t)){if(ok)remember();log(p.i,`${card(t.c).n} can’t be countered.`,'q');return false}if(!ok)return false;if(fx&&fx.op!=='cts'&&ifMiss(fx.a[2],t.c)){log(p.i,`${sn}: ${card(t.c).n} doesn’t match, so nothing happens.`,'q');return false}
  if(un&&q.ai){const pl=planPay(q,{g:un,pips:[],x:0});if(pl){doPay(q,pl);log(q.i,`${q.name} pays ${un}.`);return false}}
  remember();
  G.stack.splice(k,1);log(p.i,`${sn} counters ${t.trig?'an ability of ':''}${card(t.c).n}.`,t.p===HU?'bad':'good');if(t.trig)return true;evp('ctr',p);if(G.net?t.p!==p.i:t.p===HU)stOf(t.p).ctr++;
  if(context?.g!=null)(cxo(context).cd??=[]).push({...t.c,id:-1,c:t.p}); // countered this way, a copy of a spell too
  if(!t.copy){
    counterTo(p,t,fx,sn,context);
  }
  return true}
// a modal spell with "counter target spell" as one of several modes
const modalCtr=c=>c.fx.some(f=>f.m===1&&f.op==='C')&&c.fx.some(f=>f.m===1&&f.op!=='C');
const mdFx=(c,md,fs)=>md?[...fs.filter(f=>!f.m),...md.flatMap(k=>(mdL(c)[k]||[]).map(f=>({...f,m:0})))]:fs;
function sprPay(p,i,c,s,co,md){const M=mdL(c),go=K=>{let C=co.cost;for(const k of K)C=addCost(C,s.L[k]);const pl=planPay(p,C,co.extra);return pl&&{pl,x:0,md:K}};if(md)return go(md);
  if(!p.ai){for(let k=0;k<M.length;k++){const r=go([k]);if(r)return r}return null}
  const v=M.map(F=>F.reduce((a,f)=>a+fxScore(p,{...f,m:0},{self:i}),0)),O=M.map((_,k)=>k).filter(k=>v[k]>.2).sort((a,b)=>v[b]-v[a]);if(!O.length)return null;if(s.t){for(const k of O){const r=go([k]);if(r)return r}return null}
  let R=[],b=null;for(const k of O){const r=go([...R,k].sort());if(r){R=r.md;b=r}}return b}
const altX=f=>f.fcs?{fcs:f.fcs}:KNOWNALT.test(f.a[1]||'')?{surge:true,...(f.a[1]==='snk'&&{snk:1})}:f.a[1]==='bw'?{bw:1}:f.a[1]==='fd'?{fd:1}:f.a[1]==='dash'?{dash:1}:f.a[1]==='ev'?{ev:1}:f.a[1]==='warp'?{warp:1}:f.a[1]==='blitz'?{blz:1}:f.a[1]==='off'||f.a[1]==='emg'?{}:{pt:f.a[1]};
// N:fcs,COST,FLT,FLAGS: you may pay COST (empty: nothing) rather than the mana cost of spells that fit FLT.
// Flags: h only from your hand, H from your hand or library, x only from exile, 1 once each turn, m only during your turn, A for every player.
// @c in COST: the colors of the spell ("discard a card that shares a color with that spell").
function freeCosts(c,p,i){
  const L=[],z=where(i.id)?.z;
  if(c.land)return L;
  if(z==='hand')(p.fcp||[]).forEach((e,k)=>{if(e.t===G.turns&&(!e.f||fit(i,e.f,p)))L.push({tr:'N',op:'aw',a:['|','fcs'],fcs:-2-k,from:e.n})});
  for(const s of all())if(card(s).fcs)for(const f of card(s).fx){
    if(f.op!=='fcs'||f.tr!=='N')continue;
    const [C,flt='',w='']=f.a;
    if(s.c!==p.i&&!w.includes('A')||w.includes('h')&&z!=='hand'||w.includes('H')&&z!=='hand'&&z!=='lib'||w.includes('x')&&z!=='ex'||w.includes('m')&&G.active!==p.i||w.includes('1')&&s.fct===G.turns)continue;
    if(f.cnd&&!cond(f.cnd,G.players[s.c],s)||flt&&!fit(i,dynF(flt,p,s),p))continue;
    if(C.includes('@c')&&!c.col)continue;
    const cost=C.replace('@c',[...c.col].map(k=>Object.keys(CW).find(w=>CW[w]===k)).join('/'));
    L.push({tr:'N',op:'aw',a:[cost.includes('|')?cost:cost+'|','fcs'],fcs:s.id,from:card(s).n});
  }
  return L;
}
// a spell cast face down is that for mana that may only be spent on such spells
const asDown=(f,i,run)=>f.a[1]==='fd'?withPay({...i,vr:'fd'},run):run();
const altOf=(c,p,i)=>{const L=c.fx.filter(f=>f.tr==='N'&&f.op==='aw');if(morphOf(c))L.push({tr:'N',op:'aw',a:['3|','fd']});if(!p||!i)return L;for(let k=L.length;k--;)if(L[k].cnd&&!cond(L[k].cnd,p,i)||L[k].a[1]==='warp'&&!p.hand.includes(i))L.splice(k,1);
  if(p.hand.includes(i))for(const{f}of stat(p,'warp'))if(fit(i,f.a[0],p)){L.push({tr:'N',op:'aw',a:[f.a[1]+'|','warp']});break}
  L.push(...freeCosts(c,p,i));
  const o=c.fx.find(f=>f.op==='off');if(o){const C=c.c,seen=new Set();for(const s of p.bf.filter(x=>fit(x,o.a[0],p)).sort((a,b)=>card(b).cmc-card(a).cmc)){const k=p.ai?card(s).n:permKey(s);if(seen.has(k)||seen.size>5)continue;seen.add(k);const g=Math.max(0,C.g-card(s).cmc);L.push({tr:'N',op:'aw',a:[(g?'('+g+')':'')+C.pips.map(x=>x.length>1?`(${x})`:x).join('')+`|&S!id:${s.id}!1`,'off']})}}
  // Emerge (CR 702.119): N:emg,COST,FLT on the card, N:gemg,FLT gives it to spells for their mana cost. One entry per creature that can be sacrificed;
  // its mana value comes off the generic part of the emerge cost. A computer gives up the cheapest one that pays for it, nothing worth more than the spell.
  const E=c.fx.filter(f=>f.tr==='N'&&f.op==='emg').map(f=>[parseCost(f.a[0]),f.a[1]||'Creature']);for(const{f}of stat(p,'gemg'))if(c.c&&fit(i,f.a[0],p))E.push([c.c,'Creature']);
  for(const[C,flt]of E){const seen=new Set();for(const s of p.bf.filter(x=>fit(x,flt,p)&&(!p.ai||!x.cmd&&val(x)<=c.cmc*.8)).sort((a,b)=>p.ai?val(a)-val(b):card(b).cmc-card(a).cmc)){const k=p.ai?card(s).n:permKey(s);if(seen.has(k)||seen.size>7)continue;seen.add(k);const g=Math.max(0,C.g-card(s).cmc);L.push({tr:'N',op:'aw',a:[(g?'('+g+')':'')+C.pips.map(x=>x.length>1?`(${x})`:x).join('')+`|&S!id:${s.id}!1`,'emg']})}}
  return L};
// N:ncz,WHO,ZONE: spells can't be cast from there (nh: from anywhere but the hand, else a list like gy/lib).
// N:ncv,WHO,FILTER: … with mana value greater than the number of lands that player controls.
// N:ncz,WHO,ZONES,L: lands can't be played from there either (Experimental Frenzy)
const noLandFrom=(p,i)=>{const z=where(i.id)?.z;return all().some(s=>card(s).ban&&card(s).fx.some(f=>f.op==='ncz'&&f.a[2]==='L'&&(f.a[0]==='A'||(f.a[0]==='Y')===(s.c===p.i))&&f.a[1].split('/').includes(z)))};
function zoneBan(p,i){
  const z=where(i.id)?.z;if(!z)return null;
  for(const s of all())if(card(s).ban)for(const f of card(s).fx)if(f.op==='ncz'&&f.tr==='N'&&(f.a[0]==='A'||(f.a[0]==='Y')===(s.c===p.i))&&(f.a[1]==='nh'?z!=='hand':f.a[1].split('/').includes(z)))return s;
  return null;
}
// the highest X such a rule leaves: the mana value of a spell counts the chosen X
function maxX(p,c){
  const k=c.c.x;
  if(!k||c.land)return Infinity;
  for(const s of all())if(card(s).ban&&s.c!==p.i)for(const f of card(s).fx)if(f.op==='ncv'&&f.tr==='N'&&costHit(c,f.a[1]))return Math.floor((lands(p)-c.cmc)/k);
  return Infinity;
}
// N:cst,WHEN,WHO: those players (O your opponents, A all, Y you) can cast spells only when they could cast a sorcery (s),
// only during their own turn (m), or not during combat (c)
// free: an effect casts it while it resolves (cascade, suspend), never a time for a sorcery
function timeBan(p,free){
  const no={s:()=>free||!normalTiming(p),m:()=>G.active!==p.i,c:()=>!!G.cb||/ombat|attack|block|damage/i.test(G.step||'')&&!/main/i.test(G.step)};
  for(const s of all())if(card(s).ban)for(const f of card(s).fx)
    if(f.op==='cst'&&f.tr==='N'&&(f.a[1]==='A'||(f.a[1]==='Y'?s.c===p.i:s.c!==p.i))&&no[f.a[0]]())return s;
  return null;
}
// "Cast this spell only if …": N?^CONDITION:nocast. It also holds for an effect that casts the spell (cascade).
// So does "only if you control a legendary creature or planeswalker" (N:rq,AMOUNT,N).
const noCastNow=(p,c,i)=>c.fx.some(f=>f.tr==='N'&&(f.op==='nocast'&&cond(f.cnd,p,i)||f.op==='rq'&&(num(f.a[0],p,i)||0)<+f.a[1]||f.op==='cco'&&!ccoOk(p,f.a[0]))); // cco: "cast this spell only during …"
function forbid(p,c,i,free){ // free: an effect casts it while it resolves
  if(i&&!c.land){const s=zoneBan(p,i)||timeBan(p,free);if(s)return s}
  if(i&&noCastNow(p,c,i))return i;
  if(!c.land&&c.n){const s=linkedNameBan(p,c);if(s)return s}
  if(i?.xp?.ot&&!c.land){const s=byId(i.xp.s);if(s?.lpu===G.turns)return s} // N:xps with flag 1
  if(p.ncof&&p.ncof.t===G.turns&&costHit(c,p.ncof.f))return G;
  if(!c.land)for(const s of all())if(card(s).ban)for(const f of card(s).fx)if(f.op==='ncv'&&f.tr==='N'&&s.c!==p.i&&costHit(c,f.a[1])&&c.cmc>lands(p))return s;
  if(p.rd===G.turns){const s=all().find(s=>s.c!==p.i&&card(s).fx.some(f=>f.tr==='N'&&f.op==='arb'));if(s)return s}if(p.nco!=null&&p.nco===G.turns)return G;if(p.ncs===G.turns&&p.sp>0)return p.bf.find(i=>card(i).fx.some(f=>f.op==='ncs'))||p.bf[0];if(G.ncp>=G.turns&&(c.cr||c.loy!=null))return G;/* N:ycs: opponents can't cast spells during your turn (Grand Abolisher) */if(G.active!==p.i&&G.active>=0){const s=G.players[G.active]?.bf.find(s=>card(s).fx.some(f=>f.op==='ycs'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))));if(s)return s}/* N:one,[n],A|Y,N: can't cast more than one (N) (noncreature) spells each turn */if(p.sp>0)for(const s of all())for(const f of card(s).fx)if(f.op==='one'&&f.tr==='N'&&(f.a[1]==='A'||(f.a[1]==='E'?s.atp===p.i:s.c===p.i))&&(f.a[0]==='n'?!c.cr&&p.spn>0:p.sp>=(+f.a[2]||1)))return s;/* N:nc,FLT: opponents can't cast FLT; N:nc,FLT,Y: you can't */for(const s of all())for(const f of card(s).fx)if(f.op==='nc'&&f.tr==='N'&&(f.a[1]==='A'||(f.a[1]==='Y'?s.c===p.i:s.c!==p.i))&&costHit(c,f.a[0])&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))return s;return null}
// can it be cast? o: {kick, ac}
// CR 702.61. Generated from Oracle text by tools/build.mjs, also extended
// when a newly looked-up card is taught. An ability from the same source
// does not carry the spell's casting restriction.
/*GENERATED_SPLIT_SECOND*/
function splitSecondActive() {
  return G.stack.some(it => !it.trig && !it.ab && it.c && (splitSecondCards.has(card(it.c)?.n) || it.kick && card(it.c).fx.some(f => f.op === 'ssp')));
}
function manaActivation(f) {
  return f.op === 'M' && /^[aqg]/.test(f.tr) && f.tg == null && f.tf == null && !f.tgs;
}
function canCast(p,i,alt,o={}){if(splitSecondActive())return null;return withPay(i,()=>canCast1(p,i,alt,o))}
// "Cast this spell only during combat …" (N:cco,kind): atk = declare attackers step after you were attacked, cmb = during combat, pre = combat before blockers, post = after blockers
function ccoOk(p,k){const b=G.cb;if(!b)return false;if(k==='opp')return!G.players[G.active]||G.active!==p.i;if(k==='atk')return!b.blk&&b.atks.some(a=>a.def===p.i);if(k==='pre')return!b.blk;if(k==='post')return!!b.blk;if(k==='blk')return!!b.blk&&!/Damage|endCombat/.test(G.step||'');return true}
// N:allTargets: each target of the spell is required, so without one of them it can't be cast.
function targetMissing(p,i){
  const c=card(i);
  return c.fx.some(f=>f.tr==='N'&&f.op==='allTargets')&&
    c.fx.some(f=>f.tr==='S'&&f.op==='K'&&!(p.ai?bestTarget(p,f,i):all().some(t=>costTargetLegal(p,i,f,t))));
}
// "At the beginning of your next upkeep, pay …": a computer player only casts it when its untapped permanents could pay
const pactAhead=(p,c)=>{
  const f=c.fx.find(f=>f.tr==='S'&&f.op==='dly'&&f.a[1]==='pct');
  if(!f)return true;
  if(G.dly?.some(d=>d.p===p.i&&d.f.op==='pct'))return false;
  const tapped=p.bf.filter(i=>i.tap);
  const pool=p.pool;
  p.pool={};
  for(const i of tapped)i.tap=0;
  const plan=planPay(p,parseCost(f.a[2]));
  for(const i of tapped)i.tap=1;
  p.pool=pool;
  return !!plan;
};
function canCast1(p,i,alt,o={}){
  const c=card(i);if(forbid(p,c,i))return null;if(p.ai&&!pactAhead(p,c))return null;
  if(i.preparedBy!=null&&(preparedSource(i)?.c!==p.i||!p.ex.includes(i)||!c.inst&&!c.kw.includes('f')&&!normalTiming(p)))return null;
  if(c.fx.some(f=>f.op==='txt')&&!all().some(t=>textTarget(p,i,t)))return null;if(p.ai&&csNur(c)&&!c.perm&&!csZiel(p,'a'))return null;const rq=c.fx.find(f=>f.op==='rq');if(rq&&(num(rq.a[0],p,i)||0)<+rq.a[1])return null;
  if(gyShort(p,i,c.fx.find(f=>f.tr==='S'),{id:i.id,x:o.x})||targetMissing(p,i)||p.ai&&entryShort(p,i))return null;
  if(topLife(p,i)&&(alt||!canPayLife(p,c.cmc)))return null; // one alternative cost only
  const L=addL(c);let r=null,ex=null;if(L){for(let x of(o.ac!=null?[L[o.ac]]:L))if(x&&exOk(p,x,i.id)){if(x.vary?.less){const v=varyLess(p,x,i,o.ch,n=>canCast0(p,i,alt,{...o,less:n}));if(!v)continue;return{...v.r,ex:v.x}}if(x.vary){x=varyFill(p,x,i,c.fx.filter(f=>f.tr==='S'||f.tr==='e'),o.ch);if(!x)continue}ex=x;r=varyPlan(p,x,o.ch,i.id,()=>canCast0(p,i,alt,{...o,exm:x.m}));if(r)break}if(!ex)return null}
  // a computer player takes "without paying its mana cost" first, unless X would be 0
  if(p.ai&&!alt&&!ex&&!c.c.x)for(const f of freeCosts(c,p,i))if(f.a[0]==='|'){const co=costOf(p,i,'0'),pl=planPay(p,co.cost,co.extra);if(pl)return {pl,x:0,ex:extras(''),fcs:f.fcs}}
  if(!L)r=canCast0(p,i,alt,o);if(r&&ex?.varied!=null)r={...r,x:ex.varied};
  if(r&&p.ai&&!alt)r=dearAlt(p,i,c,o)||r;
  if(!r&&!alt&&(p.ai||o.checkAlternatives))for(const f of altOf(c,p,i)){r=altPay(p,i,f,{ch:o.ch});if(r)break}
  if(r&&c.fx.some(f=>f.op==='xlf')){if(noLifeOrSacrifice()||lifeFixed(p))return null;let b=0,bs=0;const f=c.fx.find(f=>f.op==='W');if(!f&&p.ai)b=Math.max(0,Math.min(8,Math.floor(p.life/3)));if(f)for(let x=1;x<=Math.min(15,p.life-5);x++){const s=wipeDelta(p,f,{x})-x*.35;if(s>bs){bs=s;b=x}}if(p.ai&&!b)return null;r={...r,x:b||1,xl:1}}
  return r&&{...r,ex:r.ex||ex}}
// N:targetLess,<filter>,<generic amount> is for a single K target. A
// preview lists payable choices. Only the cast command selects and pays.
function costTargetLegal(p,i,f,t){
  const a=f.a;
  return !!t&&matches(t,a[0])&&!prot(t,i)&&(t.c===p.i||!has(t,'X'))&&
    !(a[5]==='O'&&t.c===p.i)&&!(a[5]==='Y'&&t.c!==p.i)&&
    (!a[4]||fit(t,dynF(a[4],p,{id:i.id}),p))&&
    !(a[3]&&[...a[3]].some(x=>card(t).col.includes(x)));
}
function pricedTargets(p,i,adjust=0){
  const c=card(i),rule=c.fx.find(f=>f.tr==='N'&&f.op==='targetLess');
  if(!rule)return null;
  const targets=c.fx.filter(f=>f.tr==='S'&&f.op==='K');
  if(targets.length!==1||+targets[0].a[2]!==1||!rule.a[0]||!/^-?\d+$/.test(rule.a[1]))return [];
  const co=costOf(p,i),list=[];
  for(const t of all()){
    if(!costTargetLegal(p,i,targets[0],t))continue;
    const filter=rule.a[0];
    const reduced=filter==='tapped'?t.tap:filter==='damaged'?t.damageTurn===G.turns||t.dmg>0:
      fit(t,filter,p);
    const extra=co.extra+adjust-(reduced?+rule.a[1]:0);
    const pl=withPay(i,()=>planPay(p,co.cost,extra));
    if(pl)list.push({target:t.id,objectId:t.objectId??0,pl,x:0,n:total({cost:co.cost,extra})});
  }
  return list.sort((a,b)=>a.n-b.n);
}
// what a kicker that isn't mana may cost a computer player: a little life, a token or a weak creature, a land only with plenty of them
function kickWorth(p,x){
  if(x.ret)return p.bf.filter(i=>fit(i,x.ret.flt,p)).some(i=>card(i).land&&i.tap||card(i).cr&&val(i)<2);
  if(x.sac){const L=sacPool(p,x.sac).sort((a,b)=>val(a)-val(b)).slice(0,x.sac.n);return L.every(i=>card(i).land?lands(p)>6+x.sac.n:val(i)<1.6)}
  if(keywordCost(x))return keywordCostWorth(p,x,null)<1.6;
  return (x.life||0)<=p.life/5&&(!x.disc||p.hand.length>x.disc+2);
}
function canCast0(p,i,alt,o={}){
  const choices=!alt&&pricedTargets(p,i);
  if(choices)return choices.find(x=>o.target!=null?x.target===o.target:!p.ai||byId(x.target).c!==p.i)||null;
  const c=card(i);
  if(!alt&&c.kw.includes('z')&&hasCmd(p))return{free:1};
  let {cost,extra}=costOf(p,i,alt),x=0;if(o.less)extra-=o.less;if(o.exm)cost=addCost(cost,parseCost(o.exm));const sp0=!alt&&spr(c);if(sp0)return sprPay(p,i,c,sp0,{cost,extra},o.md);const kk=!alt&&kickOf(c);if(kk&&(p.ai||o.kick)){const{mana:kc,ex:k1}=kickCost(kk);if(k1){for(let n=o.kick||(kk.a[1]==='m'?6:1);n>0;n--){const ke=kickCost(kk,n).ex;if(ke&&exOk(p,ke,i.id)&&(o.kick||kickWorth(p,ke))){const pl=withTeam(p,ke,o.ch?.tw,()=>varyPlan(p,ke,o.ch,i.id,()=>planPay(p,addCost(cost,kc,n),extra)));if(pl)return{pl,x:0,kick:n,ex:ke}}if(o.kick)return null}}else if(o.kick||!cost.x)for(let n=o.kick||('mr'.includes(kk.a[1]||'-')?6:kk.a[1]==='s'?Math.min(7,spellTargets(p,i,c)-1):twoKicks(kk)?3:1);n>0;n--){const C=addCost(cost,kickMana(kk,n)),x=C.x?Math.max(0,Math.floor((avail(p)-C.pips.length-C.g-extra)/C.x)):0,pl=C.x&&!x?null:planPay(p,C,extra,x);if(pl)return{pl,x,kick:n};if(o.kick)return null}}
  if(cost.x){x=Math.max(0,Math.floor((avail(p)-cost.pips.length-cost.g-extra)/cost.x));x=Math.min(x,maxX(p,c));if(!x&&!o.x0)return null}/* o.x0: a person may choose X = 0 */
  let pl=planPay(p,cost,extra,x);
  // a source that makes the color it needs may give less than avail counted (request 498)
  while(!pl&&cost.x&&x>1)pl=planPay(p,cost,extra,--x);
  if(pl)return{pl,x};
  if(c.kw.includes('v')){const G0=p.gy.filter(h=>h.id!==i.id);for(let n=1;n<=Math.min(cost.g+Math.max(0,extra),G0.length);n++){const q=planPay(p,cost,extra-n,x);if(q)return{pl:q,x,dv:G0.sort((a,b)=>dvv(a)-dvv(b)).slice(0,n).map(h=>h.id)}}}
  for(const [k,T] of[['%','Artifact'],['$','Creature']])if(c.kw.includes(k)){const L=p.bf.filter(h=>isT(card(h),T)&&!h.tap).sort((a,b)=>!!card(a).mana-!!card(b).mana||pow(a)-pow(b));
    for(let n=1;n<=Math.min(cost.g+Math.max(0,extra),L.length);n++){const U=L.slice(0,n);U.forEach(h=>h.tap=1);const q=planPay(p,cost,extra-n,x);U.forEach(h=>h.tap=0);if(q)return{pl:q,x,tp:U.map(h=>h.id)}}}
  if(!alt&&c.kw.includes('Z')&&p.ai&&G.round>3&&!altOf(c).length){const f=p.hand.find(h=>h!==i&&card(h).col.includes(c.col[0]));if(f)return{pitch:f.id}}
  return null;
}
// the source of a permission with a condition, or what is known about it once it is gone
function permitSource(p,x){
  const s=byId(x.s);
  return s&&(x.so1==null||s.objectId===x.so1)?s:{id:x.s,k:x.k,c:p.i,objectId:x.so1};
}
