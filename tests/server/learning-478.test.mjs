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
// 478: searches. o answers the open questions in order; every question is checked to belong to seat s
const qn = H => H.G.prompts[0];
const says = (H, s, ...L) => { for (const n of L) { const P = qn(H); expect(P?.t).toBe('rulePick'); expect(P.h).toBe(s); const i = P.options.findIndex(o => o.startsWith(n)); if (i < 0) throw Error(`no ${n} in ${P.options} (${P.text || P.q || ''})`); act(H, s, 'rulePick', { seq: P.seq, pick: i }); finish(H); } };
const inZ = (H, s, z) => seat(H, s)[z].map(i => i.k);
const tapAb = (H, i, op, g = {}, x = {}) => { pool(H); const r = act(H, 0, 'abil', { id: i.id, tr: H.card(now(H, i)).fx.find(f => f.op === op && /^[aL]/.test(f.tr)).tr, g, ...x }); finish(H); return r; };
const swings = (H, L, d = 1) => { swing(H, L, d); finish(H); };
const exCard = (H, s, k) => seat(H, s).ex.find(i => i.k === k);
const castX = (H, i) => { const r = act(H, 0, 'cast', { id: i.id, o: {} }); finish(H); return r; };
const LANDS = ['Forest', 'Forest', 'Forest'];
test('Gem of Becoming: three searches, "No card" is allowed', () => {
  const H = table(), g1 = put(H, 0, 'Gem of Becoming'); setLib(H, 0, 'Island', 'Swamp', 'Mountain', ...LANDS); tapAb(H, g1, 'sch'); says(H, 0, 'Island', 'No card', 'Mountain'); expect(inZ(H, 0, 'hand')).toContain('Island'); expect(inZ(H, 0, 'hand')).not.toContain('Swamp'); expect(seat(H, 0).lib.length).toBe(4);
});
test('Bribery: you look through the library of an opponent, nobody else sees it', () => {
  const H = table(); setLib(H, 1, 'Shivan Dragon', 'Serra Angel', 'Counterspell', ...LANDS); play(H, 'Bribery', { U: 2, C: 3 }); tp(H, 1);
  expect(JSON.stringify(H.view(0).G || H.view(0))).toContain('Shivan Dragon'); for (const s of [1, 2, 3, -1]) expect(JSON.stringify(H.view(s))).not.toContain('Shivan Dragon');
  says(H, 0, 'Serra Angel'); const a = seat(H, 0).bf.find(i => i.k === 'Serra Angel'); expect(a.o).toBe(1); expect(log(H)).not.toContain('Counterspell'); expect(log(H)).not.toContain('Shivan');
});
test('Bribery aims only at opponents', () => { const H = table(); setLib(H, 0, 'Shivan Dragon'); play(H, 'Bribery', { U: 2, C: 3 }); answer(H, 'tp', { p: 0 }); finish(H); expect(inZ(H, 0, 'bf')).not.toContain('Shivan Dragon'); });
test('Scheming Symmetry: each finds their own card, in secret', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Shivan Dragon'); setLib(H, 2, 'Forest', 'Serra Angel'); play(H, 'Scheming Symmetry', { B: 1 }); pk(H, 'P0', 'P2'); says(H, 0, 'Shivan Dragon'); says(H, 2, 'Serra Angel'); expect(seat(H, 0).lib[0].k).toBe('Shivan Dragon'); expect(seat(H, 2).lib[0].k).toBe('Serra Angel'); expect(log(H)).not.toContain('Serra Angel'); expect(JSON.stringify(H.view(0))).not.toContain('Serra Angel'); views(H);
});
test('Gifts Ungiven: the target opponent chooses among what was found', () => {
  const H = table(); setLib(H, 0, 'Shivan Dragon', 'Serra Angel', 'Sol Ring', 'Counterspell', ...LANDS); play(H, 'Gifts Ungiven', { U: 1, C: 3 }); tp(H, 2); says(H, 0, 'Shivan Dragon', 'Serra Angel', 'Sol Ring', 'Counterspell'); says(H, 2, 'Sol Ring', 'Shivan Dragon'); expect(inZ(H, 0, 'hand').sort()).toEqual(['Counterspell', 'Serra Angel']); expect(inZ(H, 0, 'gy')).toContain('Sol Ring');
});
test('Gifts Ungiven: a name can be found once; two cards both go to the graveyard', () => {
  const H = table(); setLib(H, 0, 'Shivan Dragon', 'Shivan Dragon', 'Sol Ring'); play(H, 'Gifts Ungiven', { U: 1, C: 3 }); tp(H, 1); says(H, 0, 'Shivan Dragon'); expect(qn(H).options).not.toContain('Shivan Dragon'); says(H, 0, 'Sol Ring'); while (qn(H)) act(H, qn(H).h, 'rulePick', { seq: qn(H).seq, pick: 0 }), finish(H); expect(inZ(H, 0, 'gy').filter(k => k !== 'Gifts Ungiven').length).toBe(2); expect(inZ(H, 0, 'hand')).toEqual([]);
});
test('Intuition must find three', () => { const H = table(); setLib(H, 0, 'Shivan Dragon', 'Serra Angel', 'Sol Ring', 'Forest'); play(H, 'Intuition', { U: 1, C: 2 }); tp(H, 1); expect(qn(H).options).not.toContain('No card'); says(H, 0, 'Shivan Dragon', 'Serra Angel', 'Sol Ring'); says(H, 1, 'Sol Ring'); expect(inZ(H, 0, 'hand')).toEqual(['Sol Ring']); });
test('Weird Harvest asks each player; who says no keeps the library', () => {
  const H = table(); for (const s of [0, 1, 2, 3]) setLib(H, s, 'Hill Giant', 'Serra Angel', ...LANDS); play(H, 'Weird Harvest', { G: 2, C: 1 }, { x: 1, xv: 1 }, { x: 1, xv: 1 }); says(H, 0, 'Yes', 'Serra Angel'); says(H, 1, 'No'); says(H, 2, 'Yes', 'Hill Giant'); says(H, 3, 'Yes', 'No card'); expect([0, 1, 2, 3].map(s => seat(H, s).hand.length)).toEqual([1, 0, 1, 0]);
});
test('Caravan Vigil and Dina\'s Guidance: where to', () => {
  let H = table(); setLib(H, 0, 'Island', 'Forest'); const b = put(H, 0, 'Grizzly Bears'); H.G.died = H.G.died; seat(H, 0).diedT = H.G.turns; play(H, 'Dina\'s Guidance', { B: 1, G: 1, C: 1 }); expect(qn(H)?.options || []).not.toContain('Island');
  H = table(); setLib(H, 0, 'Shivan Dragon', 'Forest'); play(H, 'Dina\'s Guidance', { B: 1, G: 1, C: 1 }); says(H, 0, 'Shivan Dragon', 'to the graveyard'); expect(inZ(H, 0, 'gy')).toContain('Shivan Dragon');
});
test('Agency Outfitter: graveyard without looking at the library', () => {
  const H = table(); setLib(H, 0, 'Thinking Cap', ...LANDS); put(H, 0, 'Magnifying Glass', 'gy'); const n = seat(H, 0).lib.map(i => i.id).join(); play(H, 'Agency Outfitter', { U: 2, C: 4 }); says(H, 0, 'Yes', 'No', 'Magnifying Glass'); while (qn(H)) says(H, 0, qn(H).options.at(-1)); expect(inZ(H, 0, 'bf')).toContain('Magnifying Glass'); expect(inZ(H, 0, 'lib')).toContain('Thinking Cap'); expect(seat(H, 0).lib.map(i => i.id).join()).toBe(n);
});
test('Stonehewer Giant: you choose who gets the Equipment', () => { const H = table(), s = put(H, 0, 'Stonehewer Giant'), b = put(H, 0, 'Grizzly Bears'); setLib(H, 0, 'Bonesplitter', 'Forest'); tapAb(H, s, 'sch'); says(H, 0, 'Bonesplitter', 'Grizzly Bears'); expect(seat(H, 0).bf.find(i => i.k === 'Bonesplitter').at).toBe(b.id); });
test('Arachnus Spinner: the target is chosen first', () => {
  { const H = table(), s = put(H, 0, 'Arachnus Spinner'), x = put(H, 1, 'Hill Giant'); setLib(H, 0, 'Arachnus Web', 'Forest'); tapAb(H, s, 'p', { T: [s.id] }); if (!first(H)) throw Error('no target question ' + JSON.stringify(H.G.prompts)); answer(H, 'tg', { id: x.id }); finish(H); while (qn(H)) says(H, 0, qn(H).options.includes('Arachnus Web') ? 'Arachnus Web' : 'Yes'); expect(seat(H, 0).bf.find(i => i.k === 'Arachnus Web').at).toBe(x.id); }
});
test('Sovereigns of Lost Alara: on the attacker, no second question about the target', () => { const H = table(); put(H, 0, 'Sovereigns of Lost Alara'); const b = put(H, 0, 'Grizzly Bears'); setLib(H, 0, 'Rancor', 'Wild Growth'); swings(H, [b]); says(H, 0, 'Yes'); expect(qn(H).options).not.toContain('Wild Growth'); says(H, 0, 'Rancor'); expect(seat(H, 0).bf.find(i => i.k === 'Rancor').at).toBe(b.id); expect(first(H)).toBeFalsy(); });
test('Bitterheart Witch: the target player gets the Curse', () => { const H = table(), w = put(H, 0, 'Bitterheart Witch'); setLib(H, 0, 'Curse of Thirst', 'Forest'); play(H, 'Murder', { B: 2, C: 1 }); tgt(H, w); tp(H, 2); says(H, 0, 'Yes', 'Curse of Thirst'); expect(seat(H, 0).bf.find(i => i.k === 'Curse of Thirst').atp).toBe(2); });
test('Angel\'s Herald: three different creatures pay', () => {
  const H = table(), h = put(H, 0, 'Angel\'s Herald'), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Serra Angel'), c = put(H, 0, 'Air Elemental'), d = put(H, 0, 'Hill Giant'); setLib(H, 0, 'Empyrial Archangel'); tapAb(H, h, 'sch', { S: [a.id, b.id, c.id] }); says(H, 0, 'Empyrial Archangel'); expect([a, b, c, d, h].map(i => zone(H, i))).toEqual(['gy', 'gy', 'gy', 'bf', 'bf']);
  const K = table(), k = put(K, 0, 'Angel\'s Herald'); put(K, 0, 'Grizzly Bears'); put(K, 0, 'Hill Giant'); setLib(K, 0, 'Empyrial Archangel'); tapAb(K, k, 'sch'); expect(qn(K)).toBeFalsy(); expect(seat(K, 0).bf.length).toBe(3);
});
test('Yavimaya Dryad: under the control of the target player', () => { const H = table(); setLib(H, 0, 'Forest', 'Island'); play(H, 'Yavimaya Dryad', { G: 2, C: 1 }); tp(H, 2); says(H, 0, 'Yes'); expect(qn(H).options).not.toContain('Island'); says(H, 0, 'Forest'); const f = seat(H, 2).bf.find(i => i.k === 'Forest'); expect(f.o).toBe(0); expect(f.tap).toBeTruthy(); });
test('Praetor\'s Grasp: face down for everybody else', () => {
  const H = table(); setLib(H, 1, 'Shivan Dragon', 'Forest'); play(H, 'Praetor\'s Grasp', { B: 2, C: 1 }); tp(H, 1); says(H, 0, 'Shivan Dragon'); for (const s of [1, 2, 3, -1]) expect(JSON.stringify(H.view(s))).not.toContain('Shivan Dragon'); expect(JSON.stringify(H.view(0))).toContain('Shivan Dragon'); main(H); pool(H); castX(H, exCard(H, 1, 'Shivan Dragon')); expect(inZ(H, 0, 'bf')).toContain('Shivan Dragon');
});
test('Emergent Ultimatum: an opponent sends one back, you cast the others', () => {
  const H = table(); setLib(H, 0, 'Shivan Dragon', 'Serra Angel', 'Craw Wurm', 'Sol Ring', 'Nicol Bolas'); play(H, 'Emergent Ultimatum', { B: 2, G: 3, U: 2 }); expect(qn(H).options).not.toContain('Sol Ring'); expect(qn(H).options).not.toContain('Nicol Bolas'); says(H, 0, 'Shivan Dragon', 'Serra Angel', 'Craw Wurm'); if (qn(H).h === 0) says(H, 0, qn(H).options[0]); expect(qn(H).h).not.toBe(0); says(H, qn(H).h, 'Shivan Dragon'); for (let n = 0; n < 6 && qn(H); n++) act(H, 0, 'rulePick', { seq: qn(H).seq, pick: 0 }), finish(H); expect(inZ(H, 0, 'lib')).toContain('Shivan Dragon'); expect(inZ(H, 0, 'bf').sort()).toEqual(['Craw Wurm', 'Serra Angel']);
});
test('Opposition Agent: its player looks and takes', () => { const H = table(); put(H, 2, 'Opposition Agent'); setLib(H, 0, 'Shivan Dragon', 'Serra Angel'); play(H, 'Shared Summons', { G: 2, C: 3 }); expect(qn(H).h).toBe(2); says(H, 2, 'Shivan Dragon'); if (qn(H)) says(H, 2, 'Serra Angel'); expect(inZ(H, 0, 'hand')).toEqual([]); expect(inZ(H, 0, 'ex')).toContain('Shivan Dragon'); });
test('Disciple of Deceit: the mana value of what was discarded', () => { const H = table(), d = put(H, 0, 'Disciple of Deceit', 'bf', { tap: 1 }), a = put(H, 0, 'Hill Giant', 'hand'); setLib(H, 0, 'Serra Angel', 'Juggernaut', 'Craw Wurm', 'Gray Ogre'); Object.assign(H.G, { mine: 0, active: 3, step: 'cleanup', tasks: [{ t: 'turn', p: 0 }] }); finish(H); const t = first(H); expect(t).toBeTruthy(); act(H, 0, 'trpay', { t: t.id, g: { D: [a.id] } }); finish(H); expect(qn(H).options.sort()).toEqual(['Juggernaut', 'No card', 'Serra Angel'].filter(x => x !== 'Serra Angel').sort()); });
test('Deicide: graveyard, hand and library of its controller', () => { const H = table(), x = put(H, 1, 'Erebos, God of the Dead'); setLib(H, 1, 'Erebos, God of the Dead', 'Forest'); put(H, 1, 'Erebos, God of the Dead', 'gy'); play(H, 'Deicide', { W: 1, C: 1 }); tgt(H, x); while (qn(H)) says(H, 0, qn(H).options[0]); expect(inZ(H, 1, 'ex').length).toBeGreaterThanOrEqual(2); });
test('Borderland Explorer: only who discarded may search', () => { const H = table(); for (const s of [0, 1, 2, 3]) { setLib(H, s, 'Island', 'Forest'); put(H, s, 'Hill Giant', 'hand'); } play(H, 'Borderland Explorer', { G: 1, C: 1 }); for (let n = 0; n < 16 && (qn(H) || first(H)); n++) { const P = qn(H); if (!P) break; if (P.t === 'rulePick') act(H, P.h, 'rulePick', { seq: P.seq, pick: P.h === 1 && P.options[0] === 'Yes' ? 1 : 0 }); else act(H, P.h, 'picked', { ids: [seat(H, P.h).hand[0].id] }); finish(H); } expect([0, 1, 2, 3].map(s => inZ(H, s, 'hand').filter(k => k !== 'Hill Giant').length)).toEqual([1, 0, 1, 1]); });
test('Treasure Chest on a 20: a card that goes to the hand isn’t named, an artifact put onto the battlefield is', () => {
  const was = Math.random; Math.random = () => .999;
  try {
    for (const [k, shown] of [['Forest', false], ['Mox Ruby', true]]) {
      const H = table(), c = put(H, 0, 'Treasure Chest'); setLib(H, 0, 'Forest', 'Mox Ruby'); pool(H); activate(H, c, 'a4|s'); finish(H);
      says(H, 0, k); if (shown) says(H, 0, 'onto the battlefield');
      expect(inZ(H, 0, shown ? 'bf' : 'hand')).toContain(k);
      expect(log(H).includes(k)).toBe(shown);
    }
  } finally { Math.random = was; }
});
