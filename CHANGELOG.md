# Versions

What players get with each version, newest first. The number on the start page and in the menu comes from `src/VERSION`.

## How versions are counted

- The number is `major.minor`, for example `24.3`. Together with the date it is the only line in `src/VERSION`.
- **Every push or merge into `main` that changes the game raises the minor number by one**: anything in `src/`, `server/` or `decks/`. Only documents, tests or tools: no new number.
- **The major number** goes up (and the minor number back to 0) only when the repository owner says so.
- Whoever brings the change into `main` raises the number, right before the push, starting from the number that is in `main` at that moment. If someone else was faster, take the next free number. For a pull request that is the person who merges it, so don't touch `src/VERSION` in a pull request or in `card-learning`.
- Steps: write the new number and today's date into `src/VERSION`, add an entry here, run `node tools/build.mjs`, commit everything together. The commit title starts with `Version 24.1: `.
- `tests/sc-version.js` fails if the newest entry here is not the version in `src/VERSION`.
- The name `V23` in older documents and the folder `reference/commander-v23` stay as they are: they mean the state in which that work began.

## 24.89 (2027-01-02)

- Online, everyone chooses their opening hand at the same time. The panel says who is still choosing, and the game starts when the last player has kept.
- Online, a forced sacrifice no longer has the button "Prevented". It is there only while operator mode is on.
- The host can hand the operator role to another player and take it back, or name sub-operators ("Team" in the operator panel). Sub-operators can do everything except naming operators and removing players, and they can switch the mode on themselves.
- "Take my seat back" works at once, also while the computer plays for everyone.

## 24.88 (2027-01-02)

- Spells and creatures that counter abilities work: Stifle, Disallow, Tale's End, Tishana's Tidebinder, Nimble Obstructionist and others. If you could counter an opponent's ability and pay for it, the game asks you.
- Counterspells for "a spell that targets you or your permanents" check what the spell targets: Turn Aside, Siren Stormtamer, Hindering Light and others. Kira and the Glasskites counter the first spell or ability each turn.
- Reality Shift: the controller of the exiled creature manifests, no longer the player who cast it.

## 24.87 (2027-01-02)

- "Three mana of any one color" is one color now, and a bounce land gives one mana of each of its colors: Gilded Lotus no longer pays for three colors at once. If mana is left over or you tap by hand, you name the color.
- Signets and lands like them cost their {1}. If you tap one by mistake and take it back, you get that mana back.
- 61 more cards run by themselves, most of them with mana for certain spells or abilities only: Plaza of Heroes, Galazeth Prismari, Resonating Lute, Leyline Immersion and others. Powerstones and Vibranium make mana.

## 24.86 (2027-01-02)

- More than 70 more cards run by themselves, most of them copies: Body Double, Mockingbird, Vesuva, The Mimeoplasm, Lazav, Scion of the Ur-Dragon, Blade of Shared Souls, True Polymorph and others. What a permanent copies is chosen while it enters, so it has the counters and the enter abilities of the copy.
- Copies end when they should: at the end of the turn, before your next turn or when an Equipment moves on.
- Tamiyo, Compleated Sage enters with two fewer loyalty counters if you paid life for it.

## 24.85 (2027-01-02)

- More than 130 more cards run by themselves. They prevent damage and do something with it (Comeuppance, Inkshield, New Way Forward, Hostility), let you pay any amount of energy (Galvanic Discharge, Harnessed Lightning, Aetherworks Marvel) or roll dice (Ancient Brass Dragon, Clown Car). Ivory Mask and True Believer give you shroud.
- Power of Persuasion on a 20 gives control only until the end of your next turn.
- A creature with Vulshok Gauntlets or Leaden Fists stays tapped.

## 24.84 (2027-01-02)

- More than 160 more cards that search libraries run by themselves: Gifts Ungiven, Intuition, Protean Hulk, Bribery, Praetor's Grasp, Emergent Ultimatum, Stonehewer Giant, Jester's Cap and others. They find several cards at once, look in graveyard and hand too, search another player's library or let an opponent split what was found.
- Only the player who searches sees the library, and a card that isn't revealed isn't named in the log.

## 24.83 (2027-01-02)

- More than 70 more cards run by themselves, most of them let you play cards from exile: Prosper, Tome-Bound, Chandra, Torch of Defiance, Laelia, the Blade Reforged, Etali, Primal Conqueror, Faldorn, Dread Wolf Herald, Robber of the Rich, Furious Rise and others. They know how long and under which condition the card may be played.
- Computer players no longer draw such a card, they have to play it in time like you.
- Online, a card in exile can only be played when something allows it.

## 24.82 (2027-01-02)

- Almost 150 more cards run by themselves, most of them copy spells: Double Vision, Thousand-Year Storm, Hive Mind, Krark, the Thumbless, Mirrorwing Dragon, Silverquill, the Disputant, Fork, Narset's Reversal and others. Whoever makes a copy may choose new targets.
- Casualty, conspire, replicate and demonstrate work when another card gives them to your spells.
- More cards let you play from the top of your library, also once each turn, with flash or for an extra cost: The Fourth Doctor, Elsha of the Infinite, Falco Spara, Experimental Frenzy.
- Avacyn, Angel of Hope, Privileged Position, Sigarda, Font of Blessings, Dawnglade Regent and The Walls of Ba Sing Se protect all your other permanents, not only creatures.

## 24.81 (2027-01-02)

- 110 more cards run by themselves. Role tokens attach to their creature and replace each other (Monstrous Rage, Ellivere of the Wild Court, Asinine Antics and others).
- Permanents that become something else, for a turn or for good: Figure of Destiny, Ascendant Spirit, Frodo, Sauron's Bane, Chimeric Mass, Ebony Fly, Restless Vinestalk.
- Curses follow the enchanted player: Curse of Vengeance, Maddening Hex, Cruel Reality, Curse of Surveillance and more.

## 24.80 (2027-01-01)

- Almost 200 more Auras, Equipment and a few lands run by themselves, among them Sunforger, Blazing Torch, Grafted Wargear, Assault Suit, Kaldra Compleat, Sword of War and Peace, Commander's Plate, Paradise Mantle, the five Ordeals and the creature lands Den of the Bugbear, Cave of the Frost Dragon, Hall of Storm Giants and Lair of the Hydra.
- Equipment and Auras can be unattached, sacrificed or tapped as the price of an ability they give, and they notice when they come off a creature.
- A creature that can't be sacrificed (Assault Suit) can't be chosen when you have to sacrifice one.

## 24.79 (2027-01-01)

- Almost 200 more cards run by themselves, most of them about attacking and blocking, among them Doran, High Alert, Assault Formation, Ensnaring Bridge, Archangel of Tithes, Crashing Boars, Goblin Goon, Medomai and Predatory Impetus.
- Effects such as "can't attack or block unless …", "attacks this turn if able" and "can't be blocked except by two or more creatures" are checked by the game, costs to attack or block are paid.
- Oppressive Rays, Skyseer's Chariot and Anointed Peacekeeper make abilities cost more, as they say.
- Dauthi Voidwalker and Soltari Guerrillas have shadow again.

## 24.78 (2027-01-01)

- 83 more cards run by themselves, among them Resourceful Defense, Vampire Hexmage, Hex Parasite, Denry Klin, Sarulf, The Thing, Goldberry, Black Panther, Yuna, Tidus, Daghatar and Skyship Plunderer.
- Counters can be moved, removed, doubled and given to another permanent. You choose which kind and how many.
- For madness and miracle with {X} you choose X yourself.
- Loyalty counters count as counters when a planeswalker leaves the battlefield, and the slumber counters of Arixmethes can be removed or moved by other cards.

## 24.77 (2027-01-01)

