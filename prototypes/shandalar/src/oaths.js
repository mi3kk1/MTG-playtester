// The larger choices of a journey: a gift at the beginning, a pact after every fallen lord, a fire in the night, and trials for those who come back.
// ---------- what waits until the open panel is closed ----------
// SV.due: 'vow' the gift at the beginning, 'pact' after a castle. It stays until the choice is made
const opts = { due: 1 }; // the tests switch it off
function dueNews() {
  if (!SV?.due?.length || !opts.due || G || SV.dun || SV.duel) return false;
  SND.fx('magic');
  open({ k: SV.due[0] });
  save();
  return true;
}

// ---------- the gift at the beginning ----------
// Someone of this world offers four things: something small, something of use, something great with a price, and something strange
const GIVER = {
  shandalar: { n: 'The Voices under the Stone', s: 'altar', x: ['Behind the last house stands a stone that is older than the village. When you lean on it, it is warm, and it speaks with many deep voices at once.', '“We are the Onakke. We built here before your kind had fire. We are dead, and we are bored. Choose something, small one. We do so like to watch.”'] },
  zendikar: { n: 'The Shrine of Three Gods', s: 'hedron', x: ['A merfolk priest keeps three small idols dry: Emeria of the sky, Ula of the sea, Cosi the trickster. He dusts them, although nobody has prayed to them for years.', '“We always thought they were gods,” he says. “Then we saw what woke up in the mountain. It had their faces. Take something. Better you than them.”'] },
  ravnica: { n: 'Window Eleven', s: 'desk', x: ['The office of the Living Guildpact has been closed since the dragon came. Only window eleven is still open, because nobody has filed the form for closing it.', '“You are entitled to one benefit,” says the clerk without looking up. “It has been waiting here in your name for nineteen years. Which one, please? There is a line.” There is no line.'] },
  innistrad: { n: 'The Crossway', s: 'grave', x: ['Where four roads meet, they bury those who must not come back. A lantern stands between the graves, and someone sits next to it who throws no shadow.', '“Everyone who leaves on a night like this gets something from me,” says the voice, very kindly. “It is only polite. And you may even keep your name.”'] },
  phyrexia: { n: 'The Last Mirran Camp', s: 'tent', x: ['Deep under the Furnace Layer thirty people share one lamp. A woman with steady hands washes your face with something that shines like milk and moonlight.', '“We don’t have much,” she says, “and most of us won’t need it for long. Take one thing along. Then at least one thing of us walks out into the light.”'] }
};
// every offer: t, d and what it does, like the options of an encounter
const VOWS = {
  small: [
    { t: 'A purse', d: '90 gold', do: { m: 'It jingles in a friendly way.', gold: 90 } },
    { t: 'Two phials for the belt', d: 'You drink them in the middle of a duel', do: { m: 'They clink at every step.', vial: 2 } },
    { t: 'A good map', d: 'You learn where the five nearest places lie, and get 20 food', do: { m: 'Somebody has marked the bad inns, too.', reveal: 5, food: 20 } },
    { t: 'A story to learn from', d: '45 experience', do: { m: 'You will only understand the end much later.', xp: 45 } }
  ],
  tool: [
    { t: 'A rune stone', d: 'You choose one of three', do: { m: 'It is heavier than it looks.', stone: 3 } },
    { t: 'A card from the chest', d: 'You choose one of three uncommon cards', do: { m: 'The lid creaks.', pick: [0, 1, 0, 0] } },
    { t: 'Company for the first days', d: 'For 5 duels a 2/2 Knight begins at your side', do: { m: '“Only as far as the river,” says the knight.', bless: { n: 'As Far as the River', x: 'A 2/2 Knight begins at your side.', left: 5, do: { tok: TK.knight } } } },
    { t: 'A quiet mind', d: 'For 6 duels your first opening hand has three or four lands', do: { m: 'Your hands stop shaking.', bless: { n: 'A Quiet Mind', x: 'Your first opening hand has three or four lands.', left: 6, do: { hand: 1 } } } }
  ],
  great: [
    { t: 'A mighty card, and what sticks to it', d: 'You choose one of three rare cards. It carries a curse until you have won three duels with it', do: { m: 'It hums when you touch it. Not in a good way.', hexpick: [0, 0, 1, 0.1] } },
    { t: 'A rare card, for everything you carry', d: 'You choose one of three rare cards and begin without gold and without food', do: { m: 'Your pockets have never been so light.', gold: -9999, food: -30, pick: [0, 0, 1, 0] } },
    { t: 'Two rune stones, for a little blood', d: 'You begin all duels with 1 less life from now on', do: { m: 'It is only a small cut.', stones: 2, life: -1 } },
    { t: 'Strong hearts, and strong enemies', d: 'Two heart shards. For your first 6 duels enemies begin with 5 more life', do: { m: 'Word gets around quickly.', life: 2, bless: { n: 'Word Gets Around', x: 'Enemies begin with 5 more life.', left: 6, do: { foe: -5 } } } }
  ],
  odd: [
    { t: 'Trade in what you don’t need', d: 'Your five cheapest spare cards for three uncommon ones', s: 5, do: { m: 'They are gone before you can change your mind.', cards: 3 } },
    { t: 'Whatever is in the sack', d: 'Nobody knows. Half good, half not so good', do: { p: [0.5, { m: 'A rune stone and a phial!', stones: 1, vial: 1 }, { m: 'It was the sack that wanted something. For 4 duels you begin with 3 less life, and in it lie 60 gold.', gold: 60, bad: 1, bless: { n: 'The Sack Was Hungry', x: '-3 life.', left: 4, do: { life: -3 } } }] } },
    { t: 'A sign for a card of your deck', d: 'Random runes on two random cards. Something else guides the hand', do: { m: 'You wake up with ink on your fingers.', inks: 2 } },
    { t: 'Nothing at all', d: 'It is noted down. Sometimes that is worth more later', do: { m: 'A long silence. “How rare,” somebody says.', mem: 'humble', xp: 15 } }
  ]
};
const vowList = () => { const r = C.rng(C.hash(SV.seed + 'vow')); return Object.values(VOWS).map(L => r.pick(L)); };

