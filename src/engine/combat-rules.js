// Who has to attack or block, who can't, and what it costs (requests 448 to 455)
/* N:atd,COND: ~ can't attack a player unless COND holds for that player ("unless defending player controls an Island").
   N:bld,COND: ~ can't block unless COND holds for the attacking player. N:ubd,COND: ~ can't be blocked as long as COND holds for
   the defending player. COND is read with that player as "you"; more.FILTER: you control more FILTER than that player. */
const rivalHolds=(c,Q,i)=>{
  if(c.startsWith('mk.'))return(marks(Q)[c.slice(3)]||0)>0; // that player has such a counter
  if(!c.startsWith('more.'))return cond(c,Q,i,{});
  const F=c.slice(5),P=G.players[i.c],n=q=>q.bf.filter(x=>fit(x,F,q)).length;
  return n(P)>n(Q);
};
const ruleOf=(i,op)=>card(i).fx.filter(f=>f.tr==='N'&&f.op===op&&(!f.cnd||cond(f.cnd,G.players[i.c],i)));
const mayAttackSeat=(i,d)=>!card(i).cbR||ruleOf(i,'atd').every(f=>(d!=null?[G.players[d]]:foes(G.players[i.c])).some(Q=>Q&&!Q.dead&&rivalHolds(f.a[0],Q,i)));
const seatRulesBlock=(b,a)=>!!card(b).cbR&&ruleOf(b,'bld').some(f=>!rivalHolds(f.a[0],G.players[a.c],b))||!!card(a).cbR&&ruleOf(a,'ubd').some(f=>rivalHolds(f.a[0],G.players[b.c],a));
// how many creatures have to block A together; N:mnb,N: can't be blocked except by N or more creatures
const minBlk=A=>Math.max(has(A,'3')?3:has(A,'M')?2:1,...(card(A).cbR?ruleOf(A,'mnb').map(f=>+f.a[0]||1):[]));
// N:mbg,N,FILTER: creatures you control can block N more creatures each combat; N:mbg,N,E: the attached creature
const moreBlocks=i=>{
  let n=0;
  for(const s of withEm(G.players[i.c]))if(card(s).mbG)for(const {f} of ruleOf(s,'mbg').map(f=>({f})))if(f.a[1]!=='E'&&(!f.a[1]||fit(i,f.a[1],G.players[i.c])))n+=num(f.a[0],G.players[s.c],s)||0;
  for(const s of atts(i))if(card(s).mbG)for(const f of ruleOf(s,'mbg'))if(f.a[1]==='E')n+=num(f.a[0],G.players[s.c],s)||0;
  return n;
};
// "creatures can't attack this turn": also those that enter later
// N:nao,FILTER,SIDE: these creatures can't attack; FILTER may hold an amount (Creature.pw#hn+1)
let NAc=null;
const attackBan=i=>{
  const k=bfKey();
  if(NAc?.g!==G||NAc.k!==k)NAc={g:G,k,L:all().filter(s=>card(s).naG)};
  return NAc.L.some(s=>ruleOf(s,'nao').some(f=>(!f.a[1]||(f.a[1]==='Y')===(i.c===s.c))&&fit(i,dynF(f.a[0],G.players[s.c],s),G.players[s.c])))||turnBan(i);
};
const turnBan=i=>!!G.nar?.some(r=>r.t===G.turns&&(r.q==null||i.c===r.q)&&r.x!==i.id&&(!r.f||fit(i,r.f,G.players[r.c])));

/* Costs to attack that aren't mana. N:atcs,ACT!FILTER!N[,WHO[,SIDE]]: ACT S sacrifice, R return to hand, T tap (not an attacker).
   Without WHO the cost is for ~ itself, otherwise for each attacking creature that fits WHO. Paid by its controller. */
