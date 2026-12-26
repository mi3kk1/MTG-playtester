// The tempo "Flowing" in solo play: shown spells and news go on by themselves, a spell asks once, the main button always
// goes on, time stands still while you look at a card, and fights between others don't ask.
// Usage: cd src && node ../tests/u-flow.js   (after a build)
let chromium;
for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright'])
  try {
    ({ chromium } = require(m));
    break;
  } catch {}
const { existsSync } = require('fs'),
  path = require('path'),
  CHROME = '/usr/bin/google-chrome';
let ok = 0,
  bad = 0;
const A = (n, c, x = '') => (c ? ok++ : (bad++, console.log('FAIL', n, x)));
// seats: You, Ben, Cal; three Islands and what the case needs
const START = ({ hand = [], bf = [], run, stops = '{}', tmom = 2 }) =>
  TT.E(`(()=>{newGame(['You','Ben','Cal'].map((name,j)=>({name,ai:!!j,deck:parseDeck(preList(['shil','rith','shil'][j]))})),{lvl:1,stop:'smart',start:'me'});
   U=U0();undo=[];G.prompts=[];G.stack=[];G.tr=[];S.tempo='f';S.tmom=${tmom};S.fullPriority=false;S.tstop7=${stops};
   for(const q of G.players){q.bf=[];q.hand=[];q.tr=[]}for(let k=0;k<3;k++)TT.put('Island','bf',0);for(let k=0;k<6;k++)TT.put('Swamp','bf',1);
   for(const n of ${JSON.stringify(hand)})TT.put(n,'hand',0);for(const [n,s] of ${JSON.stringify(bf)})TT.put(n,'bf',s);
   for(const p of G.players)for(const i of p.bf)i.sick=0;
   G.turns=3;G.round=2;G.active=1;G.mine=0;G.step='precombatMain';G.tasks=[{t:'end',p:1}];${run};go()})()`);
