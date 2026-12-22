// Accounts: invitations, login, sessions, the admin page and the WebSocket behind a login.
// Run with Bun: bun test tests/server
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, viaProxy } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';
import { openAccounts, cleanAccountName, passwordProblem } from '../../server/accounts.mjs';
import { safeNext, PAGE_CSP, PAGES } from '../../server/auth.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ctt-acc-'));
const pub = join(dir, 'public');
let t = Date.parse('2026-12-17T12:00:00Z');
const now = () => t;
// fast hashes keep the tests quick; the real argon2id is checked once below
const hash = async pw => 'test$' + Bun.hash(pw).toString(16);
const verify = async (pw, h) => h === 'test$' + Bun.hash(pw).toString(16);
let acc, app, server, base, origin;

beforeAll(() => {
  mkdirSync(pub);
  writeFileSync(join(pub, 'index.html'), '<!DOCTYPE html><title>game</title>');
  const cfg = loadConfig({ PUBLIC_DIR: pub, DATA_DIR: dir });
  acc = openAccounts(':memory:', { now, hash, verify });
  app = createApp(cfg, { log: () => {}, accounts: acc, authLimits: { login: 1000, signup: 1000, invite: 1000, any: 10000 } });
  server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch, error: app.error, websocket: app.websocket });
  base = `http://127.0.0.1:${server.port}`; origin = base;
});
afterAll(() => { server.stop(true); acc.close(); rmSync(dir, { recursive: true, force: true }); });

