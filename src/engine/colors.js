// ---------- A color a player chooses (requests 386–389) ----------
// "As ~ enters, choose a color" (N:chooseColor) keeps the color on the permanent. In its rules chcol then stands for that color
// as a filter word (White …) and chltr for its letter (W …), so every rule that takes a filter can use it: c=chcol:H,1.
// N:isc: "~ is the chosen color". Without a chosen color chcol fits nothing.
const chosenColorViews=new WeakMap();
function chosenColorView(c,k){
  let M=chosenColorViews.get(c);if(!M)chosenColorViews.set(c,M=new Map());
  if(!M.has(k)){
    const put=s=>typeof s==='string'?s.replace(/chcol/g,PCN[k]).replace(/chltr/g,k):s;
    const fx=c.fx.map(f=>({...f,a:f.a.map(put),flt:put(f.flt),cnd:put(f.cnd)}));
    M.set(k,{...c,fx,...(c.nos&&{nos:put(c.nos)}),...(c.fx.some(f=>f.tr==='N'&&f.op==='isc')&&{col:k})});
  }
  return M.get(k);
}
const colorLetter=w=>Object.keys(PCN).find(k=>PCN[k]===w)||(w==='C'?w:'');

// clr,WHO,OPS,MORE: choose a color on resolution, then do OPS (joined by &&, arguments separated by @ as in epl, ¤ for an @ inside
// one), with * for the color and % for its letter. WHO: T or To, a target player the OPS then name as T. MORE: c "colorless or a
// color", a "artifacts or a color".
function colorOps(f,word){
  const letter=PCN&&colorLetter(word);
  return eplFx(f.a[1]).map(e=>({...e,tr:f.tr,a:e.a.map(x=>x.replace(/\*/g,word).replace(/%/g,letter).replace(/¤/g,'@')),...(f.tf!=null&&{tf:f.tf})}));
}
const colorWords=more=>[...Object.values(PCN),...(more?.includes('c')?['Colorless']:[]),...(more?.includes('a')?['Artifact']:[])];
const colorNames=L=>L.map(w=>w==='Artifact'?'Artifacts':w);
// protection for the turn: against what is on the stack, or to get past blockers
function protectionWorth(p,L,word){
  const stack=G.stack.filter(s=>s.p!==p.i&&costHit(srcC(s)||{t:'',col:'',fx:[]},word)).flatMap(targetsOf);
  let v=L.reduce((s,i)=>s+(i.c!==p.i?-.2:stack.includes(i.id)?Math.max(2,val(i)):0),0);
  if(G.active===p.i&&!G.cb&&G.step!=='postcombatMain'){
    const wall=foes(p).some(q=>q.bf.some(x=>card(x).cr&&!x.tap&&fit(x,word,q)));
    if(wall)v+=L.filter(i=>i.c===p.i&&canAtk(i)).reduce((s,i)=>s+pow(i)*.4,0);
  }
  return v;
}
function colorWorth(p,f,word,it){
  return colorOps(f,word).reduce((s,e)=>{
    if(e.op==='gxt'&&e.a[1].startsWith('N:pr2'))return s+protectionWorth(p,e.a[0]==='S'?[byId(it?.id)].filter(Boolean):(e.a[0]==='A'?all():p.bf).filter(i=>fit(i,e.a[2]||'Creature',p)),word);
    if(e.op==='pst')return s+(e.a[1]==='k'&&G.stack.some(x=>x.p!==p.i&&fit(x.c,word,p))?2:.3);
    if(e.op==='gxt')return s+.3;
    if(e.op==='Q'&&e.a[3]){const q=e.tf!=null?G.players[e.tf]:G.players[it?.xc]||top(p),n=q.hand.length;return s+(+e.a[0]>1?1.3*Math.ceil(n/2):Math.min(n,1)*1.2)}
    if(e.op==='psh')return s+shieldGain(p,shieldOf(p,e,byId(it?.id),cxo(it),null));
    return s+fxScore(p,e,it);
  },0);
}
// how much there is of a color on the opponents' side: decides between colors that are worth the same (a hand isn't looked at)
const colorShare=(p,q,word)=>(q?[q]:foes(p)).reduce((n,z)=>n+[...z.bf,...z.gy].filter(i=>fit(i,word,z)).length,0);
function bestColor(p,f,it,L=colorWords(f.a[2])){
  const q=f.tf!=null?G.players[f.tf]:it?.xc!=null&&it.xc!==p.i?G.players[it.xc]:null;
  return L.map(w=>[w,colorWorth(p,f,w,it),colorShare(p,q,w)]).sort((x,y)=>y[1]-x[1]||y[2]-x[2])[0];
}
// Rules that reward the player's own cards of the color chosen on entering (Caged Sun, Diamond Mare, Lurebound Scarecrow):
// a computer names the color it plays most, what is on the battlefield counts more than the cards to come
const homeColor=c=>c.fx.some(f=>f.op==='N'&&f.a[0]?.startsWith('chcol')||f.op==='g'&&f.a.includes('chcol')||f.op==='nos'&&f.a[0]==='chcol'||f.op==='H'&&/^c/.test(f.tr)&&f.flt==='chcol'||f.op==='P'&&f.tr==='c'&&f.flt==='chcol');
function mostlyPlayed(p,i,c,colors){
  const shared=c.fx.some(f=>f.op==='N'&&f.a[5]==='A'),needs=c.fx.some(f=>f.op==='nos');
  const count=(L,k)=>L.filter(x=>x!==i&&x.id!==i.id&&(card(x).col||'').includes(k)).length;
  const worth=k=>count(p.bf,k)*(needs?50:4)+count([...p.cmd,...p.hand],k)*2+count(p.lib,k)*.3-(shared?Math.max(...foes(p).map(q=>count(q.bf,k)))*3:0);
  return [...colors].sort((a,b)=>worth(b)-worth(a))[0];
}
function chooseColorAndDo(f,p,src,it,sn){
  const L=colorWords(f.a[2]),best=p.ai?L.indexOf(bestColor(p,f,{...it,id:src?.id},L)[0]):0;
  const word=L[rulePick(p,['clr',src?.id,it.g??0,G.an],sn+' — choose '+(L.length>5?colorNames(L.slice(5))[0].toLowerCase()+' or a color':'a color'),colorNames(L),best)];
  log(p.i,`${sn}: ${vai(p)?p.name+' chooses':'you choose'} ${word.toLowerCase()}.`,'q');
  if(f.tf!=null)cxo(it).tp??=f.tf;
  for(const e of colorOps(f,word))apply(e,p,src,undefined,it);
}
// M,one,AMOUNT: all of it in one color, % in AMOUNT is its letter (v%: devotion to it). A computer takes the color that gives most, then its own.
function oneColorMana(f,p,src,it,sn){
  const L=Object.keys(PCN),amount=k=>num(f.a[1].replace('%',k),p,{...it,id:src?.id})||0,own=ownColor(p,L);
  const best=[...L].sort((x,y)=>amount(y)-amount(x)||(y===own)-(x===own))[0];
  const k=L[rulePick(p,['oneColor',src?.id,it.g??0,G.an],sn+' — choose a color',L.map(x=>f.a[1].includes('%')?`${PCN[x]} (${amount(x)})`:PCN[x]),L.indexOf(best))];
  return {...f,a:[k+f.a[0].slice(3),f.a[1].replace('%',k),...f.a.slice(2)]};
}
