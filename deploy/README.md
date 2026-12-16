# Self-hosting the Commander Playtester

How to run the game on an own server with Docker, reachable over HTTPS under an own subdomain.
GitHub Pages (`docs/`) keeps working independently of this.

## Overview

```
Browser ─► mtg.<DOMAIN>  (DNS A record → VServer, "DNS only")
        ─► VServer :443   Caddy: HTTPS, Let's Encrypt, optional password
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
itself (`127.0.0.1:8080`). Another port: set `PLAYTESTER_PORT=8090` in a `.env` file next to `docker-compose.yml`
and use the same port in the frp block.

The container refreshes the decklists from Archidekt once a day and keeps them in the volume `playtester-data`.
Nothing else is stored on disk, so there is nothing to back up: settings stay in each player's browser, and open tables and running online games live only in the server's memory (a restart or update ends them).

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

### Password for the site (recommended)

As long as there are no accounts, one shared password keeps strangers out:

```bash
docker compose exec caddy caddy hash-password      # type the password, copy the hash
nano Caddyfile                                      # uncomment basic_auth, paste the hash
docker compose restart caddy
```

Paste the hash directly into the Caddyfile, not into `.env`: Compose would treat the `$` signs in it as variables.

## 5. Updating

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
| `WS_ALLOWED_ORIGINS` | empty | extra origins allowed to open the WebSocket, comma-separated; empty = only pages from this server |

## Security

- The server serves only a fixed list of files from memory and accepts only GET and HEAD.
- It sends a Content Security Policy and other security headers. Caddy adds HSTS.
- The WebSocket (`/ws`, online play) only accepts pages from the same site, lobby messages up to 64 KB (a pasted decklist), game actions up to 16 KB and the host's looked-up cards up to 400 KB, a limited message rate per connection and a capped number of connections and tables. Caddy and the frp tunnel pass WebSockets through without extra settings.
- Online games run on the server, one worker thread per table. Each browser only receives its own view: other players' hands and every library stay face down, even in the developer tools (see `MULTIPLAYER.md`). A game worker needs about 100 MB of memory while it runs. Keep the Caddy password on while there are no accounts, so only people who know it reach the tables.
- The container runs as an unprivileged user with a read-only file system, no Linux capabilities and memory and process limits.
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
