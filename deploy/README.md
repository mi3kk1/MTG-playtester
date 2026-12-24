# Self-hosting the Commander Playtester

How to run the game on an own server with Docker, reachable over HTTPS under an own subdomain.
GitHub Pages (`docs/`) keeps working independently of this.

## Overview

```
Browser ─► mtg.<DOMAIN>  (DNS A record → VServer, "DNS only")
        ─► VServer :443   Caddy: HTTPS, Let's Encrypt
        ─► 127.0.0.1:18080 on the VServer  (frps, remote end of the tunnel)
        ─► frp tunnel, opened outgoing from the home server (frpc)
        ─► home server 127.0.0.1:8080 ─► Docker container "commander-playtester"
```

The home router needs no port forwarding and the home IP stays hidden. This is the same path as an existing
frp setup for a game server (for example Minecraft on port 25565); the playtester adds one more frp proxy and Caddy.

| Part | Where | Files |
|---|---|---|
| Game server (Bun, no dependencies; HTTP and WebSocket) | home server, Docker | `Dockerfile`, `docker-compose.yml` (repository root) |
| Tunnel entry | home server, existing frpc | `deploy/home/frpc-playtester.toml` (block to add) |
| HTTPS front | VServer, Docker | `deploy/vserver/` (`docker-compose.yml`, `Caddyfile`, `.env.example`) |

## 1. Home server: start the game

Needs Docker with the Compose plugin and git.

```bash
git clone https://github.com/mi3kk1/MTG-playtester.git ~/playtester
cd ~/playtester
docker compose up -d --build
curl -s http://127.0.0.1:8080/healthz     # {"status":"ok","version":"17",...}
```

The image builds the game from source with Node (about a minute) and runs the server on Bun. The container is reachable only from the home server
itself (`127.0.0.1:8080`). Settings for your own server go into a `.env` file next to `docker-compose.yml`
(`cp .env.example .env`), never into `docker-compose.yml` itself: that file belongs to the repository, and a local change
to it makes `git pull` fail. Another port: set `PLAYTESTER_PORT=8090` in `.env` and use the same port in the frp block.

The container keeps accounts, everyone's own decks and the standard decks in the volume `playtester-data` (`accounts.sqlite`) and refreshes the standard decks from Archidekt once a day. The standard decks are only for computer opponents; you add and remove them on the admin page. No decklist comes with the image: every player imports their own decks into their account (an Archidekt or Moxfield link, or a list).
Settings stay in each player's browser, and open tables and running online games live only in the server's memory (a restart or update ends them).

## 2. Home server: add the tunnel

Add the block from `deploy/home/frpc-playtester.toml` to the existing `frpc.toml`. It uses `127.0.0.1:8080`, which works because frpc runs with `network_mode: host` (as in the Minecraft setup). Then in the frp client folder:

```bash
docker compose restart
docker compose logs --tail 20      # expect: [playtester] start proxy success
```

## 3. VServer: firewall and DNS

1. **Firewall** (e.g. Netcup vFirewall): allow incoming TCP **80** and **443** (optionally UDP 443 for HTTP/3).
   Use the VServer's own IP as destination, as for the existing rules. **Do not** open 18080: the tunnel port must only be reachable from Caddy on the same machine.
2. Optional hardening in `frps.toml`: only allow the ports that are really used, then restart frps:
   ```toml
   allowPorts = [{ single = 25565 }, { single = 18080 }]
   ```
3. **DNS** (e.g. Cloudflare): A record `mtg` → VServer IP, proxy status **DNS only** (grey cloud).

## 4. VServer: start Caddy

```bash
mkdir -p ~/playtester-proxy && cd ~/playtester-proxy
# copy Caddyfile, docker-compose.yml and .env.example from deploy/vserver/ into this folder (scp or git clone)
cp .env.example .env
nano .env                          # PLAYTESTER_DOMAIN, ACME_EMAIL
docker compose up -d
docker compose logs -f             # expect: certificate obtained successfully
```

Then open `https://mtg.<DOMAIN>`.

## 4b. Secret between Caddy and the game server (recommended)

If the tunnel port 18080 on the VServer were open by mistake, anyone could reach the game server past Caddy, without HTTPS and with a made-up address for the rate limits. A shared secret closes that: Caddy adds it to every request, and the game server refuses every request without it.

