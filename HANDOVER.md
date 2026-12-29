# Handover: how the Commander Playtester works

For developers and AI assistants who want to continue this project or port it to another language. Start with `README.md` for building and testing, then read this file, then `reference/commands.md`.

## 1. What it is

A Commander table for one human against one to three computer opponents. The rules engine, the opponents, the interface and the data for about 34,000 cards are packed into one HTML file that runs offline. Only card images, unknown cards and updated decklists are loaded from the internet.

It is not a complete Magic rules engine. Cards are described in a compact shorthand. Anything the shorthand can't express is shown to the player as a prompt with the card text, to be carried out by hand.

## 2. Layers

| Layer | Files | Depends on the browser? | Porting |
|---|---|---|---|
| Card data | `src/cards.gz` (built), `src/raw.txt`, `src/ora.json` | no | reuse as is |
| Hand-checked rules | `src/rules.js` | no | already merged into `cards.gz` |
| Rules engine | `src/engine.js` | no | the main part of a port |
| Opponents | `src/ai.js` (copied into `engine.js` by the build) | no | port after the engine |
| Text to shorthand | `src/learn.js` | no | needed for unknown cards and for rebuilding the data |
| Deck files | `src/deckio.js` (`DIO.read`, `DIO.write`), `decks/` (built-in decks, compiled into `src/decks.js`) | no | reuse or port; tests in `tests/sc-deckio.js` |
| Interface | `src/ui.js` and its parts (`src/ui-parts.js` lists them), `src/ui.html`, `src/learn-ui.js`, `src/ui-plus.js`, `src/ui-plus.css`, `src/ui-table.js`, `src/ui-menu.js` and their CSS | yes | rewrite rather than translate |

`engine.js` has no dependencies and also runs in Node. It exposes its functions through `module.exports` on the last line. **Everything needed for a port is below the interface**, except the English rule texts (`trT`, `cdT`, `fxT`, `descr`), which are in `ui.js` but are pure functions.

The code is written very compactly, with many statements per line and short names. A formatter such as Prettier makes it much easier to read before analysis. Some internal names are still abbreviated German: `KI` = AI, `zeile` = row, `frist`/`spaet`/`uhr` = deadline/late/clock, `pruef` = check, `lern` = learn, `stand` = status, `Kopie` = copy.

## 3. Card data

`gzip -dc src/cards.gz > src/cards.txt` gives a UTF-8 text file with two parts, separated by a line containing only `===`.

**Cards**, one face per line, 10 tab-separated columns (trailing empty columns may be missing):

| # | Column | Example | Notes |
|---|---|---|---|
| 1 | name | `Cryptbreaker` | a leading `>` marks the back or second face of the card above |
| 2 | mana cost | `1BBB`, `X2R`, `(WB)` | symbols in parentheses are hybrid |
| 3 | type line | `Creature Zombie` | without the dash |
| 4 | power/toughness | `1/1` | starting loyalty for planeswalkers, defense for battles |
| 5 | color identity | `B` | |
| 6 | keywords | `FV` | one character each, see the shorthand; the full list is `KN` in `ui.js` |
| 7 | mana ability | `C:2:` | colors : amount : flags |
| 8 | rules | `a1B¦T&D!1:O,1,2,Y;…` | shorthand, separated by `;` (written here with `¦` for the pipe character) |
| 9 | layout | `Dou`, `Mod`, `Spl`, `Adv` … | only for cards with two faces |
| 10 | unfinished parts | `1` | number of parts that don't run automatically; empty = fully automatic |

**Tokens**, one per line: name, color, type, power/toughness, keywords, mana ability, and the token's own rules in the shorthand (emblems are in this list, too). Rules refer to tokens by their zero-based position in this list, so the order must not change.

Commas inside names and quoted texts are stored as `‚` (U+201A) and semicolons as `;` (U+037E), because `,` and `;` are separators.

`src/ids.bin` holds 16 bytes per card in the order of the front faces: the Scryfall id used for image links, then the same for every token in the order of the token list. All zeros means there is none; only those pictures are looked up at Scryfall by name. `tools/ids.py` builds it from normal printings: no other brands (Universes Beyond), Secret Lair, showcase, borderless, full art or promo cards, and none that show another name or language. A card without a normal printing gets the closest one. Run it again when `cards.txt` gets new cards.

## 4. The rules shorthand

Each rule is `TRIGGER:COMMAND,ARGUMENT,…`. Example, Blood Artist:

```
dA=Creature:L,1,T;dA=Creature:H,1;dS:L,1,T;dS:H,1
```

Any creature dies: target player loses 1 life. Any creature dies: you gain 1 life. The same when Blood Artist itself dies.

