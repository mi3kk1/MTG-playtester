// The campaign: four stories in a row, one traveler. Every world is a journey of its own with a new commander and a new deck.
// What goes along: levels of the spark (more choices, hardly any numbers), one card of every deck as a keepsake, one relic of every world.
// SV.camp = { i: which world, hard, spark: [ids], keep: [cards], relics: [ids], past: [what happened on the worlds before], over }
const ORDER = ['zendikar', 'ravnica', 'innistrad', 'phyrexia'], CAMPT = 'The Long Way';
const WNAME = { zendikar: 'Zendikar', ravnica: 'Ravnica', innistrad: 'Innistrad', phyrexia: 'New Phyrexia' }, days = n => `${n} day${n === 1 ? '' : 's'}`, vics = n => `${n} victor${n === 1 ? 'y' : 'ies'}`;
let campOn = false; // the campaign has a journey and a table of its own
const camp = () => SV?.camp || null;

// ---------- the spark: options instead of strength ----------
const SPARKS = {
  second: { n: 'Second Thoughts', x: 'In duels against masters and leaders, all of your mulligans are free.', do: { mull: 1, if: 'boss' } },
  roads: { n: 'Many Roads', x: 'When you choose a talent, there is one more to choose from.', do: { wise: 1 } },
  other: { n: 'The Other Hand', x: 'Once more after each victory you can have the cards on offer replaced with new ones.', do: { redraw: 1 } },
  step: { n: 'Sidestep', x: 'Every third day you can step from anywhere on the map into a town you have visited. The button is on the map.', do: { step: 1 } },
  calm: { n: 'Traveler’s Calm', x: 'In the first duel of every day your first opening hand has three or four lands.', do: { hand: 1, if: 'first' } },
  name: { n: 'A Name that Travels', x: 'Good deeds improve your standing half as much again.', do: { fame: 0.5 } },
  eye: { n: 'Stranger’s Eye', x: 'Every market has two more cards for your colors.', do: { stock: 2 } },
  read: { n: 'Learn from Everyone', x: 'After a victory you choose from two more cards of the enemy’s own deck.', do: { theirs: 2 } },
  odds: { n: 'It Will Work Out', x: 'In roadside encounters, luck is on your side 10 % more often than it should be.', do: { fortune: 0.1 } },
  away: { n: 'Half a Step Aside', x: 'Running away works 20 % more often.', do: { dodge: 0.2 } },
  call: { n: 'Call an Old Friend', x: 'Once on every world you can call the commander of your last journey. This friend then begins the duel on your battlefield. Choose who comes along under the opponent.', do: { call: 1 } },
  pack: { n: 'Used to Carrying', x: 'You can carry two more quests.', do: { pack: 2 } }
};

