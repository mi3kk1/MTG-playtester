// CR 601.2b–c: a person chooses modes and targets while casting, so the others see them before they can respond.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'AIMING', opts: {}, players: ['A', 'B', 'C'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 0, mine: 1, step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0 });
  return H;
}
function put(H, seat, k, z = 'bf') {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
function cast(H, k, o = {}) {
  const i = put(H, 0, k, 'hand');
  H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9 };
  expect(act(H, 0, 'cast', { id: i.id, o })).toBe('');
  return i;
}
const first = H => H.G.players[0].tr[0];

test('the target is chosen before the spell can be answered, and the others see it', () => {
  const H = table(), g = H.G;
  const study = put(H, 1, 'Rhystic Study'), other = put(H, 2, 'Rhystic Study');
  cast(H, 'Demystify');
  H.drive();
  expect(g.stack.length).toBe(1);
  expect(first(H).ann).toBe(g.stack[0].id);
  expect(act(H, 0, 'tg', { t: first(H).id, id: study.id })).toBe('');
  expect(g.stack.length).toBe(1);
  for (const seat of [1, 2]) expect(H.view(seat).stack[0].fx[0].tg).toBe(study.id);
  expect(g.log.some(l => l.s.includes('Demystify targets Rhystic Study'))).toBe(true);
  H.drive();
  expect(g.players[0].tr).toEqual([]); // not asked again
  expect(g.players[1].gy.map(i => i.k)).toEqual(['Rhystic Study']);
  expect(g.players[2].bf.map(i => i.id)).toEqual([other.id]);
});

test('a target that left makes the spell do nothing, also its other effects', () => {
  const H = table(), g = H.G, A = g.players[0];
  const bear = put(H, 1, 'Grizzly Bears');
  put(H, 1, 'Llanowar Elves');
  cast(H, 'Swords to Plowshares');
  act(H, 0, 'tg', { t: first(H).id, id: bear.id });
  g.players[1].hand.push({ ...g.players[1].bf.splice(0, 1)[0], objectId: g.nid++ }); // a new object in another zone
  H.drive();
  expect(g.players[1].life).toBe(40);
  expect(g.players[1].bf.map(i => i.k)).toEqual(['Llanowar Elves']);
  expect(A.gy.map(i => i.k)).toEqual(['Swords to Plowshares']);
  expect(A.tr).toEqual([]);
});

test('modes are chosen while casting too', () => {
  const H = table(), g = H.G;
  put(H, 1, 'Sol Ring');
  const bear = put(H, 1, 'Grizzly Bears');
  cast(H, 'Abrade');
  expect(first(H).f.op).toBe('mo');
  expect(act(H, 0, 'mo', { t: first(H).id, ids: [0] })).toBe('');
  expect(first(H).ann).toBe(g.stack[0].id);
  expect(act(H, 0, 'tg', { t: first(H).id, id: bear.id })).toBe('');
  expect(H.view(1).stack[0].fx.map(f => [f.op, f.tg])).toEqual([['K', bear.id]]);
  H.drive();
  expect(g.players[1].bf.map(i => i.k)).toEqual(['Sol Ring']);
  expect(g.players[0].tr).toEqual([]);
});

test('an Aura names its target while it is cast and goes to the graveyard without it', () => {
  for (const gone of [false, true]) {
    const H = table(), g = H.G;
    const bear = put(H, 1, 'Grizzly Bears');
    put(H, 2, 'Grizzly Bears');
    cast(H, 'Pacifism');
    expect(act(H, 0, 'tg', { t: first(H).id, id: bear.id })).toBe('');
    expect(H.view(2).stack[0].fx[0].tg).toBe(bear.id);
    if (gone) g.players[1].hand.push({ ...g.players[1].bf.splice(0)[0], objectId: g.nid++ });
    H.drive();
    expect(g.players[0].tr).toEqual([]);
    if (gone) expect(g.players[0].gy.map(i => i.k)).toEqual(['Pacifism']);
    else expect(g.players[0].bf[0].at).toBe(bear.id);
  }
});

test('what is chosen on resolution stays a choice on resolution', () => {
  const H = table(), g = H.G, A = g.players[0];
  A.gy.push(...['Grizzly Bears', 'Llanowar Elves'].map(k => ({ k, id: g.nid++, objectId: g.nid++, o: 0, c: 0 })));
  cast(H, 'Grapple with the Past');
  expect(A.tr).toEqual([]);
  H.drive();
  expect(A.tr[0]?.f.op).toBe('h');
});

