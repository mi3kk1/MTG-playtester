// Entry point of the self-hosted server: node server/index.mjs   (or: npm start)
// Settings come from environment variables, see server/config.mjs and deploy/README.md.
import { join } from 'node:path';
import { loadConfig } from './config.mjs';
import { createApp, decksFile } from './app.mjs';
import { updateDecks } from '../tools/fetch-decks.mjs';

const log = (...a) => console.log(new Date().toISOString(), ...a);
const cfg = loadConfig();
const app = createApp(cfg, { log });

app.server.listen(cfg.port, cfg.host, () => {
  const { port } = app.server.address();
  log(`Commander Playtester listening on http://${cfg.host}:${port} (files from ${cfg.publicDir})`);
});

// ---- refresh the decklists from Archidekt now and then (only with a writable DATA_DIR)
let timer = null, running = false;
async function refreshDecks() {
  if (running) return;
  running = true;
  try {
    const before = decksFile(cfg);
    const r = await updateDecks({ configFile: cfg.decksConfig, target: join(cfg.dataDir, 'decks.json'), previousFile: before ?? undefined, log: m => log('decks:', m) });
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
  app.server.close(() => process.exit(0));
  app.server.closeIdleConnections?.();
  setTimeout(() => process.exit(0), 5_000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
