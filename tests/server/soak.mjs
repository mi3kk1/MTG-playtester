// Long run of online games on the server, without browsers: two to four seats, humans played through commands
// (they play lands, cast what they can, attack with everything), some computer seats. Reports crashes, refused
// commands, games that stall, and views that show hidden cards.   bun tests/server/soak.mjs [seconds]
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

const SECS = +process.argv[2] || 60, HID = 'Face-down card';
const keys = Object.keys(decks.PRE);
const pick = L => L[Math.floor(Math.random() * L.length)];
const stats = { games: 0, over: 0, stalled: 0, errors: [], refused: {}, leaks: 0, rounds: 0, cmds: 0, ops: 0 };

function leak(H, s) {
  const v = H.view(s);
  for (const q of v.players) if (q.i !== s && q.hand.some(i => i.k !== HID)) return 'hand';
  for (const q of v.players) if (q.i !== s && q.lib.some(i => i.k !== HID)) return 'library';
  return '';
}

function decide(H, s, tried) {
  const G = H.G, p = G.players[s], P = G.prompts[0];
  H.view(s);
  if (P && (P.h ?? 0) === s && !(P.t === 'block' && G.stack.length)) {
    if (P.t === 'rulePick') return ['rulePick',{seq:P.seq,pick:P.fallback}];
    if (P.t === 'legend') return ['legend', { id: P.ids[0] }];
    if (P.t === 'mull') return ['keep', {}];
    if (P.t === 'block') return ['blk', { bl: {} }];
    if (['disc', 'bottom', 'top'].includes(P.t)) return ['picked', { ids: p.hand.slice(0, P.n).map(i => i.id) }];
    if (P.t === 'tax' || P.t === 'w2') return [P.t === 'tax' ? 'taxno' : 'w2', { b: 0 }];
    if (P.t === 'due' || P.t === 'shock') return ['dueno', {}];
    if (P.t === 'bra') return ['braok', {}];
    if (P.t === 'vote') return ['vote', { b: Math.random() < .5 ? 0 : 1 }];
    if (P.t === 'cmz') return [P.un || Math.random() < .5 ? 'cmzcz' : 'cmzno', {objectId:P.objectId}];
    G.op ??= 0; return ['skip', {}]; // needs operator mode
  }
  if (p.tr.length) return ['trdrop', { t: p.tr[0].id }];
  const st = G.tasks[0];
  if (!G.stack.length && st?.t === 'stp' && st.w?.[0] === s) return ['pass', {}]; // a stop or a priority window (e.g. after blockers): go on
  const it = G.stack.at(-1);
  if (it && !it.ok) return ['ok', {}];
  if (G.mine === s + 1) {
    const land = p.hand.find(i => H.card(i).land);
    if (land && !p.land) return ['land', { id: land.id }];
    const c = p.hand.find(i => !H.card(i).land && !tried.has(i.id));
    if (c) { tried.add(c.id); return ['cast', { id: c.id }]; }
    if (G.atkd !== G.turns && !tried.has('atk')) {
      tried.add('atk');
      const def = G.players.find(q => q.i !== s && !q.dead);
      const A = p.bf.filter(i => H.card(i).cr && !i.tap && !i.sick).map(i => ({ id: i.id, def: def.i }));
      if (A.length && def) return ['atk', { A }];
    }
    return ['end', {}];
  }
  return ['skip', {}];
}

// what an operator may do at any moment; a refusal ("not in combat") is fine, a crash or a stuck table is not
function operate(H, s) {
  const G = H.G, q = () => pick(G.players).i, c = pick(G.players.flatMap(p => [...p.bf, ...p.gy]).concat({ id: -1 })), n = pick([-3, -1, 1, 3]);
  H.view(s);
  const a = pick([{ k: 'life', p: q(), n }, { k: 'draw', p: q() }, { k: 'mill', p: q() }, { k: 'disc', p: q() }, { k: 'tok', p: q(), v: 'Soldier 1/1', q: 2 },
    { k: 'move', id: c.id, z: pick(['hand', 'gy', 'ex', 'top', 'lib', 'cmd', 'bf']), p: q(), e: pick([0, 1]) }, { k: 'give', id: c.id, p: q() }, { k: 'out', id: c.id }, { k: 'tap', id: c.id },
    { k: 'ctr', id: c.id, c: 'p1', n }, { k: 'dmg', id: c.id, n: 3 }, { k: 'remove', id: G.stack.at(-1)?.id }, { k: 'resolve', id: G.stack.at(-1)?.id }, { k: 'force', p: q() },
    { k: 'jump', to: pick(['combatEnd', 'main', 'end', 'turn']), p: q() }, { k: 'back' }]);
  H.act(s, 'op', a);
  if (a.k === 'back') H.act(s, 'op', { k: 'pause', on: 0 });
  stats.ops++;
}

const t0 = Date.now();
while (Date.now() - t0 < SECS * 1000) {
  const n = 2 + Math.floor(Math.random() * 3), humans = 1 + Math.floor(Math.random() * (n - 1)) + (Math.random() < .3 ? 1 : 0);
  const players = Array.from({ length: n }, (_, k) => k < Math.min(humans, n)
    ? { id: 'p' + k, name: 'P' + (k + 1), deck: { text: decks.preList(pick(keys)) } }
    : { id: null, name: 'C' + (k + 1), ai: true, deck: { text: decks.preList(pick(keys)) } });
  const H = makeHost();
  stats.games++;
  let tried = new Set(), turn = -1, steps = 0;
  try {
    H.start({ code: 'SOAK00', opts: { lvl: String(Math.floor(Math.random() * 2)) }, players });
    for (let k = 0; k < n; k++) if (!players[k].ai && Math.random() < .3) H.act(k, 'stops', { full: true });
    const oper = Math.random() < .5 && !H.act(0, 'op', { k: 'on' }); // in every second game the host interferes
    for (; steps < 6000 && !H.over && H.G.round <= 25; steps++) {
      if (oper && Math.random() < .05) operate(H, 0);
      if (H.drive() === 'paused') throw new Error('Paused ' + H.G.fault);
      const open = H.open(), s = open.length ? pick(open) : null; // in combat several players at once
      if (s == null) continue;
      if (H.G.turns !== turn) { turn = H.G.turns; tried = new Set(); }
      if (steps % 25 === 0) for (let k = 0; k < n; k++) if (!players[k].ai) { const l = leak(H, k); if (l) stats.leaks++; }
      let [c, a] = decide(H, s, tried);
      if (c === 'pass' && Math.random() < .2) c = 'passc';
      if (Math.random() < .03) H.act(s, 'stops', { c: Math.floor(Math.random() * 8) });
      const e = H.act(s, c, a);
      stats.cmds++;
      if (e) { stats.refused[c + ': ' + e] = (stats.refused[c + ': ' + e] || 0) + 1; if (!/not your decision/.test(e)) H.act(s, 'skip', {}); }
    }
    if (H.over) stats.over++; else if (steps >= 6000) stats.stalled++;
    stats.rounds += H.G.round;
  } catch (x) {
    stats.errors.push(`${x.message} (${players.map(p => p.ai ? 'C' : 'H').join('')}, round ${H.G?.round})`);
  }
}
console.log(JSON.stringify({ ...stats, avgRounds: +(stats.rounds / stats.games).toFixed(1), errors: stats.errors.slice(0, 10) }, null, 1));
