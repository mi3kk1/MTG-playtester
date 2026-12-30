// Request 210, more amounts, damage by power and dice, with a person at the table; the computer side: tests/sc-learning-210-engine.js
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


// what the next dice show, as [result, faces]
const chance = Math.random;
let dice = [];
Math.random = () => dice.length ? (([v, f]) => (v - .5) / f)(dice.shift()) : chance();
const roll = (faces, ...L) => { dice = L.map(v => [v, faces]); };
const pick = (H, option) => {
  const P = H.G.prompts.find(x => x.t === 'rulePick');
  const n = P.options.findIndex(o => o.startsWith(option));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: n })).toBe('');
};
const kill = (H, i) => {
  cast(H, 'Murder');
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: i.id });
  settle(H);
};

test('Valiant Endeavor: a person sees both dice and says which one destroys', () => {
  for (const [option, dead, knights] of [['2', 2, 6], ['6', 1, 2]]) {
    const H = table();
    put(H, 1, 'Craw Wurm');
    put(H, 2, 'Grizzly Bears');
    roll(6, 6, 2);
    cast(H, 'Valiant Endeavor');
    settle(H);
    pick(H, option);
    settle(H);
    expect(names(H, 1).length + names(H, 2).length).toBe(2 - dead);
    expect(names(H, 0).length).toBe(knights);
  }
});

test("Feisty Stegosaurus: the person's target takes the result, an own creature is refused", () => {
  const H = table(), x = put(H, 1, 'Craw Wurm'), mine = put(H, 0, 'Grizzly Bears');
  roll(6, 5);
  cast(H, 'Feisty Stegosaurus');
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: mine.id });
  expect(first(H)).toBeTruthy();
  act(H, 0, 'tg', { t: first(H).id, id: x.id });
  settle(H);
  expect(names(H, 1)).toEqual([]);
  expect(mine.dmg || 0).toBe(0);
});

test('Poultrygeist: one question; without a roll nothing happens', () => {
  for (const [yes, result, counters, alive] of [[1, 4, 1, true], [1, 1, 0, false], [0, 4, 0, true]]) {
    const H = table(), p = put(H, 0, 'Poultrygeist'), x = put(H, 1, 'Grizzly Bears');
    kill(H, x);
    roll(6, result);
    act(H, 0, yes ? 'trpay' : 'trdrop', { t: first(H).id, g: yes ? {} : '|' });
    settle(H);
    if (!alive) { // its own death triggers it once more
      act(H, 0, 'trdrop', { t: first(H).id, g: '|' });
      settle(H);
    }
    expect(H.G.players[0].tr.length).toBe(0);
    expect(H.G.players[0].bf.some(i => i.id === p.id)).toBe(alive);
    expect(p.p1 || 0).toBe(counters);
    dice = [];
  }
});

test("Chandra's Ignition: only an own creature, chosen while casting; gone in response, nothing happens", () => {
  const H = table(), x = put(H, 0, 'Craw Wurm'), y = put(H, 1, 'Grizzly Bears'), life = () => H.G.players.map(p => p.life);
  const before = life();
  cast(H, "Chandra's Ignition");
  settle(H);
  expect(H.G.stack.length).toBe(1);
  act(H, 0, 'tg', { t: first(H).id, id: y.id });
  expect(first(H)).toBeTruthy();
  act(H, 0, 'tg', { t: first(H).id, id: x.id });
  settle(H);
  expect(names(H, 1)).toEqual([]);
  expect(names(H, 0)).toEqual(['Craw Wurm']);
  expect(life()).toEqual(before.map((n, i) => i ? n - 6 : n));
  const z = put(H, 1, 'Grizzly Bears');
  cast(H, "Chandra's Ignition");
  settle(H);
  act(H, 0, 'tg', { t: first(H).id, id: x.id });
  H.G.players[0].bf = [];
  H.G.players[0].gy.push(x);
  settle(H);
  expect(H.G.players[1].bf).toContain(z);
});

