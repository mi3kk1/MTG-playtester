// HTTP server for the Commander Playtester.
// Serves a fixed set of files that are held in memory (no file system access per request, so no path traversal),
// precompressed with Brotli and gzip, with security headers on every response.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync, constants as Z } from 'node:zlib';

// The page is one HTML file with inline scripts and styles; it loads fonts from Google, card data and images
// from Scryfall and its fallbacks, and decklists from this server or GitHub.
export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://api.scryfall.com https://mi3kk1.github.io https://raw.githubusercontent.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

// A response body with its compressed variants and ETag.
export function asset(body, type, cache) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  return {
    type, cache, raw: buf,
    br: brotliCompressSync(buf, { params: { [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_SIZE_HINT]: buf.length } }),
    gz: gzipSync(buf, { level: 9 }),
    etag: '"' + createHash('sha256').update(buf).digest('base64url').slice(0, 27) + '"',
  };
}

function pickEncoding(header = '') {
  const acc = new Map();
  for (const part of String(header).toLowerCase().split(',')) {
    const [name, ...params] = part.trim().split(';');
    const q = params.map(p => p.trim()).find(p => p.startsWith('q='));
    acc.set(name, q ? Number(q.slice(2)) : 1);
  }
  const ok = n => (acc.get(n) ?? (acc.has('*') ? acc.get('*') : 0)) > 0;
  return ok('br') ? 'br' : ok('gzip') ? 'gzip' : null;
}

// Loads the files the server offers. decks.json is taken from dataDir if a refreshed copy exists there.
export function loadAssets(cfg) {
  const index = readFileSync(join(cfg.publicDir, 'index.html'));
  const assets = new Map();
  assets.set('/', asset(index, 'text/html; charset=utf-8', 'no-cache'));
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

export function decksFile(cfg) {
  const fresh = cfg.dataDir && join(cfg.dataDir, 'decks.json'), bundled = join(cfg.publicDir, 'decks.json');
  return fresh && existsSync(fresh) ? fresh : existsSync(bundled) ? bundled : null;
}

export function readVersion(cfg) {
  try { const [n, d] = readFileSync(cfg.versionFile, 'utf8').trim().split(/\s+/); return { version: n, date: d }; } catch { return {}; }
}

export function createApp(cfg, { assets = loadAssets(cfg), log = console.log } = {}) {
  const state = { assets, info: readVersion(cfg) };

  const server = createServer({ maxHeaderSize: 16 * 1024, requestTimeout: 30_000, headersTimeout: 10_000 }, (req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    if (cfg.noIndex) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (cfg.logRequests) res.on('finish', () => log(`${req.method} ${req.url} ${res.statusCode}`));

    const send = (code, body, type = 'text/plain; charset=utf-8', extra = {}) => {
      res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extra });
      res.end(req.method === 'HEAD' ? undefined : body);
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method not allowed\n', undefined, { Allow: 'GET, HEAD' });
    // exact match on the raw path: nothing is decoded or resolved, so only the listed paths can ever match
    const path = String(req.url).split(/[?#]/)[0];
    if (!path.startsWith('/')) return send(400, 'Bad request\n');

    if (path === '/healthz') return send(200, JSON.stringify({ status: 'ok', ...state.info }) + '\n', 'application/json; charset=utf-8');

    const a = state.assets.get(path);
    if (!a) return send(404, 'Not found\n');

    const headers = { 'Content-Type': a.type, 'Cache-Control': a.cache, ETag: a.etag, Vary: 'Accept-Encoding' };
    const inm = req.headers['if-none-match'];
    if (inm && inm.split(',').some(t => t.trim().replace(/^W\//, '') === a.etag)) { res.writeHead(304, headers); return res.end(); }
    const enc = pickEncoding(req.headers['accept-encoding']);
    const body = enc === 'br' ? a.br : enc === 'gzip' ? a.gz : a.raw;
    if (enc) headers['Content-Encoding'] = enc;
    headers['Content-Length'] = body.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  server.keepAliveTimeout = 5_000;
  // No WebSocket or other upgrades yet (planned for online play); close such connections right away.
  server.on('upgrade', (req, socket) => socket.destroy());
  server.on('clientError', (err, socket) => { if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); else socket.destroy(); });

  return {
    server,
    // serve a refreshed decks.json without a restart (the page itself is not compressed again)
    reloadDecks() {
      const d = loadDecks(cfg), next = new Map(state.assets);
      if (d) next.set('/decks.json', d); else next.delete('/decks.json');
      state.assets = next;
    },
  };
}
