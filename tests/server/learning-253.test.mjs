// Requests 253 to 259 with a person at the table; the computer side: tests/sc-learning-253-engine.js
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

test('253 with several opponents a person says whom the new attacker attacks', () => {
  const H = table(), h = put(H, 0, 'Hero of Bladehold'), life = H.G.players.map(p => p.life);
  act(H, 0, 'atk', { A: [{ id: h.id, def: 1 }] }); calm(H);
  const P = H.G.prompts[0];
  expect(P.options).toEqual(['B', 'C', 'D', 'Choose for each one']);
  act(H, 0, 'rulePick', { seq: P.seq, pick: 1 });
  for (let n = 0; n < 6 && H.G.players[1].life === life[1]; n++) { H.drive(); for (const x of [...H.open()]) act(H, x, 'pass'); }
  expect(H.G.players.map((p, k) => life[k] - p.life)).toEqual([0, 3, 2, 0]);
});
test('255 Glimpse of Nature: this turn only; everyone sees the effect', () => {
  const H = table();
  cast(H, 'Glimpse of Nature'); calm(H);
  expect(H.G.players[0].em.length).toBe(1);
  const n = size(H, 0, 'hand');
  cast(H, 'Hill Giant'); calm(H);
  expect(size(H, 0, 'hand')).toBe(n + 1);
  expect((H.view(1).G ?? H.view(1)).players[0].em.length).toBe(1);
  Object.assign(H.G, { mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] });
  for (let n = 0; n < 9 && H.G.active === 0; n++) { H.drive(); for (const x of [...H.open()]) act(H, x, 'pass'); }
  expect(H.G.active).not.toBe(0);
  expect(H.G.players[0].em ?? []).toEqual([]);
});
test('255 the next instant is copied once and the copy may get a new target', () => {
  const H = table(); H.G.players.forEach(p => p.life = 40);
  cast(H, 'Galvanic Iteration'); calm(H);
  cast(H, 'Lightning Strike');
  answer(H, 'tp', { p: 1 }); calm(H);
  for (let k = 0; k < 3 && first(H); k++) { answer(H, 'tp', { p: 2 }); calm(H); }
  expect(H.G.players.map(p => p.life)).toEqual([40, 37, 37, 40]);
  cast(H, 'Lightning Strike'); answer(H, 'tp', { p: 1 }); calm(H);
  expect(H.G.players.map(p => p.life)).toEqual([40, 34, 37, 40]);
});
test('256 a tapped creature of an opponent counts, your own doesn’t', () => {
  const H = table(), a = put(H, 0, "Gideon's Avenger"), x = put(H, 1, 'Hill Giant'), y = put(H, 0, 'Hill Giant');
  for (const c of [x, y]) { cast(H, 'Frost Breath'); act(H, 0, 'pk', { t: first(H).id, ids: [c.id] }); calm(H); }
  expect(now(H, a).p1).toBe(1);
});
test('258 the person chooses: the card in the graveyard, or a search that shuffles, or none', () => {
  for (const way of ['Command Tower', 'Search', 'No card']) {
    const H = table(), P = () => H.G.players[0];
    put(H, 0, 'Command Tower', 'gy');
    const l = put(H, 0, 'Command Tower', 'lib');
    cast(H, 'Tower Winder'); calm(H);
    pick(H, 0, way); calm(H);
    if (way === 'Search') { pick(H, 0, 'Command Tower'); calm(H); }
    expect(names(H, 0, 'hand')).toEqual(way === 'No card' ? [] : ['Command Tower']);
    expect(names(H, 0, 'gy').length).toBe(way === 'Command Tower' ? 0 : 1);
    expect(P().lib.some(i => i.id === l.id)).toBe(way !== 'Search');
  }
});
test('259 Switcheroo: exactly two different creatures, one of each player', () => {
  const H = table(), a = put(H, 0, 'Memnite'), b = put(H, 1, 'Shivan Dragon'), c = put(H, 2, 'Sol Ring'), d = put(H, 1, 'Slippery Bogle');
  cast(H, 'Switcheroo');
  for (const ids of [[b.id], [b.id, b.id], [b.id, c.id], [a.id, d.id], [a.id, b.id, a.id]]) {
    act(H, 0, 'pk', { t: first(H).id, ids });
    expect(first(H).f.op).toBe('swc');
  }
  act(H, 0, 'pk', { t: first(H).id, ids: [b.id, a.id] }); calm(H);
  expect(now(H, b).c).toBe(0); expect(now(H, a).c).toBe(1);
});
test('259 the pair has to fit in either order (Puca’s Mischief), and it is optional', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 1, 'Shivan Dragon'), c = put(H, 1, 'Memnite');
  put(H, 0, "Puca's Mischief");
  upkeep(H, 0);
  act(H, 0, 'pk', { t: first(H).id, ids: [a.id, b.id] });
  expect(first(H).f.op).toBe('swc');
  act(H, 0, 'pk', { t: first(H).id, ids: [c.id, a.id] }); calm(H);
  expect(now(H, c).c).toBe(0); expect(now(H, a).c).toBe(1); expect(now(H, b).c).toBe(1);
  const K = table(); put(K, 0, 'Hill Giant'); put(K, 1, 'Memnite'); put(K, 0, "Puca's Mischief");
  upkeep(K, 0); act(K, 0, 'trdrop', { t: first(K).id }); calm(K);
  expect(names(K, 1)).toEqual(['Memnite']);
});
test('259 Gilded Drake: exchanged, or sacrificed without a target, also when skipped', () => {
  let H = table(), b = put(H, 1, 'Shivan Dragon');
  let [, d] = cast(H, 'Gilded Drake'); calm(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [b.id], one: true }); calm(H);
  expect(now(H, b).c).toBe(0); expect(now(H, d).c).toBe(1);
  for (const n of ['pk', 'trdrop']) {
    H = table(); b = put(H, 1, 'Shivan Dragon');
    [, d] = cast(H, 'Gilded Drake'); calm(H);
    act(H, 0, n, { t: first(H).id, ids: [] }); calm(H);
    expect(now(H, b).c).toBe(1); expect(names(H, 0, 'gy')).toEqual(['Gilded Drake']);
  }
  H = table(); cast(H, 'Gilded Drake'); calm(H);
  expect(names(H, 0, 'gy')).toEqual(['Gilded Drake']);
});
test('259 Avarice Totem: the target is chosen when it is activated; without the Totem nothing changes sides', () => {
  for (const gone of [false, true]) {
    const H = table(), t = put(H, 0, 'Avarice Totem'), b = put(H, 1, 'Shivan Dragon');
    pool(H); act(H, 0, 'abil', { id: t.id, tr: 'a5|' });
    act(H, 0, 'tg', { t: first(H).id, id: b.id });
    if (gone) { const P = H.G.players[0]; P.gy.push(P.bf.splice(P.bf.findIndex(i => i.id === t.id), 1)[0]); }
    calm(H);
    expect(now(H, b).c).toBe(gone ? 1 : 0);
  }
});
