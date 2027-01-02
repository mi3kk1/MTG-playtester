# Online play and accounts

Status: **games can be played online.** The server runs on Bun and has a WebSocket lobby on `/ws` (`server/lobby.mjs`).
The start page has two tabs, "Solo against the computer" and "Online with friends"; the online tab appears only when the
page is served by this server. At a table everyone chooses a deck and says "I'm ready", the host adds computer opponents
if wanted and starts the game once everyone is ready. A seat survives a reload or a short connection loss (token in the
tab, one minute of grace). Accounts: the self-hosted server requires a login, sign-up only with an invitation from the admin (see "Accounts" below).
Read [HANDOVER.md](HANDOVER.md) first for how the engine works.

## Goal

Two to four friends play at one table over the internet, each from their own browser, with computer opponents only
where the host adds them. Solo play in the browser and the offline HTML file keep working as they do today.

## How a table works

1. Someone opens the "Online with friends" tab, enters a name and clicks **Open a table**. They are the host.
2. The host sends the invite link (`?table=CODE`) or the 6-letter code. Up to four players sit at a table.
3. Everyone picks a deck in "Your deck" (one of the round's decks or a pasted list). The list shows each player's deck
   and whether they are still choosing or ready.
4. Everyone except the host clicks **I'm ready**. The host may add computer opponents in free seats and remove them again;
   there are none unless the host adds them.
5. The host chooses how strong the computer plays and the mulligan rule, and clicks **Start game**. Below the button it
   says why it is still locked (fewer than two players, someone without a deck, someone not ready, someone offline).
6. During the game a bar at the top says whose decision it is ("Your decision", "Waiting for Ben …"). The others can
   look around the table meanwhile, but not into other hands or any library. The host can end the game for everyone; then everyone is back at the table, the ready
   flags are reset and the next game can start.
7. Whoever clicks **Leave** during a game hands their seat to the computer. A lost connection keeps the seat for one minute.

## Architecture (as built)

```
Browser A ─┐                      ┌─ table 1: seats, decks, ready flags ── worker: engine.js + ui.js commands, G
Browser B ─┼─ wss://…/ws ─ server ┤
Browser C ─┘   (Caddy, frp)       └─ table 2: …
```

- **The server holds the game.** When the host starts, the server builds the game from the decks chosen at the table
  and runs it in a worker per table (`server/game.mjs`, `server/game-worker.mjs`), so a long computer turn at one table
  does not hold up the others. The worker evaluates `engine.js`, `learn.js`, `decks.js`, `ui.js` and
  `server/engine-host.js` in one scope, as the build does for the page, with a small stand-in for the browser. The
  computer opponents run there too. The host's browser only looks up cards the card data doesn't know (Scryfall) and
  sends them with `deal`.
- **Players send commands.** Every change a player makes goes through a named command in `CM` (`ui.js`) with plain
  arguments: `act('cast', {id, o})`, `act('blk', {bl})` and so on. Solo play runs them in the browser; online, the
  browser sends `{t:'act', n, a}` and the server runs the same command with `HU` set to that player's seat. The server
  accepts a command only from the seat whose decision it is (`owner()`), and only with card ids that seat can see.
  Effects of a human that need no decision run on the server (`drive()` in `engine-host.js`), as `go()` does in solo.
- **Each player sees only their own view.** After every change the server sends each seat `view(G, seat)`: other
  players' hands and every library arrive as face-down cards (`{id, k: HIDK}`, with ids that change every time), and
  other players' pending effects without details. Your own library is shown only as far as needed: the top cards
  while an effect lets you look at them (scry, surveil, dig, Fact or Fiction, play from the top), the whole library
  in name order (not in library order) while you search it. Looking at your own library by hand is allowed and is
  written to the log for everyone.
- **Each browser draws the table from its own seat.** `ui.js` uses `ME()` = `G.players[HU]`; the opponents are the
  other seats in turn order. While someone else decides, the buttons are off and the bar at the top says who it is.
- **The engine knows several humans.** Every waiting decision in `G.prompts` carries the seat it belongs to (`h`),
  `needMe(it, seat)` asks a given seat, `it.okh` records who passed, and the log speaks of players by name in online
  games (`G.net`). An online game ends when only one player is left or no human is left. Rule tests: `tests/sc10.js`.
- **Undo** stays a solo feature.
- **Spectators.** Who opens an invite link while a game runs watches it: a view with seat -1 (no hand, no library),
  sent by the worker next to the players' views. The table page lists them; when the host takes the table back they
  get the free seats. Spectators can chat but not act.
- **Another game.** Guests press "Play again with this table" on the end screen and are ready again as soon as the
  host takes everyone back to the table.
- **Chat.** Everyone at a table can write short messages, in the lobby and during the game (the "Chat" button in the
  bar). The server keeps the last 30 lines for players who join or come back (`chat`, `chatlog` in `server/lobby.mjs`).
- **Getting there.** The online tab is always shown. On a page that did not come from the game server (GitHub Pages,
  a file) it explains how to start one (`start-server.cmd`, `start-server.sh`, `bun start`) and opens a server address.
  A host who opened `localhost` gets invite links with the computer's network address (`/healthz` tells local pages
  their `lan` addresses). A browser remembers its last table for three hours and offers "Return to the table", also
  after the tab was closed.
