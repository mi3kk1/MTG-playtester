# Opus 3 | Card learning

**Read first: [information from quality control](Opus-3-feedback.md)**: open fixes, how pull requests are checked, what tests must cover.

Work on `card-learning`. Read CLAUDE.md. Integrate current main without losing unmerged learning work. English repo. One reusable card family per PR.

**Scope** — src/{learn.js,merge.js,rules.js}, tests/sc-learning.js. Use tools/{coverage.js,trigger-check.js} for measurement. Read src/engine/*.js for supported semantics. Leave server, UI, decks and source data unchanged. Engine and AI changes are allowed as a pull request that Opus 4 checks before it goes into `main`. Generate src/cards.gz and docs/index.html through the build. Preserve token IDs and existing hand-checked rules.

1. Run the checks below before editing. Record base SHA, data version, pool size and card-level statuses. Separate text-only learning from merged automation. Report Commander coverage only with a dated legal pool.
2. Group unresolved clauses by mechanic. Pick the family that unlocks the most complete cards with existing engine operations. Prefer cards missing one clause.
3. Check both faces against src/ora.json. Verify costs, optionality, timing, controller, targets, zones, duration, conditions and multiplayer quantifiers. Inspect at least ten matches per pattern, or all if fewer.
4. Write failing tests first. Teach the shared pattern in learn.js. Use merge.js for deduplication and rules.js for verified exceptions only. Preserve unknown clauses, functional keywords and the un marker. Never infer full support from parsing alone. For AI translations follow OPH and pruef in src/learn-ui.js, including trial play.
5. Exercise actual resolution and final state. Include a near miss, an unknown clause beside a known trigger, a four-seat case and relevant edge cases such as a removed target, partial second face or declined choice. Prevent duplicate execution after merging.
6. If engine support is missing, keep the card partial. Send Agent 2 (DSL/events) or Astra (core) one minimal failing scenario, expected state, affected card count and required operation. Continue with the next supported family.

```sh
node tools/build.mjs
node tools/coverage.js
node tools/trigger-check.js
bash tests/run.sh
bun test tests/server
```

Ensure tests/sc-learning.js runs in the suite or run it separately from src with Node. Compare the same pool before and after. Investigate every downgrade, lost trigger and changed exception. No unexplained regressions, false promotions or failing tests. Report family, verified examples, newly automatic cards, downgrades, remaining blockers and test results. Keep full logs out of the handoff.

## Separate Commander data assignment

Only when assigned, branch commander-data from main. Own src/commander-legal.js and tests/sc-legal.js. Coordinate runtime integration with Agent 1. Implement validateCommander(deck,ruleset) with dated official legality, bans, 100 including commanders, singleton exceptions, color identity, eligibility and valid pairs. Unknown data blocks official start with a distinct reason. Support status never determines legality. Test valid and invalid pairs, banned cards, allowed duplicates and off-color symbols.
