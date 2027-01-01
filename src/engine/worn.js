// What a permanent is attached to, seen from the Aura or Equipment, and the other way round (requests 456-463).

// `$$` in an ability that an Aura or Equipment gives (N:ga, N:gt) is that Aura or Equipment itself. It is replaced by its
// id and object id as the ability is handed out, so the ability still knows the right object when it resolves.
const wornRef=s=>s.id+'_'+(s.objectId??0);
const withGiver=(rule,s)=>rule.includes('$$')?rule.split('$$').join(wornRef(s)):rule;
function wornBy(ref){
  const [id,o]=String(ref).split('_').map(Number),i=byId(id);
  return i&&(i.objectId??0)===o?i:null;
}
// the permanent ~ is attached to
const hostOf=s=>{const me=s?.id!=null?byId(s.id)||s:s;return me?.at!=null?byId(me.at)||null:null};

// Costs &W!MODE!WHAT: s sacrifice, x exile, u unattach, t tap the permanent WHAT ($$, S for the source of the ability or H for what that is attached to).
const wornCostItem=(x,self)=>{const me=byId(self?.id??self);return x.worn.ref==='S'?me:x.worn.ref==='H'?me&&hostOf(me):wornBy(x.worn.ref)};
function wornCostOk(p,x,self){
  const i=wornCostItem(x,self),m=x.worn.m;
  if(!i||x.worn.ref==='H'&&m==='s'&&sacrificeBanned(p))return false;
  if(m==='u')return i.at!=null;
  return i.c===p.i&&(m!=='t'||!i.tap)&&(m!=='s'||!unsacrificed(i));
}
const wornCostWorth=(x,self)=>{const i=wornCostItem(x,self);return !i?0:x.worn.m==='t'?.1:x.worn.m==='u'?.6:val(i)*.6};
// &W!MODE!$$!b: that permanent, not the creature, is the source of what the ability does ("~ deals 2 damage to any target")
const abilitySource=(i,a)=>({...(a.ex?.worn?.by&&wornBy(a.ex.worn.ref)||i)});
function payWornCost(p,x,self,r){
  const i=wornCostItem(x,self);
  if(!i)return;
  const m=x.worn.m;
  if(m==='u'){comesOff(i);return}
  if(m==='t'){i.tap=1;btEv(p,i);return}
  log(p.i,`${card(i).n} is ${m==='s'?'sacrificed':'exiled'}.`,'q');
  const was=info(i);
  if(m==='s')sacr(i);else move(i,'ex',{force:1});
  r.worn=was;
  if(m==='s')r.sac??=was;
}
// ~ stops being attached without leaving the battlefield
function comesOff(i){
  const h=hostOf(i);
  i.at=null;
  if(h)log(i.c,`${card(i).n} comes off ${card(h).n}.`,'q');
  if(card(i).fx.some(f=>f.op==='moon'||f.op==='lza')&&h)syncAuras(h);
  if(card(i).bea||h?.wear)syncWear();
  unattached(i,h);
}
// xun: "whenever ~ becomes unattached from a permanent", xat: "whenever ~ becomes attached to a creature"
function unattached(i,h){if(h&&card(i).wo)queue(G.players[i.c],i,fl(i,'xun'),{subj:info(h)})}
function nowAttached(i,h){if(card(i).wo&&card(h).cr)queue(G.players[i.c],i,fl(i,'xat'),{subj:info(h)})}
// flag S of N:A: "equipped creature can't be sacrificed"
const unsacrificed=i=>!!G.at&&i.at==null&&atts(i).some(s=>card(s).fx.some(f=>f.op==='A'&&f.tr==='N'&&(f.a[3]||'').includes('S')&&(!f.cnd||cond(f.cnd,G.players[s.c],s))));

// op giv,WHAT($$),DO: h return it to its owner's hand, d destroy it, s its controller sacrifices it, q put one of its own counters on it, r remove one, rd remove one and
// destroy it when none is left
function toGiver(f,p,it,sn){
  const i=wornBy(f.a[0]),k=f.a[1];
  if(!i)return;
  if(k==='h'){log(p.i,`${card(i).n} returns to its owner’s hand.`,'q');move(i,'hand')}
  else if(k==='d')strike(i,'d',p,it,sn);
  else if(k==='s')sacr(i);
  else if(k==='q')put(i,'qc',1);
  else if(k[0]==='r'){if(cnt(i,'qc'))cxo(it).did=1;take(i,'qc',1);if(k==='rd'&&!cnt(i,'qc'))strike(i,'d',p,{},sn)}
}
// op gea,DO,FILTER,TO[,A]: a attach all of them you control (A: all on the battlefield) to TO, u unattach all of them from TO, d destroy all of them attached to TO.
// TO: S this creature, J the creature of the event, Z the creature named or targeted before, X the permanent this card is attached to
function massGear(f,p,src,it,X,sn){
  const [k,flt,to,whose]=f.a,h=to==='S'?byId(src.id):to==='J'?byId(it?.subj?.id):to==='X'?hostOf(src):byId(X.tg?.id);
  if(!h||to==='Z'&&X.tg.objectId!=null&&(h.objectId??0)!==X.tg.objectId)return;
  if(k==='a'){for(const i of(whose==='A'?all():p.bf).filter(i=>i!==h&&i.at!==h.id&&fit(i,flt,p)&&canHold(h,i)))attach(i,h);return}
  const L=atts(h).filter(i=>fit(i,flt,p));
  if(k==='u'){for(const i of L)comesOff(i);sba();return}
  together(()=>{for(const i of L)strike(i,'d',p,it,sn)});
}
// op enx,c,WHO,FLAGS: WHO (Y you, X the player of the event) gains control of the attached permanent until end of turn; u untap it, H haste
function lendHost(f,p,src,it,sn){
  const i=hostOf(src),q=f.a[1]==='X'?G.players[it?.xc??-1]:p,w=f.a[2]||'';
  if(!i||!q||q.dead)return;
  gainControl(i,q.i,'e',src);
  if(i.c!==q.i)return;
  log(p.i,`${sn}: ${nm(q)} ${vai(q)?'gains':'gain'} control of ${card(i).n} until end of turn.`,'q');
  if(w.includes('u')&&i.tap)unt(i);
  if(w.includes('H'))grantUntilCleanup(i,'H');
}
// Amounts: at.AMOUNT is counted for the attached permanent by its controller ("for each card in its controller's hand"),
// at.mv its mana value, at.cols the number of its colors; gv.$$ the own counters of the card that gave the ability, curs the Curses attached to the player ~ enchants.
function wornAmount(s,it){
  if(s.startsWith('gv.')){const i=wornBy(s.slice(3));return i?cnt(i,'qc'):0}
  if(s==='curs'){const me=byId(it?.id)||it;return me?.atp==null?0:all().filter(x=>x.atp===me.atp&&/\bCurse\b/.test(card(x).t)).length}
  const h=hostOf(it);
  if(h&&s==='at.mv')return card(h).cmc||0;
  if(h&&s==='at.cols')return[...new Set(card(h).col||'')].filter(k=>'WUBRG'.includes(k)).length;
  return h?num(s.slice(3),G.players[h.c],h)||0:0;
}
