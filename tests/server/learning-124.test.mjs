// Requests 120 and 124 to 128 with a person at the table (the computer's side: tests/sc-learning-124-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN124', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const first = H => H.G.players[0].tr[0];
const settle = H => { for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) H.drive(); };

const lands = (H, k, n) => { for (let j = 0; j < n; j++) put(H, 0, k); };
function cast(H, k) {
  const i = put(H, 0, k, 'hand');
  H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  expect(act(H, 0, 'cast', { id: i.id, o: {} })).toBe('');
  return i;
}
function pick(H, label, seat = 0) {
  const P = H.G.prompts[0];
  expect([P?.t, P?.h]).toEqual(['rulePick', seat]);
  const n = P.options.findIndex(o => o.startsWith(label));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, seat, 'rulePick', { seq: P.seq, pick: n })).toBe('');
}
function endStep(H) {
  Object.assign(H.G, { mine: 0, tasks: [{ t: 'end', p: 0 }] });
  H.drive();
}
function die(H, i) {
  cast(H, 'Murder');
  expect(act(H, 0, 'tg', { t: first(H).id, id: i.id })).toBe('');
  H.G.players[0].pool = {}; // later costs come from the lands
  settle(H);
}
// the card changes its zone behind the rules' back
function gone(H, i, from, to) {
  const p = H.G.players[i.o];
  p[from].splice(p[from].findIndex(x => x.id === i.id), 1);
  p[to].push({ ...i, objectId: H.G.nid++ });
}

test('124 Otherworldly Journey: the target leaves now and returns with a counter under its owner\'s control', () => {
  const H = table(), b = put(H, 1, 'Grizzly Bears');
  cast(H, 'Otherworldly Journey');
  expect(act(H, 0, 'tg', { t: first(H).id, id: b.id })).toBe('');
  settle(H);
  expect(names(H, 1, 'ex')).toEqual(['Grizzly Bears']);
  endStep(H);
  expect(H.G.players[1].bf.map(i => [i.k, i.c, i.p1])).toEqual([['Grizzly Bears', 1, 1]]);
  expect(H.G.fault).toBeFalsy();
});

test('124 a target that is gone in response: nothing returns later', () => {
  const H = table(), b = put(H, 1, 'Grizzly Bears');
  cast(H, 'Otherworldly Journey');
  expect(act(H, 0, 'tg', { t: first(H).id, id: b.id })).toBe('');
  gone(H, b, 'bf', 'gy');
  settle(H);
  expect(H.G.nes || []).toEqual([]);
  endStep(H);
  expect([names(H, 1), names(H, 1, 'gy')]).toEqual([[], ['Grizzly Bears']]);
});

test('124 Footsteps of the Goryo sacrifices the creature it returned, and only that one', () => {
  const H = table(), a = put(H, 0, 'Serra Angel', 'gy');
  put(H, 0, 'Serra Angel');
  cast(H, 'Footsteps of the Goryo');
  expect(act(H, 0, 'tg', { t: first(H).id, id: a.id })).toBe('');
  settle(H);
  expect(names(H, 0)).toEqual(['Serra Angel', 'Serra Angel']);
  endStep(H);
  expect([names(H, 0), names(H, 0, 'gy').filter(k => k === 'Serra Angel')]).toEqual([['Serra Angel'], ['Serra Angel']]);
});

test('120 a person pays for Nether Traitor when it resolves, or declines', () => {
  for (const [answer, back] of [['Pay', true], ['Decline', false]]) {
    const H = table();
    put(H, 0, 'Nether Traitor', 'gy');
    lands(H, 'Swamp', 2);
    die(H, put(H, 0, 'Grizzly Bears'));
    pick(H, answer);
    settle(H);
    expect(names(H, 0).includes('Nether Traitor')).toBe(back);
    expect(H.G.players[0].bf.filter(i => i.k === 'Swamp' && i.tap).length).toBe(back ? 1 : 0);
  }
});

test('120 nothing is offered once the card has left the graveyard', () => {
  const H = table(), t = put(H, 0, 'Furious Forebear', 'gy');
  lands(H, 'Plains', 3);
  die(H, put(H, 0, 'Grizzly Bears'));
  if (H.G.prompts.length) expect(H.G.prompts[0].t).toBe('rulePick');
  gone(H, t, 'gy', 'ex');
  if (H.G.prompts.length) act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 });
  settle(H);
  expect(names(H, 0, 'hand')).toEqual([]);
  expect(H.G.players[0].bf.some(i => i.tap)).toBe(false);
});

