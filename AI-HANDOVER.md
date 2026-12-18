# Handover for AI assistants: version 21

This file is for the AI assistants of the other contributors. It says what changed in version 21, why, and what is still open. Read `CLAUDE.md` and `HANDOVER.md` first; they describe the working rules and the architecture.

## What version 21 changed

Each change was made on its own branch, tested, and then merged into `main`.

| Branch | What changed | Where |
|---|---|---|
| `ui-remove-prevent` | The "Counter it" button on the stack is gone. It countered any opponent's spell for free. `CM.deny` and `H.deny` are removed. | `src/ui-commands.js`, `src/ui-board.js` |
| `ui-modal-choice` | A choice between modes or cards now gets the whole side column of the table. Before, the options were hidden under the stack panel and could not be reached. | `src/ui-table.js`, `src/ui-table.css` |
| `card-learning` | **Modal spells:** 158 of 514 modal spells had a different number of modes than their text. `merge.js` now regroups modes by the text reader's `!` prefixes (23 cards) or takes the text reader's modes (19 cards). Every other mismatch is marked not automatic (92 cards). Test: `tests/sc-modes.js`. | `src/merge.js` |
| `card-learning` | **Trigger check:** the new tool `tools/trigger-check.js` lists automatic cards whose text names a trigger that their data lacks. Arixmethes and Faldorn were wrong; both now prompt the player. | `tools/trigger-check.js`, `src/rules.js` |
| `rules-commander-zone` | Rule 903.9a: a commander with undying or persist goes to the graveyard first. Its owner then chooses between "Return it" (undying or persist) and the command zone (prompt `cmz`, commands `cmzret` and `cmzcz`). The computer always lets it return. Test: `tests/sc-commander.js`. | `src/engine.js` (`move`, `undyRet`), `src/ui-board.js`, `src/ui-commands.js` |
| `rules-simultaneous-deaths` | Rule 603.10a, "look back in time": permanents that die in the same event see each other die. Example: Atla Palani and an Egg die to one board wipe, and Atla's trigger still happens. Deaths from one sweep (`W`) or one round of state-based actions are collected in `LBK` (a module variable, not part of `G`). Rule 704.3: there is still **no** destruction order to choose. Test: `tests/sc-deaths.js`. | `src/engine.js` (`together`, `fireDeath`) |
| `engine-noxious-ghoul` | Online: Noxious Ghoul and 13 Zombies opened 13 Moment! windows one after another. Identical triggers of one card that go on the stack together now share one window (`trKey` in `momentOpen`). Test in `tests/server/stops.test.mjs`. | `src/engine.js` |
| `online-deck-images` | Online, card images were requested only once at the start, so cards that others revealed later had no image. Every view now asks for them, the stack included. If the host dealt while another card lookup was running, `learnNew` returned at once and unknown cards were missing from the game; `netDeal` now waits and tries once more. | `src/ui-online.js`, `src/ui-flow.js` |
| `ui-priority-flow` | See the next section. | `src/engine.js`, `src/ui-flow.js`, `src/ui-board.js`, `src/ui-table.js`, `src/ui-plus.css` |

### Priority flow: reaction window instead of a hard stop

- **No stop without an answer.** `canAnswer(p)` in `engine.js` is true when the player can cast an instant or flash card, or use an ability that isn't a mana ability. `needMe` returns false without that, unless stop is `'all'`, the item has a pay-or-be-countered cost (`it.un`), or the player pressed Respond (`it.hold`). The result is cached per event (`CAN`).
- **Reaction window.** If you can answer someone else's spell or ability, `react(it)` in `ui-flow.js` opens a window. A bar runs out (`S.tmom` seconds, 5 by default) and the item resolves by itself, unless you press **Respond** (`hold`). With Moment! set to off, the game waits for you as before.
- **No answer possible.** Others' activated abilities and targeted triggers show a short card animation (`fxToast`, CSS `.fxt`) while the game goes on.
- **The bar.** `mwBar()` in `ui-board.js` starts the bar where the time already is (negative `animation-delay`), so a redraw no longer restarts it. With reduced motion it runs in steps instead of standing still. In the action band it floats above the buttons (`position:absolute`).
- **Online.** The Moment! window opens only for players who can answer.
- **Tests.** `out/test.html` keeps Moment! off when the tests haven't set it, so the game waits for them.

## Rules decisions to keep

- **Simultaneous destruction has no order.** Creatures that die to one effect die at the same time (704.3). What matters is that death triggers look back in time (603.10a); that is how Atla and the Egg work. Don't add an order dialog.
- **Commander with undying or persist.** The card goes to the graveyard first and then the owner chooses (903.9a). Flicker and other moves with `force:1` are not affected.
- **Modal spells.** A card counts as automatic only if its modes match the bullet points of its text. A wrong rule is worse than a prompt.

## Still open

- **Interrupts while it isn't your decision (online).** Only Moment! (`moment`, `mpass`), the stops and looking at cards are free commands (`FREE` in `server/engine-host.js`). Something like "hold priority at any time" would need a server change.
- **`tests/online.py` leak check.** It reports 1 or 2 "leaks" on `main` both before and after these changes. The check at line 150 looks at whether library order is visible while searching and seems too strict. Look at it before trusting it.
- **Moxfield import** fails often because Moxfield blocks programs without permission (HTTP 403). Archidekt links work. The real Archidekt and Scryfall requests could not be tested from the cloud environment.
- **Known engine gaps** (from `CLAUDE.md`): voting, goad, dungeons and initiative, day/night, regeneration shields on other cards, morph and disguise.
- `node tools/trigger-check.js` finds no wrong automatic cards for its patterns now. Add patterns for other trigger phrases (for example "Whenever you draw", "Whenever you sacrifice") and spot-check each hit against `ora.json`.

## Checks that ran on the merged version 21

- `bash build.sh`
- `bash tests/run.sh`: every rule test passes.
- `bun test tests/server`: 83 pass.
- Interface suites `u1` to `u8` and `u-plus.py`: all pass (272 cases).
- `nd.js 60`: 17 computer games, all finished.
- `tests/online.py`: two browsers, 107 views each, no hidden card leaked, no errors.
