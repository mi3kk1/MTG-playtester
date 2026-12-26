// Every great enemy of a story has a second phase that begins once, at half life. node test/phases.cjs [story]
const { chromium } = require('./pw.cjs'), path = require('path'), enter = require('./enter.cjs'), story = process.argv[2] || 'shandalar';
process.env.STORY = story;
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: +process.env.VW || 1200, height: +process.env.VH || 800 } })).newPage(); let bad = 0; pg.setDefaultTimeout(9000);
  const A = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, ev = (f, a) => pg.evaluate(f, a), shots = process.env.SHOTS;
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.click('[data-x=new]'); await pg.click('[data-x=begin]'); for (let i = 0; i < 9 && await ev(() => TT.SH.P); i++) await pg.locator('#shw .shb.p').last().click(); await ev(() => TT.SH.P && TT.SH.close());
  const L = await ev(() => [...TT.SH.LORDS, ...TT.SH.ST.lasts].map(f => f.id));
  for (const id of L) {
    const h = await ev(id => TT.SH.PHASE[TT.SH.ST.id][id], id); A(id + ': has a second phase', !!h, h?.t); if (!h) continue;
    A(id + ': the cards play by themselves', await ev(c => c.every(n => { const k = TT.E(`find(${JSON.stringify(n)})`); return k && !k.un && !/Sorcery|Instant/.test(k.t); }), h.cards), h.cards.join(', '));
    await ev(id => TT.SH.duel({ kind: 'test', foes: [id], seed: 3, free: 1 }), id); await pg.waitForSelector('.game'); await ev(() => TT.E('render()'));
    A(id + ': not at the beginning', !(await pg.locator('#shph').count()));
    const l = await ev(() => TT.E('(()=>{G.prompts=[];const p=G.players[1];p.life=Math.floor(G.shL[1]/2);const l=p.life;render();return [l,p.life,G.shP,p.bf.map(i=>i.k),G.shL[1]]})()'));
    A(id + ': begins at half life', l[2] === 1 && l[1] > l[0] && h.cards.every(n => l[3].includes(n)), JSON.stringify(l)); if (shots) { await pg.waitForTimeout(/lord/.test(id) ? 900 : 3350); await pg.screenshot({ path: `${shots}/${story}-${id}.jpg`, type: 'jpeg', quality: 85 }); }
    await pg.click('#shph'); A(id + ': only once', await ev(() => TT.E('(()=>{const p=G.players[1];p.life=2;const n=p.bf.length;render();return p.life===2&&p.bf.length===n&&!document.querySelector("#shph")})()')));
    // the duel goes on with these cards
    const t = await ev(() => TT.E('(()=>{G.players[1].life=30;G.players[0].life=40;let e=null;try{act(()=>{})}catch(x){e=x.stack.slice(0,200)}return e})()')); A(id + ': the duel goes on', !t, t || ''); await pg.waitForTimeout(150);
    await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(300); await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('#shw [data-x=take]'); await pg.locator('#shw [data-x=take]').first().click(); for (let i = 0; i < 9; i++) { const k = await ev(() => TT.SH.P?.k); if (k === 'level') await pg.locator('[data-x=perk]').first().click(); else if (k === 'chapter') await pg.locator('#shw [data-x=chnext],#shw .shcard').first().click(); else break; } await ev(() => TT.SH.P && TT.SH.close());
  }
  console.log(bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', e.message.slice(0, 700)); process.exit(1); });
