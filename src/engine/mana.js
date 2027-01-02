// ---------- Mana ----------
// p's commanders wherever they are, the stack included
const commandersOf=p=>[...G.players.flatMap(q=>['cmd','bf','gy','ex','hand','lib','ph'].flatMap(z=>(q[z]||[]).filter(i=>i.cmd&&i.o===p.i))),
  ...G.stack.filter(s=>!s.trig&&!s.copy&&s.c?.cmd&&s.c.o===p.i).map(s=>s.c)];
// the colors in the identity of p's commanders ('' = colorless), null without a commander
function identityOf(p){
  const C=commandersOf(p);
  if(!C.length)return null;
  const ids=C.flatMap(i=>{const c=dbk(i.k0||i.k);return[...(c?.ci||c?.col||'')]});
  return [...'WUBRG'].filter(k=>ids.includes(k)).join('');
}
// "any type (color) that a land you control (an opponent controls) could produce": what the lands of these players add.
// Lands with the same sentence add nothing to it (Reflecting Pool next to Reflecting Pool).
function producible(p,seats,colorless){
  const C=new Set(),basic={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
  for(const q of seats){
    const granted=landGrants(q.i),lantern=q.bf.some(s=>card(s).fx.some(f=>f.op==='ln'));
    for(const i of q.bf){
      const c=card(i);if(!c.land)continue;
      for(const t of granted(c))C.add(basic[t]);
      if(lantern)for(const k of 'WUBRG')C.add(k); // Chromatic Lantern
      const held=atts(i).flatMap(s=>card(s).fx),swamp=held.find(f=>f.op==='isw');
      if(swamp){C.add(swamp.a[0]||'B');continue} // "Enchanted land is a Swamp"
      for(const f of held)if(f.op==='lm')for(const k of f.a[0])C.add(k); // "Enchanted land has "{T}: Add …""
      // mana abilities with a cost of their own (Gemstone Mine, the storage lands, Nykthos)
      for(const f of c.fx)if(f.op==='M'&&f.tr[0]==='a')for(const k of f.a[0].startsWith('one')?'WUBRG':f.a[0].split('#')[0])if('WUBRGC'.includes(k))C.add(k);
      const flags=c.mana?.f||'',chosen=i.chosenColor&&c.fx.find(f=>f.tr==='N'&&f.op==='chosenMana');
      if(chosen){for(const k of (chosen.a[1]||'')+i.chosenColor)C.add(k);continue}
      if(!c.mana||/[ol]/i.test(flags))continue;
      for(const k of flags.includes('i')?identityOf(q)??c.mana.c:flags.includes('h')?q.mcol||'':c.mana.c)C.add(k);
      for(const k of flags.match(/[WUBRGC]/g)||[])C.add(k);
      for(const f of c.fx)if(f.op==='mif')for(const k of f.a[1])C.add(k);else if(f.op==='mro')for(const k of f.a[0])if('WUBRGC'.includes(k)&&!f.a[0].startsWith('among'))C.add(k);
    }
  }
  return [...'WUBRGC'].filter(k=>C.has(k)&&(colorless||k!=='C')).join('');
}
// the spell being paid for, so sources() can offer restricted mana (Giada, Pillar of the Paruns)
let PAYC=null;const withPay=(i,fn)=>{const o=PAYC;PAYC=i;try{return fn()}finally{PAYC=o}};
// a creature that came this turn may use {T}: with haste, or with "you may activate abilities of (other) creatures you control as though those creatures had haste" (N:hab[,o])
const tapReady=i=>has(i,'H')||G.players[i.c].bf.some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='hab'&&(f.a[0]!=='o'||s.id!==i.id)));
// The AB part of a restriction for an ability that is being paid for: * any, a filter for its source, !x costs that
// contain {X}, !e equip abilities, !l class levels. Several are separated by |.
function abilityPays(ab,p){
  const f=PAYC.f,cost=f?.tr?.slice(1).split('|')[0]||'';
  return ab.split('|').some(k=>k==='*'||k==='!x'&&cost.includes('X')||k==='!e'&&f?.op==='at'||k==='!l'&&f?.op==='lvu'||k[0]!=='!'&&fit(PAYC.ab,k,p));
}
// May mana with this restriction (F for spells, - none; AB for abilities, empty none) pay for what is being paid now?
const manaPays=(F,AB,p)=>!!PAYC&&(PAYC.ab?!!AB&&abilityPays(AB,p):F!=='-'&&(!F||F==='*'||fit(PAYC,F,p)));
// Further mana abilities of a permanent, each with its own restriction (request 498):
// N:mro,COLORS,N[,F[,AB[,one]]] on the permanent itself, N:gmr,FILTER,COLORS,N[,F[,AB[,one]]] for p's permanents that fit FILTER.
// N:lmr,COLORS,… on an Aura or Equipment: for the permanent it is attached to.
// COLORS chosen: the color chosen for it, among.FILTER: the colors of p's permanents that fit. one: all of one color.
function moreMana(p,i,c,granted){
  const L=c.fx.filter(f=>f.tr==='N'&&f.op==='mro'&&(!f.cnd||cond(f.cnd,p,i))).map(f=>f.a);
  for(const {f} of granted)if(fit(i,f.a[0],p))L.push(f.a.slice(1));
  for(const s of atts(i))for(const f of card(s).fx)if(f.tr==='N'&&f.op==='lmr')L.push(f.a); // an Aura or Equipment gives it
  return L.filter(([,,F,AB])=>!F&&!AB||manaPays(F,AB,p)).map(([k,n,F,AB,one])=>{
    const among=k.startsWith('among.')&&p.bf.filter(x=>fit(x,k.slice(6),p)).flatMap(x=>[...card(x).col]);
    const c=among?[...'WUBRG'].filter(x=>among.includes(x)).join(''):k==='chosen'?i.chosenColor||'':k;
    return {m:{c,n:n||'1',f:one?'u':''},only:F||AB?restriction([F,AB]):''};
  }).filter(x=>x.m.c);
}
// One entry per permanent: what its mana abilities make of one mana each is one choice of colors, anything else goes
// into `modes`, and planP tries them when the first one doesn't work out.
function oneSource(L){
  if(L.length<2)return L[0];
  const usable=L.filter(s=>!s.fee||!L.some(t=>!t.fee&&t.n>=s.pn&&[...s.pl||''].every(k=>t.c.includes(k)))),modes=[];
  for(const s of usable){
    const t=s.n===1&&!s.fee&&!s.alt&&modes.find(t=>t.n===1&&!t.fee&&!t.alt&&t.s===s.s&&t.z===s.z&&t.d===s.d);
    if(t)Object.assign(t,{c:[...new Set(t.c+s.c)].join(''),only:undefined});
    else modes.push({...s});
  }
  modes.sort((a,b)=>a.s-b.s||b.n-a.n||!!a.only-!!b.only||b.c.length-a.c.length);
  if(modes.some(s=>s.s))for(const s of modes)if(!s.s)s.keep=1; // doesn't sacrifice a Treasure that may simply be tapped
  return modes.length>1?{...modes[0],modes}:modes[0];
}
// "If you tap a permanent for mana, it produces twice as much of that mana instead" (N:mmul,2). Extra mana from
// other rules (Mirari's Wake, Wild Growth) isn't produced by the permanent and isn't multiplied.
const manaTimes=(p,i)=>stat(p,'mmul').reduce((k,{f})=>f.a[1]&&!(i&&fit(i,f.a[1],p))?k:k*(+f.a[0]||1),1);
// the cards exiled with a permanent (imprint); one that left and came back is a new object without them. N:imc: it taps for one mana of any of their colors (Chrome Mox, request 249)
const imprinted=i=>G.players.flatMap(q=>q.ex.filter(x=>x.av===i.id&&(x.avo==null||x.avo===i.objectId)||x.xl===i.id&&x.xlo===i.objectId));
// N:mrs,F,AB as the end of a pool key, for the mana such a source leaves over
const restriction=([F,AB])=>F==='*'?(AB?`##*`:'##s'):F==='-'?`#${AB==='*'?'':AB}#a`:!AB?`#${F}#s`:AB==='*'?`#${F}#*`:AB===F?`#${F}#=`:`#${F}#+${AB}`;
// N:g,FILTER,COLOR[,WHO[,C]]: "whenever you tap a land for mana, add an additional …". COLOR *: one of what it made. WHO A: whoever taps it
// (Mana Flare). FILTER imprint: lands with the name of the exiled card (Extraplanar Lens). C or a color word: only when it was tapped for
// that mana (Forsaken Monument, Caged Sun).
// The rules on the battlefield that change what p's mana sources make: {g, mrp, barbs}. It runs for every payment, so the printed
// card is looked up first and the full view is built only where such a rule can be.
// A copy of a token has only t2, a custom token neither k nor t: then the full view decides.
const mayHave=(i,key)=>{const c=i.copyDown||i.copyCustom||i.cu||i.vr?null:i.t2!=null?TOK[i.t2]:i.t!=null&&!i.ck?TOK[i.t]:i.k!=null?dbk(i.k):null;return !c||!!(c[key]||c.back?.[key]||c.front?.[key]||i.gx||i.copyFx||i.textChanges)};
function manaRules(p){
  const r={g:[],mrp:[],barbs:[]};
  for(const q of G.players)if(!q.dead)for(const s of q.em?.length?withEm(q):q.bf)if(mayHave(s,'xg')){
    const c=card(s);if(!c.xg)continue;
    for(const f of c.fx){
      const k=f.tr==='N'?f.op:f.tr==='tmA'&&(f.op==='L'||f.op==='K')&&f.a[1]==='X'?'barbs':'';
      if(!r[k])continue;
      if(k!=='barbs'&&!(q===p||(k==='g'?f.a[2]==='A':f.a[2]!=='Y'))||f.cnd&&k!=='barbs'&&!cond(f.cnd,q,s))continue;
      r[k].push({f,s,q});
    }
  }
  return r;
}
function extraFor({f,s,q},i,c,basics){
  const F=f.a[0];
  if(F==='nonLand')return !c.land;
  if(F==='Creature')return !!c.cr;
  if(F==='perm')return true;
  if(F==='imprint')return c.land&&imprinted(s).some(x=>card(x).n===c.n);
  if(!F||/^[A-Z][a-z]+$/.test(F)&&F!=='Artifact')return c.land&&(!F||c.t.includes(F)||basics.includes(F));
  return fit(i,F,q);
}
// N:mrp,FILTER,COLORS[,WHO[,1]]: "if a land is tapped for mana, it produces {B} instead of any other type" (a[3]: and amount), Contamination
function sources(p){
  const granted=landGrants(p.i);
  const r=[],{g:ex,mrp:swaps,barbs}=manaRules(p);
  const ln=p.bf.some(s=>card(s).fx.some(f=>f.op==='ln'));const LC={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
  const linkedM=xabL().length,MM=stat(p,'mmul').length,gmL=stat(p,'gm'),gmr=stat(p,'gmr'),nca=ncaOn(p.i),strict=noLifeOrSacrifice();for(const i of p.bf){const c=card(i),mul=MM?manaTimes(p,i):1;if(nca&&c.cr||noAct(i)===2||strict&&c.mana&&(c.mana.f.includes('s')&&!c.land||c.mana.f.includes('p')&&!c.mana.c.includes('C')))continue;const from=r.length;for(const extra of [null,...moreMana(p,i,c,gmr)]){let m=extra?extra.m:c.mana,only=extra?extra.only:'';
    const add=c.land?granted(c):[];if(!extra){
    const chosen=i.chosenColor&&c.fx.find(f=>f.tr==='N'&&f.op==='chosenMana');
    if(chosen)m={c:[...new Set((chosen.a[1]||'')+i.chosenColor)].join(''),n:chosen.a[0]||'1',f:''}; // N:chosenMana,1,R: {R} or one mana of the chosen color
    if(gmL.length&&c.cr&&(!m||/^\d+$/.test(m.n))){const g=gmL.find(({f})=>fit(i,f.a[0],p));if(g&&(!m||+(g.f.a[2]||1)>+m.n))m={c:g.f.a[1],n:g.f.a[2]||'1',f:''};else if(g&&+(g.f.a[2]||1)===+m.n)m={...m,c:[...new Set(m.c+g.f.a[1])].join('')}}if(linkedM)m=linkedMana(i,m);
    if(ln&&c.land)m={c:'WUBRG',n:m?.n||'1',f:m?.f||''};{const w=atts(i).flatMap(s=>card(s).fx.filter(f=>f.op==='isw'))[0];if(w)m={c:w.a[0]||'B',n:'1',f:''}} // "Enchanted land is a Swamp/Island …" (N:isw[,color])
    for(const s of atts(i))for(const f of card(s).fx)if(f.op==='lm'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))&&(!m||/^\d+$/.test(m.n)))m={c:[...new Set((m?.c||'')+f.a[0])].join(''),n:String(Math.max(+(m?.n||1),+(f.a[1]||1))),f:(m?.f||'')+(+f.a[1]>1&&f.a[0].length>1&&f.a[2]!=='any'&&!m?.f.includes('u')?'u':'')}; // an Aura or Equipment: enchanted land/equipped creature has "{T}: Add …" (N:lm,colors,amount)
    if(add.length)m={c:[...new Set((m?.c||'')+add.map(t=>LC[t]).join(''))].join(''),n:m?.n||'1',f:m?.f||''};
    {const im=c.fx.some(f=>f.op==='imc')&&imprinted(i);if(im!==false){if(!im)continue;const C=[...new Set(im.flatMap(x=>[...card(x).col]))].join('');if(!C)continue;m={c:C,n:'1',f:''}}}}
    else if(atts(i).some(s=>card(s).fx.some(f=>f.op==='isw')))continue;
    if(!m||i.tap||i.held?.length||(c.cr&&i.sick&&!tapReady(i)))continue; // only: what the mana left over may still pay for
    if(!extra){{const rs=c.fx.find(f=>f.tr==='N'&&f.op==='mrs');if(rs)only=restriction(rs.a);if(rs&&!manaPays(rs.a[0],rs.a[1],p)){if(!rs.a[2])continue;only='';m={...m,c:rs.a[2],n:rs.a[3]||m.n}}} // mana that may only be spent on some spells (a[2]: what it adds for anything else) // mana that may only be spent on some spells
    const mq=c.fx.find(f=>f.op==='mq');if(mq&&!cond(mq.a[0],p,i)){if(!mq.a[1])continue;m={...m,c:mq.a[1]}}
    // "If CONDITION, add … instead": N:mif,CONDITION,COLORS,AMOUNT
    for(const f of c.fx)if(f.op==='mif'&&cond(f.a[0],p,i))m={...m,c:f.a[1]||m.c,n:f.a[2]};}
    const swap=swaps.length?manaSwap(swaps,i):null;if(swap){m={...m,c:swap.c,f:m.f.replace(/[dilohpz]/g,''),n:swap.one?'1':m.n};if(/[WUBRGC]/.test(m.f))m.f=m.f.replace(/[WUBRGC]/g,'')+swap.c}
    let n;const x=m.n.match(/^(.*?)-(\d+)$/);let bon=0,fee=0,full=0,pl='';
    if(m.f.includes('i')){const C=identityOf(p);if(C!=null)m={...m,c:C||'-'};if(m.c==='-'){if(!m.f.includes('C'))continue;m={...m,c:'C',n:'1',f:''}}}
    if(m.f.includes('h'))m={...m,c:p.mcol};if(c.t.includes('Treasure')&&stat(p,'gsp').length)m={...m,n:'2',f:'u'+m.f};
    let more='';const also={}; // extra mana only when it is tapped for that color (a[3])
    for(const e of ex)if(extraFor(e,i,c,add)){if(e.f.a[3]){const k=colorLetter(e.f.a[3]);if(k)also[k]=(also[k]||0)+1;continue}bon++;if(/^[WUBRGC]+$/.test(e.f.a[1]||''))more+=e.f.a[1]}
    if(also[m.c]){bon+=also[m.c];delete also[m.c]} // it can't make anything else
    let cc=m.c;if(x){const own=(m.f.match(/[WUBRGC]/g)||[]).join('');pl=[...new Set(own+(swap?[]:add).map(t=>LC[t]).join(''))].join('');cc=swap||m.f.includes('i')?m.c:c.mana?.c||m.c;if(own==='C')cc=cc.replace('C','')||'C';full=(num(x[1],p,{id:i.id})||0)*mul;fee=+x[2];if(full+bon<=fee&&pl&&!((full+bon===fee||/^\d+$/.test(x[1]))&&[...cc].some(k=>!pl.includes(k))))fee=full=0;else if(full<1)continue;n=fee?full:1;if(!fee)cc=pl}else n=(num(m.n,p,{id:i.id})??(p.ai?2:1))*mul;
    const own=/\bSnow\b/.test(c.t)?n:0;n+=bon;if(c.land)for(const a of atts(i))for(const f of card(a).fx)if(f.op==='xm'){const k=f.a[0]==='chosen'?a.chosenColor:f.a[0];if(k){n+=Math.max(0,num(f.a[1]||'1',G.players[a.c],{id:a.id})??1);cc=[...new Set(cc+k)].join('')}} // N:xm,chosen: the color chosen as the Aura entered
    if(more)cc=[...new Set(cc+more)].join('');
    if(n<1)continue;
    if(p.ht&&c.land&&c.t.includes('Island')){n+=p.ht;cc=[...new Set(cc+'U')].join('')}if(m.f.includes('o')){const O=producible(p,foes(p),false);if(!O)continue;cc=O}if(/l/i.test(m.f)){const O=producible(p,[p],m.f.includes('l'));if(!O)continue;cc=O}const alsoK=Object.keys(also).filter(k=>cc.includes(k)).sort((x,y)=>also[y]-also[x])[0];
    r.push({i,c:cc,n,...(m.f.includes('u')&&cc.length>1&&n>1&&{one:1}),...(m.f.includes('e')&&!swap&&n>1&&cc.length===n&&{each:1}),...(swap&&{sw:1}),...(only&&{only}),...(own&&{sn:own}),s:m.f.includes('s'),z:m.f.includes('z'),d:m.f.includes('d'),safe:m.f.split('d')[1]||'',...(fee?{fee,pl,pn:1+bon,...(m.f.includes('f')&&{fc:(c.mana?.c||m.c).replace('C','')})}:{}),...(alsoK&&!fee?{alt:{c:alsoK,n:n+also[alsoK]}}:{})})}
    if(r.length>from+1)r.push(oneSource(r.splice(from)))}
  if(p.ai&&!G.sim&&barbs.length)return spareLife(p,r,barbs).sort(byUse);
  return r.sort(byUse);
}
const byUse=(a,b)=>a.s-b.s||(a.d||0)-(b.d||0)||a.c.length-b.c.length||a.n-b.n;
// A computer doesn't tap itself to death next to Manabarbs: it keeps the lands whose damage it can't afford.
function spareLife(p,L,barbs){
  let life=p.life-1;
  return L.filter(s=>{const n=barbs.reduce((k,{f,q})=>k+(fit(s.i,f.flt,q)?+f.a[0]||1:0),0);if(n>life)return false;life-=n;return true});
}
const avail=p=>{const S=sources(p);let a=S.reduce((a,s)=>a+(s.fee?0:s.alt?.n||s.n),0)+Object.keys(p.pool).filter(k=>manaUsable(p,k)).reduce((a,k)=>a+p.pool[k],0);for(const s of S.filter(s=>s.fee).sort((x,y)=>y.n-x.n))if(a>=s.fee&&s.n-s.fee>(s.pl?s.pn:0))a+=s.n-s.fee;else if(s.pl)a+=s.pn;return a};
const fits=(pip,c)=>[...pip].some(x=>x==='P'||x==='2'||c.includes(x));
// returns a plan {tap:[ids],pool,life} or null
function planPay(p,cost,extra=0,x=0){
  const S=sources(p),F=S.filter(s=>s.fee).sort((a,b)=>b.n-a.n),g=Math.max(0,cost.g+extra+cost.x*x);if(!F.length)return smartManaPlan(p,cost.pips,g,S,planP(p,cost.pips,g,S));
  const N=S.filter(s=>!s.fee),pl=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl})),ok=planP(p,cost.pips,g,N)||planP(p,cost.pips,g,[...N,...pl(F)]);if(ok)return smartManaPlan(p,cost.pips,g,N,ok);
  const filters=F.filter(s=>s.n===1&&s.fee===1),big=F.filter(s=>!filters.includes(s));
  const filtered=filterPlan(p,cost.pips,g,[...N,...pl(big)],filters);if(filtered)return filtered;
  const attempt=L=>filterPlan(p,cost.pips,g,[...N,...pl(big.filter(s=>!L.some(x=>x.i===s.i)))],filters,L);
  // Flooded Grove: the fee is one mana of certain colors, so the order and the color it takes matter
  if(big.some(s=>s.fc)&&pips0Any(cost.pips,big))for(const L of feeOrders(big)){const r=attempt(L);if(r)return r}
  for(let k=1;k<=big.length;k++){let use=big.slice(0,k),r=attempt(use);if(!r)continue;
    for(const s of use){const less=use.filter(x=>x!==s),q=less.length&&attempt(less);if(q){use=less;r=q}} // no signet is tapped for nothing
    return r}return null}
