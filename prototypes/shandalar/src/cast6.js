// Movements and figures of the sculptor (solid.js, human.js)
const wave = (t, p = 0) => Math.sin((t + p) * TAU);
// feet of a step: on the ground they stay where they are while the body goes on, in the air they swing through
const stepAt = (p, l = 0.17, h = 0.075) => { p = ((p % 1) + 1) % 1; if (p < 0.55) { const u = p / 0.55; return [[l - 2 * l * u, 0], u < 0.18 ? 0.35 * (1 - u / 0.18) : u > 0.7 ? -0.75 * ((u - 0.7) / 0.3) : 0]; } const u = (p - 0.55) / 0.45, e = u * u * (3 - 2 * u); return [[-l + 2 * l * e, Math.sin(u * Math.PI) ** 0.8 * h + 0.02 * (1 - u)], -0.75 * (1 - u) ** 1.6 + 0.35 * u * u]; };
function strideOf(base, t, o = {}) {
  const l = o.l || 0.17, [a, pa] = stepAt(t, l, o.h), [b, pb] = stepAt(t + 0.5, l, o.h), sw = Math.cos(t * TAU), k = o.arms ?? 1, up = v => v.slice(), P = { ...POSE0, ...base };
  P.fr = [a[0], a[1], 0.085 * (o.wide || 1)]; P.fl = [b[0], b[1], -0.085 * (o.wide || 1)]; P.pr = pa; P.pl = pb;
  P.hd = (base.hd ?? 0.03) + 0.004 + 0.014 * Math.cos(t * TAU * 2 - 0.5); P.sp = (base.sp ?? 0.06) + (o.lean ?? 0.1); P.hy = 0.12 + 0.12 * -sw; P.ty = -0.1 + 0.26 * sw; P.wind = (o.wind ?? 0.55) + 0.05 * wave(t, 0.1);
  P.hr = up(P.hr); P.hl = up(P.hl); P.hr[0] += -0.1 * sw * k * (o.right ?? 0.4); P.hl[0] += 0.13 * sw * k; P.hl[1] += 0.03 * Math.abs(sw); P.ny = -0.05; return P;
}
// what the parts of a face are, painted on
const DARK = stuff('#1a1220');
const faceOn = (J, o) => { const { S, hd, hh } = J; if (hh * S.K > 21) return faceBig(J, o, J.act >= 0 ? 'angry' : 'calm'); if (hh * S.K < 16 && typeof faceTiny === 'function') return faceTiny(J, o, J.act >= 0 ? 'angry' : 'stern'); const big = hh * S.K > 19; const W = [stuff('#f4efe6'), 4], K = [DARK, 1], B = o.brow ? [stuff(o.brow), 1] : '1';
  if (big) { S.paint(hd(0.4, 0.03, 0.17), ['bbbb.', '.wke.', '.wke.'], { b: B, w: W, k: K, e: K }); S.paint(hd(0.4, 0.03, -0.17), ['.bbb', '.ke.', '.ke.'], { b: B, k: K, e: W }); S.paint(hd(0.45, -0.27, -0.02), ['mmmm'], { m: o.lip ? [stuff(o.lip), 2] : '1' }); }
  else { S.paint(hd(0.4, 0.03, 0.18), ['bbb', '.wk'], { b: B, w: W, k: K }, { tol: 4 }); S.paint(hd(0.42, 0.03, -0.17), ['bb', 'k.'], { b: B, k: K }, { tol: 4 }); S.paint(hd(0.45, -0.27, -0.02), ['mm'], { m: o.lip ? [stuff(o.lip), 2] : '1' }); } };
const skullOf = (J, m) => { J.skm = m; const { S, hd, hh, Nx } = J, w = J.o.fem, E = (c, r) => S.egg(m, c, r.map(v => v * hh), Nx); E(hd(-0.03, 0.1, 0), [0.42, 0.4, 0.35]); if (w) { E(hd(0.1, -0.12, 0), [0.29, 0.3, 0.24]); E(hd(0.22, -0.34, 0), [0.12, 0.12, 0.1]); for (const q of [-1, 1]) E(hd(0.2, -0.07, q * 0.2), [0.13, 0.07, 0.06]); } else { E(hd(0.1, -0.14, 0), [0.31, 0.33, 0.27]); E(hd(0.21, -0.33, 0), [0.17, 0.15, 0.15]); } S.tube(m, [[...hd(0.37, 0.04, 0), 0.04 * hh], [...hd(0.49, -0.12, 0), (w ? 0.045 : 0.06) * hh]]); E(hd(0.0, -0.06, 0.34), [0.06, 0.1, 0.04]); };

