// Requests 313 to 316 with a person: spells that copy themselves, spells from graveyards, locked abilities, restricted mana.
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

const battle = (H, seat, i, d) => {
  Object.assign(H.G, { active: seat, mine: 0, step: 'combatDamage', cb: { p: seat, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: seat }] });
  return H.drive();
};

const answer = (H, n, a) => { const r = act(H, 0, n, { t: first(H).id, ...a }); settle(H); return r; };

const lands = (H, k, n, seat = 0) => { for (let j = 0; j < n; j++) put(H, seat, k); };
const upkeep = (H, p) => {
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] });
  for (let n = 0; n < 4 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive();
};

const copies = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.tk || i.t != null);
const calm = H => { for (let n = 0; n < 4; n++) settle(H); };

const now = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id); // an answer replays the action on a fresh copy of the game
const pick = (H, seat, n) => {
  const P = H.G.prompts[0], i = typeof n === 'number' ? n : P.options.findIndex(o => o.startsWith(n));
  expect(P.t).toBe('rulePick'); expect(P.h).toBe(seat); expect(i).toBeGreaterThanOrEqual(0);
  const r = act(H, seat, 'rulePick', { seq: P.seq, pick: i });
  for (let k = 0; k < 4 && !H.G.prompts.length; k++) H.drive();
};
const count = (H, seat, n) => H.G.players[seat].bf.filter(i => H.view(seat) && (i.k === n || H.E?.card?.(i).n === n)).length;
const size = (H, seat, z = 'bf') => H.G.players[seat][z].length;
const pool0 = (H, p) => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };
const activate = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); settle(H); return r; };
const drive = H => { for (let n = 0; n < 6 && !H.G.prompts.length && !first(H); n++) H.drive(); };

// an opponent's turn, and seat 0 may respond
const theirs = H => { Object.assign(H.G, { active: 1, mine: 0, step: 'postcombatMain', tasks: [{ t: 'stp', p: 1, k: 5, w: [0] }] }); H.drive(); };

const seat = (H, n = 0) => H.G.players[n];
const walker = (H, k, n) => put(H, 0, k, 'bf', { loy: n });

const loyalty = (H, i, tr, g = {}) => activate(H, i, tr, g);
const top = (H, s, k) => { const i = put(H, s, k, 'lib'); const L = seat(H, s).lib; L.unshift(L.pop()); return i; };
const life = (H, s) => seat(H, s).life;

const dbg = H => JSON.stringify([H.G.prompts[0], first(H)?.f, H.G.stack.map(s => s.c.k)]);
const pw = (H, i) => { const c = H.view(0); return c && now(H, i)?.p1 || 0; };

const say = (H, name) => { const r = act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: name }); settle(H); return r; };

// what waits for whom: the prompt, or the first effect without a target
const wait = H => H.G.prompts[0] ? `P${H.G.prompts[0].h}:${H.G.prompts[0].title || H.G.prompts[0].n || ''}` : H.G.players.map(p => p.tr[0] && `T${p.i}:${p.tr[0].f.op}`).filter(Boolean)[0] || '-';
const run = H => { for (let n = 0; n < 8 && !H.G.prompts.length; n++) H.drive(); return wait(H); };
const ans = (H, s, n, a) => { const r = act(H, s, n, { t: H.G.players[s].tr[0]?.id, ...a }); return [r, run(H)]; };
const yes = (H, s, n = 0) => { const r = act(H, s, 'rulePick', { seq: H.G.prompts[0].seq, pick: n }); return [r, run(H)]; };

const ok = r => expect(r[0]).toBe('');

test('Chain Lightning: the player it hit may pay and aims the copy', () => {
  const H = table();
  put(H, 1, 'Mountain'); put(H, 1, 'Mountain');
  cast(H, 'Chain Lightning');
  run(H);
  ok(ans(H, 0, 'tp', { p: 1 }));
  expect(wait(H)).toStartWith('P1:');
  expect(H.view(0).prompts.some(P => P.h === 1 && P.options)).toBe(false); // only the seat that decides is asked
  ok(yes(H, 1));
  expect(wait(H)).toBe('T1:K');
  ok(ans(H, 1, 'tp', { p: 2 }));
  expect([life(H, 1), life(H, 2), life(H, 0)]).toEqual([37, 37, 40]);
  expect(seat(H, 1).bf.every(i => i.tap)).toBe(true);
  expect(names(H, 0, 'gy')).toEqual(['Chain Lightning']);
  expect([size(H, 1, 'gy'), size(H, 1, 'ex')]).toEqual([0, 0]);
  expect(wait(H)).toBe('-'); // player 2 has no mana and isn't asked
});

