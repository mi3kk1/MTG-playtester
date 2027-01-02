// Part of the interface, inserted by the build into ui.js at /*COMMANDS*/ (order: src/ui-parts.js). Commands (CM), handlers (H), large view and page events.
// ---------- Commands ----------
// Every change a player makes to the game goes through one of these, with plain arguments (ids, numbers, strings).
// Solo play runs them here; in an online game the server runs them on its own copy of the game (server/game.mjs),
// with HU set to the seat of the player who sent them, and sends everyone back only what they may see.
const trOf = id => ME().tr.find(x => x.id === id),
  // a chosen X is a whole number from 0 up, whatever a browser sends (undefined: none was chosen)
  wholeX = x => (x == null ? undefined : Math.max(0, Math.floor(+x) || 0)),
  // online: a browser may only name a permanent that the page would offer (redirecting and moving counters pick in two steps)
  legalPick = (t, id) => {
    const i = byId(id);
    return !i || !needT(t.f) || ['rt', 'mc'].includes(t.f.op) || okT(i, t.f, t);
  },
  dropTr = (t, g) => {
    // a skipped vote still counts as cast, so the vote can end
    if (t?.f.op === 'vtc') apply(t.f, ME(), t.src, undefined, {});
    if (t?.ann && card(t.src).fx.some(f => f.op === 'allTargets') && ask(t) === 'tgt') return; // each target is required
    if (t?.ann) announceAnswer(ME(), t, { skip: 1 });
    if (t) ME().tr = ME().tr.filter(x => x !== t && !(g && t.f.pay && x.g && x.g === t.g));
  };
// Your own library stays closed: looking through it, looking at its top cards and shuffling it by hand are only
// allowed in a turn in which you handle a card effect by hand (a "?" part the game can't run). Searches and
// looks that a card asks for open it themselves.
const libFree = p => p?.manT === G.turns && handOk();
// Tools by hand (moving cards, life, mana, tokens, casting for free …) go past the rules. Alone everyone may use them;
// online only while operator mode is on (G.op, server/operator.js). The server refuses them otherwise.
const HANDS = new Set([
  'put',
  'pt',
  'tmp',
  'dmg',
  'steal',
  'cpy',
  'flip',
  'ctr',
  'pm',
  'life',
  'pool',
  'mill',
  'odisc',
  'odraw',
  'draw1',
  'mymill',
  'shuf',
  'untapall',
  'tok',
  'fog'
]);
const handOk = () => !G?.net || G.op != null;
// is this command such a tool? The same name can also be a normal move: tapping a land, scry, a permission to cast for free
function byHand(n, a = {}, seat = HU) {
  if (n === 'shuf' && a.q && G.players[seat]?.sqv) return false; // closing a search that a card asked for, also without a find
  if (HANDS.has(n)) return true;
  // leaving out a choice that isn't optional ("Prevented"); declining to pay and keeping the trigger order are normal moves
  if (n === 'skip') return !['counterPay', 'trOrder'].includes(G.prompts[0]?.t);
  const p = G.players[seat],
    w = a.id != null && where(a.id);
  if (n === 'peek') return !a.fx;
  if (n === 'mv')
    return !(w && w.z === 'lib' && w.p === p && G.pk?.[seat] != null && ['gy', 'top', 'lib'].includes(a.z));
  if (n === 'tap')
    return !(w && w.z === 'bf' && w.c.c === seat && (w.c.tap ? w.c.pm : sources(p).some(s => s.i === w.c)));
  if (n === 'cast') return !!a.adj || (!!a.o?.free && !(a.wsp && stat(p, 'wsp').some(({ s }) => s.wst !== G.turns)));
  return false;
}
const HANDNO = 'Tools by hand work online only while operator mode is on.';
// the target of the attack: any living opponent (a human one too, online), or 'w'+id for a planeswalker or battle.
// The first target is picked automatically; when the player then picks one, the creatures already marked
// for that automatic target go along. After that each creature keeps the target it was marked for (a click
// on a creature marked for another target switches it to the current one), so an attack can be split.
const atkFoe = p => p && p.i !== HU && !p.dead,
  setDef = v => {
    const M = U.mode;
    if (M?.k === 'atk' && M.auto) for (const id in M.atk) if (M.atk[id] === U.def) M.atk[id] = v;
    if (M?.k === 'atk') M.auto = false;
    U.def = v;
  };