// ---------- Danitha Capashen: gilded plate, shaved temples, a sword of coloured glass ----------
const KN = { skin: stuff('#d0977a', 'skin'), steel: stuff('#747b90', 'metal'), gold: stuff('#c4932f', 'metal'), glassR: stuff('#ff5a3c', 'glow'), under: stuff('#4a3a34'), cloth: stuff('#a07c48'), hair: stuff('#4a3128'), shave: stuff('#7d5a4c'), cape: stuff('#d9962f'), blade: stuff('#d3d4de', 'metal'), glass: stuff('#f7d76a', 'glow'), glass2: stuff('#a86ae0', 'glow'), pink: stuff('#ff8fc0', 'glow'), leather: stuff('#5a3c2a'), red: stuff('#b03a34') };
const KNIGHT = {
  h: 32, heads: 3.45, bulk: 0.86, sh: 0.9, waist: 0.8, armw: 0.86, legw: 0.94, hand: 0.88, hipw: 1.18, fem: 1, neck: 0.012, reach: 0.76, trail: airy('#ff9ccc'),
  m: { skin: KN.skin, torso: KN.steel, belly: KN.steel, legs: KN.cloth, thigh: KN.cloth, shin: KN.steel, foot: KN.steel, upper: KN.steel, fore: KN.steel, hand: KN.steel, hips: KN.cloth, neck: KN.skin, knee: KN.gold },
  behind(J) { capeOf(J, KN.cape, { len: 0.84, w: 0.16, spread: 0.24 }); },
  head(J) {
    const { S, hd, hh, Nx } = J, E = (m, c, r) => S.egg(m, c, r.map(v => v * hh), Nx), T = (m, ...q) => S.tube(m, q.map(([p, r]) => [...p, r * hh])); J.skm = KN.skin; E(KN.skin, hd(-0.03, 0.1, 0), [0.42, 0.4, 0.35]); E(KN.skin, hd(0.1, -0.12, 0), [0.28, 0.3, 0.235]); E(KN.skin, hd(0.23, -0.35, 0), [0.11, 0.11, 0.09]); T(KN.skin, [hd(0.37, 0.04, 0), 0.035], [hd(0.48, -0.1, 0), 0.05]); for (const q of [-1, 1]) E(KN.skin, hd(0.2, -0.08, q * 0.2), [0.14, 0.07, 0.07]); E(KN.skin, hd(0, -0.06, 0.34), [0.06, 0.1, 0.04]);
    E(KN.shave, hd(-0.13, 0.1, 0), [0.37, 0.35, 0.362]); S.group(0); // the shaved side
    for (const [z, r] of [[-0.1, 0.11], [0, 0.14], [0.08, 0.1]]) T(KN.hair, [hd(0.3, 0.42, z), r * 0.7], [hd(0.1, 0.54, z), r], [hd(-0.25, 0.45, z), r], [hd(-0.47, 0.18, z * 0.6), r * 0.9]);
    for (const [y, x, w] of [[0.06, -0.47, 0.13], [-0.13, -0.51, 0.115], [-0.31, -0.5, 0.1], [-0.47, -0.48, 0.09], [-0.62, -0.46, 0.08], [-0.76, -0.45, 0.07], [-0.9, -0.44, 0.05]]) E(KN.hair, hd(x, y, 0.06), [w, w * 0.85, w]);
    S.group(0); faceOn(J, { brow: '#3a241e', lip: '#c2476a', fem: 1, iris: '#6a4a2e', skin: '#d0977a' });
  },
  torso(J) {
    const { S, on, hp, Cx, B, E, T } = J; S.group(0); E(KN.steel, on(J.C, 0.012, 0.04, 0), [0.09, 0.115, 0.122], Cx); for (const q of [-1, 1]) E(KN.steel, on(J.C, 0.064, 0.045, q * 0.05), [0.052, 0.056, 0.058], Cx); E(KN.steel, on(J.C, 0.01, -0.06, 0), [0.078, 0.06, 0.092], Cx); // breastplate with a keel and gilded bands
    const band = (L, r, m = KN.gold) => { S.group(0); S.g--; T(m, ...L.map(([x, y, z]) => [on(J.C, x, y, z), r])); };
    band([[0.07, 0.14, 0.085], [0.112, 0.085, 0.066], [0.122, 0.03, 0.05], [0.09, -0.05, 0.03], [0.085, -0.1, 0.02]], 0.017); band([[0.07, 0.14, -0.085], [0.112, 0.085, -0.066], [0.122, 0.03, -0.05], [0.09, -0.05, -0.03], [0.085, -0.1, -0.02]], 0.017);
    band([[0.02, 0.1, 0.13], [0.07, 0.03, 0.108], [0.055, -0.05, 0.075], [0.055, -0.1, 0.062]], 0.014); band([[0.02, 0.1, -0.13], [0.07, 0.03, -0.108], [0.055, -0.05, -0.075], [0.055, -0.1, -0.062]], 0.014); band([[0.108, 0.13, 0.02], [0.118, 0.09, 0], [0.108, 0.13, -0.02]], 0.012);
    S.group(0); ringOf(J, KN.gold, 0.155, 0.056, 0.058, 0.016, (x, y, z) => on(J.C, x - 0.004, y, z));
    // plates over the belly, belt, tassets
    for (let i = 0; i < 2; i++) { S.group(0); ringOf(J, i ? KN.gold : KN.steel, 0.115 - i * 0.034, 0.07 + i * 0.008, 0.08 + i * 0.012, 0.02); }
    S.group(0); skirtOf(J, KN.cloth, { len: 0.3, torn: 0.06, flare: 0.42, rx: 0.086, rz: 0.108 }); S.group(0); ringOf(J, KN.leather, 0.04, 0.09, 0.112, 0.017); E(KN.gold, hp(0.098, 0.04, 0), [0.016, 0.022, 0.024], J.Hx);
    for (const q of [-1, 1]) for (let i = 1; i >= 0; i--) { S.group(0); S.egg(i ? KN.gold : KN.steel, hp(0.02, -0.0 - i * 0.05, q * 0.1), [0.066, 0.045, 0.045].map(v => v * B), J.Hx); }
  },
  shoulder_(J, A) {
    const { S, B, cU, cR, Cx } = J, c = V3.add(A.Sh, cR, A.sd * 0.012 * B), ax = A.ax; // three plates, one over the other
    for (let i = 2; i >= 0; i--) { S.group(A.sd < 0 ? 1 : 0); const p = V3.add(V3.add(c, ax[1], (0.028 - i * 0.036) * B), cR, A.sd * 0.006 * B); S.egg(i === 1 ? KN.gold : KN.steel, p, [0.073 - i * 0.007, 0.05, 0.068 - i * 0.007].map(v => v * B), ax); }
    const w = S.toward(), g_ = (m, a, r) => { S.group(A.sd < 0 ? 1 : 0); S.egg(m, V3.add(a, w, 0.05 * B), [r * B, r * 1.5 * B, r * B]); }; g_(KN.glassR, A.mid(0.52, 0.01), 0.017); g_(KN.glass, A.mid(0.66, 0.0), 0.014); g_(KN.glass2, A.mid(0.62, 0.028), 0.012);
  },
  arm_(J, A) { const { S, B } = J, d = A.sd < 0 ? 1 : 0; S.group(d); S.egg(KN.gold, A.El, [0.056 * B, 0.056 * B, 0.056 * B]); S.group(d); S.tube(KN.steel, [[...A.low(0.2, 0.004), 0.054 * B], [...A.low(0.5, 0.004), 0.052 * B], [...A.low(0.86), 0.038 * B]]); S.group(d); S.tube(KN.gold, [[...A.low(0.36, 0.004), 0.056 * B], [...A.low(0.44, 0.004), 0.056 * B]]); S.group(d); S.egg(KN.glassR, V3.add(A.low(0.58), S.toward(), 0.044 * B), [0.013 * B, 0.022 * B, 0.013 * B]); S.group(d); S.tube(KN.gold, [[...A.low(0.84), 0.042 * B], [...A.low(0.93), 0.043 * B]]); },
  shin_(J, L, sd) { const { S, B } = J, d = sd < 0 ? 1 : 0; S.group(d); S.egg(KN.gold, V3.add(L.k, L.ax[0], 0.02 * B), [0.036 * B, 0.044 * B, 0.044 * B], L.ax); S.group(d); S.egg(KN.steel, L.mid(0.5, 0.02), [0.055 * B, 0.1 * B, 0.058 * B], L.ax); S.group(d); S.tube(KN.gold, [[...L.low(0.84), 0.036 * B], [...L.low(0.93), 0.037 * B]]); S.group(d); S.tube(KN.gold, [[...L.low(0.2, 0.03), 0.014 * B], [...L.low(0.75, 0.022), 0.012 * B]]); },
  R: swordOf(KN.blade, 0.68, 0.03, KN.gold, KN.leather, { grip: 0.11, pattern: (J, e) => { for (const z of [1, -1]) [[0.0, 0.14, KN.glassR], [0.13, 0.26, KN.glass], [0.24, 0.38, KN.glassR], [0.36, 0.5, KN.pink]].forEach(([a, b, m]) => J.S.poly(m, [e(a, 0, 0.4 * z), e((a + b) / 2, 0.55, 0.28 * z), e(b, 0, 0.4 * z), e((a + b) / 2, -0.55, 0.28 * z)], { z: 0.3 })); } })
};
const SWORDS = {
  rest: { hd: 0.045, hy: 0.35, ty: -0.35, sp: 0.03, ny: 0.1, fr: [-0.1, 0, 0.12], fl: [0.13, 0, -0.1], hr: [0.15, -0.14, 0.27], wr: [0.12, 0.9, 0.42], hl: [0.03, -0.31, -0.26], el: 0.9, er: 0.8, wind: 0.2 },
  idle(t) { const b = wave(t), c = wave(t, 0.2), r = this.rest; return { ...r, hd: r.hd + 0.007 * b, sp: r.sp + 0.012 * c, hr: [r.hr[0], r.hr[1] + 0.008 * c, r.hr[2]], hl: [r.hl[0], r.hl[1] + 0.01 * c, r.hl[2]], wr: [r.wr[0] + 0.03 * b, r.wr[1], r.wr[2]], wind: r.wind + 0.04 * wave(t, 0.4) }; },
  walk(t) { return strideOf({ ...this.rest, hr: [0.1, -0.16, 0.27], wr: [0.02, 0.88, 0.46] }, t); },
  act(t) {
    const a = this.rest, back = { hf: -0.07, hd: 0.1, hy: 0.1, ty: -1.0, sp: -0.12, ny: 0.75, fr: [-0.2, 0, 0.13], fl: [0.15, 0, -0.1], hr: [-0.02, 0.25, 0.12], wr: [-0.55, 0.8, 0.45], hl: [0.12, 0.12, -0.05], grip: 1, wind: 0.2, er: 1, el: 0.8 }, hold = { ...back, hd: 0.125, ty: -1.12, wr: [-0.8, 0.5, 0.5], hr: [-0.05, 0.26, 0.13] };
    const cut = { hf: 0.13, hd: 0.13, hy: 0.45, ty: 0.25, sp: 0.3, ny: -0.35, fr: [-0.2, 0, 0.13], fl: [0.36, 0, -0.1], pr: -0.5, hr: [0.3, 0.08, 0.05], wr: [0.92, 0.3, -0.1], hl: [0.25, 0, -0.05], grip: 1, wind: 0.75 }, end = { ...cut, hf: 0.17, hd: 0.17, ty: 0.75, sp: 0.42, ny: -0.75, hr: [0.24, -0.22, -0.08], wr: [0.45, -0.72, -0.5], wind: 0.95 }, stay = { ...end, hd: 0.165, wind: 0.6, wr: [0.35, -0.75, -0.55] };
    return moveAt([[0, a], [0.22, back, 0], [0.33, hold, 0], [0.44, cut, 2], [0.56, end, 1], [0.72, stay, 0], [1, a, 0]], t);
  },
  hab(t) { const a = this.rest, u = { ...a, hr: [0.16, 0.0, 0.03], wr: [0.02, 1, 0.02], sp: 0, ty: -0.1, hy: 0.2, ny: 0, grip: 0, hd: 0.03 }; return moveAt([[0, a], [0.3, u], [0.7, { ...u, np: 0.25, hd: 0.04 }], [1, a]], t); }
};
const poseOf = (M, g) => (g.act >= 0 ? M.act(g.act) : g.w ? M.walk(g.t) : g.qk >= 0 ? M.hab(g.qk) : M.idle(g.t));
FIG['shandalar-knight'] = [18, 34, g => human(g, KNIGHT, poseOf(SWORDS, g), SWORDS), 9];

