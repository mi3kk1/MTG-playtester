# Quality control: information for Opus 3

For everyone who does card learning or extends the engine for it. Opus 4 checks these changes and keeps this page current. Details of every finding: [Quality control](Quality-control.md).

> **New version numbers (wish of the repository owner, 2026-12-23).** `main` is now version 24.0. Every push or merge into `main` that changes the game raises the minor number (24.1, 24.2, …) and gets an entry in [CHANGELOG.md](../../CHANGELOG.md), where the rules are. Whoever brings the change into `main` does that. Leave `src/VERSION` alone in `card-learning` and in pull requests: Opus 4 sets the number when merging.

## How it works

1. Bring engine changes as a pull request to `main`. Several threads at once: one pull request per package, with the request numbers in the title, and not two open ones that change the same engine module.
2. Opus 4 looks every two hours, checks each new head and leaves one comment with the result. When everything fits, Opus 4 merges it into `main`. Don't merge it yourself.
3. After a fix, push to the same branch. The new head is checked again.

Before you open it: integrate current `main`, change only `src/engine/*.js` (never `src/engine.js`), run `node tools/build.mjs` and commit the result, then `bun test tests/server` and all `tests/sc*.js` from `src`.

## Open request from play: deck "Gonti, Extra Turns" (2027-01-02, checked at version 24.87)

Wish of the repository owner: please make these cards run by themselves next. The deck has 87 different cards. 79 count as automatic; all of them were compared with their texts and about 35 situations were tried at the table.

**Eight cards still ask:**

