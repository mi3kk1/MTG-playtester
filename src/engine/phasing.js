// ---------- Phasing (CR 702.26) ----------
// p.ph: the phased-out permanents p controlled. They are treated as though they didn't exist, so no rule looks there:
// byId and where don't find them, targets become illegal, and nothing leaves or enters the battlefield. The object stays
// the same (id, objectId, counters, attachments). i.phb: the permanent it phased out with (an Aura or Equipment on it).
const phasedOut=()=>G.players.flatMap(p=>p.ph||[]);
function phaseOut(L){
  const direct=new Set(L.filter(i=>byId(i.id)===i)),out=new Map();
  // attached to something that phases out too: it goes, and comes back, with that permanent
  const add=(i,host)=>{if(out.has(i))return;out.set(i,host);for(const s of all())if(s.at===i.id&&s!==i)add(s,i.id)};
  const carried=i=>{const seen=new Set([i]);for(let h=byId(i.at);h&&!seen.has(h);h=byId(h.at)){if(direct.has(h))return true;seen.add(h)}return false};
  for(const i of direct)if(!carried(i))add(i,null);
  for(const [i,host] of out){
    const p=G.players[i.c],k=p.bf.indexOf(i);
    if(k<0)continue;
    p.bf.splice(k,1);
    if(host==null)delete i.phb;else i.phb=host;
    if(G.cb){
      G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);
      for(const b in G.cb.bl)G.cb.bl[b]=G.cb.bl[b].filter(id=>id!==i.id);
    }
    (p.ph??=[]).push(i);
  }
  if(out.size)refreshLayers();
  return [...out.keys()];
}
// Before a player untaps: what phased out directly under their control phases in, and their permanents with phasing phase out.
function phasingStep(p){
  const back=(p.ph||[]).filter(i=>i.phb==null),away=p.bf.filter(i=>card(i).fx.some(f=>f.tr==='N'&&f.op==='phs'));
  const names=L=>group(L.map(i=>i.vr==='fd'?'a face-down creature':card(i).n));
  if(away.length)log(p.i,`${names(away)} ${away.length===1?'phases':'phase'} out.`,'q');
  phaseOut(away);
  const enters=i=>{
    const q=G.players.find(q=>q.ph?.includes(i));
    if(!q)return;
    q.ph.splice(q.ph.indexOf(i),1);
    delete i.phb;
    G.players[i.c].bf.push(i);
    for(const s of phasedOut())if(s.phb===i.id)enters(s);
  };
  for(const i of back)enters(i);
  if(back.length){refreshLayers();log(p.i,`${names(back)} ${back.length===1?'phases':'phase'} in.`,'q')}
}
// A player leaves the game: their cards go, and what they controlled of others comes back under its owner's control (CR 702.26n).
function phasedLeave(p){
  for(const q of G.players)if(q.ph)q.ph=q.ph.filter(i=>i.o!==p.i);
  const rest=p.ph||[];p.ph=[];
  for(const i of rest){
    const q=G.players[i.o];
    if(q.dead)continue;
    delete i.controlBase;delete i.controlEffects;
    i.c=q.i;i.sick=1;(q.ph??=[]).push(i);
  }
  const L=phasedOut();
  for(const i of L)if(i.phb!=null&&!L.some(h=>h.id===i.phb))delete i.phb;
}
