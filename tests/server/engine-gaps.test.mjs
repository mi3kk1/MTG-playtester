// Engine findings E1 to E11 of the card review with a person at the table (the computer's side: tests/sc-engine-gaps.js).
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'GAPS', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
function cast(H, k, a = {}) {
  const i = put(H, 0, k, 'hand');
  H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  return [act(H, 0, 'cast', { id: i.id, o: {}, ...a }), i];
}
const first = H => H.G.players[0].tr[0];
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const settle = H => { for (let n = 0; n < 8 && (!n || !first(H) && !H.G.prompts.length); n++) H.drive(); };
// every id in no must be refused, yes is accepted
function choose(H, no, yes, n = 'tg') {
  const t = first(H);
  expect(t).toBeDefined();
  for (const i of no) {
    act(H, 0, n, { t: t.id, id: i.id });
    expect(first(H)?.id).toBe(t.id);
  }
  act(H, 0, n, { t: t.id, id: yes.id });
  expect(first(H)?.id).not.toBe(t.id);
  settle(H);
  expect(H.G.fault).toBeFalsy();
}

test('E1 "target creature" gets the counters whoever controls it; "you control" stays your own', () => {
  let H = table();
  const theirs = put(H, 1, 'Hill Giant'), hex = put(H, 1, 'Slippery Bogle');
  expect(cast(H, "Battlegrowth")[0]).toBe('');
  choose(H, [hex], theirs);
  expect(theirs.p1).toBe(1);
  H = table();
  const mine = put(H, 0, 'Merfolk of the Pearl Trident'), other = put(H, 1, 'Merfolk of the Pearl Trident');
  cast(H, 'Jade Bearer');
  settle(H);
  choose(H, [other], mine);
  expect(mine.p1).toBeGreaterThan(0);
  expect(other.p1).toBeFalsy();
});

test("E1 Hunter of Eyeblights: only a creature you don't control", () => {
  const H = table(), mine = put(H, 0, 'Grizzly Bears'), theirs = put(H, 2, 'Hill Giant');
  cast(H, 'Hunter of Eyeblights');
  settle(H);
  choose(H, [mine], theirs);
  expect(theirs.p1).toBe(1);
});

test('E2 an Aura cast on a creature that gains protection in response does nothing', () => {
  const H = table(), bear = put(H, 1, 'Grizzly Bears');
  expect(cast(H, 'Pacifism')[0]).toBe('');
  act(H, 0, 'tg', { t: first(H).id, id: bear.id });
  (bear.gx ??= []).push('N:pr2,White');
  settle(H);
  expect(names(H, 0, 'gy')).toEqual(['Pacifism']);
  expect(names(H, 0)).toEqual([]);
});

test('E4 Mayhem Devil sacrificed by its own controller asks for a target', () => {
  const H = table(), giant = put(H, 1, 'Hill Giant'), devil = put(H, 0, 'Mayhem Devil'), altar = put(H, 0, "Ashnod's Altar");
  const tr = H.card(altar).fx.find(f => f.tr.includes('S!Creature')).tr;
  act(H, 0, 'abil', { id: altar.id, tr, sacs: [devil.id] });
  settle(H);
  expect(names(H, 0, 'gy')).toEqual(['Mayhem Devil']);
  expect(first(H)?.n).toBe('Mayhem Devil');
  choose(H, [], giant);
  expect(giant.dmg).toBe(1);
});

test('E5 two spells on the stack: the person picks the one to copy', () => {
  for (const pick of ['Hieroglyphic Illumination', "Jace's Ingenuity"]) {
    const H = table(), g = H.G;
    g.fullPriority = { 0: 1 };
    for (const k of ['Hieroglyphic Illumination', "Jace's Ingenuity", 'Twincast']) {
      expect(cast(H, k)[0]).toBe('');
      expect(H.drive()).toBe('stack');
    }
    expect(g.stack.length).toBe(3);
    // only Twincast resolves
    let P;
    for (let n = 0; n < 8 && !P; n++) {
      if (H.drive() === 'stack') act(H, 0, 'ok');
      P = H.view(0).prompts[0];
    }
    expect(P?.t).toBe('rulePick');
    expect(P.options).toEqual(["Jace's Ingenuity (A)", 'Hieroglyphic Illumination (A)']);
    expect(act(H, 0, 'rulePick', { seq: P.seq, pick: P.options.findIndex(o => o.startsWith(pick)) })).toBe('');
    H.drive(); // the decision restores the state, so read H.G again
    expect(H.G.stack.map(s => s.c.k)).toEqual(['Hieroglyphic Illumination', "Jace's Ingenuity", pick]);
    expect(H.G.stack[2].copy).toBe(1);
    expect(H.G.log.filter(l => /copies/.test(l.s)).map(l => l.s)).toEqual([`Twincast copies ${pick}.`]);
  }
});

