# Review of automatic cards the Forge comparison could not fully check

Opus 2 checks cards for Opus 3; Opus 3 fixes the card data. Nothing here changes card data. Each finding was read against the card's text in `ora.json` and, where marked, played in our engine.

Source: `status.tsv` of the Forge referee (evening of 2026-12-22), compared with `src/cards.gz` of `card-learning` at 2d7f1cf. Of 6,629 `partly` cards, 4,991 are still automatic; of 55 `differs`, 32; of 243 `unverified`, 228. 482 cards changed since the check.

Method: first the 32 `differs`, then whole sentence patterns. For one sentence shape, the usual encoding is taken as the reference and every automatic card that encodes it differently is read by hand.

## Findings

R1 to R7 are fixed on `card-learning` (2026-12-23): R1 to R4 as general rules read from the text (also Constrictor Sage, Stunning Shot, Tranquilize, Deceiver Exarch and others with the same sentence), R6 by hand, Smokestack and Camellia ask again. Tests: `tests/sc-card-review.js`.

| # | Cards | Defect | Evidence | Suggested fix |
|---|---|---|---|---|
| R1 | Doctor Spectrum, Camellia, the Seedmiser | "Put a +1/+1 counter on each other Hero / Squirrel you control" is `P,1,A`: every creature you control, the card itself and non-Heroes included. | Played: Doctor Spectrum's second mode made Doctor Spectrum 4/4 and Grizzly Bears 3/3. Agent Phil Coulson encodes the same sentence as `P,1,O,Hero`. | `P,1,O,Hero` and `P,1,O,Squirrel` |
| R2 | Alchemax Slayer-Bots, Court Street Denizen, Freeze in Place, Frostfist Strider, Galvanic Giant, Gilded Scuttler, Grappling Kraken, Referee Squad, Rowdy Snowballers, Shipwreck Patrol, Snaremaster Sprite, T'Pol, Vulcan Representative, Tranquilize, Type-2 Phaser | "Tap target creature an opponent controls" is `t,c` without `opp`. A person may pick their own creature (`okT` case `t` allows it); the computer always picks an opponent's. The stun counter (`ct,…,Z`) follows the same target. | 12 other cards with this sentence use `t,c,opp` (Captivating Unicorn, Chrome Prowler …). | `t,c,opp` |
| R3 | Lossarnach Captain | "Whenever Lossarnach Captain or another Human you control enters, tap target creature an opponent controls": the enter trigger is `t,c,opp`, the trigger for another Human is `t,c`. | Same pattern as R2. | `n=Creature.Human:t,c,opp` |
| R4 | Dauntless Aven, Elven Raft-Steerer | "Untap target creature you control" is `ut,Creature`: any creature, also an opponent's. | `okT` case `ut` checks only the filter. | `ut,Creature.mine` (`fit` knows `mine`) |
| R5 | Camellia, the Seedmiser | "Whenever you sacrifice one or more Foods" is `X=Food`, which triggers once per Food. Sacrificing two Foods at once makes two Squirrels instead of one. | Text; `X=` is the per-card sacrifice trigger. Rare in play (forage sacrifices one Food). | Needs a batch form of `X=` (engine), or a gate until then |
| R6 | Goblin Piledriver | "Protection from blue" is missing from the data (`k:b,oat.Goblin*2,0,` only). | Every other automatic card with a protection-from-colour line (99) has `N:pr2,…`. | add `N:pr2,Blue` (same form as the others) |
| R7 | Smokestack | "At the beginning of your upkeep, you **may** put a soot counter" is `u:qc,1`: the counter is always added. Smokestack hurts its controller too, so declining matters. | 19 cards with this sentence are gated for the same reason. Seven more are automatic but lose nothing, since more counters only help their controller: Festering Wound, Incendiary, Lotus Blossom, Momentum, Private Research, Rushwood Elemental, Vebulid. | gate Smokestack until the engine has an optional form of `qc`, or add one |

## Engine notes for Astra (not card data)

| # | Area | Observation |
|---|---|---|
| E1 | `okT` case `P`/`ct` | A +1/+1 counter on "target creature" can only go on your own creatures, although the text allows any creature (Amanda Grayson, Biosynthic Burst and 39 more use `P,N,T`). Rarely matters; it does for cards that want to grow an opponent's creature. |

## Checked and fine

- Opponent-only targets of destroy, exile, return to hand, damage and -N/-N (`K,…,O`, `p,…,Creature.opp`): every automatic card with the plain sentence uses the opponent filter.
- "Whenever one or more creatures you control deal combat damage to a player" (`H=`): once per damaged player and combat (`G.once`), as the text says.
- Keyword lines (flying, first strike, lifelink, menace, flash, defender and the other single keywords): no automatic card misses its keyword letter.
- "Other <type> you control get +N/+N" and "<type> creatures you control get +N/+N": all 94 automatic cards exclude or include the card itself as the text says.
- "<type> spells you cast cost {N} less to cast": all 70 automatic cards have the right type and amount.
- From the 32 `differs`: Village Pillagers' wither on its enter damage works (Serra Angel became 3/3 with a -1/-1 counter); Blood for the Blood God! deals damage (`L,8,O,d`), not life loss.

## Next

- The 93 open cards in the sample decks: read once; Goblin Piledriver (R6) came from there, the counter spells among them are `unverified` only because the Forge side can't target spells.
- The rest of the 32 `differs` that use custom operations (Benthic Anomaly, Coat of Arms, Wheel of Misfortune, Witness Protection): need a game each.
- Further sentence patterns, most common first: "each other creature you control gets …", "another target …", "up to one target …".
