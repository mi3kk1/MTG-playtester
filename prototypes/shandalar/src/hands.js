// Figures whose heads are set by hand, pixel by pixel, on top of a body of the sculptor. The heads are large, so that a face can tell something.
// a head: rows of characters. K line, a-e hair from dark to light, p-s skin from dark to light, n brow, k w i eye, m lip
// where the middle of a set head lies: over the shoulders, not in front of them
const headAt = J =>  (J.g.back ? J.hd(0, -0.06, 0) : J.hd(J.act >= 0 ? -0.1 : -0.17, J.act >= 0 ? 0.02 : -0.12, 0));
const HEADS = {
  thalia: {
    calm: `
..........ssssssss....
.........rsssssssss...
.........rssssssssss..
........rnnnssssssnnn.
........rssnnnssnnnss.
.......qrkkknnsskkkns.
.......qrkwikssskwiks.
.......qrsswisssswiss.
.......qrsssssssssss..
.......qrsssssrrssss..
........qrssssqqsss...
........rrsssssssss...
........rrrssmmmmss...
.........rrrssmmss....
..........rrrssss.....
..........qqqqq.......
..........rrssr.......
..........rrssr.......`,
    shut: { 5: '.......qrssnnsssssnns.', 6: '.......qrkkkksssskkks.', 7: '.......qrsssssssssssss' },
    angry: { 3: '........rssssssssssss.', 4: '........rnnnssssssnns.', 5: '.......qrkknnnssnnkks.', 12: '........rrrsskkkkss...', 13: '.........rrrskmmks....' }
  }
};
HEADS['thalia-small'] = {
  calm: `
......sssss...
.....ssssssss.
....rnsssssnn.
....rknnsnnks.
....rswisswis.
....rsssssssss
....rsssrssss.
.....rsssssss.
.....rrsmmss..
......rrsss...
.......qqq....
.......rsr....`,
  shut: { 4: '....rskksskks.' }, angry: { 7: '.....rskkkkss.', 8: '.....rrkmmks..', 2: '....nssssssnn.' }
};
// faces for everybody else: she and he, as they are, stern, sad, glad, and with glowing eyes
HEADS['her-small'] = {
  calm: `
......sssss...
.....ssssssss.
....rnnsssnns.
....rskksskks.
....rswisswis.
....rsssssssss
....rsssrssss.
.....rsssssss.
.....rrsmmss..
......rrsss...
.......qqq....
.......rsr....`,
  shut: { 3: '....rssssssss.', 4: '....rskksskks.' }, angry: { 2: '....nssssssnn.', 3: '....rknnsnnks.', 7: '.....rskkkkss.', 8: '.....rrkmmks..' },
  stern: { 2: '....rnsssssnn.', 3: '....rknnsnnks.' }, sad: { 2: '....rssnsnsss.', 3: '....nkksskknn.' }, happy: { 7: '.....rsmsssms.', 8: '.....rrsmmms..' }
};
HEADS['him-small'] = {
  calm: `
......sssss...
.....ssssssss.
....rnnnssnnn.
....rskksskks.
....rswisswis.
....rssssssss.
....rsssrrsss.
....rssssssss.
....rrssqqqs..
.....rrsssss..
......qqqqq...
......rrssr...`,
  shut: { 3: '....rssssssss.', 4: '....rskksskks.' }, angry: { 2: '....nnsssssnn.', 3: '....rknnsnnks.', 7: '....rsskkkkss.', 8: '....rrskmmks..' },
  stern: { 2: '....nnssssnnn.', 3: '....rknnsnnks.' }, sad: { 2: '....rssnsnsss.', 3: '....nkksskknn.' }, happy: { 7: '....rssqsssqs.', 8: '....rrssqqqs..' }
};
// how hair falls: front locks, locks behind the body. Pixels as in the large size
const TUFT_ = [[[[0, -7], [-5, -12], [-11, -14]], 2.6, -1], [[[2, -8], [0, -13], [-4, -18]], 2.5, 0], [[[4, -8], [7, -12], [6, -17]], 2.1, 0], [[[-4, -4], [-11, -8], [-17, -7]], 2.8, 0], [[[-6, 0], [-12, -1], [-17, 2]], 2.4, -1]];
const FAR_ = [[[3, -9], [7, -9], [10, -5], [11, 0], [9, 4]], 1.9, -1], NEAR_ = [[[4, -8], [1, -7], [-4, -3], [-5, 1]], 2.1, 0, 0.3];
const CROP_ = [[[[3, -9], [7, -9], [10, -6], [10, -2]], 1.7, -1], [[[4, -9], [-3, -10], [-8, -6], [-9, 0], [-8, 5]], 3.2, 0], [[[4, -8], [-1, -8], [-5, -4], [-5, 0]], 2.4, 0], [[[6, -9], [8, -8], [7, -5]], 1.5, 0]];
const STYLE_ = {
  long: { f: [FAR_, [[[3, -9], [-4, -10], [-9, -5], [-10, 2], [-13, 9], [-12, 15], [-15, 21]], 3.4, 0], [[[3, -8], [-2, -7], [-6, -2], [-6, 5], [-9, 11], [-7, 17], [-10, 24]], 3, 0, 0.15], NEAR_], b: [[[[-4, -4], [-9, 4], [-11, 12], [-14, 19], [-13, 26], [-17, 32]], 4.2, -1, 0.1], [[[-2, 0], [-6, 8], [-7, 16], [-10, 23], [-9, 30], [-12, 36]], 4, -1, 0.25]] },
  bob: { f: [[[[3, -9], [7, -9], [11, -5], [12, 1], [9, 6]], 2.2, -1], [[[3, -9], [-4, -11], [-10, -6], [-12, 2], [-10, 8], [-5, 11]], 3.6, 0], [[[3, -8], [-2, -8], [-6, -2], [-7, 4], [-6, 9], [-2, 11]], 3, 0], NEAR_], b: [[[[-4, -4], [-9, 4], [-9, 10], [-4, 13]], 4.4, -1]] },
  short: { f: CROP_, b: [] },
  bun: { f: [...CROP_, [[[-7, -8], [-12, -11], [-9, -15], [-6, -12]], 3, 0]], b: [] },
  tail: { f: CROP_, b: [[[[-6, -7], [-14, -6], [-17, 4], [-15, 14], [-19, 24]], 3.4, 0]] },
  mohawk: { f: [[[[5, -8], [8, -12], [7, -16]], 2.2, 0], [[[2, -9], [3, -14], [0, -18]], 2.6, 0], [[[-2, -9], [-3, -14], [-7, -17]], 2.6, 0], [[[-6, -7], [-9, -11], [-13, -12]], 2.4, -1], [[[-8, -3], [-12, -4], [-16, -3]], 2.2, -1]], b: [], shaved: 1 },
  spikes: { f: [...CROP_, ...TUFT_], b: [] }
};
STYLE_.wild = { f: [...TUFT_, ...STYLE_.long.f], b: [...STYLE_.long.b, [[[-3, -4], [-10, 0], [-15, 8], [-16, 15], [-22, 21], [-22, 26]], 3.6, 0]] };
STYLE_.dread = { f: [FAR_, ...[0, 1, 2, 3, 4].map(i => [[[3 - i, -9], [-3 - i, -8 + i], [-7 - i * 0.8, -1 + i], [-9 - i, 8 + i], [-8 - i * 2, 18 + (i % 2) * 4]], 1.9, i % 2 ? -1 : 0, i * 0.2]), NEAR_], b: STYLE_.long.b };
STYLE_.braid = { f: [[[[5, -8], [2, -12], [-4, -12], [-9, -8], [-11, -2]], 3.1, 0], [[[6, -8], [1, -9], [-4, -8]], 1.8, -1]], b: [[[[-7, -6], [-12, -2], [-13, 6], [-11, 14], [-13, 22]], 2.7, 0]], shaved: 1 };
STYLE_.stripe = STYLE_.crown = STYLE_.wreath = STYLE_.long; STYLE_.fin = STYLE_.spikes;
const BACKS_ = { long: 30, wild: 32, dread: 26, crown: 24, wreath: 28, stripe: 18, bob: 10, tail: 5 };
// ---------- everybody has a head of hair of their own, after the painting ----------
// vol: how full, part: where it parts, fr: part, bangs, swept or bare forehead, len: how far the near side falls, far: the far side, back: behind the body, wav: waves, flick: tips that turn outwards, n: locks
function hairCut(o = {}) {
  const { vol = 0, part = 3, fr = 'part', len = 12, far = 4, back = 0, wav = 0, flick = 0, n = 3, r = 3.2, top } = o, f = [], b = [], T = -9 - vol;
  if (far > -9) f.push([[[part, T], [Math.min(9, part + 4), T], [10 + vol * 0.8, -5], [11 + vol * 0.7, Math.min(0, far)], [10 + (far > 6 ? wav - 1 : 0) + flick * 0.3, far]], 1.9, -1]);
  for (let i = 0; i < n; i++) { const x = -10 - vol + (i * 8) / n, w = i % 2 ? wav : -wav; f.push([[[part, T], [x * 0.45, T - 1 + i], [x, -4 + i * 2], [x + w, len * 0.35], [x - w * 1.2, len * 0.7], [x - flick + w * 0.6, len - i * 1.5]], r - i * 0.25, top && i === 0 ? -1 : 0, i * 0.15]); }
  if (fr === 'part') f.push(NEAR_); if (fr === 'swept') f.push([[[9, -8], [4, -10], [-2, -9], [-7, -5]], 2.3, 0], [[[8, -7], [2, -7], [-4, -4]], 1.4, -1]); if (fr === 'bangs') for (const [x, y] of [[8, -4], [4.5, -4], [1, -3.5], [-2, -2]]) f.push([[[part, T], [x * 0.9, -8], [x, y]], 1.9, x > 4 ? -1 : 0]);
  for (let i = 0; back && i < 3; i++) { const x = -5 - i * 2.5 - vol * 0.6, w = i % 2 ? wav : -wav; b.push([[[-4 + i, -5], [x, 3], [x - 2 + w, back * 0.35], [x - 4 - w, back * 0.6], [x - 5 + w, back * 0.82], [x - 7 - flick, back - i * 3]], 4 - i * 0.4, -1, i * 0.2]); }
  return { f, b };
}
const curlsOf = (P, r = 2.6) => P.map(([x, y, d], i) => [[[x, y], [x + (i % 2 ? 1.2 : -1.2), y + 1.4]], r, d ?? (i % 3 === 2 ? -1 : 0)]);
const CLOUD = [[8, -10], [11, -6, -1], [12, -1, -1], [4, -13], [-1, -14], [-6, -12], [-10, -8], [-12, -3], [-12, 2], [-10, 6, -1], [-6, -7], [0, -10], [-7, -1], [6, -10, -1], [-8, 4]];
const locksOfAll = (...L) => ({ f: L.flatMap(l => l.f || (Array.isArray(l) ? l : [])), b: L.flatMap(l => l.b || []), shaved: L.some(l => l.shaved) });
const GOLD__ = '#d9ab3e', tendril = (x, y, a, l, k, d = 0, c) => { const P = []; for (let i = 0; i <= 5; i++) { const v = i / 5, w = Math.sin(v * 5 + k) * 2.2 * v; P.push([x + Math.cos(a) * l * v - Math.sin(a) * w, y + Math.sin(a) * l * v + Math.cos(a) * w]); } return [P, 1.7, d, k * 0.2, c]; };
const OWN_ = {
  // planeswalkers
  'walk-chandra': locksOfAll({ b: [[[[-4, -5], [-11, -3], [-17, -5], [-23, -2]], 3, -1, 0, '#d9481c'], [[[-5, 0], [-12, 3], [-17, 1], [-22, 5]], 2.6, 0, 0.3, '#ffb04a']] }, hairCut({ vol: 1, part: 5, fr: 'swept', len: 8, far: 5, flick: 4, n: 4 })),
  'walk-liliana': locksOfAll(hairCut({ vol: 0, part: 6, fr: 'none', len: 4, far: -3, n: 2 }), { b: [[[[-6, -4], [-13, -2], [-17, 5], [-15, 13], [-20, 21], [-19, 28]], 3.6, 0, 0], [[[-6, 0], [-11, 4], [-12, 13], [-16, 20]], 3, -1, 0.2]] }, [[[[-4, 1], [-7, 0], [-8, 4], [-5, 6], [-4, 3]], 1.2, 0, 0, GOLD__], [[[-3, -5], [2, -10], [8, -8]], 1.1, 0, 0, GOLD__]]),
  'walk-nissa': locksOfAll(hairCut({ vol: 0.5, part: 7, fr: 'swept', len: 3, far: -4, n: 3 }), { b: [[[[-6, -5], [-13, -4], [-16, 4], [-14, 12], [-19, 20], [-17, 28]], 3.1, 0, 0], [[[-5, -2], [-10, 4], [-10, 14], [-13, 22]], 2.2, -1, 0.3], [[[-6, -7], [-14, -9], [-20, -4]], 2, 0, 0.2]] }),
  'walk-gideon': locksOfAll(hairCut({ vol: 0, part: 6, fr: 'swept', len: 9, far: 3, n: 3, r: 2.8 })),
  'walk-teyo': { f: [...CROP_, [[[6, -9], [2, -12], [-3, -12]], 2.2, 0]], b: [] },
  'walk-ral': { f: [[[[8, -8], [6, -13], [9, -17]], 2.3, 0], [[[5, -8], [2, -14], [4, -19]], 2.6, 0], [[[1, -8], [-3, -14], [-3, -18]], 2.6, 0], [[[-3, -7], [-9, -11], [-11, -15]], 2.6, -1], [[[5, -9], [3, -13], [6, -17]], 1.1, 0, 0, '#f2f2f2'], [[[-5, -6], [-9, -2], [-8, 4]], 2.4, 0], [[[9, -7], [10, -3]], 1.3, -1]], b: [] },
  'walk-kaya': { f: curlsOf(CLOUD), b: curlsOf([[-13, 0, -1], [-12, 6, -1], [-9, 9, -1]], 3) },
  'walk-vivien': { f: curlsOf([[7, -9], [3, -11], [-2, -11], [-6, -9], [-9, -5], [-9, 0, -1], [0, -8], [-5, -5]], 2.3).concat([[[[-8, -4], [0, -6], [9, -5]], 0.9, 0, 0, '#3fd98a']]), b: [] },
  'who-Koth': { shaved: 1, b: [], f: [[[[8, -9], [6, -12]], 1.8, 0], [[[4, -10], [1, -13]], 1.9, 0], [[[0, -10], [-4, -12]], 1.9, 0], [[[-4, -8], [-9, -9]], 1.9, -1], [[[-7, -4], [-11, -4]], 1.7, -1]] },
  'who-Mina and Denn': { shaved: 1, b: [[[[-6, -7], [-14, -9], [-20, -4], [-24, 3]], 2.8, 0]], f: [[[[8, -8], [8, -14], [4, -18]], 2.4, 0], [[[4, -9], [2, -16], [-4, -19]], 2.6, 0], [[[0, -8], [-5, -14], [-12, -16]], 2.6, -1], [[[-5, -7], [-12, -9]], 2.4, 0]] },
  'zendikar-pyro': locksOfAll(hairCut({ part: 5, fr: 'swept', len: 7, far: 3, flick: 2, wav: 1, n: 4, r: 2.4 })),
  'innistrad-stromkirk': hairCut({ part: 6, fr: 'swept', len: 7, far: 3, flick: 1, n: 3, r: 2.6 }),
  'shandalar-geist': hairCut({ part: 4, fr: 'none', len: 5, far: 0, n: 2, r: 2.4 }),
  'shandalar-snake': hairCut({ vol: 1, part: 5, fr: 'swept', len: 12, far: 5, wav: 2, flick: 5, back: 22, n: 4 }),
  'walk-tamiyo': locksOfAll(hairCut({ vol: 1, part: 4, fr: 'part', len: 4, far: 0, n: 3 }), [[[[-3, -9], [-7, -15], [-5, -21]], 2.8, 0], [[[2, -10], [3, -16], [7, -20]], 2.2, -1], [[[-8, -5], [-11, 3], [-10, 13], [-12, 22]], 2.2, 0], [[[10, -4], [12, 4], [11, 13]], 1.8, -1], [[[-6, -13], [0, -14], [5, -13]], 1, 0, 0, GOLD__]]),
  'walk-nahiri': locksOfAll(hairCut({ vol: 1.5, part: 6, fr: 'bangs', len: 8, far: 6, flick: 4, n: 4, r: 2.7 }), [[[[0, -9], [-7, -14], [-13, -12]], 2, 0], [[[-6, -4], [-13, -3], [-17, 1]], 2, -1]]),
  'walk-arlinn': locksOfAll(hairCut({ vol: 0.5, part: 4, len: 18, far: 9, wav: 1.2, n: 3 }), { b: [[[[-6, 0], [-11, 8], [-12, 18], [-15, 25]], 3.6, -1]] }, [[[[2, -9], [-3, -7], [-6, 0], [-6, 9], [-8, 17]], 1.2, 0, 0, '#d9cdbd']]),
  'walk-domri': { shaved: 1, b: [], f: [[[[8, -8], [11, -12], [10, -16]], 2, 0], [[[5, -9], [6, -15], [3, -19]], 2.6, 0], [[[1, -9], [0, -15], [-4, -18]], 2.6, 0, 0, '#a83a20'], [[[-3, -8], [-6, -13], [-11, -15]], 2.5, 0], [[[-6, -5], [-11, -7], [-16, -7]], 2.2, -1]] },
  'walk-kaito': { shaved: 1, f: [[[[8, -8], [4, -11], [-2, -11], [-7, -8]], 2.7, 0], [[[8, -7], [2, -8]], 1.3, -1], [[[-7, -9], [-10, -14], [-15, -13]], 2.4, 0]], b: [[[[-9, -10], [-17, -8], [-20, 0], [-19, 8]], 2.4, 0]] },
  // heroes of the stories
  'who-Sorin': hairCut({ vol: 0, part: 3, len: 24, far: 16, back: 28, n: 3, fr: 'none' }), 'innistrad-rival': hairCut({ vol: 0, part: 3, len: 24, far: 16, back: 28, n: 3, fr: 'none' }),
  'who-Vraska': { b: [tendril(-6, 0, 2.4, 20, 0, -1), tendril(-5, 4, 2, 22, 2, -1), tendril(-8, -4, 3, 17, 1, 0)], f: [...hairCut({ vol: 0, part: 5, len: 2, far: -2, n: 2 }).f, tendril(-7, -7, 3.6, 13, 0, 0), tendril(-3, -9, 4.1, 12, 1, -1), tendril(2, -10, 4.6, 12, 2, 0), tendril(7, -9, 5.2, 11, 3, -1), tendril(10, -5, 5.9, 9, 1, -1), tendril(-9, -2, 2.8, 14, 2, 0), tendril(-8, 3, 2.1, 15, 0, 0)] },
  'who-Aurelia': locksOfAll({ b: [[[[-2, -8], [-9, -13], [-16, -14], [-22, -20]], 3.4, 0, 0], [[[-5, -4], [-13, -7], [-20, -6], [-26, -10]], 3.4, -1, 0.2], [[[-6, 1], [-13, 2], [-20, 0], [-25, 3]], 3, 0, 0.4]] }, hairCut({ vol: 1, part: 6, fr: 'swept', len: 7, far: 2, flick: 5, n: 3 })),
  'who-Sigarda': locksOfAll(hairCut({ vol: 0.5, part: 3, len: 16, far: 11, back: 22, wav: 1.5, n: 3 })),
  'who-Drana': locksOfAll(hairCut({ vol: 0, part: 6, fr: 'none', len: 14, far: -3, back: 26, n: 3 })),
  'who-Tazri': locksOfAll(hairCut({ vol: 1, part: 6, fr: 'swept', len: 6, far: -2, flick: 3, n: 4, r: 2.7 }), [[[[3, -9], [0, -14], [-5, -15]], 2.2, 0]]),
  'who-Melira': locksOfAll(hairCut({ vol: 1, part: 2, fr: 'bangs', len: 6, far: 3, flick: 2, n: 3 }), { b: [[[[-6, -5], [-13, -6], [-17, 0], [-15, 8]], 3, 0]] }),
  // the road
  'zendikar-hook': locksOfAll({ shaved: 0, b: [[[[-5, -6], [-14, -9], [-22, -6]], 2.6, 0], [[[-5, -3], [-14, -2], [-21, 3]], 2.6, -1], [[[-4, 1], [-11, 6], [-16, 12]], 2.4, 0]] }, hairCut({ part: 8, fr: 'swept', len: 1, far: -9, n: 3 }), [[[[6, -9], [-1, -10], [-8, -6]], 1, 0, 0, '#2a2420']]),
  'zendikar-emeria': { b: [[[[-5, -5], [-12, 0], [-14, 10], [-20, 18], [-21, 26]], 4.6, -1, 0, '#3f74c4']], f: [...hairCut({ part: 4, len: 3, far: 0, n: 2 }).f, [[[8, -10], [0, -12], [-8, -9], [-10, 0], [-7, 9], [-2, 12]], 3, 0, 0, '#4f8ad8'], [[[9, -9], [12, -4], [11, 4], [7, 9]], 1.9, -1, 0, '#4f8ad8']] },
  'zendikar-jori': { b: [], f: [[[[8, -8], [7, -13], [2, -15], [-5, -12]], 2.8, 0], [[[4, -9], [-3, -11], [-9, -6], [-9, 1]], 3, 0], [[[9, -7], [10, -3]], 1.4, -1]] },
  'zendikar-witch': { b: [0, 1, 2, 3].map(i => [[[-3, -5 + i * 2], [-10, -4 + i * 5], [-19, -2 + i * 6], [-26, 3 + i * 5], [-33, 1 + i * 6]], 1.9, i % 2 ? -1 : 0, i * 0.2]), f: [...hairCut({ part: 8, fr: 'swept', len: 5, far: -9, n: 4, r: 2 }).f, [[[2, -9], [-9, -11], [-18, -8], [-27, -10]], 1.8, 0, 0.3]] },
  'zendikar-wardB': locksOfAll({ b: [0, 1, 2].map(i => [[[-3, -6 + i * 3], [-11, -7 + i * 5], [-19, -4 + i * 6], [-28, -8 + i * 8]], 3, i % 2 ? 0 : -1, i * 0.2]) }, hairCut({ part: 5, len: 10, far: 6, flick: 5, n: 3 })),
  'ravnica-boros': locksOfAll({ b: [[[[-4, -5], [-12, -8], [-20, -5], [-28, -9]], 3.8, 0, 0, '#ff7a2a'], [[[-5, 0], [-13, 1], [-21, 4], [-29, 1]], 3.6, -1, 0.2], [[[-5, 4], [-11, 10], [-19, 13]], 3, 0, 0.4]] }, hairCut({ part: 5, len: 9, far: 3, flick: 4, n: 3 })),
  'ravnica-orzhov': hairCut({ part: 3, fr: 'none', len: 13, far: 10, n: 3, r: 2.6 }),
  'ravnica-simic': { b: [], f: [[[[9, -7], [3, -10], [-5, -9], [-9, -3]], 2.7, 0], [[[8, -6], [0, -7], [-6, -2], [-7, 2]], 1.8, -1], [[[-8, -7], [-12, -8], [-12, -4]], 3, 0]] },
  'ravnica-golgari': { b: [0, 1, 2].map(i => [[[-4, -2 + i], [-9 - i * 2, 6], [-9 - i * 3, 15], [-11 - i * 3, 24 - i * 2]], 1.6, i % 2 ? -1 : 0, i * 0.2]), f: [...hairCut({ part: 6, fr: 'swept', len: 3, far: -2, n: 2 }).f, ...[0, 1, 2].map(i => [[[-6 + i, -4], [-9 + i * 2, 4], [-8 + i * 2, 12], [-9 + i * 2, 18 - i]], 1.4, i % 2 ? -1 : 0, i * 0.2]), [[[-8, 14], [-8, 16]], 1.2, 0, 0, '#e8dcc0']] },
  'ravnica-advokist': { b: [], f: [[[[9, -7], [3, -11], [-5, -10], [-9, -3], [-8, 2]], 2.8, 0], [[[8, -6], [1, -8], [-5, -4]], 1.4, -1], [[[-5, -10], [-9, -15], [-4, -17]], 2.7, 0], [[[-8, -11], [-4, -12]], 0.9, 0, 0, GOLD__]] },
  'ravnica-lazotep': { b: [], f: [...hairCut({ vol: 1, part: 5, fr: 'none', len: 3, far: 2, n: 3 }).f, [[[-7, 0], [-7, 9], [-8, 17]], 1.8, 0], [[[10, 1], [11, 9], [10, 15]], 1.4, -1], [[[-9, -5], [0, -7], [10, -5]], 1, 0, 0, GOLD__]] },
  'shandalar-wardW': hairCut({ vol: 2, part: 5, fr: 'swept', len: 8, far: 5, flick: 3, wav: 1, n: 4 }),
  'shandalar-wardU': { b: [], f: [...CROP_, [[[6, -9], [1, -14], [-6, -14], [-8, -9]], 2.4, 0]] },
  'shandalar-deserter': { b: [], f: hairCut({ part: 6, fr: 'swept', len: 6, far: 0, n: 3, r: 2.6 }).f },
  'innistrad-flight': locksOfAll({ b: [[[[-1, -8], [-8, -14], [-17, -14], [-25, -20]], 3.2, 0], [[[-4, -4], [-13, -7], [-22, -7], [-29, -12]], 3.2, -1, 0.2], [[[-5, 0], [-13, 1], [-21, 0]], 2.8, 0, 0.4]] }, hairCut({ part: 7, fr: 'swept', len: 5, far: 0, flick: 4, n: 3 })),
  'innistrad-sleuth': locksOfAll(hairCut({ vol: 0.5, part: 5, len: 14, far: 8, wav: 2.2, n: 4, r: 2.4 })),
  'innistrad-markov': { f: [[[[8, -8], [2, -11], [-6, -9], [-10, -3]], 2.8, 0], [[[7, -7], [0, -8], [-7, -3], [-8, 3]], 2.2, -1]], b: [[[[-7, -5], [-14, -7], [-19, -12]], 2.2, 0], [[[-7, -2], [-14, 0], [-20, -2]], 2.2, -1]] },
  'innistrad-baron': { f: [[[[8, -8], [2, -11], [-6, -9], [-9, -2]], 2.8, 0], [[[8, -7], [0, -8]], 1.4, -1]], b: [[[[-6, -9], [-13, -14], [-20, -11], [-23, -2], [-29, 3]], 3, 0], [[[-6, -8], [-14, -9], [-19, -2], [-20, 7]], 2.4, -1, 0.2]] },
  'innistrad-hunter': locksOfAll(hairCut({ vol: 2, part: 4, fr: 'swept', len: 13, far: 10, wav: 1.5, flick: 1, n: 4 })),
  'innistrad-pilgrim': { b: [0, 1, 2].map(i => [[[-5, -3 + i * 3], [-12 - i, 0 + i * 4], [-17 + i, 5 + i * 5]], 1.9, -1]), f: [...hairCut({ part: 4, fr: 'bangs', len: 0, far: 1, n: 2 }).f, ...[[-8, -10], [-14, -6], [-15, 0], [-13, 6], [-9, 10]].map(([x, y], i) => [[[x * 0.4, -7 + i * 2], [x * 0.75, y], [x, y + 2]], 1.8, i % 2 ? -1 : 0]), [[[-8, -5], [0, -7], [9, -5]], 0.9, 0, 0, GOLD__]] },
  'innistrad-revenant': { b: [], f: [...TUFT_.map(([p, r, d]) => [p.map(([x, y]) => [x * 0.9, y * 1.25]), r, d]), ...CROP_, [[[8, -8], [11, -14], [9, -21]], 2, 0]] },
  'phyrexia-auriok': locksOfAll(hairCut({ part: 3, fr: 'none', len: 27, far: 24, n: 2, r: 2.6 }), [[[[-9, 12], [-5, 12]], 1.2, 0, 0, '#8a6a3a'], [[[10, 12], [12, 12]], 1.1, 0, 0, '#8a6a3a'], [[[1, -10], [-5, -14], [-9, -9]], 2.2, 0]]),
  'phyrexia-ezuri': { b: [0, 1, 2, 3].map(i => [[[-4, -4], [-10 - i * 2, 0 + i * 2], [-13 - i * 2, 9 + i * 3], [-17 - i, 18 + i * 3]], 2, i % 2 ? -1 : 0, i * 0.2]), f: [...hairCut({ part: 5, fr: 'swept', len: 8, far: 9, n: 3, r: 2.2 }).f, [[[-1, -9], [-8, -13], [-13, -10]], 2.2, 0]] },
  'shandalar-angel': { f: curlsOf([[7, -9], [10, -5, -1], [10, 1, -1], [3, -11], [-3, -10], [-7, -7], [-9, -2], [-8, 3], [-5, 6], [0, -8], [-5, -3]], 2.7), b: [] },
  'shandalar-tinker': hairCut({ part: 5, fr: 'swept', len: 15, far: 4, n: 3, r: 2.6 }),
  'shandalar-vampire': hairCut({ part: 5, fr: 'none', len: 11, far: 5, back: 18, flick: 3, n: 3 }),
  'shandalar-necro': { b: [[[[-6, -5], [-12, 0], [-14, 10], [-17, 19]], 4.4, -1, 0, '#2c2c38']], f: [...hairCut({ part: 5, len: 6, far: 6, n: 2 }).f, [[[9, -9], [1, -12], [-8, -9], [-11, 0], [-9, 9], [-5, 14]], 3.2, 0, 0, '#3a3a4a'], [[[9, -9], [1, -10], [-5, -7], [-7, 0], [-5, 8]], 1, 0, 0, '#9a9aac']] },
  'shandalar-barbarian': hairCut({ vol: 0.5, part: 2, len: 19, far: 14, wav: 1.6, back: 18, n: 3 }),
  'shandalar-pyro': { b: [[[[-7, -4], [-14, -3], [-20, 1], [-27, -1]], 2.6, 0, 0, '#c43a24'], [[[-7, -3], [-13, 2], [-18, 8]], 2.2, -1, 0.2, '#c43a24']], f: [...hairCut({ part: 6, fr: 'swept', len: 5, far: 0, n: 3 }).f, [[[-9, -5], [0, -7], [10, -5]], 1.2, 0, 0, '#c43a24']] },
  'shandalar-elf': locksOfAll(hairCut({ part: 5, fr: 'swept', len: 5, far: 0, n: 3 }), [[[[-7, 0], [-9, 9], [-7, 18], [-9, 25]], 1.8, 0], [[[10, 1], [12, 9], [11, 16]], 1.4, -1]]),
  'shandalar-judith': { b: [], f: [[[[9, -7], [3, -10], [-5, -9], [-9, -3], [-9, 4], [-5, 8]], 2.8, 0], [[[8, -6], [1, -8], [-5, -3], [-6, 3]], 1.6, -1], [[[9, -8], [11, -3], [10, 4]], 1.6, -1]] },
  'shandalar-meren': locksOfAll(hairCut({ vol: 1, part: 5, len: 13, far: 9, wav: 1.8, flick: 1, n: 4, r: 2.3 }), [[[[-6, -2], [-6, 7], [-7, 16]], 1.2, -1], [[[-7, 14], [-7, 16]], 1.3, 0, 0, '#c9b078']]),
  'shandalar-mirror': { b: [], f: [[[[9, -8], [4, -14], [-3, -15], [-6, -10]], 3.2, 0], [[[0, -10], [-7, -14], [-13, -9], [-10, -3]], 3.2, 0], [[[-8, -4], [-11, 2], [-9, 8]], 2.6, -1], [[[9, -7], [12, -2], [11, 5]], 1.9, -1], [[[8, -7], [0, -8], [-6, -4]], 1, 0, 0, GOLD__]] },
  'shandalar-pirate': hairCut({ vol: 1, part: 4, len: 13, far: 9, wav: 2, flick: 3, n: 4 }),
  'shandalar-faerie': { b: [], f: [[[[9, -7], [4, -11], [-4, -11], [-9, -5], [-9, 1]], 3.1, 0], [[[8, -6], [1, -8], [-5, -3]], 2.2, 0], [[[-6, -9], [-12, -13], [-15, -9]], 2, -1], [[[6, -10], [9, -17], [13, -19]], 0.8, 0, 0, '#2a2030']] },
  'shandalar-elenda': { b: curlsOf([[-13, 8, -1], [-15, 14, 0], [-14, 20, -1], [-18, 25, 0], [-20, 30, -1], [-10, 14, -1], [-12, 25, 0]], 3.4), f: [...hairCut({ vol: 1, part: 4, fr: 'part', len: 4, far: 3, n: 2 }).f, ...curlsOf([[-10, -4], [-12, 1], [-11, 6, -1], [-13, 11], [-9, 14, -1], [-13, 17], [-10, 21, -1], [10, 5, -1], [11, 10, -1]], 2.7)] },
  'shandalar-rival': hairCut({ part: 5, fr: 'bangs', len: 9, far: 6, back: 30, n: 3 }),
  'shandalar-drake': { b: [], f: [[[[8, -7], [2, -12], [-7, -13], [-16, -10], [-22, -3]], 2.8, 0], [[[2, -9], [-7, -9], [-14, -4], [-18, 5]], 2.6, -1], [[[9, -7], [4, -9]], 1.4, 0]] }
};
OWN_['shandalar-aurelia'] = OWN_['who-Aurelia']; OWN_['ravnica-rakdos'] = OWN_['shandalar-judith'];
// a whole head for a figure of folk.js
function headFor(J, o, sk) {
  const { S, hd, hh, Nx } = J, fem = o.fem, c = tone2x(o.hair || '#5a3a22').slice(0, 7), bald = !o.hairk && o.hairk !== undefined || o.hairk === 'bald', H = !o.nohair && OWN_[o.who] || (bald ? null : STYLE_[o.hairk] || STYLE_.short), h = M_(c), E = (m, q, r) => { S.group(0); S.egg(m, q, r.map(v => v * hh), Nx); }, z = 5, len = Math.min(1.15, o.hlen || 1);
  E(sk, hd(-0.02, 0.02, 0), [0.36, 0.42, 0.33]); if (o.nohair) ; else if (H) E(H.shaved ? M_(tone2(c, 0.22)) : h, hd(-0.16, 0.02, 0), [0.36, 0.37, 0.36]); else E(sk, hd(-0.14, 0.06, 0), [0.38, 0.38, 0.36]);
  if (o.ears === 'elf') earsOf(J, sk);
  const keep = [o.beard && M_(o.beard), GOLD_, o.hcrown && M_(o.hcrown, 'metal'), o.horns && M_(o.horns), o.fins && M_(o.fins, 'skin')].filter(Boolean), own = [h, sk], str = L => L.map(([p, ...r]) => [p.map(([x, y]) => [x, y > 6 ? 6 + (y - 6) * len : y]), ...r]);
  if (J.g.back && H && OWN_[o.who]) { // from behind: the same locks mirrored, over a full crown of hair
    const L = [...H.f, ...H.b], far = Math.max(...L.flatMap(l => l[0].map(q => q[1]))), n = H.shaved ? -2 : Math.max(2, Math.min(9, far)), flip = L.filter(l => !l[4]).map(([p, r, d = 0, ph]) => [p.map(([x, y]) => [-x * 0.95, y]), r, d, ph]);
    const veil = H.f.find(l => l[1] >= 3 && l[4]); // a veil covers the back of the head
    return locksOf(J, veil ? M_(veil[4]) : h, [...flip, ...(H.shaved ? [-3, 0, 3] : [-7, -3.5, 7, 3.5, 0]).map((x, i) => [[[0, -9], [x, -5], [x * 1.1, n]], 3.3, i % 2 ? -1 : 0, 0.1 * i])], { low: 1e9, z: 1e9, keep });
  }
  if (J.g.back) { if (H && !o.nohair) { const n = BACKS_[o.hairk] || 7; locksOf(J, h, [[-9, 0], [9, -1], [-5, 0], [5, 0], [0, 0]].map(([x, d], i) => [[[0, -9], [x * 0.8, -6], [x, n * 0.15], [x * 1.1, n * 0.55], [x * 0.9, n * len]], i === 4 ? 3 : 3.4, d, i * 0.13]), { low: 1e9, z: 1e9, keep }); } return; }
  if (H?.b.length) locksOf(J, h, str(H.b), { z: -2, keep });
  const m = o.mood || 'calm', mood = J.act >= 0 && m !== 'calm' && m !== 'sad' ? 'angry' : J.t > 0.9 && !o.eye ? 'shut' : m === 'angry' || m === 'mad' || m === 'roar' ? 'angry' : m === 'laugh' || m === 'happy' ? 'happy' : m === 'sad' || m === 'wide' ? 'sad' : m === 'calm' ? 'calm' : 'stern';
  const E_ = o.eye && M_(o.eye, 'glow'), st = [sk, 0], C = { p: [sk, 1], q: [sk, 2], r: [sk, 3], s: [sk, 4], n: [M_(bald ? tone2x(tone2(tone2x(o.skin || '#d9a07a'), -0.5)).slice(0, 7) : tone2x(tone2(c, -0.3)).slice(0, 7)), 1], k: [DARK, 1], w: E_ ? [E_, 4] : [stuff('#f8f4ee'), 4], i: E_ ? [E_, 5] : [M_(o.iris || '#5a4030'), 3], m: fem || mood === 'angry' ? [M_(o.lip || mixHex(tone2x(o.skin || '#d9a07a').slice(0, 7), '#b03048', 0.6)), 3] : [sk, 2] };
  S.paint(headAt(J), headOf(fem ? 'her-small' : 'him-small', mood), C, { top: 1, dy: 2, z, own, keep });
  if (o.stubble) S.paint(headAt(J), ['b....b', 'bb..bb', '.bbbb.'], { b: [M_(o.stubble), 2] }, { top: 1, dy: 6, dx: 1, z, own, keep });
  if (o.paint) S.paint(headAt(J), ['p......', 'pp....p'], { p: [M_(o.paint), 3] }, { top: 1, dy: 3, dx: 1, z, own, keep });
  if (o.fang) S.paint(headAt(J), ['w.w'], { w: [stuff('#fff6ea'), 4] }, { top: 1, dy: 6, dx: 2, z, own, keep });
  if (o.stripe_) S.paint(headAt(J), ['p', 'p', 'p'], { p: [M_(o.stripe_), 3] }, { top: 1, dy: -2, dx: 1, z, own, keep });
  if (o.dots) S.paint(headAt(J), ['d.d.d', '.d.d.'], { d: [M_(o.dots), 1] }, { top: 1, dy: -3, dx: 1, z, own, keep });
  if (H) locksOf(J, h, str(H.f), { own, keep, rim: 0.3 });
}
// a hood: cloth around a set face, or around the dark with two eyes in it
function hoodFor(J, o) {
  const { S, hd, hh, Nx } = J, c = tone2x(o.hood || o.cape || o.c).slice(0, 7), m = M_(c), z = 5, E = (q, r) => { S.group(0); S.egg(m, q, r.map(v => v * hh), Nx); };
  E(hd(-0.16, 0, 0), [0.4, 0.42, 0.4]); S.group(0); J.T(o.scarf ? M_(o.scarf) : m, [J.on(J.C, 0.05, 0.16, 0.12), 0.05], [J.on(J.C, 0.11, 0.13, 0), 0.055], [J.on(J.C, 0.05, 0.16, -0.12), 0.05]);
  if (J.g.back) return locksOf(J, m, [[-8, 0], [8, -1], [-3, 0], [3, 0]].map(([x, d]) => [[[0, -13], [x * 0.9, -8], [x * 1.2, 0], [x * 0.9, 10], [x * 0.5, 15]], 4, d]), { low: 1e9, z: 1e9 });
  if (o.dark) { const e = M_(o.eye || '#8fe3ff', 'glow'), k = [INK_, 1]; S.paint(headAt(J), ['..kkkkkk.', '.kkkkkkkk', 'kkkkkkkkk', 'kkEEkkEEk', 'kkkEkkEkk', 'kkkkkkkkk', 'kkkkkkkkk', '.kkkkkkkk', '..kkkkkk.', '...kkkk..'], { k, E: [e, 4] }, { top: 1, dy: 1, dx: 1, z, own: [m] }); }
  else { headFor(J, { ...o, hairk: 'bald', nohair: 1 }, o.sk); if (o.beard) beardOf(J, o.beard, o.beardl); if (o.hair && o.hairk !== 'bald') locksOf(J, M_(o.hair), [[[[8, -9], [2, -9], [-3, -4], [-4, 2], [-3, 6]], 1.9, 0], [[[4, -9], [9, -7], [10, -2]], 1.5, -1]], { own: [o.sk, m] }); }
  const own = [m, o.sk, INK_, o.hair && M_(o.hair)], hem = M_(o.hem || tone2x(tone2(c, 0.22)).slice(0, 7));
  locksOf(J, m, [[[[3, -11], [9, -10], [12, -4], [12, 3], [9, 8]], 2.1, -1], [[[5, -11], [-3, -12], [-9, -7], [-10, 1], [-8, 8], [-3, 11]], 3.7, 0], [[[-6, -9], [-11, -8], [-15, -3]], 2.4, -1]], { own });
  locksOf(J, hem, [[[[7, -10], [0, -10], [-5, -6], [-6, 2], [-4, 8]], 1.3, 0]], { own: [...own, hem] });
}
// hair in locks: each lock is a curve [x, y] in pixels from the middle of the head, with its own light side. z: how deep it lies
function locksOf(J, m, L, o = {}) {
  const p = headAt(J), t = J.t, W = J.P.wind, sc = (J.S.K / 2) * Math.max(0.8, Math.min(1.1, J.hh / 9.4)); if (sc < 0.99) L = L.map(([q, r, ...e]) => [q.map(([x, y]) => [x * sc, y * sc]), Math.max(1.3, r * sc), ...e]);
  J.S.after.push([(S, E) => {
    const { W: w, H: h, M, Z } = S, q = S.at(p), X0 = Math.round(q[0]), Y0 = Math.round(q[1]), f = S.flip < 0 ? -1 : 1;
    for (const [pts, r0, d = 0, ph = 0, col] of L) { const m_ = col ? M_(col) : m;
      const n = pts.length - 1, best = new Map(), at = v => { const k = Math.min(n - 1e-6, v * n), i = Math.floor(k), u = k - i, P = j => pts[Math.max(0, Math.min(n, j))], a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2); return [0, 1].map(z => 0.5 * (2 * b[z] + (c[z] - a[z]) * u + (2 * a[z] - 5 * b[z] + 4 * c[z] - e[z]) * u * u + (3 * b[z] - a[z] - 3 * c[z] + e[z]) * u * u * u)); };
      const pos = v => { const [x, y] = at(v), g = Math.max(0, y) / 30 / sc, s = wave(t, ph - g * 0.6) * (o.sway ?? 2) * g * sc; return [x + s - W * g * g * 16 * sc, y - W * g * g * 9 * sc + Math.abs(s) * 0.2]; };
      for (let k = 0; k <= 90; k++) { const v = k / 90, [x, y] = pos(v), [x2, y2] = pos(Math.min(1, v + 0.02)), l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l, ny = (x2 - x) / l, r = r0 * Math.min(1, 0.55 + v * 3) * (v > 0.5 ? 1 - ((v - 0.5) / 0.5) ** 1.5 * 0.9 : 1);
        for (let b = Math.floor(y - r); b <= y + r + 1; b++) for (let a = Math.floor(x - r); a <= x + r + 1; a++) { const dx = a - x, dy = b - y, D = Math.hypot(dx, dy); if (D > r) continue; const c = `${a},${b}`, side = (dx * nx + dy * ny) * (nx * -0.6 + ny * -0.8 > 0 ? -1 : 1) / Math.max(1, r), e = best.get(c); if (!e || D < e[0]) best.set(c, [D, side, v, a, b]); } }
      for (const [, side, v, a, b] of best.values()) { const X = X0 + a * f, Y = Y0 + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = Y * w + X; if (o.keep?.includes(M[i])) continue; if (M[i] && !(o.z == null && o.own?.includes(M[i])) && Z[i] > q[2] + (b > 9 * sc ? o.low ?? -1 : o.z ?? 5 * sc)) continue; const ring = v > (o.ring?.[0] ?? 0.1) && v < (o.ring?.[1] ?? 0.24) ? 1 : 0, T = (sc < 0.99 ? (side > (o.rim ?? 0.3) ? 3 : 4) : (side > 0.62 ? 1 : side > 0.2 ? 3 : side > -0.75 ? 4 : 3) + (side < 0.62 ? ring : 0)) + d; M[i] = m_; E[i] = Math.max(1, Math.min(5, T)); }
    }
  }]);
}
const headRows = new Map();
function headOf(k, mood) { const id = k + mood; let r = headRows.get(id); if (!r) { r = HEADS[k].calm.replace(/^\n/, '').split('\n'); const w = Math.max(...r.map(x => x.length)); r = r.map((x, i) => ((mood !== 'calm' && HEADS[k][mood]?.[i]) || x).padEnd(w, '.')); headRows.set(id, r); } return r; }
// sets a head. c: { hair, skin, iris, lip }
function setHead(J, k, c) {
  const h = stuff(c.hair), s = stuff(c.skin, 'skin'), C = { K: [h, 0], a: [h, 1], b: [h, 2], c: [h, 3], d: [h, 4], e: [h, 5], p: [s, 1], q: [s, 2], r: [s, 3], s: [s, 4], n: [stuff(c.brow || tone2(c.hair, -0.4)), 1], k: [DARK, 1], w: [stuff('#f8f4ee'), 4], i: [stuff(c.iris || '#5a3a26'), 3], m: [stuff(c.lip || '#b8485a'), 3] };
  const small = J.S.K < 1.7 && HEADS[k + '-small']; J.S.paint(headAt(J), headOf(small ? k + '-small' : k, J.act >= 0 ? 'angry' : J.t > 0.9 ? 'shut' : 'calm'), C, { top: 1, dy: small ? 2 : 3, z: 5, own: c.own });
}
const TH = { glove: stuff('#c89a7c'), hair: '#e2d6b4', skin: stuff('#ecc3a0', 'skin'), coat: stuff('#56525f'), bronze: stuff('#b8923c', 'metal'), gold: stuff('#d8b85a', 'metal'), dark: stuff('#5b5866', 'metal'), boot: stuff('#3a3038'), cream: stuff('#ece4d0'), orange: stuff('#c9702c'), belt: stuff('#6a4428'), blade: stuff('#dfe3ec', 'metal') };
const TH_MOVES = { ...SWORDS, rest: { ...SWORDS.rest, hy: 0.42, ty: -0.12, sp: 0.03, ny: 0.05, fr: [-0.13, 0, 0.13], fl: [0.15, 0, -0.1], hr: [0.25, -0.17, 0.14], wr: [0.8, 0.5, -0.5], hl: [-0.02, -0.33, -0.25], wind: 0.26 },
  walk(t) { return strideOf({ ...this.rest, hr: [0.22, -0.18, 0.15], wr: [0.75, 0.6, -0.4] }, t); } };
