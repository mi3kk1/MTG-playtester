// a battle without defense counters is defeated: a Siege is exiled and its controller casts it transformed for free
function defeat(i){const c=card(i),p=G.players[i.c];log(p.i,`${c.n} is defeated.`);if(!/\bSiege\b/.test(c.t)||!c.back||isTok(i)){move(i,'gy');return}move(i,'ex');const w=where(i.id);if(w?.z!=='ex'||p.dead)return;if(G.sim){move(w.c,'bf',{c:p.i,f:1});return}freeCast(p,w.c,{f:1})} // the AI's look-ahead sees the back face at once
// a battle whose protector is gone gets a new one, or goes to the graveyard
function protChk(){for(const i of all()){const c=card(i);if(!c.bat||i.pr!=null&&G.players[i.pr]&&!G.players[i.pr].dead&&(i.pr!==i.c||!/\bSiege\b/.test(c.t)))continue;const p=G.players[i.c],n=protOf(p,c);if(n===i.c&&/\bSiege\b/.test(c.t)){log(p.i,`${c.n} has no one to protect it and goes to the graveyard.`,'q');move(i,'gy')}else{i.pr=n;log(p.i,`${G.players[n].name} now protects ${c.n}.`,'q')}}}
// CR 704. Check all players from the same state before deciding the winner.
function checkLosses(){
  const losers = [];
  for (const p of alive()) {
    const why = p.life <= 0 ? '0 life' : p.failedDraw ? 'empty library'
      : p.pm?.poison >= 10 ? '10 poison counters'
      : Object.values(p.cd || {}).some(n => n >= 21) ? '21 commander damage' : null;
    if (why) losers.push([p,why]);
    delete p.failedDraw;
  }
  // A continuous prohibition is not progress. A consumed replacement
  // (e.g. a one-shot loss shield) still requires another SBA pass.
  let changed=false;
  for(const [p,why] of losers)if(lose(p,why,true))changed=true;
  if(losers.some(([p])=>p.dead))checkWinners(losers[0][1]);
  return changed;
}
function sba(){
  if(G.cleanupDiscard || G.resolving || G.checking || G.over || G.prompts[0]?.t==='textChoice') return;
  if(G.afterChoices&&!resumeChoices())return;
  if(G.spellEnds){
    finishReadySpells();
    if(G.spellEnds)return;
  }
  if(G.players.some(p=>!p.dead&&!p.ai&&p.tr.some(t=>t.nst || t.f?.tr==='S'))) return;
  if(G.stack.length)crimes();
  G.checking=true;
  try {
    for(let n=0; n<1000; n++){
      const changed = checkLosses();
      if(G.over) return;
      commanderCheckpoint();
      if(!sbaRound() && !changed && !G.commanderArrivals?.length){ stateTriggers(); return; }
      if(G.inCleanup)G.cleanupChanged=true;
    }
    throw new Error('State-based actions did not stabilize');
  } finally { delete G.checking; }
}
// CR 603.8. st?COND: a state trigger ("When ~ has no ice counters on it, …"). It triggers as soon as the state is there and
// not again while the ability waits. The first part's condition is that state. What can't change it (a sacrifice that is
// forbidden) would go on for ever: after five times in a turn it stops.
const stateWaits=i=>G.stack.some(x=>x.trig&&x.c?.id===i.id&&x.fx?.some(f=>f.tr==='st'))||G.players.some(p=>p.tr.some(t=>t.s===i.id&&t.f?.tr==='st'));
function stateTriggers(){
  for(const seat of apnapSeats())for(const i of [...G.players[seat].bf]){
    if(!i.k||!dbk(i.k)?.stg)continue;
    const p=G.players[seat],F=fl(i,'st');
    if(!F.length||!cond(F[0].cnd,p,i,{id:i.id})||stateWaits(i))continue;
    if(i.stn?.t!==G.turns)i.stn={t:G.turns,n:0};
    if(++i.stn.n>5)continue;
    queue(p,i,F);
  }
}
// CR 704.5j. Ask all controllers before moving any of the affected objects.
function legendLosses(){
  // nlr,FILTER,WHO: the "legend rule" doesn't apply to those permanents (yours, or everybody's with A); read only when two share a name
  let free;
  const exempt=i=>(free??=alive().flatMap(q=>stat(q,'nlr').map(({f})=>({q,f})))).some(({q,f})=>(f.a[1]==='A'||i.c===q.i)&&(!f.a[0]||fit(i,f.a[0],q)));
  const removed = new Set();
  for(const seat of apnapSeats()){
    const p=G.players[seat], groups=new Map();
    for(const i of p.bf){
      const c=card(i);
      if(!c.leg || !c.n)continue;
      if(!groups.has(c.n))groups.set(c.n,[]);
      groups.get(c.n).push(i);
    }
    for(const [name,all1] of groups){
      if(all1.length<2)continue;
      const group=all1.filter(i=>!exempt(i));
      if(group.length<2)continue;
      const ids=group.map(i=>i.id), key=seat+'|'+ids.join(',');
      let keep=G.legendKeep?.[key];
      if(!ids.includes(keep)){
        if(!p.ai&&!G.sim){
          if(!G.prompts.some(t=>t.t==='legend'))G.prompts.unshift({t:'legend',h:seat,name,ids,key});
          return null;
        }
        keep=group.reduce((a,b)=>val(a)>=val(b)?a:b).id;
      }
      for(const i of group)if(i.id!==keep)removed.add(i);
    }
  }
  delete G.legendKeep;
  return removed;
}
// Recompute the active transformation from all remaining Auras. Each
// characteristic retains the last setter that actually specified it.
function syncAuras(i){
  const effects=[];
  for(const s of atts(i)){
    const f=card(s).fx.find(f=>f.op==='lza'||f.op==='moon');
    if(f)effects.push({f,stamp:s.layerStamp||0});
  }
  if(!effects.length){
    if(i.vr==='z'||i.vr==='m')i.vr=i.vr0||null;
    delete i.vr0;delete i.vz;delete i.vm;delete i.auraStamp;delete i.auraPT;
    return;
  }
  if(i.vr!=='z'&&i.vr!=='m')i.vr0=i.vr;
  effects.sort((a,b)=>a.stamp-b.stamp);
  const fields=['','','',''];
  delete i.auraPT;
  for(const {f,stamp} of effects){
    i.auraStamp=stamp;
    if(f.op==='moon'){i.vr='m';i.vm=f.a[0]||'';continue}
    i.vr='z';
    for(let n=0;n<3;n++)if(f.a[n])fields[n]=f.a[n];
    fields[3]=f.a[3]||'';
    if(f.a[1]){
      const [p,q]=f.a[1].split('/').map(Number);
      i.auraPT={stamp,p,q};
    }
  }
  i.vz=fields.join(',');
}
function sbaRound(){refreshLayers();monarchReturns();syncLinkedPlay();syncExiledSize();syncCopies();ctlSync();syncWear();pairsEnd();protChk();
  if(G.xq?.length){const L=G.xq;G.xq=[];for(const id of L)xBack(id,'u')}
  {let L=null,AL=null;for(const i of all()){if(i.alk)delete i.alk;const c=i.k?dbk(i.k):null;
      if(i.vr==='m'||i.vr==='z')syncAuras(i);
      if(c?.gd&&i.vr!=='m'&&i.vr!=='z'){const q=G.players[i.c],g=(num('v'+c.gd[0],q,i)||0)<+c.gd[1];if(g!==(i.vr==='g'))i.vr=g?'g':null}
      const l=card(i).aL;if(l)((L??={})[l]??=[]).push(i.c);if(i.at!=null&&card(i).alo)(AL??=[]).push(i)}G.los=L;
    // N:alo,KEYWORDS: the enchanted or equipped creature loses them (Colossus Hammer, request 230)
    if(AL)for(const s of AL){const t=byId(s.at);if(t)for(const k of card(s).alo)(t.alk??={})[k]=Math.max(t.alk[k]??0,s.layerStamp||0)}}
  for(const i of all()){const n=card(i).nos;if(n&&!i.tk){const P=G.players[i.c],A=card(i).nosA;if(!(A?all():P.bf).some(x=>x!==i&&fit(x,n,P))){log(i.c,`${card(i).n} is sacrificed (no ${n} ${A?'on the battlefield':'under your control'}).`,'q');sacr(i)}}}
  {
    let detached=false;
    const legends=legendLosses();
    if(!legends)return false;
    const d=pure(()=>all().filter(i=>{if(legends.has(i))return true;const c=card(i);if(c.cr){const q=tou(i);if(q<=0&&cpW(i))return false;return q<=0||(((i.dmg||0)>=q||i.deathHit)&&!has(i,'I'))}return c.loy!=null&&i.loy<=0||!!c.bat&&!cnt(i,'defense')}));
    for(const i of all())if(i.deathHit)delete i.deathHit;
    for(const s of G.at?all():[])if(s.at!=null&&(!byId(s.at)||(card(s).aura?false:!card(byId(s.at)).cr)||!canHold(byId(s.at),s))){detached=true;if(byId(s.at))log(s.c,`${card(s).n} can no longer be attached to ${card(byId(s.at)).n}.`,'q');s.lat=s.at;{const h=byId(s.at);s.at=null;unattached(s,h)}if(s.vr==='bw'){delete s.vr;log(s.c,`${card(s).n} is no longer attached and becomes a creature again.`,'q')}else if(card(s).aura)move(s,'gy')}
    if(G.at)for(const s of spareRoles())if(byId(s.id)){detached=true;log(s.c,`${card(s).n} is replaced by a newer Role.`,'q');move(s,'gy')}
    for(const s of all())if(s.atp!=null&&G.players[s.atp].dead){detached=true;move(s,'gy')}
    if(endBecome()){refreshLayers();detached=true}
    const sagas=finishedSagas().filter(i=>!d.includes(i));
    for(const i of sagas)if(byId(i.id)){log(i.c,`${card(i).n} is complete and sacrificed.`,'q');sacr(i)}
    if(!d.length)return detached || !!sagas.length || !!G.xq?.length;
    together(()=>{for(const i of d){if(where(i.id)){
      if(legends.has(i)){
        log(i.c,card(i).n+' goes to the graveyard under the legend rule.','q');
        move(i,'gy');continue;
      }
      if(card(i).bat&&!card(i).cr){defeat(i);continue}if(card(i).cr&&tou(i)>0&&umbra(i))continue;if(card(i).cr&&tou(i)>0&&i.rg&&i.nrt!==G.turns){i.rg--;tapAll([i]);i.dmg=0;log(i.c,`${card(i).n} regenerates.`);continue}log(i.c,`${card(i).n} dies.`);move(i,'gy')}}})
    return true;
  }
}
