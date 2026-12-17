// Tests for the self-hosted server. Run with Bun: bun test tests/server   (or: npm run test:server)
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect } from 'node:net';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { createApp, CSP, gameCsp, scriptHashes } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';
import { decklist } from '../../tools/fetch-decks.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ctt-'));
const pub = join(dir, 'public'), data = join(dir, 'data');
const PAGE = '<!DOCTYPE html><html><body>' + 'Commander '.repeat(2000) + '</body></html>';
let app, server, base;

beforeAll(() => {
  mkdirSync(pub); mkdirSync(data);
  writeFileSync(join(pub, 'index.html'), PAGE);
  writeFileSync(join(pub, 'decks.json'), '{"stand":"2026-12-01T00:00","decks":[]}\n');
  writeFileSync(join(dir, 'VERSION'), '17 2026-12-16\n');
  const cfg = loadConfig({ PUBLIC_DIR: pub, DATA_DIR: data, VERSION_FILE: join(dir, 'VERSION') });
  app = createApp(cfg, { log: () => {} });
  server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch, error: app.error });
  base = `http://127.0.0.1:${server.port}`;
});
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });

// fetch without automatic decompression, so the encoded bytes can be checked
const get = (path, init = {}) => fetch(base + path, { decompress: false, ...init });

// raw HTTP request, so paths like /../x reach the server as they are; returns the status code
function rawStatus(path) {
  return new Promise((resolve, reject) => {
    const s = connect(server.port, '127.0.0.1', () => s.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
    let buf = '';
    s.on('data', d => { buf += d; });
    s.on('end', () => resolve(Number(buf.split(' ')[1])));
    s.on('error', reject);
  });
}

test('serves the page with security headers', async () => {
  const r = await get('/', { headers: { 'accept-encoding': 'identity' } });
  expect(r.status).toBe(200);
  expect(r.headers.get('content-type')).toBe('text/html; charset=utf-8');
  expect(await r.text()).toBe(PAGE);
  expect(r.headers.get('content-security-policy')).toBe(gameCsp(PAGE));
  expect(r.headers.get('content-security-policy')).not.toMatch(/script-src[^;]*unsafe-inline/);
  expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  expect(r.headers.get('x-frame-options')).toBe('DENY');
  expect(r.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  expect(r.headers.get('etag')).toMatch(/^"[\w-]+"$/);
  expect(r.headers.get('vary')).toBe('Accept-Encoding');
  expect(await (await get('/index.html', { headers: { 'accept-encoding': 'identity' } })).text()).toBe(PAGE);
});

test('compresses with brotli and gzip, each with its own ETag', async () => {
  const br = await get('/', { headers: { 'accept-encoding': 'gzip, deflate, br' } });
  expect(br.headers.get('content-encoding')).toBe('br');
  const brBody = Buffer.from(await br.arrayBuffer());
  expect(brotliDecompressSync(brBody).toString()).toBe(PAGE);
  expect(brBody.length).toBeLessThan(PAGE.length / 10);
  const gz = await get('/', { headers: { 'accept-encoding': 'gzip' } });
  expect(gz.headers.get('content-encoding')).toBe('gzip');
  expect(gunzipSync(Buffer.from(await gz.arrayBuffer())).toString()).toBe(PAGE);
  const none = await get('/', { headers: { 'accept-encoding': 'br;q=0, gzip;q=0' } });
  expect(none.headers.get('content-encoding')).toBeNull();
  expect(new Set([br, gz, none].map(r => r.headers.get('etag'))).size).toBe(3);
});

test('answers 304 for a known ETag', async () => {
  const etag = (await get('/', { headers: { 'accept-encoding': 'br' } })).headers.get('etag');
  const r = await get('/', { headers: { 'accept-encoding': 'br', 'if-none-match': etag } });
  expect(r.status).toBe(304);
  expect((await r.arrayBuffer()).byteLength).toBe(0);
});

test('serves decks.json and ignores the query string', async () => {
  const r = await get('/decks.json?t=12345', { headers: { 'accept-encoding': 'identity' } });
  expect(r.status).toBe(200);
  expect(r.headers.get('content-type')).toBe('application/json; charset=utf-8');
  expect((await r.json()).decks).toEqual([]);
});

test('reloadDecks serves the newer of the refreshed and the bundled decks.json', async () => {
  const decks = async () => (await (await get('/decks.json', { headers: { 'accept-encoding': 'identity' } })).json()).decks;
  writeFileSync(join(data, 'decks.json'), '{"stand":"2026-12-16T04:17","decks":[{"id":1}]}\n');
  app.reloadDecks();
  expect(await decks()).toEqual([{ id: 1 }]);
  // an older copy in the data folder (e.g. from a previous image) loses against newer bundled lists
  writeFileSync(join(data, 'decks.json'), '{"stand":"2026-11-01T04:17","decks":[{"id":2}]}\n');
  app.reloadDecks();
  expect(await decks()).toEqual([]);
});

test('health check reports the version', async () => {
  const r = await get('/healthz');
  expect(r.status).toBe(200);
  const j = await r.json();
  expect(j).toMatchObject({ status: 'ok', version: '17', date: '2026-12-16', clients: 0, rooms: 0, games: 0 });
  if ('lan' in j) expect(Array.isArray(j.lan)).toBe(true); // only for a page opened as localhost
});

test('robots.txt keeps search engines out', async () => {
  expect(await (await get('/robots.txt', { headers: { 'accept-encoding': 'identity' } })).text()).toContain('Disallow: /');
});

test('nothing outside the fixed set of files is reachable', async () => {
  for (const p of ['/../VERSION', '/..%2fVERSION', '/%2e%2e/VERSION', '/public/index.html', '/src/engine.js', '/server/app.mjs', '/.env', '/decks.json/', '//index.html', '/index.html%00']) {
    expect([p, await rawStatus(p)]).toEqual([p, 404]);
  }
  const r = await get('/nope');
  expect(r.status).toBe(404);
  expect(r.headers.get('content-security-policy')).toBe(CSP);
});

test('only GET and HEAD are allowed', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const r = await get('/', { method });
    expect([method, r.status]).toEqual([method, 405]);
    expect(r.headers.get('allow')).toBe('GET, HEAD');
  }
  const h = await get('/', { method: 'HEAD' });
  expect(h.status).toBe(200);
  expect((await h.arrayBuffer()).byteLength).toBe(0);
});

