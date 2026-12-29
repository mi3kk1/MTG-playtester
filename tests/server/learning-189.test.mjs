// Requests 189 to 192 (control over many permanents, giving them away, token copies, exile until a card, the legend rule) with a person at the table (the computer's side: tests/sc-learning-189-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN189', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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

test('189 a person: Donate needs a player and a permanent of yours; everything stays legal', () => {
  const H = table(), x = put(H, 0, 'Hill Giant'), y = put(H, 1, 'Grizzly Bears');
  expect(cast(H, 'Donate')[0]).toBe('');
  settle(H);
  aims(H, { tp: 2 });
  expect(first(H)).toBeTruthy();
  aims(H, { id: y.id }); // not yours
  settle(H);
  expect(owner(H, y)).toBe(1);
  if (first(H)) aims(H, { id: x.id });
  settle(H);
  expect(owner(H, x)).toBe(2);
  expect(H.G.fault).toBeFalsy();
});

test('189 a person: Harmless Offering cannot go to yourself; the permanent gone in response changes nothing', () => {
  const H = table(), x = put(H, 0, 'Hill Giant');
  cast(H, 'Harmless Offering');
  settle(H);
  aims(H, { tp: 0 });
  settle(H);
  expect(first(H)?.f.op).toBe('ply');
  aims(H, { tp: 1 });
  aims(H, { id: x.id });
  H.G.players[0].bf = [];
  settle(H);
  expect(H.G.players[1].bf.length).toBe(0);
  expect(H.G.fault).toBeFalsy();
});

test('189 a person: Reins of Power swaps with the chosen opponent', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 2, 'Hill Giant'), c = put(H, 1, 'Hill Giant');
  cast(H, 'Reins of Power');
  settle(H);
  aims(H, { tp: 2 });
  settle(H);
  expect([a, b, c].map(i => owner(H, i))).toEqual([2, 0, 1]);
});

test('189 a person: Wishclaw Talisman asks which opponent gets it', () => {
  const H = table(), w = put(H, 0, 'Wishclaw Talisman', 'bf', { qc: 3 });
  const f = H.card(w).fx.find(f => f.op === 'dnt');
  expect(f.a).toEqual(['S', 'o']);
  expect(abil(H, w, f.tr)).toBe('');
  settle(H);
  expect(first(H).f.op).toBe('U');
  act(H, 0, 'trdrop', { t: first(H).id }); // nothing taken from the library
  settle(H);
  if (first(H)) act(H, 0, 'tr', { t: first(H).id });
  settle(H);
  pick(H, 'D');
  settle(H);
  expect(owner(H, w)).toBe(3);
  expect(H.G.fault).toBeFalsy();
});

test('190 a person: the copy of another target, not of the card itself; a gone target makes no copy', () => {
  const H = table(), d = put(H, 0, 'Chrome Dome'), x = put(H, 0, 'Sol Ring');
  const tr = H.card(d).fx.find(f => f.op === 'cp').tr;
  expect(abil(H, d, tr)).toBe('');
  settle(H);
  aims(H, { id: d.id });
  settle(H);
  expect(tokens(H)).toBe(0);
  aims(H, { id: x.id });
  settle(H);
  expect(tokens(H)).toBe(1);
  expect(H.G.players[0].bf.filter(i => H.card(i).n === 'Sol Ring').length).toBe(2);
  abil(H, d, tr);
  settle(H);
  if (first(H)) aims(H, { id: x.id });
  H.G.players[0].bf = H.G.players[0].bf.filter(i => i.id !== x.id);
  settle(H);
  expect(tokens(H)).toBe(1);
});

test('190 a person: paying for Flameshadow Conjuring copies the creature that entered', () => {
  const H = table();
  put(H, 0, 'Flameshadow Conjuring');
  cast(H, 'Grizzly Bears');
  settle(H);
  expect(first(H)?.f.op).toBe('cp');
  pool(H);
  expect(act(H, 0, 'trpay', { t: first(H).id })).toBe('');
  settle(H);
  if (first(H)) act(H, 0, 'tr', { t: first(H).id });
  settle(H);
  expect(H.G.players[0].bf.filter(i => H.card(i).n === 'Grizzly Bears').length).toBe(2);
});

test('191 a person: yes casts the card, no puts everything on the bottom', () => {
  for (const yes of [true, false]) {
    const H = table();
    lib(H, 0, 'Forest', 'Grizzly Bears', 'Hill Giant');
    const t = put(H, 0, 'Treasure Keeper');
    put(H, 0, 'Mountain');
    cast(H, 'Wrath of God');
    settle(H);
    expect(on(H, t)).toBe(false);
    if (first(H)?.f.op === 'xfc') act(H, 0, 'tr', { t: first(H).id });
    settle(H);
    pick(H, yes ? 'Yes' : 'No');
    settle(H);
    const p = H.G.players[0];
    expect(p.bf.some(i => i.k === 'Grizzly Bears')).toBe(yes);
    expect(p.lib.length).toBe(yes ? 2 : 3);
    expect(p.lib[0].k).toBe('Hill Giant');
    expect(p.ex.length).toBe(0);
    expect(H.G.fault).toBeFalsy();
  }
});

test('191 a person: a spell with a target is aimed after saying yes', () => {
  const H = table(), v = put(H, 1, 'Grizzly Bears');
  lib(H, 1, 'Forest', 'Lightning Bolt', 'Forest');
  const w = put(H, 0, 'Chaos Wand');
  expect(abil(H, w, 'a4|T')).toBe('');
  settle(H);
  aims(H, { tp: 1 });
  settle(H);
  pick(H, 'Yes');
  settle(H);
  aims(H, { id: v.id });
  settle(H);
  expect(on(H, v)).toBe(false);
  expect(H.G.players[1].gy.map(i => i.k).sort()).toEqual(['Grizzly Bears', 'Lightning Bolt']);
  expect(H.G.players[1].lib.length).toBe(2);
});

test('191 a person: Stolen Goods lets you cast the card later this turn for nothing', () => {
  const H = table();
  lib(H, 1, 'Craw Wurm', 'Forest');
  cast(H, 'Stolen Goods');
  settle(H);
  aims(H, { tp: 1 });
  settle(H);
  const i = H.G.players[1].ex[0];
  expect(i.k).toBe('Craw Wurm');
  H.G.players[0].pool = {};
  expect(act(H, 0, 'cast', { id: i.id, o: {} })).toBe('');
  settle(H);
  expect(H.G.players[0].bf.some(x => x.k === 'Craw Wurm' && x.o === 1)).toBe(true);
});

test('192 a person: no question about two legends with Mirror Gallery', () => {
  const H = table();
  put(H, 0, 'Mirror Gallery');
  put(H, 0, 'Isamaru, Hound of Konda');
  cast(H, 'Isamaru, Hound of Konda');
  settle(H);
  expect(H.G.prompts.length).toBe(0);
  expect(H.G.players[0].bf.filter(i => i.k === 'Isamaru, Hound of Konda').length).toBe(2);
});
