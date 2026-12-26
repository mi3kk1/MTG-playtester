// What happens on the map by itself: roadside encounters that come and go, and events that move, grow, flee or change with time.
// ---------- roadside encounters: few at a time, each kind once before any comes back ----------
const EVMAX = 8, EVBACK = [1, 4, 6, 7, 9]; // these have new contents every time, so they may return after some days
function evSync() {
  SV.evon = SV.evon.filter(e => !SV.ev[e.id]);
  W0.events = [...SV.evon.map(e => ({ ...W0.spots[e.s], ...e })), ...loreEvents()];
}
function evFresh(n) {
  SV.evon ??= []; SV.evs ??= {}; SV.evn ??= 0;
  SV.evon = SV.evon.filter(e => !SV.ev[e.id]);
  const start = !SV.evn, r = C.rng(C.hash(SV.seed + 'ev' + SV.day + '.' + SV.evn)), on = SV.evon, K = EV0.length + 8;
  while (n-- > 0 && on.length < EVMAX) {
    const all = [...Array(K).keys()].filter(k => !on.some(e => e.k === k)), L = all.filter(k => SV.evs[k] == null), Y = yarnsOpen().filter(([k]) => !on.some(e => e.k === k)), N = Y.filter(([k]) => SV.evs[k] == null), go_ = N.filter(y => y[1]).map(y => y[0]),
      k = r.pick(go_.length ? go_ : start && !on.length ? L : L.length + N.length ? [...L, ...N.map(y => y[0])] : [...all.filter(k => EVBACK.includes(k) && SV.day - SV.evs[k] >= 5), ...Y.filter(y => y[2] && SV.day - SV.evs[y[0]] >= 5).map(y => y[0])]);
    if (k == null) break;
    // spread over the regions, never right next to the traveler. The very first one is close to home
    const S_ = W0.spots.filter(q => !on.some(e => e.s === q.s) && !SV.haps?.some(h => Math.hypot(h.x - q.x, h.y - q.y) < 6)), far = q => Math.hypot(q.x - SV.pos[0], q.y - SV.pos[1]);
    const few = q => on.filter(e => W0.spots[e.s].c === q.c).length, near = start && !on.length ? S_.filter(q => far(q) < 60) : [], T = near.length ? near : S_.filter(q => far(q) > 34), least = Math.min(...T.map(few));
    const q = r.pick(near.length ? near : T.filter(q => few(q) === least));
    if (!q) break;
    on.push({ id: SV.evn++, s: q.s, k });
    SV.evs[k] = SV.day;
  }
  evSync();
}

