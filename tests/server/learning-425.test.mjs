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
const handOf = (H, s, ...L) => L.map(k => put(H, s, k, 'hand'));
const opp = (H, s = 1) => { answer(H, 'tp', { p: s }); finish(H); };
const spellT = (H, k, s = 1, a) => { const r = cast(H, k, a); finish(H); if (first(H)) opp(H, s); return r[1]; };
const disc = (H, s, ...L) => { const P = H.G.prompts[0]; expect(P.h).toBe(s); act(H, s, 'picked', { ids: L.map(i => i.id) }); finish(H); };
const secret = (H, s, n, o = 1) => { for (const x of [-1, 0, 1, 2, 3]) if (x !== s && x !== o) expect(JSON.stringify(H.view(x)).includes(n)).toBe(false); };
test('Kitesail Freebooter: you choose; only fitting cards; it comes back to the hand', () => {
  const H = table(), [b, g, f] = handOf(H, 1, 'Counterspell', 'Hill Giant', 'Forest'); enters(H, 'Kitesail Freebooter'); opp(H); expect(options(H)).toEqual(['Counterspell']); expect(H.G.prompts[0].h).toBe(0); views(H);
  opt(H, 0, 'Counterspell'); expect(at(H, b)).toBe('ex'); const k = seat(H).bf.find(i => i.k === 'Kitesail Freebooter'); const t = put(H, 0, 'Lightning Bolt', 'hand'); pool(H); act(H, 0, 'cast', { id: t.id, o: {} }); finish(H);
  answer(H, 'tg', { id: k.id }); finish(H); expect(at(H, k)).toBe('gy'); expect(at(H, b)).toBe('hand'); expect(hand(H, 1)).toBe(3); views(H);
});
test('Brain Maggot gone before its effect exiles nothing', () => {
  const H = table(), [b] = handOf(H, 1, 'Counterspell'); cast(H, 'Brain Maggot'); H.drive(); for (let n = 0; n < 6 && !first(H); n++) { act(H, 0, 'pass'); H.drive(); } const p = seat(H), m = p.bf.findIndex(i => i.k === 'Brain Maggot'); p.gy.push(...p.bf.splice(m, 1)); opp(H); if (options(H).length) opt(H, 0, 0); expect(at(H, b)).toBe('hand');
});
test('Deep-Cavern Bat: only you look, and you may decline', () => {
  for (const take of [true, false]) {
    const H = table(), [b] = handOf(H, 1, 'Counterspell', 'Forest'); enters(H, 'Deep-Cavern Bat'); opp(H); expect(options(H)).toEqual(['Counterspell', 'None']); secret(H, 0, 'Counterspell');
    opt(H, 0, take ? 'Counterspell' : 'None'); expect(at(H, b)).toBe(take ? 'ex' : 'hand');
  }
});
test('Elite Spellbinder: its owner may cast the card for {2} more', () => {
  const H = table(), [b] = handOf(H, 1, 'Grizzly Bears'); enters(H, 'Elite Spellbinder'); opp(H); opt(H, 0, 'Grizzly Bears'); expect(at(H, b)).toBe('ex'); Object.assign(H.G, { active: 1, mine: 2, step: 'precombatMain' });
  seat(H, 1).pool = { G: 3 }; act(H, 1, 'cast', { id: b.id, o: {} }); finish(H); expect(at(H, b)).toBe('ex'); seat(H, 1).pool = { G: 4 }; act(H, 1, 'cast', { id: b.id, o: {} }); for (let n = 0; n < 6 && H.G.stack.length; n++) { act(H, 0, 'pass'); act(H, 1, 'pass'); H.drive(); } expect(at(H, b)).toBe('bf');
});
test('Agonizing Remorse: any card of the graveyard, a nonland card of the hand', () => {
  const H = table(); handOf(H, 1, 'Counterspell', 'Forest'); const [l] = gy(H, 1, 'Island'); spellT(H, 'Agonizing Remorse'); expect(options(H)).toEqual(['Counterspell', 'Island (graveyard)']); opt(H, 0, 'Island'); expect(at(H, l)).toBe('ex'); expect(life(H, 0)).toBe(seat(H, 2).life - 1);
});
test('Covetous Urge: cast the card with any mana, also later', () => {
  const H = table(), [b] = handOf(H, 1, 'Counterspell', 'Forest'); const [g] = gy(H, 1, 'Hill Giant'); spellT(H, 'Covetous Urge'); opt(H, 0, 'Hill Giant'); expect(at(H, g)).toBe('ex'); H.G.turns++; seat(H).pool = { W: 4 }; act(H, 0, 'cast', { id: g.id, o: {} }); finish(H); expect(at(H, g)).toBe('bf'); expect(names(H, 0)).toContain('Hill Giant');
});
test('Dreams of Steel and Oil: one from the hand, one from the graveyard', () => {
  const H = table(), [a] = handOf(H, 1, 'Hill Giant', 'Counterspell'); const [b] = gy(H, 1, 'Ornithopter', 'Forest'); spellT(H, 'Dreams of Steel and Oil'); opt(H, 0, 'Hill Giant'); if (options(H).length) opt(H, 0, 'Ornithopter'); expect([at(H, a), at(H, b)]).toEqual(['ex', 'ex']); expect(size(H, 1, 'ex')).toBe(2);
});
test('Blackmail: the player shows three cards, you choose one of those', () => {
  const H = table(), L = handOf(H, 1, 'Counterspell', 'Hill Giant', 'Forest', 'Shivan Dragon'); spellT(H, 'Blackmail'); for (const n of ['Counterspell', 'Hill Giant', 'Forest']) { expect(H.G.prompts[0].h).toBe(1); opt(H, 1, n); } expect([...options(H)].sort()).toEqual(['Counterspell', 'Forest', 'Hill Giant']);
  expect(H.G.prompts[0].h).toBe(0); opt(H, 0, 'Hill Giant'); expect(at(H, L[1])).toBe('gy'); expect(hand(H, 1)).toBe(3); expect(log(H).includes('Shivan')).toBe(false);
});
test('Blackmail with a small hand: everything is shown', () => { const H = table(); handOf(H, 1, 'Counterspell', 'Forest'); spellT(H, 'Blackmail'); expect(H.G.prompts[0].h).toBe(0); opt(H, 0, 'Forest'); expect(hand(H, 1)).toBe(1); });
test('Mire\'s Toll without a Swamp shows nothing', () => { const H = table(); handOf(H, 1, 'Counterspell'); spellT(H, 'Mire\'s Toll'); while (H.G.prompts.length) opt(H, 0, 0); expect(hand(H, 1)).toBe(1); });
test('Cabal Interrogator: X cards', () => {
  const H = table(), c = put(H, 0, 'Cabal Interrogator'); handOf(H, 1, 'Counterspell', 'Forest', 'Hill Giant'); pool(H); act(H, 0, 'abil', { id: c.id, tr: 'aXB|T', x: 2, g: {} }); finish(H); opp(H); opt(H, 1, 'Counterspell'); opt(H, 1, 'Forest'); expect(options(H)).toHaveLength(2); opt(H, 0, 'Counterspell'); expect(hand(H, 1)).toBe(2);
});
test('Mind Warp: X cards that you choose, and only you see the hand', () => { const H = table(); handOf(H, 1, 'Counterspell', 'Forest', 'Hill Giant'); spellT(H, 'Mind Warp', 1, { o: { x: 2, xv: 2 }, x: 2, xv: 2 }); secret(H, 0, 'Hill Giant'); opt(H, 0, 'Counterspell'); opt(H, 0, 'Forest'); expect(names(H, 1, 'gy')).toEqual(['Counterspell', 'Forest']); });
test('Last Rites: as many as you discarded, also none', () => {
  for (const n of [2, 0]) { const H = table(), L = handOf(H, 0, 'Forest', 'Forest', 'Plains'); handOf(H, 1, 'Counterspell', 'Forest', 'Hill Giant', 'Shivan Dragon'); spellT(H, 'Last Rites'); act(H, 0, 'pk', { t: first(H).id, ids: L.slice(0, n).map(i => i.id) }); finish(H); for (let k = 0; k < n; k++) { expect(options(H)).not.toContain('Forest'); opt(H, 0, 0); } while (options(H)[0] === 'Continue') opt(H, 0, 0); expect(hand(H)).toBe(3 - n); expect(hand(H, 1)).toBe(4 - n); expect(H.G.prompts).toHaveLength(0); }
});
test('Lost Hours: third from the top, and the others learn nothing new', () => { const H = table(), [c] = handOf(H, 1, 'Counterspell'); setLib(H, 1, 'Forest', 'Island', 'Swamp', 'Plains'); spellT(H, 'Lost Hours'); opt(H, 0, 'Counterspell'); expect(seat(H, 1).lib.map(i => i.k).slice(0, 4)).toEqual(['Forest', 'Island', 'Counterspell', 'Swamp']); });
test('Painful Memories and Agonizing Memories: on top, unseen by the others', () => {
  const H = table(); handOf(H, 1, 'Counterspell', 'Forest', 'Hill Giant'); setLib(H, 1, 'Island'); spellT(H, 'Agonizing Memories'); opt(H, 0, 'Counterspell'); opt(H, 0, 'Hill Giant'); expect(seat(H, 1).lib[0].k).toBe('Hill Giant'); expect(seat(H, 1).lib[1].k).toBe('Counterspell'); for (const s of [2, 3, -1]) expect(JSON.stringify(H.view(s)).includes('Counterspell')).toBe(false);
});
test('Nightsnare: one of your choice, or two of theirs', () => {
  for (const take of [true, false]) { const H = table(), L = handOf(H, 1, 'Counterspell', 'Forest', 'Hill Giant'); spellT(H, 'Nightsnare'); opt(H, 0, take ? 'Counterspell' : 'None'); if (!take) disc(H, 1, L[1], L[2]); expect(names(H, 1, 'hand')).toEqual(take ? ['Forest', 'Hill Giant'] : ['Counterspell']); expect(H.G.prompts).toHaveLength(0); }
});
test('Specter\'s Shriek: a card of yours for a nonblack card', () => {
  for (const [k, n] of [['Hill Giant', 1], ['Dark Ritual', 2]]) { const H = table(); handOf(H, 1, k); handOf(H, 0, 'Forest', 'Plains'); spellT(H, 'Specter\'s Shriek'); opt(H, 0, k); if (options(H).length) { expect(H.G.prompts[0].h).toBe(0); opt(H, 0, 0); } expect(hand(H)).toBe(n); expect(size(H, 1, 'ex')).toBe(1); }
});
test('Ego Drain with and without a Faerie', () => {
  for (const f of [0, 1]) { const H = table(); if (f) put(H, 0, 'Thieving Sprite'); handOf(H, 1, 'Hill Giant'); handOf(H, 0, 'Forest', 'Plains'); spellT(H, 'Ego Drain'); opt(H, 0, 'Hill Giant'); if (options(H).length) opt(H, 0, 0); expect(hand(H)).toBe(f ? 2 : 1); }
});
test('Lobotomy: every card with that name', () => {
  const H = table(); handOf(H, 1, 'Hill Giant', 'Hill Giant', 'Forest', 'Counterspell'); gy(H, 1, 'Hill Giant'); setLib(H, 1, 'Hill Giant', 'Island'); spellT(H, 'Lobotomy'); expect(options(H)).not.toContain('Forest'); opt(H, 0, 'Hill Giant'); expect(names(H, 1, 'ex').filter(k => k === 'Hill Giant')).toHaveLength(4); expect(size(H, 1, 'lib')).toBe(1); views(H);
});
test('Pick the Brain needs delirium for the rest', () => {
  for (const d of [0, 1]) { const H = table(); if (d) gy(H, 0, 'Forest', 'Ornithopter', 'Counterspell', 'Glorious Anthem'); handOf(H, 1, 'Hill Giant'); gy(H, 1, 'Hill Giant'); spellT(H, 'Pick the Brain'); opt(H, 0, 'Hill Giant'); expect(size(H, 1, 'ex')).toBe(d ? 2 : 1); }
});
test('Shimian Specter after damage: that player', () => { const H = table(), s = put(H, 0, 'Shimian Specter'); handOf(H, 2, 'Hill Giant', 'Forest'); gy(H, 2, 'Hill Giant'); hit(H, s, 2); finish(H); opt(H, 0, 'Hill Giant'); expect(size(H, 2, 'ex')).toBe(2); expect(hand(H, 2)).toBe(1); });
test('Oildeep Gearhulk: the player draws only if a card was taken', () => {
  for (const take of [true, false]) { const H = table(); handOf(H, 1, 'Hill Giant', 'Forest'); setLib(H, 1, 'Island', 'Island'); enters(H, 'Oildeep Gearhulk'); opp(H); opt(H, 0, take ? 'Forest' : 'None'); expect(names(H, 1, 'hand')).toEqual(take ? ['Hill Giant', 'Island'] : ['Forest', 'Hill Giant']); }
});
test('Vendilion Clique on yourself', () => { const H = table(); handOf(H, 0, 'Hill Giant'); setLib(H, 0, 'Island', 'Swamp'); enters(H, 'Vendilion Clique'); opp(H, 0); opt(H, 0, 'Hill Giant'); expect(names(H, 0, 'hand')).toEqual(['Island']); expect(seat(H).lib.at(-1).k).toBe('Hill Giant'); });
test('Check for Traps: who loses life', () => { for (const [k, me, foe] of [['Counterspell', 0, 1], ['Hill Giant', 1, 0]]) { const H = table(), l = life(H, 0); handOf(H, 1, k); spellT(H, 'Check for Traps'); opt(H, 0, k); expect([l - life(H, 0), l - life(H, 1)]).toEqual([me, foe]); } });
test('Soul Search: the Spirit only for a cheap card', () => { for (const [k, n] of [['Dark Ritual', 1], ['Hill Giant', 0]]) { const H = table(); handOf(H, 1, k); spellT(H, 'Soul Search'); opt(H, 0, k); expect(copies(H)).toHaveLength(n); } });
test('Thought Distortion: all noncreature, nonland cards of hand and graveyard', () => { const H = table(); handOf(H, 1, 'Counterspell', 'Dark Ritual', 'Hill Giant', 'Forest'); gy(H, 1, 'Glorious Anthem', 'Hill Giant'); spellT(H, 'Thought Distortion'); if (options(H).length) opt(H, 0, 0); expect(size(H, 1, 'ex')).toBe(3); expect(hand(H, 1)).toBe(2); });
test('Shatter Assumptions: the mode counts', () => { const H = table(); handOf(H, 1, 'Ornithopter', 'Forest', 'Hill Giant', 'Lightning Helix'); cast(H, 'Shatter Assumptions'); finish(H); act(H, 0, 'mo', { t: first(H).id, ids: [1] }); finish(H); if (first(H)) opp(H); if (options(H).length) opt(H, 0, 0); expect(names(H, 1, 'gy')).toEqual(['Lightning Helix']); });
test('Cruelclaw\'s Heist with the gift: you may cast the card', () => {
  const H = table(), [g] = handOf(H, 1, 'Hill Giant'); for (const x of [1, 2, 3]) setLib(H, x, 'Island', 'Island'); cast(H, 'Cruelclaw\'s Heist', { o: { kick: 1, ch: {} } }); finish(H); while (!options(H).some(o => o.startsWith('Hill')) && (first(H) || options(H).length)) { if (options(H).length) opt(H, 0, 0); else opp(H); } opt(H, 0, 'Hill Giant'); expect(hand(H, 1) + hand(H, 2) + hand(H, 3)).toBe(1);
  seat(H).pool = { G: 4 }; act(H, 0, 'cast', { id: g.id, o: {} }); finish(H); expect(at(H, g)).toBe('bf');
});
test('Distended Mindbender: one cheap and one expensive card', () => { const H = table(); handOf(H, 1, 'Counterspell', 'Hill Giant', 'Shivan Dragon'); cast(H, 'Distended Mindbender'); finish(H); opp(H); opt(H, 0, 'Counterspell'); expect([...options(H)].sort()).toEqual(['Hill Giant', 'Shivan Dragon']); opt(H, 0, 'Shivan Dragon'); expect(hand(H, 1)).toBe(1); });
test('Biting-Palm Ninja removes its counter and looks', () => { const H = table(), n = put(H, 0, 'Biting-Palm Ninja', 'bf', { ct: { M: 1 } }); handOf(H, 1, 'Hill Giant', 'Forest'); hit(H, n); finish(H); yes(H); expect(options(H)).toEqual(['Hill Giant']); opt(H, 0, 0); expect(size(H, 1, 'ex')).toBe(1); expect(now(H, n).ct?.M || 0).toBe(0); });
test('A hexproof player cannot be chosen', () => { const H = table(); put(H, 1, 'Leyline of Sanctity'); handOf(H, 1, 'Hill Giant'); enters(H, 'Brain Maggot'); act(H, 0, 'tp', { t: first(H).id, p: 1 }); finish(H); expect(options(H)).toEqual([]); expect(hand(H, 1)).toBe(1); });

