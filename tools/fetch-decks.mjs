// Fetches the decklists in decks.config.json from Archidekt and writes docs/decks.json.
// Usage: node tools/fetch-decks.mjs   (also runs daily as a GitHub Action)
// If one deck fails, its last list is kept. If all of them fail, the script exits with an error.
// The self-hosted server (server/) imports updateDecks() to refresh its own copy.
import { readFileSync, writeFileSync, renameSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function decklist(j) {
  const cats = new Map((j.categories || []).map(c => [c.name, c]));
  const cmd = [], main = new Map();
  for (const e of j.cards || []) {
    const name = e.card?.oracleCard?.name, n = +e.quantity || 0, k = (e.categories || [])[0];
    if (!name || !n || e.deletedAt) continue;
    const c = cats.get(k);
    // Same as on the Archidekt page: only a card's first category counts.
    // Sideboard and maybeboard never count, even if Archidekt reports the sideboard as included.
    if (c?.includedInDeck === false || /^(maybeboard|sideboard)$/i.test(k || '')) continue;
    if (c?.isPremier || k === 'Commander') cmd.push(`${n} ${name}`);
    else main.set(name, (main.get(name) || 0) + n);
  }
  const deck = [...main].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([name, n]) => `${n} ${name}`);
  const count = cmd.length + [...main.values()].reduce((x, y) => x + y, 0);
  return { t: `Commander\n${cmd.join('\n')}\n\nDeck\n${deck.join('\n')}`, count, cmd: cmd.length };
}

// Fetches all decks in configFile and writes target. previousFile (default: target) supplies the lists kept for decks that fail.
// Returns { failed, total, written }. Throws if no deck could be reached; target then stays unchanged.
export async function updateDecks({ configFile = 'decks.config.json', target = 'docs/decks.json', previousFile = target, log = console.log, pause = 2000 } = {}) {
  const { decks: WANTED } = JSON.parse(readFileSync(configFile, 'utf8'));
  let old = { decks: [] };
  try { old = JSON.parse(readFileSync(previousFile, 'utf8')); } catch {}
  const previous = new Map(old.decks.map(d => [+d.id, d]));
  const next = [];
  let failed = 0;
  for (const w of WANTED) {
    try {
      const r = await fetch(`https://archidekt.com/api/decks/${w.id}/`, {
        headers: { accept: 'application/json', 'user-agent': 'MTG-playtester' },
        signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json(), l = decklist(j);
      if (l.count < 40 || !l.cmd) throw new Error(`incomplete: ${l.count} cards, ${l.cmd} Commander`);
      next.push({ id: w.id, name: w.name, group: w.group, updated: String(j.updatedAt || '').slice(0, 10), t: l.t });
      log(`${l.count === 100 ? 'ok     ' : 'CHECK  '} ${w.name}: ${l.count} cards`);
    } catch (e) {
      failed++;
      if (previous.has(w.id)) next.push(previous.get(w.id));
      log(`ERROR   ${w.name} (${w.id}): ${e.message}`);
    }
    await new Promise(r => setTimeout(r, pause)); // go easy on Archidekt
  }
  if (failed === WANTED.length) throw new Error('No deck could be reached, decks.json stays unchanged.');
  const stand = new Date().toISOString().slice(0, 16);
  const same = JSON.stringify(next) === JSON.stringify(old.decks), days = (Date.now() - Date.parse(old.stand || 0)) / 864e5;
  if (same && days < 7 && previousFile === target) { log('No changes.'); return { failed, total: WANTED.length, written: false }; }
  // write a temporary file first, so a crash never leaves a half-written decks.json behind
  writeFileSync(target + '.tmp', JSON.stringify({ stand, decks: next }, null, 1) + '\n');
  renameSync(target + '.tmp', target);
  log(same ? 'Only the date was renewed.' : 'decks.json updated.');
  return { failed, total: WANTED.length, written: true };
}

// run as a script (also through a symlink or junction), not when imported
const isMain = () => { try { return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href; } catch { return false; } };
if (isMain()) {
  try { await updateDecks(); } catch (e) { console.error(e.message); process.exit(1); }
}
