# Opus 4 | Four-seat gameplay UI

Start from current main. Audit baseline f429f041. Read CLAUDE.md. Branch gameplay-ui. English repo. First PR: responsive layouts with mocked four-seat states and browser tests.

Own src/{ui-board.js,ui-table.js,ui-actions.js,ui-online.js,ui-setup.js,ui-plus.js,ui-plus.css,ui.html}, src/ui-flow.js presentation only after Agent 1 error-path merge, new tests/u-priority.py.

Show active seat and priority separately, exact step, stack top first, locked modes/targets, legal pass/hold, commander damage per physical commander and tax. Provide accessible choice dialogs for legend, command zone, replacements and trigger order. Show deck legality separately from unsupported cards. Preserve HU seat mapping. English UI.

Consume Agent 1 revision, activeSeat, step, prioritySeat, decision{id,seat,kind,options}. Submit current revision and decision ID through approved handlers. Clear stale selections on reconnect. Timers never grant legality. Other seats see public wait state only.

Tests: HU 0–3, desktop 1440×900 and mobile 390×844, mixed AI, first strike, nested responses, private Miracle, timeout/reconnect, no duplicate submission, keyboard and touch. Run build, affected Playwright suites and new tests. Report screenshots and snapshot sizes at 20/100/500 permanents.

Exclude engine.js, server, ui-commands.js, AI, parser, rule decisions, generated files.