A trigger can be extended, in this order: `=FILTER`, `?CONDITION`, `~COST` ("you may pay …"). A `!` before the command marks one mode of a choice, `!!` a further command of the same mode. `parseFx` in `engine.js` is the complete parser and returns `{tr, flt, cnd, pay, op, a, m}`: trigger, filter, condition, cost, command, arguments, mode.

Two references:
- `OPH` in `src/learn-ui.js`: the explanation of triggers, filters, numbers, players and the common commands.
- `reference/commands.md`: every trigger and command that occurs in the data, with the number of uses, an example card and the resulting text. It also shows which commands matter most; many rare ones exist for a single card.

## 4b. Interface additions (`ui-plus.js`)

The build inserts `src/ui-plus.js` into `ui.js` at `/*PLUS*/` and appends `ui-plus.css` to the styles. Everything lives in the object `PLUS`; it adds handlers to `H` and listeners to the page:

- deck library (`U.lib`), deck editor (`U.ed`) and simulated games (`U.sim`) are dialogs on the start page, drawn by `PLUS.dlg()`;
- file import (picker, dropped files and folders, a linked folder through the File System Access API), backup and restore, deck links through the server's `/api/deck`;
- drag and drop at the table with pointer events: each drop calls the same handler as the matching click (`quick`, `H.mv`, `H.atk`, `H.blk`), so online play and undo work unchanged;
- keyboard shortcuts (`?` shows them), the hand order and the card movement animation (it wraps `render`).

Interface tests for it: `cd src && python3 ../tests/u-plus.py`.

## 4c. Table layout for wide screens (`ui-table.js`)

The build inserts `src/ui-table.js` into `ui.js` at `/*TABLE*/` (before `/*PLUS*/`) and appends `ui-table.css`. Everything lives in the object `TABLE`. It wraps `render()` and, only when the window is at least 1100 × 640, rearranges the normal table with CSS grid (class `.tw` on `.game`) and adds: a side panel with the stack and a log whose lines show the card they name, floating mana and player markers next to life, library/graveyard/exile buttons and a "taking turn" label on each opponent, a large view of an opponent's board while the pointer rests on it, a slightly fanned hand, and a playmat (presets, or the player's own PNG/JPEG/WebP up to 5 MB, checked by its first bytes and kept in IndexedDB; it is never uploaded). It changes no game state: every button it adds uses an existing handler (`data-a`), so solo and online play, undo and drag and drop are unchanged. Narrow screens keep the normal table.

Scaling: `look()` sets `--tz` on the root (window size against 1600 × 950, between 1 and 1.8). Static blocks use `zoom: var(--tz)`; elements placed by script (`#pop`, arrows, previews, drag) are never zoomed. Card sizes are computed from the free space after each render: hand `--hw` (`fan()`), field `--s` (`fieldSize()`), opponents `--w0` (`foeSize()`). The look (`S.look`, "glass" by default or "classic") is set as `data-look` on the root, so the start page, lobby, deck library, editor and dialogs share the teal glass and the playmat.

## 4d. Main menu, settings and tutorial (`ui-menu.js`)

The build inserts `src/ui-menu.js` into `ui.js` at `/*MENU*/` (after `/*PLUS*/`) and appends `ui-menu.css`. Everything lives in the object `MENU`.

- Views: `U.view` is `'home'` (main menu), `'setup'` (solo and online page of `ui.js`, heading from `MENU.top()`), `'settings'` or `'game'`. `render()` in `ui.js` sends `home` and `settings` to `MENU.home()` and `MENU.settings()`. The page opens on `home` unless an invite link (`?table=`) or a saved online session is present; the test page (`out/test.html`) starts on `setup`.
- The menu tiles call handlers: `resume`, `mSolo`, `ontab` with `data-k="online"` (the same selector the online test clicks), `mDecks`, `mSim`, `mTut`, `mSet`. `mHome` goes back from every page; Esc does too when no dialog is open. The deck library and the simulation opened from the menu return to it when closed.
- Settings page: look (theme, `TABLE.matControls()`), table behaviour (`tempo`, `stop`, `hsort`), names (`grpBox`), backup and restore, sample decks (`arkBox`), help. Changes are saved at once.
- Tutorial: `tutStart()` starts a practice game (sample decks `shil` against `mish`, relaxed opponent), puts a basic land on the battlefield and a land and a cheap creature into the hand, and shows steps in `#tut` with a highlight `#tuts` on the element of each step. Steps with `done()` wait for the player's own move (checked every 400 ms) and can be skipped. The tutorial changes no rules and only reads `G`.

## 5. Game state

The whole game is one plain object `G`. It contains no functions or class instances and survives `JSON.stringify`, which is how undo, saving and the opponents' look-ahead work. Keep this property in a port; it is also what online play would need.

