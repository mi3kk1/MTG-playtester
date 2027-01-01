// Requests 286 to 291: "this way", everything one player controls, commander ninjutsu, permanents that stay tapped. A person at the server.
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

test('Chandra Nalaar -8 at a player: that player and only their creatures', () => {
  const H = table(), w = walker(H, 'Chandra Nalaar', 9), a = put(H, 1, 'Hill Giant'), b = put(H, 0, 'Hill Giant'), c = put(H, 2, 'Hill Giant'), l = life(H, 1);
  loyalty(H, w, 'L-8'); answer(H, 'tp', { p: 1 }); calm(H);
  expect(life(H, 1)).toBe(l - 10); expect(now(H, a)).toBeUndefined(); expect(now(H, b)).toBeTruthy(); expect(now(H, c)).toBeTruthy();
});
test('Chandra Nalaar -8 at a planeswalker: the creatures of its controller', () => {
  const H = table(), w = walker(H, 'Chandra Nalaar', 9), v = put(H, 2, 'Ajani Vengeant', 'bf', { loy: 12 }), a = put(H, 1, 'Hill Giant'), c = put(H, 2, 'Hill Giant'), l = life(H, 2);
  loyalty(H, w, 'L-8'); answer(H, 'tg', { id: v.id }); calm(H);
  expect(now(H, v).loy).toBe(2); expect(life(H, 2)).toBe(l); expect(now(H, c)).toBeUndefined(); expect(now(H, a)).toBeTruthy();
});
test('Deathgorge Scavenger: the kind of card exiled decides', () => {
  for (const [k, gain] of [['Grizzly Bears', 2], ['Forest', 0]]) {
    const H = table(), x = put(H, 1, k, 'gy'), l = life(H, 0); const [, i] = cast(H, 'Deathgorge Scavenger'); calm(H);
    if (first(H)) answer(H, 'tc', { id: x.id }); calm(H);
    expect(size(H, 1, 'gy')).toBe(0); expect(life(H, 0)).toBe(l + gain); expect(now(H, i).mp || 0).toBe(gain ? 0 : 1);
  }
});
test('Deathgorge Scavenger with no card exiled does nothing', () => {
  const H = table(), l = life(H, 0); put(H, 1, 'Grizzly Bears', 'gy'); const [, i] = cast(H, 'Deathgorge Scavenger'); calm(H);
  if (first(H)) { act(H, 0, 'trdrop', { t: first(H).id }); calm(H); }
  expect(size(H, 1, 'gy')).toBe(1); expect(life(H, 0)).toBe(l); expect(now(H, i).mp || 0).toBe(0);
});
test('Dark Confidant shows the card and takes its mana value', () => {
  const H = table(), l = life(H, 0); put(H, 0, 'Dark Confidant'); const c = top(H, 0, 'Hill Giant'); upkeep(H, 0); calm(H);
  expect(seat(H).hand.some(i => i.id === c.id)).toBe(true); expect(life(H, 0)).toBe(l - 4);
});
test('Theft of Dreams: only opponents, and the tapped creatures of the chosen one', () => {
  const H = table(); for (let n = 0; n < 2; n++) put(H, 1, 'Hill Giant', 'bf', { tap: 1 }); put(H, 2, 'Hill Giant', 'bf', { tap: 1 }); put(H, 0, 'Hill Giant', 'bf', { tap: 1 });
  cast(H, 'Theft of Dreams'); settle(H); act(H, 0, 'tp', { t: first(H).id, p: 0 }); expect(size(H, 0, 'hand')).toBe(0);
  answer(H, 'tp', { p: 1 }); calm(H); expect(size(H, 0, 'hand')).toBe(2);
});
test('Theft of Dreams: a creature that untaps in response is not counted', () => {
  const H = table(), a = put(H, 1, 'Hill Giant', 'bf', { tap: 1 }); put(H, 1, 'Hill Giant', 'bf', { tap: 1 });
  cast(H, 'Theft of Dreams'); act(H, 0, 'tp', { t: first(H).id, p: 1 }); expect(H.G.stack.length).toBe(1); now(H, a).tap = 0; calm(H);
  expect(size(H, 0, 'hand')).toBe(1);
});
test('Frost Titan taps a land; it stays tapped once', () => {
  const H = table(), a = put(H, 1, 'Forest'); cast(H, 'Frost Titan'); settle(H); answer(H, 'tg', { id: a.id }); calm(H); expect(now(H, a).tap).toBe(1);
  upkeep(H, 1); expect(now(H, a).tap).toBe(1); H.G.stack = []; upkeep(H, 1); expect(!!now(H, a).tap).toBe(false);
});
test('Ajani Vengeant +1 leaves the permanent as it is, but it does not untap', () => {
  const H = table(), w = walker(H, 'Ajani Vengeant', 3), a = put(H, 1, 'Forest', 'bf', { tap: 1 }), b = put(H, 1, 'Forest', 'bf', { tap: 1 });
  loyalty(H, w, 'L+1'); answer(H, 'tg', { id: a.id }); calm(H); expect(now(H, w).loy).toBe(4); upkeep(H, 1); expect(now(H, a).tap).toBe(1); expect(!!now(H, b).tap).toBe(false);
});
test('Yuriko comes from the command zone, untaxed, and the opponents see it', () => {
  const H = table(); seat(H).cmd = []; const y = put(H, 0, "Yuriko, the Tiger's Shadow", 'cmd', { cmd: 1 }); seat(H).tax = { [y.id]: 4 };
  const a = put(H, 0, 'Ornithopter'), i = put(H, 0, 'Island'), s = put(H, 0, 'Swamp');
  Object.assign(H.G, { mine: 0, step: 'declareBlockers', cb: { p: 0, atks: [{ id: a.id, def: 1 }], bl: {}, s: 0, blk: 1 }, tasks: [{ t: 'nj' }] }); H.drive();
  expect(H.G.prompts[0].t).toBe('nj'); act(H, 0, 'nj', { k: 0 });
  expect(names(H, 0, 'cmd')).toEqual([]); expect(names(H, 0, 'hand')).toEqual(['Ornithopter']); expect(now(H, y).tap).toBe(1);
  expect(now(H, i).tap).toBe(1); expect(now(H, s).tap).toBe(1); expect(seat(H).tax[y.id]).toBe(4); expect(H.view(1).players[0].bf.some(c => c.id === y.id)).toBe(true);
});
test('A person may decline commander ninjutsu, and it is not offered without the mana', () => {
  const H = table(); seat(H).cmd = []; put(H, 0, "Yuriko, the Tiger's Shadow", 'cmd', { cmd: 1 }); const a = put(H, 0, 'Ornithopter'), l = put(H, 0, 'Island');
  const go = () => { Object.assign(H.G, { mine: 0, step: 'declareBlockers', cb: { p: 0, atks: [{ id: a.id, def: 1 }], bl: {}, s: 0, blk: 1 }, tasks: [{ t: 'nj' }] }); H.drive(); };
  go(); expect(H.G.prompts.length).toBe(0); expect(l).toBeTruthy(); put(H, 0, 'Swamp'); go(); act(H, 0, 'nj', { k: -1 });
  expect(names(H, 0, 'cmd')).toEqual(["Yuriko, the Tiger's Shadow"]); expect(now(H, a)).toBeTruthy();
});
test('Incite War: entwined, the chosen player and your own creatures', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 0, 'Hill Giant'); put(H, 2, 'Hill Giant');
  cast(H, 'Incite War', { o: { kick: 1 } }); if (first(H)) answer(H, 'tp', { p: 1 }); calm(H);
  expect(now(H, b)).toBeTruthy(); expect(now(H, a)).toBeTruthy(); expect(H.G.prompts.length).toBe(0); expect(first(H)).toBeUndefined();
});
test('A Mutagen token: only in your own main phase, and only with a target creature', () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears'); cast(H, 'Crustacean Commando'); calm(H);
  const m = copies(H)[0]; expect(m).toBeTruthy(); H.G.active = 1; pool(H); activate(H, m, 'a1|Ts', { }); expect(copies(H).length).toBe(1);
  H.G.active = 0; pool(H); activate(H, m, 'a1|Ts'); if (first(H)) answer(H, 'tg', { id: b.id }); calm(H); expect(copies(H).length).toBe(0); expect(now(H, b).p1).toBe(1);
});
// found while reviewing: a shield on the source itself was skipped for a person, and loyalty was lost although the damage was prevented
const gideon = H => { const i = put(H, 0, 'Gideon Jura', 'bf', { loy: 6 }); activate(H, i, 'L+0'); calm(H); return i; };
const bolt = (H, i) => { cast(H, 'Lightning Bolt'); settle(H); if (first(H)) answer(H, 'tg', { id: i.id }); calm(H); };
test('Gideon Jura as a creature loses no loyalty to damage, in a fight or from a spell', () => {
  const H = table(), i = gideon(H); expect(H.card(now(H, i)).cr).toBeTruthy(); bolt(H, i); expect(now(H, i).loy).toBe(6); expect(now(H, i).dmg || 0).toBe(0);
  for (const loy of [6, 3]) {
    const a = put(H, 1, 'Hill Giant');
    Object.assign(H.G, { active: 1, mine: 0, step: 'combatDamage', cb: { p: 1, atks: [{ id: a.id, def: 0, pw: i.id }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 1 }] }); H.drive();
    expect(now(H, i).loy).toBe(loy); now(H, i).pva = 0; // the second time without the shield
  }
});
test('Other planeswalkers lose loyalty as before, and one that is a creature is damaged too', () => {
  const H = table(), c = put(H, 1, 'Chandra Nalaar', 'bf', { loy: 5 }); bolt(H, c); expect(now(H, c).loy).toBe(2);
  const s = gideon(H); now(H, s).pva = 0; bolt(H, s); expect(now(H, s).loy).toBe(3); expect(now(H, s).dmg).toBe(3);
  const w = put(H, 1, 'Ajani Vengeant', 'bf', { loy: 5, ct: { shield: 1 } }); bolt(H, w); expect(now(H, w).loy).toBe(5); bolt(H, w); expect(now(H, w).loy).toBe(2);
});
test('Revered Elder: a person can prevent the next damage to it', () => {
  const H = table(), i = put(H, 0, 'Revered Elder'); pool(H); activate(H, i, 'a1|'); calm(H); cast(H, 'Shock'); settle(H); answer(H, 'tg', { id: i.id }); calm(H);
  expect(now(H, i).dmg).toBe(1);
});
test('Cascade casts a legendary sorcery only with a legendary creature or planeswalker', () => {
  for (const have of [false, true]) {
    const H = table(); if (have) put(H, 0, 'Isamaru, Hound of Konda');
    H.G.players[0].lib = []; for (const k of ['Forest', "Jaya's Immolating Inferno", 'Forest', 'Opt']) put(H, 0, k, 'lib');
    cast(H, 'Enlisted Wurm'); calm(H);
    expect(H.G.prompts[0]?.t === 'rulePick').toBe(have); if (have) { act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 }); calm(H); }
    expect((H.G.log || []).some(l => /casts Jaya's Immolating Inferno/.test(l.s))).toBe(have);
  }
});
test('Conservator: a person can prevent the next damage to themselves', () => {
  const H = table(), i = put(H, 0, 'Conservator'), l = life(H, 0); pool(H); activate(H, i, 'a3|T'); calm(H); cast(H, 'Lightning Bolt'); settle(H); answer(H, 'tp', { p: 0 }); calm(H);
  expect(life(H, 0)).toBe(l - 1);
});
