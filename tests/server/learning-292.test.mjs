// Requests 292 to 299: champion, replicate, awaken, earthbend, encore, incubate, manifest and cloak, Backgrounds. A person at the server.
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

test('Champion: the player chooses which creature goes into exile, or gives the champion up', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Hill Giant');
  cast(H, 'Changeling Titan'); calm(H);
  answer(H, 'tg', { id: b.id }); calm(H);
  expect(names(H, 0)).toEqual(['Changeling Titan', 'Grizzly Bears']); expect(names(H, 0, 'ex')).toEqual(['Hill Giant']);
  expect(now(H, a)).toBeTruthy();
});
test('Awaken: the land is chosen as the spell is cast; without the cost nobody asks', () => {
  const H = table(), l = put(H, 0, 'Forest'), m = put(H, 0, 'Island');
  cast(H, 'Coastal Discovery'); calm(H);
  expect(first(H)).toBeUndefined(); expect(size(H, 0, 'hand')).toBe(2);
  cast(H, 'Coastal Discovery', { o: { kick: 1 } });
  expect(first(H).f.op).toBe('bcr'); answer(H, 'tg', { id: m.id }); calm(H);
  expect(pw(H, m)).toBe(4); expect(pw(H, l)).toBe(0); expect(size(H, 0, 'hand')).toBe(4);
});
test('Awaken: the land is gone in response, the rest of the spell still happens', () => {
  const H = table(), l = put(H, 0, 'Forest'), g = put(H, 1, 'Hill Giant');
  cast(H, 'Ruinous Path', { o: { kick: 1 } });
  answer(H, 'tg', { id: g.id });
  const T = first(H); expect(T.f.op).toBe('bcr');
  act(H, 0, 'tg', { t: T.id, id: l.id });
  seat(H).bf = seat(H).bf.filter(i => i.id !== l.id); calm(H);
  expect(now(H, g)).toBeUndefined(); expect(size(H, 0)).toBe(0);
});
test('Replicate: the original and each copy may have another target', () => {
  const H = table(), T = ['Hill Giant', 'Grizzly Bears', 'Llanowar Elves'].map(k => put(H, 1, k)), l = life(H, 1);
  cast(H, 'Pyromatics', { o: { kick: 2 } });
  answer(H, 'tg', { id: T[2].id }); calm(H);
  for (let n = 0; n < 4 && first(H); n++) { answer(H, 'tp', { p: 1 }); calm(H); }
  expect(now(H, T[2])).toBeUndefined(); expect(life(H, 1)).toBe(l - 2);
});
test('Manifest dread: the player picks, nobody else sees the cards', () => {
  const H = table(); top(H, 0, 'Lightning Bolt'); top(H, 0, 'Serra Angel');
  cast(H, 'Manifest Dread'); calm(H);
  expect(H.G.prompts[0].t).toBe('rulePick');
  for (const s of [1, 2, 3]) expect(JSON.stringify(H.view(s))).not.toContain('Serra Angel');
  pick(H, 0, 'Lightning Bolt'); calm(H);
  expect(seat(H).bf[0]).toMatchObject({ k: 'Lightning Bolt', vr: 'fd', mf: 'm' }); expect(names(H, 0, 'gy')).toContain('Serra Angel');
  for (const s of [1, 2, 3]) expect(JSON.stringify(H.view(s))).not.toContain('Lightning Bolt');
  expect(JSON.stringify(H.view(0).G ?? H.view(0))).toContain('Lightning Bolt');
});
test('Manifest: turned face up for the mana cost; Scroll of Fate takes a card of the player’s choice', () => {
  const H = table(), s = put(H, 0, 'Scroll of Fate'); put(H, 0, 'Forest', 'hand'); put(H, 0, 'Serra Angel', 'hand');
  activate(H, s, 'a|T'); pick(H, 0, 'Serra Angel'); calm(H);
  const m = seat(H).bf.find(i => i.vr === 'fd'); expect(m.k).toBe('Serra Angel');
  pool0(H, { W: 5 }); activate(H, m, 'a3WW|'); calm(H);
  expect(now(H, m).vr).toBeUndefined();
});
test('Hauntwoods Shrieker only turns up a creature card', () => {
  const H = table(), s = put(H, 0, 'Hauntwoods Shrieker'), a = put(H, 0, 'Lightning Bolt', 'bf', { vr: 'fd', mf: 'm' }), b = put(H, 0, 'Serra Angel', 'bf', { vr: 'fd', mf: 'm' });
  for (const [i, up] of [[a, false], [b, true]]) {
    pool(H); activate(H, s, 'a1G|'); answer(H, 'tg', { id: i.id }); calm(H);
    expect(now(H, i).vr === undefined).toBe(up);
  }
});
test('Morph for a card from the hand', () => {
  const H = table(), g = put(H, 0, 'Gathan Raiders', 'bf', { vr: 'fd' });
  activate(H, g, 'a|&D!1'); expect(now(H, g).vr).toBe('fd');
  const c = put(H, 0, 'Forest', 'hand');
  activate(H, g, 'a|&D!1', { D: [c.id] }); calm(H);
  expect(now(H, g).vr).toBeUndefined(); expect(names(H, 0, 'gy')).toEqual(['Forest']);
});
test('Incubator: the token is transformed by its player, or as a target', () => {
  const H = table(); cast(H, 'Eyes of Gitaxias'); calm(H);
  let t = copies(H)[0]; expect(t.p1).toBe(3);
  pool0(H, { C: 2 }); activate(H, t, 'a2|'); calm(H);
  t = now(H, t); expect(t.p1).toBe(3); expect(JSON.stringify(H.view(1))).toContain('Phyrexian');
  cast(H, 'Eyes of Gitaxias'); calm(H);
  const u = copies(H).find(i => i.id !== t.id), v = put(H, 0, 'Elvish Vatkeeper'); pool(H);
  activate(H, v, 'a5|'); expect(first(H).f.op).toBe('itr');
  answer(H, 'tg', { id: t.id }); expect(first(H)?.f.op).toBe('itr'); // already a creature, no Incubator any more
  answer(H, 'tg', { id: u.id }); calm(H);
  expect(now(H, u).p1).toBe(6);
});
test('Earthbend: the land comes back tapped to the player', () => {
  const H = table(), l = put(H, 0, 'Forest'), other = put(H, 1, 'Forest');
  cast(H, 'Earthbending Lesson');
  answer(H, 'tg', { id: other.id }); expect(first(H)?.f.op).toBe('bcr');
  answer(H, 'tg', { id: l.id }); calm(H); expect(pw(H, l)).toBe(4);
  cast(H, 'Murder'); answer(H, 'tg', { id: l.id }); calm(H);
  expect(now(H, l)).toMatchObject({ tap: 1 }); expect(now(H, l).p1).toBeUndefined();
});
test('Encore: one token for each opponent, all can attack at once', () => {
  const H = table(), c = put(H, 0, 'Fin-Clade Fugitives', 'gy'); pool(H);
  act(H, 0, 'abil', { id: c.id, tr: 'g4G|E', g: {} }); calm(H);
  const T = copies(H); expect(T.map(i => i.mst.d).sort()).toEqual([1, 2, 3]);
  expect(names(H, 0, 'ex')).toEqual(['Fin-Clade Fugitives']);
  act(H, 0, 'atk', { A: T.map(i => ({ id: i.id, def: i.mst.d })) });
  expect(H.G.cb.atks.length).toBe(3);
});
test('Street Urchin: the commander gets the ability, other creatures don’t', () => {
  const H = table(); put(H, 0, 'Street Urchin');
  const c = put(H, 0, 'Grizzly Bears', 'bf', { cmd: 1 }), o = put(H, 0, 'Hill Giant'), l = life(H, 1); pool(H);
  activate(H, o, 'a1|&S!Creature/Artifact!1!o', { S: [c.id] }); expect(now(H, c)).toBeTruthy();
  activate(H, c, 'a1|&S!Creature/Artifact!1!o', { S: [o.id] }); answer(H, 'tp', { p: 1 }); calm(H);
  expect(now(H, o)).toBeUndefined(); expect(life(H, 1)).toBe(l - 1);
});
test('Relentless Dead: the price is the mana value of the chosen Zombie card, it is not returned for less', () => {
  for (const [n, back] of [[3, false], [4, true]]) {
    const H = table(), z = put(H, 0, 'Diregraf Captain', 'gy'), d = put(H, 0, 'Relentless Dead', 'bf', { dmg: 9 });
    lands(H, 'Swamp', n - 1);
    act(H, 0, 'pass'); settle(H);
    answer(H, 'trdrop', { g: '|' });
    expect(first(H).f.op).toBe('J');
    answer(H, 'trpay', { g: {}, tgs: [z.id] });
    expect(names(H, 0).includes('Diregraf Captain')).toBe(back);
  }
});
test('A land that became a creature can be flickered, a plain land can’t', () => {
  const H = table(); lands(H, 'Forest', 2);
  const [a, b] = H.G.players[0].bf;
  cast(H, 'Earthbending Lesson'); settle(H); answer(H, 'tg', { id: a.id }); calm(H);
  cast(H, 'Ephemerate'); settle(H);
  answer(H, 'tg', { id: b.id }); expect(first(H)).toBeTruthy(); // not a creature
  answer(H, 'tg', { id: a.id }); calm(H);
  expect(names(H, 0)).toEqual(['Forest', 'Forest']); // back once: the lesson doesn't return it again
  expect(now(H, a).objectId).not.toBe(a.objectId); expect(now(H, a).tap).toBeFalsy(); expect(now(H, a).p1).toBeUndefined();
});
test('Dai Li Indoctrination: a nonland permanent card, no instant', () => {
  const H = table(); put(H, 1, 'Opt', 'hand'); put(H, 1, 'Hill Giant', 'hand'); put(H, 1, 'Forest', 'hand');
  cast(H, 'Dai Li Indoctrination'); settle(H); answer(H, 'mo', { ids: [0] }); answer(H, 'tp', { p: 1 }); calm(H);
  expect(names(H, 1, 'gy')).toEqual(['Hill Giant']); expect(names(H, 1, 'hand')).toEqual(['Forest', 'Opt']);
});
