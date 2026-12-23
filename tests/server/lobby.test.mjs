// Tests for the online lobby: the pure logic, and real WebSocket connections through Bun.serve.
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLobby, cleanName, roomCode, PROTOCOL } from '../../server/lobby.mjs';
import { createApp } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';
import { makeHost, deckCommanders } from '../../server/game.mjs';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';

// the game of a table without a worker: the same engine host, run in this thread
function inThread(h) {
  const H = makeHost();
  let seq = 0, stopped = false;
  const post = () => { if (!stopped) h.onViews({ seq: ++seq, views: H.G.players.map((_, k) => JSON.stringify(H.view(k))), over: H.over }); };
  return {
    start(m) { H.start(m); post(); },
    act(k, n, a) { const e = H.act(k, n, a); if (e) h.onError({ seat: k, msg: e }); else { H.drive(); post(); } },
    leave(k) { H.leave(k); H.drive(); post(); },
    stop() { stopped = true; },
  };
}

// ---- pure logic: fake clients that collect what they are sent
function fake(lobby) {
  const c = { got: [], closed: null };
  c.out = m => c.got.push(JSON.parse(m));
  c.id = lobby.connect(c.out, (code) => { c.closed = code; });
  c.token = c.got[0]?.token;
  c.say = m => { c.id = lobby.message(c.id, JSON.stringify(m)); };
  c.drop = () => lobby.disconnect(c.id, c.out);
  c.last = () => c.got.at(-1);
  return c;
}

