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
      for(const f of c.fx)if(f.op==='M'&&f.tr[0]==='a')for(const k of f.a[0].split('#')[0])if('WUBRGC'.includes(k))C.add(k);
      const flags=c.mana?.f||'',chosen=i.chosenColor&&c.fx.find(f=>f.tr==='N'&&f.op==='chosenMana');
      if(chosen){for(const k of (chosen.a[1]||'')+i.chosenColor)C.add(k);continue}
      if(!c.mana||/[ol]/i.test(flags))continue;
      for(const k of flags.includes('i')?identityOf(q)??c.mana.c:flags.includes('h')?q.mcol||'':c.mana.c)C.add(k);
      for(const k of flags.match(/[WUBRGC]/g)||[])C.add(k);
      for(const f of c.fx)if(f.op==='mif')for(const k of f.a[1])C.add(k);
    }
  }
  return [...'WUBRGC'].filter(k=>C.has(k)&&(colorless||k!=='C')).join('');
}
// the spell being paid for, so sources() can offer restricted mana (Giada, Pillar of the Paruns)
let PAYC=null;const withPay=(i,fn)=>{const o=PAYC;PAYC=i;try{return fn()}finally{PAYC=o}};
// a creature that came this turn may use {T}: with haste, or with "you may activate abilities of (other) creatures you control as though those creatures had haste" (N:hab[,o])
const tapReady=i=>has(i,'H')||G.players[i.c].bf.some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='hab'&&(f.a[0]!=='o'||s.id!==i.id)));
// "If you tap a permanent for mana, it produces twice as much of that mana instead" (N:mmul,2). Extra mana from
// other rules (Mirari's Wake, Wild Growth) isn't produced by the permanent and isn't multiplied.
const manaTimes=p=>stat(p,'mmul').reduce((k,{f})=>k*(+f.a[0]||1),1);
// the cards exiled with a permanent (imprint); one that left and came back is a new object without them. N:imc: it taps for one mana of any of their colors (Chrome Mox, request 249)
const imprinted=i=>G.players.flatMap(q=>q.ex.filter(x=>x.av===i.id&&(x.avo==null||x.avo===i.objectId)));
function sources(p){
  const granted=landGrants(p.i);
  const r=[],ex=p.bf.flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='g'));
  const ln=p.bf.some(s=>card(s).fx.some(f=>f.op==='ln'));const LC={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
  const mul=manaTimes(p),gmL=stat(p,'gm'),nca=ncaOn(p.i),strict=noLifeOrSacrifice();for(const i of p.bf){const c=card(i);if(nca&&c.cr||noAct(i)===2||strict&&c.mana&&(c.mana.f.includes('s')&&!c.land||c.mana.f.includes('p')&&!c.mana.c.includes('C')))continue;let m=c.mana;
    const chosen=i.chosenColor&&c.fx.find(f=>f.tr==='N'&&f.op==='chosenMana');
    if(chosen)m={c:[...new Set((chosen.a[1]||'')+i.chosenColor)].join(''),n:chosen.a[0]||'1',f:''}; // N:chosenMana,1,R: {R} or one mana of the chosen color
    if(gmL.length&&c.cr&&(!m||/^\d+$/.test(m.n))){const g=gmL.find(({f})=>fit(i,f.a[0],p));if(g&&(!m||+(g.f.a[2]||1)>+m.n))m={c:g.f.a[1],n:g.f.a[2]||'1',f:''};else if(g&&+(g.f.a[2]||1)===+m.n)m={...m,c:[...new Set(m.c+g.f.a[1])].join('')}}const add=c.land?granted(c):[];
    if(ln&&c.land)m={c:'WUBRG',n:m?.n||'1',f:m?.f||''};{const w=atts(i).flatMap(s=>card(s).fx.filter(f=>f.op==='isw'))[0];if(w)m={c:w.a[0]||'B',n:'1',f:''}} // "Enchanted land is a Swamp/Island …" (N:isw[,color])
    if(c.land)for(const s of atts(i))for(const f of card(s).fx)if(f.op==='lm'&&(!m||/^\d+$/.test(m.n)))m={c:[...new Set((m?.c||'')+f.a[0])].join(''),n:String(Math.max(+(m?.n||1),+(f.a[1]||1))),f:m?.f||''}; // an Aura: enchanted land has "{T}: Add …" (N:lm,colors,amount)
    if(add.length)m={c:[...new Set((m?.c||'')+add.map(t=>LC[t]).join(''))].join(''),n:m?.n||'1',f:m?.f||''};
    {const im=c.fx.some(f=>f.op==='imc')&&imprinted(i);if(im!==false){if(!im)continue;const C=[...new Set(im.flatMap(x=>[...card(x).col]))].join('');if(!C)continue;m={c:C,n:'1',f:''}}}
    if(!m||i.tap||i.held?.length||(c.cr&&i.sick&&!tapReady(i)))continue;
    {const rs=c.fx.find(f=>f.tr==='N'&&f.op==='mrs');if(rs&&!(PAYC&&(PAYC.ab?rs.a[1]&&(rs.a[1]==='*'||fit(PAYC.ab,rs.a[1],p)):fit(PAYC,rs.a[0],p)))){if(!rs.a[2])continue;m={...m,c:rs.a[2],n:rs.a[3]||m.n}}} // mana that may only be spent on some spells (a[2]: what it adds for anything else) // mana that may only be spent on some spells
    const mq=c.fx.find(f=>f.op==='mq');if(mq&&!cond(mq.a[0],p,i)){if(!mq.a[1])continue;m={...m,c:mq.a[1]}}
    // "If CONDITION, add … instead": N:mif,CONDITION,COLORS,AMOUNT
    for(const f of c.fx)if(f.op==='mif'&&cond(f.a[0],p,i))m={...m,c:f.a[1]||m.c,n:f.a[2]};
    let n;const x=m.n.match(/^(.*?)-(\d+)$/);let bon=0,fee=0,full=0,pl='';
    if(m.f.includes('i')){const C=identityOf(p);if(C!=null)m={...m,c:C||'-'};if(m.c==='-'){if(!m.f.includes('C'))continue;m={...m,c:'C',n:'1',f:''}}}
    if(m.f.includes('h'))m={...m,c:p.mcol};if(c.t.includes('Treasure')&&stat(p,'gsp').length)m={...m,n:'2'};
    for(const f of ex)if(f.a[0]==='nonLand'?!c.land:f.a[0]==='Creature'?c.cr:c.land&&(!f.a[0]||c.t.includes(f.a[0])||add.includes(f.a[0])))bon++;
    let cc=m.c;if(x){const own=(m.f.match(/[WUBRGC]/g)||[]).join('');pl=[...new Set(own+add.map(t=>LC[t]).join(''))].join('');cc=m.f.includes('i')?m.c:c.mana?.c||m.c;if(own==='C')cc=cc.replace('C','')||'C';full=(num(x[1],p,{id:i.id})||0)*mul;fee=+x[2];if(full+bon<=fee&&pl&&!(full+bon===fee&&[...cc].some(k=>!pl.includes(k))))fee=full=0;else if(full<1)continue;n=fee?full:1;if(!fee)cc=pl}else n=(num(m.n,p,{id:i.id})??(p.ai?2:1))*mul;
    n+=bon;if(c.land)for(const a of atts(i))for(const f of card(a).fx)if(f.op==='xm'){n++;cc=[...new Set(cc+f.a[0])].join('')}
    if(n<1)continue;
    if(p.ht&&c.land&&c.t.includes('Island')){n+=p.ht;cc=[...new Set(cc+'U')].join('')}if(m.f.includes('o')){const O=producible(p,foes(p),false);if(!O)continue;cc=O}if(/l/i.test(m.f)){const O=producible(p,[p],m.f.includes('l'));if(!O)continue;cc=O}r.push({i,c:cc,n,s:m.f.includes('s'),z:m.f.includes('z'),d:m.f.includes('d'),safe:m.f.split('d')[1]||'',...(fee?{fee,pl,pn:1+bon}:{})})}
  return r.sort((a,b)=>a.s-b.s||(a.d||0)-(b.d||0)||a.c.length-b.c.length||a.n-b.n);
}
const avail=p=>{const S=sources(p);let a=S.reduce((a,s)=>a+(s.fee?0:s.n),0)+Object.keys(p.pool).filter(k=>manaUsable(p,k)).reduce((a,k)=>a+p.pool[k],0);for(const s of S.filter(s=>s.fee).sort((x,y)=>y.n-x.n))if(a>=s.fee&&s.n-s.fee>(s.pl?s.pn:0))a+=s.n-s.fee;else if(s.pl)a+=s.pn;return a};
const fits=(pip,c)=>[...pip].some(x=>x==='P'||x==='2'||c.includes(x));
// returns a plan {tap:[ids],pool,life} or null
function planPay(p,cost,extra=0,x=0){
  const S=sources(p),F=S.filter(s=>s.fee).sort((a,b)=>b.n-a.n),g=Math.max(0,cost.g+extra+cost.x*x);if(!F.length)return smartManaPlan(p,cost.pips,g,S,planP(p,cost.pips,g,S));
  const N=S.filter(s=>!s.fee),pl=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl})),ok=planP(p,cost.pips,g,N)||planP(p,cost.pips,g,[...N,...pl(F)]);if(ok)return ok;
  const filters=F.filter(s=>s.n===1&&s.fee===1),big=F.filter(s=>!filters.includes(s));
  const filtered=filterPlan(p,cost.pips,g,[...N,...pl(big)],filters);if(filtered)return filtered;
  for(let k=1;k<=big.length;k++){const r=filterPlan(p,cost.pips,g,[...N,...pl(big.slice(k))],filters,big.slice(0,k));if(r)return r}return null}
