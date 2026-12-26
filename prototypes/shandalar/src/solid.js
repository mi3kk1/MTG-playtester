// The sculptor. Figures are built from solid muscles, bones, plates and cloth in space, turned a little to the right,
// lit from the upper left and then set down pixel by pixel in few tones, with a dark line where one part ends before another.
const V3 = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  // turns v by the angle t around the axis k
  rot: (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c), x = V3.cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; }
};
const LIGHT = V3.nrm([-0.5, 0.72, 0.62]);
const ramps = new Map();
// a material: six tones, 0 the line around it, 5 the glint. k: metal, skin, cloth, glow
function stuff(c, k = 'cloth') {
  const id = c + k; let m = ramps.get(id); if (m) return m;
  const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); let [h, s, l] = hsl(...v);
  const gr = k === 'metal' && s < 0.3 ? 0.35 : 1, warm = (h > 335 || h < 55) && s > 0.15, cool = (a, w) => turn(h, warm ? 350 : 245, warm ? w * 0.45 : w), hot = w => turn(h, 52, w);
  const T = k === 'glow' ? [[l * 0.5, h, s], [l * 0.75, h, s], [l * 0.9, h, s], [l, h, s], [Math.min(0.85, l + 0.15), hot(10), s], [0.95, hot(20), s]]
    : [[Math.min(0.1, l * 0.2) + 0.02, cool(0, 40), Math.min(0.6, s * 0.7 + gr * 0.18)], [l * 0.36 + 0.02, cool(0, 30), Math.min(0.75, s * 0.95 + gr * 0.1)], [l * 0.6 + 0.01, cool(0, 18), Math.min(0.8, s + 0.04)], [l * 0.86, cool(0, 6), s], [Math.min(0.94, l * 1.08 + 0.05), hot(5), s * 0.96], [Math.min(0.98, l * 1.2 + (k === 'metal' ? 0.24 : 0.13)), hot(14), s * 0.85]];
  if (k === 'skin') { T[1][0] = l * 0.46; T[2][0] = l * 0.7; T[3][0] = l * 0.9; }
  // a pale colour does not get gaudy in the shade
  if (k !== 'glow' && l > 0.45) { const C = s * (1 - Math.abs(2 * l - 1)); for (const t of T) if (t[0] < l) { const v = Math.min(1, C / Math.max(0.08, 1 - Math.abs(2 * t[0] - 1))); t[2] = Math.min(t[2], t[2] * 0.4 + (v * 1.15) * 0.6); } }
  m = { T: T.map(([a, b, d]) => rgbN(b, Math.max(0, Math.min(1, d)), a)), L: l, h, s, k }; ramps.set(id, m); return m;
}
const airy = c => { const m = { ...stuff(c, 'glow'), air: 1 }; return m; };
class Solid {
  // W, H: pixels; ox, oy: the ground point; K: pixels per unit; yaw: 0 looks at us, 1.57 to the right
  constructor(W, H, ox, oy, K, yaw = 0.75, pitch = 0.16, flip = 1) {
    Object.assign(this, { W, H, ox, oy, K, flip }); const n = W * H, s = Math.sin(yaw), c = Math.cos(yaw), p = Math.sin(pitch), q = Math.cos(pitch);
    // body space: forward, up, to the figure's own right
    this.F = [s * flip, -c * p, c * q]; this.U = [0, q, p]; this.R = [-c * flip, -s * p, s * q];
    this.Z = new Float32Array(n).fill(-1e9); this.N = new Float32Array(n * 3); this.M = new Array(n).fill(null); this.G = new Int16Array(n); this.P = new Int16Array(n); this.D = new Int8Array(n); this.no = 0; this.g = 0; this.dim = 0; this.after = []; this.sets = new Map(); this.set = null; this.A = new Uint8Array(n); this.Q = new Float32Array(n);
  }
  dir(v) { const { F, U, R } = this; return [F[0] * v[0] + U[0] * v[1] + R[0] * v[2], F[1] * v[0] + U[1] * v[1] + R[1] * v[2], F[2] * v[0] + U[2] * v[1] + R[2] * v[2]]; }
  // to pixels; up is up
  at(p) { const d = this.dir(p), K = this.K; return [this.ox + d[0] * K, this.oy - d[1] * K, d[2] * K]; }
  // a new group: between its parts there are only soft grooves, around it a dark line
  group(dim) { this.g++; if (dim != null) this.dim = dim; return this; }
  put(i, z, nx, ny, nz, m, d = 0) { this.Z[i] = z; const j = i * 3; this.N[j] = nx; this.N[j + 1] = ny; this.N[j + 2] = nz; this.M[i] = m; this.G[i] = this.g; this.P[i] = this.no; this.D[i] = d - this.dim; this.A[i] = 0; this.Q[i] = 0; }
  // flesh: what is added while a set is open does not lie on top of each other but grows together into one skin (meld).
  // k: how softly, link: { to, at, r } joins the set to another one around a joint
  into(name, k = 0, link, core) { if (!name) { this.set = null; return this; } let s = this.sets.get(name); if (!s) this.sets.set(name, s = { name, L: [], link, dim: this.dim, g: ++this.g }); this.set = s; s.k = k * this.K; s.core = core || s.core || new Set(); return this; }
  fleshy(m, o) { return this.set && !o.tex && !o.hard && (m.k === 'skin' || this.set.core.has(m)); }
  // egg shaped: centre, radii along three axes
  egg(m, c, r, ax, o = {}) {
    if (this.fleshy(m, o)) { const C = this.at(c), K = this.K, A = (ax || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]).map(a => { const d = this.dir(a); return [d[0], -d[1], d[2]]; }), w = this.set.k * 0.24, q = r.map(v => Math.max(0.45, v * K - w)), e = i => Math.hypot(A[0][i] * q[0], A[1][i] * q[1], A[2][i] * q[2]); this.set.L.push({ m, k: this.set.k, e: 1, c: C, A, q, x: e(0), y: e(1), z: e(2) }); return; }
    this.no++; const K = this.K, C = this.at(c), A = (ax || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]).map(a => { const d = this.dir(a); return [d[0], -d[1], d[2]]; }), q = r.map(v => 1 / Math.max(0.3, v * K) ** 2);
    const e = (i, j) => A[0][i] * A[0][j] * q[0] + A[1][i] * A[1][j] * q[1] + A[2][i] * A[2][j] * q[2], a = e(0, 0), b = e(0, 1), d = e(1, 1), f = e(0, 2), g = e(1, 2), h = e(2, 2), W = this.W, H = this.H;
    const X = Math.sqrt(A.reduce((s, v, i) => s + v[0] * v[0] / q[i], 0)), Y = Math.sqrt(A.reduce((s, v, i) => s + v[1] * v[1] / q[i], 0));
    for (let y = Math.max(0, Math.floor(C[1] - Y)); y <= Math.min(H - 1, C[1] + Y); y++) for (let x = Math.max(0, Math.floor(C[0] - X)); x <= Math.min(W - 1, C[0] + X); x++) {
      const u = x + 0.5 - C[0], v = y + 0.5 - C[1], B = f * u + g * v, E = a * u * u + 2 * b * u * v + d * v * v - 1, D = B * B - h * E; if (D < 0) continue;
      const w = (-B + Math.sqrt(D)) / h, z = C[2] + w, i = y * W + x; if (z <= this.Z[i]) continue;
      let nx = a * u + b * v + f * w, ny = b * u + d * v + g * w, nz = f * u + g * v + h * w; const l = Math.hypot(nx, ny, nz) || 1;
      let t = 0; if (o.tex) { t = o.tex(u / X, v / Y, x, y); if (t == null) continue; }
      this.put(i, z, nx / l, -ny / l, nz / l, m, t);
    }
  }
  // a tube with changing thickness through points [f, u, r, radius]
  tube(m, Q, o = {}) {
    const flesh = this.fleshy(m, o); if (!flesh) this.no++; const W = this.W, H = this.H, K = this.K, S = [], n = Q.length - 1, sub = o.sub || (n > 1 ? 4 : 1);
    for (let i = 0; i < n; i++) { const a = Q[i ? i - 1 : 0], b = Q[i], c = Q[i + 1], d = Q[Math.min(n, i + 2)]; for (let j = 0; j < sub; j++) { const u = j / sub, v = u * u, w = v * u; S.push([0, 1, 2, 3].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * w))); } }
    S.push(Q[n]); const L = S.map(s => [...this.at(s), Math.max(0.05, s[3] * K)]);
    if (flesh) { const w = this.set.k * 0.24; for (const a of L) a[3] = Math.max(Math.min(a[3], 0.45), a[3] - w); for (let s = 0; s < L.length - 1; s++) { const a = L[s], b = L[s + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; this.set.L.push({ m, k: this.set.k, e: 0, c: a, d, n: 1 / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1), r: a[3], s: b[3] - a[3], n2: 1 / (d[0] * d[0] + d[1] * d[1] || 1), rm: Math.max(a[3], b[3]) }); } return; }
    for (let s = 0; s < L.length - 1; s++) {
      const [ax, ay, az, ar] = L[s], [bx, by, bz, br] = L[s + 1], dx = bx - ax, dy = by - ay, dz = bz - az, dr = br - ar, A = dr * dr - dx * dx - dy * dy;
      for (let y = Math.max(0, Math.floor(Math.min(ay - ar, by - br))); y <= Math.min(H - 1, Math.max(ay + ar, by + br)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax - ar, bx - br))); x <= Math.min(W - 1, Math.max(ax + ar, bx + br)); x++) {
        const u = x + 0.5 - ax, v = y + 0.5 - ay, h = t => { const r = ar + dr * t, p = u - dx * t, q = v - dy * t, e = r * r - p * p - q * q; return e < 0 ? -1e9 : az + dz * t + Math.sqrt(e); };
        const B = ar * dr + u * dx + v * dy, C = ar * ar - u * u - v * v; let lo = 0, hi = 1;
        if (Math.abs(A) < 1e-6) { if (C < 0 && C + 2 * B < 0) continue; } else { const D = B * B - A * C; if (D < 0) { if (A < 0) continue; } else { const q = Math.sqrt(D), t1 = (-B + q) / A, t2 = (-B - q) / A; if (A < 0) { lo = Math.max(0, Math.min(t1, t2)); hi = Math.min(1, Math.max(t1, t2)); if (lo > hi) continue; } } }
        for (let k = 0; k < 9; k++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (h(p) < h(q)) lo = p; else hi = q; }
        const t = (lo + hi) / 2, z = h(t), i = y * W + x; if (z <= this.Z[i] || z < -1e8) continue;
        const r = ar + dr * t || 1; let e = 0; if (o.tex) { e = o.tex((s + t) / (L.length - 1), ((u - dx * t) * -dy + (v - dy * t) * dx) / (r * (Math.hypot(dx, dy) || 1)), x, y); if (e == null) continue; }
        this.put(i, z, (u - dx * t) / r, -(v - dy * t) / r, (z - az - dz * t) / r, m, e);
      }
    }
  }
  // a flat piece between three points; N: normals at the corners, uv for the pattern
  tri(m, a, b, c, o = {}, uv, N) {
    const p = this.at(a), q = this.at(b), r = this.at(c), W = this.W, D = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (Math.abs(D) < 1e-4) return;
    let n = V3.nrm(V3.cross([q[0] - p[0], p[1] - q[1], q[2] - p[2]], [r[0] - p[0], p[1] - r[1], r[2] - p[2]])); if (n[2] < 0) n = V3.mul(n, -1);
    for (let y = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]))); y <= Math.min(this.H - 1, Math.max(p[1], q[1], r[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0]))); x <= Math.min(W - 1, Math.max(p[0], q[0], r[0])); x++) {
      const u = x + 0.5 - p[0], v = y + 0.5 - p[1], s = (u * (r[1] - p[1]) - (r[0] - p[0]) * v) / D, t = ((q[0] - p[0]) * v - u * (q[1] - p[1])) / D, e = 0.001; if (s < -e || t < -e || s + t > 1 + e) continue;
      const z = p[2] + (q[2] - p[2]) * s + (r[2] - p[2]) * t + (o.z || 0), i = y * W + x; if (z <= this.Z[i]) continue;
      let d = 0; if (o.tex && uv) { const w = 1 - s - t; d = o.tex(uv[0][0] * w + uv[1][0] * s + uv[2][0] * t, uv[0][1] * w + uv[1][1] * s + uv[2][1] * t, x, y); if (d == null) continue; }
      let k = n; if (N) { const w = 1 - s - t; k = V3.nrm([0, 1, 2].map(j => N[0][j] * w + N[1][j] * s + N[2][j] * t)); }
      this.put(i, z, k[0], k[1], k[2], m, d);
    }
  }
  poly(m, L, o) { this.no++; for (let i = 1; i + 1 < L.length; i++) this.tri(m, L[0], L[i], L[i + 1], o); }
  // cloth: rows of points, smooth light, tex(u, v) gives folds and holes
  cloth(m, rows, o = {}) {
    this.no++; const n = rows.length, w = rows[0].length, sc = p => { const q = this.at(p); return [q[0], -q[1], q[2]]; }, S = rows.map(r => r.map(sc));
    const N = rows.map((r, i) => r.map((_, j) => { const a = V3.sub(S[Math.min(n - 1, i + 1)][j], S[Math.max(0, i - 1)][j]), b = V3.sub(S[i][Math.min(w - 1, j + 1)], S[i][Math.max(0, j - 1)]); let k = V3.nrm(V3.cross(a, b)); return k[2] < 0 ? V3.mul(k, -1) : k; }));
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < w; j++) { const U = (a, b) => [b / (w - 1), a / (n - 1)]; this.tri(m, rows[i][j], rows[i][j + 1], rows[i + 1][j], o, [U(i, j), U(i, j + 1), U(i + 1, j)], [N[i][j], N[i][j + 1], N[i + 1][j]]); this.tri(m, rows[i + 1][j + 1], rows[i][j + 1], rows[i + 1][j], o, [U(i + 1, j + 1), U(i, j + 1), U(i + 1, j)], [N[i + 1][j + 1], N[i][j + 1], N[i + 1][j]]); }
  }
  // a block with eight corners: centre, half sizes, axes
  block(m, c, r, ax, o) { const q = (a, b, d) => V3.add(V3.add(V3.add(c, ax[0], a * r[0]), ax[1], b * r[1]), ax[2], d * r[2]); for (const s of [-1, 1]) { this.poly(m, [q(s, -1, -1), q(s, 1, -1), q(s, 1, 1), q(s, -1, 1)], o); this.poly(m, [q(-1, s, -1), q(1, s, -1), q(1, s, 1), q(-1, s, 1)], o); this.poly(m, [q(-1, -1, s), q(1, -1, s), q(1, 1, s), q(-1, 1, s)], o); } }
  // one skin over everything that was collected
  meld() {
    this.set = null; const all = [...this.sets.values()].filter(s => s.L.length), root = s => { while (s.link && this.sets.get(s.link.to)?.L.length) s = this.sets.get(s.link.to); return s; }, C = new Map(); for (const s of all) { const r = root(s); C.has(r) || C.set(r, []); C.get(r).push(s); }
    let id = 0; for (const [r, L] of C) { L.sort((a, b) => (a === r ? -1 : b === r ? 1 : 0)); this.skin(L, ++id); }
  }
  skin(sets, id) {
    const { W, H } = this, P = []; sets.forEach((s, i) => { s.i = i; if (i) { const a = this.at(s.link.at); s.J = a; s.R = s.link.r * this.K; s.kj = s.link.k * this.K; } for (const p of s.L) { p.s_ = i; const e = p.k + 1; p.b = p.e ? [p.c[0] - p.x - e, p.c[0] + p.x + e, p.c[1] - p.y - e, p.c[1] + p.y + e, p.c[2] + p.z] : [Math.min(p.c[0], p.c[0] + p.d[0]) - p.rm - e, Math.max(p.c[0], p.c[0] + p.d[0]) + p.rm + e, Math.min(p.c[1], p.c[1] + p.d[1]) - p.rm - e, Math.max(p.c[1], p.c[1] + p.d[1]) + p.rm + e, Math.max(p.c[2], p.c[2] + p.d[2]) + p.rm]; P.push(p); } });
    const n = sets.length, D = new Float64Array(n), LN = P.length, Y0 = Math.max(0, Math.floor(Math.min(...P.map(p => p.b[2])))), Y1 = Math.min(H - 1, Math.ceil(Math.max(...P.map(p => p.b[3])))); for (const p of P) { if (p.e) { const A = p.A, q = p.q.map(v => 1 / (v + p.k * 0.55) ** 2), e = (i, j) => A[0][i] * A[0][j] * q[0] + A[1][i] * A[1][j] * q[1] + A[2][i] * A[2][j] * q[2]; p.I = [e(0, 0), e(0, 1), e(1, 1), e(0, 2), e(1, 2), e(2, 2)]; p.lo = p.c[2] - p.z; } else { p.A2 = Math.max(1e-4, p.d[0] * p.d[0] + p.d[1] * p.d[1]); p.lo = Math.min(p.c[2], p.c[2] + p.d[2]) - p.rm; } }
    const near = new Int32Array(LN); let nn = 0, bm = null, bs = 0, bias = 0;
    // all numbers of all parts in one row: 20 for each part
    const B_ = new Float64Array(LN * 20); P.forEach((p, i) => { const o = p.o = i * 20, c = p.c; B_[o] = c[0]; B_[o + 1] = c[1]; B_[o + 2] = c[2]; if (p.e) { B_[o + 3] = 1; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) B_[o + 4 + a * 3 + b] = p.A[a][b] / p.q[a]; B_[o + 13 + a] = 1 / (p.q[a] * p.q[a]); } B_[o + 16] = -Math.min(...p.q); } else { B_[o + 4] = p.d[0]; B_[o + 5] = p.d[1]; B_[o + 6] = p.d[2]; B_[o + 7] = p.n; B_[o + 8] = p.r; B_[o + 9] = p.s; } B_[o + 17] = p.k; B_[o + 18] = p.s_; });
    const one = (o, x, y, z) => { const a = x - B_[o], b = y - B_[o + 1], d = z - B_[o + 2];
      if (B_[o + 3] === 1) { const u = B_[o + 4] * a + B_[o + 5] * b + B_[o + 6] * d, v = B_[o + 7] * a + B_[o + 8] * b + B_[o + 9] * d, w = B_[o + 10] * a + B_[o + 11] * b + B_[o + 12] * d, k = Math.sqrt(u * u + v * v + w * w), l = Math.sqrt(u * u * B_[o + 13] + v * v * B_[o + 14] + w * w * B_[o + 15]); return l < 1e-6 ? B_[o + 16] : k * (k - 1) / l; }
      const e0 = B_[o + 4], e1 = B_[o + 5], e2 = B_[o + 6]; let t = (a * e0 + b * e1 + d * e2) * B_[o + 7]; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = a - e0 * t, v = b - e1 * t, w = d - e2 * t; return Math.sqrt(u * u + v * v + w * w) - B_[o + 8] - B_[o + 9] * t; };
    const f = (x, y, z, full) => {
      for (let i = 0; i < n; i++) D[i] = 1e6; let lo = 1e9;
      for (let i = 0; i < nn; i++) { const p = near[i], d = one(p, x, y, z), s = B_[p + 18], c = D[s], pk = B_[p + 17]; if (full && d < lo) { lo = d; bm = P[p / 20].m; bs = s; } const h = pk - Math.abs(c - d); D[s] = (d < c ? d : c) - (h > 0 ? h * h / (4 * pk) : 0); }
      let d = D[0]; bias = 0; for (let i = 1; i < n; i++) { const c = D[i]; if (c > 1e5) continue; const s = sets[i], J = s.J, q = Math.hypot(x - J[0], y - J[1], z - J[2]) / s.R, k = q < 1 ? s.kj * (1 - q * q) : 0, h = k - Math.abs(c - d); if (full && s.dim && bs === i) bias = -0.34 * s.dim * Math.max(0, Math.min(1, (q - 0.35) * 1.3)); d = (d < c ? d : c) - (h > 0 ? h * h / (4 * k) : 0); } return d; };
    this.no++; const no = this.no, rows = [];
    for (let y = Y0; y <= Y1; y++) {
      const py = y + 0.5, R = P.filter(p => p.b[2] <= py && p.b[3] >= py); if (!R.length) continue; let x0 = W, x1 = 0; for (const p of R) { if (p.b[0] < x0) x0 = p.b[0]; if (p.b[1] > x1) x1 = p.b[1]; }
      let T = R, xt = -1; for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, x1); x++) {
        const px = x + 0.5; if (x > xt) { xt = x + 7; T = R.filter(p => p.b[0] <= xt + 0.5 && p.b[1] >= px); } nn = 0; let z = -1e9, zl = 1e9, touch = 0;
        // where to start: on the surface of the single parts, made a little thicker
        for (const p of T) { if (p.b[0] > px || p.b[1] < px) continue; const l = p.lo; let top = -1e9;
          if (p.e) { const u = px - p.c[0], v = py - p.c[1], Q = p.I, B = Q[3] * u + Q[4] * v, E = Q[0] * u * u + 2 * Q[1] * u * v + Q[2] * v * v - 1, D = B * B - Q[5] * E; if (D > 0) top = p.c[2] + (Math.sqrt(D) - B) / Q[5]; }
          else { const a = px - p.c[0], b = py - p.c[1], t = (a * p.d[0] + b * p.d[1]) * p.n2, A = p.A2, e = p.rm + p.k * 0.55, w = Math.max(0, a * a + b * b - t * t * A), h = e * e - w; if (h <= 0) continue; const g = Math.sqrt(h / A); let s = p.d[2] * g / Math.sqrt(A + p.d[2] * p.d[2]); let lo = Math.max(-g, -t), hi = Math.min(g, 1 - t); if (lo > hi) continue; s = s < lo ? lo : s > hi ? hi : s; top = p.c[2] + p.d[2] * (t + s) + Math.sqrt(Math.max(0, h - A * s * s)); }
          near[nn++] = p.o; if (top > z) z = top; if (l < zl) zl = l; }
        if (!nn || z < -1e8) continue; const i = y * W + x; z += 0.6; let d = 1, k = 0; for (; k < 26 && z > zl - 1; k++) { d = f(px, py, z); if (d < 0.06) break; z -= d < 0.4 ? Math.max(d, 0.12) : d; } if (d >= 0.12 || z <= this.Z[i]) continue;
        { let c = 0; const H1 = 0.075 * this.K; for (let i = 0; i < nn; i++) { const p = near[i]; if (one(p, px, py, z) < H1 + Math.max(1.2, B_[p + 17] * 1.6)) near[c++] = p; } nn = c; } // only what is close shapes the surface here
        f(px, py, z, 1); const m = bm, s = sets[bs], bias0 = bias, h = 0.3, q1 = f(px + h, py - h, z - h), q2 = f(px - h, py - h, z + h), q3 = f(px - h, py + h, z - h), q4 = f(px + h, py + h, z + h), a = q1 - q2 - q3 + q4, b = q3 + q4 - q1 - q2, c = q2 + q4 - q1 - q3, l = Math.hypot(a, b, c) || 1, dim = this.dim, H1 = 0.075 * this.K, ao = Math.min(1, Math.max(0, f(px + a / l * H1, py + b / l * H1, z + c / l * H1) / H1)); // the hollow between two muscles gets less light
        const w = bias0 - (s.name === 'head' ? 0.35 : 1.15) * Math.max(0, 0.9 - ao); 
        this.dim = n > 1 ? 0 : s.dim; const g = this.g; this.g = s.g; this.no = no; this.put(i, z, a / l, -b / l, c / l, m, 0); this.g = g; this.dim = dim; this.A[i] = id; this.Q[i] = w; }
    }
  }
  // paint on the surface: pixels at a point, only where that point can be seen. L: rows of characters, C: what they mean
  paint(p, L, C, o = {}) { this.after.push([p, L, C, o]); }
  // light, shadow, lines. Gives tones and materials
  finish() {
    const { W, H, Z, N, M, G, P, D } = this, T = new Int8Array(W * H).fill(-1), lx = LIGHT[0] * this.flip, k = Math.max(1, this.K * 0.5), len = Math.hypot(lx, LIGHT[1]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, m = M[i]; if (!m) continue; if (m.air) { T[i] = Math.max(2, 4 + D[i]); continue; } const j = i * 3, nx = N[j], ny = N[j + 1], nz = N[j + 2]; let l = nx * lx + ny * LIGHT[1] + nz * LIGHT[2] + this.Q[i], t;
      if (m.k === 'glow') { T[i] = Math.max(2, Math.min(5, 3 + D[i] + (l > 0.6 ? 1 : 0))); continue; }
      if (m.k === 'metal') { t = l > 0.9 ? 5 : l > 0.7 ? 4 : l > 0.42 ? 3 : l > 0.05 ? 2 : 1; if (nz < 0.45 && l < 0.1 && nx * lx < 0) t = 2; } else t = l > 0.955 && m.k === 'skin' ? 5 : l > 0.68 ? 4 : l > 0.32 ? 3 : l > -0.08 ? 2 : 1;
      // does something stand between here and the light?
      for (let s = 1; s < 9 * k && t > 1; s += 1) { const X = Math.round(x + (lx / len) * s), Y = Math.round(y - (LIGHT[1] / len) * s); if (X < 0 || Y < 0 || X >= W || Y >= H) break; const q = Y * W + X; if (M[q] && Z[q] > Z[i] + (s * LIGHT[2]) / len + 1.2 * k && G[q] !== G[i]) { t--; break; } }
      t += D[i]; T[i] = Math.max(1, Math.min(5, t));
    }
    // lines: what lies behind gets a dark edge
    const E = T.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!M[i] || M[i].air) continue;
      for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!M[q] || M[q].air) continue; const d = Z[q] - Z[i]; if (this.A[i] && this.A[q] === this.A[i]) { if (d > 2.4 * k) E[i] = d > 4.5 * k ? 0 : 1; continue; } if (P[q] === P[i] || d <= 0) continue; if (G[q] !== G[i]) { if (d > 0.5) E[i] = M[i].k === 'glow' ? 1 : 0; else E[i] = Math.min(E[i], 1); } else if (d > 0.35) E[i] = Math.max(1, Math.min(E[i], d > 2.2 * k ? 1 : T[i] - 1)); }
    }
    // no lonely pixels
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!M[i] || E[i] < 1) continue; const c = [i - 1, i + 1, i - W, i + W].map(q => (M[q] === M[i] ? E[q] : -1)); if (c.includes(E[i])) continue; const v = c.filter(t => t > 0); if (v.length > 2) E[i] = v.sort((a, b) => a - b)[v.length >> 1]; }
    this.T = E;
    for (const [p, L, C, o] of this.after) {
      if (typeof p === 'function') { p(this, E); continue; }
      const q = this.at(p), X0 = Math.round(q[0] - L[0].length / 2 + (o.dx || 0)), Y0 = Math.round(q[1] - L.length / 2 + (o.dy || 0)), ci = Math.floor(q[1]) * W + Math.floor(q[0]); if (!o.top && Z[ci] > q[2] + (o.tol ?? 2.5) * k) continue;
      L.forEach((r, b) => [...r].forEach((ch, a) => { const c = C[ch]; if (!c) return; const X = X0 + (this.flip < 0 ? r.length - 1 - a : a), Y = Y0 + b; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = Y * W + X; if ((!M[i] && !o.top) || (o.only && M[i] !== o.only && M[i]?.k !== 'skin') || o.keep?.includes(M[i])) return; if (o.z != null && M[i] && !o.own?.includes(M[i]) && Z[i] > q[2] + o.z * k) return; if (Array.isArray(c)) { M[i] = c[0]; E[i] = c[1]; } else E[i] = c === '-' ? Math.max(1, E[i] - 1) : c === '+' ? Math.min(5, E[i] + 1) : +c; }));
    }
    return this;
  }
}
// sets the finished figure onto the sprite
function setDown(g, S) { S.meld(); S.finish(); const { W, H, M, T } = S; for (let i = 0; i < W * H; i++) if (M[i]) { g.M[i] = M[i]; g.V[i] = T[i]; g.id[i] = 1; } g.gait = 1; }
Solid.prototype.toward = function () { return [this.F[2], this.U[2], this.R[2]]; }; // the direction that looks at us
