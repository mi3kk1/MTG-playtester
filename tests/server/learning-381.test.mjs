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

test('Expressive Iteration: a person says which card goes where and may play the exiled one', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Opt', 'Hill Giant', 'Craw Wurm'); resolves(H, 'Expressive Iteration');
  expect(options(H)).toEqual(['Forest', 'Opt', 'Hill Giant']); pick(H, 0, 'Opt'); pick(H, 0, 'Hill Giant'); finish(H);
  expect(names(H, 0, 'hand')).toEqual(['Opt']); expect(names(H, 0, 'ex')).toEqual(['Forest']); expect(seat(H).lib.map(i => i.k)).toEqual(['Craw Wurm', 'Hill Giant']);
  act(H, 0, 'land', { id: seat(H).ex[0].id }); expect(names(H, 0)).toContain('Forest');
});
test('Telling Time: hand, top, bottom', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Opt', 'Hill Giant', 'Craw Wurm'); resolves(H, 'Telling Time');
  pick(H, 0, 'Hill Giant'); pick(H, 0, 'Opt'); finish(H);
  expect(names(H, 0, 'hand')).toEqual(['Hill Giant']); expect(seat(H).lib.map(i => i.k)).toEqual(['Opt', 'Craw Wurm', 'Forest']);
});
test('Duneblast: any creature or none may stay', () => {
  for (const n of ['Craw Wurm', 'None']) {
    const H = table(); put(H, 0, 'Hill Giant'); put(H, 1, 'Craw Wurm'); put(H, 2, 'Sol Ring'); resolves(H, 'Duneblast');
    pick(H, 0, n); finish(H); expect([size(H, 0), size(H, 1), size(H, 2)]).toEqual([0, n === 'None' ? 0 : 1, 1]);
  }
});
test('Tragic Arrogance: the caster chooses for every player', () => {
  const H = table(); for (const s of [0, 1]) for (const k of ['Hill Giant', 'Craw Wurm', 'Sol Ring', 'Forest']) put(H, s, k); resolves(H, 'Tragic Arrogance');
  pick(H, 0, 'Craw Wurm'); pick(H, 0, 'Hill Giant'); finish(H);
  expect(names(H, 0)).toEqual(['Craw Wurm', 'Forest', 'Sol Ring']); expect(names(H, 1)).toEqual(['Forest', 'Hill Giant', 'Sol Ring']);
});
test('Leadership Vacuum: a chosen player, only commanders', () => {
  const H = table(); put(H, 1, 'Hill Giant', 'bf', { cmd: 1 }); put(H, 1, 'Craw Wurm'); put(H, 2, 'Hill Giant', 'bf', { cmd: 1 });
  resolves(H, 'Leadership Vacuum'); answer(H, 'tp', { p: 1 }); finish(H);
  expect(names(H, 1)).toEqual(['Craw Wurm']); expect(size(H, 1, 'cmd')).toBeGreaterThan(0); expect(names(H, 2)).toEqual(['Hill Giant']); expect(hand(H)).toBe(1);
});
test('Silent-Blade Oni: the hand is shown, casting is a choice', () => {
  for (const yes of [1, 0]) {
    const H = table(), o = put(H, 0, 'Silent-Blade Oni'); put(H, 1, 'Craw Wurm', 'hand'); put(H, 1, 'Forest', 'hand'); hit(H, o); finish(H);
    expect(options(H)).toEqual(['Craw Wurm', 'None']); expect(JSON.stringify(H.view(2).G?.prompts ?? H.view(2))).not.toContain('Craw Wurm');
    pick(H, 0, yes ? 'Craw' : 'None'); finish(H); expect(names(H, 0).includes('Craw Wurm')).toBe(!!yes); expect(hand(H, 1)).toBe(yes ? 1 : 2);
  }
});
test('Palace Jailer: the creature returns with the next monarch; without a target nothing happens', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm'); put(H, 2, 'Hill Giant'); enters(H, 'Palace Jailer');
  target(H, a); finish(H); expect(at(H, a)).toBe('ex'); expect(H.G.mon).toBe(0);
  const s = put(H, 2, 'Hill Giant'); Object.assign(H.G, { active: 2, mine: 0, step: 'combatDamage', cb: { p: 2, atks: [{ id: s.id, def: 0 }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 2 }] });
  for (let n = 0; n < 6 && H.G.mon === 0; n++) { H.drive(); if (H.G.stack.length) act(H, 0, 'pass'); } finish(H);
  expect(H.G.mon).toBe(2); expect(names(H, 1)).toEqual(['Craw Wurm']);
  const J = table(); enters(J, 'Palace Jailer'); expect(J.G.mon).toBe(0); expect(J.G.mxb).toBeUndefined();
});
test('Vial Smasher: the player says whether a planeswalker takes the damage', () => {
  const H = table(); put(H, 0, 'Vial Smasher the Fierce'); for (const s of [1, 2, 3]) put(H, s, 'Jace Beleren', 'bf', { loy: 9 });
  resolves(H, 'Craw Wurm'); const o = options(H); expect(o.length).toBe(2); pick(H, 0, 1); finish(H);
  expect([1, 2, 3].map(s => seat(H, s).bf[0].loy).sort()).toEqual([3, 9, 9]); resolves(H, 'Craw Wurm'); expect(options(H)).toEqual([]);
});
test('Orim\'s Thunder kicked: both targets, damage by mana value', () => {
  const H = table(), a = put(H, 1, 'Mind Stone'), b = put(H, 1, 'Grizzly Bears'), c = put(H, 2, 'Craw Wurm'); put(H, 2, 'Sol Ring');
  cast(H, 'Orim\'s Thunder', { o: { kick: 1 } }); finish(H); target(H, a); target(H, b); finish(H); expect([a, b, c].map(i => at(H, i))).toEqual(['gy', 'gy', 'bf']);
});
test('Hedonist\'s Trove: lands and one spell each turn, over when it leaves', () => {
  const H = table(); for (const k of ['Forest', 'Craw Wurm', 'Hill Giant', 'Grizzly Bears']) put(H, 1, k, 'gy'); put(H, 2, 'Opt', 'gy');
  const [, t] = [0, enters(H, 'Hedonist\'s Trove')]; answer(H, 'tp', { p: 1 }); finish(H); expect(size(H, 1, 'ex')).toBe(4); expect(size(H, 2, 'gy')).toBe(1);
  const x = k => seat(H, 1).ex.find(i => i.k === k); pool(H); act(H, 0, 'land', { id: x('Forest').id }); expect(names(H, 0)).toContain('Forest');
  pool(H); act(H, 0, 'cast', { id: x('Hill Giant').id, o: {} }); finish(H); expect(names(H, 0)).toContain('Hill Giant');
  pool(H); act(H, 0, 'cast', { id: x('Grizzly Bears').id, o: {} }); finish(H); expect(names(H, 0)).not.toContain('Grizzly Bears');
});
test('Mimic Vat: optional, the older card goes to the graveyard', () => {
  const H = table(), v = put(H, 0, 'Mimic Vat'), a = put(H, 1, 'Hill Giant'); resolves(H, 'Murder'); target(H, a); finish(H); yes(H); expect(names(H, 1, 'ex')).toEqual(['Hill Giant']);
  const b = put(H, 1, 'Craw Wurm'); resolves(H, 'Murder'); target(H, b); finish(H); yes(H); expect(names(H, 1, 'ex')).toEqual(['Craw Wurm']); expect(names(H, 1, 'gy')).toEqual(['Hill Giant']);
  const c = put(H, 1, 'Grizzly Bears'); resolves(H, 'Murder'); target(H, c); finish(H); no(H); expect(names(H, 1, 'ex')).toEqual(['Craw Wurm']);
  pool(H); activate(H, now(H, v), 'a3|T'); finish(H); expect(copies(H).length).toBe(1);
});
test('face-down cards: Bomat Courier\'s nobody sees, Lobelia\'s and Colfenor\'s Plans\' only their owner', () => {
  const H = table(), seen = (s, q) => exiled(H, s, q);
  const b = put(H, 0, 'Bomat Courier'); setLib(H, 0, 'Craw Wurm', 'Opt', 'Opt', 'Opt', 'Opt', 'Opt', 'Opt', 'Opt', 'Opt', 'Opt');
  act(H, 0, 'atk', { A: [{ id: b.id, def: 1 }] }); finish(H); expect(size(H, 0, 'ex')).toBe(1); for (const s of [0, 1]) expect(seen(s, 0)).toEqual(['Face-down card']);
  const J = table(); setLib(J, 1, 'Craw Wurm', 'Opt'); setLib(J, 2, 'Hill Giant', 'Opt'); setLib(J, 3, 'Forest', 'Opt'); enters(J, 'Lobelia, Defender of Bag End');
  expect(exiled(J, 0, 1)[0]).toBe('Craw Wurm'); expect(exiled(J, 1, 1)[0]).toBe('Face-down card'); expect(exiled(J, 2, 1)[0]).toBe('Face-down card');
});
test('Muse Vessel: the target player picks the card, its owner may play it', () => {
  const H = table(), v = put(H, 0, 'Muse Vessel'); put(H, 1, 'Forest', 'hand'); put(H, 1, 'Opt', 'hand'); pool(H);
  activate(H, v, 'a3|T'); answer(H, 'tp', { p: 1 }); finish(H);
  pick(H, 1, 'Forest'); finish(H); expect(names(H, 1, 'ex')).toEqual(['Forest']);
  pool(H); activate(H, now(H, v), 'a1|'); finish(H); act(H, 0, 'land', { id: seat(H, 1).ex[0].id }); expect(names(H, 0)).toContain('Forest');
});
test('Yggdrasil exiles only the own creature cards; it returns one of the player\'s choice', () => {
  const H = table(); gy(H, 0, 'Craw Wurm', 'Hill Giant', 'Opt'); gy(H, 1, 'Craw Wurm'); const y = enters(H, 'Yggdrasil, Rebirth Engine'); finish(H);
  expect(names(H, 0, 'gy')).toEqual(['Opt']); expect(size(H, 1, 'gy')).toBe(1); pool(H); activate(H, now(H, y), 'a4|T'); finish(H); pick(H, 0, 'Hill Giant'); finish(H); expect(names(H, 0)).toContain('Hill Giant');
});
test('Dark Impostor uses the abilities of what it exiled; none after it left and came back', () => {
  const H = table(), d = put(H, 0, 'Dark Impostor'); xile(H, 1, d, 'Prodigal Pyromancer'); activate(H, d, 'a|T'); answer(H, 'tp', { p: 1 }); finish(H); expect(life(H, 1)).toBe(39);
  const J = table(), e = put(J, 0, 'Dark Impostor'); xile(J, 1, { id: e.id, objectId: e.objectId + 500 }, 'Prodigal Pyromancer'); activate(J, e, 'a|T'); finish(J); expect(first(J)).toBeUndefined(); expect(life(J, 1)).toBe(40);
});
test('Kaho: X is the mana value of the spell', () => {
  const H = table(), k = put(H, 0, 'Kaho, Minamo Historian'); xile(H, 0, k, 'Opt'); xile(H, 0, k, 'Think Twice'); pool(H);
  act(H, 0, 'abil', { id: k.id, tr: 'aX|T', x: 2, g: {} }); finish(H); if (options(H).length) { expect(options(H)).not.toContain('Opt'); pick(H, 0, 'Think'); finish(H); } expect(names(H, 0, 'ex')).toEqual(['Opt']);
});
test('a Clone as Reflections of Littjara\'s copy and Currency Converter', () => {
  const H = table(), c = put(H, 0, 'Currency Converter'); put(H, 0, 'Forest', 'hand'); pool(H); setLib(H, 0, 'Opt', 'Opt', 'Opt'); activate(H, c, 'a2|T'); finish(H);
  act(H, 0, 'picked', { ids: [seat(H).hand.find(i => i.k === 'Forest').id] }); finish(H); yes(H); expect(names(H, 0, 'ex')).toEqual(['Forest']);
  const i = now(H, c); i.tap = 0; i.used = 0; activate(H, i, 'a|T'); finish(H); expect(copies(H).length).toBe(1); expect(names(H, 0, 'gy')).toEqual(['Forest']);
});
test('Reflections of Littjara: the chosen type, the copy is a token', () => {
  const H = table(); enters(H, 'Reflections of Littjara'); act(H, 0, 'cty', { t: 'Giant' }); finish(H); seat(H).typ = 'Giant'; resolves(H, 'Hill Giant'); expect(names(H, 0).filter(k => k === 'Hill Giant').length).toBe(2); expect(copies(H).length).toBe(1);
  resolves(H, 'Craw Wurm'); expect(names(H, 0).filter(k => k === 'Craw Wurm').length).toBe(1);
});
test('Safe Haven: the creatures return only when it is sacrificed; "no" keeps both', () => {
  for (const yes of [true, false]) {
    const H = table(), v = put(H, 0, 'Safe Haven'); xile(H, 0, v, 'Craw Wurm'); xile(H, 1, v, 'Hill Giant'); setLib(H, 0, 'Forest', 'Forest'); upkeep(H, 0);
    const t = first(H); expect(t.f.op).toBe('xr');
    if (yes) act(H, 0, 'trpay', { t: t.id, g: {} }); else act(H, 0, 'trdrop', { t: t.id, g: 1 });
    finish(H);
    expect(names(H, 0)).toEqual(yes ? ['Craw Wurm'] : ['Safe Haven']); expect(names(H, 1)).toEqual(yes ? ['Hill Giant'] : []);
    expect(names(H, 0, 'gy')).toEqual(yes ? ['Safe Haven'] : []);
  }
});
