// Settings for the self-hosted server, read from environment variables.
import { readFileSync } from 'node:fs';
import { totalmem } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const int = (v, d, min, max) => {
  if (v === undefined || v === '') return d;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`invalid number: ${v} (whole number ${min}–${max})`);
  return n;
};

// Every running game is a worker with its own engine and card data: measured 100 to 140 MB each, the server itself below 100 MB.
const GAME_MB = 150, SERVER_MB = 150;
// memory this server may use in MB: the container's limit (mem_limit in docker-compose.yml), otherwise half of the computer's
function memoryMB() {
  const all = totalmem();
  for (const f of ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']) try {
    const n = Number(readFileSync(f, 'utf8').trim());
    if (n > 0 && n < all) return n / 1048576;
  } catch {}
  return all / 2 / 1048576;
}
export const gamesFor = mb => Math.min(1000, Math.max(1, Math.floor((mb - SERVER_MB) / GAME_MB)));

const proxyToken = v => {
  const t = (v || '').trim();
  if (t && !/^[A-Za-z0-9+/=_-]{24,200}$/.test(t)) throw new Error('PROXY_TOKEN: 24 to 200 letters, digits or + / = _ - (e.g. openssl rand -base64 33)');
  return t;
};

export function loadConfig(env = process.env) {
  const publicDir = resolve(env.PUBLIC_DIR || join(ROOT, 'docs'));
  return {
    host: env.HOST || '0.0.0.0',
    port: int(env.PORT, 8080, 0, 65535),
    // index.html (the built page)
    publicDir,
    // writable folder for the account database; without it the server never writes anything
    dataDir: env.DATA_DIR ? resolve(env.DATA_DIR) : null,
    // hours between refreshes of the standard decks from Archidekt; 0 = off (also off without accounts)
    decksRefreshHours: int(env.DECKS_REFRESH_HOURS, 24, 0, 24 * 24), // setInterval allows at most ~24.8 days
    versionFile: resolve(env.VERSION_FILE || join(ROOT, 'src', 'VERSION')),
    // "1": ask search engines not to index the site (it is meant for a group of friends)
    noIndex: (env.NO_INDEX ?? '1') !== '0',
    logRequests: env.LOG_REQUESTS === '1',
    // online play: extra origins allowed to open the WebSocket (comma-separated); empty = same host only
    wsOrigins: (env.WS_ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
    maxRooms: int(env.MAX_ROOMS, 50, 1, 1000),
    // games running at the same time; without a number as many as fit into the memory
    maxGames: int(env.MAX_GAMES, gamesFor(memoryMB()), 1, 1000),
    // online play: seconds a player who lost the connection keeps the seat before the computer takes over
    graceSeconds: int(env.GRACE_SECONDS, 60, 5, 3600),
    // accounts (server/accounts.mjs): on unless ACCOUNTS=off, which index.mjs only allows on 127.0.0.1
    accounts: (env.ACCOUNTS ?? 'on') !== 'off',
    // the login cookie is only sent over HTTPS; COOKIE_SECURE=0 only for testing over plain http in a home network
    cookieSecure: (env.COOKIE_SECURE ?? '1') !== '0',
    // behind Caddy: the client address is the last X-Forwarded-For entry (never set this without a proxy in front)
    trustProxy: env.TRUST_PROXY === '1',
    // a secret only Caddy knows and sends (header X-Proxy-Token): requests without it are refused, so the game server
    // can't be reached past Caddy even if the tunnel port on the VServer is open by mistake. Empty = not checked.
    proxyToken: proxyToken(env.PROXY_TOKEN),
    // ADMIN_WEB=0: no admin page at all, invitations only with server/admin.mjs on the server
    adminWeb: (env.ADMIN_WEB ?? '1') !== '0',
    // the address friends open, for the links server/admin.mjs prints (e.g. https://mtg.example.org)
    publicUrl: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
  };
}
