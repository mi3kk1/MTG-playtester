// Tests for the self-hosted server. Run: node --test tests/server/   (or: npm run test:server)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { createApp, CSP } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';
import { decklist } from '../../tools/fetch-decks.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ctt-'));
const pub = join(dir, 'public'), data = join(dir, 'data');
const PAGE = '<!DOCTYPE html><html><body>' + 'Commander '.repeat(2000) + '</body></html>';
let app, base;

before(async () => {
  mkdirSync(pub); mkdirSync(data);
  writeFileSync(join(pub, 'index.html'), PAGE);
  writeFileSync(join(pub, 'decks.json'), '{"decks":[]}\n');
  writeFileSync(join(dir, 'VERSION'), '17 2026-12-16\n');
  const cfg = loadConfig({ PUBLIC_DIR: pub, DATA_DIR: data, VERSION_FILE: join(dir, 'VERSION'), PORT: '0' });
  app = createApp(cfg, { log: () => {} });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  base = { host: '127.0.0.1', port: app.server.address().port };
});
after(() => { app.server.close(); rmSync(dir, { recursive: true, force: true }); });

// raw HTTP request, so paths like /../x are sent as they are
function req(path, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const r = request({ ...base, path, method, headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    r.on('error', reject);
    r.end();
  });
}

test('serves the page with security headers', async () => {
  const r = await req('/');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'text/html; charset=utf-8');
  assert.equal(r.body.toString(), PAGE);
  assert.equal(r.headers['content-security-policy'], CSP);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.equal(r.headers['x-frame-options'], 'DENY');
  assert.equal(r.headers['x-robots-tag'], 'noindex, nofollow');
  assert.match(r.headers.etag, /^"[\w-]+"$/);
  assert.equal(r.headers.vary, 'Accept-Encoding');
  assert.equal((await req('/index.html')).body.toString(), PAGE);
});

test('compresses with brotli and gzip', async () => {
  const br = await req('/', { headers: { 'accept-encoding': 'gzip, deflate, br' } });
  assert.equal(br.headers['content-encoding'], 'br');
  assert.equal(brotliDecompressSync(br.body).toString(), PAGE);
  assert.ok(br.body.length < PAGE.length / 10);
  const gz = await req('/', { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(gz.headers['content-encoding'], 'gzip');
  assert.equal(gunzipSync(gz.body).toString(), PAGE);
  const none = await req('/', { headers: { 'accept-encoding': 'br;q=0, gzip;q=0' } });
  assert.equal(none.headers['content-encoding'], undefined);
});

test('answers 304 for a known ETag', async () => {
  const { headers } = await req('/');
  const r = await req('/', { headers: { 'if-none-match': headers.etag } });
  assert.equal(r.status, 304);
  assert.equal(r.body.length, 0);
});

test('serves decks.json and ignores the query string', async () => {
  const r = await req('/decks.json?t=12345');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'application/json; charset=utf-8');
  assert.deepEqual(JSON.parse(r.body), { decks: [] });
});

test('reloadDecks picks up a refreshed decks.json from DATA_DIR', async () => {
  writeFileSync(join(data, 'decks.json'), '{"decks":[{"id":1}]}\n');
  app.reloadDecks();
  assert.deepEqual(JSON.parse((await req('/decks.json')).body), { decks: [{ id: 1 }] });
});

test('health check reports the version', async () => {
  const r = await req('/healthz');
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(r.body), { status: 'ok', version: '17', date: '2026-12-16' });
});

test('robots.txt keeps search engines out', async () => {
  assert.match((await req('/robots.txt')).body.toString(), /Disallow: \//);
});

test('nothing outside the fixed set of files is reachable', async () => {
  for (const p of ['/../VERSION', '/..%2fVERSION', '/%2e%2e/VERSION', '/public/index.html', '/src/engine.js', '/server/app.mjs', '/.env', '/decks.json/', '//index.html']) {
    const r = await req(p);
    assert.equal(r.status, 404, p);
    assert.equal(r.headers['content-security-policy'], CSP, p);
  }
});

test('only GET and HEAD are allowed', async () => {
  for (const m of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const r = await req('/', { method: m });
    assert.equal(r.status, 405, m);
    assert.equal(r.headers.allow, 'GET, HEAD');
  }
  const h = await req('/', { method: 'HEAD' });
  assert.equal(h.status, 200);
  assert.equal(h.body.length, 0);
});

test('WebSocket upgrades are refused for now', async () => {
  await assert.rejects(req('/', { headers: { connection: 'Upgrade', upgrade: 'websocket' } }));
});

test('config rejects invalid numbers', () => {
  assert.throws(() => loadConfig({ PORT: 'abc' }));
  assert.throws(() => loadConfig({ PORT: '70000' }));
  assert.throws(() => loadConfig({ DECKS_REFRESH_HOURS: '-1' }));
  assert.throws(() => loadConfig({ DECKS_REFRESH_HOURS: '700' })); // beyond what setInterval can wait
  const c = loadConfig({});
  assert.equal(c.port, 8080);
  assert.equal(c.dataDir, null);
  assert.equal(c.noIndex, true);
});

test('decklist keeps commanders apart and skips sideboard and maybeboard', () => {
  const card = (name, n, cat) => ({ quantity: n, categories: [cat], card: { oracleCard: { name } } });
  const l = decklist({
    categories: [{ name: 'Commander', isPremier: true }, { name: 'Ramp' }, { name: 'Sideboard', includedInDeck: true }, { name: 'Maybe', includedInDeck: false }],
    cards: [card('Tannuk, Steadfast Second', 1, 'Commander'), card('Sol Ring', 1, 'Ramp'), card('Mountain', 30, 'Ramp'),
      card('Duress', 1, 'Sideboard'), card('Shock', 1, 'Maybe'), card('Gone', 1, 'Ramp'), { ...card('Deleted', 1, 'Ramp'), deletedAt: 'x' }],
  });
  assert.equal(l.cmd, 1);
  assert.equal(l.count, 33);
  assert.equal(l.t, 'Commander\n1 Tannuk, Steadfast Second\n\nDeck\n1 Gone\n30 Mountain\n1 Sol Ring');
});
