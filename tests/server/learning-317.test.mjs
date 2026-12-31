// Requests 317 to 320 with a person: tapping lands by hand, triggers for mana, a token for a chosen player, "If you don't".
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

const own = (H, seat, k) => H.G.players[seat].bf.find(i => i.k === k);
const toks = (H, seat) => H.G.players[seat].bf.filter(i => i.t != null).length;
const drain = H => { for (let n = 0; n < 12 && !H.G.prompts.length && !first(H); n++) { for (const s of H.open?.() ?? []) if (H.G.stack.length || H.G.players.some(p => p.tr.length)) act(H, s, 'pass'); H.drive(); } };

test('Mana Flare: tapped by hand a land gives two mana', () => {
  const H = table(); put(H, 1, 'Mana Flare'); const f = put(H, 0, 'Forest');
  act(H, 0, 'tap', { id: f.id }); expect(H.G.players[0].pool.G).toBe(2);
  act(H, 0, 'tap', { id: f.id }); expect(H.G.players[0].pool.G).toBe(0); expect(now(H, f).tap).toBe(0);
});
test('Manabarbs: 1 damage for a land tapped by hand, and the tap can’t be taken back', () => {
  const H = table(), l = life(H); put(H, 1, 'Manabarbs'); const f = put(H, 0, 'Forest');
  act(H, 0, 'tap', { id: f.id }); drain(H); expect(life(H)).toBe(l - 1);
  act(H, 0, 'tap', { id: f.id }); expect(now(H, f).tap).toBe(1); expect(H.G.players[0].pool.G).toBe(1); drain(H); expect(life(H)).toBe(l - 1);
});
test('Manabarbs: lands tapped for a spell', () => {
  const H = table(), l = life(H); put(H, 0, 'Manabarbs'); lands(H, 'Forest', 2); const i = put(H, 0, 'Grizzly Bears', 'hand');
  act(H, 0, 'cast', { id: i.id, o: {} }); for (let n = 0; n < 6; n++) { settle(H); drain(H); }
  expect(life(H)).toBe(l - 2); expect(own(H, 0, 'Grizzly Bears')).toBeTruthy();
});
test('Contamination: by hand a Forest gives {B}, Naked Singularity {B} as well', () => {
  for (const k of ['Contamination', 'Naked Singularity']) { const H = table(); put(H, 1, k); const f = put(H, 0, 'Forest'); act(H, 0, 'tap', { id: f.id }); expect(H.G.players[0].pool).toMatchObject({ B: 1 }); }
});
test('Contamination: a green spell can’t be paid', () => {
  const H = table(); put(H, 1, 'Contamination'); lands(H, 'Forest', 3); const i = put(H, 0, 'Grizzly Bears', 'hand');
  act(H, 0, 'cast', { id: i.id, o: {} }); expect(H.G.players[0].hand.length).toBe(1); expect(H.G.stack.length).toBe(0);
});
test('Forsaken Monument: a pain land tapped by hand asks which mana', () => {
  for (const [k, n] of [[0, 2], [1, 1]]) {
    const H = table(); put(H, 0, 'Forsaken Monument'); const f = put(H, 0, 'Battlefield Forge');
    act(H, 0, 'tap', { id: f.id }); expect(H.G.prompts[0]?.options.length).toBe(2); pick(H, 0, k);
    const pool = H.G.players[0].pool; expect(Object.values(pool).reduce((a, b) => a + b, 0)).toBe(n); expect(now(H, f).tap).toBe(1);
    expect(pool.C || 0).toBe(k ? 0 : 2);
  }
});
test('Forbidden Orchard: you choose the opponent who gets the Spirit', () => {
  const H = table(), o = put(H, 0, 'Forbidden Orchard'); act(H, 0, 'tap', { id: o.id }); drive(H);
  expect(first(H)).toBeTruthy(); answer(H, 'tp', { p: 0 }); expect(toks(H, 0)).toBe(0);
  if (first(H)) answer(H, 'tp', { p: 2 }); drain(H); expect([0, 1, 2, 3].map(s => toks(H, s))).toEqual([0, 0, 1, 0]);
});
test('Hunted Phantasm: five Goblins for the chosen opponent', () => {
  const H = table(); cast(H, 'Hunted Phantasm'); settle(H); drive(H); expect(first(H)).toBeTruthy(); answer(H, 'tp', { p: 3 }); drain(H);
  expect([0, 1, 2, 3].map(s => toks(H, s))).toEqual([0, 0, 0, 5]);
});
test('Emeritus of Truce: any player, yourself too', () => {
  const H = table(); cast(H, 'Emeritus of Truce'); settle(H); drive(H); answer(H, 'tp', { p: 0 }); drain(H); expect(toks(H, 0)).toBe(1);
});
test('Treasure Nabber takes the opponent’s artifact', () => {
  const H = table(), s = put(H, 0, 'Sol Ring'); put(H, 1, 'Treasure Nabber'); act(H, 0, 'tap', { id: s.id }); drain(H);
  expect(own(H, 1, 'Sol Ring')).toBeTruthy(); expect(own(H, 0, 'Sol Ring')).toBeFalsy(); expect(H.G.players[0].pool.C).toBe(2);
});
test('Yawgmoth Demon: the artifact, or tapped and 2 damage', () => {
  for (const yes of [1, 0]) {
    const H = table(), l = life(H), d = put(H, 0, 'Yawgmoth Demon'), m = put(H, 0, 'Darksteel Relic'); upkeep(H, 0);
    for (let n = 0; n < 6 && !H.G.prompts.length; n++) { drain(H); H.drive(); }
    expect(H.G.prompts[0]?.options.length).toBe(2); pick(H, 0, yes ? 0 : 1); drain(H);
    expect(!!own(H, 0, 'Darksteel Relic')).toBe(!yes); expect(life(H)).toBe(yes ? l : l - 2); expect(now(H, d).tap || 0).toBe(yes ? 0 : 1);
  }
});
test('Yawgmoth Demon without an artifact: no question', () => {
  const H = table(), l = life(H); put(H, 0, 'Yawgmoth Demon'); upkeep(H, 0); for (let n = 0; n < 6 && life(H) === l; n++) { drain(H); H.drive(); }
  expect(life(H)).toBe(l - 2);
});
test('Extraplanar Lens: you may exile a land of yours, not an opponent’s', () => {
  const H = table(), a = put(H, 0, 'Forest'), b = put(H, 0, 'Forest'), c = put(H, 1, 'Forest'); cast(H, 'Extraplanar Lens'); settle(H); drive(H);
  expect(first(H)).toBeTruthy(); answer(H, 'trpay', { g: {} }); if (first(H)) answer(H, 'tg', { id: c.id }); expect(H.G.players[1].bf.length).toBe(1);
  if (first(H)) answer(H, 'tg', { id: a.id }); drain(H); expect(H.G.players[0].ex.length).toBe(1);
  pool0(H, {}); act(H, 0, 'tap', { id: b.id }); expect(H.G.players[0].pool.G).toBe(2);
});