test('room codes are 6 easy-to-read characters', () => {
  for (let i = 0; i < 200; i++) expect(roomCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
});

test('names are cleaned and limited', () => {
  expect(cleanName('  Jace   the  Mind\u0007 Sculptor ')).toBe('Jace the Mind Sculptor');
  expect(cleanName('')).toBeNull();
  expect(cleanName('   ')).toBeNull();
  expect(cleanName('x'.repeat(25))).toBeNull();
  expect(cleanName(42)).toBeNull();
});

test('two players meet at one table, host passes on when the host leaves', () => {
  const lobby = createLobby();
  const a = fake(lobby), b = fake(lobby);
  expect(a.got[0]).toEqual({ t: 'welcome', v: PROTOCOL, id: a.id, token: a.token });
  expect(a.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
  a.say({ t: 'create' });
  expect(a.last()).toMatchObject({ t: 'error', code: 'name' });
  a.say({ t: 'hello', name: 'Ann' });
  a.say({ t: 'create' });
  const code = a.last().code;
  expect(a.last()).toEqual({ t: 'room', code, host: a.id, playing: false, seats: [{ id: a.id, name: 'Ann', online: true, ready: false, deck: null }], ai: [] });
  b.say({ t: 'hello', name: 'Ben' });
  b.say({ t: 'join', code: code.toLowerCase() });
  const room = { t: 'room', code, host: a.id, playing: false, seats: [{ id: a.id, name: 'Ann', online: true, ready: false, deck: null }, { id: b.id, name: 'Ben', online: true, ready: false, deck: null }], ai: [] };
  expect(a.last()).toEqual(room);
  expect(b.last()).toEqual(room);
  a.say({ t: 'leave' });
  expect(a.last()).toEqual({ t: 'left' });
  expect(b.last()).toEqual({ t: 'room', code, host: b.id, playing: false, seats: [{ id: b.id, name: 'Ben', online: true, ready: false, deck: null }], ai: [] });
  b.say({ t: 'leave' });
  b.drop();
  expect(lobby.stats()).toEqual({ clients: 1, rooms: 0, games: 0 });
});

test('a player who loses the connection keeps the seat and can take it back', () => {
  let t = 0;
  const lobby = createLobby({ grace: 60_000, now: () => t });
  const a = fake(lobby), b = fake(lobby);
  a.say({ t: 'hello', name: 'Ann' });
  a.say({ t: 'create' });
  const code = a.last().code;
  b.say({ t: 'hello', name: 'Ben' });
  b.say({ t: 'join', code });
  a.drop(); // connection lost: seat stays, marked offline, host passes to Ben
  expect(b.last()).toEqual({ t: 'room', code, host: b.id, playing: false, seats: [{ id: a.id, name: 'Ann', online: false, ready: false, deck: null }, { id: b.id, name: 'Ben', online: true, ready: false, deck: null }], ai: [] });
  expect(lobby.stats()).toEqual({ clients: 1, rooms: 1, games: 0 });
  const a2 = fake(lobby); // reload: new connection, same token
  a2.say({ t: 'resume', token: 'wrong' });
  expect(a2.last()).toMatchObject({ t: 'error', code: 'resume' });
  a2.say({ t: 'resume', token: a.token });
  expect(a2.id).toBe(a.id);
  expect(a2.got.at(-2)).toEqual({ t: 'welcome', v: PROTOCOL, id: a.id, token: a.token });
  expect(a2.last().seats.map(s => s.online)).toEqual([true, true]);
  expect(lobby.stats()).toEqual({ clients: 2, rooms: 1, games: 0 });
  a.drop(); // a late close event of the old connection changes nothing
  expect(b.last().seats.map(s => s.online)).toEqual([true, true]);
  // a reload while the old connection still looks alive replaces it
  const a3 = fake(lobby);
  a3.say({ t: 'resume', token: a.token });
  expect(a3.id).toBe(a.id);
  // after the grace time the seat is freed
  b.drop();
  t = 59_000; lobby.sweep();
  expect(a3.last().seats.map(s => s.online)).toEqual([true, false]);
  t = 61_000; lobby.sweep();
  expect(a3.last().seats.map(s => s.name)).toEqual(['Ann']);
  expect(a3.last().host).toBe(a.id);
  const b2 = fake(lobby);
  b2.say({ t: 'resume', token: b.token });
  expect(b2.last()).toMatchObject({ t: 'error', code: 'resume' });
});

test('a game: decks, ready, a computer opponent, start, the game on the server, one view per player', () => {
  const lobby = createLobby({ game: inThread });
  const a = fake(lobby), b = fake(lobby), c = fake(lobby);
  a.say({ t: 'hello', name: 'Ann' }); a.say({ t: 'create' });
  const code = a.last().code;
  b.say({ t: 'hello', name: 'Ben' }); b.say({ t: 'join', code });
  const deck = { label: 'Krenko, Goblins', text: '1 Krenko, Mob Boss\n99 Mountain' };
  a.say({ t: 'start' });
  expect(a.last()).toMatchObject({ t: 'error', code: 'deck' });
  b.say({ t: 'ready', on: true });
  expect(b.last()).toMatchObject({ t: 'error', code: 'deck' });
  b.say({ t: 'deck', ...deck }); b.say({ t: 'ready', on: true });
  expect(b.last().seats[1]).toMatchObject({ name: 'Ben', ready: true, deck: 'Krenko, Goblins' });
  b.say({ t: 'addai', name: 'Bot', ...deck });
  expect(b.last()).toMatchObject({ t: 'error', code: 'host' });
  a.say({ t: 'addai', name: 'Talrand', label: 'Talrand, Control', text: '1 Talrand, Sky Summoner\n99 Island' });
  expect(a.last().ai).toEqual([{ name: 'Talrand', deck: 'Talrand, Control', cmd: ['Talrand, Sky Summoner'] }]);
  a.say({ t: 'addai', name: 'Bot2', ...deck }); a.say({ t: 'delai', i: 1 });
  expect(a.last().ai.length).toBe(1);
  a.say({ t: 'start' });
  expect(a.last()).toMatchObject({ t: 'error', code: 'deck' }); // the host needs a deck too
  a.say({ t: 'deck', label: 'Zul Ashur', text: '1 Zul Ashur, Lich Lord\n99 Swamp', c: 'Zul Ashur, Lich Lord' });
  b.say({ t: 'deck', ...deck }); // changing the deck takes back 'ready'
  a.say({ t: 'start' });
  expect(a.last()).toMatchObject({ t: 'error', code: 'ready' });
  b.say({ t: 'ready', on: true });
  a.say({ t: 'start', opts: { lvl: '1', mull: 'cmd', evil: { x: 1 } } });
  const decks = a.got.at(-2);
  expect(decks.t).toBe('decks');
  expect(decks.opts).toEqual({ lvl: '1', mull: 'cmd' });
  expect(decks.players.map(p => [p.name, p.ai, p.deck.label])).toEqual([['Ann', false, 'Zul Ashur'], ['Ben', false, 'Krenko, Goblins'], ['Talrand', true, 'Talrand, Control']]);
  expect(decks.players[0].deck.c).toBe('Zul Ashur, Lich Lord');
  // the host gets only the names of cards to look up, never anyone's list
  expect(decks.players.every(p => p.deck.text === undefined)).toBe(true);
  expect(Array.isArray(decks.unknown)).toBe(true);
  expect(b.last()).toMatchObject({ t: 'room', playing: true });
  c.say({ t: 'hello', name: 'Cy' }); c.say({ t: 'join', code });
  expect(c.last()).toMatchObject({ t: 'room', playing: true, watch: ['Cy'] }); // a running game: Cy watches
  b.say({ t: 'deck', ...deck });
  expect(b.last()).toMatchObject({ t: 'error', code: 'playing' });
  // only the host deals; then every player gets their own view
  b.say({ t: 'deal', learned: [] });
  expect(b.last()).toMatchObject({ t: 'error', code: 'host' });
  a.say({ t: 'deal', learned: [] });
  const va = a.last(), vb = b.last();
  expect([va.t, va.seat, vb.t, vb.seat]).toEqual(['view', 0, 'view', 1]);
  expect(va.g.players[0].hand.some(i => i.k === 'Swamp')).toBe(true);
  expect(va.g.players[1].hand.every(i => i.k === 'Face-down card')).toBe(true);
  expect(vb.g.players[0].hand.every(i => i.k === 'Face-down card')).toBe(true);
  expect(JSON.stringify(vb.g.players.map(p => p.lib))).not.toContain('Swamp');
  a.say({ t: 'deal', learned: [] });
  expect(a.last()).toMatchObject({ t: 'error', code: 'room' });
  // commands: only the player who decides; the others are told why not
  b.say({ t: 'act', n: 'keep', a: {} });
  expect(b.last()).toMatchObject({ t: 'error', code: 'act' });
  b.say({ t: 'act', n: 'op', a: { k: 'on' } }); // operator mode belongs to the host
  expect(b.last()).toMatchObject({ t: 'error', code: 'act' });
  for (const bad of [{ n: 5 }, { n: 'keep', a: [] }]) { a.say({ t: 'act', ...bad }); expect(a.last()).toMatchObject({ t: 'error', code: 'act' }); }
  a.say({ t: 'act', n: 'keep', a: {} });
  expect(a.last()).toMatchObject({ t: 'view', seq: 2 });
  expect(b.last()).toMatchObject({ t: 'view', seq: 2 });
  expect(lobby.stats().games).toBe(1);
  // a player who comes back during the game gets their current view
  b.drop();
  const b2 = fake(lobby); b2.say({ t: 'resume', token: b.token });
  expect(b2.last()).toMatchObject({ t: 'view', seq: 2, seat: 1 });
  expect(b2.last().g.players[1].hand.some(i => i.k === 'Mountain')).toBe(true);
  b2.say({ t: 'end' });
  expect(b2.last()).toMatchObject({ t: 'error', code: 'host' });
  a.say({ t: 'end' });
  expect(a.last()).toMatchObject({ t: 'room', playing: false });
  expect(a.last().seats.map(s => [s.name, s.ready])).toEqual([['Ann', false], ['Ben', false], ['Cy', false]]); // the spectator takes the free seat
  a.say({ t: 'act', n: 'keep', a: {} });
  expect(a.last()).toMatchObject({ t: 'error', code: 'room' });
});

test('a game needs two players, and a full table takes no computer opponents', () => {
  const lobby = createLobby({ maxSeats: 2 });
  const a = fake(lobby), b = fake(lobby);
  const deck = { label: 'D', text: '1 Sol Ring' };
  a.say({ t: 'hello', name: 'Ann' }); a.say({ t: 'create' }); a.say({ t: 'deck', ...deck });
  a.say({ t: 'start' });
  expect(a.last()).toMatchObject({ t: 'error', code: 'few' });
  a.say({ t: 'addai', name: 'Bot', ...deck });
  a.say({ t: 'addai', name: 'Bot2', ...deck });
  expect(a.last()).toMatchObject({ t: 'error', code: 'full' });
  b.say({ t: 'hello', name: 'Ben' }); b.say({ t: 'join', code: a.got.find(m => m.t === 'room').code });
  expect(b.last()).toMatchObject({ t: 'error', code: 'full' });
  for (const bad of [{ label: '', text: 'x' }, { label: 'x', text: '' }, { label: 'x', text: 'y'.repeat(50_000) }]) { a.say({ t: 'deck', ...bad }); expect(a.last()).toMatchObject({ t: 'error', code: 'deck' }); }
  a.say({ t: 'start' });
  expect(a.got.at(-2)).toMatchObject({ t: 'decks' });
});

test('full tables, unknown codes, double seats and bad messages are refused', () => {
  const lobby = createLobby({ maxSeats: 2, maxRooms: 1 });
  const [a, b, c] = [fake(lobby), fake(lobby), fake(lobby)];
  for (const [x, n] of [[a, 'A'], [b, 'B'], [c, 'C']]) x.say({ t: 'hello', name: n });
  a.say({ t: 'create' });
  const code = a.last().code;
  a.say({ t: 'create' });
  expect(a.last()).toMatchObject({ t: 'error', code: 'busy' });
  b.say({ t: 'create' });
  expect(b.last()).toMatchObject({ t: 'error', code: 'full' });
  c.say({ t: 'join', code: 'ZZZZZZ' });
  expect(c.last()).toMatchObject({ t: 'error', code: 'code' });
  b.say({ t: 'join', code });
  c.say({ t: 'join', code });
  expect(c.last()).toMatchObject({ t: 'error', code: 'full' });
  lobby.message(c.id, 'not json');
  expect(c.last()).toMatchObject({ t: 'error', code: 'json' });
  for (const m of [[], null, 5, { t: 'constructor' }, { t: '__proto__' }, { t: 'hasOwnProperty' }]) {
    c.say(m);
    expect(c.last()).toMatchObject({ t: 'error' });
  }
});

test('a client sending too fast is disconnected', () => {
  let t = 0;
  const lobby = createLobby({ rate: { n: 5, per: 1000 }, now: () => t });
  const a = fake(lobby);
  for (let i = 0; i < 5; i++) a.say({ t: 'ping' });
  expect(a.closed).toBeNull();
  a.say({ t: 'ping' });
  expect(a.closed).toBe(1008);
  t = 5000; // later the budget is free again
  const b = fake(lobby);
  for (let i = 0; i < 5; i++) b.say({ t: 'ping' });
  expect(b.closed).toBeNull();
});

test('the server refuses connections above its limit', () => {
  const lobby = createLobby({ maxClients: 1 });
  expect(fake(lobby).id).toBeString();
  expect(fake(lobby).id).toBeNull();
});

// ---- real WebSockets through Bun.serve
let dir, server, base;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'ctt-ws-'));
  writeFileSync(join(dir, 'index.html'), '<!DOCTYPE html><title>t</title>');
  const app = createApp(loadConfig({ PUBLIC_DIR: dir, VERSION_FILE: join(dir, 'none') }), { log: () => {} });
  server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch, websocket: app.websocket, error: app.error });
  base = `127.0.0.1:${server.port}`;
});
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });

