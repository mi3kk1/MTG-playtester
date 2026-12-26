// Turns the drawn parts into real 16-bit sprites: whole square pixels, a few flat tones per material and one dark outline around the shape.
// A figure is drawn SS times finer than its sprite; then every sprite pixel takes the tone that covers most of it.
const SS = 2;
class Sprite extends Pen {
  constructor(x, t, walk, back, act = -1) { super(x, t, walk, back); this.act = act; this.lights = []; this.keep = []; }
  get k() { const m = this.x.getTransform(); return Math.hypot(m.b, m.d) / SS || 1; } // sprite pixels per unit
  // whole pixels of the finished sprite
  dots(c, x, y, w = 1, h = 1) {
    const q = this.x, m = q.getTransform(), X = Math.floor((m.a * x + m.c * y + m.e) / SS + 0.01), Y = Math.floor((m.b * x + m.d * y + m.f) / SS + 0.01);
    q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.fillStyle = c; q.fillRect(X * SS, Y * SS, w * SS, h * SS); this.keep.push(q.fillStyle); q.restore();
  }
  fill(c, path, o = {}) {
    const x = this.x, k = this.k;
    if (o.a != null) x.globalAlpha = Math.max(0.75, o.a);
    // a darker seam, only where the part lies over another one
    if (o.l !== 0) { x.globalCompositeOperation = 'source-atop'; x.lineWidth = (o.l && o.l < 0.6 ? 1 : 1.7) / k; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = tone(c, -0.6); x.stroke(path); x.globalCompositeOperation = 'source-over'; }
    x.fillStyle = c; x.fill(path);
    if (!o.flat) {
      const d0 = o.d ?? 0.95, e0 = o.e ?? 0.55, d = (d0 < 0.45 ? d0 * 1.4 : Math.max(1.1, d0 * k * 1.35)) / k, e = (e0 < 0.35 ? e0 : Math.max(0.85, e0 * k * 1.2)) / k;
      const side = (v, col) => { const p = new Path2D(); p.rect(-300, -300, 600, 600); p.addPath(path, new DOMMatrix([1, 0, 0, 1, v, v])); x.fillStyle = col; x.fill(p, 'evenodd'); };
      x.save(); x.clip(path); if (d0 >= 0.9) side(-d * 1.8, tone(c, -0.18)); side(-d, tone(c, -0.38)); if (d0 >= 1.3) side(-d * 0.45, tone(c, -0.54)); side(e, tone(c, 0.3)); if (d0 >= 1.3) side(e * 0.5, tone(c, 0.52)); x.restore();
    }
    if (o.a != null) x.globalAlpha = 1;
  }
  line(c, w, ...q) { const k = this.k, v = w * k; if (v < 0.48) return; super.line(c, Math.max(1.15, v) / k, ...q); }
  dot(c, x, y, r) { const v = r * this.k; if (v < 0.28) return; v < 0.85 ? this.dots(c, x, y) : super.dot(c, x, y, r); }
  eye(c, x, y, r = 0.55) { const v = r * this.k, n = v < 0.95 ? 1 : Math.round(v * 1.5); if (v < 0.95) { this.dots(tone(c, -0.62), x - 1 / this.k, y); } else super.dot(tone(c, -0.6), x, y, r * 1.8); this.dots(c, x - (n - 1) / 2 / this.k, y - (n - 1) / 2 / this.k, n, n); if (n > 1) this.dots('#fffef0', x - (n - 1) / 2 / this.k, y - (n - 1) / 2 / this.k); }
  glow(c, x, y, r, a = 0.8) { const m = this.x.getTransform(); this.lights.push([(m.a * x + m.c * y + m.e) / SS, (m.b * x + m.d * y + m.f) / SS, r * this.k * 0.8, c.slice(0, 7), a]); }
  // the trail of a swing around x, y from angle a to b: a thin crescent of loose pixels, without an outline
  smear(c, x, y, r0, r1, a, b) { const m = this.x.getTransform(), k = this.k; this.arcs = [...(this.arcs || []), [c, (m.a * x + m.c * y + m.e) / SS, (m.b * x + m.d * y + m.f) / SS, r0 * k, r1 * k, a, b]]; }
}
const palettes = new Map(), rgbOf = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const far = (a, b) => { const r = (a >> 16) - (b >> 16), g = ((a >> 8) & 255) - ((b >> 8) & 255), l = (a & 255) - (b & 255); return r * r * 0.3 + g * g * 0.55 + l * l * 0.2; };
// every sprite pixel takes the tone that covers most of its SS x SS small ones. max, gap: how many tones there may be and how far apart
// runs through all steps of a job at once
const drain = g => { for (;;) { const q = g.next(); if (q.done) return q.value; } };
function* squares(x, g, key, W, H, w4, max = 30, gap = 170) {
  const q = new Uint32Array(x.getImageData(0, 0, w4, H * SS).data.buffer), swap = v => ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255);
  let P = palettes.get(key);
  if (!P) {
    // the tones of this figure: the most common ones, no two of them too close
    const n = new Map(); let sum = 0;
    for (const v of q) if (v >>> 24 > 200) { n.set(v, (n.get(v) || 0) + 1); sum++; }
    P = { list: [], near: new Map() };
    for (const [v, c] of [...n].sort((a, b) => b[1] - a[1])) { if (c < Math.max(6, sum * 0.0009) || P.list.length >= max) break; const u = swap(v); if (P.list.every(p => far(p, u) > gap)) P.list.push(u); }
    palettes.set(key, P);
  }
  for (const c of g.keep) { const v = parseInt(c.slice(1), 16), id = swap(v); if (P.near.get(id) !== v) { P.near.set(id, v); } }
  yield;
  const near = v => { let u = P.near.get(v & 0xffffff); if (u == null) { const s = swap(v); let b = 1e9; u = s; for (const p of P.list) { const d = far(p, s); if (d < b) { b = d; u = p; } } if (P.near.size > 6000) P.near.clear(); P.near.set(v & 0xffffff, u); } return u; };
  const G = new Int32Array(W * H).fill(-1), T = new Int32Array(16), N = new Int32Array(16);
  for (let Y = 0; Y < H; Y++) { if (Y % 24 === 23) yield; for (let X = 0; X < W; X++) {
    let n = 0, full = 0;
    for (let j = 0; j < SS; j++) for (let i = 0, o = (Y * SS + j) * w4 + X * SS; i < SS; i++) { const v = q[o + i]; if (v >>> 24 < 110) continue; full++; const u = near(v); let m = 0; while (m < n && T[m] !== u) m++; if (m === n) { T[n] = u; N[n++] = 0; } N[m]++; }
    if (full < SS * SS * 0.44) continue;
    let b = 0; for (let m = 1; m < n; m++) if (N[m] > N[b]) b = m;
    G[Y * W + X] = T[b];
  } }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const y = c.getContext('2d'), im = y.createImageData(W, H), d = im.data, put = (i, v, a) => { d[i * 4] = v >> 16; d[i * 4 + 1] = (v >> 8) & 255; d[i * 4 + 2] = v & 255; d[i * 4 + 3] = a; };
  return { G, c, put, d, y, im };
}
// the shape and a dark line around it, tinted by what it surrounds
function ink(G, W, H, put) {
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const i = Y * W + X, v = G[i];
    if (v >= 0) { put(i, v, 255); continue; }
    const a = X && G[i - 1] >= 0 ? G[i - 1] : X < W - 1 && G[i + 1] >= 0 ? G[i + 1] : Y && G[i - W] >= 0 ? G[i - W] : Y < H - 1 && G[i + W] >= 0 ? G[i + W] : -1;
    if (a >= 0) put(i, (Math.round((a >> 16) * 0.2 + 14) << 16) | (Math.round(((a >> 8) & 255) * 0.18 + 14) << 8) | Math.round((a & 255) * 0.2 + 32), 255);
  }
}
