// What a hero becomes on the road: a class out of the deck, the path of a commander, deeds and titles,
// champions among the enemies and the workshop, where spare cards turn into others.

// ---------- classes: the deck decides ----------
const kinCount = (...T) => deckInfo().kin(T), kindCount = k => deckInfo()[k];
let dInfo = null;
// what is in the deck, counted once for every change
function deckInfo() {
  const d = SV.deck, key = d.cmd + d.cards.join();
  if (dInfo?.key === key) return dInfo;
  const L = [...d.cards.map(([n, q]) => [find(n), q]), [find(d.cmd), 1]].filter(x => x[0]), n = ok => L.reduce((a, [c, q]) => a + (ok(c) ? q : 0), 0);
  return (dInfo = { key, spell: n(c => c.inst || c.sorc), art: n(c => !c.land && c.t.includes('Artifact')), ench: n(c => c.t.includes('Enchantment')), big: n(c => c.cr && +c.p >= 5), kin: T => n(c => T.some(t => c.t.split(' ').includes(t))) });
}
const GOB = '{Goblin~1/1~R~~';
// [name, what counts, how many, count, what the three ranks bring]
const CLS = {
  necro: ['Necromancer', 'Zombies and Skeletons', 8, () => kinCount('Zombie', 'Skeleton'), [['The top three cards of your library begin in your graveyard', { grave: 3 }], ['A 2/2 Zombie begins at your side', { tok: TK.zombie }], ['Bad Moon begins on the battlefield', { card: 'Bad Moon' }]]],
  blood: ['Blood Lord', 'Vampires', 8, () => kinCount('Vampire'), [['+2 life in the first duel of every day', { life: 2, if: 'first' }], ['You begin with a Blood token', { tok: TK.blood }], ['Against leaders, enemies lose 4 life before the first turn, and you gain 4', { foe: 4, life: 4, if: 'boss' }]]],
  medium: ['Medium', 'Spirits', 8, () => kinCount('Spirit'), [['+2 life in the first duel of every day', { life: 2, if: 'first' }], ['A 1/1 Spirit with flying begins at your side', { tok: TK.spirit }], ['Favorable Winds begins on the battlefield', { card: 'Favorable Winds' }]]],
  marshal: ['Marshal', 'Soldiers, Knights and Warriors', 10, () => kinCount('Soldier', 'Knight', 'Warrior'), [['A 1/1 Soldier begins at your side', { tok: TK.soldier }], ['+3 life in the first duel of every day', { life: 3, if: 'first' }], ['Glorious Anthem begins on the battlefield', { card: 'Glorious Anthem' }]]],
  chief: ['Warchief', 'Goblins', 8, () => kinCount('Goblin'), [['Enemies begin with 2 less life', { foe: 2 }], ['A 1/1 Goblin begins at your side', { tok: GOB }], ['Goblin War Drums begins on the battlefield', { card: 'Goblin War Drums' }]]],
  mage: ['Archmage', 'instants and sorceries', 20, () => kindCount('spell'), [['7 % more experience', { xp: 0.07 }], ['You begin with a Clue', { tok: TK.clue }], ['In the first duel of every day you begin with an additional card', { extra: 1, if: 'first' }]]],
  smith: ['Artificer', 'artifacts', 14, () => kindCount('art'), [['A 1/1 Servo begins at your side', { tok: TK.servo }], ['You begin with a Treasure', { tok: TK.treasure }], ['Mind Stone begins on the battlefield', { card: 'Mind Stone' }]]],
  weaver: ['Enchanter', 'enchantments', 12, () => kindCount('ench'), [['+3 life in the first duel of every day', { life: 3, if: 'first' }], ['Ajani’s Mantra begins on the battlefield', { card: "Ajani's Mantra" }], ['Against leaders, Ghostly Prison begins on the battlefield', { card: 'Ghostly Prison', if: 'boss' }]]],
  druid: ['Druid', 'Elves and Druids', 8, () => kinCount('Elf', 'Druid'), [['A 0/1 Plant begins at your side', { tok: TK.plant }], ['You find 2 food every morning', { forage: 2 }], ['You begin with an additional basic land', { land: 1 }]]],
  pack: ['Packleader', 'Wolves, Werewolves, Cats and Dogs', 8, () => kinCount('Wolf', 'Werewolf', 'Cat', 'Dog'), [['Enemies begin with 2 less life', { foe: 2 }], ['A 2/2 Wolf begins at your side', { tok: TK.wolf }], ['Primal Rage begins on the battlefield', { card: 'Primal Rage' }]]],
  thief: ['Shadowblade', 'Rogues, Assassins and Faeries', 7, () => kinCount('Rogue', 'Assassin', 'Faerie'), [['Enemies on the road notice you later', { sneak: 0.15 }], ['Strong enemies begin with 3 less life', { foe: 3, if: 'strong' }], ['After a victory you choose from one more card of the enemy’s deck', { theirs: 1 }]]],
  priest: ['High Priest', 'Clerics and Angels', 8, () => kinCount('Cleric', 'Angel'), [['+3 life in the first duel of every day', { life: 3, if: 'first' }], ['Ajani’s Mantra begins on the battlefield', { card: "Ajani's Mantra" }], ['Against leaders, a 4/4 Angel begins at your side', { tok: TK.angel, if: 'boss' }]]],
  dragon: ['Dragonlord', 'Dragons', 4, () => kinCount('Dragon'), [['15 gold more after each victory', { bonus: 15 }], ['You begin with a Treasure', { tok: TK.treasure }], ['Fervor begins on the battlefield', { card: 'Fervor' }]]],
  tide: ['Tidecaller', 'Merfolk and creatures of the deep', 6, () => kinCount('Merfolk', 'Kraken', 'Serpent', 'Leviathan', 'Octopus', 'Fish', 'Crab'), [['+2 life in the first duel of every day', { life: 2, if: 'first' }], ['You begin with a Clue', { tok: TK.clue }], ['Against leaders, Propaganda begins on the battlefield', { card: 'Propaganda', if: 'boss' }]]],
  guide: ['Expedition Leader', 'Allies', 8, () => kinCount('Ally'), [['A 1/1 Kor Ally begins at your side', { tok: TK.kor }], ['+3 life in the first duel of every day', { life: 3, if: 'first' }], ['Retreat to Kazandu begins on the battlefield', { card: 'Retreat to Kazandu' }]]],
  oil: ['Compleator', 'Phyrexians', 10, () => kinCount('Phyrexian'), [['Enemies begin with 2 less life', { foe: 2 }], ['Enemies begin with a poison counter', { venom: 1 }], ['Enemies begin with one more poison counter', { venom: 1 }]]],
  storm: ['Elementalist', 'Elementals', 7, () => kinCount('Elemental'), [['Enemies begin with 2 less life', { foe: 2 }], ['A 3/1 Elemental begins at your side', { tok: TK.elemental }], ['You begin with an additional basic land', { land: 1 }]]],
  tamer: ['Beastmaster', 'creatures with power 5 or more', 10, () => kindCount('big'), [['+3 life in the first duel of every day', { life: 3, if: 'first' }], ['Enemies begin with 3 less life', { foe: 3 }], ['Against leaders, a 4/4 Beast begins at your side', { tok: TK.beast, if: 'boss' }]]],
  captain: ['Captain of the Watch', 'Humans', 14, () => kinCount('Human'), [['+2 life in the first duel of every day', { life: 2, if: 'first' }], ['A 1/1 Human begins at your side', { tok: TK.human }], ['A second 1/1 Human begins at your side', { tok: TK.human }]]]
}, CLSAT = [0, 5, 15]; // victories a rank needs
const clsOpen = () => Object.keys(CLS).filter(k => CLS[k][3]() >= CLS[k][2]);
// the class you chose, as long as the deck supports it, otherwise the one that fits best
const clsNow = () => { const i = deckInfo(); if (i.cls === undefined || i.pick !== SV.cls) { const L = clsOpen(); i.pick = SV.cls; i.cls = L.includes(SV.cls) ? SV.cls : L.sort((a, b) => CLS[b][3]() / CLS[b][2] - CLS[a][3]() / CLS[a][2])[0] || null; } return i.cls; };
const clsWins = k => SV.cx?.[k] || 0, clsRank = k => CLSAT.filter(n => clsWins(k) >= n).length;
const ROM = ['', 'I', 'II', 'III'];

