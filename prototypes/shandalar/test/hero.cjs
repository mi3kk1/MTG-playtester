// Classes, the path of a commander, champions, deeds and the workshop: node test/hero.cjs [story]
process.env.CLASSES = 1;
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'shandalar', OUT = process.env.OUT || '/tmp/shandalar'; let bad = 0; const A = (n, ok, x = '') => { if (!ok) bad++; if (!ok || process.env.V) console.log(ok ? 'ok  ' : 'FAIL', n, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 400)));
  const ev = (f, a) => pg.evaluate(f, a), x = (n, m = '') => pg.locator(`#shw [data-x="${n}"]${m}`).first().click(), shot = async n => (await pg.waitForTimeout(700), pg.screenshot({ path: `${OUT}/h_${id}_${n}.png` }));
  const text = async n => { const t = await pg.locator('#shp').innerText(); A(`text ${n}`, !/undefined|NaN|\[object|null/.test(t), t.match(/.{0,60}(undefined|NaN|\[object|null).{0,40}/)?.[0]); };
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin');
  await ev(() => {
    const S = TT.SH, find = TT.E('find'); S.grace = 1e9; S.SV.up = 0; for (let i = 0; i < 9 && S.P; i++) S.close();
    globalThis.shut = () => { S.SV.pend = null; S.SV.up = 0; S.SV.trial = S.SV.bless2 = null; S.SV.lv = 1; S.SV.xp = 0; for (let i = 0; i < 12 && S.P; i++) { S.SV.up = 0; S.SV.trial = S.SV.bless2 = null; S.close(); } };
    globalThis.calm = () => { shut(); Object.assign(S.SV, { perks: {}, items: [], bless: [], bless2: null, relic: null, lords: {}, al: {}, oil: 0, gold: 500, food: 300, t: 0.5, wins: 12, cx: {}, cls: null, title: '-', deeds: Object.fromEntries(Object.keys(S.deedsNow()).map(k => [k, 1])), dun: null, quests: [], fate: [], fought: S.SV.day, beaten: 0 }); };
    globalThis.OLD = JSON.parse(JSON.stringify(S.SV.deck)); globalThis.ALL = TT.E('NAMES').filter(S.canMake);
    // a legal deck in five colors around the cards that pass
    globalThis.deckOf_ = (ok, n) => { const L = ALL.filter(k => ok(find(k))).slice(0, n), F = ALL.filter(k => { const c = find(k); return !c.cr && c.inst && !L.includes(k); }).slice(0, Math.min(10, 60 - L.length)), m = 99 - L.length - F.length; return { cmd: 'Tazri, Beacon of Unity', cards: [...L, ...F].map(k => [k, 1]).concat(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].map((k, i) => [k, Math.floor(m / 5) + (i < m % 5 ? 1 : 0)])) }; };
  });
  const duel = async (p = {}) => { await ev(p => { const S = TT.SH; S.open({ k: 'meet', id: S.FOES.find(f => f.tier === (p.tier || 1) && !f.army).id, seed: 5, ch: p.ch }); }, p); await text('meet'); if (p.shot) await shot(p.shot); await x('fight'); await pg.waitForSelector('.game'); return ev(() => { const G = TT.E('G'); return { n: G.players.length, life: G.players[0].life, foe: G.players[1].life, hand: G.players[0].hand.length, gy: G.players[0].gy.length, pois: G.players[0].pm?.poison || 0, venom: G.players[1].pm?.poison || 0, bf: G.players[0].bf.map(c => c.k || 'tok'), foebf: G.players[1].bf.map(c => c.k || 'tok') }; }); };
  const win = async () => { await ev(() => TT.E(`G.prompts=[];act(()=>{for(const p of G.players.slice(1))lose(p,'test')})`)); await pg.waitForTimeout(100); await pg.click('[data-x=duelEnd]'); await text('result'); };
  // ---------- classes ----------
  await ev(() => calm()); await ev(() => { TT.SH.SV.deck = deckOf_(c => !c.cr && c.sorc, 5); }); A('no class without a plan', await ev(() => TT.SH.clsNow()) === null); await ev(() => TT.SH.open({ k: 'hero' })); await text('hero without class'); await ev(() => calm());
  const zero = await duel(); await win(); const boss = await ev(() => TT.SH.LORDS[0].id);
  const KIN = { necro: 'Zombie', blood: 'Vampire', medium: 'Spirit', marshal: 'Soldier', chief: 'Goblin', druid: 'Elf', pack: 'Wolf', thief: 'Rogue', priest: 'Cleric', dragon: 'Dragon', tide: 'Merfolk', guide: 'Ally', oil: 'Phyrexian', storm: 'Elemental', captain: 'Human' };
  const mine = await ev(() => Object.keys(TT.SH.CLS));
  if (id === 'shandalar') for (const k of mine) {
    await ev(([k, t]) => { calm(); const S = TT.SH; S.SV.deck = deckOf_(k === 'mage' ? c => c.sorc : k === 'smith' ? c => c.t.includes('Artifact') && !c.cr && !c.land : k === 'weaver' ? c => c.t.includes('Enchantment') && !c.cr : k === 'tamer' ? c => c.cr && +c.p >= 5 : c => c.cr && c.t.split(' ').includes(t), S.CLS[k][2]); S.SV.cls = k; }, [k, KIN[k]]);
    A(`${k}: the deck makes the class`, await ev(k => TT.SH.clsOpen().includes(k) && TT.SH.clsNow() === k, k), await ev(k => TT.SH.CLS[k][3](), k)); A(`${k}: rank I`, await ev(k => TT.SH.clsRank(k), k) === 1);
    for (const n of [4, 14]) { await ev(([k, n]) => (TT.SH.SV.cx = { [k]: n }), [k, n]); await duel(); await win(); A(`${k}: rank rises after ${n + 1}`, await ev(([k, n]) => TT.SH.SV.cx[k] === n + 1 && TT.SH.clsRank(k) === (n === 4 ? 2 : 3) && TT.SH.P.hero?.some(t => t.includes(TT.SH.CLS[k][0])), [k, n])); await ev(() => shut()); }
    const r = await duel(), P = await ev(k => TT.SH.CLS[k][4].map(q => q[1]), k), sum = q => P.reduce((a, p) => a + (!p.if && p[q] ? +p[q] || 1 : 0), 0);
    A(`${k}: life`, r.life === zero.life + sum('life'), [r.life, zero.life]); A(`${k}: enemy`, r.foe === zero.foe - sum('foe'), [r.foe, zero.foe]);
    const cards = P.filter(p => p.card && !p.if).map(p => p.card), toks = P.filter(p => p.tok && !p.if).length; A(`${k}: table`, cards.every(c => r.bf.includes(c)) && r.bf.filter(c => c === 'tok').length === toks && r.bf.length === cards.length + toks + sum('land'), r.bf.join());
    A(`${k}: hand, grave, venom`, r.hand === 7 + sum('extra') && r.gy === sum('grave') && r.venom === sum('venom'), JSON.stringify(r)); await win(); await ev(() => { shut(); TT.SH.open({ k: 'hero' }); }); await text(`hero ${k}`); if (k === 'necro') await shot('hero');
  }
  // ---------- champions ----------
  await ev(() => { calm(); TT.SH.SV.deck = OLD; TT.SH.SV.cls = null; }); const base = await duel(); await win(); const g0 = await ev(() => TT.SH.P.gold);
  for (let i = 0; i < 8; i++) {
    await ev(() => calm()); const c = await ev(i => TT.SH.champAt(i), i), ae = await ev(() => TT.SH.SV.ae || 0), r = await duel({ ch: i, shot: i === 0 ? 'champ' : '' });
    A(`${c.n}: ${c.x}`, r.n === (c.twin ? 3 : 2) && r.foe === base.foe + (c.life || 0) && (!c.card || r.foebf.includes(c.card)) && r.foebf.length === base.foebf.length + (c.card ? 1 : 0) + (c.tok?.length || 0) && r.pois === base.pois + (c.pois || 0), JSON.stringify(r)); await win();
    A(`${c.n}: better reward`, await ev(([ae, g]) => TT.SH.SV.ae === ae + 8 && TT.SH.P.gold > g && TT.SH.P.pick.length > 1 && !TT.SH.P.pick.some(n => TT.SH.rarity(n) > 2), [ae, g0]), await ev(() => JSON.stringify(TT.SH.P.pick.map(n => [n, TT.SH.rarity(n)])))); if (!i) await shot('champwon');
  }
  await ev(() => calm()); A('champions appear on the road, but not too often', await ev(() => { let n = 0, m = 0; for (let i = 0; i < 40000 && n < 600; i++) { TT.SH.mobs.length = 0; TT.SH.spawn(); if (TT.SH.mobs[0]) n++, m += TT.SH.mobs[0].ch != null; } TT.SH.mobs.length = 0; return n > 100 && m / n > 0.06 && m / n < 0.2; }));
  // ---------- the path of the commander ----------
  await ev(() => { calm(); TT.SH.SV.path = {}; }); const cmd = await ev(() => TT.SH.SV.deck.cmd);
  for (let i = 0; i < 3; i++) { await duel(); await win(); if (i < 2) await ev(() => { TT.SH.SV.pend = null; TT.SH.SV.up = 0; TT.SH.close(); }); }
  const prize = async i => { await ev(() => { TT.SH.SV.pend = null; TT.SH.SV.up = 0; TT.SH.SV.lv = 1; TT.SH.SV.xp = 0; TT.SH.close(); }); A(`trial ${i + 1} is told`, await ev(i => TT.SH.P?.k === 'trial' && TT.SH.P.i === i && TT.SH.P.cards.length === 3, i), await ev(() => JSON.stringify(TT.SH.P))); await text('trial'); await shot('trial' + i); const n = await ev(() => TT.SH.P.cards[0]); await x('trialc'); A('the card is yours', await ev(n => TT.SH.SV.coll.includes(n) && !TT.SH.SV.trial, n)); };
  await prize(0);
  await ev(() => { const S = TT.SH, c = TT.E('find')(S.SV.deck.cmd).ci[0] || ''; globalThis.t2 = c; calm(); }); await duel();
  A('the second trial is not a gift', await ev(() => !TT.SH.TRIALS(TT.SH.SV.deck.cmd)[1][3]({ cr: 0, hand: 0, gy: 0, rounds: 99, big: 0, art: 0 })));
  await ev(() => { const p = TT.E('G').players[0]; for (let i = 0; i < 6; i++) p.bf.push({ ...p.lib.find(c => TT.E('find')(c.k).land), id: TT.E('G').nid++ }); const cr = p.lib.filter(c => TT.E('find')(c.k).cr).slice(0, 6); cr.forEach(c => { p.lib.splice(p.lib.indexOf(c), 1); c.p1 = 9; p.bf.push(c); }); while (p.gy.length < 7) p.gy.push(p.lib.pop()); });
  await win(); await prize(1); A('the path gives cards, not strength', await ev(() => { calm(); return TT.SH.bon('life', { strong: 1 }); }) === 0);
  await ev(() => calm()); await duel({ tier: 3 }); await win(); A('the third trial needs the commander', await ev(() => !TT.SH.SV.trial)); await ev(() => calm()); await duel({ tier: 3 }); await ev(() => { const p = TT.E('G').players[0]; p.bf.push(p.cmd.pop()); }); await win(); await prize(2);
  await ev(() => calm()); const leg = await duel(); A('a finished path gives no head start', leg.bf.length === base.bf.length && leg.life === base.life, leg.bf.join()); await win();
  // ---------- deeds ----------
  await ev(() => { calm(); TT.SH.SV.deeds = {}; TT.SH.SV.title = null; TT.SH.SV.wins = 9; }); await duel(); await win(); A('a title after ten victories', await ev(() => TT.SH.SV.deeds.t_duel && TT.SH.SV.title && TT.SH.P.hero.some(t => /the Duelist/.test(t)))); await shot('title');
  const rich = { life: 2, rounds: 4, big: 20, cr: 20, cd: 30, cast: 5, gy: 40, hand: 5, oil: 0 };
  for (const k of await ev(() => Object.keys(TT.SH.deedsNow()))) {
    const r = await ev(([k, rich]) => { const S = TT.SH, t = S.deedsNow()[k], V = S.SV; calm(); V.deeds = { [k]: 1 }; V.title = null; const a = S.heroParts().length; V.title = k; const b = S.heroParts().length;
      const keep = JSON.stringify(V), f0 = S.FOES[0], poor = { life: 20, rounds: 9, big: 2, cr: 1, cd: 0, cast: 0, gy: 3, hand: 1, oil: 2 }; Object.assign(V, { wins: 1, champs: 0, path: {}, coll: V.coll.slice(0, 50), made: 0, qdone: 0, lords: {}, done: {}, beat: {} }); const no = !!t.ok(poor, f0, {}, { night: false });
      Object.assign(V, { wins: 50, champs: 9, path: Object.fromEntries('abcde'.split('').map(q => [q, { i: 3, n: 0 }])), coll: Array(300).fill('Opt'), made: 20, qdone: 20, lords: { W: 1, U: 1, B: 1, R: 1, G: 1 }, done: Object.fromEntries(S.W0.sites.filter(s => s.type === 'ruin').map(s => [s.id, 1])), beat: Object.fromEntries(S.FOES.map(f => [f.id, 9])) });
      const dr = { cmd: 'Shivan Dragon', tier: 3 }, yes = !!t.ok(rich, dr, {}, { night: true }) || !!t.ok({ ...rich, rounds: 20, life: 25 }, dr, {}, { night: true }); const back_ = JSON.parse(keep); for (const q in V) if (!(q in back_)) delete V[q]; Object.assign(V, back_); return { add: b - a, no, yes, x: t.x }; }, [k, rich]);
    A(`${k}: ${r.x}`, r.add === 0 && !r.no && r.yes, JSON.stringify(r));
  }
  await ev(() => { calm(); TT.SH.open({ k: 'hero' }); }); await x('title_'); A('title worn', await ev(() => TT.SH.SV.title !== '-')); await x('title_', '[aria-pressed=true]'); A('title taken off', await ev(() => TT.SH.SV.title === '-')); await pg.evaluate(() => document.querySelector('.ztit').scrollIntoView()); await shot('titles');
  // a defeat that could be undone, but is accepted
  await ev(() => { calm(); TT.SH.SV.perks = { e_time: 1 }; TT.SH.SV.rew = -9; }); await duel(); await ev(() => TT.E(`G.prompts=[];act(()=>lose(G.players[0],'test'))`)); await pg.click('[data-x=duelEnd]'); await x('accept'); await x('take'); A('an accepted defeat ends', await ev(() => !TT.SH.SV.duel && !TT.SH.SV.pend));
  // ---------- the workshop ----------
  await ev(() => { calm(); const S = TT.SH; S.SV.seen = []; S.SV.ae = 0; }); await duel(); await ev(() => { const e = TT.E('G').players[1]; e.bf.push(e.lib.find(c => TT.SH.canMake(c.k) && !TT.SH.SV.coll.includes(c.k))); TT.E('render()'); }); await win(); A('a recipe from the enemy', await ev(() => TT.SH.SV.seen.length === 1 && TT.SH.P.recipes === 1), await ev(() => TT.SH.SV.seen.join()));
  await ev(() => { calm(); const S = TT.SH; S.SV.coll.push(...ALL.filter(n => !S.SV.coll.includes(n)).slice(0, 30)); S.open({ k: 'town', s: S.W0.sites.find(s => s.type === 'town').id, tab: 'shop' }); }); await text('workshop'); await x('wkall'); A('too poor to make', await pg.locator('#shw .shoff [data-x=wkmake]').count() > 0);
  await x('wkt', '[data-i=break]'); await text('break'); await shot('break'); const [n0, a0] = await ev(() => [TT.SH.SV.coll.length, TT.SH.SV.ae]); await x('wkbreak'); A('one card becomes aether', await ev(([n, a]) => TT.SH.SV.coll.length === n - 1 && TT.SH.SV.ae > a, [n0, a0]));
  if (await pg.locator('#shw [data-x=wkmany]').count()) { const d0 = await ev(() => JSON.stringify(TT.SH.SV.deck)); await x('wkmany'); await x('wkmany'); A('many at once, decks stay', await ev(d => JSON.stringify(TT.SH.SV.deck) === d && TT.SH.SV.deck.cards.every(([n]) => /^(Plains|Island|Swamp|Mountain|Forest|Wastes)$/.test(n) || TT.SH.SV.coll.includes(n)), d0)); }
  await ev(() => { TT.SH.SV.ae = 200; TT.SH.SV.seen.push(...ALL.filter(n => !TT.SH.SV.coll.includes(n)).slice(0, 25)); }); await x('wkt', '[data-i=make]'); await shot('make'); const nm = await pg.locator('#shw [data-x=wkmake]').first().getAttribute('data-n'); await x('wkmake'); A('made it', await ev(n => TT.SH.SV.coll.includes(n) && TT.SH.SV.ae < 200, nm)); A('no treasure from a workshop', await ev(() => ALL.every(n => TT.SH.rarity(n) < 3)));
  await ev(() => { calm(); TT.SH.open({ k: 'hero' }); }); await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(200); await shot('phone'); A('phone: nothing sticks out', await ev(() => document.querySelector('#shp .pan').scrollWidth <= document.querySelector('#shp .pan').clientWidth + 1)); await ev(() => shut()); await pg.waitForTimeout(300); await shot('phonemap');
  console.log(id, bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ABORT', id, e.message, e.stack.split('\n').filter(l => /hero.cjs/.test(l)).join()); process.exit(1); });
