// Card side of the adventure: which cards exist in the world, how strong and rare they are, and how decks are built.
// Uses only the engine's card database (find, NAMES), so it runs the same in the page and in Node tests.
const makeCards = ({ find, NAMES, TOK = [] }) => {
  const TH = typeof THEMES !== 'undefined' ? { THEMES, FITS, KIN } : require('./themes.js');
  const WUBRG = 'WUBRG';
  const BASIC = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
  const isBasic = n => /^(Plains|Island|Swamp|Mountain|Forest|Wastes)$/.test(n);
  // seeded random numbers (mulberry32): the world and the shops are the same after loading a save
  const rng = seed => {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = n => Math.floor(f() * n);
    f.pick = L => L[f.int(L.length)];
    f.mix = L => {
      const R = [...L];
      for (let i = R.length - 1; i > 0; i--) {
        const j = f.int(i + 1);
        [R[i], R[j]] = [R[j], R[i]];
      }
      return R;
    };
    return f;
  };
  const hash = s => {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  };

  // Spells by colour: common | uncommon | rare. Names the engine doesn't fully automate are dropped when the game starts.
  const SPELLS = {
    W: `Pacifism;Raise the Alarm;Divine Offering;Disenchant;Kor Skyfisher;Angelic Edict;Gideon's Reproach;Triplicate Spirits;Glorious Anthem;Honor of the Pure;Sandblast;Holy Light;Inspired Charge;Rally the Peasants;Kill Shot;Take Vengeance;Smite the Monstrous;Valorous Stance;Seal Away;Luminous Bonds;Chaplain's Blessing;Captain's Call;Knight Watch;Gather the Townsfolk;Servo Exhibition;Trumpet Blast;Excoriate;Rebuke;Divine Verdict;Revitalize;Angelic Gift;Spectral Procession;Battle Screech
|Swords to Plowshares;Path to Exile;Oblivion Ring;Journey to Nowhere;Banishing Light;Condemn;Condescend;Unexpectedly Absent;Council's Judgment;Generous Gift;Return to Dust;Intangible Virtue;Day of Judgment;Dawn of Hope;Mentor of the Meek;Declaration in Stone;Prison Realm;Conclave Tribunal;Cast Out;Fateful Absence;Secure the Wastes;Martial Coup;History of Benalia
|Wrath of God;Austere Command;Smothering Tithe;Rout;Hallowed Burial;Cathars' Crusade;True Conviction;Akroma's Will;Entreat the Angels;Land Tax;Enlightened Tutor;Elspeth, Sun's Champion;Elspeth, Knight-Errant;Gideon Jura;Ajani Goldmane;Farewell;Kindred Boon;Luminarch Ascension;Teferi's Protection`,
    U: `Divination;Cancel;Unsummon;Opt;Ponder;Preordain;Essence Scatter;Negate;Claustrophobia;Frost Breath;Inspiration;Quicken;Think Twice;Sleep;Convolute;Mana Leak;Counterspell;Vapor Snag;Into the Roil;Boomerang;Exclude;Repulse;Impulse;Anticipate;Tidings;Concentrate;Disperse;Syncopate;Dissolve;Bubble Snare;Capture Sphere;Ice Over;Glimmer of Genius;Brainstorm;Talrand's Invocation;Serum Visions;Quick Study;Rush of Knowledge
|Remand;Fact or Fiction;Forbid;Arcane Denial;Memory Lapse;Pongify;Rapid Hybridization;Reality Shift;Evacuation;Mulldrifter;Compulsive Research;Treasure Cruise;Dig Through Time;Control Magic;Opposition;Mystic Confluence;Frantic Search;Blue Sun's Zenith;Capsize;Rhystic Study;Mystic Remora;Whelming Wave;Dissipate;Propaganda;Dismiss
|Cyclonic Rift;Force of Will;Mana Drain;Time Warp;Temporal Manipulation;Bribery;Treachery;Stroke of Genius;Mind's Desire;Jace, the Mind Sculptor;Jace Beleren;Devastation Tide;Crush of Tentacles;Time Stretch;Mystical Tutor;Pact of Negation;Force of Negation;Consecrated Sphinx;Fierce Guardianship;Mana Vortex`,
    B: `Murder;Doom Blade;Go for the Throat;Sign in Blood;Night's Whisper;Disfigure;Raise Dead;Gravedigger;Duress;Mind Rot;Tendrils of Corruption;Victim of Night;Cast Down;Eviscerate;Read the Bones;Diabolic Edict;Cruel Edict;Terror;Dark Ritual;Bone Splinters;Grasp of Darkness;Last Gasp;Vampire's Bite;Corrupt;Moan of the Unhallowed;Dark Banishing;Certain Death;Vicious Offering;Feast of Blood;Drain Life;Sorin's Thirst;Essence Drain;Tragic Slip;Snuff Out;Undying Evil;Geth's Verdict
|Hero's Downfall;Damnable Pact;Phyrexian Arena;Exsanguinate;Animate Dead;Reanimate;Victimize;Putrefy;Ambition's Cost;Skeletal Scrying;Promise of Power;Crypt Ghast;Dictate of Erebos;Pestilence;Crypt Rats;Languish;Black Sun's Zenith;Toxic Deluge;Infernal Grasp;Feed the Swarm;Snuff Out;Gray Merchant of Asphodel;Diabolic Tutor;Deadly Dispute;Village Rites;Read the Bones;Bitterblossom
|Damnation;Demonic Tutor;Vampiric Tutor;Necropotence;Living Death;Decree of Pain;Mutilate;Grave Pact;Liliana Vess;Liliana of the Veil;Kindred Dominance;In Garruk's Wake;Rise of the Dark Realms;Black Market;Yawgmoth's Will;Phyrexian Reclamation;Cabal Coffers;Bolas's Citadel;Syphon Mind`,
    R: `Shock;Lightning Strike;Lightning Bolt;Incinerate;Searing Spear;Volcanic Hammer;Fireblast;Lava Spike;Stone Rain;Shatter;Smash to Smithereens;Krenko's Command;Dragon Fodder;Hordeling Outburst;Act of Treason;Threaten;Lava Axe;Trumpet Blast;Goblin War Drums;Brute Strength;Fiery Temper;Flame Slash;Burst Lightning;Magma Jet;Pillar of Flame;Mogg Infestation;Seismic Shudder;Tormenting Voice;Thrill of Possibility;Cathartic Reunion;Fissure;Demolish;Puncture Blast;Brimstone Volley;Pyrotechnics;Rolling Thunder;Skred;Flames of the Firebrand;Electrickery
|Chain Lightning;Fireball;Disintegrate;Earthquake;Pyroclasm;Anger of the Gods;Sulfuric Vortex;Goblin Bombardment;Impact Tremors;Mizzium Mortars;Vandalblast;Chaos Warp;Faithless Looting;Beetleback Chief;Siege-Gang Commander;Fiery Confluence;Slagstorm;Sweltering Suns;Abrade;Staggershock;Molten Rain;Banefire;Blaze;Fires of Yavimaya;Fervor;Dragon Tempest;Light Up the Stage;Wrenn's Resolve;Jeska's Will;Fanatic of Mogis
|Blasphemous Act;Shivan Dragon;Insurrection;Wheel of Fortune;Past in Flames;Purphoros, God of the Forge;Chandra, Torch of Defiance;Chandra Nalaar;Chandra Ablaze;Inferno Titan;Star of Extinction;Obliterate;Warp World;Shared Animosity;Goblin King;Outpost Siege;Koth of the Hammer;Mana Geyser;Comet Storm;Crater's Claws;Fury of the Horde;Gamble`,
    G: `Giant Growth;Rampant Growth;Cultivate;Kodama's Reach;Farseek;Prey Upon;Naturalize;Fog;Explore;Overrun;Harmonize;Nature's Lore;Search for Tomorrow;Rancor;Titanic Growth;Hurricane;Windstorm;Plummet;Savage Swipe;Rabid Bite;Epic Confrontation;Sakura-Tribe Elder;Elvish Visionary;Wild Growth;Overgrowth;Utopia Sprawl;Call of the Herd;Beast Attack;Penumbra Spider;Return to Nature;Pounce;Hunger of the Howlpack;Howl of the Night Pack;Crushing Canopy;Aerial Volley;Bramblecrush;Ambush Viper;Briarpack Alpha;Primal Rage
|Beast Within;Krosan Grip;Eternal Witness;Reclamation Sage;Acidic Slime;Wood Elves;Farhaven Elf;Elvish Rejuvenator;Overwhelming Instincts;Collective Unconscious;Hunter's Insight;Hunter's Prowess;Rishkar's Expertise;Skyshroud Claim;Explosive Vegetation;Garruk's Uprising;Elemental Bond;Guardian Project;Beast Whisperer;Lurking Predators;Kindred Summons;Inspiring Call;Squall Line;Triumph of the Hordes;Return of the Wildspeaker;Evolution Charm;Nissa's Pilgrimage;Khalni Heart Expedition
|Overwhelming Stampede;Craterhoof Behemoth;Doubling Season;Parallel Lives;Tooth and Nail;Green Sun's Zenith;Finale of Devastation;Natural Order;Sylvan Library;Survival of the Fittest;Garruk Wildspeaker;Garruk, Primal Hunter;Avenger of Zendikar;Zendikar Resurgent;Boundless Realms;Heroic Intervention;Worldly Tutor;Greater Good;Exploration;Abundance;Primal Surge;Terastodon`,
    C: `Mind Stone;Star Compass;Commander's Sphere;Pristine Talisman;Manalith;Fellwar Stone;Bonesplitter;Vulshok Morningstar;Short Sword;Leonin Scimitar;Trusty Machete;Loxodon Warhammer;Ornithopter;Pilgrim's Eye;Burnished Hart;Bottle Gnomes;Traveler's Amulet;Wayfarer's Bauble;Darksteel Ingot;Coldsteel Heart;Juggernaut;Icy Manipulator;Hedron Archive;Worn Powerstone;Solemn Simulacrum;Prophetic Prism;Cultist's Staff;Jayemdae Tome;Stone Golem;Kite Shield;Accorder's Shield
|Sol Ring;Arcane Signet;Thought Vessel;Swiftfoot Boots;Lightning Greaves;Whispersilk Cloak;Thran Dynamo;Gilded Lotus;Everflowing Chalice;Mind's Eye;Steel Hellkite;Wurmcoil Engine;Duplicant;Palladium Myr;Skullclamp;Relic of Progenitus;Nevinyrral's Disk;Oblivion Stone;Unstable Obelisk;Meteor Golem;Ugin's Construct;Batterskull;Blackblade Reforged;Hammer of Nazahn
|Mana Crypt;Mana Vault;Grim Monolith;Sword of Fire and Ice;Sword of Feast and Famine;Sword of Light and Shadow;Umezawa's Jitte;Basalt Monolith;Ugin, the Spirit Dragon;Karn Liberated;Blightsteel Colossus;Darksteel Colossus;Myr Battlesphere;Triplicate Titan;Mox Diamond;Chrome Mox;Coat of Arms;Panharmonicon;The Great Henge;Black Lotus;Akroma's Memorial;Eldrazi Monument`,
    M: `Terminate;Putrefy;Mortify;Lightning Helix;Electrolyze;Agony Warp;Bituminous Blast;Watchwolf;Selesnya Charm;Fires of Yavimaya;Hull Breach;Azorius Charm;Recoil;Undermine;Absorb;Dreadbore;Rakdos Charm;Boros Charm;Izzet Charm;Gruul Charm;Golgari Charm;Call of the Conclave;Coiling Oracle;Growth Spiral;Warleader's Helix
|Vindicate;Anguished Unmaking;Assassin's Trophy;Abrupt Decay;Utter End;Pernicious Deed;Maelstrom Pulse;Mystic Snake;Supreme Verdict;Sphinx's Revelation;Assemble the Legion;Aurelia's Fury;Dovin's Veto;Baleful Strix;Bloodbraid Elf;Kitchen Finks;Dimir Charm;Damnable Pact;Collective Brutality;Prophetic Bolt;Expansion // Explosion
|Teferi, Hero of Dominaria;Ajani Vengeant;Sorin, Lord of Innistrad;Vraska the Unseen;Mirari's Wake;Merciless Eviction;Aura Shards;Notion Thief;Epic Experiment;Rakdos's Return;Sarkhan Vol;Kiora, the Crashing Wave;Domri Rade;Ral Zarek;Lightning Reaver;Debt to the Deathless`
  };
  // The official Game Changers and the cards banned in Commander (prints.js, from the card data). Those Game Changers that the
  // engine plays by itself are the treasure of the vaults (vaults.js) and are kept out of everything else: chests, shops,
  // quests, rewards and the decks of opponents. Banned cards are nowhere at all.
  const LAW = typeof CHANGERS !== 'undefined' ? { CHANGERS, BANNED } : require('./prints.js'), GC = [], banned = new Set(LAW.BANNED);
  // cards that only exist in crossover sets (Universes Beyond) or Secret Lairs are no part of this world (prints.js)
  const GONE = (() => { const b = atob(typeof NEVER !== 'undefined' ? NEVER : require('./prints.js').NEVER), S = new Set(); for (let i = 0; i < b.length; i += 2) S.add(NAMES[b.charCodeAt(i) * 256 + b.charCodeAt(i + 1)]); return S; });
  let gone = null;
  const alien = c => (gone ??= GONE()).has((c.front || c).n);
  const okCard = c => c && !c.un && !alien(c) && !banned.has((c.front || c).n) && !/^A-/.test(c.n) && !(c.back && c.mode && c.mode !== 'Spl' && c.cr === undefined);
  // names from crossover sets don't belong in this world; they are recognizable by their creature types
  const ALIEN = /\b(Hero|Villain|Mutant|Robot|Dalek|Cyberman|Synth|Astartes|Necron|Tyranid|Halfling|Vulcan|Klingon|Doctor|Alien|Time Lord|Employee|Gamer|Contraption|Attraction|Skrull|Kree|Inhuman|Turtle Ninja|Ferengi|Romulan|Borg|Rebel Scientist|Utrom|Guest|Performer|Host|Clown|Ally Rebel)\b/;
  const RAR = new Map(); // strength of a card as we judge it: name -> 0 plain, 1 good, 2 strong, 3 outstanding
  const KWV = { F: 1.6, H: 0.6, T: 0.7, V: 0.4, D: 1.2, L: 1, 1: 0.8, 2: 2, I: 2, X: 1.2, M: 0.6, w: 0.3, K: 0.3, W: 0.6, f: 0.3, d: -1.6, t: -0.4, A: -0.4, j: -0.8, u: 1.2, p: 1.2, 0: 1.4, i: 0.7, 7: -3, e: -2, J: -0.8, E: -0.3 };
  const OPV = { K: 2.4, W: 3, D: 1.5, O: 1.5, L: 0.9, E: 1.3, J: 2.2, U: 1.5, S: 2.4, N: 1.8, R: 1.3, B: 1.2, H: 0.4, P: 0.9, Q: 0.7, i: 1.1, C: 1.6, cp: 2, t: 0.6, w: 0.3 };
  // How much better a creature is than what its mana value should give. About 0 for a plain body.
  const edge = c => {
    const n = x => (/^\d+$/.test(x) ? +x : 2);
    let v = n(c.p) * 1.05 + n(c.q) * 0.75;
    for (const k of c.kw) v += KWV[k] || 0;
    for (const f of c.fx) v += (OPV[f.op] ?? 0.7) * (f.cnd || f.pay || f.tr[0] === 'a' ? 0.6 : 1) * (f.tr === 'u' || f.tr === 'k' ? 1.2 : 1);
    if (c.mana) v += 1.4;
    return v - (c.cmc * 1.75 + 0.7) - (c.c.pips.length > 3 ? 0.4 : 0);
  };
  const ALIEN2 = /Stark|Avenger|Spider-|Hulk|Shinra|Starfleet|Mutant|Bugle|TARDIS|Hobbit|Rohan|Gondor|Mordor|Osgiliath|Isengard|Earth Kingdom|Fire Nation|Water Tribe|Minas|Uruk|Moria|Misty Mountains|Gundabad|Oscorp|HYDRA|SOLDIER|Wakanda|Asgard|Nuka|Vault-Tec|Brotherhood of Steel|Necropolis Guard|Ant-Man/i;
  const CR = []; // every creature of the world that isn't legendary
  const SP = {}; // spells by colour identity, e.g. SP.W, SP[''], SP.WU
  const LEG = []; // legendary creatures by strength, as treasure
  const inited = { v: 0 };
  function init() {
    if (inited.v) return;
    inited.v = 1;
    GC.push(...LAW.CHANGERS.filter(n => { const c = find(n); return c && !c.un && !alien(c); }));
    const miss = [];
    for (const col in SPELLS)
      SPELLS[col].split('|').forEach((L, r) => {
        for (const n of L.split(';').map(x => x.trim()).filter(Boolean)) {
          const c = find(n);
          if (!okCard(c)) {
            miss.push(n);
            continue;
          }
          if (RAR.has(c.n) || c.land || GC.includes(c.n)) continue;
          RAR.set(c.n, r === 2 && c.cmc !== undefined && /Planeswalker/.test(c.t) ? 3 : r);
          (SP[c.ci] ??= []).push(c.n);
        }
      });
    for (const n of ['Wurmcoil Engine', 'Batterskull', 'Steel Hellkite', 'Inferno Titan']) if (RAR.has(n)) RAR.set(n, 3);
    // well-known cards that a formula can't judge: at least rare (2) or mythic (3)
    const FAME = { 3: 'Dockside Extortionist;Craterhoof Behemoth;Avenger of Zendikar;Consecrated Sphinx;Archon of Cruelty;Griselbrand;Blightsteel Colossus;Darksteel Colossus;Triplicate Titan;Mana Crypt;Black Lotus;The Great Henge;Primeval Titan;Sun Titan;Grave Titan;Frost Titan;Massacre Wurm;Hellkite Tyrant;Balefire Dragon;Ancient Copper Dragon;Akroma\'s Will;Vorinclex, Voice of Hunger;Elesh Norn, Grand Cenobite;Sheoldred, the Apocalypse;Snapcaster Mage;Dark Confidant;Orcish Bowmasters;Ragavan, Nimble Pilferer;Esper Sentinel',
      2: 'Goblin Guide;Hellrider;Goblin Chainwhirler;Goblin Lackey;Goblin Matron;Goblin Ringleader;Goblin Recruiter;Goblin Warchief;Goblin Chieftain;Goblin Piledriver;Skirk Prospector;Birds of Paradise;Noble Hierarch;Elvish Archdruid;Elvish Champion;Priest of Titania;Joraga Treespeaker;Fauna Shaman;Eternal Witness;Oracle of Mul Daya;Ramunap Excavator;Lotus Cobra;Llanowar Tribe;Beast Whisperer;Thragtusk;Vengevine;Tireless Tracker;Scavenging Ooze;Stoneforge Mystic;Thalia\'s Lieutenant;Champion of the Parish;Adanto Vanguard;Restoration Angel;Baneslayer Angel;Serra Ascendant;Angel of Sanctions;Archangel of Thune;Emeria Shepherd;Ranger-Captain of Eos;Puresteel Paladin;Silverblade Paladin;Hero of Bladehold;Master of Waves;Master of the Pearl Trident;Lord of Atlantis;Merrow Reejerey;Phantasmal Image;Vendilion Clique;Spellstutter Sprite;Mulldrifter;Archaeomancer;Bloodghast;Geralf\'s Messenger;Gravecrawler;Diregraf Captain;Cemetery Reaper;Lord of the Undead;Blood Artist;Zulaport Cutthroat;Viscera Seer;Vampire Nocturnus;Bloodline Keeper;Vampire Nighthawk;Gray Merchant of Asphodel;Ravenous Chupacabra;Plaguecrafter;Fleshbag Marauder;Solemn Simulacrum;Phyrexian Metamorph;Walking Ballista;Hangarback Walker;Steel Overseer;Etched Champion;Siege-Gang Commander;Young Pyromancer;Monastery Swiftspear;Eidolon of the Great Revel;Zealous Conscripts;Thundermaw Hellkite;Stormbreath Dragon;Utvara Hellkite;Glorybringer;Burning-Tree Emissary;Sol Ring;Lightning Greaves;Swiftfoot Boots;Skullclamp;Arcane Signet;Cyclonic Rift;Counterspell;Swords to Plowshares;Path to Exile' };
    inited.fame = () => { for (const q of [2, 3]) for (const n of FAME[q].split(';')) { const c = find(n); if (c && RAR.has(c.n) && !/^(Sol Ring|Counterspell|Lightning Greaves|Swiftfoot Boots|Arcane Signet|Swords|Path|Solemn)/.test(c.n)) RAR.set(c.n, Math.max(q, RAR.get(c.n))); } };
    inited.miss = miss;
    const seen = new Set();
    for (const n of NAMES) {
      const c = find(n);
      if (!okCard(c) || !c.cr || c.n !== n || seen.has(n) || GC.includes(n) || ALIEN.test(c.t) || ALIEN2.test(n) || c.t.includes('Vehicle') || /^\d|[/&#$.]/.test(n)) continue;
      seen.add(n);
      const e = edge(c);
      if (c.leg) {
        LEG.push(n);
        RAR.set(n, e > 5 || c.cmc >= 7 ? 3 : 2);
        continue;
      }
      if (e < -3 || c.cmc > 9 || c.p === '*' || (c.cmc === 0 && !/Ornithopter/.test(n))) continue;
      if (!RAR.has(n)) RAR.set(n, e > 4.2 ? 3 : e > 2.4 ? 2 : e > 0.9 ? 1 : 0);
      CR.push(n);
    }
    inited.fame();
    for (const L of Object.values(TH.THEMES)) for (const n of L) { const c = find(n); if (okCard(c) && !RAR.has(c.n)) RAR.set(c.n, 0); }
  }
  // the creature types a spell speaks of: the ones it makes or strengthens
  const kinOf = c => c.fx.flatMap(f => (f.op === 'O' ? [String(TOK[+f.a[1]]?.t ?? TOK[+f.a[1]] ?? '').split(/Creature\s*/)[1] || ''] : 'NB'.includes(f.op) ? f.a.filter(x => /^[A-Z][a-z]+$/.test(x) && !/^(White|Blue|Black|Red|Green|Creature)$/.test(x)) : [])).join(' ').split(/[^A-Za-z]+/).filter(x => x.length > 2);
  const kindsOf = (cmd, T) => TH.FITS[cmd] || [...new Set(T.map(t => TH.KIN[t]).filter(Boolean))].slice(0, 2), fits = (cmd, T) => new Set(kindsOf(cmd, T).flatMap(k => TH.THEMES[k]));
  // the plain cards that carry the idea of a commander: first those of the main kind of deck
  function core(r, cmd, T, ci, n, skip = []) {
    const K = kindsOf(cmd, T), R = [];
    K.forEach((k, i) => {
      const L = TH.THEMES[k].map(x => find(x)).filter(c => okCard(c) && !c.land && c.n !== cmd && !skip.includes(c.n) && !GC.includes(c.n) && within(c.n, ci) && (!c.cr || c.t.split(' ').some(t => T.includes(t)))).map(c => [c.n, (rarity(c.n) > 1 ? 0.25 : 1) * (c.ci || k === 'equip' || k === 'artifact' ? 1 : 0.5)]);
      R.push(...curvePick(r, L, i ? Math.ceil((n - R.length) / (K.length - i)) : K.length > 1 ? Math.ceil(n * 0.6) : n, R));
    });
    return R;
  }
  // Two different things. rarity: what is printed on the card that is shown; labels, prices and rewards go by it.
  // power: our own estimate of its strength; only the decks of the opponents are built with it.
  const REAL = (() => { const s = typeof PRINTED !== 'undefined' ? PRINTED : require('./prints.js').PRINTED, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', M = new Map(); NAMES.forEach((n, i) => { if (!M.has(n)) M.set(n, (A.indexOf(s[(i / 3) | 0]) >> (4 - 2 * (i % 3))) & 3); }); return M; });
  let real = null;
  const power = n => RAR.get(find(n)?.n) ?? 1;
  const rarity = n => { if (isBasic(n)) return -1; const c = find(n), m = c && (c.front || c).n; return GC.includes(m) ? 4 : (real ??= REAL()).get(m) ?? 1; };
  const RNAME = ['Common', 'Uncommon', 'Rare', 'Mythic', 'Game Changer'];
  const PRICE = [25, 70, 220, 550, 1200];
  const price = n => {
    const c = find(n);
    if (isBasic(n)) return 0;
    if (c.land && !GC.includes(c.n)) return 60;
    return Math.round((PRICE[rarity(n)] * (0.85 + (hash(n) % 30) / 100)) / 5) * 5;
  };
  const within = (n, ci) => [...find(n).ci].every(x => ci.includes(x));

  // Lands that make both (or more) colours of a deck and are fully automatic
  const FIXERS = ['Command Tower', 'Exotic Orchard', 'Path of Ancestry', 'Evolving Wilds', 'Terramorphic Expanse', 'City of Brass', 'Mana Confluence'];
  const GUILD = {
    WU: 'Azorius Guildgate;Tranquil Cove;Azorius Chancery;Glacial Fortress;Sejiri Refuge;Coastal Tower',
    UB: 'Dimir Guildgate;Dismal Backwater;Dimir Aqueduct;Drowned Catacomb;Jwar Isle Refuge;Salt Marsh',
    BR: 'Rakdos Guildgate;Bloodfell Caves;Rakdos Carnarium;Dragonskull Summit;Akoum Refuge;Urborg Volcano',
    RG: 'Gruul Guildgate;Rugged Highlands;Gruul Turf;Rootbound Crag;Kazandu Refuge;Shivan Oasis',
    WG: 'Selesnya Guildgate;Blossoming Sands;Selesnya Sanctuary;Sunpetal Grove;Graypelt Refuge;Elfhame Palace',
    WB: 'Orzhov Guildgate;Scoured Barrens;Orzhov Basilica;Isolated Chapel;Forsaken Sanctuary',
    UR: 'Izzet Guildgate;Swiftwater Cliffs;Izzet Boilerworks;Sulfur Falls;Highland Lake',
    BG: 'Golgari Guildgate;Jungle Hollow;Golgari Rot Farm;Woodland Cemetery;Foul Orchard',
    WR: 'Boros Guildgate;Wind-Scarred Crag;Boros Garrison;Clifftop Retreat;Stone Quarry',
    UG: 'Simic Guildgate;Thornwood Falls;Simic Growth Chamber;Hinterland Harbor;Woodland Stream'
  };
  const pair = (a, b) => (WUBRG.indexOf(a) < WUBRG.indexOf(b) ? a + b : b + a);
  function fixers(ci, max = 9) {
    if (ci.length < 2) return [];
    const R = FIXERS.slice(0, ci.length > 2 ? 7 : 1).filter(n => okCard(find(n)));
    for (let i = 0; i < ci.length; i++)
      for (let j = i + 1; j < ci.length; j++) {
        const k = GUILD[pair(ci[i], ci[j])] ?? GUILD[ci[j] + ci[i]] ?? GUILD[ci[i] + ci[j]];
        if (k) R.push(...k.split(';').filter(n => okCard(find(n)) && within(n, ci)).slice(0, ci.length > 2 ? 2 : 6));
      }
    return [...new Set(R)].slice(0, ci.length > 2 ? 24 : max);
  }
  // Basic lands in the proportion of the mana symbols
  function basics(cards, ci, n) {
    const C = [...(ci || '')];
    if (!C.length) return n ? [['Wastes', n]] : [];
    const need = Object.fromEntries(C.map(c => [c, 1]));
    for (const x of cards) for (const p of find(x).c.pips) for (const c of C) if (p.includes(c)) need[c]++;
    const T = Object.values(need).reduce((a, b) => a + b, 0);
    let left = n;
    const R = C.map(c => {
      const q = Math.floor((n * need[c]) / T);
      left -= q;
      return [BASIC[c], q];
    });
    R.sort((a, b) => b[1] - a[1]);
    for (let i = 0; left > 0; i++, left--) R[i % R.length][1]++;
    return R.filter(r => r[1]);
  }

  // Pick nonland cards along a mana curve. want: [name, weight][]
  const CURVE = { 0: 2, 1: 7, 2: 15, 3: 15, 4: 11, 5: 7, 6: 4, 7: 3 };
  function curvePick(r, pool, n, have) {
    const cnt = {}, R = [], b = c => Math.min(7, find(c).cmc);
    for (const x of have) cnt[b(x)] = (cnt[b(x)] || 0) + 1;
    const L = pool.filter(([x]) => !have.includes(x)).map(([x, w]) => [x, Math.pow(r(), 1 / Math.max(0.01, w))]).sort((a, z) => z[1] - a[1]);
    for (const full of [0, 1])
      for (const [x] of L) {
        if (R.length >= n) return R;
        if (R.includes(x)) continue;
        const k = b(x);
        if (!full && (cnt[k] || 0) >= CURVE[k]) continue;
        cnt[k] = (cnt[k] || 0) + 1;
        R.push(x);
      }
    return R;
  }
  /* A 100 card Commander deck.
     cmd: commander; tribe: creature types to prefer; tier 0 (weakest) to 4: rarity of the cards; seed: same seed, same deck
     add: cards that must be in it
     pure: stay with the creature types even if there are few of them; skip: cards that don't fit the story */
  function build({ cmd, tribe = '', tier = 1, seed = 1, lands = 38, ci: ci0, pure = 0, skip = [], add = [] }) {
    init();
    const r = rng(seed), ci = ci0 ?? find(cmd).ci, T = tribe.split(' ').filter(Boolean);
    const RW = [[8, 1.2, 0.05, 0], [5, 3, 0.4, 0.05], [2.5, 4, 1.8, 0.4], [1, 3, 4, 2], [0.3, 2, 5, 5]][tier];
    const grade = tier < 2 ? n => Math.max(power(n), rarity(n)) : power; // a simple deck looks like one, too: hardly any rares
    const isTribe = c => T.some(t => c.t.split(' ').includes(t));
    const cr = [], sp = [];
    for (const n of CR) {
      if (!within(n, ci) || skip.includes(n)) continue;
      const c = find(n), t = isTribe(c), col = c.ci || (pure && t) ? 1 : 0.12;
      const w = RW[grade(n)] * (t ? 1 : T.length ? (pure ? 0.0015 : 0.012) : 0.5) * col * Math.min(12, Math.exp(edge(c) * [-0.3, 0.1, 0.25, 0.4, 0.5][tier]));
      cr.push([n, w]);
    }
    for (const k in SP) if ([...k].every(x => ci.includes(x))) for (const n of SP[k]) { const K = kinOf(find(n)); sp.push([n, RW[grade(n)] * (k ? 1 : 0.55) * (K.length ? (K.some(t => T.includes(t)) ? 3 : 0) : 1)]); }
    const L = add.filter(n => n !== cmd && within(n, ci) && !find(n).land), nCr = 30 + r.int(3), n = 99 - lands, own = core(r, cmd, T, ci, 14, [...skip, ...L]);
    L.push(...curvePick(r, cr, nCr, L), ...own);
    // removal and ramp first, then whatever the colours offer
    const kill = sp.filter(([x]) => find(x).fx.some(f => 'KWEXC'.includes(f.op))), ramp = sp.filter(([x]) => find(x).mana || find(x).fx.some(f => f.op === 'R'));
    const still = (P, q) => Math.max(0, q - L.filter(x => P.some(([y]) => y === x)).length);
    L.push(...curvePick(r, kill, still(kill, 7), L));
    L.push(...curvePick(r, ramp, still(ramp, 4), L));
    L.push(...curvePick(r, sp, n - L.length, L));
    if (L.length < n) L.push(...curvePick(r, cr, n - L.length, L));
    const nb = fixers(ci, [2, 3, 5, 6, 7][tier]);
    return { cmd, cards: [...L, ...nb].map(x => [x, 1]).concat(basics(L, ci, 99 - L.length - nb.length)) };
  }
  // deck object as newGame expects it
  const toEngine = d => ({ cards: d.cards, cmd: [d.cmd], unknown: [], can: [d.cmd], n: d.cards.reduce((a, x) => a + x[1], 0) + 1 });
  // rules of a Commander deck; returns the list of problems
  function check(d) {
    const E = [], n = d.cards.reduce((a, x) => a + x[1], 0) + (d.cmd ? 1 : 0), c = d.cmd && find(d.cmd);
    if (!c) E.push('No commander');
    else {
      if (!(c.leg && c.cr) && !c.kw.includes('!')) E.push(d.cmd + ' can’t be a commander');
      const bad = d.cards.filter(([x]) => (isBasic(x) ? ![...find(x).ci].every(y => c.ci.includes(y)) : !within(x, c.ci)));
      if (bad.length) E.push(`${bad.length} card${bad.length > 1 ? 's' : ''} outside the commander’s colors`);
    }
    if (n !== 100) E.push(`${n} of 100 cards`);
    if (d.cards.some(([x, q]) => q > 1 && !isBasic(x))) E.push('More than one copy of a card');
    return E;
  }
  // What a chest holds: common | uncommon | rare | mythic, in percent. Good cards are won in duels; a chest is luck.
  const CHEST = { map: [60, 37.7, 2, 0.3], deep: [34.5, 60, 5, 0.5] };
  // gifts of the road (fountains, shrines, riddles): a mythic is as unlikely there as in a deep chest
  const thin = ([a = 0, b = 0, c = 0, d = 0]) => (a + b + c ? [a, b, c, Math.min(d, (a + b + c) * 0.005)] : [a, b, c, d]);
  // random cards for shops and treasure: colours the player can use are more likely
  function loot(r, { ci = WUBRG, n = 3, rar = [6, 3, 1, 0.15], not = [] } = {}) {
    init();
    const R = [], all = CR.filter(x => within(x, ci)), sp = Object.entries(SP).filter(([k]) => [...k].every(x => ci.includes(x))).flatMap(([, L]) => L);
    for (let g = 0; R.length < n && g < 400; g++) {
      const T = rar.reduce((a, b) => a + b, 0);
      let x = r() * T, q = 0;
      while (q < rar.length - 1 && (x -= rar[q]) > 0) q++;
      const L = (r() < 0.45 ? sp : all).filter(y => rarity(y) === q);
      if (!L.length) continue;
      const y = r.pick(L);
      if (!R.includes(y) && !not.includes(y)) R.push(y);
    }
    return R;
  }
  const legends = (r, ci, n) => r.mix(LEG.filter(x => within(x, ci) && find(x).ci)).slice(0, n);
  return { GC, banned, CHEST, thin, rng, hash, init, inited, BASIC, isBasic, rarity, power, RNAME, price, within, fixers, basics, build, toEngine, check, loot, legends, edge, core, kinOf, fits, CR, SP, LEG, okCard, alien, WUBRG };
};
if (typeof module !== 'undefined') module.exports = { makeCards };
