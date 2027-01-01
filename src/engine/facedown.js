// ---- face-down permanents: morph, manifest, cloak ----
const INCUBATOR='{Incubator~~~~Token Artifact Incubator~a2|¦itr‚S';
const isIncubator=i=>isTok(i)&&!i.vr&&card(i).t.includes('Incubator')&&!card(i).cr;
// N:ntu: permanents the opponents of its controller control can't be turned face up during that player's turn (Karlov Watchdog)
const staysDown=i=>foes(G.players[i.c]).some(q=>G.active===q.i&&stat(q,'ntu').length);
// Turn it face up. Megamorph's counter only comes with the megamorph cost. x: the X paid for that
function turnUp(p,i,paid,x){
  if(staysDown(i)){log(p.i,'It can’t be turned face up during this turn.','q');return false}
  delete i.vr;delete i.mf;delete i.fdk;delete i.sn;
  if(i.vr1){i.vr=i.vr1;delete i.vr1}
  const m=morphOf(card(i));
  log(p.i,`${vai(p)?p.name+' turns':'You turn'} ${card(i).n} face up.`,'q');
  if(card(i).loy!=null&&i.loy==null)i.loy=card(i).loy;
  if(paid&&m?.a[1]==='m')put(i,'p1',1);
  p.tup=G.turns; // "if you turned a permanent face up this turn" (condition tupd)
  i.tuT=G.turns;
  // tux: "as ~ is turned face up" happens at once, tu is the trigger
  for(const f of fl(i,'tux'))apply(f,p,i,undefined,{id:i.id,g:G.nid++});
  queue(p,i,fl(i,'tu'),{subj:info(i),...(x!=null&&{x})});
  ev('tuY',p,i,info(i));
  for(const q of alive())ev('tuA',q,i,info(i));
  return true;
}
// An instant or sorcery card is only revealed when an effect would turn it up (CR 701.40g).
const printedCard=i=>i.k0||i.k?dbk(i.k0||i.k):card0({...i,vr:null}); // a token has no card
const canTurnUp=i=>i.vr==='fd'&&!!printedCard(i)?.perm&&!staysDown(i);
// Put a card onto the battlefield face down as a 2/2 creature (CR 701.40, 701.58). HOW: c cloaked, x put there by another
// effect (it is not manifested: no turning up for its mana cost), t tapped. KIND: what it is instead, "TYPE/P/Q". c: who controls it
function faceDown(p,i,how,kind){
  const r=move(i,'bf',{c:p.i,mf:how.includes('c')?'c':how.includes('x')?'x':'m',fdk:kind,tap:how.includes('t')?1:0});
  if(!r)return null;
  const what=kind?fdName(kind):'a 2/2 creature';
  log(p.i,how.includes('x')?`A card enters face down as ${what}${vai(p)?' for '+p.name:''}.`:`${vai(p)?p.name+(how.includes('c')?' cloaks':' manifests'):how.includes('c')?'You cloak':'You manifest'} a card as a 2/2 creature.`,p.i!==HU?'bad':'');
  etb(r);return byId(r.id)||null;
}
// "Artifact Creature Cyberman/2/2" in words: a 2/2 Artifact Creature Cyberman
const fdName=kind=>{const [t,a,b]=kind.split('/');return a==null?'a '+t.replace(/^Land — /,'')+' land':`a ${a}/${b} ${t}`};
// Turn a face-up permanent face down. A double-faced card can't be (CR 712.17). What changed it otherwise comes back when it is turned up.
const canTurnDown=i=>i.vr!=='fd'&&!(/^[zm]$/.test(i.vr||'')&&i.vr0==='fd')&&!printedCard(i)?.back&&!card(i).back&&!card(i).front;
function turnDown(p,i,kind){
  if(!canTurnDown(i)){if(i.vr!=='fd')log(p.i,`${card(i).n} can’t be turned face down.`,'q');return false}
  log(p.i,`${card(i).n} is turned face down${kind?` (${fdName(kind)})`:''}.`,i.c===HU&&p.i!==HU?'bad':'q');
  if(/^[zm]$/.test(i.vr||''))i.vr0='fd';else{if(i.vr)i.vr1=i.vr;i.vr='fd'}
  i.mf='x';if(kind)i.fdk=kind;else delete i.fdk;
  delete i.sn;
  return true;
}
// what turning it face down is worth to p
const downWorth=(p,i,kind)=>canTurnDown(i)?(val({...i,vr:'fd',mf:'x',fdk:kind||undefined})-val(i))*(i.c===p.i?1:-1):0;
// tdn,WHO,FILTER,KIND. WHO: S ~, T a target, * any number of targets, O each other nontoken permanent that fits
const downFits=(p,f,i,self)=>(!f.a[1]||fit(i,f.a[1],p))&&(i.c===p.i||!has(i,'X'))&&i.vr!=='fd';
function turnsDown(f,p,src,t){
  const [who,flt,kind]=f.a;
  const L=who==='S'?[byId(src.id)]:who==='O'?all().filter(i=>i.id!==src.id&&!isTok(i)&&fit(i,flt||'Creature',p)):
    f.tgs?f.tgs.map(byId):[t];
  for(const i of L)if(i&&(who==='S'||who==='O'||(!flt||fit(i,flt,p))&&!prot(i,{...src,c:p.i})))turnDown(p,i,kind);
}
// Give the cards of a shuffled face-down pile new ids: nobody can tell which of them is which. A commander keeps its own, the tax
// it costs belongs to it.
function shufflePile(L){shuffle(L);for(const i of L)if(!i.cmd)i.id=G.nid++;return L}
// pil,WHAT,HOW: exile these cards in a face-down pile, shuffle it, then manifest (m) or cloak (c) them, t: tapped.
// WHAT: S ~ and the top card of your library, c a target creature and the top two, T the creature cards in a target player's graveyard,
// D any number of your face-up creatures with disguise
function facePile(f,p,src,t,it,sn){
  const [what,how]=f.a;let L=[];
  if(what==='S'){const me=byId(src.id);L=[...(me?[me]:[]),...p.lib.slice(0,1)]}
  else if(what==='c'){if(!t||!fit(t,'nontoken.own',p)||prot(t,{...src,c:p.i}))return;L=[t,...p.lib.slice(0,2)]}
  else if(what==='T'){const q=G.players[f.tf];if(q)L=q.gy.filter(i=>card(i).cr)}
  else{
    const C=p.bf.filter(i=>!i.vr&&!isTok(i)&&morphOf(card(i))?.a[1]==='d');
    for(let k=0;C.length;k++){
      // a computer player hides what has an ability for being turned up, and only if it can afford that
      const best=C.findIndex(i=>fl(i,'tu').length&&i.tuT!==G.turns&&lands(p)>=5);
      const o=rulePick(p,['pile',src.id,it.g,k],`${sn} — which creatures go into the pile?`,[...C.map(i=>card(i).n),'No more'],best<0?C.length:best,null,[...C.map(cardChoice),null]);
      if(o>=C.length)break;
      L.push(...C.splice(o,1));
    }
  }
  if(!L.length)return;
  const ids=L.map(i=>i.id);
  together(()=>{for(const i of L)move(i,'ex',{force:1})});
  const P=ids.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c);
  if(what!=='D'&&what!=='T')log(p.i,`${sn}: ${P.length} cards are exiled in a face-down pile and shuffled.`,'q');
  for(const i of shufflePile(P))faceDown(p,i,how);
}
// fdp,WHO,FLAGS,KIND: put cards onto the battlefield face down without manifesting them. WHO: J the card the trigger is about, S ~,
// M the creature cards milled this way, H any number of cards from your hand, l2 the top two cards of that player's library.
// FLAGS: o under its owner's control, t tapped, p only a permanent card, u then turn it face up, c your choice, face up or down
function putsDown(f,p,src,it,X,sn,N){
  const [who,flags='',kind]=f.a;let L=[];
  if(who==='J'||who==='S'){const w=where(who==='S'?src.id:it?.subj?.id);if(w&&(w.z==='gy'||w.z==='ex'))L=[w.c]}
  else if(who==='M')L=(X.ml||[]).map(id=>where(id)).filter(w=>w&&(w.z==='gy'||w.z==='ex')&&card(w.c).cr).map(w=>w.c);
  else if(who[0]==='l')L=(G.players[it?.xc??-1]?.lib||[]).slice(0,N(who.slice(1)));
  else if(who==='H'){
    const C=[...p.hand];
    for(let k=0;C.length;k++){
      // a computer player keeps the cards it can cast and that are worth more than a 5/5
      const best=C.findIndex(i=>card(i).land&&lands(p)>5||card(i).cmc<5);
      const o=rulePick(p,['handDown',src.id,it.g,k],`${sn} — which cards go face down onto the battlefield?`,[...C.map(i=>card(i).n),'No more'],best<0?C.length:best,null,[...C.map(cardChoice),null]);
      if(o>=C.length)break;
      L.push(...C.splice(o,1));
    }
  }
  if(flags.includes('p'))L=L.filter(i=>dbk(i.k)?.perm);
  for(const i of L){
    const q=flags.includes('o')?G.players[i.o]:p;
    if(flags.includes('c')&&!rulePick(p,['faceWay',src.id,it.g],`${sn} — ${card(i).n}: face up or face down?`,['Face up','Face down'],0)){
      const r=move(i,'bf',{c:q.i});if(r){log(q.i,`${sn}: ${card(r).n} returns to the battlefield.`,'q');etb(r)}continue;
    }
    const r=faceDown(q,i,'x'+(flags.includes('t')?'t':''),kind);
    if(r){X.tok=r.id;if(flags.includes('u')&&canTurnUp(r))turnUp(q,r,false)}
  }
}
// mnl,N,K,HOW,REST: look at the top N cards, put K of them face down (HOW m manifested, c cloaked), the rest b on the bottom in a random
// order or e on the top or the bottom, as you like
function manifestOf(f,p,src,it,sn,N){
  const L=p.lib.slice(0,N(f.a[0])),take=[];
  for(let k=0;k<N(f.a[1])&&L.length;k++){
    const best=L.reduce((b,i,j)=>manifestWorth(p,i)>manifestWorth(p,L[b])?j:b,0);
    take.push(...L.splice(L.length>1?rulePick(p,['manifestOf',src.id,it.g,k],`${sn} — which card goes face down onto the battlefield?`,L.map(x=>card(x).n),best,null,L.map(cardChoice)):0,1));
  }
  const low=f.a[3]!=='e'||L.length&&rulePick(p,['manifestRest',src.id,it.g],`${sn} — the other card: ${L.map(x=>card(x).n).join(', ')}`,['On top','On the bottom'],hv(p,L[0])>1?0:1);
  const ids=new Set(L.map(i=>i.id));
  p.lib=p.lib.filter(i=>!ids.has(i.id));
  if(low)p.lib.push(...shuffle(L)||L);else p.lib.unshift(...L);
  for(const i of take)faceDown(p,i,f.a[2]||'m');
}
// Who may look at a face-down permanent: its controller, with N:lkf everybody else's (N:lkf,O: only opponents'), until end of turn
// (lkd,E) or this one for as long as it stays the same object (lkd with a target)
// p is undefined for a spectator (view of seat -1), who sees none
const seesDown=(p,i)=>!!p&&(i.c===p.i||p.lkt!=null&&p.lkt===G.turns||!!i.sn?.includes(p.i)||stat(p,'lkf').length>0);
// lkd,WHO: T a target face-down creature, P those a target player controls, C those attacking or blocking, E all until end of turn
function looksDown(f,p,src,t,sn){
  if(f.a[0]==='E'){p.lkt=G.turns;return}
  const L=(f.a[0]==='T'?[t]:f.a[0]==='P'?G.players[f.tf]?.bf||[]:all().filter(i=>fit(i,'atkr',p)||fit(i,'blkr',p))).filter(i=>i?.vr==='fd'&&(f.a[0]!=='T'||!prot(i,{...src,c:p.i})));
  // what it is isn't logged: everybody reads the log
  for(const i of L)if(!i.sn?.includes(p.i))(i.sn??=[]).push(p.i);
  if(L.length)log(p.i,`${sn}: ${vai(p)?p.name+' looks':'you look'} at ${L.length} face-down card${L.length>1?'s':''}.`,'q')
}
// which card a computer player puts face down: a creature it can turn up later, otherwise the card it needs least
function manifestWorth(p,i){
  const c=card(i),v=hv(p,i);
  return c.cr?2+val({...i,c:p.i})-Math.max(0,c.cmc-lands(p)-1)*.7:c.land?1:1.5-v*.3;
}
// what a computer player gains when its face-down permanent is turned up
const upGain=i=>val({...i,vr:null,mf:null,fdk:null})-val(i)+(fl({...i,vr:null},'tu').length?1:0);
