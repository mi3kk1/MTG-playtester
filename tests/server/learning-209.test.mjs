// Request 209, granted triggered abilities, with a person at the table; the computer side: tests/sc-learning-209-engine.js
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

test('Supernatural Stamina: a person picks the creature, and it comes back this turn', () => {
  const H = table(), x = put(H, 0, 'Grizzly Bears');
  put(H, 0, 'Craw Wurm');
  cast(H, 'Supernatural Stamina');
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: x.id });
  settle(H);
  expect(x.gx.length).toBe(1);
  cast(H, 'Murder');
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: x.id });
  settle(H);
  const back = H.G.players[0].bf.find(i => i.k === 'Grizzly Bears');
  expect(back.tap).toBe(1);
  expect(back.gx).toBeUndefined();
  expect(H.G.players[0].gy.map(i => i.k).sort()).toEqual(['Murder', 'Supernatural Stamina']);
});

test('Harmonic Sliver of an opponent: the person whose Sliver enters chooses, for each source', () => {
  const H = table(), m = put(H, 1, 'Sol Ring'), n = put(H, 2, 'Mind Stone');
  put(H, 1, 'Harmonic Sliver');
  put(H, 2, 'Harmonic Sliver');
  cast(H, 'Plated Sliver');
  settle(H);
  expect(ones(H).length).toBe(2);
  act(H, 0, 'tg', { t: first(H).id, id: m.id });
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: n.id });
  settle(H);
  expect(names(H, 1)).toEqual(['Harmonic Sliver']);
  expect(names(H, 2)).toEqual(['Harmonic Sliver']);
});

test("Snake Umbra on a person's creature: that person draws, not the owner of the Aura", () => {
  const H = table(), x = put(H, 0, 'Grizzly Bears'), hand = () => H.G.players.map(p => p.hand.length);
  put(H, 1, 'Snake Umbra', 'bf', { at: x.id });
  H.G.at = 1;
  battle(H, 0, x, 2);
  settle(H);
  expect(hand()).toEqual([1, 0, 0, 0]);
  expect(H.G.players[2].life).toBe(37);
});

test('Passionate Archaeologist: the person chooses the opponent, and only for spells from exile', () => {
  const H = table();
  put(H, 0, 'Passionate Archaeologist');
  put(H, 0, 'Grizzly Bears', 'bf', { cmd: 1 });
  cast(H, 'Craw Wurm');
  settle(H);
  expect(ones(H).length).toBe(0);
  expect(names(H, 0)).toContain('Craw Wurm');
  const e = put(H, 0, 'Craw Wurm', 'ex', { xp: { p: 0, t: H.G.turns } });
  pool(H);
  act(H, 0, 'cast', { id: e.id, o: {} });
  settle(H);
  expect(ones(H).length).toBe(1);
  act(H, 0, 'tp', { t: first(H).id, p: 2 });
  settle(H);
  expect(H.G.players.map(p => p.life)).toEqual([40, 40, 34, 40]);
});

test('Ruin Ghost: the person can only flicker an own land, and it comes back untapped', () => {
  const H = table(), g = put(H, 0, 'Ruin Ghost'), land = put(H, 0, 'Island', 'bf', { tap: 1 }), bear = put(H, 0, 'Grizzly Bears'), theirs = put(H, 1, 'Island');
  pool(H);
  act(H, 0, 'abil', { id: g.id, tr: H.card(g).fx.find(f => f.op === 'e').tr, o: {} });
  settle(H);
  const t = first(H);
  for (const i of [bear, theirs]) act(H, 0, 'tg', { t: t.id, id: i.id });
  expect(first(H)?.id).toBe(t.id);
  act(H, 0, 'tg', { t: t.id, id: land.id });
  settle(H);
  expect(first(H)).toBeUndefined();
  expect(H.G.players[0].bf.find(i => i.k === 'Island').tap).toBeFalsy();
  expect(H.G.players[0].bf.find(i => i.k === 'Grizzly Bears').objectId).toBe(bear.objectId);
});
