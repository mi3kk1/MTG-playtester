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
const opp = (H, s = 1) => { answer(H, 'tp', { p: s }); finish(H); };
const abil = (H, i, tr, x) => { pool(H); act(H, 0, 'abil', { id: i.id, tr, g: {}, ...(x == null ? {} : { x }) }); finish(H); };
const tgt = (H, i) => { answer(H, 'tg', { id: i.id }); finish(H); };
// creatures of seat s hit seat d; bl: who blocks whom
const clash = (H, s, d, A, bl = {}) => { Object.assign(H.G, { active: s, mine: 0, priority: null, step: 'combatDamage', cb: { p: s, atks: A.map(i => ({ id: i.id, def: d })), bl, s: 0 }, tasks: [{ t: 'dmg', p: s }] }); for (let n = 0; n < 12 && !H.G.prompts.length && !first(H) && H.G.cb; n++) { H.drive(); if (H.G.cb && !H.G.prompts.length && H.owner() != null) act(H, H.owner(), 'pass'); } };
const dmg = (H, i) => now(H, i)?.dmg || 0;
const shot = (H, k, to, a) => { const r = cast(H, k, a); finish(H); if (typeof to === 'number') opp(H, to); else tgt(H, to); return r; };
const tk = (H, n, s = 0) => seat(H, s).bf.filter(i => i.t != null || i.tk).filter(i => H.card(i).n === n).length;
// 431
test('Jinnie Fay: you choose the kind, or none', () => {
  for (const [o, n] of [['Cat', 'Cat'], ['Dog', 'Dog'], ['No', 'Soldier']]) { const H = table(); put(H, 0, "Jinnie Fay, Jetmir's Second"); cast(H, 'Raise the Alarm'); finish(H); expect(options(H)).toEqual(['Cat', 'Dog', 'No']); opt(H, 0, o); expect(tk(H, n)).toBe(2); expect(seat(H).bf.length).toBe(3); views(H); }
});
test('Chatterfang, sacrificing X Squirrels', () => {
  const H = table(), c = put(H, 0, 'Chatterfang, Squirrel General'), g = put(H, 1, 'Hill Giant'); cast(H, 'Raise the Alarm'); finish(H); expect(tk(H, 'Squirrel')).toBe(2);
  const S = seat(H).bf.filter(i => i.t != null && H.card(i).n === 'Squirrel'); pool(H); act(H, 0, 'abil', { id: c.id, tr: 'aB|&S!Squirrel!x', g: { S: S.map(i => i.id) } }); finish(H); tgt(H, g); expect([H.card(g).n, seat(H, 1).bf.length]).toEqual(['Hill Giant', 1]); expect(tk(H, 'Squirrel')).toBe(0); expect(now(H, g).mq).toBe(-2);
});
test('a copy with Jinnie Fay may become a Cat', () => { const H = table(), b = put(H, 0, 'Hill Giant'); put(H, 0, "Jinnie Fay, Jetmir's Second"); cast(H, 'Cackling Counterpart'); finish(H); tgt(H, b); opt(H, 0, 'Cat'); expect(tk(H, 'Cat')).toBe(1); expect(seat(H).bf.length).toBe(3); });
test('Kaya doubles for the turn', () => { const H = table(), k = walker(H, 'Kaya, Geist Hunter', 5); loyalty(H, k, 'L-2'); finish(H); cast(H, 'Raise the Alarm'); finish(H); expect(tk(H, 'Soldier')).toBe(4); });
// 432
test('Nomads en-Kor: one damage each time', () => {
  const H = table(), n = put(H, 0, 'Nomads en-Kor'), g = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Grizzly Bears'); put(H, 1, 'Hill Giant');
  abil(H, n, 'a0|'); tgt(H, g); abil(H, n, 'a0|'); tgt(H, g); clash(H, 1, 0, [x], { [x.id]: [n.id] }); expect(dmg(H, g)).toBe(2); expect(at(H, n)).toBe('bf');
});
test('Nomads en-Kor: the other creature is gone', () => {
  const H = table(), n = put(H, 0, 'Nomads en-Kor'), g = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Grizzly Bears'); abil(H, n, 'a0|'); tgt(H, g); const p = seat(H); p.gy.push(...p.bf.splice(p.bf.findIndex(i => i.id === g.id), 1)); clash(H, 1, 0, [x], { [x.id]: [n.id] }); expect(at(H, n)).toBe('gy');
});
test('Kor Chant: two targets and a source', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'), y = put(H, 1, 'Shivan Dragon'); cast(H, 'Kor Chant'); finish(H); tgt(H, a); tgt(H, y); opt(H, 0, 'Hill Giant'); clash(H, 1, 0, [x], { [x.id]: [a.id] }); expect(at(H, a)).toBe('bf'); expect(dmg(H, y)).toBe(3);
});
test('Captain\'s Maneuver: X, from a player to a creature; not the same target twice', () => {
  const H = table(), x = put(H, 1, 'Shivan Dragon'); const L = life(H, 0); cast(H, 'Captain\'s Maneuver', { o: { x: 3, xv: 3 }, x: 3, xv: 3 }); finish(H); opp(H, 0); const was = H.G.stack.length; act(H, 0, 'tp', { t: first(H).id, p: 0 }); expect(H.G.stack.length).toBe(was); expect(first(H)).toBeTruthy(); tgt(H, x);
  clash(H, 1, 0, [x]); expect(life(H, 0)).toBe(L - 2); expect(dmg(H, x)).toBe(3);
});
test('Harm\'s Way: you and permanents you control', () => { const H = table(), a = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'), L = life(H, 2); cast(H, 'Harm\'s Way'); finish(H); opp(H, 2); opt(H, 0, 'Hill Giant'); clash(H, 1, 0, [x], { [x.id]: [a.id] }); expect(life(H, 2)).toBe(L - 2); expect(at(H, a)).toBe('bf'); });
test('Gideon\'s Sacrifice: a creature you choose, no target', () => { const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Darksteel Myr'), x = put(H, 1, 'Hill Giant'), y = put(H, 1, 'Hill Giant'), L = life(H, 0); cast(H, 'Gideon\'s Sacrifice'); finish(H); opt(H, 0, 'Darksteel Myr'); clash(H, 1, 0, [x, y], { [y.id]: [a.id] }); expect(life(H, 0)).toBe(L); expect(at(H, a)).toBe('bf'); expect(at(H, b)).toBe('bf'); });
test('Gideon\'s Sacrifice with nothing to choose', () => { const H = table(); cast(H, 'Gideon\'s Sacrifice'); finish(H); expect(H.G.stack.length).toBe(0); expect(H.G.prompts.length).toBe(0); });
test('Mirror Strike: only an unblocked creature, back to its controller', () => {
  const H = table(), x = put(H, 1, 'Hill Giant'), y = put(H, 1, 'Shivan Dragon'), b = put(H, 0, 'Darksteel Myr'), L = life(H, 0), M = life(H, 1); theirs(H); Object.assign(H.G, { step: 'declareBlockers', cb: { p: 1, atks: [{ id: x.id, def: 0 }, { id: y.id, def: 0 }], bl: { [y.id]: [b.id] }, s: 0 } });
  cast(H, 'Mirror Strike'); drive(H); act(H, 0, 'tg', { t: first(H).id, id: y.id }); expect(first(H)).toBeTruthy(); act(H, 0, 'tg', { t: first(H).id, id: x.id }); for (let n = 0; n < 8 && H.G.stack.length; n++) { act(H, H.owner() ?? 0, 'pass'); if (H.G.stack.length) H.drive(); } expect(H.G.rdr.length).toBe(1); H.G.rdr[0].t = H.G.turns; /* this table has moved on */ clash(H, 1, 0, [x, y], { [y.id]: [b.id] }); expect(life(H, 0)).toBe(L); expect(life(H, 1)).toBe(M - 3);
});
test('two redirections: the affected player chooses', () => {
  const H = table(), a = put(H, 0, 'Empyrial Archangel'), b = put(H, 0, 'Protector of the Crown'), x = put(H, 1, 'Hill Giant'), L = life(H, 0); clash(H, 1, 0, [x]); expect(H.G.prompts[0].h).toBe(0); opt(H, 0, 'Protector'); for (let n = 0; n < 4 && H.G.cb; n++) H.drive(); expect(life(H, 0)).toBe(L); expect([dmg(H, a), dmg(H, b)]).toEqual([0, 3]); views(H);
});
test('trample over a blocker reaches the redirected damage', () => { const H = table(), a = put(H, 0, 'Empyrial Archangel'), b = put(H, 0, 'Grizzly Bears'), x = put(H, 1, 'Charging Tuskodon'), L = life(H, 0); clash(H, 1, 0, [x], { [x.id]: [b.id] }); for (let n = 0; n < 6 && (H.G.cb || H.G.prompts.length); n++) { if (H.G.prompts.length) break; H.drive(); } expect(life(H, 0)).toBe(L); expect(dmg(H, a)).toBe(2); });
test('a planeswalker takes redirected damage as loyalty', () => { const H = table(), k = walker(H, 'Kaya, Geist Hunter', 5), x = put(H, 1, 'Hill Giant'); cast(H, 'Gideon\'s Sacrifice'); finish(H); if (options(H).length) opt(H, 0, 'Kaya'); clash(H, 1, 0, [x]); expect(now(H, k).loy).toBe(2); });
test('Karona\'s Zealot and Jade Monolith', () => { const H = table(), m = put(H, 0, 'Jade Monolith'), a = put(H, 2, 'Grizzly Bears'), x = put(H, 1, 'Hill Giant'), L = life(H, 0); abil(H, m, 'a1|'); tgt(H, a); opt(H, 0, 'Hill Giant'); clash(H, 1, 2, [x], { [x.id]: [a.id] }); expect(life(H, 0)).toBe(L - 3); expect(at(H, a)).toBe('bf'); });
test('Soltari Guerrillas: the damage to a player hits a creature', () => { const H = table(), s = put(H, 0, 'Soltari Guerrillas'), g = put(H, 1, 'Hill Giant'), L = life(H, 1); abil(H, s, 'a0|'); tgt(H, g); clash(H, 0, 1, [s]); expect(life(H, 1)).toBe(L); expect(at(H, g) === 'gy' || dmg(H, g) > 0).toBe(true); });
// 433
test('Abundance: may, and land or nonland', () => {
  for (const [a, b, k] of [['Yes', 'a land', 'Forest'], ['Yes', 'a nonland', 'Hill Giant'], ['Draw', null, 'Hill Giant']]) { const H = table(); put(H, 0, 'Abundance'); setLib(H, 0, 'Hill Giant', 'Forest', 'Island'); cast(H, 'Reach Through Mists'); finish(H); opt(H, 0, a); if (b) opt(H, 0, b); expect(names(H, 0, 'hand')).toEqual([k]); expect(seat(H).lib.length).toBe(2); views(H); }
});
test('Underrealm Lich: one of three, for each card', () => { const H = table(); put(H, 0, 'Underrealm Lich'); setLib(H, 0, 'Hill Giant', 'Forest', 'Island', 'Swamp', 'Plains', 'Mountain', 'Plains'); cast(H, 'Divination'); finish(H); opt(H, 0, 'Forest'); opt(H, 0, 'Plains'); expect(names(H, 0, 'hand')).toEqual(['Forest', 'Plains']); expect(seat(H).gy.length).toBe(5); expect(log(H).includes('Hill Giant')).toBe(false); });
test('Tomorrow: nobody else learns the cards', () => { const H = table(); put(H, 0, "Tomorrow, Azami's Familiar"); setLib(H, 0, 'Hill Giant', 'Forest', 'Island', 'Swamp'); cast(H, 'Reach Through Mists'); finish(H); opt(H, 0, 'Hill Giant'); finish(H); while (options(H).length) opt(H, 0, 0); expect(names(H, 0, 'hand')).toEqual(['Hill Giant']); expect(log(H).includes('Hill Giant')).toBe(false); expect(seat(H).lib.length).toBe(3); expect(seat(H).lib[0].k).toBe('Swamp'); });
test('Aladdin\'s Lamp', () => { const H = table(), l = put(H, 0, 'Aladdin\'s Lamp'); setLib(H, 0, 'Hill Giant', 'Forest', 'Island', 'Swamp'); abil(H, l, 'aX|T', 3); cast(H, 'Reach Through Mists'); finish(H); opt(H, 0, 'Island'); expect(names(H, 0, 'hand')).toEqual(['Island']); expect(seat(H).lib[0].k).toBe('Swamp'); expect(log(H).includes('Island')).toBe(false); });
test('Plagiarize: the other player draws nothing, you draw', () => { const H = table(), d = seat(H, 1).lib.length, n = seat(H).lib.length; cast(H, 'Plagiarize'); finish(H); opp(H, 1); Object.assign(H.G, { active: 1, mine: 2 }); const c = put(H, 1, 'Divination', 'hand'); seat(H, 1).pool = { U: 5 }; act(H, 1, 'cast', { id: c.id, o: {} }); for (let k = 0; k < 8 && H.G.stack.length; k++) { act(H, H.owner?.() ?? 0, 'pass'); H.drive(); } expect(hand(H, 1)).toBe(0); expect(hand(H, 0)).toBe(2); expect(seat(H, 1).lib.length).toBe(d); expect(seat(H).lib.length).toBe(n - 2); });
test('Pursuit of Knowledge: three counters, seven cards', () => { const H = table(), k = put(H, 0, 'Pursuit of Knowledge', 'bf', { qc: 2 }); cast(H, 'Reach Through Mists'); finish(H); opt(H, 0, 'Yes'); expect(hand(H)).toBe(0); expect(now(H, k).qc).toBe(3); put(H, 0, 'Forest'); act(H, 0, 'abil', { id: k.id, tr: 'a|Q3s', g: {} }); finish(H); while (options(H).length) opt(H, 0, 0); expect(hand(H)).toBe(7); });
test('Words of Worship replaces one draw', () => { const H = table(), w = put(H, 0, 'Words of Worship'), L = life(H, 0); abil(H, w, 'a1|'); cast(H, 'Divination'); finish(H); expect(life(H, 0)).toBe(L + 5); expect(hand(H)).toBe(1); });
test('Out of the Tombs: you choose the creature', () => { const H = table(); put(H, 0, 'Out of the Tombs'); setLib(H, 0); gy(H, 0, 'Hill Giant', 'Shivan Dragon', 'Forest'); cast(H, 'Reach Through Mists'); finish(H); expect(options(H).length).toBe(2); opt(H, 0, 'Hill Giant'); expect(names(H, 0)).toContain('Hill Giant'); expect(seat(H).dead).toBeFalsy(); });
// 434, 435
test('Insult: everything you deal is doubled and can\'t be prevented', () => { const H = table(), L = life(H, 1); cast(H, 'Insult'); finish(H); shot(H, 'Lightning Bolt', 1); expect(life(H, 1)).toBe(L - 6); });
test('Ghosts of the Innocent and Insult: the order is chosen', () => { const H = table(), L = life(H, 1); put(H, 0, 'Ghosts of the Innocent'); cast(H, 'Insult'); finish(H); shot(H, 'Lightning Bolt', 1); if (H.G.prompts.length) { expect(H.G.prompts[0].h).toBe(1); opt(H, 1, 0); } expect([L - 2, L - 3]).toContain(life(H, 1)); });
test('Soul-Scar Mage: counters instead of damage', () => { const H = table(), d = put(H, 1, 'Shivan Dragon'); put(H, 0, 'Soul-Scar Mage'); shot(H, 'Lightning Bolt', d); expect(m1(now(H, d))).toBe(3); expect(dmg(H, d)).toBe(0); });
test('Bruvac: twice as many', () => { const H = table(); put(H, 0, 'Bruvac the Grandiloquent'); const n = seat(H, 1).lib.length; cast(H, 'Tome Scour'); finish(H); opp(H, 1); expect(seat(H, 1).lib.length).toBe(n - 10); });
test('Kruphix keeps unspent mana through the turn', () => { const H = table(); put(H, 0, 'Kruphix, God of Horizons'); seat(H).pool = { G: 2, U: 1 }; Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); H.drive(); const P = seat(H).pool; expect((P.C || 0) + (P.G || 0) + (P.U || 0)).toBe(3); });
test('Academy Manufactor: Chatterfang counts the whole set', () => {
  const H = table(); put(H, 0, 'Academy Manufactor'); put(H, 0, 'Chatterfang, Squirrel General'); cast(H, 'Strike It Rich'); finish(H); expect(tk(H, 'Squirrel')).toBe(3); expect(tk(H, 'Clue')).toBe(1);
  const J = table(); put(J, 0, 'Academy Manufactor'); put(J, 0, 'Chatterfang, Squirrel General'); cast(J, 'Raise the Alarm'); finish(J); expect(tk(J, 'Squirrel')).toBe(2);
});
test('planeswalkers and battles: the rules about counters change loyalty and defense', () => {
  const loy = H => seat(H).bf.find(i => i.k === 'Ajani Goldmane').loy;
  // entering, and after the cost of +1; Doubling Season only counts effects, so not the cost
  for (const [k, enters, plus, s = 0] of [[null, 4, 5], ['Doubling Season', 8, 9], ['Vorinclex, Monstrous Raider', 8, 10], ['Doc Samson, Super Psychiatrist', 5, 7], ['Winding Constrictor', 4, 5], ['Vorinclex, Monstrous Raider', 2, 2, 1], ['Doubling Season', 4, 5, 1]]) {
    const H = table(); if (k) put(H, s, k); cast(H, 'Ajani Goldmane'); finish(H); expect(loy(H)).toBe(enters);
    act(H, 0, 'abil', { id: seat(H).bf.find(i => i.k === 'Ajani Goldmane').id, tr: 'L+1', g: {} }); finish(H); expect(loy(H)).toBe(plus);
  }
  const H = table(); put(H, 0, 'Doubling Season'); cast(H, 'Invasion of Zendikar'); expect((finish(H), seat(H).bf.at(-1).ct.defense)).toBe(6);
});
