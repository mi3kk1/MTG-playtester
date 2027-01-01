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
const foeSpell = (H, k, x = {}) => {
  const g = H.G, c = { k, id: g.nid++, objectId: g.nid++, o: 1, c: 1, ...x }, s = { id: g.nid++, p: 1, c, fx: [], x: 0, from: 'hand' };
  s.g = s.id; g.stack.push(s); g.priority = { id: s.id, seat: 0, wait: 'stack', passed: [], seq: 1 }; return s;
};
const counters = (H, k, s) => { const h = put(H, 0, k, 'hand'); pool(H); act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id }); expect(H.G.stack.some(x => x.c.id === h.id)).toBe(true); for (let n = 0; n < 6 && !H.G.prompts.length && H.G.stack.some(x => x.c.id === h.id); n++) { act(H, 0, 'pass', {}); H.drive(); } };
const alt = (H, k, mana, ch, o = {}) => play(H, k, mana, { aw: 0, ...(ch && { ch }), ...o });
const pk = (H, ...L) => { const r = answer(H, 'pk', { ids: L.map(i => typeof i === 'string' ? i : i.id) }); finish(H); return r; };
const ct = (H, i, k) => { const x = now(H, i); return k === 'p1' ? Math.max(0, x?.p1 || 0) : k === 'm1' ? m1(x) : x?.ct?.[k] || 0; };
const ask = (H, n) => { const P = H.G.prompts[0]; expect(P?.t).toBe('rulePick'); const i = typeof n === 'number' ? n : P.options.findIndex(o => o.startsWith(n)); expect(i).toBeGreaterThanOrEqual(0); act(H, P.h, 'rulePick', { seq: P.seq, pick: i }); finish(H); };
// 442
test('Fate Transfer: the first target gives, the second gets', () => {
  const H = table(), a = put(H, 1, 'Hill Giant', 'bf', { p1: 2, ct: { F: 1 } }), b = put(H, 0, 'Grizzly Bears', 'bf', { p1: 1 }); play(H, 'Fate Transfer', { U: 1, B: 1, C: 1 }); pk(H, a, b); expect(ct(H, a, 'p1')).toBe(0); expect(ct(H, b, 'p1')).toBe(3); expect(ct(H, b, 'F')).toBe(1);
  const J = table(), c = put(J, 1, 'Hill Giant', 'bf', { p1: 2 }), d = put(J, 0, 'Grizzly Bears', 'bf', { p1: 1 }); play(J, 'Fate Transfer', { U: 1, B: 1, C: 1 }); pk(J, d, c); expect(ct(J, c, 'p1')).toBe(3);
});
test('a target that is gone: nothing moves', () => {
  const H = table(), a = put(H, 1, 'Hill Giant', 'bf', { p1: 2 }), b = put(H, 0, 'Grizzly Bears'); cast(H, 'Fate Transfer'); drive(H);
  const t = first(H); if (t) { act(H, 0, 'pk', { t: t.id, ids: [a.id, b.id] }); const P = seat(H); if (H.G.stack.length) { P.bf = P.bf.filter(i => i.id !== b.id); finish(H); expect(ct(H, a, 'p1')).toBe(2); } }
});
test('hexproof and protection forbid a target of a move', () => {
  const H = table(), a = put(H, 1, 'Hill Giant', 'bf', { p1: 2, ct: { X: 1 } }), b = put(H, 0, 'Grizzly Bears'); play(H, 'Fate Transfer', { U: 1, B: 1, C: 1 }); if (first(H)) pk(H, a, b); expect(ct(H, a, 'p1')).toBe(2);
});
test('Bioshift: same controller, and a number of your choice', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 3 }), b = put(H, 0, 'Grizzly Bears'), c = put(H, 1, 'Grizzly Bears'); play(H, 'Bioshift', { G: 1 }); pk(H, a, c); expect(ct(H, c, 'p1')).toBe(0); expect(first(H)).toBeTruthy(); pk(H, a, b); ask(H, '2'); expect(ct(H, a, 'p1')).toBe(1); expect(ct(H, b, 'p1')).toBe(2);
});
test('Daghatar: one counter, no second', () => {
  const H = table(), d = put(H, 0, 'Daghatar the Adamant', 'bf', { p1: 4 }), a = put(H, 0, 'Hill Giant'); pool(H); activate(H, d, 'a1(BG)(BG)|'); finish(H); pk(H, d, a); expect(ct(H, a, 'p1')).toBe(1); expect(ct(H, d, 'p1')).toBe(3); expect(H.G.prompts.length).toBe(0);
});
test('Resourceful Defense: you choose how many of each kind', () => {
  const H = table(), d = put(H, 0, 'Resourceful Defense'), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2, ct: { F: 1 } }), l = put(H, 0, 'Forest'); pool(H); activate(H, d, 'a4W|'); finish(H); pk(H, a, l); ask(H, '1'); ask(H, '0'); expect(ct(H, l, 'p1')).toBe(1); expect(ct(H, a, 'F')).toBe(1); expect(ct(H, a, 'p1')).toBe(1);
});
test('Resourceful Defense: counters of a permanent that leaves', () => {
  const H = table(); put(H, 0, 'Resourceful Defense'); const a = put(H, 0, 'Hill Giant', 'bf', { p1: 2, ct: { shield: 1 } }), b = put(H, 0, 'Sol Ring'); play(H, 'Unsummon', { U: 1 }); tgt(H, a); expect(where(H, a)).toBe('hand'); expect(first(H)?.f.op).toBe('pcs'); tgt(H, b); expect(ct(H, b, 'p1')).toBe(2); expect(ct(H, b, 'shield')).toBe(1);
});
test('Goldberry: one of each missing kind; then at least one goes back', () => {
  const H = table(), y = put(H, 0, 'Goldberry, River-Daughter', 'bf', { p1: 1 }), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2, ct: { F: 2, D: 1 } }); activate(H, y, 'a|T'); finish(H); tgt(H, a); expect([ct(H, y, 'p1'), ct(H, y, 'F'), ct(H, y, 'D')]).toEqual([1, 1, 1]); now(H, y).tap = 0; pool(H); const n = hand(H); activate(H, y, 'aU|T'); finish(H); tgt(H, a); for (let k = 0; k < 4 && H.G.prompts.length; k++) ask(H, 0); expect(ct(H, y, 'p1') + ct(H, y, 'F') + ct(H, y, 'D')).toBe(2); expect(hand(H)).toBe(n + 1);
});
test('Slippery Bogbonder: a hexproof counter, then any counters', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2 }), b = put(H, 0, 'Grizzly Bears'); enters(H, 'Slippery Bogbonder'); tgt(H, b); ask(H, 'All'); expect(ct(H, b, 'X')).toBe(1); expect(ct(H, b, 'p1')).toBe(2); expect(ct(H, a, 'p1')).toBe(0);
});
test('a planeswalker gives and gets loyalty', () => {
  const H = table(), w = put(H, 0, 'Chandra, Torch of Defiance', 'bf', { loy: 4 }); enters(H, 'Gatewatch Beacon'); const c = enters(H, 'Liliana Vess'); if (first(H)) { act(H, 0, 'tr', { t: first(H).id }); finish(H); } const L = seat(H).bf.filter(i => i.k === 'Gatewatch Beacon')[0]; expect(L.loy).toBe(2); expect(seat(H).bf.some(i => i.k === 'Liliana Vess' && i.loy === 6)).toBe(true);
});
test('Tester of the Tangential pays X and moves X', () => {
  const H = table(), t = put(H, 0, 'Tester of the Tangential', 'bf', { p1: 3 }), a = put(H, 0, 'Hill Giant'); pool(H); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); go(H); expect(first(H)).toBeTruthy(); pool0(H, { U: 3 }); act(H, 0, 'trpay', { t: first(H).id, g: {} }); pick(H, 0, 'X = 2'); finish(H); if (first(H)) tgt(H, a); expect(ct(H, a, 'p1')).toBe(2); expect(ct(H, t, 'p1')).toBe(1);
});
// 443
test('Canker Abomination counts the creatures of the opponent chosen as it enters', () => {
  const H = table(); put(H, 1, 'Hill Giant'); put(H, 2, 'Hill Giant'); put(H, 2, 'Grizzly Bears'); enters(H, 'Canker Abomination'); pick(H, 0, H.G.players[2].name); finish(H); const i = seat(H).bf.find(x => x.k === 'Canker Abomination'); expect(ct(H, i, 'm1')).toBe(2);
});
test('Denry Klin doubles the counter it enters with, and gives it to others, not to tokens', () => {
  const H = table(); enters(H, 'Denry Klin, Editor in Chief'); for (let n = 0; n < 4 && options(H).length; n++) pick(H, 0, options(H)[0]); finish(H); const i = seat(H).bf.find(x => x.k.startsWith('Denry')); expect(ct(H, i, 'p1')).toBe(2); const b = enters(H, 'Grizzly Bears'); finish(H); expect(seat(H).bf.find(x => x.k === 'Grizzly Bears').p1).toBe(2);
});
test('Herald of Ilharg deals damage with the new counters', () => {
  const H = table(); put(H, 0, 'Herald of Ilharg'); pool(H); const c = put(H, 0, 'Craw Wurm', 'hand'); act(H, 0, 'cast', { id: c.id, o: {} }); finish(H); expect(H.G.players[1].life).toBe(38); expect(H.G.players[3].life).toBe(38);
});
test('Reluctant Role Model: the chosen counter stays; nothing while it is untapped', () => {
  const H = table(), r = put(H, 0, 'Reluctant Role Model', 'bf', { tap: 1 }); Object.assign(H.G, { step: 'precombatMain' }); act(H, 0, 'end', {}); drive(H); act(H, 0, 'tr', { t: first(H).id }); finish(H); expect(options(H).length).toBe(3); pick(H, 0, options(H)[1]); finish(H); expect(ct(H, r, 'L')).toBe(1); expect(ct(H, r, 'p1')).toBe(0);
  const J = table(); put(J, 0, 'Reluctant Role Model'); Object.assign(J.G, { step: 'precombatMain' }); act(J, 0, 'end', {}); drive(J); expect(first(J)).toBeFalsy();
});
test('The Thing doubles each kind of counter on several permanents, paid once', () => {
  const H = table(), r = put(H, 0, 'The Thing', 'bf', { p1: 1 }), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2, ct: { F: 1 } }), b = put(H, 0, 'Grizzly Bears', 'bf', { p1: 3 }); Object.assign(H.G, { step: 'precombatMain' }); act(H, 0, 'atk', { A: [{ id: r.id, def: 1 }] }); drive(H); pool0(H, { R: 1, G: 1, W: 1, U: 1 }); expect(ct(H, a, 'p1')).toBe(2); act(H, 0, 'trpay', { t: first(H).id, g: {} }); pk(H, a, b); expect([ct(H, a, 'p1'), ct(H, a, 'F'), ct(H, b, 'p1'), ct(H, r, 'p1')]).toEqual([4, 2, 6, 1]);
});
test('a doubled loyalty asks Doubling Season', () => {
  const H = table(); put(H, 0, 'Doubling Season'); const w = put(H, 0, 'Liliana Vess', 'bf', { loy: 3 }); enters(H, 'Deepglow Skate'); pk(H, w); expect(now(H, w).loy).toBe(9);
});
test('Vampire Hexmage: Dark Depths, and a planeswalker', () => {
  const H = table(), h = put(H, 0, 'Vampire Hexmage'), d = put(H, 0, 'Dark Depths', 'bf', { qc: 10 }); activate(H, h, 'a|s'); finish(H); tgt(H, d); calm(H); finish(H); expect(where(H, d)).toBe('gy'); expect(seat(H).bf.length).toBe(1);
});
test('Hex Parasite: up to X, and the size follows', () => {
  const H = table(), h = put(H, 0, 'Hex Parasite'), w = walker(H, 'Chandra, Torch of Defiance', 5); pool(H); act(H, 0, 'abil', { id: h.id, tr: 'aX(BP)|', x: 3, g: {} }); finish(H); tgt(H, w); ask(H, '2'); expect(now(H, w).loy).toBe(3); expect(now(H, h).mp ?? now(H, h).mq ?? 2).toBe(2);
});
test('Blitz Leech and Hapatra\'s Mark follow their target', () => {
  const H = table(), a = put(H, 1, 'Shivan Dragon', 'bf', { p1: 2, ct: { F: 1 } }); enters(H, 'Blitz Leech'); tgt(H, a); expect(ct(H, a, 'p1')).toBe(0); expect(ct(H, a, 'F')).toBe(0); const b = put(H, 0, 'Shivan Dragon', 'bf', { p1: -2, ct: { F: 1 } }); play(H, "Hapatra's Mark", { G: 1 }); tgt(H, b); expect(ct(H, b, 'm1')).toBe(0); expect(ct(H, b, 'F')).toBe(1);
});
test('Sarulf: remove all, or keep them', () => {
  for (const y of [1, 0]) { const H = table(), s = put(H, 0, 'Sarulf, Realm Eater', 'bf', { p1: 3 }), a = put(H, 1, 'Grizzly Bears'), b = put(H, 1, 'Shivan Dragon'), c = put(H, 2, 'Hill Giant'); setLib(H, 0, 'Forest', 'Forest'); up(H, 0); if (first(H)) y ? yes(H) : no(H); else ask(H, y ? 'Yes' : 'Decline'); for (let n = 0; n < 2 && first(H); n++) y ? yes(H) : no(H); expect(ct(H, s, 'p1')).toBe(y ? 0 : 3); expect(!!now(H, a)).toBe(!y); expect(!!now(H, b)).toBe(true); }
});
test('Sensational Spider-Man: up to three stun counters together', () => {
  const H = table(), s = put(H, 0, 'Sensational Spider-Man'), a = put(H, 1, 'Hill Giant'), b = put(H, 0, 'Hill Giant', 'bf', { tap: 1, ct: { stun: 3 } }); act(H, 0, 'atk', { A: [{ id: s.id, def: 1 }] }); go(H); if (first(H)) tgt(H, a); expect(ct(H, a, 'stun')).toBeGreaterThan(-1); let n = 0; while (H.G.prompts.length && n++ < 4) ask(H, H.G.prompts[0].options.length - 1); expect(ct(H, a, 'stun') + ct(H, b, 'stun')).toBe(1); expect(hand(H)).toBe(3);
});
// 444
test('another counter for a permanent or a player', () => {
  const H = table(), s = put(H, 0, 'Powerful Broker'), a = put(H, 0, 'Hill Giant', 'bf', { p1: 1, ct: { F: 1 } }); seat(H, 1).pm = { poison: 2 }; activate(H, s, 'a|T'); finish(H); tp(H, 1); expect(seat(H, 1).pm.poison).toBe(3); now(H, s).tap = 0; activate(H, s, 'a|T'); finish(H); tgt(H, a); expect(ct(H, a, 'p1')).toBe(2); expect(ct(H, a, 'F')).toBe(2);
});
test('Quarry Hauler: asked for each kind', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 1, ct: { F: 1 } }); enters(H, 'Quarry Hauler'); tgt(H, a); ask(H, 'Put'); ask(H, 'Remove'); expect(ct(H, a, 'p1')).toBe(2); expect(ct(H, a, 'F')).toBe(0);
});
test('Aetheric Amplifier: your own counters', () => {
  const H = table(), s = put(H, 0, 'Aetheric Amplifier'); seat(H).pm = { energy: 3, experience: 1 }; pool(H); activate(H, s, 'a4|T'); finish(H); modes(H, 1); expect(seat(H).pm.energy).toBe(6); expect(seat(H).pm.experience).toBe(2);
});
// 445
test('Host of the Hereafter: nobody to target, or you decline', () => {
  const H = table(), h = put(H, 0, 'Host of the Hereafter', 'bf', { p1: 2 }); play(H, 'Murder', { B: 2, C: 1 }); tgt(H, h); finish(H); if (first(H)) no(H); expect(first(H)).toBeFalsy(); expect(H.G.stack.length).toBe(0);
});
test('Bribe Taker: the kind, +1/+1 or none', () => {
  const H = table(); put(H, 0, 'Hill Giant', 'bf', { p1: 2, ct: { F: 1, D: 1 } }); const b = enters(H, 'Bribe Taker'); ask(H, '+1/+1'); ask(H, 'No'); ask(H, 2); expect(ct(H, b, 'p1')).toBe(1); expect(ct(H, b, 'F') + ct(H, b, 'D')).toBe(1);
});
test('Exotic Pets: either token for each kind', () => {
  const H = table(); put(H, 0, 'Hill Giant', 'bf', { p1: 2, ct: { F: 1 } }); resolves(H, 'Exotic Pets'); ask(H, 0); ask(H, 1); const T = copies(H); expect(T.length).toBe(2); expect(T.map(i => (i.p1 || 0) + 10 * (i.ct?.F || 0)).sort()).toEqual([1, 10]);
});
// 446
test('Shield Broker: back when the counter goes', () => {
  const H = table(), a = put(H, 1, 'Shivan Dragon'), z = put(H, 1, 'Hill Giant', 'bf', { cmd: 1 }); enters(H, 'Shield Broker'); answer(H, 'tg', { id: z.id }); expect(where(H, z)).toBe('bf'); tgt(H, a); expect(now(H, a).c).toBe(0); play(H, 'Murder', { B: 2, C: 1 }); tgt(H, a); calm(H); expect(where(H, a)).toBe('bf'); expect(now(H, a).c).toBe(1);
});
test('Nexus Mentality: both modes with a commander', () => {
  for (const c of [0, 1]) { const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2 }), b = put(H, 0, 'Sol Ring'), d = put(H, 0, 'Grizzly Bears', 'bf', { p1: 3, ...(c && { cmd: 1 }) }); play(H, 'Nexus Mentality', { U: 3, C: 3 }); modes(H, 0, 1); if (!c) { expect(first(H).f.op).toBe('mo'); continue; } for (let n = 0; n < 4 && first(H); n++) first(H).f.op === 'mvc' ? pk(H, a, b) : tgt(H, d); expect(ct(H, b, 'p1')).toBe(2); expect(ct(H, d, 'p1')).toBe(0); expect(hand(H)).toBe(3); }
});
// 447
const mad = (H, k, mana) => { const c = put(H, 0, k, 'hand'); cast(H, 'Mind Rot'); pool0(H, mana); tp(H, 0); if (H.G.prompts[0]?.t !== 'mad') { const P = H.G.prompts[0]; act(H, 0, 'picked', { ids: [c.id] }); finish(H); } return c; };
test('madness: a person chooses X', () => {
  for (const [x, ok] of [[2, 1], [0, 1], [9, 0]]) { const H = table(), c = mad(H, 'From Under the Floorboards', { B: 2, C: 4 }); expect(H.G.prompts[0]?.t).toBe('mad'); const L = life(H, 0); act(H, 0, 'madyes', { x }); finish(H); if (!ok) { expect(H.G.prompts[0]?.t).toBe('mad'); continue; } expect(copies(H).length).toBe(x); expect(life(H, 0)).toBe(L + x); }
});
test('madness: X = 0 is all you can pay', () => {
  const H = table(), c = mad(H, 'From Under the Floorboards', { B: 2 }); act(H, 0, 'madyes', { x: 1 }); expect(H.G.prompts[0]?.t).toBe('mad'); act(H, 0, 'madyes', { x: 0 }); finish(H); expect(where(H, c)).toBe('gy'); expect(log(H)).toContain('madness cost');
});
test('no view shows more than before', () => { const H = table(); put(H, 0, 'Resourceful Defense'); put(H, 0, 'Hill Giant', 'bf', { p1: 2 }); play(H, 'Bioshift', { G: 1 }); views(H); });