const get = (path, cookie, init = {}) => fetch(base + path, { redirect: 'manual', ...init, headers: { ...(cookie ? { cookie } : {}), ...(init.headers || {}) } });
const post = (path, body, cookie, headers = {}) => fetch(base + path, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/json', origin, ...(cookie ? { cookie } : {}), ...headers }, body: JSON.stringify(body) });
const cookieOf = r => (r.headers.get('set-cookie') || '').split(';')[0];
async function signup(token, name, password) { const r = await post('/api/register', { token, name, password }); return { r, j: await r.json(), cookie: cookieOf(r) }; }
async function login(name, password) { const r = await post('/api/login', { name, password }); return { r, j: await r.json(), cookie: cookieOf(r) }; }

let admin, friend; // cookies

test('names and passwords are checked', () => {
  expect(cleanAccountName('  Anna  Lena ')).toBe('Anna Lena');
  for (const bad of ['ab', 'x'.repeat(25), '<b>', ' _x_ ', 'a\u0000bc', '-abc']) expect([bad, cleanAccountName(bad)]).toEqual([bad, null]);
  expect(passwordProblem('short')).toMatch(/at least/);
  expect(passwordProblem('aaaaaaaaaaaa')).toMatch(/simple/);
  expect(passwordProblem('mi3kk-rules-123', 'mi3kk')).toMatch(/name/);
  expect(passwordProblem('green ramp all day')).toBe('');
});

test('the whole site needs a login', async () => {
  const r = await get('/');
  expect(r.status).toBe(303);
  expect(r.headers.get('location')).toBe('/login');
  expect((await get('/?table=ABC234')).headers.get('location')).toBe('/login?next=%2F%3Ftable%3DABC234');
  expect((await get('/index.html')).status).toBe(303);
  expect((await get('/api/deck?url=https://archidekt.com/decks/1')).status).toBe(401);
  expect((await get('/ws', null, { headers: { upgrade: 'websocket', connection: 'Upgrade', origin } })).status).toBe(401);
  expect((await get('/admin')).status).toBe(404);
  expect((await get('/nope')).status).toBe(404);
  // open: login page, invitation page, robots.txt and a health check that only says "ok"
  expect((await get('/login')).status).toBe(200);
  expect((await get('/welcome')).status).toBe(200);
  expect((await get('/robots.txt')).status).toBe(200);
  expect(await (await get('/healthz')).json()).toEqual({ status: 'ok' });
});

test('nobody can sign up without an invitation', async () => {
  for (const token of ['', 'x'.repeat(43), 'not a token', null]) {
    const { r } = await signup(token, 'Mallory', 'green ramp all day');
    expect(r.status).toBe(400);
  }
  expect(acc.users()).toEqual([]);
});

test('the first account comes from an admin invitation made on the server', async () => {
  const { token } = acc.createInvite('admin', { hours: 24 });
  expect((await post('/api/invite', { token })).status).toBe(200);
  expect(await (await post('/api/invite', { token })).json()).toEqual({ kind: 'admin', expires: t + 24 * 3600_000 });
  const s = await signup(token, 'Owner', 'my very long table password');
  expect(s.r.status).toBe(200);
  expect(s.j.user).toMatchObject({ name: 'Owner', admin: true });
  const raw = s.r.headers.get('set-cookie');
  expect(raw).toMatch(/^__Host-ctt=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=43200; Secure$/); // 12 hours for the admin
  admin = s.cookie;
  // the link works once, and there is never a second admin
  expect((await signup(token, 'Owner2', 'my very long table password')).r.status).toBe(400);
  expect(() => acc.createInvite('admin')).toThrow();
  expect(() => acc.db.query("INSERT INTO users (name, hash, role, created) VALUES ('X2', 'h', 'admin', 0)").run()).toThrow();
});

test('only the admin can create invitations, and each works once', async () => {
  const r = await post('/api/admin/invite', { note: 'Player 2', days: 3 }, admin);
  expect(r.status).toBe(200);
  const { path, expires } = await r.json();
  expect(path).toMatch(/^\/welcome#[\w-]{43}$/);
  expect(expires).toBe(t + 3 * 86_400_000);
  const token = path.split('#')[1];
  // two sign-ups with the same link at once: only one gets an account
  const [a, b] = await Promise.all([signup(token, 'Friend', 'counterspell every turn'), signup(token, 'Friend2', 'counterspell every turn')]);
  expect([a.r.status, b.r.status].sort()).toEqual([200, 400]);
  friend = (a.r.status === 200 ? a : b).cookie;
  expect(acc.users().map(u => u.name).sort()).toEqual(['Owner', (a.r.status === 200 ? 'Friend' : 'Friend2')].sort());
  if (b.r.status === 200) { acc.db.query("UPDATE users SET name = 'Friend' WHERE name = 'Friend2'").run(); }
  const f = (await signup(token, 'Third', 'counterspell every turn'));
  expect(f.r.status).toBe(400);
  // a friend's session is a normal one (30 days) and has no admin rights
  for (const p of ['/api/admin/state', '/api/admin/invite', '/api/admin/disable', '/api/admin/delete', '/api/admin/reset', '/api/admin/logout'])
    expect([p, (await post(p, { id: 1, on: true }, friend)).status]).toEqual([p, 404]);
  expect((await get('/admin', friend)).status).toBe(404);
  expect((await get('/admin', admin)).status).toBe(200);
  expect(acc.users().find(u => u.admin).disabled).toBe(false);
});

test('expired and revoked invitations do not work', async () => {
  const e = acc.createInvite('user', { days: 1 });
  t += 86_400_000 + 1;
  expect((await post('/api/invite', { token: e.token })).status).toBe(404);
  admin = (await login('Owner', 'my very long table password')).cookie; // the admin's 12 hours are over
  const r = acc.createInvite('user', { days: 2 });
  const id = acc.invites().find(i => i.open).id;
  expect(await (await post('/api/admin/revoke', { id }, admin)).json()).toEqual({ ok: true });
  expect((await signup(r.token, 'Late', 'counterspell every turn')).r.status).toBe(400);
  expect(acc.createInvite('user', { days: 999 }).expires).toBe(t + 14 * 86_400_000); // at most 14 days
});

test('the admin session ends after 12 hours', async () => {
  expect((await get('/', admin)).status).toBe(200);
  t += 13 * 3600_000;
  expect((await get('/', admin)).status).toBe(303);
  expect((await get('/', friend)).status).toBe(200);
  admin = (await login('owner', 'my very long table password')).cookie; // names ignore case
  expect((await get('/', admin)).status).toBe(200);
});

test('posts must come from this site and carry JSON', async () => {
  expect((await post('/api/login', { name: 'Owner', password: 'x' }, null, { origin: 'https://evil.example' })).status).toBe(403);
  const noOrigin = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  expect(noOrigin.status).toBe(403);
  const form = await fetch(base + '/api/login', { method: 'POST', headers: { origin, 'content-type': 'application/x-www-form-urlencoded' }, body: 'name=a' });
  expect(form.status).toBe(400);
  expect((await post('/api/admin/invite', {}, admin, { origin: 'https://evil.example' })).status).toBe(403);
});

test('wrong passwords: one message for every case, then the account is locked', async () => {
  const a = await login('Friend', 'wrong password!!'), b = await login('Nobody', 'wrong password!!');
  expect(a.j.error).toBe(b.j.error);
  for (let i = 0; i < 4; i++) await login('Friend', 'wrong password!!');
  const locked = await login('Friend', 'counterspell every turn'); // the fifth was wrong: locked now, even with the right one
  expect(locked.r.status).toBe(429);
  t += 16 * 60_000;
  const ok = await login('Friend', 'counterspell every turn');
  expect(ok.r.status).toBe(200);
  friend = ok.cookie;
  expect(acc.events(50).some(e => e.kind === 'login failed' && e.user === 'Friend')).toBe(true);
});

test('the health check tells the page who is logged in', async () => {
  expect(await (await get('/healthz', friend)).json()).toMatchObject({ status: 'ok', user: { name: 'Friend', admin: false } });
  expect((await (await get('/healthz', admin)).json()).user).toEqual({ name: 'Owner', admin: true });
});

function socket(cookie) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/ws', { headers: { cookie, origin } });
  const got = [];
  let wake = () => {};
  ws.onmessage = e => { got.push(JSON.parse(e.data)); wake(); };
  ws.closed = new Promise(r => { ws.onclose = e => r(e.code); });
  ws.next = async (tt) => { for (let i = 0; i < 100; i++) { const m = got.find(x => x.t === tt); if (m) { got.splice(got.indexOf(m), 1); return m; } await new Promise(r => { wake = r; setTimeout(r, 30); }); } throw new Error('no ' + tt); };
  return ws;
}

test('online, the name is the account name and cannot be changed', async () => {
  const ws = socket(friend);
  await ws.next('welcome');
  ws.send(JSON.stringify({ t: 'hello', name: 'Owner' }));
  ws.send(JSON.stringify({ t: 'create' }));
  const room = await ws.next('room');
  expect(room.seats[0].name).toBe('Friend');
  ws.close();
  await ws.closed;
});

test('a seat can only be taken back by the same account', async () => {
  const a = socket(friend);
  const w = await a.next('welcome');
  a.send(JSON.stringify({ t: 'create' }));
  await a.next('room');
  a.close(); await a.closed;
  const b = socket(admin);
  await b.next('welcome');
  b.send(JSON.stringify({ t: 'resume', token: w.token }));
  expect((await b.next('error')).code).toBe('resume');
  b.close(); await b.closed;
  const c = socket(friend);
  await c.next('welcome');
  c.send(JSON.stringify({ t: 'resume', token: w.token }));
  expect((await c.next('welcome')).id).toBe(w.id);
  c.send(JSON.stringify({ t: 'leave' }));
  await c.next('left');
  c.close(); await c.closed;
});

test('logging out ends open connections', async () => {
  const ws = socket(friend);
  await ws.next('welcome');
  const r = await post('/api/logout', {}, friend);
  expect(r.headers.get('set-cookie')).toMatch(/^__Host-ctt=; .*Max-Age=0/);
  expect(await ws.closed).toBe(4001);
  expect((await get('/', friend)).status).toBe(303);
  friend = (await login('Friend', 'counterspell every turn')).cookie;
});

test('a disabled account is logged out and cannot log in; the admin cannot be disabled', async () => {
  const id = acc.userByName('Friend').id;
  const ws = socket(friend);
  await ws.next('welcome');
  expect(await (await post('/api/admin/disable', { id, on: true }, admin)).json()).toEqual({ ok: true });
  expect(await ws.closed).toBe(4001);
  expect((await login('Friend', 'counterspell every turn')).r.status).toBe(401);
  expect(await (await post('/api/admin/disable', { id: acc.userByName('Owner').id, on: true }, admin)).json()).toEqual({ ok: false });
  expect(await (await post('/api/admin/delete', { id: acc.userByName('Owner').id }, admin)).json()).toEqual({ ok: false });
  await post('/api/admin/disable', { id, on: false }, admin);
  friend = (await login('Friend', 'counterspell every turn')).cookie;
  expect((await get('/', friend)).status).toBe(200);
});

test('a reset link sets a new password and logs out everywhere', async () => {
  const id = acc.userByName('Friend').id;
  const { path } = await (await post('/api/admin/reset', { id }, admin)).json();
  const token = path.split('#')[1];
  expect(await (await post('/api/invite', { token })).json()).toMatchObject({ kind: 'reset', name: 'Friend' });
  const s = await signup(token, 'ignored', 'a brand new password');
  expect(s.j.user.name).toBe('Friend');
  expect((await get('/', friend)).status).toBe(303); // the old session is gone
  expect((await login('Friend', 'counterspell every turn')).r.status).toBe(401);
  friend = (await login('Friend', 'a brand new password')).cookie;
  // changing the password needs the old one
  expect((await post('/api/password', { old: 'nope', password: 'another new password' }, friend)).status).toBe(400);
  const ch = await post('/api/password', { old: 'a brand new password', password: 'another new password' }, friend);
  expect(ch.status).toBe(200);
  expect((await get('/', friend)).status).toBe(303);
  expect((await get('/', cookieOf(ch))).status).toBe(200);
});

test('the database keeps only hashes of tokens and passwords', () => {
  for (const row of acc.db.query('SELECT token FROM sessions UNION ALL SELECT token FROM invites').all()) expect(row.token).toMatch(/^[\w-]{43}$/);
  for (const u of acc.db.query('SELECT hash FROM users').all()) expect(u.hash).toMatch(/^test\$/);
});

test('after login only paths on this server are followed', () => {
  expect(safeNext('/?table=ABC234')).toBe('/?table=ABC234');
  for (const bad of ['//evil.example', 'https://evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', 'javascript:alert(1)', '/' + 'a'.repeat(300)]) expect(safeNext(bad)).toBe('/');
});

test('real passwords are hashed with argon2id', async () => {
  const real = openAccounts(':memory:');
  const { token } = real.createInvite('user');
  const r = await real.redeem(token, 'Real', 'green ramp all day');
  expect(r.user.name).toBe('Real');
  expect(real.db.query('SELECT hash FROM users').get().hash).toMatch(/^\$argon2id\$/);
  expect((await real.login('Real', 'green ramp all day')).user).toBeTruthy();
  expect((await real.login('Real', 'green ramp all night')).error).toBeTruthy();
  real.close();
});

test('login and sign-up tries are limited per address', async () => {
  const strict = createApp(loadConfig({ PUBLIC_DIR: pub }), { log: () => {}, accounts: acc, authLimits: { login: 3, signup: 2, invite: 2, any: 100 } });
  const s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: strict.fetch });
  const u = `http://127.0.0.1:${s.port}`;
  const p = (path, body) => fetch(u + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: u }, body: JSON.stringify(body) });
  const codes = async (path, body, n) => { const a = []; for (let i = 0; i < n; i++) a.push((await p(path, body)).status); return a; };
  expect(await codes('/api/login', { name: 'Nobody', password: 'x' }, 4)).toEqual([401, 401, 401, 429]);
  expect(await codes('/api/register', { token: 'x', name: 'Nobody', password: 'x' }, 3)).toEqual([400, 400, 429]);
  expect(await codes('/api/invite', { token: 'x' }, 3)).toEqual([404, 404, 429]);
  s.stop(true);
});

