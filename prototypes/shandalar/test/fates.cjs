// The three decisions of a story, all endings, the chronicle, and the rival who learns. node test/fates.cjs [story]
const { chromium } = require('./pw.cjs'), path = require('path'), enter = require('./enter.cjs'), story = process.argv[2] || 'shandalar';
process.env.STORY = story;
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: +process.env.VW || 1200, height: +process.env.VH || 800 } })).newPage(); let bad = 0; pg.setDefaultTimeout(9000);
  const A = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, ev = (f, a) => pg.evaluate(f, a), shots = process.env.SHOTS, shot = n => shots && pg.screenshot({ path: `${shots}/${story}-${n}.jpg`, type: 'jpeg', quality: 85 });
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.click('[data-x=new]'); await pg.click('[data-x=begin]'); for (let i = 0; i < 9 && await ev(() => TT.SH.P); i++) await pg.locator('#shw .shb.p').last().click(); await ev(() => TT.SH.P && TT.SH.close());
  const side = await ev(() => TT.SH.FATES[TT.SH.ST.id].flatMap(f => f.o.flatMap(o => { const v = typeof o.fin === 'function' ? o.fin() : o.fin; return v.card ? [v.card] : []; })));
  A('the friends in the last battle play by themselves', await ev(L => L.every(n => { const c = TT.E(`find(${JSON.stringify(n)})`); return c && !c.un; }), side), side.join(', '));
  const base = await ev(() => JSON.stringify(TT.SH.SV)), L = await ev(() => TT.SH.LORDS.map(l => l.c)), seen = {};
  for (const way of [[0, 0, 2], [0, 0, 0], [1, 1, 1], [0, 1, 0]]) {
    await ev(b => { const S = TT.SH, o = JSON.parse(b); S.close(); for (const k in S.SV) delete S.SV[k]; Object.assign(S.SV, o); if (S.SV.ch) S.SV.ch = { i: S.ST.ch.length - 1, n: 0 }; S.close(); }, base);
    for (let i = 0; i < 3; i++) {
      await ev(([L, n]) => { const S = TT.SH; L.slice(0, n).forEach((c, k) => { S.SV.lords[c] ??= 5 + k; }); S.SV.t = 0.4; S.grace = 999; }, [L, [1, 3, 5][i]]);
      if (way[2] === 2 || i < 2) await pg.waitForSelector('.zopt', { timeout: 5000 }).catch(async e => { throw new Error('no decision, but ' + await ev(() => JSON.stringify(TT.SH.P)?.slice(0, 300) + ' ' + TT.SH.fateDue() + ' ' + !!TT.SH.SV.dun)); }); // it comes while you walk
      else { await ev(() => TT.SH.open({ k: 'final' })); await pg.click('[data-x=last]'); await pg.waitForSelector('.zopt'); } // or at the door
      const n = await pg.locator('.zopt .shb').count(); if (i === 2) A(`way ${way}: third answer only with the right past`, n === (way[0] + way[1] ? 2 : 3), n);
      if (way[2] === 2) await shot('q' + i); await pg.click(`.zopt [data-i="${way[i]}"]`); if (way[2] === 2) await shot('a' + i); await pg.click('[data-x=fgo]'); while (await ev(() => TT.SH.P?.k) === 'level') await pg.locator('[data-x=perk]').first().click();
    }
    await ev(() => TT.SH.open({ k: 'final' })); if (way[2] === 2) await shot('final');
    const want = await ev(() => { const S = TT.SH; return S.SV.fate.map((j, i) => { const o = S.FATES[S.ST.id][i].o[j]; return S.SV.fkeep[o.b]; }); }); await pg.click('[data-x=last]'); await pg.waitForSelector('.game');
    for (let r = 0; r < await ev(() => TT.SH.ST.lasts.length); r++) {
      if (r) { await pg.click('[data-x=last]'); await pg.waitForSelector('.game'); }
      const st = await ev(() => TT.E('(()=>({me:G.players[0].bf.map(i=>i.k),l:G.players.map(p=>p.life)}))()'));
      A(`way ${way}: friends are there`, want.every(f => !f.card || st.me.includes(f.card)), `${want.map(f => f.card || '-')} life ${st.l}`);
      await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(250); await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('#shw .pan'); if (r + 1 < await ev(() => TT.SH.ST.lasts.length)) await pg.locator('#shw [data-x=take]').first().click();
    }
    const t = await pg.locator('#shw h1').textContent(); seen[t] = 1; if (way[2] === 2) await shot('end0'); await pg.click('[data-x=epg]'); A(`way ${way}: ${t}`, (await pg.locator('.zepi>div').count()) >= 4); if (way[2] === 2) await shot('end1'); await pg.locator('[data-x=epg]').last().click(); A('look back', await pg.locator('.ztrail').count()); await pg.locator('[data-x=epg]').last().click(); A('chronicle', (await pg.locator('.zlog p').count()) >= 5); if (way[2] === 2) await shot('end2'); await pg.click('[data-x=take]');
    A('no overflow', await ev(() => document.documentElement.scrollWidth <= innerWidth));
  }
  A('three endings', Object.keys(seen).length === 3, Object.keys(seen).join(' / '));
  await ev(() => { TT.SH.close(); TT.SH.open({ k: 'journal' }); }); await pg.click('[data-x=chronicle]'); A('chronicle from the journal', await pg.locator('.zlog').count()); await pg.click('#shw .pan [data-x=journal]'); await ev(() => TT.SH.close());
  // the rival
  await ev(b => { const S = TT.SH, o = JSON.parse(b); for (const k in S.SV) delete S.SV[k]; Object.assign(S.SV, o); S.close(); }, base);
  const deck = n => ev(n => { const S = TT.SH, f = S.foeOf('rival' + n); return S.deckOf(f, 5).cards.map(x => x[0]); }, n), d0 = await deck(1);
  await ev(() => TT.SH.duel({ kind: 'rival', foes: ['rival0'], seed: 3 })); await pg.waitForSelector('.game');
  const dbg = await ev(() => TT.E(`G.prompts=[];G.turns=3;G.players[0].bf.push(...['Serra Angel','Serra Angel'].map(n=>mk(n,0)));act(()=>lose(G.players[1],'test'));JSON.stringify([G.los,G.players[0].bf.map(i=>[i,has(i,'F'),card(i).kw])])`)); await pg.waitForTimeout(250); await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('#shw [data-x=take]');
  const how = await ev(() => TT.SH.SV.riv.how); if (how?.[0] !== 'fly') console.log(dbg); A('the rival noticed the flyers', how?.[0] === 'fly', JSON.stringify(how)); await shot('rival'); await pg.locator('#shw [data-x=take]').first().click();
  for (const h of ['wide', 'fly', 'cmd', 'stuff', 'big', 'magic']) { await ev(h => { TT.SH.SV.riv.how = [h]; }, h); const d1 = await deck(1), n = d1.filter(x => !d0.includes(x) && true), L = await ev(() => TT.SH.learnCards(TT.SH.foeOf('rival1').cmd)); A(`rival learns ${h}`, L.length >= 2 && L.every(x => d1.includes(x)), L.join(', ')); A('  all of them play by themselves', await ev(L => L.every(n => !TT.E(`find(${JSON.stringify(n)}).un`)), L)); A('  a hundred cards', (await ev(() => TT.SH.deckOf(TT.SH.foeOf('rival1'), 5).cards.reduce((a, x) => a + x[1], 1))) === 100); }
  await ev(() => { TT.SH.close(); TT.SH.open({ k: 'meet', id: 'rival1', seed: 4 }); }); A('the rival says what was learned', await pg.locator('#shw .note').count()); await shot('rival2');
  console.log(bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', e.message.slice(0, 700)); process.exit(1); });
