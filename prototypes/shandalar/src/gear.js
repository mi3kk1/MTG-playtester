// Equipment: a weapon, armor, boots and a relic. The first three help a little, the relic of a fallen lord or a great find helps a lot.
// Three sets for every world, three pieces each. Two pieces of a set give a small bonus, all three another one. Smiths improve a piece twice.
// Weapons and armor work at the table with functions of the engine only (eng, see build.mjs), and only while nothing is waiting there.
// v: what it is worth new, improved once, improved twice. do: a part as in boons.js. on: what has to happen in a duel
//     'cr' a creature card of yours arrives, 'cmd' your commander arrives, 'blood' an enemy loses life, 'kill' a creature card goes to the graveyard of an enemy,
//     'turn' your turn number v or a later one, 'hurt' you lose 3 or more life at once, 'low' you have 10 life or less, 'mourn' one of your creature cards goes to your graveyard
const GEFF = {
  whet: { v: [1, 2, 3], x: n => (n > 1 ? `The first ${n} creatures you play in a duel arrive with a +1/+1 counter.` : 'The first creature you play in a duel arrives with a +1/+1 counter.'), on: 'cr', fx: (p, i) => eng.put(i, 'p1', 1) },
  rush: { v: [1, 2, 3], x: n => (n > 1 ? `The first ${n} creatures you play in a duel can attack at once.` : 'The first creature you play in a duel can attack at once.'), on: 'cr', fx: (p, i) => { i.sick = 0; } },
  cut: { v: [2, 3, 4], x: n => `The first time an enemy loses life in a duel, this enemy loses ${n} more.`, on: 'blood', fx: (p, q, n, s) => eng.hurt(q, n, s) },
  sting: { v: [1, 2, 3], x: n => `The first time an enemy loses life in a duel, this enemy gets a poison counter and loses ${n} more.`, on: 'blood', fx: (p, q, n, s) => { eng.putP(q, 'poison', 1); eng.hurt(q, n, s); } },
  reap: { v: [2, 3, 4], x: n => `When a creature card first goes to an enemy’s graveyard, this enemy loses ${n} life, and you gain as much.`, on: 'kill', fx: (p, q, n, s) => { eng.hurt(q, n, s); eng.gain(p, n); } },
  lead: { v: [3, 4, 5], x: n => `When your commander first comes onto the battlefield, every enemy loses ${n} life.`, on: 'cmd', fx: (p, c, n, s) => live().forEach(q => eng.hurt(q, n, s)) },
  pin: { v: [5, 4, 3], x: n => `Once per duel, on your turn ${n} or later: the strongest creature of your enemies is tapped and gets a stun counter.`, on: 'turn', fx: () => { const b = brute(); if (b) b.tap = 1, eng.put(b, 'stun', 1); } },
  brood: { v: [4, 6, 8], x: n => `The brood of the Eldrazi begins with ${n} less life.`, do: n => ({ foe: n, if: 'army' }) },
  night: { v: [3, 5, 7], x: n => `At night, enemies begin with ${n} less life.`, do: n => ({ foe: n, if: 'night' }) },
  pad: { v: [2, 3, 4], x: n => `You begin duels with ${n} more life.`, do: n => ({ life: n }) },
  wall: { v: [4, 6, 8], x: n => `You begin duels against lords and other leaders with ${n} more life.`, do: n => ({ life: n, if: 'boss' }) },
  deep: { v: [3, 4, 6], x: n => `You begin duels in dungeons with ${n} more life.`, do: n => ({ life: n, if: 'dun' }) },
  dark: { v: [3, 4, 6], x: n => `You begin duels at night with ${n} more life.`, do: n => ({ life: n, if: 'night' }) },
  catch: { v: [3, 4, 5], x: n => `The first time you lose 3 or more life at once in a duel, you gain ${n} life.`, on: 'hurt', fx: (p, q, n) => eng.gain(p, n) },
  stand: { v: [4, 6, 8], x: n => `The first time you fall to 10 life or less in a duel, you gain ${n} life.`, on: 'low', fx: (p, q, n) => eng.gain(p, n) },
  grip: { v: [1, 2, 4], x: n => `The first time you fall to 10 life or less in a duel, you draw a card and gain ${n} life.`, on: 'low', fx: (p, q, n) => { eng.draw(p, 1); eng.gain(p, n); } },
  mourn: { v: [2, 3, 4], x: n => `Up to ${n} times in a duel: when one of your creature cards goes to your graveyard, you gain 2 life.`, on: 'mourn', fx: p => eng.gain(p, 2) },
  wash: { v: [1, 2, 3], x: n => `You wash oil out of your blood before every duel. Poison counters less: ${n}.`, do: n => ({ filter: n }) },
  toll: { v: [4, 6, 8], x: n => `Everything in markets costs ${n} % less.`, do: n => ({ price: n / 100 }) },
  lore: { v: [6, 9, 12], x: n => `Duels give ${n} % more experience.`, do: n => ({ xp: n / 100 }) },
  luck: { v: [5, 8, 11], x: n => `In encounters, luck is on your side ${n} % more often.`, do: n => ({ fortune: n / 100 }) },
  quiet: { v: [15, 22, 30], x: n => `Enemies on the road notice you ${n} % later.`, do: n => ({ sneak: n / 100 }) },
  slip: { v: [12, 18, 25], x: n => `Running away works ${n} % more often.`, do: n => ({ dodge: n / 100 }) },
  forage: { v: [2, 3, 4], x: n => `You find ${n} food every morning.`, do: n => ({ forage: n }) },
  coin: { v: [6, 10, 14], x: n => `You find ${n} gold every morning.`, do: n => ({ rent: n }) }
};
const SETS = {
  valeron: { on: 'shandalar', n: "Knights of Valeron", w: { n: "Longsword of Valeron", e: 'whet', art: 'sword', c: '#cdd8e4', g: 260 }, a: { n: "Plate of the Sunlit Oath", e: 'wall', art: 'plate', c: '#d3dae4', g: 300 }, b: { n: "Riding Boots of Thune", e: 'toll', art: 'boots', c: '#6a4a34', g: 180 },
    two: { x: "Quests pay 15 % more.", do: { quest: 0.15 } }, three: { x: "You begin duels with 3 more life.", do: { life: 3 } } },
  onakke: { on: 'shandalar', n: "Heirs of the Onakke", w: { n: "Onakke Cleaver", e: 'cut', art: 'axe', c: '#b0774a', g: 260 }, a: { n: "Bone Mail of the Catacombs", e: 'catch', art: 'bone', c: '#d8caa0', g: 280 }, b: { n: "Sandals of a Dead King", e: 'lore', art: 'boots', c: '#8a7a5a', g: 180 },
    two: { x: "Slightly better cards after victories.", do: { luck: 0.06 } }, three: { x: "Enemies begin with 3 less life.", do: { foe: 3 } } },
  shiv: { on: 'shandalar', n: "Fire of Shiv", w: { n: "Shivan Lance", e: 'rush', art: 'spear', c: '#e0672e', g: 280 }, a: { n: "Dragonscale Coat", e: 'stand', art: 'mail', c: '#b23a2a', g: 300 }, b: { n: "Ashwalkers", e: 'luck', art: 'boots', c: '#4a3634', g: 180 },
    two: { x: "10 gold more after each victory.", do: { bonus: 10 } }, three: { x: "Strong enemies begin with 5 less life.", do: { foe: 5, if: 'strong' } } },
  kor: { on: 'zendikar', n: "Climbers of the Kor", w: { n: "Kor Climbing Hook", e: 'pin', art: 'hook', c: '#c4ccd2', g: 260 }, a: { n: "Harness of the Nine Ropes", e: 'mourn', art: 'harness', c: '#a5865a', g: 260 }, b: { n: "Pitons of Kabira", e: 'quiet', art: 'boots', c: '#7a6a58', g: 190 },
    two: { x: "Hills, sand and swamp no longer slow you down.", do: { road: 1 } }, three: { x: "+5 life in every duel in dungeons.", do: { life: 5, if: 'dun' } } },
  malakir: { on: 'zendikar', n: "House Kalastria", w: { n: "Kalastria Rapier", e: 'reap', art: 'rapier', c: '#d9c3cc', g: 290 }, a: { n: "Mantle of a Bloodchief", e: 'stand', art: 'cloak', c: '#8f1f33', g: 300 }, b: { n: "Soft Soles of Guul Draz", e: 'slip', art: 'boots', c: '#2f2a34', g: 180 },
    two: { x: "Merchants pay 10 % more for your cards.", do: { sell: 0.1 } }, three: { x: "Enemies begin with 3 less life.", do: { foe: 3 } } },
  hedron: { on: 'zendikar', n: "Watch of Sea Gate", w: { n: "Hedron Spear", e: 'brood', art: 'spear', c: '#7fd4d0', g: 260 }, a: { n: "Chalk-Proof Coat", e: 'deep', art: 'coat', c: '#5f7f8f', g: 280 }, b: { n: "Surveyor’s Boots", e: 'forage', art: 'boots', c: '#6b5640', g: 180 },
    two: { x: "In encounters, luck is on your side 6 % more often.", do: { fortune: 0.06 } }, three: { x: "The brood of the Eldrazi begins with 6 less life.", do: { foe: 6, if: 'army' } } },
  boros: { on: 'ravnica', n: "Boros Legion", w: { n: "Hammer of Sunhome", e: 'rush', art: 'hammer', c: '#f0a03a', g: 290 }, a: { n: "Wojek Cuirass", e: 'pad', art: 'plate', c: '#c4553a', g: 280 }, b: { n: "Patrol Boots", e: 'lore', art: 'boots', c: '#7a3a2a', g: 180 },
    two: { x: "6 % more experience from duels.", do: { xp: 0.06 } }, three: { x: "+5 life against lords and other leaders.", do: { life: 5, if: 'boss' } } },
  izzet: { on: 'ravnica', n: "Izzet Laboratory", w: { n: "Mizzium Gauntlet", e: 'cut', art: 'gauntlet', c: '#5fa8d8', g: 290 }, a: { n: "Blast-Proof Apron", e: 'catch', art: 'coat', c: '#a83a3a', g: 270 }, b: { n: "Boots with Too Many Valves", e: 'luck', art: 'boots', c: '#4a6a8a', g: 190 },
    two: { x: "There is room for one more phial in your belt.", do: { flasks: 1 } }, three: { x: "Enemies begin with 3 less life.", do: { foe: 3 } } },
  golgari: { on: 'ravnica', n: "Golgari Swarm", w: { n: "Sickle of the Rot Farms", e: 'reap', art: 'sickle', c: '#9ab06a', g: 280 }, a: { n: "Chitin Mail", e: 'mourn', art: 'mail', c: '#4f6a3a', g: 270 }, b: { n: "Sewer Waders", e: 'slip', art: 'boots', c: '#3f4a34', g: 180 },
    two: { x: "Every victory feeds you with 2 food.", do: { meal: 2 } }, three: { x: "You begin duels with 3 more life.", do: { life: 3 } } },
  cathar: { on: 'innistrad', n: "Cathars of Thraben", w: { n: "Silver-Inlaid Axe", e: 'night', art: 'axe', c: '#e2e8f0', g: 280 }, a: { n: "Cuirass of a Cathar", e: 'wall', art: 'plate', c: '#b9c0cc', g: 300 }, b: { n: "Pilgrim’s Boots", e: 'forage', art: 'boots', c: '#5a4636', g: 180 },
    two: { x: "Quests pay 15 % more.", do: { quest: 0.15 } }, three: { x: "Lords and other leaders begin with 5 less life.", do: { foe: 5, if: 'boss' } } },
  kessig: { on: 'innistrad', n: "Hunters of Kessig", w: { n: "Kessig Bow", e: 'pin', art: 'bow', c: '#8a5a34', g: 270 }, a: { n: "Wolfskin Cloak", e: 'dark', art: 'cloak', c: '#6a5a4e', g: 270 }, b: { n: "Trapper’s Boots", e: 'quiet', art: 'boots', c: '#4a3a2a', g: 190 },
    two: { x: "You find 2 more food every morning.", do: { forage: 2 } }, three: { x: "+5 life in duels at night.", do: { life: 5, if: 'night' } } },
  stitch: { on: 'innistrad', n: "Stitchers of Nephalia", w: { n: "Bone Saw", e: 'reap', art: 'dagger', c: '#dfe3d0', g: 260 }, a: { n: "Stitched Leather Coat", e: 'grip', art: 'coat', c: '#6f5a48', g: 300 }, b: { n: "Grave Robber’s Shoes", e: 'coin', art: 'boots', c: '#38303a', g: 180 },
    two: { x: "Merchants pay 10 % more for your cards.", do: { sell: 0.1 } }, three: { x: "The top three cards of your library begin in your graveyard.", do: { grave: 3 } } },
  mirran: { on: 'phyrexia', n: "Mirran Resistance", w: { n: "Staff of the Tangle", e: 'lead', art: 'staff', c: '#5fd08a', g: 270 }, a: { n: "Auriok Plate", e: 'pad', art: 'plate', c: '#e0c46a', g: 280 }, b: { n: "Neurok Soles", e: 'slip', art: 'boots', c: '#4a7a9a', g: 180 },
    two: { x: "Everything in markets costs 5 % less.", do: { price: 0.05 } }, three: { x: "+5 life against lords and other leaders.", do: { life: 5, if: 'boss' } } },
  slag: { on: 'phyrexia', n: "Smiths of the Furnace", w: { n: "Vulshok Morningstar", e: 'cut', art: 'mace', c: '#c8703a', g: 290 }, a: { n: "Slag-Proof Mail", e: 'catch', art: 'mail', c: '#8a4a34', g: 280 }, b: { n: "Cinder Treads", e: 'luck', art: 'boots', c: '#5a2e24', g: 180 },
    two: { x: "10 gold more after each victory.", do: { bonus: 10 } }, three: { x: "Strong enemies begin with 5 less life.", do: { foe: 5, if: 'strong' } } },
  halo: { on: 'phyrexia', n: "Keepers of the Halo", w: { n: "Halo Lance", e: 'sting', art: 'spear', c: '#ffd6ea', g: 290 }, a: { n: "Melira’s Wrap", e: 'wash', art: 'harness', c: '#e9ead8', g: 280 }, b: { n: "Shoes from the Facade", e: 'quiet', art: 'boots', c: '#cfd2d8', g: 190 },
    two: { x: "You find 8 gold every morning.", do: { rent: 8 } }, three: { x: "You begin every duel with one poison counter less than you carry.", do: { filter: 1 } } }
};
const PIECES = { a: 'Armor', b: 'Boots', r: 'Relic', ...{ ['w']: 'Weapon' } }, FORGE = 2;
const forged = i => SV?.forge?.[i] || 0;
for (const [s, S_] of Object.entries(SETS)) for (const k of 'wab') {
  const q = S_[k], e = GEFF[q.e], id = `${s}_${k}`, v = () => e.v[forged(id)];
  ITEMS[id] = { slot: k, set: s, e: q.e, art: q.art, c: q.c, g: q.g, get n() { return q.n + (forged(id) ? ` +${forged(id)}` : ''); }, get x() { return e.x(v()); }, get do() { return e.do ? e.do(v()) : { gear: 1 }; } };
}
const itemIds = () => Object.keys(SETS).filter(s => SETS[s].on === ST.id).flatMap(s => [...'wab'].map(k => `${s}_${k}`));
const slotOf = i => ITEMS[i].slot || 'r'; // whatever is no weapon, no armor and no boots is a relic
const relicThing = () => SV.relic && ITEMS[SV.relic] && has(SV.relic);
const worn = () => [...[...'wab'].map(k => SV.gear?.[k]).filter(i => ITEMS[i] && has(i)), ...(relicThing() ? [SV.relic] : [])];
const putOn = i => { const k = slotOf(i); if (k === 'r') SV.relic = i; else (SV.gear ??= {})[k] = i; };
const isFree = k => (k === 'r' ? !relicOwn() && !relicThing() : !has(SV.gear?.[k]));
function getItem(i) {
  const free = isFree(slotOf(i));
  SV.items.push(i);
  if (free) putOn(i); else toast(`${ITEMS[i].n} goes into your bag. You can change your equipment in the journal.`);
}
const setCount = () => worn().reduce((a, i) => { const s = ITEMS[i].set; if (s) a[s] = (a[s] || 0) + 1; return a; }, {});
const setParts = () => Object.entries(setCount()).filter(x => x[1] > 1).flatMap(([s, n]) => [[{ n: SETS[s].n, do: SETS[s].two.do }, 1], ...(n > 2 ? [[{ n: SETS[s].n, do: SETS[s].three.do }, 1]] : [])]);
// a piece that you don't have yet, from one of the sets of this world; what you already wear draws the rest of its set along
function gearFind(r) {
  const n = setCount(), L = itemIds().filter(i => !has(i)).flatMap(i => Array(1 + (n[ITEMS[i].set] || 0)).fill(i));
  return L.length ? r.pick(L) : null;
}
function gearDrop(res, d, f) {
  if (!res.win || d.free || d.kind === 'arena' || d.kind === 'ruin' || f.tier < 2 || f.tier > 4) return;
  const r = C.rng(d.seed + 61), i = r() < (f.tier === 4 ? 0.5 : f.tier === 3 ? 0.18 : 0.06) && gearFind(r);
  if (!i) return;
  getItem(i);
  (res.hero ??= []).push(`They were carrying something that suits you: ${ITEMS[i].n}. ${ITEMS[i].x}`);
}

