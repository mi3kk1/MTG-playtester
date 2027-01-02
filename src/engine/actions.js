// ---------- Simple AI ----------
function aiInstants(ev,i){
  const ctrl=i?i.c:G.active;
  const only=ev==='perm'?x=>x===i:ev==='atk'?x=>G.cb?.atks.some(a=>a.id===x.id):null;
  for(let k=1;k<G.players.length;k++){
    const q=G.players[(ctrl+k)%G.players.length];if(!q.ai||q.dead||q.i===ctrl)continue;if(smart(q)){if(kiInstants(ev,i,q))return true;continue}
    for(const h of[...q.hand]){const c=card(h);if(!c.inst||K(c,'C').length)continue;
      const f=c.fx.find(f=>f.op==='K'&&f.tr==='S');if(!f)continue;
      const pay=canCast(q,h);if(!pay)continue;
      const t=bestTarget(q,f,{x:pay.x},only);if(!t)continue;
      const atkMe=ev==='atk'&&G.cb.atks.some(a=>a.id===t.i.id&&a.def===q.i);
      const thr=THR[G.opts.lvl]-.3-(ev==='end'?.9:0)-(atkMe?1:0);
      if(t.s<thr||rnd()>.8)continue;
      cast(q,h,{pay,x:pay.x,fx:[{...f,tg:t.i.id},...c.fx.filter(g=>g!==f&&g.tr==='S'&&!g.m&&g.op!=='K')]});return true}
  }
  if(ev==='end'){const q=G.players[(G.active+1)%G.players.length];if(q.ai&&!q.dead&&!smart(q))for(const h of[...q.hand]){const c=card(h);
    if((c.inst||(c.cr&&c.kw.includes('f')))&&!K(c,'C').length&&!K(c,'K').length&&(K(c,'D').length||c.cr)){const pay=canCast(q,h);if(pay){cast(q,h,{pay,x:pay.x});return true}}}}
  return false;
}
function bestLand(p,L){
  L=L.filter(i=>!entryShort(p,i));
  const have=p.bf.filter(i=>card(i).mana).map(i=>card(i).mana.c).join(''),need={};
  for(const h of[...p.hand,...p.cmd])for(const s of card(h).c.pips)for(const x of s)need[x]=(need[x]||0)+1;
  const sc=i=>{const c=card(i),m=c.mana?.c||'';let s=c.mana?1:.5;for(const x of m)s+=(need[x]?1:0)*(have.includes(x)?.4:3);if(c.kw.includes('t'))s+=G.round<3?.5:-.6;return s+c.fx.length*.1};
  return [...L].sort((a,b)=>sc(b)-sc(a))[0];
}
function playLand(p,i,f,pay){
  p.land++;if(i.xp?.one!=null)clearOne(i.xp.one);const gl=p.gy.includes(i)&&gyLand(p,i)===2&&gyRules(p,i)[0];if(gl)useGyRule(p,i,gyRef(gl));const tl=p.lib[0]===i?useTop(p,i):'',lk=[i.xl,i.xlo],n=move(i,'bf',f?{f:1,pay,c:p.i}:{pay,c:p.i});if(!n){G.plg=0;log(p.i,`${card(i).n} doesn't enter.`,'q');return}if(gl)gyEnter(n,gl.F);if(tl)gyEnter(n,tl);if(n.ff==='ex')playedFromExile(p,n,lk);G.plg=1;log(p.i,`${vai(p)?p.name+' plays':'You play'} ${card(n).n}.`,'q');
  const fe=card(n).fx.find(f=>f.tr[0]==='a'&&/T.*s/.test(f.tr)&&f.op==='R'&&f.a[1]==='b');
  if(p.ai&&fe&&!card(n).mana){const L=p.lib.filter(x=>card(x).land&&fit(x,fe.a[2]||'Basic',p));if(!searchRule(p)){const b=bestLand(p,L);move(n,'gy');searched(p);if(b){if(/p1/.test(fe.tr))hurt(p,1,card(n).n);const r=move(b,'bf',{tap:fe.a[3]==='u'?0:1});etb(r)}shuffle(p.lib);G.plg=0;return}}
  etb(n);G.plg=0;
}
const ncol=p=>new Set([...p.cmd,...p.bf,...p.gy,...p.ex,...p.hand].filter(c=>c.cmd).flatMap(c=>[...(dbk(c.k)?.ci||card(c).col)])).size||1;
// "Any player may activate this ability" (?any): what p may use on the other players' permanents. "You" in such an ability is who activates it.
const anyAb=f=>!!f.cnd&&f.cnd.split('&').includes('any');
let OPc=null;
function openAb(p){
  const k=bfKey();
  if(OPc?.g!==G||OPc.k!==k)OPc={g:G,k,L:all().filter(i=>card(i).fx.some(anyAb))};
  return OPc.L.filter(i=>i.c!==p.i);
}
// the abilities of a permanent that p may activate
const abilsFor=(p,i)=>i.c===p.i?abils(i):abils(i).filter(anyAb);
// what only changes the permanent itself: a simple computer player leaves that alone on someone else's permanent
const selfOnly=f=>['b','i','rmc','qc','dss'].includes(f.op)||f.op==='P'&&f.a[1]==='S'||f.op==='lkw'&&f.a[1]==='S'||f.op==='dpw'&&f.a[0]==='S'||f.op==='lab'&&f.a[0]==='S';
// makes the permanent itself better: a computer player never pays for that on someone else's
const giftOnly=f=>f.op==='P'&&f.a[1]==='S'||f.op==='b'&&f.a[0][0]!=='-'||f.op==='dpw'&&f.a[0]==='S';
// turning a face-down permanent up is a special action: it doesn't use the stack and nobody can respond (CR 116.2b)
const isUp=f=>f.op==='fu';
function abil(p,i,f,o={}){if(f.op==='fu'&&staysDown(i)||splitSecondActive()&&!manaActivation(f)&&f.op!=='fu')return null;if(gyShort(p,i,card(i).fx.find(g=>g.tr===f.tr)||f,{id:i.id,x:o.x}))return null;return withPay({f,ab:f.op==='fu'?{...i,fu:f.a[0]==='d'||f.a[0]==='m'&&i.mf==='c'?2:1}:f.op==='ulk'?{...i,ulk:1}:i},()=>abil1(p,i,f,o))} // restricted mana (mrs) knows it pays for an ability of i
// N:limit,<activation>,twice|exhaust|power. The receipt belongs to this object.
function activationLimit(i,f){
  return card(i).fx.find(r=>r.tr==='N'&&r.op==='limit'&&r.a[0]===f.tr)?.a[1];
}
function powerCost(cost,printed){
  const pips=[...cost.pips];
  for(const pip of printed.pips){const j=pips.indexOf(pip);if(j>=0)pips.splice(j,1)}
  const g=Math.max(0,cost.g-printed.g);
  return {...cost,pips,g,cmc:g+pips.length};
}
// The mana value a computer player names for "destroy each … with mana value X".
function sweepX(p,i,f,most){
  let best=0,score=0;
  for(let x=0;x<=Math.min(most,20);x++){const s=wipeDelta(p,f,{id:i.id,x});if(s>score){score=s;best=x}}
  return best;
}
// is X chosen for this ability: in its mana cost, or as a number of counters to remove?
const asksX=f=>!VARYC.test(f.tr)&&(f.tr==='L-X'||/^[aq][^|]*X/.test(f.tr)||/^[aq].*&[CE]!X/.test(f.tr));
// "{X}, exile a card with mana value X from your graveyard": the mana value of the best card p can pay for
function gyardX(p,flt,cost){
  const c=parseCost(cost),most=(avail(p)-c.cmc)/(c.x||1);
  return p.gy.filter(i=>fit(i,flt.replace('.eq#x',''),p)&&card(i).cmc<=most).sort((x,y)=>val(y)-val(x)).map(i=>card(i).cmc)[0]??0;
}
// how many stored counters buy a spell in hand that p can't pay for yet (null: none)
function storedX(p,f,i,most,fee){
  if(f.op!=='M')return most||null;
  const extra=x=>(num(f.a[1],p,{id:i.id,x})||0)-fee,pool=p.pool;
  let best=null,top=0;
  for(const h of [...p.hand,...p.cmd]){
    const c=card(h);
    if(c.land||c.c.x||c.cmc<=top||canCast(p,h))continue;
    for(let x=0;x<=most;x++){
      if(extra(x)<1)continue;
      p.pool={...pool,[f.a[0]]:(pool[f.a[0]]||0)+extra(x)};
      if(canCast(p,h)){best=x;top=c.cmc;break}
    }
    p.pool=pool;
  }
  return best;
}
// "−X" of a planeswalker: a person names X, a computer player takes the X that is worth more than the loyalty it costs
function loyaltyX(p,i,f,o){
  if(o.x!=null)return o.x;
  if(!p.ai)return i.loy||0;
  let best=0,top=0;
  for(let x=1;x<=(i.loy||0)&&x<=20;x++){
    const s=fxScore(p,f,{...i,x})-x*.5-(x===i.loy?2:0);
    if(s>top+1e-9){best=x;top=s}
  }
  return best;
}
// Loyalty abilities, equip and reconfigure: only in your own main phase with an empty stack (CR 606.3, 702.6a). N:ist,q (equip) or
// N:ist,L (planeswalkers; L,S: only this one) allows them at any time. Level up, outlast, scavenge and others carry ?srs in the data.
const sorceryTimed=f=>f.tr[0]==='L'||f.tr[0]==='q';
const instantUse=(p,i,f)=>stat(p,'ist').some(({s,f:g})=>g.a[0]===f.tr[0]&&(g.a[1]!=='S'||s.id===i.id));
// loyalty abilities of a planeswalker: once each turn, twice with N:loy2 (Oath of Teferi), once more after The Chain Veil (op clv)
const loyaltyUses=(p,i)=>(stat(p,'loy2').length?2:1)+(p.lux?.t===G.turns?p.lux.n:0);
function abil1(p,i,f,o={}){
  if(sorceryTimed(f)&&!cond('srs',p,i)&&!instantUse(p,i,f))return null;
  const limit=activationLimit(i,f),used=i.activationUses?.[f.tr];
  if(limit&&used&&(limit!=='twice'||used.turn===G.turns&&used.n>=2))return null;
  if(f.op==='divide'&&f.a[2]==='c'&&!all().some(t=>divideLegal(p,i,t,'c',sourceFilter(f.a[3],i.id))))return null;
  if(f.tr[0]==='g'&&!p.gy.includes(i))return null;
  if(f.op==='C'&&!f.m&&!G.stack.some(s=>ctrOk(f,s,p,i.id)))return null; // no target: nothing may be paid
  if(f.tr[0]==='L'){if(i.nax===G.turns)return null;if(i.lu===G.turns&&(i.lun||1)>=loyaltyUses(p,i)||alive().some(q=>stat(q,'nolo').length))return null;const k=f.tr.slice(1).replace(/[a-z]$/,''),d=k[1]==='X'?0:+k;
    if(k==='-X'){const x=loyaltyX(p,i,f,o);return Number.isInteger(x)&&x>=0&&x<=(i.loy||0)?{loy:0-x,x}:null}
    if(i.loy+d<0)return null;return{loy:d}}
  if(!/^[aqg]/.test(f.tr))return null;if(f.op!=='fu'&&(locked(i,'x')||f.op!=='M'&&locked(i,'m')))return null;
  if(f.cnd&&f.cnd[0]!=='>'&&!f.cnd.split('&').every(x=>/^o1(!|$)/.test(x)?i[onceKey(x.split('!')[1])]!==G.turns:cond(x,p,i)))return null; // o1 is only looked at here; it is used up when the ability is put on the stack
  const [cs,e0]=f.tr.slice(1).split('|'),e=(e0||'').replace('pC','p'+ncol(p));let x=extras(e);if(x.gyx?.flt?.includes('.eq#x')){o={...o,x:o.x??gyardX(p,x.gyx.flt,cs)};x={...x,gyx:{...x.gyx,flt:x.gyx.flt.replace('#x',o.x)}}}const fl=x.fl;if(fl.includes('x')&&p.ai)return null;if(fl.includes('b')&&(i.atk!==G.turns||i.used))return null;if(fl.includes('m')&&!(p.spd>=4))return null;{const v=fl.match(/v(\d)/);if(v&&(i.lv||1)!==+v[1])return null}
  if(fl.includes('T')&&(i.tap||(card(i).cr&&i.sick&&!tapReady(i))))return null;
  {const q=fl.match(/[qQ](\d+)/);if(q&&!((i.qc||0)>=+q[1]))return null}if(f.op==='sdl'&&(i.sad===G.turns||G.active!==p.i))return null;if(f.op==='cw'||f.op==='sdl'){if(i.ac&&f.op==='cw')return null;const C=crew(p,i,+f.a[0]);if(!C)return null;return{pl:planPay(p,parseCost(cs)),cw:C}}
  if(p.ai&&!limit&&!fl.includes('v')&&(i.used||0)>=(x.sac?3:1))return null;
  const was=i.tap;if(fl.includes('T'))i.tap=1;const ok=exOk(p,x,i.id);let C=parseCost(cs),X=0;if(x.vary){x=ok&&varyFill(p,x,i,card(i).fx.filter(g=>g.tr===f.tr),o.ch,C.x?Math.max(0,Math.floor((avail(p)-C.cmc)/C.x)):99);if(!x){i.tap=was;return null}X=x.varied;o={...o,x:X}}if(limit==='power'&&i.ent===G.turns)C=powerCost(C,card(i).c);const printed=C;C=abilityCost(p,i,f,printed,o.x);
  if(f.op==='et'&&f.a[0]==='y'&&G.active!==p.i)return null;if(f.op==='at'&&/^(leg$|=)/.test(f.a[0]||'')&&!p.bf.some(x=>x!==i&&card(x).cr&&equipFits(f,x,p)))return null;if(C.x){X=o.x??(p.ai&&f.op==='W'&&f.a[3]?.includes('#x')?sweepX(p,i,f,avail(p)-C.cmc):Math.max(0,avail(p)-C.cmc))}if(x.ctr?.n==='X'){
    // "Remove X counters from ~": a computer player takes what its next spell needs
    const most=cnt(i,x.ctr.k);
    X=o.x??(p.ai?storedX(p,f,i,most,C.cmc):most);
    if(!Number.isInteger(X)||X<0||X>most){i.tap=was;return null}
    x.ctr.n=X;C={...C,x:0};
  }
  if(x.en==='X'){ // "Pay X {E}"
    const most=marks(p).energy||0;
    X=o.x??(p.ai?energyX(p,i,f,most):most);
    if(!Number.isInteger(X)||X<0||X>most){i.tap=was;return null}
    x.en=X;
  }
  // "Remove all counters from ~": how many there were is X
  if(x.ctr?.n==='all'){X=cnt(i,x.ctr.k);x.ctr.n=X}
  if(f.op==='cab'&&C.x&&!(X>0))return null; // "X can't be 0" (Gogo)
  if(C.x)C=abilityCost(p,i,f,printed,X);
  const pl=ok&&varyPlan(p,x,o.ch,i.id,()=>planPay(p,C,0,X));i.tap=was;
  return pl?{pl,limitKey:limit?f.tr:null,tap:fl.includes('T'),...(fl.includes('T')&&manaActivation(f)&&{forMana:f}),sac:fl.includes('s'),exs:fl.includes('E'),oth:fl.includes('x'),life:x.life,S:x.sac,D:x.disc,ex:{...x,life:0},x:C.x||x.vary||x.ctr&&/&C!(?:X|all)/.test(f.tr)||/&E!X/.test(f.tr)?X:undefined,rq:(fl.match(/Q(\d+)/)||[])[1]}:null;
}
function aiSaddle(p){for(const i of p.bf)for(const f of card(i).fx)if(f.op==='sdl'&&i.sad!==G.turns&&canAtk(i)){const C=crew(p,i,+f.a[0]);if(C&&C.every(id=>!canAtk(byId(id))||pow(byId(id))<2)){tapAll(C.map(byId));i.sad=G.turns;log(p.i,`${card(i).n} is being saddled.`,'q')}}}
// who crews a Vehicle: weak creatures or ones that just entered go first
const cwP=x=>pow(x)+card(x).fx.reduce((a,f)=>a+(f.op==='cwp'?+f.a[0]:0),0);
function crew(p,i,n){if(card(i).t.includes('Vehicle')){const k=stat(p,'cwn')[0];if(k)n=Math.min(n,+k.f.a[0])}const L=p.bf.filter(x=>x.id!==i.id&&card(x).cr&&!x.tap&&!(card(i).t.includes('Vehicle')&&locked(x,'c'))).sort((a,b)=>(b.sick||0)-(a.sick||0)||cwP(a)-cwP(b)),R=[];let s=0;for(const x of L){if(s>=n)break;s+=cwP(x);R.push(x.id)}return s>=n?R:null}
// what a computer player gives up with the costs of plainCosts
const plainWorth=(p,x,i)=>(x.hand?p.hand.length*1.2:0)+(x.home?val(i)*.4:0)+(x.m1?tou(i)<=x.m1?val(i):x.m1*1.5:0)+(x.mill||x.topx?p.lib.length<15?9:.2:0)+keywordCostWorth(p,x,i.id);
function payAbil(p,i,a,S,D){ // returns info about what was sacrificed
  if(a.limitKey){
    const uses=i.activationUses??={},last=uses[a.limitKey];
    uses[a.limitKey]={turn:G.turns,n:last?.turn===G.turns?last.n+1:1};
  }
  if(a.cw){tapAll(a.cw.map(byId));i.cwl=a.cw}
  if(a.pl)doPay(p,a.pl);if(a.tap){i.tap=1;btEv(p,i);if(a.forMana)abilityTapsForMana(p,i,a.forMana)}i.used=(i.used||0)+1;if(a.loy!=null){i.loy+=a.loy>0?ctMore(i,'loy',a.loy,'cost',p.i):a.loy;i.lun=i.lu===G.turns?(i.lun||1)+1:1;i.lu=p.loyT=G.turns}if(a.rq)i.qc-=+a.rq;if(a.life)hurt(p,a.life,card(i).n);let u=null;
  if(a.ex){const r=exPay(p,a.ex,i.id,{S,D,R:a.R,T:a.T,G:a.G,M:a.M,bl:a.bl,ev:a.ev,fo:a.fo,tw:a.tw,eo:a.eo,px:a.px});u=r.sac||null;a.dc=r.dc}
  if(a.sac){const qc=cnt(i,'qc');u={...sacr(i),qc}}if(a.exs)move(i,'ex',{force:1});sba();return u}
