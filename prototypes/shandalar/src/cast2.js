// ---------------------------------------------------------------- Innistrad
const spook = { ghost: 1, skin: '#d5ecff', eye: '#ffffff', halo: '#8fd0ff' };
P_('innistrad-cathar', { c: '#8a8578', skin: '#e0b088', hair: '#3a2618', hairk: 'short', chest: 'coat', c2: '#d9d0bc', skirt: '#8a8578', legs: '#4a4038', boots: '#2a2018', R: 'sword', Ra: 'fore', L: 'torch', La: 'raise', collar: '#6b665a' }, 15, 36);
P_('innistrad-mob', { c: '#2a3448', skin: '#d9a57a', head: 'tricorn', hat: '#24304a', hair: '#4a3020', beard: '#4a3020', chest: 'coat', c2: '#c9a05a', cape: '#1f283a', skirt: '#2a3448', legs: '#2a2a34', boots: '#1a1a20', pad: '#34405a', padk: 'gold', R: 'sword', Ra: 'down', Rw: 2.4, L: 'torch', La: 'raise' }, 16, 36);
P_('innistrad-inquisitor', { c: '#efe3bc', skin: '#d9b088', head: 'mitre', hat: '#efe3bc', robe: '#f2e8c8', trim: '#c98a2a', wide: 6, La: 'up', Ra: 'up', cape: '#d9c58a', chest: 'emblem', c2: '#c9a04a', halo: '#ffe08a', beard: '#8a7a6a', beardl: 4.4 }, 16, 38);
P_('innistrad-flight', { c: '#3a4a58', skin: '#f0d4cc', hair: '#1a2028', hairk: 'wild', robe: '#4a5f6a', trim: '#8a2f3a', wings: angel('#5f7888', { c2: '#e0707a', tip: '#2f3f4a', pairs: 1 }), fly: 1, R: ['avacyn', '#c9c0b0'], Ra: 'out', La: 'cast', chest: 'emblem', c2: '#8a2f3a' }, 22, 38);
P_('innistrad-guard', { ...spook, c: '#4a5a68', skin: '#b8d9d8', head: 'tricorn', hat: '#3a4650', band: '#c9b27a', hair: '#8fb0b8', beard: '#9fc0c4', chest: 'coat', c2: '#a5402f', robe: '#4f6a78', cape: '#5a2f2c', R: ['scimitar', '#e8fbff'], Ra: 'raise', L: 'lantern', La: 'fore' }, 17, 38);
P_('innistrad-youth', { ...spook, c: '#3a4460', skin: '#c8f0ff', head: 'hood', hood: '#2f3854', dark: 1, eye: '#9ff0ff', robe: '#3a4664', claws: 1, wide: 3, La: 'cast', Ra: 'out', L: ['chain', '#8fa0b8'], glove: '#c8f0ff' }, 17, 34);
P_('innistrad-sleuth', { c: '#4a4a50', skin: '#d5b8a0', hair: '#2a2628', hairk: 'wild', chest: 'coat', c2: '#8a8a88', cape: '#33343c', legs: '#3a3a40', boots: '#24242a', R: 'dagger', Ra: 'fore', L: 'lantern', La: 'cast', lean: 0.1 }, 15, 33);
P_('innistrad-skaab', { s: 1.5, bulk: 1.55, c: '#6a5f58', skin: '#a89a88', head: 'rot', stitch: 1, hk: 0.75, chest: 'ribs', rib: '#7a2f2f', bare: 1, wings: { k: 'bat', c: '#b5a888', bone: '#8a7a64', span: 19 }, legs: '#4a3f3a', boots: '#332a28', claws: 1, nail: '#e6dcc8', skirt: '#4f3a34', La: 'out', Ra: 'fore', grit: 1, behind: g => g.tent('#6a5a5a', -5, -16, 3.4, 15, 2.4, 0.3, { curl: -2.8 }) }, 24, 34, 8);
P_('innistrad-grimgrin', { s: 1.5, bulk: 1.75, c: '#8f9ab5', skin: '#b8c0d9', head: 'rot', stitch: 1, hk: 0.8, chest: 'bare', bare: 1, skirt: '#4a5580', legs: '#7a86a8', boots: '#3a4468', L: ['scimitar', '#d9e0ea', { k: 1.6 }], La: 'out', R: ['hammer', '#5a6488'], Ra: 'raise', pad: '#4f5a85', padk: 'spike', belt: '#3a2f4a', grit: 1, behind: g => { for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.35; g.limb('#d9e0ea', [[Math.cos(a) * 4, -20 + Math.sin(a) * 4, 0.9], [Math.cos(a) * 8.6, -20 + Math.sin(a) * 8.6, 0.1]], { flat: 1 }); } } }, 21, 38, 8);
P_('innistrad-ghoul', { c: '#8a7a4a', skin: '#b5b088', head: 'rot', hair: '#4a3420', hairk: 'spikes', robe: '#9a8a54', trim: '#6b5c34', R: ['axe', '#8a9080'], Ra: 'fore', La: 'cast', claws: 1, tilt: 0.25, chest: 'wraps', c2: '#6a2a24' }, 15, 33);
FIG['innistrad-gisa'] = [28, 42, g => { g.grit = 1; const c = '#5f5264', d = '#3d3444', b = g.s() * 0.9, st = g.w ? g.s() * 2 : 0; // a giant made of the bones of an army
  const heap = (x, y, r, n, p) => { g.ell(d, x, y, r, r * 0.95, 0, { d: 1 }); n = Math.ceil(n * 0.36); for (let i = 0; i < n; i++) { const a = i * 2.4 + p, q = r * Math.sqrt((i + 0.5) / n); const X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * 0.95; g.line(i % 3 ? '#8f8094' : '#d0c4c8', 1, X, Y, X + Math.cos(a * 3) * 3.2, Y + Math.sin(a * 3) * 3.2); g.dots('#efe6e4', X, Y); } };
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) heap(q * (5 + i * 0.4) + q * st * (i / 4), -13 + i * 3.6, 3.6 - i * 0.1, 11, i + q);
  heap(0, -18, 6.4, 24, 1); heap(0, -26 + b, 8.4, 40, 2); heap(-9, -31 + b, 5, 20, 3); heap(8, -30 + b, 4.6, 18, 4);
  for (const [x, y, r] of [[-15, -26, 4], [-17, -19, 3.8], [-15, -12, 4.2]]) heap(x + g.s(0.2) * 0.8, y + b, r, 14, x); for (const [x, y, r] of [[13, -27, 3.8], [18, -24, 4.4], [22, -21, 5]]) heap(x, y + g.s(0.4) * 1.4, r, 16, x);
  heap(1, -36 + b * 1.2, 4, 14, 5); g.eye('#a8ff7a', -0.4, -36.4 + b * 1.2, 0.8); g.eye('#a8ff7a', 2.8, -36.4 + b * 1.2, 0.8);
  for (const [x, y, X, Y] of [[-10, -35, -15, -41], [-6, -36, -8, -42], [10, -34, 14, -40], [24, -25, 27, -31], [21, -26, 21, -32]]) g.limb('#8f8a94', [[x, y + b, 0.9], [X, Y + b, 0.1]], { flat: 1 }); }, 8];
