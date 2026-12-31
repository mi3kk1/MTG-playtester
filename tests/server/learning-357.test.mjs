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

const m1 = i => Math.max(0, -(i?.p1 || 0));
const zone = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'hand', 'gy', 'ex', 'lib']) if (p[z].some(x => x.id === i.id)) return z; };
const finish = H => { for (let n = 0; n < 12; n++) { H.drive(); if (H.G.prompts.length || first(H)) return; if (H.G.stack.length) act(H, 0, 'pass'); } };
const kickCast = (H, k, ch, g = {}) => { const r = cast(H, k, { o: { kick: 1, ch } }); return r; };
const gy = (H, s, ...L) => L.map(k => put(H, s, k, 'gy'));
const target = (H, i) => answer(H, 'tg', { id: i.id });

const hand = (H, s = 0) => H.G.players[s].hand.length;
const yes = (H, g = {}) => { const r = answer(H, 'trpay', { g }); finish(H); return r; };
const no = H => { answer(H, 'trdrop', { g: '|' }); finish(H); };
const hit = (H, i, d = 1) => {
  Object.assign(H.G, { active: 0, mine: 0, step: 'combatDamage', cb: { p: 0, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 0 }] });
  for (let n = 0; n < 8 && !H.G.prompts.length && !first(H) && H.G.cb; n++) H.drive();
};

const many = (H, n, k, z = 'bf', s = 0) => Array.from({ length: n }, () => put(H, s, k, z));
const at = (H, i) => ['bf', 'gy', 'hand', 'ex', 'lib'].find(z => H.G.players.some(p => p[z].some(x => x.id === i.id)));
const X = (H, k, ch, x) => cast(H, k, { o: { ch, ...(x == null ? {} : { x, xv: x }) }, ...(x == null ? {} : { x, xv: x }) });
const ids = L => L.map(i => i.id);
const gyc = (H, i, g = {}) => { pool(H); const r = act(H, 0, 'gyc', { id: i.id, g }); finish(H); return r; };
const picks = (H, L) => { const r = act(H, 0, 'pk', { t: first(H).id, ids: ids(L) }); finish(H); return r; };
const cost = (H, p) => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };

test('the Treasure that is sacrificed for the cost gives no mana', () => {
  const H = table(), [w] = gy(H, 0, 'Wickerfolk Indomitable');
  cost(H, { B: 3 });
  const t = put(H, 0, 'x', 'bf', { k: undefined, t: 45, tk: 1 }), b = put(H, 0, 'Grizzly Bears');
  act(H, 0, 'gyc', { id: w.id, g: { S: [t.id] } });
  finish(H);
  expect(names(H, 0, 'gy')).toContain('Wickerfolk Indomitable');
  act(H, 0, 'gyc', { id: w.id, g: { S: [b.id] } });
  finish(H);
  expect(names(H, 0, 'bf')).toContain('Wickerfolk Indomitable');
  expect(now(H, t)).toBeUndefined();
  expect(life(H, 0)).toBe(38);
});

test('Kess: once each own turn, with a target, exiled afterwards', () => {
  const H = table();
  put(H, 0, 'Kess, Dissident Mage');
  const [s, d] = gy(H, 0, 'Shock', 'Divination'), x = put(H, 1, 'Hill Giant'), c = put(H, 1, 'Grizzly Bears');
  gyc(H, s);
  if (first(H)) { target(H, c); finish(H); }
  expect(names(H, 0, 'ex')).toEqual(['Shock']);
  expect(now(H, c)).toBeUndefined();
  gyc(H, d);
  expect(names(H, 0, 'gy')).toEqual(['Divination']);
  expect(now(H, x)).toBeDefined();
});

test('Muldrotha: the player chooses the type of a card with two', () => {
  const H = table();
  put(H, 0, 'Muldrotha, the Gravetide');
  const [o, b, s, f] = gy(H, 0, 'Ornithopter', 'Grizzly Bears', 'Sol Ring', 'Forest');
  pool(H);
  act(H, 0, 'gyc', { id: o.id, g: {} });
  pick(H, 0, 'Artifact');
  finish(H);
  expect(names(H, 0, 'bf')).toContain('Ornithopter');
  gyc(H, s);
  expect(names(H, 0, 'gy')).toContain('Sol Ring');
  gyc(H, b);
  expect(names(H, 0, 'bf')).toContain('Grizzly Bears');
  act(H, 0, 'land', { id: f.id });
  finish(H);
  expect(names(H, 0, 'bf')).toContain('Forest');
});