function spellScore(p,i,x){
  const c=card(i),it={x,self:i,subj:c.cr?{p:+c.p||0,q:+c.q||0,mv:c.cmc}:null};let s;
  const E=c.fx.filter(f=>f.op!=='?'&&(c.perm?f.tr==='e':f.tr==='S')),mod=E.filter(f=>f.m),nm=E.filter(f=>!f.m);
  const es=nm.reduce((a,f)=>a+fxScore(p,f,it),0)+(mod.length?Math.max(...mod.map(f=>fxScore(p,f,it))):0);
  if(c.perm){
    if(c.leg&&p.bf.some(b=>b.k===i.k))return -1;
    // its size counts something: it would die at once (Death's Shadow at a high life total)
    if(c.cr&&c.fx.some(f=>f.tr==='N'&&(f.op==='p'||f.op==='B'&&f.a[1]?.[0]==='-'))&&!c.fx.some(f=>f.op==='e'||f.op==='aw')&&tou(i)<=0)return -3;
    if(c.aura&&!auraHost(p,i,true))return -1;if(c.eq&&p.bf.filter(x=>card(x).eq).length>2)return -1;
    s=2+c.cmc*.8+es*.6+c.fx.filter(f=>'uzcCdnNL'.includes(f.tr[0])).length*.8+(i.cmd?2:0);
    if(c.mana&&G.round<7)s+=5;
    if(c.kw.includes('f')&&c.cr&&!i.cmd)s-=1.5;
    return s;
  }
  if(K(c,'C').length)return -1;
  if(c.inst&&K(c,'K').length&&es<6.5)return -1;
  if(K(c,'M').length||K(c,'V').length)return -1;
  if(!E.length)return c.inst?-.5:.6;
  return es;
}
const SEA='Kraken/Leviathan/Octopus/Serpent/Whale',SEA4='Kraken/Leviathan/Octopus/Serpent';
// all activated abilities, including those granted by Equipment
// Pithing Needle and the like name a source: that goes for abilities of cards outside the battlefield too
const nameBanned=i=>ncaL().some(({s,f})=>f.a[0].startsWith('nm_')&&(f.a[1]==='A'||s.c!==(i.c??i.o))&&costHit(card(i),f.a[0]));
const gyAb=i=>nameBanned(i)?[]:card(i).fx.filter(f=>f.tr[0]==='g'&&f.tr!=='gl');
const ulkF=i=>{if(i.vr||i.t!=null)return[];const c=card0(i),o=c.back||c.front;return c.t.includes('Room')&&o?[{tr:'a'+o.cost+'|',op:'ulk',a:[o.n.replace(/,/g,'‚')],m:0}]:[]};
const ncaOn=c=>G.players.some(q=>q.i!==c&&q.bf.some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='nca'&&!f.a[0])));
/* N:nca,FLT,A (Null Rod: artifacts, Cursed Totem: creatures; A = every player's): those activated abilities, mana abilities too, can't be activated */
let NCc=null;const ncaL=()=>{const k=bfKey();if(NCc?.g!==G||NCc.k!==k)NCc={g:G,k,L:all().flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='nca'&&f.a[0]).map(f=>({s,f})))};return NCc.L};
/* 2: none of its activated abilities, 1: only its mana abilities (a[2]=n, Damping Matrix), 0: all */const noAct=i=>{if(locked(i,'x'))return 2;const L=ncaL();let r=locked(i,'m')?1:0;if(L.length)for(const{s,f}of L)if((f.a[1]==='A'||s.c!==i.c)&&(f.a[3]!=='t'||G.active===s.c)&&fit(i,f.a[0],G.players[i.c])){if(f.a[2]!=='n')return 2;r=1}return r};
// Conspicuous Snoop (N:snp,FILTER): has the activated abilities of the top library card while it matches
const snpF=i=>{const f=card(i).fx.find(f=>f.tr==='N'&&f.op==='snp'),p=f&&G.players[i.c],t=p?.lib[0];return t&&t.k!==HIDK&&fit(t,f.a[0],p)?card(t).fx.filter(g=>g.tr[0]==='a'):[]};
// Activated abilities on the card and those other cards give it. An ability is known by its tr (all its effects share it), so a
// given one with the same cost as another gets a mark of its own: a third part (a|T|2), for loyalty a letter (L+1z).
// The same ability from two cards is offered once. Mana abilities stay as they are.
function withGranted(i){
  const act=f=>'aLq'.includes(f.tr[0]),L=card(i).fx.filter(act),from=[],G0=grants(i,from),groups=new Map();
  G0.forEach((f,k)=>{if(!act(f))return;if(f.op==='M'){L.push(f);return}const key=from[k]+' '+f.tr;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f)});
  if(!groups.size)return L;
  const same=(A,B)=>A.length===B.length&&A.every((f,k)=>f.op===B[k].op&&f.a.join()===B[k].a.join()&&f.cnd===B[k].cnd),seen=new Map();
  for(const g of groups.values()){
    const tr=g[0].tr;
    if(!seen.has(tr)){const own=L.filter(f=>f.tr===tr&&f.op!=='M');seen.set(tr,own.length?[own]:[])}
    const S=seen.get(tr);
    if(S.some(x=>same(x,g)))continue;
    S.push(g);
    const n=S.length;
    L.push(...(n<2?g:g.map(f=>({...f,tr:tr[0]==='L'?tr.replace(/[a-z]$/,'')+String.fromCharCode(124-n):tr.split('|').concat('','').slice(0,2).join('|')+'|'+n}))));
  }
  return L;
}
const abils=i=>{const n=noAct(i);return n===1?abils0(i).filter(f=>f.op==='M'):n?[]:abils0(i)};const abils0=i=>card(i).cr&&ncaOn(i.c)?[]:[...ulkF(i),...snpF(i),...withGranted(i),...atts(i).flatMap(s=>card(s).fx.filter(f=>f.tr[0]==='G').map(f=>({...f,tr:f.tr.slice(1)})))];
function aiCycle(p){if(lands(p)<3&&G.round<5)return false;for(const h of p.hand)for(const f of card(h).fx)if(f.tr[0]==='y'&&f.tr.length>1&&(!f.cnd||cond(f.cnd,p,h))&&!nameBanned(h)){const c=card(h);const [m,e]=f.tr.slice(1).split('|'),x=extras(e),C0=parseCost(m);if(c.land?lands(p)<5:c.cmc<=lands(p)+1&&!(C0.x&&f.op==='sus'))continue;const X=C0.x&&f.op==='sus'?Math.min(3,avail(p)-abilityCost(p,h,f,C0).cmc):0;if(C0.x&&f.op==='sus'&&X<1)continue;const pl=withPay({ab:h,f},()=>exOk(p,x,h.id)&&planPay(p,abilityCost(p,h,f,C0,X),0,X));if(!pl||x.sac||x.life&&p.life<8+x.life)continue;doPay(p,pl);exPay(p,x,h.id);if(X)h.cx=X;cyc(p,h,f);return true}return false}
function cyc(p,h,f){const c=card(h);if(f.op==='D'||f.op==='R'){evp('cy',p);for(const q of alive())evp('cyA',q,{xc:p.i})}{const xz=/^(sus|plt|fts)$/.test(f.op);move(h,xz?'ex':'gy',xz?{force:1}:{})}log(p.i,`${vai(p)?p.name+' uses':'You use'} ${f.op==='sus'?'Suspend':f.op==='U'?'Transmute':f.op==='D'||f.op==='R'?'Cycling':'the ability from hand'}: ${c.n}.`);queue(p,{...h},c.fx.filter(g=>g.tr===f.tr&&f.tr!=='y').map(g=>({...g,pay:null})),{x:h.cx});queue(p,{...h},c.fx.filter(g=>g.tr==='y'),{x:h.cx});abilityUsed(p,{...h,c:p.i},c.fx.filter(g=>g.tr===f.tr&&f.tr!=='y').map(g=>({...g,pay:null})),{x:h.cx})}
// "Activate only during your upkeep" (uky): a computer player uses these before drawing, one at a time, but keeps its mana for a card it could cast this turn
const upkeepOnly=f=>(f.cnd||'').split('&').includes('uky');
function aiUpkeep(p){
  let b=null;const av=avail(p),wants=Math.max(0,...p.hand.filter(h=>!card(h).land&&card(h).cmc<=av).map(h=>card(h).cmc));
  for(const i of[...p.bf,...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&upkeepOnly(f)))]){
    const A=p.bf.includes(i)?abils(i):gyAb(i);
    for(const tr of new Set(A.filter(upkeepOnly).map(f=>f.tr))){
      const F=A.filter(f=>f.tr===tr);if(F.some(f=>f.op==='?'))continue;
      const a=abil(p,i,F[0]);if(!a)continue;
      if(a.pl?.tap?.length&&av-a.pl.tap.length<wants)continue;
      const S=a.S?aiSac(p,a.S,a.S.o?i.id:null):[],src=S.length?{...i,sac:info(S[0])}:i;
      let s=F.reduce((n,f)=>n+(f.op==='us'?(byId(i.id)?.tap?2:-9):fxScore(p,f,src)),0);
      if(a.sac||a.exs&&p.bf.includes(i))s-=val(i)*.7;
      s-=S.reduce((n,y)=>n+val(y)*.95-deathBonus(p,y),0)+(a.D||0)*1.2+(a.life||0)*.25;
      if(s>1&&(!b||s>b.s))b={s,i,F,a};
    }
  }
  if(!b)return false;
  const src={...b.i};log(p.i,`${p.name} activates ${card(src).n}.`);
  const sac=payAbil(p,b.i,b.a),g=G.nid++;
  const it={sac,g,x:b.a.x,activated:true};
  queue(p,src,b.F,it);abilityUsed(p,src,b.F,it);
  return true;
}
function aiAct(p){
  if(smart(p))return kiAct(p);
  const M=G.opts.lvl;
  if(p.land<landMax(p)){const L=[...p.hand,...xpL(p),...p.gy.filter(i=>gyLand(p,i)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])].filter(i=>card(i).land&&!noLandFrom(p,i));let l=bestLand(p,L),f=0;
    if(!l){l=p.hand.find(i=>card(i).back?.land);f=1}
    if(l){playLand(p,l,f);return true}}
  const av=avail(p),ctr=p.hand.filter(h=>K(card(h),'C','S').length||(card(h).inst&&K(card(h),'K','S').length)).map(h=>card(h).cmc).sort((a,b)=>a-b)[0];
  if(p.hold==null)p.hold=p.ctl>=5&&ctr&&G.round>2&&rnd()<[.4,.65,.8][M]?ctr:0;
  let b=null;
  const alts=h=>[null,...new Set(card(h).fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1)))];
  const sea=p.bf.some(i=>card(i).fx.some(f=>f.op==='E'&&f.tr==='N'));
  if(sea)for(const h of p.hand){const c=card(h);if(!c.cr||!costHit(c,SEA))continue;for(const v of p.bf.filter(i=>card(i).cr&&!i.cmd).sort((a,b)=>card(b).cmc-card(a).cmc).slice(0,3)){const em=costOf(p,h),pl=planPay(p,em.cost,em.extra-card(v).cmc);if(!pl||pl.tap.includes(v.id)||val(v)>c.cmc*.8)continue;const s=spellScore(p,h)+3-val(v)*.6;if(!b||s>b.s)b={s,h,pay:{pl,x:0},sacs:[v.id],em:1}}}
  const xl=xpL(p);
  for(const h of[...p.hand,...p.cmd,...xl,...p.gy.filter(h=>!xl.includes(h)&&gyInfo(p,h)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])])for(const alt of alts(h)){
    const ig=p.gy.includes(h)&&!xl.includes(h),gk=ig&&gyInfo(p,h).k,face=castFace(h,gk),c=card(face);if(c.land||(ig&&alt))continue;
    if(ig&&!['Fl','Ha','Js','Es','gc','Di','Un','sp','Rt','Bm'].includes(gk))continue;
    const pay=ig?gyCast(p,h):canCast(p,h,alt);if(!pay)continue;
    if(pay.pitch)continue;
    let s=alt?c.fx.filter(f=>f.tr==='o'+alt).reduce((a,f)=>a+fxScore(p,f,{}),0):spellScore(p,face,pay.x);if(pay.gk==='Un')s=c.cr?s*.6:c.fx.some(f=>f.tr==='e')?s*.45:-1;if(pay.ex?.disc)s-=pay.ex.disc*1.5;if(pay.ex?.ret)s-=pay.ex.ret.n*2;if(pay.ex?.sac)s-=aiSac(p,pay.ex.sac).reduce((a,i)=>a+val(i),0);
    const co=costOf(p,h,alt),tot=total(co);
    if(p.hold&&av-tot<p.hold&&s<9)continue;
    s+=rnd()*.8;if(s>0&&(!b||s>b.s))b={s,h,pay,alt};
  }
  for(const i of[...p.bf,...openAb(p),...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl'))])for(const f of p.gy.includes(i)?gyAb(i):abilsFor(p,i))if(!(i.c!==p.i&&p.bf.indexOf(i)<0&&!p.gy.includes(i)&&selfOnly(f))&&f.op!=='M'&&f.op!=='cw'&&f.op!=='?'&&f.op!=='et'){
    const a=abil(p,i,f);if(!a)continue;
    if(f.op==='at'){if(i.used)continue;const L=p.bf.filter(x=>card(x).cr&&!x.sick&&x.id!==i.at&&equipFits(f,x,p)&&canEquip(x,i)).sort((x,y)=>val(y)-val(x))[0],cur=i.at&&byId(i.at);if(!L||(cur&&val(cur)>=val(L)-1))continue;if(!b||2.4>b.s)b={s:2.4,i,f,a,h2:L.id};continue}
    if(f.op==='zg'){const L=p.gy.filter(x=>fit(x,f.a[0],p)),o=i.tap;i.tap=1;const best=Math.max(0,...L.map(x=>canCast(p,x)?spellScore(p,x):0));i.tap=o;if(best>1&&(!b||best>b.s))b={s:best+.5,i,f,a};continue}
    const S=a.S?aiSac(p,a.S,a.S.o?i.id:null):[],ctx=S.length?{...i,sac:info(S[0])}:a.loy!=null&&a.x!=null?{...i,x:a.x}:i;
    let s=fxScore(p,f,ctx)*(a.loy!=null?1.6:1);if(a.sac||a.exs&&p.bf.includes(i))s-=val(i)*.7;if(a.ex)s-=plainWorth(p,a.ex,i);if(f.op==='P')s=1.1;s-=S.reduce((x,y)=>x+val(y)*.95,0)+(a.D||0)*1.2+(a.life||0)*.25;for(const y of S)s+=deathBonus(p,y);if(S.length&&f.op==='P')s=S.length&&deathBonus(p,S[0])>1.5?deathBonus(p,S[0]):-1;
    if(a.loy>0)s+=1.5;if(s>1&&(!b||s>b.s))b={s,i,f,a};
  }
  if(!b)return aiCycle(p);
  if(b.h&&b.pay.gk==='Un')unearth(p,b.h,b.pay.pl);
  else if(b.h)cast(p,b.h,{pay:b.pay,x:b.pay.x,alt:b.alt,sacs:b.sacs,em:b.em});
  else if(b.h2){payAbil(p,b.i,b.a);abilityUsed(p,b.i,null,{});const h=byId(b.h2);if(h&&byId(b.i.id))attach(b.i,h)}
  else{const src=abilitySource(b.i,b.a),tr=b.f.tr,F=(p.gy.some(x=>x.id===b.i.id)?gyAb(b.i):abils(b.i)).filter(f=>f.tr===tr);if(F.every(isUp)){const u=payAbil(p,b.i,b.a);for(const f of F)apply(f,p,src,undefined,{sac:u,x:b.a.x,g:G.nid++});return true}log(p.i,`${p.name} activates ${card(src).n}.`);const u=payAbil(p,b.i,b.a);const g=G.nid++;if(b.a.dc)((G.cx??={})[g]={dc:b.a.dc});{const it={sac:u,g,x:b.a.x,activated:true};queue(p,src,F,it);abilityUsed(p,src,F,it)}}
  return true;
}
