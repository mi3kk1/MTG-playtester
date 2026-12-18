// Request handling for the Commander Playtester server (runs on Bun, see server/index.mjs).
// fetch(Request) serves a fixed set of files held in memory (no file system access per request, so no path
// traversal), precompressed with Brotli and gzip, with security headers on every response.
// /ws is the WebSocket for online play; the lobby logic is in lobby.mjs.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync, constants as Z } from 'node:zlib';
import { createLobby, LIMITS } from './lobby.mjs';
import { networkInterfaces } from 'node:os';
import { decklist } from '../tools/fetch-decks.mjs';
import { createAuth, safeNext } from './auth.mjs';

// The page is one HTML file with inline scripts and styles; it loads fonts from Google, card data and images
// from Scryfall and its fallbacks, and decklists from this server or GitHub.
// Scripts: only the page's own inline scripts run, named by their SHA-256 hash (gameCsp). Anything else that ever got
// into the page as HTML (an inline handler, an injected <script>) is refused by the browser.
const cspWith = scripts => [
  "default-src 'self'",
  `script-src 'self'${scripts.map(h => ` 'sha256-${h}'`).join('')}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://api.scryfall.com https://mi3kk1.github.io https://raw.githubusercontent.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');
// every other response (errors, JSON, robots.txt) runs no script at all
export const CSP = cspWith([]);
// the hashes of the inline <script> blocks of an HTML page, as the browser computes them
export function scriptHashes(html) {
  const s = Buffer.isBuffer(html) ? html.toString('utf8') : String(html);
  return [...s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m => createHash('sha256').update(m[1], 'utf8').digest('base64'));
}
export const gameCsp = html => cspWith(scriptHashes(html));

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

// A response body with its compressed variants; each variant has its own ETag.
export function asset(body, type, cache) {
  const raw = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const tag = createHash('sha256').update(raw).digest('base64url').slice(0, 27);
  return {
    type, cache,
    raw: { body: raw, etag: `"${tag}"` },
    br: { body: brotliCompressSync(raw, { params: { [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_SIZE_HINT]: raw.length } }), etag: `"${tag}-br"` },
    gzip: { body: gzipSync(raw, { level: 9 }), etag: `"${tag}-gz"` },
  };
}

export function pickEncoding(header = '') {
  const acc = new Map();
  for (const part of String(header).toLowerCase().split(',')) {
    const [name, ...params] = part.trim().split(';');
    const q = params.map(p => p.trim()).find(p => p.startsWith('q='));
    acc.set(name, q ? Number(q.slice(2)) : 1);
  }
  const ok = n => (acc.get(n) ?? (acc.has('*') ? acc.get('*') : 0)) > 0;
  return ok('br') ? 'br' : ok('gzip') ? 'gzip' : null;
}

// Loads the files the server offers.
export function loadAssets(cfg) {
  const index = readFileSync(join(cfg.publicDir, 'index.html'));
  const assets = new Map();
  assets.set('/', { ...asset(index, 'text/html; charset=utf-8', 'no-cache'), csp: gameCsp(index) });
  assets.set('/index.html', assets.get('/'));
  assets.set('/robots.txt', asset(cfg.noIndex ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n', 'text/plain; charset=utf-8', 'public, max-age=86400'));
  const decks = loadDecks(cfg);
  if (decks) assets.set('/decks.json', decks);
  return assets;
}

export function loadDecks(cfg) {
  const f = decksFile(cfg);
  return f ? asset(readFileSync(f), 'application/json; charset=utf-8', 'no-cache') : null;
}

// The newer of the refreshed copy in dataDir and the copy bundled with the image (by its "stand" date),
// so a new image with newer lists wins over an old copy in the volume.
export function decksFile(cfg) {
  const stand = f => { try { return String(JSON.parse(readFileSync(f, 'utf8')).stand || ''); } catch { return null; } };
  const files = [cfg.dataDir && join(cfg.dataDir, 'decks.json'), join(cfg.publicDir, 'decks.json')]
    .filter(f => f && existsSync(f)).map(f => ({ f, s: stand(f) })).filter(x => x.s !== null);
  files.sort((a, b) => (a.s < b.s ? 1 : a.s > b.s ? -1 : 0));
  return files[0]?.f ?? null;
}

export function readVersion(cfg) {
  try { const [n, d] = readFileSync(cfg.versionFile, 'utf8').trim().split(/\s+/); return { version: n, date: d }; } catch { return {}; }
}

// A WebSocket may only be opened from a page on this server (or an origin listed in WS_ALLOWED_ORIGINS),
// so other websites cannot connect in the name of a visitor.
export function originAllowed(req, cfg) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  if (cfg.wsOrigins.length) return cfg.wsOrigins.includes(origin);
  try { return new URL(origin).host === req.headers.get('host'); } catch { return false; }
}

// Deck links: browsers can't read Archidekt or Moxfield themselves (CORS), so the server fetches the deck.
// Only these two hosts, with the deck id taken from the link; the API address is built here, never taken from the request.
export function deckSource(link) {
  let u;
  try { u = new URL(String(link || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, ''), path = u.pathname;
  let m;
  if (host === 'archidekt.com' && (m = path.match(/^\/(?:api\/)?decks\/(\d{1,10})(?:\/|$)/))) return { site: 'archidekt', id: m[1], api: `https://archidekt.com/api/decks/${m[1]}/` };
  if (host === 'moxfield.com' && (m = path.match(/^\/decks\/([A-Za-z0-9_-]{4,40})(?:\/|$)/))) return { site: 'moxfield', id: m[1], api: `https://api2.moxfield.com/v3/decks/all/${m[1]}` };
  return null;
}
export function moxfieldList(j) {
  const ent = b => Object.values(b?.cards || {}).map(v => [v?.card?.name, +v?.quantity || 1]).filter(x => x[0]);
  const B = j.boards || {}, cmd = ent(B.commanders), main = ent(B.mainboard);
  return { name: String(j.name || ''), t: `Commander\n${cmd.map(([n]) => '1 ' + n).join('\n')}\n\nDeck\n${main.map(([n, q]) => q + ' ' + n).join('\n')}`, count: cmd.length + main.reduce((a, x) => a + x[1], 0) };
}
async function fetchDeck(src, fetchImpl) {
  const r = await fetchImpl(src.api, { headers: { accept: 'application/json', 'user-agent': 'MTG-playtester' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(r.status === 404 ? 'Deck not found. Is it public?' : `${src.site} answered ${r.status}`);
  const j = await r.json();
  if (src.site === 'archidekt') { const l = decklist(j); return { name: String(j.name || ''), t: l.t, count: l.count }; }
  return moxfieldList(j);
}

const isLocal = req => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.get('host') || '');
function lanAddresses() {
  try { return Object.values(networkInterfaces()).flat().filter(a => a && !a.internal && a.family === 'IPv4').map(a => a.address).slice(0, 4); } catch { return []; }
}
// accounts: the store from accounts.mjs, or null when the server runs without accounts (only allowed on 127.0.0.1, see index.mjs)
export function createApp(cfg, { assets = loadAssets(cfg), log = console.log, lobby = null, fetchImpl = fetch, accounts = null, authLimits, decks = null } = {}) {
  lobby ??= createLobby({ maxRooms: cfg.maxRooms, grace: (cfg.graceSeconds ?? 60) * 1000, botDeck: decks ? m => decks.pickForBot(m) : null });
  const state = { assets, info: readVersion(cfg) };
  // open WebSockets per account, so logging out, a new password or a disabled account ends them at once
  const sockets = new Set();
  const kick = test => { for (const ws of [...sockets]) if (test(ws.data)) { try { ws.close(4001, 'logged out'); } catch {} } };
  // deck links: answers are kept 10 minutes, and at most 30 lookups per minute go out
  const deckCache = new Map(), deckTimes = [];
  // free the seats of players who did not come back in time
  setInterval(() => lobby.sweep(), 5_000).unref?.();

  const reply = (req, status, body, headers = {}) => {
    const h = new Headers({ ...SECURITY_HEADERS, ...headers });
    if (cfg.noIndex) h.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(req.method === 'HEAD' || status === 304 ? null : body, { status, headers: h });
  };
  const text = (req, status, body, extra = {}) =>
    reply(req, status, body, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  const json = (req, status, o, extra = {}) =>
    reply(req, status, JSON.stringify(o) + '\n', { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  // with a deck store, /decks.json is built from the standard decks in the database instead of a file
  const standardChanged = () => {
    if (!decks) return;
    const next = new Map(state.assets);
    next.set('/decks.json', asset(JSON.stringify(decks.decksJson()), 'application/json; charset=utf-8', 'no-cache'));
    state.assets = next;
  };
  standardChanged();
  // fetches the standard decks from Archidekt again (daily, and from the admin page)
  let refreshing = null;
  async function refreshStandard({ pause = 1500 } = {}) {
    if (!decks) return { total: 0, changed: 0, failed: 0 };
    return (refreshing ??= (async () => {
      const D = decks.standard().filter(d => d.archidekt);
      let changed = 0, failed = 0;
      for (const [i, d] of D.entries()) {
        if (i) await new Promise(r => setTimeout(r, pause));
        try {
          const x = await fetchDeck(deckSource(`https://archidekt.com/decks/${d.archidekt}`), fetchImpl);
          const r = decks.putStandard({ archidekt: d.archidekt, name: d.name, t: x.t, group: d.group });
          if (r.error) { failed++; log(`decks: ${d.name}: ${r.error}`); } else if (!r.same) changed++;
        } catch (e) { failed++; log(`decks: ${d.name}: ${e.message}`); }
      }
      if (changed) standardChanged();
      return { total: D.length, changed, failed };
    })().finally(() => { refreshing = null; }));
  }
  const auth = accounts && createAuth(cfg, accounts, {
    reply, json, decks, standardChanged, refreshStandard,
    fetchDeck: async url => { const src = deckSource(url); if (!src) throw new Error('Only Archidekt and Moxfield deck links work here.'); const d = await fetchDeck(src, fetchImpl); if (!d.count) throw new Error('The deck is empty.'); return { ...d, archidekt: src.site === 'archidekt' ? Number(src.id) : null }; },
    kick: uid => kick(d => d.user?.id === uid),
    kickSession: sid => kick(d => d.user?.sid === sid),
    ...(authLimits ? { limits: authLimits } : {}),
  });
  // every minute: connections whose login has expired or was ended elsewhere are closed
  if (accounts) setInterval(() => { accounts.cleanup(); const live = new Map(); kick(d => { if (!d.user) return false; if (!live.has(d.user.sid)) live.set(d.user.sid, accounts.alive(d.user.sid)); return !live.get(d.user.sid); }); }, 60_000).unref?.();

  async function route(req, server) {
    // exact match against a fixed list: only the listed paths can ever match
    const path = new URL(req.url).pathname;
    if (auth) {
      const r = await auth.route(req, server, path);
      if (r) return r;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return text(req, 405, 'Method not allowed\n', { Allow: 'GET, HEAD' });
    const upgrade = req.headers.get('upgrade');
    // with accounts, everything but the login pages, robots.txt and the health check needs a login
    const me = auth ? auth.user(req) : null;
    const open = path === '/robots.txt' || path === '/healthz';
    if (auth && !me && !open) {
      if (path === '/ws' || path.startsWith('/api/') || upgrade) return text(req, 401, 'Not logged in\n');
      if (state.assets.has(path)) return reply(req, 303, null, { Location: '/login' + (path === '/' && !new URL(req.url).search ? '' : '?next=' + encodeURIComponent(safeNext(path + new URL(req.url).search))), 'Cache-Control': 'no-store' });
      return text(req, 404, 'Not found\n');
    }

    if (path === '/ws') {
      if (upgrade?.toLowerCase() !== 'websocket') return text(req, 426, 'WebSocket only\n', { Upgrade: 'websocket' });
      if (!originAllowed(req, cfg)) return text(req, 403, 'Origin not allowed\n');
      if (server?.upgrade(req, { data: { id: null, user: me } })) return undefined; // Bun answers the handshake itself
      return text(req, 400, 'WebSocket handshake failed\n');
    }
    if (upgrade) return text(req, 400, 'Upgrade only on /ws\n');

    if (path === '/api/deck') {
      const json = (status, o) => reply(req, status, JSON.stringify(o) + '\n', { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      const src = deckSource(new URL(req.url).searchParams.get('url'));
      if (!src) return json(400, { error: 'Only Archidekt and Moxfield deck links work here.' });
      const key = src.site + ':' + src.id, hit = deckCache.get(key);
      if (hit && Date.now() - hit.at < 600_000) return json(200, hit.deck);
      const now = Date.now();
      while (deckTimes.length && now - deckTimes[0] > 60_000) deckTimes.shift();
      if (deckTimes.length >= 30) return json(429, { error: 'Too many deck lookups right now. Try again in a minute.' });
      deckTimes.push(now);
      return fetchDeck(src, fetchImpl).then(deck => {
        if (!deck.count) return json(502, { error: 'The deck is empty.' });
        if (deckCache.size > 200) deckCache.delete(deckCache.keys().next().value);
        deckCache.set(key, { at: Date.now(), deck });
        return json(200, deck);
      }, e => json(502, { error: e?.name === 'TimeoutError' ? `${src.site} did not answer in time.` : String(e?.message || e) }));
    }
    // a page opened as localhost learns the network addresses, so its invite links work for friends in the same network
    // without a login (accounts on) it only says the server is up
    if (path === '/healthz') {
      if (auth && !me) return json(req, 200, { status: 'ok' });
      return json(req, 200, { status: 'ok', ...state.info, ...lobby.stats(), ...(isLocal(req) ? { lan: lanAddresses() } : {}), ...(me ? { user: { name: me.name, admin: me.admin && !!cfg.adminWeb } } : {}) });
    }

    const a = state.assets.get(path);
    if (!a) return text(req, 404, 'Not found\n');

    const enc = pickEncoding(req.headers.get('accept-encoding') || '');
    const v = enc ? a[enc] : a.raw;
    // behind a login nothing may land in a shared cache
    const headers = { ...(a.csp ? { 'Content-Security-Policy': a.csp } : {}), 'Content-Type': a.type, 'Cache-Control': auth && a.cache.startsWith('public') ? a.cache.replace('public', 'private') : auth ? 'private, ' + a.cache : a.cache, ETag: v.etag, Vary: auth ? 'Accept-Encoding, Cookie' : 'Accept-Encoding' };
    const inm = req.headers.get('if-none-match');
    if (inm && inm.split(',').some(t => t.trim().replace(/^W\//, '') === v.etag)) return reply(req, 304, null, headers);
    if (enc) headers['Content-Encoding'] = enc;
    headers['Content-Length'] = String(v.body.length);
    return reply(req, 200, v.body, headers);
  }

  return {
    fetch(req, server) {
      const res = route(req, server);
      if (cfg.logRequests) res.then(x => log(`${req.method} ${new URL(req.url).pathname} ${x ? x.status : 101}`), () => {});
      return res;
    },
    // Bun.serve websocket handlers: connections are handed to the lobby
    websocket: {
      maxPayloadLength: LIMITS.state, // game states are the largest messages (a few dozen KB); bigger frames close the connection
      idleTimeout: 120,             // seconds; Bun pings idle connections and closes dead ones
      open(ws) {
        ws.data.out = m => ws.send(m);
        // with accounts the player's name is the account name, and a seat can only be taken back by the same account
        ws.data.id = lobby.connect(ws.data.out, (code, reason) => ws.close(code, reason), ws.data.user ? { uid: ws.data.user.id, name: ws.data.user.name } : null);
        if (!ws.data.id) { ws.close(1013, 'server full'); return; }
        sockets.add(ws);
      },
      // a resume moves the connection to the player's old id
      message(ws, msg) { ws.data.id = lobby.message(ws.data.id, msg); },
      close(ws) { sockets.delete(ws); lobby.disconnect(ws.data.id, ws.data.out); },
    },
    // for errors thrown while handling a request
    error(err) {
      log('error:', err?.stack || err);
      return new Response('Internal error\n', { status: 500, headers: { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' } });
    },
    // serve a refreshed decks.json without a restart (the page itself is not compressed again)
    refreshStandard,
    reloadDecks() {
      if (decks) return; // the database holds the decks
      const d = loadDecks(cfg), next = new Map(state.assets);
      if (d) next.set('/decks.json', d); else next.delete('/decks.json');
      state.assets = next;
    },
  };
}
