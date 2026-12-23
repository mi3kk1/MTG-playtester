// Sagas: chapters by lore counters, and the sacrifice after the final chapter (CR 714).
// tests/sc-sagas.js runs the final chapter of every Saga in the card data.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'SAGAS1', opts: {}, players: ['A', 'B', 'C'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 0, mine: 1 });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0 });
  return H;
}
function put(H, seat, k, z, x = {}) {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat, ...x };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
// the active player reaches the first main phase of a turn (this puts the lore counters)
function nextMain(H, seat = 0) {
  const g = H.G;
  g.turns++;
  Object.assign(g, { mine: 0, active: seat, tasks: [{ t: 'firstMain', p: seat }] });
  H.drive();
}
const names = L => L.map(i => i.k);

test("King Narfi's Betrayal: sacrificed right after chapter III, its exiled cards stay castable that turn", () => {
  const H = table(), g = H.G, [A, B, C] = g.players;
  const saga = put(H, 0, "King Narfi's Betrayal", 'hand');
  const queen = put(H, 1, 'Palace Sentinels', 'gy'), adept = put(H, 2, 'Graceful Adept', 'gy');
  A.pool = { U: 1, B: 1, C: 1 };
  expect(act(H, 0, 'cast', { id: saga.id, o: {} })).toBe('');
  H.drive();
  expect(A.bf[0].lo).toBe(1);
  for (let n = 0; n < 5 && A.tr.length; n++) { // each player mills four, then one card of each graveyard
    const t = A.tr[0];
    const e = act(H, 0, 'pk', { t: t.id, ids: [queen.id, adept.id] });
    if (e) throw new Error(e + ' ' + JSON.stringify(t.f));
    H.drive();
  }
  expect(names([...B.ex, ...C.ex]).sort()).toEqual(['Graceful Adept', 'Palace Sentinels']);
  nextMain(H);
  expect(A.bf.map(i => [i.k, i.lo])).toEqual([["King Narfi's Betrayal", 2]]);
  A.pool = { R: 4 };
  expect(act(H, 0, 'cast', { id: B.ex[0].id, o: {} })).toBe('');
  H.drive();
  nextMain(H);
  expect(names(A.bf)).not.toContain("King Narfi's Betrayal");
  expect(names(A.gy)).toContain("King Narfi's Betrayal");
  A.pool = { R: 3 };
  expect(act(H, 0, 'cast', { id: C.ex[0].id, o: {} })).toBe('');
  H.drive();
  expect(names(A.bf).sort()).toEqual(['Graceful Adept', 'Palace Sentinels']);
  // both effects belong to the player who controls the creatures now
  expect(g.mon).toBe(0);
  // so A keeps ten cards at the end of the turn, B has to discard
  for (const seat of [0, 1]) {
    const p = g.players[seat];
    p.hand = p.lib.splice(0, 10);
    Object.assign(g, { mine: 0, active: seat, step: 'cleanup', tasks: [{ t: 'end2', p: seat }] });
    H.drive();
    expect(!!g.prompts[0]?.cleanup).toBe(seat === 1);
  }
});

test('a Saga stays while its final chapter waits for a choice', () => {
  const H = table(), g = H.G, A = g.players[0];
  put(H, 0, 'The Eldest Reborn', 'bf', { lo: 2 });
  put(H, 1, 'Grizzly Bears', 'gy');
  nextMain(H);
  expect(A.tr[0]?.f.tr).toBe('C3');
  expect(A.bf[0]?.lo).toBe(3);
  act(H, 0, 'pk', { t: A.tr[0].id, ids: [g.players[1].gy[0].id], one: 1 });
  H.drive();
  expect(names(A.bf)).toEqual(['Grizzly Bears']);
  expect(names(A.gy)).toEqual(['The Eldest Reborn']);
});

test('lore counters from other cards are chapters too', () => {
  const H = table(), g = H.G, A = g.players[0];
  const satsuki = put(H, 0, 'Satsuki, the Living Lore', 'bf');
  const saga = put(H, 0, 'History of Benalia', 'bf', { lo: 1 });
  const f = H.card(satsuki).fx.find(f => f.op === 'ct');
  expect(act(H, 0, 'abil', { id: satsuki.id, tr: f.tr, o: {} })).toBe('');
  H.drive();
  expect(saga.lo).toBe(2);
  expect(saga.ct).toBeUndefined();
  expect(A.bf.filter(i => H.card(i).n.includes('Knight') || i.tk).length).toBe(1);
});

test('a trigger can aim a lore counter at a Saga', () => {
  const H = table(), g = H.G, A = g.players[0];
  const k = put(H, 0, 'Keldon Warcaller', 'bf'), saga = put(H, 0, 'History of Benalia', 'bf', { lo: 1 });
  Object.assign(g, { step: 'precombatMain' });
  expect(act(H, 0, 'atk', { A: [{ id: k.id, def: 1 }] })).toBe('');
  H.drive();
  const t = A.tr[0];
  if (t) { expect(act(H, 0, 'tg', { t: t.id, id: saga.id })).toBe(''); H.drive(); }
  expect(saga.lo).toBe(2);
});
