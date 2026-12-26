// The events of the world of one story: how they begin, move, change, end, every option with both ends of luck. node test/haps.cjs ID [a|b] [folder for pictures]
process.env.HAPS = 1; const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'shandalar', part = process.argv[3] || 'ab', out = process.argv[4]; // part a: the first half of the events, b: the rest and everything that is not about one of them
let bad = 0, n = 0, fights = 0; const A = (t, c, x = '') => { n++; if (!c) bad++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', id, t, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 500)));
  const ev = (f, a) => pg.evaluate(f, a), x = (n, m = '') => pg.locator(`#shw [data-x="${n}"]${m}`).first().click(), wait = t => pg.waitForTimeout(t);
  const start = async () => { await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); };
  await start(); await x('new'); await x('begin');
  const clear = () => ev(() => { const S = TT.SH; S.SV.up = 0; S.SV.pend = null; for (let i = 0; i < 9 && S.P; i++) { S.SV.trial = S.SV.bless2 = null; S.close(); } S.grace = 1e9; S.mobs.length = 0; S.SV.haps = []; S.SV.hapat = 1e9; S.SV.xp = 0; S.SV.riv.at = S.SV.pwat = 999; });
  const reset = () => ev(() => { const S = TT.SH; Object.assign(S.SV, { gold: 3000, food: 300, life: 25, up: 0, pend: null, debt: null, bless: [], bless2: null, oil: S.ST.oil ? 3 : 0, held: {}, fog: {}, wins: 9, xp: 0, day: 5, t: 0.4, items: [] }); S.SV.beat = Object.fromEntries(S.FOES.filter(f => f.guild).slice(0, 6).map(f => [f.id, 1])); for (const c of ['Shock', 'Opt', 'Serra Angel', 'Counterspell']) if (!S.SV.coll.includes(c)) S.SV.coll.push(c); });
  const text = async t => { const s = await ev(() => (document.querySelector('#shp')?.innerText || '') + (document.querySelector('#shh')?.innerText || '') + (document.querySelector('#sht')?.innerText || '')); A('text ' + t, !/undefined|NaN|\[object|null|%\d/.test(s), s.slice(0, 300)); return s; };
  const snap = () => ev(() => { const S = TT.SH.SV; return JSON.stringify([S.gold, S.food, S.xp, S.lv, S.life, S.hs, S.coll, S.items, S.bless, S.clue, S.oil, S.rep, S.fog]); });
  const win = async w => { await ev(w => TT.E(w ? `G.prompts=[];act(()=>{for(const p of G.players.slice(1))lose(p,'test')})` : `G.prompts=[];act(()=>lose(G.players[0],'test'))`), w); await wait(150); await pg.click('[data-x=duelEnd]'); fights++; };
  const L = await ev(() => TT.SH.HAPS[TT.SH.ST.id].map(H => ({ n: H.n, kind: H.kind, o: (H.o || []).length, late: H.late?.o.length || 0, amb: H.amb?.length || 0 })));
  A('nine, all of different names', L.length === 9 && new Set(L.map(l => l.n)).size === 9); A('encounters', await ev(() => TT.SH.SV.evon.length) === 8);
  for (const [i, l] of L.entries()) {
    if (!part.includes(i < 4 ? 'a' : 'b')) continue;
    await clear(); await reset();
    A(l.n + ' begins', !!(await ev(i => !!TT.SH.hapStart(i), i))); await wait(200); await text(l.n);
    A(l.n + ' in the list', (await ev(() => document.querySelector('.ql')?.innerText || '')).includes(l.n));
    if (l.kind === 'sky') { A('sky counts for duels', await ev(() => TT.SH.hapParts().length === 1)); if (out) await pg.screenshot({ path: `${out}/${id}-${i}.png` }); await ev(() => { TT.SH.SV.haps[0].till = 0; }); await wait(150); A('sky ends', await ev(() => !TT.SH.hapsOn().length)); continue; }
    // how it moves, seen from near by
    const p0 = await ev(() => { const S = TT.SH, h = S.hapsOn()[0]; h.skip = 1; S.grace = 0; const q = S.W0.spots.filter(q => Math.hypot(q.x - h.x, q.y - h.y) > 3.9).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; const near = []; for (let y = -6; y < 7; y++) for (let x = -6; x < 7; x++) { const X = Math.floor(h.x) + x, Y = Math.floor(h.y) + y; if (Math.hypot(x, y) > 4.6 && !S.W0.sites.some(s => Math.hypot(s.x - X, s.y - Y) < 3) && S.W0.reach[Y * S.WORLD.N + X]) near.push([Math.hypot(x, y), X + 0.5, Y + 0.6]); } near.sort((a, b) => a[0] - b[0]); S.SV.pos = near[0] ? near[0].slice(1) : [q.x + 0.5, q.y + 0.6]; window.__go = h.go; return [h.x, h.y]; });
    await wait(out ? 2500 : 2300); if (out) await pg.screenshot({ path: `${out}/${id}-${i}.png` });
    const p1 = await ev(() => { const h = TT.SH.hapsOn()[0]; return h ? [h.x, h.y] : null; });
    if (['walk', 'flee', 'hunt', 'over'].includes(l.kind)) A(l.n + ' moves', !p1 || Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 0.8 || await ev(() => TT.SH.hapsOn()[0]?.go - window.__go > 0.4) || await ev(() => TT.SH.P?.k === 'event'), [p0, p1].join(' ') + ' ' + await ev(() => JSON.stringify([TT.SH.P, TT.SH.SV.pos, TT.SH.hapsOn()])));
    await clear(); await reset();
    // touching it opens it
    await ev(i => { const S = TT.SH, h = S.hapStart(i); h.skip = 0; if (S.hapKind(h).kind === 'walk') h.go = 7; const w = S.hapKind(h).kind === 'walk' ? S.hapWay(h)[7] : [h.x + 0.5, h.y + 0.9]; S.SV.pos = [w[0], w[1]]; S.grace = 0; }, i); await wait(150);
    A(l.n + ' opens by touch', await ev(() => TT.SH.P?.k) === 'event', await ev(() => TT.SH.P?.k + ' ' + JSON.stringify(TT.SH.hapsOn()[0])));
    for (const late of l.late ? [0, 1] : [0]) for (let q = 0; q < (late ? l.late : l.o); q++) for (const luck of [0, 1, 2]) {
      await clear(); await reset(); const no = await ev(([i, late, luck]) => { const S = TT.SH; S.SV.hapn = 100 + i * 9 + luck * 37; const h = S.hapStart(i); S.SV.pos = h.a ? [...S.hapWay(h)[7]] : [h.x + 0.5, h.y + 0.9]; h.skip = 1; if (late) h.late = 1; S.hapOpen(h); return S.evOwn(S.P).map(o => S.evNo(o)); }, [i, late, luck]);
      const before = await snap(), t = `${l.n}${late ? ' late' : ''}.${q}`; await text(t); if (no[q]) { if (typeof no[q] !== 'string') A(t + ' can be paid', false); if (!luck) await ev(q => { const o = TT.SH.evOwn(TT.SH.P)[q]; window.__need = o.need; delete o.need; TT.SH.open(TT.SH.P); }, q); else break; }
      await x('ev', `[data-q="${q}"]`); await wait(30); const st = await ev(() => ({ esc: !!TT.SH.SV.haps[0]?.with, on: TT.SH.hapsOn().length, k: TT.SH.P?.k, did: TT.SH.SV.haps[0]?.did.length }));
      if (st.esc) { A(t + ' escort goes along', st.on === 1 && !st.k); if (luck) continue;
        for (let a = 0; a < l.amb; a++) { await ev(a => { const h = TT.SH.hapsOn()[0], w = TT.SH.hapWay(h); h.go = (w.length * (a + 1)) / (TT.SH.hapKind(h).amb.length + 1) + 0.1; const p = w[Math.floor(h.go)]; h.x = p[0] - 0.5; h.y = p[1] - 0.7; TT.SH.SV.pos = [...p]; TT.SH.grace = 0; }, a); await pg.waitForSelector('.game'); await win(1); await text(t + ' ambush'); await ev(() => { TT.SH.SV.trial = TT.SH.SV.pend = null; TT.SH.SV.up = 0; for (let i = 0; i < 9 && TT.SH.P; i++) TT.SH.close(); TT.SH.grace = 0; }); A(t + ' goes on after ambush', await ev(a => TT.SH.hapsOn()[0]?.amb === a + 1, a)); }
        const b0 = await snap(); await ev(() => { const h = TT.SH.hapsOn()[0], w = TT.SH.hapWay(h); h.go = w.length - 4.05; TT.SH.SV.pos = [...w[w.length - 6]]; h.x = TT.SH.SV.pos[0]; h.y = TT.SH.SV.pos[1]; }); await wait(400); A(t + ' arrives with thanks', await ev(() => !TT.SH.hapsOn().length) && b0 !== await snap(), await ev(() => JSON.stringify([TT.SH.P, TT.SH.SV.pos, TT.SH.hapsOn()]))); await text(t + ' home'); continue; }
      if (await pg.locator('.game').count()) { await win(luck !== 1); await text(t + ' result'); const on = await ev(() => TT.SH.hapsOn().length), free = await ev(() => TT.SH.P?.d?.free); if (l.kind !== 'hop') A(t + (luck === 1 ? ' stays after defeat' : ' is over after victory'), on === (luck === 1 && !free ? 1 : 0), on); }
      else A(t + ' changes something', before !== await snap() || st.k === 'boon');
      if (l.kind === 'hop') A(t + ' stays open, stall closed', st.on === 1 && st.did === 1, JSON.stringify(st)); else if (!fights) A(t + ' is over', !st.on);
    }
    // time runs out; a stain makes a town fall
    await clear(); await reset(); await ev(i => { const h = TT.SH.hapStart(i); h.skip = 1; h.till = 0; }, i); await wait(150); await text(l.n + ' gone'); A(l.n + ' ends by itself', await ev(() => !TT.SH.hapsOn().length), await ev(() => JSON.stringify([TT.SH.P, TT.SH.hapsOn()]))); if (l.kind === 'grow') A('a town has fallen', await ev(() => Object.keys(TT.SH.SV.held).length === 1));
  }
  if (!part.includes('b')) { console.log(id, part, 'checks', n, 'bad', bad, 'duels', fights); await b.close(); process.exit(bad ? 1 : 0); }
  // the zone counts for duels, a saved journey keeps its events, nothing repeats before all were there
  await clear(); await reset(); A('zone counts', await ev(() => { const S = TT.SH, i = S.HAPS[S.ST.id].findIndex(H => H.kind === 'grow'), h = S.hapStart(i); S.SV.pos = [h.x + 1.5, h.y + 0.9]; return S.hapParts().length === 1; }));
  await ev(() => { TT.SH.SV.haps[0].skip = 1; TT.SH.open({ k: 'menu' }); TT.SH.close(); }); await start(); await x('cont'); await wait(300); A('event is still there after loading', await ev(() => TT.SH.hapsOn().length === 1 && TT.SH.SV.evon.length === 8)); await text('loaded');
  await clear(); A('no repeats', await ev(() => { const S = TT.SH, seen = []; S.SV.hapseen = []; S.SV.wins = 9; S.SV.day = 9; for (let i = 0; i < 9; i++) { const h = S.hapStart(); if (!h) return 'none at ' + i; seen.push(h.h); S.SV.haps = []; } return new Set(seen).size === 9; }) === true);
  A('encounters: every kind once first', await ev(() => { const S = TT.SH, seen = new Set(S.SV.evon.map(e => e.k)); let most = 0; for (let d = 0; d < 40; d++) { const e = S.SV.evon[0]; if (e) S.SV.ev[e.id] = 1; S.SV.day++; S.evFresh(1); S.SV.evon.forEach(e => seen.add(e.k)); most = Math.max(most, S.SV.evon.length); if (new Set(S.SV.evon.map(e => e.k)).size !== S.SV.evon.length) return 'double'; } return seen.size === 18 && most <= 12; }) === true);
  // a journey from the smaller world
  await ev(() => { const k = Object.keys(localStorage).find(k => k.startsWith('ctt.sh.world')), s = JSON.parse(localStorage[k]); delete s.size; TT.SH.SV.size = 0; localStorage[k] = JSON.stringify(s); }); await start(); A('old journey: title screen without error', await pg.locator('.shttl').count() === 1 && await pg.locator('#shw [data-x=new]').count() === 1 && !(await pg.locator('#shw [data-x=cont]:not([disabled])').count()));
  console.log(id, 'checks', n, 'bad', bad, 'duels', fights); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', id, e.message.slice(0, 500)); process.exit(1); });