// ---------- champions: a strong enemy with a name of its own ----------
// one card on their side, more life, a helper or a twin
const CHAMPS = {
  '': [
    { n: 'the Unbroken', x: 'Begins with 12 more life.', life: 12 },
    { n: 'the Swift', x: 'Begins with Fervor on the battlefield. All of their creatures have haste.', card: 'Fervor' },
    { n: 'the Glorious', x: 'Begins with Glorious Anthem on the battlefield.', card: 'Glorious Anthem' },
    { n: 'the Warded', x: 'Begins with Propaganda on the battlefield. Attacks cost you mana.', card: 'Propaganda' },
    { n: 'the Two-Faced', x: 'Two of them wait for you. You duel both at once.', twin: 1 },
    { n: 'the Wealthy', x: 'Begins with two Treasures, and carries more gold.', tok: [TK.treasure, TK.treasure], gold: 90 }
  ],
  shandalar: [{ n: 'the Planebound', x: 'Begins with Gratuitous Violence on the battlefield. Their creatures deal double damage.', card: 'Gratuitous Violence' }, { n: 'the Dreaming', x: 'Begins with Bitterblossom on the battlefield.', card: 'Bitterblossom' }],
  zendikar: [{ n: 'the Roil-Touched', x: 'Begins with Zendikar’s Roil on the battlefield. Every land becomes an Elemental.', card: "Zendikar's Roil" }, { n: 'the Drone-Bearer', x: 'Begins with Awakening Zone on the battlefield.', card: 'Awakening Zone' }],
  ravnica: [{ n: 'the Licensed', x: 'Begins with Blind Obedience on the battlefield. Your creatures and artifacts enter tapped.', card: 'Blind Obedience' }, { n: 'the Overworked', x: 'Begins with Thopter Spy Network on the battlefield.', card: 'Thopter Spy Network' }],
  innistrad: [{ n: 'the Moon-Mad', x: 'Begins with Gratuitous Violence on the battlefield. Their creatures deal double damage.', card: 'Gratuitous Violence' }, { n: 'the Accursed', x: 'Night of Souls’ Betrayal lies over this duel. All creatures get -1/-1.', card: "Night of Souls' Betrayal" }],
  phyrexia: [{ n: 'the Perfected', x: 'Begins with a 3/3 Golem and 4 more life.', tok: [TK.golem], life: 4 }, { n: 'the Dripping', x: 'You begin with one more poison counter.', pois: 1 }]
};
const champAt = i => [...CHAMPS[''], ...CHAMPS[ST.id]][i];
const champRoll = f => (SV.wins >= 4 && f.tier <= 3 && !f.walker && !f.own && !/^rival/.test(f.id) && Math.random() < 0.13 ? Math.floor(Math.random() * (CHAMPS[''].length + CHAMPS[ST.id].length)) : null);
const champName = m => `${m.f.n}${m.ch != null ? ', ' + champAt(m.ch).n : ''}`;
const champLine = p => (p.ch == null ? '' : `<div class="zchamp"><b>A champion: ${champAt(p.ch).n}</b><span>${champAt(p.ch).x} Defeat them for a better choice of cards, ${aetherOf(foeOf(p.id))} aether and more gold.</span></div>`);
const aetherOf = f => 4 + 4 * f.tier;
// what the duel gets on top
const champDuel = p => { if (p.ch == null) return {}; const c = champAt(p.ch), f = foeOf(p.id); return { ch: p.ch, foes: c.twin ? [p.id, p.id] : [p.id], life: c.life || 0, rare: 1, bonus: 25 + 25 * f.tier + (c.gold || 0) }; };
function champTable(d, tok) {
  if (d.ch == null) return;
  const c = champAt(d.ch), e = G.players[1], q = G.players[0];
  if (c.card && find(c.card)) e.bf.push(mk(c.card, 1));
  for (const t of c.tok || []) tok(e, t);
  if (c.pois) (q.pm ??= {}).poison = (q.pm.poison || 0) + c.pois;
}