P_('innistrad-vault', { s: 1.7, bulk: 1.4, c: '#5a4844', skin: '#b5a094', head: 'demon', ram: 1, hornc: '#2a2226', fireh: 1, chest: 'bare', bare: 1, wings: { k: 'bat', c: '#a5988a', bone: '#7a6a62', span: 19, n: 5 }, skirt: '#3a2e2c', legs: '#6b5a54', claws: 1, nail: '#2a2226', La: 'out', Ra: 'out', tail: '#8a766c', eye: '#ff3a2a', grit: 1 }, 24, 36, 8);
P_('innistrad-stromkirk', { c: '#2a2a34', skin: '#efe0dc', hair: '#2f2220', hairk: 'short', chest: 'plate', plate: '#3f404c', cape: '#4a1a1c', collar: '#2f2f3a', legs: '#22222a', boots: '#16161c', pad: '#3a3b48', padk: 'spike', R: ['great', '#b8c0cc'], Ra: 'fore', La: 'hip', fang: 1, eye: '#ff3a2a' }, 16, 36);
P_('innistrad-voldaren', { c: '#24202e', skin: '#f5e6e6', hair: '#141018', head: 'mitre', hat: '#1f1b2a', robe: '#262236', trim: '#8a90c8', collar: '#3a3450', cape: '#8f98d0', L: ['fire', '#ffb04a'], La: 'raise', Ra: 'out', eye: '#ff3a4a', wide: 4, waist: 0.8, fang: 1 }, 17, 38);
P_('innistrad-markov', { c: '#1f2a28', skin: '#e6efe6', hair: '#14181a', hairk: 'wild', chest: 'coat', c2: '#d9e0d0', cape: '#16241f', collar: '#1f3a30', legs: '#1a2220', boots: '#0f1614', fly: 1, La: 'out', Ra: 'cast', fang: 1, eye: '#ff3a3a', claws: 1, behind: g => { for (let i = 0; i < 6; i++) { const a = g.t * TAU + i * 1.05, x = Math.cos(a) * 13, y = -19 + Math.sin(a * 2) * 6, f = g.s(i * 0.2, 6) * 1; g.line('#0c1210', 1, x - 2, y - f, x, y, x + 2, y - f); } } }, 18, 34);
P_('innistrad-devil', { c: '#8a2a1a', skin: '#a53420', head: 'demon', hornc: '#5a1a10', chest: 'bare', bare: 1, legs: '#7a2214', boots: '#4a120a', R: 'fire', Ra: 'cast', L: 'fire', La: 'out', tail: '#a53420', claws: 1, eye: '#ffe14a', lean: 0.24, thin: 0.85, hk: 1.15, halo: '#ff7a1a' }, 17, 34);
P_('innistrad-sorcerer', { c: '#b8322f', skin: '#d99a72', head: 'tricorn', hat: '#2a1c18', hair: '#2a1a12', chest: 'coat', c2: '#e6dcc8', legs: '#cfc4ac', boots: '#2a2018', R: 'fork', Ra: 'fore', L: 'torch', La: 'raise', skirt: '#b8322f' }, 16, 37);
P_('innistrad-hunter', { bulk: 1.15, c: '#6b4a2c', skin: '#c98f66', hair: '#7a3f1c', hairk: 'wild', beard: '#7a3f1c', padk: 'fur', pad: '#b5803f', L: ['axe', '#a8a49a'], La: 'out', legs: '#4a3826', boots: '#33261a', chest: 'sash', c2: '#8a5a2c', skirt: '#5a3f26', cape: '#7a5a34', Ra: 'hip' }, 16, 33);
H_('innistrad-wolves', { c: '#3a3c42', dark: '#1a1b20', tail: 'bush', mane: '#26272d', eye: '#ffd04a', bulk: 1.3, h: 10, claws: '#d9d3c4', rider: { c: '#b81f2a', skin: '#f2d8c8', hair: '#e0c08a', hairk: 'bob', skirt: '#b81f2a', legs: '#a5182a', cape: '#8f1420', R: ['spear', '#c9ccd4'], Ra: 'fore' } }, 21, 30);
P_('innistrad-mayor', { s: 1.2, bulk: 1.45, c: '#26222a', skin: '#5f5048', head: 'wolf', hk: 1.05, eye: '#ffd04a', chest: 'coat', c2: '#e6dcd0', cape: '#4a1c1c', skirt: '#26222a', legs: '#3a322e', claws: 1, nail: '#efe6d8', La: 'out', Ra: 'raise', padk: 'fur', pad: '#4a3f38', hoof: 0, tail: '#5f5048', grit: 1 }, 18, 35);
H_('innistrad-moonrise', { s: 1.2, c: '#8a6a4a', dark: '#3a281a', tail: 'bush', mane: '#5a3f28', eye: '#ff8a2a', bulk: 1.45, h: 10, claws: '#efe6d8', roar: 1, spines: '#4a3322', grit: 1 }, 21, 30);
P_('innistrad-crone', { c: '#4a3a2c', skin: '#d9ac84', hair: '#d9d3c4', hairk: 'bald', beard: '#e6e0d0', beardl: 8, robe: '#5a4632', cape: '#4a3828', padk: 'fur', pad: '#5a4430', R: ['bough'], Ra: 'fore', lean: 0.18, wide: 3, trim: '#7a6040' }, 15, 34);
C_('innistrad-widow', { s: 1.45, c: '#5a4c3c', dark: '#3a3026', abdomen: '#4a3e30', mark: '#d9d0b0', spines: '#8a7c60', joint: '#c9bfa0', eye: '#d8ff7a', fang: '#f2ead2', reach: 17, n: 4, h: 9, hs: 1.3 }, 26);
P_('innistrad-pilgrim', { c: '#efe2bc', skin: '#f2e0b8', hair: '#fff3d0', hairk: 'dread', robe: '#e8d9a8', trim: '#c9a04a', chest: 'wraps', c2: '#d9c288', halo: '#fff0b0', La: 'out', Ra: 'cast', R: ['orb', '#fff3b0'], behind: g => { for (const [x, p] of [[-11, 0], [11, 0.5]]) { const y = -24 + g.s(p) * 1.6; g.glow('#a8e8e0', x, y, 6, 0.6); g.at(x, y, 0, () => HEAD.skull(g, { skin: '#d9f5ee', eye: '#2a5a58' }), 0.8); } } }, 19, 34);
P_('innistrad-revenant', { ...spook, c: '#2f5a78', skin: '#8fe0f0', hair: '#4fc8e8', hairk: 'wild', head: 'human', eye: '#e6ffff', chest: 'plate', plate: '#3a6a88', robe: '#2f7a98', cape: '#24506a', R: ['sword', '#a8f5ff'], Ra: 'raise', La: 'out', claws: 1, after: g => { for (let i = 0; i < 4; i++) g.flame(-1.4 + i * 1.3, -24, 0.6 + (i % 2) * 0.3, '#3fb8e0', '#c8fbff'); } }, 17, 38);
P_('innistrad-baron', { c: '#2a2430', skin: '#e0b898', hair: '#141014', hairk: 'tail', chest: 'bare', bare: 1, legs: '#24202a', boots: '#e0b898', skirt: '#24202a', cape: '#8f1f2a', R: ['rapier'], Ra: 'out', La: 'hip', fang: 1, eye: '#ff3a3a', fly: 1 }, 17, 34);
P_('innistrad-host', { ...spook, s: 1.35, c: '#a8b8c8', skin: '#e6f2f8', head: 'skull', eye: '#8fe8ff', robe: '#8f9fb8', cape: '#5a6880', La: 'out', Ra: 'out', chest: 'ribs', rib: '#4a5870', halo: '#cfe8ff', after: g => { for (const q of [-1, 1]) { const u = g.s(q * 0.2) * 1.2; g.at(q * 13.6, -14 + u, 0, () => { g.poly('#f0f8fc', [-2.6, -2, 2.6, -2, 2.4, 2.4, -2.4, 2.4], { soft: 1 }); for (let i = 0; i < 5; i++) g.limb('#f0f8fc', [[-2 + i, 1.4, 0.7], [-3 + i * 1.5, 5 + (i % 2) * 0.6, 0.6], [-3.2 + i * 1.7 + g.s(i * 0.1) * 0.4, 9, 0.1]], { flat: 1 }); }); } }, front: g => { g.poly('#2a3444', [-1.8, -8, 1.8, -8, 2, -2, -2, -2]); g.glow('#cff4ff', 0, -5, 6, 0.8); g.poly('#e6fbff', [-1, -7, 1, -7, 1.1, -3, -1.1, -3], { l: 0, flat: 1 }); } }, 20, 34);
P_('innistrad-rutstein', { c: '#4a4632', skin: '#9aa87a', head: 'widehat', hat: '#5a4a2a', hair: '#8a8a6a', beard: '#8a8a6a', chest: 'coat', c2: '#c98a3a', cape: '#3a3626', padk: 'spike', pad: '#8a5a24', spikec: '#ff9a3a', legs: '#3a3828', L: 'lantern', La: 'fore', R: ['staff', '#ffb04a'], Ra: 'fore', skirt: '#4a4632' }, 16, 35);
P_('innistrad-lordW', { s: 1.55, c: '#8a1f2a', skin: '#f5e2dc', hair: '#f08a9a', hairk: 'wild', chest: 'plate', plate: '#d9d5d8', pad: '#e6e2e4', skirt: '#f0ecec', legs: '#4a4048', boots: '#d9d5d8', sleeve: '#a5283a', bracer: '#d9d5d8', wings: angel('#eef3f7', { c2: '#c8d6e0', span: 19 }), fly: 1, R: ['great', '#dfe6ee', { k: 1.25 }], Ra: 'out', L: ['great', '#dfe6ee', { k: 1.25 }], La: 'fore', halo: '#ffb0b8' }, 25, 38, 8);
P_('innistrad-lordU', { s: 1.45, c: '#3a5a9a', skin: '#c9d6ea', hair: '#1c2440', hairk: 'spikes', chest: 'coat', c2: '#a8bce0', robe: '#33508c', trim: '#5f86d0', L: 'bolt', R: 'bolt', La: 'out', Ra: 'out', eye: '#b0e0ff', glove: '#2a3a5a', halo: '#5a8fff', front: (g, b) => { g.ell('#5a4a4a', 0, -4.6 + b, 2.6, 2.2); g.eye('#ffe14a', -0.9, -4.8 + b, 0.5); g.eye('#ffe14a', 1, -4.8 + b, 0.5); } }, 20, 34, 8);
P_('innistrad-lordB', { s: 1.6, c: '#3a3a44', skin: '#8f9a94', head: 'mitre', hat: '#d9cc9a', beard: '#6a7070', beardl: 6, robe: '#8f94a0', trim: '#c9a84a', cape: '#24242c', wide: 7, La: 'out', Ra: 'out', R: ['avacyn', '#4a4a54'], chest: 'emblem', c2: '#c9b87a', eye: '#a8ff8a', claws: 1 }, 20, 38, 8);
P_('innistrad-lordR', { s: 1.45, c: '#2a2438', skin: '#f3e0d6', hair: '#1a1418', hairk: 'short', chest: 'coat', c2: '#f3e0d6', cape: '#a5182a', collar: '#b01c30', legs: '#5a5f80', boots: '#241c24', pad: GOLD, padk: 'gold', R: 'violin', Ra: 'fore', La: 'cast', fang: 1, eye: '#ff3a4a', skirt: '#2a2438' }, 17, 34, 9);
FIG['innistrad-lordG'] = [32, 40, g => { g.grit = 1; const c = '#7a7f3a', d = '#4a5226', b = g.s() * 0.9, j = 2 + Math.max(0, g.s(0.1)) * 2.4; // a mountain of a toad that swallows villages
  for (const q of [-1, 1]) g.limb(d, [[q * 14, -12, 6.4], [q * 21, -14, 4.6], [q * 19, -4, 3.2], [q * 23, -1, 2]], { d: 1.7 });
  g.poly(c, [-20, -4, -20, -18 + b, -13, -29 + b, 0, -32 + b, 13, -29 + b, 20, -18 + b, 20, -4, 0, 0], { soft: 1, d: 2.6, e: 1.4 });
  for (let i = 0; i < 16; i++) { const x = -15 + (i * 7.3) % 30, y = -27 + (i * 4.7) % 14 + b; g.ell(i % 2 ? '#9a9a4a' : d, x, y, 1.2 + (i % 3) * 0.4, 1, 0, { l: 0.4, d: 0.4 }); }
  for (const q of [-1, 1]) { g.ell(c, q * 9, -31 + b, 5, 4.6, 0, { d: 1.2 }); g.ell('#ffb52a', q * 9, -31.4 + b, 3, 2.8 * (g.t > 0.92 ? 0.15 : 1), 0, { l: 0.6 }); g.ell('#1a1408', q * 9 + g.s(0.3) * 0.5, -31.4 + b, 1.8, 0.8 * (g.t > 0.92 ? 0.15 : 1), 0, { flat: 1, l: 0 }); }
  g.poly('#2a1a14', [-15, -20 + b, 0, -23 + b, 15, -20 + b, 12, -12 + j, 0, -9 + j, -12, -12 + j], { soft: 1, flat: 1 }); g.glow('#b8ff5a', 0, -16, 11, 0.55); g.tent('#b5405a', 0, -13 + j, 0.7, 15, 2.6, 1.4, { curl: 1.6, amp: 1.2 });
  for (const x of [-9, -4, 3, 8]) g.line('#c8e88a', 0.7, x, -20 + b, x + 0.6, -13 + j * 0.8); g.poly(tone2(c, 0.18), [-15, -12 + j, 0, -8.6 + j, 15, -12 + j, 13, -3, 0, -1, -13, -3], { soft: 1, d: 1.6 });
  for (const q of [-1, 1]) { g.limb(c, [[q * 12, -9, 3.8], [q * 16, -4, 2.8], [q * 14, -1, 2.2]], { d: 1.2 }); g.claw(c, q * 14, -0.6, q > 0 ? 0.3 : 2.8, 2.2, 4, '#e6dca0'); }
  for (let i = 0; i < 3; i++) g.tent(d, 16 + i * 1.6, -22 + i * 3, -0.6 + i * 0.4, 13, 1, 0.2, { curl: -1.6, ph: i * 0.3, amp: 1.5 }); }, 7];
P_('innistrad-last', { s: 1.7, c: '#22222c', skin: '#f5ece8', hair: '#f3f3f8', hairk: 'long', chest: 'plate', plate: '#34343f', skirt: '#2a2a34', legs: '#1c1c24', boots: '#4a4a56', sleeve: '#2a2a34', wings: angel('#ffffff', { c2: '#dfe6f0', span: 21 }), fly: 1, R: 'avacyn', Ra: 'out', La: 'cast', halo: '#fff3c0', capel: -3 }, 27, 38, 8);
P_('innistrad-last2', { s: 1.7, c: '#1c1830', skin: '#d5dcf5', hair: '#1a1834', hairk: 'wild', chest: 'plate', plate: '#2f2a4a', skirt: '#d5dcf0', legs: '#1a1628', boots: '#2a2444', wings: angel('#2a2c52', { c2: '#1a1a34', tip: '#6a7ad0', span: 22 }), fly: 1, R: ['avacyn', '#8a9ae0'], Ra: 'raise', La: 'out', eye: '#ff2a3a', halo: '#7a5aff', claws: 1 }, 28, 38, 8);
P_('innistrad-rival', { c: '#1f1a26', skin: '#f0e8e8', hair: '#f3f1f6', hairk: 'long', chest: 'coat', c2: '#c9a24a', cape: '#4a0f1c', collar: '#2a2030', pad: '#2f2838', padk: 'gold', legs: '#1a1620', boots: '#0f0c14', R: ['great', '#c9ccd8'], Ra: 'fore', La: 'cast', eye: '#ff9a2a', fang: 1, skirt: '#1f1a26' }, 16, 36);
P_('who-Thalia', { c: '#d9cfb8', skin: '#e8bd98', hair: '#e0b85a', hairk: 'bob', chest: 'plate', plate: '#cfd3d9', cape: '#7a2f2a', legs: '#8a7f6a', boots: '#5a4634', pad: '#cfd3d9', padk: 'gold', skirt: '#e6ddc9', R: 'rapier', Ra: 'fore', La: 'hip' }, 15, 33);