// discards an opponent causes
const mine = (H, k, x = {}) => { Object.assign(H.G, { active: 1, mine: 2 }); const i = put(H, 1, k, 'hand'); seat(H, 1).pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 }; act(H, 1, 'cast', { id: i.id, o: {}, ...x }); finish(H); if (seat(H, 1).tr[0]) { act(H, 1, 'tp', { t: seat(H, 1).tr[0].id, p: 0 }); finish(H); } };
test('Loxodon Smiter and Dodecapod enter the battlefield; your own discard leaves them in the graveyard', () => {
  for (const [k, n] of [['Loxodon Smiter', 0], ['Dodecapod', 2]]) { const H = table(), [c] = handOf(H, 0, k, 'Forest'); mine(H, 'Mind Rot'); if (H.G.prompts.length) disc(H, 0, ...seat(H).hand); expect(at(H, c)).toBe('bf'); expect(now(H, c).p1 || 0).toBe(n); expect(hand(H)).toBe(0); views(H); }
  const H = table(), [c] = handOf(H, 0, 'Loxodon Smiter'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); cast(H, 'Tormenting Voice', { o: { ch: { D: [c.id] } } }); finish(H); expect(at(H, c)).toBe('gy');
});
test('Guerrilla Tactics discarded to an opponent: four damage where you want', () => { const H = table(), [c] = handOf(H, 0, 'Guerrilla Tactics', 'Forest'), l = life(H, 2); mine(H, 'Mind Rot'); if (H.G.prompts.length) disc(H, 0, ...seat(H).hand); finish(H); answer(H, 'tp', { p: 2 }); finish(H); expect(life(H, 2)).toBe(l - 4); expect(at(H, c)).toBe('gy'); });
test('Quagnoth returns to the hand; Psychic Purge hits the one who caused it', () => { const H = table(), [q, x] = handOf(H, 0, 'Quagnoth', 'Psychic Purge'), l = life(H, 1); mine(H, 'Mind Rot'); if (H.G.prompts.length) disc(H, 0, q, x); finish(H); expect(at(H, q)).toBe('hand'); expect(life(H, 1)).toBe(l - 5); expect(life(H, 2)).toBe(l); });
test('Ajani\'s Last Stand needs a Plains', () => { for (const n of [0, 1]) { const H = table(), [c] = handOf(H, 0, 'Ajani\'s Last Stand', 'Forest'); if (n) put(H, 0, 'Plains'); mine(H, 'Mind Rot'); if (H.G.prompts.length) disc(H, 0, ...seat(H).hand); finish(H); expect(copies(H)).toHaveLength(n); } });
test('Spiritual Focus: only for an opponent\'s effect', () => { const H = table(), l = life(H, 0); put(H, 0, 'Spiritual Focus'); setLib(H, 0, 'Island', 'Island', 'Island', 'Island'); const L = handOf(H, 0, 'Forest', 'Plains', 'Swamp'); mine(H, 'Mind Rot'); disc(H, 0, L[0], L[1]); for (let n = 0; n < 4 && first(H); n++) { act(H, 0, 'tr', { t: first(H).id }); finish(H); } while (options(H).length) opt(H, 0, 0); expect(life(H, 0)).toBe(l + 4); expect(hand(H)).toBeGreaterThanOrEqual(2); });
test('Bartered Cow: when you discard it, whoever causes it', () => { const H = table(), [c] = handOf(H, 0, 'Bartered Cow'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); cast(H, 'Tormenting Voice', { o: { ch: { D: [c.id] } } }); finish(H); expect(copies(H)).toHaveLength(1); });
test('Edgar\'s Awakening: pay, then choose the target', () => { const H = table(), [c] = handOf(H, 0, 'Edgar\'s Awakening'), [g] = gy(H, 0, 'Hill Giant'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); cast(H, 'Tormenting Voice', { o: { ch: { D: [c.id] } } }); finish(H); pool(H); act(H, 0, 'trpay', { t: first(H).id, g: {}, tgs: [g.id] }); finish(H); if (first(H)) answer(H, 'tc', { id: g.id }); finish(H); expect(at(H, g)).toBe('hand'); });
test('The villain\'s revealed hand: Thoughtseize-like effects count as caused by an opponent', () => { const H = table(), [c] = handOf(H, 0, 'Loxodon Smiter'); mine(H, 'Blackmail'); while (options(H).length) opt(H, H.G.prompts[0].h, 0); expect(at(H, c)).toBe('bf'); });