// ---------- relics of the worlds: small things with a story ----------
// if: only offered to those who did it. fate(i, j) = answer j to decision i
const fated = (i, j) => SV.fate[i] === j;
const CREL = {
  pebble: { w: 'zendikar', n: 'Pebble of a Moving Mountain', s: 'It lay in your boot when the mountain beside Sea Gate went to sleep. Every morning it points somewhere else.', x: 'In the first duel of every day you begin with a basic land out of your library on the battlefield.', do: { land: 1, if: 'first' } },
  rope: { w: 'zendikar', n: 'Nine Meters of Kor Rope', s: 'It held an anchor, a wagon and once, for a whole night, you. The kor say that a rope remembers whom it has not dropped.', x: 'In dungeons, every guard you defeat gives you back 4 life.', do: { rally: 4 } },
  nose: { w: 'zendikar', n: 'The Wooden Traveler', s: 'A child from Goma Fada carved it from a wagon wheel. It is supposed to be you. The nose is wrong.', x: 'Against strong opponents a 1/1 Kor Ally begins at your side.', do: { tok: TK.kor, if: 'strong' }, if: () => fated(0, 0) },
  glass: { w: 'zendikar', n: 'Drana’s Thimble', s: 'A toast to those who went first, in the smallest cup of Malakir. “More would be sentimental,” said Drana.', x: 'In duels against masters and leaders you begin with a Blood token and 3 more life.', do: [{ tok: TK.blood, if: 'boss' }, { life: 3, if: 'boss' }], if: () => fated(1, 0) },
  hook: { w: 'zendikar', n: 'Hook of the Shared Watch', s: 'Half of it was forged by the kor, half of it was grown by the elves. Nobody knows how to divide it again.', x: 'At night, enemies begin with 3 less life.', do: { foe: 3, if: 'night' }, if: () => fated(1, 1) },
  scope: { w: 'zendikar', n: 'Map with a Fold Too Many', s: 'You have drawn in every place of Zendikar. The fold in the middle belongs to a place that you have never found.', x: 'In the first duel of every day you begin with a Map.', do: { tok: TK.map, if: 'first' }, if: () => !!SV.loreEnd },
  bill: { w: 'ravnica', n: 'An Invoice Without a Sender', s: 'It says how much you are owed for saving the city, to the last coin, in installments. The Orzhov deny everything.', x: 'Every morning you find 10 gold.', do: { rent: 10 } },
  key: { w: 'ravnica', n: 'Key to a House That Moved', s: 'The house was in the Tenth District when you got the key. It has been seen in three others since.', x: '+4 life in every duel in dungeons.', do: { life: 4, if: 'dun' } },
  coil: { w: 'ravnica', n: 'The Cold Filament', s: 'The heart of the beacon, screwed out while it was still ringing. Sometimes it flickers, and then somebody far away does not come.', x: 'Masters and leaders begin with 5 less life.', do: { foe: 5, if: 'boss' }, if: () => fated(0, 0) },
  book: { w: 'ravnica', n: 'Address Book of the Strangers', s: 'Everybody who followed the light has written something into it. Some have only drawn the thing that hangs above their door.', x: 'Against masters and leaders you begin with an additional card.', do: { extra: 1, if: 'boss' }, if: () => fated(0, 1) },
  scarf: { w: 'ravnica', n: 'Vraska’s Scarf', s: 'She does not need it anymore. “Look at them,” she wrote, “and let them look at you. The rest is manners.”', x: 'In the first duel of every day the enemy begins with a card less.', do: { fright: 1, if: 'first' }, if: () => fated(1, 0) },
  button: { w: 'ravnica', n: 'A Button of the Legion', s: 'From the coat of Aurelia herself. She noticed that it was missing and looked in the other direction.', x: 'Against strong opponents a 1/1 Soldier with haste begins at your side.', do: { tok: TK.recruit, if: 'strong' }, if: () => fated(1, 1) },
  wax: { w: 'innistrad', n: 'The Candle That Waits', s: 'It only burns when somebody is late. Thalia gave it to you and said that she would not light it.', x: '+5 life in duels at night.', do: { life: 5, if: 'night' } },
  salt: { w: 'innistrad', n: 'Salt from Nine Doorsteps', s: 'Nine families gave a pinch each. It does not keep anything out. It only lets everything know that somebody is home.', x: 'You begin duels with one poison counter less than the oil would give you, and against masters and leaders with 3 more life.', do: [{ filter: 1 }, { life: 3, if: 'boss' }] },
  tooth: { w: 'innistrad', n: 'Edda’s Milk Tooth', s: 'She lost it as a girl and found it as a wolf. She thinks that you should have it, “so that something bites for you”.', x: 'Against masters and leaders a 2/2 Wolf begins at your side.', do: { tok: TK.wolf, if: 'boss' }, if: () => fated(0, 0) },
  oath: { w: 'innistrad', n: 'The Captain’s Oath', s: 'Written on the back of an order to burn. He has signed it twice, because his hand was shaking the first time.', x: 'In the first duel after a defeat you begin with 10 more life.', do: { life: 10, if: 'revenge' }, if: () => fated(0, 1) },
  plume: { w: 'innistrad', n: 'A Feather That Is Too Heavy', s: 'You can’t bend it and you can’t lose it. On windless days it leans toward Gavony.', x: 'Against strong opponents a 1/1 flying Spirit begins at your side.', do: { tok: TK.spirit, if: 'strong' }, if: () => fated(1, 0) },
  seam: { w: 'innistrad', n: 'The Silver Seam', s: 'A line of thread out of the armor of an angel. Sorin showed you where to pull. He did not watch.', x: 'Masters and leaders begin with 5 less life.', do: { foe: 5, if: 'boss' }, if: () => fated(1, 1) }
};
const relicPicks = () => {
  const L = Object.keys(CREL).filter(k => CREL[k].w === ST.id), own = L.filter(k => CREL[k].if?.()), any = L.filter(k => !CREL[k].if);
  return [...own.slice(0, 2), ...any].slice(0, 3); // what you did comes first
};