// ---------- how it looks ----------
// little pictures, twelve pixels wide. c: the color of the piece, l lighter, d darker, w wood, g gold, s steel, r leather
const ICON = {
  sword: '..........lc|.........lcd|........lcd.|.......lcd..|......lcd...|.g...lcd....|.gg.lcd.....|..gggd......|...ggg......|..wwgg......|.ww..g......|ww..........',
  axe: '....ll......|...lccc.w...|..lccccww...|..lccccw....|..ccccww....|...dcww.....|....ww......|...ww.......|...ww.......|..ww........|.ww.........|.ww.........',
  spear: '..........ll|........llcl|.......lccl.|.......lccd.|......gcdd..|.....wwg....|....ww......|...ww.......|..ww........|.ww.........|ww..........|w...........',
  hook: '....lccc....|...lcddcc...|...cd..dc...|...c....cl..|.......lc...|......rcd...|.....rr.....|....r.......|...rr..rr...|...r..r..r..|...rrrr..r..|........rr..',
  rapier: '...........l|..........l.|.........c..|........l...|.......c....|......l.....|.gg..c......|g..gl.......|g..gg.......|.gwwg.......|.wwgg.......|ww..........',
  hammer: '....ccc.....|...lcccc....|..lcccccc...|..lcccccd...|...ccccdw...|....ccdww...|.....dww....|....ww......|...ww.......|..ww........|.ww.........|ww..........',
  gauntlet: '...l.l.l....|..lclclcl...|..cccccccl..|..cccccccc..|..cgccgccd..|...cccccd...|...dccccd...|..gggggggg..|...cccccd...|..lcccccdd..|..lccccccd..|..gggggggg..',
  sickle: '....llcc....|..llccccc...|.lcc...ccd..|.lc......cd.|lc........d.|c.........d.|...........d|........ww..|.......ww...|......ww....|.....ww.....|.....w......',
  bow: '..cccd......|..w..cd.....|..w...cd....|..w....cd...|..w.....c...|..w.....cl..|..w.....cl..|..w.....c...|..w....cd...|..w...cd....|..w..cd.....|..cccd......',
  dagger: '..........l.|.........lc.|........lcl.|.......lcd..|......lcl...|.....lcd....|....gcl.....|...ggg......|...wwg......|..ww........|.ww.........|............',
  staff: '.....lcl....|....lcccl...|....cclcc...|....lcccd...|.....ccd....|......w.....|.....ww.....|.....w......|.....w......|....ww......|....w.......|....w.......',
  mace: '......l.l...|.....lcccl..|....lcccccl.|.....ccccd..|....lccccdl.|.....wcdd...|....ww.l....|...ww.......|..ww........|.ww.........|ww..........|............',
  plate: '..ll....cc..|.lccl..lccd.|lcccccccccdd|.ccccccccdd.|..lccccccd..|..lccggccd..|..lccccccd..|...cccccd...|...cccccd...|..gggggggg..|...cc.ccd...|...cd..cd...',
  bone: '..c......c..|.cc......cc.|.ccc.cc.ccc.|..r.lccl.r..|..cccllccc..|..r..cc..r..|..cccllccc..|..r..cc..r..|...cclcc....|...r.c..r...|....ccc.....|............',
  mail: '..ll....cc..|.lclccccclcd|lclclclclcdd|.cdcdcdcdcd.|..lclclclc..|..cdcdcdcd..|..lclclclc..|..cdcdcdcd..|..lclclclc..|..cdcdcdcd..|..lclclclc..|...d.d.d.d..',
  harness: '..c......c..|..cc....cc..|...cc..cc...|....cccc....|.....gg.....|....cccc....|...cc..cc...|..cc....cc..|.gccccccccg.|...cc..cc...|...cd..dc...|....d..d....',
  cloak: '....gggg....|...lccccd...|..lccccccd..|..lcclcccd..|.lccclcccdd.|.lcccclccdd.|.lcccclccdd.|.lccccclcdd.|lcccccclccdd|lcccccclccdd|lccccccclcdd|.cc.cccc.dd.',
  coat: '...cc..cc...|..lccccccd..|.lccc..ccdd.|lccccllcccdd|lc.lccccd.dd|lc.lccgcd.dd|lc.lccccd.dd|.r.lccgcd.r.|...lccccd...|..lccccccd..|..lccccccd..|..ccc..ccd..',
  boots: '............|.ccc...ccc..|.lcd...lcd..|.lcd...lcd..|.ggg...ggg..|.lcd...lcd..|.lcc...lcc..|.lcccc.lcccc|.ccccccccccc|.rrrrrrrrrrr|............|............',
  farm: '..l..l..l...|.lcl.cl.lc..|.cc..cc.cc..|.lcc.cc.cl..|..cc.ccccc..|...c.cc.c...|...cccccc...|....ggg.....|....ccc.....|...cccc.....|...c.cc.c...|..c..cc..c..',
  trade: '......g.....|..gggggggg..|..g...g...g.|.g.g..g..g.g|.g.g..g..g.g|ccccc.g.cccc|.ccc..g..cc.|......g.....|......g.....|.....ggg....|....ggggg...|............',
  school: '............|.ccccc.cccc.|clllllcllllc|cllllldllllc|clsslldlsslc|cllllldllllc|clssslldssslc|cllllldllllc|clllllcllllc|.ccccccccccc|.....rr.....|............',
  watch: '.....ss.....|....s..s....|...ssssss...|...sccccs...|..slccccls..|..scllllcs..|..scllllcs..|..slccccls..|...sccccs...|...ssssss...|..ssssssss..|............',
  relic: '.....ll.....|....lggl....|...lg..gl...|..lg....gl..|.lg..cc..gl.|lg..lccd..gl|lg..lccd..gl|.lg..cd..gl.|..lg....gl..|...lg..gl...|....lggl....|.....ll.....'
};
const icon_ = (art, c = '#8fd0ff') => {
  const R = ICON[art].split('|'), q = { c, l: tone2(c, 0.3), d: tone2(c, -0.3), w: '#8a5f38', g: '#e6bd4e', s: '#c9d2dc', r: '#5b3e2a' }, at = (x, y) => (R[y]?.[x] ?? '.') !== '.';
  let h = '';
  for (let y = -1; y <= 12; y++) for (let x = -1; x <= 12; x++) { const f = at(x, y) ? q[R[y][x]] : at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? '#120e18' : 0; if (f) h += `<path fill="${f}" d="M${x + 1} ${y + 1}h1v1h-1z"/>`; }
  return `<svg class="zic" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">${h}</svg>`;
};
const COL5 = { W: '#f4ecc8', U: '#5aa8e8', B: '#8a6aa8', R: '#e8603a', G: '#58b060' };
const itemIcon = i => (ITEMS[i]?.slot ? icon_(ITEMS[i].art, ITEMS[i].c) : icon_('relic', COL5[i] || '#ffb84a'));
// what the figure on the map wears: read by the painters, see outfit() in cast6.js
const gearFig = () => { if (!SV) return 'walker'; const g = k => { const i = SV.gear?.[k], q = ITEMS[i]; return q && has(i) ? `${q.art}${q.c}` : ''; }, a = [g('w'), g('a'), g('b')]; return a.some(Boolean) ? `walker~${a.join('~')}` : 'walker'; };

