// Requests 342 to 346 with a person: what the target was before the effect, "sacrifice … or discard …", processors, costs paid from the graveyard, "you may A. If you do, B".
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

test('Boomerang Basics: a card for one’s own permanent, none for an opponent’s', () => {
  for (const [s, n] of [[0, 2], [1, 0]]) {
    const H = table(), T = put(H, s, 'Hill Giant');
    cast(H, 'Boomerang Basics'); finish(H); target(H, T); finish(H);
    expect(zone(H, T)).toBe('hand'); expect(hand(H)).toBe(n);
  }
});
test('Boomerang Basics: nothing to target, nothing drawn', () => {
  const H = table(); cast(H, 'Boomerang Basics'); finish(H);
  expect(hand(H)).toBeLessThanOrEqual(1); expect(size(H, 0, 'gy')).toBeLessThanOrEqual(1);
  expect(H.G.players[0].hand.every(i => i.k === 'Boomerang Basics')).toBe(true);
});
test('Brackish Blunder: the creature was tapped', () => {
  for (const tap of [0, 1]) {
    const H = table(), T = put(H, 1, 'Hill Giant', 'bf', { tap });
    cast(H, 'Brackish Blunder'); finish(H); target(H, T); finish(H);
    expect(zone(H, T)).toBe('hand'); expect(size(H, 0)).toBe(tap);
  }
});
test('Bring Low: five damage with a counter, three without', () => {
  for (const [p1, n] of [[0, 3], [1, 5]]) {
    const H = table(), T = put(H, 1, 'Shivan Dragon', 'bf', p1 ? { p1 } : {});
    cast(H, 'Bring Low'); finish(H); target(H, T); finish(H);
    expect(now(H, T).dmg).toBe(n);
  }
});
test('Reject Imperfection: proliferates only for a cheap spell', () => {
  for (const [k, gone] of [['Grizzly Bears', 1], ['Shivan Dragon', 0]]) {
    const H = table(), B = put(H, 0, 'Hill Giant', 'bf', { p1: 1 });
    const [, s] = cast(H, k); const top = H.G.stack.at(-1); expect(top.c.id).toBe(s.id);
    H.G.priority = { id: top.id, seat: 0, wait: 'stack', passed: [], seq: 1 };
    cast(H, 'Reject Imperfection');
    for (let n = 0; n < 8; n++) { finish(H); if (H.G.prompts.length) { const P = H.G.prompts[0]; if (P.t === 'rulePick') act(H, 0, 'rulePick', { seq: P.seq, pick: 0 }); else break; } else if (first(H)) answer(H, first(H).f.op === 'pr' ? 'tr' : 'pk', { ids: [B.id] }); }
    expect(zone(H, s)).toBe('gy'); expect(now(H, B).p1).toBe(1 + gone);
  }
});
test('Hotshot Investigators: the person may leave out the target, then no Clue', () => {
  const H = table(); put(H, 0, 'Hill Giant'); cast(H, 'Hotshot Investigators'); finish(H);
  expect(first(H).f.op).toBe('K'); answer(H, 'trdrop', {}); finish(H);
  expect(names(H, 0)).toEqual(['Hill Giant', 'Hotshot Investigators']);
});
test('Hotshot Investigators: one’s own creature brings a Clue', () => {
  const H = table(), T = put(H, 0, 'Hill Giant'); cast(H, 'Hotshot Investigators'); finish(H);
  target(H, T); finish(H);
  expect(zone(H, T)).toBe('hand'); expect(size(H, 0)).toBe(2);
});
test('Rescue, Pepper Potts: an artifact returned, a counter; a creature, none', () => {
  for (const [k, n] of [['Sol Ring', 1], ['Hill Giant', 0]]) {
    const H = table(), T = put(H, 0, k), [, R] = cast(H, 'Rescue, Pepper Potts'); finish(H);
    target(H, T); finish(H);
    expect(zone(H, T)).toBe('hand'); expect(now(H, R).p1 || 0).toBe(n);
  }
});
test('Dormant Grove: toughness 6 after the counter', () => {
  for (const [p1, f] of [[3, true], [2, false]]) {
    const H = table(), G = put(H, 0, 'Dormant Grove'), B = put(H, 0, 'Grizzly Bears', 'bf', { p1 });
    Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'bc', p: 0 }] }); H.drive(); finish(H);
    if (!first(H)) { Object.assign(H.G, { tasks: [{ t: 'beginCombat', p: 0 }] }); finish(H); }
    if (first(H)) { target(H, B); finish(H); expect(now(H, B).p1).toBe(p1 + 1); expect(!!now(H, G).f).toBe(f); }
  }
});

