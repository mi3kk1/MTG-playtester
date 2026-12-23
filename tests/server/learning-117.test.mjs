// Requests 117 and later with a person at the table (the computer's side: tests/sc-learning-117-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN117', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const first = H => H.G.players[0].tr[0];
const settle = H => { for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) H.drive(); };

const lands = (H, k, n) => { for (let j = 0; j < n; j++) put(H, 0, k); };
function cast(H, k) {
  const i = put(H, 0, k, 'hand');
  H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  expect(act(H, 0, 'cast', { id: i.id, o: {} })).toBe('');
  return i;
}

test('117 a person chooses the same mode more than once, exactly three', () => {
  const H = table();
  for (const p of H.G.players) p.life = 20;
  cast(H, 'Fiery Confluence');
  const t = first(H).id;
  for (const ids of [[1], [1, 1], [1, 1, 1, 1], [1, 1, 7]]) {
    act(H, 0, 'mo', { t, ids });
    expect(first(H)?.id).toBe(t);
  }
  expect(act(H, 0, 'mo', { t, ids: [1, 1, 1] })).toBe('');
  settle(H);
  settle(H);
  expect(H.G.players.map(p => p.life)).toEqual([20, 14, 14, 14]);
  expect(H.G.fault).toBeFalsy();
});

test('117 every repeated mode gets its own target', () => {
  const H = table();
  const a = put(H, 1, 'Grizzly Bears'), b = put(H, 1, 'Hill Giant'), c = put(H, 2, 'Serra Angel');
  cast(H, 'Mystic Confluence');
  const n = first(H).opts.findIndex(o => o[0].op === 'K');
  expect(act(H, 0, 'mo', { t: first(H).id, ids: [n, n, n] })).toBe('');
  for (const x of [a, b, c]) expect(act(H, 0, 'tg', { t: first(H).id, id: x.id })).toBe('');
  settle(H);
  expect([names(H, 1, 'hand'), names(H, 2, 'hand')]).toEqual([['Grizzly Bears', 'Hill Giant'], ['Serra Angel']]);
});

test('117 a repeated target that is gone is skipped, the others still count', () => {
  const H = table();
  const a = put(H, 1, 'Grizzly Bears'), b = put(H, 1, 'Hill Giant');
  cast(H, 'Mystic Confluence');
  const n = first(H).opts.findIndex(o => o[0].op === 'K'), d = first(H).opts.findIndex(o => o[0].op === 'D');
  put(H, 0, 'Forest', 'lib');
  expect(act(H, 0, 'mo', { t: first(H).id, ids: [n, d, n] })).toBe('');
  for (const x of [a, b]) act(H, 0, 'tg', { t: first(H).id, id: x.id });
  H.G.players[1].bf = [b];
  settle(H);
  expect([names(H, 1), names(H, 1, 'hand'), H.G.players[0].hand.length]).toEqual([[], ['Hill Giant'], 1]);
});

test('117 pawprints: the same mode twice on two creatures', () => {
  const H = table();
  const L = [put(H, 0, 'Grizzly Bears'), put(H, 0, 'Hill Giant')];
  cast(H, 'Season of Gathering');
  settle(H); // pawprints are still distributed on resolution
  expect(act(H, 0, 'mo', { t: first(H).id, ids: [0, 0] })).toBe('');
  for (let n = 0; n < 8 && first(H); n++) {
    const i = L.find(x => !(H.G.players[0].bf.find(y => y.id === x.id).p1 > 0)) || L[1];
    act(H, 0, 'tg', { t: first(H).id, id: i.id });
    settle(H);
  }
  expect(L.map(x => H.G.players[0].bf.find(y => y.id === x.id).p1)).toEqual([1, 1]);
});

test('117 "up to four" allows fewer; without the clause a mode counts once', () => {
  const H = table();
  put(H, 1, 'Grizzly Bears');
  cast(H, 'Moment of Reckoning');
  expect(act(H, 0, 'mo', { t: first(H).id, ids: [0] })).toBe('');
  const K = table();
  put(K, 1, 'Grizzly Bears');
  cast(K, 'Cryptic Command');
  const t = first(K).id;
  act(K, 0, 'mo', { t, ids: [2, 2] });
  expect(first(K).id).toBe(t);
});

const abil = (H, i, op, o = {}) => act(H, 0, 'abil', { id: i.id, tr: H.card(i).fx.find(f => f.op === op).tr, o: {}, ...o });

test('118 Devoted Druid pays with a -1/-1 counter: untapped once, dead the second time', () => {
  const H = table(), i = put(H, 0, 'Devoted Druid', 'bf', { tap: 1 });
  expect(abil(H, i, 'us')).toBe('');
  settle(H);
  expect([!!i.tap, i.p1]).toEqual([false, -1]);
  expect(abil(H, i, 'us')).toBe('');
  settle(H);
  expect(names(H, 0, 'gy')).toEqual(['Devoted Druid']);
  expect(H.G.fault).toBeFalsy();
});

test('118 mill as a cost: the card goes to the graveyard, an empty library can\'t pay', () => {
  const H = table(), p = H.G.players[0], i = put(H, 0, 'Millikin');
  const n = p.lib.length;
  expect(abil(H, i, 'M')).toBe('');
  settle(H);
  expect([p.lib.length, p.gy.length, p.pool.C, !!i.tap]).toEqual([n - 1, 1, 1, true]);
  i.tap = 0;
  p.lib = [];
  abil(H, i, 'M');
  settle(H);
  expect([!!i.tap, p.gy.length]).toEqual([false, 1]);
});

