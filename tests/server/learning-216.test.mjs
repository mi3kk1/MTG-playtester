// Requests 216 to 219 with a person at the table; the computer side: tests/sc-learning-216-engine.js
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

test('Dash and evoke cost a person the tax too', () => {
  for (const [n, ok] of [[2, false], [3, true]]) {
    const H = table(), i = put(H, 0, 'Zurgo Bellstriker', 'hand');
    put(H, 1, 'Sphere of Resistance');
    lands(H, 'Mountain', n);
    act(H, 0, 'cast', { id: i.id, o: { aw: 0 } });
    expect(H.G.stack.length || names(H, 0).includes('Zurgo Bellstriker') ? 1 : 0).toBe(ok ? 1 : 0);
  }
});

test('Compelling Deterrence: the owner discards only with a Zombie on your side', () => {
  for (const zombie of [false, true]) {
    const H = table(), b = put(H, 1, 'Grizzly Bears');
    put(H, 1, 'Forest', 'hand');
    if (zombie) put(H, 0, 'Walking Corpse');
    cast(H, 'Compelling Deterrence');
    settle(H);
    expect(answer(H, 'tg', { id: b.id })).toBe('');
    for (let n = 0; n < 3; n++) settle(H);
    const q = H.G.players[1], asked = H.G.prompts.filter(x => x.t === 'disc' && x.h === 1).length;
    expect(q.bf.length).toBe(0);
    expect(asked + q.gy.length).toBe(zombie ? 1 : 0);
    expect(H.G.players[0].hand.length).toBe(0);
  }
});

test('Compulsory choices stay hidden: a condition about cards in hand never shows the hand', () => {
  const H = table();
  put(H, 0, 'Lavaborn Muse');
  put(H, 1, 'Craw Wurm', 'hand');
  const before = H.G.players[1].life;
  upkeep(H, 1);
  expect(H.G.players[1].life).toBe(before - 3);
  expect(JSON.stringify(H.view(0))).not.toContain('Craw Wurm');
});

test('Storm Seeker and Tibalt: the damage counts the hand of the player who was chosen', () => {
  const H = table();
  lands(H, 'Forest', 0);
  for (let n = 0; n < 4; n++) put(H, 2, 'Forest', 'hand');
  put(H, 1, 'Forest', 'hand');
  const life = H.G.players.map(p => p.life);
  cast(H, 'Storm Seeker');
  settle(H);
  expect(answer(H, 'tp', { p: 2 })).toBe('');
  expect(H.G.players.map(p => p.life)).toEqual([life[0], life[1], life[2] - 4, life[3]]);
});

test('Radiating Lightning hits the chosen player and only that player\'s creatures', () => {
  const H = table();
  for (const s of [0, 1, 2]) put(H, s, 'Savannah Lions');
  cast(H, 'Radiating Lightning');
  settle(H);
  expect(answer(H, 'tp', { p: 2 })).toBe('');
  for (let n = 0; n < 3; n++) settle(H);
  expect([0, 1, 2].map(s => names(H, s).length)).toEqual([1, 1, 0]);
});

test('Plaguecrafter: a person without a creature picks the card to discard', () => {
  const H = table();
  put(H, 1, 'Grizzly Bears');
  put(H, 2, 'Forest', 'hand');
  put(H, 2, 'Island', 'hand');
  cast(H, 'Plaguecrafter');
  for (let n = 0; n < 4; n++) settle(H);
  expect(H.G.prompts.filter(x => x.t === 'disc').map(x => x.h)).toEqual([2]);
  expect(H.G.prompts.filter(x => x.t === 'sac').map(x => x.h).sort()).toEqual([0, 1]);
});

test('Basandra stops a person in combat', () => {
  const H = table();
  put(H, 1, 'Basandra, Battle Seraph');
  const i = put(H, 0, 'Lightning Bolt', 'hand');
  pool(H);
  Object.assign(H.G, { step: 'declareAttackers', cb: { p: 0, atks: [], bl: {}, s: 0 } });
  act(H, 0, 'cast', { id: i.id, o: {} });
  expect(H.G.stack.length).toBe(0);
  expect(names(H, 0, 'hand')).toEqual(['Lightning Bolt']);
});

test('Federation Field Medic: the mode with a condition can be chosen and then checks it', () => {
  for (const counter of [false, true]) {
    const H = table();
    if (counter) put(H, 0, 'Grizzly Bears', 'bf', { p1: 1 });
    cast(H, 'Federation Field Medic');
    settle(H);
    const t = first(H);
    expect(t).toBeDefined();
    expect(act(H, 0, 'mo', { t: t.id, ids: [1] })).toBe('');
    for (let k = 0; k < 3; k++) settle(H);
    expect(first(H)).toBeUndefined();
    expect(H.G.players[0].hand.length).toBe(counter ? 1 : 0);
  }
});

test('A reduction does not make X bigger or cheaper than its generic part', () => {
  // Blaze is {X}{R}: with Ruby Medallion X=3 costs {2}{R}
  for (const [n, ok] of [[2, false], [3, true]]) {
    const H = table(), i = put(H, 0, 'Blaze', 'hand');
    put(H, 0, 'Ruby Medallion');
    lands(H, 'Mountain', n);
    act(H, 0, 'cast', { id: i.id, o: {}, x: 3, xv: 3 });
    expect(H.G.stack.length).toBe(ok ? 1 : 0);
    if (ok) {
      settle(H);
      const before = H.G.players[2].life;
      expect(answer(H, 'tp', { p: 2 })).toBe('');
      for (let k = 0; k < 3; k++) settle(H);
      expect(H.G.players[2].life).toBe(before - 3);
    }
  }
});

test('Asylum Visitor: "that player" is the one whose upkeep it is, and the draw is yours', () => {
  for (const cards of [0, 1]) {
    const H = table();
    put(H, 0, 'Asylum Visitor');
    if (cards) put(H, 2, 'Forest', 'hand');
    put(H, 1, 'Forest', 'hand');
    const l = H.G.players.map(p => p.life);
    upkeep(H, 2);
    for (let k = 0; k < 3; k++) settle(H);
    expect([H.G.players[0].hand.length, l[0] - H.G.players[0].life]).toEqual(cards ? [0, 0] : [1, 1]);
  }
});
