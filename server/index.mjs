// Entry point of the self-hosted server, runs on Bun: bun server/index.mjs   (or: npm start / bun run start)
// Settings come from environment variables, see server/config.mjs and deploy/README.md.
import { join } from 'node:path';
import { networkInterfaces } from 'node:os';
import { loadConfig } from './config.mjs';
import { createApp, decksFile } from './app.mjs';
import { updateDecks } from '../tools/fetch-decks.mjs';

if (typeof Bun === 'undefined') {
  console.error('The server runs on Bun (https://bun.sh): bun server/index.mjs');
  process.exit(1);
}

const log = (...a) => console.log(new Date().toISOString(), ...a);
const cfg = loadConfig();
const app = createApp(cfg, { log });

const server = Bun.serve({
  hostname: cfg.host,
  port: cfg.port,
  fetch: app.fetch,
  websocket: app.websocket,
  error: app.error,
  idleTimeout: 30,                  // seconds; closes slow or idle connections
  maxRequestBodySize: 16 * 1024,    // only GET and HEAD are accepted, bodies are never needed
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
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
