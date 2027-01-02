// Abilities that only work as a sorcery (E12: loyalty, equip, level up, outlast, scavenge, encore) and reconfigure (E13), with a person at the table and for the computer.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'SORCERY', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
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
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };
const life = H => H.G.players.map(p => p.life);
const aims = (H, a) => act(H, 0, 'tp' in a ? 'tp' : 'tg', { t: first(H).id, ...('tp' in a ? { p: a.tp } : { id: a.id }) });
function pick(H, label) {
  const P = H.G.prompts[0];
  expect(P?.t).toBe('rulePick');
  const n = P.options.findIndex(o => o.startsWith(label));
  expect(n).toBeGreaterThanOrEqual(0);
  expect(act(H, 0, 'rulePick', { seq: P.seq, pick: n })).toBe('');
}
const abil = (H, i, tr) => { pool(H); return act(H, 0, 'abil', { id: i.id, tr, o: {} }); };
const on = (H, i) => H.G.players.some(p => p.bf.some(x => x.id === i.id));
const get = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id);
const name = (H, i) => H.card(get(H, i)).n;
const tokens = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.tk || i.t != null).length;
const owner = (H, i) => H.G.players.find(p => p.bf.some(x => x.id === i.id))?.i;
const lib = (H, seat, ...L) => { H.G.players[seat].lib = []; return L.map(k => put(H, seat, k, 'lib')); };

const theirs = H => Object.assign(H.G, { active: 1, mine: 0, step: 'declareAttackers', tasks: [{ t: 'stp', k: 4, p: 0, w: [0] }] }); // seat 0 may respond
const mine = H => Object.assign(H.G, { active: 0, mine: 1, step: 'precombatMain', stack: [], prompts: [], tasks: [] });
const began = H => H.G.players[0].tr.length + H.G.stack.length;
const CARDS = [["Bonesplitter", 'q1|'], ['Ajani Goldmane', 'L+1'], ['Ainok Bond-Kin', 'a1W|T'], ['Student of Warfare', 'aW|'], ['Slitherhead', 'g0|X', 'gy'], ['Amphin Mutineer', 'g4UU|X', 'gy'], ['Komainu Battle Armor', 'q4|'], ['Fell Gravship', 'a|&T!Creature!1']];

for (const [k, tr, z = 'bf'] of CARDS) test(`E12 ${k}: in your own main phase with an empty stack only`, () => {
  if (z === 'bf') expect(tried(k, tr, k.startsWith('Ajani') ? { loy: 4 } : {})).toBe(false);
  const H = table();
  put(H, 0, 'Grizzly Bears');
  const i = put(H, 0, k, z, k.startsWith('Ajani') ? { loy: 4 } : {}), n = H.G.players[0].life;
  H.G.cb = { p: 0, atks: [], bl: {} }; // your own combat
  abil(H, i, tr);
  expect(began(H)).toBe(0);
  expect(i.loy ?? 4).toBe(4);
  expect(!!i.tap).toBe(false);
  H.G.cb = null;
  mine(H);
  const before = JSON.stringify(H.G.players[0]);
  expect(abil(H, i, tr)).toBe('');
  expect(began(H) > 0 || JSON.stringify(H.G.players[0]) !== before).toBe(true);
  expect(H.G.players[0].life).toBe(n);
});

// a fresh table in the opponent's combat; answers whether the ability was accepted
function tried(k, tr, extra = {}, others = [], when = theirs) {
  const H = table();
  put(H, 0, 'Grizzly Bears');
  for (const o of others) put(H, 0, o);
  const i = put(H, 0, k, 'bf', extra);
  when(H);
  pool(H);
  expect(act(H, 0, 'abil', { id: i.id, tr, o: {} })).toBe(''); // it is this player's decision: only the rule may refuse it
  return (began(H) > 0 || !!i.used);
}

test('E12 other abilities still work at any time', () => {
  expect(tried('Prodigal Sorcerer', 'a|T')).toBe(true);
  expect(tried('Cranial Plating', 'aBB|')).toBe(true); // "{B}{B}: Attach" is no equip ability
  expect(tried('Cranial Plating', 'q1|')).toBe(false);
});

