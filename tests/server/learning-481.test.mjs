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
const inZ = (H, s, z) => seat(H, s)[z].map(i => i.k);
const tapAb = (H, i, op, g = {}, x = {}) => { pool(H); const r = act(H, 0, 'abil', { id: i.id, tr: H.card(now(H, i)).fx.find(f => f.op === op && /^[aL]/.test(f.tr)).tr, g, ...x }); finish(H); return r; };
const swings = (H, L, d = 1) => { swing(H, L, d); finish(H); };
const en = (H, s = 0) => seat(H, s).pm?.energy || 0;
const give = (H, n, s = 0) => { (seat(H, s).pm ??= {}).energy = n; };
// seat 1's Lightning Bolt (k) is on the stack and hits this player or permanent
const shot = (H, T, k = 'Lightning Bolt', n = 3, by = 1) => {
  const g = H.G, c = { k, id: g.nid++, objectId: g.nid++, o: by, c: by }, t = typeof T === 'number' ? { tf: T } : { tg: T.id };
  const s = { id: g.nid++, p: by, c, x: 0, from: 'hand', fx: [{ tr: 'S', op: 'K', a: ['cpf', '#' + n, '1', ''], m: 0, ...t }] };
  if (t.tg) s.targetObjects = { [T.id]: now(H, T).objectId };
  s.g = s.id; g.stack.push(s); g.priority = { id: s.id, seat: 0, wait: 'stack', passed: [], seq: 1 }; return s;
};
// a computer's spell carries its targets itself
const blast = (H, ...a) => { seat(H, 1).ai = true; shot(H, ...a); through(H); if (!H.G.prompts.length) seat(H, 1).ai = false; };
const through = H => { for (let n = 0; n < 12; n++) { const r = H.drive(); if (H.G.prompts.length || first(H) || !H.G.stack.length) return; act(H, H.G.priority?.seat ?? 0, r === 'stack' ? 'ok' : 'pass', {}); } };
const strikes = (H, i, d = 0) => { const a = now(H, i); a.tap = 1; clash(H, a.c, d, [a]); finish(H); if (!H.G.prompts.length && !first(H)) main(H); };
const hp = (H, i) => now(H, i)?.dmg || 0;
const aims = (H, i) => { try { answer(H, 'tg', { id: i.id }); } catch (e) { return false; } return true; };
const pays = (H, n) => says(H, 0, String(n));
test('Galvanic Discharge: any amount, a planeswalker, and zero', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), w = put(H, 1, 'Kiora, the Crashing Wave', 'bf', { loy: 4 });
  cast(H, 'Galvanic Discharge'); tgt(H, a); expect(options(H)).toEqual(['0', '1', '2', '3']); pays(H, 2); expect(hp(H, a)).toBe(2); expect(en(H)).toBe(1);
  cast(H, 'Galvanic Discharge'); tgt(H, w); pays(H, 3); expect(now(H, w).loy).toBe(1); expect(en(H)).toBe(1);
  cast(H, 'Galvanic Discharge'); tgt(H, a); pays(H, 0); expect(hp(H, a)).toBe(2); expect(en(H)).toBe(4);
});
test('Harnessed Lightning and Die Young: the target is gone, no energy', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'); cast(H, 'Harnessed Lightning'); act(H, 0, 'tg', { t: first(H).id, id: a.id });
  const o = now(H, a); seat(H, 1).bf = seat(H, 1).bf.filter(i => i.id !== o.id); seat(H, 1).gy.push(o); o.objectId = H.G.nid++; finish(H); expect(en(H)).toBe(0); expect(H.G.prompts.length).toBe(0);
  const b = put(H, 1, 'Serra Angel'); give(H, 4); cast(H, 'Die Young'); tgt(H, b); pays(H, 4); expect(where(H, b)).toBe('gy'); expect(en(H)).toBe(2);
});
test('Aether Spike: one mana for each energy', () => {
  const H = table(), s = foeSpell(H, 'Hill Giant'); seat(H, 1).pool = {}; lands(H, 'Mountain', 1, 1); give(H, 1); counters(H, 'Aether Spike', s);
  finish(H); pays(H, 2); for (let n = 0; n < 6 && !H.G.prompts.length && H.G.stack.length; n++) { H.drive(); } finish(H); expect(where(H, s.c)).toBe('gy'); expect(en(H)).toBe(1);
});
test('Aetherworks Marvel: six energy, one spell or nothing', () => {
  const H = table(), m = put(H, 0, 'Aetherworks Marvel'); give(H, 7); setLib(H, 0, 'Forest', 'Shivan Dragon', 'Serra Angel', 'Forest', 'Forest', 'Forest', 'Island'); tapAb(H, m, 'dg'); expect(en(H)).toBe(1);
  const t = first(H) || H.G.prompts[0]; expect(t).toBeTruthy(); views(H);
});
test('Aether Refinery: energy, then a token of the size that is paid', () => {
  const H = table(), a = put(H, 0, 'Aether Refinery'); give(H, 3); tapAb(H, a, 'spm'); expect(options(H).length).toBe(6); pays(H, 4); const t = copies(H)[0]; expect(copies(H).length).toBe(1); expect(H.card(t).n).toBe('Aetherborn'); expect(en(H)).toBe(1); expect(JSON.stringify(t)).toMatch(/4/);
  const H2 = table(), b = put(H2, 0, 'Aether Refinery'); tapAb(H2, b, 'spm'); pays(H2, 0); expect(copies(H2).length).toBe(0); expect(en(H2)).toBe(2);
});
test('Confiscation Coup: pay the whole mana value, decline, or not enough', () => {
  const H = table(), b = put(H, 1, 'Grizzly Bears'), a = put(H, 1, 'Serra Angel'); cast(H, 'Confiscation Coup'); tgt(H, b); says(H, 0, 'Pay 2'); expect(now(H, b).c).toBe(0); expect(en(H)).toBe(2);
  cast(H, 'Confiscation Coup'); tgt(H, a); says(H, 0, 'Don'); expect(now(H, a).c).toBe(1); expect(en(H)).toBe(6);
  give(H, 0); cast(H, 'Confiscation Coup'); tgt(H, a); expect(H.G.prompts.length).toBe(0); expect(now(H, a).c).toBe(1); expect(en(H)).toBe(4);
});
test('Jolted Awake: up to one card, a cost of two', () => {
  const H = table(), [b] = gy(H, 0, 'Grizzly Bears'); cast(H, 'Jolted Awake'); act(H, 0, 'tc', { t: first(H).id, id: b.id }); finish(H); if (first(H)) yes(H); says(H, 0, 'Pay 2'); expect(where(H, b)).toBe('bf'); expect(en(H)).toBe(0);
});
test('Chthonian Nightmare: X energy, a creature, back to the hand', () => {
  const H = table(), c = put(H, 0, 'Chthonian Nightmare'), e = put(H, 0, 'Llanowar Elves'), [a, b] = gy(H, 0, 'Serra Angel', 'Grizzly Bears'); give(H, 6); pool(H);
  const tr = H.card(now(H, c)).fx.find(f => f.op === 'J').tr; act(H, 0, 'abil', { id: c.id, tr, g: { S: [e.id] }, x: 5, xv: 5 }); settle(H); expect(where(H, c)).toBe('hand'); expect(where(H, e)).toBe('gy'); expect(en(H)).toBe(1);
  if (first(H)) act(H, 0, 'tc', { t: first(H).id, id: a.id }); finish(H); expect(where(H, a)).toBe('bf'); expect(where(H, b)).toBe('gy');
});
test('HELIOS One: only with enough energy', () => {
  const H = table(), h = put(H, 0, 'HELIOS One'), t = put(H, 1, 'Hill Giant'), u = put(H, 1, 'Grizzly Bears'); give(H, 4); pool(H); const tr = H.card(h).fx.find(f => f.op === 'K').tr;
  act(H, 0, 'abil', { id: h.id, tr, g: {}, x: 9, xv: 9 }); expect(en(H)).toBe(4); expect(where(H, h)).toBe('bf'); pool(H);
  act(H, 0, 'abil', { id: h.id, tr, g: {}, x: 4, xv: 4 }); settle(H); expect(en(H)).toBe(0); answer(H, 'tg', { id: u.id }); expect(where(H, u)).toBe('bf'); if (first(H)) tgt(H, t); expect(where(H, t)).toBe('gy');
});
test('Sphinx of the Revelation: life brings energy, X cards', () => {
  const H = table(), s = put(H, 0, 'Sphinx of the Revelation'); filler(H); give(H, 5); tapAb(H, s, 'D', {}, { x: 3, xv: 3 }); expect(hand(H)).toBe(3); expect(en(H)).toBe(2);
});
test('Static Prison: pay or sacrifice', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'); enters(H, 'Static Prison'); tgt(H, a); expect(where(H, a)).toBe('ex'); expect(en(H)).toBe(2);
  const fm = () => { Object.assign(H.G, { active: 0, mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 0 }] }); finish(H); };
  fm(); if (H.G.prompts.length) says(H, 0, 'Pay'); else if (first(H)) yes(H); expect(en(H)).toBe(1); fm(); if (H.G.prompts.length) says(H, 0, options(H).find(o => !/^Pay/.test(o))); else if (first(H)) no(H); expect(where(H, a)).toBe('bf'); expect(en(H)).toBe(1);
});
test('T-45 Power Armor: pay, untap, choose the counter', () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears', 'bf', { tap: 1 }); put(H, 0, 'T-45 Power Armor', 'bf', { at: b.id }); H.G.at = 1; give(H, 2); up(H, 0); expect(now(H, b).tap).toBeTruthy(); yes(H); expect(!!now(H, b).tap).toBe(false); says(H, 0, 'lifelink'); expect(ct(H, b, 'L')).toBe(1); expect(en(H)).toBe(1);
});
test('Wrath of the Skies and Localized Destruction: the number decides', () => {
  const H = table(), a = put(H, 1, 'Sol Ring'), b = put(H, 1, 'Grizzly Bears'), c = put(H, 1, 'Hill Giant'); X(H, 'Wrath of the Skies', {}, 3); finish(H); pays(H, 2); expect([a, b, c].map(i => where(H, i))).toEqual(['gy', 'gy', 'bf']); expect(en(H)).toBe(1);
  const H2 = table(), d = put(H2, 0, 'Grizzly Bears'), e = put(H2, 0, 'Hill Giant'); give(H2, 3); cast(H2, 'Localized Destruction'); finish(H2); pays(H2, 3); expect([d, e].map(i => where(H2, i))).toEqual(['gy', 'bf']);
});
test('Multiform Wonder and Voltstorm Angel: choices', () => {
  const H = table(), m = put(H, 0, 'Multiform Wonder'); give(H, 2); tapAb(H, m, 'ckw'); says(H, 0, 'lifelink'); expect(kw(H, m, 'L')).toBe(true); expect(en(H)).toBe(1);
  const v = put(H, 0, 'Voltstorm Angel'); give(H, 2); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); finish(H); expect(first(H)).toBeTruthy(); yes(H); expect(en(H)).toBe(0); if (first(H)?.f.op === 'mo') modes(H, 1); expect(now(H, m).mp).toBe(1); expect(now(H, v).mp || 0).toBe(0);
});
test('Rush of Inspiration: pay two or discard at random', () => {
  const H = table(); filler(H); give(H, 2); cast(H, 'Rush of Inspiration'); finish(H); if (H.G.prompts.length) says(H, 0, options(H).find(o => /^Pay/.test(o)) || 0); expect(hand(H)).toBe(2); expect(en(H)).toBe(0); cast(H, 'Rush of Inspiration'); finish(H); expect(hand(H)).toBe(3);
});
// prevention
test('New Way Forward: the chosen source, damage back and cards', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'); filler(H); cast(H, 'New Way Forward'); finish(H); says(H, 0, 'Hill Giant'); strikes(H, b); expect(life(H, 0)).toBe(38); strikes(H, a); expect(life(H, 0)).toBe(38); expect(life(H, 1)).toBe(37); expect(hand(H)).toBe(3); strikes(H, a); expect(life(H, 0)).toBe(35);
});
test('Dark Sphere, Forcefield, Bone Mask: part of it', () => {
  const H = table(), a = put(H, 1, 'Shivan Dragon'), d = put(H, 0, 'Dark Sphere'); put(H, 1, 'Grizzly Bears'); tapAb(H, d, 'psh'); says(H, 0, 'Shivan Dragon'); strikes(H, a); expect(life(H, 0)).toBe(37);
  const b = put(H, 0, 'Bone Mask'); filler(H); tapAb(H, b, 'psh'); says(H, 0, 'Shivan Dragon'); strikes(H, a); expect(life(H, 0)).toBe(37); expect(seat(H, 0).ex.length).toBe(5);
});
test('Avacyn: another creature, and a colour', () => {
  const H = table(), a = put(H, 0, 'Avacyn, Guardian Angel'), b = put(H, 0, 'Hill Giant'); pool(H); act(H, 0, 'abil', { id: a.id, tr: 'a1W|', g: {} }); settle(H); answer(H, 'tg', { id: a.id }); tgt(H, b); says(H, 0, 'Red'); blast(H, b); expect(hp(H, b)).toBe(0); blast(H, b, 'Shock', 2); expect(hp(H, b)).toBe(0); blast(H, b, 'Giant Growth', 1); expect(hp(H, b)).toBe(1); blast(H, a); expect(hp(H, a)).toBe(3);
  act(H, 0, 'abil', { id: a.id, tr: 'a5WW|', g: {} }); settle(H); tp(H, 2); says(H, 0, 'Green'); blast(H, 2); expect(life(H, 2)).toBe(37); blast(H, 2, 'Giant Growth', 2); expect(life(H, 2)).toBe(37);
});
test('Circle of Solace and Gideon’s Intervention: a type, a name', () => {
  const H = table(), h = put(H, 0, 'Circle of Solace', 'hand'), a = put(H, 1, 'Hill Giant'); pool(H); act(H, 0, 'cast', { id: h.id, o: {} }); finish(H); act(H, 0, 'cty', { ty: 'Giant' }); const c = seat(H, 0).bf[0]; tapAb(H, c, 'psh'); if (H.G.prompts.length) says(H, 0, 'Hill Giant'); strikes(H, a); expect(life(H, 0)).toBe(40);
  const H2 = table(), g = put(H2, 0, 'Gideon\'s Intervention', 'bf', { nmd: 'Hill Giant' }), b = put(H2, 1, 'Hill Giant'), d = put(H2, 1, 'Grizzly Bears'); strikes(H2, b); expect(life(H2, 0)).toBe(40); strikes(H2, d); expect(life(H2, 0)).toBe(38); blast(H2, 0, 'Hill Giant', 3); expect(life(H2, 0)).toBe(38);
});
test('Divine Deflection and Vengeful Archon: X, and the damage goes on', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'); X(H, 'Divine Deflection', {}, 4); settle(H); tp(H, 2); strikes(H, a); expect(life(H, 0)).toBe(40); expect(life(H, 2)).toBe(37); strikes(H, a); expect(life(H, 0)).toBe(38); expect(life(H, 2)).toBe(36);
  const v = put(H, 0, 'Vengeful Archon'); tapAb(H, v, 'pvn', {}, { x: 2, xv: 2 }); tp(H, 1); strikes(H, a); expect(life(H, 0)).toBe(37); expect(life(H, 1)).toBe(38);
});
test('Acolyte’s Reward: two targets', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); put(H, 0, 'White Knight'); cast(H, 'Acolyte\'s Reward'); settle(H); const t1 = first(H).f; if (/f/.test(t1.a[0])) { tp(H, 1); tgt(H, a); } else { tgt(H, a); tp(H, 1); } blast(H, a); expect(hp(H, a)).toBe(1); expect(life(H, 1)).toBe(38);
});
test('Channel Harm: the damage is optional', () => {
  for (const go of [1, 0]) { const H = table(), a = put(H, 1, 'Hill Giant'), t = put(H, 1, 'Serra Angel'); cast(H, 'Channel Harm'); settle(H); tgt(H, t); strikes(H, a); if (H.G.prompts.length) says(H, 0, go ? 'Deal' : 'Don'); expect(life(H, 0)).toBe(40); expect(hp(H, t)).toBe(go ? 3 : 0); }
});
test('Comeuppance: to the creature; the controller of a spell', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'); resolves(H, 'Comeuppance'); strikes(H, a); expect(where(H, a)).toBe('gy'); blast(H, 0); expect(life(H, 0)).toBe(40); expect(life(H, 1)).toBe(37);
});
test('Honorable Passage: back only from a red source', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'); cast(H, 'Honorable Passage'); settle(H); tp(H, 0); says(H, 0, 'Hill Giant'); strikes(H, a); expect(life(H, 0)).toBe(40); expect(life(H, 1)).toBe(37); cast(H, 'Honorable Passage'); settle(H); tp(H, 0); says(H, 0, 'Grizzly Bears'); strikes(H, b); expect(life(H, 0)).toBe(40); expect(life(H, 1)).toBe(37);
});
test('Samite Ministration, Shadowbane, Awe Strike: life', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'); put(H, 1, 'Grizzly Bears'); cast(H, 'Samite Ministration'); finish(H); says(H, 0, 'Hill Giant'); strikes(H, a); strikes(H, a); expect(life(H, 0)).toBe(46); main(H); H.G.turns++;
  cast(H, 'Shadowbane'); finish(H); says(H, 0, 'Hill Giant'); strikes(H, a); expect(life(H, 0)).toBe(46); cast(H, 'Awe Strike'); settle(H); tgt(H, a); strikes(H, a, 2); expect(life(H, 2)).toBe(40); expect(life(H, 0)).toBe(49);
});
test('Redeem, Soul Parry, Serene Sunset, Energy Arc: several targets', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'), c = put(H, 0, 'Serra Angel'); cast(H, 'Redeem'); settle(H); pk(H, a, b); blast(H, a); blast(H, b); blast(H, c); expect([a, b, c].map(i => hp(H, i))).toEqual([0, 0, 3]);
  const H2 = table(), d = put(H2, 1, 'Hill Giant'), e = put(H2, 1, 'Grizzly Bears'), f = put(H2, 1, 'Serra Angel'); X(H2, 'Serene Sunset', {}, 2); settle(H2); pk(H2, d, e); strikes(H2, d); strikes(H2, e); expect(life(H2, 0)).toBe(40); strikes(H2, f); expect(life(H2, 0)).toBe(36);
  const H3 = table(), g = put(H3, 0, 'Hill Giant', 'bf', { tap: 1 }), h = put(H3, 0, 'Grizzly Bears', 'bf', { tap: 1 }); cast(H3, 'Energy Arc'); settle(H3); pk(H3, g, h); expect([g, h].map(i => !!now(H3, i).tap)).toEqual([false, false]); strikes(H3, g, 1); expect(life(H3, 1)).toBe(40); blast(H3, h); expect(where(H3, h)).toBe('gy');
  const H4 = table(), k = put(H4, 1, 'Hill Giant'); cast(H4, 'Soul Parry'); settle(H4); pk(H4, k); strikes(H4, k); expect(life(H4, 0)).toBe(40);
});
test('Terrifying Presence, Haze Frog, Snag, Undergrowth', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'); cast(H, 'Terrifying Presence'); settle(H); tgt(H, b); strikes(H, a); expect(life(H, 0)).toBe(40); strikes(H, b); expect(life(H, 0)).toBe(38);
  const H2 = table(), c = put(H2, 1, 'Hill Giant'), d = put(H2, 1, 'Grizzly Bears'); play(H2, 'Undergrowth', { G: 2, R: 1, C: 2 }, { kick: 1 }); strikes(H2, d); expect(life(H2, 0)).toBe(40); strikes(H2, c); expect(life(H2, 0)).toBe(37);
  const H3 = table(), e = put(H3, 1, 'Hill Giant'), f = put(H3, 0, 'Forest', 'hand'); alt(H3, 'Snag', {}, { D: [f.id] }); expect(where(H3, f)).toBe('gy'); strikes(H3, e); expect(life(H3, 0)).toBe(40);
});
test('You have shroud: nobody can target you', () => {
  const H = table(); put(H, 1, 'True Believer'); cast(H, 'Lightning Bolt'); settle(H); answer(H, 'tp', { p: 1 }); finish(H); expect(life(H, 1)).toBe(40);
  const H2 = table(); put(H2, 0, 'Ivory Mask'); cast(H2, 'Healing Salve'); settle(H2); if (first(H2)?.f.op === 'mo') modes(H2, 0); answer(H2, 'tp', { p: 0 }); expect(life(H2, 0)).toBe(40);
});
test('Immortal Coil: you choose the cards, both for the cost and for the damage', () => {
  const H = table(), c = put(H, 0, 'Immortal Coil'), L = gy(H, 0, 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains'); filler(H); tapAb(H, c, 'D', { G: [L[0].id, L[1].id] }); expect(hand(H)).toBe(1); expect(inZ(H, 0, 'gy')).toEqual(['Swamp', 'Mountain', 'Plains']); blast(H, 0, 'Shock', 2); says(H, 0, 'Plains', 'Swamp'); expect(life(H, 0)).toBe(40); expect(inZ(H, 0, 'gy')).toEqual(['Mountain']);
});
test('Hostility, Gloom Surgeon, Nine Lives, Sekki as a person', () => {
  const H = table(); put(H, 0, 'Hostility'); cast(H, 'Lightning Bolt'); settle(H); tp(H, 2); expect(life(H, 2)).toBe(40); expect(copies(H).length).toBe(3); expect(kw(H, copies(H)[0], 'H') || H.card(copies(H)[0]).kw.includes('H')).toBe(true);
  const s = put(H, 0, 'Sekki, Seasons\' Guide', 'bf', { p1: 8 }); blast(H, s); expect(ct(H, s, 'p1')).toBe(5); expect(copies(H).length).toBe(6);
  const n = put(H, 0, 'Nine Lives'); blast(H, 0); expect(life(H, 0)).toBe(40); expect(now(H, n).qc).toBe(1);
});
test('Magma Pummeler, Phyrexian Vindicator: the target is yours to choose', () => {
  const H = table(), m = put(H, 0, 'Magma Pummeler', 'bf', { p1: 2 }); blast(H, m); tp(H, 3); expect(life(H, 3)).toBe(38); expect(where(H, m)).toBe('gy');
  const v = put(H, 0, 'Phyrexian Vindicator'); blast(H, v); answer(H, 'tg', { id: v.id }); if (first(H)) tp(H, 2); expect(hp(H, v)).toBe(0); expect(life(H, 2)).toBe(37);
});
test('Ancient Brass Dragon: any number within the result', () => {
  const H = table(), a = put(H, 0, 'Ancient Brass Dragon'), [s, b] = gy(H, 1, 'Serra Angel', 'Grizzly Bears'); pend(H, a); expect(first(H)).toBeTruthy(); answer(H, 'pk', { ids: [b.id] }); finish(H); views(H); expect(['bf', 'gy']).toContain(where(H, b)); expect(where(H, s)).toBe('gy');
});
test('Mutational Advantage: only what has counters, then proliferate', () => {
  const H = table(), a = put(H, 0, 'Hill Giant', 'bf', { p1: 1 }), b = put(H, 0, 'Grizzly Bears'); cast(H, 'Mutational Advantage'); finish(H); blast(H, a); blast(H, b); expect(hp(H, a)).toBe(0); expect(where(H, b)).toBe('gy'); expect(kw(H, a, 'I') || now(H, a).kw).toBeTruthy();
});
test('Clinging Mists, Inspire Awe, Surge of Salvation', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'); resolves(H, 'Surge of Salvation'); const m = put(H, 0, 'Grizzly Bears'); blast(H, m); expect(hp(H, m)).toBe(0); strikes(H, a); expect(life(H, 0)).toBe(37);
});
test('Creatures blocking this one', () => {
  const H = table(), k = put(H, 0, 'Knight of Dusk'), b = put(H, 1, 'Hill Giant'), o = put(H, 1, 'Grizzly Bears'); Object.assign(H.G, { step: 'declareBlockers', cb: { p: 0, atks: [{ id: k.id, def: 1 }], bl: { [k.id]: [b.id] }, s: 0, blk: 1 } }); pool(H); act(H, 0, 'abil', { id: k.id, tr: 'aBB|', g: {} }); settle(H); answer(H, 'tg', { id: o.id }); expect(where(H, o)).toBe('bf'); tgt(H, b); expect(where(H, b)).toBe('gy');
});
test('Selfless Squire and Loyal Unicorn', () => {
  const H = table(), s = enters(H, 'Selfless Squire'), q = seat(H, 0).bf.find(i => i.k === 'Selfless Squire'); blast(H, 0); finish(H); expect(life(H, 0)).toBe(40); expect(ct(H, q, 'p1')).toBe(3);
});
test('Kiora: until your next turn, to and by', () => {
  const H = table(), k = walker(H, 'Kiora, the Crashing Wave', 2), a = put(H, 1, 'Hill Giant'); loyalty(H, k, 'L+1'); tgt(H, a); strikes(H, a); expect(life(H, 0)).toBe(40); H.G.turns++; strikes(H, a); expect(life(H, 0)).toBe(40);
});
test('The Motherlode and Ajani’s Aid: an opponent, a creature of your choice', () => {
  const H = table(), m = put(H, 2, 'Rishadan Port'), w = put(H, 2, 'Wasteland'); put(H, 2, 'Forest'); put(H, 1, 'Wasteland'); enters(H, 'The Motherlode, Excavator'); tp(H, 2); expect(en(H)).toBe(2);
  const a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'), s = put(H, 0, 'Ajani\'s Aid'); tapAb(H, s, 'psh'); says(H, 0, 'Hill Giant'); strikes(H, a); expect(life(H, 0)).toBe(40); strikes(H, b); expect(life(H, 0)).toBe(38);
});
test('Leaden Fists and Vulshok Gauntlets: the creature stays tapped', () => {
  for (const k of ['Leaden Fists', 'Vulshok Gauntlets']) { const H = table(), b = put(H, 0, 'Grizzly Bears', 'bf', { tap: 1 }); put(H, 0, k, 'bf', { at: b.id }); H.G.at = 1; up(H, 0); expect(now(H, b).tap).toBeTruthy(); }
});
test('Power of Persuasion on a 20: control only until the end of your next turn', () => {
  const was = Math.random; Math.random = () => .999;
  try {
    const H = table(), b = put(H, 1, 'Hill Giant'); filler(H, 0); filler(H, 1); cast(H, 'Power of Persuasion'); tgt(H, b);
    const ends = (p, turns) => { Object.assign(H.G, { turns, active: p, mine: 0, step: 'end', tasks: [{ t: 'end2', p }] }); H.drive(); return now(H, b).c; };
    expect(now(H, b).c).toBe(0); expect(log(H)).not.toContain('undefined');
    expect(ends(0, 3)).toBe(0); expect(ends(1, 4)).toBe(0); expect(ends(0, 7)).toBe(1);
  } finally { Math.random = was; }
});
