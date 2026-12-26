// What makes a way down exciting: several floors, rooms that ask for a decision, loot that is only yours once you are outside,
// powers that last for one run, and in every world two legendary places with a story of their own.

// ---------- powers for this run only ----------
const RUNB = {
  skin: { n: 'Thick Skin', x: 'You recover 8 life at once, and 3 more on every new floor.', heal: 8, stair: 3 },
  first: { n: 'The Upper Hand', x: 'Everyone in here begins with 2 less life.', do: { foe: 2 } },
  torch: { n: 'A Torchbearer', x: 'A 1/1 Human begins every duel in here at your side.', do: { tok: TK.human } },
  wind: { n: 'Second Wind', x: 'Every victory in here gives you back 3 life.', do: { rally: 3 } },
  purse: { n: 'Deep Pockets', x: 'You find half as much gold again in here.', bag: 0.5 },
  hand: { n: 'A Steady Hand', x: 'Your first opening hand in here has three or four lands.', do: { hand: 1 } },
  coin: { n: 'A Coin for the Way', x: 'You begin every duel in here with a Treasure.', do: { tok: TK.treasure } },
  grave: { n: 'Dust and Bones', x: 'In here the top four cards of your library begin in your graveyard.', do: { grave: 4 } },
  soft: { n: 'Soft Soles', x: 'Guards only notice you from close up, and whatever hunts you is slower.', soft: 1 },
  luck: { n: 'A Feeling for Traps', x: 'Whenever luck decides in here, it is on your side 15 % more often.', do: { fortune: 0.15 } },
  sight: { n: 'The Smell of Gold', x: 'All chests are on the map of every floor.', nose: 1 },
  clue: { n: 'Notes on the Wall', x: 'You begin every duel in here with a Clue.', do: { tok: TK.clue } },
  greed: { n: 'Greed', x: 'Your loot is doubled now, but everyone in here begins with 3 more life.', dbl: 1, do: { foe: -3 } },
  skull: { n: 'A Bad Reputation', x: 'Enemies in here begin with a card less in hand, and you lose 4 life now.', heal: -4, do: { fright: 1 } }
};
const runHas = k => (SV.dun?.boons || []).reduce((a, b) => a + (RUNB[b]?.[k] || 0), 0);
const runParts = () => (SV?.dun ? [...(SV.dun.boons || []).filter(b => RUNB[b]?.do).map(b => [RUNB[b], 1]), ...(SV.dun.foe ? [[{ n: 'This place', do: { foe: -SV.dun.foe } }, 1]] : []), ...(planNow().omen === 'gold' ? [[{ n: 'This place', do: { foe: -2 } }, 1]] : []), ...(SV.duel?.gi === 'boss' || P?.gi === 'boss' ? (SV.dun.last || []).map(b => [b, 1]) : [])] : []);

// ---------- what a floor can be like ----------
const OMENS = {
  dark: { n: 'Darkness', x: 'The torches have burned down. You see only a few steps ahead.' },
  hunt: { n: 'Something hunts you', x: 'Something is awake down here, and it knows your smell. It is slow, but it never stops. Whoever defeats it wins a rare card.' },
  gold: { n: 'A rich floor', x: 'Gold glitters in the dust. There are more chests here, and their guards begin with 2 more life.' },
  calm: { n: 'Silence', x: 'It is quiet, almost friendly. There is only one guard here.' },
  law: { n: 'A foreign law', x: 'Another law rules here than on the floors above.' }
};
const LOCKS = {
  guard: 'One of the guards has the key to the sealed door.',
  levers: 'The sealed door hangs on chains. Two levers on this floor open it.',
  hidden: 'No guard has the key to the sealed door. It lies in one of the chests.',
  rune: 'The sealed door has no keyhole. Three signs on an old stone open it, and somebody has left a hint nearby.'
};

