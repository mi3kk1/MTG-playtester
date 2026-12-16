# Plan: online play and accounts

Status: the server runs on Bun and has a WebSocket lobby on `/ws` (`server/lobby.mjs`): names, tables with a 6-letter code, seats, host, and a seat that survives a reload or a short connection loss (token in the tab, one minute of grace). The start page shows a "Play online" box when it is served by this server: open a table, copy the invite link (`?table=CODE`), join with a code, see who has arrived. The game itself is not played over the network yet. Everything below the lobby is planned.
Read [HANDOVER.md](HANDOVER.md) first for how the engine works.

## Goal

Two to four friends play at one table over the internet, each from their own browser, with computer opponents
filling empty seats. Solo play in the browser and the offline HTML file keep working as they do today.

## Where the code stands

| Ready | Missing |
|---|---|
| `engine.js` runs in Node without a browser | the engine assumes **one** human, who is player 0 |
| the whole game is one JSON object `G` | decisions for the human live in one global list `G.prompts` |
| opponents can play any seat (`p.ai`) | `G.mine` means "the human may act now", for one human only |
| HTTPS, tunnel and reverse proxy carry WebSockets as they are | the lobby has no game attached yet |
| WebSocket lobby on `/ws` with tables and seats (Bun.serve) | no accounts yet: names are free text |
| "Play online" box on the start page, invite link, reconnect after a reload | the table cannot start a game yet |

Places that hard-code the single human: `G.players[0]` in `engine.js` (lines with `const me=G.players[0]` and the prompt
handling at the end of `advance`) and in `ui.js`; 21 checks of `!p.ai` in `engine.js` that mean "the human".
Prompt types that have to become per player: `disc`, `sac`, `keep`, `mull`, `block`, `top`, `tax`, `shock`, `due`, `bra`.

## Architecture

```
Browser A ─┐                      ┌─ room 1: G (engine.js), seats, clock
Browser B ─┼─ wss://…/ws ─ server ┤
Browser C ─┘   (Caddy, frp)       └─ room 2: …
```

- **The server is the referee.** It holds `G` for each room and runs `engine.js`. Browsers send what they want to do
  (cast this card, block with these creatures, keep this hand). The server checks it with the same engine functions the
  interface uses today (`canCast`, `abil`, `canBlock` …), applies it and calls `advance()`.
- **Each player sees only their own view.** Before sending, the server replaces other players' hands and every library
  with card backs and counts (`view(G, seat)`). Hidden cards never reach other browsers, so nobody can read them with dev tools.
- **Randomness stays on the server** (shuffles, coin flips), with `E.RND` set per room.
- **Transport:** one WebSocket per browser on the same origin (`/ws`, built into `Bun.serve`, no package), JSON messages
  with a type field `t` (protocol in `server/lobby.mjs`), a version number on every game state so a browser that missed a
  message asks for the full state again. The engine runs unchanged under Bun.
- **The interface talks to an adapter.** Today `ui.js` calls the engine directly. It gets one "local" adapter (solo, exactly
  as now) and one "remote" adapter (WebSocket). The drawing code stays shared.
- **Undo** stays a solo feature; at an online table it would need everyone's agreement.

## Accounts

Accounts only make sense with online play: today there is nothing to store on a server, because games, names and
settings live in each browser. Until then the whole site can be protected with one shared password in Caddy
(`deploy/README.md`, "Password for the site").

Plan for a small group of friends, without outside services and without new packages:

| Part | Choice | Why |
|---|---|---|
| Joining | invitation links created by an admin (`npm run invite`) | no open sign-up, no spam, no e-mail needed |
| Login | user name + password, hashed with `Bun.password` (argon2id, built into Bun) | no dependency; passkeys can follow later |
| Session | random token in an `HttpOnly; Secure; SameSite=Strict` cookie, stored hashed on the server | not readable by page scripts; the WebSocket checks the same cookie on connect |
| Storage | `bun:sqlite` (built into Bun) in the existing data volume | one file, easy to back up |
| Protection | login attempts limited per IP and per name, `Origin` check on the WebSocket, size limits per message | |

What accounts then give you: a fixed seat that survives a reload or a lost connection, your own decklists on the server
(available on every device), a list of open tables of your friends, and later a game history.

## Order of work

Each step ends with all existing tests green (`npm test`, the interface tests in `tests/u*.json`) and solo play unchanged.

1. **Engine: more than one human.** Give every waiting decision the seat it belongs to (`G.prompts` entries with `p`,
   or one list per player), replace `G.players[0]` and the "human" meaning of `!p.ai` with a seat parameter, and let
   `advance()` report *which* seats it waits for. New rule tests for two humans at one table.
2. **Priority for several humans.** Today opponents may respond at fixed points; humans need the same windows, with a
   clock so one absent player cannot stall the table.
3. **`view(G, seat)`** that hides private information, with tests that no hidden card leaks.
4. **Rooms and WebSocket protocol** in `server/`: create, join with a code, seats and reconnect are done (lobby); still
   missing: ready, game actions, state updates.
5. **Interface adapter** in `ui.js`: local and remote. The lobby box exists (`onBox` in `ui.js`); it gets a start button once the game runs on the server.
6. **Accounts and invitations** as above; until then a nickname and a room code are enough to play.
7. Spectators, game history, rematch.

Steps 1 to 3 touch the engine and are the largest part. They can be built and tested without any network code.
