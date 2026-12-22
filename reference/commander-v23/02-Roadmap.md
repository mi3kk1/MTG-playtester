# Implementation roadmap

[Audit](01-Audit.md) · [Core](Opus-1.md) · [Events](Opus-2.md) · [Cards](Opus-3.md) · [UI](Opus-4.md)

Start from current main. f429f041 is the audit baseline. Check for intervening fixes. P0 blocks official play, P1 blocks full conformance, P2 tracks measurement and maintenance.

## Merge order

1. **Safeguards**. Core fixes recovery, privacy and authorization in separate PRs. Events builds isolated fixtures. Cards freezes coverage and flags unknown clauses. UI uses mock states. Pass T01–03.
2. **Authority**. Core publishes decision, priority and resolution contracts. Events plans independently. Cards merges the validator before Core enables it. UI adopts public fields. Pass T04 and T09–12.
3. **Identity and events**. Core separates IDs, stabilizes SBAs and handles departures. Events then connects replacements and triggers. Cards and UI add fixtures and choices. Pass T05–08 and T13.
4. **Interactions**. Core handles layers and loops. Events migrates remaining event types. Cards enables tested families. UI checks full games. Pass T14–17, CI and soak.

One writer per function. Sync current main and rebuild after merges. Core owns shared wiring across browser, host and direct engine imports in sc*.js. Events edits its reserved functions only after the loader merges. UI waits for the solo error-path fix before editing ui-flow.js.

## Proposed contracts

- Core exposes revision, activeSeat, step, prioritySeat, consecutivePasses and decision{id,seat,kind,options}. Project private choices per seat. Suspend resolution until answered. Pause on technical failure.
- Actions carry revision, decisionId when applicable, kind and selection. Host derives seat. Reject stale, duplicate and illegal input without mutation. Apply the same rules to AI and humans.
- Server-private cardId persists. objectId changes per zone incarnation. stackId identifies a stack entry. Preserve explicit links only. Hidden cards must not be trackable across views.
- Events supplies planEvent, collectTriggers and orderTriggers over eventId, batchId, kind, source, affected, payload, lastKnown and applied. Core commits once and handles decisions.
- Cards provides validateCommander(deck,ruleset), errors, data version and separate support evidence. Core validates before solo and online starts. UI presents results.

## Acceptance cases

Proposed tests, not recorded passes. Use deterministic inputs, rotate A–D and compare identical human and AI decisions. Record starting state, commands, expected events and final state.

| Case | Lead | Expected behavior |
|---|---|---|
| T01 | 1 | Throw after popping Y above X and after partial mutation. Restore the last valid snapshot, keep X, pause with error ID, no retry. Repeat solo and online. |
| T02 | 1 | Reject manual life changes, manual untapping, stale choices and duplicate passes without mutation. Accept the legal action. |
| T03 | 1+4 | A draws Miracle. B–D cannot see name, cost, real ID or options before reveal, including reconnect. Decline stays private. Reveal produces a public trigger. |
| T04 | 1 | Start at 1, lose 2 then gain 3 in one resolution, finish at 2. A temporary 0/0 recovers. Check ten poison and failed draw at the checkpoint. |
| T05 | 1 | A chooses one of two same-name legends. B keeps theirs. Indestructible cannot save the other. Lord loss leads to a second death round before triggers stack. |
| T06 | 1 | Blink invalidates a target. Linked exile returns only its object. Same physical commander keeps damage and tax. Partners track independently. |
| T07 | 1+2 | Countered commander reaches graveyard before one choice. Replace hand/library moves beforehand. Prevented point at 20 stays 20. Actual combat point after control change reaches 21. Infect counts, noncombat does not. |
| T08 | 1 | B leaves with objects owned and controlled across seats, triggers and a pending choice. Restore proper control, remove owned objects and skip B. Simultaneous last two losses draw. |
| T09 | 3+1 | Accept legal pair, basic lands and explicit copy exceptions. Reject 99/101, bans, invalid pair, off-color symbols and unresolved names separately. Unsupported legal cards stay legal. |
| T10 | 1 | C casts X and retains priority. C,D pass. A casts Y. A,B,C,D pass to resolve only Y. C gets priority. Repeat for X. Skip eliminated D. Empty stack advances after full pass cycle. |
| T11 | 1 | No normal untap priority. Respond after draw before Saga main action. Clear mana unless exempt. Test first-strike window and eight-card cleanup with discard trigger, extra cleanup and no-trigger control. |
| T12 | 1+3 | Lock modes and targets before responses. Split second below trigger blocks normal casts and activations, allows true mana abilities and legal special actions. Targeted and loyalty mana producers remain blocked. |
| T13 | 2 | One +1/+1 counter with Hardened Scales and Doubling Season yields 3 or 4. Dredge before seeing top. Stack C,D,A,B with B on top. Choose own order. Apply second CR 603.3b pass for trigger-on-trigger. |
| T14 | 1 | One Opalescence makes Humility a creature. Newer Humility gives 1/1, newer Opalescence gives 4/4. Opalescence stays a noncreature. Test Blood Moon and Urborg dependency both ways, negative power, immutable base and repeatability. |
| T15 | 1+2 | 41 tokens, 401 finite triggers and long SBA chain complete without loss. Unavoidable loop draws. Optional loop asks for choice. Timeout and reconnect resume once. |
| T16 | 3 | Unknown clause beside known trigger, unsupported split second and incomplete back face remain partial. Use same dated legal pool before/after, test IDs and negative cases. |
| T17 | 4+1 | Desktop and mobile, all seats, different active and priority seats, blinking target, pending choice and reconnect. Compare snapshot bytes, action p50/p95 and input readiness at 20/100/500 permanents. |

## Before merge

```bash
node tools/build.mjs
bash tests/run.sh
bun test tests/server
bun tests/server/soak.mjs 120
node tools/coverage.js
node tools/trigger-check.js
(cd src && node ../tests/nd.js 60)
```

Run affected Playwright tests per CLAUDE.md. Check soak JSON for zero errors, stalls and leaks. Explain refusals. Regenerate artifacts through the build. Report commit, finding IDs, passed and unrun cases, interfaces, remaining risks and denominator changes.

## Handoffs between agents

- [Card-learning requests](Card-learning-requests.md): engine support that card learning (Opus 3) needs from Agent 2 and Astra, with minimal scenarios and card counts, plus one SBA change for Astra to review. Check it before planning engine work.
- [Decision fields](Decision-fields.md): gameplay state for Opus 4.
