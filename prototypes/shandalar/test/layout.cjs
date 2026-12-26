// Long German labels and small screens. Run after node build.mjs.
const { chromium } = require('./pw.cjs');
const enter = require('./enter.cjs');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ locale: 'de-DE', hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => /^(file|blob):/.test(r.request().url()) ? r.continue() : r.abort());
    await page.goto('file://' + path.resolve(__dirname, '../dist/test.html'));
    await enter(page);
    await page.evaluate(() => document.fonts.ready);
    async function check(screen, width, height) {
      await page.setViewportSize({ width, height });
      const issues = await page.evaluate(() => {
        const out = [], rect = selector => document.querySelector(selector)?.getBoundingClientRect();
        const title = rect('.shttl h1'), footer = rect('.shttl footer'), actions = rect('.shttl .zlow');
        if (title && (title.top < 0 || footer.top < actions.bottom)) out.push('title or footer clipped');
        const hero = rect('#shh .zwho'), mini = rect('#shh .mm');
        if (hero && hero.right > mini.left) out.push('minimap covers resources');
        const face = rect('#shf');
        if (face && face.width !== face.height) out.push('portrait stretched');
        for (const el of document.querySelectorAll('#shw .newg .sg button,#shh nav button,#shw .tabs2 button,#shw .town')) {
          if (el.scrollWidth > el.clientWidth + 2) out.push('overflow ' + el.innerText.slice(0, 24));
        }
        return out;
      });
      errors.push(...issues.map(x => screen + ' ' + width + ' ' + x));
    }
    await page.evaluate(() => TT.SH.D.pick({ i: 'ravnica' }));
    await check('title', 844, 390);
    await check('title', 1024, 600);
    await page.evaluate(() => TT.SH.D.new());
    await check('new', 320, 568);
    await page.evaluate(() => {
      const s = TT.SH;
      s.D.begin();
      s.open({ k: 'town', s: s.SV.home, tab: 'market' });
    });
    await check('town', 320, 568);
    await check('town', 390, 844);
    assert.deepEqual(errors, []);
    console.log('German title, options, HUD and town fit');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
