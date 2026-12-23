// Rebuilds src/cards.txt from the working tree and compares it with the card data of a commit. Takes about 45 seconds.
// Usage: node tools/learn-diff.js [BASE] [--out DIR]     BASE defaults to origin/card-learning
//   DIR/new.txt      cards that became automatic: data before and after, Oracle text (read these against each other)
//   DIR/lost.txt     cards that ask now and did not before (each one needs a reason)
//   DIR/changed.txt  automatic cards whose data changed
//   DIR/names.txt    new and changed cards, one per line, for tools/forge-referee/run.mjs
// src/cards.gz is left as it was; node tools/build.mjs writes the real one.
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), GZ = path.join(SRC, 'cards.gz');
const args = process.argv.slice(2), o = args.indexOf('--out');
const out = o < 0 ? path.join(SRC, 'out', 'learn-diff') : path.resolve(args.splice(o, 2)[1]);
const base = args[0] || 'origin/card-learning';

const old = execFileSync('git', ['show', base + ':src/cards.gz'], { cwd: ROOT, maxBuffer: 1 << 28 });
const keep = fs.readFileSync(GZ);
try {
  execFileSync('node', [path.join(SRC, 'engine', 'build.cjs')], { cwd: ROOT, stdio: 'ignore' });
  fs.writeFileSync(GZ, old);
  execFileSync('node', ['merge.js'], { cwd: SRC, stdio: ['ignore', 'ignore', 'inherit'] });
} finally {
  fs.writeFileSync(GZ, keep);
}
const read = t => new Map(t.split('\n===\n')[0].split('\n').map(l => l.split('\t')).filter(f => f[0]).map(f => [f[0], f]));
const before = read(zlib.gunzipSync(old).toString()), after = read(fs.readFileSync(path.join(SRC, 'cards.txt'), 'utf8'));
const oracle = JSON.parse(fs.readFileSync(path.join(SRC, 'ora.json'), 'utf8'));
const list = { new: [], lost: [], changed: [], names: [] };
for (const [name, f] of after) {
  const b = before.get(name);
  if (!b || [5, 6, 7, 9].every(k => (f[k] || '') === (b[k] || ''))) continue;
  const show = x => [x[5], x[6], x[7]].filter(Boolean).join(' | ');
  const text = `# ${name} [${f[2]}]\n  before ${show(b)}\n  after  ${show(f)}\n  text   ${String(oracle[name.replace(/^>/, '')]?.[0] || '').replace(/\n/g, ' / ')}`;
  if (f[9] && b[9]) continue;
  list[f[9] ? 'lost' : b[9] ? 'new' : 'changed'].push(text);
  if (!f[9]) list.names.push(name.replace(/^>/, ''));
}
fs.mkdirSync(out, { recursive: true });
for (const k in list) fs.writeFileSync(path.join(out, k + '.txt'), list[k].join('\n') + '\n');
console.log(`${list.new.length} new, ${list.lost.length} lost, ${list.changed.length} changed. Lists: ${out}`);
for (const l of list.lost) console.log('LOST ' + l.split('\n')[0].slice(2));
