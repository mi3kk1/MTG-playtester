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
// 464
test('Royal Treatment: target of yours, the Role stays after the turn', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Hill Giant'); play(H, 'Royal Treatment', { G: 1 }); tgt(H, x); expect(first(H)).toBeDefined(); tgt(H, a); expect(roleNames(H, a)).toBe('Royal'); expect(roleNames(H, x)).toBe(''); views(H);
});
test('Spiteful Hexmage: itself is the only creature, so it is cursed', () => {
  const H = table(), h = enters(H, 'Spiteful Hexmage'); if (first(H)) tgt(H, h); expect(roleNames(H, h)).toBe('Cursed');
});
test('Charmed Clothier alone: no target, nothing created, nothing waits', () => {
  const H = table(), h = enters(H, 'Charmed Clothier'); expect(first(H)).toBeUndefined(); expect(H.G.stack.length).toBe(0); expect(copies(H).length).toBe(0); expect(roleNames(H, h)).toBe('');
});
test('Shatter the Oath: one target for the destruction, up to one for the Role', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Hill Giant'); play(H, 'Shatter the Oath', { B: 2, C: 3 }); tgt(H, x); pk(H, a); expect(where(H, x)).toBe('gy'); expect(roleNames(H, a)).toBe('Wicked');
});
test('Shatter the Oath: no creature for the Role is fine', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Hill Giant'); play(H, 'Shatter the Oath', { B: 2, C: 3 }); tgt(H, x); pk(H); expect(where(H, x)).toBe('gy'); expect(roleNames(H, a)).toBe(''); expect(copies(H).length).toBe(0);
});
test('Become Brutes: two creatures with haste and a Monster Role each', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears'); play(H, 'Become Brutes', { R: 2 }); pk(H, a, b); expect(roleNames(H, a)).toBe('Monster'); expect(roleNames(H, b)).toBe('Monster'); expect(copies(H).length).toBe(2);
});
test('Gylwain: a mode for each creature that enters', () => {
  const H = table(), y = enters(H, 'Gylwain, Casting Director'); act(H, 0, 'mo', { t: first(H).id, ids: [2] }); finish(H); expect(roleNames(H, y)).toBe('Monster'); const b = enters(H, 'Grizzly Bears'); act(H, 0, 'mo', { t: first(H).id, ids: [0] }); finish(H); expect(roleNames(H, b)).toBe('Royal'); expect(roleNames(H, y)).toBe('Monster');
});
test('Merry Bards: pay one, or nothing', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); enters(H, 'Merry Bards'); pool(H); yes(H, {}); if (first(H)) tgt(H, a); expect(roleNames(H, a)).toBe('Young Hero');
  const J = table(), b = put(J, 0, 'Hill Giant'); enters(J, 'Merry Bards'); no(J); expect(copies(J).length).toBe(0); expect(roleNames(J, b)).toBe('');
});
test('Return Triumphant: the card from the graveyard gets the Role', () => {
  const H = table(), [b, d] = gy(H, 0, 'Grizzly Bears', 'Shivan Dragon'); play(H, 'Return Triumphant', { W: 1, C: 1 }); answer(H, 'tc', { id: d.id }); expect(where(H, d)).toBe('gy'); answer(H, 'tc', { id: b.id }); finish(H); const n = now(H, b); expect(n).toBeDefined(); expect(roleNames(H, n)).toBe('Young Hero'); expect(first(H)).toBeUndefined();
});
test('Return Triumphant: nothing to return, no Role', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); play(H, 'Return Triumphant', { W: 1, C: 1 }); if (first(H)) act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); expect(copies(H).length).toBe(0); expect(first(H)).toBeUndefined(); expect(roleNames(H, a)).toBe('');
});
test('Not Dead After All: it dies and is back tapped with a Wicked Role', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); play(H, 'Not Dead After All', { B: 1 }); tgt(H, a); play(H, 'Murder', { B: 2, C: 1 }); tgt(H, a); finish(H); const n = seat(H).bf.find(i => i.k === 'Hill Giant'); expect(n).toBeDefined(); expect(!!n.tap).toBe(true); expect(roleNames(H, n)).toBe('Wicked');
});
test('a Role aimed at a creature that is gone isn\'t created', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'); enters(H, 'Spiteful Hexmage'); const t = first(H); expect(t).toBeDefined(); act(H, 0, 'tg', { t: t.id, id: a.id }); seat(H).bf = seat(H).bf.filter(i => i.id !== a.id); finish(H); expect(copies(H).length).toBe(0);
});
// 465, 466
test('Skilled Animator: choose an artifact, it lasts until the Animator leaves', () => {
  const H = table(), r = put(H, 0, 'Sol Ring'), m = enters(H, 'Skilled Animator'); tgt(H, r); expect(isCr(H, r)).toBe(true); endStep(H); expect(isCr(H, r)).toBe(true); main(H); play(H, 'Murder', { B: 2, C: 1 }); tgt(H, m); finish(H); expect(where(H, m)).toBe('gy'); expect(isCr(H, r)).toBe(false); views(H);
});
test('Unctus\'s Retrofitter: up to one, none is fine', () => {
  const H = table(), r = put(H, 0, 'Sol Ring'); enters(H, "Unctus's Retrofitter"); pk(H); expect(isCr(H, r)).toBe(false); expect(first(H)).toBeUndefined();
});
test('Liege of the Tangle: any number of lands', () => {
  const H = table(), l = put(H, 0, 'Liege of the Tangle'), L = many(H, 3, 'Forest'); hit(H, l); finish(H); pk(H, L[0], L[2]); expect(isCr(H, L[0])).toBe(true); expect(isCr(H, L[1])).toBe(false); expect(isCr(H, L[2])).toBe(true); expect(ct(H, L[0], 'awakening')).toBe(1);
});
test('Figure of Destiny grows for good, in its order', () => {
  const H = table(), f = put(H, 0, 'Figure of Destiny'); pool(H); activate(H, f, 'a(RW)(RW)(RW)|'); finish(H); expect(H.card(now(H, f)).t).not.toContain('Warrior'); pool(H); activate(H, f, 'a(RW)|'); finish(H); pool(H); activate(H, f, 'a(RW)(RW)(RW)|'); finish(H); expect(H.card(now(H, f)).t).toContain('Warrior'); pool(H); activate(H, f, 'a(RW)(RW)(RW)(RW)(RW)(RW)|'); finish(H); expect(+H.card(now(H, f)).p).toBe(8); endStep(H); expect(+H.card(now(H, f)).p).toBe(8);
});
test('Frodo: Scout, then Rogue', () => {
  const H = table(), f = put(H, 0, "Frodo, Sauron's Bane"); pool(H); activate(H, f, 'a(WB)(WB)|'); finish(H); pool(H); activate(H, f, 'aBBB|'); finish(H); clash(H, 0, 1, [f]); expect(seat(H).ring || 0).toBe(1); views(H);
});
test('Hedge Whisperer: a land while it stays tapped', () => {
  const H = table(), m = put(H, 0, 'Hedge Whisperer'), f = put(H, 0, 'Forest'), G = gy(H, 0, 'Shivan Dragon'); pool(H); const tr = trOf1(H, m, 'bcr'); activate(H, m, tr.replace(/\?.*$/, ''), { G: G.map(i => i.id) }); finish(H); tgt(H, f); expect(isCr(H, f)).toBe(true); expect(where(H, G[0])).toBe('ex'); now(H, m).tap = 0; play(H, 'Sol Ring', { C: 1 }); expect(isCr(H, f)).toBe(false);
});
test('Opal Acrolith: an enchantment again for nothing', () => {
  const H = table(), o = put(H, 0, 'Opal Acrolith', 'bf', { anp: undefined }); activate(H, o, 'a0|'); finish(H); expect(isCr(H, o)).toBe(false);
});
test('Hidden Stag: your land makes it an enchantment', () => {
  const H = table(), s = put(H, 0, 'Hidden Stag'), f = put(H, 0, 'Forest', 'hand'); act(H, 0, 'land', { id: f.id }); finish(H); expect(isCr(H, s)).toBe(false); expect(H.G.stack.length).toBe(0);
});
test('Flubs: draw with an empty hand, otherwise discard', () => {
  const H = table(); put(H, 0, 'Flubs, the Fool'); setLib(H, 0, 'Plains', 'Island', 'Swamp'); seat(H).hand = []; const f = put(H, 0, 'Forest', 'hand'); act(H, 0, 'land', { id: f.id }); finish(H); expect(names(H, 0, 'hand')).toEqual(['Plains']); expect(first(H)).toBeUndefined(); const r = put(H, 0, 'Sol Ring', 'hand'); pool(H); act(H, 0, 'cast', { id: r.id, o: {} }); finish(H); expect(hand(H)).toBeLessThanOrEqual(1); if (H.G.prompts.length || first(H)) { act(H, 0, 'picked', { ids: [seat(H).hand[0].id] }); finish(H); } expect(hand(H)).toBe(0);
});
test('Rampaging Growth: the land you search for', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Plains', 'Hill Giant'); play(H, 'Rampaging Growth', { G: 1, C: 3 }); search(H, seat(H).lib.find(i => i.k === 'Forest')); finish(H); const f = seat(H).bf.find(i => i.k === 'Forest'); expect(f).toBeDefined(); expect(isCr(H, f)).toBe(true); expect(+H.card(f).p).toBe(4);
});
test('Lizard, Connors\'s Curse: one other creature or none', () => {
  const H = table(), x = put(H, 1, 'Serra Angel'); enters(H, "Lizard, Connors's Curse"); pk(H, x); expect(+H.card(now(H, x)).p).toBe(4); expect(H.card(now(H, x)).t).toContain('Lizard');
  const J = table(), y = put(J, 1, 'Serra Angel'); enters(J, "Lizard, Connors's Curse"); pk(J); expect(J.card(now(J, y)).t).toContain('Angel');
});
test('Chandra, Spark Hunter: one Vehicle or none', () => {
  const H = table(), v = put(H, 0, 'Mizzium Tank'); walker(H, 'Chandra, Spark Hunter', 4); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); drive(H); pk(H, v); expect(isCr(H, v)).toBe(true);
});
// 467
test('Maddening Hex: its opponent casts, loses life, and the Hex moves on to another opponent', () => {
  const H = table(), h = cursed(H, 'Maddening Hex', 0, 1), l = life(H, 0); play(H, 'Grizzly Bears', { G: 2 }); expect(life(H, 0)).toBe(l); expect(now(H, h).atp).toBe(0); play(H, 'Sol Ring', { C: 1 }); for (let n = 0; n < 9 && H.G.stack.length; n++) { H.drive(); const o = H.owner(); if (o != null) act(H, o, 'pass'); } expect(l - life(H, 0)).toBeGreaterThanOrEqual(1); expect(l - life(H, 0)).toBeLessThanOrEqual(6); expect([2, 3]).toContain(now(H, h).atp); views(H);
});
test('Cruel Reality: the enchanted person chooses the creature, or loses five', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'); cursed(H, 'Cruel Reality', 1, 0); up(H, 1); for (let n = 0; n < 6 && !H.G.prompts.length && !seat(H, 1).tr[0]; n++) { H.drive(); const o = H.owner(); if (H.G.stack.length && o != null && !H.G.prompts.length) act(H, o, 'pass'); } expect(H.G.prompts.length + seat(H, 1).tr.length).toBeGreaterThan(0); expect(life(H, 1)).toBe(40); expect(where(H, a)).toBe('bf'); expect(where(H, b)).toBe('bf');
});
test('Curse of Surveillance: any number of other players, never the enchanted one', () => {
  const H = table(); for (const s of [0, 1, 2, 3]) setLib(H, s, 'Forest', 'Forest', 'Forest', 'Forest'); cursed(H, 'Curse of Surveillance', 1, 0); up(H, 1); go(H); const h = [0, 1, 2, 3].map(s => hand(H, s)); pk(H, 'P0', 'P1'); expect([0, 1, 2, 3].map(s => hand(H, s))).toEqual(h); pk(H, 'P0', 'P2'); expect(hand(H, 0)).toBe(h[0] + 1); expect(hand(H, 2)).toBe(h[2] + 1); expect(hand(H, 3)).toBe(h[3]);
});
test('Curse of Exhaustion: no second spell for that player', () => {
  const H = table(); cursed(H, 'Curse of Exhaustion', 0, 1); play(H, 'Sol Ring', { C: 1 }); const [, i] = paid(H, 'Sol Ring', { C: 9 }); expect(where(H, i)).toBe('hand');
});

