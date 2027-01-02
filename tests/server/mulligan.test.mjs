// Opening hands online: every player decides at the same time.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table(mull = 'cmd') {
  const H = makeHost();
  H.start({ code: 'OPENING', opts: { mull }, players: ['A', 'B', 'C', '*D'].map((name, k) => ({ id: k < 3 ? name : null, name, ai: k === 3, deck: { text: decks.preList('zul') } })) });
  return H;
}
const act = (H, s, n, a = {}) => { const e = H.onlineAct(s, n, { decisionId: H.view(s).decisionId, ...a }); H.drive(); return e; };

test('everyone is asked at once, in any order, and nobody disturbs the others', () => {
  const H = table();
  expect([...H.open()].sort()).toEqual([0, 1, 2]);
  const ids = [0, 1, 2].map(s => H.view(s).decisionId);
  expect(new Set(ids).size).toBe(3);
  for (const s of [0, 1, 2]) expect([H.view(s).decisionSeat, H.view(s).prompts[0].h]).toEqual([s, s]);
  expect(act(H, 1, 'keep', { decisionId: ids[0] })).not.toBe(''); // not with someone else's number
  const before = H.G.players[2].hand.map(i => i.id);
  expect(act(H, 2, 'mull')).toBe(''); expect(act(H, 2, 'mull')).toBe('');
  expect(H.G.players[2].hand.map(i => i.id)).not.toEqual(before);
  expect(act(H, 1, 'keep', { decisionId: ids[1] })).toBe(''); // the number from the start still counts
  expect([...H.open()].sort()).toEqual([0, 2]);
  expect(act(H, 1, 'mull')).not.toBe(''); // kept is kept
  for (const n of ['end', 'pass', 'skip', 'picked']) expect([n, act(H, 2, n)]).not.toEqual([n, '']); // nothing else is possible yet
  // C puts a card on the bottom while A is still thinking
  expect(act(H, 2, 'keep')).toBe('');
  const v = H.view(2);
  expect(v.prompts[0]).toMatchObject({ t: 'bottom', n: 1, h: 2 });
  for (const bad of [[], [H.G.players[0].hand[0].id], v.players[2].hand.slice(0, 2).map(i => i.id)]) { act(H, 2, 'picked', { ids: bad }); expect(H.G.players[2].hand).toHaveLength(7); }
  expect(H.view(0).decisionId).toBe(ids[0]);
  expect(act(H, 2, 'picked', { ids: [H.G.players[2].hand[0].id] })).toBe('');
  expect(H.G.players[2].hand).toHaveLength(6);
  expect([H.open(), H.G.turns || 0]).toEqual([[0], 0]); // the game waits for the last one
  expect(act(H, 0, 'keep', { decisionId: ids[0] })).toBe('');
  expect(H.G.prompts.some(p => ['mull', 'bottom'].includes(p.t))).toBe(false);
  expect(H.G.turns).toBeGreaterThan(0);
  for (const n of ['mull', 'keep']) expect(act(H, H.owner(), n)).toBe('The opening hands are chosen already.');
});

test('a player who takes too long or leaves does not hold up the others', () => {
  const H = table();
  H.away(1); H.drive();
  expect([...H.open()].sort()).toEqual([0, 2]);
  expect(act(H, 0, 'keep')).toBe('');
  H.leave(2); H.drive();
  expect(H.G.turns).toBeGreaterThan(0);
});

test('the operator can decide for one of them', () => {
  const H = table();
  H.onlineAct(0, 'op', { k: 'on' });
  expect(H.onlineAct(0, 'op', { k: 'force', p: 2 })).toBe('');
  expect([...H.open()].sort()).toEqual([0, 1]);
});
