// Findings of the card review (reference/commander-v23/Card-review.md) with a person at the table.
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

test('Hostage Taker exiles another creature or artifact, never itself', () => {
  const H = table(), angel = put(H, 1, 'Serra Angel');
  cast(H, 'Hostage Taker');
  settle(H);
  const taker = H.G.players[0].bf.find(i => i.k === 'Hostage Taker');
  act(H, 0, 'tg', { t: first(H).id, id: taker.id });
  expect(names(H, 0)).toEqual(['Hostage Taker']);
  expect(first(H)?.f.op).toBe('K');
  act(H, 0, 'tg', { t: first(H).id, id: angel.id });
  settle(H);
  expect(names(H, 1)).toEqual([]);
  expect(names(H, 1, 'ex')).toEqual(['Serra Angel']);
});

// the page asks for the Zombie first and then sends it with the payment
test('Relentless Dead: the price is the mana value of the chosen Zombie', () => {
  for (const [mana, back] of [[5, false], [6, true]]) {
    const H = table(), dead = put(H, 0, 'Relentless Dead'), zombie = put(H, 0, 'Gempalm Polluter', 'gy');
    H.G.op = 1; // moving a card by hand
    act(H, 0, 'mv', { id: dead.id, z: 'gy' });
    H.G.op = 0;
    settle(H);
    const t = H.G.players[0].tr.find(x => x.f.op === 'J');
    const own = H.G.players[0].tr.find(x => x.f.op !== 'J');
    if (own) act(H, 0, 'trdrop', { t: own.id });
    H.G.players[0].pool = { B: mana };
    act(H, 0, 'trpay', { t: t.id, g: {}, tgs: [zombie.id] });
    settle(H);
    expect([mana, names(H, 0).includes('Gempalm Polluter')]).toEqual([mana, back]);
    if (back) expect(H.G.players[0].pool.B || 0).toBe(0);
  }
});

test('Survival of the Fittest: only a creature card from the own hand can be discarded', () => {
  const H = table(), s = put(H, 0, 'Survival of the Fittest'), p = H.G.players[0];
  const tr = 'aG|&D!1!Creature', bolt = put(H, 0, 'Shock', 'hand');
  pool(H);
  act(H, 0, 'abil', { id: s.id, tr, g: { D: [bolt.id] } });
  expect(names(H, 0, 'hand')).toEqual(['Shock']); // no creature card: the ability can't be activated
  const bear = put(H, 0, 'Grizzly Bears', 'hand');
  act(H, 0, 'abil', { id: s.id, tr, g: { D: [bolt.id] } });
  expect(names(H, 0, 'hand')).toEqual(['Shock']); // the instant that was sent can't pay, the creature card does
  expect(p.gy.some(i => i.id === bear.id)).toBe(true);
});

// E15: "target creature gets/gains …" on an ability or a trigger may choose any creature
const ability = (H, i, tr, target) => {
  pool(H);
  act(H, 0, 'abil', { id: i.id, tr });
  const t = first(H) || (settle(H), first(H));
  if (t) act(H, 0, 'tg', { t: t.id, id: target.id });
  settle(H);
};
test('an ability "target creature gains" may choose an opponent\'s creature, but not one with hexproof', () => {
  for (const [k, seat, ok] of [['Grizzly Bears', 1, true], ['Grizzly Bears', 0, true], ['Gladecover Scout', 1, false]]) {
    const H = table(), g = put(H, 0, 'Rage Nimbus'), b = put(H, seat, k);
    ability(H, g, 'a1R|', b);
    expect([k, seat, (b.kw || '').includes('A')]).toEqual([k, seat, ok]);
  }
});
test('"target creature you control" stays with your own creatures', () => {
  for (const [seat, ok] of [[1, false], [0, true]]) {
    const H = table(), z = put(H, 0, 'Zack Fair', 'bf', { p1: 1 }), b = put(H, seat, 'Grizzly Bears');
    ability(H, z, 'a1|s', b);
    expect([seat, (b.kw || '').includes('I'), b.p1 || 0]).toEqual([seat, ok, ok ? 1 : 0]);
  }
  const H = table(), d = put(H, 0, 'Departed Deckhand'), foe = put(H, 1, 'Grizzly Bears');
  ability(H, d, 'a3U|', foe);
  expect(foe.kw || '').not.toContain('y');
});
test('Relentless Dead does not return itself with its second ability', () => {
  const H = table(), dead = put(H, 0, 'Relentless Dead');
  H.G.op = 1;
  act(H, 0, 'mv', { id: dead.id, z: 'gy' });
  H.G.op = 0;
  settle(H);
  for (const t of [...H.G.players[0].tr]) {
    if (t.f.op !== 'J') act(H, 0, 'trdrop', { t: t.id });
  }
  const t = H.G.players[0].tr.find(x => x.f.op === 'J');
  H.G.players[0].pool = { B: 9 };
  if (t) act(H, 0, 'trpay', { t: t.id, g: {}, tgs: [dead.id] });
  settle(H);
  expect(names(H, 0)).toEqual([]);
});
