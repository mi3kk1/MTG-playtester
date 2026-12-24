# Hosting without an own server

The game server is one Docker image (`Dockerfile` in the repository root) that needs no database: any service that
runs a Docker image as a web service with WebSockets can host it.

**Accounts need a persistent disk** mounted at `/data`: the account database lives there. Without one, every restart
would delete all accounts. You also need a shell on the service (most offer a console) to run
`bun server/admin.mjs setup` once for your admin account; see `deploy/README.md`, "Accounts". Nobody has to install anything; everybody just
opens the address the service gives you.

What the service must offer:

- builds from a Git repository with a `Dockerfile` (or runs a prebuilt image),
- passes WebSocket connections through (needed for online play, path `/ws`),
- gives the container a `PORT` environment variable or lets you choose the port (the image listens on `$PORT`, default 8080),
- HTTPS (all of them do).

Online games live in the server's memory: when a free service puts the container to sleep after some idle time or
restarts it, running games end. Tables are open again as soon as somebody visits the page. With the disk mounted at `/data`
the decklists from Archidekt are refreshed once a day, too.

## Example: a Docker web service

These steps work the same way on most hosts (Render, Railway, Koyeb, Fly.io and others name the buttons slightly
differently; check their current documentation, free plans change often):

1. Fork or connect the repository and pick the branch to deploy.
2. Create a new **web service** from it and choose **Docker** as the runtime. Build context: the repository root.
3. Port: 8080, or leave it to the service if it sets `PORT` itself.
4. Health check path: `/healthz`.
5. Optional environment variables: `MAX_ROOMS` (default 50), `MAX_GAMES` (default: by memory), `GRACE_SECONDS` (default 60), `NO_INDEX=1` (default:
   ask search engines to stay away), `WS_ALLOWED_ORIGINS` only if the page is served from another address than the server.
6. Deploy, open the address, choose **Play online**, open a table and send the invite link.

The container needs about 100 MB of memory plus 100 to 140 MB per running game. The server starts only as many games as fit into the container's limit: 2 with 512 MB, 5 with 1 GB.

## Checking it

- `https://<your-address>/healthz` answers `{"status":"ok", …}`.
- The online page offers "Open a table". If it says the page did not come from the game server, the address is not
  the server's (for example GitHub Pages).
- If tables open but games never start, the service probably blocks WebSockets.
