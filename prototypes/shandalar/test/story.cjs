const enter = require('./enter.cjs');
// Plays one story from the first chapter to the end, with every encounter and its special rule: node test/story.cjs ID
const { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'zendikar'; let bad = 0; const A = (n, c, x = '') => { if (!c) bad++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', id, n, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  const ev = (f, a) => pg.evaluate(f, a), x = (n, m = '') => pg.locator(`#shw [data-x="${n}"]${m}`).first().click(), shot = async n => { await pg.waitForTimeout(350); await pg.screenshot({ path: `/tmp/shandalar/shots/${id}-${n}.jpg`, type: 'jpeg', quality: 80 }); };
  const kind = () => ev(() => TT.SH.P?.k), chn = () => ev(() => TT.SH.SV.ch.i);
  // click through whatever is open until the world is back
  const clear = async () => { for (let i = 0; i < 14; i++) { const k = await kind(); if (!k) return; const t = await ev(k => document.querySelector('#shp .bg')?.innerText || '', k); if (/undefined|\[object|NaN/.test(t)) A('text of ' + k, false, t.slice(0, 300)); if (k === 'level') await x('perk'); else if (k === 'bond') await x('bond'); else if (k === 'trial') await x('trialc'); else if (k === 'blesspick') await x('blessdo'); else if (k === 'chapter') await x('chnext'); else if (k === 'result') await x('take'); else if (k === 'boon') await x('boonc'); else if (k === 'town') await x('close'); else await ev(() => TT.SH.close()); } A('panel stays open', false, await kind()); };
  const last = async () => { await x('last'); await pg.waitForTimeout(120); let n = 0; while (await ev(() => TT.SH.P?.k) === 'fate' && n++ < 20) { await pg.click('#shw .zfate [data-x]:not([disabled]) >> nth=0'); await pg.waitForTimeout(80); } while (await ev(() => TT.SH.P?.k) === 'level') await x('perk', ' >> nth=0'); if (n) await x('last'); }; // decisions that are still open come before the last battle
  const epi = async () => { while (await pg.locator('#shw [data-x=epg].p').count()) { await x('epg', '.p'); await pg.waitForTimeout(80); } }; // pages after the last battle
  const end = async w => { await pg.waitForSelector('.game'); await ev(w => TT.E(`G.prompts=[];act(()=>lose(G.players[${w}],'test'))`), w ? 1 : 0); await pg.waitForTimeout(250); await pg.click('[data-x=duelEnd]'); await pg.waitForTimeout(300); if (await pg.locator('#shw [data-x=accept]').count()) await x('accept'); };
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin'); await x('chapter'); A('first chapter', await kind() === 'chapter'); await x('chnext');
  A('saved under its own name', await ev(id => !!localStorage['ctt.sh.world.' + id] && !localStorage['ctt.sh.world'], id));
  // every encounter, every option
  await ev(() => { TT.SH.SV.gold = 5000; TT.SH.SV.food = 500; });
  const n = await ev(() => TT.SH.ST.ev.map(e => e.o ? e.o.length : 0)); let fights = 0;
  for (let k = 0; k < 10; k++) for (let q = 0; q < Math.max(1, n[k]); q++) {
    await ev(([k, q]) => { const S = TT.SH, E = evk(k); delete S.SV.ev[E.id]; S.SV.gold = 5000; S.SV.food = 500; window.__e = E.id; S.evOpen(E); }, [k, q]);
    if (q === 0) await shot('ev' + k); const t = await ev(() => document.querySelector('#shp').innerText); A('text ' + k, !/undefined|NaN/.test(t), t.slice(0, 200));
    if (!n[k]) { await ev(() => TT.SH.close()); await clear(); continue; }
    await x('ev', `[data-q="${q}"]`); A(`encounter ${k}.${q} is used up`, await ev(() => TT.SH.SV.ev[window.__e] === 1));
    if (await pg.locator('.game').count()) { fights++; await end(1); } await clear();
  }
  // every foe: panel, a duel that really starts, deck of 100
  const L = await ev(() => [...TT.SH.FOES, ...TT.SH.LORDS, ...TT.SH.ST.lasts, { id: 'rival0' }, { id: 'rival3' }].map(f => f.id)); let i = 0;
  for (const f of L) { await ev(([f, i]) => (TT.SH.SV.perks = {}, TT.SH.open)({ k: 'meet', id: f, seed: i * 7 + 1 }), [f, i++]); await x('fight'); await pg.waitForSelector('.game'); const s = await ev(() => TT.E('JSON.stringify([G.players.map(p=>p.life),G.players[1].lib.length+G.players[1].hand.length+G.players[1].cmd.length+G.players[1].gy.length])')); if (JSON.parse(s)[1] !== 100) A('deck of ' + f, false, s); if (i % 9 === 1) await pg.waitForTimeout(500); await end(1); if (await kind() !== 'result') A('result', false); await ev(() => { TT.SH.SV.pend = null; }); await clear(); }
  // the chapters, one after the other
  await ev(() => { const S = TT.SH.SV; S.beat = {}; S.ch = { i: 0, n: 0 }; S.riv.at = 999; });
  const G_ = await ev(() => TT.SH.ST.ch.map(c => c.goal));
  for (const [i, g] of G_.entries()) {
    if (await chn() !== i) { if (await chn() > i) continue; A('chapter ' + (i + 1), false, 'is ' + await chn()); break; }
    if (g.won) break;
    if (g.town) { const p = await ev(() => { const s = TT.SH.chSite(); if (TT.SH.P) TT.SH.close(); delete TT.SH.SV.held[s.id]; TT.SH.SV.pos = [s.x + 0.5, s.y + 0.8]; return s.name; }); await pg.waitForTimeout(500); A('town opens the next chapter ' + p, await kind() === 'chapter', await kind()); await shot('ch' + i); await x('chnext'); A('then the town', ['town', 'level'].includes(await kind()), await kind()); }
    if (g.ruin) { await ev(() => TT.SH.enterDun(TT.SH.chSite())); await ev(() => TT.SH.open({ k: 'guard', gi: 0 })); await x('gfight'); await end(1); await x('take'); await clear(); await ev(() => (TT.SH.deepest(), TT.SH.open({ k: 'guard', gi: 'boss' }))); await shot('ruinboss'); await x('gfight'); await end(1); await shot('ruinwin'); await x('take'); if (await ev(() => !!TT.SH.SV.dun)) { await clear(); await pg.locator('nav [data-x=dleave]').click(); await clear(); } }
    if (g.beat) for (let k = 0; k < g.n; k++) { await ev(b => TT.SH.open({ k: 'meet', id: TT.SH.FOES.find(f => f[b]).id, seed: 5 }), g.beat); await x('fight'); await end(1); await x('take'); if (k < g.n - 1) await clear(); }
    if (g.guild) for (let k = 0; k < g.guild; k++) { const f = await ev(() => TT.SH.FOES.find(f => f.guild && !TT.SH.SV.beat[f.id])?.id); if (!f || await chn() !== i) break; if (await ev(() => TT.SH.FOES.filter(f => f.guild && TT.SH.SV.beat[f.id]).length) >= g.guild) break; await ev(f => TT.SH.open({ k: 'meet', id: f, seed: 5 }), f); await x('fight'); await end(1); if (k === 0) await shot('guild'); await x('take'); await clear(); }
    if (g.lord) for (const c of 'WUBRG') { if (await ev(() => Object.keys(TT.SH.SV.lords).length) >= g.lord) break; if (await ev(c => TT.SH.SV.lords[c], c)) continue;
      await ev(c => TT.SH.open({ k: 'castle', s: TT.SH.W0.sites.find(s => s.type === 'castle' && s.c === c).id }), c); await shot('castle' + c); await x('enterd'); await ev(() => TT.SH.open({ k: 'guard', gi: 0 })); await x('gfight'); await end(1); await x('take'); await clear(); await ev(() => (TT.SH.deepest(), TT.SH.open({ k: 'guard', gi: 'boss' }))); if (c === 'W') await shot('throne'); await x('gfight'); await end(1); if (c === 'W') await shot('lordwin'); await x('take'); await clear(); if (await ev(() => !!TT.SH.SV.dun)) { await pg.locator('nav [data-x=dleave]').click(); await clear(); } }
    await clear(); A('chapter ' + (i + 1) + ' done', await chn() > i, JSON.stringify(g));
  }
  A('last chapter', await chn() === G_.length - 1, await chn());
  // a town falls, garrison, special rules
  await ev(() => { const S = TT.SH.SV; S.lords = {}; S.day = 5; S.t = 0.999; TT.SH.grace = 9; }); for (const k of 'dasw') { await clear(); /* a town below the hero opens first */ if (process.env.V) console.log(k, await kind()); await pg.keyboard.down(k); /* on a busy computer one frame can take longer than a short press */ await pg.waitForFunction(() => TT.SH.SV.day === 6, null, { timeout: 1500 }).catch(() => 0); const p = await kind(); await pg.keyboard.up(k); if (process.env.V) console.log('panel', p); if (await ev(() => TT.SH.SV.day) === 6) break; } await clear(); const held = await ev(() => Object.keys(TT.SH.SV.held).length); A('a town falls on day 6', held === 1, held + ' ' + await ev(() => JSON.stringify([TT.SH.SV.day, TT.SH.SV.t, TT.SH.P?.k, !!TT.SH.SV.dun, TT.SH.SV.pos])));
  await ev(() => { const S = TT.SH; S.open({ k: 'held', s: Object.keys(S.SV.held)[0] }); }); await shot('held'); await x('siege'); await end(1); await x('take'); await clear(); A('town is free', await ev(() => !Object.keys(TT.SH.SV.held).length));
  if (id === 'phyrexia') {
    await ev(() => { TT.SH.SV.oil = 0; TT.SH.SV.perks = {}; TT.SH.SV.items = []; TT.SH.SV.bless = []; TT.SH.SV.bless2 = null; TT.SH.open({ k: 'meet', id: 'swarm', seed: 5 }); }); await x('fight'); await pg.waitForSelector('.game'); await ev(() => TT.E('(G.players[0].pm??={}).poison=3')); await end(1); A('poison stays', await ev(() => TT.SH.SV.oil) === 3); await shot('oil'); await x('take'); await clear();
    await ev(() => { TT.SH.SV.perks = {}; TT.SH.open({ k: 'meet', id: 'swarm', seed: 6 }); }); await x('fight'); await pg.waitForSelector('.game'); A('duel begins with it', await ev(() => TT.E('G.players[0].pm.poison')) === 3); await end(0); A('defeat adds one', await ev(() => TT.SH.SV.oil) === 4, await ev(() => TT.SH.SV.oil)); await x('take'); await clear();
    await ev(() => { TT.SH.SV.perks = {}; TT.SH.SV.gold = 500; TT.SH.open({ k: 'town', s: TT.SH.W0.sites.find(s => s.type === 'town').id, tab: 'inn' }); }); await shot('healer'); await x('cure'); A('healer', await ev(() => TT.SH.SV.oil === 0 && TT.SH.SV.gold === 420), await ev(() => JSON.stringify([TT.SH.SV.oil, TT.SH.SV.gold, TT.SH.SV.perks]))); await x('close'); await clear();
  }
  await ev(() => { TT.SH.SV.perks = {}; TT.SH.SV.title = '-'; TT.SH.SV.path = {}; TT.SH.SV.bless = []; TT.SH.SV.bless2 = null; TT.SH.SV.bless2 = null; TT.SH.SV.items = []; TT.SH.SV.relic = null; }); // talents of the story change the life of enemies
  if (id === 'innistrad') for (const [t, w] of [[0.1, 19], [0.4, 15], [0.8, 19]]) { await ev(t => { TT.SH.SV.t = t; TT.SH.open({ k: 'meet', id: 'cathar', seed: 5 }); }, t); A('life at ' + t, (await ev(() => document.querySelector('.vs').innerText)).includes(w + ' life')); await ev(() => TT.SH.close()); await clear(); }
  await ev(() => { const S = TT.SH.SV; S.lords = { W: 1, U: 1, B: 1, R: 1, G: 1 }; TT.SH.open({ k: 'journal' }); }); await shot('journal'); await x('close'); await clear();
  // the end; the save survives a reload between two last duels
  const N = await ev(() => TT.SH.ST.lasts.length); for (let k = 0; k < N; k++) { await ev(() => TT.SH.open({ k: 'final' })); await shot('final' + k); await last(); await pg.waitForSelector('.game'); const w = await ev(() => TT.E('G.players[1].name+" "+G.players[1].life')); if (process.env.V || 1) console.log(id, 'last duel:', w); await end(1); if (k < N - 1) { await x('take'); A('second part follows', await kind() === 'between', await kind()); await shot('between'); await x('close'); await pg.reload(); await enter(pg); await x('cont'); await clear(); A('kept after reload', await ev(() => TT.SH.SV.fin) === 1); } }
  A('the story ends', await ev(() => !!TT.SH.SV.won && TT.SH.P.fin === 1)); await shot('end'); await epi(); await x('take'); await clear(); await ev(() => TT.SH.D.title()); await shot('titleend'); A('other stories are untouched', await ev(() => Object.keys(localStorage).filter(k => /sh\.world/.test(k)).length) === 1);
  await x('pick', '[data-i=shandalar]'); await x('new'); await x('begin'); await x('close'); A('Shandalar without chapters', await ev(() => !TT.SH.SV.ch && !!localStorage['ctt.sh.world']));
  console.log(id, L.length, 'foes', fights, 'encounter duels', bad ? bad + ' FAILED' : 'ALL OK'); await b.close();
})().catch(e => { console.log('ABORT', id, e.message.slice(0, 600)); process.exit(1); });
