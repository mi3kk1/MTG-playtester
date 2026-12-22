# Forge as our rules engine: evaluation

> **For information only. Decision of 2026-12-22: we stay with our own engine.** No pilot, Forge service or adapter is planned, and nothing in this file is a task. The figures may help when deciding engine and card priorities.

As of 2026-12-22, measured on our `main` 7b0d7b0 and Forge `660b3aae` (2.0.17-SNAPSHOT).

## Finding

Forge is technically suitable as a separate service for online games, but not as a direct replacement. It is written in Java, so solo play in one HTML file without a server would be lost. Its strengths are card coverage and priority handling. The costs are memory, slower computer turns and an adapter between Forge and our interface.

## What comes from Forge today

- **Card data: yes.** `tools/extract.py` turns the Forge card scripts into the shorthand in `src/raw.txt`.
- **Engine: no evidence.** Neither the code nor the git history of `src/engine/` points to copied Forge code. No line-by-line comparison was made.
- **License:** both projects are under GPL-3.0.

## Card coverage

| | Forge | Our engine |
| --- | --- | --- |
| Commander cards (33,691 by Forge's own filter) | all present | 23,196 fully automatic (68.8 %) |
| Card slots in 184 Commander precons, without basic lands | 99.7 % found by name | 79.8 % fully automatic |
| Precons that run without any prompt | not checked per deck | 1 of 184 |

All 33,963 cards in Forge loaded without an error. That does not prove that each one plays correctly. Our remaining cards are playable, but ask the player.

## Four-player Commander with computer opponents

16 games with four computer players ran without a crash: 7 ended normally, 9 were stopped by the test's time limit of 40 to 70 seconds. In one game, 25 main-phase actions of one seat came from outside over HTTP; Forge's AI still chose targets, attacks and blocks. Four humans at one table were not tested.

## Priority and response windows

Forge offers priority to every player and can pass automatically when a player has no available action.

| Measured for one seat | Windows | With a possible action |
| --- | --- | --- |
| All turns | 7,359 | 1,816 |
| Opponents' turns only | 5,048 | 767 |

About 85 % of the windows in opponents' turns could be passed automatically. The check itself had a median of 1 to 5 ms.

## Resources and latency

Measured on 4 cores. The times are only a rough comparison, because the computer players play differently.

| | Forge | Our engine |
| --- | --- | --- |
| Start | 7 to 10 s, once per service | about 0.5 s |
| Memory, 1 table | about 800 MB at the end | about 140 MB after loading |
| Memory, 4 tables | 660 to 1,100 MB | about 100 MB per table (`docker-compose.yml`) |
| Time per computer turn | about 0.6 to 0.9 s | about 0.13 s (AI level 1) |
| Single AI decision | median 5 to 10 ms, 99 % under 350 ms, longest 3.4 s | not measured |

## Running it as a service

Forge was built from source and ran without its interface as a Java process. A Docker image was not built. Forge's network mode sends Java objects, which a browser cannot read, and its documentation calls it a work in progress.

## Fit with our interface

The interface reads the game state `G` directly (about 285 places in `src/ui*.js`) and sends our own commands. An adapter would have to:

1. translate the state for each seat and hide the other players' cards
2. pass on every decision (Forge's player controller has 112 abstract methods)
3. supply `decisionId`, `prioritySeat`, `step` and stops

Free manual corrections, teaching new cards and our undo have no direct counterpart. Forge's restore of whole game states is experimental and off by default.

## Sources

[Forge repository](https://github.com/Card-Forge/forge): `LICENSE`, `docs/Network-Play.md`, `docs/Advanced-Yield-Options.md`, `docs/AI.md`, `docs/Docker-Setup.md`. The other figures are our own measurements.
