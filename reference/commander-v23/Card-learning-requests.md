# Requests from card learning (Opus 3) to Agent 2 and Astra

<!-- PUSH-TO-MAIN-NOTICE start (temporary) -->
## Notice to all agents working on card learning (2026-12-22)

**The project owner asks every agent working on this branch to push its current state into `main`.**

- Commit and push your finished work, then merge it into `main` and push `main`. The usual rules in `CLAUDE.md` apply: fetch the newest `main` first, rebuild, and run the tests before you push.
- When yours is in `main`, add a line below with your area and the commit, so the others can see it.
- Leave this notice in place. It is removed once everyone has pushed.

Pushed to `main`:

<!-- PUSH-TO-MAIN-NOTICE end -->

Kept up to date by the card-learning work (branch `card-learning`). Each row is engine support that the text reader can't express with existing operations. Until it exists, the affected cards keep a prompt (`un` marker), so nothing runs wrong silently. Counts are cards in the finished data.

Owner: **A2** = Agent 2 (DSL, events, triggers), **Astra** = core (state, costs, casting, SBA).

## Core handoff

[Core encodings, tests and remaining card work](Card-learning-engine.md) for requests 1, 2, 4, 8, 10, 15, 19, 21, 22 and the deferred loss review. Keep tracking production card coverage separately.

## Open requests

| # | Owner | Capability | Minimal scenario and expected state | Cards | Examples |
|---|---|---|---|---|---|
| 1 | Astra | Record mana spent on a spell | Cast Court Hussar paying {W} from Plains: it stays. Paying with {U} only: it is sacrificed. Needs `spent` colors (and source kind, e.g. Treasure) on the stack object and on the permanent while its enter trigger resolves. | 81 | Court Hussar, Gruul Scrapper, Seed Spark, Marut |
| 2 | Astra | Cost reduction that depends on the chosen target | Ajani's Response targeting a tapped creature costs {1}{W}, otherwise {4}{W}. Today the cost is computed before targets are chosen. | 32 | Ajani's Response, Bitter Downfall |
| 3 | A2 | Grant a triggered ability to commanders | Background "Commander creatures you own have 'Whenever …'": the commander on the battlefield must get the trigger. Grants carry only activated abilities now. | 28 | Acolyte of Bahamut, Agent of the Iron Throne |
| 4 | Astra | "Assigns no combat damage this turn" | Ophidian attacks unblocked, controller draws: Ophidian deals no damage. No operation exists. | 10+ | Ophidian, Farrel's Zealot, Goblin Vandal |
| 5 | A2 | Condition on the active player's hand | Lavaborn Muse in the upkeep of an opponent with 2 cards: 3 damage to that opponent. Conditions look at the controller only. | 6+ | Hellfire Mongrel, Lavaborn Muse, Paupers' Cage |
| 6 | A2 | Sweep scope "that player's creatures" on spells | Flame Wave: 4 damage to target player and to each creature that player controls only. Scope works for triggers, not for spells. | 8+ | Bonfire of the Damned, Flame Wave, Chandra's Fury |
| 7 | A2 | Negated counter filters | Oblivion Stone: destroy each nonland permanent without a fate counter. No filter for "without a … counter" or "with no counters". | 10+ | Oblivion Stone, Damning Verdict, Wave Goodbye |
| 8 | UI/Astra | "Untap up to N targets" for a human | Krosan Restorer threshold: human picks up to five lands. The interface lets the human pick one; the computer untaps N. | 5+ | Krosan Restorer, Pip-Boy 3000 |
| 9 | A2 | Events: commit a crime, expend | "Whenever you commit a crime" (15) and "whenever you expend N" (9) have no trigger. | 24 | Blood Hustler, Bakersbane Duo |
| 10 | Astra | Surge cost paid | Cast Reckless Bushwhacker for its surge cost: its enter trigger runs; for the normal cost it doesn't. Nothing records the paid alternative cost. | 10+ | Reckless Bushwhacker, Crush of Tentacles |
| 11 | A2 | "If you cast it" on other permanents' enter | "Whenever a creature you control enters, if you cast it": needs a cast flag on the entering permanent, readable by other cards' triggers. Today only a card's own enter trigger knows. | 5+ | The Sibsig Ceremony, Light-Paws, Wild Pair |
| 12 | A2 | Filter "spell that has an Adventure" | Edgewall Innkeeper draws only for creature spells with an Adventure. | 1+ | Edgewall Innkeeper |
| 13 | A2 | Amounts "for each creature blocking it" and other per-object counts in pump and cost operations | Gang of Elk blocked by two creatures gets +4/+4. Fettergeist with three other creatures asks for {3}. The data reads a fixed number; 29 such cards now ask instead. | 29 | Gang of Elk, Fettergeist, Growth Cycle, Gyre Sage |
| 14 | A2 | Triggers: another creature leaves the battlefield, a player draws, taps, sacrifices | The most common single blocking sentences that need a new event rather than a new pattern. | many | see `node tools/coverage.js` |
| 15 | Astra | "Its controller" (player `Z`) on activated and loyalty abilities | Ajani, Inspiring Leader −3 exiles a creature of player 1: player 1 gains 2 life. Spells get a group context (`it.g`) that remembers the target; abilities don't, so `H,2,Z` finds nobody. | 5+ | Ajani, Inspiring Leader, Ajani Unyielding |
| 16 | A2 | Delayed trigger "when that creature dies this turn" | Searing Blood deals 2 damage to a 2/2: it dies, then 3 damage to its controller. Nothing can set up a trigger for one object for the rest of the turn. | 40+ | Searing Blood, Felonious Rage, Skeletonize, Scintillating Encore, Massacre Girl |
| 17 | A2 | "Exile target X. Return it at the beginning of the next end step" with a target filter | Flickerwisp exiles an opponent's land: it comes back at the next end step. `xse,T` exists but has no target filter, so these cards' data only exiles (the card would stay exiled for good). | 24 | Flickerwisp, Galepowder Mage, Otherworldly Journey, Turn to Mist, Sudden Disappearance |
| 18 | A2 | "Exile instead if it would die this turn" for sweeps | Anger of the Gods deals 3 damage to each creature: the ones that die are exiled. `K` has flag X for one target; `W` (each creature) has none. | 8+ | Anger of the Gods, Yamabushi's Storm, Crush the Weak, Flaying Tendrils, Malicious Eclipse |
| 19 | Astra | Counter a spell into another zone | Memory Lapse counters Grizzly Bears: the Bears go on top of their owner's library, not into the graveyard. Remand returns it to the hand, Dissipate exiles it. `counterIt` always moves the card to the graveyard (or exile for flashback). Memory Lapse is in a sample deck. | 27 | Memory Lapse, Remand, Dissipate, Delay, Force of Negation |
| 20 | A2 | Several targets for "tap" | Frost Breath taps two target creatures, and they don't untap next untap step. `t` taps one; `K` already has a target count (a[2]) that `t` lacks. | 55+ | Frost Breath, Icy Blast, Sleep, Yosei, Magma Opus |
| 21 | Astra | Missing counts for amounts | About 1,000 cards store an amount the converter could not read (`?`); the engine used 1 (the computer 2), so they now ask. Card learning fills the ones the engine can count. The most common counts it can't: basic land types among lands you control (domain, 27), the mana value of a card revealed, exiled or discarded this way (40+), the number of colors of mana spent to cast it (22), cards named ~ in graveyards (10), the difference between two counts (11). | 1,000 | Exotic Curse, Brilliant Spectrum, Flame Burst, Balance of Power |
| 22 | Astra | Sample-deck cards that now ask | The new checks found three sample-deck cards whose data was wrong. Meren of Clan Nel Toth always returned the creature card to the battlefield; it needs "return it if its mana value is at most your experience counters, otherwise put it into your hand" for one target. Goblin Guide drew two cards for its controller; it needs "defending player reveals the top card; if it's a land, that player puts it into their hand". Docent of Perfection never transformed ("then if you control three or more Wizards, transform"). | 3 | Meren of Clan Nel Toth, Goblin Guide, Docent of Perfection |
| 23 | Astra | Token copies of itself, a counted number | Squad {2} paid twice: Powder Ganger enters, two token copies enter. `cp` makes one copy; the kick count `kk` exists, but nothing repeats `cp`. | 9 | Powder Ganger, Imperial Hullbreachers, Securitron Squadron |
| 24 | Astra | "Assign its combat damage as though it weren't blocked" | Thorn Elemental blocked by a 2/2: its controller may deal all 7 damage to the defending player. No combat option exists. | 9 (+ Siege Behemoth) | Thorn Elemental, Lone Wolf, Deathcoil Wurm |
| 25 | Astra | Enlist and casualty (optional extra cost when attacking / casting) | Enlist: tap a non-attacking creature, the attacker gets its power until end of turn. Casualty N: sacrifice a creature with power N or more, copy the spell. | 18 | Argivian Cavalier, A Little Chat, Cut of the Profits |
| 26 | Astra | "Can't block creatures with power N or greater" | Brassclaw Orcs can block a 1/1 but not a 2/2. Block restrictions only know flying and similar keywords. | 4+ | Brassclaw Orcs, Ironclaw Orcs |