// ---------- pacts ----------
// good and bad, for the rest of the journey. do: parts like everywhere; bad things simply have the other sign
const PACTS = {
  crown: { n: 'The Iron Crown', x: 'You begin every duel with a Treasure.', y: 'Enemies begin with 4 more life.', do: [{ tok: TK.treasure }, { foe: -4 }] },
  glass: { n: 'The Heart of Glass', x: 'Enemies begin with 6 less life.', y: 'You begin with 4 less life.', do: [{ foe: 6 }, { life: -4 }] },
  greed: { n: 'The Golden Tongue', x: 'Duels pay 60 % more gold.', y: 'Markets charge you a third more.', do: [{ gold: 0.6 }, { price: -0.33 }] },
  belt: { n: 'The Alchemist’s Belt', x: 'You can carry two more phials, and you get one at once.', y: 'You are always hungry: walking costs twice the food.', do: [{ flasks: 2 }, { glut: 1 }], now: () => brewGet(brewPick(C.rng(SV.seed + SV.day))) },
  day: { n: 'The Vow of Daylight', x: 'You begin duels by day with 5 more life.', y: 'You begin duels at night with 5 less life.', do: [{ life: 5, if: 'day' }, { life: -5, if: 'night' }] },
  dark: { n: 'The Vow of Darkness', x: 'At night a 2/2 Knight begins at your side.', y: 'By day enemies begin with 3 more life.', do: [{ tok: TK.knight, if: 'night' }, { foe: -3, if: 'day' }] },
  first: { n: 'The First Blow', x: 'In the first duel of every day a 3/3 Golem begins at your side.', y: 'You begin every duel with 2 less life.', do: [{ tok: TK.golem, if: 'first' }, { life: -2 }] },
  giant: { n: 'The Mark of the Hunter', x: 'Strong enemies and lords begin with 7 less life.', y: 'They see you from far away, and you can no longer run.', do: [{ foe: 7, if: 'strong' }, { nofly: 1, sneak: -0.5 }] },
  scholar: { n: 'The Open Book', x: 'You choose from one more card after every victory, and duels give 25 % more experience.', y: 'Duels pay a third less gold.', do: [{ pick: 1 }, { xp: 0.25 }, { gold: -0.33 }] },
  soil: { n: 'The Deep Roots', x: 'You begin every duel with a basic land from your library on the battlefield.', y: 'Enemies begin with a Treasure.', do: [{ land: 1 }, { gave: TK.treasure }] },
  smith: { n: 'The Hammer of the Runes', x: 'You receive three rune stones at once.', y: 'One card of your deck is cursed.', do: [], now: () => { stonePick(C.rng(SV.seed + SV.day * 3), 3).forEach(stoneGet); hexSome(); } },
  empty: { n: 'The Beggar’s Bowl', x: 'You find 25 gold every morning.', y: 'You begin every duel with 2 less life.', do: [{ rent: 25 }, { life: -2 }] },
  // one of every world
  seal: { n: 'A Splinter of the Seal', x: 'A 1/1 flying Faerie Dragon begins every duel at your side.', y: 'Lords begin with 8 more life.', w: 'shandalar', do: [{ tok: TK.dragon }, { foe: -8, if: 'boss' }] },
  hedron: { n: 'The Humming Hedron', x: 'The brood of the Eldrazi begins with 9 less life.', y: 'You sleep badly: you walk 15 % slower.', w: 'zendikar', do: [{ foe: 9, if: 'army' }, { speed: -0.15 }] },
  spark: { n: 'A Page of the Elderspell', x: 'Leaders begin with 10 less life.', y: 'You begin every duel with 3 less life.', w: 'ravnica', do: [{ foe: 10, if: 'boss' }, { life: -3 }] },
  moon: { n: 'The Silver Collar', x: 'A 2/2 Wolf begins every duel at your side.', y: 'By day you begin with 4 less life.', w: 'innistrad', do: [{ tok: TK.wolf }, { life: -4, if: 'day' }] },
  oil: { n: 'The Gift of the Praetors', x: 'Enemies begin every duel with two poison counters.', y: 'Every duel leaves a poison counter in your blood.', w: 'phyrexia', do: [{ venom: 2 }, { taint: 1 }] }
};
for (const p of Object.values(PACTS)) p.do = [p.do].flat();
const pactIds = () => Object.keys(PACTS).filter(k => (!PACTS[k].w || PACTS[k].w === ST.id) && !SV.pacts?.includes(k));
const pactList = () => { const r = C.rng(C.hash(SV.seed + 'pact' + (SV.pacts || []).length + lords())), L = r.mix(pactIds()), own = L.find(k => PACTS[k].w); return own && r() < 0.6 ? [own, ...L.filter(k => k !== own).slice(0, 2)] : L.slice(0, 3); };
// a curse for a card that you like
function hexSome(r = C.rng(C.hash(SV.seed + 'hx' + SV.day + SV.wins))) {
  const L = SV.deck.cards.map(x => x[0]).filter(n => !find(n).land && !inkOf(n)).sort((a, b) => C.rarity(b) - C.rarity(a)).slice(0, 10), n = L.length && r.pick(L);
  if (!n) return;
  hexCard(n, r);
  toast(`${n} now carries the ${inkDef(n).n}: ${inkDef(n).x}`, 'bad');
}