// ---------- the legendary places ----------
// n: name, x: words at the door, boss: [name, commander, creature types, colours, words], fl: a line for every floor,
// turn: the decision in the middle [name, words, who, [option, what it does, what happens, effect], …], end: how it ends after each decision, item: what only this place has
const LEG_ = (n, x, boss, fl, turn, end, item) => ({ n, x, boss, fl, turn, end, item });
const LEGENDS = {
  shandalar: {
    G: LEG_('The Skep', ['The hill breathes. Every wall is made of something that was once chewed, and in every wall sits an eye that shares what it sees with all the others.', 'Nobody has ever come back from the Heart of the Skep. The slivers do not hunt people. They only learn from them.'],
      ['The Hivelord', 'Sliver Hivelord', 'Sliver', 'WUBRG', 'Every sliver in the hill lifts its head at once. You are being thought about.'],
      ['The Outer Combs. The first sliver sees you, and at the same moment all of them know your name.', 'The Nurseries. Thousands of small claws tap against thin walls, always in the rhythm of your steps.', 'The Hall of Borrowed Things. Wings, horns, scales, fire. Here the hive keeps what it has learned from others.', 'The Heart. It is warm, it is silent, and something very old is holding its breath.'],
      ['The Lost Sliver', 'A small sliver sits alone in a side cell. The others climb over it as if it were a stone. It has lost the thread that connects them all, and it is looking at you with one very lonely eye.', 'scute', [
        ['Take it with you', 'It learns from you. A 1/1 Sliver helps you against the Hivelord', 'It climbs onto your shoulder and hums. It takes you a while to notice that it is your own melody.', { ally: 1 }],
        ['Bring it back to the hive', 'The hive learns gratitude. The Hivelord begins with 8 less life', 'You press its claw against the wall. A shiver runs through the whole hill, and for a moment every sliver looks at you kindly.', { weak: 8 }]]],
      ['The Hivelord sinks down, and the hum dies away. Only the small one on your shoulder keeps on humming, and one after another the others begin to sing along with it.', 'The Hivelord lowers its head in front of you. Tomorrow every sliver in the world will know what mercy is. Nobody can say if that is good news.'],
      { n: 'Amber from the Skep', x: 'In the first duel of every day a 1/1 Sliver begins at your side.', do: { tok: '{Sliver~1/1~~~~Token Creature Sliver', if: 'first' } }),
    B: LEG_('Crypt of Ninety Names', ['Ninety names are carved into the gate. The first eighty-nine are crossed out. The last one is fresh, and the hand that carved it was in a hurry.', 'The sorcerers of Xathrid buried their masters here, and every new master had to open the grave of the last one. Ask yourself why.'],
      ['The Ninetieth Name', 'Xathrid Necromancer', 'Human Zombie Wizard', 'B', '“I have forgotten which of them I am. Tell me yours. I will remember it for you.”'],
      ['The Gallery of the Students. The dead sit at their desks and write. None of them looks up.', 'The Hall of the First Thirty. Here the names are still long, with titles, and somebody has polished them.', 'The Hall of the Last Thirty. The names get shorter. The last ones are only scratches.', 'The Writing Room. Ink runs down the walls and gathers into words before it reaches the floor.'],
      ['The Book of Names', 'On a stand lies the book in which all ninety are written down. The quill next to it moves, and it has just begun a line with the first letter of your name.', 'necro', [
        ['Cross out the ninety names', 'Whoever has no name is weaker. The master begins with 8 less life', 'A sigh goes through the crypt, ninety voices long. It does not sound like anger.', { weak: 8 }],
        ['Read them aloud', 'It costs you 5 life, and the dead remember who they were. A 2/2 Zombie helps you in the last duel', 'At the last name your voice is almost gone. Behind you somebody stands up from a desk, straightens a robe that is long gone and bows.', { ally: 1, hp: -5 }]]],
      ['Without a name nobody is left to be buried. The robe collapses, and out of it falls dust and a very old quill. The gate is blank.', 'The Ninetieth remembers at the last moment. “Oh,” she says, surprised. “Ilse. I was called Ilse.” Then the crypt is really empty.'],
      { n: 'The Ninety-First Page', x: 'The top three cards of your library begin in your graveyard. The page is blank. Best keep it like that.', do: { grave: 3 } })
  },
  zendikar: {
    R: LEG_('Tal Terig, the Puzzle Tower', ['The tower of Akoum stands upside down, on its tip, and it changes its mind every morning. Its stones hang in the air and wait to be put together correctly.', 'The kor say that somebody has lived in it for a year. He came to break it. The tower took it as a compliment.'],
      ['Moraug', 'Moraug, Fury of Akoum', 'Minotaur Warrior', 'R', '“A year! A year of puzzles! At last something that I can hit.”'],
      ['The Lowest Point. Up is where your feet are. You get used to it, your stomach does not.', 'The Moving Stairs. The steps rearrange themselves as soon as you look away. You try not to blink.', 'The Room of a Thousand Pieces. Somebody has kicked holes into the walls, and the walls have solved themselves around them.', 'The Foundation, far up in the sky. Here the hoofprints lead in a circle.'],
      ['The Last Piece', 'A stone cube hovers in the middle of the room. It is missing from a wall that has not been closed for eight thousand years. In the dust stands, written with a hoof: DO NOT TOUCH. I MEAN IT.', 'tuktuk', [
        ['Put it into the wall', 'The tower is complete and thankful. Moraug begins with 8 less life', 'The whole tower clicks. Somewhere above you somebody screams with rage, and it goes on for quite a while.', { weak: 8 }],
        ['Pocket it', 'The tower will never be finished. You gain 120 loot, and the next enemies begin with 2 more life', 'The tower creaks, offended. The stairs are now one step too short everywhere.', { bag: 120, foe: 2 }]]],
      ['Moraug drops his axe and looks at the finished wall. “It was only ONE piece?” He sits down. He needs a moment. The tower closes behind you, content.', '“You have it,” Moraug says and points at your pocket. Then he laughs until the stones shake. “Keep it. Let the tower suffer for a change.”'],
      { n: 'The Missing Piece', x: 'In roadside encounters and dungeons, luck is on your side 8 % more often.', do: { fortune: 0.08 } }),
    U: LEG_('Magosi, the Waterveil', ['A waterfall without a river. It falls out of the sky, and behind it lies a temple in which yesterday and tomorrow share the same corridor.', 'Whoever drinks from the Waterveil gets time as a gift. Somebody has begun to bottle it.'],
      ['Thada Adel', 'Thada Adel, Acquisitor', 'Merfolk Rogue', 'U', '“Everything here already belongs to me. Some of it you have only not lost yet.”'],
      ['The Antechamber. Your own wet footprints lead in, and they are older than you are.', 'The Gallery of Hours. In every niche the same drop falls, a little later each time.', 'The Flooded Archive. Empty hooks on the wall, neatly labeled: “taken”, “taken”, “mine”, “taken”.', 'Behind the Veil. The water stands still here. On the other side somebody is packing.'],
      ['The Cup of Tomorrow', 'A bowl stands under the last drop. In it you see yourself, about an hour older. You are bleeding, but you are laughing.', 'jori', [
        ['Drink it', 'You have already rested. You recover 15 life', 'For a moment you are tomorrow. It is a good day. Then your wounds remember that they are already healed.', { hp: 15 }],
        ['Pour it over the threshold', 'It is always yesterday for the thief. Thada Adel begins with 8 less life', 'The corridor behind the veil twitches. “I have already packed this,” a voice says, irritated. “I have packed this TWICE.”', { weak: 8 }]]],
      ['“You drank it,” says Thada Adel, soaked and empty-handed. “Nobody ever drinks it. They always want to sell it.” She sounds almost respectful, and then she and your second-best knife are gone.', 'Thada Adel is still packing when you leave. She will be packing for a long time. The bag never gets full.'],
      { n: 'A Drop of the Waterveil', x: 'Once more after each victory you can have the cards on offer replaced with new ones.', do: { redraw: 1 } })
  },
  ravnica: {
    R: LEG_('Izzet Boilerworks', ['WARNING, says the sign on the gate. The rest has melted. The boilers under it have been shut down for nine years, and they have been running for seven.', 'The guild has lost four inspection teams in there. The fifth sent back a letter: “Everything is fine. Please do not come.” The handwriting was hot.'],
      ['Melek', 'Melek, Izzet Paragon', 'Weird Wizard', 'UR', '“Experiment one hundred and twelve asks the questions now. Question one: what does a visitor do at nine thousand volts?”'],
      ['The Pipe Hall. Every pipe has a label, and every label has been corrected by somebody else.', 'The Test Track. Burn marks in the shape of people, and next to each one a mark from one to ten.', 'The Office. The desks have melted together. On the calendar every day is called “Tuesday, again”.', 'The Reactor. Something that was made to follow orders has begun to give them.'],
      ['The Red Lever', 'A lever as tall as a person. Above it hangs a sign: UNDER NO CIRCUMSTANCES. Below it hangs a second one: UNLESS IT IS FUNNY.', 'izzet', [
        ['Pull it', 'It hits everybody. You lose 5 life, and Melek begins with 12 less', 'For three seconds there is no up. Then it rains bolts, and far below somebody says: “Interesting.”', { hp: -5, weak: 12 }],
        ['Turn it off', 'Nobody has tried that yet. An additional card in your first hand in the last duel', 'The lever has a small switch on the back. For the first time in seven years it is quiet, and you hear yourself think.', { card: 1 }]]],
      ['Melek flickers and goes out like a lamp in the morning. On the last printed strip stands: “Result: funny.”', '“You turned it OFF?” says Melek and gets smaller and smaller. “That was not in the experiment.” It almost sounds relieved.'],
      { n: 'An Unstable Valve', x: 'Against strong opponents you begin with a Mind Stone or a Fellwar Stone.', do: { any: ['Mind Stone', 'Fellwar Stone'], if: 'strong' } }),
    W: LEG_('Orzhov Basilica', ['In this basilica nobody prays for mercy, only for an extension. The pews are numbered. The dead sit in front, because they have been paying the longest.', 'Deep below, behind the last vault, the contracts themselves are kept. If they burned, half of the city would be free by morning.'],
      ['Karlov', 'Karlov of the Ghost Council', 'Spirit Cleric Knight', 'WB', '“You owe us for the entrance, the light, the stairs, and for this conversation. Shall we say: everything?”'],
      ['The Nave. An invisible choir sings the interest rates.', 'The Counting House. Coins fall from the ceiling, one every second. The dead count along, and nobody has ever lost count.', 'The Debtors. Rows of thin ghosts, each with a number. Some of them smile at you: a new one takes the last place in line.', 'The Strongroom. The door is made of gold, and it is the cheapest thing in here.'],
      ['The Archive of Contracts', 'Shelves up to the ceiling. Every sheet glows a little, because somebody is still suffering for it. A ghost with a lantern looks at you, and then very deliberately in the other direction.', 'advokist', [
        ['Burn it down', 'The debtors are free. Karlov begins with 8 less life, but you find no more gold on this floor', 'It burns blue and without heat. Hundreds of voices breathe out, for the first time in centuries.', { weak: 8, broke: 1 }],
        ['Rewrite a few names', 'From now on Karlov pays you. You gain 150 loot', 'You have a surprisingly legal handwriting. On the last page you add a clause about late fees.', { bag: 150 }]]],
      ['Karlov reaches for a contract, and there is none. He reaches again. The ghosts of the nave have got up, all of them at once, and they are looking at him.', '“This is my signature,” Karlov says slowly. “I seem to owe you a cathedral.” He pays in installments. The first one falls due today.'],
      { n: 'A Cancelled Contract', x: 'Everything in markets costs 8 % less, and a defeat costs you no gold.', do: { price: 0.08, grit: 1 } })
  },
  innistrad: {
    R: LEG_('Stensia Bloodhall', ['Music comes out of the mountain. The ball in the Bloodhall began four hundred years ago, and nobody has been allowed to leave before the last dance.', 'On the invitation stands your name. Under it, in small letters: “Dress: red. If it is not, we will help.”'],
      ['Henrika Domnathi', 'Henrika Domnathi', 'Vampire Noble', 'BR', '“You are late, you are bleeding on my floor, and you are the first guest in a century who is not boring. May I have this dance?”'],
      ['The Cloakroom. Coats of six different centuries. In some of them there is still somebody.', 'The Mirror Gallery. In every mirror there is a ball. You are the only one who can be seen in it.', 'The Kitchens. It smells wonderful. Do not ask what it is.', 'The Ballroom. A thousand candles, a hundred couples, and all of them stop at the same moment.'],
      ['The Tired Musicians', 'The orchestra has been playing for four hundred years. The first violin looks up. She is human, or she was once, and her fingers are only bone. “If we stop,” she whispers, “she notices.”', 'voldaren', [
        ['Give them a break', 'Without music the hostess is out of step. Henrika begins with 8 less life', 'The last note hangs in the air. Then there is a silence that has been waiting for four hundred years.', { weak: 8 }],
        ['Ask for something faster', 'The whole hall gets out of breath. You recover 6 life, and a Blood token begins at your side in the last duel', 'The violin grins without lips. What follows is not a waltz any more. Upstairs glasses break.', { hp: 6, blood: 1 }]]],
      ['In the silence the guests hear their own footsteps and find them embarrassing. Henrika bows. “The ball is over,” she says, and four hundred years sit down at once.', 'You dance with Henrika until the candles are out. At the end she is breathless, which has not happened to her for a very long time. “Come again,” she says. It almost sounds like an ordinary invitation.'],
      { n: 'The Cup of Stensia', x: 'In dungeons, every guard you defeat gives you back 3 life.', do: { rally: 3 } }),
    U: LEG_('Nephalia Drownyard', ['When the tide is out, a stair leads down between the wrecks. When the tide is in, it still does. The drowned use it.', 'Runo Stromkirk came here once to pray, and something answered. Since then the fishermen count their children twice.'],
      ['Runo Stromkirk', 'Runo Stromkirk', 'Vampire Kraken Horror', 'UB', '“Hush. It sleeps right under us. You will be so good and wake it for me.”'],
      ['The Wreck. The ship’s bell rings under water, always a little too late.', 'The Salt Chapel. In the pews sit the drowned and hold hymn books out of which water runs.', 'The Spiral of Stones. The cryptoliths lean toward each other like people with a secret.', 'The Abyss. The floor is made of glass. It is not glass. It is an eye.'],
      ['The Bell', 'A bell as large as a house hangs over black water. Runo needs one stroke to wake what is sleeping below. Next to it stands a drowned man and holds the rope. He is holding it still. He has been holding it for years.', 'skaab', [
        ['Cut the rope', 'Nobody will ring it today. Runo begins with 8 less life', 'The drowned man looks at his empty hands. Then he sits down on the ground, very carefully, like somebody who has finally finished work.', { weak: 8 }],
        ['Ring it softly yourself', 'You lose 6 life and gain 120 loot. In the last duel your first opening hand has three or four lands', 'Something turns over in its sleep. For the length of a heartbeat you know how deep the sea really is.', { hp: -6, bag: 120, even: 1 }]]],
      ['Runo calls, and nothing answers. He calls again, louder, like a child in the dark. Then he hears his own voice come back from below, and he stops.', 'The eye under the floor opens, looks at Runo and closes again. It has seen enough. So has he. The sea takes him back up the stairs, step by step.'],
      { n: 'A Moonsilver Splinter', x: '+3 life in duels at night.', do: { life: 3, if: 'night' } })
  },
  phyrexia: {
    R: LEG_('Urabrask’s Forge', ['The hammers in this forge have not been silent since the machine was perfected. The workers look away when somebody walks past, and it is the friendliest thing they can do.', 'At the very bottom, people say, stands an anvil on which something was forged that Norn must never hear about.'],
      ['The Forgemaster', 'Kuldotha Forgemaster', 'Construct Golem', '', 'It has no mouth. It picks up three machines, throws them into the fire and pulls out one that is looking at you.'],
      ['The Slag Gate. Here falls what is no longer needed. Some of it is still trying to climb back up.', 'The Belts. Parts of soldiers ride past, first the arms, then the faces.', 'The Quiet Shift. Goblins hammer on something under a cloth. As you come in, they start to whistle.', 'The First Anvil. The heat has a pulse.'],
      ['Under the Cloth', 'The goblins step aside. Under the cloth lies a heart made of brass, and it beats. “For the Mirrans,” one of them says. “It is almost finished. It only needs somebody who is still warm.”', 'slobad', [
        ['Give it your warmth', 'It costs you 6 life, and a 3/3 Golem helps you in the last duel', 'You lay your hand on it until your fingers are blue. Then it beats alone, and something large gets up behind you.', { hp: -6, golem: 1 }],
        ['Show them how to jam the belts', 'The Forgemaster runs out of parts and begins with 8 less life', 'It takes one wrench and a lot of malice. The goblins write everything down.', { weak: 8 }]]],
      ['The golem with the brass heart puts the last hammer aside. It is so quiet that you hear two hearts, and one of them is yours.', 'For the first time in years the forge stands still. The goblins sit on the belt and eat their bread. “What a pity,” one of them says happily. “Weeks until this runs again.”'],
      { n: 'A Hammer Without a Number', x: 'In the first duel of every day a 1/1 Servo begins at your side.', do: { tok: TK.servo, if: 'first' } }),
    W: LEG_('The Monumental Facade', ['The largest wall of the Fair Basilica shows the face of Elesh Norn, a hundred meters high. Nobody is supposed to know that there is something behind it.', 'Behind it lie the drafts: every face that she tried on before she decided on perfection.'],
      ['Ixhel', 'Ixhel, Scion of Atraxa', 'Phyrexian Angel', 'WBG', '“I am the copy of a copy. They told me that I am flawless. Would you please be honest with me?”'],
      ['The Scaffold. From here you can see that the smile is held up by cables.', 'The Hall of Drafts. White faces up to the ceiling. All of them are beautiful, and none of them was enough.', 'The Correction. The knives are arranged by size. They are very clean.', 'Behind the Eyes. Two round windows, a white floor, and a choir that no longer knows for whom it sings.'],
      ['The First Draft', 'At the very back, under a sheet, lies the first face. It has laughter lines. “She was afraid,” it says without moving its lips. “In the beginning. She had it removed.”', 'acolyte', [
        ['Hang it over the choir', 'The choir sings out of tune. Ixhel begins with 8 less life', 'You hang it up a little crooked. In the third verse the first voice falters, and then they are all looking up.', { weak: 8 }],
        ['Take it with you', 'It knows its way around here. You recover 5 life, and it whispers to you: 90 loot', '“Left,” it whispers. “Behind the third column. She always hid it there.” It giggles.', { hp: 5, bag: 90 }]]],
      ['Ixhel lies under the crooked face and looks up. “It is not flawless,” she says. “It is much better.” The choir has stopped singing. Somebody clears their throat.', '“You were honest,” Ixhel says. “It hurts. Is it always like this?” The face in your bag says yes, and that you get used to it.'],
      { n: 'A White Splinter', x: 'Every victory washes one more poison counter out of your blood.', do: { clean: 1 } })
  }
};
for (const w in LEGENDS) for (const c in LEGENDS[w]) {
  const L = LEGENDS[w][c], [n, cmd, tribe, col, say] = L.boss;
  L.foe = { id: `leg${c}`, n, home: c, tier: 4, cmd, tribe, ci: col, leg: 1, look: { k: 'man', body: '#8a78b5', fig: `${w}-leg${c}` }, say };
  ITEMS[(L.it = `leg_${w}${c}`)] = { ...L.item, g: 900, own: 1 };
}
// the second ruin of a colour is the legendary one
const legOf = s => (s?.type === 'ruin' && LEGENDS[ST.id][s.c] && W0.sites.filter(q => q.type === 'ruin' && q.c === s.c)[1]?.id === s.id ? LEGENDS[ST.id][s.c] : null);
const legNow = () => (SV.dun ? legOf(siteOf(SV.dun.s)) : null);

