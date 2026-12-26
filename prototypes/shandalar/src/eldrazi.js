// The brood lines of the Eldrazi and the other great creatures that have a body of their own. FIG: name -> [half width, height, draw(pen), frames per second]
const FIG = {};
const BONE = '#ddd3c4';
// a face of bone: smooth, without eyes, with cracks and side plates
function boneMask(g, x, y, k, c = BONE, o = {}) {
  g.at(x, y, o.a || 0, () => {
    for (const s of [-1, 1]) g.limb(c, [[s * 1.6, -0.5, 0.8], [s * 3.4, 1.6, 0.8], [s * 3.1, 4.6, 0.15]], { e: 0.35, d: 0.5 });
    g.poly(c, [-2.7, -2.6, -1.4, -4.6, 1.4, -4.6, 2.8, -2.6, 2.4, 0.6, 1.5, 3.4, 0.3, 5, -0.6, 5, -1.6, 3.2, -2.5, 0.4], { soft: 1 });
    g.line(tone(c, -0.45), 0.4, -0.3, -4, 0.2, -2.6, -0.4, -1.4); g.line(tone(c, -0.45), 0.4, 1.5, -1.4, 0.9, 0.6);
    for (const s of [-1, 1]) g.line(tone(c, -0.5), 0.55, s * 1.4, -0.6, s * 0.9, 0.7);
    g.line(tone(c, -0.5), 0.4, 0.1, 1.8, 0, 3.8);
  }, k);
}
// Eldrazi Scion: a small spawn on many legs with a bone hood
FIG['zendikar-scion'] = [13, 19, g => { g.grit = 1;
  const b = g.s() * 0.5, F = '#9a4454', w = g.w;
  for (const [x, p] of [[-4.6, 0], [4.4, 0.5], [-2, 0.5], [2.2, 0]]) { const s = g.s(p) * (w ? 2.2 : 0.3); g.limb(tone2(F, -0.25), [[x * 0.5, -6, 1.3], [x * 1.35, -5.6 - Math.max(0, g.s(p + 0.25)) * (w ? 1.6 : 0), 1], [x * 1.5 + s, -0.3, 0.35]]); }
  for (let i = 0; i < 4; i++) g.tent(i % 2 ? F : tone2(F, 0.12), -1.5 + i, -6, 2.2 - i * 0.42, 6, 0.8, 0.2, { ph: i * 0.23, curl: i < 2 ? 1 : -1, amp: 1.4 });
  g.ell(F, 0, -8 + b * 0.4, 4, 3.4);
  g.ell('#c86a72', 0.4, -7.4 + b * 0.4, 1.8, 2, 0, { flat: 1, l: 0 });
  for (const s of [-1, 1]) { const u = g.s(s * 0.25) * 1; g.limb(F, [[s * 3, -9.4 + b, 1.2], [s * 6.4, -9.8 + u, 0.9], [s * 6.8, -6 + u, 0.8]]); g.claw(F, s * 6.8, -5.6 + u, 1.6, 1.1, 3, BONE); }
  for (const s of [-1, 0, 1]) g.limb(BONE, [[s * 2, -11 + b, 1], [s * 4, -14 + b, 0.7], [s * 5.4, -16.8 + b, 0.1]], { e: 0.3 });
  boneMask(g, 0.5, -11.6 + b, 0.85);
}, 10];
// Emrakul's Hatcher: tall and thin, a violet light in the belly, feelers instead of a face
FIG['zendikar-hatcher'] = [21, 34, g => { g.grit = 1;
  const F = '#6f4038', D = '#4d2a2a', b = g.s() * 0.5, w = g.w, st = w ? g.s() * 2.4 : 0;
  for (const s of [-1, 1]) g.limb(D, [[s * 2, -11, 2.4], [s * 3.6 + s * st * 0.4, -6, 1.8], [s * 3.6 + s * st, -1.2, 1.3], [s * 5 + s * st, -0.5, 0.8]]);
  for (let i = 0; i < 6; i++) g.tent(D, -3.5 + i * 1.4, -9, 1.9 - i * 0.14, 6, 0.8, 0.15, { ph: i * 0.17, curl: i < 3 ? 1.4 : -1.4 });
  for (const s of [-1, 1]) { const u = g.s(s * 0.25) * 0.9; g.limb(F, [[s * 2.6, -21 + b, 1.5], [s * 6, -18 + u, 1.1], [s * 6.6, -13 + u, 1.2], [s * 8.6, -8 + u, 0.8]]); g.claw(F, s * 8.6, -7.6 + u, 1.6, 1.5); g.line(BONE, 0.7, s * 6.3, -17 + u, s * 6.9, -13 + u); }
  g.poly(F, [-3, -22 + b, 3, -22 + b, 4.6, -15, 4.8, -10, 3, -7, -3, -7, -4.8, -10, -4.4, -15], { soft: 1 });
  g.glow('#9a5cff', 0, -12.5, 7 + g.s(0, 2), 0.95); g.ell('#8f62f0', 0, -12.4, 2.7, 3.4, 0, { l: 0, e: 0.9, d: 0.5 }); g.dot('#d9c4ff', -0.5, -13, 0.9 + g.s(0, 2) * 0.35);
  for (let i = 0; i < 4; i++) g.line(D, 0.6, -2.6 + i * 0.3, -20 + i * 1.3 + b, 0, -19 + i * 1.3 + b, 2.6 - i * 0.3, -20 + i * 1.3 + b);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.tent(i % 2 ? '#86524a' : F, s * 1.6, -24.5 + i * 1.5 + b, s > 0 ? -0.45 + i * 0.3 : Math.PI + 0.45 - i * 0.3, 15 - i * 1.5, 0.75, 0.15, { ph: i * 0.2 + (s > 0 ? 0.3 : 0), curl: s * (i < 2 ? 0.9 : -0.7), amp: 1.7 });
  g.poly('#8a4238', [-2, -22 + b, -2.4, -26 + b, -1.2, -29.5 + b, 1.2, -29.5 + b, 2.4, -26 + b, 2, -22 + b], { soft: 1 });
  for (let i = 0; i < 4; i++) g.line('#d98a6a', 0.45, -1.2, -28 + i * 1.3 + b, 1.2, -28.3 + i * 1.3 + b);
  for (const s of [-1, 1]) g.tent(F, s * 0.9, -29 + b, -Math.PI / 2 + s * 0.5, 5, 0.6, 0.12, { curl: s * 1.8, ph: s * 0.2 });
}, 9];
// Drowner of Hope: a pale skull-like head with a blue shine and long thin arms, out of dark water
// Ulamog's Crusher: a hunched mountain of violet muscle, cracked bone skull, guts of red tubes
// World Breaker: green giant with a red front, white ribs like teeth, scythe arms and floating stones
FIG['zendikar-breaker'] = [28, 48, g => { g.grit = 1;
  const F = '#5f9a35', D = '#3c6a24', R = '#b8262a', b = g.s() * 0.7, st = g.w ? g.s() * 2.4 : 0, up = g.s(0.2);
  for (const s of [-1, 1]) g.tent(D, s * 4, -26 + b, s > 0 ? -0.7 : Math.PI + 0.7, 23, 1.3, 0.2, { curl: s * -1.5, ph: s * 0.2, amp: 1 });
  for (const s of [-1, 1]) g.limb(F, [[s * 3.4, -14, 3], [s * 10, -14 - b, 2.8], [s * 10.6 + s * st, -6, 1.8], [s * 9.4 + s * st, -0.8, 1.4], [s * 13 + s * st, -0.4, 0.5]], { d: 1.3 });
  for (const s of [-1, 1]) { const u = up * 1.4 * s; g.limb(D, [[s * 3, -19 + b, 1.6], [s * 9, -16 + u, 1.2], [s * 14, -18 + u, 0.9]]); g.claw(D, s * 14.4, -18 + u, s > 0 ? -0.2 : Math.PI + 0.2, 1.7); }
  g.poly(F, [-5, -29 + b, 5, -29 + b, 5.6, -21 + b, 3.8, -12, -3.8, -12, -5.6, -21 + b], { soft: 1, d: 1.4 });
  g.poly(R, [-2.6, -30 + b, 2.6, -30 + b, 3.2, -22 + b, 2.4, -14, 1.2, -9, -1.2, -9, -2.4, -14, -3.2, -22 + b], { soft: 1 });
  for (let i = 0; i < 6; i++) g.line('#7a1218', 0.6, -2, -20 + i * 1.8 + b * 0.5, 0, -19.4 + i * 1.8 + b * 0.5, 2, -20 + i * 1.8 + b * 0.5);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.limb('#f2efe6', [[s * 3.6, -30 + i * 2.2 + b, 0.9], [s * 2.6, -28.4 + i * 2.2 + b, 0.7], [s * 0.6, -27.6 + i * 2.2 + b, 0.1]], { e: 0.25, d: 0.3 });
  for (const s of [-1, 1]) { const u = (s > 0 ? up : -up) * 1.6; g.limb(F, [[s * 4.6, -27 + b, 2], [s * 9.6, -31 + u, 1.7], [s * 13, -27 + u, 1.3]], { d: 1.1 }); g.poly(D, [s * 12, -28.6 + u, s * 17, -34 + u, s * 24, -35 + u, s * 19.6, -31.6 + u, s * 21.6, -29.6 + u, s * 17, -28.6 + u, s * 18, -26 + u, s * 13, -25.6 + u]); }
  // no face: a red gullet between white tusks, under a crown of dark plates that never touches it
  g.poly('#7f1a1e', [-2.6, -29 + b, -3, -33 + b, 0, -34.6 + b, 3, -33 + b, 2.6, -29 + b, 0, -27 + b], { soft: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.limb('#f2efe6', [[s * (3.2 - i * 0.4), -34 + i * 1.6 + b, 0.9], [s * (5 - i * 0.9), -31 + i * 1.7 + b + up * 0.3, 0.75], [s * (1.8 - i * 0.6), -27 + i * 1.4 + b, 0.1]], { e: 0.25, d: 0.3 });
  const h = g.s(0.35) * 0.7;
  for (const s of [-1, 1]) g.poly('#33502c', [s * 0.4, -35.4 + h, s * 3.4, -34.6 + h, s * 6.6, -41 + h, s * 3, -39 + h, s * 1.4, -44 + h]);
  g.poly('#4c7038', [-1.7, -35 + h, 0, -41.5 + h, 1.7, -35 + h, 0, -33.8 + h]);
  for (const [x, y, p] of [[-8, -38, 0], [8, -38.6, 0.3], [-19, -20, 0.6], [20, -12, 0.2], [-15, -9, 0.8]]) { const u = g.s(p); g.poly('#3f4a3c', [x - 1.6, y + u, x, y - 2.4 + u, x + 1.8, y + 0.4 + u, x + 0.2, y + 2 + u]); }
}, 9];
// Oblivion Sower: a rose-brown column of flesh on a skirt of tentacles, a beaked skull and a dozen arms
FIG['zendikar-sower'] = [29, 46, g => { g.grit = 1;
  const F = '#a06a66', D = '#6b403f', b = g.s() * 0.8;
  for (let i = 0; i < 13; i++) { const s = i - 6; g.tent(i % 2 ? D : F, s * 0.7, -13, Math.PI / 2 - s * 0.2, 16 - Math.abs(s) * 0.3, 1.9, 0.3, { ph: i * 0.17, curl: -s * 0.42, amp: 1.1, spot: i % 2 ? '#c99088' : null }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = g.s(i * 0.2 + (s > 0 ? 0.4 : 0)) * 1.4, y = -32 + i * 2.6 + b; g.limb(i % 2 ? D : F, [[s * 2.4, y, 1.3], [s * 9, y - 3 + i * 1.7 + u, 1], [s * (17 - i), y - 1 + i * 1.5 + u * 1.5, 0.75]]); g.claw(i % 2 ? D : F, s * (17.4 - i), y - 1 + i * 1.5 + u * 1.5, s > 0 ? -0.5 : Math.PI + 0.5, 1.8, 3); }
  g.limb(F, [[0, -11, 4.6], [1, -18, 3.6], [-0.6 + b * 0.4, -26, 3], [0, -34 + b, 3.4]], { d: 1.4 });
  for (let i = 0; i < 6; i++) g.line(D, 0.6, -2.6, -16 - i * 2.6, 0.4, -15 - i * 2.6, 3, -16 - i * 2.6);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.tent(D, s * 2.6, -17 - i * 3, s > 0 ? 0 : Math.PI, 5, 0.6, 0.1, { curl: -s * 1.4, ph: i * 0.3 });
  // head: a bone skull that looks to the side, with thorns behind
  g.at(1, -38 + b, 0, () => { for (let i = 0; i < 6; i++) g.limb(D, [[-1.4, -1, 0.7], [-3.4 - i * 0.3, -3.6 + i * 1.3, 0.5], [-6.4 + Math.abs(i - 2) * 0.5, -5 + i * 2, 0.1]], { flat: 1 }); g.poly('#c9958a', [-3.4, -2.6, -0.4, -4.6, 3, -3.4, 4.6, -0.8, 9.4, 0.7, 4.4, 1.8, 1.4, 2.6, -2.4, 3, -4, 0.4], { soft: 0 }); g.poly('#e3cfc0', [-2.4, -2.8, 0, -4, 2.6, -3, 3.4, -1.4, -0.6, -1]); g.ell('#2a1418', 1.8, -0.4, 1, 0.75, 0, { flat: 1, l: 0 }); g.line('#5a2f30', 0.5, 3.4, 1, 7.6, 0.8); });
}, 9];
// Ulamog: the bone face, red flesh with open ribs, blue arms that split at the elbow, tentacles for legs
FIG['zendikar-last'] = [38, 62, g => { g.grit = 1;
  const R = '#a8433c', RD = '#7a2a33', B = '#46418f', BD = '#2c2a66', b = g.s() * 1, u = g.s(0.25) * 1.4;
  for (const [s, a, l] of [[-1, 3.6, 34], [1, -0.45, 34], [-1, 3, 28], [1, 0.15, 28]]) g.tent(RD, s * 3, -20, a, l, 2.3, 0.4, { ph: l * 0.03 + s * 0.2, curl: s * 1.8, amp: 0.9, spot: '#c9665a' });
  for (let i = 0; i < 13; i++) { const s = i - 6; g.tent(i % 2 ? R : RD, s, -17, Math.PI / 2 - s * 0.24, 21 - Math.abs(s) * 0.5, 2.6, 0.45, { ph: i * 0.21, curl: -s * 0.36, amp: 1, spot: i % 2 ? '#d47a68' : null }); }
  const arm = (s, up) => {
    const ex = s * 17, ey = up ? -44 + u * s : -33 - u * s;
    g.limb(B, [[s * 7, -41 + b, 3], [s * 12, up ? -44 + b : -37 + b, 2.6], [ex, ey, 2.2]], { d: 1.3 });
    // two forearms from one elbow
    for (const [dx, dy, a] of up ? [[7, -9, -1.2], [12, -3, -0.3]] : [[6, 9, 1.3], [11, 4, 0.5]]) { g.limb(BD, [[ex, ey, 1.9], [ex + s * dx * 0.6, ey + dy * 0.45, 1.6], [ex + s * dx, ey + dy + u * 0.6, 1.2]]); g.claw(B, ex + s * (dx + 0.6), ey + dy + u * 0.6, s > 0 ? a : Math.PI - a, 2.5, 4); }
  };
  arm(-1, 1); arm(1, 0);
  g.poly(R, [-9, -44 + b, 0, -46 + b, 9, -44 + b, 8, -36 + b, 5, -28 + b * 0.6, 6, -19, 0, -16, -6, -19, -5, -28 + b * 0.6, -8, -36 + b], { soft: 1, d: 1.9, e: 1 });
  g.poly('#6a1f2a', [-4, -40 + b, 4, -40 + b, 3.4, -27, 0, -21, -3.4, -27], { soft: 1, l: 0, flat: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.limb('#d9c4b4', [[s * (6.8 - i * 0.55), -40 + i * 2.7 + b, 0.9], [s * 3.6, -38.8 + i * 2.7 + b, 0.8], [s * 0.7, -39.6 + i * 2.7 + b, 0.25]], { e: 0.3, d: 0.4, l: 0.7 });
  // shoulders of bone thorns
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.limb(BONE, [[s * (5.5 + i * 1.2), -44 + i * 0.8 + b, 1.2], [s * (8.4 + i * 1.7), -47.6 + i * 1.8 + b, 0.8], [s * (10 + i * 2.2), -51.4 + i * 3 + b, 0.1]], { e: 0.35, d: 0.5 });
  g.limb(R, [[0, -44 + b, 2.4], [0.6, -49 + b * 1.2, 2]]);
  // the mask with the long side plates that hang down like a beard
  g.at(0.8, -53 + b * 1.3, g.s(0.1) * 0.05, () => {
    for (const s of [-1, 1]) g.limb('#cfc4b4', [[s * 3, -2, 1.5], [s * 4.8, 2.6, 1.4], [s * 4, 8.6, 0.9], [s * 4.6, 12, 0.15]], { d: 0.7 });
    g.poly('#ece4d8', [-4.6, -3, -3.6, -6.6, 0, -8.4, 3.6, -6.6, 4.6, -3, 3.8, 1.6, 2.4, 5, 1.8, 9.6, 0, 11, -1.8, 9.6, -2.4, 5, -3.8, 1.6], { soft: 1, d: 1.4 });
    g.line('#8f8478', 0.5, -1, -7.4, -0.2, -5, -1.4, -3); g.line('#8f8478', 0.5, 2.6, -5.6, 1.6, -3.4, 2.2, -1.6);
    for (const s of [-1, 1]) { g.poly('#8f7f78', [s * 1, -1.4, s * 2.9, -2.2, s * 2.7, -0.4, s * 1.3, 0.4], { flat: 1, l: 0 }); g.line('#a89c8e', 0.45, s * 1.6, 2, s * 1, 6); }
    g.line('#8f8478', 0.5, 0, 1.2, 0, 4.4);
  });
}, 9];
// Kozilek: no head at all, only a crown of black stone plates in the air; a chest like a cliff with eyes in it
FIG['zendikar-last2'] = [38, 67, g => { g.grit = 1;
  const F = '#6f7f7c', D = '#46544f', P = '#a58f8f', b = g.s() * 1, u = g.s(0.25) * 1.5;
  for (const [s, a, l] of [[-1, 3.3, 30], [1, -0.15, 30], [-1, 2.7, 24], [1, 0.45, 24]]) g.tent('#5a4a44', s * 5, -9, a, l, 2.4, 0.35, { ph: l * 0.05 + s * 0.2, curl: s * -2.4 * (l > 25 ? 1 : -0.8), amp: 0.9, spot: '#8a766c' });
  for (let i = 0; i < 9; i++) { const s = i - 4; g.tent(i % 2 ? D : '#5d5048', s * 1.7, -17, Math.PI / 2 - s * 0.16, 19, 3, 0.7, { ph: i * 0.21, curl: -s * 0.4, amp: 0.7 }); }
  // left: a mighty arm with a rose claw. right: an arm that splits in two
  g.limb(F, [[-24, -36 + u, 3.4], [-26, -42 + u, 2.9], [-26, -48 + u, 2.2]], { d: 1.3 }); g.limb(F, [[-12, -43 + b, 4.8], [-18, -40 + b, 4.2], [-24, -35.4 + u, 3.6]], { d: 1.7 }); g.claw(P, -26, -50 + u, -1.4, 3.2, 4, '#3a2f33');
  g.limb(F, [[12, -42 + b, 4.6], [19, -37 + b, 3.6], [21, -30 - u, 2.8]], { d: 1.7 });
  g.limb(P, [[21, -30 - u, 2.4], [27, -28 - u, 2], [31, -23 - u, 1.4]]); g.claw(P, 31.6, -22 - u, 0.7, 2.6, 4, '#3a2f33');
  g.limb(P, [[21, -30 - u, 2.2], [23, -23 - u * 0.4, 1.8], [22, -16 - u * 0.4, 1.3]]); g.claw(P, 22, -15 - u * 0.4, 1.6, 2.4, 4, '#3a2f33');
  g.poly(F, [-15, -44 + b, -9, -50 + b, 0, -52 + b, 9, -50 + b, 15, -44 + b, 12, -33 + b, 9, -24, 9, -14, 0, -12, -9, -14, -9, -24, -12, -33 + b], { soft: 1, d: 2.4, e: 1.2 });
  // plates and folds
  for (const s of [-1, 1]) { g.poly(tone2(F, 0.14), [s * 14, -45 + b, s * 8, -50 + b, s * 3, -49 + b, s * 5, -44 + b, s * 11, -40 + b], { soft: 1 }); for (let i = 0; i < 5; i++) g.line(D, 0.8, s * (11 - i * 0.8), -36 + i * 4.4 + b * 0.6, s * 5, -34 + i * 4.4 + b * 0.6, s * 1.4, -35.4 + i * 4.4 + b * 0.6); g.limb('#8f9a92', [[s * 13, -46 + b, 1.2], [s * 17, -51 + b, 0.1]], { e: 0.3 }); }
  g.poly('#94756f', [-5, -39 + b, 5, -39 + b, 3.6, -30, 0, -26, -3.6, -30], { soft: 1, flat: 1, l: 0 });
  // the hole where a head should be, and the eyes that look out of the chest
  g.ell('#232c2c', 0, -48.4 + b, 4.6, 2.5, 0, { flat: 1 }); g.ell('#b8c4bc', 0, -48 + b, 2.5, 1.2, 0, { flat: 1, l: 0 });
  const blink = g.t > 0.9 ? 0.15 : 1;
  for (const [x, y, r] of [[-5.4, -40.6, 1.3], [5.4, -40.6, 1.3], [-7.8, -36.6, 0.9], [7.8, -36.6, 0.9], [0, -35, 1.5]]) { g.ell('#1d2322', x, y + b, r * 1.5, r * 1.1, 0, { flat: 1, l: 0 }); g.ell('#e8b53a', x, y + b, r, r * 0.8 * blink, 0, { flat: 1, l: 0 }); g.dot('#1b1208', x + g.s(0.3) * 0.3, y + b, r * 0.4 * blink); }
  // the crown: black plates with a blue and green shine
  const C = [[-9, -56, 0, -0.5], [-4.6, -59.4, 0.2, -0.2], [0, -58, 0.45, 0], [4.8, -59.6, 0.65, 0.25], [9.4, -55.6, 0.85, 0.5]];
  for (const [x, y, p, a] of C) g.at(x, y + g.s(p) * 1.1 + 2, a + g.s(p + 0.2) * 0.08, () => { g.poly('#1c1f2c', [-2.2, 3, -2.7, -1.6, 0.4, -4.6, 2.5, -1, 1.8, 3.4], { line: '#0a0b12' }); g.poly('#3fb8c9', [-2, -1.2, 0.2, -3.8, -0.4, 0.8], { flat: 1, l: 0 }); g.poly('#8f5fd0', [0.8, -2.8, 2, -0.8, 0.9, 1.6], { flat: 1, l: 0 }); });
  for (const [x, y, p] of [[-29, -14, 0.1], [30, -40, 0.5], [-17, -55, 0.7]]) { const v = g.s(p) * 1.3; g.poly('#2a2e3a', [x - 2, y + v, x - 0.4, y - 3 + v, x + 2, y - 1 + v, x + 1, y + 2.6 + v]); }
}, 8];
