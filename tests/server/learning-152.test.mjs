// Requests 152 to 157 with a person at the table (the computer's side: tests/sc-learning-152-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN152', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const sizes = (H, seat) => H.G.players[seat].bf.map(i => i.bt ? `${i.bt.p}/${i.bt.q}` : 'own');
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };
function pick(H, label) {
  const P = H.G.prompts[0];
  expect(P?.t).toBe('rulePick');
  const n = P.options.findIndex(o => o.startsWith(label));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: n })).toBe('');
}
function endStep(H) {
  Object.assign(H.G, { mine: 0, tasks: [{ t: 'end', p: 0 }] });
  H.drive();
}

const abil = (H, i, tr, o = {}) => act(H, 0, 'abil', { id: i.id, tr, ...o });
const aims = (H, a) => act(H, 0, 'tp' in a ? 'tp' : 'tg', { t: first(H).id, ...('tp' in a ? { p: a.tp } : { id: a.id }) });

test('152 Essence Depleter: yourself and a player with hexproof are refused', () => {
  const H = table(), i = put(H, 0, 'Essence Depleter');
  put(H, 3, 'Leyline of Sanctity');
  H.G.players[0].pool = { C: 2 };
  expect(abil(H, i, 'a1C|')).toBe('');
  const t = first(H), before = H.G.players.map(p => p.life);
  for (const p of [0, 3]) {
    aims(H, { tp: p });
    expect(first(H)?.id).toBe(t.id);
  }
  aims(H, { tp: 2 });
  settle(H);
  expect(H.G.players.map((p, k) => p.life - before[k])).toEqual([1, 0, -1, 0]);
  expect(H.G.fault).toBeFalsy();
});

test('152 "target opponent or planeswalker": not yourself, not a creature, but any planeswalker', () => {
  const H = table(), bear = put(H, 1, 'Grizzly Bears'), walker = put(H, 1, 'Liliana Vess', 'bf', { loy: 9 }), l = H.G.players[0].life;
  expect(cast(H, 'Searing Flesh')[0]).toBe('');
  const t = first(H);
  aims(H, { tp: 0 });
  expect(first(H)?.id).toBe(t.id);
  aims(H, { id: bear.id });
  expect(first(H)?.id).toBe(t.id);
  aims(H, { id: walker.id });
  settle(H);
  expect([H.G.players[0].life, walker.loy, bear.dmg || 0]).toEqual([l, 2, 0]);
  cast(H, 'Searing Flesh');
  const foe = H.G.players[2].life;
  aims(H, { tp: 2 });
  settle(H);
  expect(H.G.players[2].life).toBe(foe - 7);
});

test('152 "target player" still allows yourself', () => {
  const H = table(), n = H.G.players[0].lib.length;
  cast(H, 'Tome Scour');
  aims(H, { tp: 0 });
  settle(H);
  expect(H.G.players[0].lib.length).toBe(n - 5);
});

test('153 shroud: your own spell can\'t target the creature, hexproof lets it', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Slippery Bogle'), boots = put(H, 0, 'Lightning Greaves');
  H.G.at = 1;
  boots.at = a.id;
  cast(H, 'Giant Growth');
  const t = first(H);
  aims(H, { id: a.id });
  expect(first(H)?.id).toBe(t.id);
  aims(H, { id: b.id });
  settle(H);
  expect([a.mp || 0, b.mp]).toEqual([0, 3]);
});

test('154 the draw step trigger waits for the drawn card', () => {
  const H = table();
  put(H, 1, 'Howling Mine');
  H.G.players[0].hand = [];
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p: 0 }] });
  for (let n = 0; n < 8 && H.G.step !== 'precombatMain'; n++) H.drive();
  expect(H.G.players[0].hand.length).toBe(2);
  expect(H.G.fault).toBeFalsy();
});

test('155 The Immortal Sun: a loyalty ability is refused and costs nothing', () => {
  const H = table(), w = put(H, 0, 'Liliana Vess', 'bf', { loy: 5 });
  put(H, 2, 'The Immortal Sun');
  abil(H, w, 'L+1');
  expect([w.loy, first(H)]).toEqual([5, undefined]);
  H.G.players[2].bf = [];
  abil(H, w, 'L+1');
  expect(w.loy).toBe(6);
});

test('156 Murmuring Bosk: green is free, black hurts', () => {
  const H = table(), a = put(H, 0, 'Murmuring Bosk'), l = H.G.players[0].life;
  const bear = put(H, 0, 'Elvish Mystic', 'hand');
  expect(act(H, 0, 'cast', { id: bear.id, o: {} })).toBe('');
  expect([H.G.players[0].life, !!a.tap]).toEqual([l, true]);
  settle(H);
  a.tap = 0;
  const imp = put(H, 0, 'Vampire of the Dire Moon', 'hand');
  expect(act(H, 0, 'cast', { id: imp.id, o: {} })).toBe('');
  expect(H.G.players[0].life).toBe(l - 1);
});

test('156 Bog Witch pays {B}, taps and discards for {B}{B}{B}; without a card nothing happens', () => {
  const H = table(), w = put(H, 0, 'Bog Witch'), P = H.G.players[0];
  P.pool = { B: 1 };
  abil(H, w, 'aB|T&D!1');
  expect([!!w.tap, P.pool.B]).toEqual([false, 1]);
  const c = put(H, 0, 'Hill Giant', 'hand');
  abil(H, w, 'aB|T&D!1', { g: { D: [c.id] } });
  settle(H);
  expect([!!w.tap, P.pool.B, names(H, 0, 'gy')]).toEqual([true, 3, ['Hill Giant']]);
});

test('156 Ajani, Mentor of Heroes: one +1 does only its own half', () => {
  const H = table(), a = put(H, 0, 'Ajani, Mentor of Heroes', 'bf', { loy: 4 }), bear = put(H, 0, 'Grizzly Bears'), other = put(H, 1, 'Hill Giant');
  abil(H, a, 'L+1');
  expect(a.loy).toBe(5);
  expect(H.G.players[0].tr.length + H.G.prompts.length).toBe(1);
  expect(first(H).f.op).toBe('P');
  void other;
  void bear;
});

test('156 Smokestack: the soot counter is a choice', () => {
  for (const yes of [false, true]) {
    const H = table(), i = put(H, 0, 'Smokestack');
    Object.assign(H.G, { mine: 0, tasks: [{ t: 'turn', p: 0 }] });
    for (let n = 0; n < 8 && !first(H); n++) H.drive();
    const t = first(H);
    act(H, 0, yes ? 'trpay' : 'trdrop', { t: t.id, g: {} });
    settle(H);
    expect(i.qc || 0).toBe(yes ? 1 : 0);
  }
});

test('157 Camellia: forage with a Food or with three cards from the graveyard', () => {
  const H = table(), i = put(H, 0, 'Camellia, the Seedmiser'), P = H.G.players[0];
  const [food, grave] = H.card(i).fx.filter(f => f.tr[0] === 'a').map(f => f.tr);
  P.pool = { C: 2 };
  put(H, 0, 'Hill Giant', 'gy');
  abil(H, i, grave);
  abil(H, i, food);
  expect([P.pool.C, P.gy.length]).toEqual([2, 1]);
  put(H, 0, 'Shock', 'gy');
  put(H, 0, 'Forest', 'gy');
  abil(H, i, grave, { g: { G: P.gy.map(c => c.id) } });
  settle(H);
  expect([P.pool.C, P.gy.length, P.ex.length]).toEqual([0, 0, 3]);
});
