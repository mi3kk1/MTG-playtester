// Requests 199 and 200: abilities at sorcery speed (equip, loyalty, level up …) and reconfigure, with a person at the table (the computer: tests/sc-learning-199-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN199', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
// tries an ability and says whether the table accepted it
function used(H, i, tr, cmd = 'abil') {
  H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  const before = JSON.stringify([H.G.players[0].pool, get(H, i)?.loy, H.G.stack.length]);
  expect(H.owner()).toBe(0); // it is up to this player, so only the timing can forbid it
  expect(act(H, 0, cmd, { id: i.id, tr, o: {} })).toBe('');
  const done = JSON.stringify([H.G.players[0].pool, get(H, i)?.loy, H.G.stack.length]) !== before || H.G.players[0].tr.length > 0;
  H.G.players[0].tr = [];
  H.G.stack = [];
  return done;
}
const mine = H => Object.assign(H.G, { active: 0, mine: 1, step: 'precombatMain' });
// the stop of seat 0 in the main phase of seat 1: seat 0 may act there
const theirs = H => Object.assign(H.G, { active: 1, mine: 0, step: 'postcombatMain', tasks: [{ t: 'stp', p: 1, k: 5, w: [0] }] });
const tr = (H, i, op) => H.card(i).fx.find(f => f.op === op && f.tr !== 'N').tr;

for (const [k, op, extra] of [['Bonesplitter', 'at'], ['Ajani Goldmane', 'H', { loy: 4 }], ['Brimstone Mage', 'qc'], ['Abzan Falconer', 'P'], ['Alacrian Jaguar', 'sdl']]) {
  test(`199 a person: equip, loyalty, level up, outlast and saddle only in the own main phase (${k})`, () => {
    for (const [when, ok] of [[theirs, false], [mine, true]]) {
      const H = table(), i = put(H, 0, k, 'bf', extra);
      put(H, 0, 'Grizzly Bears');
      when(H);
      expect([k, ok, used(H, i, tr(H, i, op))]).toEqual([k, ok, ok]);
    }
  });
}

test('199 a person: not while a spell waits on the stack', () => {
  const H = table(), i = put(H, 0, 'Bonesplitter');
  put(H, 0, 'Grizzly Bears');
  H.G.players[0].pool = { C: 9 };
  H.G.stack = [{ id: 9999, c: put(H, 1, 'Lightning Bolt', 'gy'), p: 1, fx: [], n: 'Lightning Bolt' }];
  act(H, 0, 'abil', { id: i.id, tr: 'q1|', o: {} });
  expect(H.G.players[0].tr.length).toBe(0);
  expect(H.G.players[0].pool.C).toBe(9);
});

test('199 a person: scavenge and transmute only as a sorcery', () => {
  for (const [k, z, op, cmd] of [['Slitherhead', 'gy', 'P', 'abil'], ['Clutch of the Undercity', 'hand', 'U', 'cycle']]) {
    for (const [when, ok] of [[theirs, false], [mine, true]]) {
      const H = table(), i = put(H, 0, k, z);
      put(H, 0, 'Grizzly Bears');
      when(H);
      H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
      expect(H.owner()).toBe(0);
      expect(act(H, 0, cmd, { id: i.id, tr: tr(H, i, op), o: {} })).toBe('');
      expect([k, H.G.players[0][z].some(x => x.id === i.id)]).toEqual([k, !ok]);
    }
  }
});

test('199 a person: "any time you could cast an instant" lifts the limit, once each turn', () => {
  let H = table(), i = put(H, 0, 'Bonesplitter');
  put(H, 0, 'Grizzly Bears');
  put(H, 0, 'Leonin Shikari');
  theirs(H);
  expect(used(H, i, 'q1|')).toBe(true);

  H = table();
  i = put(H, 0, 'Teferi, Master of Time', 'bf', { loy: 3 });
  const other = put(H, 0, 'Ajani Goldmane', 'bf', { loy: 4 });
  theirs(H);
  expect(used(H, i, 'L+1')).toBe(true);
  expect(used(H, i, 'L+1')).toBe(false);
  expect(used(H, other, 'L+1')).toBe(false);
  H.G.turns++;
  theirs(H);
  expect(used(H, i, 'L+1')).toBe(true);

  for (const [ent, ok] of [[0, false], [3, true]]) {
    H = table();
    i = put(H, 0, 'The Wandering Emperor', 'bf', { loy: 4, ent });
    theirs(H);
    expect(used(H, i, 'L-1')).toBe(ok);
  }
});

test('200 a person: a creature with reconfigure is no creature while attached, and can be unattached', () => {
  const H = table(), i = put(H, 0, 'Komainu Battle Armor'), bear = put(H, 0, 'Grizzly Bears');
  expect(H.card(i).cr).toBeTruthy();
  H.G.players[0].pool = { R: 9, C: 9 };
  act(H, 0, 'abil', { id: i.id, tr: 'q4|', o: {} });
  act(H, 0, 'tg', { t: first(H).id, id: bear.id });
  settle(H);
  expect(get(H, i).at).toBe(bear.id);
  expect(H.card(get(H, i)).cr).toBeFalsy();
  expect(H.card(get(H, i)).t).toContain('Equipment');
  H.G.players[0].pool = { R: 9, C: 9 };
  act(H, 0, 'abil', { id: i.id, tr: 'a4|', o: {} });
  settle(H);
  expect(get(H, i).at ?? null).toBe(null);
  expect(H.card(get(H, i)).cr).toBeTruthy();
});