// ---------- events of the world ----------
// who: opponents by id, companions as 'walk-…' or a look. kind:
//   walk   travels along the roads from town to town, can be accompanied (do: esc) and is attacked on the way (amb), home: thanks at the end
//   stay   a place that is there for some time; late: what becomes of it after some days (turn). fall: the same, but it comes from the sky
//   flee   runs away from you; hunt: runs after you; over: flies over the land and settles somewhere (late)
//   grow   a stain that becomes larger until someone reaches its middle; what lies in it is under its effect (do); in the end a town falls
//   clash  two groups fight, the first half of who against the second; hop: moves on to another town every few hours
//   sky    counts for the whole world, for a few hours: do, dark, tint
const PASSER = (body, hair, o = {}) => ({ k: 'man', skin: '#eab98e', body, hair, ...o });
const TRAVEL = [PASSER('#8a5a34', '#5a3a22', { hat: 'hood', cape: '#7a6a4a' }), PASSER('#5d6f8f', '#caa24a'), PASSER('#7a4a5a', '#2a1c16', { skin: '#a86a4a', hat: 'hood', cape: '#4a5a3a' }), PASSER('#6f7a4a', '#8a3a22', { skin: '#c98f68' })];
const HAPS = {
  shandalar: [
    { n: 'The Spice Caravan', kind: 'walk', who: [TRAVEL[0], 'houndmaster', TRAVEL[1], TRAVEL[2]], dur: 2.5, amb: ['robber', 'barbarian'], say: 'A spice caravan has set out, and it is looking for an escort.',
      x: 'Four people, two carts and a smell of pepper that makes your eyes water. “The road has robbers on it,” says the leader, “and you look like someone robbers do not like.”', o: [
        { t: 'Escort them', d: 'Stay close until the next town. They will be attacked', do: { esc: 1, m: 'The carts roll. Stay close to them.' } },
        { t: 'Buy a sack of provisions', d: '20 gold for 25 food', g: 20, do: { m: 'Everything tastes of pepper from now on.', food: 25 } },
        { t: 'Ask about the way', d: 'They have come a long way', do: { m: 'They draw you a map on the back of an invoice.', reveal: 3, xp: 10 } }],
      home: { m: 'All carts have arrived! The merchants pay you well and let you choose from their finest goods.', gold: 120, rep: 2, xp: 25, pick: [0, 3, 5, 0.5] }, gone: 'The spice caravan has reached its town without you.' },
    { n: 'The Falling Star', kind: 'fall', s: 'crystal', dur: 2, turn: 0.7, say: 'A star falls from the sky and hits the land!',
      x: 'A crater, still smoking. In the middle lies a lump of iron that hums a note you can feel in your teeth.', o: [
        { t: 'Forge the sky iron', d: 'For 5 duels a 3/3 Golem begins at your side', do: { m: 'It cools down in the shape of a fist, and then the rest of it follows.', bless: { n: 'Golem of Sky Iron', x: 'A 3/3 Golem begins at your side.', left: 5, do: { tok: TK.golem } } } },
        { t: 'Make a wish', d: 'You were the first one here', do: { p: [0.6, { m: 'The hum turns into a card.', card: [0, 0, 5, 1] }, { m: 'The hum turns into a headache. You learn something from it.', bad: 1, xp: 35 }] } },
        { t: 'Sell it to a smith', d: '140 gold', do: { m: 'He pays without looking up.', gold: 140 } }],
      late: { say: 'A dragon has settled where the star fell.', x: 'You are too late to be the first. A dragon lies curled around the warm iron like a cat around a stove.', o: [
        { t: 'Drive it away', d: 'You win a rare card and 150 gold more', do: { fight: 'dragon', rare: 1, bonus: 150 } },
        { t: 'Scratch off a little iron', d: 'Half of all thieves are not heard', do: { p: [0.5, { m: 'It only purrs. You sell the splinters for 110 gold.', gold: 110 }, { m: 'It opens one eye.', bad: 1, fight: 'dragon' }] } }] }, gone: 'The star has gone cold.' },
    { n: 'A Price on Your Head', kind: 'hunt', who: ['packleader', 'houndmaster'], dur: 1.6, say: 'Somebody has put a price on your head. The hunters have your scent!',
      x: 'They unroll a poster. The drawing is terrible, but the sum under it is flattering.', o: [
        { t: 'Fight both hunters', d: 'A duel against two opponents. You win a rare card and 120 gold more', do: { fight: ['packleader', 'houndmaster'], rare: 1, bonus: 120 } },
        { t: 'Pay them more', d: '90 gold, and they tear up the poster', g: 90, do: { m: '“A pleasure,” they say. For 4 duels one of their wolves stays with you.', bless: { n: 'A Hunter’s Wolf', x: 'A 2/2 Wolf begins at your side.', left: 4, do: { tok: TK.wolf } } } },
        { t: 'Point at the poster and laugh', d: 'It really doesn’t look like you', do: { p: [0.5, { m: '“He has a point,” says one of them. They apologize and share their lunch.', food: 15, xp: 20 }, { m: 'They compare noses. Yours is a match.', bad: 1, fight: 'packleader' }] } }], gone: 'The hunters have lost your trail.' },
    { n: 'The Battle of Two Banners', kind: 'clash', who: ['knight', 'deserter', 'minotaur', 'barbarian'], dur: 1.4, say: 'Two armies have met in the open field. Smoke rises behind the hills.',
      x: 'On the left knights in polished steel, on the right a horde with drums. Both sides have seen you, and both of them could use one more.', o: [
        { t: 'Stand with the knights', d: 'You fight the horde. For 4 duels a 2/2 Knight begins at your side', do: { m: 'A place in the line is free. It is now yours.', bless: { n: 'Under the White Banner', x: 'A 2/2 Knight begins at your side.', left: 4, do: { tok: TK.knight } }, fight: 'minotaur', bonus: 60 } },
        { t: 'Stand with the horde', d: 'You fight the knights. For 4 duels a 3/1 Elemental begins at your side', do: { m: 'Somebody hands you a drum.', bless: { n: 'Drums of the Horde', x: 'A 3/1 Elemental begins at your side.', left: 4, do: { tok: TK.elemental } }, fight: 'knight', bonus: 60 } },
        { t: 'Search the edge of the battlefield', d: 'Not honorable, but quiet', do: { p: [0.6, { m: 'You find what others have dropped.', gold: 75, card: [0, 4, 3, 0] }, { m: 'You find someone who had the same idea.', bad: 1, fight: 'robber', bonus: 40 }] } }], gone: 'The battle is over. Nobody can say who has won.' },
    { n: 'The Moon Fair', kind: 'hop', s: 'stage', dur: 2.4, say: 'The Moon Fair is in the land. It moves on every few hours.',
      x: 'Tents, lanterns, a carousel with griffins that are not made of wood. You may try every stall once, as long as the fair is here.', o: [
        { t: 'Hammer and bell', d: '25 gold. Six out of ten hit the bell', g: 25, keep: 1, do: { p: [0.6, { m: 'DING! You win 80 gold.', gold: 80 }, { m: 'Only a small “dong”.', bad: 1 }] } },
        { t: 'The Fortune Teller', d: '30 gold. For 3 duels enemies begin with 7 less life', g: 30, keep: 1, do: { m: '“You will win,” she says. She says it to everyone, but to you she says it twice.', bless: { n: 'A Good Fortune', x: 'Enemies begin with 7 less life.', left: 3, do: { foe: 7 } } } },
        { t: 'The Card Lottery', d: '50 gold for one sealed card, uncommon or better', g: 50, keep: 1, do: { m: 'You tear the paper open.', card: [0, 5, 2, 0.3] } },
        { t: 'Roasted almonds', d: '10 gold for 20 food', g: 10, keep: 1, do: { m: 'Hot, sweet and gone much too fast.', food: 20 } }], gone: 'The Moon Fair has taken down its tents.' },
    { n: 'The March of the Rats', kind: 'grow', who: ['rats', 'rats'], col: ['#4a4a2e', '#75703a'], dur: 2.6, do: { foe: -4 }, zone: 'rats everywhere, enemies begin with 4 more life', c: 'B', say: 'The fields are turning gray, and the gray is moving. Rats!',
      x: 'In the middle of it all stands a heap of rats as high as a house, and on top of it one that wears a crown. It is your move.', o: [
        { t: 'Dethrone the Rat King', d: 'He begins with 8 more life. The region will be free, and you win a rare card', do: { fight: 'rats', life0: 8, rare: 1, bonus: 90, rep: 2 } },
        { t: 'Lead them away with food', d: '35 food. The region will remember it', f: 35, do: { m: 'You walk ahead, throwing bread. A hundred thousand feet follow you into the river.', rep: 3, xp: 40 } }], lose: 1, gone: 'The rats have eaten %1 empty. %2 only had to walk in.' },
    { n: 'The Elder Dragon Passes', kind: 'over', who: ['dromoka'], dur: 2.4, say: 'A shadow as large as a village passes over the land.',
      x: 'For a moment it is night. Then you see the scales of its belly, each as large as a door, and one of them is loose.', o: [
        { t: 'Shout up to it', d: 'Old dragons are curious', do: { p: [0.5, { m: 'It turns its head. “I have seen that road,” it says, and tells you where the others lead.', reveal: 5, xp: 20 }, { m: 'It has not heard you. You are not used to that.', bad: 1, xp: 10 }] } },
        { t: 'Wait for the loose scale', d: 'For 4 duels you begin with 8 more life', w: 0.08, do: { m: 'It hits the ground like a church door. It makes an excellent shield.', bless: { n: 'Dragon Scale', x: '+8 life.', left: 4, do: { life: 8 } } } }],
      late: { say: 'The Elder Dragon has landed. It sleeps in the open.', x: 'It sleeps, and the hill breathes with it. Between its claws glitters what it has collected on the way.', o: [
        { t: 'Challenge it', d: 'It begins with 5 more life. You win a rare card and 220 gold more', do: { fight: 'dromoka', life0: 5, rare: 1, bonus: 220 } },
        { t: 'Leave a gift', d: 'You give your cheapest spare card. It pays back such things', s: 1, do: { m: 'One eye opens, looks, and closes again. A claw pushes something toward you.', card: [0, 1, 5, 0.6] } }] }, gone: 'The Elder Dragon has flown on, beyond the edge of the map.' },
    { n: 'The Conjunction', kind: 'sky', dur: 0.8, tint: '#7a5cff', do: { land: 1 }, zone: 'you begin duels with an additional land', say: 'All moons stand in one line. Mana rises from the ground everywhere! Until it passes, you begin every duel with an additional land.', gone: 'The moons drift apart again. The conjunction is over.' },
    { n: 'The Faerie with Your Purse', kind: 'flee', who: ['faerie'], dur: 1.2, take: 60, say: 'A faerie pulls a purse out of your pocket, giggles and flies away!',
      x: 'You have it by one wing. “It was only a joke,” it squeaks. “I would have given it back. Eventually. In parts.”', o: [
        { t: 'Take everything it has', d: 'Your purse and all the others: 170 gold', do: { m: 'It keeps a lot of purses in a very small skirt.', gold: 170 } },
        { t: 'Let it go, for a favor', d: 'You get your money back, and it lays a trick on your enemies for 4 duels: 6 less life', do: { m: 'It winks. Never trust a wink. Except this one.', gold: 60, bless: { n: 'A Faerie’s Favor', x: 'Enemies begin with 6 less life.', left: 4, do: { foe: 6 } } } },
        { t: 'Ask where it sleeps', d: 'Faeries hoard cards as well', do: { m: 'A hollow tree, a tiny bed and a very large pile.', pick: [0, 2, 5, 0.5] } }], gone: 'The faerie is gone, and so is your purse.' }
  ],
  zendikar: [
    { n: 'The Long Line of Bala Ged', kind: 'walk', who: ['hook', TRAVEL[2], TRAVEL[3], TRAVEL[1]], dur: 2.5, amb: ['scion', 'drowner'], say: 'Refugees from Bala Ged are on the road, tied together with one long rope.',
      x: 'Nothing is left of their home, not even the color. At the head walks a Kor who counts the people on the rope again and again.', o: [
        { t: 'Take the end of the rope', d: 'Stay close until they are safe. The brood follows them', do: { esc: 1, m: 'The Kor counts once more. One more than before. She nods.' } },
        { t: 'Give them food', d: '25 food', f: 25, do: { m: 'They have nothing to give you except the way they came.', reveal: 3, rep: 2, xp: 20 } }],
      home: { m: 'Everyone on the rope has arrived. Two of them want to fight at your side for 6 duels.', rep: 3, xp: 40, gold: 60, bless: { n: 'Survivors of Bala Ged', x: 'A Kor Warrior and a Kor Ally begin at your side.', left: 6, do: [{ tok: TK.warrior }, { tok: TK.kor }] } }, gone: 'The refugees have arrived. The rope has become shorter.' },
    { n: 'The Chalk Waste', kind: 'grow', who: ['hatcher', 'crusher'], s: 'chalk', col: ['#d9d4c6', '#b8a8c8'], dur: 2.6, do: { life: -4 }, zone: 'dead land, you begin duels with 4 less life', c: 'B', say: 'The land is crumbling to white dust, and the dust is spreading!',
      x: 'Everything here has the form of what it once was, a tree, a hut, a dog, and falls apart when you breathe. In the middle something is still feeding.', o: [
        { t: 'Stop the feeding', d: 'Two of the brood at once. You win a rare card and 130 gold more', do: { fight: ['crusher', 'hatcher'], rare: 1, bonus: 130 } },
        { t: 'Wake the land below', d: 'Green mana reaches deep enough', need: { c: 'G' }, do: { m: 'Something under the dust turns over in its sleep. Then grass comes up. Grass!', rep: 3, xp: 50, life: 1 } }], lose: 1, gone: 'The dust has reached %1. %2 rules there now.' },
    { n: 'The Roil Rises', kind: 'sky', dur: 0.8, tint: '#3fd0a0', do: { tok: TK.elemental }, who: ['roil', 'roil'], zone: 'a 3/1 Elemental fights at your side', say: 'The Roil! Mountains stand up, rivers turn over. As long as it lasts, a 3/1 Elemental begins every duel at your side.', gone: 'The Roil lies down again. Some of the mountains are somewhere else now.' },
    { n: 'A Hedron Comes Down', kind: 'fall', s: 'hedron', dur: 2, turn: 0.7, say: 'One of the floating hedrons has lost its hold. It is coming down!',
      x: 'It has drilled itself into the ground up to half its height, and the runes are still running over the stone as if they were looking for something.', o: [
        { t: 'Follow the runes with your finger', d: 'It teaches quickly', do: { m: 'You understand one of the signs. It means “don’t”.', xp: 55 } },
        { t: 'Break a splinter off', d: 'For 5 duels against the brood, enemies begin with 10 less life', do: { m: 'It is warm, and it always points at the same spot on the horizon.', bless: { n: 'Hedron Splinter', x: 'Eldrazi of the brood begin with 10 less life.', left: 5, do: { foe: 10, if: 'army' } } } },
        { t: 'Look below it', d: 'It has opened something', do: { p: [0.6, { m: 'A chamber that has been closed since the first age.', pick: [0, 0, 5, 1] }, { m: 'A chamber that had been closed for a reason.', bad: 1, fight: 'nullr', bonus: 60 }] } }],
      late: { say: 'The brood has found the fallen hedron and is gnawing at it.', x: 'They sit on it like flies on fruit. The runes go out one by one.', o: [
        { t: 'Drive them off', d: 'You win a rare card and 100 gold more', do: { fight: 'army', rare: 1, bonus: 100 } },
        { t: 'Push it over', d: 'You need creatures with great strength', need: { big: 5 }, do: { m: 'It falls on all of them at once. A very satisfying sound.', xp: 45, gold: 90 } }] }, gone: 'The last rune has gone out. The hedron is only a stone now.' },
    { n: 'The Hellkite over the Ridge', kind: 'over', who: ['hellkite'], dur: 2.4, say: 'A hellkite comes down from the teeth of Akoum.',
      x: 'Its shadow runs over the ground faster than you can. Things that glow drop from its mouth.', o: [
        { t: 'Collect the embers', d: 'For 4 duels a 3/1 Elemental begins at your side', do: { m: 'You carry them in your cook pot. They like you.', bless: { n: 'Embers of a Hellkite', x: 'A 3/1 Elemental begins at your side.', left: 4, do: { tok: TK.elemental } } } },
        { t: 'Throw it a rope', d: 'A Kor would do it', do: { p: [0.45, { m: 'You hang on, scream, and see half the continent from above.', jump: 1, reveal: 5, xp: 30 }, { m: 'Now you have no rope and one shoe less.', bad: 1, gold: -40 }] } }],
      late: { say: 'The hellkite has built a nest of burned trees.', x: 'It guards three stones that it thinks are eggs. One of them is in fact a chest.', o: [
        { t: 'Attack the nest', d: 'You win a rare card and 180 gold more', do: { fight: 'hellkite', rare: 1, bonus: 180 } },
        { t: 'Swap the chest for a rounder stone', d: 'It cannot count, but it can hear', do: { p: [0.5, { m: 'It licks the new egg. You are already far away.', card: [0, 0, 5, 0.8], gold: 60 }, { m: 'You step on a branch.', bad: 1, fight: 'hellkite' }] } }] }, gone: 'The hellkite has given up its nest.' },
    { n: 'The Goblin with the Map', kind: 'flee', who: ['tuktuk'], dur: 1.3, say: 'A goblin runs past you and shouts: “Mine! My map! Nobody follows me!” Then he looks around to see if you follow.',
      x: 'He is out of breath, and the map is upside down. “Fine. Halves,” he says. “But I carry the shovel.”', o: [
        { t: 'Dig together', d: 'It takes a few hours, and half of it is yours', w: 0.12, do: { m: 'He has found the treasure with an upside-down map. You decide not to tell him.', gold: 110, pick: [0, 3, 5, 0.3] } },
        { t: 'Turn the map around', d: 'It shows a lot more that way', do: { m: '“Ooooh,” says the goblin.', reveal: 5, xp: 15 } }], gone: 'Far away something explodes. The goblin has found his treasure.' },
    { n: 'A Breaker on Your Trail', kind: 'hunt', who: ['breaker'], dur: 1.8, slow: 1, say: 'The ground shakes in a steady rhythm. A Ruin Breaker has noticed you, and it does not get tired.',
      x: 'It does not hate you. It doesn’t even see you as something that could be hated. It simply comes closer.', o: [
        { t: 'Stand and fight', d: 'It begins with 5 more life. You win a rare card and 160 gold more', do: { fight: 'breaker', life0: 5, rare: 1, bonus: 160 } },
        { t: 'Lead it into a canyon', d: 'Someone fast can do it. Six out of ten', do: { p: [0.6, { m: 'You turn. It doesn’t. The canyon is deep.', xp: 55, rep: 2 }, { m: 'It simply walks through the canyon wall.', bad: 1, fight: 'breaker' }] } }], gone: 'The shaking becomes weaker. The Breaker has found something larger to break.' },
    { n: 'The Last Wall of Affa', kind: 'clash', who: ['joraga', 'jori', 'scion', 'drowner'], dur: 1.4, say: 'Elves and merfolk hold a wall against the brood. They will not hold it for long.',
      x: 'The wall consists of carts, doors and two boats. Behind it stand people who have never liked each other, and do now.', o: [
        { t: 'Climb onto the wall', d: 'A duel against two of the brood. You win a rare card and 110 gold more', do: { fight: ['scion', 'drowner'], rare: 1, bonus: 110, rep: 3 } },
        { t: 'Repair the wall', d: '15 food and a few hours. For 4 duels you begin with 8 more life', f: 15, w: 0.12, do: { m: 'You now know how a wall is supposed to feel.', rep: 1, bless: { n: 'Lessons of the Wall', x: '+8 life.', left: 4, do: { life: 8 } } } }], gone: 'The wall of Affa has held. They are already telling the story without you.' },
    { n: 'The Expedition Fair', kind: 'hop', s: 'tent', dur: 2.2, say: 'Outfitters are touring the land with ropes, hooks and big promises.',
      x: '“Ropes that hold! Maps that are true! Hooks with only one previous owner!” You may use every offer once as long as they are here.', o: [
        { t: 'Hire a guide', d: '45 gold. For 3 duels inside ruins you begin with 8 more life', g: 45, keep: 1, do: { m: 'He knows all the traps. Most of them personally.', bless: { n: 'A Kor Guide', x: '+8 life inside ruins, anchors and vaults.', left: 3, do: { life: 8, if: 'dun' } } } },
        { t: 'Buy finds without papers', d: '60 gold for one card, uncommon or better', g: 60, keep: 1, do: { m: '“It was already broken when I found it.”', card: [0, 5, 3, 0.3] } },
        { t: 'Rations for ten days', d: '20 gold for 35 food', g: 20, keep: 1, do: { m: 'It is dried baloth. It is always dried baloth.', food: 35 } }], gone: 'The outfitters have moved on to the next crowd.' }
  ],
  ravnica: [
    { n: 'The Prisoner Transport', kind: 'walk', who: ['sunhome', 'azorius', TRAVEL[2], 'ledev'], dur: 2.5, amb: ['thrill', 'rubble'], say: 'The Azorius are moving a prisoner across the city. Half the city wants him back.',
      x: 'Three officers, one man in chains, and he is the only one who is smiling. “We have been one guard short since breakfast,” says the arrester. “Sign here.”', o: [
        { t: 'Sign as an escort', d: 'Stay close until the next gate. His friends are waiting on the way', do: { esc: 1, m: 'You get a whistle. You are not allowed to use it.' } },
        { t: 'Talk to the prisoner', d: 'He knows a lot, and he loves to talk', do: { m: 'In ten minutes he tells you three secrets and one lie. You mark all four.', reveal: 4, xp: 10 } },
        { t: 'Free him', d: 'The Azorius will not like it', do: { fight: 'azorius', bonus: 170, rare: 1, rep: -1 } }],
      home: { m: 'Prisoner delivered, form stamped. You may choose something from the evidence room.', gold: 100, xp: 30, rep: 2, pick: [0, 2, 6, 0.6] }, gone: 'The transport has arrived. The man in chains was somebody else.' },
    { n: 'The Lazotep Tide', kind: 'grow', who: ['lazotep', 'butcher'], col: ['#2f5f9f', '#5fc0d8'], dur: 2.6, do: { foe: -4 }, zone: 'the Eternals are close, enemies begin with 4 more life', c: 'B', say: 'Eternals pour out of a portal, and the blue tide is taking street after street!',
      x: 'The portal hangs crooked between two houses. It hums, and every few heartbeats someone in blue metal steps out.', o: [
        { t: 'Close the portal', d: 'Two Eternals at once. You win a rare card and 130 gold more', do: { fight: ['butcher', 'lazotep'], rare: 1, bonus: 130, rep: 3 } },
        { t: 'Call the guilds together', d: 'Four guilds on your side are enough to close it', need: { guild: 4 }, do: { m: 'They come from all four sides and argue the whole time. The portal closes, probably out of shame.', xp: 60, gold: 120, rep: 3 } }], lose: 1, gone: 'The blue tide has flooded %1. %2 gives the orders there.' },
    { n: 'The Beacon Is Lit', kind: 'sky', dur: 0.8, tint: '#ffb347', do: { tok: TK.recruit }, zone: 'a 1/1 Soldier with haste fights at your side', say: 'The Interplanar Beacon is burning! Volunteers come from everywhere. Until it goes out, a Soldier with haste begins every duel at your side.', gone: 'The beacon has gone out.' },
    { n: 'Experiment Forty-Seven', kind: 'flee', who: ['weird'], dur: 1.3, say: 'Something made of water and lightning has escaped from the Izzet, and it leaves burning puddles.',
      x: 'You have it in a corner. It fizzes, turns red, then blue, and then into a very good copy of you, except for the sparks.', o: [
        { t: 'Bring it back', d: 'The Izzet pay well for things they don’t want to explain', do: { m: '“We were not missing anything,” they say, and pay 180 gold.', gold: 180 } },
        { t: 'Keep it', d: 'For 6 duels a 3/1 Elemental begins at your side', do: { m: 'It lives in your bottle now. You no longer drink from that bottle.', bless: { n: 'Number Forty-Seven', x: 'A 3/1 Elemental begins at your side.', left: 6, do: { tok: TK.elemental } } } },
        { t: 'Study it', d: 'With gloves', do: { p: [0.6, { m: 'You write down everything. Some of the notes are still smoking.', xp: 60 }, { m: 'It studies you, too.', bad: 1, fight: 'weird', bonus: 60 }] } }], gone: 'A bang, blue smoke, silence. Experiment forty-seven is finished.' },
    { n: 'The Corner of Tenth and Tin', kind: 'clash', who: ['boros', 'sunhome', 'gruul', 'rubble'], dur: 1.4, say: 'The Boros and the Gruul are fighting over a street corner.',
      x: 'The legion wants to defend the houses, the clans want to set them free. From being houses.', o: [
        { t: 'Hold the line with the Boros', d: 'You fight the Gruul. For 4 duels a 1/1 Soldier with haste begins at your side', do: { m: '“You! In the front!”', bless: { n: 'Honorary Legionnaire', x: 'A 1/1 Soldier with haste begins at your side.', left: 4, do: { tok: TK.recruit } }, fight: 'rubble', bonus: 80 } },
        { t: 'Smash with the Gruul', d: 'You fight the Boros. For 4 duels a 2/2 Wolf begins at your side', do: { m: 'They hand you a street lamp. It lies well in the hand.', bless: { n: 'Friend of the Clans', x: 'A 2/2 Wolf begins at your side.', left: 4, do: { tok: TK.wolf } }, fight: 'sunhome', bonus: 80 } },
        { t: 'Sell bandages', d: '10 food as an investment', f: 10, do: { m: 'Both sides pay. Both sides want a discount.', gold: 100, xp: 10 } }], gone: 'The corner is quiet. There is no corner anymore.' },
    { n: 'The Carnarium on Tour', kind: 'hop', s: 'stage', dur: 2.2, say: 'The Cult of Rakdos is touring the districts. Insurance not included.',
      x: '“Every act once per customer! That’s a promise, and also medical advice!”', o: [
        { t: 'The Wheel of Knives', d: 'Half of the volunteers become famous', keep: 1, do: { p: [0.5, { m: 'Not a scratch, and the hat is full: 90 gold.', gold: 90 }, { m: 'A haircut, and it costs 40 gold.', bad: 1, gold: -40 }] } },
        { t: 'Backstage pass', d: '50 gold for one card, uncommon or better', g: 50, keep: 1, do: { m: 'Someone has written on it. In red. You hope it is ink.', card: [0, 5, 2.5, 0.3] } },
        { t: 'A duel on the tightrope', d: 'It costs nothing if you lose, for 45 experience', keep: 1, do: { fight: 'thrill', free: 1, xp0: 45 } },
        { t: 'Something on a stick', d: '10 gold for 22 food', g: 10, keep: 1, do: { m: 'It is crunchy, and it sings.', food: 22 } }], gone: 'The Carnarium has left the district. So have most of the windows.' },
    { n: 'The Dimir Shadow', kind: 'hunt', who: ['dimir'], dur: 1.6, say: 'Someone has been walking three steps behind you, for days. Now it is two steps.',
      x: '“You were not supposed to turn around,” says the shadow and sounds almost disappointed. “I know your deck by heart. Shall we test it?”', o: [
        { t: 'Test it', d: 'You win a rare card and 130 gold more', do: { fight: 'dimir', rare: 1, bonus: 130 } },
        { t: 'Hire the shadow', d: '90 gold. For 4 duels enemies begin with 9 less life', g: 90, do: { m: '“They will not see me either,” it says. You can no longer see it yourself.', bless: { n: 'Two Steps Ahead', x: 'Enemies begin with 9 less life.', left: 4, do: { foe: 9 } } } },
        { t: 'Ask what it has written down', d: 'Six out of ten times it is vain enough', do: { p: [0.6, { m: 'It lets you read. You play better than you thought, and worse than you say.', xp: 50 }, { m: '“That is confidential.”', bad: 1, fight: 'dimir' }] } }], gone: 'Your shadow is only a shadow again.' },
    { n: 'The Parhelion Falls', kind: 'fall', s: 'machine', dur: 2, turn: 0.7, say: 'The Parhelion, the flying fortress of the Boros, crashes into the city!',
      x: 'Half an angel’s fortress lies across four streets. Bells ring somewhere inside it, and somebody knocks from within.', o: [
        { t: 'Pull out the crew', d: 'It takes hours. For 5 duels two 1/1 Soldiers with haste begin at your side', w: 0.12, do: { m: 'Forty people, one griffin and one very angry cook.', rep: 2, bless: { n: 'Crew of the Parhelion', x: 'Two 1/1 Soldiers with haste begin at your side.', left: 5, do: [{ tok: TK.recruit }, { tok: TK.recruit }] } } },
        { t: 'Climb to the armory', d: 'It creaks', do: { p: [0.65, { m: 'The best cabinet is still locked. The wall next to it is missing.', pick: [0, 0, 5, 1] }, { m: 'The floor gives way. You land softly, on someone’s fruit stand, and pay for it.', bad: 1, gold: -60 }] } }],
      late: { say: 'Looters have taken over the wreck of the Parhelion.', x: 'The crew is out, the looters are in. Two gangs share the armory and do not share your opinion about it.', o: [
        { t: 'Clear the wreck', d: 'A duel against two opponents. You win a rare card and 120 gold more', do: { fight: ['tin', 'gruul'], rare: 1, bonus: 120 } },
        { t: 'Buy something back', d: '70 gold', g: 70, do: { m: 'Hardly dented.', card: [0, 2, 5, 0.5] } }] }, gone: 'The Boros have towed the Parhelion away.' },
    { n: 'The Swarm above the Roofs', kind: 'over', who: ['locust'], dur: 2.4, say: 'The Locust God is flying over the city. The sky buzzes.',
      x: 'It gets dark, and it gets loud. What falls down from the swarm crawls on.', o: [
        { t: 'Hide under a cart', d: 'Whoever lies still sees the most', do: { m: 'You see where it comes from and where it wants to go.', reveal: 4, xp: 20 } },
        { t: 'Catch some of them', d: 'For 4 duels a 1/1 flying Thopter begins at your side. Close enough', do: { m: 'In a jar with holes. The tinker on the corner gives them little hats.', bless: { n: 'Locusts with Hats', x: 'A 1/1 flying Thopter begins at your side.', left: 4, do: { tok: TK.thopter } } } }],
      late: { say: 'The Locust God has landed and is eating a park.', x: 'What was a park this morning is now a god that chews.', o: [
        { t: 'Fight the god', d: 'It begins with 5 more life. You win a rare card and 220 gold more', do: { fight: 'locust', life0: 5, rare: 1, bonus: 220 } },
        { t: 'Smoke the swarm out', d: '30 food as fuel', f: 30, do: { m: 'They do not like it. Neither do the neighbors, but they thank you.', xp: 45, rep: 3 } }] }, gone: 'The swarm has flown on.' }
  ],
  innistrad: [
    { n: 'The Pilgrims with Lanterns', kind: 'walk', who: ['cathar', TRAVEL[1], TRAVEL[3], 'pilgrim'], dur: 2.5, amb: ['ghoul', 'voldaren'], say: 'Pilgrims are walking through the night, each of them with a lantern. Two lanterns have already gone out.',
      x: 'They pray quietly so that nothing hears them. It would help if they didn’t have bells on their staffs.', o: [
        { t: 'Walk with them', d: 'Stay close until the next village. Something smells the candles', do: { esc: 1, m: 'You get a lantern. It is one of the two.' } },
        { t: 'Light the lanterns again', d: '8 food as lamp oil. For 4 duels at night enemies begin with 7 less life', f: 8, do: { m: '“Carry one as well,” says the oldest of them.', bless: { n: 'A Pilgrim’s Lantern', x: 'At night, enemies begin with 7 less life.', left: 4, do: { foe: 7, if: 'night' } } } }],
      home: { m: 'All lanterns are burning. The priest gives you a heart shard.', life: 1, gold: 70, xp: 30, rep: 3 }, gone: 'The pilgrims have arrived. They don’t talk about the way.' },
    { n: 'The Blood Moon', kind: 'sky', dur: 0.8, dark: 1, tint: '#d8203a', do: { tok: TK.wolf }, who: ['wolves', 'mayor', 'voldaren'], zone: 'it is night, and a 2/2 Wolf fights at your side', say: 'A red moon rises, no matter what time it is. Everything that howls is awake. Until it sets, a 2/2 Wolf begins every duel at your side.', gone: 'The red moon has set. The birds are confused.' },
    { n: 'The Twisted Stones', kind: 'grow', who: ['skaab', 'grimgrin'], s: 'altar', col: ['#5a3f6a', '#8f6aa0'], dur: 2.6, do: { life: -4 }, zone: 'your thoughts wander, you begin duels with 4 less life', c: 'U', say: 'The cryptoliths are humming, and the land around them is growing tentacles.',
      x: 'Everything around the stones is bent toward the sea: trees, fences, people. In the middle someone is still working on it.', o: [
        { t: 'Topple the stones', d: 'Its guard begins with 5 more life. You win a rare card and 120 gold more', do: { fight: 'skaab', life0: 5, rare: 1, bonus: 120, rep: 2 } },
        { t: 'Read what is carved into them', d: 'You will not be able to forget it', do: { p: [0.6, { m: 'You understand the pattern. That is a clue, and a reason not to sleep.', clue: 1, xp: 45 }, { m: 'The pattern understands you.', bad: 1, life: -1, xp: 45 }] } }], lose: 1, gone: 'The humming has reached %1. The people there now work for %2.' },
    { n: 'The Runaway Groom', kind: 'flee', who: ['stromkirk'], dur: 1.3, say: 'A vampire in a wedding suit runs across the field with his shoes in his hand.',
      x: '“Please,” he gasps. “I have been engaged to her for six hundred years. I just want to see the sea once.”', o: [
        { t: 'Bring him back to the wedding', d: 'The bride pays 190 gold. She does not look happy either', do: { m: 'The organ starts playing. He looks back at you the whole time.', gold: 190 } },
        { t: 'Show him the way to the sea', d: 'He gives you the wedding gift', do: { m: '“It was meant for her. She would have thrown it at me.”', pick: [0, 0, 5, 1] } },
        { t: 'Question him', d: 'He was at the ball that night', do: { m: 'He saw who went into the garden. And who came back.', clue: 1, xp: 25 } }], gone: 'Bells in the distance. The groom has been found.' },
    { n: 'The Hunter in the Mist', kind: 'hunt', who: ['hunter'], dur: 1.6, say: 'A shot in the fog, and your hat has a hole. Someone thinks you are a werewolf.',
      x: '“Show me your palms!” says a voice behind a crossbow. “No hair? Then you have shaved. That’s what they do.”', o: [
        { t: 'Disarm the hunter', d: 'You win a rare card and 90 gold more', do: { fight: 'hunter', rare: 1, bonus: 90 } },
        { t: 'Bite into the silver coin', d: '20 gold. It proves everything', g: 20, do: { m: 'The hunter is terribly embarrassed. For 4 duels you begin with 7 more life, and a new hat.', bless: { n: 'The Hunter’s Hat', x: '+7 life.', left: 4, do: { life: 7 } } } },
        { t: 'Hunt together tonight', d: 'A duel against a pack of werewolves, with 140 gold more', need: { night: 1 }, do: { fight: 'wolves', bonus: 140, xp: 20 } }], gone: 'The fog lifts. The hunter is aiming at a tree.' },
    { n: 'Angels Above, Devils Below', kind: 'clash', who: ['flight', 'cathar', 'devil', 'sorcerer'], dur: 1.4, say: 'Light and fire over the hills. An angel is fighting against a whole pit of devils.',
      x: 'She has one wing in bandages and no intention of stopping. The devils find it hilarious.', o: [
        { t: 'Fight for the angel', d: 'A duel against two opponents. For 4 duels a 1/1 flying Spirit begins at your side', do: { m: '“Behind me,” she says. Then: “Beside me.”', rep: 2, bless: { n: 'A Feather of Light', x: 'A 1/1 flying Spirit begins at your side.', left: 4, do: { tok: TK.spirit } }, fight: ['sorcerer', 'devil'], bonus: 100 } },
        { t: 'Fight for the devils', d: 'They pay in advance: 200 gold. The church will hear about it', do: { m: 'The coins are hot.', gold: 200, rep: -3, fight: 'flight' } }], gone: 'The fire is out. A few feathers lie in the grass, and a lot of horns.' },
    { n: 'The Harvesttide Festival', kind: 'hop', s: 'scarecrow', dur: 2.2, say: 'Harvesttide! The festival moves from village to village, with witches, pumpkins and very high fires.',
      x: 'Children in masks, adults in better masks. “Everything once, and nothing after midnight!”', o: [
        { t: 'Bob for apples', d: 'There is something else in the barrel as well', keep: 1, do: { p: [0.7, { m: 'You win 25 food and applause.', food: 25 }, { m: 'It was not an apple. It keeps 25 gold.', bad: 1, gold: -25 }] } },
        { t: 'Have a mask made', d: '40 gold. For 4 duels enemies begin with 7 less life', g: 40, keep: 1, do: { m: 'You look into a mirror and apologize.', bless: { n: 'Harvesttide Mask', x: 'Enemies begin with 7 less life.', left: 4, do: { foe: 7 } } } },
        { t: 'The witches’ lottery', d: '50 gold for one card, uncommon or better', g: 50, keep: 1, do: { m: 'She pulls it out of a pumpkin.', card: [0, 5, 2.5, 0.3] } },
        { t: 'Listen to the gossip', d: 'It takes a while', w: 0.06, keep: 1, do: { m: 'Seven rumors, and one of them is true.', clue: 1 } }], gone: 'The fires of Harvesttide have burned down.' },
    { n: 'An Angel Without Reason', kind: 'over', who: ['flight'], dur: 2.4, say: 'An angel circles over the land. She sings, and nobody dares to look up.',
      x: 'The song has no words anymore. It is beautiful, and it is wrong.', o: [
        { t: 'Sing along', d: 'White magic remembers the words', need: { c: 'W' }, do: { m: 'For one verse she remembers it, too, and leaves you a heart shard.', life: 1, xp: 30 } },
        { t: 'Plug your ears and take notes', d: 'It is about someone', do: { m: 'She sings a name. It is on your list.', clue: 1, xp: 15 } }],
      late: { say: 'The angel has landed. She stands in a field and does not move.', x: 'She stands in the rain although it isn’t raining. When she hears your steps, she raises her blade.', o: [
        { t: 'End her suffering', d: 'She begins with 5 more life. You win a rare card and 180 gold more', do: { fight: 'flight', life0: 5, rare: 1, bonus: 180 } },
        { t: 'Sit down next to her', d: 'It takes until evening. Six out of ten times, nothing bad happens', w: 0.2, do: { p: [0.6, { m: 'When you look up, she is gone. In the grass lies something that shines.', card: [0, 0, 5, 1], xp: 20 }, { m: 'She has noticed that you are breathing.', bad: 1, fight: 'flight' }] } }] }, gone: 'The song has stopped. That is not better.' },
    { n: 'A Coffin on the Road', kind: 'stay', s: 'coffin', dur: 2, turn: 0.6, say: 'A coffin stands in the middle of the road, with a bow on it.',
      x: 'Expensive wood, silver handles, and a card: “For the happy couple.” Something inside is humming the wedding march.', o: [
        { t: 'Deliver it', d: 'There is an address on it. 110 gold', do: { m: 'The butler signs, pays, and advises you to leave quickly.', gold: 110, xp: 15 } },
        { t: 'Nail it shut', d: 'With silver', g: 25, do: { m: 'The humming becomes angry, and then silent. The next village sleeps well.', rep: 2, xp: 40 } },
        { t: 'Open it', d: 'It is a gift, after all', do: { p: [0.5, { m: 'Wedding gifts, up to the edge! And a very small, very offended bat.', pick: [0, 0, 5, 0.8] }, { m: 'It was not a gift. It was the guest.', bad: 1, fight: 'voldaren', bonus: 80 }] } }],
      late: { say: 'The coffin on the road is open. And empty.', x: 'The lid lies in the grass. The footprints lead once around you and end behind your back.', o: [
        { t: 'Turn around', d: 'You win a rare card and 100 gold more', do: { fight: 'voldaren', rare: 1, bonus: 100 } },
        { t: 'Lie down in it yourself', d: 'Nobody looks there. It takes until dawn', w: 'dawn', do: { m: 'Surprisingly comfortable. You find a letter in the pillow.', clue: 1, food: 5 } }] }, gone: 'Somebody has taken the coffin away.' }
  ],
  phyrexia: [
    { n: 'The Column of the Uncompleated', kind: 'walk', who: ['auriok', TRAVEL[2], 'sylvok', TRAVEL[1]], dur: 2.5, amb: ['furnace', 'swarm'], say: 'A column of Mirrans is trying to reach the next camp. They are walking without light.',
      x: 'They have painted their armor black and wrapped their feet in cloth. “If you hear singing, run,” whispers the Auriok at the front. “If you can sing along, run away from us.”', o: [
        { t: 'Cover the column', d: 'Stay close until the next camp. They are being followed', do: { esc: 1, m: 'She puts a cloth in your hand. For your feet.' } },
        { t: 'Trade in the dark', d: '30 gold. Washes out 2 poison counters', g: 30, do: { m: 'A drop of Halo on the tongue. For a moment you can see all of them.', oil: -2 } }],
      home: { m: 'Nobody was left behind. The camp shares what it has with you.', rep: 3, xp: 35, oil: -1, gold: 60, pick: [0, 2, 6, 0.6] }, gone: 'The column has reached the camp. Three pairs of cloth were left over.' },
    { n: 'The Oil Rises', kind: 'grow', who: ['swarm', 'migloz'], s: 'oil', col: ['#141a14', '#2f5a3a'], dur: 2.6, do: { foe: -4 }, zone: 'the oil thinks with them, enemies begin with 4 more life', c: 'G', say: 'Black oil is welling out of the ground. It is looking for something.',
      x: 'A spring of oil, and it flows uphill. When you step closer, it forms your face and tries to smile.', o: [
        { t: 'Close the spring', d: 'What guards it begins with 5 more life. You win a rare card and 130 gold more', do: { fight: 'migloz', life0: 5, rare: 1, bonus: 130, rep: 3 } },
        { t: 'Set it on fire', d: '25 food as fuel. The smoke gives you 1 poison counter', f: 25, do: { m: 'It screams in a voice that you know.', oil: 1, xp: 55, rep: 3 } }], lose: 1, gone: 'The oil has reached %1. %2 calls it progress.' },
    { n: 'Five Suns in One Line', kind: 'sky', dur: 0.8, tint: '#fff0a0', do: { land: 1 }, zone: 'you begin duels with an additional land', say: 'The five suns of Mirrodin stand in one line, and for a few hours it is truly light. Until they part, you begin every duel with an additional land.', gone: 'The suns drift apart. The sheen of oil returns.' },
    { n: 'Migloz Has Your Scent', kind: 'hunt', who: ['migloz'], dur: 1.7, say: 'Something large is breaking through the copper undergrowth, exactly along your tracks.',
      x: 'Horns, plates, and very small, very interested eyes. The hunter maze has sent its best nose.', o: [
        { t: 'Take the horns', d: 'You win a rare card and 130 gold more', do: { fight: 'migloz', rare: 1, bonus: 130 } },
        { t: 'Rub yourself with oil', d: '1 poison counter. For 4 duels enemies begin with 2 poison counters', do: { m: 'It sniffs, snorts and takes you for a colleague.', oil: 1, bless: { n: 'Smells Like Family', x: 'Enemies begin with 2 poison counters.', left: 4, do: { venom: 2 } } } },
        { t: 'Climb a mycosynth pillar', d: 'It can wait longer than you. Probably', w: 0.12, do: { p: [0.6, { m: 'From up there you can see a lot of the sphere, and finally its back.', reveal: 4, xp: 25 }, { m: 'It eats the pillar.', bad: 1, fight: 'migloz' }] } }], gone: 'The undergrowth is quiet again. Migloz has found someone who runs louder.' },
    { n: 'Slobad Has a Plan', kind: 'flee', who: ['slobad'], dur: 1.3, say: 'A goblin with a bag full of gears sees you, cries “Not again, huh?” and runs.',
      x: '“You not Phyrexian? Huh! Why you not say that? Slobad run whole way for nothing, huh?”', o: [
        { t: 'Hear his plan', d: 'For 5 duels a 3/3 Golem begins at your side', do: { m: '“Slobad build. You stand next to it and look important, huh?”', bless: { n: 'Slobad’s Golem', x: 'A 3/3 Golem begins at your side.', left: 5, do: { tok: TK.golem } } } },
        { t: 'Look into the bag', d: 'He has picked up a lot on the way', do: { m: '“One! You take ONE, huh?”', pick: [0, 2, 6, 0.6] } },
        { t: 'Bring him to the resistance', d: 'They have been missing him', do: { m: 'Koth lifts him up. “Down! Put Slobad down, huh!”', rep: 3, gold: 80, xp: 20 } }], gone: 'Far away you hear: “Slobad win again, huh!”' },
    { n: 'Furnace Against Choir', kind: 'clash', who: ['solphim', 'furnace', 'legion', 'acolyte'], dur: 1.4, say: 'Phyrexians are fighting Phyrexians! The Quiet Furnace has become loud.',
      x: 'Red against white, glowing iron against porcelain. Neither side has faces, but you can tell who is angry.', o: [
        { t: 'Help the furnace', d: 'You fight the legion. For 4 duels a 2/2 Rebel begins at your side', do: { m: 'A nod. In the furnace layer that is a speech.', bless: { n: 'Furnace Rebel', x: 'A 2/2 Rebel begins at your side.', left: 4, do: { tok: TK.rebel } }, fight: 'legion', bonus: 90 } },
        { t: 'Attack whoever wins', d: 'A duel against two opponents. You win a rare card and 130 gold more', do: { fight: ['furnace', 'acolyte'], rare: 1, bonus: 130 } },
        { t: 'Collect the parts', d: 'The camp can use everything', do: { m: 'Four arms, eleven gears and one sentence that a head was still saying.', gold: 85, rep: 1, xp: 10 } }], gone: 'The furnace is quiet again.' },
    { n: 'Skithiryx Over the Dross', kind: 'over', who: ['skithiryx'], dur: 2.4, say: 'The Blight Dragon has left the Dross Pits. Whatever it flies over stops growing.',
      x: 'Drops fall from its wings, and where they land the metal goes soft.', o: [
        { t: 'Catch a drop', d: '1 poison counter. For 4 duels enemies begin with 2 poison counters', do: { m: 'In glass. Then in thicker glass.', oil: 1, bless: { n: 'A Drop of Blight', x: 'Enemies begin with 2 poison counters.', left: 4, do: { venom: 2 } } } },
        { t: 'Track its flight', d: 'It always flies along the same line', do: { m: 'The camps will want to know this.', reveal: 3, rep: 1, xp: 25 } }],
      late: { say: 'Skithiryx has landed and is brooding on a hill of bones.', x: 'It cannot sleep. It has never learned how. It watches you with everything it has.', o: [
        { t: 'Attack the Blight Dragon', d: 'You win a rare card and 230 gold more', do: { fight: 'skithiryx', rare: 1, bonus: 230 } },
        { t: 'Steal from the hill', d: 'Quietly. Half of all thieves are not heard', do: { p: [0.5, { m: 'Between the ribs lies a card that is still clean.', card: [0, 0, 5, 1] }, { m: 'One bone rolls. Then all of them.', bad: 1, fight: 'skithiryx' }] } }] }, gone: 'Skithiryx has gone back to its pits.' },
    { n: 'A Splinter of Another World', kind: 'fall', s: 'portal', dur: 2, turn: 0.7, say: 'The sky tears open, and a piece of another plane falls out of it!',
      x: 'A disk of real earth, with grass, three daisies and a bewildered sheep. It smells like home. Whose home, you can’t say.', o: [
        { t: 'Lie down in the grass', d: 'Washes out 3 poison counters', do: { m: 'You had forgotten that the ground can be soft.', oil: -3, xp: 10 } },
        { t: 'Take the earth with you', d: 'For 6 duels you begin with an additional land', do: { m: 'The sheep insists on coming along for a while.', bless: { n: 'A Bag of Real Earth', x: 'You begin with an additional basic land from your library.', left: 6, do: { land: 1 } } } },
        { t: 'Reach through the tear', d: 'It is closing', do: { p: [0.6, { m: 'You get hold of something and pull.', pick: [0, 0, 5, 1] }, { m: 'Something gets hold of you and pulls.', bad: 1, fight: 'brudi', bonus: 70 }] } }],
      late: { say: 'The Gitaxians have fenced in the splinter and are measuring the grass.', x: 'They have numbered the daisies. The sheep has a number, too, and looks offended.', o: [
        { t: 'Free the sheep', d: 'You win a rare card and 110 gold more', do: { fight: 'gitaxian', rare: 1, bonus: 110, rep: 1 } },
        { t: 'Read their notes', d: '“Specimen: soft. Purpose: unknown.”', do: { m: 'You correct a few things. They will be confused for years.', xp: 45 } }] }, gone: 'The grass has turned to metal, blade by blade.' },
    { n: 'The Market Without Light', kind: 'hop', s: 'boat', dur: 2.2, say: 'The resistance is holding a market. It never stays in one place for long.',
      x: 'You feel your way from stall to stall. Nobody has a name here, and everything is there only once.', o: [
        { t: 'A glass of Halo', d: '40 gold. Washes out 3 poison counters', g: 40, keep: 1, do: { m: 'It burns, but in the right place.', oil: -3 } },
        { t: 'Contraband', d: '55 gold for one card, uncommon or better', g: 55, keep: 1, do: { m: '“From the time when there was still a sky,” whispers someone.', card: [0, 5, 3, 0.3] } },
        { t: 'A myr that nobody wants', d: '50 gold. For 6 duels a 1/1 Myr begins at your side', g: 50, keep: 1, do: { m: 'It beeps. That costs nothing extra.', bless: { n: 'Unwanted Myr', x: 'A 1/1 Myr begins at your side.', left: 6, do: { tok: TK.myr } } } },
        { t: 'Warm soup', d: '10 gold for 25 food', g: 10, keep: 1, do: { m: 'Don’t ask. It is warm.', food: 25 } }], gone: 'The market has gone dark, as if it had never been there.' }
  ]
};
const HAPAT = EV0.length + 8; // their place in EV
const hapKind = h => HAPS[ST.id][h.h];
const hapTime = () => SV.day + SV.t;
const hapsOn = () => (SV?.haps || []).filter(h => !SV.ev['h' + h.u]);
const hapOf = p => (typeof p?.i === 'string' && SV.haps?.find(h => 'h' + h.u === p.i)) || null;
const hapSky = () => hapsOn().map(hapKind).find(H => H.kind === 'sky');
const hapSize = h => Math.min(9, 3 + (hapTime() - h.t0) * 2.6);
const hapZone = (x = SV.pos[0], y = SV.pos[1]) => (SV.dun ? null : hapsOn().find(h => hapKind(h).kind === 'grow' && Math.hypot(h.x + 0.5 - x, (h.y + 0.5 - y) * 1.15) < hapSize(h)));
// what they do to a duel; see boonParts()
const hapParts = () => (!SV?.haps?.length ? [] : [hapSky(), ...[hapZone()].filter(Boolean).map(hapKind)].filter(H => H?.do).map(H => [{ n: H.n, do: H.do }, 1]));
const hapLook = w => (typeof w === 'string' ? (w.startsWith('walk-') ? WALK[w.slice(5)].foe : foeOf(w)).look : w);
const paths = new Map();
let hapFlash = -9;

