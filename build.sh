#!/bin/bash
# Builds the game: docs/index.html (website) and src/out/ (file with version number, test build).
# Needs only Node (22 or newer); the steps are in tools/build.mjs.
set -e
cd "$(dirname "$0")"
node tools/build.mjs
