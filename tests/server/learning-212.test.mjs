// Requests 212 to 215 with a person at the table; the computer side: tests/sc-learning-212-engine.js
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


const ones = H => H.G.players[0].tr;
const battle = (H, seat, i, d) => {
  Object.assign(H.G, { active: seat, mine: 0, step: 'combatDamage', cb: { p: seat, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: seat }] });
  return H.drive();
};



const answer = (H, n, a) => { const r = act(H, 0, n, { t: first(H).id, ...a }); settle(H); return r; };

test('"You may" without a cost can be declined: Aviary Mechanic, Another Chance, Kefnet', () => {
  for (const yes of [false, true]) {
    const H = table(), bear = put(H, 0, 'Grizzly Bears');
    cast(H, 'Aviary Mechanic');
    settle(H);
    if (yes) { answer(H, 'trpay', { g: {} }); if (first(H)) answer(H, 'tg', { id: bear.id }); }
    else expect(answer(H, 'trdrop', { g: '|' })).toBe('');
    expect(first(H)).toBeUndefined();
    expect(names(H, 0, 'hand')).toEqual(yes ? ['Grizzly Bears'] : []);
  }
  for (const yes of [false, true]) {
    const H = table(), lib = H.G.players[0].lib.length, a = put(H, 0, 'Grizzly Bears', 'gy'), b = put(H, 0, 'Craw Wurm', 'gy');
    cast(H, 'Another Chance', { });
    settle(H);
    for (let n = 0; n < 4 && first(H); n++) {
      if (first(H).f.pay) answer(H, yes ? 'trpay' : 'trdrop', yes ? { g: {} } : { g: '|' });
      else answer(H, 'pk', { ids: [a.id, b.id] });
    }
    expect(H.G.players[0].lib.length).toBe(lib - (yes ? 2 : 0));
  }
});

test('Ghostly Flicker needs exactly two permanents', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears', 'bf', { tap: 1 }), b = put(H, 0, 'Forest', 'bf', { tap: 1 });
  cast(H, 'Ghostly Flicker');
  settle(H);
  answer(H, 'pk', { ids: [a.id] });
  expect([!!first(H), a.tap]).toEqual([true, 1]);
  expect(answer(H, 'pk', { ids: [a.id, b.id] })).toBe('');
  expect(H.G.players[0].bf.map(i => !!i.tap)).toEqual([false, false]);
});

test('An additional time asks for its own target; an effect that stops triggers asks nothing', () => {
  const H = table();
  put(H, 0, 'Panharmonicon');
  const a = put(H, 1, 'Craw Wurm'), b = put(H, 2, 'Hill Giant');
  cast(H, 'Flametongue Kavu');
  settle(H);
  answer(H, 'tg', { id: a.id });
  expect(first(H)).toBeDefined();
  answer(H, 'tg', { id: b.id });
  expect([names(H, 1).length, names(H, 2).length]).toEqual([0, 0]);
  expect(first(H)).toBeUndefined();
  const S = table();
  put(S, 3, 'Torpor Orb');
  put(S, 1, 'Hill Giant');
  cast(S, 'Flametongue Kavu');
  settle(S);
  expect(first(S)).toBeUndefined();
  expect(names(S, 1)).toEqual(['Hill Giant']);
});

test('Colored reductions change what a person pays', () => {
  for (const [n, ok] of [[7, false], [8, true]]) {
    const H = table(), i = put(H, 0, 'Khalni Hydra', 'hand');
    for (let k = 0; k < n; k++) put(H, 0, 'Grizzly Bears');
    H.G.players[0].pool = {};
    const r = act(H, 0, 'cast', { id: i.id, o: {} });
    expect(r === '' && H.G.stack.length === 1).toBe(ok);
  }
});

const attack = (H, i, d, more = {}) => {
  Object.assign(H.G, { step: 'declareAttackers', cb: null });
  const r = act(H, 0, 'atk', { A: [{ id: i.id, def: d, ...more }] });
  settle(H);
  return r;
};

test('Genji Glove: another combat only after the first attack of the turn', () => {
  const H = table(), a = put(H, 0, 'Craw Wurm');
  put(H, 0, 'Genji Glove', 'bf', { at: a.id });
  H.G.at = 1; // something is attached
  expect(attack(H, a, 1)).toBe('');
  expect([H.G.cbn.n, H.G.xc, !!a.tap]).toEqual([1, 1, false]);
  expect(H.G.players[1].life).toBe(28);
  H.G.mine = 1;
  expect(attack(H, a, 1)).toBe('');
  expect([H.G.cbn.n, H.G.xc, !!a.tap]).toEqual([2, 0, true]);
  expect(H.G.players[1].life).toBe(16);
});

test('Lightning Runner: eight energy may be paid or kept', () => {
  for (const yes of [false, true]) {
    const H = table(), a = put(H, 0, 'Lightning Runner');
    const p = H.G.players[0];
    p.pm = { energy: 6 };
    expect(attack(H, a, 1)).toBe('');
    const before = p.pm.energy;
    expect(before).toBe(8);
    expect(first(H)).toBeDefined();
    answer(H, yes ? 'trpay' : 'trdrop', yes ? { g: {} } : { g: '|' });
    expect(p.pm.energy || 0).toBe(yes ? 0 : 8);
    expect(H.G.xc || 0).toBe(yes ? 1 : 0);
  }
});

test('Aggravated Assault: the second combat really happens and is the second of the turn', () => {
  const H = table(), a = put(H, 0, 'Craw Wurm', 'bf', { tap: 1 }), s = put(H, 0, 'Aggravated Assault');
  pool(H);
  expect(act(H, 0, 'abil', { id: s.id, tr: 'a3RR|', o: {} })).toBe('');
  settle(H);
  expect(!!a.tap).toBe(false);
  expect(H.G.xc).toBe(1);
});

test('Combat damage to a planeswalker counts for "player or planeswalker" only', () => {
  for (const [k, n] of [['Psychic Frog', 1], ['Scroll Thief', 0]]) {
    const H = table(), a = put(H, 0, k), w = put(H, 1, 'Chandra, Torch of Defiance', 'bf', { loy: 9 });
    Object.assign(H.G, { active: 0, mine: 0, step: 'combatDamage', cb: { p: 0, atks: [{ id: a.id, def: 1, pw: w.id }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 0 }] });
    H.drive();
    settle(H);
    expect(w.loy).toBeLessThan(9);
    expect(names(H, 0, 'hand').length).toBe(n);
  }
});