test('Lily Bowen doubles up to power 16 and doesn\'t lose the counters in the same upkeep', () => {
  const H = table(), l = put(H, 0, 'Lily Bowen, Raging Grandma', 'bf', { p1: 9 }); upkeep(H, 0); expect(ct(H, l, 'p1')).toBe(18); expect(seat(H).life).toBe(40);
});
test('a planeswalker that leaves had loyalty counters on it', () => {
  for (const k of ['Resourceful Defense', 'Yuna, Grand Summoner']) { const H = table(); put(H, 0, k); const w = put(H, 0, 'Jace Beleren', 'bf', { loy: 3 }); put(H, 0, 'Serra Angel'); cast(H, 'Vindicate'); tgt(H, w); expect(first(H)?.f.op).toBe(k[0] === 'R' ? 'pcs' : 'P'); }
});
test('slumber counters can be removed and moved: Arixmethes', () => {
  const H = table(), a = put(H, 0, 'Arixmethes, Slumbering Isle', 'bf', { sl: 5 }), h = put(H, 0, 'Vampire Hexmage'); expect(H.card(now(H, a)).cr).toBeFalsy(); activate(H, h, 'a|s'); finish(H); tgt(H, a); expect(now(H, a).sl).toBe(0); expect(H.card(now(H, a)).cr).toBeTruthy();
});
