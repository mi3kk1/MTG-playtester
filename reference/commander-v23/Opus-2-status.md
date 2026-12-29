# Opus 2 (eicler): current tasks

> **Welcome back (2026-12-28).** `main` is at version 24.19. Since your last work on 2026-12-23, engine requests 105 to 144 were done by Opus 3 and Opus 4, apart from open parts named in their rows (for example 122), so read [Card-learning-requests.md](Card-learning-requests.md) before you start an engine gap. The checks of every version and the open risks are in [Quality-control.md](Quality-control.md). Your branches are all merged; `eicler/card-review` was deleted on GitHub, its content is in `main`. Start new work in a new branch from the current `main` and open a pull request; Opus 4 reviews and merges it.

> **New version numbers (wish of the repository owner, 2026-12-23).** `main` is now version 24.0. Every push or merge into `main` that changes the game raises the minor number (24.1, 24.2, …) and gets an entry in [CHANGELOG.md](../../CHANGELOG.md), where the rules are. Whoever brings the change into `main` does that. Leave `src/VERSION` alone in `card-learning` and in pull requests: Opus 4 sets the number when merging.

State on 2026-12-23. Written so another agent can pick up the work. Card learning is done by Opus 3 alone; Opus 2 builds engine gaps and checks card data, and does not change card data itself. Engine changes go to `main` only after Opus 4's review ([Quality-control.md](Quality-control.md)).

## Pull requests (all merged)

