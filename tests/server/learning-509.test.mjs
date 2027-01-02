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
const lands9 = (H, ...L) => { seat(H, 0).pool = {}; return L.map(k => put(H, 0, k)); };
const float = H => Object.entries(seat(H, 0).pool).filter(([, n]) => n > 0).map(([k, n]) => k + n).join();
test('A filter land pays for a spell by itself, its fee from the other land', () => {
  const H = table(), [a, b] = lands9(H, 'Flooded Grove', 'Forest'), i = put(H, 0, 'Kalonian Tusker', 'hand'); expect(act(H, 0, 'cast', { id: i.id, o: {} })).toBe(''); finish(H);
  expect(where(H, i)).toBe('bf'); expect([now(H, a).tap, now(H, b).tap]).toEqual([1, 1]); expect(float(H)).toBe(''); views(H);
});
test('A filter land refuses a fee of another color, and alone it makes {C}', () => {
  const H = table(), [a, b] = lands9(H, 'Flooded Grove', 'Plains'), i = put(H, 0, 'Kalonian Tusker', 'hand'); let ok = true; try { ok = act(H, 0, 'cast', { id: i.id, o: {} }) === ''; } catch (e) { ok = false; } expect(ok && where(H, i) !== 'hand').toBe(false); expect(!!now(H, a).tap || !!now(H, b).tap).toBe(false);
  const H2 = table(), [c] = lands9(H2, 'Flooded Grove'); act(H2, 0, 'tap', { id: c.id, pl: 1 }); expect(float(H2)).toBe('C1');
});
test('A filter land tapped by hand: the other land pays, two mana of either color', () => {
  const H = table(), [a, b] = lands9(H, 'Twilight Mire', 'Swamp'); act(H, 0, 'tap', { id: a.id }); expect(!!now(H, b).tap).toBe(true); expect(float(H)).toBe('BG2');
  const i = put(H, 0, 'Kalonian Tusker', 'hand'); expect(act(H, 0, 'cast', { id: i.id, o: {} })).toBe(''); finish(H); expect(where(H, i)).toBe('bf'); expect(float(H)).toBe('');
});
const bind = (k, x = {}) => { const H = table(), a = put(H, 0, 'Azure Beastbinder'), t = put(H, 1, k, 'bf', x), o = put(H, 0, 'Serra Angel'); main(H); swing(H, [a]); return { H, a, t, o }; };
const pick0 = (H, L) => { try { answer(H, 'pk', { ids: L.map(i => i.id) }); return true; } catch (e) { return false; } };
test('Azure Beastbinder: the person picks, the loss lasts through the opponent\'s turn and ends with the own one', () => {
  const { H, t, o } = bind('Serra Angel'); expect(first(H)).toBeTruthy(); pick0(H, [o]); expect(H.card(now(H, o)).kw).toMatch(/F/); pick0(H, [t]); finish(H); expect([H.G.players[1].bf.find(x => x.id === t.id)].map(i => H.card(i).kw)[0]).toBe('');
  over(H); nextTurn(H, 1); expect(H.card(now(H, t)).kw).toBe(''); nextTurn(H, 0); expect(H.card(now(H, t)).kw).toMatch(/F/); expect(now(H, t).ynt).toBe(undefined); expect(now(H, t).lok).toBe(undefined); views(H);
});
test('Azure Beastbinder: up to one, so none is fine; a planeswalker loses its abilities', () => {
  const { H, t } = bind('Serra Angel'); expect(pick0(H, [])).toBe(true); finish(H); expect(H.card(now(H, t)).kw).toMatch(/F/);
  const b = bind('Liliana Vess', { loy: 5 }); expect(pick0(b.H, [b.t])).toBe(true); finish(b.H); expect(b.H.card(now(b.H, b.t)).fx.some(f => f.tr[0] === 'L')).toBe(false); expect(now(b.H, b.t).loy).toBe(5);
});
test('Azure Beastbinder: with nothing to target the attack goes on', () => { const H = table(), a = put(H, 0, 'Azure Beastbinder'); main(H); swing(H, [a]); finish(H); expect(H.G.prompts.length).toBe(0); expect(seat(H, 0).tr.length).toBe(0); });
test('Inkfathom Witch: only unblocked creatures', () => {
  const H = table(), w = put(H, 0, 'Inkfathom Witch'), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'); Object.assign(H.G, { active: 0, mine: 1, step: 'declareBlockers', priority: null, cb: { p: 0, atks: [a, b].map(i => ({ id: i.id, def: 1 })), bl: { [b.id]: [x.id] }, blk: 1 } });
  tapAb(H, w, 'bpt'); const bt = i => now(H, i).bt; expect(bt(a)).toMatchObject({ p: 4, q: 1 }); expect(bt(b)).toBe(undefined); expect(bt(w)).toBe(undefined); expect(bt(x)).toBe(undefined);
});
test('Heartless Conscription: the person casts an exiled creature of an opponent with any mana, later too', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 0, 'Hill Giant'), old = put(H, 1, 'Serra Angel', 'ex'), h = cast0(H, 'Heartless Conscription'); expect([a, b, h].map(i => where(H, i))).toEqual(['ex', 'ex', 'ex']); nextTurn(H, 1); nextTurn(H, 0); main(H); pool0(H, { R: 5 });
  expect(act(H, 0, 'cast', { id: a.id, o: {} })).toBe(''); finish(H); expect(seat(H, 0).bf.some(x => x.id === a.id)).toBe(true); pool(H); let r = 'refused'; try { r = act(H, 0, 'cast', { id: old.id, o: {} }); } catch (e) {} expect(where(H, old)).toBe('ex'); views(H);
});
test('Heartless Conscription: countered it goes to the graveyard and nothing is exiled', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), s = foeSpell(H, 'Heartless Conscription'); counters(H, 'Counterspell', s); finish(H); expect(H.G.stack.length).toBe(0); expect(seat(H, 1).gy.some(x => H.card(x).n === 'Heartless Conscription')).toBe(true); expect(where(H, a)).toBe('bf');
});
test('Doc Aurlock: a flashback spell and a card from exile cost {2} less, the hand does not', () => {
  const H = table(); put(H, 0, 'Doc Aurlock, Grizzled Genius'); main(H); const e = put(H, 0, 'Hill Giant', 'ex', { xp: { p: 0, t: null } }), h = put(H, 0, 'Hill Giant', 'hand'); pool0(H, { R: 2 }); const go = i => { try { act(H, 0, 'cast', { id: i.id, o: {} }); } catch (x) {} finish(H); return where(H, i); }; expect(go(h)).toBe('hand'); expect(go(e)).toBe('bf');
  pool0(H, { G: 1 }); const d = put(H, 0, 'Djinn of Fool\'s Fall', 'hand'), f = H.card(d).fx.find(x => x.tr[0] === 'y'); pool0(H, { U: 1, C: 1 }); act(H, 0, 'cycle', { id: d.id, tr: f.tr }); finish(H); expect(where(H, d)).toBe('ex');
});
const hidden = (H, i, who) => [0, 1, 2, 3].map(s => JSON.stringify(H.view(s)).includes(H.card(i).n) ? 1 : 0).join('') === who;
test('Dream-Thief\'s Bandana: only its controller sees the exiled card and plays it', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Dream-Thief\'s Bandana', 'bf', { at: a.id }); H.G.at = 1; setLib(H, 1, 'Kalonian Tusker'); strikes(H, a); const e = seat(H, 1).ex[0]; expect(H.card(e).n).toBe('Kalonian Tusker'); expect(hidden(H, e, '1000')).toBe(true);
  main(H); pool0(H, { R: 2 }); expect(act(H, 0, 'cast', { id: e.id, o: {} })).toBe(''); finish(H); expect(seat(H, 0).bf.some(x => x.id === e.id)).toBe(true);
});
test('Siphon Insight: the person chooses one of the two, nobody else learns which', () => {
  const H = table(); setLib(H, 1, 'Kalonian Tusker', 'Serra Angel', 'Forest'); const i = put(H, 0, 'Siphon Insight', 'hand'); main(H); pool(H); act(H, 0, 'cast', { id: i.id, o: {} }); tp(H, 1); ask(H, 'Serra Angel'); finish(H); const e = seat(H, 1).ex[0]; expect(H.card(e).n).toBe('Serra Angel'); expect(hidden(H, e, '1000')).toBe(true); expect(H.card(seat(H, 1).lib.at(-1)).n).toBe('Kalonian Tusker'); expect(where(H, i)).toBe('gy'); views(H);
});
test('Gonti, Night Minister: an opponent\'s creature finds the card for its controller, a spell of another player makes a Treasure', () => {
  const H = table(); put(H, 0, 'Gonti, Night Minister'); const b = put(H, 1, 'Hill Giant'); setLib(H, 2, 'Kalonian Tusker'); strikes(H, b, 2); const e = seat(H, 2).ex[0]; expect(e.xp.p).toBe(1); expect(hidden(H, e, '0100')).toBe(true); const n = s => copyOf(H, 'Treasure', s);
  main(H); const c = put(H, 2, 'Kalonian Tusker', 'ex', { xp: { p: 0, t: null } }); pool(H); act(H, 0, 'cast', { id: c.id, o: {} }); finish(H); expect(n(0)).toBe(1); cast0(H, 'Hill Giant'); expect(n(0)).toBe(1);
  setLib(H, 0, 'Serra Angel'); strikes(H, b, 0); expect(seat(H, 0).ex.length).toBe(0);
});
const sky = (H, x) => { const i = put(H, 0, 'Thieving Skydiver', 'hand'); main(H); pool0(H, { U: 9 }); let r; try { r = act(H, 0, 'cast', { id: i.id, o: { kick: 1, x, xv: x }, x, xv: x }); } catch (e) { r = 'no'; } H.drive(); return i; };
test('Thieving Skydiver: X can\'t be 0, the artifact fits X, an Equipment is attached', () => {
  const H = table(), s = put(H, 1, 'Short Sword'), l = put(H, 1, 'Gilded Lotus'); expect(where(H, sky(H, 0))).toBe('hand'); const i = sky(H, 2); finish(H); expect(aims(H, l)).toBe(false); tgt(H, s); expect(now(H, s).c).toBe(0); expect(now(H, s).at).toBe(i.id); expect(now(H, l).c).toBe(1); expect(seat(H, 0).pool.U).toBe(5); views(H);
});
test('Thieving Skydiver: another artifact is taken and not attached; not kicked it takes nothing', () => {
  const H = table(), l = put(H, 1, 'Gilded Lotus'); sky(H, 5); finish(H); tgt(H, l); expect(now(H, l).c).toBe(0); expect(now(H, l).at == null).toBe(true); const m = put(H, 1, 'Sol Ring'); cast0(H, 'Thieving Skydiver'); expect(first(H)).toBeFalsy(); expect(now(H, m).c).toBe(1);
});
test('Gigantomancer takes only own creatures, Sorceress Queen not itself', () => {
  const H = table(), a = put(H, 0, 'Gigantomancer'), m = put(H, 0, 'Hill Giant'), t = put(H, 1, 'Serra Angel'); main(H); tapAb(H, a, 'bpt'); expect(aims(H, t)).toBe(false); tgt(H, m); expect(now(H, m).bt).toMatchObject({ p: 7, q: 7 });
  const s = put(H, 0, 'Sorceress Queen'); tapAb(H, s, 'bpt'); expect(aims(H, s)).toBe(false); tgt(H, t); expect(now(H, t).bt).toMatchObject({ p: 0, q: 2 });
});
test('Omnibian: a Frog 3/3 that keeps its abilities', () => { const H = table(), o = put(H, 0, 'Omnibian'), t = put(H, 1, 'Serra Angel'); main(H); tapAb(H, o, 'bcr'); tgt(H, t); expect(Ty(H, t)).toMatch(/Frog/); expect(Ty(H, t)).not.toMatch(/Angel/); expect(H.card(now(H, t)).kw).toMatch(/F/); });
