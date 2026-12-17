# Commander Playtester

A playtester for Magic: The Gathering (Commander) in a single HTML file. Play your own deck against up to three simulated opponents that use real decklists.

Once GitHub Pages is enabled (branch `main`, folder `/docs`), the game runs as a website. The version number is shown on the start page and in the menu; every version change appears in the history as "Version NN".

## Playing

The page opens on a main menu: **Continue** (the last game, saved automatically), **Play solo** (your deck against one to three computer opponents), **Play online** (a table with friends over the server, see Self-hosting), **Decks** (library, editor, import and export), **Simulate** (many automatic games with win rate), **Tutorial** (a guided practice game) and **Settings** (look, playmat, table behaviour, names, backups). At the table, cards can be dragged or clicked; press `?` for all shortcuts.

## Structure

| Folder | Content |
|---|---|
| `src/` | source code and card data |
| `src/engine.js`, `src/ai.js` | game rules and opponents |
| `src/rules.js` | card rules checked by hand |
| `decks/` | built-in decks, one file per deck (any format the game imports); the build writes them into `src/decks.js` |
| `src/deckio.js` | reads and writes deck files (Cockatrice, Moxfield, Archidekt, Arena, MTGO, Forge, XMage, CSV, JSON) |
| `src/ui-plus.js`, `src/ui-plus.css` | deck library, deck editor, file import, drag and drop, keyboard shortcuts |
| `src/ui-menu.js`, `src/ui-menu.css` | main menu, settings page, tutorial |
| `src/ui.js`, `src/ui.html`, `src/learn-ui.js` | interface |
| `docs/` | finished website and `decks.json` (current decklists) |
| `tests/` | rule tests (`sc*.js`), server tests (`server/`), interface tests (`u*.py`), computer games (`nd.js`, `rnd.js`) |
| `server/` | self-hosted web server and WebSocket lobby (Bun, no dependencies) |
| `deploy/` | setup for a home server and a VServer (Caddy, frp) |
| `tools/` | fetch decklists, prepare card data |
| `reference/` | generated list of all rule commands |

New to the code, or planning a port to another language? Start with [HANDOVER.md](HANDOVER.md). Working with Claude Code? It reads [CLAUDE.md](CLAUDE.md) automatically.

## Build and test

Requires Node 22 or newer. Python 3 is only needed for the data tools and the interface tests. In Bash (Linux, macOS or Git Bash):

```bash
bash build.sh       # builds docs/index.html and src/out/Commander-Playtester_vNN.html
bash tests/run.sh   # rule tests
npm test            # rule tests (Node) and server tests (Bun)
```

Without Bash, `node tools/build.mjs` builds the same files. The output is byte-identical on every platform. The version number is in `src/VERSION`. Changes to the opponents belong in `src/ai.js`; `build.sh` inserts them into `engine.js`.

## Self-hosting

The game can also run on an own server with Docker, behind HTTPS on an own subdomain:

```bash
docker compose up -d --build     # game on http://127.0.0.1:8080
bun server/index.mjs             # without Docker: needs Bun, listens on all interfaces, no deck refresh unless DATA_DIR is set
```

Quickest way to play together tonight: install [Bun](https://bun.sh) on one computer and double-click `start-server.cmd`
(Windows) or run `./start-server.sh` / `bun start` in the repository folder; no build is needed, the built page is in `docs/`.
The browser opens on the main menu; choose "Play online". After `git pull`, restart the server and reload the page with Ctrl+F5. The server prints the addresses to open, for example `http://192.168.1.20:8080/` for everyone in the same network. For friends
elsewhere, a temporary tunnel is enough, e.g. `cloudflared tunnel --url http://localhost:8080` prints a public https
address to send them (see the end of [deploy/README.md](deploy/README.md)). Settings by environment variable: `PORT`,
`MAX_ROOMS`, `GRACE_SECONDS` (how long a seat waits for a lost connection, default 60).

Without any own computer running: [deploy/CLOUD.md](deploy/CLOUD.md) shows how to host the Docker image on a cloud service.

The server is in `server/`. It runs on [Bun](https://bun.sh) and needs no packages; `/ws` is the WebSocket for online play. Served by it, the start page gets a second tab, "Online with friends": open a table, send the invite link, everyone picks a deck and says they are ready, the host adds computer opponents if wanted and starts the game; each player then plays from their own browser. On GitHub Pages and from disk the tab does not appear and the page works as before. [deploy/README.md](deploy/README.md) describes the full setup with a home server, an frp tunnel and Caddy on a VServer. The server has accounts: everyone logs in, and only the server owner can invite people (`bun server/admin.mjs setup` creates the owner's admin account; `start-server` does this on the first start). [MULTIPLAYER.md](MULTIPLAYER.md) explains how online play works.

## Decklists

Your own decks come from files: on the start page, "Import deck files" or the deck library reads Cockatrice (`.cod`), text exports of Moxfield, Archidekt, Arena and MTGO, CSV, Forge and XMage (`.dck`), MTGO (`.dek`) and JSON from Moxfield, Archidekt and MTGJSON. Files can also be dropped onto the page, a whole folder at once. The deck editor searches all cards, and decks can be exported again as text, Cockatrice or Forge files. "Back up everything" saves your decks, names, settings and learned cards in one file. When the game runs on its own server (`server/`), a link to an Archidekt or Moxfield deck can be pasted too: the server fetches it (`/api/deck`), because browsers can't read those sites directly.

"Simulate games" lets the computer play your deck against the chosen opponents many times and shows win rates, game length and your most cast cards.

The built-in decks are files in `decks/`. To add one, put its file there (the file name is its key) and build. Text files may start with `// name: …`, `// player: 1` and `// archidekt: 123`.


A GitHub Action fetches the decks in `decks.config.json` from Archidekt every day and stores them in `docs/decks.json`. The "Update decklists" button under Settings, Sample decks loads them from there. To add a deck, add a line to `decks.config.json` with the number from its Archidekt address. `group` is the player number used to sort the deck menu. Please don't put personal names into this repository: names can be entered under Settings, Names and stay in the browser. To run it by hand: "Actions" tab, "Fetch decklists", "Run workflow".

## Legal

The card data in `src/raw.txt` and the rules generated from it come from the [Forge](https://github.com/Card-Forge/forge) project (GPL-3.0). This repository is therefore also licensed under GPL-3.0, see `LICENSE`.

Commander Playtester is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