## Missing building blocks by card count (preliminary, 2026-12-22)

Source: every Forge card script compared with the shorthand by a strict translator (work in progress on the card-learning side). At this point 14,223 card faces don't run fully automatically. This list shows which Forge building blocks the translator could not express for them.

How to read it:

- **Cards** counts the open cards whose first unreadable sentence uses the block. **Only** counts those where nothing else in that sentence was refused. A card can still have a second unreadable sentence, so neither number is a promise of finished cards.
- "Refused by the translator" is not proof that the engine lacks it. The last column names operations that already exist and may cover part of the group. Check it before building something new.
- The numbers change with every translator run. The numbered table above stays the place for confirmed requests with a test scenario.

### Effects

| Cards | Only | Forge block | What it does | Examples | Existing operations to check first |
|---|---|---|---|---|---|
| 672 | 421 | `Effect` | A rule, trigger or replacement that lasts for the rest of the turn or longer | Abeyance, Mistcaller, Circle of Protection: Black | `nbl`, `nbA`, `pva`, `adf`, `ncO` cover single cases |
| 175 | 75 | `DelayedTrigger` | "At the beginning of the next end step …", "when that creature dies this turn …" | A Good Day to Die, Faramir, Prince of Ithilien | `sj`, `eoc`, `nu`; see requests 16 and 17 |
| 160 | 0 | `ChooseCard` | Choose a card or permanent without targeting, later steps refer to it | Ambassador of Evendo, Sculpted Sunburst | |
| 140 | 61 | `RepeatEach` | Do something for each player or each object | Acidic Soil, Stern Judge | |
| 128 | 39 | `Play` | Cast or play a card from another zone | Allure of the Unknown, Tinybones, the Pickpocket | `fg`, `fc`, `im` |
| 95 | 7 | `PeekAndReveal` | Look at or reveal the top card, then act on what it is | Kithkin Zephyrnaut, Leaf-Crowned Elder | |
| 84 | 70 | `AnimateAll` | A whole group changes type, size or abilities until end of turn | Allosaurus Shepherd, Life | `ana,A` for own artifacts |
| 77 | 18 | `ImmediateTrigger` | "When you do, …" after an optional step | Flamethrower Sonata | optional payments (`~`) cover simple cases |
| 74 | 64 | `CopySpellAbility` | Copy other spells or abilities than the reader knows | Abstruse Archaic, String of Disappearances | `cs`, `sr` |
| 72 | 19 | `DigUntil` | Reveal cards until a certain card shows up | Nico Minoru, Runaway, Gift of Perfection | `du` |
| 72 | 37 | `RollDice` | Roll a die and use the result | Goblin Morningstar | |
| 67 | 46 | `Branch` | "If …, do A. Otherwise, do B." inside one effect | Agrus Kos, Spirit of Justice, Meticulous Excavation | |
| 58 | 36 | `GenericChoice` | A player chooses one of several effects | Abundant Harvest, Palantír of Orthanc | |
| 54 | 0 | `ChooseSource` | "A source of your choice" (prevention) | Auriok Replica, Reverse Damage | |
| 53 | 37 | `Clone` | Become a copy of something, outside of entering | Absorbing Man, Mirrorform | `cln` when entering |
| 49 | 12 | `RevealHand` | Look at a hand and act on it | Appetite for Brains, Gitaxian Probe | `Q,…,c` for discard |
| 44 | 40 | `FlipCoin` | Flip a coin and use the result | Boompile, Invert Polarity | |
| 41 | 0 | `ChooseType` | Choose a creature type while the effect resolves | Blood Oath, Mistform Shrieker | `cty` |
| 32 | 0 | `ChooseColor` | Choose a color while the effect resolves | Akroma's Blessing, Tidal Visionary | |
| 30 | 18 | `Phases` | Phasing | Blink Dog, Robe of Stars | |
| 28 | 13 | `ExchangeControl` | Exchange control of two permanents | Arteeoh, Dread Scavenger | |
| 28 | 27 | `Empower` | Empower | Academic Ascent, Way of the Mentor | |
| 27 | 22 | `Clash` | Clash | Oaken Brawler, Spring Cleaning | |
| 25 | 22 | `Earthbend` | Earthbend | Aang, Destined Savior | |
| 25 | 23 | `Incubate` | Incubator tokens | Eyes of Gitaxias | |
| 25 | 19 | `ChangeTargets` | Change the target of a spell | Aethersnatch, Swerve | `rt` |
| 22 + 21 | 13 + 13 | `Manifest`, `ManifestDread` | Manifest | Cloudform, Abhorrent Oculus | `mnf` |
| 20 | 19 | `MoveCounter` | Move counters between permanents | Aetherborn Marauder | `mc`, `mva` |

