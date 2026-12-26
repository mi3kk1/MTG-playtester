// Planeswalkers who wander through the worlds. Whoever beats or convinces one can call that person for help: one spell in one duel, then a few days of rest.
// n name, c colour of the region, cmd and tribe of the deck, pw the card of the same person (if the engine plays it alone), aid the spell that helps, at the turn from which it helps
const wins3 = () => FOES.filter(f => f.tier === 3).reduce((a, f) => a + (SV.beat[f.id] || 0), 0);
const kinds = () => Object.keys(SV.beat).length;
const ruins = () => W0.sites.filter(s => s.type === 'ruin' && SV.done[s.id]).length;
const best = () => spares().filter(n => C.rarity(n) === 3 && !C.GC.includes(n)).sort((a, b) => C.price(a) - C.price(b))[0];
// what somebody wants before they come along: need (button and hint), ok, pay
const WISH = {
  food: n => ({ need: () => `Give ${n} food`, ok: () => SV.food >= n, pay: () => { SV.food -= n; } }),
  gold: n => ({ need: () => `Give ${n} gold`, ok: () => SV.gold >= n, pay: () => { SV.gold -= n; } }),
  card: () => ({ need: () => (best() ? `Give away ${best()}` : 'Give away a mythic card that is in none of your decks'), ok: () => !!best(), pay: () => { const n = best(); SV.coll = SV.coll.filter(x => x !== n); } }),
  strong: n => ({ need: () => `Tell of ${n} victories over the strongest creatures (${Math.min(n, wins3())}/${n})`, ok: () => wins3() >= n }),
  kinds: n => ({ need: () => `Tell of ${n} different opponents (${Math.min(n, kinds())}/${n})`, ok: () => kinds() >= n }),
  quests: n => ({ need: () => `Tell of ${n} finished quests (${Math.min(n, SV.qdone)}/${n})`, ok: () => SV.qdone >= n }),
  ruins: n => ({ need: () => `Tell of ${n} explored ruins (${Math.min(n, ruins())}/${n})`, ok: () => ruins() >= n }),
  lord: n => ({ need: () => `Tell of ${n === 1 ? 'a victory' : n + ' victories'} over the ${ST.theme ? 'great enemies' : 'lords'} (${Math.min(n, lords())}/${n})`, ok: () => lords() >= n }),
  night: () => ({ need: () => 'Come back at night', ok: () => night() > 0.5 }),
  free: () => ({ need: () => (Object.keys(SV.held).length ? 'Free every occupied town' : 'Show that no town is occupied'), ok: () => !Object.keys(SV.held).length && SV.wins > 5 })
};
const K_ = (n, c, cmd, tribe, pw, aid, at, wish, say, ask, yes, lost, won_) => ({ n, c, cmd, tribe, pw, aid, at, wish, say, ask, yes, lost, won: won_ });
const WALK = {
  ajani: K_('Ajani Goldmane', 'W', 'Ajani\'s Chosen', 'Cat Soldier Cleric', 'Ajani, Caller of the Pride', 'Ajani\'s Response', 3, WISH.quests(3),
    'I look for what is good in everybody. With some people I have to look with an axe.',
    '“They say you help people who cannot pay for it. Tell me about them. Not about the monsters. About them.”',
    'Ajani listens to every name. Then he puts one heavy paw on your shoulder. “My brother would have liked you. Call me, and I come.”',
    '“You stand well,” Ajani says and helps you up. “Next time stand a little longer.”', '“That was a clean strike,” Ajani laughs and rubs his shoulder. “From now on I would rather stand next to you.”'),
  jace: K_('Jace Beleren', 'U', 'Jace\'s Archivist', 'Wizard Illusion', 'Jace Beleren', 'Jace\'s Ingenuity', 3, WISH.kinds(14),
    'You are about to say something clever. I am sorry, I already know it.',
    '“I could simply read your memories, but I promised to stop doing that. So: who have you fought? Everything. Every detail.”',
    'You talk until the fire has burned down. Jace has filled four notebooks. “You think in a very untidy way,” he says, full of admiration. “I will be there.”',
    'The Jace who beat you dissolves into blue light. The real one was sitting on the rock behind you all along, reading.', '“That was not in any of the seventeen futures I had prepared,” says Jace. He writes it down. “I should stay close to you.”'),
  liliana: K_('Liliana Vess', 'B', 'Josu Vess, Lich Knight', 'Zombie Knight', 'Liliana, Dreadhorde General', 'Liliana\'s Mastery', 5, WISH.gold(350),
    'I had four demons as creditors, darling. They are all dead. And what do you want?',
    '“I do not do favours. I do contracts. Three hundred and fifty, in advance, and we never speak about feelings.”',
    'She does not count the gold. She only watches whether you do. “Good. When it gets unpleasant, say my name. The dead will be there before I am.”',
    '“Oh, do get up,” says Liliana. “If I had wanted you dead, you would be working for me already.”', 'For a moment she looks at you as if you were somebody she used to know. “Fine,” she says. “But I choose the restaurant.”'),
  chandra: K_('Chandra Nalaar', 'R', 'Chandra\'s Emberling', 'Elemental Shaman', 'Chandra, Novice Pyromancer', 'Chandra\'s Outrage', 2, WISH.strong(2),
    'I have a plan! The plan is fire. Do you have a better plan? No? Fire!',
    '“Okay, okay, what is the biggest thing you ever knocked over? And do not make it smaller than it was. I hate that.”',
    'She claps her hands, and the bush next to you is no longer there. “Oops. But THAT is what I am talking about! You and me! Whenever you want!”',
    '“Sorry! Sorry. Was that your eyebrow?” Chandra beats out the flames on your sleeve. “They grow back. Trust me.”', '“AGAIN!” shouts Chandra, lying on her back in a black circle of ash. Then: “No, wait. Better: together.”'),
  garruk: K_('Garruk Wildspeaker', 'G', 'Garruk\'s Packleader', 'Beast Wolf', 'Garruk, Primal Hunter', 'Overrun', 6, WISH.strong(3),
    'You walk loudly. The deer hear you. The wolves hear you. I heard you yesterday.',
    '“I do not talk to prey. Name three things that were bigger than you, and that you brought down.”',
    'He sniffs, and it seems that he can smell whether it is true. Then he throws you a piece of meat. “Hrm. Pack.” That was the whole conversation.',
    'Garruk plucks you out of the thorns by your collar and puts you on your feet. “Too slow. Eat more.”', 'He pulls himself up on his axe and shows his teeth. It takes you a moment to understand that he is smiling. “Pack,” says Garruk.'),
  gideon: K_('Gideon Jura', 'W', 'Baird, Steward of Argive', 'Soldier Knight Human', '', 'Gideon\'s Phalanx', 7, WISH.food(25),
    'Hit me as hard as you can. I mean it. It saves both of us a lot of time.',
    '“Behind that ridge sit sixty people who have not eaten for two days. I can hold a gate for them, but I cannot cook a gate. What do you have in your bag?”',
    'You carry it over the ridge together. Gideon eats last, and only when he thinks that nobody is looking. “When you need a wall,” he says, “I am one.”',
    '“You are not beaten,” says Gideon and reaches out his hand. “You are only down. There is a difference, and I will show you.”', 'Gideon looks at the scratch on his arm. It is the first one in years. “I would follow somebody like that,” he says, quite seriously.'),
  kiora: K_('Kiora', 'U', 'Kiora, the Rising Tide', 'Kraken Octopus Leviathan Serpent Merfolk', 'Kiora, Behemoth Beckoner', 'Whelming Wave', 5, WISH.kinds(16),
    'My friends are a bit shy. And a bit larger than this bay.',
    '“Everybody tells me about heroes. I want to hear about monsters. How many different ones did you see up close? With teeth, please.”',
    'At every second one she sighs with envy. “And you did not keep a single one of them?” In the end she gives you a shell. “Blow into it. Then step back. Quite far back.”',
    'A tentacle puts you back on the beach, almost tenderly. “He likes you,” says Kiora. “He usually keeps them.”', '“Lorthos will sulk for a week,” says Kiora, wringing out her sleeves. “Come on, I introduce you.”'),
  obnix: K_('Ob Nixilis', 'B', 'Ob Nixilis, the Fallen', 'Demon Vampire', 'Ob Nixilis, the Hate-Twisted', 'Ob Nixilis\'s Cruelty', 3, WISH.card(),
    'I ruled a world until nobody was left on it. It was wonderfully quiet.',
    '“You want something from me. Good, I respect that. Then give me something you will miss. If it does not hurt, it was not a price.”',
    'The card burns to ash between his claws. He is not interested in it at all, only in your face. “Good. You can do it. Call me when you want somebody to suffer.”',
    '“No, I am not going to kill you,” says Ob Nixilis. “You will remember this day. That is better.”', 'The demon spits out black blood and laughs. “At last! Somebody who does not talk about friendship. I will serve you, until I do not.”'),
  nissa: K_('Nissa Revane', 'G', 'Marwyn, the Nurturer', 'Elf Elemental Druid', 'Nissa, Voice of Zendikar', 'Nissa\'s Renewal', 5, WISH.ruins(2),
    'Quiet, please. The land is telling me who you are.',
    '“There are places where the world remembers. People stopped going down there. Did you? What did it feel like, under the stone?”',
    'She listens with her hand flat on the ground, as if somebody else were talking too. “It knows you,” she says at last. “It says that you walk carefully. Then I will help you.”',
    'Roots lay you down in the moss. “I am sorry,” says Nissa. “The forest was worried about me.”', 'Nissa gets up and brushes the leaves from her knees. The leaves stay in the air. “The land wants me to go with you,” she says. “It has never said that before.”'),
  teyo: K_('Teyo Verada', 'W', 'Teyo\'s Lightshield', 'Wall Wizard Monk Soldier', 'Teyo, the Shieldmage', 'Prison Realm', 3, WISH.quests(2),
    'I am not really a fighter! I am an acolyte! Please stand on the other side of the shield!',
    '“I got lost. By one world, I think. Are you somebody who helps people? I have been told that I should ask first.”',
    '“Really? And they just said thank you?” Teyo beams. Three shields appear around you, one of them the wrong way round. “Sorry. I practise. But I will be there!”',
    '“Did I win? Oh no. Are you hurt? I am SO sorry.” Teyo runs around you with a bandage.', '“That was my best shield,” says Teyo and looks through the hole. “Could you show me how you did that? I would come along.”'),
  ral: K_('Ral Zarek', 'U', 'Ral\'s Staticaster', 'Wizard Elemental Drake', 'Ral, Caller of Storms', 'Ral\'s Outburst', 4, WISH.gold(280),
    'Stand still. It does not help you, but it makes the measurement more precise.',
    '“I am three hundred coils short, the guild has cancelled my budget, and the storm is coming tonight. You look like somebody with a purse.”',
    'By midnight you both smell of burnt copper, and it was worth it. “Eleven percent above theory!” Ral shouts through the rain. “Whenever you need lightning! Whenever!”',
    '“Fascinating,” says Ral and notes down how far you flew. “Would you do that again? For the average?”', 'His hair stands up even more than usual. “You have grounded me. ME.” He thinks about it. “I need you in the laboratory. And you need me out there.”'),
  kaya: K_('Kaya', 'W', 'Karlov of the Ghost Council', 'Spirit Cleric Rogue Assassin', '', 'Anguished Unmaking', 4, WISH.night(),
    'You breathe. That is a nice change in my line of work.',
    '“I have a job tonight. Three ghosts, one of them a banker. By day they do not come out. If you want to talk, then come when it is dark and carry the lamp.”',
    'You carry the lamp. Nobody ever paid less for a better evening. “You did not run away,” says Kaya and wipes her daggers clean of nothing. “I will remember that.”',
    'You strike right through her, twice. “Everybody does that,” says Kaya from behind you.', '“You waited until I was solid,” says Kaya and has to sit down. “In ten years nobody has noticed that. Good. I am in.”'),
  domri: K_('Domri Rade', 'R', 'Rubblebelt Raiders', 'Beast Ogre Warrior Shaman', 'Domri, Anarch of Bolas', 'Relentless Assault', 5, WISH.strong(2),
    'Ey! You! Is that YOUR road? It was. Now it belongs to the boars!',
    '“Everybody here talks and talks. You too? Or did you ever really flatten something? Something BIG?”',
    '“NO! With the BARE...? HA!” Domri slaps you on the back until you cough, and so does the boar, in its way. “You call, we run! Straight through! Everything!”',
    'You lie in the mud under a boar. “She likes you!” Domri shouts happily.', 'Domri spits out a tooth, looks at it and gives it to you. “Here. That means you are the boss now. Until I am bigger.”'),
  vivien: K_('Vivien Reid', 'G', 'Kogla, the Titan Ape', 'Ape Beast Bear', 'Vivien of the Arkbow', 'Bestial Menace', 4, WISH.kinds(15),
    'My bow does not shoot arrows. It shoots what your kind has wiped out.',
    '“My world is gone, with every animal that ever lived on it. So I collect the ones that are left. Which did you meet? And how many of them are still alive?”',
    'She draws every single one of them, and the drawings are better than your memory. “You looked at them, and not only at their teeth,” she says. “My bow will answer you.”',
    'A bear made of green light sits down on your chest until Vivien whistles. “He only wants to be sure,” she says.', 'The bear of light bows its head to you before it fades. Vivien raises an eyebrow. “He does not do that for me,” she says. “All right.”'),
  sorin: K_('Sorin Markov', 'B', 'Sorin of House Markov', 'Vampire Knight Noble', '', 'Sorin\'s Vengeance', 8, WISH.lord(1),
    'Another hero. I have buried so many of you. Some of them even deserved it.',
    '“Six thousand years I have been listening to announcements. Come back when you have really brought one of them down. Until then, please be tragic somewhere else.”',
    '“So it is true.” Sorin pours a glass, looks at you and pours a second one. Yours is wine. Probably. “You may disturb me. Once. And then I need my peace again.”',
    '“You fought tolerably,” says Sorin and is already looking past you, at the moon. “That was a compliment. Remember it. There will not be many.”', 'Sorin looks at the blood on his glove. It is his own, and he seems to have forgotten the colour. “How refreshing,” he says. “Do not let it go to your head.”'),
  tamiyo: K_('Tamiyo', 'U', 'Meloku the Clouded Mirror', 'Moonfolk Spirit Wizard', '', 'Tamiyo\'s Epiphany', 3, WISH.ruins(2),
    'Please do not mind me. I am only writing down how it ends.',
    '“There are stories that exist only once, and they lie in places without a light. If you have been down there, please tell me. I bring tea.”',
    'She writes without looking at the paper. When you have finished, she rolls up the scroll, ties it and hands you another one. “A story for a story. Open it when you do not know what to do.”',
    '“And here the hero falls,” Tamiyo murmurs and writes. “But the page is not full yet. So please get up.”', 'Her scrolls sink slowly from the air. “I had written a different ending,” says Tamiyo. She strikes it out, and she looks pleased.'),
  nahiri: K_('Nahiri', 'R', 'Akiri, Line-Slinger', 'Kor Soldier Ally Warrior', '', 'Ondu Inversion', 9, WISH.strong(3),
    'I waited a thousand years inside a stone. Do you think I am impressed by you?',
    '“I do not need friends. I had one, and he locked me up. I need somebody who does not break. Prove to me that you do not break.”',
    'She pulls a blade out of the rock as if it had been stuck in butter, and puts it into your hand. “If you ever want to tear up the whole ground under somebody, then call me. I have practice.”',
    'Four swords stand in the ground around you, each a finger away from your skin. “Do not come again,” says Nahiri. “Or come back stronger.”', 'The swords drop to the ground, all at the same time. Nahiri is silent for a very long time. “You do not break,” she says. “Good.”'),
  arlinn: K_('Arlinn Kord', 'G', 'Ulrich\'s Kindred', 'Werewolf Wolf', '', 'Howl of the Night Pack', 6, WISH.night(),
    'You smell of fear. That is all right. It only means that you have understood.',
    '“By day I am a woman with too many coats, and I have no time. Come back when the moon is up. Then you see who you are really talking to.”',
    'Yellow eyes between the trees, five, ten, twenty. You stay where you are. The largest one lays its head in your hand, and then Arlinn is standing there. “They say yes,” she says.',
    'You wake up under a warm, breathing blanket of wolves. “They wanted to make up for it,” says Arlinn.', 'The wolf lies on its back and shows you its throat. A moment later it is Arlinn, and she is laughing. “If you ever tell anybody about this!”'),
  elspeth: K_('Elspeth Tirel', 'W', 'Danitha Capashen, Paragon', 'Knight Soldier Human Angel', 'Elspeth, Sun\'s Champion', 'Conqueror\'s Pledge', 6, WISH.free(),
    'I have already died once for something like this. You do not frighten me.',
    '“All I ever wanted was a place where people can sleep without a guard at the door. Is there one here? Is there a single town here without them?”',
    'You walk through the streets together, and nobody screams. Elspeth stands still in front of a baker’s shop and cannot say anything. “Then I know what I am fighting for,” she says finally.',
    'Elspeth kneels down next to you and lays her shield over you, until you can breathe again. “Rest,” she says. “I keep watch.”', 'Elspeth takes your hand and pulls herself up. “I thought I was the only one left,” she says. “It is lighter with two.”'),
  kaito: K_('Kaito Shizuki', 'U', 'Higure, the Still Wind', 'Ninja Human Wizard', '', 'Kaito\'s Pursuit', 3, WISH.gold(220),
    'I have been standing behind you for two streets. Himoto wanted to warn you. I did not.',
    '“I need a way in, and the man with the keys has a price. Two hundred and twenty. You give it to me, and I will get out of there again. Usually.”',
    'Three hours later he drops from the roof, with the keys, a map and somebody’s hat. “You did not ask what it was for,” says Kaito. “That makes you my favourite client.”',
    'You are lying on your back and do not know how you got there. A little tanuki of light bows politely. “She says sorry,” says Kaito.', '“You were looking at my shadow and not at me,” says Kaito, impressed. The tanuki sits down on your shoulder. “And that settles it.”'),
  vraska: K_('Vraska', 'B', 'Vraska\'s Finisher', 'Gorgon Assassin Zombie', 'Vraska, Regal Gorgon', 'Vraska\'s Contempt', 3, WISH.card(),
    'You may look at me. Once. It is usually enough.',
    '“I was a captain once, and I had a crew. Now I have a garden full of statues. Bring me something beautiful. Something that you give away and do not only throw away.”',
    'She holds the card for a long time, very carefully, with her claws drawn in. “Nobody gives me presents,” says Vraska. “Point at somebody. Whoever it is.”',
    'Your left foot is made of stone up to the ankle. “That wears off,” says Vraska. “I wanted you to stay for a moment.”', 'You fought with your eyes closed, and you still won. Vraska closes hers as well. “With you I would sail again,” she says.'),
  koth: K_('Koth of the Hammer', 'R', 'Vulshok Heartstoker', 'Goblin Warrior Elemental Shaman', '', 'Seismic Assault', 3, WISH.quests(3),
    'This is MY mountain. They took the summit. They will not get the rest.',
    '“The people down here have nothing left except each other. Do you only fight for gold, or also for them? Do not tell me. Tell me what you DID.”',
    'Koth nods at every story, and the rock under you nods too. “Then you are Vulshok,” he says. “It does not matter where you were born. Strike the ground, and I will hear it.”',
    'He digs you out with his bare, glowing hands. “A mountain on your head, and still breathing!” Koth roars. “Good! GOOD!”', 'Koth sits in the crater that was meant for you, and laughs until gravel trickles down. “Finally somebody! Come. We have a mountain to win back.”'),
  tyvar: K_('Tyvar Kell', 'G', 'Lathril, Blade of the Elves', 'Elf Warrior Noble', 'Tyvar Kell', 'Elven Ambush', 5, WISH.kinds(16),
    'Behold the greatest hero of all the realms! That is me. Who are you?',
    '“I am collecting material for a saga. About me, of course. But I still need a companion with a list of deeds that is almost as long as mine. Begin!”',
    'He interrupts you after every sentence with a better one of his own. Then, very quietly: “The one with the wurm I could not have done.” And loudly again: “You may be in my saga!”',
    '“Do not be ashamed!” Tyvar calls out and flexes one arm made of copper. “In the song you will last for three whole verses!”', 'Tyvar looks up at the sky and moves his lips. He is already rewriting the verse. “You SLIPPED me,” he decides. “And from then on we fought side by side!”')
};
const WALKERS = { shandalar: ['ajani', 'kiora', 'liliana', 'chandra', 'garruk'], zendikar: ['gideon', 'jace', 'sorin', 'chandra', 'nissa'], ravnica: ['teyo', 'ral', 'obnix', 'domri', 'vivien'], innistrad: ['kaya', 'tamiyo', 'liliana', 'nahiri', 'arlinn'], phyrexia: ['elspeth', 'kaito', 'vraska', 'koth', 'tyvar'] };
// people who already have a picture in another world
const WFIG = { kiora: 'zendikar-rival', sorin: 'innistrad-rival', obnix: 'zendikar-lordB', vraska: 'who-Vraska', koth: 'who-Koth' };
for (const id in WALK) WALK[id].foe = { id: 'walk-' + id, walker: id, n: WALK[id].n, home: WALK[id].c, tier: 3, cmd: WALK[id].cmd, tribe: WALK[id].tribe, say: WALK[id].say, look: { k: 'man', body: '#5a6f9f', fig: WFIG[id] || 'walk-' + id } };

