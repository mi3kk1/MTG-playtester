// Requests 309 and 310 with a person: choosing a card name and what looks for it.
import { test, expect } from 'bun:test';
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

test('Pithing Needle: any name, but only a real one', () => {
  const H = table();
  const t = put(H, 1, 'Prodigal Sorcerer');
  put(H, 1, 'Shock', 'hand');
  cast(H, 'Pithing Needle');
  calm(H);
  const P = H.view(0).prompts[0];
  expect(P.names).toBe('');
  expect(P.options).toContain('Prodigal Sorcerer');
  expect(P.options).not.toContain('Shock'); // a card in a hand is no suggestion
  expect(JSON.stringify(H.view(1).prompts)).not.toContain('names');
  expect(say(H, 'No such card')).toBeTruthy();
  expect(H.G.prompts[0].t).toBe('rulePick');
  say(H, 'prodigal sorcerer');
  const n = H.G.players[0].bf.find(i => i.k === 'Pithing Needle');
  expect(n.nmd).toBe('Prodigal Sorcerer');
  expect(now(H, t)).toBeTruthy();
});

test('Meddling Mage: a land name is refused', () => {
  const H = table();
  cast(H, 'Meddling Mage');
  calm(H);
  expect(H.G.prompts[0].names).toBe('nonLand');
  expect(say(H, 'Forest')).toBeTruthy();
  expect(H.G.prompts.length).toBe(1);
  say(H, 'Lightning Bolt');
  put(H, 0, 'Lightning Bolt', 'hand');
  pool(H);
  const b = seat(H).hand.find(i => i.k === 'Lightning Bolt');
  act(H, 0, 'cast', { id: b.id, o: {} });
  settle(H);
  expect(names(H, 0, 'hand')).toContain('Lightning Bolt');
});

test('Sorcerous Spyglass: look at the hand, only you see it', () => {
  const H = table();
  put(H, 1, 'Shock', 'hand');
  cast(H, 'Sorcerous Spyglass');
  calm(H);
  for (let n = 0; n < 3 && H.G.prompts[0]?.names == null; n++) { act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: H.G.prompts[0].options.findIndex(o => o === H.G.players[1].name) }); settle(H); }
  expect(H.view(0).prompts[0].privateHand.names).toContain('Shock');
  expect(JSON.stringify(H.view(1).prompts) + JSON.stringify(H.view(2).prompts)).not.toContain('Shock');
  say(H, 'Shock');
  expect(H.G.players[0].bf.find(i => i.k === 'Sorcerous Spyglass').nmd).toBe('Shock');
});

test('Demonic Consultation: the card you name comes to your hand', () => {
  const H = table();
  seat(H).lib.length = 0;
  for (const k of ['Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp', 'Swamp', 'Island', 'Hill Giant', 'Forest']) put(H, 0, k, 'lib');
  const L = seat(H).lib.map(i => i.k);
  cast(H, 'Demonic Consultation');
  calm(H);
  say(H, 'Hill Giant');
  calm(H);
  expect(names(H, 0, 'hand')).toContain('Hill Giant');
  expect(size(H, 0, 'ex')).toBe(L.indexOf('Hill Giant'));
  expect(size(H, 0, 'lib')).toBe(L.length - L.indexOf('Hill Giant') - 1);
});

test('Memoricide: an opponent, all three zones', () => {
  const H = table();
  for (const z of ['gy', 'hand', 'lib']) put(H, 1, 'Shock', z);
  cast(H, 'Memoricide');
  for (let n = 0; n < 8 && (first(H) || H.G.prompts.length); n++) {
    if (H.G.prompts[0]?.names != null) say(H, 'Shock');
    else if (first(H)) act(H, 0, 'tp', { t: first(H).id, p: 1 });
    calm(H);
  }
  for (const z of ['gy', 'hand', 'lib']) expect(names(H, 1, z)).not.toContain('Shock');
  expect(names(H, 1, 'ex').filter(k => k === 'Shock').length).toBe(3);
});

test('Unmoored Ego cannot be aimed at yourself', () => {
  const H = table();
  put(H, 0, 'Shock', 'gy');
  cast(H, 'Unmoored Ego');
  for (let n = 0; n < 8 && (first(H) || H.G.prompts.length); n++) {
    if (H.G.prompts[0]?.names != null) say(H, 'Shock');
    else if (first(H)) { act(H, 0, 'tp', { t: first(H).id, p: 0 }); if (first(H)?.f.op === 'xnn') act(H, 0, 'tp', { t: first(H).id, p: 2 }); }
    calm(H);
  }
  expect(names(H, 0, 'gy')).toContain('Shock');
});

test('Cursed Scroll: 2 damage only when the name fits', () => {
  const H = table();
  const s = put(H, 0, 'Cursed Scroll');
  seat(H).hand.length = 0;
  put(H, 0, 'Shock', 'hand');
  const run = name => {
    pool(H);
    now(H, s).tap = 0;
    now(H, s).used = 0;
    activate(H, s, 'a3|T');
    for (let n = 0; n < 8 && (first(H) || H.G.prompts.length); n++) {
      if (H.G.prompts[0]?.names != null) say(H, name);
      else if (first(H)) act(H, 0, 'tp', { t: first(H).id, p: 1 });
      calm(H);
    }
  };
  const l = life(H, 1);
  run('Forest');
  expect(life(H, 1)).toBe(l);
  run('Shock');
  expect(life(H, 1)).toBe(l - 2);
  expect(names(H, 0, 'hand')).toEqual(['Shock']);
});

// ---- request 310: sizes that count something, and staples ----
const aimP = (H, p) => { for (let n = 0; n < 4 && first(H); n++) act(H, 0, 'tp', { t: first(H).id, p }); settle(H); };

