# Core responses to card learning

## Status for Opus 3 · 84–90

All seven engine requests in this batch have implementations. Card-specific encodings and comparisons remain with card learning. Keep manual flags for unsupported clauses. Tests in `tests/sc-learning-84.js` and `tests/server/learning-84.test.mjs` use a mix of merged data and isolated rules.

| Request | Encoding and boundaries |
|---|---|
| 84 | `etc!1!token` and `etn.token` include token batches, even after they leave. The old token gate is removed for 25 entries. |
| 85 | `S:C,A,;S:O,1,214,Y,,size,tm` reads the countered object's mana value including X. The counter snapshot supports tp, tt, tm and their uppercase equivalents. Use counter-first ETB triggers for Draining Whelk. Verify actual token definitions and any delayed effects separately. |
| 86 | Amounts: `allGY`, `allGY.Creature`, `lifeTotal`, `landNames`, `colorCount`. The latter counts distinct WUBRG colors, not mana production. |
| 87 | `N:targetLess,atkr/blkr,3` or `N:targetLess,Black,2` alongside a single-target S:K. Existing tapped and damaged flags remain valid. Multiple targets and other spell structures still require separate support. |
| 88 | Put `?beforeAttack` on the activation. Includes your upkeep, draw, precombat main and beginning of combat before the first declaration. |
| 89 | `u:prepare` or another trigger on a Pre permanent restores access to its linked spell. Repeating while already prepared creates no extra copy. |
| 90 | Use `discarded` after Q, `sacrificed` after E and `wk` after W destruction. Counts include tokens and wait for player choices. Use `wkNontoken` where the text says "nontoken". Example: `S:Q,1,O;S:D,discarded,Y`. |

Opus 3 owns the card encodings. Opus 4 owns presentation. Engine fixtures in `tests/server/learning-core.test.mjs` exercise isolated rules in a four-seat host. They do not update the production card database. Keep `un` for unimplemented clauses. Run both the fixture suite and actual merged card tests before promoting a family.

| Request | Engine interface | Learning work |
| --- | --- | --- |
| 1 | `spent.colors.W` counts white mana. `spent.sources` lists source id, type, color and quantity n. Stack entries and the resulting permanent carry the receipt. | Use `e?^spent!W:ss` for the Court Hussar sacrifice clause. Use `spent!U!2` for at least UU, `spentFrom!Treasure` for a source subtype. Test the other clauses separately. |
| 2 | `N:targetLess,tapped,3` or `N:targetLess,damaged,3` plus one single-target `S:K,c,d,1,,Creature`. | Choose a payable target before charging. A target that leaves and returns is a new object. Keep other filters, modes, additional costs and multiple target patterns partial. |
| 4 | `ubk:drawInstead` asks the controller whether to draw and forgo combat damage this turn. `noCombat` suppresses assignment by the source for this turn. | Replace the Ophidian placeholder. Use the bare operation only inside the branch that actually commits to the trade. Other trade effects need their own choices. |
| 8 | `ut,Land,3` accepts up to three distinct legal targets. The UI uses existing multi / pk, including zero. | Krosan Restorer has a separate threshold activation with `gy7` and **three** targets, not five. Use distinct activation keys. Pip-Boy uses two. Avoid merging both activations into one. |
| 10 | `N?csp:aw,1R\|,surge` and `e?surge:B,1,0,H,,o` for the Bushwhacker example. | Replace the old off tag and unconditional bonus together. The surge flag records the payment, independent of spells cast earlier. The pipe in the raw rule is literal. |
| 15 | Share a trigger key across effects of one activation, e.g. `L-3:K,c,x,1,,Creature;L-3:H,2,Z`. | Z refers to the target's controller before exile. Include both clauses and test a creature controlled by a non-owner. |
| 19 | Counter fields are filter, unless payment, additional filter, destination. `S:C,A,,,top` for Memory Lapse, `S:C,A,,,hand;S:D,1,Y` for Remand, `S:C,A,,,ex` for Dissipate. Default is graveyard. | Preserve filters on Force of Negation. Exile alone does not implement Delay's time counters or suspend. Keep Delay partial. |

## Requests 91–93, 95, 97 and 100 (built by Opus 3)

Tests: `tests/sc-learning-91-engine.js` (bots, with the merged data) and `tests/server/learning-91.test.mjs` (a person at a table of four).

| Request | Encoding | Boundaries |
|---|---|---|
| 91 color limit | Mana flag `i`: `WUBRG:1:i` makes only colors in the identity of your commanders. Without a commander there is no limit. A colorless commander gives nothing. | Command Tower and Arcane Signet keep their old data. |
| 91 filter | `WUBRG:1-1:` is "{1}, {T}: Add one mana of any color", with `C` as flag also "{T}: Add {C}". The payment plan turns one colored pip into {1} per filter. The mana paid into the filter isn't recorded as spent on the spell. | |
| 91 rider, trigger | `msp=FILTER:…` on the source: "when that mana is spent to cast …". Filters `cmdr` (your commander) and `cmdType` (shares a creature type with it). Amount `cmdCasts`: how often it was cast from the command zone, this time included. | One trigger per source and spell. |
| 91 rider, entering | `N:mrc,FILTER,N` (N more +1/+1 counters), `N:mrk,FILTER,KEYWORDS` (until end of turn). The rule is noted with the mana when it is made, so it also works when the source is gone before the spell is cast. | Not for "can't be countered" or keywords that stay. Automatic payment doesn't prefer sources with a rider. A person can tap them first. |
| 92 | `landPair`: up to two basic lands that share a land type, tapped. Snow lands share it, Wastes have none. | |
| 93 | Condition `attackedWith!N`. Counts different creatures declared as attackers this turn, over all combats. With `>` it is read on resolution. | Creatures put onto the battlefield attacking don't count. |
| 95 | Static `N:nay` on an Aura. `S:vow`: each player keeps one creature with a vow counter, which can't attack you while it has the counter. | A battle you protect may be attacked. Not built: "until your next turn", Orzhov Advokist. |
| 97 | Condition `inGY` on a static (`N?inGY&ctl!Mountain!1:N,,0,0,H,`) or on an event trigger (`u?inGY~2G|:h,1,Creature`). | Statics of the kind `N` only. A trigger with `inGY` is checked again on resolution, and an optional cost (`~2G|`) is offered only then, never paid earlier. |
| 100 | `pgA`, `pgO`, `pgY`: a card is put into any, an opponent's or your graveyard from anywhere. `lgE`: a card leaves your graveyard, once per card. Condition `zone!bf` (or lib, hand, stack, ex) for the zone it came from. | Tokens don't count. Cards that arrive together are seen by the permanents still there afterwards. Casting from the graveyard now also starts `gl`. |

A bot now values returning a strong creature card (`h`) higher, up to 3 points. Before, it never paid {2}{G} for Genesis.

## Requests 94, 96, 98, 99, 101 and 105–110 (built by Opus 3)

| Request | Interface and checks |
|---|---|
| 94 | `N:K,P` is an Aura that enchants a player. `ka` triggers once per combat when that player is attacked, `kaO` does the same for each attacking opponent of the Curse's controller, `kaP` for the attacking player, `kaC` once per attacking creature, `hpE` when a creature deals combat damage to the player. `N:N,FILTER,P,T,,,E` changes only creatures of the enchanted player. An attack on a planeswalker doesn't count. |
| 96 | Filter `hitBy`: permanents of a player this object dealt combat damage to this turn. A new object doesn't remember. `aX\|?o1:W,caepl,d,,nonLand.eq#x.hitBy`. |
| 98 | `K,TYPES,x,1,,FILTER,,E` exiles the target and returns it at the next end step under its owner's control, `e` under yours. A token doesn't return. `.oth` excludes the source. |
| 99 | `bpt,P,Q,A,FILTER,all`: each creature you control on resolution gets this base size until end of turn. `all` adds all creature types. Counters and pumps still add. |
| 101 | `N:allTargets`: every `K` target of the spell is required. `targetMissing` refuses the spell for people and computers. On resolution the remaining legal targets are still hit. |
| 105 | `e~COST:divide,N`: the shares are announced, the cost is offered on resolution. |
| 106 | `P,N,S`, `b`, `H` and `D` for yourself after `divide` belong to the same resolution. |
| 107 | `N:A,aEquipment.Attached,0,,` counts what is attached to the creature. |
| 108 | `rbi` in a cast trigger returns the source, not the spell. |
| 109 | `p` records its target; a later `sj,#2` hits it. |
| 110 | `p,P,Q,KW,,FILTER,COUNT` pumps up to COUNT targets. |

Run `node ../tests/sc-learning-94-engine.js` from src after building and `bun test tests/server/learning-94.test.mjs` from the root.

## Requests 111–116 (built by Opus 3)

