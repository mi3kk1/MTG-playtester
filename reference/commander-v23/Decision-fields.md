# Gameplay state for Opus 4

Read these fields from each server view or solo game render. Seat numbers start at zero. Use explicit null checks.

| Field | Meaning |
| --- | --- |
| activeSeat | Turn player, null before a turn |
| step | Current engine step, including the main phases |
| prioritySeat | Seat with actionable priority on the stack, at a stop or in main play. Null during a mandatory selection or while the engine is advancing |
| decisionSeat | Seat expected to act, including prompts and timed responses. Null when nobody is waiting |
| decisionId | Number scoped to this game, stable across views of the same decision. Null when there is no decision |

Steps in turn order

- pregame, untap, upkeep, draw, precombatMain
- beginCombat, declareAttackers, declareBlockers, firstStrikeDamage, combatDamage, endCombat
- postcombatMain, end, cleanup

Steps may repeat or pass without a snapshot. Local attacker selection before submission is a UI draft. Use the existing attack mode to display the draft. Never infer priority from the turn player or stack depth.

Use existing act/cmd handlers. The client sends a.decisionId for gameplay commands. Capture the number when opening a delayed UI action and cancel it if the game or number changed. Keep existing rulePick seq, objectId and windowSeq checks. Do not retry an expired command using the new number. Use the newest view after rejection. Settings (stops), unpeek and back are outside the decision protocol.

Examples

- Block declaration shows decisionSeat for the defender and null prioritySeat.
- After blocks, step stays declareBlockers. An open stop has prioritySeat even with an empty stack.
- Two successive decisions for the same seat have different numbers. A clock refresh does not create a decision.
- Smart mode can skip a stop. A changing step alone is never permission to act.

Deploy the matching client and server together. Reload old clients before joining a new game.
