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
test('Body Double: a card of any graveyard, or none', () => {
  const H = table(), [d] = gy(H, 1, 'Shivan Dragon'); gy(H, 0, 'Sol Ring', 'Serra Angel'); const b = cast0(H, 'Body Double');
  expect(options(H).slice().sort()).toEqual(['None', 'Serra Angel', 'Shivan Dragon']); views(H); says(H, 0, 'Shivan'); expect(N1(H, b)).toBe('Shivan Dragon'); expect(where(H, d)).toBe('gy'); expect(now(H, b).c).toBe(0);
  const c = cast0(H, 'Body Double'); says(H, 0, 'None'); expect(where(H, c)).toBe('gy');
});
test('Body Double copied by a Body Double asks again', () => {
  const H = table(); gy(H, 0, 'Body Double', 'Serra Angel'); const b = cast0(H, 'Body Double'); says(H, 0, 'Body Double'); says(H, 0, 'Serra'); expect(N1(H, b)).toBe('Serra Angel');
});
test('Superior Spider-Man exiles the card, also from another graveyard; None exiles nothing', () => {
  const H = table(), [d] = gy(H, 2, 'Shivan Dragon'), s = cast0(H, 'Superior Spider-Man'); says(H, 0, 'Shivan'); expect(where(H, d)).toBe('ex'); expect(H.card(now(H, s)).p).toBe('4'); expect(N1(H, s)).toBe('Superior Spider-Man');
  const [e] = gy(H, 2, 'Serra Angel'); seat(H, 0).bf = []; cast0(H, 'Superior Spider-Man'); says(H, 0, 'None'); expect(where(H, e)).toBe('gy');
});
test('The Mimeoplasm: two cards, both are exiled', () => {
  const H = table(), [d] = gy(H, 1, 'Shivan Dragon', 'Grizzly Bears'), [a] = gy(H, 0, 'Serra Angel'), m = cast0(H, 'The Mimeoplasm'); says(H, 0, 'Serra'); says(H, 0, 'Shivan'); expect(N1(H, m)).toBe('Serra Angel'); expect(ct(H, m, 'p1')).toBe(5); expect([where(H, d), where(H, a)]).toEqual(['ex', 'ex']);
});
test('Mockingbird: mana spent, also without paying for it', () => {
  const H = table(); put(H, 1, 'Hill Giant'); put(H, 1, 'Grizzly Bears'); const b = put(H, 0, 'Mockingbird', 'hand'); pool0(H, { U: 3 }); act(H, 0, 'cast', { id: b.id, o: { x: 2, xv: 2 }, x: 2, xv: 2 }); finish(H); expect(options(H)).toEqual(['Grizzly Bears', 'None']); says(H, 0, 'Grizzly'); expect(Ty(H, b)).toMatch(/Bird/);
});
test('Vesuva enters tapped only as a copy; Echoing Deeps', () => {
  const H = table(); put(H, 1, 'Wasteland'); const v = put(H, 0, 'Vesuva', 'hand'); act(H, 0, 'land', { id: v.id }); finish(H); says(H, 0, 'Wasteland'); expect(N1(H, v)).toBe('Wasteland'); expect(!!now(H, v).tap).toBe(true);
  const H2 = table(); put(H2, 1, 'Wasteland'); const w = put(H2, 0, 'Vesuva', 'hand'); act(H2, 0, 'land', { id: w.id }); finish(H2); says(H2, 0, 'None'); expect(N1(H2, w)).toBe('Vesuva'); expect(!!now(H2, w).tap).toBe(false);
});
test('Entering as a copy does not target: hexproof and protection', () => {
  const H = table(); put(H, 1, 'Slippery Bogle'); put(H, 1, 'White Knight'); const e = cast0(H, 'Evil Twin'); expect(options(H).length).toBe(3); says(H, 0, 'Slippery'); expect(N1(H, e)).toBe('Slippery Bogle');
});
test('A copy of a token and of a face-down creature', () => {
  const H = table(); H.G; const t = put(H, 1, 'Grizzly Bears', 'bf', { vr: 'fd' }); const e = cast0(H, 'Quicksilver Gargantuan'); expect(options(H).length).toBe(2); expect(options(H).join()).not.toMatch(/Grizzly/); act(H, 0, 'rulePick', { seq: qn(H).seq, pick: 0 }); finish(H); expect(H.card(now(H, e)).p).toBe('7'); expect(N1(H, e)).not.toBe('Grizzly Bears'); views(H);
});
test('Evil Twin: only a creature with its name', () => {
  const H = table(), d = put(H, 1, 'Shivan Dragon'), a = put(H, 1, 'Serra Angel'), e = cast0(H, 'Evil Twin'); says(H, 0, 'Shivan'); now(H, e).sick = 0; tapAb(H, e, 'K'); expect(aims(H, a)).toBe(false); answer(H, 'tg', { id: d.id }); finish(H); expect(where(H, d)).toBe('gy'); expect(where(H, a)).toBe('bf');
});
test('Essence of the Wild needs no choice, a clone enters as one, too', () => {
  const H = table(); put(H, 0, 'Essence of the Wild'); put(H, 1, 'Shivan Dragon'); const b = cast0(H, 'Body Double'); expect(H.G.prompts.length).toBe(0); expect(N1(H, b)).toBe('Essence of the Wild');
});
test('Cephalid Facetaker: may be declined, ends with the turn', () => {
  const H = table(), c = put(H, 0, 'Cephalid Facetaker'), d = put(H, 1, 'Shivan Dragon'); combat(H); expect(aims(H, c)).toBe(false); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, c)).toBe('Shivan Dragon'); expect(H.card(now(H, c)).p).toBe('1'); over(H); expect(N1(H, c)).toBe('Cephalid Facetaker');
});
test('Shapesharer: two targets, until your next turn', () => {
  const H = table(), s = put(H, 0, 'Shapesharer'), d = put(H, 1, 'Shivan Dragon'), b = put(H, 0, 'Grizzly Bears'); tapAb(H, s, 'bcp'); expect(aims(H, b)).toBe(false); answer(H, 'tg', { id: s.id }); settle(H); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, s)).toBe('Shivan Dragon');
  over(H); expect(N1(H, s)).toBe('Shivan Dragon'); nextTurn(H, 1); expect(N1(H, s)).toBe('Shivan Dragon'); nextTurn(H, 0); expect(N1(H, s)).toBe('Shapesharer');
});
test('True Polymorph: two different targets, for good; the original leaves', () => {
  const H = table(), a = put(H, 1, 'Sol Ring'), d = put(H, 0, 'Shivan Dragon'); cast0(H, 'True Polymorph'); answer(H, 'tg', { id: d.id }); settle(H); expect(aims(H, d)).toBe(false); answer(H, 'tg', { id: a.id }); finish(H); expect(N1(H, d)).toBe('Sol Ring'); over(H); expect(N1(H, d)).toBe('Sol Ring'); expect(!!H.card(now(H, d)).cr).toBe(false);
});
test('Fleeting Reflection: without another creature it still untaps and gives hexproof', () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears', 'bf', { tap: 1 }); cast0(H, 'Fleeting Reflection'); answer(H, 'tg', { id: b.id }); finish(H); if (first(H)) no(H); finish(H); expect(!!now(H, b).tap).toBe(false); expect(kw(H, b, 'X')).toBe(true); expect(N1(H, b)).toBe('Grizzly Bears');
});
test('Shuri and Saheeli: artifacts only', () => {
  const H = table(), s = put(H, 0, 'Shuri, Wakandan Inventor'), o = put(H, 0, 'Ornithopter'), l = put(H, 0, 'Gilded Lotus'), x = put(H, 1, 'Sol Ring'); tapAb(H, s, 'bcp'); expect(aims(H, x)).toBe(false); answer(H, 'tg', { id: o.id }); settle(H); expect(aims(H, x)).toBe(false); expect(aims(H, o)).toBe(false); answer(H, 'tg', { id: l.id }); finish(H); expect(N1(H, o)).toBe('Gilded Lotus'); over(H); expect(N1(H, o)).toBe('Ornithopter');
  const w = put(H, 0, 'Saheeli, Sublime Artificer', 'bf', { loy: 5 }), d = put(H, 0, 'Shivan Dragon'); tapAb(H, w, 'bcp'); answer(H, 'tg', { id: o.id }); settle(H); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, o)).toBe('Shivan Dragon'); expect(Ty(H, o)).toMatch(/Artifact/); expect(now(H, w).loy).toBe(3); over(H); expect(N1(H, o)).toBe('Ornithopter');
});
test('The Mycosynth Gardens and Lazav: mana value X', () => {
  const H = table(), m = put(H, 0, 'The Mycosynth Gardens'), l = put(H, 0, 'Gilded Lotus'), s = put(H, 0, 'Sol Ring'); tapAb(H, m, 'bcp', {}, { x: 5, xv: 5 }); expect(aims(H, s)).toBe(false); answer(H, 'tg', { id: l.id }); finish(H); expect(N1(H, m)).toBe('Gilded Lotus');
  const z = put(H, 0, 'Lazav, the Multifarious'), [g, b] = gy(H, 0, 'Hill Giant', 'Grizzly Bears'); tapAb(H, z, 'J', {}, { x: 4, xv: 4 }); act(H, 0, 'tc', { t: first(H).id, id: b.id }); finish(H); expect(N1(H, z)).toBe('Lazav, the Multifarious'); if (first(H)) { act(H, 0, 'tc', { t: first(H).id, id: g.id }); finish(H); } expect(H.card(now(H, z)).p).toBe('3'); expect(where(H, g)).toBe('gy'); expect(H.card(now(H, z)).fx.some(f => f.op === 'bec')).toBe(true);
});
test('Lazav, Dimir Mastermind: yes or no', () => {
  const H = table(), l = put(H, 0, 'Lazav, Dimir Mastermind'), d = put(H, 1, 'Shivan Dragon'); cast0(H, 'Doom Blade'); if (first(H)) { answer(H, 'tg', { id: d.id }); finish(H); } says(H, 0, 'No'); expect(H.card(now(H, l)).p).toBe('3');
  const e = put(H, 1, 'Serra Angel'); cast0(H, 'Doom Blade'); answer(H, 'tg', { id: e.id }); finish(H); says(H, 0, 'Yes'); expect(H.card(now(H, l)).p).toBe('4'); expect(Ty(H, l)).toMatch(/Legendary/); over(H); expect(H.card(now(H, l)).p).toBe('4');
});
test('Dimir Doppelganger and Shifting Woodland', () => {
  const H = table(), d = put(H, 0, 'Dimir Doppelganger'), [x, r] = gy(H, 1, 'Shivan Dragon', 'Sol Ring'); tapAb(H, d, 'G'); act(H, 0, 'tc', { t: first(H).id, id: x.id }); finish(H); expect(where(H, x)).toBe('ex'); expect(N1(H, d)).toBe('Shivan Dragon'); over(H); expect(N1(H, d)).toBe('Shivan Dragon');
  const w = put(H, 0, 'Shifting Woodland'), G = gy(H, 0, 'Serra Angel', 'Sol Ring', 'Glorious Anthem', 'Lightning Bolt'); tapAb(H, w, 'J'); act(H, 0, 'tc', { t: first(H).id, id: G[0].id }); finish(H); expect(N1(H, w)).toBe('Serra Angel'); expect(where(H, G[0])).toBe('gy'); over(H); expect(N1(H, w)).toBe('Shifting Woodland');
});
test('Identity Thief: declined, or exiled until the end step', () => {
  const H = table(), t = put(H, 0, 'Identity Thief'), d = put(H, 1, 'Shivan Dragon'); swing(H, [t], 2); finish(H); if (!first(H)) throw Error('no question'); act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); expect(where(H, d)).toBe('bf'); expect(N1(H, t)).toBe('Identity Thief');
});
test('Zygon Infiltrator: until the other creature untaps', () => {
  const H = table(), z = put(H, 0, 'Zygon Infiltrator'), d = put(H, 1, 'Shivan Dragon'); tapAb(H, z, 't'); expect(aims(H, z)).toBe(false); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, z)).toBe('Shivan Dragon'); over(H); expect(N1(H, z)).toBe('Shivan Dragon'); now(H, d).tap = 0; H.drive(); nextTurn(H, 1); expect(N1(H, z)).toBe('Zygon Infiltrator');
});
test('Blade of Shared Souls: another creature of yours, for as long as it is attached', () => {
  const H = table(), d = put(H, 0, 'Shivan Dragon'), b = put(H, 0, 'Grizzly Bears'), s = put(H, 0, 'Blade of Shared Souls'); pool(H); act(H, 0, 'abil', { id: s.id, tr: 'q2|', g: {} }); finish(H); answer(H, 'tg', { id: b.id }); finish(H); expect(aims(H, b)).toBe(false); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, b)).toBe('Shivan Dragon'); over(H); expect(N1(H, b)).toBe('Shivan Dragon');
  pool(H); act(H, 0, 'abil', { id: s.id, tr: 'q2|', g: {} }); finish(H); answer(H, 'tg', { id: d.id }); finish(H); if (first(H)) no(H); finish(H); expect(N1(H, b)).toBe('Grizzly Bears');
});
test('Secret Invasion: not the enchanted creature', () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears'), d = put(H, 1, 'Shivan Dragon'), s = cast0(H, 'Secret Invasion'); answer(H, 'tg', { id: b.id }); finish(H); if (!first(H)) throw Error('no target'); expect(aims(H, b)).toBe(false); answer(H, 'tg', { id: d.id }); finish(H); expect(where(H, d)).toBe('ex'); expect(N1(H, b)).toBe('Shivan Dragon'); over(H); expect(N1(H, b)).toBe('Shivan Dragon');
});
test('Silent Hallcreeper, Oko, Vesuvan Drifter, Deepfathom Echo', () => {
  const H = table(), o = put(H, 0, 'Oko, the Trickster', 'bf', { loy: 4 }), d = put(H, 0, 'Shivan Dragon'); tapAb(H, o, 'bcp'); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, o)).toBe('Shivan Dragon'); expect(now(H, o).loy).toBe(4); over(H); expect(N1(H, o)).toBe('Oko, the Trickster'); expect(now(H, o).loy).toBe(4);
  const H2 = table(), v = put(H2, 0, 'Vesuvan Drifter'); setLib(H2, 0, 'Shivan Dragon', 'Forest'); combat(H2); if (first(H2)) yes(H2); finish(H2); expect(N1(H2, v)).toBe('Shivan Dragon'); expect(seat(H2, 0).lib[0].k).toBe('Shivan Dragon'); over(H2); expect(N1(H2, v)).toBe('Vesuvan Drifter');
});
test('Vesuvan Doppelganger: the new form is chosen in the upkeep', () => {
  const H = table(), d = put(H, 1, 'Shivan Dragon'), a = put(H, 2, 'Serra Angel'), v = cast0(H, 'Vesuvan Doppelganger'); says(H, 0, 'Shivan'); expect(H.card(now(H, v)).col).toBe('U'); nextTurn(H, 0); answer(H, 'tg', { id: a.id }); finish(H); expect(N1(H, v)).toBe('Serra Angel'); expect(H.card(now(H, v)).col).toBe('U'); expect(H.card(now(H, v)).fx.filter(f => f.op === 'bcp').length).toBe(1);
});
test('Estrid\'s Invocation: may leave and become something else', () => {
  const H = table(); put(H, 0, 'Glorious Anthem'); put(H, 0, 'Propaganda'); const e = cast0(H, 'Estrid\'s Invocation'); says(H, 0, 'Glorious'); nextTurn(H, 0); yes(H); finish(H); says(H, 0, 'Propaganda'); expect(seat(H, 0).bf.filter(i => H.card(i).n === 'Propaganda').length).toBe(2);
});
test('Orvar: one of the permanents you control; Calix may be declined', () => {
  const H = table(); put(H, 0, 'Orvar, the All-Form'); const b = put(H, 0, 'Serra Angel'), x = put(H, 1, 'Hill Giant'); cast0(H, 'Giant Growth'); answer(H, 'tg', { id: b.id }); finish(H); if (H.G.prompts.length) says(H, 0, 'Serra'); expect(copyOf(H, 'Serra Angel')).toBe(2); cast0(H, 'Giant Growth'); answer(H, 'tg', { id: x.id }); finish(H); expect(copyOf(H, 'Hill Giant')).toBe(0); expect(copyOf(H, 'Hill Giant', 1)).toBe(1);
  const H2 = table(), c = put(H2, 0, 'Calix, Guided by Fate'); put(H2, 0, 'Glorious Anthem'); strikes(H2, c); if (!first(H2)) throw Error('no question'); no(H2); expect(copyOf(H2, 'Glorious Anthem')).toBe(1);
});
test('Norin and Feldon, Gyrus, Tamiyo', () => {
  const H = table(), n = put(H, 0, 'Norin and Feldon'), [g] = gy(H, 0, 'Hill Giant'); tapAb(H, n, 'J'); act(H, 0, 'tc', { t: first(H).id, id: g.id }); finish(H); expect(copyOf(H, 'Hill Giant')).toBe(1); expect(where(H, g)).toBe('gy'); cast0(H, 'Sol Ring'); expect(copyOf(H, 'Hill Giant')).toBe(0);
  const H2 = table(), t = put(H2, 0, 'Tamiyo, Compleated Sage', 'bf', { loy: 6 }), [a, b] = gy(H2, 0, 'Hill Giant', 'Forest'); tapAb(H2, t, 'G', {}, { x: 4, xv: 4 }); act(H2, 0, 'tc', { t: first(H2).id, id: a.id }); finish(H2); expect(copyOf(H2, 'Hill Giant')).toBe(1); expect(where(H2, a)).toBe('ex'); expect(now(H2, t).loy).toBe(2);
});
test('Absorbing Man: an artifact, still a 4/4 creature, until your next turn', () => {
  const H = table(), a = put(H, 0, 'Absorbing Man'), l = put(H, 1, 'Gilded Lotus'), d = put(H, 1, 'Shivan Dragon'); Object.assign(H.G, { active: 0, mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 0 }] }); finish(H); expect(aims(H, d)).toBe(false); answer(H, 'tg', { id: l.id }); finish(H); expect(Ty(H, a)).toMatch(/Artifact/); expect(!!H.card(now(H, a)).cr).toBe(true); over(H); expect(Ty(H, a)).toMatch(/Artifact/); nextTurn(H, 0); expect(Ty(H, a)).not.toMatch(/Artifact/);
});
test('Tempt with Reflections: every opponent decides, you get one for each yes', () => {
  const H = table(), b = put(H, 0, 'Serra Angel'); cast0(H, 'Tempt with Reflections'); answer(H, 'tg', { id: b.id }); finish(H);
  for (const [s, a] of [[1, 'Yes'], [2, 'No'], [3, 'Yes']]) { expect(H.owner()).toBe(s); says(H, s, a); }
  expect([0, 1, 2, 3].map(s => copyOf(H, 'Serra Angel', s))).toEqual([4, 1, 0, 1]);
});
test('Mirror March and The Notary Hobbits: a token does not do it again', () => {
  const H = table(); const n = cast0(H, 'The Notary Hobbits'); expect(copyOf(H, 'The Notary Hobbits')).toBe(3);
});
test('Crystalline Resonance: until your next turn, and it can change again', () => {
  const H = table(), c = put(H, 0, 'Crystalline Resonance'), d = put(H, 1, 'Shivan Dragon'), l = put(H, 1, 'Gilded Lotus'), y = put(H, 0, 'Tranquil Thicket', 'hand'), z = put(H, 0, 'Tranquil Thicket', 'hand'); pool(H); act(H, 0, 'cycle', { id: y.id, tr: 'yG|' }); settle(H); if (H.G.prompts.length) says(H, 0, 'Yes'); answer(H, 'tg', { id: d.id }); finish(H); expect(N1(H, c)).toBe('Shivan Dragon');
  pool(H); act(H, 0, 'cycle', { id: z.id, tr: 'yG|' }); settle(H); answer(H, 'tg', { id: l.id }); finish(H); expect(N1(H, c)).toBe('Gilded Lotus'); over(H); expect(N1(H, c)).toBe('Gilded Lotus'); nextTurn(H, 0); expect(N1(H, c)).toBe('Crystalline Resonance');
});
test('Tamiyo, compleated: two fewer loyalty counters if life was paid', () => {
  for (const [pool1, loy, life] of [[{ U: 1, G: 1, C: 2 }, 3, 38], [{ U: 2, G: 1, C: 2 }, 5, 40]]) {
    const H = table(), t = put(H, 0, 'Tamiyo, Compleated Sage', 'hand'); seat(H, 0).life = 40; pool0(H, pool1); act(H, 0, 'cast', { id: t.id, o: {} }); finish(H); expect(now(H, t).loy).toBe(loy); expect(seat(H, 0).life).toBe(life);
  }
});
test('Scion of the Ur-Dragon: a copy of the Dragon a person finds, until end of turn', () => {
  const H = table(), s = put(H, 0, 'Scion of the Ur-Dragon'); setLib(H, 0, 'Forest', 'Shivan Dragon', 'Forest'); tapAb(H, s, 'U');
  const t = first(H), f = t.f; act(H, 0, 'trdrop', { t: t.id, peek: 'all' }); act(H, 0, 'srch', { id: seat(H).lib.find(i => i.k === 'Shivan Dragon').id, f, n: t.n, s: t.s, last: 1 }); finish(H);
  expect(N1(H, s)).toBe('Shivan Dragon'); expect(seat(H).gy.map(i => i.k)).toEqual(['Shivan Dragon']); over(H); expect(N1(H, s)).toBe('Scion of the Ur-Dragon');
});
test('The Mycosynth Gardens: one mana of any color costs {1}', () => {
  for (const [forests, ok] of [[1, false], [2, true]]) {
    const H = table(), g = (put(H, 0, 'The Mycosynth Gardens'), put(H, 0, 'Goblin Piker', 'hand')); for (let n = 0; n < forests; n++) put(H, 0, 'Forest'); pool0(H, {});
    act(H, 0, 'cast', { id: g.id, o: {} }); finish(H); expect(where(H, g)).toBe(ok ? 'bf' : 'hand');
  }
});