test('CSRF: only this very server may post, even when other WebSocket origins are allowed', async () => {
  const other = createApp(loadConfig({ PUBLIC_DIR: pub, WS_ALLOWED_ORIGINS: 'https://friend.example' }), { log: () => {}, accounts: acc });
  const s = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: other.fetch });
  const u = `http://127.0.0.1:${s.port}`;
  const p = headers => fetch(u + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: '{"name":"x","password":"y"}' }).then(r => r.status);
  expect(await p({ origin: 'https://friend.example' })).toBe(403);
  expect(await p({ origin: 'null' })).toBe(403);
  expect(await p({ origin: u, 'sec-fetch-site': 'cross-site' })).toBe(403);
  expect(await p({ origin: u, 'sec-fetch-site': 'same-site' })).toBe(403);
  expect(await p({ origin: u, 'sec-fetch-site': 'same-origin' })).toBe(401);
  expect(await p({ origin: u })).toBe(401);
  s.stop(true);
  // behind Caddy with secure cookies, the page must have come over https
  const prox = createApp(loadConfig({ PUBLIC_DIR: pub, TRUST_PROXY: '1' }), { log: () => {}, accounts: acc });
  const s2 = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: prox.fetch });
  const h = `127.0.0.1:${s2.port}`;
  const q = o => fetch(`http://${h}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin: o }, body: '{"name":"x","password":"y"}' }).then(r => r.status);
  expect(await q(`http://${h}`)).toBe(403);
  expect(await q(`https://${h}`)).toBe(401);
  s2.stop(true);
});

