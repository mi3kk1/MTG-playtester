# Card learning: guide for an additional AI

For an AI that joins the card-learning work alongside the others. Short on purpose; the linked files hold the details.

## 1. Read first
- `CLAUDE.md`: repository rules, commands and traps. The "Traps" list applies in full.
- `reference/commander-v23/Opus-3.md`: the brief for card learning, covering scope, which files are allowed and the reporting duty.
- `reference/commander-v23/Card-learning-requests.md`: engine gaps that are already reported. Don't report one twice.
- `HANDOVER.md`: the shorthand format (`TRIG[=FILTER][?COND][~PAY]:OP,args`).

## 2. How a card becomes automatic
- `src/raw.txt` holds the Forge database, extracted by `tools/extract.py`. `src/ora.json` holds the Oracle text.
- `src/learn.js` is the text reader: Oracle text in, shorthand out. New cards in the browser use it too.
- `src/merge.js` combines the database, the reader and `src/rules.js` (hand-checked rules) into `src/cards.gz`. Run it with `node tools/build.mjs`.
- A card is automatic only when nothing is missing. Any doubt means a `?` prompt (un flag). A wrong rule is worse than a prompt.
- The Forge path is used for cards that are not automatic today. See section 5, written by the second thread.

## 3. Working loop for one package
1. Pick one pattern or one class of errors. Run `node tools/coverage.js` to find the biggest groups.
2. Change `learn.js`, `merge.js` or `rules.js`. Never edit `cards.gz` by hand, and keep the token order.
3. Diff the card data before and after:
   `git show HEAD:src/cards.gz | zcat > before.tsv`, build, `zcat src/cards.gz > after.tsv`, then compare columns 1, 8 and 10.
   Check at least ten changed cards against the Oracle text.
4. Run `bash tests/run.sh`. Every FAIL or ABORTED line is an error. Add asserts for the cards you fixed in `tests/sc11.js` (card data) or `tests/sc-learning.js`.
5. After merge.js or AI-relevant changes, also run `cd src && node ../tests/nd.js 60`.
6. Commit, fetch `card-learning`, merge, and push. For conflicts in `docs/index.html` or `src/cards.gz`, take either side, rebuild with `node tools/build.mjs`, test, and commit.

## 4. Known traps in card learning
- The same trigger from the database and the reader runs twice. merge.js deduplicates, but check new patterns for this.
- When a reader pattern for a whole text matches only the first sentence, the rest is dropped silently. leff() now reads the rest and fails if it can't.
- A "where X is …" or "for each …" that no rule uses must make the sentence fail (LCL_CNT in learn.js).
- Comparisons between data and reader must ignore harmless differences (filter order, `,d` on damage, token ids), or cards lose entries. See the "text reader preferred" (PREF) and nrm steps.
- Qualifiers: "artifact, enchantment, or creature with flying" gives flying only to the creature. "creature or planeswalker with mana value N" applies to both.
- A text the reader can't read on an ability the data covers makes the card ask (`STRICT_UNREAD`, on by default). A sample showed that about half of such cards played wrong. Win them back with reader rules, hand-checked rules or Forge, not by switching the check off.
- The checks near the end of merge.js ("sentence the data lacks", "condition the data lacks", "target filter from text", "opponents count from text") must run on every source, including Forge.

## 5. Forge path
The second card-learning thread is building a strict translator from the Forge card scripts to the shorthand (`tools/forge.mjs`, `src/forge.json`, a hook in `merge.js`). It outputs a card only when it understood every parameter, and it only fills cards that aren't automatic. Until it lands on `card-learning`, ask in `Card-learning-requests.md` before you work on the same cards.

## 6. Engine changes
Card learning changes no engine files (`src/engine/`, `src/engine.js`, `src/ai.js`). Astra (core) and Agent 2 (events, triggers) build engine support. Add each missing capability to the numbered table in `Card-learning-requests.md`, with an owner, a minimal scenario, a card count and examples. Until it exists, the cards keep their prompt. When new engine work lands on `main`, merge `main` into `card-learning`, read the new interfaces, and use them in learn.js and merge.js.

## 7. Splitting the work
- Each AI works on its own branch and merges into `card-learning` after a fresh fetch. Push small packages often.
- Current owners:
  - "Teach the engine more cards" (branch `claude/project-thread-ebyzu5`): `learn.js`, the honesty checks in `merge.js`, and finding cards that silently play wrong.
  - "Win back cards for automatic play" (branch `claude/project-thread-alri2h`): the Forge translator (`tools/forge.mjs`, `src/forge.json`, the hook in merge.js).
  - A new AI takes its own class of mechanics. It announces the class in `Card-learning-requests.md` under a heading "In progress", with its branch, before it starts, and edits `rules.js` only for its own cards.
- Don't change the per-card loop head in merge.js without telling the other threads.