test('K’un-Lun Warrior: the person chooses between the artifact and a card', () => {
  for (const which of [0, 1]) {
    const H = table(), A = put(H, 0, 'Sol Ring'), C = put(H, 0, 'Hill Giant', 'hand');
    cast(H, "K'un-Lun Warrior"); finish(H);
    expect(first(H).f.pay).toBe('|&o!Artifact!');
    yes(H, { eo: [[A, C][which].id] });
    expect([zone(H, A), zone(H, C)]).toEqual(which ? ['bf', 'gy'] : ['gy', 'hand']);
    expect(hand(H)).toBe(which ? 1 : 2);
  }
});
test('K’un-Lun Warrior: declined, nothing happens', () => {
  const H = table(), A = put(H, 0, 'Sol Ring'); put(H, 0, 'Hill Giant', 'hand');
  cast(H, "K'un-Lun Warrior"); finish(H); no(H);
  expect(zone(H, A)).toBe('bf'); expect(hand(H)).toBe(1);
});
test('K’un-Lun Warrior: an opponent’s artifact or a creature can’t be named', () => {
  const H = table(), A = put(H, 1, 'Sol Ring'), B = put(H, 0, 'Hill Giant'), C = put(H, 0, 'Forest', 'hand');
  cast(H, "K'un-Lun Warrior"); finish(H); yes(H, { eo: [A.id] });
  expect([zone(H, A), zone(H, B), zone(H, C)]).toEqual(['bf', 'bf', 'gy']);
});
test('Vision of Love: a spell with the same choice, both cards for one payment', () => {
  const H = table(), C = put(H, 0, 'Forest', 'hand'); cast(H, 'Vision of Love'); finish(H);
  yes(H, { eo: [C.id] });
  expect(zone(H, C)).toBe('gy'); expect(hand(H)).toBe(2);
});
test('Reckless Detective: one payment for the card and the power', () => {
  const H = table(), i = put(H, 0, 'Reckless Detective'), A = put(H, 0, 'Sol Ring'), B = put(H, 0, 'Sol Ring');
  Object.assign(H.G, { mine: 1 }); act(H, 0, 'atk', { A: [{ id: i.id, def: 1 }] }); finish(H);
  if (first(H)) { yes(H, { eo: [A.id] }); expect([zone(H, A), zone(H, B)]).toEqual(['gy', 'bf']); expect(hand(H)).toBe(1); }
  else throw new Error('not offered ' + dbg(H));
});

test('Wasteland Strangler: the person picks the exiled card', () => {
  const H = table(), A = put(H, 1, 'Forest', 'ex'), B = put(H, 2, 'Forest', 'ex'), T = put(H, 1, 'Hill Giant');
  cast(H, 'Wasteland Strangler'); finish(H); yes(H, { px: [B.id] });
  expect([zone(H, A), zone(H, B)]).toEqual(['ex', 'gy']); expect(H.G.players[2].gy.length).toBe(1);
  target(H, T); finish(H); expect(zone(H, T)).toBe('gy');
});
test('Wasteland Strangler: one’s own or a face-down card in exile doesn’t count', () => {
  const H = table(), A = put(H, 0, 'Forest', 'ex'), B = put(H, 1, 'Shivan Dragon', 'ex', { fdx: 1 }), T = put(H, 1, 'Hill Giant');
  cast(H, 'Wasteland Strangler'); finish(H);
  if (first(H)) yes(H, { px: [B.id] });
  expect([zone(H, A), zone(H, B), zone(H, T)]).toEqual(['ex', 'ex', 'bf']); expect(first(H)).toBeUndefined();
});
test('Oracle of Dust: the exiled card is the cost', () => {
  const H = table(), i = put(H, 0, 'Oracle of Dust'), A = put(H, 1, 'Forest', 'ex'), B = put(H, 1, 'Swamp', 'ex'); pool(H);
  activate(H, i, 'a2|&x!1', { px: [B.id] }); finish(H);
  expect([zone(H, A), zone(H, B)]).toEqual(['ex', 'gy']);
});
test('Processor Assault: not castable without a card to process', () => {
  const H = table(); put(H, 1, 'Hill Giant'); const [, i] = cast(H, 'Processor Assault'); finish(H);
  expect(zone(H, i)).toBe('hand');
});