test('a mana ability with a cost of its own taps the land for mana, too', () => {
  // Manabarbs: four Forests and Castle Garenbrig are five lands tapped for mana
  let H = table();
  put(H, 1, 'Manabarbs');
  const castle = put(H, 0, 'Castle Garenbrig');
  for (let k = 0; k < 4; k++) put(H, 0, 'Forest');
  expect(act(H, 0, 'abil', { id: castle.id, tr: 'a2GG|T', o: {} })).toBe('');
  settle(H);
  expect(H.G.players[0].life).toBe(35);
  // Mana Flare: one more {G} from Nykthos
  H = table();
  put(H, 1, 'Mana Flare');
  let nyx = put(H, 0, 'Nykthos, Shrine to Nyx');
  put(H, 0, 'Forest'); put(H, 0, 'Llanowar Elves');
  act(H, 0, 'abil', { id: nyx.id, tr: 'a2|T', o: {} }); settle(H);
  expect(H.G.players[0].pool.G).toBe(2);
  // Contamination: one {B}, whatever the devotion
  H = table();
  put(H, 1, 'Contamination');
  nyx = put(H, 0, 'Nykthos, Shrine to Nyx');
  put(H, 0, 'Forest'); put(H, 0, 'Forest'); put(H, 0, 'Leatherback Baloth');
  act(H, 0, 'abil', { id: nyx.id, tr: 'a2|T', o: {} }); settle(H);
  expect(Object.entries(H.G.players[0].pool).filter(([, n]) => n)).toEqual([['B', 1]]);
});

test('Naked Singularity: a land with two types offers both colors', () => {
  const H = table();
  put(H, 1, 'Naked Singularity');
  const land = put(H, 0, 'Tropical Island');
  act(H, 0, 'tap', { id: land.id }); settle(H);
  expect(H.G.players[0].pool.BG).toBe(1);
});

test('the question names one artifact, however many you have', () => {
  const H = table();
  put(H, 0, 'Yawgmoth Demon'); put(H, 0, 'Sol Ring'); put(H, 0, 'Bonesplitter');
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p: 0 }] });
  for (let n = 0; n < 6 && !H.G.prompts.length; n++) H.drive();
  expect(H.G.prompts[0].title).toBe('Yawgmoth Demon: you may sacrifice an artifact.');
});