// the chosen modes (option numbers) are allowed: each once and at most as many as the ability offers, within its pawprints,
// or with repeats when the card says so
const modesOk = (t, L) => {
  if (!Array.isArray(L) || !L.length || !L.every(n => Number.isInteger(n) && t.opts[n])) return false;
  if (t.pw) return L.reduce((s, n) => s + t.pw[n + 1], 0) <= t.pw[0];
  const max = Math.max(1, +t.f.a[0] || 1);
  if (t.f.a[1]) return t.f.a[1] === 'ru' ? L.length <= max : L.length === max; // the same mode more than once
  return new Set(L).size === L.length && L.length <= max;
};
// the chosen modes of a modal spell or ability take its place among the waiting effects, in printed order.
// done: the choice was made when the spell was cast, and doTr has already taken the entry out of the queue
function pickModes(t, ids, done) {
  if (done) ME().tr.unshift(t);
  const s = byId(t.s);
  if (s && card(s).fx.some(f => f.op === 'mxu')) {
    const O = ids.map(n => modeKey(t.opts[n][0]));
    for (const n of ids) muAdd(s, t.opts[n][0]);
    for (const y of ME().tr)
      if (y !== t && y.s === t.s && y.opts) y.opts = y.opts.filter(x => !O.includes(modeKey(x[0])));
    ME().tr = ME().tr.filter(y => y === t || !y.opts || y.opts.length);
  }
  if (t.ann) announceAnswer(ME(), t, { modes: ids });
  const T = ME().tr,
    k = T.indexOf(t),
    L = chosenModes(t.opts, ids),
    counter = !t.ann && t.f.tr !== 'S' && t.it.ctr == null && L.find(f => f.op === 'C'),
    ctr = counter ? chooseCounter(ME(), t.src, counter, t.it.g)?.id : t.it.ctr;
  T.splice(
    k,
    1,
    ...L.map(f => ({
      ...t,
      id: G.nid++,
      f,
      it: { ...t.it, ...(ctr != null && { ctr }) },
      opts: undefined,
      modes: undefined,
      g: 0
    })).filter(y => !t.ann || announces(y))
  );
}
// a card in exile can be played only with a permission: one of an effect, or its own after its Adventure (then not as an Adventure again)
const exiledOk = (w, f) => w.z !== 'ex' || (w.p === ME() && !!w.c.adv && !f) || xpL(ME()).some(x => x.id === w.c.id);
const CM = {
  rulePick(a) {
    return answerRule(HU, a);
  },
  textChoice(a) {
    textDecision(HU, a.seq, a.value);
  },
  legend(a) {
    const P = G.prompts[0];
    if (P?.t !== 'legend' || P.h !== HU || !P.ids.includes(a.id)) return;
    (G.legendKeep ??= {})[P.key] = a.id;
    G.prompts.shift();
  },
  trOrder(a) {
    const P = G.prompts[0];
    if (P?.t !== 'trOrder' || P.h !== HU) return;
    const i = P.entries.indexOf(a.entry);
    if (i < 0) return;
    const first = G.stack.findIndex(x => x.id === P.entries[0]);
    const pick = G.stack.findIndex(x => x.id === a.entry);
    if (pick < 0 || first < 0 || G.stack[pick].p !== HU || G.stack[first].p !== HU) return;
    [G.stack[first], G.stack[pick]] = [G.stack[pick], G.stack[first]];
    [P.entries[0], P.entries[i]] = [P.entries[i], P.entries[0]];
    P.entries.shift();
    if (P.entries.length < 2) G.prompts.shift();
  },
  trdrop(a) {
    const t0 = trOf(a.t);
    // "up to one target … if you don't make an exchange, sacrifice": without a target it still resolves
    if (t0?.f.op === 'swc' && t0.f.a[4] === 'x' && !t0.f.tgs) return CM.pk({ t: a.t, ids: [] });
    // a rule about searching: the engine leads through the search (engine/search.js)
    if (a.peek != null && t0 && 'RU'.includes(t0.f.op)) {
      if (searchRule(ME())) return CM.tr(a);
      ME().sqv = 1;
      ME().sqg = t0.it?.g;
    }
    if (a.peek != null && t0 && 'vw'.includes(t0.f.op) && t0.f.a[1] !== 'n' && t0.f.a[1] !== 'o')
      evp(t0.f.op === 'w' ? 'scr' : 'svl', ME());
    if (t0?.f.op === '?') ME().manT = G.turns;
    dropTr(t0, a.g);
    if (a.peek != null) CM.peek({ n: a.peek, fx: 1 });
  },
  // online: which of your own library cards your browser may see right now (top n, or 'all' while you search it)
  peek(a) {
    if (!G.net) return;
    if (!a.fx && !libFree(ME())) return;
    const n = a.n === 'all' ? 'all' : Math.max(0, Math.min(+a.n || 0, 99));
    (G.pk ??= {})[HU] = n;
    if (!a.fx)
      log(
        HU,
        n === 'all'
          ? 'You look through your library.'
          : `You look at the top ${n} card${n > 1 ? 's' : ''} of your library.`,
        'q'
      );
  },
  unpeek() {
    if (G.pk) delete G.pk[HU];
  },
  trfirst(a) {
    const T = ME().tr,
      k = T.findIndex(x => x.id === a.t);
    if (k > 0 && !wayWait(T[k])) T.unshift(...T.splice(k, 1));
  },
  tr(a) {
    const t = trOf(a.t);
    if (t && wayWait(t) !== 'part') doTr(t, {}, a.n);
  },
  trq(a) {
    const t = trOf(a.t);
    if (!t) return;
    dropTr(t);
    const n = Math.min(ME().hand.length, tnum(t) || 1);
    if (n) G.prompts.push({ t: 'disc', n, s: t.n, discardGroup: t.it?.g });
  },
  pk(a) {
    const t = trOf(a.t);
    if (!t) return;
    if (t.f.op === 'ut' || (t.f.op === 't' && t.f.a[2])) {
      const spec = multi(t);
      if (
        !spec ||
        !Array.isArray(a.ids) ||
        a.ids.length > spec.max ||
        new Set(a.ids).size !== a.ids.length ||
        a.ids.some(id => !spec.L.some(i => i.id === id))
      )
        return;
    }
    if (!Array.isArray(a.ids)) return;
    if (t.f.op === 'mny') {
      const { L, min } = multi(t);
      if (a.ids.length < min || new Set(a.ids).size !== a.ids.length || !a.ids.every(id => L.some(i => i.id === id)))
        return;
    }
    if (t.f.op === 'apl') {
      const spec = multi(t);
      if (
        a.ids.length > spec.max ||
        new Set(a.ids).size !== a.ids.length ||
        !a.ids.every(id => /^P\d$/.test(id) && spec.seats.includes(+id.slice(1)))
      )
        return;
    }
    if (eachFoe(t.f)) {
      const { L } = multi(t),
        seats = a.ids.map(id => where(id)?.c[t.f.op === 'J' ? 'o' : 'c']);
      if (new Set(seats).size !== seats.length || !a.ids.every(id => L.some(i => i.id === id))) return;
    }
    if (needT(t.f)) {
      const spec = multi(t);
      if (
        spec?.z === 'bf' &&
        (a.ids.length > spec.max ||
          (t.f.op === 'e' && a.ids.length < spec.min) ||
          new Set(a.ids).size !== a.ids.length ||
          !a.ids.every(id => typeof id === 'string' || spec.L.some(i => i.id === id)))
      )
        return;
    }
    if (
      t.f.op === 'swc' &&
      multi(t)?.two &&
      (a.ids.length !== 2 || !swapOrder(ME(), swapFor(t.f, t.s), a.ids.map(byId)))
    )
      return;
    if (t.f.op === 'mvc' && a.ids.length) {
      const order = a.ids.length === 2 && moveOrder(ME(), moveFor(t.f, t.s), a.ids.map(byId));
      if (!order) return;
      a = { ...a, ids: order.map(i => i.id) };
    }
    if (t.f.op === 'eqa' && a.ids.length) {
      const it = { ...t.it, id: t.s },
        r = attachSplit(ME(), t.f, a.ids.map(byId), it);
      if (!r) return;
      t.f.eh = r.host.id;
    }
    if ((isGy(t.f) || ['fg', 'gcp', 'cgc', 'dg', 'pk'].includes(t.f.op)) && a.ids.length) {
      const spec = multi(t),
        L = spec?.L || cand(t.f, t);
      if (
        a.ids.length > (spec?.max ?? 1) ||
        new Set(a.ids).size !== a.ids.length ||
        a.ids.length < (spec?.min ?? 0) ||
        !a.ids.every(id => L.some(i => i.id === id)) ||
        (spec && !picksFit(spec, a.ids)) ||
        (t.f.op === 'fg' && t.f.a[0] === 'O' && new Set(a.ids.map(id => where(id)?.c.o)).size !== a.ids.length)
      )
        return;
    }
    const n = a.ids.length;
    if (
      !n &&
      !(t.f.op === 'swc' && t.f.a[4] === 'x') &&
      !['dg', 'pk', 'eva', 'brw', 'kpa', 'dar', 'mny'].includes(t.f.op)
    )
      return dropTr(t);
    if (a.one && typeof a.ids[0] === 'number') doTr(t, { tg: a.ids[0], ctl: byId(a.ids[0])?.c });
    else doTr(t, { tgs: a.ids, ctl: byId(a.ids[0])?.c });
  },
  tg(a) {
    const t = trOf(a.t);
    if (!t) return;
    if ((t.f.op === 'ut' && +t.f.a[1] > 1) || (t.f.op === 't' && +t.f.a[2] > 0)) return;
    if (isGy(t.f) && !cand(t.f, t).some(i => i.id === a.id)) return; // only a card that is offered: the right graveyard, the right kind
    if ((t.f.op === 'pa' || t.f.op === 'pl') && !ME().hand.some(i => i.id === a.id && handFits(i, t.f, t))) return;
    if (a.me != null) t.f.me = a.me;
    if (!legalPick(t, a.id)) return;
    doTr(t, { tg: a.id, ...(a.me != null ? { me: a.me } : {}), ...(a.ctl ? { ctl: byId(a.id)?.c } : {}) });
  },
  mo(a) {
    const t = trOf(a.t);
    if (!t?.opts || !modesOk(t, a.ids)) return;
    pickModes(t, a.ids);
  },
  fof(a) {
    const t = trOf(a.t);
    if (t) doTr(t, { pile: a.pile });
  },
  tp(a) {
    const t = trOf(a.t);
    if (!t) return;
    if (t.f.op === 'lookHand' && (!Number.isInteger(a.p) || !lookHandOk(ME(), t.f, G.players[a.p]))) return;
    if (t.f.op === 'shuffleGY' && !alive().some(q => q.i === a.p && (q === ME() || !pHx(q)))) return;
    if (aimedBefore(t).includes('p' + a.p)) return;
    if (foeOnly(t.f) && !foes(ME()).some(q => q.i === a.p && !pHx(q))) return;
    if (t.f.op !== 'at' || t.ann) {
      const q = G.players[a.p];
      if (playerOps.has(t.f.op) || counterPlayers(t.f) ? !mayAim(ME(), q, t) : q === ME() && pState(q, 'e')) return;
    }
    if (t.f.op === 'at' && !t.ann) {
      dropTr(t);
      const i = byId(t.s);
      if (i) attach(i, { pl: a.p });
    } else doTr(t, { tf: a.p });
  },
  tc(a) {
    const t = trOf(a.t),
      i = where(a.id);
    if (!t || !i || (isGy(t.f) && !cand(t.f, t).some(c => c.id === a.id))) return;
    if (t.f.op === 'cgc' && !multi(t)?.L.some(c => c.id === a.id)) return;
    if (t.f.op === 'G' && !t.f.a[5]) {
      if (t.ann) return doTr(t, { tg: a.id });
      dropTr(t);
      exileFromGy(t, a.id);
    } else doTr(t, { tg: a.id });
  },
  trpay(a) {
    const t = trOf(a.t);
    if (!t) return;
    if (a.tgs) for (const o of ME().tr) if (o === t || (o.g && o.g === t.g)) o.f = { ...o.f, tgs: a.tgs };
    const p = ME(),
      src = byId(t.s) || t.src,
      ex0 = extras(t.f.pay.split('|')[1]);
    let q = payable(p, t.f, src, a.g);
    // the chosen permanent may be needed for the mana: then another choice still pays
    if (!q) return payable(p, t.f, src) ? undefined : dropTr(t, 1);
    const xs = payXs(t.f),
      x = xs ? askPayX(p, ex0, a.g, src, t.f) : null;
    if (x) q = payable(p, t.f, src, a.g, x);
    doPay(p, q.pl);
    const e = exPay(p, q.ex, t.s, a.g || {});
    setCx(t.it, { did: 1, ...(e.dc ? { dc: e.dc } : {}) });
    const g0 = t.g;
    for (const o of ME().tr)
      if (o === t || (g0 && o.g === g0)) {
        o.f = { ...o.f, pay: null };
        o.it = { ...o.it, ...(e.sac ? { sac: e.sac } : {}), ...(xs ? { x } : {}) };
        o.g = 0;
        if (xs) o.x = x;
      }
  },
  dgn(a) {
    const P = G.prompts[0],
      k = +a.k || 0;
    if (P?.t === 'dgs') {
      G.prompts.shift();
      dgEnter(G.players[P.h], ['lmp', 'mad', 'tomb'][k] || 'lmp', 0);
    } else if (P?.t === 'dgr') {
      G.prompts.shift();
      dgEnter(G.players[P.h], P.d, P.o[k] ?? P.o[0]);
    }
  },
  pcol(a) {
    const P = G.prompts[0];
    if (P?.t !== 'pcol') return;
    G.prompts.shift();
    const i = byId(P.id),
      c = ['White', 'Blue', 'Black', 'Red', 'Green'].includes(a.c) ? a.c : 'White';
    if (i) {
      (i.gx ??= []).push('N:pr2,' + c);
      log(P.h, `${card(i).n} has protection from ${c.toLowerCase()} until end of turn.`);
    }
  },
  cty(a) {
    const P = G.prompts[0];
    if (P?.t !== 'cty') return;
    G.prompts.shift();
    if (CTY.has(a.ty)) {
      const st = P.st != null && G.stack.find(x => x.id === P.st);
      if (st) st.ty = a.ty;
      else if (P.st == null) G.players[P.h].typ = a.ty;
      log(P.h, `${P.s}: you choose ${a.ty}.`, 'q');
    }
  },
  nj(a) {
    const P = G.prompts[0];
    if (P?.t !== 'nj') return;
    G.prompts.shift();
    const q = G.players[P.h],
      o = a.k >= 0 ? njOpts(q)[a.k] : null;
    if (o) {
      ninja(q, o);
      if (njOpts(q).length) G.prompts.unshift({ t: 'nj', h: q.i });
    }
  },
  vote(a) {
    const P = G.prompts[0];
    if (P?.t === 'vote') {
      G.prompts.shift();
      voteCast(P, a.b ? 1 : 0);
    }
  },
  w2(a) {
    const P = G.prompts.shift();
    apply(a.b ? P.B : P.A, G.players[P.p], P.src, undefined, { g: G.nid++ });
  },
  // without the mana the question stays open: only "no" is left
  taxyes() {
    const P = G.prompts[0],
      pl = planPay(ME(), { g: P.n, pips: [], x: 0 });
    if (!pl) return;
    G.prompts.shift();
    doPay(ME(), pl);
    log(HU, `You pay ${P.n} for ${P.s}.`, 'q');
  },
  taxno() {
    const P = G.prompts.shift();
    apply(P.f, G.players[P.p], P.src, undefined, P.it);
  },
  dueyes(a) {
    const P = G.prompts[0],
      x = P.e ? extras(P.e) : null,
      pl = planPay(ME(), P.c);
    if (!pl || (x && !exOk(ME(), x, P.id))) return;
    G.prompts.shift();
    doPay(ME(), pl);
    if (x) exPay(ME(), x, P.id, a?.ch || {});
    log(HU, `You pay for ${P.s}.`, 'q');
  },
  // a commander with undying or persist died: return it, or put it into the command zone
  cmzret(a) {
    answerCommander(HU, 'cmzret', a?.objectId);
  },
  cmzcz(a) {
    answerCommander(HU, 'cmzcz', a?.objectId);
  },
  cmzno(a) {
    answerCommander(HU, 'cmzno', a?.objectId);
  },
  madyes(a) {
    const P = G.prompts[0],
      w = where(P.id),
      q = G.players[P.h],
      m = mirPay(q, P.c, P.c.x ? wholeX(a?.x) : undefined),
      pl = m?.pl;
    // an X that can't be paid: the question stays
    if (!pl && P.c.x && a?.x != null && (mirPay(q, P.c) || mirPay(q, P.c, 0))) return;
    G.prompts.shift();
    if (w?.z === (P.mir ? 'hand' : 'ex') && pl) {
      log(P.h, `You cast ${P.s} for its ${P.mir ? 'miracle' : 'madness'} cost${m?.x ? ` with X=${m.x}` : ''}.`, 'q');
      cast(q, w.c, { pay: { pl, ...(!P.mir && { surge: 1 }) }, x: m?.x || 0 });
    } else if (!P.mir) madGy(w?.c || { id: P.id });
  },
  madno() {
    const P = G.prompts.shift();
    if (!P.mir) madGy({ id: P.id });
  },
  unlyes() {
    const P = G.prompts.shift(),
      i = byId(P.id);
    if (i) {
      rawC(i, 'p1', 1);
      log(P.h, `${P.s} is unleashed.`, 'q');
    }
  },
  unlno() {
    G.prompts.shift();
  },
  nunyes() {
    const P = G.prompts.shift(),
      i = P?.t === 'nun' && byId(P.id);
    if (i) {
      i.tap = 0;
      log(P.h, `${P.s} untaps.`, 'q');
      sba();
    }
  },
  nunno() {
    G.prompts.shift();
  },
  shyes() {
    const P = G.prompts.shift(),
      i = byId(P.id);
    if (i) {
      hurt(ME(), P.n, P.s);
      i.tap = 0;
    }
  },
  dueno() {
    const P = G.prompts.shift(),
      i = byId(P.id);
    if (P.lose) {
      lose(ME(), P.s);
      return;
    }
    if (i && P.t === 'due') {
      log(HU, `${P.s} is sacrificed.`, 'q');
      sacr(i);
    }
  },
  braok(a) {
    const P = G.prompts.shift(),
      i = a.id != null && byId(a.id);
    if (i) {
      log(HU, `You sacrifice ${card(i).n}.`);
      sacr(i);
    } else {
      hurt(ME(), 2, P.s);
      draw(G.players[P.p], 1);
      log(HU, 'You lose 2 life.', 'bad');
    }
  },
  blk(a) {
    if (!G.cb) return;
    if (a.bl) G.cb.bl = blkMerge(a.bl);
    for (const x of G.cb.atks) {
      const i = byId(x.id),
        L = G.cb.bl[x.id];
      if (i && L?.length && L.length < minBlk(i)) G.cb.bl[x.id] = [];
      else if (i && L?.length > 1 && has(i, 'O')) G.cb.bl[x.id] = L.slice(0, 1);
    }
    G.prompts.shift();
  },
  fog() {
    G.fog = 2; // this combat only
    G.prompts.shift();
  },
  keep() {
    G.prompts.shift();
    const n = G.opts.mull === 'free' ? 0 : ME().mull - 1;
    if (n > 0) G.prompts.unshift({ t: 'bottom', n, ...(G.net ? { h: HU } : {}) });
  },
  mull() {
    const p = ME();
    p.mull++;
    p.lib.push(...p.hand);
    shuffle(p.lib);
    p.hand = p.lib.splice(0, 7);
  },
  picked(a) {
    const current = G.prompts[0];
    if (current?.sacGroup != null || current?.discardGroup != null) {
      const p = ME(),
        pool =
          current.t === 'disc'
            ? p.hand
            : p.bf.filter(
                i =>
                  i.id !== current.no &&
                  matches(i, current.ts) &&
                  !(current.t === 'sac' && unsacrificed(i)) &&
                  (!current.flt || fit(i, current.flt, p))
              );
      if (
        !Array.isArray(a.ids) ||
        new Set(a.ids).size !== a.ids.length ||
        a.ids.length !== Math.min(pool.length, current.n) ||
        a.ids.some(id => !pool.some(i => i.id === id))
      )
        return;
    }
    if (
      current?.t === 'bottom' &&
      (!Array.isArray(a.ids) ||
        new Set(a.ids).size !== a.ids.length ||
        a.ids.length !== Math.min(current.n, ME().hand.length) ||
        a.ids.some(id => !ME().hand.some(i => i.id === id)))
    )
      return;
    if (
      current?.cleanup &&
      (!Array.isArray(a.ids) ||
        new Set(a.ids).size !== current.n ||
        a.ids.length !== current.n ||
        a.ids.some(id => !ME().hand.some(i => i.id === id)))
    )
      return;
    const P = G.prompts.shift(),
      ids = a.ids || [];
    if (P.dv != null) {
      const q = G.players[P.h ?? HU],
        i = byId(P.dv);
      if (i) devoured(q, i, P.dvn, ids);
      return;
    }
    if (P.t === 'keep') {
      const L = ME().bf.filter(i => matches(i, P.ts) && !ids.includes(i.id));
      for (const i of L)
        if (byId(i.id)) {
          if (P.m === 'opf') sacr(i);
          else strike(i, P.m, ME(), {}, null);
        }
      log(
        HU,
        `You keep ${group(
          ids
            .map(byId)
            .filter(Boolean)
            .map(i => card(i).n)
        )}.`
      );
      return;
    }
    for (const id of ids) {
      const w = where(id);
      if (!w) continue;
      const i = w.c;
      if (P.t === 'bottom') move(i, 'lib');
      else if (P.t === 'top') move(i, 'top', { force: 1 });
      else {
        if (P.cn != null && !card(i).land) {
          const j = byId(P.cn);
          if (j) put(j, 'p1', 1);
        }
        log(HU, `You ${P.t === 'sac' ? 'sacrifice' : 'discard'} ${card(i).n}.`);
        if (P.t === 'disc' && P.discardGroup != null) recordDiscard(cxo({ g: P.discardGroup }), i);
        if (P.t === 'sac') effectSacrifice(i, P.sacGroup);
        else asCause(P.by, () => move(i, 'gy'));
      }
    }
    if (P.cleanup) finishCleanup(ME());
  },
  skip() {
    if (G.prompts[0]?.cleanup) return;
    G.prompts.shift();
  },
  // stops: pass at a phase where you set a stop; set your stops (bits per seat whose turn it is) and your "Moment!" seconds
  pass() {
    const t = stopNow();
    if (t?.w[0] === HU) (t.pd ??= []).push(t.w.shift()); // pd: passed in this window
  },
  // pass here and at the later stops of this combat, until someone puts something new on the stack (priorityWindow)
  passc() {
    if (!combatStop() || stopNow().w[0] !== HU) return;
    (G.cpass ??= {})[HU] = 1;
    // the stop reached here is done, also for a second window of the same kind after first-strike damage
    if (G.cstop?.[HU]) G.cstop[HU] &= ~(stopNow().cs || 0);
    CM.pass();
  },
  stops(a) {
    if (a.c != null) {
      // stops for this combat or, before it, the next one (see held in priority.js)
      (G.cstop ??= {})[HU] = a.c & 7;
      const t = stopNow();
      if (t && held(HU, t) && !t.w.includes(HU) && !t.pd?.includes(HU)) t.w.push(HU); // the window is open: still in time
      return;
    }
    const b = {},
      B = a.b && typeof a.b === 'object' ? a.b : {};
    for (const k in B) {
      const j = +k,
        v = B[k] | 0;
      if (G.players[j] && v > 0 && v < 128) b[j] = v;
    }
    (G.stops ??= {})[HU] = b;
    if (typeof a.full === 'boolean') (G.fullPriority ??= {})[HU] = a.full;
    (G.mom ??= {})[HU] = Math.max(0, Math.min(10, Math.round(+a.m) || 0));
  },
  // "Moment!": while the window for someone else's triggered ability is open, halt it to respond (or let it go)
  moment() {
    const it = G.stack.at(-1);
    if (!it || !momentOpen(it) || G.priority.seat !== HU) return;
    it.hold = { [HU]: 1 };
    delete it.mwe;
    G.priority.wait = 'stack';
  },
  mpass() {
    const it = G.stack.at(-1);
    if (it && momentOpen(it)) passStack(HU);
  },
  ok() {
    if (G.priority?.wait === 'stack') passStack(HU);
  },
  payun() {
    const P = G.prompts[0],
      it = G.stack.at(-1);
    if (P?.t !== 'counterPay' || P.h !== HU || !it || it.id !== P.entry) return;
    const plan = planPay(ME(), { g: P.cost, pips: [], x: 0 });
    if (!plan) return;
    G.prompts.shift();
    doPay(ME(), plan);
    it.counterPaid = true;
    log(HU, `You pay ${P.cost} for ${card(it.c).n}.`);
  },
  bc() {
    if (!canCombat()) return;
    G.step = 'beginCombat';
    G.bc = 1;
    log(HU, vai(ME()) ? `${ME().name} goes to combat.` : 'You go to combat.');
    combatBegins(ME());
  },
  atk(a) {
    // a browser only offers what can attack; the server asks again
    a = { ...a, A: (a.A || []).filter(x => byId(x.id)?.c === HU && canAtk(byId(x.id))) };
    G.mine = 0;
    G.bc = 0; // an additional combat phase has its own beginning
    if (G.atkd === G.turns && G.xc) G.xc--;
    const first = G.atkd !== G.turns;
    G.atkd = G.turns;
    // someone has a stop at the end of your first main phase: the attack is declared after they pass
    if (first && stopSeats(3, HU).length) G.tasks.unshift({ t: 'stp', k: 3, p: HU }, { t: 'decl', p: HU, A: a.A });
    else declare(ME(), a.A);
  },
  end() {
    if (G.m2 !== G.turns) {
      const n = ME().tr.length;
      main2(ME());
      if (ME().tr.length > n) return;
    }
    G.mine = 0;
    ME().tr = [];
    G.tasks.unshift(...(G.atkd !== G.turns ? [{ t: 'stp', k: 3, p: HU }] : []), { t: 'stp', k: 5, p: HU });
  },
  cast(a) {
    const w = where(a.id);
    if (!w || (w.z === 'lib' && (w.p !== ME() || w.i || !topOk(ME(), w.c)))) return;
    if (!exiledOk(w, a.o?.f)) return;
    if (a.wsp) {
      const q = stat(ME(), 'wsp').find(({ s }) => s.wst !== G.turns);
      if (q) q.s.wst = G.turns;
    }
    U.adj = a.adj || 0;
    U.x = wholeX(a.x) ?? null;
    castMe(w.c, a.o || {}, wholeX(a.xv));
  },
  land(a) {
    const w = where(a.id);
    if (w?.z === 'lib' && (w.p !== ME() || w.i || !topOk(ME(), w.c))) return;
    if (w && !exiledOk(w)) return;
    if (w && G.mine === HU + 1 && ME().land < landMax(ME()) && !noLandFrom(ME(), w.c))
      playLand(ME(), w.c, a.b ? 1 : 0, !!a.pay);
  },
  put(a) {
    const w = where(a.id);
    if (!w) return;
    const r = move(w.c, 'bf', { c: HU });
    if (r) {
      log(HU, a.r ? `You put ${card(r).n} onto the battlefield.` : `${card(r).n} goes straight onto the battlefield.`);
      etb(r);
    }
  },
  mv(a) {
    const w = where(a.id);
    if (!w) return;
    const i = w.c;
    if (a.z === 'gyf') return move(i, 'gy', { force: 1 });
    {
      const W = {
        gy: 'Graveyard',
        sac: 'sacrificed',
        ex: 'Exile',
        hand: 'Hand',
        top: 'to the top of the library',
        lib: 'to the bottom of the library'
      }[a.z];
      log(
        HU,
        `${card(i).n} → ${W}.`,
        'q',
        ['hand', 'lib'].includes(w.z) && ['hand', 'top', 'lib'].includes(a.z)
          ? `${w.p.name}: a card from ${w.z === 'hand' ? 'hand' : 'the library'} → ${W}.`
          : undefined
      );
    }
    if (a.z === 'sac') sacr(i);
    else move(i, a.z);
  },
  tap(a) {
    const i = byId(a.id);
    if (!i) return;
    if (i.c === HU && (card(i).mana || sources(ME()).some(s => s.i === i))) tapMana(ME(), i, { pl: a.pl });
    else i.tap = i.tap ? 0 : 1;
  },
  ctr(a) {
    const i = byId(a.id),
      k = a.k;
    if (!i) return;
    if (a.n > 0) {
      const z = put(i, k, 1);
      log(HU, `${card(i).n}: added ${z}× ${ctN(k)} by hand.`, 'q');
    } else if (cnt(i, k) > 0) {
      take(i, k, 1);
      log(HU, `${card(i).n}: removed 1× ${ctN(k)} by hand.`, 'q');
    }
  },
  // power and toughness set by hand (p, q), or back to the card's own values (off)
  pt(a) {
    const i = byId(a.id),
      ok = n => Number.isInteger(n) && n >= 0 && n <= 999,
      who = vai(ME()) ? `${ME().name} sets` : 'You set';
    if (!i || !card(i).cr) return;
    if (a.off) {
      if (!i.setPT) return;
      delete i.setPT;
      log(HU, `${who} ${card(i).n} back to its own power and toughness: ${pow(i)}/${tou(i)}.`, 'q');
    } else if (ok(a.p) && ok(a.q)) {
      setStats(i, a.p, a.q);
      log(HU, `${who} ${card(i).n} to ${a.p}/${a.q} by hand.`, 'q');
    }
  },
  tmp(a) {
    const i = byId(a.id);
    if (i) {
      i.mp = (i.mp || 0) + 1;
      i.mq = (i.mq || 0) + 1;
    }
  },
  dmg(a) {
    const i = byId(a.id);
    if (!i) return;
    if (card(i).loy != null) i.loy -= a.n;
    else i.dmg = (i.dmg || 0) + a.n;
  },
  steal(a) {
    const w = where(a.id);
    if (!w || w.z !== 'bf') return;
    w.p.bf.splice(w.i, 1);
    w.c.c = HU;
    w.c.sick = 1;
    ME().bf.push(w.c);
  },
  cpy(a) {
    const i = byId(a.id);
    if (!i) return;
    const c = card(i),
      n = { id: G.nid++, o: HU, c: HU, sick: 1 };
    if (i.t != null) n.t = i.t;
    else if (i.cu) n.cu = i.cu;
    else {
      n.k = i.k;
      n.tk = 1;
      if (i.f) n.f = 1;
    }
    ME().bf.push(n);
    log(HU, `Created a copy of ${c.n}.`);
    etb(n);
  },
  abil(a) {
    const p = ME(),
      j = where(a.id)?.c;
    if (!j) return;
    const z = where(j.id).z,
      F = (z === 'gy' ? gyAb(j) : z === 'bf' ? abilsFor(p, j) : abils(j)).filter(f => f.tr === a.tr),
      g = a.g || {};
    if (!F.length || (splitSecondActive() && !F.every(f => manaActivation(f) || isUp(f)))) return;
    const c = card(j);
    if (F[0].op === 'at') {
      const b = abil(p, j, F[0]);
      if (!b) return;
      payAbil(p, j, Object.assign(b, g), g.S, g.D);
      for (const x of (F[0].cnd || '').split('&')) if (/^o1(!|$)/.test(x)) cond(x, p, j); // equip only once each turn
      const it = { g: G.nid++, activated: true };
      p.tr.push({ id: G.nid++, s: j.id, n: c.n, src: { ...j }, f: { tr: 'q', op: 'at', a: F[0].a }, it });
      abilityUsed(p, { ...j }, [{ tr: 'q', op: 'at', a: F[0].a }], it);
      return;
    }
    const b = abil(p, j, F[0], { x: wholeX(a.x), ch: g });
    if (!b) return;
    const src = abilitySource(j, b);
    log(HU, `You activate ${c.n}.`);
    const u = payAbil(p, j, Object.assign(b, g, { limitKey: b.limitKey, exs: b.exs, sac: b.sac }), g.S, g.D),
      it = { sac: u, g: G.nid++, x: b.x, activated: true };
    if (b.dc) setCx(it, { dc: b.dc });
    // copying an effect that is still waiting happens at once: it would have to be decided before the stack goes on
    const copiesWaiting =
      F.length === 1 &&
      F[0].op === 'cab' &&
      F[0].a[0] === 'T' &&
      waitingAbilities(p, F[0].a[1], j.id, F[0].a[3] === 't').length;
    // "You may sacrifice a creature. If you do, add {B}{B}{B}" waits for the payment
    if (
      copiesWaiting ||
      F.every(f => ['M', 'cw', 'et', 'sr', 'cs', 'rg', 'stn', 'fu'].includes(f.op) && !needT(f) && !f.pay)
    ) {
      // "only once each turn" is normally used up on the way to the stack
      for (const x of (F[0].cnd || '').split('&')) if (/^o1(!|$)/.test(x)) cond(x, p, j);
      for (const f of F) apply(f, p, src, undefined, it);
      abilityUsed(p, src, F, it);
      if (G.ett) {
        G.mine = 0;
        p.tr = [];
      }
      return;
    }
    const n = p.tr.length;
    queue(p, src, F, it);
    if (n) p.tr.unshift(...p.tr.splice(n));
    abilityUsed(p, src, F, it);
    if (b.oth) log(HU, 'Please pay the remaining costs by hand.', 'q');
  },
  gyc(a) {
    const w = where(a.id),
      g = a.g || {},
      q = w && gyCast(ME(), w.c, { ch: g });
    if (!q) return;
    if (q.gk === 'Un') return unearth(ME(), w.c, q.pl);
    const pay = askGraveX(ME(), w.c, q, g);
    cast(ME(), w.c, { pay, x: pay.x || 0, sacs: g.S || [], discs: g.D, ch: g });
  },
  cycle(a) {
    if (splitSecondActive()) return;
    const p = ME(),
      w = where(a.id);
    if (!w) return;
    const f = card(w.c).fx.find(f => f.tr === a.tr);
    if (!f || (f.cnd && !cond(f.cnd, p, w.c)) || nameBanned(w.c)) return;
    const [m] = f.tr.slice(1).split('|'),
      C0 = parseCost(m),
      x = C0.x ? (wholeX(a.x) ?? Math.max(0, avail(p) - abilityCost(p, w.c, f, C0).cmc)) : 0,
      C = abilityCost(p, w.c, f, C0, x),
      ex = extras(f.tr.slice(1).split('|')[1]),
      S = a.g?.S || [],
      pl = withPay({ ab: w.c, f }, () => exOk(p, ex, a.id) && varyPlan(p, ex, a.g, a.id, () => planPay(p, C, 0, x)));
    if (!pl || (f.op === 'sus' && C0.x && !(x > 0))) return; // suspend X: "X can't be 0"
    if (ex.sac) {
      const L = sacPool(p, ex.sac, null).map(i => i.id);
      if (S.length !== ex.sac.n || new Set(S).size !== S.length || !S.every(id => L.includes(id))) return;
    }
    doPay(p, pl);
    exPay(p, ex, a.id, { S });
    if (x) w.c.cx = x;
    cyc(p, w.c, f);
  },
  emerge(a) {
    const w = where(a.id),
      v = byId(a.g?.S?.[0]);
    if (!w || !v || (noLifeOrSacrifice() && !card(v).land)) return;
    const was = v.tap;
    v.tap = 1;
    const co = costOf(ME(), w.c),
      pl = planPay(ME(), co.cost, co.extra - card(v).cmc);
    v.tap = was;
    if (pl) cast(ME(), w.c, { pay: { pl }, x: 0, sacs: a.g.S, em: 1 });
  },
  altl(a) {
    const w = where(a.id),
      c = w && card(w.c).fx.find(f => f.op === 'al');
    if (!c) return;
    hurt(ME(), +c.a[0], 'alternative cost');
    cast(ME(), w.c, { pay: {}, x: 0 });
  },
  flip(a) {
    const i = byId(a.id);
    if (!i) return;
    i.f = i.f ? 0 : 1;
    const c = card(i);
    if (c.loy != null && i.loy == null) i.loy = c.loy;
    log(HU, `Transformed: ${c.n}.`);
  },
  srch(a) {
    const w = where(a.id),
      f = a.f,
      p = ME();
    if (!w || w.p !== p || w.z !== 'lib') return;
    const i = w.c;
    if (f.op === 'U' && f.a[2]?.startsWith('name:') && !fit(i, f.a[2], p)) return;
    if (f.a[0] === 't') {
      CM.unpeek();
      endSearch();
      shuffle(p.lib);
      move(i, 'top', { force: 1 });
      log(HU, `${a.n}: ${card(i).n} is on top of the library.`, undefined, `${a.n}: a card is on top of the library.`);
      return;
    }
    const c = card(i),
      hid = f.op === 'U' && f.a[0] === 'x' && f.a[3] === 'f', // face down
      z = f.op === 'R' ? (f.a[1] === 'b' ? 'bf' : 'hand') : { b: 'bf', g: 'gy', x: 'ex' }[f.a[0]] || 'hand';
    log(
      HU,
      `${a.n}: ${c.n} ${{ bf: 'enters the battlefield', hand: 'to hand', gy: 'to the graveyard', ex: 'to exile' }[z]}.`,
      undefined,
      z === 'hand' ? `${a.n}: a card to hand.` : hid ? `${a.n}: a card face down in exile.` : undefined
    );
    if (z === 'hand' && p.sqg != null) {
      const X = cxo({ g: p.sqg });
      X.tk = (X.tk || 0) + 1; // put into the hand this way
    }
    if (z === 'ex' && p.sqg != null) recordExile(cxo({ g: p.sqg }), i); // exiled this way
    if (p.sqg != null && z !== 'hand' && !hid) cxo({ g: p.sqg }).su = info(i); // the card found (bec,S,F)
    const r = move(i, z, z === 'bf' ? { c: HU, tap: f.op === 'R' && f.a[3] !== 'u' ? 1 : 0 } : { force: 1 });
    const fr = r && f.op === 'R' && f.a[3] === 'q';
    if (f.a[0] === 'x') {
      const x = where(i.id);
      if (x) x.c.av = a.s;
      if (x && hid) x.c.fdx = p.i;
    }
    if (r && p.sqg != null) cxo({ g: p.sqg }).lnd = r.id; // "that land becomes …"
    if (r) etb(r);
    if (fr) fractal(r);
    if (a.last) {
      CM.unpeek();
      endSearch();
      shuffle(p.lib);
    }
  },
  pm(a) {
    const p = G.players[a.p];
    if (!p) return;
    // by hand means exactly one: no card may double or halve it
    const m = marks(p);
    m[a.k] = Math.max(0, (m[a.k] || 0) + (a.n > 0 ? 1 : -1));
  },
  concede() {
    const p = ME();
    if (p && !p.dead && !G.over) lose(p, 'conceded');
  },
  life(a) {
    const p = G.players[a.p];
    if (!p) return;
    p.life += a.n;
    if (p.life <= 0) lose(p, '0 life');
  },
  pool(a) {
    const p = ME();
    if (a.k === '*') p.pool = {};
    else p.pool[a.k] = Math.max(0, (p.pool[a.k] || 0) + a.n);
  },
  mill(a) {
    const p = G.players[a.p];
    if (p?.lib[0]) move(p.lib[0], 'gy', { force: 1 });
  },
  odisc(a) {
    const p = G.players[a.p],
      i = p?.hand.length && pick(p.hand);
    if (i) move(i, 'gy');
  },
  odraw(a) {
    const p = G.players[a.p];
    if (p) draw(p, 1);
  },
  draw1() {
    draw(ME(), 1);
  },
  mymill() {
    const i = ME().lib[0];
    if (i) {
      log(HU, `Milled: ${card(i).n}.`);
      move(i, 'gy', { force: 1 });
    }
  },
  shuf(a) {
    if (!a?.q && !libFree(ME())) return;
    CM.unpeek();
    endSearch();
    shuffle(ME().lib);
    if (!a?.q) log(HU, 'Library shuffled.', 'q');
  },
  die() {
    log(HU, `W20: ${1 + Math.floor(rnd() * 20)}`);
  },
  untapall() {
    ME().bf.forEach(i => (i.tap = 0));
  },
  tok(a) {
    const v = a.v,
      q = a.q;
    if (a.e != null) token(ME(), a.e, q);
    else {
      const m = v.match(/^(.*?)\s*(\d+)\/(\d+)\s*$/);
      for (let k = 0; k < Math.min(q, 40); k++)
        ME().bf.push({
          id: G.nid++,
          o: HU,
          c: HU,
          sick: 1,
          cu: { n: (m ? m[1] : v) || 'token', pt: m ? m[2] + '/' + m[3] : '1/1' }
        });
    }
    log(HU, `Created ${q}× ${v}.`);
  }
};
// blocks sent by a defender: only their own creatures change, the other defenders' blocks stay
// a person's search is over: "whenever an opponent searches their library"
function endSearch() {
  if (!ME().sqv) return;
  ME().sqv = 0;
  delete ME().sqg;
  searched(ME());
}
function blkMerge(bl) {
  const R = {};
  for (const [k, L] of Object.entries(G.cb.bl)) R[k] = L.filter(id => byId(id)?.c !== HU);
  if (bl && typeof bl === 'object')
    for (const [k, L] of Object.entries(bl)) {
      const a = byId(+k);
      if (!a || !G.cb.atks.some(x => x.id === a.id) || !Array.isArray(L)) continue;
      for (const id of L) {
        const b = byId(id);
        if (
          b &&
          b.c === HU &&
          !R[k]?.includes(id) &&
          Object.values(R).filter(x => x.includes(id)).length <= mbN(b) &&
          canBlock(b, a)
        )
          (R[k] ??= []).push(id);
      }
    }
  return R;
}
const H = {
  rulePick(d) {
    act('rulePick', { seq: +d.seq, pick: +d.pick });
  },
  ruleName(d) {
    act('rulePick', { seq: +d.seq, pick: d.name });
  },
  textChoice(d) {
    act('textChoice', { seq: +d.seq, value: d.word || +d.id });
  },
  legend(d) {
    act('legend', { id: +d.id });
  },
  trOrder(d) {
    act('trOrder', { entry: +d.entry });
  },
  noop() {},
  start,
  resume() {
    const g = LS.get('game3');
    if (!g) return;
    netOff();
    G = g.G;
    HU = 0;
    S.seats = g.seats;
    undo = [];
    U = U0();
    loadImg();
    go();
  },
  again() {
    if (G?.net) return H.onend();
    start();
  },
  setup() {
    if (G?.net) return H.onquit();
    clearTimeout(timer);
    U.more = 0;
    U.view = 'setup';
    scrollTo(0, 0);
    render();
  },
  imp(d) {
    U.imp = { j: d.j, n: '', t: '' };
    render();
    $('#impt').focus();
  },
  edit(d) {
    const k = S.seats[d.j],
      l = S.lists[k];
    U.imp = { j: d.j, id: l ? k : null, n: l ? l.n : dname(k) + ' (customized)', t: deckText(k), c: l?.c };
    render();
  },
  impx() {
    U.imp = null;
    render();
  },
  impok() {
    const m = U.imp;
    if (!impOk()) return;
    const id = m.id || 'u' + Date.now().toString(36);
    const r = DIO.read(m.t);
    S.lists[id] = {
      ...(S.lists[id] || {}),
      n: m.n.trim() || r.name || m.d.cmd[0] || 'My list',
      t: r.fmt === 'Text' ? m.t : r.t,
      c: m.d.cmd[0]
    };
    S.seats[m.j] = id;
    U.imp = null;
    save();
    render();
  },
  del(d) {
    const k = S.seats[d.j];
    delete S.lists[k];
    S.seats = S.seats.map((x, j) => (x === k ? (j ? '' : 'krenko') : x));
    save();
    render();
  },
  fix(d) {
    const m = U.imp;
    m.t = m.t
      .split('\n')
      .map(l => (l.includes(d.o) ? l.replace(d.o, () => d.n) : l))
      .join('\n');
    $('#impt').value = m.t;
    impUpd();
  },
  undo() {
    clearTimeout(timer);
    const g = undo.pop();
    if (!g) return;
    G = JSON.parse(g);
    Object.assign(U, {
      seen: G.lc,
      sel: null,
      mode: null,
      picks: [],
      blk: null,
      pl: null,
      dlg: null,
      more: 0,
      mo: 0,
      hold: false,
      done: null,
      lf: null,
      ld: null
    });
    go();
  },
  close() {
    U.adj = 0;
    U.x = null;
    U.sel = U.pl = null;
    U.more = 0;
    U.mo = 0;
    render();
  },
  mo() {
    U.mo = 1;
    render();
  },
  ft(d) {
    U.ftm = +d.p;
    if (U.mode?.k === 'atk' && atkFoe(G.players[+d.p])) setDef(+d.p);
    render();
  },
  fast() {
    ksOff();
    if (FLOW()) {
      U.skipT = G.active !== HU;
      if (['stack', 'stop'].includes(U.wait)) return act(U.wait === 'stack' ? 'ok' : 'pass');
    }
    U.fast = true;
    U.hold = false;
    if (U.run) U.done = U.run.id;
    U.seen = G.lc;
    go();
  },
  lw(d) {
    U.dlg.w = +d.p;
    render();
  },
  pkok() {
    const M = U.mode;
    if (M?.k !== 'pk') return;
    const n = M.ids.length,
      sp = M.sp,
      t = M.t;
    if (
      n < sp.min ||
      n > sp.max ||
      (sp.two && !swapOrder(ME(), swapFor(t.f, t.s), M.ids.map(byId))) ||
      (sp.go && !sp.go(M.ids))
    )
      return;
    U.mode = null;
    U.dlg = null;
    U.sel = null;
    if (sp.first) {
      for (const o of ME().tr) if (o === t || (o.g && o.g === t.g)) o.f = { ...o.f, tgs: M.ids };
      return H.tr({ id: t.id });
    }
    act('pk', { t: t.id, ids: M.ids, one: sp.max === 1 });
  },
  pkp(d) {
    const M = U.mode,
      k = 'P' + d.p;
    M.ids = M.ids.includes(k) ? M.ids.filter(x => x !== k) : [...M.ids, k].slice(-M.sp.max);
    render();
  },
  mopt(d) {
    const M = U.mode,
      k = +d.n;
    if (M.t.pw) {
      const W = M.t.pw,
        s = M.ids.reduce((a, j) => a + W[j + 1], 0);
      if (s + W[k + 1] <= W[0]) M.ids = [...M.ids, k];
      return render();
    }
    if (M.t.f.a[1]) {
      if (M.ids.length < M.mx) M.ids = [...M.ids, k];
      return render();
    }
    if (M.mx < 2) {
      M.ids = [k];
      return H.mook();
    }
    M.ids = M.ids.includes(k) ? M.ids.filter(x => x !== k) : [...M.ids, k].slice(-M.mx);
    render();
  },
  mozr() {
    U.mode.ids = [];
    render();
  },
  mook() {
    const M = U.mode,
      t = M.t;
    if (M.spr) {
      const md = [...M.ids].sort();
      if (!payFor(where(M.i).c, null, 0, { md }).ok) return;
      U.mode = null;
      return H.cast({ id: M.i, md });
    }
    U.mode = null;
    act('mo', { t: t.id, ids: M.ids });
  },
  fof(d) {
    act('fof', { t: ME().tr[0].id, pile: +d.n });
  },
  dg0() {
    act('dgn', { k: 0 });
  },
  dg1() {
    act('dgn', { k: 1 });
  },
  dg2() {
    act('dgn', { k: 2 });
  },
  pcolx(d) {
    act('pcol', { c: String(d.id) });
  },
  ctyx(d) {
    act('cty', { ty: String(d.id) });
  },
  njx(d) {
    act('nj', { k: +d.id });
  },
  njno() {
    act('nj', { k: -1 });
  },
  vta() {
    act('vote', { b: 0 });
  },
  vtb() {
    act('vote', { b: 1 });
  },
  w2a() {
    act('w2', { b: 0 });
  },
  w2b() {
    act('w2', { b: 1 });
  },
  taxyes() {
    act('taxyes');
  },
  taxno() {
    act('taxno');
  },
  dueyes() {
    const P = G.prompts[0];
    if (!P?.e) return act('dueyes');
    askCost(extras(P.e), P.id, `${P.w}: ${P.s}`, ch => act('dueyes', { ch }));
  },
  cmzret() {
    act('cmzret', { objectId: G.prompts[0]?.objectId });
  },
  cmzno() {
    act('cmzno', { objectId: G.prompts[0]?.objectId });
  },
  cmzcz() {
    act('cmzcz', { objectId: G.prompts[0]?.objectId });
  },
  madyes() {
    const x = document.getElementById('madx')?.value;
    act('madyes', x == null || x === '' ? {} : { x: wholeX(x) });
  },
  unlyes() {
    act('unlyes');
  },
  unlno() {
    act('unlno');
  },
  nunyes() {
    act('nunyes');
  },
  nunno() {
    act('nunno');
  },
  madno() {
    act('madno');
  },
  shyes() {
    act('shyes');
  },
  dueno() {
    act('dueno');
  },
  braok() {
    const id = U.picks[0];
    U.picks = [];
    act('braok', { id });
  },
  mute(d) {
    const t = ME().tr.find(x => x.id === +d.id);
    if (t) (U.mute ||= []).push(t.n);
    go();
  },
  hold() {
    clearTimeout(timer);
    U.hold = true;
    render();
  },
  // your stop at this phase: go on; "Moment!": halt someone else's triggered ability to respond, or let it go
  pass() {
    act('pass');
  },
  passc() {
    act('passc');
  },
  moment() {
    act('moment');
  },
  mpass() {
    act('mpass');
  },
  go() {
    ksOff();
    U.hold = false;
    U.seen = G.lc;
    if (FLOW()) U.sel = null;
    if (U.wait === 'step' && U.run) {
      snap();
      U.done = U.run.id;
    }
    go();
  },
  sel(d) {
    const id = +d.id,
      w = where(id);
    if (!w) return;
    const i = w.c,
      P = G.prompts[0],
      M = U.mode;
    U.pl = null;
    U.more = 0;
    U.mo = 0;
    if (M?.k === 'pk') {
      if (!M.sp.L.includes(i) && !M.sp.L.some(x => x.id === id)) return;
      M.ids = M.ids.includes(id) ? M.ids.filter(x => x !== id) : [...M.ids, id].slice(-M.sp.max);
      if (M.sp.own) M.ids = M.ids.filter((x, k, A) => A.findLastIndex(y => where(y).c.o === where(x).c.o) === k);
      while (M.ids.length && (M.sp.same || M.sp.lim) && !picksFit(M.sp, M.ids)) M.ids.shift();
      if (M.sp.ctl) M.ids = M.ids.filter((x, k, A) => A.findLastIndex(y => where(y).c.c === where(x).c.c) === k);
      if (M.sp.dc)
        M.ids = M.ids.filter(
          (x, k, A) =>
            typeof x !== 'number' || A.findLastIndex(y => typeof y === 'number' && byId(y).c === byId(x).c) === k
        );
      if (M.sp.dn)
        M.ids = M.ids.filter((x, k, A) => A.findLastIndex(y => card(where(y).c).n === card(where(x).c).n) === k);
      if (M.sp.sum != null) while (M.ids.reduce((a, x) => a + card(where(x).c).cmc, 0) > M.sp.sum) M.ids.shift();
      return render();
    }
    if (U.dlg?.fx) return H.srch(d);
    if (M?.k === 'cost') {
      if (
        M.z === 'bf'
          ? !okC(i) || w.z !== 'bf'
          : M.z === 'gy'
            ? !M.L.some(x => x.id === id)
            : w.z !== 'hand' || w.p.i !== HU || id === M.self || (M.flt && !fit(i, M.flt, ME()))
      )
        return;
      M.ids = M.ids.includes(id) ? M.ids.filter(x => x !== id) : [...M.ids, id].slice(-M.n);
      if (M.n === 1) return H.costok();
      return render();
    }
    if (M?.k === 'tgt') {
      if (w.z === 'bf') {
        if (!okT(i)) return;
        const t = M.t;
        if (M.st === 'me') {
          M.f.me = id;
          t.f.me = id;
          M.st = null;
          return render();
        }
        U.mode = null;
        return act('tg', { t: t.id, id, ctl: 1, me: t.f.me });
      }
      if (w.z === 'hand' && w.p.i === HU) {
        if (!hOk(i)) return;
        const t = M.t;
        U.mode = null;
        return act('tg', { t: t.id, id });
      }
      if (w.z === 'gy' && cand(M.f, M.t).some(x => x.id === id)) return H.tc({ id });
      return;
    }
    // a planeswalker or battle: the creatures clicked next attack it
    if (M?.k === 'atk' && w.z === 'bf' && M.W?.includes(id)) {
      setDef('w' + id);
      return render();
    }
    if (M?.k === 'atk' && w.p.i === HU && w.z === 'bf') {
      if (!canAtk(i)) return;
      // a creature marked for another target switches to the current one; a second click on it removes it
      M.atk[id] === U.def ? delete M.atk[id] : (M.atk[id] = U.def);
      return render();
    }
    if (M?.k === 'atk' && atkFoe(w.p)) {
      setDef(w.p.i);
      return render();
    }
    if (
      P &&
      ((['disc', 'bottom', 'top'].includes(P.t) && w.z === 'hand' && w.p.i === HU) ||
        (['sac', 'keep', 'bra'].includes(P.t) && w.z === 'bf' && w.p.i === HU && pickOk(i, P)))
    ) {
      U.picks = U.picks.includes(id) ? U.picks.filter(x => x !== id) : [...U.picks, id].slice(-(P.n || 1));
      return render();
    }
    if (P?.t === 'block' && w.z === 'bf') {
      if (w.p.i === HU && card(i).cr && !i.tap) {
        U.blk = id;
        return render();
      }
      if (U.blk && G.cb.atks.some(a => a.id === id)) return H.blk({ id });
    }
    U.sel = U.sel === id ? null : id;
    U.adj = 0;
    U.x = null;
    render();
  },
  blk(d) {
    const b = U.blk && byId(U.blk),
      a = byId(+d.id);
    if (!b) {
      U.sel = +d.id;
      return render();
    }
    if (!canBlock(b, a)) {
      U.blk = null;
      return render();
    }
    const cur = Object.keys(G.cb.bl).filter(k => G.cb.bl[k].includes(b.id));
    if (mbN(b) && cur.includes(String(a.id))) G.cb.bl[a.id] = G.cb.bl[a.id].filter(x => x !== b.id);
    else {
      if (!cur.length && blockersLeft() < 1) {
        U.blk = null;
        U.note = `No more than ${blockMax()} creature${blockMax() === 1 ? '' : 's'} can block each combat.`;
        return render();
      }
      if (cur.length > mbN(b)) for (const k in G.cb.bl) G.cb.bl[k] = G.cb.bl[k].filter(x => x !== b.id);
      (G.cb.bl[a.id] ??= []).push(b.id);
    }
    U.blk = null;
    render();
  },
  blkno() {
    G.cb.bl = {};
    U.blk = null;
    render();
  },
  blkgo() {
    U.blk = null;
    U.sel = null;
    act('blk', G.net ? { bl: G.cb.bl } : {});
  },
  fog() {
    U.blk = null;
    act('fog');
  },
  pl(d) {
    const p = G.players[+d.p];
    if (U.mode?.k === 'atk' && p.i !== HU) {
      if (atkFoe(p)) setDef(p.i);
      return render();
    }
    if (U.mode?.k === 'tgt') return H.tp(d);
    U.sel = null;
    U.more = 0;
    U.mo = 0;
    U.pl = U.pl === p.i ? null : p.i;
    render();
  },
  tp(d) {
    const M = U.mode;
    if (!aimsSeat(M.f)) return;
    const t = M.t;
    U.mode = null;
    act('tp', { t: t.id, p: +d.p });
  },
  tc(d) {
    const t = U.mode.t;
    U.mode = null;
    U.dlg = null;
    U.sel = null;
    act('tc', { t: t.id, id: +d.id });
  },
  costok() {
    const M = U.mode;
    if (M && costFits(M)) M.done(M.ids);
  },
  cancel() {
    const M = U.mode;
    U.mode = null;
    U.dlg = null;
    if (M?.k === 'pk' && !M.sp.first) return H.trx({ id: M.t.id });
    if (M?.k === 'mo' && !M.spr) return H.trx({ id: M.t.id });
    if (M?.k === 'tgt' && ((M.f.op === 'k' && M.f.a[2] === '!') || M.f.op === 'sux')) return act('tr', { t: M.t.id });
    if (M?.k === 'tgt') {
      cmd('trdrop', { t: M.t.id });
      return go();
    }
    if (M?.k === 'cost' && ME().tr.length) return go();
    render();
  },
  lands(d) {
    U.lands = U.lands === +d.p ? null : +d.p;
    render();
  },
  keep() {
    act('keep');
  },
  mull() {
    U.sel = null;
    act('mull');
  },
  picked() {
    const ids = U.picks;
    U.picks = [];
    act('picked', { ids });
  },
  skip() {
    U.picks = [];
    act('skip');
  },
  ok() {
    U.sel = null;
    act('ok');
  },
  payun() {
    act('payun');
  },
  atk() {
    U.seen = G.lc;
    if (canCombat() && bcWaits()) return H.combat();
    U.mode = { k: 'atk', atk: {}, W: atkW(ME()).map(w => w.id), auto: true };
    U.sel = null;
    if (typeof U.def === 'string' ? !U.mode.W.includes(+U.def.slice(1)) : !atkFoe(G.players[U.def]))
      U.def = foes(ME())[0].i;
    render();
  },
  combat() {
    U.seen = G.lc;
    U.sel = null;
    act('bc');
  },
  atkall() {
    for (const i of ME().bf) {
      if (canAtk(i) && pow(i) > 0) U.mode.atk[i.id] = U.def;
    }
    render();
  },
  atkgo() {
    // a target 'w'+id is a planeswalker or battle; its defending player comes from atkW
    const W = atkW(ME()),
      A = Object.entries(U.mode.atk)
        .map(([id, def]) => {
          if (typeof def !== 'string') return { id: +id, def };
          const w = W.find(x => 'w' + x.id === def);
          return w && { id: +id, def: w.d, pw: w.id };
        })
        .filter(Boolean);
    for (const a of A)
      if (stat(G.players[a.def], 'er').length && atts(byId(a.id)).some(s => card(s).aura && s.c === a.def)) {
        U.note = `${card(byId(a.id)).n} can’t attack ${G.players[a.def].name} because of Eriette.`;
        return render();
      }
    const wrong = attackDuty(ME(), A);
    if (wrong) {
      U.note = wrong;
      return render();
    }
    U.mode = null;
    act('atk', { A });
  },
  end() {
    U.sel = null;
    // the turn can't end before a creature that has to attack did so
    const left = canCombat() && ME().bf.some(canAtk) ? attackDuty(ME(), []) : '';
    if (left) {
      U.note = left;
      return render();
    }
    act('end');
  },
  cast(d) {
    const i = where(+d.id).c,
      o = {
        alt: d.alt,
        md: d.md,
        kick: +d.kick || 0,
        ac: d.ac != null ? +d.ac : undefined,
        aw: d.aw != null ? +d.aw : undefined
      },
      q = payFor(i, o.alt, 0, o);
    if (!q.ok) return;
    {
      const s = spr(card(i));
      if (s && !o.md && !o.alt) {
        const op = mdL(card(i));
        U.sel = null;
        U.mode = {
          k: 'mo',
          spr: s,
          ids: [],
          mx: s.t ? 1 : op.length,
          t: { id: -1, n: card(i).n, src: { ...i }, f: { tr: 'S', op: 'mo', a: [] }, it: {}, opts: op },
          i: i.id
        };
        return render();
      }
    }
    askCost(q.pay.ex || {}, i.id, `Additional cost for ${card(i).n}`, g => {
      U.sel = null;
      U.dlg = null;
      act('cast', { id: i.id, o: { ...o, ch: g }, adj: U.adj, x: U.x });
    });
  },
  castb(d) {
    U.sel = null;
    act('cast', { id: +d.id, o: { f: 1 }, adj: U.adj, x: U.x });
  },
  wsp(d) {
    U.sel = null;
    act('cast', { id: +d.id, o: { free: 1 }, wsp: 1, xv: $('#xv')?.value });
  },
  free(d) {
    const xv = $('#xv')?.value;
    U.sel = null;
    U.dlg = null;
    act('cast', { id: +d.id, o: { free: 1 }, xv });
  },
  land(d) {
    U.sel = null;
    U.dlg = null;
    act('land', { id: +d.id, pay: !!d.pay });
  },
  landb(d) {
    U.sel = null;
    act('land', { id: +d.id, b: 1 });
  },
  put(d) {
    U.sel = null;
    act('put', { id: +d.id });
  },
  reap(d) {
    U.sel = null;
    act('put', { id: +d.id, r: 1 });
  },
  mv(d) {
    U.sel = null;
    if (U.dlg?.sv && U.dlg.sv !== 'o' && --U.dlg.top < 1) U.dlg = null;
    act('mv', { id: +d.id, z: d.z });
  },
  mvf(d) {
    U.sel = null;
    act('mv', { id: +d.id, z: 'gyf' });
  },
  tap(d) {
    U.sel = null;
    act('tap', { id: +d.id, pl: d.pl });
  },
  adj(d) {
    U.adj = (U.adj || 0) + +d.n;
    render();
  },
  ctr(d) {
    const k = $('#mk')?.value || 'p1';
    act('ctr', { id: +d.id, k, n: +d.n });
    U.mk = k;
    U.sel = +d.id;
    U.mo = 1;
    render();
  },
  pt(d) {
    const v = k => {
        const t = $('#' + k)?.value.trim();
        return /^\d{1,3}$/.test(t) ? +t : -1;
      },
      p = v('ptp'),
      q = v('ptq');
    if (!d.off && (p < 0 || q < 0)) return $(p < 0 ? '#ptp' : '#ptq')?.focus();
    act('pt', d.off ? { id: +d.id, off: 1 } : { id: +d.id, p, q });
    if (!byId(+d.id)) return;
    U.sel = +d.id;
    U.mo = 1;
    render();
  },
  tmp(d) {
    act('tmp', { id: +d.id });
  },
  dmg(d) {
    act('dmg', { id: +d.id, n: +d.n });
  },
  steal(d) {
    U.sel = null;
    act('steal', { id: +d.id });
  },
  cpy(d) {
    act('cpy', { id: +d.id });
  },
  abil(d) {
    const w0 = where(+d.id),
      i = w0.c,
      p = ME(),
      of = j => (where(j.id)?.z === 'gy' ? gyAb(j) : where(j.id)?.z === 'bf' ? abilsFor(p, j) : abils(j)),
      F = of(i).filter(f => f.tr === d.tr),
      X = { x: U.x ?? undefined },
      a = abil(p, i, F[0], X);
    if (!a) return;
    const c = card(i);
    askCost(a.ex || {}, i.id, c.n + ': ' + F.map(fxT).join(', '), g => {
      U.sel = null;
      const x = U.x ?? undefined;
      U.x = null;
      act('abil', { id: i.id, tr: d.tr, g, x });
    });
  },
  gyc(d) {
    const i = where(+d.id).c,
      q = gyCast(ME(), i);
    if (!q) return;
    askCost(q.ex || {}, i.id, 'Cast ' + card(i).n + ' from the graveyard', g => {
      U.sel = null;
      U.dlg = null;
      act('gyc', { id: i.id, g });
    });
  },
  cycle(d) {
    const i = where(+d.id).c,
      f = card(i).fx.find(f => f.tr === d.tr),
      [m, e] = f.tr.slice(1).split('|');
    askCost(extras(e), i.id, 'Cycling', g => {
      U.sel = null;
      const x = U.x ?? undefined;
      U.x = null;
      act('cycle', { id: i.id, tr: d.tr, x, g });
    });
  },
  emerge(d) {
    const i = where(+d.id).c;
    askCost(
      { sac: { flt: 'Creature', n: 1 } },
      null,
      `Emerge: sacrifice a creature, ${card(i).n} then costs less by its mana value`,
      g => {
        const v = byId(g.S[0]),
          c = card(i);
        const was = v.tap;
        v.tap = 1;
        const pl = planPay(ME(), c.c, -card(v).cmc);
        v.tap = was;
        if (!pl) {
          U.note = `Even after sacrificing ${card(v).n} there isn’t enough mana.`;
          return render();
        }
        act('emerge', { id: i.id, g });
      }
    );
  },
  altl(d) {
    U.sel = null;
    act('altl', { id: +d.id });
  },
  flip(d) {
    act('flip', { id: +d.id });
  },
  tr(d) {
    const t = ME().tr.find(x => x.id === +d.id);
    if (!t) return;
    if (t.f.pay) {
      const src = byId(t.s) || t.src;
      if (t.f.pay[0] === '^' && !t.f.tgs) {
        U.mode = { k: 'pk', t, f: t.f, n: t.n, ids: [], sp: multi(t) };
        U.sel = null;
        return render();
      }
      const q = payable(ME(), t.f, src);
      if (!q) {
        cmd('trdrop', { t: t.id, g: 1 });
        return go();
      }
      return askCost(q.ex, t.s, t.n + ': ' + costT(...t.f.pay.split('|')), g =>
        act('trpay', { t: t.id, g, tgs: t.f.tgs })
      );
    }
    if (t.f.op === '?') return act('trdrop', { t: t.id });
    if ('vw'.includes(t.f.op)) {
      const n = tnum(t) || 1;
      U.dlg = { p: HU, z: 'lib', top: n, sv: t.f.op === 'w' && t.f.a[1] === 'o' ? 'o' : t.f.op };
      cmd('trdrop', { t: t.id, peek: n });
      return render();
    }
    if ('RU'.includes(t.f.op) && searchRule(ME())) return act('tr', { t: t.id });
    if ('RU'.includes(t.f.op)) {
      const q = num(t.f.a[t.f.op === 'R' ? 0 : 1] || '1', ME(), { ...t.it, id: t.s }) || 1;
      U.dlg = { p: HU, z: 'lib', fx: t.f, n: t.n, s: t.s, it: { ...t.it, id: t.s }, q, q0: q };
      cmd('trdrop', { t: t.id, peek: 'all' });
      return render();
    }
    if (t.f.op === 'Q' && t.f.a[1] === 'Y' && !t.f.a[2]) return act('trq', { t: t.id });
    if (needT(t.f)) {
      U.mode = { k: 'tgt', t, f: t.f, n: t.n };
      U.sel = null;
      return render();
    }
    act('tr', { t: t.id, n: $('#t' + t.id)?.value });
  },
  trx(d) {
    U.mode = null;
    U.seen = G.lc;
    cmd('trdrop', { t: +d.id, g: 1 });
    U.hold = false;
    go();
  },
  trf(d) {
    cmd('trfirst', { t: +d.id });
    U.done = null;
    go();
  },
  srch(d) {
    const D = U.dlg,
      f = D.fx,
      i = where(+d.id)?.c;
    if (!i) return;
    const a = { id: i.id, f, n: D.n, s: D.s };
    if (f.a[0] === 't') U.dlg = null;
    else if (--D.q < 1) {
      U.dlg = null;
      a.last = 1;
    }
    act('srch', a);
  },
  pm(d) {
    act('pm', { p: U.pl, k: d.k, n: +d.n });
  },
  life(d) {
    act('life', { p: U.pl, n: +d.n });
  },
  pool(d) {
    const a = U.pl;
    act('pool', { k: d.k, n: +d.n });
    U.pl = a;
    render();
  },
  mill() {
    act('mill', { p: U.pl });
  },
  odisc() {
    act('odisc', { p: U.pl });
  },
  odraw() {
    act('odraw', { p: U.pl });
  },
  zone(d) {
    U.pl = null;
    U.more = 0;
    U.sel = null;
    if (d.z === 'lib' && +d.p === HU && !libFree(ME())) {
      U.note = 'Your library stays closed. You can look through it or shuffle it only when a card tells you to.';
      return render();
    }
    U.dlg = { p: +d.p, z: d.z };
    if (NET.srv && d.z === 'lib' && +d.p === HU && !netWatch()) return cmd('peek', { n: 'all' });
    render();
  },
  dclose() {
    const x = U.dlg;
    if (x?.z === 'pick') return H.cancel();
    U.dlg = null;
    U.sel = null;
    if (x?.z === 'lib' && x.p === HU) {
      if (!NET.srv) {
        if (!x.top) cmd('shuf', { q: 1 });
      } else if (G.pk?.[HU] != null) cmd(G.pk[HU] === 'all' ? 'shuf' : 'unpeek', { q: 1 });
    }
    if (x?.fx || x?.sv) return go();
    render();
  },
  more() {
    U.more = U.more ? 0 : 1;
    U.cc = 0;
    U.sel = U.pl = null;
    U.mo = 0;
    render();
  },
  showlog() {
    U.more = 0;
    U.dlg = { z: 'log' };
    render();
  },
  draw1() {
    act('draw1');
  },
  mymill() {
    act('mymill');
  },
  shuf() {
    act('shuf');
  },
  scry() {
    if (!libFree(ME())) return;
    U.more = 0;
    U.dlg = { p: HU, z: 'lib', top: (U.dlg?.top || 0) + 1 };
    cmd('peek', { n: U.dlg.top });
    render();
  },
  die() {
    act('die');
  },
  untapall() {
    act('untapall');
  },
  tok() {
    const v = $('#tokn').value.trim(),
      q = Math.max(1, +$('#tokq').value || 1);
    if (!v) return;
    const e = U.tl.find(x => x[0].toLowerCase() === v.toLowerCase());
    act('tok', { v, q, e: e ? e[1] : null });
  }
};
const pv = $('#pv');
// large view: in the detail area, floating in dialogs, by long press on a phone
const cOf = id => {
  const w = where(id);
  return w ? w.c : G?.stack.find(s => s.c.id === id)?.c;
};
function hover(e) {
  const c = e.target.closest?.('.c, .pile[data-id]');
  if (U.view !== 'game' || !matchMedia('(hover:hover)').matches) return;
  if (c && c.closest('.dlg') && c.classList.contains('im')) {
    const r = c.getBoundingClientRect();
    pv.src = c.querySelector('img')?.src || '';
    pv.style.left = (r.right + 312 < innerWidth ? r.right + 10 : Math.max(6, r.left - 310)) + 'px';
    pv.style.top = Math.max(6, Math.min(innerHeight - 430, r.top - 60)) + 'px';
    pv.style.display = 'block';
    return;
  }
  pv.style.display = 'none';
  const h = $('#hov'),
    id = c && !c.closest('.det') && +c.dataset.id;
  if (!h) return;
  if (U.mode?.k === 'tgt') {
    const i = id && byId(id),
      v = i && okT(i) ? id : null;
    if (v !== U.hv) {
      U.hv = v;
      AR = rel();
      arrows();
    }
  }
  if (!id || id < 0 || (id === U.sel && !U.mode) || (c?.closest('.det') && $('.det .opt'))) {
    if (U.hc) {
      U.hc = null;
      h.innerHTML = '';
      h.className = '';
    }
    return;
  }
  if (U.hc === id) return;
  const i = cOf(id);
  if (!i) return;
  U.hc = id;
  h.innerHTML = cinfo(i);
  h.className = 'on';
}
document.addEventListener(
  'error',
  e => {
    if (e.target.dataset?.q) imgErr(e.target);
  },
  true
);
document.addEventListener(
  'load',
  e => {
    if (e.target.dataset?.q) imgOk(e.target);
  },
  true
);
app.addEventListener('mouseover', hover);
app.addEventListener('mouseleave', () => {
  const h = $('#hov');
  U.hc = null;
  if (h) {
    h.innerHTML = '';
    h.className = '';
  }
  pv.style.display = 'none';
});
let lp = null,
  lpd = 0;
