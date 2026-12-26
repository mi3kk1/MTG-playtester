// Bodies that many figures share. Each one takes a short description (see cast.js) and draws it with the pen.
const WOOD = '#6b4a2c', STEEL = '#c3ccd6', GOLD = '#d9a93a';

// what a hand holds. The hand is at 0,0, the thing points up
const ARMS = {
  sword: (g, c = STEEL, o) => { g.poly(c, [-0.75, -1, -0.7, -10.5, 0, -12.4, 0.7, -10.5, 0.75, -1], { e: 0.3, d: 0.4 }); g.limb(GOLD, [[-2, -1, 0.5], [2, -1, 0.5]], { flat: 1 }); g.limb(WOOD, [[0, -0.6, 0.5], [0, 1.8, 0.5]], { flat: 1 }); },
  great: (g, c = STEEL) => { g.poly(c, [-1.3, -1, -1.3, -14, 0, -17, 1.3, -14, 1.3, -1], { e: 0.4, d: 0.6 }); g.line(tone(c, -0.35), 0.4, 0, -2, 0, -14); g.limb(GOLD, [[-2.8, -0.8, 0.6], [2.8, -0.8, 0.6]], { flat: 1 }); g.limb(WOOD, [[0, 0, 0.6], [0, 3, 0.6]], { flat: 1 }); },
  rapier: (g, c = STEEL) => { g.line('#20242c', 1.2, 0, -1, 0, -13); g.line(c, 0.6, 0, -1, 0, -13); g.ell(GOLD, 0, -0.8, 1.4, 0.8); },
  scimitar: (g, c = STEEL) => { g.poly(c, [-0.8, -0.6, -0.4, -5, 1.6, -9.4, 4, -11.4, 3, -7, 1.2, -3, 0.9, -0.6], { soft: 0, e: 0.3, d: 0.5 }); g.limb(GOLD, [[-1.6, -0.4, 0.5], [1.6, -0.4, 0.5]], { flat: 1 }); },
  khopesh: (g, c = GOLD) => { g.line('#1a1a22', 1.8, 0, 1, 0, -5, 2, -6.4, 2.8, -9, 1.4, -11.4); g.line(c, 1, 0, 1, 0, -5, 2, -6.4, 2.8, -9, 1.4, -11.4); },
  dagger: (g, c = STEEL) => { g.poly(c, [-0.6, 0, -0.5, -4.6, 0, -6, 0.6, -4.6, 0.6, 0], { e: 0.25, d: 0.3 }); g.line(GOLD, 0.8, -1.2, 0, 1.2, 0); },
  axe: (g, c = STEEL) => { g.limb(WOOD, [[0, 4, 0.55], [0, -9.6, 0.55]], { e: 0.2, d: 0.3 }); g.poly(c, [0.3, -9.6, 3.6, -11.2, 4.6, -8, 3.4, -4.6, 0.3, -6.2], { soft: 0 }); g.poly(c, [-0.3, -9, -2, -9.8, -2, -6, -0.3, -6.8]); },
  spear: (g, c = STEEL) => { g.limb(WOOD, [[0, 9, 0.5], [0, -11, 0.5]], { e: 0.2, d: 0.3 }); g.poly(c, [-1.3, -10.6, 0, -15.6, 1.3, -10.6, 0, -9.4], { e: 0.3 }); },
  avacyn: (g, c = '#cfd6e0') => { g.limb('#8f98a8', [[0, 11, 0.5], [0, -10, 0.5]], { e: 0.2, d: 0.3 }); for (const s of [-1, 1]) g.limb(c, [[0, -9.6, 0.7], [s * 3, -11.4, 0.8], [s * 2.8, -14.4, 0.6], [s * 0.9, -15.6, 0.1]], { e: 0.3 }); g.poly(c, [-0.8, -10, 0, -18.6, 0.8, -10], { e: 0.3 }); g.glow('#fff3b0', 0, -14, 4 + g.s(0, 2) * 0.6, 0.55); },
  trident: (g, c = GOLD) => { g.limb(c, [[0, 9, 0.5], [0, -10, 0.5]], { e: 0.2, d: 0.3 }); for (const s of [-1, 1]) g.limb(c, [[0, -9, 0.5], [s * 2.2, -10.4, 0.6], [s * 2.2, -14, 0.1]], { flat: 1 }); g.limb(c, [[0, -9, 0.6], [0, -15, 0.1]], { flat: 1 }); },
  bident: (g, c = '#c43a4a') => { g.limb(c, [[0, 9, 0.6], [0, -8, 0.6]], { e: 0.2, d: 0.3 }); for (const s of [-1, 1]) g.limb(c, [[0, -8, 0.8], [s * 2.4, -11, 0.8], [s * 1.2, -17, 0.1]], { e: 0.3 }); },
  staff: (g, c = '#8fe3ff', o) => { g.limb(o.wood || WOOD, [[0, 9, 0.55], [0.3, 0, 0.5], [0, -9, 0.6]], { e: 0.2, d: 0.3 }); g.glow(c.length > 7 ? c : c + 'ff', 0, -11, 4.4 + g.s(0, 2) * 0.7, 0.6); g.ell(c, 0, -11, 1.6); },
  crook: (g, c = GOLD) => { g.limb(c, [[0, 10, 0.55], [0, -9, 0.55], [1, -12.4, 0.55], [3.4, -12, 0.5], [3, -9.8, 0.35]], { e: 0.2, d: 0.3 }); },
  was: (g, c = GOLD) => { g.limb(c, [[0, 10, 0.55], [0, -11, 0.55]], { e: 0.2, d: 0.3 }); g.poly(c, [-0.8, -11, -1.4, -14.6, 0.2, -13.2, 3.2, -12.6, 0.8, -10.6]); },
  bough: (g, c = '#7a5a34') => { g.limb(c, [[0.6, 9, 0.7], [-0.4, 0, 0.6], [0.4, -9, 0.7], [2.4, -13, 0.5], [1, -14.6, 0.2]]); g.limb(c, [[0.3, -8, 0.6], [-2.4, -12, 0.2]], { flat: 1 }); },
  bow: (g, c = '#7a4f27') => { g.line('#e8e0d0', 0.35, 1.2, -8, -1.6, 0, 1.2, 8); g.limb(c, [[1.4, -8.4, 0.3], [2.6, -4, 0.7], [1.2, 0, 0.6], [2.6, 4, 0.7], [1.4, 8.4, 0.3]], { e: 0.2, d: 0.3 }); },
  book: (g, c = '#8a2f2f') => { g.poly(c, [-3, -3, 0, -2.2, 3, -3, 3, 1.6, 0, 2.4, -3, 1.6]); g.poly('#f3ead6', [-2.4, -3.4, 0, -2.8, 2.4, -3.4, 2.4, 0.8, 0, 1.4, -2.4, 0.8], { flat: 1, l: 0.4 }); g.line('#8a7f6a', 0.35, 0, -2.6, 0, 1.2); },
  scroll: g => { g.poly('#efe3c4', [-2, -4, 2, -4, 1.6, 2, -2.2, 2], { l: 0.6 }); g.line('#8a7f6a', 0.35, -1, -2.6, 1, -2.6); g.line('#8a7f6a', 0.35, -1, -1.2, 1, -1.2); },
  fire: (g, c = '#ff7a1a', o) => { g.glow(c, 0, -3, 7, 0.6); g.flame(0, 0.6, 1.15, c, o.c2); },
  torch: g => { g.limb(WOOD, [[0, 3.6, 0.55], [0, -5, 0.8]], { e: 0.2, d: 0.3 }); g.glow('#ffb04a', 0, -8, 7, 0.5); g.flame(0, -5, 1); },
  fork: (g, c = '#8f959e') => { g.limb(WOOD, [[0, 9, 0.5], [0, -8, 0.5]], { e: 0.2, d: 0.3 }); for (const s of [-1.6, 0, 1.6]) g.line(c, 0.7, 0, -8, s, -9.4, s, -13); },
  hammer: (g, c = '#8f959e') => { g.limb(WOOD, [[0, 4, 0.6], [0, -9, 0.6]], { e: 0.2, d: 0.3 }); g.poly(c, [-3.2, -12, 3.2, -12, 3.2, -8, -3.2, -8]); },
  firehammer: (g, c = '#5a4a44') => { g.limb(WOOD, [[0, 6, 0.6], [0, -10, 0.6]], { e: 0.2, d: 0.3 }); g.glow('#ff8a2a', 0, -12, 8, 0.6); g.flame(0, -12, 1.3); g.poly(c, [-3, -13, 3, -13, 3, -9, -3, -9]); g.line('#ffb04a', 0.6, -2, -11, 0, -12, 2, -10.4); },
  mace: (g, c = '#4a4f5a') => { g.limb(WOOD, [[0, 3, 0.6], [0, -7, 0.6]], { e: 0.2, d: 0.3 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.line('#20242c', 0.9, 0, -9, Math.cos(a) * 3.4, -9 + Math.sin(a) * 3.4); } g.ell(c, 0, -9, 2.2); },
  coal: (g, c = '#3a3034') => { g.limb('#8f959e', [[0, 3, 0.6], [0, -7, 0.6]], { e: 0.2, d: 0.3 }); g.glow('#ff5a1a', 0, -9.6, 7, 0.6); g.ell(c, 0, -9.6, 2.8); g.line('#ff8a2a', 0.7, -1.6, -10.4, 0, -9.4, 0.4, -7.8); g.line('#ffd04a', 0.5, 0, -11.6, 1, -10, 2, -9.8); },
  flail: (g, c = '#6b6f7a') => { g.limb(WOOD, [[0, 2.6, 0.6], [0, -5, 0.6]], { e: 0.2, d: 0.3 }); const u = g.s() * 2; g.line('#4a4f5a', 0.7, 0, -5, 2.4 + u * 0.4, -7, 4.6 + u, -5, 5 + u * 1.4, -1); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.line('#20242c', 0.8, 5 + u * 1.4, 0.6, 5 + u * 1.4 + Math.cos(a) * 3.2, 0.6 + Math.sin(a) * 3.2); } g.ell(c, 5 + u * 1.4, 0.6, 2); },
  hook: (g, c = '#8f98a4') => { const u = g.s() * 1.6; g.line('#4a3a2c', 0.8, 0, 0, 2 + u * 0.4, -4, 3.4 + u, -9); g.at(3.4 + u, -9, g.s(0.1) * 0.25, () => { g.limb(c, [[0, 0, 0.6], [0.4, -3, 0.7], [3, -5, 0.8], [5, -3, 0.6], [4.4, -1, 0.1]], { e: 0.3 }); g.limb(c, [[0.4, -3, 0.6], [-2.6, -5, 0.6], [-3.6, -3, 0.1]], { e: 0.3 }); }); },
  chain: (g, c = '#6b6f7a') => { const u = g.s() * 1.5; for (let i = 0; i < 7; i++) g.ell(c, Math.sin(i * 0.5) * 1 + u * i * 0.16, i * 1.5, 0.75, 0.95, i, { flat: 1, l: 0.7 }); },
  shield: (g, c = '#8a94a4', o) => { g.poly(c, [-3.4, -4.6, 0, -5.6, 3.4, -4.6, 3, 1.6, 0, 5, -3, 1.6], { soft: 0, d: 1 }); g.poly(o.c2 || GOLD, [-0.7, -4, 0.7, -4, 0.7, 3.2, -0.7, 3.2], { flat: 1, l: 0 }); g.poly(o.c2 || GOLD, [-2.4, -2.4, 2.4, -2.4, 2.4, -1, -2.4, -1], { flat: 1, l: 0 }); },
  round: (g, c = '#6b5a3a') => { g.ell(c, 0, 0, 4.4, 4.6); g.ell(GOLD, 0, 0, 1.4, 1.5); g.line(tone(c, -0.4), 0.5, -3, -2, 3, 2); g.line(tone(c, -0.4), 0.5, -3, 2, 3, -2); },
  scales: g => { const u = g.s() * 0.25; g.at(0, 1, u, () => { g.line(GOLD, 0.5, 0, -1, -2, 4); g.line(GOLD, 0.5, 0, -1, 2, 4); g.poly(GOLD, [-2.8, 4, 2.8, 4, 1.4, 6, -1.4, 6], { soft: 1 }); }); },
  skull: (g, c = '#8fff5a') => { const u = g.s() * 0.8; g.glow(c, 0, -4 + u, 7, 0.7); g.flame(0, -4.6 + u, 1, c, '#e6ffc0'); g.ell('#d9e6b0', 0, -4 + u, 2, 1.8); g.poly('#d9e6b0', [-1.2, -3 + u, 1.2, -3 + u, 1, -1.2 + u, -1, -1.2 + u], { l: 0.5 }); g.dot('#1a2a10', -0.8, -4 + u, 0.6); g.dot('#1a2a10', 0.8, -4 + u, 0.6); },
  orb: (g, c = '#5cc3ff') => { const u = g.s() * 0.8; g.glow(c, 0, -3 + u, 7 + g.s(0, 2), 0.75); g.ell(c, 0, -3 + u, 1.8); g.dot('#ffffff', -0.5, -3.6 + u, 0.6); },
  gears: g => { const u = g.s() * 0.8; for (const [x, y, r, d] of [[0, -4, 2.4, 1], [2.8, -6.2, 1.5, -1]]) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + g.t * TAU / 6 * d; g.line('#5a3d1a', 1.4, x, y + u, x + Math.cos(a) * r * 1.4, y + u + Math.sin(a) * r * 1.4); } g.ell(GOLD, x, y + u, r); g.dot('#5a3d1a', x, y + u, r * 0.35); } },
  bomb: g => { g.glow('#ffd04a', 1, -5, 4 + g.s(0, 4), 0.8); g.ell('#8a5a34', 0, -1.6, 2.8); g.line('#ff7a1a', 0.6, -1.6, -2.6, 0, -1, 1.6, -1.4); g.line('#3a2a1c', 0.8, 0.6, -4.2, 1, -5.4); },
  lantern: g => { g.glow('#ffd04a', 0, 3, 8, 0.6); g.line('#3a2a1c', 0.7, 0, 0, 0, 1.4); g.poly('#3a3f4a', [-1.6, 1.4, 1.6, 1.4, 1.8, 5.6, -1.8, 5.6]); g.poly('#ffe27a', [-0.9, 2.2, 0.9, 2.2, 1, 4.8, -1, 4.8], { l: 0, flat: 1 }); },
  bolt: (g, c = '#8fdcff') => { g.glow(c, 0, 0, 5, 0.9); g.bolt(c, 0, 0, 7, -7); g.bolt(c, 0, 0, 9, 1, 0.3); g.bolt(c, 0, 0, 3, -10, 0.6); },
  mist: (g, c = '#e01a2a') => { for (let i = 0; i < 5; i++) g.tent(c, 0, 0, 0.4 + i * 0.45, 9, 1.1, 0.15, { ph: i * 0.2, curl: 1.5 - i * 0.7, amp: 1.8 }); },
  whip: (g, c = '#a5302a') => { g.tent(c, 0, 0, -0.9, 20, 0.7, 0.2, { curl: 3.4, amp: 2, n: 12 }); },
  violin: g => { g.limb('#8a4a24', [[0, 0, 1.4], [2, -1.4, 1.1], [3.4, -2.4, 1.5]]); g.line('#3a2016', 0.7, 4, -3, 8, -6); g.line('#f0e6d0', 0.4, -2 + g.s(0, 2) * 2, -6, 7 + g.s(0, 2) * 2, 1); }
};
const holds = (g, w, x, y, a = 0) => { if (!w) return; const [k, c, o = {}] = Array.isArray(w) ? w : [w]; g.at(x, y, a + (o.a || 0), () => ARMS[k](g, c, o), o.k || 1); };