// a new event begins. at: a certain one, for tests
function hapStart(at) {
  const L = HAPS[ST.id], on = hapsOn(), seen = (SV.hapseen ??= []), r = C.rng(C.hash(SV.seed + 'hap' + (SV.hapn ??= 0)));
  // every kind once before one comes back, and never two of the same way at once
  const fit = L.map((H, i) => i).filter(i => !on.some(h => hapKind(h).kind === L[i].kind) && !(L[i].lose && SV.day < 4) && !(['hunt', 'grow'].includes(L[i].kind) && SV.wins < 3));
  let I = at != null ? [at] : fit.filter(i => !seen.includes(i));
  if (!I.length && L.every((H, i) => seen.includes(i) || !fit.includes(i))) I = fit.filter(i => !seen.slice(-5).includes(i));
  if (!I.length) return null;
  const i = r.pick(I), H = L[i], [px, py] = SV.pos, d = q => Math.hypot(q.x - px, q.y - py), h = { u: SV.hapn, h: i, t0: hapTime(), till: hapTime() + H.dur, dir: 0, did: [] };
  const spots = (a, b) => { const T = W0.spots.filter(q => !SV.evon.some(e => e.s === q.s && !SV.ev[e.id]) && !on.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 10)), M = T.filter(q => d(q) >= a && d(q) <= b); return M.length ? r.pick(M) : T.sort((x, y) => Math.abs(d(x) - a) - Math.abs(d(y) - a))[0]; };
  if (H.kind === 'walk') {
    const T = W0.sites.filter(s => s.type === 'town' && !SV.held[s.id]), A = T.filter(s => d(s) > 8 && d(s) < 150), a = A.length ? r.pick(A) : T.sort((x, y) => d(x) - d(y))[0], B_ = T.filter(s => s !== a && Math.hypot(s.x - a.x, s.y - a.y) > 40 && Math.hypot(s.x - a.x, s.y - a.y) < 170);
    if (!a || !B_.length) return null;
    Object.assign(h, { a: a.id, b: r.pick(B_).id, go: 6, amb: 0, x: a.x, y: a.y, c: a.c });
  } else if (H.kind !== 'sky') {
    const q = H.kind === 'flee' ? spots(9, 32) : H.kind === 'hunt' ? spots(20, 42) : H.kind === 'grow' ? spots(26, 75) : spots(16, 60);
    if (!q) return null;
    Object.assign(h, { x: q.x, y: q.y, c: q.c });
    if (H.kind === 'over') { const a = r() * 6.283; h.to = [q.x, q.y]; h.x = q.x + Math.cos(a) * 46; h.y = q.y + Math.sin(a) * 46; }
  }
  SV.hapn++;
  SV.haps = [...on, h];
  seen.push(i);
  if (H.take) { h.took = Math.min(H.take, SV.gold); SV.gold -= h.took; }
  if (H.kind === 'fall') hapFlash = clock;
  toast(H.say, H.kind === 'grow' || H.kind === 'hunt' || H.take ? 'bad' : 'good');
  SND.fx(H.kind === 'hunt' || H.kind === 'grow' ? 'alert' : 'magic');
  chron(`${H.say}`);
  save();
  return h;
}
// time is up
function hapGone(h) {
  const H = hapKind(h);
  SV.ev['h' + h.u] = 1;
  let t = H.gone;
  if (H.lose) {
    // the nearest free town falls, if a lord is left who could want it
    const s = W0.sites.filter(s => s.type === 'town' && !SV.held[s.id] && s.id !== SV.home).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0], l = LORDS.find(l => l.c === h.c && !SV.lords[l.c]) || LORDS.find(l => !SV.lords[l.c]);
    if (s && l) { SV.held[s.id] = l.c; t = t.replace('%1', s.name).replace('%2', l.n); } else t = `${H.n} has passed by itself.`;
  }
  toast(t, H.lose ? 'bad' : '');
  chron(t);
  save();
}
function hapTick(dt) {
  const now = hapTime();
  SV.hapat ??= now + 0.3;
  if (SV.haps?.length) SV.haps = hapsOn();
  if (now >= SV.hapat) {
    const n = hapsOn().length;
    if (n < 2 && !P) { const again = (SV.hapseen || []).length >= HAPS[ST.id].length; hapStart(); SV.hapat = now + (again ? 1.8 : 0.8) + Math.random() * 0.7; } else SV.hapat = now + 0.25;
  }
  for (const h of hapsOn()) {
    const H = hapKind(h), k = H.kind;
    if (now >= h.till && !h.with) { hapGone(h); continue; }
    if (H.turn && !h.late && now - h.t0 >= H.turn) { h.late = 1; h.skip = 0; toast(H.late.say, 'bad'); }
    if (k === 'sky') continue;
    const d = Math.hypot(h.x + 0.5 - me.x, h.y + 0.7 - me.y);
    h.moving = 0;
    if (k === 'walk') {
      const way = hapWay(h);
      if (!way.length) { hapGone(h); continue; }
      if (h.with && d > 34) { SV.ev['h' + h.u] = 1; toast(`You have lost sight of them. ${H.gone}`, 'bad'); continue; }
      if (h.with ? d < 7 : !(d < 1.8 && !h.skip)) { h.go += dt * (h.with ? 3.9 : 1.5); h.moving = 1; }
      const [x, y] = way[Math.min(way.length - 1, Math.floor(h.go))];
      h.x = x - 0.5; h.y = y - 0.7;
      // someone is waiting on the way
      if (h.with && h.amb < H.amb.length && h.go > (way.length * (h.amb + 1)) / (H.amb.length + 1)) { toast('An ambush!', 'bad'); SND.fx('alert'); return duel({ kind: 'event', foes: [H.amb[h.amb]], hold: 'h' + h.u, bonus: 20 }); }
      if (h.go >= way.length - 4) { if (h.with) return evDo({ k: 'event', i: 'h' + h.u, n: 5, e: { id: 'h' + h.u, k: HAPAT + h.h, c: h.c } }, H.home); hapGone(h); continue; }
    } else if (k === 'over' && !h.late) {
      const [tx, ty] = h.to, l = Math.hypot(tx - h.x, ty - h.y);
      if (l < 0.3) { h.late = 1; h.skip = 0; h.till = Math.max(h.till, now + 1); toast(H.late.say, 'bad'); } else { h.flip = tx < h.x; h.moving = 1; h.x += ((tx - h.x) / l) * 1.7 * dt; h.y += ((ty - h.y) / l) * 1.7 * dt; }
    } else if ((k === 'flee' && d < 8.5) || (k === 'hunt' && !grace && !h.skip && d < 60)) {
      const s = k === 'hunt' ? (H.slow ? 2.9 : 3.7) : 4.1 + Math.sin(clock * 0.9) * 0.9, o = { x: h.x + 0.5, y: h.y + 0.7 }, x0 = o.x, y0 = o.y;
      let a = Math.atan2(me.y - o.y, me.x - o.x) + (k === 'flee' ? Math.PI : 0) + h.dir;
      // far away the hunter comes over any ground, nobody sees how
      if (k === 'hunt' && d > 15) o.x += Math.cos(a) * s * dt, o.y += Math.sin(a) * s * dt;
      else slide(o, Math.cos(a) * s * dt, Math.sin(a) * s * dt);
      if (Math.hypot(o.x - x0, o.y - y0) < s * dt * 0.45) h.dir += (h.side ??= Math.random() < 0.5 ? 1 : -1) * dt * 5; else if (Math.abs(h.dir) > 0.02) h.dir *= 1 - dt * 0.8;
      if (Math.abs(h.dir) > 6.3) h.dir = 0, h.side *= -1;
      if (Math.abs(o.x - x0) > 0.004) h.flip = o.x < x0;
      h.x = o.x - 0.5; h.y = o.y - 0.7; h.moving = 1;
    } else if (k === 'hop' && now - (h.hop ?? h.t0) > 0.55 && d > 9) {
      const T = W0.spots.filter(q => Math.hypot(q.x - h.x, q.y - h.y) > 12 && Math.hypot(q.x - me.x, q.y - me.y) > 12 && Math.hypot(q.x - me.x, q.y - me.y) < 110 && !W0.events.some(e => e.s === q.s) && !hapsOn().some(o => o !== h && Math.hypot(o.x - q.x, o.y - q.y) < 8)), q = T[Math.floor(Math.random() * T.length)];
      h.hop = now;
      if (q) { h.x = q.x; h.y = q.y; h.c = q.c; toast(`${H.n} has moved on. It is now near ${hapNear(h).name}.`); }
    }
    const e = Math.hypot(h.x + 0.5 - me.x, h.y + 0.7 - me.y);
    if (h.skip && e > 3.5) h.skip = 0;
    if (!h.with && !h.skip && !P && e < (k === 'over' && !h.late ? 2.2 : k === 'hunt' || k === 'flee' ? 1 : 1.15)) { h.skip = 1; return hapOpen(h); }
  }
}
const hapWay = h => { if (!paths.has(h.a + h.b + SV.seed)) paths.set(h.a + h.b + SV.seed, WORLD.route(W0, siteOf(h.a), siteOf(h.b))); return paths.get(h.a + h.b + SV.seed); };
const hapNear = h => W0.sites.filter(s => s.type === 'town').sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
function hapOpen(h) {
  const H = hapKind(h);
  evOpen({ id: 'h' + h.u, k: HAPAT + h.h, c: h.c }, h.late ? { x: H.late.x, o: H.late.o } : null);
}
// after a duel that belongs to one of them: whoever loses may try again while it lasts, an escort only goes on after a victory
function hapDuel(res, d) {
  const h = d.hold && SV.haps?.find(h => 'h' + h.u === d.hold);
  if (!h) return;
  if (h.with && res.win) { h.amb++; delete SV.ev[d.hold]; res.note = 'The road is free again. They are waiting for you to go on.'; } else if (h.with && !res.draw) { SV.ev[d.hold] = 1; toast(hapKind(h).n + ': without you they had to turn back.', 'bad'); } else if (!res.win && !d.free) { delete SV.ev[d.hold]; h.skip = 1; }
}

