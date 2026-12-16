// Measures how well cards run automatically. Usage: node tools/coverage.js [number of patterns to list]
// 1) the finished card data, 2) the text reader (learn.js) alone, which is what a brand-new card has to rely on.
const fs = require('fs'), vm = require('vm'), path = require('path'), zlib = require('zlib');
const S = path.join(__dirname, '..', 'src'), read = f => fs.readFileSync(path.join(S, f), 'utf8');
const ctx = vm.createContext({ console, performance });
vm.runInContext(read('engine.js').split('if(typeof module')[0] + read('learn.js') + ';globalThis.X={loadDB,learn,find,NAMES};', ctx);
const X = ctx.X, text = JSON.parse(read('ora.json'));
X.loadDB(zlib.gunzipSync(fs.readFileSync(path.join(S, 'cards.gz'))).toString('utf8'));

const pct = (a, b) => `${a} of ${b} (${(100 * a / b).toFixed(1)} %)`;
let data = 0, all = 0, full = 0, one = 0; const pattern = {};
for (const n of X.NAMES) {
  const c = X.find(n); if (!c.un) data++;
  if (c.back || !text[c.n]) continue;            // two-faced cards are only counted in the finished data
  all++;
  const pt = c.p != null ? c.p + '/' + c.q : c.loy != null ? String(c.loy) : '';
  const open = [].concat(X.learn({ n: c.n, cost: c.cost, t: c.t, pt, o: text[c.n][0] }).un || []);
  if (!open.length) { full++; continue; }
  if (open.length === 1) {
    one++;
    const k = String(open[0]).toLowerCase().replace(/\b(a|an|one|two|three|four|x|\d+)\b/g, '#').split(' ').slice(0, 5).join(' ');
    (pattern[k] ??= []).push(c.n);
  }
}
console.log('Finished card data, fully automatic:', pct(data, X.NAMES.length));
console.log('Text reader alone, fully understood:', pct(full, all));
console.log('Blocked by exactly one sentence:    ', one);
console.log('\nMost common sentence beginnings that block a card on their own:');
for (const [k, L] of Object.entries(pattern).sort((a, b) => b[1].length - a[1].length).slice(0, +process.argv[2] || 25)) console.log(String(L.length).padStart(5), k, ' e.g.', L[0]);