// ---------------------------------------------------------------- New Phyrexia
const porc = { skin: '#efe4da', head: 'porcelain', claws: 1, belt: '#b3372c', grit: 0 };
P_('phyrexia-legion', { ...porc, bulk: 1.1, c: '#cfc8b8', chest: 'plate', plate: '#efe8dc', pad: '#efe8dc', padk: 'spike', spikec: '#fffaf0', legs: '#a83a30', boots: '#efe8dc', bracer: '#efe8dc', skirt: '#a83a30', R: ['scimitar', '#e6e6e0', { k: 1.3 }], Ra: 'out', L: ['scimitar', '#e6e6e0'], La: 'fore', eye: '#ff3a2a' }, 17, 34);
P_('phyrexia-chancellor', { ...porc, c: '#a5402f', chest: 'ribs', rib: '#f3e6d9', skin: '#f3e6d9', wings: { k: 'bat', c: '#c98a5a', bone: '#f0ddc8', span: 18, n: 6 }, fly: 1, legs: '#e0c8b4', boots: '#a5402f', R: ['spear', '#f3e6d9'], Ra: 'fore', La: 'out', bare: 1, crown: 1, thin: 0.85 }, 22, 38);
P_('phyrexia-auriok', { c: '#e6dfd0', skin: '#c98a5a', hair: '#f0eae0', hairk: 'long', chest: 'wraps', c2: '#c9b89a', bare: 1, pad: '#6b5a3a', padk: 'spike', spikec: '#c9a25a', bracer: '#6b5a3a', skirt: '#4a3a24', legs: '#c98a5a', boots: '#5a4830', R: ['staff', '#ffe98a', { wood: '#4a4640' }], Ra: 'fore', La: 'cast', glove: '#c9a25a', paint: '#2a1a10' }, 16, 35);
P_('phyrexia-raksha', { c: '#d9cfc0', skin: '#d9a868', head: 'cat', mane: '#f0d9a8', chest: 'plate', plate: '#e6dfd4', pad: '#efe6da', padk: 'gold', wings: { k: 'gauze', c: '#e6d9c8', span: 13 }, legs: '#b5a48a', boots: '#8a7a64', R: ['spear', '#e6e6e6'], Ra: 'fore', La: 'out', cape: '#c45a34', tail: '#d9a868', fly: 1 }, 18, 36);
P_('phyrexia-gitaxian', { c: '#4a4448', skin: '#7a6a68', head: 'beak', plate: '#c4b8b0', eye: '#5ce0ff', hk: 0.72, chest: 'ribs', rib: '#a89a94', thin: 0.8, lean: 0.24, legs: '#3f3a3e', boots: '#2a2628', claws: 1, La: 'fore', Ra: 'cast', skirt: '#3a5a6a', cape: '#2f3a44' }, 17, 34);
P_('phyrexia-neurok', { c: '#2f5a6a', skin: '#d9b8a8', head: 'neuro', chest: 'plate', plate: '#2f7f8a', legs: '#24444f', boots: '#1a3038', pad: '#2f7f8a', cape: '#1f3a48', R: ['dagger', '#8ff5e0'], Ra: 'fore', L: ['orb', '#4ff0d0'], La: 'cast', skirt: '#24444f' });
P_('phyrexia-brudi', { bulk: 1.15, c: '#4f6a86', skin: '#c9d9e6', head: 'mask', plate: '#d9e6ef', eye: '#1a2a3a', horns: '#2f465f', hornk: 'short', chest: 'ribs', rib: '#e6f2fa', bare: 1, pad: '#2f465f', padk: 'spike', spikec: '#c9d9e6', legs: '#3f5872', boots: '#24364a', claws: 1, La: 'out', Ra: 'out', behind: g => { for (const [x, y, p] of [[-12, -26, 0], [13, -24, 0.4], [-13, -14, 0.7]]) g.ell('#24364a', x, y + g.s(p) * 1.4, 1.5 + g.s(p + 0.2) * 0.3); } }, 18, 34);
P_('phyrexia-thane', { c: '#2a322c', skin: '#d9d3c0', head: 'skull', eye: '#ff3a2a', horns: '#8a9088', hornk: 'curl', hk: 1.05, chest: 'ribs', rib: '#7a2a24', bare: 1, sleeve: '#2a322c', legs: '#24302a', boots: '#141c18', pad: '#1f2822', padk: 'spike', spikec: '#8f9a8a', R: ['axe', '#5a6a60'], Ra: 'raise', La: 'out', claws: 1, skirt: '#16201a', behind: g => { for (let i = 0; i < 8; i++) g.limb('#1a221e', [[-2, -18 + i * 1.2, 0.8], [-9 + g.s(i * 0.1) * 0.6, -21 + i * 1.7, 0.1]], { flat: 1 }); g.tent('#2a3a34', -2, -8, 2.6, 16, 1.5, 0.3, { curl: 2 }); } }, 17, 36);
D_('phyrexia-skithiryx', { s: 1.15, c: '#2f332f', belly: '#c9ccc0', dark: '#1c201d', frill: 'spikes', spine: '#dfe0d4', frillc: '#1c201d', hornc: '#dfe0d4', eye: '#a8ff3a', breath: '#8fe02a', claw: '#e6e6da', neck: 13, beardm: '#1c201d' });
P_('phyrexia-slobad', { s: 0.92, c: '#7a4f24', skin: '#c98a3a', head: 'goblin', goggles: 1, hk: 1.4, pad: '#5a5a62', chest: 'plate', plate: '#8a6a3a', legs: '#4a3420', R: ['hammer', '#8a8f98'], Ra: 'raise', L: 'gears', La: 'fore', boots: '#3a2a1c', skirt: '#5a3a1c' });
P_('phyrexia-vulshok', { bulk: 1.2, c: '#5a2f24', skin: '#a8674a', hair: '#1a1210', hairk: 'spikes', chest: 'furnace', pad: '#3a3840', padk: 'spike', spikec: '#ff7a3a', bare: 1, bracer: '#3a3840', legs: '#33282a', boots: '#1f1a1c', R: 'firehammer', Ra: 'raise', La: 'hip', beard: '#1a1210', beardl: 4.6, skirt: '#4a2420', cape: '#2a2024' }, 17, 38);
P_('phyrexia-solphim', { s: 1.6, c: '#4a3a44', skin: '#c9d3e6', head: 'porcelain', plate: '#c9d3e6', gum: '#ff7a2a', halo: '#ff7a2a', chest: 'furnace', robe: '#7a2f1a', trim: '#ffb02a', wide: 3, La: 'out', Ra: 'out', R: ['fire', '#ff5a1a'], L: ['fire', '#ff5a1a'], claws: 1, bracer: '#5a3a34', pad: '#5a5468', padk: 'spike', behind: (g, b) => { g.ring('#3a3440', 1.2, 0.4, -23, 8); g.ring('#a8b4d0', 1, 0.4, -23, 7); for (let i = 0; i < 9; i++) { const a = -Math.PI + i / 8 * Math.PI; g.limb('#a8b4d0', [[0.4 + Math.cos(a) * 7, -23 + Math.sin(a) * 7, 0.8], [0.4 + Math.cos(a) * 11, -23 + Math.sin(a) * 11, 0.1]], { flat: 1 }); } } }, 19, 37, 9);
P_('phyrexia-swarm', { c: '#6b6a2c', skin: '#b8b45a', head: 'bug', eye: '#1c1c08', chest: 'ribs', rib: '#3a3a14', bare: 1, thin: 0.8, robe: '#4a4a20', trim: '#8f9a3a', claws: 1, L: ['orb', '#d8ff3a'], La: 'cast', R: ['orb', '#d8ff3a'], Ra: 'cast', horns: '#8a8640', hornk: 'tall', pad: '#5a5a24', padk: 'spike', behind: g => { for (const q of [-1, 1]) for (let i = 0; i < 2; i++) g.limb('#8a8640', [[q * 3, -15 + i * 3, 0.9], [q * 9, -19 + i * 5 + g.s(i * 0.2), 0.7], [q * 12, -13 + i * 5, 0.1]], { flat: 1 }); } }, 17, 36);
P_('phyrexia-migloz', { s: 1.35, bulk: 1.6, c: '#4a5a54', skin: '#7a8a80', head: 'wolf', hk: 0.8, eye: '#ff3a2a', chest: 'cracks', c2: '#ff4a2a', legs: '#5a2a26', boots: '#2f3a36', pad: '#8a3a30', padk: 'spike', spikec: '#c9d0c4', claws: 1, La: [6, 4, 5, 13], Ra: [6, 4, 5, 13], lean: 0.14, grit: 1, belt: 0, bracer: '#8a3a30' }, 18, 31, 8);
P_('phyrexia-splicer', { s: 1.1, c: '#2f5a5c', skin: '#8fc4bc', head: 'full', metal: '#4a7a78', eye: '#ff4a2a', chest: 'ribs', rib: '#1a3a3c', bare: 1, bracer: '#244a4c', legs: '#24464a', boots: '#142c30', claws: 1, La: 'raise', Ra: 'cross', pad: '#3a6a68', padk: 'spike', horns: '#1f3a3c', hornk: 'curl', behind: g => g.tent('#24464a', -3, -16, -2.4, 18, 1.6, 0.2, { curl: 3.6, amp: 0.8 }) }, 17, 34);
FIG['phyrexia-thrun'] = [27, 34, g => { g.grit = 1; const c = '#a59a4a', d = '#6a6430', m = '#4a4c3a', b = g.s() * 0.8, st = g.w ? g.s() * 1.8 : 0; // plates of copper moss, fists like tree stumps
  for (const q of [-1, 1]) g.limb(d, [[q * 5, -11, 3.8], [q * 6 + q * st, -5, 3.2], [q * 6.4 + q * st, -1.4, 2.8]], { d: 1.2 });
  g.poly(c, [-13, -17 + b, -10, -27 + b, 0, -31 + b, 10, -27 + b, 13, -17 + b, 7, -8, -7, -8], { soft: 1, d: 2, e: 1.1 }); for (const [x, y] of [[-6, -25], [2, -27], [7, -22], [-2, -18], [4, -14]]) { g.ell('#e6d23a', x, y + b, 1.1, 0.9, 0, { l: 0.5, flat: 1 }); }
  for (const q of [-1, 1]) { const u = g.s(q * 0.25) * 1.2; g.poly(m, [q * 8, -31 + b, q * 17, -28 + b, q * 16, -20 + b, q * 8, -22 + b], { soft: 1, d: 1.2 }); g.limb(c, [[q * 13, -23 + b, 3.6], [q * 19, -17 + u, 3.2], [q * 19, -8 + u, 4]], { d: 1.4 }); g.poly(m, [q * 14.6, -10 + u, q * 23.6, -10 + u, q * 23, -1 + u * 0.4, q * 15, -1 + u * 0.4], { soft: 1, d: 1.4 }); for (let i = 0; i < 3; i++) g.line('#24261a', 0.8, q * (16.6 + i * 2.4), -5 + u, q * (16.6 + i * 2.4), -1.2 + u * 0.4); }
  g.poly(tone2(c, 0.15), [-4, -25 + b, 0, -29 + b, 6, -26 + b, 7.4, -21 + b, 2, -18.6 + b, -3.4, -20 + b], { soft: 1, d: 1 }); g.eye('#ffe14a', 0.6, -24.6 + b, 0.8); g.eye('#ffe14a', 4.6, -24.6 + b, 0.8); g.line('#2a2414', 1, 0, -21 + b, 5.6, -21 + b); for (const x of [1, 2.8, 4.6]) g.limb('#f2ead2', [[x, -20.8 + b, 0.5], [x, -23 + b, 0.1]], { flat: 1 }); }, 8];
