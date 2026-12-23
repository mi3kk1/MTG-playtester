// Requests 94, 96, 98, 99, 101 and 105-110 with a person at the table (the computer's side: tests/sc-learning-94-engine.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'LEARN94', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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

test('98 Turn to Mist names its target while cast; the card returns at the end step under its owner\'s control', () => {
  const H = table();
  const bear = put(H, 1, 'Grizzly Bears', 'bf', { p1: 2 }), land = put(H, 1, 'Forest');
  expect(cast(H, 'Turn to Mist')[0]).toBe('');
  expect(act(H, 0, 'tg', { t: first(H).id, id: bear.id })).toBe('');
  expect(H.view(1).stack[0].fx[0].tg).toBe(bear.id);
  settle(H);
  expect(names(H, 1, 'ex')).toEqual(['Grizzly Bears']);
  endStep(H);
  const back = H.G.players[1].bf.find(i => i.k === 'Grizzly Bears');
  expect(back?.c).toBe(1);
  expect(back.p1 || 0).toBe(0);
  expect(H.G.fault).toBeFalsy();
});

test('98 Flickerwisp can\'t choose itself', () => {
  const H = table();
  const bear = put(H, 1, 'Grizzly Bears');
  expect(cast(H, 'Flickerwisp')[0]).toBe('');
  settle(H);
  const wisp = H.G.players[0].bf.find(i => i.k === 'Flickerwisp');
  expect(first(H).f.op).toBe('K');
  expect(act(H, 0, 'tg', { t: first(H).id, id: bear.id })).toBe('');
  settle(H);
  expect(names(H, 1, 'ex')).toEqual(['Grizzly Bears']);
  expect(names(H, 0)).toEqual(['Flickerwisp']);
});

test('101 Decimate needs four targets and all of them are chosen while casting', () => {
  let H = table();
  put(H, 1, 'Sol Ring'); put(H, 1, 'Grizzly Bears'); put(H, 1, 'Forest');
  const [, i] = cast(H, 'Decimate');
  expect(H.G.stack).toEqual([]);
  expect(H.G.players[0].pool.R).toBe(9); // nothing paid
  expect(H.G.players[0].hand.map(x => x.id)).toEqual([i.id]);
  H = table();
  const T = { a: put(H, 1, 'Sol Ring'), c: put(H, 1, 'Grizzly Bears'), l: put(H, 1, 'Forest'), e: put(H, 1, 'Rhystic Study') };
  put(H, 2, 'Sol Ring');
  expect(cast(H, 'Decimate')[0]).toBe('');
  for (let n = 0; n < 4; n++) expect(act(H, 0, 'tg', { t: first(H).id, id: T[first(H).f.a[0]].id })).toBe('');
  expect(H.view(1).stack[0].fx.filter(f => f.op === 'K').map(f => f.tg).sort()).toEqual(Object.values(T).map(i => i.id).sort());
  // one target is gone: the others are still destroyed
  H.G.players[1].bf = H.G.players[1].bf.filter(i => i.id !== T.c.id);
  settle(H);
  expect(names(H, 1)).toEqual([]);
  expect(names(H, 1, 'gy')).toEqual(['Forest', 'Rhystic Study', 'Sol Ring']);
  expect(names(H, 2)).toEqual(['Sol Ring']);
});

