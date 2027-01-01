// ---------- Costs that are keyword actions (requests 338 to 341) ----------
// In a cost string: &b!N blight N, &e!N collect evidence N, &f forage, &w!N teamwork N. extras() turns them into
// x.blight, x.evidence, x.forage and x.team. A person's choice arrives in ch.bl, ch.ev, ch.fo, ch.tw (lists of ids).
// &o!FILTER!CARDS[!o] sacrifice a permanent or discard a card (o: not the source), x.either, ch.eo (one id);
// &x!N put N cards your opponents own from exile into their owners' graveyards, x.proc, ch.px.
// Whoever chooses nothing or something that doesn't fit pays with the pick of a computer player.
const blightPool=p=>p.bf.filter(i=>card(i).cr&&!noMinus(i));
const blightLoss=(i,n)=>tou(i)-(i.dmg||0)<=n?val(i)+.1:n*.6;
const evidencePool=(p,self)=>p.gy.filter(i=>i.id!==self);
const manaSum=L=>L.reduce((n,i)=>n+card(i).cmc,0);
const powerSum=L=>L.reduce((n,i)=>n+pow(i),0);
const teamPool=p=>p.bf.filter(i=>card(i).cr&&!i.tap);
const foods=p=>PAYC&&noLifeOrSacrifice()?[]:p.bf.filter(i=>fit(i,'Food',p));
const evidenceFits=(L,n)=>manaSum(L)>=n;
const teamFits=(L,n)=>powerSum(L)>=n;
// forage: exile three cards from your graveyard or sacrifice a Food
const forageFits=(p,L)=>L.length===3&&L.every(i=>p.gy.includes(i))||L.length===1&&p.bf.includes(L[0]);
// the cards that are missed least and still add up; what turns out not to be needed stays
function fewest(L,loss,size,need){
  const got=[],sum=()=>got.reduce((n,i)=>n+size(i),0);
  for(const i of L.filter(i=>size(i)>0).sort((a,b)=>loss(a)/size(a)-loss(b)/size(b))){if(sum()>=need)break;got.push(i)}
  if(sum()<need)return null;
  for(const i of [...got].sort((a,b)=>loss(b)-loss(a)))if(sum()-size(i)>=need)got.splice(got.indexOf(i),1);
  return got;
}
const graveUse=i=>card(i).gy||card(i).gR||card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl')?3:card(i).cr?.4+val(i)*.05:.2;
const evidencePick=(p,n,self)=>n>0?fewest(evidencePool(p,self),graveUse,i=>card(i).cmc,n):[];
const teamPick=(p,n)=>n>0?fewest(teamPool(p),i=>.3+pow(i)*.4+(i.sick?0:.3),pow,n):[];
function foragePick(p,self){
  const F=foods(p),L=evidencePool(p,self).sort((a,b)=>graveUse(a)-graveUse(b)).slice(0,3);
  const cards=L.length===3&&L.every(i=>graveUse(i)<3)?L:null;
  return cards||(F.length?[F.sort((a,b)=>val(a)-val(b))[0]]:L.length===3?L:null);
}
// "sacrifice an artifact or discard a card": every permanent and card that can pay
const eitherPool=(p,x,self)=>[...p.bf.filter(i=>fit(i,x.flt,p)&&!(x.o&&i.id===self)&&!(card(i).cr&&PAYC&&noLifeOrSacrifice())),
  ...p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p)))];