test('E12 cards that allow it: Leonin Shikari, Forge Anew, Teferi, The Wandering Emperor', () => {
  const combat = H => { mine(H); H.G.cb = { p: 0, atks: [], bl: {} }; };
  expect(tried('Teferi, Master of Time', 'L+1', { loy: 3 })).toBe(true);
  expect(tried('Ajani Goldmane', 'L+1', { loy: 4 }, ['Teferi, Master of Time'])).toBe(false); // Teferi's text is about Teferi
  expect(tried('The Wandering Emperor', 'L-1', { loy: 4, ent: 3 })).toBe(true);
  expect(tried('The Wandering Emperor', 'L-1', { loy: 4, ent: 2 })).toBe(false);
  expect(tried('Bonesplitter', 'q1|', {}, ['Forge Anew'])).toBe(false); // during your turn only
  expect(tried('Bonesplitter', 'q1|', {}, ['Forge Anew'], combat)).toBe(true);
  expect(tried('Bonesplitter', 'q1|', {}, [], combat)).toBe(false);
  expect(tried('Bonesplitter', 'q1|', {}, ['Leonin Shikari'])).toBe(true);
  expect(tried('Ajani Goldmane', 'L+1', { loy: 4 }, ['Leonin Shikari'])).toBe(false);
}, 20000);

test('E13 reconfigure: no creature while attached, and it can come off again', () => {
  const H = table(), k = put(H, 0, 'Komainu Battle Armor'), b = put(H, 0, 'Grizzly Bears');
  expect(H.card(k).cr).toBe(true);
  abil(H, k, 'a4|');
  expect(began(H)).toBe(0); // nothing to come off from
  expect(abil(H, k, 'q4|')).toBe('');
  settle(H);
  aims(H, { id: b.id });
  settle(H);
  expect(get(H, k).at).toBe(b.id);
  expect(H.card(k).cr).toBe(false);
  expect(H.card(k).t).toBe('Artifact Equipment');
  expect(abil(H, k, 'a4|')).toBe('');
  settle(H);
  expect(get(H, k).at == null).toBe(true);
  expect(H.card(k).cr).toBe(true);
  expect(H.card(k).t).toContain('Creature');
});

test('E13 reconfigure: it is a creature again when its creature dies', () => {
  const H = table(), b = put(H, 0, 'Grizzly Bears'), k = put(H, 0, 'Komainu Battle Armor', 'bf', { at: b.id }), o = put(H, 0, 'Bonesplitter', 'bf', { at: b.id });
  H.G.at = 1;
  expect(H.card(k).cr).toBe(false);
  cast(H, 'Murder');
  settle(H);
  aims(H, { id: b.id });
  settle(H);
  expect(on(H, b)).toBe(false);
  expect(get(H, k).at == null).toBe(true);
  expect(H.card(k).cr).toBe(true);
  expect(H.card(o).cr).toBeFalsy();
});

test('transmute works only as a sorcery; the free choice of a trigger asks without a price', () => {
  const H = table(), i = put(H, 0, 'Dizzy Spell', 'hand'), tr = H.card(i).fx.find(f => f.op === 'U').tr;
  theirs(H);
  pool(H);
  act(H, 0, 'cycle', { id: i.id, tr, g: {} });
  expect(H.G.players[0].hand.some(x => x.id === i.id)).toBe(true);
  mine(H);
  pool(H);
  expect(act(H, 0, 'cycle', { id: i.id, tr, g: {} })).toBe('');
  expect(H.G.players[0].gy.some(x => x.id === i.id)).toBe(true);

  const T = table(), v = put(T, 0, 'Vengevine', 'gy');
  cast(T, 'Grizzly Bears');
  settle(T);
  cast(T, 'Grizzly Bears');
  settle(T);
  expect(T.G.prompts[0].title).toBe('Vengevine — use its ability?');
  pick(T, 'Yes');
  settle(T);
  expect(on(T, v)).toBe(true);
});