const HAIR = {
  short: (g, c) => g.poly(c, [-3.8, 1.4, -4.4, -1, -3.8, -3.2, -2, -4.8, 0.2, -5.1, 2.6, -4.4, 4, -2.6, 3.6, 0.2, 2.8, -1.7, 1.9, -0.9, 0.9, -2.3, -0.4, -0.9, -1.2, -2.1, -2.1, -0.6, -2.4, 1.2, -3, 0], { soft: 0 }),
  bob: (g, c) => { g.poly(c, [-3.6, 3, -3.8, -2, -1.8, -4.2, 1.6, -4.2, 3.7, -2, 3.5, 1.4, 2.5, -1.4, 0, -2.2, -1.8, -1, -2.2, 3], { soft: 0 }); },
  mohawk: (g, c) => g.poly(c, [-3, -2, -4.6, -5, -2.2, -5, -1.8, -8, 0, -6, 1.6, -8, 1.8, -5, 3, -4, 2, -2.4, 0, -3], { soft: 0 }),
  spikes: (g, c) => g.poly(c, [-3.2, 0.6, -5.6, -0.6, -3.8, -2.4, -5.4, -5.4, -2.2, -4.6, -1.4, -7.6, 0.6, -5, 2.6, -7, 2.8, -3.8, 4.8, -4, 3.2, -1, 1.2, -2.2, -1.6, -1.4], { soft: 0 }),
  fin: (g, c, o) => { const u = g.s() * 0.5; g.poly(c, [-2.6, 0.4, -6.4, 0.6 + u, -4.2, -2, -6.6, -5 + u, -3, -4.6, -2.2, -9 + u, 0, -6, 2, -9.6 + u, 2.4, -5, 4.6, -5.6, 2.8, -2.4, 0.4, -3], { soft: 0 }); g.line(tone(c, 0.4), 0.4, -1, -4, -1.8, -7); g.line(tone(c, 0.4), 0.4, 1, -4, 1.8, -7.4); },
  bald: () => {}, stripe: (g, c) => { g.poly(c, [-3, -1, -4.4, -3.4, -1.6, -4.4, 1, -5.6, 1.6, -3.4, -0.6, -3, -2.4, 0.4]); g.line('#c0202a', 0.7, 1, -4, 1.4, 0); },
  bun: (g, c) => { g.ell(c, -2, -4.4, 1.8); HAIR.short(g, c); }, crown: (g, c) => { HAIR.short(g, c); g.poly(GOLD, [-2.8, -2.8, -3, -6, -1.4, -4.4, 0, -7, 1.4, -4.4, 3, -6, 2.8, -2.8], { soft: 0, e: 0.3 }); },
  wreath: (g, c) => { HAIR.short(g, c); for (let i = 0; i < 6; i++) g.ell(i % 2 ? '#7aa843' : '#e6d26a', -3 + i * 1.2, -2.6 - Math.sin(i / 5 * 3.1) * 1.2, 0.9, 0.7, 0, { flat: 1, l: 0.5 }); }
};
// long hair that falls behind the body and moves in the wind
function mane(g, c, o) {
  const k = o.hairk;
  if (k === 'long' || k === 'wild' || o.long) for (let i = 0; i < 6; i++) g.tent(i % 2 ? c : tone2(c, -0.16), -2.6 + i * 0.9, -1.4, Math.PI * (k === 'wild' ? 0.95 - i * 0.12 : 0.62 - i * 0.04), k === 'wild' ? 11 : 9, 1.3, 0.2, { ph: i * 0.12, curl: k === 'wild' ? -0.9 : -0.3, amp: 0.9 });
  if (k === 'dread') for (let i = 0; i < 8; i++) g.tent(i % 2 ? c : tone2(c, 0.15), -2.4 + i * 0.6, -2, Math.PI * (1 - i * 0.11), 11 - i * 0.5, 0.8, 0.3, { ph: i * 0.13, curl: -1.3, amp: 1.2 });
  if (k === 'tail') g.tent(c, -2, -3, 2.6, 9, 1.3, 0.2, { amp: 1.2, curl: -0.8 });
}
// a face that looks a little to the right. o: skin, eye
function face3(g, o) {
  const s = o.skin;
  if (o.ears === 'elf') for (const q of [-1, 1]) g.poly(s, [q * 2.6, -1, q * 6, -3, q * 3, 1.4]);
  g.poly(s, [-3, -2.6, 0, -4, 3, -2.6, 3, 0.4, 1.8, 2.8, 0.4, 3.5, -1.2, 2.8, -2.8, 0.6], { soft: 1, d: 0.3 });
  if (o.paint) { g.dots(o.paint, 0.6, -2.4, 1, 2); g.dots(o.paint, -1.9, 1); g.dots(o.paint, 2.6, 1); }
  if (o.beard) g.poly(o.beard, [-2.8, 1.2, -0.8, 2, 0.8, 1.8, 2.4, 2, 3, 1, 2.6, 3.4, 0.8, o.beardl || 5.4, -1.4, 3.8], { soft: 0 }), g.line(tone(o.beard, -0.6), 0.6, 0.1, 2.2, 1.5, 2.1), g.k > 2.1 && [-1.6, -0.4, 0.8, 1.8].forEach((x, i) => g.line(tone(o.beard, i % 2 ? 0.3 : -0.35), 0.4, x, 2.6, 0.6 + (x - 0.6) * 0.5, (o.beardl || 5.4) - 1));
  if (g.late) g.mask = [g.x.m, o]; else features(g, o); // brows and eyes come after the hair
}
// heads. 0,0 is the middle of the head; k draws in front of the body
const HEAD = {
  human: (g, o) => { face3(g, o); const hs = g.k > 2.1 && o.hairk !== 'bald' && o.hair; (HAIR[o.hairk] || (o.hairk === 'dread' || o.hairk === 'wild' || o.hairk === 'long' || o.hairk === 'tail' ? HAIR.short : HAIR.bald))(g, o.hair || '#5a3a22', o); if (hs) for (const [a, b_, c, d, f] of [[-2.6, -1, -1, -3.4, 0.3], [-1.6, -1.6, 0.2, -3.6, -0.4], [0.6, -2.2, 1.6, -3.4, 0.28], [2.8, -1.4, 2, -3, -0.4]]) g.line(tone(o.hair, f), 0.45, a, b_, c, d); },
  hood: (g, o) => { const c = o.hood || o.cape || o.c; g.poly(c, [-4.4, 4, -4.6, -1.4, -1.8, -5.6, 1.4, -6, 4.2, -2.6, 4, 3.6, 0, 5], { soft: 1, d: 1.1 }); if (o.dark) { g.ell('#0c0a14', 0.8, 0.2, 2.6, 3, 0, { flat: 1, l: 0 }); for (const x of [-0.3, 1.9]) g.eye(o.eye || '#8fe3ff', x, 0, 0.5); } else { g.at(0.5, 0.6, 0, () => face3(g, o), 0.82); g.line(tone(c, -0.5), 0.8, -2.2, 2.4, -2.6, -1, 0, -3.6, 2.8, -2.6, 3.4, 1); } },
  mitre: (g, o) => { HEAD.human(g, { ...o, hairk: 'bald' }); const c = o.hat || '#e8dfc4'; g.poly(c, [-3.4, -1.8, -3.8, -6, 0.2, -12.4, 4, -6, 3.4, -1.8, 0, -2.6], { d: 1 }); g.line(GOLD, 0.8, -3.2, -2.6, 0, -3.3, 3.2, -2.6); g.line(GOLD, 0.8, 0.1, -3.4, 0.2, -11); },
  helm: (g, o) => { face3(g, o); const c = o.metal || '#aeb8c4'; if (o.plume) { const u = g.s() * 0.8; g.poly(o.plume, [0, -4.6, -1, -8, -5, -7.4 + u, -7, -3 + u, -6.6, 1 + u, -4.4, -2, -2.8, -4], { soft: 1 }); } g.poly(c, [-3.6, 2.6, -3.8, -2, -1.6, -5, 1.6, -5, 3.8, -2, 3.7, 2, 2.9, 2, 2.7, -1.2, 1.1, -1.4, 0.9, 1, 0.3, 1, 0.1, -1.4, -2.1, -1.2, -2.4, 2.6], { soft: 0 }); if (o.wingh) for (const q of [-1, 1]) g.poly('#f3ead2', [q * 3.4, -2, q * 7, -6, q * 6, -2, q * 4, 0.4]); },
  full: (g, o) => { const c = o.metal || '#4a4f5a'; if (o.plume) { const u = g.s() * 0.8; g.poly(o.plume, [0, -4.6, -1, -8.4, -5, -7.8 + u, -7.4, -3 + u, -6.6, 1 + u, -4.4, -2, -2.8, -4], { soft: 1 }); } g.poly(c, [-3.4, 2.6, -3.7, -2.4, -1.4, -5, 1.6, -5, 3.9, -2.2, 3.4, 2.4, 0.8, 4], { d: 1.1 }); g.line('#0a0a10', 1.1, -1.4, -0.5, 3, -0.5); g.line('#0a0a10', 0.7, 0.9, -0.4, 0.9, 2.8); g.eye(o.eye || '#ff5a3a', -0.3, -0.5, 0.45); g.eye(o.eye || '#ff5a3a', 2, -0.5, 0.45); for (const q of o.spikes ? [-1, 0, 1] : []) g.limb(c, [[q * 2.4, -3.8, 0.9], [q * 5, -7.4 - (q ? 0 : 2), 0.1]], { e: 0.3 }); },
  tricorn: (g, o) => { HEAD.human(g, { ...o, hairk: o.hairk || 'bob' }); const c = o.hat || '#3a2c26'; g.poly(c, [-6, -2, -3.6, -5.4, 0, -6.6, 3.6, -5.4, 6.4, -2, 3, -3, 0, -1.6, -3, -3], { d: 0.7 }); g.line(o.band || GOLD, 0.6, -5.4, -2.3, -2.8, -3.4, 0, -2.1, 3, -3.4, 5.8, -2.3); },
  widehat: (g, o) => { HEAD.human(g, { ...o, hairk: o.hairk || 'bob' }); const c = o.hat || '#3a2c26'; g.ell(c, 0.2, -2.8, 6.2, 1.5); g.poly(c, [-3, -3, -2.4, -7, 2.6, -7, 3.2, -3]); g.line(o.band || '#c9a227', 0.8, -2.8, -3.8, 3, -3.8); },
  goblin: (g, o) => { const s = o.skin; for (const q of [-1, 1]) g.poly(s, [q * 2.6, -1.6, q * 8, -3.6 + g.s(q * 0.2) * 0.5, q * 5.4, 0.6, q * 2.6, 1.4]); g.poly(s, [-3.4, -2.6, 0, -4.4, 3.4, -2.8, 4, 0.6, 2.6, 3.8, -1.6, 3.8, -3.6, 1], { soft: 1 }); g.poly(s, [0.6, -1, 4.6, 0.6, 5.6, 2.4, 3, 2, 0.8, 1], { soft: 0 }); g.line('#2a120c', 1, -1.6, 2.5, 3, 2.8); for (const x of [-1, 0, 1, 2]) g.dot('#fff6d8', x, 2.5, 0.36); g.ell('#ffe14a', -0.9, -0.8, 1, 0.8, 0, { flat: 1, l: 0.4 }); g.dot('#1a1010', -0.6, -0.8, 0.42); g.ell('#ffe14a', 2.2, -1, 0.9, 0.75, 0, { flat: 1, l: 0.4 }); g.dot('#1a1010', 2.5, -1, 0.4); if (o.goggles) { g.line('#3a2a1c', 1, -3.4, -2, 3.4, -2.2); g.ell('#8fd66a', -1, -1.6, 1.5, 1.3); g.ell('#8fd66a', 2.4, -1.7, 1.4, 1.2); } if (o.hair && o.hairk) (HAIR[o.hairk])(g, o.hair, o); if (o.helmc) { g.poly(o.helmc, [-3.6, -1.6, -3.4, -4.2, 0, -5.6, 3.4, -4.2, 3.8, -1.8, 0, -2.6]); for (const q of [-2, 0, 2]) g.limb(STEEL, [[q, -4.6, 0.6], [q * 1.5, -8, 0.1]], { flat: 1 }); } },
  mino: (g, o) => { const s = o.skin, h = o.hornc || '#e8dcc0'; for (const q of [-1, 1]) { g.limb(h, [[q * 2.4, -2.4, 1.2], [q * 6.4, -3, 1], [q * 7, -7.4, 0.1]], { e: 0.3 }); g.poly(s, [q * 2.8, -1.4, q * 6, 0.2, q * 3, 0.8]); } g.poly(o.hair || tone2(s, -0.3), [-3.6, 2, -4, -3, 0, -5, 4, -3, 3.6, 2, 0, 0], { soft: 1 }); g.poly(s, [-2.4, -2.6, 2.6, -2.6, 2.8, 0.6, 3.4, 3.4, 0.6, 5, -1.8, 3.4, -2.2, 0.6], { soft: 1 }); g.ell(tone2(s, 0.2), 0.9, 3.2, 2.2, 1.5); g.dot('#1a1010', 0, 3, 0.45); g.dot('#1a1010', 1.8, 3, 0.45); g.line(GOLD, 0.6, 0.2, 4.2, 0.9, 5.4, 1.7, 4.2); g.eye(o.eye || '#ff8a2a', -0.9, -0.6, 0.5); g.eye(o.eye || '#ff8a2a', 1.9, -0.6, 0.5); if (o.beard) g.poly(o.beard, [-2, 3, 0.6, 5, 3, 3.4, 2, 7.6, 0, 9, -1.4, 6.4]); },
  cat: (g, o) => { const s = o.skin; if (o.mane) for (let i = 0; i < 11; i++) { const a = Math.PI * (0.75 + i * 0.15); g.limb(i % 2 ? o.mane : tone2(o.mane, -0.2), [[Math.cos(a) * 2, Math.sin(a) * 2, 1.4], [Math.cos(a) * 6.4, Math.sin(a) * 6.4 + g.s(i * 0.1) * 0.4, 0.2]], { flat: 1 }); } for (const q of [-1, 1]) { g.poly(s, [q * 1.2, -3.4, q * 3.6, -6.4, q * 3.8, -1.6]); } g.poly(s, [-3.2, -2.4, 0, -4, 3.4, -2.4, 3.4, 0.6, 1.8, 3.4, -0.6, 3.4, -3, 0.8], { soft: 1 }); g.ell(tone2(s, 0.4), 1.2, 1.8, 1.9, 1.3, 0, { l: 0.4 }); g.poly('#5a2a24', [0.5, 0.8, 2.1, 0.8, 1.3, 1.7], { flat: 1, l: 0 }); g.eye(o.eye || '#ffd04a', -0.7, -0.5, 0.55); g.eye(o.eye || '#ffd04a', 2.2, -0.5, 0.55); if (o.circlet) g.line(GOLD, 0.9, -2.8, -2.4, 0.6, -3, 3.2, -2.4); },
  wolf: (g, o) => { const s = o.skin; for (const q of [-1, 1]) g.poly(s, [q * 1, -3, q * 3.4, -7.4, q * 3.8, -1.4]); g.poly(s, [-4.4, 1, -4, -3, 0, -4.6, 3.4, -3, 4, 0, 8, 1.2, 7.8, 2.8, 3.4, 3.6, 0, 5.4, -3.4, 4], { soft: 0, d: 1 }); g.poly('#3a1418', [3, 2.4, 7.4, 2.6, 6.4, 4.2 + g.s() * 0.4, 2.6, 4.2], { flat: 1, l: 0.4 }); for (const x of [4, 5.4, 6.8]) g.line('#fff6e0', 0.5, x, 2.4, x + 0.1, 3.6); g.dot('#120c0c', 8, 1.4, 0.8); g.eye(o.eye || '#ffd04a', 1.6, -0.9, 0.6); },
  ibis: (g, o) => { const c = o.c, m = o.metal || GOLD; g.poly(m, [-3.6, 4, -4, -2, -1, -5.4, 2.4, -4, 3, 0, 2, 3.6]); g.limb(c, [[1, -1.4, 1.8], [6, 0, 1], [9.4, 4.6, 0.6], [9.6, 7, 0.1]]); g.eye(o.eye || '#8fe3ff', 1.4, -1.8, 0.6); g.line(tone(m, -0.4), 0.5, -2.6, -2.4, -2.8, 3); g.line(tone(m, -0.4), 0.5, -1, -3, -1.2, 3.4); },
  cobra: (g, o) => { const c = o.skin, m = o.metal || GOLD; g.poly(m, [-3, 7, -6, 1, -4.6, -5, 0, -8, 4.6, -5, 6, 1, 3, 7], { soft: 1, d: 1.3 }); for (let i = 0; i < 6; i++) g.line(o.stripe || '#1f8f8a', 0.8, -4.6 + Math.abs(i - 2) * 0.3, -3 + i * 1.8, -2, -2.4 + i * 1.8), g.line(o.stripe || '#1f8f8a', 0.8, 4.6 - Math.abs(i - 2) * 0.3, -3 + i * 1.8, 2, -2.4 + i * 1.8); g.poly(c, [-2.4, -4, 0, -6, 2.6, -4.4, 5, -1.6, 4.4, 0.6, 0.6, 1.4, -2, 0], { soft: 1 }); g.poly(tone2(c, 0.3), [-1.6, 1, 1.6, 1, 1.4, 8, -1.4, 8]); for (let i = 0; i < 4; i++) g.line(tone(c, -0.4), 0.45, -1.4, 2.4 + i * 1.5, 1.4, 2.4 + i * 1.5); g.eye(o.eye || '#7dff8a', 1.8, -2.8, 0.6); if (g.t < 0.25) g.line('#e0243a', 0.5, 4.8, -0.4, 7.4, -0.2, 8.6, -1); },
  croc: (g, o) => { const c = o.skin, m = o.metal || GOLD; g.poly(m, [-3.8, 6, -4, -3, -1, -6, 2, -4, 2, 6]); g.line(tone(m, -0.4), 0.5, -2.4, -3, -2.6, 5); const j = 0.8 + g.s() * 0.7; g.poly(tone2(c, -0.15), [0, 1, 9.6, 1 + j, 10, 2.4 + j, 0, 3.6]); g.poly(c, [-2, 0.4, -1.8, -3.6, 1.4, -4.6, 3.4, -2.6, 9.4, -1.6, 10.8, 0, 9.8, 1, 0, 1.6], { d: 0.8 }); for (let i = 0; i < 6; i++) g.line('#fff6e0', 0.5, 3.4 + i * 1.1, 0.9, 3.6 + i * 1.1, 2); g.eye(o.eye || '#7dff8a', 1.4, -2.8, 0.6); },
  jackal: (g, o) => { const c = o.skin, m = o.metal || GOLD; g.poly(m, [-3.6, 5, -4, -2, 0, -4.4, 3, -2, 2.6, 5]); for (const q of [-1.4, 1.6]) g.poly(c, [q - 1.2, -3, q, -9.4, q + 1.4, -3]); g.poly(c, [-2, -2.8, 2.4, -3.2, 3.4, -0.8, 7.4, 0.8, 7, 2.4, 2, 2.4, -1.6, 1.4]); g.eye(o.eye || '#7dff8a', 1.6, -1.2, 0.55); },
  godcat: (g, o) => { const c = o.skin, m = o.metal || GOLD; for (const q of [-1, 1]) g.poly(c, [q * 1, -4, q * 3.4, -10, q * 3.8, -2.4]); g.poly(m, [-4, 5.6, -4, -2.6, 0, -5.4, 4, -2.6, 4, 5.6, 2.4, 1, -2.4, 1]); g.poly(c, [-2.4, -2.6, 2.6, -2.6, 2.6, 0.8, 0.6, 3.2, -1.6, 1.6], { soft: 1 }); g.eye(o.eye || '#b58fff', -0.7, -0.6, 0.6); g.eye(o.eye || '#b58fff', 1.9, -0.6, 0.6); g.line(m, 0.7, 0.6, -5, 0.6, -2.6); },
  bird: (g, o) => { const c = o.skin; for (let i = 0; i < 4; i++) g.limb(i % 2 ? c : tone2(c, -0.2), [[-1.4, -2.6 + i, 1], [-6 - g.s(i * 0.1) * 0.4, -5 + i * 2, 0.1]], { flat: 1 }); g.poly(c, [-3, 2.8, -3.2, -2, 0, -4.2, 2.8, -2.6, 3, 1, 1, 3.6], { soft: 1 }); g.poly('#e8a83a', [2, -1.6, 6.4, 0.2, 5.6, 2.4, 2.2, 1.4]); g.eye(o.eye || '#1a1010', 1.3, -1, 0.55); },
  fish: (g, o) => { const c = o.finc || o.hair || '#c43a4a'; for (const q of [-1, 1]) { const u = g.s(q * 0.2) * 0.5; g.poly(c, [q * 2.4, -2, q * 7, -4 + u, q * 5.6, -0.6 + u, q * 6.8, 1.8 + u, q * 2.6, 1.6]); } if (o.crest !== 0) HAIR.fin(g, c, o); face3(g, o); g.line(tone(o.skin, -0.35), 0.4, -2.2, 1.6, -1.2, 2.2); },
  skull: (g, o) => { const c = o.skin || '#e6dcc4'; g.poly(c, [-3.2, -1, -2.4, -4.2, 0.6, -4.8, 3.4, -3, 3.4, 0.4, 2.4, 1.6, 2.2, 3.8, -0.6, 3.8, -1, 1.8, -2.8, 1.2], { soft: 0 }); for (const x of [-0.7, 2]) { g.ell('#120a14', x, -0.7, 1.05, 1.1, 0, { flat: 1, l: 0 }); g.dot(o.eye || '#ff4a3a', x + 0.1, -0.7, 0.5); } g.line('#120a14', 0.6, 0.8, 0.9, 1, 1.6); for (const x of [-0.1, 0.8, 1.7]) g.line('#4a3f38', 0.4, x, 2.4, x, 3.8); },
  rot: (g, o) => { const s = o.skin; g.poly(s, [-3, -2.6, 0, -4, 3, -2.6, 3, 0.8, 1.8, 3, -0.8, 3.6, -2.6, 1], { soft: 1 }); g.ell('#1a1216', -0.7, -0.4, 1, 0.9, 0, { flat: 1, l: 0 }); g.dot(o.eye || '#e8ff9a', -0.6, -0.4, 0.5); g.ell('#1a1216', 2, -0.5, 0.8, 0.8, 0, { flat: 1, l: 0 }); g.dot(o.eye || '#e8ff9a', 2.1, -0.5, 0.4); g.poly('#2a1014', [-0.6, 1.8, 2.2, 1.6, 1.8, 2.8, -0.2, 3], { flat: 1, l: 0 }); g.line('#efe6cf', 0.4, 0, 1.9, 1.9, 1.8); if (o.stitch) { g.line('#2a1a1a', 0.45, -2.4, -2.4, 1, -3); for (const x of [-1.8, -0.8, 0.2]) g.line('#2a1a1a', 0.4, x, -3.4, x + 0.2, -2); } if (o.hairk) (HAIR[o.hairk] || HAIR.short)(g, o.hair); },
  // New Phyrexia: a smooth plate without eyes and a wide crown of bone
  porcelain: (g, o) => { const c = o.plate || '#f3ebe2'; if (o.crown) for (const q of [-1, 1]) g.limb(c, [[q * 1, -2.4, 1.7], [q * 6, -6.4, 1.8], [q * 11, -6.6, 1.2], [q * 14, -3.4, 0.1]], { d: 0.6 }); g.poly(c, [-2.8, -3, 0, -5.4, 2.8, -3, 2.6, 0.6, 1.2, 2, -1, 2, -2.6, 0.6], { soft: 0 }); g.poly(o.gum || '#8f1f24', [-1.5, 1.8, 1.7, 1.8, 1, 4, -0.8, 4], { l: 0.5 }); for (const x of [-0.7, 0.1, 0.9]) g.line('#fff8ee', 0.45, x, 2, x, 3.2); g.line(tone(c, -0.4), 0.4, 0.2, -4.6, 0, -1.6); if (o.eye) { g.eye(o.eye, -1, -0.8, 0.4); g.eye(o.eye, 1.4, -0.8, 0.4); } },
  beak: (g, o) => { const c = o.plate || '#cfdce6'; g.poly(tone2(o.c, -0.2), [-4, 3, -4.6, -2, -1, -5.6, 3, -4, 3, 2, 0, 4], { soft: 1 }); g.poly(c, [-3.2, -4, 0.6, -6, 4, -3.6, 9, 0.6, 12, 6.4, 7, 3.4, 3.4, 2, 1.4, 0.4], { d: 0.7 }); g.poly(c, [1.4, 1.6, 6.4, 4, 8.4, 8, 4.4, 5.6, 1.2, 3.6], { d: 0.4 }); g.eye(o.eye || '#5ce0ff', 2, -2.4, 0.6); },
  demon: (g, o) => { const h = o.hornc || '#d9cbb0'; for (const q of [-1, 1]) g.limb(h, o.ram ? [[q * 2, -2.6, 1.5], [q * 6, -4.4, 1.5], [q * 7, 0.6, 1.1], [q * 4.4, 2.4, 0.1]] : [[q * 1.8, -2.6, 1.3], [q * 4.4, -5.6, 1.1], [q * 3.6, -10.4, 0.1]], { e: 0.4 }); face3(g, { ...o, eye: o.eye || '#ffb02a', fang: 1 }); if (o.hair) HAIR.short(g, o.hair); for (const q of o.chin ? [-1, 1] : []) g.limb(h, [[0.4 + q * 1.4, 2.6, 0.6], [0.4 + q * 1.8, 5.4, 0.1]], { flat: 1 }); if (o.fireh) g.flame(0.4, -3.4, 0.9, '#ff3a1a'); },
  bug: (g, o) => { const c = o.skin; for (const q of [-1, 1]) g.tent(c, q * 1.4, -3, -Math.PI / 2 + q * 0.6, 7, 0.5, 0.15, { curl: q * 1.6, ph: q * 0.2 }); g.poly(c, [-3.2, -2.4, 0, -4.4, 3.2, -2.4, 3, 1.4, 0.4, 4, -2.4, 1.6], { soft: 1 }); g.ell(o.eye || '#ff4a3a', -1.6, -0.8, 1.2, 1.5, 0.3, { flat: 1, l: 0.5 }); g.ell(o.eye || '#ff4a3a', 2.2, -0.8, 1.1, 1.4, -0.3, { flat: 1, l: 0.5 }); for (const q of [-1, 1]) g.limb(tone2(c, -0.3), [[0.4 + q * 1.2, 3, 0.6], [0.4 + q * 1.8, 5.4 + g.s(0, 2) * 0.3, 0.4], [0.4 + q * 0.2, 6.6, 0.1]], { flat: 1 }); },
  eyeball: (g, o) => { g.poly(o.c, [-3.6, 3, -3.8, -2, 0, -4.8, 3.8, -2, 3.6, 3], { soft: 1 }); g.ell('#d8d2bc', 0.6, -0.6, 3, 2.9); g.ell('#3a8fb5', 0.9 + g.s() * 0.6, -0.6, 1.7, 1.8, 0, { l: 0.4 }); g.dot('#0a0a10', 1 + g.s() * 0.7, -0.6, 0.8); g.dot('#ffffff', 0.2 + g.s() * 0.6, -1.4, 0.4); },
  tree: (g, o) => { const c = o.skin; for (const [x, a, l] of [[-2, -2.2, 7], [2, -0.9, 7], [0, -1.6, 8]]) { const q = g.tent(c, x, -2.6, a, l, 1, 0.3, { amp: 0.4, n: 4 }); g.ell(o.leaf || '#5a8f3a', q[0], q[1], 2.4, 2); } g.poly(c, [-3, 2.6, -3.2, -2.6, 0, -4, 3.2, -2.6, 3, 2.6, 0, 4.4], { soft: 1 }); g.eye(o.eye || '#ffe27a', -1, -0.6, 0.6); g.eye(o.eye || '#ffe27a', 1.8, -0.6, 0.6); g.line('#2a1a10', 0.7, -0.6, 2, 1.8, 2); },
  neuro: (g, o) => { face3(g, o); const c = o.metal || '#2f7f8f'; g.poly(c, [-3.8, 1.8, -4.2, -2.4, -1, -5.6, 2.4, -5, 3.8, -2, 3.4, -1, 0, -1.4, -2.2, 0], { d: 0.8 }); for (const [x, y, r] of [[-2, -2.4, 1.2], [0.8, -3.6, 1.2], [2.6, -1.6, 0.9], [-0.4, -1.4, 0.9]]) g.ell('#4ff0d0', x, y, r, r * 0.9, 0, { l: 0.5, e: 0.3 }); for (let i = 0; i < 3; i++) g.tent(c, -3.4, 0 + i, 2.6, 6, 0.6, 0.3, { ph: i * 0.2, curl: -0.8 }); },
  mask: (g, o) => { const c = o.plate || GOLD; g.poly(c, [-3.2, -3.6, 0, -5, 3.4, -3.6, 3.2, 1, 0.4, 4.2, -2.6, 1.4], { soft: 0 }); g.eye(o.eye || '#8fe3ff', -0.7, -0.7, 0.6); g.eye(o.eye || '#8fe3ff', 2, -0.7, 0.6); g.line(tone(c, -0.45), 0.5, 0.7, -3.6, 0.7, 2.6); },
  glow: (g, o) => { g.glow('#ffffff', 0, 0, 9 + g.s(0, 2), 0.8); for (let i = 0; i < 7; i++) g.flame(-3.2 + i * 1.05, -2.6 - Math.sin(i / 6 * 3.1) * 1.4, 0.75 + (i % 2) * 0.3, '#ff9ae0', '#fff3b8'); g.ell(o.skin, 0, -0.4, 3.5, 4, 0, { d: 0.3 }); features(g, { ...o, skin: '#d86ab0', eye: '#ffb02a' }); },
};