- 214 more cards run by themselves, among them Prossh, Marath, Raggadragga, Engineered Explosives, Embermouth Sentinel, Skizzik, Urza's Rage, Molten Collapse, Witch's Oven and the five Volvers and Battlemages.
- The game remembers how a spell was cast: which of two kickers was paid, how much mana and which colors were spent, and whether it was cast for prowl, freerunning, web-slinging, spectacle, surge or madness.
- Sneak: while blockers are declared, you can return an unblocked attacker to your hand and cast the card for its sneak cost, also from the command zone. A creature enters attacking.
- A spell cast for free or for another cost can be kicked, and the kicker has to be paid (Omniscience).

## 24.76 (2027-01-01)

- 137 more cards run by themselves, among them Chatterfang, Jinnie Fay, Peregrin Took, Xorn, Pariah, Palisade Giant, Bruvac the Grandiloquent, Tainted Remedy, Bloodletter of Aclazotz, Abundance, Underrealm Lich, Obosh, Kruphix and Soul-Scar Mage.
- "Instead" effects are carried out: other or additional tokens, damage that goes to something else, something else instead of a draw, and changes to life, mill and unspent mana. If several apply, the affected player chooses the order.
- Planeswalkers enter with twice the loyalty under Doubling Season, and battles with twice the defense. Vorinclex, Doc Samson and Pir also change the counters for a loyalty ability.

## 24.75 (2027-01-01)

- 152 more cards run by themselves, among them Brain Maggot, Kitesail Freebooter, Vendilion Clique, Elite Spellbinder, Raffine, Fable of the Mirror-Breaker, Hypnotic Specter, Loxodon Smiter, Obstinate Baloth, Dark Deal, Tamiyo, Collector of Tales and The Valeyard.
- When a card lets you look at an opponent's hand, you see the hand and choose the card. Nobody else sees a hand that only you may look at.
- Connive, learn and villainous choices are carried out, and cards that an opponent makes you discard can react to it.
- Tamiyo, Collector of Tales also protects you from Duress and Thoughtseize.

## 24.74 (2027-01-01)

- 138 more cards run by themselves, among them Uro, Kroxa, Phlage, Polukranos, Chainer, Lier, Daretti, Breach the Multiverse, Eerie Ultimatum, Dredge the Mire, Scrap Mastery, Augusta, Tariel and Endurance.
- Escape: you choose the cards to exile, and "unless it escaped" and "escapes with counters" count.
- You choose the cards that come back from graveyards, and what a returning Aura or Equipment is attached to. An Aura that can't be attached stays in the graveyard.

## 24.73 (2027-01-01)

- Computer players no longer crash when two cards could cast each other for free, for example two Mizzix's Masteries (an error of 24.72).

## 24.72 (2027-01-01)

- 116 more cards run by themselves, among them Mizzix's Mastery, Invoke Calamity, Omnispell Adept, Narset Transcendent, Yidris, Maelstrom Nexus, The First Sliver, Zhulodok, Rashmi, River Song's Diary, Dauthi Voidwalker, Beseech the Mirror and Fires of Invention.
- Cascade, discover, rebound, hideaway, ripple, cipher and paradigm ask you whether you want to cast the card.
- A spell cast without paying its mana cost still costs what comes on top: "as an additional cost, sacrifice a creature", the commander tax, and the extra mana for Thalia or Sphere of Resistance. Omniscience and similar cards skipped the additional costs until now.

## 24.71 (2027-01-01)

- 99 more cards run by themselves, among them Edgar Markov, Inalla, Arahbo, Sidar Jabari, Esix, Clone Legion, both Ghireds, Brenard, Myrkul, Satya, Osgir, Saheeli Rai, Ocelot Pride, Progenitor Mimic and Kambal.
- Eminence: abilities of a commander that work from the command zone.
- Embalm and eternalize use the stack, ask for every cost and make the right Zombie token. Computer players use them too.
- Spells that may be cast "only during combat" can no longer be cast at another time.
- A card that you exile from a graveyard by clicking it belongs to the permanent that exiled it, for example for Hazel's Brewmaster.

## 24.70 (2027-01-01)

- 102 more cards run by themselves, among them Maskwood Nexus, Arcane Adaptation, Xenograft, Ashaya, Opalescence, Starfield of Nyx, Enchanted Evening, Prismatic Omen, Olivia Voldaren, Captivating Vampire, Chainer, Phantasmal Image, Copy Artifact, Ygra, Kudo and Guide of Souls.
- Cards can have further types, colors or another base size: while a permanent is there, for a turn, for good, or when they come back from the graveyard. Cards in your hand, library and graveyard count too where the text says so.
- Equipment can give ward.
- An equip ability that works only once each turn can no longer be used twice.
- Abilities that a permanent gives only under a condition ("during your turn") are there only then.

## 24.69 (2027-01-01)

- 73 more cards run by themselves, among them Ixidron, Yedora, Zimone Mystery Unraveler, Kaust, Yarus, Kozilek the Broken Reality, Ghastly Conscription, Jeskai Infiltrator, Willbender, Ruthless Ripper and Deathmist Raptor.
- Cards can be turned face down again, and effects can put cards onto the battlefield face down, also as artifact creatures or lands.
- Turning a card face up happens at once: nobody can respond, and it also works under split second.
- Morph by revealing a card, and mana that may only be spent on face-down cards.
- Some cards let you look at face-down cards of the others. Only you see them then.
- "Skips the next untap step" works.

## 24.68 (2027-01-01)

- 101 more cards run by themselves, among them Caged Sun, Gauntlet of Power, Iona, Oona, Crosis, Rith, Voice of All, Giver of Runes, Brave the Elements, Nyx Lotus, Dark Depths, Darksteel Reactor, Endrek Sahr, Yisan and Sudden Spoiling.
- "As this enters, choose a color" now works in every rule of the card: bonuses, mana, protection, triggers.
- Cards that wait for a state ("When it has no ice counters on it, …") notice it by themselves.
- Protection gained in response now saves a creature from a computer player's spell, too.
- A Clone can copy creatures with protection from blue or from everything: it doesn't target.

## 24.67 (2026-12-31)

- Computer players think for a shorter time on crowded tables: at most about 0.5 instead of 0.8 seconds per decision. On small tables nothing changes, and in 60 comparison games they won as often as before.

## 24.66 (2026-12-31)

- 80 more cards run by themselves, among them Mimic Vat, Duplicant, Myr Welder, Parallax Wave, Helvault, Hedonist's Trove, Lobelia, Rogue Class, Palace Jailer, Tragic Arrogance, Duneblast, Expressive Iteration and Vial Smasher the Fierce.
- A permanent remembers which cards it exiled: it can return them, let you play them, copy them or use their abilities. When it leaves and comes back it starts empty.
- Cards exiled face down stay hidden: only the player who may look at them sees them, and some nobody sees (Bomat Courier).
- "Choose which one stays" and "one into your hand, one on the bottom" ask you card by card.

## 24.65 (2026-12-31)

- 93 more cards run by themselves, among them Oath of Druids, True-Name Nemesis, Saskia the Unyielding, Stuffy Doll, The Rack, Black Vise, Unexpectedly Absent, Rhythm of the Wild, Mass Polymorph and The Tenth Doctor.
- Join forces: every player says how much mana to pay. Demonstrate: you decide whether to copy the spell and which opponent copies it too.
- Cards that say "as this enters, choose a player" ask you, also when a Clone enters as such a card. A Clone now chooses a color, too (Quirion Elves).
- Suspend with X, time travel, and spells that exile themselves with time counters work.
- Computer players draw cards themselves with "target player draws" (Ancestral Recall) instead of giving them to an opponent.

## 24.64 (2026-12-31)

