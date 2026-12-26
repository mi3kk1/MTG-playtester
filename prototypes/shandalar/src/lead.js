// Who leads a deck fits what has happened so far. After the second and the fourth castle somebody steps forward who has a reason to,
// and whoever leads your deck can come out of the story changed. Markets only know legends of this world whose hour has come
// [how many castles have fallen, card, why now]
const COMERS = {
  shandalar: [
    [2, "Jhoira, Weatherlight Captain", "A ship that sails between the planes has run aground in the broken sky. Its captain is looking for a way out, and you seem to make holes."],
    [2, "Tiana, Ship's Caretaker", "An angel with a tool belt. She has already repaired your cart without being asked."],
    [2, "Arvad the Cursed", "A knight who lives on blood and is ashamed of it. After two fallen castles he believes that a curse can end."],
    [2, "Captain Sisay", "She collects people the way others collect relics. Your name has been on her list since the second castle."],
    [4, "Multani, Yavimaya's Avatar", "A forest has got up and walked here. Wherever a seal broke, something is growing again."],
    [4, "Lyra Dawnbringer", "She has been following the light of the broken seals. “You are nearly there. Let me go first.”"],
    [4, "Adeliz, the Cinder Wind", "With so many lords gone, the sky is free again. She flies through it, on fire and very pleased."],
    [4, "Jolrael, Mwonvuli Recluse", "She has lived alone in the forest for years. The animals have told her about you."]
  ],
  zendikar: [
    [2, "Mina and Denn, Wildborn", "Elves, twins, never of one opinion. About you they are."],
    [2, "Orah, Skyclave Hierophant", "He has prayed in the falling Skyclaves for the dead of every expedition. The living interest him now, too."],
    [2, "Noyan Dar, Roil Shaper", "The Roil listens to him, sometimes. With two anchors awake, it listens more often."],
    [2, "Zada, Hedron Grinder", "She grinds hedrons into weapons. The scholars of Sea Gate faint when they watch."],
    [4, "Omnath, Locus of Creation", "The rage has gone out of the mountain. What is left has all the colors of the land that you have woken."],
    [4, "Linvala, Shield of Sea Gate", "The angel who lost to you has thought about it for a long time. Now she stands on the sea wall."],
    [4, "Moraug, Fury of Akoum", "A minotaur who only runs forward. Finally there is something in front that is worth it."],
    [4, "Kiora, Sovereign of the Deep", "She has brought half an ocean along. “Your titan is standing in my water.”"]
  ],
  ravnica: [
    [2, "Exava, Rakdos Blood Witch", "She only plays for full houses. The war is sold out."],
    [2, "Emmara, Soul of the Accord", "She has spoken with every guild, and every guild has lied to her. You are the first who simply did something."],
    [2, "Savra, Queen of the Golgari", "The dead under the city have seen every street in which you have fought. They have told their queen."],
    [2, "Krenko, Tin Street Kingpin", "Two gods are down, and the black market is up again. He calls that a partnership."],
    [4, "Niv-Mizzet Reborn", "The dragon was ash. All ten guilds have brought him back, and he remembers who made that possible."],
    [4, "Rakdos, the Showstopper", "The demon has heard that the finale is coming. He refuses to watch it from the cheap seats."],
    [4, "Ruric Thar, the Unbowed", "Two heads, two opinions, one address: somebody has told both of them where the big dragon lives."],
    [4, "Feather, the Redeemed", "Her wings were taken away because she did the right thing. Now everybody needs wings."]
  ],
  innistrad: [
    [2, "Odric, Lunarch Marshal", "He has hunted people for the church. Then he read the names on his list aloud."],
    [2, "Geist of Saint Traft", "He protected this land when he was alive. Two fallen lords were enough to wake him."],
    [2, "Kaya, Geist Hunter", "She has come for one ghost and has found ten thousand. She could use company."],
    [2, "Olivia, Mobilized for War", "Mad angels ruin every party. For the first time, the vampires are on the side of the living."],
    [4, "Sorin of House Markov", "He made the angel. He has come to see who will have to break her."],
    [4, "Sigarda, Host of Herons", "The only sister who still hears your prayers. She flies ahead of you, against her own family."],
    [4, "Thalia and The Gitrog Monster", "Nobody knows how she has talked it into this. She sits on its back and says that it is ticklish."],
    [4, "Ulrich of the Krallenhorde", "The packs have a new leader, and he has smelled fear in Thraben. It wasn’t yours."]
  ],
  phyrexia: [
    [2, "Melira, Sylvok Outcast", "The oil has no power over her. Now that two praetors are gone, she dares to come out of the tunnels."],
    [2, "Glissa, the Traitor", "She served them once, or still does. She says that Norn has more enemies than friends."],
    [2, "Kemba, Kha Regent", "The last of the cat folk have found her. Now that two praetors are gone, she forges weapons again instead of graves."],
    [2, "Urtet, Remnant of Memnarch", "A little myr from a time before the oil. It remembers the old world, and it would like to have it back."],
    [4, "Otharri, Suns' Glory", "Five suns have gone out over this world. This one has burned itself free."],
    [4, "Ixhel, Scion of Atraxa", "She was made to obey. Somewhere between the fourth throne and the fifth she has begun to ask questions."],
    [4, "Neyali, Suns' Vanguard", "She has gathered everyone who can still hold a hammer. They are waiting for your sign."],
    [4, "Jor Kadeen, the Prevailer", "He leads the last Mirrans. “We have run for long enough. Today we walk toward them.”"]
  ]
};
const FORMS = {
  "Raff Capashen, Ship's Mage": "Raff, Weatherlight Stalwart",
  "Admiral Beckett Brass": "Admiral Brass, Unsinkable",
  "Omnath, Locus of the Roil": "Omnath, Locus of Creation",
  "Drana, Kalastria Bloodchief": "Drana, Liberator of Malakir",
  "Drana, Liberator of Malakir": "Drana, the Last Bloodchief",
  "General Tazri": "Tazri, Beacon of Unity",
  "Akiri, Line-Slinger": "Akiri, Fearless Voyager",
  "Tajic, Blade of the Legion": "Tajic, Legion's Edge",
  "Tolsimir Wolfblood": "Tolsimir, Friend to Wolves",
  "Agrus Kos, Wojek Veteran": "Agrus Kos, Eternal Soldier",
  "Zegana, Utopian Speaker": "Prime Speaker Zegana",
  "Ghost Council of Orzhova": "Obzedat, Ghost Council",
  "Thalia, Guardian of Thraben": "Thalia, Heretic Cathar",
  "Thalia, Heretic Cathar": "Thalia and The Gitrog Monster",
  "Ghoulcaller Gisa": "Gisa and Geralf",
  "Sigarda, Heron's Grace": "Sigarda, Host of Herons",
  "Jor Kadeen, First Goldwarden": "Jor Kadeen, the Prevailer",
  "Thrun, the Last Troll": "Thrun, Breaker of Silence",
  "Slobad, Goblin Tinkerer": "Slobad, Iron Goblin",
  "Ezuri, Renegade Leader": "Ezuri, Claw of Progress"
};
// nobody who still stands against you in this story
const isFoe = n => [...FOES, ...LORDS, ...ST.lasts].some(f => f.cmd === n);
const comers = () => COMERS[ST.id].filter(([k, n]) => k <= lords() && find(n) && !isFoe(n));
// for the markets: legends of this world within these colors
function legendsNow(r, col) {
  const L = [...new Set([...STARTERS.map(q => q[0]), ...comers().map(q => q[1])])].filter(n => find(n) && C.within(n, col) && !owned(n) && !isFoe(n));
  return L.length ? r.mix(L).slice(0, 1) : C.legends(r, col, 1);
}
function leadPicks() {
  const r = C.rng(C.hash(SV.seed + 'lead' + lords())), k = lords() < 4 ? 2 : 4, f = FORMS[SV.deck.cmd], near = n => [...find(n).ci].some(c => ci().includes(c));
  const L = r.mix(COMERS[ST.id].filter(([s, n]) => s === k && find(n) && !owned(n) && !isFoe(n) && n !== f)).sort((a, b) => near(b[1]) - near(a[1]));
  return [...(f && find(f) && !owned(f) && !isFoe(f) ? [[k, f, `${SV.deck.cmd} is not the one you set out with anymore. What you have been through together shows.`]] : []), ...L].slice(0, 3);
}
const leadDue = () => { if ([2, 4].includes(lords())) (SV.due ??= []).push('lead'); };
Object.assign(MORE.PAN, {
  lead: () => { const L = leadPicks(); return box('zwide', `<h1>Somebody steps forward</h1><p>${lords() < 4 ? 'Two castles have fallen, and people have noticed. Your fire is no longer a lonely one in the evening.' : 'Only one castle is left. Whoever comes to you now knows exactly what for.'} One of them will come along. You can build a deck around them at any time.</p><div class="zlead">${L.map(([, n, t]) => `<div>${tile(n, 'leaddo', { foot: `${chip(C.rarity(n))}${byHand([n]).length ? ' <small>not fully automatic</small>' : ''}` })}<p>${t}</p></div>`).join('')}</div><div class="ac">${btn('leaddo', 'Share only the fire<small>120 gold for the road</small>')}</div>`); }
});
Object.assign(MORE.D, {
  leaddo(d) {
    if (!SV.due?.includes('lead') || (d.n && !leadPicks().some(q => q[1] === d.n))) return;
    SV.due.splice(SV.due.indexOf('lead'), 1);
    if (d.n) { gain(d.n); SND.fx('level'); chron(`${esc(d.n)} joins ${esc(SV.name)} at the fire.`, 'fate'); toast(`${d.n} joins your collection.`, 'good'); } else SV.gold += 120, SND.fx('coin');
    close();
  }
});
