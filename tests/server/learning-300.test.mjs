// Requests 300 to 308: soulbond, copies of abilities, cards that cost something to enter, Scroll Rack, Sylvan Library, Citadel, imprint. A person at the server.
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
};
const count = (H, seat, n) => H.G.players[seat].bf.filter(i => H.view(seat) && (i.k === n || H.E?.card?.(i).n === n)).length;
const size = (H, seat, z = 'bf') => H.G.players[seat][z].length;
const pool0 = (H, p) => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };
const activate = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); settle(H); return r; };
const drive = H => { for (let n = 0; n < 6 && !H.G.prompts.length && !first(H); n++) H.drive(); };

// an opponent's turn, and seat 0 may respond
const theirs = H => { Object.assign(H.G, { active: 1, mine: 0, step: 'postcombatMain', tasks: [{ t: 'stp', p: 1, k: 5, w: [0] }] }); H.drive(); };

const seat = (H, n = 0) => H.G.players[n];
const walker = (H, k, n) => put(H, 0, k, 'bf', { loy: n });

const loyalty = (H, i, tr, g = {}) => activate(H, i, tr, g);
const top = (H, s, k) => { const i = put(H, s, k, 'lib'); const L = seat(H, s).lib; L.unshift(L.pop()); return i; };
const life = (H, s) => seat(H, s).life;

const dbg = H => JSON.stringify([H.G.prompts[0], first(H)?.f, H.G.stack.map(s => s.c.k)]);
const pw = (H, i) => { const c = H.view(0); return c && now(H, i)?.p1 || 0; };

test('soulbond asks for a partner and may be declined', () => {
  const H = table();
  const a = put(H, 0, 'Hill Giant');
  put(H, 0, 'Grizzly Bears');
  const [, w] = cast(H, 'Wolfir Silverheart');
  settle(H); drive(H);
  pick(H, 0, 'Hill Giant');
  drive(H);
  expect(now(H, a).sb.id).toBe(w.id);
  expect(now(H, w).sb.id).toBe(a.id);
  const [, b] = cast(H, 'Silverblade Paladin');
  settle(H); drive(H);
  pick(H, 0, 'No pair');
  drive(H);
  expect(now(H, b).sb).toBeUndefined();
  cast(H, 'Hill Giant');
  settle(H); drive(H);
  expect(H.G.prompts[0].title).toContain('Silverblade'); // Wolfir Silverheart is already paired
  pick(H, 0, 'Hill Giant');
  drive(H);
  expect(now(H, b).sb).toBeDefined();
});

test('Rings of Brighthearth: pay for a copy with a new target, or not', () => {
  const H = table();
  put(H, 0, 'Rings of Brighthearth');
  const i = put(H, 0, 'Prodigal Sorcerer');
  pool(H);
  activate(H, i, 'a|T');
  const L = H.G.players.map(p => p.life);
  for (let n = 0; n < 8 && (first(H) || H.G.prompts.length); n++) {
    const f = first(H);
    if (f.f.pay || f.f.op === 'cab') act(H, 0, 'trpay', { t: f.id, g: {} });
    else act(H, 0, 'tp', { t: f.id, p: n ? 1 : 2 });
    settle(H);
  }
  calm(H);
  expect(H.G.players.reduce((a, p, k) => a + L[k] - p.life, 0)).toBe(2);
});

test('Mox Diamond: a person chooses the land or lets it go', () => {
  for (const land of [true, false]) {
    const H = table();
    put(H, 0, 'Forest', 'hand'); put(H, 0, 'Swamp', 'hand');
    const [, m] = cast(H, 'Mox Diamond');
    drive(H);
    pick(H, 0, land ? 'Swamp' : 'Put Mox Diamond');
    drive(H);
    expect(names(H, 0).includes('Mox Diamond')).toBe(land);
    expect(names(H, 0, 'hand').length).toBe(land ? 1 : 2);
    expect(names(H, 0, 'gy')).toEqual([land ? 'Swamp' : 'Mox Diamond']);
  }
});

test('Lotus Vale: two untapped lands of your choice', () => {
  const H = table();
  put(H, 0, 'Forest'); put(H, 0, 'Swamp'); put(H, 0, 'Island'); put(H, 0, 'Plains', 'bf', { tap: 1 });
  const v = put(H, 0, 'Lotus Vale', 'hand');
  act(H, 0, 'land', { id: v.id });
  drive(H);
  expect(H.G.prompts[0].options).not.toContain('Plains');
  pick(H, 0, 'Swamp');
  pick(H, 0, 'Island');
  drive(H);
  expect(names(H, 0)).toEqual(['Forest', 'Lotus Vale', 'Plains']);
});

