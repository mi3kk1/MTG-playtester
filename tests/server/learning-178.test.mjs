// Requests 178 to 182 (phasing, the same name, flash this turn, mana that stays, colors and land types) with a person at the table (the computer's side: tests/sc-learning-178-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN178', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };
const life = H => H.G.players.map(p => p.life);
const aims = (H, a) => act(H, 0, 'tp' in a ? 'tp' : 'tg', { t: first(H).id, ...('tp' in a ? { p: a.tp } : { id: a.id }) });

function pick(H, label) {
  const P = H.G.prompts[0];
  expect(P?.t).toBe('rulePick');
  const n = P.options.findIndex(o => o.startsWith(label));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: n })).toBe('');
}
const abil = (H, i, tr) => { pool(H); return act(H, 0, 'abil', { id: i.id, tr, o: {} }); };
const on = (H, i) => H.G.players.some(p => p.bf.some(x => x.id === i.id));
const name = (H, i) => H.card(i).n;
const out = (H, i) => H.G.players.some(p => p.ph?.some(x => x.id === i.id));
const get = (H, i) => H.G.players.flatMap(p => [...p.bf, ...(p.ph || [])]).find(x => x.id === i.id);

test('178 a person phases out a creature; every seat sees it aside, a face-down one stays hidden', () => {
  const H = table(), bear = put(H, 1, 'Grizzly Bears'), own = put(H, 0, 'Hill Giant', 'bf', { vr: 'fd' });
  expect(cast(H, 'Reality Ripple')[0]).toBe('');
  settle(H);
  expect(aims(H, { id: 9999 })).not.toBe('');
  aims(H, { id: bear.id });
  settle(H);
  expect(out(H, bear)).toBe(true);
  expect(H.view(2).players[1].ph.map(i => i.k)).toEqual(['Grizzly Bears']);
  cast(H, 'Reality Ripple');
  settle(H);
  aims(H, { id: own.id });
  settle(H);
  expect(out(H, own)).toBe(true);
  for (const seat of [1, 2, 3]) expect(JSON.stringify(H.view(seat))).not.toContain('Hill Giant');
  expect(H.view(0).players[0].ph[0].k).toBe('Hill Giant');
  expect(H.G.fault).toBeFalsy();
});

test('178 any number of your nonland permanents, also none, never somebody else\'s', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Sol Ring'), c = put(H, 0, 'Hill Giant'), l = put(H, 0, 'Forest'), x = put(H, 1, 'Grizzly Bears');
  expect(cast(H, 'Clever Concealment')[0]).toBe('');
  settle(H);
  const t = first(H).id;
  for (const ids of [[x.id], [l.id], [a.id, a.id]]) {
    act(H, 0, 'pk', { t, ids });
    expect(first(H)?.id).toBe(t);
    expect(get(H, a) && !out(H, a)).toBe(true);
  }
  act(H, 0, 'pk', { t, ids: [a.id, b.id] });
  settle(H);
  expect([a, b, c, l, x].map(i => out(H, i))).toEqual([true, true, false, false, false]);
  expect(H.G.fault).toBeFalsy();
});

test('179 a person destroys the target and all with its name; the target that left in response saves the others', () => {
  const H = table(), a = put(H, 1, 'Sol Ring'), b = put(H, 2, 'Sol Ring'), mine = put(H, 0, 'Sol Ring'), other = put(H, 1, 'Grizzly Bears');
  cast(H, 'Maelstrom Pulse');
  settle(H);
  aims(H, { id: a.id });
  const g = H.G;
  g.players[1].bf = g.players[1].bf.filter(i => i.id !== a.id); // gone in response
  settle(H);
  expect([b, mine, other].map(i => on(H, i))).toEqual([true, true, true]);
  cast(H, 'Maelstrom Pulse');
  settle(H);
  aims(H, { id: b.id });
  settle(H);
  expect([b, mine, other].map(i => on(H, i))).toEqual([false, false, true]);
});

