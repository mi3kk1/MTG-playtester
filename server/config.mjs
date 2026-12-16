// Settings for the self-hosted server, read from environment variables.
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const int = (v, d, min, max) => {
  if (v === undefined || v === '') return d;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`invalid number: ${v} (whole number ${min}–${max})`);
  return n;
};

export function loadConfig(env = process.env) {
  const publicDir = resolve(env.PUBLIC_DIR || join(ROOT, 'docs'));
  return {
    host: env.HOST || '0.0.0.0',
    port: int(env.PORT, 8080, 0, 65535),
    // index.html and the bundled decks.json
    publicDir,
    // writable folder for the refreshed decks.json; without it the server never writes anything
    dataDir: env.DATA_DIR ? resolve(env.DATA_DIR) : null,
    decksConfig: resolve(env.DECKS_CONFIG || join(ROOT, 'decks.config.json')),
    // hours between deck refreshes from Archidekt; 0 = off (also off without DATA_DIR)
    decksRefreshHours: int(env.DECKS_REFRESH_HOURS, 24, 0, 24 * 24), // setInterval allows at most ~24.8 days
    versionFile: resolve(env.VERSION_FILE || join(ROOT, 'src', 'VERSION')),
    // "1": ask search engines not to index the site (it is meant for a group of friends)
    noIndex: (env.NO_INDEX ?? '1') !== '0',
    logRequests: env.LOG_REQUESTS === '1',
    // online play: extra origins allowed to open the WebSocket (comma-separated); empty = same host only
    wsOrigins: (env.WS_ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
    maxRooms: int(env.MAX_ROOMS, 50, 1, 1000),
    // online play: seconds a player who lost the connection keeps the seat before the computer takes over
    graceSeconds: int(env.GRACE_SECONDS, 60, 5, 3600),
  };
}