1. Make a secret once: `openssl rand -base64 33`
2. Put the same value into **both** `.env` files: `PROXY_TOKEN=…` in `~/playtester-proxy/.env` on the VServer and in the `.env` next to `docker-compose.yml` on the home server.
3. Restart both: `docker compose restart caddy` on the VServer, `docker compose up -d` on the home server.
4. Check from a computer outside both networks: `https://mtg.<DOMAIN>` works, and `curl -m 5 http://<VSERVER_IP>:18080/` must time out (firewall closed) or answer `Forbidden` (secret works).

Set it on both machines or on neither: with the secret only on the home server every page answers `Forbidden`.

## 5. Accounts: your admin account and invitations

The whole site is behind a login. Nobody can sign up without an invitation, and only you, the server owner, can invite.

1. In `.env` next to `docker-compose.yml` on the home server, set `PUBLIC_URL` to your address
   (`PUBLIC_URL=https://mtg.<DOMAIN>`), then `docker compose up -d`.
2. Create your admin account. The link comes from the server's command line, so only someone with shell access to the
   home server can get it:
   ```bash
   docker compose exec playtester bun server/admin.mjs setup
   ```
   Open the link within 24 hours, choose your name and a long password. It works once; after that there is exactly one
   admin and the server refuses a second one.
3. Invite friends on the admin page (`https://mtg.<DOMAIN>/admin`, only visible to you) or on the command line:
   ```bash
   docker compose exec playtester bun server/admin.mjs invite 3 "Player 2"   # valid 3 days, once
   ```
   Send each link in a private message. The friend chooses a name and a password and is logged in.

Everything else on the command line (also works without the admin page, e.g. with `ADMIN_WEB: "0"`):

```bash
docker compose exec playtester bun server/admin.mjs users           # all accounts
docker compose exec playtester bun server/admin.mjs reset <name>    # link to set a new password (also for you)
docker compose exec playtester bun server/admin.mjs disable <name>  # | enable | delete | logout
docker compose exec playtester bun server/admin.mjs events 50       # security log: logins, failures, admin actions
```

Forgot your own password? `reset <your name>` on the server gives you a new-password link.

**Backup:** the accounts are in the volume `playtester-data` (`accounts.sqlite`). Make a copy now and then:

```bash
docker compose exec playtester bun server/admin.mjs backup                     # writes /data/backup-<date>.sqlite
docker compose cp playtester:/data/backup-$(date +%F).sqlite ./                 # copy it off the container
```

If you used the shared Caddy password before: remove the `basic_auth` block from the Caddyfile and run
`docker compose restart caddy` on the VServer. Caddy is still needed for HTTPS.

## 6. Updating

```bash
cd ~/playtester && git pull && docker compose up -d --build
docker image prune -f              # remove old images
```

## Operations

```bash
docker compose ps                  # "healthy" a few seconds after the start
docker compose logs --tail 50      # start, deck refreshes, errors
docker compose restart
docker compose down                # stop (the deck volume stays)
```

| Setting (`environment:` in docker-compose.yml) | Default | Meaning |
|---|---|---|
| `DECKS_REFRESH_HOURS` | 24 | hours between decklist refreshes, 0 = off |
| `LOG_REQUESTS` | 0 | 1 = log every request |
| `NO_INDEX` | 1 | ask search engines not to index the site |
| `MAX_ROOMS` | 50 | most tables open at the same time (online play) |
| `MAX_GAMES` | by memory | most games running at the same time. By default as many as fit into the container's memory limit (`PLAYTESTER_MEM` in `.env`, 2g: 12 games); one more is refused with a message instead of crashing the server |
| `WS_ALLOWED_ORIGINS` | empty | extra origins allowed to open the WebSocket, comma-separated; empty = only pages from this server |
| `PUBLIC_URL` | empty | the address friends open; used in the links `server/admin.mjs` prints (set it in `.env`) |
| `TRUST_PROXY` | 0 (compose: 1) | take the visitor's address from `X-Forwarded-For` (set by Caddy); only behind Caddy |
| `ADMIN_WEB` | 1 | 0 = no admin page in the browser; invitations only on the command line |
| `COOKIE_SECURE` | 1 | the login cookie is only sent over HTTPS; 0 only for plain http in a home network (start-server scripts) |
| `ACCOUNTS` | on | `off` is only accepted with `HOST=127.0.0.1` (nobody else can reach the server) |

