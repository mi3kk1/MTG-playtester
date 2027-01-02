const tl=c=>(c.cr?'c':'')+(c.t.includes('Artifact')?'a':'')+(c.t.includes('Enchantment')?'e':'')+(c.loy!=null?'p':'')+(c.land?'l':'');
const NONLAND=/^(?=.*a)(?=.*e)(?=.*p)[^l]*$/;
const matches=(i,ts)=>[...tl(card(i))].some(x=>ts.includes(x))&&!(card(i).land&&NONLAND.test(ts)); // an animated land is a creature, an artifact land an artifact; only "nonland permanent" leaves lands out
// Party: up to one each of Cleric, Rogue, Warrior and Wizard; a creature with several of these types fills the role that makes the party largest.
function partySize(p){
  const roles=['Cleric','Rogue','Warrior','Wizard'];let sets=new Set([0]);
  for(const i of p.bf)if(card(i).cr){
    const can=roles.map((t,n)=>fit(i,t,p)?1<<n:0).filter(Boolean);
    if(can.length)sets=new Set([...sets].flatMap(s=>[s,...can.map(b=>s|b)]));
  }
  return Math.max(...[...sets].map(s=>[1,2,4,8].filter(b=>s&b).length));
}
const countOf=(q,F)=>q.bf.filter(i=>fit(i,F,q)).length;
// all mana of a payment receipt
const paidMana=spent=>Object.values(spent?.colors||{}).reduce((a,b)=>a+b,0);
const cardTypes=L=>new Set(L.flatMap(i=>card(i).t.split(' ').filter(x=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(x)))).size;
// "that player": the target, the player of the trigger or whose turn it is
const eventPlayer=it=>G.players[it?.tf??cxo(it).tp??it?.xc??G.active];
// power (p) or toughness (q) of a creature now, or as it last was on the battlefield this turn (CR 608.2h). Null: unknown.
function powerNow(id,object,k){
  const i=byId(id);
  if(i&&i.objectId===object&&card(i).cr)return k==='p'?pow(i):tou(i);
  const last=G.lk?.[id];
  return last&&last.o===object?last[k]:null;
}
// the player attacked by the creature of the trigger or by the source itself
const defender=it=>G.players[it?.def??G.cb?.atks.find(a=>a.id===it?.id)?.def];
function num(s,p,it){if(s==='KGN'||s==='KGP')return cxo(it)[s==='KGN'?'gdn':'gdw']||0; // creatures goaded this way, their total power
  if(it?.ty!=null&&p&&p.typ!==it.ty){const o=p.typ;p.typ=it.ty;try{return num(s,p,it)}finally{p.typ=o}} // a spell's chosen type (cty)
  if(s==='aAura.Attached'||s==='aEquipment.Attached'||s==='aWorn.Attached'){ // aWorn: Auras and Equipment
    const owner=byId(it?.id);
    return owner?atts(owner).filter(x=>card(x).t.split(' ').some(t=>s[1]==='W'?t==='Aura'||t==='Equipment':t===s.split('.')[0].slice(1))).length:0;
  }
  if(s==='gyIn'||s==='gyInX'){const q=s==='gyIn'?p:G.players[it?.xc??byId(it?.id)?.atp??-1];return q?.gyN?.[0]===G.turns?q.gyN[1]:0} // cards put into your graveyard (X: that or the enchanted player's) this turn
  if(typeof s==='string'&&(s==='curs'||/^(at|gv)\./.test(s)))return wornAmount(s,it);
  if(typeof s==='string'&&s.startsWith('each:'))return num(s.slice(5),p,it); // counted for each player on their own (perPlayer)
  if(typeof s==='string'&&/^xw(\.[^+*]*|Types|MVs|Pow)$/.test(s))return exiledAmount(s,it,p); // cards exiled with the source
  if(s==='fmv')return cxo(it).fmv||0; // total mana value of the cards found (sch)
  if(s==='scl')return it?.sac?.col?.length||0; // colours of what was sacrificed
  if(s==='nmt')return cxo(it).nmh||0; // cards with the chosen name found by the effect before
  if(s==='domain'){
    const lands=p.bf.filter(i=>card(i).land);
    return ['Plains','Island','Swamp','Mountain','Forest'].filter(t=>lands.some(i=>hatT(card(i),t,i))).length;
  }
  if(typeof s==='string'&&s.startsWith('spf.')) // mana spent to cast it that came from permanents of a type
    return ((it?.spent??byId(it?.id)?.spent)?.sources||[]).reduce((n,x)=>n+(x.type.split(' ').includes(s.slice(4))?x.n:0),0);
  if(s==='spentColors'){
    const spent=it?.spent??byId(it?.id)?.spent;
    return [...'WUBRG'].filter(k=>spent?.colors?.[k]>0).length;
  }
  if(s==='sameNameGY'){
    const name=it?.sourceName??it?.c?.k??where(it?.id)?.c?.k;
    return name?alive().reduce((n,q)=>n+q.gy.filter(i=>i.id!==it?.c?.id&&card(i).n===name).length,0):null;
  }
  if(s==='cmdCasts')return (p.tax?.[it?.subj?.id??it?.id]||0)/2; // how often this commander was cast from the command zone
  if(s==='mvRevealed')return cxo(it).revealedMV??0;
  if(s==='fwn')return cxo(it).fw||0; // coin flips won and lost by this ability
  if(s==='fln')return cxo(it).fl||0;
  // the results of several dice one by one: even ones, odd ones, those of N, rlD the most of one kind
  if(/^rl(?:[EOD]|N\d+)$/.test(s)){
    const L=cxo(it).rolls;
    if(!L)return p.ai?1:0;
    return s==='rlD'?Math.max(0,...L.map(x=>L.filter(y=>y===x).length)):L.filter(x=>s==='rlE'?x%2===0:s==='rlO'?x%2:x===+s.slice(3)).length;
  }
  if(s==='roll'||s==='roll2'||s==='rollDiff'){const v=cxo(it)[s]??(s==='roll'?it?.roll:null);return v!=null?Math.max(0,v):p.ai?3:null} // before the roll the computer reckons with 3
  if(s==='mvShown')return cxo(it).shownMV??0; // the card rvt revealed (request 289)
  if(s==='jf')return cxo(it).jf??(p.ai?Math.max(0,avail(p)-1):null); // mana paid with join forces
  if(typeof s==='string'&&s.startsWith('cbf.')&&!/[+*]/.test(s)){ // such spells its player cast this turn before the spell of the event
    const q=G.players[it?.subj?.c??p.i],[F,z]=s.slice(4).split('@'),L=q.csl?.t===G.turns?q.csl.L.slice(0,Math.max(0,(it?.subj?.nth??q.csl.L.length)-1)):[];
    return L.filter(x=>(!F||!x.fd&&costHit(x.f?card(x).back||card(x):card(x),F,q))&&(!z||(z==='nh'?x.z!=='hand':x.z===z))).length;
  }
  if(typeof s==='string'&&s.startsWith('cj.')&&!/[+*]/.test(s))return chosenAmount(s,it);
  if(s==='revealed')return cxo(it).revealed||0; // cards ru turned over
  if(s==='rcn'||s==='rcm'||s==='rcp')return cxo(it)[s]??(p.ai&&!cxo(it).on?Math.max(0,...p.gy.map(i=>s==='rcn'?1:s==='rcm'?card(i).cmc:+card(i).p||0)):0); // cards moved by rch: how many, their total mana value, their total power
  if(s==='cfn')return cxo(it).cfn??0; // spells cast for free by this effect (cfr)
  if(s==='mvDiscover')return cxo(it).dcm??0;
  if(s==='mvCast')return cxo(it).cfm??0;
  if(s==='mvExiled')return cxo(it).exiledMV??0;
  if(s==='discarded'||s==='sacrificed')return cxo(it)[s]||0;
  if(s==='wkNontoken')return cxo(it).wkNontoken||0;
  if(s==='lifeTotal')return p.life;
  if(s==='speed')return p.spd||0;
  if(s==='lifeStart')return 40;
  if(s==='lifeMax'||s==='lifeMin')return Math[s==='lifeMax'?'max':'min'](...alive().map(q=>q.life));
  if(s==='lifeLosers')return G.players.filter(q=>q.lost>0).length; // players who lost life this turn
  if(s==='attacks')return it?.atn&&it.atn.t===G.turns?it.atn.n:0; // how often this creature attacked this turn
  if(typeof s==='string'&&s.startsWith('colors.'))return [...'WUBRG'].filter(k=>p.bf.some(i=>card(i).col.includes(k)&&fit(i,s.slice(7),p))).length;
  if(typeof s==='string'&&s.startsWith('dn.'))return new Set(p.bf.filter(i=>fit(i,s.slice(3),p)).map(i=>card(i).n)).size; // different names
  if(typeof s==='string'&&s.startsWith('oty.'))return cardTypes(p.bf.filter(i=>i.id!==it?.id&&fit(i,s.slice(4),p))); // card types among your other permanents
  if(s==='landNames')return new Set(p.bf.filter(i=>card(i).land).map(i=>card(i).n)).size;
  if(s==='colorCount')return [...'WUBRG'].filter(k=>p.bf.some(i=>card(i).col.includes(k))).length;
  if(s==='allGY'||typeof s==='string'&&s.startsWith('allGY.')&&!/[+*]/.test(s)){
    const filter=s.slice(6);
    return alive().reduce((n,q)=>n+(filter?q.gy.filter(i=>fit(i,filter,p)).length:q.gy.length),0);
  }
  // request 212: amounts for "costs less"
  if(s==='attackedAll'||s==='attackedMine')return(s==='attackedMine'?[p]:G.players).reduce((n,q)=>n+(q.atkd?.t===G.turns?q.atkd.L.length:0),0); // creatures that attacked this turn
  if(s==='foeSpells')return foes(p).reduce((n,q)=>n+(q.sp||0),0); // spells your opponents cast this turn
  if(s==='dmgFoes')return foes(p).reduce((n,q)=>n+(q.dmgd||0),0); // damage dealt to your opponents this turn
  if(s==='foesHurt')return foes(p).filter(q=>q.dmgd>0).length; // opponents dealt damage this turn
  if(s==='sacAll')return G.players.reduce((n,q)=>n+(q.sct?.t===G.turns?q.sct.L.length:0),0); // permanents sacrificed this turn
  if(typeof s==='string'&&!/[+*]/.test(s)){
    if(s.startsWith('sacMine.'))return p.sct?.t===G.turns?p.sct.L.filter(t=>s==='sacMine.Permanent'||t.split(' ').includes(s.slice(8))).length:0; // … by you, of one type
    if(s.startsWith('oMax.'))return Math.max(0,...foes(p).map(q=>q.bf.filter(i=>fit(i,s.slice(5),q)).length)); // the most that one opponent controls
    if(s.startsWith('hnd.'))return p.hand.filter(i=>i.id!==it?.id&&fit(i,s.slice(4),p)).length; // other cards in your hand
  }
  // request 210: more amounts
  if(s==='foesHit')return p.atkd?.t===G.turns?(p.atkd.foes||[]).length:0; // opponents you attacked this turn
  if(s==='spentSnow')return ((it?.spent??byId(it?.id)?.spent)?.sources||[]).reduce((n,x)=>n+(x.sn?x.n:0),0); // the amount of {S} spent to cast this spell
  if(s==='manaIt')return it?.paid??paidMana(it?.spent??byId(it?.id)?.spent); // mana spent to cast this spell or permanent
  if(s==='evx')return it?.subj?.x??null; // X of the spell of the trigger
  if(s==='fmh')return foes(p).filter(q=>q.hand.length>p.hand.length).length; // opponents with more cards in hand
  if(s==='tgSacrificed')return(cxo(it).sl||[]).reduce((n,i)=>n+(i.tu||0),0);
  if(s==='kkEv')return it?.subj?.kk||0; // how often that spell was kicked
  if(s==='scEv')return it?.subj?.sc||0; // colors of mana spent to cast that spell
  if(s==='Tpaid')return cxo(it).tg?.paid??null; // mana spent to cast the countered spell
  if(s==='lackEv')return Math.max(0,(it?.subj?.mv||0)-(it?.subj?.paid||0)); // how much less mana was spent to cast that spell than its mana value
  if(s==='rmv')return it?.rmv||0; // mana value of the creature returned to pay the web-slinging cost
  if(s==='manaEv')return it?.subj?.paid??null; // mana spent to cast the spell of the trigger
  if(s==='diedMine')return p.cdd||0; // creatures that died under your control this turn
  if(s==='discardedTurn')return p.dcn||0;
  if(s==='typesMine')return cardTypes(p.gy);
  if(s==='typesAll')return cardTypes(alive().flatMap(q=>q.gy));
  if(s==='typesOpp')return cardTypes(foes(p).flatMap(q=>q.gy));
  if(s==='cmdMV'||s==='cmdMVany'){ // greatest mana value of a commander you own: on the battlefield or in the command zone, or anywhere
    const zones=s==='cmdMV'?[p.cmd]:[p.cmd,p.hand,p.lib,p.gy,p.ex];
    return Math.max(0,...[...all().filter(i=>i.o===p.i),...zones.flat()].filter(i=>i.cmd).map(i=>card(i).cmc));
  }
  if(s==='foesOnMe')return (G.cb?.atks||[]).filter(a=>a.def===p.i&&a.pw==null&&byId(a.id)).length; // creatures attacking you
  if(s==='handsAll')return alive().reduce((n,q)=>n+q.hand.length,0);
  if(s==='colsEv')return it?.subj?.cols??null; // colors of the spell of the trigger
  if(s==='difpow')return new Set(p.bf.filter(i=>card(i).cr).map(pow)).size; // different powers among creatures you control
  if(typeof s==='string'&&s.startsWith('evh.'))return eventPlayer(it)?.hand.filter(i=>i.k!==HIDK&&fit(i,s.slice(4),p)).length??null; // cards in that player's hand that fit
  if(s==='dfHand')return defender(it)?.hand.length??0;
  if(s==='evHand')return eventPlayer(it)?.hand.length??null;
  if(typeof s==='string'&&/^(evc|dfc|ogy|tgh)\./.test(s)&&!/[+*]/.test(s)){
    const kind=s.slice(0,3),F=s.slice(4);
    if(kind==='ogy')return foes(p).reduce((n,q)=>n+(F==='Card'?q.gy.length:q.gy.filter(i=>fit(i,F,p)).length),0); // cards in your opponents' graveyards
    if(kind==='tgh')return Math.max(0,...p.bf.filter(i=>card(i).cr&&fit(i,F,p)).map(tou)); // greatest toughness
    const q=kind==='dfc'?defender(it):eventPlayer(it); // of the defending player, of "that player"
    return q?q.bf.filter(i=>fit(i,F,q)).length:kind==='dfc'?0:null;
  }
  // request 218
  if(typeof s==='string'&&!/[+*]/.test(s)){
    const F=s.slice(s.indexOf('.')+1);
    if(s.startsWith('evg.')||s.startsWith('dfg.')){ // cards in the graveyard of "that player" or the defending player
      const q=s[0]==='d'?defender(it):eventPlayer(it);
      return q?F==='Card'?q.gy.length:q.gy.filter(i=>fit(i,F,q)).length:null;
    }
    if(s==='myTurns')return p.tno||0; // turns of the game you have had, this one included
    if(s==='lostMine')return p.lost||0; // life you lost this turn
    if(s.startsWith('mvGY.'))return new Set(p.gy.filter(i=>F==='Card'||fit(i,F,p)).map(i=>card(i).cmc)).size; // different mana values among cards in your graveyard
    if(s.startsWith('foesHand.'))return foes(p).filter(q=>q.hand.length>=+F).length; // opponents with N or more cards in hand
    if(s.startsWith('gpw.'))return Math.max(0,...p.bf.filter(i=>card(i).cr&&fit(i,F,p)).map(pow)); // greatest power among your …
    if(s==='ocd')return foes(p).filter(q=>q.cdt===G.turns).length; // opponents dealt combat damage this turn
    if(s==='spc')return p.sp||0; // spells you cast this turn
    if(s==='gpo')return Math.max(0,...p.bf.filter(i=>card(i).cr&&i.id!==it?.id).map(pow)); // … among your other creatures
    if(s==='toMyGY')return p.cdg||0; // creatures, tokens too, put into your graveyard from the battlefield this turn
    if(s==='diedNt')return G.players.reduce((n,q)=>n+(q.cdn||0),0); // nontoken creatures that died this turn
    if(s==='diedMineNt')return p.cdn||0; // nontoken creatures of yours put into your graveyard from the battlefield this turn
    if(s==='mvMilled')return (cxo(it).ml||[]).reduce((n,id)=>{const w=where(id);return n+(w?card(w.c).cmc:0)},0);
  }
  // amounts for creatures whose size counts something (request 310)
  if(typeof s==='string'&&s.startsWith('sk.'))return it?.sac?.sk&&fit(it.sac.sk,s.slice(3),p)?1:0; // the permanent sacrificed as a cost fits
  if(s==='dty')return new Set((cxo(it).dc||[]).flatMap(i=>CARDTYPES.filter(t=>i.t?.split(' ').includes(t)))).size; // card types among the cards discarded this way
  if(s==='hq')return cxo(it).hq||0; // damage dealt to a player this way
  if(s==='exs')return cxo(it).exs||0; // excess damage dealt this way
  if(s==='hd')return cxo(it).hd||0; // damage dealt to permanents this way
  if(s==='rmd')return cxo(it).rmd||0; // counters removed this way
  if(s==='tk')return cxo(it).tk||0; // cards put into your hand this way
  if(s==='pwDiscarded')return cxo(it).dc?.at(-1)?.p??0;
  if(s==='pwSacrificed')return(cxo(it).sl||[]).reduce((n,i)=>n+(i.pw||0),0);
  if(s==='foesLost')return foes(p).filter(q=>q.lost>0).length; // opponents who lost life this turn
  if(s==='descended')return p.dscT===G.turns?p.dscN||0:0; // how often you descended this turn
  if(s==='untappedStart')return G.uls||0; // untapped lands the active player had when this turn began
  if(s==='fgm')return cxo(it).fgm??0; // mana value of the spell cast with fg
  if(s==='mn')return cxo(it).mn??0; // how many were chosen for "any number" (mny)
  if(s==='exMine')return p.ex.length; // cards you own in exile
  if(s==='foeLifeMax')return Math.max(0,...foes(p).map(q=>q.life));
  if(typeof s==='string'&&s.startsWith('tw!')){ // tw!FILTER!A!B: A if the target fitted before the effect, else B
    const v=s.split('!');return num(cxo(it).tw?.[v[1]]?v[2]:v[3],p,it);
  }
  if(typeof s==='string'&&s.startsWith('rest!')){ // rest!20!lifeMax: 20 minus the highest life total, below 0 too
    const [,a,b]=s.split('!'),x=num(a,p,it),y=num(b,p,it);
    return x==null||y==null?null:x-y;
  }
  if(typeof s==='string'&&/^(gyHi|gyPw|allPw|hx|Mx|p1on|gsym)\./.test(s)&&!/[+*]/.test(s)){
    const [kind]=s.split('.'),F=s.slice(kind.length+1),mv=L=>L.map(i=>card(i).cmc);
    const others=()=>p.bf.filter(i=>i.id!==it?.id&&fit(i,F,p)),powers=L=>L.filter(i=>fit(i,F,p)).map(i=>parseInt(card(i).p)||0);
    if(kind==='gyHi')return Math.max(0,...mv(p.gy.filter(i=>F==='Card'||fit(i,F,p)))); // greatest mana value in your graveyard
    if(kind==='gyPw')return Math.max(0,...powers(p.gy)); // greatest power among cards in your graveyard, in all graveyards
    if(kind==='allPw')return Math.max(0,...powers(alive().flatMap(q=>q.gy)));
    if(kind==='hx')return Math.max(0,...mv(others())); // greatest mana value among your other …
    if(kind==='Mx')return mv(others()).reduce((x,y)=>x+y,0); // their total mana value
    if(kind==='p1on')return p.bf.filter(i=>fit(i,F,p)).reduce((n,i)=>n+cnt(i,'p1'),0); // +1/+1 counters on your …
    if(kind==='gsym')return p.gy.reduce((n,i)=>n+symbols(card(i).cost).filter(x=>x.includes(F)).length,0); // mana symbols of a color in your graveyard
  }
  if(s==='mvDiscarded')return cxo(it).dc?.at(-1)?.mv??0;
  if(s==='targetHand')return G.players[it?.tf??cxo(it).tp]?.hand.length??null;
  if(typeof s==='string'&&s.startsWith('diff!')){
    const parts=s.split('!');
    if(parts.length!==3)return null;
    const a=num(parts[1],p,it),b=num(parts[2],p,it);
    return a==null||b==null?null:Math.max(0,a-b);
  }
  if(typeof s==='string'&&s.startsWith('sum!')){ // "the number of Elves you control plus the number of Elf cards in your graveyard"
    let n=0;
    for(const part of s.slice(4).split('!')){const v=num(part,p,it);if(v==null)return null;n+=v}
    return n;
  }
  if(s==='wkMine')return cxo(it).wkBy?.[p.i]||0; // creatures this player controlled that the sweep destroyed
  if(typeof s==='string'&&!/[+*]/.test(s)){
    const F=s.slice(s.indexOf('.')+1);
    if(s.startsWith('fewer.'))return foes(p).filter(q=>countOf(q,F)<countOf(p,F)).length; // opponents who control fewer than you
    if(s.startsWith('more.'))return foes(p).filter(q=>countOf(q,F)>countOf(p,F)).length;
    if(s.startsWith('ml.'))return (cxo(it).ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&fit(w.c,F,p)).length; // cards milled this way
    if(s.startsWith('fnd.'))return searchedCards(cxo(it),F,p).length; // cards found by the search
    if(s.startsWith('xl.')||s.startsWith('dl.'))return seenThisWay(cxo(it)[s[0]==='x'?'xl':'dc'],F,p); // cards exiled / discarded this way (request 286)
    if(/^(?:kl|kd|sl|cd)\./.test(s))return(cxo(it)[{kl:'kl',kd:'kl',sl:'sl',cd:'cd'}[s.slice(0,2)]]||[]).filter(i=>(s[1]!=='d'||s[0]==='c'||i.dd)&&(!F||fit(i,F,p))).length; // destroyed, died, sacrificed, countered this way
    if(s.startsWith('rv.'))return (cxo(it).rv||[]).map(id=>where(id)).filter(w=>w&&fit(w.c,F,p)).length; // cards revealed by rva
    if(s.startsWith('tg.'))return G.players[it?.tf??cxo(it).tp]?.gy.filter(i=>fit(i,F,p)).length??null; // in the target player's graveyard
    if(s.startsWith('gx.'))return [...p.gy,...p.ex.filter(i=>i.o===p.i&&i.fdx==null)].filter(i=>fit(i,F,p)).length; // yours in exile and in your graveyard
  }
  if(typeof s==='string'&&s.startsWith('tn.')&&!/[+*]/.test(s))return G.players[it?.tf??cxo(it).tp??p.i].bf.filter(i=>fit(i,s.slice(3),p)).length;
  if(typeof s==='string'&&/^(?:knS$|(?:kn|cts|ctn)\.|ctx:)/.test(s)&&!/[+*]/.test(s))return counterAmount(s,p,it);
  if(s==null||s==='')return 1;if(/^\d+$/.test(s))return +s;if(s==='pty')return partySize(p);
  if(s.startsWith('if~'))return ifAmount(s,p,it);
  const m=s.match(/^(.*?)([*+])(-?[\d.]+)$/);if(m){const b=num(m[1],p,it);return b==null?null:m[2]==='*'?Math.floor(b*m[3]):Math.max(0,b+ +m[3])}
  if(s[0]==='k'&&/^k\d+\/\d+$/.test(s)){const[a,b]=s.slice(1).split('/');return it?.kick?+a:+b}
  const u=it?.subj;
  switch(s){case'x':return it?.x??null;case'fdl':return(cxo(it).fdl||[]).length;case'ms':return it?.ms??null;case'@':case'evamt':return it?.amt??null;case'tp':case'tt':case'tm':{
    // A counter effect binds the stack object. Otherwise lowercase prefers the event.
    const ref=cxo(it).countered??u??cxo(it).tg;
    if(ref&&ref===u&&s!=='tm'){const now=powerNow(u.id,u.objectId,s==='tp'?'p':'q');if(now!=null)return now}
    return ref?.[s==='tp'?'p':s==='tt'?'q':'mv']??null;
  }
    case'sp':return it?.sac?.p??null;case'st':return it?.sac?.q??null;case'sm':return it?.sac?.mv??null;case'ang':return it?.sac?(it.sac.ang?it.sac.q:1):null;
    case'Tp':return cxo(it).tg?.p??null;case'Tt':return cxo(it).tg?.q??null;case'Tm':return cxo(it).tg?.mv??null;case'Tc':return cxo(it).tg?.cc??null;case'lg':return p.gained||0;case'o2d':return foes(p).filter(q=>(q.dw||0)>=2).length;case'o2l':return foes(p).filter(q=>(q.le||0)>=2).length;case'gp':return Math.max(0,...p.bf.filter(i=>card(i).cr).map(pow));case'gpn':return Math.max(0,...p.bf.filter(i=>card(i).cr&&!card(i).t.includes('Human')).map(pow));case'gpa':return Math.max(0,...(G.cb?.atks||[]).filter(a=>a.id!==it?.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i).map(pow));case'oat':return(G.cb?.atks||[]).filter(a=>a.id!==it?.id&&byId(a.id)?.c===p.i).length;case'mxd':return G.mxd||0;case'isc':return p.isc||0;case'qc':{const x=it?.sac||byId(it?.id);return it?.sac?.qc??(!x&&it?.subj?.id===it?.id?it?.subj?.oc||0:ownCtr(x))} /* gone: as it last was */case'cv':return Math.min(3,new Set(sources({...p,bf:p.bf.map(i=>({...i,tap:0}))}).flatMap(s=>s.c.length<5?[...s.c]:['W','U','B'])).size);case'eau':return(it?.au||[]).filter(c=>c===p.i).length;case'kk':return it?.kick||0;
    case'evid':return it?.subj?.id??-1; // the object of the event, for no#evid
    case'gst':return G.pgyT===G.turns?G.pgyN:0;/* permanents put into a graveyard from the battlefield this turn (gravestorm) */
    case'stm':return Math.max(0,(it?.subj?.san??1)-1);/* spells cast before the spell of the event this turn */
    case'dvk':return byId(it?.id)?.dvk||0;/* X divided evenly among the targets, rounded down */case'xdv':return Math.floor((it?.x||0)/(cxo(it).tn||1));case'eo':return foes(p).length;case'sid':return it?.id??0;case'enu':return p.enu?.t===G.turns?p.enu.n:0;case'mel':return new Set((G.cb?.atks||[]).filter(a=>byId(a.id)?.c===p.i&&G.players[a.def]).map(a=>a.def)).size;case'dwn':return p.dw||0;case'nbx':return Math.max(0,(G.cb?.bl[it?.id]?.length||0)-1);case'op':case'oq':{const k=s==='op'?'p':'q',i=it?.id!=null&&byId(it.id);return i?(k==='p'?pow:tou)(i):it?.id!=null?G.lk?.[it.id]?.[k]??null:null}case'dn':return G.died||0;case'hn':return p.hand.length;case'lsz':return p.lib.length;case'fo':return foes(p).length;case'sc':return p.sp||0;case'sa':return G.players.reduce((a,q)=>a+(q.sp||0),0);case'nh':return p.hand.length;case'oll':return foes(p).reduce((a,q)=>a+(q.lost||0),0);case'atn':return(G.cb?.atks||[]).filter(a=>byId(a.id)?.c===p.i).length;case'shr':{const S=u&&byId(u.id);if(!S)return 0;const T=x=>(card(x).t.split('Creature ')[1]||'').split(' ').filter(Boolean),A=T(S);return(G.cb?.atks||[]).filter(a=>a.id!==S.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i&&T(i).some(t=>A.includes(t))).length}case'sct':{const S=u&&(byId(u.id)||u),T=x=>(card(x).t.split('Creature ')[1]||'').replace(/^— /,'').split(' ').filter(Boolean);if(!S||!S.k)return 0;const A=T(S);return A.length?p.bf.filter(i=>card(i).cr&&T(i).some(t=>A.includes(t))).length:0}case'wk':return cxo(it).wk||0;case'mho':return Math.max(0,...foes(p).map(q=>q.hand.length));case'mxl':return Math.max(0,...foes(p).map(q=>q.lost||0));case'hdf':return Math.max(0,...foes(p).map(q=>q.hand.length-p.hand.length));case'otl':return foes(p).reduce((a,q)=>a+q.bf.filter(i=>card(i).land&&i.tap).length,0);case'cct':return Object.values(p.tax||{}).reduce((a,b)=>a+b/2,0);case'c1':{const i=byId(it?.id);/* a permanent that is gone: its counters as it left */return!i&&u?.id===it?.id&&u?.p1c!=null?u.p1c:cnt(i||it,'p1')};case'cs':return allC(byId(it?.id)||it);case'tc':return u?.p1c??null;case'tca':return u?.cc??null;case'tcn':return p.bf.reduce((a,i)=>a+(card(i).cr?cnt(i,'p1'):0),0);case'net':return p.bf.filter(i=>card(i).cr&&!isTok(i)&&i.ent===G.turns).length;case'po':return foes(p).reduce((a,q)=>a+(q.pm?.poison||0),0);case'pen':return p.pm?.energy||0;case'pex':return p.pm?.experience||0}if(s.startsWith('c:'))return cnt(byId(it?.id)||it,s.slice(2))
  ;if(s[0]==='v'){let n=0;for(const i of p.bf){for(const x of symbols(card(i).cost))if([...s.slice(1)].some(k=>x.includes(k)))n++;for(const f of card(i).fx)if(f.op==='dvp')n++}return n}
  if(s.startsWith('etn.'))return p.etl?.t===G.turns?p.etl.L.filter(i=>fit(i,s.slice(4),p)).length:0;
  if(s.startsWith('nx.'))return p.bf.filter(i=>i.id!==(it?.nid??it?.id)&&fit(i,s.slice(3),p)).length;
  if(s.startsWith('oat.'))return(G.cb?.atks||[]).filter(a=>a.id!==it?.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i&&fit(i,s.slice(4),p)).length;
  if(s.startsWith('P.')||s.startsWith('T.'))return p.bf.filter(i=>card(i).cr&&fit(i,s.slice(2),p)).reduce((n,i)=>n+Math.max(0,s[0]==='P'?pow(i):tou(i)),0); // total power or toughness
  if(s.startsWith('O.'))return foes(p).reduce((n,q)=>n+q.bf.filter(i=>fit(i,s.slice(2),q)).length,0); // permanents your opponents control
  if(s[0]==='n')return p.bf.filter(i=>fit(i,s.slice(1),p)).length;
  if(s==='alent')return all().filter(i=>i.o===p.i&&i.c!==p.i).length; // yours, but someone else controls it
  if(s[0]==='a')return all().filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='g')return p.gy.filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='h')return Math.max(0,...p.bf.filter(i=>fit(i,s.slice(1),p)).map(i=>card(i).cmc));
  if(s[0]==='M')return p.bf.filter(i=>fit(i,s.slice(1),p)).reduce((a,i)=>a+card(i).cmc,0);
  return null;
}
