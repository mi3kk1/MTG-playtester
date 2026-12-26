const enter = require('./enter.cjs');
// The hero really walks through a ruin and a castle with the keys: guard with the key, chests, sealed door, boss, way out. Also loads an old save.
const { chromium } = require('./pw.cjs'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 900, height: 560 } })).newPage(); let bad = 0; pg.setDefaultTimeout(8000);
  const A = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, ev = (f, a) => pg.evaluate(f, a);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 300)));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await pg.click('[data-x=new]'); await pg.click('[data-x=begin]'); await pg.click('[data-x=close]');
  // a journey from the first version has none of the new fields
  await ev(() => { const s = JSON.parse(JSON.stringify(TT.SH.SV)); for (const k of ['xp', 'lv', 'up', 'perks', 'ev', 'duns', 'dun', 'riv', 'slots', 'slot', 'old', 'am']) delete s[k]; s.wins = 6; s.pend = { k: 'result', win: true, d: { foes: ['goblin'], kind: 'ruin' }, next: { foes: ['goblin'] } }; TT.SH.D.title(); TT.SH.D.exit(); localStorage.removeItem('ctt.sh.world'); localStorage.setItem('shd.world', JSON.stringify(s)); }); await enter(pg); await pg.click('[data-x=cont]');
  A('old journey loads', await ev(() => TT.SH.SV.wins === 6 && TT.SH.SV.lv === 1 && !TT.SH.P && !!TT.SH.SV.riv));
  if (process.argv[2] === 'save') { console.log(bad ? 'FAILED' : 'ALL OK'); return b.close(); }
  const go = (what, ms = 30000) => ev(([what, ms]) => new Promise(done => {
    const S = TT.SH, N = S.WORLD.N, t0 = performance.now(); let held = []; const set = L => { for (const k of held) if (!L.includes(k)) dispatchEvent(new KeyboardEvent('keyup', { key: k })); for (const k of L) if (!held.includes(k)) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); held = L; };
    const f = () => {
      if (S.P || performance.now() - t0 > ms) { set([]); return done(S.P ? S.P.k + (S.P.gi != null ? ':' + S.P.gi : '') : 'timeout at ' + S.SV.pos + ' to ' + (window.zz || '')); }
      const w = S.W, [hx, hy] = S.SV.pos, m = typeof what === 'object' ? what : what[0] === 'c' ? { x: w.chests[+what[1]].x + .5, y: w.chests[+what[1]].y + .7 } : what === 'down' ? (e => ({ x: e.x + .5, y: e.y + .7 }))(w.sites.find(q => q.type === 'down')) : what === 'exit' ? (e => ({ x: e.x + .5, y: e.y + .7 }))(w.sites[0]) : S.mobs.find(m => String(m.gi) === what); if (!m) { set([]); return done('gone'); }
      const D = new Int32Array(N * N).fill(-1), Q = [Math.floor(m.y) * N + Math.floor(m.x)]; D[Q[0]] = 0; for (const i of Q) for (const j of [i + 1, i - 1, i + N, i - N]) if (D[j] < 0 && !(w.ter[j] >= 6 || (w.ter[j] >= 1 && w.ter[j] <= 3))) { D[j] = D[i] + 1; Q.push(j); }
      const h = Math.floor(hy) * N + Math.floor(hx); let tx = m.x, ty = m.y; if (D[h] > 0) { const n = [h + 1, h - 1, h + N, h - N].filter(j => D[j] === D[h] - 1)[0]; tx = n % N + .5; ty = Math.floor(n / N) + .5; } else if (D[h] < 0) { set([]); return done('no way'); }
      window.zz = [tx, ty, m.x, m.y].join(); const L = []; if (Math.abs(tx - hx) > .12) L.push(tx > hx ? 'd' : 'a'); if (Math.abs(ty - hy) > .12) L.push(ty > hy ? 's' : 'w'); set(L); requestAnimationFrame(f);
    }; f();
  }), [what, ms]);
  const win = async () => { await pg.click('[data-x=gfight]'); await pg.waitForSelector('.game'); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(400); await pg.click('[data-x=duelEnd]'); await pg.locator('#shw [data-x=take]').first().click(); await ev(() => { TT.SH.SV.trial = null; if (TT.SH.P?.k === 'trial') TT.SH.close(); }); while (await ev(() => TT.SH.P?.k === 'level')) await pg.locator('[data-x=perk]').first().click(); };
  for (const type of [process.argv[2] || 'ruin']) for (const n of [0, 1, 2]) { const w9 = await ev(() => performance.now());
    await ev(([t, n]) => TT.SH.enterDun(TT.SH.W0.sites.filter(s => s.type === t)[n]), [type, n]); await pg.waitForTimeout(200);
    await ev(() => TT.SH.close()); const w0 = await go('down', 3000); if (n === 0) A(type + ': the way down is sealed', w0 === 'no way', w0);
    const seen = []; for (let k = 0; k < 9; k++) { const r = await go('0'); seen.push(r); if (r === 'gone') break; if (r.startsWith('guard')) await win(); else if (r === 'level') await pg.locator('[data-x=perk]').first().click(); else if (/found|well|altar|stairs|vclue|ev|floor/.test(r)) await pg.locator('#shw [data-x=close]').last().click(); else break; }
    A(`${type} ${n}: key`, await ev(() => TT.SH.SV.dun.key === 1), seen.join(' '));
    const s1 = []; for (let k = 0; k < 12; k++) { const r = await go('down'); s1.push(r); if (r === 'down') break; if (r.startsWith('guard')) await win(); else if (r === 'level') await pg.locator('[data-x=perk]').first().click(); else await pg.locator('#shw [data-x=close]').last().click(); }
    if (s1.at(-1) === 'down') await pg.locator('#shw [data-x=dive]').first().click(); A(`${type} ${n}: one floor deeper`, await ev(() => TT.SH.SV.dun.fl === 1), s1.join(' '));
    await ev(() => { const S = TT.SH; S.deepest(); S.SV.dun.key = 1; S.W.ter.forEach((t, i) => { if (t === 7) S.W.ter[i] = 4; }); });
    const s2 = []; for (let k = 0; k < 9; k++) { const r = await go('boss'); s2.push(r); if (r === 'gone') break; if (r.startsWith('guard')) await win(); else if (r === 'level') await pg.locator('[data-x=perk]').first().click(); else if (/found|well|altar|stairs|vclue|ev|floor/.test(r)) await pg.locator('#shw [data-x=close]').last().click(); else break; }
    A(`${type} ${n}: boss`, await ev(() => TT.SH.SV.dun.beat.includes('boss')), s2.join(' '));
    const s3 = []; for (let k = 0; k < 9; k++) { const r = await go('exit'); s3.push(r); if (r === 'stairs') break; if (r.startsWith('guard')) await win(); else if (r === 'level') await pg.locator('[data-x=perk]').first().click(); else if (/found|well|altar|vclue|ev|floor/.test(r)) await pg.locator('#shw [data-x=close]').last().click(); else break; }
    console.log('time', Math.round((await ev(() => performance.now()) - w9) / 1000)); A(`${type} ${n}: way out`, s3.at(-1) === 'stairs', s3.join(' ')); if (s3.at(-1) !== 'stairs') { await ev(() => TT.SH.open({ k: 'stairs' })); } await pg.locator('[data-x=dleave]').last().click(); while (await ev(() => TT.SH.P?.k === 'level')) await pg.locator('[data-x=perk]').first().click();
  }
  console.log(bad ? bad + ' FAILED' : 'ALL OK'); await b.close();
})().catch(e => { console.log('ABORT', e.message.slice(0, 500)); process.exit(1); });
