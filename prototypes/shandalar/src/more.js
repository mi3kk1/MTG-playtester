// Ruins and castles from the inside, roadside encounters, levels and the rival. Uses the names of game.js, which follows.
const perk = k => SV.perks?.[k] || 0;
const inDun = () => SV?.dun || null;
const xpNeed = lv => 25 + 20 * lv;
function addXp(n) {
  SV.xp += n;
  while (SV.xp >= xpNeed(SV.lv)) {
    SV.xp -= xpNeed(SV.lv);
    SV.lv++;
    SV.up++;
  }
}
const prc = n => Math.max(1, Math.round(C.price(n) * (1 - Math.min(0.4, bon('price'))) * (P?.k === 'town' ? repCut(siteOf(P.s).c) : 1)));
const itemPrice = i => Math.round(ITEMS[i].g * (1 - Math.min(0.4, bon('price'))) * (1 - bon('itemcut')));
const bribeOf = f => f.tier * (bon('bribe') ? 20 : 40);
const spares = () => { const u = new Set([SV.deck, ...(SV.slots || [])].filter(Boolean).flatMap(d => [d.cmd, ...d.cards.map(x => x[0])])); return SV.coll.filter(n => !u.has(n)); };

// ---------- the rival, your reflection and other special opponents ----------
function special(id) {
  if (id.startsWith('rival')) {
    const n = +id.slice(5), st = RIVAL.cmd ? [RIVAL.cmd, RIVAL.tribe] : STARTERS[(SV.start + 7) % STARTERS.length];
    return { id, n: RIVAL.n, home: 'X', tier: n + 1, life: RIVAL.life[n], cmd: st[0], tribe: st[1], look: RIVAL.look, say: RIVAL.say[n], learn: 1, note: n && learned().length ? LEARN[learned()[0]].say : '' };
  }
  if (id === 'self') return { id, n: 'Your Reflection', home: 'X', tier: 2, life: maxLife(), cmd: SV.deck.cmd, own: 1, look: { ...hero, fig: 'walker-mirror', body: '#8fb7d9', cape: '#5a6f8f', hair: '#dff2ff', skin: '#cfe7ff' }, say: 'Everything you know, I know as well.' };
  return null;
}
function rivalCheck() {
  const n = SV.riv.n;
  if (n > 3 || SV.wins < SV.riv.at || mobs.some(m => m.f.id.startsWith('rival')) || Math.random() > 0.2) return;
  const a = Math.random() * 6.283, x = me.x + Math.cos(a) * 10, y = me.y + Math.sin(a) * 8, i = Math.floor(y) * WORLD.N + Math.floor(x);
  if (x < 2 || y < 2 || x > WORLD.N - 3 || y > WORLD.N - 3 || !free(x, y) || !W.reach[i]) return;
  const f = foeOf('rival' + n);
  mobs.push({ x, y, f, look: f.look, dir: null, turn: 9, sp: 1.4, fast: 5.6, far: 16, seed: (Math.random() * 1e9) | 0 });
  toast('Someone is calling your name.', 'bad');
  SND.fx('alert');
}

