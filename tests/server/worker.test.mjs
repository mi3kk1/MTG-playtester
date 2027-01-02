// The worker of one table (server/game-worker.mjs) with the real engine: waiting messages, and a table nobody is connected to.
import { test, expect } from 'bun:test';
import { createGame } from '../../server/game.mjs';
import { createRequire } from 'node:module';
const { PRE } = createRequire(import.meta.url)('../test-decks.js');
const DECK = PRE.krenko?.t || Object.values(PRE)[0].t;

function table(players, opts = {}, pace = 0) {
  const t = { views: [], errors: [], wake: () => {} };
  t.game = createGame({ pace, onViews: m => { t.views.push(m); t.wake(); }, onError: m => { t.errors.push(m); t.wake(); } });
  t.game.start({ code: 'W', opts, learned: [], players: players.map((name, i) => ({ id: name[0] === '*' ? null : 'id' + i, name, ai: name[0] === '*', deck: { text: DECK } })) });
  t.now = seat => { const m = t.views.at(-1); return m && JSON.parse(m.views[seat]); };
  t.until = async (f, ms = 15000) => {
    const end = Date.now() + ms;
    for (;;) { const x = f(); if (x) return x; if (Date.now() > end) throw new Error('timed out'); await new Promise(r => { t.wake = r; setTimeout(r, 100); }); }
  };
  t.act = (seat, n, a = {}) => t.game.act(seat, n, { decisionId: t.now(seat).decisionId, ...a });
  t.log = s => t.now(0)?.log.some(e => e.s.includes(s));
  return t;
}

test('a refused command does not hold up a player who leaves', async () => {
  const t = table(['Ann', 'Ben', '*Bot'], {}, 200);
  try {
    // play on until it is the computer's turn and the worker is busy with it
    let last = null;
    await t.until(() => {
      const g = t.now(0), s = g?.decisionSeat;
      if (!g) return false;
      if (s == null) return g.turns >= 1 && g.players[g.active]?.ai;
      const q = t.now(s), me = q.players[s], P = q.prompts[0];
      if (last === s + '|' + q.decisionId) return false;
      last = s + '|' + q.decisionId;
      if (P?.t === 'mull') t.act(s, 'keep');
      else if (P?.t === 'disc') t.act(s, 'picked', { ids: me.hand.slice(0, P.n).map(i => i.id) });
      else if (P) { t.act(0, 'op', { k: 'on' }); t.act(0, 'op', { k: 'force', p: s }); }
      else if (me.tr.length) t.act(s, 'trdrop', { t: me.tr[0].id });
      else t.act(s, q.stack.length ? 'ok' : q.mine ? 'end' : 'pass');
      return false;
    });
    // two late commands, then the player whose turn comes next leaves: the game must not wait for them
    const next = (t.now(0).active + 1) % 3 % 2;
    t.game.act(1 - next, 'end', { decisionId: -1 });
    t.game.act(1 - next, 'end', { decisionId: -2 });
    t.game.leave(next);
    await t.until(() => t.log('has left the table'), 8000);
    expect(t.now(0).players[next].ai).toBe(true);
    expect(t.errors.length).toBe(2);
  } finally { t.game.stop(); }
}, 40000);

test('while nobody is connected no clock runs; the first player back goes on', async () => {
  const t = table(['Ann', '*Bot'], { clock: '1' }, 40);
  try {
    await t.until(() => t.now(0)?.prompts[0]?.t === 'mull');
    t.game.hold(true);
    const n = t.views.length;
    await new Promise(r => setTimeout(r, 1600));
    expect(t.views.length).toBe(n);
    t.game.hold(false);
    await t.until(() => t.views.length > n);
    expect(t.now(0).players[0].away).toBeUndefined();
    expect(t.now(0).clock).toMatchObject({ s: 0 });
    await t.until(() => t.now(0).players[0].away === 1, 4000); // the clock is running again
  } finally { t.game.stop(); }
}, 30000);

test('operator mode goes with the host role', async () => {
  const t = table(['Ann', 'Ben']);
  try {
    await t.until(() => t.now(0)?.prompts.length);
    t.game.host(1); t.game.host(0); // not on: only who may switch it on changes
    t.game.act(0, 'op', { k: 'on' });
    await t.until(() => t.now(0).op === 0);
    t.game.act(0, 'op', { k: 'pause', on: true });
    await t.until(() => t.now(0).opPause);
    t.game.host(1);
    await t.until(() => t.now(0).op === 1);
    t.game.act(1, 'op', { k: 'off' });
    await t.until(() => t.now(0).op == null && !t.now(0).opPause);
    expect(t.errors).toEqual([]);
  } finally { t.game.stop(); }
}, 30000);
