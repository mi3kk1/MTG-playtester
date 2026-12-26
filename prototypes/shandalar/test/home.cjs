// Who steps forward after the castles, the town that grows, and the look back at the end: node test/home.cjs ID
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'shandalar'; let bad = 0, runs = 0; const A = (n, c, x = '') => { runs++; if (!c) bad++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', id, n, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1400, height: 850 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 500)));
  const ev = (f, a) => pg.evaluate(f, a), x = (n, m = '') => pg.locator(`#shw [data-x="${n}"]${m}`).first().click();
  const text = async n => { const t = await ev(() => document.querySelector('#shp')?.innerText || ''); A('text ' + n, t && !/undefined|NaN|\[object|null|\{\d/.test(t), t.slice(0, 300)); return t; };
  const calm = () => ev(() => { const S = TT.SH; Object.assign(S.SV, { pend: null, up: 0, due: [], kept: null, trial: null, bless2: null }); for (let i = 0; i < 9 && S.P; i++) S.close(); S.grace = 1e9; });
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin'); await calm();
  // ---------- the town ----------
  const houses = () => ev(() => { const S = TT.SH, N = Math.sqrt(S.W0.ter.length), h = S.W0.sites.find(s => s.id === S.SV.home); let n = 0; for (let v = -14; v <= 14; v++) for (let u = -18; u <= 18; u++) { const i = (h.y + v) * N + h.x + u; if ((S.W0.deco[i] & 31) && (S.W0.deco[i] & 31) < 17 && S.W0.ter[i] === 3) n++; } return n; });
  const h0 = await houses(), open = () => ev(() => { const S = TT.SH; S.open({ k: 'town', s: S.SV.home, tab: 'home' }); });
  await ev(() => { TT.SH.SV.gold = 100; }); await open(); await text('town'); A('too expensive', await pg.locator('#shw [data-x="raise"]:not([disabled])').count() === 0);
  await ev(() => { TT.SH.SV.gold = 9000; TT.SH.SV.lords = {}; }); await open();
  for (const k of ['farm', 'trade', 'forge', 'school', 'watch']) await x('raise', `[data-i=${k}]`);
  A('five buildings for 600 gold', await ev(() => TT.SH.homeSum() === 5 && TT.SH.SV.gold === 8400), await ev(() => [TT.SH.homeSum(), TT.SH.SV.gold].join()));
  A('extended only after two castles', await pg.locator('#shw [data-x="raise"]:not([disabled])').count() === 0);
  await ev(() => { TT.SH.SV.lords = { W: 3, U: 5 }; }); await open();
  for (const k of ['farm', 'trade', 'forge', 'school', 'watch']) await x('raise', `[data-i=${k}]`);
  const h1 = await houses(); A('the town grows on the map', h1 >= h0 + 26, `${h0} ${h1}`); A('finished', await ev(() => TT.SH.homeSum() === 10 && TT.SH.stageNow() === 4)); await text('town finished'); await calm();
  // ---------- somebody steps forward ----------
  for (const n of [2, 4]) for (const take of [1, 0]) {
    await ev(n => { const S = TT.SH, V = S.SV; V.lords = Object.fromEntries('WUBR'.slice(0, n).split('').map((c, i) => [c, i + 2])); V.due = ['lead']; S.open({ k: 'lead' }); }, n);
    const L = await ev(() => TT.SH.leadPicks().map(q => q[1])), g = await ev(() => [TT.SH.SV.gold, TT.SH.SV.coll.length]);
    A(`${n}: three to choose from`, L.length >= (take ? 3 : 2) && new Set(L).size === L.length, L.join(' / ')); await text('lead');
    A(`${n}: no enemy among them`, await ev(L => !L.some(n => TT.SH.FOES.some(f => f.cmd === n)), L));
    if (take) await pg.locator('.zlead button').first().click(); else await pg.locator('#shw [data-x="leaddo"]:not([data-n])').first().click();
    const g2 = await ev(() => [TT.SH.SV.gold, TT.SH.SV.coll.length, TT.SH.SV.due.includes('lead')]);
    A(`${n}: ${take ? 'joins' : '120 gold'}`, !g2[2] && (take ? g2[1] === g[1] + 1 && g2[0] === g[0] : g2[0] === g[0] + 120 && g2[1] === g[1]), JSON.stringify([g, g2])); await calm();
  }
  // ---------- the look back ----------
  await ev(() => { TT.SH.SV.st = null; TT.SH.SV.trail = null; TT.SH.open({ k: 'back' }); }); await text('look back, nothing written down'); await calm();
  await ev(() => { const S = TT.SH, V = S.SV; V.trail = S.W0.sites.filter(s => s.type === 'town').slice(0, 9).map(s => s.id); V.st = { cards: { [V.deck.cards.find(q => !TT.E('find')(q[0]).land)[0]]: 4 }, nem: { Drana: 2 }, row: 5, fast: [4, 'Drana'], lord: { W: [V.deck.cmd, 9] } }; S.open({ k: 'back' }); });
  const t = await text('look back'); A('all told', /5 victories in a row/.test(t) && /Played in 4 duels/.test(t) && /in round 9/.test(t), t.slice(0, 900));
  A('the way is drawn', await ev(() => { const c = document.querySelector('.ztrail'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 224 && d[i + 2] === 138) n++; return n > 300; }));
  // ---------- after loading ----------
  await calm(); await open(); await x('close'); await pg.reload(); await enter(pg); await x('pick', `[data-i=${id}]`); await x('cont'); await calm();
  const h2 = await houses(); A('the same town after loading', h2 === h1, `${h1} ${h2}`);
  console.log(bad ? `${bad} FAILED` : `ALL OK (${runs} checks)`, id); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', id, e.message.slice(0, 500)); process.exit(1); });