const THALIA = {
  h: 34, heads: 3.55, bulk: 0.84, sh: 0.9, waist: 0.78, armw: 0.86, legw: 0.95, hand: 1.02, hipw: 1.16, fem: 1, neck: -0.01, reach: 0.74, trail: airy('#fff2c8'),
  m: { skin: TH.skin, torso: TH.coat, belly: TH.coat, legs: TH.coat, thigh: TH.coat, shin: TH.boot, foot: TH.boot, boot: TH.boot, upper: TH.coat, fore: TH.coat, hand: TH.glove, hips: TH.coat, neck: TH.skin },
  behind(J) {
    const { S, B, hp, t, P } = J, W = 0.3 + P.wind; // the long coat, open in front, lined with orange
    for (const [m, dz, x] of [[TH.orange, 0, 0], [TH.cream, 0.02, -0.02]]) { const rows = []; for (let i = 0; i <= 6; i++) { const v = i / 6, r = []; for (let j = 0; j <= 8; j++) { const a = 1.1 + j / 8 * 4.1, c = Math.cos(a), s = Math.sin(a), k = 0.1 + 0.16 * v + dz; r.push(hp(c * k - v * v * (0.06 + 0.16 * W) + x, 0.04 - v * (0.44 - 0.12 * W) + wave(t, j * 0.09 - v * 0.5) * 0.022 * v, s * k * 1.12)); } rows.push(r); } S.group(0); S.cloth(m, rows, { tex: (u, v) => (Math.sin(u * 23) > 0.72 ? -1 : 0) }); }
  },
  head(J) {
    const { S, hd, hh, Nx } = J, h = stuff(TH.hair), E = (m, c, r) => S.egg(m, c, r.map(v => v * hh), Nx); S.group(0); E(h, hd(-0.16, 0, 0), [0.36, 0.36, 0.36]);
    if (J.g.back) return locksOf(J, h, [[[[0, -9], [-7, -6], [-9, 3], [-11, 12], [-8, 20], [-10, 27]], 3.4, 0, 0], [[[0, -9], [7, -6], [9, 3], [10, 12], [8, 20], [10, 28]], 3.4, -1, 0.2], [[[0, -9], [-4, -5], [-5, 5], [-3, 14], [-6, 22], [-4, 31]], 3.4, 0, 0.1], [[[0, -9], [4, -5], [5, 5], [6, 14], [3, 22], [5, 30]], 3.4, 0, 0.3], [[[0, -9], [0, -3], [1, 6], [0, 15], [2, 24], [0, 33]], 3, 0, 0.4]], { ring: [0.1, 0.2], low: 1e9, z: 1e9 });
    locksOf(J, h, [[[[-4, -4], [-9, 4], [-11, 12], [-16, 19], [-15, 26], [-20, 32]], 4.2, -1, 0.1], [[[-2, 0], [-6, 8], [-7, 16], [-12, 23], [-11, 30], [-15, 36]], 4, -1, 0.25], [[[-3, -4], [-9, 0], [-13, 8], [-14, 15], [-20, 21], [-20, 26]], 3.4, 0, 0]], { z: -2, ring: [0.4, 0.52] });
    setHead(J, 'thalia', { hair: TH.hair, skin: '#ecc3a0', iris: '#5a8aa0', lip: '#b85058', brow: '#6a4a2a', own: [h, TH.skin] });
    locksOf(J, h, [[[[3, -9], [7, -9], [10, -5], [11, 0], [9, 4]], 1.9, -1, 0], [[[3, -9], [-4, -10], [-9, -5], [-10, 2], [-13, 9], [-12, 15], [-17, 21]], 3.4, 0, 0], [[[3, -8], [-2, -7], [-6, -2], [-6, 5], [-9, 11], [-7, 17], [-11, 24]], 3, 0, 0.15], [[[4, -8], [1, -7], [-4, -3], [-5, 4], [-7, 9], [-5, 14], [-8, 20]], 2.1, 0, 0.3]], { own: [h, TH.skin] });
  },
  torso(J) {
    const { S, on, hp, C, Cx, E, T } = J; S.group(0); E(TH.bronze, on(C, 0.02, 0.05, 0), [0.092, 0.1, 0.12], Cx); for (const q of [-1, 1]) E(TH.bronze, on(C, 0.066, 0.045, q * 0.05), [0.05, 0.052, 0.058], Cx);
    S.group(0); ringOf(J, TH.dark, 0.16, 0.062, 0.066, 0.024, (x, y, z) => on(C, x, y, z));
    S.group(0); T(TH.belt, [on(C, 0.02, 0.13, 0.12), 0.016], [on(C, 0.115, 0.0, 0.03), 0.017], [on(C, 0.07, -0.1, -0.06), 0.016]);
    S.group(0); skirtOf(J, TH.cream, { len: 0.3, torn: 0.1, flare: 0.6, rx: 0.088, rz: 0.11 }); for (const [y, r] of [[0.05, 0.021], [0.1, 0.017]]) { S.group(0); ringOf(J, TH.belt, y, 0.083, 0.1, r); } S.group(0); E(TH.bronze, hp(0.1, 0.05, 0), [0.02, 0.028, 0.03], J.Hx);
  },
  shoulder_(J, A) { // three big plates, the upper one with a raised rim
    const { S, B, cU, cR } = J, d = 0, c = V3.add(V3.add(A.Sh, cR, A.sd * 0.03 * B), cU, 0.022 * B);
    for (let i = 2; i >= 0; i--) { S.group(d); S.egg(i === 1 ? TH.gold : TH.bronze, V3.add(V3.add(c, A.ax[1], (0.012 - i * 0.042) * B), cR, A.sd * 0.004 * i * B), [(0.1 - i * 0.009) * B, 0.058 * B, (0.092 - i * 0.008) * B], A.ax); }
  },
  arm_(J, A) { const { S, B } = J, d = A.sd < 0 ? 1 : 0; S.group(d); S.tube(TH.dark, [[...A.low(0.12), 0.056 * B], [...A.low(0.85), 0.042 * B]]); S.group(d); S.tube(TH.bronze, [[...A.low(0.12), 0.058 * B], [...A.low(0.26), 0.057 * B]]); },
  shin_(J, L, sd) { const { S, B } = J; S.group(sd < 0 ? 1 : 0); S.tube(TH.bronze, [[...L.low(0.02, 0.012), 0.052 * B], [...L.low(0.16, 0.012), 0.05 * B]]); },
  R: swordOf(TH.blade, 0.68, 0.02, TH.bronze, TH.belt, { grip: 0.1 })
};
FIG['who-Thalia'] = [23, 40, g => human(g, THALIA, poseOf(TH_MOVES, g), TH_MOVES), 9];

