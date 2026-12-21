# Opus 2 | Events, replacements & DSL

Start from current main. Audit baseline f429f041. Read CLAUDE.md. Branch rules-events. English repo. First PR: isolated src/events.js and tests/sc-events.js using synthetic fixtures. No engine.js edits until Agent 1 merges loader and contract.

Own src/events.js, then src/engine.js functions ev, evp, queue, fireDeath, ctMore, lgMod, schad, parseFx only. Update tools/command-reference.py if needed. Regenerate reference/commands.md.

Implement planEvent, collectTriggers, orderTriggers. Event fields: eventId, batchId, kind, source, affected, payload, lastKnown, applied. CR 614–616: apply precedence, ask correct affected player/controller, re-evaluate after each replacement, once per effect per event. Return pending decisions to Agent 1. Commit once via Core. Separate simultaneous groups from sequential events. Queue after stable SBAs, two APNAP passes per CR 603.3b, controller orders own triggers. Preserve individual trigger identity. Validate DSL and report unsupported operations to Agent 3.

Tests: +1 counter with Scales and Doubling Season yields 3 or 4, Dredge before draw, prevented damage yields no hit trigger, wipe uses last known information, C-D-A-B plus trigger-on-trigger, 401 finite triggers. Run build, rules and Bun server.

Exclude scheduler, direct zone writes, AI policy, UI, card parser. Request call-site changes from Agent 1. Report fixtures and unsupported cases.
