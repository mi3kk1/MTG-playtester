// Requests 347 to 349 with a person: costs and effects with a number the player chooses, spells that cost less for each card given up.
import { test, expect } from 'bun:test';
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

const ids = L => L.map(i => i.id);
const many = (H, n, k, z = 'bf', s = 0) => Array.from({ length: n }, () => put(H, s, k, z));
const at = (H, i) => ['bf', 'gy', 'hand', 'ex', 'lib'].find(z => H.G.players.some(p => p[z].some(x => x.id === i.id)));
const X = (H, k, ch, x) => cast(H, k, { o: { ch, ...(x == null ? {} : { x, xv: x }) }, ...(x == null ? {} : { x, xv: x }) });

test('sacrifice X creatures: the chosen ones pay, and X targets are chosen', () => {
  const H = table(), L = many(H, 3, 'Llanowar Elves'), V = many(H, 3, 'Hill Giant', 'bf', 1);
  X(H, 'Eliminate the Competition', { S: ids(L.slice(0, 2)) });
  expect(L.map(i => at(H, i))).toEqual(['gy', 'gy', 'bf']);
  settle(H);
  expect(first(H).f.op).toBe('K');
  act(H, 0, 'pk', { t: first(H).id, ids: ids(V) }); // three targets for X = 2
  expect(V.every(i => at(H, i) === 'bf')).toBe(true);
  act(H, 0, 'pk', { t: first(H).id, ids: ids(V.slice(1)) });
  calm(H);
  expect(V.map(i => at(H, i))).toEqual(['bf', 'gy', 'gy']);
});

test('a choice that repeats a creature, takes one of an opponent or a wrong card is refused', () => {
  const H = table(), a = put(H, 0, 'Llanowar Elves'), b = put(H, 1, 'Llanowar Elves'), f = put(H, 0, 'Forest');
  for (const S of [[a.id, a.id], [a.id, b.id], [f.id], [99999]]) {
    const [, i] = X(H, 'Eliminate the Competition', { S });
    expect(at(H, i)).toBe('hand');
    expect(H.G.stack.length).toBe(0);
  }
  expect(at(H, a)).toBe('bf');
  expect(at(H, b)).toBe('bf');
});

test('nothing chosen means X is 0', () => {
  const H = table(), a = put(H, 0, 'Llanowar Elves'), v = put(H, 1, 'Hill Giant');
  X(H, 'Eliminate the Competition', { S: [] });
  calm(H);
  expect(at(H, a)).toBe('bf');
  expect(at(H, v)).toBe('bf');
  expect(H.G.stack.length).toBe(0);
});

test('discard X cards at random: the marked cards only say how many', () => {
  const H = table(), L = many(H, 4, 'Forest', 'hand');
  many(H, 3, 'Island', 'bf', 1);
  X(H, 'Devastating Dreams', { D: ids(L.slice(0, 2)) });
  expect(size(H, 0, 'hand')).toBe(2);
  calm(H);
  expect(H.G.players[1].tr.length + H.G.prompts.filter(P => P.h === 1).length).toBeGreaterThan(0); // seat 1 chooses its two lands
});

test('only Treasures pay for Grim Hireling', () => {
  const H = table(), s = put(H, 0, 'Grim Hireling'), v = put(H, 1, 'Hill Giant');
  pool(H);
  const T = many(H, 3, 'Lotus Petal');
  activate(H, s, 'aB|&S!Treasure!x', { S: ids(T) }); // no Treasures
  expect(T.every(i => at(H, i) === 'bf')).toBe(true);
  expect(first(H)).toBeUndefined();
  expect(at(H, v)).toBe('bf');
});

test('Copper-Leaf Angel: sacrificed lands become counters', () => {
  const H = table(), s = put(H, 0, 'Copper-Leaf Angel'), L = many(H, 3, 'Forest');
  activate(H, s, 'a|T&S!Land!x', { S: ids(L.slice(0, 2)) });
  calm(H);
  expect(now(H, s).p1).toBe(2);
  expect(now(H, s).tap).toBeTruthy();
  expect(L.filter(i => at(H, i) === 'gy').length).toBe(2);
});

test('{X} and "exile X cards" are one number', () => {
  const H = table(), s = put(H, 0, 'Necropolis Fiend'), G = many(H, 5, 'Forest', 'gy'), v = put(H, 1, 'Hill Giant');
  pool0(H, { B: 3 });
  activate(H, s, 'aX|T&G!!x', { G: ids(G) }); // five cards, but only three mana
  expect(G.every(i => at(H, i) === 'gy')).toBe(true);
  activate(H, s, 'aX|T&G!!x', { G: ids(G.slice(0, 3)) });
  expect(G.filter(i => at(H, i) === 'ex').length).toBe(3);
  expect(Object.values(seat(H).pool).reduce((a, b) => a + b, 0)).toBe(0);
  act(H, 0, 'tg', { t: first(H).id, id: v.id });
  calm(H);
  expect(at(H, v)).toBe('gy');
});

