// Requests 275 to 279: snow mana, what casting and activating costs, "cast this spell only if", day and night. A person at the server.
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

test('{S} is paid with a snow land, not with other mana from the pool', () => {
  const H = table(), f = put(H, 0, 'Faceless Haven'); lands(H, 'Snow-Covered Forest', 1); lands(H, 'Forest', 3); H.G.players[0].pool = { G: 5 };
  activate(H, f, 'aSSS|'); expect(H.G.players[0].bf.filter(i => i.tap).length).toBe(0); // the Haven itself is snow too: two of three
  const K = table(), h = put(K, 0, 'Faceless Haven'); lands(K, 'Snow-Covered Forest', 3); lands(K, 'Forest', 3);
  activate(K, h, 'aSSS|'); calm(K);
  expect(K.G.players[0].bf.filter(i => i.tap && i.k === 'Snow-Covered Forest').length).toBe(3);
  expect(K.G.players[0].bf.filter(i => i.tap && i.k === 'Forest').length).toBe(0);
});
test('Boseiju, Who Endures costs one less from the hand for each legendary creature', () => {
  const H = table(), b = put(H, 0, 'Boseiju, Who Endures', 'hand'), a = put(H, 1, 'Mind Stone'); lands(H, 'Forest', 1);
  act(H, 0, 'cycle', { id: b.id, tr: 'y1G|' }); settle(H);
  expect(H.G.players[0].hand.length).toBe(1); // {1}{G} and only one land
  put(H, 0, 'Isamaru, Hound of Konda');
  act(H, 0, 'cycle', { id: b.id, tr: 'y1G|' }); settle(H);
  if (first(H)) answer(H, 'tg', { id: a.id });
  calm(H); expect(H.G.players[1].gy.map(i => i.k)).toContain('Mind Stone');
  expect(H.G.players[0].gy.map(i => i.k)).toContain('Boseiju, Who Endures');
});
test('Training Grounds and Power Artifact lower what a person pays, but not below one', () => {
  const H = table(), m = put(H, 0, 'Azure Mage'); put(H, 0, 'Training Grounds'); lands(H, 'Island', 2);
  activate(H, m, 'a3U|'); calm(H); expect(H.G.players[0].hand.length).toBe(1);
  expect(H.G.players[0].bf.filter(i => i.k === 'Island' && i.tap).length).toBe(2);
  put(H, 0, 'Training Grounds'); lands(H, 'Island', 1);
  activate(H, m, 'a3U|'); calm(H); expect(H.G.players[0].hand.length).toBe(2);
});
test('Mystical Dispute pays the lower price only for the blue spell', () => {
  const on = (H, k) => { const g = H.G, c = { k, o: 1, c: 1, id: g.nid++, objectId: g.nid++ }; g.stack.push({ id: g.nid++, p: 1, c, fx: [], ok: true }); return g.stack.at(-1); };
  const respond = H => { H.G.active = 1; H.G.priority = { id: H.G.stack.at(-1).id, seat: 0, wait: 'stack', passed: [], seq: 1 }; };
  const table1 = islands => { const H = table(); lands(H, 'Island', islands); return [H, put(H, 0, 'Mystical Dispute', 'hand')]; };
  const dispute = (H, d) => act(H, 0, 'cast', { id: d.id, o: {} });
  let [H, d] = table1(1); on(H, 'Hill Giant'); respond(H); dispute(H, d); expect(H.G.stack.length).toBe(1);
  [H, d] = table1(1); const low = on(H, 'Air Elemental'); on(H, 'Hill Giant'); respond(H); dispute(H, d);
  expect(H.G.stack.length).toBe(3); expect(H.G.stack.at(-1).ctr).toBe(low.id); // the only one that can be paid for
  [H, d] = table1(3); on(H, 'Air Elemental'); const top = on(H, 'Hill Giant'); respond(H); dispute(H, d);
  expect(H.G.prompts.length).toBe(1); pick(H, 0, H.view(0).prompts[0].optionTargets.findIndex(t => t?.stackId === top.id));
  expect(H.G.players[0].bf.filter(i => i.tap).length).toBe(3);
});
test('Cloud Key: a person chooses the type, and only those spells get cheaper', () => {
  const H = table(); cast(H, 'Cloud Key'); calm(H);
  pick(H, 0, 'Sorcery'); calm(H); pool0(H, { U: 2 });
  const g = put(H, 0, 'Hill Giant', 'hand'), d = put(H, 0, 'Divination', 'hand');
  act(H, 0, 'cast', { id: g.id, o: {} }); expect(H.G.players[0].hand.length).toBe(2);
  act(H, 0, 'cast', { id: d.id, o: {} }); calm(H); expect(H.G.players[0].gy.map(i => i.k)).toContain('Divination');
});
test('Edgewalker: a person pays only the generic part of a Cleric', () => {
  const H = table(); put(H, 0, 'Edgewalker'); lands(H, 'Forest', 2); const c = put(H, 0, 'Venerable Monk', 'hand');
  act(H, 0, 'cast', { id: c.id, o: {} }); calm(H); expect(names(H, 0)).toContain('Venerable Monk');
});
test('Rakdos can be cast only after an opponent lost life', () => {
  const H = table(), r = put(H, 0, 'Rakdos, Lord of Riots', 'hand'); pool(H);
  act(H, 0, 'cast', { id: r.id, o: {} }); expect(H.G.players[0].hand.length).toBe(1);
  H.G.players[2].lost = 1; act(H, 0, 'cast', { id: r.id, o: {} }); calm(H); expect(names(H, 0)).toContain('Rakdos, Lord of Riots');
});
test('Rowan: spells of these colors cost less until the turn ends', () => {
  const H = table(), w = put(H, 0, 'Rowan, Scion of War'); H.G.players[0].lost = 3;
  activate(H, w, 'a|T'); calm(H); lands(H, 'Mountain', 2);
  const a = put(H, 0, 'Hill Giant', 'hand'), b = put(H, 0, 'Hill Giant', 'hand'), c = put(H, 0, 'Grizzly Bears', 'hand');
  act(H, 0, 'cast', { id: a.id, o: {} }); calm(H); act(H, 0, 'cast', { id: b.id, o: {} }); calm(H);
  expect(count(H, 0, 'Hill Giant')).toBe(2); act(H, 0, 'cast', { id: c.id, o: {} }); expect(H.G.players[0].hand.length).toBe(1);
});
test('The Celestus: night falls, life and an optional card', () => {
  const H = table(), c = put(H, 0, 'The Celestus'); H.G.dn = 'day'; const life = H.G.players[0].life; pool(H);
  activate(H, c, 'a3|T'); drive(H); expect(H.G.dn).toBe('night');
  for (let n = 0; n < 4 && first(H); n++) answer(H, 'trdrop', { g: '|' });
  calm(H); expect(H.G.players[0].life).toBe(life + 1); expect(H.G.players[0].hand.length).toBe(0);
});
test('Component Collector: a person taps or untaps a nonland permanent', () => {
  const H = table(); put(H, 0, 'Component Collector'); const c = put(H, 0, 'The Celestus'), m = put(H, 1, 'Mind Stone'); H.G.dn = 'day'; pool(H);
  activate(H, c, 'a3|T'); drive(H);
  let n = 0; while (first(H) && n++ < 6) { const f = first(H).f; if (f?.op === 'tou' || JSON.stringify(first(H)).includes('"tou"')) { answer(H, 'tg', { id: m.id }); if (H.G.prompts.length) pick(H, 0, 0); } else answer(H, 'trdrop', { g: '|' }); }
  calm(H); expect(now(H, m).tap).toBeTruthy();
});
test('The Ur-Dragon in the command zone lowers the price of a Dragon in the hand', () => {
  const H = table(); put(H, 0, 'The Ur-Dragon', 'cmd', { cmd: 1 }); const d = put(H, 0, 'Shivan Dragon', 'hand'); lands(H, 'Mountain', 5);
  act(H, 0, 'cast', { id: d.id, o: {} }); calm(H); expect(names(H, 0)).toContain('Shivan Dragon');
});
test('a land that animates itself pays with the other lands first', () => {
  const H = table(), m = put(H, 0, 'Mutavault'); lands(H, 'Forest', 1);
  activate(H, m, 'a1|'); calm(H); expect(now(H, m).tap).toBeFalsy(); expect(H.G.players[0].bf.filter(i => i.tap).length).toBe(1);
  const K = table(), n = put(K, 0, 'Mutavault'); activate(K, n, 'a1|'); calm(K); expect(now(K, n).tap).toBeTruthy();
});
test('cascade can\'t cast Serra Avenger in the first three turns', () => {
  for (const [turn, there] of [[1, false], [4, true]]) {
    const H = table(); H.G.players[0].tno = turn;
    H.G.players[0].lib = []; put(H, 0, 'Serra Avenger', 'lib'); put(H, 0, 'Forest', 'lib');
    const e = put(H, 0, 'Bloodbraid Elf', 'hand'); pool(H); act(H, 0, 'cast', { id: e.id, o: {} }); calm(H);
    expect(H.G.prompts[0]?.t === 'rulePick').toBe(there); if (there) { act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 }); calm(H); }
    expect(names(H, 0)).toContain('Bloodbraid Elf'); expect(names(H, 0).includes('Serra Avenger')).toBe(there);
  }
});
