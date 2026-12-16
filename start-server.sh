#!/bin/sh
# Starts the game server for online play (needs Bun: https://bun.sh) and opens the game in the browser.
cd "$(dirname "$0")" || exit 1
command -v bun >/dev/null 2>&1 || PATH="$HOME/.bun/bin:$PATH"
if ! command -v bun >/dev/null 2>&1; then
  echo "Bun is not installed. Install it with:  curl -fsSL https://bun.sh/install | bash"
  exit 1
fi
PORT="${PORT:-8080}"; export PORT
( sleep 2; url="http://localhost:$PORT/?online"; command -v xdg-open >/dev/null && xdg-open "$url" >/dev/null 2>&1 || command -v open >/dev/null && open "$url" ) &
exec bun server/index.mjs