const CAST = n => `TT.put('${n}','hand',1);cast(G.players[1],G.players[1].hand.at(-1))`;
const HIT = def => `declare(G.players[1],G.players[1].bf.filter(i=>card(i).cr).map(i=>({id:i.id,def:${def}})))`;
(async () => {
  const b = await chromium.launch(existsSync(CHROME) ? { executablePath: CHROME } : {});
  const open = async o => {
    const p = await b.newPage({ reducedMotion: 'reduce', ...o });
    p.errors = [];
    p.on('pageerror', e => p.errors.push(String(e).slice(0, 200)));
    p.setDefaultTimeout(8000);
    await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await p.goto('file://' + path.resolve('out/test.html'));
    await p.waitForSelector('.seat', { timeout: 60000 });
    p.E = s => p.evaluate(s => TT.E(s), s);
    p.till = s => p.waitForFunction(s => TT.E(s), s).then(() => true, () => false);
    p.btn = async () => [await p.locator('.mb').innerText(), ...(await p.locator('.act .alt .b').allInnerTexts())].join('|');
    return p;
  };
  await Promise.all(
    [['desktop', { viewport: { width: 1920, height: 945 } }], ['phone', { viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }]].map(async ([d, o]) => {
      const p = await open(o);
      A(d + ': the start page offers it as default', (await p.E('S.tempo')) === 'f');
      // settings saved by an older version: the old default moves to "Flowing" once, any other choice stays
      const saved = async (v, tempo) => {
        await p.evaluate(s => localStorage.setItem('ctt.setup', s), JSON.stringify({ v, tempo }));
        await p.reload();
        await p.waitForSelector('.seat', { timeout: 60000 });
        return p.E('S.tempo');
      };
      A(d + ': "On click" from version 24.15 becomes "Flowing"', (await saved(4, 'k')) === 'f');
      A(d + ': another saved tempo stays', (await saved(4, '2000')) === '2000');
      A(d + ': "On click" chosen since then stays', (await saved(await p.E('S.v'), 'k')) === 'k');
      await p.evaluate(() => localStorage.clear());
      await p.reload();
      await p.waitForSelector('.seat', { timeout: 60000 });
      // a board wipe and a counterspell in hand
      await p.evaluate(START, { hand: ['Counterspell'], bf: [['Grizzly Bears', 0]], run: CAST('Damnation') });
      A(d + ': asked at once', (await p.E('U.wait')) === 'stack', await p.E('U.wait'));
      A(d + ': buttons', (await p.btn()) === 'Continue|Skip turn', await p.btn());
      await p.click('.hand .c.ok');
      await p.waitForTimeout(2800);
      A(d + ': time stands still while a card is open', (await p.E("U.wait==='stack'&&G.stack.length===1")) === true);
      await p.click('#pop .b.p');
      A(d + ': the answer counters it', await p.till("!G.stack.length&&G.players[1].gy.some(i=>card(i).n==='Damnation')"));
      A(d + ': the creature lives', await p.E("G.players[0].bf.some(i=>card(i).cr)"));
      // without an answer from you it goes on by itself, and Continue is the shortcut
      await p.evaluate(START, { hand: ['Counterspell'], bf: [['Grizzly Bears', 0]], run: CAST('Damnation') });
      A(d + ': goes on by itself', await p.till("!G.players[0].bf.some(i=>card(i).cr)"));
      await p.evaluate(START, { hand: ['Counterspell'], bf: [['Grizzly Bears', 0]], tmom: 0, run: CAST('Damnation') });
      await p.waitForTimeout(1500);
      A(d + ': Moment! off waits for you', (await p.E('U.wait')) === 'stack');
      await p.click('.mb');
      A(d + ': one click lets it happen', await p.till("!G.players[0].bf.some(i=>card(i).cr)"));
      // fights: between others never, against you yes, at an own stop always
      const abil = [['Mogg Fanatic', 0], ['Hill Giant', 1]];
      const seen = "window.__w=new Set();TT.E('render=(r=>()=>{r();if(U.wait)__w.add(U.wait+(G.cb?1:0))})(render)')";
      await p.evaluate(seen);
      await p.evaluate(START, { bf: abil, run: HIT(2) });
      A(d + ': a fight between others runs through', await p.till("G.players[2].life<40&&!G.cb"));
      A(d + ': and never asks', !(await p.evaluate("__w.has('stop1')")));
      await p.evaluate(START, { bf: abil, run: HIT(0) });
      A(d + ': an attack on you asks', await p.till("U.wait==='stop'"));
      A(d + ': with the same buttons', (await p.btn()) === 'Continue|Skip turn', await p.btn());
      await p.click('[data-a=fast]');
      A(d + ': Skip turn still asks for blocks', await p.till("G.prompts[0]?.t==='block'"));
      await p.evaluate(START, { bf: abil, stops: '{1:[4],2:[4]}', run: 'G.stops={0:{1:16,2:16}};' + HIT(2) });
      A(d + ': your own stop holds', await p.till("U.wait==='stop'&&!!G.cb"));
      // first strike, double strike and normal damage: two steps, each with its own arrows and long enough to see
      await p.evaluate("window.__s=[];window.__l=new Set();TT.E('render=(r=>()=>{r();if(G.cb)__s.push([performance.now(),G.step,[...new Set(AR.A.filter(x=>x.b.pl!=null).map(x=>card(byId(x.a.id)).n))].sort().join(),G.players[2].life]);if(U.strike)__l.add(AR.A.map(x=>x.l).sort().join())})(render)')");
      await p.evaluate(START, { bf: [['White Knight', 1], ['Hill Giant', 1], ['Fencing Ace', 1]], run: HIT(2) });
      A(d + ': combat with first strike ends', await p.till('G.players[2].life===33&&!G.cb'), await p.E('G.players[2].life'));
      const S = (await p.evaluate('__s')).filter((x, k, L) => !k || x.slice(1).join() !== L[k - 1].slice(1).join()),
        a = S.findIndex(x => x[1] === 'firstStrikeDamage'),
        T = S.map(x => x.slice(1).join(' '));
      A(d + ': first strikers alone', S[a]?.[2] === 'Fencing Ace,White Knight' && S[a][3] === 37, T.join(' | '));
      A(d + ': then the others and double strikers', S[a + 1]?.[2] === 'Fencing Ace,Hill Giant' && S[a + 1][3] === 37, T.join(' | '));
      const W = await p.evaluate('[...__l]');
      A(d + ': double strike is named in both steps', W.includes('double strike, hit 1,first strike') && W.includes('double strike, hit 2,regular damage'), W.join(' | '));
      A(d + ': the first step stays on show', S[a + 1]?.[0] - S[a]?.[0] > 1500);
      A(d + ': the arrows of the first step do not come back', S.slice(a + 1).every(x => !x[2].includes('White Knight')), T.join(' | '));
      A(d + ': no script errors', !p.errors.length, p.errors.join(' | '));
    })
  );
  await b.close();
  console.log('ok', ok, 'failed', bad);
  process.exit(bad ? 1 : 0);
})();
