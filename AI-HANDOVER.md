# Handover for AI assistants: versions 21 to 23

This file is for the AI assistants of the other contributors. It says what changed in versions 21 to 23, why, and what is still open. Read `CLAUDE.md` and `HANDOVER.md` first; they describe the working rules and the architecture.

From version 24.0 on, changes are listed in [CHANGELOG.md](CHANGELOG.md), together with the rules for the version number.

## After version 23 (security review, 2026-12-22)

- **Decklists stay on the server.** The `decks` message to the host carries names, deck labels and `unknown` (names of cards the card data doesn't know, from `unknownCards` in `server/game.mjs`), never the lists. `netDeal` in `src/ui-online.js` looks up only those names.
- **`PROXY_TOKEN`** (optional, `server/config.mjs`, `viaProxy` in `server/app.mjs`): with it set, the game server refuses every request that does not carry Caddy's secret header; only a bare `/healthz` still answers. Steps in `deploy/README.md` (4b).
- **Interface test cases live only in `tests/u1.json` to `u8.json`.** The old generators `u1.py` to `u8.py` were removed; they had fallen behind the JSON files.
- **Card data:** compared with the current Forge card folder; the only missing playable card was Shark Pup (added on `card-learning`, appended at the end so no other card's position or image id moves). The 430 other names are planes, schemes, vanguards, conspiracies and attractions.

Known and accepted for a group of friends (not fixed):
- The host's browser looks up unknown cards and the server trusts that lookup for names the card data doesn't know, so a host could invent a card under an unknown name.
- Manual corrections ("by hand", for example another player's life) are allowed online and written into everyone's log (audit F02).
- After five wrong passwords the login says the account is locked, which tells a guesser the name exists.
- `/api/deck` (deck links on the setup page) has one shared limit of 30 lookups a minute for the whole server.

## What version 23 changed

- **Modal spells with a counter mode** (Cryptic Command, Sublime Epiphany, Archmage's Charm, Mystic Confluence). Two causes: `castB` in `src/ui-actions.js` gave no Cast button to any card with a counter effect while no opposing spell was on the stack, and the engine countered the top spell (`it.ctr`) whatever modes were chosen. Now a modal card with other modes is castable at any time, the counter mode is offered and resolves only when chosen (`modalCtr`, `counterIt`, `it.mdc` in `src/engine.js`). Farewell is unchanged. New op `tpo` (tap all creatures your opponents control). Rules for Cryptic Command and Sublime Epiphany in `src/rules.js`; Sublime's "counter target ability" mode stays a `?` prompt. Tests: `tests/sc-modes.js`, eight cases at the end of `tests/u1.json`.
- **Visible bar for every spell and trigger online.** Spells open the Moment! window online too (`momentOpen`, `G.net`) for humans who can answer. For everyone else the server stops for 2 s with a bar (`shownOnStack` in `server/engine-host.js`, `mwt`/`mwe` on the item); identical triggers share one bar. The client shows the item, its controller and the bar at the top of the stack panel (`.tbar` in `src/ui-table.js`).
- **Slower pace for opponents' turns online.** The worker pauses 0.9 s at a new turn and 1.5 s when a computer opponent attacks (`phaseShown`, `server/game-worker.mjs`).

## What version 22 changed

The input was a bug list another AI wrote from real player feedback. Each point was checked against the code and the rules first; each fix was made on its own branch, tested, merged into `main`, and the branch was deleted afterwards.

| Point | What changed | Where |
|---|---|---|
| Combat priority (rules 506.6, 509–510) | After blockers are declared (and after blocking triggers), every human who can answer gets a priority window before combat damage: task `bwin`, a stop of kind 4 with `bw`. With first or double strike there are two damage steps (`combatDmg([1])`, then `[2]`) with a window between them. The computer gets `aiInstants('atk')` there. Players get no window during the blocker choice itself. Test: `tests/sc-combat.js`. | `src/engine.js` (`combatDmg(ps)`, cases `bwin` and `dmg`), `src/ui-board.js` |
| Curse of the Swine | One Boar for each creature that was really exiled, for that creature's controller. A target that is gone or protected gives no Boar. New exile mode `x` in `K` records the controllers in `X.exc`; token mode `E` in `O` reads it. Test: `tests/sc-swine.js` (X = 1, 2, 3, two controllers, stolen creature). | `src/engine.js`, `src/rules.js` |
| Temporary power and toughness | The card info lists printed value, "until end of turn" changes, other effects and marked damage (`ptMod` in `ui-board.js`). The P/T on a card is green when above, red when below its printed value. Until-end-of-turn effects already ended only in cleanup; the test now proves it over several combat steps. Test: `tests/sc-modifiers.js`. | `src/ui-board.js`, `src/ui-cardtext.js`, `src/ui-plus.css` |
| Online delay (3–4 s per cast) | Measured on the server: one command takes far under 300 ms and the WebSocket round trip about 30 ms (median), so the server itself was not slow. The delay came from the browsers: a card that only the host had looked up made every other browser ask Scryfall and wait (up to 10 s) before drawing the view. The server now sends the host's looked-up card data with each view in which such a card can be seen (`g.lrn`, built in `view()`; never for a hidden card), and `netGot` learns it at once. | `server/engine-host.js` (`LRN`, `view`), `src/ui-online.js` (`netGot`) |
| Trigger visibility online | The server used to resolve the computer's spells and abilities between two views, so nobody saw them on the stack. With `pace` (the live server), `drive(ms, show)` now stops with `'show'` when a spell, an activated ability or a targeted trigger goes on the stack and another human is at the table; the worker posts the view and goes on after 1.2 s. The other browsers show the same card animation as solo play (`fxToast`). Plain triggers without targets still only go to the log, as in solo play. | `server/engine-host.js` (`shownOnStack`), `server/game-worker.mjs`, `src/ui-online.js` |
| Commander zone (rule 903.9) | Reported by a player after the list: a commander that went to a graveyard, exile, a hand or a library always went to the command zone. Now its owner is asked every time (prompt `cmz` with `z`; commands `cmzcz` and the new `cmzno`). The computer keeps taking the command zone. A question about a card that has moved on (flicker) does nothing. Online, a seat that is away gets the computer's choice. The undying/persist variant from version 21 stays. Tests: `tests/sc-commander.js`, `tests/sc.js`. | `src/engine.js` (`move`), `src/ui-board.js`, `src/ui-commands.js`, `server/engine-host.js` |
| Feedback button | "Report a bug" in the game menu and "Report a bug or an idea" on the settings page. On the server, a logged-in player sends text (2000 characters), a kind (bug or idea), the version and, if they agree, the last 40 lines of their own game log (only what they saw). Limits: five tries per ten minutes per player, at most 1000 open entries. Only the admin reads it, in the new **Feedback** tab of the admin center (done, open again, delete); every other account gets 404. Deleting an account keeps its feedback with the name. Without a server the text is copied for a message. Tests in `tests/server/decks.test.mjs`. | `server/feedback.mjs`, `server/auth.mjs`, `server/decks.mjs`, `server/pages/admin.*`, `src/ui-menu.js`, `src/ui-actions.js`, `src/ui-menu.css` |
| Regression tests | `tests/sc-regress.js`: commander damage adds up over three turns and 21 ends the game with life left; three games at a table of four run 25 rounds without an error. | `tests/sc-regress.js` |

### Points of the list that needed no engine change

- **One engine for solo and online (points 5 and 8).** The server already evaluates the same `src/engine.js`, `src/ai.js` and the commands in `CM` as the browser (`server/game.mjs`, `server/engine-host.js`). There is no second rules implementation. The computer casts through the same `cast()` as a person, so its spells and abilities go on the stack, resolve last in, first out, and people can answer them. State-based actions run in the same `advance()` for everyone.
- **Until end of turn ends in cleanup** already did; only the display was missing.
- **Commander damage over several turns** was already right; there is now a test.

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

- **Online: answering at any time.** Outside the Moment! windows and the new combat windows a player still can't answer when it isn't their decision (`FREE` in `server/engine-host.js`). A full "hold priority" online needs a server change.
- **Online reaction timer.** In solo play a reaction window runs out by itself (`S.tmom`). Online, a stack item that hits another human is still a hard stop for that human until they decide (the clock per decision applies if the table has one).
- **Moment! default.** If players still find the game slow online, check how often Moment! windows open for them (`momentOpen`, 5 s by default per window) before changing anything else.
- **Mystic Confluence** can't pick the same mode more than once yet; the picks are distinct.
- **Priority order online.** Computer opponents answer when an item first appears; humans get their window after that. True APNAP order between computers and humans is approximated, not exact.
- **Feedback "nonblack ignores artifact creatures"**: not reproduced. `Creature.nonBlack` matches artifact creatures; the log showed Walking Skyscraper (hexproof while untapped) and Mechtitan Core (a creature only until end of turn). The spell's name is needed.
- **Feedback** is stored but not mailed anywhere; the admin reads it in the admin center.

- **Interrupts while it isn't your decision (online).** Only Moment! (`moment`, `mpass`), the stops and looking at cards are free commands (`FREE` in `server/engine-host.js`). Something like "hold priority at any time" would need a server change.
- **`tests/online.py` leak check.** Fixed in version 22: "look at / reveal the top N" (for example Muxus with six cards) is no longer counted as a leak.
- **Moxfield import** fails often because Moxfield blocks programs without permission (HTTP 403). Archidekt links work. The real Archidekt and Scryfall requests could not be tested from the cloud environment.
- **Known engine gaps:** see goal 1 in `CLAUDE.md` and `reference/commander-v23/Card-learning-requests.md`.
- `node tools/trigger-check.js` finds no wrong automatic cards for its patterns now. Add patterns for other trigger phrases (for example "Whenever you draw", "Whenever you sacrifice") and spot-check each hit against `ora.json`.

## Checks that ran on the merged version 23

- `bash build.sh`, `bash tests/run.sh`: every rule test passes.
- `bun test tests/server`: 86 pass.
- Interface suites `u1` to `u8`, `u-plus.py`, `u-menu.js`: all pass (294 cases).
- `nd.js 40`: computer games, all finished.
- `tests/online.py` with a computer opponent: no hidden card leaked, no errors.
- `soak.mjs`: no errors, no stalls.

## Checks that ran on the merged version 22

- `bash build.sh`, `bash tests/run.sh`: every rule test passes.
- `bun test tests/server`: 86 pass.
- Interface suites `u1` to `u8`, `u-plus.py`, `u-menu.js`: all pass (285 cases).
- `nd.js 40`: computer games, all finished.
- `tests/online.py`: two browsers, no hidden card leaked, no errors.
- `soak.mjs 60`: 137 games, no errors, no stalls, no leaks (the soak now passes stops and priority windows and answers `cmz`).

## Checks that ran on the merged version 21

- `bash build.sh`
- `bash tests/run.sh`: every rule test passes.
- `bun test tests/server`: 83 pass.
- Interface suites `u1` to `u8` and `u-plus.py`: all pass (272 cases).
- `nd.js 60`: 17 computer games, all finished.
- `tests/online.py`: two browsers, 107 views each, no hidden card leaked, no errors.