P_('phyrexia-sylvok', { c: '#4a7a3a', skin: '#d9b48a', hair: '#8a4a24', hairk: 'long', ears: 'elf', robe: '#3f6b34', trim: '#8a9a5a', chest: 'plate', plate: '#6a7a4a', pad: '#5a8a3f', padk: 'spike', spikec: '#8fc45a', cape: '#33582c', R: 'bough', Ra: 'fore', La: 'cast', L: ['orb', '#a8ff7a'] });
P_('phyrexia-ezuri', { s: 1.05, c: '#33404a', skin: '#b8c8cc', head: 'full', metal: '#dfe8ea', eye: '#6affc0', horns: '#2a343c', hornk: 'tall', chest: 'ribs', rib: '#c9d8dc', bare: 1, pad: '#2a343c', padk: 'spike', spikec: '#dfe8ea', legs: '#2f3c44', boots: '#1a2228', claws: 1, La: 'raise', Ra: 'out', cape: '#2f5a4c', skirt: '#2f5a4c', bracer: '#5a6a70' }, 17, 36);
P_('phyrexia-malcator', { s: 1.3, c: '#7f98b0', skin: '#cfdfec', head: 'porcelain', plate: '#dfeaf3', gum: '#8a2f34', crown: 1, hk: 0.8, robe: '#5f7a98', trim: '#cfe6f5', cape: '#8a2a30', wide: 3, La: 'cast', Ra: 'cast', claws: 1, L: ['orb', '#a8e0ff'], R: ['orb', '#a8e0ff'], behind: g => { for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { const p = g.tent('#4a6078', q * 2, -13 + i * 4, q > 0 ? -0.3 + i * 0.5 : 3.44 - i * 0.5, 13, 1.1, 0.5, { curl: -q * 1.4, ph: i * 0.3 + q * 0.2 }); g.glow('#bfeaff', p[0], p[1], 4, 0.8); g.dot('#eaf9ff', p[0], p[1], 1); } } }, 20, 34);
P_('phyrexia-aron', { bulk: 1.2, c: '#33323a', skin: '#8a8088', head: 'full', metal: '#45444e', spikes: 1, eye: '#ff3a2a', chest: 'plate', plate: '#4f4e5a', pad: '#45444e', padk: 'spike', spikec: '#8f8e9c', legs: '#3a3942', boots: '#24232a', cape: '#5a1c1c', R: ['great', '#6a6874', { k: 1.15 }], Ra: 'out', La: 'out', claws: 1, skirt: '#24232a', grit: 1 }, 18, 37);
FIG['phyrexia-swarmlord'] = [25, 42, g => { g.grit = 1; const c = '#8a7a2c', d = '#5a4f1c', b = g.s() * 0.8; // an upright insect with four sickles
  g.tent(d, 0, -10, 1.4, 24, 4, 0.4, { curl: 4.6, amp: 0.4, n: 12 });
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const u = g.s(i * 0.2 + (q > 0 ? 0.3 : 0)) * 1.4, y = -28 + i * 6 + b; g.limb(d, [[q * 3, y, 1.7], [q * 11, y - 5 + u, 1.5]], { d: 0.6 }); g.limb('#b5a24a', [[q * 11, y - 5 + u, 1.6], [q * (19 - i), y - 9 + u, 1.4], [q * (20 - i), y - 1 + i * 2 + u, 1], [q * (14 - i), y + 4 + i + u, 0.1]], { d: 0.6 }); }
  g.limb(c, [[0, -7, 4], [1, -15, 5.2], [-1, -24 + b * 0.6, 4.8], [1.4, -32 + b, 3.6]], { d: 1.8 }); for (let i = 0; i < 8; i++) g.line('#a83a24', 0.9, -2.6, -10 - i * 2.8, 3, -11 - i * 2.8); for (let i = 0; i < 5; i++) g.limb('#c9b85a', [[-3.4, -14 - i * 4, 1], [-8, -17 - i * 4, 0.1]], { flat: 1 });
  g.at(2.4, -35 + b * 1.2, 0, () => { g.poly(c, [-3.6, 2, -4, -3, 0, -6, 4.6, -3.4, 7, 1, 3, 3.4], { soft: 1, d: 1 }); g.limb('#b5a24a', [[-2, -4, 1.2], [-6, -7, 1], [-4, -11, 0.1]], { flat: 1 }); for (const q of [0, 1]) g.limb('#e6d98a', [[3 + q * 2, 2, 0.8], [6 + q * 2, 5 + g.s(0, 2) * 0.4, 0.6], [4 + q, 7, 0.1]], { flat: 1 }); g.eye('#ff4a2a', 1.6, -2, 0.9); g.eye('#ff4a2a', 4.4, -1.6, 0.6); }); }, 9];
P_('phyrexia-selenia', { s: 1.1, c: '#f0e6da', skin: '#f3ebe0', head: 'porcelain', hy: -0.4, gum: '#2f7a7a', robe: '#8a1420', trim: '#f0e6da', chest: 'ribs', rib: '#8a1420', wings: angel('#a51a20', { c2: '#6b0f16', span: 18 }), fly: 1, La: 'out', Ra: 'out', L: ['scimitar', '#eef5f0', { k: 1.1 }], R: ['scimitar', '#eef5f0', { k: 1.1 }], claws: 1, after: g => { g.poly('#f6efe4', [-7, -23.4, 0.4, -29, 8, -23.4, 5, -23, 0.4, -25.6, -4, -23], { d: 0.7 }); } }, 23, 38);
P_('phyrexia-lordW', { s: 1.7, c: '#cfc2a0', skin: '#e6dcc0', head: 'porcelain', plate: '#efe6d0', crown: 1, hk: 0.85, chest: 'ribs', rib: '#5a7a3a', robe: '#a5986a', trim: '#5f7a4a', wings: angel('#4f3a5a', { c2: '#6b4a34', tip: '#c9a25a', span: 20 }), fly: 1, R: ['spear', '#efe6d0', { a: 1.2 }], Ra: 'fore', La: 'cast', claws: 1, horns: '#efe6d0', hornk: 'curl', pad: '#efe6d0', padk: 'spike' }, 25, 36, 8);
P_('phyrexia-lordU', { s: 1.75, c: '#33485f', skin: '#8fa8be', head: 'beak', plate: '#dfeaf2', eye: '#5ce0ff', chest: 'ribs', rib: '#dfeaf2', bare: 1, thin: 0.85, bulk: 1.1, robe: '#2a3d52', trim: '#5f8fb0', pad: '#dfeaf2', padk: 'spike', spikec: '#f3f9ff', claws: 1, nail: '#dfeaf2', La: 'out', Ra: 'cast', lean: 0.1, halo: '#4fa8ff', behind: g => { for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { const u = g.s(i * 0.3 + q * 0.2) * 1.2; g.limb('#4f6a85', [[q * 3, -14 + i * 3, 1], [q * 9, -17 + i * 6 + u, 0.8], [q * 12, -11 + i * 5 + u, 0.6]]); g.claw('#dfeaf2', q * 12.2, -10.6 + i * 5 + u, 1.4, 1.3); } for (let i = 0; i < 5; i++) g.tent('#24364a', -2, -20 + i, 3.4 + i * 0.12, 9, 0.7, 0.2, { ph: i * 0.2 }); } }, 21, 35, 9);
const QUEEN = { s: 1.35, half: 1, c: '#7a1a24', skin: '#ead2c8', hair: '#1a1014', hairk: 'long', head: 'human', eye: '#ff3a3a', chest: 'emblem', c2: '#a5202c', belt: 0, bare: 1, claws: 1, La: 'out', Ra: 'out', horns: '#efe0cc', hornk: 'curl', waist: 0.8, halo: '#ff5a4a', L: ['mist', '#1a1218'], R: ['mist', '#1a1218'] };
FIG['phyrexia-lordB'] = [40, 58, g => { g.grit = 1; const c = '#4a3f4a', d = '#2a232c', B = '#d9c8b4', b = g.s() * 0.9; // a pale queen who grows out of a huge many-legged beast
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const p = i * 0.25 + (q > 0 ? 0.5 : 0), a = g.s(p) * (g.w ? 2.6 : 0.6), l = g.w ? Math.max(0, g.s(p + 0.25)) * 2 : 0, X = q * (31 - Math.abs(i - 1.2) * 4.4) + a; g.limb(i % 2 ? c : d, [[q * 7, -15 + i, 3], [q * (18 - i), -27 + i * 3.4 + b * 0.5 - l, 2.2], [X, -0.6 - l + i * 0.3, 0.4]], { d: 0.9 }); g.limb(B, [[q * (18 - i), -28 + i * 3.4 + b * 0.5 - l, 1], [q * (21 - i), -33 + i * 3.4 + b * 0.5 - l, 0.1]], { flat: 1 }); }
  g.tent(d, -6, -14, 3, 26, 4.4, 0.4, { curl: 2.2, amp: 0.6, n: 10 });
  g.poly(c, [-14, -13 + b, -10, -23 + b, 0, -27 + b, 11, -23 + b, 15, -13 + b, 9, -6, -8, -6], { soft: 1, d: 2, e: 1 });
  for (let i = 0; i < 6; i++) { g.limb(B, [[-9 + i * 3.6, -22 + Math.abs(i - 2.5) + b, 1], [-8.4 + i * 3.4, -15 + b, 0.8], [-6 + i * 2.4, -9, 0.2]], { flat: 1 }); }
  // jaws of the beast
  const j = Math.max(0, g.s(0.1)) * 1.4; g.poly('#6a1420', [-7, -13 + b, 7, -13 + b, 5, -6 + j, -5, -6 + j], { soft: 1, flat: 1 }); for (let i = 0; i < 6; i++) { g.limb('#f3e8d9', [[-5.4 + i * 2.2, -13 + b, 0.8], [-5 + i * 2, -9.4, 0.1]], { flat: 1 }); g.limb('#f3e8d9', [[-4.4 + i * 1.8, -5.6 + j, 0.7], [-4 + i * 1.7, -8.6 + j, 0.1]], { flat: 1 }); }
  seated(g, QUEEN, 0, -25 + b, 1.35, 'grown');
}, 9];
FIG['phyrexia-lordR'] = [30, 42, g => { g.grit = 1; const c = '#5a2a28', d = '#331a1c', B = '#d9d0c8', b = g.s() * 0.8; // hunched, a long smooth skull with a furnace behind the teeth
  g.x.translate(-3, 0); g.tent(d, -10, -14, 2.8, 24, 3, 0.3, { curl: 1.8, amp: 0.8, n: 10 });
  for (const [x, p] of [[-8, 0], [-3, 0.5]]) { const s = g.w ? g.s(p) * 3 : 0; g.limb(x < -5 ? c : d, [[x, -15, 4], [x + 4, -9, 2.8], [x - 1 + s, -4, 1.8], [x + 3 + s, -0.8, 1.4]], { d: 1.1 }); g.claw(B, x + 3.4 + s, -0.8, 0.2, 1.7); }
  g.poly(c, [-13, -16 + b, -10, -26 + b, 2, -31 + b, 11, -26 + b, 10, -17, 2, -11, -8, -11], { soft: 1, d: 1.9, e: 1 }); g.glow('#ff6a1a', 4, -20 + b, 9 + g.s(0, 2), 0.85); for (let i = 0; i < 5; i++) { g.line('#ff9a2a', 1.3, 0 + i * 2, -25 + b, 0.6 + i * 1.7, -15); g.limb(B, [[-1 + i * 2, -26 + b, 0.7], [-0.6 + i * 1.8, -14, 0.4]], { flat: 1, l: 0.6 }); }
  for (let i = 0; i < 6; i++) g.limb(B, [[-10 + i * 3, -26 - Math.sin(i / 5 * 3) * 4 + b, 1.2], [-15 + i * 3, -33 - Math.sin(i / 5 * 3) * 4 + b, 0.1]], { flat: 1 });
  for (const q of [0, 1]) { const u = g.s(q * 0.4) * 1.4; g.limb(q ? c : d, [[6 + q * 3, -25 + b, 2.7], [13 + q * 4, -18 + u, 2.1], [18 + q * 3, -11 + u, 1.6]], { d: 0.9 }); g.claw(B, 18.6 + q * 3, -10 + u, 1.1, 2.6, 4); }
  g.at(13, -31 + b * 1.3, 0.12 + g.s(0.2) * 0.05, () => { const j = 1 + Math.max(0, g.s(0.1)) * 1.6; g.limb(c, [[-8, 3, 3.2], [-2, 0, 2.6]]); g.glow('#ff7a1a', 5, 3, 7, 0.8); g.poly('#ffb02a', [1, 1.6, 9.4, 2, 8.4, 3.4 + j, 1.4, 4], { flat: 1, l: 0 }); g.poly(B, [1, 3 + j * 0.5, 9, 3 + j, 7.6, 5.4 + j, 1.4, 5.4 + j * 0.5], { d: 0.6 }); g.poly('#e6ddd4', [-5, 0, -3, -5, 3, -6.4, 9, -3.4, 11.6, 1, 9.6, 2.4, 2, 2.4, -3, 2.6], { soft: 0, d: 1.1 }); for (let i = 0; i < 5; i++) { g.line('#fffaf0', 0.8, 3 + i * 1.6, 2, 3 + i * 1.6, 3.8); g.line('#5a1a10', 0.35, 3.8 + i * 1.6, 2, 3.8 + i * 1.6, 3.4); } g.line('#a89c92', 0.6, -2, -3.4, 3, -4.4, 8, -1.6); for (const q of [0, 1]) g.limb(c, [[-3 + q, -3, 1.3], [-9 + q * 2, -7 - q * 2, 0.1]], { flat: 1 }); }); }, 9];
H_('phyrexia-lordG', { s: 1.7, c: '#6b3230', dark: '#3a1a1c', tail: 'spike', bulk: 1.4, h: 10.5, hk: 'skull', horns: 'crown', hornc: '#efe9df', mane: '#2f1c1c', claws: '#efe9df', eye: '#ff3a2a', grit: 1, spines: '#2a1818', roar: 1, belly: '#a5524a', hx: 1.6, hy: 2 }, 23, 29);
P_('phyrexia-last', { s: 1.9, c: '#efe4d8', skin: '#a5302c', head: 'porcelain', plate: '#fbf6ee', gum: '#a5202a', crown: 1, hk: 0.95, chest: 'plate', plate2: 1, bulk: 0.95, sleeve: '#a5302c', bracer: '#f6efe4', glove: '#f6efe4', pad: '#fbf6ee', padk: 'spike', spikec: '#fbf6ee', robe: '#f6efe4', trim: '#a5202a', cape: '#a5202a', wide: 0, claws: 1, nail: '#a5202a', La: 'out', Ra: 'cast', R: ['spear', '#fbf6ee', { k: 1.15 }], halo: '#ffe6d9', waist: 0.75, legs: '#efe4d8', front: (g, b, sh) => { for (let i = 0; i < 4; i++) for (const q of [-1, 1]) g.line('#a5202a', 0.6, 0.2, sh + 2 + i * 1.4, q * 2.8, sh + 1.2 + i * 1.4); } }, 23, 36, 8);
P_('phyrexia-rival', { s: 1.05, c: '#5a3f34', skin: '#b58a72', hair: '#1c1412', hairk: 'dread', chest: 'ribs', rib: '#6b2f28', bare: 1, snake: '#6a4438', horns: '#c9b8a0', hornk: 'tall', paint: '#e6e0d4', R: ['scimitar', '#8a9a88', { k: 1.35 }], Ra: 'raise', La: 'out', claws: 1, eye: '#8fff6a', pad: '#4a3a30', padk: 'spike', bracer: '#4a3a30', belt: 0, waist: 0.85 }, 18, 37);
FIG['who-Urabrask’s envoy'] = null;

