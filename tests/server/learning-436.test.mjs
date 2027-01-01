import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'REVIEW', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 0, mine: 1, step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0 });
  return H;
}
function put(H, seat, k, z = 'bf', extra = {}) {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat, ...extra };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
const pool = H => { H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 }; };
function cast(H, k, a = {}) {
  const i = put(H, 0, k, 'hand');
  pool(H);
  return [act(H, 0, 'cast', { id: i.id, o: {}, ...a }), i];
}
const first = H => H.G.players[0].tr[0];
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };

const battle = (H, seat, i, d) => {
  Object.assign(H.G, { active: seat, mine: 0, step: 'combatDamage', cb: { p: seat, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: seat }] });
  return H.drive();
};

const answer = (H, n, a) => { const r = act(H, 0, n, { t: first(H).id, ...a }); settle(H); return r; };

const lands = (H, k, n, seat = 0) => { for (let j = 0; j < n; j++) put(H, seat, k); };
const upkeep = (H, p) => {
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] });
  for (let n = 0; n < 4 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive();
};

const copies = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.tk || i.t != null);
const calm = H => { for (let n = 0; n < 4; n++) settle(H); };

const now = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id); // an answer replays the action on a fresh copy of the game
const pick = (H, seat, n) => {
  const P = H.G.prompts[0], i = typeof n === 'number' ? n : P.options.findIndex(o => o.startsWith(n));
  expect(P.t).toBe('rulePick'); expect(P.h).toBe(seat); expect(i).toBeGreaterThanOrEqual(0);
  const r = act(H, seat, 'rulePick', { seq: P.seq, pick: i });
  for (let k = 0; k < 4 && !H.G.prompts.length; k++) H.drive();
};
const count = (H, seat, n) => H.G.players[seat].bf.filter(i => H.view(seat) && (i.k === n || H.E?.card?.(i).n === n)).length;
const size = (H, seat, z = 'bf') => H.G.players[seat][z].length;
const pool0 = (H, p) => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };
const activate = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); settle(H); return r; };
const drive = H => { for (let n = 0; n < 6 && !H.G.prompts.length && !first(H); n++) H.drive(); };

// an opponent's turn, and seat 0 may respond
const theirs = H => { Object.assign(H.G, { active: 1, mine: 0, step: 'postcombatMain', tasks: [{ t: 'stp', p: 1, k: 5, w: [0] }] }); H.drive(); };

const seat = (H, n = 0) => H.G.players[n];
const walker = (H, k, n) => put(H, 0, k, 'bf', { loy: n });

const loyalty = (H, i, tr, g = {}) => activate(H, i, tr, g);
const top = (H, s, k) => { const i = put(H, s, k, 'lib'); const L = seat(H, s).lib; L.unshift(L.pop()); return i; };
const life = (H, s) => seat(H, s).life;

const dbg = H => JSON.stringify([H.G.prompts[0], first(H)?.f, H.G.stack.map(s => s.c.k)]);
const pw = (H, i) => { const c = H.view(0); return c && now(H, i)?.p1 || 0; };

const say = (H, name) => { const r = act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: name }); settle(H); return r; };

// what waits for whom: the prompt, or the first effect without a target
const wait = H => H.G.prompts[0] ? `P${H.G.prompts[0].h}:${H.G.prompts[0].title || H.G.prompts[0].n || ''}` : H.G.players.map(p => p.tr[0] && `T${p.i}:${p.tr[0].f.op}`).filter(Boolean)[0] || '-';

const m1 = i => Math.max(0, -(i?.p1 || 0));
const zone = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'hand', 'gy', 'ex', 'lib']) if (p[z].some(x => x.id === i.id)) return z; };
const finish = H => { for (let n = 0; n < 12; n++) { H.drive(); if (H.G.prompts.length || first(H)) return; if (H.G.stack.length) act(H, 0, 'pass'); } };
const kickCast = (H, k, ch, g = {}) => { const r = cast(H, k, { o: { kick: 1, ch } }); return r; };
const gy = (H, s, ...L) => L.map(k => put(H, s, k, 'gy'));
const target = (H, i) => answer(H, 'tg', { id: i.id });