// ---------- the plan of a place: how many floors, and what each of them is like ----------
const floorsOf = s => (legOf(s) ? 4 : s.type === 'ruin' ? 2 + (C.hash(SV.seed + s.id) % 2) : 2);
function planOf(s, fl) {
  const r = C.rng(C.hash(SV.seed + s.id + 'plan' + fl)), n = floorsOf(s), last = fl === n - 1, leg = legOf(s), vault = s.type === 'vault', castle = s.type === 'castle';
  const [gw, gh] = leg && fl > 1 ? [4, 4] : r.pick([[4, 3], [3, 4]]);
  const omen = leg ? [null, 'hunt', 'dark', null][fl] : castle || vault || !fl ? null : r.pick(['dark', 'hunt', 'gold', 'calm', 'law']);
  const lock = leg ? ['levers', 'guard', 'rune', 'hidden'][fl] : !fl || castle ? 'guard' : vault ? 'rune' : r.pick(omen === 'calm' ? ['levers', 'hidden', 'rune'] : ['levers', 'hidden', 'rune', 'guard']);
  const guards = omen === 'calm' ? 1 : 3, chests = omen === 'gold' ? 6 : leg ? 5 : 4;
  return { gw, gh, last, omen, lock, guards, chests, down: last ? 0 : 1, dark: omen === 'dark', well: leg ? fl % 2 : last || n === 2 || fl === 0 ? 1 : 0, altar: leg ? +(fl === 2) : +(fl === 0) };
}
const planNow = () => planOf(siteOf(SV.dun.s), SV.dun.fl || 0);
const hasKey = gi => gi === 0 && planNow().lock === 'guard';

