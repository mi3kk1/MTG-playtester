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
const clash = (H, s, d, A, bl = {}) => { Object.assign(H.G, { active: s, mine: 0, priority: null, step: 'combatDamage', cb: { p: s, atks: A.map(i => ({ id: i.id, def: d })), bl, s: 0 }, tasks: [{ t: 'dmg', p: s }] }); for (let n = 0; n < 12 && !H.G.prompts.length && !first(H) && H.G.cb; n++) { H.drive(); if (H.G.cb && !H.G.prompts.length && H.owner() != null) act(H, H.owner(), 'pass'); } };
const roleNames = (H, i) => H.G.players.flatMap(p => p.bf).filter(s => s.at === i.id && /Role/.test(H.card(s).t)).map(s => H.card(s).n).sort().join();
const isCr = (H, i) => !!H.card(now(H, i)).cr;
const main = (H, s = 0) => { Object.assign(H.G, { active: s, mine: 1, step: 'precombatMain', tasks: [], priority: null }); H.drive(); };
const trOf1 = (H, i, op) => H.card(i).fx.find(f => f.op === op).tr;
const cursed = (H, k, d, s = 0, x = {}) => put(H, s, k, 'bf', { atp: d, ...x });
const endStep = (H, s = 0) => { Object.assign(H.G, { active: s, mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: s }] }); for (let n = 0; n < 8 && !first(H) && !H.G.prompts.length && H.G.step !== 'cleanup'; n++) { H.drive(); if (H.G.stack.length && !H.G.prompts.length && !first(H)) act(H, H.owner() ?? 0, 'pass'); } };
const filler = (H, s = 0, n = 12) => { seat(H, s).lib = []; for (let j = 0; j < n; j++) put(H, s, 'Forest', 'lib'); };
const copyOf = (H, k, s = 0) => seat(H, s).bf.filter(i => H.card(i).n === k).length;
const qn = H => H.G.prompts[0];
const says = (H, s, ...L) => { for (const n of L) { const P = qn(H); expect(P?.t).toBe('rulePick'); expect(P.h).toBe(s); const i = P.options.findIndex(o => o.startsWith(n)); if (i < 0) throw Error(`no ${n} in ${P.options} (${P.text || P.q || ''})`); act(H, s, 'rulePick', { seq: P.seq, pick: i }); finish(H); } };
const tapAb = (H, i, op, g = {}, x = {}) => { pool(H); const r = act(H, 0, 'abil', { id: i.id, tr: H.card(now(H, i)).fx.find(f => f.op === op && /^[aL]/.test(f.tr)).tr, g, ...x }); finish(H); return r; };
const N1 = (H, i) => H.card(now(H, i)).n, Ty = (H, i) => H.card(now(H, i)).t;
const aims = (H, i) => { const t = first(H); try { answer(H, 'tg', { id: i.id }); } catch (e) { return false; } return first(H) !== t; };
const strikes = (H, i, d = 1) => { const a = now(H, i); a.tap = 1; clash(H, a.c, d, [a]); finish(H); };
const combat = H => { Object.assign(H.G, { active: 0, mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); finish(H); };
const nextTurn = (H, s) => { Object.assign(H.G, { active: (s + 3) % 4, mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p: s }] }); finish(H); };
const over = H => { Object.assign(H.G, { mine: 0, tasks: [{ t: 'end2', p: H.G.active }] }); for (let n = 0; n < 6 && H.G.tasks.some(t => t.t === 'end2'); n++) H.drive(); main(H); };
const cast0 = (H, k, o, a) => { const i = put(H, 0, k, 'hand'); pool(H); const r = act(H, 0, 'cast', { id: i.id, o: o || {}, ...a }); finish(H); return i; };
const filled = H => Object.fromEntries(Object.entries(seat(H, 0).pool).filter(e => e[1]));
// casts a card from hand with the permanents alone
const pays = (H, k, o = {}, a = {}) => { const i = put(H, 0, k, 'hand'); seat(H, 0).pool = {}; const r = act(H, 0, 'cast', { id: i.id, o, ...a }); finish(H); return i; };
const gone = (H, i) => where(H, i) !== 'hand';
const ready = (H, ...L) => L.map(k => put(H, 0, k, 'bf', { sick: 0 }));
test('Plaza of Heroes: a legendary spell in any color, others only in a color of a legendary permanent', () => {
  const H = table(); ready(H, 'Plaza of Heroes'); expect(gone(H, pays(H, 'Lightning Bolt'))).toBe(false); expect(gone(H, pays(H, 'Savannah Lions'))).toBe(false); expect(gone(H, pays(H, 'Isamaru, Hound of Konda'))).toBe(true);
  const [z] = ready(H, 'Plaza of Heroes'); expect(gone(H, pays(H, 'Savannah Lions'))).toBe(true); expect(now(H, z).tap).toBe(1); views(H);
});
test('Plaza of Heroes tapped by hand gives {C} or a color of a legendary permanent', () => {
  const H = table(), [z] = ready(H, 'Plaza of Heroes', 'Isamaru, Hound of Konda'); act(H, 0, 'tap', { id: z.id }); const f = filled(H); expect(Object.values(f)).toEqual([1]); expect([...Object.keys(f)[0]].sort().join('')).toBe('CW'); act(H, 0, 'tap', { id: z.id }); expect(filled(H)).toEqual({}); expect(!!now(H, z).tap).toBe(false);
});
test('Gilded Lotus: tapped by hand it asks for the color, and all three are of it', () => {
  const H = table(), [l] = ready(H, 'Gilded Lotus'); act(H, 0, 'tap', { id: l.id }); says(H, 0, 'Blue'); expect(filled(H)).toEqual({ U: 3 }); const i = put(H, 0, 'Counterspell', 'hand'); expect(i).toBeTruthy();
});
test('Gilded Lotus: what is left over is of the color that was spent', () => {
  const H = table(); ready(H, 'Gilded Lotus'); expect(gone(H, pays(H, 'Savannah Lions'))).toBe(true); expect(filled(H)).toEqual({ W: 2 }); expect(H.G.prompts.length).toBe(0);
  const H2 = table(); ready(H2, 'Gilded Lotus'); pays(H2, 'Sol Ring'); says(H2, 0, 'Red'); expect(filled(H2)).toEqual({ R: 2 });
});
test('Simic Growth Chamber: {G}{U}, one of each, also by hand', () => {
  const H = table(), [c] = ready(H, 'Simic Growth Chamber'); expect(gone(H, pays(H, 'Savannah Lions'))).toBe(false); act(H, 0, 'tap', { id: c.id }); expect(filled(H)).toEqual({ G: 1, U: 1 }); act(H, 0, 'tap', { id: c.id }); expect(filled(H)).toEqual({});
  pays(H, 'Opt'); expect(filled(H)).toEqual({ G: 1 });
});
test('Simic Signet: {1} for {G}{U}', () => {
  const H = table(), [s] = ready(H, 'Simic Signet'); expect(gone(H, pays(H, 'Opt'))).toBe(false); act(H, 0, 'tap', { id: s.id }); expect(!!now(H, s).tap).toBe(false); const [l] = ready(H, 'Plains'); act(H, 0, 'tap', { id: s.id }); expect(filled(H)).toEqual({ G: 1, U: 1 }); expect(now(H, l).tap).toBe(1);
  const H2 = table(); ready(H2, 'Simic Signet', 'Plains'); expect(gone(H2, pays(H2, 'Growth Spiral'))).toBe(true); expect(filled(H2)).toEqual({});
});
test('Galazeth Prismari: the Treasure taps for an instant and stays; for a creature it is sacrificed', () => {
  const H = table(); ready(H, 'Galazeth Prismari'); const t = put(H, 0, 'Sol Ring'); t.tap = 1; const tr = { ...t, id: H.G.nid++, objectId: H.G.nid++, t: 45, tap: 0 }; delete tr.k; seat(H, 0).bf.push(tr);
  pays(H, 'Opt'); expect(now(H, tr).tap).toBe(1); now(H, tr).tap = 0; expect(gone(H, pays(H, 'Savannah Lions'))).toBe(true); expect(seat(H, 0).bf.some(x => x.id === tr.id)).toBe(false);
});
test('Resonating Lute: lands give two mana of one color for instants and sorceries', () => {
  const H = table(); ready(H, 'Resonating Lute', 'Plains'); expect(gone(H, pays(H, 'Lightning Helix'))).toBe(false); expect(gone(H, pays(H, 'Grizzly Bears'))).toBe(false); pays(H, 'Opt'); expect(filled(H)).toEqual({ 'U#Instant/Sorcery#s': 1 }); const i = put(H, 0, 'Flying Men', 'hand'); act(H, 0, 'cast', { id: i.id, o: {} }); expect(gone(H, i)).toBe(false); views(H);
});
test('Grand Architect: a tapped blue creature gives {C}{C} for artifacts and their abilities', () => {
  const H = table(), [a, b] = ready(H, 'Grand Architect', 'Cloud Sprite'); act(H, 0, 'abil', { id: a.id, tr: 'a|&T!Creature.Blue!1', g: { T: [b.id] } }); finish(H); expect(filled(H)).toEqual({ 'C#Artifact#=': 2 }); expect(now(H, b).tap).toBe(1);
  const i = put(H, 0, 'Phyrexian Walker', 'hand'), m = put(H, 0, 'Mind Stone', 'hand'), e = put(H, 0, 'Elvish Mystic', 'hand'); expect(i).toBeTruthy(); act(H, 0, 'cast', { id: e.id, o: {} }); finish(H); expect(gone(H, e)).toBe(false); act(H, 0, 'cast', { id: m.id, o: {} }); finish(H); expect(gone(H, m)).toBe(true); expect(filled(H)).toEqual({});
});
test('Rosheen Meanderer: {X} in the cost of a spell or an ability', () => {
  const H = table(); ready(H, 'Rosheen Meanderer', 'Mountain'); expect(gone(H, pays(H, 'Hill Giant'))).toBe(false); const b = put(H, 0, 'Blaze', 'hand'); act(H, 0, 'cast', { id: b.id, o: { x: 4, xv: 4 }, x: 4, xv: 4 }); tp(H, 1); expect(seat(H, 1).life).toBe(36);
});
test('Nexos: X is as large as the colors allow', () => {
  const H = table(); ready(H, 'Nexos', 'Forest', 'Forest'); const b = put(H, 0, 'Hurricane', 'hand'); act(H, 0, 'cast', { id: b.id, o: { x: 3, xv: 3 }, x: 3, xv: 3 }); finish(H); expect(gone(H, b)).toBe(false); act(H, 0, 'cast', { id: b.id, o: { x: 2, xv: 2 }, x: 2, xv: 2 }); finish(H); expect(gone(H, b)).toBe(true); expect(seat(H, 1).life).toBe(38);
});
test('Powerstones: an ability of any permanent, no creature spell', () => {
  const H = table(); for (let n = 0; n < 2; n++) seat(H, 0).bf.push({ id: H.G.nid++, objectId: H.G.nid++, t: 70, o: 0, c: 0 }); expect(gone(H, pays(H, 'Grizzly Bears'))).toBe(false); const [m] = ready(H, 'Merfolk of the Pearl Trident'); expect(m).toBeTruthy(); expect(gone(H, pays(H, 'Mind Stone'))).toBe(true);
});
test('Steelswarm Operator: {U} for an artifact spell, {U}{U} for an ability of an artifact', () => {
  const H = table(), [o] = ready(H, 'Steelswarm Operator'); expect(gone(H, pays(H, 'Mind Stone'))).toBe(false); const [e] = ready(H, 'Aeolipile'); act(H, 0, 'abil', { id: e.id, tr: H.card(now(H, e)).fx.find(f => f.tr[0] === 'a').tr, g: {} }); finish(H); expect(now(H, o).tap).toBe(1); // {U}{U} paid for the ability
});
test('Thran Turbine: may add {C}{C}, not for spells', () => {
  const H = table(), [t] = ready(H, 'Thran Turbine'); expect(t).toBeTruthy(); nextTurn(H, 0); act(H, 0, 'tr', { t: first(H).id }); expect(filled(H)).toEqual({ 'C##a': 2 });
});
test('Discreet Retreat: once each turn a card for an outlaw spell, and mana for it from the land', () => {
  const H = table(), [l] = ready(H, 'Swamp'); put(H, 0, 'Discreet Retreat', 'bf', { at: l.id }); const n = seat(H, 0).hand.length; expect(gone(H, pays(H, 'Grizzly Bears'))).toBe(false); expect(gone(H, pays(H, 'Prosperous Thief'))).toBe(false); const r = pays(H, 'Reassembling Skeleton'); expect(gone(H, r)).toBe(false);
  ready(H, 'Swamp'); const h = seat(H, 0).hand.length, q = pays(H, 'Changeling Outcast'); expect(gone(H, q)).toBe(true); for (let k = 0; k < 4 && first(H); k++) act(H, 0, 'tr', { t: first(H).id }); finish(H); expect(seat(H, 0).hand.length).toBe(h + 1); expect(seat(H, 0).life).toBe(39); expect(n).toBe(0);
});