const eitherLoss=(p,i)=>p.hand.includes(i)?hv(p,i):val(i)*.8;
const procPool=p=>foes(p).flatMap(q=>q.ex).filter(i=>i.fdx==null&&i.k!==HIDK);
// a card that isn't waiting for anything first, then what its owner needs least in the graveyard
const procPick=(p,n)=>procPool(p).sort((a,b)=>graveUse(a)-graveUse(b)).slice(0,n);
const keywordCost=x=>!!(x.either||x.proc||x.blight||x.evidence!=null||x.forage||x.team!=null);
function keywordCostOk(p,x,self){
  return !(x.either&&!eitherPool(p,x.either,self).length||x.proc&&procPool(p).length<x.proc||x.blight&&!blightPool(p).length||x.evidence!=null&&!evidenceFits(evidencePool(p,self),x.evidence)||
    x.forage&&!foods(p).length&&evidencePool(p,self).length<3||x.team!=null&&!teamFits(teamPool(p).filter(i=>pow(i)>0),x.team));
}
// how much a computer player minds the cost
function keywordCostWorth(p,x,self){
  let n=0;
  if(x.blight){const L=blightPool(p).map(i=>blightLoss(i,x.blight));n+=L.length?Math.min(...L):9}
  if(x.evidence!=null)n+=(evidencePick(p,x.evidence,self)||[]).reduce((s,i)=>s+graveUse(i)*.4,0);
  if(x.either)n+=1+Math.min(9,...eitherPool(p,x.either,self).map(i=>eitherLoss(p,i)));
  if(x.worn)n+=wornCostWorth(x,self);
  if(x.proc)n+=.1;
  if(x.forage)n+=(foragePick(p,self)||[]).reduce((s,i)=>s+(p.gy.includes(i)?graveUse(i)*.4:.8),0);
  if(x.team!=null)n+=(teamPick(p,x.team)||[]).reduce((s,i)=>s+.2+pow(i)*(G.active===p.i&&!i.sick&&G.step==='precombatMain'?.4:.2),0);
  return n;
}
function payKeywordCosts(p,x,self,ch,r){
  const chosen=(ids,pool)=>ids?.length&&new Set(ids).size===ids.length&&ids.every(id=>pool.some(i=>i.id===id))?ids.map(id=>pool.find(i=>i.id===id)):null;
  const names=L=>group(L.map(i=>card(i).n)),who=vai(p)?p.name:'You',s=vai(p)?'s':'';
  const exile=L=>{(r.dc??=[]).push(...L.map(info));together(()=>{for(const i of L)move(i,'ex',{force:1})})};
  if(x.blight){
    const L=blightPool(p),t=chosen(ch.bl,L)?.[0]||L.sort((a,b)=>blightLoss(a,x.blight)-blightLoss(b,x.blight))[0];
    if(t){log(p.i,`${who} blight${s} ${x.blight}: ${card(t).n}.`,'q');put(t,'m1',x.blight)}
  }
  if(x.evidence!=null){
    const pool=evidencePool(p,self),own=chosen(ch.ev,pool),L=own&&evidenceFits(own,x.evidence)?own:evidencePick(p,x.evidence,self)||[];
    log(p.i,`${who} collect${s} evidence ${x.evidence}: ${L.length?names(L):'no cards'}.`,'q');
    exile(L);
    evp('evd',p);
  }
  if(x.either){
    const pool=eitherPool(p,x.either,self),i=chosen(ch.eo,pool)?.[0]||pool.sort((a,b)=>eitherLoss(p,a)-eitherLoss(p,b))[0];
    if(i&&p.hand.includes(i)){(r.dc??=[]).push({...info(i),k:i.k});log(p.i,`${card(i).n} is discarded.`,'q');move(i,'gy')}
    else if(i){log(p.i,`${card(i).n} is sacrificed.`,'q');r.sac=sacr(i)}
  }
  if(x.proc){
    const own=chosen(ch.px,procPool(p)),L=own?.length===x.proc?own:procPick(p,x.proc);
    log(p.i,`${who} put${s} ${names(L)} from exile into the graveyard.`,'q');
    together(()=>{for(const i of L)move(i,'gy')});
  }
  if(x.forage){
    const pool=[...foods(p),...evidencePool(p,self)],own=chosen(ch.fo,pool),L=own&&forageFits(p,own)?own:foragePick(p,self)||[];
    if(L.length){
      log(p.i,`${who} forage${s}: ${names(L)}.`,'q');
      if(p.bf.includes(L[0]))r.sac=sacr(L[0]);else exile(L);
      evp('frg',p);
    }
  }
  if(x.team!=null){
    const own=chosen(ch.tw,teamPool(p)),L=own&&teamFits(own,x.team)?own:teamPick(p,x.team)||[];
    for(const i of L)i.tap=1;
    if(L.length)log(p.i,`${who} tap${s} ${names(L)} for teamwork.`,'q');
    tapMany(L);
  }
}
// Creatures tapped for teamwork can't be tapped for mana as well: plan the mana without them.
function withTeam(p,x,ids,plan){
  if(x?.team==null)return plan();
  const pool=teamPool(p),own=(ids||[]).map(id=>pool.find(i=>i.id===id)).filter(Boolean),L=own.length&&teamFits(own,x.team)?own:teamPick(p,x.team);
  if(!L)return null;
  for(const i of L)i.tap=1;
  try{return plan()}finally{for(const i of L)i.tap=0}
}
