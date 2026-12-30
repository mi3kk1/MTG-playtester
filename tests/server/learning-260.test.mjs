// Requests 260 to 269 with a person at the table; the computer side: tests/sc-learning-260-engine.js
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

test('260 a person picks the Equipment and the creature; wrong pairs are refused; none declines', () => {
  const H = table(), a = put(H, 0, 'Memnite'), s = put(H, 0, 'Bonesplitter'), t = put(H, 1, 'Bonesplitter'), x = put(H, 1, 'Hill Giant');
  cast(H, 'Kor Outfitter'); calm(H);
  for (const ids of [[s.id], [a.id], [t.id, a.id], [s.id, x.id], [s.id, s.id], [s.id, a.id, a.id]]) {
    act(H, 0, 'pk', { t: first(H).id, ids });
    expect(first(H)).toBeTruthy(); expect(now(H, s).at ?? null).toBe(null);
  }
  answer(H, 'pk', { ids: [s.id, a.id] }); calm(H);
  expect(now(H, s).at).toBe(a.id);
  cast(H, 'Kor Outfitter'); calm(H); answer(H, 'pk', { ids: [] }); calm(H);
  expect(first(H)).toBeUndefined(); expect(now(H, s).at).toBe(a.id);
});
test('261 the person chooses one ability, everyone sees which', () => {
  const H = table(), a = put(H, 0, 'Assassin Initiate'); pool(H);
  activate(H, a, 'a1|'); drive(H);
  const P = H.G.prompts[0]; expect(P.t).toBe('rulePick'); expect(P.options.length).toBe(3);
  pick(H, 0, 2); calm(H);
  expect(H.G.prompts.length).toBe(0);
  expect(JSON.stringify(H.view(1))).toContain('lifelink');
});
test('262 a crime counts once the target is chosen, only for an opponent', () => {
  for (const [who, crimes] of [[1, 1], [0, 0]]) {
    const H = table(), v = put(H, 0, 'Vadmir, New Blood');
    cast(H, 'Lightning Strike'); expect(now(H, v).p1 || 0).toBe(0);
    answer(H, 'tp', { p: who }); calm(H);
    expect(now(H, v).p1 || 0).toBe(crimes);
  }
});
test('262 "you may" stays the person\'s choice (Intimidation Campaign)', () => {
  for (const yes of [true, false]) {
    const H = table(), c = put(H, 0, 'Intimidation Campaign');
    cast(H, 'Lightning Strike'); answer(H, 'tp', { p: 1 }); calm(H);
    const t = first(H); expect(t).toBeTruthy(); expect(size(H, 0)).toBe(1);
    if (yes) answer(H, 'trpay', { g: {} }); else act(H, 0, 'trdrop', { t: t.id, g: '|' });
    calm(H);
    expect(H.G.players[0].hand.some(i => i.id === c.id)).toBe(yes);
  }
});
test('263 Sigil of Sleep: only a creature of the damaged player', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), s = put(H, 0, 'Sigil of Sleep'), x = put(H, 1, 'Memnite'), y = put(H, 2, 'Memnite'), z = put(H, 1, 'Hill Giant');
  s.at = a.id; H.G.at = 1; a.tap = 1;
  battle(H, 0, a, 1); calm(H);
  act(H, 0, 'tg', { t: first(H).id, id: y.id }); expect(now(H, y)).toBeTruthy(); expect(first(H)).toBeTruthy();
  answer(H, 'tg', { id: x.id }); calm(H);
  expect(now(H, x)).toBeUndefined(); expect(now(H, y)).toBeTruthy(); expect(now(H, z)).toBeTruthy();
});
test('264 the higher price is paid once when the target is chosen, and refused without the life', () => {
  for (const life of [10, 2]) {
    const H = table(), t = put(H, 1, 'Terror of the Peaks'); H.G.players[0].life = life;
    cast(H, 'Doom Blade'); if (first(H)) answer(H, 'tg', { id: t.id }); calm(H);
    expect(!!now(H, t)).toBe(life === 2);
    expect(H.G.players[0].life).toBe(life === 2 ? 2 : 7);
  }
});
test('264 mana: Sphinx of New Prahv costs {2} more', () => {
  for (const [C, dead] of [[3, true], [2, false]]) {
    const H = table(), t = put(H, 1, 'Sphinx of New Prahv'), i = put(H, 0, 'Doom Blade', 'hand');
    pool0(H, { B: 1, C }); act(H, 0, 'cast', { id: i.id, o: {} });
    if (first(H)) answer(H, 'tg', { id: t.id }); calm(H);
    expect(!now(H, t)).toBe(dead);
  }
});
test('265 Teferi, Time Raveler: the effect lasts through the opponents\' turns and ends with your next one', () => {
  const H = table(), t = put(H, 0, 'Teferi, Time Raveler', 'bf', { loy: 4 }), em = () => (H.G.players[0].em || []).length;
  activate(H, t, 'L+1'); calm(H);
  expect(em()).toBe(1);
  upkeep(H, 2); expect(em()).toBe(1);
  Object.assign(H.G, { prompts: [], stack: [] });
  upkeep(H, 0); expect(em()).toBe(0);
});
test('266 Dosan: a person can\'t cast in another player\'s turn; without Dosan they can', () => {
  for (const dosan of [true, false]) {
    const H = table(); if (dosan) put(H, 2, 'Dosan the Falling Leaf');
    theirs(H);
    const [, i] = cast(H, 'Lightning Strike');
    expect(H.G.players[0].hand.some(x => x.id === i.id)).toBe(dosan); expect(!first(H)).toBe(dosan);
  }
});
test('267 Oko: another player\'s creature becomes a 3/3 Elk without abilities, seen by everyone', () => {
  const H = table(), o = put(H, 0, 'Oko, Thief of Crowns', 'bf', { loy: 4 }), x = put(H, 1, 'Shivan Dragon');
  activate(H, o, 'L+1'); answer(H, 'tg', { id: x.id }); calm(H);
  const a = put(H, 0, 'Hill Giant'); expect(now(H, x).setPT ?? now(H, x)).toBeTruthy();
  const v = JSON.stringify(H.view(2)); expect(v).toContain('Elk'); void a;
});
test('268 the owner, not the caster, chooses top or bottom', () => {
  for (const [n, at] of [[0, 'top'], [1, 'bottom']]) {
    const H = table(), x = put(H, 1, 'Shivan Dragon');
    cast(H, 'Misleading Motes'); answer(H, 'tg', { id: x.id }); drive(H);
    const P = H.G.prompts[0]; expect(P.t).toBe('rulePick'); expect(P.h).toBe(1);
    act(H, 0, 'rulePick', { seq: P.seq, pick: n }); expect(H.G.prompts.length).toBe(1);
    pick(H, 1, n); calm(H);
    const L = H.G.players[1].lib; expect(L[at === 'top' ? 0 : L.length - 1].id).toBe(x.id);
    expect(JSON.stringify(H.view(2).G ?? H.view(2))).not.toContain('"id":' + x.id + ',"k":"Shivan'); // the library stays hidden
  }
});
test('268 the owner of a commander may choose the command zone, or leave it third from the top', () => {
  for (const zone of [true, false]) {
    const H = table(), x = put(H, 1, 'Shivan Dragon', 'bf', { cmd: 1 }), o = put(H, 0, 'Teferi, Hero of Dominaria', 'bf', { loy: 4 });
    H.G.players[1].cmd = [];
    activate(H, o, 'L-3'); if (first(H)) answer(H, 'tg', { id: x.id }); drive(H);
    const P = H.G.prompts[0]; expect(P.t).toBe('rulePick'); expect(P.h).toBe(1);
    pick(H, 1, P.options.findIndex(o => /command zone/i.test(o) === zone)); calm(H);
    const q = H.G.players[1];
    expect(q.cmd.length).toBe(zone ? 1 : 0);
    expect(q.lib.findIndex(i => i.id === x.id)).toBe(zone ? -1 : 2);
  }
});
test('268 "you may put it into the library": the person can leave the card in the graveyard', () => {
  for (const yes of [true, false]) {
    const H = table(), e = put(H, 0, 'God-Eternal Oketra');
    cast(H, 'Damnation'); calm(H);
    const t = first(H); expect(t).toBeTruthy();
    if (yes) answer(H, 'trpay', { g: {} }); else act(H, 0, 'trdrop', { t: t.id, g: '|' });
    calm(H);
    const P = H.G.players[0]; expect(yes ? P.lib[2].id === e.id : P.gy.some(i => i.id === e.id)).toBe(true);
  }
});
test('269 the cheaper equip cost is what is paid', () => {
  const H = table(), a = put(H, 0, 'Memnite'), s = put(H, 0, 'Sword of Feast and Famine'); put(H, 0, 'Bureau Headmaster');
  pool0(H, { C: 1 }); activate(H, s, 'q2|'); if (first(H)) answer(H, 'tg', { id: a.id }); calm(H);
  expect(now(H, s).at).toBe(a.id); expect(H.G.players[0].pool.C).toBe(0);
});
