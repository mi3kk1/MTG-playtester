// The vaults: five sealed places per world, each with a tale, a warden at the door and a guardian inside.
// They are the only source of the cards that change games: nothing in C.GC ever turns up in a chest, a shop, a quest or a deck.
// tale: name of the place, guardian, commander, creature types, law on the battlefield, clue, words at the door, words of the guardian, what happens afterwards
const T_ = (n, g, cmd, tribe, law, clue, door, say, after) => ({ n, g, cmd, tribe, law, clue, door, say, after });
const VAULTS = {
  shandalar: {
    W: T_('The Hall of Unbroken Light', 'Akroma', 'Akroma, Angel of Wrath', 'Angel Cleric Soldier Knight', 'Glorious Anthem',
      ['Under the last stone of the basilica lies a feather. It weighs as much as a sword, and it is still warm.', 'Behind it someone has scratched a map into the wall, and one line: “We built her from grief. We could not bring ourselves to unmake her, so we gave her something to guard.”'],
      'White steps lead up to a door of light. When you hold up the feather, the light thinks about it.', '“I was made for one war. Nobody ever told me that it was over.”',
      'She lowers the sword and looks at the feather in your hand for a long time. “Then it is over,” she says, and steps aside. She sounds relieved.'),
    U: T_('The Mirari Chamber', 'Ambassador Laquatus', 'Ambassador Laquatus', 'Merfolk Wizard', 'Propaganda',
      ['The last shelf of the archive holds no books, only invitations. All of them are signed by the same ambassador, and all of them are three hundred years old.', 'The newest one has your name on it. The ink is wet.'],
      'A round gate under the waterline, polished like an eye. A polite voice asks whether you have an appointment.', '“You want what I have. How refreshing. Most people pretend that they came for the view.”',
      '“Take it,” Laquatus says pleasantly from the floor. “Everybody who ever held one of these was happy for a while. I will wait.”'),
    B: T_('The Garden of Statues', 'Visara', 'Visara the Dreadful', 'Gorgon Zombie Demon', 'Underworld Dreams',
      ['In the innermost cell of the crypt sits a man of stone. He holds a mirror in front of his face, and he almost made it.', 'On the back of the mirror is a street, a gate and the sentence: “Do not look up until she has finished speaking.”'],
      'Hundreds of statues line the path. All of them look back over their shoulders.', '“Close your eyes, if you like. The others thought that it would help.”',
      'You walk out backwards, eyes on the mirror. Behind you, one after another, the statues begin to cough.'),
    R: T_('The Pit of the Last Match', 'Rorix Bladewing', 'Rorix Bladewing', 'Dragon Goblin Barbarian', 'Furnace of Rath',
      ['The dead forge once made only one thing: chains. The order book names a single customer, an arena, and a single size: “the largest you have, and then larger”.', 'The last entry says “returned, broken”. The address is still readable.'],
      'An arena, sunk into the mountain. The stands are empty, but somebody has swept the sand.', 'He was undefeated for eleven seasons. Then nobody was left who would fight him, and he simply stayed.',
      'Rorix gets up, bows with one wing toward the empty stands, and flies. For the first time in a hundred years somebody has given him a good fight.'),
    G: T_('The Root Below All Roots', 'Silvos', 'Silvos, Rogue Elemental', 'Elemental Beast Plant', 'Concordant Crossroads',
      ['The temple was not strangled by the trees. It was held down. Whatever the priests called for came out of the floor, and the forest has kept it in place ever since.', 'One root is as thick as a tower and leads away under the hills. It has a pulse.'],
      'The root ends at a hole in the hill. The hole breathes in. After a while it breathes out.', 'The hill opens two small yellow eyes. It has no words. It has never needed any.',
      'The giant sinks to its knees, puts down roots and closes its eyes. By the time you are outside, the first birds are building nests on it.')
  },
  zendikar: {
    W: T_('The Drowned Choir', 'The Angel of the Wards', 'Admonition Angel', 'Angel Kor Soldier', 'Always Watching',
      ['Among the fallen shards lies a page of kor script. It is a list of hedrons, and one of them is crossed out: “Not a prison. A strongbox.”', 'A thread hangs from the shard and points sideways, against the wind.'],
      'The hedron stands on its tip and turns very slowly. When you hold up the thread, one side slides open without a sound.', '“Everything I send away comes back one day. You, however, may stay out.”',
      '“When the titans were bound, some power was left over,” she says. “We hid it, because we knew ourselves. You will have to know yourself, too.”'),
    U: T_('The Sphinx’s Blind Spot', 'The Sphinx of Lost Truths', 'Sphinx of Lost Truths', 'Sphinx Wizard Merfolk', 'Storm Cauldron',
      ['The sphinxes of Jwar Isle know everything about this place, and they told you everything except one thing. They seemed embarrassed.', 'On the floor of the vault is a clean spot in the dust, the size of a tablet. On the back of your map somebody has now drawn the way.'],
      'A cave that no chart shows, although all of them were drawn within sight of it. You forget it as soon as you blink.', '“I give away three truths, and I keep the one that hurts. Which would you like?”',
      '“The truth I kept is this,” says the sphinx. “We knew that they would wake up. We thought that somebody else would do something.” It does not look at you.'),
    B: T_('The Bloodchief’s Larder', 'The Butcher of Malakir', 'Butcher of Malakir', 'Vampire Zombie', 'Phyrexian Arena',
      ['The crypt’s book of guests has been kept carefully for four hundred years. Name, house, weight.', 'The last page is a bill for one “special storage”, below Malakir, paid by a family that no longer exists.'],
      'A cellar door in the middle of the swamp, freshly oiled. Behind it somebody is sharpening something.', '“The bloodchiefs pay me to guard it. They never asked who guards it from me.”',
      'Inside the coat you find the keys, and a contract with five signatures. All five families are dust. The Butcher has been guarding the box for nobody.'),
    R: T_('The Eye of Valakut', 'The Hellkite of the Eye', 'Hellkite Charger', 'Dragon Goblin Elemental', 'Ankh of Mishra',
      ['Between the teeth of Akoum lies the camp of an expedition. Ropes, lamps, food for a year, and no people.', 'The log ends like this: “Day 30. It is not a crater, it is a nest. Day 31. It does not collect gold. It collects US.”'],
      'The rock is glass here, and the path is marked with helmets. They are polished.', 'It counts you. You can see how it does it, and it is happy with the result.',
      'Between the helmets sits the last member of the expedition, very thin and very cheerful. “Is it Thursday?” she asks. Then she shows you what they had really come for.'),
    G: T_('The Seed of the World', 'The Avenger', 'Avenger of Zendikar', 'Plant Elemental Elf', 'Awakening Zone',
      ['On the Soul Stair the wind has a direction, and it is down. At the lowest step lies a seed, as big as a fist, that turns in your hand until it points somewhere.', 'The elves tell you to put it back. When you ask where, they start packing.'],
      'The clearing is perfectly round. The trees stand with their backs to it.', 'The land has decided to get up. It has looked around, and you are the first thing it sees.',
      'It takes the seed out of your hand, very carefully, and plants it in its own chest. Then it goes back to being a hill. What grows on it in the same hour is yours.')
  },
  ravnica: {
    W: T_('The Court Without a Judge', 'The Blazing Archon', 'Blazing Archon', 'Archon Knight Soldier', 'Ghostly Prison',
      ['In the vaults of Orzhova you find a debt that nobody ever collected. The debtor is the city, the sum is “everything”, and the paper is older than the Guildpact.', 'It has to be presented in person. The address is a court that was closed eight hundred years ago.'],
      'Behind the ninth door of the archive is a tenth. The guard asks for the file number, and he is horrified when you have one.', '“The case of everybody against everybody. I have been riding since it was opened. Sentence first.”',
      'The Archon reads your paper and puts it into the fire of the mane. “Paid,” says a voice like a door that closes. All over the city some very old ghosts sit up and laugh.'),
    U: T_('The Empty District', 'The Sky Swallower', 'Simic Sky Swallower', 'Leviathan Mutant Merfolk Crab', 'Font of Mythos',
      ['Duskmantle keeps the secrets that even the Dimir are not allowed to know. One drawer is empty. The label says: “District Eleven”.', 'There is no District Eleven. There is, however, a tram that stops there.'],
      'Streets, lanterns, laid tables, and not one roof. All of the houses have been opened from above.', 'The Simic wanted something that no spell can hold. That worked. Then they wanted to put it back into the tank.',
      'It sinks slowly, like a very large sigh. In its shadow lies the laboratory that made it, with the lights still on and an apology on the board.'),
    B: T_('The Whispering Penthouse', 'The Doom Whisperer', 'Doom Whisperer', 'Demon Nightmare Horror', 'Oppression',
      ['In the reaches below the city somebody has written the same sentence onto every wall, in a hundred hands: “It told me what I wanted to hear.”', 'All of the stairs lead up. The last writing is outside, on a tower, forty floors above the street.'],
      'The door is open. It has always been open. That is the bad thing about it.', '“You want one card. I can hear three wishes behind that. Shall I say them out loud?”',
      'It says nothing anymore, and only now do you notice how loud it was. Forty floors below you a whole street wakes up and wonders what it has signed.'),
    R: T_('The Nest on the Chimney', 'The Utvara Hellkite', 'Utvara Hellkite', 'Dragon Goblin Shaman', 'Goblin War Drums',
      ['In the Blistercoils hangs a plan of the district, and one chimney is marked with “Do not light!!!”, in red, by three different people.', 'Below it, in a fourth hand: “Too late. It likes it.”'],
      'The largest chimney of the city, and it is warm. The goblins at the foot sell umbrellas against the sparks.', 'It has lost its valley, its mate and its patience. It has eggs, and you are standing between them and the draft.',
      'You put the last egg back into the warm ash. The hellkite watches you, lays its head beside it, and lets you take the shiny thing it had used as an egg cup.'),
    G: T_('The Oldest Tunnel', 'The Worldspine Wurm', 'Worldspine Wurm', 'Wurm Beast Plant', 'Primal Vigor',
      ['Under Skarrg you find cobblestones that were eaten. Below them there are older ones, also eaten. It goes on like that for nine cities.', 'The Gruul say the End will come out of the ground. They have drawn where. They have also drawn when, and it was last Tuesday.'],
      'A tunnel, wide enough for a cathedral. In its wall there is half a cathedral.', 'There was a time when the whole plane was a forest and this was the smallest thing in it.',
      'The ground shakes for an hour, and always a little farther away. In the hole that remains, the first spring of Ravnica comes up, and something in it glitters.')
  },
  innistrad: {
    W: T_('The Chapel of the Returned', 'The Angel of Glory’s Rise', 'Angel of Glory\'s Rise', 'Angel Human Cleric Spirit', 'Angelic Chorus',
      ['In the cellar of the abbey, behind the altar that nobody talks about, a list of names is carved into the wall. All of them died at night. All of them were buried twice.', 'At the end of the list: “She calls them back. We asked her to stop, and she asked us who we would like to leave out.”'],
      'A white chapel in the middle of the fields. All of its windows are lit, and all of the graves around it are open from the inside.', '“They went into the dark for all of you. I will not leave them there. Not even one.”',
      '“You fight like somebody who has lost a person,” she says. Then she opens her coat and lets you choose, and behind her the chapel begins to sing.'),
    U: T_('The House in the Storm', 'The Sturmgeist', 'Sturmgeist', 'Spirit Wizard', 'Levitation',
      ['The logbook of the Drownyard notes every ship that was lost on this coast. In one night there were forty, and there was not one cloud in the sky.', 'Beside it hangs a barometer. The needle points inland, to a village, and shakes.'],
      'The village lies perfectly still. The storm stands above a single house and holds it, a hand’s width over its foundations.', 'It is made of everybody who ever cried for help out there. It learned the words. It never learned what they mean.',
      'The house comes down gently, and even the cups stay on the table. For one breath you hear forty crews say thank you, and then it is only rain.'),
    B: T_('The Threshing Floor', 'The Reaper from the Abyss', 'Reaper from the Abyss', 'Demon Zombie Horror', 'Bitterblossom',
      ['The dead of the Diregraf lie in rows, and the rows are swaths. Somebody has mowed here.', 'At the edge of the field lean the tools: a whetstone, as tall as a man, and a calendar on which your day is marked.'],
      'A barn, black with age, and in front of it a field that never grows. You hear a blade being drawn over stone.', '“One for every dusk. That is the arrangement. Today you have saved me the walk.”',
      'The scythe falls and cuts a line into the floor, and out of the line comes warm air and the smell of grass. In the whole of the moorland nobody dies that night.'),
    R: T_('The Ember Crypt', 'The Balefire Dragon', 'Balefire Dragon', 'Dragon Devil Vampire', 'Dictate of the Twin Gods',
      ['Down in the Ashmouth the devils play a game with bones. They show you the rules: whoever loses has to go and wake it up.', 'They have been playing for a very long time, because all of them cheat. You take the dice, and the dice are hot.'],
      'Seven doors of iron, one behind the other. The first is cool. You do not need to touch the seventh.', 'The Markov family tried to buy it. The Voldaren family tried to ride it. Their coats of arms hang here, a little melted.',
      'The fire goes out, and a red darkness falls. In the ash stand two family trees, twisted together, and between them lies what both houses wanted.'),
    G: T_('The Thing the Howlpacks Fear', 'The Craterhoof', 'Craterhoof Behemoth', 'Beast Wolf Werewolf', 'Leyline of Vitality',
      ['In Hollowhenge the wolves have scratched something into the gate, and wolves do not write. It is a hoof, and it is as big as the gate.', 'You find the next one at the edge of the forest. It is a pond by now. There are already ducks on it.'],
      'The pines are bent aside like grass. Between them lies a hill that was not there last month.', 'The hill lifts its head above the treetops. All the crows of Kessig take off at the same time.',
      'It turns around, slowly, and the forest turns with it. On its back grow trees with fruit that nobody knows. The wolves follow it at a very polite distance.')
  },
  phyrexia: {
    W: T_('The Last Dawn', 'The Sunblast Angel', 'Sunblast Angel', 'Angel Human Soldier', 'Kismet',
      ['Norn’s Annex has a register of everything that was made perfect. On one page there is a hole, burned through the paper and through the table.', 'Next to it in tiny writing: “Subject refuses. Subject shines. Move the subject far away from all the others.”'],
      'A round plate in the porcelain, screwed shut from the outside with a hundred screws. Light comes through every thread.', '“Another one with a mask? Stay in the light for a moment. If you are what they are, it will not take long.”',
      '“You are warm,” she says, amazed. “Then we have not lost.” She unscrews her own halo, and under it lies what she has been hiding from them for all these years.'),
    U: T_('The Mind That Was Not Copied', 'The Argent Sphinx', 'Argent Sphinx', 'Sphinx Myr Wizard', 'Thorn of Amethyst',
      ['The Knowledge Pool answers every question, only this one it answers with another: “Why do you want to know about the silver one?”', 'You ask three more times, politely. Then a map appears in the mercury, and the pool looks rather offended.'],
      'A tower that has no reflection. The surgeons walk around it in a wide circle and do not notice that they do.', '“They wanted my mind, so I left it where they would never look. Do you know how quiet it is in here?”',
      'It gives you the thing with the tip of one wing. “I had forgotten why I was protecting it,” it says. “Because of somebody like you, I think. Please remind me from time to time.”'),
    B: T_('The Gullet', 'The Massacre Wurm', 'Massacre Wurm', 'Wurm Phyrexian Zombie Horror', 'Necrogen Mists',
      ['The whispers in the vault are not ghosts. They are orders. One of them is repeated every hour: “Feed the wurm. Do not count.”', 'You follow the rails that carry the carts. They all go in one direction, and none of them comes back.'],
      'The rails end at an edge. Below it something moves, for a very long time, in the same direction.', 'It does not hate you. It has forty rows of teeth and no opinion at all.',
      'Out of the split side come carts, weapons, two bells, and seventeen Mirrans who had bet on it. They share the winnings with you.'),
    R: T_('The Forbidden Crucible', 'The Moltensteel Dragon', 'Moltensteel Dragon', 'Dragon Phyrexian Goblin', 'Aether Flash',
      ['In the depths of the furnace the workers tell of a crucible that Urabrask had bricked up himself. Officially it is empty.', 'One of them presses a brick into your hand. It is glowing. “It is not empty,” he says, and goes on working.'],
      'A wall of new bricks in an old hall. It sweats metal.', 'It was poured, not born, and it has never cooled. The chain around its neck is only there to hold it together.',
      'The dragon cools down from the tail to the head, and it seems to like it. At the very last a small door in its chest swings open. Urabrask had hidden it from Norn, not from you.'),
    G: T_('The Five-Eyed Hollow', 'The Hydra of the Hollow', 'Phyrexian Hydra', 'Hydra Phyrexian Beast Insect', 'Gaea\'s Anthem',
      ['In Glissa’s Pit stands a table with a map of all hunting grounds. One of them is painted over in green, and the green is not paint.', 'Under it you can still read the order: “Let it eat. We will need something that remembers the Tangle.”'],
      'The copper trees have grown together into a cage. From the inside, as it seems.', 'Five eyes open, one after another, and every one of them has already decided on a different part of you.',
      'The last of the green lights does not go out. It gets smaller, and smaller, until it is a sprout between two plates of copper. It is a real one. You had forgotten the colour.')
  }
};
for (const s of STORIES) for (const c of 'WUBRG') {
  const v = VAULTS[s.id][c];
  v.foe = { id: 'ward' + c, n: v.g, home: c, tier: 4, vault: c, cmd: v.cmd, tribe: v.tribe, look: { k: 'man', body: '#8a78b5', fig: `${s.id}-ward${c}` }, say: v.say };
}
const amid = n => n.replace(/^The /, 'the ');
const vaultOf = c => VAULTS[ST.id][c];
const vaultAt = c => W0.sites.find(s => s.type === 'vault' && s.c === c);
const vaultRuin = c => W0.sites.find(s => s.type === 'ruin' && s.c === c);
// 0 nobody knows about it, 1 the clue is found, 2 the warden is beaten, 3 emptied
const vaultStage = c => { const v = SV.vl[c] || {}; return v.day ? 3 : v.open ? 2 : SV.done[vaultRuin(c)?.id] ? 1 : 0; };
const wardenOf = c => pickFoe(C.rng(C.hash(SV.seed + 'warden' + c)), 3, c, []);
// three treasures for the colours of the player, the first one in the colour of the place if possible
function vaultOffer(key, c = '') {
  C.init();
  const L = C.rng(C.hash(SV.seed + 'gc' + key)).mix(C.GC.filter(n => !owned(n) && C.within(n, ci()))), first = L.find(n => c && find(n).ci.includes(c)) || L.find(n => find(n).ci);
  return [...new Set([first, ...L])].filter(Boolean).slice(0, 3);
}
const changers = () => SV.coll.filter(n => C.GC.includes(n));
// after a ruin: the clue. Returns true when a panel was opened
function vaultNews() {
  const c = SV?.vnew;
  if (!c || G) return false;
  SV.vnew = null;
  if (vaultStage(c) !== 1) return false;
  SND.fx('magic');
  open({ k: 'vclue', c });
  save();
  return true;
}
// what a duel at a vault changes
function vaultWon(res, d, f) {
  if (d.kind === 'warden') {
    const c = siteOf(d.site).c;
    SV.vl[c] = { ...SV.vl[c], open: 1 };
    res.note = 'The warden steps aside. The way into the vault is open, and it stays open.';
  }
  if (d.kind === 'vault') {
    shard();
    SV.vl[f.vault] = { ...SV.vl[f.vault], day: SV.day };
    SV.done[d.site] = 1;
    gain(f.cmd);
    res.vault = f.vault;
    res.note = `${f.cmd} joins your collection.`;
    res.pick = d.offer.filter(n => !owned(n));
    if (!res.pick.length) { res.gold += 800; SV.gold += 800; }
  }
}
const vaultList = () => `<h2>Vaults</h2><p class="dim">The strongest cards of this world lie in five sealed vaults, and nobody sells them. You have found ${changers().length ? `${changers().length} of them: ${changers().map(n => `<span class="cn" data-n="${esc(n)}">${esc(n)}</span>`).join(', ')}` : 'none of them yet'}.</p>${[...'WUBRG'].map(c => { const v = vaultOf(c), n = vaultStage(c); return `<div class="it${n === 3 ? ' zdn' : ''}"><i class="sl ${c}"></i><div><b>${n ? esc(v.n) : 'An unknown place'}</b><span>${n === 3 ? `${esc(v.g)} was defeated on day ${SV.vl[c].day}.` : n === 2 ? `The door in ${REGION[c]} is open. ${esc(v.g)} is waiting.` : n ? `It lies in ${REGION[c]}. A warden stands at the door.` : `A clue lies at the bottom of ${esc(vaultRuin(c).name)}, in ${REGION[c]}.`}</span></div></div>`; }).join('')}`;
const vaultPic = s => `<canvas class="site" data-s="${s.id}" width="240" height="216"></canvas>`;
Object.assign(MORE.PAN, {
  vclue: p => { const v = vaultOf(p.c); return box('', `<h1>${esc(v.n)}</h1>${v.clue.map(t => `<p>${t}</p>`).join('')}<p class="zgo">The place is now marked on your map, in ${areaName(siteOf('v' + p.c).x, siteOf('v' + p.c).y)}.</p><div class="ac">${btn('close', 'Remember it', '', 'p')}</div>`); },
  vault: p => {
    const s = siteOf(p.s), v = vaultOf(s.c), n = vaultStage(s.c), head = `<div class="evh">${vaultPic(s)}<div><h1>${n ? esc(v.n) : 'A sealed door'}</h1>`;
    if (n === 3) return box('', `${head}<p>The door stands open, and the wind has already carried in the first leaves. What was hidden here is with you now.</p></div></div><div class="ac">${btn('close', 'Leave', '', 'p')}</div>`);
    if (!n) return box('', `${head}<p>No handle, no hinges and no keyhole. Whoever built this did not want to be asked. The sign in the stone is one you have heard of: it belongs to ${esc(vaultRuin(s.c).name)}.</p></div></div><div class="ac">${btn('close', 'Leave', '', 'p')}</div>`);
    if (n === 1) { const f = foeOf(wardenOf(s.c)); return box('', `${head}<p>${v.door}</p></div></div>${versus(f, { life: lifeFor(f, 8) })}<p>The warden of the vault. Nobody gets past without a duel.</p><div class="ac">${btn('vwarden', 'Challenge the warden', '', 'p')}${btn('close', 'Not yet')}</div>`); }
    return box('', `${head}<p>${v.door}</p></div></div><p>Two floors, no mercy: you go in with ${maxLife()} life, and what you lose in one duel is still missing in the next. Every guard you defeat costs ${esc(amid(v.g))} 3 life. Behind the last door lie three treasures, and you may carry <b>one</b> of them out.</p><p>The law of this vault: <span class="cn" data-n="${esc(v.law)}">${esc(v.law)}</span> is on the battlefield in every duel.</p><div class="ac">${btn('enterd', 'Enter the vault', '', 'p')}${btn('close', 'Not yet')}</div>`);
  }
});
Object.assign(MORE.D, {
  vwarden() { const s = siteOf(P.s), id = wardenOf(s.c); duel({ kind: 'warden', site: s.id, foes: [id], bonus: 150, life: 8, law: vaultOf(s.c).law }); }
});