test('118 discard your hand, with and without cards', () => {
  for (const n of [0, 2]) {
    const H = table(), p = H.G.players[0], i = put(H, 0, "Lion's Eye Diamond");
    for (let k = 0; k < n; k++) put(H, 0, 'Grizzly Bears', 'hand');
    expect(abil(H, i, 'M')).toBe('');
    settle(H);
    expect([p.hand.length, p.gy.length, p.bf.length]).toEqual([0, n + 1, 0]);
  }
});

test('118 the source returns to hand as a cost and its ability still resolves', () => {
  const H = table();
  const bear = put(H, 1, 'Grizzly Bears'), i = put(H, 0, 'Krasis Incubation', 'bf', { at: 0 });
  i.at = bear.id;
  H.G.players[0].pool = { G: 3, U: 3 };
  expect(abil(H, i, 'P')).toBe('');
  expect(names(H, 0, 'hand')).toEqual(['Krasis Incubation']);
  settle(H);
  expect(bear.p1).toBe(2);
  expect(H.G.fault).toBeFalsy();
});

test('118 exile ~ as a cost', () => {
  const H = table(), p = H.G.players[0], i = put(H, 0, "Feldon's Cane");
  put(H, 0, 'Grizzly Bears', 'gy');
  const n = p.lib.length;
  expect(abil(H, i, 'shuffleGY')).toBe('');
  settle(H);
  expect([names(H, 0, 'ex'), p.gy.length, p.lib.length]).toEqual([["Feldon's Cane"], 0, n + 1]);
});

// puts a card onto the battlefield by hand; online that needs operator mode
function enter(H, seat, k) {
  H.G.op = 0;
  const i = put(H, seat, k, 'hand');
  expect(act(H, seat, 'put', { id: i.id })).toBe('');
  return H.G.players[seat].bf.find(x => x.id === i.id);
}

test('119 a person may move the Equipment to the creature that entered, or decline', () => {
  for (const yes of [true, false]) {
    const H = table(), e = put(H, 0, "Hero's Blade"), old = put(H, 0, 'Grizzly Bears');
    e.at = old.id;
    enter(H, 0, 'Hill Giant');
    expect(first(H)).toBeUndefined();
    const c = enter(H, 0, 'Isamaru, Hound of Konda'), t = first(H);
    expect(t.f.op).toBe('atl');
    expect(act(H, 0, yes ? 'trpay' : 'trdrop', { t: t.id })).toBe('');
    if (first(H)) act(H, 0, 'tr', { t: first(H).id });
    settle(H);
    expect(e.at).toBe(yes ? c.id : old.id);
    expect(H.G.fault).toBeFalsy();
  }
});

test('119 nothing happens if the creature or the Equipment left in response', () => {
  for (const gone of ['creature', 'equipment']) {
    const H = table(), e = put(H, 0, 'Ronin Warclub'), old = put(H, 0, 'Grizzly Bears');
    e.at = old.id;
    const c = enter(H, 0, 'Hill Giant');
    expect(act(H, 0, 'tr', { t: first(H).id })).toBe('');
    expect(H.G.stack.length).toBe(1);
    const x = gone === 'creature' ? c : e, bf = H.G.players[0].bf;
    bf.splice(bf.indexOf(x), 1);
    settle(H);
    expect(e.at).toBe(old.id);
    expect(H.G.fault).toBeFalsy();
  }
});

// Answers the questions about the division: targets by name, amounts by number.
function divide(H, L) {
  for (const want of L) {
    const P = H.G.prompts[0];
    expect(P?.t).toBe('rulePick');
    const pick = P.options.findIndex(o => String(o.label ?? o).startsWith(want));
    expect(pick).toBeGreaterThanOrEqual(0);
    expect(act(H, 0, 'rulePick', { seq: P.seq, pick })).toBe('');
    H.drive();
  }
}

test('123 Sundering Stroke of a person: the shares, or seven to each with seven red mana', () => {
  for (const [pool, want] of [[{ R: 1, C: 6 }, [36, 37]], [{ R: 7 }, [33, 33]]]) {
    const H = table(), i = put(H, 0, 'Sundering Stroke', 'hand');
    for (const p of H.G.players) p.life = 40;
    H.G.players[0].pool = { ...pool };
    expect(act(H, 0, 'cast', { id: i.id, o: {} })).toBe('');
    H.drive();
    divide(H, ['B', '4', 'C', '3']);
    settle(H);
    settle(H);
    expect([H.G.players[1].life, H.G.players[2].life]).toEqual(want);
    expect(H.G.fault).toBeFalsy();
  }
});

test('Thornbite Staff untaps the equipped creature whenever a creature dies, and gives no evasion', () => {
  const H = table(), bear = put(H, 0, 'Grizzly Bears', 'bf', { tap: 1 }), other = put(H, 0, 'Hill Giant', 'bf', { tap: 1 });
  const e = put(H, 0, 'Thornbite Staff'), foe = put(H, 1, 'Grizzly Bears');
  put(H, 1, 'Island');
  e.at = bear.id;
  expect(H.card(e).fx.some(f => f.op === 'A')).toBe(false); // it used to give islandwalk instead
  cast(H, 'Lightning Bolt');
  expect(act(H, 0, 'tg', { t: first(H).id, id: foe.id })).toBe('');
  settle(H);
  settle(H);
  const now = id => H.G.players[0].bf.find(i => i.id === id);
  expect(names(H, 1)).toEqual(['Island']);
  expect([!!now(bear.id).tap, !!now(other.id).tap]).toEqual([false, true]);
});