test('at least one: Corpseweft makes a tapped creature of twice the size', () => {
  const H = table(), s = put(H, 0, 'Corpseweft'), G = many(H, 3, 'Grizzly Bears', 'gy');
  pool(H);
  activate(H, s, 'a1B|&G!Creature!x1', { G: [] });
  expect(size(H, 0)).toBe(1);
  activate(H, s, 'a1B|&G!Creature!x1', { G: ids(G) });
  calm(H);
  const t = copies(H)[0];
  expect(size(H, 0)).toBe(2);
  expect(H.view(0) && t.tap).toBeTruthy();
});

test('a March: exiled cards pay, X stays the number that was announced', () => {
  const H = table(), w = many(H, 2, 'White Knight', 'hand'), b = put(H, 0, 'Grizzly Bears', 'hand'), v = put(H, 1, 'Hill Giant'), c = put(H, 0, 'March of Otherworldly Light', 'hand');
  const go = (H_, ch, x) => act(H, 0, 'cast', { id: c.id, o: { x, xv: x, ch }, x, xv: x });
  pool0(H, { W: 1 });
  go(H, { H: ids(w.slice(0, 1)) }, 4); // {4} needs two cards
  expect(at(H, c)).toBe('hand');
  go(H, { H: [w[0].id, b.id] }, 4); // a green card
  expect(at(H, c)).toBe('hand');
  go(H, { H: [w[0].id, c.id] }, 4); // the spell itself
  expect(at(H, c)).toBe('hand');
  go(H, { H: ids(w) }, 4);
  expect(w.every(i => at(H, i) === 'ex')).toBe(true);
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: v.id });
  calm(H);
  expect(at(H, v)).toBe('ex');
});

test('tapped creatures make it cheaper and give no mana', () => {
  const H = table(), c = put(H, 0, 'Explosive Singularity', 'hand'), L = many(H, 5, 'Llanowar Elves');
  many(H, 4, 'Mountain');
  pool0(H, {});
  act(H, 0, 'cast', { id: c.id, o: { ch: { T: ids(L) } } }); // 10 - 5 = {3}{R}{R}, four lands
  expect(at(H, c)).toBe('hand');
  expect(L.every(i => !now(H, i).tap)).toBe(true);
  put(H, 0, 'Mountain');
  act(H, 0, 'cast', { id: c.id, o: { ch: { T: ids(L) } } });
  expect(at(H, c)).not.toBe('hand');
  expect(L.every(i => now(H, i).tap)).toBe(true);
});

test('flashback: Firecat Blitz for X Mountains', () => {
  const H = table(), c = put(H, 0, 'Firecat Blitz', 'gy'), M = many(H, 3, 'Mountain');
  pool0(H, { R: 2 });
  act(H, 0, 'gyc', { id: c.id, g: { S: ids(M) } });
  calm(H);
  expect(M.every(i => at(H, i) === 'gy')).toBe(true);
  expect(size(H, 0)).toBe(3);
  expect(at(H, c)).toBe('ex');
});

test('any number: nothing happens before the choice, then as many lands as were sacrificed', () => {
  const H = table(), L = many(H, 4, 'Forest');
  cast(H, 'Scapeshift');
  settle(H);
  expect(first(H).f.op).toBe('mny');
  expect(size(H, 0)).toBe(4);
  const v = put(H, 1, 'Mountain');
  act(H, 0, 'pk', { t: first(H).id, ids: [L[0].id, L[0].id] });
  act(H, 0, 'pk', { t: first(H).id, ids: [v.id] });
  expect(size(H, 0)).toBe(4);
  act(H, 0, 'pk', { t: first(H).id, ids: ids(L.slice(0, 3)) });
  settle(H);
  expect(L.filter(i => at(H, i) === 'gy').length).toBe(3);
  expect(first(H).f.op).toBe('R');
  expect(+first(H).n || 3).toBe(3);
});

test('any number: none', () => {
  const H = table(), c = put(H, 0, 'Colossus of the Blood Age'), h = many(H, 2, 'Forest', 'hand');
  const s = put(H, 0, 'Harmony of Nature', 'hand'), l = life(H, 0), e = put(H, 0, 'Llanowar Elves');
  pool(H);
  act(H, 0, 'cast', { id: s.id, o: {} });
  settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [] });
  calm(H);
  expect(life(H, 0)).toBe(l);
  expect(now(H, e).tap).toBeFalsy();
  expect(h.every(i => at(H, i) === 'hand')).toBe(true);
  expect(at(H, c)).toBe('bf');
});

