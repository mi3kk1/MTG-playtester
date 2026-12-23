function token(p,t,n,tap,size){
  const original=t;
  if(TOK[t]?.cr){const R=p.bf.find(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='trp'));if(R)t=+card(R).fx.find(f=>f.op==='trp').a[0]}
  const r=[];for(const _ of all().filter(s=>card(s).aT&&(s.c===p.i||card(s).fx.some(f=>f.op==='tdb'&&f.a[0]==='A'))))n*=2;
  if(!Number.isFinite(n)||n>4096)throw new Error('Token batch exceeds engine budget');
  for(let k=0;k<n;k++){const i={id:G.nid++,objectId:nextObject(),layerStamp:nextLayerStamp(),t,o:p.i,c:p.i,sick:1};if(size&&t===original){i.bp=size[0];i.bq=size[1];i.prt=1}if(tap||ttO(i,p))i.tap=1;entC(i,p);p.bf.push(i);r.push(i)}
  for(const i of r)recordEntry(p,i);
  if((G.td||0)>=60)throw new Error('Nested token events exceed engine budget');
  G.td=(G.td||0)+1;
  try{for(const i of r){evp('tc',p,{subj:info(i)});arrive(i);queue(p,i,fl(i,'e'),{subj:info(i)})}}
  finally{G.td--}
  return r;
}

