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
const fd = (H, s, k, mf = 'm', x = {}) => put(H, s, k, 'bf', { vr: 'fd', mf, ...x });
const turnUpBy = (H, i, tr, g = {}) => { pool(H); return activate(H, i, tr, g); };
const tid = H => first(H)?.id;
const downs = (H, s = 0) => seat(H, s).bf.filter(i => i.vr === 'fd');
const seen = (H, viewer, owner, i) => H.view(viewer).players[owner].bf.find(x => x.id === i.id)?.k;

test('Turning up happens at once: no stack, then the trigger asks for its target', () => {
  const H = table(), a = fd(H, 0, 'Ruthless Ripper', ''); put(H, 0, 'Duress', 'hand'); pool(H);
  act(H, 0, 'abil', { id: a.id, tr: 'a|&V!Black!1', g: {} });
  expect(now(H, a).vr).toBeUndefined(); expect(H.G.stack.some(s => (s.fx || []).some(f => f.op === 'fu'))).toBe(false);
  settle(H); const n = life(H, 2); answer(H, 'tp', { p: 2 }); finish(H); expect(life(H, 2)).toBe(n - 2);
});
test('Without a black card in hand Ruthless Ripper stays down', () => {
  const H = table(), a = fd(H, 0, 'Ruthless Ripper', ''); put(H, 0, 'Shock', 'hand'); turnUpBy(H, a, 'a|&V!Black!1'); expect(now(H, a).vr).toBe('fd');
});
test('Backslide: only a creature with a morph ability, and the other seats no longer see what it is', () => {
  const H = table(), a = put(H, 0, 'Ashcloud Phoenix'), b = put(H, 1, 'Grizzly Bears'); cast(H, 'Backslide');
  act(H, 0, 'tg', { t: tid(H), id: b.id }); expect(first(H)).toBeTruthy(); target(H, a); finish(H);
  expect(now(H, a).vr).toBe('fd'); expect(seen(H, 0, 0, a)).toBe('Ashcloud Phoenix'); expect(seen(H, 1, 0, a)).not.toBe('Ashcloud Phoenix');
});
test('Backslide without a target: nothing to choose, the game goes on', () => {
  const H = table(); put(H, 0, 'Grizzly Bears'); cast(H, 'Backslide'); finish(H); expect(H.G.stack).toHaveLength(0); expect(first(H)).toBeFalsy();
});
test('Cyber Conversion: the target gone in response changes nothing', () => {
  const H = table(), a = put(H, 1, 'Serra Angel'), b = put(H, 1, 'Serra Angel'); cast(H, 'Cyber Conversion'); act(H, 0, 'tg', { t: tid(H), id: a.id });
  finish(H); expect(now(H, a).fdk).toContain('Cyberman'); expect(now(H, b).vr).toBeUndefined();
});
test('Weaver of Lies: any number of targets, also none, never itself', () => {
  const H = table(), w = fd(H, 0, 'Weaver of Lies', ''), a = put(H, 1, 'Ashcloud Phoenix'), b = put(H, 0, 'Willbender'), c = put(H, 1, 'Ashcloud Phoenix');
  turnUpBy(H, w, 'a4U|'); answer(H, 'pk', { ids: [a.id, b.id, w.id] }); finish(H);
  if (first(H)) { answer(H, 'pk', { ids: [a.id, b.id] }); finish(H); }
  expect(now(H, a).vr).toBe('fd'); expect(now(H, b).vr).toBe('fd'); expect(now(H, c).vr).toBeUndefined(); expect(now(H, w).vr).toBeUndefined();
  const J = table(), x = fd(J, 0, 'Weaver of Lies', ''), y = put(J, 1, 'Ashcloud Phoenix'); turnUpBy(J, x, 'a4U|'); answer(J, 'pk', { ids: [] }); finish(J); expect(now(J, y).vr).toBeUndefined();
});
test('Master of the Veil: may be declined', () => {
  const H = table(), w = fd(H, 0, 'Master of the Veil', ''), a = put(H, 1, 'Ashcloud Phoenix'); turnUpBy(H, w, 'a2U|'); expect(first(H)).toBeTruthy(); no(H); expect(now(H, a).vr).toBeUndefined();
});
test('Gift of Doom: as it is turned up its controller chooses the creature, or none', () => {
  const go1 = n => { const H = table(), g = fd(H, 0, 'Gift of Doom', ''), s = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Serra Angel'); put(H, 1, 'Hill Giant');
    turnUpBy(H, g, 'a|&S!Creature!1!o', { S: [s.id] }); expect(options(H)).toHaveLength(3); pick(H, 0, n); finish(H); return [H, g, b]; };
  let [H, g, b] = go1('Serra Angel'); expect(now(H, g).at).toBe(b.id); [H, g] = go1('None'); expect(at(H, g)).toBe('gy');
});
test('Ghastly Conscription: a person aims at a player, the cards are hidden and have new ids', () => {
  const H = table(), L = gy(H, 1, 'Serra Angel', 'Hill Giant', 'Shock'); cast(H, 'Ghastly Conscription'); answer(H, 'tp', { p: 1 }); finish(H);
  expect(downs(H)).toHaveLength(2); for (const i of downs(H)) { expect(L.map(x => x.id)).not.toContain(i.id); expect(['Serra Angel', 'Hill Giant']).not.toContain(seen(H, 1, 0, i)); }
});
test('Become Anonymous: only a nontoken creature of your own', () => {
  const H = table(), a = put(H, 0, 'Serra Angel'), b = put(H, 1, 'Hill Giant'); setLib(H, 0, 'Shock', 'Forest', 'Island'); cast(H, 'Become Anonymous');
  act(H, 0, 'tg', { t: tid(H), id: b.id }); expect(first(H)).toBeTruthy(); target(H, a); finish(H);
  expect(downs(H)).toHaveLength(3); expect(downs(H).every(i => i.tap && i.mf === 'c')).toBe(true); expect(seat(H).lib.map(i => i.k)).toEqual(['Island']);
});
test('A commander in the pile keeps its id', () => {
  const H = table(), a = put(H, 0, 'Serra Angel', 'bf', { cmd: 1 }); setLib(H, 0, 'Shock', 'Forest', 'Island'); cast(H, 'Become Anonymous'); target(H, a); finish(H);
  expect(now(H, a)?.vr).toBe('fd');
});
test('Hide in Plain Sight: two of five, chosen one after the other', () => {
  const H = table(); setLib(H, 0, 'Shock', 'Serra Angel', 'Forest', 'Hill Giant', 'Duress', 'Island'); cast(H, 'Hide in Plain Sight'); finish(H);
  expect(options(H)).toHaveLength(5); pick(H, 0, 'Serra Angel'); expect(options(H)).toHaveLength(4); pick(H, 0, 'Hill Giant'); finish(H);
  expect(downs(H).map(i => i.k).sort()).toEqual(['Hill Giant', 'Serra Angel']); expect(seat(H).lib[0].k).toBe('Island'); expect(seat(H).lib).toHaveLength(4);
});
test('Write into Being: the other card on top or on the bottom', () => {
  for (const [way, n] of [['On top', 0], ['On the bottom', 1]]) {
    const H = table(); setLib(H, 0, 'Shock', 'Serra Angel', 'Island'); cast(H, 'Write into Being'); finish(H); pick(H, 0, 'Serra Angel'); pick(H, 0, way); finish(H);
    expect(seat(H).lib.map(i => i.k).indexOf('Shock')).toBe(n);
  }
});
test('Expose the Culprit: the pile of creatures with disguise is chosen on resolution', () => {
  const H = table(), a = put(H, 0, 'Nervous Gardener'), b = put(H, 0, 'Culvert Ambusher'); put(H, 0, 'Grizzly Bears'); cast(H, 'Expose the Culprit'); answer(H, 'mo', { ids: [1] }); finish(H);
  expect(options(H)).toHaveLength(3); pick(H, 0, 'Nervous'); pick(H, 0, 'No more'); finish(H); expect(downs(H)).toHaveLength(1); expect(downs(H)[0].k).toBe('Nervous Gardener'); expect(now(H, b).vr).toBeUndefined();
});
test('Tezzeret: any number of cards from hand become 5/5 artifact creatures', () => {
  const H = table(), t = walker(H, 'Tezzeret, Cruel Machinist', 7); for (const k of ['Shock', 'Serra Angel', 'Duress']) put(H, 0, k, 'hand');
  loyalty(H, t, 'L-7'); finish(H); pick(H, 0, 'Shock'); pick(H, 0, 'Duress'); pick(H, 0, 'No more'); finish(H);
  expect(downs(H)).toHaveLength(2); expect(downs(H).every(i => i.fdk === 'Artifact Creature/5/5')).toBe(true); expect(names(H, 0, 'hand')).toEqual(['Serra Angel']);
});
test('Zimone: from the second time on a face-down permanent may be turned up', () => {
  const H = table(); put(H, 0, 'Zimone, Mystery Unraveler', 'bf', {}); setLib(H, 0, 'Serra Angel', 'Shock', 'Island'); const play = () => { seat(H).land = 0; const l = put(H, 0, 'Forest', 'hand'); act(H, 0, 'land', { id: l.id }); finish(H); };
  play(); pick(H, 0, 'Serra Angel'); finish(H); expect(downs(H)).toHaveLength(1); expect(names(H, 0, 'gy')).toEqual(['Shock']);
  play(); pick(H, 0, 'None'); finish(H); expect(downs(H)).toHaveLength(1); play(); pick(H, 0, 'Serra Angel'); finish(H); expect(downs(H)).toHaveLength(0);
});
test('Deathmist Raptor: may come back, face up or face down', () => {
  for (const way of ['Face up', 'Face down', null]) {
    const H = table(), d = put(H, 0, 'Deathmist Raptor', 'gy'), a = fd(H, 0, 'Serra Angel'); turnUpBy(H, a, 'a3WW|'); finish(H); expect(options(H)).toEqual(['Yes', 'Decline']); pick(H, 0, way ? 'Yes' : 'Decline'); finish(H);
    if (way) { pick(H, 0, way); finish(H); expect(at(H, d)).toBe('bf'); expect(now(H, d).vr).toBe(way === 'Face down' ? 'fd' : undefined); } else expect(at(H, d)).toBe('gy');
  }
});
test('Looking at face-down creatures: for the one who may, and only for that player', () => {
  const H = table(), a = fd(H, 1, 'Serra Angel'), b = fd(H, 2, 'Hill Giant'); expect(seen(H, 0, 1, a)).not.toBe('Serra Angel');
  const s = put(H, 0, 'Smoke Teller'); turnUpBy(H, s, 'a1U|'); target(H, a); finish(H); expect(seen(H, 0, 1, a)).toBe('Serra Angel'); expect(seen(H, 0, 2, b)).not.toBe('Hill Giant'); expect(seen(H, 2, 1, a)).not.toBe('Serra Angel');
  put(H, 0, 'Keeper of the Lens'); expect(seen(H, 0, 2, b)).toBe('Hill Giant'); expect(seen(H, 3, 2, b)).not.toBe('Hill Giant'); expect(JSON.stringify(H.view(3).log || [])).not.toContain('the face-down card is');
});
test('Lumbering Laundry: until end of turn', () => {
  const H = table(), a = fd(H, 1, 'Serra Angel'), s = put(H, 0, 'Lumbering Laundry'); turnUpBy(H, s, 'a2|'); finish(H); expect(seen(H, 0, 1, a)).toBe('Serra Angel'); H.G.turns++; expect(seen(H, 0, 1, a)).not.toBe('Serra Angel');
});
test('Karlov Watchdog: a person can’t turn anything up in that player’s turn', () => {
  const H = table(), a = fd(H, 0, 'Serra Angel'); put(H, 1, 'Karlov Watchdog'); H.G.active = 1; turnUpBy(H, a, 'a3WW|'); expect(now(H, a).vr).toBe('fd'); H.G.active = 0; turnUpBy(H, a, 'a3WW|'); expect(now(H, a).vr).toBeUndefined();
});
test('Skirk Alarmist: an instant card stays down; Showstopping Surprise hits all others', () => {
  const H = table(), s = put(H, 0, 'Skirk Alarmist'), a = fd(H, 0, 'Shock'); activate(H, s, 'a|T'); target(H, a); finish(H); expect(now(H, a).vr).toBe('fd');
  const J = table(), x = fd(J, 0, 'Serra Angel'), y = put(J, 0, 'Grizzly Bears'), z = put(J, 1, 'Hill Giant'); cast(J, 'Showstopping Surprise'); target(J, x); finish(J);
  expect(now(J, x).vr).toBeUndefined(); expect(at(J, y)).toBe('gy'); expect(at(J, z)).toBe('gy');
});
test('Kozilek: up to two players each choose two cards of their own hand', () => {
  const H = table(); for (const s of [0, 1]) for (const k of ['Shock', 'Forest', 'Duress']) put(H, s, k, 'hand'); setLib(H, 0, ...Array(9).fill('Island'));
  cast(H, 'Kozilek, the Broken Reality'); answer(H, 'pk', { ids: ['P0', 'P1'] }); finish(H);
  for (let n = 0; n < 8 && options(H).length; n++) { pick(H, H.G.prompts[0].h, 0); finish(H); }
  expect(downs(H)).toHaveLength(2); expect(downs(H, 1)).toHaveLength(2); expect(names(H, 0, 'hand').filter(k => k === 'Island')).toHaveLength(4);
});
test('Yedora: may return it; Unblinking Bleb scries', () => {
  const H = table(); put(H, 0, 'Yedora, Grave Gardener'); const a = put(H, 0, 'Serra Angel'); cast(H, 'Murder'); target(H, a); finish(H); yes(H);
  expect(now(H, a)?.fdk).toContain('Forest'); pool0(H, {}); act(H, 0, 'tap', { id: a.id }); expect(seat(H).pool.G).toBe(1);
});
test('A spectator gets a view while a card lies face down, without its name', () => {
  const H = table(); put(H, 0, 'Ruthless Ripper', 'bf', { vr: 'fd' }); put(H, 1, 'Keeper of the Lens');
  expect(JSON.stringify(H.view(-1))).not.toContain('Ruthless'); expect(JSON.stringify(H.view(2))).not.toContain('Ruthless');
  expect(JSON.stringify(H.view(1))).toContain('Ruthless');
});
