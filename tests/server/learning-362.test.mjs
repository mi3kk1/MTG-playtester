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
const start = (H, k, a) => { const r = cast(H, k, a); settle(H); return r; };

test('"another target": the player already chosen is refused, a creature is hit', () => {
  const H = table(), a = put(H, 1, 'Hill Giant');
  start(H, 'Arc Trail'); answer(H, 'tp', { p: 1 }); answer(H, 'tp', { p: 1 });
  expect(first(H)?.f.a[4]).toBe('ntg');
  answer(H, 'tp', { p: 2 }); finish(H);
  expect([life(H, 1), life(H, 2), now(H, a).dmg || 0]).toEqual([38, 39, 0]);
});
test('"another target": the creature already chosen is refused', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm'), b = put(H, 1, 'Craw Wurm');
  start(H, 'Arc Trail'); target(H, a); target(H, a);
  expect(first(H)?.f.a[4]).toBe('ntg');
  target(H, b); finish(H);
  expect([now(H, a).dmg, now(H, b).dmg]).toEqual([2, 1]);
});
test('Cone of Flame: three different targets, players and creatures mixed', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm');
  start(H, 'Cone of Flame'); answer(H, 'tp', { p: 1 }); target(H, a); answer(H, 'tp', { p: 1 });
  expect(first(H)).toBeTruthy();
  answer(H, 'tp', { p: 2 }); finish(H);
  expect([life(H, 1), now(H, a).dmg, life(H, 2)]).toEqual([39, 2, 37]);
});
test('Incremental Growth: one, two and three counters on three creatures', () => {
  const H = table(), L = many(H, 3, 'Grizzly Bears');
  start(H, 'Incremental Growth'); for (const i of L) target(H, i); finish(H);
  expect(L.map(i => now(H, i).p1)).toEqual([1, 2, 3]);
});
test('the chosen creature fights: the bonus depends on it', () => {
  for (const [k, bonus] of [['Grizzly Bears', 1], ['Craw Wurm', 0]]) {
    const H = table(), a = put(H, 0, k), b = put(H, 1, 'Wall of Stone');
    start(H, 'Savage Swipe'); target(H, b); expect(first(H).f.op).toBe('p'); // not a creature of an opponent
    target(H, a); target(H, b); finish(H);
    expect(now(H, b).dmg).toBe((k === 'Craw Wurm' ? 6 : 2) + 2 * bonus);
  }
});
test('Hunt the Weak: without a creature to fight the counter still comes', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears');
  start(H, 'Hunt the Weak'); target(H, a); if (first(H)) answer(H, 'trdrop', { g: '|' }); finish(H);
  expect(now(H, a).p1).toBe(1); expect(names(H, 0, 'gy')).toEqual(['Hunt the Weak']);
});
test('Savage Swipe: the creature that should fight has left, nothing is damaged', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 1, 'Craw Wurm');
  start(H, 'Savage Swipe'); target(H, a);
  const p = seat(H); p.bf = p.bf.filter(i => i.id !== a.id); p.gy.push(a);
  if (first(H)) target(H, b); finish(H);
  expect(first(H)).toBeUndefined();
  expect(now(H, b).dmg || 0).toBe(0);
});
test('Bite Down: a planeswalker loses loyalty', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), w = put(H, 1, 'Jace Beleren', 'bf', { loy: 5 });
  start(H, 'Bite Down'); target(H, w); if (first(H)) target(H, a); finish(H);
  expect(now(H, w)?.loy).toBe(3); expect(now(H, a).dmg || 0).toBe(0);
});
test('a gift: the chosen opponent gets it, and the spell does more', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm');
  start(H, 'Nocturnal Hunger', { o: { kick: 1 } });
  for (let n = 0; n < 4 && first(H); n++) first(H).f.op === 'K' ? target(H, a) : answer(H, 'tp', { p: 2 });
  finish(H); if (H.G.prompts.length) { pick(H, 0, 'C'); finish(H); }
  expect(at(H, a)).toBe('gy'); expect(life(H, 0)).toBe(40); expect(size(H, 2)).toBe(1); expect(size(H, 1)).toBe(0);
});
test('no gift: no Food, and 2 life are lost', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm');
  start(H, 'Nocturnal Hunger'); target(H, a); finish(H);
  expect(at(H, a)).toBe('gy'); expect(life(H, 0)).toBe(38); expect(size(H, 2) + size(H, 3) + size(H, 1)).toBe(0);
});
test('Disciple of Bolas: the person picks another creature, not the Disciple', () => {
  const H = table(), a = put(H, 0, 'Craw Wurm'), b = put(H, 0, 'Grizzly Bears'), h = 0;
  const [, d] = start(H, 'Disciple of Bolas'); finish(H);
  act(H, 0, 'picked', { ids: [d.id] }); expect(at(H, d)).toBe('bf');
  act(H, 0, 'picked', { ids: [a.id] }); finish(H);
  for (let n = 0; n < 4 && first(H); n++) { answer(H, 'trpay', { g: {} }); finish(H); }
  expect([at(H, a), at(H, b), life(H, 0), hand(H)]).toEqual(['gy', 'bf', 46, h + 6]);
});
test('Zaxara: the Hydra gets X counters for a person too', () => {
  const H = table(); put(H, 0, 'Zaxara, the Exemplary');
  start(H, 'Hydroid Krasis', { o: { x: 4, xv: 4 }, x: 4, xv: 4 }); finish(H);
  for (let n = 0; n < 6 && first(H); n++) { answer(H, 'tr', {}); finish(H); }
  const h = seat(H).bf.find(i => i.t != null); expect(h?.p1).toBe(4); expect(life(H, 0)).toBe(42);
});
test('X = 0 of a spell cast from the graveyard with a permission', () => {
  const H = table(), [s] = gy(H, 0, 'Fireball'); put(H, 0, 'Kess, Dissident Mage'); pool0(H, { R: 1 });
  expect(act(H, 0, 'gyc', { id: s.id })).toBe(''); expect(at(H, s)).toBeUndefined();
});
test('Genesis Hydra: the person sees X cards and may take one with mana value X or less', () => {
  const H = table(); seat(H).lib = [];
  const [f, a, b] = ['Forest', 'Craw Wurm', 'Grizzly Bears', 'Forest'].map(k => put(H, 0, k, 'lib'));
  start(H, 'Genesis Hydra', { o: { x: 3, xv: 3 }, x: 3, xv: 3 }); finish(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [a.id] }); expect(at(H, a)).toBe('lib');
  act(H, 0, 'pk', { t: first(H).id, ids: [b.id] }); calm(H); finish(H);
  expect([at(H, a), at(H, b), at(H, f)]).toEqual(['lib', 'bf', 'lib']);
});
test('Alesha and Adeline: what enters is tapped and attacking', () => {
  const H = table(), a = put(H, 0, 'Alesha, Who Smiles at Death'), d = put(H, 0, 'Adeline, Resplendent Cathar'), [big, b] = gy(H, 0, 'Craw Wurm', 'Grizzly Bears');
  pool(H);
  expect(act(H, 0, 'atk', { A: [{ id: a.id, def: 1 }] })).toBe('');
  for (let n = 0; n < 8 && !first(H); n++) { H.drive(); if (!first(H) && H.G.stack.length) act(H, 0, 'pass'); }
  seat(H).pool.W = 2;
  answer(H, 'trpay', { g: {}, tgs: [b.id] });
  for (let n = 0; n < 9 && !H.G.prompts.length; n++) { H.drive(); if (H.G.stack.length) act(H, 0, 'pass'); }
  expect(H.G.prompts[0].title).toContain('enters attacking'); pick(H, 0, 'C');
  for (let n = 0; n < 9 && H.G.stack.length; n++) act(H, 0, 'pass');
  const m = seat(H).bf.filter(i => i.t != null);
  expect([m.length, m.every(i => i.tap), at(H, big), at(H, b)]).toEqual([3, true, 'gy', 'bf']);
  for (let n = 0; n < 9 && H.G.cb; n++) { H.drive(); if (H.G.stack.length) act(H, 0, 'pass'); }
  expect([1, 2, 3].map(s => life(H, s))).toEqual([36, 37, 39]);
});

test('Bond of Passion: the 2 damage goes to any target but the creature taken', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm');
  start(H, 'Bond of Passion'); target(H, a); target(H, a);
  expect(first(H)?.f.a[4]).toBe('ntg');
  answer(H, 'tp', { p: 2 }); finish(H);
  expect(a.c).toBe(0); expect(a.dmg || 0).toBe(0); expect(life(H, 2)).toBe(38);
});