test('Kotis: three other cards are exiled, never the card itself', () => {
  const H = table();
  put(H, 0, 'Kotis, Sibsig Champion');
  const [c, a, b] = gy(H, 0, 'Hill Giant', 'Shock', 'Shock');
  gyc(H, c, { G: ids([c, a, b]) });
  expect(names(H, 0, 'bf')).not.toContain('Hill Giant');
  gy(H, 0, 'Divination');
  gyc(H, c, { G: ids([c, a, b]) });
  expect(names(H, 0, 'bf')).toContain('Hill Giant');
  expect(names(H, 0, 'ex').length).toBe(3);
});

test('Quistis Trepe: any graveyard, mana of any type, and nothing without mana', () => {
  for (const g of [2, 3]) {
    const H = table(), [d, x] = gy(H, 1, 'Divination', 'Hill Giant');
    cast(H, 'Quistis Trepe');
    finish(H);
    cost(H, { G: g });
    const n = hand(H);
    picks(H, [x]);
    expect(!!first(H)).toBe(g === 3); // a card that can't be paid for isn't offered
    if (g === 3) picks(H, [d]);
    expect(names(H, 1, 'ex')).toEqual(g === 3 ? ['Divination'] : []);
    expect(names(H, 1, 'gy').length).toBe(g === 3 ? 1 : 2);
    expect(hand(H)).toBe(g === 3 ? n + 2 : n);
  }
});

test('Helmut Zemo: the counter only after casting', () => {
  for (const use of [true, false]) {
    const H = table(), h = put(H, 0, 'Helmut Zemo, Mastermind'), [d] = gy(H, 0, 'Divination');
    now(H, h).p1 = 3;
    for (let n = 0; n < 3; n++) put(H, 0, 'Island');
    act(H, 0, 'atk', { A: [{ id: h.id, def: 1 }] });
    finish(H);
    pool(H);
    if (use) picks(H, [H.G.players[0].gy[0]]); else { act(H, 0, 'trdrop', { t: first(H).id }); finish(H); }
    for (let n = 0; n < 3 && first(H); n++) { act(H, 0, 'tr', { t: first(H).id }); finish(H); }
    expect(now(H, h).p1).toBe(use ? 4 : 3);
    expect(d.k).toBe('Divination');
  }
});

test('Halo Forager: X chosen while paying', () => {
  const H = table(), [d, s] = gy(H, 1, 'Divination', 'Shock');
  cast(H, 'Halo Forager');
  finish(H);
  cost(H, { C: 5 });
  act(H, 0, 'trpay', { t: first(H).id, g: {} });
  pick(H, 0, 'X = 3');
  finish(H);
  expect(H.G.players[0].pool.C).toBe(2);
  picks(H, [H.G.players[1].gy.find(i => i.id === s.id)]);
  expect(names(H, 1, 'gy')).toContain('Shock');
  picks(H, [H.G.players[1].gy.find(i => i.id === d.id)]);
  expect(names(H, 1, 'ex')).toEqual(['Divination']);
});

test('Mission Briefing and Sins of the Past', () => {
  const H = table(), [d, g] = gy(H, 0, 'Divination', 'Grizzly Bears');
  cast(H, 'Sins of the Past');
  finish(H);
  picks(H, [g]);
  expect(first(H)).toBeDefined();
  picks(H, [d]);
  expect(names(H, 0, 'ex')).toEqual(['Sins of the Past']);
  cost(H, {});
  const n = hand(H);
  act(H, 0, 'cast', { id: d.id, o: {} });
  finish(H);
  expect(hand(H)).toBe(n + 2);
  expect(names(H, 0, 'ex')).toContain('Divination');
});

test('Yawgmoth’s Will: lands and spells, then nothing goes to the graveyard', () => {
  const H = table(), [f, d] = gy(H, 0, 'Forest', 'Divination');
  cast(H, "Yawgmoth's Will");
  finish(H);
  act(H, 0, 'land', { id: f.id });
  finish(H);
  expect(names(H, 0, 'bf')).toEqual(['Forest']);
  gyc(H, d);
  expect(names(H, 0, 'ex').sort()).toEqual(['Divination', "Yawgmoth's Will"]);
});