test('a seat that runs out of time while choosing leaves no half-cast spell', () => {
  const H = table(), g = H.G;
  put(H, 1, 'Rhystic Study');
  cast(H, 'Demystify');
  H.away(0, 'time');
  H.drive();
  expect(g.stack).toEqual([]);
  expect(g.players[0].tr).toEqual([]);
  expect(g.players[1].gy.map(i => i.k)).toEqual(['Rhystic Study']);
});

test('a copy keeps the target or gets a new one, and is shown with it', () => {
  for (const other of [false, true]) {
    const H = table(), g = H.G;
    const bear = put(H, 1, 'Grizzly Bears'), elf = put(H, 2, 'Llanowar Elves');
    cast(H, 'Lightning Bolt');
    act(H, 0, 'tg', { t: first(H).id, id: bear.id });
    g.fullPriority = { 0: 1 };
    expect(H.drive()).toBe('stack');
    cast(H, 'Fury Storm');
    for (let n = 0; n < 8 && !first(H); n++) if (H.drive() === 'stack') act(H, 0, 'ok');
    g.fullPriority = {};
    const copy = g.stack.find(s => s.copy && s.c.k === 'Lightning Bolt');
    expect(first(H).ann).toBe(copy.id);
    expect(copy.fx[0].tg).toBe(bear.id);
    if (other) expect(act(H, 0, 'tg', { t: first(H).id, id: elf.id })).toBe('');
    else expect(act(H, 0, 'pk', { t: first(H).id, ids: [] })).toBe('');
    expect(H.view(1).stack.find(s => s.id === copy.id).fx[0].tg).toBe(other ? elf.id : bear.id);
    expect(g.stack.find(s => !s.copy && s.c.k === 'Lightning Bolt').fx[0].tg).toBe(bear.id);
    H.drive();
    expect(g.players[1].bf).toEqual([]);
    expect(g.players[2].bf.length).toBe(other ? 0 : 1);
    expect(g.players[0].tr).toEqual([]);
  }
});

test('a seat that leaves after choosing keeps its target', () => {
  const H = table(), g = H.G;
  const study = put(H, 1, 'Rhystic Study');
  put(H, 2, 'Rhystic Study');
  cast(H, 'Demystify');
  act(H, 0, 'tg', { t: first(H).id, id: study.id });
  H.away(0, 'time');
  H.drive();
  expect(g.players[1].gy.map(i => i.k)).toEqual(['Rhystic Study']);
  expect(g.players[2].bf.length).toBe(1);
});

test('heroic counts an Aura spell once', () => {
  const H = table(), g = H.G;
  const hero = put(H, 0, 'Hero of Iroas');
  cast(H, 'Ethereal Armor');
  act(H, 0, 'tg', { t: first(H).id, id: hero.id });
  for (let n = 0; n < 4; n++) H.drive();
  expect(hero.p1).toBe(1);
  expect(g.players[0].bf.find(i => i.k === 'Ethereal Armor').at).toBe(hero.id);
});

test('"return target permanent you control" names its target while casting; "return a creature" waits', () => {
  const H = table(), g = H.G, A = g.players[0];
  const bear = put(H, 0, 'Grizzly Bears'), other = put(H, 1, 'Sol Ring');
  put(H, 0, 'Forest');
  cast(H, 'Narrow Escape');
  expect(first(H).ann).toBe(g.stack[0].id);
  expect(act(H, 0, 'tg', { t: first(H).id, id: bear.id })).toBe('');
  expect(H.view(1).stack[0].fx[0].tg).toBe(bear.id);
  H.drive();
  expect(A.hand.map(i => i.k)).toEqual(['Grizzly Bears']);
  expect(A.life).toBe(44);
  expect(g.players[1].bf.map(i => i.id)).toEqual([other.id]);
  // its target left: no life either
  const late = put(H, 0, 'Grizzly Bears');
  cast(H, 'Narrow Escape');
  act(H, 0, 'tg', { t: first(H).id, id: late.id });
  A.gy.push({ ...A.bf.splice(A.bf.findIndex(i => i.id === late.id), 1)[0], objectId: g.nid++ });
  H.drive();
  expect(A.life).toBe(44);
  put(H, 0, 'Grizzly Bears');
  cast(H, 'Time Wipe');
  expect(A.tr).toEqual([]); // not a target: chosen on resolution
});

test('"target opponent may …" names the opponent while casting', () => {
  const H = table(), g = H.G;
  cast(H, 'Risk Factor');
  expect(first(H).ann).toBe(g.stack[0].id);
  expect(act(H, 0, 'tp', { t: first(H).id, p: 2 })).toBe('');
  expect(H.view(1).stack[0].fx[0].tf).toBe(2);
});