// ---------- inside ----------
const pickFoe = (r, t, c, not) => { const L = FOES.filter(f => f.tier === t && f.home.includes(c) && !not.includes(f.id)); const A = FOES.filter(f => f.tier === t && !not.includes(f.id)); return r.pick(L.length ? L : A.length ? A : FOES).id; };
function dunFoes(s, fl = 0) {
  const r = C.rng(C.hash(SV.seed + s.id + 'd' + (fl || ''))), castle = s.type === 'castle', vault = s.type === 'vault', leg = legOf(s), G_ = [];
  for (const t of leg ? [[2, 1, 2], [2, 2, 2], [2, 3, 2], [3, 2, 3]][fl] : vault ? [[3, 2, 2], [2, 3, 2]][fl] : castle ? [[2, 2, 3], [2, 3, 2]][fl] : [[1, 1, 2], [2, 1, 2], [2, 2, 1]][fl]) G_.push(pickFoe(r, t, s.c, G_));
  return { guards: G_, st: pickFoe(r, 3, s.c, G_), boss: leg ? leg.foe.id : vault ? 'ward' + s.c : castle ? LORDS.find(l => l.c === s.c).id : pickFoe(r, 3, s.c, G_) };
}
function openDun() {
  const d = SV.dun, s = siteOf(d.s), fl = (d.fl ??= 0), p = planOf(s, fl);
  W = WORLD.dungeon(C.hash(SV.seed + s.id + (fl || '')) % 1e6, s.c, s.type, p);
  W.events = deepEvents(s, fl, p, W);
  if (p.lock === 'hidden') W.keyIn = C.hash(SV.seed + s.id + fl + 'k') % W.chests.length;
  R = WORLD.renderer(W);
  if (d.key) unseal();
  const F = dunFoes(s, fl), add = (id, p, gi) => { const f = foeOf(id); mobs.push({ x: p.x, y: p.y, hx: p.x, hy: p.y, f, look: f.look, gi, dir: null, turn: 0, sp: 1.4, fast: 3.2, seed: C.hash(s.id + gi + (fl || '') + SV.seed) }); };
  mobs = [];
  W.guards.forEach(g => { if (!d.beat.includes(g.i)) add(F.guards[g.i], g, g.i); });
  if (p.last && !d.beat.includes('boss')) add(F.boss, W.boss, 'boss');
  if (p.omen === 'hunt' && !d.beat.includes('st')) add(F.st, { x: W.far[0], y: W.far[1] }, 'st');
}
function unseal() { for (let i = 0; i < W.ter.length; i++) if (W.ter[i] === WORLD.GATE) W.ter[i] = 4; }
function enterDun(s) {
  const old = SV.duns?.[s.id], keep = old && s.type === 'castle' && SV.day - old.day < 3, back = old && !keep && !old.beat.includes('boss') && SV.day - old.day < 3 ? old : null; // for three days you find your way back to the floor where you were
  SV.dun = keep ? { ...old, out: [...SV.pos] } : { s: s.id, day: SV.day, out: [...SV.pos], fl: back?.fl || 0, bag: 0, boons: back?.boons || [], foe: back?.foe || 0, weak: back?.weak || 0, way: back?.way || 0, last: back?.last || [], down: back?.down || 0, note: back?.note || 0, lev: 0, beat: [], chests: back?.chests || [], used: back?.used || {}, fog: {}, key: 0, mod: 0, curse: 0, hp: s.type === 'castle' ? null : maxLife() };
  openDun();
  SV.pos = [...W.start];
  cam = { x: SV.pos[0], y: SV.pos[1] };
  lastIn = 'exit';
  grace = 1;
  reveal();
  SND.fx('door');
  curtain();
  save();
  P = null;
  // levers and doors that were opened before stay open
  if (back) for (const e of W.events) if (EV[e.k].lever && SV.ev[e.id]) SV.dun.lev++;
  if (back && (SV.dun.lev > 1 || (planNow().lock === 'rune' && W.events.some(e => EV[e.k].rune && SV.ev[e.id])) || (W.keyIn != null && SV.dun.chests.includes(W.keyIn)))) SV.dun.key = 1, unseal();
  panel();
  hud(1);
  if (keep) toast('The guards you defeated are still gone.');
  else if (back?.fl) toast(`Your rope still hangs. You climb straight down to floor ${back.fl + 1}.`);
  open({ k: 'floor' });
}
function leaveDun(pos) {
  const d = SV.dun;
  if (!d) return;
  if (pos) d.bag = 0; else payLoot();
  (SV.duns ??= {})[d.s] = { ...d, out: undefined, day: SV.day };
  SV.pos = pos || d.out;
  SV.dun = null;
  W = W0;
  R = R0;
  mobs = [];
  cam = { x: SV.pos[0], y: SV.pos[1] };
  lastIn = pos ? lastIn : d.s;
  grace = 2;
  curtain();
  save();
}
const sight = (a, b) => { const n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) * 3); for (let i = 1; i < n; i++) if (WORLD.blocked(W, a.x + ((b.x - a.x) * i) / n, a.y - 0.1 + ((b.y - a.y) * i) / n)) return false; return true; };
// life of an opponent, including everything you did inside a castle or a ruin
function foeLife(f, d) {
  if (d?.kind === 'arena') return 40;
  if (f.own) return maxLife();
  let l = lifeFor(f);
  const u = inDun();
  if (u && (d?.gi != null || P?.k === 'guard')) l -= 3 * u.curse + (f.leg ? u.weak || 0 : f.tier === 4 ? 3 * ((u.down || 0) + u.beat.filter(x => typeof x === 'number').length) : 0);
  return Math.max(8, l - bon('foe', about(f, d)));
}
const lawOf = () => { const s = siteOf(SV.dun.s); return s.type === 'ruin' ? LAWS[planNow().omen === 'law' ? 'WUBRG'['WUBRG'.indexOf(s.c) + 2 - ('WUBRG'.indexOf(s.c) > 2 ? 5 : 0)] : s.c] : s.type === 'vault' ? vaultOf(s.c).law : null; };
const relicOf = gi => { const s = siteOf(SV.dun.s); return s.type === 'castle' && gi === 'boss' ? RELICS[s.c] : null; };
function dunChest(c) {
  const d = SV.dun, r = C.rng(C.hash(SV.seed + d.s + (d.fl || '') + c.id));
  d.chests.push(c.id);
  SND.fx('chest');
  const g = (60 + r.int(80)) * (1 + bon('chest')), [n] = C.loot(r, { ci: ci(), n: 1, rar: siteOf(d.s).type === 'vault' ? [0, 0, 3, 3] : C.CHEST.deep, not: SV.coll });
  const got = toBag(g * 0.55), key = W.keyIn === c.id && !d.key, card = n && r() < 0.6;
  if (card) gain(n);
  if (key) openGate('Under the gold lies the key to the sealed door.');
  open({ k: 'found', cards: card ? [n] : [], t: 'A chest', x: `${got} gold for your loot${card ? ' and a card' : ''}.${key ? ' And under it lies the key to the sealed door!' : ''}` });
  save();
}
function afterGuard(d, left) {
  const u = SV.dun;
  if (!u) return '';
  u.beat.push(d.gi);
  if (u.hp != null) u.hp = Math.max(5, Math.min(left + bon('rally'), maxLife() + 10));
  if (d.gi === 'boss' || d.gi === 'ev') return '';
  toBag(d.gi === 'st' ? 100 : 25);
  if (hasKey(d.gi)) { u.key = 1; return 'The guard drops a heavy key. The sealed door is open.'; }
  if (d.gi === 'st') return 'It is quiet again. Nothing follows you anymore.';
  return siteOf(u.s).type !== 'ruin' ? 'The master of this place loses 3 life for the final duel.' : '';
}

