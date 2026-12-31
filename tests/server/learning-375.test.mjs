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
const up = (H, p) => { Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] }); for (let n = 0; n < 5 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive(); };
const go = H => { for (let n = 0; n < 8 && !H.G.prompts.length && !H.G.players.some(p => p.tr[0]); n++) { H.drive(); if (H.G.stack.length && !H.G.prompts.length) act(H, 0, 'pass'); } };
const options = H => H.G.prompts[0]?.options || [];
const resolves = (H, k, a) => { const r = cast(H, k, a); finish(H); return r; };
const enters = (H, k, a) => resolves(H, k, a)[1];

test('join forces: every player says how much', () => {
  const H = table(); lands(H, 'Island', 3, 1); lands(H, 'Island', 2, 2); const h = [0, 1, 2, 3].map(s => hand(H, s));
  const i = put(H, 0, 'Minds Aglow', 'hand'); H.G.players[0].pool = { U: 1, C: 2 }; act(H, 0, 'cast', { id: i.id, o: {} }); go(H);
  if (H.G.prompts[0].h === 0) pick(H, 0, '2'); go(H);
  expect(H.G.prompts[0].h).toBe(1); expect(options(H).length).toBe(4); pick(H, 1, '3'); go(H);
  expect(H.G.prompts[0].h).toBe(2); pick(H, 2, '0'); go(H);
  expect(H.G.prompts.length).toBe(0); expect([0, 1, 2, 3].map(s => hand(H, s) - h[s])).toEqual([5, 5, 5, 5]);
  expect(seat(H, 1).bf.filter(x => x.tap).length).toBe(3); expect(seat(H, 2).bf.filter(x => x.tap).length).toBe(0);
});
test('demonstrate: no copy without the player; with it the chosen opponent chooses anew', () => {
  const H = table(); put(H, 0, 'Hill Giant'); put(H, 2, 'Grizzly Bears'); cast(H, 'Replication Technique'); target(H, seat(H).bf[0]); if (first(H)) answer(H, 'tr', {}); go(H);
  pick(H, 0, 1); go(H); for (let n = 0; n < 4 && first(H); n++) { target(H, seat(H).bf[0]); go(H); } expect(copies(H).length).toBe(1); expect(copies(H, 2).length).toBe(0);
  const T = table(), a = put(T, 0, 'Hill Giant'), b = put(T, 2, 'Grizzly Bears'); cast(T, 'Replication Technique'); target(T, a); if (first(T)) answer(T, 'tr', {}); go(T);
  pick(T, 0, 0); go(T); pick(T, 0, 'C');
  for (let n = 0; n < 12; n++) { go(T); for (const s of [0, 2]) { const t = seat(T, s).tr[0]; if (t) act(T, s, 'tg', { t: t.id, id: (s ? b : a).id }); } T.drive(); }
  expect([copies(T).length, copies(T, 2).length]).toEqual([2, 1]);
});
test('the player chosen as a permanent enters', () => {
  const H = table(); enters(H, 'The Rack'); expect(options(H)).toEqual(['B', 'C', 'D']); pick(H, 0, 'C'); finish(H);
  many(H, 1, 'Forest', 'hand', 2); up(H, 2); drive(H); if (H.G.stack.length) finish(H); expect(life(H, 2)).toBe(38); expect(life(H, 1)).toBe(40);
  const T = table(); enters(T, 'Stuffy Doll'); expect(options(T)).toEqual(['A', 'B', 'C', 'D']);
});
test('Saskia dies in the same combat: the damage still reaches the chosen player', () => {
  const H = table(); enters(H, 'Saskia the Unyielding'); pick(H, 0, 'D'); finish(H); const x = put(H, 0, 'Hill Giant'), s = seat(H).bf.find(i => i.k === 'Saskia the Unyielding');
  battle(H, 0, x, 1); const n = H.G.stack.length; if (n) { seat(H).bf = seat(H).bf.filter(i => i.id !== s.id); finish(H); }
  expect(life(H, 1)).toBe(37); expect(life(H, 3)).toBe(37);
});
test('True-Name Nemesis: the chosen player cannot aim at it, another one can', () => {
  for (const chp of [0, 2]) {
    const H = table(), x = put(H, 1, 'True-Name Nemesis', 'bf', { chp }), o = put(H, 1, 'Grizzly Bears'); cast(H, 'Shock'); go(H);
    act(H, 0, 'tg', { t: first(H).id, id: x.id }); finish(H); expect(at(H, x)).toBe(chp ? 'gy' : 'bf'); expect(at(H, o)).toBe('bf');
  }
});
test('Inspiring Refrain exiles itself with three time counters', () => {
  const H = table(), [, i] = resolves(H, 'Inspiring Refrain'); expect(at(H, i)).toBe('ex'); expect(seat(H).ex[0].sus).toBe(3); expect(hand(H)).toBe(2);
  up(H, 0); finish(H); expect(seat(H).ex[0].sus).toBe(2);
});
test('Aeon Chronicler: suspend with X = 2, not with X = 0', () => {
  const H = table(), i = put(H, 0, 'Aeon Chronicler', 'hand'); pool(H);
  act(H, 0, 'cycle', { id: i.id, tr: 'yX3U|', x: 0 }); expect(at(H, i)).toBe('hand');
  expect(act(H, 0, 'cycle', { id: i.id, tr: 'yX3U|', x: 2 })).toBe(''); finish(H); expect(seat(H).ex[0].sus).toBe(2); expect(seat(H).pool.C + seat(H).pool.U + seat(H).pool.R + seat(H).pool.G + seat(H).pool.B + seat(H).pool.W).toBe(48);
  up(H, 0); finish(H); expect(seat(H).ex[0].sus).toBe(1); expect(hand(H)).toBeGreaterThan(0);
});
test('time travel: remove, add or leave, for each', () => {
  const H = table(); const a = put(H, 0, 'Hill Giant', 'ex', { sus: 3 }), b = put(H, 0, 'Grizzly Bears', 'ex', { sus: 3 }), c = put(H, 0, 'Runeclaw Bear', 'ex', { sus: 3 });
  resolves(H, 'Wibbly-wobbly, Timey-wimey'); pick(H, 0, 'Remove'); go(H); pick(H, 0, 'Add'); go(H); pick(H, 0, 'Leave'); finish(H);
  expect([a, b, c].map(i => seat(H).ex.find(x => x.id === i.id).sus)).toEqual([2, 4, 3]);
});
test('The Eleventh Doctor: the person picks a card or none; hidden from the others', () => {
  const H = table(), x = put(H, 0, 'The Eleventh Doctor'); put(H, 0, 'Serra Angel', 'hand'); put(H, 0, 'Forest', 'hand'); hit(H, x); finish(H);
  expect(options(H)).toEqual(['Serra Angel', 'None']); expect(JSON.stringify(H.view(1).prompts || '')).not.toContain('Serra Angel'); pick(H, 0, 'Serra'); finish(H);
  expect(seat(H).ex[0].sus).toBe(5);
  const T = table(), y = put(T, 0, 'The Eleventh Doctor'); put(T, 0, 'Serra Angel', 'hand'); hit(T, y); finish(T); pick(T, 0, 'None'); finish(T); expect(size(T, 0, 'ex')).toBe(0);
});
test('Suspend: exile with two time counters', () => {
  const H = table(), b = put(H, 1, 'Hill Giant'); cast(H, 'Suspend'); go(H); target(H, b); finish(H); expect(seat(H, 1).ex[0]?.sus).toBe(2);
});
test('Unexpectedly Absent: beneath the top X cards', () => {
  const H = table(), b = put(H, 1, 'Hill Giant'); X(H, 'Unexpectedly Absent', {}, 2); go(H); target(H, b); finish(H); expect(seat(H, 1).lib.findIndex(i => i.id === b.id)).toBe(2);
});
test('Compulsive Research: the player may discard a land instead, but nothing else', () => {
  const H = table(); for (const k of ['Forest', 'Hill Giant', 'Grizzly Bears']) top(H, 1, k); cast(H, 'Compulsive Research'); go(H); answer(H, 'tp', { p: 1 }); go(H);
  expect(H.G.prompts[0].h).toBe(1); expect(options(H).join()).toMatch(/land/); pick(H, 1, 0); go(H);
  if (H.G.prompts.length) { expect(options(H).join()).not.toMatch(/Giant|Bears/); pick(H, 1, 'Forest'); go(H); }
  expect(names(H, 1, 'gy')).toEqual(['Forest']); expect(hand(H, 1)).toBe(2);
});
test('Necromantic Selection: the person picks one of the destroyed creatures', () => {
  const H = table(); put(H, 1, 'Hill Giant'); put(H, 2, 'Grizzly Bears'); put(H, 1, 'Serra Angel', 'gy'); const [, i] = resolves(H, 'Necromantic Selection');
  if (H.G.prompts.length) { expect(options(H).join()).not.toContain('Serra'); pick(H, 0, 'Hill'); } else { act(H, 0, 'tc', { t: first(H).id, id: seat(H, 1).gy.find(c => c.k === 'Serra Angel').id }); expect(names(H, 0)).toEqual([]); answer(H, 'tc', { id: seat(H, 1).gy.find(c => c.k === 'Hill Giant').id }); }
  finish(H); expect(names(H, 0)).toEqual(['Hill Giant']); expect(at(H, i)).toBe('ex');
});
test('Fireflux Squad: declining or having nobody else changes nothing', () => {
  const H = table(), x = put(H, 0, 'Fireflux Squad'); top(H, 0, 'Serra Angel'); act(H, 0, 'atk', { A: [{ id: x.id, def: 1 }] }); finish(H); if (first(H)) no(H);
  expect(names(H, 0)).toEqual(['Fireflux Squad']);
  const T = table(), y = put(T, 0, 'Fireflux Squad'), z = put(T, 0, 'Hill Giant'); top(T, 0, 'Serra Angel'); act(T, 0, 'atk', { A: [y, z].map(i => ({ id: i.id, def: 1 })) }); finish(T);
  target(T, z); finish(T); if (first(T)) { answer(T, 'tr', {}); finish(T); } if (T.G.prompts.length) { pick(T, 0, 0); finish(T); }
  expect(names(T, 0)).toEqual(['Fireflux Squad', 'Serra Angel']); expect(at(T, z)).toBe('ex');
});
test('Extractor Demon: the person may have a player mill two cards', () => {
  const H = table(); put(H, 0, 'Extractor Demon'); const b = put(H, 1, 'Hill Giant'); cast(H, 'Unsummon'); go(H); target(H, b); finish(H);
  const n = size(H, 2, 'lib'); expect(first(H)).toBeTruthy(); act(H, 0, 'tp', { t: first(H).id, p: 2 }); finish(H); if (first(H)) yes(H); expect(size(H, 2, 'lib')).toBe(n - 2);
});
test('Creative Technique: the card may be cast', () => {
  const H = table(); seat(H).lib = []; put(H, 0, 'Serra Angel', 'lib'); many(H, 6, 'Forest', 'lib'); cast(H, 'Creative Technique'); answer(H, 'tr', {}); go(H); pick(H, 0, 1); go(H);
  if (H.G.prompts.length) pick(H, 0, 0); finish(H); expect(names(H, 0)).toEqual(['Serra Angel']); expect(size(H, 0, 'lib')).toBe(6);
});
test('Reality Scramble: the permanent goes to the bottom, a card of the same type comes', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 1, 'Hill Giant'); seat(H).lib = []; for (const k of ['Forest', 'Serra Angel', 'Island']) put(H, 0, k, 'lib');
  cast(H, 'Reality Scramble'); go(H); act(H, 0, 'tg', { t: first(H).id, id: b.id }); expect(now(H, b)).toBeTruthy(); target(H, a); finish(H);
  expect(names(H, 0)).toEqual(['Serra Angel']); expect(at(H, a)).toBe('lib'); expect(at(H, b)).toBe('bf');
});
test("Songbirds' Blessing: an Aura onto the battlefield or into the hand", () => {
  for (const way of [0, 1]) {
    const H = table(), x = put(H, 0, 'Hill Giant'); put(H, 0, "Songbirds' Blessing", 'bf', { at: x.id }); H.G.at = 1; top(H, 0, 'Pacifism'); act(H, 0, 'atk', { A: [{ id: x.id, def: 1 }] }); finish(H);
    expect(H.G.prompts.length).toBe(1); pick(H, 0, way); finish(H); for (let n = 0; n < 3 && (H.G.prompts.length || first(H)); n++) { if (first(H)) answer(H, 'tg', { id: x.id }); else pick(H, 0, 0); finish(H); }
    expect(names(H, 0, way ? 'hand' : 'bf')).toContain('Pacifism');
  }
});
test('Magus of the Vineyard: the active player gets the mana', () => {
  const H = table(); put(H, 0, 'Magus of the Vineyard'); Object.assign(H.G, { active: 1, mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 1 }] }); H.drive(); if (H.G.stack.length) finish(H);
  expect(seat(H, 1).pool.G || 0).toBe(2); expect(seat(H).pool.G || 0).toBe(0);
});
test('Oath of Druids: the player who is behind may use it', () => {
  const H = table(); put(H, 0, 'Oath of Druids'); put(H, 1, 'Hill Giant'); top(H, 2, 'Serra Angel'); up(H, 2); go(H);
  expect(H.G.prompts[0]?.h).toBe(2); pick(H, 2, 0); go(H); expect(names(H, 2)).toEqual(['Serra Angel']);
  const T = table(); put(T, 0, 'Oath of Druids'); put(T, 1, 'Hill Giant'); up(T, 1); go(T); expect(T.G.prompts.length).toBe(0);
});
test("Disorder in the Court, Commander's Insight, Divergent Transformations", () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 2, 'Grizzly Bears'); X(H, 'Disorder in the Court', {}, 2); go(H); answer(H, 'pk', { ids: [a.id, b.id] }); finish(H);
  expect([at(H, a), at(H, b)]).toEqual(['ex', 'ex']); expect(copies(H).length).toBe(2);
  const T = table(); X(T, "Commander's Insight", {}, 2); go(T); answer(T, 'tp', { p: 1 }); finish(T); expect(hand(T, 1)).toBe(2);
  const U = table(), c = put(U, 1, 'Hill Giant'), d = put(U, 2, 'Hill Giant'); top(U, 1, 'Serra Angel'); top(U, 2, 'Grizzly Bears'); cast(U, 'Divergent Transformations'); go(U); answer(U, 'pk', { ids: [c.id, d.id] }); finish(U);
  expect([names(U, 1), names(U, 2)]).toEqual([['Serra Angel'], ['Grizzly Bears']]);
});
test('Kazuul: the attacking player pays or not', () => {
  for (const way of [0, 1]) {
    const H = table(); put(H, 1, 'Kazuul, Tyrant of the Cliffs'); const a = put(H, 0, 'Hill Giant'); lands(H, 'Forest', 3); act(H, 0, 'atk', { A: [{ id: a.id, def: 1 }] }); drive(H); H.drive();
    expect(H.G.prompts[0]?.h).toBe(0); pick(H, 0, way); go(H); const paid = seat(H).bf.filter(i => i.k === 'Forest' && i.tap).length; expect(paid === 3).toBe(copies(H, 1).length === 0);
  }
});
test('spells with a target and nothing to aim at do not stop the game', () => {
  for (const k of ['Suspend', 'Excavation Technique', 'Festering March', 'Replication Technique']) {
    const H = table(); cast(H, k); for (let n = 0; n < 6; n++) { go(H); if (H.G.prompts.length) pick(H, H.G.prompts[0].h, options(H).length - 1); else if (first(H)) act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); }
    expect(H.G.stack.length).toBe(0); expect(H.G.prompts.length).toBe(0);
  }
});
test('Healing Technique: life equal to the mana value of the chosen card', () => {
  const H = table(), [a, b] = gy(H, 0, 'Hill Giant', 'Grizzly Bears'); cast(H, 'Healing Technique'); act(H, 0, 'tc', { t: seat(H).tr.find(t => t.f.op === 'h').id, id: b.id }); go(H);
  if (first(H)) answer(H, 'tr', {}); go(H); if (H.G.prompts.length) pick(H, 0, 1); finish(H); expect([at(H, a), at(H, b)]).toEqual(['gy', 'hand']); expect(life(H, 0)).toBe(42);
});
test('a Clone makes the choice of the card it enters as: a player, a color', () => {
  for (const [k, x, field, n, v] of [['True-Name Nemesis', { chp: 1 }, 'chp', 'C', 2], ['Quirion Elves', { chosenColor: 'W' }, 'chosenColor', 'Blue', 'U']]) {
    const H = table(), a = put(H, 0, k, 'bf', x);
    cast(H, 'Clone'); finish(H); answer(H, 'tg', { id: a.id }); finish(H);
    pick(H, 0, n); finish(H);
    expect(H.G.players[0].bf.at(-1)[field]).toBe(v); expect(now(H, a)[field]).toBe(x[field]);
  }
});
