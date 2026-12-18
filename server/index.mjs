// Entry point of the self-hosted server, runs on Bun: bun server/index.mjs   (or: npm start / bun run start)
// Settings come from environment variables, see server/config.mjs and deploy/README.md.
import { join } from 'node:path';
import { networkInterfaces } from 'node:os';
import { loadConfig } from './config.mjs';
import { createApp, decksFile } from './app.mjs';
import { openAccounts } from './accounts.mjs';
import { openDecks } from './decks.mjs';
import { readFileSync } from 'node:fs';
import { updateDecks } from '../tools/fetch-decks.mjs';

if (typeof Bun === 'undefined') {
  console.error('The server runs on Bun (https://bun.sh): bun server/index.mjs');
  process.exit(1);
}

const log = (...a) => console.log(new Date().toISOString(), ...a);
const cfg = loadConfig();

// ---- accounts: required unless the server is only reachable from this computer
let accounts = null, decks = null;
if (cfg.accounts) {
  if (!cfg.dataDir) { console.error('Accounts need a writable folder for their database: set DATA_DIR (the Docker image uses /data).'); process.exit(1); }
  accounts = openAccounts(join(cfg.dataDir, 'accounts.sqlite'));
  accounts.cleanup();
  decks = openDecks(accounts.db, { log: accounts.log });
  // first start: the bundled decklists become the standard decks; from then on the admin page manages them
  if (!decks.hasStandard()) {
    try { const f = decksFile(cfg); const n = f ? decks.seed(JSON.parse(readFileSync(f, 'utf8'))) : 0; if (n) log(`decks: ${n} standard decks taken over from ${f}`); } catch (e) { log('decks: could not take over the bundled decks:', e.message); }
  }
  if (!accounts.hasAdmin()) log('No admin account yet. Create the first invitation on this server with:  bun server/admin.mjs setup   (Docker: docker compose exec playtester bun server/admin.mjs setup)');
} else if (!/^(127\.0\.0\.1|localhost|::1)$/.test(cfg.host)) {
  console.error('ACCOUNTS=off is only allowed with HOST=127.0.0.1 (reachable from this computer only). Anything reachable from a network needs accounts.');
  process.exit(1);
} else log('Accounts are off: only this computer can open the server.');
if (cfg.trustProxy) log('TRUST_PROXY=1: client addresses come from X-Forwarded-For (only correct behind Caddy).');
const app = createApp(cfg, { log, accounts, decks });

const server = Bun.serve({
  hostname: cfg.host,
  port: cfg.port,
  fetch: app.fetch,
  websocket: app.websocket,
  error: app.error,
  idleTimeout: 30,                  // seconds; closes slow or idle connections
  maxRequestBodySize: 64 * 1024,    // JSON bodies of account requests; a saved deck is the largest (up to 48 KB)
});
log(`Commander Playtester listening on http://${server.hostname}:${server.port} (Bun ${Bun.version}, files from ${cfg.publicDir})`);
// where friends in the same network can open it (when listening on all interfaces)
if (cfg.host === '0.0.0.0' || cfg.host === '::') {
  const ips = Object.values(networkInterfaces()).flat().filter(a => a && !a.internal && a.family === 'IPv4').map(a => a.address);
  log(`Open http://localhost:${server.port}/${ips.length ? ' here, or ' + ips.map(ip => `http://${ip}:${server.port}/`).join(' / ') + ' from another device in this network' : ''}`);
}

// ---- refresh the decklists from Archidekt now and then (only with a writable DATA_DIR)
let timer = null, running = false;
async function refreshDecks() {
  if (running) return;
  running = true;
  try {
    if (decks) { // with accounts: the standard decks in the database
      const r = await app.refreshStandard();
      log(`decks: refreshed, ${r.total - r.failed}/${r.total} reachable, ${r.changed} changed`);
      return;
    }
    const r = await updateDecks({ configFile: cfg.decksConfig, target: join(cfg.dataDir, 'decks.json'), previousFile: decksFile(cfg) ?? undefined, log: m => log('decks:', m) });
    if (r.written) app.reloadDecks();
    log(`decks: refreshed, ${r.total - r.failed}/${r.total} reachable`);
  } catch (e) {
    log('decks: refresh failed:', e.message);
  } finally { running = false; }
}
if (cfg.dataDir && cfg.decksRefreshHours > 0) {
  setTimeout(refreshDecks, 10_000).unref();
  timer = setInterval(refreshDecks, cfg.decksRefreshHours * 3600_000);
  timer.unref();
}

// ---- stop cleanly (docker stop sends SIGTERM)
function shutdown(sig) {
  log(`${sig} received, shutting down`);
  clearInterval(timer);
  server.stop();
  accounts?.close();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
