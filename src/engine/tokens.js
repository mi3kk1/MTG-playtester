// N:manuf (Academy Manufactor): instead of a Clue, Food or Treasure token, one of each; every further one triples them
const trinkets=['Clue','Food','Treasure'];
function token(p,t,n,tap,size,made){
  if(!made&&TOK[t]&&trinkets.includes(TOK[t].n)&&!TOK[t].cr){
    const makers=p.bf.reduce((k,s)=>k+(card(s).fx.some(f=>f.tr==='N'&&f.op==='manuf')?1:0),0);
    if(makers)return trinkets.flatMap(name=>token(p,TOK[t].n===name?t:TOK.findIndex(x=>x.n===name&&!x.cr),n*3**(Math.min(makers,5)-1),tap,size,true));
  }
  const original=t;
  if(TOK[t]?.cr){const R=p.bf.find(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='trp'));if(R)t=+card(R).fx.find(f=>f.op==='trp').a[0]}
  const r=[];for(const _ of all().filter(s=>card(s).aT&&(s.c===p.i||card(s).fx.some(f=>f.op==='tdb'&&f.a[0]==='A'))))n*=2;
  if(!Number.isFinite(n)||n>4096)throw new Error('Token batch exceeds engine budget');
  const swap=n>0?tokensInstead(p,TOK[t].cr?((size?size[0]:+TOK[t].p||0)+(size?size[1]:+TOK[t].q||0))*.6:.8,TOK[original].n):null;
  for(let k=0;k<n;k++){const i={id:G.nid++,objectId:nextObject(),layerStamp:nextLayerStamp(),...(swap?{tk:1}:{t}),o:p.i,c:p.i,sick:1};if(swap){copyInto(i,swap);if(card(i).loy!=null)i.loy=card(i).loy}else if(size&&t===original){i.bp=size[0];i.bq=size[1];i.prt=1}if(tap||ttO(i,p))i.tap=1;entC(i,p);p.bf.push(i);r.push(i)}
  for(const i of r)recordEntry(p,i);
  if((G.td||0)>=60)throw new Error('Nested token events exceed engine budget');
  G.td=(G.td||0)+1;
  try{for(const i of r){ev('tc',p,i,info(i));arrive(i);queue(p,i,fl(i,'e'),{subj:info(i)})}}
  finally{G.td--}
  return r;
}

