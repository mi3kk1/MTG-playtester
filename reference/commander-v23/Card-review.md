# Review of automatic cards the Forge comparison could not fully check

Opus 2 checks cards for Opus 3; Opus 3 fixes the card data. Nothing here changes card data. Each finding was read against the card's text in `ora.json` and, where marked, played in our engine.

Source: `status.tsv` of the Forge referee (evening of 2026-12-22), compared with `src/cards.gz` of `card-learning` at 2d7f1cf. Of 6,629 `partly` cards, 4,991 are still automatic; of 55 `differs`, 32; of 243 `unverified`, 228. 482 cards changed since the check.

Method: first the 32 `differs`, then whole sentence patterns. For one sentence shape, the usual encoding is taken as the reference and every automatic card that encodes it differently is read by hand.

## Findings

R8 to R15 were found on 2026-12-28. On main at version 24.20, R8, R9, R10 and R12 are fixed; **Status 2026-12-29 (`main` 24.30):** R1 to R57 except R11 and E1 to E11 are fixed on `main` (R13 to R56 in engine package 7, version 24.22; E1 to E8, E11, R42 and R57 in 24.21; E8's side and R54's `N:hxf` since then). Rechecked in the data of all items and replayed: E11 (Threads of Disloyalty now takes the mana value 2 creature, Betrayal goes on an opponent's creature), R56 (Pale Recluse finds a Plains), R54 / E10 (Thrun survives Murder), R52 (Demotion has `bx`), R53, R55. **Open: R11** (Relentless Dead still returns any Zombie without paying X: `dS~^T|:J,1,Y,Creature.Zombie`), **R11** (state on `main` 24.85; R82 is fixed there; R58 to R81 and E12 to E15 are fixed there). The older note follows: On 2026-12-28 the card data of every open R item was compared with `main` (`d7f4cbf`): none has changed, so they all still apply. From E10 on, engine behaviour is checked with `main`'s engine; E7 and R52 were replayed there and still apply. R1 to R7 are fixed on `card-learning` (2026-12-23): R1 to R4 as general rules read from the text (also Constrictor Sage, Stunning Shot, Tranquilize, Deceiver Exarch and others with the same sentence), R6 by hand, Smokestack and Camellia ask again. Tests: `tests/sc-card-review.js`.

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
| R13 | Bred for the Hunt, Oona's Blackguard, Spawning Kraken | "Whenever **a** creature you control … deals combat damage to a player" is `H=…`, which fires once per player and combat (`combat.js`, key `source:player` in `G.once`). Two qualifying creatures hitting the same player give one card / one discard / one 9/9 instead of two. The other 21 automatic `H=` cards say "one or more" and are right. | `Hc=` (once per creature), as Larceny and Stensia Masquerade use. |
| R14 | Demotion, Desert's Hold, Gelid Shackles, Krasis Incubation, Lawmage's Binding, Prison Sentence, Prison Term, Trapped in the Tower | "… and its activated abilities can't be activated" is missing: the Aura's `N:A` has `ab` or `b` without `x`. | Played: Prodigal Sorcerer under Arrest (`N:A,0,0,,abx`) can't activate; under Demotion it can. | Add `x` to the flags: `N:A,0,0,,abx` (Demotion and Gelid Shackles `bx`). |
| R15 | Furor of the Bitten, Guise of Fire, Impending Doom, Mogis's Warhound (bestowed), Tormentor's Trident, Uncontrollable Anger | "Enchanted/Equipped creature gets +N/+N and attacks each combat if able" has only the bonus: the creature doesn't have to attack. | Played: Grizzly Bears with Impending Doom are 5/5 without `A`; with Bloodshed Fever (`N:A,0,0,A,`) they have it. Lust for War and Infectious Bloodlust are right. | Add `A` to the keywords: `N:A,3,3,A,` and so on. |
| R16 | Murmuring Bosk | Mana field `WBG:1:d`: the pain flag `d` costs 1 life for every colored mana (`mana.js:163`, only `{C}` is free), so `{G}` hurts too; the card's `{T}: Add {G}` is free and only `{W}`/`{B}` deal damage. The other ten lands with `d` are right (`{C}` first, or one color that always hurts like Barbarian Ring). | Read from the data and the engine, not played. | The mana field can't say "G free, W/B painful"; either a new flag for the free color or a `?` until the engine has one. |
| R17 | Shadowmage Infiltrator, Jhessian Zombies, Wort, Boggart Auntie, Dross Golem | Fear is stored as intimidate (`i`). For a mono-black creature both mean "only artifact and/or black creatures can block it", but intimidate uses the attacker's own colors. | Played with `canBlock`: Merfolk Looter (blue) can block Shadowmage Infiltrator, Goblin Piker (red) can block Wort, Vampire Nighthawk (black) can't block Dross Golem. The 14 mono-black fear cards behave right. | A fear letter in `canBlock` (artifact or black blocker), or a `?` on these four. |
| R18 | Argothian Enchantress, Blastoderm, Calciderm, Calcite Snapper, Citanul Centaurs, Diplomatic Immunity, Neurok Commando, Scythe Tiger and one more | Shroud is stored as hexproof (`X`): the controller's own spells and abilities may target it, which shroud forbids. Minor: it only helps the controller (and Scythe Tiger, which sacrifices itself unless you sacrifice a land, is unaffected). | From the data. | A shroud letter checked in the target filters, or accept the approximation. |
| R19 | Illusions of Grandeur, Phyrexian Bloodstock, Nevermaker | "When ~ leaves the battlefield, …" is there twice: once from the database as a dies trigger (`dS`) and once from the text reader as a leaves trigger (`lv`); `merge.js` doesn't see them as the same. Dying fires both. | Played (current main): sacrificing Illusions of Grandeur takes 40 life instead of 20 (the `dS` copy even says `X`). Bloodstock fires two destroy triggers. Nevermaker (`dS:K,caep,s,…;lv:K,caep,t,…`) has the same double. These are the only three automatic cards with both keys while the text has no "dies". | Drop the `dS` copy (keep `lv`), and let `merge.js` treat `dS` and `lv` with the same effect as duplicates. |
| R20 | Kotori, Pilot Prodigy, Creeperhulk | "Target (artifact) creature **you control** gains/has …" has no `mine` in the target filter: Kotori's combat trigger `p,0,0,LV,,Artifact.Creature`, Creeperhulk's `bpt,5,5,T` (the trample part follows it with `Z`). A person may pick an opponent's creature. The other 93 automatic "target creature you control" pumps have `mine`. | From the data. | `Artifact.Creature.mine` for Kotori; a `mine` filter on Creeperhulk's `bpt`. |
| R21 | Stronghold Biologist, Trap Essence | `C,s` (from `raw.txt`): `ctrOk` reads `s` as "noncreature, nonland spell" (`stack.js`). Stronghold Biologist and Trap Essence ("counter target **creature** spell") counter the opposite. The other cards with `C,s` ask (Hope-Ender Coatl too, which I listed here first). | Checked with `ctrOk`: all three accept Lightning Bolt and refuse Grizzly Bears; Essence Scatter (`C,c`) does it the right way round. The other 182 automatic counter spells have the right type. | `C,c,` for the first two in `rules.js`; `C,A,1` with an opponent restriction for the Coatl. `raw.txt` may use `s` for "spell" elsewhere, which is worth a look in the converter. |
| R22 | Badlands Revival | "Return up to one target **permanent** card from your graveyard to your hand" is `h,1,,h`: the empty filter lets an instant or sorcery come back too. The other 197 automatic graveyard returns have the right type (`perm`, `hist`, `multi`, colors, "nonlegendary"). | From the data. | `h,1,perm,h`. |
| R23 | Compass Gnome, Scampering Surveyor, District Guide | "Search your library for a basic land card **or a Cave / Gate** card" only finds basic lands (`U,t,1,Basic`, `R,1,b`, `R,1,h`). Narrower than the card, never wrong in the player's favor. The other 130 automatic library searches match. | From the data. | A filter `Land.Basic/Cave` and `Land.Basic/Gate`. |
| R24 | Letter of Acceptance, Orzhov Locket | The draw ability "{N}, {T}, Sacrifice ~: Draw …" is stored without the tap (`a2|s`, `a(WB)(WB)(WB)(WB)|s`). Both are mana rocks, so they can be tapped for mana and still be sacrificed to draw in the same turn. The other 1,517 automatic abilities with {T} in their cost have `T`. | From the data. | `a2|Ts` and `a(WB)(WB)(WB)(WB)|Ts`. |
| R25 | about 30 automatic Auras with a narrower "Enchant …": "creature you control" (18, e.g. the Cartouches, Aspect of Lamprey), "land you control" (Hot Springs, Mystic Might), "basic land you control" (Ossification), "Forest" (Utopia Sprawl), "creature an opponent controls" (Betrayal), "creature you don't control" (Captured by the Consulate), "creature without flying" (Roots, Trapped in the Tower), "power 3 or less" (Runner's Bane), "mana value 2 or less" (Threads of Disloyalty), "creature with another Aura attached" (Daybreak Coronet) | `N:K` only stores `+`, `-`, `l` or `L`, and the host check for a person (`case'at'` in `ui-board.js`) allows every creature or land that isn't hexproof. A person can put a Cartouche on an opponent's creature, Betrayal on their own, or Roots on a flyer. Computer players pick sensible hosts. Wider types are narrower in the other direction: "creature or Vehicle/Spacecraft" and "creature, land, or planeswalker" (Imprisoned in the Moon) only allow creatures. | Read the code and the data. | For Astra: let the aura host filter take a side and a filter (`a[1]` exists for some, e.g. `pir`, `leg`); then Opus 3 fills it in. |
| R26 | 15 automatic cards with "deals N damage to target **opponent** (or planeswalker)": Burning Fields, Cinder Hellion, Frilled Deathspitter, Inferno Jet, Kiss of Death, Razortip Whip, Scuttling Doom Engine, Searing Flesh, Sorcerer of the Fang, Stolen Grain, Sun-Crowned Hunters, Syndicate … and Jeska and Kamahl | Stored as `K,fp,#N,…` like "target player or planeswalker", without an opponent mark; no `K` with `f` anywhere has one, and `foeOnly` in the interface only knows `D` and `H`. A person may aim them at themselves. Minor: it only hurts the player who chooses it, and computer players aim at opponents. | Read the code and the data. | Astra: an opponent mark for `K` with `f` (e.g. `a[5]='O'`, which `case'K'` already reads for permanents) in `foeOnly`; then Opus 3 sets it. |
| R27 | about 210 automatic cards with "target opponent" (not "target player"): 81 life loss (`L,…,T`, e.g. Alms of the Vein), 50 sacrifice or edict (`Q`), 13 exile, 9 draw/discard, 4 mill, 3 Hunted creatures (`O,3,400,T`), Armistice (`H,3,T`), Borrowing 100,000 Arrows (`D,tn…,T,Y`) and more | The data stores "target opponent" as `T`, the same as "target player", and the player buttons for a person (`ui-board.js`, `q.i===HU?!foeOnly(M.f)`) (and the server's `tp` command in `ui-commands.js`, which checks the same `foeOnly`) offer the person themselves unless `foeOnly` is true, which it is only for `D,…,both` (Farsight Adept, Flumph) and `H,…,O`. Some of these help the person who aims them at themselves: Hunted Dragon/Lammasu/Troll give the tokens to them, Armistice gives them the life, Borrowing 100,000 Arrows counts their own tapped creatures. R26 is the damage case of the same gap. Computer players aim at opponents. | Read the code and the data, not played in the browser. | Astra: a "target opponent" kind for player targets (for example `TO`, or `T` with an opponent mark), honoured by `foeOnly` and by the server's command check; then Opus 3 converts the cards whose text says "target opponent". |
| R28 | Ulamog's Dreadsire | "Ward—Sacrifice a permanent with mana value 1 or greater" is `N:wd,|&S!perm!1`: the mana value limit is missing, so the ward can be paid with a land or a token. The other 55 automatic ward costs match. Minor. | From the data. | A filter `perm.gt0` (or whatever the cost filter for "mana value 1 or greater" is). |
| R29 | Ajani, Mentor of Heroes | Its two different "[+1]" abilities share the key `L+1` (`L+1:P,3,T;L+1:dg,4,1,…`). Activating an ability collects every effect with the same key (`ui-commands.js`, `filter(f => f.tr === a.tr)`), so either +1 both puts the counters and digs four cards. Saheeli, the Gifted, The Royal Scions and Sarkhan, Fireblood keep their second +1 apart with `L+1b`. No other automatic card has two non-mana abilities with the same cost under one key. | Read the code and the data, not played. | `L+1b:` for the second +1. (The first +1 also puts all three counters on one creature instead of distributing them, which is close enough to flag only.) |
| R30 | Mechanozoa, Invasion of Kamigawa, Waylaying Pirates | Same as R2: "tap target artifact or creature **an opponent controls**" is `t,ac` without an opponent filter, so a person may tap (and, for Mechanozoa, stun) their own. | From the data. | An opponent filter on `t`, as for the R2 fix. |
| R31 | Mana Vault, Overbeing of Myth, Avaricious Dragon, Grafted Skullcap, Dictate of Kruphix, Font of Mythos and the other "at the beginning of (your / each player's) draw step" cards (12) | Draw-step triggers are stored as upkeep triggers (`u`, `uA`); there is no draw-step key. Usually the same result one step earlier. It matters for Mana Vault: its upkeep untap (`u~4|:us`) and its "tapped at your draw step" damage (`u?^ut:L,1,Y`) now trigger in the same step, so the damage can resolve before the untap; and cards drawn at upkeep can be discarded to upkeep costs. Minor. | From the data. | Astra: a draw-step trigger key, if more such cards come up. |
| R32 | Inti, Seneschal of the Sun, Haste Magic | "You may play that card **until your next end step**" is stored as `im,1` (this turn only). Same thing on your own turn, but when Inti's discard trigger or the instant Haste Magic happens on an opponent's turn, the card should stay playable through your next turn (like `im,1,,n`). The other 74 automatic impulse draws have the right duration ("this turn" or `n` for "until the end of your next turn"). Minor. | From the data. | `n`, or a separate "until your next end step" duration if the engine gets one. |
| R33 | — | Withdrawn: the seven Prepared cards I listed (Emeritus of Conflict and others) already ask, column 10 marks them unfinished. My filter read the last column instead of column 10. |
| R34 | Prison Realm | "Exile target creature or planeswalker an opponent controls **until Prison Realm leaves the battlefield**" is stored as `K,cp,x,1,,Creature/Planeswalker,O` without the return flag `U`. Played: the Bears stay in exile after Prison Realm is destroyed; with Banishing Light and Ossification they come back. The other 62 automatic "until ~ leaves" cards have `U`, or `L` with `rx` (Ossification, Hostage Taker). | Played. | `K,cp,x,1,,Creature/Planeswalker,O,U` |
| R35 | Murmuring Bosk | Mana `WBG:1:d`: the pain flag `d` charges 1 damage for every colored mana (`mana.js`, only `{C}` is free), but Bosk is a Forest whose `{G}` is free; only `{W}` or `{B}` should hurt. Minor. | Read the code. | Split the free `{G}` from the painful `{W}{B}`, or let the engine skip the damage for colors given by the land's basic types. |
| R36 | Knight of the Reliquary | "Search your library for a land card, put it onto the battlefield, then shuffle" is stored as `R,1,b,Land` without `u`, so the land enters tapped (`R,…,b` is tapped by default, as for Rampant Growth). The other 193 automatic land searches onto the battlefield have the right tapped state. | From the data. | `R,1,b,Land,u` |
| R37 | The Falcon, Airship Restored | The combat damage trigger "return target creature card from your graveyard to the battlefield" is stored as `J,1,Y,Creature,t`, so the creature comes back tapped; only the Falcon's own graveyard ability says "tapped". The other 153 automatic "return target … from your graveyard to the battlefield (tapped)" effects have the right state. Minor. | From the data. | `J,1,Y,Creature` |
| R38 | Soothsaying | The first ability "{3}{U}{U}: Shuffle your library." is missing; the data only has `aX|:w,x,o` for "{X}: Look at the top X cards …", yet the card counts as automatic. Minor (it matters with the look ability, e.g. to get rid of known bad top cards). | From the data. | Add `a3UU|:shf` (or whatever op shuffles the own library), or give the card a `?` part. |
| R39 | Bog Witch, Overeager Apprentice, Satyr Hedonist, Verdant Eidolon, Vessel of Volatility, Cormela, Glamour Thief | The mana column only knows a generic cost (`1-1` = pay {1}, get 1, as on Prophetic Prism). Mana abilities with a colored or discard cost are stored as the net gain without the cost: Bog Witch `B:2:` ("{B}, {T}, Discard a card: Add {B}{B}{B}"), Overeager Apprentice `B:3:s` (discard missing), Satyr Hedonist `R:2:s` ("{R}, Sacrifice: Add {R}{R}{R}"), Verdant Eidolon `WUBRG:2:s`, Vessel of Volatility `R:2:s` ("{1}{R}, Sacrifice: Add {R}{R}{R}{R}"), Cormela `UBR:2:` ("{1}, {T}: Add {U}{B}{R}"). Played: with an empty hand and no other mana, Bog Witch gives 2, Overeager Apprentice 3, Satyr Hedonist and Vessel 2. | Played (`E.avail`). | Either a colored cost and a discard flag in the mana column (engine), or keep only the activated ability (`aB|T&D!1:M,B,3`, which Bog Witch already has) and drop the mana column. |
| R40 | Sarkhan, Fireblood | "[+1]: Add two mana in any combination of colors. Spend this mana only to cast Dragon spells." is `L+1b:M,WUBRG,2` without the restriction. Played: the pool holds `WUBRG: 2`, unrestricted; Crucible of the Spirit Dragon's `M,WUBRG#dragon,x` holds `WUBRG#dragon`. | Played. | `L+1b:M,WUBRG#dragon,2` |
| R41 | Aerie Worshippers, Forlorn Pseudamma, God-Favored General, Pheres-Band Raiders, Satyr Nyx-Smith | The text makes an *enchantment* creature token, the data uses a plain creature token: Aerie Worshippers token 534 ("Creature Bird"), Forlorn Pseudamma 2 (Zombie), God-Favored General 14 (Soldier), Pheres-Band Raiders 50 (Centaur), Satyr Nyx-Smith 191 (Elemental). Size, color and keywords are right; the token isn't an enchantment for constellation, enchantment removal or counts. Minor. | From the data and the token table (`E.TOK`). | Aerie Worshippers → token 575, Pheres-Band Raiders → token 308 (both already enchantment creature tokens of the right kind); the other three need new tokens (added at the end of the token list). |
| R42 | Threads of Disloyalty, Runner's Bane, Trapped in the Tower, Daybreak Coronet, Betrayal | The "Enchant …" restriction is missing: the data only says `N:K,+` or `N:K,-` (friend or foe). Played with a computer caster and only an unfitting creature on the table: **Threads of Disloyalty** ("Enchant creature with mana value 2 or less") took control of a Craw Wurm (mana value 6); Runner's Bane ("power 3 or less") went on a 6/4; Trapped in the Tower ("creature without flying") on Serra Angel; Daybreak Coronet ("creature with another Aura attached to it") gave +3/+3 to a creature without one; Betrayal ("creature an opponent controls") went on its caster's own creature. Restrictions that are coded do work: Roots, Accelerated Evolution, Ossification and Captured by the Consulate found no host. For a human the target list looks weaker (from the code, not played): `ui-board.js` case `'at'` only asks for a creature (or a land for `l`), so the 25 "Enchant creature you control" Auras (Accelerated Evolution, Dying Wish, Fire Whip, Shardmage's Rescue …) and Hot Springs, Mystic Might and Ossification ("land you control") may be offered an opponent's permanent; worth checking together. | Played (`/tmp`-style harness like `tests/sc-aura-target.js`). | Add the restriction to the `N:K` entry the way Grafted Growth (`N:K,l,,,,,Y`) does; if `N:K` has no slot for power, mana value or "has an Aura", that part is a request for Astra. |
| R43 | Badlands Revival, Pull Through the Weft | "Return … target permanent card / nonland permanent cards from your graveyard to your hand" lacks the permanent part: Badlands Revival `h,1,,h` (any card), Pull Through the Weft `h,2,nonLand,h` (an instant or sorcery fits `nonLand`). Minor. | From the data. | `h,1,perm,h` (as Ancestral Communion) and `h,2,perm.nonLand,h`. |
| R44 | Abiding Grace, Obscura Charm | The reanimation mode has no filter: Abiding Grace `z:!J,1,Y,` ("creature card with mana value 1"), Obscura Charm `S:!J,1,Y,,t` ("multicolored permanent card with mana value 3 or less"). Played: Abiding Grace's end-step mode returned a Craw Wurm (mana value 6). (`J` itself only takes permanent cards: Sun Titan and Primary Research left a Lightning Bolt in the graveyard.) | Played. | `z:!J,1,Y,Creature.eq#1` (the form Entrancing Melody uses with `eq#x`) and `S:!J,1,Y,multi.lt4,t`. |
| R45 | Ulamog's Dreadsire | "Ward—Sacrifice a permanent with mana value 1 or greater" is `N:wd,|&S!perm!1`, so a land or a token (mana value 0) pays it. Minor. | From the data. | `N:wd,|&S!perm.mv1!1` |
| R46 | Sharpshooter Elf | "deals damage equal to its power to target creature with flying an opponent controls" is `e:K,c,#op,1,,,O` without the flying filter. Played: with only Grizzly Bears on the other side, the Elf's enter trigger killed them. | Played. | `e:K,c,#op,1,,Creature.fly,O` (the form other flyer removal uses) |
| R47 | Restoration Angel, Icewind Stalwart | "exile target non-Angel / non-Warrior creature you control, then return it" is a bare `e:e,1` without the type filter. The computer happened to pick a sensible target (it flickered Mulldrifter, left Serra Angel alone), but nothing stops an Angel or a Warrior, for a human in particular. Minor. | From the data, computer choice played. | `e:e,1,,nonAngel.Creature` and `e:e,1,,nonWarrior.Creature` (the form Felidar Guardian's `e,1,,oth` uses). |
| R48 | Flitterstep Eidolon | "Flitterstep Eidolon can't be blocked." is missing as a creature: the keyword column is empty; only the bestow part (`N:A,0,0,0,` = enchanted creature can't be blocked) has it. Minor. | From the data. | Keyword letter `0`. |
| R49 | Marauding Mako, Scrounging Skyray, Cryptcaller Chariot, Magmakin Artillerist, Spider-Man, New Champion; Woodland Champion, Ingenious Artillerist | "Whenever you discard one or more cards, … that many" is `wx:…@…`; "whenever one or more tokens / artifacts you control enter, … that many" is `n=token:P,@,S` / `n=Artifact:L,@,O,d`, and `n=` also fires once per permanent. Played: two Soldier tokens gave Woodland Champion 4 counters, two Treasures made Ingenious Artillerist deal 4 damage to each opponent instead of 2. `wx` fires once per discarded card, but `@` is the size of the whole discard, so the amount is squared. Played with Faithless Looting (discard two): Marauding Mako got 4 counters instead of 2, Cryptcaller Chariot made 4 Zombies instead of 2. (`k2=` and `Hc=` fire once and are right with `@`; Dying to Serve and Rielle use `wx?o1` and are right; Drake Haven, "cycle or discard a card", is per card and right.) | Played (Mako, Chariot); the other three use the same form. | Add the engine's once-per-event condition `?ob` (as Baron Bertram Graywater and Morbid Opportunist have): `wx?ob:P,@,S`, `wx?ob:O,@,2,Y,t`, `wx?ob:L,@,O,d`, `wx?ob:K,cpf,#@,1,,`, `n=token?ob:P,@,S`, `n=Artifact?ob:L,@,O,d`. Tried in a local copy of the data: Mako 2 counters, Chariot 2 Zombies, Champion 2 counters, Artillerist 2 damage. |
| R50 | Bedazzle (second face) | "Bedazzle deals 2 damage to target opponent or planeswalker" is `K,fcaepl,#2,1,`: the letters allow any creature, artifact, enchantment or land as well, so the 2 damage can go to a creature. The other 22 "target opponent or planeswalker" cards use `fp`. | From the data. | `S:K,fp,#2,1,,,O` |
| R51 | Prison Realm | "exile target creature or planeswalker an opponent controls until Prison Realm leaves the battlefield" is `e:K,cp,x,1,,Creature/Planeswalker,O` without the return marker, so the exile is permanent. Played: after sacrificing it, Serra Angel stayed in exile; Banishing Light (`…,O,U`) gave it back. | Played. | `e:K,cp,x,1,,Creature/Planeswalker,O,U` (the form the other 58 use). |
| R52 | Demotion, Gelid Shackles, Desert's Hold, Krasis Incubation, Lawmage's Binding, Prison Sentence, Prison Term, Trapped in the Tower | "… and its activated abilities can't be activated" has no `x` in the Aura's static (`N:A,0,0,,b` / `,ab`). The engine reads `x` (`abil1` in `actions.js`): played with Prodigal Sorcerer, Arrest (`abx`) and Stupefying Touch (`x`) block its {T} ability, Demotion and Desert's Hold leave it usable. | Played. | Add `x` to the fourth field: `N:A,0,0,,bx`, `N:A,0,0,,abx`. |
| R53 | Basri's Lieutenant | "Vigilance, protection from multicolored": only vigilance (`V`) is in the data, the protection is missing. Of the 51 automatic cards with protection after a comma in a keyword line, it is the only one without `N:pr2`. | From the data. | Add `N:pr2,multi` (as Soldier of the Pantheon). |
| R54 | Breaker of Creation ("hexproof from each color"), General Ferrous Rokiric ("from monocolored"), Sporeweb Weaver ("from blue") | Full hexproof `X` is too strong: a colorless, multicolored or non-blue spell of an opponent can't target them either. (Eradicator Valkyrie's "hexproof from planeswalkers" is `N:pr2,Planeswalker`, a little stronger; minor.) | From the data; `hxf` works on main (Thrun). | `N:hxf,<filter>` as Thrun's `N:hxf,nonGreen` instead of `X`. |
| R55 | Invisible Woman, Sue Storm | "Whenever you put one or more +1/+1 counters on one or more **other** Heroes you control" is `pc=Hero`; she is a Hero herself, so a counter on her also makes a Wall. The "other" form is `pco=` (Enduring Scalelord, Omarthis). | From the data. | `pco=Hero:O,1,254,Y`. |
| R56 | Igneous Pouncer, Jhessian Zombies, Pale Recluse, Sanctum Plowbeast, Valley Rannet | Two landcyclings ("Forestcycling {2}, plainscycling {2}") are one entry that searches only one type (`y2|:R,1,h,Forest`). Played: Pale Recluse with only Plains in the library finds nothing. | Played. | `R,1,h,Forest/Plains` (both types; same cost). |
| R57 | Threads of Disloyalty, Runner's Bane, Roots, Trapped in the Tower, Betrayal, Ossification, Daybreak Coronet, Captured by the Consulate, Lightwheel Enhancements, Tractor Beam, Imprisoned in the Moon, Nettlevine Blight, Clawing Torment, and the 15 "Enchant creature you control" with a bare `N:K,+` | The "Enchant …" restriction is missing from `N:K` (mana value 2 or less, power 3 or less, without flying, an opponent controls / you control, basic land you control, with another Aura attached, or Vehicle / Spacecraft, land or planeswalker). | From the data; matters once E11 is done. | Fill `N:K`'s types and sixth field, e.g. Threads `N:K,+,,,,Creature.lt3,O`, Runner's Bane `N:K,-,,,,Creature.pl4`, Betrayal `N:K,+,,,,,O`. |
| R58 | Ghost-Lit Stalker (channel `y5BB|`), Hold for Ransom (granted `Ga7|:hfr`) | "Activate only as a sorcery" is missing on these two abilities, so they can be used at instant speed. Minor. | From the data. | Add `?srs`: `y5BB|?srs:Q,4,T`, `Ga7|?srs:hfr`. |
| R59 | Wayspeaker Bodyguard | "Return target nonland **permanent** card with mana value 2 or less … to your hand": the filter `nonLand.lt3` lacks `perm`, so it returns instants and sorceries. | Played on `main` 24.30: with only Lightning Bolt in the graveyard, Lightning Bolt goes to the hand. (Primary Research, Sun-Blessed Healer and Thran Temporal Gateway have the same missing `perm`, but `J` and `pa` only take permanents: checked, fine.) | `e:h,1,nonLand.perm.lt3,h` |
| R60 | Auntie's Sentence, Cerebral Confiscation, Entomber Exarch, Poison the Waters, Splitting Headache | "Target player reveals their hand. **You** choose a … card from it" is stored as a plain discard `Q,1,To` / `Q,1,T`: the opponent picks any card (by `case'Q'` in `effects.js`, the caster only chooses with `c`). 34 other cards with this sentence are right. All five are modes of a modal card. | From the data and the engine code. | `Q,1,To,c,nonLand.perm` (Auntie's Sentence), `Q,1,To,c,nonLand` (Cerebral Confiscation), `Q,1,To,c,nonCreature` (Entomber Exarch), `Q,1,T,c,Artifact/Creature` (Poison the Waters), `Q,1,T,c` (Splitting Headache). |
| R61 | Goblin King, Elvish Champion (`N:N,Elf,1,1,K,o`, same gap) | "Other Goblins get +1/+1 and have mountainwalk" means every Goblin, also the opponents'. `N:N,Goblin,1,1,Q,o` lacks the side `A`, so only your own Goblins grow. | Played on `main` 24.30: the opponent's Raging Goblin stays 1/1 (with Lord of Atlantis, which has `A`, the opponent's Coral Merfolk is 2/3). It is the only one of 275 static "… get +N/+N" lines with this defect. | `N:N,Goblin,1,1,Q,o,A` |
| R62 | Scavenge (12: Bannerhide Krushok, Deadbridge Goliath, Dreg Mangler, Drudge Beetle, Golgari Decoy, Korozda Monitor, Sewer Shambler, Slitherhead and 4 more), Encore (Amphin Mutineer, Angel of Indemnity) | Both are "activate only as a sorcery" by their rules (CR 702.97a, 702.141a), but the graveyard ability `g…|X:P,N,T` / `g…|X:enc` has no `?srs`, so it works at instant speed (the sentence is only in the reminder text, which the text reader drops). Amounts are right. | Engine check: on the opponent's turn `abil` offers Slitherhead's and Amphin Mutineer's ability; Ghost-Lit Stalker's `srs` ability is refused there. | Add `?srs` (`g0|X?srs:P,1,T`), or let the engine give these keywords sorcery timing (see E12). |
| R63 | Klauth's Will | "Choose one. If you control a commander as you cast this spell, you may choose both instead." The data lacks the mode count `N:mx,c` that the other automatic Wills have (Akroma's, Jeska's, Drown in Dreams, Collective Override, Will of the Sultai), so with a commander only one mode can be chosen. | From the data (`targeting.js` and `triggers.js` read `mx`: `c` gives 2 with a commander, none gives 1). | Add `N:mx,c`. |
| R64 | Survival of the Fittest, Fauna Shaman, Tortured Existence, Erstwhile Trooper, Floral Evoker, Selhoff Entomber, Skyshroud Vampire, Vampire Hounds ("Discard a creature card"); Seismic Assault, Molten Vortex, Borborygmos Enraged, Ayula's Influence, Simian Brawler ("Discard a land card") | The discard cost lacks its card type: `&D!1` instead of `&D!1!Creature` / `&D!1!Land`, so any card pays it. Played on `main` 24.30: with only Lightning Bolt in hand, `abil` accepts Survival of the Fittest; with only Grizzly Bears, Seismic Assault; with only an Island, Fauna Shaman. Control: Sanctum of Shattered Heights (`&D!1!Land`) is refused with only Grizzly Bears. | Played. | Write the type into the cost: `&D!1!Creature` (8 cards), `&D!1!Land` (5 cards). |
| R65 | Marionette Apprentice | "Whenever another creature or artifact you control is put into a graveyard from the battlefield": `dY=Artifact/Creature` lacks `?oth`, and `dY` includes the card itself. Played: when Marionette Apprentice itself dies, the opponent loses 1 life. The other 83 automatic "Whenever another … dies" lines have `?oth`. | Played on `main` 24.30. | `dY=Artifact/Creature?oth`. |
| R66 | Amarant Coral, Mogis's Warhound | "~ attacks each combat if able": the keyword letter `A` is missing (Amarant Coral has only `T`; Mogis's Warhound has none and gives `A` only to the creature it enchants). The other 35 automatic cards with this line have `A`. | From the data. | Add `A` to the keyword column. |
| R67 | Jhessian Zombies, Lightning Reaver (also Painwracker Oni, Phobian Phantasm) | The card has fear (keyword letter `8`), the data has intimidate (`i`). For the blue-black Jhessian Zombies and the black-red Lightning Reaver this lets blue or red creatures block them; for the mono-black Painwracker Oni and Phobian Phantasm the two are the same. | From the data. | Replace `i` with `8`. |
| R68 | Roalesk, Apex Hybrid | "When Roalesk dies, proliferate, then proliferate again" proliferates only once (`dS:pr`). | Played: Grizzly Bears with one +1/+1 counter has 2 after Roalesk dies instead of 3. | `dS:pr,2`, as Agent Frank Horrigan's "proliferate twice" (`pr,2`). |
| R69 | Arcbound Slasher | Riot always gives the +1/+1 counter (`e:P,1,S`); the choice of haste is missing. | From the data; the other nine riot cards have both modes. | `e:!P,1,S;e:!b,0,0,H`, as Zhur-Taa Goblin and Gruul Spellbreaker. |
| R70 | 17 landwalk grants encoded as swampwalk `s`. Islandwalk (should be `w`): Master of the Pearl Trident (`N:N,Merfolk,1,1,s,o`), Fishliver Oil (`N:A,0,0,s,`), Deeptread Merrow and Shore Snapper (`b,0,0,s`), Piracy Charm (`p,0,0,s`). Mountainwalk (should be `Q`): Burrowing, Cave Sense, Volcanic Strength (`N:A,…,s,`), Cave People (`p,0,0,s`), Enslaved Scout, River Merfolk (`b,0,0,s`). Forestwalk (should be `K`): Dryad's Favor (`N:A,0,0,s,`), Ivy Dancer, Weatherseed Elf (`p,0,0,s`), Orbweaver Kumo, Tattermunge Duo (`b,0,0,s`), Veldrane of Sengir (`b,-3,0,s`) | The granted landwalk is swampwalk, whatever the text says. The engine has `w` islandwalk, `s` swampwalk, `K` forestwalk, `Q` mountainwalk, `P` plainswalk (`combat.js`); the cards' own landwalk keywords (42) use them right, as do Wormwood Dryad and Wormwood Treefolk. | Played: Shore Snapper after its ability can be blocked by a player who controls only an Island and cannot be blocked by one who controls only a Swamp, the wrong way round. | Replace `s` with the right letter in those 17 entries. |
| R71 | Shadow Rift | "Target creature gains shadow until end of turn" gives "can't be blocked" (`p,0,0,0`; shadow is `5`). The creature can then still block non-shadow creatures and cannot be blocked by shadow creatures. | From the data and `combat.js` (`0` unblockable, `5` shadow). | `S:p,0,0,5`. |
| R72 | Gigapede, Helix Pinnacle | Shroud is encoded as hexproof only (`X`); the other shroud cards have `X9`. Their controller can target them, which shroud forbids. | From the data; Algae Gharial, Blastoderm and ten more have `X9`. | Keyword letters `X9`. |
| R73 | Akki Underminer, Cabal Executioner, Crosstown Courier, Demon of Loathing, Greater Harvester, Merfolk Windrobber, Shriekgeist, Slavering Nulls | "Whenever ~ deals combat damage to a player, that player mills / sacrifices / discards …": the data names the player `T` (a chosen target opponent) instead of `X` (the damaged player, as Blazing Specter `Q,1,X`). With more than one opponent the wrong player loses the cards. | Played with three players, P2 damaged: Blazing Specter makes P2 discard; Merfolk Windrobber and Shriekgeist mill P1, Cabal Executioner, Demon of Loathing, Akki Underminer and Greater Harvester make P1 sacrifice. | Replace the player `T` with `X` in those `h` effects (`I,1,X`, `E,c,1,X,Creature`, …). |
| R74 (minor) | Charnelhoard Wurm, Fungal Shambler, Hunting Cheetah, Looter il-Kor, Nicol Bolas, Reef Pirates, Ruinous Minotaur, Saltwater Stalwart, Surge Mare, Thalakos Dreamsower, Thieving Magpie, Thieving Otter, Vedalken Heretic, Warren Instigator, Wei Night Raiders | "Whenever ~ deals damage to an opponent" means any damage, the data uses the combat-damage trigger `h`. Noncombat damage (a fight, a ping granted by an Equipment) does not trigger them. | From the data; the any-damage trigger `dpS` exists (Goblin Lackey, Marsh Viper). | Use `dpS` (limited to opponents) instead of `h`. |
| R75 | Support on creatures: Aerie Auxiliary, Expedition Raptor, Gladehart Cavalry, Joraga Auxiliary, Jubilant Mascot, Relief Captain, Saddleback Lagac, Skyboon Evangelist, Soulblade Renewer | Support on a permanent means "each of up to N **other** target creatures" (CR 701.35a); `P,1,T,,N,,A` has no filter, so the creature can put a counter on itself. Support on an instant or sorcery (Lead by Example, Press into Service …) has no "other" and is right. | Played on `main` 24.34: Expedition Raptor, Gladehart Cavalry and Relief Captain each put a +1/+1 counter on themselves (and on Grizzly Bears). | Filter `oth`: `P,1,T,oth,N,,A`. |
| R76 | Ezuri, Claw of Progress (`bc:P,pex,T`), Hydaelyn, the Mothercrystal (`bc:P,1,T`) | "Put … +1/+1 counters on another target creature you control": the data allows the card itself. | Played on `main` 24.34: Ezuri alone on the battlefield with three experience counters puts three +1/+1 counters on itself. | Filter `Creature.oth.mine` (or whatever the other "another target creature you control" counters use). |
| R77 (minor) | Necromancy | Keyword `f` (flash) with no drawback: "If you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step" is missing, so an instant-speed Necromancy keeps the creature for good. | From the data (`e:J,1,A,Creature,an`). | Add the cleanup sacrifice when cast outside sorcery timing, or keep a `?` prompt for that sentence. |
| R78 (minor) | 13 automatic cards with "deals combat damage to a player or planeswalker" (or battle): Gitaxian Mindstinger, Archpriest of Shadows, Bladewing, Deathless Tyrant, Deeproot Wayfinder, Dreadhorde Butcher, Grateful Apparition, Hunter's Insight, Storm the Citadel, Thorin, Company's Leader … | They use `h` / `H`, which fire only for damage to a player (`combat.js:340`); combat damage to a planeswalker fires `hcr` only. | From engine code and data, not played. | Engine: a trigger key for "player or planeswalker", or fire `h` for planeswalker damage on cards that say so. Until then keep a `?` for the planeswalker part. |
| R79 | Destructive Urge (`xh:E,l,1,T,Land`), Larceny (`Hc=Creature:Q,1,T`) | "Whenever enchanted creature deals combat damage to a player, that player sacrifices a land": `T` picks a player instead of the damaged one (`X`), the same gap as R73 on an Aura. | Played on 24.35 with three players, P2 damaged: P1 sacrifices its Forest; Larceny makes P1 discard. Specter's Shroud (`X`) makes P2 discard, right. | `xh:E,l,1,X,Land`, `Hc=Creature:Q,1,X`. |
| R80 (minor) | Ambrosia Whiteheart, Aviary Mechanic, Deputy of Acquittals, Glen Elendra Pranksters, Guardians of Koilos, Jeskai Barricade, Loyal Gryff, Tazeem Raptor | "You may return … you control to its owner's hand" is encoded with `k`, which always returns a card when one is there (`effects.js:170`: with no choice it takes the first candidate). A player can't decline, e.g. Tazeem Raptor must bounce a land. Mandatory cards like Kor Skyfisher are right. | From engine code and data, not played. | A "may" marker for these triggers (`e~|:k,…` or an optional flag on `k`). |
| R81 (minor) | 16 "you may mill N cards": Another Chance, Circle of the Land Druid, Crawling Sensation, Crop Sigil, Daggerfang Duo, Deathcap Marionette, Lasyd Prowler, Mineshaft Spider, Patchwork Beastie, Rainveil Rejuvenator, Shard of Broken Glass, Summon Undead, Dread Osseosaur, World Shaper, A-Druidic Ritual, A-Circle of the Land Druid | Self-mill is mandatory in the data (`I,N,Y` without `~`). Usually wanted, but with a small library it can deck the player. | From the data. | `e~|:I,…` (or the card's trigger key with `~`). |
| R82 | Closing Statement | "Destroy target creature or planeswalker you don't control. Put a +1/+1 counter on up to one target creature you control." Data `S:K,cp,d,1,,Creature/Planeswalker;S:P,1,T`: the destroy has no `O`, so your own creature or planeswalker is a legal target. (The counter part is fine: a positive `P,…,T` without a side means a creature you control, in the AI's `ctAim` and in the interface.) | From the data; 51 "target … you don't control / an opponent controls" removal and tap lines checked, only this one lacks the side. | `S:K,cp,d,1,,Creature/Planeswalker,O`. |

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
| E3 | target triggers, `stack.js:294-295`, `triggers.js:68` and `:81` (from the code, not played) | Spells report all three "becomes the target" triggers (`zs` spell, `zsa` spell or ability, `zi` another permanent of yours), which is right. Ordinary triggered and activated abilities report only `zsa` (`triggers.js:81`), so `zi` never fires for an ability: Battle Mammoth and Fey Steed ("a spell **or ability** an opponent controls") miss abilities. The divided-damage trigger path (`triggers.js:68`, e.g. Inferno Titan) calls `zielt` and so also reports `zs`, which wrongly triggers spell-only cards: Departed Deckhand and Labyrinth Guardian are sacrificed, Goldspan Dragon makes a Treasure. A fix would let `zielA` also fire the `zi` entries whose text says "or ability" (an extra flag in `zi`, since Swarm Shambler's `zi` is spell-only) and use `zielA` on line 68. |
| E4 | sacrifice triggers, `sacr` in `zones.js` and `ev` in `triggers.js` | `sacr` moves the card to the graveyard first and then fires `X`/`XA` only for permanents still on the battlefield. A card with "whenever you sacrifice a permanent / creature / artifact" therefore never sees its own sacrifice, although sacrifice triggers look back in time (CR 603.10a). Affected among automatic cards: Korvold, Fae-Cursed King (no card drawn when Korvold itself is sacrificed), Havoc Jester and Ruthless Deathfang (no damage / no sacrifice), Blood Aspirant, Dina, Essence Brewer, Evendo Brushrazer, Gleaming Geardrake, Juri, Kels, Popular Egotist, Skittering Precursor, Smothering Abomination, Tolls of War (13). "Another" triggers are right by accident. Dies triggers already do it right: the dying card queues its own `dY`/`dA` triggers next to `dS` (`triggers.js`). | Read the code. | Fire `X` for the sacrificed card itself too (it is in `sn`), unless the trigger says "another" (`oth`, `!o`). |
| E5 | copy a spell, `csZiel` in `stack.js` | "Copy target instant or sorcery spell (you control)" (`cs`, `cs,a`, `cs,p`; 18 automatic cards such as Twincast, Reverberate, Dualcaster Mage, Lithoform Engine, Swarm Intelligence) always copies the newest matching spell on the stack; a person can't pick another one, e.g. the opponent's removal spell under their own burn spell. The types are right (`a` any player, `p` permanent spell). Minor. | Read the code. | Let a person pick among the matching spells, like other spell targets. |
| E6 | graveyard exile `G,1`, `cand` in `ui-board.js` | "Exile target card from a graveyard" (`G,1`, 61 automatic cards) lets a person pick any card in any graveyard. That is right for most, but `G,1` has no type or side filter: Conversion Chamber ("target artifact card") can take any card, and Disposal Mummy, Disruptor Wanderglyph, General Kudro of Drannith, Gollum the Abandoned, Leonin of the Lost Pride, Lord Skitter, Ruin Rat and Scavenging Harpy ("from an opponent's graveyard") can take a card from their own graveyard, e.g. to exile a card they don't want there. Minor. | Read the code. | Give `G,1` an optional filter and side (like `h`), check them in `cand` and in the server's target check, then set them in the data. |
| E7 | whole-graveyard exile, op `G` with `P` / `A` in `effects.js` | "Whenever one or more cards leave your graveyard" (`gl`, `gl=`; Ark of Hunger, Chalk Outline and 20 more automatic cards) fires when cards go to the hand or the battlefield (played: Raise Dead, Zombify, Morbid Plunder; two cards at once trigger once, which is right), but not when the whole graveyard is exiled: Bojuka Bog and Tormod's Crypt emptied the graveyard and neither Ark of Hunger (no damage, no life) nor Chalk Outline (no Detective) triggered. | Played. | Fire the leave-graveyard event in op `G` for the cards it exiles, as the single-card moves do. |
| E8 | `nbl` ("can't block / attack this turn"), `okT` in `ui-board.js` | `nbl` takes any creature (`cr0`), with no side. Arena Athlete, Clamor Shaman and 4 more say "target creature an opponent controls can't block this turn"; a person may pick their own creature. Harmless (it only hurts them), minor. Amounts (`1`, `2`, `3`) and the attack / attack-or-block letters (`t`, `a`) are right for all 75 such cards. | Read the code. | An optional side field on `nbl`, like `t,c,opp`. |
| E10 | (withdrawn) | Found with the older engine of `card-learning`; current `main` reads `hxf` (Thrun survives an opponent's Murder and Hero's Downfall there). | | |
| E11 | Aura hosts: `auraTarget` and `auraHost` in `triggers.js` | "Enchant …" restrictions beyond creature / land / player are not enforced. People get `at` with an empty type (any creature, either side); the computer only picks "opponent's creature if the Aura is hostile, else its own". The sixth field of `N:K` (`,,,,,O`, `,,,,,Y`, `Creature.atkr/Creature.blkr`, already in 70 cards) and the types in the second (`N:K,-,ac`) are never read. Played (computer): Threads of Disloyalty steals Craw Wurm (mana value 6, text: 2 or less), Runner's Bane goes on Craw Wurm (power 6, text: 3 or less), Betrayal on its own Llanowar Elves (text: an opponent controls). | Played. | Let both read `N:K`'s types and filter: the side (`O` / `Y`), the types (`ac`, `cl`, `Vehicle`) and a filter for `fit` (`Creature.lt3`, `Creature.pl4`, `nofly`). Then R57. |
| E12 | `abil1` in `actions.js`, `CM.abil` in `ui-commands.js` | Abilities that the rules allow only at sorcery speed are accepted at any time: loyalty abilities (CR 606.3: own main phase, empty stack, once per turn), equip (702.6a), reconfigure, fortify, level up (702.87a), outlast (702.107a), station, craft. Only explicit `?srs` is checked (`conditions.js`). About 440 automatic cards: 323 Equipment, 60 planeswalkers, 24 level up, 9 outlast, 8 reconfigure, 4 station, 1 craft. | Played through the server (`makeHost`, four people, D attacks A): during D's declare-attackers step A's `abil` for Bonesplitter's equip, Ajani Goldmane's +1 and Ainok Bond-Kin's outlast all return `''` and go on A's trigger list. | In `abil1`: for `tr[0]==='L'` and `'q'` and for the keyword operations (`qc` level up, `stn`, `rcf`/reconfigure, outlast, scavenge, encore) require `normalTiming(p)` from `casting-costs.js` (people) — the computer only uses them in its main phase already. |
| E13 | reconfigure: equip `q…|:at` on an Equipment creature, `attach` in `triggers.js` | An Equipment creature with reconfigure stops being a creature while it is attached (CR 702.151b). The engine keeps it a creature: attached to Grizzly Bears, Komainu Battle Armor still counts as a creature, and `declare` accepts it as an attacker (it gets tapped). 8 automatic cards: Acquisition Octopus, Bronzeplate Boar, Komainu Battle Armor and 5 more. | Played on `main` 24.30. | A marker for reconfigure (from the keyword line), and in the creature check: not a creature while `i.at` is set. Together with E12 (sorcery timing of reconfigure). |
| E14 | `case'o1'` in `conditions.js` | "Only once each turn" is counted per card (`oc` on the object), not per ability. Two separate abilities that each trigger once each turn block each other. Elvish Archivist (automatic): an artifact enters, it gets two counters; an enchantment enters the same turn and no card is drawn (control on a new turn: the enchantment alone draws 1). It is right where one ability is split into several entries (MACH-1, boast cards), so a fix needs a key per ability, e.g. the text line or a group index from the card data. | Played on `main` 24.30. | Key `oc` by source and ability (e.g. `oc[k]` with the ability's line), and give split entries of one ability the same key. |
| E15 | `okT` case `p` in `src/ui-board.js` (falls through to `case'shc'`) | Abilities and triggers "target creature gets/gains …" let a person pick only their own creatures, although the text allows any creature; in Commander giving an opponent's creature haste or flying is a real play. 183 lines (Boros Guildmage, Akki Drillmaster, Bant Battlemage, Basilisk Gate, Advance Scout …). Spells with the same text allow any creature. | Code, not played: `case'shc'` returns `card(i).cr&&i.c===HU` unless `f.tr==='S'`. Shrinking pumps and `pc` are not affected. | Allow any creature for `p` without a `mine` filter and without `a[3]==='*'`. Interface, not card data. |

## Checked and fine

- **Main 24.85 (2027-01-02):** all 10 changed automatic cards (Avacyn, Privileged Position, Dawnglade Regent, The Walls of Ba Sing Se, Leaden Fists, Dauthi Voidwalker and others: "other permanents" now leaves out the source, "permanents you control" includes it) and 22 of the 1,015 new automatic cards (seed 2485, among them Cartouche of Strength, Curse of Vengeance, Bifurcate, Monk Class, Noble Benefactor, Reclamation) match their text. Peacekeeper played: no creature on either side can attack. Whole games: 9 four-player games with step checks (28,651 checks) and 12 games with 2,400 random cards, no violations, no errors. R11 is still open.

- **Main 24.78 (2027-01-01):** the one changed automatic card (Doubling Season) and 22 of the 1,040 new automatic cards (seed 2478, among them Phoenix Down, Fangs of Kalonia, Nexus Mentality, Anticognition, Obosh, Esix, Narset Transcendent) match their text. Madness and prowl conditions (`surge`) are set for computer and person alike (From Under the Floorboards, Notorious Throng). Whole games: 11 four-player games with checks after every step (35,802 checks) and 17 games with 3,400 random cards, no violations, no errors, every game ended. R11 is still open.

- **Main 24.69 (2027-01-01):** the one changed automatic card (Incarnation Technique: mill five, then return a creature) and 22 of the 347 new automatic cards (seed 2469, among them Giver of Runes, Iona, Compulsive Research, Ixidron, Dark Impostor, Rhythm of the Wild, Disorder in the Court, Genesis Storm) match their text. Black Sun's Zenith played with X=2 and three players: each creature gets exactly two -1/-1 counters, and the card goes back into the library. R11 is still open.

- **Interface on 24.64 (2026-12-31):** every interface test passes on a fresh build: `u1` to `u9` (282 card scenarios), `u-plus` 93, `u-attack` 38, `u-target` 290, `u-hand` 290, `u-combat` 29, `u-x` 9, `u-priority` 173, `u-design` 886 (all sizes), `u-online` 127. New mechanics played by hand as a person in the browser: Desperate Research asks for a name with a search over all cards, then reveals and exiles; Fact or Fiction asks which opponent splits; Biogenic Upgrade lets you distribute and confirm; Scroll of Fate manifests from the hand; Sandbenders' Storm offers both modes, earthbend with its full text.

- **main 24.64 (2026-12-31):** 1,184 cards newly automatic and 54 changed since 24.50. All 54 changed ("distribute N counters" now with the right count and side, investigate tokens untapped, fights with `P`, Rest in Peace, Lithoform Engine and Strionic Resonator copying abilities …) match their text; a random sample of 22 new ones (Wrenn and Six, Nissa, Who Shakes the World, Last March of the Ents, Damning Verdict, Desperate Research, Ghazbán Ogre …) all right. Played: Guiltfeeder makes the defending player lose life for the cards in their own graveyard; Ancient Animus puts the counter on a legendary creature first, then the fight kills both. 12 four-player games with the step checks and 22 random-card games (4,400 cards): no violations, no errors.

- **Whole games on 24.50 (2026-12-30):** about 70 four-player computer games with the five sample decks (AI levels 1 and 2), checked after every single step: nobody stays in with 0 life, 21 commander damage or 10 poison; no creature with 0 toughness or lethal damage stays on the battlefield; the legend rule holds; no player makes more land drops than allowed (about 900 land plays seen). The game logs show no "undefined", "NaN" or unexplained "does nothing". Commander tax (+2 per cast) and losing to commander damage and poison played directly. The server soak test (`tests/server/soak.mjs`, 150 s) ran 98 online games: no errors, no stalls, no leaks. Some four-player games take over 20 s because the level-2 AI thinks up to 3 s per batch of 50 steps on big boards (85 Goblins); that is speed, not a rules error.

- **main 24.50 (2026-12-30):** R82 fixed (`O` on Closing Statement). 254 cards newly automatic and 18 changed since 24.49; the 18 changed (the "Partner with" pairs, "can't be regenerated", Snuff Out, Utopia Sprawl, Virtus …) and a random sample of 20 new ones (manifest and cloak, incubate, earthbend, awaken, Kangee's feather counters, Firedrinker Satyr …) all match their text. "Destroy / exile / return target … you control" (35) has the own side everywhere.

- **24.49 changes and new groups (2026-12-30):** all 158 automatic cards whose data changed since 24.35 match their text (loot triggers as one optional `epl`, flicker filters, `!f` first-time conditions, "you may" mills and bounces, damage to opponent or planeswalker as `K,Fp`, Support with `oth`). New groups read: "… this way" (75), "Then if …" (19), "target player and each creature that player controls" (6), the Genju land auras (6), all right. Played Chandra, Flame's Fury −8 with three players: the 10 damage and the creature wipe hit the same player.

- **Random games on 24.49 (2026-12-30):** `tests/rnd.js` ran 25 games with 5,000 different cards: no errors, every game ended. The earlier saved checks (graveyard to hand, removal targets, counterspells) show only the already explained outliers; the scan of 51 "target … you don't control / an opponent controls" removal and tap lines found only R82.

- **Counters on "target creature you control" (2026-12-30, 24.49):** 370 lines; a positive `P,N,T` without a side is limited to your own creatures by the AI (`ctAim`) and the interface (`okT` in `ui-board.js`), so the 140 lines without `Y` are right.

- **main 24.49 (2026-12-30):** R61, R75 to R81 checked fixed in the data (Elvish Champion `A`, Support and Ezuri `oth`, Necromancy prompt, Storm the Citadel `hW`, Destructive Urge and Larceny `X`, the optional bounce and mill triggers `~`). R11 is still open: Relentless Dead has no mana value X check. 1,413 cards are newly automatic since 24.35; two random samples (seeds 2449 and 777, 36 cards: Jolrael, Terror of the Peaks, Kitsune, Tempt with Discovery, Lost Jitte, Lightfoot Rogue, Eye of Nidhogg, Cloudkill …) all right.

- **Mass tap and untap (2026-12-30):** 77 "tap / untap all … (you control / your opponents control / target player controls / defending player controls)" lines use the right side: `tpo` (opponents by default, `A` for all), `apc,t,…,T/To`, `n`, `sdu` (untap during each other player's untap step), `xcb` / `xcm` (extra combat with untap), `gcm,…,x` (Reins of Power untaps both sides before the swap).

- **Enchant restrictions (2026-12-30):** about 710 automatic Auras: "Enchant creature / land / player / permanent / creature you control / an opponent controls / you don't control / without flying / with power 3 or less / mana value 2 or less / creature or Vehicle / Forest / basic land you control …" all match `N:K`.

- **Artifact and enchantment sample seed 9001 (2026-12-30):** 16 of 2,940 automatic noncreature artifacts and enchantments read in full (Jace's Sanctum, Thopter Foundry, Celestial Armor, Scroll of Origins, Witch's Mist, Sadistic Glee …), all right.

- **Target counts (2026-12-30):** 191 "destroy / exile / return (up to) one / two / three / X target …" carry the right count; the variable ones use per-opponent (`eo`), counters (`qc`), gift or kicker (`k2/1`, `kk`) or a graveyard count (Aether Burst) as the text says.

- **Gain control (2026-12-30):** 87 lines: until end of turn (`S,…,e`, 49), for good (`S,…,` / `gcm` / `apc,S`, 27), for as long as you control / ~ remains (`S,…,c` / `b`, `wt`, 11) right.

- **Clones and copy tokens (2026-12-30):** 93 "enter as a copy of / create a token that's a copy of / becomes a copy of" lines carry the right side and filter (`cp,T` = yours, `cp,A` = any, `.opp`, `nonLegendary`, `oth`). Played: Cackling Counterpart and Kiki-Jiki copy only your Grizzly Bears even with a Craw Wurm and a Serra Angel across the table; Heat Shimmer takes the Craw Wurm.

- **"*" power and toughness (2026-12-30):** 126 automatic creatures count the right thing (lands, creatures, hand, graveyard, all graveyards, party, life total, differently named lands …), including sums like Abomination of Llanowar (`N:p,nElf` plus `N:B,gElf,gElf`) and "1+*" bases.

- **Enters with X counters (2026-12-30):** 43 "enters with X / a number of +1/+1 counters" use the matching amount (`x`, `ms`, `gCreature`, `allGY.…`, `dn`, `gp`); played: Stag Beetle with two other creatures enters with two counters (it does not count itself).

- **Reanimation sources (2026-12-30):** 166 "put / return target … card from your graveyard / a graveyard / an opponent's graveyard onto the battlefield" use the matching graveyard (`J,…,Y` / `A` / `O` or `.opp`).

- **Tutor destinations (2026-12-30):** 288 "search your library for … put it onto the battlefield / into your hand / on top / into your graveyard" use the matching destination in `R`.

- **Mass +N/+N and −N/−N until end of turn (2026-12-30):** 326 lines: creatures you control (`B`), other (`o`), attacking / blocking (`atkr`, `blkr`), with flying, all creatures (`W,…,A`), your opponents' / you don't control (`W,…,O`), target player's / target opponent's (`apc,…,T/To`) right.

- **Mass damage (2026-12-30):** 309 "deals N damage to each creature / each other creature / each opponent / each player / each creature with(out) flying / you don't control" lines carry the right side (`A`, `O`, `o`, `mine`) and filter (`fly`, `nofly`).

- **Instant and sorcery sample seed 2718 (2026-12-30):** 16 of 4,464 automatic instants and sorceries read in full (Thoughtseize, Fell the Mighty, Thunder of Hooves, Spikefield Hazard, Cleansing Wildfire, Hatred …), all right.

- **End-step sacrifice and return (2026-12-30):** 22 "at the beginning of the (next) end step, sacrifice / return …" (Ball Lightning, Viashino, Underworld Breach, Apprentice Necromancer, Surprise Deployment …) use `zA:ss`, `zA:i` or `nes` right.

- **"You may … If you do, …" (2026-12-30):** 354 triggers with an optional cost before "if you do" are optional in the data (`~`, `&`, `?`).

- **Other optional trigger effects (2026-12-30):** 90 "you may untap / shuffle / draw and … / each player may …" triggers: the ones mandatory in the data (24, mostly "you may untap ~") can't hurt the player; "each player may" uses `epm`.

- **Optional costs in triggers (2026-12-30):** 421 triggers with "you may sacrifice / discard / pay … / exile … from your graveyard / return …" are optional in the data (`~`, `may`), except R80.

- **Compactness check (2026-12-30):** the 30 automatic cards with the most text sentences per data entry (manlands, Orthion, Mob Rule, Mana Vault with keyword `e` …) use single compound operations; nothing is dropped. Tokens created "tapped and attacking" (`a`, 22) or "tapped" (`t`) right.

- **Legendary creature sample seed 1313 (2026-12-30):** 14 of 1,479 automatic legendary creatures read in full (Damia, Yawgmoth, Kefnet, Nefarox, Galadriel, Clive, Shocker …), all right.

- **Extra mana (2026-12-30):** Wild Growth, Fertile Ground, Trace of Abundance, Buried in the Garden (`N:xm`), Crypt Ghast and Nirkana Revenant (`N:g,Swamp,B`), Mirari's Wake right; 141 "whenever a (nontoken) … dies" sides again right on 24.35.

- **"One or more …" batches (2026-12-30):** 620 "whenever a / one or more … enter / die / attack" lines: "one or more" fires once per event (`?ob`, `k2`, `kA`, `kpY`); "a …" once per card. Sabotage Strategist fires per attacker (`kY`), which gives the same result.

- **Graveyard movement triggers (2026-12-30):** 32 "whenever a … card / one or more cards leave your graveyard" split right between once per card (`lgE`) and once per event (`gl`); "put into an opponent's graveyard from anywhere" (`pgO`), "from your library" (`pgY`), "a graveyard from anywhere" (`pgA`) right.

- **Cast-trigger conditions (2026-12-30):** "during an opponent's turn" (`?^my`), "during your turn" (`?my`), "from exile" (`?fex`), "from your graveyard", "from anywhere other than your hand" (`?nh`), "that targets a creature (you control)" (`?stg!Creature(!Y)`), "that targets only ~" and first / second spell each turn right (about 80 cards).

- **Own damage triggers (2026-12-30):** about 270 "whenever ~ deals (combat) damage to …" use the matching key: combat to a player `h`, combat to a creature `hcr`, any damage to a player `dpS`, to an opponent `dpS?xo` (only R78 remains: planeswalkers).

- **Random-card games (2026-12-30, `main` 24.35):** `tests/rnd.js` for 200 seconds: 26 four-player games with 5,200 different random cards, no engine errors, one game without an end inside the round limit.

- **Destroy / exile sides (2026-12-30):** every "destroy / exile target … an opponent controls / you don't control / defending player controls / you control" line carries the matching side (`O`, `defp`, `mine`).

- **Bounce sides (2026-12-30):** about 200 "return … to its owner's hand" lines: "an opponent controls / you don't control / your opponents control" carry `O` (28), "you control" use `k` or `mine` (31, "another" with `o`), the rest any side.

- **Cost reducers (2026-12-30):** 54 "affinity for …" (`N:r,n…`, including snow lands, tokens, artifact creatures), convoke (67), improvise (14), delve (17), undaunted (`N:r,fo`) right. Assist (9 cards) is not modelled; casting without help is always legal, so nothing goes wrong.

- **"Its controller …" (2026-12-30):** about 95 "its controller gains / draws / creates / loses / may search / mills" lines point to the controller of the affected permanent or spell (`Z`, `C`, `X` for Auras), not to you.

- **"Exile … until ~ leaves the battlefield" (2026-12-30):** 66 cards return the card (`U`, or `L` with `lv:rx`, Deputy of Detention `NcU`); the five without `U` are different abilities on the same card (Angel of Condemnation, Touch the Spirit Realm channel) and right.

- **Other players' actions (2026-12-30):** about 200 "whenever a player / an opponent casts, draws, discards, attacks, cycles, sacrifices, loses life" triggers use the right side (`C` vs `cA`, `cA2=opp` vs `cA2=`, `wO`, `wxO`, `kpY`, `cyA`, `XA`, `olz`).

- **Commander conditions (2026-12-30):** lieutenant and "if you control a commander" (`?cmd`, `?ctl!cmd!1`, 17 cards), the six "if you control a commander as you cast this spell, you may choose both / all" spells (`N:mx,c`), and "for each time you've cast your commander from the command zone" (`cct`, 6 cards) right.

- **Back faces and adventure halves sample (2026-12-30):** 14 of the 533 automatic `>` rows read in full (werewolves with day/night, transform triggers, adventures, omens, Mishra's "choose three"), all right.

- **Planeswalker sample (2026-12-30):** 14 of the 63 automatic planeswalkers read in full (Elspeth Tirel, Teferi, Temporal Archmage, The Wandering Emperor, Koth, Tyvar, Dakkon …), all right. Played: Domri, City Smasher's −8 puts three counters only on your creatures.

- **X spells (2026-12-30):** all 252 automatic cards with X in their cost and in their text use X in their effect.

- **"For each opponent" (2026-12-30):** 18 automatic lines scale with the opponents: `eo` (one target / token per opponent), `fo`, `fewer.Creature`, `o2d`, `lifeLosers`, and `dp1` fires once per opponent dealt damage (Malcolm).

- **Long-text sample seed 4242 (2026-12-30):** 14 cards read in full (Starfall Invocation, Echo Storm, Decree of Pain, Varina, Oathsworn Knight, Exuberant Fuseling …), all right.

- **Blocking restrictions (2026-12-30):** about 110 "can't be blocked by … / except by …" lines: power thresholds (37 exact), colours, types, flying / reach, Walls, tokens, "more than one creature", "three or more creatures", toughness 3 or greater (keyword `x`) right.

- **"… that creature" combat triggers and returns (2026-12-30):** 25 "destroy / return that creature" block and damage triggers carry "at end of combat" exactly when the text says it (`sj,d,e`); 34 "return it to the battlefield (tapped) (under your / its owner's control) (with a counter)" match (`rbi`). Other "that player" triggers without a target use `X` / `P`, except R79.

- **Who draws, discards, mills, loses, gains, sacrifices (2026-12-30):** "target player / target opponent / each player / each opponent / that player" against the player field of `D`, `Q` (discard), `I` (mill), `L`, `H`, `E`: about 650 lines right, except R79. Aura and Equipment "that player" triggers otherwise use `X`.

- **Changed data on 24.35 (2026-12-30):** all 62 automatic cards whose data changed since 24.34 (the R67 to R74 fixes plus Escape Protocol, Scrollshift, Temmet, Apocalypse Runner, Roalesk, Serpent Generator's token …) match their text; no new defects from the fixes. Relentless Dead now excludes itself, but R11 (mana value X) is still open.

- **Newly automatic on 24.35 (2026-12-30):** all 54 cards read in full: granted triggers (Slivers, "Commander creatures you own have …", Auras and Equipment, "until end of turn, target creature gains 'When this creature dies, return it …'" with tapped / +1/+1 counter / to hand), right except R78 (Storm the Citadel). Played: goad with "target creature an opponent controls" never takes your own creature (Bothersome Quasit, Vengeful Ancestor).

- **"Each other …" on permanents (2026-12-30):** 40 "put a counter on / deal damage to / tap each other creature …" lines exclude the card itself (`P,1,O`, `P,-1,Q`, own tap ops); 94 "~ gets +N/+N for each …" self bonuses carry the right per-item value.

- **"Equipped / enchanted creature gets +N/+N for each …" (2026-12-30):** 38 lines: counted thing (artifacts, lands of a type, counters, Auras attached, "other" enchantments) and per-item value (`*2`, `0` for +N/+0) right.

- **Keyword actions with numbers (2026-12-30):** 158 "investigate (twice) / amass N / bolster N / adapt N" lines carry the right count (Clue token `33`, Tivit through its vote).

- **Lands that enter tapped unless … (2026-12-30):** 106 conditions right: check lands and castles (land types), fast lands (`f2`, two or fewer other lands) against slow lands (`s2`, two or more), battle lands (`b2`), bond lands (`o2`), `l13`, `ol8`, planeswalker and legendary-creature lands. Soulshift values (25) right.

- **Sample seed 99 (2026-12-30):** 16 cards read in full (Sarkhan Vol, Rhonas the Indomitable, Warping Wail, Kirtar's Desire, Feisty Spikeling …), all right; played: Feisty Spikeling's "during your turn, this creature has first strike" (`N?my:B`) gives first strike only to itself and only on your turn.

- **Drains (2026-12-30):** 10 "each opponent loses N life, you gain life equal to the life lost this way" use `L,N,O;H,a`. Played with four players: Gray Merchant (devotion 2) gains 6, Blood Tithe gains 9.

- **Conditional enter triggers (2026-12-30):** about 115 "when ~ enters, if …" lines carry their condition: cast (`?cst`), cast from your hand (`?fh`), kicked (`?kik`), raid (`?rd`), cast during your main phase (`?mp`), an opponent has more lands / lost life (`?lt`, `?oll`), you control N … (`?ctl`).

- **Flash permissions (2026-12-30):** 27 "you may cast … as though they had flash" lines: type filters (`fls,Creature`, `Sorcery`, `hist`, `Aura/Equipment` …), "this turn" (`flg`) and "if you pay {2} more" (`flashCost,2`) right, except R77.

- **Self exclusion (2026-12-30):** "whenever another … enters" (`n`, `nA` skip the card itself in `triggers.js:103`), "another … dies / leaves / attacks" (`?oth`), 122 "Sacrifice another …" costs (`&S!…!o`) and 15 "return another target … card from your graveyard" all exclude the card itself.

- **"Other target" on permanents (2026-12-30, `main` 24.34):** 234 permanents with "another / other target …": all exclude themselves (`oth`, the `o` field of `k`, fights through `F,S`, `no#sid`), except R75 and R76. Sample of 16 of the 219 newly automatic cards since 24.30 read in full, all right.

- **Player-level statics (2026-12-29):** "you have hexproof" (`phx`), "no maximum hand size" (`M`, players `M,A`), "you can't lose the game" (`ncl`), "your life total can't change" (`lkt`) right.

- **Equipped / enchanted creature triggers (2026-12-29):** 85 "whenever equipped / enchanted creature attacks / blocks / deals combat damage to a player / dies" use `xk`, `xb`, `xh`, `xd`.

- **Player restrictions (2026-12-29):** "players / your opponents / each player can't gain life, cast more than one spell, cast spells …, activate loyalty abilities" use the right side (`ngl,O` / `ngl,A`, `one,,A`, `nc` for opponents by default, `nolo` for everyone).

- **Dies and leaves (2026-12-29):** 470 "when ~ dies / is put into a graveyard from the battlefield" lines use `dS` (or `dA=` / `dY=` for "~ or another …"), 69 "leaves the battlefield" use `lv`, "put into a graveyard from anywhere" adds `pgs`.

- **Damage trigger kinds (2026-12-29):** 229 "deals combat damage to a player / an opponent" use `h`, "deals damage to a player" uses `dpS`, "deals combat damage to a creature" `hcr`; the exception is R74.

- **"That player" in opponent triggers (2026-12-29):** "whenever an opponent / a player casts, draws, discards …, that player …" effects use the acting player (`P`, `X`).

- **Damaged player (2026-12-29):** the other "deals combat damage to a player, that player …" effects (about 45) use `X`, the damaged player; R73 lists the eight that do not.

- **Own attack and block triggers (2026-12-29):** about 620 "whenever ~ attacks / blocks / becomes blocked (by a creature) / attacks and isn't blocked / attacks alone" lines use the matching key (`k`, `bk`, `bl`, `bb=`, `ubk`, `?al`).

- **Turn-limited triggers (2026-12-29):** 60 "This ability triggers only once each turn" lines carry `o1`; 36 "whenever you / a player / an opponent casts their first / second spell each turn" use `c2=`, `cA2=`, `cA2=opp`, `?sp1`.

- **Long-text sample seed 2024 (2026-12-29):** 10 of the 50 automatic cards with the longest texts read in full (Last Stand, Jodah, the Unifier, Chandra, Awakened Inferno, Path to the World Tree, Valakut Exploration …), all right.

- **Activation timing (2026-12-29):** every "Activate only during your turn / during your upkeep / before attackers are declared / once each turn" ability carries its condition (`?my`, `?uky`, `?beforeAttack`, `?o1`, combined with `&o1`).

- **Returns from the graveyard by its own ability (2026-12-29):** all 75 "{cost}: Return ~ from your graveyard to your hand / the battlefield" abilities are activated from the graveyard (`g…|`).

- **Copy spells and granted shroud (2026-12-29):** the 25 automatic "copy target / that spell or ability" cards use `cs` or their own ops (Strionic Resonator `sr`, Zada `spc`, Agrus Kos `spa`); 51 "gains / has shroud" grants carry `9` (Arcane Lighthouse through `nh`).

- **Sample seed 777 (2026-12-29):** 14 cards read in full (Eradicate, Linvala, Shield of Sea Gate, Sigil Blessing, Dance of the Manse, Pit Imp …), all right. Adventure halves are rows of their own (`>Stomp`) and are part of every check above.

- **Numeric filters (2026-12-29):** 335 "… with mana value / power / toughness N or less / or greater" lines carry exactly the right filter (`ltN+1`, `mvN`, `plN+1`, `pwN`, `tqN+1`, `tgN`, as read by `costHit`).

- **Enters with counters (2026-12-29):** 196 "~ enters with N counters" lines carry the right number (`N:e,N`, kicker `N?kik:e,N`, converge, spent-colour conditions).

- **Phase owners (2026-12-29):** about 800 "at the beginning of your / each / each player's / each opponent's / the upkeep / end step / draw step" lines use the matching key (`u`, `z`, `uA`, `zA`, `zO`, `dr`, `drA`); the 30 "sacrifice ~ unless you pay" cards carry the exact cost in `N:up`.

- **Tap and untap (2026-12-29):** about 300 "tap / untap all / each / target …" lines: side (`tpo` opponents, `,A` everyone, `opp`, `mine`), "another" (`oth`), "up to N" and freeze right.

- **Sample seed 31337 and land searches (2026-12-29):** 12 multi-ability cards read in full (Liliana, Dreadhorde General, Ragavan, Battle of Hoover Dam, Island Fish Jasconius …), all right. 120 "search your library for N … land cards, put them onto the battlefield (tapped)" lines: number and tapped state right (`R,N,b,…,u` untapped); Gaea's Balance and Myriad Landscape through their own ops.

- **Cost changes (2026-12-29):** 99 "… spells you cast / your opponents cast / spells cost {N} less / more" lines: amount, sign and side (`Y`, `O`, `A`) right.

- **"Creatures your opponents control …" (2026-12-29):** 29 lines hit only opponents: Archetypes and Melira through `los` (read per controller in `characteristics.js`), "enter tapped" through `tto` (`foes`), Linvala through `nca`, sweep-pumps through `W,…,O`.

- **"Unless … pays" and lords (2026-12-29):** 97 "unless its controller / that player pays" lines all carry the payment (`C,…,N`, `tx`, `atx`). 580 "[Type]s get / have" lines: every lord without "you control" has the side `A` except R61 (Goblin King, Elvish Champion); every `A` lord names all players in its text.

- **Spell-type cast triggers (2026-12-29):** about 190 "whenever you cast a noncreature / instant or sorcery spell" lines carry the right filter; the 20 magecraft cards ("cast or copy") use `mg`.

- **Impulse draw (2026-12-29):** 85 "exile the top N cards of your library, you may play them …" lines: number and play window (this turn, until the end of your next turn `n`, until your next end step `e`) right; free casts (Golos, Narset) through `xpl`.

- **Flicker (2026-12-29):** about 55 "exile target …, then return it" lines: immediate returns `e,N` / `rbi` (tapped `rbi,t`), returns at the beginning of the next end step `K,…,x,…,E`, filters (another, you control, non-Angel) right.

- **Defending player (2026-12-29):** about 25 "defending player loses / discards / mills / sacrifices / gets poison" lines all aim at the defending player (`F`).

- **Mana colours (2026-12-29):** 973 "{T}: Add …" lines against the mana column: colours right, filter lands (`WUBRG:1-1:C`), desert lands with "pay 1 life" (`p`), Spire of Industry's artifact condition (`N:mq`) and "any combination of" sources included.

- **+1/+1 against -1/-1 counters (2026-12-29):** 1,599 cards mentioning counters: no sign mix-ups (costs "put a -1/-1 counter on ~" are `&n!1`, persist-style returns carry `-`).

- **"non…" filters (2026-12-29):** 828 "nonblack / nonartifact / nontoken / nonbasic / non-[type]" words all appear in the data filters (Blood Moon and Magus of the Moon through `bmn`).

- **Granted keyword letters without their word (2026-12-29):** apart from R70 and R71 every granted letter matches a keyword in the text; the rest are false alarms (`X9` for shroud, `7j` for "can't attack or block", filters such as `Red` or `hand`). Own landwalk keywords (42) right.

- **Keyword letters without their word (2026-12-29):** every own keyword letter of an automatic card is named in its text, except R67 and R72; "whenever ~ deals damage, you gain that much life" is encoded as lifelink (Exalted Angel, Doubtless One, Phantom Nishoba), which plays the same. A few Oracle texts in `ora.json` lack a keyword line the card has (Kraul Whipcracker's reach, Skystrike Officer's flying), so the data is right there.

- **Temporary keyword grants (2026-12-29):** 1,190 "… gains [keywords] until end of turn" lines carry every keyword letter, except R70 and R71; threaten effects give haste through `S,…,e`.

- **Static keyword grants (2026-12-29):** 128 "[type] creatures you control (get +N/+N and) have [keywords]" lines grant every keyword letter, except R70.

- **More keyword mechanics (2026-12-29):** riot (10, except R69), evolve 16, mentor 14, extort 13, unleash 14, training 8, enlist 9, daybound 26, saddle 22, disturb 18, ascend 17, exploit 17, backup 19, casualty 10, mobilize 10, plot 23: encodings consistent.

- **Static restrictions on players (2026-12-29):** "your opponents / players can't gain life" (`ngl,O/A`, Skullcrack and Call In a Professional `pst,A,z`), "can't cast spells" (Silence `ncO`, Kutzil only during your turn `?my`, Brisela `nc,lt4`), opponents' spells cost more (`c,,N,O`), attack taxes (Propaganda, Ghostly Prison, Sphere of Safety `atx`), Yasharn, The Immortal Sun: right.

- **"Can't block this turn" (2026-12-29):** 44 lines: one target `nbl,1`, up to N targets `nbl,N`, groups `nbA,O/A,filter` (opponents' creatures, monocoloured, nonartifact, without flying) right.

- **Impulse digs (2026-12-29):** 34 "Look at the top N … you may reveal a [type] card … put it into your hand, rest on the bottom" lines (`dg,N,K,hand,bot,filter`): N, how many, zone and type filter right.

- **Player side of draw, discard, mill, life (2026-12-29):** 39 "each player / each opponent …" (`A`/`O`) and 203 "target player / target opponent …" (`T`/`To`) lines right; variable amounts (counters, domain, kicker, colours spent, creature counts) included.

- **"Twice" effects (2026-12-29):** proliferate/investigate twice, twice that many, twice X and "no more than twice each turn" (about 40 lines) right, except R68. Angel of Suffering's "mill twice that many" is `N:S` in `zones.js`.

- **Proliferate (2026-12-29):** all 68 automatic proliferate cards have the op once per mention, except R68.

- **Counter-placed triggers (2026-12-29):** 21 "Whenever one or more +1/+1 counters are put on …" lines: self `pcs`, other `pco`, any of yours `pc=…`, type filters and "only once each turn" `?o1` right. Played: Fathom Mage draws one card per counter (two counters, two cards, `D,@`), Basking Broodscale makes one Spawn per event.

- **{X} in activation and cycling costs (2026-12-29):** 55 abilities with {X} use x in their effect; X-cycling passes X to the cycle trigger. Played: Shark Typhoon cycled for X=3 makes a 3/3 Shark, Rampaging War Mammoth for X=2 destroys two of three artifacts.

- **Draw and discard triggers (2026-12-29):** 125 lines: second card each turn `w2` (55), you draw `wd`, an opponent draws `wO`, any player `drA`, you discard `wx`, an opponent discards `wxO`; Necropotence's "exile that card" is `N:dx`. Right.

- **Sacrifice triggers (2026-12-29):** 67 "Whenever you / a player sacrifices a … " lines: side (`X` you, `XA` any player), type (Clue, Food, Blood, Treasure, land, artifact, token, coloured creature) and "another/other" (`?oth`) right.

- **Own-creature pumps (2026-12-29):** all 59 spells "target creature you control gets/gains" restrict to own creatures (`mine`); Mother of Runes, Gods Willing, Benevolent Bodyguard (`pc`) and Zack Fair are own-only, right.

- **Filtered enter/die triggers (2026-12-29):** 147 "Whenever a nontoken / legendary / token / [type] creature or permanent (you control) enters / dies" lines carry their filter in the trigger key; Koth's Mountain trigger lives in its emblem.

- **Random sample of 14 cards with three or more ability lines (seed 90210, 2026-12-29):** all match (Sarkhan Unbroken, The Earth Crystal, Ajani Wise Counselor, The Shattered States Era, Darigaaz's Charm, Trigon of Mending, Selesnya Charm, Domri Rade, Surge Mare, Utopia Mycon, Conspicuous Snoop, Goblin Sharpshooter, Founding of Omashu, Baleful Beholder).

- **Intervening-if triggers (2026-12-29):** 490 "At the beginning of … / When… , if …," lines: all carry their condition (`?…`), or the condition is built into the effect (Damia's difference, Ingenious Prodigy's counter cost, Sigil Captain's and Samut's filters, Narcolepsy tapping an untapped creature). "Until your next turn" (4 cards, `pst,…,n`) right.

- **Reanimation (2026-12-29):** 157 "return target … card from your/a graveyard to the battlefield" lines (`J,N,Y/A,filter,t`): count, whose graveyard, type and mana-value filter, "tapped" right, modal cards included.

- **Graveyard exile (2026-12-29):** 65 lines: one card `G,1` (with type filter for creature/artifact cards), target player's graveyard `G,P`, all graveyards `G,A`, each opponent's `G,O`: right, modal cards included.

- **Fight and bite (2026-12-29):** 42 "deals damage equal to its power to target …" lines: one-sided bites against creatures you don't control are `F,C,,1` or carry `O`, "another target creature" has no side, right; Domri's Ambush is correctly not automatic.

- **Looting and gaining control (2026-12-29):** "draw N, then discard M" and "discard N, then draw M" (149 lines) right. "Gain control of target …" (about 75): duration right everywhere (until end of turn `e`, for as long as you control ~ `c`, as long as ~ remains on the battlefield `b`, while ~ remains tapped `wt,s`, permanent), target kinds and filters right. Nit: Sorin, Ravenous Neonate's -6 does not make the creature a Vampire.

- **Team bonuses "[Type/kind] creatures you control get +N/+N" (2026-12-29):** 104 lines, lords, "other creatures", attacking, untapped, multicoloured, commander creatures, level-up stages and one-shot team pumps (`S:B`, Battle Frenzy, Vampiric Fury, Run): amounts, filters and side right, Crescendo of War's attackers on both sides and own blockers included.

- **Ability words with a condition (2026-12-29):** threshold 75, delirium 57, raid 35, metalcraft 29, morbid 25, revolt 17, ferocious 17, coven 15, hellbent 14, corrupted 12, spell mastery 11, descend 13, formidable 10, max speed 8, celebration 8, valiant 8, fateful hour 6, survival 6: each carries its condition (`?gy7`, `?del`, `?rd`, `?ctl`, `?die`, `?rvt`, `?cov`, `?h0`, `?opz`, `?gyc`, `?tpw`, cost `m` …); triggers such as landfall, constellation and alliance need none.

- **Kicker conditions (2026-12-29):** all 146 automatic kicker and multikicker cards that refer to being kicked have a condition (`?kik`, `?^kik`, `kk` amounts, `k12/6`), Sphinx of Lost Truths "wasn't kicked" and Chun-Li's own op included.

- **Living weapon (16) and For Mirrodin! (9), played (2026-12-29):** Batterskull's Germ is 4/4 and equipped, Barbed Batterfist's Rebel 3/1, Glimmer Lens's Rebel 2/2: right.

- **Aura targets (2026-12-29):** "Enchant creature / land / player / creature you control / permanent / Forest / creature with …" (about 690 Auras, `N:K,…`): target kind, filter and side right (Betrayal and Captured by the Consulate `O`, Threads of Disloyalty `lt3`, Runner's Bane `pl4`).

- **All keyword lines against the keyword letters (2026-12-29):** 30 keywords with a clear letter (flying 1,813, trample 531, vigilance 350, haste 331 …): every automatic card has its letter, except R67 and the level-up and station cards, which get their keywords per level (`N?lvl!…`, `stn,N,…`), right.

- **Keywords with a number or a letter (2026-12-29):** bushido (26), toxic (23), soulshift (25), bloodthirst (19), modular (18), renown (13), rampage, afflict, graft, annihilator (9 each), exalted (30), dethrone, battle cry; letters for shadow (`5`), horsemanship (`6`), fear (`8`, except R67), infect (`n`), wither (`o`), flanking (`h`), intimidate (`i`), skulk: right.

- **Hand costs with a type (2026-12-29):** "exile a [colour] card from your hand" (Force of Will and the other Forces, Fury, Snapback …, `&H!Colour!N`) and "reveal a [type] card from your hand" (creatures `&V!Type!1`, lands `N:t,h/Type`), 44 lines: type and count right.

- **Tap and self-sacrifice in costs (2026-12-29):** "Sacrifice ~" in an activation cost (608) and {T} (1,880): right; the lines not in the rules column are mana abilities, whose mana column taps by default and has `s` for "Sacrifice ~" (Lotus Bloom, Chromatic Sphere, Generator Servant, Treasure-like artifacts).

- **"Remove a counter" costs (2026-12-29):** Scholar of New Horizons uses `&c!1` (any counter on a permanent you control), right. Nit for nine cards: "Remove a counter / two counters from this creature" is narrowed to one kind: -1/-1 for Brambleback Brute, Burdened Stoneback, Gnarlbark Elm, Hovel Hurler, Loch Mare, Moonlit Lamenter, Reaping Willow (`&C!N!m1`), +1/+1 for Hexavus and The Duke (`&C!1!p1`). It only matters when another kind of counter is on them, e.g. after proliferate.

- **Random sample of 16 cards with two ability lines (seed 4242, 2026-12-29):** all match (Spitfire Handler, Workhorse, Emerald Charm, S.H.I.E.L.D. Spy Kit, Rockface Village, Firecannon Blast, Rocksteady, Zealot's Conviction, Joraga Warcaller and others). Nit: Moonlit Lamenter's cost "Remove a counter" is `&C!1!m1`, so only a -1/-1 counter pays it.

- **Self restrictions (2026-12-29):** "enters tapped" on nonlands (33), "doesn't untap during your untap step" (29, `e`), "can't block" (44, `j`), "can block only creatures with flying" (9), "attacks each combat if able" (37, `A`) except R66.

- **Death returns (2026-12-29):** creatures returning to hand on death (`i`, 7), God returns (`nes`), and Auras returning the enchanted creature (`xd:rbi`, 12): controller (`y` / `o`), tapped and counter options right.

- **`tools/trigger-check.js` on `main` 24.30 (2026-12-29):** 20,008 automatic cards, one hit (Vaultborn Tyrant), a false positive: `dY=nontoken.Creature?^oth` is "this card only". Creatures with "Whenever a creature you control enters" (not "another"): only Sigil Captain, whose 1/1 condition never matches itself.

- **Self in death and enter triggers (2026-12-29):** played Soul Warden (not for itself), Pitiless Plunderer (not for itself), Blood Artist, Zulaport Cutthroat and Midnight Reaper (for themselves, without double triggers); "Whenever another … dies" (84 lines) has `?oth` except R65.

- **Random sample of 16 cards (seed 777123, 2026-12-29):** all match (Skyward Eye Prophets, Winter, Mikaeus the Unhallowed, Base Camp, Norn's Choirmaster, Blightwing Bandit, Champion's Helm, Fleecemane Lion, MACH-1, Sigil Tracer and others); the search for cards with two separate once-per-turn abilities found E14.

- **Spell-count keywords (2026-12-29):** cascade (27, `cs:dc,MV-1` matches each card's mana value), discover N (2), storm, prowess (67, Ruric Thar's double prowess +2/+2), "your second/third spell each turn" (30): right.

- **Protection staples (2026-12-29):** Heroic Intervention, Teferi's Protection (`pst,Y,le,n`: life can't change and protection from everything until your next turn, all your permanents phase out), Boros Charm, Flawless Maneuver, Akroma's Will, Clever Concealment, Tamiyo's Safekeeping, Blossoming Defense, Swiftfoot Boots, Lightning Greaves, Darksteel Plate, Mother of Runes: right.

- **Additional casting costs (2026-12-29):** "As an additional cost to cast this spell, sacrifice / discard / exile / pay X life …" (164): right (`N:ac`, `N:xlf`).

- **Typed costs (2026-12-29):** "Sacrifice …" (542), "Tap N untapped …" (131), "Exile … from your graveyard" (53), "Return … you control to its owner's hand" (23): type and count right; only discard costs are wrong (R64). Nit: Jarad, Golgari Lich Lord's "Sacrifice a Swamp and a Forest" is `&S!Swamp/Forest!2`, so two Swamps would also pay it.

- **Board wipes played (2026-12-29):** Wrath of God, Damnation, Vanquish the Horde and Blasphemous Act leave the indestructible Darksteel Myr; Cyclonic Rift (one permanent you don't control), Austere Command (two modes), Merciless Eviction: right. AI note: with a small board the computer casts Farewell with only "exile all graveyards", because `evaluation.js` scores a wipe mode only above `d>7`; not a rules error.
- **Game Changer list (59 cards, 35 automatic):** read against the text; only R64 (Survival of the Fittest).

- **Played through the stack (2026-12-29):** Path to Exile (owner gets a tapped Plains), Beast Within (owner gets a 3/3 Beast), Generous Gift (owner gets a 3/3 Elephant), Chaos Warp (shuffled in, top card revealed and put onto the battlefield if it is a permanent), Swords to Plowshares (owner gains the life). "Unless that player pays" taxes on counterspells (43) right; Smothering Tithe and Esper Sentinel use `tx`; Rhystic Study is correctly not automatic.

- **Cost modifiers (2026-12-29):** "… spells (you cast / your opponents cast) cost {N} less/more to cast" (104 lines, `N:c`): amount and side right (Thalia and Glowrider tax everyone).

- **Mode counts of all automatic modal cards (2026-12-29):** choose one (249), one or both (34, `mx,2`), two (17), three (6, `mx,3,r`), one or more (7), entwine (17, `mx,e`, Tooth and Nail `mx,k`), escalate, "choose up to N" and Season of Gathering's pawprints: right, except R63 (Klauth's Will).

- **Commander conditions (2026-12-29):** lieutenant (11, `?cmd`), "if you control a commander, you may cast this spell without paying its mana cost" (5, `N?cmd:aw,0|`), Biowaste Blob, and the Will cards (`N:mx,c`) except R63.

- **Heroic and "spell that targets a creature (you control)" (2026-12-29):** heroic (46, `hr`) and the 20 cast triggers with a target filter (`stg!Creature`, `!Y` for "you control"): right.

- **Activation restrictions (2026-12-29):** "Activate only once each turn" (63, `o1`), "only during your turn" (23, `my`), boast (13, `?atd&o1`), exhaust (14, `N:limit,…,exhaust`), "only if you control …" (55, incl. the ten Verge lands: `N:mq,…,B` gives only the fallback colour without the land type).

- **Ward and upkeep mechanics (2026-12-29):** ward costs (70), echo (45), cumulative upkeep (25), vanishing (13), fading (10), suspend count and cost (34): right.

- **Sample of 14 long cards (four or more sentences, 2026-12-29):** all match, among them The Needs of the Many, Constable Odo, Lupinflower Village (restricted {W} turns into {C}), Akki Battle Squad, Fallaji Archaeologist, The Key to the Vault. Nit: Enthralling Victor's control effect does not say "an opponent controls" (`S,c,e,Creature.pl3`), so a human may pick their own creature, which changes nothing.

- **Edicts (2026-12-29):** "each opponent / each player / target opponent sacrifices N …" (43 lines): side, number and card type right.

- **Counterspells (2026-12-29):** "Counter target (noncreature / creature / instant or sorcery / artifact …) spell (unless its controller pays {N})" (271 lines): kind and tax right; the 16 not matched directly are taxes "for each …" (`g`, `domain`, `vU`, party), Siren Stormtamer's own `ctx` and granted or token abilities.

- **Removal targets (2026-12-29):** "Destroy / Exile / Return to hand target … (nonland permanent, artifact or enchantment, creature an opponent controls, …)" (955 lines): card types, mode and side right; the 12 not matched directly are type lists with extra filters (Atraxa's Fall, Ray of Ruin, Vraska's Contempt), granted abilities and Firja's Retribution's own power check.

- **Token counts (2026-12-29):** "create N … tokens" (1,574 lines): count right; the 44 not matched directly are "a number of … equal to" / "for each" counts (`vB`, `tc`, `fo`, `domain`, …) and emblems.

- **+1/+1 counter amounts (2026-12-29):** "put N +1/+1 counters on ~ / it / target creature (you control) / each (other) creature you control" (about 900 lines): amount and side right; the lines not matched directly are counted amounts ("for each Elf", domain, power, votes), "each other" (`O`), the entering creature (`J`) and Emergent Sequence's own `fractal`.

- **Life amounts (2026-12-29):** "you gain N life" (861), "you / each opponent / target player / its controller … lose N life" (about 430) and the other sides: amounts and sides right; the lines not matched directly are token abilities (Pest, Banana), granted abilities and counted amounts.

- **Damage amounts (2026-12-29):** "deals N damage to any target / target creature / each opponent / each creature / target opponent / you …" (about 1,120 lines): amounts right; the lines not matched directly are kicker amounts (`k4/2`), counts (`gCreature`, `nSwamp`), granted and token abilities, painlands and coin flips, all right.

- **Amounts (2026-12-29, `main` 24.30):** scry N (262), surveil N (158), mill N (141), "you draw N" (1,559; the 55 not matched directly are delayed draws `nu`, granted abilities `@`, "instead" and reveal-then-draw rules, all right).

- **Monstrosity (21) and adapt (18) (2026-12-29):** numbers and X right.

- **Hand abilities (2026-12-29):** ninjutsu and commander ninjutsu (26, `N:nj`), channel (29), landcycling and typecycling (52), transmute (10): costs right.

- **Keywords with a number (2026-12-29):** afterlife (9), fabricate (15), bloodthirst (19), backup (19, `bku,N`), amass (14, number and type), mobilize (9), training, exploit, myriad (`&`): right.

- **Played (2026-12-29, `main` 24.30):** persist (Kitchen Finks comes back 2/1 and gains life again, not a second time) and undying (Young Wolf 2/2, not a second time); bestow (Boon Satyr makes Grizzly Bears 6/4, after the Bears die it is a 4/2 creature).

- **Second random sample of medium cards (2026-12-29, 18 of 8,857 with two to four rules):** Esper Sojourners, Circle of the Land Druid, Castle Vantress, Riftwing Cloudskate, Malevolent Whispers, Skyknight Squire, Nightblade Brigade, Take Flight, Ponyback Brigade, See the Unwritten, Longtusk Cub, Sicarian Infiltrator, Warrior's Stand, Daring Escape, Twisted Experiment, Komainu Battle Armor, Migrating Ketradon, Chronomancer: all match (Komainu's reconfigure is equip, see E12 for its timing).

- **"Target creature (you control) gains … until end of turn" (2026-12-29):** 65 lines, keywords and side right (shroud is `X9`).

- **"Can't be countered" (2026-12-29):** all 46 automatic cards with the sentence have the keyword `U`.

- **Restricted mana (2026-12-29):** all 56 automatic cards with "Spend this mana only …" carry the restriction (`N:mrs`, `N:cct` or `M,…#filter`).

- **Vehicles and alternative costs (2026-12-29):** crew values (115), convoke (67), delve (17), improvise (14), affinity (53), madness (48), foretell (29), bestow (29), evoke (27), disguise (25), plot (23), dash (20), blitz (10), spectacle (8), surge (8): keyword present and cost right.

- **Sagas (2026-12-29):** all 58 automatic Sagas have exactly the chapters of their text (`C1` … `C6`, also "III, IV —").

- **Random sample of complex cards (2026-12-29, five or more rules each, 15 of 173):** Icatian Moneychanger, Primal Command, Cryptic Command, Sudden Demise, Profane Command, Galadriel, Light of Valinor, Coralhelm Commander, All Suns' Dawn, Elder Gargaroth, Sword of Sinew and Steel, Wistfulness, Austere Command, Sword of Fire and Ice, Lighthouse Chronologist, Gemcutter Buccaneer: all match. Gemcutter Buccaneer played: one Treasure for itself, two more when Brazen Freebooter enters (its own and Gemcutter's).

- **End-step returns and sacrifices (2026-12-29):** "At the beginning of the end step, sacrifice / return ~" (Ball Lightning and 11 more `zA:ss`, Archwing Dragon and 6 more `zA:i`) and "your end step" (`z`): right.

- **Life triggers and tapped tokens (2026-12-29, `main` 24.30):** "Whenever you gain life" (64, `lg`, also with a cost like Searing Meditation), "whenever an opponent loses life" (`olz`), "you lose life" (`ll`); tokens "tapped and attacking" / "tapped" (72 cards, flags `a` / `t`, also nested in granted triggers like Launch the Fleet): right.

- **Activation limits written in the rules text (2026-12-29, `main` 24.30):** "only once each turn" (64, `o1`), "only during your upkeep" (23, `uky`), "only during your turn" (52, `my` or `beforeAttack` with "before attackers are declared"), combined limits (Gutterbones, Licia, Snowslope Hunter): all present. Limits that only stand in reminder text are R62 and E12. Kicker costs (146), flashback (145), unearth (44), disturb (18), retrace (15), embalm (13), eternalize (7), escape (7): all costs right. "Enters with N +1/+1 counters" (105): right.

- **"… you control get +N/+N and gain … until end of turn" (2026-12-29, `main` 24.30):** 161 lines (`B`): amount, keywords (also fear), type, "other" and attacking filters right.

- **Static "… get +N/+N (and have …)" (2026-12-29, `main` 24.30):** 275 lines ("creatures you control", "other Elves you control", "all Merfolk", "creatures your opponents control get -N/-N", tokens, colors, type lists like Spider-Ham's): amount, keywords, "other" and side right except R61.

- **Discard and weakening (2026-12-29, `main` 24.30):** "target player / target opponent / each opponent / each player discards N" (about 120 lines): side and amount right, also "for each Swamp", domain and kicker amounts. "Target creature gets -N/-N until end of turn" (241 lines, 203 matched directly, the other 38 read): amounts and X (devotion, party, cards in graveyard or hand, life gained, sacrificed creature's power) right; Raffine's Silencer's `tp` takes the dying creature's power (applied with power 3: Craw Wurm 3/1). -1/-1 counters on a target (33): right.

- **"Return target … card from your graveyard to your hand" (2026-12-29, `main` 24.30):** 303 lines, the type filter of `h` matches the text (also modal `!h`, "and up to one target …", historic, multicolored, Ugin planeswalker, "mana value 4 or greater" played with Damage Control Crew), except R59. "You choose a … card from it": 34 of 39 right, the rest is R60.

- **Damage prevention (2026-12-29, `main` 24.30):** standing prevention (`N:sd`: "prevent all / N / combat / noncombat damage", 25 lines) has the right amount; fogs ("prevent all combat damage that would be dealt this turn", 13 cards with `V`) and the restricted fogs (Fog of War, Vine Snare, Tanglesap, Harmless Assault, Galadhrim Ambush with `psh`, Songstitcher with `nby`) carry the text's filter.

- **Rerun on `main` 24.30 (2026-12-29):** creature tokens (764 descriptions, also nested `O@1@ID` in delayed death triggers and emblems), every operation of the 18,460 automatic cards implemented (483 operations), activated ability costs (3,077): no new defects.

- **Cards that became automatic since 24.12 (2026-12-29, `main` 24.30):** 769 cards are automatic on `main` that weren't on `card-learning` of 24.12; 30 random ones read in full (Hammer of Bogardan, Resilient Roadrunner, Humble Defector, Llanowar Augur, Tidal Visionary, Echoing Truth, Patron of the Vein, Vernal Sovereign, Sandstorm Crasher, Hunted Ghoul, Searing Blood, Emmara Tandris, Vanishing, Sphere of Purity, Ajani Goldmane, Cyclops Tyrant, Ravenous Gigamole, Saurian Explorer, Soul-Guide Lantern, Hedron-Field Purists, Domri Rade, Surreal Memoir, Falcon, Zimone, Battle of Hoover Dam, Koth, Frostcliff Siege, Misstep and their tokens and emblems 794, 800, 819, 829, 852, 899): all match. Echoing Truth played: aimed at an opponent's Grizzly Bears, all three Bears (also the caster's) go back.

- **"Activate only as a sorcery" (2026-12-29, `main` 24.30):** 263 of 265 automatic cards carry `?srs` on that ability, also inside granted abilities (Mindwhip Sliver, Skygames, The Odd Acorn Gang) and on the Mercenary token 799 that 14 cards create; the two others are R58.

- **Random sample of medium cards (2026-12-29, `main`):** 15 automatic cards with 90 to 220 characters of text read in full (Spike Colony, Woodland Wanderer, Elderfang Ritualist, A-Stimulus Package, Rocky Tar Pit, Aethertide Whale, Feed the Swarm, Demon of Death's Gate, Rogues' Gallery, Zephyr Boots, Ojutai Soul of Winter, Sulfurous Blast, Jor Kadeen, Valiant Veteran, Razaketh): all match. Jor Kadeen played: with two equipped creatures it attacks as a 4/2 and draws.

- **Other players drawing (2026-12-28, `main`):** 47 "target player / each player / each opponent draws N" have the right side and amount.

- **Life loss side and amount (2026-12-28, `main`):** 285 "each opponent / target player / target opponent / you / each player loses N life" match `L,N,O|T|Y|A` (X amounts are computed codes such as Gray Merchant's `vB`; "you" inside an Aura's granted upkeep ability is the enchanted creature's controller `X`).

- **Destroy, exile and bounce modes (2026-12-28, `main`):** 410 "destroy target …" are `K,…,d`, 96 "exile target …" `K,…,x`, 76 "return target … to its owner's hand" `K,…,h` (or `k` for a permanent you control).

- **Counters versus temporary pumps (2026-12-28, `main`):** 306 "put a +1/+1 counter on target creature" use `P`, 287 "target creature gets +N/+N until end of turn" use `p` (four land Auras grant it nested as `p@…`). Equip restricted to legendary creatures is `at,leg` (Blackblade Reforged, Excalibur).

- **Library searches (2026-12-28, `main`):** 44 "search for a [land type] or [land type] card" contain both types; 108 typed tutors (creature, artifact, instant, Equipment, Aura, a creature type …) carry their type.

- **Equip and cycling costs (2026-12-28, `main`):** all 311 equip and 296 cycling costs are in the data; the 43 cards with one basic landcycling search the right type (R56 has the five with two).

- **Attack triggers (2026-12-28, `main`):** "whenever ~ attacks" (476, `k`), "a creature / a [Type] you control attacks" (`k=`), "another creature you control" (`k=…?oth`), "one or more [Type] you control attack" (`k2`, with `atf!Type` where typed, e.g. Prodigy's Prototype), tokens (`kp=`).

- **More trigger families (2026-12-28, `main`):** "whenever you gain life" (58, `lg`), "you draw a card" (31, `wd`), "an opponent draws" (11, `wO`), "you discard" / "an opponent discards" (`wx` / `wxO`), "you cycle" (22: `cy`, or `wx` only where the text says "cycle or discard"), "you sacrifice" (43, `X`), "becomes tapped" (25, `bt`), scry and surveil, landfall (148: `n` for yours, `nA` for any land), "+1/+1 counters are put on" (25: `pcs` itself, `pc=` yours, `pco=` another; except R55).

- **Mana of creatures and artifacts (2026-12-28, `main`):** 244 "{T}: Add …" cards have the right colors and amounts (two or three of one color, any combination, the chosen color, Relic of Sauron's {U}/{B}/{R}).

- **Mana of lands (2026-12-28, `main`):** for 797 automatic lands the colors of "{T}: Add …" (and basic land types) match the mana field or a costed mana ability `M,…` (Aether Hub, Phyrexian Tower, storage and depletion lands, "{C} or one mana of the chosen color" gates).

- **Lands that enter tapped (2026-12-28, `main`):** 319 "enters tapped." lands have `t`, 337 without the sentence don't; all 105 "enters tapped unless …" carry the condition `N:t,…` (basic land, life 13 or less, legendary creature, two or fewer other lands, two or more opponents, the named land types: 25 checked one by one).

- **Loyalty costs (2026-12-28, `main`):** the [+N] / [−N] costs of all 45 automatic planeswalkers match (Sarkhan, Fireblood and Quintorius put "you may discard a card. If you do …" into the cost `~|&D!1`).

- **Mana costs of activated abilities (2026-12-28, `main`):** all 2,930 "{…}: …" costs on automatic non-planeswalker cards are in the data (hybrid as `(WB)`, ten as `(10)`, X mana abilities in the mana field).

- **Named artifact tokens (2026-12-28, `main`):** "create … Treasure / Food / Clue / Blood / Map / Powerstone / Lander / Junk / Gold" (235 places) all create the right token (Treasure 45, Food 44, Clue 33, Blood 3, Map 152 …), also inside votes (Tivit) and parley (Storm Fleet Negotiator).

- **Creature tokens (2026-12-28, `main`):** 742 "create … P/T color Type creature token(s) with …" descriptions compared with the token data (power, toughness, colors, types, keywords): all match, counting those made by `ox` (X/X Sharks, Urabrask's Forge's X/1 with haste), nested `O@…` (Launch the Fleet, Lieutenants of the Guard) and Kalitas's replacement. Minor: Siege-Gang Lieutenant (token 76) and Loyal Apprentice (756) give their tokens haste for good instead of until end of turn; it only shows if control of the token changes.

- **Every operation used by an automatic card is implemented (2026-12-28, `main`):** of the 444 operations in the rules of the 18,205 automatic cards, all but four appear in `src/engine/`; `ltop` (look at the top card) and `wsp` (Warped Space) are handled by the interface, `nbd` is the Nightbound marker (the turn back hangs on the front face's `dbd`), and Blood Moon's `bmn` works (played: Command Tower and Dimir Aqueduct then give {R} only).

- **Protection, ward and landwalk inside keyword lists (2026-12-28):** after a comma, 50 of 51 protections (R53 is the other), all 73 ward and all 42 landwalk entries are in the data. "Hexproof from …" is E10 / R54.

- **Random sample of long cards (2026-12-28):** 20 automatic cards with three or more text lines, read in full (Glint Raker, Deep Forest Hermit, Dream Eater, Lupinflower Village, Zacama, Archon of Absolution, Mayhem Patrol, Restless Ridgeline, Ob Nixilis the Ascended, Immersturm Predator, Specter's Shroud, Workshop Warchief, Michiko's Reign of Truth, Daredevil's Billy Club, Aethersphere Harvester, Aven Riftwatcher, Oathsworn Knight, Azusa's Many Journeys, Postmortem Professor, Basri's Lieutenant): 19 match, Basri's Lieutenant is R53.

- **Dies and leaves triggers by type (2026-12-28):** "whenever a creature / [Type] / artifact you control dies or is put into your graveyard" use `dY=` (yours), `dA=` (any), `pgY=` (artifact put into graveyard), `lb=` (leaves).
- **Two-event triggers (2026-12-28):** "enters or attacks" (44), "enters or dies" (21), "attacks or blocks" (30) and "enters or leaves the battlefield" (7) have both triggers.

- **Emblems (2026-12-28):** the two automatic emblems match their text: Elspeth, Sun's Champion (token 737, `N,,2,2,F`) and Tyvar Kell (token 753, haste for the Elf spell and draw two).

- **Keyword abilities with a fixed form (2026-12-28):** prowess (66, `c=nonCreature:b,1,1`; Ruric Thar has it twice), exalted (30, `k=Creature?al:p,1,1`; Order of Sacred Dusk counts its Vampires), cascade (27, `cs:dc`), storm (27, `cs:cq`), bushido (26), toxic (21), modular (18), evolve, living weapon, fabricate, devour, renown, extort, battle cry, rampage, afflict, graft, annihilator, afterlife, dethrone and training all have their form and number.

- **Mana doublers (2026-12-28):** the 7 automatic "whenever you tap a land for mana, add …" cards are `N:g,Swamp,B`, `N:g,,*` (Mirari's Wake) or, on land Auras, `N:xm,WUBRG` / `N:xm,G`.

- **"As long as …" statics (2026-12-28):** all 94 carry their condition (`N?ctl!…`, `N?lvl`, or on the ability itself such as Expedition Diviner's `dS?ctl!Wizard!1!o`).

- **First / second spell each turn (2026-12-28):** "your second spell each turn" triggers are keyed `c2=` / `cA2=` (24 cards), "first" ones carry `?sp1`, `?spn1` or `?fn`.

- **Fight (2026-12-28):** "~ fights target creature you don't control / an opponent controls" is `F,S`, "target creature you control fights …" is `F,C`. Minor: without a side field `F` only offers creatures of other players, so Brash Taunter, Territorial Allosaurus ("another target creature") and Nightfall Predator ("target creature") can't fight one of their controller's own creatures, which the text allows (Brash Taunter does that on purpose). A side field like E8's would cover it. Bite spells ("deals damage equal to its power to target creature you don't control", 60 cards) are the one-sided fight `F,C,,1` and match; but `F` only offers creatures, so the 5 that also allow a planeswalker (Bite Down, Hard-Hitting Question, Master's Rebuke, Stump Stomp, Thrash) can't hit one. Minor, engine: planeswalkers in `F`'s target list when the text says so.

- **Dies and returns itself (2026-12-28):** "When ~ dies, return it to its owner's hand" is `dS:i` (Endless Cockroaches, Immortal Phoenix), the God cycle and Loyal Cathar return at the next end step (`nes`).

- **Mechanic costs (2026-12-28):** the printed cost is in the data for all 449 madness, unearth, bestow, foretell, evoke, buyback, ninjutsu, plot, dash, disturb, entwine, miracle, overload, offspring, embalm, scavenge, squad, blitz, spectacle, surge, eternalize and encore cards. All 113 crew values match (`a|:cw,N`).

- **Kicker (2026-12-28):** all 143 kicker and multikicker cards have the printed cost in `N:kk,…` (`m` for multikicker) and a kicked effect (`?kik`, `#k4/2`, `k12/6`, `kk` counts).

- **Keyword lines of the cards (2026-12-28):** 4,325 pure keyword lines ("Flying, vigilance", "Swampwalk", "Convoke" …, 33 keywords) are in the keyword column; the 30 exceptions are level-up cards (per level, `N?lvl!2!6:B,0,0,1`), Spacecraft (on the station ability, `stn,8,FL`) and Puncture Blast (spell wither). The other way round, no card carries a keyword letter its text does not support: the 7 such cards lack only the keyword line in `ora.json` (Kraul Whipcracker's reach, Skystrike Officer's flying, Siegfried's menace …), and Doubtless One, Exalted Angel and Phantom Nishoba use lifelink for "whenever ~ deals damage, you gain that much life", which plays the same.

- **Can't be countered (2026-12-28):** all 42 "This spell can't be countered" carry keyword `U`.

- **Mana colors (2026-12-28):** 885 "{T}: Add {X} / one mana of any color" abilities have their colors in the mana column or, when they have an extra cost (tap a creature, pay energy, remove a counter), as `a|T&…:M,WUBRG,1`. Delayed flickers ("exile target …, return it at the beginning of the next end step") use `nes`.

- **Exile until it leaves (2026-12-28):** of 61 "exile target … until ~ leaves the battlefield", 58 carry `U` on the exile and 2 a leave trigger `lv:rx` (Hostage Taker, Ossification); played: Banishing Light returns the card when sacrificed. Only Prison Realm lacks it (R51). The 13 "when ~ leaves the battlefield, return the exiled card" all have `lv:rx` (Mechtitan Core links the cards to its token with `mtv`).

- **Dig effects (2026-12-28):** 66 "look at the top N cards, put M of them into your hand / onto the battlefield and the rest on the bottom / into your graveyard" match all four parts (`dg,N,M,hand,bot,filter`); 157 "look at the top N" carry their N.

- **Impulse draw (2026-12-28):** 80 "exile the top N cards of your library, you may play them this turn / until the end of your next turn" match amount and duration (`im,N` / `im,N,,n`, `xp,N,Y,n`).

- **Saga chapters (2026-12-28):** all 52 automatic Sagas have exactly the chapters of their text (`C1` … `C6`, shared chapters such as "III, IV —" written twice).

- **Tapped and attacking tokens (2026-12-28):** 74 "create … tapped … token" carry `t` (copies: `cp,S,,,,,,t`), 19 "tapped and attacking" carry `a` (`ax` when exiled at end of combat, Geist of Saint Traft, Kari Zev); none of the 1,700 plain token makers has either flag.

- **"That player" after combat damage (2026-12-28):** 33 "deals combat damage to a player, that player discards / mills / loses / sacrifices …" hit the damaged player (`X` or `T`), Equipment and Auras through `xh`, Larceny per creature through `Hc=`; Black Widow's "each opponent" is `O`. (Oona's Blackguard is in R13.)

- **Damage target types (2026-12-28):** 398 "any target" (`cpf`), 211 "target creature" (`c`), 45 "target creature or planeswalker" (`cp`), 63 "target player or planeswalker" (`fp`), 22 of 23 "target opponent or planeswalker" and the "target player / opponent" damage (`L,N,T,d`) match; amounts may be counts (`#nSwamp`, `#k4/2`); equipment and auras grant the ability (`N:ga,X,a|T:K@cpf@#1@1@@`). Only Bedazzle is off (R50).

- **Land searches tapped or untapped (2026-12-28):** 117 "put it onto the battlefield tapped" and 35 untapped (fetch lands, Crop Rotation, Fertile Footsteps …) match: `R,N,b` taps unless the fourth field is `u`.

- **Bounce target types (2026-12-28):** 164 "return target creature / nonland permanent / artifact … to its owner's hand" match their type letters (`K,c,…,h`, `K,caep,…,h`); returning one's own permanent uses `k,1,Creature` (with `o` for "another").

- **Keyword grants until end of turn (2026-12-28):** 439 "target creature gains flying / trample / haste … until end of turn" and 193 "creatures you control gain …" carry every keyword letter (`p,0,0,TH`, `B,1,0,1T`); land Auras grant it through their ability (`N:ga,X,a|T:p@0@0@H`), Odric shares through `okw`.

- **"Another" on dies and enters triggers (2026-12-28):** 33 "another creature you control dies" carry `oth`, 36 "a creature you control dies" don't. Enter triggers `n=` never see their own card (played: Champion of the Parish and Corpse Knight entering alone did nothing), so the 98 "another … enters" need no `oth`; of the 50 "a … you control enters", only three are creatures of that type themselves, and for none of them it matters.

- **"One or more" triggers (2026-12-28):** the once-per-event condition `?ob` is on the die, enter and put-into-graveyard triggers that need it (Morbid Opportunist, Baron Bertram Graywater, Moonshadow); "cards leave your graveyard" (`gl`) fires once for two cards (Morbid Plunder); The Gitrog Monster drew one card for two milled lands; Voracious Brood counts 1 per card, which gives the same total. Off: R49 and E7.
- **Event trigger keys (2026-12-28):** landfall (`n=Land`, 115), "whenever you gain life" (`lg`, 52), "draw your second card each turn" (`w2`, 37), "an opponent draws" (`wO`), "cycle" (`cy`) versus "cycle or discard" (`wx`), and the type filters on "whenever you sacrifice a …" (`X=Clue`, `X=Creature`, `X=nontoken`, `X=token`, 70) match; only R49 is off.

- **Draw and life amounts (2026-12-28):** 906 fixed "draw N cards", 472 fixed "gain N life", 153 "each opponent loses N life", 47 "target player draws" and 12 "each player draws" match op, amount and side; "for each" amounts use counts (`H,nCreature.fly`, `D,nIsland,Y`); Pest makers carry the life gain on token 118.

- **"Activate only if …" (2026-12-28):** 58 conditions are carried: on the ability key (`?gy7`, `?tpw!8`, `?die`, `?del`, `?rd`), on graveyard abilities (`g…?ctl!…`), as mana conditions (`N:mq,ctl!Swamp/Mountain!1,B` for the Verges, Tainted lands, Temple of the False God, Mox Jasper) or as a counter requirement (Luminarch Ascension `q4`).

- **Self restrictions (2026-12-28):** "~ can't block" (`j`, 43), "attacks each combat if able" (`A`, 29), "can't be blocked" (`0`, 24, level-up cards per level), "can block only creatures with flying" (`E`), "can block an additional creature" (`N:mb,1`) match, except Flitterstep Eidolon (R48).

- **Edicts (2026-12-28):** 56 "each opponent / target player / each player / that player sacrifices N …" sentences match side, number and type (`E,c,1,O,Creature`; after combat damage "that player" is `T`).

- **Mass pumps and shrinks until end of turn (2026-12-28):** 37 "All / Each / Other … creatures get ±N/±N until end of turn" sentences match (`W,c,~-1/0,A,`, `W,c,-nSwamp,A,Creature` for Mutilate, `-domain` for Planar Despair).

- **Damage to each creature or player (2026-12-28):** 285 "deals N damage to each creature / creature without flying / creature with flying / opponent / player …" sentences match amount, filter and side (`W,c,#2,A,Creature.nofly`, kicker `#k4/1`, `L,N,O`).

- **End-step self sacrifice and return (2026-12-28):** "At the beginning of the end step, sacrifice ~ / return ~ to its owner's hand" (Ball Lightning, Arc Runner, Archwing Dragon …) is `zA:ss` / `zA:i`, "your end step" is `z:i`.

- **Sides on destroy, exile, tap, untap and bounce (2026-12-28):** the "you control / an opponent controls / you don't control" part of these targets is carried (`O`, `opp`, `mine`); returning or flickering one's own permanent uses ops that only take one's own (`k,1,Creature`, `e`).

- **Creature types in targets (2026-12-28):** 80 "target [Type] creature / card / permanent" and "target non-[Type] …" lines name the type in their data, except the two flickers in R47.

- **Combat and state target filters (2026-12-28):** "target attacking or blocking creature" (65, `atkr`/`blkr`), "attacking" (74), "blocking", "tapped" (40), "untapped", "creature token", "nontoken", "legendary" and "artifact creature" targets carry their filter.

- **Color and flying target filters (2026-12-28):** 104 "target (non)white / blue / black / red / green / multicolored creature …" and 68 "target creature with(out) flying" lines carry their filter; the fifth field of `K` excludes a color (`K,c,#3,1,R,` for Strafe; played: Strafe, Sunlance, Cradle to Grave and Doom Blade left a creature of the excluded color alone). Only Sharpshooter Elf lacks its filter (R46), and Obscura Charm (R44).

- **Number conditions in filters (2026-12-28):** every "mana value N or less" (159, `ltN+1`), "mana value N or greater" (47, `mvN`), "power N or less / greater" (103 / 158, `plN+1`, `pwN`, total power `tpw!N`, pack tactics `pkt!N`, `blockBelow,N`), "toughness N or less / greater" (`tqN+1`, `tgN`) and "power or toughness N or less" has its code, except Threads of Disloyalty, Runner's Bane (R42) and Ulamog's Dreadsire (R45).

- **Graveyard to battlefield (2026-12-28):** 154 "return target … card from your graveyard to the battlefield" lines carry their type, subtype and mana value filter (`J,1,Y,Creature.lt4`, `Rebel.lt6`, `Creature.lt#x+1`, Celestine's `lt#lg+1`); `J` only takes permanent cards, so Sun Titan's `lt4` is right. Only R44 lacks its filter.

- **Graveyard to hand (2026-12-28):** 265 "return target … card from your graveyard to your hand" lines carry their type and subtype filter (`h,1,Creature,h`, `perm`, `Instant/Sorcery`, `Dragon`); Codex Shredder's `oth` is right (it is sacrificed as a cost, so it can't target itself); only R43 differs.

- **Tutor destinations (2026-12-28):** nonland tutors put the card where the text says (`U,h` hand 61, `U,b` battlefield 47, `U,g` graveyard 5), and 268 land searches carry the right destination field (`R,1,h` / `R,1,b`).

- **Enters with counters (2026-12-28):** 189 unconditional "~ enters with N … counters on it" lines match amount and kind (+1/+1 plain, −1/−1 `m1`, named counters `qc` with `N:qn,name`, Kappa Tech-Wrecker's deathtouch counter `D`).

- **Attack triggers, once or per attacker (2026-12-28):** 77 "Whenever you attack / one or more … attack" cards trigger once per combat (`k2`, `kp`, `kA`), 54 "Whenever a … creature you control attacks" cards per attacker (`k=filter`).

- **Static anthems (2026-12-28):** 225 "(Other) [type / color] creatures you control get +N/+N (and have …)" lines match amount, type, "other" and granted keywords (`N:N,Red,1,1,,o`, `atkr` for attacking creatures, `cmd` for commanders); level-up and class cards use conditional `N?lvl` / `N?lv` entries, Jetmir `N?ctl`.

- **Board wipes (2026-12-28):** 143 "Destroy / Exile all …" sentences match type, side and condition (`W,c,d,A,Creature.nonBlack`, `pw4`, `lt#x+1`, `non@` for the chosen type, `W,caep,d,O,nonLand` for Ruinous Ultimatum, `nocmd`, `unenchanted`, `fresh`); "all creatures target opponent controls" uses `apc,d,,To`, graveyard exile its own ops.

- **Gain control (2026-12-28):** 72 "gain control of target …" lines carry their type and restriction (`S,c,e` until end of turn, `S,c,,Creature.lt#x+1` for Dominate, `pl3`, `lt4`, `Legendary`, `nonArtifact.nonBlack`); only the Aura Threads of Disloyalty lacks its limit (R42).

- **Destroy and exile target types (2026-12-28):** 668 "Destroy / Exile target creature, artifact, enchantment, planeswalker or land" sentences match their type letters, or a broader letter set narrowed by the filter (`K,caepl,x,1,,Creature/Planeswalker`, `K,c,d,1,,Creature.Artifact`, `K,ca,d,1,,Creature/Vehicle`); flicker spells use `e`. The 125 with a side or condition ("an opponent controls", "you don't control", "with power …", `pl#op`) carry it too.

- **Counterspell targets (2026-12-28):** 209 "counter target … spell" lines on automatic cards: plain (`C,A`), noncreature (`n`), creature (`c`), instant or sorcery (`i`), and 46 typed ones with the type, color or subtype filter in the fourth field (`C,A,,Artifact/Enchantment`, `nonBlue`, `Spirit/Arcane`, `multi`) all match.

- **Who discards (2026-12-28):** "each opponent" (`O`), "target player / opponent" (`T`), "defending player" (`F`), "each player" (`A`) and "that player" (`X`, `T`, `P`, `Z`) match in 170 discard sentences; "you discard" is mostly a cost (`&D`).

- **Who loses life (2026-12-28):** "you" (`Y`), "each opponent" (`O`), "target opponent / player" (`T`), "defending player" (`F`), "each player" (`A`) and "that player" (`X`, `P`, `U`) match in 300 life-loss sentences; the rest count ("for each …") or sit in a special op (Braids).

- **Activated ability costs (2026-12-28):** the mana cost of 3,195 activated abilities on automatic cards matches an `a<cost>|` key; graveyard abilities use `g<cost>|`, and the only missing one is Soothsaying's (R38).

- **Pump and shrink amounts (2026-12-28):** 564 "target creature gets ±N/±N until end of turn" sentences match (`p,N,N`, `b`, symmetric shrinks as `K,c,-N,1`); the side is right too: 50 "target creature you control gets …" (`mine`) and 37 "… an opponent controls gets …" (`opp`); the 25 outliers count something ("for each …", domain, party, Growth Cycle) or use "instead" (Insatiable Appetite, Pippin's Bravery, Regent's Authority add the difference), and all add up.

- **Scry, surveil and mill amounts (2026-12-28):** scry 283, surveil 162 (`v`) and mill 218 amounts match; the five mill outliers use a count (Brain Freeze storm, Cephalid Vandal, Trenchpost) or a special op (Combustible Gearhulk, Mesmeric Orb).

- **+1/+1 counter amounts (2026-12-28):** 1,136 "put N +1/+1 counters on …" sentences carry their amount (`P`, `apc,c/p1/N` for "each creature", kicker `k2/1`).

- **Treasure, Clue, Food and other noncreature tokens (2026-12-28):** the number in 329 "create N Treasure / Clue / Food / Blood / Map … tokens" sentences matches; the 13 outliers say "for each …" and use a count (`nVillain`, `dn`, `o2l`, `lifeLosers`) or a nested effect (Smothering Tithe, Tivit).

- **Token size, color and type (2026-12-28):** 1,302 "create … P/T color Type creature token" sentences on automatic cards use a token with the right power, toughness, colors and creature type; of 209 artifact or enchantment creature tokens only the five in R41 lack the extra card type. The keywords of 392 tokens "with flying / haste / defender …" match too.

- **Alternative and graveyard costs (2026-12-28):** the costs of 840 keyword lines on automatic cards appear in their data: flashback 132, morph 104, madness 48, echo 45, unearth 42, bestow 29, foretell 28, megamorph 27, evoke 27, buyback 24, disguise 24, ninjutsu 23, plot 22, dash 19, disturb 18, entwine 17, miracle 15, overload 15, embalm 13, scavenge 12 and smaller ones.

- **Cycling (2026-12-28):** all 295 cycling costs match; basic landcycling and the land-type cyclings search for the right land (`R,1,h,Island` …), Wizardcycling and Halflingcycling search for the type.

- **Loyalty, equip and ward costs (2026-12-28):** the loyalty costs of all 45 automatic planeswalkers, the equip costs of 309 Equipment (`q…|:at`, Blackblade Reforged with both costs) and the ward costs of 53 cards match the text.

- **Mana spending restrictions (2026-12-28):** "Spend this mana only to cast …" on 45 automatic cards is stored either in the mana column (`Creature,,C`) or as `N:mrs` or `M,colour#type`; only Sarkhan, Fireblood lacks it (R40).

- **Conditional tapped lands (2026-12-28):** all 104 automatic "enters tapped unless …" lands carry the right condition (`N:t,f2` fast lands, `s2` slow lands, `b2` battle lands, `o2` party lands, `l13`, `ol8`, `lc`, `planeswalker`, `Basic`, `#Mountain3`, check lands with their two types).

- **Mana amounts (2026-12-28):** of 794 automatic cards with a plain "{T}: Add …" line, the amount in the mana column matches; the 23 outliers are filter lands that store "{1}, {T}: Add one mana of any color" as `1-1` next to a free {C} ability, special counts (Urza's Workshop, Weather Maker) and the cards in R39.

- **Additional costs (2026-12-28):** "As an additional cost to cast this spell, sacrifice / discard / exile / return / tap / reveal / behold …" (`N:ac,|&S…`, `&D`, `&G`, `&R`, `&T`, `&V`) and "pay X life" (`N:xlf`) match their number, type and alternatives.

- **No-untap effects (2026-12-28):** "~ doesn't untap" (keyword `e`, 28 cards), Auras and Equipment (`N:A,…,e`, 33) and global ones (`N:dnu`: Back to Basics, Choke, Meekstone, Crackdown, Embargo …) match.

- **Transforming cards (2026-12-28):** 142 automatic double-faced fronts that mention transforming have a way to get to their back: a transform op, disturb (`N:f,Di`), Siege battles (the engine casts the back when defeated, `checkpoints.js`), "return it transformed" (`J,B,f`, `rwt`) or craft (`crf`).

- **Statics present (2026-12-28):** of 3,243 automatic permanents with a static-looking line, 76 have neither an `N` entry nor a keyword letter; all of them express the line another way (clones `cln`, Saga chapters, exert, granted triggers such as `bl=Sliver…` for afflict, conditions on triggers).

- **Triggers present (2026-12-28):** all 7,143 automatic cards with a "When / Whenever / At the beginning" line have a trigger in their data; the 104 without an ordinary trigger key use cycling triggers (`y`), "cards leave your graveyard" (`gl`), upkeep costs (`N:up`), "when you control no …" (`N:nos`) or another static form (mana doubling `N:g`, `N:xm`, Necropotence, Mikaeus, Mesmeric Orb).

- **Number of activated abilities (2026-12-28):** of 4,161 automatic cards with activated abilities, every card has at least as many ability keys as ability lines in its text (abilities from hand use `y`, ninjutsu-like ones `N:nj`), except Soothsaying (R38). Reconfigure stores only the attach half (`q…|:at`); Forge counts unattach separately.

- **Zone-change replacements (2026-12-28):** 59 conditional "enters with … counters if …" (kicker, raid, morbid, revolt, ferocious, cast from hand) carry their condition; "each other … enters with an additional counter" (`xe`), "if ~ would die, exile it instead" (`dxi`), the Colossus shuffle (`shl`) and the Myojin counters match.

- **"Unless" costs (2026-12-28):** 92 "counter target spell unless its controller pays …" amounts (fixed or counted: `x`, `g`, domain, `nWizard*2`) and 33 "at the beginning of your upkeep, sacrifice ~ unless you pay …" costs (`N:up`, `N:upA` for Tabernacle-style taxes) match.

- **Damage replacement (2026-12-28):** doubling (Dictate of the Twin Gods, Angrath's Marauders, Solphim), +1 damage (Mechanized Warfare, Tor Wauki), Gisela's halving, prevention for one creature (Champion Lancer, Everdawn Champion, Wall of Vapor, Argothian Pixies, Dawn Elemental), for enchanted creatures (Defang, Candletrap, Gaseous Form), for others (Tajic, Iroas, Temple Altisaur) and the Phantom counters match their text; the remaining "DamageDone" cards in `status.tsv` are protection, checked earlier.

- **Modal cards (2026-12-28):** 320 automatic modal cards have as many modes as bullets, and the number of modes to choose (`mx`) fits the header: one, one or both, two, three, one or more, any number, entwine (`e`), "both if you control a commander" (`c`), "one that hasn't been chosen" (`mxu`).

- **Bounce (2026-12-28):** "return target … to its owner's hand" uses the right types and side (`O` for an opponent's, `k` for your own permanents).

- **Other costs (2026-12-28):** 515 "sacrifice a/another/N …" costs have the right number and `!o` for "another"; 119 "tap N untapped … you control" costs and 48 "exile N (type) cards from your graveyard" costs (`&G!type!N`) match.

- **Graveyard hate (2026-12-28):** "exile target player's graveyard" (`G,P`) and "each graveyard" (`G,A`) match; for single cards see E6.

- **Tapped state (2026-12-28):** 194 land searches onto the battlefield, 154 "return … from your graveyard to the battlefield" effects and the "tapped (and attacking)" tokens among 1,658 token makers enter tapped or untapped as their text says, except R36 and R37.

- **Keyword letters and double triggers (2026-12-28):** keyword lines (flying, first strike, vigilance, trample, …) match the keyword letters on every automatic card; the few gaps are level-up and station cards, whose keywords sit in a condition. Letters without the keyword in `ora.json` come from cards whose Oracle text there lacks the keyword line (Kraul Whipcracker, Skystrike Officer) or from shorthand such as `L` for "whenever ~ deals damage, you gain that much life". 110 "enters or attacks / dies / leaves" and "attacks or blocks" triggers have both halves.

- **Goad, monarch and other designations (2026-12-28):** 16 goad cards goad the right creatures; monarch, initiative, venture, the Ring, day/night and ascend cards have their effect.

- **Kicker and commander cards (2026-12-28):** 51 "if it was kicked" effects carry `?kik` or a kicker amount; cards with Eminence or other command-zone abilities ask, and the automatic ones that count commander casts (`cct`, `cmdCasts`) match their text.

- **Amounts (2026-12-28):** 1,057 "draw N cards", 595 "you gain N life" and 1,347 "deals N damage" amounts are in the data; the rest are "for each" counts, kicker amounts (`k4/2`) or pain lands (mana flag `d`), which all match (R35 is the one exception).

- **Tap and untap triggers (2026-12-28):** 59 "whenever ~ / enchanted creature becomes tapped / untapped" triggers use `bt`, `xbt` or `bu` as their text says.

- **Exile until leaves and flicker (2026-12-28):** 62 of 63 "exile … until ~ leaves the battlefield" cards return the card (R34 is the exception). 65 flicker effects return at the right time: right away (`e,1`, `rbi`) or at the next end step (`E`, `nes`).

- **Taxes, −1/−1 counters, random games (2026-12-28):** 12 "spells cost {N} more" lines have the right amount and side; 82 cards with −1/−1 counters store negative counters, never +1/+1. 24 computer games with 4,800 random cards ran without an error or a stuck game (`tests/rnd.js`).

- **Intervening "if" and landfall (2026-12-28):** 81 "When ~ enters, if …" triggers carry their condition; 150 landfall triggers fire for the right player's lands (138 yours `n`, 6 any `nA`, 6 an opponent's `m`).

- **Activation limits (2026-12-28):** 244 cards with "Activate only as a sorcery" and 63 with "Activate only once each turn" have the limit on their ability, graveyard abilities (`g…`) included; the 49 "only during your turn" cards use `my`, `srs` or `beforeAttack` (Portal: "during your turn, before attackers are declared"). Keyword grants, enter-tapped non-lands, fights and bites, "another" in triggers, freeze effects and impulse draws are checked too (R32 for the last).

- **Correction to the counts (2026-12-28):** "automatic" means column 10 empty and no `?` effect. Until now I read the last column, which is wrong for 532 lines with 11 or 12 columns: 138 cards counted as automatic actually ask. The counts above are therefore up to 1 % too high; besides R33 (withdrawn) and Hope-Ender Coatl (R21) no finding is affected.

- **Mana value limits (2026-12-28):** 174 "with mana value N or less/greater" filters use `lt(N+1)` or `mvN`; the three without are Threads of Disloyalty (R25), Ulamog's Dreadsire (R28) and Dirgur Focusmage (asks).

- **Freeze and copies (2026-12-28):** the 4 automatic "doesn't untap during its controller's next untap step" cards carry `freeze` or `fz`; copy-spell effects have the right player and spell type (see E5 for the choice).

- **Enters tapped, non-lands (2026-12-28):** 33 automatic non-land cards that "enter tapped" have `t`; the 5 others with `t` say "enters tapped with … counters". Attack triggers with a filter (`k=Dragon`) also fire for the card itself unless it has its own `k` (`combat.js`).

- **Keyword grants (2026-12-28):** 64 "(Other) (type) creatures you control (get +N/+N and) have …" lines grant the right keywords to the right creatures.

- **"Another" in triggers (2026-12-28):** 210 automatic "whenever a/another … dies/attacks/leaves" triggers carry `oth` exactly when the text says "another". Enter triggers (`n`, `nA`) never see the entering card itself (`triggers.js`), which is right for "another"; no automatic creature has a "whenever a … you control enters" trigger that should also see itself.

- **Step triggers (2026-12-28):** on all automatic cards, "your upkeep" (`u`, 327), "each (player's) upkeep" (`uA`), "the upkeep" of an enchanted creature's controller (`xu`), "your end step" (`z`, 148), "each / the end step" (`zA`), "each opponent's end step / upkeep" (`zO`, `uO`) are told apart; upkeep costs (`N:up`) are separate. Draw steps are R31.

- **Note on the scope (2026-12-28):** the checks above first counted a card as automatic only if its effects had no `?` at all, which also left out about 2,800 automatic cards with conditions (`N?lvl!…`, `S?ctl!…`). The main checks were run again on all 18,343 automatic cards (counter spells 222, tap costs 1,767, "you control" pumps 105, removal sides 202, doubled leave triggers, damage sweeps 286, sweepers 76, scry/surveil/mill/discard, planeswalkers, Sagas, same-cost abilities, level up 22): the only new findings are Nevermaker (added to R19), Desert's Hold (added to R14) and R30; R27 grows to 213 cards.

- **Sagas (2026-12-28):** all 58 automatic Sagas have every chapter, including "III, IV —" and chapters with "You may discard/sacrifice … If you do" (stored with a cost, `C2~|&D!1`).

- **Planeswalkers (2026-12-28):** the loyalty abilities of all 50 automatic planeswalkers match their text in cost and number (back faces are read with their front); the only shared key is R29.

- **Board wipes (2026-12-28):** 71 "destroy/exile/return all …" effects (types, "non-" filters, side) and 244 "deals N damage to each creature/opponent/player" effects (amount, side, flying, "other", planeswalkers, players) match; must attack, can't block and defender lines on 178 creatures are in the keyword column.

- **Keyword costs and amounts (2026-12-28):** 795 keyword costs (cycling 241, equip 264, madness, foretell, bestow, ninjutsu, buyback, dash, plot, overload, miracle and more) are in the data; split second (12 cards, by name list in the engine) and "can't be countered" (35 with `U`) work; the amounts of 238 scry, 120 surveil, 93 mill and 103 discard effects match, including the nested ones in modes and granted abilities.

- **Anthems and graveyard costs (2026-12-28):** 132 static "(Other) (type) creatures (you control / your opponents control) get +N/+N" lines have the right amount, side and "other"; 215 flashback, unearth, escape, embalm, eternalize, disturb, scavenge and encore costs match (scavenge puts counters equal to the card's power).

- **Gain control and ward (2026-12-28):** 61 "gain control of target …" effects have the right types and duration (until end of turn `e`, for as long as you control `c`, while ~ remains `b`, permanently); 55 of 56 ward costs match (mana, life, discard), the last is R28.

- **Edicts, counters, mana (2026-12-28):** 33 "each/target opponent or player sacrifices …" edicts name the right players; 135 "enters with N … counters" have the right number and kind (including -1/-1 and named counters); 714 "{T}: Add …" producers make the right colors ("chosen color" lands, filter lands and pain lands checked by hand; Murmuring Bosk is R16).

- **Tokens and damage targets (2026-12-28):** 478 automatic cards that make one kind of creature token: power, toughness, colors, creature type and keywords of the token match the text. Damage targets: "any target" (281), "target creature" (130), "target creature or planeswalker" (22), "target player or planeswalker" (41), "target attacking (flying) creature" and "target planeswalker" have the right scope; "target opponent" is R26.

- **Costs and life (2026-12-28):** all 142 automatic discard costs and 67 "Pay N life" costs match; in 214 "… loses N life" sentences the player (you, each opponent, target player, each player) is right.

- **Activated ability costs (2026-12-28):** 1,519 automatic abilities with {T} in the cost keep the tap (except R24), all 577 with "Sacrifice ~" keep the sacrifice, and the mana part of 2,968 non-mana abilities matches (the differences are mana abilities in the mana column and "{3}, {T} or {R}, {T}" shards).

- **Graveyard returns and library searches (2026-12-28):** 198 automatic "return target … card from your graveyard" effects and 133 "search your library for a … card" effects have the right card type; exceptions R22 and R23.

- **Counter spells and equip costs (2026-12-28):** 182 of 185 automatic "counter target … spell" effects have the right type (`A`, `c`, `n`, `i` or a filter such as `Artifact/Enchantment`, `nonBlue`, `multi`); the three others are R21. All 129 automatic "Equip {N}" costs match the data.

- **Target types and sides (2026-12-28):** 591 automatic "destroy/exile/return target artifact, creature, enchantment, land or planeswalker" effects have the right types ("artifact creature", "or Vehicle", "nonbasic land" in the filter); 126 removal, tap and damage targets with "an opponent controls", "you don't control" or "you control" carry that side. No more doubled triggers besides R19: the other cards with one effect under two triggers say "~ or another …", "attacks or blocks" and the like.

- **More checks across all automatic cards (2026-12-28):** 919 lands: every "enters tapped" is in the data (`t`), none too many (the 35 hits are back faces); attack triggers: "~ attacks" (`k`, 413), "a … you control attacks" (filtered `k`, per creature), "one or more … attack" (`k2`, once), curses (`kaP`/`kaC`); self "dies" (`dS`, 329), "leaves the battlefield" (`lv`, 43) and "is put into a graveyard from the battlefield" (`dS`, 41) are right apart from R19.

- **Keyword lines across all automatic cards (2026-12-28):** 3,275 lines that consist only of keywords (flying, first strike, double strike, vigilance, trample, lifelink, deathtouch, haste, hexproof, reach, menace, indestructible, defender, flash, wither, infect, intimidate) all appear in the keyword column, except fear and shroud (R17, R18) and two Spacecraft, whose flying, trample and lifelink come with their station (`stn`). Also: "put N +1/+1 counters" (806 cards), "gets +N/+N until end of turn" (946), "gain N life" (743), "lose N life" (401), all with the same numbers.

- **Numbers across all automatic cards (current main, 2026-12-28):** "create N … token(s)" with a fixed N: 1,190 cards, all with the same count in the data; "deals N damage": 1,037 cards, the nine differences are kicker values (`#k4/2`), Mana Crypt (`cfd`) and R16; "draw N cards": 1,307 cards, the two differences are "whenever an opponent draws" lines. Also: Wither (`o`), the five phase triggers with an "if" on main.

- **Unless costs, conditions, durations (2026-12-28):** all 62 automatic "sacrifice … unless you pay/sacrifice/tap/return …" lines have the same cost in the data (`N:up`, `e:su`, `sux`, `k`); the automatic triggers with an intervening "if" (Ajani's Chosen, Rundvelt Hordemaster, Sandstone Oracle `hdf`, the "if you do" ones) keep their condition; the only automatic "until your next turn" card is Jace, Architect of Thought with its own operation, every other one asks.

- **Small groups (2026-12-28):** exert (`k~|:exr`, 18), enlist, "cost {N} more" (`N:c`, 12, with the right side `Y`/`O`/`A`), "as though they had flash" (`N:fls`, 13), "can't cast more than one spell" (`N:one`) and "you can't cast creature spells" (`N:nc`), Null Rod and its kin (`N:nca`, with Damping Matrix's mana exception), "can't be blocked by more than one creature" (`O`) and "except by three or more" (`3`), "assign combat damage as though it weren't blocked" (`N:asUnblocked`, 9), "untap during each other player's untap step" (`N:sdu`, 8), alternative costs (`N:aw`, 8), daybound (`N:dbd`, 23): all right.

- **Can't block, can't attack, must attack (2026-12-28):** creatures with "~ can't block" (`j`), Unleash (`N:unl`), "can't attack unless defending player controls …" (`N:atu`, 19), "~ attacks each combat if able" (`A`, 30) and the "can't attack"/"can't block" Auras are right; the exceptions are R14 and R15.

- **Morph, megamorph and disguise (`TurnFaceUp`, 2026-12-28):** all 66 automatic cards have the right kind and cost in `N:mph` (hybrid costs written `(RW)`), a `tu` trigger exactly when the text has "is turned face up", and an `e` trigger too when it says "enters or is turned face up". All 58 face-up effects read against the text match, including "another target" (`oth`), "an opponent controls" (`O`) and "each other Dragon you control" (`P,1,O`, own permanents without the source).

- **Phase triggers (`Phase`, 2026-12-28):** "your upkeep" `u`, "each upkeep" `uA`, "the upkeep of enchanted creature's controller" `xu`, "your first main phase" `f1`, "the end step" `zA`, "combat on your turn" `bc`, upkeep costs `N:up`: all match. Close but not exact: Maddening Wind and Festering Wound make the player lose life instead of dealing damage (matters only for prevention and damage triggers); Incendiary and Festering Wound always add their "you may" counter, which never hurts their controller.
- **Damage triggers (`DamageDone`, 2026-12-28):** "equipped/enchanted creature deals combat damage to a player" `xh`, "~ deals combat damage to a creature/player" `hcr`/`h`, "a creature you control …" `Hc`, "one or more …" `H`: all match except R13. Phantom Nishoba's "whenever it deals damage, you gain that much life" is lifelink, which gives the same life.

- **"Becomes the target" (`BecomesTarget`, 2026-12-28):** all 27 automatic cards use the right trigger: `zs` for "a spell" (Departed Deckhand, Labyrinth Guardian, Goldspan Dragon), `zsa` for "a spell or ability" (21, mostly Phantasmal and Skulking creatures), `zi` with the right filter and "an opponent controls" for other permanents (Battle Mammoth, Fey Steed, Swarm Shambler). The data is right; how the engine fires these is E3.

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

- The three sentence patterns of the first list are done. Next candidates: the smaller `partly` reasons of `status.tsv` column 3 (each under 50 automatic cards).
