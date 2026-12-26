// The puppet maker: figures are drawn from moving parts (limbs, tentacles, wings), each part with light, shade and an outline.
// Units are map pixels. 0,0 is the ground between the feet, up is negative. t runs from 0 to 1 and starts again, so every motion must fit into one round.
const TAU = Math.PI * 2, tones = new Map();
function tone(c, f) {
  const k = c + f;
  let v = tones.get(k);
  if (!v) {
    const n = parseInt(c.slice(1, 7), 16), g = q => Math.max(0, Math.min(255, Math.round(f < 0 ? q * (1 + f) : q + (255 - q) * f)));
    // shade leans to blue, light leans to yellow
    v = `rgb(${g(n >> 16)},${g((n >> 8) & 255)},${Math.min(255, g(n & 255) + (f < 0 ? Math.round(-f * 14) : 0))})`;
    tones.set(k, v);
  }
  return v;
}
class Pen {
  constructor(x, t, walk, back) { this.x = x; this.t = t; this.w = walk; this.back = back; }
  // a wave: n whole rounds per loop, shifted by p
  s(p = 0, n = 1) { return Math.sin((this.t * n + p) * TAU) * (this.walk ? 1 : 1.35); }
  at(x, y, a, f, k = 1) { const c = this.x; c.save(); c.translate(x, y); if (a) c.rotate(a); if (k !== 1) c.scale(k, Math.abs(k)); f(); c.restore(); }
  fill(c, path, o = {}) {
    const x = this.x;
    if (o.a != null) x.globalAlpha = o.a;
    if (o.l !== 0) { x.lineWidth = o.l ?? 0.95; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = o.line || tone(c, -0.72); x.stroke(path); }
    x.fillStyle = c;
    x.fill(path);
    if (!o.flat) {
      const e = o.e ?? 0.55, d = o.d ?? 0.95, side = (dx, col) => { const p = new Path2D(); p.rect(-300, -300, 600, 600); p.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dx])); x.fillStyle = col; x.fill(p, 'evenodd'); };
      x.save(); x.clip(path); side(-d, tone(c, -0.36)); side(e, tone(c, 0.34)); x.restore();
    }
    if (o.a != null) x.globalAlpha = 1;
  }
  ell(c, x, y, rx, ry = rx, a = 0, o) { const p = new Track(); p.ellipse(x, y, rx, ry, a, 0, TAU); this.fill(c, p, o); }
  // q: x,y,x,y…; soft: round corners
  poly(c, q, o = {}) {
    const p = new Track(), n = q.length / 2, X = i => q[(i % n) * 2], Y = i => q[(i % n) * 2 + 1];
    if (o.soft) { p.moveTo((X(0) + X(n - 1)) / 2, (Y(0) + Y(n - 1)) / 2); for (let i = 0; i < n; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); }
    else for (let i = 0; i < n; i++) i ? p.lineTo(X(i), Y(i)) : p.moveTo(X(0), Y(0));
    p.closePath();
    this.fill(c, p, o);
    if (this.grit && !o.flat) {
      // muscle and folds, always in the same places
      let x0 = 99, x1 = -99, y0 = 99, y1 = -99; for (let i = 0; i < n; i++) { x0 = Math.min(x0, X(i)); x1 = Math.max(x1, X(i)); y0 = Math.min(y0, Y(i)); y1 = Math.max(y1, Y(i)); }
      const w = x1 - x0, h = y1 - y0, x = this.x; if (w * h < 60) return;
      x.save(); x.clip(p); x.lineWidth = 0.45; x.lineCap = 'round';
      for (let i = 0; i < Math.min(26, w * h / 14); i++) { const u = (i * 0.618 + 0.13) % 1, v = (i * 0.383 + 0.07) % 1, a = x0 + u * w, b = y0 + v * h, d = (u - 0.5) * 2; x.strokeStyle = tone(c, i % 3 ? -0.34 : 0.3); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + d * 1.2, b + 1.2, a + d * 1.5, b + 2.6 + (i % 4) * 0.5); x.stroke(); }
      x.restore();
    }
  }
  // a tube through points [x, y, radius]
  limb(c, P, o) {
    const S = [], n = P.length - 1, sub = n > 5 ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const a = P[i ? i - 1 : 0], b = P[i], d = P[i + 1], e = P[i + 2 > n ? n : i + 2];
      for (let j = 0; j < sub; j++) { const u = j / sub, v = u * u, w = v * u, f = k => 0.5 * (2 * b[k] + (d[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * v + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * w); S.push([f(0), f(1), b[2] + (d[2] - b[2]) * u]); }
    }
    S.push(P[n]);
    const L = [], R = [], m = S.length - 1;
    for (let i = 0; i <= m; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(m, i + 1)], g = Math.atan2(b[1] - a[1], b[0] - a[0]), sx = -Math.sin(g) * S[i][2], sy = Math.cos(g) * S[i][2]; L.push([S[i][0] + sx, S[i][1] + sy]); R.push([S[i][0] - sx, S[i][1] - sy]); if (!i) S.a = g; if (i === m) S.z = g; }
    const p = new Track();
    p.moveTo(...L[0]);
    for (const q of L) p.lineTo(...q);
    p.arc(S[m][0], S[m][1], Math.max(0.05, S[m][2]), S.z + Math.PI / 2, S.z - Math.PI / 2, true);
    for (const q of R.reverse()) p.lineTo(...q);
    p.arc(S[0][0], S[0][1], Math.max(0.05, S[0][2]), S.a - Math.PI / 2, S.a + Math.PI / 2, true);
    p.closePath();
    this.fill(c, p, o);
    // folds of skin across the tube
    if (this.grit && !o?.flat) {
      const x = this.x; let run = 0; x.lineCap = 'round';
      for (let i = 1; i < m; i++) { const r = S[i][2]; run += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); if (r < 0.55 || run < Math.max(1.5, r * 0.8)) continue; run = 0; const [lx, ly] = L[i], cx = S[i][0], cy = S[i][1], dx = S[i + 1][0] - cx, dy = S[i + 1][1] - cy, e = Math.hypot(dx, dy) || 1, q = i % 2 ? 0.15 : -0.25; x.strokeStyle = tone(c, i % 3 ? -0.42 : 0.42); x.lineWidth = 0.42; x.beginPath(); x.moveTo(cx + (lx - cx) * 0.9, cy + (ly - cy) * 0.9); x.quadraticCurveTo(cx + (lx - cx) * 0.4 + (dx / e) * r * 0.6, cy + (ly - cy) * 0.4 + (dy / e) * r * 0.6, cx + (lx - cx) * q, cy + (ly - cy) * q); x.stroke(); }
    }
  }
  // a tentacle: starts at x,y in direction a; curl bends it, amp lets it swing. Gives back where it ends
  tent(c, x, y, a, len, r0, r1, o = {}) {
    const n = o.n || 8, P = [[x, y, r0]], st = len / n;
    let g = a;
    for (let i = 1; i <= n; i++) { g += (o.curl || 0) / n + this.s((o.ph || 0) - i * 0.11, o.sp || 1) * (o.amp ?? 0.9) / n * (0.5 + i / n); x += Math.cos(g) * st; y += Math.sin(g) * st; P.push([x, y, r0 + (r1 - r0) * (i / n)]); }
    this.limb(c, P, o);
    if (o.spot) for (let i = 1; i < n; i++) this.dot(o.spot, P[i][0], P[i][1], P[i][2] * 0.42);
    return [x, y, g];
  }
  dot(c, x, y, r) { const q = this.x; q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); }
  line(c, w, ...q) { const x = this.x; x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.stroke(); }
  // light around a point
  glow(c, x, y, r, a = 0.8) { const q = this.x, g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, c.slice(0, 7) + '00'); q.globalAlpha = a; q.fillStyle = g; q.fillRect(x - r, y - r, 2 * r, 2 * r); q.globalAlpha = 1; }
  eye(c, x, y, r = 0.55) { this.dot(tone(c, -0.5), x, y, r * 1.6); this.dot(c, x, y, r); }
  flame(x, y, k = 1, c = '#ff7a1a', c2 = '#ffe14a') {
    for (const [q, s, p] of [[c, 1, 0], [c2, 0.55, 0.3]]) { const u = this.s(p, 2) * 0.7 * k; this.poly(q, [x - 1.9 * k * s, y, x - 1.7 * k * s, y - 2.4 * k * s, x + u * 0.5, y - 6.2 * k * s, x + 0.5 * k * s, y - 3.4 * k * s, x + 1.5 * k * s + u, y - 4.6 * k * s, x + 2 * k * s, y - 1.2 * k * s, x + 1.2 * k * s, y + 0.6 * k * s], { soft: 1, l: 0, flat: 1 }); }
  }
  bolt(c, x, y, x2, y2, p = 0) { const q = [x, y], k = Math.floor((this.t + p) * 8); for (let i = 1; i < 5; i++) q.push(x + (x2 - x) * i / 5 + Math.sin(k * 7 + i * 5) * 1.3, y + (y2 - y) * i / 5 + Math.cos(k * 5 + i * 9) * 1.3); q.push(x2, y2); this.line(c, 1, ...q); this.line('#ffffff', 0.4, ...q); }
  // a claw or hand at the end of an arm
  claw(c, x, y, a, r = 1.6, n = 3, nail) {
    this.ell(c, x, y, r * 0.62, r * 0.55, a, { d: 0.5 });
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2, g = a + o * 0.5, h = g - o * 0.32 + this.s(i * 0.13 + 0.1) * 0.12, X = x + Math.cos(g) * r * 1.15, Y = y + Math.sin(g) * r * 1.15, ex = X + Math.cos(h) * r * 1.25, ey = Y + Math.sin(h) * r * 1.25;
      this.limb(c, [[x + Math.cos(g) * r * 0.3, y + Math.sin(g) * r * 0.3, r * 0.3], [X, Y, r * 0.27], [ex, ey, 0.05]], { flat: 1, l: 0.8 });
      this.line(nail || tone(c, 0.5), 0.45, X + (ex - X) * 0.45, Y + (ey - Y) * 0.45, ex, ey);
    }
  }
  // feathers from a shoulder, drawn for the right side; open 0..1
  feathers(x, y, side, c, o = {}) {
    const n = o.n || 8, sp = o.span || 15, op = o.open ?? 0.6, c2 = o.c2 || tone2(c, -0.14);
    this.at(x, y, 0, () => {
      const up = -0.3 - op * 0.85, bx = Math.cos(up) * sp * 0.5, by = Math.sin(up) * sp * 0.5;
      for (let i = n - 1; i >= 0; i--) { const f = i / (n - 1), a = up + 0.25 + (1 - f) * (1.75 - op * 0.35), L = sp * (0.55 + 0.45 * f), sx = bx * f, sy = by * f; this.limb(i % 2 ? c2 : c, [[sx, sy, 0.9], [sx + Math.cos(a) * L * 0.55, sy + Math.sin(a) * L * 0.55, 1.35], [sx + Math.cos(a) * L, sy + Math.sin(a) * L + 0.6, 0.3]], { e: 0.3, d: 0.4, l: 0.7 }); if (o.tip) this.line(o.tip, 0.9, sx + Math.cos(a) * L * 0.78, sy + Math.sin(a) * L * 0.78, sx + Math.cos(a) * L * 0.96, sy + Math.sin(a) * L * 0.96 + 0.5); }
      for (let i = n - 2; i >= 0; i--) { const f = i / (n - 2), a = up + 0.5 + (1 - f) * 1.4, L = sp * 0.36, sx = bx * f, sy = by * f; this.limb(c, [[sx, sy, 0.9], [sx + Math.cos(a) * L, sy + Math.sin(a) * L, 0.5]], { e: 0.3, d: 0.3, l: 0.55 }); }
      this.limb(o.arm || c, [[0, 0, 1.3], [bx * 0.6, by * 0.75, 1.2], [bx, by, 0.8]], { e: 0.4 });
    }, side);
  }
  // skin between fingers
  bat(x, y, side, c, o = {}) {
    const sp = o.span || 15, op = o.open ?? 0.6, bone = o.bone || tone2(c, 0.2), n = o.n || 4;
    this.at(x, y, 0, () => {
      const a0 = -0.35 - op * 0.9, ex = Math.cos(a0) * sp * 0.52, ey = Math.sin(a0) * sp * 0.52, F = [];
      for (let i = 0; i < n; i++) { const f = i / (n - 1), a = a0 + 0.28 + f * (1.55 - op * 0.25), L = sp * (0.72 - f * 0.18); F.push([ex + Math.cos(a) * L, ey + Math.sin(a) * L]); }
      const p = new Track(); p.moveTo(0, 0); p.lineTo(ex, ey); p.lineTo(...F[0]);
      for (let i = 1; i <= n; i++) { const a = F[i - 1], b = F[i] || [0, 5]; p.quadraticCurveTo((a[0] + b[0]) / 2 * 0.82 + ex * 0.18, (a[1] + b[1]) / 2 * 0.86 + ey * 0.14, ...b); }
      p.closePath();
      this.fill(c, p, { e: 0.8, d: 1.3, a: o.a });
      for (const f of F) this.line(tone(bone, -0.35), 0.75, ex, ey, ...f);
      this.limb(bone, [[0, 0, 1.2], [ex * 0.55, ey * 0.62, 1], [ex, ey, 0.7]], { e: 0.4 });
      this.limb(bone, [[ex, ey, 0.6], [ex + 0.6, ey - 2, 0.1]], { flat: 1 });
    }, side);
  }
  gauze(x, y, side, c, o = {}) { const sp = o.span || 14, f = o.flap || 0; this.at(x, y, 0, () => { for (const [a, L, r] of [[-0.75 - f, sp, 2.6], [0.05 - f * 0.5, sp * 0.75, 2.1]]) this.at(0, 0, a, () => { this.ell(c, L / 2, 0, L / 2, r, 0, { a: o.a ?? 0.62, e: 0.3, d: 0.3, l: 0.6 }); this.line(tone(c, -0.5), 0.35, 0, 0, L * 0.9, 0); this.line(tone(c, -0.5), 0.3, L * 0.3, 0, L * 0.7, r * 0.6); this.line(tone(c, -0.5), 0.3, L * 0.3, 0, L * 0.7, -r * 0.6); }); }, side); }
}
const tone2 = (c, f) => '#' + tone(c, f).match(/\d+/g).map(v => (+v).toString(16).padStart(2, '0')).join('');