test('Osteomancer Adept: the way to forage is chosen', () => {
  const H = table(), o = put(H, 0, 'Osteomancer Adept'), [c, a, b, d] = gy(H, 0, 'Hill Giant', 'Shock', 'Shock', 'Shock', 'Divination');
  activate(H, o, 'a|T');
  finish(H);
  gyc(H, c, { fo: ids([a, b, d]) });
  expect(names(H, 0, 'gy')).toEqual(['Divination']);
  expect(names(H, 0, 'bf')).toContain('Hill Giant');
  expect(seat(H).bf.find(i => i.k === 'Hill Giant').ct?.finality).toBe(1);
});

test('Storm of Memories: exiled at random, cast or not', () => {
  for (const go of ['Cast', 'Leave']) {
    const H = table();
    gy(H, 0, 'Divination', 'Craw Wurm');
    cast(H, 'Storm of Memories');
    finish(H);
    if (first(H)) { act(H, 0, 'tr', { t: first(H).id }); finish(H); }
    const n = hand(H);
    pick(H, 0, go);
    finish(H);
    expect(names(H, 0, 'ex')).toEqual(['Divination']);
    expect(hand(H)).toBe(go === 'Cast' ? n + 2 : n);
    expect(names(H, 0, 'gy')).toContain('Craw Wurm');
  }
});

test('Skyclave Shade and Sproutback Trudge', () => {
  const H = table(), [s] = gy(H, 0, 'Skyclave Shade'), f = put(H, 0, 'Forest', 'hand');
  act(H, 0, 'land', { id: f.id });
  finish(H);
  if (first(H)) { picks(H, [seat(H).gy[0]]); }
  pool(H);
  act(H, 0, 'cast', { id: s.id, o: { kick: 1 } });
  finish(H);
  expect(seat(H).bf.find(i => i.k === 'Skyclave Shade').p1).toBe(2);
  const T = table(), [t] = gy(T, 0, 'Sproutback Trudge');
  seat(T).gained = 6;
  Object.assign(T.G, { mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] });
  finish(T);
  pool(T);
  picks(T, [seat(T).gy.find(i => i.id === t.id)]);
  expect(names(T, 0, 'bf')).toEqual(['Sproutback Trudge']);
});

test('Valentin: the payment after a creature was exiled', () => {
  for (const paid of [true, false]) {
    const H = table(), x = put(H, 1, 'Grizzly Bears');
    put(H, 0, 'Valentin, Dean of the Vein');
    cast(H, 'Shock');
    settle(H);
    target(H, now(H, x));
    finish(H);
    expect(names(H, 1, 'ex')).toEqual(['Grizzly Bears']);
    pool(H);
    if (paid) yes(H); else no(H);
    expect(copies(H).length).toBe(paid ? 1 : 0);
  }
});

test('Demonic Embrace: life and a card, then its target', () => {
  const H = table(), c = put(H, 0, 'Hill Giant'), [a] = gy(H, 0, 'Demonic Embrace'), h = put(H, 0, 'Forest', 'hand');
  put(H, 1, 'Grizzly Bears');
  gyc(H, a, { D: [h.id] });
  if (first(H)) { target(H, now(H, c)); finish(H); }
  expect(seat(H).bf.find(i => i.k === 'Demonic Embrace').at).toBe(c.id);
  expect(life(H, 0)).toBe(37);
  expect(names(H, 0, 'gy')).toEqual(['Forest']);
});

test('Kethis: legendary lands too, later cards not', () => {
  const H = table(), k = put(H, 0, 'Kethis, the Hidden Hand'), L = gy(H, 0, 'Isamaru, Hound of Konda', 'Kess, Dissident Mage', 'Karakas', 'Karador, Ghost Chieftain');
  activate(H, k, 'a|&G!Legendary!2', { G: ids(L.slice(0, 2)) });
  finish(H);
  const [n] = gy(H, 0, 'Isamaru, Hound of Konda');
  act(H, 0, 'land', { id: L[2].id });
  finish(H);
  expect(names(H, 0, 'bf')).toContain('Karakas');
  pool(H);
  gyc(H, n);
  expect(names(H, 0, 'gy')).toContain('Isamaru, Hound of Konda');
  act(H, 0, 'cast', { id: L[3].id, o: {} });
  finish(H);
  expect(names(H, 0, 'bf')).toContain('Karador, Ghost Chieftain');
});

test('Diluvian Primordial: at most one card for each opponent', () => {
  const H = table(), [a, b] = gy(H, 1, 'Divination', 'Divination'), [c] = gy(H, 2, 'Divination');
  cast(H, 'Diluvian Primordial');
  settle(H);
  const n = hand(H);
  act(H, 0, 'pk', { t: first(H).id, ids: ids([a, b]) });
  expect(first(H)).toBeDefined();
  picks(H, [a, c]);
  for (let k = 0; k < 3 && first(H); k++) { act(H, 0, 'tr', { t: first(H).id }); finish(H); }
  expect(hand(H)).toBe(n + 4);
  expect(names(H, 1, 'ex')).toEqual(['Divination']);
  expect(names(H, 2, 'ex')).toEqual(['Divination']);
});