// ---------------------------------------------------------------- Shandalar
H_('shandalar-houndmaster', { c: '#efe8d8', dark: '#b5a888', tail: 'bush', mane: '#e0d6c0', eye: '#ff9a2a', roar: 1, bulk: 1.15, claws: '#4a4038', marks: (g, b, H) => { g.line('#4a3420', 1.8, 5, -H - 6.8 + b, 7.6, -H - 1.4 + b); for (let i = 0; i < 3; i++) g.limb(STEEL, [[5.2 + i, -H - 6 + i * 2 + b, 0.5], [3.4 + i, -H - 7.4 + i * 1.6 + b, 0.1]], { flat: 1 }); } });
P_('shandalar-knight', { c: '#5a5670', skin: '#d9a888', hair: '#4a2f24', hairk: 'mohawk', chest: 'plate', plate: '#8a88a8', pad: '#a8a4c4', padk: 'gold', legs: '#7a7898', boots: '#5a5878', bracer: '#8a88a8', R: ['great', '#e0b0d8'], Ra: 'fore', La: 'hip', skirt: '#4a3f6a', cape: '#5a4a8a' });
FIG['shandalar-cleric'] = FIG['innistrad-inquisitor'];
P_('shandalar-angel', { c: '#d9d06a', skin: '#efd0b8', hair: '#2f2024', hairk: 'bob', robe: '#3a3438', trim: '#5a5058', wings: angel('#a8d9ff', { c2: '#6fb0f0', a: 0.8 }), fly: 1, L: ['book', '#7a3a2a'], La: 'fore', Ra: 'cast', bare: 1, halo: '#9fd8ff', waist: 0.85 }, 22, 34);
P_('shandalar-raider', { c: '#a5522f', skin: '#8fb8d0', head: 'fish', finc: '#c9702f', hair: '#2a1c24', horns: '#efe0c4', robe: '#8a3f2a', trim: '#efc06a', collar: '#c9702f', R: ['bough', '#8a4a2c'], Ra: 'fore', L: ['orb', '#ffe0a0'], La: 'fore', pad: '#c9702f', crest: 0 }, 15, 36);
P_('shandalar-apprentice', { c: '#7a1c34', skin: '#d9b48a', head: 'hood', hood: '#6b162c', dark: 1, eye: '#6affe0', robe: '#7a1c34', trim: '#e0b04a', cape: '#5a1226', pad: GOLD, padk: 'spike', spikec: '#ffe08a', bracer: GOLD, glove: GOLD, R: ['scimitar', '#ffe08a', { k: 1.2 }], Ra: 'fore', L: ['orb', '#6affe0'], La: 'cast' }, 16, 34);
P_('shandalar-drake', { c: '#4f86c4', skin: '#6fa8e0', head: 'fish', finc: '#d95a7a', hair: '#e0708a', chest: 'bare', bare: 1, legs: '#5a90cc', boots: '#4a7ab0', skirt: '#5a5f9a', padk: 'fur', pad: '#c96a8a', L: ['orb', '#ff7ac0'], La: 'cast', Ra: 'down', behind: g => { const a = g.t * TAU, x = Math.cos(a) * 12, y = -26 + Math.sin(a) * 4, f = g.s(0, 5) * 2; g.poly('#a8c4e8', [x - 5, y - 2 - f, x, y - 0.6, x + 5, y - 2 - f, x + 1, y + 1.4, x - 3, y + 1], { d: 0.4 }); } }, 18, 34);
P_('shandalar-tinker', { c: '#4a3f68', skin: '#c98f66', hair: '#5a3a24', hairk: 'short', beard: '#5a3a24', beardl:  3.6, chest: 'coat', c2: '#d9cfc0', robe: '#4a3f68', trim: '#c9a25a', pad: '#8a7ab0', padk: 'gold', collar: '#5a4f80', L: 'gears', La: 'fore', Ra: 'cast', behind: g => { const x = 10, y = -25 + g.s() * 1.5; g.ell('#c98a3a', x, y, 2.2, 1.3); for (const q of [-1, 1]) g.line('#e6f2ff', 1.1, x, y - 1.4, x + q * 4 * Math.abs(g.s(0.1, 6)), y - 2.6); g.eye('#5cf0ff', x + 0.8, y, 0.5); } }, 16, 34);
W_('shandalar-serpent', { s: 1.25, c: '#2f7f8c', belly: '#8fd0c8', fins: '#1c5a68', head: 'sea', eye: '#d8ff8a' });
P_('shandalar-robber', { c: '#3a2f4a', skin: '#c9c0a8', head: 'skull', eye: '#b06aff', chest: 'plate', plate: '#4a4058', pad: '#3a3046', padk: 'spike', spikec: '#8a80a0', cape: '#4a2f7a', legs: '#2f2838', boots: '#1c1824', L: ['skull', '#a86aff'], La: 'cast', R: ['axe', '#8a84a0'], Ra: 'fore', skirt: '#3a2a5a', bulk: 1.15 }, 17, 34);
P_('shandalar-rats', { c: '#8a8078', skin: '#a89a90', head: 'wolf', hk: 0.9, eye: '#ff3a3a', padk: 'spike', pad: '#7a5a4a', spikec: '#e6dccc', chest: 'plate', plate: '#9a7a64', legs: '#7a6e66', boots: '#5a4f48', tail: '#d9a8a0', L: ['flail', '#7a7a80'], La: 'out', Ra: 'raise', claws: 1, lean: 0.22, skirt: '#6a5a4c', bulk: 1.15, after: g => { for (const [x, p] of [[-12, 0], [12, 0.4]]) { const u = Math.abs(g.s(p, 3)) * 0.8; g.tent('#d9a8a0', x - 2, -1.4, 3, 5, 0.4, 0.1, { n: 4 }); g.ell('#5b5560', x, -2 - u, 2.6, 1.6); g.ell('#5b5560', x + 2.4, -2.4 - u, 1.4, 1.1); g.dot('#ff4a4a', x + 2.9, -2.7 - u, 0.35); } } }, 19, 32);
P_('shandalar-vampire', { c: '#1f1a20', skin: '#ead8d8', hair: '#14100f', hairk: 'long', horns: '#241c22', hornk: 'tall', chest: 'plate', plate: '#3a3038', cape: '#1a1418', legs: '#1c181e', boots: '#100c10', L: ['rapier', '#e6dcd0'], La: 'raise', R: ['fire', '#ffb04a', { k: 0.8 }], Ra: 'cast', fly: 1, eye: '#ff3a3a', fang: 1, pad: '#2a2228', padk: 'spike' }, 17, 38);
P_('shandalar-necro', { c: '#1f1c22', skin: '#d5d0d8', hair: '#1a1418', hairk: 'wild', robe: '#24202a', trim: '#4a4450', bare: 1, chest: 'emblem', c2: '#d5d0d8', R: ['hammer', '#6a6a6a'], Ra: 'fore', La: 'cast', L: ['skull', '#8fff8a'], eye: '#a8ffb0', waist: 0.8, claws: 1 });
P_('shandalar-demon', { s: 1.2, c: '#7a2018', skin: '#d9bca8', head: 'demon', ram: 1, hornc: '#c9602a', chest: 'bare', robe: '#8a2418', trim: '#5a120c', cape: '#6b1a12', sleeve: '#d9bca8', bare: 1, claws: 1, nail: '#1a0c0a', La: 'up', Ra: 'up', eye: '#ffd02a', chin: 1, wings: { k: 'bat', c: '#4a1410', span: 14 }, thin: 0.8 }, 19, 36);
FIG['shandalar-goblin'] = FIG['ravnica-rival'];
P_('shandalar-barbarian', { bulk: 1.05, c: '#a5702f', skin: '#eab890', hair: '#f08a2a', hairk: 'wild', padk: 'fur', pad: '#c9c0b4', chest: 'plate', plate: '#c98a34', bracer: '#8a5a2a', bare: 1, skirt: '#8a5a2a', legs: '#7a4f28', boots: '#c9b89a', R: ['axe', '#c9d3dc', { k: 1.25 }], Ra: 'fore', La: 'hip' });
P_('shandalar-minotaur', { s: 1.1, bulk: 1.45, c: '#8a3a1c', skin: '#a5522a', head: 'mino', hair: '#5a1f10', beard: '#7a2a14', chest: 'plate', plate: '#c97a34', pad: '#b5602a', padk: 'spike', bare: 1, skirt: '#4a1f14', legs: '#8a4424', hoof: 1, R: 'firehammer', Ra: 'raise', La: 'fore', eye: '#ffd04a' }, 18, 39);
P_('shandalar-pyro', { c: '#6b3a2a', skin: '#a8694a', hair: '#2a1814', hairk: 'dread', chest: 'plate', plate: '#8a6a54', pad: '#9a7a5a', skirt: '#8a2a1c', legs: '#5a3428', boots: '#3a2420', cape: '#8f2a1c', R: 'firehammer', Ra: 'raise', La: 'fore', bracer: '#7a5a44' }, 17, 38);
D_('shandalar-dragon', { c: '#4f4f8a', belly: '#c98a6a', dark: '#a52f4a', frill: 'fins', frillc: '#3fb8b0', eye: '#ffe14a', spine: '#c43a5a', hornc: '#3a2f5a' });
P_('shandalar-elf', { c: '#3a5a2c', skin: '#e0b898', hair: '#c9a05a', hairk: 'wreath', ears: 'elf', horns: '#b5803a', hornk: 'curl', robe: '#2f4a2c', trim: '#5a7a3a', bracer: '#4a6a34', pad: '#5a7a3a', padk: 'spike', spikec: '#8fc45a', R: 'bow', Ra: 'fore', L: ['orb', '#ff5a6a', { k: 0.6 }], La: 'fore', bare: 1, waist: 0.85 }, 16, 36);
C_('shandalar-spider', { c: '#4a3a5a', dark: '#5a3f8a', abdomen: '#3a2f48', mark: '#e0823a', reach: 16, n: 4, joint: '#8a6ac0', torso: { c: '#cfd9c0', skin: '#c9d9b8', hair: '#f0f4ea', hairk: 'wild', head: 'human', eye: '#a8ffb0', La: 'out', Ra: 'out', bare: 1, chest: 'wraps', c2: '#eef4ea', belt: 0, claws: 1 }, behind: 0 }, 28);
P_('shandalar-snake', { c: '#6b6a2c', skin: '#b5a84a', head: 'cobra', metal: '#a5962f', stripe: '#6a5f1c', hk: 0.72, chest: 'wraps', c2: '#6b3a24', bare: 1, snake: '#a5962f', skirt: '#7a3a24', R: 'bow', Ra: 'out', La: 'fore', belt: '#5a2f1c', eye: '#ff7a2a' }, 18, 33);
H_('shandalar-packleader', { c: '#e6e2ea', dark: '#8f8aa0', tail: 'bush', mane: '#f3f0f5', eye: '#ffd04a', bulk: 1.15, h: 9.6, saddle: '#2f6a34', rider: { c: '#4a6a4a', skin: '#dcb090', hair: '#c9a05a', hairk: 'long', ears: 'elf', head: 'helm', metal: '#b8c0c4', cape: '#2f7a3a', R: 'sword', Ra: 'raise', chest: 'plate', plate: '#a8b0b4', legs: '#5a5f54' } }, 20, 27);
FIG['shandalar-dino'] = [34, 38, g => { g.grit = 1; const c = '#4a8272', d = '#2c5249', b = g.s() * 0.8, st = g.w ? g.s() * 3 : 0, j = 1.4 + Math.max(0, g.s(0.1)) * 3; g.x.translate(-3, 0); // a thunder lizard with a huge jaw and feathers
  g.tent(c, -8, -16, 3.1, 24, 4.6, 0.4, { curl: 0.7, amp: 0.7, n: 10 });
  for (const q of [1, 0]) { const s = q ? -st : st; g.limb(q ? d : c, [[-2 + q * 4, -15, 5.2], [3 + q * 4, -9, 3.4], [-2 + q * 4 + s, -5, 2.2], [1 + q * 4 + s, -1.4, 2]], { d: 1.3 }); for (let i = 0; i < 3; i++) g.limb('#e8e0cc', [[1.4 + q * 4 + s + i, -1, 0.8], [3.4 + q * 4 + s + i * 1.3, 0.3, 0.1]], { flat: 1 }); }
  g.poly(c, [-12, -16, -9, -23 + b, 2, -28 + b, 10, -26 + b, 12, -18 + b, 6, -11, -6, -10], { soft: 1, d: 2, e: 1.1 }); g.poly('#c9d0a8', [0, -12, 6, -11.4, 12, -18 + b, 11, -21 + b, 5, -15], { soft: 1, flat: 1, l: 0 });
  for (let i = 0; i < 9; i++) g.limb(i % 2 ? '#1f3f3a' : '#a5402f', [[-9 + i * 2.6, -23 - Math.sin(i / 8 * 2.4) * 6 + b, 1], [-13 + i * 2.7, -28 - Math.sin(i / 8 * 2.4) * 7 + b + g.s(i * 0.1) * 0.5, 0.1]], { flat: 1 });
  g.limb(c, [[8, -24 + b, 4.4], [13, -29 + b, 3.8]], { d: 1.2 }); g.limb(c, [[11, -19 + b, 1.2], [14, -16 + b, 0.9], [15.4, -17.4 + b, 0.6]]);
  g.at(17, -31 + b * 1.2, -0.12 + g.s(0.2) * 0.05, () => { g.poly(d, [-3, 2, 8, 3 + j, 13, 2 + j, 11, 5.4 + j, 0, 6.4 + j * 0.4], { d: 0.8 }); g.poly('#8a2a34', [-1, 1.4, 11, 1, 10, 3 + j, 0, 3.6], { flat: 1, l: 0 }); g.poly(c, [-6, 2, -5, -4, 1, -6.4, 7, -5, 13, -2, 14, 1, 10, 1.8, 0, 2.2], { d: 1.3 }); for (let i = 0; i < 6; i++) { g.limb('#fff6e0', [[2.4 + i * 1.9, 1.4, 0.6], [2.6 + i * 1.9, 3.6, 0.1]], { flat: 1 }); g.limb('#fff6e0', [[2 + i * 1.7, 4.2 + j * 0.9, 0.5], [2.2 + i * 1.7, 2 + j * 0.9, 0.1]], { flat: 1 }); } g.eye('#ffb02a', 2.4, -3.2, 0.8); g.line(d, 0.9, 0.4, -5, 4.6, -4.2); }); }, 8];
