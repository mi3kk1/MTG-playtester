// The people of the regions remember what you do. SV.rep holds a number for every region (WUBRG and X), from -5 to 10.
const FACTIONS = {
  shandalar: { W: 'The Knights of the Plains', U: 'The Coast Mages', B: 'The Moorfolk', R: 'The Goblin Clans', G: 'The Elves of the Elderwood', X: 'The Free Traders' },
  zendikar: { W: 'The Kor of Sejiri', U: 'The Merfolk of Tazeem', B: 'The Vampires of Guul Draz', R: 'The Goblins of Akoum', G: 'The Elves of Ondu', X: 'The Sea Gate Expedition' },
  ravnica: { W: 'The Boros Legion', U: 'The Simic Combine', B: 'The Golgari Swarm', R: 'The Izzet League', G: 'The Gruul Clans', X: 'The Guildless' },
  innistrad: { W: 'The Cathars of Gavony', U: 'The Fishers of Nephalia', B: 'The Moorland Wardens', R: 'The Villagers of Stensia', G: 'The Hunters of Kessig', X: 'The Church of Avacyn' },
  phyrexia: { W: 'The Auriok', U: 'The Neurok', B: 'The Moriok', R: 'The Vulshok', G: 'The Viridian Elves', X: 'The Mirran Resistance' }
};
const FRIEND = 4, SWORN = 8, HOSTILE = -3;
const faction = c => FACTIONS[ST.id][c], repOf = c => SV.rep[c] || 0;
const standing = (c, n = repOf(c)) => (n >= SWORN ? 'Sworn' : n >= FRIEND ? 'Friendly' : n <= HOSTILE ? 'Hostile' : n < 0 ? 'Wary' : 'Neutral');
const sworn = () => Object.keys(FACTIONS[ST.id]).filter(c => repOf(c) >= SWORN);
const repCut = c => ({ Sworn: 0.75, Friendly: 0.85, Neutral: 1, Wary: 1.2, Hostile: 1.2 })[standing(c)];
const TELLS = {
  Sworn: 'You are one of theirs. Prices are a quarter lower, and in the last battle they take 3 life from the enemy.',
  Friendly: 'Prices are 15 % lower, and there is a special job for you on the notice board.',
  Neutral: 'They wait and see who you are.',
  Wary: 'They charge you a fifth more.',
  Hostile: 'Nobody sells you anything. Help at the inn or finish a quest to change that.'
};
function repAdd(c, n, max = 10) {
  if (n > 0) n += n * bon('fame');
  const a = repOf(c), b = n > 0 ? Math.max(a, Math.min(max, a + n)) : Math.max(-5, a + n);
  if (a === b) return;
  SV.rep[c] = b;
  const s = standing(c, b), t = faction(c);
  if (s !== standing(c, a)) toast(`${t}: ${s.toLowerCase()}. ${TELLS[s]}`, n > 0 ? 'good' : 'bad');
  else toast(`${t} ${n > 0 ? 'think better of you' : 'think less of you'} (${b > 0 ? '+' : ''}${b}).`, n > 0 ? 'good' : 'bad');
}
const native = f => !f.army && !f.walker && f.tier < 4 && !/rival|self/.test(f.id);
// after a duel on the road
function repDuel(res, d, f) {
  if (!res.win) return;
  const c = d.site && siteOf(d.site) ? siteOf(d.site).c : biomeAt(...SV.pos);
  if (d.kind === 'siege') repAdd(c, 3);
  if (d.kind !== 'roam') return;
  if (f.army) repAdd(c, 1, FRIEND);
  else if (native(f)) res.folk = c;
}
// whoever takes too much gets a name for it
function tookFrom(c) {
  SV.took = (SV.took || 0) + 1;
  if (SV.took % 3 === 0 && repOf(c) > HOSTILE) repAdd(c, -1);
}
const repLine = s => `<p class="rep ${standing(s.c).toLowerCase()}"><b>${faction(s.c)}: ${standing(s.c)}</b><span class="rbar" title="${repOf(s.c)} of 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < repOf(s.c) ? 'on' : i < -repOf(s.c) ? 'no' : ''}"></i>`).join('')}</span><small>${TELLS[standing(s.c)]}</small></p>`;
const helpRow = s => { const day = SV.gave?.[s.c] === SV.day; return `<div class="it"><div><b>Help the people here</b><span>${faction(s.c)} remember who shared something. Once a day.</span></div>${btn('hgive', 'Give 15 food', `data-i="food" ${day || SV.food < 15 ? 'disabled' : ''}`)}${btn('hgive', 'Give 60 gold', `data-i="gold" ${day || SV.gold < 60 ? 'disabled' : ''}`)}</div>`; };
// a special job for friends
function friendQuest(s, r) {
  if (repOf(s.c) < FRIEND) return [];
  const L = FOES.filter(f => f.tier === 3 && f.home.includes(s.c) && !(ST.theme && native(f) && FOES.some(x => x.army && x.tier === 3))), f = r.pick(L.length ? L : FOES.filter(f => f.tier === 3));
  return [{ id: 'f' + stockKey(s), type: 'bounty', foe: f.id, need: 1, have: 0, gold: 180, from: s.id, friend: 1, card: C.loot(r, { ci: ci(), n: 1, rar: [0, 0, 5, 2], not: SV.coll })[0] }];
}
// the present of a people that has sworn you friendship, once
function swornGift(s) {
  if (repOf(s.c) < SWORN || SV.gift[s.c]) return false;
  const r = C.rng(C.hash(SV.seed + 'gift' + s.c)), own = s.c === 'X' ? ci() || 'WUBRG' : [...new Set(ci() + s.c)].join('');
  const L = [...new Set([...C.legends(r, own, 1), ...C.loot(r, { ci: own, n: 4, rar: [0, 0, 1, 4], not: SV.coll })])].filter(n => !owned(n)).slice(0, 3);
  open({ k: 'gift', s: s.id, cards: L });
  return true;
}
const repList = () => `<h2>The people</h2><div class="zgl">${Object.keys(FACTIONS[ST.id]).map(c => `<span class="${repOf(c) >= FRIEND ? 'on' : ''}"><i class="sl ${c}"></i><b>${faction(c)}</b><small>${standing(c)} (${repOf(c) > 0 ? '+' : ''}${repOf(c)}), ${REGION[c].replace(/^The /, 'the ')}</small></span>`).join('')}</div>`;

// ---------- a duel for cards ----------
// what the opponent would put on the table, and what you would have to put next to it
function stakes(f, seed) {
  const L = [...new Set(deckOf(f, seed).cards.map(x => x[0]))].filter(n => !C.isBasic(n) && !owned(n) && !C.GC.includes(n) && C.rarity(n) >= 2).sort((a, b) => (C.within(b, ci()) - C.within(a, ci())) * 100 + C.price(b) - C.price(a));
  const theirs = L.slice(0, 3), need = theirs.length ? Math.min(...theirs.map(C.rarity)) : 9;
  const mine = [...new Set([...spares(), ...SV.deck.cards.map(x => x[0])])].filter(n => !C.isBasic(n) && !leadsDeck(n) && !C.GC.includes(n) && C.rarity(n) >= need).sort((a, b) => C.price(a) - C.price(b));
  // a worthless rare against a treasure is no bet
  const fair = (m, t) => C.rarity(m) >= C.rarity(t) && C.price(m) >= C.price(t) * 0.4;
  return { theirs: theirs.filter(t => mine.some(m => fair(m, t))), mine, fair };
}
const canStake = (f, seed) => { if (SV.ante || f.tier < 2 || !native(f) && !f.army) return false; const s = stakes(f, seed); return s.theirs.length > 0 && s.mine.length > 0; };
Object.assign(MORE.PAN, {
  gift: p => { const s = siteOf(p.s); return box('zwide', `<h1>${faction(s.c)}</h1><p>In ${esc(s.name)} everybody has come together, and for once nobody wants anything from you. An old hand puts a small chest in front of you. “You stood by us, again and again. Now we stand by you. When you go to the last battle, you do not go alone.”</p><h2>Choose a present</h2><div class="gr zbig">${p.cards.map(n => tile(n, 'gtake', { foot: chip(C.rarity(n)) })).join('')}</div>${p.cards.length ? '' : `<div class="ac">${btn('gtake', 'Thank you', '', 'p')}</div>`}`); },
  stake: p => {
    const f = foeOf(p.id), S_ = stakes(f, p.seed), t = p.t ?? S_.theirs[0], L = S_.mine.filter(n => S_.fair(n, t)), m = L.includes(p.m) ? p.m : null;
    return box('zwide', `<h1>A duel for cards</h1><p>${esc(f.n)} is willing to bet. The winner keeps both cards. Whoever wants something rare has to risk something of similar worth.</p><h2>You want to win</h2><div class="gr zbig">${S_.theirs.map(n => tile(n, 'stwant', { on: n === t, foot: chip(C.rarity(n)) })).join('')}</div><h2>You stake</h2>${L.length ? `<div class="gr">${L.slice(0, 12).map(n => tile(n, 'stmine', { on: n === m, foot: `${chip(C.rarity(n))}${SV.deck.cards.some(x => x[0] === n) ? ' <small>in your deck</small>' : ''}` })).join('')}</div>` : '<p class="dim">You have no card that is rare enough for this one.</p>'}<div class="ac">${btn('stgo', m ? `Bet ${esc(m)}` : 'Choose your stake', m ? '' : 'disabled', 'p')}${btn('stback', 'Rather not')}</div>`);
  }
});
Object.assign(MORE.D, {
  gtake(d) { const s = siteOf(P.s); SV.gift[s.c] = SV.day; if (d.n) { gain(d.n); toast(`${d.n} joins your collection.`, 'good'); } save(); open({ k: 'town', s: s.id, tab: 'market' }); },
  hgive(d) { const s = siteOf(P.s); if (SV.gave?.[s.c] === SV.day) return; if (d.i === 'food') { if (SV.food < 15) return; SV.food -= 15; } else { if (SV.gold < 60) return; SV.gold -= 60; } (SV.gave ??= {})[s.c] = SV.day; repAdd(s.c, 1); save(); if (!swornGift(s)) panel(); hud(1); },
  mercy() { if (!P.folk || P.second) return; const c = P.folk; SV.pend = null; repAdd(c, 2); toast('You help them up and let them go with everything they own.', 'good'); save(); close(); },
  stake() { open({ k: 'stake', id: P.id, seed: P.seed }); },
  stwant(d) { P.t = d.n; panel(); },
  stmine(d) { P.m = d.n; panel(); },
  stback() { open({ k: 'meet', id: P.id, seed: P.seed }); },
  stgo() { const f = foeOf(P.id), t = P.t ?? stakes(f, P.seed).theirs[0]; if (!P.m) return; duel({ kind: 'roam', foes: [P.id], seed: P.seed, ante: [P.m, t] }); }
});
