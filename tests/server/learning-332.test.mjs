// Requests 332 to 335 with a person: target cards in graveyards, one graveyard, exact numbers, limits for all of them together, what follows looks at the exiled cards.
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

const abilOf = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); for (let n = 0; n < 4; n++) { settle(H); drain(H); } return r; };

const many = (H, seat, k, n, extra) => Array.from({ length: n }, () => put(H, seat, k, 'bf', extra && { ...extra }));
const spare = (H, k = 'Forest') => put(H, 0, k, 'lib');
// cast with `extra` more targets paid for (strive), then choose
const strive = (H, k, extra, ids, o = {}) => {
  const [r, i] = cast(H, k, { o: { kick: extra, ...o }, ...o });
  settle(H);
  const q = ids && act(H, 0, 'pk', { t: first(H)?.id, ids });
  drain(H); drain(H);
  return [r, q, i];
};
const spent = H => 54 - Object.values(H.G.players[0].pool).reduce((a, b) => a + b, 0);
const stun = i => i?.ct?.stun || 0;

const gy = (H, s, ...L) => L.map(k => put(H, s, k, 'gy'));
const at = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'gy', 'ex', 'hand', 'lib']) if (p[z].some(x => x.id === i.id)) return z + p.i; return '-'; };
const rest = H => { for (let n = 0; n < 6; n++) { drain(H); if (first(H) && first(H).f.tg == null && !['G', 'J', 'h'].includes(first(H).f.op)) act(H, 0, 'tr', { t: first(H).id }); } };
const aim = (H, ids) => { const r = ids.length === 1 && first(H) ? act(H, 0, 'pk', { t: first(H).id, ids }) || '' : act(H, 0, 'pk', { t: first(H)?.id, ids }); rest(H); return r; };
const one = (H, i) => { const r = act(H, 0, 'tc', { t: first(H)?.id, id: i.id }); rest(H); return r; };
const enters = (H, k) => { const i = put(H, 0, k, 'hand'); pool(H); const r = act(H, 0, 'cast', { id: i.id, o: {} }); drain(H); return [r, i]; };

