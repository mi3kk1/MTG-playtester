// Requests 174 and 175 (prevented damage) with a person at the table (the computer's side: tests/sc-learning-174-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN174', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const abil = (H, i, tr) => { pool(H); return act(H, 0, 'abil', { id: i.id, tr, o: {} }); };
const on = (H, i) => H.G.players.some(p => p.bf.some(x => x.id === i.id));
// ping: the person's own Prodigal Sorcerer deals 1 damage
function ping(H, a) {
  const s = put(H, 0, 'Prodigal Sorcerer');
  expect(abil(H, s, 'a|T')).toBe('');
  settle(H);
  expect(aims(H, a)).toBe('');
  settle(H);
}

test('174 a person names the source: only fitting ones are offered, only that one is stopped, once', () => {
  const H = table(), c = put(H, 0, 'Circle of Protection: Blue');
  put(H, 1, 'Hill Giant');
  put(H, 2, 'Air Elemental');
  const s = put(H, 0, 'Prodigal Sorcerer');
  expect(abil(H, c, 'a1|')).toBe('');
  settle(H);
  expect(H.G.prompts[0].options.map(o => o.replace(/ \(.*/, '')).sort()).toEqual(['Air Elemental', 'Prodigal Sorcerer']);
  expect(act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 7 })).not.toBe('');
  expect(act(H, 1, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 })).not.toBe('');
  pick(H, 'Prodigal');
  settle(H);
  const start = life(H)[0];
  for (const want of [0, 1]) {
    H.G.players[0].bf.find(i => i.id === s.id).tap = 0; // the choice replays the effect on a copy of the game
    expect(abil(H, s, 'a|T')).toBe('');
    settle(H);
    aims(H, { tp: 0 });
    settle(H);
    expect(start - life(H)[0]).toBe(want);
  }
  expect(H.G.fault).toBeFalsy();
});

test('174 a shield on a chosen creature: the wrong one is refused, the right one gets counters', () => {
  const H = table(), c = put(H, 0, 'Kitsune Healer'), bear = put(H, 0, 'Grizzly Bears'), leg = put(H, 0, 'Isamaru, Hound of Konda');
  expect(abil(H, c, 'a|T#')).toBe('');
  settle(H);
  aims(H, { id: bear.id });
  expect(first(H)?.f.op).toBe('pvn'); // still waiting for a legendary creature
  expect(aims(H, { id: leg.id })).toBe('');
  settle(H);
  for (let k = 0; k < 3; k++) ping(H, { id: leg.id });
  expect(on(H, leg)).toBe(true);
  expect(cast(H, 'Test of Faith')[0]).toBe('');
  settle(H);
  expect(aims(H, { id: bear.id })).toBe('');
  settle(H);
  ping(H, { id: bear.id });
  expect([bear.p1, bear.dmg || 0]).toEqual([1, 0]);
  expect(H.G.fault).toBeFalsy();
});

test("175 damage that can't be prevented goes through a person's shield", () => {
  const H = table(), start = life(H)[0];
  expect(cast(H, 'Endure')[0]).toBe('');
  settle(H);
  ping(H, { tp: 0 });
  expect(life(H)[0]).toBe(start);
  expect(cast(H, 'Flaring Pain')[0]).toBe('');
  settle(H);
  ping(H, { tp: 0 });
  expect(life(H)[0]).toBe(start - 1);
  expect(H.G.fault).toBeFalsy();
});

test('174 a shield against all damage asks nothing next to another prevention', () => {
  const H = table(), start = life(H)[0];
  put(H, 0, "Urza's Armor");
  expect(cast(H, 'Endure')[0]).toBe('');
  settle(H);
  ping(H, { tp: 0 });
  expect(H.G.prompts).toEqual([]);
  expect(life(H)[0]).toBe(start);
  expect(H.G.fault).toBeFalsy();
});
