# Review of automatic cards the Forge comparison could not fully check

Opus 2 checks cards for Opus 3; Opus 3 fixes the card data. Nothing here changes card data. Each finding was read against the card's text in `ora.json` and, where marked, played in our engine.

Source: `status.tsv` of the Forge referee (evening of 2026-12-22), compared with `src/cards.gz` of `card-learning` at 2d7f1cf. Of 6,629 `partly` cards, 4,991 are still automatic; of 55 `differs`, 32; of 243 `unverified`, 228. 482 cards changed since the check.

Method: first the 32 `differs`, then whole sentence patterns. For one sentence shape, the usual encoding is taken as the reference and every automatic card that encodes it differently is read by hand.

## Findings

R8 to R12 (2026-12-28) are open. R1 to R7 are fixed on `card-learning` (2026-12-23): R1 to R4 as general rules read from the text (also Constrictor Sage, Stunning Shot, Tranquilize, Deceiver Exarch and others with the same sentence), R6 by hand, Smokestack and Camellia ask again. Tests: `tests/sc-card-review.js`.

| # | Cards | Defect | Evidence | Suggested fix |
|---|---|---|---|---|
| R1 | Doctor Spectrum, Camellia, the Seedmiser | "Put a +1/+1 counter on each other Hero / Squirrel you control" is `P,1,A`: every creature you control, the card itself and non-Heroes included. | Played: Doctor Spectrum's second mode made Doctor Spectrum 4/4 and Grizzly Bears 3/3. Agent Phil Coulson encodes the same sentence as `P,1,O,Hero`. | `P,1,O,Hero` and `P,1,O,Squirrel` |
| R2 | Alchemax Slayer-Bots, Court Street Denizen, Freeze in Place, Frostfist Strider, Galvanic Giant, Gilded Scuttler, Grappling Kraken, Referee Squad, Rowdy Snowballers, Shipwreck Patrol, Snaremaster Sprite, T'Pol, Vulcan Representative, Tranquilize, Type-2 Phaser | "Tap target creature an opponent controls" is `t,c` without `opp`. A person may pick their own creature (`okT` case `t` allows it); the computer always picks an opponent's. The stun counter (`ct,…,Z`) follows the same target. | 12 other cards with this sentence use `t,c,opp` (Captivating Unicorn, Chrome Prowler …). | `t,c,opp` |
| R3 | Lossarnach Captain | "Whenever Lossarnach Captain or another Human you control enters, tap target creature an opponent controls": the enter trigger is `t,c,opp`, the trigger for another Human is `t,c`. | Same pattern as R2. | `n=Creature.Human:t,c,opp` |
| R4 | Dauntless Aven, Elven Raft-Steerer | "Untap target creature you control" is `ut,Creature`: any creature, also an opponent's. | `okT` case `ut` checks only the filter. | `ut,Creature.mine` (`fit` knows `mine`) |
| R5 | Camellia, the Seedmiser | "Whenever you sacrifice one or more Foods" is `X=Food`, which triggers once per Food. Sacrificing two Foods at once makes two Squirrels instead of one. | Text; `X=` is the per-card sacrifice trigger. Rare in play (forage sacrifices one Food). | Needs a batch form of `X=` (engine), or a gate until then |
| R6 | Goblin Piledriver | "Protection from blue" is missing from the data (`k:b,oat.Goblin*2,0,` only). | Every other automatic card with a protection-from-colour line (99) has `N:pr2,…`. | add `N:pr2,Blue` (same form as the others) |
| R7 | Smokestack | "At the beginning of your upkeep, you **may** put a soot counter" is `u:qc,1`: the counter is always added. Smokestack hurts its controller too, so declining matters. | 19 cards with this sentence are gated for the same reason. Seven more are automatic but lose nothing, since more counters only help their controller: Festering Wound, Incendiary, Lotus Blossom, Momentum, Private Research, Rushwood Elemental, Vebulid. | gate Smokestack until the engine has an optional form of `qc`, or add one |
| R8 | Countermand, Didn't Say Please, Psychic Strike, Thought Collapse | "Counter target spell. Its controller mills N cards" is `I,N,T`. The target is a spell, not a player, so nobody mills. | Played (2026-12-28, `card-learning` 32926d5): Countermand on an opponent's Opt, every library keeps its size. With `I,4,Z` the spell's controller mills 4. | `I,N,Z`, as Countersquall and Undermine already do for life loss (`L,N,Z`). |
| R9 | Dream Fracture | "Its controller draws a card" is `D,1,T`: the caster draws instead (caster +2, opponent +0). | Played: Dream Fracture on an opponent's Opt. With `D,1,Z` the opponent draws 1 and the caster 1. | `D,1,Z`. |
| R10 | Hostage Taker | "Exile another target creature or artifact" is `K,ca,x,1,,Creature/Artifact,,L`: a person may click Hostage Taker itself (`okT` case `K` in `ui-board.js` has no source check, the filter has no `oth`). The computer never does. | Read in `okT`; the cards with `oth` in the filter (169 automatic "another target" cards) are excluded there. | add `oth` to the filter (`Creature/Artifact.oth`, as Angel of Condemnation does). |
| R11 | Relentless Dead | "Return another target Zombie creature card **with mana value X**" is `J,1,Y,Creature.Zombie`: the mana value X is missing, so paying {0} returns any Zombie. | Text against data. | a mana-value filter on the paid X, or a `?` prompt if the engine can't compare with the paid X. |
| R12 | Gnarled Scarhide | Bestowed: "Enchanted creature gets +2/+1 and can't block" is `N:A,2,1,,`: the enchanted creature can still block. | Played: Grizzly Bears with Scarhide attached become 4/3 and can block; with Copper Carapace (`N:A,2,2,,;N:A,0,0,,b`) or Pillory of the Sleepless they can't. The other 28 automatic "can't block / can't attack" auras and equipment carry `a`/`b`. | `N:A,2,1,,b`. |