test('E6 one card from a graveyard: type and side', () => {
  let H = table();
  const chamber = put(H, 0, 'Conversion Chamber'), forest = put(H, 1, 'Forest', 'gy'), ring = put(H, 1, 'Sol Ring', 'gy');
  H.G.players[0].pool = { C: 2 };
  act(H, 0, 'abil', { id: chamber.id, tr: 'a2|T' });
  settle(H);
  choose(H, [forest], ring, 'tc');
  expect(names(H, 1, 'ex')).toEqual(['Sol Ring']);
  H = table();
  const own = put(H, 0, 'Forest', 'gy'), theirs = put(H, 2, 'Forest', 'gy');
  cast(H, 'Scavenging Harpy');
  settle(H);
  choose(H, [own], theirs, 'tc');
  expect([names(H, 0, 'gy'), names(H, 2, 'gy')]).toEqual([['Forest'], []]);
});

test("E8 War Squeak: only an opponent's creature can't block", () => {
  const H = table(), mine = put(H, 0, 'Grizzly Bears'), theirs = put(H, 1, 'Hill Giant');
  cast(H, 'War Squeak');
  choose(H, [], mine);
  choose(H, [mine], theirs);
  expect(theirs.kw).toContain('j');
  expect(mine.kw || '').not.toContain('j');
});

test('E11 an Aura can only be cast on what it may enchant', () => {
  const cases = [
    ['Accelerated Evolution', [[1, 'Hill Giant']], [0, 'Grizzly Bears']],
    ['Betrayal', [[0, 'Grizzly Bears']], [1, 'Hill Giant']],
    ['Threads of Disloyalty', [[1, 'Serra Angel']], [1, 'Grizzly Bears']],
    ['Roots', [[1, 'Serra Angel']], [1, 'Hill Giant']],
    ["Runner's Bane", [[1, 'Serra Angel']], [1, 'Hill Giant']],
    ['Utopia Sprawl', [[0, 'Plains']], [0, 'Forest']],
    ['Ossification', [[0, 'Command Tower'], [1, 'Plains']], [0, 'Plains']],
    ['Lightwheel Enhancements', [[0, 'Sol Ring']], [0, "Smuggler's Copter"]],
    ['Confiscate', [], [1, 'Sol Ring']],
    ['Pacifism', [[1, 'Sol Ring']], [1, 'Hill Giant']],
  ];
  for (const [aura, no, [seat, k]] of cases) {
    const H = table(), bad = no.map(([s, n]) => put(H, s, n)), good = put(H, seat, k);
    const [err, i] = cast(H, aura);
    expect([aura, err]).toEqual([aura, '']);
    choose(H, bad, good);
    const P = H.G.prompts[0]; // Utopia Sprawl: the color is chosen as it enters
    if (P?.t === 'rulePick') { act(H, 0, 'rulePick', { seq: P.seq, pick: 4 }); H.drive(); }
    const at = H.G.players.flatMap(p => p.bf).find(x => x.id === i.id)?.at;
    expect([aura, at]).toEqual([aura, good.id]);
  }
}, 20000);

test('E11 the target must still be legal when the Aura resolves', () => {
  const H = table(), giant = put(H, 1, 'Hill Giant');
  cast(H, 'Roots');
  act(H, 0, 'tg', { t: first(H).id, id: giant.id });
  giant.kw = 'F';
  settle(H);
  expect(names(H, 0, 'gy')).toEqual(['Roots']);
});