// ---------- Krenko: too much gold, too many teeth ----------
const GO = { skin: stuff('#8a9c4a', 'skin'), nose: stuff('#94573f', 'skin'), vest: stuff('#8c342c'), hide: stuff('#6a6636'), spike: stuff('#cfc4a4', 'metal'), iron: stuff('#8b9099', 'metal'), stud: stuff('#4c4c5a', 'metal'), gold: stuff('#e6b23c', 'metal'), leather: stuff('#5e4128'), pants: stuff('#5a4a3a'), mouth: stuff('#3a1216'), tooth: stuff('#f0e4b8', 'glow'), gem: stuff('#d6eef0'), nail: stuff('#4a4030') };
GO.skin.T[2] = rgbN(...[95, 0.36, 0.32]); GO.skin.T[1] = rgbN(...[120, 0.35, 0.19]);
function goblinHead(J, o = {}) {
  const { S, hd, hh, Hd, Td, t } = J, sk = o.skin || GO.skin, jaw = J.P.jaw;
  Hd(sk, hd(-0.04, 0.12, 0), [0.42, 0.33, 0.37]); Hd(sk, hd(0.14, -0.12, 0), [0.33, 0.24, 0.35]); // flat skull, wide cheeks
  for (const q of [-1, 1]) { Hd(sk, hd(0.16, -0.1, q * 0.24), [0.18, 0.15, 0.14]); Td(sk, [hd(0.36, 0.13, q * 0.02), 0.07], [hd(0.36, 0.17, q * 0.17), 0.085], [hd(0.22, 0.2, q * 0.32), 0.05]); }
  Hd(sk, hd(0.17, -0.36 - jaw * 0.1, 0), [0.24, 0.13, 0.27]); // chin
  for (const q of [-1, 1]) { const w = wave(t, 0.1 * q) * 0.04; S.group(q < 0 ? 1 : 0); S.no++; const a = hd(-0.02, 0.13, q * 0.33), b = hd(-0.04, -0.09, q * 0.34), c = hd(-0.3, 0.2 + w, q * 0.98), m1 = hd(-0.1, 0.2 + w * 0.5, q * 0.62), m2 = hd(-0.14, 0.0, q * 0.62); S.poly(sk, [a, m1, c, m2, b]); S.poly(sk, [V3.mix(a, b, 0.5), V3.mix(a, m1, 0.6), V3.mix(c, a, 0.2), V3.mix(b, m2, 0.6)], { z: 0.6, tex: () => 0 }); Td(sk, [a, 0.05], [m1, 0.045], [c, 0.015]); }
  S.group(0); Hd(GO.mouth, hd(0.33, -0.25 - jaw * 0.05, 0), [0.13, 0.1 + jaw * 0.08, 0.29]);
  for (let i = -3; i <= 3; i++) { const z = i * 0.082, f = 0.46 - i * i * 0.014, l = [0.08, 0.11, 0.07, 0.1, 0.12, 0.07, 0.1][i + 3]; S.no++; Td(GO.tooth, [hd(f - 0.02, -0.17 + i * i * 0.008, z), 0.04], [hd(f, -0.17 - l + i * i * 0.008, z), 0.022]); if (i % 2) { S.no++; Td(GO.tooth, [hd(f - 0.02, -0.36 - jaw * 0.12, z), 0.038], [hd(f, -0.29 - jaw * 0.1, z), 0.016]); } }
  Td(sk, [hd(0.34, 0.2, 0), 0.08], [hd(0.5, 0.14, 0), 0.095], [hd(0.62, 0.03, 0), 0.1]); S.no++; Td(GO.nose, [hd(0.6, 0.04, 0), 0.1], [hd(0.7, -0.08, 0), 0.105], [hd(0.71, -0.2, 0), 0.05], [hd(0.67, -0.26, 0), 0.02]);
  const Y = [stuff('#ffe14a', 'glow'), 4], K = [DARK, 1], big = hh * S.K > 17; S.paint(hd(0.41, 0.07, 0.19), big ? ['kkkkk', '.kYYk', '..kk.'] : ['kkk', 'kYk'], { k: K, Y }, { tol: 5 }); S.paint(hd(0.42, 0.07, -0.19), big ? ['kkk', 'YYk', 'kk.'] : ['kk', 'Yk'], { k: K, Y }, { tol: 4 });
}
const lootOut = g => g.act > 0.42 && g.act < 0.86;
function lootOf(J, p, k) {
  const { S, B, t } = J, c = (x, y, z) => V3.add(p, [x * B * k, y * B * k, z * B * k]); S.group(0); S.egg(GO.gold, c(0, 0.05, 0), [0.1 * B * k, 0.05 * B * k, 0.11 * B * k]);
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.095 * Math.sqrt(i / 15); S.no++; S.egg(i % 6 === 4 ? GO.gem : GO.gold, c(Math.cos(a) * r, 0.105 - r * 0.45 + (i % 3) * 0.012, Math.sin(a) * r * 1.1), [0.024 * B, 0.013 * B, 0.024 * B]); }
  for (const [x, z, l] of [[0.08, 0.02, 0.17], [0.05, 0.1, 0.12], [0.07, -0.06, 0.1]]) { S.group(0); for (let i = 0; i < 5; i++) S.egg(GO.gold, c(x + 0.01 * wave(t, i * 0.1), 0.04 - l * i / 4, z), [0.012 * B, 0.017 * B, 0.012 * B]); }
}
const KRENKO = {
  h: 30, heads: 3.35, bulk: 1.34, sh: 1.1, waist: 1.12, gut: 0.03, leg: 0.86, arm: 1.14, hand: 1.5, hunch: 0.07, neck: -0.02, claws: 1, curl: 0.9, barearm: 1, legw: 0.85, trail: airy('#dfe8d0'),
  m: { skin: GO.skin, torso: GO.vest, belly: GO.vest, legs: GO.pants, nail: GO.nail, upper: GO.skin, hips: GO.pants, foot: GO.leather, boot: GO.leather, cuff: GO.hide },
  head: J => goblinHead(J),
  torso(J) {
    const { S, on, C, hp, Cx, E, T, B } = J; E(GO.skin, on(C, 0.05, 0.06, 0), [0.1, 0.09, 0.06], Cx); // open collar
    S.group(0); for (const q of [-1, 1]) T(GO.hide, [on(C, 0.0, 0.16, q * 0.1), 0.04], [on(C, 0.12, 0.05, q * 0.07), 0.03], [on(C, 0.15, -0.03, q * 0.03), 0.022]);
    S.group(0); E(GO.iron, on(C, 0.135, 0.0, 0), [0.04, 0.075, 0.075], Cx); for (const q of [-1, 1]) T(GO.iron, [on(C, 0.12, 0.05, q * 0.05), 0.028], [on(C, 0.06, 0.13, q * 0.1), 0.024]); S.group(0); E(GO.stud, on(C, 0.172, 0.0, 0), [0.018, 0.034, 0.034], Cx);
    S.group(0); skirtOf(J, GO.vest, { len: 0.2, torn: 0.35, n: 8, rx: 0.13, rz: 0.15 }); S.group(0); ringOf(J, GO.leather, 0.05, 0.135, 0.155, 0.026); S.group(0); E(GO.gold, hp(0.155, 0.05, 0), [0.02, 0.035, 0.04], J.Hx);
    S.group(0); E(GO.leather, hp(0.07, -0.03, 0.15), [0.05, 0.06, 0.045], J.Hx); for (let i = 0; i < 4; i++) E(GO.gold, hp(0.05 + i * 0.022, 0.03, 0.15 + (i % 2) * 0.02), [0.018, 0.014, 0.018]);
    for (let i = 0; i < 7; i++) { const a = -1 + i / 3; E(GO.gold, on(C, 0.1 + 0.05 * (1 - a * a), 0.085 - 0.05 * (1 - a * a), a * 0.1), [0.013, 0.013, 0.013]); }
  },
  shoulder_(J, A) { const { S, B, cR, cU, cF } = J, ax = A.ax, d = A.sd < 0 ? 1 : 0, c = V3.add(V3.add(A.Sh, cU, 0.03 * B), cR, A.sd * 0.02 * B); S.group(d); S.egg(GO.hide, c, [0.118 * B, 0.088 * B, 0.118 * B], ax); S.egg(GO.hide, V3.add(c, ax[1], -0.05 * B), [0.092 * B, 0.05 * B, 0.09 * B], ax); for (const [x, y, z] of [[0.3, 0.9, 0.2], [0.8, 0.45, 0.2], [0.1, 0.5, 0.85], [0.75, 0.1, 0.6], [-0.4, 0.75, 0.55]]) { const v = V3.nrm(V3.add(V3.add(V3.mul(cF, x), cU, y), cR, z * A.sd)); S.group(d); S.tube(GO.stud, [[...V3.add(c, v, 0.085 * B), 0.026 * B], [...V3.add(c, v, 0.155 * B), 0.004 * B]]); } },
  arm_(J, A) { const { S, B } = J, d = A.sd < 0 ? 1 : 0; S.group(d); S.tube(GO.leather, [[...A.low(0.5, 0.002), 0.056 * B], [...A.low(0.92), 0.046 * B]]); S.group(d); S.tube(GO.gold, [[...A.low(0.5, 0.002), 0.06 * B], [...A.low(0.56), 0.06 * B]]); },
  // the right arm full of loot, a clear stone in the other hand
  R(J, p) { if (!lootOut(J.g)) lootOf(J, V3.add(V3.add(p, J.cF, 0.02 * J.B), J.cR, -0.06 * J.B), 1); },
  L(J, p, d, n) { const { S, B } = J, c = V3.add(p, [0, 1, 0], 0.12 * B); S.group(0); S.egg(GO.gem, c, [0.042 * B, 0.042 * B, 0.042 * B]); S.group(0); S.egg(stuff('#ffffff', 'glow'), V3.add(V3.add(c, S.toward(), 0.036 * B), [0, 1, 0], 0.012 * B), [0.014 * B, 0.014 * B, 0.014 * B]); S.group(0); S.tube(GO.gold, [...Array(9)].map((_, i) => { const q = i / 8 * TAU; return [...V3.add(c, [Math.cos(q) * 0.036 * B, -0.032 * B, Math.sin(q) * 0.036 * B]), 0.014 * B]; }), { sub: 1 }); S.tube(GO.gold, [[...V3.add(c, [0, -0.04 * B, 0]), 0.018 * B], [...V3.add(c, [0, -0.085 * B, 0]), 0.012 * B]]); },
  front(J) { // coins in the air
    const { S, B, g } = J, a = g.act ?? -1; if (a < 0.4 || a > 0.74) return; const v = (a - 0.4) / 0.34;
    for (let i = 0; i < 13; i++) { const s1 = noise1(i * 7 + 1), s2 = noise1(i * 7 + 3), s3 = noise1(i * 7 + 5), x = 0.5 + v * (0.6 + 0.8 * s1), y = 0.72 + (0.5 + 0.6 * s2) * v - 1.35 * v * v; if (y < 0.02) continue; const w = Math.abs(Math.sin(v * 14 + i)); S.group(0); S.egg(i % 5 ? GO.gold : GO.gem, [x * B, y * B, (s3 - 0.5) * 0.45 * v * B], [0.024 * B, (0.008 + 0.018 * w) * B, 0.024 * B]); }
  }
};
const GOBMOVE = {
  __proto__: SWORDS, rest: { hd: 0.07, hy: 0.3, ty: -0.25, sp: 0.16, ny: 0.1, np: -0.1, fr: [-0.09, 0, 0.15], fl: [0.13, 0, -0.13], hr: [0.24, -0.12, 0.17], wr: [0.1, 0.3, -1], hl: [0.22, 0.17, -0.34], wl: [0.2, 1, -0.2], el: 0.8, er: 1, wind: 0.2, jaw: 0.1 },
  walk(t) { return strideOf({ ...this.rest, hd: 0.08 }, t, { right: 0.15, l: 0.16, h: 0.09, wide: 1.6, wind: 0.4 }); },
  act(t) { const a = this.rest, back = { ...a, hf: -0.07, hd: 0.13, hy: 0.15, ty: -0.95, sp: 0.02, ny: 0.65, fr: [-0.18, 0, 0.14], fl: [0.13, 0, -0.12], hr: [-0.08, 0.05, 0.36], hl: [0.26, 0.05, -0.3], jaw: 0.5 }, hit = { ...back, hf: 0.12, hd: 0.13, hy: 0.4, ty: 0.55, sp: 0.38, ny: -0.35, fl: [0.32, 0, -0.12], fr: [-0.2, 0, 0.14], pr: -0.5, hr: [0.42, 0.16, 0.12], hl: [0.0, -0.02, -0.4], jaw: 1.1, wind: 0.8 }, end = { ...hit, hr: [0.4, -0.02, 0.05], ty: 0.7 }; return moveAt([[0, a], [0.2, back], [0.33, { ...back, hd: 0.15, ty: -1.05 }], [0.45, hit, 2], [0.56, end, 1], [0.74, end], [1, a]], t); },
  hab(t) { const a = this.rest, u = { ...a, hl: [0.3, 0.2, -0.16], np: 0.05, ny: -0.35, jaw: 0.9, hd: 0.05 }; return moveAt([[0, a], [0.25, u], [0.45, { ...u, jaw: 0.2, hd: 0.09 }], [0.6, { ...u, jaw: 1 }], [0.78, { ...u, jaw: 0.3, hd: 0.09 }], [1, a]], t); }
};
FIG['ravnica-rival'] = [18, 34, g => human(g, KRENKO, poseOf(GOBMOVE, g), GOBMOVE), 9];

