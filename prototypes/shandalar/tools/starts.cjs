// Writes src/starts.js: the start deck of every commander, once and for all, so that it stays the same in every new game and after every update of the engine.
//   node tools/starts.cjs        only commanders that have no deck yet, or whose deck no longer works
//   node tools/starts.cjs all    all of them anew
const enter = require('../test/enter.cjs'), { chromium } = require('../test/pw.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const out = path.resolve(__dirname, '../src/starts.js'), old = process.argv[2] === 'all' || !fs.existsSync(out) ? {} : new Function(fs.readFileSync(out, 'utf8') + ';return STARTS')();
  const b = await chromium.launch(), R = {}; let made = 0;
  for (const id of ['shandalar', 'zendikar', 'ravnica', 'innistrad', 'phyrexia']) {
    const pg = await b.newPage(); await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.click(`[data-x=pick][data-i=${id}]`);
    const L = await pg.evaluate(([id, old]) => { const { C, ST } = TT.SH, ok = s => s && s.split(';').every(n => TT.E(`!!find(${JSON.stringify(n)}) && !find(${JSON.stringify(n)}).un`));
      return ST.starters.map(([cmd, tribe, , only]) => { const k = id + ':' + cmd; if (ok(old[k])) return [k, old[k], 0]; const d = C.build({ cmd, tribe, tier: 1, seed: C.hash(k), ci: only, pure: !!ST.theme, skip: ST.skip }); return [k, d.cards.filter(x => !C.isBasic(x[0])).map(x => x[0]).join(';'), 1]; }); }, [id, old]);
    for (const [k, s, n] of L) { R[k] = s; made += n; } await pg.close();
  }
  fs.writeFileSync(out, '// The start deck of every commander, without basic lands. Written by tools/starts.cjs\nconst STARTS = ' + JSON.stringify(R, null, 1) + ';\n');
  console.log(Object.keys(R).length, 'decks,', made, 'new'); await b.close();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