// Found in the review of package 68
const payFor = (H, k) => { const i = put(H, 0, k, 'hand'); act(H, 0, 'cast', { id: i.id, o: {} }); return !H.G.players[0].hand.some(x => x.id === i.id); };
test('two signets: only the one that is needed is tapped', () => {
  const H = table(), [, g, a] = ['Forest', 'Golgari Signet', 'Azorius Signet'].map(k => put(H, 0, k));
  expect(payFor(H, 'Savannah Lions')).toBe(true);
  expect([g.tap || 0, a.tap || 0]).toEqual([0, 1]);
  const J = table(); for (const k of ['Forest', 'Forest', 'Azorius Signet', 'Izzet Signet']) put(J, 0, k);
  expect(payFor(J, 'Lord of Atlantis')).toBe(true); // both are needed for {U}{U}
});
test('a signet tapped by mistake gives its {1} back', () => {
  const H = table(), s = put(H, 0, 'Azorius Signet'), P = H.G.players[0]; put(H, 0, 'Forest');
  act(H, 0, 'tap', { id: s.id }); expect([P.pool.W, P.pool.U, P.pool.G || 0]).toEqual([1, 1, 0]);
  act(H, 0, 'tap', { id: s.id }); expect([P.pool.W, P.pool.U, P.pool.G]).toEqual([0, 0, 1]);
  expect(s.tap || 0).toBe(0);
});
test('Great Hall of the Citadel: what is left over still pays for legendary spells only', () => {
  const H = table(); put(H, 0, 'Great Hall of the Citadel'); put(H, 0, 'Forest');
  expect(payFor(H, 'Isamaru, Hound of Konda')).toBe(true);
  expect(payFor(H, 'Savannah Lions')).toBe(false);
});
test('Lotus Ring: the equipped creature is sacrificed for three mana of one color', () => {
  const H = table(), c = put(H, 0, 'Goblin Piker'); H.G.at = 1; put(H, 0, 'Lotus Ring', 'bf', { at: c.id });
  act(H, 0, 'abil', { id: c.id, tr: 'a|Ts', g: {} }); settle(H);
  const q = H.G.prompts[0]; act(H, 0, 'rulePick', { seq: q.seq, pick: q.options.indexOf('Green') }); settle(H);
  expect(H.G.players[0].pool.G).toBe(3);
  expect(names(H, 0, 'gy')).toEqual(['Goblin Piker']);
});