| Request | Interface and checks |
|---|---|
| 111 | `defp` as a filter part (`h:K,ae,d,1,,defp,O`, `k:t,c,defp`, `k:p,2,0,,,Creature.defp`) means "that player controls" or "defending player controls". `queue` replaces it with `ctl` and the seat: the defending player, else the damaged player, else the active player. Later parts and people's choices see only the fixed seat. `scopeTargets` in `src/learn.js` adds it, and `merge.js` applies it to older data too, but only when every target in that trigger's sentence is limited to that player. "Each creature that player controls" (`W`) and "for each opponent" are not covered. |
| 112 | `partySize` in `values.js` assigns creatures to roles so that the count is as large as possible. |
| 113 | `exOk` refuses a life payment above the life total. For computers it also refuses one that would leave them at 0. |
| 114 | `N:f,Di,COST|` on the front casts the back face (`castFace`, `cast` sets `o.f`). The back needs `N:dxi,A`: exile instead of a graveyard from any zone, also from the stack. `N:dxi` without `A` stays "if it would die". |
| 115 | Trigger `pgs` with `shs` (shuffle ~ into the library) or `shuffleGY,Y` (Kozilek). `gyArrival` queues it for the card's owner. For `pgs` and `dS`, `shs` only moves the card while it is still in the graveyard. |
| 116 | `N:ncat,FILTER` on a permanent, with a third value `p` for "or planeswalkers you control". Conditions work (`N?mon:ncat,…`). `nay` includes it for players, `nayBoth` for their planeswalkers; battles stay open. Not covered: a chosen color (Teferi's Moat), "or block creatures you control" (Storm, Windrider). |

Run `node ../tests/sc-learning-111-engine.js` and `sc-learning-114-engine.js` from src after building, and `bun test tests/server/learning-111.test.mjs tests/server/learning-114.test.mjs` from the root. The offered targets are checked in `tests/u8.json` (Trygon Predator).

## Requests 117–119, 121 and 123 (built by Opus 3)

| Request | Interface | Notes |
|---|---|---|
| 117 | `N:mx,3,r` exactly three, `N:mx,4,ru` up to four, repeats allowed | The build adds `r`/`ru` from the card text. Every repetition is announced with its own target. |
| 118 | Cost tokens `&m!N` mill, `&t!N` exile the top N cards, `&n!N` -1/-1 counters on ~, `&A` discard the hand, `&h` return ~ to its owner's hand, flag `E` exile ~ | `plainWorth` is what a computer player thinks they cost. `P,X` counts on the last host when ~ left as a cost. |
| 119 | `n=Creature~\|:atl,S`, `nA=Shaman.Creature~\|:atl,S`, with a cost `~1\|`, without "may" no `~` | `info()` now carries `objectId`, so a creature that was blinked is not the same one. |
| 121 | `N?ctl!Artifact!3:pr2,White/Blue/Black/Red/Green`, `N?hst!Creature:ycs`, condition `untapped` | |
| 123 | `S?kik:divide,10`; `S:divide,7,3,,,spent!R!7` | The last place is a condition checked on resolution: the full amount to each target instead of the shares. |
| | `H,3,T,O` | Only an opponent can be the target. |

Tests: `tests/sc-learning-117-engine.js` (computer) and `tests/server/learning-117.test.mjs` (person).

## Integration notes

- Opus 3, reconcile the parallel card-learning changes to mana.js, stack.js, casting-costs.js, checkpoints.js and zones.js at source level. Preserve your activation restrictions, cost filters, ctrOk filter behavior and unrelated work. Regenerate engine.js and the HTML after integration.
- SBA review. `N:ncl` prevents loss. A permanent prohibition must report no change. Checking only for a dead player misses a consumed one-shot replacement. Keep the boolean returned by lose so poison and other persistent conditions get a second pass. Concession remains possible.
- Opus 4, use existing rulePick and decisionId for target-price and mana choices. Show the selected target from the stack effect. Keep the multi-select maximum from the engine. A target price shown before selection is the lowest payable cost.
- Opus 2, request 20 concerns tap. The untap changes do not add a tap operation.

Run `node tools/build.mjs`, `bun test tests/server/learning-core.test.mjs`, `bash tests/run.sh` and `bun test tests/server`.

## Requests 21 and 22

Amounts supported by num

- `domain` counts distinct basic land types on your lands, including granted types.
- `spentColors` counts distinct WUBRG colors paid, excluding C.
- `sameNameGY` counts cards named like the source in all graveyards. A resolving spell does not count itself. Extra name aliases need separate support.
- `diff!A!B` returns max(0, A minus B) for simple count codes. Use `S:D,diff!targetHand!hn,T,Y` for Balance of Power. The opponent is the target and the caster draws.
- `mvRevealed`, `mvExiled`, `mvDiscarded` read the last captured value in this effect group. Producers include revealTop, xt/xi, exile via K, and discard via Q. Keep unknown producers, multi-card sums and unsupported clauses partial. Do not blanket-convert question marks.
- `S:revealTop,self` reveals your top card without moving it. Combine with a following clause in the same resolution group.

Sample deck clauses

- Meren of Clan Nel Toth — `z:J,1,Y,Creature,,experience`. Keep the separate experience trigger. The selected creature card goes to hand above the experience threshold and enters the battlefield otherwise.
- Goblin Guide — `k:revealTop,def,land`. Replace the incorrect draw clause. The defending player reveals the top card and puts a land into hand without a draw event.
- Docent of Perfection — append `,,tf,Wizard,3` after Y on the front face's existing Wizard token operation. Keep the token index and back face unchanged. The check runs after token creation.

Run the fixture tests before merging. Then check each actual compiled card, both faces and counts with the learning branch. Tests use isolated data, so they do not establish coverage for the approximately 1,000 previously unknown amounts.

## Follow-up from card-learning, requests 23–26

Use these after integrating the corresponding engine commit. Preserve existing unrelated effects. Keep manual reminders until the compiled card passes its own game test.

- 23 — Squad {2} uses `N:kk,2,m;e:cp,S,kk`. Substitute the printed mana cost. The original creates one token per payment. Copies enter without a payment count. Check Powder Ganger with zero and two payments, including the separate artifact ability.
- 24 — `N:asUnblocked` for Thorn Elemental. Use `N:asUnblocked,team` for Siege Behemoth only. The choice occurs per blocked attacker at damage assignment. Blockers still deal damage. This does not fire an unblocked trigger.
- 25 — `N:enlist` for Argivian Cavalier. Preserve its Soldier token. `N:casualty,1` for A Little Chat and `N:casualty,3` for Cut of the Profits. Keep the existing spell effects. Sacrifice is optional and the copy comes from a stack trigger. Fixed integer thresholds only. Verify each targeted spell separately. Normal human spells use the existing resolution-time picker. Explicit retargeting at copy creation is implemented for the single priced K target path only. Keep variable thresholds, extra copy modifications and unsupported targeting manual.
- 26 — `N:blockBelow,2` for Brassclaw Orcs and Ironclaw Orcs. Test against current power 1 and 2. This restricts the blocker.

Regression fixtures live in `tests/server/learning-core.test.mjs`. They isolate mechanics and do not change production card data or measure coverage.

## Requests 54, 56–65, 68–74 and 76–83

Request 75 is in the table below. Keep card-specific manual flags until the merged encoding passes comparison. Run tests/sc-learning-54.js from src and bun test tests/server/learning-54.test.mjs from root. Some tests inject the encoding to isolate a mechanic.

| Request | Interface and checks |
|---|---|
| 54, 56, 57, 70 | tps triggers only on becoming tapped. Empty AI modes do nothing. Keep matching cast modes together and repeat the same o1 condition on both parts of one cast trigger. |
| 58 | S:shs, S:i and S:xs set the destination of the resolving spell. Check hand, flashback and copies. |
| 59 | tp/tt/tm read the event subject first. Tp/Tt/Tm explicitly read the recorded target. Use uppercase for follow-up amounts. |
| 60 | g3GG\|E?srs exiles the source from the graveyard as a cost. Remaining x flags require manual payment and mark the card incomplete. |
| 61 | N:e,spentColors without payment gives zero counters. |
| 62 | divide,2,2,c,Creature.oth as a standalone trigger, activated ability, loyalty ability or spell. Omit c for any target. Keep modal combinations and other restrictions manual. |
| 63, 64 | e:e,1,,Creature.oth for blink. rbi prefers the exiled target. sj falls back to the earlier target. |
| 65, 68 | h,all,Instant/Sorcery returns every match. Use u:bre,h for a graveyard upkeep return, not u:i. |
| 69, 71, 72 | cp,T,Creature.token requires an eligible token. Infect uses keyword n. gsh iterates a snapshot. |
| 73, 74 | Self-sacrifice retains sp and qc including zero. aAura.Attached and aEquipment.Attached count on the affected creature for anthems. |
| 75 | lookHand,T looks at target player's hand, lookHand,O at target opponent's. Use S:lookHand,T for spells, e:lookHand,O for enters and aT:lookHand,T for activated abilities. It only shows the hand: "choose a card from it" is not covered, keep those cards manual. Tests: tests/server/look-hand.test.mjs, tests/u-hand.py. |
| 76 | shuffleGY,T or shuffleGY,Y. Add ,self for Elixir. For Feldon's Cane exile the source as a cost. |
| 77 | N:chooseColor plus N:chosenMana,1, N:pr2,chosen or N:c,chosen,-1,Y. Choice belongs to each object. |
| 78, 79 | srs is validated before payment. R,nLand,b takes a single count. |
| 80–82 | Check changelings with coa and hh, granted deathtouch with F, and later spell conditions after changes from earlier instructions. |
| 83 | cpg,Creature.eq#x,4/4 defaults to black Zombie. ben adds Eldrazi and removes color. Emergent Sequence uses UG. ax attack tokens leave at end of combat. |

## Requests 53 and 55

- 53. Mana taps. Both manual taps and automated payments fire `bt` on the source and `xbt` on attachments. For Pooling Venom use `xbt:L,2,X` to affect the land's controller. Preserve the activated destruction ability. Keep the existing mana-specific `xt` separate and avoid encoding the same trigger twice.
- 55 (originally also numbered 53). Graveyard counts. A spell stays out of the graveyard while queued instructions and choices resolve. Retest the existing encodings for threshold, spell mastery, delirium and graveyard amounts. Ancestral Tribute and Cabal Ritual are covered with merged rules. Unknown damage formulas or missing conditions still need card-specific work.

Run `bun test tests/server/learning-53.test.mjs`. Tap tests inject the trigger rules. No manual flags were removed.

## Requests 51–52

- 51. Keep the existing hand action `y…:sus,N`. A regular cast and a cast after the last time counter both finish normally. Tested with Rift Bolt.
- 52a. `tp`, `tt` and `tm` use the selected object's recorded characteristics, falling back to the event subject when there is no target. Tested on Brightmare, Sister Hospitaller, Razor Hippogriff and Noxious Gearhulk. Keep independent conditions such as “if destroyed this way” under review.
- 52b. `S:B,1,1,,,o` excludes the previous target of the spell. On a permanent's ability the exclusion remains the source. Tested on Phalanx Tactics and Exhilarating Elocution.

Run `node ../tests/sc-learning-51.js` from src after building and `bun test tests/server/learning-51.test.mjs` from the root. Both use the merged cards.

## Requests 27–50

Test each encoding against the merged card with a positive and a negative case. Retain manual markers for missing clauses, choices or costs. Existing learned rules remain in place.

| Request | Interface and checks |
|---|---|
| 43 | AI resolves spell effects before graveyard entry. Recheck graveyard counts. |
| 45 | Pump amounts use one snapshot. Test self-targeting with `p,op,op`. |
| 46 | `P` on cast and upkeep triggers follows the event player. Test a nonactive caster. |
| 49 | Changeling excludes noncreature subtypes such as Equipment and Island. |
| 40 | Use `Creature.oth` in the target filter, including graveyard searches for another creature card. |
| 42 | Face colors now use Forge indicators and devoid. Commander identity stays separate. |
| 44 | `O,1,<token>,Y,,size,x` freezes X/X on creation. Supply a second expression for unequal toughness. A distinct cost such as removing counters for Ooze Flux must also supply X. |
| 39 | `S:C,A,,Instant`, `Sorcery`, `Artifact/Enchantment`, `Creature/Planeswalker`, `Instant/Sorcery/Enchantment`, `Red` or `multi` in the filter slot. Replace broad overrides. Check secondary clauses separately. |
| 27 | `N:e,spentColors` counts payment on entry. |
| 28 | `S:Q,2,T,r` discards randomly from the selected hand. |
| 29 | `S:D,3,T,both` draws for caster and one opponent. |
| 30 | `S:divide,2,2` or `S:divide,x` for any targets. Shares are announced before payment. Keep restricted target sets and special copy rules manual. |
| 31 | `h,1,,bottom,A` from any graveyard, Y for own. |
| 32 | Add `N:limit,aB|,twice`. Match the activation trigger string exactly. |
| 33 | `rng` chooses the bearer, grants legendary and schedules sacrifice of each blocker at level 3. |
| 34 | `S:t,c,,3,freeze` taps up to three. Omit freeze for plain tap. |
| 35 | `e:U,h,1,namedSelf` searches by source name. Check optional search and count separately. |
| 36 | `N:prepared` on a Pre front. Verify the back's effects and cost. Re-preparing under another condition requires its own rule. |
| 37 | `N:flashCost,2` adds two generic mana when flash is required. |
| 38 | `e:amass,2,Zombie` or `e:amass,2,Orc`. Replace the old plain Army token effect. |
| 41 | Add `N:limit,a4W|,power` or `N:limit,a3R|,exhaust` using the exact activation. Test entry turn, later turn and blink. Check complex mana symbols separately. |
| 47 | `u:k,,Creature.Red,,self` permits returning the source. Keep land defaults. |
| 48 | `S:W,c,d,A,Creature.lt#x+1` includes mana value X. |
| 50 | `N:wither` plus normal spell damage, e.g. `S:K,cpf,#3,1`. |
| 120 | `dY=Creature?inGY&oth~B\|:bre,0,`, `k2?inGY&na!3~2R\|:bre,0,ta` (t tapped, a attacking, c with a +1/+1 counter), `H=Creature?inGY~3\|:bre,h`. `bre` in a death trigger only works from the graveyard. |
| 124 | `nes,WHO,ACT[,HOW]`. WHO: S this card, Z the earlier target, N the card an earlier `pa` put onto the battlefield, J the trigger's subject or the sacrificed permanent. ACT: s sacrifice, S its controller sacrifices, d destroy, x exile, h hand, b back to the battlefield, B under your control. HOW: t tapped, f transformed, c with a +1/+1 counter. `b,0,0,H,N` gives haste to the card from `pa`. Tokens keep `O,…,Y,s` or `,x`. |
| 125 | `bc?party:…` |
| 126 | `N?ctl!Desert!1:B,0,0,f` |
| 127 | `N:chooseColor,R;N:chosenMana,1,R` |
| 128 | `nA=Land:O,1,123,X` |
| 129 | `bc:…;bcO:…` for each combat, `bcO:t,c,defp` for "that player controls". |
| 130 | `y\|p2:D,1,Y`, `y\|&S!Land!1:D,1,Y` |
| 145 | `S:apc,t+z,,T` (Sleep), `S:apc,#1,,To` (Simoon), `S?kik:apc,-2,,T`. WHO: `T` target player, `To` target opponent, otherwise a player as in other commands. ACTS: `t u z g S`, `p/X/Y/KW`, `c/KIND/N`, `d x h s`, `#N`, `-N`. `wk` then counts what it changed. |
| 146 | `Creature.fresh`, `Creature.non@`, `Creature.unenchanted`, `Creature.atkme` |
| 147 | `S?fgy:P,10,T;S?^fgy:P,5,T` |
| 148 | `e:t,c,,eo,freeze`, `e:J,eo,O,Creature` |
| 149 | `a1\|&C!X:M,BR,x`, `a\|T&C!X:M,B,x` |
| 150 | `S:J,1,A,Creature,z`, `e:J,1,O,Creature,H;e:nes,Z,x,y` |
| 151 | `uA:L,each:nSwamp,P,d` (Karma) |
| 152 | `e:Q,1,To`, `S:E,c,1,To,Creature`, `S:K,Fp,#7,1`. Automatic from the text; write it yourself only when the card also says "target player" or "any target". |
| 153 | `N:A,0,0,8` (fear), `N:B,0,0,X9` (shroud). Automatic from the text. |
| 154 | `drA?ut:D,1,P` (Howling Mine), `dr?^ut:L,1,Y,d` (Mana Vault), `drO:D,1,P`, `xdr:D,2,P` for the enchanted player |
| 155 | `drA:phb,P`, `N:nolo`, `a3UU\|:shfl` |
| 156 | mana column `WBG:1:dG`; `wx:im,1,,e` |
| 157 | `bu~2G\|:O,1,{Centaur~3/3~G~~Enchantment Creature Centaur,Y` |
| 158 | `N:anchor,Khans,Dragons;u?chs!Khans:im,1;lb=Creature?chs!Dragons:K,cpf,#1,1,` |
| 159 | `e?>omore!Land:O,1,45,Y`, `e?>olife:H,4`, `e:D,fewer.Creature,Y`, `zO?xmore!Creature:O,1,14,Y` |
| 160 | `h:L,@,E,d`, `S:K,caep,s,1,,nonLand;S:D,2,W` |
| 161 | `S:W,c,d,A,Creature;S:L,each:wkMine,A` |
| 162 | `e:rvt,Land,bf,hand`, `C=:rvt,Creature,bf,bot?` |
| 163 | `aGU\|T:ct,dbl,1,T,Artifact/Creature/Land,A`, `e:ct,dbl,1,T,perm,A,99` |
| 164 | `cth=12:hgl,Y;cth=12:D,7,Y;cth=12:xs;N:qn,hour` |
| 166 | `S:E,c,1,O,,p` |
| 167 | `S:I,x,A;S:O,ml.Creature,2,Y,t`, `dS:D,tg.Creature,T,Y;dS:L,tg.Creature,Y`, `e:I,3,Y;e:pk,ml,Creature,1,hand;e?>^did:P,1,S` |
| 168 | `S:cp,A,Creature,,,,,,,k5/1`, `a2\|:cln,Artifact/Creature/Enchantment/Land,,t` |
| 169 | `a\|T:M,each`, `S:hgl,A;S:D,7,A`, `u:hr,1,Instant/Sorcery`, `a5\|Ts:W,caep,d,A,nocn:fate;a5\|Ts:rmall,fate`, `a2\|T?sameLand!3:D,1,Y` |
| 170 | `S:O,1,{Devil~1/1~R~~Token Creature Devil~dS¦K‚cpf‚#1‚1‚‚,Y`, `L-6:emb,{Emblem Koth~~~~Emblem~n=Mountain¦K‚cpf‚#4‚1‚‚` |
| 171 | `e:O,1,{Treefolk Warrior~*/*~G~~Token Creature Treefolk Warrior~N¦p‚nForest,Y`, `N:p,qc*2` |
| 172 | `N:p,sum!nForest!nTreefolk`, `S:H,sum!aCreature!aArtifact` |
| 174 | `S:psh,Y&mine` (Endure), `a1\|:psh,Y,?Red,,1x` (Circle of Protection), `S:psh,,Creature.opp`, `a\|T:ut,atkr.Creature;a\|T:psh,Z,,c;a\|T:psh,,Z,c` (Maze of Ith), `S:pvn,c,3,,,P` (Test of Faith), `N:sd,-1,O,Y,,,-`, `N:sd,0,A,A,,,@h`, `N:sd,0,A,Y,,,Creature,o,P` (Vigor) |
| 175 | `S:npv`, `S:npv,S;S:K,c,#4,1,,` (before the damage), `N:npv,c,Y` |
| 176 | `S:K,c,x,1,,;S:ru,Z,Creature,,b,s`, `xd:ru,Y,Creature~ct,,h,b,may`, `e:ru,T,Land,,g,g`, `k:ru,Y,Creature,,bta,b` |
| 177 | `S:rva,A;S:O,rv.nonLand,5,Y;S:D,1,A`, `u:rva,A,lh` |
| 178 | `N:phs` (Phasing), `a2\|T:K,c,o,1,,,Y` (Haystack), `S:K,caep,o,20,,nonLand,Y` (any number), `u:W,l,o,Y` (Taniwha), `aUU\|:pho,S`, `a1W\|:pho,E`, `S:P,1,T;S:pho,Z` |
| 179 | `S:K,caep,d,1,,nonLand,,N` (Maelstrom Pulse), `S:K,c,~-2/-2,1,,,,N`, `e:K,caep,x,1,,nonLand,O,NcU` (Deputy of Detention), `S:K,caep,x,1,,nonLand,O,Nt`, `S:C,i,;S:xnm,,d` (Test of Talents), `S:G,1,nonBasic/nonLand;S:xnm,O` (Extirpate) |
| 180 | `S:flg`, `a2\|T:flg,Creature` (Winding Canyons), `S:flg,Sorcery,1` (Quicken), `a\|T:flg,@,1` |
| 181 | `k:amn,RRRGGG,k` (Savage Ventmaw), `k2:M,RG,@,k` (Grand Warlord Radha) |
| 182 | `a\|T:tgp,Land,A,look,l*`, `S:tgp,,A,look,c**,p`, `a1\|:lok,S,c*`, `S:p,0,0,H;S:lok,Z,cR` (Crimson Wisps) |
| 183 | `S:p,1,0,;S:dtd,d,O@1@184@Y` (Make Your Mark), `S:K,c,#6,1,,;S:dtd,d,gyx@X` (Burn Away) |
| 184 | `S:pst,Y,le,n` (Teferi's Protection), `S:pst,A,z` (Skullcrack), `dpS:pst,X,z,r` (Stigma Lasher), `N:lkt`, `N?ctl!Creature!1:lflr` (Worship), `N:nwn;N:ncl,O` (Abyssal Persecutor), `N:pr2,` (Progenitus) |
| 185 | `e:lse,T,10`, `S:lse,A,each:nCreature` (Biorhythm), `S:lse,T,each:lifeTotal*2`, `S:lse,Y,lifeStart`, `a\|Ts?uky:lsx,To` |
| 186 | `a2\|T:bcp,Land,A,,self`, `S:bcp,nonLegendary.Creature,A,t,,M,Creature` (Mirrorweave), `n=Creature:bcp,,,t,,Jm` (Renegade Doppelganger) |
| 187 | `S:frp,Creature/Land,To`, `S:frp,atkr.Creature,A` (Tangle), `e:fz,n`, `k:fz,m`, `e:t,l,opp,1,freeze` |
| 188 | `g2RRR\|?uky:bre,h`, `S:rgy,x,,h` (Reap the Past) |
| 189 | `S:gcm,A,Creature,e` (Insurrection), `S:gcm,To,Creature,x` (Reins of Power), `e:gcm,A,Dragon,h`, `z:own,Creature`, `S:ply,T;S:dnt,T,V` (Donate), `a\|T?my:dnt,S,To` (Humble Defector), `cA=Artifact:dnt,S,X` (Drooling Ogre) |
| 190 | `n=nontoken.Artifact~2\|:cp,J`, `S:cp,F,token.mine` (Second Harvest), `k:cp,T,Villain.oth,s,,,,a,nl+t:Illusion` (Loki), `S:cp,T,Artifact/Creature,s,,,,,u:H,x` (Devastating Onslaught) |
| 191 | `a4\|T:xfc,To,Instant/Sorcery,b` (Chaos Wand), `e:xfc,Y,nonLand,h,le8`, `k:xfc,Y,nonLand,b,leop` (Ryan Sinclair), `S:xfc,To,nonLand,,,t` (Stolen Goods), `n=Land:xfc,Y,nonLand,,,p` |
| 192 | `N:nlr,,A` (Mirror Gallery), `N:nlr,token` (Cadric) |
| 193 | `h:xpl,X,1,,nonLand,0` (Ragavan), `e:xpl,To,4,k1b,nonLand,*,ad` (Gonti), `h:xpl,X,2,,,0,f` (Fallen Shinobi), `dS:xpl,Y,2,,,z,o` (Unlucky Witness), `S:xpl,Y,1,,,d` (Galvanic Relay), `h:xpl,A,1,,,0,lo` (Nashi), `k:I,20,F,x` (Ulamog) |
| 194 | `S:xcn,To,x,,,lex` (Villainous Wealth), `S:xcn,Y,6,Sorcery,2,le3,b` (Collected Conjuring), `S:xcn,sY,4,,,le5` (Hazoret's Undying Fury) |
| 195 | `N:nbk,<S,,,Y` (Champion of Lambholt), `N:nbk,Red.Creature,E` (Red Scarab), `N:nbk,^Wall,E` (Invisibility), `N:nbk,S,Creature.pl3` (Sunweb), `a\|T:nbk,Wall,T` (Tower of Coireall), `S:nbk,Creature.pw3,Z` (Squeak By) |
| 196 | `a1\|s:coin;a1\|s?>won:O,…;a1\|s?>lost:L,5,Y,d` (Bottle of Suleiman), `e:coin,u;e:P,fwn,S` (Crazed Firecat), `k:coin,2,h` (Two-Headed Giant), `aR\|T?>flip:K,a,d,1` (Goblin Archaeologist), `S:cla,O;S?>won:i` (Titan's Revenge), `fwA:dpw,S,b` (Okaun) |
| 197 | `S:ltk,T,3,o+s` (Portent), `a\|Ts:ltk,T,1,see` (Mishra's Bauble), `e:ltk,Y,3,kg` (Gurmag Nightwatch), `n=Elemental:lt1,Land,t,h` (Risen Reef), `u:lt1,Instant/Sorcery,r` (Delver of Secrets) |
| 198 | `nA=Creature.mv6~\|:bre,0,,,J` (Dragon Breath), `c=Creature?inGY&crs!2~\|:bre,0,` (Vengevine), `g3B\|:bre,0,tc2` (Retrofitted Transmogrant) |
| 199 | `N:ist,L` as an emblem (Teferi, Temporal Archmage), `a\|?srs:sdl,3` (Caustic Bronco) |
| 202 | `kYw=Creature:D,1,Y` (Isperia), `kO=Creature:L,1,F` (Calculating Lich), `kE=Creature.goaded:L,1,X,dj` (Vengeful Ancestor) |
| 203 | `kpO=?dmo:D,1,X;kpO=?dmo:P,2,T,Creature.mine` (Breena), `kpYw=?amt!2:D,1,Y` (Mangara), `kpO=:O,1,{Inkling…,X,a` (Combat Calligrapher), `kW=:L,2,X,d` (Oath of Kaya) |
| 204 | `HO=Creature:D,1,X` (Edric), `hY=Creature:sj,d` (Teysa), `dn=:D,@,Y` (Niv-Mizzet, Visionary), `wO2:D,1,Y` (Faerie Mastermind) |
| 205 | `S:Z,T,2` (Time Stretch), `N:nxt,O` (Trouble in Pairs) |
| 206 | `N:mif,^lp0&my,B,1` with mana `U:1:` (River of Tears), mana `WUBRG:1:l` (Reflecting Pool) |
| 207 | `S:I,each:lsz*.5,T` (Traumatize), `h:L,each:lifeTotal+1*.5,X` (Virtus the Veiled) |
| 208 | `N:hab` (Thousand-Year Elixir) |
| 209 | `N:gt,,e:D@1@Y,,C` (Candlekeep Sage; `@` for the commas of the inner rule), `N:gt,Sliver,e:D@1@Y,,A` (Dormant Sliver), `N:gt,X,dpS?xo:D@1@Y` (Snake Umbra: `X` = what it is attached to), `S:p,2,0,;S:gxt,Z,dS:rbi@t@@o` (Supernatural Stamina) |
| 210 | `S:cdm,,,O` (Chandra's Ignition), `k:die,20;k?>roll!1!9:O,1,45,Y;k?>roll!10!19:O,2,45,Y;k?>roll!20!20:O,3,45,Y` (Hoarding Ogre), `S:die,12,2,c;S:W,c,#roll,A,;S:O,roll2,45,Y` (Reckless Endeavor), `rle?roll!5:b,roll,roll,` (Steel Squirrel). `^roll!A!B` ("otherwise") is false without a roll |
| 211 | `h:e,1,,nonLand,*` (Brago), `S:e,1,,Artifact/Creature/Land,2,y` (Ghostly Flicker), `e:e,1,,Land,3,t` (Gandalf), `S:e,1,,Permanent,2,z` (Temporal Tribulation). Without `y` the owner gets the card back |
| 212 | `N:r,nGreen.Creature,G` (Khalni Hydra), `N?num!sacMine.Permanent!1:r,3` (Count Nefaria), `N?isc!1:r,1,UU` (Stormwing Entity) |
| 213 | `N:xtr,e` (Yarok), `N:xtr,d` (Teysa), `N:xtr,c,Instant/Sorcery,,m` (Veyran), `N?eqp:xtr,,,@a` (Cloud), `N:nbt,ed,Creature,A` (Hushbringer), `N:nbt,e,,O` (Elesh Norn) |
| 214 | `a3RR\|?srs:n,Creature;a3RR\|?srs:xcm,-` (Aggravated Assault), `k2?firstCombat:n,Creature.atkr;k2?firstCombat:xcb,-` (Karlach) |
| 215 | `hW:D,1,Y` (Psychic Frog), `e~\|:k,1,Permanent,,o` (Aviary Mechanic), `S~\|:I,2,Y` (Another Chance), `S:e,1,,Permanent,2,zm` (Temporal Tribulation) |
| 216 | `c=Instant?o1!f:…` ("for the first time each turn": the doublers skip it) |
| 217 | `e?>#die:D,1,Y;e?>^#die:E,c,1,A,` (Gravelighter), `u?>top!Creature!p:D,1,Y` (Triumph of Ferocity), `uO?^evn!evHand!3:L,2,X,d` (Paupers' Cage) |
| 218 | `S:O,toMyGY,115,Y` (Fresh Meat), `e:O,diedMineNt,77,Y` (Caller of the Claw), `u:O,foesHand.4,78,Y` (Wolfcaller's Howl) |
| 219 | `e:E,cp,1,A,,d` (Plaguecrafter), `S:L,3,T,d;S:W,c,#1,X,` (Radiating Lightning), `N?icb:nc,,A` (Basandra), `tc=Creature?ob:qc,1` (Staff of the Storyteller) |
| 220 | `a2R\|T:J,1,Y,Creature,C,,s,H,,t:Artifact` (Feldon: C the card stays, X it is exiled; then UNTIL, KEYWORDS, tapped, EXCEPT, COUNT), `dY=nontoken.Creature?oth~\|:cp,Jx,,,,,,,pt:1/1+t:Nightmare` (Nightmare Shepherd), `a3\|T&S!Zombie!1!o:cp,V,,,,,,,,2` (Cleaver Skaab), `S:cp,A,Creature.opp,x,H,,,,,,2` (Hate Mirage), `k:cp,A,atkr.Creature.oth,cx,,,,a` (Flamerush Rider). EXCEPT also knows `col:WU` (these colors), `cad:B` (in addition), `sub:Frog` (instead of its creature types), `c:1` (counters) |
| 221 | `wx=Creature:O,1,TOKEN,Y`, `wxO=nonCreature.nonLand:D,1,Y` (Bone Miser, Waste Not) |
| 222 | `N:emg,5UU,Creature` (Elder Deep-Fiend), `N:emg,5BB,Artifact` (Crabomination), `N:gemg,Creature` (Herigast) |
| 223 | `bc?>^#party:B,1,0,;bc?>#party:B,3,0,` (The Destined Warrior), `S:K,caepl,h,1,,;S:Q,1,W` (Recoil) |
| 224 | `S:epl,A,ctl!Creature.pw4!1,,D@1@Y` (Shatter the Sky), `S:epl,O,,m,O@x@TOKEN@Y,^O@x@TOKEN@Y` (Tempt with Vengeance), `e:epl,O,,,Q@1@Y,,^D@1@Y` (Refurbished Familiar), `S:epl,c,,b,D@3@Y` (Intellectual Offering), `S:epl,Z,,n,cp@Z` (Fractured Identity), `e:epl,G,,,O@1@TOKEN@Y` (Terastodon), `u:epl,A,,m,pch@2,nat@` (Orzhov Advokist) |
| 226 | `C=:tx,1,mayd,D,1,Y` (Rhystic Study), `cA=:C,A,3` (Nether Void), `C=?unpaid:C,A,` (Lavinia), `N:dwr,O,nfd,you` (Notion Thief), `N:dwr,O,nfd,O@1@45@Y` (Hullbreacher), `N:mxd,O,1` (Narset), `N:ncz,O,nh` (Drannith Magistrate), `N:ncz,A,gy/lib` (Grafdigger's Cage), `N:mmul,3` (Nyxbloom Ancient), `N:g,nonLand,*` (Kinnan) |
| 227 | `zta=Creature:sj,h` (Cowardice), `zta=Creature.opp?tby!Y:…` (you target it), `pds=perm:sj,h` (Dissipation Field), `mp=Land:pl,1,,u` (Burgeoning) |
| 228 | `uO:epl,X,,u,E@c@1@Y,,^L@2@X@d` (Mogis), `xu:epl,X,,u,E@caep@1@Y@nonLand\|\|Q@1@Y,,L@3@Y` (Torment of Scarabs), `cA=Creature:epl,X,,u,pm@1,,E@caepl@1@Y` (Aether Barrier) |
| 229 | `N:spd;N?mxs:B,0,0,2` (Burnout Bashtronaut), `z:D,speed,Y` (The Speed Demon), `N:spd;N:mif,mxs,C,2` (Muraganda Raceway) |
| 230 | `S:dly,u,pct,3UU` (Pact of Negation), `S:C,A,;S:dly,m,M,C,Tm` (Mana Drain, the amount is fixed when it resolves), `S:!C,A,,ifBlue;S:!K,caepl,d,1,,ifBlue` (Pyroblast), `N:alo,F` (Colossus Hammer) |
| 231 | `N:sno,A,2` (Leonin Arbiter), `N:sft,O,4` (Aven Mindcensor), `N:sag` (Opposition Agent), `S:sno` (Shadow of Doubt), `srO:H,1;srO:D,1,Y` (Archivist of Oghma) |
| 232 | `N:atm,1,A;N:blm,1` (Silent Arbiter), `N:nya` (Glacial Chasm) |
| 233 | `zty:D,1,Y` (Leovold), `N:wa,,1;N:wdp,1` (Unsettled Mariner) |
| 234 | `N:fcs,\|,,h` (Omniscience), `N:fcs,WUBRG\|` (Fist of Suns), `N:fcs,\|&D!1!@c,,A` (Dream Halls), `u:qc,1;N:qn,time;N:fcs,\|,lt#qc+1,1` (As Foretold), `N:c,,3,N` (Defense Grid) |
| 235 | `N:kk,\|&S!Land!1,b` (Constant Mists), `N:kk,2B\|&D!1!Creature,`, `N:cu,\|p2` (Glacial Chasm), `N:ec,\|&D!1` (Rakdos Headliner) |
| 236 | `e:Q,1,To,x` (Skullcap Snail), `a\|T:Q,1,T,g` (Relic of Progenitus), `h:Q,1,X,x,,p` (Fiend of the Shadows) |
| 237 | `a1\|:lka,XI,,O` (Shadowspear), `S:lka,I,Creature/Vehicle,A` (Spectacular Pileup) |
| 238 | `aW\|v1:lvu;lu2:D,2,Y;N?lv!3:N,token,2,2` (level, "when it becomes", from level 3) |
| 239 | `N?fst!Creature!1:c,Creature,-2,Y` (Radagast), `N:c,nhand,-2,Y` (Sage of the Beyond) |
| 240 | `N:cm,,x2,*,P;N:chf` (Vorinclex) |
| 241 | `N:ltop,R;N:tp,Creature` (Garruk's Horde) |
| 243 | `N:mrs,@.Creature,,C;N:mru,@.Creature` (Cavern of Souls) |
| 244 | `nA=Creature?>oth&gpw:epl,X,,m,D@1@Y` (Selvala), `M?num!ocd!1:epl,Y,,m,lp@ocd,D@ocd@Y` (Tymna) |
| 245 | `k=nonHuman.Creature:dg,6,1,bf,bot,Human.Creature,ta,,I` (Winota) |
| 246 | `a4GG\|:bpt,5,5,A,Elf.Creature,Dinosaur` (Allosaurus Shepherd) |
| 247 | `z?^loyT:L,2,Y;a4\|T:clv` (The Chain Veil) |
| 248 | `N:K,-,,,,perm;N:moon,Forest` (Song of the Dryads) |
| 249 | `e:imp,nonArtifact.nonLand;N:imc` (Chrome Mox) |
| 251 | `N:ltop;N:tp,;N:fcs,\|,,1mH` (One with the Multiverse) |
| 252 | `S:epl,O,,u,E@caep@1@Y@nonLand\|\|Q@1@Y,,L@3@Y,x` (Torment of Hailfire) |
| 253 | `k:O,2,14,Y,a` (Hero of Bladehold): a person names the opponent |
| 254 | `N:cm,Creature,x2,,A` (Primal Vigor), `N:cm,,x2,*,P` (Vorinclex) |
| 255 | `S:emb,<c=Creature:D,1,Y>,,t` (Glimpse of Nature), `S:emb,<c=Instant/Sorcery:cs>,,t1` (Galvanic Iteration), `L-4:emb,<kO=Creature:b,2,2,T,J>,,u` (Garruk, Curse Breaker) |
| 256 | `btA=Creature.opp:P,1,S` (Gideon's Avenger), `bt1=Merfolk.nontoken.mine:O,1,…` (Deeproot Pilgrimage), `ddA=Creature:sj,d` (Death Pits of Rath), `bkA=Creature:L,1,X,d` (Heat of Battle) |
| 257 | `cs,Instant/Sorcery,2` (Complete the Circuit), `srd,1` (Chocobo Camp) |
| 258 | `S:slg,Creature.lt#x+1,b` (Finale of Devastation), `e:slg,nm_Command%20Tower,h` (Tower Winder) |
| 259 | `S:swc,Creature,Creature,AA` (Switcheroo), `u:swc,nonLand,nonLand,YO,m` (Puca's Mischief), `e:swc,S,Creature,AO,,x` (Gilded Drake) |
| 260 | `e:eqa,Equipment.mine,Creature.mine,,o` (Kor Outfitter), `k:eqa,Equipment,S,*` (Armory Automaton) |
| 261 | `a1\|:ckw,FDL,S` (Assassin Initiate) |
| 262 | `cri?o1:P,1,S` (Vadmir, New Blood), `N?crime:B,2,0,` (Slickshot Vault-Buster) |
| 263 | `xhc:qc,2` (Umezawa's Jitte), `xha:H,@` (Spirit Link), `xhp?xo:D,1,Y` (Curiosity) |
| 264 | `N:tgc,0,3` (Terror of the Peaks), `N:tga,Creature.fly,2` (Jubilant Skybonder), `a\|&T!Merfolk!1!o:b,0,0,0` (Kumena) |
| 266 | `N:cst,s,O` (Teferi, Time Raveler), `N:cst,m,A` (Dosan) |
| 267 | `S:tgp,Creature,A,shape,Snake/1/1/G` (Snakeform) |
| 268 | `S:K,c,yT,1,,` (Misleading Motes), `dS~\|:tlb,3;exS~\|:tlb,3` (God-Eternal Oketra) |
| 269 | `N:eqd,1,oth` (Bladehold War-Whip), `L+1:ez,utl,2` (Teferi, Hero of Dominaria) |
| 275 | `S:M,C,spentSnow,k` (Tundra Fumarole), `aSSS\|:bcr,S,4/3,V,*` (Faceless Haven) |
| 276 | `N:c,@,-1,Y,WUBRG!` (Morophon), `N:c,Dragon,-1,Y,,em` (The Ur-Dragon), `N:anchor,Artifact,…;N:c,anchor,-1,Y` (Cloud Key), `N:counterLess,Blue,2` (Mystical Dispute) |
| 277 | `N:acl,Creature,2` (Training Grounds), `N:acl,@x,2` (Power Artifact), `N:acl,,2,,0y` (Fluctuator), `N:abr,landNames` (Astute Terraformer) |
| 278 | `a\|T?srs:nsr,Black/Red,lostMine,t` (Rowan, Scion of War), `N?^olost!1:nocast` (Rakdos, Lord of Riots) |
| 279 | `swi:P,1,S` (Vadrik), `c=Instant/Sorcery?emvgt!pex:spm,experience,1,Y` (Mizzix) |
| 281 | `N:bea,3/3,Ooze,B` (Corrupted Zendikon), `N:bea,5/5` (Ensoul Artifact) |
| 282 | `q1\|:at,=Knight.Creature` (Steelclaw Lance) |
| 284 | `h:lsg,X` (Phage the Untouchable), `a…\|Ts:lsg,T` (Door to Nothingness) |
| 285 | `u:rmc,qc,1;u?>^cn!oil!1:lgm` (Archfiend of the Dross), `S:O,1,TOKEN,Y;S?>mor!Creature:i` (Pulse of the Tangle) |
| 286 | `u:im,2;u?>evn!xl.Land!1:O,1,TOKEN,Y` (Bonehoard Dracosaur), `u:rvt,,hand;u:L,mvShown,Y` (Dark Confidant), `S:G,P,Creature;S:H,xl.*3` (Crypt Incursion) |
| 287 | `L-8:K,fp,#10,1,,;L-8:apc,#10,,V` (Chandra Nalaar), `S:ply,To;S:D,tn.tapped.Creature,Y` (Theft of Dreams) |
| 288 | `N:xe,Planeswalker,1,loy` (Oath of Gideon), `aGU\|:emb,{…N:xe‚Creature‚1},,t` (Zameck Guildmage) |
| 289 | `e:fz,,perm` (Frost Titan), `L+1:fz,n,perm` (Ajani Vengeant) |
| 290 | `N:nj,UB,,z` (Yuriko, the Tiger's Shadow) |
| 292 | `e:sux,Creature,,x;lv:rx` (Changeling Titan) |
| 293 | `S:K,a,d,1,,Artifact;N:kk,R,r;cs?kik:cq,kk` (Shattering Spree) |
| 294 | `S:D,2,Y;N:kk,2,w;S?kik:bcr,T,0/0,H,Elemental,,p,Land,Y,,4` (Coastal Discovery) |
| 295 | `bcr,T,0/0,H,,,pk,Land,Y,,4` (Earthbending Lesson) |
| 296 | `g4G\|E?srs:ecr` (Fin-Clade Fugitives) |
| 297 | `S:W,c,x,A,Creature;S:inc,wk` (Sunfall) |
| 298 | `k:mnd;a1G\|:tup,T,,c` (Hauntwoods Shrieker), `N:mph,\|&D!1,` (Gathan Raiders) |
| 299 | `N:gt,,k?dmx:P@1@S,,C` (Agent of the Shadow Thieves) |
| 300 | `e:sbp;n=Creature:sbp,J;N:gt,Q,h:D@1@Y` (Tandem Lookout) |
| 301 | `xaO=Artifact/Creature/Land:L,2,X,d` (Harsh Mentor), `xaX?abk!L:cab` (Rowan's Talent) |
| 302 | `xa~2|:cab` (Rings of Brighthearth), `a2|T:cab,T,,,t` (Strionic Resonator) |
| 303 | `N:ga,X,L+1:O@3@…` (Elspeth's Talent) |
| 304 | `N:ife,d,Land,1` (Mox Diamond), `N:ife,s,untapped.Land,2` (Lotus Vale) |
| 305 | `e:pa,99,Creature,` (Ghalta, Stampede Tyrant), `e:dar,0,,2` (Kinetic Augur) |
| 306 | `a1|T:scr`, `dr:syl`, `N:tp,,pl` |
| 307 | `e:imp,Instant.lt3;a2|T:cci` (Isochron Scepter) |
| 308 | `N?my:rtr,nonLand.perm` (Six), `N:ucn,Creature/Enchantment` (Destiny Spinner) |
| 309 | `N:cnm;N:nca,nmd,A,n` (Pithing Needle), `N:cnm,nonLand;N:nc,nmd,A` (Meddling Mage), `S:nmc;S:xnn,To,4,d` (Unmoored Ego), `S:nmc;S:cns,6` (Demonic Consultation), `S:nmc,nonLand;S:dnn,T` (Cabal Therapy), `a3|T:nmc;a3|T:nrv,R;a3|T?>nmt:K,cpf,#2,1,,` (Cursed Scroll) |
| 310 | `N:p,typesAll` (Tarmogoyf), `N:B,-lifeTotal,-lifeTotal` (Death's Shadow), `N:p,rest!20!lifeMax` (Scourge of the Skyclaves) |
| 311 | `S?ocst!Blue/Black:D,1,Y;S:uct,;S:hxc,Blue/Black` (Veil of Summer), `S:uct,Creature,n` (Insist), `N?x!5:ucs` (Banefire), `N:sfl` (Necromancy) |
| 312 | `L-12:xlb,T;L-12:hlb,U` (Jace), `S:K,c,x,1,,Creature,O;S:rgn` (Winds of Abandon), `L+1:bcr,T,0/0,VH,Elemental,,pU,Land.nonCreature,Y,,3` (Nissa) |
| 313 | `S:W,c,#3,A,,,X` (Anger of the Gods), `S:xdt,O;S:W,c,-2,A,` (Malicious Eclipse), `N:dxb` (Kumano), `N:dxc,,,P` (Samurai of the Pale Curtain), `a2BB\|T?srs:J,1,Y,Creature,hex` (Whip of Erebos) |
| 314 | `S:fg,O,Instant/Sorcery,1,k` (Memory Plunder), `k:fg,Y,Instant.lt#op+1/Sorcery.lt#op+1,1` (Dreadhorde Arcanist) |
| 315 | `N:A,0,0,,abm` (Faith's Fetters), `N:A,0,0,e,x` (Encrust), `S:M,R#Artifact/Creature#s,7` (Geosurge), `N:mrs,-,*` (Omen Hawker) |
| 316 | `S:K,caep,h,1,,nonLand;S:epl,V,,m,E@l@1@Y,cpy` (Chain of Vapor), `S?>cfg:epl,Y,,m,cpy` (Sevinne's Reclamation), `xu:epl,X,,m,pm@4,^enx@u` (Paralyze) |
| 317 | `N:g,,*,A` (Mana Flare), `N:g,Snow.Land,*,A` (Winter's Night), `N:g,imprint,*,A` (Extraplanar Lens, next to `K,l,x,…,L`), `N?mon:g,,WUBRG` (Regal Behemoth), `N:g,perm,C,,C` (Forsaken Monument: a source that can also make a color gets `alt`, the bigger amount of {C}), `N:xm,G,2` (Overgrowth), `N:xm,G,aElf` (Elvish Guidance), `N:mrp,Land,B,,1` (Contamination, the 1 also fixes the amount), `N:mrp,Plains,R` (Naked Singularity), `N:mrp,Basic.Land,WUBRG,Y` (Pulse of Llanowar), `N:mmul,3,Basic.Land` (Virtue of Strength) |
| 318 | `tmA=Land:L,1,X,d` (Manabarbs), `tmA=Land.opp:sj,f` (Vorinclex), `tmA=Land?^evact:sj,d` (Price of Glory), `tms:O,1,TOKEN,To` (Forbidden Orchard), `tmA=Artifact.opp:sj,S,N` (Treasure Nabber). `tm` stays the part of the mana ability that happens at once |
| 319 | `e:O,5,TOKEN,To` (Hunted Phantasm), `e:O,1,TOKEN,T` (Emeritus of Truce) |
| 320 | `u:epl,Y,,u,E@a@1@Y@,,tps&&L@2@Y@d` (Yawgmoth Demon) |
| 321 | `a1|&S!Land!1?any:D,1,Y` (Excavation), `a4|?any&anyUpkeep:rmc,qc,1` (Armageddon Clock), `a2|?any&myDraw:D,1,Y` (Well of Knowledge). `openAb(p)` lists the other players' permanents with such an ability, `abilsFor(p,i)` what p may activate there. Computer players never make someone else's permanent better |
| 322 | `S:K,c,#2,1,,Creature.fly;S:lkw,F,Z` (Vertigo), `kE=Creature.fly:lkw,F,X` (Gravity Well) |
| 323 | `S:tgp,Creature,A,shape,/0/1/` (Humble), `e:t,c,opp;e:lab,Z,///` (Merfolk Trickster), `a|&D!1:lab,S,Human/1/1/` (Chromium, the Mutable). Without a color in SPEC the colors stay |
| 324 | `S:skt,Y` (Meditate), `a|p4?any:dss` (Aether Storm), `n=Land:dpw,S` (Tifa Lockhart). An activated `i` ("return ~ to its owner's hand") no longer finds the card in another zone |
| 325 | `N:bea,,,,e` (Runed Stalactite) |
| 326 | `N:kk,2R,s;S:cp,T,Creature,x,H,,,,,,kk+1` (Twinflame). `spellTargets(p,i,c)` says how many targets a computer has, it pays for no more |
| 327 | `S:t,c,,2;S:ech,ct,stun,1,Z` (Rime Chill), `S:K,c,x,kk+1;S:ech,O,1,395,Z` (Hour of Need: the token goes to the controller of what was exiled) |
| 328 | `aX\|T:ut,Land,x` (Candelabra of Tawnos), `S:P,3,T,,3,d,A;S:ech,dbc,Z` (Biogenic Upgrade) |
| 329 | `S:apl,99,A,H,6,T` (Hunters' Feast), `S:apl,kk+1,O,=Creature,O,x,68,Y` (Call the Coppercoats) |
| 330 | `S:mco,1,,Creature.nonLegendary` (Cytoshape) |
| 331 | `S:K,cpf,#xdv,kk+1` (Fireball), `S:K,c,h,1,,,,A` (Hubris) |
| 332 | `S:G,1,,,3,1` (Decompose), `a4|T:G,1,,,=4,1` (Pestilent Cauldron). `G,1,FILTER,WHO,COUNT,SINGLE,TO`. WHO: `O` opponents, `Y` you, `X` the event's player, `p` a target player, empty anyone. COUNT: empty one, `u` up to one, `N` (also `x`, `99`, `x*2`) up to N, `=N` exactly N. SINGLE `1`: all from one graveyard. A computer exiles from opponents, moves its own cards, and does nothing without the cards that have to be there |
| 333 | `S:G,1,,p,3,1,s` (Memory's Journey), `a|T:G,1,,O,,,h` (Forcemage Advocate). TO: empty exile, `h` owner's hand, `t` top, `b` bottom of the library, `s` shuffled in |
| 334 | `e:G,1,,O;e?>evn!xl.Creature!1:L,1,Z` (Carrion Locust); `^evn!…` for "otherwise"; `Tt` is the exiled card's toughness |
| 335 | `S:J,3,Y,Creature,,,,,,,,mv3` (Patch Up). `mvN` total mana value, `pwN` total power, `dn` different names, `dv` different mana values |

`psh`: TO and FROM are joined with `&`: empty everything, `Y` you, `P` players, `S` this card, `H` the attached creature, `Z` the earlier target (without a target: the card itself), else a filter where `.mine` and `.opp` are seen from the shield's controller; FROM `?FILTER` or `?any` is a source of your choice. KIND `c` combat, `n` noncombat. AMOUNT empty all, `1x` the next time, `N`. THEN `H` life, `P` +1/+1 counters, `D` the source's controller draws, `M` opponents mill, `O<token>` tokens. `sd`: AMOUNT, whose source (`A Y O a S`), to whom (`A Y O`), KIND, source filter, permanent filter (`-` players only, `@h` attached, `@s` this card), `o` not this card, THEN. All of this is read from the text; write it yourself only for the rest.

Phasing (`src/engine/phasing.js`): phased-out permanents wait in `p.ph` of the player who controls them (read it as `p.ph||[]`). `byId`, `where` and `all` don't find them on purpose, so no rule sees them and a target that phased out is illegal. Code that has to reach them, such as end-of-turn cleanup and a leaving player, uses `phasedOut()`. `i.phb` is the permanent an attachment left with. "Can't phase in or out", "phases out until …", and triggers on phasing in or out are not supported: those cards ask.

States of a player (`p.pst`, flags in `src/engine/turns.js`): `e` protection from everything, `h` hexproof, `l` the life total can't change, `n` can't lose life, `z` can't gain life, `g` can't lose and the opponents can't win, `m` damage stops at 1. Third argument: `n` until that player's next turn, `r` for the rest of the game, empty for this turn. Ask through the helpers: `mayAim(p,q)` (may p target q), `lifeFixed`, `noGain`, `cantLose`, `cantWin`; change a total with `setLife`. `dtd` keeps its effects on the creature (`i.dtd`, cleared at cleanup) with `@` for their commas.

`epl`: WHO `A`, `O`, `X`, `U`, `Z` as elsewhere, `T` a target player, `c` an opponent you choose, `G` the controller of each permanent this effect destroyed or exiled (once per permanent). COND is seen by that player. MODE `m` may, `b` you as well, `n` every player other than that one. FX: effects with `@` for commas, joined by `&&`; YES runs for each player who did it, NO for each who didn't or couldn't; `^` in front: you follow it instead, once per such player; `~` before NO: only opponents count. Allowed in FX are D, L, H, I, O, P (all of your creatures), n, cp and, with a choice for a person, J, h, R, pl, pa, k, E, Q, `nto` (untap one), `pch,N[,g]` (counters on a creature, goaded); `nat` in YES: that player's creatures can't attack you until your next turn. With a constant amount and no condition the reader writes the plain operations (`O,1,TOKEN,O`, `L,2,X`).

`bcp`: WHO `Y`, `A`, `O`; UNTIL `t` or empty; EXCEPT joined with `+`: `self` keeps this ability, `nm` its name, `leg`, `nl`, `pt:N/N`, `t:TYPES`, `k:KEYWORDS`, `x:RULE`. MODE `J` copies the event's permanent (`Jm`: you may), `M` turns every other permanent that fits WHICH into the copy. A token that copies a card has `i.ck`: read its card through `card(i)`, never through `i.t`.

The K flag `N` applies the same effect to all others with the target's name (`Nc` of the same player, `Nt` only that player's tokens, a `U` behind it: until ~ leaves). With an illegal target nothing happens to the others. SPEC of `look` and `lok`: `cW` color, `cC` colorless, `c+U` in addition, `c*` one color of your choice, `c**` one or more, `lIsland` land type, `l*` land type of your choice; a `p` behind it means for good. `lok` WHO: `S` this card, `E` the attached permanent, `J` the event's, `Z` the earlier target, `A` everything that fits.

In the rules part of a token description `,` `;` `@` `:` are written `‚` `¶` `¤` `¦`, and a mana ability comes first as `mana=C:n:flags`. `tokIx` treats two tokens as the same only when their rules are equal, too. Emblems have no activated abilities on the table: a card whose emblem has one keeps asking.

Build with `node tools/build.mjs`. Run `bun test tests/server/learning-27.test.mjs` from the root and `node ../tests/sc-learning-27.js` from src. These tests inject rules in isolated games. For a Forge data refresh run `node tools/face-colors.cjs <forge-checkout>` before rebuilding. Preserve the existing token order.

`swc`: SIDES are two letters, one for each filter: `Y` yours, `O` an opponent's, `A` anyone's, `N` neither owned nor controlled by you. RELATION: `t` a shared card type, `p` a permanent type, `a` artifact or creature, `d` different controllers, `m` the second one's mana value isn't higher, `w` its power isn't. `x`: up to one target, and this card is sacrificed when nothing was exchanged; the ability resolves even if its target is gone.

`bcr,WHO,P/T,KEYWORDS,TYPES,COLOR,HOW,FILTER,SIDE,RULE`: WHO `S` this, `E` the enchanted permanent, `Z` the one named before, `T` a target (`T3` up to three), `A` all that fit FILTER and SIDE (`Y` yours). TYPES `*` every creature type, a leading `=` replaces the other types. HOW joins `p` for good, `n` only if it isn't a creature, `m` you may, `z` nothing for X = 0. RULE is one quoted ability (`@` for commas, `evamt` instead of the amount `@`), only until end of turn. Example: `a2RG|:bcr,S,3/3,,Elemental,RG,,,,k:P@1@S`.

`yn` as the last argument of an effect: until your next turn instead of until end of turn. `L+1:B,1,0,L,yn` is "until your next turn, creatures you control get +1/+0 and gain lifelink". The entries are kept in `i.ynt` with the seat whose turn ends them.

`N:acl`: FILTER empty every ability you activate, `@x` the permanent it is attached to, `gy` creature cards in your graveyard. WHO `A` everybody's. FLAGS: `0` may drop below one mana, `m` not for mana abilities, `y` cycling only, `*` cycling as well. COST in `N:abr` is the printed cost of the ability it belongs to, for a card with several. Ask `abilityCost(p,i,f,cost,x)` for what an ability costs, never `parseCost` alone.

`N:bea,P/Q,TYPES,COLORS,HOW,FILTER` on an Aura or Equipment. P/Q is a base value and may be empty. TYPES are added, a leading `=` replaces the creature types. COLORS replace the colors (`C` colorless), a leading `+` adds them. HOW `w`: it isn't a planeswalker. FILTER: only while the permanent itself fits.

"This way": an ability keeps lists of what it exiled (`xl`), discarded (`dc`) and milled (`ml`) in its record. An effect that exiles cards has to call `recordExile(X,i)` before the move, so that a token or a card with changed characteristics is still counted as what it was. Conditions about these lists start with `>` and use `evn!`, not `num!`: `num!` doesn't see the record of the ability.

`cpy` copies the spell that is resolving. It has left the stack by then, so `resolveEntry` keeps it in `G.rsp`, only for cards with `cpy` (flag `c.cpy`). Whoever follows the `epl` controls the copy and chooses its targets; the copy wasn't cast, so `cfg` is false for it.

`N:A` on an Aura: the untap lock `e` is a keyword (fourth argument), the others are flags (fifth argument): `a` attack, `b` block, `c` crew, `x` all activated abilities, `m` all but mana abilities.

`ech,OP,…`: the effect once for each target of the last effect that had targets (`X.tl` in the record of the ability, written by `noteTargets`). Write `Z` where the target stands. What has left the battlefield is passed on as it was (`lk`), so `O` finds its controller, while an effect on the permanent itself does nothing. If a computer picks without targets (`J`), the effect has to write `X.tl` itself.

`apl,COUNT,WHO,OP,…`: up to COUNT target players (WHO `A` anyone, `O` opponents), then the effect once for each, with `T` for that player. With a third argument `=FILTER` the effect happens once, and `x` is how many matching permanents these players control together. A person answers with `pk` and seats (`P1`).

`xdv` is known only while the effect happens, since it counts the targets that are still legal. `applyEffect` therefore throws away a number that was read before.

`wyd,MODE,FX…`: "when you do". Every FX is `COND:OP@ARG@…` (`@` for commas). The effects are queued as a trigger of their own (`wy`) with a copy of the record of the ability, without its targets: what was milled or rolled is still known. An effect that sacrifices or exiles the card itself sets `X.leftSource`, for MODE `x`.

Costs that are keyword actions are in `keyword-costs.js`: `&b!N` blight, `&e!N` collect evidence, `&f` forage, `&w!N` teamwork. A person's choice arrives as ids in `ch.bl`, `ch.ev`, `ch.fo`, `ch.tw`; what doesn't fit is replaced by a computer's pick. Creatures tapped for teamwork can't be tapped for mana as well (`withTeam`).

`N:kk,COST,a` is an optional additional cost that isn't called kicker: the conditions `kik` and `^kik` ask for it. A spell with `S?^kik:C,…;S?kik:C,…` has one counter effect that counts (`counterOf(card,kick)`). `nop,k` is "you may pay" with nothing else to it, `nop,n` stands before a `?>^did` that isn't about losing the card.

`tw!FILTER` (condition) and `tw!FILTER!A!B` (amount: A or B) ask what the target was before the first effect touched it. `noteWas` in `effects.js` looks through the card's effects for these filters and stores the answers in `X.tw` as long as the target is still there. `tw!FILTER!n` is "otherwise": there was a target, and it didn't fit. `tw!perm` means that there was a target at all. `tgf!FILTER` looks at the target now, for "then if that creature has power 4 or greater". Always write the condition with `>` so that it is checked on resolution. An effect that picks its own target in `applyEffect` has to call `noteWas` before it moves anything. An amount of this kind isn't read before a person has chosen (`tnum`).

More costs in `keyword-costs.js`: `&o!FILTER!CARDS[!o]` sacrifice a permanent or discard a card (`ch.eo`, one id), `&x!N` process N cards (`ch.px`). Face-down cards in exile are not offered. The letter `X` in the first part of a cost exiles the card itself from the graveyard, also for an optional trigger (`dS~|X:`).

`nac`: ~ assigns no combat damage this turn.

A cost with a number its player chooses (`variable-costs.js`): the count of `&S!…!N`, `&T`, `&D!N!…`, `&G`, `&H` and `&R` may be `x` (none or more) or `x1` (at least one). How many were chosen is the `x` of the spell or ability. With `{X}` in the mana cost both numbers are the same. `x-2` leaves X alone and makes the spell cost {2} less for each. `extras()` returns `vary`, and `varyFill` / `varyLess` turn it into a cost with a fixed number (`varied`), which `exPay` pays like any other. A person's choice comes as a list of ids in `ch.S`, `ch.T`, `ch.D`, `ch.G`, `ch.H`, `ch.R`; a list that repeats an id or holds one that doesn't fit is refused as a whole. Permanents tapped as a cost can't make mana for it (`varyPlan`). For `&D!x!!r` the marked cards only say how many are discarded at random. A computer player takes the number whose effect is worth most after the loss (`varyBest`, `varyWorth`).

`mny,ACTION,FILTER,MIN`: any number of permanents or cards, chosen while the effect happens. ACTION: `s` sacrifice, `d` discard, `t` tap, `x` exile from your graveyard, `h` return to hand. The number is the amount `mn` (also `mn*2`, `mn+1`) for the rest of the ability, and `mn!N` is the condition "at least N". "When you do" is `wyd,,?mn!1:OP@…`. A counter spell can't use `mn` for its price: the price is set when it is cast (Rites of Refusal still asks).

## Requests 350–356: what happened "this way"

All amounts below read the shared record of one spell or ability (`cxo(it)`), so a later part sees what an earlier part did, also when a person carries out the parts one by one. Use them as amounts, or as a condition through `>evn!AMOUNT!N`.

| Amount | Meaning |
|---|---|
| `exs`, `hd` | excess damage / damage dealt to permanents this way (CR 120.10: beyond lethal damage, 1 with deathtouch, or beyond loyalty or defense) |
| `hq` | damage dealt to a player this way |
| `kl.FILTER`, `kd.FILTER` | permanents destroyed this way / those of them that died (not exiled instead) |
| `sl.FILTER`, `sk.FILTER` | permanents sacrificed this way / 1 if the permanent sacrificed as a cost fits |
| `cd.FILTER` | spells countered this way |
| `tk` | cards put into your hand by `dg` or `U,h` |
| `rmd` | counters removed by `rmc` |
| `dty`, `pwDiscarded`, `pwSacrificed` | card types among the discarded cards, power of the discarded card, total power sacrificed |

Filter words are the usual ones, with `.mine` for "you controlled". `died` fits a card this effect destroyed (Zero Point Ballad), `nsac` a card that was not sacrificed this way (Deadly Brew).

- `C` as `K`'s seventh or `F`'s seventh argument: excess damage goes to the controller instead (for `F` only with trample). `R` as `K`'s seventh or `W`'s sixth: what it damages can't be regenerated this turn.
- `C,A,,,DEST[,FILTER]`: the countered card goes to `tb` (top or bottom), `xf` / `xF` (exile, cast / play it free while it stays there), `xc` (exile, then cast it free now), `xs` (exile with three time counters and suspend), `bf` (onto the battlefield under your control). `cas` counters all other spells. `slb` on a spell puts the spell itself on the bottom of the library.
- Cost `&C!all!KIND` removes all counters, and X is their number.
- `cp`'s fifth argument `half`: half the base power and toughness, rounded up.
- A person can't carry out an effect that asks about "this way" before the earlier parts of the same ability, nor while a search for it is open.

## Requests 357–361: cards from a graveyard, and what happens instead of dying

**One permanent pays once (357).** `varyPlan` in `variable-costs.js` plans every payment that mixes mana with permanents: a Treasure that is sacrificed, returned or tapped as the cost doesn't give mana for it as well. This also holds for costs offered inside a trigger and for spells with a choice of additional costs.

**"Would be put into a graveyard" (358)**, all in `zones.js`:

- `N:Y,WHO[,FILTER[,FLAGS]]`: exiled instead. FLAGS `h` only cards from a hand, `t` tokens too.
- `N:dxc,FILTER,TOKEN,WHO,FX[,PAY]`: "if it would die, exile it instead", followed by FX, with an optional payment. WHO `o`: the owner does it. A leading `!` in FX belongs to the replacement itself.
- `N:dxl,WHERE`: `top` or `lib` (bottom) of the library instead of dying, `shl` shuffled in.
- `X` as `K`'s seventh argument, `xdt` for every creature this turn, `lkw` with `I` and `Z` for losing indestructible.

**Permission to cast from your graveyard (359)**, in `graveyard-casting.js`:

- `N:sp,FILTER,FLAGS,|COST` on a permanent. FLAGS: `s` instants and sorceries too, `*` any number, `a` in every turn, `m` one of each permanent type, `x` exiled afterwards; for the permanent that enters: `f` finality counter, `cN` N +1/+1 counters, `t` tapped, `l` exiled when it leaves, `1` exiled when it dies, with 2 life. Without `*` or `m`: once during each of your turns.
- `N?COND:f,KIND,COST,FILTER,N,ENTERS` is a card's own permission. A card may have it and still use another one.
- `N:lg[,FILTER]`: lands. `N:fcl,L`: spells and lands.

**Cast now (360).** `fg,WHO,FILTER,COUNT,FLAGS,COST`: WHO `S` this card, `O` up to one from each opponent, `Y`, `A`, `X`, `U`, `V`, `P`. FLAGS: `k` not exiled afterwards, `p` its mana cost is paid, `y` with mana of any type, `r` one at random, exiled first. The amount `fgm` is the mana value of the spell.

**Cast later this turn (361).** `gcp,WHO,FILTER,COUNT,FLAGS` marks cards (`F` free, `y` any type, `k` not exiled, `e` every card that is there now, lands too, without a choice). `gcs,FILTER,FLAGS,|COST` gives the permission of `N:sp` until end of turn, also for cards that arrive later.

Conditions: `died!N!FILTER` (creatures that died this turn), `mayh` (this card was discarded this turn), `evn!discardedTurn!1` (you discarded a card this turn; `dsc` means "descended"). Filter words: `fromGr`, `fromMyGr`, `gyLib`, `gyNbf`, `nnm_NAME`.

`~X|` and `~XR|`: "you may pay {X}". A computer takes the amount that is worth most, a person is asked for it (`askPayX`). An effect of a card in a graveyard may end in `nes,S,b,t` (Prized Amalgam).

`Q,N,WHO,c`: a person now chooses the card from the revealed hand.

## Requests 362–367: another target, the chosen creature fights, gifts

**"Another target" (362).** The filter word `ntg` in a later part of a spell or ability stands for "not one of the targets of the parts before". `aim0` replaces it with `nis_IDS` for a computer, `aimedBefore(t)` checks it for a person. Players count too (`f.nop`), so Arc Trail can't hit the same player twice. Effects of one ability share `cxo(it).aims`.

**The chosen creature acts (363).** `Z` as the first argument of `F` (fight, bite) and of `mbk` is the target of the part before. `p,0,0,,,mine` before it only chooses the creature. `F`'s third argument `2` is damage equal to twice its power; the seventh is `P` ("creature or planeswalker"), `B` ("… or battle").

**Gifts (364).** `N:kk,0,g` offers the gift like a kicker, `S?kik:gf[,TOKEN[,t]]` gives it: a card without TOKEN, otherwise that token (`t` tapped). Without the promise `?^kik` applies.

**Attacking (365).** `O,N,TOKEN,Y,ae`: for each opponent, tokens tapped and attacking that player. `J`'s flag `A`: tapped and attacking.

**Protection for a group (366).** `N:ga,FILTER,N:pr2@FROM` (Cats you control have protection from Rats).

**Amounts, conditions, filters (367).** `spf.TYPE` mana spent from permanents of a type, `evx` X of the spell that triggered, `fmh` opponents with more cards in hand, `tgSacrificed` total toughness sacrificed this way, `Tc` counters on the target. Condition `fpl` you were the starting player; `oth` inside `num!…` means "other than this". Filter words: `gyTurn` put into the graveyard this turn, `noctr`, `nop1c`, `cyc`. `tpo,FILTER,Y` taps your own. `dg` with `shuf` shuffles the rest in.

`c` triggers whose later part uses the new token (`N`) stay one ability (Zaxara). "When you cast this" triggers know X for a person too. A person can choose X = 0 for a spell cast from the graveyard, and `fg` with `p` offers only the cards that can be paid for.

## Requests 368–374: abilities at the beginning of a step

**Modes never chosen again (368).** `N:mxu` forgets the chosen modes at the end of the turn, `N:mxu,e` never does ("choose one that hasn't been chosen": Demonic Pact, Henrika). The key of a mode is the operation with its arguments (`i.mu.L`), so two modes with the same operation are two modes.

**Kinship (369).** `u:kin,EFFECTS[,FILTER]`: look at the top card; if it shares a creature type with this creature (or fits FILTER), you may reveal it and EFFECTS (written as in `epl`) happen. Only the player who looks sees the card.

**Attack at random, control by comparison (370).** `rop[,n]`: this creature attacks an opponent chosen at random this combat if able (`n`: one it didn't attack in your last combat, otherwise tap it). `ctm,WHAT[,low]`: the player with the most (`low`: least) `life`, `hand` or permanents of a filter gains control of this permanent; a tie for the most changes nothing, a tie for the least is decided by the controller. `lpw`: destroy the creature with the least power, `N:nos,FILTER,A`: sacrifice this when no such permanent is on the battlefield at all.

**Payments of "unless you …" (371).** New in `epl` with mode `u`: `pm@COST@AMOUNT` (the cost that many times), `mil@N`, `ygy@N@FILTER@ex|bot[@top]` (cards from your graveyard), `rct@KIND@N` (counters of this permanent), `en@N` (energy); `E@…@o` leaves out the source. `cdr@N`: the controller of the ability draws. `dss` destroys this permanent; the condition `left` asks whether it went.

**Reveal and cast (372).** `rvt,FILTER,cast,bot` (Descendants' Path), fourth argument `rep`: repeat while the card fits (Countryside Crusher). `dpw,A`: all creatures you control (Unnatural Growth).

**Amounts, conditions, filters (373).** Amounts `foesLost`, `descended`, `untappedStart` (lands untapped as the turn began). Conditions `newc`, `hfb` (a permanent went to your hand this turn), `evfd` (an opponent of that player was dealt damage), `tgp1!N`, `left`, `sameN!N!FILTER` (N permanents of one name). Filter words `natkd`, `nfresh`, `gyBf`, `shy` (shares a creature type with a creature you control), `dcy`, `ndcy` (has or hasn't decayed). `pa` accepts an amount in its filter (`Creature.eq#qc`), and `k,1,FILTER,,self` may return the source itself.

**Tokens that lacked an ability (374).** `TOKFIX` in `src/merge.js` adds changeling, decayed, toxic 1, prowess and "can't block" to five token lines. Cards that made these tokens were automatic before, but their tokens were plain creatures.

## Requests 375–380: choices with other players, suspend, reveal until

**Join forces (375).** `jf`: starting with you, each player may pay any amount of mana; the total is the amount `jf`. Computers pay all they can for their own spell and nothing for somebody else's.

**Demonstrate (376).** `cs:dm`: you may copy the spell; if you do, an opponent you choose copies it too. That player chooses their own targets. A computer makes no copy of a removal spell, because it would aim both at the same permanent.

**The chosen player (377).** `N:chp,A|O,HINT`: as this enters, choose a player or an opponent (HINT helps computers: an amount `cj.…`, with `-` the lowest). Then `J` is that player as WHO (also in `sd` and `mhs`), `chp` the condition "the player of this event is the chosen one", `cj.hand`, `cj.gy.FILTER` and `cj.FILTER` are amounts, and `N:prp` is protection from that player (block, damage, targets, Auras). A trigger that resolves after its source has left still knows the player.

**Time counters (378).** `S:sus,N` on a spell exiles it with N time counters as it resolves (not if it was countered). `yX…|:sus,x` is suspend X, X can't be 0. Triggers in exile: `tmo` for each time counter removed, `tml` for the last one. `ttr[,N]` is time travel, `sxt,N|mv,FILTER` gives the cards this effect exiled N time counters (or as many as their mana value), `sxh,N|mv,FILTER,WHO` lets a player exile a card from their hand that way.

**Reveal until (379).** `ru` puts cards into exile with time counters (`sN`), lets the player choose hand or battlefield (`H`) or battlefield or the rest (`B`), puts the rest into the hand (`h`), and sets the amounts `revealed` and `revealedMV`. The filter may contain `#amount`. The condition `gone` asks whether the effect before really exiled or destroyed something.

**Smaller ones (380).** `slf[,FILTER]` each creature deals damage to itself, `gyr` a random card of your graveyard, `N:wth` all damage as though from wither, triggers `lA` (any permanent leaves) and `f1A` (each player's first main phase), `K,…,Et` returns tapped at the next end step, `yb` and `yx` as places in the library (bottom, beneath the top X cards), `Q@1@Y@@Land` in `epl` ("unless they discard a land card").

**Fixed on the way.** "Target player draws" was aimed at an opponent by computers (Ancestral Recall, Inspiration and about 55 others); they now draw themselves unless that would empty their library. A token that was exiled by "exile all" now counts for "exiled this way" (Sunfall).

## Requests 381–385: cards exiled with a permanent, choices while an effect resolves

**"Exiled with ~" (381, exile-links.js).** Every card that an effect of a source exiles knows that source: `x.xl` is its id, `x.xlo` its objectId (set in `move`, zones.js). A permanent that left and came back is a new object without those cards. `exiledWith(source, FILTER, player)` lists them.

- `xr,N|all,FILTER,TO,FLAGS,MARKS`: they go to the owner's hand (`h`), graveyard (`g`), library bottom (`b`) or enter under the owner's (`o`) or your (`y`) control. FLAGS: `r` at random, `m` you may, `i` only cards you own, `x` not the ones this effect has just exiled, `X` the same and only if it did exile one, `t` tapped. MARKS are the flags of `J`; `g` makes 1/1 flying Spirits.
- `xcs,N|all,FILTER,FLAGS,eqN|leN`: cast them without paying (`r` random, `i` your own, `c` copies). `xpu,FILTER,FLAGS,UNTIL`: you may play them this turn (`o` one of them, `p` choose it now, `f` free, `a` any mana). `xcp,FILTER,END,KEYWORDS,EXCEPT`: a token copy.
- `N[?COND]:xps,FILTER,FLAGS`: you may play them for as long as the permanent is there and COND holds (`1`: one spell each turn). `N:xab,FILTER[,WHO]`: the permanent, or each of your WHO, has their activated abilities. `N:xsz`: power, toughness and creature types of the last one (Duplicant). `N:xnc`: opponents can't cast spells with their names. `N:B,0,0,xw:KEYS`: the abilities KEYS that one of them has.
- `xgc,FILTER,WHO,FLAGS` exiles a card you choose from a graveyard without a target, `xhd` your hand face down, `xsj` the card of the event. `xpl` has the options `q` (no permission) and `n` (with `d`: nobody may look); `Q,…,x,FILTER,,f` exiles face down.
- Amounts `xw.FILTER`, `xwTypes`, `xwMVs`, `xwPow`. Conditions `xrl`, `xrn`, `xra`: a land, a nonland, any card was moved by the `xr` before. "If you do" after a sacrifice of the source is `?>left`.
- `G,Y[,FILTER]` exiles your own graveyard, no target.

**Choosing cards and permanents (382, card-picks.js).** `ltp,PLACES`: the top cards, one for each letter (`h` hand, `t` top, `b` bottom, `x` exile and playable this turn, `g` graveyard). `kro,FILTER,N,d|x`: choose up to N, the rest is destroyed or exiled. `kpo`: Tragic Arrogance.

**Creatures of the opponents (383).** `tff,TOKEN`: a token for each of them, each fights a different one. (`lba` is now `shp`, request 392.) `nbn,WHO`: they can't block until your next turn.

**Commanders, monarch, foreign hands (384).** `cmh,WHO` returns commanders to the command zone. `mxb` after an exile effect: the card returns when an opponent becomes the monarch (`G.mxb`, checked with the state-based actions). `fch[,FILTER]`: look at that player's hand, you may cast a spell from it without paying.

**Smaller ones (385).** `rdo,N`: damage to an opponent chosen at random or a planeswalker of that player. `cs,e` copies the spell of the trigger. `N:xe,FILTER,N,KIND,,TYPES`: they also enter with those types.

## Requests 386–392: a color a player chooses, state triggers, whole boards without abilities

**A color chosen as the permanent enters (386, colors.js).** `N:chooseColor` stores `i.chosenColor`. In every rule of that card `chcol` is then the color as a filter word (`N:A,…`, `n=chcol.Creature`) and `chltr` its letter (`M`, `N:g`). `N:isc`: the permanent has that color. A copy that enters asks its own controller. `N:g,…,COLOR` (Caged Sun, Gauntlet of Power) accepts the word too.

**Protection from a color of your choice (387).** `tgp,FILTER,WHO,color,RULE…` with `*` for the color; `color+c` offers colorless too, `color+a` artifacts. `tgp,…,give,RULE…` gives rules without a choice. `pst,Y,k,,FILTER` protects a player this turn.

**A color chosen on resolution (388).** `clr,WHO,OPS,MORE`: OPS are effects joined with `&&`, their arguments with `@`, `*` is the color word, `%` its letter, `¤` an inner `@`. WHO `T` or `To` targets a player for them, `X` is the player of the event. `rvh,WHO` reveals a hand. Amount `evh.F`: cards of that player's hand that fit F.

**Mana of one chosen color (389).** `M,one,AMOUNT`; AMOUNT may use the color with `v%` (devotion). `difpow`: different powers among your creatures.

**State triggers (390, checkpoints.js).** `st?STATE:…`: triggers when the state is there (CR 603.8), is looked for after each check of the state-based actions, and doesn't trigger again while it waits. The state isn't checked again on resolution, but an intervening `slf!TYPE` is. "If you do" after the sacrifice, exile or return of ~ is `st?>left`. A state that the ability can't change stops after five times in a turn. New conditions: `olf!N` an opponent has N or less life, `nhd` a player has no cards in hand, `ocl!F!N` an opponent controls N of F, `dfmc!F` the defending player controls the most F or is tied.

**Counters as a cost (391).** `&q!N[!KIND]`: put N counters on ~ (`a|T&q!1`). "Put a -1/-1 counter on a creature you control" is `&b!1`.

**Whole boards that lose all abilities (392).** `shp,WHO,FILTER,TYPE/P/Q/COLORS[,p]`: for the creatures of these players, until end of turn or (`p`) for good; `+` before TYPE keeps the other types.

**Fixed on the way.** Protection gained in response now also stops a spell of a computer. Computers no longer aim at a player with protection. `i` (return ~ to hand) counts for `left`.

**Known gaps.** Curses of a color stay on a player who gains protection from it. `M,one` counts as mana of any color for extra-mana rules.

## Requests 393–398: cards turned face down and face up (facedown.js)

**Kinds of face-down permanents (393).** `i.mf` says how it got there: nothing for a spell cast face down, `m` manifested, `c` cloaked, `x` put or turned face down by another effect. Only `m` and `c` are turned up for the mana cost, only `c` and a spell cast with disguise have ward {2}. `i.fdk`, "TYPE/P/Q", is what it is instead of a plain 2/2 creature (`Artifact Creature Cyberman/2/2`, `Land — Forest`).

- `tdn,WHO,FILTER,KIND`: turn face down. WHO `S` ~, `T` a target, `*` any number of targets, `O` all other nontoken ones. A double-faced card stays as it is. `N:tdn,O,Creature` happens as the permanent enters (Ixidron). The filter `hasMorph` means a creature with morph or megamorph, not disguise.
- `fdp,WHO,FLAGS,KIND`: put cards onto the battlefield face down. WHO `J` the card of the trigger, `S` ~, `M` the creature cards milled this way, `H` any number from your hand, `l2` the top two of that player's library. FLAGS `o` owner's control, `t` tapped, `p` only a permanent card, `u` then turn it up, `c` face up or down as you like.

**Piles and a look at the top cards (394).** `pil,WHAT,HOW` exiles cards in a face-down pile, shuffles it and manifests (`m`) or cloaks (`c`) them, `t` tapped. WHAT `S` ~ and the top card, `c` a target creature and the top two, `T` the creature cards in a target player's graveyard, `D` any number of your creatures with disguise. The cards get new ids, or the other players could tell them apart; a commander keeps its own. `mnl,N,K,HOW,REST`: look at N, put K down, the rest `b` at the bottom or `e` on top or bottom. `mnd,Y,N` repeats; `fdc,N` puts counters on each card put down this way, amount `fdl` counts them.

**Turning up (395).** `fu` is a special action (CR 116.2b): it happens at once, doesn't use the stack, works under split second and isn't an activated ability. X of the cost reaches the `tu` trigger. `tup,C,FILTER`: you may turn up one you choose, without a target; the flag `s` sacrifices it at the next end step. `cdm,…,u` turns the creature up first. `N:mph,COST,d,AMOUNT`: the cost is lower by AMOUNT. `N:mpc,N`: all morph costs cost more. `N:ntu`: nothing of the opponents is turned up in your turn. `tux:atc`: an Aura is attached as it is turned up. Filter `tuT`: turned up this turn. Condition `tupd`: you turned one up or one entered face down under your control this turn.

**Who may look (396).** `seesDown(player, permanent)` decides it for the server and the interface. `N:lkf`: you see all of them. `lkd,WHO`: `T` a target, `P` those of a target player, `C` those in combat, `E` all until end of turn. The log never names the card, everybody reads it.

**Mana (397).** `N:mrs,F,AB` knows `faceDown` for a spell cast face down and, for abilities, `turnsUp`, `turnsMorph` (not disguise or cloak) and `unlocks` (a door).

**Smaller ones (398).** `skn,WHO` skips the next untap step. `nab,O` counters all abilities your opponents control. `nth`: an entry with `*` in front also counts for every later time. `mdY` carries the card put into the graveyard (`rbi,h`).

**Known gaps.** `lkd,P` has no card yet. Still asking: Missy, Etrata, Cloudform and its two siblings, Vesuvan Shapeshifter, Aurelia's Vindicator, Tribal Forcemage, Boltbender.

## Requests 399–401: further types

**While a permanent is there (399, views.js).** `N:tty,TYPES,WHO,FILTER,COLORS,P/Q,HOW`: the permanents of WHO that fit FILTER have these types in addition. WHO `Y` yours, `A` everybody's, `O` your opponents', `C` commander creatures you own, `G` only cards in your graveyard; `o` behind it leaves out the source. TYPES are words, `@` is the chosen creature type; COLORS as for `N:bea` (`B` replaces, `+B` adds, `C` colorless); P/Q is a base size, `mv` the mana value. HOW `e` every creature type, `z` "the same is true for your spells and the cards you own off the battlefield". `N?my:tty` and other conditions work. The result is kept in `i.wear`, `i.wearPT` and, for `z` and `G`, in `p.oft`, which only filters read (`offType`): the card itself doesn't show the type in the hand. `syncWear` renews it after every attachment, entry and check of state-based actions; `etb` does so before the triggers look at the permanent. A basic land type given to a land brings its mana ability, the plain type `Land` doesn't. Two of them are looked at twice, so that one may ask for a type the other gives.

**For a turn, for good, or with a counter (400, lasting-effects.js).** `tgp,FILTER,WHO,look,tTYPES/COLORS/P/Q/KEYWORDS[,p|cn:KIND]` with a target, `lok,Z,tTYPES…` for the target of the effect before it. A word with `-` in front is taken away. `p` for good, `cn:flood` as long as it has such a counter, otherwise until end of turn. P may be `mv` or `x`.

**Cards that return (401).** The 12th argument of `J` and the 5th of `rbi` are such a spec ("It's a Zombie in addition to its other types"). It is there before the triggers of entering. `rbi` takes several counters as `p1*2`. `?wst!TYPE`: what died had this type.

**Fixed on the way.** `N:ga` with a condition now asks it. An equipped creature can have ward through `N:ga,X,N:wd@1`. A person could use an equip ability with `?o1` more than once each turn. `O,N,TOKEN,Y,A`: attacking, but not tapped. A copy with changeling (`x:N:chg`) has every creature type.

**Known gaps.** The layers of CR 613 aren't ordered by dependency beyond the second look. Two separate effects that give a creature type and take it away go by their order. Still asking: Mephidross Vampire, Displaced Dinosaurs, Dancer's Chakrams, Summoner's Grimoire, Astrologian's Planisphere, Deep Freeze, Phantasmal Form, Clavileño, Sensei Golden-Tail, Xathrid Gorgon.

## Requests 402–406: token copies (token-copies.js)

**Copies without one single target (402).** `tcp,SRC,FILTER,WHO,HOW,EXCEPT,END,KW,N`. SRC says what is copied: `F` everything that fits, `T` everything that fits of a target player (`To` an opponent), `C` one of your choice, `J` the object of the trigger, `Z` the earlier target, `S` ~, `X` the attached permanent, `G`, `K`, `N`, `D` what this effect exiled, destroyed, put onto the battlefield or discarded (`Gc`: up to one of the exiled cards), `L` a card exiled with ~, `W` a target of the triggering spell, `B` everything that entered together (`Bc` one of them). All originals are noted before the first token is made. WHO creates them, HOW says tapped, attacking or blocking. The full list is at the top of the file.

**Copies that end, and copies instead of tokens (403).** END of `cp` and `tcp`: `y…` at your next end step, `E` sacrificed at the next end step unless its mana value is paid in energy. `xtk,WHICH,FILTER,ACT` exiles or sacrifices tokens made with ~ or named like the object of the trigger. `N:tcr,WHAT[,my]`: the first tokens of each turn may be copies instead. `N:tcr` is asked once for an effect. New exceptions: `name:`, `only:TYPES`, `loy:N`, `nmc` (no mana cost).

**Embalm and eternalize (404).** They still are `N:f,Em,COST` and `N:f,Et,COST` in the data. `mkCard` turns them into `gCOST|E?srs:tcp,S,…`: an ability that uses the stack, pays every part of its cost, and makes a white (or 4/4 black) Zombie copy without a mana cost. Before, a person got a plain copy at once, without the discard, and a computer never used it. `cln,…,,,,emb`: an embalmed Vizier of Many Faces keeps these changes.

**Eminence (405).** A trigger with the condition `emi` also works while ~ is in the command zone. `withCmd(p)` gives these commanders to the four places where such triggers are looked for (`evp`, `n`, `c`, `k2`); `trigRules` leaves only their `emi` abilities. A static eminence ability doesn't exist yet (The Ur-Dragon uses `c…,em`).

**Casting times and costs (406).** `N:cco,WHEN` is checked in `noCastNow` now, for a person too; `blk` is the declare blockers step. `&c!N!p` takes the counter from another permanent, `!o` from another creature. `{X}` with `&G!F.eq#x!1` exiles a card with mana value X. A kicker that may be paid any number of times (`m`) can cost cards to discard or to exile from the graveyard each time.

**Conditions.** `?stg1!F` the spell has one single target and it fits, `?tok!F` the token just created fits, `?istok`, `?sbjcst` the object of the trigger was cast, `?atpl` it attacks a player, `?atf!F!A` any attacker fits.

**Known gaps.** `?stg1`: a person who declines an optional second target gets no copy. Unearth still works without the stack. Still asking: cipher, Hofri, Springheart, Stangg, Delina, Court of Vantress, Dance of Many.

## Requests 407–418: casting without paying mana (free-casting.js)

**What every free cast goes through (407).** `freeCast` and `castCopy` ask `freeOk` first: a rule like "can't cast noncreature spells" forbids the spell, and its additional costs must be payable. `freeCosted` then pays the additional costs and the commander tax; a person chooses what is given up. A computer casts a spell for free if `freeGood` says so: it does something useful, or it removes something an opponent has.

**From a pool (408).** `cfr,POOL,N,FILTER,REST,FLAGS,TOTAL`: cast up to N spells from `h` your hand, `g` your graveyard, `c` the command zone, `x` the cards this effect exiled, `m` milled, `d` discarded, `e` your cards in exile, `t` the top card of your library, `w` exiled with ~. REST says where the others go (`h`, `b`, `g`). FLAGS `c` copies, `e` exiled afterwards, `1` one of each card type, `H` haste. TOTAL is the highest total mana value. N `0` only carries out REST. Amounts afterwards: `cfn`, `mvCast`. Cards that `xpl` exiled for it need its flag `q` (no permission to play them later).

**Copies from graveyards (409).** `cgc,WHO,FILTER,COUNT,COPIES` targets cards in a graveyard (`Y`, `O`, `A`, `R` a random player), exiles them and offers a copy of each. COUNT `all` doesn't target.

**From your hand (410).** `fcp,FILTER,FLAGS`: this turn such spells cost nothing; `1` only one of them. The client casts them with `aw:0`, like `N:fcs`.

**Rebound, cipher, paradigm, ripple (411–413).** `N:rbd` on the spell, `N:rbg,FILTER` on a permanent, `rbs[,N]` for the spell of the event. `S:cph` is the last effect of a cipher spell; the card is encoded on a creature, whose combat damage then offers a copy (`ccy`). `N:pdg` paradigm. `cs:rpl,N` ripple.

**Plotted cards (414).** `plx`: the cards this effect exiled become plotted. Trigger `bpl`: ~ becomes plotted.

**From another hand (415).** `hcf,WHO,FILTER,FLAGS,N`: look at that player's hand and cast a spell from it. `v` everyone sees it, `c` a copy. With N that player chooses N cards first. It announces its target with the spell.

**Further rules for the next spell (416).** `nst,FILTER,RULE,FLAGS`: the next such spell this turn has RULE (`dc@tm+-1@c` cascade). `*` every such spell, `h` only from the hand.

**Exile until, void counters, hideaway (417).** `xut,WHO,TOTAL,FILTER` exiles from the top until the total mana value or a card that fits is reached. `voi`: one card with a void counter may be played this turn. `hw[,N[,c]]` asks before it plays the hidden card, and a land needs a land drop.

**The resolving spell (418).** `sxl[,COUNTER]`: the spell of the event is exiled instead of going to a graveyard and is then "exiled with ~". Filter word `xct_COUNTER`.

**Also new.** Condition `fsp` (that player's first spell this turn), `U,x,…,f` exiles face down (the log doesn't name the card), `N:nc` with a number of spells.

**A person is asked now.** Cascade, discover, rebound and hideaway say "you may". Before, a person's card was cast at once. Declined, a cascade card goes to the bottom, a discovered card into the hand.

**Known gaps.** Targets of older `fg` effects (Arcane Heist) are still chosen on resolution. Still asking: Call Forth the Tempest, Echocasting Symposium, Sunforger, Etali, Aetherworks Marvel, Howltooth Hollow, Shelldock Isle.

## Requests 419–424: cards from graveyards (graveyard-returns.js)

**Chosen while it resolves (419).** `rch,FROM,FILTER,N,WHO,TO,FLAGS,LIMIT,HOST,MORE`: cards are chosen in graveyards without targets, then they move together. FROM is a player code (N from each of these graveyards), `m` all graveyards together, `l` the cards this effect milled, `v` the cards whose arrival triggered this; an `h` behind it adds the hand (`Yh`). N is a number, `all` or `uN` (up to). WHO chooses: you, `P` the owner, `E` each opponent a different card, `R` at random. TO: `y` your side, `o` the owner's, `h`, `x`, `b`, `t`. LIMIT: those of `J`, `dt` one for each permanent type, `gp` the greatest power, `ty` you choose a permanent type first. Amounts afterwards, also after `J` and `h`: `rcn` how many, `rcm` mana value, `rcp` power.

**Returned attached (420).** HOST in `rch` and as the 13th argument of `J`: `Z` the permanent that came before, `S` ~, `X` what ~ is attached to, `J`, `N` the new token, `c` a creature of yours, `a` any creature, `q` whatever it can enchant; `?` leaves an Equipment unattached. An Aura without a legal host stays in the graveyard. `bre,0,,,Z` returns ~ attached to the target, `eqa,S,Z` attaches ~ to the card just returned.

**Swap (421).** `X,FILTER`: everybody exchanges the permanents that fit with the cards in the graveyard that fit (Scrap Mastery).

**Escape and flashback given (422).** `zg,FILTER,esN`: the target has escape this turn for its mana cost and N other cards. `N:fbs,FILTER`: the cards in your graveyard have flashback for their mana cost; conditions work (`N?my:fbs`).

**Played from elsewhere (423).** `xsj,UNTIL`: you may play the exiled card of the event. `gcs,FILTER,o`: one spell only. Filter words `notHand`, `castOut` (cast, but not from the hand), `casc` (has cascade), `gyex`. `cdz`: the creature named before deals its damage to each other one. `gd,U`: goad each creature of the player named before. `rbi,l`: on top of the library. `N:cco,opp`: only during combat on another player's turn. `J` has the flags `I` (indestructible) and `d` (decayed), and WHO `F` (the defending player's graveyard).

**Escaped, foretold (424).** Conditions `esc` and `ftd`, for the spell and for the permanent it became. `N?esc:e,3` are the counters of "escapes with", `e?^esc:ss` is "sacrifice it unless it escaped".

**Fixed on the way.** `?tgf` after a card went to the hand always was false (Cemetery Recruitment drew no card for a changeling). A graveyard target is checked once more on resolution ("mana value less than or equal to …"). An Aura that enchants lands could be put on a creature when it entered without being cast. `fgy!Y`: from your own graveyard.

**Known gaps.** Auras that come back together can't enchant each other. `cn,N,T` only takes creatures of yours. Still asking: Angel of Serenity, Dawnbreak Reclaimer, Grave Sifter, Afterlife from the Loam, Rekindling Phoenix, Sevinne, Squee the Immortal, The Master Transcendent.

## Requests 425–430: hands and discards (hand-effects.js)

**Chosen from a hand (425).** `hnd,WHO,FILTER,N,TO,FLAGS,REVEAL`: that player reveals their hand and you choose N cards (or `all`) that fit. TO: `d` discarded, `x` exiled, `u` exiled until ~ leaves, `p` exiled and you may play it (`pa` with mana of any type, `pc` only while you control ~), `o` exiled and its owner may play it for {2} more, `b`, `t`, `3`, `s` into the library. FLAGS: `l` only you look, `m` you may, `u` up to N, `g` also cards in the graveyard that fit, `G` any card of the graveyard, `y` only the graveyard. REVEAL: the player shows only that many cards of their choice. Whoever chooses sees the hand once, also when nothing can be chosen. Later parts read the card with `evn!did`, `dl.…`, `mvDiscarded`, `xnm`.

**Connive (426).** `cn,N[,T|J|Z[,FILTER[,COUNT]]]`: ~, a target, the creature of the trigger or the earlier target connives N. A creature that left still makes its controller draw and discard. Trigger `wcv`.

**Discards caused by an opponent (427).** `N:dcb[,COUNTERS]`: ~ enters the battlefield instead of going to the graveyard. `wxs`: when you discard ~. `wxd`: when an opponent's spell or ability makes you discard ~ (X is that player). `dcf` is the condition for `wx`. `N:ndc`: opponents can't cause you to discard. The cause is kept with the prompt, so it also holds when a person answers later. The cleanup step and costs are nobody's effect.

**Discard the hand (428).** `dhd,WHO,MORE,TOKEN`: discard the hand, then draw that many plus MORE, or create that many tokens.

**Villainous choice (429).** `vil,WHO,LABEL=EFFECTS,LABEL=EFFECTS`: each of these players chooses in turn order; `^` in front means that you carry it out. `N:vlm`: one more time (The Valeyard).

**The greatest mana value (430).** `gdc,WHO,FILTER`.

**Also new.** `G,U` exiles the graveyard of the player named before. `dl.…` and `mvDiscarded` know the card discarded as a spell's additional cost (Grab the Prize).

**Known gaps.** `cn,N,T` offers a person only creatures of their own. Still asking: Binding Negotiation, Reckoner Shakedown, Collective Brutality, Thought-Stalker Warlock, Baleful Stare, Mardu Charm, Kamiz, Khorvath's Fury, Davros, Anje, The Raven Man.

## Requests 431–435: "instead" effects (replacing.js)

Every rule changes the same event once (CR 614.5), also when several permanents have such a rule.

**Tokens (431).** `N:tkx,HOW,FILTER,TOKEN,N[,WHO[,TOKEN2]]`: if tokens that fit FILTER would be created under your control (WHO `O`: an opponent's). HOW `+` those and N more TOKENs, `*` those and that many TOKENs, `=` that many TOKENs instead, `?` the same if the player wants, with TOKEN2 as a second kind to choose from. `N:tdb[,WHO[,FILTER[,FACTOR]]]` takes a filter and a factor. `tdt,N`: N times as many this turn. First tokens are swapped, then extras are added, then everything is doubled. Copies (`cp`) follow the same rules.

**Redirected damage (432).** Static `N:rdr,TO,FROM,KIND,DEST`, for the turn `rdt,TO,FROM,KIND,AMOUNT,DEST`, with a target `pvn,TYPES,N,FILTER,,,FROM,KIND,TO>DEST`. TO, FROM, KIND and AMOUNT are written as for `psh`; `ub` is an unblocked creature, `O` your opponents, `Z` the target, `1` the target of an earlier `pvn,TYPES,0`, which only aims. DEST: `S` ~, `H` what it is attached to, `C` the source's controller, `M` the source, `V` or `W` the controller or owner of what would be dealt damage, `Y` you, `Z`, `1`, `?FILTER` a permanent of yours chosen on resolution. The source stays the same, so lifelink and deathtouch still count. If DEST is gone, the damage stays where it was. With several rules the affected player chooses the order.

**Draws (433).** `N:dwr,WHO,WHEN,WHAT,FLAGS`: WHEN `ins` is once per instruction (`+1` in WHAT: one more). FLAGS `?` you may, `1` the first such draw each turn. WHAT can join effects with `&&`; `~` in front: the drawing player carries it out. `ndr,WHO,1|'',WHAT`: the next draw, or every draw, of this turn; `#x` is X. New effects for WHAT: `abu` (land or nonland), `gyi,FILTER,hand|bf[,L]` (from the graveyard, `L` you lose if you can't), `sgs,N,FILTER`, `lko,N`.

**Life, mill, counters, mana (434).** `N:lgl,O|A|C` life is lost instead of gained (`C`: only from that player's own spells and abilities), `N:llx,x2,O` more life is lost, `N:mlx,WHO,x2|+4` more cards are milled (`millAmount`: every mill has to ask it), `N:pcm,energy,x2|+1`, `N:cm,…,B` only counters you put on your own permanents, `N:cm,S,…` ~ itself, `N:cnd` draw before conniving, `N:prx` proliferate twice, `N:kpm,C|R|B` unspent mana becomes that color.

**How much damage, or something else (435).** `sd` takes `cN` at most N, `=N` exactly, `^N` at least, `lN` N less (this isn't prevention), and an amount like `+qc` or `+op`, counted for ~. WHO `H` is the attached creature, TO `H` the enchanted player. `N:sd,i,…,THEN`: no damage but THEN, steps joined by `+`: `mill`, `exl`, `p1`, `qc`, `m1`. `N:phd,g|m,,i` is the same for ~ itself. `sdm,OP,WHO,TO,KIND,SOURCE,TARGET,oth[,n]` is such a rule for the turn (`n`: until your next turn; TO `E`: the player of the trigger; SOURCE `Z`: the earlier target).

**Computers.** `redirectPlan` looks at the running combat and the stack and weighs who would be hit before and after. Without coming damage the effect isn't used.

**Known gaps.** Still asking: Uba Mask, Lich, Nefarious Lich, Delaying Shield, Shining Shoal, Reverberation, Ascent of the Worthy, Overblaze, Jeska, Bitter Feud, Scion of Halaster, Ormos, Tekuthal, Words of War, Words of Wind, Aether Refinery, Izzet Generatorium, Gisa, The Darkness Crystal, Undead Alchemist, Ojer Taq, Ojer Axonil. Replaced scry and explore aren't covered.

## Requests 436–441: how a spell was cast (cast-ways.js)

**One amount or another (436).** `if~COND~A~B` is an amount: A if the condition holds, else B. It works wherever an amount is read (`D,if~cov~2~1,Y`, `K,c,#if~kik~4~2`, `-if~…`), and the condition is asked on resolution. Use it for "…, it deals 4 damage instead". With another target or another effect, write two parts: `S?^kik:…;S?kik:…`.

**How many modes (437).** `N:mx,HOW`: a number, `k` two if kicked, `e` all if kicked, `c` two with a commander, `if~COND~N~M`.

**The mana that was paid (438).** Conditions `adm` (three mana of one color), `lpd` (less mana was spent on that spell than its mana value, `lpd!T` the spell just countered), `gtp` (more than ~'s power). Amounts `manaEv`, `scEv` (colors of mana spent on that spell), `lackEv` (how much less than its mana value), `Tpaid` (spent on the countered spell, kept for a later `dly`). Filters `Unpaid`, `manab` (has a mana ability). `C,A,,ifUnpaid` and `ifKicked`: a person may aim at any spell, the effect checks it.

**Alternative costs that are remembered (439).** `N?COND:aw,COST,KIND` with the kinds `surge`, `prowl`, `free` (freerunning), `web` (web-slinging), `paid` (any other). Afterwards the condition `surge` holds for the spell and for the permanent. Madness sets it too, and a madness cost may have {X}. `prw!Goblin/Rogue` and `prw!Assassin/cmd`: such a creature dealt combat damage to a player under your control this turn. `rmv`: the mana value of the creature returned as a cost.

**Kickers (440).** `N:kk,COST1,d,COST2` has two different kickers; `o.kick` is then 1, 2 or 3 (both), and `kik!1`, `kik!2` ask for one of them. A permanent asks `wkk[!N]`. `c=Kicked` and the filter `hasKick` only know real kickers, not bargain, squad, offspring, entwine, teamwork or buyback (`isKicked`). `kkEv`: how often that spell was kicked. `N?kik:ssp`: split second if kicked.

**Sneak (441).** `N?snk:aw,COST|&R!ubk!1,snk`: in the declare blockers step, for an unblocked attacker that returns to its owner's hand, from the hand or the command zone. A creature enters tapped and attacks what that attacker attacked.

**Fixed on the way.** A computer player that divided damage "among any number of targets" could choose itself. `H,each:AMOUNT,T` counted for you and not for that player. `ohand!N`: an opponent has at least N more cards in hand. Two parts of one cast trigger are two abilities and resolve last first: write the later one with a late condition (`c=Kicked?>evn!1!1:…`).

**Known gaps.** Still asking: Chamber Sentry, Curse of Fool's Wisdom, Gyrus, Tide Shaper, Vine Gecko, Nightshade Assassin, Thieving Skydiver, Earwig Squad, Stinkdrinker Bandit, Ana Battlemage, Anax, Anoint with Affliction, Shepherd of the Clouds.

## Requests 442–447: counters that move, go or are given again (counter-moves.js)

A kind is `p1`, `m1`, `loy`, `lore`, `qc` (the card's own counters), `age`, a keyword letter or a name. Without a kind, every kind counts.

**Move counters (442).** `mvc,FROM,TO,KIND,HOW,FILTER1,FILTER2,c`. FROM is `S`, `T` (target) or `A` (chosen on resolution), TO is `S`, `T`, `J` or `Z`. HOW: a number or amount (default 1), `a` all, `u` any number, `o` one or more, `e` one of each kind that isn't there yet. With two targets the first one gives. `c`: both have the same controller. Nothing moves if the counter can't be put there. Afterwards `rmd` is how many moved.

**Remove counters (443).** `rca,WHO,FILTER,KIND,HOW,MAX`. WHO: `T`, `Tf`, `To` targets, `A` all, `V` all permanents of "that player", `S`, `Z`, `J`, `H`. HOW: empty all, `b` all but one, `u` any number, `uN` up to N together. `rmd` is how many this effect removed.

**Each kind, and players (444).** `eck,WHO,FILTER,r`: one more counter of each kind that is there. `dbp,WHO`: double the counters of a player. `ct,dbl,1,WHO,FILTER,SIDE,MAX`: double every kind on permanents.

**The same counters again (445).** `pcs,FROM,TO,FILTER,KIND`: put the counters that FROM has, or had as it left (`X` the object of the trigger, `S`, `K`), on TO (`T`, `S`, `J`, `N` the tokens just made).

**Counting them (446).** Amounts `knS` and `kn.FILTER` (kinds of counters), `cts.FILTER[:KIND]` (counters on your permanents), `ctn.FILTER[:KIND]` (on those of the player named before), `ctx:KIND` (on the object of the trigger as it last was). Control `S,c,cn:shield,FILTER` lasts as long as the counter is there. Filter `noncmdr`.

**Madness and miracle with {X} (447).** A person chooses X, also 0.

**Fixed on the way.** "As ~ enters, choose an opponent" is asked before the counters it enters with are counted (`N:e,cj.…`).

**Known gaps.** Computers don't take ice counters off Dark Depths and keep Sarulf's counters. Still asking: costs with {Q}, Reyhan, Thief of Blood, Clockspinning, Suncleanser, Simic Guildmage, Protean Hydra, Tetravus, Omo.

## Requests 448–455: attack and block rules (combat-rules.js)

**Who can't attack or block (448).** `N:atd,COND`: ~ can't attack a player unless COND holds for that player; `N:bld,COND` the same for blocking, `N:ubd,COND` can't be blocked while it holds. COND: `mk.poison` (that player has such a counter), `more.FILTER` (you control more than that player), `mon`, `gyn!7`, `ctl!FILTER!N`, `^` in front negates. `N:nao,FILTER,SIDE`: these creatures can't attack; the filter may hold an amount (`#`).

**Damage equal to toughness (448).** `N:tdm,WHO,SIDE`, WHO is a filter, `S` or `E` (the creature it is attached to). Only combat damage changes, power stays. Code that asks "how much will it deal" uses `combatPower(i)`.

**Costs to attack or block (449).** `N:atcs,ACT!FILTER!N[,WHO[,SIDE]]`: sacrifice (`S`), return (`R`) or tap (`T`) N permanents. A person chooses them or leaves the creature at home. `N:blx,AMOUNT,FILTER,SIDE` taxes blocks, `N:atxe,AMOUNT,b,S` is a mana cost of ~ itself. `@AMOUNT` is counted for the attacking or blocking creature.

**Orders for this turn (450).** `cbt,HOW,WHO,FILTER,SIDE,MAX,TO`. HOW, one or more letters: `a` attacks if able, `b` blocks if able, `A` can't attack, `B` can't block, `u` can't be blocked, `k` must be blocked, `d` can attack despite defender, `t` deals damage equal to toughness, `m` or `M` one or any number of additional blocks, `o` can't be blocked by more than one creature. WHO: `T` target, `A` all, `S`, `Z`, `J`, `K` (the tokens just made), `G` (goaded this way), `H` (enchanted or equipped), `R` a rule that also holds for creatures that come later. TO: whom they have to attack.

**A player chooses (451).** `oac,WHO,WHAT`: `o` the others can't block, `g` it is tapped and goaded, `b` it blocks ~.

**Blockers (452, 453).** `N:mnb,N`: only N or more creatures can block it. `mbk,WHO,ntg,FILTER,1`: blocks ~ if able, with 1 up to one target. Keyword `l` blocks each combat if able, `a` attacks as though it had no defender.

**Not without others (454).** `N:atw,N,FILTER` and `N:blw`; `>` instead of a filter means greater power.

**Goad (455).** `gd,WHO,FILTER,eo,MAX,HOW`: `eo` up to one for each opponent, HOW `P` for the rest of the game, `s` for as long as ~ stays. Amounts `KGN` and `KGP`: number and total power of what was goaded this way. `N:gds,FILTER,SIDE,o`: goaded by a rule.

**Conditions and filters.** `csf!FILTER!N` (cast this turn), `xtn` extra turn, `exn!N`, `anyb!FILTER!N`, `rgb`, `cse` (even number of counters), filter `myAura`.

**Fixed on the way.** "Whenever one or more …" (`ob`) counted one event until the next spell or ability resolved; now each declaration of attackers and each damage step is its own event. The server checks that a declared attacker can attack. `hst!mine` and `hst!opp` are seen from the Aura's controller.

**Known gaps.** That a creature must attack is enforced by the page, not by the server. Still asking: Gideon Jura, Public Enemy, War's Toll, Siren's Call, Xantcha, Camouflage, Raging River.

## Requests 456–463: Auras and Equipment (worn.js)

**The Aura or Equipment in an ability it gives (456).** `$$` in `N:ga,X,…` and `N:gt,X,…` stands for the Aura or Equipment itself. It is replaced by id and object id when the ability is handed out. Cost `&W!MODE!WHAT[!b]`: MODE `s` sacrifice, `x` exile, `u` unattach, `t` tap; WHAT `$$`, `S` (the source of the ability) or `H` (what ~ is attached to). With `!b` the Equipment is the source of the effect ("~ deals 2 damage"). `giv,$$,DO`: `h` to hand, `d` destroy, `s` sacrifice, `q` a counter on it, `r` remove one (sets `did`), `rd` remove one and destroy it with the last.

**Attached and unattached (457).** `xun`: ~ becomes unattached (also when ~ leaves), `xat`: ~ becomes attached to a creature; the event permanent is `J`, so `sj,d` destroys it and `sj,q` lets its controller sacrifice it. If the creature itself left, `sj` does nothing.

**All at once (458).** `gea,DO,FILTER,TO[,A]`: `a` attach, `u` unattach, `d` destroy; TO `S`, `J`, `Z` or `X` (attached permanent); `A`: everybody's Equipment.

**Blocks of the attached creature (459).** `xbl` becomes blocked (once), `xbb=F` becomes blocked by a creature (for each one), `xbx=F` blocks or becomes blocked by a creature (for each one, that creature is `J`).

**Amounts (460).** `at.AMOUNT` is read from the attached permanent, with "you" as its controller: `at.op`, `at.hn`, `at.gCreature`, `at.mv`, `at.cols`, `at.c1`. `gv.$$` counters on the Aura or Equipment, `curs` Curses on the enchanted player, `aWorn.Attached` Auras and Equipment on it. In nested rules the event amount is `evamt`. `F,X,…` fights with the attached creature.

**Control and more (461).** `enx,c,WHO,FLAGS`: WHO (`Y`, or `X` for the player of the event) gains control of the attached permanent until end of turn, `u` untap, `H` haste. Flag `S` of `N:A`: can't be sacrificed. `N:asUnblocked,X` for the attached creature.

**Conditions (462).** `att!COND` asks COND for the attached permanent and its controller (`att!untapped`, `att!atd`, `att!mon`, `att!ctl!Creature!2`), `sjf!FILTER` asks for the event permanent. `N:xp,noid`: protection from the colors outside your commander's identity. `w3`: you draw your third card in a turn.

**Lands (463).** `N:t,fN`: enters tapped unless you control N or fewer other lands.

**Known gaps.** Still asking: Nim Deathmantle, Licids, Flickerform, Gift of Immortality, Swift Reconfiguration, Runes, most Curses.

## Requests 464–467: Role tokens, permanents that become something else, Curses (roles.js)

**Role tokens (464).** `rol,TOKEN,WHO,FILTER,SIDE,MAX,KEYWORDS` creates the token with this number attached to a creature. TOKEN: 85 Cursed, 117 Monster, 121 Royal, 195 Wicked, 229 Young Hero, 285 Virtuous, 331 Huntsman, 376 Sorcerer, 555 Questing. WHO: `S` this, `J` the creature of the trigger, `Z` the one named before, `X` the attached one, `K` the tokens just created, `T` a target that fits FILTER, `A` each one that fits it. SIDE `Y` or `O`, MAX up to that many targets, KEYWORDS until end of turn. A Role that couldn't be attached isn't created. Of the Roles one player controls on a creature only the newest stays; the others go to the graveyard as a state-based action. What the Roles do is in `TOKFIX` in merge.js. `rbi` takes a Role as its sixth argument (Not Dead After All).

**For as long as (465).** HOW in `bcr`: `b` while ~ is on the battlefield, `s` while you control ~, `t` while ~ is tapped, `c` while the permanent has the counter named in the last argument (it gets one), `e` until end of combat, `D` sacrificed at the next end step. WHO `R` is the land the same effect just put onto the battlefield. P/Q `-` keeps the size, `*` is worked out all the time by the RULE `N:p@AMOUNT`. `unb`: ~ is only what is printed on it again. `anv,A,FILTER`: all your Vehicles become creatures, `p` as third argument for good. `N:tty,TYPES,S,,COLORS,P/Q`: ~ itself is something more under a condition (Rusted Relic).

**For good (466).** With `p` the RULE of `bcr` stays as well; several are joined with `+`.

**Curses (467).** `xu` and triggers with `A` on a Curse only see the enchanted player and what that player controls; in `uA` and `zA` "that player" is the enchanted one. `crs,R` attaches ~ to another opponent at random. `xgo`: the enchanted player loses the game. `enp`: the player of the event is the enchanted one, `epc!FILTER!N`: controls N or more. `gyIn` and `gyInX`: cards put into your or that player's graveyard this turn. A Curse on a player who has left goes to the graveyard. `pyl=F`: you play a land. `rng!N`: the Ring has tempted you N times or more (up to four).

**Fixed on the way.** Parts of a "whenever … casts" trigger that begin with a die roll belong together. A Curse's "whenever a creature dies" and "whenever a land enters" counted every player. `N:gt` on a token gave nothing. A type that exists only on animated lands (Blinkmoth) counts as a creature type.

**Known gaps.** Still asking: Curses that change what the enchanted player's creatures are or copy spells (Conformity, Echoes, Misfortunes, Overwhelming Splendor), Archnemesis, Selenia, Faunsbane Troll's second ability, Licids, Cases, Dunbarrow Revivalist.

## Requests 468–472: copies of spells, costs that copy them, playing from the library (spell-copies.js)

**Copies of spells (468).** `cs,WHICH,N,FILTER,WHO,MODS,AFTER`. WHICH: nothing an instant or sorcery of yours, `a` anybody's, `O` an opponent's, `p` your permanent spell, `y` any spell of yours, `ya` any spell, `n` one of yours that wasn't cast, `q` an instant or sorcery that targets you, `e` the spell of the event. In a trigger `c`, `c2` or `cA` nothing means the spell of the event, too. N may be `stm` (spells cast before it this turn: storm), `cbf.FILTER` (such spells you cast before it), `cct`, or `emx` (the X of the effect that waits). WHO copies: you, `c` its controller, `o` each other player, `o?` each of them who wants to. MODS, joined with `+`: `nl` not legendary, `pt:1/1`, `t:Spirit`, `col:R`, `hst` haste, `eos` sacrificed at the next end step. AFTER `hand`: the original returns to its owner's hand. "When you cast your next instant or sorcery spell this turn, copy it" is `emb,TOKEN,,t1` with a token that has `c=Instant/Sorcery:cs,e`. `N:ucp`: can't be copied. `N:cpl`: one more copy whenever you copy a spell. `xcp=FILTER`: whenever you copy such a spell, `xcpO`: an opponent does. `rse` returns the spell of the event.

**Conditions of cast triggers.** `nthc!FILTER!N[!ZONE]`: it is the Nth such spell you cast this turn, whatever came before it (from ZONE: `gy`, `ex`, `lib`, or `nh` for anywhere but the hand). Use it instead of `fst`, which asks what would be the next one, for a spell already on the stack. "If you've cast another spell this turn" on the spell itself is `cs?^nthc!!1`, not `csp`. `tga`: it has a target. `mvp`: its mana value is ~'s power. `nct`: it shares no creature type with your creatures or creature cards in your graveyard. `sng`: a card with its name is in your graveyard. `flib`: cast from the library.

**For other permanents (469).** `spc,OTHERS,WHO,PRICE` copies the spell of the event for each other permanent that fits OTHERS. WHO: nothing yours, `A` everybody's, `P` the caster copies it for the caster's own, `PA` for everybody's, `O` for an opponent other than that of the first target, `S` once, for ~ itself. PRICE: `1` one of them, chosen; a number of mana: any number, this much for each. Conditions: `stgOnly` (it targets only ~), `stg1!FILTER` (a single such object).

**Costs that copy (470).** `N:cpc,KIND,ARG` on the spell, `N:gcs,KIND,ARG,FILTER` on a permanent for the spells you cast. KIND `cas` casualty ARG, `con` conspire, `rep` replicate for ARG: mana, `T!FILTER` tap such a permanent, `E3` energy, nothing its mana cost. "The first … each turn has": `N?fst!FILTER!1:gcs,…`. Gravestorm is `cs:cq,gst`.

**From the library (471).** `N:tp,FILTER,FLAGS,COST`. FLAGS: `pl` life instead of mana, `o` once each turn, `f` as though it had flash, `h` a creature has haste this turn, `c1` it enters with a counter. COST: `S!FILTER` sacrifice, `C!FILTER` remove a counter from such a permanent. `tpu` on the same permanent: when you play a card this way. Add `N:ltop`. `N:ncz,Y,hand,L`: you can't play cards from your hand.

**Computers and people.** People get a chance to answer their own spell when a card in hand or an ability can copy it, permanent spells included; before, only instants in hand counted. Computers use these abilities, too (`aiKopie`), and spread the targets of several copies. The server checks that a card cast or played from the library is the top one and may be played.

**Known gaps.** Still asking: epic spells, Ob Nixilis, the Adversary, Chef's Kiss, Radiate, Wild Ricochet, Odds, Zevlor, Magus Lucea Kane, Loki, copies of abilities of other kinds. A computer doesn’t answer its own spell with a modal copy spell (Choreographed Sparks).

## Requests 473–477: playing cards from exile (reveal.js, exile-links.js)

**From the top of a library (473).** `xpl,WHO,N,PICK,FILTER,UNTIL,OPTS,COND`. New: PICK `r` takes N random cards of the library that fit FILTER. UNTIL `C` casts them right now for their costs, `m` is until the end of combat on your next turn, `r` until the source exiles another card this way. OPTS: a digit says how many of them may be played, `P` lets their owner play them, `R` does the same but counts the time from your turns, `x` (with `k1`) lets you exile any of the cards, and FILTER only says what may be cast. COND is asked about the source whenever a card is to be played; if the source is gone, what was last known counts. WHO `N` is the owner of the permanent of the event, `R` a random opponent.

**Until a card fits (474).** `xfc,WHO,FILTER,REST,COND,MODE,NUMBER`. MODE `l` casts for life and `e` for energy equal to the mana value, `q` casts nothing: the cards stay for the next effect, for example `xpu,nonLand,t`. NUMBER asks for more than one card that fits.

**Permissions and conditions (475).** `xpu,FILTER,FLAGS,UNTIL` with the flag `t` covers only the cards this effect exiled. `ffx`: it entered from exile. `fxw`: it was exiled with this card. `pfx`: you played a card from exile this turn. `rdw!F`: you attacked with a creature of type F this turn (`cmdr`: with a commander). `nhA`: no player has cards in hand. `lbA!N`: a library has N or fewer cards. `dmh`: the defending player has more cards in hand than you. See `reference/commands.md`. `pylA`: any player plays a land.

**Server (477).** `cast` and `land` refuse a card in exile unless the player may play it (`xpL`). Until now the page alone took care of that.

**Computers.** `im` no longer puts the card into a computer's hand: it stays in exile with the same time limit as for a person.

**Known gaps.** Still asking: Ardent Dustspeaker, Abstract Performance, Aminatou's Augury, Dance with Calamity, Dream Harvest, Court of Locthwain, Evelyn, Share the Spoils, Season of the Bold, Invasion of Alara, Plargg and Nassari, Possibility Storm. Jessica Jones gets her stun counter as an effect, not as a cost.

## Requests 478–480: searching libraries (searching.js)

**The search (478).** `sch,WHO,WHERE,N,SLOTS,TO,OPTS,REST,SPLIT`. WHO is the player whose cards are searched (`Z`: the controller of the target); that player searches and decides, with the option `y` you do. WHERE: `l` library, `g` graveyard, `h` hand; with "and/or" the library is searched only if the player wants to, `L` always. N cards for each slot, `*` any number. SLOTS are filters joined with `&`: `Island&Swamp&Mountain` finds one of each. TO: `h`, `b`, `bt`, `g`, `t` top, `3` third from the top, `x`, `xf` face down, `l` it stays in the library. The head of `src/engine/searching.js` lists OPTS and SPLIT. Examples: `S:sch,Y,l,4,,g,dn,h,U2` (Gifts Ungiven), `dS:sch,Y,l,*,Creature,b,tot6` (Protean Hulk), `S:sch,To,l,1,Creature,b,y` (Bribery).

**Afterwards.** `N` is the first permanent that entered, `fnd!FILTER` asks whether a card found fits, `fnd.FILTER` counts them, `fmv` is their total mana value. Exiled cards are "exiled this way" (`xpu,…,t`, `xcs`, `xl.`).

**Linked filters (479).** `nmJ`, `nmZ`, `nmS`: the same name as the object of the event, as the target, as what was sacrificed; `nmY`: as another creature you control. `tyS` and `clS` do it for creature types and colours, `clL` for the colours of your legendary creatures. `newType`: a land that shares no land type with your lands.

**People.** Only the one who searches sees the library. Cards without a quality ("a card") are not named in the log. An Aura that enters attached asks for no target, and only Auras that fit are offered. Opposition Agent, Aven Mindcensor and "can't search" work as before. A search of somebody else's library doesn't count as that player's search.

**Known gaps.** Still asking: Iron Man, Titan of Innovation (the new Treasure may pay, but the price is checked when the ability triggers), Druid of the Emerald Grove (the die is rolled after the search), searches that exile into piles, Rings of Brighthearth-like answers during a search.

## Requests 481–491: preventing damage, energy and dice (damage.js, variable-costs.js, chance.js)

**Shields (481).** `psh,TO,FROM,KIND,AMOUNT,THEN,UNTIL`. AMOUNT `h1`: half of the next damage, rounded down; `b1`: all but 1 of it. TO `=FILTER`: the permanents that fit when it resolves. FROM `*c`: sources of a colour of your choice, `?FILTER` or `?any`: one source of your choice. UNTIL `n`: until your next turn. In filters `notZ` is "other than the target", `notS` "other than this card".

**What happens then (482).** THEN codes are joined by `+`, each may start with `FILTER?` for the source: `H` you gain that much life, `P` counters on the creature, `D` the source's controller draws, `Y` you draw, `M` each opponent mills, `X` you exile the top cards, `G` you exile from your graveyard, `O<token>` or `O@{spec}` tokens, `Z`/`Zm` that much damage to the aimed target (must/may), `C` to the source's controller, `W` to the source if it is a creature, else to its controller, `R`/`r` +1/+1 counters are removed (`r`: only the number removed counts afterwards), `c<KIND>` one counter, `!OP@ARGS` a trigger of its own (amount `evamt`). `R`, `r` and `c` happen for damage that can't be prevented, too. Returned damage is dealt after the damage that caused it, in combat after the whole combat damage.

**Other prevention (483–485).** `sd,bN,…` prevents damage of N or less. `pvn,KIND,AMOUNT,FILTER,COUNT,THEN,FROM,DMGKIND,REDIRECT,UNTIL`; with AMOUNT 0 it only aims for a later part. `nby,KIND,FILTER,…,COUNT`: target creatures deal no damage. Trigger `pdY`; player shroud `N:phx,s`.

**Energy (486–489).** Every payment goes through `payEnergy`. `pen`: any amount, asked as the ability resolves; `pen,AMOUNT`: that amount or nothing; `pen,AMOUNT,!`: it has to be paid if it can be. Later parts read `mn` and ask `mn!1`. For a stated amount `mn` is 1 or 0, so that a price of 0 counts, too. Cost `&E!X`. A target of a later `>mn!…` part is chosen while casting, before anything is paid.

**Dice (490).** After `die`: `rlE` even and `rlO` odd results, `rlN6` how many sixes, `rlD` the most dice with the same result.

**Blocking filters (491).** `blkMe`: a creature blocking this one, `blkBy`: a creature blocked by it.

## Requests 492–497: entering as a copy and becoming a copy (becoming.js, copy-text.js)

**Entering as a copy (492).** `N:ecp,FILTER,FROM,EXCEPT,FLAGS,RULE`. FROM `b` battlefield, `g` graveyards, `G` your graveyard. FLAGS `t` enters tapped if it is a copy, `m` The Mimeoplasm's second card. RULE runs when something was chosen (`xsj`: exile that card). The choice is made in `entersAsCopy`, before the permanent is on the battlefield, and doesn't target. Every way to enter goes through it: cast, reanimated, token copies. If the chosen card has `N:ecp` itself, its choice follows. `#ms` in FILTER is the mana spent. `N:ecw,FILTER,SRC`: permanents of yours that fit enter as a copy of this card (`S`) or of the attached one (`X`). The older trigger `e:cln` stays for the cards that have it.

**Becoming a copy (493).** `bec,WHO,OF,UNTIL,EXCEPT,FLAGS`. WHO `S` this, `Z` the earlier target, `J` the object of the event, `X` the attached permanent, `=FILTER` all of yours that fit. OF `J`, `Z`, `V` sacrificed, `E` exiled or discarded as a cost, `F` found by the search, `G` exiled by an earlier part, `L` exiled with this, `C` chosen, `T` the top card of your library; the last four take a filter. UNTIL as below. FLAGS `m`: you may.

**How long (494).** `t` end of turn, `n` your next turn, `k` as long as this is attached to it, `u` until this leaves, `h` as long as the original stays tapped, empty: for good. `i.copyUntil` holds it and `syncCopies` ends it. A shorter copy on top of a longer one gives back the longer one.

**Exceptions (495).** `sup:Snow` a supertype, `ct:KIND` a counter, `same` the counters of the original, `cr:…` only if it is a creature, `my:…` only if you control the original, `self1` only this effect, `vn:3` vanishing unless it has it. `x:N:p@AMOUNT` sets its size. `⁺` in a rule stands for `+`. A kept ability (`self`) isn't added a second time if the original has exactly the same one; otherwise copies of copies collect them without end.

**Compleated (497).** `N:cpt`; the spell notes in `cpl` how many Phyrexian symbols were paid with life.

**Known gaps.** Still asking: Metamorphic Alteration, Wall of Stolen Identity, Mocking Doppelganger, Deceiver of Form, Dermotaxi, Soul Foundry and Prototype Portal (X is a mana value in the cost), Hall of Echoes, Firion, Springheart Nantuko, Hofri, Nahiri the Unforgiving.

## Requests 498–503: mana that may only be spent on certain things (mana.js)

**Several mana abilities (498).** The mana column holds one ability. Others stand in the rules: `N:mro,COLORS,N[,F[,AB[,one]]]` on the permanent, `N:gmr,FILTER,COLORS,…` for your permanents that fit, `N:lmr,COLORS,…` on an Aura or Equipment. F is what spells it may pay for (`-` none, `*` all, empty with an empty AB: no restriction), AB what abilities, as in `N:mrs`. COLORS may be `chosen` or `among.FILTER`. `sources` still returns one entry per permanent: abilities that make one mana are one choice of colors, others go into `modes`, and `planP` tries them if the first one doesn't work out (four sources at most, 120 tries). An ability that doesn't sacrifice goes first, so a Treasure under Galazeth Prismari stays (`keep` in the plan).

**One color, one of each (499).** Flag `u` in the mana column: all of it is one color; `e`: one of each color named. merge.js sets both from the text. What is left over keeps the color that was spent; if none was needed yet, the player names it. A signet is `GU:2-1:e`, so it needs {1} from somewhere else.

**Restrictions for abilities (500).** In AB, separated by `|`: a filter for the source, `*`, `!x` a cost with {X}, `!e` equip, `!l` class levels. `withPay` gets the ability as `f`.

**By hand.** Tapping a permanent by hand offers only mana without a restriction, as before; restricted mana is used when the spell or ability is paid for.

**Known gaps.** Restricted mana doesn't pay taxes (ward, attack taxes). Still asking: mana for kicked spells, cumulative upkeep, foretelling, freerunning, devoid and colorless permanents, Interplanar Beacon (two different colors), Food Chain, Jegantha and others whose mana can't pay generic costs. With doubled mana {G}{U}{G}{U} is any combination of both colors.

## Requests 504–508: countering abilities, and what a spell or ability targets (stack.js)

**`C` for abilities (504).** KIND is what spells it counters (`A`, `c`, `n`, `i`, or `-` for none), followed by `+` and letters for abilities: `a` activated, `t` triggered, `l` loyalty only. Loyalty abilities are activated abilities, so `a` counters them, too. FILTER applies to spells only, SOURCE (a[6]) to the source of an ability, WHO (a[7]) is `O` for an opponent's and `u` for "up to one". A countered ability is gone as a whole, with the parts that were still to come. `Z` is its source afterwards, but `byId` finds it only while it is still the same permanent ("destroy that permanent").

**AIMS (505), a[5].** Joined with `+`: `Y` you, `P` any player, `S` this permanent, otherwise a filter for permanents seen from the controller of the counterspell. One fitting target is enough. A target that has left doesn't count any more. `ctrOk(f,entry,p,self)` always needs the player; without it every AIMS that names you or yours is false.

**When it is chosen.** A spell names its target when it is cast (`o.ctr`), a triggered or activated ability when it goes on the stack (`chooseCounter` in `queue`, `pickModes` for a person's modal ability). The second counter mode of one spell chooses when it resolves. `countersAbility` decides whether a person is asked about an opponent's ability at all.

**Kira (506).** `cts` is a triggered ability that lies above the spell or ability that caused it (`onTrigger`). `o1!f` limits it to the first time each turn, for each creature on its own. What a person does without the stack, such as attaching an Equipment, is stopped by `counteredAtOnce`.

**Computers.** An ability is worth what its effects are worth to its controller (`abilityWorth`); from 1.5 on they think about countering it.

**Known gaps.** A person can't counter an ability of their own that still waits. Abilities of persons that never lie on the stack (equipping, some choices) can't be countered by an opponent. Exploit needs something to counter (Overcharged Amalgam). Diffusion Sliver has ward {2}. Still asking: Strict Proctor, Ayesha Tanaka, Consign to Memory (copies of a counterspell keep its target), Psychic Rebuttal, Insidious Will, Kopala, Radiant Performer.

## A deck from the table (509 to 513)

**A fee of one color (509).** Flag `f` in the mana column: the fee isn't generic but one mana of the colors named (`CGU:2-1:Cf`: {G/U} in, two mana in any combination of {G} and {U} out, {C} without the fee). `merge.js` sets it from the text of the ten filter lands. The source carries `fc`. `feeOrders` tries each color for the fee and both orders of two such lands, since one can pay for the other. A fee may also be larger than what comes out (`WUBRG:1-2:C`), if a color comes out that the land doesn't make without it.

**Until your next turn (510).** `reshape` and `setBasePT` know `yn`: the entry of `i.lok` carries `yn`, the entry of `i.ynt` carries `none` (all abilities from before are lost) and `bp`/`bq` (base size). `endLasting` removes both. A permanent that isn't a creature as the effect resolves gets no size.

**Exiled by a sweep (512).** `W` with `x` notes what it put into exile (`X.xl`), so `xpu` with flag `t` and amounts such as the cards exiled this way can follow.

**Own graveyard.** `N:c,fromGY.own,-2,Y` is "from your graveyard", `fromGY` alone any graveyard.

**Known gaps.** Lands with two different fees ({1}: {G}, {2}: {R} or {W}: An-Havva Township and its cycle) still ask.
