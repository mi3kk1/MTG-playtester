// Requests 114 to 116 with a person at the table (the computer's side: tests/sc-learning-114-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN114', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const spells = (H, seat) => H.G.players[seat].bf.filter(i => !H.card(i).land).map(i => H.card(i).n);

test('114 a person casts the back face with disturb and pays its cost', () => {
  const H = table();
  const i = put(H, 0, 'Baithook Angler', 'gy');
  lands(H, 'Island', 3);
  expect(act(H, 0, 'gyc', { id: i.id, g: {} })).toBe('');
  expect(H.G.stack.map(s => H.card(s.c).n)).toEqual(['Hook-Haunt Drifter']);
  settle(H);
  expect(spells(H, 0)).toEqual(['Hook-Haunt Drifter']);
  expect(H.G.players[0].bf.filter(x => x.tap).length).toBe(2);
  expect(names(H, 0, 'gy')).toEqual([]);
  expect(H.G.fault).toBeFalsy();
});

test('114 without enough mana nothing is cast', () => {
  const H = table();
  const i = put(H, 0, 'Baithook Angler', 'gy');
  lands(H, 'Island', 1);
  act(H, 0, 'gyc', { id: i.id, g: {} });
  expect(H.G.stack).toEqual([]);
  expect(names(H, 0, 'gy')).toEqual(['Baithook Angler']);
});

test('114 an Aura back names its creature while it is cast; without the target it goes to exile', () => {
  for (const gone of [false, true]) {
    const H = table();
    const i = put(H, 0, 'Twinblade Geist', 'gy'), mine = put(H, 0, 'Grizzly Bears');
    put(H, 1, 'Hill Giant');
    lands(H, 'Plains', 3);
    expect(act(H, 0, 'gyc', { id: i.id, g: {} })).toBe('');
    expect(act(H, 0, 'tg', { t: first(H).id, id: mine.id })).toBe('');
    if (gone) H.G.players[0].bf = H.G.players[0].bf.filter(x => x.id !== mine.id);
    settle(H);
    expect(names(H, 0, 'ex')).toEqual(gone ? ['Twinblade Geist'] : []);
    expect(H.G.players[0].bf.find(x => x.k === 'Twinblade Geist')?.at).toBe(gone ? undefined : mine.id);
    expect(H.G.fault).toBeFalsy();
  }
});

test('115 a discarded Kozilek shuffles the graveyard of its owner and nobody sees the order', () => {
  const H = table(), p = H.G.players[0];
  put(H, 0, 'Grizzly Bears', 'gy');
  const k = put(H, 0, 'Kozilek, Butcher of Truth', 'hand'), n = p.lib.length;
  H.G.op = 0; // tools by hand need operator mode
  expect(act(H, 0, 'mv', { id: k.id, z: 'gy' })).toBe('');
  settle(H);
  settle(H);
  expect([p.gy.length, p.lib.length]).toEqual([0, n + 2]);
  expect(JSON.stringify(H.view(1).players[0].lib)).not.toContain('Kozilek');
  expect(H.G.fault).toBeFalsy();
});

test('116 an attack on the protected player is cancelled, another player can be attacked', () => {
  const H = table();
  const bear = put(H, 0, 'Grizzly Bears'), giant = put(H, 0, 'Hill Giant');
  put(H, 1, 'Reverence');
  expect(act(H, 0, 'atk', { A: [{ id: bear.id, def: 1 }, { id: giant.id, def: 1 }] })).toBe('');
  expect(H.G.cb.atks.map(a => a.id)).toEqual([giant.id]);
  const K = table(), b = put(K, 0, 'Grizzly Bears');
  put(K, 1, 'Reverence');
  expect(act(K, 0, 'atk', { A: [{ id: b.id, def: 2 }] })).toBe('');
  expect(K.G.cb.atks.map(a => a.def)).toEqual([2]);
});
