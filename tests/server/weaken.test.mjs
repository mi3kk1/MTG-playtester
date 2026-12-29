// "Target creature gets -0/-X": a person may aim at any creature, not only at their own.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'WEAKEN', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const sizes = (H, seat) => H.G.players[seat].bf.map(i => i.bt ? `${i.bt.p}/${i.bt.q}` : 'own');
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };
function pick(H, label) {
  const P = H.G.prompts[0];
  expect(P?.t).toBe('rulePick');
  const n = P.options.findIndex(o => o.startsWith(label));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: n })).toBe('');
}
function endStep(H) {
  Object.assign(H.G, { mine: 0, tasks: [{ t: 'end', p: 0 }] });
  H.drive();
}

const abil = (H, i, tr, o = {}) => act(H, 0, 'abil', { id: i.id, tr, ...o });
const aims = (H, a) => act(H, 0, 'tp' in a ? 'tp' : 'tg', { t: first(H).id, ...('tp' in a ? { p: a.tp } : { id: a.id }) });

const body = (H, i) => { const c = H.G.players.flatMap(p => p.bf).find(o => o.id === i.id); return c && [c.mp || 0, c.mq || 0]; };

test('Drana, Kalastria Bloodchief: an opponent’s creature gets -0/-X, Drana gets +X/+0', () => {
  const H = table(), d = put(H, 0, 'Drana, Kalastria Bloodchief'), wurm = put(H, 1, 'Craw Wurm'), bear = put(H, 2, 'Grizzly Bears'), hex = put(H, 1, 'Gladecover Scout');
  pool(H);
  expect(abil(H, d, 'aXBB|', { x: 3 })).toBe('');
  expect([H.G.players[0].pool.B, H.G.players[0].pool.C + H.G.players[0].pool.W]).toEqual([7, 15]);
  aims(H, { id: hex.id });
  expect(first(H).f.op).toBe('p'); // hexproof: still to choose
  aims(H, { id: wurm.id });
  settle(H);
  expect([body(H, wurm), body(H, d), body(H, bear)]).toEqual([[0, -3], [3, 0], [0, 0]]);
  pool(H);
  abil(H, d, 'aXBB|', { x: 2 });
  aims(H, { id: bear.id });
  settle(H);
  expect(names(H, 2)).toEqual([]);
  expect(body(H, d)).toEqual([5, 0]);
  pool(H);
  abil(H, d, 'aXBB|', { x: 1 });
  aims(H, { id: d.id }); // she may be the target herself
  settle(H);
  expect(body(H, d)).toEqual([6, -1]);
});

test('Tormentor Exarch, Flowstone Overseer, Alaborn Veteran: any creature, for a pump, too (E15)', () => {
  const H = table(), over = put(H, 0, 'Flowstone Overseer'), bear = put(H, 1, 'Grizzly Bears'), vet = put(H, 0, 'Alaborn Veteran');
  pool(H);
  abil(H, over, 'aRR|');
  aims(H, { id: bear.id });
  settle(H);
  expect(body(H, bear)).toEqual([1, -1]);
  abil(H, vet, 'a|T');
  aims(H, { id: over.id });
  settle(H);
  expect(body(H, over)).toEqual([2, 2]);
  const vet2 = put(H, 0, 'Alaborn Veteran'), bear2 = put(H, 1, 'Grizzly Bears'); // "Target creature gets +2/+2"
  abil(H, vet2, 'a|T');
  aims(H, { id: bear2.id });
  settle(H);
  expect(body(H, bear2)).toEqual([2, 2]);
});

test('+2/+0 leaves the toughness alone: activated and triggered abilities of a person', () => {
  const H = table(), wall = put(H, 0, 'Aetherflame Wall'), sleigh = put(H, 0, "Arcum's Sleigh"), agent = put(H, 0, 'Armorer Guildmage');
  pool(H);
  abil(H, wall, 'aR|');
  settle(H);
  expect(body(H, wall)).toEqual([1, 0]);
  abil(H, agent, 'aB|T');
  aims(H, { id: wall.id });
  settle(H);
  expect(body(H, wall)).toEqual([2, 0]);
  pool(H);
  abil(H, sleigh, 'a2|T'); // vigilance only
  aims(H, { id: wall.id });
  settle(H);
  expect(body(H, wall)).toEqual([2, 0]);
});