- **End screen.** Every player sees their own statistics (`G.sts[seat]`: spells countered, cards removed, board wipes, damage). The host takes everybody back to the table; the others wait or leave.
- **Time per decision.** The host chooses it before the start (3 minutes by default; 1 or 10 minutes, or no limit;
  `opts.clock` in seconds). `server/game-worker.mjs` keeps the clock: it starts when a decision passes to a player and
  again after each of their commands. When it runs out, the computer plays for that seat (`away` in
  `server/engine-host.js`; effects waiting for the player's choices go on the stack the computer's way) until the player
  presses "Take my seat back" (command `back`). Views carry `clock: {s, left}` for the bar's countdown. A player whose
  connection is lost keeps the seat for a minute (`GRACE_SECONDS`); after that the computer plays for them in the same
  way, and after reconnecting (reload, the same browser tab) they take the seat back, for up to three hours.
  While every player is offline the game stands still: no clock runs, the computer takes no seat, and whoever comes back
  first goes on (`hold`). If the server needs the memory, it closes the table that was left alone for the longest time.
- **The host role** survives a reload. After the grace time the next player online holds it, and the host gets it back on
  returning; the operator role goes with it unless it was handed to another player. If the host's connection drops, or anyone leaves, between "Start game" and
  the deal, no cards are dealt and everyone is back at the table (`cancelDeal` in `server/lobby.mjs`).
- **Opening hands.** Everyone chooses at the same time: the prompts `mull` and `bottom` of all seats are open together
  (`sharedPrompt` and `openSeats` in `src/ui-online.js`, as with blocks), each with its own decision number and clock. The
  game starts when the last one has kept. Until then a seat can send nothing but `keep`, `mull` and `picked`.
- **Operators.** Every `op` command is checked in `server/operator.js`. The operator is the host, or the player the role was
  handed to (`G.opr`; views carry the seat as `opl`); `lead {p}` hands it over, and the host can always take it back.
  `sub {p, on}` names sub-operators (`G.subs`): they use the whole panel and may switch the mode on, but can't name
  operators or remove players. Whoever leaves the table loses the role; it goes back to the host.
- **Stops and "Moment!".** Each player picks phases in the stop strip (kept in their browser) and the browser sends
  them with the command `stops` (`G.stops[seat] = {seat whose turn: bits}`, bit k = phase k of Untap, Upkeep, Draw,
  Main 1, Combat, Main 2, End; `G.mom[seat]` = Moment! seconds). Every phase of a turn is a task `{t:'stp',k,p}` in
  `advance()`; there the game halts for each human with that stop, in turn order from the player taking the turn, and
  `owner()` gives them the decision until they send `pass`. When the clock runs out at a stop, the seat passes
  (`passStop`), the computer does not take it over. When someone else's triggered ability goes on the stack, players
  with Moment! seconds get a window (`it.mw`): `moment` halts it and gives that player the decision on it, `mpass`
  lets it go, and the worker closes the window when the time is up (`momentArm`/`momentEnd`; views carry `mwl`, the
  ms left). The window depends only on the players' settings, never on their hands, so it gives nothing away.

### What is protected, and what isn't

- No browser receives another player's hand, any library order, or library cards it may not look at. The server
  tests (`tests/server/game.test.mjs`) and `tests/online.py` (two real browsers) check every message for this.
- Since version 24.5 the tools below work online only while operator mode is on (`G.op`), also leaving out a forced
  sacrifice ("Prevented", command `skip`).
- The manual tools of the playtester (move a card, change life, mill, take control …) stay available to the player
  whose decision it is, as in solo play. They can only name cards that player can see.
- The log is per player: a line that names a card only one player may know (a card found and put into a hand, a card put on top of a library, a card moved by hand out of a hand or library) reads "a card" for everybody else (`log(p, s, k, x)`, `x` is the short version). Cards exiled face down (`fdx`) and face-down creatures (`vr: 'fd'`) show as face-down cards to the other players.

## Lobby protocol (version 3)

Messages are JSON with a type field `t`; the full list is at the top of `server/lobby.mjs`.

| From the browser | Meaning |
|---|---|
| `hello {name}`, `resume {token}` | introduce yourself, or take back your seat after a reload |
| `create`, `join {code}`, `leave` | open, join, leave a table |
| `deck {label,text,c}`, `ready {on}` | your deck, your ready flag |
| `addai`, `delai {i}`, `start {opts}`, `end` | host only: computer opponents, start, end the game |
| `deal {learned}` | host only, after `decks`: cards the browser looked up; the server then deals |
| `act {n,a}` | a command (`CM` in `ui.js`) with its arguments |

