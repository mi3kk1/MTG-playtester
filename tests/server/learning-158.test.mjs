// Requests 158 to 169 with a person at the table (the computer's side: tests/sc-learning-158-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN158', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
function pick(H, label) {
  const P = H.G.prompts[0];
  expect(P?.t).toBe('rulePick');
  const n = P.options.findIndex(o => o.startsWith(label));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: n })).toBe('');
}
const life = H => H.G.players.map(p => p.life);
const upkeep = (H, p = 0) => {
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] });
  for (let n = 0; n < 4 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive();
};

const abil = (H, i, tr, o = {}) => act(H, 0, 'abil', { id: i.id, tr, ...o });
const aims = (H, a) => act(H, 0, 'tp' in a ? 'tp' : 'tg', { t: first(H).id, ...('tp' in a ? { p: a.tp } : { id: a.id }) });

const picks = (H, ids) => act(H, 0, 'pk', { t: first(H).id, ids });
const top = (H, k) => { const i = put(H, 0, k, 'lib'); H.G.players[0].lib.pop(); H.G.players[0].lib.unshift(i); return i; };

test('158 a siege asks for the word as it enters, and only that ability works', () => {
  for (const word of ['Khans', 'Dragons']) {
    const H = table(), [r, i] = cast(H, 'Palace Siege'), giant = put(H, 0, 'Hill Giant', 'gy');
    expect(r).toBe('');
    settle(H);
    pick(H, word);
    settle(H);
    expect(H.G.players[0].bf.find(x => x.id === i.id).anchor).toBe(word);
    expect(H.view(1).log.some(l => l.s.endsWith(`chooses ${word}.`))).toBe(true); // everybody sees the word
    expect(H.view(1).players[0].bf.find(x => x.id === i.id).anchor).toBe(word);
    const before = life(H);
    upkeep(H);
    if (word === 'Khans') {
      expect(first(H)?.f.op).toBe('h');
      aims(H, { id: giant.id });
      settle(H);
      expect(names(H, 0, 'hand')).toContain('Hill Giant');
    } else for (let n = 0; n < 4 && life(H)[1] === before[1]; n++) H.drive();
    expect(life(H).map((x, k) => x - before[k])).toEqual(word === 'Khans' ? [0, 0, 0, 0] : [2, -2, -2, -2]);
    expect(H.G.fault).toBeFalsy();
  }
});

test('162 revealing the top card: "you may" is asked, the rest is not', () => {
  for (const yes of [true, false]) {
    const H = table(), i = put(H, 0, 'Nylea, Keen-Eyed');
    top(H, 'Forest');
    H.G.players[0].pool = { G: 3 };
    expect(abil(H, i, 'a2G|')).toBe('');
    settle(H);
    pick(H, yes ? 'Put it into' : 'Leave');
    settle(H);
    expect(names(H, 0, 'gy')).toEqual(yes ? ['Forest'] : []);
    expect(H.G.players[0].lib[0].k === 'Forest').toBe(!yes);
  }
  const H = table();
  top(H, 'Forest');
  cast(H, 'Coiling Oracle');
  settle(H);
  expect(names(H, 0)).toEqual(['Coiling Oracle', 'Forest']);
  expect(H.G.prompts.length).toBe(0);
});

test('163 doubling counters: any number of permanents, or one of any player', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2 }), b = put(H, 1, 'Hill Giant', 'bf', { p1: 1, ct: { shield: 1 } }), c = put(H, 0, 'Liliana Vess', 'bf', { loy: 4 });
  cast(H, 'Deepglow Skate');
  settle(H);
  expect(first(H)?.f.op).toBe('ct');
  picks(H, [a.id, c.id]);
  settle(H);
  expect([a.p1, b.p1, c.loy]).toEqual([4, 1, 8]);
  const v = put(H, 0, 'Vorel of the Hull Clade');
  H.G.players[0].pool = { G: 1, U: 1 };
  abil(H, v, 'aGU|T');
  const t = first(H);
  aims(H, { id: c.id });
  expect(first(H)?.id).toBe(t.id);
  aims(H, { id: b.id });
  settle(H);
  expect([b.p1, b.ct.shield]).toEqual([2, 2]);
});

