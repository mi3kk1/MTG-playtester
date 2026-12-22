# Forge referee

Checks our cards against [Forge](https://github.com/Card-Forge/forge), the free rules engine our card data comes from. Both programs play the same card in the same situation; the tool compares what the table looks like afterwards. It uses no AI and reports, it never changes a card.

```bash
node tools/forge-referee/run.mjs names.txt            # one card name per line
node tools/forge-referee/run.mjs --sample 400         # 400 of the automatic cards, always the same ones
node tools/forge-referee/run.mjs                      # every automatic card
CARDS=/path/to/cards.txt node tools/forge-referee/run.mjs names.txt   # other card data than src/cards.gz
node tools/forge-referee/run.mjs names.txt --games tools/forge-referee/out/forge.jsonl.gz   # recorded games, no Java
```

Forge's side does not depend on our card data. Each run stores its games as `forge.jsonl.gz`; with `--games` a changed card is compared again in seconds.

Needs Node 22, git, Java 17 or newer and Maven. The first run fetches and builds Forge at a fixed commit in `~/.cache/forge-referee` (another place: `--forge DIR`); that takes a few minutes. After that expect about ten cards per second on four processors. Forge gets up to 9 GB of memory (`REFEREE_MEMORY=4g` for less). Build the engine first if you changed it (`node src/engine/build.cjs`).

## Result

Two files in `tools/forge-referee/out/` (another place: `--out DIR`):

- `status.tsv`: card name, status, what was not checked, and a short hash of the card's line in `cards.txt`. If the hash no longer fits, the card has changed since its check.
- `differences.md`: every card that differs, with its data and the first difference, grouped by likely cause. One fix often settles a whole group.

| Status | Meaning |
| --- | --- |
| `passed` | Same result in every game, and every part of the card was seen at work. Conditions were seen both met and not met. |
| `partly` | Same result in every game, but the listed parts were never seen. **Not a pass.** |
| `differs` | At least one game ends differently. |
| `unverified` | No comparison was possible. **Not a pass.** |

Only `passed` may switch a card on. `differs` is a reason to read the card, not proof: the comparison and Forge can be wrong too. An error that our data took over from Forge stays invisible.

## How it plays

- Three tables: **A** plain, **B** rich (more permanents, full graveyard, many conditions hold), **C** far behind (no creatures, empty hand, little life). C is used only for cards with conditions.
- Spells are cast, and looked at again at the start of the next turn. Permanents enter, die, attack unblocked and see an upkeep and an end step. Every activated ability is used, also cycling and the like. If a card watches other things, those happen too: a creature or land enters, a spell is cast, a creature dies, life is gained or lost, a card is drawn.
- Every legal first target is tried (up to 14), every mode, and yes and no to every "you may". X is 2. Mana is not charged.
- Forge's choices are played out in up to eight ways. Our result has to be one of them. If ours only ever matches the "no" answer, the card is reported as "optional part missing".

Known blind spots: blocking, effects that hit a player and something else at once, spells that target spells, delayed effects, additional costs, kicker and other alternative ways to cast, back sides, costs that the player pays by hand.

`Referee.java` is the Forge half and builds on Forge's own test class. `compare.js` replays the games in `src/engine.js`. It patches three places of the engine text in memory, so the tool and not the computer opponent decides about payments, sacrifices and what an Aura enters attached to. It stops with a message if those places have changed.