// ---------- the fire in the night ----------
const nightNo = () => Math.floor(SV.day + SV.t - 0.5); // the night from one evening to the next morning has one number
const fireNow = () => SV && !SV.dun && !G && night() > 0.5 && SV.fired !== nightNo() && !W.sites.some(s => s.type === 'town' && Math.hypot(s.x - SV.pos[0], s.y - SV.pos[1]) < 2.5);
const firePick = () => spares().filter(n => !find(n).land && !C.isBasic(n)).sort((a, b) => C.price(a) - C.price(b)).slice(0, 5);
function fireOut(t, k = 'good') {
  SV.fired = nightNo();
  if (SV.t > 0.29) { SV.day++; SV.t = 0.3; newDay(); } else SV.t = 0.3;
  if (t) toast(t, k);
  save();
}
const GUEST = () => YARNS[ST.id].fire;
const guestDue = () => { const g = (SV.guest ??= { i: 0, at: 2 }); return GUEST().tales[g.i] && nightNo() >= g.at ? GUEST().tales[g.i] : null; };

// ---------- trials for those who come back ----------
// every trial adds one rule to the ones before it. A won story opens the next one
const TRIAL = [
  { x: 'Enemies begin with 2 more life', do: { foe: -2 } },
  { x: 'Duels pay a fifth less gold', do: { gold: -0.2 } },
  { x: 'Strong enemies begin with a Treasure', do: { gave: TK.treasure, if: 'strong' } },
  { x: 'You begin the journey with a cursed card' },
  { x: 'Markets are a fifth more expensive', do: { price: -0.2 } },
  { x: 'Luck on the road turns against you a little', do: { fortune: -0.12 } },
  { x: 'Lords and the last enemy begin with 8 more life', do: { foe: -8, if: 'boss' } },
  { x: 'You begin duels with 2 less life', do: { life: -2 } }
];
const trialMax = () => Math.min(TRIAL.length, LS.get('sh.trial', {})[campOn ? 'camp' : ST.id] || 0);
function trialWon() { const L = LS.get('sh.trial', {}), k = campOn ? 'camp' : ST.id, n = Math.min(TRIAL.length, (SV.rank || 0) + 1); if ((L[k] || 0) < n) { L[k] = n; LS.set('sh.trial', L); toast(`A new hardship is open for this story: number ${n}.`, 'good'); } }
const trialRow = p => { const m = trialMax(); return `<div><span>Hardship</span><div class="sg">${m ? Array.from({ length: m + 1 }, (_, i) => btn('nrank', i || 'None', `data-i="${i}"`, (p.rank || 0) === i ? 'on' : '')).join('') : '<small class="dim">Opens when you have won this story once</small>'}</div></div>${p.rank ? `<p class="dim ztr">${TRIAL.slice(0, p.rank).map(t => t.x).join('. ')}.</p>` : ''}`; };

