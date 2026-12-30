// Requests 226 to 230 with a person at the table; the computer side: tests/sc-learning-226-engine.js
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

test('A Pact asks its controller at the next own upkeep; paying is possible once, nobody else sees a button', () => {
  const H = table();
  lands(H, 'Mountain', 5);
  cast(H, 'Pact of the Titan'); calm(H);
  expect(size(H, 0)).toBe(6);
  upkeep(H, 1); expect(H.G.prompts.length).toBe(0);
  upkeep(H, 0);
  const P = H.view(0).prompts[0];
  expect(P.t).toBe('due'); expect(P.lose).toBe(1); expect(P.h).toBe(0);
  act(H, 1, 'dueno'); expect(H.G.players[0].dead).toBeFalsy(); expect(H.G.prompts.length).toBe(1);
  act(H, 0, 'dueyes'); H.drive();
  expect(H.G.players[0].dead).toBeFalsy(); expect(H.G.players[0].bf.filter(i => i.tap).length).toBe(5); expect(H.G.dly.length).toBe(0);
});
test('Not paying a Pact loses the game, also when there is no mana', () => {
  const H = table();
  cast(H, 'Pact of the Titan'); calm(H);
  upkeep(H, 0); expect(H.view(0).prompts[0].t).toBe('due');
  act(H, 0, 'dueyes'); act(H, 0, 'dueno'); H.drive();
  expect(!!H.G.players[0].dead).toBe(true); expect(!!H.G.players[1].dead).toBe(false);
});
test('Rhystic Study: the caster answers, then its controller may draw', () => {
  const H = table();
  put(H, 0, 'Rhystic Study');
  castAs(H, 1, 'Sol Ring'); calm(H); pass(H);
  if (first(H)) act(H, 0, 'trgo', { t: first(H).id });
  calm(H);
  const P = H.G.prompts[0]; expect(P.t).toBe('tax'); expect(P.h).toBe(1);
  act(H, 1, 'taxno'); H.drive();
  const before = size(H, 0, 'hand');
  expect(H.G.prompts[0]?.t).toBe('rulePick'); expect(H.G.prompts[0].h).toBe(0);
  pick(H, 0, 0); expect(size(H, 0, 'hand')).toBe(before + 1);
});
test('Rhystic Study: whoever pays {1} prevents the card', () => {
  const H = table();
  put(H, 0, 'Rhystic Study');
  castAs(H, 1, 'Sol Ring'); calm(H); pass(H);
  if (first(H)) act(H, 0, 'trgo', { t: first(H).id });
  calm(H); H.G.players[1].pool = { C: 1 };
  act(H, 1, 'taxyes'); calm(H);
  expect(size(H, 0, 'hand')).toBe(0); expect(H.G.players[1].pool.C || 0).toBe(0); expect(H.G.prompts.length).toBe(0);
});
test('Mogis: the opponent chooses between the creature and the damage', () => {
  for (const yes of [true, false]) {
    const H = table();
    put(H, 0, 'Mogis, God of Slaughter'); put(H, 1, 'Grizzly Bears');
    const n = life(H, 1);
    upkeep(H, 1); calm(H); pass(H); calm(H);
    const P = H.G.prompts[0]; expect(P.t).toBe('rulePick'); expect(P.h).toBe(1);
    expect(H.view(2).prompts?.[0]?.options).toBeUndefined();
    pick(H, 1, yes ? 0 : P.options.length - 1); calm(H);
    expect(life(H, 1)).toBe(yes ? n : n - 2); expect(size(H, 1)).toBe(yes ? 0 : 1); expect(life(H, 0)).toBe(n);
  }
});
test('Pyroblast: any permanent is a legal target for a person, only a blue one is destroyed', () => {
  for (const [k, left] of [['Grizzly Bears', 1], ['Air Elemental', 0]]) {
    const H = table();
    const t = put(H, 1, k);
    cast(H, 'Pyroblast'); settle(H);
    for (let n = 0; n < 3 && first(H) && size(H, 1); n++) {
      const f = first(H);
      if (f.f.op === 'mo') act(H, 0, 'mo', { t: f.id, ids: [1] }); else act(H, 0, 'tg', { t: f.id, id: t.id });
      settle(H);
    }
    calm(H); pass(H); calm(H);
    expect(size(H, 1)).toBe(left);
  }
});
test('Show and Tell: each person is asked in turn order about the own hand only', () => {
  const H = table();
  put(H, 0, 'Serra Angel', 'hand'); put(H, 1, 'Hill Giant', 'hand'); put(H, 1, 'Harmonize', 'hand'); put(H, 2, 'Grizzly Bears', 'hand');
  cast(H, 'Show and Tell'); calm(H);
  const asked = [];
  for (let n = 0; n < 8 && H.G.prompts[0]?.t === 'rulePick'; n++) {
    const P = H.G.prompts[0]; asked.push(P.h);
    for (const s of [0, 1, 2, 3]) if (s !== P.h) expect(JSON.stringify(H.view(s).prompts || [])).not.toContain('Hill Giant');
    expect(JSON.stringify(P.options)).not.toContain('Harmonize');
    pick(H, P.h, P.h === 2 ? 'No' : 0);
  }
  calm(H);
  expect(names(H, 0)).toEqual(['Serra Angel']); expect(names(H, 1)).toEqual(['Hill Giant']); expect(size(H, 2)).toBe(0);
  expect(asked.slice(0, 1)).toEqual([0]);
});
test('Kenrith: a creature card from an opponent\'s graveyard returns to that opponent', () => {
  const H = table();
  const k = put(H, 0, 'Kenrith, the Returned King'), d = put(H, 1, 'Serra Angel', 'gy'); put(H, 1, 'Harmonize', 'gy');
  pool(H); act(H, 0, 'abil', { id: k.id, tr: 'a4B|' }); settle(H);
  if (first(H)) { act(H, 0, 'tg', { t: first(H).id, id: H.G.players[1].gy.find(i => i.k === 'Harmonize')?.id }); expect(size(H, 1)).toBe(0); }
  if (first(H)) answer(H, 'tg', { id: d.id });
  calm(H); pass(H); calm(H);
  expect(names(H, 1)).toEqual(['Serra Angel']); expect(size(H, 0)).toBe(1);
});
test('Lavinia: an opponent can\'t cast above the number of lands', () => {
  const H = table();
  put(H, 0, 'Lavinia, Azorius Renegade'); lands(H, 'Forest', 3, 1);
  castAs(H, 1, 'Harmonize'); expect(H.G.stack.length).toBe(0); expect(size(H, 1, 'hand')).toBe(1);
  put(H, 1, 'Forest'); act(H, 1, 'cast', { id: H.G.players[1].hand[0].id, o: {} });
  expect(size(H, 1, 'hand') === 0 || H.G.stack.length > 0).toBe(true);
});
test('Notion Thief: a person who draws three extra cards draws none, the other hand stays hidden', () => {
  const H = table();
  put(H, 0, 'Notion Thief'); castAs(H, 1, 'Harmonize'); calm(H); pass(H); calm(H);
  expect(size(H, 1, 'hand')).toBe(0); expect(size(H, 0, 'hand')).toBe(3);
  const mine = H.G.players[0].hand.map(i => i.k), seen = H.view(1).players[0].hand;
  expect(seen.some(i => mine.includes(i.k))).toBe(false);
});

