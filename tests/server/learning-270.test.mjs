// Requests 270 to 273 with a person at the table; the computer side: tests/sc-learning-270-engine.js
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

const strike = (H, L) => act(H, 0, 'atk', { A: L });
const until = H => { upkeep(H, 0); calm(H); };

test('270 the tax is asked for the player or the planeswalker the card names, and paid once', () => {
  for (const [k, walker, cost] of [['Ghostly Prison', false, 2], ['Ghostly Prison', true, 0], ['Baird, Steward of Argive', true, 1], ['Onakke Oathkeeper', false, 0], ['Onakke Oathkeeper', true, 1]]) {
    const H = table(), a = put(H, 0, 'Hill Giant'); put(H, 1, k);
    const w = put(H, 1, 'Sorin, Solemn Visitor', 'bf', { loy: 4 }); lands(H, 'Forest', 3);
    strike(H, [{ id: a.id, def: 1, ...(walker ? { pw: w.id } : {}) }]);
    if (H.G.prompts.length && cost) act(H, 0, 'taxyes', {});
    for (let n = 0; n < 3; n++) if (!H.G.prompts.length) H.drive();
    expect([k, walker, H.G.players[0].bf.filter(i => i.k === 'Forest' && i.tap).length]).toEqual([k, walker, cost]);
    expect(!!now(H, a).tap).toBe(true);
  }
});
test('270 no mana, no attack; with mana for one of two attackers only one attacks', () => {
  for (const [n, L, k] of [[0, 1, 0], [3, 2, 1]]) {
    const H = table(), A = [0, 1].map(() => put(H, 0, 'Hill Giant')); put(H, 1, 'Ghostly Prison'); lands(H, 'Forest', n);
    strike(H, A.slice(0, L).map(a => ({ id: a.id, def: 1 })));
    expect(H.G.cb?.atks?.length || 0).toBe(k); expect(H.G.players[0].bf.filter(i => i.k === 'Forest' && i.tap).length).toBe(2 * k);
  }
});
test('271 -5/-0 until your next turn stays through the opponents\' turns; "up to one" may be none', () => {
  const H = table(), s = put(H, 0, 'Mu Yanling, Celestial Wind', 'bf', { loy: 4 }), a = put(H, 1, 'Shivan Dragon');
  activate(H, s, 'L+1'); answer(H, 'tg', { id: a.id }); calm(H);
  expect(JSON.stringify(now(H, a).ynt)).toBe('[{"c":0,"p":-5,"q":0}]');
  upkeep(H, 1); calm(H); expect(now(H, a).ynt?.length).toBe(1);
  Object.assign(H.G, { prompts: [], stack: [] }); until(H); expect(now(H, a).ynt?.length || 0).toBe(0);
});
test('271 detain up to two: only opponents\' nonland permanents, at most two; none is allowed', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Bonesplitter'), c = put(H, 2, 'Memnite'), f = put(H, 1, 'Forest'), m = put(H, 0, 'Memnite');
  cast(H, 'Azorius Justiciar'); calm(H);
  for (const ids of [[a.id, b.id], [m.id], [f.id], [a.id, a.id]]) { act(H, 0, 'pk', { t: first(H).id, ids }); expect(first(H)).toBeTruthy(); }
  answer(H, 'pk', { ids: [a.id, c.id] }); calm(H);
  expect([a, b, c].map(i => !!now(H, i).held?.length)).toEqual([true, false, true]);
  cast(H, 'Azorius Justiciar'); calm(H); answer(H, 'pk', { ids: [] }); calm(H); expect(first(H)).toBeUndefined();
});
test('272 a person chooses the land: only a land, in response it may leave', () => {
  const H = table(), l = put(H, 1, 'Forest'), g = put(H, 0, 'Hill Giant'), d = put(H, 0, 'Quirion Druid'); pool(H);
  activate(H, d, 'aG|T'); act(H, 0, 'tg', { t: first(H).id, id: g.id }); expect(first(H)).toBeTruthy();
  answer(H, 'tg', { id: l.id }); calm(H);
  expect(now(H, l).anp).toBeTruthy(); expect(now(H, g).an).toBeFalsy();
});
test('272 up to three lands, each of them your own (Anthousa)', () => {
  const H = table(), a = put(H, 0, 'Anthousa, Setessan Hero'), L = [0, 1, 2, 3].map(() => put(H, 0, 'Forest')), x = put(H, 1, 'Forest');
  cast(H, 'Giant Growth'); answer(H, 'tg', { id: a.id }); for (let n = 0; n < 4 && first(H)?.f?.op !== 'bcr'; n++) calm(H);
  for (const ids of [L.map(i => i.id), [x.id], [a.id]]) { act(H, 0, 'pk', { t: first(H).id, ids }); expect(first(H)).toBeTruthy(); }
  answer(H, 'pk', { ids: [L[0].id, L[1].id] }); calm(H);
  expect(L.map(i => !!now(H, i).an)).toEqual([true, true, false, false]);
});
test('272 "you may" is asked: Embodiment of Fury and Crawling Barrens', () => {
  for (const yes of [0, 1]) {
    const H = table(), b = put(H, 0, 'Crawling Barrens'); pool(H);
    activate(H, b, 'a4|'); drive(H); pick(H, 0, yes ? 'Yes' : 'No'); calm(H);
    expect(now(H, b).p1).toBe(2); expect(!!now(H, b).an).toBe(!!yes);
  }
  const H = table(), e = put(H, 0, 'Embodiment of Fury'), f = put(H, 0, 'Mountain', 'hand');
  act(H, 0, 'cast', { id: f.id, o: {} }); if (!now(H, f)) act(H, 0, 'land', { id: f.id }); calm(H);
  if (first(H)) { act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); calm(H); }
  expect(now(H, f).an).toBeFalsy();
});
test('272 ward {3} of Hall of Storm Giants counts for a person too', () => {
  const G = [[{ B: 1, C: 1 }, true], [{ B: 1, C: 4 }, false]];
  for (const [mana, lives] of G) {
    const H = table(), h = put(H, 1, 'Hall of Storm Giants', 'bf', {}), i = put(H, 0, 'Doom Blade', 'hand');
    Object.assign(h, { an: '7~7~~Giant~U', anStamp: 5, gx: ['N:wd,3'] });
    pool0(H, mana); act(H, 0, 'cast', { id: i.id, o: {} });
    if (first(H)) { act(H, 0, 'tg', { t: first(H).id, id: h.id }); calm(H); }
    expect(!!now(H, h)).toBe(lives);
  }
});
test('273 Gideon\'s Company: any Gideon planeswalker, nothing else', () => {
  const H = table(), c = put(H, 0, "Gideon's Company"), g = put(H, 0, 'Gideon Jura', 'bf', { loy: 3 }), s = put(H, 0, 'Sorin, Solemn Visitor', 'bf', { loy: 4 });
  pool(H); activate(H, c, 'a3W|'); act(H, 0, 'tg', { t: first(H).id, id: s.id }); expect(now(H, s).loy).toBe(4);
  answer(H, 'tg', { id: g.id }); calm(H); expect(now(H, g).loy).toBe(4);
});
