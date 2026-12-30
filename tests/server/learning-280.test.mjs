// Requests 280 to 285: draw, then discard, Equip for some creatures only, becoming a creature, losing the game, "Then if". A person at the server.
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

test('a land becomes a creature under a Zendikon and comes back to the hand', () => {
  const H = table(), l = put(H, 0, 'Swamp'); put(H, 1, 'Swamp');
  const [, z] = cast(H, 'Corrupted Zendikon', { at: l.id }); calm(H); if (first(H)) answer(H, 'tg', { id: l.id });
  calm(H); expect(names(H, 0)).toContain('Corrupted Zendikon');
  now(H, l).dmg = 3; cast(H, 'Lightning Bolt'); if (first(H)) answer(H, 'tp', { p: 1 }); calm(H);
  expect(names(H, 0, 'hand')).toEqual(['Swamp']); expect(names(H, 0, 'gy')).toContain('Corrupted Zendikon'); expect(z).toBeTruthy();
});
test('Equip Knight {1} takes no Bear', () => {
  const H = table(), s = put(H, 0, 'Steelclaw Lance'), b = put(H, 0, 'Grizzly Bears'), k = put(H, 0, 'Fervent Champion');
  pool0(H, { C: 1 }); const f = 'q1|'; activate(H, s, f);
  if (first(H)) { act(H, 0, 'tg', { t: first(H).id, id: b.id }); calm(H); expect(now(H, s).at).not.toBe(b.id); if (first(H)) answer(H, 'tg', { id: k.id }); }
  calm(H); expect(now(H, s).at).toBe(k.id);
});
test("Relic's Roar: the target is an artifact creature 4/3 until end of turn", () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears'); put(H, 1, 'Mind Stone'); cast(H, "Relic's Roar"); settle(H);
  if (first(H)) answer(H, 'tg', { id: b.id }); calm(H);
  expect(now(H, b).an).toMatch(/^4~3/);
});
test('Door to Nothingness: the chosen player is out, the others go on', () => {
  const H = table(), d = put(H, 0, 'Door to Nothingness'); H.G.players[0].pool = { W: 2, U: 2, B: 2, R: 2, G: 2 };
  activate(H, d, 'aWWUUBBRRGG|Ts'); expect(first(H).f.op).toBe('lsg'); answer(H, 'tp', { p: 2 }); calm(H);
  expect(H.G.players.map(p => !!p.dead)).toEqual([false, false, true, false]); expect(H.G.over).toBeFalsy();
});
test('Vraska +2: sacrifice another permanent, or nothing happens', () => {
  for (const yes of [true, false]) {
    const H = table(), v = walker(H, 'Vraska, Golgari Queen', 4), m = put(H, 0, 'Mind Stone'), life = seat(H).life;
    activate(H, v, 'L+2~|&S!Permanent!1!o'.split('~')[0]); calm(H);
    expect(first(H)).toBeTruthy();
    answer(H, yes ? 'trpay' : 'trdrop', yes ? { g: { S: [m.id] } } : { g: '|&S!Permanent!1!o' }); calm(H);
    expect(seat(H).life - life).toBe(yes ? 1 : 0); expect(size(H, 0, 'hand')).toBe(yes ? 1 : 0);
    expect(names(H, 0)).toEqual(yes ? ['Vraska, Golgari Queen'] : ['Mind Stone', 'Vraska, Golgari Queen']);
  }
});
test('Garruk: a loyalty counter only if an opponent still has more creatures after the token', () => {
  for (const n of [1, 2]) {
    const H = table(), w = walker(H, 'Garruk, Unleashed', 4); for (let j = 0; j < n; j++) put(H, 1, 'Grizzly Bears');
    activate(H, w, 'L-2'); calm(H); calm(H);
    expect(copies(H).length).toBe(1); expect(now(H, w).loy).toBe(n === 1 ? 2 : 3);
  }
});
test('Cursed Recording: the seventh spell deals 20 damage once', () => {
  const H = table(), c = put(H, 0, 'Cursed Recording', 'bf', { ct: { time: 6 } }), life = seat(H).life; seat(H).life = 40;
  cast(H, 'Divination'); calm(H); calm(H);
  expect(seat(H).life).toBe(20); expect(now(H, c).ct?.time || 0).toBe(0); expect(life).toBeGreaterThan(0);
});
test('draw, then discard is one question', () => {
  for (const yes of [true, false]) {
    const H = table(), a = put(H, 0, 'Abomination of Gudul'); put(H, 0, 'Forest', 'hand');
    battle(H, 0, a, 1); settle(H);
    pick(H, 0, yes ? 'Yes' : 'No'); calm(H);
    if (yes) { const P = H.G.prompts[0]; expect(P.h).toBe(0); act(H, 0, 'rulePick', { seq: P.seq, pick: 0 }); calm(H); }
    expect(size(H, 0, 'hand')).toBe(1); expect(size(H, 0, 'gy')).toBe(yes ? 1 : 0);
  }
});
