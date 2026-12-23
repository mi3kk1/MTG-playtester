import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

// Seat 2 is a person at a table of four; the merged card data is used as it is.
function table() {
  const H = makeHost();
  H.start({ code: 'LEARN91', opts: {}, players: ['A', 'B', 'C', 'D'].map(name =>
    ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { active: 2, turns: 3, mine: 3, prompts: [], tasks: [], step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], pool: {} });
  return H;
}
function put(H, seat, zone, k, extra = {}) {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat, ...extra };
  g.players[seat][zone].push(i);
  return i;
}
function send(H, seat, n, a = {}) {
  const v = H.view(seat);
  expect(H.onlineAct(seat, n, { ...a, decisionId: v.decisionId })).toBe('');
}
function choose(H, seat, label) {
  expect(H.drive()).toBe('prompt');
  const P = H.G.prompts[0];
  expect([P.t, P.h]).toEqual(['rulePick', seat]);
  const pick = P.options.findIndex(o => o.startsWith(label));
  expect(pick).toBeGreaterThanOrEqual(0);
  // the others only learn that someone decides
  for (const other of [0, 1, 3]) if (other !== seat) expect(JSON.stringify(H.view(other).prompts ?? [])).not.toContain(label);
  send(H, seat, 'rulePick', { seq: P.seq, pick });
}
const activate = (H, i, op) => send(H, 2, 'abil', { id: i.id, tr: H.card(i).fx.find(f => f.op === op).tr });

test('92 a person picks both lands; the second list has only the same type', () => {
  const H = table(), p = H.G.players[2], land = put(H, 2, 'bf', 'Myriad Landscape');
  p.lib = [];
  for (const k of ['Forest', 'Island', 'Forest', 'Mountain']) put(H, 2, 'lib', k);
  p.pool = { G: 2 };
  activate(H, land, 'landPair');
  choose(H, 2, 'Forest');
  expect(H.drive()).toBe('prompt');
  expect(H.G.prompts[0].options).toEqual(['No more', 'Forest']);
  choose(H, 2, 'Forest');
  H.drive();
  const L = H.G.players[2].bf;
  expect(L.map(i => i.k)).toEqual(['Forest', 'Forest']);
  expect(L.every(i => i.tap)).toBe(true);
  expect(H.G.fault).toBeFalsy();
});
test('92 a person may stop after one land', () => {
  const H = table(), p = H.G.players[2], land = put(H, 2, 'bf', 'Myriad Landscape');
  p.lib = [];
  for (const k of ['Forest', 'Forest']) put(H, 2, 'lib', k);
  p.pool = { G: 2 };
  activate(H, land, 'landPair');
  choose(H, 2, 'Forest');
  choose(H, 2, 'No more');
  H.drive();
  expect(H.G.players[2].bf.length).toBe(1);
  expect(H.G.players[2].lib.length).toBe(1);
});
test('95 each person keeps the creature they choose', () => {
  const H = table(), g = H.G, spell = put(H, 2, 'hand', 'Promise of Loyalty');
  for (const seat of [0, 2]) for (const k of ['Grizzly Bears', 'Hill Giant']) put(H, seat, 'bf', k);
  g.players[2].pool = { W: 5 };
  send(H, 2, 'cast', { id: spell.id, o: {} });
  choose(H, 2, 'Grizzly Bears');
  choose(H, 0, 'Grizzly Bears');
  H.drive();
  for (const seat of [0, 2]) expect(H.G.players[seat].bf.map(i => i.k)).toEqual(['Grizzly Bears']);
  expect(H.G.players[0].bf[0].ct.vow).toBe(1);
  expect(H.G.fault).toBeFalsy();
});
test('91 a person pays a filter by hand and the commander gets its counter', () => {
  const H = table(), p = H.G.players[2], palace = put(H, 2, 'bf', 'Opal Palace');
  put(H, 2, 'bf', 'Wastes');
  p.cmd = [];
  const c = put(H, 2, 'cmd', 'Isamaru, Hound of Konda', { cmd: 1 });
  send(H, 2, 'tap', { id: palace.id });
  expect(H.G.players[2].pool).toEqual({ W: 1 });
  send(H, 2, 'cast', { id: c.id, o: {} });
  H.drive();
  expect(H.G.players[2].bf.find(i => i.id === c.id)?.p1).toBe(1);
});

// Genesis in the graveyard of a person: the target is chosen first, the cost is offered on resolution (CR 603.4)
function genesis() {
  const H = table(), g = H.G;
  const x = put(H, 2, 'gy', 'Genesis'), d = put(H, 2, 'gy', 'Shivan Dragon');
  for (let k = 0; k < 3; k++) put(H, 2, 'bf', 'Forest');
  Object.assign(g, { mine: 0, tasks: [{ t: 'turn', p: 2 }] });
  H.drive();
  expect(H.G.players[2].tr.length).toBe(1);
  send(H, 2, 'tc', { t: H.G.players[2].tr[0].id, id: d.id });
  expect(H.G.stack.length).toBe(1);
  expect(H.G.players[2].bf.some(l => l.tap)).toBe(false);
  return { H, x };
}
test('97 a person pays for Genesis on resolution, once', () => {
  const { H } = genesis();
  choose(H, 2, 'Pay');
  H.drive();
  expect(H.G.players[2].hand.map(i => i.k)).toContain('Shivan Dragon');
  expect(H.G.players[2].bf.filter(l => l.tap).length).toBe(3);
  expect(H.G.fault).toBeFalsy();
});
test('97 a person declines Genesis and pays nothing', () => {
  const { H } = genesis();
  choose(H, 2, 'Decline');
  H.drive();
  expect(H.G.players[2].gy.some(i => i.k === 'Shivan Dragon')).toBe(true);
  expect(H.G.players[2].bf.some(l => l.tap)).toBe(false);
});
test('97 Genesis exiled in response: a person is not asked and pays nothing', () => {
  const { H, x } = genesis();
  const p = H.G.players[2];
  p.ex.push(p.gy.splice(p.gy.findIndex(i => i.id === x.id), 1)[0]);
  H.drive();
  expect(H.G.prompts.some(P => P.t === 'rulePick')).toBe(false);
  expect(H.G.stack.length).toBe(0);
  expect(H.G.players[2].gy.some(i => i.k === 'Shivan Dragon')).toBe(true);
  expect(H.G.players[2].bf.some(l => l.tap)).toBe(false);
});
