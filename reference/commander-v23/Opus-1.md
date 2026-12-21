# Opus 1 | Core & integration

Start from current main. Audit baseline f429f041. Read CLAUDE.md. Branch core-rules. English repo. Small PRs in order. First PR only A.

Own src/engine.js except Agent 2 functions below and generated AI block, src/ai.js for legality adapters only, server/{engine-host.js,game-worker.mjs,game.mjs}, src/ui-commands.js, src/ui-flow.js error path only, tools/build.mjs, tests/sc-core.js, tests/server/{game.test.mjs,core.test.mjs}.

A. Remove catch-path pops. Roll back failed actions/resolution, pause with error ID. Redact Miracle prompts before voluntary reveal. Reject manual state edits in official games. Replace sandbox-only expectations with explicit test fixtures.
B. Publish revision, activeSeat, step, prioritySeat, consecutivePasses, decision{id,seat,kind,options}. Validate actions server-side. Shared AI/human priority, modes/targets on cast, mana, Split Second, cleanup. Wire Agent 3 validateCommander and Agent 2 event hooks in all runtimes.
C. Separate cardId/objectId/stackId. Centralize simultaneous repeated SBAs after resolution, Commander choices, damage, tax, elimination. Implement derived CR 613 layers, dependencies, timestamps. Pause on budget exhaustion without effect loss.

Tests: nested throw preserves lower spell, private draw, stale action, C-D-A-B pass reset, cleanup repeat, life recovery, blink, legend, partner damage, simultaneous losses, Humility/Opalescence, 401 triggers. Run build, rules, Bun server, soak 120s and nd.js.
Exclude DSL, parser, design. Reserve ev/evp/queue/fireDeath/ctMore/lgMod/schad/parseFx for Agent 2 after contract merge. Report tests and residual risks.
