// Requests 183 to 188 (when that creature dies this turn, states of a player, life totals, copies, no untapping, random cards) with a person at the table (the computer's side: tests/sc-learning-183-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN183', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const get = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id);
const name = (H, i) => H.card(get(H, i)).n;
const tokens = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.t != null).length;

test('183 a person: the damage kills the creature, its controller takes 3; no legal target, no effect', () => {
  const H = table(), x = put(H, 1, 'Grizzly Bears'), y = put(H, 1, 'Grizzly Bears'), l = life(H);
  expect(cast(H, 'Searing Blood')[0]).toBe('');
  settle(H);
  aims(H, { id: x.id });
  settle(H);
  expect(on(H, x)).toBe(false);
  expect(life(H)).toEqual([l[0], l[1] - 3, l[2], l[3]]);
  cast(H, 'Searing Blood');
  settle(H);
  aims(H, { id: y.id });
  H.G.players[1].bf = H.G.players[1].bf.filter(i => i.id !== y.id); // gone in response
  settle(H);
  expect(life(H)).toEqual([l[0], l[1] - 3, l[2], l[3]]);
  expect(H.G.fault).toBeFalsy();
});

test('183 a person: the creature dies later this turn, or the promise ends', () => {
  const H = table(), x = put(H, 0, 'Grizzly Bears');
  cast(H, 'Otherworldly Outburst');
  settle(H);
  aims(H, { id: x.id });
  settle(H);
  expect(on(H, x)).toBe(true);
  expect(tokens(H)).toBe(0);
  cast(H, 'Doom Blade');
  settle(H);
  aims(H, { id: x.id });
  settle(H);
  expect(on(H, x)).toBe(false);
  expect(tokens(H)).toBe(1);
});

test('184 a protected person can not be chosen, not even by themselves; everybody sees the marker', () => {
  const H = table(), l = life(H);
  put(H, 0, 'Grizzly Bears');
  expect(cast(H, "Teferi's Protection")[0]).toBe('');
  settle(H);
  expect(H.G.players[0].bf.length).toBe(0);
  expect(H.view(2).players[0].pst).toEqual([{ f: 'le', n: 1 }]);
  cast(H, 'Lightning Bolt');
  settle(H);
  aims(H, { tp: 0 });
  expect(first(H)).toBeTruthy();
  aims(H, { tp: 1 });
  settle(H);
  expect(life(H)).toEqual([l[0], l[1] - 3, l[2], l[3]]);
  expect(H.G.fault).toBeFalsy();
});

test('184 no life for anybody this turn; a life total that can not change can not be paid', () => {
  const H = table(), l = life(H);
  cast(H, 'Skullcrack');
  settle(H);
  aims(H, { tp: 1 });
  settle(H);
  cast(H, 'Angel\'s Mercy');
  settle(H);
  expect(life(H)).toEqual([l[0], l[1] - 3, l[2], l[3]]);
  put(H, 0, 'Platinum Emperion');
  const f = put(H, 0, 'Polluted Delta');
  act(H, 0, 'abil', { id: f.id, tr: H.card(f).fx[0].tr, o: {} });
  expect(on(H, f)).toBe(true);
});

test('185 a life total becomes a number for the chosen player; exchanging only with an opponent and only in the upkeep', () => {
  const H = table(), g = H.G;
  g.players[2].life = 7;
  cast(H, 'Blessed Wind');
  settle(H);
  aims(H, { tp: 2 });
  settle(H);
  expect(g.players[2].life).toBe(20);
  const m = put(H, 0, 'Mirror Universe'), tr = H.card(m).fx.find(f => f.op === 'lsx').tr;
  g.players[0].life = 3;
  abil(H, m, tr);
  settle(H);
  expect(on(H, m)).toBe(true);
  g.step = 'upkeep';
  abil(H, m, tr);
  settle(H);
  expect(on(H, m)).toBe(false);
  aims(H, { tp: 0 });
  expect(g.players[0].life).toBe(3);
  aims(H, { tp: 2 });
  settle(H);
  expect([g.players[0].life, g.players[2].life]).toEqual([20, 3]);
  expect(g.fault).toBeFalsy();
});