// ---------- how they look ----------
const hapScenes = () => (SV.dun ? [] : hapsOn().filter(h => hapKind(h).s).map(h => ({ x: h.x, y: h.y, k: HAPAT + h.h })));
const hapZones = () => (SV.dun ? [] : hapsOn().filter(h => hapKind(h).kind === 'grow').map(h => ({ x: h.x, y: h.y, r: hapSize(h), col: hapKind(h).col })));
function hapActors() {
  if (SV.dun) return [];
  const out = [];
  for (const h of hapsOn()) {
    const H = hapKind(h), k = H.kind;
    if (!H.who || k === 'sky' || Math.hypot(h.x - me.x, h.y - me.y) > 30) continue;
    const add = (i, x, y, o) => out.push({ x, y, look: hapLook(H.who[i]), face: 'r', seed: h.u * 13 + i * 7, ...o });
    if (k === 'walk') {
      const way = hapWay(h);
      H.who.forEach((w, i) => { const at = Math.max(0, h.go - i * 1.25), a = way[Math.min(way.length - 1, Math.floor(at))], b = way[Math.min(way.length - 1, Math.floor(at) + 1)], f = at % 1; add(i, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, { walk: !!h.moving, flip: b[0] < a[0] }); });
    } else if (k === 'clash') H.who.forEach((w, i) => { const L = i < H.who.length / 2, p = Math.sin(clock * 2.3 + i * 1.7); add(i, h.x + 0.5 + (L ? -1 : 1) * (1.15 + (i % 2) * 1.2 + p * 0.3), h.y + 0.7 + (i % 2 ? 0.75 : -0.35), { flip: !L, walk: Math.abs(p) < 0.8, hunt: 1 }); });
    else if (k === 'grow') H.who.forEach((w, i) => add(i, h.x + 0.5 + (i ? 1.7 : -1.6), h.y + 1, { flip: !!i }));
    else H.who.forEach((w, i) => add(i, h.x + 0.5 + i * 1.1, h.y + 0.7 + i * 0.3, { walk: !!h.moving, flip: h.flip, hunt: k === 'hunt', high: k === 'over' && !h.late ? 2.6 : 0 }));
  }
  return out;
}
const hapWind = (dx, dy) => (Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'north' : 'south') : '') + (Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'west' : 'east') : '');
const hapLeft = h => { const n = Math.max(1, Math.ceil((h.till - hapTime()) * 24)); return n > 36 ? `${Math.ceil(n / 24)} days left` : `${n} hour${n > 1 ? 's' : ''} left`; };
// one line each for the corner of the screen and the journal
const hapLines = () => hapsOn().map(h => {
  const H = hapKind(h), dx = h.x + 0.5 - SV.pos[0], dy = h.y + 0.5 - SV.pos[1];
  const where = H.kind === 'sky' ? H.zone : h.with ? `on the way to ${siteOf(h.b).name}, stay close` : Math.hypot(dx, dy) < 6 ? 'right here' : `${Math.round(Math.hypot(dx, dy) / 5) * 5} steps ${hapWind(dx, dy)}`;
  return `<div class="hap"><b>${H.n}</b> ${where}${h.with ? '' : `, ${hapLeft(h)}`}</div>`;
}).join('') + (hapZone() ? `<div class="hap bad">${hapKind(hapZone()).zone}</div>` : '');
// over the finished picture: colour of the sky, the falling star, names and pointers
function hapPaint(X, w, h_, label, c) {
  const S_ = hapSky(), f = clock - hapFlash;
  if (S_ && !SV.dun) { X.globalAlpha = 0.17 + Math.sin(clock * 0.7) * 0.04; X.fillStyle = S_.tint; X.fillRect(0, 0, w, h_); X.globalAlpha = 1; }
  if (f >= 0 && f < 1.5) {
    const p = f / 1.5, x = w * (0.95 - p * 0.8), y = h_ * (p * 0.75 - 0.05), z = zoom;
    X.globalAlpha = Math.min(1, (1.5 - f) * 2);
    for (let i = 0; i < 26; i++) { X.fillStyle = i < 3 ? '#ffffff' : i < 10 ? '#ffe08a' : '#ff8a3a'; const e = Math.max(z, (6 - i * 0.2) * z); X.fillRect(Math.round((x + i * 5 * z) / z) * z, Math.round((y - i * 4.6 * z) / z) * z, e, e); }
    X.globalAlpha = 1;
  }
  if (SV.dun) return;
  for (const h of hapsOn()) {
    const H = hapKind(h);
    if (H.kind === 'sky') continue;
    const dx = h.x + 0.5 - me.x, dy = h.y + 0.5 - me.y, d = Math.hypot(dx, dy);
    if (d < 11) label(H.n, h.x + 0.5, h.y + (H.kind === 'over' && !h.late ? 1.4 : 2), '#c8ff8a');
    if (d < 8) continue;
    const a = Math.atan2(dy, dx), z = zoom;
    X.save(); X.translate(view.ox + me.x * view.px + Math.cos(a) * view.px * 3.3, view.oy + (me.y - 0.5) * view.px + Math.sin(a) * view.px * 3.3); X.rotate(a);
    X.fillStyle = '#b6ff5a'; X.strokeStyle = '#0d0f18'; X.lineWidth = z; X.beginPath(); X.moveTo(z * 4, 0); X.lineTo(-z * 2.4, -z * 2.6); X.lineTo(-z * 1, 0); X.lineTo(-z * 2.4, z * 2.6); X.closePath(); X.stroke(); X.fill(); X.restore();
  }
}
