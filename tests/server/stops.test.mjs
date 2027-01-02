// Stops per phase and the "Moment!" window on the server: each human halts at the phases they chose, in turn order,
// until they pass; the clock passes for them; someone else's triggered ability waits for the Moment! window.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

const deck = k => ({ text: decks.preList(k) });
const table = () => {
  const H = makeHost();
  H.start({ code: 'STOP23', opts: { lvl: 0 }, players: [{ id: 'a', name: 'Ann', deck: deck('zul') }, { id: 'b', name: 'Ben', deck: deck('krenko') }, { id: null, name: 'Tal', ai: true, deck: deck('talrand') }] });
  return H;
};
const stopOf = G => { const t = G.tasks[0]; return !G.mine && !G.stack.length && t?.t === 'stp' && t.w?.length ? t : null; };
// the simplest decision for the seat that decides; at a stop: pass (and write down where)
function decide(H, s, seen) {
  const G = H.G, p = G.players[s], P = G.prompts[0];
  H.view(s);
  if (P && (P.h ?? 0) === s && !(P.t === 'block' && G.stack.length)) {
    if (P.t === 'legend') return ['legend', { id: P.ids[0] }];
    if (P.t === 'mull') return ['keep', {}];
    if (P.t === 'block') return ['blk', { bl: {} }];
    if (['disc', 'bottom', 'top'].includes(P.t)) return ['picked', { ids: p.hand.slice(0, P.n).map(i => i.id) }];
    if (P.t === 'tax' || P.t === 'w2') return [P.t === 'tax' ? 'taxno' : 'w2', { b: 0 }];
    if (P.t === 'due' || P.t === 'shock') return ['dueno', {}];
    if (P.t === 'bra') return ['braok', {}];
    if (P.t === 'rulePick') return ['rulePick', { seq: P.seq, pick: 0 }];
    G.op ??= 0; return ['skip', {}]; // needs operator mode
  }
  if (p.tr.length) return ['trdrop', { t: p.tr[0].id }];
  const it = G.stack.at(-1);
  if (it && !it.ok) return ['ok', {}];
  const st = stopOf(G);
  if (st && st.w[0] === s) { seen.push([st.p, st.k, s, G.turns]); return ['pass', {}]; }
  if (G.mine === s + 1) return ['end', {}];
  return ['skip', {}];
}

test('stops halt each human at the phases they chose, in turn order, until they pass', () => {
  const H = table(), seen = [];
  // Ann: Tal's upkeep and end step, her own end step, and her own main 1 (not possible on her own turn); Ben: Tal's end step and Ann's main 1
  expect(H.act(0, 'stops', { b: { 2: 2 | 64, 0: 64 | 8 } })).toBe('');
  expect(H.act(1, 'stops', { b: { 2: 64, 0: 8 }, m: 0 })).toBe('');
  expect(H.G.stops[0]).toEqual({ 0: 72, 2: 66 });
  let err = '';
  for (let n = 0; n < 3000 && !H.over && H.G.round <= 4; n++) {
    const s = H.owner();
    if (s == null) { H.drive(); continue; }
    const [c, a] = decide(H, s, seen), e = H.act(s, c, a);
    if (e) { err = `${c}: ${e}`; break; }
    H.drive();
  }
  expect(err).toBe('');
  const at = (p, k, s) => seen.filter(x => x[0] === p && x[1] === k && x[2] === s).length;
  const turns = p => new Set(seen.filter(x => x[0] === p).map(x => x[3])).size;
  expect(at(2, 1, 0)).toBeGreaterThan(0);              // Ann at Tal's upkeep
  expect(at(2, 6, 0)).toBe(at(2, 6, 1));                // both at Tal's end step
  expect(at(2, 6, 0)).toBeGreaterThan(0);
  expect(at(0, 6, 0)).toBeGreaterThan(0);              // Ann at her own end step
  expect(at(0, 3, 0)).toBe(0);                         // never in her own main phase
  expect(at(0, 3, 1)).toBeGreaterThan(0);              // Ben at the end of Ann's main 1
  expect(at(1, 6, 0) + at(1, 1, 0) + at(1, 3, 0)).toBe(0); // nobody chose stops in Ben's turn
  // in Tal's end step Ann (next in turn order after Tal) comes before Ben
  const k = seen.findIndex(x => x[0] === 2 && x[1] === 6);
  expect(seen[k][2]).toBe(0);
  expect(seen[k + 1][2]).toBe(1);
  expect(turns(2)).toBeGreaterThan(0);
});

test('only the seat at the stop may pass; the clock passes for it', () => {
  const H = table(), seen = [];
  H.act(1, 'stops', { b: { 0: 2, 2: 2 } }); // Ben: upkeep of Ann and Tal
  let st = null;
  for (let n = 0; n < 2000 && !H.over && !st; n++) {
    const s = H.owner();
    st = stopOf(H.G);
    if (st) break;
    if (s == null) { H.drive(); continue; }
    const [c, a] = decide(H, s, seen);
    H.act(s, c, a);
    H.drive();
  }
  expect(st?.w).toEqual([1]);
  expect(H.owner()).toBe(1);
  expect(H.act(0, 'pass', {})).toBe('It is not your decision right now.');
  expect(H.passStop(0)).toBe(false);
  expect(H.passStop(1)).toBe(true);
  H.drive();
  expect(H.G.players[1].ai).toBeFalsy(); // passing at a stop does not hand the seat to the computer
});