// ---------- the page ----------
const setLine = s => { const S_ = SETS[s], n = setCount()[s] || 0; return `<div class="zset"><b>${S_.n} (${n} of 3)</b><span class="${n > 1 ? 'on' : ''}">Two pieces: ${S_.two.x}</span><span class="${n > 2 ? 'on' : ''}">Three pieces: ${S_.three.x}</span></div>`; };
const relicNow = () => (relicOwn() ? { n: esc(RELICS[SV.relic]), x: 'Begins every duel on your battlefield.' } : relicThing() ? ITEMS[SV.relic] : null);
const slotBox = k => {
  const i = k === 'r' ? SV.relic : SV.gear?.[k], q = k === 'r' ? relicNow() : has(i) && ITEMS[i];
  return `<div class="zsl${q ? ' on' : ''} s${k}">${q ? itemIcon(i) : `<i>${icon_({ w: 'sword', a: 'plate', b: 'boots', r: 'relic' }[k], '#5a6178')}</i>`}<div><small>${PIECES[k]}</small><b>${q ? q.n : 'Empty'}</b>${q ? `<span>${q.x}</span>` : ''}</div></div>`;
};
const gearRow = (i, q, on, act_, more = '') => `<div class="it${on ? ' zon' : ''}">${itemIcon(i)}<div><b>${q.n}</b><span>${q.x}</span>${ITEMS[i]?.set ? `<small>${PIECES[q.slot]}, ${SETS[q.set].n}</small>` : ''}</div>${more}${btn(act_, on ? 'Take off' : 'Put on', `data-i="${i}" aria-pressed="${!!on}"${SV.dun ? ' disabled' : ''}`, on ? 'on' : '')}</div>`;
function bagList() {
  const L = worn(), R = LORDS.filter(l => SV.lords[l.c]).map(l => l.c), have = SV.items.filter(i => ITEMS[i]), S_ = [...new Set(have.map(i => ITEMS[i].set).filter(Boolean))].sort((a, b) => (setCount()[b] || 0) - (setCount()[a] || 0));
  const part = k => have.filter(i => slotOf(i) === k).map(i => gearRow(i, ITEMS[i], L.includes(i), 'wear')).join('');
  return `<h2>Your equipment</h2><div class="zgear">${face(hero, 6)}${[...'warb'].map(slotBox).join('')}</div>${SV.dun ? '<p class="dim">In here you can’t reach your bag.</p>' : ''}${S_.map(setLine).join('')}${have.length || R.length ? `<h2>All pieces</h2>${[...'wab'].map(part).join('')}${R.map(c => gearRow(c, { n: esc(RELICS[c]), x: 'The relic of a fallen enemy. It begins every duel on your battlefield. Only one relic at a time.' }, SV.relic === c, 'relic')).join('')}${part('r')}` : '<p class="dim">Markets sell equipment, ruins hide it, and strong enemies carry it. A smith in any workshop can improve each piece twice.</p>'}`;
}
// ---------- the smith ----------
const forgePrice = i => Math.round(ITEMS[i].g * (forged(i) ? 1 : 0.5) * (1 - Math.min(0.4, bon('price'))) * homeCut());
const gearSell = i => Math.round(ITEMS[i].g * 0.3 * (1 + forged(i) / 2));
const nextX = i => GEFF[ITEMS[i].e].x(GEFF[ITEMS[i].e].v[forged(i) + 1]);
function forgeRow() {
  const L = SV.items.filter(i => ITEMS[i]?.slot), W = worn();
  return `<h2>The smith</h2>${L.sort((a, b) => W.includes(b) - W.includes(a)).map(i => { const top = forged(i) >= FORGE, g = forgePrice(i); return `<div class="it${W.includes(i) ? ' zon' : ''}">${itemIcon(i)}<div><b>${ITEMS[i].n}</b><span>${ITEMS[i].x}</span>${top ? '<small>It can’t get any better.</small>' : `<small>Improved: ${nextX(i)}</small>`}</div>${W.includes(i) ? '' : btn('gsell', `Sell for ${gearSell(i)} gold`, `data-i="${i}"`)}${top ? '' : btn('forge', `Improve for ${g} gold`, `data-i="${i}" ${SV.gold < g ? 'disabled' : ''}`)}</div>`; }).join('') || '<p class="dim">Bring a weapon, armor or boots, and the smith will improve them twice.</p>'}`;
}
const GEARD = {
  wear(d) {
    if (SV.dun || !has(d.i)) return;
    const k = slotOf(d.i);
    if (worn().includes(d.i)) k === 'r' ? (SV.relic = null) : delete SV.gear[k];
    else putOn(d.i);
    SND.fx('card'); save(); panel(); hud(1);
  },
  relic(d) { if (SV.dun || !SV.lords[d.i]) return; SV.relic = SV.relic === d.i ? null : d.i; SND.fx('magic'); save(); panel(); },
  forge(d) { const g = has(d.i) && ITEMS[d.i].slot && forged(d.i) < FORGE ? forgePrice(d.i) : 1 / 0; if (SV.gold < g) return; SV.gold -= g; (SV.forge ??= {})[d.i] = forged(d.i) + 1; SND.fx('level'); toast(`${ITEMS[d.i].n}: ${ITEMS[d.i].x}`, 'good'); save(); panel(); hud(1); },
  gsell(d) { if (!has(d.i) || !ITEMS[d.i].slot || worn().includes(d.i)) return; SV.gold += gearSell(d.i); SV.items = SV.items.filter(i => i !== d.i); if (SV.forge) delete SV.forge[d.i]; SND.fx('coin'); save(); panel(); hud(1); }
};