test('account pages run no inline script and load nothing from other hosts', async () => {
  for (const path of ['/login', '/welcome', '/auth.js']) {
    const r = await get(path);
    expect([path, r.status]).toEqual([path, 200]);
    expect(r.headers.get('content-security-policy')).toBe(PAGE_CSP);
    expect(r.headers.get('referrer-policy')).toBe('no-referrer');
  }
  expect((await get('/admin', admin)).headers.get('content-security-policy')).toBe(PAGE_CSP);
  expect((await get('/admin.js', admin)).status).toBe(200);
  expect((await get('/admin.js', friend)).status).toBe(404);
  expect((await get('/admin.js')).status).toBe(404);
  for (const h of [PAGES.auth, PAGES.admin]) {
    expect(h).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/); // only <script src="…">
    expect(h).not.toMatch(/\son[a-z]+=/i);              // no inline event handlers
    expect(h).not.toMatch(/(?:src|href)=["']?(?:https?:)?\/\//i); // nothing from other hosts
  }
});

test('after login the page only follows paths on this server', () => {
  const src = PAGES.authJs.match(/const next=\(\)=>\{[\s\S]*?catch\{return'\/'\}\};/)[0];
  const next = n => new Function('location', src + ';return next()')({ search: '?next=' + n, origin: 'https://mtg.example.org' });
  expect(next(encodeURIComponent('/?table=ABC234'))).toBe('/?table=ABC234');
  expect(next('/account')).toBe('/account');
  // whatever comes out, the browser resolves it to this server
  for (const bad of ['//evil.example', '/%09/evil.example', '/%0a/evil.example', '/%0d/evil.example', '/%5C/evil.example', '/\\evil.example', 'https://evil.example', '/%2F/evil.example', 'javascript:alert(1)', '%2F%2Fevil.example', '/' + 'a'.repeat(300)]) {
    const r = next(bad);
    expect([bad, new URL(r, 'https://mtg.example.org').origin, /[\u0000-\u001f\\]/.test(r)]).toEqual([bad, 'https://mtg.example.org', false]);
  }
  for (const bad of ['//evil.example', '/%09/evil.example', '/%0a/evil.example', 'https://evil.example', 'javascript:alert(1)']) expect(next(bad)).toBe('/');
});

test('the server refuses to run without accounts on a network address', async () => {
  const p = Bun.spawn(['bun', join(import.meta.dir, '../../server/index.mjs')], { env: { ...process.env, ACCOUNTS: 'off', HOST: '0.0.0.0', PORT: '0', PUBLIC_DIR: pub }, stderr: 'pipe', stdout: 'pipe' });
  expect(await p.exited).toBe(1);
  expect(await new Response(p.stderr).text()).toContain('ACCOUNTS=off is only allowed');
});

test('wrong passwords lock only the address they came from, the whole account only after very many', async () => {
  let t2 = Date.parse('2026-12-17T12:00:00Z');
  const a = openAccounts(':memory:', { now: () => t2, hash, verify });
  const inv = a.createInvite('user');
  expect((await a.redeem(inv.token, 'Target', 'my secret deck list', '1.1.1.1')).error).toBeUndefined();
  for (let i = 0; i < 5; i++) await a.login('Target', 'guessing guessing', '6.6.6.6');
  expect((await a.login('Target', 'my secret deck list', '6.6.6.6')).locked).toBe(true); // the guesser's address is locked
  expect((await a.login('Target', 'my secret deck list', '1.1.1.1')).user?.name).toBe('Target'); // the owner is not
  // guesses from many addresses: the account itself is locked after 50 in a row, for 15 minutes
  for (let i = 0; i < 50; i++) await a.login('Target', 'guessing guessing', '7.7.' + (i >> 2) + '.' + i);
  expect((await a.login('Target', 'my secret deck list', '1.1.1.1')).locked).toBe(true);
  t2 += 16 * 60_000;
  expect((await a.login('Target', 'my secret deck list', '1.1.1.1')).user?.name).toBe('Target');
  a.close();
});

test('with PROXY_TOKEN, only requests that came through Caddy get an answer', async () => {
  const cfg = { ...loadConfig({ ACCOUNTS: 'off', HOST: '127.0.0.1' }), proxyToken: 'a'.repeat(32) };
  const app = createApp(cfg, { assets: new Map(), log: () => {} });
  const get = (p, h = {}) => app.fetch(new Request('http://127.0.0.1' + p, { headers: h }));
  expect((await get('/')).status).toBe(403);
  expect((await get('/', { 'x-proxy-token': 'b'.repeat(32) })).status).toBe(403);
  expect(await (await get('/healthz')).json()).toEqual({ status: 'ok' });
  expect((await get('/robots.txt', { 'x-proxy-token': 'a'.repeat(32) })).status).toBe(404); // through Caddy: the normal answer
  expect(viaProxy(new Request('http://x/'), { proxyToken: '' })).toBe(true);
  expect(() => loadConfig({ PROXY_TOKEN: 'short' })).toThrow();
});