// ---------- Ob Nixilis, after his printed cards: rust red over black, the burning mark on his chest, ram's horns, a mane of spines, one hand on fire ----------
const OB = { skin: stuff('#8e3d2c', 'skin'), dark: stuff('#63303a', 'skin'), face: stuff('#8a4a58', 'skin'), horn: stuff('#4a3850', 'metal'), fire: stuff('#ff8a24', 'glow'), eye: stuff('#ffd86a', 'glow'), bone: stuff('#f0dcc0', 'glow'), nail: stuff('#2c222a'), black: stuff('#3a343e', 'metal'), jaw: stuff('#5c5468', 'metal'), spine: stuff('#46384a'), fur: stuff('#5a2a28'), cloth: stuff('#6a2620'), wing: stuff('#7a2f2c'), wbone: stuff('#4a2028', 'skin'), mouth: stuff('#3a0e12'), rim: stuff('#7d6f78', 'metal') };
OB.skin.T[5] = rgbN(24, 0.86, 0.68); OB.skin.T[4] = rgbN(15, 0.68, 0.53); OB.skin.T[3] = rgbN(9, 0.58, 0.41); OB.skin.T[2] = rgbN(6, 0.52, 0.27); OB.skin.T[1] = rgbN(346, 0.42, 0.16);
const NIX = {
  h: 47, heads: 4.1, bulk: 1.5, sh: 1.18, waist: 0.88, arm: 1.12, hand: 1.35, hunch: 0.05, neck: 0.055, claws: 1, curl: 0.55, fan: 0.42, barearm: 1, bareleg: 1, baretorso: 1, legw: 0.95, stance: 1.35, trail: airy('#ffa040'),
  m: { skin: OB.skin, torso: OB.skin, legs: OB.fur, thigh: OB.fur, shin: OB.dark, nail: OB.nail, hips: OB.fur, neck: OB.face, hand: OB.skin },
  behind(J) {
    const { S, B, hp, t, P } = J; for (const q of [-1, 1]) batOf(J, OB.wing, OB.wbone, q, { span: 0.8, torn: 0.2, open: 0.68 + P.tw, dim: q > 0 ? 0 : 1 });
    S.group(1); const T = []; for (let i = 0; i <= 9; i++) { const v = i / 9, a = wave(t, -v * 0.6) * 0.05 * v; T.push([...hp(-0.08 - 0.42 * Math.sin(v * 2.1), -0.02 - 0.42 * Math.sin(v * 1.7) + 0.2 * v ** 3 + a, 0.1 + 0.62 * v + a), (0.055 * (1 - v) + 0.008) * B]); } S.tube(OB.dark, T, { tex: v => (Math.sin(v * 60) > 0.8 ? -1 : 0) });
  },
  head(J) {
    const { S, hd, hh, Hd, Td, P } = J, jaw = 0.15 + P.jaw; S.group(0);
    Hd(OB.face, hd(-0.04, 0.1, 0), [0.42, 0.39, 0.35]); Hd(OB.face, hd(0.12, -0.14, 0), [0.29, 0.29, 0.28]);
    for (const q of [-1, 1]) { Td(OB.face, [hd(0.41, 0.13, q * 0.03), 0.06], [hd(0.37, 0.22, q * 0.17), 0.075], [hd(0.14, 0.26, q * 0.31), 0.06]); Hd(OB.face, hd(0.22, -0.11, q * 0.21), [0.15, 0.09, 0.1]); Td(OB.face, [hd(-0.02, -0.16, q * 0.27), 0.09], [hd(0.14, -0.4 - jaw * 0.08, q * 0.19), 0.085], [hd(0.27, -0.46 - jaw * 0.14, q * 0.04), 0.08]); }
    Td(OB.face, [hd(0.41, 0.08, 0), 0.05], [hd(0.49, -0.1, 0), 0.07]);
    S.group(0); Hd(OB.mouth, hd(0.33, -0.28 - jaw * 0.05, 0), [0.11, 0.05 + jaw * 0.07, 0.13]);
    for (const q of [-1, 1]) { Td(OB.bone, [hd(0.42, -0.22, q * 0.09), 0.03], [hd(0.43, -0.3, q * 0.09), 0.01]); }
    // the helmet: a dark cap with a ridge down to the brow, plates along the jaw that run into a spike at the chin
    S.group(0); Hd(OB.black, hd(-0.07, 0.2, 0), [0.46, 0.37, 0.385]); Td(OB.black, [hd(0.3, 0.2, 0.3), 0.055], [hd(0.42, 0.23, 0.12), 0.06], [hd(0.47, 0.14, 0), 0.05], [hd(0.42, 0.23, -0.12), 0.06], [hd(0.3, 0.2, -0.3), 0.055]); S.group(0); Td(OB.rim, [hd(-0.3, 0.58, 0), 0.04], [hd(0.1, 0.6, 0), 0.055], [hd(0.38, 0.4, 0), 0.05], [hd(0.48, 0.16, 0), 0.03]);
    for (const q of [-1, 1]) { S.group(q < 0 ? 1 : 0); S.cloth(OB.jaw, [[hd(-0.14, 0.14, q * 0.43), hd(0.02, 0.12, q * 0.45), hd(0.17, 0.06, q * 0.4)], [hd(-0.1, -0.14, q * 0.45), hd(0.06, -0.16, q * 0.45), hd(0.24, -0.16, q * 0.37)], [hd(-0.02, -0.38, q * 0.42), hd(0.14, -0.4 - jaw * 0.06, q * 0.39), hd(0.36, -0.37 - jaw * 0.08, q * 0.25)], [hd(0.14, -0.6 - jaw * 0.1, q * 0.27), hd(0.3, -0.62 - jaw * 0.1, q * 0.23), hd(0.5, -0.47 - jaw * 0.1, q * 0.05)], [hd(0.42, -0.76 - jaw * 0.1, q * 0.03), hd(0.46, -0.76 - jaw * 0.1, q * 0.03), hd(0.5, -0.76 - jaw * 0.1, 0)]], { z: 0.8 }); Td(OB.rim, [hd(0.17, 0.08, q * 0.42), 0.035], [hd(0.25, -0.16, q * 0.39), 0.04], [hd(0.37, -0.37 - jaw * 0.08, q * 0.27), 0.045], [hd(0.52, -0.48 - jaw * 0.1, q * 0.06), 0.04]); Td(OB.rim, [hd(-0.02, -0.4, q * 0.43), 0.02], [hd(0.16, -0.6 - jaw * 0.1, q * 0.28), 0.03], [hd(0.48, -0.78 - jaw * 0.1, q * 0.02), 0.025]); S.group(q < 0 ? 1 : 0); Td(OB.black, [hd(-0.08, 0.0, q * 0.38), 0.1], [hd(-0.16, -0.12, q * 0.62), 0.06], [hd(-0.2, -0.16, q * 0.84), 0.008]); }
    // the horns: thick and smooth, out to the side and then up to a point; shorter ones stand between them
    for (const q of [-1, 1]) { S.group(q < 0 ? 1 : 0); const Z = [[0.12, 0.34, 0.2, 0.17], [0.06, 0.42, 0.5, 0.18], [0.0, 0.5, 0.82, 0.165], [-0.02, 0.74, 1.06, 0.13], [0.02, 1.02, 1.1, 0.09], [0.1, 1.26, 0.98, 0.05], [0.18, 1.42, 0.8, 0.012]]; S.tube(OB.horn, Z.map(([f, u, r, w]) => [...hd(f, u, q * r), w * hh]));
      S.group(q < 0 ? 1 : 0); Td(OB.horn, [hd(0.12, 0.4, q * 0.12), 0.085], [hd(0.04, 0.68, q * 0.17), 0.055], [hd(0.12, 0.9, q * 0.13), 0.01]); Td(OB.horn, [hd(-0.14, 0.42, q * 0.26), 0.08], [hd(-0.28, 0.72, q * 0.4), 0.05], [hd(-0.26, 0.98, q * 0.44), 0.01]); }
    S.group(0); Td(OB.fire, [hd(0.34, 0.5, 0), 0.02], [hd(0.44, 0.38, 0), 0.05], [hd(0.5, 0.25, 0), 0.02]);
    const E = [OB.eye, 4], F = [OB.fire, 3], K = [DARK, 1]; S.paint(hd(0.4, 0.03, 0.17), ['kkkk', 'kFEE', 'kFEF'], { E, F, k: K }, { tol: 5 }); S.paint(hd(0.41, 0.03, -0.17), ['kkk', 'EEk', 'FEk'], { E, F, k: K }, { tol: 4 });
  },
  torso(J) {
    const { S, on, C, hp, T, E, B } = J, cr = (w, ...q) => { S.group(0); T(w > 0.0095 ? OB.eye : OB.fire, ...q.map(([x, y, z], i) => [on(C, x, y, z), i && i < q.length - 1 ? w : w * 0.5])); };
    // the mark: a line down the breastbone, a slash over each side of the chest, a wide hook over the belly
    cr(0.01, [0.135, 0.1, 0], [0.15, 0.05, 0], [0.142, -0.02, 0], [0.135, -0.09, 0], [0.13, -0.17, 0]); for (const q of [-1, 1]) { cr(0.012, [0.15, 0.125, q * 0.06], [0.178, 0.085, q * 0.08], [0.182, 0.03, q * 0.072]); cr(0.007, [0.14, -0.015, 0], [0.13, -0.03, q * 0.07], [0.085, -0.055, q * 0.125]); cr(0.007, [0.13, -0.16, 0], [0.12, -0.13, q * 0.045], [0.1, -0.1, q * 0.085]); }
    // collar and mane
    for (const q of [-1, 1]) { S.group(0); T(OB.black, [on(C, -0.08, 0.19, q * 0.12), 0.034], [on(C, 0.04, 0.165, q * 0.1), 0.032], [on(C, 0.1, 0.11, q * 0.02), 0.022]); S.group(0); T(OB.black, [on(C, -0.01, 0.18, q * 0.12), 0.036], [on(C, 0.0, 0.24, q * 0.16), 0.026], [on(C, 0.03, 0.32, q * 0.18), 0.003]); }
    for (let k = 0; k < 2; k++) for (let i = -2; i <= 2; i++) { const z = i * 0.075 + (k ? 0.035 : 0), l = 0.2 - k * 0.04 + 0.03 * (i % 2); S.group(1); T(OB.spine, [on(C, -0.06 - k * 0.05, 0.15 - k * 0.07, z), 0.034], [on(C, -0.15 - k * 0.05, 0.22 - k * 0.04, z * 1.5), 0.026], [on(C, -0.17 - k * 0.09, 0.2 + l - k * 0.05, z * 1.9), 0.003]); }
    S.group(0); skirtOf(J, OB.cloth, { len: 0.3, torn: 0.5, n: 7, a0: -0.75, a1: 0.75, flare: 0.2, rx: 0.135, rz: 0.14 }); S.group(0); ringOf(J, OB.black, 0.055, 0.132, 0.15, 0.024); S.group(0); E(OB.rim, hp(0.155, 0.055, 0), [0.02, 0.035, 0.035], J.Hx);
  },
  shoulder_(J, A) { const { S, B, cR, cU, cF } = J, d = A.sd < 0 ? 1 : 0, c = V3.add(A.Sh, cU, 0.02 * B);
    for (const [x, y, z, l] of [[-0.35, 1, 0.1, 0.23], [-0.45, 0.75, 0.55, 0.21], [-0.55, 0.4, 0.85, 0.17], [-0.4, 0.0, 1, 0.13]]) { const v = V3.nrm(V3.add(V3.add(V3.mul(cF, x), cU, y), cR, z * A.sd)), a = V3.add(c, v, 0.035 * B); S.group(d); S.tube(OB.spine, [[...a, 0.034 * B], [...V3.add(a, v, l * 0.5 * B), 0.026 * B], [...V3.add(V3.add(a, v, l * 0.85 * B), cU, l * 0.35 * B), 0.003 * B]]); } },
  arm_(J, A) { const { S, B } = J, d = A.sd < 0 ? 1 : 0; S.group(d); S.tube(OB.black, [[...A.low(0.12, 0.004), 0.072 * B], [...A.low(0.35, 0.006), 0.078 * B], [...A.low(0.95), 0.052 * B]]); for (const v of [0.14, 0.52, 0.93]) { S.group(d); S.tube(OB.rim, [[...A.low(v, 0.003), (0.082 - v * 0.024) * B], [...A.low(v + 0.04, 0.003), (0.081 - v * 0.024) * B]]); } for (let i = 0; i < 2; i++) { S.group(d); S.tube(OB.black, [[...A.low(0.1 + i * 0.28, -0.05), 0.026 * B], [...A.low(-0.14 + i * 0.28, -0.13), 0.003 * B]]); } },
  shin_(J, L, sd) { const { S, B } = J, d = sd < 0 ? 1 : 0; for (let i = 0; i < 7; i++) { const a = i * 2.4; S.group(d); S.tube(OB.fur, [[...L.mid(0.25 + i * 0.1, -0.03, Math.sin(a) * 0.05), 0.026 * B], [...L.mid(0.45 + i * 0.1, -0.085 - 0.02 * (i % 2), Math.sin(a) * 0.08), 0.003 * B]]); } for (let i = 0; i < 2; i++) { S.group(d); S.tube(OB.fire, [[...L.low(0.25 + i * 0.25, 0.042, -0.02 + i * 0.03), 0.004 * B], [...L.low(0.34 + i * 0.25, 0.046, 0.005), 0.008 * B], [...L.low(0.45 + i * 0.25, 0.04, 0.02), 0.004 * B]]); } },
  foot_(J, L, sd) { const { S, B, U } = J, d = sd < 0 ? 1 : 0, y = V3.add(L.a, U, -0.012 * B), sdv = V3.nrm(V3.cross(L.fd, U)); S.group(d); S.tube(OB.dark, [[...V3.add(y, L.fd, -0.035 * B), 0.036 * B], [...V3.add(y, L.fd, 0.05 * B), 0.045 * B]]); for (let i = -1; i <= 1; i++) { const a = V3.add(V3.add(y, L.fd, 0.055 * B), sdv, i * 0.036 * B), v = V3.nrm(V3.add(L.fd, sdv, i * 0.35)), b = V3.add(V3.add(a, v, 0.05 * B), U, -0.008 * B); S.tube(OB.dark, [[...a, 0.026 * B], [...V3.add(a, U, 0.008 * B), 0.025 * B], [...b, 0.02 * B]]); S.group(d); S.tube(OB.nail, [[...b, 0.02 * B], [...V3.add(V3.add(b, v, 0.055 * B), U, -0.014 * B), 0.003 * B]]); } return true; },
  front(J) { // the burning hand and the arc it leaves
    const { S, B, g, cF, cR } = J, a = g.act ?? -1, k = a > 0.15 && a < 0.7 ? 1.75 : 1.25; flameAt(J, V3.add(V3.add(J.HR, [0, 1, 0], 0.06 * B), S.toward(), a >= 0 ? 0 : 0.07 * B), k, '#ff7a1c');
    if (a > 0.4 && a < 0.62) { const w = 1 - (a - 0.4) / 0.22; for (let i = -1; i <= 1; i++) { S.group(0); const c = V3.add(V3.add(J.HR, cF, 0.06 * B), cR, i * 0.06 * B); S.tube(i ? OB.fire : OB.eye, [[...V3.add(c, [-0.34 * B, 0.46 * B, 0.12 * B]), 0.003 * B], [...V3.add(c, [-0.02 * B, 0.27 * B, 0.06 * B]), 0.045 * w * B], [...c, 0.03 * w * B]]); } }
  }
};
const BRUTE = {
  __proto__: SWORDS, rest: { hd: 0.09, hy: 0.28, ty: -0.25, sp: 0.2, ny: 0.05, np: -0.1, fr: [-0.12, 0, 0.13], fl: [0.17, 0, -0.13], hr: [0.06, 0.24, 0.56], wr: [0.1, 0.9, 0.3], hl: [0.2, -0.24, -0.4], el: 1.1, er: 0.3, wind: 0.2, jaw: 0.1 },
  walk(t) { return strideOf({ ...this.rest, hr: [0.06, 0.18, 0.56] }, t, { l: 0.2, h: 0.09, lean: 0.06, wide: 1.5, wind: 0.35, arms: 1.2 }); },
  act(t) { const a = this.rest, back = { ...a, hf: -0.09, hd: 0.13, hy: 0.15, ty: -1.0, sp: 0.0, ny: 0.7, np: -0.2, fr: [-0.22, 0, 0.13], fl: [0.15, 0, -0.1], hr: [-0.12, 0.36, 0.5], hl: [0.12, -0.02, -0.56], jaw: 0.7, wind: 0.2, tw: 0.25 }, hold = { ...back, hd: 0.15, ty: -1.12, hr: [-0.16, 0.36, 0.5] }, hit = { ...back, hf: 0.18, hd: 0.17, ty: 0.7, sp: 0.42, ny: -0.6, fl: [0.38, 0, -0.1], fr: [-0.24, 0, 0.13], pr: -0.5, hr: [0.52, 0.06, 0.14], hl: [-0.06, 0, -0.42], jaw: 1.2, wind: 0.9, tw: -0.12 }, end = { ...hit, hr: [0.46, -0.2, 0.1], ty: 0.85 }; return moveAt([[0, a], [0.22, back], [0.34, hold], [0.45, hit, 2], [0.56, end, 1], [0.73, end], [1, a]], t); },
  hab(t) { const a = this.rest, u = { ...a, hd: 0.03, sp: -0.1, np: -0.35, jaw: 1.2, hr: [0.06, 0.42, 0.5], hl: [0.08, -0.04, -0.5], tw: 0.25 }; return moveAt([[0, a], [0.15, { ...a, hd: 0.14, sp: 0.4 }], [0.36, u, 1], [0.75, { ...u, np: -0.4 }], [1, a]], t); }
};
FIG['zendikar-lordB'] = [34, 52, g => human(g, NIX, poseOf(BRUTE, g), BRUTE), 8];
FIG['shandalar-goblin'] = FIG['ravnica-rival'];

