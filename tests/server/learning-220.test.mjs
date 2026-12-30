// Requests 220 to 222 with a person at the table; the computer side: tests/sc-learning-220-engine.js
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

test('Mordor on the March: the player picks the graveyard card, it is exiled and copied', () => {
  const H = table(), a = put(H, 0, 'Serra Angel', 'gy');
  put(H, 0, 'Hill Giant', 'gy');
  cast(H, 'Mordor on the March');
  calm(H);
  const t = first(H);
  expect(t).toBeDefined();
  act(H, 0, 'tg', { t: t.id, id: a.id });
  act(H, 0, 'pk', { t: t.id, ids: [a.id] });
  calm(H);
  expect(copies(H).length).toBe(1);
  expect(copies(H)[0].eot).toBe('x');
  expect(names(H, 0, 'ex')).toContain('Serra Angel');
  expect(names(H, 0, 'gy')).toContain('Hill Giant');
});

test('Hate Mirage: a person picks up to two creatures of opponents, never their own', () => {
  for (const n of [0, 1, 2]) {
    const H = table(), L = [put(H, 1, 'Serra Angel'), put(H, 2, 'Hill Giant')], own = put(H, 0, 'Grizzly Bears');
    cast(H, 'Hate Mirage');
    settle(H);
    const t = first(H);
    act(H, 0, 'pk', { t: t.id, ids: [own.id] });
    calm(H);
    expect(copies(H).length).toBe(0);
    act(H, 0, 'pk', { t: t.id, ids: L.slice(0, n).map(i => i.id) });
    calm(H);
    expect(copies(H).length).toBe(n);
    expect(copies(H).every(i => i.eot === 'x')).toBe(true);
    expect(first(H)).toBeUndefined();
  }
});

test('Ember Island Production: one mode with its own copy', () => {
  const H = table(), a = put(H, 0, 'Serra Angel');
  put(H, 1, 'Hill Giant');
  cast(H, 'Ember Island Production');
  settle(H);
  act(H, 0, 'mo', { t: first(H).id, ids: [0] });
  settle(H);
  if (first(H)) act(H, 0, 'tg', { t: first(H).id, id: a.id });
  calm(H);
  expect(copies(H).length).toBe(1);
  expect(copies(H)[0]).toMatchObject({ bp: 4, bq: 4 });
});

test('Applied Geometry: the copy is a 0/0 with six counters', () => {
  const H = table(), r = put(H, 0, 'Sol Ring');
  put(H, 0, 'Hill Giant');
  cast(H, 'Applied Geometry');
  settle(H);
  answer(H, 'tg', { id: r.id });
  calm(H);
  expect(copies(H).length).toBe(1);
  expect(copies(H)[0].p1).toBe(6);
});

test('Nightmare Shepherd: the player may decline; then the card stays in the graveyard', () => {
  for (const yes of [true, false]) {
    const H = table(), b = put(H, 0, 'Serra Angel');
    put(H, 0, 'Nightmare Shepherd');
    put(H, 0, 'Swamp');
    act(H, 0, 'mv', { id: b.id, z: 'gy' });
    if (H.G.players[0].bf.some(i => i.id === b.id)) {
      cast(H, 'Murder');
      settle(H);
      answer(H, 'tg', { id: b.id });
    }
    calm(H);
    const t = first(H);
    expect(t).toBeDefined();
    act(H, 0, yes ? 'trpay' : 'trdrop', { t: t.id, g: yes ? {} : '|' });
    calm(H);
    expect(copies(H).length).toBe(yes ? 1 : 0);
    expect(names(H, 0, 'ex').includes('Serra Angel')).toBe(yes);
    expect(names(H, 0, 'gy').includes('Serra Angel')).toBe(!yes);
  }
});

test('Cleaver Skaab: "another" is never the Skaab itself; two copies of what was sacrificed', () => {
  for (const who of ['itself', 'other']) {
    const H = table(), c = put(H, 0, 'Cleaver Skaab'), z = put(H, 0, 'Gravedigger');
    pool(H);
    const tr = 'a3|T&S!Zombie!1!o';
    act(H, 0, 'abil', { id: c.id, tr, g: { S: [who === 'itself' ? c.id : z.id] } });
    calm(H);
    expect(names(H, 0, 'gy')).toEqual(['Gravedigger']);
    expect(names(H, 0)).toContain('Cleaver Skaab');
    expect(copies(H).length).toBe(2);
  }
});

