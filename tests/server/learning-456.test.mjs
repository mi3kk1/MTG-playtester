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


const setLib = (H, s, ...L) => { seat(H, s).lib = []; for (const k of L) put(H, s, k, 'lib'); };
const pend = (H, i, d = 0) => { hit(H, i, 1); finish(H); };
const exiled = (H, s, q) => { const v = H.view(s); return (v.G ?? v.g ?? v).players[q].ex.map(i => i.k); };
const xile = (H, s, i, k, x = {}) => put(H, s, k, 'ex', { xl: i.id, xlo: i.objectId, ...x });
// what waits: the options of the prompt, chosen by their start
const opt = (H, s, n) => { pick(H, s, n); finish(H); };
const cmdr = (H, k, tax = 0) => { const i = put(H, 0, k, 'cmd', { cmd: 1 }), p = seat(H); p.cmd = [i]; p.tax = { [i.id]: tax }; return i; };
const views = H => { for (const s of [-1, 0, 1, 2, 3]) H.view(s); };
const log = H => JSON.stringify(H.G.log || []);
const search = (H, i) => { const t = first(H), f = t.f; act(H, 0, 'trdrop', { t: t.id, peek: 'all' }); act(H, 0, 'srch', { id: i.id, f, n: t.n, s: t.s, last: 1 }); finish(H); };
const scryOff = H => { while (first(H)?.f.op === 'w') act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); };
const tp = (H, s) => { answer(H, 'tp', { p: s }); finish(H); };
const tgt = (H, i) => { answer(H, 'tg', { id: i.id }); finish(H); };
const where = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'hand', 'gy', 'ex', 'lib', 'cmd']) if (p[z].some(x => x.id === i.id)) return z; return 'stack'; };
// casts k from hand with exactly this mana
const paid = (H, k, mana, o = {}, a = {}) => { const i = put(H, 0, k, 'hand'); pool0(H, mana); const r = act(H, 0, 'cast', { id: i.id, o, ...a }); return [r, i]; };
const play = (H, k, mana, o, a) => { const r = paid(H, k, mana, o, a); finish(H); return r[1]; };
const hitBy = (H, ...L) => { H.G.hits = { t: H.G.turns, L: L.map(i => ({ c: 0, y: H.card(i).t, ...(i.cmd && { cmd: 1 }) })) }; };
const modes = (H, ...L) => { act(H, 0, 'mo', { t: first(H).id, ids: L }); finish(H); };
const foeSpell = (H, k, x = {}) => {
  const g = H.G, c = { k, id: g.nid++, objectId: g.nid++, o: 1, c: 1, ...x }, s = { id: g.nid++, p: 1, c, fx: [], x: 0, from: 'hand' };
  s.g = s.id; g.stack.push(s); g.priority = { id: s.id, seat: 0, wait: 'stack', passed: [], seq: 1 }; return s;
};
const counters = (H, k, s) => { const h = put(H, 0, k, 'hand'); pool(H); act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id }); expect(H.G.stack.some(x => x.c.id === h.id)).toBe(true); for (let n = 0; n < 6 && !H.G.prompts.length && H.G.stack.some(x => x.c.id === h.id); n++) { act(H, 0, 'pass', {}); H.drive(); } };
const alt = (H, k, mana, ch, o = {}) => play(H, k, mana, { aw: 0, ...(ch && { ch }), ...o });
const pk = (H, ...L) => { const r = answer(H, 'pk', { ids: L.map(i => typeof i === 'string' ? i : i.id) }); finish(H); return r; };
const ct = (H, i, k) => { const x = now(H, i); return k === 'p1' ? Math.max(0, x?.p1 || 0) : k === 'm1' ? m1(x) : x?.ct?.[k] || 0; };
const ask = (H, n) => { const P = H.G.prompts[0]; expect(P?.t).toBe('rulePick'); const i = typeof n === 'number' ? n : P.options.findIndex(o => o.startsWith(n)); expect(i).toBeGreaterThanOrEqual(0); act(H, P.h, 'rulePick', { seq: P.seq, pick: i }); finish(H); };
// 448
const swing = (H, L, d = 1) => { H.G.step = 'precombatMain'; const r = act(H, 0, 'atk', { A: L.map(i => ({ id: i.id, def: d })) }); drive(H); return r; };
const attacks = (H, i) => !!now(H, i)?.tap; // none of them has vigilance
const kw = (H, i, l) => (now(H, i)?.kw || '').includes(l);
const option = (H, n) => { const P = H.G.prompts[0]; expect(P?.t).toBe('rulePick'); const i = P.options.findIndex(o => o.startsWith(n)); expect(i).toBeGreaterThanOrEqual(0); act(H, P.h, 'rulePick', { seq: P.seq, pick: i }); drive(H); };
const on = (H, k, h, s = 0, x = {}) => { const i = put(H, s, k, 'bf', { at: h.id, ...x }); H.G.at = 1; return i; };
const pays = H => { const r = act(H, 0, 'trpay', { t: first(H).id, g: {} }); finish(H); return r; };
const drops = H => { act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); };
const power = (H, i) => H.card(now(H, i)) && H.view(0) && now(H, i);
const trOf = (H, i, op) => H.card(i).fx.find(f => f.op === op).tr;
// what an Aura or Equipment gives: the rule text as the ability list shows it
const given = (H, i, re) => { const v = JSON.stringify(H.view(0)); return v; };
const gives = (e, rule) => rule.replaceAll('$$', `${e.id}_${e.objectId}`);
// 456
test('Blazing Torch: one target, the Torch is the price', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), t = on(H, 'Blazing Torch', a); activate(H, a, gives(t, 'a|T&W!s!$$!b')); finish(H); tp(H, 1); expect(life(H, 1)).toBe(38); expect(where(H, t)).toBe('gy'); expect(!!now(H, a).tap).toBe(true); for (const s of [-1, 0, 1]) H.view(s);
});
test('the same ability is not there without the Torch, nor for its controller when it sits on a foe\'s creature', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 1, 'Grizzly Bears'), t = on(H, 'Blazing Torch', b); activate(H, a, gives(t, 'a|T&W!s!$$!b')); activate(H, b, gives(t, 'a|T&W!s!$$!b')); finish(H); expect(first(H)).toBeUndefined(); expect(where(H, t)).toBe('bf'); expect(!!now(H, b).tap).toBe(false);
});
test('Razor Boomerang: damage, and back to the hand', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Birds of Paradise'), t = on(H, 'Razor Boomerang', a); activate(H, a, gives(t, 'a|T&W!u!$$!b')); finish(H); tgt(H, x); finish(H); expect(where(H, x)).toBe('gy'); expect(where(H, t)).toBe('hand');
});
test('Leonin Bola: its target is gone in response, the Bola is off anyway', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'), t = on(H, 'Leonin Bola', a); activate(H, a, gives(t, 'a|T&W!u!$$')); if (first(H)) act(H, 0, 'tg', { t: first(H).id, id: x.id }); finish(H); expect(now(H, t).at == null).toBe(true); expect(!!now(H, x).tap).toBe(true);
});
test('Sunforger: unattached once, the card is cast free', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), t = on(H, 'Sunforger', a); setLib(H, 0, 'Lightning Bolt', 'Forest', 'Forest'); pool(H); activate(H, t, 'aRW|&W!u!S'); finish(H); expect(now(H, t).at == null).toBe(true); expect(first(H)?.f.op).toBe('U'); search(H, seat(H).lib.find(i => i.k === 'Lightning Bolt')); finish(H); const w = wait(H); expect(w).not.toBe('-');
});
test('Sunforger not attached: nothing to pay with', () => {
  const H = table(), t = put(H, 0, 'Sunforger'); pool(H); activate(H, t, 'aRW|&W!u!S'); finish(H); expect(first(H)).toBeUndefined(); expect(H.G.stack.length).toBe(0);
});
test('Spare Dagger: pay with it, or keep it', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), t = on(H, 'Spare Dagger', a); swing(H, [a]); expect(where(H, t)).toBe('bf'); pays(H); if (first(H)) tp(H, 2); expect(where(H, t)).toBe('gy'); expect(life(H, 2)).toBe(39);
  const J = table(), b = put(J, 0, 'Hill Giant'), u = on(J, 'Spare Dagger', b); swing(J, [b]); drops(J); expect(where(J, u)).toBe('bf');
});
test('Foot Chopper: cards for the creature, or none', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), t = on(H, 'Foot Chopper', a); setLib(H, 0, ...Array(9).fill('Forest')); hit(H, a); pays(H); expect(where(H, a)).toBe('gy'); expect(hand(H)).toBe(3);
  const J = table(), b = put(J, 0, 'Hill Giant'), u = on(J, 'Foot Chopper', b); hit(J, b); drops(J); expect(where(J, b)).toBe('bf'); expect(hand(J)).toBe(0);
});
test('Ogre-Head Helm: the whole hand, then three', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); on(H, 'Ogre-Head Helm', a); many(H, 2, 'Island', 'hand'); setLib(H, 0, ...Array(9).fill('Forest')); hit(H, a); pays(H); act(H, 0, 'picked', { ids: seat(H).hand.map(i => i.id) }); finish(H); expect(names(H, 0, 'hand')).toEqual(['Forest', 'Forest', 'Forest']); expect(where(H, a)).toBe('gy');
});
test('Betrothed of Fire: the enchanted creature is the price, once', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'), e = on(H, 'Betrothed of Fire', a); activate(H, e, 'a|&W!s!H'); finish(H); expect(where(H, a)).toBe('gy'); expect(where(H, b)).toBe('bf'); expect(where(H, e)).toBe('gy');
});
test('Earthlore: taps the land, aims at a blocker', () => {
  const H = table(), l = put(H, 0, 'Forest'), e = on(H, 'Earthlore', l), x = put(H, 0, 'Grizzly Bears'), y = put(H, 0, 'Grizzly Bears'), a = put(H, 1, 'Hill Giant'); Object.assign(H.G, { active: 1, step: 'declareBlockers', cb: { p: 1, atks: [{ id: a.id, def: 0 }], bl: { [a.id]: [x.id] }, s: 0 } }); theirs(H); activate(H, e, 'a|&W!t!H'); if (first(H)) tgt(H, y); if (first(H)) tgt(H, x); expect(!!now(H, l).tap).toBe(true);
});
test('Multani\'s Harmony: the creature taps for mana', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); on(H, 'Multani\'s Harmony', a); act(H, 0, 'tap', { id: a.id, c: 'U' }); if (H.G.prompts.length) ask(H, 0); expect(!!now(H, a).tap).toBe(true); expect(Object.values(seat(H).pool).reduce((x, y) => x + y, 0)).toBe(1);
});
test('Psychic Overload: two artifact cards, not one', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { tap: 1 }), e = on(H, 'Psychic Overload', a), L = many(H, 2, 'Ornithopter', 'hand'); act(H, 0, 'abil', { id: a.id, tr: 'a|&D!2!Artifact', g: { D: L.map(i => i.id) } }); finish(H); expect(!!now(H, a).tap).toBe(false); expect(hand(H)).toBe(0);
  const J = table(), b = put(J, 0, 'Hill Giant', 'bf', { tap: 1 }); on(J, 'Psychic Overload', b); const M = [put(J, 0, 'Ornithopter', 'hand'), put(J, 0, 'Forest', 'hand')]; act(J, 0, 'abil', { id: b.id, tr: 'a|&D!2!Artifact', g: { D: M.map(i => i.id) } }); finish(J); expect(!!now(J, b).tap).toBe(true); expect(hand(J)).toBe(2);
});
// 457
test('Grafted Wargear moves: the first creature is sacrificed', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'), e = on(H, 'Grafted Wargear', a); pool(H); activate(H, e, 'q0|'); finish(H); tgt(H, b); expect(now(H, e).at).toBe(b.id); expect(where(H, a)).toBe('gy'); expect(where(H, b)).toBe('bf');
});
test('Enormous Energy Blade taps what it is put on', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), e = put(H, 0, 'Enormous Energy Blade'); pool(H); activate(H, e, 'q2|'); finish(H); tgt(H, a); expect(!!now(H, a).tap).toBe(true);
});
// 460
test('Pitiless Fists: fight, or none', () => {
  const H = table(), a = put(H, 0, 'Shivan Dragon'), x = put(H, 1, 'Hill Giant'), c = put(H, 0, 'Pitiless Fists', 'hand'); pool(H); act(H, 0, 'cast', { id: c.id, o: {} }); finish(H); tgt(H, a); finish(H); expect(first(H)?.f.op).toBe('F'); tgt(H, x); expect(where(H, x)).toBe('gy'); expect(now(H, a).dmg).toBe(3);
  const J = table(), b = put(J, 0, 'Shivan Dragon'), y = put(J, 1, 'Hill Giant'), d = put(J, 0, 'Pitiless Fists', 'hand'); pool(J); act(J, 0, 'cast', { id: d.id, o: {} }); finish(J); tgt(J, b); finish(J); drops(J); expect(where(J, y)).toBe('bf'); expect(where(J, d)).toBe('bf');
});
test('nobody to fight: nothing waits', () => {
  const J = table(), b = put(J, 0, 'Shivan Dragon'), d = put(J, 0, 'Pitiless Fists', 'hand'); pool(J); act(J, 0, 'cast', { id: d.id, o: {} }); finish(J); tgt(J, b); finish(J); expect(where(J, d)).toBe('bf'); if (first(J)) drops(J); expect(first(J)).toBeUndefined();
});
test('Hunter\'s Bow: first yours, then theirs', () => {
  const H = table(), a = put(H, 0, 'Shivan Dragon'), b = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'); enters(H, 'Hunter\'s Bow'); tgt(H, b); finish(H); expect(first(H)?.f.op).toBe('F'); tgt(H, x); const w = now(H, x); expect(w.dmg).toBe(2); expect(now(H, b).dmg || 0).toBe(0);
});
test('Novel Nunchaku: attached to your choice, which fights', () => {
  const H = table(), a = put(H, 0, 'Shivan Dragon'), b = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Hill Giant'), [, e] = resolves(H, 'Novel Nunchaku'); tgt(H, b); finish(H); tgt(H, x); expect(now(H, e).at).toBe(b.id); expect(where(H, x)).toBe('gy'); expect(now(H, a).dmg || 0).toBe(0);
});
test('Assassin Gauntlet: a creature of yours and an opponent', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), x = put(H, 2, 'Hill Giant'), y = put(H, 1, 'Hill Giant'), [, e] = resolves(H, 'Assassin Gauntlet'); for (let n = 0; n < 3 && first(H); n++) { if (first(H).f.op === 'eqa') tgt(H, a); else tp(H, 2); } expect(now(H, e).at).toBe(a.id); expect(!!now(H, x).tap).toBe(true); expect(!!now(H, y).tap).toBe(false);
});
test('Hardlight Containment: exiled until the Aura leaves', () => {
  const H = table(), a = put(H, 0, 'Ornithopter'), x = put(H, 1, 'Hill Giant'), c = put(H, 0, 'Hardlight Containment', 'hand'), d = put(H, 0, 'Disenchant', 'hand'); pool(H); act(H, 0, 'cast', { id: c.id, o: {} }); finish(H); tgt(H, a); finish(H); tgt(H, x); expect(where(H, x)).toBe('ex'); pool(H); act(H, 0, 'cast', { id: d.id, o: {} }); finish(H); if (first(H)) tgt(H, c); expect(where(H, c)).toBe('gy'); expect(names(H, 1)).toEqual(['Hill Giant']);
});
// 461
test('Assault Suit in an opponent\'s upkeep: yes', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { tap: 1 }), e = on(H, 'Assault Suit', a); upkeep(H, 1); finish(H); if (H.G.prompts.length) ask(H, 0); else if (first(H)) pays(H); finish(H); expect(now(H, a).c).toBe(1); expect(!!now(H, a).tap).toBe(false); expect(now(H, e).at).toBe(a.id);
});
test('Assault Suit: no', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { tap: 1 }); on(H, 'Assault Suit', a); upkeep(H, 1); finish(H); if (H.G.prompts.length) ask(H, 1); else if (first(H)) drops(H); expect(now(H, a).c).toBe(0); expect(!!now(H, a).tap).toBe(true);
});
test('a creature in an Assault Suit is no price', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), c = put(H, 0, 'Carrion Feeder'); on(H, 'Assault Suit', a); act(H, 0, 'abil', { id: c.id, tr: trOf(H, c, 'P'), g: { S: [a.id] } }); finish(H); expect(where(H, a)).toBe('bf');
});
test('Morgul-Knife Wound: two life, or the creature', () => {
  const H = table(), a = put(H, 0, 'Shivan Dragon'); on(H, 'Morgul-Knife Wound', a, 1); upkeep(H, 0); finish(H); pays(H); expect(life(H, 0)).toBe(38); expect(where(H, a)).toBe('bf');
  const J = table(), b = put(J, 0, 'Shivan Dragon'); on(J, 'Morgul-Knife Wound', b, 1); upkeep(J, 0); finish(J); drops(J); expect(life(J, 0)).toBe(40); expect(where(J, b)).toBe('ex');
});
test('Ordeal of Purphoros: the reward has a target', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2 }), e = on(H, 'Ordeal of Purphoros', a), x = put(H, 2, 'Hill Giant'); swing(H, [a]); finish(H); expect(where(H, e)).toBe('gy'); tgt(H, x); expect(where(H, x)).toBe('gy'); expect(now(H, a).p1).toBe(3);
});
test('Ordeal of Nylea: up to two basic lands', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 2 }); on(H, 'Ordeal of Nylea', a); setLib(H, 0, 'Forest', 'Island', 'Hill Giant'); swing(H, [a]); finish(H); expect(first(H)?.f.op).toBe('R');
});
test('Brilliant Wings moves for one mana', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), e = on(H, 'Brilliant Wings', a), [, b] = resolves(H, 'Grizzly Bears'); pool(H); pays(H); expect(now(H, e).at).toBe(b.id);
});
test('Pemmin\'s Aura: one way or the other', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { tap: 1 }), e = on(H, 'Pemmin\'s Aura', a); pool(H); activate(H, e, 'aU|'); finish(H); expect(!!now(H, a).tap).toBe(false); activate(H, e, 'a1|'); finish(H); modes(H, 1); expect(first(H)).toBeUndefined();
});
test('Sword of the Paruns: tap or untap', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), e = on(H, 'Sword of the Paruns', a); pool(H); activate(H, e, 'a3|'); finish(H); modes(H, 0); expect(!!now(H, a).tap).toBe(true); pool(H); activate(H, e, 'a3|'); finish(H); modes(H, 1); expect(!!now(H, a).tap).toBe(false);
});
test('Rakdos Riteknife: that player chooses what goes', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), e = on(H, 'Rakdos Riteknife', a, 0, { qc: 2 }); many(H, 3, 'Forest', 'bf', 1); pool(H); activate(H, e, 'aBR|s'); finish(H); tp(H, 1); finish(H); const P = H.G.prompts[0]; expect(where(H, e)).toBe('gy'); if (P) expect(P.h).toBe(1); if (P) act(H, 1, 'picked', { seq: P.seq, ids: seat(H, 1).bf.slice(0, 2).map(i => i.id) }); finish(H); if (!P && seat(H, 1).tr[0]) { act(H, 1, 'picked', { t: seat(H, 1).tr[0].id, ids: seat(H, 1).bf.slice(0, 2).map(i => i.id) }); finish(H); } expect(seat(H, 1).gy.length).toBe(2);
});
test('Inventor\'s Axe: energy for the equip', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'), [, e] = resolves(H, 'Inventor\'s Axe'); tgt(H, a); expect(now(H, e).at).toBe(a.id); activate(H, e, 'q|&E!2'); finish(H); tgt(H, b); expect(now(H, e).at).toBe(b.id); activate(H, e, 'q|&E!2'); finish(H); expect(first(H)).toBeUndefined();
});
test('Den of the Bugbear: attacks with a Goblin beside it', () => {
  const H = table(), d = put(H, 0, 'Den of the Bugbear'); pool(H); activate(H, d, 'a3R|'); finish(H); swing(H, [d]); finish(H); option(H, 'C'); expect(seat(H).bf.length).toBe(2); expect(!!seat(H).bf[1].tap).toBe(true);
});
test('Super State: everybody else', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'); on(H, 'Super State', a); H.drive(); hit(H, a); finish(H); expect([0, 1, 2, 3].map(s => life(H, s))).toEqual([40, 31, 31, 31]);
});
test('Frenzied Fugue: yours for the turn, every turn', () => {
  const H = table(), a = put(H, 1, 'Shivan Dragon', 'bf', { tap: 1 }), e = on(H, 'Frenzied Fugue', a); upkeep(H, 0); finish(H); expect(now(H, a).c).toBe(0); expect(!!now(H, a).tap).toBe(false); expect(where(H, e)).toBe('bf');
});
test('Uneasy Alliance: exiled, and a Ninja', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), e = on(H, 'Uneasy Alliance', a); pool(H); activate(H, e, 'a5|s'); finish(H); expect(where(H, a)).toBe('ex'); expect(where(H, e)).toBe('gy'); expect(seat(H).bf.length).toBe(1);
});
// found while the package was checked
const march = (H, i, a = {}) => { H.G.at = 1; act(H, 0, 'atk', { A: [{ id: i.id, def: 1, ...a }] }); go(H); };
test('The Reaver Cleaver: a planeswalker is hit once, not twice', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), w = put(H, 1, 'Ajani Goldmane', 'bf', { loy: 9 }); on(H, 'The Reaver Cleaver', a); march(H, a, { w: w.id, t: w.id, pw: w.id });
  expect(now(H, w).loy).toBe(5); expect(copies(H).length).toBe(4);
});
test('The Spear of Bashenga: only an attack on the monarch counts', () => {
  for (const [mon, n] of [[1, 1], [0, 0], [2, 0]]) { const H = table(), a = put(H, 0, 'Hill Giant'); put(H, 1, 'Sol Ring', 'bf', { tap: 1 }); on(H, 'The Spear of Bashenga', a); H.G.mon = mon; march(H, a); expect([mon, seat(H).tr.length]).toEqual([mon, n]); }
});
test('Volition Reins and Howl of the Hunt ask for the permanent they end up on', () => {
  for (const [k, host, tap] of [['Volition Reins', 'Serra Angel', false], ['Howl of the Hunt', 'Russet Wolves', false], ['Howl of the Hunt', 'Hill Giant', true]]) {
    const H = table(), a = put(H, 0, host, 'bf', { tap: 1 }); cast(H, k); target(H, a); finish(H); expect([k, host, !!now(H, a).tap]).toEqual([k, host, tap]);
  }
});
test('Assault Suit: an edict can\'t be answered with that creature', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'); on(H, 'Assault Suit', a); cast(H, 'Innocent Blood'); finish(H);
  act(H, 0, 'picked', { ids: [a.id] }); expect(H.G.prompts[0]?.t).toBe('sac'); act(H, 0, 'picked', { ids: [b.id] }); finish(H); expect(at(H, a)).toBe('bf'); expect(at(H, b)).toBe('gy');
  const J = table(), c = put(J, 0, 'Hill Giant'); on(J, 'Assault Suit', c); cast(J, 'Innocent Blood'); finish(J); expect(J.G.prompts.length).toBe(0); expect(at(J, c)).toBe('bf');
});
