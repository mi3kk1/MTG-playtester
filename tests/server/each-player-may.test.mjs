// Request 103: "each player may …" (epm). Every seat answers its own question, in turn order from the
// active player; a yes applies the effect with that player as "you"; one group is one question.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table(ai = []) {
  const H = makeHost();
  H.start({ code: 'EPM103', opts: {}, players: ['A', 'B', 'C', 'D'].map((name, i) => ({ id: name, name, ai: ai.includes(i), deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [] });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], pool: {} });
  return H;
}
function put(H, seat, k, z = 'hand') {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a = {}) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
const send = (H, seat, n, a) => expect(act(H, seat, n, a)).toBe('');
const prompt = (H, seat) => H.view(seat).prompts[0];
// seat casts a spell whose only instructions are the given epm effects
function cast(H, seat, fx) {
  H.G.active = seat; H.G.mine = seat + 1;
  const i = put(H, seat, 'Ponder');
  H.card(i).un = 0;
  H.card(i).fx = fx.map(([op, ...a]) => ({ tr: 'S', op, a }));
  H.G.players[seat].pool = { U: 1 };
  send(H, seat, 'cast', { id: i.id, o: {} });
  H.drive();
}
const answer = (H, seat, pick) => {
  const P = prompt(H, seat);
  expect(P).toMatchObject({ t: 'rulePick', h: seat, options: ['Yes', 'No'] });
  send(H, seat, 'rulePick', { seq: P.seq, pick });
  H.drive();
};

test('each player may draw a card: asked in turn order from the active player, only the yes draws', () => {
  const H = table();
  for (const p of H.G.players) for (let k = 0; k < 5; k++) put(H, p.i, 'Island', 'lib');
  cast(H, 2, [['epm', 'A', '1', 'D', '1', 'Y']]);
  const hand0 = H.G.players.map(p => p.hand.length);
  // seat 2 is active, then 3, 0, 1
  for (const [seat, pick] of [[2, 0], [3, 1], [0, 0], [1, 1]]) {
    for (const other of [0, 1, 2, 3]) if (other !== seat) expect(prompt(H, other)?.t).not.toBe('rulePick');
    answer(H, seat, pick);
  }
  expect(H.G.players.map((p, i) => p.hand.length - hand0[i])).toEqual([1, 0, 1, 0]);
  expect(H.G.prompts.length).toBe(0);
});

test('one group is one question: discard your hand and draw three', () => {
  const H = table();
  for (const p of H.G.players) { for (let k = 0; k < 5; k++) put(H, p.i, 'Island', 'lib'); put(H, p.i, 'Swamp'); put(H, p.i, 'Swamp'); }
  cast(H, 0, [['epm', 'A', '1', 'Q', '9', 'Y'], ['epm', 'A', '1', 'D', '3', 'Y']]);
  for (const [seat, pick] of [[0, 0], [1, 1], [2, 0], [3, 1]]) answer(H, seat, pick);
  expect(H.G.prompts.length).toBe(0);
  const P = H.G.players;
  // yes: two Swamps discarded, three cards drawn; no: hand unchanged
  expect(P[0].hand.length).toBe(3); expect(P[0].gy.filter(i => i.k === 'Swamp').length).toBe(2);
  expect(P[1].hand.length).toBe(2); expect(P[1].gy.length).toBe(0);
  expect(P[2].hand.length).toBe(3);
  expect(P[3].hand.length).toBe(2);
});

test('each opponent may: the caster is not asked', () => {
  const H = table();
  for (const p of H.G.players) for (let k = 0; k < 3; k++) put(H, p.i, 'Island', 'lib');
  cast(H, 1, [['epm', 'O', '1', 'D', '1', 'Y']]);
  const h1 = H.G.players[1].hand.length;
  for (const seat of [2, 3, 0]) answer(H, seat, 0);
  expect(H.G.prompts.length).toBe(0);
  expect(H.G.players[1].hand.length).toBe(h1);
});

test('computer seats answer by themselves, a person is still asked', () => {
  const H = table([1, 2, 3]);
  for (const p of H.G.players) for (let k = 0; k < 3; k++) put(H, p.i, 'Island', 'lib');
  const before = H.G.players.map(p => p.hand.length);
  cast(H, 0, [['epm', 'A', '1', 'D', '1', 'Y']]);
  answer(H, 0, 1);
  expect(H.G.prompts.filter(p => p.t === 'rulePick').length).toBe(0);
  const drawn = H.G.players.map((p, i) => p.hand.length - before[i]);
  expect(drawn[0]).toBe(0);
  expect(drawn.slice(1)).toEqual([1, 1, 1]); // drawing a card scores above zero
});
