# CLAUDE.md

Commander (MTG) playtester: one offline HTML file, rules engine + AI opponents + UI + ~34k cards. Deep dive: `HANDOVER.md` (read only the section you need). Rule shorthand: `reference/commands.md`, `OPH` in `src/learn-ui.js`, parser `parseFx` in `src/engine.js`.

## Commands (Bash, Node 22, Python 3)

```bash
bash build.sh       # -> docs/index.html, src/out/*.html, also syncs ai.js into engine.js
bash tests/run.sh   # rule tests tests/sc*.js; any FAIL line is an error
cd src && python3 ../tests/u.py ../tests/u1.json [name-filter]   # UI scenarios, needs Playwright + a build
```

Run the build before UI tests (they load `src/out/test.html`). Rule tests need `src/cards.txt` (`run.sh` unpacks it).

## Where to change what

- Game rules / commands: `src/engine.js` (big `switch` in `apply`). Opponents: edit `src/ai.js` only; the build copies it between `/*AI-START*/` and `/*AI-END*/` in `engine.js`.
- Hand-fixed card rules: `src/rules.js` (merged into `cards.gz` by `src/merge.js`).
- Interface: `src/ui.js`, `src/ui.html`, `src/learn-ui.js`. Built-in decks: `src/decks.js`.
- New rule test: copy the pattern of an existing `tests/sc*.js`.
- User-visible change: bump `src/VERSION` (`NN YYYY-MM-DD`), commit message `Version NN: ...`.

## Token savers: do NOT read these whole

Generated or huge: `docs/index.html` (2.4 MB), `src/out/`, `src/ora.json` (6.5 MB), `src/raw.txt` (2 MB), `src/cards.gz`/`cards.txt`, `src/ids.bin`. Grep them for a card name instead, e.g. `grep -m3 '^Blood Artist	' src/cards.txt`.
`engine.js` and `ui.js` have very long lines: grep for the function name and read a narrow range.

## Conventions

- Code style is deliberately dense (many statements per line, short names). Match it; don't reformat files.
- Some names are abbreviated German: `KI`=AI, `zeile`=row, `frist`/`spaet`/`uhr`=deadline/late/clock, `pruef`=check, `lern`=learn, `stand`=status.
- Game state `G` must stay plain JSON (no functions/classes): undo, saves and AI look-ahead depend on it.
- Human is player 0 in many places.
- No personal names in the repo (decks use player numbers in `decks.config.json`).
- Text in the UI and docs is English.
- License GPL-3.0 (card data from Forge).