test('Chain Lightning: No, and too little mana', () => {
  for (const n of [2, 1]) {
    const H = table();
    for (let k = 0; k < n; k++) put(H, 1, 'Mountain');
    cast(H, 'Chain Lightning');
    run(H);
    ok(ans(H, 0, 'tp', { p: 1 }));
    if (n === 2) ok(yes(H, 1, 1));
    expect(wait(H)).toBe('-');
    expect(H.G.stack.length).toBe(0);
    expect(seat(H, 1).bf.some(i => i.tap)).toBe(false);
    expect(life(H, 1)).toBe(37);
  }
});

test('Chain of Vapor: a land for the copy, then the next controller is asked', () => {
  const H = table();
  const a = put(H, 0, 'Hill Giant'), b = put(H, 1, 'Sol Ring');
  put(H, 0, 'Island'); put(H, 1, 'Island');
  cast(H, 'Chain of Vapor');
  run(H);
  ok(ans(H, 0, 'tg', { id: a.id }));
  ok(yes(H, 0));
  expect(names(H, 0)).toEqual([]); // the Island is gone
  ok(ans(H, 0, 'tg', { id: b.id }));
  expect(names(H, 1, 'hand')).toEqual(['Sol Ring']);
  expect(wait(H)).toStartWith('P1:');
  ok(yes(H, 1, 1));
  expect(wait(H)).toBe('-');
});

test("Sevinne's Reclamation: a copy from the graveyard only", () => {
  for (const back of [true, false]) {
    const H = table();
    put(H, 0, 'Grizzly Bears', 'gy');
    const gp = put(H, 0, 'Goblin Piker', 'gy'), s = put(H, 0, "Sevinne's Reclamation", back ? 'gy' : 'hand');
    pool(H);
    act(H, 0, back ? 'gyc' : 'cast', back ? { id: s.id, g: {} } : { id: s.id, o: {} });
    run(H);
    ok(ans(H, 0, 'tc', { id: gp.id }));
    if (back) {
      expect(wait(H)).toStartWith('P0:');
      ok(yes(H, 0));
      ok(ans(H, 0, 'tc', { id: seat(H).gy.find(i => i.k === 'Grizzly Bears').id }));
      expect(names(H, 0)).toEqual(['Goblin Piker', 'Grizzly Bears']);
      expect(names(H, 0, 'ex')).toEqual(["Sevinne's Reclamation"]);
    } else {
      expect(wait(H)).toBe('-');
      expect(names(H, 0)).toEqual(['Goblin Piker']);
    }
  }
});

test('Memory Plunder: only opponents, the card goes back to its owner', () => {
  const H = table();
  const la = put(H, 1, 'Lava Axe', 'gy'), own = put(H, 0, 'Shock', 'gy');
  cast(H, 'Memory Plunder');
  run(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [own.id] });
  expect(names(H, 0, 'gy')).toContain('Shock');
  ok(ans(H, 0, 'pk', { ids: [la.id] }));
  ok(ans(H, 0, 'tp', { p: 2 }));
  expect(life(H, 2)).toBe(35);
  expect(names(H, 1, 'gy')).toEqual(['Lava Axe']);
  expect(size(H, 0, 'ex')).toBe(0);
});

test('Paralyze: stays tapped, {4} untaps it', () => {
  for (const pay of [true, false]) {
    const H = table();
    const c = put(H, 0, 'Shivan Dragon', 'bf', { tap: 1 }), z = put(H, 1, 'Paralyze');
    z.at = c.id; H.G.at = 1;
    for (let n = 0; n < 4; n++) put(H, 0, 'Mountain');
    upkeep(H, 0);
    expect(wait(H)).toStartWith('P0:');
    expect(now(H, c).tap).toBe(1);
    ok(yes(H, 0, pay ? 0 : 1));
    expect(!!now(H, c).tap).toBe(!pay);
    expect(seat(H).bf.filter(i => i.k === 'Mountain' && i.tap).length).toBe(pay ? 4 : 0);
  }
});

