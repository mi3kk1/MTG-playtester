# Opus 3 | Card learning & Commander data

Start from current main. Audit baseline f429f041. Read CLAUDE.md. English repo. Use card-learning for learning only. Separate commander-data branch from main for validator.

Own src/{learn.js,merge.js,rules.js}, tools/{coverage.js,trigger-check.js}, tests/sc-learning.js. Validator branch: new src/commander-legal.js and tests/sc-legal.js. Agent 1 wires both runtimes.

First PR: freeze baseline by data version. Report counts for parsed, executable, tested, partial, unsupported within one legal pool. Track both faces and unresolved names. Remove loose-clause cancellation in merge.js. Never ignore functional keywords. Keep Split Second partial until Core enforces CR 702.61. Preserve un and explicit reasons. Then rank unsupported families by legal cards unlocked per primitive. Teach highest-impact supported family. Send missing DSL capabilities to Agent 2.

Implement validateCommander(deck,ruleset) returning errors and data version. Use dated official legality, bans, 100 including commanders, singleton exceptions, color identity, commander eligibility and valid pairs. Unknown data blocks official start with distinct reason. Support status never determines legality.

Tests: unknown clause plus known trigger, missing back face, Split Second, legal pair, illegal pairing, banned card, allowed duplicate, off-color symbol. Run build, rules, coverage.js and trigger-check.js before/after. Report denominators and regressions.

Exclude engine.js, host, UI, hand-edited generated data.