// found in the review of the package
test('Gargos and Venerated Rotpriest see a person\'s spell, not an ability', () => {
  const H = table(), fx = (k, id) => { act(H, 0, k, { t: first(H).id, ...id }); settle(H); };
  put(H, 0, 'Venerated Rotpriest');
  const bear = put(H, 0, 'Grizzly Bears'), king = put(H, 0, 'Kenrith, the Returned King');
  cast(H, 'Giant Growth');
  settle(H);
  fx('tg', { id: bear.id });
  expect(first(H).f.op).toBe('spm');
  act(H, 0, 'tp', { t: first(H).id, p: 0 });
  expect(H.G.players[0].pm?.poison).toBeUndefined();
  fx('tp', { p: 2 });
  expect(H.G.players[2].pm.poison).toBe(1);
  pool(H);
  act(H, 0, 'abil', { id: king.id, tr: 'a1G|', o: {} });
  settle(H);
  if (first(H)) fx('tg', { id: bear.id });
  expect(H.G.players[2].pm.poison).toBe(1);
  expect(first(H)).toBeUndefined();
});

test('Lavinia: a person can\'t choose an X above the number of lands', () => {
  for (const [x, left] of [[2, 0], [3, 1]]) {
    const H = table();
    put(H, 1, 'Lavinia, Azorius Renegade');
    for (let n = 0; n < 3; n++) put(H, 0, 'Mountain');
    const i = put(H, 0, 'Blaze', 'hand');
    H.G.players[0].pool = { R: 9 };
    act(H, 0, 'cast', { id: i.id, o: {}, x });
    expect(H.G.players[0].hand.length).toBe(left);
  }
});