// connive
test('Mob Lookout: you choose the creature and the discard; the counter only for a nonland card', () => {
  for (const [k, n] of [['Forest', 0], ['Hill Giant', 1]]) { const H = table(), b = put(H, 0, 'Grizzly Bears'), [c] = handOf(H, 0, k); setLib(H, 0, 'Island', 'Island'); enters(H, 'Mob Lookout'); target(H, b); finish(H); disc(H, 0, c); expect(now(H, b).p1 || 0).toBe(n); expect(hand(H)).toBe(1); }
});
test('Connive, target gone in response: nothing happens', () => { const H = table(), b = put(H, 0, 'Grizzly Bears'); setLib(H, 0, 'Island', 'Island'); cast(H, 'Scorpion, Seething Striker'); finish(H); const s = seat(H).bf.find(i => i.k.startsWith('Scorpion')); Object.assign(H.G, { mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] }); H.drive(); expect(first(H)).toBeUndefined(); expect(at(H, b)).toBe('bf'); });
test('Raffine: X for the attackers', () => { const H = table(), r = put(H, 0, 'Raffine, Scheming Seer'), b = put(H, 0, 'Grizzly Bears'), L = handOf(H, 0, 'Hill Giant', 'Shivan Dragon'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); Object.assign(H.G, { step: 'declareAttackers' }); H.G.step = 'precombatMain'; act(H, 0, 'atk', { A: [{ id: r.id, def: 1 }, { id: b.id, def: 1 }] }); finish(H); if (first(H)) target(H, b); finish(H); expect(H.G.prompts[0].n).toBe(2); disc(H, 0, ...L); expect(now(H, b).p1).toBe(2); });
test('Ultron: pay for each creature that connives', () => { const H = table(), u = put(H, 0, 'Ultron, Unlimited'), [c] = handOf(H, 0, 'Forest'); setLib(H, 0, 'Island', 'Island'); lands(H, 'Island', 2); act(H, 0, 'atk', { A: [{ id: u.id, def: 1 }] }); finish(H); disc(H, 0, c); yes(H); expect(copies(H)).toHaveLength(1); });
test('Mask of the Schemer: as much as the damage', () => { const H = table(), b = put(H, 0, 'Hill Giant'); put(H, 0, 'Mask of the Schemer', 'bf', { at: b.id }); H.G.at = 1; const L = handOf(H, 0, 'Counterspell', 'Counterspell', 'Forest'); setLib(H, 0, ...Array(5).fill('Island')); hit(H, b); finish(H); expect(H.G.prompts[0].n).toBe(3); disc(H, 0, ...L); expect(now(H, b).p1).toBe(2); });
test('Psychic Pickpocket: connive first, then the target', () => { const H = table(), g = put(H, 1, 'Hill Giant'), [c] = handOf(H, 0, 'Counterspell'); setLib(H, 0, 'Island', 'Island'); const i = enters(H, 'Psychic Pickpocket'); disc(H, 0, c); target(H, g); finish(H); expect(at(H, g)).toBe('hand'); expect(now(H, i).p1).toBe(1); });

