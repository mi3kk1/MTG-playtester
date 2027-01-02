// Part of the interface, inserted by the build into ui.js at /*FLOW*/ (order: src/ui-parts.js). Flow control: running the game step by step, undo, act and cmd.
// ---------- Flow control ----------
const THEMES = [
    ['auto', 'Same as device'],
    ['light', 'Light'],
    ['dark', 'Dark']
  ],
  mqD = matchMedia('(prefers-color-scheme:dark)'),
  isDark = () => S.theme === 'dark' || (S.theme === 'auto' && mqD.matches);
const theme = () => {
  document.documentElement.dataset.theme = isDark() ? 'dark' : 'light';
};
theme();
mqD.addEventListener('change', () => {
  theme();
  if (U.view === 'game') arrows();
});
const TEMPO = [
  ['f', 'Flowing, stops only for you'],
  ['k', 'On click'],
  ['3200', 'Automatic, relaxed'],
  ['2000', 'Automatic, normal'],
  ['1000', 'Automatic, fast'],
  ['0', 'Instant']
];
// Tempo "Flowing" (solo only): news, shown spells and your effects without a choice go on by themselves, the game waits only
// for real decisions, and the main button always means "go on" (flowBtns in ui-board.js)
// how long things stay on show, in milliseconds: long enough to read on a phone, Continue goes on sooner
const FLOWT = { cast: 2200, answer: 3000, fight: 3000, combat: 1200, line: 900, strike: 2000, small: 350 };
const FLOW = () => S.tempo === 'f' && !!G && !G.net;
// the player is looking at a card, choosing or reading: the time stands still
const flowBusy = () =>
  U.hold ||
  U.sel != null ||
  !!U.mode ||
  !!U.dlg ||
  U.pl != null ||
  !!U.more ||
  U.tpin != null ||
  U.pbd != null ||
  !!U.tlog ||
  !!U.tstops ||
  document.body.classList.contains('dragging');
