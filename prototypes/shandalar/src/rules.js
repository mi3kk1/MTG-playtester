// Every great enemy has a rule of its own that counts for the whole table, for both sides. It is known before the duel, so a deck can be made for it.
// e: happens at the beginning of your turn, every so many rounds. on: 'gy' a creature card goes to a graveyard, 'hit' somebody loses 3 or more life at once, 'cut' somebody loses life; once per round
// fx: gets the round and the memory of the rule, or whom it happened to and the card. false: nothing has happened, so nothing is said
const all_ = () => G.players.filter(q => !q.dead), each = f => all_().forEach(q => !q.dead && f(q));
const crs = q => q.bf.filter(i => card(i).cr), lands = q => q.bf.filter(i => i.k && find(i.k)?.land).length;
const byPow = (q, tok) => crs(q).filter(i => tok || i.k).sort((a, b) => eng.pow(b) - eng.pow(a)), topOf = (q, tok) => byPow(q, tok)[0], lowOf = (q, tok) => byPow(q, tok).at(-1);
const mostOf = f => { const L = all_(), m = Math.max(...L.map(f)); return L.filter(q => f(q) === m); };
const LAWOF = {
  shandalar: {
    lordW: { n: "The Law of Equals", x: "Every second round, whoever controls the most creatures loses 1 life for each creature more than the others, up to 3.", e: 2,
      fx: () => { const L = all_().map(q => [q, crs(q).length]).sort((a, b) => b[1] - a[1]); if (L[0][1] > L[1][1]) eng.hurt(L[0][0], Math.min(3, L[0][1] - L[1][1]), 'The Law of Equals'); } },
    lordU: { n: "The Water Rises", x: "Every third round, the strongest creature card of every player goes back to its owner’s hand.", e: 3,
      fx: () => each(q => { const i = topOf(q); if (i) eng.move(i, 'hand', { force: 1 }); }) },
    lordB: { n: "Nobody Rests Here", x: "The first creature card in each round that goes to a graveyard leaves its owner a 2/2 Zombie.", on: 'gy',
      fx: q => inkTok(q, TK.zombie) },
    lordR: { n: "Burning Air", x: "Every second round, everybody loses 2 life and gets a Treasure out of the ashes.", e: 2,
      fx: () => each(q => { eng.hurt(q, 2, 'Burning Air'); inkTok(q, TK.treasure); }) },
    lordG: { n: "Grow, or Be Grown Over", x: "Every second round, the strongest creature of every player gets a +1/+1 counter.", e: 2,
      fx: () => each(q => { const i = topOf(q, 1); if (i) eng.put(i, 'p1', 1); }) },
    last: { n: "Five Planes at Once", x: "Every second round another plane shines through, for everybody: 3 life, a card, 3 life lost, a Treasure, a +1/+1 counter for the strongest creature. Then it begins again.", e: 2,
      fx: r => each(q => [() => eng.gain(q, 3), () => eng.draw(q, 1), () => eng.hurt(q, 3, 'Five Planes'), () => inkTok(q, TK.treasure), () => { const i = topOf(q, 1); if (i) eng.put(i, 'p1', 1); }][(r / 2 - 1) % 5]()) }
  },
  zendikar: {
    lordW: { n: "The Silence of Emeria", x: "Every third round, the strongest creature of every player is tapped and gets a stun counter.", e: 3,
      fx: () => each(q => { const i = topOf(q, 1); if (i) i.tap = 1, eng.put(i, 'stun', 1); }) },
    lordU: { n: "Low Tide, High Tide", x: "Every third round, the weakest creature card of every player is washed back to its owner’s hand.", e: 3,
      fx: () => each(q => { const i = lowOf(q); if (i) eng.move(i, 'hand', { force: 1 }); }) },
    lordB: { n: "The Land Remembers", x: "Every round, whoever has more lands than a round ago makes all others lose 1 life.", e: 1,
      fx: (r, B) => { const n = G.players.map(lands), L = all_().filter(q => B.g && n[q.i] > B.g[q.i]); B.g = n; for (const q of L) each(z => z !== q && eng.hurt(z, 1, 'The Land Remembers')); return L.length > 0; } },
    lordR: { n: "The Mountain Is Awake", x: "Every second round, every player puts a basic land from the library onto the battlefield tapped.", e: 2,
      fx: () => each(q => bringLand(q)) },
    lordG: { n: "Walking Valleys", x: "Every third round, whoever has the most lands gets a 3/1 Elemental with trample and haste.", e: 3,
      fx: () => mostOf(lands).forEach(q => inkTok(q, TK.elemental)) },
    last: { n: "A Bottomless Hunger", x: "Every fourth round, the weakest creature of every player is exiled, and with it the top five cards of every library.", e: 4,
      fx: () => each(q => { const i = lowOf(q, 1); if (i) eng.move(i, 'ex'); q.ex.push(...q.lib.splice(0, Math.min(5, q.lib.length - 1))); }) },
    last2: { n: "Nothing Is Where It Was", x: "Every second round, everybody draws a card and loses 2 life.", e: 2,
      fx: () => each(q => { eng.draw(q, 1); eng.hurt(q, 2, 'Distortion'); }) }
  },
  ravnica: {
    lordW: { n: "The Ranks Close", x: "Every second round, whoever controls the fewest creatures gets a 1/1 Soldier.", e: 2,
      fx: () => mostOf(q => -crs(q).length).forEach(q => inkTok(q, TK.soldier)) },
    lordU: { n: "The Riddle of Kefnet", x: "Every second round, whoever has the fewest cards in hand draws a card.", e: 2,
      fx: () => mostOf(q => -q.hand.length).forEach(q => eng.draw(q, 1)) },
    lordB: { n: "The Goddess Is Hungry", x: "Every third round, everybody loses their weakest creature and draws a card for it.", e: 3,
      fx: () => each(q => { const i = lowOf(q, 1); if (i) { eng.move(i, 'gy'); eng.draw(q, 1); } }) },
    lordR: { n: "Pain Is Profit", x: "The first one in each round who loses 3 or more life at once gets a Treasure for it.", on: 'hit',
      fx: q => inkTok(q, TK.treasure) },
    lordG: { n: "Only Strength Counts", x: "Every second round, whoever controls the strongest creature draws a card and gains 2 life.", e: 2,
      fx: () => { const L = all_().filter(q => crs(q).length); if (!L.length) return false; mostOf(q => (topOf(q, 1) ? eng.pow(topOf(q, 1)) : -99)).forEach(q => { eng.draw(q, 1); eng.gain(q, 2); }); } },
    last: { n: "The Elderspell", x: "Every third round, every player puts the top three cards of the library into the graveyard. Whoever has the fullest graveyard then draws a card.", e: 3,
      fx: () => { each(q => q.gy.push(...q.lib.splice(0, Math.min(3, q.lib.length - 1)))); mostOf(q => q.gy.length).forEach(q => eng.draw(q, 1)); } }
  },
  innistrad: {
    lordW: { n: "Every Wound Goes Deep", x: "The first one in each round who loses life loses 1 more.", on: 'cut',
      fx: q => eng.hurt(q, 1, 'Two Voices') },
    lordU: { n: "Spare Parts", x: "Every third round, whoever has two creature cards in the graveyard loses them to the needle and gets a 2/2 Zombie.", e: 3,
      fx: () => { let n = 0; each(q => { const L = q.gy.filter(i => find(i.k)?.cr).slice(0, 2); if (L.length < 2) return; n = 1; L.forEach(i => eng.move(i, 'ex')); inkTok(q, TK.zombie); }); return !!n; } },
    lordB: { n: "Undying", x: "The first creature card in each round that goes to a graveyard returns to its owner’s hand.", on: 'gy',
      fx: (q, id) => { const i = q.gy.find(i => i.id === id); if (i) eng.move(i, 'hand', { force: 1 }); } },
    lordR: { n: "The Doors Are Locked", x: "Every second round, everybody loses 1 life and gets a Blood token.", e: 2,
      fx: () => each(q => { eng.hurt(q, 1, 'The Party'); inkTok(q, TK.blood); }) },
    lordG: { n: "The Swamp Swallows", x: "Every third round, one basic land of everybody with five or more lands sinks into the graveyard, and that player draws two cards.", e: 3,
      fx: () => { let n = 0; each(q => { const i = lands(q) > 4 && (q.bf.find(i => C.isBasic(i.k) && i.tap) || q.bf.find(i => C.isBasic(i.k))); if (i) { n = 1; eng.move(i, 'gy'); eng.draw(q, 2); } }); return !!n; } },
    last: { n: "Blessing and Madness", x: "Every second round, Avacyn blesses or strikes everybody: first 3 life for all, the next time 3 life lost.", e: 2,
      fx: r => each(q => (r / 2 % 2 ? eng.gain(q, 3) : eng.hurt(q, 3, 'Avacyn'))) },
    last2: { n: "No More Night", x: "Every second round, everybody loses life: first 1, then 2, then 3 and so on.", e: 2,
      fx: r => each(q => eng.hurt(q, r / 2, 'No More Night')) }
  },
  phyrexia: {
    lordW: { n: "Everything Multiplies", x: "Every second round, every creature with a +1/+1 counter and every player with a poison counter gets another one.", e: 2,
      fx: () => { let n = 0; each(q => { for (const i of crs(q)) if (i.p1 > 0) n = 1, eng.put(i, 'p1', 1); if (q.pm?.poison > 0) n = 1, eng.putP(q, 'poison', 1); }); return !!n; } },
    lordU: { n: "The Correction", x: "Every second round, whoever has the most cards in hand loses 1 life for each card more than the others, up to 3.", e: 2,
      fx: () => { const L = all_().sort((a, b) => b.hand.length - a.hand.length), n = L[0].hand.length - L[1].hand.length; if (n < 1) return false; eng.hurt(L[0], Math.min(3, n), 'The Correction'); } },
    lordB: { n: "The Whispering", x: "Every second round, everybody draws a card and loses 2 life.", e: 2,
      fx: () => each(q => { eng.draw(q, 1); eng.hurt(q, 2, 'The Whispering'); }) },
    lordR: { n: "The Furnace Doors Open", x: "Every second round, everybody loses 2 life and gets a Treasure out of the ashes.", e: 2,
      fx: () => each(q => { eng.hurt(q, 2, 'The Furnace'); inkTok(q, TK.treasure); }) },
    lordG: { n: "The Weak Are Food", x: "Every third round, everybody with two or more creatures loses the weakest one, and the strongest one gets two +1/+1 counters.", e: 3,
      fx: () => { let n = 0; each(q => { if (crs(q).length < 2) return; n = 1; const a = topOf(q, 1); eng.move(lowOf(q, 1), 'gy'); if (q.bf.includes(a)) eng.put(a, 'p1', 2); }); return !!n; } },
    last: { n: "The Mother of Machines", x: "Every third round, everybody gets a 1/1 Phyrexian Mite. Whoever controls the fewest creatures after that gets a poison counter.", e: 3,
      fx: () => { each(q => inkTok(q, TK.mite)); const L = mostOf(q => -crs(q).length); if (L.length < all_().length) L.forEach(q => eng.putP(q, 'poison', 1)); } }
  }
};
const tableLaw = f => (f && f.tier >= 4 ? LAWOF[ST.id]?.[f.id] : null);
const lawNow = () => (MODE && U.view === 'game' && G && SV?.duel && SV.duel.kind !== 'arena' ? SV.duel.foes.map(id => tableLaw(foeOf(id))).find(Boolean) : null);
const tableLawBox = f => { const l = tableLaw(f); return l ? `<div class="zlaw"><b>${l.n}</b><span>${l.x}</span><small>It counts for both of you.</small></div>` : ''; };
const roundNo = () => Math.ceil(G.turns / G.players.length);
// looked at before every picture of the table. G.shW: r the round in which it has happened last, l the life of everybody, k the graveyards, q what waits
function lawCheck() {
  const w = lawNow();
  if (!w || G.over) return;
  const B = (G.shW ??= { r: 0, l: [], k: {}, q: null }), r = roundNo(), on = G.turns > 0;
  if (w.on === 'gy') for (const q of G.players) for (const i of q.gy) if (!B.k[i.id]) { B.k[i.id] = 1; if (on && !B.q && B.r !== r && find(i.k)?.cr) B.r = r, B.q = [q.i, i.id]; }
  if (w.on === 'gy') for (const q of G.players) for (const i of q.bf) delete B.k[i.id];
  if (w.on === 'hit' || w.on === 'cut') { if (on && !B.q && B.r !== r) for (const q of G.players) if (!q.dead && B.l[q.i] - q.life >= (w.on === 'hit' ? 3 : 1)) { B.r = r; B.q = [q.i, 0]; break; } B.l = G.players.map(q => q.life); }
  if (w.e && on && G.active === 0 && r % w.e === 0 && B.r !== r) B.r = r, B.q = [r];
  if (!B.q || G.players[0].dead || !calm_() || inkT) return;
  const id = G.nid;
  inkT = setTimeout(() => {
    inkT = 0;
    if (U.view !== 'game' || !G || G.over || G.nid !== id || !calm_() || !G.shW?.q) return U.view === 'game' && G && !G.over && render();
    let said = true;
    tableDo(() => {
      const B = G.shW, [a, i] = B.q; B.q = null;
      said = (w.e ? w.fx(a, B) : G.players[a].dead ? false : w.fx(G.players[a], i)) !== false;
      if (said) log(0, `${w.n}: ${w.x}`, 'q');
      if (w.on === 'hit' || w.on === 'cut') B.l = G.players.map(q => q.life);
    });
    if (said) PLUS.toast(`${w.n}: ${w.x}`), SND.fx('alert');
  }, 0);
}
// the rule hangs over the table; at the beginning it is unrolled
function lawChip() {
  const w = !G?.over && lawNow(), old = $('#zrl');
  if (!w) return old?.remove();
  const e = old || document.createElement('div');
  if (!old) { e.id = 'zrl'; e.dataset.on = G.turns > 1 || innerWidth < 821 ? '' : 1; e.onclick = () => { e.dataset.on = e.dataset.on ? '' : 1; e.dataset.t = 1; SND.fx('click'); lawChip(); }; document.body.append(e); }
  if (e.dataset.on && !e.dataset.t && G.turns > 2) e.dataset.on = '';
  const r = Math.max(1, roundNo()), n = w.e ? (r % w.e ? w.e - (r % w.e) : G.shW?.r === r ? w.e : 0) : -1;
  const h = `<button aria-expanded="${!!e.dataset.on}" title="The rule at this table">${icon_('hammer', '#d9b45a')}<b>${w.n}</b></button>${e.dataset.on ? `<div><p>${w.x}</p><small>It counts for both of you.${n < 0 ? '' : ` ${n === 0 ? 'It happens in this round.' : n === 1 ? `Next time in ${n} round.` : `Next time in ${n} rounds.`}`}</small></div>` : ''}`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  const L = ['#zph', '#shal'].map(s => $(s)?.getBoundingClientRect()).filter(Boolean), slim = innerWidth <= 1150;
  e.style.left = (slim ? 6 : L.length ? Math.max(...L.map(q => q.right)) + 8 : 436) + 'px';
  e.style.top = slim ? (L.length ? Math.max(...L.map(q => q.bottom)) + 6 + 'px' : 'calc(43% - 40px)') : '5px';
}