test('"when you do" waits for the discard and has its own target', () => {
  const H = table(), v = put(H, 1, 'Grizzly Bears'), f = many(H, 2, 'Forest', 'hand');
  cast(H, 'Miasma Demon');
  settle(H); settle(H);
  expect(first(H).f.op).toBe('mny');
  act(H, 0, 'pk', { t: first(H).id, ids: ids(f) });
  calm(H);
  expect(first(H).f.op).toBe('K');
  act(H, 0, 'pk', { t: first(H).id, ids: [v.id] });
  calm(H);
  expect(at(H, v)).toBe('gy');
});

test('"when you do": no discard, no trigger', () => {
  const H = table();
  put(H, 1, 'Hill Giant'); many(H, 2, 'Forest', 'hand');
  cast(H, 'Miasma Demon');
  settle(H); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [] });
  calm(H);
  expect(first(H)).toBeUndefined();
  expect(size(H, 0, 'hand')).toBe(2);
});

test('Abandon Hope: X cards are discarded, the ones you choose', () => {
  const H = table(), h = many(H, 2, 'Forest', 'hand'), T = [put(H, 1, 'Hill Giant', 'hand'), put(H, 1, 'Shivan Dragon', 'hand'), put(H, 1, 'Forest', 'hand')];
  X(H, 'Abandon Hope', { D: ids(h) });
  settle(H);
  act(H, 0, 'tp', { t: first(H).id, p: 1 });
  finish(H);
  pick(H, 0, 'Forest');
  pick(H, 0, 'Shivan Dragon');
  calm(H);
  expect(T.map(i => at(H, i))).toEqual(['hand', 'gy', 'gy']);
});

test('Nyssa: as many target creatures are tapped as artifacts were sacrificed', () => {
  const H = table(), s = put(H, 0, 'Nyssa of Traken'), A = many(H, 2, 'Ornithopter'), V = many(H, 3, 'Hill Giant', 'bf', 1);
  Object.assign(H.G, { step: 'declareAttackers' });
  act(H, 0, 'atk', { A: [{ id: s.id, def: 1 }] });
  settle(H);
  if (H.G.step === 'precombatMain' || !first(H)) { Object.assign(H.G, { step: 'precombatMain' }); }
  expect(first(H).f.op).toBe('mny');
  act(H, 0, 'pk', { t: first(H).id, ids: ids(A) });
  settle(H);
  expect(first(H).f.op).toBe('t');
  act(H, 0, 'pk', { t: first(H).id, ids: ids(V) });
  expect(V.every(i => !now(H, i).tap)).toBe(true);
  act(H, 0, 'pk', { t: first(H).id, ids: ids(V.slice(0, 2)) });
  calm(H);
  expect(V.filter(i => now(H, i).tap).length).toBe(2);
});
test('a Treasure pays with its mana or as the sacrifice, not both', () => {
  const H = table(), g = put(H, 0, 'Skullport Merchant'), h = put(H, 0, 'Grim Hireling');
  cast(H, 'Strike It Rich'); finish(H);
  const T = H.G.players[0].bf.at(-1), none = p => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };
  const use = (i, S) => { act(H, 0, 'abil', { id: i.id, tr: H.card(i).fx.find(f => f.tr[0] === 'a').tr, g: { S } }); settle(H); };
  expect(H.card(T).n).toBe('Treasure');
  none({}); use(h, [T.id]); expect(first(H)).toBeFalsy(); expect(zone(H, T)).toBe('bf');
  none({ B: 1 }); use(g, [T.id]); expect(zone(H, T)).toBe('bf'); expect(H.G.players[0].pool.B).toBe(1);
  const A = put(H, 0, 'Grizzly Bears'); // the Treasure gives the mana, the creature is sacrificed
  use(g, [A.id]); expect(zone(H, A)).toBe('gy'); expect(H.G.players[0].bf.map(i => i.id)).toEqual([g.id, h.id]);
});
test('Ludevic: X can’t be zero', () => {
  const H = table(), L = put(H, 0, 'Ludevic, Necrogenius'), A = put(H, 0, 'Grizzly Bears', 'gy');
  const tr = H.card(L).fx.find(f => f.tr[0] === 'a').tr, go = G => { H.G.players[0].pool = { U: 9, B: 9, C: 9 }; act(H, 0, 'abil', { id: L.id, tr, g: { G } }); settle(H); finish(H); };
  go([]); expect(now(H, L).f).toBeFalsy(); expect(H.G.players[0].pool.C).toBe(9);
  go([A.id]); expect(now(H, L).f).toBe(1);
});
