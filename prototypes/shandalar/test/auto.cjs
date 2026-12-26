const enter = require('./enter.cjs');
// Plays real duels in the page: the hero plays lands and castable cards by double click and presses the main button.
const { chromium } = require('./pw.cjs'), path = require('path');
(async () => {
  const b = await chromium.launch(), W = +process.argv[2] || 1920, H = +process.argv[3] || 1080, pg = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 900, isMobile: W < 900 })).newPage(), er = [];
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  pg.on('pageerror', e => er.push(e.stack.slice(0, 300)));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg);
  const d = '/tmp/shandalar/shots/', sh = n => pg.screenshot({ path: `${d}${n}-${W}.jpg`, type: 'jpeg', quality: 80 });
  await sh('t'); await pg.click('[data-x=new]'); await pg.click('[data-x=begin]'); await pg.click('[data-x=close]');
  // a creature really walks up to the hero
  await pg.evaluate(() => { const S = TT.SH, w = S.W, r = []; for (let y = 5; y < 107; y++) for (let x = 5; x < 107; x++) if ([-3,-2,-1,0,1,2,3].every(k => [-1,0,1].every(j => w.ter[(y + j) * 112 + x + k] === 0)) && S.W0.sites.every(s => Math.hypot(s.x - x, s.y - y) > 7)) r.push([x + .5, y + .5]); S.SV.pos = r[r.length >> 1]; const f = S.FOES.find(f => f.id === 'elf'); S.mobs.push({ x: S.SV.pos[0] + 3, y: S.SV.pos[1], f, look: f.look, dir: null, turn: 0, sp: 1, fast: 3.4, seed: 7 }); });
  await pg.waitForTimeout(600); await sh('w');
  await pg.waitForSelector('[data-x=fight]', { timeout: 9000 }); console.log('met', await pg.evaluate(() => TT.SH.P.id));
  await pg.click('[data-x=fight]'); await pg.waitForSelector('.game');
  // leave to the title and come back
  await pg.evaluate(() => TT.E('H.mHome()')); await enter(pg); await pg.click('[data-x=cont]'); await pg.waitForSelector('.game'); console.log('paused and resumed');
  await pg.evaluate(() => TT.E('S.tmom=0'));
  const t0 = Date.now(); let n = 0, played = 0, mid = 0;
  while (Date.now() - t0 < 60000) {
    const s = await pg.evaluate(() => TT.E(`(()=>{if(G.over)return'over';if(G.mine&&G.active===0&&!G.prompts.length&&!U.mode&&!G.stack.length&&!U.dlg){for(const i of [...ME().hand,...ME().cmd])if(quick(i.id))return 'q'}const t=[...document.querySelectorAll('.game .ok,.game .c[data-a=sel].ok')];if(U.mode&&t.length){t[0].click();return 't'}const b=document.querySelector('.mb:not([disabled])')||document.querySelector('.act .b:not([disabled]),.dlg .b:not([disabled]),.det .b:not([disabled])');if(b){b.click();return 'm'}return '-'})()`)).catch(e => 'x' + e.message.slice(0, 80));
    if (s === 'over') break; if (s === 'q') played++; n++; await pg.waitForTimeout(25);
    if (!mid && played > 9) { mid = 1; await sh('d'); }
  }
  const st = await pg.evaluate(() => TT.E('({round:G.round,over:G.over,life:G.players.map(p=>p.life),bf:G.players.map(p=>p.bf.length),mode:U.mode&&U.mode.k,pr:G.prompts[0]?.t,wait:U.wait})')); console.log(n, 'steps', played, 'cards', JSON.stringify(st));
  if (st.over) { await pg.click('[data-x=duelEnd]'); await pg.waitForSelector('.pan'); await sh('r'); console.log('panel', await pg.evaluate(() => TT.SH.P.k + ' win=' + TT.SH.P.win)); }
  console.log('errors', er.length, er[0] || ''); await b.close();
})().catch(e => { console.log('ABORT', e.message.slice(0, 400)); process.exit(1); });
