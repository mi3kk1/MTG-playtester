// Switches on the cards that were read with Forge's help (src/forge.json), and only those that pass the comparison with Forge.
// Usage: node tools/forge-passed.js [--forge DIR] [--games FILE] [--all]
//   Cards whose data still equals their entry in src/forge-passed.json are skipped; --all compares every card again.
// Afterwards run node tools/build.mjs. Needs what tools/forge-referee needs (see its README).
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), PASSED = path.join(SRC, 'forge-passed.json');
const args = process.argv.slice(2), all = args.includes('--all'), referee = args.filter(a => a !== '--all');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-passed-')), at = f => path.join(dir, f);

// 1. Card data as if every such card had passed. merge.js writes into src/, so the committed data is put back at once.
const gz = fs.readFileSync(path.join(SRC, 'cards.gz')), txt = path.join(SRC, 'cards.txt');
try {
  execFileSync('node', ['merge.js'], { cwd: SRC, env: { ...process.env, FORGE_ALL: '1', FORGED_LIST: at('states.tsv') }, stdio: 'ignore' });
  fs.copyFileSync(txt, at('cards.txt'));
} finally {
  fs.writeFileSync(path.join(SRC, 'cards.gz'), gz);
  fs.rmSync(txt, { force: true });
}
const states = new Map(fs.readFileSync(at('states.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t')));
const lines = new Map();
for (const l of fs.readFileSync(at('cards.txt'), 'utf8').split('\n')) { const n = l.split('\t')[0].replace(/^>/, ''); if (n && !lines.has(n)) lines.set(n, l); }

// 2. Compare what is new or has changed. Entries that no longer fit the data are dropped.
const old = JSON.parse(fs.readFileSync(PASSED, 'utf8')), next = {};
for (const [n, s] of states) if (!all && old[n] === s) next[n] = s;
const names = [...states.keys()].filter(n => !(n in next));
const count = {};
if (names.length) {
  fs.writeFileSync(at('names.txt'), names.join('\n') + '\n');
  execFileSync('node', [path.join(ROOT, 'tools/forge-referee/run.mjs'), at('names.txt'), '--out', dir, ...referee],
    { env: { ...process.env, CARDS: at('cards.txt') }, stdio: 'inherit' });
  // 3. Only "passed" counts, and only for exactly this data.
  for (const l of fs.readFileSync(at('status.tsv'), 'utf8').trim().split('\n').slice(1)) {
    const [n, status, , hash] = l.split('\t');
    count[status] = (count[status] || 0) + 1;
    if (status !== 'passed' || !states.has(n)) continue;
    if (crypto.createHash('sha1').update(lines.get(n)).digest('hex').slice(0, 12) !== hash) throw new Error(`${n}: the comparison saw other data`);
    next[n] = states.get(n);
  }
}
fs.writeFileSync(PASSED, '{\n' + Object.keys(next).sort().map(n => ` ${JSON.stringify(n)}: ${JSON.stringify(next[n])}`).join(',\n') + '\n}\n');
console.log(`${states.size} cards read with Forge's help, ${names.length} compared`, count, `${Object.keys(next).length} switched on. Differences: ${at('differences.md')}`);
