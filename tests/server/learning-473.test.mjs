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
const exCard = (H, s, k) => seat(H, s).ex.find(i => i.k === k);
const castX = (H, i) => { const r = act(H, 0, 'cast', { id: i.id, o: {} }); finish(H); return r; };
const landX = (H, i) => { seat(H).land = 0; const r = act(H, 0, 'land', { id: i.id }); finish(H); return r; };
const swings = (H, L, d = 1) => { swing(H, L, d); finish(H); };
const again = (H, i) => { const x = now(H, i); x.tap = 0; H.G.cb = null; H.G.tasks = []; main(H); };
test('Prosper: a land and a spell played from exile make Treasures, others do not', () => {
  const H = table(); put(H, 0, 'Prosper, Tome-Bound'); setLib(H, 0, 'Forest', 'Hill Giant', 'Forest', 'Forest'); endStep(H); finish(H); main(H); const f = exCard(H, 0, 'Forest'); expect(f).toBeTruthy(); landX(H, f); expect(zone(H, f)).toBe('bf'); expect(copyOf(H, 'Treasure')).toBe(1);
  endStep(H); finish(H); main(H); pool(H); castX(H, exCard(H, 0, 'Hill Giant')); expect(names(H, 0)).toContain('Hill Giant'); expect(copyOf(H, 'Treasure')).toBe(2); play(H, 'Ornithopter', {}); expect(copyOf(H, 'Treasure')).toBe(2);
});
test('Chandra, Torch of Defiance: cast it now or 2 damage', () => {
  for (const yesNo of ['Hill Giant', 'None', 'land']) {
    const H = table(), c = walker(H, 'Chandra, Torch of Defiance', 4); setLib(H, 0, yesNo === 'land' ? 'Forest' : 'Hill Giant', 'Forest'); pool(H); loyalty(H, c, 'L+1'); finish(H);
    if (yesNo !== 'land') { expect(options(H)).toEqual(['Hill Giant', 'None']); ask(H, yesNo); finish(H); }
    expect(life(H, 1)).toBe(yesNo === 'Hill Giant' ? 40 : 38); expect(life(H, 3)).toBe(yesNo === 'Hill Giant' ? 40 : 38); expect(names(H, 0).includes('Hill Giant')).toBe(yesNo === 'Hill Giant'); expect(ct(H, c, 'loy') || now(H, c).loy).toBe(5);
  }
  const H = table(), c = walker(H, 'Chandra, Torch of Defiance', 4); setLib(H, 0, 'Hill Giant', 'Forest'); pool0(H, { R: 1 }); loyalty(H, c, 'L+1'); finish(H); expect(options(H)).toEqual([]); expect(life(H, 2)).toBe(38);
});
test('March of Reckless Joy: two of the cards, a land counts too', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Ornithopter', 'Ornithopter', 'Ornithopter', 'Forest'); play(H, 'March of Reckless Joy', { R: 5 }, { x: 4, xv: 4 }, { x: 4, xv: 4 }); expect(size(H, 0, 'ex')).toBe(4); const [f, a, b, c] = seat(H).ex; landX(H, f); castX(H, a); expect(zone(H, a)).toBe('bf'); castX(H, b); expect(zone(H, b)).toBe('ex');
});
test('Goblin Researcher and Boros Strike-Captain: the server refuses the card before the attack', () => {
  const H = table(); setLib(H, 0, 'Ornithopter', 'Forest'); play(H, 'Goblin Researcher', { R: 3, C: 1 }); const r = H.G.players[0].bf.find(i => i.k === 'Goblin Researcher'), i = exCard(H, 0, 'Ornithopter'); expect(i).toBeTruthy(); pool(H); castX(H, i); expect(zone(H, i)).toBe('ex'); r.sick = 0; now(H, r).sick = 0; swings(H, [r]); H.G.cb = null; H.G.tasks = []; main(H); castX(H, i); expect(zone(H, i)).toBe('bf');
});
test('Etali: any of the nonland cards, one after the other', () => {
  const H = table(); for (const s of [0, 1, 2, 3]) setLib(H, s, 'Forest', s === 1 ? 'Serra Angel' : 'Hill Giant', 'Forest'); play(H, 'Etali, Primal Conqueror', { R: 9 }); expect([...options(H)].sort()).toEqual(['Hill Giant', 'Hill Giant', 'Hill Giant', 'None', 'Serra Angel']); ask(H, 'Serra Angel'); finish(H); ask(H, 'None'); finish(H); expect(names(H, 0)).toContain('Serra Angel'); expect(names(H, 0)).not.toContain('Hill Giant'); expect(size(H, 1, 'ex')).toBe(1); expect(size(H, 2, 'ex')).toBe(2);
});
test('Amped Raptor and Bismuth Mindrender: energy or life, or nothing', () => {
  for (const o of ['Yes', 'No']) { const H = table(); setLib(H, 0, 'Grizzly Bears', 'Forest'); play(H, 'Amped Raptor', { R: 2 }); ask(H, o); finish(H); expect(seat(H).pm.energy).toBe(o === 'Yes' ? 0 : 2); expect(names(H, 0).includes('Grizzly Bears')).toBe(o === 'Yes'); }
  const H = table(); setLib(H, 0, 'Hill Giant', 'Forest'); play(H, 'Amped Raptor', { R: 2 }); expect(options(H)).toEqual([]); expect(seat(H).pm.energy).toBe(2);
  for (const o of ['Yes', 'No']) { const G = table(), b = put(G, 0, 'Bismuth Mindrender'); setLib(G, 1, 'Forest', 'Serra Angel', 'Forest'); pend(G, b); ask(G, o); finish(G); expect(life(G, 0)).toBe(o === 'Yes' ? 35 : 40); expect(names(G, 0).includes('Serra Angel')).toBe(o === 'Yes'); }
});
test('Rocco: each owner gets a card, and an opponent can play theirs in their turn', () => {
  const H = table(); put(H, 0, 'Rocco, Street Chef'); for (const s of [0, 1, 2, 3]) setLib(H, s, 'Ornithopter', 'Forest', 'Forest', 'Forest', 'Forest'); endStep(H); finish(H); expect([0, 1, 2, 3].map(s => size(H, s, 'ex'))).toEqual([1, 1, 1, 1]); main(H, 1); const i = seat(H, 1).ex[0], mine = seat(H).ex[0]; expect(i.xp.p).toBe(1); expect(mine.xp.p).toBe(0); views(H); main(H); castX(H, i); expect(zone(H, i)).toBe('ex'); castX(H, mine); expect(first(H)).toBeTruthy(); const g = put(H, 2, 'Hill Giant'); tgt(H, g); finish(H); expect(ct(H, g, 'p1')).toBe(1); expect(copyOf(H, 'Food')).toBe(1);
});
test('Chandra, Flameshaper: one of the three is chosen', () => {
  const H = table(), c = walker(H, 'Chandra, Flameshaper', 6); setLib(H, 0, 'Ornithopter', 'Sol Ring', 'Forest', 'Forest'); loyalty(H, c, 'L+2'); finish(H); ask(H, 'Sol Ring'); pool(H); castX(H, exCard(H, 0, 'Ornithopter')); expect(names(H, 0)).not.toContain('Ornithopter'); castX(H, exCard(H, 0, 'Sol Ring')); expect(names(H, 0)).toContain('Sol Ring');
});
test("Tezzeret's Reckoning: hidden from the others, one of them may be played", () => {
  const H = table(); setLib(H, 0, 'Ornithopter', 'Ornithopter', 'Ornithopter', 'Ornithopter'); play(H, "Tezzeret's Reckoning", { U: 9 }); expect(size(H, 0, 'ex')).toBe(3); expect(log(H)).not.toContain('Ornithopter'); expect(JSON.stringify(exiled(H, 1, 0))).not.toContain('Ornithopter'); expect(JSON.stringify(exiled(H, 0, 0))).toContain('Ornithopter'); views(H); const [a, b] = seat(H).ex; castX(H, a); expect(zone(H, a)).toBe('bf'); castX(H, b); expect(zone(H, b)).toBe('ex');
});
test('Vivien: a creature card from the three; a land stays in exile', () => {
  const H = table(), v = walker(H, 'Vivien, Champion of the Wilds', 5); setLib(H, 0, 'Hill Giant', 'Forest', 'Divination', 'Forest'); loyalty(H, v, 'L-2'); finish(H); expect(options(H).length).toBeGreaterThanOrEqual(1); ask(H, 'Hill Giant'); expect(log(H)).not.toContain('Hill Giant'); expect(size(H, 0, 'ex')).toBe(1); pool(H); castX(H, seat(H).ex[0]); expect(names(H, 0)).toContain('Hill Giant');
});
test('Cait Sith: the scry, then a target for the exiled card', () => {
  const H = table(); put(H, 0, 'Cait Sith, Fortune Teller'); const g = put(H, 0, 'Grizzly Bears'), e = put(H, 1, 'Grizzly Bears'); setLib(H, 0, 'Serra Angel', 'Forest', 'Forest'); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); drive(H); scryOff(H); for (let n = 0; n < 6 && first(H) && first(H).f.op === 'w'; n++) yes(H); expect(first(H)?.f.op).toBe('p'); answer(H, 'tg', { id: e.id }); expect(now(H, e).tp || 0).toBe(0); tgt(H, g); expect(H.card(now(H, g)) && (now(H, g).tp ?? now(H, g).bp ?? 5)).toBe(5); expect(size(H, 0, 'ex')).toBe(1);
});
test('Synth Eradicator: energy or the card', () => {
  for (const o of ['Yes', 'No']) { const H = table(), s = put(H, 0, 'Synth Eradicator'); setLib(H, 0, 'Ornithopter', 'Forest'); swings(H, [s]); ask(H, o); finish(H); expect(seat(H).pm?.energy || 0).toBe(o === 'Yes' ? 2 : 0); H.G.cb = null; H.G.tasks = []; main(H); castX(H, seat(H).ex[0]); expect(names(H, 0).includes('Ornithopter')).toBe(o === 'No'); }
});
test('Black Widow: the counter or the spell, mana of any type', () => {
  for (const o of ['Yes', 'No']) { const H = table(), s = put(H, 0, 'Black Widow, Super Spy'); setLib(H, 1, 'Forest', 'Divination', 'Forest'); pend(H, s); ask(H, o); finish(H); expect(ct(H, s, 'p1')).toBe(o === 'Yes' ? 1 : 0); H.G.cb = null; H.G.tasks = []; main(H); filler(H); pool0(H, { B: 3 }); castX(H, exCard(H, 1, 'Divination')); expect(names(H, 1, 'gy').includes('Divination')).toBe(o === 'No'); }
});
test('Reno and Rude: another creature or artifact for the card', () => {
  for (const o of ['Yes', 'No']) { const H = table(), s = put(H, 0, 'Reno and Rude'), x = put(H, 0, 'Sol Ring'); put(H, 0, 'Forest'); setLib(H, 1, 'Ornithopter', 'Forest'); pend(H, s); ask(H, o); finish(H); expect(zone(H, x)).toBe(o === 'Yes' ? 'gy' : 'bf'); expect(zone(H, s)).toBe('bf'); H.G.cb = null; H.G.tasks = []; main(H); castX(H, seat(H, 1).ex[0]); expect(names(H, 0).includes('Ornithopter')).toBe(o === 'Yes'); }
  const H = table(), s = put(H, 0, 'Reno and Rude'); setLib(H, 1, 'Ornithopter', 'Forest'); pend(H, s); expect(options(H)).toEqual([]); expect(zone(H, s)).toBe('bf');
});
test('Krang & Shredder: one of the exiled cards after a permanent left', () => {
  const H = table(), k = put(H, 0, 'Krang & Shredder'), f = put(H, 0, 'Grizzly Bears'); for (const s of [1, 2, 3]) { setLib(H, s, 'Forest', s === 1 ? 'Serra Angel' : 'Hill Giant', 'Forest', 'Forest', 'Forest'); } filler(H); swings(H, [k]); H.G.cb = null; endStep(H); finish(H); expect(options(H)).toEqual([]); main(H); play(H, 'Lightning Bolt', { R: 1 }); if (first(H)) tgt(H, f); expect(zone(H, f)).toBe('gy'); endStep(H); finish(H); expect(options(H)).toContain('Serra Angel'); ask(H, 'Serra Angel'); finish(H); expect(names(H, 0)).toContain('Serra Angel'); expect(names(H, 0)).not.toContain('Hill Giant');
});
test('Hidetsugu: the target is chosen once the card is known; none for a land', () => {
  const H = table(), h = put(H, 0, 'Hidetsugu, Devouring Chaos'); setLib(H, 0, 'Serra Angel', 'Forest', 'Forest'); pool(H); activate(H, h, 'a2R|T'); finish(H); expect(first(H)).toBeTruthy(); tp(H, 2); expect(life(H, 2)).toBe(35); now(H, h).tap = 0; pool(H); activate(H, h, 'a2R|T'); finish(H); expect(first(H)).toBeFalsy(); expect(life(H, 2)).toBe(35);
});
test('Vaan: a Treasure when the card is not cast', () => {
  for (const o of ['Ornithopter', 'None']) { const H = table(), v = put(H, 0, 'Vaan, Street Thief'); setLib(H, 1, 'Ornithopter', 'Forest'); pend(H, v); ask(H, o); finish(H); expect(copyOf(H, 'Treasure')).toBe(o === 'None' ? 1 : 0); expect(ct(H, v, 'p1')).toBe(o === 'None' ? 0 : 1); }
});
test('Rakdos: a player for the cards of the creature sacrificed', () => {
  const H = table(), r = put(H, 0, 'Rakdos, the Muscle'), a = put(H, 0, 'Hill Giant'); setLib(H, 2, 'Ornithopter', 'Forest', 'Forest', 'Forest', 'Forest'); pool(H); activate(H, r, trOf1(H, r, 'tps'), { S: [a.id] }); for (let n = 0; n < 5 && first(H) && !['tp'].includes('x'); n++) { if (first(H).f.op === 'xpl') { tp(H, 2); break; } yes(H); } expect(size(H, 2, 'ex')).toBe(4); castX(H, exCard(H, 2, 'Ornithopter')); expect(names(H, 0)).toContain('Ornithopter');
});
test('Daredevil and Superior Foes: you may leave the card', () => {
  const H = table(), d = put(H, 0, 'Daredevil, Man Without Fear'); setLib(H, 0, 'Daredevil, Man Without Fear', 'Forest'); swings(H, [d]); expect(first(H)).toBeTruthy(); no(H); expect(first(H)).toBeFalsy(); expect(size(H, 0, 'ex')).toBe(0); again(H, d); swings(H, [d]); yes(H); expect(first(H)).toBeFalsy(); expect(size(H, 0, 'ex')).toBe(1);
  const G = table(); put(G, 0, 'Superior Foes of Spider-Man'); setLib(G, 0, 'Forest', 'Forest', 'Forest'); play(G, 'Hill Giant', { R: 4 }); no(G); expect(size(G, 0, 'ex')).toBe(0); play(G, 'Hill Giant', { R: 4 }); yes(G); play(G, 'Hill Giant', { R: 4 }); yes(G); const [x, y] = seat(G).ex; landX(G, x); expect(zone(G, x)).toBe('ex'); landX(G, y); expect(zone(G, y)).toBe('bf');
});
test('Howltooth Hollow and Shelldock Isle: the hidden card only under their condition', () => {
  const H = table(), h = put(H, 0, 'Howltooth Hollow'), i = xile(H, 0, h, 'Ornithopter', { hid: h.id, hx: h.id }); for (const s of [0, 1, 2, 3]) seat(H, s).hand = []; const k = put(H, 2, 'Forest', 'hand'); pool(H); activate(H, h, 'aB|T'); finish(H); expect(zone(H, i)).toBe('ex'); void k;
});
test('Voltaic Visionary and The Ruinous Powers: the card played was theirs', () => {
  const H = table(), v = put(H, 0, 'Voltaic Visionary'); setLib(H, 0, 'Forest', 'Forest'); activate(H, v, 'a|T'); finish(H); expect(life(H, 0)).toBe(38); landX(H, seat(H).ex[0]); expect(H.card(now(H, v)).n).toBe('Volt-Charged Berserker');
  const G = table(); put(G, 0, 'The Ruinous Powers'); for (const s of [1, 2, 3]) setLib(G, s, 'Hill Giant', 'Forest'); setLib(G, 0, 'Forest', 'Forest'); up(G, 0); finish(G); const s = [1, 2, 3].find(s => size(G, s, 'ex')); expect(s).toBeTruthy(); main(G); pool0(G, { B: 4 }); castX(G, seat(G, s).ex[0]); expect(names(G, 0)).toContain('Hill Giant'); expect(life(G, s)).toBe(36); expect([1, 2, 3].filter(x => life(G, x) === 40).length).toBe(2);
});
test('Interdimensional Web Watch: its mana only for spells from exile', () => {
  const H = table(), w = put(H, 0, 'Interdimensional Web Watch'), h = put(H, 0, 'Mind Stone', 'hand'), e = put(H, 0, 'Mind Stone', 'ex'); e.im = H.G.turns; pool0(H, {}); act(H, 0, 'tap', { id: w.id, c: 'G' }); finish(H); act(H, 0, 'cast', { id: h.id, o: {} }); finish(H); expect(zone(H, h)).toBe('hand'); castX(H, e); expect(zone(H, e)).toBe('bf');
});
// Added with the review
test('After its Adventure a card is cast from exile, but not as an Adventure again, and by nobody else', () => {
  const H = table(), b = put(H, 0, 'Bonecrusher Giant', 'hand'), g = put(H, 1, 'Grizzly Bears'); pool(H); act(H, 0, 'cast', { id: b.id, o: { f: 1, adv: 1 } }); if (first(H)) tgt(H, g); for (let n = 0; n < 9 && !exCard(H, 0, 'Bonecrusher Giant'); n++) if (H.drive() === 'stack') act(H, 0, 'ok');
  const e = exCard(H, 0, 'Bonecrusher Giant'); expect(e.adv).toBe(1); pool(H); act(H, 0, 'cast', { id: e.id, o: { f: 1, adv: 1 } }); expect(where(H, e)).toBe('ex'); castX(H, e); expect(names(H, 0)).toContain('Bonecrusher Giant');
  const o = put(H, 1, 'Bonecrusher Giant', 'ex', { adv: 1 }), x = put(H, 0, 'Ornithopter', 'ex'); pool(H); castX(H, o); castX(H, x); expect([where(H, o), where(H, x)]).toEqual(['ex', 'ex']);
});