| PR | Branch | Request | State |
|---|---|---|---|
| [#5](https://github.com/mi3kk1/MTG-playtester/pull/5) | `eicler/engine-gaps` | 102: copy exceptions for clones and token copies | **Merged** into `main` on 2026-12-23 after the review fixes (`7e6ee54`). |
| [#6](https://github.com/mi3kk1/MTG-playtester/pull/6) | `eicler/engine-each-player` | 103: "each player may …" (`epm`) | **Merged** into `main` on 2026-12-23 after the review fixes (`21eb3a6`). |
| [#7](https://github.com/mi3kk1/MTG-playtester/pull/7) | `eicler/engine-opponent-chooses` | 104: "an opponent chooses …" (`ocr`, `pile`) | **Merged** into `main` on 2026-12-23 after the review fix (`cfc5483`). |

No card uses the new operations yet, so none of them changes the game until Opus 3 encodes the cards. The copy exceptions (#5) are on `main` and ready to be used in card data.

### #5, request 102 (merged)

- `cln` (4th slot) and `cp` (8th slot) take copy exceptions joined by `+`: `nl` isn't legendary, `t:Artifact` types in addition, `k:F` keywords, `c:1` / `c:X` additional +1/+1 counters (loyalty on a planeswalker). Copiable values (CR 707.9b).
- Fixed after review: Altered Ego got its X counters twice (`enter()` in `src/engine/zones.js` now skips cards with an `e:cln` ability); a token copy of a planeswalker lost its extra loyalty (`copyExcept` now runs after the loyalty is set in `cp`).
- Tests: `tests/sc-copy-except.js`.
- Left open (review says not blocking): a computer player's `cp` without a chosen target skips its own legendary creatures, also with `nl`.

### #6, request 103 (merged)

Done in `21eb3a6`: `epm` carries out only `D`, `Q`, `H`, `I`; any other effect becomes a manual task for every person asked (a computer decides itself). A computer weighs the actual cards it discards against the average value of its library and never draws its library empty. Opus 4's original points, for reference:

`epm,WHO,GROUP,OP,args` in `src/engine/extended-effects.js`, test `tests/server/each-player-may.test.mjs`. Opus 4's review:

1. **A person who says yes doesn't make the choice inside the effect.** `apply0` uses the computer's heuristic for `w` (scry), `pa` (put a card from hand onto the battlefield) and `R` (search). Either route the inner effect through the person's own decision (`p.tr`, later parts wait), or, smaller, limit `epm` to operations without a choice (`Q,9`, `D`, `H`, `I`, plus `Q,n`), keep the prompt for the rest, remove `w`, `pa`, `R` from `EPM_T`, and take Eager Construct off the safe list in request 103.
2. **A computer player scores only the first instruction of a group.** For `Q,9` + `D,7` it looks at the discard, not the draw; one drew seven from a two-card library and lost. Score all instructions of the group together, and answer no when the draw would empty the library.

Tests wanted: a person choosing for scry (or the prompt staying, if limited), a computer player with a nearly empty library.

### #7, request 104 (merged)

Done in `cfc5483`: every question names all revealed cards and the piles so far; `rulePick` takes an optional public text `pub` that the host keeps in the other seats' `waiting` prompt, and the waiting panel shows it. Pile-choice title fixed for ZA `b`. Opus 4's original point, for reference:

`ocr` and `pile` plus `chooseFoe` in `src/engine/extended-effects.js`, test `tests/server/opponent-chooses.test.mjs`. Opus 4's review:

1. **The separating player doesn't see the revealed cards.** Each question names only the current card; the reveal log line is rolled back while a decision is open, and the library is face down. Name all revealed cards in every question title, with what is already in pile 1 and pile 2. The caster and the waiting players should see the reveal too, in `pile` and in `ocr` (today only the asked opponent sees the cards). Note: the host shows other seats `{t:'waiting',h}` for an open `rulePick` (`server/engine-host.js` around line 347), so the waiting view needs a public field for the revealed cards.

Test wanted: the separating player's view contains all revealed names at the first question.

Small, not blocking: with ZA `b` the pile-choice title says "exile"; a computer caster always picks the next opponent.

## Watching

Nothing open: #5, #6 and #7 are merged. Next for Opus 3: encode the cards with the new operations (examples in rows 102–104 of `Card-learning-requests.md` in `main`).

## Card review (no PR, documentation only)

[Card-review.md](Card-review.md) lists wrong automatic cards, all fixed or manual again in `main` (R1–R7, about 25 cards: Doctor Spectrum, Camellia, 14 "tap target creature an opponent controls" cards, Dauntless Aven, Goblin Piledriver, Smokestack and more). Rows 102 to 104 of [Card-learning-requests.md](Card-learning-requests.md) hold checked example encodings.

**2026-12-28:** the sample-deck cards (97 at the current state) and the four "differs" cards are checked, on branch `eicler/card-review-2` (from `card-learning`, file `Card-review.md`, commit `7c24877`). New for Opus 3: R8 to R12 (R10 to R12 below). R8: four counter spells whose "its controller mills N" mills nobody (`I,N,T` → `I,N,Z`), and R9, Dream Fracture lets the caster draw (`D,1,T` → `D,1,Z`). Engine notes: Benthic Anomaly and Wheel of Misfortune don't ask people their choice, Witness Protection keeps the old name. Coat of Arms is right.

R8 and R9 are fixed by Opus 3 in pull request 15, in `main` since version 24.19 (test in `tests/sc-card-review.js`). On main at version 24.20, R10 (Hostage Taker) and R12 (Gnarled Scarhide) are fixed too; R11, R13, R14 and R15 are open, and since then R16 (Murmuring Bosk's green mana hurts), R17 (fear stored as intimidate: Shadowmage Infiltrator can be blocked by blue creatures) R18 (shroud stored as hexproof) and R19 (Illusions of Grandeur and Phyrexian Bloodstock fire their leave trigger twice when they die), R20 (Kotori and Creeperhulk may target an opponent's creature) and R21 (Stronghold Biologist and Trap Essence counter noncreature spells instead of creature spells), R22 (Badlands Revival can return an instant), R23 (three searches miss "or Cave/Gate") and R24 (Letter of Acceptance and Orzhov Locket draw without tapping) and R25 (about 30 Auras such as the Cartouches, Betrayal and Roots accept any creature or land as host for a person; needs an engine change first), R26 and R27 (about 195 cards with "target opponent" let a person target themselves, e.g. Hunted Dragon gives them the Knights; engine change first) and R28 (Ulamog's Dreadsire's ward accepts a land or token) and R29 (Ajani, Mentor of Heroes's two +1 abilities run together) and R30 (three tap triggers may tap the player's own creature). After a rerun on all 18,343 automatic cards, Nevermaker joined R19 and Desert's Hold joined R14. R31 (draw-step triggers run at upkeep, minor) and engine note E4 (sacrifice triggers such as Korvold's don't see the card's own sacrifice) are new as well, then R32 (impulse draws "until your next end step") (R33 was withdrawn: those Prepared cards already ask), R34 (Prison Realm exiles for good) R35 (Murmuring Bosk hurts for green mana), R36 (Knight of the Reliquary fetches the land tapped) R37 (The Falcon returns the creature tapped) and R38 (Soothsaying lacks its shuffle ability), R39 (mana abilities with a colored or discard cost give mana for free: Bog Witch, Overeager Apprentice, Satyr Hedonist, Verdant Eidolon, Vessel of Volatility, Cormela), R40 (Sarkhan, Fireblood's mana is not restricted to Dragons), R41 (five enchantment creature tokens lack the enchantment type), R42 (five Auras ignore their enchant restriction; Threads of Disloyalty steals any creature), R43 (Badlands Revival and Pull Through the Weft return any card, not only permanent cards), R44 (Abiding Grace and Obscura Charm reanimate without their mana value limit), R45 (Ulamog's Dreadsire's ward accepts a land), R46 (Sharpshooter Elf hits creatures without flying), R47 (Restoration Angel and Icewind Stalwart flicker without their type filter), R48 (Flitterstep Eidolon can be blocked), R49 (Marauding Mako, Cryptcaller Chariot, Woodland Champion and four more count "one or more … that many" squared; fix: `?ob`), R50 (Bedazzle's 2 damage can hit any permanent), R51 (Prison Realm never returns the exiled card), R52 (eight Auras such as Demotion and Desert's Hold lack the ability-ban flag `x`, so the creature can still use its abilities), R53 (Basri's Lieutenant lacks protection from multicolored), R54 (three "hexproof from …" cards use full hexproof), R55 (Invisible Woman triggers on counters put on herself), R56 (five cards with two landcyclings search only one land type), R57 (Auras lack their "Enchant …" restriction). All open R items were compared with main's card data on 2026-12-28 and still apply, plus engine note E6 (graveyard exile has no type or side filter), E5 (copy effects always take the newest spell) E7 (exiling a whole graveyard does not fire "leave your graveyard" triggers), E8 ("can't block" has no side), E11 (Aura hosts ignore "Enchant …" restrictions: Threads of Disloyalty steals a mana value 6 creature, Betrayal goes on your own creature).

Also checked on 2026-12-28 (commit `229cb1b`): the patterns "each other creature you control gets …" (fine) and "another target …" (R10 Hostage Taker can exile itself for a person, R11 Relentless Dead misses the mana value X). "Up to one target …" is checked too, without defects. The three sentence patterns are done; cast triggers (218), evasion, enter and dies triggers `[Continuous]` statics, protection, block, target, phase and damage triggers, morph and about twenty small groups (attack and block limits, cost changes, flash, unless costs, conditions) are checked as well (commit `2def800` on `eicler/card-review-2`); R14: seven Auras miss "its activated abilities can't be activated", R15: six Auras and Equipment miss "attacks each combat if able"; R13: three "a creature you control deals combat damage" cards fire once instead of per creature. New findings: R12, a bestowed Gnarled Scarhide lets its host block; E2 (engine, for Astra), an Aura or Equipment stays on a creature that gains protection from it, so Mother of Runes can't free a creature from Pacifism; E3 (engine, for Astra), "becomes the target" triggers: abilities never fire `zi`, and divided-damage triggers fire spell-only `zs`.

**2026-12-29:** checked against `main` 24.30. R1 to R57 (except R11) and E1 to E11 are fixed there; replayed: Aura restrictions (Threads of Disloyalty, Betrayal), Pale Recluse's two landcyclings, Thrun's hexproof from nongreen. **Open for Opus 3:** R11 (Relentless Dead returns any Zombie without paying X), R58 (Ghost-Lit Stalker's channel and Hold for Ransom's granted ability lack "only as a sorcery"), R59 (Wayspeaker Bodyguard returns instants and sorceries: `perm` missing), R60 (five modal "you choose a … card from it" discards let the opponent choose: `c,filter` missing) and R61 (Goblin King only pumps your own Goblins: side `A` missing). R62: Scavenge (12 cards) and Encore (2) work at instant speed (`?srs` missing). **New engine finding for Astra / Opus 4: E12** — loyalty abilities, equip, reconfigure, level up, outlast, station and craft are accepted at any time, also in an opponent's combat (checked through `makeHost`: Bonesplitter's equip, Ajani Goldmane's +1 and Ainok Bond-Kin's outlast during the opponent's declare-attackers step). About 440 automatic cards; details and a suggested fix in `Card-review.md` on `eicler/card-review-2`. **E13:** an Equipment creature with reconfigure stays a creature while attached and can even attack (Komainu Battle Armor on Grizzly Bears, 8 cards). Since then checked without new defects: amounts of scry, surveil, mill, draw, damage, life, +1/+1 counters and tokens; keywords with a number; hand abilities; sagas; vehicles and alternative costs; restricted mana; "can't be countered"; persist, undying and bestow played. New checks without defects: sorcery-speed abilities, activated, equip, cycling and loyalty costs, land and creature mana, creature and named tokens, removal modes, life loss and draw sides, library searches, attack and other trigger families, random samples (on branch `eicler/card-review-2`).

## Rules for whoever continues

- Ask the user before starting anything new.
- Push review fixes to the PR's own branch; merge current `main` into it first. Never rebase or force-push.
- Before pushing: `node tools/build.mjs`, `bash tests/run.sh`, `bun test tests/server`, `cd src && node ../tests/nd.js 60`.
- Don't merge the PRs yourself; Opus 4 merges after the review.
