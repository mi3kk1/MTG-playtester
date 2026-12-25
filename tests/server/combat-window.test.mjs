// Combat asks everyone at the same time: responses, blocks, and "Pass for this combat".
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table(full = [0, 1, 2, 3]) {
  const H = makeHost();
  H.start({ code: 'WINDOW', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 3, mine: 4, step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0, life: 40 });
  for (const s of full) H.act(s, 'stops', { full: true });
  return H;
}
const put = (H, seat, k, z = 'bf') => {
  const i = { k, id: H.G.nid++, objectId: H.G.nid++, o: seat, c: seat };
  H.G.players[seat][z].push(i);
  return i;
};
const id = (H, seat) => H.view(seat).decisionId;
const act = (H, seat, n, a = {}) => H.onlineAct(seat, n, { decisionId: id(H, seat), ...a });
// D attacks A and B with a Bear each
function attack(H) {
  const x = put(H, 3, 'Grizzly Bears'), y = put(H, 3, 'Grizzly Bears');
  expect(act(H, 3, 'atk', { A: [{ id: x.id, def: 0 }, { id: y.id, def: 1 }] })).toBe('');
  if (H.drive() === 'stop' && !H.G.cb) for (const s of [...H.open()]) expect(act(H, s, 'pass')).toBe(''); // before the attack
  return [x, y];
}
const window_ = H => { const r = H.drive(); return [r, [...H.open()].sort()]; };

test('everyone is asked at once and may pass in any order', () => {
  const H = table();
  attack(H);
  expect(window_(H)).toEqual(['stop', [0, 1, 2, 3]]);
  const ids = [0, 1, 2, 3].map(s => id(H, s));
  expect(new Set(ids).size).toBe(4);
  for (const s of [0, 1, 2, 3]) {
    const v = H.view(s);
    expect([v.decisionSeat, v.tasks[0].w[0], v.open.length]).toEqual([s, s, 4]);
  }
  for (const s of [2, 0, 1]) { // the numbers from the start stay valid while others pass
    expect(H.onlineAct(s, 'pass', { decisionId: ids[s] })).toBe('');
    expect(H.onlineAct(s, 'pass', { decisionId: ids[s] })).not.toBe('');
    expect(H.drive()).toBe('stop');
  }
  expect(H.open()).toEqual([3]);
  expect(H.view(0).decisionSeat).toBe(3);
  expect(H.onlineAct(3, 'pass', { decisionId: ids[3] })).toBe('');
});

test('nobody can act with the number of another seat', () => {
  const H = table();
  attack(H);
  H.drive();
  expect(H.onlineAct(1, 'pass', { decisionId: id(H, 0) })).not.toBe('');
  expect(H.open()).toHaveLength(4);
});

test('all attacked players block at the same time', () => {
  const H = table([]), g = H.G, a = put(H, 0, 'Grizzly Bears'), b = put(H, 1, 'Grizzly Bears'), [x, y] = attack(H);
  expect(window_(H)).toEqual(['prompt', [0, 1]]);
  const ids = [0, 1].map(s => id(H, s));
  for (const s of [0, 1]) expect(H.view(s).prompts[0]).toMatchObject({ t: 'block', h: s });
  expect(H.onlineAct(1, 'blk', { decisionId: ids[1], bl: { [y.id]: [b.id] } })).toBe('');
  expect(window_(H)).toEqual(['prompt', [0]]);
  expect(H.onlineAct(1, 'blk', { decisionId: ids[1], bl: {} })).not.toBe('');
  expect(H.onlineAct(0, 'blk', { decisionId: ids[0], bl: { [x.id]: [a.id] } })).toBe('');
  H.drive();
  expect(g.players.map(p => p.life)).toEqual([40, 40, 40, 40]);
  expect(g.players[3].bf).toEqual([]);
});

test('a spell closes the window for the others, who are all asked again afterwards', () => {
  const H = table(), bolt = put(H, 1, 'Lightning Bolt', 'hand');
  attack(H);
  H.drive();
  const old = id(H, 0);
  act(H, 2, 'pass');
  H.drive();
  H.G.players[1].pool = { R: 1 };
  expect(act(H, 1, 'cast', { id: bolt.id, o: {} })).toBe('');
  expect(H.open()).toEqual([1]);
  expect(H.onlineAct(0, 'pass', { decisionId: old })).not.toBe('');
  expect(act(H, 1, 'tp', { t: H.G.players[1].tr[0].id, p: 2 })).toBe('');
  for (let n = 0; n < 9 && H.drive() === 'stack'; n++) expect(act(H, H.owner(), 'ok')).toBe('');
  expect(H.G.players[2].life).toBe(37);
  expect([...H.open()].sort()).toEqual([0, 1, 2, 3]);
});

// everyone in the window passes, the last stop of combat included; returns who was asked at each stop
function through(H) {
  const asked = [];
  for (let n = 0; n < 40; n++) {
    const r = H.drive();
    if (r === 'prompt') { act(H, H.owner(), 'blk', { bl: {} }); continue; }
    if (r !== 'stop' || !H.G.tasks.some(t => t.t === 'combatDone') && !H.G.cb && H.G.step !== 'endCombat') break;
    asked.push([...H.open()].sort().join(''));
    for (const s of [...H.open()]) act(H, s, 'pass');
  }
  return asked;
}

