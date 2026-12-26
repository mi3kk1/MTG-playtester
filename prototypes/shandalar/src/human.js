// Everything on two legs: a skeleton with real joints, muscles over the bones, clothes and plates over the muscles.
// A pose is a list of numbers, a movement goes smoothly from pose to pose. Body space: f forward, u up, r to the figure's own right.
const POSE0 = { hf: 0, hd: 0.03, hy: 0.25, sp: 0.06, sl: 0, ty: -0.2, np: 0, ny: -0.15, ff: 0, fr: [-0.05, 0, 0.13], fl: [0.12, 0, -0.13], pr: 0, pl: 0, hr: [0.12, -0.3, 0.26], hl: [0.1, -0.3, -0.27], wr: [0.8, 0.55, 0.15], wl: [0.6, 0.8, 0], er: 0.6, el: 0.6, wind: 0.25, jaw: 0, tw: 0, grip: 0 };
const lerpP = (a, b, t) => { const o = {}; for (const k in POSE0) { const x = a[k] ?? POSE0[k], y = b[k] ?? POSE0[k]; o[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : x + (y - x) * t; } return o; };
// keys: [time, pose, ease]. ease 0 slows down at both ends, 1 snaps in fast and settles, 2 speeds up
const EASE = [t => t * t * (3 - 2 * t), t => 1 - (1 - t) ** 3, t => t ** 2.4, t => t];
function moveAt(L, t) { let i = 0; while (i < L.length - 2 && t >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return lerpP(a[1], b[1], EASE[b[2] || 0](u)); }
const bend = (a, b, l1, l2, pole) => {
  let d = V3.sub(b, a), D = V3.len(d); const M = (l1 + l2) * 0.998; if (D > M) { d = V3.mul(d, M / D); D = M; b = V3.add(a, d); } if (D < Math.abs(l1 - l2) + 0.01) D = Math.abs(l1 - l2) + 0.01;
  const n = V3.nrm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = V3.nrm(V3.add(pole, n, -V3.dot(pole, n)));
  return [V3.add(V3.add(a, n, x), p, h), b];
};
const frameOn = (dir, up) => { const y = V3.nrm(dir), z = V3.nrm(V3.cross(up, y)), x = V3.cross(y, z); return [x, y, z]; }; // y along dir
const noise1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// o: h height, heads how many heads tall, bulk, sh width of the shoulders, waist, m: materials by place, head/torso/over: what makes this one special
function rig(g, o, P) {
  P = { ...POSE0, ...P };
  const s = o.h, hh = s / (o.heads || 5), B = s - hh * 0.92, k = o.bulk || 1, m = o.m, S = new Solid(g.W, g.H, ...g.px(0, 0), g.k, g.back ? Math.PI - (o.yaw ?? 0.5) : o.yaw ?? 0.5, 0.17, g.x.m[0] < 0 ? -1 : 1), a3 = (p, q, r) => [p, q, r];
  const legL = 0.25 * B * (o.leg || 1), shin = 0.24 * B * (o.leg || 1), ank = 0.045 * B, armL = 0.205 * B * (o.arm || 1), fore = 0.185 * B * (o.arm || 1), U = [0, 1, 0], R0 = [0, 0, 1], tx = P;
  // pelvis, spine, chest
  const hipU = (0.535 * (o.leg || 1) - tx.hd) * B, hip = [tx.hf * B, hipU, 0], hF = V3.rot([1, 0, 0], U, tx.hy), hR = V3.rot(R0, U, tx.hy), hU = V3.rot(U, hR, -tx.sp * 0.4);
  const cR0 = V3.rot(R0, U, tx.hy + tx.ty), lean = v => V3.rot(V3.rot(v, cR0, -tx.sp), V3.rot([1, 0, 0], U, tx.hy + tx.ty), tx.sl), cF = lean(V3.rot([1, 0, 0], U, tx.hy + tx.ty)), cU = lean(U), cR = lean(cR0);
  const C = V3.add(V3.add(hip, hU, 0.16 * B), cU, 0.15 * B), on = (c, x, y, z) => [0, 1, 2].map(i => c[i] + (cF[i] * x + cU[i] * y + cR[i] * z) * B), hp = (x, y, z) => [0, 1, 2].map(i => hip[i] + (hF[i] * x + hU[i] * y + hR[i] * z) * B);
  const sw = 0.175 * (o.sh || 1) * (0.55 + 0.45 * k), shR = on(C, 0, 0.1, sw), shL = on(C, 0, 0.1, -sw), Cx = [cF, cU, cR], Hx = [hF, hU, hR];
  // head
  const ny = tx.hy + tx.ty + tx.ny - (g.back ? 0 : 0.32), nF = V3.rot(V3.rot([1, 0, 0], U, ny), V3.rot(R0, U, ny), -tx.np - tx.sp * 0.25), nR = V3.rot(R0, U, ny), nU = V3.cross(nR, nF), neck = on(C, 0.005 + (o.hunch || 0) * 0.3, 0.165, 0), hc = V3.add(V3.add(neck, cU, (o.neck ?? 0.035) * B), V3.add(V3.mul(nU, hh * 0.46), cF, (0.015 + (o.hunch || 0)) * B)), hd = (x, y, z) => [0, 1, 2].map(i => hc[i] + (nF[i] * x + nU[i] * y + nR[i] * z) * hh), Nx = [nF, nU, nR];
  // hands and feet
  const place = (q, sd) => on(C, q[0], q[1], q[2]), poleOf = (e, sd) => V3.add(V3.add(V3.mul(cR, sd * e), cU, -0.8), cF, -0.55);
  let HR = place(tx.hr), HL = place(tx.hl); const wr = V3.nrm(V3.add(V3.add(V3.mul(cF, tx.wr[0]), U, tx.wr[1]), cR, tx.wr[2]));
  if (tx.grip > 0) HL = V3.mix(HL, V3.add(HR, wr, -0.085 * B * (o.gripk || 1)), tx.grip);
  const [ER, WR] = bend(shR, HR, armL, fore, poleOf(tx.er, 1)), [EL, WL] = bend(shL, HL, armL, fore, poleOf(tx.el, -1));
  const foot = (q, p, sd) => { const a = [q[0] * B, ank + q[1] * B, q[2] * B * (o.stance || 1)], h = hp(0, 0, sd * 0.072 * (0.6 + 0.4 * k)), kn = bend(h, a, legL, shin, V3.add(V3.mul(hF, 1), hR, sd * 0.35)); return { h, k: kn[0], a: kn[1], p }; };
  const LR = foot(tx.fr, tx.pr, 1), LL = foot(tx.fl, tx.pl, -1);
  const J = { g, flat: p => { const q = S.at(p), z = g.px(0, 0); return [(q[0] - z[0]) / g.k, (q[1] - z[1]) / g.k]; }, S, B, hh, k, o, P: tx, m, hip, C, on, hp, hd, hc, neck, shR, shL, ER, EL, WR, WL, LR, LL, Cx, Hx, Nx, cF, cU, cR, hF, hU, hR, nF, nU, nR, wr, U, t: g.t, act: g.act, qk: g.qk };
  const T = (mt, ...q) => S.tube(mt, q.map(([p, r]) => [...p, r * B])), E = (mt, c, r, ax) => S.egg(mt, c, r.map(v => v * B), ax);
  J.T = T; J.E = E;
  Object.assign(J, { HR, HL, poleOf, sw, fore, armL, Hd: (m, c, r) => S.egg(m, c, r.map(v => v * hh), Nx), Td: (m, ...q) => S.tube(m, q.map(([p, r]) => [...p, r * hh])) });
  return J;
}
function human(g, o, P, M) {
  P = { ...POSE0, ...P };
  const J = rig(g, o, P), { S, B, hh, k, m, hip, C, on, hp, hd, shR, shL, ER, EL, WR, WL, LR, LL, Cx, Hx, cF, cU, cR, hF, hU, hR, wr, sw, T, E } = J, U = [0, 1, 0], tx = P;
  o.behind?.(J);
  // what grows together: trunk, neck and head, the limbs around their joints. Muscles run from where they start to where they pull
  const core = new Set([m.torso, m.belly, m.upper, m.fore, m.legs, m.thigh, m.shin, m.hips, m.hand, m.neck, m.skin].filter(Boolean)), bk = 0.5 + 0.5 * k, wa = (o.waist || 1) * (0.4 + 0.6 * k), tm = m.torso, bel = m.belly || tm;
  S.dim = 0; S.into('trunk', 0.034 * B, null, core);
  // legs
  const leg = (L, sd, dim) => {
    const nm = sd > 0 ? 'legR' : 'legL'; S.group(dim); const ax = frameOn(V3.sub(L.h, L.k), hF), q = V3.sub(L.k, L.h), mid = (t, x, z) => V3.add(V3.add(V3.add(L.h, q, t), ax[0], x * B), ax[2], z * B), th = m.thigh || m.legs, w = k * (o.legw || 1);
    if (o.leg_) { S.into(null); if (o.leg_(J, L, sd)) return; }
    const link = { to: 'trunk', at: L.h, r: 0.17 * B * bk, k: 0.06 * B }; S.into(nm, (o.bareleg ? 0.018 : 0.03) * B, link, core);
    const O = sd * 1; // thigh: wide at the hip, the outer muscle longer than the inner one, narrow over the knee
    T(th, [mid(-0.02, 0, 0), 0.07 * w], [mid(0.3, 0.008, O * 0.006), 0.072 * w], [mid(0.7, 0.004, 0), 0.051 * w], [L.k, 0.04 * w]);
    T(th, [mid(0.12, 0.03, O * 0.03), 0.036 * w], [mid(0.45, 0.034 * w, O * 0.032 * w), 0.042 * w], [mid(0.86, 0.016, O * 0.02), 0.024 * w]);
    T(th, [mid(0.3, 0.028, -O * 0.02), 0.032 * w], [mid(0.62, 0.03 * w, -O * 0.024 * w), 0.036 * w], [mid(0.9, 0.018, -O * 0.018), 0.022 * w]);
    T(th, [mid(0.05, -0.04, 0), 0.05 * w], [mid(0.45, -0.034 * w, 0), 0.043 * w], [mid(0.95, -0.02, 0), 0.024 * w]);
    const sx = frameOn(V3.sub(L.k, L.a), hF), v = V3.sub(L.a, L.k), low = (t, x, z = 0) => V3.add(V3.add(V3.add(L.k, v, t), sx[0], x * B), sx[2], z * B), sm = m.shin || m.legs;
    E(m.knee && m.knee.k === 'skin' ? m.knee : sm, V3.add(L.k, ax[0], 0.016 * B), [0.03 * w, 0.036 * w, 0.032 * w], ax);
    T(sm, [L.k, 0.038 * w], [low(0.35, -0.004), 0.041 * w], [low(0.75, 0), 0.03 * w], [L.a, 0.027 * w]); // shin, then the calf: high up, the inner head lower
    T(sm, [low(0.04, -0.022, O * 0.014), 0.026 * w], [low(0.27, -0.034 * w, O * 0.016 * w), 0.035 * w], [low(0.62, -0.012, 0), 0.02 * w]); T(sm, [low(0.06, -0.022, -O * 0.014), 0.026 * w], [low(0.33, -0.032 * w, -O * 0.018 * w), 0.034 * w], [low(0.68, -0.012, 0), 0.018 * w]);
    const fd = V3.nrm(V3.add(V3.add(V3.mul(hF, Math.cos(L.p)), U, Math.sin(L.p)), hR, sd * 0.28)); L.fd = fd; L.low = low; L.sx = sx; L.mid = mid; L.ax = ax; J.w = w;
    const fm = m.foot || sm; S.into(core.has(fm) ? nm : 'boot' + nm, 0.018 * B, null, new Set([...core, fm, m.boot].filter(Boolean)));
    if (!o.foot_?.(J, L, sd)) { const y = V3.add(L.a, U, -0.012 * B); T(fm, [V3.add(y, fd, -0.028 * B), 0.032 * w], [V3.add(y, fd, 0.03 * B), 0.035 * w], [V3.add(V3.add(y, fd, 0.095 * B), U, -0.012 * B), 0.025 * w]); if (m.boot) { T(m.boot, [low(0.42, -0.012), 0.05 * w], [low(0.72, -0.004), 0.042 * w], [low(1, 0), 0.036 * w]); S.into(null); S.group(dim); T(m.cuff || m.boot, [low(0.4, -0.012), 0.057 * w], [low(0.49, -0.01), 0.056 * w]); } }
    S.into(null); S.group(dim); if (m.knee && m.knee.k !== 'skin') E(m.knee, V3.add(L.k, ax[0], 0.012 * B), [0.04 * w, 0.045 * w, 0.042 * w], ax); S.group(dim); o.shin_?.(J, L, sd); S.into(null);
  };
  leg(LL, -1, 1);
  // the arm that is further away
  const arm = (Sh, El, W, sd, dim) => {
    const w = k * (o.armw || 1), up = m.upper || m.torso, lo = m.fore || m.skin, ax = frameOn(V3.sub(Sh, El), cF), v = V3.sub(El, Sh), mid = (t, x, z = 0) => V3.add(V3.add(V3.add(Sh, v, t), ax[0], x * B), ax[2], z * B), A = { Sh, El, W, sd, w, mid, ax }, nm = sd > 0 ? 'armR' : 'armL', O = sd;
    S.group(dim); S.into(nm, (o.barearm ? 0.015 : 0.026) * B, { to: 'trunk', at: Sh, r: 0.15 * B * (0.45 + 0.55 * k), k: 0.075 * B }, core);
    const bx = frameOn(V3.sub(El, W), cU), q = V3.sub(W, El), low = (t, x = 0, z = 0) => V3.add(V3.add(V3.add(El, q, t), bx[0], x * B), bx[2], z * B); A.low = low; A.bx = bx; A.d = V3.nrm(q);
    if (o.barearm) { // deltoid like a drop that runs into the outer arm, biceps in front, triceps behind, both ending in tendons before the elbow
      T(up, [Sh, 0.044 * w], [mid(0.55, 0), 0.035 * w], [El, 0.031 * w]);
      T(up, [V3.add(Sh, cU, 0.012 * B), 0.05 * w], [mid(0.22, 0.004, O * 0.014 * w), 0.048 * w], [mid(0.52, 0.004, O * 0.016 * w), 0.022 * w]);
      T(up, [mid(0.26, 0.018 * w), 0.024 * w], [mid(0.56, 0.026 * w), 0.034 * w], [mid(0.92, 0.012), 0.016 * w]); T(up, [mid(0.18, -0.02 * w), 0.028 * w], [mid(0.48, -0.026 * w), 0.032 * w], [mid(0.88, -0.014), 0.018 * w]);
    } else { T(up, [Sh, 0.056 * w], [mid(0.35, 0, O * 0.006), 0.053 * w], [mid(0.7, 0), 0.044 * w], [El, 0.038 * w]); }
    // forearm: thick just below the elbow, flat and thin at the wrist
    T(lo, [El, 0.033 * w], [low(0.28, 0.003), 0.042 * w], [low(0.7), 0.031 * w], [W, 0.024 * w]); if (o.barearm || lo === m.skin) { T(lo, [low(-0.12, 0.012, O * 0.012), 0.018 * w], [low(0.22, 0.018 * w, O * 0.014 * w), 0.028 * w], [low(0.66, 0.006), 0.016 * w]); T(lo, [low(0.0, -0.014, 0), 0.02 * w], [low(0.28, -0.017 * w, -O * 0.008), 0.025 * w], [low(0.7, -0.004), 0.015 * w]); }
    S.into(null); S.group(dim); o.arm_?.(J, A);
    // the hand: palm, four fingers around what it holds, thumb
    const hm = m.hand || m.skin, d = V3.nrm(q), hk = w * (o.hand || 1), pc = V3.add(W, d, 0.03 * B * hk), hold = sd > 0 ? tx.wr && o.R : o.L, hs = k_ => S.into(core.has(hm) && hm === lo ? nm : 'hand' + nm, k_ * B * hk, null, core); A.d = d; A.pc = pc; S.group(dim);
    if (hold) { const g_ = sd > 0 ? wr : V3.nrm(V3.add(V3.add(V3.mul(cF, tx.wl[0]), U, tx.wl[1]), cR, tx.wl[2])), n = V3.nrm(V3.cross(g_, d)); A.g = g_; hold(J, pc, g_, n, A); S.group(dim); hs(0.016); E(hm, pc, [0.036 * hk, 0.034 * hk, 0.03 * hk], [d, g_, n]); hs(0.007); for (let i = 0; i < 4; i++) { const b = V3.add(V3.add(pc, g_, (i - 1.5) * -0.018 * B * hk), d, 0.012 * B * hk); T(hm, [V3.add(b, n, 0.03 * B * hk * sd), 0.012 * hk], [V3.add(b, d, 0.026 * B * hk), 0.0125 * hk], [V3.add(b, n, -0.026 * B * hk * sd), 0.011 * hk]); } }
    else { hs(0.016); E(hm, pc, [0.032 * hk, 0.022 * hk, 0.032 * hk], [d, bx[0], bx[2]]); hs(0.006); const cl = o.claws ? 1.5 : 1, cu = o.curl ?? 0.6; for (let i = 0; i < 4; i++) { const b = V3.add(V3.add(pc, bx[2], (i - 1.5) * 0.019 * (o.fan ? 1.3 : 1) * B * hk), d, 0.022 * B * hk), f1 = V3.add(b, V3.nrm(V3.add(V3.add(d, bx[0], -cu * 0.4), bx[2], (i - 1.5) * (o.fan || 0.16))), 0.032 * B * hk * cl), f2 = V3.add(f1, V3.nrm(V3.add(d, bx[0], -cu * 1.6)), 0.028 * B * hk * cl); T(hm, [b, 0.0125 * hk], [f1, 0.012 * hk], [f2, 0.008 * hk]); if (o.claws) T(m.nail, [f2, 0.0105 * hk], [V3.add(f2, V3.nrm(V3.add(d, bx[0], -cu * 2.2)), 0.04 * B * hk), 0.002]); } T(hm, [V3.add(pc, bx[0], -0.01 * B), 0.013 * hk], [V3.add(V3.add(pc, d, 0.02 * B), V3.add(V3.mul(bx[2], -0.036), bx[0], -0.02), B * hk), 0.011 * hk]); }
    S.into(null); S.group(dim); o.shoulder_?.(J, A);
  };
  arm(shL, EL, WL, -1, 1);
  // trunk: pelvis, belly, rib cage; over them the muscles that reach across the joints
  S.group(0); S.into('trunk', 0.034 * B, null, core);
  E(m.hips || m.legs, hp(0, 0.02, 0), [0.076 * k * (o.waist || 1), 0.066, 0.098 * bk * (o.hipw || 1)], Hx);
  T(bel, [hp(0.0, 0.05, 0), 0.08 * wa], [on(C, 0.012 + (o.gut || 0) * 0.5, -0.1, 0), (0.08 + (o.gut || 0)) * wa], [on(C, 0, 0, 0), 0.093 * wa]);
  E(tm, on(C, 0, 0.025, 0), [0.09 * k, 0.125, 0.132 * (0.45 + 0.55 * k) * (o.sh || 1)], Cx);
  for (const q of [-1, 1]) { T(tm, [on(C, -0.02, 0.175, q * 0.03), 0.034 * bk], [on(C, -0.012, 0.135, q * sw * 0.55), 0.036 * bk], [on(C, -0.004, 0.108, q * sw * 0.95), 0.034 * bk]); T(tm, [on(C, -0.035, 0.06, q * 0.12 * k), 0.04 * k], [on(C, -0.02, -0.03, q * 0.1 * k), 0.036 * k], [hp(-0.015, 0.075, q * 0.06 * wa), 0.03 * wa]); } // neck to shoulder; back muscle from the armpit to the hip
  if (o.baretorso) {
    S.into('trunk', 0.012 * B, null, core);
    for (const q of [-1, 1]) {
      T(tm, [on(C, 0.082 * k, 0.035, q * 0.036 * k), 0.036 * k], [on(C, 0.082 * k, 0.045, q * 0.076 * k), 0.046 * k], [on(C, 0.045 * k, 0.08, q * sw * 0.8), 0.036 * k], [on(C, 0.012, 0.09, q * sw * 1.02), 0.028 * k]); // chest: from the breastbone to the upper arm
      for (let i = 0; i < 3; i++) E(tm, on(C, (0.083 - i * 0.004) * wa + (o.gut || 0), -0.04 - i * 0.048, q * 0.03 * wa), [0.024, 0.024, 0.028 * wa], Cx); T(tm, [on(C, 0.045 * k, -0.035, q * 0.095 * wa), 0.022 * k], [on(C, 0.045 * wa, -0.095, q * 0.072 * wa), 0.028 * wa], [hp(0.045 * wa, 0.05, q * 0.062 * wa), 0.026 * wa]);
    }
  }
  S.into('trunk', 0.03 * B, null, core); if (!o.noneck) T(m.neck || m.skin, [on(C, -0.012, 0.13, 0), 0.05 * k], [on(C, -0.004, 0.175, 0), 0.04 * bk], [hd(-0.06, -0.3, 0), 0.035 * bk]);
  S.into('trunk', 0.02 * B, null, new Set());
  o.torso?.(J);
  // head
  S.into(null); S.group(0); S.into('head', 0.055 * hh, { to: 'trunk', at: hd(-0.04, -0.42, 0), r: 0.36 * hh, k: 0.1 * hh }, new Set()); o.head(J); S.into(null);
  leg(LR, 1, 0);
  S.into(null); o.over?.(J);
  arm(shR, ER, WR, 1, 0);
  o.front?.(J);
  // the path of the blade through the air
  if (M && g.act >= 0) { g.used = 1; if (o.reach && g.act < 0.72) {
    const Q = [], N_ = 26; for (let i = 0; i <= N_; i++) { const t = g.act - i * 0.0045; if (t < 0.35 || t > 0.62) { if (Q.length) break; continue; } const q = rig(g, o, M.act(t)), d = q.wr, h = q.WR; Q.push([V3.add(h, d, o.reach * 0.3 * B), V3.add(h, d, o.reach * B)]); }
    if (o.trail && Q.length > 4 && V3.len(V3.sub(Q[0][1], Q.at(-1)[1])) > 0.35 * B) { S.group(0); const n = Q.length - 1, m = o.trail; for (let i = 0; i < n; i++) { const f = i / n, e = (i + 1) / n, w = a => V3.mix(Q[Math.round(a * n)][1], Q[Math.round(a * n)][0], 0.62 * (1 - a) ** 1.3 + 0.015), x = { z: -2, tex: () => (f < 0.2 ? 1 : f < 0.55 ? 0 : -1) }; S.no++; const u = [[0, 0], [0, 0], [0, 0]]; S.tri(m, Q[i][1], w(f), Q[i + 1][1], x, u); S.tri(m, w(f), w(e), Q[i + 1][1], x, u); } }
  } }
  setDown(g, S);
  return J;
}
// ---------- things that many wear and carry ----------
const swordOf = (bl, len, wd, gm, hm, o = {}) => (J, p, d, n) => {
  const { S, B } = J, w0 = S.toward(); n = V3.nrm(V3.add(V3.add(w0, d, -V3.dot(w0, d)), n, 0.25)); const a = V3.nrm(V3.cross(n, d)), L = len * B, w = wd * B, b0 = V3.add(p, d, 0.05 * B), tip = V3.add(b0, d, L), cut = o.cut ?? 0.86; // blade: two bevels and a ridge
  S.group(0); S.no++; const e = (t, s, q) => V3.add(V3.add(V3.add(b0, d, L * t), a, w * s), n, w * q);
  for (const z of [1, -1]) for (const q of [1, -1]) { const w1 = o.wide || 1; S.tri(bl, e(0, 0, 0.35 * z), e(0, q, 0), e(cut, q * w1, 0)); S.tri(bl, e(0, 0, 0.35 * z), e(cut, 0, 0.35 * z), e(cut, q * w1, 0)); S.tri(bl, e(cut, 0, 0.35 * z), e(cut, q * w1, 0), tip); }
  if (o.pattern) o.pattern(J, e);
  S.group(0); S.tube(gm, [[...V3.add(b0, a, -w * 2.6 - 0.02 * B), 0.011 * B], [...b0, 0.017 * B], [...V3.add(b0, a, w * 2.6 + 0.02 * B), 0.011 * B]]); S.tube(hm, [[...b0, 0.013 * B], [...V3.add(p, d, -(o.grip || 0.075) * B), 0.013 * B]]); S.egg(gm, V3.add(p, d, -(o.grip || 0.075) * B), [0.02 * B, 0.02 * B, 0.02 * B]);
};
// a cape that hangs from the shoulders and flies in the wind
function capeOf(J, m, o = {}) {
  const { S, B, on, C, t, P } = J, rows = [], n = 9, w = 11, L = (o.len || 0.75) * B, W = P.wind, wv = a => Math.sin((t + a) * TAU);
  for (let i = 0; i <= n; i++) { const v = i / n, r = []; for (let j = 0; j <= w; j++) { const u = j / w, z = (u - 0.5) * 2, sp = (o.w || 0.15) + v ** 0.8 * (o.spread || 0.12), top = on(C, -0.075 - 0.03 * (1 - z * z), 0.125 - 0.02 * z * z, z * (o.w || 0.15)), fold = Math.sin(u * 17 + 1) * 0.02 * v; const b = 0.03 + W * v * (0.75 + 0.25 * v), wd = o.dir || [-0.8, 0.5], lift = W * v * v * 0.2; const f = wv(v * -0.7 + u * 0.25) * 0.035 * v * (0.4 + W * 2); r.push([top[0] + (b * wd[0] + fold + f) * L, top[1] - (v * (1 - 0.1 * W) - lift + f * 0.3) * L, top[2] + (z * (sp - (o.w || 0.15)) + fold + b * wd[1]) * L + z * 0.03 * v * B]); } rows.push(r); }
  S.group(o.dim ?? 0); S.cloth(m, rows, { z: -0.4, tex: (u, v, x, y) => { const tooth = o.torn ?? 0.16, k = Math.floor(u * 9 + 0.5), e = 1 - tooth * (0.35 + 0.65 * noise1(k + 3)) - Math.abs(u * 9 + 0.5 - k - 0.5) * tooth * 0.9; if (v > e) return null; return v > 0.12 && Math.sin(u * 23 + v * 2.2) > 0.72 ? -1 : 0; } });
}
// strips of cloth or leather around the hips
// cloth lies on the legs: a point of the cloth in direction (c, s) from the hips never ends up inside or behind a leg
function overLegs(J, p, c, s) {
  const { B, LR, LL, hip } = J, w = J.w || 1; let far = 0;
  for (const l of [LR, LL]) {
    const [a, b, u] = p[1] > l.k[1] ? [l.h, l.k, 0.108] : [l.k, l.a, 0.078], d = a[1] - b[1]; if (Math.abs(d) < 1e-6 || p[1] < b[1] - 0.03 * B) continue;
    const q = Math.max(0, Math.min(1, (a[1] - p[1]) / d)), x = a[0] + (b[0] - a[0]) * q - hip[0], z = a[2] + (b[2] - a[2]) * q - hip[2], r = ((u - (p[1] > l.k[1] ? 0.03 * q : 0)) * B * w + 0.006 * B) / Math.max(0.6, d / Math.hypot(a[0] - b[0], d, a[2] - b[2])), m = x * c + z * s, e = r * r - (x * x + z * z - m * m);
    if (e > 0) far = Math.max(far, m + Math.sqrt(e));
  }
  const now = (p[0] - hip[0]) * c + (p[2] - hip[2]) * s;
  return far > now ? [p[0] + c * (far - now), p[1], p[2] + s * (far - now)] : p;
}
function skirtOf(J, m, o = {}) {
  const { S, B, hp, LR, LL, t } = J, L = (o.len || 0.2) * B, n = o.n || 9, a0 = o.a0 ?? -2.6, a1 = o.a1 ?? 2.6, kn = [LR, LL].map(l => V3.sub(l.k, l.h));
  const rows = []; for (let i = 0; i <= 5; i++) { const v = i / 5, r = []; for (let j = 0; j <= n * 2; j++) { const a = a0 + (a1 - a0) * j / n / 2, c = Math.cos(a), s = Math.sin(a), rx = (o.rx || 0.088) * (1 + v * (o.flare ?? 0.35)), rz = (o.rz || 0.112) * (1 + v * (o.flare ?? 0.35)), top = hp(rx * c, (o.y || 0.02), rz * s); const q = kn[s > 0 ? 0 : 1], f = Math.max(0, q[0] * c) * 0.75 * v * Math.abs(s) ** 0.5 + Math.sin((t + j * 0.065 - v * 0.3) * TAU) * 0.012 * B * v; const q_ = [top[0] + f - J.P.wind * v * v * 0.16 * B, top[1] - L * v, top[2] + s * Math.sin(a * 5) * 0.008 * B * v]; r.push(o.wrap ? overLegs(J, q_, c, s) : q_); } rows.push(r); }
  S.group(o.dim || 0); S.cloth(m, rows, { tex: (u, v) => { const q = u * n * (o.strips || 1), k = Math.floor(q), e = 1 - (o.torn ?? 0.2) * (0.3 + 0.7 * noise1(k + 9)); if (v > e - Math.abs(q - k - 0.5) * (o.torn ?? 0.2)) return null; return v > 0.1 && (o.strips ? q - k < 0.16 : Math.sin(q * 5.2) > 0.6) ? -1 : 0; } });
}
const ringOf = (J, m, y, rx, rz, r, c = J.hp) => { const q = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; q.push([...c(Math.cos(a) * rx, y, Math.sin(a) * rz), r * J.B]); } J.S.tube(m, q, { sub: 1 }); };

// wings of skin. sd: 1 the near one; o.open 0..1, torn
function batOf(J, m, bone, sd, o = {}) {
  const { S, B, on, C, t } = J, sp = (o.span || 0.9) * B, op = (o.open ?? 0.75) + wave(t, 0.1) * (o.flap ?? 0.07), n = o.n || 5, q = (a, b, c) => V3.add(on(C, -0.09, 0.11, sd * 0.06), [a * sp, b * sp, sd * c * sp]);
  const el = q(-0.18, 0.1 + 0.22 * op, 0.24 + 0.08 * op), wr = q(-0.24, 0.3 + 0.52 * op, 0.36 + 0.2 * op), F = [];
  for (let i = 0; i < n; i++) { const f = i / (n - 1), a = 1.25 * op - f * 2.15 + 0.1, L = 0.86 - 0.22 * f, w = Math.sin((t + 0.15 + f * 0.1) * TAU) * 0.03; F.push([wr, V3.add(wr, [(-0.12 - 0.05 * f) * sp, Math.sin(a) * L * 0.55 * sp, sd * Math.cos(a) * L * 0.55 * sp]), V3.add(wr, [(-0.2 + w) * sp, Math.sin(a - 0.22) * L * sp, sd * Math.cos(a - 0.22) * L * sp])]); }
  const hip = q(-0.12, -0.42, 0.06), on2 = (g, v) => { const [a, b, c] = g, u = 1 - v; return [0, 1, 2].map(i => u * u * a[i] + 2 * u * v * (2 * b[i] - (a[i] + c[i]) / 2) + v * v * c[i]); };
  S.group(o.dim ?? (sd < 0 ? 1 : 0));
  const L = [...F, [el, V3.mix(el, hip, 0.5), hip]];
  for (let i = 0; i + 1 < L.length; i++) { const rows = []; for (let a = 0; a <= 7; a++) { const v = a / 7, r = []; for (let b = 0; b <= 5; b++) { const u = b / 5, p = V3.mix(on2(L[i], v), on2(L[i + 1], v), u); p[0] += Math.sin(u * Math.PI) * 0.07 * v * sp; r.push(p); } rows.push(r); }
    S.cloth(m, rows, { tex: (u, v) => { const e = 1 - 0.24 * Math.sin(u * Math.PI) - (o.torn || 0) * 0.3 * noise1(Math.floor(u * 6) + i * 7); if (v > e) return null; if (o.torn && v > 0.35 && Math.sin(u * 9 + i * 3) * Math.sin(v * 13 + i) > 0.93 - o.torn * 0.35) return null; return Math.sin(u * 11 + v * 3) > 0.75 ? -1 : 0; } }); }
  S.group(o.dim ?? (sd < 0 ? 1 : 0)); for (const f of F) S.tube(bone, [[...f[0], 0.02 * B], [...f[1], 0.015 * B], [...f[2], 0.004 * B]]);
  S.tube(bone, [[...q(0, 0, 0), 0.04 * B], [...el, 0.03 * B], [...wr, 0.021 * B]]); S.tube(m.nail || bone, [[...wr, 0.022 * B], [...V3.add(wr, [0.04 * sp, 0.12 * sp, 0]), 0.003 * B]]);
}