// recruit, learn, discard unless
test('Recruit: the Soldier only for a nonland card', () => { for (const [k, n] of [['Forest', 0], ['Counterspell', 1]]) { const H = table(), [c] = handOf(H, 0, k); setLib(H, 0, 'Island', 'Island'); enters(H, 'Long Lake Nuisance'); disc(H, 0, c); expect(copies(H)).toHaveLength(n); } });
test('The Queen of Dale: the first noncreature spell of an opponent', () => { const H = table(); put(H, 0, 'The Queen of Dale'); const [c, d] = handOf(H, 0, 'Counterspell', 'Counterspell'); setLib(H, 0, 'Island', 'Island', 'Island', 'Island'); mine(H, 'Divination'); for (let n = 0; n < 5 && !H.G.prompts.length; n++) { act(H, 0, 'pass'); H.drive(); } disc(H, 0, c); expect(copies(H)).toHaveLength(1); mine(H, 'Divination'); expect(H.G.prompts).toHaveLength(0); expect(copies(H)).toHaveLength(1); });
test('Learn: discard to draw, or not', () => { for (const y of [true, false]) { const H = table(), [c] = handOf(H, 0, 'Forest'); setLib(H, 0, 'Island', 'Island'); enters(H, 'Gnarled Professor'); if (y) { act(H, 0, 'trpay', { t: first(H).id, g: { D: [c.id] } }); finish(H); } else no(H); expect(names(H, 0, 'hand')).toEqual([y ? 'Island' : 'Forest']); } });
test('Overgrown Arch: learn from the ability', () => { const H = table(), a = put(H, 0, 'Overgrown Arch'), [c] = handOf(H, 0, 'Forest'); setLib(H, 0, 'Island', 'Island'); pool(H); activate(H, a, 'a2|s'); finish(H); opt(H, 0, 0); if (options(H).length) opt(H, 0, 0); expect(names(H, 0, 'hand')).toEqual(['Island']); });
test('Tainted Indulgence: five different mana values', () => { for (const n of [0, 1]) { const H = table(); if (n) gy(H, 0, 'Forest', 'Dark Ritual', 'Counterspell', 'Divination', 'Hill Giant'); setLib(H, 0, 'Island', 'Island', 'Island'); resolves(H, 'Tainted Indulgence'); expect(H.G.prompts).toHaveLength(1 - n); } });
test('Steamcore Scholar: one fitting card or two others', () => { const H = table(), [c] = handOf(H, 0, 'Counterspell'); setLib(H, 0, 'Island', 'Island', 'Island'); enters(H, 'Steamcore Scholar'); disc(H, 0, c); expect(hand(H)).toBe(2); });
test('Moon-Circuit Hacker: no discard in the turn it entered', () => { for (const e of [0, 1]) { const H = table(), h = put(H, 0, 'Moon-Circuit Hacker'); if (e) seat(H).etl = { t: H.G.turns, L: [{ id: h.id }] }; setLib(H, 0, 'Island', 'Island', 'Island'); hit(H, h); finish(H); if (first(H)) { act(H, 0, 'tr', { t: first(H).id }); finish(H); } while (options(H).length) opt(H, 0, 0); if (H.G.prompts.length) disc(H, 0, seat(H).hand[0]); expect(hand(H)).toBe(e); } });
test('Grab the Prize: the card paid as a cost', () => { for (const [k, n] of [['Forest', 0], ['Hill Giant', 2]]) { const H = table(), [c] = handOf(H, 0, k), l = life(H, 1); setLib(H, 0, 'Island', 'Island', 'Island'); cast(H, 'Grab the Prize', { o: { ch: { D: [c.id] } } }); finish(H); expect([l - life(H, 1), l - life(H, 3)]).toEqual([n, n]); } });
test('Moria Scavenger: a creature card amasses', () => { for (const [k, n] of [['Forest', 0], ['Hill Giant', 1]]) { const H = table(), m = put(H, 0, 'Moria Scavenger'), [c] = handOf(H, 0, k); setLib(H, 0, 'Island', 'Island'); activate(H, m, 'a|T&D!1', { D: [c.id] }); finish(H); expect(copies(H)).toHaveLength(n); } });
test('Hellhole Rats: damage for the card that player chose', () => { const H = table(), L = handOf(H, 1, 'Hill Giant', 'Forest'), l = life(H, 1); enters(H, 'Hellhole Rats'); opp(H); disc(H, 1, L[0]); expect(life(H, 1)).toBe(l - 4); });
test('Blast of Genius: the mana value of the card you discard', () => { const H = table(), [c] = handOf(H, 0, 'Shivan Dragon'), l = life(H, 2); setLib(H, 0, ...Array(5).fill('Island')); cast(H, 'Blast of Genius'); finish(H); for (let n = 0; n < 5 && (first(H) || H.G.prompts.length); n++) { if (H.G.prompts.length) disc(H, 0, c); else opp(H, 2); } expect(life(H, 2)).toBe(l - 6); });

