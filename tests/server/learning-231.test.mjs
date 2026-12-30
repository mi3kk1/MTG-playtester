// Requests 231 to 237 with a person at the table; the computer side: tests/sc-learning-231-engine.js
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



const answer = (H, n, a) => { const r = act(H, 0, n, { t: first(H).id, ...a }); settle(H); return r; };

const lands = (H, k, n, seat = 0) => { for (let j = 0; j < n; j++) put(H, seat, k); };
const upkeep = (H, p) => {
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] });
  for (let n = 0; n < 4 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive();
};

const copies = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.tk || i.t != null);
const calm = H => { for (let n = 0; n < 4; n++) settle(H); };

const now = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id); // an answer replays the action on a fresh copy of the game
const pick = (H, seat, n) => {
  const P = H.G.prompts[0], i = typeof n === 'number' ? n : P.options.findIndex(o => o.startsWith(n));
  expect(P.t).toBe('rulePick'); expect(P.h).toBe(seat); expect(i).toBeGreaterThanOrEqual(0);
  const r = act(H, seat, 'rulePick', { seq: P.seq, pick: i });
  for (let k = 0; k < 4 && !H.G.prompts.length; k++) H.drive();
  return r;
};
const count = (H, seat, n) => H.G.players[seat].bf.filter(i => H.view(seat) && (i.k === n || H.E?.card?.(i).n === n)).length;
const size = (H, seat, z = 'bf') => H.G.players[seat][z].length;


const pass = H => { for (let n = 0; n < 12 && H.G.stack.length; n++) { for (const s of [0, 1, 2, 3]) act(H, s, 'pass', {}); H.drive(); } };
const castAs = (H, seat, k, o = {}) => {
  Object.assign(H.G, { active: seat, mine: seat + 1 });
  const i = put(H, seat, k, 'hand');
  H.G.players[seat].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  return [act(H, seat, 'cast', { id: i.id, o }), i];
};
const life = (H, s) => H.G.players[s].life;

const own = (H, seat, k, z = 'lib') => { H.G.players[seat].lib = H.G.players[seat].lib.slice(0, 3); return put(H, seat, k, z); };
const zoneOf = (H, id) => { for (const p of H.G.players) for (const z of ['hand', 'bf', 'gy', 'ex', 'lib']) if (p[z].some(i => i.id === id)) return z; };
const resolveAll = H => { pass(H); settle(H); };

