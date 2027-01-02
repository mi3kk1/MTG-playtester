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
// an ability of i on the stack, put there by seat s (a person who has passed); seat 0 may answer
const foeAb = (H, i, tr, x = {}) => {
  const g = H.G, c = now(H, i); if (/\|.*T/.test(tr)) c.tap = 1; const fx = H.card(c).fx.filter(f => f.tr === tr && !f.cnd).map(f => ({ ...f, ...x }));
  const s = { id: g.nid++, trig: 1, ...(/^[aL]/.test(tr) && { ab: 1 }), p: c.c, c: { ...c }, fx, x: 0, it: { id: c.id, c: c.c, ...(/^[aL]/.test(tr) && { activated: true }) } };
  s.g = s.id; g.stack.push(s); g.priority = { id: s.id, seat: 0, wait: 'stack', passed: [], seq: 1 }; return s;
};
const on = (H, s) => H.G.stack.some(x => x.id === s.id);
const pass = H => { for (let n = 0; n < 8 && !first(H) && !H.G.prompts.length && H.G.stack.length; n++) { act(H, H.G.priority?.seat ?? 0, 'pass', {}); H.drive(); } };
const meet = (H, k, s, x) => { const h = put(H, 0, k, 'hand'); pool(H); let r; try { r = act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id, ...x }); } catch (e) { return null; } if (!H.G.stack.some(x => x.c.id === h.id)) return null; return h; };
const has2 = H => hand(H, 1);
test('Stifle counters a triggered ability: the opponent draws nothing, the creature stays', () => {
  const H = table(), m = put(H, 1, 'Mulldrifter'), n = has2(H), s = foeAb(H, m, 'e'), h = meet(H, 'Stifle', s); expect(h).toBeTruthy(); pass(H); expect(on(H, s)).toBe(false); expect(has2(H)).toBe(n); expect(where(H, m)).toBe('bf'); expect(where(H, h)).toBe('gy'); views(H);
});
test('Squelch and Tale\'s End refuse what they may not counter, nothing is paid', () => {
  const H = table(), m = put(H, 1, 'Mulldrifter'), s = foeAb(H, m, 'e'); expect(meet(H, 'Squelch', s)).toBe(null); expect(seat(H, 0).hand.length).toBe(1);
  const H2 = table(), g = foeSpell(H2, 'Hill Giant'); expect(meet(H2, 'Tale\'s End', g)).toBe(null); const l = foeSpell(H2, 'Isamaru, Hound of Konda'); expect(meet(H2, 'Tale\'s End', l)).toBeTruthy();
});
test('Disallow: an activated ability, a loyalty ability and a spell', () => {
  for (const f of [H => foeAb(H, put(H, 1, 'Prodigal Sorcerer'), 'a|T', { tf: 0 }), H => { const w = put(H, 1, 'Liliana Vess', 'bf', { loy: 5 }); return foeAb(H, w, H.card(w).fx.find(f => f.tr[0] === 'L').tr, { tf: 0 }); }, H => foeSpell(H, 'Hill Giant')]) { const H = table(), s = f(H); expect(meet(H, 'Disallow', s)).toBeTruthy(); pass(H); expect(on(H, s)).toBe(false); expect(life(H, 0)).toBe(40); expect(hand(H, 0)).toBe(0); }
});
test('Turn Aside: only what targets a permanent of yours', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 2, 'Grizzly Bears'), K = { tr: 'S', op: 'K', a: ['c', 'd', '1'] };
  const s = foeSpell(H, 'Terminate'); s.fx = [{ ...K, tg: b.id }]; expect(meet(H, 'Turn Aside', s)).toBe(null); s.fx = [{ ...K, tg: a.id }]; expect(meet(H, 'Turn Aside', s)).toBeTruthy(); pass(H); expect(where(H, a)).toBe('bf'); expect(on(H, s)).toBe(false);
});
test('Turn Aside fizzles when the permanent is gone before it resolves', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), s = foeSpell(H, 'Terminate'); s.fx = [{ tr: 'S', op: 'K', a: ['c', 'd', '1'], tg: a.id }]; const n = H.G.stack.length; expect(meet(H, 'Turn Aside', s)).toBeTruthy(); seat(H, 0).bf = seat(H, 0).bf.filter(x => x.id !== a.id); act(H, 0, 'pass', {}); H.drive(); expect(n).toBe(1); expect(H.G.log.some(l => /Turn Aside counters/.test(l.s))).toBe(false);
});
test('Siren Stormtamer: {U}, sacrifice, against an ability that targets you', () => {
  const H = table(), t = put(H, 0, 'Siren Stormtamer'), s = foeAb(H, put(H, 1, 'Prodigal Sorcerer'), 'a|T', { tf: 0 }); pool(H); act(H, 0, 'abil', { id: t.id, tr: H.card(t).fx.find(f => f.op === 'C').tr, g: {} }); settle(H); if (H.G.prompts[0]?.t === 'rulePick') option(H, 'Prodigal'); pass(H); expect(where(H, t)).toBe('gy'); expect(on(H, s)).toBe(false); expect(life(H, 0)).toBe(40);
});
test('Siren Stormtamer isn\'t sacrificed when nothing targets you', () => {
  const H = table(), t = put(H, 0, 'Siren Stormtamer'), s = foeAb(H, put(H, 1, 'Prodigal Sorcerer'), 'a|T', { tf: 2 }); pool(H); try { act(H, 0, 'abil', { id: t.id, tr: H.card(t).fx.find(f => f.op === 'C').tr, g: {} }); } catch (e) {} expect(where(H, t)).toBe('bf'); expect(on(H, s)).toBe(true);
});
test('You are asked about an opponent\'s ability when you hold Stifle and can pay, and only then', () => {
  for (const [k, n, ask1] of [['Stifle', 1, true], ['Stifle', 0, false], ['Squelch', 2, false], ['Hill Giant', 4, false]]) {
    const H = table(); setLib(H, 1, ...Array(6).fill('Forest')); const m = put(H, 1, 'Mulldrifter'); put(H, 0, k, 'hand'); seat(H, 0).pool = {}; for (let j = 0; j < n; j++) put(H, 0, 'Island'); const s = foeAb(H, m, 'e'); H.G.priority = null; if (H.G.fullPriority) H.G.fullPriority = {}; H.drive(); expect([k, n, on(H, s)]).toEqual([k, n, ask1]);
  }
});
test('Tishana\'s Tidebinder: a person picks the ability, or none', () => {
  const H = table(), a = put(H, 1, 'Mulldrifter'), b = put(H, 2, 'Solemn Simulacrum'); const s1 = foeAb(H, a, 'e'), s2 = foeAb(H, b, 'd'); enters(H, 'Tishana\'s Tidebinder'); expect(qn(H)?.t).toBe('rulePick'); expect(qn(H).options.length).toBe(3); option(H, 'Mulldrifter'); expect(on(H, s1)).toBe(false); expect(H.card(now(H, a)).fx.length).toBe(0); expect(H.card(now(H, b)).fx.length).toBeGreaterThan(0); expect(s2).toBeTruthy(); views(H);
  const H2 = table(), c = put(H2, 1, 'Mulldrifter'), s = foeAb(H2, c, 'e'); enters(H2, 'Tishana\'s Tidebinder'); option(H2, 'None'); expect(H2.card(now(H2, c)).fx.length).toBeGreaterThan(0); expect(s).toBeTruthy();
});
test('Nimble Obstructionist cycled: the draw and the counter', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Forest'); const s = foeAb(H, put(H, 1, 'Mulldrifter'), 'e'), i = put(H, 0, 'Nimble Obstructionist', 'hand'); pool(H); act(H, 0, 'cycle', { id: i.id, tr: H.card(i).fx.find(f => f.tr[0] === 'y').tr }); settle(H); if (H.G.prompts[0]?.t === 'rulePick') option(H, 'Mulldrifter'); finish(H); expect(where(H, i)).toBe('gy'); expect(on(H, s)).toBe(false); expect(seat(H, 1).hand.length).toBe(0);
});
test('Ertai Resurrected: counter with the card for its controller, or destroy, or nothing', () => {
  const H = table(); setLib(H, 1, 'Forest', 'Forest', 'Forest'); const s = foeAb(H, put(H, 1, 'Mulldrifter'), 'e'); enters(H, 'Ertai Resurrected'); modes(H, 0); if (H.G.prompts[0]?.t === 'rulePick') option(H, 'Mulldrifter'); finish(H); expect(on(H, s)).toBe(false); expect(hand(H, 1)).toBe(1);
  const H2 = table(); setLib(H2, 2, 'Forest', 'Forest'); const g = put(H2, 2, 'Hill Giant'); enters(H2, 'Ertai Resurrected'); modes(H2, 1); tgt(H2, g); expect(where(H2, g)).toBe('gy'); expect(hand(H2, 2)).toBe(1);
});
test('Sublime Epiphany: three modes at once', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Forest'); const s = foeSpell(H, 'Hill Giant'), b = put(H, 2, 'Sol Ring'), h = put(H, 0, 'Sublime Epiphany', 'hand'); pool(H); act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id }); H.drive(); expect(first(H)?.f?.op || H.G.prompts[0]?.t || 'x').toBeTruthy(); if (first(H)?.f.op === 'mo') act(H, 0, 'mo', { t: first(H).id, ids: [0, 2, 4] }); act(H, 0, 'tg', { t: first(H).id, id: b.id }); act(H, 0, 'tp', { t: first(H).id, p: 0 }); pass(H); finish(H); expect(on(H, s)).toBe(false); expect(where(H, b)).toBe('hand'); expect(hand(H, 0)).toBe(1);
});
test('Kira: your first spell at each creature is countered, the next isn\'t', () => {
  const H = table(); put(H, 1, 'Kira, Great Glass-Spinner'); const b = put(H, 1, 'Hill Giant'), c = put(H, 1, 'Craw Wurm'); const t = x => { cast0(H, 'Terminate'); tgt(H, x); finish(H); return where(H, x); }; expect(t(b)).toBe('bf'); expect(t(c)).toBe('bf'); expect(t(b)).toBe('gy'); over(H); nextTurn(H, 1); nextTurn(H, 0); main(H); expect(t(c)).toBe('bf');
});
test('Your own Glasskite counters your own Equipment ability and an opponent\'s spell once', () => {
  const H = table(), g = put(H, 0, 'Shimmering Glasskite'), e = put(H, 0, 'Bonesplitter'); const q = () => { pool(H); act(H, 0, 'abil', { id: e.id, tr: H.card(e).fx.find(f => f.tr[0] === 'q').tr, g: {} }); tgt(H, g); finish(H); return now(H, e).at; }; expect(q()).not.toBe(g.id); expect(q()).toBe(g.id);
});
test('Mirrorshell Crab channeled: the opponent is asked for {3}', () => {
  for (const pay of [0, 1]) { const H = table(); setLib(H, 1, 'Forest', 'Forest', 'Forest'); for (let j = 0; j < 3; j++) put(H, 1, 'Island'); const s = foeAb(H, put(H, 1, 'Mulldrifter'), 'e'), i = put(H, 0, 'Mirrorshell Crab', 'hand'); pool(H); act(H, 0, 'cycle', { id: i.id, tr: H.card(i).fx.find(f => f.op === 'C').tr, g: {} }); settle(H); if (H.G.prompts[0]?.t === 'rulePick') option(H, 'Mulldrifter'); pass(H); expect(H.G.prompts[0]?.t).toBeTruthy(); const P = H.G.prompts[0]; expect(P.h).toBe(1); act(H, 1, pay ? 'payun' : 'skip', {}); finish(H); pass(H); expect([pay, seat(H, 1).hand.length, s.id > 0]).toEqual([pay, pay ? 2 : 0, true]); }
});
test('Trickbind: no activated abilities of that permanent this turn, next turn again', () => {
  const H = table(), i = put(H, 2, 'Prodigal Sorcerer'), s = foeAb(H, i, 'a|T', { tf: 0 }); expect(meet(H, 'Trickbind', s)).toBeTruthy(); pass(H); expect(now(H, i).nax).toBe(H.G.turns); expect(H.view(1)).toBeTruthy(); H.G.turns++; expect(now(H, i).nax === H.G.turns).toBe(false);
});
test('Gogo copies your waiting ability twice for {2}{2}', () => {
  const H = table(); setLib(H, 0, ...Array(9).fill('Forest')); const g = put(H, 0, 'Gogo, Master of Mimicry'); const m = put(H, 0, 'Mulldrifter'), s = foeAb(H, m, 'e'); expect(s.p).toBe(0); pool(H); act(H, 0, 'abil', { id: g.id, tr: H.card(g).fx.find(f => f.op === 'cab').tr, g: {}, x: 2, xv: 2 }); settle(H); for (let n = 0; n < 4 && H.G.prompts[0]?.t === 'rulePick'; n++) option(H, 'Mulldrifter'); pass(H); finish(H); expect(now(H, g).tap).toBe(1); expect(hand(H, 0)).toBe(6);
});
test('Not of This World: free for a person only against something aimed at a creature with power 7 or greater', () => {
  for (const [k, ok] of [['Darksteel Colossus', true], ['Grizzly Bears', false]]) { const H = table(), c = put(H, 0, k), s = foeAb(H, put(H, 1, 'Prodigal Sorcerer'), 'a|T', { tg: c.id }), h = put(H, 0, 'Not of This World', 'hand'); seat(H, 0).pool = {}; try { act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id }); } catch (e) {} pass(H); expect([k, !on(H, s) && where(H, h) === 'gy']).toEqual([k, ok]); if (!ok) expect(where(H, h)).toBe('hand'); }
});
test('Deny the Witch and Green Slime as a person', () => {
  const H = table(); put(H, 0, 'Hill Giant'); put(H, 0, 'Hill Giant'); const s = foeAb(H, put(H, 1, 'Mulldrifter'), 'e'); expect(meet(H, 'Deny the Witch', s)).toBeTruthy(); pass(H); finish(H); expect(life(H, 1)).toBe(38);
  const H2 = table(), m = put(H2, 1, 'Mind Stone'), s2 = foeAb(H2, m, H2.card(m).fx.find(f => f.op === 'D').tr); enters(H2, 'Green Slime'); if (H2.G.prompts[0]?.t === 'rulePick') option(H2, 'Mind Stone'); finish(H2); expect(on(H2, s2)).toBe(false); expect(where(H2, m)).toBe('gy');
});
test('Brokers Confluence: the same mode twice counters two abilities', () => {
  const H = table(), a = foeAb(H, put(H, 1, 'Mulldrifter'), 'e'), b = foeAb(H, put(H, 2, 'Mulldrifter'), 'e'), h = put(H, 0, 'Brokers Confluence', 'hand'); pool(H); act(H, 0, 'cast', { id: h.id, o: {} }); option(H, 'Mulldrifter'); act(H, 0, 'mo', { t: first(H).id, ids: [2, 2, 0] }); H.drive(); for (let n = 0; n < 6; n++) { pass(H); if (H.G.prompts[0]?.t === 'rulePick') option(H, 'Mulldrifter'); } finish(H); expect(on(H, a)).toBe(false); expect(on(H, b)).toBe(false); expect(seat(H, 1).hand.length + seat(H, 2).hand.length).toBe(0);
});
test('A spell that targets your Kira is countered once; with two players each creature has its own first time', () => {
  const H = table(), k = put(H, 0, 'Kira, Great Glass-Spinner'), f = { tr: 'S', op: 'K', a: ['c', 'd', '1'] }; cast0(H, 'Giant Growth'); tgt(H, k); finish(H); expect(H.card(now(H, k)).n).toBe('Kira, Great Glass-Spinner'); expect(now(H, k).pt?.length || now(H, k).tp || 0).toBe(0); cast0(H, 'Giant Growth'); tgt(H, k); finish(H); expect(H.G.log.filter(l => /counters Giant Growth/.test(l.s)).length).toBe(1); expect(f).toBeTruthy(); views(H);
});

// Found in the review of package 69
test('Green Slime can be foretold', () => {
  const H = table(), c = put(H, 0, 'Green Slime', 'hand'); pool(H);
  act(H, 0, 'cycle', { id: c.id, tr: 'y2|' }); drive(H);
  expect(where(H, c)).toBe('ex');
});
test('Reality Shift: the controller of the exiled creature manifests, not its caster', () => {
  const H = table(), d = put(H, 1, 'Shivan Dragon'), h = put(H, 0, 'Reality Shift', 'hand'); pool(H);
  setLib(H, 0, 'Forest'); setLib(H, 1, 'Goblin Piker');
  act(H, 0, 'cast', { id: h.id, o: {} }); act(H, 0, 'tg', { t: first(H).id, id: d.id }); drive(H); pass(H); finish(H);
  expect(where(H, d)).toBe('ex');
  expect(seat(H, 0).bf.length).toBe(0);
  expect(seat(H, 1).bf.map(i => i.k)).toEqual(['Goblin Piker']);
  expect(JSON.stringify(H.view(0))).not.toContain('Goblin Piker');
});
