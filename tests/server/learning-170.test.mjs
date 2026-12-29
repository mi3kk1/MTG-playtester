// Requests 170 to 172 with a person at the table (the computer's side: tests/sc-learning-170-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN170', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
// the token or emblem of a card's effect, on the person's side
function make(H, k, op = 'O') {
  const src = put(H, 0, k, 'gy'), c = H.card(src), f = [...c.fx, ...(c.back?.fx || [])].find(f => f.op === op);
  const i = { id: H.G.nid++, objectId: H.G.nid++, t: +f.a[op === 'emb' ? 0 : 1], o: 0, c: 0 };
  H.G.players[0].gy.pop();
  (op === 'emb' ? H.G.players[0].em ??= [] : H.G.players[0].bf).push(i);
  return i;
}
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const play = (H, k) => { const i = put(H, 0, k, 'hand'); H.G.players[0].land = 0; expect(act(H, 0, 'land', { id: i.id })).toBe(''); return i; };
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };
const life = H => H.G.players.map(p => p.life);
const abil = (H, i, tr, o = {}) => act(H, 0, 'abil', { id: i.id, tr, o: {}, ...o });
const aims = (H, a) => act(H, 0, 'tp' in a ? 'tp' : 'tg', { t: first(H).id, ...('tp' in a ? { p: a.tp } : { id: a.id }) });

test('170 an emblem asks a person for its target, and only their own land counts', () => {
  const H = table();
  make(H, 'Koth, Fire of Resistance', 'emb');
  const giant = put(H, 1, 'Hill Giant'), before = life(H);
  play(H, 'Forest');
  settle(H);
  expect(first(H)).toBeUndefined();
  play(H, 'Mountain');
  settle(H);
  expect(first(H)?.f.op).toBe('K');
  expect(aims(H, { id: giant.id })).toBe('');
  settle(H);
  expect(names(H, 1)).toEqual([]);
  play(H, 'Mountain');
  settle(H);
  aims(H, { tp: 2 });
  settle(H);
  expect(life(H).map((x, k) => x - before[k])).toEqual([0, 0, -4, 0]);
  expect(H.G.fault).toBeFalsy();
});

test('170 a target that is gone in response, and an emblem that stays when everything else leaves', () => {
  const H = table();
  make(H, 'Koth, Fire of Resistance', 'emb');
  const giant = put(H, 1, 'Hill Giant');
  play(H, 'Mountain');
  settle(H);
  aims(H, { id: giant.id });
  H.G.players[1].bf = [];
  const before = life(H);
  settle(H);
  expect(life(H)).toEqual(before);
  H.G.players[0].bf = [];
  H.drive();
  expect(H.G.players[0].em.length).toBe(1);
});

test('170 a planeswalker makes its emblem from the loyalty ability, and the game goes on after saving', () => {
  const H = table(), v = put(H, 0, 'Vivien Reid', 'bf', { loy: 9 });
  expect(abil(H, v, 'L-8')).toBe('');
  settle(H);
  expect(v.loy).toBe(1);
  expect(H.G.players.map(p => p.em?.length || 0)).toEqual([1, 0, 0, 0]);
  expect(JSON.parse(JSON.stringify(H.G.players[0].em))).toEqual(H.G.players[0].em);
});

test('170 a token with a death trigger asks for its target', () => {
  const H = table(), before = life(H), devil = make(H, 'Dance with Devils');
  cast(H, 'Lightning Bolt');
  settle(H);
  aims(H, { id: devil.id });
  settle(H);
  expect(first(H)?.f.op).toBe('K');
  aims(H, { tp: 1 });
  settle(H);
  expect(life(H).map((x, k) => x - before[k])).toEqual([0, -1, 0, 0]);
});

test('170 a person uses the abilities of tokens: equipment, mana, tapping for a cost', () => {
  const H = table(), axe = make(H, 'Iron Hills Blacksmith'), bear = put(H, 0, 'Grizzly Bears'), foe = put(H, 1, 'Hill Giant');
  abil(H, axe, 'q2|');
  expect([first(H), H.G.stack.length]).toEqual([undefined, 0]);
  H.G.players[0].pool = { C: 2 };
  expect(abil(H, axe, 'q2|')).toBe('');
  aims(H, { id: foe.id });
  if (first(H)) aims(H, { id: bear.id });
  settle(H);
  expect(axe.at).toBe(bear.id);
  const harrier = make(H, 'Goldmeadow Lookout');
  H.G.players[0].pool = { W: 1 };
  expect(abil(H, harrier, 'aW|T')).toBe('');
  aims(H, { id: foe.id });
  settle(H);
  expect(foe.tap && harrier.tap).toBeTruthy();
  H.G.players[0].pool = { W: 1 };
  abil(H, harrier, 'aW|T');
  expect([first(H), H.G.players[0].pool.W]).toEqual([undefined, 1]);
});

test('171 and 172 sizes that count for a person', () => {
  const H = table();
  for (let n = 0; n < 3; n++) put(H, 0, 'Forest');
  cast(H, 'Kalonian Twingrove');
  settle(H);
  expect(H.G.players[0].bf.length).toBe(5);
  cast(H, 'Lightning Bolt');
  settle(H);
  aims(H, { id: H.G.players[0].bf.at(-1).id }); // 3 damage to the 3/3 token
  settle(H);
  expect(H.G.players[0].bf.length).toBe(4);
  const before = life(H)[0];
  put(H, 1, 'Sol Ring');
  cast(H, 'War Report');
  settle(H);
  expect(life(H)[0]).toBe(before + 2);
});

test('173 a person names the X of a planeswalker and pays it', () => {
  for (const [x, left, dead] of [[3, 3, true], [2, 4, false], [6, undefined, true]]) {
    const H = table(), c = put(H, 0, 'Chandra, Awakened Inferno', 'bf', { loy: 6 }), g = put(H, 1, 'Hill Giant');
    expect(abil(H, c, 'L-X', { x })).toBe('');
    aims(H, { id: g.id });
    settle(H);
    expect(H.G.players[1].bf.length).toBe(dead ? 0 : 1);
    expect(H.G.players[0].bf[0]?.loy).toBe(left);
  }
  const H = table(), c = put(H, 0, 'Chandra, Awakened Inferno', 'bf', { loy: 6 });
  put(H, 1, 'Hill Giant');
  abil(H, c, 'L-X', { x: 7 });
  expect([c.loy, first(H)]).toEqual([6, undefined]);
  for (const [x, paid] of [[-1, 0], [1.5, 1]]) {
    const H = table(), c = put(H, 0, 'Chandra, Awakened Inferno', 'bf', { loy: 6 });
    put(H, 1, 'Hill Giant');
    abil(H, c, 'L-X', { x });
    expect(c.loy).toBe(6 - paid);
  }
});
