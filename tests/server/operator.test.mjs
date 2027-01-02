// Operator mode: the host of an online table, or who they name, sets everything right by hand (server/operator.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'OPERATE', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  Object.assign(H.G, { turns: 3, prompts: [], tasks: [{ t: 'end', p: 3 }], stack: [], active: 3, mine: 4, step: 'precombatMain' });
  for (const p of H.G.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0, life: 40 });
  return H;
}
const put = (H, seat, k, z = 'bf') => {
  const i = { k, id: H.G.nid++, objectId: H.G.nid++, o: seat, c: seat };
  H.G.players[seat][z].push(i);
  return i;
};
const op = (H, k, a = {}) => { H.view(0); return H.onlineAct(0, 'op', { k, ...a }); }; // needs no decision number
const ok = (H, k, a) => expect(op(H, k, a)).toBe('');
const act = (H, s, n, a = {}) => H.onlineAct(s, n, { decisionId: H.view(s).decisionId, ...a });
const P = (H, s) => H.G.players[s];
const on = (H, z, s, id) => P(H, s)[z].some(i => i.id === id);
const started = () => { const H = table(); ok(H, 'on'); return H; };

test('nothing works before the mode is on, and everyone reads what is done', () => {
  const H = table();
  expect(op(H, 'life', { p: 1, n: -3 })).not.toBe('');
  expect(P(H, 1).life).toBe(40);
  ok(H, 'on'); ok(H, 'life', { p: 1, n: -3 });
  expect(P(H, 1).life).toBe(37);
  for (const s of [0, 2]) { expect(H.view(s).op).toBe(0); expect(JSON.stringify(H.view(s).log)).toContain('Operator A'); }
  expect(H.act(1, 'op', { k: 'life', p: 0, n: -40 })).not.toBe('');
  ok(H, 'off');
  expect(H.view(1).op).toBeUndefined();
});

test('cards: every zone, tapped, counters, stats, damage, control', () => {
  const H = started(), c = put(H, 1, 'Grizzly Bears'), id = c.id, at = (z, s = 1) => expect(on(H, z, s, id)).toBe(true), o = () => P(H, 1).bf.find(i => i.id === id);
  ok(H, 'tap', { id }); expect(o().tap).toBe(1); ok(H, 'tap', { id }); expect(o().tap).toBe(0);
  ok(H, 'ctr', { id, c: 'p1', n: 2 }); expect(o().p1).toBe(2);
  ok(H, 'ctr', { id, c: 'charge', n: 1 }); ok(H, 'ctr', { id, c: 'charge', n: -5 }); expect(o().ct?.charge || 0).toBe(0);
  ok(H, 'pt', { id, x: 7, y: 7 }); expect(o().setPT).toBeTruthy(); ok(H, 'pt', { id, off: 1 }); expect(o().setPT).toBeUndefined();
  expect(op(H, 'pt', { id, x: null, y: 2 })).not.toBe('');
  ok(H, 'dmg', { id, n: 1 }); expect(o().dmg).toBe(1);
  ok(H, 'give', { id, p: 2 }); at('bf', 2); ok(H, 'give', { id, p: 1 }); at('bf');
  ok(H, 'move', { id, z: 'gy' }); at('gy'); ok(H, 'move', { id, z: 'ex' }); at('ex');
  ok(H, 'move', { id, z: 'bf', p: 2, e: 1 }); at('bf', 2);
  ok(H, 'dmg', { id, n: 9 }); at('gy');
  ok(H, 'move', { id, z: 'top' }); expect(P(H, 1).lib[0].id).toBe(id);
});

test('hidden cards cannot be reached or named', () => {
  const H = started(), c = put(H, 1, 'Lightning Bolt', 'hand');
  for (const k of ['move', 'tap', 'give']) expect(op(H, k, { id: c.id, z: 'bf', p: 0 })).toBe('That card is not visible to you.');
  expect(on(H, 'hand', 1, c.id)).toBe(true);
  expect(JSON.stringify(H.view(0).log)).not.toContain('Lightning Bolt');
  ok(H, 'draw', { p: 1 });
  expect(P(H, 1).hand).toHaveLength(2);
  expect(JSON.stringify(H.view(0).players[1].hand)).not.toContain('Lightning Bolt');
});

