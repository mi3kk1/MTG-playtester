// Encounters that ask for something. Nobody walks past them unchanged (must: there is no "Walk on"), and some of them remember you.
// The same form as in boons.js, and also: do.vial, do.stone (choose one of n), do.stones, do.inks (runes on random cards), do.hexpick and do.hexcard (a strong card with a curse),
// do.hex (a curse on a card of yours), do.unhex, do.cards (n uncommon ones), do.mem (a word that later encounters ask for). Costs: v a phial, r a rune stone.
// if: { mem, days, not, wins, lords } when it can appear. fire: who sits down at your fire, night after night
const YARNS = {
  shandalar: {
    ev: [
      { n: 'The Bogbrew Witch', s: 'camp', x: 'A cauldron, green steam, and next to it a newt that looks as if it knew how this ends. “Everything in here was alive this morning,” says the witch proudly. “Do you want a taste, or do you want to help?”', o: [
        { t: 'Taste it', d: 'Six out of ten become stronger. The others become green', do: { p: [0.6, { m: 'It tastes of thunder. For 4 duels you begin with 8 more life.', bless: { n: 'Bogbrew', x: '+8 life.', left: 4, do: { life: 8 } }, vial: 1 }, { m: 'You are green for three days. She writes that down and gives you a phial for your trouble.', bad: 1, food: -15, vial: 1 }] } },
        { t: 'Throw something in', d: 'Your three cheapest spare cards for two phials', s: 3, do: { m: 'The cauldron burps. She fills two bottles and hums.', vial: 2 } },
        { t: 'Save the newt', d: 'She will not forgive you. It will', do: { fight: 'necro', bonus: 60, mem: 'newt', xp: 10 } }] },
      { n: 'The Newt Says Thank You', s: 'pool', if: { mem: 'newt', days: 2 }, x: 'Something small and wet sits on your boot. It has brought a friend, and the friend has brought a chest that is much too large for both of them.', o: [
        { t: 'Open the chest', d: 'It is meant for you', do: { m: 'They have saved it from a cauldron, too.', pick: [0, 0, 5, 1] } },
        { t: 'Take the newt along', d: 'You find a rune stone in its nest, and you get a phial that it does not like', do: { m: 'It sleeps in your hood from now on.', stone: 3, vial: 1 } }] },
      { n: 'The Ring of Three Wishes', s: 'altar', must: 1, x: 'A ring with three small stones lies on a cushion of moss. Two people have already worn it, says the inscription. It does not say what became of them. As soon as you touch it, it sits on your finger.', o: [
        { t: 'The first wish: gold', d: '150 gold. The first wish is always free', do: { m: 'A stone goes out. Your pockets are full.', gold: 150, next: { x: 'Two stones are left, and the ring has become warmer.', o: [
          { t: 'The second wish: knowledge', d: '60 experience. You also lose 25 food', do: { m: 'You suddenly know what the people who wore it before you wished for third.', xp: 60, food: -25, next: { x: 'One stone is left, and it is looking at you.', o: [
            { t: 'The third wish: power', d: 'You choose one of three cards, rare or mythic. It carries a curse', do: { m: 'The last stone goes out. The ring falls off and rolls away, back to its moss.', hexpick: [0, 0, 3, 3] } },
            { t: 'Wish the ring away', d: 'Nobody has thought of that before. It breaks the curse on one of your cards or leaves a heart shard', do: { m: 'The ring sighs. It sounds relieved.', unhex: 1 } }] } } },
          { t: 'Pull it off', d: 'It does not want to. It costs you 20 food and an evening', w: 0.1, do: { m: 'Soap, patience and bad words.', food: -20 } }] } } },
        { t: 'The first wish: that it lets you go', d: 'It takes offence, and 30 gold', do: { m: 'It jumps off your finger and rolls into the bushes.', gold: -30 } }] },
      { n: 'A Whisper in the Catacombs', s: 'cave', must: 1, x: 'The stairs belong to the Onakke, the ogres who died out long before the first town. On a skull as large as a cart hangs a veil of golden chains. It moves, although there is no wind. “We see you, little vessel,” it whispers.', o: [
        { t: 'Lift the veil', d: 'You choose one of three cards, rare or mythic, and it is cursed. The veil remembers your face', do: { m: 'For a moment you have the voices of a whole people in your head. They like it there.', mem: 'veil', hexpick: [0, 0, 2, 2] } },
        { t: 'Read the walls instead', d: 'A rune stone, but a word sticks to one of your cards. It is cursed', do: { m: 'You should not have read the last line aloud.', stone: 3, hex: 1 } },
        { t: 'Run', d: 'You drop things. 15 food and 30 gold', do: { m: 'The laughter follows you up to the last step.', food: -15, gold: -30, xp: 15 } }] },
      { n: 'The Veil-Cursed Hunter', s: 'tent', if: { mem: 'veil', days: 2 }, must: 1, x: 'He is as broad as a door, black veins run across his arms, and he has smelled you for days. “You have touched it, too,” he growls. “I hear it on you. It has made a beast out of me. Hold still, and it will be quick.”', o: [
        { t: 'Hold your ground', d: 'He begins with 5 more life. You win a rare card and 120 gold more', do: { fight: 'packleader', life0: 5, rare: 1, bonus: 120 } },
        { t: 'Show him how you bear it', d: 'You carry a curse yourself, and you still talk like a human being', need: { hex: 1 }, do: { m: 'He breathes out for a very long time. “Then there is a way,” he says, and shows you his. The curse breaks.', unhex: 1, xp: 40, bless: { n: 'The Hunter’s Respect', x: 'A 2/2 Wolf begins at your side.', left: 5, do: { tok: TK.wolf } } } },
        { t: 'Throw him something to hunt', d: '30 food', f: 30, do: { m: 'He looks at the meat, then at you, then at the meat.', xp: 15 } }] },
      { n: 'The Sliver Hive', s: 'nest', x: 'They all turn their heads at the same time. What one of them knows, all of them know, and right now all of them know that you are standing in the entrance.', o: [
        { t: 'Move like one of them', d: 'A deck in which at least 12 creatures share one type understands it', need: { kin: 12 }, do: { m: 'For one breath you are part of it. You will never be able to explain that to anyone.', stone: 3, xp: 30 } },
        { t: 'Steal from the edge', d: 'Half of all thieves only wake one of them. That is to say: all of them', do: { p: [0.5, { m: 'You leave backwards, with a card between your teeth.', card: [0, 0, 5, 1] }, { m: 'One of them opens an eye.', bad: 1, fight: 2, bonus: 70, life0: 4 }] } },
        { t: 'Watch from the hill', d: 'It takes a few hours', w: 0.12, do: { m: 'You learn how to share a thought. For 4 duels each fight begins with a companion.', bless: { n: 'One Thought', x: 'A 1/1 Soldier begins at your side.', left: 4, do: { tok: TK.soldier } }, xp: 15 } }] },
      { n: 'The Scales of Thune', s: 'statue', must: 1, x: 'The road runs through a gate of white marble, and in the gate hang two scales. A priestess of Thune smiles at you. “Everyone puts something in. It doesn’t have to be much. It only has to hurt a little.”', o: [
        { t: 'Put in gold', d: '80 gold. For 5 duels you begin with 7 more life', g: 80, do: { m: 'The scales rise. You have been weighed and found generous.', bless: { n: 'Weighed by Thune', x: '+7 life.', left: 5, do: { life: 7 } } } },
        { t: 'Put in a card', d: 'Your two cheapest spare cards. You get a phial of water from the font', s: 2, do: { m: 'They burn without smoke.', vial: 1, xp: 15 } },
        { t: 'Put in blood', d: 'You begin all duels with 1 less life from now on. You choose one of three rune stones, and a second one falls into your hand', do: { m: 'A single drop. The scale hits the floor with a bang, as if you had thrown in a horse.', life: -1, stones: 1, stone: 3 } },
        { t: 'Kick the scales over', d: 'An angel has seen it', do: { fight: 'cleric', bonus: 100, rep: -1 } }] },
      { n: 'The Polymorphist’s Party', s: 'stage', x: 'Jalira gives parties at which nobody goes home the way they came. The buffet looks at you. Two of the chairs were guests an hour ago.', o: [
        { t: 'Let her change your cards', d: 'Your four cheapest spare cards become three uncommon ones', s: 4, do: { m: 'A snap of her fingers, a smell of wet feathers.', cards: 3 } },
        { t: 'Let her change you', d: 'A random rune on two random cards. For 3 duels enemies begin with 4 more life, because you are a flamingo', do: { m: 'You see the world from a new angle. On one leg.', inks: 2, bless: { n: 'You Are a Flamingo', x: 'Enemies begin with 4 more life.', left: 3, do: { foe: -4 } } } },
        { t: 'Eat from the buffet', d: 'It was probably somebody', do: { p: [0.6, { m: 'Delicious! 30 food, and somebody whispers a recipe to you.', food: 30, vial: 1 }, { m: 'The salad was a baron.', bad: 1, fight: 'apprentice', bonus: 50 }] } }] },
      { n: 'The Rocket', s: 'machine', x: 'Three goblins from Valkas stand around a barrel with wings. “We fly to the moon,” explains the smallest one. “We only need forty gold more. And a match. And somebody who counts backwards, because none of us can.”', o: [
        { t: 'Invest 40 gold', d: 'They promise you a share of the moon', g: 40, do: { m: '“You will hear from us!” That is certainly true.', mem: 'rocket', xp: 5 } },
        { t: 'Count backwards', d: 'From five. You should have stood further away', do: { p: [0.5, { m: 'BOOM. When the smoke clears, you are somewhere else, and richer by a wing.', jump: 1, gold: 70 }, { m: 'BOOM. Your eyebrows will grow back.', bad: 1, food: -10, gold: -20 }] } },
        { t: 'Take the powder away from them', d: 'They cry. You keep a phial of Liquid Fire', do: { m: 'You have done the right thing. It feels terrible.', brew: 'fire', rep: -1 } }] },
      { n: 'News from the Moon', s: 'crystal', if: { mem: 'rocket', days: 3 }, x: 'There is a crater on the road, and in the crater three goblins are dancing. They are completely black and completely happy. “We were there!” they yell. “It’s made of silver! We brought you your part!”', o: [
        { t: 'Take your share', d: '220 gold in moon silver', do: { m: 'It glows a little in your purse.', gold: 220 } },
        { t: 'Invest again', d: 'It worked once. You get a mighty card from the moon, if they come back down', do: { p: [0.7, { m: 'They come down again after a minute. In between you hear a lot of cheering.', pick: [0, 0, 3, 2] }, { m: 'They have hit something. It is coming down now, and it is angry.', bad: 1, fight: 'dragon', bonus: 150, rare: 1 }] } },
        { t: 'Ask for a silver splinter', d: 'You choose one of three rune stones', do: { m: '“That’s only a stone,” says the smallest one with pity.', stone: 3, gold: 60 } }] }
    ],
    fire: { who: 'An old man with a broken staff', night: ['The wood is dry, the wind is quiet. Far away the lights of a tower go out, one by one.', 'Somewhere an owl asks the same question again and again.', 'You count the stars that the seals have left over.'], tales: [
      { x: 'He sits down without asking and warms his hands. They are full of old scars. “Five seals,” he says. “You break them, everybody cheers. Do you know who made them?”', o: [
        { t: '“You did.”', d: 'He looks at you for a long time', do: { m: '“Smart,” he says. “That is not always good.” He leaves you a phial.', mem: 'g1', vial: 1, xp: 15 } },
        { t: '“No. Have some soup.”', d: '10 food', f: 10, do: { m: 'He eats three bowls, and then he draws you a map.', reveal: 3, xp: 15 } }] },
      { x: 'He is back. “We were five friends,” he says into the fire. “Each of us took one seal and swore to guard it. Swords rust. Oaths do, too.” He means the lords.', o: [
        { t: 'Ask about their weakness', d: 'For 2 duels against lords and leaders, enemies begin with 8 less life', do: { m: '“They still sleep badly,” he says. “All five of them.”', bless: { n: 'They Sleep Badly', x: 'Lords and leaders begin with 8 less life.', left: 2, do: { foe: 8, if: 'boss' } } } },
        { t: 'Ask about the staff', d: 'He puts the splinters into your hand', do: { m: 'In the grain of the wood you find a rune.', stones: 1, mem: 'g2' } }] },
      { x: '“If you defeat the last one,” he says tonight, “he will offer you his chair. He offered it to me.” The fire crackles. “I said no. I only never told anyone how long I thought about it.”', o: [
        { t: '“What did he offer you?”', d: 'He takes a card out of his sleeve. It is beautiful, and it is cursed', do: { m: '“That was the advance payment.”', hexcard: [0, 0, 1, 2] } },
        { t: '“Then I will say no, too.”', d: 'He nods, and something falls off his shoulders', do: { m: 'He laughs for the first time. It sounds like a door that has been stuck for years.', life: 1, xp: 30 } }] },
      { x: 'Tonight he does not sit down. “I am going to where the road ends,” he says. “Somebody has to hold the door open for you.” He leans what is left of his staff against your pack.', o: [
        { t: 'Take the staff', d: 'You choose one of three rune stones, and for 6 duels you begin with 6 more life', do: { m: 'In the morning there are no footprints in the ash.', stone: 3, bless: { n: 'The Broken Staff', x: '+6 life.', left: 6, do: { life: 6 } } } },
        { t: 'Ask for his name', d: 'You said that he had made the seals', need: { mem: 'g1' }, do: { m: 'He tells you. You know it from the oldest song on this plane, and you have always sung it wrong.', pick: [0, 0, 2, 2], xp: 40 } }] }] }
  },
  zendikar: {
    ev: [
      { n: 'The Khalni Seed', s: 'bloom', x: 'In a crack in the rock lies a seed as large as a fist, and it is beating. Every explorer has heard of the Khalni Heart. Most of them are still looking for it.', o: [
        { t: 'Plant it and give it water', d: '20 food. It needs a few days, and somebody who believes in it', f: 20, do: { m: 'You press the earth down with both hands. It presses back.', mem: 'seed', xp: 15 } },
        { t: 'Crack it open', d: 'Pure mana. A rune stone, but the land will remember it', do: { m: 'It stops beating. Something very large turns over in its sleep.', stone: 3, rep: -2 } },
        { t: 'Press it into a bottle', d: 'Two phials', do: { m: 'It is thick, green and offended.', vial: 2 } }] },
      { n: 'The Khalni Heart', s: 'bloom', if: { mem: 'seed', days: 3 }, x: 'Where you planted the seed, a tree stands that needs no ground. Its roots hold a hill in the air, and its flowers open when you come closer.', o: [
        { t: 'Lie down below it', d: 'A heart shard, and for 5 duels you begin with an additional land', do: { m: 'You sleep until noon. When you wake up, you have moss in your hair.', life: 1, bless: { n: 'The Khalni Heart', x: 'You begin with an additional basic land from your library.', left: 5, do: { land: 1 } } } },
        { t: 'Pick what grows on it', d: 'You choose one of three cards, rare or mythic', do: { m: 'It gives way at once, as if it had waited for you.', pick: [0, 0, 3, 2] } },
        { t: 'Carve your name into it', d: 'It carves back: a rune on two random cards', do: { m: 'The bark writes faster than you do.', inks: 2, xp: 20 } }] },
      { n: 'The Hedron Grinder', s: 'hedron', x: 'Zada pulls a grindstone behind her that is larger than she is. It throws blue sparks. “A sharp stone is a wise stone,” says the goblin. “Give me something to grind. Or give me something to eat. Or go out of my light.”', o: [
        { t: 'Have a hedron splinter ground', d: '70 gold. You choose one of three rune stones', g: 70, do: { m: 'She blows the dust off and kisses the edge. Now she is bleeding, and she is beaming.', stone: 3 } },
        { t: 'Turn the stone for her', d: 'A few hours. She pays with practice', w: 0.15, do: { m: 'Your arms are made of soup, but you have understood something about angles.', xp: 45 } },
        { t: 'Lick the dust', d: 'She does it, too', do: { p: [0.5, { m: 'For one moment you see all hedrons at once, and where they point.', reveal: 6, xp: 20 }, { m: 'For one moment something sees YOU.', bad: 1, fight: 'army', bonus: 60 }] } }] },
      { n: 'The Corridor at Agadeem', s: 'skyclave', must: 1, x: 'The door falls shut behind you. In front of you the crypt has three exits, and next to each of them lies somebody who has tried it. The Kor have a saying: there are no traps without treasure. They have never said it the other way round.', o: [
        { t: 'The passage of blades', d: 'You get through with less skin. For 3 duels you begin with 5 less life, but on the way lie 160 gold', do: { m: 'You count your fingers. Ten. You count again.', gold: 160, bless: { n: 'Blade Wounds', x: '-5 life.', left: 3, do: { life: -5 } } } },
        { t: 'The passage of whispers', d: 'Something settles on one of your cards. It is cursed. You also find a rare card', do: { m: 'You do not turn around. You really do not turn around.', hex: 1, card: [0, 0, 1, 0.1] } },
        { t: 'The passage of water', d: 'You lose half of your food and find a phial that somebody before you no longer needed', do: { m: 'You hold your breath for longer than you thought you could.', food: -25, vial: 1, xp: 20 } },
        { t: 'Look for the fourth exit', d: 'Your deck has a Rogue, a Scout or a Kor who knows such places', need: { any: 'Rogue Scout Kor Ally', n: 3 }, do: { m: 'Behind the third skeleton, naturally. It leads past the treasury.', gold: 120, pick: [0, 2, 4, 0.5] } }] },
      { n: 'The Man Who Talks to the Roil', s: 'giant', x: 'Noyan Dar stands up to his chest in a lake that is walking uphill. “It listens!” he shouts. “You only have to ask for something that it wants anyway!”', o: [
        { t: 'Ask for a bottle of it', d: 'A phial of Bottled Roil, and one more', do: { m: 'The lake sneezes into your bottle.', brew: 'roil', vial: 1 } },
        { t: 'Ask it to carry you', d: 'It is already on its way', do: { m: 'You ride on a wave through a forest. The forest is not amused.', jump: 1, reveal: 3, xp: 20 } },
        { t: 'Ask it to rise against the brood', d: 'Your deck has at least 38 lands. It takes that as a compliment', need: { lands: 38 }, do: { m: 'The lake stands up. All of it.', rep: 3, xp: 40, bless: { n: 'The Lake Comes Along', x: 'Eldrazi of the brood begin with 12 less life.', left: 4, do: { foe: 12, if: 'army' } } } }] },
      { n: 'The Blade of the Bloodchief', s: 'throne', must: 1, x: 'The sword stands in the chest of a dead vampire and drinks. It has been drinking for three days. When it notices you, it stops, and that is worse.', o: [
        { t: 'Pull it out', d: 'You choose one of three cards, rare or mythic. The thirst comes along: it is cursed', do: { m: 'It is very light. It pulls a little to the left, to where your heart is.', hexpick: [0, 0, 2, 2] } },
        { t: 'Let it drink from you', d: 'You begin all duels with 1 less life from now on. You get two rune stones', do: { m: 'It is polite and stops when you are dizzy.', life: -1, stones: 2 } },
        { t: 'Bury both of them', d: 'It takes until evening. The family will thank you, or bite you', w: 0.2, do: { p: [0.65, { m: 'A lady with red eyes watches from the edge of the forest. She leaves a purse on the grave.', gold: 130, rep: 1 }, { m: '“That was my uncle,” says a voice behind you. “And my dinner.”', bad: 1, fight: 'bloodchief', bonus: 90 }] } }] },
      { n: 'The Boy Who Collects Colors', s: 'chalk', must: 1, x: 'In the middle of the white dust sits a boy and paints the ground with crushed flowers. Blue, yellow, green, as far as the pot reaches. “It was like this here,” he says. “I still know where everything goes.” The brood can already be heard.', o: [
        { t: 'Carry him away', d: 'He screams, and you lose half a day', w: 0.3, do: { m: 'He does not speak to you until the first green tree. Then he does not stop.', mem: 'boy', rep: 2, xp: 20 } },
        { t: 'Stay until he is finished', d: 'Two of the brood come before that', do: { fight: ['scion', 'drowner'], bonus: 100, mem: 'boy', rare: 1 } },
        { t: 'Take the paint pot and go', d: 'It is pure mana. You find a rune stone at the bottom. You will think of him', do: { m: 'You do not turn around. It would not help anyway.', stones: 1, hex: 1 } }] },
      { n: 'A Wall Full of Colors', s: 'house', if: { mem: 'boy', days: 3 }, x: 'You know that blue. Somebody has painted a whole house with it, and a crooked figure with a hood and a scarf is standing on the wall, twice as large as you are. In front of it people are putting down things.', o: [
        { t: 'Thank the painter', d: 'He has kept something for you', do: { m: '“I have painted your cards,” says the boy. Two of them now shine when nobody is looking.', inks: 2, life: 1 } },
        { t: 'Take what people have left for you', d: 'They insist on it', do: { m: 'Bread, coins and a letter that makes you swallow.', food: 30, gold: 120, xp: 30 } }] },
      { n: 'The Faces of Jwar Isle', s: 'statue', x: 'Nobody has carved them. They stand in the surf, as high as towers, and look at the sea. The guides say you may ask one question and must give an answer in return.', o: [
        { t: 'Ask what sleeps down there', d: 'You learn a lot. One of your cards learns something, too, and is cursed', do: { m: 'The answer has no words. It has too many arms.', hex: 1, xp: 70 } },
        { t: 'Ask for the way', d: 'You have to tell them where you come from', do: { m: 'They did not know that place. Now they do. You are not sure whether that was good.', reveal: 6, xp: 25 } },
        { t: 'Tell them a riddle', d: 'Six out of ten times they have never heard it', do: { p: [0.6, { m: 'A stone brow furrows. Something falls out of the wrinkle.', stone: 3 }, { m: 'They know it. They were there.', bad: 1, xp: 10 }] } }] },
      start_('The Pilgrimage of Ayli', 'An old Kor walks on her knees up the mountain, and with every step she gives something away.', 'altar', [
        ['“Come with me,” she says. “What you are afraid to lose is what is holding you.”', 0.85, { m: 'You throw your knife into the ravine. Immediately afterwards you find a purse.', gold: 60 }, { m: 'You throw your lunch into the ravine. That was it.', bad: 1, food: -15 }, 'Walk with her'],
        ['Halfway up. She has given away her coat, her name and one shoe. It has started to snow.', 0.7, { m: 'You give the scarf of a stranger to a stranger. It feels easy. A phial stands in the snow.', vial: 1, xp: 20 }, { m: 'You give away too much and have to sit down for a while.', bad: 1, gold: -60, xp: 20 }, 'Go on'],
        ['The summit. There is nothing here. “Exactly,” says Ayli.', 0.6, { m: 'You close your eyes. When you open them, she is gone, and you are holding something.', life: 1, stone: 3 }, { m: 'You close your eyes. When you open them, your boots are gone.', bad: 1, food: -10, xp: 25 }, 'Close your eyes']], '')
    ],
    fire: { who: 'The priest with the three idols', night: ['The ground breathes in its sleep. You have got used to it, and that frightens you a little.', 'A hedron passes over the camp without a sound, and the stars go out behind it and on again.', 'You have tied your pack to a tree. The tree has moved, but only a little.'], tales: [
      { x: 'It is the merfolk who wanted to give away his gods. He puts the three idols in a row by the fire. “They have started to turn around,” he says. “At night. I wanted somebody else to see it.”', o: [
        { t: 'Keep watch with him', d: 'You get 25 experience and no sleep', do: { m: 'Shortly before dawn the middle one moves. You both pretend that you have not seen it.', xp: 25, mem: 'g1' } },
        { t: 'Throw one into the fire', d: 'He holds his breath', do: { m: 'It doesn’t burn. It pops, and something like resin runs out. You fill it into a phial.', vial: 1 } }] },
      { x: '“Ula was the god of the sea,” he says. “Ulamog. Do you hear it? Emeria. Emrakul. We have been calling them by their names for a thousand years, and we called it praying.”', o: [
        { t: 'Ask about the third name', d: 'Cosi, the trickster', do: { m: '“Kozilek,” he whispers. The fire turns blue for a moment. For 3 duels the brood begins with 10 less life. It has heard that you know.', bless: { n: 'You Know Their Names', x: 'Eldrazi of the brood begin with 10 less life.', left: 3, do: { foe: 10, if: 'army' } } } },
        { t: 'Tell him that he couldn’t know', d: 'He has needed to hear that', do: { m: 'He cries a little. Then he gives you what he would otherwise have sacrificed.', gold: 70, food: 15, xp: 10 } }] },
      { x: 'There are only two idols left. “I gave Emeria to a child,” he says. “She plays with her. She has given her a blanket.” He laughs, and he can’t stop, and then he is quiet.', o: [
        { t: 'Ask for Ula', d: 'You choose one of three cards, rare or mythic. Of course it is cursed', do: { m: 'It is heavier than it was. It smells of salt.', hexpick: [0, 0, 2, 3] } },
        { t: 'Carve something new out of it', d: 'You sit there until morning, the two of you, with two knives', do: { m: 'It becomes a fish. A completely ordinary fish. You keep the splinters.', stones: 1, life: 1 } }] },
      { x: 'He has come without idols. He carries a spear, and it does not suit him at all. “I am going to Sea Gate,” he says. “I have prayed for long enough. Now I want to hit something.”', o: [
        { t: 'Teach him how to hold it', d: 'He comes along for a while: for 7 duels a Kor Warrior and a Soldier begin at your side', do: { m: '“The other end,” you say. He turns the spear around.', bless: { n: 'The Priest and His Friend', x: 'A Kor Warrior and a 1/1 Soldier begin at your side.', left: 7, do: [{ tok: TK.warrior }, { tok: TK.soldier }] } } },
        { t: 'Ask what he saw that night', d: 'You kept watch with him', need: { mem: 'g1' }, do: { m: '“It smiled,” he says. “At you.” Then he gives you the blanket of the child. Something is wrapped in it.', pick: [0, 0, 2, 2], stone: 0, xp: 30 } }] }] }
  },
  ravnica: {
    ev: [
      { n: 'Volunteers Wanted', s: 'tank', x: 'The Izzet have set up a long table with twelve small glasses. Eleven of them are smoking. “We are testing which one is the lemonade,” says a woman without eyebrows. “For science! And there is a small compensation.”', o: [
        { t: 'Drink one', d: 'Seven out of ten times it is something useful. You get a phial either way', do: { p: [0.7, { m: 'It was NOT the lemonade. For 4 duels a 3/1 Elemental begins at your side. It comes out of your ears.', vial: 1, bless: { n: 'Not the Lemonade', x: 'A 3/1 Elemental begins at your side.', left: 4, do: { tok: TK.elemental } } }, { m: 'It was the lemonade. It had gone bad.', bad: 1, vial: 1, food: -12 }] } },
        { t: 'Mix two of them', d: 'The woman takes three steps back and starts to write', do: { p: [0.5, { m: 'It turns gold, sings a scale and becomes solid. That is a rune stone. Nobody knows why.', stone: 3 }, { m: 'The table is gone. You pay for the table.', bad: 1, gold: -70, xp: 20 }] } },
        { t: 'Buy the rest', d: '60 gold for two phials', g: 60, do: { m: '“You sign here that you are not a competitor.”', vial: 2 } }] },
      { n: 'The Cipher', s: 'desk', must: 1, x: 'You wake up on a bench. Your left sleeve is rolled up, and on the arm is something written in a hand that you know: “Don’t ask what you have given them for it. It was worth it.” A Dimir needle lies next to you.', o: [
        { t: 'Accept it', d: 'Three random cards of your deck now carry a rune. 60 gold are missing, too', do: { m: 'Some of your cards have writing on them that you can only read when you don’t look.', inks: 3, gold: -60 } },
        { t: 'Rub it off', d: 'It hurts, and it takes the memory with it. You get something for the pain', do: { m: 'The ink runs together to one single letter. It drops into your hand, and it is hard.', stones: 1, food: -15 } },
        { t: 'Find the one who wrote it', d: 'They are sitting on the next bench', do: { fight: 'dimir', rare: 1, bonus: 80 } }] },
      { n: 'The Ghost Without a Name', s: 'grave', x: 'It stands in the middle of the promenade and everybody walks through it. “Excuse me,” it says to each of them. It says it to you as well, and you stop. “Oh! Do you know who I was? The Orzhov say they have lost the file.”', o: [
        { t: 'Go to the archive for it', d: '45 gold in fees. The search will take a few days', g: 45, do: { m: '“Wait here,” you say. “I have been doing that for sixty years,” says the ghost.', mem: 'ghost', xp: 10 } },
        { t: 'Give it a new name', d: 'It takes what you give it', do: { m: 'It tries it out a few times. It fits. For 5 duels a 1/1 flying Spirit begins at your side.', bless: { n: 'A Ghost with a New Name', x: 'A 1/1 flying Spirit begins at your side.', left: 5, do: { tok: TK.spirit } } } },
        { t: 'Sell the address to the Orzhov', d: '130 gold. They have not lost the file at all', do: { m: 'They are very polite. One of your cards is cursed from now on. It says “Excuse me” at night.', gold: 130, hex: 1 } }] },
      { n: 'File 88-4-Ghost', s: 'desk', if: { mem: 'ghost', days: 2 }, x: 'The archivist puts a thin folder on the desk. “Found! He was a cardmaker, on Tin Street. Died of a misprint. The estate was never collected.” The ghost reads over your shoulder and is very quiet.', o: [
        { t: 'Let him make one last card', d: 'You choose one of three cards, rare or mythic', do: { m: 'The printing press runs all night, although nobody is standing next to it. In the morning it is quiet, and he is gone.', pick: [0, 0, 2, 2], xp: 25 } },
        { t: 'Collect the estate together', d: '150 gold, three phials that he had hidden from his wife, and a thank-you', do: { m: '“She knew,” he says and smiles. “She always knew.”', gold: 150, vial: 3 } }] },
      start_('The Implicit Maze', 'Lines of light run over the pavement, through all ten districts, and close behind whoever follows them.', 'portal', [
        ['The first gate belongs to the Azorius. It asks you to be on time, although you had no appointment.', 0.85, { m: 'You apologize for the delay. The gate accepts it. 50 gold are lying in the lost property.', gold: 50 }, { m: 'You are late. You are sent back to the beginning and pay a fee.', bad: 1, gold: -40 }, 'Follow the line'],
        ['Now the line runs through a Gruul camp, a Simic pool and somebody’s bedroom.', 0.7, { m: 'You nod in a friendly way everywhere. In the bedroom you are handed a phial and asked to be quiet.', vial: 1, xp: 25 }, { m: 'The Gruul have moved the line. They think it is very funny.', bad: 1, fight: 'gruul', bonus: 70 }, 'Go on'],
        ['The last gate. Behind it lies the center of the maze, and a voice says: “State your guild.”', 0.6, { m: '“None,” you say. “Finally,” says the voice.', stone: 3, pick: [0, 0, 5, 1] }, { m: 'You think about it for too long. The lines go out, and you are standing in a fountain.', bad: 1, food: -20, xp: 25 }, 'Answer']], ''),
      { n: 'The Confessional', s: 'altar', x: 'Black velvet, a grid of gold, and behind it a voice that smells of incense and interest. “The Church takes everything off your shoulders, my child. We have a price list.”', o: [
        { t: 'Have a curse taken off you', d: '50 gold. The Church keeps the curse and lends it to others', g: 50, need: { hex: 1 }, do: { m: 'A stamp comes down. Somewhere in the city a stranger sneezes.', unhex: 1 } },
        { t: 'Confess something small', d: 'For 4 duels you begin with 6 more life', g: 30, do: { m: '“Is that all?” asks the voice, disappointed.', bless: { n: 'A Light Conscience', x: '+6 life.', left: 4, do: { life: 6 } } } },
        { t: 'Take on the sins of somebody else', d: 'The Church pays 180 gold for it. One of your cards is cursed', do: { m: 'You sign for a gentleman who doesn’t want to be named. He has been busy.', gold: 180, hex: 1 } }] },
      { n: 'The Precognitive Arrest', s: 'stage', must: 1, x: 'Three Azorius officers step into your way. “You are under arrest for a robbery,” says the one with the glowing eyes. “It takes place the day after tomorrow. We would like to thank you in advance for your cooperation.”', o: [
        { t: 'Pay the fine in advance', d: '70 gold, and you have one robbery free', g: 70, do: { m: 'You get a receipt. “Theft, one, paid.” You keep it.', mem: 'crime' } },
        { t: 'Spend a night in the cell', d: 'It costs you a day. Your cellmate knows a lot', w: 'dawn', do: { m: 'He scratches a sign into the wall for you, and you scratch it off again and take it along.', stones: 1, mem: 'crime' } },
        { t: 'Prove that you can’t be predicted', d: 'You do something that nobody expects. Yourself included', do: { p: [0.5, { m: 'You sing. All three verses. The precog gets a headache and lets you go, with a bonus for the witness.', gold: 90, xp: 20 }, { m: '“Singing, three verses,” she had said two seconds before.', bad: 1, fight: 'azorius', law: 'Ghostly Prison', bonus: 70 }] } }] },
      { n: 'The Robbery', s: 'chest', if: { mem: 'crime', days: 2 }, x: 'The door of the vault is open. The guard is asleep. There is nobody in the street. You have the strange feeling that you have already seen all of this, and you remember a receipt.', o: [
        { t: 'Do what you have paid for', d: 'You choose one of three cards, rare or mythic. It’s completely legal', do: { m: 'Outside an officer salutes. “Right on time,” he says and ticks something off.', pick: [0, 0, 3, 2] } },
        { t: 'Close the door again', d: 'It has never happened before that a prophecy was simply not feeling like it', do: { m: 'Somewhere in New Prahv a bell rings, and thirty mages stare at a blank page. You get a heart shard and good standing.', life: 1, rep: 3, xp: 30 } },
        { t: 'Wake up the guard', d: 'He pays you for keeping quiet', do: { m: 'He counts out 140 gold with shaking hands, and a phial on top.', gold: 140, vial: 1 } }] },
      { n: 'The Hungry Kraul', s: 'cave', x: 'A Kraul with a broken wing sits in the drain and pushes a letter toward you. The seal belongs to the Golgari. It clicks, and you understand only one word: “Hurry.”', o: [
        { t: 'Deliver the letter', d: 'It takes a few hours through places that are not on any map', w: 0.18, do: { m: 'The recipient has too many eyes and tears in all of them. She pays in what she has.', stone: 3, rep: 1 } },
        { t: 'Read the letter first', d: 'Six out of ten seals can be closed again', do: { p: [0.6, { m: 'It is a love letter. With a map of all entrances to the undercity.', reveal: 5, xp: 25 }, { m: 'The seal bites.', bad: 1, fight: 'golgari', bonus: 80 }] } },
        { t: 'Splint the wing', d: 'You give it a phial or have the right people with you', v: 1, do: { m: 'It flies a crooked circle around your head and then puts something into your hood: its savings.', gold: 110, bless: { n: 'A Grateful Kraul', x: 'A 1/1 flying Thopter begins at your side. It only looks like one from far away.', left: 5, do: { tok: TK.thopter } } } }] }
    ],
    fire: { who: 'A night watchman with a notebook', night: ['The fire burns in a barrel, under a bridge that carries eleven other bridges.', 'Somewhere above you somebody is practicing the trombone, and somebody else is throwing shoes.', 'The city never gets dark. It only turns its back on you.'], tales: [
      { x: '“Good evening. Regular check,” he says, sits down and opens his notebook. “One question a night. First question: why do you win?”', o: [
        { t: '“Because of the cards.”', d: 'He writes that down', do: { m: '“That’s what they all say.” He tears off a corner of the page and gives it to you. It is a card.', card: [0, 3, 2, 0] } },
        { t: '“Because I get up again.”', d: 'He writes that down and underlines it', do: { m: 'For 3 duels you begin with 7 more life. He nods as if he had ordered it that way.', mem: 'g1', bless: { n: 'Underlined Twice', x: '+7 life.', left: 3, do: { life: 7 } } } }] },
      { x: '“Good evening. Regular check,” he says. He does not recognize you. The page with your first answer has been cut out. “First question,” he begins, and stops. “We already had that one. Didn’t we?”', o: [
        { t: 'Show him the edge of the page', d: 'He goes pale', do: { m: '“They have taken it out of me,” he says. He gives you his pen. “Write it down somewhere else.” Two of your cards get a rune.', inks: 2, mem: 'g2' } },
        { t: 'Answer once more', d: 'It does no harm', do: { m: '“Interesting,” he says. “Last time you said something else.” He pays you for your time.', gold: 80, xp: 15 } }] },
      { x: 'He comes without a lantern. “I have followed the notebook back,” he whispers. “All the answers are from the same person. For three years. I never check anybody else. Who are you, that they want to know that much?”', o: [
        { t: '“Nobody. Not yet.”', d: 'He likes that answer', do: { m: 'He gives you the file that they keep on your enemies instead. For 3 duels they begin with 9 less life.', bless: { n: 'Their Files', x: 'Enemies begin with 9 less life.', left: 3, do: { foe: 9 } } } },
        { t: 'Ask who “they” are', d: 'A dangerous question. He hands you something that has been taken out of the evidence. It is cursed', do: { m: 'He writes the name into the ash and wipes it away at once.', hexcard: [0, 0, 1, 2], xp: 25 } }] },
      { x: 'The notebook lies next to the fire. Nobody has brought it. On the last page there is a drawing of you, by the fire, with the notebook in your hand, and below it in your own handwriting: “It worked. Don’t tell him.”', o: [
        { t: 'Burn it', d: 'You choose one of three rune stones, and a heart shard lies in the ash', do: { m: 'The pages curl up one after the other. For a moment you remember everything. Then it is only warm.', stone: 3, life: 1 } },
        { t: 'Read on', d: 'You showed him the cut page. He has written down the rest for you', need: { mem: 'g2' }, do: { m: 'It is all in there: where, when, against whom. You choose one of three cards that you were always supposed to have.', pick: [0, 0, 1, 2], reveal: 4 } }] }] }
  },
  innistrad: {
    ev: [
      { n: 'The Doll on the Gravestone', s: 'grave', must: 1, x: 'It wears a clean dress. Everything else on this churchyard has been dirty for a hundred years. When you go past, its head turns with you. It makes a very small noise, like a key in a lock.', o: [
        { t: 'Take it along', d: 'It seems to want that. Your belt gets a phial that you haven’t packed', do: { m: 'It is heavier than it should be. It is also warm.', mem: 'doll', vial: 1 } },
        { t: 'Leave it here', d: 'You find it in your pack that evening', do: { m: 'You walk faster. You do not turn around. You hear the key once more.', mem: 'doll', xp: 10 } },
        { t: 'Bury it', d: 'It takes a few hours, and you say a prayer', w: 0.12, do: { m: 'You stamp the earth down. In the evening there is earth on your pillow.', mem: 'doll', food: -5, gold: 25 } }] },
      { n: 'The Doll Is Back', s: 'house', if: { mem: 'doll', days: 2 }, must: 1, x: 'It is sitting on the chair in your room. The door was locked. Somebody has put a second plate on the table, and on the plate lies one of your cards.', o: [
        { t: 'Eat with it', d: '20 food. It likes good manners', f: 20, do: { m: 'It doesn’t eat. It watches. In the morning a second card lies on the plate, a better one.', card: [0, 0, 4, 1], mem: 'doll2' } },
        { t: 'Throw it into the fire', d: 'One of your cards is cursed. The fire goes out', do: { m: 'It sits in the ash and is still clean. It is no longer smiling, though. It has never smiled before, you notice.', hex: 1, xp: 30, mem: 'doll2' } },
        { t: 'Sell it to a collector', d: '120 gold. He seems happy', do: { m: 'He waves after you from the window. The doll waves, too.', gold: 120, mem: 'doll2' } }] },
      { n: 'Whose Doll It Was', s: 'coffin', if: { mem: 'doll2', days: 2 }, must: 1, x: 'The tracks of small shoes lead to a crypt with a child’s coffin. The name on it has been scratched out from the inside. The doll already sits on the lid and looks at you, and for the first time it looks like a question.', o: [
        { t: 'Lay them down together', d: 'The key turns one last time', do: { m: 'The lid closes by itself, very gently. Something in the air lets go of you. A heart shard lies on the stone, and on it a flower.', life: 1, unhex: 1, xp: 40 } },
        { t: 'Wind it up', d: 'There is a hole for a key in its back. Whatever has shut it in there comes out as well', do: { fight: 'crone', rare: 1, bonus: 140, life0: 6 } },
        { t: 'Open the coffin', d: 'You choose one of three cards, rare or mythic. It carries a curse', do: { m: 'It is empty. It is lined with cards, all of them face down.', hexpick: [0, 0, 2, 3] } }] },
      { n: 'Ludevic’s Leftovers', s: 'tank', x: 'The laboratory is burned down, but the shelf with the bottles is still there. On the labels stand words like “Probably”, “Not for Olga” and “AGAIN??”. Something in the largest glass blinks.', o: [
        { t: 'Take “Probably”', d: 'Two phials. Seven out of ten times nothing else happens', do: { p: [0.7, { m: 'They clink. They bubble. They are fine.', vial: 2 }, { m: 'One of them was load-bearing.', bad: 1, vial: 1, fight: 'skaab', bonus: 50 }] } },
        { t: 'Drink “Not for Olga”', d: 'You are not Olga', do: { p: [0.6, { m: 'You grow a head taller for a few days. For 5 duels you begin with 9 more life.', bless: { n: 'Not for Olga', x: '+9 life.', left: 5, do: { life: 9 } } }, { m: 'Your left hand now has opinions. For 3 duels you begin with 5 less life, and it has stolen 80 gold.', bad: 1, gold: 80, bless: { n: 'The Left Hand', x: '-5 life.', left: 3, do: { life: -5 } } }] } },
        { t: 'Open the largest glass', d: 'It has been blinking “please” the whole time', do: { m: 'It is a small homunculus. It bows, gives you a stone that it has swallowed, and runs into the woods.', stones: 1, rep: 1 } }] },
      { n: 'The Hanged Runesmith', s: 'giant', x: 'The gallows stand on a hill, as always. The man who is hanging there opens his eyes. “Ah, a visitor. I carve while I wait. The noose holds, the devil is late, and business is bad.”', o: [
        { t: 'Order something', d: '60 gold. You choose one of three rune stones', g: 60, do: { m: 'He carves with his teeth. You decide not to ask any questions.', stone: 3 } },
        { t: 'Cut him down', d: 'He was hanged for a reason. Half of the time it was a good one', do: { p: [0.5, { m: 'He rubs his neck. “Forty years,” he says. “Nobody ever asked whether I was innocent.” He gives you everything that he has carved.', stones: 2, xp: 20 }, { m: '“Thank you,” he says. “It was murder, by the way.”', bad: 1, fight: 'stitch', bonus: 90, rare: 1 }] } },
        { t: 'Ask him about the devil', d: 'They have a contract, and there is still room on it', do: { m: 'He sings it to you. Two of your cards hum along and carry a rune from now on. A third one hums differently.', inks: 2, hex: 1 } }] },
      { n: 'The Wolf in the Trap', s: 'camp', must: 1, x: 'The iron has closed around his leg. He doesn’t growl. He only looks at you, and he has the eyes of somebody who knows exactly what day it is. A hunter’s horn sounds from the wood.', o: [
        { t: 'Open the trap', d: 'He could bite. He could also remember it', do: { m: 'He limps three steps, stops, and looks back for a long time. The hunters ask you a lot of questions.', mem: 'wolf', rep: -1, xp: 15 } },
        { t: 'Wait for the hunters', d: '100 gold, and the thanks of the region', do: { m: 'They pay well. When the sun comes up, a man is lying in the iron. Nobody says anything.', gold: 100, rep: 2, hex: 1 } },
        { t: 'End it quickly', d: 'You keep the trap. It is made of silver, and a phial is attached to it', do: { m: 'You do it, and you do it right. Nobody sings about such things.', vial: 1, gold: 60, xp: 20 } }] },
      { n: 'A Man Who Limps', s: 'house', if: { mem: 'wolf', days: 3 }, x: 'The innkeeper brings you a dinner that you have not ordered. “From the gentleman over there.” The gentleman limps and has very familiar eyes. “I have told the others about you,” he says. “We are many. We don’t forget anything. Also the good things.”', o: [
        { t: 'Let the pack run with you', d: 'For 6 duels a 2/2 Wolf begins at your side', do: { m: 'At night you hear them on both sides of the road. It is the first time that you sleep well there.', food: 30, bless: { n: 'The Limping One’s Pack', x: 'A 2/2 Wolf begins at your side.', left: 6, do: { tok: TK.wolf } } } },
        { t: 'Ask for what he has buried', d: 'Wolves bury things. You choose one of three cards, rare or mythic', do: { m: 'He digs with his hands. He is a little embarrassed how fast he is.', pick: [0, 0, 3, 2] } }] },
      { n: 'The Harvest Masks', s: 'scarecrow', x: 'Harvesttide in Kessig. Whoever wants to dance around the fire needs a mask, and whoever wears a mask should mean it. Three of them are still hanging on the pole.', o: [
        { t: 'The mask of the hunter', d: 'For 4 duels enemies begin with 7 less life', g: 35, do: { m: 'You see things sharper through the slits. They run differently when you look at them that way.', bless: { n: 'Mask of the Hunter', x: 'Enemies begin with 7 less life.', left: 4, do: { foe: 7 } } } },
        { t: 'The mask of the beast', d: 'For 5 duels at night a 4/4 Beast begins at your side. By day the mask itches', do: { m: 'When you take it off, it takes a moment until your face is back.', food: -10, bless: { n: 'Mask of the Beast', x: 'At night a 4/4 Beast begins at your side.', left: 3, do: { tok: TK.beast, if: 'night' } } } },
        { t: 'The mask without a face', d: 'Nobody has taken it for years. You get a rune stone, and one of your cards is cursed', do: { m: 'The music goes on. All the dancers have turned toward you, and none of them has missed a step.', stone: 3, hex: 1 } }] },
      start_('The Drownyard', 'At low tide you can see the masts. The people of Nephalia say that what the sea takes, it only borrows.', 'boat', [
        ['The first wreck lies on its side like a sleeping dog. Its hold is open.', 0.85, { m: 'Barrels, ropes and a captain who doesn’t need his 55 gold anymore.', gold: 55 }, { m: 'The captain does still need them.', bad: 1, gold: -35 }, 'Climb in'],
        ['The second one stands upright, although it has no bottom. The water is coming back, at first only up to your ankles.', 0.68, { m: 'You dive through the kitchen. A phial floats past you, nicely corked.', vial: 1, xp: 25 }, { m: 'Something has you by the foot, and it is not seaweed.', bad: 1, fight: 'ghoul', bonus: 70 }, 'Go further out'],
        ['The last ship has lights on. Someone is playing the violin on board, quite well. The water is up to your chest.', 0.55, { m: 'They let you choose, and they applaud when you go. It is a very wet applause.', pick: [0, 0, 4, 2], stones: 1 }, { m: 'They ask you to stay. It takes you until morning to say no.', bad: 1, food: -25, xp: 30 }, 'Go on board']], '')
    ],
    fire: { who: 'A polite man in old-fashioned clothes', night: ['The fire is small. A large one can be seen from the forest, and the forest has many eyes tonight.', 'You have scattered salt around the camp. On the outer edge there are already tracks.', 'The moon stands above the trees and looks as if it had something to say.'], tales: [
      { x: '“Would it bother you if I sat down for a moment? I am on my way home,” he says. He doesn’t throw a shadow. He doesn’t seem to have noticed. “My wife is waiting with dinner.”', o: [
        { t: 'Offer him a place', d: 'It gets a little colder', do: { m: 'He tells you about her until the fire burns down. You find 40 gold where he was sitting, in coins that nobody has minted for a hundred years.', gold: 40, mem: 'g1', xp: 10 } },
        { t: 'Ask him for the way', d: 'He knows every path, only not his own', do: { m: 'He draws you a map. Half of the villages on it no longer exist.', reveal: 4 } }] },
      { x: 'He is there again. “Strange,” he says. “I have been walking the whole time, and I always arrive here. Tell me, does your fire not give off any warmth?”', o: [
        { t: 'Say nothing, and put on another log', d: 'He thanks you for it', do: { m: 'He warms his hands on something that he can’t feel. For 4 duels a 1/1 flying Spirit begins at your side. He walks a bit of the way with you.', bless: { n: 'The Polite Man', x: 'A 1/1 flying Spirit begins at your side.', left: 4, do: { tok: TK.spirit } } } },
        { t: 'Ask what the last thing was that he remembers', d: 'He thinks about it for a very long time', do: { m: '“Water,” he says. “The bridge.” He touches his hair. It is wet. It has always been wet.', mem: 'g2', xp: 35 } }] },
      { x: '“I believe,” he says tonight and looks at his hands, through which you can see the fire, “that dinner has got cold.” He smiles, and it is the saddest thing that you have seen in this country. That means something.', o: [
        { t: 'Say a prayer for him', d: 'The old one, from before the angels went mad', do: { m: 'You only remember half of it. He knows the other half. A phial of Blessed Water stands between you when you open your eyes.', brew: 'holy', life: 1 } },
        { t: 'Tell him that it doesn’t have to end', d: 'A necromancer would pay for that. He gives you everything that he still has. It is cursed', do: { m: '“Do you think so?” he asks. You don’t think so.', hexcard: [0, 0, 1, 3] } }] },
      { x: 'Two people are standing at the edge of the light. He is holding her hand. “This is the traveler with the fire,” he says to her. “I have told you so much about it.” She is wearing an apron, and she has brought something.', o: [
        { t: 'Eat with them', d: 'It is cold, and it is the best dinner of your life. A heart shard and 30 food', do: { m: 'In the morning three plates are standing in the grass. Two of them are untouched.', life: 1, food: 30, xp: 30 } },
        { t: 'Ask her where she found him', d: 'He had remembered the bridge', need: { mem: 'g2' }, do: { m: '“He finally looked down,” she says and puts something into your hand. You choose one of three rune stones and one of three cards.', stone: 3, pick: [0, 0, 2, 2] } }] }] }
  },
  phyrexia: {
    ev: [
      { n: 'The Halo Still', s: 'machine', x: 'Behind a wall of scrap two Mirrans are cooking something that glows like pearls. “Pure Halo,” whispers the older one. “The oil hates it. We pay with it, we wash with it, and on Sundays we drink it.” It is always Sunday down here.', o: [
        { t: 'Drink with them', d: 'It takes 2 poison counters out of your blood, and for 3 duels you begin with 6 more life', g: 40, do: { m: 'It tastes of the first morning of a world that had five suns.', oil: -2, bless: { n: 'A Glass of Halo', x: '+6 life.', left: 3, do: { life: 6 } } } },
        { t: 'Trade for two bottles', d: 'Your three cheapest spare cards, metal is metal', s: 3, do: { m: 'They melt them down before you are out of the door.', brew: 'halo', vial: 1 } },
        { t: 'Tell them how to hide the light', d: 'You have seen a patrol two streets away', do: { p: [0.7, { m: 'You hang three coats in front of it. The patrol goes past. They will tell others about you.', rep: 2, xp: 35, vial: 1 }, { m: 'The third coat was too short.', bad: 1, fight: 'army', bonus: 80 }] } }] },
      { n: 'The Argent Etchings', s: 'altar', must: 1, x: 'Norn’s scripture covers the whole wall, in lines so fine that they cut you when you read them. The door behind you is closed for the reading. A choir of porcelain mouths is waiting for you to begin.', o: [
        { t: 'Read it aloud', d: 'You choose one of three rune stones and get one more. You also get 2 poison counters', do: { m: 'You understand every word. That is the terrible thing about it.', oil: 2, stones: 1, stone: 3 } },
        { t: 'Read it wrong on purpose', d: 'Half of the choir notices it', do: { p: [0.5, { m: 'You turn “obey” into “potato”, eleven times. Somewhere deep below you, somebody is laughing. You get a rune stone from under the door.', stones: 1, xp: 40, rep: 1 }, { m: 'The choir stops. All mouths turn to you.', bad: 1, fight: 'acolyte', bonus: 90 }] } },
        { t: 'Scratch your own name below it', d: 'One of your cards is cursed for it, but two others learn to write', do: { m: 'It is crooked. It is the only crooked thing in the whole hall. It looks wonderful.', hex: 1, inks: 2 } }] },
      { n: 'The Myr with One Eye', s: 'golem', x: 'It is lying on its back like a beetle and waves with one leg. The rest of them have long been melted down. When you bend down to it, its eye lights up and throws a picture into the dust: a silver sky, and five suns.', o: [
        { t: 'Repair it', d: '25 gold and a few hours', g: 25, w: 0.12, do: { m: 'It falls over, gets up and falls over in the other direction. Then it runs after you.', mem: 'myr', xp: 10 } },
        { t: 'Take out the eye', d: 'It’s a rune stone. The light goes out', do: { m: 'The picture stays in the dust for a moment longer. Then only the dust is left.', stone: 3, rep: -1 } },
        { t: 'Watch the picture to the end', d: 'It takes until evening, and it is worth it', w: 0.2, do: { m: 'You now know how Mirrodin looked, and where everything was.', reveal: 5, xp: 40 } }] },
      { n: 'What the Myr Has Kept', s: 'crystal', if: { mem: 'myr', days: 3 }, x: 'It has been pulling at your coat since this morning. Now it digs, with both arms, until metal shines through. A hatch! It salutes, although it can’t know what that is.', o: [
        { t: 'Climb down', d: 'An armory from the time before the oil. You choose one of three cards, rare or mythic', do: { m: 'It is all still greased. With real grease. You are close to tears.', pick: [0, 0, 2, 2] } },
        { t: 'Let the Myr go first', d: 'It turns on the light, and with it something else. For 6 duels a 1/1 Myr and a 3/3 Golem begin at your side', do: { m: 'A golem gets up and asks for orders in a language that only the Myr understands. The Myr gives it some.', bless: { n: 'The Myr Gives Orders', x: 'A 1/1 Myr and a 3/3 Golem begin at your side.', left: 5, do: [{ tok: TK.myr }, { tok: TK.golem }] } } }] },
      { n: 'The Surgical Bay', s: 'tank', must: 1, x: 'You wake up on a table. That is never good. “The specimen may choose,” says a voice full of instruments. “Progress is a dialog. Which part is not needed?”', o: [
        { t: 'The memory', d: 'They take 80 gold worth of knowledge about your money, and you get a rune on two random cards', do: { m: 'You have forgotten where your purse was. So have they, unfortunately.', gold: -80, inks: 2 } },
        { t: 'The blood', d: '3 poison counters, but you choose one of three cards, rare or mythic', do: { m: '“Better,” says the voice. “Much more legible.”', oil: 3, pick: [0, 0, 2, 2] } },
        { t: 'The rib', d: 'You begin all duels with 1 less life from now on. In its place they put in something that makes you faster: a rune stone and two phials', do: { m: 'It ticks when you lie on your left side.', life: -1, stones: 1, vial: 2 } },
        { t: '“Yours.”', d: 'You have one hand free', do: { fight: 'gitaxian', rare: 1, bonus: 100, life0: 4 } }] },
      { n: 'A Message from the Furnace', s: 'forge', x: 'An envoy with a glowing chest blocks the way, and he does not attack. That is unusual. “The Hidden One has seen you,” he growls. “He sees nothing. He says nothing. He asks whether you could also have seen nothing.”', o: [
        { t: 'You have seen nothing', d: 'He gives you a phial of Liquid Fire. The Furnace will remember it', do: { m: '“Good,” he says. “We never met. We will not meet again. Next time here.”', brew: 'fire', mem: 'furnace', xp: 15 } },
        { t: 'Ask for a price', d: '150 gold. The Furnace will remember that, too', do: { m: 'He pays with coins that are still soft.', gold: 150 } },
        { t: 'Attack him', d: 'He is one of them, after all', do: { fight: 'army', bonus: 130, rep: 1 } }] },
      { n: 'The Hidden One Pays His Debts', s: 'forge', if: { mem: 'furnace', days: 3 }, x: 'The same spot, the same heat. This time a whole furnace door is open, and no one is standing in front of it. On the anvil lies something with your name on it. It is spelled correctly. That worries you.', o: [
        { t: 'Take what lies on the anvil', d: 'You choose one of three cards, rare or mythic', do: { m: 'From the dark behind it you hear something breathe. It sounds content.', pick: [0, 0, 2, 2] } },
        { t: 'Hold your cards into the fire', d: 'It burns curses, and nothing else. You also choose one of three rune stones', do: { m: 'The flames go around your hand like a cat.', unhex: 1, stone: 3 } }] },
      { n: 'The Friend from the Resistance', s: 'cage', must: 1, x: 'You shared bread with her eight days ago. Now porcelain runs over half of her face. “I still hear you,” she says with the other half. “I don’t know how much longer. Please do something. It doesn’t matter what.”', o: [
        { t: 'Give her Halo', d: 'You give up a phial. It could hold it back', v: 1, do: { m: 'The porcelain stops one finger’s breadth before the eye. She breathes. She breathes!', rep: 3, xp: 40, bless: { n: 'The Half-Saved', x: 'A 2/2 Rebel begins at your side.', left: 6, do: { tok: TK.rebel } } } },
        { t: 'Stay until the end', d: 'It takes the whole night, and it leaves something in your blood', w: 'dawn', do: { m: 'She laughs once more, about an old joke of yours. You take her ring along. It is a heart shard.', life: 1, oil: 1, xp: 20 } },
        { t: 'Do it now', d: 'She has asked you. One of your cards will never be the same, and neither will you', do: { m: 'You find 90 gold in her pocket, and a letter to you.', gold: 90, hex: 1, xp: 45 } }] },
      start_('The Mycosynth Gardens', 'Between chrome trunks grows something that was a fungus, before it became an idea. It bends toward you as you go past.', 'cave', [
        ['The spores ask nothing. They only count.', 0.85, { m: 'You hold your breath and collect 50 gold that somebody has breathed out here.', gold: 50 }, { m: 'You have breathed in. You get a poison counter.', bad: 1, oil: 1 }, 'Go in'],
        ['Metal grows here like bread, and flesh like rust. In a bud something is hanging that has a cork.', 0.7, { m: 'You pick the phial. The stem says thank you.', vial: 1, xp: 25 }, { m: 'The bud had not finished yet.', bad: 1, fight: 'army', bonus: 60 }, 'Reach into it'],
        ['In the middle stands the oldest trunk. It has a door, and the door has your height.', 0.55, { m: 'Inside it is quiet, clean and bright. You take what was meant for you, and then you leave very quickly.', pick: [0, 0, 3, 2], stones: 1 }, { m: 'The door has your height, but it has a different opinion about your shape.', bad: 1, oil: 2, xp: 35 }, 'Go through it']], ''),
      { n: 'The Sword in the Slag', s: 'oil', x: 'The slag heap is still glowing, and in it stands a sword that has survived all of it: the war, the oil, the furnace. Three goblins are sitting around it with burned hands. “It doesn’t want us,” they say. “Perhaps it wants you.”', o: [
        { t: 'Pull it out with your bare hands', d: 'You choose one of three cards, rare or mythic. It carries a curse and burns', do: { m: 'It screams. No, that’s you.', hexpick: [0, 0, 2, 3] } },
        { t: 'Cool it down first', d: '30 food, all your water', f: 30, do: { m: 'It hisses for an hour. Then it lets itself be pulled out like a spoon out of soup.', card: [0, 0, 3, 1], xp: 15 } },
        { t: 'Leave it, and bandage the goblins', d: '10 food. They know every tunnel', f: 10, do: { m: '“Nobody ever does that,” they say. They show you where they hide things, and give you two of them.', vial: 1, reveal: 3, stones: 1 } }] }
    ],
    fire: { who: 'A woman, half of her still human', night: ['You burn oil. There is enough of it.', 'Above you is no sky, only the underside of the next layer. Somebody has painted stars on it, a long time ago.', 'It is never completely quiet here. The walls digest.'], tales: [
      { x: 'She stays at the edge of the light. “I am not here on orders,” she says. “I believe.” Her left hand is made of porcelain. The right one is trembling. “I had a name. Do you know mine?”', o: [
        { t: 'Invite her to the fire', d: 'Your hand stays on the deck', do: { m: 'She sits down as if she first had to look it up. When she leaves, there is a phial by the fire.', vial: 1, mem: 'g1' } },
        { t: 'Ask her what she can still remember', d: 'She closes the eye that is still an eye', do: { m: '“Copper. The smell of copper leaves. A song.” She hums it. You write it down for her.', mem: 'g2', xp: 30 } }] },
      { x: 'More porcelain than last time. “They have noticed that I am missing,” she says. “They call it an error. I have looked it up. I am the first one.” She sounds proud and very frightened.', o: [
        { t: 'Hum the song', d: 'What else could you do', do: { m: 'The trembling hand stops. For 4 duels she stands behind you in the shadows, and enemies begin with 8 less life.', bless: { n: 'The Error', x: 'Enemies begin with 8 less life.', left: 4, do: { foe: 8 } } } },
        { t: 'Ask how one can fight them', d: 'She knows it from the inside', do: { m: 'She draws it into the dust with a white finger. Two of your cards learn it.', inks: 2 } }] },
      { x: '“Tomorrow they will correct me,” she says. Only the right hand is left now, and she is holding it with the left one like something that belongs to somebody else. “I have brought you something from the vault. I think that it is stealing. I think that I like it.”', o: [
        { t: 'Take it', d: 'A card, rare or mythic. It is dripping, and it is cursed', do: { m: '“It bites,” she says. “So do I. Sometimes one can still be friends.”', hexcard: [0, 0, 1, 3] } },
        { t: 'Give her Halo instead', d: 'You give up a phial', v: 1, do: { m: 'The porcelain cracks, only a little, and a light shines out of the crack. She gives you what was behind it.', life: 1, stones: 1, mem: 'g3' } }] },
      { x: 'Somebody is humming outside the light. It is the song with the copper leaves, and it has more than one voice. A whole row of white figures is standing there, and every single one has a trembling right hand.', o: [
        { t: 'Hum along', d: 'You choose one of three rune stones. For 6 duels a 2/2 Rebel begins at your side', do: { m: '“It is contagious,” she says, and with half a mouth she smiles. “We have looked it up.”', stone: 3, bless: { n: 'The Error Spreads', x: 'A 2/2 Rebel begins at your side.', left: 6, do: { tok: TK.rebel } } } },
        { t: 'Read her name to her', d: 'You had written down the song. The name was in it', need: { mem: 'g2' }, do: { m: 'She says it. She says it once more. Then all of them say it. You choose one of three cards that they carry in front of them.', pick: [0, 0, 1, 2], oil: -3, xp: 40 } }] }] }
  }
};
// in every world: who took nothing at the beginning is remembered, and a table where you play with cards that aren't yours
const YARN_ALL = [
  { n: 'It Was Noted Down', s: 'chest', if: { mem: 'humble', days: 4, wins: 8 }, x: 'On a milestone lies a package with your name on it. The card says: “You wanted nothing. That happens so rarely that we had to look up what one does then.”', o: [
    { t: 'Open it', d: 'You choose one of three cards, rare or mythic, and find a rune stone', do: { m: 'At the bottom of the package there is one more thing: a receipt over zero.', pick: [0, 0, 1, 2], stones: 1 } },
    { t: 'Send it back once more', d: 'You really don’t want anything. A whole heart lies on the milestone the next morning', do: { m: '“Unbelievable,” somebody says.', life: 4 } }] },
  { n: 'The Drafting Table', s: 'dice', back: 1, draft: 1, x: 'A round table in the middle of nowhere, a lamp, and six sealed packs. “Everybody plays with what the pack gives them,” says the one who deals. “What you win with it, you may keep. It costs nothing if you lose, except for a little pride.”', o: [
    { t: 'Sit down', d: 'You draft a deck and play one duel with it. If you win, you keep one of your picks and 80 gold', do: { draft: 1 } },
    { t: 'Only watch', d: 'You learn something from the mistakes of others', do: { m: 'They make a lot of them. 20 experience.', xp: 20 } }] }
];
const FIREEV = { n: 'A Guest at the Fire', s: 'camp', x: '', o: [] };
const yarnList = id => [FIREEV, ...YARN_ALL, ...YARNS[id].ev];
const YARNAT = () => DEEPAT() - yarnList(ST.id).length;
// which ones can lie on the map right now: [index in EV, is it a continuation]
function yarnsOpen() {
  const at = YARNAT();
  return yarnList(ST.id).map((e, i) => [e, at + i]).filter(([e]) => {
    if (e === FIREEV) return false;
    const q = e.if;
    if (!q) return true;
    if (q.wins && SV.wins < q.wins) return false;
    return !q.mem || (SV.mem?.[q.mem] != null && SV.day - SV.mem[q.mem] >= (q.days || 2));
  }).map(([e, k]) => [k, !!e.if, !!e.back]);
}

