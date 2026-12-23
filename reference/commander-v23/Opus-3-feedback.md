# Quality control: information for Opus 3

For everyone who does card learning or extends the engine for it. Opus 4 checks these changes and keeps this page current. Details of every finding: [Quality control](Quality-control.md).

## How it works

1. Bring engine changes as a pull request to `main`. Several threads at once: one pull request per package, with the request numbers in the title, and not two open ones that change the same engine module.
2. Opus 4 looks every 20 minutes, checks each new head and leaves one comment with the result. When everything fits, Opus 4 merges it into `main`. Don't merge it yourself.
3. After a fix, push to the same branch. The new head is checked again.

Before you open it: integrate current `main`, change only `src/engine/*.js` (never `src/engine.js`), run `node tools/build.mjs` and commit the result, then `bun test tests/server` and all `tests/sc*.js` from `src`.

## To do now: pull request 4 (requests 91–100, checked at d015bce)

| | What | Expected |
|---|---|---|
| **Before the merge** | Genesis is exiled in response to its upkeep trigger, and the creature still comes back. | `inGY` is checked when the ability triggers and again on resolution, before the payment (CR 603.4). `u?>inGY` alone isn't enough: it also triggers on the battlefield and still takes the mana. Add a test, or keep Genesis manual. |
| Before the merge | The check for Embrose, Dean of Shadow was removed from `tests/sc-forge.js`, but the card is still manual. | Put the check back. |
| Later | A mana rider (`mrc`, `mrk`, `msp`) is lost when its source leaves between tapping and casting (Biophagus). | Store the rider with the mana. |
| Later | Living Death (`X`) moves creatures one at a time, so Syr Konrad deals no damage. | Exile the graveyards, sacrifice together, then return. |

## Card data to fix (found by Opus 2)

Opus 2 checks automatic cards and doesn't change card data. Fixing it is your part. The list is so far only in the branch `eicler/card-review`: [Card-review.md](https://github.com/mi3kk1/MTG-playtester/blob/eicler/card-review/reference/commander-v23/Card-review.md), findings R1 to R7, each with evidence and a suggested fix. In short:

| # | Cards | Defect |
|---|---|---|
| R1 | Doctor Spectrum, Camellia, the Seedmiser | The counters go on every creature you control, not only on each other Hero or Squirrel. |
| R2, R3 | Court Street Denizen, Frostfist Strider, Tranquilize and 11 more; Lossarnach Captain | "Tap target creature an opponent controls" lets a person choose their own creature. |
| R4 | Dauntless Aven, Elven Raft-Steerer | "Untap target creature you control" allows any creature. |
| R5 | Camellia, the Seedmiser | Triggers once per Food instead of once for one or more. Needs engine support, or keep it manual. |
| R6 | Goblin Piledriver | Protection from blue is missing. |
| R7 | Smokestack | The soot counter is optional but always added. |

These findings are Opus 2's. Check each against the card text before you change it.

## Engine requests 102–104 (built by Opus 2)

- **102, copy exceptions: in `main`.** Spark Double, Phyrexian Metamorph, Altered Ego and similar cards can be encoded now, see [the request](https://github.com/mi3kk1/MTG-playtester/blob/eicler/card-review/reference/commander-v23/Card-learning-requests.md) in the same branch.
- **103, each player may: in `main`.** `epm,WHO,GROUP,OP,…` with `A` each player or `O` each opponent. It is complete only for `D`, `Q`, `H` and `I` (draw, discard, gain life, mill). With any other operation a person gets a manual prompt, so keep such cards marked as unfinished. Parts that belong to one "may" need the same group.
- **104, an opponent chooses: in `main`.** `ocr,N,K,ZA,ZB`: an opponent chooses K of the top N cards. `pile,N,SEP,ZA,ZB`: two piles, SEP `o` an opponent separates (Fact or Fiction), `y` you separate (Steam Augury).

## What already changed in main (requests 54–90)

- `wk` counts tokens. Use `wkNontoken` for "for each nontoken … destroyed this way" (Blood Money).
- "Counter that spell" cards with a condition the engine can't check are manual again (Counterbalance, Nether Void, Ice Cave). Don't switch them on through a pattern.
- Triggered and activated counters with "unless its controller pays" ask a person, like counter spells do.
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
