// What the inside of a ruin, a castle or a vault looks like: every world has five building styles, one for each colour of the land.
// Used by the renderer of world.js. Nothing in here blocks the way or changes a floor plan.
const HALLS = (() => {
  const T = 16, WALL = 6;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const css = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  // f floor, w wall: [kind, colour]; a: the colour of cloth and inlays, l: the colour of the light, on: what hangs on walls, by: what stands along them, at: what lies around
  const S_ = (f, w, a, l, on, by, at) => ({ f: f.split(' '), w: w.split(' '), a, l, on: on.split(' '), by: by.split(' '), at: at.split(' ') });
  const SKIN = {
    s: {
      W: S_('checker #a3937a', 'arch #b7a588', '#b8862e', '#ffd894', 'banner window banner shield', 'statue brazier urn', 'crack leaf'),
      U: S_('flag #587890', 'block #5f829c', '#2f8fc0', '#8fe6ff', 'chain moss window', 'urn crystal statue', 'puddle puddle moss'),
      B: S_('brick #5c5268', 'skull #6b6078', '#6a3a94', '#d0a4ff', 'skulls candles chain', 'coffin candelabra bones', 'bone bone crack'),
      R: S_('slab #6a4a40', 'rough #7d5240', '#b4381e', '#ffa050', 'vein chain banner', 'brazier crates anvil', 'ember crack'),
      G: S_('dirt #5c5a3e', 'root #64704a', '#3f8a3a', '#c8f58a', 'vine vine mushroom', 'stump mushrooms urn', 'moss leaf bone')
    },
    z: {
      W: S_('slab #a0988c', 'hedron #94a0ae', '#4aa8c8', '#a8f0ff', 'sigil vine', 'shard statue urn', 'crack leaf'),
      U: S_('slab #50788a', 'hedron #54869a', '#2fa0b8', '#7ff0e8', 'sigil moss vine', 'shard crystal urn', 'puddle puddle moss'),
      B: S_('flag #5a5662', 'hedron #625e72', '#8a4ac0', '#d8a8ff', 'sigil skulls chain', 'shard candelabra bones', 'bone crack'),
      R: S_('slab #784a3a', 'hedron #855644', '#d0602a', '#ffab5a', 'sigil vein', 'shard brazier crates', 'ember crack'),
      G: S_('dirt #586240', 'root #5f7050', '#4aa070', '#a8ffcc', 'vine sigil vine', 'shard stump mushrooms', 'moss leaf')
    },
    r: {
      W: S_('checker #b0a488', 'arch #b8ab90', '#3f6fc0', '#ffe4a8', 'banner window shield', 'statue candelabra shelf', 'crack paper'),
      U: S_('tile #5c6c88', 'arch #64759a', '#2f7fd0', '#9cd8ff', 'window banner candles', 'shelf shelf crystal', 'paper paper puddle'),
      B: S_('cobble #565e4c', 'brick #5f6852', '#5a8a3a', '#b4f08a', 'pipes moss chain', 'crates mushrooms urn', 'puddle moss bone'),
      R: S_('grate #755242', 'pipe #8a5c44', '#c8402a', '#ffb458', 'gauge pipes banner', 'vat crates anvil', 'ember cog'),
      G: S_('cobble #6a7856', 'arch #7f8c68', '#5a9a3a', '#ecffa8', 'vine window vine', 'planter statue urn', 'leaf moss')
    },
    i: {
      W: S_('checker #8a8476', 'gothic #938d80', '#a09060', '#ffdf9c', 'window candles banner', 'candelabra statue pews', 'crack paper'),
      U: S_('plank #62605a', 'block #5e6c74', '#3f9088', '#a4f4e4', 'chain moss candles', 'crates urn bones', 'puddle puddle moss'),
      B: S_('brick #54495a', 'gothic #5f5164', '#8a2a48', '#ffa090', 'skulls candles window', 'coffin candelabra bones', 'bone crack'),
      R: S_('tile #6c4038', 'gothic #744840', '#a8202c', '#ffa060', 'banner candles window', 'candelabra coffin statue', 'crack paper'),
      G: S_('dirt #56553f', 'root #626750', '#8a7a30', '#ffcc78', 'vine mushroom skulls', 'stump bones mushrooms', 'leaf moss bone')
    },
    p: {
      W: S_('plate #c2b7ad', 'porcelain #d4c9c0', '#b02a24', '#ffd8cc', 'seam window banner', 'spike statue vat', 'oil crack'),
      U: S_('plate #6c8092', 'plate #7a92a8', '#2f8fb0', '#a4ecff', 'gauge pipes window', 'vat vat crystal', 'cog oil'),
      B: S_('flesh #4c4a44', 'rib #5d594e', '#5a8a2a', '#c0f47c', 'oilrun chain rib', 'vat bones spike', 'oil oil bone'),
      R: S_('grate #684438', 'pipe #7c4e3e', '#d04a18', '#ff9444', 'pipes vein gauge', 'anvil brazier vat', 'ember cog'),
      G: S_('plate #5c6b4c', 'rib #687c56', '#7aa02a', '#d4ff90', 'oilrun vine pipes', 'spike mushrooms vat', 'oil moss cog')
    }
  };
  const MOTE = { ember: ['#ffb060', 6, -16], leaf: ['#d8f0a0', 7, 5], puddle: ['#c8f4ff', 2, -7], bone: ['#cfc6e0', 4, -4], oil: ['#c8d0a0', -3, 8] };
  const skinOf = (id, c) => { const q = (SKIN[id] || SKIN.s)[c] || SKIN.s.W; return (q.done ??= make(q)); };
  function make(q) {
    // four shades of a stone: joint, shadow, stone, light. Shadows turn cold, light takes the colour of the lamps
    const four = h => { const b = rgb(h); return [mix(b, [14, 10, 26], 0.68), mix(b, [26, 20, 50], 0.36), b, mix(b, mix(rgb(q.l), [255, 255, 255], 0.35), 0.3)]; };
    return { ...q, F: four(q.f[1]), L: four(q.w[1]), A: rgb(q.a), G: rgb(q.l), fl: css(mix(rgb(q.l), rgb(q.a), 0.35)), veil: mix([5, 4, 14], rgb(q.a), 0.05).map(Math.round).join(), void: mix(mix(rgb(q.w[1]), [10, 9, 22], 0.86), rgb(q.a), 0.03), mote: MOTE[q.at.find(k => MOTE[k])] || ['#fff0d0', 5, -5] };
  }
  const ramp = (R, v) => { v = Math.max(0, Math.min(2.999, v * 3)); const i = v | 0; return mix(R[i], R[i + 1], v - i); };
  const h2 = (a, b) => { const n = Math.imul(Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) ^ 0x5bd1e995, 1274126177); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  const m_ = (a, n) => ((a % n) + n) % n, fl = Math.floor;
  // brightness 0..1 of a floor at a pixel; more than 1: a glow in the colour of the light
  const stone = (px, py, w, h, tone, n) => (px === 0 || py === 0 ? 0.03 : px === 1 || py === 1 ? tone + 0.2 : px === w - 1 || py === h - 1 ? tone - 0.17 : tone + n * 0.12);
  const FLOOR = {
    flag: (X, Y, n) => { const c = fl(X / 16), y = Y + (m_(c, 2) ? 8 : 0); return stone(m_(X, 16), m_(y, 16), 16, 16, 0.42 + h2(c, fl(y / 16)) * 0.16, n); },
    slab: (X, Y, n) => { const r = fl(Y / 20), x = X + h2(r, 5) * 40, w = 28; return stone(fl(m_(x, w)), m_(Y, 20), w, 20, 0.42 + h2(fl(x / w), r) * 0.17, n); },
    tile: (X, Y, n) => { const a = fl(X / 8), b = fl(Y / 8), d = m_(a, 4) === 0 && m_(b, 4) === 0; return stone(m_(X, 8), m_(Y, 8), 8, 8, d ? 0.72 : 0.4 + h2(a, b) * 0.14, n); },
    checker: (X, Y, n) => { const a = fl(X / 16), b = fl(Y / 16), x = m_(X, 16), y = m_(Y, 16), k = m_(a + b, 2), e = x + y; return stone(x, y, 16, 16, (k ? 0.6 : 0.34) + (e > 11 && e < 14 ? 0.08 : 0), n); },
    brick: (X, Y, n) => { const r = fl(Y / 6), x = X + (m_(r, 2) ? 6 : 0); return stone(m_(x, 12), m_(Y, 6), 12, 6, 0.38 + h2(fl(x / 12), r) * 0.2, n); },
    cobble: (X, Y, n) => { let d1 = 99, d2 = 99, c = 0; const a = fl(X / 7), b = fl(Y / 6); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = Math.hypot(X - (a + i + 0.2 + h2(a + i, b + j) * 0.6) * 7, (Y - (b + j + 0.2 + h2(b + j, a + i + 9) * 0.6) * 6) * 1.15); if (d < d1) { d2 = d1; d1 = d; c = h2(a + i + 3, b + j); } else if (d < d2) d2 = d; } return d2 - d1 < 1 ? 0.06 : 0.36 + c * 0.2 + (d1 < 2 ? 0.1 : 0) + n * 0.06; },
    dirt: (X, Y, n, nz) => 0.3 + nz.fbm(X / 15, Y / 12) * 0.34 + n * 0.1 + (h2(X, Y) > 0.985 ? 0.25 : h2(X, Y) < 0.02 ? -0.16 : 0),
    plank: (X, Y, n) => { const r = fl(Y / 7), x = X + fl(h2(r, 2) * 46), p = m_(x, 46), y = m_(Y, 7); return y === 0 || p === 0 ? 0.04 : (p === 2 || p === 44) && y === 3 ? 0.12 : 0.36 + h2(fl(x / 46), r) * 0.2 + (y === 1 ? 0.12 : 0) + Math.sin(p / 5 + n * 4 + r) * 0.05; },
    plate: (X, Y, n) => { const x = m_(X, 24), y = m_(Y, 24), a = fl(X / 24), b = fl(Y / 24), rv = (x === 3 || x === 21) && (y === 3 || y === 21); return rv ? 0.85 : stone(x, y, 24, 24, 0.44 + h2(a, b) * 0.1 + (m_(x - y, 24) < 3 ? 0.07 : 0), n * 0.6); },
    grate: (X, Y, n) => { const a = fl(X / 16), b = fl(Y / 16), x = m_(X, 16), y = m_(Y, 16); if (h2(a, b) < 0.2 && x > 1 && x < 15 && y > 1 && y < 15) return m_(x, 4) < 2 ? 0.55 - (m_(x, 4) ? 0.2 : 0) : 1.12 + (h2(a, b + 7) > 0.4 ? -1.1 : 0); return stone(x, y, 16, 16, 0.4 + h2(a, b) * 0.12, n); },
    flesh: (X, Y, n, nz) => { const v = nz.fbm(X / 13, Y / 11), e = Math.abs(v - 0.5); return e < 0.035 ? 0.12 : e < 0.07 ? 0.66 : 0.36 + v * 0.18 + n * 0.08; }
  };
  // a face: x along the wall, y from the top, H its height (16 or 32)
  const row = (X, y, w, h, n) => { const r = fl(y / h), x = X + (m_(r, 2) ? w >> 1 : 0); return stone(m_(x, w), m_(y, h), w, h, 0.44 + h2(fl(x / w), r) * 0.15, n); };
  const FACE = {
    brick: (X, y, H, n) => row(X, y, 10, 5, n),
    skull: (X, y, H, n) => row(X, y, 12, 6, n),
    block: (X, y, H, n) => row(X, y, 20, 8, n),
    rough: (X, y, H, n, nz) => 0.24 + nz(X / 5, y / 13) * 0.5 + n * 0.1 - (nz(X / 2.4, y / 9) > 0.78 ? 0.26 : 0),
    root: (X, y, H, n, nz) => { const e = Math.abs(nz(X / 7 + Math.sin(y / 5) * 0.18, y / 60) - 0.5); return e < 0.05 ? 0.72 : e < 0.09 ? 0.16 : 0.26 + nz(X / 6, y / 6) * 0.32 + n * 0.08; },
    hedron: (X, y, H, n) => { const a = fl(X / 32), x = m_(X, 32), yy = y - (H - 16) / 2, d = Math.abs(x - 15.5) + Math.abs(yy - 8), k = h2(a, 3); if (k > 0.35 && d < 13 && m_(d, 5) < 1.4 && !(x > 12 && x < 19 && m_(fl(d / 5), 2))) return k > 0.68 ? 1.06 : 0.14; return stone(x, m_(y, 16), 32, 16, 0.46 + k * 0.1 + (x - y > 18 ? -0.07 : 0.03), n); },
    arch: (X, y, H, n) => { const x = m_(X, 32) - 15.5, r = 10, top = H - (H > 16 ? 12 : 4), Y = H - y, inA = Math.abs(x) < r && (Y < top || Math.hypot(x, Y - top) < r), edge = Math.abs(x) < r + 2 && (Y < top || Math.hypot(x, Y - top) < r + 2); return inA ? 0.16 + n * 0.06 + (y % 6 === 0 ? -0.05 : 0) : edge ? (x < 0 ? 0.78 : 0.6) : row(X, y, 16, 8, n); },
    gothic: (X, y, H, n) => { const x = m_(X, 24) - 11.5, Y = H - y, w = 8 * Math.min(1, Math.max(0, (H - 3 - Y) / (H > 16 ? 13 : 9))) ** 0.6; return Math.abs(x) < w - 1 ? 0.13 + n * 0.05 : Math.abs(x) < w + 1 && Y < H - 2 ? (x < 0 ? 0.8 : 0.58) : Math.abs(x) > 10 ? (x < 0 ? 0.62 : 0.4) : row(X, y, 12, 6, n); },
    plate: (X, y, H, n) => { const x = m_(X, 20), Y = m_(y, 16); return (x === 3 || x === 17) && (Y === 3 || Y === 12) ? 0.88 : stone(x, Y, 20, 16, 0.46 + h2(fl(X / 20), fl(y / 16)) * 0.1, n * 0.5); },
    porcelain: (X, y, H, n) => { const x = m_(X, 32), c = Math.sin((y / H) * 3.1) * 6 + 4, e = Math.abs(Math.abs(x - 15.5) - c - 4); return e < 0.7 ? 0.1 : e < 1.8 ? 0.84 : 0.54 + n * 0.05 + (Math.abs(x - 15.5) < c + 4 ? 0.14 - y / H * 0.16 : 0); },
    pipe: (X, y, H, n) => { const k = m_(y, 16), r = k > 3 && k < 10; if (!r) return row(X, y, 10, 5, n) * 0.62; const j = m_(X + fl(y / 16) * 13, 30); return (j < 3 ? 0.18 : 0) + [0.2, 0.62, 0.9, 0.62, 0.42, 0.26][k - 4]; },
    rib: (X, y, H, n) => { const x = m_(X + Math.sin(y / 6) * 1.6, 11), v = x < 1 ? 0.3 : x < 3 ? 0.74 : x < 5 ? 0.56 : x < 6.5 ? 0.32 : 0.1; return v + n * 0.07; }
  };
  // ---------- what hangs, stands and lies around ----------
  function furnish(w, id, var_) {
    if (w.halls_) return w.halls_;
    const N = w.N, A = w.ter, at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? WALL : A[y * N + x]), q = skinOf(id, 'WUBRG'[w.bio[0]]), on = [], by = [], lie = [], lamps = [], pillars = new Set(), busy = [...w.sites, ...w.chests, ...w.events, ...(w.spots || [])];
    const face = (x, y) => at(x, y) === WALL && at(x, y + 1) !== WALL, tall = (x, y) => at(x, y - 1) === WALL && at(x, y - 2) === WALL, torch = new Set((w.torches || []).map(([a, b]) => a + ',' + b));
    const free = (x, y, d = 1.6) => !busy.some(k => Math.abs(k.x - x) <= d + (k.type ? 1 : 0) && Math.abs(k.y - y) < 2.2);
    for (let y = 30; y < 92; y++) for (let x = 30; x < 98; x++) {
      const v = var_[y * N + x];
      if (at(x, y) === WALL && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => at(x + a, y + b) !== WALL)) { pillars.add(x + ',' + y); continue; }
      if (face(x, y) && face(x - 1, y) && face(x + 1, y) && ![-1, 0, 1].some(d => torch.has(x + d + ',' + y)) && (x * 5 + y * 3) % 4 === 0 && v < 215) {
        const k = q.on[v % q.on.length]; on.push({ x, y, k, v, tall: tall(x, y) });
        if (/candles|window|sigil|mushroom|vein/.test(k)) lamps.push([x + 0.5, y + 0.6, k === 'candles' ? 2 : 1.7, 0.5]);
      } else if (!at(x, y) && v < 34 && free(x, y, 0.6)) lie.push({ x, y, k: q.at[v % q.at.length], v });
    }
    const rugs = [];
    w.rooms.forEach((r, i) => {
      const h = h2(r.x * 7 + i, r.y), last = w.boss && Math.abs(w.boss.x - r.cx) < 1 && Math.abs(w.boss.y - r.cy) < 1;
      if (last) rugs.push({ r, k: 'long' }); else if (r.w > 6 && h < 0.34) rugs.push({ r, k: 'rug' }); else if (r.w > 6 && r.h > 5 && h < 0.62) { rugs.push({ r, k: 'ring' }); lamps.push([r.cx + 0.5, r.cy + 0.5, 2.6, 0.28]); }
      // furniture in the corners at the back of a room, away from chests and stairs
      for (const [x, s] of [[r.x, 0], [r.x + r.w - 1, 1], ...(r.w > 7 ? [[r.x + 2, 2], [r.x + r.w - 3, 3]] : [])]) {
        if (h2(x * 3 + s, r.y * 5 + i) > (s > 1 ? 0.4 : 0.8) || !face(x, r.y - 1) || at(x, r.y) || !free(x, r.y)) continue;
        const k = q.by[fl(h2(x, r.y + 11) * q.by.length)];
        by.push({ x: x + 0.5, y: r.y + 0.72, k, flip: s % 2 });
        if (/brazier|candelabra|crystal|shard|vat|mushrooms/.test(k)) lamps.push([x + 0.5, r.y + 0.1, k === 'brazier' ? 3 : 2.3, 0.6]);
      }
    });
    return (w.halls_ = { q, on, by, lie, lamps, pillars, rugs });
  }
  // the ground of one piece of a floor, 256 x 256 pixels
  function* paint(w, id, var_, nz, x, D, im, cx, cy, S) {
    const H = furnish(w, id, var_), { q, pillars } = H, N = w.N, at = (a, b) => (a < 0 || b < 0 || a >= N || b >= N ? WALL : w.ter[b * N + a]), F = FLOOR[q.f[0]], E = FACE[q.w[0]];
    for (let j = 0; j < S; j++) {
      if (j % 32 === 31) yield;
      for (let i = 0; i < S; i++) {
        const X = cx * S + i, Y = cy * S + j, tx = fl(X / T), ty = fl(Y / T), px = X - tx * T, py = Y - ty * T, n = nz(X / 2.1, Y / 2.1) - 0.5;
        let col, pil = pillars.has(tx + ',' + ty);
        if (at(tx, ty) === WALL && !pil) {
          const d = at(tx, ty + 1) !== WALL ? 1 : at(tx, ty + 2) !== WALL && !pillars.has(tx + ',' + (ty + 1)) && at(tx, ty - 1) === WALL ? 2 : 0;
          if (d) {
            const hi = d === 2 || (at(tx, ty - 1) === WALL && at(tx, ty - 2) === WALL), h = hi ? 32 : 16, y = d === 2 ? py : hi ? py + 16 : py;
            let v = y < 1 ? 0.96 : y < 3 ? 0.74 : y === 3 ? 0.06 : y > h - 2 ? 0.05 : y > h - 5 ? 0.34 + (y === h - 4 ? 0.3 : 0) : E(X, y, h, n, nz);
            if (v <= 1 && y > 3) v *= 1 - (y < 7 ? (7 - y) * 0.09 : 0) - (hi ? 0.12 : 0) * (1 - y / h);
            // a wall that stands further forward throws a shadow
            if (v <= 1 && at(tx - 1, ty + (d === 2 ? 2 : 1)) === WALL && px < 3) v *= 0.6 + px * 0.12;
            col = v > 1 ? mix(q.L[1], q.G, 0.75) : ramp(q.L, v);
          } else {
            const floor = (a, b) => at(tx + a, ty + b) !== WALL && !pillars.has(tx + a + ',' + (ty + b)), l = floor(-1, 0) ? px : 99, r = floor(1, 0) ? 15 - px : 99, u = floor(0, -1) ? py : 99, e = Math.min(l, r, u, floor(-1, -1) ? Math.max(px, py) : 99, floor(1, -1) ? Math.max(15 - px, py) : 99);
            const deep = nz.fbm(X / 19, Y / 14);
            col = e < 1 ? ramp(q.L, 0.86) : e < 4 ? ramp(q.L, 0.56 + n * 0.1) : e === 4 ? ramp(q.L, 0.08) : mix(q.void, q.L[1], Math.max(0, deep - 0.5) * 0.36 + (Math.abs(nz(X / 9, Y / 7) - 0.5) < 0.035 ? 0.1 : 0) + (e < 16 ? (16 - e) * 0.006 : 0));
          }
        } else {
          let v = F(X, Y, n, nz);
          if (v <= 1) {
            const wall = (a, b) => at(tx + a, ty + b) === WALL && !pillars.has(tx + a + ',' + (ty + b));
            if (nz(X / 6, Y / 6) > 0.9) v *= 0.7;
            if (wall(0, -1) && py < 7) v *= 0.42 + py * 0.08; if (wall(-1, 0) && px < 4) v *= 0.66 + px * 0.08; if (wall(1, 0) && px > 12) v *= 0.9 - (px - 12) * 0.05;
          }
          col = v > 1 ? mix(q.F[1], q.G, 0.7) : ramp(q.F, v);
        }
        const p = (j * S + i) * 4;
        D[p] = col[0]; D[p + 1] = col[1]; D[p + 2] = col[2]; D[p + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    yield;
    const ox = cx * S, oy = cy * S, near = k => Math.abs(k.x * T - ox - S / 2) < S / 2 + 40 && Math.abs(k.y * T - oy - S / 2) < S / 2 + 40;
    for (const k of H.rugs) rug(x, q, k, k.r.x * T - ox, k.r.y * T - oy, nz);
    for (const k of H.lie) if (near(k)) LIE[k.k]?.(P_(x, k.x * T - ox + 3 + (k.v % 5), k.y * T - oy + 5 + (k.v % 7)), q, k.v);
    for (const k of H.on) if (near(k)) ON[k.k]?.(P_(x, k.x * T - ox, k.y * T - oy - (k.tall ? 13 : 0)), q, k.v, k.tall ? 12 : 0);
  }
  const P_ = (x, a, b) => (c, i, j, w = 1, h = 1) => { x.fillStyle = typeof c === 'string' ? c : css(c); x.fillRect(a + i, b + j, w, h); };
  const DK = [18, 12, 28], LT = [255, 250, 230];
  function rug(x, q, { r, k }, a, b, nz) {
    const c = mix(q.A, DK, 0.42), e = mix(q.A, q.G, 0.42), d = mix(q.A, DK, 0.62), R = P_(x, a, b), W = r.w * T, H = r.h * T;
    if (k === 'ring') {
      const X = W >> 1, Y = H >> 1, cx = (r.cx - r.x) * T + 8, cy = (r.cy - r.y) * T + 8, m = Math.min(X, Y) - 14;
      const seg = (rad, col, gap) => { for (let i = 0; i < rad * 7; i++) { const t = (i / (rad * 7)) * 6.2832; if (gap && fl(t / 0.26) % 3 === 0) continue; R(col, Math.round(cx + Math.cos(t) * rad), Math.round(cy + Math.sin(t) * rad * 0.82)); } };
      seg(m, e); seg(m - 1, mix(q.A, q.F[1], 0.4)); seg(m - 5, e, 1); seg(m * 0.45, e);
      for (let i = 0; i < 8; i++) { const t = (i * 6.2832) / 8, u = m * 0.72; const X_ = Math.round(cx + Math.cos(t) * u), Y_ = Math.round(cy + Math.sin(t) * u * 0.82); R(e, X_ - 1, Y_ - 1, 3, 3); R(q.F[1], X_, Y_); }
      return;
    }
    const long = k === 'long', w = long ? 40 : W - 40, h = long ? H - 12 : H - 36, x0 = long ? (r.cx - r.x) * T + 8 - 20 : 20, y0 = long ? 8 : 20;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const s = Math.min(i, j, w - 1 - i, h - 1 - j), n = nz((a + i) / 3, (b + j) / 3), mx = Math.abs(i - w / 2 + 0.5), my = m_(j, 20) - 10, dia = mx + Math.abs(my);
      if (s < 1 && n > 0.62) continue; // worn edges
      const col = s < 1 ? d : s === 2 || s === 3 ? e : s === 1 || s === 4 ? d : (long && dia > 6 && dia < 8) || (!long && Math.abs(dia - 12) < 1.1) ? e : c;
      R(mix(col, DK, n > 0.74 ? 0.32 : (i + j) % 2 ? 0.07 : 0), x0 + i, y0 + j);
    }
    if (!long) for (let j = 1; j < h; j += 2) { R(e, x0 - 2, y0 + j, 2); R(e, x0 + w, y0 + j, 2); }
  }
  const LIE = {
    crack: (R, q) => { const c = q.F[0]; for (const [a, b] of [[0, 0], [1, 1], [2, 1], [3, 2], [3, 3], [4, 4], [5, 4], [6, 5], [2, 3], [1, 4]]) R(c, a, b); R(q.F[3], 1, 0); R(q.F[3], 4, 3); },
    leaf: (R, q, v) => { const c = [mix(q.A, q.G, 0.3), mix(q.A, DK, 0.25)]; R(c[0], 0, 0, 2, 1); R(c[1], 5, 3, 2, 1); R(c[0], 3, 6); if (v % 2) R(c[1], -3, 4, 2, 1); },
    moss: (R, q) => { const g = ['#3f5a30', '#5f8040', '#83a652']; for (let i = 0; i < 26; i++) R(g[i % 3], fl(h2(i, 3) * 11) - 2, fl(h2(3, i) * 6), 1 + (i % 2), 1); },
    puddle: (R, q) => { const c = mix(q.A, q.F[0], 0.42); R(c, 0, 1, 11, 4); R(c, 2, 0, 7, 6); R(mix(c, q.G, 0.55), 3, 1, 4); R(mix(c, q.G, 0.3), 6, 3, 3); },
    bone: (R, q, v) => { if (v % 3) { R('#e2dbc8', 0, 0, 4, 3); R('#1b1420', 1, 1); R('#1b1420', 3, 1); R('#b5ae98', 6, 3, 5); R('#e2dbc8', 6, 2); R('#e2dbc8', 11, 4); } else { R('#c9c1ab', 0, 2, 7); R('#e2dbc8', -1, 1, 1, 3); R('#e2dbc8', 7, 1, 1, 3); } },
    ember: (R, q) => { R(q.F[0], 0, 0, 9, 2); R(q.F[0], 3, 2, 3, 3); R(q.A, 1, 0, 6); R(q.G, 3, 1, 2); R(q.A, 4, 3); },
    paper: (R, q, v) => { R('#e9dfc4', 0, 0, 5, 4); R('#8a7a5c', 1, 1, 3); R('#8a7a5c', 1, 3, 2); if (v % 2) { R('#cfc3a2', 6, 4, 4, 3); R('#8a7a5c', 7, 5, 2); } },
    cog: (R, q) => { const c = mix(q.L[2], LT, 0.2); R(c, 1, 0, 3, 5); R(c, 0, 1, 5, 3); R(q.F[0], 2, 2); R(q.L[1], 7, 3, 2, 2); },
    oil: R => { R('#0b0b11', 0, 1, 10, 4); R('#0b0b11', 2, 0, 6, 6); R('#0b0b11', 11, 4, 2, 1); R('#6c7896', 3, 1, 3); R('#3a4260', 6, 3, 2); }
  };
  const ON = {
    banner: (R, q, v, h) => { const c = q.A, d = mix(c, DK, 0.42), e = mix(q.A, q.G, 0.6), H = 10 + h; R('#3a2a20', 1, 1, 14, 1); R('#c9a24a', 0, 0, 2, 3); R('#c9a24a', 14, 0, 2, 3); for (let i = 0; i < 10; i++) R(i < 2 || i > 7 ? d : i === 3 ? mix(c, LT, 0.16) : c, 3 + i, 2, 1, H + (Math.abs(i - 4.5) > 2 ? 2 : -(2 - fl(Math.abs(i - 4.5))))); R(e, 7, 5, 2, 2); R(e, 6, 7, 4, 2); R(e, 7, 9, 2, 2); if (h) R(e, 4, 14, 8, 1); },
    window: (R, q, v, h) => { const H = 11 + h; for (let i = -4; i <= 4; i++) { const t = Math.abs(i) * 1.1 | 0; R(q.L[0], 7 + i, 1 + t, 1, H - t); } for (let i = -3; i <= 3; i++) { const t = 2 + (Math.abs(i) * 1.3 | 0); for (let j = t; j < H; j++) R(i === 0 || j === 7 || j === 14 ? q.L[0] : mix(q.G, (i + j) % 5 < 2 ? q.A : LT, 0.38), 7 + i, j); } R(q.L[3], 2, H + 1, 11, 1); },
    shield: (R, q) => { for (const [a, b, l] of [[2, 1, 12], [1, 2, 13]]) for (let i = 0; i < l; i++) { R('#c8d0dc', i + 1, b + i * 0.8 | 0); R('#7c8698', 14 - i, b + i * 0.8 | 0); } R(mix(q.A, DK, 0.5), 4, 3, 8, 7); R(mix(q.A, DK, 0.5), 5, 10, 6, 2); R(q.A, 5, 4, 6, 6); R('#e8c860', 7, 4, 2, 7); R('#e8c860', 5, 6, 6, 1); },
    candles: (R, q, v, h) => { const y = 5 + (h >> 1); R(q.L[0], 2, y + 5, 12, 2); R(q.L[3], 2, y + 5, 12, 1); for (const [a, b] of [[3, 1], [7, -1], [11, 2]]) { R('#efe6cc', a, y + b + 1, 2, 4 - b); R('#cfc0a0', a + 1, y + b + 1, 1, 4 - b); R('#ff9a2a', a, y + b - 1, 2, 2); R('#fff2a8', a, y + b - 1); } R('#efe6cc', 4, y + 7, 1, 2); },
    chain: (R, q, v, h) => { for (const [a, l] of [[4, 9 + h], [11, 6 + h * 0.6 | 0]]) for (let j = 1; j < l; j++) { R(j % 3 ? '#8a8fa2' : '#4a4d5e', a + (j % 3 === 1 ? 0 : 1), j); R('#2c2d3a', a + 2, j); } R('#6a6e82', 3, 9 + h, 4, 1); R('#6a6e82', 3, 9 + h, 1, 3); R('#6a6e82', 6, 9 + h, 1, 3); },
    skulls: (R, q, v, h) => { const y = 3 + (h >> 1); R(q.L[0], 0, y, 16, 8); R(q.L[3], 0, y + 8, 16, 1); for (const a of [1, 6, 11]) { R('#ddd5bf', a, y + 2, 4, 4); R('#a89f8a', a + 1, y + 6, 2, 1); R('#1b1420', a, y + 3); R('#1b1420', a + 2, y + 3); } },
    vine: (R, q, v, h) => { const g = ['#33502c', '#4e7638', '#7ba34c']; for (const [a, l] of [[1, 8], [4, 12], [7, 6], [10, 14], [13, 9]]) for (let j = 0; j < Math.min(l + h * 0.8, 14 + h); j++) { const s = a + (Math.sin(j / 2 + v + a) > 0 ? 1 : 0); R(g[(j + a) % 3 === 0 ? 0 : 1], s, j); if (j % 3 === 1) R(g[2], s + (j % 2 ? 1 : -1), j); } },
    moss: (R, q, v, h) => { const g = ['#38563a', '#527a4c', '#78a05e']; for (let i = 0; i < 40; i++) { const a = fl(h2(i, v) * 16), l = 1 + fl(h2(v, i) * (4 + h / 2)); R(g[i % 3], a, 9 + h - l + 5, 1, l); } },
    mushroom: (R, q, v, h) => { for (const [a, b, c] of [[2, 10, 5], [9, 6, 6], [5, 2, 4]]) { const y = b + (h >> 1) - 3; R(mix(q.G, LT, 0.3), a + 1, y, c - 2, 1); R(q.G, a, y + 1, c, 1); R(mix(q.G, DK, 0.5), a + 1, y + 2, c - 2, 1); } },
    vein: (R, q, v, h) => { let a = 3 + (v % 8); for (let j = 1; j < 15 + h; j++) { a += [0, 1, -1, 0, 1][(j + v) % 5]; R(mix(q.A, DK, 0.4), a - 1, j, 3); R(j % 3 ? q.G : mix(q.G, LT, 0.5), a, j); } },
    sigil: (R, q, v, h) => { const y = 7 + (h >> 1), c = q.G, d = mix(q.G, q.L[1], 0.55); for (let i = -6; i <= 6; i++) { const j = 6 - Math.abs(i); R(c, 8 + i, y - j); R(c, 8 + i, y + j); } R(d, 8, y - 3, 1, 7); R(d, 5, y, 7); R(mix(c, LT, 0.5), 8, y); },
    pipes: (R, q, v, h) => { for (const [a, c] of [[2, '#8d6a44'], [8, '#6a7484']]) { const b = rgb(c); R(mix(b, DK, 0.6), a, 0, 5, 15 + h); R(b, a + 1, 0, 3, 15 + h); R(mix(b, LT, 0.4), a + 1, 0, 1, 15 + h); R(mix(b, DK, 0.35), a, 6 + (v % 5), 5, 3); } },
    gauge: (R, q, v, h) => { const y = 2 + (h >> 1); R('#4a3524', 3, y, 10, 10); R('#c9a45a', 4, y - 1, 8, 12); R('#c9a45a', 2, y + 1, 12, 8); R('#efe6cc', 4, y + 1, 8, 8); R('#c0302a', 8, y + 5, 1, 1); for (let i = 0; i < 4; i++) R('#c0302a', 8 - i * (v % 2 ? 1 : -1), y + 5 - i); },
    seam: (R, q, v, h) => { for (let j = 2; j < 14 + h; j++) { const a = Math.round(Math.sin(j / 5) * 4); R(q.A, 8 + a, j); R(mix(q.A, DK, 0.5), 9 + a, j); if (j % 5 === 0) R('#f6eee8', 6 + a, j, 2); } },
    oilrun: (R, q, v, h) => { for (const [a, l] of [[3, 12], [6, 8], [10, 14]]) { R('#0c0c12', a, 3, 2, l + h * 0.7 | 0); R('#56607c', a, 4, 1, 3); } R('#0c0c12', 2, 2, 12, 2); },
    rib: (R, q, v, h) => { for (let i = 0; i < 3; i++) { const y = 4 + i * (4 + h / 4) | 0; R('#d2cab4', 1, y, 6, 1); R('#d2cab4', 9, y, 6, 1); R('#9c947e', 0, y + 1, 2, 2); R('#9c947e', 14, y + 1, 2, 2); } R('#d2cab4', 7, 2, 2, 11 + h); }
  };
  // ---------- pictures: pillars and furniture ----------
  const has_ = typeof place !== 'undefined';
  if (has_) {
    const W2 = (c, f) => css(f < 0 ? mix(rgb(c), DK, -f) : mix(rgb(c), LT, f));
    place('h:pillar', 9, 36, (g, o) => { const c = o.stone; g.wall(W2(c, -0.25), -7.5, 0.5, 15, 5, { plain: 1 }); g.wall(c, -5, -4, 10, 24, { plain: 1 }); for (const a of [-2.4, 0.6]) g.line(W2(c, -0.35), 0.8, a, -6, a, -26); g.wall(W2(c, 0.16), -7, -27, 14, 4.5, { plain: 1 }); g.wall(W2(c, -0.1), -8, -31, 16, 3, { plain: 1 }); });
    place('h:column', 9, 36, (g, o) => { const c = o.stone; g.limb(c, [[0, 0, 7], [-0.6, -8, 5], [0.4, -18, 4.6], [0, -27, 5.4], [0, -33, 7.6]], { d: 1.6 }); for (const s of [-1, 1]) g.line(W2(c, -0.4), 0.9, s * 2.4, -1, s * 1.8, -14, s * 3.2, -30); });
    place('h:statue', 9, 38, (g, o) => { const c = W2(o.stone, 0.05); g.wall(W2(c, -0.22), -7.5, 0.5, 15, 7, { plain: 1 }); g.poly(c, [-5, -7, -4, -20, -1.8, -25, 1.8, -25, 4, -20, 5, -7], { d: 1.4 }); g.dot(c, 0, -28, 3.2); g.poly(W2(c, -0.2), [-3.6, -26, -3.2, -31, 0, -33.4, 3.2, -31, 3.6, -26, 1.6, -29.5, -1.6, -29.5], { d: 0.8 }); g.line(W2(c, 0.2), 1.5, 0, -8, 0, -21); g.line(W2(c, 0.2), 1.3, -2.8, -18, 2.8, -18); });
    place('h:brazier', 8, 26, (g, o) => { for (const s of [-1, 1]) g.line('#33313e', 1.6, s * 5, 0, s * 1.5, -11); g.line('#33313e', 1.6, 0, 0.6, 0, -10); g.poly('#5a5262', [-6.5, -15, 6.5, -15, 4, -9.6, -4, -9.6], { d: 1 }); g.flame(0, -15, 1.25, o.glow); });
    place('h:candelabra', 8, 32, (g, o) => { g.line('#8a6a2c', 1.7, 0, 0, 0, -22); g.poly('#8a6a2c', [-4.5, 0.6, 4.5, 0.6, 1.4, -2.6, -1.4, -2.6], { d: 0.6 }); g.line('#c49a48', 1.4, -6, -21, -4.6, -16.6, 0, -15.4, 4.6, -16.6, 6, -21); for (const [a, b] of [[-6, -21], [0, -22.6], [6, -21]]) { g.wall('#efe6cc', a - 1, b, 2, 3.6, { plain: 1 }); g.flame(a, b - 3.6, 0.42, o.glow); } });
    place('h:urn', 7, 17, (g, o) => { const c = o.cloth; g.poly(W2(c, -0.1), [-3, 0, -5.6, -5, -5, -10, -2.6, -12.5, -3.2, -15, 3.2, -15, 2.6, -12.5, 5, -10, 5.6, -5, 3, 0], { d: 1.4 }); g.line(W2(c, 0.45), 1, -4.8, -7, 4.8, -7); });
    place('h:crates', 11, 24, (g) => { const B = (x, y, s, c) => { g.wall(c, x, y, s, s, { plain: 1 }); g.line(W2(c, -0.4), 1, x + 1, y - 1, x + s - 1, y - s + 1); g.line(W2(c, 0.25), 0.7, x + 0.7, y - s + 0.6, x + s - 0.7, y - s + 0.6); }; B(-10, 0, 11, '#8a6238'); B(1.5, 0.6, 8.5, '#755030'); B(-7, -11, 9, '#966c3e'); });
    place('h:coffin', 10, 14, (g) => { g.poly('#4a3226', [-9, 0, -9.5, -5, -4, -9, 8.5, -9, 9.5, -4, 8, 0], { d: 1.6 }); g.poly('#6b4a35', [-9.4, -5, -4, -9.6, 8.6, -9.6, 9.6, -5, 4, -3.4], { d: 1 }); g.line('#c9a24a', 1, -1, -8.4, 1.6, -4.4); g.line('#c9a24a', 1, -2.4, -6.2, 4, -7); });
    place('h:bones', 10, 11, (g) => { for (const [a, b, r] of [[-5, -2.4, 2.8], [3.5, -2.2, 2.6], [-1, -5.6, 2.8]]) { g.dot('#d8cfb8', a, b, r); g.dot('#1b1420', a - 1, b, 0.8); g.dot('#1b1420', a + 1.1, b, 0.8); } for (const q of [[-9, 0, -3, -3.4], [1, 0.4, 9, -1.6], [6, -4, 9, 0]]) g.line('#b9b09a', 1.3, ...q); });
    const glass = (n, h, f) => place(n, 9, h, f);
    glass('h:crystal', 26, (g, o) => { g.glow(o.glow, 0, -10, 12, 0.5); for (const [x, y, w, a] of [[-4.5, -12, 2.6, -2.5], [4.2, -15, 2.8, 2], [0, -23, 3.4, 0]]) g.poly(o.glow, [x - w + a * -0.6, 0, x + a - w, y + 4, x + a, y, x + a + w, y + 4, x + w, 0], { d: 1.2, l: 0.6 }); });
    glass('h:shard', 34, (g, o) => { g.glow(o.glow, 0, -15, 14, 0.35); g.poly('#8b93a6', [0, -32, 7, -19, 0, -4, -7, -19], { d: 1.6, l: 0.6 }); g.poly('#6d7488', [0, -32, 7, -19, 0, -15.4], { flat: 1 }); for (const q of [[-4.4, -19, -1, -25, -1, -18.6], [2, -24, 4.4, -19.4, 2, -17], [-3, -14, 0, -9, 2.6, -13.4]]) g.line(o.glow, 0.9, ...q); });
    place('h:vat', 9, 32, (g, o) => { g.wall('#4c505e', -7, 0.5, 14, 5, { plain: 1 }); g.glow(o.glow, 0, -14, 12, 0.4); g.wall(o.glow, -5.4, -4.6, 10.8, 19, { plain: 1 }); g.line('#ffffff', 1.1, -3.4, -7, -3.4, -20); g.ell(W2(o.glow, -0.6), 0.6, -12, 2.3, 4.6, 0.2); g.wall('#5e6372', -7, -23.4, 14, 4, { plain: 1 }); g.line('#5e6372', 1.8, 0, -27, 0, -31); });
    place('h:anvil', 9, 14, (g) => { g.wall('#5a3d25', -4.5, 0.6, 9, 5, { plain: 1 }); g.poly('#6a7084', [-8.6, -11, 7, -11, 7, -8, 3, -7, 4, -4.6, -4, -4.6, -3, -7, -5.4, -8.4], { d: 1 }); g.line('#c9b070', 1.2, 3, -14, -1, -11.4); });
    place('h:stump', 9, 16, (g) => { g.poly('#5d4630', [-8, 1, -5, -5, -5, -11, 5, -11, 5, -5, 8.6, 1, 2, -1, -2, -1], { d: 1.6 }); g.ell('#a98458', 0, -11, 5, 2, 0, { d: 0.6 }); g.ell('#7d5d3a', 0, -11, 2.4, 0.9, 0, { flat: 1 }); g.dot('#83a652', -5, -6, 1.8); g.dot('#83a652', 4, -8.6, 1.4); });
    place('h:mushrooms', 10, 20, (g, o) => { g.glow(o.glow, 0, -9, 11, 0.4); for (const [x, y, r] of [[-5, -9, 3.8], [5, -7, 3.2], [0, -15, 4.6]]) { g.line('#e4dcc4', 2, x * 0.8, 0, x, y); g.poly(o.glow, [x - r, y + 0.6, x - r * 0.7, y - r * 0.7, x, y - r, x + r * 0.7, y - r * 0.7, x + r, y + 0.6], { d: 1 }); } });
    place('h:shelf', 11, 32, (g) => { g.wall('#5a3a24', -10, 0.6, 20, 29, { plain: 1 }); const C = ['#a83a32', '#3f6fb0', '#4a8a4a', '#c9a24a', '#7a4a94', '#d8cfb0']; for (let s = 0; s < 3; s++) { const y = -2 - s * 9; g.wall('#24160f', -8.4, y, 16.8, 7.4, { plain: 1 }); for (let i = 0; i < 7; i++) if ((i * 5 + s * 3) % 7) g.wall(C[(i + s * 2) % 6], -8 + i * 2.35, y, 2, 4.6 + ((i * 3 + s) % 3), { plain: 1 }); } });
    place('h:planter', 10, 22, (g, o) => { g.poly(W2(o.stone, 0.05), [-7, -7, 7, -7, 5, 0.6, -5, 0.6], { d: 1.2 }); for (const [x, y] of [[-5, -13], [0, -18], [5, -13], [-2, -11], [3, -10]]) { g.line('#4e7638', 1.4, x * 0.4, -7, x, y); g.ell('#6a9a44', x, y, 3, 2.3, x / 9, { d: 0.8 }); } g.dot('#ffd0e0', 0, -18, 1.3); g.dot('#ffd0e0', 5, -13, 1.1); });
    place('h:pews', 12, 16, (g) => { for (const y of [-5, 0.6]) { g.wall('#6b452a', -11, y, 22, 5, { plain: 1 }); g.wall('#8a5c38', -11.4, y - 5, 22.8, 1.8, { plain: 1 }); } });
    place('h:spike', 9, 34, (g, o) => { for (const [x, h, a] of [[-5, 15, -3], [5, 18, 3], [0, 31, 1]]) g.poly(o.stone, [x - 3.4, 0.6, x + a - 0.8, -h * 0.6, x + a, -h, x + a + 1.4, -h * 0.5, x + 3.4, 0.6], { d: 1.4 }); g.line(o.cloth, 1, -0.6, -2, 0.4, -24); });
  }
  const art = q => ({ stone: css(mix(q.L[2], q.L[3], 0.3)), cloth: q.a, glow: q.l, roof: q.a });
  const pillarOf = q => (/root|rib|rough/.test(q.w[0]) ? 'h:column' : 'h:pillar');
  return { skinOf, furnish, paint, art, pillarOf, css };
})();
if (typeof module !== 'undefined') module.exports = HALLS;
