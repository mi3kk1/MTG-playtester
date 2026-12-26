// Saved journeys in the browser: a cancelled new campaign, import with backup and way back, the duel for cards with several decks. node test/saves.cjs [de]
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path'), fs = require('fs');
const de = process.argv[2] === 'de'; let bad = 0, n = 0; const A = (t, c, x = '') => { n++; if (!c) { bad++; console.log('FAIL', t, x); } };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 }, acceptDownloads: true, locale: de ? 'de-DE' : 'en-US' })).newPage(); pg.setDefaultTimeout(8000);
  await pg.route('**/*', r => (/^(file|blob):/.test(r.request().url()) ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 500)));
  const ev = (f, a) => pg.evaluate(f, a), x = (k, m = '') => pg.locator(`#shw [data-x="${k}"]${m}`).first().click(), url = 'file://' + path.resolve(__dirname, '../dist/test.html');
  const again = async () => { await pg.reload(); await enter(pg); }, clear = () => ev(() => { const S = TT.SH; S.SV.pend = null; S.SV.trial = S.SV.bless2 = null; for (let i = 0; i < 9 && S.P; i++) { S.SV.up = 0; S.close(); } S.grace = 1e9; });
  const keys = () => ev(() => Object.keys(localStorage)), key = async re => (await keys()).find(k => re.test(k)), get = k => ev(k => JSON.parse(localStorage.getItem(k)), k);
  await pg.goto(url); await enter(pg);
  // the second world of a campaign: a journey through Ravnica with the campaign's own notes
  await x('pick', '[data-i=ravnica]'); await x('new'); await x('begin');
  const rk = (await ev(() => Object.keys(localStorage).filter(k => /"story":"ravnica"/.test(localStorage.getItem(k)))))[0], rav = await get(rk);
  await again(); await x('pick', '[data-i=camp]'); await x('new'); await x('begin');
  const ck = (await ev(() => Object.keys(localStorage).filter(k => /"camp":\{/.test(localStorage.getItem(k)))))[0], cam = await get(ck);
  A('keys', rk && ck && rk !== ck, [rk, ck].join()); A('oath is in the first save', Array.isArray(cam.due) && cam.rank === 0, JSON.stringify([cam.due, cam.rank]));
  const second = { ...rav, camp: { ...cam.camp, i: 1 }, day: 9 }; await again(); await ev(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [ck, second]);
  await again(); await x('pick', '[data-i=camp]'); await x('new'); await pg.waitForTimeout(100);
  const back = await ev(() => [...document.querySelectorAll('#shw [data-x]')].map(e => e.dataset.x)); await x(back.includes('title') ? 'title' : 'back'); await x('cont');
  A('resumes the saved world', await ev(() => TT.SH.ST.id === 'ravnica' && TT.SH.SV.day === 9 && TT.SH.W0.sites.length > 0), await ev(() => TT.SH.ST.id));
  // import: refuse, accept with a backup, a broken file
  const file = '/tmp/shandalar/import.json', put = s => fs.writeFileSync(file, typeof s === 'string' ? s : JSON.stringify(s)); let asked = '', yes = false; pg.on('dialog', d => { asked = d.message(); yes ? d.accept() : d.dismiss(); });
  const imp = async () => { const [f] = await Promise.all([pg.waitForEvent('filechooser'), x('import')]); await f.setFiles(file); await pg.waitForTimeout(500); };
  await again(); await x('pick', '[data-i=camp]'); put({ ...second, day: 23 }); await imp();
  A('asks first', /9/.test(asked) && (!de || /Sicherung/.test(asked)), asked); A('no keeps the old one', (await get(ck)).day === 9);
  yes = true; const [dl] = await Promise.all([pg.waitForEvent('download'), imp()]); const saved = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  A('backup holds the old one', saved.day === 9 && /^backup-/.test(dl.suggestedFilename()), dl.suggestedFilename()); A('import is running', await ev(() => TT.SH.SV.day === 23 && TT.SH.ST.id === 'ravnica'));
  await again(); await x('pick', '[data-i=camp]'); for (const s of ['no json', { ...second, pos: [-4, 2] }, { ...second, deck: null }, { ...second, coll: ['Nothing At All'] }]) { put(s); await imp(); A('broken file is refused', (await get(ck)).day === 23, JSON.stringify(s).slice(0, 60)); }
  // a real export of a journey that has been played can be read again
  await x('cont'); await clear(); const [ex] = await Promise.all([pg.waitForEvent('download'), (async () => { await ev(() => TT.SH.open({ k: 'menu' })); await x('export'); })()]); const own = JSON.parse(fs.readFileSync(await ex.path(), 'utf8')); own.day = 31;
  await again(); await x('pick', '[data-i=camp]'); put(own); await imp(); A('own export comes back', await ev(() => TT.SH.SV?.day === 31), String((await get(ck)).day));
  // a duel for cards with a second deck: its commander is never at stake, a lost card leaves both decks
  await clear(); await ev(() => { const S = TT.SH, V = S.SV; V.ante = true; V.slots[1] = JSON.parse(JSON.stringify(V.deck)); const c = V.deck.cards.map(q => q[0]).find(q => !S.C.isBasic(q)); V.slots[1].cards = V.slots[1].cards.filter(q => q[0] !== c); V.slots[1].cmd = c; window.__c = c; });
  await ev(() => { const S = TT.SH, f = S.FOES.find(f => f.tier === 1); S.SV.fought = 0; S.open({ k: 'meet', id: f.id, seed: 5 }); }); await x('fight'); await pg.waitForSelector('.game');
  const stake = await ev(() => TT.SH.SV.duel.ante?.[0]); A('something is at stake', stake && stake !== await ev(() => window.__c), stake);
  await ev(() => TT.E(`G.prompts=[];act(()=>{for(const p of G.players)if(p.i===0)lose(p,'test')})`)); await pg.waitForTimeout(200); await pg.click('[data-x=duelEnd]');
  const left = await ev(q => { const V = TT.SH.SV, sum = k => k.cards.reduce((a, c) => a + c[1], 0), had = k => k.cards.some(c => c[0] === q); return { coll: V.coll.includes(q), a: had(V.deck), b: had(V.slots[1]), n: sum(V.deck) }; }, stake);
  A('the card is gone everywhere', !left.coll && !left.a && !left.b && left.n === 99, JSON.stringify(left));
  console.log(bad ? `${bad} BAD` : 'ALL OK', `(${n} checks)`, de ? 'de' : 'en'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', e.message.slice(0, 600)); process.exit(1); });