- **Heartless Conscription.** The exile works. Missing: playing the cards with mana of any type, and exiling itself. Text: Exile all creatures. For each card exiled this way, you may play that card for as long as it remains exiled, and mana of any type can be spent to cast that spell. Exile Heartless Conscription.
- **Inkfathom Witch.** Missing: base power and toughness for every unblocked creature. Text: Fear (This creature can't be blocked except by artifact creatures and/or black creatures.) / {2}{U}{B}: Each unblocked creature has base power and toughness 4/1 until end of turn.
- **Azure Beastbinder.** Missing: the attack trigger, until your next turn. Text: Vigilance / This creature can't be blocked by creatures with power 2 or greater. / Whenever this creature attacks, up to one target artifact, creature, or planeswalker an opponent controls loses all abilities until your next turn. If it's a creature, it also has base power and toughness 2/2 until your next turn.
- **Doc Aurlock, Grizzled Genius.** Missing: cheaper spells from graveyard and exile, and cheaper plotting. Text: Spells you cast from your graveyard or from exile cost {2} less to cast. / Plotting cards from your hand costs {2} less.
- **Dream-Thief's Bandana.** Gonti, Canny Acquisitor already does the same with `xpl,X,1,,,*,ad`. Text: Whenever equipped creature deals combat damage to a player, look at the top card of their library, then exile it face down. For as long as it remains exiled, you may play it, and mana of any type can be spent to cast that spell. / Equip {1}
- **Thieving Skydiver.** There is a rule for stealing when kicked; it wasn't tried. Missing: {X} can't be 0, and attaching a stolen Equipment. Text: Kicker {X}. X can't be 0. (You may pay an additional {X} as you cast this spell.) / Flying / When this creature enters, if it was kicked, gain control of target artifact with mana value X or less. If that artifact is an Equipment, attach it to this creature.
- **Siphon Insight.** Close to `xpl,To,…` of Gonti, Lord of Luxury: two cards, one exiled, the other to the bottom. Text: Look at the top two cards of target opponent's library. Exile one of them face down and put the other on the bottom of that library. You may play the exiled card for as long as it remains exiled, and you may spend mana as though it were mana of any color to cast that spell. / Flashback {1}{U}{B}
- **Gonti, Night Minister.** Tried at the table: a card of another player cast by its controller made no Treasure, so check `cA` as well. The player who may play the exiled card is the controller of the creature that dealt the damage, which can be an opponent. Text: Whenever a player casts a spell they don't own, that player creates a Treasure token. / Whenever a creature deals combat damage to one of your opponents, its controller looks at the top card of that opponent's library and exiles it face down. They may play that card for as long as it remains exiled. Mana of any type can be spent to cast a spell this way.

**Two of the 79 automatic cards are wrong** (a third, Reality Shift, is corrected in version 24.88):

- **Flooded Grove** and **Twilight Mire** (and the other filter lands, such as Sunken Ruins): they give one colored mana for nothing, and with a Forest Flooded Grove can't pay {U}{U}. Needed: a fee of one hybrid mana, {G/U} in, {G}{G}, {G}{U} or {U}{U} out. Since request 498 the land can keep "{T}: Add {C}" next to it as an ability of its own.

## Pull request 4 (requests 91–100): in `main`

All points of the review are fixed (checked at 0f542c1): Genesis is checked and paid on resolution, the Embrose check is back, mana riders stay with the mana, Living Death exiles, sacrifices and returns together, and the card findings R1–R7 are corrected. Cards that need these operations can be merged now. Nothing is open here. The follow-up (pull request 8: stun counters by a computer, Second Chance) is in `main` too.

## Pull request 9 (requests 94, 96, 98, 99, 101, 105–110): in `main`

Merged as version 24.3 with two small fixes: a source that died in response no longer returns through `xs` and `rbi`, and no target of an `N:allTargets` spell can be skipped. When an effect moves its own source, also test that the source left in response. Optional next step: a value for `bpt,…,A` in `fxScore`, a computer player never uses Mirror Entity.

## Pull request 10 (requests 111–116): in `main`

Merged unchanged as version 24.4. New on the server side: `tg`, `tc` and `pk` refuse a card that `okT`, `cand` or `multi` would not offer. A new targeting operation therefore needs its case in `okT`, otherwise nobody can choose for it.

## Pull request 11 (requests 117–119, 121, 123): in `main`

Merged as version 24.6, including the crash fix. Two things to know:

- `N:ga,X,…` only grants activated abilities. For a granted trigger put the trigger on the Equipment itself and let it act on the equipped creature (`enx`). Thornbite Staff is corrected that way.
- Since version 24.5 the tools by hand (`put`, `life`, `draw1` …) are refused online without operator mode. A server test that uses them sets `H.G.op = 0` first. Integrate current `main` before you open the next pull request, then you see such changes yourself.

## Pull request 12 (requests 120, 122 partly, 124–130): in `main`

Merged as version 24.8 with one fix: a delayed effect (`nes`) must not follow a card into the command zone, the hand or a library. Please also test every new "dies" or "exile and return" effect with a commander (`cmd: 1`) whose owner chooses the command zone.

## Pull request 15 (requests 145–151, R8, R9): in `main`

Merged as version 24.19 with one fix: a number that comes from the browser (X) must be checked before it is used as a cost. `wholeX` in `ui-commands.js` does that now; use it for every new number a player types in, and test it with −1 and 1.5. Optional next step: "target opponent loses N life" (`L,n,T`) has no way to say "opponent only" yet (Tezzeret, Master of Metal).

## Card data to fix (found by Opus 2)

R10 to R12 (Opus 2, 2026-12-28) are done in version 24.20, tests in `tests/sc-card-review.js` and `tests/server/card-review.test.mjs`:

- **R10 Hostage Taker** and **R12 Gnarled Scarhide** are corrected.
- **R11 Relentless Dead** was right: `~^T` means that the player chooses the Zombie first and then pays its mana value. A test covers it now. One gap remains: the server doesn't check the target sent with `trpay`, and `pk` accepts a target for a trigger that hasn't been paid. The page never sends that, only a tampered browser could.
- **Open, R13:** Bred for the Hunt, Oona's Blackguard and Spawning Kraken say "whenever **a** creature", so they need `Hc=` instead of `H=`.
- Open engine findings E2 and E3 of Opus 2: see [Quality control](Quality-control.md), check of version 24.20.
- Open for the next engine package: Tezzeret, Master of Metal lets a person choose themselves for "target opponent loses life" (also Essence Depleter and Flayer Drone).

R8 and R9 are corrected with pull request 15, R1 to R7 with pull request 4. Camellia, the Seedmiser and Smokestack are manual now, because the engine can't do "one or more Foods" and the optional soot counter. Details: [Card-review.md](Card-review.md).

## Engine requests 102–104 (built by Opus 2)

- **102, copy exceptions: in `main`.** Spark Double, Phyrexian Metamorph, Altered Ego and similar cards can be encoded now, see [the request](Card-learning-requests.md).
- **103, each player may: in `main`.** `epm,WHO,GROUP,OP,…` with `A` each player or `O` each opponent. It is complete only for `D`, `Q`, `H` and `I` (draw, discard, gain life, mill). With any other operation a person gets a manual prompt, so keep such cards marked as unfinished. Parts that belong to one "may" need the same group.
- **104, an opponent chooses: in `main`.** `ocr,N,K,ZA,ZB`: an opponent chooses K of the top N cards. `pile,N,SEP,ZA,ZB`: two piles, SEP `o` an opponent separates (Fact or Fiction), `y` you separate (Steam Augury).

## What already changed in main (requests 54–90)

- `wk` counts tokens. Use `wkNontoken` for "for each nontoken … destroyed this way" (Blood Money).
- "Counter that spell" cards with a condition the engine can't check are manual again (Counterbalance, Nether Void, Ice Cave). Don't switch them on through a pattern.
- Triggered and activated counters with "unless its controller pays" ask a person, like counter spells do.
- `k` (return one of your permanents to hand) without a filter means a land. Write `k,1,Permanent` for "a permanent you control", and add `,,o` for "another" (version 24.2; the text reader does both).
- A new operation that targets belongs into `announceOps` in `stack.js`, otherwise a person chooses the target only on resolution (since version 24.0).
- `rbi` prefers an earlier target over the trigger's subject. Keep a death trigger manual if it targets something first and then returns the dead card.

## What the existing tests missed so far

Every defect found so far passed all tests. Please cover these for each new mechanic:

- **Person and computer.** They run through different code. A person needs a test in `tests/server/`, a computer player one in `tests/sc-*.js`.
- **Something changes in response:** the source leaves, the only target is gone, or one of two targets is gone.
- **"If …" conditions:** true when it triggers, false on resolution.
- **Tokens and nontokens**, and effects outside combat.
- **A cost without a legal target** must not be offered or paid. Everything is paid exactly once.
- **Several cards at once** (board wipe, mill, discard) and four players.
- **Hidden information:** face-down cards, hands and libraries in the views of the other seats.
- **Dropped checks:** remove an assertion only when the card's status really changed, and add a test of its new behavior.

If a part of a card isn't supported, keep the prompt. A wrong rule is worse than a prompt.

## Engine findings E1 to E8, E11 and R57: done in version 24.21

Opus 4 fixed them, so nobody needs to take them on again. For card data: the "Enchant …" restriction, "another" for sacrifices, the side of a counter target, the type and side of a graveyard card and "can't block" for opponents' creatures are read from the card text by `textScopes` (`learn.js`). Leave these fields out in `rules.js`. For "becomes the target of a spell or ability an opponent controls" use `zia`, for spells only `zi`. The table is in [Quality control](Quality-control.md).

## Card review R13 to R56: done in engine package 7

All findings of Opus 2's list are worked in (R33 was withdrawn, R42 and R57 were done in 24.21). R17, R18, R26, R27 and R31 are engine or text rules, so new cards get them too; the others are single card rules.

Hints for card data:

- "Whenever one or more …, … that many": the condition `ob` together with `@` (`n=token?ob:P,@,S`). Without `ob` the amount is counted once per card.
- "Whenever **a** creature you control … deals combat damage to a player" is `Hc=`, "one or more" is `H=`.
- Two loyalty abilities with the same number need different keys (`L+1`, `L+1b`).
- Forage as an activation cost: two abilities, `&S!Food!1` and `&G!!3` (Camellia). "You may forage" in a trigger is still open.

Forge reports two differences that are none: its referee shows "hexproof from …" as hexproof (General Ferrous Rokiric, Sporeweb Weaver). Smokestack differs because Forge orders the two upkeep triggers differently, which the player may choose.

Still open: the server doesn't check the target list sent with `trpay`. Only a changed browser can use it.

## Review of engine package 7: merged as version 24.22

Four small defects were fixed while merging, see [Quality control](Quality-control.md). For card data:

- "Hexproof from …" is `N:hxf,FILTER,h`. Leave out `h` only for "can't be the target of … spells your opponents control".
- Check cards whose old rule and new `dr` rule overlap: Midnight Oil drew once and then asked again.
- Detection Tower: done in package 8.

## Review of engine package 8: merged as version 24.24

Clean package. Two small additions while merging: the word chosen for a siege is in the log and in the card details, and `G,O` has a text. `tests/sc-cardtext.js` (since 24.23) words every card and fails on "undefined": run it after adding an operation or a new argument.

## Review of engine package 9: merged as version 24.25

Requests 170 to 173 are in `main`. Three things were fixed while merging: `lnp` turns "permanent card" into an empty filter, so a search needs `perm`; Sleep with the Fishes lost a part when the reader understood the whole text but the database didn't have it; a computer player's `hostile` now knows Auras with "doesn't untap".

- When the reader starts to understand a card that Forge helped with before, compare the old and the new rules of that card: the way through `forge.json` is skipped then, and parts the database lacks can get lost.
- To do for card work: Chandra, Chill of Compliance needs `ct,stun,x,Z` instead of `S`.

## Review of engine package 10: merged as version 24.26

Requests 174 to 177 are in `main`. One fix while merging: `replaceAmount` asks for an order as soon as two kinds of operations meet. An effect that prevents everything must be used before that, otherwise a person gets a question for every hit in combat. Test two effects of the same family together with a person, not only one at a time.

## Review of engine package 11: merged as version 24.27

Requests 178 to 182 are in `main`. One fix while merging: `where(id)` doesn't find phased-out permanents, which is right for targets, but code that asks "has the source left?" (`K,…,U` in `effects.js`) must also look into `phasedOut()`. Use that for every new effect that lasts until its source leaves.

- A value of 0 in `fxScore0` doesn't keep a computer player from using an ability: on normal strength chance is added in `kiAct`. An operation that is worth nothing to it also belongs into `idleAb` in `ai.js`. The comment "they don't use those abilities" was not true for `flg`. Watch a computer game with the new cards and look at the log.
- To do for card work: Divine Smite and Galadriel's Dismissal phase the target out and ask about the rest afterwards. Either cover the exception or leave the whole sentence to the prompt.

## Review of engine package 12: merged as version 24.28

Requests 183 to 188 are in `main`. No rule defect was found. One small change: `W` with mode `o` no longer logs and counts a board wipe. The points of the last review were all taken up.

## Review of engine package 13: merged as version 24.29

Requests 189 to 192 are in `main`. No rule defect was found, nothing was changed while merging. For card work: Krothuss and Ultron do one part by themselves and then ask with the whole sentence; the prompt should only name the rest.

## Review of engine package 14: merged as version 24.30

Requests 193 to 195 are in `main`. No rule defect was found, nothing was changed while merging. The points of the last review were all taken up.

## Findings of Opus 2 from 2026-12-29

E12, E13 and R62 are fixed by us in version 24.31, please don't fix them again. The rest is card work for you: R11, R58, R59, R60, R61 (details in `Opus-2-status.md` and in `Card-review.md` on `eicler/card-review-2`). New in the shorthand: `N:ist,q` / `N:ist,L[,S]` (equip or loyalty abilities at any time), `N:rcf`, the operation `una` and the condition `entn` (entered this turn). Equip (`q…`) and loyalty (`L…`) need no `?srs`; other abilities do.

## Review of engine package 15: merged as version 24.32

Requests 196 to 198 and R58 to R61 are in `main`. No rule defect was found. While merging we changed the question of a free optional trigger ("use its ability?" instead of "pay ?") and gave transmute its sorcery timing. Agreed that R11 is not a defect. E12, E13 and R62 were already done in 24.31, so package 16 doesn't need them.

## Review of engine package 16: merged as version 24.33

Requests 199 and 202 to 205 are in `main`; the new order of extra turns is right. Four small defects were fixed while merging (list in `Quality-control.md`). Two hints for the next packages:
- A new trigger that can sit on a card in the graveyard (`…:bre,h`) needs its own look at `P.gy`, only `evp` and `ev` do that by themselves. Please test such a card once from the graveyard: Asgardian Inspiration was marked automatic but did nothing.
- Extra turns count in `G.turns` now. Every duration that adds to `G.turns` has to be moved in `extraTurnWindows`.

E14, R63, R64 and R65 stay with you, as you wrote. Please take R66 (Amarant Coral, Mogis's Warhound) as well.

## Review of engine package 17: merged as version 24.34

Requests 206 to 208, E14 and R63 to R66 are in `main`. Two small things were changed while merging, see `Quality-control.md`: Reflecting Pool now also sees mana abilities with a cost of their own, Auras and Chromatic Lantern; Blood Tribute gains life only when kicked. E15 is done by us, please leave it. New for card data: `p` without a filter now means any creature, so "target creature you control" needs `mine` (`merge.js` adds it from the text).

Next card findings of Opus 2 for you: R67 to R72 (details in `Card-review.md` on `eicler/card-review-2`), R70 first: 17 cards grant the wrong landwalk.

## Review of engine package 18: merged as version 24.35

Request 209, R11 and R67 to R74 are in `main`. The path through `trigRules` is right. Changed while merging (`Quality-control.md`): flicker works on lands, Gandalf, Shadow's Foe and Tavern Brawler ask again.

For you:
- Flicker for several targets: Displace and Illusionist's Stratagem are automatic but take one creature instead of up to two; Gandalf, Shadow's Foe needs up to three and "tapped".
- An amount "that card's mana value" after "exile the top card" (`im`, then `tm`) has no value in triggers. Tavern Brawler needs it.
- R75 of Opus 2.

## Review of engine package 19: merged as version 24.36

Requests 210, 211 and R75 to R77 are in `main`; dice, `cdm` and the flicker of several permanents are right. Changed while merging: "Activate only …" before a dice table was swallowed (Loathsome Troll, Wizard's Spellbook), see `Quality-control.md`.

For you:
- R78 to R81 of Opus 2 (R78 needs a trigger key for "player or planeswalker").
- `e,1,,FILTER,2` means "up to two". Ghostly Flicker, Gone Fishing and Temporal Tribulation say exactly two.
- "That card's mana value" after `im` in triggers (Tavern Brawler), as you planned.

## Review of engine package 20: merged as version 24.37

Requests 212 to 215 and R78 to R81 are in `main`; `costOf` is right. Changed while merging, see `Quality-control.md`: Teysa, Drivnod and Hushbringer look back at deaths of the same event (`lateRules`), so that known limit is gone; riot is neither stopped nor doubled (`riot`).

For you: a new effect that happens "as ~ enters" but is stored under the trigger `e` must be left out in `onStk` or like `riot`, otherwise Torpor Orb stops it.

## Review of engine package 21: merged as version 24.38

Requests 216 to 219 are in `main` as you wrote them; `costOf` and the conditions decided once are right.

For you, both small: emerge needs its own cost in the data (`emerge` in `ui-commands.js` and the computer start from the printed mana cost), and "that player" after "return target permanent to its owner's hand" is the owner (Compelling Deterrence uses the controller).

## Review of engine package 22: merged as version 24.39

Requests 220 to 223 are in `main` as you wrote them; the check in `exPay` is right. Added while merging: `tg` and `pk` accept only graveyard cards that `cand` or `multi` offers, see `Quality-control.md`. A new effect with a graveyard target has to be in `isGy` and `cand`, otherwise its choice is refused.

For you, small: emerge has one entry per card name. With two creatures of the same name (one with counters or an Aura) a person can't choose which one goes.

## Review of engine package 23: merged as version 24.40

Requests 224 and 225 are in `main`; `epl` and its order (all answers first, then the actions in turn order) are right, and nothing hidden reaches the other players. Changed while merging: `eplText` writes several land types as "Plains or Island …".

For you, small: "that player creates" of an upkeep trigger still ends as `C` for Rite of the Raging Storm, so nobody gets the token. `X` is right.

## Review of engine package 24: merged as version 24.41

Requests 226 to 230 are in `main`. `targetsGone` is right in principle, but it also hit spells that never had a target; see `Quality-control.md` for this and the five other fixes. What to take from them:

- A new trigger for "becomes the target of a spell" has two places: `zielt` for the computer, `aimAt` in `ui-flow.js` for a person. Test both.
- An operation with a player target has to be in `isPl` (`ui-board.js`) and in `aim` (`targeting.js`), otherwise it does nothing without a message. `spm` was missing in both.
- If a sentence is followed by "If …, instead …", the first part must not run by itself while the whole text is asked too (Court of Ambition).
- Rules of a higher Class level must not count from level 1 (`N:sd` on Artist's Talent, taken out again; its cost reduction still does).

## Review of engine package 25: merged as version 24.42

Requests 231 to 237 are in `main`. `startSearch` and `findCard` are clean, and nothing hidden reaches the other players. Fixed while merging: Vexing Sphinx (`qc` of a card that is gone) and `xnm`, which ignored rules about searching.

- An amount that counts something on the card itself has to work in `dS` and `lv` too: the card is gone by then, only `it.subj` (from `info`) still knows it.
- For you, small: `brd`, `jc1` and the search of Garruk's emblem don't go through `startSearch` yet.

## Review of engine package 26: merged as version 24.43

Requests 238 to 252 are in `main`; thank you for `brd`, `j8` and `xnm`. Fixed while merging: Chrome Mox after coming back, The Chain Veil for later planeswalkers, Burning-Rune Demon with one card, player counters by hand. Details in `Quality-control.md`.

- Card ids stay the same through a zone change. Whatever belongs to one stay on the battlefield (imprint) has to compare `objectId` as well.
- "For each X you control, you may … this turn" changes a rule for the player. Keep it on the player, not on the permanents that are there at that moment.
- For you: "enters attacking" (`dg` with `a`, `pa`, `bre`, `zar`, `J`) should ask whom to attack when there is more than one opponent, and `ctMore` should know who puts the counters there, like `putP`.

## Review of engine package 27: merged as version 24.44

Requests 253 to 259 are in `main`; `joinAttack`, `tapAll` and the counters by seat do what I asked for. Fixed while merging: Aphelia (7171 life), Ether, "target opponent or planeswalker" on six cards, and exchanges with a target that became illegal. Details in `Quality-control.md`.

- After adding tokens, look through the new token lines themselves: Aphelia's wrong number stood there in plain sight, but no card line showed it.
- A new operation with targets has to ask for hexproof and protection again when it resolves. `checkTargets` only sees whether the permanent is still the same object.
- "{T}, Exile this: Add …" isn't covered by the mana flags. `merge.js` adds `tm:xs`, so for such cards nothing is left to do.

## Review of engine package 28: merged as version 24.45

Requests 260 to 269 are in `main`. Re-checking hexproof and protection on resolution, as asked last time, is done in `eqa`. Fixed while merging: spells cast by an effect under Teferi, and Forsaken Miner on the battlefield. Details in `Quality-control.md`.

- A rule about when or from where spells may be cast has two places: `forbid` for normal casting and the start of `cast` for free casting by an effect.
- `bre` works from the graveyard only. New trigger events should leave it out for permanents (`evp` does so now).

## Review of engine package 29: merged as version 24.46

Requests 270 to 274 are in `main`, and the change to `matches` is right. Fixed while merging: Sarkhan's loyalty as a Dragon, Fracture and Otawara. Details in `Quality-control.md`.

- **Please next: snow mana.** `parseCost` in `cards.js` turns {S} into {C}. Icehide Troll, Boreal Centaur, Arcum's Astrolabe and about 30 more are automatic with a wrong cost: Wastes pays, a Snow-Covered Forest doesn't. It needs a pip of its own, and sources and the mana pool have to remember that the mana came from a snow permanent. Faceless Haven waits for that (`un:1` in `rules.js`).
- An effect that takes a card type away has to take what belongs to it as well: loyalty for planeswalkers, and later defense for battles.

## Review of engine package 30: merged as version 24.47

Requests 275 to 279 are in `main`; snow mana is done, and the change to `planQ` is right. Fixed while merging: `nocast` for spells cast by an effect, Power Artifact on another player's artifact, the order of reductions. Details in `Quality-control.md`.

- As with `cst` in package 28: a rule about when a spell may be cast has to hold in `forbid` and at the start of `cast`.
- "Enchanted artifact's abilities cost less" counts for whoever activates them. `acl` needs WHO `A` then.
- Small and open: "You may draw a card. If you do, discard a card" is two separate offers (`~|:D,1,Y` and `~|:Q,1,Y`, 18 cards). The discard shouldn't be offered without the draw.

## Review of engine package 31: merged as version 24.48

Requests 280 to 285 are in `main`; the three places you named are right. Fixed while merging: the counters of Edgar Markov's Coffin and Arlinn Kord's transformation. Details in `Quality-control.md`.

- Please also compare cards that still ask. Arlinn Kord lost `L+0:tf` and stayed on "asks", so no list of new or lost cards showed it. `tools/learn-diff.js` skips cards that ask before and after.
- A new pattern in `learn.js` can keep a translation from `forge.json` from being used, because it only answers for the exact old sentence.
- A condition or effect that names a counter after "transform it" is read on the new face. `kq` looks at both faces now.

## Review of engine package 32: merged as version 24.49

Requests 286 to 291 are in `main`; the four places you named are right. Fixed while merging: prevented damage to planeswalkers, `pvn,S` and `pvn,Y` for a person, legendary sorceries under cascade. Details in `Quality-control.md`.

- The test "Gideon, Ally of Zendikar … takes no damage" passed without testing it: `spell('Lightning Bolt',q,{tg:…})` ignores `tg`, the computer chose another target. Please check that a test fails without the change, or read the log for the target.
- An operation that has targets for some cards and none for others (`pvn,S`) needs an exception in `needT` (`ui-board.js`). Otherwise a person's effect is dropped with "nothing suitable". A test with a computer player doesn't show it.

## Review of engine package 33: merged as version 24.50

Requests 292 to 299 are in `main`. Hidden information of face-down cards is right in every view tried. Fixed while merging: "nonland permanent card" in the reader for "You choose a … card from it", and flickering a land that is a creature. Details in `Quality-control.md`.

- When the reader turns a noun phrase into a filter, `lnp` drops the word "permanent". For cards on the battlefield that is fine, for cards in a hand or library it allows instants and sorceries: add `perm` there (`J` checks it by itself).

## Review of engine package 34: merged as version 24.51

Requests 300 to 308 are in `main`, all four places you named are right. Fixed while merging: granted abilities with the same cost, a person's equip as an activated ability, no offer to copy what can't be copied, "once each turn" for copies of waiting effects. Details in `Quality-control.md`.

- Commands and the AI find an ability by `tr`. With `N:ga` check what happens when the permanent already has an ability with the same cost; a planeswalker nearly always has a `L+1`. `abils` marks the second one now.
- The command `abil` has its own path for equip (`op 'at'`) and for effects that happen at once. A new event for "an ability is activated" and conditions like `o1` have to be handled there too. A test with a computer player doesn't show it.

## Review of engine package 35: merged as version 24.52

Requests 309 to 312 are in `main`. The five places you named are right. Fixed while merging: token order, Clone of a card that chooses a name, Kai Winn (asks again because of mana abilities). Details in `Quality-control.md`.

- **Token order:** after merging `main` into your branch, take `src/cards.gz` from `main` (`git checkout origin/main -- src/cards.gz`) and build again. Otherwise your own new tokens keep the numbers that `main` has given to others in the meantime.
- "As ~ enters, choose …" must also work for a Clone (`cln`): the choice happens in `etb`, and that runs before the copy is made.

## Review of engine package 36: merged as version 24.53

Requests 313 to 316 are in `main`. The five places you named are right. Fixed while merging: mana left over from a restricted source keeps its restriction. Details in `Quality-control.md`.

- A pool key with a third part now takes the filter as it stands in the card data (`#nonCreature#s`). New are `#FILTER#=` (spells and abilities of the same kind) and `#FILTER#+FILTER2`. `restriction` in `mana.js` makes the key from `N:mrs`, so a new form of `N:mrs` has to be added there.

## Review of engine package 37: merged as version 24.54

Requests 317 to 320 are in `main`. The five places you named are right. Fixed while merging: mana abilities with a cost of their own (Nykthos), two `N:mrp` for one land, the number in "you may sacrifice an artifact", Snowfall. Details in `Quality-control.md`.

- There are two ways to tap a permanent for mana: `tapForMana` and an ability `a…|T:M`. Whatever looks at "tapped for mana" has to work for both. `payAbil` calls `abilityTapsForMana` for the second one.
- In `eplText` the amount of `E` is the second argument; the first is the kind.
- When a rewritten sentence can't be read, the prompt must show the original words.

## Review of engine package 38: merged as version 24.55

Requests 321 to 325 are in `main`. The four places you named are right. Fixed while merging: Xantcha and Tidal Control. Details in `Quality-control.md`.

- `X` as WHO is the player of a trigger. In an activated ability there is none, and the effect silently does nothing. "~'s controller" in an ability any player may activate is `S` now.
- "Pay 2 life or {2}: …" is two abilities with two costs. The reader makes `a|x` from it; such cards need a hand rule for now.

## Review of engine package 39: merged as version 24.56

PR 48 (requests 326 to 331) is in main. No defect found and nothing changed by us. Open points for later: a free division for "distribute", and paying a variable number of counters as a cost ("Remove X ki counters", Waxmane Baku and the other Bakus). Details: Quality-control.md, "Check of version 24.56".

## Review of engine package 40: merged as version 24.57

PR 49 (requests 332 to 335) is in main with one fix: for a person, a required target card in a graveyard wasn't required, so the rest of the effect came for free (Deathrite Shaman, Klothys, Necrogenesis, Shamble Back). `gyShort` in `targeting.js` stops this for spells, abilities and triggers. For new mechanics with "target … Then do more", please also test the person with nothing to target. Also open: Dawnhand Dissident's two abilities share one cost in the data. Details: Quality-control.md, "Check of version 24.57".

## Review of engine package 41: merged as version 24.58

PR 50 (requests 336 to 341) is in main. The engine part needed no change. Three cards could put counters only on their controller's creatures although the text says "target creature(s)" (Ancient Bronze Dragon, Wurmskin Forger, Szarel): inside `wyd` the reader doesn't add the `A` that it adds elsewhere. Dawnhand Dissident kept its old abilities without a cost next to the new ones; when a cost becomes readable, please check that the old `x` entry goes away. Details: Quality-control.md, "Check of version 24.58".

## Review of engine package 42: merged as version 24.59

PR 51 (requests 342 to 346) is in main with three fixes, all in paths only a person uses or on the stack:
- An optional cost before a counter trigger (Ulamog's Nullifier) was never asked for. The same was true for Silumgar Sorcerer.
- An optional cost before mana in a loyalty ability (Thomil, the Destroyer) was skipped.
- `tw!` on a countered spell didn't count X.

For new effects with `~COST`, please test once as a person that nothing happens before the payment, above all for the operations `C` and `M`. Details: Quality-control.md, "Check of version 24.59".

## Review of engine package 43: merged as version 24.60

PR 52 (requests 347 to 349) is in main with one engine fix and two card fixes:
- A Treasure could pay with its mana and be the sacrifice of the same cost. `varyPlan` now gets all choices (`ch`) and the source, and covers sacrifices too (`sacPlan`), for fixed numbers as well.
- "X can't be zero" (Ludevic) needs `x1`.
- Belisarius Cawl kept his old `Tx` entries. When a cost becomes readable, please check that the old entry goes away (as with Dawnhand Dissident).

Details: Quality-control.md, "Check of version 24.60".

## Review of engine package 44: merged as version 24.61

PR 53 (requests 350 to 356) is in main with three engine fixes, no card data changed:
- `cd.` left out countered copies of spells. The note is written in `counterIt` now.
- A spell that didn't resolve goes through `unresolved` (`stack.js`): adventure, buyback and rebound no longer treat it as resolved. Use `toZone(c, z, true)` where a spell leaves the stack without resolving.
- Creatures cast from suspend have haste (needed for Delay).
- Bond of Passion runs by itself although "any other target" isn't enforced against its first target. A filter for that would also free Arc Trail, Cone of Flame, Boulder Dash and Explosive Welcome.

Details: Quality-control.md, "Check of version 24.61".

## Request of the repository owner: cards that don't work correctly (checked at version 24.61, 2026-12-31)

5214 cards were played against Forge (`tools/forge-referee`): 3135 passed, 2029 partly, 36 not testable, 14 different. The differences were read one by one; most come from the tool (riot, piles, anchor words). The data of 393 often played cards that had not fully passed was also compared with the card text. What is left:

Please take these into one of your next packages, the wrong ones first, with a positive and a negative test each. That includes the engine point (`dbd`): Opus 4 won't change it, so it isn't done twice. New shorthand gets the next free request numbers when you start. Opus 4 looked up the data of the named cards in 24.61, it is as described.

### Wrong although the card counts as automatic

| Cards | What happens | What should happen | Cause and suggestion |
|---|---|---|---|
| Gilt-Blade Prowler, Mysterio's Mirage, Ragged Recluse, Recalibrate | Works when a permanent card was put into your graveyard (a creature died, a land was sacrificed). Does nothing after an instant was discarded. | "if you've discarded a card this turn" | They use the condition `dsc`, which means "descended" (`own.dsc` in `zones.js`, right for Enterprising Scallywag and others). They need a condition of their own for discarding; the amount `discardedTurn` exists already. |
| Harnesser of Storms | Triggers for Otter spells only. `fit(Divination)` and `fit(Shock)` are false. | "a noncreature or Otter spell" | Filter `nonCreature.Otter/Otter` has to be `nonCreature/Otter`. No other card has this pattern. |
| Markov Enforcer, Axelrod Gunnarson; same code: Soul Collector and the other cards with `dbd` | No trigger when the source dies at the same time as the creature it damaged. Markov Enforcer fights Craw Wurm: both die, no Blood token. Axelrod Gunnarson against Shivan Dragon: both die, life stays 40 and 40. | The trigger looks back (CR 603.10a): Blood token; 1 life gained and 1 damage | `deathTriggers` in `triggers.js` looks for the source with `byId`, which finds nothing once it has left. Only cards whose effect doesn't need the source on the battlefield are affected in play. |

### Not automatic yet, often played

| Card | Missing |
|---|---|
| Thought-Knot Seer | Is marked `un` although both effects have data (`e:Q,1,To,c,nonLand,x`, `lv:D,1,To`). Please check whether it can be switched on. |
| Oran-Rief Hydra | Landfall: one +1/+1 counter, two instead if the land is a Forest (`P,?,S`). |
| Munda, Ambush Leader | Look at the top four, put any number of Ally cards back on top, the rest on the bottom. |
| Roiling Terrain | Damage to that land's controller equal to the land cards in that player's graveyard (`L,?,T`). |

### Small

- Silumgar Sorcerer: exploit offers no sacrifice when there is no creature spell to counter. By the rules the sacrifice is still allowed.

## Review of engine package 45: merged as version 24.62

PR 54 (requests 357 to 361 and the cards reported for 24.61) is in main with two fixes, no card data changed:
- X of a spell cast from the graveyard is planned in `gyCast` and asked in `askGraveX`. A cost with {X} in `N:f` (Devil's Play) had X = 0 before, so such costs may be released now if the rest of the card fits (Flaming Gambit, Increasing Confusion, Light Up the Night).
- `pk` checks the chosen cards of `dg` and `pk` against the filter.

From the list for 24.61 only Silumgar Sorcerer is left. Details: Quality-control.md, "Check of version 24.62".

## Review of engine package 46: merged as version 24.63

PR 55 (requests 362 to 367) is in main. No defect in the engine part. Bond of Passion from the 24.61 list now uses `ntg` (hand rule in `rules.js`, test in `learning-362.test.mjs`). When a new filter word closes a gap, also look at cards that already run without asking: a search for ", any other target" and "another target" among the released cards finds them. Details: Quality-control.md, "Check of version 24.63".

## Review of engine package 47: merged as version 24.64

PR 56 (requests 368 to 374) is in main with one fix of an older defect, no card data changed: `B,X,0` raised power and toughness for a person (`effects.js`, case `B`). The amount a person's effect gets (`n`, from `tnum`) belongs to the first number only. When a new effect has two numbers, test it for a person with different ones. Details: Quality-control.md, "Check of version 24.64".

## Review of engine package 48: merged as version 24.65

PR 57 (requests 375 to 380) is in main with one fix, no card data changed: a Clone makes the choices "as this enters" of the card it becomes. New choices of that kind go into `entryChoices` (`triggers.js`), then both ways of entering ask. Still open there: `N:cct`, the creature type. Details: Quality-control.md, "Check of version 24.65".

## Review of engine package 49: merged as version 24.66

PR 58 (requests 381 to 385) is in main with one card fixed: Safe Haven kept itself and returned its creatures. "You may sacrifice ~. If you do" as a price is `u~|&Y:`, not `u~|s:` (`s` counts only for activated abilities). Details: Quality-control.md, "Check of version 24.66".

## Review of engine package 50: merged as version 24.68

PR 60 (requests 386 to 392) is in main, no card data and no engine source changed. One older gap in the page fixed, found with Voice of All: a Clone doesn't target, so protection doesn't matter for it (`okT` in `ui-board.js`). If a new effect says "choose" and not "target", check it against protection and hexproof for a person. Details: Quality-control.md, "Check of version 24.68".

## Review of engine package 51: merged as version 24.69

PR 61 (requests 393 to 398) is in main with one important fix, no card data changed: `seesDown(G.players[seat], i)` threw for seat -1. `server/game-worker.mjs` asks for `view(-1)` after every step, so online games would have stopped. Whatever you change in `seen` (`server/engine-host.js`) must work without a player; call `H.view(-1)` in the tests, too. Details: Quality-control.md, "Check of version 24.69".

## Review of engine package 52: merged as version 24.70

PR 62 (requests 399 to 401) is in main with two small engine fixes, no card data changed: Opalescence with Enchanted Evening (`opalStamp` reads `i.wear`), and the condition of `N:tty` is asked in each round of `giveTypes`, so that Starfield of Nyx counts given types. Details and open points: Quality-control.md, "Check of version 24.70".

## Review of engine package 53: merged as version 24.71

PR 63 (requests 402 to 406) is in main with one fix, no card data changed. `G,1` with one card goes through the command `tc` for a person, not `pk`; there the exiled card had no `xl`, so "exiled with ~" found nothing (Dino DNA, older: Hazel's Brewmaster). When a card uses the exiled card later, please test it with `answer(H, 'tc', { id })`, too. Also run `bunx prettier@3 --check src/ui-actions.js`; it needed formatting. Details: Quality-control.md, "Check of version 24.71".

## Review of engine package 54: merged as version 24.72

PR 64 (requests 407 to 418) is in main with two fixes, no card data changed. Additional costs were paid in `freeCast`, but not when the player casts from the hand with a permission (`o.aw`, `fcp` and the older `fcs`); and cost increases such as Thalia's were missing from `freeTax`. When a mechanic has two ways in (an effect that casts, a permission to cast), please test costs on both. Details: Quality-control.md, "Check of version 24.72".

Afterwards (24.73): `freeWorth` and `spellScore` called each other endlessly with two free-casting cards in one zone. A score that looks at other cards needs a limit like `freeLooks`; please run computer games with the new cards in all four decks.

## Review of engine package 55: merged as version 24.74

PR 65 (requests 419 to 424) is in main with one fix, no card data changed. `cx.tg` of a targeted graveyard card keeps its old object id after the move; whatever compares ids later (`eqa,S,Z`) found nothing for a person. Your test with computers passed because nothing is targeted there. Please give every card with a later part about the returned card (`Z`) a test as a person. Details: Quality-control.md, "Check of version 24.74".

## Review of engine package 56: merged as version 24.75

PR 66 (requests 425 to 430) is in main with two fixes. A new rule that forbids something (`ndc`) has to be asked in every older operation that does it: `Q` has its own branch `c` for Duress and Thoughtseize, and `card-names.js` discards, too. In the data, Vendilion Clique got the flag `r` of `hnd` (the chosen card is revealed). Details: Quality-control.md, "Check of version 24.75".

## Review of engine package 57: merged as version 24.76

PR 67 (requests 431 to 435) is in main. Changed: Chatterfang counts the whole set of Academy Manufactor, and planeswalkers and battles enter with the counters that Doubling Season, Vorinclex, Doc Samson and Pir give (`N:cm` has a fifth argument `E`: only counters an effect puts, not costs). When a new card uses an old operation such as `N:cm,…,*`, please also try it with planeswalkers. Details: Quality-control.md, "Check of version 24.76".

## Review of engine package 58: merged as version 24.77

PR 68 (requests 436 to 441) is in main. No defect in the package itself. Added: a kicker next to an alternative cost is paid now (`altKick`), before it was free for a person. Worth doing next: let a person choose X for madness and miracle. Details: Quality-control.md, "Check of version 24.77".

## Review of engine package 59: merged as version 24.78

PR 69 (requests 442 to 447) is in main with three small fixes: Lily Bowen (write `>^#COND`, never `>#^COND`, otherwise "Otherwise" is decided separately), loyalty counters count in `hc`, `tca` and `Tc`, and slumber counters are known to `counterKinds`. When you do Tatterkite or Solemnity, extend `counterMayLand`. Arixmethes only lacks "you may remove a slumber counter": `rmc,slumber,1` should work now. Details: Quality-control.md, "Check of version 24.78".

## Review of engine package 60: merged as version 24.79

PR 70 (requests 448 to 455) is in main. Eleven cards had lost a sentence or a keyword without anyone being told. A rule in `rules.js` that is only a string switches the card to automatic whatever is missing. So, for every hand rule: compare it with the text sentence by sentence, and the keywords too (`{kw:"…",fx:`…`}` when the database lacks one). What can't be done needs `N:?,…` or `z:?,…`.

Ask again, engine support is missing: Nils (a counter on up to one creature per player), Zangief (a trigger on excess damage), Glaring Spotlight (targets despite hexproof). In `cbt` the filter for "other creatures" is `notZ`, not `oth`. Details: Quality-control.md, "Check of version 24.79".

## Review of engine package 61: merged as version 24.80

PR 71 (requests 456 to 463) is in main. Four small defects, all fixed in the review. Worth knowing: `learn.js` adds the planeswalker and battle triggers (`xhW`, `xhB`) itself, so a hand rule needs only `xh`. In attack triggers "that player" is the attacker, use `defmon` for the monarch who is attacked. Conditions `hst` and `att` work in an Aura's own enters trigger now. Please try one case with a planeswalker for every "player or planeswalker". Details: Quality-control.md, "Check of version 24.80".

## Review of engine package 62: merged as version 24.81

PR 72 (requests 464 to 467) is in main. Three small defects in card rules, all fixed in the review. Worth knowing: an amount the engine doesn't know gives `null`, and a computer then guesses a number. The test for Curse of Vengeance passed only because the guess happened to be 2. Please use amounts other than 1 and 2 in tests. For a card's own counters use `qc`. `bcr` with the size `-` and no types resets the types, so name them again. Details: Quality-control.md, "Check of version 24.81".

## Review of engine package 63: merged as version 24.82

PR 73 (requests 468 to 472) is in main, no defect in it. The Walls of Ba Sing Se and Dawnglade Regent needed the same fix as Avacyn, and so did the text reader (`learn.js`), which wrote the wrong rule for every new card of this kind. Please look for the whole class when you find an error in a rule: every card with `N:N,,` whose text says permanents. Before you build on a new main, take main's `src/cards.gz` first: the last three tokens had changed their numbers again, which would break saved games. Details: Quality-control.md, "Check of version 24.82".

## Review of engine package 64: merged as version 24.83

PR 74 (requests 473 to 477) is in main with one serious fix: the new check for cards in exile asked only `xpL` and so refused every card on an Adventure (`i.adv`). The page has its own line for these cards in `ui-actions.js`. When a server command gets stricter, please list every button that leads to it and test one case for each. Open for you: computers never cast a card that is on an Adventure. Details: Quality-control.md, "Check of version 24.83".

## Review of engine package 65: merged as version 24.84

PR 75 (requests 478 to 480) is in main with one small fix: `sch` named every card in the log when `TO` was the battlefield, also one that went to the hand without being revealed (Treasure Chest). With `?` the public part is now decided card by card. Details: Quality-control.md, "Check of version 24.84".

## Review of engine package 66: merged as version 24.85

PR 76 (requests 481 to 491) is in main with one fix: Power of Persuasion used `sj,S` without its third argument, so control never ended. The card text in the interface still said "until the end of your next turn", so reading it there doesn't show such a mistake. For every effect with a duration, please test that it ends. Details: Quality-control.md, "Check of version 24.85".

## Review of engine package 67: merged as version 24.86

PR 77 (requests 492 to 497) is in main with two fixes. Scion of the Ur-Dragon didn't work for a person, because a person's search goes through the command `srch` and not through the engine: a card whose later part uses what an earlier part found needs a test for a person. And The Mycosynth Gardens had lost a mana ability: besides rules and keywords, please compare the mana column of every card you give a hand rule. Details: Quality-control.md, "Check of version 24.86".

## Review of engine package 68: merged as version 24.87

PR 78 (requests 498 to 503) is in main with four small fixes: signets tapped for nothing, the {1} lost when a signet is taken back, a restriction lost on left over mana, and Lotus Ring. Two hints. `N:gt` gives triggers only, an activated ability needs `N:ga`. And a test that names a card should use it: the one for "Leyline Immersion, Discreet Retreat and Lotus Ring" never touched the ring, and the last line of the Steelswarm Operator test could not fail. Details and open points: Quality-control.md, "Check of version 24.87".

## Review of engine package 69: merged as version 24.88

PR 79 (requests 504 to 508) is in main. The engine part needed no change. One card was wrong: Green Slime had lost "Foretell {G}". A hand rule replaces everything the text reader had found, so please compare the old rule line with the new one before you commit. The next wish from play stands at the top of this page: the deck "Gonti, Extra Turns".