/* A person. c body, c2 trim, legs, boots, sleeve, glove, skin, hair/hairk, head, cape, robe, skirt, chest, pad/padk, bulk, s size, R/L weapons, Ra/La arm pose, wings, fly, horns, tail, halo, aura, ghost */
// how far a weapon reaches when it is swung; everything else casts
const BLADE = { sword: 11, great: 15, rapier: 12, scimitar: 11, khopesh: 11, dagger: 6, axe: 10, spear: 14, avacyn: 17, trident: 14, bident: 15, fork: 12, hammer: 11, firehammer: 12, mace: 10, coal: 10, flail: 8, hook: 10, was: 13, crook: 12, bough: 12, whip: 12, chain: 10 }, WOODEN = /bough|crook|was|fork/;
const POSE = { down: [2.4, 5, 2.4, 9.6], fore: [3.4, 3.6, 6, 6], up: [4.6, -1.4, 6, -6.4], out: [4.6, 1, 9, -0.6], cast: [4, 2.4, 7.6, -1.6], hip: [4.4, 3.4, 2, 7], cross: [2.6, 4.6, -2.4, 4.6], raise: [3.4, -3.4, 3.6, -9] };
// a blow in ten pictures: gather, wind up, hold, leap into a deep lunge, cut, follow through, home again
// hip forward, hip down, lean, front foot forward, front foot up, back foot
const LUNGE = [[-0.4, 0.8, 0.02, 0, 0, 0], [-1.4, 1.1, -0.14, -0.4, 0, -0.6], [-1.9, 1, -0.22, 0.4, 1.3, -1], [1.4, 1.2, 0.02, 3.6, 1.5, -1.6], [4, 2.7, 0.24, 6, 0, -2.2], [4.5, 3, 0.32, 6, 0, -2.4], [4.3, 2.8, 0.3, 6, 0, -2.4], [3.2, 2, 0.18, 5, 0, -1.6], [1.4, 1.1, 0.06, 2.4, 0.9, -0.6], [0.2, 0.7, 0.02, 0.4, 0, 0]];
// the hand that strikes: angle, reach, angle of the weapon, cut
const SWING = [[0.5, 5, 0.5], [-0.6, 5.4, 0], [-1.12, 6.6, -1], [-0.98, 7.4, -0.55, 1], [-0.2, 7.6, 1.2, 1], [0.4, 7.6, 1.9, 2], [0.62, 7.2, 2.15, 3], [0.6, 6.6, 1.8], [0.55, 6, 1.1], [0.5, 5.2, 0.6]];
// where a leg bends that reaches from the hip to the foot
const knee = (ax, ay, bx, by, l, q) => { const d = Math.min(Math.hypot(bx - ax, by - ay), 2 * l - 0.02), h = Math.sqrt(l * l - d * d / 4), D = Math.hypot(bx - ax, by - ay) || 1; return [(ax + bx) / 2 + (by - ay) / D * h * q, (ay + by) / 2 - (bx - ax) / D * h * q]; };
function person(g, o) {
  o = soul(g, { skin: '#eab98e', head: 'human', bulk: 1, ...o });
  const s = o.s || 1, B = o.bulk, w = g.w, back = g.back, b = g.s() * 0.45, st = w ? g.s() : 0, fly = o.fly || o.ghost, dy = fly ? -3.4 + g.s(0.1) * 1.2 : 0;
  g.gait = 1;
  const low = s > 1.3 ? (B >= 1.3 ? -0.6 : 1) : 2.2, leg = s > 1.3 ? (B >= 1.3 ? 1.06 : 0.9) : 0.78;
  const lg = o.legs || tone2(o.c, -0.35), bt = o.boots ? tone2(o.boots, 0.16) : '#6b4a30', slv = o.sleeve || o.c, sw = 3.5 * B, sh = -16 + b, x = g.x, act = g.act;
  // the pose of the whole body: hip forward (hx0), hip down (D), lean (A); feet stay where they stand
  const F = act >= 0 && !o.sit && !o.half ? Math.min(9, Math.round(act * 9)) : -1, big = s > 1.3 ? 0.8 : 1, Z = F >= 0 ? LUNGE[F] : 0, soft = o.robe || o.snake || o.ghost ? 0.62 : 1, legs = !o.half && !o.sit && !fly && !o.snake && !o.robe && !o.ghost;
  const X0 = Z ? Z[0] * big * soft : 0, D = Z ? Z[1] * big * (legs ? 1 : 0.35) : w && !fly ? 0.45 - g.s(0.35, 2) * 0.55 : legs ? 0.55 + g.s(0.05) * 0.28 : 0, A = Z ? Z[2] * soft : w ? 0.09 : legs ? 0.03 : 0;
  const body = () => { x.translate(X0, low + D); if (A) { x.translate(0, -9); x.rotate(A); x.translate(0, 9); } };
  if (o.grit) g.grit = 1;
  x.save(); x.scale(s, s); x.translate(o.shake ? (Math.floor((g.qk || 0) * 12) % 2 ? 0.7 : -0.7) : 0, dy + (o.dy || 0));
  if (o.lean) { x.translate(0, -9); x.rotate(o.lean); x.translate(0, 9); }
  if (o.ghost) x.globalAlpha = 1;
  if (o.halo) { g.glow(o.halo, 0, -21, 12, 0.55 + g.s(0, 1) * 0.1); if (o.ring) { g.ring(o.halo, 0.9, 0.4, -21.4, 6.6); } }
  const W = o.wings, wing = () => { if (!W) return; const op = W.open ?? (0.62 + g.s(0, W.fast || 1) * (W.flap ?? 0.26)); for (const q of [-1, 1]) for (let i = 0; i < (W.pairs || 1); i++) W.k === 'bat' ? g.bat(q * 1.6, sh + 0.6 + i * 3, q, W.c, { ...W, open: op }) : W.k === 'gauze' ? g.gauze(q * 1.4, sh + 0.6 + i * 2, q, W.c, { ...W, flap: g.s(0.2 * i, 4) * 0.32 + 0.1 }) : g.feathers(q * 1.6, sh + 0.6 + i * 4, q, i ? tone2(W.c, -0.12) : W.c, { ...W, open: op - i * 0.38 }); };
  const fine = g.k * s > 1.9, giant = s > 1.3 && B >= 1.3, far = c => tone2(tone2x(c), -0.24);
  // a cape that blows to the left; those who come with bad intentions wear it long and torn
  const cape = front => {
    if (!o.cape) return;
    const L = o.capel ?? -2.4, torn = !['calm', 'happy', 'wide'].includes(o.mood) && !W, n = torn ? 5 : 4, len = back ? 0 : W ? 2 : torn ? 10 : 5.5, q = [-sw - 0.8, sh - 1.4, sw * 0.7, sh - 1.4, sw + 0.4, sh + 6], X0 = sw + 0.8, Y0 = L - 1.2, X1 = -sw - len, Y1 = L - (torn ? 4.2 : 1.6), wv = i => g.s(0.35 - i * 0.09) * (0.35 + i * 0.28) * (w ? 1.7 : 1) - (w ? i * 0.7 : 0) + (F > 2 && F < 7 ? -i * 1.1 : F === 1 || F === 2 ? i * 0.5 : 0);
    for (let i = 0; i <= n; i++) { const f = i / n, x = X0 + (X1 - X0) * f + wv(i), y = Y0 + (Y1 - Y0) * f * f + wv(i + 2) * 0.4; q.push(x + 0.5, y + (torn ? 1.7 : 0.7)); if (i < n) q.push(x - (X0 - X1) / n * 0.45, y - (torn ? 2.4 + (i % 2) * 1.2 : 0.2)); }
    q.push(-sw - len * 0.86 + wv(3), sh + 8.6, -sw - len * 0.5 + wv(2) * 0.6, sh + 5, -sw - len * 0.2, sh + 1.6);
    g.poly(o.cape, q, { d: 1.4 });
    for (let i = 1; i < n; i++) { const f = i / n; g.line(tone(o.cape, i % 2 ? -0.42 : 0.16), 0.55, sw * 0.3 - (sw * 1.3) * f, sh + 2.6 + f, X0 + (X1 - X0) * f * 0.7 + wv(i) * 0.5, sh + 9, X0 + (X1 - X0) * f + wv(i), Y0 + (Y1 - Y0) * f * f - 1.6); }
    if (fine) g.line(tone(o.cape, 0.3), 0.5, -sw - 0.4, sh + 0.4, -sw - len * 0.4, sh + 5.4, -sw - len * 0.75 + wv(3), sh + 10);
  };
  x.save(); body();
  if (!back) { wing(); cape(); }
  if (o.behind) o.behind(g, b);
  if (o.tail) g.tent(o.tail, -1.6, -8, 2.5, 13, 1.1, 0.25, { curl: 1.8, amp: 1.2 });
  if (!back) g.at(0.4, -20.8 + b * 1.2, 0, () => mane(g, o.hair || '#5a3a22', o));
  const main = Array.isArray(o.R) ? o.R[0] : o.R, grip = !o.L && !o.claws && !o.wide && BLADE[main] && !['whip', 'chain', 'dagger', 'flail', 'rapier'].includes(main);
  const arm = (q, k, pose, wp, c, wa, dim) => {
    const sk = dim ? far(o.skin) : o.skin, br = o.bracer && (dim ? far(o.bracer) : o.bracer), gl = o.glove && (dim ? far(o.glove) : o.glove);
    const P = typeof pose === 'string' ? POSE[pose] : pose || POSE.down, u = g.s(q * 0.15 + 0.1) * 0.5, sx = q * sw, k2 = w ? -q * st * 2.6 : 0, ax = P[2] * q + k2, ay = P[3] * (B > 1.3 ? 1.12 : 1) + u + b * 0.5 - (w ? Math.max(0, k2) * 0.45 : 0), r = 1.35 * Math.sqrt(B) * (o.thin || 1);
    let hx = sx + ax * (B > 1.3 ? 1.2 : 1), hy = sh + 1 + ay, ex = sx + P[0] * q * Math.sqrt(B) + k2 * 0.5, ey = sh + 1 + P[1] + u * 0.6, turn = 0;
    if (F >= 0 && (k || (grip && F > 0 && F < 9))) {
      // the far hand holds on to the same weapon when it is free
      const kind = Array.isArray(wp) ? wp[0] : wp, blade = BLADE[kind], [a, len, ang, cut] = SWING[F], sq = Math.sqrt(B), X = sw + Math.cos(a) * len * sq, Y = sh + 1.4 + Math.sin(a) * len;
      if (!k) { hx = X - Math.sin(ang - 0.2) * 2; hy = Y + Math.cos(ang - 0.2) * 2; ex = (sx + hx) / 2 + 0.6; ey = (sh + 1 + hy) / 2 + 1.6; } else {
      g.used = 1; hx = X; hy = Y; ex = sx + (hx - sx) * 0.5 + 0.8; ey = sh + 1.4 + (hy - sh - 1.4) * 0.5 + 0.8;
      const col = blade ? (Array.isArray(wp) && typeof wp[1] === 'string' && wp[1].length === 7 ? wp[1] : WOODEN.test(kind) ? '#c9a878' : '#a99cf0') : (Array.isArray(wp) && typeof wp[1] === 'string' ? wp[1] : o.eye || '#ffe9a8').slice(0, 7);
      if (blade) { turn = ang - (P[3] < -2 ? 0.1 : 0.22); if (cut) g.smear(col, sx + 1, sh + 1.4, 7 + blade * 0.35, 7.4 + blade, cut === 1 ? (F === 3 ? -2.5 : -1.9) : cut === 2 ? -1.2 : -0.2, cut === 1 ? (F === 3 ? -1.7 : -0.3) : cut === 2 ? 0.4 : 0.62); }
      else if (cut && F > 3) { g.glow(col, hx + 3, hy, 7 + cut, 0.9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, d = 2 + cut * 2; g.dots(i % 2 ? col : '#ffffff', hx + 3 + Math.cos(a) * d, hy + Math.sin(a) * d); } if (cut === 1) g.ell(col, hx + 2.6, hy, 1.8); }
    } } else if (F >= 0 && !k) { const e = [0, 0.4, 1, 0.4, -0.8, -1, -1, -0.7, -0.3, 0][F]; hx += e < 0 ? e * 2.6 : e * 3; hy -= Math.abs(e) * 2.6; ex += e * 0.8; ey -= Math.abs(e) * 1.2; } // the free arm keeps the balance
    const hand = () => o.claws ? g.claw(gl || sk, hx, hy, P[3] < 0 ? -Math.PI / 2 + q * 0.4 : Math.PI / 2 - q * 0.5, 1.5 * Math.sqrt(B), 3, o.nail) : (g.ell(gl || sk, hx, hy, 1.5 * Math.sqrt(B), 1.4 * Math.sqrt(B)), fine && [-0.5, 0.25, 0.95].forEach(i => g.line(tone(gl || sk, -0.45), 0.4, hx + i * Math.sqrt(B), hy + 0.1, hx + i * Math.sqrt(B), hy + 1.1 * Math.sqrt(B))));
    if (o.wide) g.poly(c, [sx - q * 1.4, sh - 0.4, ex, ey - 1.6, hx, hy - 1.8, hx - q * 0.4 + g.s(0.3) * 0.4, hy + o.wide, ex - q * 1.6, ey + 2.6, sx - q * 1, sh + 5], { d: 1 });
    else { g.limb(c, [[sx, sh + 0.8, r * 1.15], [ex, ey, r]], { d: 0.7 }); g.limb(o.bare && !br ? sk : br || c, [[ex, ey, r * 0.98], [hx, hy, r * (giant ? 0.95 : 0.75)]], { d: 0.6 });
      const m = o.bare ? sk : c, A = Math.atan2(hy - ey, hx - ex);
      if (fine && (giant || o.bare)) { g.ell(m, sx + (ex - sx) * 0.12, sh + 1.2, r * 1.45, r * 1.35, 0, { d: 0.6 }); g.ell(m, sx + (ex - sx) * 0.62, sh + 0.8 + (ey - sh - 0.8) * 0.62, r * 1.22, r * 1.05, Math.atan2(ey - sh, ex - sx), { d: 0.6 }); if (!br) g.ell(m, ex + (hx - ex) * 0.36, ey + (hy - ey) * 0.36, r * 1.35, r * 1.02, A, { d: 0.6 }); }
      if (fine && (br || !o.bare)) { const cf = o.padk === 'fur' && o.pad ? o.pad : tone2(tone2x(br || c), 0.24), f = dim ? far(cf) : cf; for (const t of br ? [0.2, 0.8] : [0.78]) { const x = ex + (hx - ex) * t, y = ey + (hy - ey) * t, n = r * 1.15; g.limb(f, [[x - Math.sin(A) * n, y + Math.cos(A) * n, r * 0.42], [x + Math.sin(A) * n, y - Math.cos(A) * n, r * 0.42]], { d: 0.3 }); } } }
    if (wp && !(o.openhand)) { holds(g, wp, hx, hy, (wa ?? (P[3] < -2 ? 0.1 : 0.22)) * q + g.s(0.2) * 0.04 + turn); }
    hand();
  };
  const bh = o.R2 !== undefined;
  if (!back) arm(-1, 0, o.La, o.L, far(slv), o.Lw, 1);
  x.restore(); x.save(); if (!o.half && !o.sit) x.scale(1, leg);
  // legs, robe or nothing
  if (o.half) { if (o.half === 2) g.poly(o.legs || o.c, [-3, -11, 3, -11, 4.6, -6, -4.6, -6], { soft: 1 }); }
  else if (o.sit) g.limb(lg, [[0.4, -9, 1.6], [4, -7, 1.5], [4.4, -2, 1]], { d: 0.6 });
  else if (o.ghost) { for (let i = 0; i < 6; i++) g.tent(i % 2 ? o.robe || o.c : tone2(o.robe || o.c, -0.14), -2.8 + i * 1.1, -10, 1.95 - i * 0.16, 11 - Math.abs(2.5 - i), 1.9, 0.15, { ph: i * 0.17, curl: 0.5, amp: 1.2 }); }
  else if (o.snake) { g.tent(o.snake, 0, -10, 1.3, 26, 3.4 * B, 0.4, { curl: 5.2, amp: 0.35, n: 14 }); g.limb(o.snake, [[0, -12, 3], [0.6, -6, 3.3], [-0.6, -3, 3]], { d: 1.1 }); }
  else if (o.robe) { const u = g.s(0.15) * 0.6 + st * 1.4 - X0 * 0.4, folds = () => { if (fine) for (const [i, f] of [[-0.85, 0.2], [-0.35, -0.42], [0.62, 0.18], [0.8, -0.45]]) g.line(tone(o.robe, f), 0.5, sw * 0.72 * i, -9.6, (sw + 1) * i + u * 0.6, -4.6, (sw + 1.6) * i + u, -0.8); }; g.poly(o.robe, [X0 - sw * 0.8, -11 + b * 0.4 + D, X0 + sw * 0.8, -11 + b * 0.4 + D, sw + 1, -5, sw + 1.8 + u, 0, 0, 0.6, -sw - 1.8 + u, 0, -sw - 1, -5], { d: 1.4 }); g.line(tone(o.robe, -0.4), 0.55, -1.6, -8, -2.6 + u, -0.4); g.line(tone(o.robe, -0.4), 0.55, 1.8, -8, 2.8 + u, -0.4); folds(); if (o.trim) { g.line(o.trim, 0.9, -sw - 1.4 + u, -0.6, 0, 0, sw + 1.4 + u, -0.6); g.poly(o.trim, [-1, -11, 1, -11, 1.4 + u * 0.7, -0.4, -1.4 + u * 0.7, -0.4], { l: 0.5, d: 0.5 }); } }
  else for (const q of [-1, 1]) { const lgq = q < 0 ? far(lg) : lg, btq = q < 0 ? far(bt) : bt; const lk = leg, p = g.t + (q > 0 ? 0 : 0.5), sp = 3.5 * (B > 1.2 ? 1.15 : 1), a = 0;
    // walking: a foot stays on the ground for half the way and slides back, then swings to the front in an arc
    const c = Math.cos(p * TAU), sn = Math.sin(p * TAU), lift = w ? Math.max(0, -sn) * 2.5 : Z && q > 0 ? Z[4] * 1.4 : 0, hx = X0 + q * (w ? 1.5 : 2.1) * B, hY = -9.4 + D / lk, fx = q * 2.1 * B * (w ? 0.62 : 1) + (w ? c * sp : q * 1.5 * o.wides + (Z ? (q > 0 ? Z[3] : Z[5]) * big : 0)), toe = w ? (sn < 0 ? 0.35 + c * -0.35 : c > 0.6 ? -0.25 : c < -0.6 ? 0.4 : 0) : Z && q < 0 && F > 2 && F < 8 ? 0.4 : 0;
    const [nx, ny] = knee(hx, hY, fx, -1.2 - lift, 5.05, w || Z ? 1 : q), kx = nx, r = 1.42 * Math.sqrt(B) * (o.thin || 1); if (fly && !o.stand) { g.limb(lgq, [[hx * 0.8, -9.6, r], [hx * 0.7 - 0.6, -5, r * 0.8], [hx * 0.6 - 1.4 + g.s(q * 0.1) * 0.5, -0.6, r * 0.55]]); g.limb(btq, [[hx * 0.6 - 1.2 + g.s(q * 0.1) * 0.4, -2.4, r * 0.72], [hx * 0.6 - 1.6 + g.s(q * 0.1) * 0.5, 0.8, 0.3]]); } else if (o.hoof) { g.limb(lgq, [[hx, hY, r * 1.15], [kx + 0.6, ny, r], [kx * 0.5 + fx * 0.5 - 1, -3 - lift, r * 0.7], [fx, -0.8 - lift, r * 0.7]]); g.poly('#241a18', [fx - 1.3, -1.6 - lift, fx + 1.2, -1.6 - lift, fx + 1.7, 0.2 - lift, fx - 1.4, 0.2 - lift]); } else { g.limb(lgq, [[hx, hY, r * 1.1], [kx, ny, r * 0.92], [fx, -1.2 - lift, r * 0.66]], { d: 0.7 }); g.limb(btq, [[kx * 0.45 + fx * 0.55, ny * 0.45 + (-1.2 - lift) * 0.55, r * (B > 1.2 ? 0.86 : 1.02)], [fx, -1.2 - lift, r * 0.84]], { d: 0.6 }); x.save(); x.translate(fx, -0.6 - lift); x.rotate(toe); g.poly(btq, [-r * 0.95, -1.1, r * 0.8, -1.3, r * (B > 1.2 ? 1.5 : 1.9), -0.2, r * (B > 1.2 ? 1.5 : 1.9), 1.1, -r * 0.95, 1.1], { l: 0 }); x.restore(); if (fine) { g.ell(lgq, hx * 0.55 + kx * 0.45, hY * 0.55 + ny * 0.45, r * 1.18, r * 1.35, Math.atan2(ny - hY, kx - hx) - Math.PI / 2, { d: 0.6 }); if (giant) g.ell(tone2(tone2x(lgq), 0.1), kx + 0.3, ny, r * 0.8, r * 0.72, 0, { d: 0.5 }); const cf = q < 0 ? far(o.padk === 'fur' && o.pad ? o.pad : tone2(tone2x(bt), 0.26)) : o.padk === 'fur' && o.pad ? o.pad : tone2(tone2x(bt), 0.26); g.limb(cf, [[kx * 0.55 + fx * 0.45 - r * 0.95, ny * 0.55 + (-1.2 - lift) * 0.45, 0.62], [kx * 0.55 + fx * 0.45 + r, ny * 0.55 + (-1.2 - lift) * 0.45, 0.62]], { d: 0.3 }); } } }
  x.restore(); x.save(); body();
  // torso
  const tc = o.chest === 'bare' || o.chest === 'ribs' ? o.skin : o.c, wst = 2.5 * B * (o.waist || 1);
  g.poly(tc, [-sw - 0.5, sh - 0.6, 0, sh - 1.6, sw + 0.5, sh - 0.6, sw + 0.1, sh + 3.4, wst, -10, wst * 0.95, -8.6, -wst * 0.95, -8.6, -wst, -10, -sw - 0.1, sh + 3.4], { d: 1.2 });
  if (!back) {
    if (o.chest === 'bare' && fine) { const S = tone2x(o.skin); for (const q of [-1, 1]) { g.ell(S, 0.3 + q * sw * 0.46, sh + 2.1, sw * 0.5, 1.75, q * 0.14, { d: 0.6 }); g.dots(tone2(S, -0.5), 0.3 + q * sw * 0.5, sh + 2.7); for (let i = 0; i < 3; i++) g.ell(S, 0.3 + q * 0.95 * Math.sqrt(B), sh + 4.4 + i * 1.05, 0.92 * Math.sqrt(B), 0.56, 0, { d: 0.5 }); } }
    else if (o.chest === 'bare') { g.line(tone(o.skin, -0.35), 0.5, 0.3, sh + 1, 0.3, -10); for (const q of [-1, 1]) g.line(tone(o.skin, -0.35), 0.5, 0.3 + q * 0.4, sh + 3.4, 0.3 + q * sw * 0.8, sh + 2.6); g.line(tone(o.skin, -0.3), 0.4, -1, sh + 5, 1.6, sh + 5); }
    if (o.chest === 'ribs') for (let i = 0; i < 4; i++) for (const q of [-1, 1]) g.line(o.rib || tone(o.skin, 0.45), 0.7, 0.4, sh + 1.6 + i * 1.4, q * sw * 0.85, sh + 1 + i * 1.4);
    if (o.chest === 'plate') { const p = o.plate || STEEL; g.poly(p, [-sw, sh - 0.4, 0, sh + 0.4, sw, sh - 0.4, sw * 0.95, sh + 3.4, 0.2, sh + 5.6, -sw * 0.95, sh + 3.4], { d: 0.9 }); g.line(tone(p, -0.45), 0.5, 0.2, sh + 0.8, 0.2, sh + 5); g.poly(tone2(p, -0.12), [-wst, sh + 4.6, 0.2, sh + 6.2, wst, sh + 4.6, wst, -9.4, -wst, -9.4], { d: 0.6 }); }
    if (o.chest === 'coat') { const p = o.c2 || '#e6ddc9'; g.poly(p, [-1, sh - 1, 1.4, sh - 1, 0.9, -8.8, -0.6, -8.8], { l: 0.5, d: 0.4 }); for (let i = 0; i < 3; i++) { g.dot(GOLD, -1.6, sh + 1.8 + i * 1.8, 0.35); g.dot(GOLD, 2, sh + 1.8 + i * 1.8, 0.35); } }
    if (o.chest === 'wraps') for (let i = 0; i < 4; i++) g.line(o.c2 || '#d9cfb0', 0.8, -sw * 0.8, sh + 1.2 + i * 1.7, sw * 0.8, sh + 0.4 + i * 1.7);
    if (o.chest === 'furnace') { g.glow('#ff7a1a', 0.3, sh + 3.6, 6 + g.s(0, 2), 0.7); g.ell('#ffb02a', 0.3, sh + 3.6, 1.7, 2, 0, { l: 0.8 }); for (const q of [-0.8, 0.2, 1.2]) g.line('#4a1a10', 0.5, q, sh + 1.8, q, sh + 5.4); }
    if (o.chest === 'sash') g.line(o.c2, 1.3, -sw + 0.4, sh, wst - 0.4, -9.6);
    if (o.chest === 'emblem') { g.poly(o.c2, [-2.2, sh + 0.8, 2.4, sh + 0.8, 2.2, -8.8, -1.8, -8.8], { l: 0.5, d: 0.5 }); if (o.sign) o.sign(g, 0.3, sh + 3.4); }
    if (o.chest === 'cracks') { for (const q of [[-2, 1, 0, 3, -1, 5], [2, 0.6, 1, 2.6, 2.2, 4.4], [0.4, 4, 0, 6]]) { const l = q.map((v, i) => i % 2 ? sh + v : v); g.line(o.c2 || '#ff8a2a', 0.8, ...l); g.line('#ffe27a', 0.35, ...l); } }
  }
  if (fine && !back && !o.chest) for (const q of [-1, 1]) g.line(tone(tc, -0.4), 0.45, q * sw * 0.55, sh + 1.4, q * wst * 0.5, -10.4);
  if (o.belt !== 0) { g.poly(o.belt || '#3a2a20', [-wst - 0.1, -10, wst + 0.1, -10, wst + 0.2, -8.7, -wst - 0.2, -8.7], { d: 0.3, e: 0.25, l: 0.6 }); if (!back) g.ell(GOLD, 0.3, -9.3, 0.8, 0.7, 0, { flat: 1, l: 0.4 }); }
  if (o.skirt) { const u = g.s(0.2) * 0.4 + st * 0.9 - (Z ? X0 * 0.35 : 0); g.poly(o.skirt, [-wst, -9, wst, -9, wst + 1 + u, -6.2, 0.9 + u, -5.4, -wst - 1 + u, -6.2], { d: 0.8 }); if (fine) for (const i of [-0.6, -0.15, 0.35, 0.75]) g.line(tone(o.skirt, i > 0.5 ? 0.2 : -0.42), 0.45, wst * i, -8.6, (wst + 0.8) * i + u, -6); }
  if (o.front) o.front(g, b, sh);
  // shoulders
  const pads = qs => { if (o.pad) for (const q of qs) { const px = q * (sw + 0.5), py = sh + 0.2; if (o.padk === 'fur') { const P = q < 0 ? far(o.pad) : o.pad, R = Math.sqrt(B); g.poly(P, [px - 2.8 * R, py + 1.4 * R, px - 2.4 * R, py - 1 * R, px, py - 2.2 * R, px + 2.4 * R, py - 1 * R, px + 2.8 * R, py + 1.4 * R, px + 1.9 * R, py + 0.9 * R, px + 1.5 * R, py + 2.4 * R, px + 0.6 * R, py + 1.2 * R, px - 0.2 * R, py + 2.7 * R, px - 0.9 * R, py + 1.2 * R, px - 1.8 * R, py + 2.3 * R, px - 2 * R, py + 0.9 * R]); if (fine) for (const [x, y] of [[-1.4, 0], [0, -1], [1.3, 0.1], [0.4, 0.6]]) g.line(tone(P, -0.32), 0.4, px + x * R, py + y * R, px + (x + 0.5) * R, py + (y + 0.7) * R); } else { g.ell(o.pad, px, py, 2.3 * Math.sqrt(B), 1.9 * Math.sqrt(B), q * 0.4, { d: 0.7 }); if (o.padk === 'spike') for (const a of [-0.5, 0.5]) g.limb(o.spikec || '#e0d6c0', [[px + a * 2, py - 1.2, 0.7], [px + a * 3 + q * 1.4, py - 5, 0.1]], { flat: 1 }); if (o.padk === 'gold') g.line(GOLD, 0.6, px - 1.8, py + 1, px + 1.8, py + 1); } } };
  if (o.collar) for (const q of [-1, 1]) g.poly(o.collar, [q * 0.6, sh + 0.6, q * 3, sh, q * 5, sh - 6.4, q * 2.6, sh - 4.6], { d: 0.5 });
  if (back) { arm(-1, 0, o.La, o.L, slv, o.Lw); arm(1, 0, o.Ra, o.R, slv, o.Rw); }
  g.limb(o.skin, [[0.1, sh - 0.4, 1.2 * Math.sqrt(B)], [0.4, sh - 2.4, 1.1 * Math.sqrt(B)]], { flat: 1 });
  if (!back) pads([-1]);
  const over = F === 2 || F === 3; // the raised weapon goes behind the head
  if (!back && over) arm(1, 1, o.Ra, o.R, slv, o.Rw);
  // head
  const hy = (s > 1.3 ? -21.2 : -22) + b * 1.25 + (o.hy || 0), hk = (o.hk || 1) * (giant ? 0.98 : s > 1.3 ? 1.16 : 1.46);
  g.at(0.4 + (o.hx || 0), hy, (o.tilt || 0) + g.s(0.3) * 0.035 - A * 0.75, () => {
    if (o.horns && !back) for (const q of [-1, 1]) g.limb(o.horns, o.hornk === 'curl' ? [[q * 2, -2.6, 1.2], [q * 5.6, -4, 1.2], [q * 6.2, 0.4, 0.8], [q * 4, 1.6, 0.1]] : o.hornk === 'tall' ? [[q * 1.6, -3, 1], [q * 4, -7, 0.9], [q * 2.6, -12, 0.1]] : [[q * 2, -2.6, 1], [q * 4.6, -4.4, 0.9], [q * 5.4, -8, 0.1]], { e: 0.3 });
    if (back) { g.poly(/hood/.test(o.head) ? o.hood || o.cape || o.c : /helm|full/.test(o.head) ? o.metal || '#aeb8c4' : o.hairk && o.hairk !== 'bald' ? o.hair || '#5a3a22' : o.skin, [-3.3, 2, -3.6, -2, -1.4, -4.3, 1.4, -4.3, 3.6, -2, 3.3, 2, 0, 3.4], { soft: 1, d: 1 }); return; }
    g.late = 1; (HEAD[o.head] || HEAD.human)(g, o); g.late = 0;
    if (g.mask) { const m = g.x.m; g.x.m = g.mask[0]; features(g, g.mask[1]); g.x.m = m; g.mask = null; }
  }, hk);
  if (back) { g.at(0.4, hy, 0, () => mane(g, o.hair || '#5a3a22', o)); cape(); wing(); }
  else { if (!over) arm(1, 1, o.Ra, o.R, slv, o.Rw); pads([1]); }
  if (o.after) o.after(g, b, sh);
  if (o.orb) { const c = o.eye || (Array.isArray(o.R) && typeof o.R[1] === 'string' ? tone2x(o.R[1]) : o.trim || '#8fe3ff'), X = -sw - 6.6, Y = sh - 9; g.glow(c, X, Y, 4 + o.orb * 3, 0.8); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + g.qk * TAU, d = 1.2 + o.orb * 2.4; g.dots(i % 2 ? '#ffffff' : c.slice(0, 7), X + Math.cos(a) * d, Y + Math.sin(a) * d); } g.ell(c.slice(0, 7), X, Y, 0.8 + o.orb * 0.7); }
  if (o.coin != null) { const u = o.coin; g.ell('#ffd34d', -sw - 5.2, sh + 3.4 - Math.abs(Math.sin(u * TAU)) * 11, Math.max(0.35, Math.abs(Math.cos(u * TAU * 3)) * 1.1), 1.1, 0, { flat: 1 }); }
  x.restore(); x.restore();
}