test('players: life, cards, mana, counters, tokens, out of the game', () => {
  const H = started(), p = P(H, 1);
  put(H, 1, 'Forest').tap = 1; put(H, 1, 'Grizzly Bears', 'hand');
  ok(H, 'untap', { p: 1 }); ok(H, 'mana', { p: 1, c: 'G' }); ok(H, 'land', { p: 1 }); ok(H, 'disc', { p: 1 }); ok(H, 'mill', { p: 1 }); ok(H, 'shuf', { p: 1 });
  ok(H, 'pm', { p: 1, c: 'energy', n: 1 }); ok(H, 'tok', { p: 1, v: 'Soldier 1/1', q: 3 });
  const q = P(H, 1);
  expect([q.bf[0].tap, q.pool.G, q.land, q.hand.length, q.gy.length, q.pm.energy, q.bf.length]).toEqual([0, 1, -1, 0, 2, 1, 4]);
  for (const a of [{ k: 'mana', c: 'X' }, { k: 'pm', c: '__proto__', n: 1 }, { k: 'tok', v: 'x' }, { k: 'life', n: 1e9 }, { k: 'constructor' }]) expect(op(H, a.k, { p: 1, ...a })).not.toBe('');
  ok(H, 'kick', { p: 1 });
  expect(P(H, 1).dead).toBeTruthy();
});

test('the stack: resolve or remove by hand', () => {
  for (const how of ['remove', 'resolve']) {
    const H = started(), c = put(H, 3, 'Divination', 'hand');
    put(H, 1, 'Island'); put(H, 1, 'Counterspell', 'hand'); // someone who could answer
    H.act(1, 'stops', { full: true });
    P(H, 3).pool = { U: 3 };
    expect(act(H, 3, 'cast', { id: c.id })).toBe('');
    const it = H.G.stack.at(-1);
    expect(it?.c.id).toBe(c.id);
    expect(op(H, 'resolve', { id: 12345 })).not.toBe('');
    ok(H, how, { id: it.id });
    expect(H.drive()).toBe('main');
    expect(H.G.stack).toHaveLength(0);
    expect(on(H, 'gy', 3, c.id)).toBe(true);
    expect(P(H, 3).hand).toHaveLength(how === 'resolve' ? 2 : 0);
  }
});

test('steps: end combat, main phase, end step, turn of a player', () => {
  const H = started(), x = put(H, 3, 'Grizzly Bears');
  put(H, 0, 'Grizzly Bears');
  expect(act(H, 3, 'atk', { A: [{ id: x.id, def: 0 }] })).toBe('');
  for (let k = 0; k < 9 && !H.G.cb; k++) { if (H.drive() === 'stop') for (const s of [...H.open()]) act(H, s, 'pass'); }
  expect(H.G.cb).toBeTruthy();
  ok(H, 'jump', { to: 'combatEnd' });
  expect(H.G.cb).toBeFalsy();
  expect(P(H, 0).life).toBe(40);
  ok(H, 'jump', { to: 'main' });
  expect([H.drive(), H.G.mine]).toEqual(['main', 4]);
  ok(H, 'jump', { to: 'turn', p: 1 });
  for (let k = 0; k < 9 && H.drive() !== 'main'; k++) for (const s of [...H.open()]) act(H, s, 'pass');
  expect(H.G.active).toBe(1);
  ok(H, 'jump', { to: 'end' });
  for (let k = 0; k < 30 && !(H.drive() === 'main' && H.G.active === 2); k++) for (const s of [...H.open()]) ok(H, 'force', { p: s });
  expect(H.G.active).toBe(2);
});