// ---------- at the table ----------
// looked at before every picture of the table, just like the runes. G.shE: k what has been seen, l the life of everybody, n how often a piece has worked, w what waits
const gearHooks = () => ['w', 'a'].map(k => SV.gear?.[k]).filter(i => ITEMS[i] && has(i) && GEFF[ITEMS[i].e].on).map(i => [i, GEFF[ITEMS[i].e], GEFF[ITEMS[i].e].v[forged(i)]]);
const often = (i, v) => (['whet', 'rush', 'mourn'].includes(ITEMS[i].e) ? v : 1);
function gearCheck() {
  if (!MODE || U.view !== 'game' || !G || G.over || !SV?.duel || SV.duel.kind === 'arena') return;
  const p = G.players[0], E_ = (G.shE ??= { k: {}, l: [], n: {}, w: [] }), quiet = !(G.turns > 0), H = quiet ? [] : gearHooks();
  const ev = (on, x) => { for (const [i, e, v] of H) if (e.on === on && (E_.n[i] || 0) < often(i, v)) { E_.n[i] = (E_.n[i] || 0) + 1; E_.w.push([i, x]); } };
  const fresh_ = (q, z, f) => { for (const i of q[z]) { const k = z[0] + i.id; if (!E_.k[k]) { E_.k[k] = 1; f(i); } } };
  fresh_(p, 'bf', i => { if (i.o !== 0 || !i.k) return; if (i.k === SV.deck.cmd) ev('cmd', i.id); if (card(i).cr) ev('cr', i.id); });
  fresh_(p, 'gy', i => { if (find(i.k)?.cr) ev('mourn', 0); });
  for (const q of G.players.slice(1)) { fresh_(q, 'gy', i => { if (find(i.k)?.cr && !q.dead) ev('kill', q.i); }); if (q.life < E_.l[q.i] && !q.dead) ev('blood', q.i); }
  if (E_.l[0] - p.life >= 3 && p.life > 0) ev('hurt', 0);
  if (p.life <= 10 && p.life > 0) ev('low', 0);
  for (const [i, e, v] of H) if (e.on === 'turn' && G.active === 0 && G.turns > (v - 1) * G.players.length && brute()) ev('turn', 0);
  E_.l = G.players.map(q => q.life);
  if (!E_.w.length || p.dead || !calm_() || inkT) return;
  const id = G.nid;
  inkT = setTimeout(() => {
    inkT = 0;
    if (U.view !== 'game' || !G || G.over || G.nid !== id || !calm_() || !G.shE?.w.length) return U.view === 'game' && G && !G.over && render();
    const [i, x] = G.shE.w[0], q = ITEMS[i], e = GEFF[q.e], v = e.v[forged(i)], c = e.on === 'cr' ? p_bf(x) : 1, foe = G.players[x];
    if (!c || (['blood', 'kill'].includes(e.on) && foe.dead)) { G.shE.w.shift(); return render(); }
    tableDo(() => { G.shE.w.shift(); log(0, `${q.n}: ${q.x}`, 'good'); e.fx(G.players[0], e.on === 'cr' ? c : foe, v, q.n); }, `${q.n}: ${q.x}`);
    SND.fx('magic');
  }, 0);
}
const p_bf = id => G.players[0].bf.find(i => i.id === id);
