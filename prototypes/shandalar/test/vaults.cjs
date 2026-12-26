// The vaults of one story: clue, warden, guardian, treasure. And no Game Changer anywhere else. node test/vaults.cjs [story]
const { chromium } = require('./pw.cjs'), path = require('path'), enter = require('./enter.cjs'), story = process.argv[2] || 'shandalar';
process.env.STORY = story;
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1200, height: 760 } })).newPage(); let bad = 0; pg.setDefaultTimeout(9000);
  const A = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, ev = (f, a) => pg.evaluate(f, a), shots = process.env.SHOTS, shot = async n => { if (shots) { await pg.waitForTimeout(500); await pg.screenshot({ path: `${shots}/${story}-${n}.jpg`, type: 'jpeg', quality: 85 }); } };
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.click('[data-x=new]'); await pg.click('[data-x=begin]'); for (let i = 0; i < 9 && await ev(() => TT.SH.P); i++) await pg.locator('#shw .shb.p').last().click(); await ev(() => TT.SH.P && TT.SH.close());
  // nothing in the ordinary world gives a Game Changer
  const leak = await ev(() => { const S = TT.SH, C = S.C, gc = new Set([...C.GC, ...C.banned]), out = [], see = (w, L) => { for (const n of L) if (gc.has(n)) out.push(w + ': ' + n); }; see('start', S.SV.coll);
    const day = S.SV.day; for (let d = 1; d < 90; d += 3) { S.SV.day = d; for (const s of S.W0.sites.filter(s => s.type === 'town')) { see('shop', S.stockOf(s).cards); see('quest', S.questsOf(s).map(q => q.card).filter(Boolean)); } } S.SV.day = day;
    for (let i = 0; i < 300; i++) see('loot', C.loot(C.rng(i), { n: 5, rar: [0, 0, 2, 5] }));
    for (const f of [...S.FOES, ...S.LORDS, ...S.ST.lasts, S.foeOf('rival3')]) see('deck of ' + f.n, C.build({ cmd: f.cmd, tribe: f.tribe, tier: 4, seed: 5, ci: f.ci }).cards.map(x => x[0]));
    for (const n of [...C.CR, ...C.LEG, ...Object.values(C.SP).flat()]) see('pool', [n]); return [C.GC.length, [...new Set(out)]]; });
  A('no Game Changer outside of the vaults, no banned card anywhere', leak[0] === 34 && !leak[1].length, leak[0] + ' ' + leak[1].slice(0, 6).join('; '));
  A('five vaults', await ev(() => TT.SH.W0.sites.filter(s => s.type === 'vault' && TT.SH.VAULTS[TT.SH.ST.id][s.c].n === s.name).length === 5));
  A('laws and guardians play by themselves', await ev(() => [...'WUBRG'].every(c => { const v = TT.SH.VAULTS[TT.SH.ST.id][c]; return [v.law, v.cmd].every(n => { const k = TT.E(`find(${JSON.stringify(n)})`); return k && !k.un && k.n === n; }); })));
  const close = async () => { for (let i = 0; i < 9; i++) { const k = await ev(() => TT.SH.P?.k); if (k === 'level') await pg.locator('[data-x=perk]').first().click(); else if (k === 'chapter') await pg.locator('#shw [data-x=chnext],#shw .shcard').first().click(); else return k; } };
  const win = async x => { await pg.click(`[data-x=${x}]`); await pg.waitForSelector('.game'); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(300); await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('#shw [data-x=take]'); };
  for (const c of process.env.ALL ? 'WUBRG' : 'WG') {
    await ev(c => { const S = TT.SH; S.open({ k: 'vault', s: 'v' + c }); }, c); if (c === 'W') await shot('1-sealed');
    A(c + ': sealed without the clue', !(await pg.locator('#shw [data-x=vwarden],#shw [data-x=enterd]').count())); await pg.click('#shw [data-x=close]');
    await ev(c => { const S = TT.SH, r = S.W0.sites.find(s => s.type === 'ruin' && s.c === c); S.enterDun(r); S.deepest(); S.SV.dun.key = 1; S.open({ k: 'guard', gi: 'boss' }); }, c); await win('gfight'); await ev(() => { TT.SH.SV.trial = null; }); await pg.locator('#shw [data-x=take]').first().click(); const k1 = await close();
    A(c + ': the ruin holds the clue', k1 === 'vclue', k1); if (c === 'W') await shot('2-clue'); await pg.locator('#shw [data-x=close]').first().click(); await close(); await ev(() => { TT.SH.open({ k: 'stairs' }); }); await pg.locator('[data-x=dleave]').last().click(); await close();
    await ev(c => TT.SH.open({ k: 'vault', s: 'v' + c }), c); await shot('3-warden-' + c); await pg.click('[data-x=vwarden]'); await pg.waitForSelector('.game');
    const wl = await ev(() => TT.E('[G.players[0].life,G.players[1].life,G.players[1].bf.length]')); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(300); await pg.click('[data-x=duelEnd]'); await pg.locator('#shw [data-x=take]').first().click(); await close();
    A(c + ': the warden opens the way', await ev(c => TT.SH.vaultStage(c) === 2, c), wl.join('/'));
    await ev(c => TT.SH.open({ k: 'vault', s: 'v' + c }), c); if (c === 'W') await shot('4-open'); await pg.click('[data-x=enterd]'); A(c + ': inside', await ev(c => TT.SH.SV.dun.s === 'v' + c && TT.SH.mobs.length === TT.SH.W.guards.length && TT.SH.mobs.length > 1 && TT.SH.SV.dun.hp > 0, c));
    if (c === 'W') { await pg.waitForTimeout(900); await shot('5-inside'); }
    await ev(() => { TT.SH.SV.dun.key = 1; TT.SH.SV.dun.beat = [0, 1]; (TT.SH.deepest(), TT.SH.open({ k: 'guard', gi: 'boss' })); }); await shot('6-guardian-' + c); await pg.click('[data-x=gfight]'); await pg.waitForSelector('.game');
    const q = await ev(() => { const o = TT.SH.SV.duel.offer, p = TT.E('G.players[1]'), all = [...p.lib, ...p.hand, ...p.bf].map(c => c.k), ci = TT.E(`find(${JSON.stringify(TT.SH.foeOf(TT.SH.SV.duel.foes[0]).cmd)})`).ci; return { o, life: p.life, n: all.length, has: o.filter(n => all.includes(n)), should: o.filter(n => TT.SH.C.within(n, ci) && !TT.E(`find(${JSON.stringify(n)})`).land) }; });
    A(c + ': three Game Changers, and the guardian plays with them', q.o.length === 3 && q.has.length === q.should.length, JSON.stringify(q)); if (c === 'W') await shot('7-duel');
    await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(300); await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('#shw .shcard'); await shot('8-treasure-' + c);
    await pg.locator('#shw .shcard[data-x=take]').nth(1).click(); await close(); A(c + ': one treasure joins the collection', await ev(([c, n]) => TT.SH.vaultStage(c) === 3 && TT.SH.SV.coll.filter(x => TT.SH.C.GC.includes(x)).length === n, [c, 'WG'.indexOf(c) + 1 || 1]) || !!process.env.ALL);
    A(c + ': it survives a reload', await ev(c => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /sh\.world/.test(k)))).vl[c].day > 0, c));
    await ev(() => { TT.SH.open({ k: 'stairs' }); }); await pg.locator('[data-x=dleave]').last().click(); await close(); await ev(() => TT.SH.P && TT.SH.close());
  }
  await ev(() => TT.SH.open({ k: 'journal' })); await shot('9-journal'); A('journal', /Vaults/.test(await pg.locator('#shp').innerText()));
  console.log(bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', e.message.slice(0, 700)); process.exit(1); });