test('decide for a player who does not answer', () => {
  const H = started(), x = put(H, 3, 'Grizzly Bears');
  put(H, 1, 'Grizzly Bears');
  expect(act(H, 3, 'atk', { A: [{ id: x.id, def: 1 }] })).toBe('');
  expect(op(H, 'force', { p: 2 })).not.toBe('');
  let blocked = 0;
  for (let k = 0; k < 40 && P(H, 1).life === 40; k++) { H.drive(); for (const s of [...H.open()]) { if (H.view(s).prompts[0]?.t === 'block') blocked++; ok(H, 'force', { p: s }); if (H.drive() !== 'stop') break; } }
  expect([blocked, P(H, 1).life]).toEqual([1, 38]);
});

test('pause holds everyone, the operator can still work', () => {
  const H = started(), f = put(H, 3, 'Forest', 'hand');
  ok(H, 'pause', { on: 1 });
  expect([H.drive(), H.open()]).toEqual(['paused', []]);
  expect(act(H, 3, 'end')).not.toBe('');
  expect(H.view(3).decisionSeat).toBeNull();
  ok(H, 'life', { p: 3, n: 2 });
  ok(H, 'pause', { on: 0 });
  expect(H.drive()).toBe('main');
  expect(act(H, 3, 'land', { id: f.id })).toBe('');
});

test('step back restores the state before the last move, also after the end of the game', () => {
  const H = started(), f = put(H, 3, 'Forest', 'hand');
  expect(act(H, 3, 'land', { id: f.id })).toBe('');
  ok(H, 'life', { p: 2, n: -5 });
  expect(H.view(0).opBack).toBe(2);
  ok(H, 'back'); expect([P(H, 2).life, on(H, 'bf', 3, f.id), H.G.opPause]).toEqual([40, true, true]);
  ok(H, 'back'); expect(on(H, 'hand', 3, f.id)).toBe(true);
  expect(op(H, 'back')).not.toBe('');
  ok(H, 'pause', { on: 0 });
  for (const p of [1, 2, 3]) ok(H, 'life', { p, n: -40 });
  H.drive();
  expect(H.G.over).toBeTruthy();
  expect(op(H, 'life', { p: 0, n: 1 })).not.toBe('');
  ok(H, 'back');
  expect([!!H.G.over, !!P(H, 3).dead]).toEqual([false, false]);
});

test('a refused change leaves the table as it was', () => {
  const H = started(), before = H.view(0).opBack;
  expect(op(H, 'jump', { to: 'combatEnd' })).not.toBe('');
  expect(H.view(0).opBack).toBe(before);
});

test('an operation goes on after a fault', () => {
  const H = started();
  H.G.fault = 'test';
  expect(H.drive()).toBe('paused');
  ok(H, 'jump', { to: 'main' });
  expect(H.drive()).toBe('main');
});

test('the computer takes a seat and gives it back', () => {
  const H = started();
  ok(H, 'seat', { p: 1, on: 1 });
  expect([!!P(H, 1).ai, P(H, 1).away]).toEqual([true, 3]);
  ok(H, 'seat', { p: 1, on: 0 });
  expect([!!P(H, 1).ai, !!P(H, 1).away]).toEqual([false, false]);
});

test("a commander's owner is still asked when the operator moves it", () => {
  const H = started(), c = put(H, 1, 'Zurzoth, Chaos Rider');
  c.cmd = 1;
  ok(H, 'dmg', { id: c.id, n: 50 });
  H.drive();
  expect(P(H, 1).bf).toHaveLength(0);
  if (H.G.prompts[0]) ok(H, 'force', { p: 1 });
  expect(on(H, 'cmd', 1, c.id) || on(H, 'gy', 1, c.id)).toBe(true);
});

