// Requests 176 and 177 (revealing from libraries) with a person at the table (the computer's side: tests/sc-learning-176-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN176', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const lib = (H, seat, ...L) => { H.G.players[seat].lib = []; for (const k of L) put(H, seat, k, 'lib'); };
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();

test('176 a person picks the opponent who reveals; themselves is refused', () => {
  const H = table();
  lib(H, 0, 'Grizzly Bears');
  lib(H, 2, 'Forest', 'Hill Giant', 'Shock');
  expect(cast(H, 'Telemin Performance')[0]).toBe('');
  settle(H);
  aims(H, { tp: 0 });
  expect(first(H)?.f.op).toBe('ru');
  expect(aims(H, { tp: 2 })).toBe('');
  settle(H);
  expect(names(H, 0)).toEqual(['Hill Giant']);
  expect(names(H, 2, 'gy')).toEqual(['Forest']);
  expect(names(H, 2, 'lib')).toEqual(['Shock']);
  // the table sees what was revealed, but not what stays in the library
  expect(H.view(1).log.some(l => /reveals 2 cards: Hill Giant/.test(l.s))).toBe(true);
  expect(JSON.stringify(H.view(1).players[2].lib || '')).not.toContain('Shock');
  expect(H.G.fault).toBeFalsy();
});

test('176 "you may reveal": a person can say no, and nothing moves', () => {
  for (const say of ['No', 'Yes']) {
    const H = table(), a = put(H, 0, 'Grizzly Bears'), s = put(H, 0, 'Prodigal Sorcerer');
    put(H, 0, 'Heirloom Blade', 'bf', { at: a.id });
    H.G.at = 1;
    lib(H, 0, 'Forest', 'Hill Giant', 'Grizzly Bears', 'Shock');
    for (let k = 0; k < 2; k++) Object.assign(a, { dmg: 4 });
    pool(H);
    act(H, 0, 'abil', { id: s.id, tr: 'a|T', o: {} });
    settle(H);
    aims(H, { id: a.id });
    settle(H);
    pick(H, say);
    settle(H);
    expect(names(H, 0, 'hand')).toEqual(say === 'Yes' ? ['Grizzly Bears'] : []);
    expect(names(H, 0, 'lib').length).toBe(say === 'Yes' ? 3 : 4);
    expect(H.G.fault).toBeFalsy();
  }
});

test('177 parley as an ability of a person: mana, life and a card for everybody', () => {
  const H = table(), s = put(H, 0, 'Selvala, Explorer Returned'), start = life(H);
  lib(H, 0, 'Shock', 'Shock');
  lib(H, 1, 'Grizzly Bears', 'Shock');
  lib(H, 2, 'Forest', 'Shock');
  lib(H, 3, 'Forest', 'Shock');
  H.G.players[0].pool = {};
  expect(act(H, 0, 'abil', { id: s.id, tr: 'a|T', o: {} })).toBe('');
  settle(H);
  expect(H.G.players[0].pool.G).toBe(2);
  expect(life(H)[0] - start[0]).toBe(2);
  expect(H.G.players.map(p => p.hand.length)).toEqual([1, 1, 1, 1]);
  expect(H.G.fault).toBeFalsy();
});