// Four legs. c, belly, mane, dark (paws, ears), head: wolf|cat|boar|horse|skull, k size, back: spikes|shell, horns: antler|ram|crown, tail: thin|bush|spike, rider
function hound(g, o) {
  if (g.qk >= 0) { const e = Math.sin(g.qk * Math.PI); g.souled = 1; o = { ...o, nod: (o.nod || 0) - 0.55 * e, hy: (o.hy || 0) - 1.6 * e, roar: e > 0.4 }; } // throws back its head and howls
  const s = o.s || 1, c = o.c, d = o.dark || tone2(c, -0.4), b = g.s() * 0.45, w = g.w, H = o.h || 9, B = o.bulk || 1;
  if (o.grit) g.grit = 1;
  g.x.save(); g.x.scale(s, s);
  g.gait = 1;
  // a blow: crouch, leap, bite, land. hip forward, hip down, lean, paws forward (front, hind), paws up (front, hind)
  const F = g.act >= 0 ? Math.min(9, Math.round(g.act * 9)) : -1, Z = F >= 0 ? [[-0.6, 1, 0.02, 0, 0, 0, 0], [-2, 2.2, 0.06, 0, 0, 0, 0], [-2.8, 2.9, 0.1, 0, 0, 0, 0], [1.6, -1.6, -0.26, 4, -0.6, 4.6, 0], [5, -2.6, -0.1, 9, 0.4, 5, 2], [6.6, -0.4, 0.14, 10, 2.6, 1.4, 2.6], [6.4, 1.4, 0.14, 8, 5, 0, 0], [5, 1.2, 0.08, 6, 4, 0, 0], [2.6, 0.6, 0.02, 3, 2, 0.8, 0.8], [0.4, 0.2, 0, 0.4, 0.4, 0, 0]][F] : 0;
  if (Z) g.used = 1;
  const X0 = Z ? Z[0] : 0, D = Z ? Z[1] : w ? -0.2 - g.s(0.1, 2) * 0.7 : 0, A = Z ? Z[2] : w ? g.s(0.35, 2) * 0.03 : 0, bite = F > 2 && F < 6 ? 2.6 : F === 6 ? 1 : 0;
  const leg = (x, p, col) => {
    const hind = x < 0, u = (g.t + p) * TAU, c = Math.cos(u), sn = Math.sin(u), up = w ? Math.max(0, -sn) * 2.8 : Z ? Z[hind ? 6 : 5] : 0, fx = x + (hind ? 0.2 : 0.4) + (w ? c * 4 : Z ? Z[hind ? 4 : 3] + (p ? -0.8 : 0.8) * (F > 2 && F < 8 ? 1 : 0) : 0), fy = -0.9 - up;
    const hx = x + X0, hy = -H - 0.4 + D + Math.sin(A) * x, L = (H + 0.6) * 0.53, [kx, ky] = knee(hx, hy, fx - (hind ? 1.2 : 0), fy - (hind ? 1.6 : 0), hind ? L * 0.94 : L, hind ? 1 : -0.8);
    g.limb(col, [[hx, hy, 2.3 * B], [kx, ky, 1.5 * B], ...(hind ? [[fx - 1.2, fy - 1.6, 1.1 * B]] : []), [fx, fy - 0.2, 1.02 * B], [fx + 1.4, fy + 0.3, 0.95 * B]], { d: 0.8 });
    if (o.claws) for (const e of [-0.4, 0.5]) g.line(o.claws, 0.6, fx + 1.8 + e, fy + 0.4, fx + 3 + e, fy + 1);
  };
  const body = () => { g.x.save(); g.x.translate(X0, D - H); g.x.rotate(A); g.x.translate(0, H); };
  leg(-5.4, 0.5, tone2(c, -0.28)); leg(4.8, 0.1, tone2(c, -0.28)); body();
  const ty = -H - 3.4;
  if (o.tail === 'bush') { g.tent(c, -7, ty, 3.5, 9, 1.4, 1.6, { curl: -1.1, amp: 1, n: 5 }); } else if (o.tail === 'spike') g.tent(c, -7, ty, 3.1, 13, 2, 0.3, { curl: 1.2, amp: 0.9 }); else if (o.tail !== 0) { const q = g.tent(c, -7, ty, 3.6, 12, 0.9, 0.4, { curl: 2.4, amp: 1.2 }); if (o.mane) g.ell(o.mane, q[0], q[1], 1.3); }
  if (o.spines) for (let i = 0; i < 6; i++) g.limb(o.spines, [[-6 + i * 2.3, -H - 5.4 * B + b, 1.2], [-7.6 + i * 2.2, -H - 9.4 * B - Math.sin(i / 5 * 3) * 2.4 + b, 0.1]], { e: 0.35 });
  g.poly(c, [-8, -H - 2, -6, -H - 5.4 * B + b, 0, -H - 5 * B + b, 6, -H - 6.2 * B + b, 9, -H - 3 + b, 7, -H + 1.6 * B, 0, -H + 1 * B, -6, -H + 1.2 * B], { soft: 1, d: 1.6 });
  if (o.belly) g.poly(o.belly, [-5, -H + 1, 5, -H + 1.4, 7, -H - 1, 0, -H - 0.4], { soft: 1, l: 0, flat: 1 });
  if (o.marks) o.marks(g, b, H);
  g.x.restore(); leg(-5, 0, c); leg(6, 0.6, c); body();
  if (o.saddle) { g.poly(o.saddle, [-3.6, -H - 5.6 + b, 3, -H - 5.8 + b, 3.4, -H - 0.6 + b, -3.6, -H - 0.6 + b], { d: 0.8 }); g.line(GOLD, 0.6, -3.4, -H - 1.4 + b, 3.2, -H - 1.4 + b); }
  const hx = 9.4 + (o.hx || 0), hy = -H - 5.6 * Math.max(1, B * 0.92) + b * 1.4 + (o.hy || 0);
  if (o.mane) for (let i = 0; i < 13; i++) { const a = 1.2 + i * 0.36; g.limb(i % 2 ? o.mane : tone2(o.mane, -0.2), [[hx - 1.4 + Math.cos(a) * 2, hy + 0.8 + Math.sin(a) * 2, 1.7], [hx - 1.8 + Math.cos(a) * (6.4 + g.s(i * 0.08) * 0.5), hy + 0.8 + Math.sin(a) * 6.6, 0.3]], { flat: 1, l: 0.6 }); }
  else g.limb(c, [[5, -H - 3.4 + b, 3.4 * B], [hx - 1, hy + 0.6, 2.5 * B]], { d: 1 });
  g.at(hx + (bite ? 1.2 : 0), hy, g.s(0.2) * 0.05 + (o.nod || 0) + (F === 2 ? 0.18 : bite ? -0.2 : 0) - A * 0.6, () => {
    const e = o.eye || '#ffd04a', j = bite ? bite : o.roar ? 1.6 + g.s(0, 2) * 0.5 : 0.4 + Math.max(0, g.s()) * 0.6;
    if (o.horns === 'antler') for (const q of [0, 1]) { const k = q ? c : 0, h = o.hornc || '#8a94a4'; g.limb(q ? h : tone2(h, -0.25), [[q * 1.6 - 1, -2.6, 0.9], [q * 2 - 3, -6.6, 0.9], [q * 3 + 0.4, -10.4, 0.2]], { e: 0.3 }); g.limb(q ? h : tone2(h, -0.25), [[q * 2 - 2.8, -6, 0.7], [q * 2 - 6.4, -8.8, 0.15]], { flat: 1 }); g.limb(q ? h : tone2(h, -0.25), [[q * 2 - 1.6, -8.4, 0.6], [q * 2 - 3, -12.6, 0.15]], { flat: 1 }); }
    if (o.horns === 'crown') { const h = o.hornc || '#efe8dc'; for (const [x, y, X, Y] of [[-1, -2, -8, -9], [0, -2.6, -2, -12], [2, -2.6, 6, -10], [-2, 0, -9, -1], [2.4, 1, 10, -4], [0, 2, 3, 8]]) g.limb(h, [[x, y, 1.9], [(x + X) / 2 + 0.6, (y + Y) / 2, 1.5], [X, Y + g.s(X * 0.03) * 0.4, 0.1]], { e: 0.4, d: 0.7 }); }
    if (o.horns === 'ram') g.limb(o.hornc || '#e0d6c0', [[-0.6, -2.4, 1.4], [-3.6, -4, 1.3], [-4.4, 0, 1], [-2, 1.4, 0.1]], { e: 0.4 });
    if (o.hk === 'cat') { for (const q of [-1.6, 1.4]) g.poly(d, [q - 1.2, -2.4, q - 0.4, -5.2, q + 1.4, -2.6]); g.poly(c, [-3, -1, -1.6, -3.4, 1.8, -3.4, 3.2, -1.2, 5.6, 0, 5.6, 1.8, 3, 2.6, -1, 3, -3, 1.4], { soft: 1 }); g.poly('#3a1418', [2, 2, 5, 1.8, 4.4, 2.6 + j, 1.6, 3 + j], { flat: 1, l: 0.4 }); g.line('#fff6e0', 0.5, 4.4, 1.8, 4.4, 3); g.dot('#1a1010', 5.6, 0.4, 0.7); g.eye(e, 2, -1.2, 0.55); }
    else if (o.hk === 'boar') { g.poly(c, [-3.6, -1, -1, -4, 2.4, -3.4, 6.4, -0.6, 7, 2, 3, 3.4, -2, 4], { d: 1 }); g.poly(o.snout || tone2(c, -0.2), [2, 2.6, 7, 1.8, 6.2, 3 + j, 2, 4 + j], { d: 0.5 }); for (const x of [3.4, 5.6]) g.limb('#fff2d8', [[x, 3 + j * 0.6, 0.6], [x + 1.2, 0.4, 0.1]], { flat: 1 }); if (o.crest) g.poly(o.crest, [-3.4, -1, -5.4, -6, -2, -5.4, -1, -8.4, 1.4, -5, 4, -6, 3, -2.6, 0, -2.4]); g.eye(e, 2.4, -1.4, 0.55); }
    else if (o.hk === 'skull') { const k = o.hornc || '#efe8dc'; g.poly(k, [-3.4, -1, -1.6, -4, 2.4, -3.6, 5.6, -0.6, 10, 1.6, 9.6, 3.2, 3, 3.2, -1, 3.4], { d: 0.9 }); g.poly(k, [0, 3.4 + j * 0.4, 8.6, 3.4 + j, 8, 4.8 + j, 1, 5.2 + j * 0.6], { d: 0.5 }); for (let i = 0; i < 5; i++) g.line('#ffffff', 0.45, 3 + i * 1.4, 3, 3.2 + i * 1.4, 4.4 + j * 0.4); g.ell('#1a0c10', 1.8, -1, 1.2, 0.9, 0.3, { flat: 1, l: 0 }); g.dot(e, 2, -1, 0.5); }
    else { for (const q of [-1.6, 1]) g.poly(d, [q - 1.2, -2.2, q - 0.8, -6.2, q + 1.4, -2.6]); g.poly(c, [-3.4, 0, -2, -3.2, 1.4, -3.4, 3.4, -1.4, 7.4, -0.2, 7.8, 1.4, 3.4, 2, -0.6, 3.4, -3, 2.4], { d: 0.9 }); g.poly('#4a141a', [2.8, 1.8, 7, 1.2, 6.4, 2 + j, 2.2, 2.8 + j], { flat: 1, l: 0.45 }); for (const x of [4, 5.4, 6.6]) g.line('#fff6e0', 0.45, x, 1.4, x, 2.6); g.dot('#120c0c', 7.7, 0, 0.8); g.eye(e, 2, -1.2, 0.55); }
  }, (o.hs || 1) * Math.max(1, B * 0.85));
  if (o.rider) seated(g, o.rider, -1, -H - 2.6 + b);
  if (F > 2 && F < 7) { const Y = -H - 5 + D; g.used = 1; if (F > 3) for (const q of [-1, 1]) g.smear('#f4eefa', hx + X0 + 5, Y, 3, 8.5, q < 0 ? -1.5 : 0.2, q < 0 ? -0.2 : 1.3); }
  g.x.restore();
  g.x.restore();
}