// ---------- what happens to you on the way ----------
function hurt(n) {
  const d = SV.dun;
  if (d.hp != null) d.hp = Math.max(1, Math.min(Math.max(d.hp, maxLife()), d.hp + n)); else d.mod += Math.round(n / 2);
}
const toBag = n => { const d = SV.dun, g = Math.round(n * (n > 0 ? (1 + 0.35 * (d.fl || 0)) * (1 + runHas('bag')) : 1)); d.bag = Math.max(0, (d.bag || 0) + g); return g; };
function openGate(t) { const d = SV.dun; if (d.key) return; d.key = 1; unseal(); SND.fx('door'); toast(t || 'Far away stone grinds on stone. The sealed door is open.', 'good'); }
// the effect of a room: hp, bag, key, lev, foe, weak, ally, card, golem, blood, even, map, boon, kill, call, broke
function deepDo(p, e) {
  const d = SV.dun;
  if (!d) return;
  const one = (n, x, q) => (d.last ??= []).push({ n, x, do: q });
  if (e.hp) { hurt(e.hp); SND.fx(e.hp > 0 ? 'heal' : 'lose'); }
  if (e.bag) { const g = toBag(e.bag); if (g > 0) toast(`${g} gold more in your loot.`, 'good'); }
  if (e.half) toBag(-Math.round((d.bag || 0) / 2));
  if (e.dbl) { d.bag = (d.bag || 0) * 2; }
  if (e.foe) d.foe = (d.foe || 0) + e.foe;
  if (e.weak) d.weak = (d.weak || 0) + e.weak;
  if (e.broke) d.chests = W.chests.map(c => c.id);
  if (e.ally) one('A friend from below', 'A small friend begins at your side.', { tok: legNow()?.foe.cmd === 'Sliver Hivelord' ? '{Sliver~1/1~~~~Token Creature Sliver' : TK.zombie });
  if (e.golem) one('The Brass Heart', 'A 3/3 Golem begins at your side.', { tok: TK.golem });
  if (e.blood) one('A Faster Dance', 'You begin with a Blood token.', { tok: TK.blood });
  if (e.card) one('Silence at Last', 'You begin with an additional card.', { extra: 1 });
  if (e.even) one('The Depth of the Sea', 'Your first opening hand has three or four lands.', { hand: 1 });
  if (e.map) { for (const q of W.rooms) for (let y = q.y - 2; y <= q.y + q.h + 1; y += 2) for (let x = q.x - 2; x <= q.x + q.w + 1; x += 2) d.fog[fogKey(x, y)] = 1; }
  if (e.key) openGate();
  if (e.lev && (d.lev = (d.lev || 0) + 1) >= 2) openGate('The second lever gives way. The chains run, and the sealed door rises.');
  if (e.kill) { const m = mobs.find(m => typeof m.gi === 'number' && !hasKey(m.gi)); if (m) { d.beat.push(m.gi); mobs = mobs.filter(q => q !== m); } }
  if (e.boonNow) runTake(e.boonNow);
  if (e.note) d.note = 1;
  if (e.way) d.way = e.way;
  if (e.boon) d.offer = runPick('ev' + p.i);
  save();
}
const runPick = k => C.rng(C.hash(SV.seed + SV.dun.s + k)).mix(Object.keys(RUNB).filter(b => !RUNB[b].own && !(SV.dun.boons || []).includes(b))).slice(0, 3);
function runTake(k) {
  const d = SV.dun, b = RUNB[k];
  if (!b) return;
  (d.boons ??= []).push(k); d.offer = null;
  if (b.heal) hurt(b.heal);
  if (b.dbl) d.bag = (d.bag || 0) * 2;
  SND.fx('magic'); toast(`${b.n}: ${b.x}`, 'good');
}
// somebody or something in your deck that can do it
const able = ok => { const r = C.rng(C.hash(SV.seed + (SV.dun?.s || '') + (SV.dun?.fl || 0))), L = [SV.deck.cmd, ...SV.deck.cards.map(x => x[0])].filter(n => { const c = find(n); return c && !c.land && ok(c); }); return L.length ? r.pick(L) : null; };
const FLY = c => c.cr && (c.kw || '').includes('F'), STRONG = c => c.cr && +c.p >= 5, METAL = c => /Artifact/.test(c.t), SPELL = c => c.inst || c.sorc, SMALL = c => c.cr && +c.p <= 1;
// an option that somebody in your deck can take
const withCard = (ok, t, d, none, e) => { const n = able(ok); return { t: n ? t(n) : t('?').replace('?', '…'), d, no: () => !n && none, do: e(n || '') }; };

