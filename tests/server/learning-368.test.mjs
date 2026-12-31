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
const up = (H, p = 0) => { upkeep(H, p); step2(H); };
const step2 = H => { for (let n = 0; n < 9 && !H.G.prompts.length && !first(H); n++) { if (H.G.stack.length) act(H, 0, 'pass'); H.drive(); } };
const endOf = (H, p = 0) => { Object.assign(H.G, { active: p, mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p }] }); step2(H); };
const titles = H => H.G.prompts[0]?.options;

test('kinship: only the person sees the card; it may stay unrevealed', () => {
  const H = table(), x = put(H, 0, 'Wolf-Skull Shaman'); top(H, 0, 'Llanowar Elves'); up(H);
  expect(titles(H)).toEqual(['Reveal it', 'Leave it unrevealed']);
  expect(JSON.stringify(H.view(1))).not.toContain('Llanowar Elves');
  pick(H, 0, 'Leave'); expect(copies(H).length).toBe(0); expect(JSON.stringify(H.view(1))).not.toContain('Llanowar Elves');
  top(H, 0, 'Llanowar Elves'); up(H); pick(H, 0, 'Reveal'); step2(H); expect(copies(H).length).toBe(1); expect(x.c).toBe(0);
});
test('kinship: a card that shares no type is only seen', () => {
  const H = table(); put(H, 0, 'Wolf-Skull Shaman'); top(H, 0, 'Hill Giant'); up(H);
  expect(titles(H)).toEqual(['Continue']); expect(JSON.stringify(H.view(1))).not.toContain('Hill Giant'); pick(H, 0, 'Continue'); step2(H); expect(copies(H).length).toBe(0);
});
test('unless you remove counters: the person decides', () => {
  const H = table(), x = put(H, 0, 'Magmatic Sprinter', 'bf', { ct: { oil: 2 } }); endOf(H);
  expect(titles(H).length).toBe(2); pick(H, 0, 0); step2(H); expect(now(H, x)?.ct?.oil || 0).toBe(0);
  endOf(H); step2(H); expect(size(H, 0, 'hand')).toBe(1);
});
test('unless you pay mana for each card in hand', () => {
  const H = table(), x = put(H, 0, 'Extravagant Spirit'); put(H, 0, 'Hill Giant', 'hand'); lands(H, 'Island', 1); up(H);
  pick(H, 0, 'No'); step2(H); expect(now(H, x)).toBeUndefined();
});
test('unless you exile the top creature card of your graveyard', () => {
  const H = table(), x = put(H, 0, 'Barrow Ghoul'); put(H, 0, 'Hill Giant', 'gy'); put(H, 0, 'Grizzly Bears', 'gy'); up(H);
  pick(H, 0, 0); step2(H); expect(names(H, 0, 'gy')).toEqual(['Hill Giant']); expect(names(H, 0, 'ex')).toEqual(['Grizzly Bears']); expect(now(H, x)).toBeTruthy();
});
test('a mode chosen once is not offered again, also turns later', () => {
  const H = table(), x = put(H, 0, 'Demonic Pact'); up(H); const n = first(H).opts.length; expect(n).toBe(4);
  act(H, 0, 'mo', { t: first(H).id, ids: [2] }); step2(H); if (first(H)) answer(H, 'tr', {}); expect(size(H, 0, 'hand')).toBeGreaterThanOrEqual(2);
  H.G.turns += 4; up(H); expect(first(H).opts.length).toBe(3); expect(now(H, x).mu.L.length).toBe(1);
});
test('Loxodon Peacekeeper: the controller picks one of the tied players', () => {
  const H = table(), x = put(H, 0, 'Loxodon Peacekeeper'); H.G.players[1].life = H.G.players[2].life = 5; up(H);
  expect(titles(H)).toEqual(['B', 'C']); pick(H, 0, 'C'); step2(H); expect(now(H, x).c).toBe(2);
});
test('Drop of Honey: the person picks among creatures with the least power', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears'), b = put(H, 2, 'Runeclaw Bear'); put(H, 0, 'Drop of Honey'); put(H, 0, 'Hill Giant'); up(H);
  expect(titles(H).length).toBe(2); pick(H, 0, 'Runeclaw'); step2(H); expect(now(H, b)).toBeUndefined(); expect(now(H, a)).toBeTruthy();
});
test("Descendants' Path: the person may cast the card for nothing", () => {
  const H = table(); put(H, 0, "Descendants' Path"); put(H, 0, 'Grizzly Bears'); top(H, 0, 'Runeclaw Bear'); up(H);
  expect(H.G.prompts.length || first(H)).toBeTruthy(); if (H.G.prompts.length) pick(H, 0, 0); else answer(H, 'tr', {}); step2(H); expect(names(H, 0)).toContain('Runeclaw Bear');
});
test('Aether Vial: only a creature card with the right mana value', () => {
  const H = table(), v = put(H, 0, 'Aether Vial', 'bf', { qc: 2 }), b = put(H, 0, 'Grizzly Bears', 'hand'), g = put(H, 0, 'Hill Giant', 'hand');
  expect(activate(H, v, 'a|T')).toBe(''); drive(H); finish(H);
  act(H, 0, 'tg', { t: first(H).id, id: g.id }); expect(names(H, 0)).not.toContain('Hill Giant');
  act(H, 0, 'tg', { t: first(H).id, id: b.id }); step2(H); expect(names(H, 0)).toContain('Grizzly Bears');
});
test('Esperzoa: the person may return Esperzoa itself', () => {
  const H = table(), x = put(H, 0, 'Esperzoa'); put(H, 0, 'Sol Ring'); up(H); expect(first(H)).toBeTruthy();
  act(H, 0, 'tg', { t: first(H).id, id: x.id }); step2(H); expect(at(H, x)).toBe('hand'); expect(names(H, 0)).toEqual(['Sol Ring']);
});
test('Kynaios and Tiro: whoever puts no land onto the battlefield draws, only opponents', () => {
  const H = table(); put(H, 0, 'Kynaios and Tiro of Meletis');
  for (const s of [0, 1, 2, 3]) { H.G.players[s].lib = []; for (let n = 0; n < 9; n++) put(H, s, 'Forest', 'lib'); } // the shuffled deck has a few nonland cards
  endOf(H);
  for (let n = 0; n < 9 && H.G.prompts.length; n++) { pick(H, H.G.prompts[0].h, 0); step2(H); }
  expect([1, 2, 3].map(s => size(H, s, 'hand'))).toEqual([2, 1, 1]); expect(size(H, 0, 'hand')).toBe(0); // B has drawn for the turn as well
});
test('Lord of the Pit: the person picks the creature', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'); put(H, 0, 'Lord of the Pit'); up(H);
  expect(titles(H).length).toBe(2); pick(H, 0, 'Hill Giant'); step2(H); expect(now(H, a)).toBeUndefined(); expect(now(H, b)).toBeTruthy(); expect(life(H, 0)).toBe(40);
});
test('Kobayashi Maru Scenario and Zoyowa: nothing to choose does not stop the game', () => {
  const H = table(); put(H, 0, 'Kobayashi Maru Scenario'); put(H, 0, 'Zoyowa Lava-Tongue'); up(H);
  for (let n = 0; n < 6 && first(H); n++) { act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); step2(H); }
  expect(H.G.over).toBeFalsy(); expect(H.G.stack.length).toBe(0);
});
test('creatures get +X/+0, not +X/+X, also for a person', () => {
  const H = table(), a = put(H, 0, 'The Archimandrite'); many(H, 6, 'Forest', 'hand'); up(H);
  expect(life(H, 0)).toBe(42); expect([now(H, a).mp, now(H, a).mq || 0]).toEqual([2, 0]);
  const T = table(), q = put(T, 0, "Qala, Ajani's Pridemate", 'bf', { p1: 2 }), g = put(T, 0, 'Hill Giant');
  Object.assign(T.G, { active: 0, mine: 1, step: 'precombatMain', tasks: [] });
  expect(act(T, 0, 'atk', { A: [q, g].map(i => ({ id: i.id, def: 1 })) })).toBe(''); finish(T);
  expect([now(T, g).mp, now(T, g).mq || 0]).toEqual([2, 0]);
});