test('stop settings are checked: bits, seats and seconds', () => {
  const H = table();
  H.act(0, 'stops', { b: { 1: 999, 2: 'x', 7: 4, 0: 64 }, m: 99 });
  expect(H.G.stops[0]).toEqual({ 0: 64 });
  expect(H.G.mom[0]).toBe(10);
});

test('"Moment!": someone else\'s triggered ability waits for the window, which can be passed, used or run out', () => {
  const H = table(), seen = [];
  for (let n = 0; n < 200 && H.G.prompts.length; n++) { const s = H.owner(); const [c, a] = decide(H, s, seen); H.act(s, c, a); H.drive(); }
  H.act(1, 'stops', { b: {}, m: 3 }); // Ben wants 3 seconds, Ann none
  const G = H.G, tal = G.players[2], src = tal.cmd[0] || tal.lib[0];
  // without anything to answer with nobody waits; Ben gets a Lightning Bolt and a Mountain
  const lone = { id: G.nid++, p: 2, c: { ...src }, trig: 1, ab: 0, fx: [], ai: 1, it: {} };
  G.players[1].hand = G.players[1].hand.filter(i => !/Instant/.test(H.card(i).t || '') && !H.card(i).kw?.includes('f'));
  G.players[1].bf = G.players[1].bf.filter(i => !i.tap);
  for (const i of G.players[1].bf) i.tap = 1;
  G.stack.push(lone);
  expect(H.drive()).not.toBe('moment');
  expect(G.stack.includes(lone)).toBe(false);
  G.players[1].bf.push({ id: G.nid++, k: 'Mountain', o: 1, c: 1 });
  G.players[1].hand.push({ id: G.nid++, k: 'Lightning Bolt', o: 1, c: 1 });
  const trig = () => { G.stack.push({ id: G.nid++, p: 2, c: { ...src }, trig: 1, ab: 0, fx: [], ai: 1, it: {} }); return G.stack.at(-1); };
  let it = trig();
  expect(H.drive()).toBe('moment');
  expect(it.mw).toEqual([1]);
  const ms = H.momentArm();
  expect(ms).toBeGreaterThan(2500);
  expect(ms).toBeLessThanOrEqual(3000);
  expect(H.view(1).stack.at(-1).mwl).toBeGreaterThan(0);
  expect(H.act(0, 'mpass', {})).toBe(''); // Ann has no window: nothing changes
  expect(G.stack.at(-1)).toBe(it);
  expect(H.act(1, 'mpass', {})).toBe('');
  H.drive();
  expect(G.stack.includes(it)).toBe(false);
  // "Moment!" gives Ben the decision on it
  it = trig();
  expect(H.drive()).toBe('moment');
  expect(H.act(1, 'moment', {})).toBe('');
  expect(H.drive()).toBe('stack');
  expect(H.owner()).toBe(1);
  H.act(1, 'ok', {});
  H.drive();
  expect(G.stack.includes(it)).toBe(false);
  // the time runs out
  it = trig();
  expect(H.drive()).toBe('moment');
  H.momentArm();
  expect(H.momentEnd()).toBe(false);
  it.mwe = Date.now() - 1;
  expect(H.momentEnd()).toBe(true);
  H.drive();
  expect(G.stack.includes(it)).toBe(false);
  // online, a spell opens the same window (not only triggered abilities)
  G.stack.push({ id: G.nid++, p: 2, c: { ...src }, fx: [], ai: 1, it: {} });
  it = G.stack.at(-1);
  expect(H.drive()).toBe('moment');
  expect(it.mw).toEqual([1]);
  H.act(1, 'mpass', {});
  H.drive();
  expect(G.stack.includes(it)).toBe(false);
  // his own triggers and Moment! 0 open no window
  H.act(1, 'stops', { b: {}, m: 0 });
  it = trig();
  H.drive();
  expect(G.stack.includes(it)).toBe(false);
});

test('"Moment!": identical triggers of one card put on the stack together share one window', () => {
  const H = table(), seen = [];
  for (let n = 0; n < 200 && H.G.prompts.length; n++) { const s = H.owner(); const [c, a] = decide(H, s, seen); H.act(s, c, a); H.drive(); }
  H.act(1, 'stops', { b: {}, m: 3 });
  const G = H.G, tal = G.players[2], src = tal.cmd[0] || tal.lib[0], other = tal.lib[1];
  G.players[1].bf.push({ id: G.nid++, k: 'Mountain', o: 1, c: 1 }); // Ben can answer, so the window opens
  G.players[1].hand.push({ id: G.nid++, k: 'Lightning Bolt', o: 1, c: 1 });
  // Noxious Ghoul and 13 Zombies: 13 times the same trigger at once, and one other trigger below them
  const fx = [{ op: 'W', a: ['c', '-1', 'A', 'nonZombie'] }];
  const low = { id: G.nid++, p: 2, c: { ...other }, trig: 1, ab: 0, fx: [], ai: 1, it: {} };
  G.stack.push(low);
  for (let k = 0; k < 13; k++) G.stack.push({ id: G.nid++, p: 2, c: { ...src }, trig: 1, ab: 0, fx, ai: 1, it: {} });
  expect(H.drive()).toBe('moment');
  expect(H.act(1, 'mpass', {})).toBe('');
  // the other 12 resolve without a window of their own; the different trigger below gets its own window again
  expect(H.drive()).toBe('moment');
  expect(G.stack.at(-1)).toBe(low);
  expect(H.act(1, 'mpass', {})).toBe('');
  H.drive();
  expect(G.stack.length).toBe(0);
});