// does this stop concern you: your own stop, Manual priority, your attack or an attack on you
const flowStop = () => {
  const t = stopNow();
  return !t || !!G.fullPriority?.[HU] || held(HU, t) || !!((G.stops?.[HU]?.[t.p] | 0) & STPB[t.k]);
};
const flowFight = () => !!G.cb && (G.cb.p === HU || G.cb.atks.some(a => a.def === HU));
function snap() {
  undo.push(JSON.stringify(G));
  if (undo.length > 40) undo.shift();
}
// runs step by step until you have to decide something
function go() {
  if (NET.srv) return netGo();
  clearTimeout(timer);
  if (U.tauto && G && !G.over) U.fast = true; // auto-pass: like "Skip ahead", until it is switched off
  const F = FLOW();
  if (F && U.skipT) G.active === HU ? (U.skipT = false) : (U.fast = true); // "Skip turn": on until your own turn
  const click = S.tempo === 'k' && !U.fast,
    T = U.fast || S.tempo === 'k' ? 0 : F ? 1000 : +S.tempo;
  U.wait = null;
  U.run = null;
  U.hv = null;
  U.seen ??= G.lc || 0;
  const show = ms => {
      render();
      if (U.hold) return;
      // "Flowing": what is on show stays while you look at a card
      const on = () => (F && !U.fast && flowBusy() ? (timer = setTimeout(on, 300)) : go());
      timer = setTimeout(on, ms);
    },
    // someone else's spell or ability you can respond to: with Moment! seconds set, it resolves by itself when the bar
    // runs out unless you press Respond; with Moment! off the game waits for you
    react = it => {
      const ms = 1000 * (+S.tmom || 0);
      if (!ms || G.fullPriority?.[HU] || U.hold || it.hold?.[HU] || it.p === HU) {
        U.mwEnd = null;
        return halt('stack');
      }
      U.mwTot = ms;
      U.mwEnd = Date.now() + ms;
      if (F) return halfway('stack', ms, () => act('ok'));
      halt('stack');
      timer = setTimeout(() => {
        if (U.wait !== 'stack' || G.stack.at(-1) !== it || U.hold) return;
        act('ok');
      }, ms);
    },
    halt = w => {
      U.wait = w;
      U.fast = false;
      U.done = null;
      if (!G.net) LS.set('game3', { G, seats: S.seats });
      render();
    };
  // "Flowing": halts for a moment and goes on by itself. While you look at a card or choose, the time stands still.
  const halfway = (w, ms, next) => {
    U.mwTot = ms;
    U.mwEnd = Date.now() + ms;
    halt(w);
    let was = false;
    const tick = () => {
      if (U.wait !== w) return;
      if (flowBusy()) was = true;
      else if (was) {
        was = false;
        U.mwEnd = Date.now() + ms;
        render();
      } else if (Date.now() >= U.mwEnd) return next();
      timer = setTimeout(tick, was ? 200 : Math.max(20, Math.min(200, U.mwEnd - Date.now())));
    };
    tick();
  };
  let KL = click;
  const hot = b =>
    KL &&
    G.log.some(
      l => l.n > b && (l.k === 'bad' || l.k === 'dead' || (l.k === 'good' && l.p > 0) || / activates /.test(l.s))
    );
  for (let n = 0; n < 20000; n++) {
    if (G.fault) return halt('paused');
    // whoever passes for the combat doesn't have to click through its steps either, until something new is on the stack
    const top = G.stack.at(-1);
    KL = click && !(passesCombat(HU) && !(top && combatNews(top, HU)));
    if (G.over) {
      finish();
      return halt('over');
    }
    if (!G.cb) U.strike = 0;
    // damage after first strike is a step of its own: first only the arrows of those who strike now, on show before it happens
    else if (
      T &&
      G.tasks[0]?.t === 'dmg' &&
      G.tasks[0].f &&
      !G.stack.length &&
      !G.prompts.length &&
      !G.players.some(q => q.tr.length) &&
      U.strike !== 2
    ) {
      U.strike = 2;
      return show(F ? FLOWT.strike : T);
    }
    const p = ME(),
      t = p.tr[0];
    if (t && G.prompts.length && G.prompts[0].t !== 'block' && !U.mode && !U.dlg?.fx && !U.dlg?.sv) {
      const q = tableStep(() => advance(1));
      if (q === 'prompt' || q === 'over') return halt(q);
      continue;
    }
    if (t) {
      if (U.mode || U.dlg?.sv || U.dlg?.fx) return render();
      const k = ask(t);
      U.ask = k;
      if (k === '-') {
        p.tr = p.tr.filter(x => x !== t && !(t.f.pay && x.g && x.g === t.g));
        if (!t.f.pay && t.f.op !== '?' && !t.f.cnd && !chosenFor(t)?.skip)
          log(HU, `${t.n}: nothing suitable for “${fxT(t.f)}”.`, 'q');
        continue;
      }
      if (k) {
        U.run = { id: t.id };
        if (k === 'tgt') {
          U.mode = { k: 'tgt', t, f: t.f, n: t.n };
          U.sel = null;
          if (isGy(t.f)) U.dlg = { z: 'pick' };
          if (((t.f.op === 'F' && t.f.a[0] === 'C') || t.f.op === 'mc') && t.f.me == null) {
            U.mode.st = 'me';
            const L = p.bf.filter(i => okT(i));
            if (!L.length) {
              U.mode = null;
              p.tr = p.tr.filter(x => x !== t);
              log(HU, `${t.n}: no suitable permanent of yours.`, 'q');
              continue;
            }
          }
        }
        if (k === 'multi') {
          U.mode = { k: 'pk', t, f: t.f, n: t.n, ids: [], sp: multi(t) };
          U.sel = null;
        }
        if (k === 'mo') {
          const x = t.f.a[0];
          U.mode = { k: 'mo', t, ids: [], mx: t.f.a[1] ? +x : Math.min(+x || 1, t.opts.length) };
          U.sel = null;
        }
        return halt('ask');
      }
      if (KL && U.done !== t.id) {
        U.run = { id: t.id };
        return halt('step');
      }
      if (T && U.done !== t.id) {
        U.done = t.id;
        U.run = { id: t.id, t0: performance.now(), ms: T };
        return show(T);
      }
      U.done = null;
      if (t.f.op === 'Q' && t.f.a[1] === 'Y' && !t.f.a[2]) {
        p.tr.shift();
        G.prompts.push({ t: 'disc', n: Math.min(p.hand.length, tnum(t) || 1), s: t.n, discardGroup: t.it?.g });
      } else {
        if (
          tableStep(() => {
            doTr(t);
            sba();
          }) === 'paused'
        )
          return halt('paused');
      }
      if (T) return show(Math.min(500, T * 0.25));
      continue;
    }
    prepareStack();
    if (G.prompts[0]?.t === 'trOrder') return halt('prompt');
    const it = G.stack.at(-1);
    if (it && KL && !it.sh) {
      it.sh = 1;
      // simple triggered abilities without targets pass by (they are in the log); activated abilities and targeted triggers
      // of others are shown: a reaction window if you can respond, otherwise a short animation while the game goes on
      const quiet = it.trig && !it.ab && !(it.fx || []).some(f => f.tg != null || f.tf != null);
      if (!quiet && (it.p !== HU || G.stack.length > 1)) {
        it.sth = 1; // shown here: no extra Moment! window for it
        if (it.p !== HU && !canAnswer(p)) {
          fxToast(it);
          return show(1400);
        }
        return halt('step');
      }
    }
    if (it && T) {
      if (!it.sh) {
        it.sh = 1;
        if (F && it.p !== HU) {
          if (it.trig && !it.ab && !(it.fx || []).some(f => f.tg != null || f.tf != null)) continue; // simple triggers: in the log
          it.sth = 1;
          if (needMe(it)) continue; // you are asked about it right away: not shown first
          fxToast(it);
          if (!canAnswer(p)) return show(FLOWT.cast);
          return halfway('step', p.hand.some(respond) ? FLOWT.answer : FLOWT.cast, () => H.go());
        }
        if (!G.priority?.wait) return show(T * (it.p !== HU ? 0.8 : G.stack.length > 1 ? 1 : 0.4));
      }
      if (!it.fz && (it.fx || []).some(f => f.tg != null) && it.fx.every(f => f.tg == null || !byId(f.tg))) {
        it.fz = 1;
        return show(T * 0.8);
      }
    }
    if (
      !U.fast &&
      !G.stack.length &&
      !G.prompts.length &&
      G.tasks[0]?.t === 'ei' &&
      !G.tasks[0].n &&
      G.active !== HU &&
      nextP(G.active) === HU &&
      G.eiw !== G.turns
    ) {
      G.eiw = G.turns;
      if (p.hand.some(h => !K(card(h), 'C', 'S').length && respond(h)))
        return F ? halfway('step', 1000 * (+S.tmom || 5), () => H.go()) : halt('step');
    }
    const b = G.lc,
      cb = G.cb,
      k0 = G.ks?.n;
    const r = tableStep(() => advance(1));
    if (r === 'paused') return halt('paused');
    if (T && G.cb && G.step === 'firstStrikeDamage' && !U.strike) {
      U.strike = 1;
      return show(F ? FLOWT.strike : T);
    }
    if (G.players.some(q => !q.ai && !q.dead && q.tr.length)) continue; // a human has triggers to handle (online: maybe someone else)
    // a stop the player set on this phase (the stop strip): "Skip ahead" passes it, auto-pass halts there
    // "Flowing" halts at your own stops even then, but never for a fight between others
    if (r === 'stop' && (F ? !flowStop() && (U.fast || (combatStop() && !flowFight())) : U.fast && !U.tauto)) {
      CM.pass();
      continue;
    }
    if (r === 'moment') {
      const it = G.stack.at(-1);
      // "Moment!" window for an opponent's triggered ability: not when skipping ahead or when the step was just shown
      if (U.fast || it.sth) {
        passStack(HU);
        continue;
      }
      const ms = 1000 * (+G.mom?.[HU] || 0);
      if (F) {
        CM.moment(); // your cards can be played at once, without pressing "Respond" first
        // only an ability on the table could answer: a shorter look is enough
        return halfway('stack', p.hand.some(respond) ? ms : Math.min(ms, 2000), () => act('ok'));
      }
      U.mwTot = ms;
      U.mwEnd = Date.now() + ms;
      halt('moment');
      timer = setTimeout(() => {
        if (U.wait !== 'moment' || G.stack.at(-1) !== it) return;
        passStack(HU);
        go();
      }, ms);
      return;
    }
    if (r !== 'limit') {
      if (r === 'over') finish();
      if (r === 'main') U.blk = null;
      if (r === 'stack' && G.stack.at(-1)) return react(G.stack.at(-1));
      return halt(r);
    }
    const kn = G.ks && G.ks.n !== k0 && !G.mine && (G.ks.c === HU || G.ks.R.some(r => r.d === HU));
    if (kn) {
      if (KL) return halt('step');
      if (T) return show(F ? FLOWT.fight : T * 2.5);
    }
    if (KL && G.lc !== b && !G.mine && !(G.stack.at(-1) && !G.stack.at(-1).sh)) {
      const on0 = G.cb && G.cb !== cb && G.cb.atks.some(a => a.def === HU);
      if (!on0 && (hot(b) || (G.cb && G.cb !== cb && G.cb.p))) return halt('step');
    }
    if (T && G.lc !== b && !G.mine && !(G.stack.at(-1) && !G.stack.at(-1).sh))
      return show(
        F
          ? G.log.at(-1)?.k === 'q'
            ? FLOWT.small
            : G.cb
              ? FLOWT.combat
              : FLOWT.line
          : T * (G.log.at(-1)?.k === 'q' ? 0.12 : G.cb ? 0.5 : 0.3)
      );
  }
  render();
}
function finish() {
  if (G.done) return;
  G.done = 1;
  if (G.over.draw) return;
  const r = LS.get('rec', {}),
    k = S.seats[0];
  r[k] ??= { w: 0, l: 0 };
  (G.net ? G.over.w === HU : G.over.win) ? r[k].w++ : r[k].l++;
  LS.set('rec', r);
}
// cmd: a change without its own undo step; act: one player action (undo step, then the game goes on)
function cmd(n, a = {}) {
  if (typeof n === 'function') {
    n();
    return true;
  }
  if (NET.srv) return (netSend(n, a), false);
  CM[n](a);
  return true;
} // a function: only for tests
function act(n, a) {
  if (G.fault) return;
  if (!handOk() && byHand(n, a)) {
    U.note = HANDNO;
    return render();
  }
  ksOff();
  clearTimeout(timer);
  if (!NET.srv) {
    snap();
    invalidateDecision();
  }
  U.seen = G.lc;
  U.hold = false;
  U.mo = 0;
  U.ftm = null;
  if (NET.srv) cmd(n, a);
  else {
    const action = typeof n === 'string' ? { name: n, args: a, actor: HU } : null;
    const error =
      n === 'rulePick'
        ? answerRule(HU, a)
        : tableStep(
            () => {
              if (cmd(n, a)) sba();
            },
            true,
            action
          );
    if (error) {
      PLUS.toast(error, 1);
      return render();
    }
  }
  go();
}
function start() {
  netOff();
  const ds = S.seats
    .map((k, j) => k && { name: j ? nam(j, k) : 'You', ai: j > 0, deck: getDeck(k) })
    .filter((d, j) => d && d.deck.n >= 40);
  const seen = {};
  for (const d of ds) {
    seen[d.name] = (seen[d.name] || 0) + 1;
    if (seen[d.name] > 1) d.name += ' ' + seen[d.name];
  }
  newGame(ds, { lvl: +S.lvl, stop: S.stop, start: S.start, mull: S.mull });
  G.ich = nam(0);
  undo = [];
  U = U0();
  scrollTo(0, 0);
  loadImg();
  go();
}
const U0 = () => ({ view: 'game', sel: null, mode: null, def: 1, picks: [], dlg: null });
const pause = ms => new Promise(r => setTimeout(r, ms)),
  API = 'https://api.scryfall.com/cards/';
