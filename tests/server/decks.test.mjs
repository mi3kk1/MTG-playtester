// Decklists on the server: checks, each account's own decks and the standard decks for computer opponents.
// Run with Bun: bun test tests/server
import { test, expect, beforeAll, afterAll } from 'bun:test';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../../server/app.mjs';
import { loadConfig } from '../../server/config.mjs';
import { openAccounts } from '../../server/accounts.mjs';
import { openDecks, checkList, cardName } from '../../server/decks.mjs';

const dir = mkdtempSync(join(tmpdir(), 'ctt-decks-'));
const pub = join(dir, 'public');
const hash = async pw => 'test$' + Bun.hash(pw).toString(16);
const verify = async (pw, h) => h === 'test$' + Bun.hash(pw).toString(16);
const LIST = n => `Commander\n1 Atraxa, Praetors' Voice\n\nDeck\n${Array.from({ length: n }, (_, i) => `1 Card ${i}`).join('\n')}\n30 Forest`;
let acc, decks, app, server, base, admin, anna, ben;

// Archidekt as the server sees it
const archidekt = id => ({
  name: 'Deck ' + id,
  categories: [{ name: 'Commander', isPremier: true }, { name: 'Ramp' }],
  cards: [{ quantity: 1, categories: ['Commander'], card: { oracleCard: { name: 'Tannuk, Steadfast Second' } } },
    { quantity: 1, categories: ['Ramp'], card: { oracleCard: { name: 'Sol Ring' } } },
    { quantity: 38, categories: ['Ramp'], card: { oracleCard: { name: 'Mountain' } } }],
});
const fetchImpl = async url => {
  const m = String(url).match(/archidekt\.com\/api\/decks\/(\d+)\//);
  if (!m) return new Response('no', { status: 404 });
  return new Response(JSON.stringify(archidekt(m[1])), { headers: { 'content-type': 'application/json' } });
};

beforeAll(async () => {
  mkdirSync(pub);
  writeFileSync(join(pub, 'index.html'), '<!DOCTYPE html><title>game</title>');
  acc = openAccounts(':memory:', { hash, verify });
  decks = openDecks(acc.db, { log: acc.log });
  expect(decks.putStandard({ archidekt: 111, name: 'Shilgengar', t: LIST(60) }).deck).toBeTruthy();
  expect(decks.putStandard({ archidekt: 222, name: 'Broken', t: '2 Sol Ring' }).error).toMatch(/Sol Ring/); // refused: two copies
  const mk = async (kind, name) => { const { token } = acc.createInvite(kind); return (await acc.redeem(token, name, 'green ramp all day')).session.token; };
  admin = '__Host-ctt=' + await mk('admin', 'Owner');
  anna = '__Host-ctt=' + await mk('user', 'Anna');
  ben = '__Host-ctt=' + await mk('user', 'Ben');
  app = createApp(loadConfig({ PUBLIC_DIR: pub }), { log: () => {}, accounts: acc, decks, fetchImpl, authLimits: { login: 1000, signup: 1000, invite: 1000, any: 10000 } });
  server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch });
  base = `http://127.0.0.1:${server.port}`;
});
afterAll(() => { server.stop(true); acc.close(); rmSync(dir, { recursive: true, force: true }); });

const post = (path, body, cookie) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: base, cookie }, body: JSON.stringify(body) })
  .then(async r => ({ status: r.status, ...(await r.json()) }));

test('lists are checked like parseDeck reads them, with the singleton rule', () => {
  expect(checkList(LIST(60))).toEqual({ cmd: ["Atraxa, Praetors' Voice"], n: 91 });
  expect(checkList('Commander\n1 A\n1 B\n1 C').error).toMatch(/two commanders/);
  expect(checkList('1 Sol Ring\n1 sol ring').error).toMatch(/2× Sol Ring/);
  expect(checkList('1 Sol Ring (C21) 263\n1 Sol Ring *F*').error).toMatch(/Sol Ring/);
  expect(checkList('Deck\n1 Sol Ring\nSideboard\n1 Sol Ring').error).toBeUndefined(); // the sideboard does not count
  expect(checkList('40 Relentless Rats\n20 Snow-Covered Island\n7 Seven Dwarves').error).toBeUndefined();
  expect(checkList('8 Seven Dwarves').error).toMatch(/Seven Dwarves/);
  expect(checkList('1 Bad\u0007Card').error).toMatch(/control/);
  expect(checkList('99 Forest\n99 Island\n99 Swamp').error).toMatch(/at most 250/);
  expect(checkList('0 Forest').error).toMatch(/Quantity/);
  expect(checkList('x'.repeat(40_001)).error).toMatch(/too long/);
  expect(cardName('Sol Ring (C21) 263')).toBe('Sol Ring');
  expect(checkList('').n).toBe(0); // an empty deck in the editor can be saved
});