test('Martok: as many targets as opponents attacked, each once', () => {
  const H = table(), g = H.G, L = ['Grizzly Bears', 'Grizzly Bears', 'Grizzly Bears'].map(k => put(H, 0, k));
  put(H, 0, 'Martok, Hero of the Empire');
  Object.assign(g, { step: 'declareAttackers', mine: 1 });
  expect(act(H, 0, 'atk', { A: [{ id: L[0].id, def: 1 }, { id: L[1].id, def: 3 }] })).toBe('');
  settle(H);
  const t = first(H).id;
  act(H, 0, 'pk', { t, ids: L.map(i => i.id) });
  expect(first(H)?.id).toBe(t);
  expect(L.some(i => i.p1)).toBe(false);
  act(H, 0, 'pk', { t, ids: [L[0].id, L[2].id] });
  settle(H);
  expect(L.map(i => i.p1 || 0)).toEqual([1, 0, 1]);
});

test('Lobe Lobber: the equipped creature deals 1 damage and only a 5 or more untaps it', () => {
  for (const [result, tapped] of [[4, 1], [5, 0]]) {
    const H = table(), x = put(H, 0, 'Grizzly Bears');
    put(H, 0, 'Lobe Lobber', 'bf', { at: x.id });
    H.G.at = 1;
    const life = H.G.players[2].life;
    roll(6, result);
    expect(act(H, 0, 'abil', { id: x.id, tr: 'a|T', o: {} })).toBe('');
    settle(H);
    act(H, 0, 'tp', { t: first(H)?.id, p: 2 });
    settle(H);
    expect(H.G.players[2].life).toBe(life - 1);
    expect(x.tap || 0).toBe(tapped);
  }
});

test("Reckless Endeavor and Pixie Guide: the extra die is ignored before the person chooses", () => {
  const H = table();
  put(H, 0, 'Pixie Guide');
  put(H, 1, 'Colossal Dreadmaw');
  roll(12, 3, 9, 6);
  cast(H, 'Reckless Endeavor');
  settle(H);
  pick(H, '6');
  settle(H);
  expect(names(H, 1)).toEqual([]);
  expect(names(H, 0).length).toBe(9);
});

test('211 Displace: a person chooses up to two of their own creatures while casting, both draw', () => {
  const H = table(), walls = [0, 1, 2].map(() => put(H, 0, 'Wall of Omens')), theirs = put(H, 1, 'Wall of Omens'), ring = put(H, 0, 'Sol Ring');
  cast(H, 'Displace');
  settle(H);
  expect(H.G.stack.length).toBe(1);
  const t = first(H).id;
  for (const ids of [walls.map(i => i.id), [walls[0].id, theirs.id], [walls[0].id, ring.id], [walls[0].id, walls[0].id]]) {
    act(H, 0, 'pk', { t, ids });
    expect(first(H)?.id).toBe(t);
  }
  act(H, 0, 'pk', { t, ids: [walls[0].id, walls[1].id] });
  settle(H);
  expect(H.G.players[0].hand.length).toBe(2);
  expect(names(H, 0)).toEqual(['Sol Ring', 'Wall of Omens', 'Wall of Omens', 'Wall of Omens']);
});

test("211 Gandalf, Shadow's Foe: up to three lands return tapped", () => {
  const H = table(), L = [0, 1, 2, 3].map(() => put(H, 0, 'Forest'));
  cast(H, "Gandalf, Shadow's Foe");
  settle(H);
  while (first(H) && first(H).f.op !== 'e') H.drive();
  act(H, 0, 'pk', { t: first(H).id, ids: L.slice(1).map(i => i.id) });
  settle(H);
  const F = H.G.players[0].bf.filter(i => i.k === 'Forest');
  expect(F.length).toBe(4);
  expect(F.filter(i => i.tap).length).toBe(3);
  expect(H.G.players[0].hand.length).toBe(3);
});