// Added with the review
const sized = (H, i) => { return H.card(now(H, i)).cr; };
test('Chimeric Mass and Myth Realized are as big as their counters, not 0/0', () => {
  const H = table(), m = put(H, 0, 'Chimeric Mass', 'bf', { qc: 3 }), y = put(H, 0, 'Myth Realized', 'bf', { qc: 2 }), z = put(H, 0, 'Chimeric Mass');
  for (const [i, tr] of [[m, 'a1|'], [y, 'aW|'], [z, 'a1|']]) { pool(H); activate(H, i, tr); finish(H); }
  expect(sized(H, m)).toBe(true); expect(sized(H, y)).toBe(true); expect(where(H, z)).toBe('gy');
  swing(H, [m, y]); calm(H); expect(life(H, 1)).toBe(35);
});
test('Curse of Vengeance pays a person for the counters it had', () => {
  const H = table(); put(H, 0, 'Curse of Vengeance', 'bf', { atp: 1, qc: 3 }); H.G.at = 1; setLib(H, 0, ...Array(6).fill('Forest')); seat(H, 1).life = 3;
  cast(H, 'Lava Spike'); if (first(H)) tp(H, 1); calm(H); finish(H);
  expect(seat(H, 1).dead).toBeTruthy(); expect(life(H, 0)).toBe(43); expect(hand(H)).toBe(3);
});
test('Ascendant Spirit stays an Angel, so its last ability works again', () => {
  const H = table(), a = put(H, 0, 'Ascendant Spirit'); setLib(H, 0, ...Array(6).fill('Forest'));
  for (const tr of ['aSS|', 'aSSS|', 'aSSSS|', 'aSSSS|']) { lands(H, 'Snow-Covered Plains', 5); activate(H, a, tr); finish(H); }
  expect(H.card(now(H, a)).t).toContain('Angel'); expect(now(H, a).p1).toBe(4);
});