// ---------- roadside encounters ----------
const EV0 = [
  { n: 'The Dice Player', x: 'A folding table, two dice and a smile with a gold tooth. “Double or nothing, friend?”' },
  { n: 'A Merchant’s Wagon', x: '“You won’t find these in any town. Prices? For you, a quarter off.”' },
  { n: 'A Traveler by the Fire', x: 'Someone lies wrapped in a blanket next to a small fire. “Do you have something to eat? I can pay with what I know.”' },
  { n: 'The Idol', x: 'A stone face with two ruby eyes. The grass around it is dead.' },
  { n: 'The Mirror Gate', x: 'An arch filled with still water that stands upright. Your reflection does not move when you do. It has already drawn its cards.' },
  { n: 'The Wishing Fountain', x: 'Clear water, and thousands of coins on the ground.' },
  { n: 'The Sphinx', x: '“Three cards I name to you, traveler. Tell me which one costs the most mana, and my treasure is yours. Answer wrongly, and go.”' },
  { n: 'The Dueling Master', x: 'An old duelist sharpens a blade that needs no sharpening. “Your stance is sloppy. I can fix that.”' },
  { n: 'A Broken Cart', x: 'A cart with a shattered wheel, still loaded. Nobody is in sight.' },
  { n: 'The Blossom Tree', x: 'Its flowers glow a little. A sign says: “Give one, take one better.”' }
];
let EV = EV0;
const evArt = k => EV[k].s || k;
const evRng = p => C.rng(C.hash(SV.seed + 'ev' + p.i + (p.n || ''))); // p.n: how many times luck was already asked
const evEnd = (p, t, k = 'good') => { SV.ev[p.i] = 1; if (t) toast(t, k); save(); };
function riddle(p) {
  const r = evRng(p), L = [];
  for (const n of r.mix(C.CR.slice())) if (!L.some(m => find(m).cmc === find(n).cmc) && C.rarity(n) > 0) { L.push(n); if (L.length === 3) break; }
  return L;
}
function trades(p) {
  const r = evRng(p), S_ = r.mix(spares().filter(n => C.rarity(n) >= 0 && C.rarity(n) < 3)).slice(0, 4), out = [];
  for (const n of S_) { const q = C.rarity(n) + 1, rar = [0, 0, 0, 0]; rar[q] = 1; const [m] = C.loot(r, { ci: ci(), n: 1, rar, not: [...SV.coll, ...out.map(x => x[1])] }); if (m) out.push([n, m]); }
  return out;
}
const goods = p => C.loot(evRng(p), { ci: ci(), n: 4, rar: [0, 2, 5, 1.5], not: SV.coll });
const evBody = p => {
  const g = SV.gold, L = btn('close', 'Walk on');
  const own = evOwn(p);
  if (own) return `<div class="ac zcol">${own.map((o, i) => { const no = evNo(o); return btn('ev', `${o.t}<small>${o.d}${o.s && !no ? `. You give ${cheapest(o.s).map(esc).join(' and ')}` : ''}${typeof no === 'string' ? `. ${no}` : ''}</small>`, `data-i="own" data-q="${i}" ${no ? 'disabled' : ''}`, i ? '' : 'p'); }).join('')}${p.st || EV[p.e.k].must ? '' : L}</div>`;
  switch (p.e.k) {
    case 0: return `<p>${p.pot ? `There are ${coin(p.pot)} gold on the table.` : 'The stake is 50 gold.'}</p><div class="ac">${p.pot ? btn('ev', `Take the ${p.pot} gold`, 'data-i="take"', 'p') + btn('ev', `Roll for ${p.pot * 2}`, 'data-i="roll"') : btn('ev', 'Play for 50 gold', `data-i="roll" ${g < 50 ? 'disabled' : ''}`, 'p') + L}</div>`;
    case 1: return `<div class="gr zbig zfour">${p.goods.map(n => { const pr = Math.round(prc(n) * 0.75), h = owned(n); return tile(n, 'ev', { off: h || pr > g, at: `data-i="buy" data-g="${pr}"`, foot: h ? 'Bought' : `${coin(pr)} ${chip(C.rarity(n))}` }); }).join('')}</div><div class="ac"><span class="mon"><i class="go"></i>${g} gold</span>${btn('evdone', 'Walk on', '', 'p')}</div>`;
    case 2: return `<div class="ac zcol">${btn('ev', 'Share your food<small>10 food</small>', `data-i="share" ${SV.food < 10 ? 'disabled' : ''}`, 'p')}${btn('ev', 'Take the purse and run<small>Looks like easy money</small>', 'data-i="rob"')}${L}</div>`;
    case 3: return `<div class="ac zcol">${btn('ev', `Take the rubies<small>220 gold, but ${SV.forty ? 'you lose 40 food to rot' : 'you begin all duels with 1 less life'}</small>`, 'data-i="eyes"')}${btn('ev', 'Smash the idol<small>Whatever lives inside will not like it</small>', 'data-i="smash"', 'p')}${L}</div>`;
    case 4: return `<div class="ac zcol">${btn('ev', 'Fight your reflection<small>It plays your deck. You can win a rare card, and a defeat costs nothing</small>', 'data-i="self"', 'p')}${btn('ev', 'Step through the water<small>It comes out somewhere else in the world</small>', 'data-i="jump"')}${L}</div>`;
    case 5: return `<div class="ac zcol">${btn('ev', 'Throw in 30 gold and make a wish', `data-i="wish" ${g < 30 ? 'disabled' : ''}`, 'p')}${btn('ev', 'Fill your bottles<small>15 food</small>', 'data-i="drink"')}${L}</div>`;
    case 6: return `<div class="ac zcol">${p.cards.map(n => btn('ev', esc(n), `data-i="say" data-n="${esc(n)}"`)).join('')}${L}</div>`;
    case 7: return `<div class="ac zcol">${btn('ev', 'Take lessons<small>60 gold for 45 experience</small>', `data-i="learn" ${g < 60 ? 'disabled' : ''}`, 'p')}${btn('ev', 'Practice duel<small>30 experience if you win, and a defeat costs nothing</small>', 'data-i="spar"')}${L}</div>`;
    case 8: return `<div class="ac zcol">${btn('ev', 'Repair the wheel and wait<small>Takes a few hours</small>', 'data-i="fix"', 'p')}${btn('ev', 'Search the load<small>Someone may be watching</small>', 'data-i="loot"')}${L}</div>`;
    default: return `${p.tr.length ? `<div class="ac zcol">${p.tr.map(([a, b], i) => btn('ev', `Give ${esc(a)}<small>and receive ${esc(b)} (${C.RNAME[C.rarity(b)].toLowerCase()})</small>`, `data-i="swap" data-q="${i}" data-n="${esc(b)}"`)).join('')}` : '<p class="dim">You have no spare cards to give.</p><div class="ac zcol">'}${btn('ev', 'Shake the tree<small>20 food</small>', 'data-i="fruit"')}${L}</div>`;
  }
};
// what an encounter of a story does. e: {m: words, bad, gold, food, xp, life, oil, card/pick: rarities, reveal, jump, fight, p: [chance, then, else]}
// and from boons.js: bless, gift: an item, one: a card of this rarity, high: [won, lost], clue, debt: [gold, days], rep, law and life for the fight, next: what comes after
const evOwn = p => { const o = (p.st || EV[p.e.k]).o; return typeof o === 'function' ? o(p) : o; };
const evNo = o => (o.keep && hapOf(P)?.did.includes(o.t) && 'You have already done that') || (typeof o.no === 'function' ? o.no() : o.no) || (o.g && SV.gold < o.g) || (o.f && SV.food < o.f) || (o.s && cheapest(o.s).length < o.s && 'You have no spare card') || (o.v && !SV.flask?.length && 'You have no phial') || loreNeed(o) || unmet(o)?.[1] || false;
function evDo(p, e) {
  if (e.esc && hapOf(p)) { Object.assign(hapOf(p), { with: 1, skip: 1 }); toast(e.m, 'good'); save(); return close(); }
  if (e.p) { const ok = evRng(p)() < e.p[0] + bon('fortune'); p.n = (p.n || 0) + 1; return evDo(p, ok ? e.p[1] : e.p[2]); }
  if (e.high) {
    const r = evRng(p), one = L => { const q = r.pick(L.filter(n => !find(n).land)); return [q, find(q).cmc]; }, a = one(SV.deck.cards.map(x => x[0])), b = one(C.CR), ok = a[1] >= b[1]; // a tie is yours
    p.n = (p.n || 0) + 1;
    const z = e.high[ok ? 0 : 1];
    return evDo(p, { ...z, m: `Your ${a[0]} costs ${a[1]}, her ${b[0]} costs ${b[1]}. ${z.m}` });
  }
  if (e.gold) SV.gold = Math.max(0, SV.gold + e.gold);
  if (e.deep) deepDo(p, e.deep);
  if (e.food) SV.food = Math.max(0, SV.food + e.food);
  if (e.life) { if (SV.forty) SV.gold = Math.max(0, SV.gold + 100 * e.life); else if (e.life > 0) shard(e.life); else SV.life = Math.max(12, SV.life + e.life); }
  if (e.rep) repAdd(p.e.c, e.rep);
  evMore(p, e, evRng(p));
  if (e.bless) bless(e.bless);
  if (e.debt) SV.debt = { g: e.debt[0], day: SV.day + e.debt[1] };
  if (e.gift) { if (has(e.gift)) SV.gold += 150; else getItem(e.gift); }
  const solved = e.clue && (SV.clue = (SV.clue || 0) + e.clue) >= 3;
  if (e.clue && !solved) toast(`${SV.clue} of 3 clues. The case is not solved yet.`, 'good');
  if (e.xp) addXp(e.xp);
  if (e.oil && ST.oil) SV.oil = Math.max(0, Math.min(OILMAX, (SV.oil || 0) + e.oil));
  if (e.reveal) reveals(e.reveal);
  if (e.next) { evEnd(p); SND.fx('card'); p.st = e.next; p.say = e.m; save(); hud(1); return panel(); }
  evEnd(p, e.m, e.bad ? 'bad' : 'good');
  if (e.deep?.again) { delete SV.ev[p.i]; save(); }
  if (e.gift) toast(`${ITEMS[e.gift].n}: ${ITEMS[e.gift].x}`, 'good');
  if (e.fight) { const r = evRng(p), ids = [];
    for (const q of [e.fight].flat()) { const L = typeof q === 'number' ? FOES.filter(f => f.tier === q) : q === 'army' ? army(SV.wins < 6 ? 1 : SV.wins < 16 ? 2 : 3) : [foeOf(q)], N = L.filter(f => !ids.includes(f.id)); ids.push(r.pick(N.length ? N : L).id); }
    return duel({ kind: 'event', gi: SV.dun ? 'ev' : undefined, hold: hapOf(p) ? p.i : undefined, foes: ids, rare: e.rare, bonus: e.bonus, law0: e.law, life: e.life0, free: e.free, ...(e.free ? { xp: e.xp0 } : {}) });
  }
  SND.fx(e.bad ? 'lose' : e.gold > 0 ? 'coin' : e.jump || e.oil ? 'magic' : 'heal');
  if (e.jump) jumpFar(p);
  if (solved) { SV.clue = 0; addXp(40); p.n = (p.n || 0) + 1; return open({ k: 'boon', t: 'The case is solved', x: 'Bone button, bishop’s seal, a name that nobody wants to say aloud: it all fits together. The town council lets you choose from the evidence, and you gain 40 experience.', cards: C.loot(evRng(p), { ci: ci(), n: 3, rar: [0, 0, 4, 1], not: SV.coll }) }); }
  if (evLast(p, e, evRng(p))) return;
  const rar = e.card || e.pick || (e.one != null && [0, 1, 2, 3].map(q => +(q === e.one)));
  if (rar) {
    const L = C.loot(evRng(p), { ci: ci(), n: e.pick ? 3 : 1, rar: e.one === 3 ? rar : C.thin(rar), not: SV.coll });
    if (e.pick && L.length) return open({ k: 'boon', t: p.e.nm || EV[p.e.k].n, x: e.m, cards: L });
    if (L.length) { gain(L[0]); return open({ k: 'found', cards: L, t: p.e.nm || EV[p.e.k].n, x: e.m }); }
  }
  close();
}
function reveals(n) {
  const T = W0.sites.filter(s => ['ruin', 'shrine', 'castle', 'vault'].includes(s.type) && !SV.fog[fogKey(s.x, s.y)]).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, n);
  for (const s of T) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) SV.fog[fogKey(s.x + a * 4, s.y + b * 4)] = 1;
  return T;
}
function jumpFar(p) {
  const T = W0.sites.filter(s => s.type === 'town' && !SV.held[s.id] && Math.hypot(s.x - me.x, s.y - me.y) > 50), s = evRng(p).pick(T.length ? T : W0.sites.filter(s => s.type === 'town'));
  SV.pos = [s.x + 0.5, s.y + 2.6]; cam = { x: SV.pos[0], y: SV.pos[1] }; mobs = []; reveal();
  return s;
}
const EVD = {
  own(p, d) {
    const o = evOwn(p)[+d.q];
    if (!o || evNo(o)) return;
    const give = o.give || (o.s ? cheapest(o.s) : []);
    SV.gold -= o.g || 0; SV.food -= o.f || 0; if (o.v) SV.flask.shift(); SV.coll = SV.coll.filter(n => !give.includes(n));
    if (o.w) { const till = t => (SV.t > t ? 1 + t - SV.t : t - SV.t), t = o.w === 'dawn' ? till(0.3) : o.w === 'dusk' ? till(0.96) : o.w; SV.t += t; if (SV.t >= 1) { SV.t -= 1; SV.day++; newDay(); } }
    // stalls of a fair: this one is closed for you now, the others stay open
    const h = o.keep && hapOf(p);
    if (h) { h.did.push(o.t); p.n = h.did.length * 10; }
    echoTake(p, o, +d.q);
    evDo(p, o.do);
    if (h) { delete SV.ev[p.i]; h.skip = 1; save(); }
  },
  roll(p) {
    if (!p.pot) { SV.gold -= 50; p.pot = 50; SV.ev[p.i] = 1; }
    SND.fx('coin');
    if (Math.random() < 0.5) { p.pot *= 2; toast(`You win the roll. ${p.pot} gold lie on the table.`, 'good'); if (p.pot >= 800) return EVD.take(p); return panel(), hud(1); }
    evEnd(p, 'The dice laugh at you. The stake is gone.', 'bad'); close();
  },
  take(p) { SV.gold += p.pot; evEnd(p, `You leave with ${p.pot} gold.`); SND.fx('coin'); close(); },
  buy(p, d) { if (owned(d.n) || SV.gold < +d.g) return; SV.gold -= +d.g; gain(d.n); SND.fx('coin'); save(); panel(); hud(1); },
  share(p) {
    SV.food -= 10;
    const T = reveals(3);
    addXp(20);
    evEnd(p, T.length ? `“Look here.” Your map now shows ${T.map(s => s.name).join(', ')}.` : 'You talk until the fire burns low. You gain 20 experience.');
    close();
  },
  rob(p) { evEnd(p, 'The blanket falls. That was no helpless traveler!', 'bad'); duel({ kind: 'event', foes: [evRng(p).pick(FOES.filter(f => f.tier === 2)).id], bonus: 100 }); },
  eyes(p) { SV.gold += 220; if (SV.forty) SV.food = Math.max(0, SV.food - 40); else SV.life = Math.max(15, SV.life - 1); evEnd(p, 'The rubies are cold, and they stay cold.', 'bad'); SND.fx('coin'); close(); },
  smash(p) { evEnd(p, 'Stone cracks, and something climbs out.', 'bad'); const L = FOES.filter(f => f.tier === (SV.wins < 6 ? 2 : 3) && f.home.includes(p.e.c)); duel({ kind: 'event', foes: [(L.length ? evRng(p).pick(L) : FOES[0]).id], rare: 1 }); },
  self(p) { evEnd(p); duel({ kind: 'event', foes: ['self'], rare: 1, free: 1 }); },
  jump(p) {
    const s = jumpFar(p);
    evEnd(p, `Cold water, then daylight. You stand in front of ${s.name}.`);
    SND.fx('magic'); close();
  },
  wish(p) {
    SV.gold -= 30;
    const z = evRng(p)();
    SND.fx('magic');
    if (z < 0.35 && !SV.forty) { shard(); evEnd(p, 'Warmth spreads through you. In your hand lies a heart shard.'); }
    else if (z < 0.75) { const [n] = C.loot(evRng(p), { ci: ci(), n: 1, rar: C.thin([0, 5, 2.5, 1]), not: SV.coll }); evEnd(p); if (n) { gain(n); return open({ k: 'found', cards: [n], t: 'Your wish is granted', x: 'Something flat floats up to the surface.' }); } }
    else { SV.gold += 120; evEnd(p, 'The fountain spits back 120 gold. It seems to like you.'); }
    close();
  },
  drink(p) { SV.food += 15; evEnd(p, 'Fresh water. That is worth 15 food.'); SND.fx('heal'); close(); },
  say(p, d) {
    const top = p.cards.reduce((a, b) => (find(b).cmc > find(a).cmc ? b : a)), ok = d.n === top;
    evEnd(p, ok ? `“Correct. ${top} costs ${find(top).cmc}.”` : `“No. ${top} costs ${find(top).cmc}. Go and read more.”`, ok ? 'good' : 'bad');
    if (!ok) return SND.fx('lose'), close();
    addXp(15);
    SND.fx('level');
    open({ k: 'boon', t: EV[p.e.k].r || 'The treasure of the Sphinx', cards: C.loot(evRng(p), { ci: ci(), n: 3, rar: C.thin([0, 0, 5, 1.5]), not: SV.coll }) });
  },
  learn(p) { SV.gold -= 60; addXp(45); evEnd(p, 'Your stance is a little less sloppy. You gain 45 experience.'); close(); },
  spar(p) { evEnd(p); duel({ kind: 'event', foes: [evRng(p).pick(FOES.filter(f => f.tier === (SV.wins < 8 ? 1 : 2))).id], free: 1, xp: 30 }); },
  fix(p) { SV.t += 0.2; if (SV.t >= 1) { SV.t -= 1; SV.day++; newDay(); } SV.gold += 80; SV.food += 10; addXp(10); evEnd(p, 'The owner returns, thanks you and gives you 80 gold and 10 food.'); SND.fx('coin'); close(); },
  loot(p) {
    const r = evRng(p);
    if (r() < 0.5) { evEnd(p, 'It was a trap!', 'bad'); return duel({ kind: 'event', foes: [r.pick(FOES.filter(f => f.tier === (SV.wins < 4 ? 1 : 2) && f.home.includes(p.e.c))).id], bonus: 60 }); }
    const L = C.loot(r, { ci: ci(), n: 2, rar: [3, 4, 1, 0], not: SV.coll });
    L.forEach(gain);
    evEnd(p);
    SND.fx('chest');
    open({ k: 'found', cards: L, t: 'Nobody was watching', x: 'Between sacks of flour you find some cards.' });
  },
  swap(p, d) { const [a, b] = p.tr[+d.q]; if (!owned(a)) return; SV.coll = SV.coll.filter(n => n !== a); gain(b); evEnd(p, `${a} turns into petals. ${b} joins your collection.`); SND.fx('magic'); close(); },
  fruit(p) { SV.food += 20; evEnd(p, 'The fruit tastes like summer. You gain 20 food.'); close(); }
};
function evOpen(e, st) {
  const p = { k: 'event', i: e.id, e, ...(st ? { st, say: '' } : {}) };
  if (e.k === 1) p.goods = goods(p);
  if (e.k === 6) p.cards = riddle(p);
  if (e.k === 9) p.tr = trades(p);
  SND.fx('card');
  open(p);
  grace = Math.max(grace, 1);
}