// ---------- the path of a commander: three trials ----------
const TRIAL2 = {
  W: ['Win a duel with five or more creatures on your side', s => s.cr >= 5], U: ['Win a duel with four or more cards left in your hand', s => s.hand >= 4], B: ['Win a duel with six or more cards in your graveyard', s => s.gy >= 6],
  R: ['Win a duel by round eight', s => s.rounds <= 8], G: ['Win a duel with a creature of power 6 or more on your side', s => s.big >= 6], '': ['Win a duel with four or more artifacts on your side', s => s.art >= 4]
};
const TRIALS = cmd => { const c = find(cmd)?.ci?.[0] || ''; return [['First steps', 'Win three duels together', 3, () => 1], ['The nature of the spark', TRIAL2[c][0], 1, TRIAL2[c][1]], ['Side by side', 'Defeat a strong enemy or a leader while your commander is on the battlefield', 1, (s, f) => s.out && f.tier >= 3]]; };
const pathOf = cmd => (SV.path ??= {})[cmd] ??= { i: 0, n: 0 };
const PATHGET = ['A card that suits this commander', 'A better card that suits this commander', 'A rare card that suits this commander'];
// cards for the chosen commander: from the ideas behind the deck first, then anything in the right colours
function pathCards(cmd, i) {
  const c = find(cmd), r = C.rng(C.hash(SV.seed + cmd + i)), q = i === 2 ? [2] : i ? [1, 2] : [0, 1], ok = n => { const x = find(n); return x && C.okCard(x) && !x.land && !owned(n) && C.within(n, c.ci) && !C.GC.includes(n) && !C.banned.has(n) && q.includes(C.rarity(n)); };
  const L = r.mix([...C.fits(cmd, c.t.split(' '))].map(n => find(n)?.n).filter(n => n && ok(n))).slice(0, 3);
  if (L.length < 3) L.push(...C.loot(r, { ci: c.ci, n: 3 - L.length, rar: i === 2 ? [0, 0, 1, 0] : i ? [0, 1, 1, 0] : [1, 1, 0, 0], not: [...SV.coll, ...L] }));
  return L;
}
// a finished trial is told as soon as the road is quiet again
function pathNews() {
  const p = SV?.trial;
  if (!p) return false;
  SND.fx('level');
  open({ k: 'trial', cmd: p.cmd, i: p.i, cards: pathCards(p.cmd, p.i) });
  return true;
}