// Dragons. c, belly, dark wing skin, wingb bone, frill: fins|spikes|beard|crown, upright (stands like Bolas)
function dragon(g, o) {
  if (g.qk >= 0) { const e = Math.sin(g.qk * Math.PI); g.souled = 1; o = { ...o, neck: (o.neck || 11) + 4 * e, roar: e > 0.3, spread: e }; } // rises, spreads its wings and roars
  g.gait = 1;
  // a blow: draws the neck back and lifts the wings, then thrusts forward and breathes. body forward, down, lean, neck, head forward, wings, fire
  const F = g.act >= 0 ? Math.min(9, Math.round(g.act * 9)) : -1, Z = F >= 0 ? [[-0.6, 0.6, -0.03, 0, -1, 0.1, 0], [-1.6, 1, -0.1, 0.5, -3, 0.35, 0], [-2, 0.4, -0.16, 1.5, -4.4, 0.5, 0], [0.8, 0.2, -0.02, 0, 1, 0.1, 1], [3, 1.4, 0.12, -3, 5, -0.3, 2], [3.6, 1.8, 0.16, -4, 6, -0.4, 3], [3.4, 1.7, 0.15, -3.6, 5.6, -0.3, 3], [2.6, 1.2, 0.1, -2, 4, 0, 2], [1.2, 0.6, 0.04, -0.6, 1.6, 0.1, 0], [0.3, 0.2, 0, 0, 0.3, 0, 0]][F] : 0;
  const wind = F === 2, w = g.w, X0 = Z ? Z[0] : 0, D = Z ? Z[1] : w ? 0.5 - g.s(0.35, 2) * 0.6 : 0.2 + g.s(0.05) * 0.25, A = Z ? Z[2] : w ? 0.05 : 0;
  const s = o.s || 1, c = o.c, d = o.dark, b = g.s() * 0.7, op = Math.min(1.1, 0.6 + g.s(0, 1) * 0.3 * (1 - (o.spread || 0)) * (Z ? 0 : 1) + 0.45 * (o.spread || 0) + (Z ? Z[5] : 0)), up = o.fly ? -4 + g.s(0.05) * 1.6 : 0;
  const body = () => { g.x.save(); g.x.translate(X0, D - 10); g.x.rotate(A); g.x.translate(0, 10); };
  if (o.grit !== 0) g.grit = 1;
  g.x.save(); g.x.scale(s, s); g.x.translate(-2, up);
  const wing = q => o.feather ? g.feathers(q < 0 ? -2 : 2, -17 + b, q, d, { span: 21, open: op, n: 9, tip: o.tip, arm: c }) : g.bat(q < 0 ? -2 : 2, -17 + b, q, d, { span: 22, open: op, bone: c, n: 5 });
  body(); wing(-1);
  g.tent(c, -4, -8, 2.9, 22, 2.8, 0.3, { curl: 1.5, amp: 0.8, n: 10 });
  if (o.tailk) { const q = g.s(0.1); }
  g.x.restore();
  for (const [x, p, k] of [[-5, 0.5, 0], [5, 0, 1]]) {
    const u = (g.t + p) * TAU, cs = Math.cos(u), l = w ? Math.max(0, -Math.sin(u)) * 2.6 : F === 3 && k ? 1.6 : 0, fx = x + 0.6 + (w ? cs * 3.6 : Z ? (k ? Math.max(0, X0) * 1.1 : -Math.max(0, X0) * 0.4) : 0), cc = k ? c : tone2(c, -0.22), hx = x * 0.7 + X0, hy = -10 + D, [kx, ky] = knee(hx, hy, fx - 1.4, -2.6 - l, 4.7, 1);
    g.limb(cc, [[hx, hy, 3.2], [kx, ky, 2.3], [fx - 1.4, -2.6 - l, 1.4], [fx + 0.4, -0.8 - l, 1.4]], { d: 1 });
    for (const e of [0, 1, 2]) g.limb(o.claw || BONE, [[fx + 0.2 + e * 0.9, -0.8 - l, 0.6], [fx + 1.9 + e, 0.4 - l, 0.1]], { flat: 1 });
  }
  body();
  g.poly(c, [-6, -9, -5, -15 + b, 0, -18.6 + b, 5, -16 + b, 6, -10, 3, -6, -3, -6], { soft: 1, d: 1.7, e: 0.9 });
  g.poly(o.belly, [0, -17 + b, 4.4, -15 + b, 5.2, -10, 3, -6.8, 0, -7.6, -0.6, -12], { soft: 1, flat: 1, l: 0.5 });
  for (let i = 0; i < 5; i++) g.line(tone(o.belly, -0.35), 0.5, 0, -15 + i * 1.8 + b * 0.6, 4.6, -14.4 + i * 1.8 + b * 0.6);
  wing(1);
  for (const [q, k] of [[1, 1]]) { const u = g.s(0.2) * 0.6; g.limb(c, [[4, -14.6 + b, 1.9], [8, -11.6 + u, 1.4], [9.6, -14 + u, 1.1]], { d: 0.6 }); g.claw(c, 9.9, -14.6 + u, -0.7, 1.5, 3, o.claw || BONE); }
  // neck and head
  const n = (o.neck || 11) + (Z ? Z[3] : 0), hx = 5.4 + g.s(0.12) * 0.7 + (Z ? Z[4] : 0), hy = -17 - n + b * 1.3;
  if (o.frill === 'spikes' || o.spine) for (let i = 0; i < 5; i++) { const u = i / 4, x = 1 + (hx - 4.6) * u, y = -17 - n * u + b; g.limb(o.spine || BONE, [[x - 1, y, 0.9], [x - 4.6, y - 1.6, 0.1]], { flat: 1 }); }
  if (o.beardm) for (let i = 0; i < 5; i++) g.limb(o.beardm, [[2 + i * 0.4, -18 - i * 1.6 + b, 1.2], [-3.4, -17 - i * 2.4 + b + g.s(i * 0.1) * 0.5, 0.1]], { flat: 1 });
  g.limb(c, [[1, -16 + b, 3.4], [-0.4 + g.s(0.05) * 0.4 + (Z ? Z[4] * 0.35 : 0), -17 - n * 0.45 + b, 2.6], [hx - 3, hy + 1.4, 2.1], [hx - 1, hy, 2]], { d: 1.1 });
  g.at(hx, hy, g.s(0.3) * 0.06 - A * 0.5 - (wind ? 0.3 : 0), () => {
    const j = (Z && Z[6] ? 1.6 : wind ? 0.8 : 0) + 0.7 + Math.max(0, g.s(0.1)) * 1.4 + (o.roar ? 1.2 : 0), F = o.frillc || d;
    if (o.frill === 'fins') for (let i = 0; i < 6; i++) { const a = 2.2 + i * 0.42; g.limb(i % 2 ? F : tone2(F, 0.2), [[-1.4, -0.4, 1.3], [-1.4 + Math.cos(a) * (8 - i * 0.3), -0.4 + Math.sin(a) * 8 + g.s(i * 0.1) * 0.4, 0.15]], { e: 0.3, d: 0.4 }); }
    const H = o.hornc || BONE;
    if (o.frill === 'bolas') for (const q of [0, 1]) g.limb(q ? H : tone2(H, -0.25), [[-0.6 + q, -2.4, 1.2], [-3.6 + q * 1.4, -7 - q, 1.1], [-0.6 + q * 2.4, -11.6 - q, 0.15]], { e: 0.4 });
    else for (const q of [0, 1]) g.limb(q ? H : tone2(H, -0.25), [[-1.4 + q, -2.2, 1.1], [-5 + q, -4.4 - q, 0.9], [-8.4 + q * 1.6, -4.4 - q * 2.4, 0.1]], { e: 0.3 });
    const fire = o.breath || o.eye || '#ffb04a', f = Z ? Z[6] : 0; g.used = 1;
    if (f) { g.glow(fire, 12 + f * 2, 3, 5 + f * 2, 0.9); for (let i = 0; i < 2 + f * 2; i++) { const x = 9 + i * 1.9, w = 0.8 + i * 0.42; g.ell(i % 3 ? fire : tone2(fire, 0.55), x, 2 + i * 0.35 + (i % 2 ? 0.8 : -0.6), w, w * 0.85, 0, { flat: 1, l: 0 }); } }
    else if (o.breath) { g.glow(o.breath, 9, 2, 6, 0.7); g.flame(9, 3.6, 1, o.breath); }
    g.poly(tone2(c, -0.16), [0, 1.2, 7.4, 1 + j, 7.4, 2.4 + j, 1, 3.6], { d: 0.4 });
    g.poly('#5a1418', [1, 1, 6.6, 0.8, 6.6, 1.6 + j * 0.8, 1, 2.4], { flat: 1, l: 0 });
    g.poly(c, [-2.8, 1.6, -2.6, -2, 0, -3.4, 3, -2.6, 5, -1.4, 8.4, -1.2, 9, 0.6, 7.6, 1.3, 1, 1.8], { d: 0.8 });
    for (const x of [3.4, 5, 6.6, 7.8]) g.line('#fff6e0', 0.45, x, 1, x + 0.1, 2.2);
    g.dot('#1a0c0c', 7.9, -0.5, 0.4); g.eye(o.eye || '#ffe14a', 2.2, -1.4, 0.6);
    if (o.frill === 'beard' || o.whisk) for (let i = 0; i < 3; i++) g.tent(o.whisk || BONE, 1 + i * 1.6, 3 + j * 0.4, 1.5, 4, 0.5, 0.1, { ph: i * 0.2, n: 4 });
    if (o.gem) { g.glow(o.gem, 0.4, -10, 5, 0.8); g.poly(o.gem, [-0.8, -10 + g.s(), 0.4, -12 + g.s(), 1.6, -10 + g.s(), 0.4, -8 + g.s()], { d: 0.4 }); }
  }, o.hs || 1.05);
  g.x.restore(); g.x.restore();
}