test('186 a person copies a land, never the permanent itself, and keeps the ability', () => {
  const H = table(), st = put(H, 0, "Thespian's Stage"), l = put(H, 1, 'Radiant Fountain'), b = put(H, 1, 'Grizzly Bears'), before = life(H);
  const tr = H.card(st).fx.find(f => f.op === 'bcp').tr;
  abil(H, st, tr);
  settle(H);
  for (const x of [st, b]) {
    aims(H, { id: x.id });
    expect(first(H)).toBeTruthy();
  }
  aims(H, { id: l.id });
  settle(H);
  expect(name(H, st)).toBe('Radiant Fountain');
  expect(H.card(get(H, st)).fx.some(f => f.op === 'bcp')).toBe(true);
  expect(life(H)).toEqual(before);
  expect(H.G.fault).toBeFalsy();
});

test('186 Mirrorweave: tokens and face-down creatures; the hidden card stays hidden', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), hid = put(H, 1, 'Serra Angel', 'bf', { vr: 'fd' }), giant = put(H, 1, 'Hill Giant');
  cast(H, 'Raise the Alarm');
  settle(H);
  const t = H.G.players[0].bf.find(i => i.t != null);
  expect(t).toBeTruthy();
  cast(H, 'Mirrorweave');
  settle(H);
  aims(H, { id: giant.id });
  settle(H);
  expect([a, t].map(i => name(H, i))).toEqual(['Hill Giant', 'Hill Giant']);
  expect(JSON.stringify(H.view(2))).not.toContain('Serra Angel');
  expect(hid.vr).toBe('fd');
  expect(H.G.fault).toBeFalsy();
});

test('186 "you may": a person can decline to become a copy', () => {
  for (const yes of [true, false]) {
    const H = table(), d = put(H, 0, 'Renegade Doppelganger');
    cast(H, 'Hill Giant');
    settle(H);
    if (first(H)) { act(H, 0, 'doT', { t: first(H).id }); settle(H); }
    pick(H, yes ? 'Yes' : 'No');
    settle(H);
    expect(name(H, d)).toBe(yes ? 'Hill Giant' : 'Renegade Doppelganger');
    expect(H.G.fault).toBeFalsy();
  }
});

test('187 Exhaustion only on an opponent; Fogwalker only on an opponent\'s creature', () => {
  const H = table(), mine = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Grizzly Bears', 'bf', { tap: 1 });
  cast(H, 'Exhaustion');
  settle(H);
  aims(H, { tp: 0 });
  expect(H.G.players[0].fru).toBeFalsy();
  aims(H, { tp: 1 });
  settle(H);
  expect(H.G.players[1].fru).toEqual(['Creature/Land']);
  cast(H, 'Fogwalker');
  settle(H);
  aims(H, { id: mine.id });
  expect(get(H, mine).frz).toBeFalsy();
  aims(H, { id: x.id });
  settle(H);
  expect(get(H, x).frz).toBe(1);
});

test('188 random cards from the graveyard, nobody chooses', () => {
  const H = table();
  put(H, 0, 'Forest', 'gy');
  put(H, 0, 'Grizzly Bears', 'gy');
  const f = put(H, 0, 'Haunted Fengraf');
  abil(H, f, H.card(f).fx.find(x => x.op === 'rgy').tr);
  settle(H);
  expect(H.G.players[0].hand.map(i => i.k)).toEqual(['Grizzly Bears']);
  expect(H.G.prompts.length).toBe(0);
});

test('188 "only during your upkeep" is refused at any other time', () => {
  const H = table(), g = H.G, h = put(H, 0, 'Hammer of Bogardan', 'gy');
  const tr = H.card(h).fx.find(f => f.op === 'bre').tr;
  const go = () => { pool(H); act(H, 0, 'abil', { id: h.id, tr, o: {} }); settle(H); return g.players[0].hand.some(i => i.id === h.id); };
  expect(go()).toBe(false);
  Object.assign(g, { step: 'upkeep', active: 1 });
  expect(go()).toBe(false);
  g.active = 0;
  expect(go()).toBe(true);
});
