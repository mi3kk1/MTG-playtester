# Commander V23 · Rules and architecture audit

[Baseline f429f041](https://github.com/mi3kk1/MTG-playtester/tree/f429f0416c083497d5552f2d8d7c386fc07bece6) · [Roadmap and acceptance cases](02-Roadmap.md)

Suitable for private playtesting with corrections. Official automated play needs authoritative action checks, reliable resolution boundaries and stable identity before broader card automation. Preserve the shared JS runtime, per-table worker, normal LIFO resolution, combat windows, reproducible build and existing seat visibility tests.

Static review of core, AI, host, UI, card reader, build and selected tests. Risks are inferred from code. The local execution tool rejected the full engine on size. No fresh runtime, load, full card or general security audit was performed. [CI #348](https://github.com/mi3kk1/MTG-playtester/actions/runs/50507301569) passed rules, server, build and Docker checks. [CI configuration](../../.github/workflows/tests.yml) does not require browser, soak or coverage runs.

Rule references use the [2026-11-06 Comprehensive Rules](https://media.wizards.com/2026/downloads/MagicCompRules%2020261106.txt). Verify the [current rules](https://magic.wizards.com/en/rules), [format](https://magic.wizards.com/en/formats/commander) and [ban list](https://magic.wizards.com/en/banned-restricted-list) before release. Each finding maps to the same numbered T case in the roadmap.

## P0 · Outcomes, privacy and authority

### F01 · Resolution failures

resolve1 pops before running effects. Both host and solo catch blocks pop again if execution throws. The host can run SBAs and acknowledge success after a failed command. Restore the last valid state, pause with an error ID and prevent duplicate execution.

[src/engine.js:1316](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1316) · [server/engine-host.js:84–89](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L84-L89) · [src/ui-flow.js:191–198](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-flow.js#L191-L198) · [server/engine-host.js:196–201](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L196-L201)

### F02 · Manual overrides

The server checks seat and visibility but permits direct edits. A server test explicitly expects an opponent's life to be editable. Manual tapping can also untap a permanent. Keep these functions in test tooling. For official play derive allowed actions from the current decision, costs and timing.

[server/engine-host.js:186–218](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L186-L218) · [tests/server/game.test.mjs:196–205](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/tests/server/game.test.mjs#L196-L205) · [src/ui-commands.js:477–482](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-commands.js#L477-L482)

### F03 · Private Miracle choice

The first-draw prompt contains the name before voluntary reveal. view copies prompts while masking hands and libraries, and the worker serializes the whole seat view. This can disclose a hidden draw. The soak leak check only scans hand and library. Project private choices per seat and publish only after reveal. CR 702.94a.

[src/engine.js:469–471](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L469-L471) · [src/engine.js:479–480](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L479-L480) · [server/engine-host.js:292–334](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L292-L334) · [server/game-worker.mjs:10–14](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/game-worker.mjs#L10-L14) · [tests/server/soak.mjs:12–17](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/tests/server/soak.mjs#L12-L17)

### F04 · Premature losses and SBAs

runFx applies instructions in sequence, but individual operations call sba. Life, poison and failed draws can immediately invoke lose. A later life gain in the same resolution may never happen. Complete resolution before the next checkpoint. CR 117.5, 704.4–5.

[src/engine.js:1014](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1014) · [src/engine.js:710](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L710) · [src/engine.js:831](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L831) · [src/engine.js:494–498](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L494-L498) · [src/engine.js:249](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L249) · [src/engine.js:480](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L480)

### F05 · SBA convergence and legends

The 20-pass loop covers only some checks. Aura removal after building the death list can leave an empty list and end the loop despite a state change. AI heuristics avoid duplicates but the reviewed SBA path lacks the general same-controller, same-name legend choice. Collect applicable actions from one snapshot, apply simultaneously and repeat. CR 704.3, 704.5j.

[src/engine.js:515–528](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L515-L528) · [src/engine.js:1402](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1402) · [src/engine.js:1687](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1687)

### F06 · Object identity

Zone transitions retain IDs, so a blink may revalidate an old target. Tax and damage use those IDs too. Separate persistent physical card identity, zone object identity and stack entry identity. Preserve explicit links for CR 400.7 exceptions. Track tax per player and commander, damage per recipient and commander.

[src/engine.js:424](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L424) · [src/engine.js:1244](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1244) · [src/engine.js:1324](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1324) · [src/engine.js:1336–1341](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1336-L1341) · [src/engine.js:709](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L709) · [src/engine.js:332](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L332) · [src/engine.js:1239](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1239) · [src/engine.js:1620–1621](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1620-L1621)

### F07 · Commander movement and damage

toZone sends a commander straight from the stack to the command zone. Graveyard and exile require an optional SBA after entry. Hand and library require an optional replacement before entry. Combat applies some prevention first but records commander damage before further prevention inside hurt and checks 21 immediately. Record only combat damage actually dealt, including infect. CR 903.9–10.

[src/engine.js:429–434](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L429-L434) · [src/engine.js:1338](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1338) · [src/engine.js:1616–1622](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1616-L1622)

### F08 · Leaving multiplayer

lose filters controlled stack entries, clears hand and battlefield and can declare a winner immediately. The path does not fully handle ownership across controllers, control effects or simultaneous losses. Resolve departures, pending choices and victory separately. CR 800.4, 104.4.

[src/engine.js:482–490](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L482-L490)

### F09 · Deck legality

The host starts with parsed decks. Unknown names can remain unresolved, editor warnings are advisory and setup allows no commander. Enforce versioned eligibility, allowed pairs, bans, 100 cards, color identity and copy exceptions before starting. Distinguish legality from executable support. CR 903.3–5.

[server/engine-host.js:28–44](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L28-L44) · [src/engine.js:62–88](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L62-L88) · [src/ui-plus.js:493–499](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-plus.js#L493-L499) · [src/ui-setup.js:79–81](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-setup.js#L79-L81)

## P1 · Timing and interactions

### F10 · Priority and APNAP

canAnswer filters responses, AI reacts first and approvals attach to stack entries. Human rotation and AI insertion are separate. Track uninterrupted passes. The acting player normally retains priority after acting. The active player gets it after resolution. Apply APNAP to simultaneous choices and triggers. CR 101.4, 117, 603.3b.

[src/engine.js:1299–1305](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1299-L1305) · [src/engine.js:1849–1855](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1849-L1855) · [src/ui-commands.js:386–397](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-commands.js#L386-L397) · [server/engine-host.js:135–141](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L135-L141) · [src/engine.js:899–910](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L899-L910)

### F11 · Steps, mana and cleanup

Draw and first-main actions precede the draw stop. Pools reset at turn start without general step-end clearing. Cleanup queues human discard, immediately clears effects and schedules the next turn. Complete discard first, remove damage and expire effects simultaneously, then give priority if required and repeat cleanup. CR 106.4, 514.

[src/engine.js:1816–1819](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1816-L1819) · [src/engine.js:1867](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1867) · [src/engine.js:1802–1803](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1802-L1803) · [src/engine.js:1887](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1887)

### F12 · Modes and split second

Some human modal counters defer modes to resolution despite an earlier choice path for certain cards. Lock modes and targets during casting. The reader accepts split second without a corresponding guard in the reviewed core. Check the entire stack. Permit legal special actions, triggers and genuine mana abilities. CR 601.2, 605, 702.61.

[src/engine.js:1321–1329](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1321-L1329) · [src/engine.js:901](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L901) · [src/ui-commands.js:1318–1330](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-commands.js#L1318-L1330) · [src/learn.js:4](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/learn.js#L4) · [src/learn.js:365](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/learn.js#L365) · [src/engine.js:340–344](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L340-L344)

### F13 · Replacements and triggers

Counter and life-gain modifiers impose fixed order. The draw path moves the card before dredge choice. Trigger recognition, grouping and stack insertion overlap. A single resolution-wide event number conflates sequential events. Reevaluate replacements after each choice, commit once, then collect triggers. CR 614–616, 603.3b.

[src/engine.js:237](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L237) · [src/engine.js:476–478](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L476-L478) · [src/engine.js:480](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L480) · [src/engine.js:888–910](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L888-L910) · [src/engine.js:1314](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1314)

### F14 · Continuous effects

Cached bonuses and fixed precedence replace general timestamp and dependency evaluation. Some effects rewrite instance fields. Mutation of shared definitions is unproven. Preserve base characteristics, derive values by layer and retain negative power until a rule requires a floor. CR 613, 107.1b.

[src/engine.js:159–169](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L159-L169) · [src/engine.js:198–203](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L198-L203) · [src/engine.js:518–520](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L518-L520) · [src/engine.js:1120](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1120)

### F15 · Loops and stalls

Token creation stops at 40. Depth guards skip effects and the 400-trigger cutoff removes queued triggers. Repeated paced worker retries may delay queued commands. A deadlock has not been reproduced. Separate resumable work budgets from proven mandatory loops. CR 104.4b.

[src/engine.js:531–532](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L531-L532) · [src/engine.js:706](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L706) · [src/engine.js:888](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L888) · [src/engine.js:1854](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/engine.js#L1854) · [server/engine-host.js:66–92](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L66-L92) · [server/game-worker.mjs:16–25](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/game-worker.mjs#L16-L25)

## P2 · Measurement and maintenance

### F16 · Coverage

Finished data uses the absence of un. The reader excludes double-faced cards. Merge can offset unknown clauses against unrelated extra trigger types. Trigger checks cover only a subset. The reported 68% was not remeasured. Use one legal pool and report evidence per card.

[tools/coverage.js:8–27](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/tools/coverage.js#L8-L27) · [src/merge.js:116](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/merge.js#L116) · [tools/trigger-check.js:1–6](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/tools/trigger-check.js#L1-L6)

### F17 · Maintainability and performance

The fetched engine contains 282,296 characters and 44 lines longer than 500 characters. Shared script order matters across host and browser. Each seat receives a separately copied and serialized view. Measure size, latency and waiting time before extracting modules or shrinking views. No throughput bottleneck was measured.

[src/ui-parts.js:1–23](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/src/ui-parts.js#L1-L23) · [server/game.mjs:14–26](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/game.mjs#L14-L26) · [server/engine-host.js:292–296](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/engine-host.js#L292-L296) · [server/game-worker.mjs:10–14](https://github.com/mi3kk1/MTG-playtester/blob/f429f0416c083497d5552f2d8d7c386fc07bece6/server/game-worker.mjs#L10-L14)
