// Lost life is noted with its source and whose it was, for the banner on the table.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LIFELO', opts: {}, players: ['A', 'B', 'C'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 1, mine: 2, step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0 });
  return H;
}
const put = (H, seat, k, z = 'bf') => {
  const i = { k, id: H.G.nid++, objectId: H.G.nid++, o: seat, c: seat };
  H.G.players[seat][z].push(i);
  return i;
};
const act = (H, seat, n, a) => expect(H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a })).toBe('');

test('combat damage names the attacking player', () => {
  const H = table(), bear = put(H, 1, 'Grizzly Bears'), life = H.G.players[0].life;
  act(H, 1, 'atk', { A: [{ id: bear.id, def: 0 }] });
  H.drive();
  expect(H.G.players[0].life).toBe(life - 2);
  for (const seat of [0, 2]) expect(H.view(seat).lh).toEqual([{ id: 1, p: 0, n: 2, src: 'combat damage', by: 1 }]);
});

test('a spell names itself and its caster', () => {
  const H = table(), bolt = put(H, 1, 'Lightning Bolt', 'hand');
  H.G.players[1].pool = { R: 1 };
  act(H, 1, 'cast', { id: bolt.id, o: {} });
  act(H, 1, 'tp', { t: H.G.players[1].tr[0].id, p: 2 });
  H.drive();
  expect(H.view(0).lh).toEqual([{ id: 1, p: 2, n: 3, src: 'Lightning Bolt', by: 1 }]);
});