test('Veil of Summer: you can’t be the target of a black spell this turn', () => {
  const H = table();
  cast(H, 'Veil of Summer');
  calm(H);
  const me = seat(H);
  expect(me.pst.some(e => e.f === 'c')).toBe(true);
  put(H, 1, 'Mind Rot', 'hand');
  expect(H.G.players[0].bf.every(i => (i.gx || []).some(x => x.startsWith('N:hxf')))).toBe(true);
});

test('Banefire with X 5 can’t be countered, the player aims', () => {
  const H = table();
  put(H, 0, 'Banefire', 'hand');
  pool(H);
  const l = life(H, 1), b = seat(H).hand.find(i => i.k === 'Banefire');
  act(H, 0, 'cast', { id: b.id, o: { x: 5, xv: 5 }, x: 5, xv: 5 });
  aimP(H, 1);
  calm(H);
  expect(names(H, 0, 'gy')).toContain('Banefire');
  expect(life(H, 1)).toBeLessThan(l);
});

test('Jace −12: the player picks whose library goes', () => {
  const H = table();
  const j = put(H, 0, 'Jace, the Mind Sculptor');
  now(H, j).loy = 12;
  put(H, 2, 'Shock', 'hand');
  loyalty(H, j, 'L-12');
  aimP(H, 2);
  calm(H);
  expect(size(H, 2, 'hand')).toBe(0);
  expect(names(H, 2, 'lib')).toContain('Shock');
  expect(size(H, 1, 'lib')).toBeGreaterThan(10);
});

test('Nissa +1: only your own noncreature land, untapped and awake', () => {
  const H = table();
  const n = put(H, 0, 'Nissa, Who Shakes the World'), f = put(H, 0, 'Forest'), o = put(H, 1, 'Forest');
  now(H, n).loy = 5;
  now(H, f).tap = 1;
  loyalty(H, n, 'L+1');
  act(H, 0, 'tg', { t: first(H).id, id: o.id });
  expect(first(H)).toBeTruthy();
  act(H, 0, 'tg', { t: first(H).id, id: f.id });
  calm(H);
  expect(now(H, f).tap).toBeFalsy();
  expect(now(H, f).p1).toBe(3);
});

test('Winds of Abandon: the opponent gets the land', () => {
  const H = table();
  const g = put(H, 1, 'Hill Giant');
  cast(H, 'Winds of Abandon');
  if (first(H)) act(H, 0, 'tg', { t: first(H).id, id: g.id });
  settle(H);
  calm(H);
  expect(names(H, 1, 'bf')).not.toContain('Hill Giant');
});

test('Kindred Charge asks for the type', () => {
  const H = table();
  put(H, 0, 'Goblin Piker');
  put(H, 0, 'Hill Giant');
  put(H, 0, 'Kindred Charge', 'hand');
  pool(H);
  act(H, 0, 'cast', { id: seat(H).hand.find(i => i.k === 'Kindred Charge').id, o: {} });
  expect(H.G.prompts[0].t).toBe('cty');
});

test('Wrenn and Seven 0: the player chooses the lands', () => {
  const H = table();
  const w = put(H, 0, 'Wrenn and Seven');
  now(H, w).loy = 5;
  seat(H).hand.length = 0;
  for (const k of ['Forest', 'Island', 'Shock']) put(H, 0, k, 'hand');
  loyalty(H, w, 'L+0');
  const hand = Object.fromEntries(seat(H).hand.map(i => [i.k, i.id]));
  act(H, 0, 'pk', { t: first(H).id, ids: [hand.Island] });
  settle(H);
  calm(H);
  expect(names(H, 0, 'hand').sort()).toEqual(['Forest', 'Shock']);
  expect(H.G.players[0].bf.find(i => i.k === 'Island').tap).toBeTruthy();
});

test('a Clone of Meddling Mage names a card of its own', () => {
  const H = table();
  cast(H, 'Meddling Mage'); drive(H);
  act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 'Opt' }); calm(H);
  const mage = H.G.players[0].bf.find(i => i.k === 'Meddling Mage');
  cast(H, 'Clone'); settle(H); answer(H, 'tg', { id: mage.id }); drive(H);
  expect(H.G.prompts[0].names).toBe('nonLand');
  act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: 'Shock' }); calm(H);
  expect(H.G.players[0].bf.map(i => i.nmd)).toEqual(['Opt', 'Shock']);
});

test('Wall of Mourning hides all three cards even from spectators', () => {
  const H = table();
  top(H, 0, 'Shivan Dragon');
  cast(H, 'Wall of Mourning');
  calm(H);
  expect(H.G.players[0].ex[0].k).toBe('Shivan Dragon');
  for (const seat of [-1, 0, 1, 2, 3]) {
    expect(H.view(seat).players[0].ex.map(i => i.k)).toEqual(Array(3).fill('Face-down card'));
  }
});

test('Pithing Needle never suggests a face-down exile, including one seen by seat zero', () => {
  const H = table();
  Object.assign(H.G, { active: 1, mine: 2 });
  put(H, 2, 'Shivan Dragon', 'ex', { fdx: 0 });
  put(H, 2, 'Hill Giant', 'ex');
  expect(H.view(0).players[2].ex[0].k).toBe('Shivan Dragon');
  const needle = put(H, 1, 'Pithing Needle', 'hand');
  H.G.players[1].pool = { C: 1 };
  expect(act(H, 1, 'cast', { id: needle.id, o: {} })).toBe('');
  calm(H);
  const options = H.view(1).prompts[0].options;
  expect(options).toContain('Hill Giant');
  expect(options).not.toContain('Shivan Dragon');
});
