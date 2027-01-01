// eqa,WHAT,ONTO,N,FLAGS: attach something to a creature through an effect (request 260, CR 701.3). WHAT: S this card, J the
// permanent the trigger is about, or a filter for target Equipment and Auras. ONTO: S this card, J the creature the trigger
// is about, E the creature this card is attached to, Z the creature named or returned before, or a filter for the target. N: how many of WHAT, * any number.
// FLAGS: o "up to one", n nothing is targeted (the choice is made while it resolves).
const FIXED=/^[SJEZ]$/;
function attachEnd(f,k,it){ // the permanent a fixed end of the effect means, or null when it isn't there anymore
  const w=f.a[k],me=it?.id!=null?byId(it.id):null;
  const same=x=>{const i=byId(x?.id);return i&&(x.objectId==null||(i.objectId??0)===x.objectId)?i:null};
  return w==='S'?me:w==='E'?(me?.at!=null?byId(me.at)||null:null):w==='J'?(it?.subj?same(it.subj):me):w==='Z'?same(cxo(it).tg):null;
}
const attachFits=(p,f,i,k,it)=>fit(i,dynF(f.a[k],p,it),p)&&(!k||card(i).cr);
// may this permanent be chosen for one end of the effect? The other end, if it is fixed, has to go with it.
function attachPick(p,f,i,it){
  const [W,H]=[0,1].map(k=>FIXED.test(f.a[k])),w=W&&attachEnd(f,0,it),h=H&&attachEnd(f,1,it);
  if(W&&!w||H&&!h||!(f.a[3]||'').includes('n')&&(prot(i,it)||i.c!==p.i&&has(i,'X')))return false;
  const gear=!W&&i!==h&&attachFits(p,f,i,0,it)&&(!h||i.at!==h.id&&canHold(h,i)),host=!H&&i!==w&&attachFits(p,f,i,1,it)&&(!w||w.at!==i.id&&canHold(i,w));
  return gear||host;
}
// the chosen permanents, split into what is attached and what it is attached to; null when they don't go together
function attachSplit(p,f,L,it){
  const W=FIXED.test(f.a[0]),H=FIXED.test(f.a[1]),w=W&&attachEnd(f,0,it),h=H&&attachEnd(f,1,it),max=f.a[2]==='*'?99:+(f.a[2]||1);
  if(W&&!w||H&&!h)return null;
  if(W&&H)return{gear:[w],host:h};
  const ok=(gear,host)=>host&&gear.length>0&&gear.length<=max&&!gear.includes(host)&&(H||attachFits(p,f,host,1,it))&&gear.every(i=>(W||attachFits(p,f,i,0,it))&&canHold(host,i))?{gear,host}:null;
  if(W)return L.length===1?ok([w],L[0]):null;
  if(H)return ok(L,h);
  const tries=f.eh!=null?L.filter(i=>i.id===f.eh):L;
  for(const x of tries){const r=ok(L.filter(i=>i!==x),x);if(r)return r}
  return null;
}
// what a computer player would attach, and what that is worth to it
function attachAim(p,f,it){
  const none={v:0,ids:[]},W=FIXED.test(f.a[0]),H=FIXED.test(f.a[1]),w=W&&attachEnd(f,0,it),h=H&&attachEnd(f,1,it);
  if(W&&!w||H&&!h)return none;
  const targeted=!(f.a[3]||'').includes('n'),free=i=>!targeted||!prot(i,it)&&(i.c===p.i||!has(i,'X'));
  const bad=i=>card(i).aura&&hostile(card(i)),max=f.a[2]==='*'?99:+(f.a[2]||1);
  const gears=W?[w]:p.bf.filter(i=>free(i)&&attachFits(p,f,i,0,it)&&!bad(i));
  if(!gears.length)return none;
  const worth=(i,g)=>i&&card(i).cr?(val(i)+(has(i,'F')?1:0)+(G.active===p.i&&i.c===p.i&&(i.sick||i.tap)?-1.5:0))*((i.c===p.i)===!bad(g)?1:-1):0;
  const hosts=H?[h]:all().filter(i=>card(i).cr&&free(i)&&attachFits(p,f,i,1,it)).sort((a,b)=>val(b)-val(a)).slice(0,24);
  let best=none;
  for(const x of hosts){
    const L=gears.filter(g=>g!==x&&g.at!==x.id&&canHold(x,g)).map(g=>({g,v:worth(x,g)-worth(g.at!=null&&byId(g.at),g)-.5})).filter(y=>y.v>0).sort((a,b)=>b.v-a.v).slice(0,max);
    const v=L.reduce((s,y)=>s+y.v,0);
    if(v>best.v)best={v,ids:[...W?[]:L.map(y=>y.g.id),...H?[]:[x.id]],eh:H?null:x.id};
  }
  return best;
}
function attachByEffect(f,p,t,X,it0,src,sn){
  const s=byId(src.id),it={...it0,id:s&&(src.objectId==null||s.objectId===src.objectId)?s.id:-1};
  const targeted=!(f.a[3]||'').includes('n');
  // hexproof or protection gained in the meantime: that target is illegal, the rest still happens (CR 608.2b)
  const legal=i=>!targeted||!(prot(i,{...it,id:src.id,c:it.c??src})||i.c!==p.i&&has(i,'X'));
  const L=(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&legal(i)),r=attachSplit(p,f,L,it);
  if(!r){log(p.i,`${sn}: nothing is attached.`,'q');return}
  for(const g of r.gear)if(g.at!==r.host.id)attach(g,r.host);
  X.tg=info(r.host);
}
