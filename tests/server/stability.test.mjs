import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function fourSeats() {
  const H = makeHost();
  H.start({ code: 'CORE01', opts: {}, players: ['A', 'B', 'C', 'D'].map(name =>
    ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  H.G.prompts = [];
  H.G.active = 0;
  return H;
}

test('failed resolution restores both entries, pauses once and never declares a winner', () => {
  const H = fourSeats();
  const entry = id => ({ id, p: 0, c: { k: 'Sol Ring', id, c: 0, o: 0 }, trig: 1, ok: 1, ai: 1, fx: [] });
  // Invalid fixture throws inside resolve1 after the top entry has been removed.
  H.G.stack = [entry(8001), { ...entry(8002), fx: [null] }];
  const before = structuredClone(H.G);
  expect(H.drive()).toBe('paused');
  const { fault, ...state } = H.G;
  expect(fault).toMatch(/^E-/);
  expect(state).toEqual(before);
  expect(H.over).toBeNull();
  expect(H.owner()).toBeNull();
  expect(H.momentArm()).toBe(-1);
  expect(H.act(0, 'stops', {})).toContain(fault);
  expect(H.drive()).toBe('paused');
  expect(H.G.fault).toBe(fault);
  expect(H.G.stack.map(s => s.id)).toEqual([8001, 8002]);
  expect(H.view(1).fault).toBe(fault);
});

test('a command throwing after shifting a prompt is rejected without consuming the decision', () => {
  const H = fourSeats();
  H.G.prompts = [{ t: 'mad', h: 0, id: -9, mir: 1, s: 'Private choice' }];
  const before = structuredClone(H.G);
  // Missing cost makes payment fail after madyes takes the prompt.
  expect(H.act(0, 'madyes', {})).toContain('Action rejected');
  expect(H.G).toEqual(before);
  expect(H.owner()).toBe(0);
  expect(H.act(0, 'madno', {})).toBe('');
  expect(H.G.prompts.length).toBe(0);
});

test('private miracle prompt stays private across all seat views until revealed', () => {
  const H = fourSeats();
  const choice = { t: 'mad', mir: 1, h: 2, id: 987654, s: 'Private choice', c: { g: 2 }, k: '2' };
  H.G.prompts = [{ t: 'disc', h: 1, n: 1 }, choice];
  for (const seat of [-1, 0, 1, 3]) {
    const v = H.view(seat);
    expect(v.prompts[1]).toEqual({ t: 'waiting', h: 2 });
    expect(JSON.stringify(v)).not.toContain('Private choice');
    expect(JSON.stringify(v)).not.toContain('987654');
  }
  expect(H.view(2).prompts[1]).toEqual(choice);
  H.G.prompts.shift();
  expect(H.owner()).toBe(2);
  expect(H.act(2, 'madno', {})).toBe('');
  expect(H.view(0).prompts).toEqual([]);
});

for (const name of ["Council's Judgment", "Trap the Trespassers"]) {
  test('AI evaluates a vote spell with a legal opposing permanent: ' + name, () => {
    const H = fourSeats(), g = H.G, ai = g.players[0];
    ai.ai = true;
    ai.sm = false;
    ai.hand = [{ k: name, id: g.nid++, o: 0, c: 0 }];
    ai.pool = { W: 5, U: 5 };
    g.players[1].bf = [{ k: 'Llanowar Elves', id: g.nid++, o: 1, c: 1 }];
    g.tasks = [{ t: 'main', p: 0, n: 0 }, { t: 'mine', p: 1 }];
    expect(H.drive(1000, true)).toBe('turn');
    expect(H.drive(1000, true)).toBe('show');
    expect(g.stack.at(-1)?.c.k).toBe(name);
  });
}