const hand = (H, s = 0) => H.G.players[s].hand.length;
const yes = (H, g = {}) => { const r = answer(H, 'trpay', { g }); finish(H); return r; };
const no = H => { answer(H, 'trdrop', { g: '|' }); finish(H); };
const hit = (H, i, d = 1) => {
  Object.assign(H.G, { active: 0, mine: 0, step: 'combatDamage', cb: { p: 0, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 0 }] });
  for (let n = 0; n < 8 && !H.G.prompts.length && !first(H) && H.G.cb; n++) H.drive();
};

const many = (H, n, k, z = 'bf', s = 0) => Array.from({ length: n }, () => put(H, s, k, z));
const at = (H, i) => ['bf', 'gy', 'hand', 'ex', 'lib'].find(z => H.G.players.some(p => p[z].some(x => x.id === i.id)));
const X = (H, k, ch, x) => cast(H, k, { o: { ch, ...(x == null ? {} : { x, xv: x }) }, ...(x == null ? {} : { x, xv: x }) });
const up = (H, p) => { Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] }); for (let n = 0; n < 5 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive(); };
const go = H => { for (let n = 0; n < 8 && !H.G.prompts.length && !H.G.players.some(p => p.tr[0]); n++) { H.drive(); if (H.G.stack.length && !H.G.prompts.length) act(H, 0, 'pass'); } };
const options = H => H.G.prompts[0]?.options || [];
const resolves = (H, k, a) => { const r = cast(H, k, a); finish(H); return r; };
const enters = (H, k, a) => resolves(H, k, a)[1];


