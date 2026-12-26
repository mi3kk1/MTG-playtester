// Start decks: the same in every new game; the cards of a duel are the cards of the deck window, before and after; the search finds cards in the deck. node test/start.cjs [ID]
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const ids = process.argv[2] ? [process.argv[2]] : ['shandalar', 'zendikar', 'ravnica', 'innistrad', 'phyrexia']; let bad = 0, n = 0; const A = (t, c, x = '') => { n++; if (!c) { bad++; console.log('FAIL', t, x); } };
(async () => {
  const b = await chromium.launch();
  for (const id of ids) for (let st = 0, max = 1; st < max; st += process.env.ALL ? 1 : 4) {
    const decks = [];
    for (let k = 0; k < 2; k++) {
      const pg = await b.newPage(); pg.setDefaultTimeout(6000); pg.on('pageerror', e => A('page error', false, e.message.slice(0, 200))); await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
      const ev = (f, a) => pg.evaluate(f, a); await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.click(`[data-x=pick][data-i=${id}]`); await pg.click('[data-x=new]'); max = await ev(() => TT.SH.ST.starters.length);
      await pg.locator(`[data-x=nst][data-i="${st}"]`).first().click(); await pg.click('[data-x=begin]');
      const list = () => ev(() => { const S = TT.SH; S.SV.up = 0; S.SV.pend = S.SV.trial = S.SV.vnew = null; for (let i = 0; i < 9 && S.P; i++) S.close(); S.open({ k: 'deck' }); const L = [...document.querySelectorAll('#shw .zls .ln')].filter(e => !e.querySelector('b') || +e.querySelector('b').textContent).map(e => e.dataset.n && e.dataset.x === 'drem' ? e.dataset.n : e.querySelector('span').textContent); L.push(S.SV.deck.cmd); return [...new Set(L)].sort(); });
      const a = await list(); decks.push(a.join('|')); A(id + st + ' deck is legal', await ev(() => !TT.SH.C.check(TT.SH.SV.deck).length)); if (k) { await pg.close(); continue; }
      const card = a.find(x => /Kiss of Death/.test(x)) || a[9]; await pg.fill('#shfl', card); A(id + st + ' search finds a card of the deck', (await pg.locator('.zhave').innerText()).includes(card) && await pg.locator(`.zls [data-n="${card.replace(/"/g, '\\"')}"]`).count() === 1, card); if (process.env.SHOT) await pg.screenshot({ path: `/tmp/shandalar/find_${id}_${st}.png` });
      await ev(() => { const S = TT.SH; S.close(); S.SV.perks = {}; S.SV.bless = []; TT.SH.SV.bless2 = null; S.open({ k: 'meet', id: S.FOES[0].id, seed: 5 }); }); await pg.click('[data-x=fight]'); await pg.waitForSelector('.game');
      const d = await ev(() => JSON.parse(TT.E('JSON.stringify([...new Set((p=>[...p.lib,...p.hand,...p.cmd,...p.bf])(G.players[0]).map(c=>c.k).filter(Boolean))].sort())')));
      A(id + st + ' the duel has exactly the cards of the deck window', d.join('|') === a.join('|'), 'only in the duel: ' + d.filter(x => !a.includes(x)) + ' | only in the window: ' + a.filter(x => !d.includes(x)));
      await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(300); await pg.click('[data-x=duelEnd]'); await pg.waitForTimeout(150); const z = await list(); A(id + st + ' the deck is the same after the duel', z.join('|') === a.join('|')); await pg.close();
    }
    A(id + st + ' same deck in every new game', decks[0] === decks[1]);
  }
  console.log('checks', n, bad ? 'FAILED ' + bad : 'ALL OK'); await b.close();
})().catch(e => { console.log('ABORT', e.message.slice(0, 500)); process.exit(1); });