const oathParts = () => [...inkParts(), ...(SV.pacts || []).map(k => [PACTS[k], 1]), ...TRIAL.slice(0, SV.rank || 0).filter(t => t.do).map((t, i) => [{ n: `Hardship ${i + 1}`, do: t.do }, 1])];
// what a pact or a trial gives to the other side
function oathTable(d, F, tok) {
  if (d.kind === 'arena') return;
  const w = about(F[0], d);
  d.dark = w.night ? 1 : 0;
  for (const [q, n] of boonParts()) if (q.gave && (!q.if || w[q.if])) for (let i = 0; i < n; i++) tok(G.players[1], q.gave);
}
// the first morning
function oathStart(o) {
  SV.rank = Math.min(o.rank || 0, trialMax());
  SV.due = ['vow'];
  SV.fired = nightNo();
  if (SV.rank >= 4) hexSome(C.rng(C.hash(SV.seed + 'rank')));
}
const oathList = () => `${SV.pacts?.length ? `<h2>Pacts</h2>${SV.pacts.map(k => `<div class="it"><div><b>${PACTS[k].n}</b><span>${PACTS[k].x} ${PACTS[k].y}</span></div></div>`).join('')}` : ''}${SV.rank ? `<h2>Hardship ${SV.rank}</h2><p class="dim">${TRIAL.slice(0, SV.rank).map(t => t.x).join('. ')}.</p>` : ''}${beltRow()}<h2>Runes</h2><p>${btn('runes', `Runes and curses${stoneN() ? ` (${stoneN()} to carve)` : ''}`)}</p>`;

