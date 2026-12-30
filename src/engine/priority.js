// stops: G.stops[seat]={active seat: bits of the phases} (1 untap, 2 upkeep, 4 draw, 8 main 1, 16 combat, 32 main 2, 64 end).
// Each phase of a turn has a task {t:'stp',k,p}; there the game halts for every human with a stop on it, in turn order, until each passes.
// On your own turn only untap/upkeep and end can stop (you decide in your main phases anyway). G.mom[seat]: seconds of the "Moment!"
// window that seat gets when someone else's triggered ability is put on the stack (0 or missing: none).
const STPB=[3,3,4,8,16,32,64];
// A phase stop and an available response share one seat in turn order.
function windowSeats(t){
  const requested=stopSeats(t.k,t.p);
  if(!t.beforeBlocks||!G.cb)return requested;
  return apnapSeats(t.p).filter(k=>requested.includes(k)||
    (!G.players[k].ai&&(G.fullPriority?.[k]||canAnswer(G.players[k]))));
}
// Stops for one combat, set by each player and gone when it ends: G.cstop[seat] = bits 1 before blocks, 2 before damage
// (also between first-strike and regular damage), 4 after damage. A window knows its bit as t.cs. Where someone holds the
// game, the players get priority one after the other (t.ord); "pass for this combat" (G.cpass) ends at an own stop.
const held=(k,t)=>!!(t.cs&&(G.cstop?.[k]&t.cs));
function askSeats(t){
  const base=t.afterStack?apnapSeats().filter(k=>G.fullPriority?.[k]):t.bw?combatResponders(t.p):windowSeats(t);
  return t.cs?apnapSeats(t.p).filter(k=>!G.players[k].ai&&(base.includes(k)||held(k,t))):base.filter(k=>!G.players[k].ai);
}
// (re)opens a window: who is asked, and whether in turn order
function openWindow(t){t.w=askSeats(t);delete t.pd;t.ord=t.w.some(k=>held(k,t))||undefined}
// drops everyone who no longer needs to be asked
function settleWindow(t){
  if(!t.w)openWindow(t);
  for(const k of t.w)if(G.cpass?.[k]&&held(k,t))delete G.cpass[k];
  return t.w=t.w.filter(k=>!G.players[k].ai&&!G.players[k].dead&&!G.cpass?.[k]);
}
function stopSeats(k,a){const n=G.players.length,w=[];if(!G.stops)return w;
  for(let j=0;j<n;j++){const q=G.players[(a+j)%n];if(q.ai||q.dead||q.i===a&&k!==1&&k!==2&&k!==6)continue;if(G.fullPriority?.[q.i]||((G.stops[q.i]?.[a]|0)&STPB[k]))w.push(q.i)}return w}
