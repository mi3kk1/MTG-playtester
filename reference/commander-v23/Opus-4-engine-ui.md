# Opus 4 · UI after engine requests 54–83

Updated assignment: Opus 4 owns all of #75, including targeting, privacy, transport and regression tests. Astra owns all other requests including #62 and #77. Keep the existing rulePick protocol.

1. #75 — Render P.privateHand only inside the current rulePick. Shape {seat:number, names:string[]}. Show the player's name, card names (duplicates allowed), an empty-hand state and one Continue button. Use text escaping. Display only. Never fetch the opponent's hand, record names in logs, cache them or include them in replay. Clear on answer, prompt change or disconnect. Other seats get waiting.
2. Suggested encoding: S:lookHand,T or e:lookHand,O (opponent only). Validate player targets, hexproof and seat on the server. AI may resolve without a prompt. Reuse server/engine-host.js view(seat) redaction for rulePick. Allow a single Continue option specifically for privateHand in src/engine/replacements.js. Put names only on the private prompt, never into public effect data or a signature.

Scope: src/engine/{extended-effects,targeting,replacements}.js, server/engine-host.js, src/ui-{board,commands,cardtext}.js and tests/server. Preserve decisionId, seq and pick. Coordinate the encoding with Opus 3. No card data or priority changes.

Acceptance: four seats, private viewer only, empty and duplicate hand, reconnect, stale click rejected, narrow layout, keyboard access. Inspect the complete serialized responses of non-viewers. Run node tools/build.mjs and bun test tests/server.