test('own decks: save, list, change, delete', async () => {
  const a = await post('/api/decks/save', { name: 'Atraxa', t: LIST(60) }, anna);
  expect(a.status).toBe(200);
  expect(a.deck).toMatchObject({ name: 'Atraxa', c: "Atraxa, Praetors' Voice", rev: 1, n: 91 });
  const b = await post('/api/decks/save', { id: a.deck.id, rev: 1, name: 'Atraxa v2', t: LIST(61) }, anna);
  expect(b.deck).toMatchObject({ id: a.deck.id, rev: 2, name: 'Atraxa v2', n: 92 });
  // an older version is refused and the current one is sent back
  const c = await post('/api/decks/save', { id: a.deck.id, rev: 1, name: 'old', t: LIST(5) }, anna);
  expect(c.status).toBe(409);
  expect(c.deck.rev).toBe(2);
  expect((await post('/api/decks/list', {}, anna)).decks.map(d => d.name)).toEqual(['Atraxa v2']);
  // illegal lists are refused with the reason
  const bad = await post('/api/decks/save', { name: 'x', t: '2 Sol Ring' }, anna);
  expect([bad.status, bad.error]).toEqual([400, expect.stringMatching(/Sol Ring/)]);
  expect((await post('/api/decks/delete', { id: a.deck.id }, anna)).ok).toBe(true);
  expect((await post('/api/decks/list', {}, anna)).decks).toEqual([]);
});

