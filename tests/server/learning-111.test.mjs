// Requests 111 and 113 with a person at the table (the computer's side: tests/sc-learning-111-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN111', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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

// attack seat 1 and let every other seat decline until the attacker's trigger waits for its target
function attack(H, i, def = 1) {
  expect(act(H, 0, 'atk', { A: [{ id: i.id, def }] })).toBe('');
  settle(H);
}

test('111 an attack trigger is limited to the defending player and keeps the choice of the target', () => {
  const H = table();
  const stag = put(H, 0, 'Star-Crowned Stag'), a = put(H, 1, 'Grizzly Bears'), b = put(H, 1, 'Hill Giant');
  put(H, 2, 'Serra Angel');
  attack(H, stag);
  const t = first(H);
  expect(t.f.op).toBe('t');
  expect(t.f.a[1]).toBe('ctl1');
  expect(act(H, 0, 'tg', { t: t.id, id: b.id })).toBe('');
  settle(H);
  expect([!!a.tap, !!H.G.players[1].bf.find(i => i.id === b.id).tap]).toEqual([false, true]);
  expect(!!H.G.players[2].bf[0].tap).toBe(false);
  expect(H.G.fault).toBeFalsy();
});

test('111 an attack on another player looks at that player', () => {
  const H = table();
  const stag = put(H, 0, 'Star-Crowned Stag');
  put(H, 1, 'Grizzly Bears'); put(H, 2, 'Serra Angel');
  attack(H, stag, 2);
  expect(first(H).f.a[1]).toBe('ctl2');
});

test('113 a person may pay life down to exactly 0, but not more than they have', () => {
  const H = table();
  const v = put(H, 0, 'Adanto Vanguard'), tr = H.card(v).fx.find(f => f.op === 'b').tr;
  H.G.players[0].life = 3;
  act(H, 0, 'abil', { id: v.id, tr, o: {} });
  settle(H);
  expect(H.G.players[0].life).toBe(3);
  expect(H.G.stack).toEqual([]);
  H.G.players[0].life = 4;
  expect(act(H, 0, 'abil', { id: v.id, tr, o: {} })).toBe('');
  settle(H);
  expect(H.G.players[0].life).toBe(0);
  expect(H.G.fault).toBeFalsy();
});

test('111 the server refuses a target of another player', () => {
  const H = table(), t = put(H, 0, 'Trygon Predator'), theirs = put(H, 1, 'Sol Ring'), other = put(H, 2, 'Sol Ring');
  act(H, 0, 'atk', { A: [{ id: t.id, def: 1 }] });
  for (let n = 0; n < 8 && !H.G.players[0].tr.length; n++) {
    H.drive();
    if (H.G.prompts[0]?.t === 'block') act(H, 1, 'blk', {});
  }
  const id = H.G.players[0].tr[0].id;
  act(H, 0, 'tg', { t: id, id: other.id });
  expect(H.G.players[0].tr.length).toBe(1);
  act(H, 0, 'tg', { t: id, id: theirs.id });
  H.drive();
  expect(H.G.players.map(p => p.gy.length)).toEqual([0, 1, 0, 0]);
});
