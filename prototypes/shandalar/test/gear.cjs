// Equipment: slots, sets, the smith, what every weapon and every armor does at the table, and the rules of the great enemies: node test/gear.cjs ID
const enter = require('./enter.cjs'), { chromium } = require('./pw.cjs'), path = require('path');
const id = process.argv[2] || 'shandalar'; let bad = 0, runs = 0; const A = (n, c, x = '') => { runs++; if (!c) bad++; if (!c || process.env.V) console.log(c ? 'ok  ' : 'FAIL', id, n, x); };
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); pg.setDefaultTimeout(6000);
  await pg.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort())); pg.on('pageerror', e => A('page error', false, e.stack.slice(0, 500)));
  const ev = (f, a) => pg.evaluate(f, a), x = (n, m = '') => pg.locator(`#shw [data-x="${n}"]${m}`).first().click();
  const text = async n => { const t = await ev(() => document.querySelector('#shp')?.innerText || ''); A('text ' + n, t && !/undefined|NaN|\[object|null|\{\d/.test(t), t.slice(0, 300)); return t; };
  await pg.goto('file://' + path.resolve(__dirname, '../dist/test.html')); await enter(pg); await x('pick', `[data-i=${id}]`); await x('new'); await x('begin');
  const calm = () => ev(() => { const S = TT.SH; Object.assign(S.SV, { pend: null, up: 0, due: [], kept: null, trial: null, bless2: null }); for (let i = 0; i < 9 && S.P; i++) S.close(); S.grace = 1e9; });
  const bare = () => ev(() => Object.assign(TT.SH.SV, { items: [], gear: {}, forge: {}, relic: null, lords: {}, bless: [], gold: 3000, food: 200, perks: {}, oil: 0, ink: {}, t: 0.5 }));
  await calm(); await bare();
  // ---------- the slots ----------
  const I = await ev(() => TT.SH.itemIds()); A('nine pieces in a world', I.length === 9, I.join());
  const s1 = await ev(I => { const S = TT.SH; S.getItem(I[0]); S.getItem(I[3]); return [S.worn().join(), S.setCount()]; }, I); A('the first weapon is put on, the second waits', s1[0] === I[0], JSON.stringify(s1));
  const s2 = await ev(I => { const S = TT.SH; S.getItem(I[1]); const a = JSON.stringify(S.boonParts().map(p => p[2])); S.getItem(I[2]); return [a, S.worn().length, JSON.stringify(S.boonParts().map(p => p[2])), S.SETS[S.ITEMS[I[0]].set].n]; }, I);
  A('two pieces, one set bonus', s2[0].split(`"${s2[3]}"`).length === 2, s2.join(' | ')); A('three pieces, two', s2[1] === 3 && s2[2].split(`"${s2[3]}"`).length === 3, s2.join(' | '));
  A('it shows on the figure', await ev(() => /^walker~.+#.+~.+#.+~boots#/.test(TT.SH.gearFig())), await ev(() => TT.SH.gearFig()));
  await ev(() => TT.SH.open({ k: 'bag' })); await text('bag'); await x('wear', `[data-i="${I[3]}"]`); A('changed', (await ev(() => TT.SH.SV.gear.w)) === I[3]); await x('wear', `[data-i="${I[3]}"]`); A('taken off', !(await ev(() => TT.SH.SV.gear.w))); await calm();
  // ---------- the smith ----------
  await ev(() => { const S = TT.SH; S.open({ k: 'town', s: S.W0.sites.find(s => s.type === 'town' && !S.SV.held[s.id]).id, tab: 'shop' }); }); await text('smith');
  const g0 = await ev(() => TT.SH.SV.gold), t0 = await ev(i => TT.SH.ITEMS[i].x, I[0]); await x('forge', `[data-i="${I[0]}"]`); A('better for gold', await ev(([i, t]) => TT.SH.forged(i) === 1 && TT.SH.ITEMS[i].x !== t && / \+1$/.test(TT.SH.ITEMS[i].n), [I[0], t0]) && (await ev(() => TT.SH.SV.gold)) < g0); await x('forge', `[data-i="${I[0]}"]`); A('twice, then no more', (await pg.locator(`#shw [data-x=forge][data-i="${I[0]}"]`).count()) === 0);
  await x('gsell', `[data-i="${I[3]}"]`); A('sold', await ev(i => !TT.SH.SV.items.includes(i), I[3])); await calm();
  // ---------- every weapon and every armor at the table ----------
  await bare(); await ev(() => { const S = TT.SH; S.open({ k: 'meet', id: S.FOES.find(f => f.tier === 1).id, seed: 5 }); }); await x('fight'); await pg.waitForSelector('.game');
  const HOOK = await ev(() => Object.entries(TT.SH.GEFF).filter(([, e]) => e.on).map(([k, e]) => [k, e.on, e.v]));
  const state = () => ev(() => TT.E(`(()=>{const [p,q]=G.players;return {life:p.life,foe:q.life,hand:p.hand.length,fp:q.pm?.poison||0,mine:p.bf.map(i=>[i.k,i.p1||0,i.sick?1:0]),his:JSON.stringify(q.bf.map(i=>[i.k,i.tap?1:0,i.ct]))}})()`));
  const DO = {
    cr: `G.players[0].bf.push(Object.assign(mk('Grizzly Bears',0),{sick:1}))`, cmd: `G.players[0].bf.push(Object.assign(mk(TT.SH.SV.deck.cmd,0),{sick:1}))`, blood: `G.players[1].life-=2`, kill: `G.players[1].gy.push(mk('Hill Giant',1))`, mourn: `G.players[0].gy.push(mk('Grizzly Bears',0))`,
    turn: `G.turns=11`, hurt: `G.players[0].life-=4`, low: `G.players[0].life=9`
  };
  const SEE = {
    whet: (a, z, v) => z.mine.filter(q => q[1] === 1).length === v, rush: (a, z, v) => z.mine.filter(q => q[0] === 'Grizzly Bears' && !q[2]).length === v, cut: (a, z, v) => z.foe === a.foe - 2 * 4 - v, sting: (a, z, v) => z.foe === a.foe - 2 * 4 - v && z.fp === 1,
    reap: (a, z, v) => z.foe === a.foe - v && z.life === a.life + v, lead: (a, z, v) => z.foe === a.foe - v, pin: (a, z) => a.his !== z.his, catch: (a, z, v) => z.life === a.life - 16 + v, stand: (a, z, v) => z.life === 9 || z.life === 9 + v, grip: (a, z) => z.hand === a.hand + 1, mourn: (a, z, v) => z.life === a.life + 2 * v
  };
  for (const [k, on, V] of HOOK) for (const lv of [0, 2]) {
    const has = await ev(([k, lv]) => { const S = TT.SH, i = Object.keys(S.ITEMS).find(i => S.ITEMS[i].e === k); if (!i) return 0; Object.assign(S.SV, { items: [i], gear: { [S.ITEMS[i].slot]: i }, forge: { [i]: lv } }); return 1; }, [k, lv]);
    if (!has) { A(`somebody makes ${k}`, false); continue; }
    await ev(() => TT.E(`(()=>{clearTimeout(timer);const [p,q]=G.players;G.over=null;G.prompts=[];G.stack=[];G.tasks=[];p.tr=[];q.tr=[];p.life=40;q.life=40;p.bf=[mk('Forest',0)];q.bf=[mk('Hill Giant',1)];p.gy=[];q.gy=[];q.pm={};G.shE=undefined;G.active=0;G.mine=1;G.turns=1;U.mode=null;U.dlg=null;U.run=null;undo=[];render()})()`));
    const a = await state(); let z;
    for (let n = 0; n < 4; n++) { await ev(c => TT.E(`(()=>{clearTimeout(timer);${c};render()})()`), on === 'low' && n ? '0' : DO[on]); await pg.waitForTimeout(45); }
    z = await state(); A(`${k} +${lv}`, SEE[k](a, z, V[lv]), JSON.stringify([V[lv], a, z])); A(`game goes on after ${k}`, await ev(() => !TT.E('G').fault && !TT.E('G').over)); A(`${k} leaves no step to go back to`, (await ev(() => TT.E('undo.length'))) === 0);
  }
  // ---------- the rule of every great enemy ----------
  await bare(); const LW = await ev(() => Object.entries(TT.SH.LAWOF[TT.SH.ST.id]).map(([k, w]) => [k, w.e || 0, w.on || '', w.x]));
  A('every lord has a rule', LW.length === 5 + await ev(() => TT.SH.ST.lasts.length), LW.length); A('all are different', new Set(LW.map(q => q[3])).size === LW.length);
  for (const [k, e, on, txt] of LW) {
    await ev(k => { const S = TT.SH; TT.E(`(()=>{clearTimeout(timer);const [p,q]=G.players;TT.SH.SV.duel.foes=['${k}'];G.over=null;G.prompts=[];G.stack=[];G.tasks=[];for(const z of [p,q]){z.tr=[];z.life=40;z.gy=[];z.ex=[];z.pm={poison:1};z.hand=[];while(z.lib.length<30)z.lib.push(mk('Forest',z.i))}p.hand=[mk('Forest',0)];p.bf=['Forest','Forest','Forest','Forest','Forest','Forest'].map(n=>mk(n,0)).concat([Object.assign(mk('Grizzly Bears',0),{p1:1}),mk('Hill Giant',0),mk('Elvish Mystic',0)]);q.bf=['Forest','Forest','Forest','Forest','Forest'].map(n=>mk(n,1)).concat([mk('Hill Giant',1),mk('Grizzly Bears',1)]);G.shE=undefined;G.shW=undefined;G.shP=1;G.shR={};G.active=0;G.mine=1;G.turns=1;U.mode=null;U.dlg=null;U.run=null;undo=[];document.querySelector('#zrl')?.remove();if('${k}'==='lordU'&&TT.SH.ST.id==='innistrad')p.gy=[mk('Hill Giant',0),mk('Shock',0),mk('Grizzly Bears',0)];render()})()`); }, k);
    const full = () => ev(() => TT.E(`JSON.stringify(G.players.map(p=>[p.life,p.hand.length,p.gy.map(i=>i.k).join(),p.ex.length,p.pm?.poison||0,p.lib.length,p.bf.map(i=>[i.k||i.t,i.p1,i.tap,i.ct])]))`));
    A(`${k}: the rule hangs over the table`, (await pg.locator('#zrl').count()) === 1 && (await pg.locator('#zrl p').innerText()) === txt, await pg.locator('#zrl').innerText().catch(() => '-'));
    const go = c => ev(c => TT.E(`(()=>{clearTimeout(timer);${c};render()})()`), c), seen = [];
    if (e) { for (let r = 1; r <= 12; r++) { const a = await full(); if (k === 'lordB' && id === 'zendikar' && r > 1) await go(`G.players[0].bf.push(mk('Forest',0));G.players[0].tapx=0`); const b0 = await full(); await go(`G.active=0;G.turns=${2 * r - 1};G.prompts=[];U.dlg=null;U.mode=null`); await pg.waitForTimeout(40); const z = await full(); if (z !== b0) seen.push(r); await go('0'); await pg.waitForTimeout(15); A(`${k}: once per round`, (await full()) === z); if (process.env.V && z !== b0) console.log(k, r, b0.slice(0, 260), '\n   ', z.slice(0, 260)); } A(`${k}: ${txt}`, seen.length > 0 && seen.every(r => r % e === 0), seen.join()); }
    else { const a = await full(); await go(on === 'gy' ? `G.players[1].gy.push(mk('Hill Giant',1))` : 'G.players[1].life-=3'); await pg.waitForTimeout(50); const z = await full(); await go('0'); A(`${k}: ${txt}`, z !== a && JSON.parse(z)[1].join() !== JSON.parse(a)[1].join(), z.slice(0, 200)); const m = await full(); await go(on === 'gy' ? `G.players[0].gy.push(mk('Shock',0),mk('Hill Giant',0))` : 'G.players[0].life-=3'); await pg.waitForTimeout(40); const y = JSON.parse(await full()), n = JSON.parse(m); A(`${k}: once per round`, on === 'gy' ? y[0][1] === n[0][1] && y[0][6].length === n[0][6].length : y[0][0] === n[0][0] - 3 && y[0][6].length === n[0][6].length, JSON.stringify([n[0], y[0]]).slice(0, 300)); }
    A(`${k}: the game goes on`, await ev(() => !TT.E('G').fault && !TT.E('G').over));
  }
  console.log(id, runs, 'equipment checks;', bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', id, e.message.slice(0, 600)); process.exit(1); });
