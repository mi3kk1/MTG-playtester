// What makes every story play differently: talents, finds, blessings and encounters of its own.
// A talent, an item or a blessing carries parts in `do`:
//   in duels    life, foe (less life for enemies), tok (tokens on your side), card (a card on your side), land (basics from the library), venom (poison for enemies), mull, first
//   afterwards  gold, bonus, quick (gold for a win within six rounds), xp, pick, meal, clean, grit
//   travelling  road, speed, diet, sneak, lens, nose, blight, price, bribe, quest, sell
//   newer ones  any (one card out of a list, another in every duel), hand (three or four lands), grave (own cards in the graveyard), mill (theirs), fright (they have a card less)
//               theirs, redraw, both, luck, instead, trophy, proud, rally (life after a guard), fortune (encounters), wise (choice at a new level)
//               rent, forage (every morning), chest, stock, itemcut, pack, qxp, fame, escape, mask, nightrun, guest
//   if: night, day, dun, boss, strong, army, first (duel of the day), revenge (after a defeat): only then
//   per: guild, row (victories), friend, big (creatures in the deck), oil: so many times, at most max
const TK = {
  kor: '{Kor Ally~1/1~W~~Token Creature Kor Ally', warrior: '{Kor Warrior~1/1~W~~Token Creature Kor Warrior', scion: '{Eldrazi Scion~~~~', plant: '{Plant~0/1~G~~', food: '{Food~~~~', blood: '{Blood~~~~',
  spirit: '{Spirit~1/1~W~F~', recruit: '{Soldier~1/1~RW~H~', citizen: '{Citizen~1/1~GW~~', rebel: '{Rebel~2/2~R~~', myr: '{Myr~1/1~~~', mite: '{Phyrexian Mite~1/1~~~', golem: '{Golem~3/3~~~', wolf: '{Wolf~2/2~G~~', dragon: '{Faerie Dragon~1/1~U~F~', knight: '{Knight~2/2~W~V~', elemental: '{Elemental~3/1~R~TH~', human: '{Human~1/1~W~~', thopter: '{Thopter~1/1~~F~', servo: '{Servo~1/1~~~', map: '{Map~~~~', treasure: '{Treasure~~~~', clue: '{Clue~~~~', beast: '{Beast~4/4~G~~', angel: '{Angel~4/4~W~F~', zombie: '{Zombie~2/2~B~~', soldier: '{Soldier~1/1~W~~'
};
const GIFTS = {
  shandalar: {
    perks: {
      haggle: {}, eye: {}, calm: {}, trail: {}, tongue: {}, nose: {}, grit: {}, land: {},
      s_giant: { n: 'Giant Slayer', x: 'Strong opponents and castle lords begin with 3 less life.', do: { foe: 3, if: 'strong' }, lv: 3 },
      s_squire: { n: 'Loyal Squire', x: 'Against strong opponents a 1/1 Human begins at your side.', do: { tok: TK.human, if: 'strong' }, lv: 4 },
      s_trade: { n: 'Card Dealer', x: 'Merchants pay 60 % instead of 40 % for your cards.', do: { sell: 0.2 } },
      s_dice: { n: 'Loaded Dice', x: 'In roadside encounters, luck is on your side 15 % more often than it should be.', do: { fortune: 0.15 } },
      s_champ: { n: 'Undefeated', x: '+1 life for every victory in a row, up to 4. A defeat starts the count again.', do: { life: 1, per: 'row', max: 4 } },
      s_wise: { n: 'Quick Learner', x: 'You choose from four talents, not from three, and duels give 20 % more experience.', do: [{ wise: 1 }, { xp: 0.2 }] },
      s_crowd: { n: 'Darling of the Crowd', x: 'Every victory pays 1 more gold for each life you have left, up to 40.', do: { proud: 1 } }
    },
    items: {
      dragon: { n: 'Curious Hatchling', x: 'A 1/1 flying Faerie Dragon begins every duel at your side.', g: 900, do: { tok: TK.dragon }, own: 1 }
    }
  },
  zendikar: {
    perks: {
      z_heart: { n: 'Dream of the Khalni Heart', x: 'In the first duel of every day you begin with Khalni Heart Expedition on the battlefield.', do: { card: 'Khalni Heart Expedition', if: 'first' } },
      z_maps: { n: 'Four Open Maps', x: 'Each duel begins with another expedition on your side: Sunspring, Ior Ruin, Zektar Shrine or Soul Stair.', do: { any: ['Sunspring Expedition', 'Ior Ruin Expedition', 'Zektar Shrine Expedition', 'Soul Stair Expedition'] } },
      z_hunt: { n: 'Brood Hunter', x: 'Eldrazi of the brood begin with 3 less life.', do: { foe: 3, if: 'army' } },
      z_ally: { n: 'Never Alone', x: 'Against strong opponents a 1/1 Kor Ally begins at your side.', do: { tok: TK.kor, if: 'strong' }, lv: 3 },
      z_chalk: { n: 'Chalk Rations', x: 'The Blight can’t touch your food, and victories feed you with 3 food.', do: { blight: 1, meal: 3 } },
      z_dig: { n: 'Ruin Digger', x: '+3 life in every duel inside ruins, anchors and vaults.', do: { life: 3, if: 'dun' } },
      z_camp: { n: 'Camp Between the Stones', x: 'In ruins and vaults, every guard you defeat gives you back 3 life.', do: { rally: 3 } },
      z_read: { n: 'Read the Land', x: 'In the first duel of every day your first opening hand has three or four lands.', do: { hand: 1, if: 'first' } },
      z_quake: { n: 'Riding the Roil', x: 'Against keepers and titans you begin with Amulet of Vigor on the battlefield. Your tapped lands wake up at once.', do: { card: 'Amulet of Vigor', if: 'boss' }, lv: 3 },
      z_scope: { n: 'Look over the Ridge', x: 'You begin duels with Explorer’s Scope on the battlefield.', do: { card: 'Explorer\'s Scope' } },
      z_chest: { n: 'Relic Hunter', x: 'Chests hold twice as much gold.', do: { chest: 1 } },
      z_friend: { n: 'The Gatewatch', x: '+1 life in every duel for each planeswalker who is your friend.', do: { life: 1, per: 'friend' } },
      z_forage: { n: 'Living off the Land', x: 'You find 5 food every morning.', do: { forage: 5 } },
      z_first: { n: 'Before Sunrise', x: 'In the first duel of every day the enemy begins with 4 less life.', do: { foe: 4, if: 'first' } }
    },
    items: {
      z_scion: { n: 'Tame Scion', x: 'An Eldrazi Scion begins every duel at your side. You can trade it for one mana.', g: 600, own: 1, do: { tok: TK.scion } }
    }
  },
  ravnica: {
    perks: {
      r_conclave: { n: 'Selesnya: One of Us', x: 'Against strong opponents a 1/1 Citizen begins at your side.', do: { tok: TK.citizen, if: 'strong' }, lv: 3 },
      r_mind: { n: 'Dimir: Read Thoughts', x: 'After a victory you choose from two more cards of the enemy’s own deck.', do: { theirs: 2 } },
      r_rent: { n: 'Orzhov: Interest', x: 'You receive 12 gold every morning. Nobody tells you who is paying it.', do: { rent: 12 } },
      r_files: { n: 'Azorius: Correct Forms', x: 'You can carry six quests, and each finished one gives 15 more experience.', do: { pack: 3, qxp: 15 } },
      r_boiler: { n: 'Izzet: Work in Progress', x: 'Each duel begins with another device on your side: a Pyrite or Aether Spellbomb, Chromatic Star, Prophetic Prism or Izzet Signet.', do: { any: ['Pyrite Spellbomb', 'Aether Spellbomb', 'Chromatic Star', 'Prophetic Prism', 'Izzet Signet'] } },
      r_boros: { n: 'Boros: First into Battle', x: 'In the first duel of every day a 1/1 Soldier with haste begins at your side.', do: { tok: TK.recruit, if: 'first' }, lv: 4 },
      r_rakdos: { n: 'Rakdos: Big Finish', x: 'A win within six rounds pays twice the gold.', do: { quick: 1 } },
      r_rot: { n: 'Golgari: Head Start in the Grave', x: 'The top five cards of your library begin in your graveyard.', do: { grave: 5 } },
      r_smash: { n: 'Gruul: Look at My Friends', x: 'Enemies begin with 1 less life for each creature with power 5 or more in your deck, up to 4.', do: { foe: 1, per: 'big', max: 4 } },
      r_draft: { n: 'Simic: Second Draft', x: 'Once more after each victory you can have the cards on offer replaced with new ones.', do: { redraw: 1 } },
      r_hero: { n: 'Talk of the District', x: 'Good deeds improve your standing twice as much.', do: { fame: 1 } },
      r_roof: { n: 'Over the Rooftops', x: 'Running away works 20 % more often.', do: { dodge: 0.2 } },
      r_dealer: { n: 'Under the Counter', x: 'Every market has three more cards for your colors.', do: { stock: 3 } },
      r_union: { n: 'Union Card', x: 'Items in markets cost half.', do: { itemcut: 0.5 } }
    },
    items: {
      r_pact: { n: 'Page of the Guildpact', x: '+1 life in duels against commanders and leaders for each guild on your side.', g: 600, own: 1, do: { life: 1, per: 'guild', if: 'boss' } }
    }
  },
  innistrad: {
    perks: {
      i_night: { n: 'Child of the Night', x: '+3 life in duels at night.', do: { life: 3, if: 'night' } },
      i_dawn: { n: 'Morning Prayer', x: 'By day, enemies begin with 2 less life.', do: { foe: 2, if: 'day' } },
      i_clue: { n: 'Investigator', x: 'In the first duel of every day you begin with a Clue.', do: { tok: TK.clue, if: 'first' }, lv: 3 },
      i_silver: { n: 'Silver under the Coat', x: 'You begin duels with Silver-Inlaid Dagger on the battlefield.', do: { card: 'Silver-Inlaid Dagger' } },
      i_ghost: { n: 'Family Ghost', x: 'At night a 1/1 flying Spirit begins at your side. It has opinions about your deck.', do: { tok: TK.spirit, if: 'night' }, lv: 5 },
      i_step: { n: 'Quiet Steps', x: 'Enemies notice you only from close up.', do: { sneak: 0.45 } },
      i_wage: { n: 'Slayer’s Wages', x: 'Duels at night pay 40 % more gold on top.', do: { gold: 0.4, if: 'night' } },
      i_grudge: { n: 'A Grudge', x: 'In the first duel after a defeat you begin with 6 more life.', do: { life: 6, if: 'revenge' } },
      i_dream: { n: 'Bad Dreams', x: 'In the first duel of every day the enemy begins with one card less in hand.', do: { fright: 1, if: 'first' }, lv: 3 },
      i_wolf: { n: 'The Wolf Hour', x: 'At night you walk 40 % faster.', do: { nightrun: 0.4 } },
      i_study: { n: 'By Candlelight', x: 'Duels at night give 60 % more experience.', do: { xp: 0.6, if: 'night' } },
      i_case: { n: 'Sticky Fingers', x: 'After every fourth victory you may take two cards.', do: { both: 4 } },
      i_doom: { n: 'The Last Seal', x: 'Against masters and leaders you begin with Seal of Doom on the battlefield. It destroys one nonblack creature.', do: { card: 'Seal of Doom', if: 'boss' }, lv: 7 },
      i_bell: { n: 'Guest of Honor', x: 'Rooms in inns are free, and a night there gives you 3 more life than usual.', do: { guest: 3 } }
    },
    items: {
    }
  },
  phyrexia: {
    perks: {
      p_wash: { n: 'Melira’s Lesson', x: 'Every victory washes one poison counter out of your blood.', do: { clean: 1 } },
      p_venom: { n: 'Their Own Medicine', x: 'Strong enemies begin duels with a poison counter.', do: { venom: 1, if: 'strong' } },
      p_stone: { n: 'A Copper Friend', x: 'In the first duel of every day you begin with a Copper Myr on the battlefield. It taps for green mana.', do: { card: 'Copper Myr', if: 'first' }, lv: 5 },
      p_rebel: { n: 'Rebel Cell', x: 'Against strong opponents a 2/2 Rebel begins at your side.', do: { tok: TK.rebel, if: 'strong' }, lv: 6 },
      p_scrap: { n: 'Scrap Collector', x: 'Every victory gives you 25 more gold in useful metal.', do: { bonus: 25 } },
      p_crack: { n: 'The Crack in the Armor', x: 'Praetors and other leaders begin with 5 less life.', do: { foe: 5, if: 'boss' } },
      p_fever: { n: 'Fever Strength', x: '+1 life in every duel for each poison counter in your blood.', do: { life: 1, per: 'oil' } },
      p_mask: { n: 'Porcelain Mask', x: 'Patrols think you belong here. They only react if you walk right into them.', do: { mask: 1 } },
      p_husk: { n: 'Living Weapons', x: 'Each duel begins with another weapon on your side: Flayer Husk, Mortarpod or Viridian Claw.', do: { any: ['Flayer Husk', 'Mortarpod', 'Viridian Claw'] }, lv: 3 },
      p_sort: { n: 'Sorted Scrap', x: 'One in three commons that you could choose after a victory is replaced by something rarer.', do: { luck: 0.33 } },
      p_melt: { n: 'Nothing for Norn', x: 'If you take no card after a victory, you get three times the gold for it.', do: { instead: 2 } },
      p_clasp: { n: 'Contagion Clasp', x: 'Against praetors and other leaders you begin with Contagion Clasp on the battlefield. For 4 mana it makes every poison counter grow.', do: { card: 'Contagion Clasp', if: 'boss' }, lv: 4 },
      p_trophy: { n: 'Marked Targets', x: 'Every victory pays 15 more gold for each star of the enemy.', do: { trophy: 15 } },
      p_jam: { n: 'Jammed Signal', x: 'The top five cards of every enemy library begin in the graveyard.', do: { mill: 5 } }
    },
    items: {
      p_mite: { n: 'Mite in a Jar', x: 'A 1/1 Phyrexian Mite begins every duel at your side, and it has already bitten: enemies begin with a poison counter.', g: 600, own: 1, do: [{ tok: TK.mite }, { venom: 1 }] }
    }
  }
};
// What a hero is made of. Most levels raise one of these; they are the same in every story
const ATTRS = {
  a_vit: { n: 'Vitality', x: 'Every guard you defeat in a dungeon gives you back 1 more life', do: { rally: 1 }, at: { 2: ['A heart shard', { }], 4: ['Another heart shard', { }], 6: ['Two heart shards', { }] }, sh: { 2: 1, 4: 1, 6: 2 } },
  a_str: { n: 'Strength', x: 'Strong enemies begin with 1 less life', do: { foe: 1, if: 'strong' }, at: { 3: ['You can scare weak enemies away without a duel', { scare: 1 }], 6: ['Guards in dungeons begin with 3 less life', { foe: 3, if: 'dun' }] } },
  a_agi: { n: 'Agility', x: 'You walk 4 % faster and get away more often', do: { speed: 0.04, dodge: 0.04 }, at: { 3: ['Enemies on the road notice you later', { sneak: 0.2 }], 6: ['Running away always works', { escape: 1 }] } },
  a_cha: { n: 'Charisma', x: '3 % off all prices, and quests pay 6 % more', do: { price: 0.03, quest: 0.06 }, at: { 3: ['You can carry one more quest', { pack: 1 }], 6: ['Good deeds improve your standing half as much again', { fame: 0.5 }] } },
  a_luk: { n: 'Luck', x: 'Slightly better cards after victories, and more luck on the road', do: { luck: 0.03, fortune: 0.02 }, at: { 3: ['Once more after each victory you can have other cards shown', { redraw: 1 }], 6: ['Chests hold twice as much gold', { chest: 1 }] } },
  a_wis: { n: 'Wisdom', x: '5 % more experience from duels', do: { xp: 0.05 }, at: { 3: ['One more talent to choose from', { wise: 1 }], 6: ['On the road you see three cards of strong enemies before the duel and forbid one of them', { forbid: 1 }] } }
}, RANKS = 6;
for (const a of Object.values(ATTRS)) a.attr = 1, a.max = RANKS;
// what the third and the sixth rank bring on top
const attrParts = () => Object.entries(ATTRS).flatMap(([k, a]) => Object.entries(a.at).filter(([n]) => perk(k) >= n).map(([, q]) => [{ n: a.n, do: q[1] }, 1]));
const attrSteps = k => `<span class="zstep">${Object.entries(ATTRS[k].at).map(([n, q]) => `<i class="${perk(k) >= n ? 'on' : ''}">Rank ${n}: ${q[0]}</i>`).join('')}</span>`;
// ---------- heart shards ----------
// More life for good comes from the great moments of a story. Everything smaller brings a shard, and four of them make a whole heart
const SHARDS = 4, HEART = 2;
function shard(n = 1) {
  if (SV.forty || SV.life >= 40) { SV.gold += 40 * n; toast(`A heart shard. You have no need for it and sell it for ${40 * n} gold.`, 'good'); return; }
  SV.hs = (SV.hs || 0) + n;
  if (SV.hs < SHARDS) { toast(n > 1 ? `${n} heart shards! You have ${SV.hs} of ${SHARDS}.` : `A heart shard! You have ${SV.hs} of ${SHARDS}.`, 'good'); return; }
  SV.hs -= SHARDS;
  SV.life = Math.min(40, SV.life + HEART);
  SND.fx('level');
  toast(`The shards become a whole heart! You begin duels with ${HEART} more life.`, 'good');
}
// a wise traveler looks at the deck of a strong enemy first
const seenCards = p => { const f = foeOf(p.id); return f.tier < 3 ? [] : deckOf(f, p.seed).cards.map(x => find(x[0])).filter(c => c && !c.land).sort((a, b) => C.rarity(b.n) - C.rarity(a.n) || b.cmc - a.cmc).slice(0, 3).map(c => c.n); };
const forbidRow = p => { if (!bon('forbid')) return ''; const L = seenCards(p); return L.length ? `<p class="note">You have watched them play. Forbid one of these cards and fight:</p><div class="ac">${L.map(n => btn('forbid', `<span class="cn" data-n="${esc(n)}">${esc(n)}</span>`, `data-n="${esc(n)}"`)).join('')}</div>` : ''; };
function forbidden(d, L) {
  for (const e of L) for (const n of d.ban ? [d.ban] : []) {
    const i = e.hand.findIndex(c => c.k === n), j = e.lib.findIndex(c => c.k === n);
    if (i >= 0) e.lib.push(...e.hand.splice(i, 1)), e.hand.push(e.lib.shift());
    else if (j >= 0) e.lib.push(...e.lib.splice(j, 1));
    d.news.push(`${n} stays at the bottom of their deck`);
  }
}
const heartRow = () => (SV.forty ? '' : `<p class="zhs"><span class="zpip" aria-label="${SV.hs || 0} of ${SHARDS} heart shards">${Array.from({ length: SHARDS }, (_, i) => `<i class="${i < (SV.hs || 0) ? 'on' : ''}"></i>`).join('')}</span> Heart shards. ${SHARDS} of them give you ${HEART} more life for good.</p>`);
const attrRow = k => `<span class="zpip" aria-label="Rank ${perk(k)} of ${RANKS}">${Array.from({ length: RANKS }, (_, i) => `<i class="${i < perk(k) ? 'on' : ''}"></i>`).join('')}</span>`;
const heroSheet = () => `<h2>Attributes</h2><div class="zatt">${Object.entries(ATTRS).map(([k, a]) => `<div><b>${a.n}</b>${attrRow(k)}<small>${a.x} per rank</small>${attrSteps(k)}</div>`).join('')}</div>${heartRow()}`;
// level 2, 4, 5, 7, 8 ...: an attribute. Level 3, 9, 15 ...: a talent. Level 6, 12, 18 ...: an epic power
const levelKind = n => (n % 6 === 0 && epicIds().length ? 'epic' : (n % 3 === 0 || !Object.keys(ATTRS).some(k => perk(k) < RANKS)) && talentIds(n).length ? 'talent' : 'attr');
const talentIds = n => perkIds().filter(k => perk(k) < (PERKS[k].max || 1) && n >= (PERKS[k].lv || 0));
// Every sixth level brings something bigger: one of three epic powers that change how a duel begins, or what it is worth. art: the card whose picture they show
const EPICS = {
  shandalar: {
    e_spark: { n: 'The Spark Ignites', x: 'Against castle lords and other leaders, your commander is on the battlefield from the start.', art: 'Spark Double', do: { cmdout: 1, if: 'boss' } },
    e_bond: { n: 'Soulbound Card', x: 'Choose one card of your deck. In the first duel of every day it is in your first opening hand.', art: 'Idyllic Tutor', do: { bond: 1, if: 'first' } },
    e_time: { n: 'Turn Back Time', x: 'Once every three days you can undo a defeat. The duel begins again, as if it had never happened.', art: 'Time Warp', do: { rewind: 1 } },
    e_twin: { n: 'Everything Twice', x: 'In the first duel of every day you begin with Panharmonicon on the battlefield. Whatever happens when your creatures and artifacts arrive, happens twice.', art: 'Panharmonicon', do: { card: 'Panharmonicon', if: 'first' } },
    e_eight: { n: 'The Eighth Card', x: 'In the first duel of every day your first opening hand has eight cards.', art: 'Brainstorm', do: { extra: 1, if: 'first' } },
    e_dare: { n: 'Once More!', x: 'After a victory on the road you can leave the reward and demand a rematch. The enemy begins with 10 more life, but there is a rare card and a lot more gold to win.', art: 'Duelist\'s Heritage', do: { dare: 1 } }
  },
  zendikar: {
    e_cats: { n: 'Every Land a Felidar', x: 'In the first duel of every day you begin with Felidar Retreat on the battlefield. Each of your lands brings a 2/2 Cat or makes your whole team grow.', art: 'Felidar Retreat', do: { card: 'Felidar Retreat', if: 'first' } },
    e_baloth: { n: 'Your Own Baloth', x: 'In the first duel of every day a 4/4 Beast begins at your side. It eats 6 food each time. Without food it stays at home.', art: 'Rampaging Baloths', do: { tok: TK.beast, food: 6, if: 'first' } },
    e_roil: { n: 'The Roil Obeys', x: 'In the first duel of every day you begin with two basic lands from your library on the battlefield.', art: 'Roiling Terrain', do: { land: 2, if: 'first' } },
    e_ring: { n: 'A Ring of Hedrons', x: 'Against keepers and titans you begin with Ghostly Prison on the battlefield. Whoever attacks you has to pay for it.', art: 'Ghostly Prison', do: { card: 'Ghostly Prison', if: 'boss' } },
    e_monument: { n: 'Eldrazi Monument', x: 'Against keepers and titans you begin with Eldrazi Monument on the battlefield. Your creatures fly, are indestructible and get +1/+1, but one of them has to go every turn.', art: 'Eldrazi Monument', do: { card: 'Eldrazi Monument', if: 'boss' } },
    e_drop: { n: 'Drop from the Cliffs', x: 'In the first duel of every day a random creature from your deck with mana value 3 or less is on the battlefield from the start.', art: 'Kor Skyfisher', do: { ambush: 3, if: 'first' } }
  },
  ravnica: {
    e_theft: { n: 'Dimir: Grand Theft', x: 'In the first duel of every day a random creature or artifact with mana value 3 or less from the enemy’s library begins on your side.', art: 'Thief of Sanity', do: { steal: 3, if: 'first' } },
    e_wheel: { n: 'Rakdos: The Wheel of Madness', x: 'It spins before every duel. Fire Elementals, a rain of Treasures, a pie for the enemy, double damage for everyone. Mostly good for you. Mostly.', art: 'Rakdos, Lord of Riots', do: { wheel: 1 } },
    e_march: { n: 'Selesnya: The Great March', x: 'In the first duel of every day you begin with a 1/1 Citizen for every two guilds on your side.', art: 'March of the Multitudes', do: { tok: TK.citizen, per: 'pairs', if: 'first' } },
    e_legion: { n: 'Boros: Assemble the Legion', x: 'Against commanders and Bolas himself you begin with Assemble the Legion on the battlefield. The army grows every turn.', art: 'Assemble the Legion', do: { card: 'Assemble the Legion', if: 'boss' } },
    e_storm: { n: 'Izzet: Swarm Intelligence', x: 'In the first duel of every day you begin with Swarm Intelligence on the battlefield. Every instant and every sorcery you cast can be copied.', art: 'Swarm Intelligence', do: { card: 'Swarm Intelligence', if: 'first' } },
    e_blood: { n: 'Orzhov: Blood Money', x: 'Before a duel with a strong opponent you pay 40 gold, and the enemy begins with 7 less life. Without gold there is no contract.', art: 'Kaya, Orzhov Usurper', do: { foe: 7, fee: 40, if: 'strong' } }
  },
  innistrad: {
    e_wolf: { n: 'The Curse of the Wolf', x: 'At night a 2/2 Wolf begins at your side. By day you are tired and begin with 2 less life.', art: 'Immerwolf', do: [{ tok: TK.wolf, if: 'night' }, { life: -2, if: 'day' }] },
    e_dead: { n: 'They Serve You Now', x: 'In the first duel of every day a 2/2 Zombie begins at your side for every master of a province you have defeated.', art: 'Endless Ranks of the Dead', do: { tok: TK.zombie, per: 'lord', if: 'first' } },
    e_feast: { n: 'The Blood Feast', x: 'In the first duel of every day you begin with Exquisite Blood on the battlefield. All life that opponents lose becomes yours.', art: 'Exquisite Blood', do: { card: 'Exquisite Blood', if: 'first' } },
    e_angel: { n: 'An Angel Remembers', x: 'Against masters and leaders a 4/4 flying Angel begins at your side.', art: 'Avacyn, Angel of Hope', do: { tok: TK.angel, if: 'boss' } },
    e_mare: { n: 'The Shared Nightmare', x: 'At night, enemies begin with two cards less in hand.', art: 'Nightmare', do: { fright: 2, if: 'night' } },
    e_eclipse: { n: 'The Eternal Eclipse', x: 'For your talents, items and blessings it is always day and night at the same time.', art: 'Full Moon\'s Rise', do: { eclipse: 1 } }
  },
  phyrexia: {
    e_phase: { n: 'Phase Two', x: 'In the first duel of every day you begin with 5 more life and a 3/3 Golem at your side. Every duel also leaves another poison counter in your blood.', art: 'Phyrexian Obliterator', do: [{ life: 5, if: 'first' }, { tok: TK.golem, if: 'first' }, { taint: 1 }] },
    e_rath: { n: 'The Furnace of Rath', x: 'In the first duel of every day you begin with Furnace of Rath on the battlefield. All damage is doubled. Yours, and theirs.', art: 'Furnace of Rath', do: { card: 'Furnace of Rath', if: 'first' } },
    e_blight: { n: 'Blight Dragon’s Kiss', x: 'Praetors and other leaders begin with three poison counters. Ten are deadly.', art: 'Skithiryx, the Blight Dragon', do: { venom: 3, if: 'boss' } },
    e_armory: { n: 'The Last Mirran Armory', x: 'In the first duel of every day you begin with a mighty weapon on your side: Loxodon Warhammer, Sword of Body and Mind, Sickleslicer or Bonehoard.', art: 'Loxodon Warhammer', do: { any: ['Loxodon Warhammer', 'Sword of Body and Mind', 'Sickleslicer', 'Bonehoard'], if: 'first' } },
    e_myr: { n: 'The Myr Battalion', x: 'Against praetors and other leaders, three 1/1 Myr begin at your side.', art: 'Myr Battlesphere', do: [{ tok: TK.myr, if: 'boss' }, { tok: TK.myr, if: 'boss' }, { tok: TK.myr, if: 'boss' }] },
    e_clean: { n: 'The Oil Can’t Hold You', x: 'You always begin duels without poison, and every victory washes a counter out of your blood.', art: 'Melira, Sylvok Outcast', do: [{ filter: 9 }, { clean: 1 }] }
  }
};
for (const L of Object.values(EPICS)) for (const e of Object.values(L)) e.epic = 1;
Object.assign(ITEMS, ...Object.values(GIFTS).map(g => Object.fromEntries(Object.entries(g.items).filter(x => x[1]))));
Object.assign(PERKS, ATTRS, ...Object.values(EPICS), ...Object.values(GIFTS).map(g => Object.fromEntries(Object.entries(g.perks).filter(x => x[1].n))));
const epicIds = () => Object.keys(EPICS[ST.id]).filter(k => !perk(k)), epicDue = () => !!SV && Math.min(6, Math.floor((SV.lv - SV.up) / 6)) > Object.keys(SV.perks).filter(k => PERKS[k]?.epic).length && epicIds().length > 0;
const perkIds = () => Object.keys(GIFTS[ST.id].perks);