### Smaller points (2026-12-28)

- **Arcane Denial:** "Its controller *may* draw *up to two* cards" is `nu,D,2,Y,C`: the opponent always draws two. Rarely matters, since drawing is almost always wanted.
- **Witness Protection:** power, toughness, abilities, colors and creature type are right (Serra Angel becomes a 1/1 green-white Citizen without flying). The name stays "Serra Angel" instead of "Legitimate Businessperson", and a Legendary supertype is dropped although the card keeps it (only card types, creature types, colors and names change). Engine (`lza` in `syncAuras`), matters only for the legend rule and name references.
- **Benthic Anomaly:** the token is right (Serra Angel 4/4, Grizzly Bears 2/2 and Craw Wurm 6/4 give a colorless 12/10 Eldrazi copy of Craw Wurm), but a person is not asked which creature of each opponent counts and which one is copied: the engine picks. Engine (`ben`).
- **Wheel of Misfortune:** every person gets the caster's number (`n` of `apply1`); only computer seats choose their own. Online the other people never choose, and nothing is secret. The log names a person "du" (German) instead of the name. Engine (`wmf`, `extended-effects.js`).

## Engine notes for Astra (not card data)

| # | Area | Observation |
|---|---|---|
| E1 | `okT` case `P`/`ct` | A +1/+1 counter on "target creature" can only go on your own creatures, although the text allows any creature (Amanda Grayson, Biosynthic Burst and 39 more use `P,N,T`). Rarely matters; it does for cards that want to grow an opponent's creature. |
| E2 | state-based actions, `checkpoints.js:113` | An Aura or Equipment stays attached to a creature that has protection from it (CR 702.16c-d, 704.5m-n). Played: Firebreathing (red) attached to Paladin en-Vec (protection from black and red) stays on it after `attach`, which runs the state-based actions. Casting is safe because protection blocks the target; it matters when protection comes later, the classic case being Mother of Runes or Apostle's Blessing on a creature with Pacifism, which should fall off. The check there only looks for a missing host (Aura) or a host that is no longer a creature (Equipment); `protL`/`costHit` from `evaluation.js` and `damage.js` could be used for it. |

## Checked and fine

- **Block triggers (`AttackerBlocked`, `Blocks`, 2026-12-28):** every automatic "Whenever ~ becomes blocked" uses `bl` (once per combat, 42 cards), "becomes blocked by a … creature" `bb` (once per blocker, 14), "blocks" `bk`, "blocks or becomes blocked by …" `bk`+`bb`, and Auras' "enchanted creature attacks or blocks" `xk`/`xb`. The one outlier, Battle-Scarred Goblin ("becomes blocked, it deals 1 damage to each creature blocking it" as `bb=:sj,#1`), has the same result: 1 damage to each blocker.

- **Protection (`[CantTarget]`/`[CantAttach]`, 2026-12-28):** all 189 "protection from …" parts of automatic cards (colors, card types, creature types, multicolored, monocolored, mana value, "each color") have a matching `pr2`/`xp` entry. Played with Paladin en-Vec: a red spell and a red creature are blocked as sources (`prot`), a red creature can't block it, a green one can, damage from a protected source is prevented (`damage.js:6`). Engine gap for attached permanents: E2.

- **`[Continuous]` statics (2026-12-28):** "Equipped/Enchanted creature gets +N/+N and has …": 107 of 109 lines match power, toughness and every keyword exactly (the other two name a keyword outside the comparison). Also read: "each creature you control with a +1/+1 counter on it has …" (13, `p1c`), "attacking creatures you control get/have …" (`atkr`), the color Lieges and Paragons (`Color,1,1,,o`), "multicolored creatures you control …" (`multi`), "other tapped creatures you control have …", protection auras (`xp`), land auras (`isw`, no color means Swamp), "enchanted creature can't attack or block". Exception: R12. Played: Rancor 4/2, Boon Satyr 6/4 and Copper Carapace 4/4 on Grizzly Bears.