// ---------- the rooms ----------
// they are encounters like those on the road. deep: what happens in deepDo
const signs3 = () => { const r = C.rng(C.hash(SV.seed + SV.dun.s + 'sign' + SV.dun.fl)); return r.mix([0, 1, 2]); };
const SIGN = ['the sun', 'the moon', 'the hand'];
const ROOMS = [
  { n: 'The Broken Bridge', s: 'bridge', x: 'The bridge ends in the middle. On the other side something glitters, and below is a darkness that swallows every stone without a sound.', o: () => [
    withCard(FLY, n => `${n} carries you across`, 'A creature of your deck that can fly', 'Nobody in your deck can fly', n => ({ m: 'You keep your eyes shut the whole way. On the other side lies a bag full of gold.', deep: { bag: 80 }, xp: 10 })),
    { t: 'Take a run and jump', d: `${50 + 7 * perk('a_agi')} % that you make it. Otherwise you lose 6 life`, do: { p: [0.5 + 0.07 * perk('a_agi'), { m: 'Your fingers catch the edge. The rest of you follows, complaining.', deep: { bag: 80 }, xp: 15 }, { m: 'You find out that there is a bottom after all.', bad: 1, deep: { hp: -6 } }] } }] },
  { n: 'The Stone Slab', s: 'cave', x: 'A slab as thick as a tree has fallen in front of a side chamber. There is a gap, about as wide as your head.', o: () => [
    withCard(STRONG, n => `${n} lifts it`, 'A creature of your deck with power 5 or more', 'Nobody in your deck is strong enough', n => ({ m: 'It sounds as if the mountain were clearing its throat. Behind the slab somebody hid something and never came back.', card: [0, 4, 3, 0.2] })),
    withCard(SMALL, n => `Send ${n} through the gap`, 'A creature of your deck with power 1 or less', 'Nobody in your deck is small enough', n => ({ m: 'You hear rustling, a small curse and then the clink of coins.', deep: { bag: 60 } })),
    { t: 'Squeeze through', d: 'You lose 5 life', do: { m: 'You leave some skin behind. It was worth it.', deep: { hp: -5 }, card: [0, 4, 3, 0.2] } }] },
  { n: 'The Prisoner', s: 'cage', x: 'Somebody sits in a cage and counts the drops that fall from the ceiling. “Four thousand and eleven,” they say. “You are the first who is not a drop.”', o: () => [
    withCard(METAL, n => `Break the lock with ${n}`, 'An artifact of your deck', 'You have no artifact in your deck', n => ({ m: 'The lock gives way. “I will carry the torch,” the prisoner says. “I insist.”', deep: { boonNow: 'torch' } })),
    { t: 'Bend the bars', d: 'You lose 4 life. The prisoner carries a torch for you', do: { m: 'It takes an hour, and your hands bleed. “I will carry the torch,” the prisoner says. “I insist.”', deep: { hp: -4, boonNow: 'torch' } } },
    { t: 'Ask for the way first', d: 'You see the whole floor on your map', do: { m: 'They draw a map into the dust, very exactly. They had time. Then the guard comes back, and you have to go.', deep: { map: 1 } } }] },
  { n: 'A Camp Without People', s: 'camp', x: 'The fire is still burning. Four blankets, three cups. Whoever rested here left in a hurry, and the soup is still warm.', o: [
    { t: 'Eat and sleep', d: 'You recover 10 life', do: { m: 'You dream of nothing. It is wonderful.', deep: { hp: 10 } } },
    { t: 'Go through your deck in peace', d: 'In your next duel your first opening hand has three or four lands', do: { m: 'You sort, shuffle and sort again. Now it feels right.', bless: { n: 'Sorted by the Fire', x: 'Your first opening hand has three or four lands.', left: 1, do: { hand: 1 } } } },
    { t: 'Read the diary under the pillow', d: 'Experience, and the map of this floor', do: { m: 'The last entry is: “We should have gone LEFT.”', xp: 20, deep: { map: 1 } } }] },
  { n: 'A Merchant, Down Here', s: 'desk', x: 'A small table, a clean cloth, a lamp. “I know what you want to ask,” the merchant says. “The rent is cheap.”', o: [
    { t: 'A bottle against the pain', d: '45 gold. You recover 12 life', g: 45, do: { m: 'It tastes of copper and mint.', deep: { hp: 12 } } },
    { t: 'What a guard has sold', d: '90 gold. The sealed door opens', g: 90, do: { m: '“He sells it every week,” says the merchant, “and every week he looks for it.”', deep: { key: 1 } } },
    { t: 'Something under the table', d: '120 gold. You choose one of three cards', g: 120, do: { m: 'The cloth is lifted for exactly three seconds.', pick: [0, 4, 4, 0.4] } }] },
  { n: 'The Lonely Chest', s: 'chest', x: 'A chest in the middle of an empty room. No dust on it, no guard next to it. The lid moves a little, as if somebody were breathing.', o: () => [
    { t: 'Open it', d: 'What could possibly happen', do: { p: [0.55, { m: 'It was really just a chest. You are almost disappointed.', deep: { bag: 110 } }, { m: 'It has teeth.', bad: 1, fight: 2, rare: 1, bonus: 60 }] } },
    withCard(SPELL, n => `Cast ${n} at it from the door`, 'An instant or sorcery of your deck', 'You have no such spell in your deck', n => ({ m: 'The chest squeals, spits out its gold and runs away on eight small legs.', deep: { bag: 90 }, xp: 10 }))] },
  { n: 'The Corridor of Arrows', s: 'statue', x: 'A hundred small holes in the walls, and on the floor a hundred plates. At the end stands a chest of iron. A skeleton lies halfway. It almost made it.', o: () => [
    { t: 'Study the plates first', d: `Wisdom helps. ${35 + 11 * perk('a_wis')} % that you find the pattern, otherwise you lose 5 life`, do: { p: [0.35 + 0.11 * perk('a_wis'), { m: 'Left, left, right, and never on a bird. You walk through as if you lived here.', deep: { bag: 120 }, xp: 20 }, { m: 'It was a bird.', bad: 1, deep: { hp: -5 } }] } },
    { t: 'Just run', d: 'You lose 7 life and reach the chest', do: { m: 'You reach the chest with four arrows more than before.', deep: { hp: -7, bag: 120 } } }] },
  { n: 'The Fallen Traveler', s: 'grave', x: 'Somebody leans against the wall, peacefully, with a bag on their knees. The dust on it is as thick as a finger. In the hand is a letter: “To whoever finds me.”', o: [
    { t: 'Read it and bury them', d: 'It takes a while. Experience, and somebody keeps an eye on you', do: { m: '“If you read this, please have a nicer day than I had.” You try.', xp: 25, bless: { n: 'A Nicer Day', x: 'You begin with 4 more life.', left: 2, do: { life: 4, if: 'dun' } } } },
    { t: 'Take the bag', d: 'Loot. The owner may still need it', do: { p: [0.6, { m: 'Nobody complains.', deep: { bag: 90 } }, { m: 'Somebody complains.', bad: 1, fight: 2, bonus: 70 }] } }] },
  { n: 'The Red Basin', s: 'pool', x: 'A basin made of black stone. It is empty, but its bottom is stained, and above it stands in many languages the same word: MORE.', o: [
    { t: 'Give it what it wants', d: 'You lose 8 life and choose a power for this run', do: { m: 'The basin drinks and hums with satisfaction.', deep: { hp: -8, boon: 1 } } },
    { t: 'Pour water into it', d: 'It will not like it, but it is funny. Experience', do: { m: 'The basin gurgles, deeply insulted. The word above it changes to: RUDE.', xp: 20 } }] },
  { n: 'The Folded Corridor', s: 'portal', x: 'The corridor ends in a mirror, and in the mirror it goes on. You see the back of the sealed door in it, from the inside.', o: [
    { t: 'Go through', d: 'The sealed door opens. Whoever waits below hears it: everyone in here begins with 2 more life', do: { m: 'It is cold for one step. Behind you the bolts slide back by themselves.', deep: { key: 1, foe: 2 } } },
    { t: 'Smash it', d: 'The shards are worth something', do: { m: 'In every shard you walk on for a while. Then all of them are empty.', deep: { bag: 60 } } }] },
  { n: 'The Other Expedition', s: 'tent', x: 'Three treasure hunters, one map and a lot of mistrust. “We were first,” says the smallest. “We will be last, too,” says the tallest. “Unless we do it together.”', o: [
    { t: 'Join forces', d: 'They take care of a guard. You give them half of your loot', do: { m: 'You hear a short argument around the corner, then somebody falls down. It is not one of them.', deep: { kill: 1, half: 1 } } },
    { t: 'Play for the map', d: 'Flip a card: whose costs more mana? Yours wins 100 loot, otherwise you lose 60 gold', g: 60, do: { high: [{ m: 'They pay in silence.', gold: 60, deep: { bag: 100 } }, { m: 'They are very polite about it.', bad: 1 }] } },
    { t: 'Show them the wrong way', d: 'Loot. They will remember your face', do: { m: 'They thank you warmly. You feel bad, but not very.', deep: { bag: 50 }, bless: { n: 'Remembered', x: 'You begin with 2 less life.', left: 1, do: { life: -2 } } } }] },
  { n: 'The Echo Hall', s: 'stage', x: 'Whatever you say here comes back later, and larger. You say hello. Far down in the deep something says hello.', o: () => [
    { t: `Call ${SV.deck.cmd}`, d: 'You lose 5 life. In your next duel your commander begins on the battlefield', do: { m: 'The name rolls through the halls and does not get quieter. Somebody answers.', deep: { hp: -5 }, bless: { n: 'The Name in the Deep', x: 'Your commander begins on the battlefield.', left: 1, do: { cmdout: 1 } } } },
    { t: 'Listen', d: 'You hear every step on this floor. The map is yours', do: { m: 'Three pairs of boots, one dripping pipe, and something that has no feet.', deep: { map: 1 }, xp: 10 } }] },
  { n: 'The Scale', s: 'altar', x: 'A scale with two empty bowls. Above it a verse: “What you give, you get. What you keep, keeps you.”', o: () => [
    { t: 'Lay your loot on it', d: 'It takes half of your loot, and you choose one of three good cards', no: () => (SV.dun?.bag || 0) < 80 && 'You need at least 80 loot', do: { m: 'The bowls tremble, then they are in balance. In the other one lies something flat.', deep: { half: 1 }, pick: [0, 2, 5, 0.6] } },
    { t: 'Lay yourself on it', d: 'All or nothing: your loot is doubled, or you lose 9 life', do: { p: [0.5, { m: 'You are heavier than you thought. The scale is impressed.', deep: { dbl: 1 } }, { m: 'Too light, says the scale. It is quite personal about it.', bad: 1, deep: { hp: -9 } }] } }] },
  { n: 'The Collapsed Shaft', s: 'crystal', x: 'Rubble up to the ceiling. Behind it there is a light, and somebody is knocking. Three times short, three times long.', o: () => [
    withCard(SPELL, n => `Clear the way with ${n}`, 'An instant or sorcery of your deck', 'You have no such spell in your deck', n => ({ m: 'Behind it nobody knocks. It was a crystal, growing to its own rhythm. It sells well.', deep: { bag: 100 }, xp: 15 })),
    { t: 'Dig', d: 'It takes half a day and 10 food', f: 10, w: 0.45, do: { m: 'Behind it nobody knocks. It was a crystal, growing to its own rhythm. It sells well.', deep: { bag: 100 } } }] },
];
const RUNES = [
  // three signs, and a hint that only leaves one order
  { n: 'Scratched into the Wall', s: 'desk', x: 'Somebody stood in front of the sign stone for a long time and left notes for the next one.', o: () => { const [a, b, c] = signs3().map(i => SIGN[i]); return [{ t: 'Read', d: 'It is about the sealed door', do: { m: `“${b[0].toUpperCase() + b.slice(1)} is neither first nor last. And ${a} comes before ${c}.” The rest is a very detailed curse.`, xp: 10, deep: { note: 1 } } }]; } },
  { n: 'The Sign Stone', rune: 1, s: 'hedron', x: 'Three signs glow on the stone: a sun, a moon and a hand. They want to be touched in the correct order.', o: () => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(q => { const ok = q.join() === signs3().join(); return { t: q.map(i => SIGN[i]).join(', '), d: SV.dun.note ? 'You know the hint' : 'You could also just guess', do: ok ? { m: 'The signs go out one after another. Far away a door opens.', xp: 15, deep: { key: 1 } } : { m: 'A shock runs through your arm. It was the wrong order. You lose 4 life.', bad: 1, deep: { hp: -4, again: 1 } } }; }) },
  { n: 'A Lever', lever: 1, s: 'machine', x: 'A lever, rusty, as long as your arm. A chain leads from it into the wall.', o: [
    { t: 'Pull with all your strength', d: 'It works. The rust bites, and you lose 2 life', do: { m: 'It screeches so loudly that the dust falls from the ceiling. Then it clicks.', deep: { hp: -2, lev: 1 } } },
    { t: 'Oil it first', d: '5 food. It works without a sound', f: 5, do: { m: 'Cooking fat helps against everything. It clicks, very softly.', deep: { lev: 1 } } }] }
];
// one room that exists in this world only
const OWNROOMS = {
  shandalar: [
    { n: 'The Unfinished Game', s: 'dice', x: 'Two suits of armor sit at a board and have been waiting for the next move for a hundred years. It is the turn of the left one. It has a problem.', o: [
      { t: 'Move for the left one', d: 'Six out of ten that it was a good move. Loot, otherwise the armor gets up', do: { p: [0.6, { m: 'The right suit of armor tips over, slowly, like somebody who is really thinking.', deep: { bag: 130 } }, { m: 'The left suit of armor looks at you for a long time. Then it gets up.', bad: 1, fight: 2, rare: 1 }] } },
      { t: 'Offer them a draw', d: 'They have waited long enough. Experience', do: { m: 'They shake hands. It takes a while, they are out of practice. Then they fall apart, contentedly.', xp: 35 } }] },
    { n: 'The Mana Spring', s: 'pool', x: 'Five colors swirl in one basin without mixing. The hair on your arms stands up.', o: [
      { t: 'Put your hand in', d: 'For 3 duels you begin with a Treasure', do: { m: 'Your hand comes out in a color that you have never seen before.', bless: { n: 'Colored Fingers', x: 'You begin with a Treasure.', left: 3, do: { tok: TK.treasure } } } },
      { t: 'Drink', d: 'You recover 12 life, or you lose 4', do: { p: [0.65, { m: 'It tastes of summer, storm and iron.', deep: { hp: 12 } }, { m: 'It tastes of the fifth color.', bad: 1, deep: { hp: -4 } }] } }] }],
  zendikar: [
    { n: 'The Roil Below', s: 'crystal', x: 'The floor rises like a chest and sinks again. Between the breaths a gap opens, and in it lies the ground of the next room.', o: [
      { t: 'Jump with the rhythm', d: 'Six out of ten that the sealed door lets you in. Otherwise you lose 5 life', do: { p: [0.6, { m: 'One, two, and through. The door behind you is suddenly in front of you, and open.', deep: { key: 1 } }, { m: 'It breathes in too early.', bad: 1, deep: { hp: -5 } }] } },
      { t: 'Wait for it to calm down', d: 'It takes a while. You recover 5 life', w: 0.15, do: { m: 'After a while the mountain snores.', deep: { hp: 5 } } }] },
    { n: 'The Sleeping Hedron', s: 'hedron', x: 'A hedron hangs in the shaft and turns. Whenever its front side points to you, you forget for a moment how heavy you are.', o: [
      { t: 'Copy its runes onto your cards', d: 'For 3 duels in here a 0/1 Plant begins at your side', do: { m: 'Something green pushes out between two cards and looks for the light.', bless: { n: 'Green Runes', x: 'A 0/1 Plant begins at your side.', left: 3, do: { tok: TK.plant, if: 'dun' } } } },
      { t: 'Turn it a little further', d: 'Everyone in here begins with 2 less life', do: { m: 'A deep tone runs through the walls. Somewhere armor falls to the floor.', deep: { foe: -2 } } }] }],
  ravnica: [
    { n: 'The Toll Gate', s: 'desk', x: 'An official sits behind a counter in the middle of the dungeon. “Permit for underground adventuring,” she says without looking up.', o: [
      { t: 'Fill in the form', d: '25 gold and some patience. Your permit counts for the sealed door as well', g: 25, w: 0.1, do: { m: '“Section four, please, in block letters.” An hour later you are an officially approved adventurer.', deep: { key: 1 }, xp: 10 } },
      { t: 'Ask for HER permit', d: 'Six out of ten that she has none', do: { p: [0.6, { m: 'She turns pale, pushes the cash box over to you and leaves by the back door.', deep: { bag: 110 } }, { m: 'She has eleven of them. The fine is considerable.', bad: 1, gold: -60 }] } }] },
    { n: 'The Rakdos Rehearsal', s: 'stage', x: 'A troupe rehearses for a show that is forbidden in all ten districts. “We need somebody for the scene with the knives,” the director says. “You have such a brave face.”', o: [
      { t: 'Stand in front of the board', d: 'You lose 4 life, and you choose a power for this run', do: { m: 'Eleven knives miss. The twelfth one is art.', deep: { hp: -4, boon: 1 } } },
      { t: 'Applaud', d: 'Actors live on it. Experience and loot', do: { m: 'They are so moved that somebody passes the hat around, for once in the other direction.', xp: 15, deep: { bag: 50 } } }] }],
  innistrad: [
    { n: 'The Talking Coffin', s: 'coffin', x: '“Is it night yet?” asks the coffin. “It is always night down here,” you say. A pause. “Oh dear,” says the coffin.', o: [
      { t: 'Help them out', d: 'An old vampire is polite and thirsty. You lose 4 life, and enemies in here begin with a card less', do: { m: '“Only a sip,” they say, and it is really only a sip. Afterwards they walk ahead of you, and it gets very quiet in the corridors.', deep: { hp: -4, boonNow: 'skull2' } } },
      { t: 'Sit down on the lid', d: 'You recover 6 life. You have earned a break', do: { m: '“Hello?” says the coffin. You eat your bread.', deep: { hp: 6 } } }] },
    { n: 'The Row of Candles', s: 'altar', x: 'One candle for every traveler who came down here. Most of them have gone out. One is new, and it burns very restlessly.', o: [
      { t: 'Shield your flame', d: 'For 3 duels in here you begin with 4 more life', do: { m: 'You put your hand around it until it stands still. You feel it in your chest.', bless: { n: 'A Quiet Flame', x: 'You begin with 4 more life.', left: 3, do: { life: 4, if: 'dun' } } } },
      { t: 'Light one of the others again', d: 'Somebody is grateful. Experience, and a Spirit for your next duel', do: { m: 'Far away somebody takes a breath, as if they had been under water for years.', xp: 20, bless: { n: 'A Relit Candle', x: 'A 1/1 flying Spirit begins at your side.', left: 1, do: { tok: TK.spirit } } } }] }],
  phyrexia: [
    { n: 'The Spare Parts', s: 'tank', x: 'Arms, eyes, lungs, all of them labeled, all of them better than yours. The tank door is ajar. “Take what you need,” says the wall in a friendly voice.', o: [
      { t: 'Take a lung', d: 'You recover 14 life and get 1 poison counter', do: { m: 'You breathe more deeply than ever before. It smells of oil.', oil: 1, deep: { hp: 14 } } },
      { t: 'Break the glass', d: 'Loot, and the wall is no longer friendly: everyone in here begins with 1 more life', do: { m: '“That was not necessary,” says the wall.', deep: { bag: 110, foe: 1 } } }] },
    { n: 'The Mirran Hideout', s: 'camp', x: 'Behind a loose plate there is a tiny room: a mattress, a drawing of five suns, a bottle of clean water. On the bottle stands: ONE SIP EACH.', o: [
      { t: 'Take one sip', d: 'It washes out 1 poison counter, and you recover 6 life', do: { m: 'You put the bottle back exactly where it stood.', oil: -1, deep: { hp: 6 } } },
      { t: 'Leave something for the next one', d: '10 food. A 2/2 Rebel begins at your side in your next 2 duels', f: 10, do: { m: 'As you turn around, somebody stands in the opening and has seen everything. “Then come along,” she says.', bless: { n: 'One Sip Each', x: 'A 2/2 Rebel begins at your side.', left: 2, do: { tok: TK.rebel } } } }] }]
};
// a power that only one room gives
RUNB.skull2 = { n: 'A Pale Companion', x: 'Enemies in here begin with a card less in hand.', do: { fright: 1 }, own: 1 };
// the decision in the middle of a legendary place, as an encounter
const turnRoom = L => ({ n: L.turn[0], s: 'altar', x: L.turn[1], turn: 1, o: () => L.turn[3].map(([t, d, m, e], i) => ({ t, d, do: { m, xp: 30, deep: { ...e, way: i + 1 } } })) });
const deepRooms = id => [...ROOMS, ...OWNROOMS[id], ...RUNES, ...Object.values(LEGENDS[id]).map(turnRoom)];
const DEEPAT = () => EV.length - deepRooms(ST.id).length;
// which rooms lie on this floor. No room comes twice on the same way down
function deepEvents(s, fl, P_, w) {
  const at = DEEPAT(), nR = ROOMS.length + OWNROOMS[ST.id].length, order = C.rng(C.hash(SV.seed + s.id + 'rooms')).mix([...Array(nR).keys()]), L = [], leg = legOf(s);
  if (P_.lock === 'levers') L.push(nR + 2, nR + 2);
  if (P_.lock === 'rune') L.push(nR, nR + 1);
  if (leg && fl === 2) L.push(nR + 3 + Object.values(LEGENDS[ST.id]).indexOf(leg));
  const some = leg ? 4 : 5;
  for (let i = 0; L.length < w.spots.length && i < some; i++) L.push(order[(fl * some + i) % nR]);
  return w.spots.slice(0, L.length).map((q, i) => ({ id: `u${s.id}.${fl}.${i}`, k: at + L[i], c: s.c, x: q.x, y: q.y }));
}

