# Online play and accounts

Status: **games can be played online.** The server runs on Bun and has a WebSocket lobby on `/ws` (`server/lobby.mjs`).
The start page has two tabs, "Solo against the computer" and "Online with friends"; the online tab appears only when the
page is served by this server. At a table everyone chooses a deck and says "I'm ready", the host adds computer opponents
if wanted and starts the game once everyone is ready. A seat survives a reload or a short connection loss (token in the
tab, one minute of grace). Accounts are not built yet; names are free text.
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
   look at every card meanwhile. The host can end the game for everyone; then everyone is back at the table, the ready
   flags are reset and the next game can start.
7. Whoever clicks **Leave** during a game hands their seat to the computer. A lost connection keeps the seat for one minute.

## Architecture (as built)

```
Browser A ─┐                      ┌─ table 1: seats, decks, ready flags, latest game state + number
Browser B ─┼─ wss://…/ws ─ server ┤
Browser C ─┘   (Caddy, frp)       └─ table 2: …
```

- **One browser holds the game at a time.** The engine runs in the browsers, exactly as in solo play. The browser of the
  player who has to decide (`owner()` in `ui.js`) holds `G`, runs `engine.js` and the computer opponents, and sends the
  new state after each step. When the decision passes to another player, that browser takes over. While computer opponents
  play, the last holder runs them. The server relays the states and keeps the latest one for reloads.
- **States are numbered** (`seq`). The server accepts only the next number; a browser that was too late gets the current
  state back. Messages up to 400 KB (a game state is about 35 KB).
- **The engine knows several humans.** `HU` in `engine.js` is the seat of the local browser. Every waiting decision in
  `G.prompts` carries the seat it belongs to (`h`), `needMe(it, seat)` asks a given seat, `it.okh` records who passed,
  and the log speaks of players by name in online games (`G.net`). An online game ends when only one player is left or no
  human is left. Rule tests: `tests/sc10.js`.
- **Each browser draws the table from its own seat.** `ui.js` uses `ME()` = `G.players[HU]`; the opponents are the
  other seats in turn order.
- **Undo** stays a solo feature.

### What this model does not protect

The whole game state reaches every browser, so a player who opens the developer tools can see other hands and the order
of the libraries. Among friends that is acceptable; it keeps the server small and the engine in one place. The stricter
model below is the next step if that ever matters.

### Stricter model (later)

- The server holds `G` per table, runs `engine.js` (it runs unchanged under Bun) and checks every action with the same
  engine functions the interface uses (`canCast`, `abil`, `canBlock` …).
- `view(G, seat)` replaces other players' hands and every library with counts before sending. Randomness stays on the
  server (`E.RND` per table).
- The computer opponents then run on the server; they use a time budget, so the server needs a worker per table.

## Lobby protocol (version 2)

Messages are JSON with a type field `t`; the full list is at the top of `server/lobby.mjs`.

| From the browser | Meaning |
|---|---|
| `hello {name}`, `resume {token}` | introduce yourself, or take back your seat after a reload |
| `create`, `join {code}`, `leave` | open, join, leave a table |
| `deck {label,text,c}`, `ready {on}` | your deck, your ready flag |
| `addai`, `delai {i}`, `start {opts}`, `end` | host only: computer opponents, start, end the game |
| `state {seq,g}` | the holder's new game state |

| From the server | Meaning |
|---|---|
| `welcome {id,token}` | your connection id and the token for `resume` |
| `room {code,host,playing,seats,ai}` | the table as everyone sees it |
| `decks {opts,players}` | to the host at start: everyone's deck, to deal the game |
| `state {seq,g,from}` | the latest game state |
| `error {code,msg}` | e.g. `full`, `code`, `playing`, `host`, `few`, `deck`, `ready`, `offline` |

## Accounts

Accounts are the next step now that games run online. Until then the whole site can be protected with one shared
password in Caddy (`deploy/README.md`, "Password for the site").

Plan for a small group of friends, without outside services and without new packages:

| Part | Choice | Why |
|---|---|---|
| Joining | invitation links created by an admin (a small command in `server/`) | no open sign-up, no spam, no e-mail needed |
| Login | user name + password, hashed with `Bun.password` (argon2id, built into Bun) | no dependency; passkeys can follow later |
| Session | random token in an `HttpOnly; Secure; SameSite=Strict` cookie, stored hashed on the server | not readable by page scripts; the WebSocket checks the same cookie on connect |
| Storage | `bun:sqlite` (built into Bun) in the existing data volume | one file, easy to back up |
| Protection | login attempts limited per IP and per name, `Origin` check on the WebSocket, size limits per message | |

What accounts then give you: a fixed name, your own decklists on the server (available on every device), a list of open
tables of your friends, and later a game history.

## Order of work

Each step ends with all existing tests green (`npm test`, the interface tests in `tests/u*.json`) and solo play unchanged.

1. ~~Engine: more than one human~~ (done: `HU`, prompts with `h`, `needMe` per seat, `tests/sc10.js`).
2. ~~Lobby with decks, ready, computer opponents, start and state relay~~ (done: `server/lobby.mjs`, `tests/server`).
3. ~~Interface: online tab, table page, game handover between browsers~~ (done: online block in `ui.js`).
4. **Accounts and invitations** as above.
5. **A clock** so one absent player cannot stall the table (today: one minute after a lost connection the computer takes the seat).
6. **Stricter model**: server-side engine and `view(G, seat)`, if hidden information has to be protected.
7. Spectators, game history, rematch.
