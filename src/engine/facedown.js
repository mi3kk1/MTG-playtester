// ---- face-down permanents: morph, manifest, cloak ----
const INCUBATOR='{Incubator~~~~Token Artifact Incubator~a2|¦itr‚S';
const isIncubator=i=>isTok(i)&&!i.vr&&card(i).t.includes('Incubator')&&!card(i).cr;
// Turn it face up. Megamorph's counter only comes with the megamorph cost.
function turnUp(p,i,paid){
  delete i.vr;delete i.mf;
  const m=morphOf(card(i));
  log(p.i,`${vai(p)?p.name+' turns':'You turn'} ${card(i).n} face up.`,'q');
  if(card(i).loy!=null&&i.loy==null)i.loy=card(i).loy;
  if(paid&&m?.a[1]==='m')put(i,'p1',1);
  // tux: "as ~ is turned face up" happens at once, tu is the trigger
  for(const f of fl(i,'tux'))apply(f,p,i,undefined,{id:i.id,g:G.nid++});
  queue(p,i,fl(i,'tu'),{subj:info(i)});
  ev('tuY',p,i,info(i));
  for(const q of alive())ev('tuA',q,i,info(i));
}
// An instant or sorcery card is only revealed when an effect would turn it up (CR 701.40g).
const canTurnUp=i=>i.vr==='fd'&&dbk(i.k0||i.k)?.perm;
// Put a card onto the battlefield face down as a 2/2 creature (CR 701.40, 701.58). HOW: c cloaked, t tapped
function faceDown(p,i,how){
  const r=move(i,'bf',{c:p.i,mf:how.includes('c')?'c':'m',tap:how.includes('t')?1:0});
  if(!r)return null;
  log(p.i,`${vai(p)?p.name+(how.includes('c')?' cloaks':' manifests'):how.includes('c')?'You cloak':'You manifest'} a card as a 2/2 creature.`,p.i!==HU?'bad':'');
  etb(r);return byId(r.id)||null;
}
// which card a computer player puts face down: a creature it can turn up later, otherwise the card it needs least
function manifestWorth(p,i){
  const c=card(i),v=hv(p,i);
  return c.cr?2+val({...i,c:p.i})-Math.max(0,c.cmc-lands(p)-1)*.7:c.land?1:1.5-v*.3;
}
