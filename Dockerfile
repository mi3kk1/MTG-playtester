# Commander Playtester: builds the game from source and serves it with the Bun server in server/.
# docker compose up -d --build   (see deploy/README.md)

# ---- build with Node: card data + one HTML file (same bytes as docs/index.html, checked in CI)
FROM node:24-alpine AS build
WORKDIR /app
COPY src/ src/
COPY decks/ decks/
COPY tools/build.mjs tools/
RUN mkdir -p docs && node tools/build.mjs

# ---- run with Bun
FROM oven/bun:1.4-alpine
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    PUBLIC_DIR=/app/public \
    DATA_DIR=/data \
    DECKS_CONFIG=/app/decks.config.json \
    VERSION_FILE=/app/VERSION \
    BUN_RUNTIME_TRANSPILER_CACHE_PATH=0
WORKDIR /app
COPY --from=build /app/src/out/Commander-Playtester.html public/index.html
COPY docs/decks.json public/decks.json
COPY src/VERSION VERSION
COPY decks.config.json ./
COPY tools/fetch-decks.mjs tools/
COPY server/ server/
# online games run the rules engine on the server (server/game.mjs reads these at start)
COPY --from=build /app/src/engine.js /app/src/learn.js /app/src/decks.js /app/src/deckio.js /app/src/ui.js /app/src/learn-ui.js /app/src/ui-plus.js /app/src/cards.gz src/
RUN mkdir -p /data && chown bun:bun /data
USER bun
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
CMD ["bun", "server/index.mjs"]
