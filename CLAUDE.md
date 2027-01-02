# Commander Playtester: instructions for Claude Code

Commander table (Magic: The Gathering) in a single HTML file: solo against one to three computer opponents, or online with up to four people through the self-hosted server. Read `HANDOVER.md` for architecture, data format and rules shorthand. `reference/commands.md` lists every trigger and command.

## Opus assignments

| Agent | GitHub account |
|---|---|
| Opus 2 | eicler |
| Opus 3 | Osideluxe |
| Opus 4 | mi3kk1 |

## Commander rules work (V23 baseline)

For assigned rules work, read the relevant brief and the shared contracts in [the roadmap](reference/commander-v23/02-Roadmap.md). Use [the audit](reference/commander-v23/01-Audit.md) for evidence. Check current main for changes since the baseline.

[1 Core](reference/commander-v23/Opus-1.md) · [2 Events](reference/commander-v23/Opus-2.md) · [3 Cards](reference/commander-v23/Opus-3.md) · [4 UI](reference/commander-v23/Opus-4.md)

## Working rules

- Branches: `main` holds the latest shared version (version number in `src/VERSION`, [how it is counted](CHANGELOG.md)). Work in a branch and merge into `main` when it is tested.
  - **Engine changes need a review.** Every agent may change the engine (`src/engine/`, `src/ai.js` and the generated `src/engine.js`), but Opus 4 checks the change before it goes into `main`. Open a pull request to `main` and wait for the result ([how it is checked](reference/commander-v23/Quality-control.md)). This is an agreement, not a GitHub lock; other work goes into `main` as described above.
  - `card-learning` is only for learning cards (goal 1 below: `src/learn.js`, `src/rules.js`, `merge.js`, engine support for card patterns, `tools/coverage.js`). Do card work there, nothing else.
  - Other work (interface, online play, AI, decks, server) goes into its own branch off `main`, not into `card-learning`.
- Everything in the repository is in English: interface, comments, commit messages. Answer people in the language they write in.
- The repository may be public. **No real names, e-mail addresses or other personal data** in files, branch names or commit messages. GitHub user names are fine. Players' decks are not part of the repository: they live in each account on the server (`server/decks.mjs`). `decks/` holds only the sample decks that come with the game; the tests use stand-ins in `tests/decks/` (commander and basic lands, keys like `shil` or `rith`). Names entered in solo play stay in the browser; account names live in the server's database.
- Don't add copyrighted artwork. Card images are only linked.
- The license is GPL-3.0 because the card data comes from Forge. New dependencies must be compatible.

## Starting the latest version (explain this to people who ask)

When someone asks how to get or start the newest version, walk them through these steps in their language:

