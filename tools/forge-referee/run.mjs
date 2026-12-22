// Runs the Forge referee: node tools/forge-referee/run.mjs [names.txt] [--out DIR] [--forge DIR] [--sample N]
//        node tools/forge-referee/run.mjs [names.txt] --games forge.jsonl.gz [--out DIR]      (recorded games, no Java)
// Without a list it checks every automatic card. See README.md.
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { availableParallelism, homedir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

const HERE = dirname(fileURLToPath(import.meta.url)), FORGE_COMMIT = '660b3aaef61609545c680090407009683e2f8506';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const out = resolve(opt('--out', join(HERE, 'out'))), forge = resolve(opt('--forge', process.env.FORGE_DIR || join(homedir(), '.cache', 'forge-referee', 'forge')));
const recorded = opt('--games', ''), sample = +opt('--sample', 0), list = args[0];
const { X, report } = createRequire(import.meta.url)('./compare.js');
const wanted = list ? readFileSync(list, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  : X.NAMES.map(n => X.find(n)).filter(c => c && !c.un && !c.fx.some(f => f.op === '?')).map(c => c.n);
mkdirSync(out, { recursive: true });
// Extra Java options from the environment print a line into every tool's output.
const env = { ...process.env };
delete env.JAVA_TOOL_OPTIONS; delete env._JAVA_OPTIONS;
const sh = (cmd, a, o = {}) => execFileSync(cmd, a, { stdio: 'inherit', ...o });

const lines = recorded ? replay() : (await playInForge());

/** Forge's games don't depend on our data, so a changed card can be compared again without playing them again. */
function replay() {
  const raw = readFileSync(recorded), text = recorded.endsWith('.gz') ? gunzipSync(raw).toString() : raw.toString(), names = new Set(wanted);
  const L = text.split('\n').filter(l => l && names.has(JSON.parse(l).n));
  console.log(`${L.length} of ${names.size} cards have recorded games`);
  return L;
}

async function playInForge() {
  // ---- 1. Forge, once: about 600 MB, a few minutes. Maven gets the normal environment (it may hold proxy settings).
  if (!existsSync(join(forge, 'forge-gui-desktop'))) {
    mkdirSync(forge, { recursive: true });
    sh('git', ['init', '-q'], { cwd: forge });
    sh('git', ['remote', 'add', 'origin', 'https://github.com/Card-Forge/forge.git'], { cwd: forge });
    sh('git', ['fetch', '-q', '--depth', '1', 'origin', FORGE_COMMIT], { cwd: forge });
    sh('git', ['checkout', '-q', 'FETCH_HEAD'], { cwd: forge });
  }
  if (!existsSync(join(forge, 'forge-gui-desktop/target/test-classes')))
    sh('mvn', ['-q', '-B', '-T', '4', '-DskipTests', '-Dcheckstyle.skip', '-pl', 'forge-gui-desktop', '-am', 'test-compile'], { cwd: forge });

  // ---- 2. class path: newest version of every library Maven fetched
  const desktop = join(forge, 'forge-gui-desktop'), jars = new Map();
  (function walk(d) {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.jar') && !/maven|plexus|surefire|[\\/]forge[\\/]/.test(p)) {
        const version = dirname(p), artifact = dirname(version), old = jars.get(artifact);
        if (!old || version.localeCompare(dirname(old), undefined, { numeric: true }) > 0) jars.set(artifact, p);
      }
    }
  })(join(homedir(), '.m2', 'repository'));
  const classes = join(out, 'classes'), module = m => join(forge, m, 'target', 'classes');
  const cp = [classes, join(desktop, 'target/test-classes'), ...['forge-gui-desktop', 'forge-gui', 'forge-ai', 'forge-game', 'forge-core'].map(module), ...jars.values()].join(delimiter);
  mkdirSync(classes, { recursive: true });
  sh('javac', ['-nowarn', '-d', classes, '-cp', cp, join(HERE, 'Referee.java')], { env });

  // ---- 3. which cards
  const scripts = new Set();
  (function walk(d) {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) walk(join(d, f.name));
      else if (f.name.endsWith('.txt')) { const m = readFileSync(join(d, f.name), 'utf8').match(/^Name:(.*)$/m); if (m) scripts.add(m[1].trim()); }
    }
  })(join(forge, 'forge-gui/res/cardsfolder'));
  let names = [...new Set(wanted)].filter(n => scripts.has(n));
  if (sample) { let s = 7; const key = new Map(names.map(n => [n, (s = (s * 1103515245 + 12345) % 2147483648)])); names = names.sort((a, b) => key.get(a) - key.get(b)).slice(0, sample); }
  console.log(`${names.length} cards (${new Set(wanted).size - (sample ? 0 : names.length)} asked for, but not in Forge or left out)`);

  // ---- 4. play
  const nameFile = join(out, 'names.txt'), games = join(out, 'forge.jsonl');
  // Forge keeps finished games in memory, so a fresh process takes over every 1500 cards.
  writeFileSync(games, '');
  for (let from = 0; from < names.length; from += 1500) {
    const part = games + '.part';
    writeFileSync(nameFile, names.slice(from, from + 1500).join('\n') + '\n');
    await new Promise((ok, no) => {
      const java = spawn('java', [`-Xmx${process.env.REFEREE_MEMORY || '9g'}`, '-Djava.awt.headless=true', '-cp', cp, 'forge.ai.Referee', nameFile, part], { cwd: desktop, env, stdio: ['ignore', 'ignore', 'pipe'] });
      createInterface({ input: java.stderr }).on('line', l => { if (!/UNKNOWN set|Upcoming set|implementation of choose|no idea how to choose/.test(l)) console.error(l); }); // Forge's notes on its own data
      java.on('exit', c => (c ? no(new Error('Forge stopped with code ' + c)) : ok()));
    });
    appendFileSync(games, readFileSync(part));
    rmSync(part);
    console.log(`${Math.min(from + 1500, names.length)} of ${names.length} cards played in Forge`);
  }
  const played = readFileSync(games, 'utf8');
  writeFileSync(games + '.gz', gzipSync(played));
  return played.split('\n').filter(Boolean);
}

// ---- 5. the same games in our engine, one part per processor
const n = Math.min(availableParallelism(), lines.length);
const parts = Array.from({ length: n }, (_, i) => join(out, 'part' + i));
await Promise.all(parts.map((p, i) => new Promise((ok, no) => {
  writeFileSync(p + '.jsonl', lines.filter((_, k) => k % n === i).join('\n') + '\n');
  spawn(process.execPath, ['--max-old-space-size=3000', join(HERE, 'compare.js'), p + '.jsonl', p], { stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', c => (c ? no(new Error('compare.js failed')) : ok()));
})));

// ---- 6. put the parts together
const rows = parts.flatMap(p => readFileSync(join(p, 'status.tsv'), 'utf8').trim().split('\n').slice(1)).sort();
const diffs = parts.flatMap(p => readFileSync(join(p, 'differences.json'), 'utf8').split('\n').filter(Boolean)).map(l => JSON.parse(l));
writeFileSync(join(out, 'status.tsv'), ['name\tstatus\tnot checked\tdata', ...rows].join('\n') + '\n');
writeFileSync(join(out, 'differences.md'), report(diffs));
for (const p of parts) { rmSync(p, { recursive: true }); rmSync(p + '.jsonl'); }
const count = {};
for (const r of rows) { const s = r.split('\t')[1]; count[s] = (count[s] || 0) + 1; }
console.log(count, `\n${join(out, 'status.tsv')}\n${join(out, 'differences.md')}`);