// ---------- signs that belong to one person ----------
const mark = (J, p, L, c, o = {}) => J.S.paint(p, L, { w: [M_(c), 4], v: [M_(c), 3], g: [M_('#8fe6ff', 'glow'), 4] }, { tol: 6, ...o });
// Danitha in the same hand as Thalia: large clear plates, a braid over shaved temples
Object.assign(KNIGHT, {
  h: 33, heads: 3.45, hand: 1.02, neck: -0.01,
  head(J) { headFor(J, { fem: 1, hair: '#6a4636', hairk: 'braid', skin: '#d0977a', brow: '#3a241e', lip: '#c2476a', iris: '#6a4a2e', mood: 'stern' }, KN.skin); },
  torso(J) {
    const { S, on, hp, C, Cx, B, E, T } = J; S.group(0); E(KN.steel, on(C, 0.016, 0.045, 0), [0.092, 0.112, 0.122], Cx); for (const q of [-1, 1]) E(KN.steel, on(C, 0.066, 0.045, q * 0.05), [0.052, 0.054, 0.058], Cx);
    S.group(0); ringOf(J, KN.gold, 0.155, 0.06, 0.064, 0.024, (x, y, z) => on(C, x, y, z)); S.group(0); T(KN.gold, [on(C, 0.118, 0.09, 0), 0.02], [on(C, 0.125, 0.02, 0), 0.018], [on(C, 0.09, -0.08, 0), 0.016]);
    S.group(0); skirtOf(J, KN.cape, { len: 0.27, torn: 0.05, flare: 0.5, rx: 0.088, rz: 0.11 }); S.group(0); ringOf(J, KN.leather, 0.055, 0.085, 0.104, 0.024); S.group(0); E(KN.gold, hp(0.1, 0.05, 0), [0.02, 0.03, 0.032], J.Hx);
    for (const q of [-1, 1]) { S.group(0); S.egg(KN.steel, hp(0.02, -0.03, q * 0.105), [0.064, 0.075, 0.045].map(v => v * B), J.Hx); }
  },
  shoulder_(J, A) { const { S, B, cU, cR } = J, c = V3.add(V3.add(A.Sh, cR, A.sd * 0.03 * B), cU, 0.022 * B); for (let i = 1; i >= 0; i--) { S.group(0); S.egg(i ? KN.gold : KN.steel, V3.add(c, A.ax[1], (0.012 - i * 0.05) * B), [(0.1 - i * 0.012) * B, 0.06 * B, (0.092 - i * 0.012) * B], A.ax); } },
  arm_(J, A) { const { S, B } = J, d = A.sd < 0 ? 1 : 0; S.group(d); S.tube(KN.steel, [[...A.low(0.12), 0.056 * B], [...A.low(0.86), 0.042 * B]]); S.group(d); S.tube(KN.gold, [[...A.low(0.1), 0.06 * B], [...A.low(0.24), 0.058 * B]]); },
  shin_(J, L, sd) { const { S, B } = J; S.group(sd < 0 ? 1 : 0); S.tube(KN.gold, [[...L.low(0.02, 0.012), 0.052 * B], [...L.low(0.16, 0.012), 0.05 * B]]); }
});
// Jace: the lines of light on hood, breast, sleeve and hem
const RUNE = J => {
  const { S, on, hp, C, B } = J, w = { w: [M_('#e8f8ff', 'glow'), 4], g: [M_('#5fc4ff', 'glow'), 3] };
  if (J.g.back) return S.paint(on(C, -0.12, 0, 0), ['..www..', '.w...w.', 'w..w..w', '.w...w.', '..www..', '...w...', '...w...'], w, { tol: 9 });
  S.paint(on(C, 0.12, 0.0, 0.01), ['w...w', 'w...w', '.w.w.', '..g..', '.w.w.', '..w..', '..w..'], w, { tol: 9 });
  S.paint(hp(0.12, -0.2, 0.02), ['..w..', '.w.w.', '.wgw.', '.w.w.', '..w..'], w, { tol: 12 });
};
EXTRA['walk-jace'] = { over: RUNE, arm: (J, A) => { if (!J.g.back) J.S.paint(V3.add(A.mid ? A.mid(0.55) : A.Sh, J.S.toward(), 0.05 * J.B), ['.w.', 'w.w', '.w.'], { w: [M_('#e8f8ff', 'glow'), 4] }, { tol: 6 }); } };
// small signs that belong to one person only
const signOn = (x, y, z, L, c, tol = 9) => J => { if (!J.g.back) J.S.paint(J.on(J.C, x, y, z), L, Object.fromEntries(Object.entries(c).map(([k, [h, t, g]]) => [k, [M_(h, g), t]])), { tol }); };
Object.assign(EXTRA, {
  'walk-vivien': { over: signOn(0.14, 0.05, 0.01, ['.g.', 'gGg', '.g.'], { g: ['#3fd98a', 3, 'glow'], G: ['#d9ffe8', 5, 'glow'] }) },
  'walk-gideon': { over: signOn(0.14, 0.02, 0.01, ['y...y', '.y.y.', '..y..', '..y..'], { y: ['#d9b26a', 4] }) },
  'walk-chandra': { over: signOn(0.14, 0.03, 0.01, ['y...y', '.yyy.'], { y: ['#d9b26a', 4] }) },
  'walk-kaya': { over: signOn(0.14, 0.0, 0.01, ['w.w', '.w.', '.w.'], { w: ['#d9c8b0', 4] }) },
  'walk-ral': { over: signOn(0.14, -0.02, 0.01, ['.b.', 'bb.', '.bb', '.b.'], { b: ['#8fe0ff', 4, 'glow'] }) },
  'walk-liliana': { over: signOn(0.14, 0.08, 0.01, ['v.v.v', '.v.v.'], { v: ['#c04ae0', 3, 'glow'] }) },
  'who-Koth': { over: signOn(0.14, 0.0, 0.01, ['r...r', '.r.r.', '..r..'], { r: ['#ff8a3a', 4, 'glow'] }) }
});
// ---------- people on the back of a beast, or grown out of it: the same bodies as everybody else ----------
const SEATS = new WeakMap();
function seated(g, o, x, y, s = 0.8, way = 'sit') { // x, y: where the hips are
  let q = SEATS.get(o); const id = 'rider-' + String(g.who || '').replace(/\d\.\d$/, '');
  if (!q) {
    const f = folkOf({ ...o, s, sit: 0, half: 0, fly: 0, robe: 0 }, id), { behind } = f;
    f.leg_ = (J, L, sd) => {
      if (way === 'grown' || sd < 0) return true; const { S, B, hF, hR, m } = J, U = [0, 1, 0], at = (p, a, b, c) => V3.add(V3.add(V3.add(p, hF, a * B), U, b * B), hR, c * B), k = at(L.h, 0.2, -0.05, 0.07), a = at(k, -0.05, -0.22, 0.02);
      S.group(0); S.tube(m.legs, [[...L.h, 0.07 * B], [...k, 0.05 * B]]); S.tube(m.shin, [[...k, 0.048 * B], [...a, 0.034 * B]]); S.group(0); S.tube(m.foot, [[...at(k, -0.03, -0.12, 0.01), 0.05 * B], [...a, 0.042 * B]]); S.tube(m.foot, [[...a, 0.04 * B], [...at(a, 0.09, 0, 0.01), 0.03 * B]]); return true;
    };
    f.behind = behind; f.trail = 0; f.heads *= o.small || 1.22; q = { f, up: 0.535 * (f.h - (f.h / f.heads) * 0.92) }; SEATS.set(o, q);
  }
  const { w, who } = g; g.w = 0; g.who = id; g.grit = 0;
  g.at(x, y + q.up, 0, () => human(g, q.f, poseOf(q.f.move, g), q.f.move)); g.w = w; g.who = who;
}
OWN_['rider-innistrad-wolves'] = locksOfAll(hairCut({ vol: 0.5, part: 4, fr: 'swept', len: 13, far: 8, back: 18, flick: 2, n: 3 }));
OWN_['rider-ravnica-wardW'] = locksOfAll({ b: [[[[-5, -7], [-13, -11], [-19, -7], [-23, 1]], 3, 0, 0]] }, hairCut({ part: 6, fr: 'swept', len: 5, far: 0, flick: 2, n: 3 }));
OWN_['rider-phyrexia-phoenix'] = { b: [], f: [...CROP_, [[[8, -8], [2, -11], [-6, -10], [-10, -7]], 2.4, 0], [[[3, -9], [-2, -13], [-7, -14]], 2, 0]] };
OWN_['rider-phyrexia-lordB'] = hairCut({ vol: 0.5, part: 5, fr: 'part', len: 16, far: 12, back: 24, flick: 2, n: 3 });
OWN_['rider-shandalar-spider'] = hairCut({ vol: 1.5, part: 5, fr: 'swept', len: 13, far: 8, wav: 2, flick: 4, n: 4 });
if (typeof module !== 'undefined') module.exports = {};
