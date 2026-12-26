# Shandalar: Shattered Planes

> **Pure prototype.** Everything in this folder is an experiment. It is not part of the Playtester, not finished, not reviewed, and nothing here is meant for `main`.

A Commander adventure (map, towns, dungeons, story, deck building) as one more mode on top of the unchanged engine of the Playtester. Newcomers and other AI assistants start with [HANDOVER.md](HANDOVER.md).

- The engine is the `src/` folder of this repository, exactly as it is on `main`. The prototype only reads it.
- `node build.mjs` writes `dist/Shandalar.html` (to play) and `dist/test.html` (for the tests). `node build.mjs PATH` takes the engine from another folder.
- `src/stories.js`: the stories. Rules for new entries: starting commanders come from the world of the story and fight for it, opponents come from that world as well, every card must be fully automatic. Each starting commander has exactly one deck across all stories (`test/world.test.js` checks that).
- `src/world.js`: maps and pixels. `fine()` turns the drawn sprites into smaller pixels, `crew()` puts people into roadside scenes, `motes()` are the sparks around the great ones.
- `src/land.js`: `PROP`, everything that grows and stands on the map (trees, rocks, hedrons, houses). `src/places.js`: `PLACE`, towns, castles, ruins, last places and roadside scenes by story and colour. Both are drawn after the art of the land cards; `stamp()` in world.js turns them into pixels.
- `src/settle.js`: settlements, all designs of our own. `HOUSE` are the shapes of houses, `COT` says which ones a region builds and in which colours, `YARD` stands between them, `MIDDLE` and `CENTRE` are the buildings in the middle of a town. `generate()` places the houses (`w.deco`, they block the way like rocks) and the trodden ground (`w.gnd`, painted by `soilAt()`). The world has 704 x 704 tiles; ways that must stay open are in `lane`.
- `src/pixel.js`: `Sprite` turns trees, houses and the rest of the land into pixel art.
- `src/grid.js`: `Grid`, the painter of all figures. It fills whole pixels straight away, with six tones per colour, a dark rim in the colour itself and no stray pixels. `sprite()` = one finished picture. `src/soul.js`: mood, posture and habit of every figure, eyes and mouth.
- `src/solid.js` (modelling in space, then painted as pixels), `src/human.js` (anatomy and joints), `src/looks.js` (clothes and colours by figure), `src/folk.js` (puts people together), `src/cast6.js` (large knights and demons).
- `src/hands.js`: heads and hair set by hand, about 40 pixels high for a person. `OWN_` holds the hair of each character after the original card, `EXTRA` marks such as Jace's runes. After changing a figure run `node tools/box.cjs`, then `node build.mjs`.
- `src/themes.js`: which cards suit which commander.
- `src/pen.js` (brushes), `src/eldrazi.js`, `src/figures.js` (bodies: `person`, `hound`, `dragon`; `LUNGE` and `SWING` are the ten poses of a blow, `knee()` bends the legs), `src/cast.js`, `src/cast3.js`, `src/cast4.js`, `src/cast2.js` (everybody by name, `shot()` = one frame, `frameOf()` = which one, `motion()` = hover and lunge). On the map figures have two small pixels for every one of the land. Every figure is drawn after the card art of its commander. After changing a figure run `node tools/box.cjs`, it measures the size of all figures and writes `src/box.js`.
- `src/vaults.js`: Game Changers. They only come from the five vaults of a story: clue, warden, guardian, treasure. Test: `test/vaults.cjs ID`.
- `src/walkers.js`: wandering planeswalkers, five per story. Beat or convince one, then call that person for one free spell in a later duel (the card waits in your exile with the engine's own `xp` permission). Pictures in `src/cast5.js`. Test: `test/walkers.cjs ID`.
- `src/factions.js`: what the people of the six regions think of you (`SV.rep`, -5 to 10): prices, closed markets, special jobs, a present, help in the last battle. Also the duel for cards (`stakes`). Test: `test/factions.cjs ID`.
- `src/phases.js`: second phase of the great enemies at half life (cards enter their battlefield, life back, scene). Test: `test/phases.cjs [story]`.
- `src/game.js`, `src/more.js`: the journey. `src/foes.js`: the original Shandalar. `src/sound.js`: quiet ambience by place, effects.
- `src/signs.js`: what happens on the map by itself. `evFresh()` deals the roadside encounters (`EVMAX` at a time, every kind once before one comes back), `HAPS` are the events of the world, nine per story, with the ways they behave (`walk`, `stay`, `fall`, `flee`, `hunt`, `over`, `grow`, `clash`, `hop`, `sky`) explained above the list. A new one only needs an entry there. The world is 176 tiles wide (`N` in `src/world.js`, a multiple of 16); journeys from the smaller world are not offered any more.
- `src/deep.js`: the ways down (floors, rooms, locks, powers for one run, loot, the two legendary places of every world). `src/cast7.js`: their ten masters.
- `src/starts.js`: the fixed start deck of every commander, written by `tools/starts.cjs`. Checked by `test/start.cjs [ID]`.
- Tests: `test/deep.cjs ID [ways|rooms]`, `test/story.cjs ID`, `haps.cjs ID [a|b]`, `play.cjs`, `phone.cjs W H`, `walk.cjs ruin|castle|save`, `auto.cjs W H`, `bot.cjs SEED SECS`, `sim.js`, `world.test.js`, `dungeon.test.js`.

## Balance round, after the first playtest (2026-12-24)
- Gold and other resources come in too fast.
- Winning a duel should be more rewarding than a random card out of a chest that happens to fit the deck perfectly.
- Weak starting decks are fine, the player should work their way up.

- `src/beasts.js`: dragons, four-legged beasts, giants and Eldrazi; `src/beasts2.js`: worms, spiders, things of the deep. Built from the same solids and joints as the people.
- `src/prints.js` (made by `tools/prints.py`): cards that only exist as Universes Beyond or Secret Lair; they are not part of the world. `src/pictures.js`: Scryfall is never asked to pick a printing.
- Test: `test/pictures.cjs`.

## Levels
Like in a classic RPG: most levels raise one of six attributes (`ATTRS`), every third level brings a talent (`GIFTS`), every sixth an epic power (`EPICS`), see `levelKind` in `src/boons.js`.

## Hero and painters
- What may help at the start of a duel is limited: four places for equipment (see below; only the relic brings a card of its own; panel `bag`), one blessing (`bless()`, a second one asks which stays), one helper (`aids()` in `src/walkers.js`: planeswalkers, the friend from the last world, sworn peoples). Titles are only an honor, the path of a commander only gives cards.
- Difficulty: `grown()` in `src/game.js` adds life with every fallen lord, `campTier()` gives the first three lords a weaker deck. "Opponents" only sets how well the AI plays; everything else is a hardship (`TRIAL` in `src/oaths.js`).
- `src/hero.js`: classes out of the deck (`CLS`), champions (`CHAMPS`), the path of a commander (`TRIALS`), deeds and titles (`DEEDS`, `OWNDEEDS`), the workshop (`shopTab`). Test: `test/hero.cjs ID`.
- Figures are painted by one or two workers (`painters()` in `src/cast2.js`). build.mjs marks the files they need; those must not touch the page.

## Worlds
- `src/atlas.js`: the maps, drawn after the official world guides: lands, seas, rivers, ridges, towns at their places (-1 to 1). `generate()` in world.js turns them into tiles; the seed only changes coasts and details. No official distances exist, gaps are our own choice.
- `src/lore.js`: one place with a scene for every part of every world. `know` = an answer that only opens when another place is known. Test: `test/lore.cjs ID`.
- Sizes: `TITAN` and `EPIC` in `src/cast2.js`. All figures have the same size of pixel, titans simply have more of them.

## Campaign
- `src/camp.js`: "The Long Way", four stories in a row with a save of its own (`campOn`, `SV.camp`). `SPARKS` = what a level of the spark brings (choices, not strength), `CREL` = relics of the worlds (some only for those who decided a certain way), `leap` = the pages between two worlds, `campTier`/`campLife` = later worlds are harder. Test: `test/camp.cjs [hard]`.
- `src/echo.js`: `ECHO` = scenes in which the past comes back, with conditions on decisions (`didThere`), earlier answers (`memo`) and what travels along (`MARKS`, burden and power at once). `HERALD` = what is known about you on arrival, `FAVORS` = one-time help from peoples who swore friendship, `foreign('ravnica:orzhov')` = opponents of other worlds. Test: `test/echo.cjs ID`.

## German and English (2026-12-25)
- `src/lang.js` holds the switch (title screen and pause menu, first start follows the browser), `tr()` and the German card texts from Scryfall in the hover box and the detail box of the table. Card pictures stay English. A card without a German printing keeps its English text.
- The sources stay English. `tools/i18n.cjs` wraps the visible texts while building; `src/de/*.json` holds English -> German. A text that is missing there simply stays English.
- `node tools/i18n.cjs list [file.js]` shows texts without German, `node tools/i18n.cjs check` compares the placeholders. New lines go straight into `src/de/<file>.json`; `words.json` is for short words and names. A key `@file:text` counts only in that file.
- `PATCH` in `tools/i18n.cjs` replaces sentences that are put together from pieces. The build stops with a message when such a passage was changed in the source; then adapt the entry.
- Buttons and log of the duel table belong to the engine and stay English.

## Runes, phials, pacts, fires (2026-12-26)
- `src/ink.js`: runes (`STONES`) and curses (`HEXES`) on single cards (`SV.ink[card]`), phials for one duel (`BREWS`, `SV.flask`), both watched by `inkCheck`
  before every picture of the table. They only use functions the engine already has (`eng` in `build.mjs`); every effect can be undone like a normal move.
  A curse breaks after `HEXWINS` victories with the card and leaves a rune behind.
- `src/oaths.js`: gift at the start (`VOWS`), a pact after each lord (`PACTS`: one advantage, one price), the fire at night (`panel.fire`, once a night),
  trials (`TRIAL`, 8 levels, opened by winning a story; kept in `sh.trial`).
- `src/yarns.js`: 10 encounters per world, some with a second or third part days later (`if: { mem, days }`), one stranger per world in four nights (`fire.tales`),
  and the drafting table (6 packs, one duel with a borrowed deck).
- Panels that wait for the player (gift, pact) go through `SV.due` and `dueNews()`. Tests switch that off with `opts.due = 0`.
- Test: `test/oaths.cjs ID [table|road]`.
- Last tested with the engine of version 24.17 (027884b).

## Equipment, rules of the bosses, town, look back (2026-12-26)
- `src/gear.js`: weapon, armor and boots (`SV.gear`) and the relic of a fallen lord (`SV.relic`). `SETS` = three sets per world with bonuses for two and three pieces,
  `GEFF` = what a weapon or an armor does at the table (`on` = when, `v` = new, improved, improved twice), watched by `gearCheck` before every picture of the table.
  Boots only work on the map. The smith in every workshop improves a piece twice (`forged()`). `gearFig()` puts the pieces on the figure of the player (`outfit` in `src/cast6.js`).
- `src/rules.js`: `LAWOF` = every lord and every last enemy has a rule for the table, which counts for both sides. It stands on the page before the duel (`tableLawBox`) and hangs over the table (`lawChip`).
- `src/lead.js`: `COMERS` = who steps forward after the second and the fourth castle, `FORMS` = later forms of the own commander. Nobody who is an enemy in this story. Markets draw their legends from the same list.
- `src/home.js`: the town of the player starts with a third of its houses and grows with every building (`BUILD`, `homeGrow`; second steps need two fallen lords). `backEnd` and `trailAdd` write down what the look back at the end shows (`backPage`, also behind the chronicle).
- Tests: `test/gear.cjs ID`, `test/home.cjs ID`.

## Look of dungeons and windows

- `src/halls.js`: every dungeon has a building style from its world and its land colour (25 in all): floor, wall, pillars, furniture, litter, wall pictures, colour of the light. `src/world.js` asks it for the ground (`HALLS.paint`) and the furniture.
- `src/skin.js`: colours, frame, buttons and paper texture of the windows for each world, drawn as small pixel pictures and handed to the page as CSS variables (`--frame`, `--tex`, `--b1` ...). The signs on buttons and the parchment of the unexplored map are here too.
- `src/look.css` comes after `style.css` and uses these variables. Text sizes and phone rules of the windows are here.
- `src/fonts`: Grenze and Alegreya Sans (OFL, licences beside them), built into the page, so it needs no network for them.

The end of a duel closes every sheet and choice that is still open (`render` in `src/game.js`), and the two ways out stand first in the menu of the table (`wayOut`). `node test/exit.cjs 390 780` checks both on a phone.