// ---------- deeds and titles ----------
// s: how the duel ended (see heroSnap), f: the enemy, d: the duel
const DEEDS = {
  t_duel: { n: 'the Duelist', x: 'Win 10 duels', ok: () => SV.wins >= 10 },
  t_vet: { n: 'the Veteran', x: 'Win 40 duels', ok: () => SV.wins >= 40 },
  t_edge: { n: 'the Unkillable', x: 'Win a duel with 3 life or less', ok: s => s && s.life <= 3 },
  t_flash: { n: 'the Lightning Bolt', x: 'Win a duel by round five', ok: s => s && s.rounds <= 5 },
  t_wall: { n: 'the Patient', x: 'Win a duel in round fifteen or later', ok: s => s && s.rounds >= 15 },
  t_colos: { n: 'the Colossus', x: 'Win with a creature of power 12 or more on your side', ok: s => s && s.big >= 12 },
  t_horde: { n: 'the Many', x: 'Win with twelve or more creatures on your side', ok: s => s && s.cr >= 12 },
  t_voltr: { n: 'the Blade of Legend', x: 'Win with 21 damage from your commander', ok: s => s && s.cd >= 21 },
  t_again: { n: 'the Returning', x: 'Cast your commander four times in one duel and win', ok: s => s && s.cast >= 4 },
  t_grave: { n: 'the Gravekeeper', x: 'Win with 25 cards in your graveyard', ok: s => s && s.gy >= 25 },
  t_champ: { n: 'the Champion’s Bane', x: 'Defeat 5 champions', ok: () => (SV.champs || 0) >= 5 },
  t_loner: { n: 'the Highlander', x: 'Finish the path of a commander', ok: () => Object.values(SV.path || {}).some(p => p.i >= 3) },
  t_many: { n: 'the Wanderer of Many Masks', x: 'Win duels with 5 different commanders', ok: () => Object.values(SV.path || {}).filter(p => p.i || p.n).length >= 5 },
  t_books: { n: 'the Collector', x: 'Own 250 different cards', ok: () => SV.coll.length >= 250 },
  t_smith: { n: 'the Maker', x: 'Make 8 cards in a workshop', ok: () => (SV.made || 0) >= 8 },
  t_quest: { n: 'the Helpful', x: 'Finish 12 quests', ok: () => SV.qdone >= 12 }
};
// two of their own for every story
const OWNDEEDS = {
  shandalar: { t_s1: { n: 'the Planeswalker of Shandalar', x: 'Defeat all five castle lords', ok: () => lords() >= 5 }, t_s2: { n: 'the Dragonslayer', x: 'Defeat a Dragon', ok: (s, f) => s && find(f.cmd)?.t.includes('Dragon') } },
  zendikar: { t_z1: { n: 'the Ruin-Runner', x: 'Clear 4 ruins', ok: () => Object.keys(SV.done).filter(i => siteOf(i)?.type === 'ruin').length >= 4 }, t_z2: { n: 'the Brood’s End', x: 'Defeat 10 Eldrazi and their servants', ok: () => FOES.filter(f => f.army).reduce((a, f) => a + (SV.beat[f.id] || 0), 0) >= 10 } },
  ravnica: { t_r1: { n: 'the Living Guildpact', x: 'Win all ten guilds', ok: () => won() >= 10 }, t_r2: { n: 'the Two-Guild Citizen', x: 'Win two guilds', ok: () => won() >= 2 } },
  innistrad: { t_i1: { n: 'the Night Watch', x: 'Win a duel at night with 20 or more life', ok: (s, f, d, w) => s && w.night && s.life >= 20 }, t_i2: { n: 'the Monster Hunter', x: 'Defeat 5 strong enemies', ok: () => FOES.filter(f => f.tier === 3).reduce((a, f) => a + (SV.beat[f.id] || 0), 0) >= 5 } },
  phyrexia: { t_p1: { n: 'the Pure', x: 'Win a duel against a strong enemy without a poison counter', ok: (s, f) => s && f.tier >= 3 && !s.oil }, t_p2: { n: 'the Last Mirran', x: 'Defeat three praetors', ok: () => lords() >= 3 } }
};
const deedsNow = () => ({ ...DEEDS, ...OWNDEEDS[ST.id] });
const titleNow = () => (SV.deeds?.[SV.title] ? deedsNow()[SV.title] : null);
const heroName = () => [clsNow() ? CLS[clsNow()][0] : '', titleNow()?.n || ''].filter(Boolean).join(', ');