const lpx = () => {
  clearTimeout(lp);
};
app.addEventListener('pointerdown', e => {
  lpd = 0;
  if (e.pointerType === 'mouse' || U.view !== 'game') return;
  const c = e.target.closest('.c'),
    i = c && cOf(+c.dataset.id);
  if (!i) return;
  lpx();
  lp = setTimeout(() => {
    lpd = 1;
    const b = document.createElement('div');
    b.className = 'full';
    b.innerHTML = cinfo(i);
    b.onclick = () => b.remove();
    document.body.append(b);
  }, 420);
});
for (const n of ['pointerup', 'pointercancel', 'scroll']) addEventListener(n, lpx, true);
addEventListener('pointermove', e => {
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) lpx();
});
app.addEventListener('contextmenu', e => {
  if (lpd || (e.target.closest('.c') && !matchMedia('(hover:hover)').matches)) e.preventDefault();
});
let rs;
addEventListener('resize', () => {
  clearTimeout(rs);
  rs = setTimeout(() => {
    if (U.view === 'game' && !document.activeElement?.matches('input,textarea')) render();
  }, 120);
});
app.addEventListener(
  'scroll',
  () => {
    if (U.view === 'game')
      requestAnimationFrame(() => {
        arrows();
        place();
      });
  },
  true
);
// DSYNC.hook (src/ui-decksync.js) sends changed decklists to the server when someone is logged in
const DSYNC = { hook: null, start: null };
const save = () => {
  LS.set('setup', S);
  DSYNC.hook?.();
};
let lc = { t: 0, id: null };
function quick(id) {
  if (U.mode || G.prompts.length || U.dlg) return false;
  const w = where(id);
  if (!w || w.p.i !== HU) return false;
  const c = card(w.c);
  if (w.z === 'hand' || w.z === 'cmd' || xpL(ME()).some(x => x.id === id)) {
    if (c.land) {
      if (G.mine && ME().land < landMax(ME()) && !noLandFrom(ME(), w.c)) {
        H.land({ id });
        return true;
      }
    } else if (kann(w.c) && (!K(c, 'C', 'S').length || modalCtr(c) || counterTargets(c).length)) {
      H.cast(canCast(ME(), w.c) ? { id } : { id, aw: altJ(w.c) });
      return true;
    }
  } else if (w.z === 'bf') {
    U.sel = null;
    H.tap({ id });
    return true;
  }
  return false;
}
let pressedDecision;
app.addEventListener(
  'pointerdown',
  () => {
    pressedDecision = U.view === 'game' ? G?.decisionId : undefined;
  },
  true
);
app.addEventListener('click', e => {
  const pressed = pressedDecision;
  pressedDecision = undefined;
  if (e.detail && pressed !== undefined && pressed !== G?.decisionId) return;
  if (lpd) {
    lpd = 0;
    return;
  }
  const b = e.target.closest('[data-a]'),
    n = performance.now();
  if (!b) {
    if (
      U.view === 'game' &&
      !e.target.closest('#pop,summary,input,select,label') &&
      (U.sel != null || U.pl != null || U.more)
    )
      H.close();
    return;
  }
  if (b.disabled) return;
  const d = b.dataset;
  if (netWatch() && !NETVIEW.has(d.a)) return;
  if (U.view === 'game' && d.a === 'sel' && lc.id === +d.id && n - lc.t < 380) {
    const id = lc.id;
    lc = { t: 0, id: null };
    if (!quick(id)) {
      U.sel = id;
      render();
    }
    return;
  }
  lc = d.a === 'sel' && !U.mode && !U.dlg && !G?.prompts.length ? { t: n, id: +d.id } : { t: 0, id: null };
  H[d.a](d);
});
document.addEventListener('keydown', e => {
  if (
    (e.key === ' ' || e.key === 'Enter') &&
    U.view === 'game' &&
    !netWatch() &&
    !U.dlg &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    const t = e.target;
    if (t.id === 'nmq' && e.key === 'Enter') {
      e.preventDefault();
      return U.nmq ? $('#nmr button')?.click() : undefined; // the first card found
    }
    if (t.matches('input,select,textarea,summary,a') || t.matches('button:focus-visible:not(.mb)')) return;
    const b = $('.mb');
    if (
      !b ||
      b.disabled ||
      ['end', 'again', 'keep', 'dueyes', 'dueno', 'madyes', 'unlyes', 'taxno'].includes(b.dataset.a)
    )
      return;
    e.preventDefault();
    b.click();
    return;
  }
  if (e.key === 'Escape' && U.view === 'setup') {
    if (U.imp) H.impx();
    else if (U.chk) H.chkx();
  }
  if (e.key === 'Escape' && U.view === 'game') {
    if ($('.full')) $('.full').remove();
    else if (U.mode?.k === 'pk' || U.mode?.k === 'mo') return;
    else if (U.sel != null || U.pl != null || U.more) H.close();
    else if (U.mode) H.cancel();
    else if (U.dlg) H.dclose();
  }
});
// X counts while it is typed. Drawing the window only when the box loses the focus would replace the button under the
// pointer, and the first click on it would be lost.
app.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.c === 'nmq') {
    U.nmq = t.value;
    if (G.prompts[0]?.names != null) $('#nmr').innerHTML = nameHits(G.prompts[0], U.nmq);
    return;
  }
  if (t.dataset.c !== 'xv' || t.value === '') return;
  U.x = wholeX(t.value);
  render();
});
app.addEventListener('change', e => {
  const t = e.target,
    c = t.dataset.c,
    j = t.dataset.j;
  if (!c || c === 'flt') return;
  if (c === 'opt') {
    S[t.id] = t.value;
    theme();
    if (U.view === 'game') {
      save();
      U.more = 0;
      if (t.id === 'theme') return render();
      return go();
    }
  } else if (c === 'impf') {
    const f = t.files[0];
    if (f)
      f.text().then(x => {
        const r = DIO.read(x, f.name);
        U.imp.t = r.t;
        if (!U.imp.n) U.imp.n = r.name;
        $('#impt').value = x;
        $('#impn').value = U.imp.n;
        impUpd();
      });
    return;
  } else if (c === 'impc') {
    U.imp.c = t.value;
    return impUpd();
  } else if (c === 'xv') {
    const x = wholeX(t.value);
    if (x === U.x) return;
    U.x = x;
    return render();
  } else if (c === 'name') {
    S.names = [...(S.names || ['', '', '', ''])];
    S.names[j] = t.value.replace(/[<>&"]/g, '').trim();
    LS.set('setup', S);
    return;
  } else if (c === 'seat') S.seats[j] = t.value;
  else return;
  save();
  render();
});
