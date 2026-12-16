// Deck links: the server fetches Archidekt and Moxfield decks for the page. No network: fetch is replaced.
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp, deckSource } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ctt-deck-'));
let server, base;
const calls = [];
const fake = async url => {
  calls.push(url);
  if (url.includes('/404')) return new Response('no', { status: 404 });
  if (url.startsWith('https://archidekt.com/api/decks/123/')) return Response.json({ name: 'Ark Deck', categories: [{ name: 'Commander', isPremier: true }], cards: [
    { quantity: 1, categories: ['Commander'], card: { oracleCard: { name: 'Zul Ashur, Lich Lord' } } },
    { quantity: 99, categories: ['Land'], card: { oracleCard: { name: 'Swamp' } } }] });
  if (url.startsWith('https://api2.moxfield.com/v3/decks/all/AbC_d-1')) return Response.json({ name: 'Mox Deck', boards: {
    commanders: { cards: { a: { quantity: 1, card: { name: 'Zul Ashur, Lich Lord' } } } },
    mainboard: { cards: { b: { quantity: 99, card: { name: 'Swamp' } } } } } });
  return new Response('?', { status: 500 });
};
beforeAll(() => {
  const pub = join(dir, 'public'); mkdirSync(pub);
  writeFileSync(join(pub, 'index.html'), '<!DOCTYPE html><p>x</p>');
  writeFileSync(join(dir, 'VERSION'), '18 2026-12-16\n');
  const app = createApp(loadConfig({ PUBLIC_DIR: pub, VERSION_FILE: join(dir, 'VERSION') }), { log: () => {}, fetchImpl: fake });
  server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch, error: app.error });
  base = `http://127.0.0.1:${server.port}`;
});
afterAll(() => { server.stop(true); rmSync(dir, { recursive: true, force: true }); });
const deck = async link => { const r = await fetch(`${base}/api/deck?url=${encodeURIComponent(link)}`); return { status: r.status, body: await r.json() }; };

test('only Archidekt and Moxfield deck links are accepted, and the API address is built by the server', () => {
  expect(deckSource('https://archidekt.com/decks/123/zombies')?.api).toBe('https://archidekt.com/api/decks/123/');
  expect(deckSource('https://www.moxfield.com/decks/AbC_d-1')?.api).toBe('https://api2.moxfield.com/v3/decks/all/AbC_d-1');
  for (const bad of ['', 'not a link', 'https://evil.example/decks/1', 'https://archidekt.com.evil.example/decks/1', 'file:///etc/passwd', 'https://archidekt.com/decks/abc', 'https://moxfield.com/decks/../x'])
    expect(deckSource(bad)).toBeNull();
});
test('Archidekt deck', async () => {
  const r = await deck('https://archidekt.com/decks/123/zombies');
  expect(r.status).toBe(200);
  expect(r.body.name).toBe('Ark Deck');
  expect(r.body.t).toContain('Commander\n1 Zul Ashur, Lich Lord');
  expect(r.body.t).toContain('99 Swamp');
});
test('Moxfield deck', async () => {
  const r = await deck('https://moxfield.com/decks/AbC_d-1');
  expect(r.status).toBe(200);
  expect(r.body.t).toContain('1 Zul Ashur, Lich Lord');
});
test('answers are cached', async () => {
  const n = calls.length;
  await deck('https://archidekt.com/decks/123/');
  expect(calls.length).toBe(n);
});
test('errors are reported, bad links are refused without a request', async () => {
  const n = calls.length;
  expect((await deck('https://example.com/decks/1')).status).toBe(400);
  expect(calls.length).toBe(n);
  const r = await deck('https://moxfield.com/decks/404x');
  expect(r.status).toBe(502);
});