test('Scroll Rack: order, and opponents learn nothing', () => {
  const H = table();
  const s = put(H, 0, 'Scroll Rack');
  put(H, 0, 'Forest', 'hand'); put(H, 0, 'Swamp', 'hand'); put(H, 0, 'Hill Giant', 'hand');
  top(H, 0, 'Island'); top(H, 0, 'Serra Angel');
  const n = seat(H).lib.length;
  pool(H);
  activate(H, s, 'a1|T');
  drive(H);
  expect(JSON.stringify(H.view(1))).not.toContain('Hill Giant');
  pick(H, 0, 'Swamp');
  pick(H, 0, 'Forest');
  pick(H, 0, 'Done');
  drive(H);
  expect(names(H, 0, 'hand')).toEqual(['Hill Giant', 'Island', 'Serra Angel']);
  expect(seat(H).lib.slice(0, 2).map(i => i.k)).toEqual(['Swamp', 'Forest']);
  expect(seat(H).lib.length).toBe(n);
  expect(JSON.stringify(H.view(1))).not.toContain('Serra Angel');
});

test('Sylvan Library: one card back, 4 life for the other', () => {
  const H = table();
  put(H, 0, 'Sylvan Library');
  put(H, 0, 'Hill Giant', 'hand');
  top(H, 0, 'Island'); top(H, 0, 'Serra Angel'); top(H, 0, 'Forest');
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p: 0 }] });
  for (let n = 0; n < 12 && !H.G.prompts.length; n++) { H.drive(); if (H.open?.()) act(H, 0, 'pass'); }
  const l = life(H, 0);
  pick(H, 0, 'Draw two');
  expect(H.G.prompts[0].options).not.toContain('Hill Giant');
  pick(H, 0, 'Island');
  pick(H, 0, 'Serra Angel');
  pick(H, 0, 'Put it');
  pick(H, 0, 'Pay 4');
  drive(H);
  expect(life(H, 0)).toBe(l - 4);
  expect(seat(H).lib[0].k).toBe('Island');
  expect(names(H, 0, 'hand')).toContain('Serra Angel');
});

test("Bolas's Citadel: life instead of mana, lands for free", () => {
  const H = table();
  put(H, 0, "Bolas's Citadel");
  const a = top(H, 0, 'Serra Angel');
  pool0(H, {});
  const l = life(H, 0);
  act(H, 0, 'cast', { id: a.id, o: {} });
  settle(H); calm(H);
  expect(names(H, 0)).toContain('Serra Angel');
  expect(life(H, 0)).toBe(l - 5);
  const f = top(H, 0, 'Forest');
  act(H, 0, 'land', { id: f.id });
  calm(H);
  expect(names(H, 0)).toContain('Forest');
  expect(life(H, 0)).toBe(l - 5);
  seat(H).life = 4;
  const b = top(H, 0, 'Serra Angel');
  act(H, 0, 'cast', { id: b.id, o: {} });
  calm(H);
  expect(names(H, 0).filter(k => k === 'Serra Angel').length).toBe(1);
});

test('Isochron Scepter: exile an instant, then cast copies', () => {
  const H = table();
  put(H, 0, 'Lightning Bolt', 'hand'); put(H, 0, 'Giant Growth', 'hand'); put(H, 0, 'Serra Angel', 'hand');
  const [, s] = cast(H, 'Isochron Scepter');
  settle(H); drive(H);
  expect(H.G.prompts[0].options.length).toBe(3);
  pick(H, 0, 'Lightning Bolt');
  drive(H);
  pool(H);
  activate(H, now(H, s), 'a2|T');
  drive(H);
  pick(H, 0, 'Cast');
  drive(H);
  const l = life(H, 1);
  if (first(H)) answer(H, 'tp', { p: 1 });
  calm(H);
  expect(life(H, 1)).toBe(l - 3);
  expect(seat(H).ex.map(i => i.k)).toEqual(['Lightning Bolt']);
});

test('Six: retrace costs a land card and only works in your own turn', () => {
  const H = table();
  put(H, 0, 'Six');
  const a = put(H, 0, 'Hill Giant', 'gy');
  const f = put(H, 0, 'Forest', 'hand');
  pool(H);
  act(H, 0, 'gyc', { id: a.id, g: { D: [f.id] } });
  settle(H); calm(H);
  expect(names(H, 0)).toContain('Hill Giant');
  expect(names(H, 0, 'gy')).toEqual(['Forest']);
});

test('Ugin: up to seven permanent cards from the hand', () => {
  const H = table();
  const u = put(H, 0, 'Ugin, the Spirit Dragon', 'bf', { loy: 10 });
  const L = ['Hill Giant', 'Forest', 'Lightning Bolt'].map(k => put(H, 0, k, 'hand'));
  loyalty(H, u, 'L-10');
  for (let n = 0; n < 5 && first(H)?.f.op !== 'pa'; n++) settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [L[0].id, L[1].id] });
  calm(H);
  expect(names(H, 0)).toContain('Hill Giant');
  expect(names(H, 0)).toContain('Forest');
  expect(names(H, 0, 'hand')).toContain('Lightning Bolt');
});