FIG['shandalar-judith'] = FIG['ravnica-rakdos'];
P_('shandalar-meren', { c: '#3f3a26', skin: '#c9a888', hair: '#1c1812', hairk: 'wild', chest: 'wraps', c2: '#7a6a44', bare: 1, bracer: '#4a4028', robe: '#33301f', trim: '#6a7a34', padk: 'fur', pad: '#4a4028', L: ['skull', '#8fff4a'], La: 'raise', Ra: 'fore', R: ['bough', '#4a3a24'], eye: '#a8ff5a' }, 16, 36);
FIG['shandalar-aurelia'] = null;
D_('shandalar-niv', { c: '#b04a2a', belly: '#4f5fae', dark: '#5a3a8f', frill: 'fins', frillc: '#3a4fa8', hornc: '#ffb04a', eye: '#fff08a', breath: '#ffb04a', neck: 13 });
D_('shandalar-ojutai', { c: '#3f4f6a', belly: '#c9d6e6', dark: '#4a5a78', feather: 1, tip: '#e05a4a', frill: 'fins', frillc: '#2a3448', hornc: '#8f9fb8', eye: '#a8f0ff', neck: 14, whisk: '#e6eef5', fly: 1, grit: 0 });
P_('shandalar-griffin', { c: '#e6dcc4', skin: '#d9b48a', head: 'bird', wings: angel('#e0c8a0', { c2: '#b5905a' }), fly: 1, chest: 'sash', c2: '#8a5a3a', skirt: '#efe6d0', legs: '#c99a5a', boots: '#e0a83a', R: ['crook', '#c9b48a'], Ra: 'fore', La: 'out', claws: 1 }, 22, 35);
P_('shandalar-cats', { c: '#5a4634', skin: '#c98f4a', head: 'cat', mane: '#2a241f', circlet: 1, chest: 'plate', plate: '#6b5a48', pad: '#4a4038', padk: 'gold', robe: '#e6dcc4', trim: '#c9a24a', R: ['staff', '#ffe08a', { wood: '#d9b45a' }], Ra: 'fore', La: 'hip', bare: 1, bracer: '#4a4038', eye: '#ffe14a' }, 16, 35);
FIG['shandalar-kami'] = [19, 34, g => { const c = '#4f86dc', d = '#3767b8', b = g.s() * 0.9; // a mountain of a spirit that crouches and carries the moon on its neck
  const Y = -27 + b * 1.2, q = []; g.glow('#ffeaa0', -3, Y, 13, 0.7);
  for (let i = 0; i <= 10; i++) { const a = 0.55 + i / 10 * 3.5; q.push(-2 + Math.cos(a) * 10, Y - 2 + Math.sin(a) * 9); } for (let i = 10; i >= 0; i--) { const a = 0.55 + i / 10 * 3.5; q.push(1 + Math.cos(a) * 8.2, Y - 3.6 + Math.sin(a) * 7.6); } g.poly('#ffe98a', q);
  g.poly(d, [-13, 0, -15, -8, -12, -17 + b, -5, -22 + b, 3, -21 + b, 7, -14 + b, 8, -6, 6, 0], { soft: 1 }); // the back
  g.line(tone(d, -0.35), 0.8, -5, -20 + b, -8, -13 + b, -8, -6); for (const [x, y] of [[-10, -14], [-3, -15], [-11, -8], [-3, -8]]) g.ell(c, x, y + b * 0.6, 3.2, 2.6, 0.3, { l: 0 });
  g.limb(c, [[-9, -4, 4], [-3, -5, 4.2], [3, -1.6, 2.4]]); g.poly(c, [0, -3, 8, -3, 9, 0.6, 0, 0.6]); // the bent leg
  const u = g.s(0.2) * 0.7; g.limb(c, [[3, -17 + b, 4], [11, -13 + u, 3.2], [13, -4, 2.8]]); g.claw(c, 13.4, -2.4, 1.2, 2.4, 4, '#cfe2ff');
  g.ell(c, 6, -21 + b * 1.4, 4.8, 4.6, 0.2); g.poly(c, [9, -22 + b * 1.4, 12.4, -20 + b * 1.4, 9, -18 + b * 1.4], { l: 0 }); g.poly('#2a4f98', [3, -21 + b * 1.4, 2, -25 + b * 1.4, 5, -23 + b * 1.4]);
  g.line('#14244a', 0.8, 5.6, -22.4 + b * 1.4, 9.4, -21.8 + b * 1.4); g.eye('#fff3b0', 8, -20.8 + b * 1.4, 0.6); g.line('#14244a', 0.8, 7, -18.2 + b * 1.4, 9.4, -18.4 + b * 1.4);
  for (const [x, p] of [[-12, 0], [12, 0.4], [7, 0.7]]) g.poly('#eaf6ff', [x, -31 + g.s(p) * 1.4, x + 1.6, -28.6 + g.s(p) * 1.4, x, -26 + g.s(p) * 1.4, x - 1.6, -28.6 + g.s(p) * 1.4]); }, 7];
P_('shandalar-mirror', { c: '#7a1a1c', skin: '#efe6e0', hair: '#4a4048', hairk: 'bun', horns: '#4a4048', hornk: 'curl', robe: '#a5241f', trim: '#e0b04a', collar: '#4a5a2a', pad: '#5a5a2a', padk: 'gold', wide: 5, chest: 'emblem', c2: '#e0b04a', La: 'cast', Ra: 'cast', L: ['orb', '#bfeaff'], halo: '#ffd88a', ring: 1, paint: '#c0202a', behind: g => { for (const q of [-1, 1]) { g.glow('#cfeaff', q * 12, -16 + g.s(q * 0.2), 6, 0.6); g.poly('#dff4ff', [q * 12 - 2.4, -21 + g.s(q * 0.2), q * 12 + 2.4, -21 + g.s(q * 0.2), q * 12 + 2, -11 + g.s(q * 0.2), q * 12 - 2, -11 + g.s(q * 0.2)], { l: 1, line: '#c9a04a' }); } } }, 17, 33);
FIG['shandalar-baron'] = null;
P_('shandalar-pirate', { c: '#a5302a', skin: '#d9a07a', hair: '#e07a3a', head: 'tricorn', hat: '#2a2430', hairk: 'wild', chest: 'coat', c2: '#efe6d0', cape: '#2a3a5a', legs: '#4a4038', boots: '#241c18', R: ['scimitar'], Ra: 'raise', L: ['dagger'], La: 'fore', skirt: '#a5302a', belt: '#c9a24a' }, 16, 38);
P_('shandalar-fang', { bulk: 1.15, c: '#6a3a24', skin: '#d9ac88', hair: '#d9c9a0', beard: '#d9c9a0', beardl: 8, head: 'helm', metal: '#6a6a5a', horns: '#efe0c0', hornk: 'tall', padk: 'fur', pad: '#8a7a54', legs: '#4a3424', boots: '#3a2a1c', cape: '#3a5a34', L: ['axe', '#c0322a', { k: 1.35 }], La: 'fore', R: ['spear', '#c0322a'], Ra: 'fore', skirt: '#8a2a1f' }, 16, 38);
FIG['shandalar-fungus'] = [18, 32, g => { g.grit = 1; const c = '#6f7f6a', p = '#6a4a8a', b = g.s() * 0.8, st = g.w ? g.s() * 1.6 : 0; // a stout mushroom man with caps on the head and shoulders
  for (const q of [-1, 1]) g.limb(tone2(c, -0.2), [[q * 4, -8, 3.2], [q * 5 + q * st, -1.8, 3]], { d: 1 }); g.poly(c, [-9, -9, -9, -17 + b, -5, -22 + b, 5, -22 + b, 9, -17 + b, 9, -9, 5, -4, -5, -4], { soft: 1, d: 1.8 }); for (let i = 0; i < 7; i++) g.ell('#a8d9a0', -6 + (i * 4.3) % 12, -16 + (i * 3.1) % 9 + b * 0.4, 0.8, 0.7, 0, { flat: 1, l: 0.3 });
  for (const q of [-1, 1]) { const u = g.s(q * 0.2) * 0.9; g.limb(c, [[q * 8, -17 + b, 2.6], [q * 12, -11 + u, 2.2], [q * 11, -6 + u, 2.4]], { d: 0.9 }); } g.limb(WOOD, [[11.6, 0, 0.7], [12, -26, 0.7]]); g.ell(p, 12, -27, 3.4, 1.8); g.glow('#6fe0ff', 13.6, -23 + g.s(0.2), 5, 0.8); g.dot('#d8fbff', 13.6, -23 + g.s(0.2), 0.9);
  g.eye('#ffe98a', -2, -18.4 + b, 0.7); g.eye('#ffe98a', 2.6, -18.4 + b, 0.7); g.line('#2a3428', 0.9, -2, -14.6 + b, 0.4, -14 + b, 3, -14.8 + b);
  for (const [x, y, r] of [[-9, -20, 4.4], [8.6, -20.4, 4], [0, -23, 8.4]]) { g.poly(p, [x - r, y + b, x - r * 0.8, y - r * 0.55 + b, x, y - r * 0.85 + b, x + r * 0.8, y - r * 0.55 + b, x + r, y + b, x, y + r * 0.14 + b], { soft: 1, d: 1.1 }); for (let i = 0; i < 4; i++) g.ell('#d9b8f0', x - r * 0.5 + i * r * 0.34, y - r * 0.34 - (i % 2) * r * 0.16 + b, 0.7, 0.5, 0, { l: 0, flat: 1 }); }
  for (let i = 0; i < 6; i++) { const q = (g.t + i / 6) % 1; g.dot('#d9f5a8', -8 + i * 3.2 + Math.sin(q * 6 + i) * 1.4, -22 - q * 9, 0.5 * (1 - q) + 0.15); } }, 8];