test('upgrades are refused outside /ws', async () => {
  const r = await get('/', { headers: { connection: 'Upgrade', upgrade: 'websocket' } });
  expect(r.status).toBe(400);
});

test('config accepts only whole numbers in range', () => {
  for (const env of [{ PORT: 'abc' }, { PORT: '70000' }, { PORT: '80.5' }, { DECKS_REFRESH_HOURS: '-1' }, { DECKS_REFRESH_HOURS: '0.001' }, { DECKS_REFRESH_HOURS: '700' }])
    expect(() => loadConfig(env)).toThrow();
  const c = loadConfig({});
  expect(c.port).toBe(8080);
  expect(c.dataDir).toBeNull();
  expect(c.noIndex).toBe(true);
});

test('decklist keeps commanders apart and skips sideboard and maybeboard', () => {
  const card = (name, n, cat) => ({ quantity: n, categories: [cat], card: { oracleCard: { name } } });
  const l = decklist({
    categories: [{ name: 'Commander', isPremier: true }, { name: 'Ramp' }, { name: 'Sideboard', includedInDeck: true }, { name: 'Maybe', includedInDeck: false }],
    cards: [card('Tannuk, Steadfast Second', 1, 'Commander'), card('Sol Ring', 1, 'Ramp'), card('Mountain', 30, 'Ramp'),
      card('Duress', 1, 'Sideboard'), card('Shock', 1, 'Maybe'), card('Gone', 1, 'Ramp'), { ...card('Deleted', 1, 'Ramp'), deletedAt: 'x' }],
  });
  expect(l.cmd).toBe(1);
  expect(l.count).toBe(33);
  expect(l.t).toBe('Commander\n1 Tannuk, Steadfast Second\n\nDeck\n1 Gone\n30 Mountain\n1 Sol Ring');
});

test('only the page\'s own inline scripts may run', () => {
  const page = '<html><script>a()</script><p>x</p><script type="module">b()</script></html>';
  const [h1, h2] = scriptHashes(page);
  // the same hashes a browser computes for the two blocks
  expect(h1).toBe(require('node:crypto').createHash('sha256').update('a()').digest('base64'));
  expect(h2).toBe(require('node:crypto').createHash('sha256').update('b()').digest('base64'));
  const csp = gameCsp(page);
  expect(csp).toContain(`script-src 'self' 'sha256-${h1}' 'sha256-${h2}';`);
  expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  expect(CSP).toMatch(/script-src 'self';/);
});