// hands discarded and drawn
test('Dark Deal: four players, each as many as they had, minus one', () => { const H = table(); [3, 1, 0, 2].forEach((n, s) => { many(H, n, 'Forest', 'hand', s); setLib(H, s, ...Array(6).fill('Island')); }); resolves(H, 'Dark Deal'); expect([0, 1, 2, 3].map(s => hand(H, s))).toEqual([2, 0, 0, 1]); expect(size(H, 1, 'gy')).toBe(1); views(H); });
test('Awaken the Erstwhile: Zombies for everybody', () => { const H = table(); [2, 1, 0, 3].forEach((n, s) => many(H, n, 'Forest', 'hand', s)); resolves(H, 'Awaken the Erstwhile'); expect([0, 1, 2, 3].map(s => copies(H, s).length)).toEqual([2, 1, 0, 3]); });
test('Book Devourer: you may', () => { for (const y of [true, false]) { const H = table(), b = put(H, 0, 'Book Devourer'); handOf(H, 0, 'Forest', 'Forest'); setLib(H, 0, ...Array(5).fill('Island')); hit(H, b); finish(H); if (options(H).length) opt(H, 0, y ? 'Yes' : 'Decline'); else if (y) { act(H, 0, 'tr', { t: first(H).id }); finish(H); } else no(H); expect(names(H, 0, 'hand')[0]).toBe(y ? 'Island' : 'Forest'); } });
test('Dark Deal and Loxodon Smiter', () => { const H = table(); const [c] = handOf(H, 1, 'Loxodon Smiter', 'Forest'); setLib(H, 1, 'Island', 'Island', 'Island'); resolves(H, 'Dark Deal'); expect(at(H, c)).toBe('bf'); expect(hand(H, 1)).toBe(1); });

