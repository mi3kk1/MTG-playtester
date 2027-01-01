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
const ty = (H, i) => H.card(now(H, i) || i).t.split(' ');
const has = (H, i, ...L) => L.every(t => ty(H, i).includes(t));
const views = H => { for (const s of [-1, 0, 1, 2, 3]) H.view(s); };
const cop = (H, k, s = 0) => seat(H, s).bf.filter(i => i.tk && H.card(i).n === k);
const toks = (H, s = 0) => seat(H, s).bf.filter(i => i.tk || i.t != null || i.ck);

test('Clone Legion: the target player, also the caster; everybody can be looked at', () => {
  for (const t of [0, 1]) {
    const H = table(); put(H, 1, 'Serra Angel'); put(H, 1, 'Hill Giant'); put(H, 0, 'Grizzly Bears'); cast(H, 'Clone Legion'); answer(H, 'tp', { p: t }); finish(H); views(H);
    expect(cop(H, 'Serra Angel')).toHaveLength(t); expect(cop(H, 'Grizzly Bears')).toHaveLength(1 - t);
  }
});
test('Clone Legion: a player with hexproof is no target', () => {
  const H = table(); put(H, 1, 'Serra Angel'); put(H, 1, 'Leyline of Sanctity'); cast(H, 'Clone Legion'); act(H, 0, 'tp', { t: first(H).id, p: 1 }); expect(first(H)).toBeDefined(); finish(H); expect(toks(H)).toHaveLength(0);
});
test('Ghired: you choose the token that is copied', () => {
  const H = table(), g = put(H, 0, 'Ghired, Conclave Exile'); put(H, 0, 'Hill Giant'); put(H, 0, 'Serra Angel', 'bf', { tk: 1 }); put(H, 0, 'Grizzly Bears', 'bf', { tk: 1 });
  Object.assign(H.G, { mine: 1, step: 'precombatMain' }); act(H, 0, 'atk', { A: [{ id: g.id, def: 1 }] }); finish(H);
  const o = options(H); expect(o.some(x => x.startsWith('Hill Giant'))).toBe(false); pick(H, 0, 'Grizzly Bears'); finish(H); views(H);
  pick(H, 0, 'C'); finish(H);
  expect(cop(H, 'Grizzly Bears')).toHaveLength(2); expect(cop(H, 'Serra Angel')).toHaveLength(1); expect([1, 2, 3].map(s => life(H, s) < 40)).toEqual([true, true, false]);
});
test('Full Flowering: a new choice for each copy', () => {
  const H = table(); put(H, 0, 'Serra Angel', 'bf', { tk: 1 }); put(H, 0, 'Grizzly Bears', 'bf', { tk: 1 }); pool(H); X(H, 'Full Flowering', {}, 2); finish(H);
  pick(H, 0, 'Grizzly Bears'); finish(H); pick(H, 0, 'Serra Angel'); finish(H);
  expect(cop(H, 'Grizzly Bears')).toHaveLength(2); expect(cop(H, 'Serra Angel')).toHaveLength(2);
});
test('Esix: the offer can be declined, and comes only for the first tokens', () => {
  for (const way of ['Yes', 'No']) {
    const H = table(); put(H, 0, 'Esix, Fractal Bloom'); put(H, 1, 'Serra Angel'); cast(H, 'Raise the Alarm'); finish(H);
    const P = H.G.prompts[0]; expect(P.t).toBe('rulePick'); const i = P.options.findIndex(o => way === 'No' ? /^no/i.test(o) : !/^no/i.test(o)); pick(H, 0, i); finish(H);
    while (H.G.prompts[0]?.t === 'rulePick') { pick(H, 0, 'Serra Angel'); finish(H); }
    expect(cop(H, 'Serra Angel')).toHaveLength(way === 'Yes' ? 2 : 0); views(H);
    cast(H, 'Raise the Alarm'); finish(H); expect(H.G.prompts).toHaveLength(0);
  }
});
test('Satya: at the next end step the energy is paid, or the copy goes', () => {
  for (const way of ['Yes', 'No']) {
    const H = table(), s = put(H, 0, 'Satya, Aetherflux Genius'), a = put(H, 0, 'Grizzly Bears'); H.G.mine = 1; act(H, 0, 'atk', { A: [{ id: s.id, def: 1 }] }); finish(H); target(H, a); finish(H); pick(H, 0, 'C'); finish(H);
    expect(cop(H, 'Grizzly Bears')).toHaveLength(1); expect(seat(H).pm.energy).toBe(2);
    Object.assign(H.G, { cb: null, mine: 0, step: 'postcombatMain', tasks: [{ t: 'end', p: 0 }] }); for (let n = 0; n < 6 && !H.G.prompts.length; n++) H.drive();
    const P = H.G.prompts[0]; expect(P?.t).toBe('rulePick'); const i = P.options.findIndex(o => /^(yes|pay)/i.test(o)); pick(H, 0, way === 'Yes' ? i : 1 - i);
    expect(cop(H, 'Grizzly Bears')).toHaveLength(way === 'Yes' ? 1 : 0); expect(seat(H).pm.energy).toBe(way === 'Yes' ? 0 : 2);
  }
});
test('Espers to Magicite: one of the exiled cards, or none', () => {
  const H = table(); gy(H, 1, 'Serra Angel'); gy(H, 2, 'Hill Giant', 'Shock'); cast(H, 'Espers to Magicite'); finish(H);
  expect(options(H).some(o => o.startsWith('Shock'))).toBe(false); pick(H, 0, 'Hill Giant'); finish(H); const t = toks(H); expect(t).toHaveLength(1); expect(H.card(t[0]).t).toBe('Artifact'); views(H);
});
test('Osgir: X is the mana value of the card that is exiled', () => {
  const H = table(), o = put(H, 0, 'Osgir, the Reconstructor'), [a, b] = gy(H, 0, 'Hedron Archive', 'Sol Ring'); pool(H);
  act(H, 0, 'abil', { id: o.id, tr: H.card(o).fx.find(f => f.tr.startsWith('aX')).tr, x: 1, g: { G: [b.id] } }); finish(H); expect(cop(H, 'Sol Ring')).toHaveLength(2); expect(at(H, b)).toBe('ex'); expect(at(H, a)).toBe('gy'); views(H);
});
test('Dollhouse of Horrors: only a creature card pays for it', () => {
  const H = table(), d = put(H, 0, 'Dollhouse of Horrors'), [a, b] = gy(H, 0, 'Sol Ring', 'Serra Angel'), tr = 'a1|T&G!Creature!1'; pool(H);
  activate(H, d, tr, { G: [b.id] }); finish(H); expect(at(H, b)).toBe('ex'); expect(at(H, a)).toBe('gy'); const [t] = toks(H); expect(has(H, t, 'Construct', 'Artifact', 'Angel')).toBe(true); expect(H.card(t).cr).toBe(true);
});
test('Yenna: an enchantment that has no namesake', () => {
  const H = table(), y = put(H, 0, 'Yenna, Redtooth Regent'), a = put(H, 0, 'Glorious Anthem'), b = put(H, 0, 'Crusade'), c = put(H, 0, 'Crusade'), tr = H.card(y).fx.find(f => f.op === 'cp').tr; pool(H); setLib(H, 0, 'Shock', 'Shock', 'Shock');
  activate(H, y, tr); target(H, b); expect(first(H)).toBeDefined(); target(H, a); finish(H); expect(cop(H, 'Glorious Anthem')).toHaveLength(1); expect(now(H, y).tap).toBeTruthy();
});
test('Pawpatch Recruit: another creature than the one that is the target', () => {
  const H = table(), r = put(H, 0, 'Pawpatch Recruit'), b = put(H, 0, 'Grizzly Bears'), c = put(H, 0, 'Hill Giant'); const s = put(H, 1, 'Shock', 'hand'); seat(H, 1).pool = { W: 0, U: 0, B: 0, G: 0, C: 0, R: 5 };
  Object.assign(H.G, { active: 1, mine: 2 }); act(H, 1, 'cast', { id: s.id, o: {} }); act(H, 1, 'tg', { t: seat(H, 1).tr[0].id, id: b.id }); for (let n = 0; n < 6 && !first(H); n++) H.drive();
  expect(first(H)?.f.op).toBe('P'); target(H, b); expect(now(H, b).p1 || 0).toBe(0); target(H, c); for (let n = 0; n < 4; n++) H.drive(); finish(H); expect(now(H, c).p1).toBe(1);
});
test('Edgar Markov in the command zone: a Vampire spell makes a token, for a person too', () => {
  const H = table(); put(H, 0, 'Edgar Markov', 'cmd'); resolves(H, 'Vampire Interloper'); expect(toks(H)).toHaveLength(1); resolves(H, 'Hill Giant'); expect(toks(H)).toHaveLength(1); views(H);
});
test('Inalla in the command zone: {1} is asked for', () => {
  for (const way of [true, false]) {
    const H = table(); put(H, 0, 'Inalla, Archmage Ritualist', 'cmd'); lands(H, 'Mountain', 2); cast(H, 'Fugitive Wizard'); finish(H); expect(first(H)).toBeDefined(); way ? yes(H) : no(H); expect(cop(H, 'Fugitive Wizard')).toHaveLength(way ? 1 : 0); views(H);
  }
});
test('Arahbo in the command zone: another Cat is the target', () => {
  const H = table(); put(H, 0, 'Arahbo, Roar of the World', 'cmd'); const a = put(H, 0, 'Savannah Lions'), b = put(H, 0, 'Grizzly Bears'); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); for (let n = 0; n < 5 && !first(H); n++) H.drive();
  target(H, b); expect(first(H)).toBeDefined(); target(H, a); finish(H); expect(now(H, a).mp).toBe(3);
});
test('Vesuvan Duplimancy: one target yes, two targets or a player no', () => {
  let H = table(), a = put(H, 0, 'Serra Angel'), b = put(H, 1, 'Hill Giant'); put(H, 0, 'Vesuvan Duplimancy'); cast(H, 'Giant Growth'); target(H, a); finish(H); expect(cop(H, 'Serra Angel')).toHaveLength(1);
  cast(H, 'Prey Upon'); target(H, a); if (first(H)) target(H, b); finish(H); expect(toks(H)).toHaveLength(1);
  cast(H, 'Giant Growth'); target(H, b); finish(H); expect(toks(H)).toHaveLength(1); views(H);
});
test('Xavier Sal: the counter of a permanent that is not a creature', () => {
  const H = table(), x = put(H, 0, 'Xavier Sal, Infested Captain', 'bf', { p1: 1 }), w = put(H, 0, 'Jace Beleren', 'bf', { loy: 3, ct: { charge: 1 } }); put(H, 0, 'Serra Angel', 'bf', { tk: 1 });
  activate(H, x, 'a|T&c!1!p', { M: [w.id] }); finish(H); expect(cop(H, 'Serra Angel')).toHaveLength(2); expect(now(H, x).p1).toBe(1); expect(now(H, w).ct?.charge || 0).toBe(0);
});
test('Twilight Diviner: you choose one of those that entered together', () => {
  const H = table(); put(H, 0, 'Twilight Diviner'); const L = gy(H, 0, 'Serra Angel', 'Hill Giant'); setLib(H, 0, 'Shock', 'Duress'); cast(H, 'Ever After'); answer(H, 'pk', { ids: L.map(i => i.id) }); finish(H);
  expect(options(H)).toHaveLength(2); pick(H, 0, 'Hill Giant'); finish(H); expect(cop(H, 'Hill Giant')).toHaveLength(1); expect(cop(H, 'Serra Angel')).toHaveLength(0); views(H);
});
test('Embalm: only in the own main phase, and the opponent sees the token', () => {
  const H = table(), [c] = gy(H, 0, 'Anointer Priest'); pool0(H, { W: 1, C: 2 }); activate(H, c, 'g3W|E'); expect(at(H, c)).toBe('gy'); pool(H); activate(H, c, 'g3W|E'); expect(at(H, c)).toBe('ex'); expect(H.G.stack.length || toks(H).length).toBe(1); finish(H);
  const t = cop(H, 'Anointer Priest'); expect(t).toHaveLength(1); expect(H.card(t[0]).cmc).toBe(0); expect(has(H, t[0], 'Zombie', 'Cleric')).toBe(true); views(H);
});
test('Eternalize with a discard: the chosen card', () => {
  const H = table(), [c] = gy(H, 0, 'Sunscourge Champion'), a = put(H, 0, 'Shock', 'hand'), b = put(H, 0, 'Duress', 'hand'), n = life(H, 0); pool(H); activate(H, c, 'g2WW|E&D!1', { D: [b.id] }); finish(H); expect(at(H, b)).toBe('gy'); expect(at(H, a)).toBe('hand'); expect(life(H, 0)).toBe(n + 4);
});
test('Foul Rebirth: the person chooses the creature', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Serra Angel'); cast(H, 'Promise of Aclazotz', { o: { f: 1 } }); finish(H); const o = options(H); expect(o.length).toBeGreaterThanOrEqual(2); pick(H, 0, 'Grizzly Bears'); finish(H); expect(at(H, b)).toBe('bf'); expect(at(H, a)).toBe('gy'); expect(toks(H)).toHaveLength(1);
});
test('Squad with another cost: each payment discards a card, and too few cards are refused', () => {
  const H = table(), L = many(H, 3, 'Forest', 'hand'); cast(H, 'Thrill-Kill Disciple', { o: { kick: 2, ch: { D: [L[0].id, L[1].id] } } }); finish(H); expect(cop(H, 'Thrill-Kill Disciple')).toHaveLength(2); expect(hand(H)).toBe(1); expect(at(H, L[2])).toBe('hand');
  const [, d] = cast(H, 'Thrill-Kill Disciple', { o: { kick: 2 } }); expect(at(H, d)).toBe('hand');
  const T = table(), G = gy(T, 0, ...Array(9).fill('Shock')); cast(T, 'Ruthless Radrat', { o: { kick: 2, ch: { G: G.slice(1).map(i => i.id) } } }); finish(T); expect(cop(T, 'Ruthless Radrat')).toHaveLength(2); expect(at(T, G[0])).toBe('gy'); expect(size(T, 0, 'ex')).toBe(8);
});
test('Mirror Match: after blocks are declared, only the attackers of the caster', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 1, 'Hill Giant'), m = put(H, 0, 'Mirror Match', 'hand'); pool(H);
  act(H, 0, 'cast', { id: m.id, o: {} }); expect(at(H, m)).toBe('hand');
  Object.assign(H.G, { active: 1, step: 'declareBlockers', cb: { p: 1, atks: [{ id: a.id, def: 0 }, { id: b.id, def: 2 }], bl: {}, blk: 1, s: 1 } }); act(H, 0, 'cast', { id: m.id, o: {} }); for (let n = 0; n < 6 && H.G.stack.length; n++) { H.G.priority = { id: H.G.stack.at(-1).id, seat: 0, wait: 'stack', passed: [], seq: 1 }; act(H, 0, 'pass'); if (H.G.stack.length) H.drive(); } expect(cop(H, 'Serra Angel')).toHaveLength(1); expect(cop(H, 'Hill Giant')).toHaveLength(0); expect(Object.values(H.G.cb.bl).flat()).toHaveLength(1); views(H);
});
test('Dino DNA: a single card clicked in a graveyard belongs to the artifact and can be copied', () => {
  const H = table(), d = put(H, 0, 'Dino DNA'), [a] = gy(H, 1, 'Serra Angel'); pool(H); activate(H, d, 'a1|T'); answer(H, 'tc', { id: a.id }); finish(H); expect(at(H, a)).toBe('ex');
  pool(H); activate(H, d, 'a6|'); finish(H); views(H);
  const L = seat(H).bf.filter(i => i.tk); expect(L).toHaveLength(1); expect(has(H, L[0], 'Dinosaur', 'Creature')).toBe(true); expect(has(H, L[0], 'Angel')).toBe(false);
});