// ---------- the one that hunts you ----------
let trail = null;
function hunter(m, dt) {
  const N = WORLD.N, I = (x, y) => Math.floor(y) * N + Math.floor(x), h = I(me.x, me.y);
  if (!trail || trail.h !== h || trail.w !== W) {
    const D = new Map([[h, 0]]), Q = [h];
    for (const i of Q) for (const j of [i + 1, i - 1, i + N, i - N]) if (!D.has(j) && W.ter[j] < 6 && !(W.ter[j] >= 1 && W.ter[j] <= 3)) { D.set(j, D.get(i) + 1); Q.push(j); }
    trail = { h, w: W, D };
  }
  const i = I(m.x, m.y), v = trail.D.get(i);
  let tx = me.x, ty = me.y;
  if (v > 1) { const n = [i + 1, i - 1, i + N, i - N].find(j => trail.D.get(j) === v - 1); if (n != null) tx = (n % N) + 0.5, ty = Math.floor(n / N) + 0.6; }
  const l = Math.hypot(tx - m.x, ty - m.y) || 1, sp = (runHas('soft') ? 1.5 : 2.1) * dt;
  m.moving = 1; m.hunt = v < 14 ? 1 : 0; m.flip = tx < m.x;
  m.x += ((tx - m.x) / l) * Math.min(l, sp); m.y += ((ty - m.y) / l) * Math.min(l, sp);
}

