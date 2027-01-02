// ---- activated abilities as an event, copies of abilities ----
// xa=FILTER: you activate an ability of such a card, xaO an opponent does, xaA any player, xaX an ability of the permanent
// ~ is attached to. Mana abilities don't count. Condition abk!L: a loyalty ability.
// it.act keeps what was activated, so that cab can copy it even when the ability has already left the stack.
// fs=null: an ability that is carried out at once (unearth, ninjutsu, the computer's equip). It counts, but can't be copied: nothing is offered.
function abilityUsed(p,src,fs,it){
  if(!fs)fs=[{tr:p.bf.some(i=>i.id===src.id)?'q':'g',op:'',a:[]}];
  // plotting, foretelling and suspending a card and turning one face up are special actions, not abilities
  if(!fs.length||fs.every(f=>manaActivation(f)||/^(?:plt|fts|sus|fu)$/.test(f.op)))return;
  const table=/^[aqL]/.test(fs[0].tr); // "an ability of a creature" means one on the battlefield, not a cycled creature card
  const act={p:p.i,src:{...src},fs:fs.map(f=>({...f})),it:{...it},kind:/^L[-+]/.test(fs[0].tr)?'L':'',...(G.cx?.[it.g]&&{cx:structuredClone(G.cx[it.g])})};
  const u={...info(src),c:p.i},X={subj:u,xc:p.i,act};
  const fire=(q,s,tr)=>queue(q,s,fl(s,tr).filter(f=>(fs[0].op&&!uncopied(fs[0])||f.op!=='cab')&&(!f.flt||table&&fit(src,f.flt,p))),X);
  for(const q of alive())for(const s of withEm(q)){
    if(q===p)fire(q,s,'xa');else fire(q,s,'xaO');
    fire(q,s,'xaA');
    if(s.at===src.id)fire(q,s,'xaX');
  }
}
// Put a copy on the stack: the same choices of modes and X, new targets (CR 707.10c)
function copyActivation(p,act,sn){
  const g=G.nid++,fs=act.fs.map(({tg,tgs,tf,ann,ax,...f})=>f);
  if(act.cx)(G.cx??={})[g]=structuredClone(act.cx);
  log(p.i,`${sn}: ${vai(p)?p.name+' copies':'you copy'} the ability of ${card(act.src).n}.`,p.i!==HU?'bad':'');
  queue(p,{...act.src,c:p.i},fs,{...act.it,g,activated:true});
}
// the abilities on the stack that "copy target activated or triggered ability you control from a … source" may choose
// A fifth argument A: any player's (Shark Pup). cab,T,FILTER,N,,,n can't be copied itself (Gogo).
const uncopied=f=>f?.op==='cab'&&f.a[5]==='n';
const abilitiesOf=(p,flt,self,only,any)=>G.stack.filter(s=>s.trig&&!s.nocopy&&!uncopied(s.fx?.[0])&&(any||s.p===p.i)&&s.c.id!==self&&(!flt||fit(s.c,flt,p))&&!(only&&s.it?.activated));
// A person's effects wait in p.tr until they are carried out, and they may answer their own ones only there.
// One entry per ability: its parts share it.g.
function waitingAbilities(p,flt,self,only){
  const M=new Map();
  if(!p.ai)for(const t of p.tr)if(t.src&&t.s!==self&&!t.nocopy&&!uncopied(t.f)&&(t.f.op==='mo'||onStk(t.f))&&(!flt||fit(t.src,flt,p))&&!(only&&(t.it?.activated||isAb(t.f)))){
    const k=t.it?.g??t.id;if(!M.has(k))M.set(k,[]);M.get(k).push(t);
  }
  return [...M.values()];
}
// the copy waits right behind the original, so its targets and modes are chosen anew
function copyWaiting(p,L,sn){
  const g=G.nid++,old=L[0].it?.g,pays={};
  if(G.cx?.[old])(G.cx)[g]=structuredClone(G.cx[old]);
  const C=L.map(t=>{const {k,...y}=structuredClone(t);return {...y,id:G.nid++,it:{...y.it,g},...(y.g&&{g:pays[y.g]??=G.nid++})}});
  log(p.i,`${sn}: you copy the ability of ${L[0].n}.`);
  p.tr.splice(p.tr.indexOf(L.at(-1))+1,0,...C);
}
// cab: copy the ability that was activated. cab,T,FILTER,N: copy target ability you control N times; cab,T,FILTER,N,t: a triggered one
function copyAbility(f,p,src,it,sn,N){
  if(f.a[0]!=='T'){if(it.act?.fs[0]?.op)copyActivation(p,it.act,sn);return}
  const W=waitingAbilities(p,f.a[1],src.id,f.a[3]==='t'),L=abilitiesOf(p,f.a[1],src.id,f.a[3]==='t',f.a[4]==='A').reverse();
  if(!L.length&&!W.length){log(p.i,`${sn}: there is no ability to copy.`,'q');return}
  const worth=s=>(s.fx||[]).reduce((a,x)=>a+fxScore(p,x,s.it||{}),0),best=L.length?L.reduce((x,y)=>worth(y)>worth(x)?y:x):null;
  const k=rulePick(p,['copyAbility',src.id,it.g],`${sn}: copy which ability?`,[...L.map(s=>card(s.c).n+' #'+s.id),...W.map(w=>w[0].n+' #'+w[0].id)],Math.max(0,L.indexOf(best)),null,
    [...L.map(s=>({...cardChoice(s.c),stackId:s.id})),...W.map(w=>cardChoice(w[0].src))]);
  if(k>=L.length){for(let n=f.a[2]?N(f.a[2]):1;n-->0;)copyWaiting(p,W[k-L.length],sn);return}
  const s=L[k];
  for(let k=f.a[2]?N(f.a[2]):1;k-->0;){
    if(s.divided){const y=structuredClone(s);y.id=G.nid++;y.copy=1;G.stack.push(y);continue}
    copyActivation(p,{src:s.c,fs:[...s.fx,...(s.rest||[]).map(t=>t.f)],it:{...s.it,...(s.x!=null&&{x:s.x})},cx:G.cx?.[s.it?.g]},sn);
  }
}
