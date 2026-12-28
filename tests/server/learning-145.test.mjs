// Requests 145 to 150 with a person at the table (the computer's side: tests/sc-learning-145-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN145', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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

test('145 Sleep: the player is chosen while casting; nobody else\'s creatures are tapped', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 2, 'Hill Giant');
  put(H, 3, 'Leyline of Sanctity');
  expect(cast(H, 'Sleep')[0]).toBe('');
  expect(first(H).f.op).toBe('apc');
  act(H, 0, 'tp', { t: first(H).id, p: 2 });
  settle(H);
  expect([!!a.tap, !!b.tap, b.frz]).toEqual([false, true, 1]);
  expect(H.G.fault).toBeFalsy();
});

test('145 "target opponent" can\'t be yourself or a player with hexproof', () => {
  const H = table(), mine = put(H, 0, 'Grizzly Bears'), b = put(H, 1, 'Hill Giant');
  put(H, 3, 'Leyline of Sanctity');
  expect(cast(H, 'Simoon')[0]).toBe('');
  const t = first(H);
  act(H, 0, 'tp', { t: t.id, p: 0 });
  act(H, 0, 'tp', { t: t.id, p: 3 });
  expect(first(H)?.id).toBe(t.id);
  act(H, 0, 'tp', { t: t.id, p: 1 });
  settle(H);
  expect([mine.dmg || 0, b.dmg]).toEqual([0, 1]);
});

test('145 Torrent of Souls: only the part whose mana was spent asks for a target', () => {
  const H = table();
  put(H, 0, 'Grizzly Bears', 'gy');
  const bear = put(H, 0, 'Hill Giant'), i = put(H, 0, 'Torrent of Souls', 'hand');
  H.G.players[0].pool = { B: 5 };
  act(H, 0, 'cast', { id: i.id, o: {} });
  expect(first(H)?.f.op).toBe('J');
  act(H, 0, 'tc', { t: first(H).id, id: H.G.players[0].gy[0].id });
  settle(H);
  expect(names(H, 0)).toEqual(['Grizzly Bears', 'Hill Giant']);
  expect(bear.mp || 0).toBe(0);
});

test('148 Hammers of Moradin: one creature for each opponent, never two of the same', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), a2 = put(H, 1, 'Grizzly Bears'), b = put(H, 2, 'Hill Giant');
  expect(cast(H, 'Juvenile Mist Dragon')[0]).toBe('');
  settle(H);
  const t = first(H);
  expect(t.f.op).toBe('t');
  act(H, 0, 'pk', { t: t.id, ids: [a.id, a2.id] });
  expect(first(H)?.id).toBe(t.id);
  act(H, 0, 'pk', { t: t.id, ids: [a2.id, b.id] });
  settle(H);
  expect([!!a.tap, !!a2.tap, !!b.tap, a2.frz, b.frz]).toEqual([false, true, true, 1, 1]);
});

test('148 Sepulchral Primordial: a card from each opponent\'s graveyard; your own is not offered', () => {
  const H = table(), own = put(H, 0, 'Shivan Dragon', 'gy'), a = put(H, 1, 'Serra Angel', 'gy'), a2 = put(H, 1, 'Grizzly Bears', 'gy'), b = put(H, 2, 'Hill Giant', 'gy');
  cast(H, 'Sepulchral Primordial');
  settle(H);
  const t = first(H);
  for (const ids of [[a.id, a2.id], [own.id]]) {
    act(H, 0, 'pk', { t: t.id, ids });
    expect(first(H)?.id).toBe(t.id);
  }
  act(H, 0, 'pk', { t: t.id, ids: [a.id, b.id] });
  settle(H);
  expect(names(H, 0)).toEqual(['Hill Giant', 'Sepulchral Primordial', 'Serra Angel']);
  expect(names(H, 1, 'gy')).toEqual(['Grizzly Bears']);
});

test('148 a creature that leaves in response is skipped, the other one is still tapped', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 2, 'Hill Giant');
  cast(H, 'Juvenile Mist Dragon');
  settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [a.id, b.id] });
  H.G.players[1].bf = [];
  settle(H);
  expect(b.tap).toBeTruthy();
  expect(H.G.fault).toBeFalsy();
});

