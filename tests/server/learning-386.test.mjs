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

// what an opponent's spell of this color can still aim at: a removal spell on the stack that picks its target
const colorOf = i => i.chosenColor;
test('Voice of All: a person chooses the color as it enters, everybody sees it', () => {
  const H = table(); enters(H, 'Voice of All'); expect(options(H)).toEqual(['White', 'Blue', 'Black', 'Red', 'Green']); pick(H, 0, 'Black'); finish(H);
  const v = seat(H).bf.find(i => i.k === 'Voice of All'); expect(colorOf(v)).toBe('B'); expect(JSON.stringify(H.view(2))).toContain('"chosenColor":"B"');
  const m = put(H, 1, 'Serra Angel'); cast(H, 'Murder'); const r = act(H, 0, 'tg', { t: first(H).id, id: v.id }); expect(at(H, v)).toBe('bf'); expect(first(H)).toBeTruthy();
  target(H, m); finish(H); expect(at(H, m)).toBe('gy');
});
test('Clone of Voice of All: its controller chooses again', () => {
  const H = table(), v = put(H, 1, 'Voice of All', 'bf', { chosenColor: 'R' }); enters(H, 'Clone');
  for (let n = 0; n < 4 && !options(H).includes('Green'); n++) { if (first(H)) target(H, v); else if (options(H).length) pick(H, 0, 'Voice'); else H.drive(); }
  expect(options(H)).toContain('Green'); pick(H, 0, 'Green'); finish(H); expect(seat(H).bf.map(i => i.chosenColor)).toContain('G'); expect(now(H, v).chosenColor).toBe('R');
});
test('Caged Sun: a tapped land of the color gives one more, another land doesn’t', () => {
  const H = table(); put(H, 0, 'Caged Sun', 'bf', { chosenColor: 'G' }); const f = put(H, 0, 'Forest'), i = put(H, 0, 'Island');
  act(H, 0, 'tap', { id: f.id }); act(H, 0, 'tap', { id: i.id }); expect(seat(H).pool.G).toBe(2); expect(seat(H).pool.U).toBe(1);
});
test('Brave the Elements: the color is chosen as it resolves', () => {
  const H = table(), l = put(H, 0, 'Savannah Lions'), b = put(H, 0, 'Grizzly Bears'); cast(H, 'Brave the Elements'); expect(options(H)).toEqual([]);
  finish(H); pick(H, 0, 'Red'); finish(H); expect(JSON.stringify(now(H, l).gx)).toContain('Red'); expect(now(H, b).gx).toBeUndefined();
});
test('Apostle’s Blessing: artifacts are a choice too; the target gone means no question', () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears'); cast(H, 'Apostle\'s Blessing'); target(H, b); finish(H); expect(options(H)).toHaveLength(6); pick(H, 0, 'Artifact'); finish(H);
  expect(JSON.stringify(now(H, b).gx)).toContain('Artifact');
  const J = table(), c = put(J, 0, 'Grizzly Bears'); cast(J, 'Apostle\'s Blessing'); act(J, 0, 'tg', { t: first(J).id, id: c.id }); 
  if (J.G.stack.length) { J.G.players[0].bf = []; finish(J); expect(options(J)).toEqual([]); }
});
test('Feat of Resistance without a creature: nothing to aim at, the game goes on', () => {
  const H = table(); cast(H, 'Feat of Resistance'); finish(H); if (first(H)) act(H, 0, 'trdrop', { t: first(H).id }); finish(H); expect(H.G.stack).toHaveLength(0); expect(options(H)).toEqual([]);
});
test('Persecute: the chosen player shows and discards only that color', () => {
  const H = table(); put(H, 2, 'Goblin Piker', 'hand'); put(H, 2, 'Forest', 'hand'); put(H, 1, 'Goblin Piker', 'hand'); cast(H, 'Persecute');
  answer(H, 'tp', { p: 2 }); finish(H); pick(H, 0, 'Red'); finish(H); expect(names(H, 2, 'hand')).toEqual(['Forest']); expect(hand(H, 1)).toBe(1);
});
test('Oona: the player pays X, that many cards are exiled, Faeries for the color', () => {
  const H = table(), o = put(H, 0, 'Oona, Queen of the Fae'); setLib(H, 1, 'Goblin Piker', 'Forest', 'Goblin Piker', 'Goblin Piker', 'Forest'); pool(H);
  const r = act(H, 0, 'abil', { id: o.id, tr: 'aX(UB)|', x: 3, g: {} }); settle(H); if (first(H)) answer(H, 'tp', { p: 1 }); finish(H); pick(H, 0, 'Red'); finish(H);
  expect(size(H, 1, 'ex')).toBe(3); expect(copies(H)).toHaveLength(2);
});
test('Nyx Lotus: the chosen color counts the devotion', () => {
  const H = table(), n = put(H, 0, 'Nyx Lotus'); put(H, 0, 'Leatherback Baloth'); put(H, 0, 'Savannah Lions'); pool0(H, {});
  activate(H, n, 'a|T'); if (options(H).length) pick(H, 0, 'Green'); finish(H); expect(seat(H).pool.G).toBe(3); expect(seat(H).pool.W || 0).toBe(0);
});
test('Crosis: paid, then the color; declined, no question', () => {
  for (const pay of [1, 0]) {
    const H = table(), c = put(H, 0, 'Crosis, the Purger'); put(H, 1, 'Goblin Piker', 'hand'); put(H, 1, 'Forest', 'hand'); lands(H, 'Swamp', 3); hit(H, c); pool(H);
    if (pay) { yes(H); pick(H, 0, 'Red'); finish(H); expect(names(H, 1, 'hand')).toEqual(['Forest']); } else { no(H); expect(options(H)).toEqual([]); expect(hand(H, 1)).toBe(2); }
  }
});
test('Rith: four players, every permanent of the color counts', () => {
  const H = table(), d = put(H, 0, 'Rith, the Awakener'); for (const s of [1, 2, 3]) put(H, s, 'Goblin Piker'); lands(H, 'Forest', 3); hit(H, d); pool(H); yes(H); pick(H, 0, 'Red'); finish(H); expect(copies(H)).toHaveLength(4);
});
// ---------- 390 to 392 ----------
test('Dark Depths: the last counter, the sacrifice and Marit Lage need no question', () => {
  const H = table(), d = put(H, 0, 'Dark Depths', 'bf', { qc: 1 }); pool(H); activate(H, d, 'a3|'); finish(H); expect(at(H, d)).toBe('gy'); expect(copies(H)).toHaveLength(1);
});
test('Mazemind Tome: scry, counter as a cost, exile for 4 life', () => {
  const H = table(), t = put(H, 0, 'Mazemind Tome', 'bf', { qc: 3 }), l = life(H, 0); pool(H); activate(H, t, 'a2|T&q!1'); finish(H); expect(at(H, t)).toBe('ex'); expect(life(H, 0)).toBe(l + 4); expect(hand(H)).toBe(1);
});
test('Deadly Designs: another player may add counters; its controller picks up to two targets or none', () => {
  for (const n of [2, 0]) {
    const H = table(), d = put(H, 1, 'Deadly Designs', 'bf', { qc: 3 }), e = put(H, 0, 'Deadly Designs', 'bf', { qc: 4 }), a = put(H, 1, 'Craw Wurm'), b = put(H, 2, 'Craw Wurm'); pool(H);
    activate(H, d, 'a2|'); finish(H); expect(now(H, d).qc).toBe(4); activate(H, e, 'a2|'); finish(H);
    expect(first(H)).toBeTruthy(); if (n) act(H, 0, 'pk', { t: first(H).id, ids: [a.id, b.id] }); else act(H, 0, 'pk', { t: first(H).id, ids: [] }); finish(H);
    expect(at(H, e)).toBe('gy'); expect([a, b].filter(i => at(H, i) === 'gy')).toHaveLength(n); expect(first(H)).toBeFalsy();
  }
});
test('Plague Boiler: add or remove is a choice', () => {
  for (const m of [0, 1]) {
    const H = table(), w = put(H, 0, 'Plague Boiler', 'bf', { qc: 1 }); pool(H); activate(H, w, 'a1BG|'); act(H, 0, 'mo', { t: first(H).id, ids: [m] }); finish(H); expect(now(H, w).qc || 0).toBe(m ? 0 : 2);
  }
});
test('Yisan: only a creature of the new size', () => {
  const H = table(), y = put(H, 0, 'Yisan, the Wanderer Bard', 'bf', { qc: 1 }); setLib(H, 0, 'Savannah Lions', 'Grizzly Bears'); pool(H); activate(H, y, 'a2G|T&q!1'); finish(H);
  const f = first(H)?.f; if (first(H)) { act(H, 0, 'trdrop', { t: first(H).id, peek: 'all' }); act(H, 0, 'srch', { id: seat(H).lib.find(i => i.k === 'Grizzly Bears').id, f, last: 1 }); } finish(H);
  expect(names(H, 0)).toEqual(['Grizzly Bears', 'Yisan, the Wanderer Bard']); expect(now(H, y).qc).toBe(2);
});
test('Hatchet Bully: the person says where the counter goes', () => {
  const H = table(), h = put(H, 0, 'Hatchet Bully'), w = put(H, 0, 'Craw Wurm'), l = life(H, 1); pool(H); activate(H, h, 'a2R|T&b!1', { bl: [w.id] }); if (first(H)) answer(H, 'tp', { p: 1 }); finish(H); expect(now(H, w).p1).toBe(-1); expect(life(H, 1)).toBe(l - 2);
});
test('Sudden Spoiling: a chosen player, the others keep their abilities', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 2, 'Serra Angel'); cast(H, 'Sudden Spoiling'); answer(H, 'tp', { p: 2 }); finish(H); expect(now(H, b).bt?.q).toBe(2); expect(now(H, a).bt).toBeUndefined();
});
test('Curious Colossus: only an opponent can be chosen', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'); enters(H, 'Curious Colossus'); act(H, 0, 'tp', { t: first(H).id, p: 0 }); expect(first(H)).toBeTruthy(); answer(H, 'tp', { p: 1 }); finish(H); expect(now(H, a).setPT?.p).toBe(1);
});
test('Frontier Siege: both main phases give mana, a flyer may fight', () => {
  const H = table(); enters(H, 'Frontier Siege'); pick(H, 0, 'Dragons'); finish(H); const w = put(H, 1, 'Goblin Piker'), a = enters(H, 'Serra Angel'); expect(first(H)).toBeTruthy(); target(H, w); finish(H); if (first(H)) yes(H); expect(at(H, w)).toBe('gy'); expect(at(H, a)).toBe('bf');
});
test('Cartographer’s Hawk: declining the search, or no player with more lands', () => {
  for (const [n, go2] of [[2, 1], [2, 0], [0, 0]]) {
    const H = table(), c = put(H, 0, 'Cartographer\'s Hawk'); lands(H, 'Forest', n, 1); setLib(H, 0, 'Plains', 'Forest', 'Forest'); hit(H, c); finish(H);
    expect(at(H, c)).toBe(n ? 'hand' : 'bf'); if (!n) { expect(first(H)).toBeFalsy(); continue; }
    expect(first(H)).toBeTruthy(); if (!go2) { no(H); expect(size(H, 0)).toBe(0); } else { yes(H); if (first(H)) { const f = first(H).f; act(H, 0, 'trdrop', { t: first(H).id, peek: 'all' }); H.drive(); act(H, 0, 'srch', { id: seat(H).lib.find(i => i.k === 'Plains').id, f, last: 1 }); } finish(H); expect(names(H, 0)).toEqual(['Plains']); }
  }
});
test('Deadly Designs with nothing to destroy: the sacrifice happens, nothing hangs', () => {
  const H = table(), e = put(H, 0, 'Deadly Designs', 'bf', { qc: 4 }); pool(H); activate(H, e, 'a2|'); finish(H); if (first(H)) { act(H, 0, 'trdrop', { t: first(H).id }); finish(H); }
  expect(at(H, e)).toBe('gy'); expect(H.G.stack).toHaveLength(0); expect(first(H)).toBeFalsy();
});
test('Clone isn’t a targeting spell: it may copy a creature with protection from blue, an aimed spell still can’t hit it', () => {
  const H = table(), v = put(H, 1, 'Voice of All', 'bf', { chosenColor: 'U' }); cast(H, 'Clone'); finish(H);
  expect(first(H).f.op).toBe('cln'); answer(H, 'tg', { id: v.id }); finish(H); pick(H, 0, 'Red'); finish(H);
  expect(names(H, 0)).toEqual(['Voice of All']); expect(now(H, v).chosenColor).toBe('U'); expect(H.G.players[0].bf[0].chosenColor).toBe('R');
  cast(H, 'Unsummon'); finish(H); answer(H, 'tg', { id: v.id }); expect(names(H, 1)).toEqual(['Voice of All']);
});
