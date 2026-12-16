# Commander Playtester: builds the game from source and serves it with the zero-dependency server in server/.
# docker compose up -d --build   (see deploy/README.md)

# ---- build: card data + one HTML file (same bytes as docs/index.html)
FROM node:22-alpine AS build
WORKDIR /app
COPY src/ src/
COPY tools/build.mjs tools/
RUN mkdir -p docs && node tools/build.mjs

# ---- run
FROM node:22-alpine
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    PUBLIC_DIR=/app/public \
    DATA_DIR=/data \
    DECKS_CONFIG=/app/decks.config.json \
    VERSION_FILE=/app/VERSION
WORKDIR /app
COPY --from=build /app/src/out/Commander-Playtester.html public/index.html
COPY docs/decks.json public/decks.json
COPY src/VERSION VERSION
COPY decks.config.json ./
COPY tools/fetch-decks.mjs tools/
COPY server/ server/
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8080
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server/index.mjs"]