P_('shandalar-faerie', { s: 0.82, c: '#3a6ab0', skin: '#a8d0f5', hair: '#a5341f', hairk: 'mohawk', ears: 'elf', wings: { k: 'gauze', c: '#a8e0ff', span: 24 }, fly: 1, legs: '#4a7ac0', boots: '#24407a', thin: 0.8, R: ['rapier'], Ra: 'out', La: 'up', skirt: '#24305a', cape: '#a5283a', hk: 1.15, eye: '#2a1a4a' }, 24, 36, 11);
P_('shandalar-orochi', { c: '#3a5a4c', skin: '#7fb88a', head: 'cobra', metal: '#a5342a', stripe: GOLD, robe: '#2f3a34', trim: '#5fc4a0', wide: 6, La: 'up', Ra: 'up', chest: 'emblem', c2: '#c9a24a', pad: '#a5342a', padk: 'gold', eye: '#ffe14a', L: ['orb', '#5affc0'], R: ['orb', '#5affc0'], hk: 0.8 }, 17, 37);
P_('shandalar-geist', { ...spook, c: '#a8b8c4', skin: '#e0eef5', hair: '#c4d4de', hairk: 'bob', robe: '#9fb0bf', cape: '#7a8c9c', chest: 'plate', plate: '#c4d4de', L: 'lantern', La: 'fore', R: ['great', '#dff0fa'], Ra: 'fore', eye: '#8fe0ff', wings: angel('#dcebf5', { a: 0.5, span: 13, flap: 0.1 }) }, 18, 34);
P_('shandalar-elenda', { c: '#c9a24a', skin: '#8a5a40', hair: '#1c1412', hairk: 'wild', chest: 'plate', plate: '#e0c47a', pad: '#e6d08a', padk: 'gold', robe: '#d9cba8', trim: '#c9902a', cape: '#efe3c4', R: ['rapier', '#ffe9a0'], Ra: 'out', La: 'hip', halo: '#ffd04a', eye: '#ffd04a', fang: 1, collar: '#7a1f2a' }, 17, 33);
P_('shandalar-cyclops', { oneeye: 1, s: 1.45, bulk: 1.75, c: '#6b4a2c', skin: '#d99a6a', head: 'demon', ram: 0, hornc: '#e6d8b8', hair: '#c4501c', beard: '#c4501c', beardl: 7, chest: 'bare', bare: 1, padk: 'fur', pad: '#8a7a64', skirt: '#5a4028', legs: '#c98a5a', boots: '#4a3420', bracer: '#c9c0b0', L: ['round', '#8f8a80', { k: 1 }], La: 'raise', Ra: 'out', after: (g, b) => { g.ell('#f3efe6', 1.4, -22.8 + b * 1.25, 1.9, 1.4); g.dot('#3a6a2a', 1.6 + g.s(0.2) * 0.4, -22.8 + b * 1.25, 0.8); }, grit: 1 }, 20, 36, 8);
D_('shandalar-dromoka', { c: '#a5905a', belly: '#f0e6c4', dark: '#6b5c38', frill: 'spikes', spine: '#e6d8a8', hornc: '#fff3d0', eye: '#ffe98a', s: 1.08, claw: '#fff3d0', breath: '#fff0a0' });
P_('shandalar-lordW', { s: 1.65, c: '#2a2a30', skin: '#f5e6d8', hair: '#f8f3e4', hairk: 'wild', chest: 'plate', plate: '#3a3a42', skirt: '#24242a', legs: '#1f1f26', boots: '#3a3a42', wings: angel('#efe2c0', { c2: '#cdbb8c', span: 21 }), fly: 1, cape: '#1f1f26', R: 'avacyn', Ra: 'raise', La: 'out', halo: '#fff0b0', sleeve: '#2a2a30' }, 27, 39, 8);
P_('shandalar-lordU', { s: 1.55, c: '#7a9a8a', skin: '#9fb0b8', head: 'hood', hood: '#d9dcd0', dark: 1, eye: '#c8b0ff', robe: '#5f8a7a', trim: '#c9a24a', cape: '#cfd3c6', wide: 6, La: 'out', Ra: 'out', chest: 'emblem', c2: '#c9a24a', L: ['orb', '#a88aff'], R: ['orb', '#a88aff'], after: g => { for (let i = 0; i < 7; i++) g.tent(i % 2 ? '#8f7af0' : '#c4b4ff', -11 + i * 3.6, 0, -1.57, 9 + (i % 3) * 3, 1.3, 0.1, { ph: i * 0.17, amp: 2, l: 0.4 }); } }, 19, 34, 9);
P_('shandalar-lordB', { s: 1.65, c: '#241c26', skin: '#cfc4c8', head: 'porcelain', plate: '#dcd2cc', gum: '#5a1420', horns: '#3a3038', hornk: 'curl', robe: '#1c161f', trim: '#5a1a3a', chest: 'ribs', rib: '#cfc4c8', cape: '#14101a', pad: '#2f2632', padk: 'spike', spikec: '#cfc4c8', claws: 1, La: 'out', Ra: 'out', L: ['mist', '#5a2a7a'], R: ['mist', '#5a2a7a'], wide: 3, eye: '#d04aff', halo: '#8a3ac0', behind: g => { for (const q of [-1, 1]) for (let i = 0; i < 3; i++) g.limb('#2f2632', [[q * 3, -16 + i * 2, 1], [q * (10 + i), -22 + i * 6 + g.s(i * 0.2 + q * 0.2), 0.8], [q * (14 + i), -12 + i * 5, 0.1]]); } }, 20, 34, 8);
D_('shandalar-lordR', { s: 1.55, c: '#8a2a1f', belly: '#e08a3a', dark: '#5a1a1c', frill: 'spikes', spine: '#2a1012', hornc: '#2a1012', eye: '#fff08a', breath: '#ff8a1a', roar: 1, neck: 14, claw: '#1f0c0c' });
FIG['shandalar-lordG'] = null;
P_('shandalar-last', { s: 1.9, c: '#fff3f8', skin: '#ffe6f2', head: 'glow', line: '#e08ad0', chest: 'cracks', c2: '#ff9ae0', bulk: 0.95, legs: '#ffe0f0', boots: '#ffd0e8', glove: '#ffe6f2', belt: 0, fly: 1, La: 'up', Ra: 'up', halo: '#ffd0f0', behind: g => { const C = ['#fff3b8', '#5cc3ff', '#b06bff', '#ff7a3a', '#6be36b']; for (const k of [0, 1, 2]) { g.at(0, -15, k * 1.05 + g.t * TAU / 2, () => g.ring(['#ffd27a', '#ff9ae0', '#a8d8ff'][k], 0.8, 0, 0, 14, 5 + k * 3)); } for (let i = 0; i < 5; i++) { const a = g.t * TAU + i / 5 * TAU; g.glow(C[i], Math.cos(a) * 14, -15 + Math.sin(a) * 11, 5, 0.9); g.dot('#ffffff', Math.cos(a) * 14, -15 + Math.sin(a) * 11, 1.1); } } }, 19, 32, 9);
P_('shandalar-rival', { c: '#3a2f52', skin: '#e8b48a', hair: '#f2f2f2', hairk: 'tail', chest: 'coat', c2: '#8a7ab0', cape: '#17a38a', legs: '#2a2440', boots: '#1f1a2c', pad: '#4a3f68', padk: 'gold', R: 'rapier', Ra: 'out', La: 'hip', skirt: '#3a2f52', collar: '#17a38a' });
FIG['shandalar-aurelia'] = FIG['who-Aurelia']; FIG['shandalar-baron'] = FIG['zendikar-sage']; FIG['shandalar-lordG'] = FIG['phyrexia-lordG']; FIG['who-Urabrask’s envoy'] = FIG['phyrexia-furnace'];

// ---------------------------------------------------------------- friends who talk to the hero
P_('who-Drana', { c: '#2a1c22', skin: '#eadcd8', hair: '#120e12', hairk: 'long', horns: '#1f181c', hornk: 'curl', chest: 'emblem', c2: '#a5222c', robe: '#241a1e', trim: '#8f1c26', cape: '#5a1a20', collar: '#8f1c26', pad: '#3a2c30', padk: 'spike', R: ['fire', '#ff3a3a', { c2: '#ffb0a0' }], Ra: 'cast', La: 'out', claws: 1, eye: '#ff3a3a', fang: 1, waist: 0.8 }, 16, 36);
FIG['who-Mina and Denn'] = [18, 34, g => { const t = g.t; g.at(-7, 0, 0, () => { g.t = (t + 0.4) % 1; folk(g, once('t1', () => ({ s: 0.9, c: '#d9d0b0', skin: '#c9805a', hair: '#c4401c', hairk: 'mohawk', ears: 'elf', chest: 'wraps', c2: '#a59a78', bare: 1, skirt: '#c9b88a', legs: '#c9805a', boots: '#6b4a2c', La: 'raise', Ra: 'fore', thin: 0.85 }))); g.t = t; }); g.at(6, 0, 0, () => folk(g, once('t2', () => ({ s: 0.95, c: '#3f5a34', skin: '#9a5a4a', hair: '#d9542a', hairk: 'mohawk', ears: 'elf', chest: 'wraps', c2: '#2a3a24', bare: 1, skirt: '#5a4a2a', legs: '#9a5a4a', boots: '#4a3424', R: ['dagger', '#e08a5a'], Ra: 'fore', La: 'hip', thin: 0.85 })))); }, 9];
P_('who-Lavinia', { c: '#3a5f9a', skin: '#e0b494', head: 'hood', hood: '#34629f', hair: '#3a2a24', chest: 'plate', plate: '#b8c4d4', pad: '#b8c4d4', cape: '#34629f', legs: '#8a98ac', boots: '#5f6c80', skirt: '#34548a', R: 'sword', Ra: 'fore', L: ['shield', '#dfe8f3', { c2: '#34629f' }], La: 'fore' }, 16, 34);
P_('who-Vraska', { c: '#a5823f', skin: '#8fa85a', hair: '#6a7a3a', hairk: 'dread', eye: '#ffd04a', robe: '#8a5a3a', trim: '#d9a04a', pad: '#e08a34', padk: 'spike', spikec: '#ffb85a', cape: '#5a7a4a', chest: 'emblem', c2: '#c9a05a', La: 'out', Ra: 'cast', bare: 1, claws: 1, waist: 0.8, behind: g => { for (let i = 0; i < 6; i++) { const p = g.tent('#7a8a44', -1 + i * 0.5, -22, -2.7 + i * 0.44, 7, 0.9, 0.5, { ph: i * 0.17, amp: 1.8, curl: 0.8, n: 5 }); g.dot('#ffd04a', p[0], p[1], 0.3); } } }, 16, 34);
FIG['who-Halana and Alena'] = [19, 35, g => { const t = g.t; g.at(-7, 0, 0, () => { g.t = (t + 0.35) % 1; folk(g, once('t3', () => ({ s: 0.95, c: '#7a5a3a', skin: '#e0b898', hair: '#3a2a20', hairk: 'wild', padk: 'fur', pad: '#b59a78', chest: 'coat', c2: '#5a4028', legs: '#4a3826', boots: '#33261a', L: 'bow', La: 'out', Ra: 'cross' }))); g.t = t; }); g.at(6, 0, 0, () => folk(g, once('t4', () => ({ s: 0.98, c: '#a53424', skin: '#dcaa84', head: 'hood', hood: '#a52f24', chest: 'coat', c2: '#6b241a', cape: '#8a281c', skirt: '#a53424', legs: '#5a4030', boots: '#33261a', R: 'great', Ra: 'fore', La: 'hip' })))); }, 9];
P_('who-Sigarda', { c: '#3a3a34', skin: '#f5dcc0', hair: '#ffc84a', hairk: 'wild', robe: '#5a6240', trim: '#8a9060', chest: 'plate', plate: '#8a8a94', pad: '#a5a5b0', wings: angel('#fff0c4', { c2: '#ffdc8a', span: 18 }), fly: 1, R: ['bough', '#5a4a3a', { k: 1.15 }], Ra: 'raise', La: 'fore', halo: '#ffe08a', ring: 1 }, 23, 38);
FIG['who-Sorin'] = FIG['innistrad-rival'];
P_('who-Melira', { c: '#b5a07a', skin: '#e8c4a4', hair: '#c4522a', hairk: 'long', chest: 'wraps', c2: '#8a7450', bare: 1, skirt: '#7a2430', legs: '#c9a888', boots: '#6b5a40', bracer: '#c9b48a', R: ['spear', '#cfe0e0'], Ra: 'fore', La: 'cast', L: ['orb', '#d9fff0', { k: 0.7 }], cape: '#8a2f3a', capel: -4 }, 15, 35);
P_('who-Koth', { bulk: 1.3, c: '#8a2a1c', skin: '#9a5f3c', hair: '#d9d5c8', hairk: 'mohawk', chest: 'cracks', c2: '#ff8a1a', chest2: 1, bare: 1, pad: '#4a3a34', padk: 'spike', spikec: '#ffa03a', bracer: '#5a3a2a', glove: '#5a3a2a', robe: '#8a1f1c', trim: '#4a3a34', La: 'cast', Ra: 'hip', behind: g => { for (let i = 0; i < 5; i++) { const y = -20 - (i % 3) * 2.6 + g.s(i * 0.2) * 1.2, x = -9 - (i * 1.7) % 6; g.poly('#4a4040', [x - 1, y, x, y - 1.6, x + 1.2, y, x, y + 1.4], { d: 0.3 }); } } }, 17, 34);

