# Opus 4 · UI after engine requests 54–83

Astra owns the engine, targeting, transport, privacy and regression tests. Wait for the engine commit on main before patching. Keep the existing rulePick protocol.

1. #75 — Render P.privateHand only inside the current rulePick. Shape {seat:number, names:string[]}. Show the player's name, card names (duplicates allowed), an empty-hand state and one Continue button. Use text escaping. Display only. Never fetch the opponent's hand, record names in logs, cache them or include them in replay. Clear on answer, prompt change or disconnect. Other seats get waiting.
2. #62 — Use the existing rulePick dialogs for damage targets and amounts. Show remaining damage from the title. No second targeting or response window.
3. #77 — Present the five color choices as labeled buttons. Keep option order and original indices. No automatic choice for human players.

Scope: src/ui-board.js, src/ui-cardtext.js and existing UI styles. Preserve decisionId, seq and pick. No engine, server, card data or priority changes.

Acceptance: four seats, private viewer only, empty and duplicate hand, reconnect, stale click rejected, narrow layout, keyboard access. Check two-target damage and color selection after blink. Run bun test tests/server and node tools/build.mjs.