test('tools by hand work only while operator mode is on, normal moves always', () => {
  const H = table(), bear = put(H, 3, 'Grizzly Bears'), land = put(H, 3, 'Forest'), hand = put(H, 3, 'Grizzly Bears', 'hand'), foe = put(H, 1, 'Grizzly Bears');
  const tools = [['life', { p: 3, n: 5 }], ['life', { p: 1, n: -5 }], ['pool', { k: 'G', n: 1 }], ['draw1'], ['mymill'], ['untapall'], ['tok', { v: 'Soldier 1/1', q: 1 }],
    ['put', { id: hand.id }], ['mv', { id: bear.id, z: 'hand' }], ['mv', { id: foe.id, z: 'ex' }], ['mv', { id: hand.id, z: 'gy' }], ['tap', { id: bear.id }], ['tap', { id: foe.id }],
    ['steal', { id: foe.id }], ['dmg', { id: foe.id, n: 3 }], ['ctr', { id: bear.id, k: 'p1', n: 1 }], ['pt', { id: bear.id, p: 9, q: 9 }], ['tmp', { id: bear.id }], ['cpy', { id: bear.id }],
    ['flip', { id: bear.id }], ['pm', { p: 1, k: 'poison', n: 1 }], ['mill', { p: 1 }], ['odisc', { p: 1 }], ['odraw', { p: 1 }], ['shuf'], ['fog'], ['peek', { n: 3 }],
    ['cast', { id: hand.id, o: { free: 1 } }], ['cast', { id: hand.id, adj: -2 }], ['cast', { id: hand.id, o: { free: 1 }, wsp: 1 }]];
  const state = () => JSON.stringify(H.G.players.map(p => [p.life, p.hand, p.bf, p.gy, p.ex, p.pool, p.lib.length]));
  const before = state();
  for (const [n, a] of tools) expect([n, act(H, 3, n, a)]).toEqual([n, 'Tools by hand work online only while operator mode is on.']);
  expect(state()).toBe(before);
  expect(act(H, 3, 'tap', { id: land.id })).toBe(''); // mana from an own land, and back
  expect(P(H, 3).pool.G).toBe(1);
  expect(act(H, 3, 'tap', { id: land.id })).toBe('');
  expect(P(H, 3).pool.G).toBe(0);
  P(H, 3).pool = { G: 2 };
  expect(act(H, 3, 'cast', { id: hand.id })).toBe('');
  const J = table(), b = put(J, 3, 'Grizzly Bears');
  ok(J, 'on');
  expect(act(J, 3, 'life', { p: 3, n: 5 })).toBe('');
  expect(act(J, 3, 'mv', { id: b.id, z: 'hand' })).toBe('');
  expect([P(J, 3).life, P(J, 3).hand.length]).toEqual([45, 1]);
  ok(J, 'off');
  expect(act(J, 3, 'life', { p: 3, n: 5 })).not.toBe('');
});

test('scry still puts a card on the bottom without operator mode', () => {
  const H = table(), top = P(H, 3).lib[0].id;
  P(H, 3).tr.push({ id: 9e6, n: 'Opt', src: put(H, 3, 'Opt', 'gy'), f: { tr: 'S', op: 'w', a: ['1'] }, it: {} });
  expect(act(H, 3, 'trdrop', { t: 9e6, peek: 1 })).toBe('');
  expect(H.view(3).players[3].lib[0].id).toBe(top);
  expect(act(H, 3, 'mv', { id: top, z: 'lib' })).toBe('');
  expect(P(H, 3).lib.at(-1).id).toBe(top);
});

const opBy = (H, s, k, a = {}) => { H.view(s); return H.onlineAct(s, 'op', { k, ...a }); };
test('sub-operators use the panel, but only the operator names operators and removes players', () => {
  const H = table();
  expect(opBy(H, 1, 'on')).not.toBe('');
  expect(opBy(H, 1, 'sub', { p: 1, on: 1 })).not.toBe('');
  ok(H, 'sub', { p: 1, on: 1 }); expect(op(H, 'sub', { p: 1, on: 1 })).not.toBe(''); expect(op(H, 'sub', { p: 0, on: 1 })).not.toBe('');
  expect([H.view(2).subs, H.view(2).opl, H.view(2).op]).toEqual([[1], 0, undefined]);
  expect(opBy(H, 1, 'on')).toBe(''); // also when the operator is not there
  expect(opBy(H, 1, 'life', { p: 2, n: -3 })).toBe('');
  expect([H.G.op, P(H, 2).life]).toEqual([0, 37]);
  expect(JSON.stringify(H.view(3).log)).toContain('Sub-operator B: C is at 37 life');
  ok(H, 'life', { p: 2, n: 1 });
  expect(H.G.log.at(-1).s).toStartWith('Operator A');
  const c = put(H, 0, 'Lightning Bolt', 'hand'); // they see no more than their own seat
  expect(opBy(H, 1, 'move', { id: c.id, z: 'gy' })).toBe('That card is not visible to you.');
  for (const [k, a] of [['kick', { p: 2 }], ['sub', { p: 2, on: 1 }], ['lead', { p: 1 }], ['lead', { p: 2 }]]) expect([k, opBy(H, 1, k, a)]).not.toEqual([k, '']);
  for (const [k, a] of [['life', { p: 1, n: 1 }], ['off', {}], ['lead', { p: 2 }], ['back', {}]]) expect([k, opBy(H, 2, k, a)]).not.toEqual([k, '']);
  ok(H, 'sub', { p: 1, on: 0 });
  expect(opBy(H, 1, 'life', { p: 2, n: 1 })).not.toBe('');
  expect(H.G.subs).toBeUndefined();
});