// ---------- the parts in play ----------
const campParts = () => { const c = SV?.camp; return c ? [...c.spark.map(k => [SPARKS[k], 1]), ...c.relics.map(k => [CREL[k], 1]), ...markParts()] : []; };
// later worlds are harder from the ground up: better decks and more life for everybody who stands in your way, and on the last world even better ones once the first master has fallen
// the first three lords still play the deck of a strong enemy, the last ones the best that they can find
const campTier = f => { const c = SV?.camp; return c && f.tier < 4 ? Math.min(4, DECKTIER[f.tier] + (c.i > 2 && lords() ? 2 : c.i ? 1 : 0)) : f.tier === 4 && SV && lords() < 3 && !c?.i ? 3 : DECKTIER[f.tier]; };
const campLife = f => (SV?.camp ? SV.camp.i * [0, 2, 3, 3, 4, 5][f.tier] : 0);
const isBoss = f => f.tier >= 4 && (LORDS.includes(f) || ST.lasts.includes(f));
// the keepsake lies in your hand when the day begins
function campHand(p, w) {
  const c = SV.camp; if (!c?.keep.length || !w.first) return;
  for (const n of [...c.keep].reverse()) {
    const j = p.lib.findIndex(q => q.k === n); if (j < 0) continue;
    if (p.hand.some(q => q.k === n)) return;
    const a = Math.max(0, p.hand.findIndex(q => !find(q.k).land && !c.keep.includes(q.k)));
    [p.hand[a], p.lib[j]] = [p.lib[j], p.hand[a]];
    return SV.duel?.news?.push(`${n} is in your hand, as it used to be`);
  }
}
// hardcore: a lost duel against a master ends everything
function campEnd(res, d, f) {
  const c = SV.camp; if (!c) return;
  if (c.hard && !res.win && !res.draw && !d.free && isBoss(f)) { c.over = SV.day; c.by = f.n; res.pick = []; chron(`${esc(f.n)} ends the long way.`, 'bad'); }
}

