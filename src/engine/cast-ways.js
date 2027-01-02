// How a spell was cast, and what it does differently because of it (requests 436 to 441)
// if~COND~A~B: the amount A if the condition holds, else B ("deals 2 damage. If …, it deals 4 damage instead")
function ifAmount(s,p,it){
  const [,c,a,b]=s.split('~');
  return num(cond(c,p,byId(it?.id)||it,it)?a:b,p,it);
}
// how many modes may be chosen: N:mx,HOW with k two if kicked, e all if kicked, c two with a commander, if~COND~N~M, else a number
function modeCount(how,p,src,it,all){
  if(how==='k')return it?.kick?2:1;
  if(how==='e')return it?.kick?all:1;
  if(how==='c')return hasCmd(p)?2:1;
  if(how?.startsWith('if~'))return ifAmount(how,p,{...it,id:src?.id??it?.id})||1;
  return parseInt(how||1); // 1u: up to one
}

// ---- two different kickers: N:kk,COST1,d,COST2. Chosen as 1, 2 or 3 (both); the spell knows the number of times (kick) and which (km)
const twoKicks=kk=>kk?.a[1]==='d';
const kickTimes=(c,n)=>twoKicks(kickOf(c))?(n&1)+(n>>1&1):n;
const kickMana=(kk,n)=>{const two=twoKicks(kk),none=parseCost('0');return two?addCost(n&1?parseCost(kk.a[0]):none,n&2?parseCost(kk.a[2]):none):addCost(none,kickCost(kk).mana,n)};
// kicked, and not only an additional cost of another name (bargain, squad, offspring, entwine, teamwork, buyback …)
const BARGAIN='|&S!Artifact/Enchantment/token!1';
const isKicked=c=>{
  const k=kickOf(c);
  return !!k&&/^[md]?$/.test(k.a[1]||'')&&!k.a[0].startsWith(BARGAIN)&&!squadOf(c)&&!c.fx.some(f=>f.op==='mx'&&f.a[0]==='k'||f.op==='cp'&&f.a[0]==='S'&&f.a[5]==='1/1');
};

// The mana of the kicker paid n times next to an alternative cost (an additional cost is still paid, CR 118.9d), or null: kickers
// that cost something else than mana and additional costs of other names (squad, strive, replicate …) aren't supported there
function altKick(c,n){
  const kk=kickOf(c);
  if(!kk||!isKicked(c)||kickCost(kk).ex||!Number.isInteger(n)||n<1||n>(twoKicks(kk)?3:kk.a[1]==='m'?20:1))return null;
  const m=kickMana(kk,n);
  return m.x?null:m;
}

// ---- alternative costs that stay known: N:aw,COST,KIND with surge, prowl, free (freerunning), web, snk, paid. The condition is surge.
const KNOWNALT=/^(surge|prowl|free|web|snk|paid)$/;
// prw!Goblin/Rogue: a creature of one of these types (or cmd, a commander) dealt combat damage to a player under your control this turn
function prowled(p,types){
  return G.hits?.t===G.turns&&G.hits.L.some(h=>h.c===p.i&&types.split('/').some(t=>t==='cmd'?h.cmd:h.chg||(h.y||'').split(' ').includes(t)));
}
// one way to pay an alternative cost f, or null
function altPay(p,i,f,o={}){
  const [m,e]=f.a[0].split('|'),x=altExtras(p,i,f,e,o.ac);
  if(f.cnd&&!cond(f.cnd,p,i)||!x||!exOk(p,x,i.id))return null;
  // a computer player gives up a creature only for something better
  if(p.ai&&x.ret&&f.a[1]!=='snk'){const L=p.bf.filter(b=>b.id!==i.id&&fit(b,x.ret.flt,p)).map(val);if(Math.min(...L)>(card(i).cr?val(i):2))return null}
  const co=costOf(p,i,m||'0',f.a[1]==='fd');
  if(x.m)co.cost=addCost(co.cost,parseCost(x.m));
  const k=co.cost.x,most=k?Math.max(0,Math.min(maxX(p,card(i)),Math.floor((avail(p)-co.cost.g-co.cost.pips.length-co.extra)/k))):0;
  for(let n=k&&p.ai?most:0;n>=(k&&p.ai?1:0);n--){
    const pl=asDown(f,i,()=>varyPlan(p,x,o.ch,i.id,()=>planPay(p,co.cost,co.extra,n)));
    if(pl)return {pl,x:n,ex:x,...altX(f)};
  }
  return null;
}

// An alternative cost that asks for more mana than the card's own gives more in return: a computer player takes it when it can
function dearAlt(p,i,c,o){
  const own=c.c,size=k=>k.g+k.pips.length;
  for(const f of altOf(c,p,i)){
    if(!/^(surge|prowl|free|paid)$/.test(f.a[1]||''))continue;
    const k=parseCost(f.a[0].split('|')[0]||'0');
    if(!(k.x&&!own.x||size(k)>size(own)))continue;
    const r=altPay(p,i,f,{ch:o.ch});
    if(r&&(!k.x||r.x>2))return r;
  }
  return null;
}

// ---- sneak: N?snk:aw,COST|&R!ubk!1,snk. Only while blockers have been declared, for an unblocked attacker that returns to its owner's hand.
// A creature spell cast this way enters tapped and attacking what that attacker attacked.
const sneakTime=p=>!!G.cb?.blk&&G.cb.p===p.i&&G.step==='declareBlockers';
const sneakAlt=i=>i.k===HIDK?null:card(i).fx.find(f=>f.tr==='N'&&f.op==='aw'&&f.a[1]==='snk');
const sneakPay=(p,i)=>{const f=sneakAlt(i);return f&&sneakTime(p)&&!forbid(p,card(i),i)?withPay(i,()=>altPay(p,i,f)):null};
// the spell could not be cast now without it
const onlySneak=(p,i)=>!!sneakAlt(i)&&sneakTime(p)&&!card(i).inst&&!hasFlash(p,i);
function sneakIn(i,it){
  const w=it.snk;
  if(!w||!G.cb||!card(i).cr||G.players[w.def]?.dead||G.cb.atks.some(a=>a.id===i.id))return;
  i.tap=1;
  G.cb.atks.push({id:i.id,def:w.def,...(w.pw!=null&&byId(w.pw)&&{pw:w.pw})});
}
function aiSneak(p){
  for(let k=0;k<3&&sneakTime(p);k++){
    const L=G.cb.atks.map(a=>byId(a.id)).filter(i=>i?.c===p.i&&fit(i,'ubk',p)).sort((a,b)=>val(a)-val(b));
    if(!L.length)return;
    let b=null,bs=1;
    for(const h of [...p.hand,...p.cmd]){
      const pay=sneakPay(p,h);if(!pay)continue;
      const c=card(h),s=spellScore(p,h,pay.x)+(c.cr?(+c.p||0)*.4:0)-val(L[0])*.3-pow(L[0])*.4;
      if(s>bs){bs=s;b={h,pay}}
    }
    if(!b)return;
    log(p.i,`${p.name} returns ${card(L[0]).n} to hand and casts ${card(b.h).n} for its sneak cost.`,'q');
    cast(p,b.h,{pay:b.pay,x:b.pay.x,ch:{R:[L[0].id]}});
  }
}