test('120 Warcry Phoenix joins an attack of three creatures, tapped and attacking the player its controller names', () => {
  for (const n of [2, 3]) {
    const H = table(), A = [];
    put(H, 0, 'Warcry Phoenix', 'gy');
    lands(H, 'Mountain', 3);
    for (let j = 0; j < n; j++) A.push({ id: put(H, 0, 'Grizzly Bears').id, def: 2 });
    expect(act(H, 0, 'atk', { A })).toBe('');
    settle(H);
    if (n < 3) { expect(H.G.prompts.some(P => P.t === 'rulePick')).toBe(false); continue; }
    pick(H, 'Pay');
    for (let j = 0; j < 4 && !H.G.prompts.length; j++) H.drive();
    pick(H, 'D'); // an opponent nobody attacked so far
    let seen;
    for (let j = 0; j < 4 && !seen; j++) { seen = H.G.players[0].bf.find(i => i.k === 'Warcry Phoenix'); if (!seen) H.drive(); }
    expect(!!seen.tap).toBe(true);
    if (H.G.cb) expect(H.G.cb.atks.find(a => a.id === seen.id)?.def).toBe(3);
  }
});

test('127 the printed color is not offered; the land then makes either color', () => {
  const H = table(), t = put(H, 0, 'Thriving Bluff', 'hand');
  expect(act(H, 0, 'land', { id: t.id })).toBe('');
  settle(H);
  const P = H.G.prompts[0];
  expect(P.options.some(o => /red/i.test(o))).toBe(false);
  expect(P.options.length).toBe(4);
  pick(H, P.options.find(o => /green/i.test(o)));
  settle(H);
  const l = H.G.players[0].bf[0];
  expect(l.chosenColor).toBe('G');
  for (const [k, ok] of [['Lightning Bolt', true], ['Llanowar Elves', true], ['Swords to Plowshares', false]]) {
    l.tap = 0;
    H.G.players[0].pool = {};
    const c = put(H, 0, k, 'hand');
    act(H, 0, 'cast', { id: c.id, o: {} });
    expect([k, !H.G.players[0].hand.some(i => i.id === c.id) || !!first(H)]).toEqual([k, ok]);
    Object.assign(H.G, { stack: [], prompts: [] });
    H.G.players[0].tr = [];
  }
});

test('130 cycling with an extra cost: the life is paid, too little life refuses', () => {
  const H = table(), p = H.G.players[0];
  p.life = 20;
  let w = put(H, 0, 'Street Wraith', 'hand');
  const n = p.lib.length;
  act(H, 0, 'cycle', { id: w.id, tr: 'y|p2' });
  settle(H);
  expect([p.life, n - p.lib.length, names(H, 0, 'gy')]).toEqual([18, 1, ['Street Wraith']]);
  p.life = 1;
  w = put(H, 0, 'Street Wraith', 'hand');
  act(H, 0, 'cycle', { id: w.id, tr: 'y|p2' });
  expect([p.life, p.hand.some(i => i.id === w.id)]).toEqual([1, true]);
});

test('130 Edge of Autumn is cycled only with a land of your own', () => {
  const H = table(), p = H.G.players[0], tr = 'y|&S!Land!1';
  const e = put(H, 0, 'Edge of Autumn', 'hand'), own = put(H, 0, 'Forest'), theirs = put(H, 1, 'Forest'), bear = put(H, 0, 'Grizzly Bears');
  for (const S of [undefined, [], [theirs.id], [bear.id], [own.id, own.id]]) {
    act(H, 0, 'cycle', { id: e.id, tr, g: { S } });
    expect(names(H, 0, 'hand')).toEqual(['Edge of Autumn']);
  }
  act(H, 0, 'cycle', { id: e.id, tr, g: { S: [own.id] } });
  settle(H);
  expect([names(H, 0), names(H, 0, 'gy'), names(H, 1)]).toEqual([['Grizzly Bears'], ['Edge of Autumn', 'Forest'], ['Forest']]);
});