const dies = (H, i) => { cast(H, 'Murder'); finish(H); target(H, i); finish(H); };
test('Greenwarden of Murasa: exiled, then the person chooses a card', () => {
  const H = table(), i = put(H, 0, 'Greenwarden of Murasa'), [A, B] = gy(H, 0, 'Serra Angel', 'Forest');
  dies(H, i); expect(first(H).f.pay).toBe('|X'); yes(H);
  expect(zone(H, i)).toBe('ex'); answer(H, 'tc', { id: A.id }); finish(H);
  expect([zone(H, A), zone(H, B)]).toEqual(['hand', 'gy']);
});
test('Greenwarden of Murasa: declined it stays in the graveyard', () => {
  const H = table(), i = put(H, 0, 'Greenwarden of Murasa'), [A] = gy(H, 0, 'Serra Angel');
  dies(H, i); no(H); expect([zone(H, i), zone(H, A)]).toEqual(['gy', 'gy']);
});
test('Greenwarden of Murasa: no longer in the graveyard, nothing can be paid', () => {
  const H = table(), i = put(H, 0, 'Greenwarden of Murasa'), [A] = gy(H, 0, 'Serra Angel');
  dies(H, i); const P = H.G.players[0]; P.hand.push(P.gy.splice(P.gy.findIndex(x => x.id === i.id), 1)[0]);
  yes(H); expect([zone(H, i), zone(H, A)]).toEqual(['hand', 'gy']); expect(first(H)).toBeUndefined();
});
test('Farrel’s Zealot: three damage instead of combat damage', () => {
  const H = table(), i = put(H, 0, "Farrel's Zealot"), T = put(H, 1, 'Hill Giant'), n = life(H, 1);
  hit(H, i); expect(first(H)?.f.op).toBe('K'); yes(H); target(H, T); for (let k = 0; k < 8 && H.G.cb; k++) finish(H);
  expect(zone(H, T)).toBe('gy'); expect(life(H, 1)).toBe(n);
});
test('Farrel’s Zealot: declined, it deals its combat damage', () => {
  const H = table(), i = put(H, 0, "Farrel's Zealot"), T = put(H, 1, 'Hill Giant'), n = life(H, 1);
  hit(H, i); no(H); for (let k = 0; k < 8 && H.G.cb; k++) finish(H);
  expect(zone(H, T)).toBe('bf'); expect(life(H, 1)).toBe(n - 2);
});
test('Floral Spuzzem: only the defending player’s artifact, with four players', () => {
  const H = table(), i = put(H, 0, 'Floral Spuzzem'), A = put(H, 1, 'Sol Ring'), B = put(H, 2, 'Sol Ring');
  hit(H, i); yes(H); target(H, B); finish(H); expect(zone(H, B)).toBe('bf');
  if (first(H)) target(H, A); finish(H); expect(zone(H, A)).toBe('gy');
});
test('Stockpiling Celebrant: yes without anything to return doesn’t scry', () => {
  const H = table(); cast(H, 'Stockpiling Celebrant'); finish(H);
  if (first(H)) yes(H); for (let n = 0; n < 3 && first(H); n++) { expect(first(H).f.op).not.toBe('w'); no(H); }
  expect(names(H, 0)).toEqual(['Stockpiling Celebrant']);
});
test('Biblioplex Kraken: another creature is returned, not itself', () => {
  const H = table(), i = put(H, 0, 'Biblioplex Kraken'), A = put(H, 0, 'Hill Giant');
  act(H, 0, 'atk', { A: [{ id: i.id, def: 1 }] }); finish(H); yes(H, { R: [i.id] });
  expect([zone(H, i), zone(H, A)]).toEqual(['bf', 'hand']);
});
test('Hidden information: nobody sees what may pay from a hand or lies face down in exile', () => {
  const H = table(); put(H, 0, 'Shivan Dragon', 'hand'); put(H, 0, 'Sol Ring'); put(H, 1, 'Serra Angel', 'ex', { fdx: 1 });
  cast(H, "K'un-Lun Warrior"); finish(H);
  expect(JSON.stringify(H.view(1))).not.toContain('Shivan Dragon'); expect(JSON.stringify(H.view(0))).not.toContain('Serra Angel');
});
test('Elder Cathar: the number depends on the creature the person picks', () => {
  for (const [k, n] of [['Elite Vanguard', 2], ['Grizzly Bears', 1]]) {
    const H = table(), i = put(H, 0, 'Elder Cathar'), T = put(H, 0, k), o = put(H, 0, 'Hill Giant');
    dies(H, i); target(H, T); finish(H);
    expect([now(H, T).p1, now(H, o).p1 || 0]).toEqual([n, 0]);
  }
});