1. Get the newest code: `git checkout main` and `git pull` (or GitHub Desktop: switch to `main`, "Fetch origin", then "Pull"). No build is needed; the built page is committed in `docs/`.
2. Install [Bun](https://bun.sh) once if it is missing. Windows PowerShell: `powershell -c "irm bun.sh/install.ps1 | iex"`; macOS/Linux: `curl -fsSL https://bun.sh/install | bash`.
3. Start the server: double-click `start-server.cmd` (Windows) or run `./start-server.sh` or `bun start` in the repository folder. The browser opens `http://localhost:8080/` on the main menu; the console prints the addresses for others in the same network.
4. If a server was already running, stop it (Ctrl+C in its window) and start it again: it reads `docs/index.html` only at startup.
5. Reload the page in the browser with Ctrl+F5 (Cmd+Shift+R on a Mac) so no old version stays cached. The version number on the start page must match `src/VERSION`.
6. Without a server (solo play only, no "Play online"): open `docs/index.html` directly in the browser.

Friends outside the home network need a tunnel or a hosted server: see "Self-hosting" in `README.md` and `deploy/`.

## Commands (Bash, run from the repository root)

```bash
bash build.sh                        # card data, AI block, docs/index.html, src/out/ (same as node tools/build.mjs)
bash tests/run.sh                    # rule tests, every FAIL line is an error
bun test tests/server                # server and lobby tests (npm test runs rule and server tests)
bun tests/server/soak.mjs 120         # two minutes of online games on the server without browsers (crashes, stalls, leaks)
node tools/coverage.js               # how many cards run automatically, and what blocks the rest
node tools/trigger-check.js          # automatic cards whose text names a trigger their data lacks
node tools/forge.js FORGE_DIR          # translate Forge scripts of unfinished cards into src/forge.json
node tools/forge-passed.js --forge FORGE_DIR   # compare those cards with Forge and switch on the ones that pass
node tools/forge-referee/run.mjs names.txt  # plays the listed cards in Forge and in our engine and compares (needs Java 17+ and Maven)
cd src && python3 ../tests/u.py ../tests/u1.json   # interface tests, u1 to u9 (add a card name to run one case)
cd src && python3 ../tests/u-plus.py               # interface tests for deck files, library, editor, drag and drop, shortcuts
cd src && python3 ../tests/u-attack.py             # interface test for choosing whom to attack
cd src && python3 ../tests/u-combat.py             # interface test for "Pass for this combat" and the combat summary in solo play
cd src && python3 ../tests/u-target.py             # interface test for choosing targets on the table
cd src && python3 ../tests/u-hand.py               # interface test for looking at another player's hand
cd src && python3 ../tests/u-x.py                  # the X box of abilities and spells
cd src && python3 ../tests/u-images.py             # card pictures: Scryfall's answers (faked), request rate, direct links
cd src && python3 ../tests/u-online.py             # interface test for watching others play online: details, arrows, menu, shortcuts, log
cd src && python3 ../tests/u-priority.py           # turn, step, priority and the opponents' panels at every supported size
cd src && python3 ../tests/u-design.py             # card details, cast box, picture tiles and stops table at every supported size
cd src && node ../tests/u-menu.js                  # main menu end to end, desktop and phone (needs the playwright npm package)
cd src && node ../tests/u-flow.js                  # tempo "Flowing" in solo play: what asks, what goes on by itself, first and double strike
cd src && node ../tests/nd.js 60     # 60 seconds of computer games with the built-in decks
cd src && node ../tests/rnd.js       # games with random cards
python3 tools/command-reference.py   # regenerate reference/commands.md
```

The build and the rule tests need only Node 22 or newer; the build output is byte-identical on every platform, and CI fails if the committed `docs/index.html`, `src/cards.gz`, `src/engine.js`, `src/decks.js` or `tests/test-decks.js` differ from a fresh build. The server needs Bun (on Windows it may only be in `~/.bun/bin`). Python 3 is needed for the data tools, the command reference and the interface tests; the latter two also need `pip install playwright` and `playwright install chromium` (set `PYTHONUTF8=1` on Windows). Build before running tests that use `src/out/test.html`.

## Before every commit that changes `src/`

1. `bash build.sh`, then the rule tests and the affected interface tests. After engine or AI changes run `nd.js` too.
2. **Version number:** every push or merge into `main` that changes the game raises the minor number in `src/VERSION` (`24.0` → `24.1`) and adds an entry to `CHANGELOG.md`, before building. Whoever brings the change into `main` does it, not the author of a pull request and not in `card-learning`. Only the repository owner decides on a new major number. Rules: [CHANGELOG.md](CHANGELOG.md). Commit the built `docs/index.html` with it. Commit title: `Version NN.N: …`.

## Traps

- The built page puts `engine.js` and `ui.js` into one script scope: a new top-level name in one must not exist in the other.
- The interface is split into parts: `ui.js` only holds the start and markers; `src/ui-parts.js` lists every part (`ui-cardtext.js`, `ui-setup.js`, `ui-board.js`, `ui-actions.js`, `ui-flow.js`, `ui-commands.js`, `ui-online.js`, `ui-operator.js`, `ui-decksync.js`, then `learn-ui.js`, `ui-plus.js`, `ui-menu.js`, `ui-table.js`, `ui-phone.js`, `sound-synth.js`, `ui-sound.js`) in the order they are inserted. The build and the server both use it. A new part goes into that list.
- `HU` is the seat of the local player (0 in solo play). Write `=== HU` / `!== HU` for "my" checks, never `!x.i`, `=== 0` or `G.players[0]`. Solo play must keep working unchanged.
- `src/decks.js` is generated from `decks/` (sample decks) by the build, `tests/test-decks.js` from `decks/` plus `tests/decks/`; `out/test.html` adds the test decks to `PRE`. Never edit the generated files. Rule tests require `./test-decks.js`. Never put a real player's deck into the repository.
- `src/ui-plus.js` is inserted into `ui.js` at `/*PLUS*/`; its names live inside `PLUS`, and it adds handlers to `H`. Drag and drop must call the same handlers as clicks.
- `src/ui-plus.js`, `src/ui-menu.js`, `src/ui-setup.js`, `src/ui-actions.js`, `src/ui-flow.js`, `src/ui-commands.js`, `src/deckio.js` and their CSS are formatted with Prettier (`.prettierrc.json`): `bunx prettier@3 --write <file>`. The older files keep their compact style; format a file only when nobody else is editing it, since it touches every line.
- `src/ui-menu.js` is inserted at `/*MENU*/` (names inside `MENU`): main menu (`U.view==='home'`), settings page and tutorial. The page opens on the main menu; `out/test.html` starts on the setup page so the interface tests stay unchanged.
- Sounds: `src/sound-synth.js` (`SYNTH`, calculates every sound, no browser functions) and `src/ui-sound.js` (`SOUND`, compares the table before and after each `render()` and plays what changed; the engine knows nothing about sounds). A recording in `src/sounds/` replaces the sound of the same name ([how](src/sounds/README.md)). The repository owner chose these sounds: don't change one that is already there without asking. Tests: `tests/sc-sounds.js`, `tests/u-sound.py`.
- Edit rule sources under `src/engine/` ([file map](src/engine/README.md)). `src/engine.js` is generated. Run `node src/engine/build.cjs` before direct Node or server tests and `node tools/build.mjs` before committing. Commit the regenerated files with the sources. Resolve conflicts in the sources and rebuild.
- Edit the smart AI in `src/ai.js`. The assembler inserts it between `/*AI-START*/` and `/*AI-END*/` and derives the split second list from Oracle data.
- `src/cards.gz` is generated by `merge.js` from `raw.txt`, `ora.json`, `rules.js`, `learn.js`, the translated Forge scripts (`forge.json`, switched on by `forge-passed.json`) and the face data (`face-colors.json`, `prepare-faces.json`). Never edit it by hand. Token order must not change; add new tokens at the end.
- Hand-checked card rules go into `src/rules.js`, with commas inside nested rules written as `@` and commas in names as `‚` (U+201A). Check them against the card's original text in `ora.json`.
- If the same trigger appears in the database and in the text reader, the effect happens twice. `merge.js` removes duplicates; check new patterns for this.
- The game state `G` must stay plain JSON. Undo, saving and the AI's look-ahead depend on it.
- Copy spells must not be able to copy each other endlessly (`csNur`).
- Boards with hundreds of creatures occur. Avoid work per pair of creatures in `smart`, `evalS` and the filters.
- A card only counts as automatic if nothing is missing. If part of it isn't covered, keep a `?` prompt so the player is told, instead of dropping it silently.

## Server and deployment

- The self-hosted server is `server/` and runs on Bun (`Bun.serve`, WebSocket lobby on `/ws` in `server/lobby.mjs`). No packages and no file access per request; extend the CSP in `server/app.mjs` when the page starts loading from a new host. Build and rule tests stay on Node.
- Online play is described in `MULTIPLAYER.md`. The server runs each online game in a worker (`server/game.mjs`, `server/engine-host.js`) and sends every seat only its own view; browsers send commands. Every change a player makes must be a command in `CM` (`src/ui-commands.js`) with plain arguments (ids, numbers, strings), called through `act('name', {…})` or `cmd(…)`: a closure passed to `act` only works in solo play. The client must cope with face-down cards (`k === HIDK`) in other hands and in libraries. Operator mode (host, handed-over role, sub-operators) is in `server/operator.js` and `src/ui-operator.js`.
- `tests/online.py` plays a game between two real browsers through the server and checks every message for hidden cards (needs Bun, Playwright and a build).
- Accounts (`server/accounts.mjs`, `server/auth.mjs`, `server/admin.mjs`, `server/pages/`): every path except `/login`, `/welcome`, `/robots.txt` and a bare `/healthz` needs a login. Only one admin, created with `bun server/admin.mjs setup` on the server; no web request may ever make someone admin or create an account without an invitation. Admin endpoints answer 404 to everyone else. The admin center (`/admin`, `server/pages/admin.*`) shows accounts, every deck with its size, storage and the settings in the `settings` table (`SETTINGS` in `server/decks.mjs`); no player numbers anywhere. Tests: `tests/server/accounts.test.mjs`. A server started by hand needs `DATA_DIR`, or `ACCOUNTS=off` with `HOST=127.0.0.1`.
- Decks in the account (`server/decks.mjs`, `src/ui-decksync.js`, described in `MULTIPLAYER.md`): the server holds each account's decks and the standard decks (for computer opponents only; there is no `/decks.json`); `S.lists` is the browser's cache. Any code that changes `S.lists` must end with `save()`, which sends the change. Tests: `tests/server/decks.test.mjs`.
- Deployment (Docker on a home server, frp tunnel, Caddy on a VServer) is in `deploy/`. Use placeholders there, never real hostnames, user names or IPs.

## Agreed goals

1. **Learn new cards better, so that almost everything runs automatically** (branch `card-learning`). Start with `node tools/coverage.js`.
   - Baseline at version 17: 58.3 % of the finished card data is fully automatic. The text reader alone, which a brand-new card relies on, understands 30.9 %. 17,208 cards are blocked by exactly one sentence.
   - On 2026-12-23 (version 23): 48.9 % of the finished card data (16,647 of 34,056), 48.5 % for the text reader alone, 13,651 cards blocked by exactly one sentence.
   - Extend `src/learn.js` pattern by pattern, most common first. Spot-check at least ten cards per pattern against the original text; a wrong rule is worse than a prompt.
   - For what remains: let an AI translate cards into the shorthand on the server (the instruction text is `OPH` in `src/learn-ui.js`), and accept a result only after the existing check (`pruef` in `src/learn-ui.js`), which includes a trial game.
   - The engine has operations for voting, goad, dungeons and initiative, day/night, regeneration shields on other cards, morph and disguise, but many cards with these mechanics still ask. Missing engine support is listed in `reference/commander-v23/Card-learning-requests.md`.
2. **Make new decks easier to set up:** paste an Archidekt link instead of a text list. Browsers can't call Archidekt directly (CORS), a server can. Done on the self-hosted server: `/api/deck?url=` in `server/app.mjs` reads Archidekt and Moxfield links; everywhere else decks come from files (`src/deckio.js`).
3. **Host it on a server and play with four people.** Done, see `MULTIPLAYER.md`.
   - The server runs the same `src/engine.js` as the page (on Bun). No port to another language is needed.
   - Any seat can be a person or a computer. Rooms have an invite link, reconnect, a time limit per decision and spectators.
   - The server holds the state and must never send other players' hands or any library order to a client.
   - The server also fetches decks. Learned cards are shared with everyone in that game; storing them on the server for all games is still open.

Smaller ideas: backup file for own lists and settings, series of automatic games with win rate and card statistics, test hands. (All three exist since version 18: "Back up everything" on the settings page and in the deck library, "Simulate" on the main menu, "Opening hand" in the deck editor.)