const stopNow=()=>{const t=G.tasks[0];return(!G.mine||t?.afterStack)&&!G.stack.length&&t?.t==='stp'&&t.w?.length?t:null};
// Identical triggers of one card put on the stack together (Noxious Ghoul and 13 Zombies) share one window: the
// first one opens it, the others below it in the same batch don't open their own (mwx).
const trKey=it=>it.trig&&it.c?it.c.id+'|'+it.p+'|'+JSON.stringify((it.fx||[]).map(f=>[f.op,f.a])):null;
// CR 101.4, 603.3b. Only order newly collected triggered abilities.
// Previously stacked objects, spells and activated abilities keep their positions.
function apnapSeats(start = G.active) {
  const n = G.players.length, seats = [];
  for (let j = 0; j < n; j++) {
    const k = (Math.max(0, start) + j) % n;
    if (!G.players[k].dead) seats.push(k);
  }
  return seats;
}
// cri: "whenever you commit a crime" (request 262, CR 700.13): a spell or ability of yours targets an opponent, a spell,
// ability or permanent an opponent controls or a card in an opponent's graveyard. Looked at once for each, when it waits
// on the stack with all its targets. A copy targets nothing new.
function crimes() {
  for (const it of [...G.stack]) {
    if (it.crd || it.copy) continue;
    const p = G.players[it.p];
    if (!p || !p.ai && p.tr.some(t => t.ann === it.id)) continue; // still choosing
    const foe = k => k != null && k !== p.i,
      ids = (it.fx || []).flatMap(f => f ? [...(f.tgs || []), f.tg, f.tf != null ? 'P' + f.tf : null] : []);
    const w = it.ctr ?? (it.trig ? it.it?.ctr : null);
    if (w == null && ids.every(id => id == null)) continue; // nothing is targeted (yet)
    it.crd = 1;
    if (ids.some(id => {
      if (typeof id === 'string') return foe(+id.slice(1));
      if (id == null || id < 0) return false;
      const x = where(id);
      return x && (x.z === 'bf' ? foe(x.c.c) : x.z === 'gy' && foe(x.c.o));
    }) || w != null && foe(G.stack.find(s => s.id === w)?.p)) commitCrime(p, it.it?.g ?? it.id);
  }
}
function commitCrime(p, key) {
  if (p.crk === key) return; // another step of the same ability
  p.crk = key;
  p.crT = G.turns;
  evp('cri', p);
}
function prepareStack() {
  // A skipped or declined last instruction can leave the queue without apply().
  if(G.spellEnds||G.afterChoices)sba();
  soleTarget(G.stack.at(-1));
  crimes();
  if (!G.pendingTriggers) return;
  const seats = apnapSeats(), batch = [];
  G.pendingTriggers = false;
  G.stack = G.stack.filter(it => {
    if (!it.pendingAP) return true;
    delete it.pendingAP;
    if (seats.includes(it.p)) batch.push(it);
    return false;
  });
  // Stable sort preserves each controller's chosen order. Triggers on
  // another ability triggering form the second APNAP pass.
  const rank = it => (it.it?.onTrigger ? seats.length : 0) + seats.indexOf(it.p);
  batch.sort((a,b) => rank(a) - rank(b));
  for (const it of batch) G.stack.push(it);
  // In manual mode controllers select their own resolution order.
  const choices = [];
  for (let i = 0; i < batch.length;) {
    let end = i + 1;
    while (end < batch.length && rank(batch[end]) === rank(batch[i])) end++;
    const h = batch[i].p;
    if (end > i + 1 && !G.players[h].ai && G.fullPriority?.[h]) {
      const entries = batch.slice(i, end).reverse();
      if (entries.some(x => trKey(x) !== trKey(entries[0]) || x.fx?.some(f => f.tg != null || f.tf != null)))
        choices.push({t:'trOrder', h, entries:entries.map(x => x.id)});
    }
    i = end;
  }
  G.prompts.unshift(...choices);
}
function markAbility(it) {
  bindTargets(it);
  if (it.ab) G.priorityStart = it.p;
  else { it.pendingAP = true; G.pendingTriggers = true; }
  return it;
}

// CR 117.3–4. A window belongs to a single visit to the top of the stack.
// Passing on X before a response never passes on X after that response.
function manualCombatStop(p,cs){
  const t={t:'stp',p:p.i,k:4,afterStack:true,cs};
  openWindow(t);
  if(t.w.length)G.tasks.unshift(t);
}
function combatResponders(start){
  return apnapSeats(start).filter(k=>!G.players[k].ai&&(G.fullPriority?.[k]||canAnswer(G.players[k])));
}
// "Pass for this combat" (G.cpass) ends for seat k when a spell, an activated ability or a targeted trigger is put on the
// stack. Triggers without a target, and k's own triggers, are nothing new to k: they resolve without asking again.
const combatNews = (it, k) => !it.trig || !!it.ab ||
  it.p !== k && (it.fx || []).some(f => f.tg != null || f.tgs || f.tf != null);