| From the server | Meaning |
|---|---|
| `welcome {id,token}` | your connection id and the token for `resume` |
| `room {code,host,playing,seats,ai}` | the table as everyone sees it |
| `decks {opts,players,unknown}` | to the host at start: names, deck labels and the names of the cards the card data doesn't know (to look up); never the decklists |
| `view {seq,seat,g}` | the game as this player may see it, after every change |
| `error {code,msg}` | e.g. `full`, `code`, `playing`, `host`, `few`, `deck`, `ready`, `offline`, `act` (a refused command) |

## Accounts

Built (`server/accounts.mjs`, `server/auth.mjs`, `server/admin.mjs`, pages in `server/pages/`). Setup and security details:
`deploy/README.md`, "Accounts" and "Security".

- `bun:sqlite` database `DATA_DIR/accounts.sqlite`: users (argon2id hash), sessions and invitations (only SHA-256 hashes of
  their tokens), security log.
- One admin, the server owner. The first admin account comes from `bun server/admin.mjs setup` on the server; the
  database refuses a second. Only the admin (admin page `/admin`, hidden from everyone else) or the command line create
  invitations. Each invitation creates one account.
- Pages: `/login`, `/welcome#TOKEN` (sign-up or new password), `/account` (change password, log out), `/admin`.
- Everything else needs a login. The game page learns the account from `/healthz` (`user: {name, admin}`); online the
  player's name is the account name (`hello` is ignored), and a seat can only be taken back by the same account.
- Logging out, a new password, disabling or deleting an account closes that account's WebSockets (close code 4001).
- `ACCOUNTS=off` exists for tests and is only accepted with `HOST=127.0.0.1`.

### Decks in the account

Built (`server/decks.mjs`, `src/ui-decksync.js`). The server keeps the master copy, the browser a cache:

- Each account's own decks are in the `decks` table. The deck library, the editor, pasted lists, deck files and
  Archidekt/Moxfield links work as before; `save()` calls `DSYNC.hook`, and a moment later only changed lists are sent
  (`/api/decks/save`, `/list`, `/delete`, `/import`). Every save raises `rev`; a save based on an old rev is refused
  (409), the server's version wins and the browser keeps its own as a copy "(this device)".
- The server checks every list before storing it: at most 250 cards, 400 lines and two commanders, quantities 1–99, no
  control characters, and the Commander singleton rule (basic lands and "any number of" cards are exempt). A refused
  list stays in the browser, marked "Not saved in your account", and is sent again once it is changed.
- Lists made before logging in go to the first account that logs in in that browser; another account in the same
  browser gets its own lists.
- A player sees only the decks of their own account (and the sample decks that come with the game). No decklist of a
  player is part of the repository or the page, and there is no `/decks.json`.
- Standard decks are rows without an owner, used for computer opponents. The admin adds (Archidekt link) and
  removes them in the admin center, and the server fetches them from Archidekt once a day.
- Admin center (`/admin`, only the admin): overview with the number of accounts and decks, the size of the decklists,
  the database file and the free disk space; every account with its decks and storage; every deck on the server with
  a delete button; settings stored in the database (`settings` table): whether computer opponents may play any
  player's decks or only the host's own (`botDecks`), and the number of decks per account (`deckLimit`). Deleting an
  account deletes its decks (foreign key with ON DELETE CASCADE).

### Decks for computer opponents

With accounts every logged-in player sees the names of all decks (`/api/decks/catalog`: each active account's decks
with at least 40 cards, and the standard decks); the lists stay on the server. On the table page the host searches a
player (players at the table first, the standard decks count as one more player), then picks one of their decks or
"Random deck". The browser sends `{t:'addai', pick:{deck:id}}` or `{pick:{random:accountId|'std'}}`; the lobby takes the
list from the database (`pickForBot` in `server/decks.mjs`). A random deck shows as "Random deck" in the lobby, and a
random standard deck plays under the name "Computer"; the commander is visible once the game starts, as always.
Without accounts the old deck menu stays.

Possible next steps: a list of friends' open tables, game history.

## Order of work

Each step ends with all existing tests green (`npm test`, the interface tests in `tests/u*.json`) and solo play unchanged.

1. ~~Engine: more than one human~~ (done: `HU`, prompts with `h`, `needMe` per seat, `tests/sc10.js`).
2. ~~Lobby with decks, ready, computer opponents, start and state relay~~ (done: `server/lobby.mjs`, `tests/server`).
3. ~~Interface: online tab, table page, game handover between browsers~~ (done: online block in `ui.js`).
4. ~~**Accounts and invitations**~~ Done: see "Accounts" above.
5. ~~**A clock** so one absent player cannot stall the table.~~ Done: see "Time per decision" above.
6. ~~Stricter model: server-side engine and `view(G, seat)`~~ (done: `server/game.mjs`, `server/engine-host.js`).
7. Spectators, game history, rematch.