- `G.players[i]`: `life`, the zones `lib`, `hand`, `bf`, `gy`, `ex`, `cmd` (arrays; index 0 of `lib` is the top card), `pool` (mana), `tax`, `cd` (commander damage), `land` (lands played this turn), `tr` (effects waiting for the human), `ai`, `dead`.
- **Card instance**: `{id, k, o, c, …}` = unique id, name, owner, controller. Optional fields include `tap`, `sick`, `p1` (net +1/+1 counters), `ct` (other counters by name), `qc` (the card's own counters), `loy`, `dmg`, `pr` (seat protecting a battle; its defense is the counter `ct.defense`), `at` (id it is attached to), `f` (back face up), `t` (token index instead of `k`). `card(i)` returns the static data, taking copies and transformations into account.
- `G.stack`: spells and abilities; the last element resolves first.
- `G.tasks`: queue of the next steps (turn, main phase, attack, blocks, damage, end).
- `G.prompts`: decisions the human has to make (block, discard, sacrifice, pay …).
- `G.cb`: current combat: `atks` is a list of `{id, def, pw}` (attacker, defending player, and the attacked planeswalker or battle if any; `atkW(p)` lists what `p` can attack), `bl` maps attacker ids to blocker ids. `G.log`: messages. `G.over`: result.

## 6. Flow

`advance(max)` runs the game until something is needed and returns why it stopped:

| Return value | Meaning |
|---|---|
| `main` | the human's turn, waiting for an action |
| `stack` | something on the stack the human may respond to |
| `prompt` | an entry in `G.prompts` has to be answered |
| `over` | the game has ended |
| `limit` | `max` steps were used up; call it again |

Actions go through functions such as `playLand`, `cast`, `payAbil` with `apply`, and `declare` for attacks. `canCast` and `planPay` find out automatically how a cost can be paid. Triggers are collected by `ev`/`evp`, queued by `queue` and carried out by `apply`, whose large `switch` implements the commands.

A complete game without an interface, run in Bash from the `src` folder after the build:

```js
// node example.js
const fs = require('fs'), E = require('./engine.js'), { preList } = require('./decks.js');
E.loadDB(fs.readFileSync('cards.txt', 'utf8'));
const seat = k => ({ name: k, ai: true, deck: E.parseDeck(preList(k)) });
E.newGame(['krenko', 'meren', 'talrand'].map(seat), { lvl: 1, stop: 'smart', start: 'rnd' });
let r;
while ((r = E.advance(500)) === 'limit' && E.G.round < 60);
console.log(r, 'after round', E.G.round, E.G.players.map(p => p.name + ' ' + p.life));
```

## 7. Opponents

With `lvl` above 0, opponents copy the state, try their options on the copy, evaluate the result (`evalS`) and take the best one. They don't look at hidden cards. The thinking time is limited by a clock, so their decisions can depend on the speed of the computer. For reproducible results use `lvl: 0`.

## 8. Suggested order for a port

1. Load `cards.txt`, then port `parseCost`, `parseFx`, `mkCard` and `parseDeck`. Check them by comparing the parsed result for **all** cards with the JavaScript version as JSON.
2. Port state, zones, mana payment and casting, then triggers and the stack.
3. Port the commands in `apply` in order of frequency from `reference/commands.md`.
4. Port the rule tests `tests/sc*.js` along the way. They build small situations and check the result.
5. Port combat and the turn flow, then the opponents.
6. Build the interface anew. `tests/u*.json` describes about 240 short interface scenarios (setup, clicks, expected result) that can serve as a checklist.

For comparing both versions step by step, set the random generator in both to the same seeded function (`E.RND = myRandom` in JavaScript), use `lvl: 0`, and compare `G` as JSON after each `advance(1)`.

## 9. Known limits

- **One human only.** The engine assumes the human is player 0 in many places (`G.players[0]`, `!p.ai`). Online play with friends needs this generalized first. A port is the best moment to do so: give every player the same kind of waiting decisions, and let a server hold the state and hide other players' hands and libraries.
- Priority is simplified: opponents get the chance to respond at defined points, not after every single action.
- Of 34,055 cards, 19,854 run fully automatically and 6,276 stop with a prompt at the right moment. The other 7,925 are covered only partly or not at all; column 10 and the `?` command show which.
- The Tivit deck still has cards with prompts, mainly because voting is not implemented.

## 10. License

The card rules are derived from [Forge](https://github.com/Card-Forge/forge) (GPL-3.0), so this project is under GPL-3.0. A translation into another language is a derived work: if it is distributed, it has to be under GPL-3.0 as well, with its source code available.