// everything above that works in a duel or on the road; boonParts() asks for it
function heroParts() {
  const L = [], k = clsNow();
  if (k) CLS[k][4].slice(0, clsRank(k)).forEach(q => L.push([{ n: CLS[k][0], do: q[1] }, 1]));
  return L;
}
// the table at the moment it ends
function heroSnap(rounds, life) {
  const p = G.players[0], cr = p.bf.filter(i => card(i).cr), c = i => card(i).t || '';
  return { rounds, life, cr: cr.length, big: Math.max(0, ...cr.map(i => pow(i))), hand: p.hand.length, gy: p.gy.length, art: p.bf.filter(i => c(i).includes('Artifact')).length, out: p.bf.some(i => i.k === SV.deck.cmd), cast: Object.values(p.tax || {}).reduce((a, x) => a + x / 2, 0), cd: Math.max(0, ...G.players.slice(1).flatMap(q => Object.values(q.cd || {}))), oil: p.pm?.poison || 0 };
}
// after a duel: recipes, class, path, deeds
function heroEnd(res, d, f, s, w) {
  if (!s || d.kind === 'arena' || d.free) return;
  const L = (SV.seen ??= []), have = new Set(L);
  for (const n of d.seen || []) if (!have.has(n) && canMake(n)) L.push(n), res.recipes = (res.recipes || 0) + 1;
  if (L.length > 500) L.splice(0, L.length - 500);
  if (!res.win) return;
  const k = clsNow(), cmd = SV.deck.cmd, p = pathOf(cmd), T = TRIALS(cmd)[p.i], say = [];
  if (k) {
    const r = clsRank(k);
    (SV.cx ??= {})[k] = clsWins(k) + 1;
    if (clsRank(k) > r) say.push(`${CLS[k][0]} ${ROM[r + 1]}: ${CLS[k][4][r][0]}.`), SND.fx('level');
  }
  if (T && !SV.trial && T[3](s, f) && ++p.n >= T[2]) SV.trial = { cmd, i: p.i }, p.i++, p.n = 0, say.push(`${cmd} has passed a trial: ${T[0]}.`), chron(`${esc(cmd)} passes the trial “${T[0]}”.`);
  if (d.ch != null) SV.champs = (SV.champs || 0) + 1, SV.ae = (SV.ae || 0) + aetherOf(f), say.push(`The champion leaves ${aetherOf(f)} aether behind.`);
  say.push(...deedCheck(s, f, d, w));
  if (say.length) res.hero = say;
}
function deedCheck(s, f, d, w) {
  const D_ = (SV.deeds ??= {}), out = [];
  for (const [k, t] of Object.entries(deedsNow())) if (!D_[k] && t.ok(s, f, d, w)) { D_[k] = SV.day; SV.title ||= k; out.push(`A new title: ${SV.name} ${t.n}.`); chron(`People call ${esc(SV.name)} ${t.n} now.`); }
  return out;
}

