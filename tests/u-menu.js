// End-to-end check of the main menu: every mode is reachable and comes back, on a desktop and on a phone.
// Uses the normal page (src/out/Commander-Playtester.html), not the test page. Run from src after the build:
//   node ../tests/u-menu.js        (needs Playwright; prints FAIL lines for errors)
const { chromium, devices } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const PAGE = 'file://' + path.resolve('out/Commander-Playtester.html');
let ok = 0, bad = 0;
const A = (n, c, x = '') => (c ? ok++ : (bad++, console.log('FAIL', n, x)));
(async () => {
  const deck = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ctt-')), 'mydeck.txt');
  fs.writeFileSync(deck, 'Commander\n1 Zul Ashur, Lich Lord\n\nDeck\n1 Sol Ring\n1 Dark Ritual\n98 Swamp\n');
  const b = await chromium.launch(), er = [];
  const open = async ctx => {
    const pg = await ctx.newPage();
    pg.on('pageerror', e => er.push(e.message));
    await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await pg.goto(PAGE);
    await pg.waitForSelector('.mt');
    return pg;
  };
  // desktop
  let pg = await open(await b.newContext({ viewport: { width: 1440, height: 900 } }));
  A('menu shows the modes', (await pg.locator('.mt').count()) >= 6);
  await pg.click('[data-a=mDecks]');
  const fc = pg.waitForEvent('filechooser');
  await pg.click('.lbh [data-a=pImp]');
  await (await fc).setFiles(deck);
  await pg.waitForTimeout(500);
  await pg.fill('#plq', 'mydeck');
  await pg.waitForTimeout(400);
  A('imported deck in the library', (await pg.locator('.dt').count()) === 1);
  await pg.click('.dt >> nth=0 >> [data-a=pEd]');
  await pg.click('[data-a=edClose]');
  A('editor returns to the library', (await pg.locator('.lbh').count()) === 1);
  await pg.keyboard.press('Escape');
  A('library returns to the menu', (await pg.locator('.mt').count()) >= 6);
  await pg.click('[data-a=mSim]');
  await pg.selectOption('#simn', '10');
  await pg.click('[data-a=pSimGo]');
  await pg.waitForSelector('[data-a=pSimGo]', { timeout: 120000 });
  A('simulation runs', /of 10 games/.test(await pg.locator('#simr').innerText()));
  await pg.click('[data-a=pSimx]');
  await pg.click('[data-a=mSolo]');
  await pg.click('[data-a=start]');
  await pg.waitForTimeout(1000);
  await pg.click('[data-a=keep]').catch(() => {});
  A('a solo game starts', (await pg.locator('.game').count()) === 1);
  await pg.click('[data-a=more]');
  await pg.click('[data-a=mHome]');
  await pg.click('[data-a=resume]');
  A('Continue resumes the game', (await pg.locator('.game').count()) === 1);
  await pg.click('[data-a=more]');
  await pg.click('[data-a=mHome]');
  await pg.click('[data-a=ontab][data-k=online]');
  A('Play online opens the online page', (await pg.locator('.mtop h1').innerText()) === 'Play online');
  // phone: every page fits the screen width
  pg = await open(await b.newContext({ ...devices['iPhone SE'] }));
  const fits = async n => {
    const [w, v] = await pg.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    A(n + ' fits the phone screen', w <= v + 1, w + ' > ' + v);
  };
  await fits('menu');
  for (const [a, n] of [['mSet', 'settings'], ['mSolo', 'solo page']]) {
    await pg.click(`[data-a=${a}]`);
    await fits(n);
    await pg.click('[data-a=mHome]');
  }
  await pg.click('[data-a=mDecks]');
  await fits('library');
  await pg.click('[data-a=mHome]').catch(() => pg.keyboard.press('Escape'));
  await pg.goto(PAGE);
  await pg.waitForSelector('.mt');
  await pg.click('[data-a=mSolo]');
  await pg.click('[data-a=start]');
  await pg.waitForTimeout(1000);
  await pg.click('[data-a=keep]').catch(() => {});
  await fits('table');
  A('no script errors', !er.length, er.slice(0, 2));
  await b.close();
  console.log('ok', ok, 'failed', bad);
})();