const strongOnes = () => SV.deck.cards.filter(([x]) => { const c = find(x); return c.cr && +c.p >= 5; }).length;
const relicOwn = () => SV.relic && SV.lords[SV.relic]; // the relic of a fallen lord; you carry one at a time
const PER = { pairs: () => Math.floor(won() / 2), lord: () => lords(), guild: () => won(), row: () => SV.row || 0, friend: () => allied().length, big: strongOnes, oil: () => SV.oil || 0 };
// every part that works for the player right now: [part, how often, name]
const boonParts = () => [
  ...Object.entries(SV.perks || {}).map(([k, n]) => [PERKS[k], n]), ...worn().map(i => [ITEMS[i], 1]), ...(SV.bless || []).map(b => [b, 1]), ...setParts(), ...homeParts(), ...(relicOwn() ? [[{ n: RELICS[SV.relic], do: { card: RELICS[SV.relic] } }, 1]] : []), ...attrParts(), ...heroParts(), ...hapParts(), ...campParts(), ...runParts(), ...oathParts(), ...(SV.duel?.help ? [[SV.duel.help, 1]] : [])
].filter(x => x[0]).flatMap(([g, n]) => [g.do].flat().filter(Boolean).filter(d => (!d.fee || SV.gold >= d.fee || SV.duel?.paid?.fee) && (!d.food || SV.food >= d.food || SV.duel?.paid?.food)).map(d => [d, n * (d.per ? Math.min(d.max || 99, PER[d.per]()) : 1), g.n]));
// under which conditions a duel takes place
const about = (f, d) => { const u = !!SV.dun, n = !u && night() > 0.5, both = Object.keys(SV.perks).includes('e_eclipse'); return { night: n || both, day: (!u && !n) || both, dun: u, boss: f.tier >= 4, strong: f.tier >= 3, army: !!f.army, first: (d?.first ?? SV.fought) !== SV.day, revenge: !!SV.beaten }; };
// sum of one effect; parts with a condition only count if the conditions of a duel are given
const bon = (k, w) => boonParts().reduce((a, [d, n]) => a + (d[k] && (!d.if || w?.[d.if]) ? (typeof d[k] === 'number' ? d[k] * n : 1) : 0), 0);
const bonIf = (k, w) => boonParts().reduce((a, [d, n]) => a + (d[k] && d.if && w[d.if] ? d[k] * n : 0), 0);
// what waits on the table before the first card is drawn
function boonDuel(d, F, tok) {
  if (d.kind === 'arena') return;
  d.news = []; // told over the table when it opens
  const me_ = G.players[0], w = about(F[0], d);
  me_.life += bonIf('life', w);
  for (const [q, n] of boonParts()) {
    if (q.if && !w[q.if]) continue;
    if (q.tok) for (let i = 0; i < n; i++) tok(me_, q.tok);
    if (q.card && find(q.card)) me_.bf.push(mk(q.card, 0));
    for (let i = 0; i < (q.land || 0) * n; i++) { const j = me_.lib.findIndex(c => C.isBasic(c.k)); if (j >= 0) me_.bf.push(me_.lib.splice(j, 1)[0]); }
    if (q.venom) for (const p of G.players.slice(1)) (p.pm ??= {}).poison = (p.pm.poison || 0) + q.venom * n;
  }
  boonCards(d, w);
  if (d.law0 && find(d.law0)) G.players[1].bf.push(mk(d.law0, 1));
}
// hands, libraries and graveyards before the first turn; the player can still take a mulligan
function boonCards(d, w) {
  const [p, ...L] = G.players, land = c => find(c.k)?.land, r = C.rng(d.seed + 23), on = k => bon(k, w);
  for (const [q] of boonParts()) if (q.cmdout && w[q.if] && p.cmd.length) p.bf.push(p.cmd.splice(0, 1)[0]);
  for (const [q] of boonParts()) if (q.any && (!q.if || w[q.if])) p.bf.push(mk(r.pick(q.any.filter(find)), 0));
  if (on('hand')) for (let g = 0; g < 7; g++) {
    const n = p.hand.filter(land).length, few = n < 3;
    if (!few && n < 5) break;
    const a = p.hand.findIndex(c => !!land(c) !== few), b = p.lib.findIndex(c => !!land(c) === few);
    if (a < 0 || b < 0) break;
    [p.hand[a], p.lib[b]] = [p.lib[b], p.hand[a]];
  }
  campHand(p, w);
  inkOpen(p, w);
  forbidden(d, L);
  for (let i = 0; i < on('extra'); i++) p.hand.push(p.lib.shift());
  const bond = on('bond') && SV.bond ? p.lib.findIndex(c => c.k === SV.bond) : -1;
  if (bond >= 0) { const a = Math.max(0, p.hand.findIndex(c => !land(c))); [p.hand[a], p.lib[bond]] = [p.lib[bond], p.hand[a]]; }
  const grab = (q, max, ok) => { const L = q.lib.filter(c => { const x = find(c.k); return !x.land && x.cmc <= max && ok(x); }); if (!L.length) return null; const c = r.pick(L); q.lib.splice(q.lib.indexOf(c), 1); return c; };
  if (on('ambush')) { const c = grab(p, on('ambush'), x => x.cr); if (c) p.bf.push(c), d.news.push(`${c.k} drops out of the sky`); }
  if (on('steal') && L[0]) { const c = grab(L[0], on('steal'), x => x.cr || /Artifact/.test(x.t)); if (c) c.c = 0, p.bf.push(c), d.news.push(`${c.k} has changed sides`); }
  if (on('wheel')) spin(r, d, p, L);
  if (on('grave')) p.gy.push(...p.lib.splice(0, on('grave')));
  for (const e of L) {
    if (on('mill')) e.gy.push(...e.lib.splice(0, on('mill')));
    for (let i = 0; i < on('fright') && e.hand.length > 3; i++) e.lib.push(...e.hand.splice(r.int(e.hand.length), 1));
  }
}
// the wheel of Rakdos
function spin(r, d, p, L) {
  const tok = (q, t, n = 1) => { while (n--) q.bf.push({ id: G.nid++, t: tokIx(t), o: q.i, c: q.i }); };
  const W_ = [
    ['Fire! Two Elementals are with you', () => tok(p, TK.elemental, 2)], ['Pie for the enemy! 12 less life', () => L.forEach(e => (e.life = Math.max(8, e.life - 12)))],
    ['It rains Treasures', () => tok(p, TK.treasure, 3)], ['Standing ovation! 12 more life', () => (p.life += 12)],
    ['The house burns: all damage is doubled', () => p.bf.push(mk('Furnace of Rath', 0))], ['The clown likes the enemy: one Treasure for them', () => tok(L[0], TK.treasure)]
  ], [t, f] = r.pick(W_);
  f();
  d.news.push(`The wheel stops. ${t}`);
}
// a short show over the table: everything that helps you in this duel. The page below stays usable
function awaken(d, F) {
  const w = about(F[0], d), on = q => !q.if || w[q.if], AT = ['foe', 'tok', 'card', 'any', 'land', 'venom', 'filter', 'hand', 'grave', 'mill', 'fright', 'cmdout', 'bond', 'extra', 'ambush', 'steal', 'wheel', 'gear'];
  const L = [...new Map(boonParts().filter(([q, n]) => n && on(q) && (AT.some(k => q[k]) || (q.life && q.if))).map(x => [x[2], x])).keys()], big = new Set(Object.values(EPICS[ST.id]).map(e => e.n));
  document.querySelector('.zaid')?.remove();
  if (!L.length || d.kind === 'arena') return;
  L.sort((a, b) => big.has(b) - big.has(a));
  const e = document.createElement('div'), more = L.length - 7;
  e.className = 'zaid';
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<div>${L.slice(0, 7).map((n, i) => `<b class="${big.has(n) ? 'ep' : ''}" style="--i:${i}">${esc(n)}</b>`).join('')}${more > 0 ? `<b style="--i:7">and ${more} more</b>` : ''}${d.news.map((n, i) => `<p style="--i:${8 + i * 3}">${esc(n)}</p>`).join('')}</div>`;
  document.body.append(e);
  if (L.some(n => big.has(n))) SND.fx('magic');
  setTimeout(() => e.remove(), 3600 + d.news.length * 900);
}
// what every morning brings
function morning() {
  const g = bon('rent'), f = bon('forage');
  if (g) { SV.gold += g; toast(`An envelope with ${g} gold lies next to your bed.`, 'good'); }
  if (f) SV.food += f;
  inkMorning();
}
// A blessing lasts for a few duels; one with a condition is only used up by duels that meet it. There is room for one:
// if a second one comes, the player decides as soon as the road is quiet
function bless(b) {
  const old = SV.bless?.[0];
  if (old && old.n !== b.n) SV.bless2 = { ...b };
  else SV.bless = [{ ...b }];
}
function blessNews() {
  if (!SV?.bless2) return false;
  if (!SV.bless?.length) { SV.bless = [SV.bless2]; SV.bless2 = null; return false; }
  open({ k: 'blesspick' });
  return true;
}
const blessRow = b => `<b>${b.n}</b><small>${b.x} ${b.left} more duel${b.left > 1 ? 's' : ''}.</small>`;
function blessUsed(w) {
  for (const b of SV.bless || []) { const c = [b.do].flat()[0].if; if (!c || w[c]) b.left--; }
  SV.bless = (SV.bless || []).filter(b => b.left > 0);
}
const aidLine = f => { const w = about(f), L = [...new Set(boonParts().filter(([d]) => (d.if ? w[d.if] : 0) || (d.left)).map(x => x[2])), ...(SV.bless || []).filter(b => { const c = [b.do].flat()[0].if; return !c || w[c]; }).map(b => b.n)]; return L.length ? `<p class="note">In this duel: ${[...new Set(L)].map(esc).join(', ')}.</p>` : ''; };
const blessList = () => (SV.bless?.length || SV.debt || SV.clue ? `<h2>Under way</h2>${(SV.bless || []).map(b => `<div class="it"><div><b>${b.n}</b><span>${b.x} ${b.left} more duel${b.left > 1 ? 's' : ''}.</span></div></div>`).join('')}${SV.debt ? `<div class="it"><div><b>A loan of the Orzhov</b><span>They collect ${SV.debt.g} gold on day ${SV.debt.day}. If you can’t pay, they take cards.</span></div></div>` : ''}${SV.clue ? `<div class="it"><div><b>The case</b><span>${SV.clue} of 3 clues found. Encounters on the road have more of them.</span></div></div>` : ''}` : '');
// the bank never forgets
function debtDay() {
  const d = SV.debt;
  if (!d || SV.day < d.day) return;
  SV.debt = null;
  if (SV.gold >= d.g) { SV.gold -= d.g; return toast(`The Orzhov collect ${d.g} gold. “A pleasure.”`); }
  const L = spares().sort((a, b) => C.price(b) - C.price(a)).slice(0, 2);
  SV.gold = 0;
  SV.coll = SV.coll.filter(n => !L.includes(n));
  toast(`You can’t pay. The Orzhov take all of your gold${L.length ? ` and ${L.join(' and ')}` : ''}.`, 'bad');
}
// does the deck or the moment meet what an option asks for?
const inDeck = t => SV.deck.cards.filter(([n]) => { const c = find(n); return c.cr && c.t.split(' ').includes(t); }).length + (find(SV.deck.cmd).t.split(' ').includes(t) ? 1 : 0);
const PARTY = ['Cleric', 'Rogue', 'Warrior', 'Wizard'];
const NEED = {
  c: q => [ci().includes(q), `Needs a ${{ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' }[q]} deck`],
  t: q => { const n = q.split(' ').reduce((a, t) => a + inDeck(t), 0); return [n >= 6, `Needs 6 ${q.split(' ').map(t => ({ Elf: 'Elves', Wolf: 'Wolves', Ally: 'Allies' }[t] || t + 's')).join(' or ')} in your deck, you have ${n}`]; },
  party: () => { const L = PARTY.filter(t => !inDeck(t)); return [!L.length, L.length ? `Your deck has no ${L.join(', no ')}` : 'Your deck has a full party']; },
  big: q => { const n = strongOnes(); return [n >= q, `Needs ${q} creatures with power 5 or more in your deck, you have ${n}`]; },
  guild: q => [won() >= q, `Needs ${q} guild${q > 1 ? 's' : ''} on your side, you have ${won()}`],
  night: () => [night() > 0.5, 'Only at night'], day: () => [night() < 0.5, 'Only by day'],
  clean: () => [!SV.oil, 'Only without poison in your blood'], wins: q => [SV.wins >= q, `Needs ${q} victories, you have ${SV.wins}`]
};
const unmet = o => Object.entries(o.need || {}).map(([k, v]) => NEED[k](v)).find(x => !x[0]);
const cheapest = n => spares().filter(x => !C.isBasic(x) && !find(x).land).sort((a, b) => C.price(a) - C.price(b)).slice(0, n);
// three cards of one rarity become one of the next: one option for every rarity you can spare
const MELT = say => p => [0, 1, 2].map(q => [q, spares().filter(n => C.rarity(n) === q && !find(n).land).sort((a, b) => C.price(a) - C.price(b)).slice(0, 3)]).map(([q, L]) => ({ t: `Three ${['commons', 'uncommons', 'rares'][q]} for one ${['uncommon', 'rare', 'mythic'][q]} card`, d: L.length < 3 ? L.length ? `You have only ${L.length} to spare` : 'You have none to spare' : L.map(esc).join(', '), no: L.length < 3, give: L, do: { m: say, one: q + 1 } }));

// one step after the other, deeper and deeper. S: [what you see, chance, what you find, what goes wrong]
const delve = (S, out, i = 0) => ({ x: S[i][0], o: [{ t: S[i][4] || 'Go on', d: `${Math.round(S[i][1] * 100)} % chance that it goes well`, do: { p: [S[i][1], S[i + 1] ? { ...S[i][2], next: delve(S, out, i + 1) } : S[i][2], S[i][3]] } }, { t: i ? 'Leave with what you have' : out, d: i ? 'Nobody will call you a coward' : 'Some doors are closed for a reason', do: { m: i ? 'You get out while you still can. Smart.' : 'You walk on. It bothers you for an hour or two.', bad: !i } }] });
const start_ = (n, x, s, S, out, more = []) => { const d = delve(S, out); return { n, x: `${x} ${d.x}`, s, o: [d.o[0], ...more] }; };

const MORE_EV = {
  // ---------- the classic journey: wagers, songs and laws ----------
  shandalar: [
    { n: 'Highest Card', x: 'A woman in a feathered hat cuts a deck with one hand. “One card from yours, one from mine. The higher mana cost wins. It is the oldest game on this road.”', s: 'stage', o: [
      { t: 'Play for 60 gold', d: 'One random spell of your deck against one of hers', g: 60, do: { high: [{ m: 'She pays out 140 gold.', gold: 140 }, { m: 'She winks and takes your 60 gold.', bad: 1 }] } },
      { t: 'Play for a card', d: 'You put in your cheapest spare card. She puts in a rare one', s: 1, do: { high: [{ m: 'She pushes her card across the table without blinking.', card: [0, 0, 1, 0] }, { m: 'Your card disappears into the hat.', bad: 1 }] } }] },
    { n: 'The Toll Bridge', x: 'An ogre has painted a line across the bridge. Next to it stands a sign with only a number on it, and the number is crossed out and higher.', s: 'bridge', o: [
      { t: 'Pay the toll', d: '35 gold, and he tells you what lies behind the bridge', g: 35, do: { m: 'He counts slowly, but correctly. Then he draws you a map with his thumb.', reveal: 3, xp: 10 } },
      { t: 'Show him who is with you', d: 'He respects size', need: { big: 4 }, do: { m: 'He looks up. And further up. Then he pays you for crossing.', gold: 110, xp: 15 } },
      { t: 'Cross without paying', d: 'He begins with 6 more life. He has been eating travelers', do: { fight: 2, life0: 6, bonus: 110 } }] },
    { n: 'The Wandering Enchantress', x: 'Her tent hums. “A song stays with you for three duels. I know three, and you may carry one.”', s: 'tent', o: [
      { t: 'The Song of Embers', d: 'For 3 duels a 3/1 Elemental with trample and haste begins at your side', g: 50, do: { m: 'The song crackles in your ears.', bless: { n: 'Song of Embers', x: 'A 3/1 Elemental begins at your side.', left: 3, do: { tok: TK.elemental } } } },
      { t: 'The Song of Stone', d: 'For 3 duels you begin with 8 more life', g: 50, do: { m: 'The song is slow and very old.', bless: { n: 'Song of Stone', x: '+8 life.', left: 3, do: { life: 8 } } } },
      { t: 'The Song of Sleep', d: 'For 3 duels enemies begin with 7 less life', g: 50, do: { m: 'You yawn. So will they.', bless: { n: 'Song of Sleep', x: 'Enemies begin with 7 less life.', left: 3, do: { foe: 7 } } } }] },
    { n: 'Two Knights, One Road', x: 'Two knights stand nose to nose on a narrow path. Neither of them steps aside. By the look of the grass, this has been going on since yesterday.', s: 'camp', o: [
      { t: 'Challenge both at once', d: 'A duel against two opponents, with a rare card and 90 gold more', do: { fight: [2, 1], rare: 1, bonus: 90 } },
      { t: 'Settle the quarrel', d: 'Half of all peacemakers get thanked', do: { p: [0.5, { m: 'They hug. It is very loud. One of them rides at your side for four duels.', bless: { n: 'A Grateful Knight', x: 'A 2/2 Knight with vigilance begins at your side.', left: 4, do: { tok: TK.knight } } }, { m: 'Now they agree about one thing: you.', bad: 1, gold: -40 }] } },
      { t: 'Sell tickets', d: 'It takes a few hours', w: 0.15, do: { m: 'Half a village comes to watch. You earn 75 gold and eat for free.', gold: 75, food: 10 } }] },
    start_('The Buried Library', 'A flight of stairs leads into a hill.', 'cave', [
      ['It smells of dust and candle wax, although nobody has lit a candle here for ages.', 0.85, { m: 'Shelves up to the ceiling. In the first one you find 40 gold as a bookmark.', gold: 40 }, { m: 'A stair breaks. You leave limping and without your lunch.', bad: 1, food: -12 }, 'Go down'],
      ['Behind the shelves another stair leads down. Somewhere a page is being turned.', 0.7, { m: 'You read half an hour in a book that reads you as well.', xp: 35 }, { m: 'The librarian does not like noise.', bad: 1, fight: 2 }, 'Follow the sound'],
      ['The last room has only one desk. On it lies an open case, and the lamp above it is getting weaker.', 0.55, { m: 'The case is full of cards. You may borrow one. Forever.', pick: [0, 0, 5, 1] }, { m: 'The lamp goes out. You find the exit in the dark, but not your purse.', bad: 1, gold: -80 }, 'Take the case']], ''),
    { n: 'The Warm Egg', x: 'It lies in a nest of melted sand, as large as a barrel, and something inside answers when you knock.', s: 'nest', o: [
      { t: 'Hatch it', d: '25 food and a sleepless night. It stays with you for the whole journey', f: 25, w: 0.3, do: { m: 'A small dragon with very large eyes. It has decided that you are its mother.', gift: 'dragon' } },
      { t: 'Sell it', d: 'A cook pays 130 gold. You had better not ask what for', do: { m: 'You try not to look at the egg while you count.', gold: 130 } },
      { t: 'Wait for the mother', d: 'She comes home hungry, and she guards a hoard', do: { fight: 3, rare: 1, bonus: 120 } }] },
    { n: 'The Court of Silence', x: 'Three stone judges sit by the road. A plate says: “Choose the law. Then the law chooses you.” The duel is played under a rule that counts for both sides.', s: 'statue', o: [
      { t: 'The Law of Plenty', d: 'A duel with Howling Mine on the battlefield. You win a rare card', do: { fight: 2, law: 'Howling Mine', rare: 1 } },
      { t: 'The Law of Haste', d: 'A duel with Fervor on the enemy’s side. You win a rare card and 60 gold more', do: { fight: 2, law: 'Fervor', rare: 1, bonus: 60 } },
      { t: 'Plead guilty', d: 'To what? They will think of something', do: { p: [0.5, { m: 'The judges are moved by so much honesty. You learn a lot about yourself.', xp: 40 }, { m: 'Guilty of standing around. The fine is 50 gold.', bad: 1, gold: -50 }] } }] },
    { n: 'The Lost Strongbox', x: 'A tax collector’s strongbox lies in the ditch. The lock is open, the collector is gone, and the seal belongs to the next town.', s: 'chest', o: [
      { t: 'Bring it back', d: 'The people of this region will remember it', do: { m: 'They count twice and cannot believe it.', rep: 3, gold: 30, xp: 15 } },
      { t: 'Keep the money', d: '180 gold. The people of this region will hear about it', do: { m: 'It is heavy, and it gets heavier the longer you carry it.', gold: 180, rep: -2 } },
      { t: 'Look for the collector', d: 'The tracks lead to a camp of robbers', do: { fight: 1, bonus: 80, xp: 30 } }] }
  ],
  // ---------- Zendikar: expeditions, the land and the brood ----------
  zendikar: [
    start_('Expedition: The Fallen Skyclave', 'A piece of an ancient sky fortress has crashed into the hill.', 'skyclave', [
      ['The entrance is full of traps, and somebody has already been kind enough to trigger the first one.', 0.85, { m: 'You step over the darts and find the purse of the last visitor: 45 gold.', gold: 45 }, { m: 'It was not the first one. It was the bait. You lose 12 food and some hair.', bad: 1, food: -12 }, 'Enter'],
      ['A hall without a floor. Hedrons float over the abyss and turn slowly.', 0.75, { m: 'You jump from stone to stone, and the last one hums under your feet. You learn from it.', xp: 35 }, { m: 'The third one tips over. You land in a river, and the river carries you far away.', bad: 1, jump: 1 }, 'Jump across'],
      ['A door that asks a question in a language without vowels.', 0.65, { m: 'You guess. The door sighs and lets you in. Behind it lie 90 gold.', gold: 90 }, { m: 'The door was the guard.', bad: 1, fight: 2, bonus: 60 }, 'Answer it'],
      ['The heart of the skyclave. It is still beating.', 0.55, { m: 'You take what it was protecting, and run.', pick: [0, 0, 4, 1.5] }, { m: 'The hall breaks apart. You get out, but your purse does not.', bad: 1, gold: -120 }, 'Take the relic']], ''),
    { n: 'A Party of Four', x: 'A cleric, a rogue, a warrior and a wizard argue over one map. “Every good expedition needs all four of us,” says the cleric. “Does yours have that?”', s: 'tent', o: [
      { t: 'Show them your own party', d: 'Your deck needs a Cleric, a Rogue, a Warrior and a Wizard', need: { party: 1 }, do: { m: 'They nod with respect and share the best find of the season.', pick: [0, 0, 5, 1], xp: 20 } },
      { t: 'Hire two of them', d: 'For 4 duels a 1/1 Kor Warrior and a 1/1 Kor Ally begin at your side', g: 90, do: { m: 'They shake hands on it with rope burns on their fingers.', bless: { n: 'Hired Expedition', x: 'A Kor Warrior and a Kor Ally begin at your side.', left: 4, do: [{ tok: TK.warrior }, { tok: TK.kor }] } } },
      { t: 'Correct their map', d: 'You have seen some of it yourself', do: { m: 'They correct yours, too.', reveal: 2, xp: 15 } }] },
    { n: 'The Long Rope', x: 'A Kor rope runs from this cliff to one that is hardly visible. It sings in the wind. The hook seems solid. Seems.', s: 'bridge', o: [
      { t: 'Hang on and slide', d: 'Three out of four arrive. The others arrive somewhere, too', do: { p: [0.75, { m: 'You scream the whole way, but only for joy. You find a forgotten camp on the other side.', jump: 1, food: 20, xp: 20 }, { m: 'The hook comes loose. A bush catches you, and keeps 60 gold.', bad: 1, jump: 1, gold: -60 }] } },
      { t: 'Learn how to tie it', d: 'A few hours. For 3 duels inside ruins you begin with 8 more life', w: 0.15, do: { m: 'You now know eleven knots, and nine of them hold.', bless: { n: 'Eleven Knots', x: '+8 life inside ruins, anchors and vaults.', left: 3, do: { life: 8, if: 'dun' } } } }] },
    { n: 'A Kor Cairn', x: 'The Kor bury their dead under stacked stones and tie a line to the highest one, so that the wind can find them.', s: 'grave', o: [
      { t: 'Leave a card for the dead', d: 'You give your cheapest spare card', s: 1, do: { m: 'The line hums, and a heart shard drops out of it.', life: 1 } },
      { t: 'Read the line', d: 'Every knot is a place', do: { m: 'Somebody has walked a very long way in this life.', reveal: 4 } },
      { t: 'Open the cairn', d: 'It is not empty', do: { fight: 'nullr', rare: 1, bonus: 70 } }] },
    { n: 'The Walking Land', x: 'The hill stands up. It has moss on its shoulders and a small lake in its hand, and it looks at you as if you were standing in its way. You are.', s: 'giant', o: [
      { t: 'Speak with it', d: 'It listens to people who carry forests with them', need: { c: 'G' }, do: { m: 'It puts a handful of earth into your bag. For 5 duels you begin with an additional land.', bless: { n: 'A Handful of Earth', x: 'You begin with an additional basic land from your library.', left: 5, do: { land: 1 } } } },
      { t: 'Climb onto its shoulder', d: 'It is on its way somewhere', do: { m: 'From up there you can see half of the continent.', jump: 1, reveal: 3 } },
      { t: 'Stand your ground', d: 'It begins with 6 more life, and it carries something shiny', do: { fight: 'roil', life0: 6, rare: 1 } }] },
    { n: 'The Spawning Bed', x: 'Between ribs of white stone hang hundreds of small, wet sacks. Some of them have noticed you.', s: 'nest', o: [
      { t: 'Destroy it', d: 'Two of the brood at once guard it. You win a rare card and 100 gold more', do: { fight: ['army', 'army'], rare: 1, bonus: 100 } },
      { t: 'Burn it from a distance', d: '20 food as fuel. The region will thank you', f: 20, do: { m: 'It burns without a sound. Somebody has seen the smoke and tells everyone.', xp: 40, rep: 2 } },
      { t: 'Take one with you', d: '30 food. It may become tame, or it may not', f: 30, do: { p: [0.6, { m: 'It has no eyes, but it follows you. You call it Button.', gift: 'z_scion' }, { m: 'It has eaten your food, your spare boots, and then itself.', bad: 1 }] } }] },
    { n: 'Where Leylines Cross', x: 'Two lines of light meet on a bare rock. Your hair stands up, and all of your cards feel a little warm.', s: 'crystal', o: [
      { t: 'Stand in the crossing', d: 'For 4 duels against the brood, enemies begin with 10 less life', do: { m: 'You now hum in the same note as the hedrons.', bless: { n: 'In Tune with the Hedrons', x: 'Eldrazi of the brood begin with 10 less life.', left: 4, do: { foe: 10, if: 'army' } } } },
      { t: 'Follow the light', d: 'It connects everything that is old', do: { m: 'You run until you are out of breath, and see where the lines go.', reveal: 5, food: -5 } },
      { t: 'Hold on as long as you can', d: 'It teaches quickly, and it burns', do: { p: [0.6, { m: 'For a moment you were a mountain.', xp: 55 }, { m: 'For a moment you were on fire.', bad: 1, xp: 15, food: -15 }] } }] },
    { n: 'The Bloodchief’s Offer', x: 'The vampire sits on a throne of driftwood and speaks very politely. “We are on the same side now. I only ask for a small contribution. From the wrist.”', s: 'throne', o: [
      { t: 'Agree', d: 'You begin all duels with 2 less life from now on. You choose one of three very good cards', do: { m: 'It does not even hurt. That is the unpleasant part.', life: -2, pick: [0, 0, 3, 3] } },
      { t: 'Offer Eldrazi blood instead', d: 'It is not red. It is not even blood. She wants proof', do: { fight: 'army', bonus: 130 } },
      { t: 'Sit down and drink water', d: 'Vampires are lonely people', do: { m: 'She has four hundred years of gossip. Some of it is useful.', xp: 20, reveal: 2 } }] }
  ],
  // ---------- Ravnica: money, paper and ten guilds ----------
  ravnica: [
    { n: 'The Orzhov Loan Counter', x: 'A ghost, a scale and a contract with very small letters. “Money today, money later. What could be simpler?”', s: 'desk', o: [
      { t: 'Borrow 250 gold', d: 'In 8 days they collect 320. If you can’t pay, they take all your gold and your two best spare cards', no: () => SV.debt && 'You already owe them money', do: { m: 'You sign. The ink is a little too red.', gold: 250, debt: [320, 8] } },
      { t: 'Read the small letters', d: 'It takes a few hours', w: 0.15, do: { p: [0.6, { m: 'Paragraph 88 is a mistake, and it is worth 85 gold to them that nobody hears of it.', gold: 85, xp: 20 }, { m: 'You fall asleep at paragraph 12. There is a fee for that.', bad: 1, gold: -25 }] } },
      { t: 'Buy an indulgence', d: '60 gold. For 4 duels you begin with 7 more life', g: 60, do: { m: 'Your sins are now somebody else’s problem.', bless: { n: 'Indulgence', x: '+7 life.', left: 4, do: { life: 7 } } } }] },
    { n: 'Rakdos Street Theater', x: 'A burning wheel, a clown with too many teeth and a front row that is empty for good reasons. “Volunteers! We need volunteers!”', s: 'stage', o: [
      { t: 'Volunteer', d: 'The wheel spins. Four results, and you like about half of them', do: { p: [0.5, { p: [0.5, { m: 'The crowd goes wild. The hat comes back with 140 gold.', gold: 140 }, { m: 'You are a natural. For 4 duels a 3/1 Elemental begins at your side. It is on fire, and it is happy.', bless: { n: 'Encore!', x: 'A 3/1 Elemental with trample and haste begins at your side.', left: 4, do: { tok: TK.elemental } } }] }, { p: [0.5, { m: 'The wheel stops at “Pie”. It is a very hard pie.', bad: 1, food: 5 }, { m: 'The wheel stops at “Clown”.', bad: 1, fight: 'thrill', bonus: 60 }] }] } },
      { t: 'Heckle', d: 'The scourge diva comes down from the stage in person', do: { fight: 'rakdos', rare: 1, bonus: 50 } },
      { t: 'Throw a coin and leave', d: '10 gold. Survivors learn from comedy, too', g: 10, do: { m: 'You laugh once. Against your will.', xp: 12 } }] },
    { n: 'Azorius Checkpoint', x: '“Purpose of travel? Number of cards? Are you carrying any instants?” The line behind you is getting longer.', s: 'desk', o: [
      { t: 'Fill in everything', d: 'It takes until evening, or what feels like it', w: 0.25, do: { m: 'Stamp, stamp, stamp. For 4 duels enemies begin with 6 less life. Nobody argues with form 12-B.', bless: { n: 'Form 12-B', x: 'Enemies begin with 6 less life.', left: 4, do: { foe: 6 } } } },
      { t: 'Mention your friends', d: 'Three guilds on your side open every gate', need: { guild: 3 }, do: { m: 'The officer turns pale, salutes and gives you the confiscated goods of the week.', pick: [0, 2, 5, 1], xp: 15 } },
      { t: 'Jump over the barrier', d: 'Law magic is slow. Usually', do: { p: [0.5, { m: 'You are three streets away before the whistle blows. One of the confiscated purses came along.', gold: 95 }, { m: 'It is not slow today.', bad: 1, fight: 'azorius', law: 'Ghostly Prison', bonus: 40 }] } }] },
    { n: 'Simic Upgrade Clinic', x: '“Good as you are, but better!” says the poster. The person on it has gills, and seems fine with that.', s: 'tank', o: [
      { t: 'Take the full treatment', d: 'Six out of ten gain two heart shards. The rest lose 1 life for good', do: { p: [0.6, { m: 'You can now breathe under water and hold your cards with your feet. Under your new gills lie two heart shards.', life: 2 }, { m: 'It itches, and it glows. You begin duels with 1 less life.', bad: 1, life: -1 }] } },
      { t: 'Only the free sample', d: 'For 3 duels you begin with a Food and an additional land', do: { m: 'Green, lukewarm and still moving.', bless: { n: 'Free Sample', x: 'You begin with a Food token and an additional basic land.', left: 3, do: [{ tok: TK.food }, { land: 1 }] } } },
      { t: 'Free the test subjects', d: 'They are strong, and they are confused', do: { fight: 'weird', bonus: 70, xp: 20 } }] },
    { n: 'The Gruul Bonfire', x: 'They burn furniture. It was somebody’s, and judging by the gilded legs it was a judge’s.', s: 'camp', o: [
      { t: 'Bring something to burn', d: 'You give your two cheapest spare cards', s: 2, do: { m: 'Good fire! They paint your face. For 5 duels a 2/2 Wolf begins at your side.', bless: { n: 'War Paint', x: 'A 2/2 Wolf begins at your side.', left: 5, do: { tok: TK.wolf } } } },
      { t: 'Wrestle for dinner', d: 'A duel that costs nothing if you lose, for 45 experience', do: { fight: 'rubble', free: 1, xp0: 45 } },
      { t: 'Eat with them', d: 'Do not ask what it was', do: { m: 'It was either boar or upholstery. 30 food.', food: 30 } }] },
    { n: 'The Rot Farm', x: 'Mushrooms as high as houses grow on everything the city has thrown away. “Three old things make one new thing,” says the farmer. “Always have.”', s: 'grave', o: MELT('The mushrooms close over the cards. Something better grows out of them.') },
    { n: 'A Dimir Dead Drop', x: 'Behind a loose brick lies an envelope. It has your name on it. In your handwriting.', s: 'chest', o: [
      { t: 'Open it', d: 'You must have had your reasons', do: { p: [0.65, { m: 'A plan of the district with crosses on it. You really thought of everything.', reveal: 5, xp: 15 }, { m: 'It says: “Behind you.”', bad: 1, fight: 'dimir', bonus: 90 }] } },
      { t: 'Put another card inside', d: 'You give your cheapest spare card and trust yourself', s: 1, do: { p: [0.6, { m: 'You blink. The brick is closed, and there is a different card in your hand.', card: [0, 0, 5, 1] }, { m: 'You blink. The envelope is empty, and you have forgotten which card it was.', bad: 1 }] } },
      { t: 'Report it to the Azorius', d: 'They pay for information', do: { m: 'They pay 65 gold and ask very detailed questions.', gold: 65, rep: 1 } }] },
    { n: 'The Summit in the Cellar', x: 'Guild envoys sit around a beer barrel and shout at each other. As you come in, they go silent. They have heard of you.', s: 'throne', o: [
      { t: 'Speak for all of them', d: 'Five guilds on your side give your words weight', need: { guild: 5 }, do: { m: 'It is the first unanimous vote since the Guildpact. They hand you a page of it.', gift: 'r_pact', xp: 40 } },
      { t: 'Propose a joint patrol', d: 'For 4 duels a 1/1 Citizen and a 1/1 Soldier with haste begin at your side', g: 40, do: { m: 'Nobody is happy with it. That means it is fair.', bless: { n: 'Joint Patrol', x: 'A Citizen and a Soldier begin at your side.', left: 4, do: [{ tok: TK.citizen }, { tok: TK.recruit }] } } },
      { t: 'Start a brawl', d: 'Two of them come outside with you', do: { fight: ['boros', 'gruul'], rare: 1, bonus: 120 } }] }
  ],
  // ---------- Innistrad: a case to solve, day and night ----------
  innistrad: [
    { n: 'The Mill That Turned Backwards', x: 'The miller is dead, the door was locked from the inside, and the flour shows footprints that lead only in. You collect clues; three of them solve the case.', s: 'house', o: [
      { t: 'Examine the room', d: 'It takes a few hours', w: 0.12, do: { m: 'Between the millstones you find a button made of bone.', clue: 1, xp: 10 } },
      { t: 'Buy the maid a drink', d: '30 gold. She has seen something', g: 30, do: { m: '“It had wings, and it apologized,” she says.', clue: 1, gold: 0 } },
      { t: 'Accuse the noble next door', d: 'It is always the noble next door', do: { fight: 'voldaren', bonus: 110, clue: 1 } }] },
    { n: 'The Séance', x: 'Six chairs, five guests and a table that knocks. “Sit down,” they say. “We are one short. We are always one short.”', s: 'desk', o: [
      { t: 'Ask who did it', d: 'The dead only answer at night', need: { night: 1 }, do: { m: 'The table knocks out a name, letter by letter. Your pencil breaks at the last one.', clue: 1, xp: 15 } },
      { t: 'Ask for protection', d: 'For 4 duels a 1/1 flying Spirit begins at your side', do: { m: 'Something cold puts a hand on your shoulder and leaves it there.', bless: { n: 'A Cold Hand', x: 'A 1/1 flying Spirit begins at your side.', left: 4, do: { tok: TK.spirit } } } },
      { t: 'Look under the table', d: 'Two of the guests do not like that', do: { fight: ['youth', 'youth'], rare: 1 } }] },
    { n: 'The Inn with the Scratched Door', x: 'The scratches are on the inside. The innkeeper smiles, and he has put a great deal of effort into the smile.', s: 'house', o: [
      { t: 'Lunch by day', d: 'Only while the sun is up', need: { day: 1 }, do: { m: 'The best stew in Kessig. 35 food, and he will not say what it was.', food: 35 } },
      { t: 'Take a room at night', d: 'Only after dark. The innkeeper begins with 5 more life, and he has eaten well-paying guests', need: { night: 1 }, do: { fight: 'wolves', life0: 5, bonus: 160, rare: 1 } },
      { t: 'Hang up wolfsbane', d: '10 food. The guests are grateful, he is not', f: 10, do: { m: 'He sneezes, growls and gives everybody a discount.', gold: 60, rep: 2 } }] },
    { n: 'The Stitcher’s Order Form', x: '“Arms, legs, heads. Also cards! I am not picky. Three used ones make one fresh one. Mind the seams.”', s: 'grave', o: MELT('He sews with great love. The seam is hardly visible.') },
    { n: 'The Skirsdag Altar', x: 'Black candles, red wine and a circle that is almost finished. The cultists have gone to get the last ingredient. That may be you.', s: 'altar', o: [
      { t: 'Finish the circle', d: 'You begin all duels with 2 less life from now on. You choose one of three very good cards', do: { m: 'A voice from below says: “Pleasure doing business.”', life: -2, pick: [0, 0, 3, 3] } },
      { t: 'Hide and listen', d: 'Six out of ten are not found', do: { p: [0.6, { m: 'They say a name, and it is a name from the church.', clue: 1, xp: 20 }, { m: 'You sneeze.', bad: 1, fight: 'sorcerer', bonus: 80 }] } },
      { t: 'Bless the stones', d: 'White magic, or a lot of courage', need: { c: 'W' }, do: { m: 'The candles go out one by one. In the last flame lies a heart shard.', life: 1, xp: 15 } }] },
    { n: 'The Moon Dial', x: 'A sundial for the night. The shadow of the hand moves when you touch it, and the sky moves along.', s: 'statue', o: [
      { t: 'Turn it to dawn', d: 'The sun comes up at once. For 3 duels by day, enemies begin with 6 less life', w: 'dawn', do: { m: 'Somewhere a wolf is suddenly very embarrassed.', bless: { n: 'Borrowed Morning', x: 'By day, enemies begin with 6 less life.', left: 3, do: { foe: 6, if: 'day' } } } },
      { t: 'Turn it to midnight', d: 'Night falls at once. For 3 duels at night a 2/2 Wolf begins at your side', w: 'dusk', do: { m: 'The moon jumps up like a startled cat.', bless: { n: 'Moonstruck', x: 'At night, a 2/2 Wolf begins at your side.', left: 3, do: { tok: TK.wolf, if: 'night' } } } },
      { t: 'Break off the hand', d: 'Silver, about 90 gold', do: { m: 'The sky flickers. Better not to think about it.', gold: 90 } }] },
    { n: 'The Scarecrow Without a Field', x: 'There is no field for miles. It wears a good coat, and it is facing you. It was facing the other way before.', s: 'scarecrow', o: [
      { t: 'Search the coat', d: 'Slowly', do: { p: [0.6, { m: 'In the lining is a letter with a bishop’s seal.', clue: 1, gold: 35 }, { m: 'The sleeves close around you.', bad: 1, fight: 'stitch', bonus: 70 }] } },
      { t: 'Swap clothes with it', d: 'For 5 duels you begin with 5 more life. It is a really good coat', f: 5, do: { m: 'It looks happier now. That is not a comforting thought.', bless: { n: 'The Good Coat', x: '+5 life.', left: 5, do: { life: 5 } } } },
      { t: 'Turn it around', d: 'It points at something', do: { m: 'You follow the straw finger and mark what you see.', reveal: 3, xp: 10 } }] },
    start_('The Voldaren Invitation', 'Red wax, gold edges, your name in perfect handwriting: a ball at the manor.', 'throne', [
      ['Everybody wears a mask. You are the only one who is breathing.', 0.8, { m: 'You dance with a countess. She steps on your feet and gives you 70 gold for a new pair of boots.', gold: 70 }, { m: 'You cough. The music stops. You leave through a window and lose 50 gold.', bad: 1, gold: -50 }, 'Go to the ball'],
      ['Dinner is served. There are no plates, only guests.', 0.65, { m: 'You talk so much that nobody gets around to eating you. In the smoking room you overhear a confession.', clue: 1, xp: 25 }, { m: 'Your neighbor ties on a napkin.', bad: 1, fight: 'voldaren', bonus: 70 }, 'Stay for dinner'],
      ['Midnight. The host shows you a private collection and locks the door behind you. By mistake, surely.', 0.55, { m: 'You leave with a card and all of your blood.', pick: [0, 0, 4, 1.5] }, { m: '“Oh dear,” says the host. “The key.”', bad: 1, fight: 'markov', rare: 1 }, 'Admire the collection']], '')
  ],
  // ---------- New Phyrexia: bargains with the oil ----------
  phyrexia: [
    { n: 'The Compleation Booth', x: 'A narrow cabin of porcelain with a slot for your arm. “Try perfection. No obligation.”', s: 'tank', o: [
      { t: 'Put your arm in', d: 'You gain two heart shards. You also get 2 poison counters', do: { m: 'It is stronger now. Sometimes it moves before you do.', life: 2, oil: 2 } },
      { t: 'Only a fingertip', d: '1 poison counter. For 4 duels enemies begin with 2 poison counters', do: { m: 'Your fingertip drips. Theirs will, too.', oil: 1, bless: { n: 'Infectious Fingertip', x: 'Enemies begin with 2 poison counters.', left: 4, do: { venom: 2 } } } },
      { t: 'Kick the door in', d: 'Someone is on duty in there', do: { fight: 'gitaxian', bonus: 80, xp: 15 } }] },
    { n: 'The Vulshok War Forge', x: 'It is the last forge that burns without Phyrexian oil. The smith does not look up. “Three bad ones make a good one. Throw them in.”', s: 'forge', o: MELT('Sparks up to the ceiling, three blows of the hammer, done.') },
    { n: 'The Sleeping Golem', x: 'A golem from the time when this place was still called Mirrodin. Moss grows on it. Its chest is still warm.', s: 'golem', o: [
      { t: 'Wake it', d: '15 food as fuel. For 3 duels a 3/3 Golem begins at your side', f: 15, do: { m: 'It gets up, looks at the sky, does not recognize it, and stays with you.', bless: { n: 'Old Mirran Golem', x: 'A 3/3 Golem begins at your side.', left: 3, do: { tok: TK.golem } } } },
      { t: 'Ask for its memories', d: 'It takes a few hours', w: 0.15, do: { m: 'It shows you a world of brass and light. You understand better what you are fighting for.', xp: 45 } },
      { t: 'Take the core', d: '110 gold. It will not wake up again', do: { m: 'The light goes out. You do not count the money right away.', gold: 110, rep: -1 } }] },
    { n: 'The Choir of Norn', x: 'Forty mouths, one voice. The song is so beautiful that your teeth hurt.', s: 'altar', o: [
      { t: 'Listen to the end', d: 'It explains a lot. Some of it stays', do: { p: [0.55, { m: 'You hear the one wrong note, and from then on you hear nothing else. You see through their whole order.', xp: 55 }, { m: 'You catch yourself humming along. 1 poison counter.', bad: 1, xp: 25, oil: 1 }] } },
      { t: 'Sing loudly and wrong', d: 'Two of the singers want to correct you. You win a rare card', do: { fight: ['acolyte', 'acolyte'], rare: 1, bonus: 80 } },
      { t: 'Plug your ears and steal the sheet music', d: 'The resistance pays for it', do: { m: '70 gold, and Koth laughs for the first time in weeks.', gold: 70, rep: 1 } }] },
    { n: 'The Halo Smugglers', x: 'A raft of old armor on a river of light. “We sell it by the glass. Not to angels, and not on credit.”', s: 'boat', o: [
      { t: 'Drink a full glass', d: '45 gold. Washes out 4 poison counters', g: 45, do: { m: 'You hiccup light.', oil: -4 } },
      { t: 'Rub it on your armor', d: '60 gold. For 4 duels you begin with 8 more life', g: 60, do: { m: 'You shine a bit. It is not subtle, but it helps.', bless: { n: 'Halo Shine', x: '+8 life.', left: 4, do: { life: 8 } } } },
      { t: 'Come along for a stretch', d: 'The river goes to places that no road goes to', do: { m: 'You travel in silence and mark what glides past.', jump: 1, reveal: 3 } }] },
    { n: 'The Incubator', x: 'A pod with a window. Something inside presses its face against the glass, and it has not yet decided on a face.', s: 'nest', o: [
      { t: 'Raise it yourself', d: '20 food and 1 poison counter. A Phyrexian Mite stays with you for the whole journey', f: 20, do: { m: 'It bites you once. After that you are friends.', gift: 'p_mite', oil: 1 } },
      { t: 'Turn off the heat', d: 'Mercy, more or less', do: { m: 'It gets quiet. You take the valve with you, worth 60 gold.', gold: 60, xp: 15 } },
      { t: 'Turn the heat up', d: 'What comes out begins with 8 more life, and it guards something good', do: { fight: 'army', life0: 8, rare: 1, bonus: 100 } }] },
    start_('The Mycosynth Maze', 'White pillars have grown through the floor, and paths have grown through the pillars.', 'mycosynth', [
      ['Your own footprints come toward you.', 0.8, { m: 'You mark the way with scratches and find an abandoned camp with 50 gold.', gold: 50 }, { m: 'You breathe in spores and turn back. 1 poison counter.', bad: 1, oil: 1 }, 'Go in'],
      ['Here the pillars are breathing. Slowly, and in the same rhythm as you.', 0.7, { m: 'You hold your breath, and so does the maze. You learn how it thinks.', xp: 40 }, { m: 'One of the pillars was not a pillar.', bad: 1, fight: 'army', bonus: 60 }, 'Deeper'],
      ['In the middle stands a tree made of metal, and it is real, and it is alive.', 0.6, { m: 'You take only what has already fallen down.', pick: [0, 0, 4, 1.5], oil: -2 }, { m: 'The spores have found you. 2 poison counters.', bad: 1, oil: 2 }, 'Go to the tree']], ''),
    { n: 'A Letter from Urabrask', x: 'A furnace worker presses a hot sheet of metal into your hand and looks the other way. “The great work has a flaw. You are the flaw. Good.”', s: 'forge', o: [
      { t: 'Ask for the weak spot', d: 'In your next duel against a leader, the enemy begins with 14 less life', do: { m: 'You learn it by heart. Then the letter melts.', bless: { n: 'Urabrask’s Letter', x: 'The next leader begins with 14 less life.', left: 1, do: { foe: 14, if: 'boss' } } } },
      { t: 'Ask for fire', d: 'For 4 duels a 2/2 Rebel begins at your side', need: { c: 'R' }, do: { m: 'He whistles, and someone comes out of the smoke.', bless: { n: 'Furnace Rebel', x: 'A 2/2 Rebel begins at your side.', left: 4, do: { tok: TK.rebel } } } },
      { t: 'Betray him', d: '150 gold from the Orthodoxy. The resistance will hear about it', do: { m: 'You are paid at once. They are very correct.', gold: 150, rep: -3 } }] }
  ]
};
