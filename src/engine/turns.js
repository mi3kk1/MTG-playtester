// ---------- Flow ----------
// ---------- dungeons and the initiative ----------
// p.dg = {d, r}: the dungeon and room a player is in; p.dgc: completed dungeons; G.ini: the seat with the initiative.
// Rooms: [name, effects, next rooms]. Effects that the engine can't do are '?' prompts with the room's text.
const DGN={
  lmp:{n:'Lost Mine of Phandelver',R:[['Cave Entrance',['w,1'],[1,2]],['Goblin Lair',['O,1,{Goblin~1/1~R~~Token Creature Goblin,Y'],[3,4]],['Mine Tunnels',['O,1,{Treasure~~~~,Y'],[4,5]],['Storeroom',['P,1,T'],[6]],['Dark Pool',['L,1,O','H,1'],[6]],['Fungi Cavern',['?,Target creature gets -4/-0 until your next turn.'],[6]],['Temple of Dumathoin',['D,1,Y'],[]]]},
  mad:{n:'Dungeon of the Mad Mage',R:[['Yawning Portal',['H,1'],[1]],['Dungeon Level',['w,1'],[2,3]],['Goblin Bazaar',['O,1,{Treasure~~~~,Y'],[4]],['Twisted Caverns',["?,Target creature can't attack until your next turn."],[4]],['Lost Level',['w,2'],[5,6]],['Runestone Caverns',['?,Exile the top two cards of your library. You may play them.'],[7]],["Muiral's Graveyard",['O,2,{Skeleton~1/1~B~~Token Creature Skeleton,Y'],[7]],['Deep Mines',['w,3'],[8]],["Mad Wizard's Lair",['D,3,Y','?,Reveal the three cards you drew. You may cast one of them without paying its mana cost.'],[]]]},
  tomb:{n:'Tomb of Annihilation',R:[['Trapped Entry',['L,1,A'],[1,2]],['Veils of Fear',['?,Each player loses 2 life unless they discard a card.'],[3]],['Oubliette',['?,Discard a card and sacrifice an artifact‚ a creature‚ and a land.'],[4]],['Sandfall Cell',['?,Each player loses 2 life unless they sacrifice an artifact‚ a creature‚ or a land.'],[4]],['Cradle of the Death God',['O,1,{God Horror~4/4~B~D~Token Creature God Horror,Y'],[]]]},
  und:{n:'Undercity',R:[['Secret Entrance',['R,1,h'],[1,2]],['Forge',['P,2,T'],[3,4]],['Lost Well',['w,2'],[4,5]],['Trap!',['L,5,T'],[6]],['Arena',['gd,T,'],[6,7]],['Stash',['O,1,{Treasure~~~~,Y'],[7]],['Archives',['D,1,Y'],[8]],['Catacombs',['O,1,{Skeleton~4/1~B~M~Token Creature Skeleton,Y'],[8]],['Throne of the Dead Three',['?,Reveal the top ten cards of your library. Put a creature card from among them onto the battlefield with three +1/+1 counters on it. It gains hexproof until your next turn. Then shuffle.'],[]]]}};