// ---------------------------------------------------------------- the one you play: a traveller between the planes, hood and scarf, no weapon
const FIVE = ['#fff3c0', '#4fb4ff', '#a86ae8', '#ff6a3a', '#5fd86a'];
const SCARF = { behind: (J, fo) => {
  const { S, B, on, C, t, P } = J, m = M_(fo.scarf), m2 = M_(tone2(fo.scarf, -0.1)), w = 0.35 + P.wind;
  // two ends of the scarf, they move after the wind
  [[m2, 0.5, 0.04, 0.3], [m, 0.42, -0.03, 0]].forEach(([mt, len, z, ph]) => { const rows = []; for (let i = 0; i <= 7; i++) { const v = i / 7, x = -0.09 - v * len * (0.3 + 0.62 * w), y = 0.15 - v * len * (0.95 - 0.55 * w) + wave(t, ph - v * 0.6) * 0.035 * v, k = 0.05 + 0.012 * v; const c = z + 0.05 + v * 0.16; rows.push([on(C, x - 0.01, y + k, c - 0.03), on(C, x, y, c), on(C, x - 0.01, y - k, c + 0.03)]); } S.group(0); S.cloth(mt, rows, { tex: (u, v) => (v > 0.8 && v < 0.88 ? -1 : v > 0.95 && Math.sin(u * 30) > 0 ? null : 0) }); });
}, over: (J, fo) => {
  const { S, on, C, T, B } = J, m = M_(fo.scarf), m2 = M_(tone2(fo.scarf, -0.1)), ring = (mt, y, r, k, tilt) => T(mt, ...[...Array(13)].map((_, i) => { const a = i / 12 * TAU; return [on(C, Math.cos(a) * r * 1.02 + 0.012, y + Math.cos(a) * tilt + Math.sin(a * 3) * 0.006, Math.sin(a) * r * 1.12), k]; }));
  S.group(0); ring(m2, 0.165, 0.088, 0.036, -0.02);
  S.group(0); S.egg(m2, on(C, 0.108, 0.15, 0.045), [0.03 * B, 0.034 * B, 0.03 * B]);
}, tune: f => { const M = f.move; M.act = t => M.hab(t); } };
const WALKER = { s: 1.02, c: '#6a5f52', skin: '#d9a47e', head: 'hood', hood: '#4f5a55', hair: '#4a3428', hairk: 'short', cape: '#4f5a55', scarf: '#c0502f', skirt: '#6a5f52', legs: '#4a443e', boots: '#5a4030', bracer: '#6b4c34', belt: '#5a3c26', strike: 'none', Ra: 'down', La: 'down' };
EXTRA.walker = EXTRA['walker-mirror'] = SCARF;
P_('walker', WALKER, 17, 35);
// what is worn shows: 'walker~sword#cdd8e4~plate#d3dae4~boots#6a4a34' is the traveller with these three pieces (see gearFig() in gear.js)
const ARM_AS = { sickle: 'scimitar' }, POLE = ['spear', 'staff', 'bow'];
const WEARS = {
  plate: c => ({ chest: 'plate', plate: c, pad: c, bracer: c, cape: '#8a2f2a', sleeve: '#4a443e' }),
  bone: c => ({ chest: 'ribs', rib: c, pad: c, bracer: c, c: '#4a3a34', skirt: '#4a3a34', cape: '#3f3a34', hood: '#3f3a34' }),
  mail: c => ({ c, pad: tone2(c, -0.15), skirt: c, bracer: tone2(c, -0.25), cape: '#3a3a3e', hood: '#3a3a3e' }),
  harness: c => ({ chest: 'wraps', c2: c, bracer: c, belt: c, cape: '#66756a', hood: '#66756a' }),
  cloak: c => ({ cape: c, hood: c, trim: '#e0b84a' }),
  coat: c => ({ chest: 'coat', c, skirt: c, c2: '#e6ddc9', cape: tone2(c, -0.25), hood: tone2(c, -0.25) })
};
function outfit(id) {
  if (FIG[id] || !id?.startsWith('walker~')) return;
  const [w, a, b] = id.split('~').slice(1).map(q => (q ? [q.slice(0, -7), q.slice(-7)] : null)), o = { ...WALKER };
  if (a) Object.assign(o, WEARS[a[0]]?.(a[1]));
  if (w) Object.assign(o, w[0] === 'bow' ? { L: w, La: 'fore' } : { R: [ARM_AS[w[0]] || w[0], w[1]], Ra: POLE.includes(w[0]) ? 'fore' : 'down' });
  if (b) o.boots = b[1];
  EXTRA[id] = SCARF;
  P_(id, o, 17, 35);
  BOX[id] = BOX.walker;
}
WOMEN.add('walker-f'); EXTRA['walker-f'] = SCARF;
P_('walker-f', { ...WALKER, hair: '#6a3a24', skin: '#e4b48e', skl: 0.26, iris: '#4a6a4a' }, 17, 35);
P_('walker-mirror', { ...WALKER, c: '#8fb7d9', skin: '#cfe7ff', hood: '#5a6f8f', hair: '#dff2ff', cape: '#5a6f8f', scarf: '#a9c4e0', skirt: '#8fb7d9', legs: '#7a94b0', boots: '#5a6f8f', bracer: '#c9dcee', belt: '#5a6f8f' }, 17, 35);