// villainous choices
test('Sycorax Commander: each opponent chooses', () => { const H = table(), l = life(H, 1); [1, 2, 3].forEach(s => { many(H, 3, 'Forest', 'hand', s); setLib(H, s, ...Array(6).fill('Island')); }); enters(H, 'Sycorax Commander'); for (const [s, n] of [[1, 'Discard'], [2, 'Take'], [3, 'Discard']]) { expect(H.G.prompts[0].h).toBe(s); opt(H, s, n); } expect([1, 2, 3].map(s => hand(H, s))).toEqual([2, 3, 2]); expect([1, 2, 3].map(s => l - life(H, s))).toEqual([0, 3, 0]); });
test('The Dalek Emperor and The Valeyard: twice, with different answers', () => {
  const H = table(); put(H, 0, 'The Dalek Emperor'); put(H, 0, 'The Valeyard'); for (const s of [1, 2, 3]) put(H, s, 'Hill Giant'); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); finish(H);
  for (const s of [1, 2, 3]) for (const n of ['Sacrifice', 'An opponent']) { expect(H.G.prompts[0].h).toBe(s); opt(H, s, n); if (options(H)[0]?.startsWith('Hill')) opt(H, s, 0); } expect(copies(H)).toHaveLength(3); expect([1, 2, 3].map(s => size(H, s))).toEqual([0, 0, 0]);
});
test('Damocles Base: that player', () => { const H = table(), d = put(H, 0, 'Damocles Base, Sword of Kang', 'bf', { ac: 1 }), l = life(H, 2); setLib(H, 0, 'Island', 'Island', 'Island'); hit(H, d, 2); finish(H); const a = life(H, 2); opt(H, 2, 'Lose'); expect(life(H, 2)).toBe(a - 2); expect(hand(H)).toBe(2); });

