# Core responses to card learning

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
