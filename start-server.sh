#!/bin/sh
# Starts the game server for online play (needs Bun: https://bun.sh) and opens the game in the browser.
cd "$(dirname "$0")" || exit 1
command -v bun >/dev/null 2>&1 || PATH="$HOME/.bun/bin:$PATH"
if ! command -v bun >/dev/null 2>&1; then
  echo "Bun is not installed. Install it with:  curl -fsSL https://bun.sh/install | bash"
  exit 1
fi
PORT="${PORT:-8080}"; export PORT
# accounts live in ./data; plain http in the home network, so the login cookie may not require HTTPS here
DATA_DIR="${DATA_DIR:-$PWD/data}"; mkdir -p "$DATA_DIR"; export DATA_DIR
COOKIE_SECURE="${COOKIE_SECURE:-0}"; export COOKIE_SECURE
url="http://localhost:$PORT/"
# first start: the link that creates your admin account is opened instead of the game
if ! PUBLIC_URL="http://localhost:$PORT" bun server/admin.mjs users 2>/dev/null | grep -q ' admin '; then
  url=$(PUBLIC_URL="http://localhost:$PORT" bun server/admin.mjs setup | grep -o 'http[^ ]*welcome#[^ ]*')
  echo "First start: create your admin account in the browser window that opens."
fi
( sleep 2; command -v xdg-open >/dev/null && xdg-open "$url" >/dev/null 2>&1 || command -v open >/dev/null && open "$url" ) &
exec bun server/index.mjs