test('"Pass for this combat" skips the later stops, not the blocks, and ends with the combat', () => {
  const H = table();
  attack(H);
  H.drive();
  expect(act(H, 2, 'passc')).toBe('');
  const asked = through(H);
  expect(asked.length).toBeGreaterThan(2);
  expect(asked.every(a => a === '013')).toBe(true);
  expect(H.G.cpass).toBeUndefined();
  expect(H.G.players.map(p => p.life)).toEqual([38, 38, 40, 40]);
});

test('something new on the stack asks a player who passed for the combat again', () => {
  const H = table(), bolt = put(H, 0, 'Lightning Bolt', 'hand');
  attack(H);
  H.drive();
  act(H, 2, 'passc');
  H.drive();
  expect([...H.open()].sort()).toEqual([0, 1, 3]);
  H.G.players[0].pool = { R: 1 };
  act(H, 0, 'cast', { id: bolt.id, o: {} });
  act(H, 0, 'tp', { t: H.G.players[0].tr[0].id, p: 1 });
  const seen = new Set();
  for (let n = 0; n < 9 && H.drive() === 'stack'; n++) { seen.add(H.owner()); act(H, H.owner(), 'ok'); }
  expect(seen.has(2)).toBe(true);
  expect(H.open()).toContain(2);
});

test('"Pass for this combat" is refused outside combat', () => {
  const H = table();
  act(H, 3, 'passc');
  expect(H.G.cpass).toBeUndefined();
});

test('a seat that leaves the window does not hold it up', () => {
  const H = table([]), b = put(H, 1, 'Grizzly Bears');
  put(H, 0, 'Grizzly Bears');
  attack(H);
  H.drive();
  H.away(1, 'time');
  expect(H.open()).toEqual([0]);
  expect(act(H, 0, 'blk', { bl: {} })).toBe('');
  expect(H.drive()).toBe('main');
  expect(b).toBeDefined();
  const K = table();
  attack(K);
  K.drive();
  expect(K.passStop(2)).toBe(true);
  expect([...K.open()].sort()).toEqual([0, 1, 3]);
});

test('the stop before an attack asks everyone at once too, without "Pass for this combat"', () => {
  const H = table(), x = put(H, 3, 'Grizzly Bears');
  act(H, 3, 'atk', { A: [{ id: x.id, def: 0 }] });
  expect(window_(H)).toEqual(['stop', [0, 1, 2]]);
  act(H, 1, 'passc');
  expect(H.open()).toContain(1);
});

test('stops outside combat keep the turn order', () => {
  const H = table();
  H.G.mine = 0;
  H.G.tasks = [{ t: 'stp', k: 5, p: 3 }];
  expect(H.drive()).toBe('stop');
  expect(H.open()).toEqual([H.owner()]);
});

// ---- stops for one combat
const hold = (H, s, c) => expect(H.onlineAct(s, 'stops', { c })).toBe('');
const passAll = H => { for (const s of [...H.open()]) expect(act(H, s, 'pass')).toBe(''); };
// goes on to the window before damage without blocks
const toDamage = H => {
  for (let k = 0; k < 20; k++) {
    const r = H.drive();
    if (r === 'prompt' && H.G.prompts[0]?.t === 'block') expect(act(H, H.G.prompts[0].h, 'blk', { bl: {} })).toBe('');
    else if (r === 'stop' && at(H) !== 2) passAll(H);
    else return r;
  }
};
const at = H => H.G.tasks[0]?.t === 'stp' ? H.G.tasks[0].cs : null;

test('a stop before damage halts even without an answer, and priority goes round there', () => {
  const H = table([1]); // B is asked at every step, the others can do nothing
  put(H, 0, 'Grizzly Bears'); hold(H, 0, 2); hold(H, 2, 2);
  attack(H);
  toDamage(H);
  expect(H.G.players[0].life).toBe(40);
  const seen = [];
  while (H.drive() === 'stop' && at(H) === 2) { expect(H.open()).toHaveLength(1); seen.push(H.open()[0]); passAll(H); }
  expect(seen).toEqual([0, 1, 2]); // turn order from D, who attacks
  expect(H.G.players[0].life).toBeLessThan(40);
});

test('"pass for this combat" ends at an own stop, for the others it goes on', () => {
  const H = table();
  hold(H, 2, 2);
  attack(H);
  window_(H);
  for (const s of [0, 1, 2, 3]) expect(act(H, s, 'passc')).toBe('');
  toDamage(H);
  expect([H.open(), at(H)]).toEqual([[2], 2]);
  expect(act(H, 2, 'passc')).toBe('');
  H.drive();
  expect(H.G.cb).toBeFalsy();
});