function attackCosts(i){
  const L=[];
  for(const s of all())if(card(s).cbR)for(const f of ruleOf(s,'atcs'))if(f.a[1]?fit(i,f.a[1],G.players[s.c])&&(!f.a[2]||(f.a[2]==='Y')===(i.c===s.c)):s.id===i.id){
    const [act,flt,n]=f.a[0].split('!');
    L.push({act,flt,n:+n||1});
  }
  return L;
}
const costPool=(p,x,i,atks)=>p.bf.filter(b=>b.id!==i.id&&fit(b,x.flt,p)&&(x.act!=='T'||!b.tap&&!atks.some(a=>a.id===b.id)));
// a computer only attacks for such a cost if it can spare the permanents
const attackCostOk=i=>{
  const L=attackCosts(i),p=G.players[i.c];
  return L.every(x=>{const n=costPool(p,x,i,[]).length;return n>=x.n&&(!p.ai||(x.act==='T'?pow(i)>=3:x.act==='R'?pow(i)>=4:n-x.n>=5&&pow(i)>=3))});
};
function payAttackCosts(p,atks){
  const out=[];
  for(const a of atks){
    const i=byId(a.id),L=i?attackCosts(i):[];
    if(!i)continue;
    let ok=true;
    const used=[];
    for(const x of L){
      for(let k=0;k<x.n&&ok;k++){
        const C=costPool(p,x,i,atks).filter(b=>!used.some(u=>u.b===b)).sort((u,v)=>val(u)-val(v));
        if(C.length<x.n-k){ok=false;break}
        const verb=x.act==='S'?'sacrifice':x.act==='R'?'return to hand':'tap';
        const pick=rulePick(p,['attackCost',i.id,used.length],`${card(i).n} can only attack if you ${verb} ${x.n>1?`${x.n} permanents (${k+1} of ${x.n})`:'a permanent'}. Which one?`,[...C.map(b=>card(b).n),'It stays home'],0,null,[...C.map(cardChoice),null]);
        if(!C[pick]){ok=false;break}
        used.push({b:C[pick],act:x.act});
      }
    }
    if(!ok){if(L.length)log(p.i,`${card(i).n} stays home: the cost to attack isn’t paid.`,'q');continue}
    for(const {b,act} of used){
      log(p.i,`${vai(p)?p.name+' ':'You '}${act==='S'?'sacrifice':act==='R'?'return':'tap'}${vai(p)?'s':''} ${card(b).n} so that ${card(i).n} can attack.`,'q');
      if(act==='S')sacr(b);else if(act==='R')move(b,'hand');else tapAll([b]);
    }
    out.push(a);
  }
  return out.filter(a=>byId(a.id));
}
// N:atw,N,FILTER: can't attack unless N other creatures that fit attack, too; N:blw for blocks. '>': with greater power.
const company=(i,f,L)=>L.filter(x=>x.id!==i.id&&(f.a[1]==='>'?pow(x)>pow(i):!f.a[1]||fit(x,f.a[1],G.players[i.c]))).length>=(+f.a[0]||1);
function inCompany(L,op){
  for(let n=-1;n!==L.length;){n=L.length;L=L.filter(i=>!card(i).cbR||ruleOf(i,op).every(f=>company(i,f,L)))}
  return L;
}

/* N:tdm,FILTER,SIDE: these creatures assign combat damage equal to their toughness (request 448). FILTER S this creature,
   E the attached one; SIDE A everybody's, otherwise yours. cbt with t: this turn. */
let TDc=null;
function hitsWithToughness(i){
  if(i.tdm===G.turns)return true;
  const k=bfKey();
  if(TDc?.g!==G||TDc.k!==k)TDc={g:G,k,L:all().filter(s=>card(s).tdG)};
  for(const s of TDc.L)for(const f of ruleOf(s,'tdm')){
    const F=f.a[0];
    if(F==='S'?s.id===i.id:F==='E'?s.at===i.id:(f.a[1]==='A'||i.c===s.c)&&(!F||fit(i,F,G.players[s.c])))return true;
  }
  return false;
}

