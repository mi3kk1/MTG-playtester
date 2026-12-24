# Recorded sounds

The game calculates all its sounds (`src/sound-synth.js`). A recording in this folder replaces the calculated sound with the same name, everything else stays as it is.

- File name: the name from the table, for example `draw.mp3`. Several recordings of one sound take turns: `draw.mp3`, `draw-2.mp3`, `draw-3.mp3`.
- Formats: mp3, ogg, wav, m4a, webm, flac. mp3 works in every browser. The files go into the page, so keep them small (mono or 128 kbit/s mp3, no long silence at the start or end).
- Loudness is matched to the calculated sound by itself.
- Then run `node tools/build.mjs`. The build stops at a name that doesn't exist.
- Only use recordings you made yourself or may pass on.

| Name | Sound | When | Length of the calculated one |
|---|---|---|---|
| `draw` | Draw a card | A card is drawn | 0.4 s |
| `lay` | Lay a card down | A permanent without a sound of its own enters | 0.45 s |
| `tap` | Tap | Permanents are tapped | 0.28 s |
| `untap` | Untap all | Your untap step | 0.6 s |
| `shuffle` | Shuffle | A game begins or a library is shuffled | 1.5 s |
| `discard` | Discard | A card goes from a hand to the graveyard | 0.45 s |
| `mill` | Mill | Cards go from a library to a graveyard | 0.75 s |
| `bounce` | Back to the hand | A permanent returns to a hand | 0.5 s |
| `landW` | Plains | A land for white mana | 1.8 s |
| `landU` | Island | A land for blue mana | 1.6 s |
| `landB` | Swamp | A land for black mana | 1.9 s |
| `landR` | Mountain | A land for red mana | 1.5 s |
| `landG` | Forest | A land for green mana | 1.5 s |
| `landC` | Other lands | A colourless land or one with several colours | 1.3 s |
| `mana` | Tap for mana | A land is tapped, one short tick each | 0.55 s |
| `cast` | Cast a spell | A spell goes on the stack | 1 s |
| `ability` | Ability | An ability is activated or triggers | 0.6 s |
| `resolve` | Resolves | An instant or a sorcery without a single colour resolves | 0.9 s |
| `spellW` | White spell | A white instant or sorcery resolves | 1.6 s |
| `spellU` | Blue spell | A blue instant or sorcery resolves | 1.4 s |
| `spellB` | Black spell | A black instant or sorcery resolves | 1.8 s |
| `spellR` | Red spell | A red instant or sorcery resolves | 1.5 s |
| `spellG` | Green spell | A green instant or sorcery resolves | 1.4 s |
| `counter` | Countered | A spell is countered | 1.2 s |
| `creature` | Creature | A creature up to power 4 enters | 0.9 s |
| `flyer` | Flying creature | A creature with flying up to power 4 enters | 0.95 s |
| `big` | Big creature | A creature with power 5 or more enters | 1.3 s |
| `artifact` | Artifact | An artifact enters | 1.1 s |
| `enchantment` | Enchantment | An enchantment enters | 1.7 s |
| `walker` | Planeswalker | A planeswalker enters | 2.4 s |
| `commander` | Commander | A commander enters | 2.6 s |
| `token` | Token | Tokens are created | 0.5 s |
| `counters` | Counters | Counters are put on a permanent | 0.6 s |
| `dies` | Dies | A creature or another permanent goes to the graveyard | 1.1 s |
| `exile` | Exiled | A permanent is exiled | 0.95 s |
| `wipe` | Board wipe | Four or more permanents leave at once | 2.9 s |
| `attack` | Attack | Attackers are declared | 1.2 s |
| `block` | Block | Blockers are declared | 1 s |
| `hit` | Damage | A player loses up to 4 life | 0.6 s |
| `crush` | Heavy damage | A player loses 5 or more life | 1.3 s |
| `gain` | Gain life | A player gains life | 1.4 s |
| `poison` | Poison | A player gets poison counters | 0.9 s |
| `out` | Player is out | An opponent leaves the game | 2.4 s |
| `turn` | Your turn | Your turn begins | 1.2 s |
| `decide` | Your decision | The game waits for you in someone else’s turn | 0.8 s |
| `clock` | Time is running out | The last ten seconds of your time, once per second | 0.28 s |
| `click` | Button | A button is pressed | 0.18 s |
| `dice` | Roll a die | A d20 is rolled | 1.1 s |
| `win` | Victory | You win the game | 3 s |
| `lose` | Defeat | You lose the game | 2.6 s |