// fc: the colors that pay the fee of a filter land ({G/U}, {T}: add {G}{G}, {G}{U}, or {U}{U}), request 509
const pips0Any=(pips,L)=>L.some(s=>s.fc&&pips.some(q=>[...q].some(k=>s.c.includes(k))));
function feeOrders(big){
  const L=[],M=big.slice(0,4),ways=s=>s.fc?[...s.fc].map(fc=>({...s,fc})):[s];
  for(const s of M)for(const a of ways(s))L.push([a]);
  for(const s of M)for(const t of M)if(s!==t)for(const a of ways(s))for(const b of ways(t))L.push([a,b]);
  return L;
}
// "{1}, {T}: Add one mana of …" (Prophetic Prism): such a source turns one colored pip into {1}.
// The plan taps it last, after the mana for its own cost.
function filterPlan(p,pips,g,src,filters,act=[]){
  const plain=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl}));
  const whole=planP(p,pips,g,[...src,...plain(filters)],act);
  if(whole||!filters.length)return whole;
  const [f,...rest]=filters,tried=new Set();
  for(let j=0;j<pips.length;j++){
    const pip=pips[j];
    if(tried.has(pip)||!(pip==='S'?f.sn:[...pip].some(k=>f.c.includes(k))))continue;
    tried.add(pip);
    const r=filterPlan(p,pips.filter((_,k)=>k!==j),g+1,src,rest,act);
    if(!r)continue;
    // One generic mana paid the filter, not the spell.
    for(let k=r.debits.length;k--;){const d=r.debits[k];if(!d.add&&!d.pip&&!d.fee){r.debits[k]={...d,fee:true};break}}
    r.debits.push({key:f.c,pip,id:f.i.id,fee:false,sn:!!f.sn});
    return {...r,tap:[...r.tap,f.i.id]};
  }
  return filterPlan(p,pips,g,[...src,...plain([f])],rest,act);
}
// Compare legal payments using only this seat's hand. Keep the original plan
// on ties. Preview mana affordability, never cast a spell or mutate a source.
function smartManaPlan(p,pips,g,S,base){
  if(!base||!PAYC||PAYC.ab||G.sim||!g||!p.hand.length)return base;
  const poolCount=Object.values(p.pool).reduce((a,b)=>a+b,0);
  const remaining=S.reduce((n,s)=>n+s.n,poolCount)-g-pips.length;
  if(!base.tap.length&&Object.keys(p.pool).length<2)return base;
  const goals=[],restricted=p.bf.some(i=>!i.tap&&card(i).fx.some(f=>f.op==='mrs'||f.op==='mro'||f.op==='gmr'||f.op==='lmr'));
  if(remaining<1&&!restricted)return base;
  for(const h of p.hand){
    if(h.id===PAYC.id||card(h).land||!card(h).c?.pips.length)continue;
    const {cost,extra}=costOf(p,h);
    const generic=Math.max(0,cost.g+extra);
    if(cost.x||!cost.pips.length||(!restricted&&generic+cost.pips.length>remaining))continue;
    const src=restricted?withPay(h,()=>sources(p)).filter(s=>!s.fee):S;
    goals.push({pips:cost.pips,generic,src});
  }
  if(!goals.length)return base;
  function score(pl){
    const used=new Set(pl.tap),pool={...pl.pool};
    if(!p.ai)for(const k in pl.over)pool[k]=(pool[k]||0)+pl.over[k];
    const after={...p,hand:undefined,pool,life:p.life-pl.life}; // no hand: nothing is noted as paid here
    let count=0;
    for(const goal of goals){
      const next=planP(after,goal.pips,goal.generic,goal.src.filter(s=>!used.has(s.i.id)));
      if(next&&!next.life)count++;
    }
    return count;
  }
  let best=base,high=score(base);
  const seen=new Set(),sacrifices=pl=>S.filter(s=>s.s&&pl.tap.includes(s.i.id)).length;
  const limit=sacrifices(base);
  for(const goal of goals){
    if(high===goals.length||seen.size>=12)break;
    const key=goal.pips.join('/');
    if(seen.has(key))continue;
    seen.add(key);
    const weight=c=>goal.pips.reduce((n,pip)=>n+Number([...pip].some(k=>c.includes(k))),0);
    // Reserve individual pips, e.g. one W and one U out of WWUU.
    const reserve=planP(p,goal.pips,0,goal.src);
    if(!reserve)continue;
    const ids=new Set(reserve.tap);
    const rank=s=>Number(ids.has(s.i.id));
    const ordered=S.slice().sort((a,b)=>a.s-b.s||rank(a)-rank(b));
    const pl=planP(p,pips,g,ordered,[],{rank,weight,spare:reserve.pool});
    if(!pl||pl.life>base.life||sacrifices(pl)>limit)continue;
    const n=score(pl);
    if(n>high){best=pl;high=n}
  }
  return best;
}
// Mana provenance stays with the pool when the source has left play.
// Plans contain debits only. Evaluating a preview must not consume mana.
// sn: mana from a snow source, the only mana that pays for {S}. Extra mana that something else adds
// (Wild Growth on a snow land) isn't snow mana.
const isSnow=i=>!!i&&/\bSnow\b/.test(card(i).t);
function manaOrigin(i,n,sn=isSnow(i)){
  const o={id:i?.id,type:i?card(i).t:'',n,...(sn&&{sn:1})},rules=i?card(i).fx.filter(isRider):[];
  if(rules.length){
    o.rules=rules.map(riderText);
    // a trigger still needs its source when that has left the battlefield
    if(rules.some(f=>f.tr==='msp'))o.when={id:i.id,objectId:i.objectId,k:i.k,o:i.o,c:i.c,...(i.t!=null&&{t:i.t})};
  }
  return o;
}
// keep: "until end of turn, you don't lose this mana as steps and phases end"
function floatMana(p,key,n,i,keep,sn){
  if(!(n>0))return;
  p.pool[key]=(p.pool[key]||0)+n;
  const list=(p.manaOrigins??={})[key]??=[];
  if(keep)list.push({...manaOrigin(i,n,sn),keep:G.turns});
  else pushOrigin(list,manaOrigin(i,n,sn));
}
// mana that stays until end of turn is spent last
function pushOrigin(list,origin){
  const k=list.findIndex(o=>o.keep!=null);
  if(k<0)list.push(origin);else list.splice(k,0,origin);
}
function spendReceipt(p,pl,spell){
  const colors={},sources=[];
  function record(origin,key,pip,n){
    if(!spell||!n)return;
    const available=[...manaKey(key)].filter(c=>'WUBRGC'.includes(c)&&(!pip||pip==='S'||pip.includes(c)));
    if(!available.length)return;
    const choice=available.length>1&&card(spell).fx.some(f=>f.cnd?.includes('spent!'))?
      rulePick(p,['mana',spell.id,origin.id,sources.length],'Choose mana for '+card(spell).n,available):0;
    const color=available[choice];
    colors[color]=(colors[color]||0)+n;
    sources.push({...origin,color,n});
  }
  for(const d of pl.debits||[]){
    if(d.add){pushOrigin((p.manaOrigins??={})[d.key]??=[],manaOrigin(byId(d.id),d.add));continue}
    if(d.id!=null){if(!d.fee)record(manaOrigin(byId(d.id),1,d.sn),d.key,d.pip,1);continue}
    const list=p.manaOrigins?.[d.key];
    let at=d.sn==null?0:list?.findIndex(o=>!!o.sn===d.sn)??0;
    if(at<0)at=0;
    const origin=list?.[at];
    if(!d.fee)record(origin||{type:''},d.key,d.pip,1);
    if(origin&&!--origin.n)list.splice(at,1);
  }
  return {colors,sources};
}
// act = lands such as Cabal Coffers whose cost is paid beforehand
// A pool key such as R#artifact is mana that may only be spent on spells that fit the filter behind # and on
// activated abilities of permanents that fit it. A third part narrows that: #s only spells, #a only abilities, #* such
// spells and any ability (C##a: only to activate abilities), #= both alike, #+FILTER abilities of permanents that fit another filter.
const manaKey=k=>k.split('#')[0];
function manaUsable(p,key){
  const [,only,mode]=key.split('#'),ab=PAYC?.ab;
  if(only==null)return true;
  if(!PAYC||mode==='s'&&ab||mode==='a'&&!ab)return false;
  if(ab&&mode?.[0]==='+')return abilityPays(mode.slice(1),p);
  if(ab&&mode==='a')return !only||abilityPays(only,p);
  // without a third part the filter is written in lower case (R#artifact), with one it stands as in the card data
  return !only||mode==='*'&&!!ab||fit(ab||PAYC,mode?only:only.replace(/(^|\/)([a-z])/g,(w,s,c)=>s+c.toUpperCase()),p);
}
// {S} is paid with mana from a snow source, whatever its color. The other pips take other mana first; if that
// doesn't work out, {S} takes its mana first.
function planP(p,pips0,g,src,act=[],prefer=null){
  const mine=()=>prefer&&{...prefer,spare:{...prefer.spare}},pl=planS(p,pips0,g,src,act,mine());
  if(pl)return pl;
  // sources with several abilities, or with several mana that are all of one color: try what else they could make
  const L=src.filter(s=>s.modes||s.one).slice(0,4);
  if(!L.length||pips0.length+g>src.reduce((n,s)=>n+s.n,0)+Object.values(p.pool).reduce((a,b)=>a+b,0)+act.reduce((n,s)=>n+s.n,0)+(pips0.join('').includes('P')?99:0))return null;
  const need=[...new Set(pips0.join(''))];
  const ways=s=>(s.modes||[s]).flatMap(m=>{
    const C=m.one?[...m.c].filter(k=>need.includes(k)):[];
    return C.length>1?C.map(c=>({...m,modes:null,one:0,c})):[{...m,modes:null}];
  });
  let left=120;
  const walk=(k,now)=>{
    if(k===L.length)return left-->0?planS(p,pips0,g,src.map(s=>now.get(s)||s),act,mine()):null;
    for(const w of ways(L[k])){now.set(L[k],w);const r=walk(k+1,now);if(r||left<1)return r}
    return null;
  };
  return walk(0,new Map());
}
function planS(p,pips0,g,src,act=[],prefer=null){
  const snow=pips0.filter(q=>q==='S');
  if(!snow.length)return planQ(p,pips0,g,src,act,prefer);
  const rest=pips0.filter(q=>q!=='S').sort((a,b)=>a.length-b.length);
  const own=()=>prefer&&{...prefer,spare:{...prefer.spare}};
  return planQ(p,[...rest,...snow],g,src,act,own(),true)||planQ(p,[...snow,...rest],g,src,act,own(),true);
}
const snowMana=(p,k)=>Math.min(p.pool[k]||0,(p.manaOrigins?.[k]||[]).reduce((n,o)=>n+(o.sn?o.n:0),0));
function planQ(p,pips0,g,src,act,prefer,snowy=false){
  const usable=k=>manaUsable(p,k);src=[...src];
  // a land that pays for its own ability (Faceless Haven, Mutavault) is tapped last
  const own=s=>!!PAYC?.ab&&s.i.id===PAYC.ab.id;if(src.some(own))src=[...src.filter(s=>!own(s)),...src.filter(own)];
  const pool={...p.pool},use=[],fz=[];let life=0;const left=src.map(s=>s.n),leftS=src.map(s=>Math.min(s.sn||0,s.n));
  const poolS={};if(snowy)for(const k in pool)poolS[k]=snowMana(p,k);
  const debits=[];
  const debit=(key,pip,id,fee=false,sn)=>{if(p.hand)debits.push({key,pip,id,fee,...(sn!=null&&{sn})})};
  // one mana of a source: next to {S} its other mana goes first (only extra mana of a snow land isn't snow mana)
  const take=(j,pip,fee)=>{
    if(src[j].alt&&!use.includes(j)&&(!pip||pip.includes(src[j].alt.c))){src[j]={...src[j],...src[j].alt,alt:null};left[j]=src[j].n} // tapped for {C}, it gives more (Forsaken Monument)
    if(src[j].one&&pip&&pip!=='S'){const k=[...pip].find(k=>src[j].c.includes(k));if(k)src[j]={...src[j],c:k,one:0}} // all of it is this color
    const was=src[j].c;if(src[j].each&&pip&&pip!=='S'){const k=[...pip].find(k=>was.includes(k));if(k)src[j]={...src[j],c:was.replace(k,'')||k,made:k}} // {G}{U}: one of each
    const sn=leftS[j]>0&&(pip==='S'||!snowy||left[j]<=leftS[j]);
    debit(src[j].each&&src[j].made&&pip?src[j].made:src[j].c,pip,src[j].i.id,fee,sn);left[j]--;if(sn)leftS[j]--;
  };
  const takePool=(k,pip,fee)=>{
    if(!snowy){debit(k,pip,undefined,fee);pool[k]--;return}
    const sn=poolS[k]>0&&(pip==='S'||pool[k]<=poolS[k]);
    debit(k,pip,undefined,fee,sn);pool[k]--;if(sn)poolS[k]--;
  };
  const pips=snowy?pips0:[...pips0].sort((a,b)=>a.length-b.length);
  const plain=(have,snow)=>snowy&&have<=snow?1:0;
  const pip1=(pip,fee)=>{
    const pk=Object.keys(pool).filter(k=>pool[k]>0&&usable(k)&&(pip==='S'?poolS[k]>0:[...pip].some(q=>manaKey(k).includes(q)))).sort((a,b)=>plain(pool[a],poolS[a])-plain(pool[b],poolS[b])||b.includes('#')-a.includes('#')||a.length-b.length)[0];if(pk){takePool(pk,pip,fee);return true}
    const order=src.map((s,j)=>j);if(snowy)order.sort((a,b)=>plain(left[a],leftS[a])-plain(left[b],leftS[b]));
    for(const j of order)if(left[j]>0&&(pip==='S'?leftS[j]>0:[...pip].some(k=>src[j].c.includes(k)))){take(j,pip,fee);if(!use.includes(j))use.push(j);if(src[j].d&&!(pip==='S'&&src[j].c.includes('C'))&&![...pip].some(k=>k==='C'||src[j].safe.includes(k)&&src[j].c.includes(k)))life++;if(src[j].z&&!/C/.test(pip==='S'?src[j].c:pip))fz.push(src[j].i.id);return true}
    if(pip.includes('P')&&p.life>6&&!lifeFixed(p)&&!noLifeOrSacrifice()){life+=2;return true}return false};
  const gen=(g,fee=false)=>{
    for(const j of use)while(g>0&&left[j]>0){take(j,null,fee);g--}
    if(prefer)for(const k of Object.keys(pool).filter(usable))while(g>0&&pool[k]>0&&prefer.spare[k]>0){takePool(k,null,fee);prefer.spare[k]--;g--}
    for(const k of Object.keys(pool).filter(usable).sort((a,b)=>b.includes('#')-a.includes('#')||(prefer?prefer.weight(a)-prefer.weight(b):0)||(a!=='C')-(b!=='C')||a.length-b.length))while(g>0&&pool[k]>0){takePool(k,null,fee);g--}
    const rest=src.map((s,j)=>j).filter(j=>!use.includes(j)).sort((a,b)=>own(src[a])-own(src[b])||src[a].s-src[b].s||(prefer?prefer.rank(src[a])-prefer.rank(src[b]):0)||(src[a].c!=='C')-(src[b].c!=='C')||src[a].c.length-src[b].c.length);
    while(g>0){
      if(!rest.length)return false;
      const fit=rest.filter(j=>left[j]<=g&&!src[j].s),pool1=fit.length?fit:rest.filter(j=>!src[j].s).length?rest.filter(j=>!src[j].s):rest;
      let j=prefer&&fit.length?fit.find(j=>!prefer.rank(src[j])):undefined;
      j??=fit.length?fit.reduce((a,b)=>left[b]>left[a]?b:a):pool1.reduce((a,b)=>left[b]<left[a]?b:a);
      rest.splice(rest.indexOf(j),1);if(g>0&&left[j]>0){take(j,null,fee);g--}use.push(j);while(g>0&&left[j]>0){take(j,null,fee);g--}}
    return true};
  const ac=act.map(s=>s.c).join(''),late=act.length?pips.filter(q=>[...q].some(k=>ac.includes(k))):[];
  // the pips that few other sources can pay take the filtered mana first
  if(act.some(s=>s.fc)){const other=q=>src.filter(s=>[...q].some(k=>s.c.includes(k))).length;late.sort((a,b)=>a.length-b.length||other(a)-other(b))}
  for(const q of pips)if(!late.includes(q)&&!pip1(q))return null;
  for(const s of act){if(s.fc?!pip1(s.fc,true):!gen(s.fee,true))return null;const c=s.one?[...s.c].sort((x,y)=>late.filter(q=>q.includes(y)).length-late.filter(q=>q.includes(x)).length)[0]:s.c;for(const k of s.each?c:[c]){const n=s.each?1:s.n;const key=k+(s.only||'');debits.push({add:n,id:s.i.id,key});pool[key]=(pool[key]||0)+n}}
  for(const q of late)if(!pip1(q))return null;
  if(!gen(g))return null;
  const over={},surplus=[];
  for(const j of use)if(left[j]>0){
    const x=src[j],all=x.each&&left[j]===x.c.length; // nothing of {G}{U} is spent: one of each is left
    for(const c of all?x.c:[x.c]){
      const key=c+(x.only||''),n=all?1:left[j],sn=all?leftS[j]-->0?1:0:leftS[j],one=x.one&&{one:1};
      over[key]=(over[key]||0)+n;
      if(sn)surplus.push({key,id:x.i.id,n:sn,sn:true,...one});
      if(n>sn)surplus.push({key,id:x.i.id,n:n-sn,sn:false,...one});
    }
  }
  return{debits,surplus,tap:[...use.map(j=>src[j].i.id),...act.map(s=>s.i.id)],pool,life,over,...(fz.length?{fz}:{}),...(use.some(j=>src[j].keep)&&{keep:use.filter(j=>src[j].keep).map(j=>src[j].i.id)})};
}
const tmA=(p,i)=>{for(const f of card(i).fx)if(f.tr==='tm'&&(!f.cnd||cond(f.cnd,p,i)))apply(f,p,i,undefined,{id:i.id})};
function tapForMana(p,i){
  if(i.tap)return;
  i.tap=1;
  btEv(p,i);
  tmA(p,i);
  manaWatchers(p,i);
}
function manaWatchers(p,i){
  for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xt'),{xc:p.i});
  // tms: "whenever you tap ~ for mana" when it isn't a mana ability itself; tmA=FILTER: whenever anyone taps such a permanent for mana
  const own=fl(i,'tms');if(own.length){i.pmx=G.turns;queue(p,i,own,{xc:p.i})} // pmx: something watched, so the tap can't be taken back
  for(const q of alive())for(const s of q.em?.length?withEm(q):q.bf)if(mayHave(s,'aB')&&card(s).aB&&onDuty(s))
  {const L=fl(s,'tmA').filter(f=>fit(i,f.flt,q));if(L.length){i.pmx=G.turns;queue(q,s,L,{subj:info(i),xc:p.i})}}
}
// An ability with {T} and a cost of its own that adds mana (Nykthos, Castle Garenbrig) taps the permanent for mana, too
const mostDevotion=(p,it)=>[...'WUBRG'].sort((x,y)=>(num('v'+y,p,it)||0)-(num('v'+x,p,it)||0))[0];
function abilityTapsForMana(p,i,f){
  tmA(p,i);manaWatchers(p,i);
  const made=[...new Set(card(i).fx.filter(x=>x.op==='M'&&x.tr===f.tr).flatMap(x=>x.a[1]==='dv'?[mostDevotion(p,{id:i.id})]:[...x.a[0].startsWith('one')?'WUBRG':x.a[0].split('#')[0]]).filter(k=>'WUBRGC'.includes(k)))].join(''),c=card(i);
  if(!made||p.ai&&!G.sim&&!smart(p))return;
  const rules=manaRules(p),swap=manaSwap(rules.mrp,i),same=swap?.c||made;
  for(const e of rules.g)if(extraFor(e,i,c,[])&&(!e.f.a[3]||same===colorLetter(e.f.a[3])))floatMana(p,/^[WUBRGC]+$/.test(e.f.a[1]||'')?e.f.a[1]:same,1,i,false,false);
  if(c.land)for(const a of atts(i))for(const x of card(a).fx)if(x.op==='xm'){
    const k=x.a[0]==='chosen'?a.chosenColor:x.a[0];
    if(k)floatMana(p,k,Math.max(0,num(x.a[1]||'1',G.players[a.c],{id:a.id})??1),i,false,false);
  }
}
// What a permanent makes instead (N:mrp). With several such rules its controller decides which one counts last.
function manaSwap(rules,i){
  const L=rules.filter(({f,q})=>fit(i,f.a[0],q)).map(({f})=>f);
  return L.length?{c:[...'WUBRGC'].filter(k=>L.some(f=>f.a[1].includes(k))).join(''),one:L.some(f=>f.a[3])}:null;
}
// Rules on the source of mana that look at what the mana is spent on. They are noted with the mana when it is
// made (manaOrigin), because the source may be gone when it is spent.
const isRider=f=>f.tr==='msp'||f.tr==='N'&&(f.op==='mrc'||f.op==='mrk'||f.op==='mru');
const riderText=f=>f.tr+(f.flt!=null?'='+f.flt:'')+(f.cnd?'?'+f.cnd:'')+':'+[f.op,...f.a].join(',');
const riderSources=spent=>[...new Map((spent?.sources||[]).filter(x=>x.rules).map(x=>[x.id,x])).values()];
// "If that mana is spent on …": N:mrc,FILTER,N (it enters with N more +1/+1 counters) and N:mrk,FILTER,KEYWORDS
// (it has them until end of turn). N:mru,FILTER: that spell can't be countered (Cavern of Souls, request 243).
function manaRiders(p,i,c,it){
  for(const m of riderSources(it.spent))for(const f of m.rules.map(parseFx)){
    if(f.tr!=='N'||!costHit(c,f.a[0],p,i))continue;
    if(f.op==='mru'){it.nc=1;continue}
    const r=it.rider??={n:0,k:''};
    if(f.op==='mrk')r.k+=f.a[1];
    else r.n+=num(f.a[1]||'1',p,{id:m.id,subj:{id:i.id}})||0;
  }
}
// "N mana of any one color" that isn't spent at once: its controller names the color
function oneColor(p,i,key,n){
  const C=[...manaKey(key)];
  return C[rulePick(p,['oneColor',i.id,i.objectId,G.an],card(i).n+' — choose a color',C.map(k=>`${PCN[k]||'Colorless'} (${n})`),Math.max(0,C.indexOf(ownColor(p,C))))]+key.slice(C.length);
}
function doPay(p,pl,spell){
  const spent=spendReceipt(p,pl,spell);
  p.pool={...pl.pool};
  if(!p.ai){
    if(pl.surplus)for(const x of pl.surplus)floatMana(p,x.one&&x.n>1?oneColor(p,byId(x.id),x.key,x.n):x.key,x.n,byId(x.id),false,x.sn);
    else for(const k in pl.over)floatMana(p,k,pl.over[k]);
  }
  if(pl.life)hurt(p,pl.life,'pain land');/* mana flag z: tapped for colored mana, it doesn't untap during the next untap step (Cinder Marsh) */for(const id of pl.fz||[]){const i=byId(id);if(i)i.frz=1}
  for(const id of pl.tap){const i=byId(id);if(!i||i.tap)continue;i.tpa=G.an;i.pm=null;tapForMana(p,i);if(card(i).mana?.f.includes('s')&&!pl.keep?.includes(id))sacr(i);else if(card(i).land&&all().some(s=>card(s).fx.some(f=>f.op==='sca')))move(i,'hand')}
  return spent;
}
