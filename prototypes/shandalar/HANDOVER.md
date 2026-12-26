# Handover: Shandalar prototype

> **Pure prototype.** Not finished, not reviewed, not part of the Playtester. It lives only in the branch `mi3kk1/shandalar-prototype`.

For Astra and any other assistant or person who joins in. `README.md` beside this file explains every source file; this page says what the project is, what must not happen, and how to start.

## What it is

An adventure in the spirit of the old Shandalar, played with Commander decks: travel over a map, win duels, collect cards, improve the deck, bring down five lords and a last enemy. Five worlds (`shandalar`, `zendikar`, `ravnica`, `innistrad`, `phyrexia`) with stories of their own, and a campaign over four of them. The core is Commander, deck building and story. Role-playing parts support that core and must not replace it.

It is one mode inside the page of the Playtester. `build.mjs` puts the page together in memory from the `src/` of the repository and adds the files of this folder.

## Rules from the owner of the repository

1. **Never touch the engine** for this prototype: no change to `src/`, `server/`, `docs/` or `decks/`, not even locally. The mode is an add-on on the engine as it is. `git diff origin/main --stat -- . ':!prototypes' ':!PROTOTYPE.md'` must print nothing after `main` has been merged in.
2. **Never merge this branch into `main`** and open no pull request to `main` without the owner's explicit go.
3. If the prototype needs something from the engine, write it down as a request instead of building it here.
4. When `main` has a new version, merge `main` into this branch, build and run the tests.
5. The working rules in the root `CLAUDE.md` also count here: English in the repository, no personal data, no copyrighted artwork (cards are only linked).

## Start

```bash
cd prototypes/shandalar
node build.mjs                  # dist/Shandalar.html to play, dist/test.html for the tests
node test/cards.test.js         # card pools and deck building, no browser
node test/home.cjs zendikar     # one browser test (needs Playwright with Chromium)
bash test/all.sh                # everything, about 40 minutes on four cores
```

Open `dist/Shandalar.html` in a browser and choose the adventure in the main menu. Interface language: English or German, switch on the title screen.

## Decisions that stand

- **Balance:** chests are weak, with a very small chance of something rare. Duels pay better, rising with the strength of the enemy. Mythics only from strong enemies, bosses and vaults, Game Changers only from vaults, banned cards never.
- **Levels:** mostly ordinary attributes, talents less often, epic powers rarely. More maximum life only at great moments of the story, otherwise heart shards.
- **Start bonuses must not pile up:** four places for equipment, one blessing, one helper.
- **Start decks are fixed** (`src/starts.js`), one per commander, weak on purpose. Start commanders are natives of the world and never enemies there. No commanders from Universes Beyond, Secret Lair or Reality Fracture.
- **Look:** pixel figures about 40 pixels high, same pixel size everywhere, close to the original card art but always our own drawings. Titans are really large. The player is a traveler with hood and scarf.
- **Map:** large, with few things on it. Every story has its own events, bosses and rules.
- Old saved games need not keep working.

## State on 2026-12-26

The test scripts can finish the story of every world. Newest parts: equipment with sets and a smith, a table rule for every boss, commanders who join after the second and the fourth castle, a home town that grows, a look back at the end.

Whole duels, computer against computer, always with the first start commander of a world, about 95 per column:

| | early | strong enemy | lord | last enemy |
|---|---|---|---|---|
| with equipment and boss rules | 82 % won | 72 % | 62 % | 60 % |
| without both | 76 % | 73 % | 75 % | 65 % |

These numbers are rough. Zendikar is clearly the easiest world.

## Known weak points

- Some small objects on the map are drawn less well than the houses and figures.
- Buttons and log of the duel table are English, also in the German version, because they belong to the engine.
- The newest features have only been tried by scripts so far, not by people. Feedback from real play is worth more than another feature.
- `test/oaths.cjs ID table` can report a rune as "does not work" on a very busy machine, because it takes effect before the first look. Run it again alone.
- `src/gear.js`, `src/rules.js`, `src/lead.js` and `src/home.js` were first written by scripts that are not here. Edit the files directly.
