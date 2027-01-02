// Sound effects of the table. Compares the game before and after each drawing of the page and plays what changed, so the
// engine knows nothing about sounds. Only things this player can see are used. The sounds are in sound-synth.js.
// Inserted by the build into ui.js at /*SOUND*/ (order: src/ui-parts.js); names inside SOUND.
const SOUND = (() => {
  const MODES = [
      ['', 'Off'],
      ['note', 'Notices only'],
      ['all', 'All sounds']
    ],
    // the most important first: of many things at once only the first few are heard
    ORDER =
      'win lose wipe out turn commander walker crush big counter attack decide block poison hit dies exile creature flyer spellR spellB spellU spellG spellW landW landU landB landR landG landC artifact enchantment token cast resolve bounce gain ability dice shuffle discard mill counters lay draw untap mana tap'.split(
        ' '
      ),
    RANK = new Map(ORDER.map((k, i) => [k, i])),
    NOTE = new Set(['win', 'lose', 'turn', 'decide', 'clock', 'out']),
    WAITS = new Set(['ask', 'prompt', 'stack', 'stop', 'moment']);
  const mode = () => (S.snd === true ? 'all' : MODES.some(([v]) => v === S.snd) ? S.snd : ''), // true: setting up to version 24.9
    volume = () => {
      const v = S.sndv == null ? 60 : +S.sndv;
      return v >= 0 && v <= 100 ? v / 100 : 0.6;
    };

  // ---------- Playing ----------
  let AC = null,
    out = null,
    warm = null;
  const BUF = new Map(),
    seen = {},
    count = {};
  // recorded sounds from src/sounds/ take the place of the calculated ones: {name: [file as base64, …]}
  const REC = window.SOUNDS || {},
    recorded = {};
  // reads the recordings of one sound and brings them to the loudness of the calculated one
  async function load(k) {
    const L = [];
    for (const f of REC[k] || [])
      try {
        const b = await AC.decodeAudioData(Uint8Array.from(atob(f), c => c.charCodeAt(0)).buffer),
          w = Math.round(b.sampleRate * 0.05),
          C = Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c));
        let top = 1e-9;
        for (let i = 0; i < b.length; i += w) {
          let s = 0;
          for (const c of C) for (let j = i; j < Math.min(i + w, b.length); j++) s += c[j] ** 2;
          top = Math.max(top, s / (w * C.length));
        }
        L.push({ b, g: Math.min(8, 10 ** (SYNTH.info[k].level / 20) / Math.sqrt(top)) });
      } catch (e) {
        console.warn('Recorded sound cannot be read', k, e);
      }
    if (L.length) recorded[k] = L;
  }
  function buffer(k, v) {
    const id = k + v;
    if (!BUF.has(id)) {
      const s = SYNTH.make(k, v),
        b = AC.createBuffer(2, s.L.length, s.sr);
      b.copyToChannel(s.L, 0);
      b.copyToChannel(s.R, 1);
      BUF.set(id, b);
    }
    return BUF.get(id);
  }
  // starts the sound output; browsers allow it only after a click or a key
  function open() {
    if (!mode()) return;
    if (!AC) {
      AC = new AudioContext();
      out = AC.createGain();
      const c = AC.createDynamicsCompressor(); // several sounds at once stay below the limit
      c.threshold.value = -14;
      c.ratio.value = 4;
      out.connect(c).connect(AC.destination);
      for (const k in REC) if (SYNTH.info[k]) load(k);
      // calculate the sounds one by one while nothing happens, so none has to be calculated in the middle of the game
      const L = Object.keys(SYNTH.info).flatMap(k => Array.from({ length: SYNTH.info[k].variants }, (_, v) => [k, v]));
      warm = setInterval(() => {
        const x = L.shift();
        if (!x) return clearInterval(warm);
        if (!REC[x[0]] && (mode() === 'all' || NOTE.has(x[0]))) buffer(...x);
      }, 60);
    }
    return AC.state === 'running' ? null : AC.resume();
  }
  function play(k, { vol = 1, pan = 0, at = 0, n: times = 1 } = {}) {
    if (!AC || AC.state !== 'running' || !SYNTH.info[k]) return;
    // several lands for one spell: a quick row of ticks that climbs a little
    for (let i = 1; i < times; i++) one(k, vol * 0.9, pan, at + i * 0.065, 1 + i * 0.05);
    one(k, vol, pan, at, 1);
  }
  function one(k, vol, pan, at, rate) {
    const now = AC.currentTime + at;
    if (Math.abs(now - (seen[k] ?? -1)) < 0.05) return;
    seen[k] = now;
    count[k] = (count[k] || 0) + 1;
    const rec = recorded[k],
      n = rec ? rec.length : SYNTH.info[k].variants,
      r = rec?.[count[k] % n],
      src = AC.createBufferSource(),
      g = AC.createGain(),
      p = AC.createStereoPanner();
    src.buffer = r ? r.b : buffer(k, count[k] % n);
    src.playbackRate.value = rate * (n > 1 && !r ? 0.97 + Math.random() * 0.06 : 1);
    out.gain.value = volume() ** 1.6 * 1.6;
    g.gain.value = vol * (r?.g ?? 1);
    p.pan.value = pan;
    src.connect(g).connect(p).connect(out);
    src.start(now);
  }

  // ---------- What has changed ----------
  function snap() {
    const B = new Map();
    let mineTap = 0;
    for (const p of G.players)
      for (const i of p.bf) {
        const ct = Object.values(i.ct || {}).reduce((a, n) => a + (+n || 0), 0) + Math.max(0, i.p1 || 0) + (i.loy || 0);
        B.set(i.id, { c: i.c ?? p.i, tap: !!i.tap, ct, tok: isTok(i), land: !!card(i).land });
        if (p.i === HU && i.tap) mineTap++;
      }
    return {
      lc: G.lc || 0,
      turns: G.turns || 0,
      mull: ['mull', 'bottom'].includes(G.prompts[0]?.t), // online someone else's may still be open
      turn: G.active === HU && !!G.mine && !G.over,
      wait: !G.over && G.active !== HU && !NET.wait && (G.net ? !NET.spec && owner() === HU : WAITS.has(U.wait)),
      over: G.over ? ((G.net ? G.over.w === HU : G.over.win) ? 'win' : 'lose') : '',
      B,
      mineTap,
      stack: new Map(
        G.stack.map(s => [s.id, { p: s.p, c: s.c?.id, spell: !s.trig && !s.ab, col: s.c ? kcol(card(s.c)) : '' }])
      ),
      P: G.players.map(p => ({
        life: p.life,
        dead: !!p.dead,
        poison: p.pm?.poison || 0,
        hand: p.hand.length,
        lib: p.lib.length,
        gy: new Set(p.gy.map(i => i.id)),
        ex: new Set(p.ex.map(i => i.id))
      })),
      atk: G.cb?.atks?.length || 0,
      blk: Object.values(G.cb?.bl || {}).flat().length
    };
  }
  function entered(i) {
    const c = card(i);
    if (c.land) {
      const k = kcol(c);
      return 'land' + ('WUBRG'.includes(k) ? k : 'C');
    }
    if (i.cmd) return 'commander';
    if (c.loy != null) return 'walker';
    if (c.cr) return pow(i) >= 5 ? 'big' : isTok(i) ? 'token' : has(i, 'F') ? 'flyer' : 'creature';
    if (isTok(i)) return 'token';
    return c.t.includes('Artifact') ? 'artifact' : c.t.includes('Enchantment') ? 'enchantment' : 'lay';
  }
  // an instant or a sorcery sounds like its colour
  const spell = c => (c && 'WUBRG'.includes(c) ? 'spell' + c : 'resolve');
  // the sounds for the step from o to n: [name, seat it belongs to, how often]
  function changes(o, n) {
    const E = [],
      add = (k, p, n) => E.push([k, p, n]),
      news = G.log.filter(l => l.n > o.lc).map(l => String(l.s ?? '')),
      said = re => news.some(s => re.test(s));
    if (n.over && !o.over) return [[n.over, HU]];
    if (n.turn && !o.turn) add('turn', HU);
    else if (n.wait && !o.wait) add('decide', HU);
    n.P.forEach((p, j) => {
      const q = o.P[j];
      if (p.dead && !q.dead && j !== HU) return add('out', j);
      if (p.poison > q.poison) add('poison', j);
      if (p.life <= q.life - 5) add('crush', j);
      else if (p.life < q.life) add('hit', j);
      else if (p.life > q.life) add('gain', j);
    });
    // left behind: big jumps (a connection that came back) are not played card by card
    if (n.lc - o.lc > 60) return E;
    if (n.atk > o.atk) add('attack', G.cb.p);
    if (n.blk > o.blk) add('block', G.cb.atks[0]?.def ?? HU);
    // permanents
    const gone = [];
    for (const p of G.players) for (const i of p.bf) if (!o.B.has(i.id)) add(entered(i), i.c ?? p.i);
    for (const [id, x] of o.B) {
      if (n.B.has(id)) continue;
      const inn = z => n.P.some(p => p[z].has(id));
      const k = inn('ex')
        ? 'exile'
        : x.tok || inn('gy') || G.players.some(p => p.cmd.some(i => i.id === id))
          ? 'dies'
          : 'bounce';
      gone.push([x.land && k === 'dies' ? 'discard' : k, x.c, x.land]);
    }
    if (gone.filter(g => !g[2] && g[0] !== 'bounce').length >= 4) add('wipe', HU);
    else for (const [k, p] of gone) add(k, p);
    // the stack
    for (const [id, s] of n.stack) if (!o.stack.has(id)) add(s.spell ? 'cast' : 'ability', s.p);
    for (const [id, s] of o.stack) {
      if (n.stack.has(id) || !s.spell) continue;
      if (said(/\bcounters (?!on\b)\S|\b(is|was) countered\b/)) add('counter', s.p);
      else if (!n.B.has(s.c)) add(spell(s.col), s.p);
    }
    // cards between hand, library and graveyard
    n.P.forEach((p, j) => {
      const q = o.P[j],
        fresh = G.players[j].gy.filter(
          i => !q.gy.has(i.id) && !o.B.has(i.id) && ![...o.stack.values()].some(s => s.c === i.id)
        ),
        cast = fresh.filter(i => said(/\bcasts?\b/) && news.some(s => /\bcasts?\b/.test(s) && s.includes(card(i).n)));
      if (cast.length) add(spell(kcol(card(cast[0]))), j);
      if (fresh.length > cast.length) add(q.lib > p.lib && p.hand >= q.hand ? 'mill' : 'discard', j);
      if (q.lib > p.lib && p.hand > q.hand)
        for (let k = 0; k < (j === HU ? Math.min(3, p.hand - q.hand) : 1); k++) add('draw', j);
    });
    if (said(/\bshuffled\b/)) add('shuffle', HU);
    if (said(/^W20: /)) add('dice', HU);
    // tapped, untapped, counters
    let tap = null,
      mana = 0,
      up = 0,
      ct = null;
    for (const [id, x] of n.B) {
      const y = o.B.get(id);
      if (!y) continue;
      if (x.tap && !y.tap) {
        if (x.land && x.c === HU) mana++;
        else if (tap !== HU) tap = x.c;
      }
      if (!x.tap && y.tap && x.c === HU) up++;
      if (x.ct > y.ct) ct = x.c;
    }
    if (mana) add('mana', HU, Math.min(5, mana));
    if (tap != null && n.atk <= o.atk) add('tap', tap);
    if (up > 1) add('untap', HU);
    if (ct != null) add('counters', ct);
    return E;
  }
  // at most three at a time (more would blur), the most important first, each a little later; what others do is quieter and comes from their side
  function plan(E) {
    const once = new Set(),
      F = G.players.map(p => p.i).filter(p => p !== HU);
    return E.filter(([k, p]) => k === 'draw' || (!once.has(k + p) && once.add(k + p)))
      .sort((a, b) => RANK.get(a[0]) - RANK.get(b[0]))
      .slice(0, 3)
      .map(([k, p, n], i) => {
        const own = p === HU || p == null || p < 0,
          j = F.indexOf(p);
        return [
          k,
          {
            vol: own || NOTE.has(k) ? 1 : 0.6,
            pan: own || F.length < 2 ? 0 : -0.5 + j / (F.length - 1),
            at: i * 0.12,
            n
          }
        ];
      });
  }

  let last = null,
    tick = null;
  // one tick per second while the last ten seconds of your time run
  function clock() {
    clearTimeout(tick);
    if (
      !mode() ||
      !G?.net ||
      G.over ||
      U.view !== 'game' ||
      NET.spec ||
      NET.wait ||
      !NET.clk ||
      NET.clk.s !== HU ||
      owner() !== HU
    )
      return;
    const left = NET.clk.end - Date.now();
    if (left <= 0) return;
    tick = setTimeout(
      () => {
        if (NET.clk && NET.clk.s === HU && NET.clk.end - Date.now() < 10100) play('clock');
        clock();
      },
      left > 10000 ? left - 10000 : left % 1000 || 1000
    );
  }
  function update() {
    if (!mode() || U.view !== 'game' || !G || G.fault) {
      clearTimeout(tick);
      last = null;
      return;
    }
    const o = last,
      n = (last = snap());
    clock();
    if (n.mull && (!o || !o.mull || n.lc < o.lc)) return play('shuffle');
    // the first picture, an undone step or another game: nothing has happened
    if (!o || o.mull || n.lc < o.lc || n.turns < o.turns || n.P.length !== o.P.length) return;
    let E = changes(o, n);
    if (mode() === 'note' || document.hidden) E = E.filter(([k]) => NOTE.has(k));
    for (const [k, x] of plan(E)) play(k, x);
  }

  const r0 = render;
  render = function () {
    r0.apply(this, arguments);
    try {
      update();
    } catch (e) {
      console.error(e);
    }
  };
  for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => open(), true);
  app.addEventListener('click', e => {
    if (mode() === 'all' && U.view === 'game' && e.target.closest('button.b')) play('click');
  });
  app.addEventListener('change', e => {
    if (e.target.id !== 'snd' && e.target.id !== 'sndv') return;
    if (e.target.id === 'snd') last = null;
    if (mode()) Promise.resolve(open()).then(() => play('turn'));
  });
  const controls = () =>
    `<label>Sound effects<select id="snd" data-c="opt">${MODES.map(([v, t]) => `<option value="${v}"${mode() === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Volume<input type="range" id="sndv" data-c="opt" min="0" max="100" step="5" value="${Math.round(volume() * 100)}"></label>`;
  return { controls, play, open, changes, snap, plan, count, recorded };
})();
