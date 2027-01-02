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
// 468
const filler = (H, s = 0, n = 12) => { seat(H, s).lib = []; for (let j = 0; j < n; j++) put(H, s, 'Forest', 'lib'); };
const copyOf = (H, k, s = 0) => seat(H, s).bf.filter(i => H.card(i).n === k).length;
const on = (H, k) => H.G.stack.filter(s => s.c.k === k && !s.trig);
const lifes = H => H.G.players.map(p => p.life);
// answers what waits until nothing does: numbers and names are choices, objects are targets
const ans = (H, ...A) => {
  for (const a of A) {
    finish(H); const P = H.G.prompts[0];
    if (P?.t === 'rulePick') { const i = typeof a === 'number' ? a : P.options.findIndex(o => o.startsWith(a)); expect(i).toBeGreaterThanOrEqual(0); act(H, P.h, 'rulePick', { seq: P.seq, pick: i }); }
    else { const t = first(H); expect(t).toBeDefined(); if (a === 'yes') act(H, 0, 'trpay', { t: t.id, g: {} }); else if (a === 'no') act(H, 0, 'trdrop', { t: t.id, g: '|' }); else if (a.p != null) act(H, 0, 'tp', { t: t.id, p: a.p }); else act(H, 0, 'tg', { t: t.id, id: a.id }); }
  }
  finish(H);
};
const P = n => ({ p: n });
// casts d from hand, then the answer to it, then everything resolves
const reply = (H, d, n, a) => { act(H, 0, 'cast', { id: d.id, o: {} }); H.drive(); act(H, 0, n, a); settled(H); };
const settled = H => { for (let n = 0; n < 12; n++) { const r = H.drive(); if (H.G.prompts.length || first(H)) return; if (r === 'stack') act(H, 0, 'ok'); } };
const show = H => console.log('DBG', JSON.stringify([H.G.prompts[0], first(H)?.f, first(H)?.it?.g, H.G.stack.map(s => [s.c.k, s.trig, s.copy, (s.fx || []).map(f => [f.op, f.tg, f.tf])]), H.G.priority, lifes(H)]).slice(0, 1500));
test('Double Vision: the copy may have a new target', () => {
  const H = table(); put(H, 0, 'Double Vision'); play(H, 'Lightning Bolt', { R: 1 }); ans(H, P(1)); ans(H, P(2)); expect(lifes(H)).toEqual([40, 37, 37, 40]);
});
test('Kitsa: the ability answers your own spell', () => {
  const H = table(), k = put(H, 0, 'Kitsa, Otterball Elite', 'bf', { p1: 3 }); filler(H); const d = put(H, 0, 'Divination', 'hand'); pool0(H, { U: 3, C: 2 }); reply(H, d, 'abil', { id: k.id, tr: 'a2|T', g: {} }); expect(hand(H)).toBe(4);
});

