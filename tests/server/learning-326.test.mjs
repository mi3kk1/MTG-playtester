// Requests 326 to 331 with a person: several targets, Strive, an effect for each of them, several target players, copies until end of turn.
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

test('Phalanx Formation: each extra target is paid once, both get it, heroic for each', () => {
  const H = table(), L = many(H, 0, 'Centaur Battlemaster', 2), o = put(H, 0, 'Grizzly Bears');
  strive(H, 'Phalanx Formation', 1, L.map(i => i.id));
  expect(spent(H)).toBe(5); expect(seat(H).tr.map(t => t.f.tr)).toEqual(['hr', 'hr']);
  for (let n = 0; n < 6; n++) { if (first(H)) act(H, 0, 'tr', { t: first(H).id }); drain(H); }
  expect(L.map(i => now(H, i).kw || '')).toEqual(['2', '2']); expect(now(H, o).kw || '').toBe('');
  expect(L.map(i => now(H, i).p1)).toEqual([3, 3]);
});
test('Phalanx Formation without the extra cost: one target, two are refused', () => {
  const H = table(), L = many(H, 0, 'Grizzly Bears', 2);
  cast(H, 'Phalanx Formation'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: L.map(i => i.id) }); drain(H);
  expect(L.filter(i => (now(H, i).kw || '').includes('2')).length).toBeLessThan(2);
});
test('Rime Chill: both tapped with a counter each, one card', () => {
  const H = table(), L = many(H, 1, 'Grizzly Bears', 3), n = size(H, 0, 'hand');
  cast(H, 'Rime Chill'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [L[0].id, L[1].id] }); drain(H); drain(H);
  expect(L.map(i => [!!now(H, i).tap, stun(now(H, i))])).toEqual([[true, 1], [true, 1], [false, 0]]);
  expect(size(H, 0, 'hand')).toBe(n + 1);
});
test('Rime Chill: three targets are refused', () => {
  const H = table(), L = many(H, 1, 'Grizzly Bears', 3);
  cast(H, 'Rime Chill'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: L.map(i => i.id) }); settle(H);
  expect(L.filter(i => now(H, i).tap).length).toBe(0);
});
test('Rime Chill with no target: the card is drawn', () => {
  const H = table(), n = size(H, 0, 'hand');
  cast(H, 'Rime Chill'); settle(H);
  if (first(H)) act(H, 0, 'pk', { t: first(H).id, ids: [] });
  drain(H); drain(H); expect(size(H, 0, 'hand')).toBe(n + 1);
});
test('Rime Chill: a target that leaves in response takes nothing away from the other', () => {
  const H = table(), L = many(H, 1, 'Grizzly Bears', 2);
  cast(H, 'Rime Chill'); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: L.map(i => i.id) });
  expect(H.G.stack.length).toBe(1);
  seat(H, 1).bf = seat(H, 1).bf.filter(i => i.id !== L[0].id); drain(H); drain(H);
  expect(stun(now(H, L[1]))).toBe(1); expect(now(H, L[1]).tap).toBeTruthy();
});
test('Hour of Need: a Sphinx for each controller', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears'), b = put(H, 2, 'Grizzly Bears');
  strive(H, 'Hour of Need', 1, [a.id, b.id]);
  expect([0, 1, 2, 3].map(s => toks(H, s))).toEqual([0, 1, 1, 0]); expect(spent(H)).toBe(5);
});
test('Fireball: X once, {1} for the second target, divided evenly between a player and a creature', () => {
  const H = table(), b = put(H, 1, 'Shivan Dragon'), l = life(H, 2);
  const i = put(H, 0, 'Fireball', 'hand'); pool(H);
  act(H, 0, 'cast', { id: i.id, o: { x: 5, xv: 5, kick: 1 }, x: 5, xv: 5 }); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [b.id, 'P2'] }); drain(H); drain(H);
  expect(now(H, b).dmg).toBe(2); expect(l - life(H, 2)).toBe(2); expect(spent(H)).toBe(7);
});
test('Fireball: only the legal target counts for the division', () => {
  const H = table(), L = many(H, 1, 'Shivan Dragon', 2), i = put(H, 0, 'Fireball', 'hand'); pool(H);
  act(H, 0, 'cast', { id: i.id, o: { x: 4, xv: 4, kick: 1 }, x: 4, xv: 4 }); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: L.map(x => x.id) });
  seat(H, 1).bf = seat(H, 1).bf.filter(x => x.id !== L[0].id); drain(H); drain(H);
  expect(now(H, L[1]).dmg).toBe(4);
});
test('Hunters’ Feast: any players, 6 life each; a wrong seat is refused', () => {
  const H = table(), l = [0, 1, 2, 3].map(s => life(H, s));
  cast(H, "Hunters' Feast"); settle(H);
  const t = first(H).id;
  act(H, 0, 'pk', { t, ids: ['P0', 'P7'] }); act(H, 0, 'pk', { t, ids: ['P0', 'P0'] }); settle(H);
  expect(life(H, 0)).toBe(l[0]);
  act(H, 0, 'pk', { t: first(H).id, ids: ['P0', 'P2'] }); drain(H); drain(H);
  expect([0, 1, 2, 3].map(s => life(H, s) - l[s])).toEqual([6, 0, 6, 0]);
});
test('Call the Coppercoats: creatures of both chosen opponents; yourself and a hexproof player are refused', () => {
  const H = table(); many(H, 1, 'Grizzly Bears', 2); many(H, 2, 'Grizzly Bears', 1); many(H, 0, 'Grizzly Bears', 3);
  put(H, 3, 'Leyline of Sanctity'); put(H, 3, 'Grizzly Bears');
  cast(H, 'Call the Coppercoats', { o: { kick: 1 } }); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: ['P0', 'P1'] }); act(H, 0, 'pk', { t: first(H).id, ids: ['P1', 'P3'] }); settle(H);
  expect(toks(H, 0)).toBe(0);
  act(H, 0, 'pk', { t: first(H).id, ids: ['P1', 'P2'] }); drain(H); drain(H);
  expect(toks(H, 0)).toBe(3); expect(spent(H)).toBe(5);
});
test('Hubris: a creature and its Auras go home, each to its owner', () => {
  const H = table(), b = put(H, 1, 'Grizzly Bears'); H.G.at = 1;
  put(H, 0, 'Pacifism', 'bf', { at: b.id }); put(H, 2, 'Pacifism', 'bf', { at: b.id });
  const [, n] = [0, [0, 1, 2].map(s => size(H, s, 'hand'))];
  cast(H, 'Hubris'); settle(H); answer(H, 'tg', { id: b.id }); drain(H); drain(H);
  expect([0, 1, 2].map(s => size(H, s, 'hand') - n[s])).toEqual([1, 1, 1]);
});
test('Candelabra of Tawnos: exactly the chosen lands, at most X', () => {
  const H = table(), x = put(H, 0, 'Candelabra of Tawnos'), L = many(H, 0, 'Forest', 3, { tap: 1 }); pool(H);
  act(H, 0, 'abil', { id: x.id, tr: 'aX|T', g: {}, x: 2, xv: 2 }); settle(H);
  if (!first(H)) throw new Error('nothing to choose ' + dbg(H));
  act(H, 0, 'pk', { t: first(H).id, ids: L.map(i => i.id) }); expect(L.filter(i => !now(H, i).tap).length).toBe(0);
  act(H, 0, 'pk', { t: first(H).id, ids: [L[0].id, L[2].id] }); drain(H); drain(H);
  expect(L.map(i => !!now(H, i).tap)).toEqual([false, true, false]);
});
test('Harness by Force: both come over untapped', () => {
  const H = table(), a = put(H, 1, 'Hill Giant', 'bf', { tap: 1 }), b = put(H, 2, 'Hill Giant', 'bf', { tap: 1 });
  strive(H, 'Harness by Force', 1, [a.id, b.id]);
  expect(names(H, 0)).toEqual(['Hill Giant', 'Hill Giant']); expect(H.G.players[0].bf.some(i => i.tap)).toBe(false);
});
test('Twinflame: a copy of each chosen creature, not of a third', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Serra Angel'); put(H, 0, 'Shivan Dragon');
  strive(H, 'Twinflame', 1, [a.id, b.id]);
  expect(size(H, 0)).toBe(5); expect(names(H, 0).filter(n => n === 'Shivan Dragon').length).toBe(1);
});
test('Twinflame: an opponent’s creature is refused', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'); put(H, 0, 'Serra Angel');
  strive(H, 'Twinflame', 0, [a.id]); expect(names(H, 0).filter(n => n === 'Hill Giant').length).toBe(0);
});
test('Cytoshape: the creature to copy is chosen on resolution, a legendary one isn’t offered', () => {
  const H = table(), a = put(H, 0, 'Llanowar Elves'); put(H, 1, 'Shivan Dragon'); put(H, 1, 'Tifa Lockhart');
  cast(H, 'Cytoshape'); settle(H);
  act(H, 0, first(H).f.tgs ? 'pk' : 'pk', { t: first(H).id, ids: [a.id] }); drain(H); drain(H);
  const P = H.G.prompts[0]; expect(P?.t).toBe('rulePick'); expect(P.options.join()).not.toContain('Tifa');
  pick(H, 0, 'Shivan Dragon'); drain(H); expect(now(H, a).k).toBe('Shivan Dragon');
  Object.assign(H.G, { mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] });
  for (let n = 0; n < 6; n++) { H.drive(); for (const s of H.open()) act(H, s, 'pass'); }
  expect(now(H, a).k).toBe('Llanowar Elves');
});
test('Thraben Charm: graveyards of the chosen players only', () => {
  const H = table(); for (const s of [1, 2, 3]) put(H, s, 'Forest', 'gy');
  cast(H, 'Thraben Charm'); settle(H); act(H, 0, 'mo', { t: first(H).id, ids: [2] }); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: ['P1', 'P3'] }); drain(H); drain(H);
  expect([1, 2, 3].map(s => size(H, s, 'gy'))).toEqual([0, 1, 0]);
});
test('Smile at Death: two small creatures return, a counter on each', () => {
  const H = table(); put(H, 0, 'Smile at Death'); const a = put(H, 0, 'Grizzly Bears', 'gy'), b = put(H, 0, 'Llanowar Elves', 'gy'), c = put(H, 0, 'Hill Giant', 'gy');
  for (let n = 0; n < 5; n++) spare(H);
  upkeep(H, 0); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: [a.id, b.id] }); drain(H); drain(H);
  expect([a, b].map(i => now(H, i)?.p1)).toEqual([1, 1]); expect(names(H, 0, 'gy')).toEqual(['Hill Giant']);
});
test('Soul of Emancipation: a token for each controller', () => {
  const H = table(), a = put(H, 1, 'Sol Ring'), b = put(H, 2, 'Hill Giant'); put(H, 3, 'Hill Giant');
  cast(H, 'Soul of Emancipation'); drain(H); drain(H);
  act(H, 0, 'pk', { t: first(H)?.id, ids: [a.id, b.id] }); drain(H); drain(H);
  expect([0, 1, 2, 3].map(s => toks(H, s))).toEqual([0, 1, 1, 0]);
});
test('Stall for Time: counters only with the kicker, paid once', () => {
  for (const k of [0, 1]) {
    const H = table(), L = many(H, 1, 'Grizzly Bears', 2);
    cast(H, 'Stall for Time', { o: { kick: k } }); settle(H);
    act(H, 0, 'pk', { t: first(H).id, ids: L.map(i => i.id) }); drain(H); drain(H);
    expect(L.map(i => stun(now(H, i)))).toEqual([k, k]); expect(spent(H)).toBe(3 + 2 * k);
  }
});
test('Setessan Tactics: the creature gets the fight ability', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears');
  strive(H, 'Setessan Tactics', 0, [a.id]);
  const r = act(H, 0, 'abil', { id: a.id, tr: 'a|T', g: {} }); settle(H); expect(r).toBe('');
  answer(H, 'tg', { id: b.id }); drain(H); drain(H);
  expect(size(H, 1)).toBe(0); expect(now(H, a).dmg).toBe(2);
});
test('Colossal Heroics countered: nothing happens, and nothing is left to choose', () => {
  const H = table(), L = many(H, 0, 'Grizzly Bears', 2, { tap: 1 });
  cast(H, 'Colossal Heroics', { o: { kick: 1 } }); settle(H);
  act(H, 0, 'pk', { t: first(H).id, ids: L.map(i => i.id) });
  H.G.stack.pop(); drain(H);
  expect(L.every(i => now(H, i).tap && !now(H, i).mp)).toBe(true); expect(first(H)).toBeUndefined();
});