// ---------- between the worlds ----------
const WAY = {
  zendikar: { go: ['The ground is still shaking a little, like someone who laughs in their sleep. You stand on the sea wall, and for the first time in months nobody needs you.', 'Then you feel it: a pull behind the breastbone, as if somebody had opened a window in a room you did not know you had. Your commander sees your face and understands before you do. “Go,” says the look. “I have a country to put in order.”'] },
  ravnica: { go: ['The city sweeps up its broken glass. By noon there is a fee for it.', 'You are standing in line for something, you have forgotten what, when the window behind your breastbone opens again. This time you recognize the draft. It smells of wet leaves and of candles.'],
    in: ['You fall out of a hot, dry wind into a street that is louder than the Roil. A city, up to the horizon, and behind the horizon more of it. Nobody turns around when a person drops out of the air. Somebody offers you a map for three coins.', 'Dust of Zendikar trickles out of your sleeves. Your friends are a world away. But someone has seen you fall, comes closer and holds out a hand.'] },
  innistrad: { go: ['The bells of Thraben ring, one after the other, carefully, as if they had to learn it again.', 'You know the pull by now. You even have time to pack. But what comes through the window this time has no smell at all, and that is worse than any smell.'],
    in: ['No street, no light, no voices. Wet leaves, a gray moor, a moon that is much too large. Something howls. Something else answers, and it sounds like a prayer.', 'After Ravnica the silence hurts in your ears. Then you see a lantern, and somebody behind it who does not lower the crossbow, but does not shoot either.'] },
  phyrexia: { go: ['It is quiet. You need a while to notice what is missing: the hum. It has been in everything here, and now it is in nothing anymore.', 'The window opens. Behind it there are, all at once, sea air, the noise of a city and the smell of candles. For the first time you may choose.'],
    in: ['No fall this time. It is more as if something took you by the collar and set you down, precisely, on a cold floor. Above you there are five holes where suns used to be.', 'Everything that you have learned on three worlds, you will need here. A hand made of flesh pulls you behind a piece of scrap. “Breathe through your sleeve,” somebody whispers.'] }
};
const vaultsDone = () => Object.keys(SV.vl || {}).filter(c => SV.vl[c].day).length;
// one level for the story, a second one for those who were more than guests
const DEEDC = [['You have answered all three great questions', () => SV.fate.filter(q => q != null).length >= 3], ['A people has sworn you friendship', () => sworn().length > 0], ['You have opened a vault', () => vaultsDone() > 0], ['You have beaten your rival for good', () => SV.riv.n > 3], ['You have heard the stories of the whole land', () => !!SV.loreEnd]];
const sparkGain = () => 1 + (DEEDC.filter(q => q[1]()).length >= 2 ? 1 : 0);
const nextStory = () => STORIES.find(q => q.id === ORDER[SV.camp.i + 1]);
const mayLeap = () => !!(camp() && SV.won && !camp().done);
const campFits = (n, cmd) => C.within(n, find(cmd).ci);
const keepPicks = cmd => { const L = [...new Set([...SV.deck.cards.map(x => x[0]), SV.deck.cmd])].filter(n => n !== cmd && !C.isBasic(n) && !C.GC.includes(n) && !C.banned.has(n) && !find(n).land && !camp().keep.includes(n) && campFits(n, cmd)); return L.sort((a, b) => (b === SV.deck.cmd) - (a === SV.deck.cmd) || C.rarity(b) - C.rarity(a) || a.localeCompare(b)); };
const relicRow = (k, b = '') => `<div class="it crel"><div><b>${CREL[k].n}</b><span><i>${CREL[k].s}</i></span><span>${CREL[k].x}</span></div>${b}</div>`;
// what is remembered of a world
function campNote() {
  const how = sworn();
  return { id: ST.id, day: SV.day, wins: SV.wins, losses: SV.losses, cmd: SV.deck.cmd, lv: SV.lv, fate: [...SV.fate], sworn: how, hostile: Object.keys(FACTIONS[ST.id]).filter(c => repOf(c) <= HOSTILE), rep: { ...SV.rep }, held: Object.keys(SV.held).length, oil: SV.oil || 0, debt: SV.debt ? SV.debt.g || 1 : 0, gold: SV.gold, riv: SV.riv.n, vaults: vaultsDone(), lore: SV.loreEnd ? 1 : 0, ev: { ...SV.ev }, al: Object.keys(SV.al || {}) };
}
function campStart(o) { SV.camp = { i: 0, hard: o.hard ? 1 : 0, spark: [], keep: [], relics: [], past: [], mem: {}, marks: [] }; save(); }
function campGo(p) {
  const old = SV, c = old.camp, past = [...c.past, campNote()], N_ = nextStory(), last = old.deck.cmd;
  LS.del('game3');
  useStory(N_.id); C.init();
  newWorld({ st: N_.starters.findIndex(q => q[0] === p.cmd), lvl: old.lvl, forty: old.forty, ante: old.ante, name: old.name, rank: old.rank });
  SV.camp = { ...c, i: c.i + 1, spark: [...c.spark, ...p.spark], relics: [...c.relics, p.relic].filter(Boolean), keep: [...c.keep, p.keep].filter(Boolean), past, last, next: 2 };
  // the keepsakes take the places of the weakest cards
  for (const n of SV.camp.keep) if (campFits(n, SV.deck.cmd) && !SV.deck.cards.some(x => x[0] === n)) {
    gain(n);
    const w = SV.deck.cards.filter(([m]) => !C.isBasic(m) && !find(m).land && !SV.camp.keep.includes(m)).sort((a, b) => C.rarity(a[0]) - C.rarity(b[0]) || find(b[0]).cmc - find(a[0]).cmc)[0];
    if (w) SV.deck.cards[SV.deck.cards.indexOf(w)] = [n, 1];
  }
  SV.log = [[1, `You arrive on the ${['first', 'second', 'third', 'fourth'][SV.camp.i]} world, with ${esc(SV.deck.cmd)}. ${esc(last)} stayed behind.`, 'big']];
  SV.camp.known = heralds();
  save();
  P = { k: 'cin' };
}
const campList = () => { const c = camp(); if (!c) return ''; return `<h2>${CAMPT}: world ${c.i + 1} of ${ORDER.length}${c.hard ? ', hardcore' : ''}</h2>
  ${c.past.map(q => { return `<div class="it zdn"><div><b>${WNAME[q.id]}</b><span>${days(q.day)} with ${esc(q.cmd)}, ${vics(q.wins)}, ${q.losses} defeat${q.losses === 1 ? '' : 's'}.</span></div></div>`; }).join('')}
  ${c.spark.length ? `<h2>Your spark, level ${c.spark.length}</h2>${c.spark.map(k => `<div class="it"><div><b>${SPARKS[k].n}</b><span>${SPARKS[k].x}</span></div></div>`).join('')}` : '<p class="dim">Your spark is still asleep. The end of a story wakes it, and it wakes further when you were more than a guest.</p>'}
  ${c.relics.length ? `<h2>From other worlds</h2>${c.relics.map(k => relicRow(k)).join('')}` : ''}
  ${c.keep.length ? `<h2>Keepsakes</h2><p class="dim">In the first duel of every day the newest one that is in your deck lies in your opening hand.</p><div class="gr">${c.keep.map(n => tile(n, 'noop', { foot: SV.deck.cards.some(x => x[0] === n) ? 'In your deck' : 'In your bag' })).join('')}</div>` : ''}${markList()}`; };
