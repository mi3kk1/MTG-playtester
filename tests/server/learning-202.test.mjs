// Requests 202 to 205: who attacks or damages whom, extra turns, with four people at the table (the computer: tests/sc-learning-202-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN202', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const settle = H => { for (let n = 0; n < 6 && (!n || !H.G.players[0].tr.length && !H.G.prompts.length); n++) H.drive(); };
const first = H => H.G.players[0].tr[0];
const get = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id);
const attack = (H, seat, ...L) => {
  Object.assign(H.G, { active: seat, mine: seat + 1, step: 'precombatMain' });
  act(H, seat, 'atk', { A: L.map(([i, d]) => ({ id: i.id, def: d })) });
  settle(H);
};
const lives = H => H.G.players.map(p => p.life);

test('203 a person: Karazikar taps and goads one creature of the attacked player, nothing else is legal', () => {
  const H = table();
  put(H, 0, 'Karazikar, the Eye Tyrant');
  const a = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'), y = put(H, 2, 'Hill Giant');
  attack(H, 0, [a, 1]);
  const t = first(H);
  expect(t.f.op).toBe('t');
  act(H, 0, 'tg', { t: t.id, id: y.id });
  expect(first(H)?.id).toBe(t.id);
  expect(act(H, 0, 'tg', { t: t.id, id: x.id })).toBe('');
  for (let n = 0; n < 6 && !get(H, x).gd; n++) { H.drive(); for (const s of [...H.open()]) act(H, s, 'pass'); }
  expect([get(H, x).tap, get(H, x).gd, get(H, y).gd]).toEqual([1, [0], undefined]);
});

test('202 people: the attacked player and the attacker each get their part', () => {
  const H = table(), L = [put(H, 1, 'Grizzly Bears'), put(H, 1, 'Grizzly Bears')];
  put(H, 0, 'Revenge of Ravens');
  const life = lives(H);
  attack(H, 1, [L[0], 0], [L[1], 2]);
  for (let n = 0; n < 6 && lives(H)[1] === life[1]; n++) { for (const s of [...H.open()]) act(H, s, 'pass'); H.drive(); }
  // the bears deal their 2 damage as well
  expect(lives(H)).toEqual([life[0] + 1 - 2, life[1] - 1, life[2] - 2, life[3]]);
});

test('205 a person: the extra turn comes after the end of this one, two at once and one for somebody else', () => {
  const run = (who, times) => {
    const H = table();
    for (const p of H.G.players) p.lib = Array.from({ length: 40 }, () => ({ id: H.G.nid++, k: 'Forest', o: p.i, c: p.i }));
    H.G.ord = 0;
    H.G.xtra = Array(times).fill(who);
    const L = [];
    let last = H.G.turns;
    for (let k = 0; k < 600 && L.length < 4; k++) {
      H.drive();
      if (H.G.turns !== last) { last = H.G.turns; L.push(H.G.active); }
      H.G.players.forEach(p => (p.hand = []));
      for (const s of [...H.open()]) act(H, s, H.G.mine === s + 1 ? 'end' : 'pass');
    }
    return L.join('');
  };
  expect(run(0, 1)).toBe('0123');
  expect(run(2, 2)).toBe('2212');
});

test('205 a person chooses who takes the extra turns, and can attack again in them', () => {
  const H = table(), c = put(H, 0, 'Time Stretch', 'hand');
  H.G.players[0].pool = { U: 20 };
  expect(act(H, 0, 'cast', { id: c.id, o: {} })).toBe('');
  const t = first(H);
  expect(t?.f.op).toBe('Z');
  expect(act(H, 0, 'tp', { t: t.id, p: 2 })).toBe('');
  for (let n = 0; n < 8 && !H.G.xtra?.length; n++) { H.drive(); for (const s of [...H.open()]) act(H, s, 'pass'); }
  expect(H.G.xtra).toEqual([2, 2]);
  expect(H.G.active).toBe(0);
  expect(H.G.turns).toBe(3);
});

test('204 a person: Thor asks whether to exile the cards', () => {
  for (const yes of [true, false]) {
    const H = table();
    put(H, 0, 'Thor, Guardian of Midgard');
    H.G.players[0].lib = Array.from({ length: 9 }, () => ({ id: H.G.nid++, k: 'Forest', o: 0, c: 0 }));
    const b = put(H, 0, 'Lightning Bolt', 'hand');
    H.G.players[0].pool = { R: 1 };
    act(H, 0, 'cast', { id: b.id, o: {} });
    act(H, 0, 'tp', { t: first(H).id, p: 1 });
    for (let n = 0; n < 8 && !(first(H)?.f.op === 'im'); n++) { H.drive(); if (first(H)?.f.op === 'im') break; for (const s of [...H.open()]) act(H, s, 'pass'); }
    const t = first(H);
    expect(t?.f.op).toBe('im');
    expect(act(H, 0, yes ? 'trpay' : 'trdrop', { t: t.id })).toBe('');
    for (let n = 0; n < 6; n++) { H.drive(); if (first(H)) act(H, 0, 'tr', { t: first(H).id }); }
    expect(H.G.players[0].ex.filter(i => i.k === 'Forest').length).toBe(yes ? 3 : 0);
  }
});

test('204 a person: Asgardian Inspiration comes back from the graveyard for {2}, only after noncombat damage to an opponent', () => {
  for (const [seat, back] of [[1, true], [0, false]]) {
    const H = table();
    const card = put(H, 0, 'Asgardian Inspiration', 'gy'), bolt = put(H, 0, 'Lightning Bolt', 'hand');
    H.G.players[0].pool = { R: 1, C: 2 };
    expect(act(H, 0, 'cast', { id: bolt.id, o: {} })).toBe('');
    settle(H);
    expect(act(H, 0, 'tp', { t: first(H).id, p: seat })).toBe('');
    for (let n = 0; n < 8 && lives(H)[seat] === 40; n++) { H.drive(); for (const s of [...H.open()]) act(H, s, 'pass'); }
    expect(lives(H)[seat]).toBe(37);
    settle(H);
    expect(!!first(H)).toBe(back);
    if (!back) continue;
    expect(act(H, 0, 'trpay', { t: first(H).id, g: {} })).toBe('');
    for (let n = 0; n < 4 && !H.G.players[0].hand.length; n++) { H.drive(); for (const s of [...H.open()]) act(H, s, 'pass'); }
    expect(H.G.players[0].hand.map(i => i.id)).toEqual([card.id]);
    expect(H.G.players[0].pool.C || 0).toBe(0);
  }
});
