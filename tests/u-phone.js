// Plays whole turns by touch on the phone layouts (src/ui-phone.js): upright, turned, and turning the phone in between.
// After every step the main button is on screen and free to tap, nothing leaves the window and no script error occurred.
// Usage: cd src && node ../tests/u-phone.js [seconds per window]   (after a build)
let chromium;
for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright'])
  try {
    ({ chromium } = require(m));
    break;
  } catch {}
const { existsSync } = require('fs');
const path = require('path');
const SECONDS = +process.argv[2] || 25,
  WINDOWS = [[390, 700], [844, 350], [360, 640]],
  CHROME = '/usr/bin/google-chrome';
let ok = 0,
  bad = 0;
const check = (name, value, extra = '') => {
  if (value) ok++;
  else {
    bad++;
    if (bad < 25) console.log('FAIL', name, extra);
  }
};
// what is wrong with the picture right now, as a list of words
const LOOK = () => {
  const R = [],
    W = innerWidth,
    H = innerHeight,
    vis = e => e && e.checkVisibility() && e.getBoundingClientRect().width > 0;
  for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().endTime < 1e9) a.finish(); // cards still flying
  if (!document.querySelector('.game.fon')) return ['no phone layout'];
  const m = document.querySelector('.mb'),
    r = m?.getBoundingClientRect();
  if (!vis(m)) R.push('no main button');
  else if (!document.querySelector('.pbk,.dlg,.full')) {
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!m.contains(e)) R.push('main button covered by ' + (e?.className || e?.tagName));
  }
  for (const e of document.querySelectorAll('.game.fon :is(button,.det,.pln,.c),.psh,.pbs')) {
    if (!vis(e) || e.closest('.long,.psa')) continue;
    const b = e.getBoundingClientRect();
    if (b.left < -2 || b.top < -2 || b.right > W + 2 || b.bottom > H + 2) R.push('outside: ' + e.className);
  }
  for (const e of document.querySelectorAll('.game.fon .act .b'))
    if (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) R.push('cut button: ' + e.textContent);
  for (const s of ['.det:not(.long)', '.hand', '.fc.own', '.foe.on .fc', '.pst'])
    for (const e of document.querySelectorAll('.game.fon ' + s))
      if (vis(e) && getComputedStyle(e).visibility !== 'hidden' && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2)) R.push('cut: ' + s);
  if (document.documentElement.scrollWidth > W + 1) R.push('page too wide');
  return R.slice(0, 4);
};
// one sensible tap: [what, selector]
const NEXT = () => {
  const q = s => [...document.querySelectorAll(s)].filter(e => e.checkVisibility() && !e.disabled),
    any = L => L[Math.floor(Math.random() * L.length)],
    mark = (e, w) => {
      for (const x of document.querySelectorAll('[data-tap]')) delete x.dataset.tap;
      if (!e) return null;
      e.dataset.tap = 1;
      return w;
    };
  if (document.querySelector('.psc')) return mark(q('.psa .b.p')[0] || q('.psc .pcl')[0], 'sheet');
  if (document.querySelector('.dlg')) {
    const c = q('.dlg .c.ok:not(.pkd)');
    if (c.length && Math.random() < 0.6) return mark(c[0], 'dialog card');
    return mark(q('.dlg .b.p')[0] || q('.dlg .b')[0], 'dialog button');
  }
  const main = q('.mb')[0],
    opts = q('.det :is(.opt,.rps,.row) .b,.det>.b'),
    // a question may lie over the boards: only what is in sight can be tapped
    free = e => {
      const r = e.getBoundingClientRect(),
        t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return e.contains(t);
    },
    mode = TT.U.mode?.k,
    prompt = TT.G.prompts[0]?.t;
  if (mode === 'atk' && main?.dataset.a !== 'atkgo') return mark(q('[data-a=atkall]')[0], 'attack all');
  if ((mode || prompt) && prompt !== 'mull') {
    const c = q('.game .c.ok:not(.pkd)');
    if (opts.length && (!main || Math.random() < 0.7)) return mark(any(opts), 'option');
    if (c.length && (!main || Math.random() < 0.5)) return mark(any(c), 'card on the table');
  } else if (Math.random() < 0.75) {
    const c = q('.hand .c.ok');
    if (c.length) return mark(any(c), 'hand card');
    const a = q('[data-a=atk]')[0];
    if (a) return mark(a, 'attack');
  } else if (Math.random() < 0.3) return mark(any(q('.game .c,.game .pib,.game .pch,.tabs button,.foe .hd').filter(free)), 'look around');
  return mark(main || q('.act .b')[0], 'main button');
};
(async () => {
  const b = await chromium.launch(existsSync(CHROME) ? { executablePath: CHROME } : {});
  await Promise.all(
    WINDOWS.map(async ([w, h], k) => {
      const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }),
        errors = [];
      p.on('pageerror', e => errors.push(String(e).slice(0, 200)));
      p.on('console', m => m.type() === 'error' && !/ERR_|load resource/.test(m.text()) && errors.push(m.text().slice(0, 200)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
      await p.goto('file://' + path.resolve('out/test.html'));
      await p.waitForSelector('.seat', { timeout: 60000 });
      await p.evaluate(
        k =>
          TT.E(`(()=>{const mk=['You','Ben','Cal','Dee'].map((n,j)=>({name:n,ai:j!==0,deck:parseDeck(preList(Object.keys(PRE)[(j+${k})%Object.keys(PRE).length]))}));
            S.tempo='0';newGame(mk,{lvl:1,stop:'smart',start:'me'});U=U0();U.view='game';undo=[];go()})()`),
        k
      );
      // the design is chosen in the menu, during the game too; legacy brings the old layout back
      for (const [v, want] of [['legacy', ''], ['duel', 'one'], ['all', 'all'], ['auto', w < h ? 'one' : 'all']]) {
        await p.evaluate("TT.U.more=1;TT.E('render()')");
        await p.selectOption('#pview', v);
        const got = await p.evaluate("[...document.querySelector('.game').classList].filter(c=>c==='one'||c==='all').join()");
        check(`${w}x${h}: design ${v}`, got === want, got);
      }
      const until = Date.now() + SECONDS * 1000,
        done = {};
      let n = 0,
        size = [w, h];
      while (Date.now() < until && !(await p.evaluate('!!TT.G.over'))) {
        if (++n % 40 === 0) {
          size = size.reverse(); // turn the phone
          await p.setViewportSize({ width: size[0], height: size[1] });
          await p.waitForTimeout(250);
        }
        // every new design gets its share of the game
        if (n % 25 === 0) await p.evaluate(v => TT.E(`S.pview='${v}';render()`), ['auto', 'duel', 'all'][(n / 25) % 3]);
        const L = await p.evaluate(LOOK),
          at = `${size.join('x')} ${await p.evaluate("TT.E('S.pview')")} step ${n}`;
        check(at, !L.length, L.join(' | ') + ' ' + (await p.evaluate('JSON.stringify([TT.U.wait,TT.U.mode?.k,TT.G.prompts[0]?.t,TT.G.step])')));
        if (L.length && process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${size.join('x')}-${n}.png` });
        const what = await p.evaluate(NEXT);
        if (what) {
          done[what] = (done[what] || 0) + 1;
          await p.tap('[data-tap]', { timeout: 6000 }).catch(e => check(at + ': tap ' + what, /detached|not attached/.test(e.message), (e.message.match(/<[^\n]*intercepts[^\n]*/) || [e.message.slice(0, 300)])[0]));
        }
        await p.waitForTimeout(400 * (what === 'hand card' || what === 'card on the table')); // two quick taps on a card play it
        // close what looking around opened
        await p.evaluate(`if(document.querySelector('.pbk:not(:has(~.psc))')||document.querySelector('.dlg [data-a=dclose]')&&!TT.U.dlg?.fx&&!TT.U.dlg?.sv){Object.assign(TT.U,{pbd:null,tstops:false,tlog:false,tpin:null,more:0,pl:null,dlg:null});TT.E('render()')}`);
      }
      const t = await p.evaluate('TT.G.round');
      check(`${w}x${h}: no script errors`, !errors.length, errors.slice(0, 3).join(' | '));
      check(`${w}x${h}: the game went on`, t >= 2, 'round ' + t);
      console.log(`${w}x${h}: ${n} steps, round ${t},`, JSON.stringify(done));
    })
  );
  await b.close();
  console.log('ok', ok, 'failed', bad);
  process.exit(bad ? 1 : 0);
})();