// Many legs. c, dark legs, n pairs, abdomen, torso: draws a rider that grows out of the front, fangs, pinch (scythes), sting (scorpion tail)
function crawler(g, o) {
  const s = o.s || 1, c = o.c, d = o.dark, b = g.s() * 0.5, w = g.w, n = o.n || 4, L = o.reach || 13, h = o.h || 7;
  if (o.grit !== 0) g.grit = 1;
  g.x.save(); g.x.scale(s, s);
  if (o.sting) { const q = [[-6, -8 + b, 2.6], [-12, -13 + b, 2.2], [-11, -22 + b, 1.8], [-4 + b, -26 + b, 1.5], [1 + b * 1.4, -23 + b, 1]]; g.limb(c, q, { d: 1 }); g.limb(o.sting, [[1 + b * 1.4, -23 + b, 1.4], [3.4 + b * 1.4, -20 + b, 0.9], [2.6 + b * 1.4, -17 + b, 0.1]], { e: 0.3 }); }
  const leg = (q, i) => { const p = i * 0.27 + (q > 0 ? 0.5 : 0), a = (w ? g.s(p) * 2.4 : g.s(p) * 0.35), l = w ? Math.max(0, g.s(p + 0.25)) * 1.8 : 0, sp = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2), f = n > 1 ? i / (n - 1) : 1, x = q * 3, X = q * L * (0.42 + 0.58 * f) + a, Y = 0.4 - l - f * 1.6, kx = q * L * (0.4 + 0.34 * f) + a * 0.5, ky = -h - 2 - f * 5 - l * 0.5 + b * 0.5; g.limb(i % 2 ? d : tone2(d, 0.16), [[x, -h + sp, 1.2], [kx, ky, 0.9], [X, Y, 0.3]], { d: 0.5 }); if (o.joint) g.dot(o.joint, kx, ky, 0.7); };
  for (let i = 0; i < n; i++) for (const q of [-1, 1]) leg(q, i);
  if (o.abdomen !== 0) { g.ell(o.abdomen || tone2(c, -0.12), -4.6, -h - 2.4 + b, 6, 5, -0.2, { d: 1.5, e: 0.8 }); if (o.mark) for (const [x, y] of [[-6.6, -4.4], [-3.6, -5], [-5, -2]]) g.ell(o.mark, x, -h + y + b, 1, 0.8, 0, { flat: 1, l: 0 }); if (o.spines) for (let i = 0; i < 5; i++) g.limb(o.spines, [[-8 + i * 1.8, -h - 5.6 + b - Math.sin(i / 4 * 3) * 1.2, 0.8], [-10 + i * 2, -h - 10 + b - Math.sin(i / 4 * 3) * 1.4, 0.1]], { flat: 1 }); }
  if (o.shell) { g.poly(o.shell, [-10, -h + b, -8, -h - 7 + b, 0, -h - 10 + b, 8, -h - 6 + b, 9, -h + 0.6 + b, 0, -h + 1.6 + b], { soft: 1, d: 1.6 }); g.line(tone(o.shell, -0.45), 0.7, 0, -h - 9 + b, 0.4, -h + 1 + b); }
  g.ell(c, 2.4, -h - 1 + b, 4.4, 3.6, 0, { d: 1.2 });
  if (o.pinch) for (const q of [-1, 1]) { const u = g.s(q * 0.2) * 1; g.limb(o.pinch, [[2 + q * 3, -h - 2 + b, 1.6], [2 + q * 8, -h - 8 + u, 1.3]], { d: 0.6 }); g.limb(o.pinch, [[2 + q * 8, -h - 8 + u, 1.4], [2 + q * 11, -h - 13 + u, 1], [2 + q * 5, -h - 18 + u, 0.1]], { d: 0.6 }); }
  if (o.torso) seated(g, o.torso, 2, -h - 5.4 + b, 1, 'grown');
  else g.at(5.4, -h - 1 + b * 1.4, 0, () => { g.ell(c, 0, 0, 3, 2.7, 0, { d: 0.9 }); for (const [x, y, r] of [[-1, -1.2, 0.55], [0.4, -1.4, 0.65], [1.7, -1, 0.55], [-0.4, 0, 0.45], [1.2, 0, 0.45]]) g.dot(o.eye || '#ff4a3a', x, y, r); for (const q of [-1, 1]) g.limb(o.fang || '#e8dcc0', [[0.6 + q * 1, 1.6, 0.7], [0.8 + q * 1.5, 3.6 + g.s(0, 2) * 0.3, 0.5], [0.8 + q * 0.4, 5, 0.1]], { flat: 1 }); }, o.hs || 1);
  if (o.after) o.after(g, b, h);
  g.x.restore();
}