- **Largest open reasons of `status.tsv` (2026-12-28):** among automatic `partly` cards the most common are statics without a visible effect (1,595, of them `[Continuous]` 515, `[CantBlockBy]` 335, `[ReduceCost]` 184, `[CantTarget]`/`[CantAttach]` 133) and triggers that never happened (1,462, of them `SpellCast` 256, `ChangesZone` 251, `AttackerBlocked` 110). Checked so far:
  - **"Whenever you cast a … spell" (`SpellCast`):** all 218 automatic cards with this sentence have the right trigger side (you, an opponent, any player) and the right filter (color, card type, creature type, historic `hist`, multicolored `multi`, noncreature). Heroic ("a spell that targets ~") uses its own trigger.
  - **Evasion (`[CantBlockBy]`):** every "can't be blocked", "can't be blocked by …" and "can't be blocked except by …" line of the automatic cards matches its encoding (`0`, `N:ub,…`, keyword letters `x` toughness 3 or greater and `g` the monarch in `canBlock`), including "and/or" (Amrou Seekers `nonArtifact.nonWhite`, Elven Riders `nonWall.nofly`). A lone Flitterstep Eidolon is unblockable without the `0` letter.
  - **Enter triggers for other permanents:** 188 "you control" use `n=`, 35 "any" use `nA=`, "an opponent" uses `m=`; the 13 outliers say "under your/an opponent's control" after the noun and are right.
  - **Dies triggers for other creatures:** 36 `dY`, 21 `dA`, 15 `dO`, all matching; the others are "dealt damage by ~ this turn" (`dbd`) or name the controller after the noun.

- **"Up to one target …" (2026-12-28):** 215 automatic cards. A person always gets "Continue without target" while choosing a target (`ui-board.js`, target panel), and the computer leaves the target empty when there is none (`aim`, `tg=-1`). All 31 automatic instants and sorceries whose every target is an "up to" target can be cast on an empty table (CR 601.2c) and resolve without an error, as a person and as the computer; their other parts still happen.

- **"Each other creature you control gets …" and "other creatures you control get +N/+N until end of turn" (2026-12-28):** all 20 automatic cards leave out the right creature. Played: Phalanx Tactics (target 4/3, the other Bears 3/3) and Exhilarating Elocution (target two counters and no pump, the other 3/3): `o` leaves out the spell's target as well as the source.
- **"Another target …" (2026-12-28):** 169 automatic cards carry an other-marker; of the 20 without one, return-to-hand (`k,…,o`), Peacewalker Colossus (`anv`) and the fight cards leave the source out for a person; the computer chose itself in none of nine played cases. Exceptions: R10, R11. Brash Taunter and Atzocan Archer (`F,S`) let a person fight only an opponent's creature, a little narrower than the text.

- **Sample decks (2026-12-28):** all 97 automatic cards of the five sample decks that the Forge comparison did not pass were read against their text; findings R8, R9 and the smaller points above. Checked in the engine on the way: enter triggers for "another <type>" (`n=`) leave the card itself out; "~ or another <type> dies" (`dS` beside `dY=`) triggers once; abilities with the same cost resolve as one (Lathril, Yawgmoth, `stack.js` own effects); "another target creature" (`oth`) leaves the source out. Swan Song, Strix Serenade, An Offer You Can't Refuse, Countersquall and Undermine give their token or life loss to the spell's controller.
- **Coat of Arms:** played: four Goblins (one an opponent's) get +3/+3 each, a lone Elf nothing, a changeling shares a type with all of them.

- Opponent-only targets of destroy, exile, return to hand, damage and -N/-N (`K,…,O`, `p,…,Creature.opp`): every automatic card with the plain sentence uses the opponent filter.
- "Whenever one or more creatures you control deal combat damage to a player" (`H=`): once per damaged player and combat (`G.once`), as the text says.
- Keyword lines (flying, first strike, lifelink, menace, flash, defender and the other single keywords): no automatic card misses its keyword letter.
- "Other <type> you control get +N/+N" and "<type> creatures you control get +N/+N": all 94 automatic cards exclude or include the card itself as the text says.
- "<type> spells you cast cost {N} less to cast": all 70 automatic cards have the right type and amount.
- From the 32 `differs`: Village Pillagers' wither on its enter damage works (Serra Angel became 3/3 with a -1/-1 counter); Blood for the Blood God! deals damage (`L,8,O,d`), not life loss.

## Next

- The three sentence patterns of the first list are done. Next candidates: `BecomesTarget` (81), `Phase` (68) and `DamageDone`/`DamageDoneOnce` (121) triggers, `TurnFaceUp` (55).