// opens a WebSocket and collects its messages; next() waits for the next one
function client(origin = `http://${base}`) {
  const ws = new WebSocket(`ws://${base}/ws`, { headers: { Origin: origin } });
  const queue = [], waiting = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); waiting.length ? waiting.shift()(m) : queue.push(m); };
  return {
    ws,
    open: new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; }),
    closed: new Promise(res => { ws.onclose = e => res(e.code); }),
    next: () => queue.length ? Promise.resolve(queue.shift()) : new Promise(r => waiting.push(r)),
    say: m => ws.send(JSON.stringify(m)),
  };
}

test('two browsers meet at a table over WebSocket, and one comes back after a reload', async () => {
  const a = client(), b = client();
  await Promise.all([a.open, b.open]);
  const wa = await a.next();
  expect(wa.t).toBe('welcome');
  expect((await b.next()).t).toBe('welcome');
  a.say({ t: 'hello', name: 'Ann' });
  a.say({ t: 'create' });
  const room = await a.next();
  expect(room.t).toBe('room');
  b.say({ t: 'hello', name: 'Ben' });
  b.say({ t: 'join', code: room.code });
  const [ra, rb] = await Promise.all([a.next(), b.next()]);
  expect(ra).toEqual(rb);
  expect(ra.seats.map(s => s.name)).toEqual(['Ann', 'Ben']);
  const health = await (await fetch(`http://${base}/healthz`)).json();
  expect(health).toMatchObject({ status: 'ok', clients: 2, rooms: 1 });
  a.ws.close(); // Ann keeps her seat for a while ...
  expect((await b.next()).seats.map(s => [s.name, s.online])).toEqual([['Ann', false], ['Ben', true]]);
  const a2 = client(); // ... and takes it back with her token
  await a2.open;
  await a2.next();
  a2.say({ t: 'resume', token: wa.token });
  expect(await a2.next()).toEqual({ t: 'welcome', v: PROTOCOL, id: wa.id, token: wa.token });
  expect((await a2.next()).seats.map(s => [s.name, s.online])).toEqual([['Ann', true], ['Ben', true]]);
  expect((await b.next()).seats.map(s => s.online)).toEqual([true, true]);
  a2.ws.close();
  b.ws.close();
});