## Security

- **Accounts.** Everything except the login page, `robots.txt` and a bare health check needs a login, the WebSocket and the deck lookup included. Sign-up only with an invitation; invitations only from the one admin account or the server's command line. Exactly one admin: the database refuses a second, and no request can make someone admin.
- **Passwords** are hashed with argon2id (`Bun.password`), at least 10 characters. After 5 wrong passwords in a row from one address, that address can't log in to the account for 15 minutes, doubling up to a day (the owner elsewhere is not locked out); after 50 in a row from anywhere the whole account is locked the same way; login and sign-up attempts are also limited per address. A wrong name and a wrong password get the same answer.
- **Sessions:** a random 256-bit token in a cookie that is `HttpOnly`, `Secure`, `SameSite=Lax` with the `__Host-` prefix. The database stores only SHA-256 hashes of session and invitation tokens. A login lasts 30 days (7 without use), the admin's 12 hours. Logging out, a new password or a disabled account ends every session and open connection of that account at once.
- **Invitation links** are valid once, for 1 to 14 days, and carry the token after `#`, so it never appears in a server log. The admin page can revoke open ones.
- **CSRF:** every POST must name this server in its `Origin` header (behind Caddy: over https), must not be marked cross-site by the browser (`Sec-Fetch-Site`) and must carry JSON; the cookie is `SameSite=Lax`. Other websites cannot act in a visitor's name.
- The login, invitation, account and admin pages run no inline scripts and load nothing from other hosts (own, stricter Content Security Policy), so only their own script can read an invitation token. After login the page only follows paths on this server.
- Logins, failed logins, sign-ups, locks and admin actions go into a security log (admin page, or `admin.mjs events`), kept 180 days.
- The server serves only a fixed list of files from memory; besides the account requests it accepts only GET and HEAD.
- It sends a Content Security Policy and other security headers. Caddy adds HSTS.
- The WebSocket (`/ws`, online play) only accepts pages from the same site, lobby messages up to 64 KB (a pasted decklist), game actions up to 16 KB and the host's looked-up cards up to 400 KB, a limited message rate per connection and a capped number of connections and tables. Caddy and the frp tunnel pass WebSockets through without extra settings.
- Online games run on the server, one worker thread per table. Each browser only receives its own view: other players' hands and every library stay face down, even in the developer tools (see `MULTIPLAYER.md`). Decklists stay on the server as well: before a game the host's browser only gets the names of cards the card data doesn't know, to look them up. A game worker needs 100 to 140 MB of memory while it runs.
- The container runs as an unprivileged user with a read-only file system, no Linux capabilities and memory and process limits.
- With `PROXY_TOKEN` (step 4b) the game server answers only requests that came through Caddy; past Caddy only a bare `/healthz` ("ok") for the container's health check.
- TLS ends at Caddy on the VServer. The frp connection between the servers is encrypted by frp itself (TLS is on by default since frp 0.50).
- Recommended on both machines: `ufw` (allow only the ports above plus SSH) and regular `apt upgrade`.

## Troubleshooting

| Symptom | Check |
|---|---|
| Browser: connection refused / timeout | firewall rules 80/443 with the VServer IP as destination; `docker compose ps` on the VServer |
| Caddy: certificate error | DNS record set to "DNS only"? Port 80 open? `docker compose logs` |
| 502 Bad Gateway | tunnel down: frpc logs on the home server; `curl http://127.0.0.1:18080/healthz` on the VServer |
| Container "unhealthy" | `docker compose logs` on the home server |
| Decklists old | `docker compose logs \| grep decks`; Archidekt unreachable keeps the last lists |

## Alternative without the VServer: Cloudflare Tunnel

Cloudflare Tunnel carries HTTP(S) for free (unlike raw TCP for Minecraft). A `cloudflared` container on the home server
could publish the game directly, with Cloudflare Access as login in front. This needs no Caddy and no open ports
on the VServer, but routes all traffic through Cloudflare. The frp + Caddy path above keeps everything on own machines
and uses the tunnel that already exists.
