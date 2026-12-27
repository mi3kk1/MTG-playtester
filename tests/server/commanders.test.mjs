// Commanders with their own mechanics (src/engine/lasting-effects.js), played by a person through the server commands.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

const ME = 2;
function table() {
  const H = makeHost();
  H.start({ code: 'CMDR47', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  Object.assign(H.G, { op: 0, active: ME, turns: 3, mine: ME + 1, prompts: [], tasks: [], step: 'precombatMain' });
  for (const p of H.G.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], pool: {}, stops: undefined });
  return H;
}
function put(H, seat, k, z = 'bf', x = {}) {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat, ...x };
  g.players[seat][z].push(i);
  return i;
}
const send = (H, seat, n, a = {}) => expect(H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a })).toBe('');
const names = (H, L) => L.map(i => H.card(i).n);
// answering a question replays the effect on a copy of the game, so permanents are looked up again
const byId = (H, id) => H.G.players.flatMap(p => p.bf).find(i => i.id === id);
const now = (H, i) => byId(H, i.id);
// answer everything that comes up until the stack is empty: tg names the target, pick answers a question,
// pay decides about "you may pay"
function settle(H, { tg, pick = () => 0, pay = true, until = () => false, g } = {}) {
  const asked = [];
  for (let n = 0; n < 80; n++) {
    H.drive();
    if (until()) return asked;
    const P = H.G.prompts[0];
    if (P) {
      const V = H.view(P.h).prompts[0];
      asked.push(V.title || V.t);
      if (V.t === 'rulePick') send(H, P.h, 'rulePick', { seq: V.seq, pick: pick(V) });
      else return asked;
      continue;
    }
    const s = H.G.players.find(p => p.tr.length);
    if (s) {
      const t = s.tr[0];
      if (t.f.pay) send(H, s.i, pay ? 'trpay' : 'trdrop', { t: t.id, g });
      else if (tg != null) send(H, s.i, 'tg', { t: t.id, id: typeof tg === 'function' ? tg(t) : tg });
      else send(H, s.i, 'trdrop', { t: t.id });
      continue;
    }
    const w = H.G.priority;
    if (w) { send(H, w.seat, 'pass'); continue; }
    break;
  }
  return asked;
}
const abil = (H, i, op, g) => send(H, i.c, 'abil', { id: i.id, tr: H.card(i).fx.find(f => f.op === op).tr, g });
const cast = (H, i, o = {}) => send(H, i.c, 'cast', { id: i.id, o });
const option = text => V => { const k = V.options.findIndex(o => o.includes(text)); expect(k).toBeGreaterThanOrEqual(0); return k; };

test('Skrelv: the person chooses the target and the color', () => {
  const H = table(), s = put(H, ME, 'Skrelv, Defector Mite'), b = put(H, ME, 'Grizzly Bears');
  H.G.players[ME].pool = { W: 1 };
  abil(H, s, 'tgp');
  settle(H, { tg: b.id, pick: option('Black') });
  expect(now(H, b).gx).toEqual(['N:tox,1', 'N:hxf,Black,h', 'N:ub,Black']);
});

test('Venser: a spell on the stack or a permanent', () => {
  for (const spell of [true, false]) {
    const H = table(), v = put(H, ME, 'Venser, Shaper Savant', 'hand'), bear = put(H, 0, 'Grizzly Bears');
    const c = put(H, 1, 'Serra Angel', 'hand');
    H.G.players[1].hand = [];
    H.G.stack.push({ id: H.G.nid++, p: 1, c, fx: [] });
    H.G.priority = { id: H.G.stack[0].id, seat: ME, wait: 'stack', passed: [], seq: 1 };
    H.G.players[ME].pool = { U: 4 };
    cast(H, v);
    settle(H, { tg: bear.id, pick: V => (spell ? option('Serra Angel')(V) : 0) });
    expect(names(H, H.G.players[1].hand)).toEqual(spell ? ['Serra Angel'] : []);
    expect(names(H, H.G.players[1].bf)).toEqual(spell ? [] : ['Serra Angel']);
    expect(H.G.players[0].hand.some(i => i.id === bear.id)).toBe(!spell);
  }
});

test('Zada: copies of the spell for the others, not for an opponent’s creature', () => {
  const H = table(), z = put(H, ME, 'Zada, Hedron Grinder'), L = [0, 1].map(() => put(H, ME, 'Grizzly Bears')), foe = put(H, 0, 'Grizzly Bears');
  H.G.players[ME].pool = { G: 2 };
  cast(H, put(H, ME, 'Giant Growth', 'hand'));
  settle(H, { tg: z.id });
  expect([z, ...L, foe].map(i => now(H, i).mp || 0)).toEqual([3, 3, 3, 0]);
});