test('a WebSocket from another website is refused', async () => {
  const c = client('https://evil.example');
  await expect(c.open).rejects.toBeDefined();
  const r = await fetch(`http://${base}/ws`, { headers: { Upgrade: 'websocket', Connection: 'Upgrade', Origin: 'https://evil.example', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13' } });
  expect(r.status).toBe(403);
});

test('/ws without an upgrade answers 426, other paths refuse upgrades', async () => {
  expect((await fetch(`http://${base}/ws`)).status).toBe(426);
  const r = await fetch(`http://${base}/`, { headers: { Upgrade: 'websocket', Connection: 'Upgrade' } });
  expect(r.status).toBe(400);
});

test('oversized messages close the connection', async () => {
  const c = client();
  await c.open;
  await c.next();
  c.ws.send('x'.repeat(70 * 1024)); // lobby messages are small; only the host's 'deal' may be larger
  expect(await c.closed).not.toBe(1000);
});

test('after the grace time a seat in a running game is played by the computer and can be taken back', () => {
  let t = 0;
  const calls = [];
  const game = h => ({ start() {}, act() {}, leave: k => calls.push(['leave', k]), away: k => calls.push(['away', k]), stop() {} });
  const lobby = createLobby({ game, grace: 1000, now: () => t });
  const a = fake(lobby), b = fake(lobby);
  a.say({ t: 'hello', name: 'Ann' }); a.say({ t: 'create' });
  const code = a.last().code;
  b.say({ t: 'hello', name: 'Ben' }); b.say({ t: 'join', code });
  const deck = { label: 'Krenko, Goblins', text: '1 Krenko, Mob Boss\n99 Mountain' };
  a.say({ t: 'deck', ...deck }); b.say({ t: 'deck', ...deck }); b.say({ t: 'ready', on: true });
  a.say({ t: 'start', opts: {} }); a.say({ t: 'deal', learned: [] });
  const tok = b.token;
  b.drop();
  t = 2000; lobby.sweep();
  expect(calls).toEqual([['away', 1]]);
  lobby.sweep();
  expect(calls.length).toBe(1);
  const c = fake(lobby);
  c.say({ t: 'resume', token: tok });
  expect(c.got.filter(m => m.t === 'welcome').length).toBe(2);
  expect(c.last()).toMatchObject({ t: 'room', playing: true });
});

test('joining a running game makes you a spectator with its own view, and you take a seat afterwards', () => {
  const sent = [];
  const game = h => ({ start() { h.onViews({ seq: 1, views: ['{"p":0}', '{"p":1}'], watch: '{"p":-1}' }); }, act() {}, leave() {}, away() {}, stop() {} });
  const lobby = createLobby({ game });
  const a = fake(lobby), b = fake(lobby), c = fake(lobby);
  a.say({ t: 'hello', name: 'Ann' }); a.say({ t: 'create' });
  const code = a.last().code;
  b.say({ t: 'hello', name: 'Ben' }); b.say({ t: 'join', code });
  const deck = { label: 'Krenko, Goblins', text: '1 Krenko, Mob Boss\n99 Mountain' };
  a.say({ t: 'deck', ...deck }); b.say({ t: 'deck', ...deck }); b.say({ t: 'ready', on: true });
  a.say({ t: 'start', opts: {} }); a.say({ t: 'deal', learned: [] });
  c.say({ t: 'hello', name: 'Cal' }); c.say({ t: 'join', code });
  expect(c.got.some(m => m.t === 'room' && m.watch?.includes('Cal'))).toBe(true);
  expect(c.last()).toEqual({ t: 'view', seq: 1, seat: -1, g: { p: -1 } });
  c.say({ t: 'act', n: 'end', a: {} });
  expect(c.last()).toMatchObject({ t: 'error', code: 'room' });
  c.say({ t: 'chat', text: 'nice' });
  expect(a.last()).toMatchObject({ t: 'chat', from: 'Cal', text: 'nice' });
  a.say({ t: 'end' });
  expect(a.last().seats.map(s => s.name)).toEqual(['Ann', 'Ben', 'Cal']);
  expect(a.last().watch).toBeUndefined();
});

test('with accounts, the host picks a computer opponent\'s deck from the server', () => {
  const asked = [];
  const lobby = createLobby({ botDeck: m => { asked.push(m); return m.deck === 7 ? { name: 'Anna', label: 'Anna Atraxa', text: '1 Atraxa\n99 Forest', c: 'Atraxa' } : m.random === 'std' ? { name: 'Shilgengar', label: 'Random deck', text: '99 Swamp', c: null } : null; } });
  const a = fake(lobby);
  a.say({ t: 'hello', name: 'Anna' }); a.say({ t: 'create' });
  a.say({ t: 'addai', pick: { deck: 7 } });
  a.say({ t: 'addai', pick: { deck: 7 } });
  a.say({ t: 'addai', pick: { random: 'std' } });
  expect(a.last().ai).toEqual([{ name: 'Anna 2', deck: 'Anna Atraxa' }, { name: 'Anna 3', deck: 'Anna Atraxa' }, { name: 'Shilgengar', deck: 'Random deck' }]);
  a.say({ t: 'addai', pick: { deck: 8 } });
  expect(a.last()).toMatchObject({ t: 'error', code: 'full' });
  lobby.close();
  const b = createLobby({ botDeck: () => null }), x = fake(b);
  x.say({ t: 'hello', name: 'X' }); x.say({ t: 'create' }); x.say({ t: 'addai', pick: { deck: 1 } });
  expect(x.last()).toMatchObject({ t: 'error', code: 'deck' });
  b.close();
  expect(asked.length).toBe(3);
});

test('the table shows everyone\'s commander, but not the one of a random deck', () => {
  const picks = { 7: { name: 'Anna', label: 'Pair', text: 'Commander\n1 Tymna the Weaver\n1 Thrasios, Triton Hero\n\nDeck\n98 Forest', c: null } };
  const lobby = createLobby({ botDeck: m => picks[m.deck] ?? { name: 'Computer', label: 'Random deck', text: '1 Krenko, Mob Boss\n99 Mountain', c: 'Krenko, Mob Boss' } });
  const a = fake(lobby), b = fake(lobby);
  a.say({ t: 'hello', name: 'Ann' }); a.say({ t: 'create' });
  b.say({ t: 'hello', name: 'Ben' }); b.say({ t: 'join', code: a.last().code });
  expect(a.last().seats[1].cmd).toBeUndefined();
  const list = '1 Krenko, Mob Boss\n1 Talrand, Sky Summoner\n98 Island';
  b.say({ t: 'deck', label: 'Ben\'s deck', text: list, c: 'Talrand, Sky Summoner' });
  expect(a.last().seats[1].cmd).toEqual(['Talrand, Sky Summoner']);
  b.say({ t: 'deck', label: 'Ben\'s deck', text: list, c: 'Krenko, Mob Boss' }); // another commander for the same list
  expect(a.last().seats[1].cmd).toEqual(['Krenko, Mob Boss']);
  a.say({ t: 'addai', pick: { deck: 7 } }); a.say({ t: 'addai', pick: { random: 'std' } });
  expect(b.last().ai).toEqual([{ name: 'Anna', deck: 'Pair', cmd: ['Tymna the Weaver', 'Thrasios, Triton Hero'] }, { name: 'Computer', deck: 'Random deck' }]);
  expect(JSON.stringify(b.last())).not.toContain('Island'); // names of commanders only, never the list
  lobby.close();
});

test('the commander at the table is the one the game deals, for every finished deck', () => {
  const req = createRequire(import.meta.url), D = req('../../src/decks.js');
  const L = Object.keys(D.PRE).map(k => D.preList(k)), shown = L.map(t => deckCommanders(t)); // from the server's index of names
  expect(L.length).toBeGreaterThan(4);
  const E = req('../../src/engine.js'); // the same lists with the full card data
  E.DB.clear(); E.loadDB(gunzipSync(readFileSync(new URL('../../src/cards.gz', import.meta.url))).toString('utf8').replace(/\r\n?/g, '\n'));
  L.forEach((t, i) => { const cmd = E.parseDeck(t).cmd; expect(cmd.length).toBeGreaterThan(0); expect(shown[i]).toEqual(cmd); });
  // not in the card data yet, a back face, no commander, no list at all
  expect(deckCommanders('Commander\n1 Brand New Hero\n\nDeck\n1 Krenko, Mob Boss\n98 Mountain')).toEqual(['Brand New Hero']);
  expect(deckCommanders('99 Forest')).toEqual([]);
  expect(deckCommanders(null)).toEqual([]);
});