test("Faith's Fetters leaves mana abilities, Petrify nothing", () => {
  for (const [k, mana] of [["Faith's Fetters", 1], ['Petrify', 0]]) {
    const H = table();
    const e = put(H, 0, 'Llanowar Elves'), s = put(H, 0, 'Prodigal Sorcerer');
    for (const x of [e, s]) put(H, 1, k).at = x.id;
    H.G.at = 1; H.G.an = (H.G.an || 0) + 1;
    activate(H, s, 'a|T');
    expect(!!now(H, s).tap).toBe(false);
    expect(first(H)).toBeUndefined();
    act(H, 0, 'tap', { id: e.id });
    expect(Object.values(seat(H).pool).reduce((a, b) => a + b, 0)).toBe(mana);
  }
});

test('Geosurge and Omen Hawker: mana for some things only', () => {
  const H = table();
  cast(H, 'Geosurge');
  run(H);
  H.G.players[0].pool = { 'R#Artifact/Creature#s': 7 };
  const b = put(H, 0, 'Lightning Bolt', 'hand'), g = put(H, 0, 'Hill Giant', 'hand');
  act(H, 0, 'cast', { id: b.id, o: {} }); run(H);
  expect(names(H, 0, 'hand')).toContain('Lightning Bolt');
  act(H, 0, 'cast', { id: g.id, o: {} }); run(H);
  expect(names(H, 0)).toContain('Hill Giant');
  expect(seat(H).pool['R#Artifact/Creature#s']).toBe(3);
  const W = table();
  put(W, 0, 'Omen Hawker');
  const o = put(W, 0, 'Opt', 'hand');
  act(W, 0, 'cast', { id: o.id, o: {} }); run(W);
  expect(names(W, 0, 'hand')).toContain('Opt');
  const m = put(W, 0, 'Azure Mage');
  put(W, 0, 'Island'); put(W, 0, 'Island');
  activate(W, m, W.view(0) && 'a3U|'); calm(W);
  expect(size(W, 0, 'hand')).toBe(2);
});

test('Anger of the Gods and Whip of Erebos', () => {
  const H = table();
  put(H, 1, 'Hill Giant'); const w = put(H, 0, 'Whip of Erebos'), d = put(H, 0, 'Shivan Dragon', 'gy');
  pool(H);
  activate(H, w, 'a2BB|T');
  if (first(H)) ok(ans(H, 0, 'tc', { id: d.id }));
  expect(names(H, 0)).toContain('Shivan Dragon');
  cast(H, 'Anger of the Gods'); run(H);
  expect(names(H, 1, 'ex')).toEqual(['Hill Giant']);
  cast(H, 'Wrath of God'); run(H);
  expect(names(H, 0, 'ex')).toEqual(['Shivan Dragon']);
});

test('mana left over from a restricted source keeps its restriction', () => {
  // Rod of Ruin costs {3}: Sol Ring and Omen Hawker pay it, one {U} for abilities is left
  let H = table();
  put(H, 0, 'Omen Hawker'); put(H, 0, 'Sol Ring');
  const rod = put(H, 0, 'Rod of Ruin');
  expect(activate(H, rod, 'a3|T')).toBe('');
  act(H, 0, 'tp', { t: first(H).id, p: 1 }); settle(H);
  expect(H.G.players[0].pool['CU##a']).toBe(1);
  const spell = put(H, 0, 'Merfolk of the Pearl Trident', 'hand');
  act(H, 0, 'cast', { id: spell.id, o: {} }); settle(H);
  expect(names(H, 0, 'hand')).toEqual(['Merfolk of the Pearl Trident']);
  // Vedalken Engineer: artifact spells and abilities of artifacts
  H = table();
  put(H, 0, 'Vedalken Engineer');
  const [ring, goblin, axe] = ['Sol Ring', 'Raging Goblin', 'Bonesplitter'].map(k => put(H, 0, k, 'hand'));
  for (const c of [ring, goblin, axe]) { act(H, 0, 'cast', { id: c.id, o: {} }); settle(H); }
  expect(names(H, 0)).toEqual(['Bonesplitter', 'Sol Ring', 'Vedalken Engineer']);
  expect(names(H, 0, 'hand')).toEqual(['Raging Goblin']);
});
