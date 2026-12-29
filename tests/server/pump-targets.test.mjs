// E15: "target creature gets/gains …" of an ability lets a person choose any creature, "target creature you control" only an own one.
// R64: a cost "Discard a creature card" takes no other card.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'PUMP01', opts: {}, players: ['A', 'B', 'C'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 0, mine: 1, step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0 });
  g.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  return H;
}
function put(H, seat, k, z = 'bf') {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, n, a) => H.onlineAct(0, n, { decisionId: H.view(0).decisionId, ...a });
const settle = H => { for (let n = 0; n < 6 && (!n || !H.G.players[0].tr.length && !H.G.prompts.length); n++) H.drive(); };
const first = H => H.G.players[0].tr[0];
const use = (H, i, op) => { const e = act(H, 'abil', { id: i.id, tr: H.card(i).fx.find(f => f.op === op && f.tr[0] === 'a').tr, o: {} }); settle(H); return e; };
// is this creature accepted as the target?
const takes = (H, i) => { const t = first(H); act(H, 'tg', { t: t.id, id: i.id }); return first(H)?.id !== t.id; };

test('E15 an ability "target creature gains …" also takes a creature of an opponent, but not one with hexproof', () => {
  for (const [k, ok] of [['Slippery Bogle', false], ['Grizzly Bears', true]]) {
    const H = table(), s = put(H, 0, 'Boros Guildmage'), x = put(H, 1, k);
    put(H, 0, 'Hill Giant');
    use(H, s, 'p');
    expect(first(H)?.f.op).toBe('p');
    expect(takes(H, x)).toBe(ok);
  }
});
test('E15 "target creature you control gains …" takes only an own creature', () => {
  for (const [seat, ok] of [[1, false], [0, true]]) {
    const H = table(), s = put(H, 0, 'Stone Giant'), x = put(H, seat, 'Grizzly Bears');
    put(H, 0, 'Hill Giant');
    use(H, s, 'p');
    expect(takes(H, x)).toBe(ok);
  }
});
test('R64 Survival of the Fittest takes only a creature card', () => {
  const H = table(), s = put(H, 0, 'Survival of the Fittest');
  put(H, 0, 'Island', 'hand');
  use(H, s, 'U');
  expect(H.G.players[0].hand.map(i => i.k)).toEqual(['Island']);
  expect(H.G.players[0].pool.G).toBe(9);
  put(H, 0, 'Grizzly Bears', 'hand');
  use(H, s, 'U');
  expect(H.G.players[0].hand.map(i => i.k)).toEqual(['Island']);
  expect(H.G.players[0].gy.map(i => i.k)).toEqual(['Grizzly Bears']);
});
