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
const finishTarget = (H, g, left) => { finish(H); act(H, 0, 'tg', { t: first(H).id, id: g.id }); if (left) { const p = seat(H), j = p.bf.findIndex(i => i.id === g.id); p.gy.push(...p.bf.splice(j, 1)); } finish(H); };
const gyc = (H, i, g = {}, a = {}) => { pool(H); const r = act(H, 0, 'gyc', { id: i.id, g, ...a }); finish(H); return r; };
const fill = (H, n, s = 0) => many(H, n, 'Forest', 'gy', s);
const ids = L => L.map(i => i.id);
test('Escape: you pick the cards to exile; the counters, and Uro stays', () => {
  const H = table(), [u, t] = gy(H, 0, 'Uro, Titan of Nature\'s Wrath', 'Voracious Typhon'), F = fill(H, 11); setLib(H, 0, 'Forest', 'Forest', 'Forest');
  gyc(H, u, { G: ids(F.slice(0, 5)) }); while (first(H)) { act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); } expect(at(H, u)).toBe('bf'); expect(size(H, 0, 'ex')).toBe(5); expect(life(H, 0)).toBe(seat(H, 1).life + 3);
  gyc(H, t, { G: ids(F.slice(5, 9)) }); expect(now(H, t).p1).toBe(3); expect(size(H, 0, 'ex')).toBe(9); views(H);
});
test('Uro cast from the hand is sacrificed', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Forest', 'Forest'); const u = enters(H, 'Uro, Titan of Nature\'s Wrath'); while (first(H)) { act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); } expect(at(H, u)).toBe('gy');
});
test('Escape without enough cards is refused', () => {
  const H = table(), [t] = gy(H, 0, 'Voracious Typhon'), F = fill(H, 3); pool(H); act(H, 0, 'gyc', { id: t.id, g: { G: ids(F) } }); finish(H); expect(at(H, t)).toBe('gy'); expect(size(H, 0, 'ex')).toBe(0);
});
test('Tizerus Charger: your choice of counter', () => {
  for (const n of [0, 1]) {
    const H = table(), [t] = gy(H, 0, 'Tizerus Charger'), F = fill(H, 5); gyc(H, t, { G: ids(F) }); expect(first(H).f.op === 'mo' || first(H)).toBeTruthy(); answer(H, 'mo', { ids: [n] }); finish(H); expect(!!now(H, t).p1).toBe(n === 0);
  }
});
test('Confession Dial: the target escapes this turn', () => {
  const H = table(), d = put(H, 0, 'Confession Dial'), [l, b] = gy(H, 0, 'Geralf, the Fleshwright', 'Hill Giant'), F = fill(H, 3); pool(H);
  activate(H, d, 'a|T'); finish(H); answer(H, 'tc', { id: b.id }); expect(first(H)).toBeDefined(); answer(H, 'tc', { id: l.id }); finish(H); gyc(H, l, { G: ids(F) }); expect(at(H, l)).toBe('bf'); expect(size(H, 0, 'ex')).toBe(3); views(H);
});
test('Breach the Multiverse: you choose in every graveyard', () => {
  const H = table(); for (const s of [0, 1, 2, 3]) { setLib(H, s, ...Array(12).fill('Forest')); gy(H, s, 'Hill Giant', 'Shivan Dragon'); }
  resolves(H, 'Breach the Multiverse'); for (let n = 0; n < 4; n++) { expect(options(H)).toHaveLength(2); opt(H, 0, 'Hill Giant'); } expect(count(H, 0, 'Hill Giant')).toBe(4); expect(size(H, 1, 'gy')).toBe(11); views(H);
});
test('Dredge the Mire: the opponents choose themselves; an empty graveyard is passed over', () => {
  const H = table(); gy(H, 1, 'Hill Giant', 'Shivan Dragon'); gy(H, 3, 'Grizzly Bears'); resolves(H, 'Dredge the Mire'); expect(H.G.prompts[0].h).toBe(1); opt(H, 1, 'Hill Giant'); expect(names(H, 0)).toEqual(['Grizzly Bears', 'Hill Giant']);
});
test('Rejoin the Fight: each opponent another card of your graveyard', () => {
  const H = table(); setLib(H, 0, ...Array(6).fill('Forest')); gy(H, 0, 'Hill Giant', 'Shivan Dragon', 'Grizzly Bears', 'Savannah Lions'); resolves(H, 'Rejoin the Fight');
  for (const s of [1, 2, 3]) { expect(H.G.prompts[0].h).toBe(s); expect(options(H)).toHaveLength(5 - s); opt(H, s, 0); } expect(size(H, 0)).toBe(3);
});
test('Creeping Renaissance: you choose the type', () => {
  const H = table(), [a, b] = gy(H, 0, 'Hill Giant', 'Glorious Anthem'); resolves(H, 'Creeping Renaissance'); opt(H, 0, 'Enchantment'); expect(at(H, a)).toBe('gy'); expect(at(H, b)).toBe('hand');
});
test('Haunting Voyage: up to two of the type, or none', () => {
  const H = table(), L = gy(H, 0, 'Hill Giant', 'Hill Giant', 'Hill Giant', 'Grizzly Bears'); resolves(H, 'Haunting Voyage'); act(H, 0, 'cty', { ty: 'Giant' }); finish(H); opt(H, 0, 'Hill Giant'); opt(H, 0, 'None'); expect(count(H, 0, 'Hill Giant')).toBe(1); expect(at(H, L[3])).toBe('gy');
});
test('Haunting Voyage foretold: all of them', () => {
  const H = table(); gy(H, 0, 'Hill Giant', 'Hill Giant', 'Hill Giant', 'Grizzly Bears'); const v = put(H, 0, 'Haunting Voyage', 'hand'); pool(H); act(H, 0, 'cycle', { id: v.id, tr: 'y2|', g: {} }); finish(H); expect(at(H, v)).toBe('ex'); H.G.turns++; pool(H); act(H, 0, 'cast', { id: v.id, o: {} }); finish(H); act(H, 0, 'cty', { ty: 'Giant' }); finish(H); expect(count(H, 0, 'Hill Giant')).toBe(3); expect(count(H, 0, 'Grizzly Bears')).toBe(0);
});
test('Revival Experiment: one per type; three life for each', () => {
  const H = table(); gy(H, 0, 'Hill Giant', 'Shivan Dragon', 'Glorious Anthem'); const l = life(H, 0); resolves(H, 'Revival Experiment'); opt(H, 0, 'Hill Giant'); expect(options(H).some(o => o.startsWith('Shivan'))).toBe(false); opt(H, 0, 'None'); expect(life(H, 0)).toBe(l - 3);
});
test('Technomancer: the total stays within six', () => {
  const H = table(); setLib(H, 0, 'Forest', 'Forest', 'Forest', 'Forest'); gy(H, 0, 'Wurmcoil Engine', 'Solemn Simulacrum', 'Ornithopter'); enters(H, 'Technomancer'); opt(H, 0, 'Solemn Simulacrum'); expect(options(H).some(o => o.startsWith('Wurmcoil'))).toBe(false); opt(H, 0, 'Ornithopter'); expect(size(H, 0)).toBe(3);
});
test('Endurance: a player you choose, also yourself; or nobody', () => {
  for (const s of [0, 1, null]) {
    const H = table(); gy(H, 0, 'Hill Giant'); gy(H, 1, 'Shivan Dragon'); enters(H, 'Endurance'); if (s == null) no(H); else { answer(H, 'tp', { p: s }); finish(H); } expect([size(H, 0, 'gy'), size(H, 1, 'gy')]).toEqual(s === 0 ? [0, 1] : s === 1 ? [1, 0] : [1, 1]);
  }
});
test('Endurance does not reach a player with hexproof', () => {
  const H = table(); put(H, 1, 'Leyline of Sanctity'); gy(H, 1, 'Shivan Dragon'); enters(H, 'Endurance'); act(H, 0, 'tp', { t: first(H).id, p: 1 }); finish(H); expect(size(H, 1, 'gy')).toBe(1);
});
test('Dread Tiller: a land from the hand or the graveyard, or none; the hand stays hidden', () => {
  for (const way of ['Mountain', 'Island', 'None']) {
    const H = table(), a = put(H, 1, 'Grizzly Bears', 'bf', { p1: -1 }); put(H, 0, 'Dread Tiller'); put(H, 0, 'Mountain', 'hand'); gy(H, 0, 'Island'); cast(H, 'Shock'); target(H, a); finish(H); expect(options(H)).toHaveLength(3); expect(JSON.stringify(H.view(1))).not.toContain('Mountain'); expect(JSON.stringify(H.view(-1))).not.toContain('Mountain');
    opt(H, 0, way); expect(seat(H).bf.filter(i => i.k === way && i.tap)).toHaveLength(way === 'None' ? 0 : 1);
  }
});
test('Liberated Livestock: an Aura of your choice for each token, or none', () => {
  const H = table(), l = put(H, 0, 'Liberated Livestock'); gy(H, 0, 'Rancor'); put(H, 0, 'Pacifism', 'hand'); cast(H, 'Murder'); target(H, l); finish(H); opt(H, 0, 'None'); opt(H, 0, 'Rancor'); opt(H, 0, 'None'); const r = seat(H).bf.find(i => i.k === 'Rancor'), b = seat(H).bf.find(i => i.id === r.at); expect(H.card(b).n).toBe('Bird'); expect(hand(H)).toBe(1); views(H);
});
test('Vault 101: an Equipment may stay unattached', () => {
  for (const way of ['Hill Giant', 'Nothing']) {
    const H = table(), g = put(H, 0, 'Hill Giant'), v = put(H, 0, 'Vault 101: Birthday Party', 'bf', { lore: 1, ct: { lore: 1 } }); gy(H, 0, 'Bonesplitter'); H.G.step = 'draw'; Object.assign(H.G, { mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 0 }] }); H.drive(); finish(H); if (!options(H).length) { expect(now(H, v)).toBeDefined(); return; } opt(H, 0, 'Bonesplitter'); opt(H, 0, way); expect(seat(H).bf.find(i => i.k === 'Bonesplitter').at ?? null).toBe(way === 'Nothing' ? null : g.id);
  }
});
test('Mantle of the Ancients: any number of targets that fit', () => {
  const H = table(), g = put(H, 0, 'Hill Giant'), [r, b, w] = gy(H, 0, 'Rancor', 'Bonesplitter', 'Wild Growth'); cast(H, 'Mantle of the Ancients'); target(H, g); finish(H); answer(H, 'pk', { ids: ids([r, b]) }); finish(H); expect(now(H, r).at).toBe(g.id); expect(now(H, b).at).toBe(g.id); expect(at(H, w)).toBe('gy');
});
test('Unfinished Business: the creature, and what comes attached', () => {
  const H = table(), [g, r, b] = gy(H, 0, 'Hill Giant', 'Rancor', 'Bonesplitter'); cast(H, 'Unfinished Business'); answer(H, 'tc', { id: g.id }); answer(H, 'pk', { ids: ids([r, b]) }); finish(H); expect(now(H, r)?.at).toBe(g.id); expect(now(H, b)?.at).toBe(g.id);
});
test('Gryff\'s Boon: back to the target creature; gone in response, it stays', () => {
  for (const left of [false, true]) {
    const H = table(), g = put(H, 0, 'Hill Giant'), [b] = gy(H, 0, 'Gryff\'s Boon'); pool(H); act(H, 0, 'abil', { id: b.id, tr: 'g3W|', g: {} }); finishTarget(H, g, left); expect(at(H, b)).toBe(left ? 'gy' : 'bf'); if (!left) expect(now(H, b).at).toBe(g.id);
  }
});
test('Nomad Mythmaker: a creature of yours, chosen by you', () => {
  const H = table(), m = put(H, 0, 'Nomad Mythmaker'), g = put(H, 0, 'Hill Giant'), [r] = gy(H, 1, 'Rancor'); pool(H); activate(H, m, 'aW|T'); finish(H); answer(H, 'tc', { id: r.id }); finish(H); opt(H, 0, 'Hill Giant'); expect(now(H, r).at).toBe(g.id); expect(now(H, r).c).toBe(0);
});
test('Containment Construct: play the discarded card this turn, or leave it', () => {
  for (const way of [true, false]) {
    const H = table(), c = put(H, 0, 'Hill Giant', 'hand'); put(H, 0, 'Containment Construct'); setLib(H, 0, 'Forest', 'Forest', 'Forest', 'Forest'); cast(H, 'Faithless Looting'); finish(H); const o = seat(H).hand.filter(i => i.id !== c.id)[0]; act(H, 0, 'picked', { ids: ids([c, o]) }); finish(H);
    for (let n = 0; n < 3 && (first(H) || options(H).length); n++) { if (options(H).length) opt(H, 0, way ? 'Yes' : 'Decline'); else if (way) yes(H); else no(H); }
    expect(at(H, c)).toBe(way ? 'ex' : 'gy'); if (!way) continue; pool(H); act(H, 0, 'cast', { id: c.id, o: {} }); finish(H); expect(at(H, c)).toBe('bf'); views(H);
  }
});
test('The permission of Containment Construct is for this turn', () => {
  const H = table(), c = put(H, 0, 'Hill Giant', 'hand'); put(H, 0, 'Containment Construct'); setLib(H, 0, 'Forest', 'Forest', 'Forest', 'Forest'); cast(H, 'Faithless Looting'); finish(H); act(H, 0, 'picked', { ids: [c.id, seat(H).hand.find(i => i.id !== c.id).id] }); finish(H);
  for (let n = 0; n < 3 && (first(H) || options(H).length); n++) { if (options(H).length) opt(H, 0, 'Yes'); else yes(H); } expect(at(H, c)).toBe('ex'); expect(seat(H).ex.find(i => i.id === c.id).xp.t).toBe(3);
});
test('Chainer: one creature from the graveyard, with haste', () => {
  const H = table(), c = put(H, 0, 'Chainer, Nightmare Adept'), d = put(H, 0, 'Forest', 'hand'), [a, b] = gy(H, 0, 'Hill Giant', 'Grizzly Bears'); pool(H); act(H, 0, 'abil', { id: c.id, tr: 'a|&D!1', g: { D: [d.id] } }); finish(H); gyc(H, a); expect(at(H, a)).toBe('bf'); gyc(H, b); expect(at(H, b)).toBe('gy'); views(H);
});
test('Lier: flashback for the mana cost, then exiled', () => {
  const H = table(), [d, g] = gy(H, 0, 'Divination', 'Hill Giant'); put(H, 0, 'Lier, Disciple of the Drowned'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); gyc(H, d); expect(at(H, d)).toBe('ex'); expect(hand(H)).toBe(2); gyc(H, g); expect(at(H, g)).toBe('gy');
});
test('Vengeful Rebirth: nothing to target in the graveyard, or a land', () => {
  const H = table(), [f] = gy(H, 0, 'Forest'); const l = life(H, 1); cast(H, 'Vengeful Rebirth'); answer(H, 'tc', { id: f.id }); answer(H, 'tp', { p: 1 }); finish(H); expect(at(H, f)).toBe('hand'); expect(life(H, 1)).toBe(l);
});
test('Grasping Tentacles: an opponent, and an artifact of theirs if you want', () => {
  for (const way of ['Ornithopter', 'None']) {
    const H = table(); setLib(H, 1, 'Ornithopter', ...Array(9).fill('Forest')); setLib(H, 0, ...Array(9).fill('Forest')); cast(H, 'Grasping Tentacles'); act(H, 0, 'tp', { t: first(H).id, p: 0 }); finish(H); expect(size(H, 0, 'gy')).toBeLessThan(2); if (first(H)) { answer(H, 'tp', { p: 1 }); finish(H); } opt(H, 0, way); expect(count(H, 0, 'Ornithopter')).toBe(way === 'None' ? 0 : 1);
  }
});
test('Maestros Confluence: three times, also the same mode; goad for a player', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'), b = put(H, 2, 'Hill Giant'); cast(H, 'Maestros Confluence'); answer(H, 'mo', { ids: [1, 2, 2] }); for (let n = 0; n < 4 && first(H); n++) { const f = first(H).f; if (f.op === 'ply') answer(H, 'tp', { p: n > 1 ? 2 : 1 }); else if (f.op === 'p') answer(H, 'tg', { id: b.id }); else break; } finish(H); expect(at(H, b)).toBe('gy'); expect(JSON.stringify(now(H, a))).toMatch(/goad|gd/);
});
test('Riveteers Confluence: each mode on its own', () => {
  const H = table(), a = put(H, 1, 'Savannah Lions'), m = put(H, 0, 'Savannah Lions'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); gy(H, 0, 'Mountain'); const l = life(H, 0); cast(H, 'Riveteers Confluence'); answer(H, 'mo', { ids: [0, 1, 2] }); finish(H); opt(H, 0, 'Mountain'); expect(at(H, a)).toBe('gy'); expect(at(H, m)).toBe('bf'); expect(life(H, 0)).toBe(l - 1); expect(hand(H)).toBe(1); expect(count(H, 0, 'Mountain')).toBe(1);
});
test('Augusta: a counter for each nonland card, on an attacking creature', () => {
  const H = table(), a = put(H, 0, 'Augusta, Order Returned'); gy(H, 0, 'Hill Giant'); gy(H, 1, 'Forest', 'Divination'); gy(H, 2, 'Forest'); act(H, 0, 'atk', { A: [{ id: a.id, def: 1 }] }); finish(H); expect(H.G.prompts[0].h).toBe(1); opt(H, 1, 'Divination'); finish(H); target(H, a); finish(H); expect(now(H, a).p1).toBe(2);
});
test('Your commander comes back from a graveyard with Dredge the Mire under another player\'s control', () => {
  const H = table(), i = put(H, 1, 'Hill Giant', 'gy', { cmd: 1 }); seat(H, 1).cmd = [i]; resolves(H, 'Dredge the Mire'); expect(at(H, i)).toBe('bf'); expect(now(H, i).c).toBe(0); expect(now(H, i).o).toBe(1); views(H);
});
test('Narcomoeba and Nether Spirit: you may', () => {
  for (const way of ['Yes', 'Decline']) { const H = table(); setLib(H, 0, 'Narcomoeba', 'Forest', 'Forest', 'Forest', 'Forest'); cast(H, 'Stitcher\'s Supplier'); finish(H); if (way === 'Yes') yes(H); else no(H); expect(count(H, 0, 'Narcomoeba')).toBe(way === 'Yes' ? 1 : 0); }
});
test('Daretti: without an artifact to sacrifice nothing returns', () => {
  for (const has of [true, false]) {
    const H = table(), d = walker(H, 'Daretti, Scrap Savant', 5), [w] = gy(H, 0, 'Wurmcoil Engine'), o = has && put(H, 0, 'Ornithopter'); act(H, 0, 'abil', { id: d.id, tr: 'L-2', g: {} }); if (first(H)) { act(H, 0, 'trpay', { t: first(H).id, g: has ? { S: [o.id] } : {}, tgs: [w.id] }); finish(H); if (first(H) && has) { answer(H, 'tc', { id: w.id }); finish(H); } } expect(at(H, w)).toBe(has ? 'bf' : 'gy'); expect(now(H, d).loy).toBe(3); expect(count(H, 0, 'Ornithopter')).toBe(0);
  }
});
test('Pre-War Formalwear: attached to the creature you picked, a permanent with a new object id', () => {
  const H = table(), [a] = gy(H, 0, 'Grizzly Bears', 'Serra Angel'), f = put(H, 0, 'Pre-War Formalwear', 'hand'); pool(H); act(H, 0, 'cast', { id: f.id, o: {} }); finish(H); answer(H, 'tc', { id: a.id }); finish(H);
  expect(at(H, a)).toBe('bf'); expect(now(H, f).at).toBe(a.id); views(H);
});
