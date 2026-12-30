// ---- soulbond (CR 702.95) ----
// i.sb={id,ob}: the creature it is paired with. Both hold each other; the pair ends when one of them leaves, stops being a
// creature or changes its controller. FILTER Q in N:N, N:ga and N:gt means "~ and the creature it is paired with".
function mate(i){
  if(!i?.sb)return null;
  const x=byId(i.sb.id);
  return x&&(x.objectId??0)===i.sb.ob&&x.sb?.id===i.id&&x.sb.ob===(i.objectId??0)&&x.c===i.c&&card(x).cr&&card(i).cr?x:null;
}
const inPair=(s,i)=>{const x=mate(s);return!!x&&(i.id===s.id||i.id===x.id)};
// state-based: a pair that has ended doesn't come back
function pairsEnd(){for(const i of all())if(i.sb&&!mate(i)){const x=byId(i.sb.id);if(x?.sb?.id===i.id)delete x.sb;delete i.sb}}
// sbp: ~ enters: pair it with another unpaired creature you control. sbp,J: pair it with the creature that entered.
function pairUp(f,p,src,it,sn){
  const i=byId(src.id);
  if(!i||src.objectId!=null&&i.objectId!==src.objectId||i.c!==p.i||mate(i)||i.copyNSB||!card(i).cr)return;
  const free=x=>x&&x!==i&&x.c===p.i&&card(x).cr&&!mate(x);
  const L=f.a[0]==='J'?[byId(it.subj?.id)].filter(x=>free(x)&&(it.subj.objectId==null||x.objectId===it.subj.objectId)):p.bf.filter(free);
  if(!L.length)return;
  const best=L.reduce((x,y)=>val(y)+(y.sick||y.tap?0:1)>val(x)+(x.sick||x.tap?0:1)?y:x);
  const k=rulePick(p,['soulbond',i.id,it.g],`${sn}: pair it with another creature?`,[...L.map(x=>card(x).n),'No pair'],L.indexOf(best),null,[...L.map(cardChoice),null]);
  if(k>=L.length)return;
  const x=L[k];
  i.sb={id:x.id,ob:x.objectId??0};x.sb={id:i.id,ob:i.objectId??0};
  G.an++;
  log(p.i,`${card(i).n} is paired with ${card(x).n}.`,p.i!==HU?'bad':'');
}