// made of light: rings of energy turn around the body, sparks of all colours run along them
EXTRA['shandalar-last'] = { behind: J => ringsAt(J, -1), over: J => ringsAt(J, 1) };
function ringsAt(J, side) {
  const { S, B, C, on, t } = J, O = on(C, 0, -0.12, 0);
  [['#ffd27a', 0.5, 0.35], ['#ff9ae0', 0.62, -0.5], ['#fff0c0', 0.74, 1.1]].forEach(([c, r, k], i) => {
    const at = a => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return [O[0] + (x * Math.cos(k)) * B, O[1] + (x * Math.sin(k) + z * 0.2) * B, O[2] + z * B]; }, run = [];
    for (let j = 0; j <= 14; j++) run.push([...at((side > 0 ? 0 : Math.PI) + j / 14 * Math.PI), 0.009 * B]);
    S.group(0); S.tube(M_(c, 'glow'), run, { sub: 1 });
    for (let j = 0; j < 2; j++) { const a = (t / 2 + j / 2 + i / 3) * TAU; if (Math.sign(Math.sin(a) || 1) === side) ballAt(J, at(a), 0.035, FIVE[(i * 2 + j) % 5]); }
  });
}
// a weird: cooled crust over a burning inside; it breaks open everywhere
EXTRA['ravnica-weird'] = { over: J => {
  const { S, B, on, C, LR, LL } = J, m = M_('#ff7a1a', 'glow'), h = M_('#ffd24a', 'glow'), l = (q, r, ...p) => S.tube(q, p.map((x, i) => [...x, (i % 2 ? r : r * 0.5) * B]), { sub: 1 });
  S.group(0); for (const q of [-1, 1]) { l(m, 0.016, on(C, 0.17, 0.02, q * 0.02), on(C, 0.17, 0.1, q * 0.09), on(C, 0.1, 0.17, q * 0.17), on(C, 0.05, 0.17, q * 0.24)); l(m, 0.013, on(C, 0.17, 0.02, q * 0.02), on(C, 0.16, -0.07, q * 0.08), on(C, 0.1, -0.13, q * 0.13)); }
  l(h, 0.02, on(C, 0.18, 0.12, 0), on(C, 0.19, 0.02, 0.01), on(C, 0.17, -0.12, -0.01));
  for (const L_ of [LR, LL]) if (L_.mid) l(m, 0.012, L_.mid(0.2, 0.1, 0.02), L_.mid(0.45, 0.11, -0.02), L_.mid(0.7, 0.085, 0.02));
} };