test('Strionic Resonator: a person copies a waiting trigger and chooses both targets', () => {
  const H = table();
  const r = put(H, 0, 'Strionic Resonator');
  lands(H, 'Island', 2);
  const a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears');
  cast(H, 'Flametongue Kavu');
  calm(H);
  expect(first(H).f.op).toBe('K');
  pool(H);
  activate(H, r, 'a2|T');
  for (let n = 0; n < 4 && first(H)?.f.op === 'cab'; n++) { act(H, 0, 'tr', { t: first(H).id }); calm(H); }
  expect(seat(H).tr.filter(t => t.n === 'Flametongue Kavu').length).toBe(2);
  answer(H, 'tg', { id: a.id });
  calm(H);
  answer(H, 'tg', { id: b.id });
  calm(H);
  expect(names(H, 1)).not.toContain('Hill Giant');
  expect(names(H, 1)).not.toContain('Grizzly Bears');
  expect(names(H, 0)).toContain('Flametongue Kavu');
});

test('Strionic Resonator does not copy a waiting activated ability', () => {
  const H = table();
  const r = put(H, 0, 'Strionic Resonator'), s = put(H, 0, 'Prodigal Sorcerer');
  pool(H);
  activate(H, s, 'a|T');
  const n = seat(H).tr.length;
  expect(n).toBe(1);
  activate(H, r, 'a2|T');
  for (let k = 0; k < 4 && first(H)?.f.op === 'cab'; k++) { act(H, 0, 'tr', { t: first(H).id }); calm(H); }
  expect(seat(H).tr.length).toBe(1);
});

test('embalm counts as activating an ability, casting does not', () => {
  const H = table();
  put(H, 0, 'Burning-Tree Shaman');
  const g = put(H, 0, 'Sacred Cat', 'gy');
  pool(H);
  const l = life(H, 0);
  act(H, 0, 'abil', { id: g.id, tr: 'gW|E' });
  calm(H);
  expect(names(H, 0)).toContain('Sacred Cat');
  expect(life(H, 0)).toBe(l - 1);
  cast(H, 'Hill Giant');
  calm(H);
  expect(life(H, 0)).toBe(l - 1);
});

test('a granted ability with the same cost is an ability of its own', () => {
  const H = table(), c = walker(H, 'Chandra Nalaar', 4);
  cast(H, "Elspeth's Talent"); settle(H); answer(H, 'tg', { id: c.id }); calm(H);
  loyalty(H, c, 'L+1z'); calm(H);
  expect(now(H, c).loy).toBe(5); expect(size(H, 0)).toBe(5); // three Soldiers, and Chandra's own +1 did nothing
  expect(life(H, 1)).toBe(40);
  loyalty(H, c, 'L+1'); calm(H);
  expect(now(H, c).loy).toBe(5); // one loyalty ability each turn
  const h = put(H, 0, 'Prodigal Sorcerer'); cast(H, 'Stern Mentor'); drive(H); pick(H, 0, 'Prodigal');
  activate(H, h, 'a|T');
  expect(H.G.players[0].tr.map(t => t.f.op)).toEqual(['K']);
  answer(H, 'tp', { p: 1 }); calm(H);
  delete now(H, h).tap;
  activate(H, h, 'a|T|2');
  expect(H.G.players[0].tr.map(t => t.f.op)).toEqual(['I']);
});
test('equipping is an activated ability: opponents see it, and a copy may go to another creature', () => {
  const H = table(), e = put(H, 0, 'Bonesplitter'), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears');
  put(H, 1, 'Harsh Mentor'); put(H, 0, 'Kurkesh, Onakke Ancient'); pool(H);
  const l = life(H, 0);
  activate(H, e, 'q1|');
  answer(H, 'tg', { id: a.id });
  expect(first(H).f.op).toBe('cab');
  answer(H, 'trpay', { g: {} }); answer(H, 'tg', { id: b.id }); calm(H);
  expect(now(H, e).at).toBe(b.id); expect(life(H, 0)).toBe(l - 2);
});
test('Scientist Supreme copies a waiting ability only once each turn', () => {
  const H = table(), s = put(H, 0, 'Scientist Supreme of A.I.M.'), r = put(H, 0, 'Rod of Ruin'), tr = 'a|p2?my&o1'.split('?')[0]; pool(H);
  const l = life(H, 0);
  activate(H, r, 'a3|T'); activate(H, s, tr);
  expect(H.G.players[0].tr.length).toBe(2); expect(life(H, 0)).toBe(l - 2);
  activate(H, s, tr);
  expect(H.G.prompts.length).toBe(0); expect(H.G.players[0].tr.length).toBe(2); expect(life(H, 0)).toBe(l - 2);
});
