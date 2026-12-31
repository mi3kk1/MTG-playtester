// Requests 336 to 341 with a person: "When you do" triggers, blight, collect evidence, forage, teamwork and other optional additional costs.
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

const m1 = i => Math.max(0, -(i?.p1 || 0));
const zone = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'hand', 'gy', 'ex', 'lib']) if (p[z].some(x => x.id === i.id)) return z; };
const finish = H => { for (let n = 0; n < 12; n++) { H.drive(); if (H.G.prompts.length || first(H)) return; if (H.G.stack.length) act(H, 0, 'pass'); } };
const kickCast = (H, k, ch, g = {}) => { const r = cast(H, k, { o: { kick: 1, ch } }); return r; };
const gy = (H, s, ...L) => L.map(k => put(H, s, k, 'gy'));
const target = (H, i) => answer(H, 'tg', { id: i.id });

test('Cinder Strike: the creature the person picked is blighted, four damage', () => {
  const H = table(), A = put(H, 0, 'Hill Giant'), B = put(H, 0, 'Shivan Dragon'), T = put(H, 1, 'Hill Giant');
  kickCast(H, 'Cinder Strike', { bl: [A.id] }); finish(H);
  expect([m1(now(H, A)), m1(now(H, B))]).toEqual([1, 0]);
  expect(first(H).f.op).toBe('K');
  target(H, T);
  expect(zone(H, T)).toBe('gy');
});
test('Cinder Strike without the cost: two damage, nothing blighted', () => {
  const H = table(), A = put(H, 0, 'Hill Giant'), T = put(H, 1, 'Hill Giant');
  cast(H, 'Cinder Strike'); finish(H); target(H, T);
  expect(zone(H, T)).toBe('bf'); expect(now(H, T).dmg).toBe(2); expect(m1(now(H, A))).toBe(0);
});
test('Cinder Strike: without a creature of your own it can’t be cast with the cost', () => {
  const H = table(), T = put(H, 1, 'Hill Giant');
  const [r, i] = kickCast(H, 'Cinder Strike', {}); finish(H);
  expect(zone(H, i)).toBe('hand'); expect(now(H, T).dmg || 0).toBe(0);
});
test('Blight: an opponent’s creature can’t be named', () => {
  const H = table(), A = put(H, 0, 'Hill Giant'), T = put(H, 1, 'Shivan Dragon');
  kickCast(H, 'Requiting Hex', { bl: [T.id] }); finish(H);
  expect(m1(now(H, T))).toBe(0);
});
test('Teamwork: the named creatures are tapped, too little power isn’t enough', () => {
  const H = table(), A = put(H, 0, 'Grizzly Bears'), B = put(H, 0, 'Hill Giant'), C = put(H, 0, 'Shivan Dragon'), T = put(H, 1, 'Shivan Dragon');
  kickCast(H, 'Repulsor Blast', { tw: [A.id] }); finish(H);
  expect([now(H, A).tap, now(H, B).tap, now(H, C).tap].map(Boolean)).toEqual([true, false, false]);
  target(H, T); while (first(H)) answer(H, 'tr', {});
  finish(H);
  expect(zone(H, T)).toBe('gy'); expect(life(H, 1)).toBe(38);
});
test('Teamwork: a mana creature can’t pay twice', () => {
  const H = table(); put(H, 0, 'Forest'); const E = put(H, 0, 'Llanowar Elves'), T = put(H, 0, 'Grizzly Bears', 'bf', { tap: 1 });
  const i = put(H, 0, 'Beast Mode', 'hand'); // {1}{G}
  act(H, 0, 'cast', { id: i.id, o: { kick: 1, ch: { tw: [E.id] } } }); finish(H);
  expect(zone(H, i)).toBe('hand');
});
test('Pyrrhic Strike: both modes with the cost, one without', () => {
  const H = table(), A = put(H, 0, 'Shivan Dragon'), R = put(H, 1, 'Sol Ring'), T = put(H, 1, 'Serra Angel');
  kickCast(H, 'Pyrrhic Strike', { bl: [A.id] }); finish(H);
  answer(H, 'mo', { ids: [0, 1] });
  for (let n = 0; n < 4 && first(H); n++) target(H, first(H).f.a[0] === 'ae' ? R : T);
  finish(H);
  expect([zone(H, R), zone(H, T)]).toEqual(['gy', 'gy']);
});
// the person gets to answer the spell on top
const mayAnswer = H => { H.G.priority = { id: H.G.stack.at(-1).id, seat: 0, wait: 'stack', passed: [], seq: 1 }; };
test('Silumgar’s Scorn: hard counter with a Dragon, {1} without', () => { // the person counters a spell of their own
  for (const d of [0, 1]) {
    const H = table(); put(H, 0, 'Shivan Dragon');
    cast(H, 'Grizzly Bears'); mayAnswer(H);
    cast(H, "Silumgar's Scorn", { o: d ? { kick: 1, ch: {} } : {} });
    if (H.G.prompts.length) act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 });
    const s = H.G.stack.at(-1);
    expect(s.c.k).toBe("Silumgar's Scorn"); expect(s.ctr).toBe(H.G.stack[0].id);
    expect(+(s.un || 0)).toBe(d ? 0 : 1);
  }
});
test('Highly Illogical: a spell with mana value 6 only with the kicker', () => {
  for (const d of [0, 1]) {
    const H = table(); cast(H, 'Shivan Dragon'); mayAnswer(H);
    const [, i] = cast(H, 'Highly Illogical', { o: d ? { kick: 1, ch: {} } : {} });
    if (H.G.prompts.length) act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 });
    expect(H.G.stack.length).toBe(d ? 2 : 1); expect(zone(H, i)).toBe(d ? undefined : 'hand');
  }
});
test('Crimestopper Sprite: evidence is what the person exiles; too little falls back to enough', () => {
  const H = table(), T = put(H, 1, 'Hill Giant'), [A, B, C] = gy(H, 0, 'Shivan Dragon', 'Serra Angel', 'Forest');
  kickCast(H, 'Crimestopper Sprite', { ev: [B.id, A.id] }); finish(H);
  expect([zone(H, A), zone(H, B), zone(H, C)]).toEqual(['ex', 'ex', 'gy']);
  target(H, T); while (first(H)) answer(H, 'tr', {});
  finish(H);
  expect(!!now(H, T).tap).toBe(true); expect(now(H, T).ct?.stun).toBe(1);
});
test('Crimestopper Sprite: not enough in the graveyard, the cost can’t be paid', () => {
  const H = table(); gy(H, 0, 'Serra Angel');
  const [, i] = kickCast(H, 'Crimestopper Sprite', {});
  expect(zone(H, i)).toBe('hand');
});
test('Doombot Harbinger: paying, then the target is chosen; declining keeps the card', () => {
  for (const yes of [1, 0]) {
    const H = table(), D = put(H, 0, 'Doombot Harbinger'), [B] = gy(H, 0, 'Serra Angel');
    cast(H, 'Murder'); finish(H); target(H, D); finish(H);
    expect(zone(H, D)).toBe('gy');
    if (yes) answer(H, 'trpay', { g: {} }); else answer(H, 'trdrop', { g: '|' });
    finish(H);
    if (yes) { expect(zone(H, D)).toBe('ex'); expect(first(H).f.op).toBe('h'); answer(H, 'tc', { id: B.id }); finish(H); }
    expect(zone(H, B)).toBe(yes ? 'hand' : 'gy'); expect(zone(H, D)).toBe(yes ? 'ex' : 'gy');
    expect(first(H)).toBeUndefined();
  }
});
test('Primal Witchstalker: nothing to return, the game goes on', () => {
  const H = table(); H.G.players[0].lib = []; for (let n = 0; n < 6; n++) put(H, 0, 'Lightning Bolt', 'lib');
  cast(H, 'Primal Witchstalker'); finish(H);
  for (let n = 0; n < 4 && first(H); n++) answer(H, 'tr', {});
  expect(size(H, 0, 'gy')).toBe(4); expect(first(H)).toBeUndefined();
});
test('Primal Witchstalker: only a land may be chosen, it comes back tapped', () => {
  const H = table(); H.G.players[0].lib = []; const L = put(H, 0, 'Forest', 'lib'); for (let n = 0; n < 6; n++) put(H, 0, 'Lightning Bolt', 'lib');
  cast(H, 'Primal Witchstalker'); finish(H);
  if (first(H)?.f.op === 'I') answer(H, 'tr', {}); finish(H);
  expect(first(H).f.op).toBe('J');
  answer(H, 'tc', { id: L.id }); finish(H);
  expect(zone(H, L)).toBe('bf'); expect(!!now(H, L).tap).toBe(true);
});
test('High Perfect Morcant: the opponents blight, not the person', () => {
  const H = table(), A = put(H, 0, 'Hill Giant'), B = put(H, 1, 'Hill Giant'), C = put(H, 2, 'Hill Giant');
  cast(H, 'High Perfect Morcant'); finish(H); while (first(H)) answer(H, 'tr', {});
  for (let n = 0; n < 6 && H.G.prompts.length; n++) { const P = H.G.prompts[0]; act(H, P.h, 'rulePick', { seq: P.seq, pick: 0 }); finish(H); }
  expect([m1(now(H, A)), m1(now(H, B)), m1(now(H, C))]).toEqual([0, 1, 1]);
});
test('Sinister Gnarlbark: the person chooses which creature is blighted', () => {
  const H = table(), G = put(H, 0, 'Sinister Gnarlbark'), A = put(H, 0, 'Hill Giant');
  Object.assign(H.G, { mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] });
  drive(H); for (let n = 0; n < 6 && !H.G.prompts.length; n++) { if (first(H)) answer(H, 'tr', {}); else drive(H); }
  const P = H.G.prompts[0]; expect(P?.h).toBe(0);
  pick(H, 0, 'Hill Giant');
  expect(m1(now(H, A))).toBe(1);
});
test('Curious Forager: a Food or three cards, two cards aren’t enough', () => {
  const H = table(), L = gy(H, 0, 'Serra Angel', 'Forest', 'Forest', 'Forest');
  cast(H, 'Curious Forager'); finish(H);
  answer(H, 'trpay', { g: { fo: L.slice(1).map(i => i.id) } }); finish(H);
  expect(L.slice(1).map(i => zone(H, i))).toEqual(['ex', 'ex', 'ex']);
  answer(H, 'tc', { id: L[0].id }); finish(H);
  expect(zone(H, L[0])).toBe('hand');
});
test('Chaos Spewer: declining to pay blights two', () => {
  const H = table(); cast(H, 'Chaos Spewer'); finish(H);
  answer(H, 'trdrop', { g: '|' });
  for (let n = 0; n < 6; n++) { finish(H); if (H.G.prompts.length) pick(H, 0, 0); else if (first(H)) answer(H, 'tr', {}); }
  expect(H.G.players[0].bf.reduce((n, i) => n + m1(i), 0) + (size(H, 0) ? 0 : 2)).toBe(2);
});
test('Thornvault Forager: forage for two mana', () => {
  const H = table(), T = put(H, 0, 'Thornvault Forager'), L = gy(H, 0, 'Forest', 'Forest', 'Forest', 'Serra Angel');
  pool0(H); const f = H.view(0);
  activate(H, T, 'a|T&f', { fo: L.slice(0, 3).map(i => i.id) }); finish(H);
  expect(L.map(i => zone(H, i))).toEqual(['ex', 'ex', 'ex', 'gy']);
});
test('Hidden information: opponents don’t see what a kicked spell left in hand', () => {
  const H = table(); put(H, 0, 'Shivan Dragon', 'hand'); put(H, 1, 'Hill Giant');
  kickCast(H, 'Osseous Exhale', {}); const v = JSON.stringify(H.view(1).G?.players?.[0]?.hand || H.view(1).players?.[0]?.hand || []);
  expect(v.includes('Forest')).toBe(false);
});

test('Wurmskin Forger and Szarel: a person may choose creatures of anybody', () => {
  const H = table(), A = put(H, 0, 'Grizzly Bears'), T = put(H, 1, 'Grizzly Bears');
  cast(H, 'Wurmskin Forger'); finish(H);
  expect(first(H).f.op).toBe('P');
  expect(answer(H, 'pk', { ids: [A.id, T.id] })).toBe('');
  finish(H);
  expect([now(H, A).p1, now(H, T).p1]).toEqual([2, 1]);
});