### Events for triggers

| Cards | Forge block | Event | Examples |
|---|---|---|---|
| 37 | `TapsForMana` | Something is tapped for mana | Lavaleaper, Savage Firecat |
| 36 | `BecomesTarget` | Another permanent becomes a target | Gargos, Vicious Watcher |
| 34 | `ChangesZoneAll` | One or more cards change zones at once | Anje, Maid of Dishonor, Sefris of the Hidden Ways |
| 33 + 30 | `DamageDealtOnce`, `DamageDoneOnce` | Damage is dealt, counted once per event | Spirit Link, Blaze Commando |
| 30 | `AbilityCast` | An ability is activated | Afterburner Expert |
| 29 | `UnlockDoor` | A door of a Room is unlocked | Bottomless Pool |
| 25 | `AttackersDeclaredOneTarget` | Several creatures attack the same player | Akiri, Fearless Voyager |
| 24 | `Discarded` | A card is discarded, with a filter or cause | Shipwreck Sifters |
| 21 | `ChangesZone` battlefield to anywhere | Another permanent leaves the battlefield (request 14) | Nadier's Nightblade |
| 19 | `CommitCrime` | You commit a crime (request 9) | Hardbristle Bandit |

### Static abilities

| Cards | Forge block | What it does | Examples |
|---|---|---|---|
| 48 | `Continuous` on the library | Play cards from the top of the library | Assemble the Players |
| 45 | `Continuous` on the graveyard | Cards in the graveyard get abilities or may be played | Abandoned Sarcophagus |
| 43 | `Continuous` on the stack | Spells get abilities | Abaddon the Despoiler |
| 32 | `CantBeCast` | Limits on casting | Aether Storm, Fires of Invention |
| 26 | `AlternativeCost` | Other costs or other zones to cast from | Scourge of Nel Toth |
| 23 | `Continuous` on the hand | Cards in hand get abilities or other costs | Tectonic Reformation |
| 23 | `Panharmonicon` | A trigger happens an additional time | Annie Joins Up |
| 21 | `CantTarget` | Can't be the target of certain spells | Bartel Runeaxe |
| 18 | `CastWithFlash` | Cast as though it had flash, for groups or other players | Leonin Shikari |

### Keywords the reader doesn't know

Station 47, Mutate 34, Aftermath 27, Partner with 27, Sneak 27, Soulbond 24, Bargain 22, Fuse 20, Prototype 19, Job select 19, Spree 18, Kicker with two costs 18, Replicate 17, Teamwork 17, Splice 16, Casualty 15, Encore 15, Enlist 15, Sunburst 15, Emerge 14, Squad 14, Awaken 13, Hideaway 13, Living metal 13, Cleave 12, Phasing 12, Freerunning 11, Mayhem 11, Reinforce 11, Tribute 11, Prowl 10.