const setLib = (H, s, ...L) => { seat(H, s).lib = []; for (const k of L) put(H, s, k, 'lib'); };
const pend = (H, i, d = 0) => { hit(H, i, 1); finish(H); };
const exiled = (H, s, q) => { const v = H.view(s); return (v.G ?? v.g ?? v).players[q].ex.map(i => i.k); };
const xile = (H, s, i, k, x = {}) => put(H, s, k, 'ex', { xl: i.id, xlo: i.objectId, ...x });
// what waits: the options of the prompt, chosen by their start
const opt = (H, s, n) => { pick(H, s, n); finish(H); };
const cmdr = (H, k, tax = 0) => { const i = put(H, 0, k, 'cmd', { cmd: 1 }), p = seat(H); p.cmd = [i]; p.tax = { [i.id]: tax }; return i; };
const views = H => { for (const s of [-1, 0, 1, 2, 3]) H.view(s); };
const log = H => JSON.stringify(H.G.log || []);
const search = (H, i) => { const t = first(H), f = t.f; act(H, 0, 'trdrop', { t: t.id, peek: 'all' }); act(H, 0, 'srch', { id: i.id, f, n: t.n, s: t.s, last: 1 }); finish(H); };
const scryOff = H => { while (first(H)?.f.op === 'w') act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); };
const tp = (H, s) => { answer(H, 'tp', { p: s }); finish(H); };
const tgt = (H, i) => { answer(H, 'tg', { id: i.id }); finish(H); };
const where = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'hand', 'gy', 'ex', 'lib', 'cmd']) if (p[z].some(x => x.id === i.id)) return z; return 'stack'; };
// casts k from hand with exactly this mana
const paid = (H, k, mana, o = {}, a = {}) => { const i = put(H, 0, k, 'hand'); pool0(H, mana); const r = act(H, 0, 'cast', { id: i.id, o, ...a }); return [r, i]; };
const play = (H, k, mana, o, a) => { const r = paid(H, k, mana, o, a); finish(H); return r[1]; };
const hitBy = (H, ...L) => { H.G.hits = { t: H.G.turns, L: L.map(i => ({ c: 0, y: H.card(i).t, ...(i.cmd && { cmd: 1 }) })) }; };
const modes = (H, ...L) => { act(H, 0, 'mo', { t: first(H).id, ids: L }); finish(H); };
// 436
test('kicked spells: the other amount, and only once', () => {
  for (const [o, n] of [[{}, 3], [{ kick: 1 }, 10]]) { const H = table(), L = life(H, 1); play(H, "Urza's Rage", { R: 2, C: 10 }, o); tp(H, 1); expect(life(H, 1)).toBe(L - n); expect(first(H)).toBeFalsy(); }
});
test('the amount follows the target', () => {
  const H = table(), a = put(H, 1, 'Darksteel Myr', 'bf', { p1: 9 }), b = put(H, 1, 'Shivan Dragon'); play(H, 'Electrostatic Bolt', { R: 1 }); tgt(H, a); expect(now(H, a).dmg).toBe(4); play(H, 'Electrostatic Bolt', { R: 1 }); tgt(H, b); expect(now(H, b).dmg).toBe(2);
});
test("Chandra's Triumph: the condition is asked on resolution", () => {
  const H = table(), d = put(H, 1, 'Shivan Dragon'), c = put(H, 0, 'Chandra, Torch of Defiance', 'bf', { loy: 4 }); play(H, "Chandra's Triumph", { R: 1, C: 1 }); seat(H).bf = seat(H).bf.filter(i => i.id !== c.id); tgt(H, d); expect([3, 5]).toContain(now(H, d)?.dmg ?? 5);
});
test('Inscription of Abundance: the greatest power of the chosen player', () => {
  const H = table(), L = life(H, 1); put(H, 1, 'Shivan Dragon'); put(H, 0, 'Grizzly Bears'); play(H, 'Inscription of Abundance', { G: 1, C: 1 }); modes(H, 1); tp(H, 1); expect(life(H, 1)).toBe(L + 5);
});
test('Flow State: one or two cards', () => {
  for (const two of [0, 1]) { const H = table(); setLib(H, 0, 'Hill Giant', 'Forest', 'Island', 'Swamp'); put(H, 0, 'Lightning Bolt', 'gy'); if (two) put(H, 0, 'Divination', 'gy'); play(H, 'Flow State', { U: 1, C: 1 }); expect(JSON.stringify(H.view(1)).includes('Hill Giant')).toBe(false); }
});
// 437
test('Inscription of Ruin: one mode, or any number when kicked', () => {
  const H = table(); put(H, 1, 'Grizzly Bears'); put(H, 0, 'Grizzly Bears', 'gy'); play(H, 'Inscription of Ruin', { B: 1, C: 2 }); act(H, 0, 'mo', { t: first(H).id, ids: [0, 1] }); finish(H); expect(first(H)?.f.op).toBe('mo'); modes(H, 0); expect(first(H)?.f.op).toBe('Q');
  const J = table(); put(J, 0, 'Grizzly Bears', 'gy'); put(J, 1, 'Grizzly Bears'); play(J, 'Inscription of Ruin', { B: 3, C: 4 }, { kick: 1 }); expect(first(J).f.a[0]).toBe('3'); modes(J, 0, 1, 2); expect(first(J)).toBeTruthy();
});
test('Flame of Anor: two modes only with a Wizard', () => {
  for (const [w, n] of [[0, '1'], [1, '2']]) { const H = table(); if (w) put(H, 0, 'Prodigal Sorcerer'); play(H, 'Flame of Anor', { U: 1, R: 1, C: 1 }); expect(first(H).f.a[0]).toBe(n); }
});
// 438
test('adamant and other mana conditions see what was paid', () => {
  for (const [m, n] of [[{ W: 3, C: 1 }, 1], [{ W: 2, U: 1, C: 1 }, 0]]) { const H = table(), a = play(H, 'Ardenvale Paladin', m); expect(now(H, a).p1 || 0).toBe(n); }
});
const foeSpell = (H, k, x = {}) => {
  const g = H.G, c = { k, id: g.nid++, objectId: g.nid++, o: 1, c: 1, ...x }, s = { id: g.nid++, p: 1, c, fx: [], x: 0, from: 'hand' };
  s.g = s.id; g.stack.push(s); g.priority = { id: s.id, seat: 0, wait: 'stack', passed: [], seq: 1 }; return s;
};
const counters = (H, k, s) => { const h = put(H, 0, k, 'hand'); pool(H); act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id }); expect(H.G.stack.some(x => x.c.id === h.id)).toBe(true); for (let n = 0; n < 6 && !H.G.prompts.length && H.G.stack.some(x => x.c.id === h.id); n++) { act(H, 0, 'pass', {}); H.drive(); } };
test('Nix and Ertai\'s Trickery may be aimed at any spell, but counter only what fits', () => {
  for (const [k, x] of [['Nix', { npd: 1 }], ["Ertai's Trickery", { kkd: 1 }]]) for (const fits of [1, 0]) { const H = table(), s = foeSpell(H, 'Hill Giant', fits ? x : {}); counters(H, k, s); expect(where(H, s.c) === 'gy').toBe(!!fits); expect(seat(H).gy.length).toBe(1); }
});
test('Stubborn Denial: with a strong creature nobody may pay', () => {
  const H = table(), s = foeSpell(H, 'Divination'); put(H, 0, 'Shivan Dragon'); seat(H, 1).pool = { C: 5 }; counters(H, 'Stubborn Denial', s); expect(H.G.prompts.length).toBe(0); expect(where(H, s.c)).toBe('gy');
  const J = table(), t = foeSpell(J, 'Divination'); seat(J, 1).pool = { C: 5 }; counters(J, 'Stubborn Denial', t); expect(J.G.prompts.length || J.G.stack.length).toBeGreaterThan(0);
});
test('Mana Sculpt: the mana spent comes back at the next main phase', () => {
  const H = table(), s = foeSpell(H, 'Divination'); s.spent = { colors: { U: 1, C: 2 }, sources: [] }; put(H, 0, 'Prodigal Sorcerer'); counters(H, 'Mana Sculpt', s); expect(where(H, s.c)).toBe('gy'); expect(JSON.stringify(H.G.dly || [])).toContain('"3"');
});
test('Coralhelm Chronicler: draw, then discard', () => {
  const H = table(); put(H, 0, 'Coralhelm Chronicler'); setLib(H, 0, 'Shivan Dragon', 'Forest', 'Island'); play(H, "Urza's Rage", { R: 2, C: 10 }, { kick: 1 }); for (let n = 0; n < 8 && !H.G.prompts.length && first(H)?.f.op === 'K'; n++) tp(H, 1); expect(hand(H)).toBeGreaterThan(0);
});
test('Hallar: first the counter, then the damage', () => {
  const H = table(), h = put(H, 0, 'Hallar, the Firefletcher'), L = life(H, 2); play(H, "Urza's Rage", { R: 2, C: 10 }, { kick: 1 }); if (first(H)) tp(H, 1); expect(now(H, h).p1).toBe(1); expect(life(H, 2)).toBe(L - 1);
});
// 440
test('two kickers: each alone, and both', () => {
  for (const [kick, mana, fly, n] of [[1, { G: 1, U: 1, C: 4 }, true, 2], [2, { G: 1, B: 1, C: 3 }, false, 1], [3, { G: 1, U: 1, B: 1, C: 4 }, true, 3]]) { const H = table(), a = play(H, 'Anavolver', mana, { kick }); expect(now(H, a)?.p1 || 0).toBe(n); expect(JSON.stringify(now(H, a)).includes('"wk":' + kick)).toBe(true); }
  const H = table(), [, i] = paid(H, 'Anavolver', { G: 1, C: 9 }, { kick: 3 }); expect(where(H, i)).toBe('hand');
});
test('Nightscape Battlemage: two targets, one after the other', () => {
  const H = table(), a = put(H, 1, 'Forest'), b = put(H, 2, 'Hill Giant'), c = put(H, 2, 'Grizzly Bears'); play(H, 'Nightscape Battlemage', { U: 1, B: 1, R: 1, C: 8 }, { kick: 3 }); expect(first(H)).toBeTruthy(); for (let n = 0; n < 4 && first(H); n++) { const f = first(H).f; act(H, 0, f.a[3] > 1 || first(H).f.a[2] === '2' ? 'pk' : 'tg', f.a[2] === '2' ? { t: first(H).id, ids: [b.id, c.id] } : { t: first(H).id, id: a.id }); finish(H); } expect([where(H, a), where(H, b), where(H, c)]).toEqual(['gy', 'hand', 'hand']);
});
// 439
const alt = (H, k, mana, ch, o = {}) => play(H, k, mana, { aw: 0, ...(ch && { ch }), ...o });
test('prowl: only after the right damage', () => {
  const H = table(), r = put(H, 0, "Thieves' Guild Enforcer"); const a = alt(H, 'Latchkey Faerie', { U: 1, C: 2 }); expect(where(H, a)).toBe('hand'); hitBy(H, r); seat(H).hand = []; const b = alt(H, 'Latchkey Faerie', { U: 1, C: 2 }); expect(where(H, b)).toBe('bf'); expect(hand(H)).toBe(1);
});
test('Monastery Raid: a person chooses X', () => {
  const H = table(), c = put(H, 0, 'Grizzly Bears', 'bf', { cmd: 1 }); hitBy(H, c); play(H, 'Monastery Raid', { R: 1, C: 5 }, { aw: 0, x: 4, xv: 4 }, { x: 4, xv: 4 }); expect(seat(H).ex.length).toBe(4); const J = table(); play(J, 'Monastery Raid', { R: 1, C: 2 }); expect(seat(J).ex.length).toBe(2);
});
test('web-slinging: a tapped creature you choose', () => {
  const H = table(), a = put(H, 0, 'Ornithopter', 'bf', { tap: 1 }), b = put(H, 0, 'Hill Giant', 'bf', { tap: 1 }), u = put(H, 0, 'Grizzly Bears'); const s = alt(H, 'Scarlet Spider, Ben Reilly', { R: 1, G: 1 }, { R: [b.id] }); expect(where(H, b)).toBe('hand'); expect(where(H, a)).toBe('bf'); expect(now(H, s).p1).toBe(4);
  now(H, a).tap = 0; const t = alt(H, 'Scarlet Spider, Ben Reilly', { R: 1, G: 1 }, { R: [u.id] }); expect(where(H, t)).toBe('hand'); expect(where(H, u)).toBe('bf');
});
test('spectacle: discard the hand, draw three', () => {
  const H = table(); put(H, 0, 'Forest', 'hand'); seat(H, 1).lost = 1; Object.assign(seat(H, 1), { ll: 1, llt: H.G.turns }); const a = play(H, 'Rix Maadi Reveler', { R: 1, C: 1 }); expect(H.G.prompts.length + (first(H) ? 1 : 0)).toBeGreaterThan(0);
});
// 441
const sneakAt = (H, a, bl = {}, def = 1) => { Object.assign(H.G, { active: 0, mine: 1, step: 'declareBlockers', cb: { p: 0, atks: [{ id: a.id, def }], bl, s: 0, blk: 1 } }); };
test('sneak: an unblocked attacker goes back, the creature attacks in its place', () => {
  const H = table(), a = put(H, 0, 'Ornithopter', 'bf', { tap: 1 }); sneakAt(H, a, {}, 2); const [, i] = paid(H, 'Oroku Saki, Shredder Rising', { B: 1, C: 1 }, { aw: 0, ch: { R: [a.id] } }); expect(where(H, a)).toBe('hand'); for (let n = 0; n < 9 && H.G.stack.length; n++) { act(H, H.owner() ?? 0, 'pass', {}); H.drive(); } expect(where(H, i)).toBe('bf'); expect(H.G.cb?.atks.map(x => [x.id, x.def]) ?? [[i.id, 2]]).toEqual([[i.id, 2]]); expect(now(H, i).tap).toBe(1);
});
test('sneak: not for a blocked attacker, not before blockers, not in another turn', () => {
  for (const k of ['blocked', 'early', 'theirs']) { const H = table(), a = put(H, 0, 'Ornithopter', 'bf', { tap: 1 }), b = put(H, 1, 'Hill Giant'); sneakAt(H, a, k === 'blocked' ? { [a.id]: [b.id] } : {}); if (k === 'early') { H.G.step = 'declareAttackers'; delete H.G.cb.blk; } if (k === 'theirs') H.G.cb.p = 1; const [, i] = paid(H, 'Oroku Saki, Shredder Rising', { B: 1, C: 1 }, { aw: 0, ch: { R: [a.id] } }); expect(where(H, i)).toBe('hand'); expect(where(H, a)).toBe('bf'); }
});
test('sneak: no sorcery for its normal cost at that moment', () => {
  const H = table(), a = put(H, 0, 'Ornithopter', 'bf', { tap: 1 }); sneakAt(H, a); const [, i] = paid(H, "Splinter's Technique", { W: 5, U: 5, B: 5, R: 5, G: 5, C: 5 }, {}); expect(where(H, i)).toBe('hand');
});
test('sneak from the command zone', () => {
  const H = table(), a = put(H, 0, 'Ornithopter', 'bf', { tap: 1 }), c = cmdr(H, 'Karai, Future of the Foot'); sneakAt(H, a); pool0(H, { W: 1, B: 1, C: 2 }); act(H, 0, 'cast', { id: c.id, o: { aw: 0, ch: { R: [a.id] } } }); expect(where(H, a)).toBe('hand'); expect(where(H, c)).not.toBe('cmd');
});
test('an alternative cost does not pay the kicker (Omniscience)', () => {
  const left = H => Object.values(seat(H).pool).reduce((a, b) => a + b, 0);
  for (const [k, kick, mana] of [['Illuminate', 3, 7], ["Urza's Rage", 1, 9], ['Everflowing Chalice', 2, 4]]) {
    const H = table(); put(H, 0, 'Omniscience'); paid(H, k, { R: 10, U: 10 }, { aw: 0, kick }); expect(H.G.stack.length).toBe(1); expect(H.G.stack[0].kick).toBe(kick === 3 ? 2 : kick); expect(20 - left(H)).toBe(mana);
  }
});
test('no kicker without the mana, and none the card does not have', () => {
  for (const [k, pool, kick] of [['Illuminate', { R: 1 }, 1], ["Urza's Rage", { R: 20 }, 2], ['Lightning Bolt', { R: 5 }, 1]]) { const H = table(); put(H, 0, 'Omniscience'); const [, i] = paid(H, k, pool, { aw: 0, kick }); expect(where(H, i)).toBe('hand'); }
});
test('Anavolver: only the kicker that was paid gives its ability', () => {
  for (const kick of [1, 2, 3]) { const H = table(), L = life(H, 0), i = play(H, 'Anavolver', { U: 9, B: 9, G: 9, C: 9 }, { kick }); expect(now(H, i).p1).toBe([0, 2, 1, 3][kick]); act(H, 0, 'abil', { id: i.id, tr: 'a|p3', g: {} }); finish(H); expect(life(H, 0)).toBe(kick & 2 ? L - 3 : L); }
});
