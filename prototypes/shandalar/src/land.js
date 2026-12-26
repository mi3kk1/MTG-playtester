// What stands on the map, our own drawings to the mood of each world: trees, rocks, hedrons, houses.
// Units are map pixels, 0,0 is the ground in the middle. PROP[name] = [half width, height, draw(g, c, v)]; c: main colour of the region, v: 0 to 3
class Land extends Sprite {
  constructor(x, seed) { super(x, 0.1, 0, 0); let a = seed | 0; this.r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // light: soft around the picture, and on top of what is already there
  glow(c, x, y, r, a = 0.8) {
    if (!this.low) return Pen.prototype.glow.call(this, c, x, y, r, a);
    const X = this.x, m = X.getTransform();
    this.low.save(); this.low.setTransform(m.a / SS, m.b / SS, m.c / SS, m.d / SS, m.e / SS, m.f / SS); new Pen(this.low, 0).glow(c, x, y, r, a); this.low.restore();
    X.globalCompositeOperation = 'source-atop'; Pen.prototype.glow.call(this, c, x, y, r, a); X.globalCompositeOperation = 'source-over';
  }
  j(v) { return (this.r() - 0.5) * 2 * v; }
  clip(q, f) { const p = new Path2D(), x = this.x; for (let i = 0; i < q.length; i += 2) p.lineTo(q[i], q[i + 1]); p.closePath(); x.save(); x.clip(p); f(); x.restore(); }
  // a bush of leaves: lumpy outline, hundreds of small leaves with light from the upper left
  leaves(c, x, y, rx, ry, o = {}) {
    const q = [], n = 11, C = this.x;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 0.88 + this.r() * 0.26; q.push(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
    this.poly(tone2(c, -0.3), q, { soft: 1, flat: 1 });
    C.save(); const p = new Path2D(); p.ellipse(x, y, rx * 1.06, ry * 1.06, 0, 0, TAU); C.clip(p);
    for (let i = 0; i < rx * ry * 1.5; i++) { const a = this.r() * TAU, d = Math.sqrt(this.r()), u = Math.cos(a) * d, w = Math.sin(a) * d, l = (-u * 0.6 - w) * 0.42 + this.j(0.2); C.fillStyle = tone(c, Math.max(-0.55, Math.min(0.5, l))); C.beginPath(); C.ellipse(x + u * rx, y + w * ry, 0.95, 0.6, a * 3, 0, TAU); C.fill(); }
    if (o.fruit) for (let i = 0; i < 7; i++) this.dot(o.fruit, x + this.j(rx * 0.75), y + this.j(ry * 0.7), 0.6);
    C.restore();
  }
  // a branch that divides; end(x, y) at every tip
  branch(c, x, y, a, len, w, n, o = {}, end) {
    const b = a + this.j(o.bend ?? 0.45), mx = x + Math.cos(b) * len * 0.5, my = y + Math.sin(b) * len * 0.5, ex = mx + Math.cos(a) * len * 0.5, ey = my + Math.sin(a) * len * 0.5;
    this.limb(c, [[x, y, w], [mx, my, w * 0.82], [ex, ey, n ? w * 0.62 : 0.12]], { d: w * 0.5, e: 0.3, l: 0.8 });
    if (n) for (const s of [-1, 1]) this.branch(c, ex, ey, a + s * (o.fork ?? 0.55) * (0.7 + this.r() * 0.6), len * (0.62 + this.r() * 0.2), w * 0.6, n - 1, o, end); else end?.(ex, ey);
  }
  roots(c, w, n = 5) { for (let i = 0; i < n; i++) { const s = i / (n - 1) * 2 - 1; this.limb(c, [[s * w * 0.4, -3.4, w * 0.36], [s * w * 1.1, -1, w * 0.22], [s * w * 1.8, 0.2, 0.15]], { d: 0.5, e: 0.25, l: 0.7 }); } }
  // a rock with broken faces. o.snow, o.moss: colour on top; o.lava: glowing cracks; o.lean
  crag(c, x, y, w, h, o = {}) {
    const n = 6, L = [], R = [], top = o.flat ?? 0.12, lean = (o.lean || 0) * h, X = this.x;
    for (let i = 0; i <= n; i++) { const f = i / n, k = 1 - (1 - top) * f ** (o.pow ?? 0.9), e = i % 2 ? 1.1 : 0.94; L.push([x - w * k * e + lean * f + this.j(w * 0.06), y - h * f + (i ? this.j(h * 0.03) : 0)]); R.push([x + w * k * (2.04 - e) + lean * f + this.j(w * 0.06), y - h * f + (i ? this.j(h * 0.03) : 0)]); }
    const q = [...L, ...[...R].reverse()].flat();
    this.poly(c, q, { flat: 1 });
    this.clip(q, () => {
      // the lit side, a ridge that wanders down, the side in the shade; then ledges that catch light above and throw shade below
      const mid = L.map((l, i) => [l[0] + (R[i][0] - l[0]) * (0.52 + this.j(0.13)), l[1]]), face = (f, A, B) => { X.fillStyle = tone(c, f); X.beginPath(); for (const m of A) X.lineTo(...m); for (const m of [...B].reverse()) X.lineTo(...m); X.fill(); };
      face(0.13, L.map(m => [m[0] - 9, m[1]]), mid.map((m, i) => [L[i][0] + (m[0] - L[i][0]) * (0.35 + this.r() * 0.35), m[1]]));
      face(-0.3, mid, R.map(m => [m[0] + 9, m[1]]));
      face(-0.46, mid.map((m, i) => [m[0] + (R[i][0] - m[0]) * (0.5 + this.r() * 0.3), m[1]]), R.map(m => [m[0] + 9, m[1]]));
      for (let v = y - 2 - this.r() * 2, i = 0; v > y - h + 1.5; v -= 2.6 + this.r() * 2.2, i++) {
        const u = x + lean * ((y - v) / h) + (i % 2 ? -1 : 1) * w * 0.3 + this.j(w * 0.3), l = w * (0.2 + this.r() * 0.3), d = this.j(0.8);
        this.line(tone(c, u < x ? 0.36 : -0.12), 0.6, u - l, v + d, u, v - 0.5, u + l, v + d * 0.4); this.line(tone(c, -0.56), 0.6, u - l * 0.9, v + d + 0.8, u, v + 0.4, u + l, v + d * 0.4 + 0.9);
        if (i % 3 === 1) this.line(tone(c, -0.6), 0.5, u, v + 0.6, u + this.j(1), v + 2.4, u + this.j(1.6), v + 4);
      }
      if (o.lava) for (let i = 0; i < 4; i++) { const u = x + this.j(w * 0.6); let a = u, b = y - h * (0.2 + this.r() * 0.6); const s = [a, b]; for (let k = 0; k < 4; k++) s.push((a += this.j(2)), (b += h * 0.13)); this.line('#c8320e', 1.1, ...s); this.line(o.lava, 0.5, ...s); }
      if (o.snow) { const t = y - h, s = [x - w * 1.3 + lean, t - 3]; for (let i = 0; i <= 9; i++) s.push(x - w * 1.3 + lean * 0.8 + (i / 9) * w * 2.6, t + h * (i % 2 ? 0.36 : 0.17) + this.j(h * 0.07)); s.push(x + w * 1.3 + lean, t - 3); this.poly(o.snow, s, { l: 0, d: 1.2, e: 0 }); }
    });
    // green on top: a cushion that hangs over the edge
    if (o.moss) { const l = L[n], r = R[n], W = r[0] - l[0], k = Math.max(2, Math.round(W / 3.4)); for (let i = 0; i <= k; i++) { const u = l[0] + (W * i) / k; this.leaves(o.moss, u, y - h + 0.3 + this.j(0.5), 2.7, 1.7 + this.r() * 0.6); if (i % 2 === 0) this.line(tone(o.moss, -0.3), 0.6, u, y - h + 1.4, u + this.j(0.5), y - h + 3.4 + this.r() * 2.6); } }
  }
  // a round weathered stone
  stone(c, x, y, w, h, o = {}) {
    const q = [], X = this.x, n = 10; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI, k = 0.9 + this.r() * 0.18; q.push(x + Math.cos(a) * w * k, y + Math.sin(a) * h * k); }
    q.push(x + w * 0.86, y + 1.2, x, y + 1.7, x - w * 0.86, y + 1.2);
    this.poly(c, q, { flat: 1, soft: o.soft ?? 0 });
    this.clip(q, () => {
      X.fillStyle = tone(c, -0.3); X.beginPath(); X.ellipse(x + w * 0.62, y + h * 0.12, w * 0.86, h * 0.92, -0.3, 0, TAU); X.fill();
      X.fillStyle = tone(c, 0.24); X.beginPath(); X.ellipse(x - w * 0.36, y - h * 0.72, w * 0.52, h * 0.24, -0.35, 0, TAU); X.fill();
      X.fillStyle = tone(c, -0.48); X.fillRect(x - w * 1.2, y - h * 0.06, w * 2.6, h);
      this.line(tone(c, -0.52), 0.55, x + this.j(w * 0.4), y - h * 0.86, x + this.j(w * 0.4), y - h * 0.5, x + this.j(w * 0.6), y - h * 0.2);
      for (let i = 0; i < w * h / 7; i++) this.dot(tone(c, this.r() < 0.5 ? 0.34 : -0.42), x + this.j(w * 0.8), y - this.r() * h * 0.85, 0.42);
      if (o.moss) { X.fillStyle = o.moss; for (let i = 0; i < 5; i++) { X.beginPath(); X.ellipse(x - w * 0.7 + i * w * 0.32, y - h * (1 - Math.abs(i - 2) * 0.07), w * 0.24, h * (0.16 + this.r() * 0.16), 0, 0, TAU); X.fill(); } }
    });
  }
  // blades at the foot of something, so that it grows out of the ground
  tuft(c, w, n = 7, y = 1.4) { for (let i = 0; i < n; i++) { const x = this.j(w); for (let k = -1; k < 2; k++) this.line(tone(c, k * 0.18 + this.j(0.12)), 0.6, x + k * 0.6, y, x + k * 1.4 + this.j(0.4), y - 1.8 - this.r() * 2); } }
  // the stone octahedra of Zendikar: a short upper and a long lower pyramid, frames of plain stone, a maze of runes between them, light in the seam
  hedron(x, y, w, h, o = {}) {
    const c = o.c || '#77808c', gl = o.glow || '#58c8ff', k = o.seam ?? 0.36, a = o.a || 0;
    this.at(x, y, a, () => {
      const T = [0, -h], B = [0, 0], L = [-w, -h * (1 - k)], R = [w, -h * (1 - k) - w * 0.12], M = [w * 0.3, -h * (1 - k) + w * 0.34], F = [[T, L, M, 0.24], [T, M, R, -0.2], [L, B, M, -0.04], [M, B, R, -0.46]];
      if (o.glow !== 0) this.glow(gl, 0, M[1], w * 1.7, 0.35);
      this.poly(c, [...T, ...R, ...B, ...L], { flat: 1, l: 1.1 });
      for (const [p, q, s, f] of F) {
        const col = tone2(c, f), mx = (p[0] + q[0] + s[0]) / 3, my = (p[1] + q[1] + s[1]) / 3, inn = z => [mx + (z[0] - mx) * 0.66, my + (z[1] - my) * 0.66], tri = [...inn(p), ...inn(q), ...inn(s)];
        this.poly(col, [...p, ...q, ...s], { flat: 1, l: 0.35, line: tone(c, f - 0.34) });
        if (w < 3.6) continue;
        this.poly(tone2(col, -0.42), tri, { flat: 1, l: 0 });
        this.clip(tri, () => { for (let v = -h; v < 0; v += 1.7) for (let u = -w; u < w; u += 1.7) { const e = this.r(), z = this.r() < (o.lit ?? 0.14) ? gl : tone(col, 0.12); this.line(z, 0.62, u, v, u + (e < 0.5 ? 1.7 : 0), v + (e < 0.5 ? 0 : 1.7)); if (e > 0.8) this.line(z, 0.62, u, v, u + 1.7, v); } });
        this.line(tone(col, 0.42), 0.4, ...inn(q), ...inn(p));
      }
      this.line(tone(c, 0.55), 0.6, ...L, ...T); if (o.glow !== 0) { this.line(gl, 1.1, ...L, ...M, ...R); this.line('#eafaff', 0.45, ...L, ...M, ...R); }
    });
  }
  // ---- buildings
  wall(c, x, y, w, h, o = {}) {
    // front wall with bricks, the right part in the shade
    const X = this.x; this.poly(c, [x, y, x, y - h, x + w, y - h, x + w, y], { flat: 1 });
    this.clip([x, y, x, y - h, x + w, y - h, x + w, y], () => { X.fillStyle = tone(c, -0.3); X.fillRect(x + w * 0.72, y - h, w, h); if (!o.plain) for (let j = 0; j * 1.9 < h; j++) for (let i = -1; i * 3.4 < w; i++) { const u = x + i * 3.4 + (j % 2) * 1.7; if (this.r() < 0.55) { X.fillStyle = tone(c, (u > x + w * 0.7 ? -0.36 : 0) + this.j(0.13)); X.fillRect(u, y - j * 1.9 - 1.9, 3, 1.5); } } X.fillStyle = tone(c, 0.38); X.fillRect(x, y - h, 0.7, h); X.fillStyle = tone(c, -0.45); X.fillRect(x, y - 1, w, 1); });
  }
  win(x, y, w, h, o = {}) { const on = o.on ?? this.r() < 0.6, c = o.c || (on ? '#ffcf5a' : '#26283a'), p = new Path2D(); if (o.arch === 0) p.rect(x - w / 2, y - h, w, h); else { p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y - h * 0.6); p.quadraticCurveTo(x - w * 0.4, y - h, x, y - h * 1.08); p.quadraticCurveTo(x + w * 0.4, y - h, x + w / 2, y - h * 0.6); p.lineTo(x + w / 2, y); p.closePath(); } this.fill(c, p, { l: 0.7, flat: 1, line: o.line }); if (on && w > 1.5) this.line('#6b4a20', 0.3, x, y, x, y - h); }
  door(x, y, w, h, c = '#4a2f1d') { this.win(x, y, w, h, { c, on: 0 }); this.line(tone(c, -0.5), 0.35, x, y, x, y - h); }
  // a gable roof seen from the front, with shingles
  gable(c, x, y, w, h, o = {}) { const q = [x - w / 2, y, x, y - h, x + w / 2, y]; this.poly(c, q, { flat: 1 }); this.clip(q, () => { for (let j = 0; j < h; j += 1.5) for (let i = -w / 2; i < w / 2; i += 1.9) { this.x.fillStyle = tone(c, (i > w * 0.08 ? -0.3 : 0.08) + this.j(0.12)); this.x.fillRect(x + i + (j % 3) * 0.5, y - j - 1.2, 1.6, 1.15); } this.line(tone(c, 0.45), 0.6, x - w / 2, y, x, y - h); }); if (o.tip) this.line(o.tip, 0.6, x, y - h, x, y - h - 3); }
  // a long roof seen from the side
  hip(c, x, y, w, h) { const q = [x - w / 2 - 1.2, y, x - w / 2 + h * 0.45, y - h, x + w / 2 - h * 0.45, y - h, x + w / 2 + 1.2, y]; this.poly(c, q, { flat: 1 }); this.clip(q, () => { for (let j = 0; j < h; j += 1.5) for (let i = -w / 2 - 2; i < w / 2 + 2; i += 1.9) { this.x.fillStyle = tone(c, 0.05 - (i > w * 0.25 ? 0.25 : 0) + (j / h) * 0.12 + this.j(0.12)); this.x.fillRect(x + i + (j % 3) * 0.5, y - j - 1.2, 1.6, 1.15); } this.line(tone(c, 0.5), 0.7, q[2], q[3], q[4], q[5]); }); }
  tower(c, rc, x, y, w, h, rh, o = {}) { this.wall(c, x - w / 2, y, w, h, o); if (o.band) for (let j = 1; j < 3; j++) this.line(tone(c, 0.3), 0.8, x - w / 2 - 0.4, y - h * j / 3, x + w / 2 + 0.4, y - h * j / 3); if (rh) this.gable(rc, x, y - h, w + 2.6, rh, o); else { for (let i = 0; i < 3; i++) this.wall(c, x - w / 2 - 0.6 + i * (w + 1.2 - 2) / 2, y - h + 0.4, 2, 2.4, { plain: 1 }); } for (let j = 0; j < (o.wins ?? Math.floor(h / 8)); j++) this.win(x - w * 0.08, y - h + 6.5 + j * 7, Math.min(2.4, w * 0.3), 3.6); }
  dome(c, x, y, r, o = {}) { const p = new Path2D(); p.moveTo(x - r, y); p.bezierCurveTo(x - r * 1.05, y - r * 0.9, x - r * 0.4, y - r * 1.15, x, y - r * (o.on || 1.3)); p.bezierCurveTo(x + r * 0.4, y - r * 1.15, x + r * 1.05, y - r * 0.9, x + r, y); p.closePath(); this.fill(c, p, { d: r * 0.4, e: 0.6 }); this.line(tone(c, -0.3), 0.4, x, y, x, y - r); this.line(tone(c, 0.4), 0.5, x - r * 0.5, y - 0.5, x - r * 0.35, y - r * 0.85); this.line('#e8c04a', 0.7, x, y - r * (o.on || 1.3), x, y - r * (o.on || 1.3) - 2.4); }
  // houses with black beams, steep roofs and crooked chimneys: Gavony and Kessig
  timber(c, rc, x, y, w, h, rh, o = {}) {
    this.line('#3a3036', 1.6, x + w * 0.28, y - h - rh * 0.2, x + w * 0.28, y - h - rh * 0.95); this.wall(c, x - w / 2, y, w, h, { plain: 1 }); this.wall('#8b867e', x - w / 2 - 0.3, y, w + 0.6, h * 0.36);
    const B = '#33241c'; for (let i = 0; i <= 3; i++) this.line(B, 0.75, x - w / 2 + (w * i) / 3, y - h * 0.36, x - w / 2 + (w * i) / 3, y - h); this.line(B, 0.75, x - w / 2, y - h * 0.68, x + w / 2, y - h * 0.68); this.line(B, 0.6, x - w / 2, y - h * 0.36, x - w / 6, y - h * 0.68); this.line(B, 0.6, x + w / 2, y - h * 0.36, x + w / 6, y - h * 0.68);
    this.gable(rc, x, y - h + 0.6, w + 3, rh); this.poly(c, [x - w * 0.2, y - h - 0.2, x, y - h - rh * 0.42, x + w * 0.2, y - h - 0.2], { flat: 1, l: 0.5 }); this.win(x, y - h - 0.6, 1.5, 2.4, { on: o.on }); this.win(x - w * 0.3, y - h * 0.4, 1.7, 2.6, { on: o.on, arch: 0 }); this.win(x + w * 0.3, y - h * 0.4, 1.7, 2.6, { on: o.on, arch: 0 }); this.door(x, y, 2.4, h * 0.36);
  }
}
const PROP = {}, WOODC = '#5a4030';
// ---------------------------------------------------------------- trees
PROP.oak = [20, 34, (g, c, v) => { const L = []; g.roots(WOODC, 2.6); g.branch(WOODC, 0, -1, -Math.PI / 2, 12, 2.5, 2, { fork: 0.6, bend: 0.2 }, (x, y) => L.push([x, y])); for (const [x, y] of L.sort((a, b) => a[1] - b[1])) g.leaves(c, x * 0.9, y + 1, 6.4 + g.r() * 1.5, 5, { fruit: v === 1 ? '#f7d3e0' : 0 }); g.leaves(tone2(c, 0.08), g.j(2), -23, 7.5, 5.5); }];
PROP.palm = [17, 36, (g, c, v) => { const b = (v % 2 ? 1 : -1) * (3 + g.r() * 2); g.limb('#8a6a48', [[0, 0, 1.7], [b * 0.2, -10, 1.3], [b, -23, 1]], { d: 0.6 }); for (let i = 0; i < 9; i++) { const y = -2 - i * 2.3, x = b * (y / -23) ** 1.8; g.line('#5c4530', 0.45, x - 1.3, y, x + 1.2, y - 0.5); } for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.62 + g.j(0.12), l = 9.5 + g.r() * 2, x = b + Math.cos(a) * l, y = -23 + Math.sin(a) * l * 0.55 + Math.abs(i - 4) * 1.3; g.limb(i % 2 ? c : tone2(c, -0.2), [[b, -23, 0.5], [(b + x) / 2, -24.5 + Math.sin(a) * l * 0.5, 1.7], [x, y, 0.1]], { e: 0.4, d: 0.5, l: 0.6 }); g.line(tone(c, 0.35), 0.35, b, -23.4, (b + x) / 2, -25 + Math.sin(a) * l * 0.5); } for (const s of [-1, 0.6]) g.ell('#7a5230', b + s, -21.6, 1.1, 1.2, 0, { l: 0.6 }); }];
PROP.pine = [11, 38, (g, c, v) => { const h = 31 + (v % 3) * 2.5; g.limb('#4b3728', [[0, 0, 1.6], [0, -h + 6, 0.6]], { d: 0.6 }); for (let i = 0; i < 7; i++) { const f = i / 6, y = -4.5 - f * (h - 9), w = (1 - f) * 9 + 1.6, q = [0, y - 6.4]; for (let k = 0; k <= 6; k++) q.push(w - (k / 6) * 2 * w, y + (k % 2 ? 0 : 1.7) + Math.abs(3 - k) * 0.35); g.poly(tone2(c, -0.12 + f * 0.16), q, { d: 1.6, e: 0.7, l: 0.7 }); for (let k = 0; k < 5; k++) { const u = g.j(w * 0.7); g.line(tone(c, u > 0 ? -0.35 : 0.3), 0.45, u, y - 1.4, u * 1.15, y + 0.8); } } }];
PROP.snowpine = [11, 38, (g, c, v) => { PROP.pine[2](g, c, v); const h = 31 + (v % 3) * 2.5; for (let i = 0; i < 6; i++) { const f = i / 6, y = -7.6 - f * (h - 10), w = (1 - f) * 6.8 + 1; g.poly('#eef5fb', [-w, y + 2, -w * 0.4, y - 1.2, 0, y - 2.6, w * 0.5, y - 0.6, w * 0.7, y + 1.4, w * 0.2, y + 0.5, -w * 0.3, y + 1.5], { l: 0, d: 0.7, e: 0, soft: 1 }); } }];
// trees without leaves that claw at the sky
PROP.dead = [20, 36, (g, c, v) => { const b = '#4a4148'; g.roots(b, 2.4); g.limb(b, [[0, 0, 2.8], [v % 2 ? 1.6 : -1.6, -7, 2.1], [0, -14, 1.7]], { d: 1.1 }); for (const [a, l] of v % 2 ? [[-2.2, 9], [-1.1, 10]] : [[-2.5, 8], [-1.6, 10], [-0.7, 8]]) g.branch(b, 0, -13, a, l, 1.4, 2, { fork: 0.6, bend: 0.7 }); g.limb(b, [[-0.6, -8, 0.9], [-5, -10.5, 0.6], [-8, -14, 0.1]], { l: 0.6 }); g.ell('#1d171d', 0.4, -7, 0.8, 1.3, 0, { flat: 1, l: 0 }); }];
PROP.gnarl = [21, 40, (g, c, v) => { const b = '#3d3228', L = []; g.roots(b, 4.4, 7); g.limb(b, [[0, 0, 5], [v % 2 ? 2 : -2, -8, 3.8], [0, -16, 3]], { d: 1.9 }); for (let i = 0; i < 6; i++) g.line(tone(b, i % 2 ? 0.3 : -0.5), 0.5, -3 + i * 1.2, -1, -2.2 + i * 0.9 + (v % 2 ? 1.5 : -1.5), -9, -1.6 + i * 0.6, -15); g.ell('#120d0c', 0, -9, 1.2, 1.9, 0.2, { flat: 1, l: 0 }); for (const a of [-2.5, -1.6, -0.7]) g.branch(b, 0, -15, a, 9, 1.9, 1, { fork: 0.6 }, (x, y) => L.push([x, y])); for (const [x, y] of L) g.leaves(c, x, y, 6, 4.4); if (v % 2) for (let i = 0; i < 5; i++) { const x = -8 + i * 4; g.line(tone(c, -0.35), 0.5, x, -21, x + g.j(1), -16 + g.j(2)); } }];
// Bojuka Bog: mangroves standing on high roots
PROP.mangrove = [19, 37, (g, c, v) => { const b = '#54402f', L = []; for (let i = 0; i < 7; i++) { const s = i - 3; g.limb(i % 2 ? b : tone2(b, -0.2), [[s * 0.6, -14, 1.4], [s * 2.4, -7, 1.1], [s * 3.7, 0.4, 0.5]], { d: 0.7, l: 0.7 }); } g.limb(b, [[0, -12, 3.2], [v % 2 ? 2 : -2, -18, 2.4], [0, -23, 1.8]], { d: 1.3 }); for (const a of [-2.6, -1.5, -0.5]) g.branch(b, 0, -22, a, 7, 1.2, 1, {}, (x, y) => L.push([x, y])); for (const [x, y] of L) { g.leaves(c, x, y, 5.4, 3.4); for (let i = 0; i < 3; i++) { const u = x + g.j(4); g.line(tone(c, -0.3), 0.45, u, y + 2, u + g.j(0.6), y + 6 + g.r() * 4); } } }];
// Turntimber: trunks that turn around themselves like a rope, with flat crowns
PROP.turntimber = [20, 44, (g, c, v) => { const b = '#6a4c2f', s = v % 2 ? 1 : -1; g.roots(b, 3.6, 6); const q = [[0, 0, 3.8], [s * 4.5, -7, 3], [-s * 3.6, -13, 2.6], [s * 3.4, -20, 2.2], [-s * 1, -27, 1.6]]; g.limb(b, q, { d: 1.4 }); g.limb(tone2(b, 0.18), q.map(([x, y, w]) => [-x * 0.62, y + 1, w * 0.45]), { d: 0.6, l: 0.7 }); for (const [x, y, d] of [[s * 4, -20, s], [-s * 3, -13, -s]]) { g.limb(b, [[x * 0.6, y, 1.2], [x + d * 4, y - 3, 0.9], [x + d * 7, y - 3, 0.4]], { l: 0.7 }); g.leaves(tone2(c, -0.08), x + d * 7, y - 4, 6, 2.8); } g.leaves(c, -s, -31, 13, 4.4); g.leaves(tone2(c, 0.1), -s * 3, -35, 8.5, 3.6); }];
// the jungle of Shandalar: one flat roof of leaves with vines
PROP.jungle = [20, 42, (g, c, v) => { const b = '#5a4a34'; g.roots(b, 3, 6); g.limb(b, [[0, 0, 3], [g.j(1.5), -12, 2.1], [0, -24, 1.8]], { d: 1.2 }); for (const s of [-1, 1]) g.limb(b, [[0, -20, 1.4], [s * 5, -25, 1], [s * 9, -28, 0.4]], { l: 0.7 }); g.leaves(tone2(c, -0.14), -7, -27, 8, 4); g.leaves(tone2(c, -0.1), 7, -28, 8.4, 4); g.leaves(c, 0, -32, 12, 5.4); for (let i = 0; i < 6; i++) { const x = -12 + i * 4.8 + g.j(1), y = -24; g.line(tone(c, -0.25), 0.55, x, y, x + g.j(1), y + 5 + g.r() * 7); } }];
// trimmed round trees of the temple garden
PROP.topiary = [12, 34, (g, c, v) => { g.limb('#6a5038', [[0, 0, 1.6], [0.6, -8, 1.2], [0, -14, 1]], { d: 0.6 }); g.leaves(c, 0, -14, 9.4, 3.6); g.leaves(c, 0, -21, 6.8, 3.4); g.leaves(tone2(c, 0.08), 0, -27, 4.2, 3); g.wall('#cfc2a0', -4.6, 0.6, 9.2, 3.6); }];
PROP.shroom = [14, 32, (g, c, v) => { for (const [x, h, w] of v % 2 ? [[3, 24, 9], [-6, 13, 5]] : [[-3, 19, 8], [6, 25, 6.4]]) { g.limb('#cfc3a8', [[x, 0, 2], [x + g.j(1), -h * 0.6, 1.3], [x, -h, 1.5]], { d: 0.8 }); g.dome(c, x, -h + 1, w, { on: 0.8 }); for (let i = 0; i < 6; i++) g.dot('#f3e6c8', x + g.j(w * 0.7), -h - 1 - g.r() * w * 0.45, 0.6); } }];
// slim white trunks in a small group, light leaves
PROP.birch = [16, 40, (g, c, v) => {
  const T = [[[-4, 27, -1.6], [5, 31, 1.4]], [[1, 33, 1]], [[-6, 24, -2], [0, 32, 0.4], [7, 26, 2]], [[-3, 31, -2.4], [6, 23, 1.6]]][v];
  for (const [x, h, l] of T) { g.limb('#d9d5c8', [[x, 0.4, 1.4], [x + l * 0.4, -h * 0.5, 1.1], [x + l, -h, 0.5]], { d: 0.7 }); for (let i = 1; i < 7; i++) { const y = -i * h * 0.11, u = x + l * 0.12 * i; g.line('#3f3a38', 0.6, u - 1, y, u + (i % 2 ? 0.2 : 0.7), y - 0.2); } }
  for (const [x, h, l] of T) { for (let i = 0; i < 4; i++) g.leaves(tone2(c, 0.1 - i * 0.05), x + l + g.j(3) + (i % 2 ? 2 : -2), -h + 9 - i * 3.6, 4.8 - i * 0.6, 3.2); }
}];
// long hanging twigs down to the ground
PROP.willow = [20, 36, (g, c, v) => {
  const b = '#5a4a38', s = v % 2 ? 1 : -1; g.roots(b, 3, 6); g.limb(b, [[0, 0, 3.4], [s * 2, -8, 2.6], [s * (v > 1 ? 4 : 1), -18, 1.9]], { d: 1.2 }); const o = s * (v > 1 ? 3 : 0);
  g.leaves(tone2(c, -0.14), o, -23, 12.5, 7);
  for (let i = 0; i < 26; i++) { const f = (i / 25) * 2 - 1, x = o + f * 14 + g.j(0.6), t = -22 - Math.cos(f * 1.4) * 5, l = 11 + g.r() * (Math.abs(f) > 0.3 ? 8 : 3); g.line(tone(c, (f < 0 ? 0.2 : -0.22) + g.j(0.18)), 0.95, x * 0.94, t, x, t + l * 0.5, x + f * 0.8, t + l); }
  for (const [x, y, w] of [[-5, -26, 7], [5, -25, 7], [0, -29, 7.4]]) g.leaves(tone2(c, 0.06), o + x, y, w, 3.6);
}];
// a pine bent by the wind, needles in flat cushions
PROP.windpine = [20, 36, (g, c, v) => {
  const b = '#5e3f2c', s = v % 2 ? 1 : -1, h = v > 1 ? 1.12 : 1; g.roots(b, 2.2);
  g.limb(b, [[-s * 4, 0, 2.4], [-s * 2, -8 * h, 1.9], [s * 3, -16 * h, 1.5], [s * 5, -24 * h, 0.7]], { d: 0.9 });
  for (const [x, y, w] of [[-4, -14, 6], [10, -17, 6.4], [-1, -21, 6], [6, -26, 8]]) { g.limb(b, [[s * 2, y * h + 3, 0.8], [s * x, y * h + 1, 0.4]], { l: 0.5 }); g.leaves(c, s * x, y * h, w, 2.5); for (let i = 0; i < 6; i++) { const u = s * x + g.j(w * 0.9); g.line(tone(c, 0.3), 0.4, u, y * h - 1.6, u + g.j(0.5), y * h - 3.2); } }
}];
// slim dark flames beside old walls
PROP.cypress = [12, 42, (g, c, v) => {
  const one = (x, h, w) => { g.limb('#4b3728', [[x, 0, 1.2], [x, -5, 1]], { d: 0.5 }); const q = []; for (let i = 0; i <= 12; i++) { const f = i / 12; q.push([x - w * Math.sin(Math.PI * (0.12 + 0.88 * f)) ** 0.7 * (1 - f * 0.25) + g.j(0.5), -3 - f * (h - 3)]); } const p = [...q, ...q.map(([a, y]) => [2 * x - a, y]).reverse()].flat(); g.poly(c, p, { flat: 1 }); g.clip(p, () => { for (let i = 0; i < h * 5; i++) { const u = x + g.j(w), y = -3 - g.r() * h; g.line(tone(c, (x - u) / w * 0.36 + g.j(0.16) - 0.06), 0.8, u, y, u + (x - u) * 0.12, y - 2.6); } }); };
  for (const a of [[[0, 38, 4.4]], [[5, 26, 3.4], [-3, 35, 4]], [[0, 33, 4.8]], [[-5, 22, 3], [3, 39, 3.8]]][v]) one(...a);
}];
// what a storm has left: a hollow trunk on the ground, a broken stump, young shoots
PROP.fallen = [19, 24, (g, c, v) => {
  const b = '#5d4633', s = v % 2 ? 1 : -1;
  g.limb(b, [[-s * 13, -3, 3.4], [0, -4, 3.6], [s * 10, -4.4, 3.9]], { d: 1.6 }); g.ell('#c9a878', s * 11.4, -4.4, 2.2, 3.8, 0, { d: 0.6 }); g.ell('#2a1d15', s * 11.6, -4.2, 1.3, 2.4, 0, { flat: 1, l: 0 });
  for (let i = 0; i < 5; i++) g.line(tone(b, i % 2 ? 0.28 : -0.45), 0.5, -s * 11 + s * i * 2, -5.6 + i, s * (i * 2 - 1), -6 + i);
  g.limb(b, [[-s * 5, -6, 1.3], [-s * 7, -12, 0.9], [-s * 6, -16, 0.2]], { l: 0.6 }); for (let i = 0; i < 4; i++) g.leaves(tone2(c, -0.05), -10 + i * 5.4, -7.4 + g.j(0.6), 3.2, 1.6);
  if (v > 1) for (const [x, h] of [[-s * 11, 15], [s * 3, 12]]) { g.limb(b, [[x, 0.6, 0.7], [x + 0.6, -h, 0.3]], { l: 0.5 }); g.leaves(tone2(c, 0.1), x + 0.5, -h, 3.6, 3); }
  g.tuft(c, 15, 7);
}];
// ---------------------------------------------------------------- rocks
const MOSS = '#6f8f42';
// four silhouettes: a peak, a broad back, a split pair, a leaning horn
PROP.rock = [18, 38, (g, c, v) => {
  const o = { snow: g.snow && v % 2 === 0 ? '#f4f8fc' : 0 };
  if (v === 0) { g.crag(tone2(c, -0.1), 8, 0, 7.5, 16); g.crag(c, -2, 0.6, 11.5, 30, o); g.stone(tone2(c, 0.05), -10, 1.4, 4.6, 5); }
  else if (v === 1) { g.crag(tone2(c, -0.12), -7, 0, 8, 17, { flat: 0.4 }); g.crag(c, 3, 0.6, 12.5, 21, { flat: 0.42, pow: 0.7 }); g.stone(tone2(c, 0.06), -7, 1.6, 5.4, 4.6); g.stone(c, 11, 1.8, 3.4, 3.2); }
  else if (v === 2) { g.crag(tone2(c, -0.14), 6.4, 0, 6.6, 25, { lean: 0.12, flat: 0.2 }); g.crag(c, -5, 0.6, 8, 33, { ...o, lean: -0.05 }); g.stone(tone2(c, 0.05), 3, 1.8, 4, 3.8); }
  else { g.crag(tone2(c, -0.12), -9, 0, 5.6, 12); g.crag(c, -1, 0.6, 10, 27, { lean: 0.26, flat: 0.16 }); g.stone(tone2(c, 0.05), 9, 1.4, 5, 5.4); }
}];
// pale field stones, worn round, with grass between them
PROP.fieldstone = [17, 24, (g, c, v) => {
  for (const [x, y, w, h] of [[[-6, 0, 7, 11], [6, 0.8, 6, 7.4], [-1, 2, 4, 3.6]], [[4, 0, 9, 9.6], [-8, 1, 4.6, 5.6]], [[0, 0, 6, 15], [-9, 1, 4, 6], [8, 1.4, 5, 4.6]], [[-5, 0, 8.4, 7], [-3, -6, 6, 6], [8, 1.2, 4.4, 5.4]]][v]) g.stone(c, x, y, w, h, { moss: v % 2 ? MOSS : 0 });
  g.tuft('#7f9a3e', 14, 9);
}];
// layered stone that wind has cut into steps
PROP.mesa = [20, 36, (g, c, v) => {
  const one = (x, w, h, k) => { const q = [], n = Math.round(h / 4.4), W = []; for (let i = 0; i < n; i++) W.push(w * (1 - (i / n) * 0.42) * (i === n - 1 ? 1.02 : 0.9 + g.r() * 0.22)); for (let i = 0; i < n; i++) { const y = 1 - (i * h) / n, col = tone2(c, [0, -0.16, 0.12, -0.06][(i + k) % 4]); g.poly(col, [x - W[i], y, x - W[i] * 0.97, y - h / n - 0.4, x + W[i] * 0.95, y - h / n - 0.4, x + W[i], y], { flat: 1, l: 0.7 }); g.clip([x - W[i], y, x - W[i], y - h / n, x + W[i], y - h / n, x + W[i], y], () => { g.x.fillStyle = tone(col, -0.32); g.x.fillRect(x + W[i] * 0.34, y - h, w * 2, h * 2); g.line(tone(col, 0.34), 0.7, x - W[i], y - h / n + 0.5, x + W[i] * 0.34, y - h / n + 0.5); for (let j = 0; j < 3; j++) { const u = x + g.j(W[i]); g.line(tone(col, -0.5), 0.45, u, y, u + g.j(0.6), y - 1.6 - g.r() * 2); } }); } };
  for (const a of [[[8, 6, 15, 1], [-4, 9, 29, 0]], [[-10, 5, 11, 2], [4, 11, 19, 0]], [[-7, 5.4, 26, 1], [7, 6, 20, 0]], [[0, 10, 13, 1], [-2, 5.4, 31, 2]]][v]) one(...a);
  g.stone(tone2(c, -0.05), v % 2 ? 12 : -13, 1.4, 3.6, 3.2); g.stone(c, v % 2 ? -13 : 12, 1.8, 2.6, 2.2);
}];
// slabs of slate that have sunk aslant into the mud
PROP.slate = [18, 32, (g, c, v) => {
  for (const [x, w, h, a] of [[[7, 3.6, 17, 0.42], [-6, 4, 14, -0.3], [0, 4.6, 26, 0.1]], [[-7, 4, 22, -0.34], [3, 4.4, 17, 0.2], [10, 3, 10, 0.5]], [[-1, 5.4, 21, -0.14], [8, 3.6, 24, 0.22], [-9, 3, 10, -0.5]], [[-8, 3.4, 13, -0.2], [2, 4.6, 27, 0.3], [-3, 3.6, 12, 0.05]]][v]) g.at(x, 1, a, () => { const q = [-w, 1, -w * 0.94, -h * 0.8, -w * 0.3, -h, w * 0.5, -h * 0.88, w, -h * 0.6, w, 1]; g.poly(c, q, { flat: 1 }); g.clip(q, () => { g.x.fillStyle = tone(c, -0.36); g.x.fillRect(w * 0.2, -h, w * 2, h + 2); for (let i = 0; i < h / 3; i++) { const y = -i * 3 - g.r() * 2; g.line(tone(c, i % 2 ? 0.3 : -0.5), 0.5, -w, y, g.j(w), y - 1.2); } g.x.fillStyle = '#4c5c38'; g.x.fillRect(-w, -2.2 - g.r() * 2, w * 2, 6); }); });
  g.tuft('#5f6b42', 13, 8);
}];
// boulders of the forest under thick moss and fern
PROP.mossrock = [18, 30, (g, c, v) => {
  for (const [x, y, w, h] of [[[6, 0, 7, 10], [-4, 0.8, 9, 15]], [[-7, 0, 6, 17], [5, 0.8, 9, 11]], [[0, 0, 11, 13], [9, 1.4, 5, 6]], [[-6, 0, 8, 9], [-4, -7, 6, 8], [8, 1, 5.4, 7]]][v]) g.stone(c, x, y, w, h, { moss: '#4f7f36' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * 11, a = -Math.PI / 2 + (i - 1.5) * 0.55; g.limb(i % 2 ? '#3f7a3a' : '#5a9448', [[x, 1.6, 0.5], [x + Math.cos(a) * 3.4, 1.6 + Math.sin(a) * 4, 0.9], [x + Math.cos(a) * 6, 2 + Math.sin(a) * 4.6, 0.1]], { d: 0.3, l: 0.5 }); }
  g.tuft('#3f7a3a', 12, 6);
}];
PROP.lavarock = [16, 38, (g, c, v) => { g.crag(tone2(c, -0.25), v % 2 ? -7 : 7, 0, 7, 17, { lava: '#ffb84a' }); g.crag(tone2(c, -0.12), v % 2 ? 2 : -2, 0.6, 10.5, 28 + (v % 3) * 3, { lava: '#ffd75a', pow: 1.1 }); }];
// Teetering Peaks: heavy heads of stone on thin necks
PROP.teeter = [16, 40, (g, c, v) => { const one = (x, k) => { g.crag(tone2(c, -0.1), x, 0.4, 7.5 * k, 21 * k, { flat: 0.34, pow: 0.55 }); const q = [x - 9 * k, -20 * k, x - 10.5 * k, -24 * k, x - 6 * k, -28.6 * k, x + 3 * k, -30 * k, x + 10 * k, -26.5 * k, x + 8.6 * k, -22 * k, x + 3 * k, -18.6 * k, x - 4 * k, -18.4 * k]; g.grit = 1; g.poly(c, q, { d: 2.2, e: 1.1 }); g.grit = 0; for (let i = 0; i < 4; i++) g.line(tone(c, i % 2 ? -0.4 : 0.35), 0.5, x - 8 * k, (-22 - i * 1.7) * k, x + 7 * k, (-22.6 - i * 1.6) * k); }; if (v % 2) { one(-8, 0.5); one(2, 1); } else { one(3, 1.08); one(-9, 0.62); } }];
PROP.hedron = [20, 42, (g, c, v) => {
  if (v === 0) g.hedron(0, -5, 9.6, 33, { c, a: 0.05 });
  else if (v === 1) { g.hedron(-3.4, 2, 10.5, 27, { c, a: -0.42, seam: 0.44, lit: 0.05 }); g.crag('#6f665a', -4, 1.6, 9, 4, { flat: 0.6 }); g.hedron(9, -16, 3.4, 12, { c }); }
  else if (v === 2) { g.hedron(3, -8, 7.6, 29, { c, a: -0.06 }); g.hedron(-8.5, -4, 4.4, 16, { c, a: 0.12 }); g.hedron(10.8, -5, 2.8, 9, { c }); }
  else { g.crag('#6f665a', 0, 1, 12, 5, { flat: 0.6 }); g.hedron(1, 3, 11, 24, { c, a: 0.62, seam: 0.4, glow: 0, lit: 0 }); }
}, 1];
// islands that hang in the air, with a waterfall that never reaches the ground
PROP.skyland = [17, 42, (g, c, v) => { const m = '#6f9a4a'; g.at(0, 0, 0, () => { g.poly('#8c7a62', [-13, -27, -8, -20, -5, -12, 0, -7, 3, -14, 8, -18, 13, -27, 4, -30, -6, -30], { d: 2.4, e: 1 }); for (let i = 0; i < 8; i++) { const x = -9 + i * 2.5; g.line(tone('#8c7a62', i % 2 ? -0.45 : 0.3), 0.55, x, -25, x * 0.6, -16 + Math.abs(i - 4)); } g.leaves(m, 0, -29, 14, 3.4); g.leaves(tone2(m, 0.1), -5, -32, 5, 4); g.line('#d9f3ff', 1.7, 7, -26, 8.4, -17, 8.7, -6); g.line('#ffffff', 0.7, 7.2, -26, 8.6, -16, 8.6, -9); g.glow('#d9f3ff', 8.7, -4, 5, 0.5); }); }, 1];
PROP.ice = [15, 38, (g, c, v) => { for (const [x, w, h, l] of v % 2 ? [[7, 5, 20, 0.12], [-6, 5, 17, -0.15], [0, 7, 30, 0.03]] : [[-7, 5, 23, -0.1], [6, 5, 15, 0.2], [1, 7, 27, 0]]) g.crag(c, x, 0.6, w, h, { lean: l, snow: '#ffffff', pow: 1.2 }); }];
// pillars, an arch, a table: what the sea has left of a cliff
PROP.seastack = [20, 40, (g, c, v) => {
  const m = '#66884e';
  if (v === 0) { g.crag(tone2(c, -0.12), -8, 0.5, 5, 15, { flat: 0.5 }); g.crag(c, 3, 1, 8, 28, { flat: 0.5, pow: 0.6, moss: m }); }
  else if (v === 1) { g.crag(tone2(c, -0.08), 10, 0.6, 5.4, 19, { flat: 0.6 }); g.crag(c, -9, 0.8, 6, 20, { flat: 0.66 }); const q = [-15, -18, -13, -24, 0, -27, 13, -24.4, 15.4, -17, 10, -17.6, 4, -20, -2, -20.4, -6, -17]; g.poly(c, q, { d: 1.8, e: 0.9 }); for (let i = 0; i < 6; i++) g.leaves(m, -11 + i * 4.4, -25 - Math.sin(i * 0.62) * 1.6, 3, 1.8); }
  else if (v === 2) { g.crag(c, -4, 0.8, 7, 33, { flat: 0.34, pow: 0.7, lean: 0.06, moss: m }); g.crag(tone2(c, -0.1), 8, 0.6, 5.6, 21, { flat: 0.4, moss: m }); g.stone(tone2(c, -0.1), -13, 1, 3.4, 4); }
  else { g.crag(c, 2, 1, 14, 14, { flat: 0.74, pow: 0.6, moss: m }); g.crag(tone2(c, -0.1), -11, 0.8, 4.6, 21, { flat: 0.3 }); }
  g.stone(tone2(c, -0.14), v % 2 ? 16 : -16, 1.6, 2.4, 2); g.tuft('#7f9a6a', 13, 5);
}];
// ---------------------------------------------------------------- Innistrad
PROP.grave = [14, 28, (g, c, v) => { const slab = (x, y, w, h, a) => g.at(x, y, a, () => { const p = new Path2D(); p.moveTo(-w, 0); p.lineTo(-w, -h * 0.7); p.quadraticCurveTo(-w, -h, 0, -h); p.quadraticCurveTo(w, -h, w, -h * 0.7); p.lineTo(w, 0); p.closePath(); g.fill(c, p, { d: 1.5, e: 0.7 }); g.line(tone(c, -0.45), 0.55, -w * 0.5, -h * 0.45, w * 0.5, -h * 0.45); g.line(tone(c, -0.45), 0.55, -w * 0.5, -h * 0.3, w * 0.4, -h * 0.3); }), collar = (x, y, k) => { // the sign of Avacyn: a broken ring like a heron's collar
    g.limb(c, [[x, y, 1.6 * k], [x, y - 8 * k, 1.3 * k]], { d: 0.7 }); for (const s of [-1, 1]) g.limb(c, [[x, y - 8 * k, 1.1 * k], [x + s * 5 * k, y - 10 * k, 1.1 * k], [x + s * 5.4 * k, y - 15 * k, 1 * k], [x + s * 2 * k, y - 18 * k, 0.4 * k]], { d: 0.5 }); };
  if (v === 0) { slab(-6, 0, 3.6, 11, -0.08); slab(5.5, 1, 3.4, 9, 0.14); collar(0, -3, 0.9); g.wall(c, -3, 1, 6, 4); } else if (v === 1) { slab(-7, 0, 3.4, 9, 0.1); slab(1, 1, 4, 13, -0.05); slab(8.5, 0, 3, 8, 0.2); } else if (v === 2) { g.wall(c, -8, 0, 16, 11); g.gable(tone2(c, -0.2), 0, -10.4, 19, 7); collar(0, -16, 0.55); g.door(0, 0, 4.6, 8, '#1a1618'); slab(-11, 1.4, 2.4, 6, -0.2); } else { collar(-2, 0, 1.25); slab(8, 1, 3.2, 8, 0.16); }
  for (let i = 0; i < 9; i++) { const x = g.j(12); g.line(i % 2 ? '#5f6b42' : '#7f8a56', 0.6, x, 1.6, x + g.j(1), -1.6 - g.r() * 1.6); } }];
// cryptoliths: stones twisted by Nahiri, all pointing the same way
PROP.cryptolith = [17, 42, (g, c, v) => { const one = (x, k, s) => { g.glow('#b06bff', x + 2 * k, -14 * k, 12 * k, 0.32); g.grit = 1; g.limb(c, [[x, 1, 5 * k], [x - 3 * k, -10 * k, 4 * k], [x + 1 * k, -21 * k, 2.9 * k], [x + 9 * k * s, -28 * k, 1.5 * k], [x + 13 * k * s, -27 * k, 0.15]], { d: 1.7 * k, e: 0.7 }); g.grit = 0; for (let i = 0; i < 3; i++) g.line('#d9a6ff', 0.55, x - 2.4 * k + i * 1.6 * k, -4 * k - i * 3 * k, x - 2 * k + i * 1.7 * k, -8 * k - i * 3 * k, x - 0.8 * k + i * 1.4 * k, -9 * k - i * 3.4 * k); }; if (v % 2) { one(5, 0.55, 1); one(-4, 1, 1); } else { one(-6, 1.08, 1); one(8, 0.45, 1); } }];
// ---------------------------------------------------------------- Ravnica
// one tall crooked town house of stone after the other; k: which guild built it
PROP.house = [17, 44, (g, c, v) => { const rc = g.roof, w = 17 + (v % 2) * 4, h = 17 + (v % 3) * 4; g.wall(c, -w / 2, 0, w, h); for (let j = 0; j < Math.floor(h / 7.5); j++) for (let i = -1; i <= 1; i++) if (j || i) g.win(i * w * 0.29, -h + 7 + j * 7.4, 2.4, 4.4); g.line(tone(c, 0.35), 1, -w / 2 - 0.6, -h * 0.52, w / 2 + 0.6, -h * 0.52); g.door(0, 0, 3.6, 5.6); if (v % 2) { g.hip(rc, 0, -h, w + 1, 8.5); g.gable(rc, -3, -h, 8, 9); g.win(-3, -h - 1.4, 1.7, 3); } else { g.gable(rc, 0, -h, w + 3, 13); g.win(0, -h - 2.4, 2.2, 3.6); } g.wall(tone2(c, -0.25), w * 0.22, -h - 5, 2.8, 6, { plain: 1 }); }];
PROP.gothic = [13, 58, (g, c, v) => { const rc = g.roof, h = 32 + (v % 3) * 3, w = 11; for (const s of [-1, 1]) { g.wall(tone2(c, -0.08), s * 7.4 - 2, 0, 4, h * 0.62); g.gable(rc, s * 7.4, -h * 0.62, 5.2, 7); } g.wall(c, -w / 2, 0, w, h); g.gable(rc, 0, -h, w + 2, 17, { tip: '#d9b54a' }); for (let j = 0; j < 3; j++) { g.win(-1.9, -h + 7.5 + j * 8, 2, 5); g.win(1.9, -h + 7.5 + j * 8, 2, 5); } g.ell('#ffdf8a', 0, -h - 3.6, 1.6, 1.6, 0, { flat: 1, l: 0.6 }); g.line(tone(c, 0.4), 0.8, -w / 2 - 0.5, -h * 0.5, w / 2 + 0.5, -h * 0.5); }];
PROP.domes = [16, 48, (g, c, v) => { const h = 20 + (v % 3) * 3; g.wall(c, -11, 0, 22, h); for (let i = 0; i < 5; i++) { g.wall(tone2(c, 0.16), -10.4 + i * 4.7, 0, 1.9, h, { plain: 1 }); if (i < 4) g.win(-7.1 + i * 4.7, -h + 9, 2, 5.4); } g.wall(tone2(c, 0.12), -12.4, -h + 0.6, 24.8, 2.4, { plain: 1 }); g.dome(g.roof, 0, -h - 1.6, 8.4); for (const s of [-1, 1]) { g.wall(c, s * 10 - 1.4, -h - 1, 2.8, 8, { plain: 1 }); g.dome(g.roof, s * 10, -h - 8.4, 2.2); } g.door(0, 0, 4, 7.5, '#33405a'); }];
PROP.boiler = [17, 46, (g, c, v) => { const h = 15 + (v % 2) * 4, B = '#b9743a'; for (const [x, k] of [[-9, 30], [-4.4, 24], [8, 33]].slice(v % 2)) { g.limb(tone2(c, -0.16), [[x, 0, 2.5], [x, -k + 2, 1.9], [x, -k, 2.2]], { d: 1.1 }); g.line('#e0a060', 0.9, x - 2.2, -k + 4, x + 2.2, -k + 4); for (let i = 0; i < 4; i++) g.ell('#cfc6c2', x + 1 + i * 1.7, -k - 2.4 - i * 2.2, 1.5 + i * 0.6, 1.3 + i * 0.4, 0, { flat: 1, l: 0, a: 0.55 - i * 0.1 }); } g.wall(c, -11, 0, 22, h); g.hip(g.roof, 0, -h, 22, 6); g.ell(B, 4, -8, 5.4, 5.4, 0, { d: 1.9, e: 0.8 }); g.ell('#ffb347', 4, -8, 2.4, 2.4, 0, { l: 0.9, flat: 1, line: '#6a3a1a' }); g.limb(B, [[-1, -8, 1.2], [-6, -10, 1.2], [-6, -17, 1.2], [-1, -20, 1.1]], { d: 0.6 }); for (const [x, y] of [[-9, -5], [-5, -4]]) g.win(x, y, 2, 3.4, { on: 1, c: '#ff9a3a' }); }];
PROP.rotfarm = [16, 52, (g, c, v) => { const h = 25 + (v % 3) * 3; g.wall(c, -7, 0, 14, h); for (const s of [-1, 1]) { g.limb(c, [[s * 7, -h * 0.6, 1.2], [s * 11, -h * 0.4, 1.2], [s * 12.4, 0, 1.6]], { d: 0.6 }); g.gable(g.roof, s * 6.4, -h + 2, 4, 12); } g.gable(g.roof, 0, -h, 12, 17); for (let j = 0; j < 2; j++) for (const s of [-1, 1]) g.win(s * 3, -h + 9 + j * 8.5, 2.2, 5.8, { on: g.r() < 0.5, c: g.r() < 0.5 ? '#b9e05a' : '#1d2420' }); g.door(0, 0, 4, 7, '#1a1c18'); for (let i = 0; i < 6; i++) { const x = -8 + i * 3.1; g.line('#4f6b34', 0.9, x, -h + g.r() * 5, x + g.j(1.4), -h * 0.5 + g.j(5)); } for (const [x, y, w] of [[-7, -8, 2.8], [7.4, -13, 3.2], [-8, -1.5, 3.4]]) { g.ell('#8fae52', x, y, w, 1.4, 0, { d: 0.6 }); g.line('#d9e6a0', 0.4, x - w * 0.6, y - 0.5, x + w * 0.3, y - 0.7); } }];
PROP.rubble = [17, 40, (g, c, v) => { const m = '#5f8f3f'; if (v % 2) { g.wall(c, -12, 0.6, 5.4, 25); g.wall(c, 6.6, 0.6, 5.4, 19); const p = new Path2D(); p.moveTo(-12, -24); p.quadraticCurveTo(-4, -36, 6, -27); p.lineTo(3, -23); p.quadraticCurveTo(-3, -29, -6.6, -21); p.closePath(); g.fill(c, p, { d: 1.2 }); } else { g.wall(c, -11, 0.6, 22, 13); g.poly(c, [-11, -12, -11, -30, -7, -27, -5, -20, -1, -18, 2, -12], { d: 1.4 }); for (const x of [-7.4, 0, 6.6]) g.win(x, -2, 3.8, 8, { on: 0, c: '#2a251f' }); g.wall(c, 6.4, -12, 4.4, 9); } for (let i = 0; i < 6; i++) g.leaves(m, -11 + i * 4.6, -g.r() * 12 - 1, 3.4, 2.4); for (let i = 0; i < 5; i++) { const x = -11 + i * 2.2; g.line(tone(m, -0.2), 0.7, x, -24 + i * 2.5, x + g.j(1), -13 + g.j(3)); } }];
// ---------------------------------------------------------------- New Phyrexia
// the Fair Basilica: white porcelain blades over red sinew
PROP.porcelain = [16, 46, (g, c, v) => { const W = '#f4ece4', R = '#a8322c', s = v % 2 ? 1 : -1; for (const [x, k, d] of [[5 * s, 0.72, s], [-3 * s, 1, -s], [1 * s, 0.5, s]]) { g.limb(R, [[x, 0, 2.6 * k], [x + d * 1.5 * k, -16 * k, 1.8 * k], [x + d * 5 * k, -32 * k, 0.4]], { l: 0.6 }); g.poly(W, [x - 3.6 * k, 0.6, x - 3.4 * k + d, -14 * k, x + d * 2.4 * k, -30 * k, x + d * 8 * k, -41 * k, x + d * 5.6 * k, -28 * k, x + d * 3.4 * k + 0.5, -17 * k, x + 1 * k, -8 * k, x + 2.4 * k, 0.6], { d: 1.5, e: 0.9 }); for (let i = 0; i < 4; i++) g.line(R, 0.5, x - 2 * k + d * i * 0.6, (-5 - i * 6) * k, x + d * (1.4 + i) * k, (-7.5 - i * 6) * k); } }];
PROP.choir = [18, 48, (g, c, v) => { const W = '#efe6dd', R = '#a8322c'; for (const s of [-1, 1]) for (const [w, h] of [[13, 40], [8.5, 30]]) g.limb(s < 0 ? W : tone2(W, -0.18), [[s * w, 0.6, 2.2], [s * w * 1.08, -h * 0.5, 1.9], [s * w * 0.6, -h * 0.85, 1.2], [s * 0.6, -h, 0.2]], { d: 1, e: 0.5 }); g.poly(R, [-4.6, 0.6, -3, -14, 0, -23, 3, -14, 4.6, 0.6], { d: 1.4 }); g.poly('#d8564a', [-1.6, 0, 0, -16, 1.6, 0], { flat: 1, l: 0 }); g.poly(W, [-2, -21, 0, -30, 2, -21, 0, -18.6], { d: 0.7 }); }];
// the Surgical Bay: blue chrome that coils, with glass balls
PROP.chrome = [16, 46, (g, c, v) => { const s = v % 2 ? 1 : -1, C = '#5f86c4'; g.limb(C, [[s * 2, 0.6, 3.6], [-s * 3, -11, 2.8], [s * 2.6, -22, 2.1], [-s * 0.6, -33, 1.4], [s * 5, -40, 0.2]], { d: 1.4, e: 1 }); g.limb(tone2(C, 0.25), [[-s * 5, 0.6, 2.3], [-s * 8.4, -9, 1.7], [-s * 5, -18, 1.1], [-s * 9, -25, 0.2]], { d: 0.9, e: 0.7 }); for (const [x, y, r] of [[s * 7.6, -13, 3.4], [-s * 2.6, -26, 2.3], [s * 7, -2.6, 2.4]]) { g.ell('#8fc0ee', x, y, r, r, 0, { d: r * 0.5, e: 0.5 }); g.dot('#ffffff', x - r * 0.35, y - r * 0.4, r * 0.24); g.line(C, 0.7, x, y + r, x * 0.6, y + r + 4); } }];
PROP.tank = [16, 40, (g, c, v) => { const C = '#7f97b4'; for (const s of [-1, 1]) g.limb(C, [[s * 10, 0.6, 1.6], [s * 12, -12, 1.4], [s * 7, -25, 1.1], [0, -31, 0.6]], { d: 0.8 }); g.ell('#6fc6e0', 0, -13, 8, 11.5, 0, { d: 2.6, e: 1.2 }); g.glow('#c9f6ff', 0, -11, 9, 0.5); g.limb('#4a6a80', [[0, -8, 1.6], [1, -13, 1.9], [0, -17, 1]], { flat: 1, l: 0.5 }); for (const s of [-1, 1]) g.line('#4a6a80', 0.6, 0, -13, s * 3, -10, s * 3.4, -6); g.wall(C, -9, 0.8, 18, 3.4, { plain: 1 }); g.dot('#ffffff', -3.4, -18, 0.9); }];
// the Dross Pits: black towers like bones with green rot dripping out
PROP.dross = [16, 46, (g, c, v) => { const D = '#3a3b2a', s = v % 2 ? 1 : -1; g.glow('#b4e01e', 0, -8, 15, 0.35); g.grit = 1; g.limb(D, [[0, 1, 6], [s * 1.5, -12, 4], [-s * 1, -25, 2.8], [s * 2, -37, 0.3]], { d: 1.8, e: 0.6 }); g.grit = 0; for (let i = 0; i < 5; i++) for (const q of [-1, 1]) g.limb(tone2(D, 0.1), [[q * 3, -6 - i * 6, 1], [q * (7.5 - i * 0.6), -9 - i * 6, 0.7], [q * (9 - i * 0.8), -14 - i * 6, 0.1]], { l: 0.7 }); for (const [x, y, h] of [[-1.4, -16, 9], [1.6, -9, 7], [0, -24, 5]]) { g.ell('#d6f23a', x, y, 1.2, 1.6, 0, { flat: 1, l: 0.7, line: '#1c1d12' }); g.line('#b4e01e', 1, x, y, x + 0.2, y + h); } }];
PROP.ribs = [16, 40, (g, c, v) => { const D = '#6a6a50'; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.limb(s < 0 ? D : tone2(D, -0.24), [[s * (3 + i * 3), 1, 1.3], [s * (6 + i * 2.6), -10 - i * 5, 1.1], [s * (3 + i), -20 - i * 5, 0.7], [s * 0.4, -22 - i * 4.6, 0.1]], { l: 0.8, d: 0.6 }); g.ell('#5f7a18', 0, 0, 9, 2.4, 0, { d: 0.7 }); g.ell('#c4ea32', -1, -0.5, 6, 1.2, 0, { flat: 1, l: 0 }); }];
// the Autonomous Furnace: red ribs of iron with fire behind them
PROP.furnace = [16, 46, (g, c, v) => { const I = '#4a2a26'; g.glow('#ff5a1a', 0, -12, 17, 0.5); g.poly('#ff7a1e', [-7, 0, -5, -22, 0, -34, 5, -22, 7, 0], { flat: 1, l: 0 }); g.poly('#ffd45a', [-3, 0, -1.6, -14, 0, -24, 1.6, -14, 3, 0], { flat: 1, l: 0 }); for (let i = -3; i <= 3; i++) g.limb(i % 2 ? I : tone2(I, 0.14), [[i * 3.5, 1, 1.4], [i * 3, -14, 1.2], [i * 1.7, -27, 0.9], [i * 0.5 + (v % 2 ? 1 : -1), -39 + Math.abs(i) * 3, 0.12]], { d: 0.6, l: 0.7 }); g.limb(I, [[-11, -9, 1], [0, -7, 1.2], [11, -9, 1]], { l: 0.7 }); g.limb(I, [[-8, -20, 0.8], [0, -18, 1], [8, -20, 0.8]], { l: 0.7 }); }];
// the Tangle: trees of copper and verdigris with leaves like blades
PROP.copper = [20, 46, (g, c, v) => { const B = '#7d6a3e', G = '#5f8f72', s = v % 2 ? 1 : -1, L = []; g.roots(B, 3.4, 6); g.limb(B, [[0, 0, 3.6], [s * 3.4, -8, 2.8], [-s * 2.4, -16, 2.4], [s * 1, -24, 1.8]], { d: 1.4, e: 0.8 }); g.limb(G, [[-s * 2, -1, 1.1], [s * 0.4, -8, 1], [-s * 4, -15, 0.9], [s * 0.4, -23, 0.4]], { l: 0.7 }); for (const a of [-2.7, -1.9, -1.2, -0.4]) g.branch(B, s, -23, a, 8, 1.3, 1, {}, (x, y) => L.push([x, y])); for (const [x, y] of L) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.55, l = 4 + g.r() * 2; g.poly(i % 3 ? G : '#c98a4a', [x, y, x + Math.cos(a - 0.22) * l * 0.6, y + Math.sin(a - 0.22) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.22) * l * 0.6, y + Math.sin(a + 0.22) * l * 0.6], { d: 0.4, e: 0.3, l: 0.5 }); } }];
PROP.thorn = [16, 42, (g, c, v) => { const B = '#5a6a44'; for (const [x, s, k] of v % 2 ? [[-5, 1, 1], [6, -1, 0.7]] : [[5, -1, 1.05], [-7, 1, 0.65]]) { g.limb(B, [[x, 1, 3.2 * k], [x + s * 5 * k, -11 * k, 2.4 * k], [x - s * 2 * k, -22 * k, 1.7 * k], [x + s * 5 * k, -35 * k, 0.15]], { d: 1.2 * k, e: 0.7 }); for (let i = 0; i < 6; i++) { const f = i / 6, X = x + s * 5 * k * Math.sin(f * 5), Y = (-4 - i * 5) * k; g.limb('#c9bf96', [[X, Y, 0.9 * k], [X + (i % 2 ? 4 : -4) * k, Y - 3.4 * k, 0.1]], { l: 0.6, d: 0.3 }); } } }];
// Mirrex: broken plates of the old surface
PROP.plates = [16, 38, (g, c, v) => { for (const [x, h, a, w] of v % 2 ? [[7, 20, 0.35, 4.4], [-6, 25, -0.22, 5.4], [1, 14, 0.1, 5]] : [[-8, 17, -0.4, 4.4], [5, 29, 0.16, 5.6], [-1, 12, -0.12, 5]]) g.at(x, 1, a, () => { const q = [-w, 0, -w * 0.9, -h * 0.72, -w * 0.2, -h, w * 0.7, -h * 0.8, w, 0]; g.poly(c, q, { d: 1.4, e: 1 }); g.line(tone(c, -0.45), 0.5, -w * 0.3, -1, -w * 0.1, -h * 0.7); g.line(tone(c, -0.45), 0.5, -w * 0.7, -h * 0.4, w * 0.7, -h * 0.45); for (const j of [0.2, 0.6]) g.dot(tone(c, -0.5), w * 0.55, -h * j, 0.5); g.line('#ffd9a0', 0.4, -w * 0.85, -h * 0.7, -w * 0.2, -h * 0.97); }); }];
