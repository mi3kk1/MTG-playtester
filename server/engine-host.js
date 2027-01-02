// The table's game on the server. server/game.mjs evaluates this file in one scope together with src/engine.js,
// src/learn.js, src/decks.js and src/ui.js (with a stand-in for the browser), the same scope the built page has.
// Only the server knows the whole game G; every player gets view(seat): the other players' hands and every library
// as face-down cards (HIDK), except the top cards of your own library while an effect or you look at them.
// Players change the game only through the commands in CM (ui.js), and only when owner() says it is their decision.
// Not a module: the last statement returns the host object to game.mjs.
const HOST = (() => {
  const VIS = new Map();            // seat → ids of the cards that seat's last view showed (commands may only name those)
  const FREE = new Set(['unpeek', 'stops', 'moment', 'mpass']); // commands allowed when it is not your decision (each checks itself when it applies)
  const ID_KEYS = ['id', 'ids', 'S', 'D', 'tgs', 'tg', 'me', 'pw']; // command arguments that name cards
  const CLK = new Map();            // the clocks of the deciding seats: seat → end, time in ms
  const LRN = new Map();            // card name → the looked-up card data the host sent (other browsers get it when the card shows)

  const OP = Operator((seat, id) => !!VIS.get(seat)?.has(id)); // operator mode (operator.js)

  // ---- starting and running the game

  function start(m) {
    // cards the host's browser looked up: only for names in the decks at this table that the card data doesn't know,
    // and only in the form the lookup produces (no rule changes for known cards)
    const want = new Set();
    for (const p of m.players) try { for (const u of parseDeck(String(p.deck?.text || '')).unknown) want.add(norm(u.n)); } catch {}
    // a translation by hand or by the AI ('cl') only for a card looked up in this same deal, never for a card the data knows
    const taught = new Set();
    for (const e of m.learned || []) try {
      if (e?.t === 'cl') { if (typeof e.n === 'string' && taught.has(norm(e.n)) && typeof e.fx === 'string' && e.fx.length <= 4000) { teach({ t: 'cl', n: e.n, fx: e.fx }, 1); LRN.get(norm(e.n))?.push({ t: 'cl', n: e.n, fx: e.fx }); } continue; }
      const x = learnedOk(e, want);
      if (x) { teach(x, 1); want.delete(norm(x.j.f[0].name)); taught.add(norm(x.j.f[0].name)); LRN.set(norm(x.j.f[0].name), [x]); }
    } catch {}
    const deck = d => {
      const x = parseDeck(String(d.text || ''));
      if (d.c && x.can.includes(d.c) && x.cmd[0] !== d.c) setCmd(x, d.c);
      return x;
    };
    const ds = m.players.map(p => ({ name: p.name, ai: !!p.ai, deck: deck(p.deck) }));
    // two players with the same name: "Ann", "Ann 2"
    const seen = {};
    for (const d of ds) { seen[d.name] = (seen[d.name] || 0) + 1; if (seen[d.name] > 1) d.name += ' ' + seen[d.name]; }
    const o = m.opts || {};
    HU = Math.max(0, m.players.findIndex(p => !p.ai));
    newGame(ds, {
      lvl: [0, 1, 2].includes(+o.lvl) ? +o.lvl : 1, stop: 'smart', start: 'rnd', mull: o.mull === 'free' ? 'free' : 'cmd',
      net: { v: 2, code: m.code || '', ids: m.players.map(p => p.id ?? null) },
    });
    G.ich = null;
    OP.begin(m.players[m.host] && !m.players[m.host].ai ? m.host : HU);
    return drive();
  }

  // a looked-up card from the host as a fresh object with only the expected fields, or null
  function learnedOk(e, want) {
    const str = (v, n) => (typeof v === 'string' && v.length <= n ? v : null);
    const opt = (v, n) => (v == null ? undefined : typeof v === 'string' && v.length <= n ? v : null);
    if (!e || e.t !== 'sf' || !e.j || typeof e.j !== 'object' || !Array.isArray(e.j.f) || e.j.f.length < 1 || e.j.f.length > 2) return null;
    const ci = Array.isArray(e.j.ci) && e.j.ci.length <= 5 && e.j.ci.every(c => ['W', 'U', 'B', 'R', 'G'].includes(c)) ? [...e.j.ci] : null;
    const md = ['', 'Mod', 'Dou', 'Spl'].includes(e.j.m ?? '') ? e.j.m ?? '' : null;
    if (!ci || md == null) return null;
    const f = e.j.f.map(x => x && typeof x === 'object' && {
      name: str(x.name, 150), mana_cost: str(x.mana_cost ?? '', 80), type_line: str(x.type_line, 200), oracle_text: str(x.oracle_text ?? '', 4000),
      power: opt(x.power, 8), toughness: opt(x.toughness, 8), loyalty: opt(x.loyalty, 8),
    });
    if (f.some(x => !x || !x.name?.trim() || x.mana_cost == null || x.type_line == null || x.oracle_text == null || x.power === null || x.toughness === null || x.loyalty === null)) return null;
    if (!want.has(norm(f[0].name)) || find(f[0].name)) return null;
    return { t: 'sf', j: { ci, m: md, f } };
  }

  // runs the game until a human has to decide; at most `ms` milliseconds per call (then 'more': call again)
  // show: stop with 'show' when a spell or ability others should see goes on the stack (the worker pauses a moment)
  function drive(ms = 1e9, show = false) {
    const t0 = performance.now();
    for (let n = 0; n < 20000; n++) {
      if (G.fault || G.opPause) return 'paused';
      if (G.over) return 'over';
      if (performance.now() - t0 > ms) return 'more';
      dropDecisionsOfAbsentSeats();
      if (G.prompts.length && !(G.prompts[0].t === 'block' && G.stack.length)) {
        const r = tableStep(() => advance(1));
        if (r !== 'limit') return r;
        continue;
      }
      const h = humanWithEffects();
      if (h) { // a human's own effects: the ones without a decision run here, as the browser does in solo play
        const result = tableStep(() => runEffect(h));
        if (result) return result;
        continue;
      }
      prepareStack();
      if (G.prompts[0]?.t === 'trOrder') return 'prompt';
      if (show && shownOnStack()) return 'show';
      if (show) { const w = phaseShown(); if (w) return w; }
      const r = tableStep(() => advance(1));
      if (r !== 'limit') return r;
    }
    return 'limit';
  }

  // the top of the stack is new and worth seeing for a human who didn't put it there (as the browser shows it in solo play):
  // spells and activated or targeted abilities; plain triggers without targets only go to the log
  // Every spell and triggered ability is shown with a bar that runs out (SHOW ms); identical triggers of one card
  // put on the stack together share one bar. When someone can answer, the "Moment!" window takes its place.
  const SHOW = 2000, SMART_SHOW = 750;
  function shownOnStack() {
    const it = G.stack.at(-1);
    if (!it || it.shw || it.ok || it.mwx) return false;
    it.shw = 1;
    if (!G.players.some(q => !q.ai && !q.dead && !q.away)) return false;
    if (momentOpen(it) || G.players.some(q => !q.ai && !q.dead && q.i !== it.p && G.mom?.[q.i] && canAnswer(q))) return false;
    const k = trKey(it);
    if (k) for (let j = G.stack.length - 2; j >= 0; j--) { const s = G.stack[j]; if (s.shw || trKey(s) !== k) break; s.shw = 1; }
    // Display only. The player's actual decision timer starts separately.
    const manual = G.opts.stop === 'all' || G.players.some(q => !q.ai && !q.dead && G.fullPriority?.[q.i]);
    const aimed = (it.fx || []).some(f => f.tg != null || f.tgs || f.tf != null); // arrows need a moment to be read
    it.mwt = manual || aimed ? SHOW : SMART_SHOW;
    it.mwe = Date.now() + it.mwt;
    return true;
  }
  // a new turn, and a computer opponent's attack: stop a moment so everyone sees it (PH: what was last shown)
  const PH = { t: -1, cb: null };
  function phaseShown() {
    if (G.turns !== PH.t) { PH.t = G.turns; return G.players.some(q => !q.ai && !q.dead && !q.away) ? 'turn' : null; }
    const a = G.players[G.active];
    const ck = G.cb && G.turns + '|' + G.cb.atks.map(x => x.id).join();
    if (ck && ck !== PH.cb && a?.ai && G.cb.atks.length) { PH.cb = ck; return 'attack'; }
    return null;
  }

  // nobody can decide for a seat that is out or played by the computer now
  function dropDecisionsOfAbsentSeats() {
    const m = G.mine && G.players[G.mine - 1];
    if (m && (m.dead || m.ai)) { m.tr = []; G.mine = 0; }
    while (G.prompts.length) {
      const q = G.players[G.prompts[0].h ?? 0];
      if (!q?.dead && !q?.ai) break;
      const pending = G.prompts[0];
      if (pending.cleanup) {
        G.prompts.shift();
        delete G.cleanupDiscard;
        G.tasks.unshift({t:'end2',p:q.i});
        continue;
      }
      if (pending.t === 'rulePick' && G.ruleReplay) {
        answerRule(pending.h,{seq:pending.seq,pick:pending.fallback});
        continue;
      }
      if (pending.t === 'cmz' && answerCommander(pending.h, pending.un ? 'cmzret' : 'cmzcz', pending.objectId)) continue;
      const P = G.prompts.shift();
      if (P.t === 'block' && G.cb && !q.dead) aiBlock(q);
      if (P.t === 'mad') madGy({ id: P.id });

    }
  }

  // the first human, in turn order from the active player, with effects waiting
  function humanWithEffects() {
    const N = G.players.length, a = Math.max(0, G.active);
    for (let k = 0; k < N; k++) {
      const q = G.players[(a + k) % N];
      if (!q.ai && !q.dead && q.tr.length) return q;
    }
    return null;
  }

  // the first waiting effect of a human: carried out unless it needs a choice ('ask')
  function runEffect(h) {
    HU = h.i;
    const t = h.tr[0], k = ask(t);
    if (k === '-') { // nothing to choose from: the effect does nothing
      h.tr = h.tr.filter(x => x !== t && !(t.f.pay && x.g && x.g === t.g));
      if (!t.f.pay && t.f.op !== '?' && !t.f.cnd) log(HU, `${t.n}: nothing suitable for “${fxT(t.f)}”.`, 'q');
      return '';
    }
    if (k) return 'ask';
    if (t.f.op === 'Q' && t.f.a[1] === 'Y' && !t.f.a[2]) { // discard: the player picks the cards
      h.tr.shift();
      G.prompts.push({ t: 'disc', h: h.i, n: Math.min(h.hand.length, tnum(t) || 1), s: t.n, discardGroup:t.it?.g });
      return '';
    }
    doTr(t);
    sba();
    return '';
  }

  // ---- commands from the players

  // recursive copy of a command's arguments with limits on depth and size
  const clean = (v, d = 0) => d > 6 ? null
    : Array.isArray(v) ? v.slice(0, 200).map(x => clean(x, d + 1))
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).slice(0, 40).map(([k, x]) => [k, clean(x, d + 1)]))
    : v;

  // the ids a command names must be cards the player can see; effect ids (t) are looked up in their own effects
  function idsOk(seat, v, k = '') {
    const seen = VIS.get(seat);
    if (typeof v === 'number') return !ID_KEYS.includes(k) || seen?.has(v) || (v < 0 && k === 'me');
    if (Array.isArray(v)) return v.every(x => idsOk(seat, x, k));
    if (v && typeof v === 'object') // blocks: {attacker id: [blocker ids]}
      return Object.entries(v).every(([j, x]) => k === 'bl' ? seen?.has(+j) && idsOk(seat, x, 'ids') : idsOk(seat, x, j));
    return true;
  }

  // a command from a player; returns an error text or ''
  // Worker requests must carry the decision that was displayed at input time.
  function onlineAct(seat,n,a){
    if(!['op','back','stops','unpeek'].includes(n)&&!Number.isSafeInteger(a?.decisionId))
      return 'Missing decision number. Reload the game.';
    return act(seat,n,a);
  }
  function act(seat,n,a){
    if(n==='op'){
      if(!G||!G.players[seat]||G.players[seat].ai&&!G.players[seat].away)return 'There is no game.';
      a=clean(a&&typeof a==='object'&&!Array.isArray(a)?a:{});
      const error=OP.operate(seat,a,{away,back});
      invalidateDecision();
      return error;
    }
    const gameAction=!['back','stops','unpeek'].includes(n);
    const undo=G&&G.players[seat]&&gameAction?faceTo(seat):()=>{};
    if(G&&gameAction&&a?.decisionId!=null){
      const current=decisionFields();
      if(a.decisionId!==current.decisionId||seat!==current.decisionSeat){undo();return 'This decision has closed.'}
    }
    const error=applyAction(seat,n,a);
    if(error)undo();
    else if(gameAction)invalidateDecision(seat);
    return error;
  }
  function applyAction(seat, n, a) {
    if (!G || !G.players[seat]) return 'There is no game.';
    if (n === 'op') return 'Unknown action.'; // only through act
    if (G.fault) return 'Game paused (' + G.fault + ').';
    if (n === 'back') return back(seat);
    if (typeof n !== 'string' || !Object.hasOwn(CM, n)) return 'Unknown action.';
    if (G.over && !FREE.has(n)) return 'The game is over.';
    if (G.opPause && !['stops', 'unpeek'].includes(n)) return 'The operator has paused the game.';
    if (G.players[seat].ai || G.players[seat].dead) return 'You are no longer in this game.';
    if (a?.windowSeq != null && a.windowSeq !== G.priority?.seq) return 'This priority window has closed.';
    if (['cast','cycle','gyc','emerge','altl','abil'].includes(n) && splitSecondActive()) {
      if (n !== 'abil') return 'Split second is active.';
      const source = byId(a?.id);
      const ability = source && abils(source).filter(f => f.tr === a?.tr);
      if (!ability?.length || !ability.every(manaActivation)) return 'Split second is active.';
    }
    const pending = G.prompts[0]?.t;
    if (n === 'rulePick') return answerRule(seat,a);
    if (pending === 'rulePick') return 'Decision pending.';
    if (pending === 'block' && !G.stack.length && n === 'cast') return 'Finish declaring blockers before casting.';
    if (G.prompts[0]?.cleanup && !['picked','stops','unpeek'].includes(n)) return 'Discard to the hand size limit first.';
    if (['cmzret','cmzcz','cmzno'].includes(n)) {
      if (!commanderDecision(seat, n, a?.objectId)) return 'Commander choice expired or unavailable.';
    } else if (pending === 'cmz' && !['stops','unpeek'].includes(n)) return 'Choose a commander destination first.';
    if (pending === 'textChoice' && !['textChoice','stops','unpeek'].includes(n)) return 'Text change pending.';
    if (pending === 'legend' && !['legend','stops','unpeek'].includes(n)) return 'Choose a legendary permanent first.';
    if (pending === 'counterPay' && !['payun','skip','stops','unpeek'].includes(n)) return 'Payment decision pending.';
    if (pending === 'trOrder' && !['trOrder','skip','stops','unpeek'].includes(n)) return 'Choose trigger order first.';
    if (owner() !== seat && !FREE.has(n)) return 'It is not your decision right now.';
    a = clean(a && typeof a === 'object' && !Array.isArray(a) ? a : {});
    // the ids of a mode choice are option numbers, not cards (CM.mo checks them)
    if (!idsOk(seat, n === 'mo' ? { ...a, ids: null } : a)) return 'That card is not visible to you.';
    HU = seat;
    const hand = byHand(n, a, seat);
    if (!handOk() && hand) return HANDNO;
    // opening hands: nothing else before they are chosen, and no mulligan afterwards
    if (PRE_GAME.includes(pending) ? !hand && !FREE.has(n) && !(pending === 'mull' ? ['keep', 'mull'] : ['picked']).includes(n) : ['keep', 'mull'].includes(n))
      return PRE_GAME.includes(pending) ? 'Choose your opening hand first.' : 'The opening hands are chosen already.';
    if (!['stops', 'unpeek'].includes(n)) OP.remember();
    const note = handNote(seat, n, a);
    return tableStep(() => {
      CM[n](a);
      if (note) log(-1, `${G.players[seat].name} by hand: ${note}.`, 'q');
      sba();
      return '';
    }, true, {name:n,args:a,actor:seat});
  }

  // A sandbox command done by hand to another player's card or to another player is written into the log for everyone,
  // so nothing changes at the table unnoticed. (Commands that write their own log line, like moving a card, are not listed.)
  function handNote(seat, n, a) {
    const w = a.id != null ? where(a.id) : null, c = w && card(w.c), q = G.players[a.p];
    const theirs = w && (w.z === 'bf' ? (w.c.c ?? w.p.i) : w.p.i) !== seat, other = q && q.i !== seat;
    const k = String(a.k ?? '').slice(0, 20);
    switch (n) {
      case 'tap': return theirs && `${w.c.tap ? 'untaps' : 'taps'} ${c.n}`;
      case 'tmp': return theirs && `gives ${c.n} +1/+1 until end of turn`;
      case 'dmg': return theirs && `marks ${Number(a.n) || 0} damage on ${c.n}`;
      case 'steal': return theirs && w.z === 'bf' && `takes control of ${c.n}`;
      case 'pm': return other && `${a.n > 0 ? 'adds a ' + k + ' counter to' : 'removes a ' + k + ' counter from'} ${q.name}`;
      case 'life': return other && `changes the life of ${q.name} by ${Number(a.n) > 0 ? '+' : ''}${Number(a.n) || 0}`;
      case 'mill': return other && `mills the top card of ${q.name}'s library`;
      case 'odisc': return other && `makes ${q.name} discard a card at random`;
      case 'odraw': return other && `makes ${q.name} draw a card`;
    }
    return '';
  }

  // ---- seats the computer plays

  // a player left the table for good: the computer plays on for them
  function leave(seat) {
    const p = G?.players[seat];
    if (!p || p.dead || (p.ai && !p.away)) return;
    delete p.away;
    OP.gone(seat);
    p.sm = false;
    handOver(p);
    log(-1, `${p.name} has left the table, the computer plays on for them.`, 'q');
  }

  // the computer takes over a seat: effects that waited for the player's choices are put on the stack the computer's way
  function handOver(p) {
    // spells still being cast, or cast without anything chosen: the computer finishes the choice; targets already named stay
    const open = new Set(p.tr.filter(t => t.ann != null).map(t => t.ann)), T = p.tr.filter(t => t.ann == null);
    p.tr = []; p.ai = true;
    for (const s of G.stack) if (s.p === p.i && !s.trig && (open.has(s.id) || !s.fx)) finishCast(p, s);
    if (G.pk) delete G.pk[p.i];
    if (G.mine === p.i + 1) G.mine = 0;
    const L = []; // consecutive effects of the same source and group trigger together
    for (const t of T) {
      const l = L.at(-1);
      if (l && l.s === t.s && l.g === t.g) l.fs.push(t.f);
      else L.push({ s: t.s, g: t.g, src: t.src, it: { ...t.it, x: t.x, ctl: t.ctl }, fs: [t.f] });
    }
    for (const v of L) try { if (!v.fs.some(f => f.pay)) queue(p, v.src, v.fs, v.it); } catch {}
  }

  // time per decision (server/game-worker.mjs keeps the clock); when it runs out, or the connection is lost for
  // longer than the grace time (why 'conn'), the computer plays for the seat until the player sends 'back'
  function clock(seat, end) { if (seat == null) CLK.clear(); else if (end == null) CLK.delete(seat); else CLK.set(seat, end); }
  // time ran out at a stop of this seat: it passes (the computer does not take the seat for a stop)
  function passStop(seat) {
    const t = stopNow();
    if (!t || !openSeats().includes(seat) || !t.w.includes(seat)) return false;
    t.w = t.w.filter(i => i !== seat);
    (t.pd ??= []).push(seat);
    return true;
  }
  // the "Moment!" window of the top of the stack: ms left (it starts now if new), or -1 if no window is open
  function momentArm() {
    const it = G?.stack.at(-1);
    if (G?.fault || G?.opPause || !it || it.ok || !momentOpen(it)) return -1;
    if (!it.mwe) it.mwe = Date.now() + 1000 * Math.max(0, ...it.mw.map(s => +G.mom?.[s] || 0));
    return Math.max(0, it.mwe - Date.now());
  }
  function momentEnd() {
    const it = G?.stack.at(-1);
    if (it?.mwe && !G.opPause && momentOpen(it) && Date.now() >= it.mwe - 30) return passStack(G.priority.seat);
    return false;
  }
  function away(seat, why) {
    const p = G?.players[seat];
    if (!p || p.ai || p.dead || G.over) return false;
    p.away = why === 'conn' ? 2 : why === 'op' ? 3 : 1;
    handOver(p);
    log(-1, `${p.name} ${why === 'conn' ? 'lost the connection' : why === 'op' ? 'hands over to the computer' : 'ran out of time'}. The computer plays for them until they take their seat back.`, 'q');
    return true;
  }
  function back(seat) {
    const p = G?.players[seat];
    if (!p?.away || p.dead) return 'You are no longer in this game.';
    delete p.away;
    p.ai = false;
    log(-1, `${p.name} takes their seat back.`, 'q');
    return '';
  }

  // ---- what one seat may see

  function view(seat) {
    const undo = faceTo(seat); // in a shared window everyone sees their own decision first
    try { return seen(seat); } finally { undo(); }
  }
  function seen(seat) {
    const g = JSON.parse(JSON.stringify(G)), shown = new Set(), me = G.players[seat], pk = G.pk?.[seat];
    // The card is private until its owner chooses to reveal it.
    delete g.ruleReplay;
    if (g.cstop) g.cstop = { [seat]: g.cstop[seat] || 0 }; // where someone means to act in combat is their secret
    delete g.afterChoices;
    Object.assign(g,decisionFields(),{open:openSeats(),opBack:OP.steps(),opl:OP.lead()});
    // pub: public text of a rule question (revealed cards), shown to the waiting seats too
    g.prompts = g.prompts.map(p => (p.mir || p.t === 'rulePick') && p.h !== seat ? { t: 'waiting', h: p.h, ...(p.t === 'rulePick' && p.pub && { pub: p.pub }) } : p);
    let k = 0;
    const hid = i => ({ id: -100000 - (++k), k: HIDK, o: i.o, c: i.c });
    const byName = L => [...L].sort((x, y) => card(x).n.localeCompare(card(y).n) || x.id - y.id);
    const top = topCardsSeen(me, pk), offered = libraryCardsOffered(me, seat);
    for (const q of g.players) {
      if (q.i !== seat) {
        q.hand = q.hand.map(hid);
        q.tr = q.tr.map(t => ({ id: t.id, n: t.n, s: t.s, f: { tr: t.f.tr, op: t.f.op, a: [] }, it: byId(t.it?.subj?.id) ? { subj: { id: t.it.subj.id } } : {} })); // what triggered it, if it is on the battlefield
      }
      const shownTop = topShown(q); // everybody sees the top card of that library
      const open = q.lib.filter(i => offered.has(i.id));
      if (q.i === seat && pk === 'all') q.lib = byName(q.lib); // searching: every card, but not their order
      else if (open.length) q.lib = [...byName(open), ...q.lib.filter(i => !offered.has(i.id)).map(hid)];
      else q.lib = q.lib.map((i, j) => (q.i === seat && j < top) || (j === 0 && shownTop) ? i : hid(i));
      for (const i of [...q.bf, ...(q.ph || [])]) if (i.vr === 'fd' && !seesDown(G.players[seat], i)) { i.k = HIDK; delete i.k0; delete i.copyRestore; }  // face-down creatures (morph, disguise)
      if (q.etl && q.i !== seat) for (const i of q.etl.L) if (i.vr === 'fd') i.k = HIDK;
      for (const i of q.ex) if (i.fdx != null && (seat < 0 || i.fdx !== seat)) i.k = HIDK;        // exiled face down: only who exiled it
      for (const z of ['lib', 'hand', 'bf', 'gy', 'ex', 'cmd', 'ph']) for (const i of q[z] || []) if (i.id > 0) shown.add(i.id);
    }
    for (const s of g.stack) {
      if (s.c?.vr === 'fd' && s.p !== seat) s.c.k = HIDK;
      if (s.c?.id > 0) shown.add(s.c.id);
    }
    // effect memory (G.cx) only for this seat's own effects and what is on the stack: it can name cards found in a library
    if (g.cx) {
      const K = new Set();
      for (const t of me?.tr || []) K.add(t.it?.g).add(t.g);
      for (const x of g.stack) K.add(x.g).add(x.it?.g);
      for (const key of Object.keys(g.cx)) if (!K.has(+key)) delete g.cx[key];
    }
    // log lines that name a card only their player may know: the others read the short version
    for (const e of g.log) if (e.x != null) { if (e.p !== seat) e.s = e.x; delete e.x; }
    for (const s of g.stack) if (s.mwe) { s.mwl = Math.max(0, s.mwe - Date.now()); delete s.mwe; } // the Moment! window: time left
    { const s = owner(); if (CLK.has(s)) g.clock = { s, left: Math.max(0, CLK.get(s) - Date.now()) }; }
    // looked-up cards this view shows (never a hidden one): the browser needs no lookup of its own before it can draw them
    if (LRN.size) {
      const L = [], seen = new Set(), add = i => { const n = i?.k && norm(i.k); if (n && !seen.has(n) && LRN.has(n)) { seen.add(n); L.push(...LRN.get(n)); } };
      for (const q of g.players) for (const z of ['lib', 'hand', 'bf', 'gy', 'ex', 'cmd', 'ph']) for (const i of q[z] || []) add(i);
      for (const s of g.stack) add(s.c);
      if (L.length) g.lrn = L;
    }
    VIS.set(seat, shown);
    return g;
  }

  // how many cards from the top of their own library a seat may see right now
  function topCardsSeen(me, pk) {
    if (!me) return 0;
    const t0 = me.tr[0];
    let top = typeof pk === 'number' ? pk : 0;
    if (t0?.f.op === 'fof') top = Math.max(top, +t0.f.a[0] || 5);
    if (t0?.f.op === 'dg') top = Math.max(top, num(t0.f.a[0], me, { ...t0.it, x: t0.x, id: t0.s }) || 0); // look at the top N, take some
    if (stat(me, 'tp').length || stat(me, 'ltop').length) top = Math.max(top, 1); // play from the top, or look at it any time
    return top;
  }

  // cards in a library that the seat's current choice offers (e.g. search for two cards): shown, in name order
  function libraryCardsOffered(me, seat) {
    const R = new Set(), t0 = me?.tr[0];
    if (!t0 || t0.f.op === 'dg') return R;
    const h = HU;
    HU = seat;
    try {
      const sp = multi(t0);
      for (const i of [...(sp?.L || []), ...(sp?.all || [])]) if (i?.id != null) R.add(i.id);
    } catch {}
    HU = h;
    return R;
  }

  return {
    start, drive, act, onlineAct, host: seat => !!G && OP.pass(seat), leave, away, clock, view, passStop, momentArm, momentEnd,
    owner: () => owner(), open: () => openSeats(), card: i => card(i),
    get over() { return G?.over || null; }, get G() { return G; },
  };
})();
return HOST;