// Long bodies. c, belly, plates, head: snake|jaw|sea, legs (little ones), arms
function serpent(g, o) {
  const s = o.s || 1, c = o.c, b = g.s() * 0.8, S = p => g.s(p);
  g.grit = 1;
  g.x.save(); g.x.scale(s, s);
  const P = [[-13 + S(0.5) * 0.6, -1.6, 0.4], [-9, -2 + S(0.4) * 0.3, 1.8], [-4, -2.6, 2.7], [2, -2.8, 3.2], [6 + S(0.1) * 0.4, -5, 3.3], [4.4 + S(0.05) * 0.6, -10 + b * 0.4, 3], [0.6 + S(0) * 0.8, -15 + b * 0.7, 2.7], [2.2 + S(0.95) * 1, -20 + b, 2.5]];
  if (o.legs) for (let i = 1; i < 7; i++) for (const q of [-1, 1]) { const [x, y, r] = P[i]; const a = S(i * 0.18 + (q > 0 ? 0.5 : 0)) * 1.2; g.limb(o.legs, i < 4 ? [[x, y, 0.8], [x + q * 1.4 + a, y - 3 * (q > 0 ? 1 : 0.4), 0.6], [x + q * 2.4 + a, 0.2, 0.1]] : [[x + q * r * 0.8, y, 0.8], [x + q * (r + 3), y + 0.6 + a, 0.5], [x + q * (r + 4), y + 3.4 + a, 0.1]], { flat: 1 }); }
  if (o.fins) for (let i = 2; i < 7; i++) g.poly(o.fins, [P[i][0] - 2, P[i][1] - P[i][2] * 0.6, P[i][0] - 4.4, P[i][1] - P[i][2] - 4 + S(i * 0.1) * 0.6, P[i][0] + 1.4, P[i][1] - P[i][2] * 0.6], { d: 0.4 });
  g.limb(c, P, { d: 1.5, e: 0.8 });
  if (o.belly) for (let i = 4; i < 8; i++) { const [x, y, r] = P[i]; g.ell(o.belly, x + r * 0.35, y + 0.6, r * 0.62, 1.7, 0, { l: 0.4, d: 0.4, e: 0.3 }); }
  if (o.plates) for (let i = 1; i < 8; i++) { const [x, y, r] = P[i]; g.poly(o.plates, [x - r * 1.1, y - r * 0.3, x - r * 0.6, y - r * 1.35, x + r * 0.7, y - r * 1.15, x + r * 0.5, y - r * 0.1], { d: 0.5 }); }
  if (o.arms) for (const q of [-1, 1]) { const u = S(q * 0.2) * 0.8; g.limb(c, [[1.6 + q * 2.2, -15 + b, 1.3], [1.6 + q * 6, -13 + u, 1], [1.6 + q * 7.4, -16.6 + u, 0.8]]); if (q > 0 && o.R) holds(g, o.R, 1.6 + q * 7.6, -17 + u, 0.1); g.claw(c, 1.6 + q * 7.6, -17 + u, -1.2, 1.2); }
  const [hx, hy] = P[7];
  g.at(hx + 0.6, hy - 1.6, S(0.15) * 0.07, () => {
    const j = 0.8 + Math.max(0, S(0.1)) * 1.6, e = o.eye || '#ffe14a';
    if (o.hood) g.poly(o.hood, [-2, 7, -6.4, 1.6, -4.4, -3.6, 0, -5.4, 4.4, -3.6, 5, 1.6, 2, 7], { soft: 1, d: 1 });
    if (o.head === 'jaw') { g.poly(o.plates || c, [-4, 1, -3.6, -4, 1.4, -6, 6.4, -3.4, 9.6, 0.4, 5, 0, 1, 1.6], { d: 1 }); g.poly('#ff8a3a', [0, 0.6, 5.6, 0.2, 5, 3 + j, 0, 3.4], { flat: 1, l: 0 }); g.poly(o.plates || c, [-3, 2.6, 1, 3.4 + j * 0.6, 6, 3 + j, 9, 0.8 + j, 6.6, 5.4 + j, 0.6, 6 + j * 0.4], { d: 0.7 }); for (const x of [2, 4, 6, 8]) { g.limb('#fff2d8', [[x, 0, 0.6], [x + 0.3, 2.6, 0.1]], { flat: 1 }); g.limb('#fff2d8', [[x - 0.6, 3.8 + j, 0.5], [x - 0.3, 1.8 + j, 0.1]], { flat: 1 }); } g.eye(e, 2, -2.8, 0.7); }
    else if (o.head === 'sea') { g.poly(c, [-3.4, 1.6, -3, -3.4, 1, -5, 4, -3, 11, -1.6, 12, 0.6, 5, 1, 0, 3], { d: 0.9 }); g.poly(tone2(c, -0.15), [0, 2.2, 10.6, 1.6 + j, 10, 3 + j, 1, 4.6], { d: 0.5 }); for (const x of [4, 6, 8, 10]) g.line('#e8f6ff', 0.5, x, 0.8, x, 2.2); for (const [x, y] of [[-3, -3], [-1, -5], [-3.6, 0]]) g.limb(o.fins || c, [[x, y, 0.9], [x - 4.4, y - 2.6 + S(0.2) * 0.4, 0.1]], { flat: 1 }); g.eye(e, 2, -2.4, 0.7); }
    else { g.poly(c, [-3, 1.8, -3, -2, 0, -4, 3.4, -3, 6.8, -0.6, 6.6, 1, 2.4, 2.4, -0.6, 3], { soft: 1, d: 0.8 }); g.line(tone(c, -0.6), 0.5, 1, 1.2, 6.2, 0.8); if (g.t < 0.3) g.line('#e0243a', 0.5, 6.4, 0.6, 9, 0.8, 10.2, -0.2); g.eye(e, 2, -1.4, 0.65); g.line(o.belly || tone(c, 0.3), 0.6, -2, -2.4, 0, -3.2); }
  }, o.hs || 1.1);
  g.x.restore();
}