test('129 a person\'s trigger on another player\'s combat asks for a creature of that player only', () => {
  const H = table();
  put(H, 0, 'Sentinel of the Eternal Watch');
  const a = put(H, 1, 'Serra Angel');
  put(H, 2, 'Serra Angel');
  Object.assign(H.G, { active: 1, mine: 2 });
  expect(act(H, 1, 'bc', {})).toBe('');
  settle(H);
  const t = first(H);
  expect(t.f.op).toBe('t');
  act(H, 0, 'tg', { t: t.id, id: H.G.players[2].bf[0].id });
  expect(first(H)?.id).toBe(t.id);
  expect(act(H, 0, 'tg', { t: t.id, id: a.id })).toBe('');
  settle(H);
  expect(!!H.G.players[1].bf[0].tap).toBe(true);
});

// the owner moves the commander that just arrived to the command zone
function toCommandZone(H, seat) {
  const P = H.G.prompts[0];
  expect([P?.t, P?.h]).toEqual(['cmz', seat]);
  expect(act(H, seat, 'cmzcz', { objectId: P.objectId })).toBe('');
}
function resolveAll(H) {
  for (let n = 0; n < 5; n++) { settle(H); if (first(H)) act(H, 0, 'tr', { t: first(H).id }); }
}

test('124 a commander that went to the command zone stays there', () => {
  for (const k of ['The Locust God', 'Avacyn, Angel of Horror']) {
    const H = table(), c = put(H, 0, k, 'bf', { cmd: 1 });
    die(H, c);
    toCommandZone(H, 0);
    resolveAll(H);
    endStep(H);
    resolveAll(H);
    expect(H.G.prompts).toEqual([]);
    expect([names(H, 0), names(H, 0, 'hand')]).toEqual([[], []]);
    expect(names(H, 0, 'cmd')).toContain(k);
    expect(H.G.fault).toBeFalsy();
  }
});

test('124 a commander that stays in the graveyard returns', () => {
  const H = table(), c = put(H, 0, 'Avacyn, Angel of Horror', 'bf', { cmd: 1 });
  die(H, c);
  expect(act(H, 0, 'cmzno', { objectId: H.G.prompts[0].objectId })).toBe('');
  resolveAll(H);
  endStep(H);
  resolveAll(H);
  expect(names(H, 0)).toEqual(['Avacyn, Angel of Horror']);
});

test('124 an exiled commander is not brought back from the command zone', () => {
  const H = table(), c = put(H, 1, 'Serra Angel', 'bf', { cmd: 1 });
  cast(H, 'Otherworldly Journey');
  expect(act(H, 0, 'tg', { t: first(H).id, id: c.id })).toBe('');
  settle(H);
  toCommandZone(H, 1);
  resolveAll(H);
  endStep(H);
  expect([names(H, 1), names(H, 1, 'cmd').includes('Serra Angel')]).toEqual([[], true]);
});

test('124 Rakalite that was destroyed in response is not returned to the hand', () => {
  const H = table(), r = put(H, 0, 'Rakalite');
  H.G.players[0].pool = { C: 2 };
  expect(act(H, 0, 'abil', { id: r.id, tr: H.card(r).fx.find(f => f.op === 'pvn').tr, o: {} })).toBe('');
  if (first(H)) act(H, 0, 'tp', { t: first(H).id, p: 0 });
  gone(H, r, 'bf', 'gy');
  resolveAll(H);
  endStep(H);
  expect([names(H, 0, 'gy'), names(H, 0, 'hand')]).toEqual([['Rakalite'], []]);
});

test('124 Sneak Attack: the creature comes in for one turn; declining keeps it', () => {
  for (const yes of [true, false]) {
    const H = table(), e = put(H, 0, 'Sneak Attack'), c = put(H, 0, 'Serra Angel', 'hand');
    H.G.players[0].pool = { R: 1 };
    expect(act(H, 0, 'abil', { id: e.id, tr: 'aR|', o: {} })).toBe('');
    settle(H);
    act(H, 0, yes ? 'tc' : 'trdrop', { t: first(H).id, id: c.id });
    resolveAll(H);
    expect(names(H, 0)).toEqual(yes ? ['Serra Angel', 'Sneak Attack'] : ['Sneak Attack']);
    endStep(H);
    expect([names(H, 0), names(H, 0, yes ? 'gy' : 'hand')]).toEqual([['Sneak Attack'], ['Serra Angel']]);
  }
});
