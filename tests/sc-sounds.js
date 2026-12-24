// The calculated sounds (src/sound-synth.js): every one is clean, evenly loud and the same each time.
const fs = require('fs'), path = require('path');
const SY = new Function(fs.readFileSync(path.join(__dirname, '../src/sound-synth.js'), 'utf8') + ';return SYNTH')();
let ok = 0, bad = 0;
const T = (n, c, x = '') => { if (c) ok++; else { bad++; console.log('FAIL', n, x); } };
for (const k in SY.info) {
  const I = SY.info[k];
  for (let v = 0; v < I.variants; v++) {
    const { L, R, sr } = SY.make(k, v), n = L.length;
    let peak = 0, sum = 0, nan = 0;
    for (const C of [L, R]) for (const x of C) { if (!Number.isFinite(x)) nan++; peak = Math.max(peak, Math.abs(x)); sum += x; }
    T(`${k} ${v}: only numbers`, !nan);
    T(`${k} ${v}: heard, not clipped`, peak > 0.03 && peak < 0.96, peak);
    T(`${k} ${v}: centred`, Math.abs(sum / n / 2) < 0.002, sum / n / 2);
    T(`${k} ${v}: clean ends`, Math.max(...[L[0], R[0], L[n - 1], R[n - 1]].map(Math.abs)) < 0.002);
    let a = 0, b = 0;
    const w = Math.round(sr * 0.02);
    for (let i = 0; i + w <= n; i += w) { let s = 0; for (let j = i; j < i + w; j++) s += L[j] ** 2; a = Math.max(a, s); if (i >= n - 5 * w && i < n - 4 * w) b = s; }
    T(`${k} ${v}: has faded before it ends`, b < a * 0.012, b / a);
  }
}
const a = SY.make('draw', 1), b = SY.make('draw', 1), c = SY.make('draw', 2);
T('same variant, same sound', a.L.every((x, i) => x === b.L[i]));
T('variants differ', a.L.some((x, i) => x !== c.L[i]));
console.log(ok, 'ok', bad, 'bad');
if (bad) process.exit(1);
