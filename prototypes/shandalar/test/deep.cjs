// The ways down: every ruin, castle, vault and legendary place of a story from the first floor to the last, and every room with every option. node test/deep.cjs ID [rooms|ways]
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'shandalar', only = process.argv[3]; let bad = 0, n = 0; const A = (t, c, x = '') => { n++; if (!c) bad++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', id, t, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  const ev = (f, a) => pg.evaluate(f, a), x = (k, m = '') => pg.locator(`#shw [data-x="${k}"]${m}`).first().click();
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin');
  await ev(() => { globalThis.quiet = () => { const S = TT.SH; S.SV.up = 0; S.SV.pend = null; S.SV.trial = S.SV.bless2 = null; S.SV.vnew = null; for (let i = 0; i < 12 && S.P; i++) { S.SV.up = 0; S.close(); } S.grace = 1e9; }; quiet(); });
  const text = async t => { const s = await ev(() => document.querySelector('#shp')?.innerText || ''); A('text ' + t, s.length > 3 && !/undefined|NaN|\[object|null/.test(s), s.slice(0, 200)); return s; };
  const win = async (how = 1) => { await pg.waitForSelector('.game'); await ev(w => TT.E(`G.prompts=[];G.players[0].life=Math.max(9,G.players[0].life-2);act(()=>{for(const p of G.players.slice(${w ? 1 : 0},${w ? 9 : 1}))lose(p,'test')})`), how); await pg.waitForTimeout(120); await pg.click('[data-x=duelEnd]'); await text('result'); };
  const fill = () => ev(() => Object.assign(TT.SH.SV, { gold: 3000, food: 300, ev: {}, bless: [], bless2: null }));
  if (only !== 'rooms') {
    const S_ = await ev(() => TT.SH.W0.sites.filter(s => ['ruin', 'castle', 'vault'].includes(s.type)).map(s => [s.id, s.type, s.c, !!TT.SH.legOf(s), TT.SH.floorsOf(s)]));
    A('two legendary places', S_.filter(s => s[3]).length === 2); A('castles, vaults and ruins', S_.length === 20, S_.length); const locks = {}, omens = {};
    // every floor of every place can be solved: the lock, and the way to it
    for (const [s, type, c, leg, fl] of S_) {
      await fill(); await ev(s => { quiet(); TT.SH.SV.duns = {}; TT.SH.enterDun(TT.SH.W0.sites.find(q => q.id === s)); }, s);
      for (let f = 0; f < fl; f++) {
        await text(`${s} floor ${f}`); await ev(() => quiet());
        const q = await ev(() => { const S = TT.SH, W = S.W, N = S.WORLD.N, p = S.planNow(), I = q => Math.floor(q.y) * N + Math.floor(q.x), E = W.events.map(e => S.EV[e.k].n); return { p, E, reach: [...W.events, ...W.chests, ...S.mobs.filter(m => m.gi !== 'boss')].every(q => W.reach[I(q)]), g: S.mobs.length, keyIn: W.keyIn, same: E.filter(e => e !== 'A Lever').length === new Set(E.filter(e => e !== 'A Lever')).size, art: W.events.every(e => S.EV[e.k].s) }; });
        locks[q.p.lock] = 1; if (q.p.omen) omens[q.p.omen] = 1;
        A(`${s}.${f}: everything within reach`, q.reach && q.same && q.art && q.E.length >= 2, JSON.stringify(q.E)); A(`${s}.${f}: guards`, q.g === q.p.guards + (q.p.last ? 1 : 0) + (q.p.omen === 'hunt' ? 1 : 0), q.g);
        if (q.p.lock === 'guard') { if (type !== 'vault' && f) await ev(() => { TT.SH.SV.dun.key = 1; }); else { await ev(() => TT.SH.open({ k: 'guard', gi: 0 })); await text('guard'); await x('gfight'); await win(); await ev(() => quiet()); } }
        else if (q.p.lock === 'hidden') await ev(() => { const S = TT.SH, c = S.W.chests.find(c => c.id === S.W.keyIn); S.dunChest(c); });
        else for (const name of q.p.lock === 'levers' ? ['A Lever', 'A Lever'] : ['Scratched into the Wall', 'The Sign Stone']) {
          await ev(name => { const S = TT.SH, e = S.W.events.find(e => S.EV[e.k].n === name && !S.SV.ev[e.id]); S.evOpen(e); }, name); const t = await text(name);
          if (name === 'The Sign Stone') { for (let i = 0; i < 6 && !(await ev(() => TT.SH.SV.dun.key)); i++) { if (i) await ev(() => { quiet(); const S = TT.SH; S.evOpen(S.W.events.find(e => S.EV[e.k].n === 'The Sign Stone')); }); await x('ev', `[data-q="${i}"]`); } } else await x('ev');
          await ev(() => quiet());
        }
        A(`${s}.${f}: ${q.p.lock} opens the door`, await ev(() => TT.SH.SV.dun.key === 1)); await ev(() => quiet());
        if (f < fl - 1) { await ev(() => TT.SH.open({ k: 'down' })); await text('down'); await x('dive'); A(`${s}: floor ${f + 2}`, await ev(f => TT.SH.SV.dun.fl === f + 1 && TT.SH.SV.dun.boons.length === f + 1, f)); }
      }
      // the last one, for the legendary places with both decisions
      if (leg) for (const way of [0, 1]) {
        if (way) { await fill(); await ev(s => { const S = TT.SH; S.SV.done = {}; S.SV.duns = {}; S.SV.items = []; S.enterDun(S.W0.sites.find(q => q.id === s)); quiet(); }, s); }
        await ev(() => { const S = TT.SH; S.SV.dun.fl = 2; S.openDun(); quiet(); S.SV.dun.hp = 20; const e = S.W.events.find(e => S.EV[e.k].turn); S.SV.ev = {}; S.evOpen(e); }); await text('turn'); await x('ev', `[data-q="${way}"]`);
        const d = await ev(() => { const d = TT.SH.SV.dun; return { way: d.way, weak: d.weak, last: (d.last || []).length, bag: d.bag, hp: d.hp }; }); A(`${s}: decision ${way + 1}`, d.way === way + 1 && (d.weak || d.last || d.bag || d.hp !== 20), JSON.stringify(d));
        await ev(() => { quiet(); TT.SH.deepest(); TT.SH.SV.hs = 0; TT.SH.SV.life = 25; TT.SH.open({ k: 'guard', gi: 'boss' }); }); await text('boss'); if (!way && process.env.SHOT) await pg.screenshot({ path: `/tmp/shandalar/leg_${id}_${c}.png` });
        await x('gfight'); await win(); const r = await ev(() => { const S = TT.SH, L = S.legOf(S.W0.sites.find(q => q.id === S.SV.dun.s)); return { t: document.querySelector('#shp').innerText.includes(L.end[S.SV.dun.way - 1].slice(0, 30)) || S.P.res?.note?.includes(L.end[S.SV.dun.way - 1].slice(0, 30)) || JSON.stringify(S.P).includes(L.it), item: S.SV.items.includes(L.it), hs: S.SV.hs, own: S.SV.coll.includes(L.foe.cmd), n: S.P.pick?.length }; });
        A(`${s}: the end ${way + 1}`, r.t && r.item && r.hs === 2 && r.own && r.n === 3, JSON.stringify(r)); await ev(() => quiet());
      }
      else { await ev(() => { TT.SH.SV.dun.bag = 100; TT.SH.open({ k: 'guard', gi: 'boss' }); }); await text('boss'); if (type !== 'castle') { await x('gfight'); await win(); await ev(() => quiet()); const g = await ev(() => TT.SH.SV.gold); await ev(() => TT.SH.open({ k: 'stairs' })); await x('dleave', ' >> nth=-1'); A(`${s}: loot is paid`, await ev(g => TT.SH.SV.gold >= g + 150 && !TT.SH.SV.dun, g)); } }
      await ev(() => { if (TT.SH.SV.dun) { quiet(); TT.SH.leaveDun(); } quiet(); });
    }
    console.log(id, 'locks', Object.keys(locks).join(), 'omens', Object.keys(omens).join());
    // a defeat: the loot is gone, the floor is not
    await fill(); const R_ = S_.find(s => s[1] === 'ruin' && !s[3])[0]; await ev(s => { const S = TT.SH; S.SV.done = {}; S.SV.duns = {}; quiet(); S.enterDun(S.W0.sites.find(q => q.id === s)); quiet(); S.dive('coin'); quiet(); S.SV.dun.bag = 200; S.open({ k: 'guard', gi: 0 }); }, R_);
    await x('gfight'); await win(0); await ev(() => quiet()); A('defeat leads outside', await ev(() => !TT.SH.SV.dun)); await ev(s => { const S = TT.SH; S.enterDun(S.W0.sites.find(q => q.id === s)); }, R_); await text('back'); A('the rope still hangs, the loot is gone', await ev(() => { const d = TT.SH.SV.dun; return d.fl === 1 && !d.bag && d.boons.includes('coin'); })); await ev(() => { quiet(); TT.SH.leaveDun(); quiet(); });
    // whatever hunts you arrives
    const h = await ev(async () => { const S = TT.SH; for (const s of S.W0.sites.filter(s => s.type === 'ruin')) for (let f = 0; f < S.floorsOf(s); f++) if (S.planOf(s, f).omen === 'hunt') { S.SV.done = {}; S.SV.duns = {}; S.enterDun(s); S.SV.dun.fl = f; S.SV.dun.beat = [0, 1, 2]; S.openDun(); S.SV.pos = [...S.W.start]; S.SV.lv = 1; S.SV.xp = 0; quiet(); S.grace = 0; const m = S.mobs.find(m => m.gi === 'st'), a = Math.hypot(m.x - S.SV.pos[0], m.y - S.SV.pos[1]); m.x = m.x; await new Promise(q => setTimeout(q, 4000)); const e = S.mobs.find(m => m.gi === 'st'), r = { a, moved: Math.hypot(e.x - e.hx, e.y - e.hy), P: S.P?.k }; quiet(); return r; } return null; }); A('the hunter moves', !h || h.moved > 3 || h.P === 'guard', JSON.stringify(h)); await ev(() => { if (TT.SH.SV.dun) TT.SH.leaveDun(); quiet(); });
  }
  if (only !== 'ways') {
    const K = await ev(() => { const S = TT.SH; return S.deepRooms(S.ST.id).map((e, i) => [S.DEEPAT() + i, e.n]).slice(0, 18); }); let locked = 0;
    for (const [k, name] of K) for (let q = 0; q < 3; q++) for (let luck = 0; luck < 3; luck++) {
      await fill(); const o = await ev(([k, q, luck]) => { const S = TT.SH; quiet(); if (S.SV.dun) S.leaveDun(); S.SV.done = {}; S.SV.duns = {}; S.enterDun(S.W0.sites.find(s => s.type === 'ruin')); quiet(); Object.assign(S.SV.dun, { hp: 16, bag: 200, key: 0 }); S.SV.oil = S.ST.oil ? 2 : 0; globalThis.deck0 ??= JSON.stringify(S.SV.deck.cards); S.SV.deck.cards = JSON.parse(deck0); for (const n of ['Serra Angel', 'Craterhoof Behemoth', 'Sol Ring', 'Shock', 'Llanowar Elves']) if (!S.SV.deck.cards.some(c => c[0] === n)) S.SV.deck.cards.push([n, 1]); const o = S.EV[k].o, L = typeof o === 'function' ? o({}) : o; if (!L[q]) return 0; S.evOpen({ id: 'z' + k + '.' + q + '.' + luck + Math.random(), k, c: 'W', x: 1, y: 1 }); const d = S.SV.dun; return JSON.stringify([d.hp, d.bag, d.boons, d.key, d.foe, d.fog, d.beat, S.SV.gold, S.SV.bless, S.SV.coll, S.SV.xp, S.SV.lv, S.SV.oil]); }, [k, q, luck]);
      if (!o) break; await text(name); const B = pg.locator(`#shw [data-x="ev"][data-q="${q}"]`); if (await B.isDisabled()) { locked++; A(`${name} ${q} is open`, false); break; } if (/Chest|Traveler|Unfinished/.test(name) && !(name === 'The Lonely Chest' && q)) await ev(() => (TT.SH.SV.deck.cards = JSON.parse(deck0))); await B.click();
      if (await pg.locator('.game').count()) { const hp = await ev(() => TT.E('G').players[0].life); A(`${name} ${q}: my wounds come along`, hp <= 40); await win(); await ev(() => quiet()); A(`${name} ${q}: still inside`, await ev(() => !!TT.SH.SV.dun)); continue; }
      if (await ev(() => TT.SH.SV.dun.offer)) { await ev(() => quiet()); await ev(() => { TT.SH.open({ k: 'runb' }); }); await text('runb'); await x('runb'); A(`${name}: a power`, await ev(() => TT.SH.SV.dun.boons.length === 1 && !TT.SH.SV.dun.offer)); }
      A(`${name} ${q} changes something`, await ev(() => { const S = TT.SH, d = S.SV.dun; return JSON.stringify([d.hp, d.bag, d.boons, d.key, d.foe, d.fog, d.beat, S.SV.gold, S.SV.bless, S.SV.coll, S.SV.xp, S.SV.lv, S.SV.oil]); }) !== o || await ev(() => TT.SH.P?.k === 'boon'));
    }
  }
  console.log(id, 'checks', n, bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', id, e.message.slice(0, 600)); process.exit(1); });
