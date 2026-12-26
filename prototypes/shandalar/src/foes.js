// Who lives in this world. look: see sprites in world.js. tier 1 to 3 roam the map, 4 are the castle lords, 5 is the last fight.
// home: colours of the regions they roam (X = the waste around the center, and everywhere at night)
let FOES = [
  // white
  { id: 'deserter', n: 'Deserter', home: 'W', tier: 1, cmd: 'Baird, Steward of Argive', tribe: 'Soldier', look: { k: 'man', body: '#9a8f7a', cape: '#7d6f56', hat: 'helm', arm: 'spear' }, say: 'Your purse, traveler, and we both walk away.' },
  { id: 'houndmaster', n: 'Houndmaster', home: 'W', tier: 1, cmd: 'Isamaru, Hound of Konda', tribe: 'Dog Cat', look: { k: 'beast', body: '#d9c7a0', dark: '#8a6f47' }, say: 'The pack has your scent.' },
  { id: 'knight', n: 'Knight Errant', home: 'W', tier: 2, cmd: 'Danitha Capashen, Paragon', tribe: 'Knight', look: { k: 'man', body: '#dfe4ea', cape: '#3b62a8', hat: 'plume', arm: 'sword' }, say: 'Defend yourself! Honor demands it.' },
  { id: 'cleric', n: 'War Priest', home: 'W', tier: 2, cmd: 'Mikaeus, the Lunarch', tribe: 'Cleric Human', look: { k: 'mage', body: '#f1ead2', trim: '#c9a227', arm: 'staff' }, say: 'The light will judge you.' },
  { id: 'angel', n: 'Fallen Seraph', home: 'W', tier: 3, cmd: 'Giada, Font of Hope', tribe: 'Angel', look: { k: 'wing', body: '#fdf6e0', wing: '#ffffff', hair: '#e9c15a' }, say: 'You do not belong in this sky.' },
  // blue
  { id: 'raider', n: 'Merfolk Raider', home: 'U', tier: 1, cmd: 'Empress Galina', tribe: 'Merfolk', look: { k: 'man', skin: '#6fc7b5', body: '#2f6f8f', hair: '#1f4f6f', arm: 'spear' }, say: 'The tide takes what it wants.' },
  { id: 'apprentice', n: 'Runaway Apprentice', home: 'U', tier: 1, cmd: 'Baral, Chief of Compliance', tribe: 'Wizard', look: { k: 'mage', body: '#3f74c9', trim: '#bcd7ff', arm: 'book' }, say: 'I have been waiting to try this spell on someone.' },
  { id: 'drake', n: 'Drake Caller', home: 'U', tier: 2, cmd: 'Talrand, Sky Summoner', tribe: 'Drake Bird', look: { k: 'wing', body: '#4fa3c7', wing: '#89d3ea', hair: '#2b5b80' }, say: 'Look up.' },
  { id: 'tinker', n: 'Thopter Tinker', home: 'UX', tier: 2, cmd: 'Sai, Master Thopterist', tribe: 'Thopter Artificer Construct', look: { k: 'man', body: '#b0743a', cape: '#7b8893', hat: 'hood', arm: 'book' }, say: 'Mind the propellers.' },
  { id: 'serpent', n: 'Deep Terror', home: 'U', tier: 3, cmd: 'Slinn Voda, the Rising Deep', tribe: 'Serpent Kraken Leviathan Octopus', look: { k: 'worm', body: '#2c7a86', dark: '#154650' }, say: 'The water rises around your boots.' },
  // black
  { id: 'robber', n: 'Grave Robber', home: 'B', tier: 1, cmd: 'Tormod, the Desecrator', tribe: 'Zombie', look: { k: 'man', skin: '#93a97f', body: '#5d5346', hair: '#33402b', arm: 'axe' }, say: 'Fresh ones fetch the best price.' },
  { id: 'rats', n: 'Rat Swarm', home: 'B', tier: 1, cmd: 'Marrow-Gnawer', tribe: 'Rat', look: { k: 'beast', body: '#5b5560', dark: '#2e2a33' }, say: 'Thousands of small feet scratch over the stones.' },
  { id: 'vampire', n: 'Vampire Noble', home: 'B', tier: 2, cmd: 'Drana, Liberator of Malakir', tribe: 'Vampire', look: { k: 'man', skin: '#e6dce4', body: '#5a1024', cape: '#2a0a14', hair: '#111111', arm: 'sword' }, say: 'How kind of you to bring dinner.' },
  { id: 'necro', n: 'Necromancer', home: 'B', tier: 2, cmd: 'Ghoulcaller Gisa', tribe: 'Zombie Skeleton', look: { k: 'mage', body: '#3a2c47', trim: '#7dff8a', arm: 'staff' }, say: 'You will serve just as well dead.' },
  { id: 'demon', n: 'Pit Demon', home: 'B', tier: 3, cmd: 'Kothophed, Soul Hoarder', tribe: 'Demon Horror', look: { k: 'wing', skin: '#8d2b2b', body: '#5c1717', wing: '#2b0d0d', hair: '#e8d9b0', horns: 1 }, say: 'Sign here. In blood.' },
  // red
  { id: 'goblin', n: 'Goblin Band', home: 'R', tier: 1, cmd: 'Krenko, Tin Street Kingpin', tribe: 'Goblin', look: { k: 'man', skin: '#7fa33f', body: '#8a4b2a', hat: 'ears', arm: 'axe' }, say: 'Ooh! Shiny one! Get it, get it!' },
  { id: 'barbarian', n: 'Hill Barbarian', home: 'R', tier: 1, cmd: 'Lovisa Coldeyes', tribe: 'Barbarian Warrior Berserker', look: { k: 'man', body: '#a5562f', hair: '#c9471f', hat: 'horned', arm: 'axe' }, say: 'Less talking. More hitting.' },
  { id: 'minotaur', n: 'Minotaur Champion', home: 'RX', tier: 2, cmd: 'Neheb, the Worthy', tribe: 'Minotaur', look: { k: 'man', skin: '#7a4a2c', body: '#5e2f1c', hat: 'horned', arm: 'axe' }, say: 'This road is a maze now. My maze.' },
  { id: 'pyro', n: 'Pyromancer', home: 'R', tier: 2, cmd: 'Imodane, the Pyrohammer', tribe: 'Elemental Shaman', look: { k: 'mage', body: '#c23b1e', trim: '#ffc23a', arm: 'flame' }, say: 'Everything here burns. I checked.' },
  { id: 'dragon', n: 'Young Dragon', home: 'R', tier: 3, cmd: 'Lathliss, Dragon Queen', tribe: 'Dragon', look: { k: 'dragon', body: '#c8402a', dark: '#6f1d14', belly: '#f0b45a' }, say: 'A shadow the size of a barn slides over you.' },
  // green
  { id: 'elf', n: 'Elf Warden', home: 'G', tier: 1, cmd: 'Dwynen, Gilt-Leaf Daen', tribe: 'Elf', look: { k: 'man', body: '#3f7d3a', cape: '#27502a', hair: '#e2c56b', hat: 'ears', arm: 'bow' }, say: 'You step on roots older than your kingdom.' },
  { id: 'spider', n: 'Web Weaver', home: 'G', tier: 1, cmd: 'Arasta of the Endless Web', tribe: 'Spider', look: { k: 'spider', body: '#4a3b2a', dark: '#1f1710' }, say: 'A thread tightens around your ankle.' },
  { id: 'snake', n: 'Orochi Hunter', home: 'G', tier: 2, cmd: 'Seshiro the Anointed', tribe: 'Snake', look: { k: 'worm', body: '#5d8f3a', dark: '#2f5320' }, say: 'Sssstay a while.' },
  { id: 'packleader', n: 'Pack Leader', home: 'G', tier: 2, cmd: 'Tolsimir Wolfblood', tribe: 'Wolf Elf', look: { k: 'beast', body: '#8b8f94', dark: '#4b4f55' }, say: 'A howl. Then a dozen more.' },
  { id: 'dino', n: 'Thunderfoot', home: 'G', tier: 3, cmd: 'Ghalta, Primal Hunger', tribe: 'Dinosaur Beast', look: { k: 'dragon', body: '#5f8a4a', dark: '#2f4a24', belly: '#cfd99a' }, say: 'The puddles tremble.' },
  // two colours: borderlands and the waste
  { id: 'judith', n: 'Carnival Killer', home: 'BRX', tier: 3, cmd: 'Judith, the Scourge Diva', tribe: 'Vampire Goblin Warrior', look: { k: 'man', skin: '#eadfe2', body: '#8d1230', cape: '#f0b400', hair: '#1b0f14', arm: 'sword' }, say: 'And now, for my next act: you.' },
  { id: 'meren', n: 'Bone Witch', home: 'BGX', tier: 3, cmd: 'Meren of Clan Nel Toth', tribe: 'Zombie Shaman Elf', look: { k: 'mage', body: '#4a4a2a', trim: '#b7d66b', arm: 'staff' }, say: 'Nothing stays buried near me.' },
  { id: 'aurelia', n: 'Legion Warleader', home: 'WRX', tier: 3, cmd: 'Aurelia, the Warleader', tribe: 'Soldier Angel', look: { k: 'wing', body: '#b8322a', wing: '#f6e9d0', hair: '#d8742a' }, say: 'Twice. I always strike twice.' },
  { id: 'niv', n: 'Storm Dragon', home: 'URX', tier: 3, cmd: 'Niv-Mizzet, the Firemind', tribe: 'Wizard Dragon Drake', look: { k: 'dragon', body: '#3b62a8', dark: '#1e2f5c', belly: '#e07a3a' }, say: 'I already know how this ends. Humor me.' },
  { id: 'ojutai', n: 'Cloud Hermit', home: 'WUX', tier: 3, cmd: 'Dragonlord Ojutai', tribe: 'Bird Spirit', look: { k: 'dragon', body: '#e6eef5', dark: '#7f9db8', belly: '#cfe7ff' }, say: 'Sit. Breathe. Lose.' },
  { id: 'griffin', n: 'Sky Patrol', home: 'W', tier: 1, cmd: 'Lieutenant Kirtar', tribe: 'Bird Soldier', look: { k: 'wing', body: '#c9a25a', wing: '#f3ead2', hair: '#8a5a2a' }, say: 'Halt! This air is spoken for.' },
  { id: 'cats', n: 'Leonin Pride', home: 'W', tier: 2, cmd: 'Kemba, Kha Regent', tribe: 'Cat', look: { k: 'man', skin: '#d9a85a', body: '#f1ead2', cape: '#c9a227', hair: '#f0d08c', hat: 'ears', arm: 'spear' }, say: 'The pride eats first.' },
  { id: 'kami', n: 'Restless Kami', home: 'U', tier: 1, cmd: 'Kami of the Crescent Moon', tribe: 'Spirit Moonfolk', look: { k: 'mage', body: '#bfe0f2', trim: '#5cc3ff', arm: 'staff' }, say: 'Drink from the moon with me, then drown.' },
  { id: 'mirror', n: 'Mirror Queen', home: 'U', tier: 3, cmd: 'Meloku the Clouded Mirror', tribe: 'Illusion Spirit Moonfolk', look: { k: 'wing', body: '#8fb7e8', wing: '#dff2ff', hair: '#ffffff' }, say: 'Which of us do you think is standing here?' },
  { id: 'baron', n: 'Vampire Baron', home: 'B', tier: 3, cmd: 'Anowon, the Ruin Sage', tribe: 'Vampire', look: { k: 'man', skin: '#e6dce4', body: '#1f1a2b', cape: '#8d1230', hair: '#d9d3e6', arm: 'staff' }, say: 'You have such an old name in your blood. Let me read it.' },
  { id: 'pirate', n: 'Lava Pirate', home: 'RU', tier: 1, cmd: 'Captain Lannery Storm', tribe: 'Pirate', look: { k: 'man', body: '#a5302a', cape: '#28304a', hair: '#e07a3a', hat: 'hood', arm: 'sword' }, say: 'Your ship or your cards! No ship? Fine.' },
  { id: 'fang', n: 'Fang Druid', home: 'G', tier: 1, cmd: 'Fynn, the Fangbearer', tribe: 'Snake Spider Insect', look: { k: 'man', body: '#6b7a2f', cape: '#3c2f1c', hair: '#d9d3c0', arm: 'axe' }, say: 'One bite is enough.' },
  { id: 'fungus', n: 'Spore Walker', home: 'BG', tier: 2, cmd: 'Slimefoot, the Stowaway', tribe: 'Fungus Saproling Insect Plant', look: { k: 'man', skin: '#b7d66b', body: '#7a5c8a', hat: 'hood', cape: '#c0453a' }, say: '…puff.' },
  { id: 'faerie', n: 'Faerie Trickster', home: 'UB', tier: 2, cmd: 'Wydwen, the Biting Gale', tribe: 'Faerie Rogue', look: { k: 'wing', body: '#4a3a7a', wing: '#b9a8f0', hair: '#1f1a2b' }, say: 'You dropped something. Your guard.' },
  { id: 'orochi', n: 'Orochi Sage', home: 'UG', tier: 2, cmd: 'Kaseto, Orochi Archmage', tribe: 'Snake Wizard Merfolk', look: { k: 'worm', body: '#3f9e8a', dark: '#1f5a50' }, say: 'You are already hypnotized. Sssee?' },
  { id: 'geist', n: 'Lantern Ghost', home: 'WU', tier: 3, cmd: 'Geist of Saint Traft', tribe: 'Spirit Cleric', look: { k: 'mage', skin: '#cfe7ff', body: '#dfeaf5', trim: '#8fc7ff', arm: 'staff' }, say: 'I died on this road. Company would be nice.' },
  { id: 'elenda', n: 'Dusk Saint', home: 'WB', tier: 3, cmd: 'Elenda, the Dusk Rose', tribe: 'Vampire Knight Cleric', look: { k: 'man', skin: '#efe2dc', body: '#c9a227', cape: '#3a0d1c', hair: '#1b0f14', hat: 'plume', arm: 'sword' }, say: 'Every death makes me stronger. Start with yours.' },
  { id: 'cyclops', n: 'Boulder Cyclops', home: 'RG', tier: 3, cmd: 'Borborygmos', tribe: 'Cyclops Giant Beast Ogre', look: { k: 'man', skin: '#c98a5a', body: '#5f4a2c', hair: '#3a2c1c', hat: 'horned', arm: 'axe', big: 1 }, say: 'CRUSH THEM!' },
  { id: 'dromoka', n: 'Scale Guardian', home: 'WG', tier: 3, cmd: 'Dromoka, the Eternal', tribe: 'Dragon Soldier Warrior', look: { k: 'dragon', body: '#e6d9a8', dark: '#7a6b3a', belly: '#fff7dc' }, say: 'The strong protect. You may prove that you are strong.' }
];
// The law of a ruin counts for both sides; the relic of a lord works for the lord alone. Cards that lie on the table from the start.
let LAWS = { W: 'Crusade', U: 'Howling Mine', B: 'Bad Moon', R: 'Mass Hysteria', G: 'Rites of Flourishing' };
let RELICS = { W: 'Glorious Anthem', U: 'Propaganda', B: 'Phyrexian Arena', R: 'Fervor', G: 'Garruk\'s Uprising' };
let RIVAL = { at: [4, 10, 18, 28], life: [20, 27, 34, 42], say: ['So you are the one they talk about in Crossroads. I expected someone taller.', 'I have been practicing. Have you, or did you just walk around collecting flowers?', 'Every town I enter, they ask me about you. That ends today.', 'No tricks and no excuses this time. If you win, you deserve the Spire more than I do.'] };
// One is chosen at every new level
const PERKS = {
  vigor: { n: 'Vigor', x: '+2 life at the start of every duel.', max: 4, do: { life: 2 } },
  haggle: { n: 'Haggler', x: 'Everything in markets costs 12 % less.', do: { price: 0.12 } },
  eye: { n: 'Collector’s Eye', x: 'One more card to choose from after each victory.', do: { pick: 1 } },
  calm: { n: 'Steady Hands', x: 'In the first duel of every day your first opening hand has three or four lands.', do: { hand: 1, if: 'first' } },
  trail: { n: 'Trailblazer', x: 'You walk everywhere as fast as on a road.', do: { road: 1 } },
  tongue: { n: 'Silver Tongue', x: 'Bribes cost half, and quests pay 30 % more gold.', do: { bribe: 0.5, quest: 0.3 } },
  nose: { n: 'Treasure Sense', x: 'Chests and roadside encounters appear on your map.', do: { nose: 1 } },
  grit: { n: 'Grit', x: 'A defeat costs you no gold.', do: { grit: 1 } },
  land: { n: 'Head Start', x: 'In the first duel of every day you begin with a basic land from your library on the battlefield.', lv: 5, do: { land: 1, if: 'first' } }
};
let LORDS = [
  { id: 'lordW', n: 'Seraphine the Unbending', c: 'W', cmd: 'Avacyn, Angel of Hope', tribe: 'Angel Knight', look: { k: 'wing', body: '#fff8dc', wing: '#ffe9a8', hair: '#f2d36b', big: 1 }, say: 'Order is mercy. Kneel, and be spared the lesson.' },
  { id: 'lordU', n: 'Mnemon of the Drowned Tower', c: 'U', cmd: 'Arcanis the Omnipotent', tribe: 'Wizard Sphinx', look: { k: 'mage', body: '#1f4fa3', trim: '#8fe3ff', arm: 'staff', big: 1 }, say: 'I have read every move you will make. Shall we skip to the end?' },
  { id: 'lordB', n: 'Morgath the Hollow Queen', c: 'B', cmd: 'Sheoldred, Whispering One', tribe: 'Zombie Horror Demon', look: { k: 'mage', body: '#1c1422', trim: '#c23bd1', arm: 'staff', big: 1 }, say: 'Come closer. The dead are such poor company.' },
  { id: 'lordR', n: 'Vharok Ashmaw', c: 'R', cmd: 'Drakuseth, Maw of Flames', tribe: 'Dragon', look: { k: 'dragon', body: '#a31f12', dark: '#3f0a06', belly: '#ff9a2e', big: 1 }, say: 'I was burning kingdoms when your kind learned to dig wells.' },
  { id: 'lordG', n: 'Old Mother Thornwald', c: 'G', cmd: 'Vorinclex, Monstrous Raider', tribe: 'Beast Elf', look: { k: 'spider', body: '#2f5a2a', dark: '#132a10', big: 1 }, say: 'Grow, or be grown over.' }
].map(x => ({ ...x, tier: 4 }));
let LAST = { id: 'last', n: 'The Planar Tyrant', tier: 5, cmd: 'Child of Alara', tribe: 'Dragon Angel Demon Sphinx Hydra', c: 'WUBRG', look: { k: 'mage', body: '#e8e8f0', trim: '#ff5ad1', arm: 'staff', big: 1 }, say: 'Five locks, five keys, and you turned them all for me.' };
// How strong a creature's deck is built (tier of cards.js) and the life it starts with, by its tier
const DECKTIER = [0, 0, 1, 3, 4, 4], LIFE = { 1: 15, 2: 22, 3: 30, 4: 36, 5: 55 };
// Commanders to begin with
let STARTERS = [
  ['Kwende, Pride of Femeref', 'Knight Soldier', 'Knights who strike first, and twice'],
  ['Naru Meha, Master Wizard', 'Wizard', 'Wizards with quick hands'],
  ['Vito, Thorn of the Dusk Rose', 'Vampire', 'Every drop you gain, they lose'],
  ['Pashalik Mons', 'Goblin', 'Goblins who explode on the way out'],
  ['Yeva, Nature\'s Herald', 'Elf', 'Elves out of nowhere, on any turn'],
  ['Raff Capashen, Ship\'s Mage', 'Soldier Wizard Bird', 'Quick flash tricks'],
  ['Tegwyll, Duke of Splendor', 'Faerie Rogue', 'Sneaky Faeries'],
  ['Sethron, Hurloon General', 'Minotaur', 'Minotaurs who hit harder together'],
  ['Grumgully, the Generous', 'Goblin Shaman Elemental Warrior', 'Everything a bit bigger'],
  ['Lathiel, the Bounteous Dawn', 'Unicorn Cat Cleric', 'Lifelink and growing Unicorns'],
  ['Ravos, Soultender', 'Cleric Spirit', 'The fallen come back, one a turn'],
  ['Balmor, Battlemage Captain', 'Wizard Shaman', 'Spells pump the team'],
  ['Dina, Soul Steeper', 'Druid Zombie Elf Insect', 'Drain drop by drop'],
  ['Wyleth, Soul of Steel', 'Soldier Warrior Knight', 'One armed hero, many cards'],
  ['Tatyova, Benthic Druid', 'Merfolk Druid Snake', 'Lands, life and cards'],
  ['Rin and Seri, Inseparable', 'Dog Cat', 'Cats and Dogs, best friends'],
  ['Kykar, Wind\'s Fury', 'Spirit Bird Monk', 'Every spell brings a Spirit'],
  ['Kangee, Sky Warden', 'Bird', 'The whole sky attacks'],
  ['Varina, Lich Queen', 'Zombie', 'Zombies in three colors'],
  ['Rith, Liberated Primeval', 'Dragon', 'Slow, large and on fire: Dragons'],
  ['Admiral Beckett Brass', 'Pirate', 'Pirates who take what they like'],
  ['Lord Skitter, Sewer King', 'Rat', 'Rats, and then more Rats']
];
// Things that you own: relics from boons.js and deep.js, equipment from gear.js
const ITEMS = {};
if (typeof module !== 'undefined') module.exports = { DECKTIER, LIFE, FOES, LORDS, LAST, STARTERS, ITEMS, LAWS, RELICS, RIVAL, PERKS };
