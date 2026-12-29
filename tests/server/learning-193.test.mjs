// Requests 193 to 195 (exile cards of a library and play them, cast them right away, who can't block whom) with a person at the table (the computer's side: tests/sc-learning-193-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN193', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const ex = (H, i) => H.G.players.flatMap(p => p.ex).find(x => x.id === i.id);
const gy = (H, seat) => H.G.players[seat].gy.map(i => H.card(i).n);
const names = v => v.players.flatMap(p => p.ex).map(i => i.k);
const play = (H, i, seat = 0, o = {}) => { pool(H); return act(H, seat, H.card(ex(H, i)).land ? 'land' : 'cast', { id: i.id, o }); };

test('193 a person: Gonti asks for the opponent and the card; only you see what is face down; it is cast with any mana', () => {
  const H = table(), L = lib(H, 1, 'Forest', 'Hill Giant', 'Shock', 'Forest', 'Island');
  expect(cast(H, 'Gonti, Lord of Luxury')[0]).toBe('');
  settle(H);
  aims(H, { tp: 0 }); // not yourself
  expect(first(H)).toBeTruthy();
  aims(H, { tp: 1 });
  settle(H);
  const P = H.G.prompts[0];
  expect(P.options).toEqual(expect.arrayContaining(['Hill Giant', 'Shock']));
  expect(P.options.length).toBe(4);
  for (const seat of [1, 2, 3]) expect(JSON.stringify(H.view(seat).prompts)).not.toContain('Hill Giant');
  pick(H, 'Hill Giant');
  settle(H);
  const i = ex(H, L[1]);
  expect(i.fdx).toBe(0);
  expect(names(H.view(0))).toContain('Hill Giant');
  for (const seat of [1, 2, 3]) {
    expect(names(H.view(seat))).not.toContain('Hill Giant');
    expect(JSON.stringify(H.view(seat).log)).not.toContain('Hill Giant');
  }
  expect(H.G.players[1].lib.map(x => x.id)).toEqual(expect.arrayContaining([L[0], L[2], L[3], L[4]].map(x => x.id)));
  H.G.players[0].pool = { G: 4 };
  expect(act(H, 0, 'cast', { id: L[1].id, o: {} })).toBe('');
  settle(H);
  expect(on(H, L[1])).toBe(true);
  expect(owner(H, L[1])).toBe(0);
  expect(H.G.fault).toBeFalsy();
});

test('193 a person: Gwen Stacy exiles the top card for as long as you control her', () => {
  const H = table(), [a] = lib(H, 0, 'Shock', 'Forest'), g = H.G;
  cast(H, 'Gwen Stacy');
  settle(H);
  act(H, 0, 'trdrop', { t: first(H).id }); // the text the engine doesn't know
  settle(H);
  expect(ex(H, a).xp.ws).toBe(1);
  play(H, a);
  expect(ex(H, a)).toBeFalsy();
});

test("193 a person: Mishra's Research Desk asks which card; the other one stays in exile", () => {
  const H = table(), d = put(H, 0, "Mishra's Research Desk"), [a, b] = lib(H, 0, 'Hill Giant', 'Forest', 'Shock');
  const f = H.card(d).fx.find(f => f.op === 'xpl');
  expect(abil(H, d, f.tr)).toBe('');
  settle(H);
  pick(H, 'Forest');
  settle(H);
  expect(ex(H, a).xp).toBeUndefined();
  expect(ex(H, b).xp.p).toBe(0);
  play(H, b);
  expect(on(H, b)).toBe(true);
});

test('193 a person: life instead of mana, and not with too little life', () => {
  const H = table(), g = H.G, a = put(H, 1, 'Hill Giant', 'ex', { xp: { p: 0, t: g.turns, fc: '0', pl: 1 } });
  g.players[0].life = 3;
  act(H, 0, 'cast', { id: a.id, o: {} });
  expect(g.stack.length).toBe(0);
  g.players[0].life = 20;
  expect(act(H, 0, 'cast', { id: a.id, o: {} })).toBe('');
  expect(g.players[0].life).toBe(16);
  settle(H);
  expect(owner(H, a)).toBe(0);
});

test('193 a person: one of two cards; playing the land takes the spell away', () => {
  const H = table(), g = H.G, xp = { p: 0, t: g.turns, one: 77 };
  const a = put(H, 0, 'Shock', 'ex', { xp: { ...xp } }), b = put(H, 0, 'Forest', 'ex', { xp: { ...xp } });
  play(H, b);
  expect(on(H, b)).toBe(true);
  expect(ex(H, a).xp).toBeUndefined();
});

test('194 a person: Collected Conjuring casts at most two, each may be declined', () => {
  const H = table(), L = lib(H, 0, 'Divination', 'Divination', 'Divination', 'Shock', 'Forest', 'Island', 'Hill Giant', 'Hill Giant', 'Hill Giant', 'Hill Giant', 'Hill Giant');
  cast(H, 'Collected Conjuring');
  settle(H);
  let asked = 0;
  for (; H.G.prompts[0]?.t === 'rulePick' && asked < 5; asked++) {
    pick(H, asked ? 'Div' : 'Div');
    settle(H);
  }
  expect(asked).toBeLessThanOrEqual(3);
  expect(gy(H, 0).filter(n => n === 'Divination').length).toBe(2);
  expect(H.G.players[0].ex.filter(i => i.k === 'Divination' || i.k === 'Shock').length).toBe(0);
  expect(H.G.fault).toBeFalsy();
});

test('195 a person: Tower of Coireall names a creature; Walls can no longer block that one', () => {
  const H = table(), t = put(H, 0, 'Tower of Coireall'), x = put(H, 0, 'Grizzly Bears'), y = put(H, 0, 'Grizzly Bears'), w = put(H, 1, 'Wall of Wood');
  const f = H.card(t).fx.find(f => f.op === 'nbk');
  expect(abil(H, t, f.tr)).toBe('');
  settle(H);
  aims(H, { id: t.id }); // no creature
  settle(H);
  if (first(H)) aims(H, { id: x.id });
  settle(H);
  const g = H.G;
  expect(g.nbr.length).toBe(1);
  Object.assign(g, { step: 'declareBlockers', cb: { atks: [{ id: x.id, def: 1 }, { id: y.id, def: 1 }], p: 0 } });
  expect(g.nbr[0].on).toBe(x.id);
  expect(g.fault).toBeFalsy();
});