/* Goad that lasts. i.gdp: [{p,s}] for good, or while p controls the permanent s. N:gds,FILTER,SIDE,o: a static rule. */
let GDSc=null;
const goadRules=()=>{const k=bfKey();if(GDSc?.g!==G||GDSc.k!==k)GDSc={g:G,k,L:all().filter(s=>card(s).gdS)};return GDSc.L};
function lastingGoaders(i){
  const L=(i.gdp||[]).filter(e=>e.s==null||byId(e.s)?.c===e.p).map(e=>e.p);
  for(const s of goadRules())for(const f of ruleOf(s,'gds'))
    if(!(f.a[2]==='o'&&s.id===i.id)&&(f.a[1]==='A'||(f.a[1]==='Y')===(i.c===s.c))&&(!f.a[0]||fit(i,f.a[0].startsWith('<')?'Creature':f.a[0],G.players[s.c]))&&(f.a[0]?.[0]!=='<'||pow(i)<pow(s)))L.push(s.c);
  return L;
}
function goadFor(i,p,src,how){
  if(how==='P')(i.gdp??=[]).push({p});
  else if(how==='s')(i.gdp??=[]).push({p,s:src.id});
  else goad(i,p);
}

/* The creatures p has to attack with. Nobody has to pay for an attack (CR 508.1d). A: the attack as chosen so far.
   The answer is what is wrong, or ''. */
function attackDuty(p,A){
  const F=foes(p);
  let AE,D;
  for(const i of p.bf){
    if(!card(i).cr||!mustAtk(i)||!canAtk(i)||has(i,'J')&&!p.bf.some(x=>x!==i&&canAtk(x))||card(i).cbR&&ruleOf(i,'atw').length||attackCosts(i).length)continue;
    AE??=atxE();D??={};
    const free=q=>darf(i,q.i)&&!atxOf(i,q.i,AE,D).cmc,to=goadDefs(i,F).filter(free).map(q=>q.i),a=A.find(x=>x.id===i.id);
    const strict=goaders(i).length>0||i.mst?.t===G.turns;
    if(!to.length){if(strict||a||!F.some(free))continue}
    const word=goaders(i).length?'is goaded and ':'';
    if(!a)return`${card(i).n} ${word}must attack this combat.`;
    if(strict&&(!to.includes(a.def)||a.pw!=null))return`${card(i).n} ${word}must attack ${to.map(k=>G.players[k].name).join(' or ')}.`;
  }
  return'';
}

// "blocks if able" (kw l): a creature that blocks nothing yet gets an attacker it can block
function dutyBlocks(bl,on){
  let AE;
  for(const a0 of new Set(G.cb.atks.map(a=>a.def)))for(const b of G.players[a0]?.bf||[]){
    if(!card(b).cr||b.tap||!has(b,'l')||on(b)!=null||blockersLeft()<1)continue;
    AE??=atxE(1);
    if(atxOf(b,null,AE).cmc)continue;
    const L=G.cb.atks.filter(a=>a.def===a0).map(a=>byId(a.id)).filter(A=>A&&canBlock(b,A)&&(bl[A.id]?.length||0)+1>=minBlk(A)&&!(has(A,'O')&&bl[A.id]?.length));
    const worth=A=>(pow(b)>=tou(A)?val(A):0)-(pow(A)>=tou(b)?val(b):0)+pow(A)*.1,A=L.sort((x,y)=>worth(y)-worth(x))[0];
    if(!A)continue;
    (bl[A.id]??=[]).push(b.id);
    log(b.c,`${card(b).n} has to block ${card(A).n}.`,'q');
  }
}

/* cbt,HOW,WHO,FILTER,SIDE,MAX,TO: an order for this turn (with yn: until your next turn).
   HOW, one or more of: a attacks if able, b blocks if able, A can't attack, B can't block, u can't be blocked, k must be blocked,
   d can attack as though it had no defender, o can't be blocked by more than one creature, t deals combat damage with its toughness, m blocks one more, M blocks any number.
   WHO: T target, A all that are there now, S ~, Z the earlier target, J the trigger's creature, K the tokens just made, G those goaded by the effect, H attached,
   R a rule for the whole turn (A and B only; FILTER notZ: all but the earlier target). SIDE: Y yours, O opponents', D the defending player's, Z the other ones of Z's controller, U the player named before.
   MAX: up to so many targets, * any number. TO (with a): Y attacks you, U the player named before, R an opponent at random. */