// ---------- the workshop ----------
const AE = [1, 3, 10, 25], AECOST = [6, 18, 55]; // mythic cards can't be made
const canMake = n => { const c = find(n); return !!c && C.okCard(c) && !C.isBasic(n) && C.rarity(n) >= 0 && C.rarity(n) < 3 && !C.GC.includes(n) && !C.banned.has(n); };
const scrap = () => spares().filter(n => !C.isBasic(n) && C.rarity(n) < 4).sort((a, b) => C.rarity(a) - C.rarity(b) || C.price(a) - C.price(b));
const scrapAll = () => scrap().filter(n => C.rarity(n) === 0 && !C.within(n, ci()));
const aeChip = n => `<span class="zae">${n} aether</span>`;
function shopTab(p) {
  const a = SV.ae || 0, q = p.wk || 'make', all = scrapAll();
  let L = (SV.seen || []).filter(n => !owned(n) && canMake(n));
  const tot = L.length;
  if (!p.wall) L = L.filter(n => C.within(n, ci()));
  L.sort((x, y) => C.rarity(y) - C.rarity(x) || find(x).cmc - find(y).cmc);
  return `${p.s ? forgeRow() + smithRow(siteOf(p.s)) : ''}<div class="it"><div><b>You have ${a} aether</b><span>Break down spare cards to get aether. Make cards that your enemies have played against you.</span></div>${btn('wkt', 'Make', 'data-i="make"', q === 'make' ? 'on' : '')}${btn('wkt', 'Break down', 'data-i="break"', q === 'break' ? 'on' : '')}</div>
  ${q === 'make' ? `<p class="dim">${tot ? `${L.length} of ${tot} recipes${p.wall ? '' : ' fit your commander’s colors'}.` : 'You know no recipes yet. You learn one from every card an enemy plays in a duel.'}</p>${tot ? btn('wkall', p.wall ? 'Only my colors' : 'Show all colors') : ''}<div class="gr">${L.slice(0, 90).map(n => { const g = AECOST[C.rarity(n)]; return tile(n, 'wkmake', { off: g > a, foot: `${aeChip(g)} ${chip(C.rarity(n))}` }); }).join('')}</div>`
    : `<p class="dim">Only cards that aren’t in one of your decks. They are gone afterwards.</p>${all.length > 1 ? btn('wkmany', P.sure ? `Really break down ${all.length} cards?` : `Break down ${all.length} commons in other colors for ${all.length * AE[0]} aether`) : ''}<div class="gr">${scrap().slice(0, 90).map(n => tile(n, 'wkbreak', { foot: `${aeChip('+' + AE[Math.max(0, C.rarity(n))])} ${chip(C.rarity(n))}` })).join('') || '<p class="dim">You have no spare cards.</p>'}</div>`}`;
}