- 131 more cards run by themselves, most of them with an ability at the beginning of a step, among them Aether Vial, Agent of Treachery, Greasefang, Okiba Boss, Legion Warboss, Demonic Pact, Mechanized Production, Wilhelt, the Rotcleaver and Ruhan of the Fomori.
- Kinship works: you look at the top card of your library and decide whether to reveal it. The others don't see it before that.
- Zombies with decayed can't block and are sacrificed after their attack; Shapeshifter tokens have changeling, Phyrexian Beasts toxic 1, Otters prowess.
- Fixed: effects that give your team +X/+0 raised the toughness as well when a person played them (Pyretic Charge, Qala, Rabble-Rouser).

## 24.63 (2026-12-31)

- 108 more cards run by themselves, among them Arc Trail, Cone of Flame, Savage Swipe, Hunt the Weak, Adeline, Resplendent Cathar, Alesha, Who Smiles at Death, Hydroid Krasis, Genesis Hydra, Zaxara, the Exemplary, Finale of Revelation, Ob Nixilis Reignited and Wound Reflection.
- "Another target" is enforced: a spell such as Arc Trail or Bond of Passion can't hit the same creature or player twice.
- When a spell lets one of your creatures fight, you choose that creature yourself.
- Gifts work: promise an opponent a card or a token while casting, and the spell does more (Into the Flood Maw, Dawn's Truce, Starforged Sword).

## 24.62 (2026-12-31)

- 96 more cards run by themselves, for example Muldrotha, Kess, Karador, Yawgmoth's Will, Danitha, Haakon, Diluvian Primordial, Toshiro Umezawa, Anafenza and Thought-Knot Seer.
- **Casting from the graveyard**: permissions like "once during each of your turns", mayhem, "beam me up" and cards that may be cast from a graveyard right away.
- "Target opponent reveals their hand, you choose a card": you choose it yourself now (Duress, Appetite for Brains, Thought-Knot Seer).
- "You may pay {X}" and a spell with X cast from the graveyard ask for X. Before, flashback with X (Devil's Play) always had X = 0.
- Fixed: Mysterio's Mirage, Gilt-Blade Prowler, Ragged Recluse and Recalibrate looked at the wrong condition instead of a discarded card. Harnesser of Storms triggers for noncreature spells. "Whenever a creature dealt damage by this creature dies" also works when both die.
- Fixed: one Treasure could still pay twice for a cost inside a trigger or an additional cost. Rest in Peace exiles itself and what leaves together with it.

## 24.61 (2026-12-31)

- 98 more cards run by themselves, for example Screaming Nemesis, Saw in Half, Sylvan Primordial, Desertion, Hinder, Spelljack, Coalition Relic, Deadly Brew, The Elderspell and Kalitas, Bloodchief of Ghet.
- **"This way"** is understood: excess damage, what was destroyed, sacrificed, discarded or countered, removed counters, and cards put into your hand.
- Online, closing a library search without taking a card works: the library is shuffled.
- Fixed: a countered adventure went to exile and its creature could still be cast. A spell with buyback or rebound that lost its target came back.
- Fixed: a creature cast from suspend had no haste.
- Fixed: "can't be regenerated this turn" was ignored when the creature died from damage.

## 24.60 (2026-12-31)

- 81 more cards run by themselves, for example Scapeshift, God-Eternal Bontu, Grim Hireling, Nyssa of Traken, Krav, Cavalier of Flame, March of Otherworldly Light and Taigam.
- **"Sacrifice X creatures", "discard any number of cards", "tap X untapped artifacts"** and the like work: you choose how many and which ones.
- "You may exile any number of white cards from your hand. This spell costs {2} less for each" works the same way.
- Fixed: one Treasure could pay for an ability with its mana and be sacrificed for the same cost.

## 24.59 (2026-12-31)

- 89 more cards run by themselves, for example Boomerang Basics, Fading Hope, Academy Rector, Greenwarden of Murasa, Champion of Wits, Wasteland Strangler and Crypt Lurker.
- Effects that look at what the target was ("If it was tapped, …", "If its mana value was 3 or less, …") are answered before the target leaves or changes.
- "Sacrifice an artifact or discard a card" and "put a card an opponent owns from exile into that player's graveyard" work as costs. You choose what to pay with.
- Fixed: Silumgar Sorcerer countered the spell without asking for the creature, or whether you want to.

## 24.58 (2026-12-31)

- 76 more cards run by themselves, for example Ancient Bronze Dragon, The Balrog of Moria, High Perfect Morcant, Silumgar's Scorn, Draconic Roar and Maddening Cacophony.
- **Blight, collect evidence, forage and teamwork** work as costs. You choose the creature, the cards or the Food yourself.
- Optional additional costs ("you may behold a Dragon", "you may sacrifice an artifact") are offered when you cast the spell, and "instead" effects and "choose both instead" follow them.
- "When you do, …" is a trigger of its own: you choose its targets only after the first part has happened.
- Szarel, Genesis Shepherd, Wurmskin Forger and Ancient Bronze Dragon can put their counters on anybody's creatures, as their texts say.

## 24.57 (2026-12-31)

- 83 more cards run by themselves, most of them with target cards in graveyards, for example Deathrite Shaman, The Scarab God, Klothys, Lion Sash and Loaming Shaman.
- You can choose several cards from graveyards at once. The game checks the number, "from a single graveyard" and limits such as "total mana value 3 or less".
- "If it was a creature card, …", "Otherwise, …" and "for each creature card exiled this way" look at the cards that were really exiled.
- "Up to one target card from a graveyard" may be left out, and the rest of the ability still happens (for example Immersturm Predator).
- Spells and abilities that need a target card in a graveyard can't be used without one, and nothing is paid. Before, Shadowfeed or Cemetery Reaper gave their bonus anyway.
- Fixed: a copy of a token (populate, Rootborn Defenses) could stop the game with an error since version 24.54.

## 24.56 (2026-12-31)

- 87 more cards run by themselves, most of them spells and abilities with several targets, for example Fireball, Verdurous Gearhulk, Candelabra of Tawnos and Cauldron of Souls.
- **Strive** and "costs more for each target beyond the first" work: you choose how many extra targets you pay for, then the targets.
- Effects that go on with "those creatures" or "each of them" now reach all of the targets, not only the last one.
- "Any number of target players" can be chosen, for example for Hunters' Feast and Court of Cunning.
- Polymorphous Rush and Cytoshape turn creatures into a copy of another one until end of turn.
- 18 cards that spread counters or hit several targets treated only one of them (for example Armament Corps and Abzan Charm). They now treat all.
- When one of several targets of a computer's spell became illegal, the whole spell did nothing. Now only that target is left out.

## 24.55 (2026-12-31)

- 53 more cards run by themselves, among them Meditate, Humble, Merfolk Trickster, Oona's Prowler, Excavation, Tidal Control, Chronatog, Tifa Lockhart, Mistform Ultimus and Chromium, the Mutable.
- "Any player may activate this ability" works: click the opponent's card, and the button for the ability is in its menu.
- Creatures can lose single abilities or all of them until end of turn.
- Skipping a turn works, also several times and for extra turns.
- Xantcha's controller loses the 2 life, whoever activates the ability.

## 24.54 (2026-12-31)

- 52 more cards run by themselves, among them Mana Flare, Heartbeat of Spring, Forbidden Orchard, Manabarbs, Contamination, Virtue of Strength, Forsaken Monument, Extraplanar Lens, Overgrowth, Vorinclex, Voice of Hunger and Treasure Nabber.
- Additional mana comes in the right amount and color, for the right players, and also when a land such as Nykthos has a cost for its mana ability.
- Cards see when a land or an artifact is tapped for mana. Such a tap can't be taken back in the same turn.
- "Target opponent creates a token" asks for the opponent. A computer keeps the token of "target player creates …" for itself.

## 24.53 (2026-12-30)

- 66 more cards run by themselves, among them Chain of Vapor, Chain Lightning, Memory Plunder, Sevinne's Reclamation, Anger of the Gods, Whip of Erebos, Faith's Fetters, Paralyze, Dance of the Dead and Samurai of the Pale Curtain.
- "If it would die this turn, exile it instead" works for sweepers, for single sources and as a rule for the whole turn.
- Arrest and similar Auras also stop mana abilities, crewing and loyalty abilities, just as their text says.
- Mana that may be spent only on certain spells or abilities keeps that limit when some of it is left over.

## 24.52 (2026-12-30)

- About 85 more cards run by themselves, among them Tarmogoyf, Death's Shadow, Jace, the Mind Sculptor, Nissa, Who Shakes the World, Wrenn and Seven, Veil of Summer, Meddling Mage, Pithing Needle, Cabal Therapy, Necromancy and Winds of Abandon.
- "Choose a card name" works: type the name into a search box. The suggestions show only cards everybody can see.
- Creatures whose size counts something have the right size.
- Banefire, Demonfire and Exquisite Firecraft can't be countered only when their condition is met.
- "Spells you control can't be countered this turn" and hexproof from single colors for a player work.

## 24.51 (2026-12-30)

- 77 more cards run by themselves, among them Mox Diamond, Sylvan Library, Scroll Rack, Bolas's Citadel, Isochron Scepter, Rings of Brighthearth, Lotus Vale, Deadeye Navigator, Ugin, the Spirit Dragon, Wrenn and Six and Ghalta, Stampede Tyrant.
- Soulbond works: when the creature or another one enters, you are asked whom to pair it with.
- Strionic Resonator, Lithoform Engine and the like copy abilities with new targets, and cards see when a player activates an ability (Harsh Mentor, Burning-Tree Shaman).
- "Discard up to two cards, then draw that many" asks once for the cards.
- An ability that another card gives has its own button, even when it costs the same as one of the permanent's own abilities. Until now both happened at once.
- "One or more colors" no longer includes colorless permanents (Ugin, Eye of the Storms, Devourer of Destiny).

## 24.50 (2026-12-30)

- About 240 more cards run by themselves, among them Sunfall, Secret Plans, Cryptic Coat, Thieving Amalgam, Hooded Hydra, Scroll of Fate, Planar Outburst, Shattering Spree and Avatar Kyoshi, Earthbender.
- New mechanics: manifest, manifest dread and cloak, incubate, earthbend, encore, replicate, awaken, champion and Backgrounds.
- A face-down card stays hidden from everyone except its controller, and it is shown when it leaves the battlefield.
- Morph costs other than mana work, for example paying life or returning two Islands to your hand.
- Lands that became creatures can be chosen for Cloudshift, Ephemerate and the like.
- Dai Li Indoctrination and Solve for Disappointment take only permanent cards, no instants or sorceries.
- Creatures with banding ask you again, because the game doesn't handle banding in combat.

## 24.49 (2026-12-30)

- About 95 more cards run by themselves, among them Yuriko, the Tiger's Shadow, Arwen, Weaver of Hope, Lord Windgrace, Frost Titan, Dark Confidant, Twilight Prophet, Bonehoard Dracosaur, Seasoned Pyromancer, Chandra Nalaar and Gideon, Ally of Zendikar.
- Commander ninjutsu works, from the hand and from the command zone, without commander tax.
- "If a land card was milled this way" and the like are checked: Old Rutstein, Deathgorge Scavenger and Lord Windgrace no longer do everything at once.
- "Exile each opponent's graveyard" leaves your own graveyard alone.
- Legendary sorceries need a legendary creature or planeswalker, also when cascade casts them.
- Prevented damage no longer takes loyalty from a planeswalker, and a planeswalker that is a creature is damaged as well. "Prevent the next damage to this creature" works for your own cards (Revered Elder, Trained Pronghorn).
- Junk and Map tokens can be used only as a sorcery.

## 24.48 (2026-12-30)

- About 145 more cards run by themselves, among them the Zendikons, Ensoul Artifact, Tezzeret the Seeker, Tezzeret, Agent of Bolas, Liliana, the Last Hope, Liliana Vess, Vraska, Golgari Queen and Phage the Untouchable.
- Auras and Equipment can turn a land or artifact into a creature and change types, colors, base power and toughness.
- "Equip Knight {1}", "Equip commander {3}" and Job select work.
- "You may draw a card. If you do, discard a card" is one question. Without the draw there is no discard any more.
- "Do A. Then if …, do B" checks the condition after A. Thing in the Ice transforms with the right spell.
- "That player loses the game" works, and Platinum Angel protects from it.

## 24.47 (2026-12-30)

- Snow mana works: {S} is paid only with mana from snow permanents, whatever its color. Icehide Golem, Arcum's Astrolabe, Boreal Centaur and about 30 others had a wrong cost before. Faceless Haven runs by itself again.
- About 110 more cards run by themselves, among them The Ur-Dragon, Morophon, the Boundless, Goreclaw, Mizzix of the Izmagnus, Kadena, Zirda, Training Grounds, Cloud Key, Mystical Dispute and The Celestus.
- Boseiju, Otawara, Eiganjo, Takenuma and Sokenzan now cost less to channel for each legendary creature you control.
- "Cast this spell only if …" is checked, for example for Serra Avenger and Rakdos, Lord of Riots. Such cards can be countered again.
- A land that turns itself into a creature is tapped for its own cost only when no other land can pay.

## 24.46 (2026-12-30)

- About 105 more cards run by themselves, among them Raging Ravine, Hall of Storm Giants, the Genju, Nissa, Vital Force, Koth of the Hammer, Garruk, Veiled Butcher, Metallic Mimic, Roaming Throne, Lavinia of the Tenth and Norn's Annex.
- Lands, artifacts and enchantments that become creatures: until end of turn, until your next turn or for good, also with abilities of their own.
- Effects "until your next turn" last through the opponents' turns, also "detain".
- Ghostly Prison and Propaganda only ask for mana when you are attacked, not your planeswalkers.
- Creature removal can hit an animated land, and artifact removal an artifact land.
- "At the beginning of each combat" also counts in the opponents' turns.
- Sarkhan, the Dragonspeaker loses no loyalty to damage while he is a Dragon.

## 24.45 (2026-12-30)

- About 160 more cards run by themselves, among them Oko, Thief of Crowns, Teferi, Time Raveler, Teferi, Hero of Dominaria, Umezawa's Jitte, Curiosity, Hammer of Nazahn, Kor Outfitter, Terror of the Peaks, Kumena and Turn to Frog.
- Equipment that is attached by an effect: you pick the Equipment and the creature in one step.
- "Whenever you commit a crime" is recognized, and "whenever equipped creature deals damage" counts all combat damage of one step together.
- Spells that cost more, or life, because of their target ask for it when you choose the target.
- "Top or bottom of the library": the owner of the card chooses.
- Under Teferi, Time Raveler an opponent can't cast spells through cascade or suspend either.

## 24.44 (2026-12-30)

- About 118 more cards run by themselves, among them Glimpse of Nature, Galvanic Iteration, Magda, Finale of Devastation, Gilded Drake, Oko's Hospitality, Sanctum of All, Garruk, Curse Breaker, Jace, Cunning Castaway and Death Pits of Rath.
- Effects such as "whenever you cast a creature spell this turn" or "when you next cast an instant" stay until their time is over, even if their source is gone.
- Two permanents can change sides. You choose both, and only pairs that fit are accepted.
- "Search your library and/or graveyard": you choose where to look, and the library is only shuffled if you searched it.
- If a creature enters the battlefield attacking, you choose whom it attacks.
- Damage to "target opponent or planeswalker" can be aimed at a planeswalker on Ral, Storm Conduit, Fireblade Artist and four more cards.

## 24.43 (2026-12-30)

- 54 more cards run by themselves, among them Tymna, Winota, Selvala, Cavern of Souls, Jeweled Lotus, Chrome Mox, Guardian Project, Ad Nauseam, Tainted Pact, Torment of Hailfire, Oath of Teferi, The Chain Veil, One with the Multiverse, Song of the Dryads and Future Sight.
- Class cards gain their levels one after the other, and each ability counts only from its level on.
- "The first creature spell you cast each turn" and "the second spell" are counted for costs and flash.
- If a player plays with the top card of their library revealed, everybody sees it next to the library number.
- Vorinclex and Innkeeper's Talent also change counters that players get (poison, energy, experience).
- Counters you give a player by hand are always exactly one.
- Fixed: with a card for Phyrexian mana in hand, casting another spell could fail.

## 24.42 (2026-12-30)

- 77 more cards run by themselves, among them Opposition Agent, Aven Mindcensor, Leonin Arbiter, Stranglehold, Archivist of Oghma, Omniscience, Fist of Suns, Dream Halls, As Foretold, Leovold, Shadowspear, Glacial Chasm, Silent Arbiter and Forbid.
- Rules about searching a library count for every search. If one applies to you, the game leads you through the search instead of opening the library.
- Kicker, buyback, echo and cumulative upkeep can cost something other than mana. You choose what you sacrifice or discard.
- Cards that count their own counters when they die (Vexing Sphinx) look at the counters they had.

## 24.41 (2026-12-30)

- About 140 more cards run by themselves, many of them often played: Rhystic Study, Orcish Bowmasters, Notion Thief, Hullbreacher, Narset, Drannith Magistrate, Grafdigger's Cage, Mana Drain, the Pacts, Kenrith, Kinnan, Mox Opal, Show and Tell, Court of Ambition.
- "Start your engines!" and "Max speed" work, and each player's speed is shown next to the life total.
- Cards that react when one of your creatures becomes the target of a spell (Venerated Rotpriest, Gargos) also see your own spells.
- If the only target of a computer player's spell or ability is gone, all of it does nothing, not only the part with the target.
- Paying a tax or upkeep cost without enough mana is no longer accepted.

## 24.40 (2026-12-30)

- Effects that several players follow work by themselves, and every player decides for themselves: the "Tempt with …" cards, the "… Offering" cards, Field of Ruin, Boseiju, Who Endures, From the Ashes, Veteran Explorer, Twilight's Call, Curfew, Orzhov Advokist, Agitator Ant.
- "For each permanent destroyed this way, its controller …" counts what really left: Rampage of the Clans, March of Souls, Martyr's Cry, Terastodon.
- "Each opponent who can't …" works: Refurbished Familiar, Cruel Grimnarch, Skullslither Worm.
- Fixed: "each opponent creates a token" gave the token to you or to nobody: Slaughter Specialist, Pursued Whale, Haunted Angel, Tribute to Horobi.
- When an effect lets another person search for a basic land (Path to Exile, Field of Ruin), that person chooses the land.
- Emerge: creatures with the same name can be told apart when one has counters or something attached.

## 24.39 (2026-12-30)

- Emerge works: choose the creature to sacrifice, and the emerge cost drops by its mana value. Elder Deep-Fiend, Decimator of the Provinces, Wretched Gryff, Abundant Maw, Lashweed Lurker.
- More token copies are made for you: Feldon of the Third Path, God-Pharaoh's Gift, Hashaton, Anikthea, Séance, Nightmare Shepherd, Ratadrabik, Hate Mirage, Flamerush Rider, Cleaver Skaab, Mordor on the March.
- Fixed: copies keep all their exceptions, such as color and creature type: Croaking Counterpart, Applied Geometry, The Jolly Balloon Man, Ember Island Production, Littjara Mirrorlake.
- "Whenever you (an opponent) discard a creature / land / nonland card" works: Bone Miser, Waste Not, Surly Badgersaur, Green Goblin, Mary Read and Anne Bonny, Wharf Infiltrator.
- Fixed: with Recoil, Dinrova Horror and Compelling Deterrence the owner of the returned permanent discards.
- Fixed: online, a cost or a graveyard target that doesn't fit is no longer accepted.

## 24.38 (2026-12-30)

- Fixed: taxes and reductions count for alternative costs, too: evoke, dash, overload, flashback, madness, miracle, emerge, face-down and cards you may cast from exile without paying. Sphere of Resistance and Thalia tax them, Goblin Electromancer makes flashback cheaper, the commander tax comes on top.
- Fixed: a cost reduction covers {X} and the kicker as well, for example Blaze with Ruby Medallion.
- Fixed: many effects with "if …" at the end of the sentence ignored the condition: Triumph of Ferocity, High Score, Inga Rune-Eyes, Compelling Deterrence, Field of the Dead, Queen Marchesa.
- "… if you control …. Otherwise, …" is decided once: Gravelighter, Cosmos Elixir, HYDRA Troopers, Regal Sliver, Unholy Annex.
- Cards that look at "that player's" hand work by themselves: Lavaborn Muse, Asylum Visitor, Davriel, Ghirapur Orrery, Storm Seeker, Runeflare Trap.
- More amounts are counted for you: Fresh Meat, Caller of the Claw, Wolfcaller's Howl, Heed the Mists, Primalcrux, Volrath the Fallen.
- Fixed: Xyris and Leela no longer count the card an opponent draws for the turn. Gouged Zealot and Lord of Shatterskull Pass damage only the defending player's creatures.
- "For the first time each turn" can trigger an additional time, for example Aurelia, the Warleader with Isshin.

## 24.37 (2026-12-30)

- "That ability triggers an additional time" works: Yarok, Teysa Karlov, Isshin, Veyran, Drivnod, Delney, Elesh Norn, Mother of Machines, Katara, the Fearless and more. So do cards that stop triggers: Torpor Orb, Hushbringer, Tocatli Honor Guard.
- Additional combat phases work: Aggravated Assault, Karlach, Finest Hour, Genji Glove, Raiyuu, Lightning Runner, Éomer.
- Many cards that cost less under a condition do so by themselves: Khalni Hydra, the Avatars of Will, Woe, Might and Fury, Hollow One, Cavern-Hoard Dragon, Shadow of Mortality.
- Fixed: cost reductions also cover the commander tax.
- Fixed: "deals combat damage to a player or planeswalker" (or battle) counts for planeswalkers and battles: Psychic Frog, Dreadhorde Butcher, Hunter's Insight.
- Fixed: "you may mill" and "you may return" can be declined: Aviary Mechanic, Tazeem Raptor, World Shaper. Destructive Urge and Larceny hit the damaged player. Ghostly Flicker takes exactly two permanents.
- Fixed: riot asks once with Panharmonicon.

## 24.36 (2026-12-30)

- Dice work: the game rolls, reads the table and reacts to "whenever you roll". For example Ancient Copper Dragon, Ancient Gold Dragon, Contact Other Plane, Hoarding Ogre, Herald of Hadar, Valiant Endeavor and Pixie Guide.
- Several permanents can be flickered at once: Brago, Ghostly Flicker, Displace, Illusionist's Stratagem, Temporal Tribulation, Gandalf, Shadow's Foe.
- Fixed: a flickered card returns to its owner, unless the card says "under your control" (Cloudshift, Restoration Angel). "Target creature" no longer offers other permanents.
- More amounts are counted for you, for example opponents attacked this turn, mana spent, cards in that player's hand, card types in graveyards: Memory Deluge, Viseling, Stinging Study, Nighthawk Scavenger, Jirina Kudro, Emrakul's cost, Crystal, Inhuman Princess.
- Chandra's Ignition works, with the creature as the source. Lifelink now also counts in fights and similar damage.
- Fixed: "another target creature" and support never choose the card itself (Ezuri, Relief Captain, Gladehart Cavalry). Caldera Pyremaw gets its counter before it deals damage.

## 24.35 (2026-12-30)

- Cards that give others a triggered ability work: Slivers (Harmonic, Thorncaster, Opaline, Tempered Sliver), Backgrounds (Agent of the Iron Throne, Passionate Archaeologist, Popular Entertainer), Auras and Equipment (Snake Umbra, Livewire Lash), and spells like Supernatural Stamina, Feign Death or Undying Malice.
- Fixed: 22 cards gave swampwalk instead of the landwalk in their text, for example Master of the Pearl Trident, Burrowing and Ivy Dancer.
- Fixed: "Whenever this creature deals damage to an opponent" works for every damage, not only in combat: Thieving Magpie, Hypnotic Specter, Nicol Bolas, Looter il-Kor.
- Fixed: "that player discards, mills or sacrifices" after combat damage hits the damaged player: Akki Underminer, Greater Harvester, Shriekgeist, Demon of Loathing.
- Fixed: fear on Jhessian Zombies and Dust Elemental, shadow on Shadow Rift, shroud on Gigapede and Helix Pinnacle. Roalesk proliferates twice, Arcbound Slasher lets you choose for riot, Ruin Ghost works on lands.

## 24.34 (2026-12-30)

- Fixed: abilities like "target creature gains haste" (Boros Guildmage, Bant Battlemage) offered only your own creatures. You can choose any creature now; where the card says "you control", only yours.
- Fixed: costs like "Discard a creature card" took any card: Survival of the Fittest, Fauna Shaman, Seismic Assault, Tortured Existence and nine more.
- Fixed: Reflecting Pool, Naga Vitalist, Harvester Druid and similar cards add only what your lands could produce, not every color.
- "Half their life", "half their library" and "half their hand" are counted for each player: Peer into the Abyss, Traumatize, Pox Plague, Quietus Spike, Havoc Festival, Heartless Hidetsugu, Virtus the Veiled.
- "Add … instead" works: Urza's lands, River of Tears, Leafkin Druid, Ilysian Caryatid, Incubation Druid. With Thousand-Year Elixir or Tyvar, Jubilant Brawler new creatures can use {T} at once.
- Fixed: both abilities of Elvish Archivist work in the same turn, Klauth's Will offers both modes with a commander, Marionette Apprentice no longer sees its own death.

## 24.33 (2026-12-29)

- Fixed: an extra turn began in the middle of the current turn, and the rest of that turn was lost. It comes after the turn now, the newest first, and counts as a turn of its own. Time Warp, Time Stretch and Beacon of Tomorrows can give it to another player; Trouble in Pairs makes opponents skip it.
- "Whenever a creature attacks you", "attacks one of your opponents" and "attack a player" know who is attacked: Breena, Karazikar, Gahiji, Najeela, Revenge of Ravens, Marchesa's Decree, Combat Calligrapher, Mangara, Slumbering Dragon.
- Damage seen from the other side works: Edric, Teysa, Envoy of Ghosts, Niv-Mizzet, Visionary, Thor, Virtue of Courage, Kediss. So does "an opponent draws their second card": Faerie Mastermind, The Unagi of Kyoshi Island.
- Fixed: saddle, unearth, embalm and eternalize work only in your own main phase. The emblem of Teferi, Temporal Archmage lets you use planeswalkers at any time.
- Fixed: Kraum, Howling Moon, Mangara and Trouble in Pairs entered with a lore counter. Nexus of Fate is shuffled into the library.

## 24.32 (2026-12-29)

- Coin flips and clashes work with everything that reads their outcome: Krark's Thumb, Okaun and Zndrsplt, Goblin Archaeologist, Stitch in Time, Lash Out, Release the Ants, Sylvan Echoes. In a clash both players choose where their card goes.
- "Look at the top cards of a library" shows them to you alone and lets you order, bury or exile them: Portent, Natural Selection, Risen Reef, Delver of Secrets, Mishra's Bauble, Jace, the Mind Sculptor.
- Cards that come back from the graveyard by themselves: Vengevine, Dragon Breath and its cycle, Darklight Phoenix, Persistent Marshstalker.
- Fixed: on Entomber Exarch, Auntie's Sentence, Cerebral Confiscation, Poison the Waters and Splitting Headache you choose the discarded card, not your opponent. Goblin King helps every other Goblin.
- Fixed: transmute and the channel of Ghost-Lit Stalker work only in your own main phase.

## 24.31 (2026-12-29)

- Fixed: planeswalker abilities, equip, level up, outlast, scavenge, encore and station could be used at any time, also in the turn of an opponent. They work only in your own main phase with an empty stack now. Cards that allow more still do: Leonin Shikari, Forge Anew, The Wandering Emperor, Teferi, Master of Time.
- Fixed: a creature with reconfigure (Komainu Battle Armor, Lizard Blades, The Reality Chip) stayed a creature while attached and could even attack. It is only an Equipment then, and its cost also takes it off again.

## 24.30 (2026-12-29)

- Cards that exile the top of a library and let you play what lies there follow their text: whose library, how long, face down, with any mana, for free or for life. For example Ragavan, both Gontis, Fallen Shinobi, Thief of Sanity, Stolen Strategy, Nashi, Outrageous Robbery.
- "Cast any number of them right now without paying" works: Villainous Wealth, Collected Conjuring, Epic Experiment, Hazoret's Undying Fury.
- "Can't block …" and "can't be blocked by …" name exactly the creatures from the text: Champion of Lambholt, Delney, Sidar Kondo, Bower Passage, Dread Charge, Tower of Coireall.
- Fixed: Invisibility, the Scarabs, Blazing Torch, Canopy Cover and similar cards stopped their own creature from blocking.
- Fixed: "until the end of your next turn" lasted one turn too long when it began in the turn of an opponent.

## 24.29 (2026-12-29)

- Taking or giving away many permanents works: Insurrection, Reins of Power, Mob Rule, Karrthus, Homeward Path, Brooding Saurian, Donate, Zedruu, Humble Defector, Wishclaw Talisman.
- Token copies follow the text: of the permanent that just entered (Flameshadow Conjuring, Minion Reflector, Miirym, Mirrorworks), of each of yours (Second Harvest, Rhys), several at once (Orthion, Devastating Onslaught), Splinter Twin.
- "Exile cards until you exile a … card, you may cast it for free" works (Jodah, Chaos Wand, Stolen Goods, Wanda's Vision).
- "The legend rule doesn't apply" counts (Mirror Gallery, Mirror Box, Sakashima of a Thousand Faces).
- 69 more cards run by themselves.

## 24.28 (2026-12-29)

- "When that creature dies this turn" works, also when the same spell kills it (Searing Blood, Kelsien, Adarkar Valkyrie).
- Protection from everything and other states of a player work and show as a marker at the seat: The One Ring, Teferi's Protection, Angel's Grace, Worship, Platinum Emperion. "Players can't gain life this turn" (Skullcrack) counts too.
- Life totals that become a number or are exchanged (Sorin Markov, Magister Sphinx, Biorhythm, Mirror Universe).
- Permanents become copies of others: Thespian's Stage, Mirrorweave, Cryptoplasm, Mirrorform, Renegade Doppelganger.
- Lands or creatures that don't untap (Exhaustion, Rhonas's Last Stand, Frost Lynx).
- "Activate only during your upkeep" is enforced, and Hammer of Bogardan, Eternal Dragon and others return from the graveyard.
- 115 more cards run by themselves.

## 24.27 (2026-12-29)

- Phasing works: Clever Concealment, Guardian of Faith, Slip Out the Back, Teferi, Master of Time and others. Phased-out cards wait behind a "Phased out" button at the player's board and come back in their controller's untap step, with everything attached to them.
- "And all others with the same name" follows the text: Maelstrom Pulse, Echoing Truth, Bile Blight, Deputy of Detention no longer sweep the whole table. Eradicate, Surgical Extraction and Test of Talents exile every copy from graveyard, hand and library.
- Spells as though they had flash this turn (Borne Upon a Wind, Emergence Zone, Quicken, Winding Canyons).
- Mana that stays until end of turn (Savage Ventmaw, Grand Warlord Radha).
- Cards that change a color or a basic land type (Wild Mongrel, Scuttlemutt, Tideshaper Mystic, the Wisps).
- 111 more cards run by themselves.

## 24.26 (2026-12-29)

- Preventing damage works by itself: the Circles and Runes of Protection (you choose the source), Maze of Ith, Kor Haven, Urza's Armor, Mark of Asylum, Vigor, Purity, Swans of Bryn Argoll and many more.
- "Damage can't be prevented" counts (Questing Beast, Leyline of Punishment, Stomp).
- Cards that reveal until they find something work (Polymorph, Hermit Druid, Balustrade Spy, Mind Grind), and so do the parley cards around Selvala.
- 180 more cards run by themselves.
- A Fog now also stops the regular damage after first strike.

## 24.25 (2026-12-29)

- Tokens have the abilities their card prints: the Construct of Urza, Chief Artificer grows with your artifacts, Mercenaries pump, Devils deal damage when they die, Equipment tokens can be attached.
- Emblems work by themselves (Koth, Teferi, Hero of Dominaria, Vivien Reid, Elspeth, Knight-Errant and many more).
- 114 more cards run by themselves.
- "−X" of a planeswalker asks for X and costs that much loyalty.
- Computer players put Auras that keep a creature tapped (Claustrophobia, Dehydration and about 35 others) on an opponent's creature, no longer on their own.

## 24.24 (2026-12-29)

- 80 more cards run by themselves, among them the sieges (Outpost Siege, Palace Siege, Citadel Siege and others: you choose the word as they enter), Coiling Oracle, Lurking Predators, Thrasios, Triton Hero, Timetwister, Midnight Clock, Academy Manufactor, Rite of Replication, Vorel of the Hull Clade, Deepglow Skate and Oblivion Stone.
- Cards that compare you with your opponents work (Beza, Voice of Many, Keeper of the Accord).
- Detection Tower only lifts hexproof; Arcane Lighthouse lifts shroud too.
- Drawing by what a target player has (for example Corpse Augur) can also target yourself, unless the card says "target opponent".

## 24.23 (2026-12-29)

- Fixed: the page stopped with an error when it had to show the text of Sleep, River's Rebuke, Nature's Will, Naya Charm and 14 other cards (since 24.19), and of Lich, Lich's Mastery, Nefarious Lich, Nine Lives and One with Death. Tilonalli's Crown now names its damage.
- Fixed: abilities that give "+X/+0" also raised the toughness when a person used them ("+2/+0" became "+2/+2", "+1/-1" became "+1/+1"; about 650 cards, for example Drana, Kalastria Bloodchief).
- Drana, Tormentor Exarch, Flowstone Overseer and other abilities that weaken a "target creature" can be aimed at opponents' creatures. Computer players use "-0/-X" against opponents instead of their own creatures.
- After changing X, the first click on the button counts (it was lost before).

## 24.22 (2026-12-29)

- "Target opponent" can no longer be yourself or a player with hexproof (about 250 cards, for example Ravenous Rats, Cruel Edict and Searing Flesh).
- Fear is now fear: black and artifact creatures can block, whatever the color of the attacker.
- Shroud also stops the controller. Lightning Greaves on your creature means that you can't put another Equipment or a pump spell on it either; computer players keep to it too.
- Howling Mine, Font of Mythos, Mana Vault and others work in the draw step, after the normal draw, and not in the upkeep. Without a draw step nothing happens.
- Smokestack, Camellia, Teferi's Puzzle Box, The Immortal Sun, Soothsaying, Anvil of Bogardan and Well of Ideas run by themselves.
- "One or more" triggers (Marauding Mako, Woodland Champion, Ingenious Artillerist) happen once with the right number. More than 100 other cards match their text more exactly.

## 24.21 (2026-12-28)

- Protection now takes off Auras and Equipment that have the quality, and they can't be attached again. "This effect doesn't remove this Aura" (the Wards, Spectra Ward) is respected.
- Korvold, Juri, Mayhem Devil, Havoc Jester and others now also trigger when they are sacrificed themselves. "Another" (Mazirek, Gixian Infiltrator …) still means another.
- Auras keep to their "Enchant …" line: only your own creature, only without flying, a Forest, an artifact or a Vehicle. If the permanent no longer fits, the Aura falls off.
- Battle Mammoth and Fey Steed also see abilities of opponents, not only spells.
- Exiling a whole graveyard counts as "cards leave your graveyard".
- "Put a counter on target creature" can target any creature, not only your own. "Target creature an opponent controls can't block", "target artifact card" and "a card from an opponent's graveyard" only offer what fits.
- With several spells on the stack, you choose which one Twincast, Reverberate and similar cards copy.

## 24.20 (2026-12-28)

- Fixed: Hostage Taker can no longer be chosen as its own target.
- Fixed: a creature enchanted by a bestowed Gnarled Scarhide can't block.

## 24.19 (2026-12-28)

- 109 more cards run completely automatically, for example Sleep, Overwhelming Forces, Kindred Dominance, Winds of Rath, Karma, Price of Progress, Sepulchral Primordial, Puppeteer Clique, Liliana, Death's Majesty, the storage lands and the Mana Batteries.
- "For each opponent, up to one target" lets you pick one target per opponent, and counters can be removed as a cost with X.
- Fixed: Countermand, Didn't Say Please, Psychic Strike, Thought Collapse and Dream Fracture now hit the player whose spell was countered.
- Fixed: X is always a whole number from 0 up. Online, a tampered browser can't send anything else.

## 24.18 (2026-12-27)

- 47 more commanders run completely automatically, for example Omnath, Locus of Creation, Zada, Hedron Grinder, Feather, the Redeemed, Kalitas, Traitor of Ghet, Moraug, Fury of Akoum and Yasharn, Implacable Earth.
- Fixed: when the target of a computer player's pump spell, counters or fight was gone, the effect went to another creature. Now nothing happens, as the rules say.

## 24.17 (2026-12-26)

- Fixed: anyone who had played before kept the old tempo "On click". It now moves to "Flowing" once; if you set "On click" again afterwards, it stays.

## 24.16 (2026-12-26)

- Solo play has a calmer tempo, "Flowing", now the default instead of "On click" (Settings, "Advance effects"). News, the opponents' spells and your own effects without a choice stay on show for a moment and go on by themselves. The game waits only when you have something to decide.
- The big button always says "Continue" during an opponent's turn, and "Skip turn" beside it goes on to your turn. To respond, just tap your card. While you look at a card, the time stands still.
- Every spell asks at most once, and a fight between others asks only at your own stops.
- First strike, double strike and regular damage are shown one after the other, each with its own arrows. Double strikers are marked in both steps.

## 24.15 (2026-12-25)

- Fixed: the summary after combat showed "0 damage" for creatures with first strike and only half the damage for double strike. The damage itself was always dealt correctly.
- "Pass for this combat" now really goes through: triggers without a target and your own triggers no longer ask again, and with the tempo "On click" you don't have to click through every step. You are still asked for blocks, at your own stops, and when someone casts a spell, activates an ability or has a trigger with a target.
- Clicked at your stop "Before damage", the button also covers the moment after first-strike damage. "Continue" still stops there again.

## 24.14 (2026-12-24)

- Card pictures now always show a normal printing: no Universes Beyond, Secret Lair, showcase, borderless, full-art or promo version when a normal one exists. Cards that only exist as a special printing keep their picture.
- Tokens follow the same rule, and card and token pictures appear sooner because almost none have to be looked up first.

## 24.13 (2026-12-24)

- Fixed: when someone left, or the host reloaded, between "Start game" and the deal, the game waited forever or never began. Now nothing is dealt and everyone is back at the table.
- Fixed: a player who left during a computer's turn could go unnoticed, and the others waited for them.
- When all players are offline, the game stands still and waits for up to three hours. Before, it was gone after a minute, for example when you played alone and your phone locked.
- The host stays the host after a reload. After more than a minute away the next player takes over until the host is back, and operator mode goes along.
- Fixed: the table stopped updating for spectators while the first player had an effect waiting, and it told them "Your decision".
- The server starts only as many games as fit into its memory and says so when it is full. For whoever runs it: the container may now use 2 GB, enough for 12 games; set `PLAYTESTER_MEM` in `.env` to change it.

## 24.12 (2026-12-24)

- A commander that enters has a new sound: three knocks of a herald, answered by a choir.

## 24.11 (2026-12-24)

- New table for phones. "Automatic" shows one opponent at a time while you hold the phone upright, and all boards with the buttons under your thumb when you turn it. "Duel" and "All boards" keep one of the two, "Legacy design" is the layout from before. Choose under "Table design" before the game or in the game menu.
- On a phone the whole hand, your board, the piles and the main button are visible at once without scrolling. Tap a card for its details and actions; stops, Moment! and the log open from the buttons beside the turn.
- Fixed: online on a phone, the table could slide under the bar at the top.

## 24.10 (2026-12-24)

- New sound effects: 50 sounds for cards, lands of every color, spells, permanents, combat and notices such as "your turn" and the last ten seconds of your time. They replace the few short tones. Settings and the game menu have "Off", "Notices only" and "All sounds" and a volume; sounds stay off until you switch them on.
- What others do is quieter and comes from their side, and at most three different things are heard at once.
- Recorded sounds can replace them one by one (`src/sounds/README.md`).

## 24.9 (2026-12-23)

- More cards run by themselves, among them Grimgrin, Eladamri, Lord of Atlantis and several serpents that can only attack or stay under a condition.

## 24.8 (2026-12-23)

- About 60 more cards run by themselves. "At the beginning of the next end step" now also works for a single creature or card that is sacrificed, destroyed, exiled or returned (Sneak Attack, Otherworldly Journey, The Locust God, Avacyn). A commander that went to the command zone stays there.
- Cards that come back from the graveyard when something dies or attacks (Nether Traitor, Warcry Phoenix, Phoenix Chick), full party (Archpriest of Iona) and flash under a condition (Colossal Rattlewurm).
- The Thriving lands, the Gates that choose a color and Quirion Elves make the printed or the chosen color.
- Fixed: Seed the Land gave its token to the wrong player; "at the beginning of each combat" (Timin, Jyoti) was missing in the turns of others; the extra cost of cycling Street Wraith and Edge of Autumn was not paid.

## 24.7 (2026-12-23)

- About 2,000 more cards run by themselves; 55.7 % of all cards do now.
- About 260 cards that already ran follow their text more closely, for example who may be chosen, counters on a new token and "you may draw a card. If you do, discard a card".

## 24.6 (2026-12-23)

- Fixed a crash: the game stopped when a computer thought about attacking a player who controls a copy of a custom token.
- "You may choose the same mode more than once" works: Mystic, Fiery, Wretched, Righteous and Verdant Confluence, Planewide Celebration, Moment of Reckoning. Every repetition has its own target.
- More costs are paid automatically: mill, exile the top cards of the library, -1/-1 counters on the card itself, discard the hand, return or exile the card itself (Devoted Druid, Millikin, Lion's Eye Diamond, Feldon's Cane).
- Equipment and Auras that may move to a creature that just entered (Hero's Blade, Obsidian Battle-Axe, Shielded by Faith) ask and attach.
- Protection that depends on a condition (Etched Champion, Pristine Angel, Mystic Familiar), Conqueror's Flail, Sundering Stroke and Fight with Fire follow their text.
- Thornbite Staff untaps the equipped creature whenever a creature dies.

## 24.5 (2026-12-23)

- Combat online is faster: everyone who may respond is asked at the same time, and all attacked players block at the same time. The game goes on when all are done.
- "Pass for this combat" skips your remaining stops of this combat. A new spell, activated ability or ability with a target asks you again. Blocks are always asked.
- Stops for a single combat: before blocks, before damage, after damage. They are gone when the combat ends and can be set before it. The game halts there for you even if it sees no answer in your cards, and priority goes round in turn order. "Pass for this combat" passes only until your next stop.
- An attacker that was blocked stays blocked when its blocker is sacrificed, killed or removed before damage. It deals no damage to the player unless it has trample. The same goes for double strike after the first strike killed the blocker.
- Online, tools by hand (life, mana, moving cards, tokens, "Prevented", casting without mana …) work only while the host has operator mode on.
- The time per decision runs for each of these players separately. Priority on "every step" still stops at every step.
- Operator mode for the host of an online table: pause, step back (up to 15 moves), decide for a player who hangs, resolve or remove what is on the stack, jump to another step or turn, and set every visible card and every player by hand. Everyone sees that it is on and reads each change in the log; hands and libraries of the others stay hidden.

## 24.4 (2026-12-23)

- "Target creature that player controls" and "… defending player controls" offer only the permanents of that player (Trygon Predator, Star-Crowned Stag, Throat Slitter and about 70 more).
- Cards with disturb can be cast from the graveyard with their back face.
- Kozilek, Ulamog, Serra Avatar and similar cards shuffle themselves back when they are put into a graveyard from anywhere.
- "Creatures can't attack you" works (Blazing Archon, Reverence, Sandwurm Convergence).
- You may pay your last life points, and a changeling counts as well as possible for your party.
- Online, the server refuses a target that the rules don't allow.

## 24.3 (2026-12-23)

- 26 more cards run by themselves, for example Flickerwisp, Roon of the Hidden Realm, Decimate, Mirror Entity, Steel Hellkite, Kuldotha Flamefiend, Profane Command and eight Curses that enchant a player.
- Dominate, Entrancing Melody and similar cards offer their targets again.
- Ojutai Exemplars and Flickering Spirit stay in the graveyard if they die before their own "exile it, then return it" happens.

## 24.2 (2026-12-23)

- "Return a permanent you control to its owner's hand" (Kor Skyfisher, Rescue, Narrow Escape and about 20 more) works with every permanent. Until now only lands could be chosen.
- "Return another creature you control" no longer offers the creature itself.
- Rescue, Narrow Escape, Light the Way, Alley Evasion, Usher to Safety, You're Ambushed on the Road and Risk Factor name their target while they are cast, like all other spells.

## 24.1 (2026-12-23)

- Lost life is hard to miss: the edge of your screen flashes once and a banner shows the amount, the source and whose it was. An opponent's change stands next to their life for five seconds.

## 24.0 (2026-12-23)

- Targets and modes of a spell are chosen while it is cast. Everyone sees them before they can respond, also for Auras and copies.
- A target is outlined on the table in the colour of the player who targets it, with a word for what happens to it.
- A spell whose only target is gone does nothing.
- Since version 23, among other things: clearer online rounds (choices, details, menu and shortcuts while others decide), one colour per player for arrows, Sagas leave at the right time, combat without attackers, power and toughness by hand, commander preview in the lobby.

## 23 and older

See `AI-HANDOVER.md`.
