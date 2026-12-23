// Defects from an online round: modes of a triggered ability, the land limit, what others see of a trigger.
import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'ROUND1', opts: {}, players: ['A', 'B', 'C'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], active: 0, mine: 1 });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], pool: {}, land: 0 });
  return H;
}
function put(H, seat, k, z) {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat };
  z === 'lib' ? g.players[seat].lib.unshift(i) : g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });

function greeters() {
  const H = table();
  put(H, 0, 'Gala Greeters', 'bf');
  const bear = put(H, 0, 'Grizzly Bears', 'hand');
  H.G.players[0].pool = { G: 2 };
  expect(act(H, 0, 'cast', { id: bear.id, o: {} })).toBe('');
  H.drive();
  expect(H.G.players[0].tr[0]?.f.op).toBe('mo');
  return H;
}
for (const [n, op] of [[0, 'P'], [1, 'O'], [2, 'H']]) test(`a triggered ability's mode ${n} can be chosen online`, () => {
  const H = greeters();
  expect(act(H, 0, 'mo', { t: H.G.players[0].tr[0].id, ids: [n] })).toBe('');
  expect(H.G.players[0].tr.map(t => t.f.op)).toEqual([op]);
});
// the fix is not about one card: every card with a modal triggered or activated ability, every mode by its number
test('every modal ability takes each of its modes online', () => {
  const H = table(), g = H.G, p = g.players[0], refused = [];
  let cards = 0;
  const lines = gunzipSync(readFileSync(new URL('../../src/cards.gz', import.meta.url))).toString().split('\n').map(l => l.split('\t'));
  for (const name of new Set(lines.filter(f => /(^|;)[^:;SN][^:;]*:!(?!!)/.test(f[7] || '')).map(f => f[0].replace(/^>/, '')))) {
    const src = { k: name, id: g.nid++, objectId: g.nid++, o: 0, c: 0 }, c = H.card(src);
    const first = c?.fx.filter(f => f.m === 1 && !'SN'.includes(f.tr[0])) || [];
    if (!first.length) continue;
    cards++;
    const opts = first.filter(f => f.tr === first[0].tr).map(f => [{ ...f, m: 0, pay: null }]);
    for (let k = 0; k < opts.length; k++) {
      const t = { id: g.nid++, s: src.id, n: name, src: { ...src }, f: { tr: first[0].tr, op: 'mo', a: ['1'] }, it: { g: 1 }, g: 1, opts: structuredClone(opts) };
      Object.assign(g, { prompts: [], stack: [], mine: 1, active: 0 });
      Object.assign(p, { bf: [src], tr: [t], hand: [] });
      delete src.mu;
      const e = act(H, 0, 'mo', { t: t.id, ids: [k] });
      if (e || p.tr.some(x => x.id === t.id)) refused.push(`${name} ${k}: ${e}`);
    }
  }
  expect(cards).toBeGreaterThan(290);
  expect(refused).toEqual([]);
}, 60000);
test('wrong mode numbers change nothing', () => {
  const H = greeters();
  for (const ids of [[3], [-1], [0, 1], [0, 0], [], ['0'], null]) {
    act(H, 0, 'mo', { t: H.G.players[0].tr[0].id, ids });
    expect(H.G.players[0].tr[0].f.op).toBe('mo');
    expect(H.G.players[0].tr[0].opts).toHaveLength(3);
  }
});

for (const zone of ['hand', 'lib']) test(`the land limit holds for lands from the ${zone}`, () => {
  const H = table(), p = H.G.players[0];
  put(H, 0, 'Oracle of Mul Daya', 'bf'); // one additional land, lands from the top of the library
  for (let k = 0; k < 3; k++) put(H, 0, 'Forest', zone);
  for (const n of [1, 2, 2]) {
    H.view(0);
    act(H, 0, 'land', { id: p[zone][0].id });
    H.drive();
    expect(p.bf.filter(i => i.k === 'Forest')).toHaveLength(n);
  }
});

test('an aimed trigger of another player stays visible for two seconds', () => {
  const H = table(), g = H.G;
  g.active = 1; g.mine = 2;
  const angel = put(H, 0, 'Serra Angel', 'bf');
  const c = put(H, 1, 'Ravenous Chupacabra', 'hand');
  g.players[1].pool = { B: 4 };
  expect(act(H, 1, 'cast', { id: c.id, o: {} })).toBe('');
  H.drive();
  expect(act(H, 1, 'tg', { t: g.players[1].tr[0].id, id: angel.id })).toBe('');
  expect(H.drive(1e9, true)).toBe('show');
  expect(H.view(0).stack.at(-1)).toMatchObject({ mwt: 2000, fx: [{ tg: angel.id }] });
});