test('Feather: the spell comes back at the next end step', () => {
  const H = table(), f = put(H, ME, 'Feather, the Redeemed'), s = put(H, ME, 'Giant Growth', 'hand');
  H.G.players[ME].pool = { G: 1 };
  cast(H, s);
  settle(H, { tg: f.id });
  const p = H.G.players[ME];
  expect(p.ex.map(i => i.id)).toEqual([s.id]);
  expect(p.gy).toEqual([]);
  expect(H.G.nes.map(x => [x.id, x.act])).toEqual([[s.id, 'h']]);
});

test('Agrus Kos: pays for copies of an ability, or not', () => {
  for (const pay of [true, false]) {
    const H = table(), k = put(H, ME, 'Agrus Kos, Eternal Soldier'), b = put(H, ME, 'Grizzly Bears');
    const m = put(H, ME, 'Skrelv, Defector Mite');
    H.G.players[ME].pool = { W: 3 };
    abil(H, m, 'tgp');
    settle(H, { tg: k.id, pay, pick: option('Red') });
    expect(now(H, k).gx?.length).toBe(3);
    expect(now(H, b).gx?.length).toBe(pay ? 3 : undefined);
    expect(now(H, m).gx).toBeUndefined(); // "another target creature": Skrelv can't be a target of its own ability
  }
});

test('Charix: a spell needs two more mana, an ability does not', () => {
  const H = table(), c = put(H, 0, 'Charix, the Raging Isle'), bolt = put(H, ME, 'Murder', 'hand'), p = H.G.players[ME];
  put(H, 0, 'Grizzly Bears');
  p.pool = { B: 4 };
  cast(H, bolt);
  H.drive();
  H.onlineAct(ME, 'tg', { t: p.tr[0].id, id: c.id, decisionId: H.view(ME).decisionId });
  expect(p.pool.B).toBe(1);
  expect(p.tr.length).toBe(1);
  p.pool = { B: 2 };
  settle(H, { tg: c.id });
  expect(p.pool.B || 0).toBe(0);
  expect(byId(H, c.id)).toBeUndefined();
  const d = put(H, 0, 'Charix, the Raging Isle'), a = put(H, ME, 'Memnarch');
  p.pool = { U: 3 };
  abil(H, a, 'tgp');
  settle(H, { tg: d.id });
  expect(H.card(d).t).toContain('Artifact');
});

test('Jarad: the chosen Swamp and Forest', () => {
  const H = table(), p = H.G.players[ME], j = put(H, ME, 'Jarad, Golgari Lich Lord', 'gy');
  const s = put(H, ME, 'Swamp'), s2 = put(H, ME, 'Swamp'), f = put(H, ME, 'Forest');
  abil(H, j, 'i', { S: [s2.id, f.id] });
  settle(H);
  expect(p.hand.map(i => i.id)).toEqual([j.id]);
  expect(p.bf.map(i => i.id)).toEqual([s.id]);
  p.hand = []; p.gy = [];
  const j2 = put(H, ME, 'Jarad, Golgari Lich Lord', 'gy'), s3 = put(H, ME, 'Swamp');
  H.onlineAct(ME, 'abil', { id: j2.id, tr: 'g|&S!Swamp/Forest!2!!p', g: { S: [s.id, s3.id] }, decisionId: H.view(ME).decisionId });
  expect(p.bf.length).toBe(2); // two Swamps pay nothing
});

test('Akiri: the person chooses the Equipment', () => {
  const H = table(), a = put(H, ME, 'Akiri, Fearless Voyager'), b = put(H, ME, 'Grizzly Bears'), e = put(H, ME, 'Bonesplitter', 'bf', { at: b.id });
  H.G.at = 1; // something is attached
  H.G.players[ME].pool = { W: 2 };
  abil(H, now(H, a), 'ueq');
  settle(H, { pick: option('Decline') });
  expect(now(H, e).at).toBe(b.id);
  expect(now(H, b).tap || 0).toBe(0);
  abil(H, now(H, a), 'ueq');
  settle(H, { pick: option('Bonesplitter') });
  expect(now(H, e).at == null).toBe(true);
  expect(now(H, b).tap).toBe(1);
});

test('Slobad: the mana pays an artifact spell and nothing else', () => {
  const H = table(), p = H.G.players[ME], s = put(H, ME, 'Slobad, Iron Goblin'), x = put(H, ME, 'Karn, Silver Golem');
  abil(H, s, 'M', { S: [x.id] });
  expect(p.pool).toEqual({ 'R#artifact': 5 });
  const bear = put(H, ME, 'Goblin Piker', 'hand'), stone = put(H, ME, 'Mind Stone', 'hand');
  H.onlineAct(ME, 'cast', { id: bear.id, o: {}, decisionId: H.view(ME).decisionId });
  expect(p.hand.some(i => i.id === bear.id)).toBe(true);
  cast(H, stone);
  settle(H);
  expect(byId(H, stone.id)).toBeDefined();
});

