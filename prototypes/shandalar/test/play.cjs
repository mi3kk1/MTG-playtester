const enter = require('./enter.cjs');
// Browser check: node test/play.cjs OUT_DIR — walks through every screen, plays a duel by letting the computer win or lose it
const { chromium } = require('./pw.cjs');
const path = require('path'), out = process.argv[2] || '/tmp/shandalar/shots';
require('fs').mkdirSync(out, { recursive: true });
let bad = 0;const A = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const pg = await (await b.newContext({  viewport: { width: 1920, height: 1080 } })).newPage(), er = []; pg.setDefaultTimeout(6000);
  pg.on('pageerror', e => { er.push(e.stack.slice(0, 300)); console.log('PAGE', e.stack.slice(0, 400)); }); pg.on('console', m => m.type() === 'error' && !/net::|Failed to load/.test(m.text()) && console.log('CONSOLE', m.text().slice(0, 300)));
  let imgFail = new Set();pg.on('requestfailed', r => imgFail.add(new URL(r.url()).host + ' ' + r.failure()?.errorText));
  const shot = async n => { await pg.waitForTimeout(500); await pg.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 82 }); };
  const x = (n, more = '') => pg.click(`#shw [data-x="${n}"]${more}`);
  const ev = (f, a) => pg.evaluate(f, a);
  const last = async () => { await x('last'); await pg.waitForTimeout(120); let n = 0; while (await ev(() => TT.SH.P?.k) === 'fate' && n++ < 20) { await pg.click('#shw .zfate [data-x]:not([disabled]) >> nth=0'); await pg.waitForTimeout(80); } while (await ev(() => TT.SH.P?.k) === 'level') await x('perk', ' >> nth=0'); if (n) await x('last'); }; // decisions that are still open come before the last battle
  const lv = async () => { while (await ev(() => ['level', 'vclue', 'bond', 'trial'].includes(TT.SH.P?.k))) await ev(() => TT.SH.P.k) === 'bond' ? await x('bond', ' >> nth=0') : await ev(() => TT.SH.P.k) === 'trial' ? await x('trialc', ' >> nth=0') : await ev(() => TT.SH.P.k) === 'level' ? await x('perk', ' >> nth=0') : await x('close', ' >> nth=0'); }; // a new level, or the clue to a vault
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
  await enter(pg);
  await pg.waitForTimeout(800); await shot('01-title');
  await x('new'); await pg.waitForTimeout(1500); await shot('02-new');
  await pg.fill('#shname', 'Tester'); await x('begin'); await shot('03-intro');
  await x('close'); await pg.waitForTimeout(700); await shot('04-world');
  const p0 = await ev(() => [...TT.SH.SV.pos]);
  await pg.keyboard.down('d'); await pg.waitForTimeout(1200); await pg.keyboard.up('d'); await pg.keyboard.down('s'); await pg.waitForTimeout(800); await pg.keyboard.up('s');
  const p1 = await ev(() => [...TT.SH.SV.pos]); A('walking moves the hero', Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 2, [p0, p1].join(' '));
  const fps = await ev(() => new Promise(r => { let n = 0, t = performance.now(); const f = () => { n++; performance.now() - t > 1000 ? r(n) : requestAnimationFrame(f); }; f(); })); console.log('fps', fps);
  for (const [k, n] of [['town', '05-town'], ['castle', '09-castle'], ['ruin', '10-ruin'], ['shrine', '11-shrine']]) {
    await pg.evaluate(k => { const s = TT.SH.W0.sites.find(s => s.type === k); TT.SH.open({ k, s: s.id, tab: 'market' }); }, k);
    await pg.waitForTimeout(1200); await shot(n);
    if (k === 'town') { await ev(() => { TT.SH.SV.gold = 3000; TT.SH.open(TT.SH.P); }); const c0 = await ev(() => TT.SH.SV.coll.length); await x('buy', ':not([disabled]) >> nth=0'); A('buying adds a card', await ev(() => TT.SH.SV.coll.length) === c0 + 1);
      for (const t of ['inn', 'sell', 'road', 'arena']) { await x('tab', `[data-i=${t}]`); await shot('06-' + t); if (t === 'inn') { await x('quest', ' >> nth=0'); A('quest accepted', await ev(() => TT.SH.SV.quests.length) === 1); } } }
    await x('close', ' >> nth=0');
  }
  await pg.keyboard.press('m'); await ev(() => { for (let i = 0; i < 784; i++) TT.SH.SV.fog[i] = 1; TT.SH.open({ k: 'map' }); }); await shot('12-map'); await pg.keyboard.press('Escape');
  await pg.keyboard.press('c'); await pg.waitForTimeout(1200); await shot('13-deck');
  const L0 = await ev(() => TT.SH.SV.deck.cards.length); await x('drem', ' >> nth=0'); A('card leaves the deck', await ev(() => TT.SH.SV.deck.cards.length) === L0 - 1); A('99 cards are refused', await pg.locator('.deck .bad').count() >= 1);
  await x('fill'); A('fill up makes it legal', (await ev(() => TT.SH.C.check(TT.SH.SV.deck).length)) === 0);
  await x('dleg'); await shot('14-commanders'); await x('deckx');
  await pg.keyboard.press('j'); await shot('15-journal'); await pg.keyboard.press('j');
  // night with creatures around
  await ev(() => { const S = TT.SH; S.SV.t = 0.95; for (const [i, f] of ['goblin', 'dragon', 'knight', 'necro', 'spider', 'aurelia', 'drake', 'rats'].entries()) { const y = S.FOES.find(q => q.id === f); S.mobs.push({ x: S.SV.pos[0] - 8 + i * 2.3, y: S.SV.pos[1] + 4, f: y, look: y.look, dir: null, turn: 99, sp: 1, fast: 1, seed: 1 }); } });
  await shot('16-night'); await ev(() => { TT.SH.SV.t = 0.4; TT.SH.mobs.length = 0; });
  // duel
  await ev(() => TT.SH.open({ k: 'meet', id: 'goblin', seed: 5 })); await pg.waitForTimeout(900); await shot('17-meet');
  await x('fight'); await pg.waitForSelector('.game'); await pg.waitForTimeout(2500); await shot('18-duel');
  A('life of both sides', (await ev(() => TT.E('G.players.map(p=>p.life).join()'))) === '25,15', await ev(() => TT.E('G.players.map(p=>p.life).join()')));
  A('100 cards each', (await ev(() => TT.E('G.players.map(p=>p.lib.length+p.hand.length+p.cmd.length).join()'))) === '100,100');
  // reload in the middle of the duel
  await pg.reload(); await enter(pg); await x('cont'); await pg.waitForSelector('.game'); A('a duel survives a reload', await ev(() => !!TT.SH.SV.duel));
  // win by letting the other side concede
  const end = async w => { await ev(w => TT.E(`G.prompts=[];act(()=>lose(G.players[${w ? 1 : 0}],'test'))`), w); await pg.waitForTimeout(600); };
  await end(1); await shot('19-won'); await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('#shw .pan'); await pg.waitForTimeout(900); await shot('20-reward');
  A('victory counted, quest and gold', await ev(() => TT.SH.SV.wins === 1 && TT.SH.P.win && TT.SH.P.gold > 0));
  await x('take', ' >> nth=0'); await lv(); A('back in the world', await ev(() => !TT.SH.P && !TT.SH.SV.pend), await ev(() => JSON.stringify([TT.SH.P, TT.SH.SV.pend])));
  await ev(() => TT.SH.open({ k: 'meet', id: 'goblin', seed: 6 })); await x('fight'); await pg.waitForSelector('.game'); await end(0); await pg.click('[data-x=duelEnd]'); await shot('21-lost'); A('defeat costs gold', await ev(() => TT.SH.P.gold < 0 && TT.SH.SV.losses === 1)); await x('take');
  // castle, all lords, final
  const fightHere = async (n, w = 1) => { await x('gfight'); await pg.waitForSelector('.game'); if (n) await shot(n); const l = await ev(() => TT.E('G.players.map(p=>p.life).join()')), bf = await ev(() => TT.E('G.players[1].bf.map(c=>c.k).filter(Boolean).join()')); await end(w); await pg.click('[data-x=duelEnd]'); await pg.waitForTimeout(300); if (await pg.locator('#shw [data-x=accept]').count()) await x('accept'); return [l, bf]; };
  for (const c of 'WUBRG') {
    await pg.evaluate(c => TT.SH.open({ k: 'castle', s: TT.SH.W0.sites.find(s => s.type === 'castle' && s.c === c).id }), c); await x('enterd');
    if (c === 'W') { await pg.waitForTimeout(500); await shot('30-castle-inside'); }
    A(c + ' gate is closed', await ev(() => { const S = TT.SH, b = S.W.boss; return !S.W.reach[Math.floor(b.y) * S.WORLD.N + Math.floor(b.x)] && S.W.ter.includes(7); }));
    await ev(() => TT.SH.open({ k: 'guard', gi: 0 })); if (c === 'W') await shot('31-guard'); await fightHere(); await x('take', ' >> nth=0'); await lv();
    A(c + ' key opens the gate', await ev(() => TT.SH.SV.dun.key === 1 && !TT.SH.W.ter.includes(7)));
    await ev(() => (TT.SH.deepest(), TT.SH.open({ k: 'guard', gi: 'boss' }))); if (c === 'W') await shot('32-throne'); const [l, bf] = await fightHere(c === 'W' ? '33-lord' : ''); A(c + ' lord has a relic and less life', bf.length > 3, l + ' ' + bf); if (c === 'W') await shot('22-lord'); await x('take', ' >> nth=0'); await lv(); if (c === 'W') await shot('34-after'); await x('dleave'); await lv(); A(c + ' outside again', await ev(() => !TT.SH.SV.dun && TT.SH.W === TT.SH.W0));
  }
  A('five seals', await ev(() => Object.keys(TT.SH.SV.lords).length) === 5);
  // ruin: three guardians, life carries over
  await ev(() => (TT.SH.SV.perks = {}));   await ev(() => TT.SH.open({ k: 'ruin', s: TT.SH.W0.sites.find(s => s.type === 'ruin').id })); await shot('35-ruin-door'); await x('enterd'); await pg.waitForTimeout(500); await shot('36-ruin-inside');
  await ev(() => TT.SH.open({ k: 'guard', gi: 1 })); await x('gfight'); await pg.waitForSelector('.game'); await ev(() => TT.E('G.players[0].life=11')); await end(1); await pg.click('[data-x=duelEnd]'); await x('take', ' >> nth=0'); await lv();
  A('life carries over', await ev(() => TT.SH.SV.dun.hp) === 11);
  await ev(() => TT.SH.open({ k: 'well' })); await x('well'); A('the well heals', await ev(() => TT.SH.SV.dun.hp) === 23);
  await ev(() => TT.SH.open({ k: 'altar' })); await shot('37-altar'); await x('altar', '[data-i=blood]'); await x('boonc', ' >> nth=0'); A('blood costs 6 life', await ev(() => TT.SH.SV.dun.hp) === 17);
  await pg.reload(); await enter(pg); await x('cont'); await pg.waitForTimeout(400); A('a reload inside a ruin works', await ev(() => !!TT.SH.SV.dun && TT.SH.W !== TT.SH.W0 && TT.SH.mobs.length === 2), await ev(() => TT.SH.mobs.length));
  await ev(() => TT.SH.open({ k: 'guard', gi: 0 })); let q = await fightHere(); A('ruin: life and law', q[0].startsWith('17,') && q[1].length > 3, q.join(' ')); await x('take', ' >> nth=0'); await lv(); await pg.keyboard.press('m'); await shot('38-ruin-map'); await pg.keyboard.press('m');
  // walk to the chest by hand and open it
  await ev(() => { const S = TT.SH, c = S.W.chests[0]; S.SV.pos = [c.x + 0.5, c.y + 0.9]; }); await pg.waitForTimeout(300); A('chest in the ruin', await ev(() => TT.SH.P?.k === 'found')); await shot('39-chest'); await x('close');
  await ev(() => (TT.SH.deepest(), TT.SH.open({ k: 'guard', gi: 'boss' }))); const it0 = await ev(() => TT.SH.SV.items.length); await fightHere(); A('ruin gives an item', await ev(() => TT.SH.SV.items.length) === it0 + 1); await x('take', ' >> nth=0'); await lv(); await x('dleave'); await lv();
  // a defeat inside throws you out
  await ev(() => TT.SH.enterDun(TT.SH.W0.sites.filter(s => s.type === 'ruin')[1])); await ev(() => TT.SH.open({ k: 'guard', gi: 1 })); await fightHere('', 0); A('defeat leads back to a town', await ev(() => !TT.SH.SV.dun && TT.SH.W === TT.SH.W0)); await x('take');
  // roadside encounters
  await ev(() => { TT.SH.SV.gold = 900; TT.SH.SV.food = 90; });
  for (let k = 0; k < 10; k++) { await ev(k => TT.SH.evOpen(evk(k)), k); await pg.waitForTimeout(500); await shot('4' + k + '-event'); await pg.keyboard.press('Escape'); }
  const EVS = [[0, 'roll'], [1, 'buy'], [2, 'share'], [3, 'eyes'], [4, 'jump'], [5, 'wish'], [6, 'say'], [7, 'learn'], [8, 'fix'], [9, 'swap']];
  for (const [k, i] of EVS) { const e0 = await ev(() => JSON.stringify([TT.SH.SV.gold, TT.SH.SV.coll.join(), TT.SH.SV.xp, TT.SH.SV.lv, TT.SH.SV.food, TT.SH.SV.pos])); await ev(k => { TT.SH.P && TT.SH.close(); TT.SH.evOpen(evk(k)); }, k); await x('ev', `[data-i=${i}]:not([disabled]) >> nth=0`); await pg.waitForTimeout(80); if (k === 1) await x('evdone'); const n = await ev(k => TT.SH.SV.ev[evk(k).id], k); A('event ' + i, n === 1 && e0 !== await ev(() => JSON.stringify([TT.SH.SV.gold, TT.SH.SV.coll.join(), TT.SH.SV.xp, TT.SH.SV.lv, TT.SH.SV.food, TT.SH.SV.pos])) || (k === 6 && n === 1)); await ev(() => { while (TT.SH.P && TT.SH.P.k !== 'level') { TT.SH.P.k === 'boon' ? TT.SH.D.boonc({ n: TT.SH.P.cards[0] }) : TT.SH.close(); } }); await lv(); }
  for (const [k, i] of [[2, 'rob'], [3, 'smash'], [4, 'self'], [7, 'spar']]) { await ev(k => { const e = evk(k); delete TT.SH.SV.ev[e.id]; TT.SH.evOpen(e); }, k); await x('ev', `[data-i=${i}]`); await pg.waitForSelector('.game'); if (i === 'self') A('the reflection plays my commander', await ev(() => TT.E('G.players[0].cmd[0].k===G.players[1].cmd[0].k'))); await end(1); await pg.click('[data-x=duelEnd]'); if (i === 'self') await shot('50-self'); await x('take', ' >> nth=0'); await lv(); }
  // the rival, levels, deck slots
  await ev(() => TT.SH.open({ k: 'meet', id: 'rival0', seed: 3 })); await shot('51-rival'); await x('fight'); await pg.waitForSelector('.game'); await end(1); await pg.click('[data-x=duelEnd]'); A('rival moves on', await ev(() => TT.SH.SV.riv.n) === 1); await x('take', ' >> nth=0'); await lv();
  await ev(() => { TT.SH.addXp(900); TT.SH.open({ k: 'menu' }); TT.SH.close(); }); await shot('52-level'); await lv(); A('talents chosen', await ev(() => TT.SH.SV.up === 0 && Object.keys(TT.SH.SV.perks).length > 2), await ev(() => JSON.stringify(TT.SH.SV.perks)));
  while (await ev(() => TT.SH.P?.k) === 'fate') { await pg.click('#shw .zfate [data-x]:not([disabled]) >> nth=0'); await pg.waitForTimeout(60); }
  await pg.keyboard.press('c'); await x('slot', '[data-i="1"]'); await x('drem', ' >> nth=0'); await x('slot', '[data-i="0"]'); A('deck slots are separate', await ev(() => TT.SH.SV.deck.cards.reduce((a, c) => a + c[1], 0)) === 99 && await ev(() => TT.SH.SV.slots[1].cards.reduce((a, c) => a + c[1], 0)) === 98); await shot('53-deck'); await x('deckx');
  await pg.keyboard.press('Escape'); await x('sound'); await shot('54-sound'); await x('sback'); await x('close');
  // arena with four players
  await ev(() => { TT.SH.SV.gold = 500; TT.SH.open({ k: 'town', s: TT.SH.W0.sites.find(s => s.type === 'town').id, tab: 'arena' }); }); await shot('55-arena-tab'); await x('arena'); await pg.waitForSelector('.game'); await pg.waitForTimeout(1500); await shot('24-arena'); A('four players with 40 life', await ev(() => TT.E('G.players.map(p=>p.life).join()')) === '40,40,40,40'); await end(0); await pg.click('[data-x=duelEnd]'); await x('take', ' >> nth=0');
  await ev(() => TT.SH.open({ k: 'final' })); await shot('25-final'); await last(); await pg.waitForSelector('.game'); await end(1); await pg.click('[data-x=duelEnd]'); await shot('26-ending'); while (await pg.locator('#shw [data-x=epg].p').count()) { await x('epg', '.p'); await pg.waitForTimeout(80); } await x('take');
  // back to the playtester: a solo game keeps its own save, record and playmat
  await pg.waitForTimeout(400); await lv(); await pg.keyboard.press('Escape'); await x('title'); await x('exit'); await pg.waitForSelector('.mgrid'); await shot('60-home');
  const K = () => ev(() => [localStorage['ctt.game3'], localStorage['ctt.rec'], JSON.parse(localStorage['ctt.setup'] || '{}').mat].join('|'));
  A('mode leaves the solo save alone', await K() === '||', (await K()).slice(0, 90));
  await ev(() => TT.E('start()')); await pg.waitForSelector('.game'); await pg.waitForTimeout(800); await ev(() => TT.E('H.mHome()')); await pg.waitForSelector('[data-a=resume]'); A('solo game is saved and offered', (await K()).length > 500);
  const solo = await K(); await enter(pg); await x('cont'); await ev(() => TT.SH.open({ k: 'meet', id: 'goblin', seed: 5 })); await x('fight'); await pg.waitForSelector('.game'); await end(1); await pg.click('[data-x=duelEnd]'); await x('take', ' >> nth=0'); await lv(); A('a duel does not touch the solo game', await K() === solo);
  A('no page errors', !er.length, er.join('\n')); console.log('requests failed:', [...imgFail].join(' | '));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK');
})().catch(e => { console.log('ABORT', e.stack.slice(0, 900)); process.exit(1); });
