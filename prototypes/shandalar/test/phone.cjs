const enter = require('./enter.cjs');
// Every important screen at a phone size, with touch: node test/phone.cjs WIDTH HEIGHT
const { chromium } = require('./pw.cjs'), path = require('path');
(async () => {
  const W = +process.argv[2] || 390, H = +process.argv[3] || 844, b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined }), pg = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true })).newPage(); let bad = 0; pg.setDefaultTimeout(6000);
  pg.on('pageerror', e => { bad++; console.log('PAGE', e.stack.slice(0, 300)); });
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg);
  const shot = async n => { await pg.waitForTimeout(350); await pg.screenshot({ path: `/tmp/shandalar/shots/p${W}-${process.env.STORY || ''}${n}.jpg`, type: 'jpeg', quality: 80 }); const o = await pg.evaluate(() => { const out = []; for (const e of document.querySelectorAll('#shh .zwho,#shh .ztm,#shh .mm,#shh nav,.pan,.shttl .shb')) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(e.className + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); } const p = document.querySelector('.pan'); if (p && p.scrollWidth > p.clientWidth + 2) out.push('pan scrolls sideways ' + p.scrollWidth + '>' + p.clientWidth); return out; }); if (o.length) { bad++; console.log('FAIL', n, o.join(' | ')); } };
  const x = (n, m = '') => pg.tap(`#shw [data-x="${n}"]${m}`), ev = (f, a) => pg.evaluate(f, a);
  await shot('title'); await x('new'); await shot('new'); await x('begin'); await shot('intro'); if (process.env.STORY) { await x('chapter'); await shot('chapter'); await x('chnext'); } else await x('close'); await shot('world');
  // hold a finger on the map
  const p0 = await ev(() => [...TT.SH.SV.pos]), cd = await pg.context().newCDPSession(pg);
  await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: W * 0.8, y: H * 0.62 }] }); await pg.waitForTimeout(900); await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const p1 = await ev(() => [...TT.SH.SV.pos]); await pg.waitForTimeout(250); const p2 = await ev(() => [...TT.SH.SV.pos]); const m = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (m < 1 || Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > 0.5) bad++; console.log('walked', m.toFixed(1), 'and stopped', Math.hypot(p2[0] - p1[0], p2[1] - p1[1]).toFixed(2));
  await ev(() => { TT.SH.P && TT.SH.close(); TT.SH.SV.gold = 900; TT.SH.open({ k: 'town', s: TT.SH.W0.sites.find(s => s.type === 'town').id, tab: 'market' }); }); await shot('town');
  // hold a card: it opens large, nothing is bought
  const c = await pg.locator('.zbd [data-x=buy]').first().boundingBox(), n0 = await ev(() => TT.SH.SV.coll.length);
  await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x + 30, y: c.y + 40 }] }); await pg.waitForTimeout(600); await shot('card'); const open = await ev(() => document.querySelector('#shv').className); await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(100);
  const n1 = await ev(() => TT.SH.SV.coll.length); await pg.touchscreen.tap(W / 2, H / 2); await pg.waitForTimeout(100); const shut = await ev(() => document.querySelector('#shv').className); if (!open.includes('zpin') || n0 !== n1 || shut.includes('zpin')) bad++; console.log('card opens:', open, 'bought:', n1 - n0, 'after tap:', JSON.stringify(shut));
  await x('tab', '[data-i=inn]'); await shot('inn'); await x('close');
  for (const [n, k] of [['deck', 'deck'], ['map', 'map'], ['journal', 'journal'], ['hero', 'hero'], ['menu', 'menu']]) { await x(k); await shot(n); await x(k === 'deck' ? 'deckx' : 'close'); }
  await ev(() => TT.SH.evOpen(evk(1))); await shot('event'); await x('evdone');
  await ev(() => TT.SH.open({ k: 'meet', id: TT.SH.FOES[0].id, seed: 5 })); await shot('meet'); await x('fight'); await pg.waitForSelector('.game'); await pg.waitForTimeout(700); await shot('duel');
  await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(500); await pg.tap('[data-x=duelEnd]'); await shot('result'); await x('take', ' >> nth=0');
  await ev(() => TT.SH.enterDun(TT.SH.W0.sites.find(s => s.type === 'ruin'))); await shot('ruin'); await ev(() => (TT.SH.deepest(), TT.SH.open({ k: 'guard', gi: 'boss' }))); await shot('guard');
  console.log(W + 'x' + H, bad ? bad + ' FAILED' : 'ALL OK'); await b.close();
})().catch(e => { console.log('ABORT', e.message.slice(0, 500)); process.exit(1); });