test('149 Molten Slagheap: X counters become X mana of both colors; more than there are is refused', () => {
  const H = table(), land = put(H, 0, 'Molten Slagheap', 'bf', { qc: 4 }), tr = 'a1|&C!X';
  H.G.players[0].pool = { C: 1 };
  act(H, 0, 'abil', { id: land.id, tr, x: 5 });
  expect([land.qc, H.G.players[0].pool.C]).toEqual([4, 1]);
  expect(act(H, 0, 'abil', { id: land.id, tr, x: 3 })).toBe('');
  expect([land.qc, H.G.players[0].pool.BR, H.G.players[0].pool.C, !!land.tap]).toEqual([1, 3, 0, false]);
  const giant = put(H, 0, 'Hill Giant', 'hand');
  H.G.players[0].pool.C = 1;
  expect(act(H, 0, 'cast', { id: giant.id, o: {} })).toBe('');
});

test('149 Bottomless Vault taps and gives exactly what was removed', () => {
  const H = table(), v = put(H, 0, 'Bottomless Vault', 'bf', { qc: 3 });
  act(H, 0, 'abil', { id: v.id, tr: 'a|T&C!X', x: 2 });
  expect([v.qc, !!v.tap, H.G.players[0].pool.B]).toEqual([1, true, 2]);
  act(H, 0, 'abil', { id: v.id, tr: 'a|T&C!X', x: 1 });
  expect(v.qc).toBe(1);
});

test('147 Increasing Savagery from the graveyard asks once and puts ten counters', () => {
  const H = table(), bear = put(H, 0, 'Grizzly Bears'), i = put(H, 0, 'Increasing Savagery', 'gy');
  pool(H);
  act(H, 0, 'gyc', { id: i.id });
  expect(first(H)?.f.op).toBe('P');
  act(H, 0, 'tg', { t: first(H).id, id: bear.id });
  settle(H);
  expect(bear.p1).toBe(10);
  expect(first(H)).toBeUndefined();
  expect(names(H, 0, 'ex')).toEqual(['Increasing Savagery']);
});

test('150 Naya Charm returns a card from another player\'s graveyard to its owner', () => {
  const H = table(), card = put(H, 2, 'Hill Giant', 'gy');
  cast(H, 'Naya Charm');
  const t = first(H);
  act(H, 0, 'mo', { t: t.id, ids: [1] });
  act(H, 0, 'tc', { t: first(H).id, id: card.id });
  settle(H);
  expect(names(H, 2, 'hand')).toEqual(['Hill Giant']);
});

test('149 X is a whole number from 0 up, whatever the browser sends', () => {
  for (const [x, removed] of [[-1, 0], [-3, 0], [1.5, 1], ['2', 2], ['abc', 0], [NaN, 0]]) {
    const H = table(), v = put(H, 0, 'Bottomless Vault', 'bf', { qc: 4 }), baku = put(H, 0, 'Blademane Baku', 'bf', { qc: 4 });
    act(H, 0, 'abil', { id: v.id, tr: 'a|T&C!X', x });
    expect([v.qc, H.G.players[0].pool.B || 0]).toEqual([4 - removed, removed]);
    pool(H);
    act(H, 0, 'abil', { id: baku.id, tr: 'a1|&C!X', x });
    expect(baku.qc).toBe(4 - removed);
  }
});

test('a spell with X takes only a whole number from 0 up', () => {
  const H = table(), life = H.G.players[1].life;
  H.G.op = 1; // casting for free takes X from the browser
  const i = put(H, 0, 'Hydroid Krasis', 'hand');
  act(H, 0, 'cast', { id: i.id, o: { free: 1 }, xv: -4 });
  expect(H.G.stack.every(s => Number.isInteger(s.x ?? 0) && (s.x ?? 0) >= 0)).toBe(true);
  expect(H.G.stack.length).toBe(1);
  expect(H.G.players[1].life).toBe(life);
});
