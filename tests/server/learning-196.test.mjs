// Requests 196 to 198 (coin flips and clashes, looking at the top cards of a library, coming back from the graveyard) with a person at the table (the computer: tests/sc-learning-196-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

// the next coin flips, 1 = won; without a list chance decides
const chance = Math.random;
let coins = null;
Math.random = () => coins?.length ? (coins.shift() ? 0.9 : 0.1) : chance();

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN196', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const tokens = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.tk || i.t != null).length;
const owner = (H, i) => H.G.players.find(p => p.bf.some(x => x.id === i.id))?.i;
const lib = (H, seat, ...L) => { H.G.players[seat].lib = []; return L.map(k => put(H, seat, k, 'lib')); };
const seen = (H, seat) => JSON.stringify(H.view(seat));
const settleAll = H => { for (let n = 0; n < 8; n++) H.drive(); };

test('196 a person: a won flip runs the winning branch, a lost one the other', () => {
  for (const [L, foe, me] of [[[1], 1, 0], [[0], 0, 1]]) {
    const H = table(), i = put(H, 0, 'Goblin Archaeologist'), x = put(H, 1, 'Sol Ring');
    coins = null;
    expect(abil(H, i, 'aR|T')).toBe('');
    settle(H);
    expect(H.G.cx?.won).toBeUndefined();
    aims(H, { id: x.id });
    expect(H.G.stack.length).toBe(1);
    coins = [...L];
    settleAll(H);
    coins = null;
    expect(on(H, x)).toBe(!foe);
    expect(on(H, i)).toBe(!me);
  }
});

test("196 a person: with Krark's Thumb they choose which coin counts, once", () => {
  const H = table();
  put(H, 0, "Krark's Thumb");
  const i = put(H, 0, 'Tavern Swindler');
  expect(abil(H, i, 'a|Tp3')).toBe('');
  coins = [0, 1];
  settle(H);
  pick(H, 'Won');
  coins = null;
  settleAll(H);
  expect(life(H)[0]).toBe(43);
});

test('196 a person: a clash lets every player of it put their own card back, nobody else sees a prompt', () => {
  const H = table();
  lib(H, 0, 'Hill Giant', 'Forest', 'Forest');
  for (const s of [1, 2, 3]) lib(H, s, 'Forest', 'Shock', 'Shock');
  const x = put(H, 2, 'Grizzly Bears');
  const [r] = cast(H, 'Lash Out');
  expect(r).toBe('');
  settle(H);
  aims(H, { id: x.id });
  settle(H);
  pick(H, 'C');
  H.drive();
  pick(H, 'Bottom');
  H.drive();
  expect(H.G.prompts[0]?.h).toBe(2);
  const P = H.G.prompts[0];
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: 0 })).not.toBe('');
  expect(act(H, 2, 'rulePick', { seq: P.seq, pick: 0 })).toBe('');
  settleAll(H);
  expect(on(H, x)).toBe(false);
  expect(life(H)).toEqual([40, 40, 37, 40]);
  expect(H.G.players[0].lib.at(-1).k).toBe('Hill Giant');
});

test('196 a person: Release the Ants goes back to the hand after a won clash, else to the graveyard', () => {
  for (const [k, z] of [['Hill Giant', 'hand'], ['Forest', 'gy']]) {
    const H = table();
    lib(H, 0, k, 'Forest');
    for (const s of [1, 2, 3]) { lib(H, s, 'Forest', 'Forest'); H.G.players[s].ai = true; }
    const [, i] = cast(H, 'Release the Ants');
    settle(H);
    aims(H, { tp: 1 });
    settle(H);
    pick(H, 'B');
    H.drive();
    pick(H, 'Top');
    settleAll(H);
    expect(H.G.players[0][z].some(x => x.id === i.id)).toBe(true);
  }
});

test('197 a person: Portent shows the three cards to them alone, they order them and may shuffle', () => {
  const H = table();
  lib(H, 1, 'Hill Giant', 'Shivan Dragon', 'Shock', 'Divination');
  expect(cast(H, 'Portent')[0]).toBe('');
  settle(H);
  aims(H, { tp: 1 });
  settle(H);
  expect(seen(H, 0)).toContain('Shivan Dragon');
  for (const s of [1, 2, 3]) expect(seen(H, s)).not.toContain('Shivan Dragon');
  pick(H, 'Shock');
  H.drive();
  pick(H, 'Shivan');
  H.drive();
  pick(H, 'Keep');
  settleAll(H);
  expect(H.G.players[1].lib.map(i => i.k)).toEqual(['Shock', 'Shivan Dragon', 'Hill Giant', 'Divination']);
  for (const s of [1, 2, 3]) expect(seen(H, s)).not.toContain('Shivan Dragon');
});

test("197 a person: Mishra's Bauble shows one card, only to them", () => {
  const H = table(), i = put(H, 0, "Mishra's Bauble");
  lib(H, 2, 'Shivan Dragon', 'Shock');
  expect(abil(H, i, 'a|Ts')).toBe('');
  settle(H);
  aims(H, { tp: 2 });
  settle(H);
  expect(seen(H, 0)).toContain('Shivan Dragon');
  for (const s of [1, 2, 3]) expect(seen(H, s)).not.toContain('Shivan Dragon');
  pick(H, 'Continue');
  settleAll(H);
  expect(H.G.players[2].lib[0].k).toBe('Shivan Dragon');
  expect(seen(H, 0)).not.toContain('Shivan Dragon');
});

test('197 a person: Risen Reef, a land may be kept in the hand; another card goes there without a choice and stays secret', () => {
  const H = table(), r = put(H, 0, 'Risen Reef');
  const [a, b] = lib(H, 0, 'Forest', 'Shivan Dragon', 'Shock');
  H.G.players[0].hand = [];
  cast(H, 'Air Elemental');
  settle(H);
  pick(H, 'Into your hand');
  settleAll(H);
  expect(H.G.players[0].hand.some(i => i.id === a.id)).toBe(true);
  cast(H, 'Air Elemental');
  settle(H);
  pick(H, 'Continue');
  settleAll(H);
  expect(H.G.players[0].hand.some(i => i.id === b.id)).toBe(true);
  for (const s of [1, 2, 3]) expect(seen(H, s)).not.toContain('Shivan Dragon');
  expect(on(H, r)).toBe(true);
});

test('198 a person: Dragon Breath comes back only when they say yes, attached without another choice', () => {
  for (const yes of [true, false]) {
    const H = table(), a = put(H, 0, 'Dragon Breath', 'gy');
    cast(H, 'Shivan Dragon');
    settle(H);
    expect(first(H)?.f.op).toBe('bre');
    expect(act(H, 0, yes ? 'trpay' : 'trdrop', { t: first(H).id })).toBe('');
    settleAll(H);
    expect(on(H, a)).toBe(yes);
    expect(H.G.players[0].tr.length).toBe(0);
    if (yes) expect(get(H, a).at).toBe(H.G.players[0].bf.find(i => i.k === 'Shivan Dragon').id);
  }
});

test('review R58: a channel that works only as a sorcery', () => {
  const H = table(), i = put(H, 0, 'Ghost-Lit Stalker', 'hand');
  const channel = () => { pool(H); act(H, 0, 'cycle', { id: i.id, tr: 'y5BB|', o: {} }); };
  H.G.active = 1; // somebody else's turn
  channel();
  expect(H.G.players[0].hand.length).toBe(1);
  H.G.active = 0;
  channel();
  expect(H.G.players[0].hand.length).toBe(0);
});