const stepDue = () => bon('step') && !SV.dun && !(SV.day - (SV.cstep ?? -9) < 3);
Object.assign(MORE.PAN, {
  // the way out of a world, page by page
  leap: p => {
    const c = camp(), N_ = nextStory(), pg = p.pg || 0, W_ = WAY[ST.id], nav = (ok, t = 'Go on') => `<div class="ac">${pg ? btn('lback', 'Back') : btn('close', 'Stay a while')}${btn('lnext', t, ok ? '' : 'disabled', 'p')}</div>`, dots = `<small class="dim">${WNAME[ST.id]} → ${WNAME[N_.id]}</small>`;
    if (!pg) return box('zfate', `${dots}<h1>The window opens</h1>${W_.go.map(t => `<p>${t}</p>`).join('')}<p class="note">Your deck, your gold and ${esc(SV.deck.cmd)} stay here. Your spark, a relic and one card go with you. You can’t come back.</p>${nav(1)}`);
    if (pg === 1) { const n = sparkGain(); return box('zwide', `${dots}<h1>Your spark grows</h1><p>${n > 1 ? 'By two levels: one for the end of the story, and one because you were more than a guest here.' : 'By one level. With two of the marks below it would have been two.'}</p><p class="dim">${DEEDC.map(q => `${q[1]() ? '✓' : '○'} ${q[0]}`).join('<br>')}</p><h2>Choose ${n > 1 ? 'two' : 'one'}</h2><div class="zopt">${p.sopt.map(k => btn('lspark', `<b>${SPARKS[k].n}</b><small>${SPARKS[k].x}</small>`, `data-i="${k}" aria-pressed="${p.spark.includes(k)}"`, p.spark.includes(k) ? 'on' : '')).join('')}</div>${nav(p.spark.length === n)}`); }
    if (pg === 2) return box('zwide', `${dots}<h1>What do you take along?</h1><p>One thing fits into your pocket. What people offer you depends on what you have done here.</p><div class="zopt">${relicPicks().map(k => btn('lrel', `<b>${CREL[k].n}</b><small><i>${CREL[k].s}</i></small><small>${CREL[k].x}</small>`, `data-i="${k}" aria-pressed="${p.relic === k}"`, p.relic === k ? 'on' : '')).join('')}</div>${nav(p.relic)}`);
    if (pg === 3) return box('zwide newg', `${dots}<h1>Who is waiting there?</h1><p>Your spark reaches out ahead of you. On ${WNAME[N_.id]} somebody lifts their head. This is the commander you will travel with, with a deck from that world.</p><div class="gr shpk">${N_.starters.map(([n, , t]) => tile(n, 'lcmd', { on: p.cmd === n, foot: esc(t) })).join('')}</div>${nav(p.cmd)}`);
    const L = keepPicks(p.cmd);
    return box('zwide newg', `${dots}<h1>One card as a keepsake</h1><p>${L.length ? `One card of this journey comes along and moves into the new deck. In the first duel of every day it lies in your opening hand. You see what fits ${esc(p.cmd)}.` : `Nothing in this deck fits the colors of ${esc(p.cmd)}. You take only the memory along.`}</p><div class="gr shpk">${L.map(n => tile(n, 'lkeep', { on: p.keep === n, foot: n === SV.deck.cmd ? 'Your commander' : chip(C.rarity(n)) })).join('')}</div>${nav(p.keep || !L.length, 'Leave this world')}`);
  },
  cin: () => { const c = camp(); return box('zfate', `<small class="dim">World ${c.i + 1} of ${ORDER.length}</small><h1>${WNAME[ST.id]}</h1>${WAY[ST.id].in.map(t => `<p>${t}</p>`).join('')}${(c.known || []).map(t => `<p class="dim">${t}</p>`).join('')}<p class="note">The enemies of this world are stronger than those of the last one: better decks and ${campLife({ tier: 1 })} to ${campLife({ tier: 5 })} more life.</p><div class="ac">${btn('cintro', 'Get up', '', 'p')}</div>`); },
  cend: () => { const c = camp(), all = [...c.past, campNote()], n = k => all.reduce((a, q) => a + q[k], 0); return box('zwide', `<h1>${c.over ? 'The way ends here' : 'The long way is over'}</h1>${c.over ? `<p>${esc(c.by)} was the last one you met. In the taverns of ${all.length > 1 ? `${['', '', 'two', 'three', 'four'][all.length]} worlds` : WNAME[ST.id]} they still tell of you, and in every one of them you look different.</p>` : `<p>Four worlds are still there, because you were. On one of them a wooden figure with the wrong nose stands on a shelf, on another there is a bill with your name on it, and on the third a candle is burning.</p><p>${WAY.phyrexia.go[1]}</p>`}
    <p class="note">${days(n('day'))}, ${vics(n('wins'))}, ${n('losses')} defeats, spark level ${c.spark.length}${c.hard ? ', hardcore' : ''}.</p>${all.map(q => `<div class="it"><div><b>${WNAME[q.id]}</b><span>${days(q.day)} with ${esc(q.cmd)}, level ${q.lv}, ${vics(q.wins)}</span></div></div>`).join('')}${c.relics.length ? `<h2>In your pockets</h2>${c.relics.map(k => relicRow(k)).join('')}` : ''}<div class="ac">${c.over ? btn('cquit', 'Back to the title', '', 'p') : btn('close', 'Keep exploring', '', 'p')}</div>`); },
  cstep: () => box('', `<h1>Sidestep</h1><p>You close your eyes and think of a door that you know.</p><div class="zopt">${W0.sites.filter(s => s.type === 'town' && SV.visited[s.id] && !SV.held[s.id]).map(s => btn('cstepto', `<b>${esc(s.name)}</b><small>${areaName(s.x, s.y)}</small>`, `data-i="${s.id}"`)).join('') || '<p class="dim">You know no door here yet.</p>'}</div><div class="ac">${btn('close', 'Open your eyes', '', 'p')}</div>`)
});
Object.assign(MORE.D, {
  leap() {
    if (!mayLeap()) return;
    SV.pend = null; save();
    if (!nextStory()) return open({ k: 'cend' });
    const r = C.rng(C.hash(SV.seed + 'leap')), n = sparkGain();
    open({ k: 'leap', pg: 0, spark: [], sopt: r.mix(Object.keys(SPARKS).filter(k => !camp().spark.includes(k))).slice(0, 2 + n) });
  },
  lnext() { const pg = P.pg || 0; if (pg === 4) { if (P.busy) return; P.busy = 1; campGo(P); SND.fx('level'); panel(); hud(1); return; } P.pg = pg + 1; panel(); $('#shp .pan')?.scrollTo?.(0, 0); },
  lback() { P.pg--; panel(); },
  lspark(d) { const L = P.spark, n = sparkGain(); P.spark = L.includes(d.i) ? L.filter(k => k !== d.i) : [...L, d.i].slice(-n); panel(); },
  lrel(d) { P.relic = d.i; panel(); },
  lcmd(d) { P.cmd = d.n; P.keep = null; panel(); },
  lkeep(d) { P.keep = d.n; panel(); },
  cintro() { open({ k: 'intro' }); },
  cquit() { LS.del('game3'); LS.del(KEY()); SV = null; open({ k: 'title' }); },
  cstep() { open({ k: 'cstep' }); },
  cstepto(d) { const s = W0.sites.find(q => q.id === d.i); if (!s || !stepDue() || !SV.visited[s.id] || SV.held[s.id]) return; SV.cstep = SV.day; SV.pos = [s.x + 0.5, s.y + 1.7]; lastIn = s.id; cam = { x: SV.pos[0], y: SV.pos[1] }; mobs = []; grace = 3; reveal(); SND.fx('magic'); save(); close(); }
});