test('nobody sees or changes another account\'s decks', async () => {
  const a = await post('/api/decks/save', { name: 'Private', t: LIST(10) }, anna);
  expect((await post('/api/decks/list', {}, ben)).decks).toEqual([]);
  expect((await post('/api/decks/save', { id: a.deck.id, rev: 1, name: 'mine now', t: LIST(1) }, ben)).status).toBe(404);
  expect((await post('/api/decks/delete', { id: a.deck.id }, ben)).ok).toBe(false);
  expect((await post('/api/decks/list', {}, anna)).decks[0].name).toBe('Private');
  expect((await post('/api/decks/list', {})).status).toBe(401);
  const forged = await fetch(base + '/api/decks/list', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example', cookie: anna }, body: '{}' });
  expect(forged.status).toBe(403);
  // leave Anna with no decks, so a random pick for her later has only one to choose from
  expect((await post('/api/decks/delete', { id: a.deck.id }, anna)).ok).toBe(true);
});

test('a deck link is imported into the account', async () => {
  const r = await post('/api/decks/import', { url: 'https://archidekt.com/decks/4242/tannuk' }, ben);
  expect(r.deck).toMatchObject({ name: 'Deck 4242', c: 'Tannuk, Steadfast Second', n: 40, src: 'https://archidekt.com/decks/4242/tannuk' });
  expect((await post('/api/decks/import', { url: 'https://evil.example/decks/1' }, ben)).status).toBe(502);
});

test('no decklist file for everybody: /decks.json does not exist, not even with a login', async () => {
  expect((await fetch(base + '/decks.json', { headers: { cookie: anna } })).status).toBe(404);
});

test('only the admin manages the standard decks', async () => {
  for (const p of ['/api/admin/decks', '/api/admin/decks/add', '/api/admin/decks/remove', '/api/admin/decks/refresh'])
    expect([p, (await post(p, { url: 'https://archidekt.com/decks/5', id: 1 }, anna)).status]).toEqual([p, 404]);
  expect((await post('/api/admin/decks/add', { url: 'https://moxfield.com/decks/abcd' }, admin)).status).toBe(502); // fetch mock: Moxfield unreachable
  expect((await post('/api/admin/decks/add', { url: 'https://archidekt.com/decks/5/x' }, admin)).ok).toBe(true);
  const std0 = (await post('/api/admin/decks', {}, admin)).decks;
  expect(std0.map(d => [d.archidekt, d.name])).toEqual([[5, 'Deck 5'], [111, 'Shilgengar']]);
  expect(JSON.stringify(std0)).not.toMatch(/group|Player/); // no player numbers any more
  // fetched again: Shilgengar now has Archidekt's list
  const r = await post('/api/admin/decks/refresh', {}, admin);
  expect(r).toMatchObject({ total: 2, changed: 1, failed: 0 });
  const std = (await post('/api/admin/decks', {}, admin)).decks;
  expect((await post('/api/admin/decks/remove', { id: std.find(d => d.archidekt === 5).id }, admin)).ok).toBe(true);
  expect(decks.standard().map(d => d.archidekt)).toEqual([111]);
  expect(decks.pickForBot({ deck: decks.standard()[0].id }).text).toContain('Tannuk');
  expect(acc.events(20).some(e => e.kind === 'standard deck added: Deck 5' && e.user === 'Owner')).toBe(true);
});

test('deleting an account deletes its decks', async () => {
  const id = acc.userByName('Ben').id;
  expect(decks.list(id).length).toBe(1);
  acc.remove(id);
  expect(acc.db.query('SELECT COUNT(*) AS n FROM decks WHERE user_id = ?').get(id).n).toBe(0);
});

test('computer opponents: every account sees all deck names, the lists stay on the server', async () => {
  const mine = await post('/api/decks/save', { name: 'Anna Atraxa', t: LIST(60) }, anna);
  await post('/api/decks/save', { name: 'Too small', t: LIST(5) }, anna);
  const cat = await post('/api/decks/catalog', {}, admin);
  const a = cat.players.find(p => p.name === 'Anna');
  expect(a.decks.map(d => d.name)).toContain('Anna Atraxa');
  expect(a.decks.map(d => d.name)).not.toContain('Too small'); // under 40 cards: not for opponents
  expect(JSON.stringify(cat)).not.toContain('Card 1'); // names only, no lists
  expect(cat.standard.map(d => d.name)).toEqual(['Shilgengar']);
  expect((await post('/api/decks/catalog', {})).status).toBe(401);
  // the lobby gets the deck from the server
  expect(decks.pickForBot({ deck: mine.deck.id })).toMatchObject({ name: 'Anna', label: 'Anna Atraxa', text: LIST(60) });
  const r = decks.pickForBot({ random: acc.userByName('Anna').id });
  expect(r).toMatchObject({ name: 'Anna', label: 'Random deck' });
  expect([LIST(60), LIST(10)]).toContain(r.text); // one of Anna's decks with at least 40 cards
  expect(decks.pickForBot({ random: 'std' })).toMatchObject({ label: 'Random deck', name: 'Computer' });
  expect(decks.pickForBot({ deck: cat.standard[0].id })).toMatchObject({ label: 'Shilgengar', name: 'Shilgengar' });
  expect(decks.pickForBot({ deck: 999999 })).toBeNull();
  expect(decks.pickForBot({ deck: '1' })).toBeNull();
  // a disabled account's decks are not offered
  acc.setDisabled(acc.userByName('Anna').id, true);
  expect((await post('/api/decks/catalog', {}, admin)).players.find(p => p.name === 'Anna')).toBeUndefined();
  expect(decks.pickForBot({ deck: mine.deck.id })).toBeNull();
  acc.setDisabled(acc.userByName('Anna').id, false);
});

const mkUser = async name => { const { token } = acc.createInvite('user'); return { cookie: '__Host-ctt=' + (await acc.redeem(token, name, 'green ramp all day')).session.token, id: acc.userByName(name).id }; };
let dora;

test('admin center: usage, all decks, deleting any deck, settings; nobody else gets any of it', async () => {
  dora = await mkUser('Dora');
  await post('/api/decks/save', { name: 'Dora First', t: LIST(60) }, dora.cookie);
  for (const p of ['/api/admin/decks/all', '/api/admin/decks/get', '/api/admin/decks/delete', '/api/admin/settings'])
    expect([p, (await post(p, { id: 1, botDecks: 'own' }, dora.cookie)).status]).toEqual([p, 404]);
  const st = await post('/api/admin/state', {}, admin);
  expect(st.settings).toEqual({ botDecks: 'all', deckLimit: 200 });
  expect(st.usage.total.decks).toBeGreaterThan(0);
  expect(st.usage.total.bytes).toBe(st.usage.standard.bytes + st.usage.accounts.reduce((t, a) => t + a.bytes, 0));
  const all = (await post('/api/admin/decks/all', {}, admin)).decks;
  expect(JSON.stringify(all)).not.toContain('Card 1'); // names and sizes, no lists
  const annas = all.find(d => d.owner === 'Dora');
  expect(annas.bytes).toBeGreaterThan(100);
  // the admin can open a deck with its list; nobody else can
  expect((await post('/api/admin/decks/get', { id: annas.id }, admin)).deck).toMatchObject({ name: 'Dora First', owner: 'Dora', t: LIST(60) });
  expect((await post('/api/admin/decks/get', { id: annas.id }, dora.cookie)).status).toBe(404);
  expect((await post('/api/admin/decks/get', { id: 999999 }, admin)).status).toBe(404);
  expect((await post('/api/admin/decks/delete', { id: annas.id }, admin)).ok).toBe(true);
  expect(decks.list(dora.id).some(d => d.id === annas.id)).toBe(false);
  expect(acc.events(5).some(e => e.kind === `deck deleted: ${annas.name} (Dora)`)).toBe(true);
  // settings are checked
  expect((await post('/api/admin/settings', { deckLimit: 0 }, admin)).status).toBe(400);
  expect((await post('/api/admin/settings', { botDecks: 'everyone' }, admin)).status).toBe(400);
  expect((await post('/api/admin/settings', { deckLimit: 1 }, admin)).settings.deckLimit).toBe(1);
  expect((await post('/api/decks/save', { name: 'Only one', t: LIST(60) }, dora.cookie)).deck).toBeTruthy();
  expect((await post('/api/decks/save', { name: 'One too many', t: LIST(60) }, dora.cookie)).error).toMatch(/At most 1 deck/);
  await post('/api/admin/settings', { deckLimit: 200 }, admin);
});

test('setting "own": computer opponents only get the host\'s own decks and the standard decks', async () => {
  const mine = (await post('/api/decks/save', { name: 'Dora Second', t: LIST(70) }, dora.cookie)).deck;
  const cleo = await mkUser('Cleo');
  expect((await post('/api/decks/catalog', {}, cleo.cookie)).players.some(p => p.name === 'Dora')).toBe(true);
  await post('/api/admin/settings', { botDecks: 'own' }, admin);
  const cat = await post('/api/decks/catalog', {}, cleo.cookie);
  expect(cat.players).toEqual([]);
  expect(cat.standard.length).toBeGreaterThan(0);
  expect((await post('/api/decks/catalog', {}, dora.cookie)).players.map(p => p.name)).toEqual(['Dora']);
  expect(decks.pickForBot({ deck: mine.id }, cleo.id)).toBeNull();
  expect(decks.pickForBot({ random: dora.id }, cleo.id)).toBeNull();
  expect(decks.pickForBot({ deck: mine.id }, dora.id)).toMatchObject({ label: 'Dora Second' });
  expect(decks.pickForBot({ random: 'std' }, cleo.id)).toMatchObject({ name: 'Computer' });
  await post('/api/admin/settings', { botDecks: 'all' }, admin);
  expect(decks.pickForBot({ deck: mine.id }, cleo.id)).toMatchObject({ label: 'Dora Second' });
});

test('feedback: any player sends it, only the admin reads it; limits; a deleted account leaves its feedback', async () => {
  const fritz = await mkUser('Fritz');
  expect((await post('/api/feedback', { text: 'My commander went to the command zone without asking.', kind: 'bug', ctx: 'R3 Fritz casts Sol Ring.', version: 'Version 22' }, fritz.cookie)).ok).toBe(true);
  expect((await post('/api/feedback', { text: 'x' }, fritz.cookie)).status).toBe(400);           // too short
  expect((await post('/api/feedback', { text: 'no login' })).status).toBe(401);
  for (const p of ['/api/admin/feedback', '/api/admin/feedback/done', '/api/admin/feedback/delete'])
    expect([p, (await post(p, { id: 1 }, fritz.cookie)).status]).toEqual([p, 404]);
  const long = 'a'.repeat(5000) + '\u0007<b>';
  expect((await post('/api/feedback', { text: long, kind: 'idea' }, fritz.cookie)).ok).toBe(true);
  let fb = (await post('/api/admin/feedback', {}, admin)).feedback;
  expect(fb.length).toBe(2);
  const bug = fb.find(f => f.kind === 'bug'), idea = fb.find(f => f.kind === 'idea');
  expect(bug).toMatchObject({ name: 'Fritz', ctx: 'R3 Fritz casts Sol Ring.', version: 'Version 22', done: false });
  expect(idea.text.length).toBe(2000);                                                           // cut to the limit
  expect((await post('/api/admin/state', {}, admin)).feedbackOpen).toBe(2);
  expect((await post('/api/admin/feedback/done', { id: bug.id, on: true }, admin)).ok).toBe(true);
  expect((await post('/api/admin/state', {}, admin)).feedbackOpen).toBe(1);
  // at most five in ten minutes per player
  for (let k = 0; k < 3; k++) await post('/api/feedback', { text: 'more ' + k }, fritz.cookie);
  expect((await post('/api/feedback', { text: 'one too many' }, fritz.cookie)).status).toBe(429);
  expect((await post('/api/admin/delete', { id: fritz.id }, admin)).ok).toBe(true);
  fb = (await post('/api/admin/feedback', {}, admin)).feedback;
  expect(fb.length).toBe(4);                                                                     // still there, with the name (every try counts toward the limit)
  expect((await post('/api/admin/feedback/delete', { id: idea.id }, admin)).ok).toBe(true);
  expect((await post('/api/admin/feedback', {}, admin)).feedback.length).toBe(3);
  expect(fb.every(f => f.name === 'Fritz')).toBe(true);
});