test('an ability that only draws a card or gains life leaves a line in the log, without the card', () => {
  const H = table(), g = H.G;
  g.active = 1; g.mine = 2;
  const c = put(H, 1, 'Elvish Visionary', 'hand');
  put(H, 1, 'Counterspell', 'lib');
  g.players[1].pool = { G: 2 };
  expect(act(H, 1, 'cast', { id: c.id, o: {} })).toBe('');
  H.drive();
  expect(g.players[1].hand).toHaveLength(1);
  const L = H.view(0).log.map(l => l.s);
  expect(L).toContain('Elvish Visionary: B +1 card in hand.');
  expect(L.join()).not.toContain('Counterspell');
});

test('combat can be entered without anyone who could attack', () => {
  const H = table(), g = H.G, p = g.players[0];
  const brass = put(H, 0, 'Admiral Brass, Unsinkable', 'bf'); brass.sick = 1;
  const spy = put(H, 0, 'Storm Fleet Spy', 'gy');
  expect(act(H, 1, 'bc', {})).not.toBe(''); // not another player's turn
  expect(act(H, 0, 'bc', {})).toBe('');
  expect(g.step).toBe('beginCombat');
  H.drive();
  expect(p.tr.length + g.stack.length).toBe(1);
  expect((p.tr[0]?.f ?? g.stack[0].fx[0]).tr).toBe('bc');
  Object.assign(p, { tr: [] }); g.stack = [];
  act(H, 0, 'bc', {}); // once per combat phase
  expect(p.tr.length + g.stack.length).toBe(0);
  // an additional combat phase has its own beginning
  g.xc = 1; g.atkd = g.turns; brass.sick = 0;
  expect(act(H, 0, 'atk', { A: [{ id: brass.id, def: 1 }] })).toBe('');
  expect(g.bc).toBe(0);
  expect(spy.k).toBe('Storm Fleet Spy');
});
test('no way back into combat after the second main phase began', () => {
  const H = table(), g = H.G, p = g.players[0];
  put(H, 0, 'Admiral Brass, Unsinkable', 'bf').sick = 1; put(H, 0, 'Storm Fleet Spy', 'gy');
  g.m2 = g.turns;
  act(H, 0, 'bc', {});
  expect(p.tr.length + g.stack.length).toBe(0);
});

test('power and toughness set by hand', () => {
  const H = table(), g = H.G, find = i => H.view(1) && g.players.flatMap(q => q.bf).find(x => x.id === i.id);
  const pt = (seat, i) => { const v = H.view(seat), x = (v.g ?? v).players.flatMap(q => q.bf).find(y => y.id === i.id); return x && [x.setPT?.p, x.setPT?.q]; };
  const bear = put(H, 0, 'Grizzly Bears', 'bf'), foe = put(H, 1, 'Serra Angel', 'bf'), land = put(H, 0, 'Forest', 'bf');
  bear.p1 = 2; // two +1/+1 counters: the base makes up the difference
  H.G.op = 0; // tools by hand need operator mode
  expect(act(H, 0, 'pt', { id: bear.id, p: 7, q: 5 })).toBe('');
  expect(pt(1, bear)).toEqual([5, 3]);
  expect(g.log.at(-1).s).toBe('A sets Grizzly Bears to 7/5 by hand.');
  act(H, 0, 'pt', { id: foe.id, p: 1, q: 1 }); expect(foe.setPT).toMatchObject({ p: 1, q: 1 }); // everyone reads it in the log
  for (const a of [{ p: -1, q: 2 }, { p: 1.5, q: 2 }, { p: '3', q: 3 }, { p: 1000, q: 1 }, {}]) act(H, 0, 'pt', { id: bear.id, ...a });
  expect(pt(0, bear)).toEqual([5, 3]);
  act(H, 0, 'pt', { id: land.id, p: 3, q: 3 }); expect(land.setPT).toBeUndefined();
  act(H, 0, 'pt', { id: bear.id, off: 1 }); expect(find(bear).setPT).toBeUndefined();
  act(H, 0, 'pt', { id: bear.id, p: 0, q: 0 }); // toughness 0: a creature dies as usual
  expect(g.players[0].gy.some(x => x.k === 'Grizzly Bears')).toBe(true);
  expect(g.players[0].gy.at(-1).setPT).toBeUndefined();
});