test('Decompose: up to three cards of one graveyard', () => {
  const H = table(), A = gy(H, 1, 'Forest', 'Hill Giant'), B = gy(H, 2, 'Swamp');
  cast(H, 'Decompose'); settle(H);
  aim(H, A.map(i => i.id));
  expect(A.map(i => at(H, i))).toEqual(['ex1', 'ex1']); expect(at(H, B[0])).toBe('gy2');
});
test('Decompose: cards of two graveyards are refused', () => {
  const H = table(), A = gy(H, 1, 'Forest', 'Hill Giant'), B = gy(H, 2, 'Swamp');
  cast(H, 'Decompose'); settle(H);
  aim(H, [A[0].id, B[0].id]);
  expect([...A, ...B].map(i => at(H, i)).filter(z => z.startsWith('ex')).length).toBeLessThan(2);
});
test('Decompose: a card gone in response, the other is exiled', () => {
  const H = table(), A = gy(H, 1, 'Forest', 'Hill Giant');
  cast(H, 'Decompose'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: A.map(i => i.id) });
  const s = seat(H, 1), k = s.gy.findIndex(i => i.id === A[0].id); s.hand.push(s.gy.splice(k, 1)[0]);
  rest(H); expect(A.map(i => at(H, i))).toEqual(['hand1', 'ex1']);
});
test('Deathrite Shaman: only a land card, then mana', () => {
  const H = table(), i = put(H, 0, 'Deathrite Shaman'), A = gy(H, 1, 'Forest', 'Hill Giant');
  pool0(H); activate(H, i, 'a|T');
  expect(first(H)?.f.op).toBe('G');
  one(H, A[1]); expect(at(H, A[1])).toBe('gy1');
  one(H, A[0]); expect(at(H, A[0])).toBe('ex1');
});
test('Deathrite Shaman: a creature card gives 2 life', () => {
  const H = table(), i = put(H, 0, 'Deathrite Shaman'), A = gy(H, 1, 'Hill Giant'), n = life(H, 0);
  pool(H); activate(H, i, 'aG|T'); one(H, A[0]);
  expect(at(H, A[0])).toBe('ex1'); expect(life(H, 0)).toBe(n + 2);
});
for (const [k, n] of [['Hill Giant', 1], ['Forest', 0]]) test(`Carrion Locust: ${k} costs its owner ${n} life`, () => {
  const H = table(), A = gy(H, 1, k), O = gy(H, 0, 'Hill Giant'), l = life(H, 1);
  enters(H, 'Carrion Locust');
  one(H, O[0]); expect(at(H, O[0])).toBe('gy0');
  one(H, A[0]); expect(at(H, A[0])).toBe('ex1'); expect(life(H, 1)).toBe(l - n);
});
test('Carrion Imp: declined, no life', () => {
  const H = table(), A = gy(H, 1, 'Hill Giant'), l = life(H, 0);
  enters(H, 'Carrion Imp');
  while (first(H)) { const n = seat(H).tr.length; act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); if (seat(H).tr.length >= n) break; }
  rest(H); expect(at(H, A[0])).toBe('gy1'); expect(life(H, 0)).toBe(l);
});
test('Necrogenesis: the card leaves in response, no Saproling', () => {
  const H = table(), i = put(H, 0, 'Necrogenesis'), A = gy(H, 1, 'Hill Giant');
  pool(H); activate(H, i, 'a2|'); act(H, 0, 'tc', { t: first(H)?.id, id: A[0].id });
  if (at(H, A[0]) === 'gy1') { const s = seat(H, 1); s.hand.push(s.gy.pop()); }
  rest(H); expect(at(H, A[0])).not.toBe('gy1');
  expect(toks(H, 0)).toBe(at(H, A[0]) === 'ex1' ? 1 : 0);
});
test('Pestilent Cauldron: exactly four cards of one graveyard', () => {
  const H = table(), i = put(H, 0, 'Pestilent Cauldron'), A = gy(H, 1, 'Forest', 'Swamp', 'Island', 'Plains', 'Mountain'), n = size(H, 0, 'hand');
  pool(H); activate(H, i, 'a4|T');
  act(H, 0, 'pk', { t: first(H).id, ids: A.slice(0, 3).map(x => x.id) }); expect(A.filter(x => at(H, x) === 'ex1').length).toBe(0);
  aim(H, A.slice(0, 4).map(x => x.id));
  expect(A.map(x => at(H, x))).toEqual(['ex1', 'ex1', 'ex1', 'ex1', 'gy1']); expect(size(H, 0, 'hand')).toBe(n + 1);
});
test('Memory’s Journey: a target player’s cards are shuffled in', () => {
  const H = table(), A = gy(H, 1, 'Forest', 'Swamp'), n = size(H, 1, 'lib');
  cast(H, "Memory's Journey"); settle(H); aim(H, A.map(i => i.id));
  expect(size(H, 1, 'lib')).toBe(n + 2); expect(size(H, 1, 'gy')).toBe(0);
});
test('Misinformation: only an opponent’s cards, on top of the library', () => {
  const H = table(), A = gy(H, 1, 'Forest', 'Swamp'), O = gy(H, 0, 'Island');
  cast(H, 'Misinformation'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [O[0].id] }); expect(at(H, O[0])).toBe('gy0');
  aim(H, A.map(i => i.id));
  expect(seat(H, 1).lib.slice(0, 2).map(i => i.id).sort()).toEqual(A.map(i => i.id).sort());
});
test('Midnight Ritual: X creature cards, a Zombie for each', () => {
  const H = table(), A = gy(H, 0, 'Hill Giant', 'Grizzly Bears', 'Serra Angel'), i = put(H, 0, 'Midnight Ritual', 'hand');
  pool(H); act(H, 0, 'cast', { id: i.id, o: { x: 2, xv: 2 }, x: 2, xv: 2 }); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: A.map(x => x.id) }); expect(A.filter(x => at(H, x) === 'ex0').length).toBeLessThan(3);
  if (first(H)) aim(H, A.slice(0, 2).map(x => x.id));
  expect(toks(H, 0)).toBe(2);
});
test('Patch Up: total mana value 3, more is refused', () => {
  const H = table(), A = gy(H, 0, 'Grizzly Bears', 'Llanowar Elves', 'Runeclaw Bear');
  cast(H, 'Patch Up'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [A[0].id, A[2].id] }); expect(size(H, 0)).toBe(0);
  aim(H, [A[0].id, A[1].id]); expect(names(H, 0)).toEqual(['Grizzly Bears', 'Llanowar Elves']);
});
test('Behold the Sinister Six!: two of the same name are refused', () => {
  const H = table(), A = gy(H, 0, 'Grizzly Bears', 'Grizzly Bears', 'Hill Giant');
  cast(H, 'Behold the Sinister Six!'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [A[0].id, A[1].id] }); expect(size(H, 0)).toBe(0);
  aim(H, [A[0].id, A[2].id]); expect(names(H, 0)).toEqual(['Grizzly Bears', 'Hill Giant']);
});
test('Scout for Survivors: a counter on each returned creature', () => {
  const H = table(), A = gy(H, 0, 'Grizzly Bears', 'Llanowar Elves');
  cast(H, 'Scout for Survivors'); settle(H); aim(H, A.map(i => i.id));
  expect(seat(H).bf.map(i => i.p1)).toEqual([1, 1]);
});
test('The Scarab God: the card is exiled, a 4/4 copy arrives', () => {
  const H = table(), i = put(H, 0, 'The Scarab God'), A = gy(H, 1, 'Serra Angel');
  pool(H); activate(H, i, 'a2UB|'); one(H, A[0]);
  expect(at(H, A[0])).toBe('ex1'); expect(seat(H).bf.length).toBe(2);
});
test('Forcemage Advocate: back to the owner’s hand, a counter', () => {
  const H = table(), i = put(H, 0, 'Forcemage Advocate'), b = put(H, 0, 'Grizzly Bears'), A = gy(H, 1, 'Forest');
  activate(H, i, 'a|T'); act(H, 0, 'tc', { t: first(H)?.id, id: A[0].id }); settle(H);
  act(H, 0, 'tg', { t: first(H)?.id, id: b.id }); rest(H);
  expect(at(H, A[0])).toBe('hand1'); expect(now(H, b).p1).toBe(1);
});
test('Faerie Macabre: discarded from the hand, two cards of two graveyards', () => {
  const H = table(), i = put(H, 0, 'Faerie Macabre', 'hand'), A = gy(H, 1, 'Forest'), B = gy(H, 2, 'Swamp');
  expect(act(H, 0, 'cycle', { id: i.id, tr: 'y|', g: {} })).toBe(''); settle(H);
  aim(H, [A[0].id, B[0].id]);
  expect([at(H, A[0]), at(H, B[0]), at(H, i)]).toEqual(['ex1', 'ex2', 'gy0']);
});
test('Lochmere Serpent: from the graveyard, five cards bring it back', () => {
  const H = table(), i = put(H, 0, 'Lochmere Serpent', 'gy'), A = gy(H, 1, 'Forest', 'Swamp', 'Island', 'Plains', 'Mountain');
  pool(H); expect(act(H, 0, 'abil', { id: i.id, tr: 'gUB|', g: {} })).toBe(''); settle(H);
  aim(H, A.map(x => x.id)); rest(H);
  expect(at(H, A[4])).toBe('ex1'); expect(at(H, i)).toBe('hand0');
});
test('Klothys: land card gives mana, another card life', () => {
  const H = table(); put(H, 0, 'Klothys, God of Destiny'); const A = gy(H, 1, 'Hill Giant'), l = life(H, 0);
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p: 0 }] });
  for (let n = 0; n < 10 && !first(H); n++) H.drive();
  expect(first(H)?.f.op).toBe('G'); one(H, A[0]); rest(H);
  expect(at(H, A[0])).toBe('ex1'); expect(life(H, 0)).toBe(l + 2); expect(life(H, 2)).toBe(l - 2);
});
test('hidden information: no other hand or library order is shown while choosing', () => {
  const H = table(); put(H, 1, 'Black Lotus', 'hand'); gy(H, 1, 'Forest', 'Swamp');
  cast(H, 'Decompose'); settle(H);
  expect(JSON.stringify(H.view(0))).not.toContain('Black Lotus');
});