// ---------- the page of the hero ----------
const pips = (n, m) => `<span class="zpip" aria-label="${n} of ${m}">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const talentList = () => `<h2>Talents</h2>${Object.keys(SV.perks).filter(k => PERKS[k] && !PERKS[k].attr).sort((a, b) => (PERKS[b].epic || 0) - (PERKS[a].epic || 0)).map(k => `<div class="it${PERKS[k].epic ? ' zep' : ''}"><div><b>${PERKS[k].n}${SV.perks[k] > 1 ? ` × ${SV.perks[k]}` : ''}</b><span>${PERKS[k].x}${k === 'e_bond' && SV.bond ? ` Now: ${esc(SV.bond)}.` : ''}</span></div>${k === 'e_bond' ? btn('bonds', 'Choose the card') : ''}</div>`).join('') || '<p class="dim">You learn a talent at every third level.</p>'}`;
function classBox() {
  const now = clsNow(), L = clsOpen(), near = Object.keys(CLS).filter(k => !L.includes(k)).map(k => [k, CLS[k][3](), CLS[k][2]]).filter(x => x[1] > 0).sort((a, b) => b[1] / b[2] - a[1] / a[2]).slice(0, 3);
  const one = k => { const c = CLS[k], r = clsRank(k), n = clsWins(k); return `<div class="zcls"><b>${c[0]} ${ROM[r]}</b><small>${c[3]()} ${c[1]} in your deck. ${r < 3 ? `${CLSAT[r] - n} more victories to the next rank.` : 'Highest rank.'}</small><ol>${c[4].map((q, i) => `<li class="${i < r ? 'on' : ''}">${q[0]}</li>`).join('')}</ol></div>`; };
  return `<h2>Class</h2>${now ? one(now) : '<p>You have no class yet. Your deck decides: enough cards of one kind make you a master of it.</p>'}${L.length > 1 ? `<p class="dim">Your deck supports more than one class:</p><div class="ac">${L.map(k => btn('cls', `${CLS[k][0]} ${ROM[clsRank(k)]}`, `data-i="${k}" aria-pressed="${k === now}"`, k === now ? 'on' : '')).join('')}</div>` : ''}${near.length ? `<p class="dim">Within reach: ${near.map(([k, n, m]) => `${CLS[k][0]} (${n} of ${m} ${CLS[k][1]})`).join(', ')}.</p>` : ''}`;
}
function pathBox() {
  const cmd = SV.deck.cmd, p = SV.path?.[cmd] || { i: 0, n: 0 };
  return `<h2>The path of ${esc(cmd)}</h2>${TRIALS(cmd).map((t, i) => `<div class="it${i < p.i ? ' zdn' : ''}"><div><b>${i + 1}. ${t[0]}${i === p.i && t[2] > 1 ? ` (${p.n}/${t[2]})` : ''}</b><span>${i < p.i ? 'Passed. ' : i === p.i ? '' : 'Later. '}${t[1]}. Reward: ${PATHGET[i][0].toLowerCase() + PATHGET[i].slice(1)}.</span></div></div>`).join('')}`;
}
const titleBox = () => { const T = deedsNow(), got = Object.keys(T).filter(k => SV.deeds?.[k]); return `<h2>Titles</h2><p class="dim">A title is an honor and nothing else. You wear one at a time. ${got.length} of ${Object.keys(T).length} earned.</p><div class="ztit">${Object.entries(T).map(([k, t]) => (SV.deeds?.[k] ? `<button class="on" data-a="sh" data-x="title_" data-i="${k}" aria-pressed="${SV.title === k}"><b>${t.n}</b><small>${t.x}</small></button>` : `<div><b>${t.x}</b><small>${t.n}</small></div>`)).join('')}</div>`; };
const HEROPAN = {
  blesspick: () => box('', `<h1>Two blessings</h1><p>You can only carry one blessing at a time. Which one stays?</p><div class="zopt">${btn('blessdo', blessRow(SV.bless[0]), 'data-i="0"')}${btn('blessdo', blessRow(SV.bless2), 'data-i="1"')}</div>`),
  bag: () => box('zwide', `${bagList()}<div class="ac">${btn('close', 'Close', '', 'p')}</div>`),
  hero: () => box('zwide', `<header class="chh">${face(hero, 3)}<div><h1>${esc(SV.name)}</h1><p>Level ${SV.lv}${heroName() ? ` ${heroName()}` : ''}</p></div></header>${classBox()}${pathBox()}${heroSheet()}${oathList()}${talentList()}${titleBox()}<div class="ac">${btn('bag', 'Your things')}${btn('close', 'Close', '', 'p')}</div>`),
  trial: p => box('zwide', `<h1>${TRIALS(p.cmd)[p.i][0]}</h1><p>${['You know each other now. You know who snores and who carries the bags.', 'For a moment you both had the same thought. It was a good one.', 'They will tell stories about the two of you, and some of them will even be true.'][p.i]}</p><p class="note">${esc(p.cmd)} has passed trial ${p.i + 1} of 3.</p>${p.cards.length ? `<h2>Choose a card</h2><div class="gr zbig">${p.cards.map(n => tile(n, 'trialc', { foot: chip(C.rarity(n)) })).join('')}</div>` : `<div class="ac">${btn('trialc', 'Take 100 gold', '', 'p')}</div>`}`)
};
const HEROD = {
  ...GEARD,
  blessdo(d) { if (!SV.bless2) return; if (d.i === '1') SV.bless = [SV.bless2]; SV.bless2 = null; SND.fx('magic'); close(); },
  hero() { open({ k: 'hero' }); },
  bag() { open({ k: 'bag' }); },
  cls(d) { if (!clsOpen().includes(d.i)) return; SV.cls = d.i; SND.fx('magic'); save(); panel(); hud(1); },
  title_(d) { if (!SV.deeds?.[d.i]) return; SV.title = SV.title === d.i ? '-' : d.i; SND.fx('card'); save(); panel(); hud(1); },
  trialc(d) { if (!SV.trial) return; SV.trial = null; if (d.n) gain(d.n), toast(`${d.n} joins your collection.`, 'good'); else SV.gold += 100; close(); },
  wkt(d) { P.wk = d.i; P.sure = 0; panel(); },
  wkall() { P.wall = !P.wall; panel(); },
  wkmake(d) { const g = AECOST[C.rarity(d.n)]; if (!canMake(d.n) || owned(d.n) || !SV.seen?.includes(d.n) || !((SV.ae || 0) >= g)) return; SV.ae -= g; SV.made = (SV.made || 0) + 1; gain(d.n); SND.fx('magic'); toast(`You have made ${d.n}.`, 'good'); deedCheck().forEach(t => toast(t, 'good')); save(); panel(); hud(1); },
  wkbreak(d) { if (!scrap().includes(d.n)) return; SV.coll = SV.coll.filter(x => x !== d.n); SV.ae = (SV.ae || 0) + AE[Math.max(0, C.rarity(d.n))]; SND.fx('card'); save(); panel(); },
  wkmany() { if (!P.sure) { P.sure = 1; return panel(); } const L = new Set(scrapAll()); SV.coll = SV.coll.filter(n => !L.has(n)); SV.ae = (SV.ae || 0) + L.size * AE[0]; P.sure = 0; SND.fx('magic'); save(); panel(); }
};
// a new class shows as soon as the deck is closed
function clsNews() {
  const k = clsNow();
  if (k && k !== SV.clsOld) toast(`Your deck makes you ${/^[AEIOU]/.test(CLS[k][0]) ? 'an' : 'a'} ${CLS[k][0]}.`, 'good');
  SV.clsOld = k;
}
const heroNote = p => (p.hero || []).map(t => `<p class="note zhn">${esc(t)}</p>`).join('') + (p.recipes ? `<p class="dim">${p.recipes} new recipe${p.recipes > 1 ? 's' : ''} for the workshop.</p>` : '');
// every card an enemy shows on the table is noted while the duel runs: whoever loses takes all of it along
function heroSeen() {
  const d = SV?.duel;
  if (!d || d.kind === 'arena' || !G?.players || G.over) return;
  const L = (d.seen ??= []), n0 = L.length;
  for (const p of G.players.slice(1)) for (const z of ['bf', 'gy', 'ex']) for (const i of p[z]) if (i.k && i.o !== 0 && !L.includes(i.k)) L.push(i.k);
  if (L.length > n0) save();
}