test('179 the searched zones of another player are never shown', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears');
  H.G.players[1].lib = [];
  for (const k of ['Grizzly Bears', 'Air Elemental']) put(H, 1, k, 'lib');
  put(H, 1, 'Serra Angel', 'hand');
  cast(H, 'Eradicate');
  settle(H);
  aims(H, { id: a.id });
  settle(H);
  expect(H.G.players[1].ex.length).toBe(2);
  expect(H.G.players[1].lib.length).toBe(1);
  for (const seat of [0, 2, 3]) for (const k of ['Serra Angel', 'Air Elemental']) expect(JSON.stringify(H.view(seat))).not.toContain(k);
});

test('180 Quicken: used up by the next sorcery, not by another spell, and over with the turn', () => {
  const H = table(), left = () => H.G.players[0].flg.L.length;
  cast(H, 'Quicken');
  settle(H);
  expect(left()).toBe(1);
  cast(H, 'Grizzly Bears');
  settle(H);
  expect(left()).toBe(1);
  cast(H, 'Divination');
  expect(left()).toBe(0);
  settle(H);
  expect(H.G.players.slice(1).some(p => p.flg)).toBe(false);
});

test('182 a person chooses the color, the colors and the land type', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears'), l = put(H, 1, 'Forest');
  cast(H, 'Prismatic Lace');
  settle(H);
  aims(H, { id: a.id });
  settle(H);
  pick(H, 'Blue');
  settle(H);
  pick(H, 'Red');
  settle(H);
  pick(H, 'Done');
  settle(H);
  expect([...H.card(get(H, a)).col].sort().join('')).toBe('RU');
  const s = put(H, 0, 'Mystic Compass');
  expect(abil(H, s, 'a1|T')).toBe('');
  settle(H);
  aims(H, { id: a.id });
  expect(first(H)).toBeTruthy(); // not a land
  aims(H, { id: l.id });
  settle(H);
  pick(H, 'Swamp');
  settle(H);
  expect(H.card(get(H, l)).mana.c).toBe('B');
  expect(H.G.fault).toBeFalsy();
});

test('181 kept mana outlasts the steps, other mana does not, and it is spent last', () => {
  const H = table(), g = H.G, p = g.players[0], v = put(H, 0, 'Savage Ventmaw');
  H.trigger?.();
  const f = H.card(v).fx.find(x => x.op === 'amn');
  expect(f.a).toEqual(['RRRGGG', 'k']);
  p.tr.push({ id: g.nid++, f, s: v.id, n: name(H, v), it: {} });
  act(H, 0, 'tr', { t: p.tr[0].id });
  settle(H);
  expect(p.pool).toEqual({ R: 3, G: 3 });
  act(H, 0, 'stops', { b: { 0: 64 } });
  p.pool.R++;
  p.manaOrigins.R.unshift({ id: 1, type: '', n: 1 });
  g.mine = 0;
  g.tasks = [{ t: 'end', p: 0 }];
  H.drive();
  expect(H.G.players[0].pool.R).toBe(3);
});

test('178 the source of "until ~ leaves" that phased out in response has not left', () => {
  const H = table(), a = put(H, 1, 'Sol Ring'), b = put(H, 1, 'Sol Ring');
  cast(H, 'Deputy of Detention');
  settle(H);
  aims(H, { id: a.id });
  const me = H.G.players[0], dep = me.bf.find(i => i.k === 'Deputy of Detention');
  me.bf.splice(me.bf.indexOf(dep), 1);
  (me.ph ??= []).push(dep);
  settle(H);
  expect([a, b].map(i => on(H, i))).toEqual([false, false]);
  expect(H.G.players[1].ex.filter(i => i.k === 'Sol Ring').length).toBe(2);
  // back again and then destroyed: now both return
  me.ph = [];
  me.bf.push(dep);
  cast(H, 'Murder');
  settle(H);
  aims(H, { id: dep.id });
  settle(H);
  expect(H.G.players[1].bf.filter(i => i.k === 'Sol Ring').length).toBe(2);
});