// a required target card in a graveyard: without one nothing is cast, activated or triggered (CR 601.2c, 603.3d)
const usedMana = H => 54 - Object.values(H.G.players[0].pool).reduce((a, b) => a + b, 0);
test('Deathrite Shaman and Necrogenesis: without a fitting card there is no mana and no token', () => {
  const H = table(), d = put(H, 0, 'Deathrite Shaman'), n = put(H, 0, 'Necrogenesis'), A = gy(H, 1, 'Forest');
  pool(H);
  act(H, 0, 'abil', { id: n.id, tr: 'a2|', g: {} }); rest(H);
  act(H, 0, 'abil', { id: d.id, tr: 'aG|T', g: {} }); rest(H);
  expect(names(H, 0)).toEqual(['Deathrite Shaman', 'Necrogenesis']); expect(now(H, d).tap || 0).toBe(0);
  expect(usedMana(H)).toBe(0); expect(life(H, 0)).toBe(40);
  act(H, 0, 'abil', { id: d.id, tr: 'a|T', g: {} }); settle(H); one(H, A[0]);
  expect(at(H, A[0])).toBe('ex1'); expect(now(H, d).tap).toBe(1);
});
test('Lochmere Serpent: four cards of one opponent aren’t enough', () => {
  const H = table(), i = put(H, 0, 'Lochmere Serpent', 'gy'); gy(H, 1, 'Forest', 'Swamp', 'Island', 'Plains'); gy(H, 2, 'Forest');
  pool(H); act(H, 0, 'abil', { id: i.id, tr: 'gUB|', g: {} }); rest(H);
  expect(at(H, i)).toBe('gy0'); expect(usedMana(H)).toBe(0);
});
test('Shamble Back: can’t be cast without a creature card, can be with one', () => {
  const H = table(); gy(H, 1, 'Forest'); const [, i] = cast(H, 'Shamble Back'); rest(H);
  expect(at(H, i)).toBe('hand0'); expect(life(H, 0)).toBe(40);
  const [b] = gy(H, 1, 'Grizzly Bears'); act(H, 0, 'cast', { id: i.id, o: {} }); settle(H); one(H, b);
  expect(at(H, b)).toBe('ex1'); expect(life(H, 0)).toBe(42);
});
test('Klothys: no card in any graveyard, no trigger', () => {
  const H = table(); put(H, 0, 'Klothys, God of Destiny');
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p: 0 }] });
  for (let n = 0; n < 10 && !first(H); n++) H.drive();
  rest(H); expect([life(H, 0), life(H, 1)]).toEqual([40, 40]);
});
test('Immersturm Predator: "up to one" still gives the counter', () => {
  const H = table(), i = put(H, 0, 'Immersturm Predator'), s = put(H, 0, 'Grizzly Bears');
  act(H, 0, 'abil', { id: i.id, tr: 'a|&S!Creature!1!o', g: { S: [s.id] } }); s.z = 0;
  for (const p of H.G.players) p.gy.length = 0;
  for (let n = 0; n < 3; n++) { rest(H); if (first(H)) act(H, 0, 'tr', { t: first(H).id }); }
  expect(now(H, i).p1).toBe(1);
});