let qImg = [],
  busy = false,
  soon;
const redraw = () => {
  clearTimeout(soon);
  soon = setTimeout(() => {
    if (!U.imp && !document.activeElement?.matches('input,textarea,select')) render();
    else if (U.view === 'setup') lobPics();
  }, 250);
};
const noI = new Set();
// Card lookups at Scryfall. It allows two per second and shuts a browser out for 30 seconds after a 429 answer.
let sfNext = 0;
async function sfApi(path, names) {
  for (let w; (w = sfNext - Date.now()) > 0;) await pause(w);
  sfNext = Date.now() + 550;
  const o = { signal: AbortSignal.timeout(8000) };
  if (names)
    Object.assign(o, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifiers: names.map(name => ({ name })) })
    });
  const r = await fetch(API + path, o);
  if (r.status === 429) sfNext = Date.now() + 31000;
  return r;
}
function want(L) {
  for (const n of L) {
    if (n === HIDK || IMG[n] || noI.has(n) || qImg.includes(n)) continue;
    const u = direct(n);
    if (u) {
      IMG[n] = { u };
      imgState ||= 'ok';
      redraw();
    } else qImg.push(n);
  }
  pump();
}
async function pump() {
  // cards and tokens without a direct link: ask the API, cards in batches
  if (busy || qst.sf === 'aus') return;
  busy = true;
  while (qImg.length && qst.sf !== 'aus') {
    // tokens last: each one needs its own lookup
    const tk = qImg.every(n => /^T\d+$/.test(n)) && qImg[0];
    if (tk) {
      qImg.splice(qImg.indexOf(tk), 1);
      const c = TOK[+tk.slice(1)];
      try {
        const q =
            `t:token !"${c.n}"` +
            (c.cr && /^\d+$/.test(c.p) ? ` pow=${c.p} tou=${c.q} ` + (c.col ? 'c=' + c.col : 'c=c') : ''),
          r = await sfApi('search?unique=cards&q=' + encodeURIComponent(q));
        if (r.status === 429) {
          qImg.push(tk);
          continue;
        }
        const u = r.ok && (await r.json()).data?.[0],
          x = u && sfPic(u.image_uris || u.card_faces?.find(f => f.name === c.n)?.image_uris);
        if (x) {
          IMG[tk] = { u: x };
          LS.set('img3', IMG);
          redraw();
        } else noI.add(tk);
      } catch {
        noI.add(tk);
      }
      continue;
    }
    const L = qImg.filter(n => !/^T\d+$/.test(n)).slice(0, 75);
    try {
      const r = await sfApi('collection', L);
      if (r.status === 429) continue;
      if (!r.ok) throw 0;
      const j = await r.json(),
        set = (n, u) => {
          if (!u) return;
          const x = find(n),
            t = x && (norm(x.n) === norm(n) ? x : x.back && norm(x.back.n) === norm(n) ? x.back : null);
          if (t) IMG[t.n] = { u };
        };
      for (const c of j.data || []) {
        const f = c.card_faces;
        if (f?.[0]?.image_uris) for (const y of f) set(y.name, sfPic(y.image_uris));
        else {
          const u = sfPic(c.image_uris);
          if (f) for (const y of f) set(y.name, u);
          else set(c.name, u);
        }
      }
      for (const n of L) if (!IMG[n]) noI.add(n);
      imgState = 'ok';
      qImg = qImg.filter(n => !L.includes(n));
      LS.set('img3', IMG);
      redraw();
      continue;
    } catch {
      for (const n of L) noI.add(n);
      qImg = qImg.filter(n => !L.includes(n));
    }
  }
  busy = false;
}
function loadImg() {
  const P = G.players,
    nm = L => L.filter(i => i.k).map(i => card(i).n),
    first = P.flatMap(p => nm([...p.cmd, ...p.bf, ...(p.i !== HU ? [] : p.hand)]));
  want([
    ...new Set([
      ...first,
      ...nm(G.stack.map(s => s.c).filter(Boolean)),
      ...P.flatMap(p => nm([...p.hand, ...p.lib, ...p.gy, ...p.ex]))
    ])
  ]);
}
const ME = () => G.players[HU],
  p2 = ME;