test('Olivia: one discard pays for all three effects', () => {
  for (const pay of [true, false]) {
    const H = table(), p = H.G.players[ME];
    put(H, ME, 'Olivia, Mobilized for War');
    const b = put(H, ME, 'Grizzly Bears', 'hand'), l = [0, 1].map(() => put(H, ME, 'Forest', 'hand'));
    p.pool = { G: 2 };
    cast(H, b);
    settle(H, { pay, g: { D: [l[0].id] } });
    const i = byId(H, b.id);
    expect(i.p1 || 0).toBe(pay ? 1 : 0);
    expect(H.card(i).t.includes('Vampire')).toBe(pay);
    expect(p.hand.length).toBe(pay ? 1 : 2);
  }
});

test('Linvala: the person chooses the ability and the target', () => {
  const H = table(), l = put(H, ME, 'Linvala, Shield of Sea Gate'), b = put(H, ME, 'Grizzly Bears');
  abil(H, l, 'ckw');
  settle(H, { pick: option('ndestructible') });
  expect(byId(H, l.id)).toBeUndefined();
  expect(now(H, b).kw).toBe('I');
});

test('Ixhel: only you know the exiled card', () => {
  const H = table(), i = put(H, ME, 'Ixhel, Scion of Atraxa'), q = H.G.players[0];
  q.pm = { poison: 3 };
  q.lib.unshift({ id: H.G.nid++, objectId: H.G.nid++, k: 'Serra Angel', o: 0, c: 0 });
  H.G.players.forEach(p => (p.lib = p.lib.filter((c, k) => c.k !== 'Serra Angel' || (p === q && k === 0))));
  const top = q.lib[0].id;
  const g = H.G;
  g.stack.push({ id: g.nid++, p: ME, trig: 1, c: { ...i }, fx: H.card(i).fx.filter(f => f.op === 'xpc'), it: { id: i.id, g: g.nid++ } });
  g.priority = { id: g.stack[0].id, seat: ME, wait: 'stack', passed: [], seq: 1 };
  settle(H);
  expect(q.ex.map(c => c.id)).toEqual([top]);
  for (const seat of [-1, 0, 1, 3]) expect(JSON.stringify(H.view(seat))).not.toContain('Serra Angel');
  expect(JSON.stringify(H.view(ME))).toContain('Serra Angel');
});

test('Noyan Dar: may, target land, and it stays a creature', () => {
  const H = table(), p = H.G.players[ME], l = put(H, ME, 'Forest');
  put(H, ME, 'Noyan Dar, Roil Shaper');
  p.pool = { U: 3 };
  cast(H, put(H, ME, 'Divination', 'hand'));
  settle(H, { tg: l.id });
  expect(l.p1).toBe(3);
  expect(H.card(l).t).toContain('Elemental');
  expect(H.card(l).land).toBeTruthy();
});

test('Sigarda: an opponent’s effect asks for no sacrifice', () => {
  const H = table(), p = H.G.players[ME];
  put(H, ME, 'Sigarda, Host of Herons');
  put(H, ME, 'Grizzly Bears');
  H.G.active = 0;
  H.G.mine = 1;
  const e = put(H, 0, 'Innocent Blood', 'hand');
  H.G.players[0].pool = { B: 1 };
  cast(H, e);
  settle(H);
  expect(p.bf.length).toBe(2);
  expect(H.G.prompts).toEqual([]);
});

test('Moraug: a land in the main phase gives another combat, which untaps your creatures', () => {
  const H = table(), g = H.G, m = put(H, ME, 'Moraug, Fury of Akoum', 'bf', { tap: 1 });
  Object.assign(g, { atkd: g.turns });
  const f = put(H, ME, 'Mountain', 'hand');
  send(H, ME, 'land', { id: f.id });
  settle(H);
  expect([H.G.xc, H.G.xcu, now(H, m).tap]).toEqual([1, 1, 1]);
  send(H, ME, 'bc');
  settle(H);
  expect([H.G.xcu, now(H, m).tap || 0]).toEqual([0, 0]);
});

test('Feather: the card is back in hand after the end step', () => {
  const H = table(), f = put(H, ME, 'Feather, the Redeemed'), s = put(H, ME, 'Giant Growth', 'hand');
  H.G.players[ME].pool = { G: 1 };
  cast(H, s);
  settle(H, { tg: f.id });
  H.G.tasks.push({ t: 'end', p: ME });
  send(H, ME, 'end');
  settle(H, { until: () => H.G.active !== ME || H.G.players[ME].hand.some(i => i.id === s.id) });
  expect(H.G.players[ME].hand.some(i => i.id === s.id)).toBe(true);
});
