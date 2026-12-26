// The places of every part of the world: each scene, each option, all kinds of luck, with and without the knowledge it asks for. node test/lore.cjs ID
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'zendikar'; let bad = 0, n = 0; const A = (t, c, x = '') => { n++; if (!c) { bad++; console.log('FAIL', id, t, x); } };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (/^(file|blob):/.test(r.request().url()) ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  const ev = (f, a) => pg.evaluate(f, a), x = (k, m = '') => pg.locator(`#shw [data-x="${k}"]${m}`).first().click();
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin');
  await ev(() => { TT.SH.SV.up = 0; for (let i = 0; i < 9 && TT.SH.P; i++) TT.SH.close(); TT.SH.grace = 1e9; });
  const L = await ev(() => { const S = TT.SH; return { areas: S.W0.areas, marks: S.W0.marks.length, opts: S.LORE[S.ST.id].map(q => q[1].o.map(o => o.know ?? null)), art: S.LORE[S.ST.id].map(q => !!q[1].s), who: S.LORE[S.ST.id].flatMap(q => JSON.stringify(q[1]).match(/"fight":"\w+"/g) || []).map(t => t.slice(9, -1)).filter(w => w !== 'army' && !S.FOES.some(f => f.id === w)) }; });
  A('a place for every part of the world', L.areas.length === L.marks && L.opts.length === L.marks, JSON.stringify(L.areas)); A('opponents exist', !L.who.length, L.who.join()); A('every world asks for knowledge', L.opts.flat().filter(k => k != null).length >= 2);
  const text = async t => { const s = await ev(() => document.querySelector('#shp')?.innerText || ''); A('text ' + t, !/undefined|NaN|\[object|null/.test(s), s.slice(0, 300)); };
  for (let a = 0; a < L.opts.length; a++) for (let q = 0; q < L.opts[a].length; q++) for (const luck of [0, 1, 2]) {
    const know = L.opts[a][q]; if (know != null && luck === 1) continue; const locked = know != null && luck === 0;
    await ev(([a, know, luck, locked]) => { const S = TT.SH; S.SV.pend = null; S.SV.up = 0; for (let i = 0; i < 9 && S.P; i++) S.close(); Object.assign(S.SV, { gold: 2000, food: 200, up: 0, life: 25, seed: S.SV.seed, bless: [], bless2: null, xp: 0, loreEnd: 1 }); S.SV.ev = { ['x' + luck]: 1 }; if (know != null && !locked) S.SV.ev['l' + know] = 1; const m = S.W0.marks[a]; S.evOpen({ x: m.x, y: m.y, c: m.c, id: 'l' + a, k: S.LOREAT + a }); S.P.n = luck; }, [a, know, luck, locked]);
    await text(L.areas[a]); const B = pg.locator(`#shw [data-x=ev][data-q="${q}"]`).first(), off = await B.isDisabled();
    A(`${L.areas[a]} ${q} ${locked ? 'locked' : 'open'}`, off === locked); if (off) continue;
    const s0 = await ev(() => { const S = TT.SH.SV; return JSON.stringify([S.gold, S.food, S.xp, S.lv, S.life, S.hs, S.coll.length, S.bless, S.pos, Object.keys(S.fog).length]); }); await B.click(); await pg.waitForTimeout(20);
    A(`${L.areas[a]} ${q} is over`, await ev(a => TT.SH.SV.ev['l' + a] === 1, a)); const duel = await pg.locator('.game').count(), s1 = await ev(() => { const S = TT.SH.SV; return JSON.stringify([S.gold, S.food, S.xp, S.lv, S.life, S.hs, S.coll.length, S.bless, S.pos, Object.keys(S.fog).length]); });
    A(`${L.areas[a]} ${q} does something`, duel || s0 !== s1 || await ev(() => !!TT.SH.P)); await text(L.areas[a] + ' after');
    if (duel) { await ev(() => TT.E(`G.prompts=[];act(()=>{for(const p of G.players.slice(1))lose(p,'test')})`)); await pg.waitForTimeout(120); await pg.click('[data-x=duelEnd]'); await text('result'); await ev(() => (TT.SH.SV.pend = null)); }
  }
  // walking: the name of the land appears, the journal knows it, all places heard ends the long way round
  await ev(() => { const S = TT.SH; S.SV.pend = null; S.SV.trial = S.SV.bless2 = null; S.SV.up = 0; for (let i = 0; i < 9 && S.P; i++) S.close(); S.SV.ev = {}; S.SV.been = {}; S.SV.loreEnd = 0; const at = S.areaAt(...S.SV.pos), m = S.W0.marks.find(q => q.a !== at && S.areaAt(q.x + 3.5, q.y + 0.7) === q.a); S.SV.pos = [m.x + 3.5, m.y + 0.7]; }); await pg.waitForFunction(() => Object.keys(TT.SH.SV.been).length, 0, { timeout: 8000 }).catch(() => {});
  A('the land greets', (await ev(() => Object.keys(TT.SH.SV.been).length)) > 0); await ev(() => { TT.SH.SV.up = 0; TT.SH.close(); TT.SH.open({ k: 'journal' }); }); await text('journal'); A('journal', (await pg.locator('#shp').innerText()).includes('The land'));
  await ev(() => { const S = TT.SH; S.close(); for (const m of S.W0.marks) S.SV.ev['l' + m.a] = 1; }); await pg.waitForTimeout(500); A('all places heard', await ev(() => TT.SH.SV.loreEnd === 1 && TT.SH.P?.k === 'boon'), await ev(() => JSON.stringify(TT.SH.P)));
  console.log(id, 'checks', n, 'bad', bad); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', id, e.message.slice(0, 400)); process.exit(1); });
