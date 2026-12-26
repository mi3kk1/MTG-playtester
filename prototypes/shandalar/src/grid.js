// The painter of the figures. Every part is set straight onto the sprite, pixel by pixel, the way it is done by hand:
// each material has six tones, light falls from the upper left, and where one part lies over another the lower one gets a dark rim in its own colour.
class Track extends Path2D {
  constructor() { super(); this.q = []; }
  moveTo(x, y) { super.moveTo(x, y); this.q.push([x, y]); }
  lineTo(x, y) { super.lineTo(x, y); this.q.push([x, y]); }
  quadraticCurveTo(a, b, x, y) { super.quadraticCurveTo(a, b, x, y); const [X, Y] = this.q.at(-1) || [a, b]; for (let i = 1; i < 6; i++) { const t = i / 5, u = 1 - t; this.q.push([u * u * X + 2 * u * t * a + t * t * x, u * u * Y + 2 * u * t * b + t * t * y]); } }
  arc(x, y, r, a, b, ccw) { this.ellipse(x, y, r, r, 0, a, b, ccw); }
  ellipse(x, y, rx, ry, rot, a, b, ccw) { super.ellipse(x, y, rx, ry, rot, a, b, ccw); let d = b - a; if (ccw) { while (d > 0) d -= TAU; } else while (d < 0) d += TAU; const n = Math.max(3, Math.ceil(Math.abs(d) * 3)), c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= n; i++) { const t = a + (d * i) / n, u = Math.cos(t) * rx, v = Math.sin(t) * ry; this.q.push([x + u * c - v * s, y + u * s + v * c]); } }
}
// keeps only the position, turn and size; nothing is drawn with it
class Frame {
  constructor(m) { this.m = m; this.st = []; }
  save() { this.st.push(this.m); }
  restore() { this.m = this.st.pop() || this.m; }
  translate(x, y) { const m = this.m; this.m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  scale(x, y) { const m = this.m; this.m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a), m = this.m; this.m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; }
}
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); return [(M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, s, l]; };
const rgbN = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return (f(0) << 16) | (f(8) << 8) | f(4); };
// the shortest way round the circle of colours
const turn = (h, to, by) => { const d = ((to - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(Math.abs(d), by) + 360) % 360; };
const mats = new Map();
// a material: its six tones from the rim (0) to the glint (5); 3 is the colour itself
function mat(c) {
  let m = mats.get(c);
  if (m) return m;
  const v = c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).slice(0, 3).map(Number);
  let [h, s, l] = hsl(...v);
  const L = Math.max(l, 0.2 + s * 0.03), S = Math.min(s, 0.22 + 1.7 * (Math.max(...v) - Math.min(...v)) / 255), up = l < 0.42 ? 0.15 : 0.11, skin = h > 8 && h < 48 && s > 0.2 && l > 0.5 ? 1 : 0;
  const T = [[L * 0.3, 34, 1], [L * (skin ? 0.6 : 0.5), skin ? 14 : 24, skin ? 0.8 : 1], [L * (skin ? 0.84 : 0.75), skin ? 6 : 12, skin ? 0.9 : 1.02], [L, 0, 1], [Math.min(0.95, L + up), -10, l < 0.35 ? 0.8 : 0.95], [Math.min(0.98, L + up * 2.1), -18, l < 0.35 ? 0.6 : 0.85]];
  m = { T: T.map(([a, w, k]) => rgbN(S < 0.06 ? h : w < 0 ? turn(h, 48, -w) : turn(h, 250, w), S < 0.06 && w > 0 ? 0.08 + S : Math.min(1, S * k), a)), L, h, s };
  mats.set(c, m);
  return m;
}
const twins = new Map(); // which part of which figure had to be set apart from the one below
class Grid extends Pen {
  constructor(W, H, ox, oy, Q, t, walk, back, act, who) {
    super(new Frame([Q, 0, 0, Q, ox, oy]), t, walk, back);
    this.W = W; this.H = H; this.act = act; this.who = who; this.lights = []; this.arcs = []; this.n = new Map();
    this.M = new Array(W * H).fill(null); this.V = new Int8Array(W * H); this.id = new Int16Array(W * H).fill(-1); this.no = 0;
  }
  get k() { const m = this.x.m; return Math.hypot(m[1], m[3]) || 1; }
  get grit() { return 0; } set grit(v) {}
  px(x, y) { const m = this.x.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  // which pixels lie inside of a shape: rows of [y, from, to]
  scan(q) {
    const P = q.map(p => this.px(p[0], p[1])), n = P.length; let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
    for (const [x, y] of P) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(this.W - 1, Math.ceil(x1)), Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(this.H - 1, Math.ceil(y1)), w = X1 - X0 + 1, h = Y1 - Y0 + 1;
    if (w < 1 || h < 1) return null;
    const A = new Float32Array(w * h);
    for (let Y = 0; Y < h; Y++) for (let j = 0; j < 4; j++) {
      const y = Y0 + Y + (j + 0.5) / 4, C = [];
      for (let i = 0, k = n - 1; i < n; k = i++) { const a = P[k], b = P[i]; if (a[1] <= y !== b[1] <= y) C.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]); }
      C.sort((a, b) => a[0] - b[0]);
      let z = 0;
      for (let i = 0; i + 1 < C.length; i++) {
        z += C[i][1]; if (!z) continue;
        const a = C[i][0] - X0, b = C[i + 1][0] - X0;
        for (let X = Math.max(0, Math.floor(a)); X < Math.min(w, b); X++) A[Y * w + X] += Math.max(0, Math.min(X + 1, b) - Math.max(X, a)) / 4;
      }
    }
    const B = new Uint8Array(w * h); let c = 0, top = 0, at = 0;
    for (let i = 0; i < A.length; i++) { if (A[i] >= 0.46) { B[i] = 1; c++; } if (A[i] > top) top = A[i], at = i; }
    if (!c && top > 0.12) { B[at] = 1; c = 1; }
    return { B, w, h, X0, Y0, c };
  }
  fill(c, path, o = {}) {
    if (!path.q || path.q.length < 3) return;
    const s = this.scan(path.q); if (!s || !s.c) return;
    const { B, w, h, X0, Y0 } = s, { M, V, id, W, H } = this, in_ = (x, y) => x >= 0 && y >= 0 && x < w && y < h && B[y * w + x];
    let m = mat(c);
    // two parts of nearly the same colour: the upper one becomes a little lighter or darker, the same one in every picture
    if (s.c > 14 && o.l !== 0) {
      const n = (this.n.get(c) || 0) + 1, key = `${this.who}|${this.w}${this.back ? 'b' : ''}|${c}|${n}`; this.n.set(c, n);
      let d = twins.get(key);
      if (d == null) { let a = 0, b = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (B[y * w + x]) { const u = M[(Y0 + y) * W + X0 + x]; if (u) { b++; if (Math.abs(u.L - m.L) < 0.07 && Math.min(Math.abs(u.h - m.h), 360 - Math.abs(u.h - m.h)) < 24 || u.L < 0.24 && m.L < 0.24) a++; } } d = a > 9 && a > b * 0.45 ? (m.L < 0.62 ? 0.17 : -0.2) : 0; twins.set(key, d); }
      if (d) m = mat(tone2(c.length > 7 && c[0] === '#' ? c.slice(0, 7) : c, d));
    }
    // how far every pixel is from the edges of the part, in rows and columns
    const L = new Int16Array(w * h), U = new Int16Array(w * h), sw = new Int16Array(w * h), sh = new Int16Array(w * h);
    for (let y = 0; y < h; y++) { let a = 0; for (let x = 0; x <= w; x++) { const i = y * w + x; if (x < w && B[i]) L[i] = a++; else { for (let j = 1; j <= a; j++) sw[i - j] = a; a = 0; } } }
    for (let x = 0; x < w; x++) { let a = 0; for (let y = 0; y <= h; y++) { const i = y * w + x; if (y < h && B[i]) U[i] = a++; else { for (let j = 1; j <= a; j++) sh[i - j * w] = a; a = 0; } } }
    const no = ++this.no, thin = s.c < 9, soft = o.d != null && o.d < 0.4;
    if (o.l !== 0) for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      // the rim on what lies below
      if (in_(x, y)) continue; const X = X0 + x, Y = Y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!M[j]) continue;
      const lit = in_(x + 1, y) || in_(x, y + 1), dark = in_(x - 1, y) || in_(x, y - 1); if (!lit && !dark) continue;
      if (thin) { if (dark && V[j] > 2) V[j] = 2; continue; }
      V[j] = Math.min(V[j], dark ? 0 : 1);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!B[i]) continue; const a = sw[i], b = sh[i], u = a < 2 ? 0.45 : L[i] / (a - 1), v = b < 2 ? 0.45 : U[i] / (b - 1), p = (u / a + v / b) / (1 / a + 1 / b), k = Math.min(a, b);
      let t = 3;
      if (!o.flat) {
        if (k < 2) t = 3; else if (k < 4) t = p < 0.34 ? 4 : p > 0.7 ? 2 : 3;
        else t = p < 0.13 && k > 6 && !soft ? 5 : p < 0.34 ? 4 : p < 0.62 ? 3 : p < 0.86 || soft ? 2 : 1;
      }
      const j = (Y0 + y) * W + X0 + x; M[j] = m; V[j] = t; id[j] = no;
    }
  }
  // single pixels in one plain colour. t: which tone
  set(c, X, Y, t = 3) { if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) return; const j = Y * this.W + X; this.M[j] = c.T ? c : plainMat(c); this.V[j] = t; this.id[j] = this.no; }
  dots(c, x, y, w = 1, h = 1) { const [X, Y] = this.px(x, y).map(v => Math.floor(v + 0.01)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(c, X + i, Y + j); }
  dot(c, x, y, r) { const v = r * this.k; if (v < 0.28) return; if (v < 0.9) return this.dots(c, x, y); const p = new Track(); p.arc(x, y, r, 0, TAU); this.fill(c, p, { l: 0, flat: v < 1.6 }); }
  // a line of whole pixels. Where it is thin it only appears on what is already there
  line(c, w, ...q) {
    const v = w * this.k; if (v < 0.5) return;
    if (v >= 1.7) { for (let i = 0; i + 3 < q.length; i += 2) this.limb(tone2x(c), [[q[i], q[i + 1], w / 2], [q[i + 2], q[i + 3], w / 2]], { l: 0, flat: v < 2.6 }); return; }
    for (let i = 0; i + 3 < q.length; i += 2) {
      const [a, b] = this.px(q[i], q[i + 1]), [d, e] = this.px(q[i + 2], q[i + 3]), n = Math.max(1, Math.round(Math.max(Math.abs(d - a), Math.abs(e - b))));
      for (let j = 0; j <= n; j++) this.set(c, Math.floor(a + ((d - a) * j) / n), Math.floor(b + ((e - b) * j) / n));
    }
  }
  ring(c, w, x, y, rx, ry = rx, a0 = 0, a1 = TAU) { const q = [], n = 22; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; q.push(x + Math.cos(a) * rx, y + Math.sin(a) * ry); } this.line(c, w, ...q); }
  eye(c, x, y, r = 0.55) {
    const v = r * this.k, [X, Y] = this.px(x, y).map(q => Math.floor(q)), d = mat(tone2x(c)).T[0];
    if (v < 1.05) { this.set('#' + (0x1000000 + d).toString(16).slice(1), X - 1, Y); this.set(c, X, Y); return; }
    const n = Math.round(v * 1.6); for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const e = i < 0 || j < 0 || i === n || j === n; if (e && (i < 0 || i === n) && (j < 0 || j === n)) continue; this.set(e ? '#' + (0x1000000 + d).toString(16).slice(1) : c, X - (n >> 1) + i, Y - (n >> 1) + j); }
    this.set('#ffffff', X - (n >> 1), Y - (n >> 1));
  }
  glow(c, x, y, r, a = 0.8) { const [X, Y] = this.px(x, y); this.lights.push([X, Y, r * this.k * 0.8, c.slice(0, 7), a]); }
  smear(c, x, y, r0, r1, a, b) { const [X, Y] = this.px(x, y), k = this.k; this.arcs.push([c, X, Y, r0 * k, r1 * k, a, b]); }
}
const flats = new Map();
const plainMat = c => { let m = flats.get(c); if (!m) { const v = c[0] === '#' ? parseInt(c.slice(1, 7), 16) : (([r, g, b]) => (r << 16) | (g << 8) | b)(c.match(/\d+/g).map(Number)), q = mat(c); flats.set(c, (m = { T: [q.T[0], q.T[1], q.T[2], v, v, v], L: q.L, h: q.h, s: q.s })); } return m; };
const tone2x = c => (c[0] === '#' ? c.slice(0, 7) : '#' + c.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''));
// W, H: size of the sprite; front, tall: how far the body reaches; ox, oy: where the ground point lies; Q: sprite pixels per unit
const FEWER = [0, 1, 3, 3, 4, 4], FAIR = [0, 1, 2, 4, 4, 5];
function sprite(key, draw, W, H, ox, oy, Q, t, walk, back, act, front = 0, tall = 0, qk = -1) {
  const g = new Grid(W, H, ox, oy, Q, t, walk, back, act, key); g.qk = qk;
  draw(g);
  // figures without a habit of their own draw themselves up and look around
  if (qk >= 0 && !g.souled) { const e = Math.sin(qk * Math.PI), h = new Grid(W, H, ox, oy, Q, t, walk, back, act, key); h.qk = qk; h.x.rotate(Math.sin(qk * TAU) * 0.035); h.x.scale(1 - 0.05 * e, 1 + 0.08 * e); draw(h); g.M = h.M; g.V = h.V; g.lights = h.lights; }
  // the others gather, too, and then throw themselves forward; on foot they sway from leg to leg
  if (!g.gait && (act >= 0 || walk)) {
    const F = act >= 0 ? Math.min(9, Math.round(act * 9)) : 0, [dx, a, sq] = act >= 0 ? [[-1, -0.02, 0.97], [-2.4, -0.06, 0.93], [-3, -0.09, 0.9], [2, 0.03, 1.05], [5, 0.12, 1.03], [6, 0.14, 0.97], [5.4, 0.12, 0.96], [3.6, 0.07, 0.98], [1.6, 0.03, 1], [0.4, 0, 1]][F] : [0, Math.sin(t * TAU) * 0.03, 1 + Math.sin(t * TAU * 2) * 0.025];
    const h = new Grid(W, H, ox, oy, Q, t, walk, back, act, key), k = Math.min(1.6, Math.max(0.8, tall / 40)); h.qk = qk; h.x.translate(dx * k, 0); h.x.rotate(a); h.x.scale(2 - sq, sq); draw(h); h.used = g.used; g.M = h.M; g.V = h.V; g.lights = h.lights; g.arcs = h.arcs;
  }
  // whoever has no weapon and no fire strikes with claws or teeth: three scratches in the air
  if (act >= 0 && !g.used) { const f = Math.round(act * 9) - 1; if (f > 2 && f < 6) for (const i of [0, 1, 2]) g.smear('#e8e0f4', front - 11 + i * 3.2, -tall * 0.45 + i * 1.5, 10, 13 - f * 0.3, f === 3 ? -1.1 : -0.5, f === 3 ? 0.2 : 0.75); }
  for (let i = 0; i < g.V.length; i++) if (g.M[i]) g.V[i] = (g.M[i].k === 'skin' ? FAIR : FEWER)[g.V[i]]; // few colors in clear areas: line, shadow, body color, light
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.gait = g.gait;
  const y = c.getContext('2d'), im = y.createImageData(W, H), d = im.data, { M, V } = g, put = (i, v, a) => { d[i * 4] = v >> 16; d[i * 4 + 1] = (v >> 8) & 255; d[i * 4 + 2] = v & 255; d[i * 4 + 3] = a; };
  for (const [lx, ly, r, col, a] of g.lights) { const v = parseInt(col.slice(1), 16); for (let Y = Math.max(0, Math.floor(ly - r)); Y < Math.min(H, ly + r); Y++) for (let X = Math.max(0, Math.floor(lx - r)); X < Math.min(W, lx + r); X++) { const i = Y * W + X, q = Math.hypot(X + 0.5 - lx, Y + 0.5 - ly) / r; if (M[i] || q > 1) continue; if (q < 0.55 || (X + Y) % 2) put(i, v, Math.round(255 * a * (q < 0.55 ? 0.34 : 0.2))); } }
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const i = Y * W + X; if (M[i]) { put(i, M[i].T[V[i]], 255); continue; }
    // the rim outside: the darkest tone of the part next to it
    const m = (X && M[i - 1]) || (Y && M[i - W]) || (X < W - 1 && M[i + 1]) || (Y < H - 1 && M[i + W]);
    if (m && !m.air) put(i, m.T[0], 255);
  }
  for (const [col, ax, ay, r0, r1, a, b] of g.arcs) {
    const n = [-0.2, 0.15, 0.6].map(f => parseInt(tone2(col, f).slice(1), 16));
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const dx = X + 0.5 - ax, dy = Y + 0.5 - ay, r = Math.hypot(dx, dy); if (r > r1 || r < r0 * 0.6) continue;
      const p = (Math.atan2(dy, dx) - a) / (b - a); if (p < 0 || p > 1) continue;
      const w = (r1 - r0) * 0.75 * p + 0.8, h = (r1 - r) / w; if (h > 1 || (p < 0.3 && (X + Y) % 2)) continue;
      const i = Y * W + X; if (M[i] && h > 0.5) continue; put(i, n[p > 0.75 && h < 0.6 ? 2 : p > 0.4 ? 1 : 0], 255);
    }
  }
  y.putImageData(im, 0, 0);
  return c;
}
