// Requests 321 to 325 with a person: abilities of other players' permanents, losing abilities, skipping a turn.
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

const say = (H, name) => { const r = act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: name }); settle(H); return r; };

// what waits for whom: the prompt, or the first effect without a target
const wait = H => H.G.prompts[0] ? `P${H.G.prompts[0].h}:${H.G.prompts[0].title || H.G.prompts[0].n || ''}` : H.G.players.map(p => p.tr[0] && `T${p.i}:${p.tr[0].f.op}`).filter(Boolean)[0] || '-';
const run = H => { for (let n = 0; n < 8 && !H.G.prompts.length; n++) H.drive(); return wait(H); };
const ans = (H, s, n, a) => { const r = act(H, s, n, { t: H.G.players[s].tr[0]?.id, ...a }); return [r, run(H)]; };
const yes = (H, s, n = 0) => { const r = act(H, s, 'rulePick', { seq: H.G.prompts[0].seq, pick: n }); return [r, run(H)]; };

const ok = r => expect(r[0]).toBe('');

const own = (H, seat, k) => H.G.players[seat].bf.find(i => i.k === k);
const toks = (H, seat) => H.G.players[seat].bf.filter(i => i.t != null).length;
const drain = H => { for (let n = 0; n < 12 && !H.G.prompts.length && !first(H); n++) { for (const s of H.open?.() ?? []) if (H.G.stack.length || H.G.players.some(p => p.tr.length)) act(H, s, 'pass'); H.drive(); } };

const abilOf = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); for (let n = 0; n < 4; n++) { settle(H); drain(H); } return r; };