test('the role can be handed over, and the host can take it back', () => {
  const H = started();
  ok(H, 'sub', { p: 1, on: 1 }); ok(H, 'life', { p: 3, n: -1 });
  for (const p of [0, 9, null, '1']) expect(op(H, 'lead', { p })).not.toBe('');
  ok(H, 'lead', { p: 1 });
  expect([H.G.op, H.view(0).opl, H.G.subs]).toEqual([1, 1, undefined]);
  expect(op(H, 'life', { p: 2, n: -3 })).not.toBe('');
  expect(opBy(H, 1, 'back')).toBe(''); // a step back changes the game, not who operates
  expect([P(H, 3).life, H.G.op, H.view(1).opl]).toEqual([40, 1, 1]);
  expect(opBy(H, 1, 'pause', { on: 0 })).toBe('');
  expect(H.host(2)).toBe(true); // the host role moves: the role that was handed over stays
  expect(H.G.op).toBe(1);
  expect(op(H, 'lead', { p: 0 })).not.toBe(''); // no longer the host
  expect(opBy(H, 2, 'lead', { p: 3 })).not.toBe('');
  expect(opBy(H, 2, 'lead', { p: 2 })).toBe('');
  expect([H.G.op, H.G.opr]).toEqual([2, undefined]);
});

test('if the operator leaves the table, the role goes back to the host', () => {
  const H = started();
  ok(H, 'lead', { p: 1 });
  expect(opBy(H, 1, 'sub', { p: 2, on: 1 })).toBe('');
  H.leave(2); expect(H.G.subs).toBeUndefined();
  H.leave(1);
  expect([H.G.op, H.view(0).opl]).toEqual([0, 0]);
  ok(H, 'life', { p: 3, n: 1 });
});

test('a sacrifice cannot be skipped by hand without operator mode', () => {
  const H = table(), a = put(H, 3, 'Grizzly Bears'); put(H, 3, 'Grizzly Bears');
  H.G.prompts = [{ t: 'sac', h: 3, n: 1, ts: 'c', s: 'Test', sacGroup: 1 }];
  expect(H.drive()).toBe('prompt');
  expect(act(H, 3, 'skip')).toContain('operator mode');
  expect(act(H, 3, 'picked', { ids: [a.id] })).toBe('');
  expect([H.G.prompts.length, P(H, 3).bf.length]).toEqual([0, 1]);
  H.G.prompts = [{ t: 'sac', h: 3, n: 1, ts: 'c', s: 'Test', sacGroup: 1 }];
  ok(H, 'on');
  expect(act(H, 3, 'skip')).toBe('');
  expect(P(H, 3).bf).toHaveLength(1);
});

test('a sacrifice nobody can make any more does not hold up the table', () => {
  const H = table(), a = put(H, 3, 'Grizzly Bears');
  H.G.prompts = [{ t: 'sac', h: 3, n: 1, ts: 'c', s: 'Test', sacGroup: 1, no: a.id }];
  H.drive();
  expect(H.G.prompts).toHaveLength(0);
});