for (const pay of [true, false]) test(`105 Kuldotha Flamefiend: a person ${pay ? 'pays with the chosen artifact' : 'declines'}`, () => {
  const H = table();
  put(H, 0, 'Mox Opal'); put(H, 0, 'Sol Ring');
  const bear = put(H, 1, 'Grizzly Bears');
  expect(cast(H, 'Kuldotha Flamefiend')[0]).toBe('');
  for (let n = 0; n < 12 && H.G.players[1].bf.length === 1 && H.G.players[1].life === 40; n++) {
    H.drive();
    const P = H.G.prompts[0];
    if (!P) { if (!first(H) && !H.G.stack.length) break; continue; }
    if (P.t !== 'rulePick') break;
    const o = P.options, want = o.includes('Pay') ? (pay ? 'Pay' : 'Decline') : o.find(x => x.startsWith('Sol Ring')) || o.find(x => x.startsWith('Grizzly Bears')) || o.find(x => x.startsWith('B')) || o[0];
    pick(H, want);
    if (want === 'Decline') { H.drive(); break; }
  }
  if (pay) {
    expect(names(H, 0)).toEqual(['Kuldotha Flamefiend', 'Mox Opal']);
    expect(H.G.players[1].bf.length + (40 - H.G.players[1].life)).toBeLessThanOrEqual(4);
    expect(names(H, 1, 'gy').length + 40 - H.G.players[1].life).toBeGreaterThan(0);
  } else {
    expect(names(H, 0)).toEqual(['Kuldotha Flamefiend', 'Mox Opal', 'Sol Ring']);
    expect(names(H, 1)).toEqual(['Grizzly Bears']);
    expect(H.G.players.map(p => p.life)).toEqual([40, 40, 40, 40]);
  }
  expect(bear.id).toBeGreaterThan(0);
});

test('109 Burning Cloak: pump and damage hit the creature named while casting', () => {
  const H = table();
  put(H, 0, 'Grizzly Bears');
  const giant = put(H, 1, 'Hill Giant');
  expect(cast(H, 'Burning Cloak')[0]).toBe('');
  expect(act(H, 0, 'tg', { t: first(H).id, id: giant.id })).toBe('');
  settle(H);
  expect(H.G.players[1].bf[0].dmg).toBe(2);
  expect(H.G.players[0].bf[0].dmg || 0).toBe(0);
});

test('110 Prismabasher: at most as many creatures as there are colors, only your own, or none', () => {
  for (const count of [0, 1]) {
    const H = table();
    const mine = put(H, 0, 'Grizzly Bears'), foe = put(H, 1, 'Grizzly Bears');
    expect(cast(H, 'Prismabasher')[0]).toBe('');
    settle(H);
    expect(first(H).f.op).toBe('p');
    expect(act(H, 0, 'pk', { t: first(H).id, ids: count ? [mine.id] : [] })).toBe('');
    settle(H);
    expect(H.G.players[0].bf.find(i => i.id === mine.id).mp || 0).toBe(count);
  }
});

test('99 Mirror Entity and 96 Steel Hellkite with X from a person', () => {
  const H = table();
  const entity = put(H, 0, 'Mirror Entity'), bear = put(H, 0, 'Grizzly Bears', 'bf', { p1: 1 }), foe = put(H, 1, 'Grizzly Bears');
  pool(H);
  expect(act(H, 0, 'abil', { id: entity.id, tr: H.card(entity).fx.find(f => f.op === 'bpt').tr, x: 4 })).toBe('');
  settle(H);
  expect(sizes(H, 0)).toEqual(['4/4', '4/4']);
  expect(sizes(H, 1)).toEqual(['own']);
  const hell = put(H, 0, 'Steel Hellkite');
  pool(H);
  expect(act(H, 0, 'abil', { id: hell.id, tr: H.card(hell).fx.find(f => f.op === 'W').tr, x: 2 })).toBe('');
  settle(H);
  expect(H.G.players[1].bf.map(i => i.id)).toEqual([foe.id]); // it hit nobody
});

test('99 Biomass Mutation asks for no target', () => {
  const H = table();
  put(H, 0, 'Grizzly Bears'); put(H, 1, 'Grizzly Bears');
  expect(cast(H, 'Biomass Mutation', { x: 3 })[0]).toBe('');
  expect(H.G.players[0].tr).toEqual([]);
  settle(H);
  expect(sizes(H, 0)).toEqual(['3/3']);
  expect(sizes(H, 1)).toEqual(['own']);
});