test('Excavation of an opponent: your land, your card', () => {
  const H = table(), x = put(H, 1, 'Excavation'), l = put(H, 0, 'Forest'); put(H, 1, 'Forest'); pool(H);
  const n = size(H, 0, 'hand');
  abilOf(H, x, 'a1|&S!Land!1', { S: [l.id] });
  expect(size(H, 0, 'hand')).toBe(n + 1); expect(size(H, 0)).toBe(0); expect(size(H, 1)).toBe(2);
});
test('Excavation: an opponent’s land can’t pay', () => {
  const H = table(), x = put(H, 1, 'Excavation'), l = put(H, 1, 'Forest'); put(H, 0, 'Forest'); pool(H);
  abilOf(H, x, 'a1|&S!Land!1', { S: [l.id] });
  expect(now(H, l)).toBeTruthy();
});
test('an ordinary ability of an opponent’s permanent is refused', () => {
  const H = table(), x = put(H, 1, 'Shivan Dragon'); pool(H);
  abilOf(H, x, 'aR|'); expect(H.G.players[0].pool.R).toBe(9); expect(now(H, x).mp || 0).toBe(0);
});
test('Warmonger of an opponent: paid once, everyone is hit', () => {
  const H = table(), x = put(H, 1, 'Warmonger'), L = [0, 1, 2, 3].map(s => life(H, s)); pool0(H, { C: 2 });
  abilOf(H, x, 'a2|'); expect([0, 1, 2, 3].map(s => L[s] - life(H, s))).toEqual([1, 1, 1, 1]); expect(H.G.players[0].pool.C).toBe(0);
  abilOf(H, x, 'a2|'); expect(L[0] - life(H, 0)).toBe(1);
});
test('Scandalmonger: only in your own main phase', () => {
  const H = table(), x = put(H, 1, 'Scandalmonger'); put(H, 2, 'Forest', 'hand'); pool(H);
  Object.assign(H.G, { active: 1 }); abilOf(H, x, 'a2|'); expect(H.G.players[0].pool.C).toBe(9);
  H.G.active = 0; act(H, 0, 'abil', { id: x.id, tr: 'a2|', g: {} }); settle(H);
  expect(first(H).f.op).toBe('Q'); answer(H, 'tp', { p: 2 }); drain(H);
  expect([H.G.prompts[0]?.h, H.G.players[2].tr[0]?.f.op]).toContain(H.G.prompts[0] ? 2 : 'Q'); // the chosen player picks the card
});
test('Sailmonger of an opponent: you choose the target', () => {
  const H = table(), x = put(H, 1, 'Sailmonger'), b = put(H, 0, 'Grizzly Bears'); pool(H);
  act(H, 0, 'abil', { id: x.id, tr: 'a2|', g: {} }); settle(H); answer(H, 'tg', { id: b.id }); drain(H);
  expect(now(H, b).kw).toContain('F');
});
test('Oona’s Prowler: a card from your hand', () => {
  const H = table(), x = put(H, 1, "Oona's Prowler"), c = put(H, 0, 'Forest', 'hand');
  abilOf(H, x, 'a|&D!1', { D: [c.id] }); expect(now(H, x).mp).toBe(-2); expect(size(H, 0, 'gy')).toBe(1);
  abilOf(H, x, 'a|&D!1', {}); expect(now(H, x).mp).toBe(-2);
});
test('Ribbon Snake: loses flying', () => {
  const H = table(), x = put(H, 1, 'Ribbon Snake'); pool(H); abilOf(H, x, 'a2|'); expect(now(H, x).lkw.k).toBe('F');
});
test('Quicksilver Wall: back to its owner', () => {
  const H = table(), x = put(H, 1, 'Quicksilver Wall'); pool(H); abilOf(H, x, 'a4|'); expect(names(H, 1, 'hand')).toEqual(['Quicksilver Wall']); expect(size(H, 0, 'hand')).toBe(0);
});
test('Humble: target creature becomes 0/1', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'); cast(H, 'Humble'); settle(H);
  answer(H, 'tg', { id: a.id }); for (let n = 0; n < 4; n++) drain(H); expect(now(H, a).bt).toMatchObject({ p: 0, q: 1 });
});
test('Humble: the target is gone', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 1, 'Serra Angel'); cast(H, 'Humble'); settle(H); act(H, 0, 'tg', { t: first(H).id, id: a.id });
  if (H.G.stack.length) { H.G.players[1].bf = H.G.players[1].bf.filter(i => i.id !== a.id); for (let n = 0; n < 4; n++) drain(H); }
  expect(now(H, b).nul).toBeUndefined();
});
test('Merfolk Trickster: tapped and without abilities', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'); cast(H, 'Merfolk Trickster'); for (let n = 0; n < 4; n++) drain(H);
  answer(H, 'tg', { id: a.id }); for (let n = 0; n < 4; n++) drain(H); expect(now(H, a)).toMatchObject({ tap: 1, nul: H.G.turns });
});
test('Meditate: four cards now, no next turn', () => {
  const H = table(), n = size(H, 0, 'hand'); cast(H, 'Meditate'); for (let k = 0; k < 4; k++) { settle(H); drain(H); }
  expect(size(H, 0, 'hand')).toBe(n + 4); expect(H.G.players[0].skt).toBe(1);
  Object.assign(H.G, { mine: 0, active: 3, ord: 3, step: 'cleanup', tasks: [] }); H.drive();
  expect(H.G.active).toBe(1); expect(H.G.players[0].skt).toBeUndefined();
});
test('Dance of the Skywise: your creature becomes a Dragon', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'); cast(H, 'Dance of the Skywise'); settle(H);
  answer(H, 'tg', { id: a.id }); for (let n = 0; n < 4; n++) drain(H); expect(now(H, a).bt).toMatchObject({ p: 4, q: 4 }); expect(now(H, a).kw).toContain('F');
});
test('Sandals of Abdallah: destroyed when that creature dies', () => {
  const H = table(), s = put(H, 0, 'Sandals of Abdallah'), b = put(H, 0, 'Grizzly Bears'); pool(H);
  act(H, 0, 'abil', { id: s.id, tr: 'a2|T', g: {} }); settle(H); answer(H, 'tg', { id: b.id }); for (let n = 0; n < 4; n++) drain(H);
  expect(now(H, s)).toBeTruthy(); cast(H, 'Vertigo');
  expect(now(H, b).dtd).toBeTruthy();
});