// ---- 231: searching
test('Mindlock Orb: a person cannot search, no library is shown', () => {
  const H = table();
  put(H, 1, 'Mindlock Orb');
  cast(H, 'Rampant Growth'); resolveAll(H);
  if (first(H)) act(H, 0, 'tr', { t: first(H).id });
  settle(H);
  expect(H.G.players[0].bf.length).toBe(0);
  expect(H.G.prompts.length).toBe(0);
  expect(ones(H).length).toBe(0);
});
test('Mindlock Orb: a person cannot get around it by opening the library themselves', () => {
  const H = table();
  put(H, 1, 'Mindlock Orb');
  cast(H, 'Demonic Tutor'); resolveAll(H);
  if (first(H)) act(H, 0, 'trdrop', { t: first(H).id, peek: 'all' });
  settle(H);
  expect(H.G.players[0].peek).toBeFalsy(); expect(ones(H).length).toBe(0);
  expect(H.G.players[0].hand.length).toBe(0);
});
test('Leonin Arbiter: the person is asked to pay {2}, then searches; without paying nothing is found', () => {
  for (const pay of [true, false]) {
    const H = table();
    put(H, 1, 'Leonin Arbiter'); own(H, 0, 'Forest');
    cast(H, 'Rampant Growth'); resolveAll(H);
    if (first(H)) act(H, 0, 'tr', { t: first(H).id });
    pick(H, 0, pay ? 'Pay' : 'Don');
    if (pay) { expect(H.G.prompts[0].options).toContain('Forest'); expect(H.view(1).prompts?.[0]?.options).toBeUndefined(); pick(H, 0, 'Forest'); }
    expect(names(H, 0)).toEqual(pay ? ['Forest'] : []);
  }
});
test('Aven Mindcensor: only cards among the top four are offered', () => {
  const H = table();
  put(H, 1, 'Aven Mindcensor');
  H.G.players[0].lib = []; for (const k of ['Opt', 'Swamp', 'Plains', 'Opt', 'Forest']) put(H, 0, k, 'lib');
  cast(H, 'Rampant Growth'); resolveAll(H);
  if (first(H)) act(H, 0, 'tr', { t: first(H).id });
  settle(H);
  expect(H.G.prompts[0].options).toEqual(['Plains', 'Swamp']);
  pick(H, 0, 'Plains'); expect(names(H, 0)).toEqual(['Plains']);
});
test('Opposition Agent: the person chooses for the opponent, the card is exiled and can be played', () => {
  const H = table();
  put(H, 1, 'Opposition Agent'); own(H, 0, 'Forest');
  cast(H, 'Rampant Growth'); resolveAll(H);
  if (first(H)) act(H, 0, 'tr', { t: first(H).id });
  settle(H);
  expect(H.G.prompts[0].h).toBe(1);
  expect(H.view(2).prompts?.[0]?.options).toBeUndefined();
  pick(H, 1, 'Forest');
  expect(H.G.players[0].bf.length).toBe(0);
  const f = H.G.players[0].ex[0]; expect(f.k).toBe('Forest');
  Object.assign(H.G, { active: 1, mine: 2 });
  expect(act(H, 1, 'land', { id: f.id })).toBe('');
  expect(names(H, 1)).toContain('Forest');
});
test('Archivist of Oghma: the opponent searches in the normal window, one trigger for the whole search', () => {
  const H = table();
  put(H, 1, 'Archivist of Oghma'); const T = own(H, 0, 'Serra Angel');
  cast(H, 'Demonic Tutor'); resolveAll(H);
  const f = first(H).f;
  act(H, 0, 'trdrop', { t: first(H).id, peek: 'all' });
  expect(life(H, 1)).toBe(40);
  act(H, 0, 'srch', { id: T.id, f, last: 1 });
  pass(H); settle(H); pass(H);
  expect(zoneOf(H, T.id)).toBe('hand');
  act(H, 1, 'tr', { t: H.G.players[1].tr[0]?.id }); settle(H); act(H, 1, 'tr', { t: H.G.players[1].tr[0]?.id }); settle(H); pass(H);
  expect(life(H, 1)).toBe(41); expect(H.G.players[1].hand.length).toBe(1);
});
// ---- 232: blocking
test('Silent Arbiter: a person can block with one creature only, also when the message names two', () => {
  const H = table();
  put(H, 1, 'Silent Arbiter'); const a = put(H, 1, 'Grizzly Bears'), x = put(H, 0, 'Grizzly Bears'), y = put(H, 0, 'Llanowar Elves');
  Object.assign(H.G, { active: 1, mine: 0, step: 'declareBlockers', cb: { p: 1, atks: [{ id: a.id, def: 0 }], bl: {}, s: 0 }, prompts: [{ t: 'block', h: 0 }], tasks: [{ t: 'nj' }] });
  expect(act(H, 0, 'blk', { bl: { [a.id]: [x.id, y.id] } })).toBe('');
  H.drive();
  expect((H.G.cb?.bl?.[a.id] || []).length).toBeLessThan(2);
});
// ---- 233: becoming the target
test('Leovold: a person aims at the player, that player draws; aiming at another one does not', () => {
  for (const t of [1, 2]) {
    const H = table();
    put(H, 1, 'Leovold, Emissary of Trest');
    cast(H, 'Lightning Bolt');
    act(H, 0, 'tp', { t: first(H).id, p: t }); settle(H); pass(H); settle(H);
    for (let n = 0; n < 3 && H.G.players[1].tr[0]; n++) { act(H, 1, 'tr', { t: H.G.players[1].tr[0].id }); settle(H); pass(H); }
    expect(H.G.players[1].hand.length).toBe(t === 1 ? 1 : 0);
    expect(life(H, t)).toBe(37);
  }
});
test('Unsettled Mariner: targeting the player costs {1}; without mana the spell does nothing', () => {
  const H = table();
  put(H, 1, 'Unsettled Mariner');
  const [, i] = cast(H, 'Lightning Bolt');
  H.G.players[0].pool = { C: 1 };
  act(H, 0, 'tp', { t: first(H).id, p: 1 }); settle(H); pass(H); settle(H);
  expect(life(H, 1)).toBe(37); expect(H.G.players[0].pool.C || 0).toBe(0);
  const K = table(); put(K, 1, 'Unsettled Mariner'); cast(K, 'Lightning Bolt'); K.G.players[0].pool = {};
  act(K, 0, 'tp', { t: first(K).id, p: 1 }); settle(K);
  expect(life(K, 1)).toBe(40);
  pass(K); settle(K); expect(life(K, 1)).toBe(40);
});
// ---- 234, 235: costs
test('Omniscience: a person casts a spell for nothing; from the graveyard it is refused', () => {
  const H = table(); put(H, 0, 'Omniscience');
  const i = put(H, 0, 'Serra Angel', 'hand');
  act(H, 0, 'cast', { id: i.id, o: { aw: 0 } }); pass(H);
  expect(zoneOf(H, i.id)).toBe('bf');
  const j = put(H, 0, 'Think Twice', 'gy');
  act(H, 0, 'cast', { id: j.id, o: { aw: 0 } }); pass(H);
  expect(zoneOf(H, j.id)).toBe('gy');
});
test('Darksteel Monolith: once each turn', () => {
  const H = table(); put(H, 0, 'Darksteel Monolith');
  const i = put(H, 0, 'Wurmcoil Engine', 'hand'), j = put(H, 0, 'Wurmcoil Engine', 'hand');
  act(H, 0, 'cast', { id: i.id, o: { aw: 0 } }); pass(H); expect(zoneOf(H, i.id)).toBe('bf');
  act(H, 0, 'cast', { id: j.id, o: { aw: 0 } }); pass(H); expect(zoneOf(H, j.id)).toBe('hand');
});
test('Constant Mists: buyback with the land the person chooses; without a land it is refused', () => {
  const H = table(); const a = put(H, 0, 'Forest'), b = put(H, 0, 'Plains');
  const i = put(H, 0, 'Constant Mists', 'hand'); pool(H);
  expect(act(H, 0, 'cast', { id: i.id, o: { kick: 1, ch: { S: [b.id] } } })).toBe('');
  resolveAll(H);
  expect(names(H, 0)).toEqual(['Forest']); expect(zoneOf(H, i.id)).toBe('hand');
  H.G.players[0].bf = []; pool(H);
  act(H, 0, 'cast', { id: i.id, o: { kick: 1 } }); resolveAll(H);
  expect(zoneOf(H, i.id)).toBe('hand');
});
test('cumulative upkeep that is not mana: the person pays once per counter or loses the permanent', () => {
  for (const yes of [true, false]) {
    const H = table(); const c = put(H, 0, 'Glacial Chasm', 'bf', { age: 1 });
    upkeep(H, 0);
    expect(H.G.prompts[0].t).toBe('due');
    act(H, 0, yes ? 'dueyes' : 'dueno', {}); H.drive();
    expect(life(H, 0)).toBe(yes ? 36 : 40); expect(zoneOf(H, c.id)).toBe(yes ? 'bf' : 'gy');
  }
  const H = table(); put(H, 0, 'Rakdos Headliner'); const x = put(H, 0, 'Opt', 'hand'), y = put(H, 0, 'Harmonize', 'hand');
  upkeep(H, 0); act(H, 0, 'dueyes', { ch: { D: [y.id] } }); H.drive();
  expect(zoneOf(H, y.id)).toBe('gy'); expect(zoneOf(H, x.id)).toBe('hand');
});
// ---- 236
test('Skullcap Snail: the targeted person chooses the card, nobody else sees the hand', () => {
  const H = table(); put(H, 1, 'Opt', 'hand'); const y = put(H, 1, 'Harmonize', 'hand');
  cast(H, 'Skullcap Snail'); pass(H); settle(H);
  act(H, 0, 'tp', { t: first(H).id, p: 1 }); settle(H); pass(H);
  expect(H.G.prompts[0].h).toBe(1); expect(H.view(0).prompts?.[0]?.options).toBeUndefined();
  pick(H, 1, 'Harmonize'); expect(zoneOf(H, y.id)).toBe('ex'); expect(H.G.players[1].hand.length).toBe(1);
});