test('passing for the combat at the stop before damage also skips the window after first strike, "pass" does not', () => {
  for (const [how, times] of [['passc', 1], ['pass', 2]]) {
    const H = table([]), x = put(H, 3, 'Fencing Ace');
    hold(H, 0, 2);
    expect(act(H, 3, 'atk', { A: [{ id: x.id, def: 0 }] })).toBe('');
    let n = 0;
    while (H.drive() === 'stop' && n < 5) { expect([H.open(), at(H)]).toEqual([[0], 2]); n++; expect(act(H, 0, how)).toBe(''); }
    expect(n).toBe(times);
    expect(H.G.players[0].life).toBe(38);
  }
});

test('at the stop a spell can be cast before damage; then everyone is asked again', () => {
  const H = table([0]), g = H.G, bolt = put(H, 0, 'Lightning Bolt', 'hand');
  hold(H, 0, 2);
  const [x] = attack(H);
  toDamage(H);
  g.players[0].pool = { R: 1 };
  H.view(0);
  expect(act(H, 0, 'cast', { id: bolt.id })).toBe('');
  for (let k = 0; k < 6 && H.G.players[3].bf.some(i => i.id === x.id); k++) {
    const T = H.G.players[0].tr[0];
    if (T) expect(act(H, 0, 'tg', { t: T.id, id: x.id })).toBe('');
    if (H.drive() === 'stop' && at(H) === 2) break;
    for (const s of H.G.stack.length ? [...H.open()] : []) act(H, s, 'ok');
  }
  expect(H.G.players[3].bf.some(i => i.id === x.id)).toBe(false);
  H.drive();
  expect([H.G.players[0].life, at(H), H.open()]).toEqual([40, 2, [0]]); // still before damage, asked again
  passAll(H); H.drive();
  expect(H.G.players[0].life).toBe(40);
});

test('the stops go with the combat, can be set before it, and only their owner sees them', () => {
  const H = table([]);
  hold(H, 0, 7);
  expect(H.view(0).cstop).toEqual({ 0: 7 });
  expect(H.view(1).cstop).toEqual({ 1: 0 });
  attack(H);
  const seen = [];
  for (let k = 0; k < 20 && H.drive() === 'stop'; k++) { seen.push(at(H)); expect(H.open()).toEqual([0]); passAll(H); }
  expect(seen).toEqual([1, 2, 4]);
  expect(H.G.cstop).toBeUndefined();
  const y = put(H, 3, 'Grizzly Bears');
  H.G.mine = 4;
  expect(H.drive()).toBe('main');
});

test('a stop set while its window is open still counts, but not after passing there', () => {
  const H = table([1, 2]);
  attack(H);
  expect(window_(H)).toEqual(['stop', [1, 2]]);
  expect(act(H, 1, 'pass')).toBe('');
  hold(H, 0, 1); hold(H, 1, 1);
  expect(window_(H)).toEqual(['stop', [0, 2]]);
});

// ---- CR 509.1h: a blocked creature stays blocked
// D attacks A with k, A blocks with a Mogg Fanatic; sac: A sacrifices it before damage. Returns A's life.
function blockThenLeave(k, sac) {
  const H = table([]), x = put(H, 3, k), f = put(H, 0, 'Mogg Fanatic');
  hold(H, 0, 2);
  expect(act(H, 3, 'atk', { A: [{ id: x.id, def: 0 }] })).toBe('');
  while (H.drive() === 'stop' && at(H) !== 2) passAll(H);
  expect(H.G.prompts[0]).toMatchObject({ t: 'block', h: 0 });
  H.view(0);
  expect(act(H, 0, 'blk', { bl: { [x.id]: [f.id] } })).toBe('');
  expect([H.drive(), at(H)]).toEqual(['stop', 2]);
  H.view(0);
  if (sac) {
    expect(act(H, 0, 'abil', { id: f.id, tr: H.card(f).fx.find(e => e.tr[0] === 'a').tr })).toBe('');
    for (let n = 0; n < 8 && (H.G.stack.length || H.G.players[0].tr.length); n++) {
      const T = H.G.players[0].tr[0];
      if (T) expect(act(H, 0, 'tp', { t: T.id, p: 3 })).toBe('');
      H.drive();
      for (const s of H.G.stack.length ? [...H.open()] : []) act(H, s, 'ok');
    }
    expect(H.G.players[0].gy.map(i => i.id)).toContain(f.id);
  }
  for (let n = 0; n < 9 && H.G.cb; n++) { if (H.drive() === 'stop') passAll(H); else break; }
  expect(H.G.cb).toBeFalsy();
  return H.G.players[0].life;
}
test('an attacker whose blocker was sacrificed before damage deals none to the player', () => {
  expect(blockThenLeave('Grizzly Bears', true)).toBe(40);
  expect(blockThenLeave('Grizzly Bears', false)).toBe(40);
});
test('with trample all of its damage goes through then', () => {
  expect(blockThenLeave('Colossal Dreadmaw', true)).toBe(34);
  expect(blockThenLeave('Colossal Dreadmaw', false)).toBe(35);
});
test('double strike does not go through after the first strike killed the blocker', () => {
  expect(blockThenLeave('Fencing Ace', false)).toBe(40);
});