const ORDER_KW={a:'A',b:'l',A:'7',B:'j',u:'0',k:'k',d:'a',o:'O'};
const orderSide=(p,f,i,it)=>{const s=f.a[3]||'';return!s||(s==='Y'?i.c===p.i:s==='O'?i.c!==p.i:s==='D'?i.c===(it?.def??G.cb?.atks[0]?.def):s==='Z'?i.c===cxo(it).tg?.c&&i.id!==cxo(it).tg?.id:i.c===(cxo(it).tp??-1))};
const orderFits=(p,f,i,it)=>card(i).cr&&orderSide(p,f,i,it)&&(!f.a[2]||fit(i,dynF(f.a[2],p,it),p));
const orderGood=f=>/[ukdomMt]/.test(f.a[0])&&!/[AB]/.test(f.a[0]);
function orderAim(p,f,it){
  const n=f.a[4]?f.a[4]==='*'?99:numAI(f.a[4],p,it)??1:1,good=orderGood(f),L=all().filter(i=>orderFits(p,f,i,it)&&i.id!==(f.oth?it?.id:null)&&(i.c===p.i||!has(i,'X'))&&!prot(i,{...it,p:p.i}));
  const w=i=>orderWorth(p,f,i);
  const R=L.filter(i=>w(i)>0).sort((x,y)=>w(y)-w(x)).slice(0,n);
  return R.length||f.a[4]||!L.length?R:[L.sort((x,y)=>w(y)-w(x))[0]];
}
function orderWorth(p,f,i){
  const mine=i.c===p.i,how=f.a[0],turn=G.active===p.i&&G.step!=='postcombatMain',can=p.bf.some(x=>x!==i&&canAtk(x)&&!x.tap);
  let v=0;
  for(const h of how)v+=h==='u'?(mine&&turn&&(canAtk(i)||i.tap&&G.cb)&&!has(i,'0')?.4+pow(i)*.5:mine?.05:-pow(i)*.3)
    :h==='B'?(mine?-.6:turn&&can&&!i.tap&&!has(i,'j')?.8+pow(i)*.12:.05)
    :h==='A'?(mine?-pow(i)*.3:.1+pow(i)*.15)
    :h==='b'?(mine?-.3:turn&&!i.tap?.5+.1*val(i):.05)
    :h==='a'?(mine?-.5:G.active===i.c&&!G.cb?.4+pow(i)*.05:.05)
    :h==='d'?(mine&&turn&&has(i,'d')&&!i.sick&&!i.tap?pow(i)*.5:0)
    :h==='t'?(mine&&tou(i)>pow(i)&&(turn||G.cb)?(tou(i)-pow(i))*.4:0)
    :h==='k'?(mine?.3:0):mine?.2:-.2;
  return v;
}
const orderValue=(p,f,it)=>{
  const w=f.a[1];
  if(w==='R')return f.a[0]==='B'?(G.active===p.i&&p.bf.some(canAtk)&&!G.cb?2:.1):G.active!==p.i&&!G.cb?1.5:.1;
  if(w==='T')return orderAim(p,f,it).reduce((s,i)=>s+Math.max(0,orderWorth(p,f,i)),0);
  if(w==='A')return all().filter(i=>orderFits(p,f,i,it)).reduce((s,i)=>s+orderWorth(p,f,i),0)*.6;
  const i=w==='S'?byId(it?.id):null;
  return i?orderWorth(p,f,i):.4;
};
const orderWords=(f,n=1)=>{
  const s=n===1?'s':'',W={a:`attack${s} ${f.a[5]==='Y'?'you ':f.a[5]==='U'?'that player ':f.a[5]==='R'?'a random opponent ':''}this turn if able`,b:`block${s} this turn if able`,A:'can’t attack this turn',B:'can’t block this turn',u:'can’t be blocked this turn',k:'must be blocked this turn if able',d:'can attack this turn as though it didn’t have defender',o:'can’t be blocked by more than one creature this turn',t:`assign${s} combat damage equal to ${n===1?'its':'their'} toughness this turn`,m:'can block an additional creature this turn',M:'can block any number of creatures this turn'};
  if(f.a[0]==='AB')return'can’t attack or block this turn';
  if(f.a[0]==='ab')return`attack${s} or block${s} this turn if able`;
  return[...f.a[0]].map(h=>W[h]).join(' and ');
};
function combatOrder(f,p,t,src,X,it,sn){
  const [how,who,flt,,,to]=f.a;
  if(who==='R'){
    const q=f.a[3]==='U'?X.tp??-1:null,side=f.a[3]==='Y'||f.a[3]==='O'?f.a[3]:'';
    const oth=flt==='notZ',F=oth?'':flt||'';
    if(how.includes('A')){
      const seats=side?G.players.filter(x=>(side==='Y')===(x.i===p.i)).map(x=>x.i):[q];
      for(const s of seats)(G.nar??=[]).push({t:G.turns,c:p.i,f:F,...(s!=null&&{q:s}),...(oth&&X.tg&&{x:X.tg.id})});
      G.nar=G.nar.filter(r=>r.t===G.turns);
    }
    if(how.includes('B'))(G.nbr??=[]).push({t:G.turns,c:p.i,s:src.id,b:F,a:'',...(side&&{bs:side}),...(q!=null&&{q})});
    log(p.i,`${sn}: ${F?kindTxt(F):oth?'other creatures':'creatures'}${side==='O'?' your opponents control':q!=null?` ${G.players[q]?.name} controls`:''} ${orderWords(f,2)}.`);
    return;
  }
  let L=who==='T'?(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&orderFits(p,f,i,it)):who==='A'?all().filter(i=>orderFits(p,f,i,it)&&!(f.a[6]==='o'&&i.id===src.id))
    :who==='K'?(X.made||[]).map(byId):who==='G'?(X.gdl||[]).map(byId):[byId(who==='S'?src.id:who==='J'?it?.subj?.id:who==='H'?(byId(src.id)||src).at:X.tg?.id)];
  L=L.filter(i=>i&&card(i).cr);
  if(who==='T'&&L.length)X.tg=info(L[0]);
  if(!L.length)return;
  const keys=[...how].map(h=>ORDER_KW[h]||'').join(''),F=foes(p),def=to==='Y'?p.i:to==='U'?X.tp:to==='R'?F[Math.floor(rnd()*F.length)]?.i:null;
  for(const i of L){
    if(def!=null&&def!==i.c)i.mst={t:G.turns,d:def};
    grantUntilCleanup(i,def!=null?keys.replace('A',''):keys);
    if(how.includes('t'))i.tdm=G.turns;
    if(/[mM]/.test(how))i.mbt={t:G.turns,n:(i.mbt?.t===G.turns?i.mbt.n:0)+(how.includes('M')?99:1)};
  }
  const txt=orderWords(f,L.length).replace('you ',`${p.name} `);
  log(p.i,`${group(L.map(i=>card(i).n))} ${LASTING==null?txt:txt.replace('this turn',lastingEnd())}${to==='R'&&def!=null?` (${G.players[def].name})`:''}.`,L.some(i=>i.c===HU)&&p.i!==HU&&!orderGood(f)?'bad':'q');
}
/* oac,WHO,WHAT: each of these players chooses a creature they control. WHAT: o their other creatures can't block this turn,
   g it is tapped and goaded, b it blocks ~ this turn if able (an untapped one). */
function ownChoice(f,p,src,X,it,sn){
  const [who,what]=f.a;
  for(const q of whoP(who,p,f,it)){
    const L=q.bf.filter(i=>card(i).cr&&(what!=='b'||!i.tap)).sort((x,y)=>val(x)-val(y));
    if(!L.length)continue;
    const best=what==='o'?L.length-1:0,i=L[rulePick(q,['oac',src.id,it?.g,q.i],`${sn}: choose a creature you control`,L.map(x=>card(x).n),best,null,L.map(cardChoice))];
    log(q.i,`${vai(q)?q.name+' chooses':'You choose'} ${card(i).n}.`,'q');
    if(what==='o')for(const x of q.bf)if(x!==i&&card(x).cr)grantUntilCleanup(x,'j');
    if(what==='g'){if(!i.tap)tapAll([i]);goad(i,p.i)}
    if(what==='b'){i.mbk={t:G.turns,id:src.id}}
    X.tg=info(i);
  }
}
