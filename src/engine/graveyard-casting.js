// ---------- Casting cards from a graveyard (requests 358 to 361) ----------
// N:sp,FILTER,FLAGS,|COST: you may cast a spell that fits (or play such a land) from your graveyard, once during each of your turns.
// FLAGS: s instants and sorceries as well (without it only permanent cards), * any number, a in every turn, m one spell or land of each
// permanent type, x an instant or sorcery is exiled instead of going to a graveyard. What the permanent enters with: f a finality
// counter, cN N +1/+1 counters, t tapped, l exiled whenever it would leave, 1 exiled instead of dying with 2 life (Serra Paragon).
// COST is an additional cost. S:gcs,FILTER,FLAGS,|COST gives the same permission until end of turn (p.gcs).
const PERMT=['Land','Artifact','Creature','Enchantment','Planeswalker','Battle'];
const mulLeft=(s,c)=>PERMT.filter(t=>c.t.includes(t)&&!(s.mul?.t===G.turns&&s.mul.L.includes(t)));
function gyRules(p,i){
  const c=card(i),R=[];
  const test=(s,a)=>{
    const F=a[1]||'';
    if(s&&!F.includes('a')&&G.active!==p.i||!c.perm&&!F.includes('s'))return;
    if(s&&(F.includes('m')?!mulLeft(s,c).length:!F.includes('*')&&s.spt===G.turns))return;
    const flt=dynF(a[0],p,s||{});
    if(!flt||fit(i,flt,p))R.push({s,a,F});
  };
  for(const{s,f}of stat(p,'sp'))test(s,f.a);
  for(const e of p.gcs||[])if(e.t===G.turns)test(null,e.a);
  // free of a further cost first, then the ones that aren't used up
  const rank=r=>(r.a[2]?2:0)+(r.s&&!r.F.includes('*')?1:0);
  return R.sort((a,b)=>rank(a)-rank(b));
}
const gyRef=r=>({F:r.F,...(r.s&&{s:r.s.id}),...(r.F.includes('o')&&{a:r.a[0]})});
// the permission is used: once each turn, or for one of the card's types (the player chooses which)
function useGyRule(p,i,ref){
  if(ref.F.includes('o')){const k=(p.gcs||[]).findIndex(e=>e.t===G.turns&&e.a[0]===ref.a&&e.a[1]===ref.F);if(k>=0)p.gcs.splice(k,1);return} // gcs,FILTER,o: only one spell
  const s=ref.s!=null&&withEm(p).find(x=>x.id===ref.s);
  if(!s||ref.F.includes('*'))return;
  if(!ref.F.includes('m')){s.spt=G.turns;return}
  const L=mulLeft(s,card(i)),k=L.length>1?rulePick(p,['gyType',s.id,i.id],`${card(s).n} — ${card(i).n} counts as which permanent type?`,L,0):0;
  if(s.mul?.t!==G.turns)s.mul={t:G.turns,L:[]};
  s.mul.L.push(L[k]);
}
function gyEnter(n,F){
  if(F.includes('t'))n.tap=1;
  if(F.includes('f'))rawC(n,'finality',1);
  if(F.includes('l'))n.lvx=1;
  if(F==='1')n.spx=1;
  if(F.includes('h')&&card(n).cr)n.kw=(n.kw||'')+'H'; // from the top of the library (N:tp)
  const k=/c(\d)/.exec(F);
  if(k)put(n,'p1',+k[1]);
}
// a person chooses X of a spell cast from the graveyard; q is what gyCast plans for the most mana
function askGraveX(p,i,q,ch){
  const g=gyInfo(p,i),alt=g&&g.k!=='sp'&&g.cost,co=costOf(p,castFace(i,q.gk),alt?alt.split('|')[0]||'0':null);
  if(!q.x||!q.pl||q.ex?.varied!=null||!co.cost.x)return q;
  const x=q.x-rulePick(p,['castX',i.id],`${card(i).n} — choose X`,Array.from({length:q.x+1},(_,k)=>'X = '+(q.x-k)));
  const pl=x===q.x?null:varyPlan(p,q.ex,ch,i.id,()=>planPay(p,co.cost,co.extra,x));
  return pl?{...q,pl,x}:q;
}
// two additional costs of one spell as one; false if both need the same kind of choice
function bothCosts(a,b){
  if(!a||!b)return a||b||null;
  const r={...a,fl:(a.fl||'')+(b.fl||''),life:(a.life||0)+(b.life||0)};
  for(const k in b){
    if(k==='fl'||k==='life'||!b[k])continue;
    if(!r[k])r[k]=b[k];else if(k==='disc'&&!a.dfl&&!b.dfl&&!a.drnd&&!b.drnd)r.disc+=b.disc;else return false;
  }
  return r;
}
// fg / gcp, FLAGS: k the card isn't exiled afterwards, p its costs are paid (y with mana of any type; COST more mana).
function castNow(p,i,F,cost){
  const o=F.includes('k')||card(i).perm?{nx:1}:{ex:1},n=card(i).n;
  if(!F.includes('p')){freeCast(p,i,o);return true}
  const had=i.xp;
  i.xp={p:p.i,...(F.includes('y')&&{any:1}),...(cost&&{em:cost})};
  const r=canCast(p,i,null,{x0:!p.ai});
  let x=r?.x||0,pay=r;
  if(r&&x&&card(i).c.x&&!p.ai){
    x-=rulePick(p,['castX',i.id],`${n} — choose X`,Array.from({length:x+1},(_,k)=>'X = '+(x-k)));
    const co=costOf(p,i);
    pay={...r,pl:planPay(p,co.cost,co.extra,x),x};
  }
  if(!pay?.pl&&!pay?.free){if(had)i.xp=had;else delete i.xp;log(p.i,`${n} can’t be cast.`,'q');return false}
  cast(p,i,{pay,x,...o});
  return true;
}
// a person only gets the cards offered that can be paid for
function castable(p,i,f){
  const F=f.a[3]||'';
  if(p.ai||!F.includes('p'))return true;
  const had=i.xp;
  i.xp={p:p.i,...(F.includes('y')&&{any:1}),...(f.a[4]&&{em:f.a[4]})};
  try{return !!canCast(p,i,null,{x0:1})}finally{if(had)i.xp=had;else delete i.xp}
}
// what the computer thinks of casting it now; it needn't wait for a better moment, as it would with a card in hand
const castWorth=(p,i,F)=>{
  const now=x=>Math.max(spellScore(p,i,x),['K','M','V'].some(o=>K(card(i),o).length)?.1:-1);
  if(!F.includes('p'))return now(0);
  const had=i.xp;
  i.xp={p:p.i,any:1};
  try{const r=canCast(p,i);return r?now(r.x):-1}finally{if(had)i.xp=had;else delete i.xp}
};