const vowP = () => ({ k: 'event', i: 'vow', e: { id: 'vow', k: YARNAT(), c: 'X', nm: GIVER[ST.id].n } });
Object.assign(MORE.PAN, {
  vow: () => {
    const g = GIVER[ST.id], L = vowList();
    return box('zfate', `<div class="evh"><canvas class="evi" data-k="${g.s}" width="144" height="128"></canvas><div><h1>${g.n}</h1>${g.x.map(t => `<p>${t}</p>`).join('')}</div></div><div class="ac zcol">${L.map((o, i) => { const no = evNo(o); return btn('vowdo', `${o.t}<small>${o.d}${typeof no === 'string' ? `. ${no}` : ''}</small>`, `data-i="${i}" ${no ? 'disabled' : ''}`, i === 2 ? 'zdark' : ''); }).join('')}</div>`);
  },
  pact: () => box('zwide', `<h1>What the fallen leave behind</h1><p>Where so much power has been broken, some of it always looks for a new hand. It whispers, and it doesn’t lie. You can take one pact. It holds until the end of the journey.</p><div class="zpacts">${pactList().map(k => `<button data-a="sh" data-x="pactdo" data-i="${k}"><b>${PACTS[k].n}</b><span class="up">${PACTS[k].x}</span><span class="dn">${PACTS[k].y}</span></button>`).join('')}</div><div class="ac">${btn('pactdo', 'Leave it where it lies<small>A heart shard instead</small>', 'data-i=""')}</div>`),
  fire: () => {
    const g = guestDue(), L = firePick();
    return box('zfate zfire', `<div class="evh"><canvas class="evi" data-k="camp" width="144" height="128"></canvas><div><h1>A fire in the night</h1><p>${GUEST().night[nightNo() % GUEST().night.length]}</p><p class="dim">The night has time for one thing. After that it is morning.</p></div></div><div class="ac zcol">${g ? btn('firedo', `Someone is standing at the edge of the light<small>${GUEST().who}</small>`, 'data-i="guest"', 'p') : ''}
    ${btn('firedo', 'Sleep until morning<small>It costs nothing. Only the bed in an inn gives you strength</small>', 'data-i="sleep"')}
    ${btn('firedo', 'Hunt in the dark<small>25 food. One time out of four something hunts you instead</small>', 'data-i="hunt"')}
    ${btn('firedo', `Carve a rune by the light of the fire<small>${L.length < 5 ? 'You need five spare cards to burn' : `You burn five spare cards and get a rune stone: ${L.map(esc).join(', ')}`}</small>`, `data-i="carve" ${L.length < 5 ? 'disabled' : ''}`)}
    ${btn('firedo', `Brew something<small>${SV.food < 15 ? 'You need 15 food' : (SV.flask || []).length >= flaskMax() ? 'Your belt is full' : 'A random phial for 15 food'}</small>`, `data-i="brew" ${SV.food < 15 || (SV.flask || []).length >= flaskMax() ? 'disabled' : ''}`)}
    ${btn('firedo', 'Play against yourself<small>30 experience</small>', 'data-i="study"')}
    ${hexed().some(n => owned(n) && !leadsDeck(n)) ? btn('firedo', `Hold a cursed card into the flames<small>${esc(hexed().find(n => owned(n) && !leadsDeck(n)))}: six out of ten times the curse burns first, otherwise the card</small>`, 'data-i="burn"') : ''}${btn('close', 'Walk on through the night')}</div>`);
  }
});
Object.assign(MORE.D, {
  vowdo(d) {
    const o = vowList()[+d.i];
    if (!SV.due?.includes('vow') || !o || evNo(o)) return;
    SV.due = SV.due.filter(x => x !== 'vow');
    const give = o.s ? cheapest(o.s) : [];
    SV.coll = SV.coll.filter(n => !give.includes(n));
    chron(`${GIVER[ST.id].n}: “${o.t}”`, 'fate');
    evDo(vowP(), o.do);
  },
  pactdo(d) {
    if (!SV.due?.includes('pact')) return;
    if (d.i && !pactList().includes(d.i)) return;
    SV.due.splice(SV.due.indexOf('pact'), 1);
    if (!d.i) shard();
    else { const p = PACTS[d.i]; p.now?.(); (SV.pacts ??= []).push(d.i); SND.fx('level'); chron(`A pact: ${p.n}.`, 'fate'); toast(`${p.n}. ${p.x} ${p.y}`, 'good'); }
    close();
  },
  fire() { if (fireNow()) open({ k: 'fire' }); },
  firedo(d) {
    if (!fireNow() && P?.k !== 'fire') return;
    const r = C.rng(C.hash(SV.seed + 'fire' + nightNo()));
    if (d.i === 'guest') { const g = guestDue(); if (!g) return; const e = { id: 'fire' + nightNo(), k: YARNAT(), c: 'X' }; SV.guest.i++; SV.guest.at = nightNo() + 3; fireOut(); return evOpen(e, g); }
    if (d.i === 'sleep') { fireOut('You wake up with a stone under your back. But you wake up.'); SND.fx('heal'); return close(); }
    if (d.i === 'hunt') {
      if (r() < 0.25 - bon('fortune')) { fireOut('It was hunting you.', 'bad'); const L = FOES.filter(f => f.tier === (SV.wins < 6 ? 1 : 2)); return duel({ kind: 'event', foes: [r.pick(L).id], bonus: 40 }); }
      SV.food += 25; fireOut('By sunrise there is enough for a whole week: 25 food.'); return close();
    }
    if (d.i === 'carve') { const L = firePick(); if (L.length < 5) return; SV.coll = SV.coll.filter(n => !L.includes(n)); fireOut(); stoneGet(stonePick(r)[0]); SND.fx('magic'); return close(); }
    if (d.i === 'brew') { if (SV.food < 15 || (SV.flask || []).length >= flaskMax()) return; SV.food -= 15; fireOut(); brewGet(brewPick(r)); SND.fx('heal'); return close(); }
    if (d.i === 'study') { addXp(30); fireOut('You have won. You have also lost. You gain 30 experience.'); return close(); }
    if (d.i === 'burn') {
      const n = hexed().find(n => owned(n) && !leadsDeck(n)); if (!n) return;
      if (r() < 0.6 + bon('fortune')) fireOut(hexBreak(n));
      else { delete SV.ink[n]; dropCard(n); fireOut(`${n} burns with a blue flame, and the curse laughs while it goes.`, 'bad'); }
      SND.fx('magic'); return close();
    }
  },
  nrank(d) { P.rank = +d.i; panel(); }
});
// a card leaves the collection and the deck; a basic land fills the hole
function dropCard(n) {
  SV.coll = SV.coll.filter(x => x !== n);
  for (const k of [SV.deck, ...(SV.slots || [])].filter(Boolean)) {
    const e = k.cards.find(x => x[0] === n); if (!e) continue;
    k.cards = k.cards.filter(x => x !== e);
    const b = C.BASIC[(find(k.cmd)?.ci || '')[0]] || 'Wastes', l = k.cards.find(x => x[0] === b);
    l ? l[1]++ : k.cards.push([b, 1]);
  }
}