// the hero and everybody without a picture of their own: body from the old short look
function plain(L) {
  const m = L.k === 'mage', w = L.k === 'wing', o = { c: L.body, skin: L.skin || '#eab98e', hair: L.hair || '#5a3a22', hairk: 'short', cape: L.cape || undefined, s: L.big ? 1.4 : 1 };
  if (m || w) Object.assign(o, { robe: L.body, trim: L.trim || tone2(L.body, 0.3), wings: w ? angel(L.wing) : 0 }); else Object.assign(o, { legs: '#4a3f38', skirt: tone2(L.body, -0.12), chest: 'coat', c2: tone2(L.body, 0.35) });
  if (L.hat === 'helm' || L.hat === 'plume') Object.assign(o, { head: 'helm', plume: L.hat === 'plume' ? '#c23b3b' : 0 }); if (L.hat === 'hood') Object.assign(o, { head: 'hood', hood: L.cape || L.body }); if (L.hat === 'ears') o.ears = 'elf'; if (L.hat === 'horned') o.horns = '#efe6cf';
  const A = { sword: 'sword', axe: 'axe', spear: 'spear', staff: ['staff', L.trim || '#8fe3ff'], bow: 'bow', book: 'book', flame: 'fire' }[L.arm]; if (A) { o.R = A; o.Ra = 'fore'; }
  return [Math.ceil((w ? 22 : 15) * o.s), Math.ceil(34 * o.s), g => folk(g, o), 9];
}

if (typeof STORIES !== 'undefined') for (const s of STORIES) {
  for (const f of [...s.foes, ...s.lords, ...s.lasts]) f.look = { ...f.look, fig: s.id + '-' + f.id };
  s.rival.look = { ...s.rival.look, fig: s.id + '-rival' };
  for (const c of s.ch) if (c.who && FIG['who-' + c.who[0]]) c.who[1] = { ...c.who[1], fig: 'who-' + c.who[0] };
}
// a look and all that is needed to draw it: how far the picture reaches (left, right, up, down) and how fast it moves
const looks = new Map();
// All figures share one size of pixel, so a large creature simply has more of them. Titans rise to five times the height of a person and more,
// lords, guardians, dragons and the great beasts keep their full size, and what roams the roads in numbers grows more slowly beyond GIANT
const GIANT = 44, TITAN = { 'zendikar-last': 160, 'zendikar-last2': 172, 'innistrad-last2': 176, 'ravnica-last': 142, 'shandalar-dromoka': 126, 'shandalar-legG': 82 };
const EPIC = /-(lord.|last\d?|ward.|leg.|breaker|hatcher|sower|sphinx|roil|hellkite|dragon|ojutai|dino|niv|scorpion|locust|izzet|vault|skithiryx|swarmlord|augur|Niv-Mizzet)$/;
const sizeOf_ = (fig, e) => (TITAN[fig] ? TITAN[fig] / e : e <= GIANT || EPIC.test(fig) ? 1 : (GIANT + (e - GIANT) * 0.6) / e);
function figure(L) {
  const k = L.fig || JSON.stringify(L);
  let f = looks.get(k);
  if (!f) { outfit(L.fig); const F = FIG[L.fig] || plain(L), b = BOX[L.fig] || [F[0], F[0], F[1], 4, F[0] + 14, F[0] + 14, F[1] + 8, 6]; const e = Math.max(b[2], (b[0] + b[1]) * 0.8), s = sizeOf_(L.fig, e);
    looks.set(k, (f = { k, box: b.slice(0, 4).map(v => v * s), reach: b.slice(4).map(v => v * s), draw: s !== 1 ? g => { g.x.scale(s, s); F[2](g); } : F[2], fps: F[3] || 9, tall: b[2] * s })); }
  return f;
}
const REST = 12, STEP = 12, ACT = 16, HAB = 16, shots = new Map();
let fresh = 0;
// one frame. Q: sprite pixels per map pixel; n: number of the frame, from 100 on the frames of a blow, from 200 on those of a habit
// All figures are drawn in one size: so many pixels for one unit, never more. Whoever shows them makes the pixels larger, not the figures finer
const QF = 4 / 3;
function shot(L, Q, walk, back, n, now) {
  const f = figure(L), key = f.k + '|' + Q.toFixed(2) + (walk ? 'w' : 'i') + (back ? 'b' : ''), id = key + n;
  let c = shots.get(id);
  if (c) { shots.delete(id); shots.set(id, c); shots.set(key, c); return c; }
  const P_ = !now && painters();
  if (P_) {
    // painted in the background; until then the last picture stays
    if (!asked.has(key)) { asked.add(key); for (const m of walk ? [[0, STEP]] : [[0, REST], [100, ACT], [200, HAB]]) for (let i = 0; i < m[1]; i++) askFor(P_, f.k, key + (m[0] + i), [L, Q, walk, back, m[0] + i], 0); }
    askFor(P_, f.k, id, [L, Q, walk, back, n], 1);
    return shots.get(key) || shots.get(key.replace(/w(b?)$/, 'i$1')) || EMPTY();
  }
  if (now && shots.has(key)) return shots.get(key);
  // never draw too many new frames at once: better a frame twice than a stutter
  if (fresh > 3 && shots.has(key)) return shots.get(key);
  fresh++;
  c = paintShot(f, Q, walk, back, n);
  keepShot(id, key, c, f);
  return c;
}
function paintShot(f, Q, walk, back, n) {
  const [l0, r0, u, d] = f.reach, l = Math.max(l0, f.box[0] + 7), r = Math.max(r0, f.box[1] + 11), ox = Math.ceil(l * Q) + 2, oy = Math.ceil(u * Q) + 2;
  const c = sprite(f.k + (Q === 1 ? '' : Q.toFixed(1)), f.draw, ox + Math.ceil(r * Q) + 2, oy + Math.ceil(d * Q) + 2, ox, oy, Q, n >= 200 ? (n - 200) / HAB : n >= 100 ? (n - 100) / ACT : n / (walk ? STEP : REST), n >= 100 ? 0 : walk, back, n >= 100 && n < 200 ? (n - 100) / (ACT - 1) : -1, f.box[1], f.tall, n >= 200 ? (n - 200) / (HAB - 1) : -1);
  c.l = ox; c.u = oy;
  return c;
}
function keepShot(id, key, c, f) {
  f.gait = c.gait;
  shots.set(id, c); shots.set(key, c);
  while (shots.size > 900) shots.delete(shots.keys().next().value);
}
// Large figures take long to paint, up to a tenth of a second for one picture. One or two workers do it, so that the road never stops.
// They get the painting part of this very page (marked by build.mjs); where that is not possible, the page paints by itself.
const asked = new Set(), wantedShots = new Map();
let crew_ = null, none = null;
const EMPTY = () => { if (!none) { none = document.createElement('canvas'); none.width = none.height = 1; none.l = none.u = 0; } return none; };
function painters() {
  if (crew_ !== null) return crew_;
  crew_ = false;
  try {
    if (typeof Worker === 'undefined' || typeof window === 'undefined') return crew_;
    const page = [...document.scripts].map(s => s.textContent).find(t => t.includes('/*FIG' + '<*/')), code = page && page.split('/*FIG' + '<*/').slice(1).map(t => t.split('/*>' + 'FIG*/')[0]).join('\n');
    if (!code) return crew_;
    const url = URL.createObjectURL(new Blob([`class Path2D{moveTo(){}lineTo(){}quadraticCurveTo(){}bezierCurveTo(){}arc(){}ellipse(){}closePath(){}rect(){}}
const document={createElement(){const c={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(im){c.im=im}})};return c}};
${code}
;(${painterMain})();`], { type: 'text/javascript' }));
    crew_ = Array.from({ length: (navigator.hardwareConcurrency || 2) > 3 ? 2 : 1 }, () => new Worker(url));
    for (const w of crew_) {
      w.onmessage = ({ data: m }) => {
        const q = wantedShots.get(m.id); wantedShots.delete(m.id); if (!q) return;
        const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; c.l = m.l; c.u = m.u; c.gait = m.gait;
        c.getContext('2d').putImageData(new ImageData(m.data, m.w, m.h), 0, 0);
        const old = shots.get(q.key); keepShot(m.id, q.key, c, q.f);
        if (!q.now && old) shots.set(q.key, old); // painted ahead: not to be shown yet
      };
      w.onerror = () => { for (const v of crew_ || []) v.terminate(); crew_ = false; wantedShots.clear(); };
    }
  } catch { crew_ = false; }
  return crew_;
}
function askFor(P, who, id, a, now) {
  const q = wantedShots.get(id);
  if (shots.has(id) || (q && q.now >= now)) return;
  wantedShots.set(id, { key: id.slice(0, id.length - String(a[4]).length), f: figure(a[0]), now });
  let h = 0; for (let i = 0; i < who.length; i++) h = (h * 31 + who.charCodeAt(i)) | 0; // one figure always goes to the same painter
  P[Math.abs(h) % P.length].postMessage({ id, a, now });
}
// runs inside the worker: what is needed right now comes first, the newest wish before the older ones
function painterMain() {
  const L = [], S = new Map(); let on = 0;
  const work = () => {
    const id = L.pop() ?? S.keys().next().value, a = S.get(id);
    if (a) {
      S.delete(id);
      const c = paintShot(figure(a[0]), ...a.slice(1)), m = { id, w: c.width, h: c.height, l: c.l, u: c.u, gait: c.gait, data: c.im.data };
      postMessage(m, [m.data.buffer]);
    }
    on = S.size ? setTimeout(work, 0) || 1 : (L.length = 0);
  };
  onmessage = ({ data: m }) => { S.set(m.id, m.a); if (m.now) L.push(m.id); on ||= setTimeout(work, 0) || 1; };
}
// when each picture of a blow ends: a long wind up, a quick cut, a long follow through
const BLOW = Array.from({ length: ACT }, (_, i) => ((i + 1) / ACT) * 1.2);
// the frame for time t (seconds); s: a number of its own, so that not all move together
function frameOf(L, t, s, walk) {
  const f = figure(L);
  if (walk) return Math.floor((t * 17 + s) % STEP);
  const q = (t + (s % 97) * 0.83) % 10.4; // now and then a blow or a habit
  if (q < BLOW[ACT - 1]) return 100 + BLOW.findIndex(e => q < e);
  if (q > 4 && q < 5.4) return 200 + Math.floor((q - 4) * HAB / 1.4);
  return Math.floor((t * f.fps * 0.74 + (s % 97) * 1.7) % REST);
}
// what the whole body does on top of its own frames, in whole pixels. up: how high above the ground, step: a push forward
function motion(L, t, s, o = {}) {
  s %= 97;
  const fly = L.k === 'wing' || L.k === 'dragon', huge = L.k === 'drone' || L.k === 'worm' || o.star, q = (t + s * 0.83) % 10.4;
  let up = fly ? 3 + Math.sin(t * 2.6 + s) * 2.4 : 0, step = 0;
  if (o.walk) up = fly ? up + 1 : figure(L).gait ? 0 : Math.abs(Math.sin(t * 10.2 + s)) * (huge ? 1.1 : 1.6);
  else if (!o.quiet && q < 1.02) step = q < 0.4 ? -1 : q < 0.82 ? (o.star ? 4 : 2) : 1;
  return { up: Math.round(up), step };
}
