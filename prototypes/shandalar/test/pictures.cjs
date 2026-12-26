// Card pictures: no crossover, no Secret Lair, no question to Scryfall's search. node test/pictures.cjs [OUT.json]
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined }), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(), api = [], er = [];
  let bad = 0; const A = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
  pg.on('request', r => /api\.scryfall|gatherer/.test(r.url()) && api.push(r.url())); pg.on('pageerror', e => er.push(e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => { const N = TT.E('NAMES'), I = TT.E('IMG'), D = TT.E('direct'), T = TT.E('TOK'); return { own: Object.keys(I).length, cards: N.map(n => [n, D(n)]), tok: T.map((c, i) => [c.n + ' ' + (c.p ?? '') + '/' + (c.q ?? '') + ' ' + c.col + ' ' + c.kw, D('T' + i)]) }; });
  require('fs').writeFileSync(process.argv[2] || '/tmp/shandalar/pics.json', JSON.stringify(r));
  A('no old links', r.own === 0); console.log('without picture:', r.cards.filter(x => !x[1]).length, 'cards; tokens', r.tok.filter(x => !x[1]).map(x => x[0]).join(', '), 'of', r.tok.length);
  await pg.click('#shw [data-x="new"]'); await pg.waitForTimeout(600); await pg.click('#shw [data-x="begin"]'); await pg.waitForTimeout(300);
  const alien = await pg.evaluate(() => { const C = TT.SH.C ?? TT.SH, bad = []; for (const n of TT.SH.SV.coll) if (C.alien?.(TT.E('find')(n))) bad.push(n); return [!!C.alien, bad]; }); console.log('alien in the first deck', JSON.stringify(alien));
  A('no search at Scryfall', !api.length, api.slice(0, 3)); A('no errors', !er.length, er.slice(0, 2)); console.log('bad', bad); await b.close();
})();