test('nothing to choose: the effect is simply over', () => {
  for (const k of ['Diluvian Primordial', 'Quistis Trepe', 'Halo Forager']) {
    const H = table();
    cast(H, k);
    finish(H);
    pool(H);
    if (first(H)) { act(H, 0, 'trpay', { t: first(H).id, g: {} }); if (H.G.prompts.length) pick(H, 0, 'X = 1'); finish(H); }
    expect(seat(H).tr.length).toBe(0);
    expect(names(H, 0, 'bf')).toContain(k);
  }
});

test('Prized Amalgam comes back tapped at the end step, only once', () => {
  const H = table(), [a] = gy(H, 0, 'Prized Amalgam'), [g] = gy(H, 0, 'Gravecrawler');
  put(H, 0, 'Walking Corpse');
  gyc(H, g);
  expect(names(H, 0, 'gy')).toEqual(['Prized Amalgam']);
  Object.assign(H.G, { mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] });
  finish(H);
  const i = seat(H).bf.find(x => x.k === 'Prized Amalgam');
  expect(i?.tap).toBe(1);
  expect(a.k).toBe('Prized Amalgam');
});

test('“you may pay {X}” of a creature: X = 0 and the most mana are offered', () => {
  const H = table(), w = put(H, 0, 'Wildborn Preserver');
  cast(H, 'Grizzly Bears');
  finish(H);
  cost(H, { G: 5 });
  act(H, 0, 'trpay', { t: first(H).id, g: {} });
  expect(H.G.prompts[0].options).toEqual([5, 4, 3, 2, 1, 0].map(n => 'X = ' + n));
  pick(H, 0, 'X = 4');
  finish(H);
  expect(now(H, w).p1).toBe(4);
  expect(H.G.players[0].pool.G).toBe(1);
});

test('a person chooses the card from a revealed hand', () => {
  for (const k of ['Thought-Knot Seer', 'Duress']) {
    const H = table();
    seat(H, 1).hand = [];
    const [, s] = ['Craw Wurm', 'Shock', 'Divination', 'Forest'].map(n => put(H, 1, n, 'hand'));
    cast(H, k);
    finish(H);
    act(H, 0, 'tp', { t: first(H).id, p: 1 });
    finish(H);
    const P = H.G.prompts[0];
    expect(P.options).not.toContain('Forest');
    expect(P.options.includes('Craw Wurm')).toBe(k !== 'Duress');
    expect(JSON.stringify(H.view(2))).not.toContain('Craw Wurm');
    pick(H, 0, 'Shock');
    finish(H);
    expect(names(H, 1, k === 'Duress' ? 'gy' : 'ex')).toEqual(['Shock']);
    expect(hand(H, 1)).toBe(3);
    expect(s.k).toBe('Shock');
  }
});
test('X of a spell cast from the graveyard is chosen, with a permission and with flashback', () => {
  for (const [k, from, rest] of [['Fireball', 'Kess, Dissident Mage', 3], ["Devil's Play", null, 1]]) {
    const H = table(), [s] = gy(H, 0, k);
    if (from) put(H, 0, from);
    pool0(H, { R: 6 });
    expect(act(H, 0, 'gyc', { id: s.id })).toBe(''); settle(H);
    expect(H.G.prompts[0].options.at(-1)).toBe('X = 0');
    pick(H, 0, 'X = 2'); settle(H);
    answer(H, 'tp', { p: 1 }); finish(H);
    expect([k, life(H, 1), seat(H).pool.R]).toEqual([k, 38, rest]);
    expect(names(H, 0, 'ex')).toEqual([k]);
  }
});
test('looking at the top cards: only a card that fits can be taken', () => {
  const H = table(); seat(H).lib = [];
  const [c, s] = ['Hill Giant', 'Shock', 'Forest', 'Forest', 'Forest'].map(k => put(H, 0, k, 'lib'));
  cast(H, 'Adventure Awaits'); finish(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [s.id] }); expect(size(H, 0, 'hand')).toBe(0);
  act(H, 0, 'pk', { t: first(H).id, ids: [c.id] }); calm(H); expect(names(H, 0, 'hand')).toEqual(['Hill Giant']);
});