const passesCombat = k => !!G.cpass?.[k]; // G.cpass goes when the combat is over
function priorityWindow(it) {
  if (G.priority && G.priority.id === it.id) return G.priority;
  for (const k in G.cpass) if (combatNews(it, +k)) delete G.cpass[k];
  const start = G.priorityStart ?? (it.trig && !it.ab || it.copy ? G.active : it.p);
  delete G.priorityStart;
  const seat = apnapSeats(start)[0];
  const stop = G.tasks[0];
  if (stop?.t === 'stp' && stop.w) {
    // An action during an empty-stack stop invalidates earlier passes.
    openWindow(stop);
  }
  delete it.okh;
  delete it.hold;
  delete it.mw;
  delete it.mwe;
  delete it.mwt;
  if (!it.grouped) delete it.mwx;
  return G.priority = { id: it.id, seat, passed: [], seq: G.prioritySeq = (G.prioritySeq || 0) + 1 };
}
function passStack(seat) {
  const it = G.stack.at(-1), w = G.priority;
  if (!it || !w || w.id !== it.id || w.seat !== seat || w.passed.includes(seat)) return false;
  w.passed.push(seat);
  w.seat = nextP(seat);
  w.wait = null;
  delete it.hold;
  delete it.mw;
  delete it.mwe;
  delete it.mwt;
  return true;
}
function momentOpen(it) {
  const w = G.priority;
  return !!w && w.id === it.id && w.wait === 'moment' && it.mw?.[0] === w.seat &&
    !G.players[w.seat].ai && !G.players[w.seat].dead;
}
function offerMoment(it, seat, available) {
  if (it.grouped || !(it.trig || G.net) || it.p === seat || !G.mom?.[seat] || !available()) return false;
  const key = trKey(it);
  if (key) for (let j = G.stack.length - 2; j >= 0; j--) {
    const s = G.stack[j];
    if (trKey(s) !== key) break;
    s.grouped = true;
  }
  it.mw = [seat];
  return true;
}
// CR 733.4. Prove a closed token loop from a live source and an actual
// token produced on the previous pass. Additional rule text, intervening
// triggers and optional actions disqualify this proof. A limit is never a draw.
function forcedTokenLoop(it){
  if(!it.trig||it.ab||it.copy||it.rest?.length||it.fx?.length!==1||G.prompts.length||
     G.players.some(p=>p.tr.length)||G.layers?.limb==null)return false;
  const f=it.fx[0],source=byId(it.c.id),token=byId(it.it?.subj?.id);
  if(!source||source.c!==it.p||card(source).n!=='Sporemound'||!token||token.c!==it.p||
     token.t!==+f.a[1]||TOK[token.t]?.n!=='Saproling'||!card(token).land||!card(token).limb)return false;
  if(f.op!=='O'||f.tr!=='n'||f.flt!=='Land'||f.a[0]!=='1'||f.a[2]!=='Y'||f.pay||f.cnd||f.m)return false;
  if(!card(source).fx.some(g=>g.tr==='n'&&g.op==='O'&&g.flt==='Land'&&!g.pay&&!g.cnd&&g.a.join()===f.a.join()))return false;
  return all().every(i=>!i.gx?.length&&(i===source||!card(i).fx.length))&&
    G.players.every(q=>!q.gy.some(i=>card(i).gR));
}
function stackRound(it) {
  const forced=forcedTokenLoop(it);
  const w = priorityWindow(it);
  for (const k of apnapSeats(w.seat)) {
    if (w.passed.includes(k)) continue;
    const player = G.players[k];
    w.seat = k;
    if (player.ai) {
      if (!splitSecondActive() && (k === it.p ? aiKopie(it) : aiCounter(it, player))) return 'action';
    } else if (!passesCombat(k)) {
      // Share the probe only during this seat's uninterrupted decision.
      // A mana payment or a different stack target can change the next one.
      let answer;
      const available=()=>answer??=canAnswer(player);
      if (forced || G.fullPriority?.[k] || needMe(it, k, available)) return w.wait = 'stack';
      if (offerMoment(it, k, available)) return w.wait = 'moment';
    }
    passStack(k);
  }
  return 'resolve';
}