// ---------- needs and gifts of these encounters ----------
Object.assign(NEED, {
  mem: q => [SV.mem?.[q] != null, 'Something you did earlier would help here'],
  hex: () => [hexed().length > 0, 'Only with a cursed card'],
  kin: q => { const T = {}; for (const [n] of SV.deck.cards) { const c = find(n); if (c.cr) for (const t of (c.t.split('— ')[1] || c.t.split('- ')[1] || '').split(' ')) if (t) T[t] = (T[t] || 0) + 1; } const m = Math.max(0, ...Object.values(T)); return [m >= q, `Needs ${q} creatures of one type in your deck, you have ${m}`]; },
  lands: q => { const n = SV.deck.cards.reduce((a, [x, k]) => a + (find(x).land ? k : 0), 0); return [n >= q, `Needs ${q} lands in your deck, you have ${n}`]; },
  any: q => { const L = q.split(' '); return [SV.deck.cards.concat([[SV.deck.cmd]]).some(([n]) => find(n).cr && L.some(t => find(n).t.split(' ').includes(t))), 'Nobody in your deck knows such places']; },
  n: () => [true, '']
});
// what an encounter does beyond the things in more.js. true: a panel of its own is open now
function evMore(p, e, r) {
  if (e.mem) (SV.mem ??= {})[e.mem] = SV.day;
  if (e.brew) brewGet(e.brew);
  for (let i = 0; i < (e.vial || 0); i++) brewGet(brewPick(r));
  if (e.stones) stonePick(r, e.stones).forEach(stoneGet);
  for (let i = 0; i < (e.inks || 0); i++) {
    const L = SV.deck.cards.map(x => x[0]).filter(n => !find(n).land && !inkOf(n)), [k] = stonePick(r), F = L.filter(n => inkFits(k, n));
    if (F.length) { const n = r.pick(F); (SV.ink ??= {})[n] = { r: k }; toast(`${n} now carries the ${STONES[k].n}. ${STONES[k].x}`, 'good'); }
  }
  if (e.hex) hexSome(r);
  if (e.unhex) { const n = hexed()[0]; if (n) toast(hexBreak(n), 'good'); else shard(); }
}
function evLast(p, e, r) {
  const more = () => (e.stone ? { k: 'stonepick', L: stonePick(r, e.stone) } : null);
  if (e.draft) return draftOpen(p);
  if (e.hexcard) { const [n] = C.loot(r, { ci: ci(), n: 1, rar: e.hexcard, not: SV.coll }); if (n) { hexCard(n, r); open({ k: 'found', cards: [n], t: p.e.nm || EV[p.e.k].n, x: `${e.m} ${inkDef(n).n}: ${inkDef(n).x}` }); return true; } }
  if (e.hexpick) { const L = C.loot(r, { ci: ci(), n: 3, rar: e.hexpick, not: SV.coll }), H = L.map(() => r.pick(inkIds(HEXES))); if (L.length) { open({ k: 'hexpick', L, H, t: p.e.nm || EV[p.e.k].n, x: e.m }); return true; } }
  if (e.cards) { const L = C.loot(r, { ci: ci(), n: e.cards, rar: [0, 1, 0, 0], not: SV.coll }); L.forEach(gain); open({ k: 'found', cards: L, t: p.e.nm || EV[p.e.k].n, x: e.m }); return true; }
  if (e.stone) { const q = more(); if (e.pick) q.then = C.loot(r, { ci: ci(), n: 3, rar: C.thin(e.pick), not: SV.coll }); open({ ...q, t: p.e.nm || EV[p.e.k].n, x: e.m }); return true; }
}
Object.assign(MORE.PAN, {
  stonepick: p => box('zwide', `<h1>${esc(p.t)}</h1><p>${esc(p.x || '')}</p><h2>Choose a rune stone</h2><div class="zpacts">${p.L.map(k => `<button data-a="sh" data-x="stonetake" data-i="${k}"><i class="zink big"></i><b>${STONES[k].n}</b><span>${STONES[k].x}</span></button>`).join('')}</div>`),
  hexpick: p => box('zwide', `<h1>${esc(p.t)}</h1><p>${esc(p.x || '')}</p><p class="note">Every one of them carries a curse. It breaks when you have won ${HEXWINS} duels in which you have played the card, and leaves a rune behind.</p><div class="gr zbig">${p.L.map((n, i) => tile(n, 'hextake', { at: `data-i="${i}"`, foot: `${chip(C.rarity(n))}<span class="zhxf"><b>${HEXES[p.H[i]].n}</b> ${HEXES[p.H[i]].x}</span>` })).join('')}</div><div class="ac">${btn('close', 'Better not')}</div>`),
  draft: p => box('zwide', `<h1>${p.step ? `Pack ${p.step} of ${DRAFTN}` : 'Choose your commander'}</h1><p>${p.step ? 'One card is yours, the others go on to your neighbor.' : 'Six packs, one leader. The rest of the deck comes from the box under the table.'}</p><div class="gr zbig">${p.L.map(n => tile(n, 'draftpick', { foot: p.step ? chip(C.rarity(n)) : '' })).join('')}</div>${p.got.length ? `<p class="dim">Your picks: ${p.got.map(n => `<span class="cn" data-n="${esc(n)}">${esc(n)}</span>`).join(', ')}</p>` : ''}`),
  drafted: p => box('zwide', `<h1>The table is quiet</h1><p>${p.win ? 'You have won with cards that weren’t yours an hour ago. One of them is now.' : ''}</p><div class="gr zbig">${p.L.map(n => tile(n, 'draftkeep', { foot: chip(C.rarity(n)) })).join('')}</div>`)
});
const DRAFTN = 6;
function draftOpen(p) {
  const r = evRng(p), L = r.mix(STORIES.flatMap(s => s.starters.map(x => x[0]))).filter((n, i, A) => A.indexOf(n) === i && find(n) && !find(n).un && n !== SV.deck.cmd).slice(0, 3);
  open({ k: 'draft', step: 0, L, got: [], cmd: null, seed: C.hash(SV.seed + 'dr' + p.i) });
  return true;
}
function draftNext(p) {
  const r = C.rng(p.seed + p.step * 7), rar = p.step === DRAFTN ? [0, 0, 1, 0.3] : p.step > 3 ? [0, 2, 2, 0.2] : [2, 4, 0.5, 0];
  p.L = C.loot(r, { ci: find(p.cmd).ci, n: 3, rar, not: [p.cmd, ...p.got] });
}
Object.assign(MORE.D, {
  stonetake(d) { if (!P.L?.includes(d.i)) return; stoneGet(d.i); SND.fx('magic'); const T = P.then, t = P.t; if (T?.length) return open({ k: 'boon', t, x: '', cards: T }); close(); },
  hextake(d) { const i = +d.i, n = P.L[i]; if (!n) return; hexCard(n, null, P.H[i]); SND.fx('alert'); toast(`${n} joins your collection, and with it the ${HEXES[P.H[i]].n}.`, 'bad'); close(); },
  draftpick(d) {
    if (!P.L.includes(d.n)) return;
    if (!P.step) P.cmd = d.n; else P.got.push(d.n);
    if (P.step >= DRAFTN) {
      const t = STORIES.flatMap(s => s.starters).find(x => x[0] === P.cmd)?.[1] || '', deck = C.build({ cmd: P.cmd, tribe: t, tier: 2, seed: P.seed, add: P.got }), f = C.rng(P.seed + 3).pick(FOES.filter(f => f.tier === 2));
      return duel({ kind: 'event', foes: [f.id], free: 1, xp: 30, mydeck: deck, picks: P.got });
    }
    P.step++; draftNext(P); SND.fx('card'); panel();
  },
  draftkeep(d) { if (!SV.kept?.includes(d.n)) return; gain(d.n); SV.kept = null; toast(`${d.n} joins your collection.`, 'good'); close(); }
});
