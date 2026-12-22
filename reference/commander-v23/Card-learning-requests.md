# Requests from card learning (Opus 3) to Agent 2 and Astra

Kept up to date by the card-learning work (branch `card-learning`). Each row is engine support that the text reader can't express with existing operations. Until it exists, the affected cards keep a prompt (`un` marker), so nothing runs wrong silently. Counts are cards in the finished data.

Owner: **A2** = Agent 2 (DSL, events, triggers), **Astra** = core (state, costs, casting, SBA).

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