// a player with hexproof (N:phx) can't be the target of opponents' spells and abilities
const pHx=q=>!!q&&(pState(q,'h')||pState(q,'e')||stat(q,'phx').length>0);
// p.pst: what holds for a player for a while (pst,WHO,FLAGS[,n]): {f: flags, t: the turn it ends with} or {f, n: 1} until
// that player's next turn. Flags: e protection from everything, h hexproof, l the life total can't change, n can't lose
// life, z can't gain life, g can't lose the game (and the opponents can't win), m damage never brings the life total
// below 1. The flag r marks "for the rest of the game".
// {f:'c', c: FILTER}: hexproof from spells and abilities of sources that fit (Veil of Summer).
const pState=(q,k)=>!!q.pst&&q.pst.some(e=>e.f.includes(k));
// nobody, not even that player, can target a player with protection from everything (CR 702.16)
const aimSource=s=>s?srcC(s)||(s.id!=null&&where(s.id)?card(where(s.id).c):null):null;
const pHxFrom=(q,s)=>{const L=q.pst?.filter(e=>e.f==='c');if(!L?.length)return false;const c=aimSource(s);return!!c&&L.some(e=>costHit(c,e.c))};
// {f:'k', c: FILTER}: protection from those sources, also from your own (Seht's Tiger); damage.js prevents their damage
const pProtected=(q,s)=>{const L=q.pst?.filter(e=>e.f==='k');if(!L?.length)return false;const c=aimSource(s);return!!c&&L.some(e=>costHit(c,e.c))};
// N:phx,s: shroud, so nobody can
const mayAim=(p,q,s)=>!!q&&!q.dead&&!pProtected(q,s)&&!stat(q,'phx').some(e=>e.f.a[0]==='s')&&(q===p?!pState(q,'e'):!pHx(q)&&!pHxFrom(q,s));
// the life total can't change, or that player can't lose life: such a player can't pay life either (CR 119.7-8)
const lifeFixed=q=>!!q.lk||pState(q,'l')||pState(q,'n')||stat(q,'lkt').length>0;
const noGain=q=>!!q.lk||pState(q,'l')||pState(q,'z')||stat(q,'lkt').length>0;
// Triggers for a while (emb with a third argument): they stand with the emblems of the player whose spell or ability
// it was, whatever happens to its source. e.eu: t this turn, u until that player's next turn, n until the end of it.
const UNTIL={t:'for this turn',u:'until your next turn',n:'until the end of your next turn'};
function passing(p,t,until,on,x){(p.em??=[]).push({id:G.nid++,t,o:p.i,c:p.i,...(on&&{wt:on.id+'-'+(on.objectId??0)}),eu:until[0],...(until[1]&&{once:1}),...(x&&{x})})}
function endPassing(q,over){if(q.em?.some(e=>e.eu)){q.em=q.em.filter(e=>!e.eu||!over(e));if(!q.em.length)delete q.em}}
function endStates(q,over){
  if(!q.pst)return;
  q.pst=q.pst.filter(e=>!over(e));
  if(!q.pst.length)delete q.pst;
}
const dgFx=(d,r)=>DGN[d].R[r][1].map(x=>parseFx('dg:'+x)),dgCard=d=>vrC.get('dg|'+d)||(vrC.set('dg|'+d,mkCard([DGN[d].n,'','Dungeon'].join('\t'))),vrC.get('dg|'+d));
function dgEnter(p,d,r){const D=DGN[d],R=D.R[r];p.dg={d,r};log(p.i,`${vai(p)?p.name+' ventures':'You venture'} into ${R[0]} (${D.n}).`,'q');
  queue(p,{id:-900-p.i,dgn:d,o:p.i,c:p.i},dgFx(d,r),{});
  if(!R[2].length){p.dg=null;(p.dgc??=[]).push(d);log(p.i,`${vai(p)?p.name+' completes':'You complete'} ${D.n}.`,'q')}}
function venture(p,und){if(p.dead)return;
  if(!p.dg){if(und)return dgEnter(p,'und',0);if(!p.ai){G.prompts.push({t:'dgs',h:p.i});return}return dgEnter(p,(p.dgc||[]).includes('lmp')?'mad':'lmp',0)}
  const{d,r}=p.dg,nx=DGN[d].R[r][2];if(!nx.length){p.dg=null;return venture(p,und)}
  if(nx.length>1&&!p.ai){G.prompts.push({t:'dgr',h:p.i,d,o:nx});return}
  const sc=x=>dgFx(d,x).reduce((a,f)=>a+fxScore(p,f,{}),0);dgEnter(p,d,nx.length>1?[...nx].sort((x,y)=>sc(y)-sc(x))[0]:nx[0])}