// ---------- panels and buttons ----------
const MORE = {
  PAN: {
    event: p => p.e.echo ? box('zfate', `${painting(EV[p.e.k].art, hapLook(EV[p.e.k].who[0]))}<h1>${EV[p.e.k].n}</h1><p>${p.st ? `${p.say} ${p.st.x}` : EV[p.e.k].x}</p>${evBody(p)}`) : box(p.e.k === 1 ? 'zwide' : '', `<div class="evh">${EV[p.e.k].who && !EV[p.e.k].s ? `<div class="evw">${[...new Set(EV[p.e.k].who)].slice(0, 2).map(w => face(hapLook(w), 4)).join('')}</div>` : `<canvas class="evi" data-k="${evArt(p.e.k)}" width="144" height="128"></canvas>`}<div><h1>${EV[p.e.k].n}</h1><p>${p.st ? `${p.say} ${p.st.x}` : EV[p.e.k].x}</p></div></div>${evBody(p)}`),
    guard: p => {
      const m = mobs.find(m => m.gi === p.gi), s = siteOf(SV.dun.s), law = lawOf(), rel = relicOf(p.gi), boss = p.gi === 'boss';
      return box('', `${boss ? `<h1>${legOf(s) || s.type === 'vault' ? esc(s.name) : s.type === 'castle' ? (ST.theme ? esc(s.name) : 'The throne room') : 'The treasure room'}</h1>` : ''}${versus(m.f, { life: foeLife(m.f, { gi: p.gi }) })}${hasKey(p.gi) && !SV.dun.key ? '<p class="note">This guard carries the key.</p>' : p.gi === 'st' ? '<p class="note">This is what has been following you. Whoever wins here chooses a rare card.</p>' : ''}${law ? `<p>The law of this place: <span class="cn" data-n="${esc(law)}">${esc(law)}</span> is on the battlefield from the start.</p>` : ''}${rel ? `<p>A relic of this place: <span class="cn" data-n="${esc(rel)}">${esc(rel)}</span> is on the battlefield from the start.</p>` : ''}<p>You begin with ${SV.dun.hp ?? maxLife() + SV.dun.mod} life.</p><div class="ac">${btn('gfight', boss && s.type === 'castle' ? 'Fight for this place' : 'Fight', '', 'p')}${btn('gback', 'Step back')}</div>`);
    },
    stairs: () => { const s = siteOf(SV.dun.s), done = SV.dun.beat.includes('boss'); return box('', `<h1>The way out</h1><p>${done ? 'Nothing here can stop you anymore.' : s.type === 'castle' ? 'Defeated guards stay away for three days.' : 'You leave a rope behind. For three days it leads you back to this floor, but the guards return.'}</p>${bagLine()}<div class="ac">${btn('dleave', 'Leave', '', 'p')}${btn('close', 'Stay')}</div>`); },
    floor: () => { const d = SV.dun, s = siteOf(d.s), L = legOf(s), n = floorsOf(s); return box(L ? 'zlegp' : '', `${L ? '<p class="zleg">Legendary</p>' : ''}<h1>${esc(s.name)}</h1><div class="zflo"><div><h3>Floor ${d.fl + 1} of ${n}</h3><div class="zdeep">${Array.from({ length: n }, (_, i) => `<i class="${i <= d.fl ? 'on' : ''}"></i>`).join('')}</div></div><canvas class="site" data-s="${s.id}" width="240" height="216"></canvas></div>${deepWord()}${boonLine()}${bagLine()}<div class="ac">${btn('close', 'Go on', '', 'p')}</div>`); },
    down: () => { const d = SV.dun, L = runPick('fl' + d.fl); return box('', `<h1>The stairs down</h1><p>Cold air comes up to you. The loot down there is better, and so are the guards. You have ${d.hp ?? maxLife() + d.mod} life.</p>${bagLine()}<p>Whoever goes on chooses a power that lasts until the end of this run:</p><div class="ac zcol">${L.map((k, i) => btn('dive', `${RUNB[k].n}<small>${RUNB[k].x}</small>`, `data-i="${k}"`, i ? '' : 'p')).join('')}${btn('dleave', `Leave with your loot<small>${coin(d.bag || 0)} gold. Your rope hangs here for three days</small>`)}${btn('close', 'Stay on this floor')}</div>`); },
    runb: () => box('', `<h1>A power for this run</h1><p>It leaves you again when you leave this place.</p><div class="ac zcol">${SV.dun.offer.map((k, i) => btn('runb', `${RUNB[k].n}<small>${RUNB[k].x}</small>`, `data-i="${k}"`, i ? '' : 'p')).join('')}</div>`),
    well: () => box('', `<h1>Healing well</h1>${SV.dun.used.well ? '<p>The well is dry.</p>' : `<p>The water glows. ${SV.dun.hp != null ? `You have ${SV.dun.hp} life. Drinking restores 12.` : 'Drinking gives you 5 more life in all duels inside this castle.'}</p>`}<div class="ac">${SV.dun.used.well ? '' : btn('well', 'Drink', '', 'p')}${btn('close', 'Leave')}</div>`),
    altar: () => box('', `<h1>Old altar</h1>${SV.dun.used.altar ? '<p>The candles have burned down.</p>' : '<p>Two candles are still burning, although nobody has been here for years. The altar waits for a sacrifice.</p>'}<div class="ac zcol">${SV.dun.used.altar ? '' : btn('altar', 'Sacrifice blood<small>6 life for one of two rare cards</small>', `data-i="blood" ${SV.dun.hp != null && SV.dun.hp < 12 ? 'disabled' : ''}`, 'p') + btn('altar', 'Sacrifice gold<small>80 gold, and everyone in here begins with 3 less life</small>', `data-i="gold" ${SV.gold < 80 ? 'disabled' : ''}`)}${btn('close', 'Leave')}</div>`),
    level: p => p.epic ? box('zwide zepic', `<div class="zrays"></div><h1>An epic power awakens</h1><p>Level ${SV.lv}. Choose one of three. It stays with you to the end of the journey.</p><div class="zeps">${p.opt.map((k, i) => `<button class="zepc" style="--i:${i}" data-a="sh" data-x="perk" data-i="${k}"><span class="za">${pic(PERKS[k].art)}</span><b>${PERKS[k].n}</b><small>${PERKS[k].x}</small></button>`).join('')}</div>`) : p.attr ? box('', `<h1>Level ${SV.lv - SV.up + 1}</h1><p>Raise one attribute.</p><div class="zatt zpickatt">${p.opt.map(k => `<button data-a="sh" data-x="perk" data-i="${k}"><b>${PERKS[k].n}</b>${attrRow(k)}<small>${PERKS[k].x}</small>${attrSteps(k)}</button>`).join('')}</div>`) : box('', `<h1>Level ${SV.lv - SV.up + 1}</h1><p>You have learned something on the road. Choose one talent.</p><div class="ac zcol">${p.opt.map(k => btn('perk', `${PERKS[k].n}<small>${PERKS[k].x}</small>`, `data-i="${k}"`)).join('')}</div>`),
    sound: p => box('', `<h1>Sound</h1><label class="sld">Ambience<input type="range" id="shvm" min="0" max="100" value="${Math.round(SND.vol.m * 100)}"></label><label class="sld">Effects<input type="range" id="shvf" min="0" max="100" value="${Math.round(SND.vol.f * 100)}"></label><p class="dim">Soft sounds of the land while you travel, silence during duels.</p><div class="ac">${btn('sback', 'Done', '', 'p')}</div>`)
  },
  D: {
    enterd() { enterDun(siteOf(P.s)); },
    dive(b) { if (P?.k === 'down' && runPick('fl' + SV.dun.fl).includes(b.i)) dive(b.i); },
    runb(b) { if (SV.dun?.offer?.includes(b.i)) { runTake(b.i); save(); close(); } },
    dleave() { const s = SV.dun.s; leaveDun(); lastIn = s; SND.fx('door'); close(); },
    gfight() { const m = mobs.find(m => m.gi === P.gi), s = siteOf(SV.dun.s), boss = P.gi === 'boss'; duel({ ...(boss && s.type === 'vault' ? { offer: vaultOffer(s.id, s.c) } : {}), kind: boss ? s.type : 'guard', ...(P.gi === 'st' ? { rare: 1, bonus: 60 } : {}), site: s.id, gi: P.gi, foes: [m.f.id], seed: m.seed, law: lawOf(), relic: relicOf(P.gi) }); },
    gback() { const m = mobs.find(m => m.gi === P.gi); if (m) { m.x = m.hx; m.y = m.hy; m.hunt = 0; } grace = 2.5; close(); },
    well() { const d = SV.dun; if (d.used.well) return; d.used.well = 1; if (d.hp != null) d.hp = Math.min(Math.max(d.hp, maxLife()), d.hp + 12); else d.mod += 5; SND.fx('heal'); toast(d.hp != null ? `You now have ${d.hp} life.` : 'You feel stronger. 5 more life inside this castle.', 'good'); close(); },
    altar(b) {
      const d = SV.dun;
      if (d.used.altar) return;
      if (b.i === 'gold') { if (SV.gold < 80) return; SV.gold -= 80; d.curse++; d.used.altar = 1; SND.fx('magic'); toast('The candles flare. Everyone in here has 3 less life.', 'good'); return close(); }
      d.used.altar = 1;
      if (d.hp != null) d.hp -= 6; else d.mod -= 6;
      SND.fx('magic');
      open({ k: 'boon', t: 'The altar answers', cards: C.loot(C.rng(C.hash(SV.seed + d.s + 'al')), { ci: ci(), n: 2, rar: C.thin([0, 0, 5, 1]), not: SV.coll }) });
    },
    perk(d) { if (P.epic) { if (!epicDue() || !P.opt.includes(d.i)) return; SV.perks[d.i] = 1; SND.fx('level'); toast(`${PERKS[d.i].n}!`, 'good'); return d.i === 'e_bond' ? open({ k: 'bond' }) : close(); } if (!SV.up || !PERKS[d.i]) return; if (perk(d.i) >= (PERKS[d.i].max || 1)) return; SV.up--; SV.perks[d.i] = perk(d.i) + 1; SND.fx('level'); { const n = ATTRS[d.i]?.sh?.[perk(d.i)]; if (n) shard(n); } toast(PERKS[d.i].attr ? `${PERKS[d.i].n} is now at rank ${perk(d.i)}.` : `${PERKS[d.i].n}: ${PERKS[d.i].x}`, 'good'); close(); },
    ev(d) { EVD[d.i]?.(P, d); },
    evdone() { SV.ev[P.i] = 1; close(); },
    sound() { open({ k: 'sound', b: P }); },
    sback() { LS.set('sh.snd', SND.vol); P.b ? open(P.b) : close(); },
    slot(d) {
      const i = +d.i;
      if (i === SV.slot) return;
      SV.slots[SV.slot] = SV.deck;
      const n = SV.slots[i] || JSON.parse(JSON.stringify(SV.deck));
      // cards that were sold or lost in the meantime
      n.cards = n.cards.filter(x => C.isBasic(x[0]) || owned(x[0]));
      SV.slot = i;
      SV.deck = n;
      save();
      panel();
    },
    import() {
      const f = document.createElement('input');
      f.type = 'file';
      f.accept = '.json,application/json';
      f.onchange = async () => {
        try {
          const s = JSON.parse(await f.files[0].text());
          if (s?.v === 1 && s.size !== WORLD.N) throw 'old';
          importJourney(s);
        } catch (x) { const e = $('.shttl footer'); if (e) e.textContent = x === 'old' ? 'This journey was made on the old, smaller world and can’t go on here.' : 'This file is not a saved journey.'; }
      };
      f.click();
    }
  }
};
function downloadJourney(s, prefix = '') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
  a.download = `${prefix}${s.story || 'shandalar'}-day-${s.day}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function importJourney(s) {
  const card = n => typeof n === 'string' && find(n);
  const deck = d => card(d?.cmd) && Array.isArray(d.cards) && d.cards.every(x =>
    Array.isArray(x) && card(x[0]) && Number.isSafeInteger(x[1]) && x[1] > 0 && (x[1] === 1 || C.isBasic(x[0])));
  if (s?.v !== 1 || s.size !== WORLD.N || !Number.isFinite(s.seed) || !deck(s.deck) ||
      !Number.isInteger(s.day) || s.day < 1 || !Array.isArray(s.items) || !Array.isArray(s.quests) ||
      !Array.isArray(s.coll) || !s.coll.every(card) || !s.coll.includes(s.deck.cmd) ||
      !Array.isArray(s.pos) || s.pos.length !== 2 || !s.pos.every(v => Number.isFinite(v) && v >= 0 && v < WORLD.N) ||
      !Array.isArray(s.slots) || s.slots.length !== 4 || !s.slots.every(d => d === null || deck(d)) ||
      !Number.isInteger(s.slot) || s.slot < 0 || s.slot >= 4 ||
      !STORIES.some(q => q.id === s.story) || (s.camp && ORDER[s.camp.i] !== s.story)) throw 0;

  const id = s.camp ? 'camp' : s.story, key = KEY(id), old = LS.get(key, null);
  if (old) {
    if (!confirm(`Download a backup and replace the saved journey (${id}, day ${old.day})?`)) return;
    downloadJourney(old, 'backup-');
  }

  const previous = campOn ? 'camp' : ST.id, before = SV;
  s.duel = null;
  try {
    LS.set(key, s);
    if (JSON.stringify(LS.get(key, null)) !== JSON.stringify(s)) throw 0;
    pickStory(id);
    D.cont();
  } catch (error) {
    if (old) LS.set(key, old);
    else LS.del(key);
    SV = before;
    pickStory(previous);
    openWorld(saved()?.seed || 977);
    open({ k: 'title' });
    throw error;
  }
  LS.del('game3');
  LS.set('sh.last', id);
}
// journeys from earlier versions get everything that is new
function upgrade(s) {
  if (s.xp == null) Object.assign(s, { xp: 0, lv: 1, up: 0, perks: {}, ev: {}, duns: {}, dun: null, riv: { n: 0, at: Math.max(RIVAL.at[0], s.wins + 1) }, slots: [null, null, null, null], slot: 0, old: s.wins });
  if (s.pend?.next) s.pend = null;
  s.vl ??= {};
  s.rep ??= {}; // what the people of the regions think
  s.gift ??= {};
  s.fate ??= []; // answers to the great decisions
  s.log ??= [[s.day, `The journey ${s.wins ? 'goes on' : 'begins'}, with ${esc(s.deck.cmd)}.`, '']];
  s.al ??= {}; // planeswalkers who are friends
  s.pwat ??= s.wins + 4; // victories until the next one appears
  if (ST.ch.length && !s.ch) s.ch = { i: 0, n: 0 };
  return s;
}
function levelUp() {
  const n = SV.lv - SV.up + 1, kind = SV.up ? levelKind(n) : 'epic', r = C.rng(C.hash(SV.seed + 'lv' + n + '.' + Object.keys(SV.perks).length));
  if (kind === 'epic') {
    if (SV.up) SV.up--; // the level itself is spent on it
    SND.fx('level');
    open({ k: 'level', epic: 1, opt: r.mix(epicIds()).slice(0, 3) });
    return true;
  }
  const opt = kind === 'talent' ? r.mix(talentIds(n)).slice(0, 3 + bon('wise')) : Object.keys(ATTRS).filter(k => perk(k) < RANKS);
  if (!opt.length) { SV.gold += 100 * SV.up; SV.up = 0; return false; }
  open({ k: 'level', opt, attr: kind === 'attr' });
  return true;
}
