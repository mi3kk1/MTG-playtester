// Tests for the online lobby: the pure logic, and real WebSocket connections through Bun.serve.
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLobby, cleanName, roomCode, PROTOCOL } from '../../server/lobby.mjs';
import { createApp } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';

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
  expect(a.last()).toEqual({ t: 'room', code, host: a.id, seats: [{ id: a.id, name: 'Ann', online: true }] });
  b.say({ t: 'hello', name: 'Ben' });
  b.say({ t: 'join', code: code.toLowerCase() });
  const room = { t: 'room', code, host: a.id, seats: [{ id: a.id, name: 'Ann', online: true }, { id: b.id, name: 'Ben', online: true }] };
  expect(a.last()).toEqual(room);
  expect(b.last()).toEqual(room);
  a.say({ t: 'leave' });
  expect(a.last()).toEqual({ t: 'left' });
  expect(b.last()).toEqual({ t: 'room', code, host: b.id, seats: [{ id: b.id, name: 'Ben', online: true }] });
  b.say({ t: 'leave' });
  b.drop();
  expect(lobby.stats()).toEqual({ clients: 1, rooms: 0 });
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
  expect(b.last()).toEqual({ t: 'room', code, host: b.id, seats: [{ id: a.id, name: 'Ann', online: false }, { id: b.id, name: 'Ben', online: true }] });
  expect(lobby.stats()).toEqual({ clients: 1, rooms: 1 });
  const a2 = fake(lobby); // reload: new connection, same token
  a2.say({ t: 'resume', token: 'wrong' });
  expect(a2.last()).toMatchObject({ t: 'error', code: 'resume' });
  a2.say({ t: 'resume', token: a.token });
  expect(a2.id).toBe(a.id);
  expect(a2.got.at(-2)).toEqual({ t: 'welcome', v: PROTOCOL, id: a.id, token: a.token });
  expect(a2.last().seats.map(s => s.online)).toEqual([true, true]);
  expect(lobby.stats()).toEqual({ clients: 2, rooms: 1 });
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
  c.ws.send('x'.repeat(8 * 1024));
  expect(await c.closed).not.toBe(1000);
});