test('166 a person has to give up a creature with the greatest power', () => {
  const H = table(), bear = put(H, 1, 'Grizzly Bears'), angel = put(H, 1, 'Serra Angel');
  put(H, 1, 'Hill Giant');
  expect(cast(H, 'Crackling Doom')[0]).toBe('');
  settle(H);
  expect([H.G.prompts[0]?.t, H.G.prompts[0]?.h]).toEqual(['sac', 1]);
  act(H, 1, 'picked', { ids: [bear.id] });
  expect(names(H, 1).length).toBe(3);
  act(H, 1, 'picked', { ids: [angel.id] });
  expect(names(H, 1)).toEqual(['Grizzly Bears', 'Hill Giant']);
});

test('167 nothing taken from the milled cards: a counter instead', () => {
  for (const take of [true, false]) {
    const H = table();
    top(H, 'Forest');
    const g = top(H, 'Hill Giant');
    top(H, 'Forest');
    const [, m] = cast(H, 'Ravenous Gigamole');
    settle(H);
    expect(first(H)?.f.op).toBe('pk');
    picks(H, take ? [g.id] : []);
    settle(H);
    expect(H.G.players[0].bf.find(i => i.id === m.id).p1 || 0).toBe(take ? 0 : 1);
    expect(names(H, 0, 'hand').includes('Hill Giant')).toBe(take);
  }
});

test('167 Corpse Augur counts the graveyard of the chosen player, your own too', () => {
  for (const tp of [0, 1]) {
    const H = table(), a = put(H, 0, 'Corpse Augur');
    for (let n = 0; n < 2; n++) put(H, 1, 'Hill Giant', 'gy');
    const l = life(H)[0];
    cast(H, 'Murder');
    aims(H, { id: a.id });
    settle(H);
    expect(first(H)?.f.op).toBe('D');
    aims(H, { tp });
    settle(H);
    expect([H.G.players[0].hand.length, l - life(H)[0]]).toEqual(tp ? [2, 2] : [1, 1]);
  }
});

test('168 Mirage Mirror copies a permanent of any player until end of turn, Rite of Replication five times', () => {
  const H = table(), m = put(H, 0, 'Mirage Mirror'), angel = put(H, 1, 'Serra Angel');
  H.G.players[0].pool = { C: 2 };
  expect(abil(H, m, 'a2|')).toBe('');
  aims(H, { id: angel.id });
  settle(H);
  expect(m.k).toBe('Serra Angel');
  expect(cast(H, 'Rite of Replication', { o: { kick: 1 } })[0]).toBe('');
  if (first(H)) aims(H, { id: angel.id });
  settle(H);
  expect(H.G.players[0].bf.filter(i => i.k === 'Serra Angel').length).toBe(6);
  expect(H.G.fault).toBeFalsy();
});

test('168 a hexproof permanent can\'t be chosen for Mirage Mirror', () => {
  const H = table(), m = put(H, 0, 'Mirage Mirror'), bogle = put(H, 1, 'Slippery Bogle');
  put(H, 1, 'Hill Giant');
  H.G.players[0].pool = { C: 2 };
  abil(H, m, 'a2|');
  const t = first(H);
  aims(H, { id: bogle.id });
  expect(first(H)?.id).toBe(t.id);
});

test('169 Soul-Guide Lantern exiles only the opponents\' graveyards, Bloom Tender adds each color once', () => {
  const H = table(), i = put(H, 0, 'Soul-Guide Lantern');
  put(H, 0, 'Shock', 'gy');
  put(H, 1, 'Shock', 'gy');
  put(H, 2, 'Shock', 'gy');
  expect(abil(H, i, 'a|Ts')).toBe('');
  settle(H);
  expect([0, 1, 2].map(s => names(H, s, 'gy').length)).toEqual([2, 0, 0]);
  const b = put(H, 0, 'Bloom Tender');
  put(H, 0, 'Serra Angel');
  put(H, 0, 'Serra Angel');
  H.G.players[0].pool = {};
  expect(abil(H, b, 'a|T')).toBe('');
  settle(H);
  expect([H.G.players[0].pool.W, H.G.players[0].pool.G, H.G.players[0].pool.U || 0]).toEqual([1, 1, 0]);
});