test('Waste Not: every discarded card has its own effect, the discard is not repeated', () => {
  const H = table();
  put(H, 0, 'Waste Not');
  for (const k of ['Forest', 'Hill Giant', 'Sol Ring']) put(H, 1, k, 'hand');
  H.G.players[1].lib = H.G.players[1].lib ?? [];
  const life = H.G.players[0].hand.length;
  cast(H, "Mind Twist", { x: 3, xv: 3 });
  settle(H);
  if (first(H)) answer(H, 'tp', { p: 1 });
  calm(H);
  expect(H.G.players[1].hand.length).toBe(0);
  expect(copies(H).length).toBe(1);
  expect(H.G.players[0].hand.length).toBe(life + 1);
});

test('Emerge: offered per creature, paid once, the creature is gone', () => {
  const H = table(), d = put(H, 0, 'Elder Deep-Fiend', 'hand'), a = put(H, 0, 'Serra Angel');
  put(H, 0, 'Llanowar Elves');
  lands(H, 'Island', 2);
  // the list starts with the highest mana value: Serra Angel leaves {U}{U}, Llanowar Elves {4}{U}{U}
  act(H, 0, 'cast', { id: d.id, o: { aw: 1 } });
  expect(names(H, 0, 'hand')).toEqual(['Elder Deep-Fiend']);
  act(H, 0, 'cast', { id: d.id, o: { aw: 0 } });
  settle(H);
  expect(names(H, 0, 'gy')).toEqual(['Serra Angel']);
  expect(H.G.players[0].bf.filter(i => i.k === 'Island' && i.tap).length).toBe(2);
  expect(names(H, 0).includes('Llanowar Elves')).toBe(true);
  void a;
});

test('Emerge in the normal way costs the printed mana', () => {
  const H = table(), d = put(H, 0, 'Wretched Gryff', 'hand');
  put(H, 0, 'Serra Angel');
  lands(H, 'Island', 6);
  act(H, 0, 'cast', { id: d.id, o: {} });
  expect(H.G.stack.length).toBe(0);
  lands(H, 'Island', 1);
  act(H, 0, 'cast', { id: d.id, o: {} });
  settle(H);
  expect(names(H, 0)).toContain('Serra Angel');
  expect(names(H, 0, 'hand')).not.toContain('Wretched Gryff');
});

test('Recoil on a stolen permanent: the owner discards, not the player who had it', () => {
  const H = table(), s = put(H, 1, 'Serra Angel');
  s.o = 2;
  put(H, 1, 'Forest', 'hand');
  cast(H, 'Recoil');
  settle(H);
  answer(H, 'tg', { id: s.id });
  calm(H);
  const asked = H.G.prompts.filter(x => x.t === 'disc').map(x => x.h);
  expect(H.G.players[1].hand.length).toBe(1);
  expect(asked.includes(1)).toBe(false);
  expect(asked.includes(2) || H.G.players[2].gy.length === 1).toBe(true);
});

test('A graveyard card that is not offered is refused: another player\'s, or the wrong kind', () => {
  for (const [spell, wrong, right] of [['Resurrection', 'Craw Wurm', 'Hill Giant'], ['Raise Dead', 'Craw Wurm', 'Hill Giant']]) {
    const H = table(), foreign = put(H, 1, wrong, 'gy'), bolt = put(H, 0, 'Lightning Bolt', 'gy'), mine = put(H, 0, right, 'gy');
    put(H, 0, 'Grizzly Bears', 'gy');
    cast(H, spell);
    settle(H);
    for (const i of [foreign, bolt]) {
      for (const [n, a] of [['tg', { id: i.id }], ['pk', { ids: [i.id] }]]) {
        act(H, 0, n, { t: first(H).id, ...a });
        settle(H);
        expect(first(H)).toBeDefined();
      }
    }
    act(H, 0, 'tg', { t: first(H).id, id: mine.id });
    for (let k = 0; k < 4; k++) settle(H);
    expect(H.G.players[0][spell === 'Resurrection' ? 'bf' : 'hand'].map(i => i.k)).toContain(right);
    expect(H.G.players[1].gy.length).toBe(1);
  }
});
