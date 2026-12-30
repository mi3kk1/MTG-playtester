// Requests 238 to 252 with a person at the table; the computer side: tests/sc-learning-238-engine.js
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

// activates the ability with that trigger
const use = (H, i, tr, x = {}) => {
  const r = act(H, 0, 'abil', { id: i.id, tr, ...x });
  calm(H);
  return r;
};
// casts a Hill Giant ({3}{R}) with exactly that much mana: does it work?
const giant = (H, mana) => {
  const i = put(H, 0, 'Hill Giant', 'hand');
  H.G.players[0].pool = { R: mana };
  act(H, 0, 'cast', { id: i.id, o: {} });
  calm(H);
  return !H.G.players[0].hand.some(x => x.id === i.id);
};

test('238 Class: levels in order, only at sorcery speed, the new ability from then on', () => {
  const H = table(), i = put(H, 0, "Stormchaser's Talent"), s = put(H, 0, 'Shock', 'gy');
  pool(H);
  use(H, i, 'a3U|v1');
  expect(now(H, i).lv).toBe(2);
  expect(first(H).f.op).toBe('h');
  answer(H, 'tg', { id: s.id });
  calm(H);
  expect(names(H, 0, 'hand')).toEqual(['Shock']);
  Object.assign(H.G, { active: 1, mine: 2 });
  pool(H);
  use(H, i, 'a5U|v2');
  expect(now(H, i).lv).toBe(2);
});
test('239 the first creature spell of the turn costs less, an earlier noncreature spell doesn’t count', () => {
  const H = table();
  put(H, 0, 'Shadow in the Warp');
  expect(giant(H, 1)).toBe(false);
  cast(H, 'Divination'); calm(H);
  expect(giant(H, 2)).toBe(true);
  expect(giant(H, 3)).toBe(false);
  expect(giant(H, 4)).toBe(true);
});
test('239 a face-down spell doesn’t show its name in the list of cast spells', () => {
  const H = table();
  H.G.players[0].csl = { t: H.G.turns, L: [{ fd: 1 }] };
  expect(JSON.stringify(H.view(1).G ?? H.view(1))).not.toContain('Hooded Hydra');
});
test('241 the top card of the library is shown to everybody, only with Future Sight', () => {
  const H = table();
  H.G.players[0].lib[0].k = 'Hill Giant';
  const top = seat => (H.view(seat).G ?? H.view(seat)).players[0].lib[0].k, second = seat => (H.view(seat).G ?? H.view(seat)).players[0].lib[1].k;
  expect(top(1)).not.toBe('Hill Giant');
  put(H, 0, 'Vizier of the Menagerie');
  expect(top(0)).toBe('Hill Giant');
  expect(top(1)).not.toBe('Hill Giant');
  put(H, 0, 'Future Sight');
  expect(top(1)).toBe('Hill Giant');
  expect(second(1)).toBe(second(2));
  expect(second(1)).toBe(H.view(1).G?.players[0].lib[2].k ?? H.view(1).players[0].lib[2].k);
});
test('242 Burning-Rune Demon: the person finds two different cards, an opponent chooses', () => {
  const H = table();
  const L = H.G.players[0].lib = [];
  for (const k of ['Opt', 'Opt', 'Hill Giant', 'Forest']) put(H, 0, k, 'lib');
  cast(H, 'Burning-Rune Demon'); calm(H);
  expect(H.G.prompts[0].options).toEqual(['Forest', 'Hill Giant', 'Opt']);
  pick(H, 0, 'Opt');
  expect(H.G.prompts[0].options).toEqual(['Forest', 'Hill Giant']);
  pick(H, 0, 'Hill Giant');
  pick(H, 0, 1);
  expect(H.G.prompts[0].h).toBe(2);
  pick(H, 2, 'Opt'); calm(H);
  expect(names(H, 0, 'hand')).toEqual(['Opt']);
  expect(names(H, 0, 'gy')).toEqual(['Hill Giant']);
});
test('242 Burning-Rune Demon with Opposition Agent: the opponent finds and exiles both', () => {
  const H = table();
  H.G.players[0].lib = [];
  for (const k of ['Opt', 'Hill Giant', 'Forest']) put(H, 0, k, 'lib');
  put(H, 1, 'Opposition Agent');
  cast(H, 'Burning-Rune Demon'); calm(H);
  pick(H, 1, 'Opt'); pick(H, 1, 'Forest'); calm(H);
  expect(names(H, 0, 'hand')).toEqual([]);
  expect(names(H, 0, 'ex')).toEqual(['Forest', 'Opt']);
  expect(H.G.players[0].ex.every(i => i.xp.p === 1)).toBe(true);
});
test('242 Jace, Architect of Thought: a card from each library, then cast some of them', () => {
  const H = table();
  for (const p of H.G.players) { p.lib = []; put(H, p.i, 'Forest', 'lib'); put(H, p.i, 'Hill Giant', 'lib'); }
  const j = put(H, 0, 'Jace, Architect of Thought', 'bf', { loy: 8 });
  use(H, j, 'L-8');
  pick(H, 0, 'Hill Giant'); pick(H, 0, 'No card'); pick(H, 0, 'Hill Giant'); pick(H, 0, 'No card');
  pick(H, 0, 0); pick(H, 0, 'None'); calm(H);
  expect(names(H, 0)).toEqual(['Hill Giant']);
  expect(H.G.players.flatMap(p => p.ex).length).toBe(1);
});
test('244 Tymna: the person may decline, pays exactly once and can’t pay more life than there is', () => {
  for (const [life, yes] of [[40, true], [40, false], [1, null]]) {
    const H = table(), p = H.G.players[0], t = put(H, 0, 'Tymna the Weaver'), g = put(H, 0, 'Hill Giant'), h = put(H, 0, 'Hill Giant');
    p.life = life;
    if (yes == null) t.t = 1;
    Object.assign(H.G, { active: 0, mine: 0, step: 'combatDamage', cb: { p: 0, atks: [{ id: g.id, def: 1 }, { id: h.id, def: 2 }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 0 }] });
    H.drive(); calm(H);
    if (yes == null) { expect(H.G.prompts.length).toBe(0); expect(H.G.players[0].life).toBe(1); continue; }
    pick(H, 0, yes ? 'Yes' : 'No'); calm(H);
    expect(H.G.players[0].life).toBe(yes ? 38 : 40);
    expect(size(H, 0, 'hand')).toBe(yes ? 2 : 0);
  }
});
test('244 Selvala: the controller of the creature decides', () => {
  const H = table();
  put(H, 0, 'Selvala, Heart of the Wilds');
  cast(H, 'Hill Giant'); calm(H);
  pick(H, 0, 'No'); calm(H);
  expect(size(H, 0, 'hand')).toBe(0);
});
test('247 loyalty abilities twice each turn with Oath of Teferi', () => {
  const H = table(), j = put(H, 0, 'Jace, Architect of Thought', 'bf', { loy: 4 });
  use(H, j, 'L+1'); use(H, j, 'L+1');
  expect(now(H, j).loy).toBe(5);
  put(H, 0, 'Oath of Teferi');
  use(H, j, 'L+1'); use(H, j, 'L+1');
  expect(now(H, j).loy).toBe(6);
});
test('248 Song of the Dryads: a person can enchant any permanent', () => {
  const H = table(), o = put(H, 1, 'Sol Ring');
  cast(H, 'Song of the Dryads'); settle(H);
  answer(H, 'tg', { id: o.id }); calm(H);
  H.G.players[1].pool = {};
  expect(now(H, o)?.k).toBe('Sol Ring');
  expect(now(H, o).vm).toBeTruthy();
});
test('249 Chrome Mox: declining leaves it without mana', () => {
  const H = table();
  put(H, 0, 'Opt', 'hand'); put(H, 0, 'Sol Ring', 'hand');
  cast(H, 'Chrome Mox'); calm(H);
  expect(H.G.prompts[0].options).toEqual(['Opt', 'None']);
  pick(H, 0, 'None'); calm(H);
  const o = H.G.players[0].hand.find(x => x.k === 'Opt');
  H.G.players[0].pool = {};
  act(H, 0, 'cast', { id: o.id, o: {} }); calm(H);
  expect(names(H, 0, 'hand')).toContain('Opt');
});
test('250 Ad Nauseam and Tainted Pact: the person decides card by card', () => {
  const H = table();
  H.G.players[0].lib = [];
  for (const k of ['Hill Giant', 'Forest', 'Opt', 'Forest']) put(H, 0, k, 'lib');
  cast(H, 'Ad Nauseam'); calm(H);
  pick(H, 0, 0); pick(H, 0, 'Stop'); calm(H);
  expect(names(H, 0, 'hand')).toEqual(['Forest', 'Hill Giant']);
  expect(H.G.players[0].life).toBe(36);
  cast(H, 'Tainted Pact'); calm(H);
  pick(H, 0, 'Exile'); pick(H, 0, 'Put'); calm(H);
  expect(names(H, 0, 'hand')).toEqual(['Forest', 'Forest', 'Hill Giant']);
  expect(names(H, 0, 'ex')).toEqual(['Opt']);
});
test('252 Torment of Hailfire: a person answers for every repetition', () => {
  const H = table();
  H.G.players[1].bf = []; put(H, 1, 'Sol Ring'); put(H, 1, 'Hill Giant');
  const i = put(H, 0, 'Torment of Hailfire', 'hand'); pool(H);
  act(H, 0, 'cast', { id: i.id, o: {}, x: 2, xv: 2 }); calm(H);
  const start = H.G.players.map(p => p.life);
  let n = 0;
  while (H.G.prompts.length && n++ < 12) {
    const P = H.G.prompts[0];
    act(H, P.h, 'rulePick', { seq: P.seq, pick: P.h === 1 && P.options.includes('No') && n === 1 ? 0 : P.options.includes('No') ? P.options.length - 1 : 0 });
    calm(H);
  }
  expect(size(H, 1)).toBe(1);
  expect(H.G.players[1].life).toBe(start[1] - 3);
  expect(H.G.players[2].life).toBe(start[2] - 6);
});
test('238 level 3 with two steps: Cleric Class gains the toughness of the returned card, Cool but Rude discards after the search', () => {
  const H = table(), i = put(H, 0, 'Cleric Class', 'bf', { lv: 2 }), g = put(H, 0, 'Hill Giant', 'gy');
  pool(H);
  use(H, i, 'a4W|v2');
  answer(H, 'tg', { id: g.id }); calm(H);
  expect(names(H, 0)).toEqual(['Cleric Class', 'Hill Giant']);
  expect(H.G.players[0].life).toBe(44);
  const T = table(), r = put(T, 0, 'Cool but Rude', 'bf', { lv: 2 });
  T.G.players[0].lib = [];
  const o = put(T, 0, 'Opt', 'lib'); put(T, 0, 'Forest', 'lib');
  pool(T);
  use(T, r, 'a1R|v2');
  expect(size(T, 0, 'gy')).toBe(0);
  act(T, 0, 'trdrop', { t: first(T).id, peek: 'all' });
  act(T, 0, 'srch', { id: o.id, f: first(T).f, last: 1 }); calm(T);
  if (first(T)) answer(T, 'tr', {}); calm(T);
  expect(names(T, 0, 'gy')).toEqual(['Opt']);
  expect(size(T, 0, 'hand')).toBe(0);
});

test('240 a counter given to a player by hand is exactly one, even with Vorinclex around', () => {
  for (const seat of [0, 1]) {
    const H = table();
    H.G.op = 0;
    put(H, seat, 'Vorinclex, Monstrous Raider');
    act(H, 0, 'pm', { p: 0, k: 'energy', n: 1 });
    expect(H.G.players[0].pm.energy).toBe(1);
    act(H, 0, 'pm', { p: 0, k: 'energy', n: -1 });
    expect(H.G.players[0].pm.energy).toBe(0);
  }
});