function takeIni(p){if(p.dead)return;if(G.ini!==p.i){G.ini=p.i;log(p.i,`${vai(p)?p.name+' takes':'You take'} the initiative.`,'q')}venture(p,1)}
// day and night: daybound permanents show their front by day and their back by night
const dnB=i=>{if(i.t!=null||i.cu||!(i.k0||i.k))return false;const b=dbk(i.k0||i.k);return!!b?.back&&b.fx.some(f=>f.tr==='N'&&f.op==='dbd')};
function dnSet(v){if(G.dn===v)return;const turned=G.dn!=null;G.dn=v;log(-1,v==='night'?'It becomes night.':'It becomes day.','q');for(const i of all())if(dnB(i)){i.f=v==='night'?1:0;queue(G.players[i.c],i,fl(i,'tfi'),{subj:info(i)})}if(turned)for(const q of alive())evp('swi',q)} // swi: whenever day becomes night or night becomes day
function emptyMana(){
  for(const q of G.players){
    const old=q.pool||{},red=Object.keys(old).some(k=>old[k]&&manaKey(k)==='R')&&stat(q,'krm').length>0,origins=q.manaOrigins||{},pool={},left={};
    for(const k in old){
      if(!old[k])continue;
      const all=red&&manaKey(k)==='R',L=(origins[k]||[]).filter(o=>all||o.keep===G.turns&&o.n>0);
      const n=all?old[k]:Math.min(old[k],L.reduce((a,o)=>a+o.n,0));
      if(n){pool[k]=n;left[k]=L}
    }
    // N:kpm,C: unspent mana becomes colorless (or that color) instead of being lost
    const keep=q.bf.length&&!q.dead&&stat(q,'kpm')[0]?.f.a[0];
    if(keep){
      const lost=Object.keys(old).reduce((a,k)=>a+old[k]-(pool[k]||0),0);
      if(lost>0)pool[keep]=(pool[keep]||0)+lost;
    }
    q.pool=pool;
    if(q.manaOrigins)q.manaOrigins=left;
    for(const i of q.bf)if(i.pm)delete i.pm;
  }
}
function startTurn(p,x){
  p.tno=(p.tno||0)+1; // how many turns this player has had (amount myTurns)delete G.cpass;
  G.step='untap';
  emptyMana();
  const noStep=p.sku>0;if(noStep&&!--p.sku)delete p.sku; // it skips its untap step (op skn)
  if(G.dn&&G.active>=0&&!noStep){const n=G.players[G.active]?.sp||0;if(G.dn==='day'&&!n)dnSet('night');else if(G.dn==='night'&&n>=2)dnSet('day')}
  if(!x&&!G.turns)for(const q of G.players)for(const i of q.hand.filter(i=>card(i).fx.some(f=>f.op==='ley'&&f.tr==='N')))move(i,'bf',{c:q.i});
  G.turns=(G.turns||0)+1;G.xt=x?1:0;if(x)extraTurnWindows(p);else G.ord=p.i;if(G.grud)for(const k in G.grud)G.grud[k]*=.9;
  if(!x){const o=(p.i-G.start+G.players.length)%G.players.length;if(G.lo==null||o<=G.lo)G.round++;G.lo=o}
  for(const q of G.players)if(q.nat){q.nat=q.nat.filter(k=>k!==p.i);if(!q.nat.length)delete q.nat}
  G.active=p.i;for(const i of [...all(),...phasedOut()])if(i.gd){i.gd=i.gd.filter(k=>k!==p.i);if(!i.gd.length)delete i.gd}for(const i of [...all(),...phasedOut()])if(i.held){i.held=i.held.filter(k=>k!==p.i&&!G.players[k].dead);if(!i.held.length)delete i.held}G.xcu=0;p.land=0;p.hold=null;
  endStates(p,e=>e.n);endPassing(p,e=>e.eu==='u');for(const e of p.em||[])if(e.eu==='n')e.eu='t';
  endLasting(p);if(!noStep)phasingStep(p); // CR 502.1, also in an extra turn
  G.uls=p.bf.filter(i=>card(i).land&&!i.tap).length; // amount untappedStart
  let un=0;const orb=all().some(s=>card(s).fx.some(f=>f.op==='o'&&f.tr==='N'));
  G.xc=0;G.nohx=G.nosh=null;G.exd=[];if(!G.stack.length&&!G.players.some(q=>q.tr.length))G.cx={};const wtH=new Set(p.bf.filter(i=>i.tap&&card(i).fx.some(f=>f.op==='nun')&&i.wtn!=null&&all().some(x=>wtOn(x.fzt)&&x.fzt.s===i.id||x.controlEffects?.some(e=>e.s===i.id&&e.n!=null&&wtOn(e))||x.wtp?.some(e=>e.s===i.id&&wtOn(e)))).map(i=>i.id)),wtF=new Set(p.bf.filter(i=>wtOn(i.fzt)).map(i=>i.id));for(const i of wtH)if(!p.ai){const x=byId(i);G.prompts.push({t:'nun',h:p.i,id:i,s:card(x).n})}
  /* N:dnu,FILTER: those permanents don't untap during their controllers' untap steps (Choke, Meekstone) */const DU=all().flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='dnu'));
  for(const i of p.bf){if(noStep||wtH.has(i.id)||wtF.has(i.id)){}else if(i.frz||i.fzb&&byId(i.fzb)||p.fru?.some(F=>fit(i,F,p))){i.frz=0}else if(i.tap&&(has(i,'e')||DU.length&&DU.some(f=>fit(i,f.a[0],p)))){}else if(i.tap){unt(i);if(!i.tap)un++}i.sick=0;i.used=0;i.pm=null}if(!noStep)delete p.fru;for(const q of noStep?[]:G.players)if(q!==p&&!q.dead)for(const s of q.bf)for(const f of card(s).fx)if(f.tr==='N'&&f.op==='sdu')for(const i of q.bf)if(i.tap&&!i.frz&&!has(i,'e')&&(f.a[0]==='S'?i.id===s.id:fit(i,f.a[0]||'Permanent',q)))unt(i);
  G.spl={n:G.players.reduce((a,q)=>a+(q.sp||0),0),mx:Math.max(0,...G.players.map(q=>q.sp||0))}; // spells cast last turn (werewolves)
  for(const q of G.players){q.ns=0;q.isc=0;q.le=0;q.ht=0;q.vz=0;q.nx=0;q.dw=0;q.lost=0;q.dmgd=0;q.gained=0;q.sp=0;q.spn=0;q.zh=0;q.cdd=0;q.cdn=0;q.cdg=0;q.dcn=0}G.died=0;G.dd=[];G.lk={};G.dt=[];G.once={};for(const i of G.players.flatMap(q=>q.gy))if(i.gc)i.gc=0;
  log(p.i,`Round ${G.round}: ${vai(p)?p.name:'Your turn'}${x?' (extra turn)':''}`,'turn');
  if(orb&&un){log(p.i,`Mesmeric Orb: ${vai(p)?p.name+' mills':'you mill'} ${un}.`,'q');un*=millAmount(p,1);while(un-->0&&p.lib.length)move(p.lib[0],'gy',{force:1})}
  G.step='upkeep';
  dues(p);if(G.ini===p.i&&!x)venture(p,1);phase('u',p);
  for(const d of(G.nu||[]).splice(0)){const q=G.players[d.p];if(!q.dead)apply(d.f,q,d.src,undefined,{g:G.nid++})}
  delayed(p,'u');if(p.dead)return;
  returnAtUpkeep(p);
  for(const i of[...p.ex])if(i.rbd)rebound(p,i);
  for(const i of[...p.ex])if(i.sus>0)timeOff(p,i);
}
function drawStep(p){
  emptyMana();
  if(p.bf.some(i=>card(i).fx.some(f=>f.tr==='N'&&f.op==='skd')))log(p.i,'Draw step skipped.','q');else { G.step='draw';draw(p,1);phase('dr',p);return true }
  return false;
}
// effects that wait for this player's next upkeep (u) or main phase (m)
function delayed(p,w){
  const due=(G.dly||[]).filter(d=>d.p===p.i&&d.w===w);
  if(!due.length)return;
  G.dly=G.dly.filter(d=>!due.includes(d));
  for(const d of due)if(!p.dead)apply(d.f,p,d.src,undefined,{g:G.nid++});
}
function firstMain(p){
  G.step='precombatMain';
  emptyMana();
  for(const i of[...p.bf])if(lastChapter(card(i)))put(i,'lo',1);
  delayed(p,'m');
  evp('f1',p);
  if(p.pdg)paradigms(p);
  for(const q of alive())evp('f1A',q,{xc:p.i}); // "at the beginning of each player's first main phase"
}
function phase(k,p){ // upkeep and end step with everyone involved
  evp(k,p);for(const q of alive()){evp(k+'A',q,{xc:p.i});if(q!==p)evp(k+'O',q,{xc:p.i});
    for(const s of[...q.bf])if(s.at!=null&&byId(s.at)?.c===p.i||s.atp===p.i)queue(q,s,fl(s,'x'+k),{xc:p.i})}
}
// CR 514. Discard before simultaneous damage removal and expiry.
function finishCleanup(p){
  delete G.cleanupDiscard;
  cleanup();
  G.inCleanup=true;
  try{sba()}finally{delete G.inCleanup}
  const repeat=G.cleanupChanged||G.stack.length||G.prompts.length||G.players.some(q=>q.tr.length);
  delete G.cleanupChanged;
  if(repeat){
    G.tasks.unshift({t:'end2',p:p.i});
    if(!G.stack.length&&!G.players.some(q=>q.tr.length)){
      const w=apnapSeats().filter(k=>!G.players[k].ai&&(G.fullPriority?.[k]||canAnswer(G.players[k])));
      if(w.length)G.tasks.unshift({t:'stp',k:6,p:p.i,w});
    }
  }else G.tasks.unshift(nextTurn());
}
function cleanup(){ctlSync(true);delete G.epm;delete G.nbr;
  // effects until end of turn also end for what is phased out (CR 702.26f)
  for(const i of [...all(),...phasedOut()]){if(i.copyRestore)expireCopies(i,u=>!u);if(i.controlEffects)i.controlEffects=i.controlEffects.filter(e=>!controlEnds(e));if(i.lok){i.lok=i.lok.filter(e=>e.t==null);if(!i.lok.length)delete i.lok}
    if(i.textChanges){
      i.textChanges=i.textChanges.filter(e=>!e.temporary);
      if(!i.textChanges.length)delete i.textChanges;
    }
    for(const k of ['bt','swp','lkw','nul','nulStamp'])if(i[k]!=null)delete i[k];
    i.dmg=0;i.mp=0;i.mq=0;i.rg=0;if(i.an){if(i.anp){i.an=i.anp;i.anStamp=i.anpStamp}else{delete i.an;delete i.anStamp}}if(i.gx)dropGained(i);if(i.dtd)delete i.dtd;if(i.ac&&!i.acp)i.ac=0;if(i.kw)i.kw='';delete i.kwStamp}for(const q of G.players){q.lk=0;endStates(q,e=>e.t!=null&&e.t<=G.turns);endPassing(q,e=>e.eu==='t')}G.fog=0;refreshLayers()}