test('Niambi: life equal to the returned creature’s mana value, not her own', () => {
  const H = table(), T = put(H, 0, 'Serra Angel'), n = life(H, 0);
  cast(H, 'Niambi, Esteemed Speaker'); finish(H);
  target(H, T); finish(H); yes(H);
  expect([zone(H, T), life(H, 0)]).toEqual(['hand', n + 5]);
});
test('Niambi: declined, no life', () => {
  const H = table(), T = put(H, 0, 'Serra Angel'), n = life(H, 0);
  cast(H, 'Niambi, Esteemed Speaker'); finish(H);
  no(H); finish(H);
  expect([zone(H, T), life(H, 0)]).toEqual(['bf', n]);
});
test('Chandra, Spark Hunter: +2 discards a card and draws one, or declined does nothing', () => {
  for (const pay of [true, false]) {
    const H = table(), i = put(H, 0, 'Chandra, Spark Hunter', 'bf', { loy: 4 }), h = put(H, 0, 'Forest', 'hand');
    expect(act(H, 0, 'abil', { id: i.id, tr: 'L+2' })?.error).toBeUndefined(); settle(H);
    pay ? yes(H, { eo: [h.id] }) : no(H); finish(H);
    expect(now(H, i).loy).toBe(6);
    expect([zone(H, h), size(H, 0, 'hand')]).toEqual(pay ? ['gy', 1] : ['hand', 1]);
  }
});
test('Thomil: {B}{B}{B} only for a sacrificed creature', () => {
  for (const yes of [1, 0]) {
    const H = table(), T = walker(H, 'Thomil, the Destroyer', 4), A = put(H, 0, 'Grizzly Bears'), B = put(H, 0, 'Hill Giant');
    pool0(H, {}); loyalty(H, T, 'L+0');
    expect(first(H).f.pay).toBe('|&S!Creature!1'); expect(seat(H).pool.B).toBe(0);
    if (yes) answer(H, 'trpay', { g: { S: [B.id] } }); else answer(H, 'trdrop', {});
    finish(H);
    expect(seat(H).pool.B).toBe(yes ? 3 : 0);
    expect([zone(H, A), zone(H, B)]).toEqual(['bf', yes ? 'gy' : 'bf']);
  }
});
test('Reject Imperfection: X counts for the mana value of the spell', () => {
  const H = table(), B = put(H, 0, 'Hill Giant', 'bf', { p1: 1 });
  const [, s] = cast(H, 'Walking Ballista', { x: 3 }); const top = H.G.stack.at(-1); expect(top.c.id).toBe(s.id); expect(top.x).toBe(3);
  H.G.priority = { id: top.id, seat: 0, wait: 'stack', passed: [], seq: 1 };
  cast(H, 'Reject Imperfection');
  for (let n = 0; n < 8; n++) { finish(H); if (H.G.prompts.length) { const P = H.G.prompts[0]; if (P.t === 'rulePick') act(H, 0, 'rulePick', { seq: P.seq, pick: 0 }); else break; } else if (first(H)) answer(H, first(H).f.op === 'pr' ? 'tr' : 'pk', { ids: [B.id] }); }
  expect(zone(H, s)).toBe('gy'); expect(now(H, B).p1).toBe(1);
});
test('Ulamog’s Nullifier: two exiled cards for the counter, one isn’t enough', () => {
  for (const two of [1, 0]) {
    const H = table(), a = put(H, 1, 'Forest', 'ex'); if (two) put(H, 2, 'Island', 'ex');
    const [, s] = cast(H, 'Shivan Dragon'); const top = H.G.stack.at(-1);
    H.G.priority = { id: top.id, seat: 0, wait: 'stack', passed: [], seq: 1 };
    cast(H, "Ulamog's Nullifier");
    for (let n = 0; n < 8; n++) { finish(H); if (H.G.prompts.length) act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 }); else if (first(H)) answer(H, first(H).f.pay ? 'trpay' : 'tr', { g: {} }); }
    expect(zone(H, s)).toBe(two ? 'gy' : 'bf'); expect(zone(H, a)).toBe(two ? 'gy' : 'ex');
  }
});
test('Silumgar Sorcerer: declined, no creature is sacrificed and the spell stays', () => {
  for (const yes of [1, 0]) {
    const H = table(), A = put(H, 0, 'Grizzly Bears');
    const [, s] = cast(H, 'Hill Giant'); const top = H.G.stack.at(-1);
    H.G.priority = { id: top.id, seat: 0, wait: 'stack', passed: [], seq: 1 };
    cast(H, 'Silumgar Sorcerer');
    for (let n = 0; n < 8; n++) { finish(H); if (H.G.prompts.length) act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 0 }); else if (first(H)) { expect(first(H).f.op).toBe('C'); answer(H, yes ? 'trpay' : 'trdrop', yes ? { g: { S: [A.id] } } : {}); } }
    expect([zone(H, s), zone(H, A)]).toEqual(yes ? ['gy', 'gy'] : ['bf', 'bf']);
  }
});
