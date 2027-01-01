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

test('Liquimetal Coating: an artifact until end of turn; spectators see it', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears'), s = put(H, 0, 'Liquimetal Coating'); activate(H, s, 'a|T'); target(H, a); finish(H); views(H);
  expect(has(H, a, 'Artifact', 'Creature')).toBe(true); H.G.turns++; expect(has(H, a, 'Artifact')).toBe(false);
});
test('Olivia Voldaren: another creature only, Vampire for good', () => {
  const H = table(), o = put(H, 0, 'Olivia Voldaren'), a = put(H, 1, 'Serra Angel'); pool(H); activate(H, o, 'a1R|'); target(H, o); expect(first(H)).toBeDefined(); target(H, a); finish(H);
  expect(has(H, a, 'Vampire', 'Angel')).toBe(true); expect(now(H, o).p1).toBe(1); expect(now(H, a).dmg).toBe(1); H.G.turns += 2; expect(has(H, a, 'Vampire')).toBe(true);
});
test('Minsc: base size X', () => {
  const H = table(), m = put(H, 0, 'Minsc, Beloved Ranger'), a = put(H, 0, 'Grizzly Bears', 'bf', { p1: 1 }); pool(H); act(H, 0, 'abil', { id: m.id, tr: 'aX|', x: 5, g: {} }); settle(H); target(H, a); finish(H);
  expect(has(H, a, 'Giant', 'Bear')).toBe(true); expect(now(H, a).bt).toMatchObject({ p: 5, q: 5 });
});
test('Arcane Adaptation: the person names the type', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 1, 'Grizzly Bears'); cast(H, 'Arcane Adaptation'); finish(H); expect(H.G.prompts[0].t).toBe('cty'); act(H, 0, 'cty', { ty: 'Goblin' }); finish(H);
  expect(has(H, a, 'Goblin', 'Bear')).toBe(true); expect(has(H, b, 'Goblin')).toBe(false); views(H);
});
test('Phantasmal Image: an Illusion that is sacrificed when its own player aims at it', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'); const [, i] = cast(H, 'Phantasmal Image'); finish(H); target(H, a); finish(H); expect(has(H, i, 'Illusion', 'Angel')).toBe(true); views(H);
  cast(H, 'Giant Growth'); target(H, i); finish(H); expect(at(H, i)).toBe('gy'); expect(at(H, a)).toBe('bf');
});
test('Dismiss into Dream: an opponent’s creature that becomes a target', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 0, 'Serra Angel'); enters(H, 'Dismiss into Dream'); cast(H, 'Giant Growth'); target(H, b); finish(H); expect(at(H, b)).toBe('bf');
  cast(H, 'Giant Growth'); target(H, a); finish(H); expect(at(H, a)).toBe('gy');
});
test('Dark Knight’s Greatsword: 3 life, once each turn', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Hill Giant'), s = put(H, 0, "Dark Knight's Greatsword"), n = life(H, 0); activate(H, s, 'q|p3'); target(H, a); finish(H);
  expect(life(H, 0)).toBe(n - 3); expect(has(H, a, 'Knight')).toBe(true); activate(H, s, 'q|p3'); expect(first(H)).toBeUndefined(); expect(life(H, 0)).toBe(n - 3);
  H.G.turns++; activate(H, s, 'q|p3'); target(H, b); finish(H); expect(life(H, 0)).toBe(n - 6); expect(has(H, b, 'Knight')).toBe(true); expect(has(H, a, 'Knight')).toBe(false);
});
test('Brotherhood Regalia: ward of the equipped creature asks for the payment', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears'), s = put(H, 1, 'Brotherhood Regalia', 'bf', { at: a.id }); H.G.at = 1; H.drive(); pool0(H, { R: 1 }); const k = put(H, 0, 'Shock', 'hand'); act(H, 0, 'cast', { id: k.id, o: {} }); target(H, a); finish(H);
  expect(at(H, a)).toBe('bf');
});
test('Workshop Elders: may; a declined offer changes nothing', () => {
  for (const way of [true, false]) {
    const H = table(), e = put(H, 0, 'Workshop Elders'), a = put(H, 0, 'Sol Ring'); Object.assign(H.G, { mine: 0, step: 'precombatMain', tasks: [{ t: 'attack', p: 0 }] }); H.drive();
    if (way) { yes(H); if (first(H)) { target(H, a); finish(H); } expect(now(H, a).p1).toBe(4); expect(H.card(now(H, a)).cr).toBe(true); } else { no(H); expect(now(H, a).p1 || 0).toBe(0); expect(H.card(now(H, a)).cr).toBe(false); }
  }
});
test('Tawnos’s Tinkering: a creature keeps its size', () => {
  const H = table(), a = put(H, 0, 'Serra Angel', 'bf', { tap: 1 }), l = put(H, 0, 'Forest'); cast(H, "Tawnos's Tinkering"); target(H, a); finish(H); expect(now(H, a).an).toBeUndefined(); expect(now(H, a).p1).toBe(2); expect(now(H, a).tap).toBeFalsy();
  cast(H, "Tawnos's Tinkering"); target(H, l); finish(H); expect(H.card(now(H, l)).cr).toBe(true); expect(has(H, l, 'Forest', 'Land')).toBe(true);
});
test('Ashaya: a creature that came in this turn can’t be tapped for mana, an older one can', () => {
  const H = table(), a = put(H, 0, 'Hill Giant'), b = put(H, 0, 'Grizzly Bears', 'bf', { sick: 1 }); enters(H, 'Ashaya, Soul of the Wild'); pool0(H, {}); act(H, 0, 'tap', { id: b.id }); expect(seat(H).pool.G).toBe(0); act(H, 0, 'tap', { id: a.id }); expect(seat(H).pool.G).toBe(1);
});
test('Aquitect’s Will: the land makes blue mana too, as long as the counter is there', () => {
  const H = table(), a = put(H, 1, 'Forest'); setLib(H, 0, 'Shock', 'Duress'); cast(H, "Aquitect's Will"); target(H, a); finish(H); expect(has(H, a, 'Island', 'Forest')).toBe(true); expect(hand(H)).toBe(0); views(H); H.G.turns += 4; expect(has(H, a, 'Island')).toBe(true);
});
test('Portal to Phyrexia: a card from an opponent’s graveyard', () => {
  const H = table(); put(H, 0, 'Portal to Phyrexia'); const [a] = gy(H, 1, 'Serra Angel'); up(H, 0); answer(H, 'tc', { id: a.id }); finish(H); expect(seat(H).bf.some(i => i.k === 'Serra Angel')).toBe(true); expect(has(H, seat(H).bf.find(i => i.k === 'Serra Angel'), 'Phyrexian')).toBe(true);
});
test('Ever After: one of two, or none; the spell goes to the bottom', () => {
  for (const n of [0, 1, 2]) {
    const H = table(), L = gy(H, 0, 'Serra Angel', 'Hill Giant'); setLib(H, 0, 'Shock', 'Duress'); cast(H, 'Ever After'); answer(H, 'pk', { ids: L.slice(0, n).map(i => i.id) }); finish(H);
    const B = seat(H).bf.filter(i => H.card(i).cr); expect(B).toHaveLength(n); for (const i of B) expect(has(H, i, 'Zombie')).toBe(true); expect(seat(H).lib.at(-1).k).toBe('Ever After');
  }
});
test('Excava: up to one, an artifact comes back as a Spirit creature', () => {
  for (const way of [true, false]) {
    const H = table(), e = put(H, 0, 'Excava, the Risen Past'), [r] = gy(H, 0, 'Sol Ring'); Object.assign(H.G, { active: 0, step: 'precombatMain' }); act(H, 0, 'atk', { A: [{ id: e.id, def: 1 }] }); finish(H);
    if (way) answer(H, 'tc', { id: r.id }); else answer(H, 'trdrop', {}); finish(H); const i = seat(H).bf.find(x => x.k === 'Sol Ring'); expect(!!i).toBe(way); if (way) { expect(H.card(i).cr).toBe(true); expect(has(H, i, 'Spirit', 'Artifact')).toBe(true); expect(i.ct.finality).toBe(1); }
  }
});
test('Lim-Dûl: pays or doesn’t', () => {
  for (const way of [true, false]) {
    const H = table(); put(H, 0, 'Lim-Dûl the Necromancer'); lands(H, 'Swamp', 2); const a = put(H, 1, 'Grizzly Bears'); cast(H, 'Murder'); target(H, a); finish(H); if (way) yes(H); else no(H);
    const i = seat(H).bf.find(x => x.k === 'Grizzly Bears'); expect(!!i).toBe(way); if (way) expect(has(H, i, 'Zombie', 'Bear')).toBe(true);
  }
});
test('Captivating Vampire: five Vampires, the stolen creature is one afterwards', () => {
  const H = table(), c = put(H, 0, 'Captivating Vampire'), L = many(H, 4, 'Vampire Interloper'), a = put(H, 1, 'Serra Angel'); act(H, 0, 'abil', { id: c.id, tr: 'a|&T!Vampire!5', g: { T: [c, ...L].map(i => i.id) } }); settle(H); target(H, a); finish(H);
  expect(seat(H).bf.some(i => i.id === a.id)).toBe(true); expect(has(H, a, 'Vampire', 'Angel')).toBe(true); expect(L.every(i => now(H, i).tap)).toBe(true);
});
test('Possessed Goat: only once', () => {
  const H = table(), g = put(H, 0, 'Possessed Goat'), D = many(H, 2, 'Shock', 'hand'); for (const d of D) { pool(H); act(H, 0, 'abil', { id: g.id, tr: 'a3|&D!1', g: { D: [d.id] } }); settle(H); finish(H); }
  expect(now(H, g).p1).toBe(3); expect(hand(H)).toBe(1); expect(has(H, g, 'Demon', 'Goat')).toBe(true); expect([...H.card(now(H, g)).col].sort().join('')).toBe('BW');
});
test('Astral Dragon: two 3/3 flying Dragon copies, the target stays what it is', () => {
  const H = table(), a = put(H, 1, 'Glorious Anthem'); cast(H, 'Astral Dragon'); finish(H); target(H, a); finish(H); const L = copies(H); expect(L).toHaveLength(2); for (const i of L) expect(has(H, i, 'Dragon', 'Creature', 'Enchantment')).toBe(true); expect(H.card(now(H, a)).cr).toBe(false); views(H);
});
test('Guide of Souls: three energy for an attacking creature, or none', () => {
  for (const way of [true, false]) {
    const H = table(), s = put(H, 0, 'Guide of Souls'), a = put(H, 0, 'Grizzly Bears'); enters(H, 'Hill Giant'); enters(H, 'Hill Giant'); enters(H, 'Hill Giant'); finish(H);
    act(H, 0, 'atk', { A: [{ id: a.id, def: 1 }] }); finish(H);
    if (way) { yes(H); target(H, a); finish(H); expect(now(H, a).p1).toBe(2); expect(has(H, a, 'Angel')).toBe(true); expect(now(H, a).ct.F).toBe(1); } else { no(H); expect(now(H, a).p1 || 0).toBe(0); }
  }
});
test('Enchanted Evening with Opalescence: every land is a 0/0 creature and dies, in either order', () => {
  for (const order of [['Opalescence', 'Enchanted Evening'], ['Enchanted Evening', 'Opalescence']]) {
    const H = table(), a = put(H, 0, 'Forest'), b = put(H, 1, 'Forest'), r = put(H, 1, 'Sol Ring'); for (const k of order) { expect(at(H, a)).toBe('bf'); enters(H, k); } finish(H); views(H);
    expect([at(H, a), at(H, b)]).toEqual(['gy', 'gy']); expect(H.card(now(H, r)).cr).toBe(true);
  }
});
test('Starfield of Nyx: permanents that Enchanted Evening makes enchantments count; four aren’t enough', () => {
  for (const n of [2, 1]) {
    const H = table(), a = put(H, 0, 'Glorious Anthem'); put(H, 0, 'Starfield of Nyx'); many(H, n, 'Sol Ring'); cast(H, 'Enchanted Evening'); finish(H);
    expect(H.card(now(H, a)).cr).toBe(n === 2); views(H);
  }
});