// CR 500.7: extra turns come directly after the turn in which they were created, the newest first. After them the
// normal order goes on from the player whose regular turn it was (G.ord).
// op skt: "you skip your next turn", also an extra one (CR 500.11); several of these add up
function skipsTurn(p){
  if(!p.skt)return false;
  if(!--p.skt)delete p.skt;
  log(p.i,`${vai(p)?p.name+' skips a':'You skip your'} turn.`);
  return true;
}
function nextTurn(){
  while(G.xtra?.length){
    const k=G.xtra.pop(),q=G.players[k];
    if(q.dead||skipsTurn(q))continue;
    const no=alive().flatMap(z=>stat(z,'nxt').map(({s,f})=>[z,s,f])).find(([z,,f])=>f.a[0]==='A'||z!==q); // N:nxt,O / N:nxt,A
    if(no){log(k,`${card(no[1]).n}: ${vai(q)?q.name+' skips the':'You skip your'} extra turn.`,'q');continue}
    return{t:'turn',p:k,x:1};
  }
  let k=nextP(G.ord??G.active);
  while(skipsTurn(G.players[k]))k=nextP(G.ord=k);
  return{t:'turn',p:k};
}
// The seat after which the normal order goes on: in an extra turn that is not the active player's.
const orderSeat=()=>G.xt&&G.ord!=null?G.ord:G.active;
// An extra turn starts: "until the end of your next turn" means this one for its player, everyone else keeps the full time.
function extraTurnWindows(p){
  if(G.ncp>=G.turns)G.ncp=G.ncpBy===p.i?G.turns:G.ncp+1; // Single Combat
  for(const q of G.players){
    if(q.jc>=G.turns)q.jc=q===p?G.turns-1:q.jc+1; // Jace, Architect of Thought: until that player's next turn
    for(const i of [...q.ex,...q.gy]){
      const x=i.xp;
      if(typeof x?.t==='number'&&x.t>=G.turns){
        if(x.p!==p.i){x.t++;if(x.nt!=null)x.nt++}
        else{x.t=G.turns-(x.u?1:0);if(x.nt!=null)x.nt=G.turns-1}
      }
      if(i.imE>=G.turns)i.imE=q===p?G.turns:i.imE+1;
    }
  }
}
// turns until this player's next end step: 0 during their own turn before it
function turnsToEnd(p){
  if(G.active===p.i&&!['end','cleanup'].includes(G.step))return 0;
  let n=1;
  for(let s=nextP(orderSeat());s!==p.i&&n<=G.players.length;s=nextP(s))n++;
  return n;
}
function nextP(i){for(let k=1;k<=G.players.length;k++){const q=G.players[(i+k)%G.players.length];if(!q.dead)return q.i}return i}