const walkers = () => WALKERS[ST.id];
const allied = () => walkers().filter(id => SV.al[id]);
const restOf = id => Math.max(0, (SV.al[id]?.rest || 0) - SV.day); // days until this person can help again
const nextWalker = () => { const L = walkers().filter(id => !SV.al[id]), last = SV.pwl; return L.length ? C.rng(C.hash(SV.seed + 'pw' + SV.wins)).pick(L.filter(id => id !== last).length ? L.filter(id => id !== last) : L) : null; };
function walkerCheck() {
  if (SV.wins < SV.pwat || mobs.some(m => m.f.walker || m.f.id.startsWith('rival')) || Math.random() > 0.12) return;
  const id = nextWalker();
  if (!id) return;
  const a = Math.random() * 6.283, x = me.x + Math.cos(a) * 9, y = me.y + Math.sin(a) * 7, i = Math.floor(y) * WORLD.N + Math.floor(x);
  if (x < 2 || y < 2 || x > WORLD.N - 3 || y > WORLD.N - 3 || !free(x, y) || !W.reach[i]) return;
  const f = WALK[id].foe;
  mobs.push({ x, y, f, look: f.look, dir: null, turn: 9, sp: 1.2, fast: 4.4, far: 14, seed: (Math.random() * 1e9) | 0 });
  toast(`${WALK[id].n} is walking through ${biomeAt(x, y) === 'X' ? 'this land' : REGION[biomeAt(x, y)].replace(/^The /, 'the ')}.`, 'good');
  SND.fx('magic');
}
function join(id, how) {
  SV.al[id] = { how, day: SV.day, rest: 0 };
  SV.pwat = SV.wins + 4;
  SV.pwl = id;
}
const aidText = id => { const w = WALK[id]; return `Once per duel, from your turn ${w.at} on, you may cast <span class="cn" data-n="${esc(w.aid)}">${esc(w.aid)}</span> for free.`; };
// the row under an opponent: who may come along
// Everybody who can be called, in one list: planeswalkers, the friend from the last world and the peoples of other worlds.
// Only one of them comes along into a duel. f: the opponent; without one, everybody is listed
function aids(f) {
  const c = camp(), L = allied().map(id => { const w = WALK[id], n = restOf(id); return { id, n: w.n, face: w.foe.look, x: `${aidText(id)} Then ${SV.al[id].how === 'c' ? 'two' : 'four'} days of rest.`, off: n ? `rests for ${n} day${n > 1 ? 's' : ''}` : '' }; });
  if (c?.last && c.spark.includes('call') && c.called !== c.i) L.push({ id: 'friend', n: find(c.last).n, x: 'Begins this duel on your battlefield. Once on every world.', do: { card: c.last } });
  if (!f || f.tier >= 4) for (const [w, k] of favorsLeft()) L.push({ id: w + k, n: FACTIONS[w][k], x: `${FAVORS[w][k][0]}. ${favorX(FAVORS[w][k][1])} Once on the whole way, against a master or leader.`, do: FAVORS[w][k][1] });
  return L;
}
// the row under an opponent: who may come along
function helpers(f) {
  const L = aids(f), on = L.find(a => a.id === SV.call && !a.off);
  if (!on) SV.call = null;
  if (!L.length) return '';
  return `<div class="zhelp"><b>Call for help</b><div>${L.map(a => btn('call', `${a.face ? face(a.face, 2) : ''}<span>${esc(a.n)}<small>${a.off || (a === on ? 'comes along' : 'ready')}</small></span>`, `data-i="${a.id}" aria-pressed="${a === on}"${a.off ? ' disabled' : ''}`, a === on ? 'on' : '')).join('')}</div>${on ? `<p class="dim">${on.x}</p>` : ''}</div>`;
}
// the friend is taken along into the duel that begins now
function takeAlly(d) {
  const a = d.kind === 'arena' ? null : aids(foeOf(d.foes[0])).find(a => a.id === SV.call && !a.off);
  SV.call = null;
  if (!a) return;
  if (SV.al[a.id]) { d.ally = a.id; SV.al[a.id].rest = SV.day + (SV.al[a.id].how === 'c' ? 2 : 4); return; }
  d.help = { n: a.n, do: a.do };
  const c = camp();
  if (a.id === 'friend') c.called = c.i; else (c.used ??= []).push(a.id);
}
function placeAlly(d) {
  const w = WALK[d.ally];
  if (!w || !find(w.aid)) return;
  G.turns ??= 0; // nobody has had a turn yet
  const i = mk(w.aid, 0);
  i.xp = { p: 0, t: null, nt: G.players.length * (w.at - 1), fc: '0' };
  i.ally = d.ally;
  G.players[0].ex.push(i);
}
// the button at the table
function allyChip() {
  const d = MODE && U.view === 'game' && G && !G.over && SV?.duel, i = d && d.ally && G.players[0].ex.find(i => i.ally), old = $('#shal');
  if (!i) return old?.remove();
  const w = WALK[d.ally], on = G.turns > i.xp.nt, e = old || document.createElement('div');
  e.id = 'shal';
  e.className = on ? 'on' : '';
  const h = `<button data-a="sh" data-x="aid" data-n="${esc(w.aid)}" title="${esc(w.n)}: ${esc(w.aid)}${on ? '' : `, from your turn ${w.at} on`}">${face(w.foe.look, 2)}<span><b>${esc(w.n)}</b><small>${on ? esc(w.aid) : `Helps from your turn ${w.at} on`}</small></span></button>`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; for (const c of e.querySelectorAll('.face')) drawFace(c.getContext('2d'), c.width, c.height, w.foe.look, 0, 0, 0, 0, 1); }
  if (!old) document.body.append(e);
}
function walkerWon(res, d, f) {
  if (d.kind !== 'walker') return;
  const w = WALK[f.walker];
  if (!res.win) { SV.pwat = SV.wins + 2; SV.pwl = f.walker; res.note = res.draw ? '“We will meet again.”' : w.lost; return; }
  join(f.walker, 'b');
  if (w.pw) gain(w.pw);
  res.note = `${w.won} ${w.pw ? `You receive the card ${w.pw}. ` : ''}From now on you can call ${w.n} for help before a duel.`;
}
const walkerList = () => { const L = aids(), n = 5 - allied().length; return `<h2>Call for help</h2>${L.length ? '<p class="dim">Choose one of them under the opponent, before a duel begins.</p>' : ''}${L.map(a => `<div class="it">${a.face ? face(a.face, 2) : ''}<div><b>${esc(a.n)}</b><span>${a.x} ${a.off ? `Now: ${a.off}.` : ''}</span></div></div>`).join('')}${n ? `<p class="dim">${n < 5 ? `${n} more planeswalker${n === 1 ? ' is' : 's are'} said to be on the road.` : 'People speak of strangers who come from other worlds. Beat one of them in a duel or convince them, and they will help you.'}</p>` : ''}`; };
Object.assign(MORE.PAN, {
  walker: p => {
    const w = WALK[p.i], q = w.wish, ok = q.ok();
    return box('', `${versus(w.foe)}<p>${w.ask}</p><p class="dim">Beat ${esc(w.n)}, or do what is asked, and you have a friend for hard duels. ${w.pw ? `Only the winner of a duel receives the card <span class="cn" data-n="${esc(w.pw)}">${esc(w.pw)}</span>. ` : ''}Whoever joins you without a fight needs only half as long to rest afterwards.</p><div class="ac">${btn('wask', q.need(), ok ? '' : 'disabled', ok ? 'p' : '')}${btn('wduel', 'Ask for a duel', '', ok ? '' : 'p')}${btn('wbye', 'Move on', 'title="You will meet again"')}</div>`);
  },
  wjoin: p => { const w = WALK[p.i]; return box('', `<div class="chh">${face(w.foe.look, 4)}<div><small>A friend from another world</small><h1>${esc(w.n)}</h1></div></div><p>${w.yes}</p><p class="note">${aidText(p.i)} Choose ${esc(w.n)} under the opponent before a duel begins.</p><div class="ac">${btn('close', 'Travel on', '', 'p')}</div>`); }
});
Object.assign(MORE.D, {
  wask() { const id = P.i, w = WALK[id]; if (!w.wish.ok()) return; w.wish.pay?.(); join(id, 'c'); SND.fx('win'); save(); hud(1); open({ k: 'wjoin', i: id }); },
  wduel() { duel({ kind: 'walker', foes: ['walk-' + P.i], free: 1, rare: 1, bonus: 130, life: 5 }); },
  wbye() { SV.pwat = SV.wins + 2; SV.pwl = P.i; toast('“We will meet again.”'); close(); },
  call(d) { SV.call = SV.call === d.i ? null : d.i; panel(); },
  aid() { const i = G.players[0].ex.find(i => i.ally), w = WALK[SV.duel.ally]; if (!i) return; if (!quick(i.id)) PLUS.toast(G.turns > i.xp.nt ? `${w.aid} can’t be cast at this moment.` : `${w.n} arrives on your turn ${w.at}.`, 1); }
});
