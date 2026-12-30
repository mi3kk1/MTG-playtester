// Request 224 (epl) with a person at the table; the computer side: tests/sc-learning-224-engine.js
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


const ones = H => H.G.players[0].tr;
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
  return r;
};
const count = (H, seat, n) => H.G.players[seat].bf.filter(i => H.view(seat) && (i.k === n || H.E?.card?.(i).n === n)).length;
const size = (H, seat, z = 'bf') => H.G.players[seat][z].length;

test('Tempt with Immortality: the opponents answer in turn order, each chooses a card, then you choose once per yes', () => {
  const H = table();
  for (const s of [0, 1, 2]) { put(H, s, 'Grizzly Bears', 'gy'); put(H, s, 'Hill Giant', 'gy'); }
  put(H, 0, 'Serra Angel', 'gy');
  cast(H, 'Tempt with Immortality'); settle(H);
  if (H.G.prompts[0]?.h === 0) pick(H, 0, 'Grizzly'); else if (first(H)) answer(H, 'tg', { id: H.G.players[0].gy.find(i => i.k === 'Grizzly Bears').id });
  expect(H.G.prompts[0].title).toContain('you may return');
  // the question is only for the asked seat, and nothing happens before everyone has answered
  expect(H.view(2).prompts?.[0]?.options).toBeUndefined(); expect(H.view(1).prompts[0].options).toEqual(['Yes', 'No']);
  pick(H, 1, 'Yes'); pick(H, 2, 'No'); pick(H, 1, 'Hill Giant'); pick(H, 0, 'Serra Angel'); calm(H);
  expect(names(H, 1)).toEqual(['Hill Giant']);
  expect(names(H, 0)).toEqual(['Grizzly Bears', 'Serra Angel']);
  expect(size(H, 2)).toBe(0); expect(size(H, 3)).toBe(0);
});
test('Field of Ruin: each person picks a land from the own library; the names stay with that person', () => {
  const H = table(), l = put(H, 1, 'Taiga'), f = put(H, 0, 'Field of Ruin');
  for (const p of H.G.players) p.lib = [];
  put(H, 0, 'Island', 'lib'); put(H, 1, 'Swamp', 'lib'); put(H, 1, 'Plains', 'lib'); put(H, 2, 'Forest', 'lib');
  pool(H);
  act(H, 0, 'abil', { id: f.id, tr: 'a2|Ts', g: {} }); settle(H);
  if (first(H)) answer(H, 'tg', { id: l.id });
  for (let k = 0; k < 6 && !H.G.prompts.length; k++) H.drive();
  expect(H.G.prompts[0].h).toBe(1);
  expect(JSON.stringify(H.view(2).prompts || [])).not.toContain('Swamp');
  pick(H, 1, 'Swamp'); calm(H);
  expect(names(H, 1)).toEqual(['Swamp']); expect(names(H, 0)).toContain('Island'); expect(names(H, 2)).toEqual(['Forest']);
  expect(H.G.players[1].bf[0].tap).toBeFalsy();
});
test('Infernal Offering: you choose the opponent, both choose the sacrifice, both draw afterwards', () => {
  const H = table();
  put(H, 0, 'Grizzly Bears'); put(H, 0, 'Serra Angel'); put(H, 2, 'Grizzly Bears'); put(H, 2, 'Hill Giant'); put(H, 1, 'Hill Giant');
  cast(H, 'Infernal Offering'); settle(H);
  pick(H, 0, 'C'); pick(H, 0, 'Grizzly'); expect(size(H, 0, 'hand')).toBe(0); pick(H, 2, 'Hill'); calm(H);
  expect(names(H, 2, 'gy')).toContain('Hill Giant'); expect(size(H, 1)).toBe(1);
  expect(size(H, 2, 'hand')).toBe(2); expect(size(H, 1, 'hand')).toBe(0);
});
test('Orzhov Advokist: a person chooses the creature or refuses; who took the counters can\'t attack you, only somebody else', () => {
  const H = table();
  put(H, 0, 'Orzhov Advokist'); const a = put(H, 1, 'Grizzly Bears'), b = put(H, 1, 'Hill Giant'), c = put(H, 2, 'Hill Giant');
  upkeep(H, 0); settle(H);
  while (H.G.prompts[0]?.h === 0) pick(H, 0, 'No');
  pick(H, 1, 'Yes'); pick(H, 2, 'No'); pick(H, 1, 'Hill'); calm(H);
  expect(now(H, b).p1).toBe(2); expect(now(H, a).p1 || 0).toBe(0); expect(now(H, c).p1 || 0).toBe(0);
  expect(H.G.players[1].nat).toEqual([0]); expect(H.G.players[2].nat).toBeUndefined();
  Object.assign(H.G, { active: 1, mine: 2, step: 'precombatMain', tasks: [], prompts: [] });
  expect(act(H, 1, 'atk', { A: [{ id: b.id, def: 0 }, { id: a.id, def: 2 }] })).toBe('');
  expect(H.G.cb.atks.map(x => [x.id, x.def])).toEqual([[a.id, 2]]);
});
test('Death by Dragons: the target player is chosen on casting and gets no Dragon', () => {
  const H = table(); cast(H, 'Death by Dragons'); settle(H);
  answer(H, 'tp', { p: 0 }); calm(H);
  expect(copies(H, 0).length).toBe(0); for (const s of [1, 2, 3]) expect(copies(H, s).length).toBe(1);
});
test('Phelddagrif-style "target opponent may draw": the target decides, not you', () => {
  const H = table(), t = put(H, 1, 'Grizzly Bears'), s = put(H, 0, 'Soldevi Heretic'); pool(H);
  act(H, 0, 'abil', { id: s.id, tr: 'aW|T', g: {} }); settle(H);
  for (let n = 0; n < 4 && first(H); n++) { const f = first(H).f; f.op === 'epl' ? answer(H, 'tp', { p: 2 }) : answer(H, 'tg', { id: t.id }); }
  calm(H); expect(H.G.prompts[0]?.h).toBe(2); pick(H, 2, 'Yes'); calm(H);
  expect(size(H, 2, 'hand')).toBe(1); expect(size(H, 0, 'hand')).toBe(0);
});
test('Refurbished Familiar: a person chooses the discard; an empty hand gives you a card', () => {
  const H = table();
  put(H, 1, 'Island', 'hand'); put(H, 1, 'Swamp', 'hand'); put(H, 2, 'Forest', 'hand');
  cast(H, 'Refurbished Familiar'); settle(H); calm(H);
  pick(H, 1, 'Swamp'); calm(H);
  expect(names(H, 1, 'hand')).toEqual(['Island']); expect(size(H, 2, 'hand')).toBe(0); expect(size(H, 0, 'hand')).toBe(1);
});
test('Hokori: the player of the upkeep chooses which land untaps', () => {
  const H = table(); put(H, 0, 'Hokori, Dust Drinker');
  const a = put(H, 1, 'Island', 'bf', { tap: 1 }), b = put(H, 1, 'Swamp', 'bf', { tap: 1 });
  upkeep(H, 1); settle(H); pick(H, 1, 'Swamp'); calm(H);
  expect(!!now(H, a).tap).toBe(true); expect(!!now(H, b).tap).toBe(false);
});
test('Emerge: two creatures with the same name are separate entries when they differ', () => {
  const ids = [0, 1, 2, 3].map(n => { const K = table(); put(K, 0, 'Hill Giant'); put(K, 0, 'Hill Giant', 'bf', { p1: 2 }); put(K, 0, 'Hill Giant'); pool(K);
    const c = put(K, 0, 'Elder Deep-Fiend', 'hand'); act(K, 0, 'cast', { id: c.id, o: { aw: n } });
    const left = K.G.players[0].bf.filter(x => x.k === 'Hill Giant'); return left.length === 3 ? 'refused' : left.some(x => x.p1) ? 'plain' : 'counters'; });
  expect(ids.filter(x => x === 'plain').length).toBe(1); expect(ids.filter(x => x === 'counters').length).toBe(1);
});
test('Boseiju, Who Endures by channel: only the controller of the destroyed permanent is asked, in readable words', () => {
  const H = table(), t = put(H, 1, 'Sol Ring'), b = put(H, 0, 'Boseiju, Who Endures', 'hand'); pool(H);
  H.G.players[1].lib = []; for (const k of ['Bayou', 'Wastes', 'Island']) put(H, 1, k, 'lib');
  expect(act(H, 0, 'cycle', { id: b.id, tr: 'y1G|' })).toBe(''); settle(H);
  answer(H, 'tg', { id: t.id }); calm(H);
  expect(H.G.prompts[0].h).toBe(1); expect(H.G.prompts[0].title).toContain('a Plains or Island or Swamp or Mountain or Forest card');
  pick(H, 1, 'Yes'); expect(H.G.prompts[0].options).toEqual(['Bayou', 'Island']); pick(H, 1, 'Bayou'); calm(H);
  expect(names(H, 1)).toEqual(['Bayou']);
});