// "{1}, {T}: Add one mana of …" (Prophetic Prism): such a source turns one colored pip into {1}.
// The plan taps it last, after the mana for its own cost.
function filterPlan(p,pips,g,src,filters,act=[]){
  const plain=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl}));
  const whole=planP(p,pips,g,[...src,...plain(filters)],act);
  if(whole||!filters.length)return whole;
  const [f,...rest]=filters,tried=new Set();
  for(let j=0;j<pips.length;j++){
    const pip=pips[j];
    if(tried.has(pip)||![...pip].some(k=>f.c.includes(k)))continue;
    tried.add(pip);
    const r=filterPlan(p,pips.filter((_,k)=>k!==j),g+1,src,rest,act);
    if(!r)continue;
    // One generic mana paid the filter, not the spell.
    for(let k=r.debits.length;k--;){const d=r.debits[k];if(!d.add&&!d.pip&&!d.fee){r.debits[k]={...d,fee:true};break}}
    r.debits.push({key:f.c,pip,id:f.i.id,fee:false});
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
  const goals=[],restricted=p.bf.some(i=>!i.tap&&card(i).fx.some(f=>f.op==='mrs'));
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
function manaOrigin(i,n){
  const o={id:i?.id,type:i?card(i).t:'',n},rules=i?card(i).fx.filter(isRider):[];
  if(rules.length){
    o.rules=rules.map(riderText);
    // a trigger still needs its source when that has left the battlefield
    if(rules.some(f=>f.tr==='msp'))o.when={id:i.id,objectId:i.objectId,k:i.k,o:i.o,c:i.c,...(i.t!=null&&{t:i.t})};
  }
  return o;
}
// keep: "until end of turn, you don't lose this mana as steps and phases end"
function floatMana(p,key,n,i,keep){
  if(!(n>0))return;
  p.pool[key]=(p.pool[key]||0)+n;
  const list=(p.manaOrigins??={})[key]??=[];
  if(keep)list.push({...manaOrigin(i,n),keep:G.turns});
  else pushOrigin(list,manaOrigin(i,n));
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
    const available=[...manaKey(key)].filter(c=>'WUBRGC'.includes(c)&&(!pip||pip.includes(c)));
    if(!available.length)return;
    const choice=available.length>1&&card(spell).fx.some(f=>f.cnd?.includes('spent!'))?
      rulePick(p,['mana',spell.id,origin.id,sources.length],'Choose mana for '+card(spell).n,available):0;
    const color=available[choice];
    colors[color]=(colors[color]||0)+n;
    sources.push({...origin,color,n});
  }
  for(const d of pl.debits||[]){
    if(d.add){pushOrigin((p.manaOrigins??={})[d.key]??=[],manaOrigin(byId(d.id),d.add));continue}
    if(d.id!=null){if(!d.fee)record(manaOrigin(byId(d.id),1),d.key,d.pip,1);continue}
    const list=p.manaOrigins?.[d.key],origin=list?.[0];
    if(!d.fee)record(origin||{type:''},d.key,d.pip,1);
    if(origin&&!--origin.n)list.shift();
  }
  return {colors,sources};
}
// act = lands such as Cabal Coffers whose cost is paid beforehand
// A pool key such as R#artifact is mana that may only be spent on spells that fit the filter behind # and on
// activated abilities of permanents that fit it.
const manaKey=k=>k.split('#')[0];
function manaUsable(p,key){
  const only=key.split('#')[1];
  return !only||!!PAYC&&fit(PAYC.ab||PAYC,only.replace(/(^|\/)([a-z])/g,(w,s,c)=>s+c.toUpperCase()),p);
}
function planP(p,pips0,g,src,act=[],prefer=null){
  const usable=k=>manaUsable(p,k);
  const pool={...p.pool},use=[],fz=[];let life=0;const left=src.map(s=>s.n);
  const debits=[];
  const debit=(key,pip,id,fee=false)=>{if(p.hand)debits.push({key,pip,id,fee})};
  const pips=[...pips0].sort((a,b)=>a.length-b.length);
  const pip1=pip=>{
    const pk=Object.keys(pool).filter(k=>pool[k]>0&&usable(k)&&[...pip].some(q=>k.includes(q))).sort((a,b)=>a.length-b.length)[0];if(pk){debit(pk,pip);pool[pk]--;return true}
    for(let j=0;j<src.length;j++)if(left[j]>0&&[...pip].some(k=>src[j].c.includes(k))){debit(src[j].c,pip,src[j].i.id);left[j]--;if(!use.includes(j))use.push(j);if(src[j].d&&![...pip].some(k=>k==='C'||src[j].safe.includes(k)&&src[j].c.includes(k)))life++;if(src[j].z&&!/C/.test(pip))fz.push(src[j].i.id);return true}
    if(pip.includes('P')&&p.life>6&&!lifeFixed(p)&&!noLifeOrSacrifice()){life+=2;return true}return false};
  const gen=(g,fee=false)=>{
    for(const j of use)while(g>0&&left[j]>0){debit(src[j].c,null,src[j].i.id,fee);left[j]--;g--}
    if(prefer)for(const k of Object.keys(pool).filter(usable))while(g>0&&pool[k]>0&&prefer.spare[k]>0){debit(k,null,null,fee);pool[k]--;prefer.spare[k]--;g--}
    for(const k of Object.keys(pool).filter(usable).sort((a,b)=>b.includes('#')-a.includes('#')||(prefer?prefer.weight(a)-prefer.weight(b):0)||(a!=='C')-(b!=='C')||a.length-b.length))while(g>0&&pool[k]>0){debit(k,null,null,fee);pool[k]--;g--}
    const rest=src.map((s,j)=>j).filter(j=>!use.includes(j)).sort((a,b)=>src[a].s-src[b].s||(prefer?prefer.rank(src[a])-prefer.rank(src[b]):0)||(src[a].c!=='C')-(src[b].c!=='C')||src[a].c.length-src[b].c.length);
    while(g>0){
      if(!rest.length)return false;
      const fit=rest.filter(j=>left[j]<=g&&!src[j].s),pool1=fit.length?fit:rest.filter(j=>!src[j].s).length?rest.filter(j=>!src[j].s):rest;
      let j=prefer&&fit.length?fit.find(j=>!prefer.rank(src[j])):undefined;
      j??=fit.length?fit.reduce((a,b)=>left[b]>left[a]?b:a):pool1.reduce((a,b)=>left[b]<left[a]?b:a);
      rest.splice(rest.indexOf(j),1);use.push(j);while(g>0&&left[j]>0){debit(src[j].c,null,src[j].i.id,fee);left[j]--;g--}}
    return true};
  const ac=act.map(s=>s.c).join(''),late=act.length?pips.filter(q=>[...q].some(k=>ac.includes(k))):[];
  for(const q of pips)if(!late.includes(q)&&!pip1(q))return null;
  for(const s of act){if(!gen(s.fee,true))return null;debits.push({add:s.n,id:s.i.id,key:s.c});pool[s.c]=(pool[s.c]||0)+s.n}
  for(const q of late)if(!pip1(q))return null;
  if(!gen(g))return null;
  const over={},surplus=[];
  for(const j of use)if(left[j]>0){
    const key=src[j].c;
    over[key]=(over[key]||0)+left[j];
    surplus.push({key,id:src[j].i.id,n:left[j]});
  }
  return{debits,surplus,tap:[...use.map(j=>src[j].i.id),...act.map(s=>s.i.id)],pool,life,over,...(fz.length?{fz}:{})};
}
const tmA=(p,i)=>{for(const f of card(i).fx)if(f.tr==='tm'&&(!f.cnd||cond(f.cnd,p,i)))apply(f,p,i,undefined,{id:i.id})};
function tapForMana(p,i){
  if(i.tap)return;
  i.tap=1;
  btEv(p,i);
  tmA(p,i);
  for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xt'),{xc:p.i});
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
function doPay(p,pl,spell){
  const spent=spendReceipt(p,pl,spell);
  p.pool={...pl.pool};
  if(!p.ai){
    if(pl.surplus)for(const x of pl.surplus)floatMana(p,x.key,x.n,byId(x.id));
    else for(const k in pl.over)floatMana(p,k,pl.over[k]);
  }
  if(pl.life)hurt(p,pl.life,'pain land');/* mana flag z: tapped for colored mana, it doesn't untap during the next untap step (Cinder Marsh) */for(const id of pl.fz||[]){const i=byId(id);if(i)i.frz=1}
  for(const id of pl.tap){const i=byId(id);if(!i||i.tap)continue;i.tpa=G.an;i.pm=null;tapForMana(p,i);if(card(i).mana?.f.includes('s'))sacr(i);else if(card(i).land&&all().some(s=>card(s).fx.some(f=>f.op==='sca')))move(i,'hand')}
  return spent;
}