// effects chosen while resolving (looking at or picking cards, piles, by hand) are carried out at once
const trOnStk = (t, x) =>
  !G.sim &&
  !t.nst &&
  onStk(t.f) &&
  x.pile == null &&
  !['?', 'at', 'dg', 'pk', 'eva', 'brw', 'kpa', 'dar', 'v', 'w', 'nec', 'wld', 'wmf', 'mo'].includes(t.f.op);
// becoming a target: ward, and whatever triggers on it. False if a ward cost can't be paid.
function aimAt(t, x) {
  const p = ME(),
    spell = t.ann != null || t.f.tr === 'S',
    cast = spell && !G.stack.find(s => s.id === t.ann)?.copy; // a copy is not cast
  // players: once per spell or ability and player
  const seats = [x.tf, ...(x.tgs || []).filter(k => typeof k === 'string').map(k => +k.slice(1))].filter(
    k => k != null && !t.it.pAim?.includes(k)
  );
  if (seats.length) {
    for (const o of [t, ...p.tr])
      if (o === t || (o.s === t.s && o.it?.g === t.it?.g)) o.it.pAim = [...(o.it.pAim || []), ...seats];
    if (
      !aimPlayers(
        p,
        seats.map(tf => ({ tf }))
      )
    ) {
      log(HU, 'You can’t pay the cost for targeting that player.', 'q');
      return false;
    }
  }
  // a spell that targets only players
  if (cast && t.it.pAim?.length && !t.it.stgd && !(x.tgs || [x.tg]).some(k => typeof k === 'number')) {
    const more = otherAims(p, t);
    for (const o of p.tr) if (o.s === t.s) o.it.stgd = 1;
    stgFire(p, t.src, [], t.it.pAim.length + (more ? 9 : 0));
  }
  for (const id of x.tgs || [x.tg]) {
    const i = typeof id === 'number' && byId(id);
    if (!i) continue;
    if (i.c !== HU && t.f.op !== 'cln' && !wardPay(p, id, 0, cast)) {
      log(HU, `You can’t pay the cost for targeting ${card(i).n}.`, 'q');
      return false;
    }
    zielA(p, i);
    // "Whenever ~ becomes the target of a spell": once per spell and target
    if (spell && !t.it.zsd?.includes(i.id)) {
      for (const o of p.tr) if (o.s === t.s) o.it.zsd = [...(o.it.zsd || []), i.id];
      queue(G.players[i.c], i, fl(i, 'zs'), { subj: info(i), xc: p.i });
      targeted('zts', p, i);
      if (i.c !== p.i) foeSpellAims(p, i);
    }
    if (cast && !t.it.stgd) {
      for (const o of p.tr) if (o.s === t.s) o.it.stgd = 1;
      stgFire(
        p,
        t.src,
        (x.tgs || [x.tg]).filter(k => typeof k === 'number'),
        t.it.pAim?.length || otherAims(p, t)
      );
    }
    // heroic: once per spell and target
    if (cast && i.c === HU && !t.it.hr?.includes(i.id)) {
      for (const o of p.tr) if (o.s === t.s) o.it.hr = [...(o.it.hr || []), i.id];
      queue(p, i, fl(i, 'hr'));
    }
  }
  return true;
}
// other parts of the same spell still need a target
const otherAims = (p, t) => p.tr.some(o => o !== t && o.s === t.s && o.it?.g === t.it?.g && needT(o.f));
function exileFromGy(t, id) {
  const w = where(id);
  if (!w) return;
  setCx(t.it, { tg: info(w.c) });
  recordExile(cxo(t.it), w.c);
  log(HU, `${card(w.c).n} is exiled from the graveyard.`, 'q');
  const before = SRC;
  SRC = byId(t.s) || t.src || null; // the card belongs to this permanent: "exiled with ~"
  move(w.c, 'ex');
  SRC = before;
}
function doTr(t, x = {}, nv) {
  const p = ME(),
    n = tnum(t),
    el = nv == null && $('#t' + t.id),
    v =
      nv != null
        ? Math.max(0, +nv || 0)
        : el
          ? Math.max(0, +el.value || 0)
          : n === false
            ? undefined
            : (n ?? (t.f.op === 'wld' ? t.it.amt : 1));
  const live = byId(t.s);
  const src = live && live.objectId === t.src?.objectId ? live : t.src || live;
  p.tr = p.tr.filter(y => y !== t);
  if (t.ann) return announceAnswer(p, t, aimAt(t, x) ? x : { skip: 1 });
  const early = chosenFor(t);
  if (early) x = { ...early, ...x };
  if (x.me != null) t.f.me = x.me;
  if (t.modes) return pickModes(t, t.modes, true);
  if (early && t.f.op === 'at' && x.tf != null) {
    const i = byId(t.s);
    if (i) attach(i, { pl: x.tf });
    return;
  }
  if (early && t.f.op === 'G' && !t.f.a[5] && x.tg != null) return exileFromGy(t, x.tg);
  const h = { ...t.it, ctl: x.ctl ?? t.ctl, id: t.s };
  if (!early && !aimAt(t, x)) return;
  if ('Jh'.includes(t.f.op) && x.tg != null) {
    const w = where(x.tg);
    if (w) for (const o of p.tr) if (o.s === t.s && o.it.g === t.it.g) o.it = { ...o.it, subj: info(w.c) };
  }
  // "you may A. If B happened this way, C": choosing to do A answers the "may", C isn't asked for again
  if (t.f.pay === '|' && t.g)
    for (const o of p.tr)
      if (o.g === t.g && wayFx(o)) {
        o.f = { ...o.f, pay: null };
        o.g = 0;
      }
  const f = { ...t.f, ...x, pay: null };
  if (trOnStk(t, x)) {
    // triggered and activated abilities go on the stack with their targets; they resolve in the order you handled them
    // the further steps of the same ability wait until it resolves, so they can use what it did
    const g = t.it?.g,
      rest = g != null ? p.tr.filter(y => y.s === t.s && y.it?.g === g) : [];
    p.tr = p.tr.filter(y => !rest.includes(y));
    for (const y of rest) y.nst = 1;
    const it = {
      id: G.nid++,
      p: HU,
      c: { ...src },
      trig: 1,
      hum: 1,
      hb: 1,
      ab: isAb(t.f) ? 1 : 0,
      fx: [f],
      v,
      k: t.k || 1,
      ai: 0,
      it: h,
      ...(rest.length ? { rest } : {})
    };
    let k = G.stack.length;
    while (k > 0 && G.stack[k - 1].hb && G.stack[k - 1].p === HU) k--;
    G.stack.splice(k, 0, markAbility(it));
  } else if (early || !counteredAtOnce(p, x, src)) {
    for (let k = t.k || 1; k-- > 0;) apply(f, p, src, v, h);
    if (t.f.op === 'L') G.drain = h.drain ?? v;
  }
  if (x.ctl != null) for (const o of p.tr) if (o.s === t.s) o.ctl = x.ctl;
}
// let the player choose sacrifice and discard costs, then continue
function askCost(ex, self, txt, go) {
  const st = [],
    p = ME();
  if (ex.sac?.pair) for (const flt of ex.sac.flt.split('/')) st.push({ ty: 'S', z: 'bf', flt, n: 1, pair: ex.sac });
  else if (ex.sac) st.push({ ty: 'S', z: 'bf', flt: ex.sac.flt, n: ex.sac.n, o: ex.sac.o });
  if (ex.tapc) st.push({ ty: 'T', z: 'bf', flt: ex.tapc.flt, n: ex.tapc.n, o: ex.tapc.o });
  if (ex.ret) st.push({ ty: 'R', z: 'bf', flt: ex.ret.flt, n: ex.ret.n, o: ex.ret.o });
  if (ex.gyx) st.push({ ty: 'G', z: 'gy', flt: ex.gyx.flt, n: ex.gyx.n });
  if (ex.zx) st.push({ ty: 'Z', z: 'bf', flt: ex.zx.flt, n: ex.zx.n, o: 1 });
  if (ex.hx) st.push({ ty: 'H', z: 'hand', flt: ex.hx.flt, n: ex.hx.n });
  if (ex.any === 1) st.push({ ty: 'M', z: 'bf', flt: ex.anyo === 1 ? 'Creature' : '', n: 1, o: ex.anyo });
  if (ex.each) st.push({ ty: 'K', z: 'bf', flt: 'Creature.p1c', n: ex.each });
  if (ex.blight) st.push({ ty: 'bl', z: 'bf', flt: 'Creature', n: 1 });
  if (ex.evidence != null)
    st.push({
      ty: 'ev',
      z: 'gy',
      flt: '',
      n: 99,
      of: 'evidence',
      sum: ex.evidence,
      fits: L => evidenceFits(L, ex.evidence)
    });
  if (ex.either)
    st.push({ ty: 'eo', z: 'gy', flt: '', n: 1, of: 'either', pool: () => eitherPool(p, ex.either, self) });
  if (ex.proc) st.push({ ty: 'px', z: 'gy', flt: '', n: ex.proc, of: 'proc', pool: () => procPool(p) });
  if (ex.forage) st.push({ ty: 'fo', z: 'gy', flt: '', n: 3, of: 'forage', fits: L => forageFits(p, L) });
  if (ex.team != null)
    st.push({ ty: 'tw', z: 'bf', flt: 'Creature', n: 99, of: 'team', sum: ex.team, fits: L => teamFits(L, ex.team) });
  // discarded at random: the marked cards only say how many
  if (ex.vary?.ty === 'D' || (ex.disc && !ex.drnd)) st.push({ ty: 'D', z: 'hand', flt: ex.dfl, n: ex.disc });
  // a number the player chooses: at least what makes the spell payable, at most what the mana allows
  if (ex.vary) {
    const q = st.find(s => s.ty === ex.vary.ty),
      min = ex.vary.less ? ex.varied : ex.vary.min,
      max = ex.most ?? 99;
    Object.assign(q, { n: 99, of: 'vary', rnd: ex.drnd, min, max, fits: L => L.length >= min && L.length <= max });
  }
  const got = { S: null, D: null };
  const nx = () => {
    const q = st.shift();
    if (!q) {
      U.mode = null;
      return go(got);
    }
    U.sel = null;
    U.dlg = null;
    U.mode = {
      k: 'cost',
      ...q,
      self,
      ids: [],
      txt,
      done(ids) {
        got[q.ty] = q.pair ? [...(got[q.ty] || []), ...ids] : ids;
        nx();
      }
    };
    if (q.pair) U.mode.not = got.S || [];
    if (q.z === 'gy')
      U.mode.L = q.pool
        ? q.pool()
        : [...(q.of === 'forage' ? foods(p) : []), ...p.gy.filter(i => fit(i, q.flt, p) && i.id !== self)];
    if (q.z === 'bf') {
      const L = p.bf.filter(okC);
      if (L.length && L.every(i => isTok(i) && !i.p1 && card(i) === card(L[0])) && q.n <= L.length)
        return U.mode.done(
          L.sort((a, b) => (b.tap || 0) - (a.tap || 0) || (b.sick || 0) - (a.sick || 0))
            .slice(0, q.n)
            .map(i => i.id)
        );
    }
    render();
  };
  nx();
}
function castMe(i, o = {}, xv) {
  const p = ME(),
    c = o.f ? card(i).back : card(i),
    top = G.stack.at(-1);
  let counter;
  if (!o.alt && K(c, 'C', 'S').length) {
    let choices = counterTargets(c, modalCtr(c) ? null : !!o.kick);
    // a cost that depends on the target: only what can be paid for
    if (c.fx.some(f => f.op === 'counterLess') && !o.free)
      choices = choices.filter(t => withCountered(t, () => payFor(i, o.alt, o.f, o).ok));
    if (!choices.length && !modalCtr(c)) return;
    if (choices.length) {
      const pick = rulePick(
        p,
        ['counter', i.id, choices.map(t => t.id)],
        'Choose what to counter with ' + c.n,
        choices.map(t => card(t.c).n + (t.trig ? ' (ability)' : '') + ' (' + G.players[t.p].name + ') #' + t.id),
        0,
        null,
        choices.map(t => ({ ...cardChoice(t.c), stackId: t.id }))
      );
      counter = choices[pick].id;
    }
  }
  let pay = null,
    x = 0;
  if (!o.free) {
    if (!o.alt && !o.f && c.fx.some(f => f.op === 'targetLess')) {
      const list = pricedTargets(p, i, U.adj || 0);
      if (!list.length) return;
      const labels = list.map(x => {
        const t = byId(x.target);
        return card(t).n + ' #' + t.id + ' (' + G.players[t.c].name + ') — ' + x.n + ' mana';
      });
      const pick = rulePick(
        p,
        ['costTarget', i.id, list.map(x => x.objectId)],
        'Choose a target for ' + c.n,
        labels,
        0,
        null,
        list.map(x => cardChoice(byId(x.target)))
      );
      o = { ...o, target: list[pick].target };
    }
    const q = withCountered(
      G.stack.find(t => t.id === counter),
      () => payFor(i, o.alt, o.f, o)
    );
    if (!q.ok) return;
    pay = q.pay;
    x = q.x;
    if (pay.pl?.tap.length) log(HU, `Automatically tapped: ${names(pay.pl.tap)}.`, 'q');
  } else x = +(xv ?? $('#xv')?.value ?? 0) || 0;
  U.adj = 0;
  U.x = null;
  cast(p, i, {
    pay: pay || {},
    x,
    alt: o.alt,
    f: o.f,
    kick: o.kick,
    sacs: o.ch?.S,
    discs: o.ch?.D,
    ch: o.ch,
    ctr: counter
  });
}
const setCx = (it, v) => {
  const X = cxo(it);
  Object.assign(X, v);
};

// a short animation for someone else's spell or ability while the game goes on (nothing to answer it with)
function fxToast(it) {
  if (typeof document === 'undefined' || !it?.c) return;
  const r = stRow(it),
    e = document.createElement('div');
  e.className = 'fxt';
  e.setAttribute('role', 'status');
  e.innerHTML = `${cardEl(it.c, { a: 'noop' })}<div><span class="dim">${esc(r.p?.name || '')} ${it.trig ? (it.ab ? 'activates' : 'triggers') : 'casts'}</span><b lang="en">${esc(r.c.n)}</b><span>${esc(r.w || '')}</span></div>`;
  document.querySelector('.fxt')?.remove();
  document.body.append(e);
  const ms = FLOW() ? FLOWT.cast : 1700;
  e.style.animationDuration = ms + 'ms';
  setTimeout(() => e.remove(), ms);
}