test('Kitsa: too weak, no window and no copy', () => {
  const H = table(), k = put(H, 0, 'Kitsa, Otterball Elite'); filler(H); const d = put(H, 0, 'Divination', 'hand'); pool0(H, { U: 3, C: 2 }); reply(H, d, 'abil', { id: k.id, tr: 'a2|T', g: {} }); expect(hand(H)).toBe(2);
});
test('Double Major answers a creature spell of yours', () => {
  const H = table(), k = put(H, 0, 'Double Major', 'hand'), d = put(H, 0, 'Hill Giant', 'hand'); pool(H); reply(H, d, 'cast', { id: k.id, o: {} }); expect(copyOf(H, 'Hill Giant')).toBe(2);
});
test('Drafna copies an artifact spell, not a creature spell', () => {
  const H = table(), m = put(H, 0, 'Drafna, Founder of Lat-Nam'), d = put(H, 0, 'Sol Ring', 'hand'); pool(H); reply(H, d, 'abil', { id: m.id, tr: 'a3|T', g: {} }); expect(copyOf(H, 'Sol Ring')).toBe(2);
});
test('League Guildmage: X is the mana value of the spell', () => {
  for (const [x, n] of [[3, 4], [2, 2]]) { const H = table(), m = put(H, 0, 'League Guildmage'), d = put(H, 0, 'Divination', 'hand'); filler(H); pool(H); reply(H, d, 'abil', { id: m.id, tr: 'aXR|T', x, g: {} }); expect(hand(H)).toBe(n); }
});
test('Fork: a spell of an opponent, new target for the red copy', () => {
  const H = table(), s = foeSpell(H, 'Lightning Bolt'); s.fx = [{ tr: 'S', op: 'K', a: ['cpf', '#3', '1', ''], m: 0, ax: 0, tf: 0 }]; const k = put(H, 0, 'Fork', 'hand'); pool(H); act(H, 0, 'cast', { id: k.id, o: {} }); settled(H); const c = H.G.stack.find(x => x.copy); expect(H.card(c.c).col).toBe('R'); ans(H, P(1)); expect(lifes(H)[1]).toBe(37);
});
test("Narset's Reversal: the spell goes back to its owner's hand", () => {
  const H = table(), s = foeSpell(H, 'Lightning Bolt'); s.fx = [{ tr: 'S', op: 'K', a: ['cpf', '#3', '1', ''], m: 0, ax: 0, tf: 0 }]; const k = put(H, 0, "Narset's Reversal", 'hand'); pool(H); act(H, 0, 'cast', { id: k.id, o: {} }); ans(H, P(2)); expect(lifes(H)).toEqual([40, 40, 37, 40]); expect(where(H, s.c)).toBe('hand');
});
test('Venser: twice, each with its own target; or two hasty tokens', () => {
  const H = table(), x = put(H, 1, 'Hill Giant'); enters(H, 'Venser, Fervent Forger'); act(H, 0, 'mo', { t: first(H).id, ids: [1] }); finish(H); tgt(H, x); expect(copies(H).length).toBe(2); endStep(H); finish(H); expect(copies(H).length).toBe(0);
});
test('Curse of Echoes: each other player is asked', () => {
  const H = table(); for (const n of [0, 1, 2, 3]) filler(H, n); cursed(H, 'Curse of Echoes', 0); play(H, 'Divination', { U: 3 }); ans(H, 'Copy it', 'No', 'Copy it'); expect([0, 1, 2, 3].map(n => hand(H, n))).toEqual([2, 2, 0, 2]);
});
test('Hive Mind: the others choose targets for their copies', () => {
  const H = table(); put(H, 1, 'Hive Mind'); play(H, 'Lightning Bolt', { R: 1 }); ans(H, P(1));
  for (const n of [1, 2, 3]) { const t = H.G.players[n].tr[0]; if (t) act(H, n, 'tp', { t: t.id, p: 0 }); H.drive(); }
  finish(H); expect(lifes(H)).toEqual([31, 37, 40, 40]);
});
test('Beamsplitter Mage: one of the others, chosen', () => {
  const H = table(), b = put(H, 0, 'Beamsplitter Mage'), a = put(H, 0, 'Hill Giant'), c = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'); play(H, 'Battlegrowth', { G: 1 }); ans(H, b, 'Grizzly Bears'); expect([b, a, c, x].map(i => ct(H, i, 'p1'))).toEqual([1, 0, 1, 0]);
});
test('Beamsplitter Mage: another target, nothing', () => {
  const H = table(), b = put(H, 0, 'Beamsplitter Mage'), a = put(H, 0, 'Hill Giant'), c = put(H, 0, 'Grizzly Bears'); play(H, 'Battlegrowth', { G: 1 }); ans(H, a); expect([b, a, c].map(i => ct(H, i, 'p1'))).toEqual([0, 1, 0]);
});
test('Feather, Radiant Arbiter: {2} for each, as many as you like', () => {
  const H = table(), b = put(H, 0, 'Feather, Radiant Arbiter'), a = put(H, 0, 'Hill Giant'), c = put(H, 1, 'Grizzly Bears'), d = put(H, 0, 'Ornithopter'); play(H, 'Battlegrowth', { G: 1, C: 5 }); ans(H, b, 'Hill Giant', 'Grizzly Bears'); expect(H.G.prompts.length).toBe(0); expect([b, a, c, d].map(i => ct(H, i, 'p1'))).toEqual([1, 1, 1, 0]); expect(seat(H).pool.C || 0).toBe(1);
});
test('Feather: no more', () => {
  const H = table(), b = put(H, 0, 'Feather, Radiant Arbiter'), a = put(H, 0, 'Hill Giant'); play(H, 'Battlegrowth', { G: 1, C: 5 }); ans(H, b, 'No more'); expect(ct(H, a, 'p1')).toBe(0); expect(ct(H, b, 'p1')).toBe(1);
});
test('Exterminator Magmarch: a permanent of another opponent', () => {
  const H = table(); put(H, 0, 'Exterminator Magmarch'); const x = put(H, 1, 'Hill Giant'), y = put(H, 1, 'Grizzly Bears'), z = put(H, 2, 'Serra Angel'), w = put(H, 3, 'Shivan Dragon'), a = put(H, 0, 'Hill Giant'); play(H, 'Murder', { B: 3 }); ans(H, x, 'Serra Angel'); expect([x, y, z, w, a].map(i => where(H, i))).toEqual(['gy', 'bf', 'gy', 'bf', 'bf']);
});
test('Ivy: you may, and the copy is for Ivy', () => {
  const H = table(), v = put(H, 0, 'Ivy, Gleeful Spellthief'), a = put(H, 1, 'Hill Giant'); play(H, 'Battlegrowth', { G: 1 }); ans(H, a, 'yes'); expect([v, a].map(i => ct(H, i, 'p1'))).toEqual([1, 1]); play(H, 'Battlegrowth', { G: 1 }); ans(H, v); expect(first(H)).toBeUndefined(); expect(ct(H, v, 'p1')).toBe(2);
});
test('Ivy: an Aura is copied and becomes a token on Ivy', () => {
  const H = table(), v = put(H, 0, 'Ivy, Gleeful Spellthief'), a = put(H, 0, 'Hill Giant'); play(H, 'Holy Strength', { W: 1 }); ans(H, a, 'yes'); const T = seat(H).bf.filter(i => H.card(i).n === 'Holy Strength'); expect(T.map(i => i.at).sort()).toEqual([v.id, a.id].sort());
});
test('Mirrorwing Dragon and Ink-Treader: every other creature that fits', () => {
  const H = table(), m = put(H, 0, 'Mirrorwing Dragon'), a = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Hill Giant'); play(H, 'Battlegrowth', { G: 1 }); ans(H, m); expect([m, a, x].map(i => ct(H, i, 'p1'))).toEqual([1, 1, 0]);
  const J = table(), n = put(J, 0, 'Ink-Treader Nephilim'), b = put(J, 0, 'Hill Giant'), y = put(J, 1, 'Hill Giant'); play(J, 'Battlegrowth', { G: 1 }); ans(J, n); expect([n, b, y].map(i => ct(J, i, 'p1'))).toEqual([1, 1, 1]);
});
test('Precursor Golem: every Golem of every player', () => {
  const H = table(), g = enters(H, 'Precursor Golem'), x = put(H, 1, 'Precursor Golem'), b = put(H, 0, 'Hill Giant'); play(H, 'Lightning Bolt', { R: 1 }); ans(H, g); finish(H); expect(seat(H).bf.map(i => H.card(i).n)).toEqual(['Hill Giant']); expect(where(H, x)).toBe('gy');
});
test('Reflective Golem: pay two', () => {
  const H = table(), r = put(H, 0, 'Reflective Golem'), a = put(H, 0, 'Hill Giant'); play(H, 'Battlegrowth', { G: 1, C: 2 }); ans(H, r, 'yes', a); expect([r, a].map(i => ct(H, i, 'p1'))).toEqual([1, 1]); expect(seat(H).pool.C || 0).toBe(0);
});
test('Shiko and Narset: the second spell, with a target or without', () => {
  const H = table(); put(H, 0, 'Shiko and Narset, Unified'); filler(H); play(H, 'Sol Ring', { C: 1 }); play(H, 'Lightning Bolt', { R: 1 }); ans(H, P(1)); ans(H, P(2)); expect(lifes(H)).toEqual([40, 37, 37, 40]); expect(hand(H)).toBe(0);
  const J = table(); put(J, 0, 'Shiko and Narset, Unified'); filler(J); play(J, 'Sol Ring', { C: 1 }); play(J, 'Divination', { U: 3 }); expect(hand(J)).toBe(3);
});
test('Alania: a target opponent draws, or nothing happens', () => {
  const H = table(); put(H, 0, 'Alania, Divergent Storm'); for (const n of [0, 1, 2]) filler(H, n); play(H, 'Divination', { U: 3 }); ans(H, 'yes'); if (first(H)) ans(H, P(2)); expect([0, 1, 2].map(n => hand(H, n))).toEqual([4, 0, 1]);
  const J = table(); put(J, 0, 'Alania, Divergent Storm'); for (const n of [0, 1, 2]) filler(J, n); play(J, 'Divination', { U: 3 }); ans(J, 'no'); expect([0, 1, 2].map(n => hand(J, n))).toEqual([2, 0, 0]);
});
test('Krark: one flip, one result', () => {
  const H = table(); put(H, 0, 'Krark, the Thumbless'); filler(H); const d = play(H, 'Divination', { U: 3 }); while (H.G.prompts.length) ans(H, 0); expect([1, 4]).toContain(hand(H)); expect(where(H, d)).toBe(hand(H) === 1 ? 'hand' : 'gy');
});
test('Choreographed Sparks: both modes answer two spells', () => {
  const H = table(), k = put(H, 0, 'Choreographed Sparks', 'hand'), d = put(H, 0, 'Hill Giant', 'hand'); pool(H); reply(H, d, 'cast', { id: k.id, o: {} }); for (let n = 0; n < 4 && !copyOf(H, 'Hill Giant'); n++) { if (first(H)) act(H, 0, 'mo', { t: first(H).id, ids: [1] }); settled(H); } expect(copyOf(H, 'Hill Giant')).toBe(2); endStep(H); finish(H); expect(copyOf(H, 'Hill Giant')).toBe(1);
});
test("Storm King's Thunder: X is remembered", () => {
  const H = table(); filler(H, 0, 20); const i = put(H, 0, "Storm King's Thunder", 'hand'); pool(H); act(H, 0, 'cast', { id: i.id, o: { x: 3, xv: 3 }, x: 3, xv: 3 }); finish(H); play(H, 'Divination', { U: 3 }); expect(hand(H)).toBe(8); play(H, 'Divination', { U: 3 }); expect(hand(H)).toBe(10);
});
test('The Twelfth Doctor: demonstrate for the first spell from elsewhere', () => {
  const H = table(), d = put(H, 0, 'The Twelfth Doctor'); play(H, 'Hill Giant', { R: 4 }); expect(H.G.prompts.length).toBe(0); expect(copyOf(H, 'Hill Giant')).toBe(1); expect(ct(H, d, 'p1')).toBe(0);
});
// 470
test('Anhelo: which creature is sacrificed, or none', () => {
  const H = table(), a = put(H, 0, 'Anhelo, the Painter'), b = put(H, 0, 'Grizzly Bears'), c = put(H, 0, 'Llanowar Elves'); filler(H); play(H, 'Divination', { U: 3 }); expect(H.G.prompts[0].options.length).toBe(2); ans(H, 'Sacrifice Grizzly'); expect(where(H, b)).toBe('gy'); expect(hand(H)).toBe(4); play(H, 'Divination', { U: 3 }); expect(H.G.prompts.length).toBe(0); expect(hand(H)).toBe(6);
  const J = table(); put(J, 0, 'Anhelo, the Painter'); put(J, 0, 'Grizzly Bears'); filler(J); play(J, 'Divination', { U: 3 }); ans(J, 'Decline'); expect(hand(J)).toBe(2);
});
test('Burn Trail: conspire, the copy has its own target', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Goblin Piker'), c = put(H, 0, 'Grizzly Bears'); play(H, 'Burn Trail', { R: 4 }); ans(H, 'Hill Giant', 'Goblin Piker', P(1), P(2)); expect(lifes(H)).toEqual([40, 37, 37, 40]); expect([a, b, c].map(i => !!now(H, i).tap)).toEqual([true, true, false]);
});
test('Burn Trail: one creature of the colour is not enough', () => {
  const H = table(); put(H, 0, 'Hill Giant'); put(H, 0, 'Grizzly Bears'); play(H, 'Burn Trail', { R: 4 }); expect(H.G.prompts.length).toBe(0); ans(H, P(1)); expect(lifes(H)).toEqual([40, 37, 40, 40]);
});
test('Traitor\'s Roar: an untapped creature, its power to its controller', () => {
  const H = table(), x = put(H, 1, 'Hill Giant'), y = put(H, 1, 'Shivan Dragon', 'bf', { tap: 1 }); play(H, "Traitor's Roar", { B: 9, R: 9 }); act(H, 0, 'tg', { t: first(H).id, id: y.id }); finish(H); ans(H, x); expect(now(H, x).tap).toBeTruthy(); expect(lifes(H)).toEqual([40, 37, 40, 40]);
});
test('Djinn Illuminatus: how many times', () => {
  const H = table(); put(H, 0, 'Djinn Illuminatus'); filler(H); play(H, 'Divination', { U: 9 }); expect(H.G.prompts[0].options).toEqual(['0', '1', '2']); ans(H, 1); expect(hand(H)).toBe(4); expect(seat(H).pool.U).toBe(3);
});
test('Exterminate!: a Dalek for each copy', () => {
  const H = table(), x = put(H, 1, 'Hill Giant'), y = put(H, 2, 'Hill Giant'), d = put(H, 0, 'Dalek Drone'); play(H, 'Exterminate!', { B: 9 }); ans(H, 1, x, y); expect(now(H, d).tap).toBeTruthy(); expect([x, y].map(i => where(H, i))).toEqual(['gy', 'gy']); expect(lifes(H)).toEqual([40, 37, 37, 40]);
});
test('Silverquill and Djinn together: both costs', () => {
  const H = table(); put(H, 0, 'Djinn Illuminatus'); put(H, 0, 'Silverquill, the Disputant'); const b = put(H, 0, 'Grizzly Bears'); filler(H); play(H, 'Divination', { U: 6 }); for (let n = 0; n < 2; n++) { const o = H.G.prompts[0].options; ans(H, o[0] === '0' ? 1 : 'Sacrifice Grizzly'); } expect(hand(H)).toBe(6); expect(where(H, b)).toBe('gy');
});
// 471
const topcast = (H, i, o = {}) => { const r = act(H, 0, 'cast', { id: i.id, o }); finish(H); return r; };
test('Into the Pit: which permanent, lands are not offered', () => {
  const H = table(), t = put(H, 0, 'Into the Pit'), f = put(H, 0, 'Forest'), o = put(H, 0, 'Ornithopter'), i = top(H, 0, 'Hill Giant'); pool(H); topcast(H, i); expect(H.G.prompts[0].options.length).toBe(2); ans(H, 'Ornithopter'); expect(where(H, i)).toBe('bf'); expect(where(H, o)).toBe('gy'); expect(where(H, t)).toBe('bf');
});
test('Falco Spara: which creature, which counter', () => {
  const H = table(), f = put(H, 0, 'Falco Spara, Pactweaver', 'bf', { ct: { shield: 1 } }), b = put(H, 0, 'Grizzly Bears', 'bf', { p1: 2, ct: { flying: 1 } }), i = top(H, 0, 'Hill Giant'); pool(H); topcast(H, i); ans(H, 'Grizzly Bears'); while (H.G.prompts.length) ans(H, 0); expect(where(H, i)).toBe('bf'); expect(ct(H, f, 'shield')).toBe(1); expect(ct(H, b, 'p1') + ct(H, b, 'flying')).toBe(2);
});
test('Mikey & Don: lands and Turtles; the creature grows, the land does not', () => {
  const H = table(); put(H, 0, 'Mikey & Don, Party Planners'); const j = top(H, 0, 'Forest'); act(H, 0, 'land', { id: j.id }); finish(H); expect(where(H, j)).toBe('bf'); expect(now(H, j).p1 || 0).toBe(0); const i = top(H, 0, 'Hill Giant'); pool(H); topcast(H, i); expect(where(H, i)).toBe('lib');
});
test('Experimental Frenzy: nothing from the hand, everything from the top', () => {
  const H = table(); put(H, 0, 'Experimental Frenzy'); const h = put(H, 0, 'Hill Giant', 'hand'), l = put(H, 0, 'Forest', 'hand'), i = top(H, 0, 'Hill Giant'); pool(H); topcast(H, h); act(H, 0, 'land', { id: l.id }); finish(H); expect(where(H, h)).toBe('hand'); expect(where(H, l)).toBe('hand'); topcast(H, i); expect(where(H, i)).toBe('bf'); const j = top(H, 0, 'Forest'); act(H, 0, 'land', { id: j.id }); finish(H); expect(where(H, j)).toBe('bf');
});
test('Johann: only one each turn, and nobody else sees the card', () => {
  const H = table(); put(H, 0, 'Johann, Apprentice Sorcerer'); filler(H); const i = top(H, 0, 'Divination'); pool(H); expect(JSON.stringify(H.view(1).G?.players?.[0]?.lib?.[0] ?? '')).not.toContain('Divination'); topcast(H, i); expect(hand(H)).toBe(2); const j = top(H, 0, 'Divination'); pool(H); topcast(H, j); expect(where(H, j)).toBe('lib');
});
test('Zefram: once during each of your turns; The Fourth Doctor makes a Food for his own permission', () => {
  const H = table(); put(H, 0, 'Zefram Cochrane, Warp Pioneer'); const i = top(H, 0, 'Sol Ring'); pool(H); topcast(H, i); expect(where(H, i)).toBe('bf'); const j = top(H, 0, 'Sol Ring'); topcast(H, j); expect(where(H, j)).toBe('lib'); put(H, 0, 'The Fourth Doctor'); topcast(H, j); expect(where(H, j)).toBe('bf'); expect(copyOf(H, 'Food')).toBe(1);
});
test('The view of a table without a player still works', () => { const H = table(); put(H, 0, 'The Fourth Doctor'); put(H, 0, 'Experimental Frenzy'); expect(() => H.view(-1)).not.toThrow(); });
test('Geistblast answers from the graveyard', () => {
  const H = table(), [k] = gy(H, 0, 'Geistblast'), d = put(H, 0, 'Divination', 'hand'); filler(H); pool(H); reply(H, d, 'abil', { id: k.id, tr: 'g2U|E', g: {} }); expect(hand(H)).toBe(4); expect(where(H, k)).toBe('ex');
});
// Added with the review
test('A copy keeps X and the copy of a commander is no commander', () => {
  const H = table(); put(H, 0, 'Double Vision'); pool(H); const b = put(H, 0, 'Blaze', 'hand'); act(H, 0, 'cast', { id: b.id, x: 4, xv: 4, o: { x: 4 } }); ans(H, P(1)); ans(H, P(2)); expect(lifes(H)).toEqual([40, 36, 36, 40]);
  const J = table(), c = cmdr(J, 'Grizzly Bears'); put(J, 0, 'Archmage of Echoes'); put(J, 0, 'Silverquill Lecturer'); pool(J); act(J, 0, 'cast', { id: c.id, o: {} }); ans(J, 'Copy it', 'B');
  const bears = J.G.players.flatMap(p => p.bf).filter(i => i.k === 'Grizzly Bears'); expect(bears.length).toBe(3); expect(bears.filter(i => i.cmd).length).toBe(1);
});