// ---------- further down, or back into the light ----------
function dive(k) {
  const d = SV.dun;
  runTake(k);
  Object.assign(d, { fl: d.fl + 1, beat: [], chests: [], used: {}, fog: {}, key: 0, lev: 0, note: 0, down: (d.down || 0) + d.beat.filter(x => typeof x === 'number').length });
  if (runHas('stair')) hurt(runHas('stair'));
  openDun();
  SV.pos = [...W.start]; cam = { x: SV.pos[0], y: SV.pos[1] }; lastIn = 'exit'; grace = 1.5;
  reveal(); SND.fx('door'); curtain(); save();
  open({ k: 'floor' });
}
const deepWord = () => { const d = SV.dun, L = legNow(), p = planNow(); return `<p>${L ? L.fl[d.fl] : ''}</p>${p.omen ? `<p class="note"><b>${OMENS[p.omen].n}.</b> ${OMENS[p.omen].x}</p>` : ''}<p>${LOCKS[p.lock]}</p>`; };
const bagLine = () => (SV.dun?.bag ? `<p>Your loot so far: ${coin(SV.dun.bag)} gold. It is yours as soon as you are outside. If you lose a duel, it stays down here.</p>` : '');
const boonLine = () => (SV.dun?.boons?.length ? `<p class="dim">For this run: ${SV.dun.boons.map(b => RUNB[b].n).join(', ')}.</p>` : '');
// loot is paid at the exit
function payLoot() {
  const d = SV.dun, g = Math.round((d.bag || 0) * (d.beat.includes('boss') ? 1.5 : 1));
  if (!g) return;
  SV.gold += g; d.bag = 0;
  toast(`${g} gold of loot are now really yours.`, 'good'); SND.fx('coin');
}
function legWon(res, d, r) {
  const L = legNow();
  if (!L) return;
  const u = SV.dun, w = u.way || 1;
  gain(L.foe.cmd);
  if (!has(L.it)) getItem(L.it);
  res.pick = C.loot(r, { ci: ci(), n: 3, rar: [0, 0, 3, 3], not: SV.coll });
  shard(2);
  (SV.legs ??= {})[siteOf(u.s).c] = w;
  res.note = `${L.end[w - 1]} You find ${ITEMS[L.it].n}: ${ITEMS[L.it].x} ${L.foe.cmd} joins your collection.`;
  chron(`${esc(siteOf(u.s).name)}: ${L.end[w - 1]}`);
}