### Low priority: digital-only and joke-set mechanics

Conjure (`MakeCard`) 96, `Seek` 48, Contraptions 45, `Draft` from a spellbook 27, Stickers 24, Starting intensity 20, Attractions 17, Double team 17.
| 27 | Astra | Colors spent for "enters with a counter for each color of mana spent" | Cast Woodland Wanderer with {G}{W}{U}{B}: it enters with four +1/+1 counters. `entC` counts with `num(f.a[0],p,{x,id,kick,ms})`, so `spentColors` does not see the cast's receipt yet (the permanent gets `spent` later). Triggers after it enters work (Radiant Epicure). | 9 | Woodland Wanderer, Tajuru Stalwart, Chamber Sentry, Glinting Creeper, Prism Array |
| 28 | Astra | "Target player discards N cards at random" | Hymn to Tourach on an opponent with five cards: two of that player's cards, chosen at random, go to the graveyard. `Q` mode `r` discards from the caster's own hand, and `Q,2,T` lets the computer pick the worst cards, so the data (`S:Q,2,T`) plays wrong and the cards ask. | 10+ | Hymn to Tourach, Mind Shatter, Greel, Mind Raker, Resounding Scream, Insidious Bookworms |
| 29 | Astra | "You and target opponent each draw N cards" | Secret Rendezvous cast by seat 0: seat 0 and one chosen opponent each draw three. For `D,N,T` no one chooses a player (the computer never sets `tf` for `D`), so `T` falls back to the caster: `D,3,Y;D,3,T` makes the caster draw six. The data keeps only `D,3,T`, so these cards ask. Needs a target-opponent choice for `D` (human prompt and computer pick). | 12 | Secret Rendezvous, Loran of the Third Path, Commander William Riker, Farsight Adept, Flumph, Sky Crier |
| 30 | Astra | Damage "divided as you choose among one or two / any number of targets" | Forked Bolt with two 1-toughness creatures as targets: both die. The data (`S:K,cpf,#2,1,`) deals all damage to one target, so these cards ask. Needs a divided-damage op with up to N targets and a split chosen at cast. | 19 | Forked Bolt, Electrolyze, Arc Lightning, Conflagrate, Fireball-style splits |
| 31 | Astra | "Put target card from a graveyard on the bottom of its owner's library" | Grazing Kelpie aimed at an opponent's graveyard card: that card goes to the bottom of its owner's library. The data (`h,1,,t`) puts a card from your own graveyard on top of your library. | 18 | Grazing Kelpie, Chrome Companion, Cogwork Archivist, Epitaph Golem |
| 32 | Astra | "Activate no more than twice each turn" | Pit Imp with three {B}: only two activations this turn. Only `o1` (once each turn) exists. | 5+ | Pit Imp, Fire-Belly Changeling, Phyrexian Battleflies |
| 33 | Astra | "The Ring tempts you" (`rng`) complete enough to learn | Seat 0 controls two creatures and is tempted: the human chooses the Ring-bearer. At level 3, a creature blocking the Ring-bearer is sacrificed at end of combat; the Ring-bearer is legendary. `rng` picks the bearer itself for humans too, and level 3 and "is legendary" are missing (level 1 evasion and the attack/damage triggers work). Once complete, the sentence is one line in learn.js. | 54 | Enraged Huorn, Relentless Rohirrim, Bilbo, Retired Burglar, Sam's Desperate Rescue, Ranger's Firebrand |
| 34 | Astra | "Tap up to N target creatures" | Choking Tethers taps three of an opponent's creatures. `t` taps one target. Request 8 added up-to-N for `ut`; `t` needs the same (plus "don't untap during their controller's next untap step" for six of them). | 14 | Choking Tethers, Downpour, Frost Breath, Decision Paralysis |
| 35 | Astra | Search for a card named ~ | Avarax enters: you may find another Avarax. No filter matches a card name, so the data searches for any card (`e:U,h,1,`). | 8 | Avarax, Daru Cavalier, Embermage Goblin, Gathering Throng, Battalion Foot Soldier |
| 36 | Astra | "~ enters prepared" | Adventurous Eater enters prepared: while it is prepared, its controller may cast a copy of its spell half once, which unprepares it. No engine state for prepared; the data has the keyword `Pre` without effect. | 33+ | Adventurous Eater, Blazing Firesinger, Blossom-Blessed Angel |
| 37 | Astra | "You may cast ~ as though it had flash if you pay {N} more" | Ghitu Fire cast in an opponent's end step for {2} more. No alternative timing with an extra cost. | 6 | Ghitu Fire, Harbinger of the Tides, Mystical Tether, Rout |
| 38 | Astra | Amass N (put N +1/+1 counters on an Army you control; create a 0/0 Army token first if you have none) | The data reads amass as a plain token (O,1,62) and drops the counters, so these cards ask now. | 31 | Dreadhorde Twins, Lazotep Reaver, Gleaming Overseer, Great Goblin |
| 39 | Astra | Counterspells for other spell types | `C` knows A, c (creature), n (noncreature), i (instant or sorcery), s (noncreature nonland). Missing: instant only (Dispel), sorcery only (Envelop), artifact, enchantment, artifact or enchantment (Annul), creature or planeswalker, colors (Red Elemental Blast), multicolored. Dispel and Swan Song had hand rules with `C,i` (too broad / too narrow) and ask again. | 45 | Dispel, Annul, Essence Scatter-like variants, Swan Song, Envelop |
| 40 | Astra | "another target creature" | No target filter excludes the source: "another target creature you control gains flying" (Heavenly Qilin) can target itself. A filter token like `oth` in costHit (source id) would let the reader learn these. | 31 reader cards + 98 data cards | Heavenly Qilin, Blooming Stinger, Eel-Hounds, Imperial Aerosaur, Gruul Beastmaster. The data has the same gap: Dutiful Attendant can return itself, Aetherjacket can destroy itself, so every card with "another target" asks now (graveyard choices need the filter too). |
| 41 | Astra | Activate only once (per game): exhaust and power-up | Brave Brawler, {4}{W} twice: the second activation is refused, also in a later turn; a new object (blinked, recast) may use it again. Only `o1` (once each turn) exists, so these cards ask now. Power-up also costs less by the mana cost if the creature entered this turn. | 33+ | Jack of Hearts, Draconautics Engineer, Loot, the Pathfinder, Greenbelt Guardian |
| 42 | Astra | Devoid, and the color of back sides | Eldrazi Obligator has devoid but counts as red (`col` comes from the mana cost), so Titans' Vanguard and "colorless creature" filters miss it. A transformed back side has no mana cost and is colorless in the engine (Furnace Queen should be black and red). | 90+ | Eldrazi Obligator, Eldrazi Linebreaker, Vincent Valentine, Doric |
| 43 | Astra | A computer player's spell counts itself in the graveyard | Immolating Gyre cast by a computer with one instant in the graveyard deals 2 instead of 1: `spDone` moves the card before `runFx` (stack.js). For a human player the order is right. | 4+ | Immolating Gyre, Spite of Mogis, Ire of Kaminari |
| 44 | Astra | Computed token sizes | `O` with "X/X": Ooze Flux creates a token whose size is the number of counters removed. Token specs only take fixed numbers, a computed one enters as 1/1, so these cards ask. | 60+ | Ooze Flux, Necropolis of Azar, Barad-dûr |
| 45 | Astra | "+X/+X where X is ~'s power" reads the power after the first half | Auriok Bladewarden (1/1) targets itself: +1/+1 makes it 2/2. `p,op,op` evaluates the toughness amount after the power was raised, so it becomes 2/3. Amounts of one effect should be computed once before it applies. Found by the Forge comparison. | a few | Auriok Bladewarden, Giant Growth-style `op,op` and `tp,tp` effects |
| 46 | Astra | "that player" on cast and upkeep triggers of other players | Soot Imp: an opponent casts a nonblack spell, that opponent loses 1 life. `cA=…:L,1,P` hits the Soot Imp's controller. The same holds for uO/uA triggers without `xc` (Gibbering Fiend). The triggering player should be available as a target for L/D/Q. | 10+ | Soot Imp, Spellshock, Ruric Thar, Gibbering Fiend |
| 47 | Astra | "Return a creature you control to its owner's hand" may return ~ | Oni of Wild Places is the only red creature at upkeep: it returns itself. `k` always leaves out the source (right for Karoo lands), so nothing returns. A flag on `k` for "~ counts" would fix these. | 3+ | Oni of Wild Places, Skull Collector, Eiganjo Free-Riders |
| 48 | Astra | X in filters of mass effects (`lt#x+1`) | Forced March with X = 2: Grizzly Bears (mana value 2) is destroyed. Ours keeps it: `W,c,d,A,Creature.lt#x+1` seems not to see X. | 3+ | Forced March, Gaze of Granite, Meltdown, Displacement Wave |
| 49 | Astra | Changelings count as every type, including non-creature types | Strength of Arms looks for an Equipment; a changeling creature is no Equipment. CTY collects Equipment, Island, Forest, Saga, Shrine and Food, so a changeling matches them. Found by the Forge comparison. | ? | Strength of Arms, Shrine counts |
| 50 | Astra | Wither on spells | Puncture Blast deals 3 damage to a creature: three -1/-1 counters. Ours deals plain damage. | 5+ | Puncture Blast, Blowfly Infestation-style spells |
| 51 | Astra | A suspend card cast normally goes to the graveyard | Rift Bolt cast from the hand for {2}{R}: it resolves and goes to the graveyard. Ours puts it into exile (as if it had been suspended). Found by the Forge comparison. | 10+ | Rift Bolt, Search for Tomorrow, Plunder, Shivan Meteor |
| 52 | Astra | "Its power/toughness/mana value" and "other" next to a target | (a) On an enter trigger, `tp`/`tt`/`tm` read the trigger's subject (~ itself) before the target: Brightmare gains life equal to its own power instead of the tapped creature's; Sister Hospitaller and Razor Hippogriff use their own mana value. (b) `B,…,o` ("each other creature you control") leaves out ~, but on a spell the text means "other than the target": Phalanx Tactics, Exhilarating Elocution. Both now ask. Found by the Forge comparison. | 6 | Brightmare, Sister Hospitaller, Razor Hippogriff, Noxious Gearhulk, Phalanx Tactics, Exhilarating Elocution |
| 53 | Astra | A land tapped for mana doesn't start "becomes tapped" triggers | Pooling Venom on a Forest: its controller taps the Forest for mana and loses 2 life. `tapMana` and `payPlan` set `tap` without `btEv`, so `xbt` (enchanted permanent becomes tapped) and a mana creature's own `bt` never start. These cards ask. | 6+ | Pooling Venom, Chronic Flooding, Corrupted Roots, Orcish Mine |
| 54 | Astra | "Tap it" as an effect doesn't start its "becomes tapped" trigger | Immersturm Predator: sacrifice a creature, it gains indestructible and is tapped; the trigger exiles a card and adds a +1/+1 counter. `tps` sets `tap` without `btEv`. Found by the Forge comparison. | a few | Immersturm Predator |
| 55 | Astra | A resolving instant or sorcery counts itself in the graveyard | `resolve1`/`spDone` (stack.js) move the spell to the graveyard before its effects run (the AI path) or before the queued effects resolve (the human path). Spell mastery, threshold, delirium and "for each card in your graveyard" then count the spell itself: Fiery Impulse deals 3 with only one other instant there, Unholy Heat gets delirium too early, Ancestral Tribute gains 2 life too many. Rule 608.2n: the card goes to the graveyard as the last step of resolving. Found by the Forge comparison. These spells now ask; hand rules (Cabal Ritual, Far Wanderings, Stitch Together) still miscount. Also `csp` ("if you've cast another spell this turn") on a spell effect counts the spell itself: Slick Sequence always draws. | 15+ | Fiery Impulse, Unholy Heat, Might Beyond Reason, Thermal Blast, Gideon's Phalanx, Cosmic Epiphany, Rise from the Tides, Festive Funeral |
| 56 | Astra | Crash: a triggered ability whose effects all lose their target | `queue` (triggers.js, line 27) calls `onStk(tf[0])` after `aim`; when `aim` drops every effect, `tf` is empty and the game stops with "Cannot read properties of undefined (reading 'tr')". Seen with Ojutai Exemplars (modal cast trigger) in 17 of the Forge comparison games. A guard `if(!tf.length)return` before that line would do. | 1+ (crash) | Ojutai Exemplars |
| 57 | Astra | A modal "whenever you cast" trigger runs every mode | The cast code in stack.js queues the cast trigger's effects one at a time (`[f]`), so the mode choice never happens and all modes run: Djinn of the Fountain gets +1/+1, is exiled and returns, and you draw. These cards now ask. Found by the Forge comparison. | 6 | Djinn of the Fountain, Hullbreaker Horror, Cosmogrand Zenith, Oltec Matterweaver, Ojutai Exemplars |
| 58 | Astra | A spell that shuffles itself into its owner's library (`S:shs`) or returns itself to its owner's hand (`S:i`, View from Above, How to Keep an Izzet Mage Busy) | Beacon of Creation resolves: it should end in the library. Since request 55 the spell is on no zone while its effects resolve, so `shs` finds nothing and `finishSpell` puts it into the graveyard. Beacons and Suns' Zeniths ask until `shs` on the resolving spell sets its destination (for example `end.z='lib'` plus shuffle). The same holds for `xs` ("exile ~", Temporal Mastery, Treasured Find, Bond of Insight). | 8 | Beacon of Creation, Beacon of Destruction, Beacon of Unrest, Green Sun's Zenith, White Sun's Zenith, Blue Sun's Zenith, View from Above, How to Keep an Izzet Mage Busy | `shs` (extended-effects.js), `spDone`/`finishSpell` (stack.js) |
| 59 | Astra | Regression from request 52a: "its power" of the event creature on a targeted effect reads the target | Since 52a, `tp`/`tt`/`tm` read the selected target first. On a trigger whose own effect targets, the amount means the event creature: Terror of the Peaks (`n=Creature:K,cpf,#tp,1,`) now deals damage equal to the target's power, not the entering creature's. Same for Warstorm Surge, Electropotence, Be'lakor, Stalking Vengeance, the "when ~ dies, it deals damage equal to its power" cards (Dreadhorde Butcher, Cacophony Scamp, Fireblade Charger, Juri, Raffine's Silencer), Death's Presence, Mortis Dogs, Rapacious Guest, Kaervek and Keeper of Secrets. Found by the Forge comparison. Suggestion: read the target only when the trigger has no event subject (Brightmare, Sister Hospitaller), or mark the amount (`#tp` = event, `#Tp` = target, as Justice Strike already uses `#Tp`). These cards ask until then. | 17 (Terror of the Peaks is in many decks) | Terror of the Peaks, Warstorm Surge, Dreadhorde Butcher, Death's Presence |
| 60 | Astra | Costs paid by hand (`x` in the cost flags) count as automatic | `lac` (learn.js) writes `x` for every cost it can't express: "Exile ~ from your graveyard", "Tap an untapped Wizard you control", "Remove a counter", "Return a land you control". The engine then asks a human to "pay the remaining costs by hand" and the AI never activates such an ability (`if(fl.includes('x')&&p.ai)return null`, actions.js). 398 cards with such a cost are counted automatic (Azami, Aboshan, Ancestor's Prophet, Mother Bear's graveyard ability). Suggestion: pay "Exile ~ from your graveyard" automatically on `g` abilities (move the source to exile; most of these cards), then let the AI use them; the rest could get their own cost flags. Until then these cards play right only for a human who pays by hand. | 398 | Mother Bear, Dauntless Cathar, Soul of Zendikar, Azami, Lady of Scrolls | `pay` (actions.js), `extras` (casting-costs.js) |
| 61 | Astra | `N:e,spentColors` when a permanent enters without being cast | A computer player's sunburst permanent that enters without being cast gets two counters; it should get none. The cards are automatic because the normal cast is right; only this case is wrong. | 9 | Skyrider Elf, Woodland Wanderer, Tajuru Stalwart, Crystalline Crawler | |
| 62 | Astra | `divide` on triggers, activated and loyalty abilities, and with restricted targets ("divided as you choose among target creatures") | Arc Mage: {2}{R}, {T}, discard a card: 2 damage divided among one or two targets. Today `S:divide` works on spells only and allows any target. | 62 | Aerial Volley, Angel of Salvation, Arc Mage | `divide` |
| 63 | Astra | Blink with a chosen target on triggers | `rbi` returns the trigger's subject instead of the exiled target. The four cards use `e,1,,FLT.oth`, which works for people; the computer player finds no target for `e` with a filter and leaves the ability idle. | 4 | Felidar Guardian, Wispweaver Angel, Thassa, Deep-Dwelling | `rbi`, `e` |
| 64 | Astra | `sj` ("that creature") on spells and activated abilities means the target chosen earlier in the same ability | Burning Cloak on a 2/2: it gets +2/+0 and is dealt 2 damage. Today nothing is dealt; only `sj,f` and `sj,h` fall back to the target. | 2 | Burning Cloak, Embrose, Dean of Shadow | `sj` (effects.js) |
| 65 | Astra | "Return all … cards from your graveyard to your hand" | `h` returns a number of chosen cards. Metallurgic Summonings with three instants in the graveyard returns all three. | 7 | Creeping Renaissance, Metallurgic Summonings | `h` |
| 68 | Astra | Triggers that return ~ from your graveyard to your hand | The op `i` fires only while ~ is on the battlefield, so Squee bounced itself from the battlefield at upkeep and never came back from the graveyard. `c.gR` covers only `bre` (to the battlefield). Suggestion: let `i` (or a new `bre,h`) work from the graveyard like `bre`. The cards ask until then. | 22 | Squee, Goblin Nabob, Ovalchase Daredevil, Masked Admirers, Spit Flame, Deathless Knight | `i`, `bre` |
| 69 | Astra | Populate after another target in the same spell | Forge comparison: Sundering Growth destroyed Darksteel Ingot and then made a token copy of the Ingot, although you had no creature token. `cp,T` seems to take the spell's first target when it has none of its own. The two cards ask until then. | 2 | Sundering Growth, Trostani's Judgment | `cp` |
| 70 | Astra | "This ability triggers only once each turn" on an ability with two parts | `o1` marks the source when the first part checks it, so the second part of the same ability fails. Academy Wall draws but never discards (Forge comparison). Suggestion: check `o1` once per ability instance, not per entry. The cards ask until then. | 12 | Academy Wall, Aurelia, the Warleader, Fang, Fearless l'Cie, Joel, Resolute Survivor, Whispering Snitch | `cond o1` |
| 71 | Astra | Infect on damage outside combat | Poison counters come only from combat damage (combat.js). Fallen Ferromancer's ability made the target player lose life instead of getting a poison counter. The card asks until then. | 1 | Fallen Ferromancer | `K`, `hurt` |
| 72 | Astra | `gsh` skips every other card for the computer player | Perpetual Timepiece: it moves cards while looping over the live graveyard, so with Lightning Bolt and Runeclaw Bear in the graveyard only one is shuffled back (Forge comparison, found by the comparison thread). Loop over a copy of the list. | 1+ | Perpetual Timepiece | `gsh` |
| 73 | Astra | `sp` ("its power") after ~ was sacrificed as a cost | Wall of Limbs with power 0 makes the target lose 2 life; `numAI` falls back to 2, probably because `it.sac` is missing. The same family differs in Forge for Aerie Ouphes, Flame Elemental, Skarrgan Skybreaker, Voldaren Thrillseeker and Stalactite Stalker (damage or -X/-X equal to the sacrificed creature's power). Use the power the creature had when it was sacrificed. The same holds for counters on ~ (`qc`): Vile Requiem, Serra's Liturgy and Rumbling Crescendo destroy one permanent with no verse counter. Cause found by the comparison thread: `payAbil` ignores the result of `sacr(i)` for "sacrifice this", so `u` stays null. All 32 cards with `s` in the cost and `sp`/`qc` in the amount ask until then. | 6+ | Wall of Limbs, Aerie Ouphes, Flame Elemental, Stalactite Stalker | `sp`, `numAI` |
| 74 | Astra | Count of Auras / Equipment attached to a permanent | "~ gets +2/+2 for each Aura attached to it", "Each creature you control gets +2/+0 for each Equipment attached to it", "for each Equipment attached to ~, create …". The database writes `aAura.Attached` / `aEquipment.Attached`, which no filter in the engine knows, so these cards ask. Needs a count of the auras/equipment attached to the source (or to each affected creature for anthems). | 20+ | Kor Spiritdancer, Graceblade Artisan, Loxodon Punisher, Bruenor Battlehammer, Kemba, Kha Regent |
| 75 | Astra | Look at a player's hand | "Look at target player's hand." / "When ~ enters, look at target opponent's hand." as a pure information effect: show the hand to the controller (in online play only to that seat). No effect exists; with it the reader can write it in one line. | 7 | Clairvoyance, Talas Explorer, Peek |
| 76 | Astra | Shuffle a graveyard into its owner's library | "Target player shuffles their graveyard into their library", "Shuffle your graveyard into your library" (Feldon's Cane, Elixir of Immortality also shuffles ~ in). | 8 | Reminisce, Clear the Mind, Feldon's Cane, Elixir of Immortality |
| 77 | Astra | "As ~ enters, choose a color" | A chosen color stored on the permanent, readable by its abilities ("Add one mana of the chosen color", protection from the chosen color, spells of the chosen color cost less). Like `N:cct` for creature types. | 12+ | Coldsteel Heart, Paradise Mantle, Prismatic Strands, Big Apple, 3 a.m. |
| 78 | Astra | "Activate only as a sorcery" (`?srs`) checked again after the cost is paid | `queue()` checks `srs` after the cost. If the sacrifice in the cost starts a trigger, the stack is no longer empty and the ability is dropped although the cost is paid. Seen with Cauldron of Essence and Implement of Malice/Ferocity (found by the comparison thread). Check `srs` only on activation. About 98 automatic cards have this shape; they still count as automatic because the common case works. | 98 | Cauldron of Essence, Implement of Malice, Implement of Ferocity | `queue`, `srs` |
| 79 | Astra | `R` with a counted amount (`nLand`) counts again on each loop | Boundless Realms fetches too many basic lands: each fetched land raises the count. Count once before the loop. | 1+ | Boundless Realms | `R` |
| 80 | Astra | Changelings and creature types in `coa` and `hh` | Coat of Arms ignores changelings (Universal Automaton should get +6/+6 with six other creatures). Bonds of Faith doesn't treat a changeling as a Human. | 2+ | Coat of Arms, Bonds of Faith | `coa`, `cond hh` |
| 81 | Astra | Deathtouch granted by an earlier part of the same spell in a fight | Undercity Uprising: creatures you control gain deathtouch, then your Grizzly Bears fights Hill Giant; Hill Giant survives with 2 damage. | 1+ | Undercity Uprising | `F`, `B` |
| 82 | Astra | Conditions of a spell's later part read before its earlier part resolves | Decommission destroys your own Gilded Lotus but revolt doesn't count it; Clear the Stage still returns a card after -3/-3 took your only 4-power creature below 4. Read the condition when that part resolves. | 2+ | Decommission, Clear the Stage | `cond rvt`, `cond ctl` |
| 83 | Astra | Colour and timing overrides on copies and animated lands | Forge comparison, precon cards: Lazotep Quarry's copy keeps the original colour (should be a black Zombie), Benthic Anomaly's copy is red (should be colourless), Emergent Sequence's Fractal land has no colour (should be green and blue; `fractal()` writes `0~0~~Fractal` without the colour field of `anv`), Kari Zev's Ragavan stays until end of turn instead of being exiled at end of combat (`O,…,ax`). | 4 | Lazotep Quarry, Benthic Anomaly, Emergent Sequence, Kari Zev, Skyship Raider | `cpg`, `ben`, `fractal`, `O` |

