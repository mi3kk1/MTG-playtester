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
test('an attack a rule forbids is not declared', () => {
  const H = table(), o = put(H, 0, 'Goblin Goon'), a = put(H, 0, 'Hill Giant'); put(H, 1, 'Grizzly Bears'); put(H, 1, 'Grizzly Bears'); put(H, 1, 'Grizzly Bears'); swing(H, [o, a]); expect(attacks(H, o)).toBe(false); expect(attacks(H, a)).toBe(true);
});
test('the same creature attacks a player with fewer creatures', () => {
  const H = table(), o = put(H, 0, 'Goblin Goon'); put(H, 1, 'Grizzly Bears'); put(H, 1, 'Grizzly Bears'); swing(H, [o], 2); expect(attacks(H, o)).toBe(true);
});
test('a sacrifice for an attack: you choose the land', () => {
  const H = table(), d = put(H, 0, 'Exalted Dragon'), f = put(H, 0, 'Forest'), i = put(H, 0, 'Island'); swing(H, [d]); option(H, 'Island'); expect(where(H, i)).toBe('gy'); expect(where(H, f)).toBe('bf'); expect(attacks(H, d)).toBe(true);
});
test('nothing to pay with: no attack, and nothing is lost', () => {
  const H = table(), d = put(H, 0, 'Exalted Dragon'), b = put(H, 0, 'Hill Giant'); swing(H, [d, b]); expect(attacks(H, d)).toBe(false); expect(attacks(H, b)).toBe(true); expect(where(H, b)).toBe('bf');
});
test('Floodtide Serpent: the enchantment goes back once', () => {
  const H = table(), d = put(H, 0, 'Floodtide Serpent'), e = put(H, 0, 'Glorious Anthem'), g = put(H, 0, 'Oblivion Ring'); swing(H, [d]); option(H, 'Glorious Anthem'); expect(where(H, e)).toBe('hand'); expect(where(H, g)).toBe('bf'); expect(attacks(H, d)).toBe(true);
});
test('Walking Bulwark: your choice, also one that just came', () => {
  const H = table(), w = put(H, 0, 'Walking Bulwark'), z = put(H, 0, 'Wall of Omens', 'bf', { sick: 1 }); pool(H); activate(H, w, 'a2|'); finish(H); if (first(H)) tgt(H, z); swing(H, [z]); expect(attacks(H, z)).toBe(true);
});
test('High Alert: the wall deals four', () => {
  const H = table(), w = put(H, 0, 'Wall of Omens'); put(H, 0, 'High Alert'); hit(H, w); expect(life(H, 1)).toBe(36);
});
// 450
test('Orim\'s Chant: the kicker stops the attack, without it only the spells', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), c = put(H, 0, 'Orim\'s Chant', 'hand'); pool(H); act(H, 0, 'cast', { id: c.id, o: { kick: 1 } }); finish(H); if (first(H)) tp(H, 1); finish(H); swing(H, [a]); expect(attacks(H, a)).toBe(false);
});
test('Mark for Death: target, then the others of that player', () => {
  const H = table(), a = put(H, 1, 'Shivan Dragon', 'bf', { tap: 1 }), b = put(H, 1, 'Hill Giant'), c = put(H, 2, 'Hill Giant'); play(H, 'Mark for Death', { R: 1, C: 3 }); tgt(H, a); expect(!!now(H, a).tap).toBe(false); expect(kw(H, a, 'l')).toBe(true); expect(kw(H, b, 'j')).toBe(true); expect(kw(H, c, 'j')).toBe(false);
});
test('Mark for Death is not for your own or a hexproof creature', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 1, 'Hill Giant', 'bf', { ct: { X: 1 } }), c = put(H, 1, 'Grizzly Bears'); play(H, 'Mark for Death', { R: 1, C: 3 }); if (first(H)) { tgt(H, a); } if (first(H)) tgt(H, b); expect(kw(H, a, 'l')).toBe(false); expect(kw(H, b, 'l')).toBe(false); if (first(H)) tgt(H, c); expect(kw(H, c, 'l')).toBe(true);
});
test('Ghostform: two, one or none', () => {
  const H = table(), L = many(H, 3, 'Hill Giant'); play(H, 'Ghostform', { U: 1, C: 1 }); pk(H, L[0], L[2]); expect(L.map(i => kw(H, i, '0'))).toEqual([true, false, true]);
  const J = table(), M = many(J, 2, 'Hill Giant'); play(J, 'Ghostform', { U: 1, C: 1 }); pk(J); expect(M.some(i => kw(J, i, '0'))).toBe(false); expect(first(J)).toBeUndefined();
});
test('Alluring Siren: that creature has to attack you', () => {
  const H = table(), s = put(H, 0, 'Alluring Siren'), a = put(H, 1, 'Hill Giant'); activate(H, s, 'a|T'); finish(H); if (first(H)) tgt(H, a); expect(now(H, a).mst.d).toBe(0);
});
test('Impetuous Devils: a blocker of the attacked player, or none', () => {
  const H = table(), d = put(H, 0, 'Impetuous Devils'), a = put(H, 1, 'Hill Giant'), b = put(H, 2, 'Hill Giant'); swing(H, [d]); if (H.G.stack.length || first(H)) finish(H); pk(H, a); expect(now(H, a).mbk?.id).toBe(d.id); expect(now(H, b).mbk).toBeUndefined();
  const J = table(), e = put(J, 0, 'Impetuous Devils'), c = put(J, 1, 'Hill Giant'); swing(J, [e]); if (J.G.stack.length || first(J)) finish(J); pk(J); expect(now(J, c).mbk).toBeUndefined(); expect(first(J)).toBeUndefined();
});
test('Goblin War Cry: that player chooses who can still block', () => {
  const H = table(), a = put(H, 1, 'Shivan Dragon'), b = put(H, 1, 'Hill Giant'), c = put(H, 2, 'Hill Giant'); play(H, 'Goblin War Cry', { R: 1, C: 2 }); if (first(H)) tp(H, 1); expect(H.G.prompts[0].h).toBe(1); const P = H.G.prompts[0]; act(H, 1, 'rulePick', { seq: P.seq, pick: P.options.findIndex(o => o.startsWith('Hill Giant')) }); finish(H); expect(kw(H, a, 'j')).toBe(true); expect(kw(H, b, 'j')).toBe(false); expect(kw(H, c, 'j')).toBe(false);
});
test('nothing to target: the spell stays in hand or does nothing', () => {
  const H = table(); play(H, 'Mark for Death', { R: 1, C: 3 }); expect(H.G.prompts.length).toBe(0);
});
test('a target that is gone: the others can still block', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'); play(H, 'Mark for Death', { R: 1, C: 3 }); const t = first(H); act(H, 0, 'tg', { t: t.id, id: a.id }); if (H.G.stack.length) { seat(H, 1).bf = seat(H, 1).bf.filter(i => i.id !== a.id); finish(H); expect(kw(H, b, 'j')).toBe(false); }
});
// 455
test('Havoc Eater: one or none for each opponent', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'), c = put(H, 2, 'Shivan Dragon'), h = play(H, 'Havoc Eater', { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 }); pk(H, b, c); expect(now(H, h).p1).toBe(7); expect(now(H, a).gd).toBeUndefined(); expect(now(H, c).gd).toEqual([0]);
  const J = table(), d = put(J, 1, 'Hill Giant'), k = play(J, 'Havoc Eater', { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 }); pk(J); expect(now(J, k).p1 || 0).toBe(0); expect(now(J, d).gd).toBeUndefined();
});
test('Havoc Eater: two of the same opponent are refused', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 1, 'Grizzly Bears'); const h = play(H, 'Havoc Eater', { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 }); pk(H, a, b); const n = [a, b].filter(i => now(H, i).gd?.length).length; expect(n).toBeLessThan(2);
});
test('the card text names the new rules', () => {
  const H = table(); for (const k of ['Goblin Goon', 'Exalted Dragon', 'Mark for Death', 'Havoc Eater', 'High Alert']) expect(H.card(put(H, 0, k)).fx.length).toBeGreaterThan(0);
});
const fight = (H, L) => { Object.assign(H.G, { at: 1 }); const r = act(H, 0, 'atk', { A: L.map(([i, def = 1]) => ({ id: i.id, def })) }); drive(H); return r; };
test('Intimidation Bolt: the damaged creature may still attack, the others may not', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Hill Giant', 'bf', { p1: 2 }), [, s] = cast(H, 'Intimidation Bolt'); settle(H);
  if (first(H)) answer(H, 'tg', { id: b.id, tid: b.id });
  expect(s).toBeTruthy(); const t = [now(H, a), now(H, b)]; expect(t.map(x => x.dmg || 0)).toEqual([0, 3]);
  fight(H, [[t[0]], [t[1]]]); expect(now(H, a).tap).toBeUndefined(); expect(now(H, b).tap).toBe(1);
});
test('Oppressive Rays: activated abilities cost {3} more', () => {
  for (const [mana, paid] of [[2, false], [3, true]]) {
    const H = table(), a = put(H, 0, 'Prodigal Sorcerer'); H.G.at = 1; put(H, 1, 'Oppressive Rays', 'bf', { at: a.id }); pool0(H, { U: mana });
    act(H, 0, 'abil', { id: a.id, tr: 'a|T', g: {} }); expect(!!now(H, a).tap).toBe(paid); expect(seat(H).pool.U).toBe(paid ? 0 : 2);
  }
});
test('keywords of the text are not lost with a rule written by hand', () => {
  const H = table();
  for (const [n, k] of [['Chained Throatseeker', 'n'], ['Kulrath Knight', 'o'], ['Ma Chao, Western Warrior', '6'], ['Dauthi Voidwalker', '5'], ['Soltari Guerrillas', '5'], ['Inkwell Leviathan', '9'], ['Marjhan', 'e'], ['Sightless Brawler', 'J']]) expect([n, H.card(put(H, 0, n)).kw.includes(k)]).toEqual([n, true]);
});