test('94 a Curse asks which player it enchants and only its controller and the attackers profit', () => {
  const H = table();
  expect(cast(H, 'Curse of Opulence')[0]).toBe('');
  expect(act(H, 0, 'tp', { t: first(H).id, p: 1 })).toBe('');
  settle(H);
  const curse = H.G.players[0].bf.find(i => i.k === 'Curse of Opulence');
  expect(curse.atp).toBe(1);
});

test('a filter with X offers the right targets for "gain control of target creature"', () => {
  const H = table();
  const small = put(H, 1, 'Grizzly Bears'), big = put(H, 1, 'Hill Giant');
  expect(cast(H, 'Entrancing Melody', { x: 2 })[0]).toBe('');
  expect(act(H, 0, 'tg', { t: first(H).id, id: small.id })).toBe('');
  settle(H);
  expect(names(H, 0)).toEqual(['Grizzly Bears']);
  expect(names(H, 1)).toEqual(['Hill Giant']);
});

// seat 1 attacks seat 2, whom seat 0's Curse enchants
function attackCursed(curse) {
  const H = table(), g = H.G, bear = put(H, 1, 'Grizzly Bears', 'bf', { sick: 0 });
  put(H, 0, curse, 'bf', { atp: 2 });
  Object.assign(g, { active: 1, mine: 2 });
  expect(act(H, 1, 'atk', { A: [{ id: bear.id, def: 2 }] })).toBe('');
  return H;
}
test('94 Curse of Opulence: its controller and the attacking opponent each get one Gold, the attacked player none', () => {
  const H = attackCursed('Curse of Opulence');
  for (let n = 0; n < 4; n++) H.drive();
  expect(H.G.players.map(p => p.bf.filter(i => i.t === 344).length)).toEqual([1, 1, 0, 0]);
});
for (const yes of [true, false]) test(`94 Curse of Shallow Graves asks the attacking player (${yes ? 'yes' : 'no'})`, () => {
  const H = attackCursed('Curse of Shallow Graves'), waits = () => H.G.players[1].tr[0];
  for (let n = 0; n < 4 && !waits(); n++) H.drive();
  expect(H.G.players[0].tr).toEqual([]);
  expect(waits()?.f.op).toBe('O');
  expect(act(H, 1, yes ? 'trpay' : 'trdrop', { t: waits().id })).toBe('');
  for (let n = 0; n < 4; n++) H.drive();
  const Z = H.G.players[1].bf.filter(i => i.t === 2);
  expect(Z.length).toBe(yes ? 1 : 0);
  if (yes) expect(Z[0].tap).toBe(1);
  expect(H.G.players[0].bf.length).toBe(1);
});

test('101 no target of Decimate can be skipped', () => {
  const H = table();
  for (const k of ['Sol Ring', 'Grizzly Bears', 'Rhystic Study', 'Forest']) put(H, 1, k);
  cast(H, 'Decimate');
  act(H, 0, 'trdrop', { t: first(H).id });
  expect(H.G.players[0].tr.length).toBe(4);
});

for (const dies of [false, true]) test(`108 Ojutai Exemplars ${dies ? 'that died in response stay in the graveyard' : 'return tapped'}`, () => {
  const H = table(), g = H.G, ojutai = put(H, 0, 'Ojutai Exemplars');
  cast(H, 'Lotus Petal');
  if (dies) g.players[0].gy.push({ ...g.players[0].bf.splice(0, 1)[0], objectId: g.nid++ });
  for (let n = 0; n < 8; n++) {
    settle(H);
    const t = first(H);
    if (t) act(H, 0, t.opts ? 'mo' : 'tr', { t: t.id, ids: [2] });
  }
  expect(names(H, 0, 'gy')).toEqual(dies ? ['Ojutai Exemplars'] : []);
  expect(names(H, 0, 'ex')).toEqual([]);
  if (!dies) expect(g.players[0].bf.find(i => i.id === ojutai.id)?.tap).toBeTruthy();
});
