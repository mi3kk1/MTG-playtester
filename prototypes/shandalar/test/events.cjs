// What belongs to one story alone: every encounter with every option and both ends of luck, every talent and every item in a real duel. node test/events.cjs ID [road|gifts]
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'shandalar'; let bad = 0, runs = 0, fights = 0; const A = (n, c, x = '') => { if (!c) bad++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', id, n, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  const ev = (f, a) => pg.evaluate(f, a), x = (n, m = '') => pg.locator(`#shw [data-x="${n}"]${m}`).first().click();
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin');
  await ev(() => { TT.SH.SV.up = 0; for (let i = 0; i < 9 && TT.SH.P; i++) TT.SH.close(); TT.SH.grace = 1e9; });
  // the world: all 18 kinds, everything with a story of its own only once
  const deal = await ev(() => { const n = {}; for (const e of TT.SH.W0.events.filter(e => e.id > -1)) n[e.k] = (n[e.k] || 0) + 1; return { n, own: TT.SH.EV.map((e, k) => (e.o ? n[k] : 0)) }; });
  A('8 at once, all different', Object.keys(deal.n).length === 8 && Object.values(deal.n).every(n => n === 1), JSON.stringify(deal.n)); A('own ones only once', deal.own.every(n => !(n > 1)), deal.own.join());
  const text = async n => { const t = await ev(() => document.querySelector('#shp')?.innerText || ''); A('text ' + n, !/undefined|NaN|\[object|null/.test(t), t.slice(0, 300)); return t; };
  const snap = () => ev(() => { const S = TT.SH.SV; return JSON.stringify([S.gold, S.food, S.xp, S.lv, S.life, S.hs, S.coll, S.items, S.bless, S.clue, S.debt, S.oil, S.rep, S.pos, Object.keys(S.fog).length, S.fog]); });
  const K = 18; // what comes after is in haps.cjs
  const reset = () => ev(() => { const S = TT.SH; if (S.P) S.close(); Object.assign(S.SV, { gold: 3000, food: 300, life: 25, up: 0, pend: null, debt: null, clue: S.SV.clue || 0, bless: [], bless2: null, oil: S.ST.oil ? 3 : 0, held: {}, fog: {} }); S.SV.beat = Object.fromEntries(S.FOES.filter(f => f.guild).slice(0, 6).map(f => [f.id, 1])); });
  const only = process.argv[3];
  if (only !== 'gifts') for (let k = 10; k < K; k++) {
    const n = await ev(k => { const S = TT.SH; return S.evOwn({ st: null, e: { k } }).length; }, k);
    for (let q = 0; q < n; q++) for (const luck of [0, 1, 2]) {
      await reset(); const before = await snap();
      const no = await ev(([k, q, luck]) => { const S = TT.SH; if (k === 15 || k === 11 || k === 13) for (const c of ['Shock', 'Giant Growth', 'Opt', 'Serra Angel', 'Counterspell', 'Wrath of God', 'Shivan Dragon', 'Birds of Paradise']) if (!S.SV.coll.includes(c)) S.SV.coll.push(c); S.evOpen({ ...S.W0.events[0], k, id: 900 + luck * 7 + q * 31 + k }); const o = S.evOwn(S.P)[q], no = o.need && S.evNo(o); if (no) { delete o.need; S.open(S.P); } return S.evNo(o) || (no && [no]); }, [k, q, luck]);
      await text(`${k}.${q}`); if (Array.isArray(no)) console.log('     condition lifted for the test:', id, k, q, no[0]); else if (no) { if (!luck) console.log('     locked:', id, k, q, no); await ev(() => TT.SH.close()); break; }
      const id_ = await ev(() => TT.SH.P.i); let g = 0; runs++;
      while (g++ < 6) { await x('ev', `[data-q="${g > 1 ? 0 : q}"]`); await pg.waitForTimeout(20); if (await ev(() => TT.SH.P?.k) !== 'event') break; await text(`${k}.${q} step ${g}`); }
      A(`${k}.${q} used up`, await ev(i => TT.SH.SV.ev[i] === 1, id_)); A(`${k}.${q} changes something`, await snap() !== before || await pg.locator('.game').count());
      if (await pg.locator('.game').count()) { fights++; await ev(() => TT.E(`G.prompts=[];act(()=>{for(const p of G.players.slice(1))lose(p,'test')})`)); await pg.waitForTimeout(150); await pg.click('[data-x=duelEnd]'); await text('result ' + k); await ev(() => (TT.SH.SV.pend = null)); }
      else if (await ev(() => TT.SH.P?.k) === 'boon') { await text('boon'); await x('boonc'); }
      await ev(() => { TT.SH.SV.up = 0; for (let i = 0; i < 9 && TT.SH.P; i++) TT.SH.close(); });
    }
  }
  // talents and items, one by one: each must do what its text says
  const G_ = only === 'road' ? [] : await ev(() => Object.entries(TT.SH.GIFTS[TT.SH.ST.id]).flatMap(([t, L]) => Object.keys(L).map(k => { const g = (t === 'perks' ? TT.SH.PERKS : TT.SH.ITEMS)[k]; return [t, k, g.do, g.x, g.max]; })));
  const COND = { night: 't', day: 't', first: 'x', revenge: 'x' };
  // a duel from the panel to the result: [what lies on the table, what the victory brings]
  const see = async (foe = 0, keep = 0) => {
    await ev(foe => { const S = TT.SH; S.SV.pend = null; S.SV.up = 0; for (let i = 0; i < 9 && S.P; i++) S.close(); S.open({ k: 'meet', id: foe || S.FOES[0].id, seed: 5 }); }, foe); await text('meet'); await x('fight'); await pg.waitForSelector('.game');
    const a = await ev(() => { const G = TT.E('G'), find = TT.E('find'), land = c => !!find(c.k)?.land; return { life: G.players[0].life, foe: G.players[1].life, bf: G.players[0].bf.map(c => c.k || 'tok'), venom: G.players[1].pm?.poison || 0, oil: G.players[0].pm?.poison || 0, lands: G.players[0].hand.filter(land).length, hand: G.players[0].hand.map(c => c.k), cmd: G.players[0].cmd.length, foebf: G.players[1].bf.length, show: document.querySelector('.zaid')?.innerText || '', gy: G.players[0].gy.length, mill: G.players[1].gy.length, theirs: G.players[1].hand.length, all: G.players.map(p => p.lib.length + p.hand.length + p.gy.length + p.bf.filter(c => c.k && find(c.k).land).length) }; });
    await ev(() => { TT.SH.SV.flask = []; /* a full belt sells what it finds */ }); a.gold0 = await ev(() => TT.SH.SV.gold); a.food0 = await ev(() => TT.SH.SV.food); if (process.env.V === '2' && a.bf.length && a.show) { await pg.waitForTimeout(1500); await pg.screenshot({ path: '/tmp/shandalar/aid_' + id + '.png' }); } const b0 = await ev(() => [TT.SH.SV.gold, TT.SH.SV.food, TT.SH.SV.xp + 1e4 * TT.SH.SV.lv]);
    await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(100); await pg.click('[data-x=duelEnd]'); await text('result');
    const b = await ev(b0 => { const S = TT.SH, p = S.P; return { gold: S.SV.gold - b0[0], food: S.SV.food - b0[1], xp: p.xp, pick: p.pick?.length || 0, two: p.two || 0, redraw: p.redraw ? 1 : 0, instead: S.insteadOf(p), oilLeft: S.SV.oil }; }, b0);
    if (!keep) await ev(() => { TT.SH.SV.pend = null; TT.SH.SV.up = 0; for (let i = 0; i < 9 && TT.SH.P; i++) TT.SH.close(); }); return { ...a, ...b };
  };
  const plain = async () => { await reset(); await ev(() => Object.assign(TT.SH.SV, { perks: {}, items: [], path: {}, trial: null, cx: {}, cls: null, title: '-', deeds: Object.fromEntries(Object.keys(TT.SH.deedsNow()).map(k => [k, 1])), al: {}, t: 0.5, lv: 1, xp: 0, wins: 9, row: 0, beaten: 0, relic: null, lords: {}, fought: TT.SH.SV.day, quests: [], dun: null, clue: 0, slots: [null, null, null, null] })); };
  const set = (t, k) => ev(([t, k]) => { if (t === 'perks') TT.SH.SV.perks[k] = 1; else TT.SH.SV.items.push(k), TT.SH.SV.relic = k; }, [t, k]), SEEN = new Set();
  const day = () => ev(() => { const S = TT.SH.SV, g = [S.gold, S.food]; TT.SH.newDay(); S.held = {}; return [S.gold - g[0], S.food - g[1]]; });
  await plain(); const zero = await see(); await plain(); await ev(() => (TT.SH.SV.t = 0.99)); const dark = await see();
  A('a plain duel begins with an empty table', !zero.bf.length && !zero.gy && !zero.mill);
  for (const [t, k, d, txt] of G_) {
    const P = [d].flat(), of = P.find(p => p.if)?.if, per = P.find(p => p.per)?.per;
    A(`${k} is unlike the others`, !SEEN.has(JSON.stringify(d)), txt); SEEN.add(JSON.stringify(d));
    await plain(); await set(t, k); await ev(([of, per]) => { const S = TT.SH.SV; if (of === 'night') S.t = 0.99; if (of === 'first') S.fought = 0; if (of === 'revenge') S.beaten = 1; if (per === 'row') S.row = 3; }, [of, per]);
    const foe = ['army', 'strong', 'boss'].includes(of) ? await ev(w => { const S = TT.SH; return (w === 'army' ? S.FOES.find(f => f.army) : w === 'boss' ? S.LORDS[0] : S.FOES.find(f => f.tier === 3)).id; }, of) : 0;
    const L = P.flatMap(p => Object.keys(p)).filter(q => !['if', 'per', 'max'].includes(q)), val = q => P.find(p => p[q])[q]; let base = of === 'night' ? dark : zero;
    if (foe) { await plain(); base = await see(foe); await plain(); await set(t, k); }
    if (of === 'dun') { A(`${k}: ${txt}`, await ev(q => TT.SH.bon(q, { dun: 1 }) - TT.SH.bon(q), L[0]) === val(L[0])); continue; }
    if (per === 'friend') { await ev(() => (TT.SH.SV.al = Object.fromEntries(TT.SH.walkers().slice(0, 2).map(i => [i, { rest: 0 }])))); A(`${k}: ${txt}`, await ev(() => TT.SH.bon('life')) === 2, await ev(() => TT.SH.bon('life'))); continue; }
    if (per === 'big') { const [n, f] = await ev(() => [TT.SH.bon('foe'), TT.SH.SV.deck.cards.filter(([q]) => { const c = TT.E('find')(q); return c.cr && +c.p >= 5; }).length]); A(`${k}: ${txt}`, n === Math.min(4, f), [n, f].join()); continue; }
    const r = await see(foe), times = per === 'guild' ? 6 : per === 'row' ? 3 : per === 'oil' ? 3 : 1, ok = {
      life: () => r.life === base.life + val('life') * times, foe: () => r.foe === base.foe - val('foe') * times, tok: () => r.bf.length === 1, card: () => r.bf[0] === val('card'), any: () => val('any').includes(r.bf[0]) && r.bf.length === 1, land: () => r.bf.length === 1,
      venom: () => r.venom === 1, filter: () => r.oil === 1, hand: () => r.lands === 3 || r.lands === 4, grave: () => r.gy === val('grave'), mill: () => r.mill === val('mill'), fright: () => r.theirs < 7 || r.theirs < base.theirs,
      gold: () => r.gold > base.gold * 1.2, bonus: () => r.gold === base.gold + 25, quick: () => r.gold === base.gold * 2, trophy: () => r.gold === base.gold + 15, proud: () => r.gold === base.gold + r.life, xp: () => r.xp > base.xp, pick: () => r.pick === base.pick + 1, theirs: () => r.pick === base.pick + 2, meal: () => r.food === val('meal'), clean: () => r.oilLeft === 2, instead: () => r.instead === base.instead * 3,
      redraw: async () => { await see(0, 1); const a = await ev(() => TT.SH.P.pick.join()); await x('redraw'); const b = await ev(() => TT.SH.P.pick.join()); await text('redraw'); return a !== b && b.split(',').length > 1 && !(await pg.locator('#shw [data-x=redraw]').count()); },
      both: async () => { await ev(() => (TT.SH.SV.wins = 3)); await see(0, 1); const n = await ev(() => [TT.SH.SV.coll.length, TT.SH.P.pick.length]); await x('take', ' >> nth=0'); const m = await ev(() => TT.SH.P?.pick?.length);
        A('only cards remain after the first pick', await ev(() => !document.querySelector('#shp [data-x=mercy],#shp [data-x=dare],#shp [data-x=redraw],#shp [data-x=take][data-g]')));
        await x('take', ' >> nth=0'); return m === n[1] - 1 && (await ev(() => TT.SH.SV.coll.length)) === n[0] + 2 && (await ev(() => TT.SH.P?.k)) !== 'result'; },
      rent: async () => (await day())[0] === val('rent'), forage: async () => (await day())[1] === val('forage'), fame: () => ev(() => { TT.SH.SV.rep = {}; TT.SH.repAdd('W', 2); return TT.SH.SV.rep.W === 4; }),
      stock: () => ev(() => { const s = TT.SH.W0.sites.find(s => s.type === 'town'), a = TT.SH.stockOf(s).cards.length, p = TT.SH.SV.perks; TT.SH.SV.perks = {}; const b = TT.SH.stockOf(s).cards.length; TT.SH.SV.perks = p; return a === b + 3; }),
      wise: () => ev(() => { const S = TT.SH, p = S.SV.perks; S.SV.perks = { s_wise: 1 }; S.SV.lv = 3; S.SV.up = 1; S.open({ k: 'menu' }); S.close(); const n = document.querySelectorAll('#shw [data-x=perk]').length; S.SV.up = 0; S.SV.perks = p; return n === 4; }),
      guest: () => ev(() => { const S = TT.SH, g = S.SV.gold; S.open({ k: 'town', s: S.W0.sites.find(s => s.type === 'town').id, tab: 'inn' }); document.querySelector('#shw [data-x=rest]').click(); return S.SV.gold === g && S.SV.bless.some(b => b.do.life === 6); })
    };
    for (const q of L) { const c = ok[q] ? await ok[q]() : await ev(q => TT.SH.bon(q) > 0, q); A(`${k}: ${txt}`, c, `${q} ${JSON.stringify([base, r])}`); if (process.env.V && !ok[q]) console.log('     only switched on, not measured:', k, q); }
    A(`${k}: nothing gets lost`, r.all[0] >= 99 && r.all[1] >= 99, r.all.join());
  }
  // epic powers: every one with its own proof
  if (only !== 'road') {
    const LORD = await ev(() => TT.SH.LORDS[0].id), toks = (r, n) => r.bf.filter(k => k === 'tok').length === n, own = c => ({ f: r => r.bf.includes(c) });
    const E_ = {
      e_spark: { foe: 1, f: r => r.cmd === 0 }, e_twin: own('Panharmonicon'), e_eight: { f: r => r.hand.length === 8 }, e_dare: { f: r => r.dare },
      e_bond: { pre: () => ev(() => { const c = TT.SH.SV.deck.cards.map(x => x[0]).filter(n => !TT.E('find')(n).land)[7]; TT.SH.SV.bond = c; }), f: async r => r.hand.includes(await ev(() => TT.SH.SV.bond)) && r.hand.length === 7 },
      e_cats: own('Felidar Retreat'), e_baloth: { f: r => toks(r, 1) && r.food0 === 294 }, e_roil: { f: r => r.bf.length === 2 }, e_ring: { foe: 1, ...own('Ghostly Prison') }, e_monument: { foe: 1, ...own('Eldrazi Monument') }, e_drop: { f: r => r.bf.length === 1 && /drops/.test(r.show) },
      e_theft: { f: r => r.bf.length === 1 && /changed sides/.test(r.show) }, e_wheel: { f: r => /wheel stops/.test(r.show) && (r.bf.length || r.foebf || r.life !== zero.life || r.foe !== zero.foe) }, e_march: { f: r => toks(r, 3) }, e_legion: { foe: 1, ...own('Assemble the Legion') }, e_storm: own('Swarm Intelligence'), e_blood: { strong: 1, f: async r => r.foe === Math.max(8, await ev(() => { const S = TT.SH; return S.lifeFor(S.FOES.find(f => f.tier === 3)); }) - 7) && r.gold0 === 2960 },
      e_wolf: { night: 1, f: r => toks(r, 1) && r.life === zero.life }, e_dead: { pre: () => ev(() => (TT.SH.SV.lords = { W: 1, U: 2 })), f: r => toks(r, 2) }, e_feast: own('Exquisite Blood'), e_angel: { foe: 1, f: r => toks(r, 1) }, e_mare: { night: 1, f: r => r.theirs <= 5 }, e_eclipse: { pre: () => ev(() => (TT.SH.SV.perks.i_night = 1)), f: r => r.life === zero.life + 3 },
      e_phase: { f: r => toks(r, 1) && r.life === zero.life + 5 && r.oilLeft === 4 }, e_rath: own('Furnace of Rath'), e_blight: { foe: 1, f: r => r.venom === 3 }, e_armory: { f: r => /Warhammer|Sword|Sickle|Bonehoard/.test(r.bf[0]) }, e_myr: { foe: 1, f: r => toks(r, 3) }, e_clean: { f: r => r.oil === 0 && r.oilLeft === 2 }
    };
    for (const k of await ev(() => Object.keys(TT.SH.EPICS[TT.SH.ST.id]))) {
      await plain(); await set('perks', k); const txt = await ev(k => TT.SH.PERKS[k].x, k);
      if (k === 'e_time') {
        const lose = async () => { await ev(() => { const S = TT.SH; S.open({ k: 'meet', id: S.FOES[0].id, seed: 5 }); }); await x('fight'); await pg.waitForSelector('.game'); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[0],'test'))`)); await pg.waitForTimeout(100); await pg.click('[data-x=duelEnd]'); return ev(() => TT.SH.P.k); };
        const g = await ev(() => TT.SH.SV.gold); A('time can be turned back', await lose() === 'rewind' && await ev(() => TT.SH.SV.gold) === g); await text('rewind'); await x('undo'); await pg.waitForSelector('.game'); A('the duel begins again', await ev(() => TT.E('G.round') <= 1));
        await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[0],'test'))`)); await pg.waitForTimeout(100); await pg.click('[data-x=duelEnd]'); A('only once', await ev(() => TT.SH.P.k) === 'result' && await ev(() => TT.SH.SV.gold) < g); await ev(() => { TT.SH.SV.pend = null; TT.SH.close(); });
        await plain(); await set('perks', k); await ev(() => (TT.SH.SV.rew = -9)); await lose(); await x('accept'); A('a defeat can be accepted', await ev(() => TT.SH.P.k) === 'result' && await ev(() => !TT.SH.SV.duel && TT.SH.SV.gold) < g); await text('defeat'); await ev(() => { TT.SH.SV.pend = null; TT.SH.close(); }); continue;
      }
      const t = E_[k]; if (!t) { A('proof for ' + k, false); continue; }
      await ev(() => (TT.SH.SV.fought = 0)); if (t.night) await ev(() => (TT.SH.SV.t = 0.99)); if (t.pre) await t.pre();
      const r = await see(t.foe ? LORD : t.strong ? await ev(() => TT.SH.FOES.find(f => f.tier === 3).id) : 0, 1); r.dare = await ev(() => TT.SH.P.dare); A(`${k}: ${txt}`, await t.f(r), JSON.stringify(r)); A(`${k} is announced`, k === 'e_dare' || k === 'e_eclipse' || r.show.length > 3, r.show);
      if (k === 'e_dare') { await x('dare'); await pg.waitForSelector('.game'); A('the rematch is harder', await ev(() => TT.E('G.players[1].life')) === zero.foe + 10); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(100); await pg.click('[data-x=duelEnd]'); A('only one rematch', !(await ev(() => TT.SH.P.dare))); }
      await ev(() => { TT.SH.SV.pend = null; TT.SH.SV.up = 0; for (let i = 0; i < 9 && TT.SH.P; i++) TT.SH.close(); });
    }
    // they are offered at every sixth level, and never twice
    await plain(); await ev(() => { TT.SH.SV.lv = 12; TT.SH.open({ k: 'menu' }); TT.SH.close(); }); A('the choice comes at level 12', await ev(() => TT.SH.P?.epic === 1 && TT.SH.P.opt.length === 3)); await text('epic'); await pg.waitForTimeout(900); await pg.screenshot({ path: `/tmp/shandalar/epic_${id}.png` });
    for (let i = 0; i < 2; i++) { await x('perk'); if (await ev(() => TT.SH.P?.k) === 'bond') { await text('bond'); await x('bond'); } } A('two by level 12', await ev(() => Object.keys(TT.SH.SV.perks).length === 2 && !TT.SH.P), await ev(() => JSON.stringify([TT.SH.SV.perks, TT.SH.P?.k])));
    // like in any role-playing game: mostly attributes, sometimes a talent, rarely an epic power
    await plain(); const way = []; for (let n = 2; n < 14; n++) { await ev(n => { const S = TT.SH; S.SV.lv = n; S.SV.up = 1; S.open({ k: 'menu' }); S.close(); }, n); way.push(await ev(() => (TT.SH.P.epic ? 'E' : TT.SH.P.attr ? 'a' : 'T'))); if (n === 2) { await text('attributes'); await pg.screenshot({ path: `/tmp/shandalar/attr_${id}.png` }); } await x('perk'); if (await ev(() => TT.SH.P?.k) === 'bond') await x('bond'); }
    A('the way of a hero', way.join('') === 'aTaaEaaTaaEa', way.join('')); A('ranks add up', await ev(() => { const S = TT.SH.SV; return Object.values(S.perks).reduce((a, b) => a + b, 0) === 12 && (S.perks.a_vit || 0) < 4 ? true : S.life > 25; }), await ev(() => JSON.stringify([TT.SH.SV.perks, TT.SH.SV.hs])));
    await ev(() => TT.SH.open({ k: 'hero' })); await text('hero'); await pg.evaluate(() => document.querySelector('.zatt').scrollIntoView()); await pg.screenshot({ path: `/tmp/shandalar/jour_${id}.png` }); await ev(() => TT.SH.close());
    // four heart shards are a heart, and what the sixth ranks bring
    await plain(); A('four shards, two life', await ev(() => { const S = TT.SH, a = S.SV.life; S.SV.hs = 0; S.shard(3); const b = S.SV.life; S.shard(); return a === b && S.SV.life === a + 2 && S.SV.hs === 0; }));
    for (const what of ['life', 'bless', 'card']) {
      await plain(); await ev(() => { const S = TT.SH, s = S.W0.sites.find(s => s.type === 'shrine'); S.SV.hs = 0; delete S.SV.done[s.id]; S.open({ k: 'shrine', s: s.id }); }); await text('shrine'); await x('boon', `[data-i=${what}]`);
      A('shrine: ' + what, await ev(w => { const S = TT.SH; return w === 'life' ? S.SV.hs === 1 && S.SV.life === 25 : w === 'bless' ? S.SV.bless.length === 1 : !!S.P; }, what)); await ev(() => TT.SH.P && TT.SH.close());
    }
    await plain(); await ev(() => { const S = TT.SH; S.SV.perks = { a_str: 3, a_wis: 6 }; S.open({ k: 'meet', id: S.FOES.find(f => f.tier === 1).id, seed: 5 }); }); const g0 = await ev(() => TT.SH.SV.gold); await text('meet'); await x('scare'); A('weak enemies run', await ev(g => !TT.SH.P && TT.SH.SV.gold > g, g0));
    await ev(() => { const S = TT.SH; S.open({ k: 'meet', id: S.FOES.find(f => f.tier === 3).id, seed: 5 }); }); await text('forbid'); const no = await pg.locator('#shw [data-x=forbid]').first().getAttribute('data-n'); await x('forbid'); await pg.waitForSelector('.game');
    A('a forbidden card stays below', await ev(n => { const p = TT.E('G').players[1], c = p.lib.filter(c => c.k === n).length; return p.lib.at(-1).k === n && c === 1 && !p.hand.some(c => c.k === n); }, no), no); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[1],'test'))`)); await pg.waitForTimeout(100); await pg.click('[data-x=duelEnd]');
    // the relic of a fallen lord
    await plain(); await ev(() => { TT.SH.SV.lords = { G: 1 }; TT.SH.SV.relic = null; TT.SH.open({ k: 'bag' }); }); await x('relic'); const rl = await see(); A('the relic lies on my side', rl.bf[0] === await ev(() => TT.SH.ST.relics.G), rl.bf.join());
  }
  // blessings run out, the loan is collected, three clues solve the case
  await plain(); await ev(() => TT.SH.bless({ n: 'Test', x: 'x', left: 2, do: { life: 8 } })); const b1 = (await see()).life, b2 = (await see()).life, b3 = (await see()).life; A('a blessing lasts two duels', b1 === zero.life + 8 && b2 === b1 && b3 === zero.life, [b1, b2, b3].join(' '));
  // one relic and one blessing at a time, and helpers are only paid when they help
  await plain(); const bag = await ev(() => {
    const S = TT.SH, V = S.SV, I = Object.keys(S.ITEMS).filter(i => !S.ITEMS[i].slot).slice(0, 2), out = {}; Object.assign(V, { items: [], gear: {}, lords: { [S.LORDS[0].c]: 1 }, relic: null });
    for (const i of I) S.getItem(i); out.first = S.worn().join() === I[0]; S.D.wear({ i: I[1] }); out.swap = S.worn().join() === I[1];
    S.D.relic({ i: S.LORDS[0].c }); out.relic = V.relic === S.LORDS[0].c && !S.worn().length; S.D.wear({ i: I[0] }); out.back = S.worn().join() === I[0]; S.D.wear({ i: I[0] }); out.off = !S.worn().length && V.relic === null;
    S.close(); V.bless = []; S.bless({ n: 'A', x: 'a', left: 2, do: { life: 1 } }); S.bless({ n: 'B', x: 'b', left: 2, do: { life: 2 } }); out.wait = V.bless.length === 1 && V.bless[0].n === 'A'; S.close(); out.ask = S.P?.k === 'blesspick'; return out;
  });
  await text('two blessings'); await x('blessdo', '[data-i="1"]'); bag.took = await ev(() => TT.SH.SV.bless.length === 1 && TT.SH.SV.bless[0].n === 'B' && !TT.SH.SV.bless2); A('one relic, one blessing', Object.values(bag).every(Boolean), JSON.stringify(bag));
  await ev(() => TT.SH.open({ k: 'bag' })); await text('bag');
  if (id === 'ravnica' || id === 'zendikar') {
    const [perk, key] = id === 'ravnica' ? ['e_blood', 'gold'] : ['e_baloth', 'food'], pay = async (tier, fought) => { await plain(); return ev(([perk, key, tier, fought]) => { const S = TT.SH; Object.assign(S.SV, { perks: { [perk]: 1 }, gold: 500, food: 100, fought: fought ? S.SV.day : 0 }); const a = S.SV[key]; S.duel({ kind: 'roam', foes: [S.FOES.find(f => f.tier === tier).id] }); const n = a - S.SV[key]; S.SV.duel = null; TT.E('G=null;U.view="sh";clearTimeout(timer)'); S.panel(); return n; }, [perk, key, tier, fought]); };
    const P = [await pay(1, 1), await pay(3, 1), await pay(1, 0)]; A('paid only when it helps', P.join() === (id === 'ravnica' ? '0,40,0' : '0,0,6'), P.join());
  }
  await plain();
  // the labels: real rarity
  const R = await ev(() => ['Shock', 'Shivan Dragon', 'Serra Angel', 'Sol Ring', 'Counterspell', 'Craterhoof Behemoth', 'Forest'].map(n => TT.SH.rarity(n)).join()); A('real rarities', R === '0,2,1,1,0,3,-1', R);
  await ev(() => { TT.SH.SV.perks = Object.fromEntries(Object.keys(TT.SH.PERKS).map(k => [k, 1])); TT.SH.SV.items = Object.keys(TT.SH.ITEMS); TT.SH.SV.clue = 2; TT.SH.SV.debt = { g: 320, day: 9 }; TT.SH.bless({ n: 'Test', x: 'x', left: 2, do: { life: 8 } }); TT.SH.open({ k: 'journal' }); }); await text('journal');
  console.log(id, runs, 'encounter runs,', fights, 'fights;', bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', id, e.message.slice(0, 600)); process.exit(1); });
