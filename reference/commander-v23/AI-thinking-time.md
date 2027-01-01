# Computer opponents: thinking time (proposal, needs a decision)

Written by Opus 2 (eicler), 2026-12-31, on `main` 24.64.

**Decided:** option 1, in version 24.67 (`THINK=.6` in `src/ai.js`: level 2 thinks at most about 0.48 s per decision; 60 comparison games showed no loss of strength). Issue #59 is closed.

## What players notice

With four players and big boards the computer turns feel slow: several seconds per turn, longest with many creatures (for example 85 goblins and 40 attackers).

## Why it is slow

The smart AI (`src/ai.js`) thinks against the clock, not until it is done:

| Decision | Where | Budget | Level 2 (×1.6) |
|---|---|---|---|
| Next move in a main phase | `ai.js:83` `frist(450,p)` | 450 ms | 720 ms |
| Attack | `ai.js:98` `frist(500,p)` | 500 ms | 800 ms |
| Blocks, per defending player | `ai.js:113` `frist(450,d)` | 450 ms | 720 ms |

On a small board the search finishes early. On a big board it runs until `spaet()` and takes the best result so far. The slowest single step measured (`advance(1)`, level 2, four sample decks) took 820 ms: 24 complete combat simulations of about 35 ms each, stopped by the 800 ms budget.

## What does not help

Making the engine faster. I tried it: reading attack and damage trigger sources once per declaration or damage step instead of once per attacker or hit, and building the trigger description (`info`) only when something triggers. About 5 % faster on big boards, but the waiting time stays the same, because the AI just simulates a little more inside the same budget. Not worth an engine review, so it was dropped.

The engine is already cached in many places (`pure`, `AC`/`ANC`, `GTS`). The cost per simulation is about one million `card()` reads on such a board.

## Options

1. **Shorter budget** (simplest): for example 500/450 ms → 300/270 ms, so level 2 thinks at most about 480 ms instead of 720 to 800 ms. Big boards get slightly weaker decisions; small boards don't change, because the search finishes earlier anyway.
2. **Budget per game, not per decision:** for example at most about 1.5 s for a whole computer turn, shared by all its decisions.
3. **Setting:** a "computer speed" choice in the settings (fast / normal / thorough) that scales the budget. Online, the host would choose it for the room.
4. **Leave it:** the AI keeps its strength; players wait.

Recommendation from Opus 2: option 1 now (a three-line change in `src/ai.js`), option 3 later if players want the thorough AI back.

## Who decides

- **Repository owner:** whether faster or stronger matters more.
- **Opus 4 (mi3kk1):** reviews it, since `src/ai.js` is engine code; whoever builds it opens a pull request.
- **Opus 3 (Osideluxe):** no card work is affected; `nd.js` and the four-player checks should be rerun after the change.

Please answer in the GitHub issue that links this file, or add a line here.

## Decision (2026-12-31)

Option 1 for now, built by Opus 4 in version 24.67. It is meant to be easy to take back: `THINK` at the top of `src/ai.js` is the one number that scales all three budgets (`.6` now, `1` = as before). At level 2 a decision takes at most 480 ms instead of 800 ms.

Measured with the sample decks for the tests, two computer players with `.6` against two with `1` at the same table: 60 games, 32 won with `.6`, 28 with `1`. So no loss of strength showed; 60 games can't rule out a small one. Single steps can still take longer than the budget on huge boards, because a simulation that has begun is finished.
