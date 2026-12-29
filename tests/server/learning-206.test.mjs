// Requests 206 to 208 with a person at the table; the computer side: tests/sc-learning-206-engine.js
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


test('Traumatize: the chosen player mills half of the own library', () => {
  const H = table(), q = H.G.players[1], n = q.lib.length;
  cast(H, 'Traumatize');
  settle(H);
  act(H, 0, 'tp', { t: first(H).id, p: 1 });
  settle(H);
  expect(q.lib.length).toBe(n - Math.floor(n / 2));
  expect(H.G.players[0].lib.length).toBeGreaterThan(n - 3);
});

test('Fraying Omnipotence asks a person for half of the hand and of the creatures', () => {
  const H = table(), p = H.G.players[0];
  for (let j = 0; j < 3; j++) { put(H, 0, 'Grizzly Bears'); put(H, 0, 'Forest', 'hand'); }
  cast(H, 'Fraying Omnipotence');
  settle(H);
  expect(H.G.players.map(x => x.life)).toEqual([20, 20, 20, 20]);
  const need = H.G.prompts.filter(x => x.h === 0);
  expect(need.map(x => [x.t, x.n ?? 1])).toEqual(expect.arrayContaining([['disc', 2]]));
});

test('Thousand-Year Elixir: a new creature may tap for its ability', () => {
  const H = table(), e = put(H, 0, 'Prodigal Sorcerer', 'bf', { sick: 1 }), tr = H.card(e).fx.find(f => f.tr[0] === 'a').tr;
  act(H, 0, 'abil', { id: e.id, tr, g: {} });
  expect(e.tap).toBeFalsy();
  put(H, 0, 'Thousand-Year Elixir');
  act(H, 0, 'abil', { id: e.id, tr, g: {} });
  expect(e.tap).toBe(1);
});
