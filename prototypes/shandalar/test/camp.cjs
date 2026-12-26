// The campaign from the first world to the end, through its own windows. node test/camp.cjs [hard]
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const hard = process.argv[2] === 'hard'; let bad = 0, n = 0; const A = (t, c, x = '') => { n++; if (!c) { bad++; console.log('FAIL', t, x); } };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); pg.setDefaultTimeout(8000);
  await pg.route('**/*', r => (/^(file|blob):/.test(r.request().url()) ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 500)));
  const ev = (f, a) => pg.evaluate(f, a), x = (k, m = '') => pg.locator(`#shw [data-x="${k}"]${m}`).first().click(), url = 'file://' + path.resolve(__dirname, '../dist/test.html');
  const text = async t => { const s = await ev(() => document.querySelector('#shp')?.innerText || ''); A('text ' + t, s && !/undefined|NaN|\[object|null/.test(s), s.slice(0, 300)); return s; }, snap = t => process.env.SHOTS && pg.screenshot({ path: `${process.env.SHOTS}/camp-${t}.png` });
  const clear = () => ev(() => { const S = TT.SH; S.SV.pend = null; S.SV.trial = S.SV.bless2 = null; for (let i = 0; i < 9 && S.P; i++) { S.SV.up = 0; S.close(); } S.grace = 1e9; });
  const lose = who => ev(who => TT.E(`G.prompts=[];act(()=>{for(const p of G.players)if((p.i===0)===${who === 'me'})lose(p,'test')})`), who);
  await pg.goto(url); await enter(pg);
  await x('pick', '[data-i=zendikar]'); await x('new'); await x('begin'); await clear(); await ev(() => { TT.SH.SV.gold = 777; TT.SH.save?.(); TT.SH.open({ k: 'menu' }); TT.SH.close(); });
  await pg.reload(); await enter(pg); await x('pick', '[data-i=camp]'); await text('title'); await snap('title'); await x('new'); await text('new'); if (hard) await x('nhard', '[data-i="1"]'); await x('begin');
  A('starts on Zendikar', await ev(() => TT.SH.ST.id === 'zendikar' && TT.SH.SV.camp.i === 0 && TT.SH.SV.gold !== 777));
  const lives = [];
  for (let w = 0; w < 4; w++) {
    await clear(); lives.push(await ev(() => { const S = TT.SH, f = S.FOES.find(f => f.tier === 2); return [S.campLife({ tier: 1 }), S.campTier({ tier: 1 }), S.campTier({ tier: 3 }), S.campLife({ tier: 5 })]; }));
    A('deck is legal ' + w, await ev(() => !TT.SH.C.check(TT.SH.SV.deck).length), await ev(() => JSON.stringify(TT.SH.C.check(TT.SH.SV.deck))));
    // a duel with everything that came along
    await ev(() => { const S = TT.SH, f = S.FOES.find(f => f.tier === 1); S.SV.fought = 0; S.open({ k: 'meet', id: f.id, seed: 5 }); }); await text('meet ' + w); if (w) await snap('meet' + w); await x('fight'); await pg.waitForSelector('.game');
    const D = await ev(() => ({ keep: TT.SH.SV.camp.keep.filter(n => TT.SH.SV.deck.cards.some(x => x[0] === n)), hand: TT.E('G.players[0].hand.map(c=>c.k)'), life: TT.E('G.players[1].life') }));
    A('keepsake in hand ' + w, !D.keep.length || D.keep.some(k => D.hand.includes(k)), JSON.stringify(D)); await lose('foe'); await pg.waitForTimeout(150); await pg.click('[data-x=duelEnd]'); await text('result'); await clear();
    await ev(() => TT.SH.open({ k: 'journal' })); A('journal names the campaign', /The Long Way: world/i.test(await text('journal ' + w))); if (w === 3) await snap('journal'); A('no way out before the end', !(await pg.locator('#shw [data-x=leap]').count())); await ev(() => TT.SH.close());
    if (hard && w === 1) {
      // hardcore: a lost duel against a master
      await ev(() => { const S = TT.SH; S.SV.lords = { W: 1, U: 1, B: 1, R: 1, G: 1 }; S.SV.fate = [0, 0, 0]; S.open({ k: 'final' }); }); await x('last'); await pg.waitForSelector('.game'); await lose('me'); await pg.waitForTimeout(150); await pg.click('[data-x=duelEnd]'); await text('defeat'); await x('take');
      A('the way ends', /The way ends here/.test(await text('end'))); await snap('over'); await pg.reload(); await enter(pg); await x('pick', '[data-i=camp]'); A('title knows', /The way has ended/.test(await ev(() => document.querySelector('#shp').innerText))); await x('cont'); A('it stays over', /The way ends here/.test(await text('end again')));
      await x('cquit'); await text('title after'); A('journey is gone', !(await pg.locator('#shw [data-x=cont]').count())); break;
    }
    // everything a guest can do, on the first world; only the story on the second
    await ev(w => { const S = TT.SH; S.SV.lords = { W: 1, U: 1, B: 1, R: 1, G: 1 }; S.SV.fate = w === 1 ? [1, 1] : [0, 0, 0]; if (w !== 1) S.SV.rep.W = 9; S.SV.won = S.SV.day; S.SV.fin = 9; S.open({ k: 'ending', pg: 3 }); }, w); await text('ending ' + w); await snap('ending' + w); await x('leap');
    if (w === 3) { A('the end', /The long way is over/.test(await text('last'))); await snap('end'); await x('close'); break; }
    await text('go ' + w); await snap(`go${w}`); await x('lnext'); await text('spark ' + w); await snap(`spark${w}`); const gain = await ev(() => TT.SH.sparkGain()); A('levels ' + w, gain === (w === 1 ? 1 : 2), gain);
    A('nothing without a choice', await pg.locator('#shw [data-x=lnext]').isDisabled()); for (let i = 0; i < gain; i++) await pg.locator('#shw [data-x=lspark]').nth(i).click(); await x('lnext'); await text('relic ' + w); await snap(`relic${w}`); A('three relics', (await pg.locator('#shw [data-x=lrel]').count()) === 3); await x('lrel'); await x('lnext');
    await text('commander ' + w); await snap(`cmd${w}`); await pg.locator('#shw [data-x=lcmd]').nth(w + 1).click(); await x('lnext'); await text('keepsake ' + w); await snap(`keep${w}`); if (await pg.locator('#shw [data-x=lkeep]').count()) await x('lkeep'); await x('lnext'); await text('arrival ' + w); await snap(`in${w}`);
    A('next world ' + w, await ev(w => TT.SH.SV.camp.i === w + 1 && TT.SH.ST.id === TT.SH.ORDER[w + 1] && TT.SH.SV.camp.past.length === w + 1 && !TT.SH.SV.won && TT.SH.SV.lv === 1 && TT.SH.SV.camp.relics.length === w + 1, w)); await x('cintro'); await text('intro ' + w);
    await pg.reload(); await enter(pg); await x('pick', '[data-i=camp]'); await x('cont'); A('still there after loading ' + w, await ev(w => TT.SH.SV.camp.i === w + 1 && TT.SH.ST.id === TT.SH.ORDER[w + 1], w));
  }
  if (!hard) {
    A('worlds get harder', lives.every((l, i) => !i || (l[0] > lives[i - 1][0] && l[3] > lives[i - 1][3])) && lives[3][1] >= lives[1][1] && lives[1][1] > lives[0][1], JSON.stringify(lives));
    // stepping and calling
    await clear(); await ev(() => { const S = TT.SH, c = S.SV.camp; c.spark = ['step', 'call']; c.called = null; const L = S.W0.sites.filter(s => s.type === 'town'); S.SV.visited[L[5].id] = 1; delete S.SV.held[L[5].id]; S.open({ k: 'map' }); }); await x('cstep'); await text('sidestep'); await pg.locator('#shw [data-x=cstepto]').last().click(); A('sidestep works once', await ev(() => !TT.SH.stepDue()));
    await clear(); await ev(() => TT.SH.open({ k: 'journal' })); await text('journal with a friend'); await clear(); await ev(() => { const S = TT.SH; S.open({ k: 'meet', id: S.FOES.find(f => f.tier === 1).id, seed: 6 }); }); await x('call', '[data-i=friend]'); await x('fight'); await pg.waitForSelector('.game'); A('a friend comes once', await ev(() => TT.SH.SV.camp.called === TT.SH.SV.camp.i)); A('the old friend is here', await ev(() => TT.E('G.players[0].bf.map(c=>c.k)').includes(TT.SH.SV.camp.last)), await ev(() => JSON.stringify(TT.E('G.players[0].bf.map(c=>c.k)')))); await lose('foe'); await pg.waitForTimeout(150); await pg.click('[data-x=duelEnd]');
    await pg.reload(); await enter(pg);
  }
  await x('pick', '[data-i=zendikar]'); await x('cont'); A('the single story is untouched', await ev(() => TT.SH.SV.gold === 777 && !TT.SH.SV.camp));
  console.log('camp', hard ? 'hard' : '', 'checks', n, 'bad', bad); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', e.message.slice(0, 500)); process.exit(1); });
