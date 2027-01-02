# Engine quality control

Review notes for engine extensions, kept for the later audit. Every pull request that changes `src/engine/` is checked before it is merged: current main integrated, interactions with existing cards, positive and negative tests, person and computer paths, full test run.

## Review of requests 54–90 (main at f2ec8de)

All existing tests passed before the review. These defects were not covered by any of them. Tests: `tests/sc-engine-review.js`, `tests/server/engine-review.test.mjs`.

| Area | Defect | Rule | Now |
|---|---|---|---|
| 90 `wk` | Blood Money created a Treasure for destroyed tokens too. | card text | `wk` counts tokens. New amount `wkNontoken` for "each nontoken … destroyed this way". |
| 85 counter spells | With an illegal counter target the whole spell was dropped, although another target was legal (Lost in the Mist, Essence Capture, Trap Essence, Suffocating Blast). | CR 608.2b | The rest resolves when the spell has another target. |
| 85 counter triggers | A trigger or ability whose only target was gone still did the rest. | CR 608.2b | It does nothing. |
| 85 `tm` after `C` | An uncounterable spell gave no mana value, so the second part was skipped. | CR 608.2c | The spell's values are read although it stays on the stack. |
| 85 "unless its controller pays" | On activated and triggered counters a person was never asked to pay (Cursecatcher, Spiketail Hatchling, Judge's Familiar and 11 more). | card text | Same payment prompt as for counter spells. |
| 85 activated counters | The cost was paid although no spell could be targeted. | CR 602.2b, 601.2c | Not offered without a legal target. |
| 85 "counter that spell" | Counterbalance, Nether Void, Ice Cave and similar manual cards began to counter any spell, ignoring their conditions. | card text | Manual again. |
| 71, 81 | Deathtouch and infect of a token were ignored outside combat. Deathtouch had worked before. | CR 702.2, 702.90 | Tokens count like cards. |
| 84 entry record | The record of entered permanents sent the name of a face-down creature to every seat. | hidden information | Masked for other seats; filters see a face-down 2/2. |

## Open risks

- `rbi` prefers the earlier target over the trigger's subject (63). A death trigger that first targets something and then returns the dead card would return the wrong one. No current card has this shape. Encode such cards by hand or keep them manual.
- An additional target of a counter spell is recognized by its operation (`otherCounterTarget` in stack.js). `I`, `Q`, `L`, `D` and `O` with `T` count as "its controller", because the card data uses them that way. A counter spell with a real target player would be dropped too early.
- `etc`/`etn` count what entered. They don't separate "created" from "entered".
- The Forge comparison of 18 affected cards showed no difference (3 passed, including Blood Money; 9 partly; 6 unverified). It can't target spells on the stack, so counter spells and abilities are covered only by our own tests and the card texts.

## Review of requests 91–100 (pull request 4)

In `main` since the head 0f542c1. The points of the first review (Genesis, mana riders, Living Death) are fixed and tested. Checked in addition: two copies of Genesis, Living Death with Rest in Peace, commanders and a stolen creature.

- `lateGate` (condition and cost on resolution) applies only to triggers with `inGY`. Other "you may pay" triggers still take the payment as before.
- Only when every effect of the trigger waits on the stack (`lateOk`), so a graveyard trigger with a manual part keeps the old order.

## Review of requests 103 and 104 (pull requests 6 and 7)

Both were fixed after the first review and are in `main`. The two branches were merged together, because they add code at the same places.

- `epm` does only draw, discard, gain life and mill for a person. Every other operation is a manual prompt that shows the shorthand (for example "w 1") instead of a sentence.
- A computer player answers `epm` with an estimate (value of its hand against the average of its library). It says no if the draw would empty its library.
- Not compared with Forge, because no card uses these operations yet.

## Review of pull request 8 (follow-up to 91–100)

In `main` since the head beed9eb. A computer remembers the creature it taps, so stun counters land on it, and it respects protection. "Tap and stun" on a cast trigger is one ability (Galvanic Giant, checked for a person and a computer). Second Chance has its life condition and its sacrifice.

- Open, not new: for a triggered ability the server accepts any card as the target (`tc` in `ui-commands.js`). The page only offers legal ones, but a changed client could tap its own creature for "an opponent controls".

## Fixes from an online round (2026-12-23, main at 6b63b13)

Tests: `tests/server/round-feedback.test.mjs`, `tests/u-online.py`.

| Area | Defect | Now |
|---|---|---|
| Modal abilities online | The server read the option numbers of `mo` as card ids and refused every choice, for all 301 cards with a modal triggered or activated ability. | Option numbers are checked as such: valid, each once, no more than offered, or within the pawprints. |
| Land limit | `land` never checked `landMax`; only the button's label changed. | CR 305.2: the command is refused past the limit, for people as for computers. "Straight onto the battlefield" stays for effects done by hand. |
| Log | A resolved ability that only draws, searches or gains 1 or 2 life left no line. | `abilityLog` in stack.js writes the public changes (life, hand size), never card names. |
| Triggers of others | The source and what set it off were not sent while the player chooses. | Sent if they are on the battlefield; aimed abilities stay visible for two seconds. |

Open: conceding is only possible when the seat has a decision; leaving the table always works.

The table page before an online game showed only card backs for the other seats: the `room` message now carries `cmd`, the commanders' names (public in the game), worked out on the server exactly as the game deals them. A random deck of a computer opponent stays secret. Pictures that arrive while someone types are drawn at once, and a half-written chat line survives changes at the table.

Second check of these changes (936bb80 and f36dc7b): build identical, 40 rule test files, 272 server tests, u1–u8, `u-target`, `u-online` and `nd.js` pass. No defect found. The new log line names a face-down permanent only as "Face-down creature". Open, not new: "you may choose the same mode more than once" (Confluences) allows each mode only once (`mo` in `ui-commands.js`). Mystic Confluence counts as automatic although this is missing.

The "Moment!" bar and the bar of an effect that runs by itself stood still for players whose system asks for reduced motion, because the rule against animations also hit countdowns. Both are exempt now. After a reconnect in the middle of a window the bar shows the time that is left.

Arrows and the rings around affected cards now have the seat colour of the player they come from (they were grey for everyone else, red when they hit you, gold while waiting). Every arrow has a label.

Combat without attackers: a player can now go to combat in their main phase even if no creature can attack (small button "To combat", or a click on "Combat" in the phase line), so abilities at the beginning of combat trigger. After the second main phase there is no way back.

Power and toughness can be set by hand in the "More …" menu of a creature (`CM.pt`, `setStats` in characteristics.js). The value is a base (layer 7b): counters and bonuses added later still count. Everyone sees it in the log.

The card label "by hand" now reads "partly automatic" when at least part of the card runs by itself. Only a card on which nothing runs keeps "by hand". The strict check behind it (`manual` in ui-cardtext.js) is unchanged.

Sagas (CR 714): a finished Saga stayed until its controller's next first main phase and then went to the graveyard without counting as sacrificed. It is now a state-based action (`finishedSagas` in triggers.js): sacrificed at the final lore counter, but not while one of its chapter abilities waits, is on the stack or asks for a choice. Lore counters from any source (Satsuki, Keldon Warcaller, proliferate, by hand) are chapter counters now, each number reached triggers, and Doubling Season applies. Counters "on each" or "on target" can go on the noncreature types the card names (`ctOn` in targeting.js). Tests: `tests/sc-sagas.js` (final chapter of every Saga in the card data), `tests/server/sagas.test.mjs`. Open: "read ahead" (choosing the first chapter) is not supported.

Check of the Saga change (df0b1e9): one regression, fixed. Since `ctOn`, a counter with the filter `Artifact` may go on a noncreature artifact. The 23 modular cards used that filter for "target artifact creature", so a computer put the counters on The Great Henge, for example (a person could choose it before, too). `merge.js` now writes `Artifact.Creature`. Test: `tests/sc-modular.js`. For new card data: write `.Creature` when the text says "artifact creature", "land creature" or "enchantment creature".

Targets while casting (CR 601.2b–c, 608.2b, 707.10c; version 24.0): a person chooses modes and targets of an instant, sorcery or Aura right after casting it, before anyone can respond (`announce`, `announceAnswer` and `announcedChoices` in stack.js). `it.fx` carries the targets, so every seat sees them; `it.ann` holds the other answers. A spell without a legal target left does nothing. Copies keep modes and targets, and their controller may choose new targets at once (`announceCopy`). Choices that the card text does not call a target (`untargetedChoices`, built from the texts in build.cjs) stay on resolution. A computer opponent names the host of an Aura when it casts it. If a seat changes hands while casting, `finishCast` completes the choice. Tests: `tests/server/announce.test.mjs`, `tests/sc-aura-target.js`. Open: divided damage and `targetLess` keep their own dialogs; numbers for an effect (not X) are still asked on resolution.

Life changes on the table (version 24.1): `hurt` notes the last twelve losses in `G.lh` (`lifeNote` in zones.js: player, amount, source, whose it was). New callers of `hurt` pass the controller of the source as the last argument `by`; without it the loss counts as the player's own cost and gets no banner. `lifeMarks` in ui-board.js shows the difference to the last view, so life changed by hand appears too. Test: `tests/server/life.test.mjs`, `tests/u-online.py`.

Check of versions 24.0 and 24.1 (c1c3b89 and e1da7ec): build identical, 44 rule test files, 290 server tests, u1–u8, `u-target`, `nd.js` and the soak test pass. In a trial a person cast each of the 3,857 automatic instants, sorceries and Auras once and answered every choice at random: no exception, no choice asked twice, every card ended in exactly one zone. Two defects found and fixed in version 24.2:

- `k` and `rsk` were missing in `announceOps`, so seven spells (Rescue, Narrow Escape, Risk Factor …) asked for their target on resolution. "Return a creature you control" without "target" (Time Wipe) still waits for the resolution (`untargetedChoices`, letter `k`).
- `k` without a filter means a land. The text reader wrote it for "a permanent you control" too, so Kor Skyfisher and about 20 other cards could only return lands. It writes `Permanent` now, and `,,o` for "another", which the choice of a person did not respect before. For new card data: always give `k` a filter. Test: `tests/sc-return-own.js`.

## Review of pull request 9 (requests 94, 96, 98, 99, 101, 105–110)

Checked at 675126d and merged as version 24.3. All 26 cards were compared with their text; Curses were tried with a person attacking (own Curse and somebody else's), Roon with a token and a commander, Steel Hellkite with and without a hit, Profane Command with X. Two defects, fixed with the merge, tests in `tests/server/learning-94.test.mjs`:

- `xs` followed by `rbi` in a cast trigger or ability also worked on a source that had died in response: it came back from the graveyard (Ojutai Exemplars, before that already Flickering Spirit). `xs` compares the `objectId` now and `X.lostSource` stops the `rbi`.
- A person could skip a target of Decimate although each one is required. `dropTr` refuses that for `N:allTargets`.

Open: a computer player never activates Mirror Entity, because `fxScore` gives `bpt` for all creatures no value.

## Review of pull request 10 (requests 111–116)

Checked at 221d400 and merged as version 24.4. All 135 changed cards were compared with their text. Tried with a person: Trygon Predator at a table of four, a disturbed creature that dies or returns to the hand, Serra Avatar as a commander, a stolen Worldspine Wurm, a fetch land at 1 life. An attack with 250 creatures per player takes about as long as before. No defect in the package.

Closed with this merge: the server accepted any card as the target of an effect, so a changed client could destroy another player's artifact with Trygon Predator. `tg`, `tc` and `pk` in `ui-commands.js` now check the pick with the same functions that mark the choices on the page (`okT`, `cand`, `multi`). Not checked: redirecting a spell (`rt`), moving counters (`mc`), players as targets (`tp`) and cards picked from a list. Small gap: abilities that backup hands on ("artifact that player controls", Joven and Chandler) are not limited to that player.

Shared combat windows (version 24.5): `openSeats` in ui-online.js lists every seat that may decide now. It has more than one entry at combat stops (`sharedStop`) and while several players block; everything else, including responses to something on the stack, still goes seat by seat in turn order. Engine and interface keep reading the first block prompt and the first seat of a stop: `faceTo(seat)` puts the seat's own one there before its command and for its view. Every seat has its own `decisionId`, which stays valid while the others pass or block. `G.cpass` holds who passed for the combat; `priorityWindow` clears it when something new goes on the stack. Tests: `tests/server/combat-window.test.mjs`, `tests/u-online.py`, `tests/server/soak.mjs`.

Stops for one combat: `G.cstop[seat]` has bits 1 before blocks, 2 before damage (also between first-strike and regular damage) and 4 after damage; a window carries its bit as `cs`. `openWindow` and `settleWindow` in priority.js decide who is asked. If someone holds the game there, the window has `ord` and `sharedStop` leaves it to turn order. Set with the command `stops` and `{c: bits}`; other seats don't see them; `combatDone` deletes them.

Blocked attackers (CR 509.1h): `isBlocked(cb, a)` in combat.js answers whether an attacker is blocked. `a.bk` on its entry in `G.cb.atks` is set once the blocks are final (`fixBlocks`). Never ask `G.cb.bl[id].length` for that: blockers that leave are taken out of the list, which let blocked attackers through until 24.5.

Tools by hand: `byHand` in ui-commands.js says which commands go past the rules. Online the server refuses them while `G.op` is missing, and the page leaves their buttons out (`btnOff` in ui-board.js). A new command that changes the game without the rules belongs into `HANDS`. Effects marked `?` can therefore only be carried out with operator mode on. Not covered: `srch` and `peek` with `fx` still trust the page, as before.

Operator mode (version 24.5): `server/operator.js`, in one scope with engine-host.js; panel in `src/ui-operator.js`. One command `op` with `{k, …}` that only the host may send (lobby.mjs) and that needs no decision number. It runs in `tableStep` like every command, so a rule question it raises is replayed through `CM.op`. A card must be visible to the operator's seat (`VIS`). A refused change restores the state before it. `G.opPause` stops `drive()`, the clocks and all other commands. "Step back" keeps 15 copies of `G` in memory, each taken before a command of a player or the operator. New state on `G` that belongs to the seats and not to the game has to be added to the `keep` list there. Tests: `tests/server/operator.test.mjs`, `OPERATOR=1 python3 tests/online.py`, and random operations in `tests/server/soak.mjs`.

## Review of version 24.5 and pull request 11 (requests 117–119, 121, 123)

Version 24.5 (365957f, shared combat windows, blocked attackers, operator mode): build identical, no defect found. Checked in the code: only the host may send `op`, a card hidden from the host can't be reached, the stops of one seat are not in the views of the others.

Pull request 11, checked at 1fa7595 on top of 24.5 and merged as version 24.6. The crash it fixes came in with pull request 10 (24.4): `noAttack` looked up a card name that copies of custom tokens don't have. All changed cards without an open part were read against the encoding, and a person paid the new costs of 26 permanents once each: nothing was paid twice, no source stayed behind. 3,879 instants, sorceries and Auras were cast with random choices, without an exception. With the merge:

- Thornbite Staff gave islandwalk (`w`) instead of "Whenever a creature dies, untap this creature". This was older than the pull request. `N:ga,X,…` only grants activated abilities, so the trigger sits on the Staff: `dA=Creature:enx,u`.
- The tests for request 119 put creatures onto the table by hand, which needs operator mode online since 24.5. They set `G.op` now.

Repeated modes are known only for cards with `N:mx,n,r` or `ru`. A new Confluence needs that third value, otherwise each mode counts once.

## Check of version 24.7 (card-learning in `main`)

Checked at e60a107. The engine is unchanged; new are the card rules, the text reader and tests, plus a guard in `server/app.mjs` for a database that is already closed. Build identical, all rule test files, 365 server tests and u1–u8 pass. The corrections of 24.6 (repeated modes, Thornbite Staff) are still there.

Of the 1,999 newly automatic cards, a person cast the instants, sorceries and Auras, and 1,196 permanents were cast, their activated abilities used and their triggers fired: no exception and nothing left waiting. Cards whose text and encoding looked different in a search, and 75 random ones, were read against the text. No wrong rule found.

Decided by the repository owner (2026-12-23): it stays this way. "You may draw a card" and "you may mill …" run without a question on about 65 cards (Mesa Enchantress, Consecrated Sphinx, Mineshaft Spider; new: Crawling Sensation, Kithkin Mourncaller). It matters when the library is almost empty or nobody wants to mill. A question at every draw would be worse.

## Review of pull request 12 (requests 120, 122 partly, 124–130)

Checked at 59989f3 and merged as version 24.8. The 60 newly automatic cards were read against their text; none that ran before asks now. Tried with a person: Sneak Attack (used and declined), Cauldron Dance with both creatures, The Locust God and Otherworldly Journey with commanders. One defect, fixed with the merge, tests in `tests/server/learning-124.test.mjs`:

- `nes` followed the card into any zone. A commander that died and went to the command zone was offered back at the end step, for Avacyn, Angel of Horror even onto the battlefield without paying. `planEndStep` accepts only the same permanent (`objectId`), the card in the graveyard (`J`) or the card that the effect exiled (`Z`).

Open: `bpt,…,A` still has no value for a computer player (request 122). A `nes` for a card that left the graveyard and came back there before the trigger resolved would still follow it.

## Check of version 24.9 (47 more cards from card-learning)

Checked at 32926d5. Only card rules, translated Forge data and tests; the engine is unchanged. Build identical, all rule test files, 380 server tests and u1–u8 pass. The 45 newly automatic cards the comparison found were read against their text, Warstorm Surge was played with a person: no wrong rule found.

## Check of version 24.10 (sound effects)

Checked at 449960d. Interface only: engine, AI, server and cards are unchanged. The sounds come from comparing the view a player already has, so they give away nothing hidden. Build identical, all rule test files, 380 server tests, u1–u8, `u-online`, `u-target`, `u-hand` and the new `u-sound` pass. No defect found.

## Check of version 24.11 (phone table)

Checked at dbb9a64. Interface only: engine, AI, server and cards are unchanged; the phone layout rearranges what the page already draws and uses the existing commands. Build identical, all rule test files, 380 server tests, u1–u8, `u-online`, `u-target`, `u-attack`, `u-hand`, `u-design`, `u-priority`, `u-sound` and the new `u-phone` pass. `u-target` makes four checks fewer than before: on a phone, lands that cannot be chosen lie behind the "Lands" button, so there is no unrelated land to click; the check still runs at the wide sizes. No defect found.

Version 24.12 (9ada0e1) changes only the commander sound: build identical, `sc-sounds`, `sc-version` and `u-sound` pass.

## Check of version 24.13 (leaving, coming back, host role, memory)

Checked at db58b1b. Lobby, game worker and interface; `src/engine/`, the AI and the cards are unchanged. Build identical, all rule test files, 388 server tests, all interface tests, `online.py` (no hidden card in any message) and 40 seconds of `soak.mjs` pass. `online.py` needed a second run because of the known `#tzm` overlap in the test.

Also tried with the real engine: a standstill in the middle of a computer turn (also asked for twice), a player who leaves for good while the table stands still, operator mode that is paused, stands still and goes to a new host. The new operator sees no hands, the old one can no longer operate, and "step back" keeps the current operator. No defect found.

## Check of version 24.14 (normal printings for card and token pictures)

Checked at d101c7c. Interface and picture ids only: engine, AI, server and card data are unchanged. `src/ids.bin` has exactly one entry per card (34,056) and token (789); 270 cards and 123 tokens have none and are still looked up by name. Build identical, all rule test files, 388 server tests, u1–u8, `u-online`, `u-target`, `u-hand`, `u-design`, `u-phone` and `u-images` pass. No defect found in the game.

`u-images` failed at times on "at most two lookups per second": it timed the requests where the faked Scryfall received them, and the first one arrived late there. The page itself keeps 550 ms. The test now times the requests in the page and asks for at least 500 ms (before: 450 ms); with the limit set to 300 ms it fails as it should.

## Check of version 24.15 (combat summary, passing for the combat)

- CR 510.4: `combatDmg` runs once per damage step, and each run replaced the summary `G.ks`. The rows now live in `G.cb.ks` and the regular step continues them. Damage, life and triggers are unchanged.
- `G.cpass` is now ended per seat (`combatNews` in `priority.js`): by spells, activated abilities and other players' targeted triggers. Before, untargeted triggers kept the pass but still asked at the stack. An untargeted trigger that hurts the passing player ("each opponent loses 2 life") resolves without a question; that is the agreed behaviour.
- Tests: `sc-combat.js`, `combat-window.test.mjs`, new `u-combat.py`. All rule test files, 389 server tests, u1–u8, the table interface tests, `nd.js` and `soak.mjs` pass.

## Check of version 24.16 (tempo "Flowing")

Checked at af2eda7. Interface only: engine, AI, server and card data are unchanged. Build identical; all rule test files, 389 server tests, u1–u8 and the table, phone, menu and sound interface tests pass.

One defect, fixed in 24.17: the saved tempo "On click" was only moved to "Flowing" for settings older than version 3.2 of the settings format. Every browser that has played since version 19 already has 4, so nobody was moved. `u-flow.js` now starts with saved settings as well.

## Check of version 24.18 (47 commanders, PR 14)

Checked at 58ec93f. Build identical; all rule test files, 405 server tests, u1–u9, all table, phone and menu interface tests, `nd.js`, `soak.mjs` and `online.py` pass. The card rules were read against the card texts, and the shared changes (`prot`, `wardPay`, `planP`, `exOk`, `sacr`, `move`, `CAUSE`) were tried with other cards: Treasure, fetch lands, Snuff Out and Fireblast under Yasharn, annihilator and a finished Saga with Sigarda, board wipes and a dying commander with Kalitas and Liesa, two Agrus Kos, copies whose target is gone. No defect in the new commanders.

Found on the way, older than the PR, and fixed: `p`, `P`, `F`, `shc` and `hi` of a computer player picked a new creature when the chosen target was gone (`tests/sc-gone-target.js`).

Open:
- Forge covered 37 of the 47 only partly; those rest on our own tests and the card texts.
- Extra turns keep the turn number (`G.turns`), so "until your next turn" (`held`, goad) does not end in an extra turn, and Moraug's attack count goes on in it.
- Under Yasharn a person can still tap a Treasure by hand. It gives no mana and is not sacrificed, but stays tapped until it is clicked again.

## Check of version 24.19 (requests 145–151, PR 15)

Checked at 03b5a09. The rules of all 109 cards were read against the card texts. Tried in addition, with a person and a computer player: a creature that leaves and comes back after Rise from the Grave, Countermand on a copied spell, Dream Fracture on a spell that can't be countered, three players dying to the same Acidic Soil, a player who is out of the game with Sepulchral Primordial, tokens as "entered this turn", a stolen commander, Puppeteer Clique entering during an end step, a computer player with six storage lands. No defect there.

Found and fixed: X in an activation or a free cast was taken from the browser as it came. With "remove X counters" a tampered browser could send −3 and gain three counters, and 1.5 left half a counter. `wholeX` (`ui-commands.js`) now makes X a whole number from 0 up for abilities, cycling and casting, and the counter cost refuses anything else (`learning-145.test.mjs`).

Open:
- R8 and R9 of Opus 2's second card review (branch `eicler/card-review-2`) are fixed by this package. Its smaller points stay open: Benthic Anomaly and Wheel of Misfortune don't ask people for their choice, Witness Protection keeps the old name, Arcane Denial always draws two.
- Tezzeret, Master of Metal: a person can choose themselves for "target opponent loses life" (−3).
- A computer player doesn't aim "tap and stun" at a creature that is already tapped.

## Check of version 24.20 (card review R10 to R12)

Checked at b170d34. Card data and tests only: Hostage Taker and Gnarled Scarhide now match their card texts, Relentless Dead was right. Build identical, all rule test files and 419 server tests pass. No defect found.

Open:
- `trpay` takes the targets from the browser without a check, and `pk` accepts a target for a trigger that hasn't been paid yet. The page never sends that; a tampered browser could, for example to return a card that doesn't fit.
- R13 (Bred for the Hunt, Oona's Blackguard, Spawning Kraken fire once instead of per creature) found by Opus 2, details in `Card-review.md` on branch `eicler/card-review-2`.

## Version 24.21: engine findings E1 to E8 and E11 of the card review

Found by Opus 2 (`Card-review.md` on branch `eicler/card-review-2`), fixed by Opus 4 at the wish of the repository owner. E9 and E10 were withdrawn. The data finding R57 (Enchant restrictions) is done with E11.

| Finding | Now | Where |
|---|---|---|
| E1 | "+1/+1 counter on target creature" may target any creature, "… you don't control" only an opponent's | `P,n,T,flt,count,d,SIDE` and `ct,kind,n,T,flt,SIDE` (`A` any, `O` opponents) |
| E2 | Protection takes off Auras and Equipment, also when attaching and when the Aura resolves | `repels`, `canHold` (`evaluation.js`), `N:xp,FILTER,self` or `auras` for "doesn't remove" |
| E3 | "Spell or ability an opponent controls" also sees abilities; divided damage of an ability no longer counts as a spell | trigger `zia` (`zi` stays for spells) |
| E4 | A permanent sees its own sacrifice; "another" is the condition `oth` | `sacr` (`zones.js`) |
| E5 | A person picks the spell to copy | `csPick` (`stack.js`) |
| E6 | Card type and side of "target card from a graveyard" | `G,1,FILTER,SIDE`, `gyTargets` |
| E7 | Every card moves on its own when a graveyard is exiled | `G` (`effects.js`) |
| E8 | "Target creature an opponent controls can't block" | `nbl,n,,O` |
| E11 | The "Enchant …" line limits the choice, the computer's host and what the Aura can stay on | `N:K,KIND,CLASS,,,FILTER,SIDE`, `mayEnchant` |

The fields come from the card text: `textScopes` in `learn.js` runs over the database, `rules.js` and cards learned in the browser. Nobody has to write them by hand. Tests: `tests/sc-engine-gaps.js` (32 of its checks fail on 24.20) and `tests/server/engine-gaps.test.mjs` (a person's choices).

Open:
- A plain "Enchant creature" Aura stays on a permanent that stops being a creature (a Vehicle at the end of the turn).
- E1: when one card has both "target creature" and "target creature you control", its counters stay limited to your own creatures.
- E5: the spell is chosen when the copy spell resolves, not when it is cast.
- `zs`, `zsa`, `zia` count each target of a spell or ability separately; a permanent chosen twice by the same spell triggers twice.

## Check of version 24.22 (requests 152–157 and findings R13 to R56, PR 16)

Checked at c9e3fe1. All 690 changed cards were compared with their texts. Tried in addition, with a person and a computer player: Equipment, Aura and pump on one's own creature with shroud, shroud gained in response, Arcane Lighthouse, all opponents with hexproof, a real turn with Howling Mine, Teferi's Puzzle Box and a tapped Mana Vault from three players, The Immortal Sun against another player's planeswalker, hidden cards with the Puzzle Box, the last turn of Haste Magic.

Found and fixed (`sc-learning-152-engine.js`):

| Defect | Now |
|---|---|
| A computer player still put Auras, Equipment and pump spells on its own creature with shroud | `canEquip`, `auraHost(p,i,aimed)`, `prot` in the target choice. An Aura put onto the battlefield doesn't target and may still go there |
| Equipment that moves without a target (`aeq`) was stopped by shroud | only protection stops it (`repels`) |
| "Hexproof from" of Sporeweb Weaver, General Ferrous Rokiric and Breaker of Creation wasn't marked as the keyword, so losing hexproof left it | `N:hxf,FILTER,h` |
| Midnight Oil drew a card and then asked to draw it again; Wave of Terror asked twice | one card, the counters go by themselves; one prompt |

Open:
- Detection Tower: done in package 8 (`nh` hexproof, `nh,s` shroud too).
- `tc` takes any permanent as a target like `trpay` does, without the check that `tg` has. Only a tampered browser sends it.
- "Target opponent" when every opponent has hexproof: a person has to dismiss the trigger by hand.

## Version 24.23: card texts that stopped the page, "+X/+0"

Reported from another project thread: `boardT` in `src/ui-cardtext.js` worked out the wording for counters for every part, so `ctN` failed on parts without a slash. 18 cards with `apc` stopped the page when their text was shown (since requests 145-151, version 24.19). `lgm` without a value (Lich and four others) failed the same way and is older. The checks of 24.19 and 24.22 missed it because the rule tests didn't run the wording code. `tests/sc-cardtext.js` now words every card and token of the database.

Found while checking Drana, Kalastria Bloodchief after a report from play:

| Defect | Now |
|---|---|
| Effects `b` and `p` used the number of the first value for the toughness too when a person's ability resolved (`n??` in `src/engine/effects.js`, since version 14) | the toughness is always read from its own value |
| `okT` let a person aim an activated or triggered `p` only at their own creatures, also when it weakens | `shrinks`: with a negative value any creature without hexproof |
| A computer player used "-0/-X" on its own creature | `weakens`: an opponent's creature |
| After changing the X box the window was drawn again when the box lost the focus, and the first click was lost | X counts while it is typed; test `tests/u-x.py` |

Tests: `tests/sc-weaken.js`, `tests/server/weaken.test.mjs`.

Open: a person's ability that only strengthens "target creature" (Akki Drillmaster and about 400 others) still offers only their own creatures. The data doesn't tell "target creature" from "target creature you control", which 59 rules without a filter mean.

## Check of version 24.24 (requests 158–169, PR 17)

Checked at db03d95, merged with 24.23. All 82 changed cards were compared with their texts. Tried in addition with a person: a siege that is flickered (asks again), Glacierwood Siege, two Academy Manufactors and one with Doubling Season, Midnight Clock with the twelfth counter, Timetwister, Day's Undoing, Thrasios, Oblivion Stone with a fate counter on an opponent's creature, Vorel on an opponent's creature with stun and shield counters, Corpse Augur, Keeper of the Accord.

Found and fixed: nobody could see which word a siege had (now in the log and in the card details); Soul-Guide Lantern showed "undefined" as the text of its second ability.

Open:
- A computer player always takes the first word of a siege.
- The command `land` doesn't check on the server that the card may be played from its zone (hand, or graveyard with a permission). The page never offers it; only a tampered browser sends it, like `tc` and `trpay`. Older than this package.

## Check of version 24.25 (requests 170–173, PR 18)

Checked at c1c4a5b, merged with 24.24. All 203 changed cards and 116 new token lines were compared with their texts; the older token lines are unchanged. Tried in addition with a person: Culling Dais, Golden Urn, the Shrines, Blast Zone and Torch Song (counters of a sacrificed source, same as before), "−X" of Liliana and of Chandra with several X, the emblems of Venser, Rowan, Kaito and Tamiyo together, the X box of a planeswalker on the page. Computer games with random emblems for every seat.

Found and fixed (`sc-learning-170-engine.js`, `u-x.py`):

| Defect | Now |
|---|---|
| The emblem of Tezzeret, Artifice Master took any card: the reader wrote "a permanent card" as no filter | `perm` (`U,b,1,perm`) |
| Sleep with the Fishes lost "tap enchanted creature", because it is now read without Forge and the database lacks that part | rule in `rules.js`, the card is automatic |
| Older: a computer player put Claustrophobia, Dehydration and about 35 other Auras with "doesn't untap" on its own creature | `hostile` counts the keyword `e` |

Open:
- Chandra, Chill of Compliance puts the X stun counters on itself (`ct,stun,x,S`, "it" is the creature tapped before: `Z`). The card is marked as partly manual.
- `tg` accepts a graveyard card that `cand` wouldn't offer; the page sends `tc`, which checks it. Only a tampered browser.
- "It gains haste until end of turn" on a token is a keyword of the token for good (Burn Down the House).

## Check of version 24.26 (requests 174–177, PR 19)

Checked at 87ca3b7, merged with 24.25. All 209 changed cards were compared with their texts. Tried in addition with a person: a source of your choice with an opponent's face-down creature (its name stays hidden, other players only see that somebody chooses), two Urza's Armor and a Sphere of Law together, prevention after untapping a creature that was already untapped, a shield for an opponent's creature. Computer games with decks full of the new cards.

Found and fixed (`tests/server/learning-174.test.mjs`): with a shield against all damage (Endure) and another prevention (Urza's Armor) the player had to choose an order for every single hit, although nothing depended on it. A shield that stops everything and does nothing else now goes first without a question.

Open:
- The manual Fog tool (`G.fog=2`) stays until the end of the turn when a creature in that combat deals damage that can't be prevented.
- Cards put on the bottom "in any order" (Proteus Staff) go there in a random order.

## Check of version 24.27 (requests 178–182, PR 20)

Checked at 7bb84df, merged with 24.26. All 132 changed cards were compared with their texts. Tried in addition with a person: a creature with an Aura and an Equipment of different players phases out, the same-name effects with their own and other players' copies, both searches for a nonbasic land (a basic land is refused as the target), a land that becomes an Island, colors by an Aura. Computer games with decks full of the new cards.

Found and fixed (`tests/server/learning-178.test.mjs`): the source of an "exile until ~ leaves" that phased out in response counted as gone, so the exiled cards came back at once. Phasing out is not leaving, they stay exiled now.

Also fixed (`tests/sc-learning-178-engine.js`): computer players on normal strength add chance to their choices and used abilities that give them nothing, for example they sacrificed Emergence Zone, paid for Distorting Lens every turn and phased out their own creatures before attacking. `idleAb` in `ai.js` leaves out such abilities and, in the own main phase, instants that phase out own permanents. As a response they stay possible.

Open:
- Divine Smite (a black permanent is exiled instead) and Galadriel's Dismissal (with kicker) phase the target out first and then ask about the rest. By then the target is out of reach for the tools by hand.
- Computer players don't use "as though they had flash".

## Check of version 24.28 (requests 183–188, PR 21)

Checked at 5edffd2, which already contains 24.27. All 157 changed cards were compared with their texts. Tried in addition with a person: a copy of a face-down creature (its name stays hidden), Mirage Mirror used twice in a turn, Mirrorform on a planeswalker (the copies have no loyalty and leave), a promise on a creature that is flickered before it dies, Worship, Platinum Emperion with a shock land, Biorhythm with four players. 13 computer games with decks full of the new cards and a look at what computer players do with 14 of them.

Changed while merging: "all permanents phase out" was reported as "sweeps the board" and counted as a board wipe in the statistics; it says "N permanents phase out" now.

Open: nothing new beyond the cards named in the pull request.

## Check of version 24.29 (requests 189–192, PR 22)

Checked at d5238d0, which already contains 24.28. All 90 changed cards were compared with their texts. Tried in addition with a person: Insurrection and Reins of Power with tapped creatures in a four-player game, Donate with a permanent of somebody else as the target (refused), Homeward Path with cards of three owners, Chaos Wand with both answers, Stolen Goods (only its caster may cast the card), Jodah with a legendary spell of a lower and a higher cost, Mirror Box (its owner only), Miirym with a legend, Splinter Twin, Orthion with itself as the target (refused).

Open: cards that stay partly manual and got one automatic part show the whole sentence in their prompt (Krothuss, Ultron). Whoever follows the prompt by hand has to leave out what already happened.

Seen in one of about 95 computer games with the new cards: two copies of Omarthis, Ghostfire Initiate under one player (possible with a card like Mirror Box) trigger each other without end, because its "you may" is always taken. The guard in `advance.js` pauses the game after 1,000 steps. The card is older than this package. A computer player should stop such an optional loop.

## Check of version 24.30 (requests 193–195, PR 23)

Checked at 5ff608d, which already contains 24.29. All changed cards were compared with their texts. Tried in addition with a person: Gonti, Lord of Luxury (nobody else sees the four cards or the exiled one, not even its owner), Stolen Strategy with mana of another color, Fire Lord Ozai (after one card the others stay in exile), Unlucky Witness with a land, Villainous Wealth with several casts, Inside Information (life instead of mana, a land from the library of an opponent), The Key to the Vault, Ulamog against the third player of four, Intet leaving the battlefield.

Open: the commands `cast` and `land` still don't check whether a card may be played from exile (only the interface does). That matters for a tampered browser only.

## Version 24.31: engine findings E12, E13 and R62 of Opus 2

| Finding | Fix |
|---|---|
| E12: loyalty abilities, equip and reconfigure at any time | `sorceryTimed` in `abil1` (`actions.js`) asks the condition `srs`. `N:ist,q` (equip) and `N:ist,L` (planeswalkers; `L,S` only this one) lift it: Leonin Shikari, Forge Anew (`N?my:`), Teferi, Master of Time, The Wandering Emperor (`N?entn:`, new condition "entered this turn") |
| E12, R62: level up, outlast, station, craft, scavenge, encore | `textScopes` in `learn.js` adds `?srs` from the keyword line, for the card data and for newly learned cards |
| E13: reconfigure stays a creature | `N:rcf`: while attached no creature and no creature types (`attachedView` in `copy-text.js`). `a…\|?srs&att:una` takes it off for the same cost |

Tests: `tests/server/sorcery-speed.test.mjs` (a person, all fail with 24.30) and `tests/sc-sorcery-speed.js` (computer players). 80 cards have new data; Leonin Shikari is automatic now.

Open:
- The emblem of Teferi, Temporal Archmage and of Teferi's Talent and the spell Jace's Machinations (planeswalkers at any time) are text for the player only, so the engine refuses those abilities at instant speed. They need an emblem or effect that carries `ist,L`.
- Forge Anew's free first equip each turn is still done by hand.
- Computer players don't take a reconfigured card off again and don't use equip or loyalty abilities in the turn of an opponent, even where a card allows it.

## Check of version 24.32 (requests 196–198 and findings R58–R61, PR 24)

Checked at 6bd9ca8 and c2860b5 (the same with 24.31 merged; one conflict in the list of operations in `stack.js`). All 146 changed cards were compared with their texts. Tried in addition with a person: Cruel Fate (only the caster sees the five cards), Delver of Secrets with a card that doesn't fit (stays secret) and one that does, Krark's Thumb with equal and with different coins, Goblin Archaeologist with and without an artifact, Vengevine.

Changed while merging:
- A free "you may" that waits on the stack (`~|`) asked "pay ?"; it asks "use its ability?" now.
- Transmute has its sorcery timing (`textScopes`), since `cycle` looks at conditions now.

Open: an ability that needs a target for its winning branch (Goblin Archaeologist) can be activated without one; nothing happens then. That is how all abilities with targets behave.

## Check of version 24.33 (requests 199 and 202–205, PR 25)

Checked at e776711. All changed cards were compared with their texts. Tried in addition with a person: Anointer of Valor, Asgardian Inspiration, Baeloth, Breena, Cunning Rhetoric, Najeela, Time Warp on an opponent. 41 computer games with the new cards ran without errors.

Changed while merging, each with a test in `learning-202` or `sc-learning-202-engine.js`:
- Asgardian Inspiration never came back: `dn` was only looked for on the battlefield. Cards in the graveyard hear it now (`dmgEv`).
- "Until the end of your next turn" was counted from the active player. In the extra turn of somebody else that gave the others too much time; it counts from the normal order now (`orderSeat`, `G.xt`).
- Single Combat and Jace, Architect of Thought ended a turn too early when somebody took an extra turn, since extra turns count in `G.turns` now (`extraTurnWindows`).
- Baeloth: "goaded attacking or blocking creature" was read as "goaded attacking, or any blocking creature" (`learn.js`), and a creature that dies while blocking was not recognized as a blocker (`wb` in `move`).

Open: E14 ("only once each turn" counted per card) and R63 to R65 are taken by Opus 3. R66 is not assigned yet.

## Check of version 24.34 (requests 206–208, E14, E15, R63–R66, PR 26)

Checked at 7324dbe. All changed cards were compared with their texts.

Changed while merging:
- `producible` (Reflecting Pool) looked only at the printed mana of a land. It also knows mana abilities with a cost of their own (Gemstone Mine, the storage lands, Nykthos), Auras like Evil Presence and Chromatic Lantern (`sc-learning-206-engine.js`).
- **E15** (interface, our part): `okT` lets a person choose any creature for `p`. About 60 cards say "target creature you control", which the data did not carry; `merge.js` adds the filter `mine` (or `mine.oth`) from the text, a few hand rules were completed (`tests/server/pump-targets.test.mjs`). One assertion of `weaken.test.mjs` had pinned the old limit (Alaborn Veteran only on own creatures, against its text); it now checks the opponent's creature.
- Blood Tribute gained the life also without its kicker. It is only counted when kicked; the kicker itself (tapping a Vampire) stays by hand.

Open: "another target permanent gains indestructible" (Aegis Angel, Kyodai) offers creatures only.

## Check of version 24.35 (request 209, R11, R67–R74, PR 27)

Checked at 7d25aef. All changed cards were compared with their texts. Tried in addition with a person: Vile Consumption paid and declined, Snake Umbra with a damage ability, Harmonic Sliver of an opponent, Teleportation Circle, Tavern Brawler, Gandalf, Ruin Ghost.

Changed while merging:
- `e,1,,Land` (Ruin Ghost, Gandalf) found no target, because flicker left out lands for people and computers. Fixed in `ui-board.js` and `targeting.js`, with tests.
- Gandalf, Shadow's Foe flickers up to three lands and they return tapped; the data did one. It asks now.
- Tavern Brawler: the bonus from the exiled card has no number in an upkeep trigger. It is not automatic any more (`grantRule` in `learn.js`).

Open: Displace and Illusionist's Stratagem ("up to two target creatures") flicker only one, although they are automatic. "Combat damage to a player or planeswalker" (Storm the Citadel, Sygg) covers the player only.

## Check of version 24.36 (requests 210 and 211, R75–R77, PR 28)

Checked at f903f8a. All changed cards were compared with their texts. Tried in addition with a person: Ghostly Flicker, Ephemerate and Cloudshift on a creature owned by someone else, forbidden targets for Cloudshift and Brago, lifelink in a fight and with Chandra's Ignition, Emissary of Hope and Citadel of Pain against one of several opponents, Contact Other Plane.

Changed while merging: a restriction that stands before a dice table was lost. Loathsome Troll could be activated on the battlefield instead of from the graveyard, Wizard's Spellbook at any time. `learn.js` now puts the rows before "Activate only …" (`sc-learning-210-engine.js`).

Open: a person may choose fewer than "two target" permanents (Ghostly Flicker, Gone Fishing, Temporal Tribulation say exactly two).

## Check of version 24.37 (requests 212–215, R78–R81, PR 29)

Checked at 01a69ba. All changed cards were compared with their texts, the doublers also with their official rulings. Tried in addition with a person: Torpor Orb, Yarok and Panharmonicon with riot and Clone, Soul Warden of an opponent, Teysa with single and mass deaths, Another Chance, Grim Reaper's Sprint, Raph & Leo, Storm the Citadel against a planeswalker.

Changed while merging (`triggers.js`, `zones.js`, tests in `sc-learning-212-engine.js`):
- Teysa Karlov and Drivnod did not double triggers of their own death or of what died after them in the same event. They look back now (CR 603.10a). The same for Hushbringer, which was a known limit of the pull request.
- Riot is a choice while the creature enters. Torpor Orb took it away, Yarok and (before this version) Panharmonicon gave it twice.

Open: "for the first time each turn" is stored like "only once each turn" and isn't doubled (Desert Were-Worm, Raphael). With Panharmonicon a person is asked twice what a Clone copies. Reductions don't lower the X part of a cost, and alternative costs ignore reductions (`costOf`).

## Check of version 24.38 (requests 216–219, PR 30)

Checked at 80d5ab7. All changed cards were compared with their texts, and `costOf` was read together with every place that uses it. Tried in addition with a person: evoke, overload, morph, flashback and a free cast from exile under Sphere of Resistance or Thalia (one land too few, exactly enough), HYDRA Troopers, Dowsing Device, Leela in an opponent's draw step. On the engine: Regal Sliver with and without the monarch, Unholy Annex, miracle with {X} and a reduction, a miracle that can't be paid under Thalia, kicker and delve with a reduction, Aurelia attacking twice in one turn. No defect, nothing changed while merging.

This settles two open points of version 24.37: "for the first time each turn" can be doubled, and reductions cover X and alternative costs.

Open: the emerge button starts from the printed mana cost, not from the emerge cost (Elder Deep-Fiend, Wretched Gryff; older, the emerge cost is not in the data). "Then that player discards" after returning a permanent to its owner's hand looks at its controller (Compelling Deterrence), which differs only for a stolen permanent.

## Check of version 24.39 (requests 220–223, PR 31)

Checked at 0bf225f. All changed cards were compared with their texts, `exPay` was read together with the commands that call it. Tried in addition with a person: emerge with and without Sphere of Resistance, Hate Mirage with an own creature, Nightmare Shepherd accepted and declined, Ratadrabik, Feldon, Cleaver Skaab naming itself and copying a token, Applied Geometry, Croaking Counterpart, The Jolly Balloon Man, Séance in an opponent's upkeep, God-Pharaoh's Gift, Recoil on a stolen permanent. No defect in the package.

Changed while merging (older gap, `tg` and `pk` in `ui-commands.js`, test in `learning-220.test.mjs`): the server took any graveyard card a tampered page sent as a target, for example an opponent's creature for Resurrection. It must be one of the cards offered now.

This settles the two open points of version 24.38 (emerge cost, Compelling Deterrence).

Open: emerge offers one entry per card name, so of two creatures with the same name a person can't say which one goes.

## Check of version 24.40 (requests 224 and 225, PR 32)

Checked at be283e5. All changed cards were compared with their texts, `eplRun` was read together with `rulePick` and its replay. Tried in addition with four people at the table: Path to Exile, Curfew with two creatures of the same name, March of Souls with an indestructible and a stolen creature, From the Ashes, Imposing Grandeur, Goblin Spymaster, Sylvan Offering with X = 3, Tempt with Vengeance, Tempting Contract, Fractured Identity on a token, Benevolent Offering, Terastodon, Cruel Grimnarch, Fall of the Thran, The Death of Gwen Stacy, Boseiju, Who Endures by channel. At every question the views of the other three were searched for the options: nothing leaks. No rule defect.

Changed while merging: the question of Boseiju listed its filter ("a land plains land island …"); `eplText` names the types now (test in `learning-224.test.mjs`).

Open: Rite of the Raging Storm (not automatic) gives its Lightning Rager to nobody: `uA:O,1,927,C` should name the player of the upkeep (`X`).

## Check of version 24.41 (requests 226 to 230, PR 33)

Checked at 3890406. All changed cards were compared with their texts. Tried in addition, with people at the table: Grafdigger's Cage and Containment Priest against Reanimate, Chord of Calling and Cloudshift; Drannith Magistrate and a commander; Lavinia with X spells; Vexing Bauble, Void Mirror, Notion Thief together with Alms Collector, Thought Reflection with Narset, Kinnan, Mana Reflection with Mirari's Wake, Horobi, Tectonic Giant, Tyrannize, two Slaughter Pacts, Rishadan Cutpurse, Aether Barrier, Ormos with an empty library, Crawlspace, Silent Arbiter.

Fixed while merging (tests in `sc-learning-226-engine.js` and `learning-226.test.mjs`):

- `targetsGone` (`stack.js`) also stopped spells of a computer player that never had a target: Repel the Darkness ("up to two target creatures") with no creature there drew no card. It needs at least one recorded target now.
- `zts` and the older `zi` never fired for a person's spell: `aimAt` in `ui-flow.js` only knew `zs`. Gargos, Venerated Rotpriest and Swarm Shambler were affected.
- `spm,…,T` had no target: Venerated Rotpriest and Persuasive Interrogators (automatic before) gave their poison counters to nobody. A person chooses now, a computer player takes the opponent with the most poison.
- Lavinia ignored X. The mana value counts the chosen X, `maxX` in `casting-costs.js` limits it.
- Court of Ambition lost 3 life by itself and asked for the whole text as well. It has a checked rule now and is automatic; a cost of two cards in `epl` with mode `u` needs two cards.
- Artist's Talent dealt 2 extra damage from level 1. It asks for that again.

Open: "No more than N creatures can block" (Silent Arbiter and others still ask); delayed effects (`dly`) don't use the stack; rules of higher Class levels count from the start on cards that ask (Artist's Talent, cost reduction).

## Check of version 24.42 (requests 231 to 237, PR 34)

Checked at f372ad1. All changed cards were compared with their texts. Tried in addition, with people at the table: Path to Exile against Mindlock Orb, Opposition Agent and Archivist of Oghma; a fetch land under Aven Mindcensor and Opposition Agent (both sides of the choice, the other two players see nothing); playing the exiled land; Omniscience and the emblem of Tamiyo; Vicious Offering and Goblin Barrage with kicker, Walk the Aeons with buyback; Deepcavern Imp's echo; The Fire Nation Drill; Fiend of the Shadows; Nicol Bolas, God-Pharaoh; Unsettled Mariner without mana.

Fixed while merging (tests in `sc-learning-231-engine.js`):

- Vexing Sphinx was automatic but drew nothing: `qc` found no card once it had died. `info` keeps the number of its own counters (`oc`) and `qc` reads it.
- `xnm` (Surgical Extraction, Test of Talents, Crumble to Dust and others) searched the library in spite of Mindlock Orb. It asks `startSearch` now; graveyard and hand are still searched.

Open: Burning-Rune Demon, Jace, Architect of Thought and the emblem of Garruk, Caller of Beasts search without asking these rules. Under Aven Mindcensor, `xnm` still looks through the whole library.

## Check of version 24.43 (requests 238 to 252, PR 35)

Checked at 6e4ea53. All changed cards were compared with their texts. Tried in addition, with people at the table: Winota attacking one of three opponents; Chrome Mox returned to the hand and cast again; Song of the Dryads on a commander; Jace, Architect of Thought with four libraries; Innkeeper's Talent with Venerated Rotpriest; Oath of Teferi with Elspeth; Future Sight seen from three seats, a land and a spell from the top; Torment of Hailfire with X=2; One with the Multiverse twice in a turn; Stormchaser's Talent up to level 3.

Fixed while merging (tests in `sc-learning-238-engine.js` and `learning-238.test.mjs`):

- A Chrome Mox that left the battlefield and came back still made mana from the card exiled the first time. The exiled card now also remembers the object (`avo`).
- The Chain Veil marked only the planeswalkers on the battlefield. By its ruling it also counts for those that arrive later in the turn; the count is kept on the player (`lux`).
- Burning-Rune Demon put a single card into the hand if only one was found. The text says "exactly two … If you do": now nothing moves.
- Poison, energy and experience given by hand went through Vorinclex and the like: an opponent's Vorinclex made +1 impossible. The tool sets exactly one now.
- Older defect, found by a random game: with a second card in hand that costs Phyrexian mana, the choice of lands (`score` in `mana.js`) could stop with "p.bf is not iterable". The step was rejected.

Open: a creature put onto the battlefield attacking (Winota and all older ones) attacks the same opponent as the creature that caused it; the rules let its controller choose. For counters on permanents, `cm` and `chf` still go by who controls the permanent, not by who puts them there; only counters on players know that (`by` in `putP`).

## Check of version 24.44 (requests 253 to 259, PR 36)

Checked at 36e7342. All changed cards were compared with their texts. Tried in addition, with people at the table: Winota choosing between three opponents; Switcheroo, Gilded Drake and Kitsune, also against a hexproof creature; Finale of Devastation from the graveyard and from the library; two Galvanic Iterations in a row; Glimpse of Nature; Chocobo Camp and Birds of Paradise; Lifetap while an opponent pays with Forests; Chandra's Flame Wave; Infested Thrinax; Garruk, Curse Breaker; Vraska's Stoneglare; Primal Vigor together with Vorinclex of two players.

Fixed while merging (tests in `sc-learning-253-engine.js`):

- Aphelia made a player lose 7171 life: that is the reader's internal placeholder for "half their life". The amount stood in a quoted ability, where it was never replaced (`halfRule` in `learn.js`).
- Ether stayed on the battlefield. `tm:xs` exiles it when it is tapped for mana.
- Ral, Storm Conduit and five older automatic cards could only aim at an opponent, although the text says "target opponent or planeswalker". They use `K,Fp` now.
- `swc` exchanged a permanent that had gained hexproof or protection after it was targeted.

## Check of version 24.45 (requests 260 to 269, PR 37)

Checked at c545f70. All changed cards were compared with their texts. Tried in addition, with people at the table: Magnetic Theft against ward; Kor Outfitter declined; Armory Automaton with an opponent's Equipment; Pacifism, Lightning Bolt and Giant Growth as crimes; Terror of the Peaks as a target; Spirit Link, Armadillo Cloak, Curiosity, Sigil of Sleep, Elder Mastery and Guilty Conscience in combat; Umezawa's Jitte with two blockers and with double strike; Ashnod's Intervention and exile; Urza's Sylex exiled by an opponent's kind of spell; Atraxa's Skitterfang; Live Long and Prosper. Computer players: Oko, Tyvar, Kumena, Butcher of the Horde, Auriok Windwalker, Stasis Cell.

Fixed while merging (tests in `sc-learning-260-engine.js`):

- `cst` was not asked when an effect casts a spell while it resolves. Under Teferi, Time Raveler an opponent could still cast through cascade, discover or suspend. Such a spell is never cast at sorcery speed (`timeBan(p,1)` in `cast`).
- Forsaken Miner asked for {B} for the copy on the battlefield too, where the payment did nothing. `evp` no longer triggers `bre` there.

Open: `atx` taxes attacks on a planeswalker too, although Ghostly Prison, Propaganda and Summon: Yojimbo only protect the player (older; right for Forbidding Spirit). In one of seven runs of `u-phone.js` an opponent's full field was cut off at 350x844 for one turn; the phone layout wasn't changed here, and the other six runs were clean.

## Check of version 24.46 (requests 270 to 274, PR 38)

Checked at 27c2446 (2dee15c plus a longer time limit for the server job). All changed cards were compared with their texts. Tried in addition, with people at the table: the abilities that Raging Ravine, Spawning Pool, Wandering Fumarole and Lavaclaw Reaches gain; Sarkhan as a Dragon under Lightning Bolt and attacking; Nissa, Vital Force; Waker of the Wilds with X; Commodore Guff's targets; Garruk's -4/-1; Norn's Annex together with Ghostly Prison and an attack on a planeswalker; Naturalize and Cyclonic Rift against an artifact land; Emeria's Call. Computer players: 14 of the new permanents in a turn of their own, Sylvan Awakening.

`matches` in `values.js`: right. I went through all cards whose data name artifact, enchantment and planeswalker without lands. Only Fracture and Otawara don't say "nonland".

Fixed while merging (tests in `sc-learning-270-engine.js`):

- Sarkhan, the Dragonspeaker lost loyalty to damage while he was a Dragon. A view that replaces the types (`=`) has no loyalty any more.
- Fracture and Otawara couldn't take an artifact land or an animated land. They name their types in the filter now.
- Faceless Haven asks again: its cost can't be paid correctly, see below.

Open: **snow mana.** `parseCost` reads {S} as {C}, so about 35 cards with {S} in a cost take colorless mana from any source and refuse a Snow-Covered Forest. Older, and given to Opus 3. The server command `atk` accepts a permanent that can't attack (only with a tampered browser; the page doesn't offer it).

## Check of version 24.47 (requests 275 to 279, PR 39)

Checked at 6b31d4c. All changed cards were compared with their texts. Tried in addition, with people at the table: Icehide Golem with Wastes, with a snow land and with mana tapped by hand into the pool; Arcum's Astrolabe paying {S}; Faceless Haven with two, three and no other snow lands; Sunstreak Phoenix from the graveyard; The Celestus both ways; Zirda with equip and cycling; Fluctuator; "the next Dragon spell" some turns later; Rowan's discount for two spells; Flying Drone, Sewer Crocodile, Starport Security, Visions of Glory.

`planQ` in `mana.js`: right. A land that pays for its own ability is only moved to the end, everything else keeps its order.

Fixed while merging (tests in `sc-learning-275-engine.js` and `learning-275.test.mjs`):

- "Cast this spell only if …" was ignored when an effect casts the spell: cascade put Serra Avenger onto the battlefield in the first turn. `cast` checks `nocast` for free casting now.
- Power Artifact had no effect when its controller doesn't control the artifact.
- Reductions that stop at one mana are applied before the others. The player may choose the order (601.2f), and this one is never worse.

The entry "snow mana" of the check of 24.46 is done. Open: for "You may draw a card. If you do, discard a card" (The Celestus and 17 older cards) a person who doesn't draw is still offered the discard. The computer may use Rowan or Will for a discount of 0.

## Check of version 24.48 (requests 280 to 285, PR 40)

Checked at 99b4feb. All changed cards were compared with their texts. Tried in addition, with people at the table: Zendikons on an own and on an opponent's land, with Vindicate, Boomerang, Wrath of God and Naturalize on the Aura; Harmonious Emergence with Vindicate, Murder and 4 damage; Illusory Wrappings with a counter and Giant Growth; I Am Iron Man on an opponent's creature; Coral Net with and without a hand; Chalice of Life at 49 and 48 life; Vorpal Sword; Ninja's Blades with its Hero; Robe of the Archmagi and Unstable Molecule Suit on the right and the wrong creature; Oracle's Vault; Power Taint; Vraska, Golgari Queen; Liliana Vess.

The three places to look at are right: the grouping of "whenever you cast" triggers in `stack.js`, `anthems.js` for Auras on noncreature permanents, and `card(i)` with `i.wear`. A permanent that leaves the battlefield loses `wear`.

Fixed while merging (tests in `sc-learning-280-engine.js`):

- Edgar Markov's Coffin kept its bloodline counters after transforming. Named counters are now also found on the other face (`kq` in `counters.js`).
- Arlinn Kord didn't transform any more after making the Wolf. The new reading of "Until end of turn, up to one target creature …" kept Forge's translation from being used. She has a rule by hand now; her back still asks.

Open: Nissa, Nature's Artisan says "put all land cards", but a person may choose fewer.

## Check of version 24.49 (requests 286 to 291, PR 41)

Checked at 251880d. All changed cards were compared with their texts. Tried in addition, with people at the table: Collapsing Borders on both sides, Culmination of Studies with X = 5, Kroxa and Kunoros and Master Skald with the cost and the target, Gerrard's Verdict, Seasoned Pyromancer, Vohar and Lord Windgrace with and without the right card, Titania's Command, Sins of the Father, Bonfire of the Damned, Flame Wave at a planeswalker, Oath of Gideon with Doubling Season, Arwen with counters, Tayam, Zefram Cochrane, Frost Titan with hexproof, Yuriko from the command zone.

The four places to look at are right: `entC`, `followWorth`, `payAI` and `njZone`.

Fixed while merging (tests in `tests/server/learning-286.test.mjs`):

- Older: a planeswalker lost loyalty although the damage to it was prevented, in combat and from spells. `placeHit` in `damage.js` checks the shield of this turn, shield counters and "damage can't be prevented". A planeswalker that is a creature is also marked with damage (CR 120.3).
- Older: `pvn,S` and `pvn,Y` ("prevent … dealt to this creature / to you") were skipped for a person, because the table looked for a target (`needT` in `ui-board.js`). Revered Elder, Trained Pronghorn, Conservator and the new Gideons did nothing.
- A legendary sorcery could be cast by cascade without a legendary creature. `noCastNow` checks `N:rq` too.

Open: a creature with lifelink still gains life in combat when the damage to a creature or planeswalker was prevented by a shield on it. Master Skald chooses its target after paying, although "if you do" means it is chosen before. The command `pk` on "exile target card from a graveyard" stops the game with an error (only a tampered browser sends it).

## Check of version 24.50 (requests 292 to 299, PR 42)

Checked at 101b3fb. All changed cards were compared with their texts. Tried in addition, with people at the table: Soul Summons with a creature and an instant, Manifest Dread, Thieving Amalgam, Cryptic Coat, Ransom Note, Scroll of Fate, Break Open, a stolen and a destroyed face-down card, earthbend with Murder, Swords to Plowshares, Unsummon, Day of Judgment, twice on one land and under another player's control, Sunfall, Doubling Season with incubate, Elvish Vatkeeper, Changeling Hero, Shattering Spree and Train of Thought with replicate, Ruinous Path and Planar Outburst with awaken, Impulsive Pilferer with encore, Agent of the Shadow Thieves with and without the opponent with the most life, Cultist of the Absolute, Clan Crafter, Master Chef, Fathom Seer, Gathan Raiders, Zombie Cutthroat, Hooded Hydra, Pyrotechnic Performer, Ley Weaver.

Only the controller sees a face-down card, in the play view and in the prompts. It is shown to all when it leaves the battlefield.

Fixed while merging (tests in `tests/server/learning-292.test.mjs` and `tests/sc-learning-292-engine.js`):

- Dai Li Indoctrination and Solve for Disappointment took instants and sorceries although the text says "nonland permanent card". The reader keeps the word "permanent" now.
- Older: a land that is a creature could not be chosen for "exile target creature you control, then return it" (Cloudshift, Ephemerate), neither by a person nor by a computer. Common since earthbend and awaken.

Open: the table asks for the right opponent for each encore token, but the server also takes another one from a tampered browser (same as `atk` with other "must attack" rules).

## Check of version 24.51 (requests 300 to 308, PR 43)

Checked at c76241f. All changed cards were compared with their texts. Tried in addition, with people at the table: Wolfir Silverheart with a partner that is stolen or leaves, Deadeye Navigator, Tandem Lookout, Battlemage's Bracers, Kurkesh, Chandra's Regulator, Rowan's and Elspeth's Talent, Lithoform Engine with and without an ability to copy, Scientist Supreme, Harsh Mentor and Burning-Tree Shaman with abilities, equip, cycling and mana, Ugin with X = 2, Bolas's Citadel with an X spell and with too little life, Deeproot Historian with and without a land card, Sylvan Library from the view of an opponent, Lotus Vale with one untapped land.

Fixed while merging (tests in `tests/server/learning-300.test.mjs` and `tests/sc-learning-300-engine.js`):

- Older: an ability is known by its cost (`tr`). When another card gave a permanent an ability with the same cost as its own, one activation did both: Chandra Nalaar with Elspeth's Talent, Prodigal Sorcerer paired with Stern Mentor. `withGranted` in `actions.js` marks the second one (`a|T|2`, `L+1z`); the same ability from two cards is offered once.
- A person's equip was no activated ability for Harsh Mentor, Kurkesh and the others. It counts now and can be copied.
- For abilities that can't be copied (unearth, ninjutsu, the computer's equip) nobody is asked to pay for a copy.
- Scientist Supreme and Kirol could copy waiting effects any number of times each turn, because `o1` is only used up on the way to the stack.

Open: a person's copy of a waiting effect can't be answered by opponents (named in the PR). "If ~ would enter, sacrifice …" is always paid when possible, there is no question whether to let the land go.

## Check of version 24.52 (requests 309 to 312, PR 44)

Checked at a01bf94. All changed cards were compared with their texts. Tried in addition, with people at the table: Pithing Needle with a name that does not exist and against an opponent's Rod of Ruin, Memoricide with cards in all three zones, Sorcerous Spyglass and what the other players see, Meddling Mage with a land name, Clone of Meddling Mage, Demonic Consultation, Cursed Scroll, Nissa and Jace with their last abilities, Veil of Summer against Murder, Necromancy with Disenchant, Winds of Abandon with overload, Tarmogoyf, Death's Shadow and Scourge of the Skyclaves at high and low life, Banefire with X = 5.

Hidden information is right: the prompt and the hand that was looked at reach only the player who chooses, and the suggestions hold no card from a hand or library.

Fixed while merging:

- The token order had changed: number 1011 was the emblem of Wrenn and Six in `main` and that of Nissa in the pull request. A saved game would have shown the wrong emblem. Rebuilt from the `cards.gz` of `main`; the new tokens follow at the end.
- A Clone that becomes Meddling Mage, Pithing Needle and so on chose no name and did nothing. It asks now (test in `tests/server/learning-309.test.mjs`).
- Kai Winn asks again: mana abilities of the named card count too, and `xaO` leaves them out.

Open: "any number of cards" (Memoricide and the like) always takes all of them. "Up to four" takes them from the graveyard first, then hand, then library.

## Check of version 24.53 (requests 313 to 316, PR 45)

Checked at 7b90f8a. All changed cards were compared with their texts. Tried in addition, with people at the table: Chain of Vapor, Lightning, Silence, Acid and Smog against others and against oneself, Sevinne's Reclamation with flashback, Memory Plunder, Impulsivity, Dreadhorde Arcanist with a card that is too big, Anger of the Gods with a creature that dies later in the turn and with a commander, Flaying Tendrils with undying, Malicious Malfunction on the next turn, Frostwielder leaving together with its victim, Kumano's Blessing, Red Sun's Zenith, Samurai of the Pale Curtain with sacrificed lands, Void Maw, Whip of Erebos and Can't Stay Away with a bounce, locks on planeswalkers, Equipment, crew members and mana creatures, Geosurge, Dance of the Dead and Paralyze.

Fixed while merging:

- Older, but it matters more with the new cards: when a source of restricted mana gave more than was needed, the rest went into a person's pool without the restriction. The {U} left from Omen Hawker ("only to activate abilities") paid for a creature spell. `sources` now names the restriction (`only`), and the rest is kept as `CU##a`, `WUBRG#Artifact#=` and so on. New third parts of a pool key: `=` (spells and abilities of the same kind) and `+FILTER` (abilities of another kind). Test in `tests/server/learning-313.test.mjs`.
- With a third part the filter in a pool key is read as it stands. Capitalizing its first letter would have broken filters such as `nonCreature`.
- Restricted mana in the pool pays colored costs before free mana does.

Open: Karn's first ability holds until your next turn, but its line in the log says "until end of turn".

## Check of version 24.54 (requests 317 to 320, PR 46)

Checked at a19d14b. All changed cards were compared with their texts. Tried in addition, with people at the table: Mana Flare and Manabarbs with a tap by hand, a second tap and a spell paid automatically, Forbidden Orchard with each choice of player, Forsaken Monument with Sol Ring, Wastes and Yavimaya Coast, Contamination with six kinds of sources, Naked Singularity, Virtue of Strength, Treasure Nabber, Price of Glory, Vorinclex, Extraplanar Lens, Elvish Guidance, Overgrowth, Market Festival, Winter's Night, Barbflare Gremlin, Savage Firecat, The Sentry, Yawgmoth Demon, Devouring Sugarmaw and Ravenous Vampire.

Fixed while merging (tests in `tests/server/learning-317.test.mjs`):

- A land with a cost in its mana ability (Nykthos, Castle Garenbrig, `a2|T:M`) wasn't tapped for mana as far as Manabarbs, Mana Flare, Contamination and Auras such as Overgrowth were concerned. `abilityTapsForMana` in `mana.js` does it when the cost is paid.
- Two rules for one land (Naked Singularity and a Tropical Island): the first one counted. Its controller can use the mana as either color now (`manaSwap`).
- "You may sacrifice an artifact" asked for as many artifacts as the player had ("sacrifice 6 artifact"). The question took the letter of the kind for the amount; one was sacrificed all the same. Tokens are named, too.
- Snowfall also added a free {U} for anything. It only asks now.
- Prompts of cards that still ask (Mana Web, War's Toll) said "that creature" instead of "that land".

Open: with Contamination a land that would make no mana at all (Gaea's Cradle without creatures) makes {B}. A computer always declines to exile a land for Extraplanar Lens. A permanent that is sacrificed for a mana ability with a cost keeps its own colors next to `N:mrp`.

Test 181 in `tests/sc-learning-178-engine.js` failed about once in 200 runs: it let the computers play on to the end of the game, and the game could end in a turn in which Savage Ventmaw had just made new mana. It stops in the next turn now.

## Check of version 24.55 (requests 321 to 325, PR 47)

Checked at 5501fa6. All changed cards were compared with their texts. Tried in addition, with a person who uses the permanents of an opponent: Oona's Prowler (also with a card from the opponent's hand, which is refused), Fan Favorite, Scandalmonger, Saproling Cluster, Excavation, Quicksilver Wall, Lethal Vapors and Xantcha; ordinary and mana abilities of an opponent's permanents are refused. Also Humble, Merfolk Trickster, Dance of the Skywise, Vertigo, Crash Landing, Soul Sear on an indestructible creature, Chromium, Meditate, Sandals of Abdallah, and the turn order when two players skip.

Fixed while merging (tests in `tests/sc-learning-321-engine.js`):

- Xantcha: nobody lost the 2 life, because `L,2,X` needs a trigger and this is an activated ability. New: `S` for WHO is the controller of the source. A computer that controls her counts the life as a loss. She still asks for the rest of her text.
- Tidal Control: "Pay 2 life or {2}" had become a cost that asks. It has both abilities now and runs by itself.

Open: computers don't use Well of Knowledge and use an opponent's permanent at most once until it untaps (named in the PR). If Xantcha has left the battlefield when the ability resolves, nobody loses the life.

## Check of version 24.56 (requests 326 to 331, PR 48)

Several targets, Strive, target players. All 105 changed cards were compared with their texts.

Tried at the table as a person, besides the tests of the package:
- Strive with more targets than paid for, a negative, broken or unaffordable number of extra targets, the same target twice: all refused, no mana lost.
- Verdurous Gearhulk, Abzan Charm, Blessings of Nature, Ajani, Vivien, Court of Garenbrig: counters are divided and the follow-up reaches exactly the targets. More targets than counters and creatures of other players (where the card says "you control") are refused.
- Sparkmage's Gambit: the creature that dies takes nothing away from the other. Donatello with and without targets. Kinetic Ooze with X = 4 and X = 10.
- Silence the Believers with an Aura, Hour of Need with owner and controller apart, Polymorphous Rush, Setessan Tactics.
- Word of Binding: hexproof is refused, ward is paid for the target that has it. A Twincast copy of a strive spell keeps its targets.
- Fireball with a player, with no target. Singularity Rupture rounds down. Court of Cunning, Homer and Donatello's Science Lesson with chosen players.

No defect found, nothing changed in the package.

Open:
- Strive offers at most six targets beyond the first, and more can be paid for than are then chosen.
- "Distribute" divides evenly; a person can't choose another division.
- "Two target creatures" can be cast with one target.
- Waxmane Baku (still asks): the ki counters are not removed and only one creature is tapped.

## Check of version 24.57 (requests 332 to 335, PR 49)

Target cards in graveyards. All 119 changed cards were compared with their texts.

Tried at the table as a person, besides the tests of the package: Deathrite Shaman (all three abilities), Klothys with a land, another card and no card, Necrogenesis, Lochmere Serpent with four and five cards, Deadeye Tracker, Carrion Locust, Immersturm Predator, Shamble Back, Sequence Engine with a wrong and a right X, The Scarab God, March from the Tomb, Orcus with too much mana value, Behold the Sinister Six! with two cards of one name, Loaming Shaman across two graveyards, Rooftop Percher, Skullsnatcher and Zombie Cannibal.

Fixed:
- **A required target card was not required for a person.** With empty graveyards Deathrite Shaman made mana, Necrogenesis a Saproling, Klothys gained 2 life and dealt 2 damage each turn, and Shamble Back could be cast. The older cards of this kind (Shadowfeed, Cemetery Reaper, Cremate) had the same gap. `gyShort` (`targeting.js`) is now asked before a spell is cast (`canCast1`, `payFor1`), before an ability is activated (`abil`) and when a trigger is queued. It looks only at effects that begin with the target card; "up to", modal effects and cards that still ask are left alone.
- `targetsGone`: only the first effect decides, so that a computer's second ability on the same event isn't lost.
- **A crash since 24.54 that was ours, not the package's:** `mayHave` (`mana.js`) looked up a copy of a token by a card name it doesn't have. With such a copy on the battlefield (populate, Rootborn Defenses, Determined Iteration) every payment failed. It showed up in random games because Selesnya Eulogist is automatic now.

Open:
- The same gap exists for targets on the battlefield: an ability with a target there can still be activated without one.
- If the target card leaves the graveyard in response, a person's ability still carries out the rest. A computer's doesn't.
- Dawnhand Dissident: its two abilities (blight 1 and blight 2) share one cost in the data and run together.

## Check of version 24.58 (requests 336 to 341, PR 50)

"When you do", blight, evidence, forage, teamwork, optional additional costs. All 94 changed cards were compared with their texts.

Tried at the table as a person, besides the tests of the package: Timeline Inquiry and Cruel Alliance with and without teamwork, HULK SMASH! and Atlantis Attacks with both modes (and both modes without the cost: refused), Draconic Roar with a Dragon in hand and without one, Voltage Surge, Bogslither's Embrace with both costs, Evershrike's Gift from the graveyard, Spiral into Solitude, The Balrog of Moria with two opponents, Chaos Spewer, Shadow Urchin, the ward of Axebane Ferox with and without a full graveyard, Ancient Bronze Dragon, Cryptex.

Fixed:
- Ancient Bronze Dragon, Wurmskin Forger and Szarel put counters only on creatures of their controller. Their texts name any target creature (`A` at the end of `P`).
- Dawnhand Dissident had its two old abilities without the cost besides the two new ones. The old ones are gone; the card still asks for its third ability.

Open:
- "If you revealed a Dragon card or controlled a Dragon as you cast this spell": a person who controls a Dragon has to pick the additional cost to get the bonus.
- A computer pays an optional additional cost when it is cheap, without weighing the gain.
- A kicked "choose both" spell can be cast although one mode has no target.

## Check of version 24.59 (requests 342 to 346, PR 51)

What the target was, costs with a choice, processors, "you may exile it. If you do". All 96 changed cards were compared with their texts.

Tried at the table as a person, besides the tests of the package: Academy Rector (also as a token), Gamekeeper, both Inames, Kellan, Driftgloom Coyote, Zephyr Sentinel, Gloomlance, Strider, Hidden Blade, Gore Vassal, Skullport Merchant (can't sacrifice itself), Highway Robbery without anything to pay, K'un-Lun Warrior with two ids for one cost, Emeritus of Ideation, Lim-Dûl's Paladin, Champion of Wits, Warren Pilferers, Ulamog's Reclaimer, Thomil.

Fixed:
- A person's "when ~ enters, you may PAY. If you do, counter target spell" countered without the payment and without the question (Ulamog's Nullifier; Silumgar Sorcerer and Overcharged Amalgam already before this package). `ask` in `ui-board.js` left before it looked at the cost.
- Thomil's [0] made {B}{B}{B} for a person without the sacrifice: `abil` in `ui-commands.js` carries out mana effects at once and didn't look at a cost inside the effect.
- "If that spell's mana value was 3 or less" (Reject Imperfection) left out X. `noteWas` gets the characteristics on the stack now.

Open:
- Mana from a loyalty ability is made at once instead of using the stack (older than this package).
- Rooting Kavu and Lamplight Phoenix still ask for their second part.
- An optional trigger cost is offered even when the effect has no legal target.

## Check of version 24.60 (requests 347 to 349, PR 52)

Costs and effects with a number the player chooses. All 100 changed cards were compared with their texts.

Tried at the table as a person, besides the tests of the package: Grim Hireling with one and three Treasures, March of Otherworldly Light (also with a red card), God-Eternal Bontu (itself or an opponent's land refused), Nyssa, Champion of Stray Souls, Burn at the Stake with mana creatures, Restless Dreams, Firestorm, Cavalier of Flame with no card, Ludevic, Necropolis Fiend, Scapeshift, Conflagrate from the graveyard.

Fixed:
- One Treasure paid {B} with its mana and was also the sacrificed Treasure (Grim Hireling; the same for older cards such as Skullport Merchant). `sacPlan` in `variable-costs.js` plans the mana without the permanents that are sacrificed for the cost, if they would have to be sacrificed for their mana too.
- Ludevic, Necrogenius could transform with X = 0.
- Belisarius Cawl (still asks) had his old abilities without the cost next to the new ones.

Open:
- The same double use is still possible where a cost is offered inside a trigger ("you may pay {1} and sacrifice a Treasure") and for a spell with several additional costs to choose from.
- If the chosen number can't be paid after all, the ability simply doesn't happen, without a message.
- A person may choose fewer than X targets.

## Check of version 24.61 (requests 350 to 356, PR 53)

Tried at the table as a person, besides the tests of the package: about 65 situations, among them Desertion against an Aura, an X creature, a face-down creature, an adventure and a copy; Saw in Half with counters and against an indestructible creature; Kalitas with Rest in Peace; Flame Spill, Ram Through and Ravenous Tyrannosaurus; Windswift Slice with deathtouch; Builder's Bane, Mogg Infestation, Descent of the Dragons, Sylvan Primordial, Dire-Strain Rampage, Bounty of the Luxa over two turns, Coalition Relic, Deadly Brew, Forget, Gul Dukat, Spelljack with an X spell.

Fixed:
- A countered copy of a spell did not count as countered this way (Swift Silence, Fold into Aether). `counterIt` notes it now, not `counterTo`.
- Older: a countered adventure went to exile and its creature could be cast from there. The same happened when it had lost its target, and spells with buyback or rebound came back then. `unresolved` in `stack.js` puts a spell that didn't resolve into the graveyard (flashback still exiles it).
- Older, and needed by Delay: a creature cast from suspend had no haste.

Open:
- Bond of Passion ("any other target") accepts the creature that it takes control of (fixed in 24.63).
- Excess damage to the controller (flag `C`) together with an effect that doubles damage splits first and doubles then. That is one of the allowed orders; the player isn't asked.

## Check of version 24.62 (requests 357 to 361, PR 54)

Tried at the table as a person, besides the tests of the package: about 70 situations, among them Muldrotha with two lands, two creatures and an artifact, Karador, Kess and Danitha twice in one turn, Haakon from the hand and from the graveyard, mayhem after a real discard, Yawgmoth's Will and Agenda, Festival of Embers, Rest in Peace leaving, Anafenza, Head of the Hunt, Nemata and Valentin with several creatures, Halo Forager, Sorcerous Squall, Tinybones, Toshiro, Ogre Battlecaster with and without enough mana, Kethis, the emblem of Wrenn and Realmbreaker, a revealed hand (the other players don't see the cards) and the cards reported for 24.61.

Fixed:
- X of a spell cast from the graveyard: with flashback X was always 0 (Devil's Play, also for the computer; Fireball under Past in Flames), with a permission a person always paid the most. `gyCast` plans the most mana and `askGraveX` (`graveyard-casting.js`) asks a person.
- A tampered browser could take a card that doesn't fit when looking at the top cards (`dg`, `pk`). `pk` in `ui-commands.js` checks it now.

Open:
- Silumgar Sorcerer offers no sacrifice without a creature spell to counter.
- A person can't cast an X spell from the graveyard with X = 0 when there is no mana for X = 1.
- A person who chooses a card with `fg` that can't be paid for loses the choice (since 24.63 only cards that can be paid for are offered).

## Check of version 24.63 (requests 362 to 367, PR 55)

Tried at the table as a person, besides the tests of the package: about 55 situations, among them Arc Trail with the same creature or player twice and with the second target chosen first; Rushing River, Falling Timber and Toils of Night and Day; Savage Punch and Venom Blast with the same creature, and with no other one; Cosmic Hunger against a planeswalker; Into the Flood Maw, Kitnap, Dewdrop Cure and Starforged Sword with and without a gift; Zaxara with Hangarback Walker, Hydroid Krasis, Genesis Hydra, Finale of Revelation with X = 3 and 10, Hydra Broodmaster; Vanish into Eternity without the mana for its extra cost; Demanding Dragon with and without a creature to sacrifice; Desolation Giant, Damning Verdict, Scourge of Fleets, Deathbringer Regent; Consuming Vapors, Phthisis and Parting Thoughts; Adeline with three opponents. The computer played all cards of the package in random games.

Fixed:
- Bond of Passion uses the new filter word `ntg`, so its damage can't go to the creature it takes.

The three changed older tests are adaptations: two expected cards to ask that run now, one expected an unpayable card to be offered.

## Check of version 24.64 (requests 368 to 374, PR 56)

Tried at the table as a person, besides the tests of the package: about 50 situations, among them kinship with and without a common type and what the other players are told; Descendants' Path, cast and not cast; Cyclone, Primordial Ooze and Phantasmal Sphere with payment; Desecration Demon and Clackbridge Troll with several opponents who are persons; Zoyowa, Mog, Palantír of Orthanc; Greasefang over the whole turn; Henrika, Demonic Pact, Kimoyo Beads and Night Out in Vegas; Hadana's Climb and Search for Azcanta; Captain N'ghathrod with an old and a new card in the graveyard; both Betors, Xathrid Demon with and without another creature, Agent of Treachery, Mechanized Production, Mirrodin Besieged; a decayed Zombie through a whole combat. Every card that makes one of the five changed tokens (`TOKFIX`) was compared with its text.

Fixed:
- Older: `B` with a counted first number and a fixed second one (`B,discarded,0`) gave a person +X/+X instead of +X/+0; with a fixed first and a counted second number (`B,0,mn`) nothing came of it. The computer was right. Seen on The Archimandrite, it also concerned Pyretic Charge, Qala, Rabble-Rouser, Firebird, Embereth Skyblazer and Sacred Rites.

Open:
- While the prompt for a discard is open, the server still accepts the next part of the same spell (`tr`) from a tampered browser, for example the draw of Pyretic Charge before its discard. The page asks in the right order.
- "Attacks that player if able" (Ruhan, Raving Dead, the Goblin of Legion Warboss) is offered by the page, but the server also takes another attack, as with the other "must attack" rules.

## Check of version 24.65 (requests 375 to 380, PR 57)

Tried at the table as a person, besides the tests of the package: about 45 situations, among them Minds Aglow and Mana-Charged Dragon with two paying players; Excavation Technique and Transforming Flourish with and without copies; True-Name Nemesis against a sweeper, a removal spell, a bounce and a Clone; Stuffy Doll blinked, copied as a token and under Blasphemous Act; Saskia, Sewer Nemesis, Black Vise above and below four cards, Haunting Apparition; Rousing Refrain, Festering March, Chronomantic Escape; Detritivore and Riftmarked Knight in exile down to the last counter; The Eleventh Doctor and The Wedding of River Song with the hands of the others hidden; Kang Prime, Oath of Druids for another player, Unexpectedly Absent on a token, Compulsive Research, Everlasting Torment, Twilight Drover.

Fixed:
- A Clone that entered as True-Name Nemesis or Stuffy Doll chose no player and had no protection. Older: the same with a chosen color (Quirion Elves) and with "choose one of two words". `entryChoices` in `triggers.js` holds all choices "as this enters"; `etb` and `cln` both use it.

Open:
- A Clone of a card with "choose a creature type" (`N:cct`) still doesn't ask.

## Check of version 24.66 (requests 381 to 385, PR 58)

Tried at the table as a person, besides the tests of the package: about 60 situations, among them Mimic Vat with two creatures dying at once, taken and declined; Parallax Wave and Helvault destroyed with cards of several owners in exile; Knowledge Vault, Bottled Cloister, Moonring Mirror and Kheru Mind-Eater with the hidden cards checked in every player's view; Hedonist's Trove, Colfenor's Plans (one spell each turn) and Circu's ban on names; Lobelia, Muse Vessel, Kaho, Izzet Chemister and Panoptic Mirror casting from exile; Steward of the Harvest and Myr Welder with abilities of exiled cards, mana too; Palace Jailer with another monarch before and without a target; Tragic Arrogance with artifact creatures; Telling Time with fewer than three cards in the library.

Fixed:
- Safe Haven returned its creatures without being sacrificed: in an optional price (`u~|...`) the flag `s` does nothing, the price "sacrifice ~" is `&Y`.

Open:
- The server commands `cast` and `land` still don't check the permission to play a card from exile (older finding): the page offers Theater of Horrors' cards only while the condition holds, a tampered browser could play them anyway.

## Version 24.67: shorter thinking time of the computer players

One factor (`THINK` in `src/ai.js`) for all budgets of the smart AI, no rule changed. Measurements: [AI-thinking-time.md](AI-thinking-time.md).

## Check of version 24.68 (requests 386 to 392, PR 60)

Tried at the table as a person, besides the tests of the package: about 60 situations, among them Caged Sun and Gauntlet of Power with basic and dual lands and with an opponent's lands; Iona against both sides; Voice of All, Giver of Runes, Flickering Ward and Benevolent Blessing against spells and Auras of several owners; Oona, Crosis, Treva, Dromar, Persecute and Addle with the other hands hidden until they are revealed; Dark Depths, Plague Boiler, Deadly Designs, Mazemind Tome, Endrek Sahr and The Cheese Stands Alone at the edge of their state; Hidden Predators and Lurking Jackals when the state ends again; Day of Black Sun with an indestructible creature; Trenzalore Clocktower, Tarnation Vista, Nyx Lotus and Selvala.

Fixed:
- Older: a person's Clone couldn't copy a creature with protection from blue (or Progenitus), because the page and the server treated the choice as a target. It went to the graveyard without a question. `okT` in `ui-board.js` leaves protection out for `cln` now, as it did for hexproof. Computer players were not affected.

Open (from the pull request, accepted):
- Curses of a color stay on a player who gains protection from that color.

## Check of version 24.69 (requests 393 to 398, PR 61)

Tried at the table as a person, besides the tests of the package: about 35 situations, each with a look at what every seat and a spectator sees. Among them Yedora's Forest giving mana, Yarus with a creature and an instant card, Ashcloud Phoenix, Backslide, Mischievous Quanar in response to an own spell, Brine Elemental over two untap steps, Ghastly Conscription, Jeskai Infiltrator, Ixidron and Ixidor with an instant card, mana of Overgrown Zealot for turning up only, a face-down creature that is stolen, cloned, destroyed or returned to hand, turning up in an opponent's turn.

Fixed:
- `seesDown` failed for a spectator (seat -1). The server builds that view after every step of every online game, also without a spectator, so each online game would have stopped as soon as a card lay face down. The seat may be missing now. Test in `learning-393.test.mjs`.

## Check of version 24.70 (requests 399 to 401, PR 62)

Tried at the table as a person, besides the tests of the package: about 90 situations, with the view of every seat and of a spectator. Among them Ashaya (landfall, mana, tokens, Stone Rain, Armageddon, a creature back in hand), Toph, Maskwood Nexus, Encroaching Mycosynth and Biotransference with a creature spell, Kudo and March of the World Ooze in both orders, Olivia, Ygra, Bello in the next player's turn, Infernal Vessel and Valkyrie's Call twice, copies of all kinds, sources that leave.

Fixed:
- Opalescence didn't see what Enchanted Evening makes an enchantment. Lands are 0/0 creatures now and die, in either order (`opalStamp`).
- The condition of `N:tty` was asked before any type was given. Starfield of Nyx now counts the permanents that Enchanted Evening makes enchantments (`giveTypes`). Tests for both in `learning-399.test.mjs`.

Open:
- Blood Moon doesn't see the types that `N:tty` gives: a creature that is a Forest through Ashaya stays one (dependency, CR 613.8).
- The server command `land` checks neither the zone nor that the card is a land. The page never offers it, but a changed browser could play any card that way. Older than this package.

## Check of version 24.71 (requests 402 to 406, PR 63)

Tried at the table as a person, besides the tests of the package: about 80 situations, with the view of every seat and of a spectator. Among them the four eminence commanders in the command zone and on the battlefield, Esix with tokens, copies, Treasures, attacking tokens, X = 0 and a refusal, embalm and eternalize with a discard and at the wrong time, squad with discarded and exiled cards, Myrkul, Brenard, Kaya, Oko, Yenna with an Aura, Shredder, Mardu Siegebreaker, Mirror Universe Intrusion with a wrong target.

Fixed:
- A person who exiled one card from a graveyard with a click (`tc`, `exileFromGy` in `ui-flow.js`) got a card that didn't belong to the permanent: `xl` was missing, because `SRC` wasn't set. Dino DNA could not copy it, and Hazel's Brewmaster (older) had no abilities from it. Test in `learning-402.test.mjs`.

Open: the small points named in the pull request (Vesuvan Duplimancy with a declined second target, unearth without the stack, Myrkul's fixed 20).

## Check of version 24.72 (requests 407 to 418, PR 64)

Tried at the table as a person, besides the tests of the package: about 70 situations. Among them cascade into an Adventure card, a double-faced card and a card with X, cascade under Rule of Law, Teferi and Drannith Magistrate, two cascades at once (Zhulodok), Mizzix's Mastery with overload, cipher, rebound, Fires of Invention (limit, own turn), Chandra's ultimate, hidden cards in the view of the other seats and of a spectator.

Fixed:
- "Without paying its mana cost" by a permission (`fcs`, `fcp`: Omniscience, older, and Chandra, Flame's Catalyst) skipped the additional cost of the spell: Harrow without a land, Altar's Reap without a creature. The same held for every other alternative cost without an extra part. `altExtras` in `free-casting.js` now adds it for people and computers; the card menu shows one button for each way to pay.
- Cost increases (Thalia, Sphere of Resistance) were ignored when an effect casts a spell for free (cascade, Omnispell Adept). `freeTax` now takes them, the commander tax and the reductions from `costOf`.
Tests in `learning-407.test.mjs`.

Open: an additional cost with a number of your choice (`vary`) counts as zero for a free spell; an alternative cost that has an extra part of its own does not add the additional cost.

## Version 24.73: endless loop in 24.72 fixed

The computer games with the changed cards found it ("Maximum call stack size exceeded", 3 of 27 games), but 24.72 was merged before that result was read. Our mistake in the review, not one of the tests. `freeWorth` asks `spellScore`, which asks `freeWorth` again when a graveyard or hand holds two cards that cast for free (Mizzix's Mastery, Invoke Calamity). Inside such a look another one now counts as a fixed value (`freeLooks`). Test in `sc-learning-407-engine.js`.

## Check of version 24.74 (requests 419 to 424, PR 65)

Tried at the table as a person, besides the tests of the package: about 90 situations. Among them escape with too few cards, escaped creatures that go back to the hand, choices by each opponent, Auras without a legal host, several attached cards at once, damage equal to the returned card, cards from the hand or graveyard with the view of the other seats and of a spectator, Living Death and Scrap Mastery with both sides.

Fixed:
- Pre-War Formalwear was not attached when a person picked the card: the target in `cx.tg` still had the object id from the graveyard, and `eqa,S,Z` compares it. `J` now takes over the new id. Test in `learning-419.test.mjs`.

Open: the small points named in the pull request (Daretti's sacrifice can be declined after activating, Obscura Confluence's connive only for creatures of yours, Auras that return together can't enchant each other).

## Check of version 24.75 (requests 425 to 430, PR 66)

Tried at the table as a person, besides the tests of the package: about 45 situations. Among them cards that come back when Brain Maggot or Deep-Cavern Bat leaves, a hand that only one player may see in the view of the others and of a spectator, discards caused by yourself and by an opponent, both at once with Dark Deal, connive of a chosen creature, a card cast for {2} more by its owner.

Fixed:
- `N:ndc` (Tamiyo, Collector of Tales) did not stop `Q,N,T,c` (Duress, Thoughtseize) and discards of named cards (`dnn`, `nrv`). They ask `discardBanned` now.
- Vendilion Clique: the chosen card is revealed (new flag `r` of `hnd`). The log said only "a card".
Tests in `learning-425.test.mjs`.

Open: the small points named in the pull request ("target creature connives" offers a person only creatures of their own).

## Check of version 24.76 (requests 431 to 435, PR 67)

All 137 changed cards were compared with their texts. Tried at the table as a person, besides the tests of the package: about 60 situations. Among them several token rules at once (Academy Manufactor, Peregrin Took, Chatterfang, Doubling Season, Worldwalker Helm), two cards that want the same damage, redirected combat damage with lifelink and deathtouch, Abundance and Obstinate Familiar for each card of a Divination, a library looked at instead of a draw in the view of the others, two rules about the amount of damage in either order.

Fixed:
- Chatterfang with Academy Manufactor made one Squirrel for a Treasure instead of three. "That many" extras without a filter count the whole set now (`setSize`).
- Older gap, found with Doc Samson: a planeswalker entered with its printed loyalty and a battle with its printed defense, whatever Doubling Season, Vorinclex or Pir said. `entC` and `enter` ask `ctMore` now, and so does a Clone. The cost of a loyalty ability asks it, too (`why` is `cost`); Doubling Season has the new argument `E` of `N:cm`, because it only counts what an effect puts.
Tests in `learning-431.test.mjs`.

Open: Aladdin's Lamp can be activated with X = 0 (the draw then happens as usual). When several rules change the loyalty for a cost, they are applied in the best order without a question. The points named in the pull request (Words cycle and Aladdin's Lamp aren't used by computers, replaced scry and explore).

## Check of version 24.77 (requests 436 to 441, PR 68)

All 214 changed cards were compared with their texts. Tried at the table as a person, besides the tests of the package: about 50 situations. Among them both kickers alone and together, a Volver without the kicker that gives the ability and after leaving and returning, sneak in a real combat with a creature and a sorcery, prowl with a changeling, freerunning with a commander, web-slinging with a tapped and an untapped creature, control effects that check their target again on resolution.

Fixed:
- Older gap: with an alternative cost (Omniscience and others), the server accepted a kicker without its mana being paid, and the page didn't offer it. `payFor` adds the kicker now (`altKick` in cast-ways.js), and there is a button for each kicker that can be paid.
Tests in `learning-436.test.mjs` and `u9.json`.

Open: with an alternative cost only kickers that cost mana without {X} are possible; squad, strive, replicate and the like aren't, and computers don't kick a spell they cast that way. A person who casts for madness with {X} gets the greatest X. Nix doesn't counter the copy of a spell that was paid for.

## Check of version 24.78 (requests 442 to 447, PR 69)

All 83 changed cards were compared with their texts. Tried at the table as a person, besides the tests of the package: about 75 situations. Among them moves of every kind of counter (+1/+1, -1/-1, keyword, stun, loyalty, lore, a card's own kind), moves under Doubling Season, targets in the wrong order, last chapters reached by another lore counter, and counters of permanents that leave.

Fixed:
- Lily Bowen: with a power of 9 to 16 she doubled her counters and lost all but one in the same upkeep. Her two conditions were decided separately (`>#^` instead of `>^#`).
- "If it had counters on it" and the number of those counters left out loyalty (`cc` in `info`): Resourceful Defense and Yuna didn't trigger for a planeswalker.
- Slumber counters (Arixmethes) weren't known to the new effects: Vampire Hexmage couldn't wake it.
Tests in `learning-442.test.mjs`.

Open: once cards that forbid counters run by themselves (Tatterkite, Solemnity, Melira's Keepers, Blossombind), a move onto such a permanent must not remove the counters from the other one (CR 122.5, `counterMayLand`). Today these cards ask. Arixmethes still asks for its own slumber counter when you cast a spell.

## Check of version 24.79 (requests 448 to 455, PR 70)

All 196 changed cards were compared with their texts, including the keywords. Tried at the table as a person, besides the tests of the package: about 60 situations with attack and block rules, costs to attack and block, orders for a turn, goad and toughness as damage.

Fixed, card data (a sentence or keyword of the text was missing although the card ran by itself):
- Grakk (draws), Oppressive Rays (abilities cost {3} more), Leviathan, Sightless Brawler, Inkwell Leviathan (shroud), Marjhan (doesn't untap).
- Infect, wither, shadow and horsemanship are taken from the text now when a hand rule doesn't name its keywords (`merge.js`): Chained Throatseeker, Kulrath Knight, Ma Chao, and the older Dauthi Voidwalker and Soltari Guerrillas.
- Nils, Zangief and Glaring Spotlight ask again for the part the engine can't do.

Fixed, engine:
- Intimidation Bolt: the damaged creature couldn't attack either. The filter `oth` of `cbt` was replaced by "not the spell itself"; it is called `notZ` now.
- Older gap: a negative number in `N:acl` (abilities cost more) had no effect, so Skyseer's Chariot and Anointed Peacekeeper didn't tax abilities.
- The log wrote "attacks A thises turn".
Tests in `learning-448.test.mjs`.

Settled by this package: the server's `atk` refuses permanents that can't attack.

Open: that a creature must attack is enforced by the page only, not by the server. Venser's -1 reaches only the creatures that are there when it resolves. Mana abilities are still free under Oppressive Rays when mana is paid automatically.

## Check of version 24.80 (requests 456 to 463, PR 71)

All 199 changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 80 situations. Among them Equipment that moves, is destroyed or whose creature leaves or is blinked, costs paid with the Equipment, abilities on opponents' creatures, mana from a creature that just arrived, and the top card of the library in every player's view.

Fixed:
- The Reaver Cleaver made its Treasures twice for damage to a planeswalker: `learn.js` adds the `xhW` trigger itself.
- The Spear of Bashenga: `evmon` looks at the attacker in an attack trigger. New condition `defmon`: the defending player is the monarch.
- "When ~ enters, if enchanted permanent is …" (Volition Reins, Howl of the Hunt) was asked before the Aura was attached and never happened. `etb` shows the condition the host now, and for a person, who picks it afterwards, it waits for the resolution.
- Assault Suit: an edict could be answered with the creature that can't be sacrificed, and then nothing was sacrificed.
Tests in `learning-456.test.mjs` and `sc-learning-456-engine.js`.

Open: abilities "enchanted creature has …" that are written as a trigger of the Aura (Combat Research, Glowcap Lantern's top card) belong to the controller of the Aura, which only matters on an opponent's creature. Nerd Rage there doesn't change that opponent's hand size.

## Check of version 24.81 (requests 464 to 467, PR 72)

All 110 changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 60 situations. Among them Roles that are replaced, lose their creature or are on an opponent's creature, animated permanents that are bounced, blinked or lose their source, and Curses whose player loses.

Fixed:
- Chimeric Mass and Myth Realized died as 0/0 when they became creatures: `cc` is not an amount the engine knows. The rules use `qc` now (the card's own counters).
- Curse of Vengeance had the same amount. A computer got 2 life and 2 cards whatever the number of counters was, because an unknown amount falls back to a guess, and a person was asked to do it by hand. The `xgo` trigger carries what the Curse last was (`subj`).
- Ascendant Spirit lost Warrior and Angel with its last ability, which then couldn't be used again.
Tests in `learning-464.test.mjs` and `sc-learning-464-engine.js`.

Open: Cruel Reality asks whether the player controls a creature or planeswalker, not whether it can be sacrificed.

## Check of version 24.82 (requests 468 to 472, PR 73)

All 149 changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 45 situations. Among them copies with X, of a commander, of Auras and permanents, copies several players make, storm with the spells of the others, one more copy with Twinning Staff, and cards from the top of the library on an opponent's turn, for life and once each turn. Commands with cards of another player's library or deeper in the own one are refused.

Fixed: The Walls of Ba Sing Se and Dawnglade Regent had the same error as Avacyn (request 472), only creatures were protected. The text reader (`learn.js`) wrote that rule itself; it writes `perm` now. No defect in the package itself. The numbers of the last tokens had moved (Cat, Dog, Frog); rebuilt from main's `cards.gz`, they are unchanged and the ten new ones are at the end.
Tests in `learning-468.test.mjs` and `sc-learning-468-engine.js`.

Open: computers don't answer their own spell with a modal copy spell (Choreographed Sparks).

## Check of version 24.83 (requests 473 to 477, PR 74)

All 74 changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 25 situations. Among them permissions whose source is gone, cards face down in exile in every player's view, and cards of other players.

Fixed: the new check for cards in exile (`exiledOk`) also refused a card that went to exile after its Adventure, so no person could cast Bonecrusher Giant and its like from there any more. It is allowed again, for its owner and not as an Adventure a second time.
Test in `learning-473.test.mjs`.

Open: computers don't cast a card that is on an Adventure (`i.adv` isn't in `xpL`).

## Check of version 24.84 (requests 478 to 480, PR 75)

All 163 changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 50 situations. Among them searches by several players one after the other, search bans, other players' libraries, what every player and a spectator can see meanwhile, and costs with three different creatures.

Fixed: the log named a card that an effect without a quality could put onto the battlefield, also when it went to the hand (Treasure Chest on a 20). Now only cards that go to a public zone, or that an opponent chooses among, are named. Test in `learning-478.test.mjs`.

Open, as Opus 3 reported: Scheming Symmetry lets a person choose only one player; Iron Man, Titan of Innovation and Druid of the Emerald Grove still ask; Auratouched Mage that has left the battlefield also finds Auras that couldn't have enchanted it.

## Check of version 24.85 (requests 481 to 491, PR 76)

All changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 45 situations. Among them damage that is dealt back during combat, damage that can't be prevented, two effects that change the same damage, forged amounts of X energy, and every row of several dice tables.

Fixed: Power of Persuasion on a 20 gave control for good (`sj,S` without a duration); it is `sj,S,N` now, until the end of your next turn. The log line of `sj,S` said "undefined gains control". Test in `learning-481.test.mjs`.

Open, as Opus 3 reported: prevention divided among targets (Remedy, Embolden), Hallow, Battletide Alchemist, Protean Hydra, Deadlock Trap and Hammer Jammer still ask.

## Check of version 24.86 (requests 492 to 497, PR 77)

All 72 changed cards were compared with their texts, keywords and mana included. Tried at the table as a person, besides the tests of the package: about 55 situations. Among them copies of planeswalkers, Sagas, Classes, battles, Auras and Equipment, copies that blink or go back to the hand, two copy effects on one permanent and every way a copy ends.

Fixed, with tests in `learning-492.test.mjs`:

- Scion of the Ur-Dragon never became a copy for a person: only the computer's search remembered the card found (`X.su`), not the server command `srch`. It is kept only when the card goes to a public zone.
- The Mycosynth Gardens lost "{1}, {T}: Add one mana of any color". A hand rule in `rules.js` switched off the step of `merge.js` that restores such a filter from the text. That step runs for hand rules without their own `mana`, too; no other card changed.

Accepted: two Kimahris that copy each other keep one trigger each instead of collecting them, which leaves the letter of the rules.

Open, as Opus 3 reported: Metamorphic Alteration, Wall of Stolen Identity, Mocking Doppelganger, Deceiver of Form, Dermotaxi, Soul Foundry, Prototype Portal, Hall of Echoes, Springheart Nantuko and Hofri still ask.

Seen once in `tests/u-phone.js` and not in the next run (the games are random): on a phone 350 px wide, in the view of all boards, an opponent's battlefield was a little taller than its frame. This package doesn't touch the phone layout. Open for the interface.

## Check of version 24.87 (requests 498 to 503, PR 78)

All changed cards were compared with their texts, keywords and mana included; for the roughly 100 cards whose mana only got a flag, that flag was checked against the sentence. Tried at the table as a person, besides the tests of the package: about 80 situations with signets, bounce lands, lotuses, restricted mana, Auras on lands, tapping by hand and taking it back.

Fixed, with tests in `learning-498.test.mjs`:

- With several signets the plan tapped one that wasn't needed. `planPay` leaves out every source with a fee that it can do without.
- Taking back a signet tapped by hand lost the {1} that had paid for it. It returns to the pool (`paid` in `i.pm`).
- What was left over from a source with a fee and a restriction (Great Hall of the Citadel) had lost the restriction.
- Lotus Ring did nothing: an activated ability is given with `N:ga`, `N:gt` is for triggers. Its test didn't try the ring.
- The test of Steelswarm Operator ended in a comparison that could never fail. It checks the payment now.

Open:

- A bounce land that makes more than its two mana (Wild Growth, Mana Reflection) gives any combination of the colors. What Timeless Lotus leaves over after a generic cost is any combination of the remaining colors, too.
- Under Urborg, Tomb of Yawgmoth or Chromatic Lantern a bounce land gives two mana of the added color. It should give one, as a separate ability. This is older than the package; `modes` could do it now.
- As Opus 3 reported: restricted mana doesn't pay taxes, and mana for kicked spells, cumulative upkeep, foretelling, freerunning and devoid still asks.

## Check of version 24.88 (requests 504 to 508, PR 79)

All 67 changed cards were compared with their texts, keywords included. Tried at the table as a person, besides the tests of the package: about 40 situations, among them abilities of permanents that left, abilities that come back when Tishana's Tidebinder leaves, modes that counter, and Kira with your own Auras.

Fixed, with tests in `learning-504.test.mjs`:

- Green Slime had lost "Foretell {G}" with its new hand rule.
- Reality Shift (older, found with a deck from play): the caster manifested instead of the controller of the exiled creature (`S:mnf,1,Z`).

Accepted: `sc-modes.js` expects Sublime Epiphany to counter an ability now instead of asking.

Open, as Opus 3 reported: Overcharged Amalgam exploits only if there is something to counter. Abilities of people that never lie on the stack (equipping, some choices) can't be countered by an opponent, and a person can't counter a waiting ability of their own. Diffusion Sliver is done as ward {2}. Strict Proctor, Ayesha Tanaka, Consign to Memory, Psychic Rebuttal, Insidious Will, Kopala and Radiant Performer still ask.
