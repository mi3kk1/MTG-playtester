# Rules engine sources

Edit the smallest relevant file here. The ordered list in [build.cjs](build.cjs) is the source of truth. The parts share a lexical scope and game state. They are assembled at build time, with no runtime file fetches. Browser, Bun host and Node tests keep the same generated [engine.js](../engine.js) entry point.

| Work | Files in this directory |
| --- | --- |
| Card definitions, costs on cards, deck parsing | cards.js, decklists.js |
| Game creation, lookups, logging, derived card views | state.js, views.js |
| Copy and text changes, control, keyword order, P/T | copy-text.js, control.js, anthems.js, characteristics.js |
| Conditions, dynamic numbers, counters | conditions.js, values.js, counters.js |
| Mana (several abilities and restrictions: `moreMana`, `oneSource`, `manaPays`), filters, casting legality, split second, additional costs | mana.js, casting-costs.js, payments.js, keyword-costs.js (blight, evidence, forage, teamwork), variable-costs.js ("sacrifice X creatures", "discard any number of cards", energy) |
| Zone identity, commanders, SBA checkpoints, token creation | zones.js, checkpoints.js, tokens.js |
| Face-down permanents (morph, manifest, cloak) and Incubator tokens | facedown.js |
| Soulbond: pairs of creatures | soulbond.js |
| Activated abilities as an event, copies of abilities | ability-copies.js |
| Choosing a card name and what looks for it | card-names.js |
| Spells that can't be countered this turn, hexproof from colors for a player, sacrifice at cleanup | player-turn.js |
| "If it would enter, sacrifice … instead", Scroll Rack, Sylvan Library, imprinted copies | entry-costs.js |
| Phasing | phasing.js |
| Target selection, votes, effect dispatch | targeting.js, effects.js (apply0), extended-effects.js (apply1), lasting-effects.js (effects on a chosen permanent, spell or permission that last; called by apply1) |
| Damage, triggers, entry, death and attachments | damage.js, triggers.js |
| What an Aura or Equipment gives, costs paid with it, becoming unattached, amounts of the attached permanent | worn.js |
| Role tokens, how long a permanent stays what it became, abilities gained for good | roles.js |
| Revealing from libraries | reveal.js |
| Looking at the top of a library | library-look.js |
| Kinship, modes never chosen again, random attacks, control by comparison, payments of "unless you …" | turn-triggers.js |
| Rules about searching a library (who may search, how far, whose choice) | search.js |
| Searching for several cards, in other zones or other libraries, and what goes where (`sch`) | searching.js |
| Coin flips and clashes | chance.js |
| Join forces, demonstrate, the chosen player | shared-choices.js |
| Time counters, suspend from other places, time travel | suspend.js |
| Cards exiled with a permanent and what it does with them later | exile-links.js |
| Token copies of what is not one single target, tokens that leave again, copies instead of tokens | token-copies.js |
| Permanents that enter as a copy or become one, and how long that lasts | becoming.js |
| Choices among cards and permanents while an effect resolves | card-picks.js |
| Casting without paying: cascade, discover, rebound, cipher, ripple, hideaway, copies from graveyards | free-casting.js |
| Copies of spells, casualty, conspire, replicate, playing from the top of the library | spell-copies.js |
| Cards chosen in graveyards while an effect resolves, cards that return attached, escape given to a card | graveyard-returns.js |
| Cards chosen from a revealed hand, discards caused by an opponent, connive, villainous choices | hand-effects.js |
| "Instead" effects: tokens, redirected damage, draws, mill, life | replacing.js |
| How a spell was cast: kickers, alternative costs, sneak, amounts that depend on it | cast-ways.js |
| Counters that move, are removed, doubled or copied to another permanent | counter-moves.js |
| Who has to attack or block, who can't, costs to attack that aren't mana, goad, damage equal to toughness | combat-rules.js |
| A color chosen as a permanent enters or as an effect resolves | colors.js |
| Cast, counter, resolve, priority, APNAP | stack.js, priority.js |
| Lands, activation, attacks and blocks | actions.js, combat.js |
| Turn setup, cleanup, rollback, game loop | turns.js, advance.js |
| Evaluation and smart AI | evaluation.js, [../ai.js](../ai.js) |
| CommonJS API for tests | exports.js |

## Local checks

From the repository root, run `node src/engine/build.cjs` for a rules-only edit. Run `node tools/build.mjs` after card data edits and before committing. Then run `node tests/sc-engine-parts.js`, `bash tests/run.sh` and `bun test tests/server`. The full build also refreshes the browser bundle. The server loads the generated script at startup.

Keep each part syntactically complete. New top-level names share the scope with the UI. Put new files in the manifest exactly once. Preserve the split second marker in casting-costs.js and keep exports.js last. Run `node src/engine/build.cjs --check` to detect drift without writing. Resolve generated file conflicts by merging the source parts first, then rebuild.