## Status for the next card-learning session (2026-12-22, late night)

- Finished data: 17,116 of 34,056 cards fully automatic (50.3 %); text reader alone 16,077 of 33,161 (48.5 %).
- Read since the last status: activation limits (`N:limit,<activation>,twice|exhaust|power`, requests 32/41), "~ enters prepared" (`N:prepared`, 36; the card asks unless its spell face is automatic), wither on spells (`N:wither`, 50), sunburst, reinforce (`yCOST|:P,N,T`), "target player draws N and loses N life" (`L,N,U`), "return up to N target … to their owners' hands", "deals N damage to each of (up to) two targets", counted self bonuses with size, sign and "other" (`-hn*4`, `nGoblin+-1*2`).
- Lesson: when the text reader starts to read a sentence that only Forge's translation read before, merge.js keeps the database's version of that ability, which may be lossy (lost minus, one target instead of two, T instead of U). After a new pattern, diff the finished data against the Forge reading (`learn` with `forge-hook.js`) for every card in `forge.json`; today's patterns were checked this way and the gaps fixed in merge.js. A hand or keyword ability added by the reader needs the full trigger in `ab.tr` (e.g. `y2W|`, not `y`), or merge.js drops it while counting the card as read.
- Still open, needs the engine: requests 60–77 (74 attached Aura/Equipment counts, 75 look at a hand, 76 shuffle a graveyard into a library, 77 choose a color). Also missing: "activate only before attackers are declared", "enchant artifact or creature", multi-target pumps ("up to two target creatures each get +1/+1"). The remaining single-sentence tail is 3–12 cards per sentence, mostly keywords the engine lacks (cipher, conspire, specialize, learn, double team, amplify, phasing).
- Tools: `node tools/coverage.js`, a debug copy of merge.js that prints the gate per card (replace `un=1;gs['KEY']` with a print), the before/after diff of `src/cards.txt` columns 1 and 8–10. `tests/sc-forge.js` now skips translated cards the reader reads alone.
- Known approximations: Soul Link (lifelink instead of the aura controller gaining), Tranquil Frillback (modes by payment count), A-Blood Artist (targets a player, text: an opponent), A-Dueling Coach (both counters on one target), Black Panther (any other target can be itself), Noxious Gearhulk (gains life even when the target is indestructible).

## For Astra to review

- `src/engine/checkpoints.js`, `checkLosses`: returns `losers.some(([p])=>p.dead)` instead of `true` when someone would lose. With Platinum Angel ("You can't lose the game") the player stays alive, nothing changes, and the old `true` made the state-based loop repeat until "SBA did not stabilize". Please confirm this fits the deferred SBA design.

## Engine changes made from card learning before the no-engine rule

Ported into the split engine; each has rule tests in `tests/sc11.js`.

- `mana.js`: `noAct` (lands that can't be activated); mana flag `z` (Cinder Marsh family: tapped for colored mana, doesn't untap next untap step) via `fz` in `planP`/`payPlan`.
- `casting-costs.js`: target filters `tg`/`tq` on costs.
- `zones.js`: `olz` event (a card left your graveyard this turn, for conditions such as "if a card left your graveyard").
- `stack.js`: `ctrOk` checks counter filters again on resolve (Spell Snare, Mental Misstep).
- `advance.js`: `hsMax` (maximum hand size changes) used by the end step.
- `exports.js`: exports needed by the learning tests.

Since 2026-12-22 card learning changes no engine files; new needs go into the table above.