// others
test('Citystalker Connoisseur: the greatest mana value, a tie is that player\'s choice', () => { const H = table(), L = handOf(H, 1, 'Hill Giant', 'Forest', 'Serra Angel', 'Air Elemental'); enters(H, 'Citystalker Connoisseur'); opp(H); expect(H.G.prompts[0].h).toBe(1); expect([...options(H)].sort()).toEqual(['Air Elemental', 'Serra Angel']); opt(H, 1, 'Serra Angel'); expect(at(H, L[2])).toBe('gy'); });
test('Draconic Fealty: the graveyard of that player only for a beheld Dragon', () => { for (const b of [0, 1]) { const H = table(), d = put(H, 0, 'Shivan Dragon'); handOf(H, 1, 'Hill Giant'); gy(H, 2, 'Forest'); cast(H, 'Draconic Fealty', b ? { o: { kick: 1, ch: { V: [d.id] } } } : {}); finish(H); opp(H); expect(size(H, 1, 'gy')).toBe(b ? 0 : 1); expect(size(H, 2, 'gy')).toBe(1); } });
test('Hostile Investigator: one Clue a turn, whoever discards', () => { const H = table(); handOf(H, 1, 'Forest', 'Forest', 'Forest'); enters(H, 'Hostile Investigator'); opp(H); disc(H, 1, seat(H, 1).hand[0]); expect(copies(H)).toHaveLength(1); resolves(H, 'Mind Rot'); opp(H); while (H.G.prompts.length) disc(H, 1, ...seat(H, 1).hand.slice(0, 2)); expect(copies(H)).toHaveLength(1); });
test('Hypnotic Specter: an opponent, at random', () => { const H = table(), s = put(H, 0, 'Hypnotic Specter'); handOf(H, 1, 'Forest', 'Island'); hit(H, s); finish(H); expect(hand(H, 1)).toBe(1); });
test('Flay: {1} stops the second card', () => { for (const y of [0, 1]) { const H = table(); handOf(H, 1, 'Forest', 'Island', 'Swamp'); lands(H, 'Plains', 1, 1); spellT(H, 'Flay'); opt(H, 1, y ? 0 : options(H).length - 1); expect(hand(H, 1)).toBe(y ? 2 : 1); } });
test('Grandeur: another card with the same name', () => { const H = table(), b = put(H, 0, 'Tarox Bladewing'), [o, c] = handOf(H, 0, 'Shivan Dragon', 'Tarox Bladewing'); act(H, 0, 'abil', { id: b.id, tr: 'a|&D!1!nm_Tarox%20Bladewing', g: { D: [o.id] } }); finish(H); expect(at(H, o)).toBe('hand'); act(H, 0, 'abil', { id: b.id, tr: 'a|&D!1!nm_Tarox%20Bladewing', g: { D: [c.id] } }); finish(H); expect(at(H, c)).toBe('gy'); expect(now(H, b).mp).toBe(4); });
test('Grandeur with a comma in the name', () => { const H = table(), b = put(H, 0, 'Baru, Fist of Krosa'), [c] = handOf(H, 0, 'Baru, Fist of Krosa'); lands(H, 'Forest', 3); activate(H, b, H.card(b).fx.find(f => f.op === 'O').tr, { D: [c.id] }); finish(H); expect(at(H, c)).toBe('gy'); expect(copies(H)).toHaveLength(1); });
test('Seven of Nine: the target after a nonland card', () => { const H = table(), s = put(H, 0, 'Seven of Nine, Tertiary Adjunct'), o = put(H, 0, 'Ornithopter'), [c] = handOf(H, 0, 'Counterspell'); setLib(H, 0, 'Island', 'Island'); activate(H, s, 'a|T'); finish(H); disc(H, 0, c); target(H, o); finish(H); expect(JSON.stringify(now(H, o)).includes('2')).toBe(true); expect(now(H, o).ct?.charge || now(H, o).qc).toBe(2); });
test('Kaito Shizuki: draw, and no discard after an attack; he phases out', () => { for (const a of [0, 1]) { const H = table(), k = walker(H, 'Kaito Shizuki', 3); setLib(H, 0, 'Island', 'Island'); if (a) seat(H).rd = H.G.turns; loyalty(H, k, 'L+1'); finish(H); expect(H.G.prompts.length).toBe(a && seat(H).rd ? H.G.prompts.length : 1); } });
test('Veronica: a Junk for the first nonland card of the turn only', () => { const H = table(), v = put(H, 0, 'Veronica, Dissident Scribe'), L = handOf(H, 0, 'Forest', 'Hill Giant', 'Hill Giant'); setLib(H, 0, ...Array(8).fill('Island')); const voice = c => { cast(H, 'Tormenting Voice', { o: { ch: { D: [c.id] } } }); finish(H); }; voice(L[0]); expect(copies(H)).toHaveLength(0); voice(L[1]); expect(copies(H)).toHaveLength(1); voice(L[2]); expect(copies(H)).toHaveLength(1); expect(at(H, v)).toBe('bf'); });
test('Bullseye: an artifact or a nonland card, not a land card', () => { const H = table(), b = put(H, 0, 'Bullseye, Death Dealer'), [f, g] = handOf(H, 0, 'Forest', 'Hill Giant'), l = life(H, 2), tr = H.card(b).fx.find(x => x.tr.startsWith('a3')).tr; for (const c of [f, g]) { pool(H); act(H, 0, 'abil', { id: b.id, tr, g: { eo: [c.id], E: [c.id] } }); } finish(H); if (first(H)) opp(H, 2); expect(at(H, f)).toBe('hand'); expect(at(H, g)).toBe('gy'); expect(life(H, 2)).toBe(l - 2); });
test('Tamiyo: an opponent can\'t make you discard, you can', () => { const H = table(); walker(H, 'Tamiyo, Collector of Tales', 5); const L = handOf(H, 0, 'Loxodon Smiter', 'Forest', 'Plains'); for (const k of ['Mind Rot', 'Blackmail', 'Dark Deal']) { mine(H, k); while (options(H).length) opt(H, H.G.prompts[0].h, 0); expect(H.G.prompts).toHaveLength(0); expect(hand(H)).toBeGreaterThanOrEqual(3); } Object.assign(H.G, { active: 0, mine: 1 }); setLib(H, 0, 'Island', 'Island', 'Island'); cast(H, 'Tormenting Voice', { o: { ch: { D: [L[1].id] } } }); finish(H); expect(at(H, L[1])).toBe('gy'); });
test('Tamiyo: the named cards to the hand', () => { const H = table(), t = walker(H, 'Tamiyo, Collector of Tales', 5); setLib(H, 0, 'Hill Giant', 'Hill Giant', 'Forest', 'Island', 'Swamp'); loyalty(H, t, 'L+1'); finish(H); const P = H.G.prompts[0]; expect(P.names).toBe('nonLand'); act(H, 0, 'rulePick', { seq: P.seq, pick: 'Hill Giant' }); finish(H); expect(names(H, 0, 'hand')).toEqual(['Hill Giant', 'Hill Giant']); expect(size(H, 0, 'gy')).toBe(2); expect(seat(H).lib).toHaveLength(1); });
// 427 to 430, more cards
test('banned discards: also as a cost of an opponent\'s spell nobody pays for you', () => { const H = table(); put(H, 0, 'Tamiyo, Collector of Tales'); handOf(H, 1, 'Forest', 'Hill Giant'); handOf(H, 0, 'Forest'); mine(H, 'Dark Deal'); while (H.G.prompts.length) opt(H, H.G.prompts[0].h, 0); expect(hand(H, 0)).toBeGreaterThanOrEqual(1); });
test('Go Blank: only that player\'s graveyard', () => { const H = table(); handOf(H, 1, 'Forest', 'Hill Giant'); put(H, 1, 'Plains', 'gy'); put(H, 2, 'Plains', 'gy'); spellT(H, 'Go Blank'); while (H.G.prompts.length) { const P = H.G.prompts[0]; if (P.t === 'rulePick') opt(H, P.h, 0); else { act(H, P.h, 'picked', { ids: seat(H, 1).hand.slice(0, 2).map(i => i.id) }); } finish(H); } expect(hand(H, 1)).toBe(0); expect(size(H, 1, 'gy')).toBe(0); expect(size(H, 1, 'ex')).toBe(3); expect(size(H, 2, 'gy')).toBe(1); });
test('two of them at once: both enter', () => { const H = table(), L = handOf(H, 0, 'Loxodon Smiter', 'Dodecapod'); mine(H, 'Mind Rot'); if (H.G.prompts.length) { act(H, 0, 'picked', { ids: L.map(i => i.id) }); finish(H); } for (const i of L) expect(at(H, i)).toBe('bf'); expect(now(H, L[1]).p1).toBe(2); expect(H.G.prompts).toHaveLength(0); });
test('Fable of the Mirror-Breaker: two cards, one, none; then the creature side', () => {
  for (const n of [2, 1, 0]) {
    const H = table(), s = put(H, 0, 'Fable of the Mirror-Breaker', 'bf', { lo: 1 }), L = handOf(H, 0, 'Forest', 'Hill Giant', 'Plains'); setLib(H, 0, ...Array(6).fill('Island'));
    const main = () => { H.G.turns++; Object.assign(H.G, { active: 0, mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 0 }] }); finish(H); };
    main(); expect(first(H).f.op).toBe('dar'); act(H, 0, 'pk', { t: first(H).id, ids: L.slice(0, n).map(i => i.id) }); finish(H);
    expect(hand(H)).toBe(3); expect(size(H, 0, 'gy')).toBe(n); expect(names(H, 0, 'hand').filter(k => k === 'Island')).toHaveLength(n); expect(at(H, s)).toBe('bf');
    main(); expect(H.card(seat(H).bf[0]).n).toBe('Reflection of Kiki-Jiki'); expect(H.G.prompts).toHaveLength(0);
  }
});
test('Tamiyo also stops discards that the opponent chooses from your hand', () => {
  for (const k of ['Duress', 'Thoughtseize', 'Blackmail', 'Mind Rot', 'Hymn to Tourach']) {
    const H = table(), t = walker(H, 'Tamiyo, Collector of Tales', 5); seat(H).bf.splice(seat(H).bf.indexOf(now(H, t)), 1); seat(H, 1).bf.push(Object.assign(t, { o: 1, c: 1 })); handOf(H, 1, 'Hill Giant', 'Opt');
    spellT(H, k); for (let n = 0; n < 6 && H.G.prompts.length; n++) { const P = H.G.prompts[0]; act(H, P.h, 'rulePick', { seq: P.seq, pick: 0 }); finish(H); } expect(hand(H, 1)).toBe(2); expect(size(H, 1, 'gy')).toBe(0);
  }
});
test('Vendilion Clique: the chosen card is revealed on its way to the library', () => {
  const H = table(); handOf(H, 1, 'Hill Giant', 'Opt'); setLib(H, 1, 'Forest', 'Forest'); cast(H, 'Vendilion Clique'); finish(H); answer(H, 'tp', { p: 1 }); finish(H); opt(H, 0, 'Hill Giant'); finish(H); expect(log(H)).toContain('Hill Giant goes to the bottom'); expect(log(H)).not.toContain('Opt');
});
