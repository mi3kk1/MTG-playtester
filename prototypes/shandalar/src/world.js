// The overworld: map generation (pure, runs in Node too), pixel sprites drawn by code, and the renderer.
const makeWorld = (rngOf, ATLAS) => {
  const N = 704, T = 16; // tiles per side, pixels per tile
  const K = N / 176; // the distances below were set for a world of 176 tiles
  const B = 'WUBRGX'; // regions; X = the waste in the middle
  const GROUND = 0, WATER = 1, TREE = 2, ROCK = 3, ROAD = 4, BRIDGE = 5, WALL = 6, GATE = 7;
  // What a story changes about the land: names, shape, colours, plants, buildings. theme() switches it.
  const BASE = {
    final: 'The Sealed Spire', shrine: 'Mana Shrine',
    // per region: what grows, stands and flows there, as [part of the land, kind]; the rest is open ground
    land: { W: [0.64, 2, 0.73, 1], U: [0.55, 1, 0.63, 2], B: [0.63, 1, 0.56, 2], R: [0.54, 3, 0.7, 2], G: [0.5, 2, 0.72, 1], X: [0.63, 3, 9, 0] },
    id: 's', tree: { W: ['oak', 'birch', 'cypress'], U: ['palm', 'windpine'], B: ['mangrove', 'dead', 'willow'], R: ['windpine', 'dead', 'oak'], G: ['jungle', 'pine', 'oak', 'fallen'], X: ['pine', 'dead', 'willow'] }, rock: { W: 'fieldstone', U: 'seastack', B: 'slate', R: ['mesa', 'rock'], G: 'mossrock', X: ['rock', 'slate'] }, rockc: { W: '#c9bfa0', U: '#9a9484', B: '#5d5f68', R: '#a85a3c', G: '#7d8374', X: '#6f6587' }, pave: {}, decor: {}, stain: null, foam: { R: [255, 214, 110], B: [96, 118, 92] },
    roof: { W: '#d8a63a', U: '#3b7fc4', B: '#5b4470', R: '#c4472a', G: '#4c8a3a', X: '#8a78b5' }, stone: { W: '#e6dcc4', U: '#cfd9e2', B: '#7d7684', R: '#b08a74', G: '#b5aa86', X: '#a79fb8' }
  };
  let TH = BASE;

  function noise(seed) {
    const r = rngOf(seed), S = 64, A = Float32Array.from({ length: S * S }, () => r());
    const at = (x, y) => A[(y & (S - 1)) * S + (x & (S - 1))];
    const f = (x, y) => {
      const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
      return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t;
    };
    f.fbm = (x, y) => (f(x, y) * 4 + f(x * 2.1 + 9, y * 2.1 + 5) * 2 + f(x * 4.3 + 3, y * 4.3 + 17)) / 7;
    return f;
  }

  function generate(seed) {
    const r = rngOf(seed), n1 = noise(seed + 1), n2 = noise(seed + 2), n3 = noise(seed + 3), C = N / 2;
    const M = ATLAS[TH.id], AREAS = M.rings || M.lands;
    // which part of the world a place belongs to, and how far it is from the shore (above 0: land)
    const lay = (x, y, dx, dy, w1, w2) => {
      const coast = (n1.fbm(x / 19 / K, y / 19 / K) - 0.5) * 0.17 + (n3.fbm(x / 11 + 80, y / 11 + 30) - 0.5) * 0.07;
      if (M.rings) {
        const d = Math.hypot(dx, dy) + w1 * 0.05, k = M.rings.findIndex(q => d < q[2]);
        // a chasm between two spheres
        return [k, Math.min(k ? d - M.rings[k - 1][2] - 0.013 : 1, M.rings[k][2] - d - 0.002 + w2 * 0.01)];
      }
      let k = 0, b = -9, s = -9;
      M.lands.forEach(([, , X, Y, W, H], i) => { const v = 1 - Math.hypot((dx + w1 * 0.11 - X) / W, (dy + w2 * 0.11 - Y) / H), e = v * Math.min(W, H); if (v > b) { b = v; k = i; } if (e > s) s = e; });
      let land = M.full ? 1 : s + coast;
      for (const [X, Y, W, H] of M.seas || []) land = Math.min(land, (Math.hypot((dx - X) / W, (dy - Y) / H) - 1) * Math.min(W, H) + coast * 0.5);
      return [k, land];
    };
    const bio = new Uint8Array(N * N), ter = new Uint8Array(N * N), I = (x, y) => y * N + x, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
    const sea = new Uint8Array(N * N), area = new Uint8Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = I(x, y), dx = (x - C) / C, dy = (y - C) / C;
        const [part, shore] = lay(x, y, dx, dy, n3.fbm(x / 13 / K, y / 13 / K) - 0.5, n2.fbm(x / 13 / K + 30, y / 13 / K + 30) - 0.5), edge = x < 3 || y < 3 || x > N - 4 || y > N - 4, land = shore > 0 && (M.full || M.rings || !edge);
        area[i] = part;
        const k = B.indexOf(AREAS[part][0]);
        bio[i] = k;
        if (!land) {
          ter[i] = WATER;
          sea[i] = 1;
          if (!M.rings) bio[i] = 1; // one ocean, whatever land lies next to it
          continue;
        }
        // small patches, and over them wide forests, ranges and open plains
        const wide = n3.fbm(x / 62 + 20, y / 62 + 60) - 0.5, p = n2.fbm(x / 10, y / 10) + wide * 0.62, q = n1.fbm(x / 7 + 40, y / 7 + 40) - wide * 0.3;
        const L = TH.land[B[k]];
        ter[i] = p > L[0] ? L[1] : q > L[2] ? L[3] : 0;
        if (edge) ter[i] = TREE;
        else if (M.canals && B[k] !== 'G' && B[k] !== 'W' && Math.abs(n3.fbm(x / 28 + 7, y / 28) - 0.5) < 0.012) ter[i] = WATER; // canals
      }
    // rivers and mountain ridges run from point to point with a few bends; a road crosses them where it has to
    for (const [L, kind] of [[M.ridges, ROCK], [M.rivers, WATER]]) for (const [P, wide] of L || []) for (let q = 1; q < P.length; q++) {
      const [a, b] = [P[q - 1], P[q]], n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) * C * 2);
      for (let t = 0; t <= n; t++) {
        const X = C + (a[0] + ((b[0] - a[0]) * t) / n) * C, Y = C + (a[1] + ((b[1] - a[1]) * t) / n) * C, u = X + (n3.fbm(X / 13, Y / 13) - 0.5) * 16, v = Y + (n3.fbm(X / 13 + 50, Y / 13) - 0.5) * 16, R = wide * 1.5 * (0.75 + n3(X / 4, Y / 4) * 0.6);
        for (let y = Math.floor(v - R); y <= v + R; y++) for (let x = Math.floor(u - R); x <= u + R; x++) if (inside(x, y) && !sea[I(x, y)] && Math.hypot(x - u, y - v) <= R) ter[I(x, y)] = kind;
      }
    }
    const sites = [];
    const far = (x, y, d) => sites.every(s => Math.hypot(s.x - x, s.y - y) >= d);
    const put_ = (type, c, x, y, name) => sites.push({ id: type[0] + c + sites.filter(s => s.type === type && s.c === c).length, type, c, x, y, name });
    // near its place on the map of the world: the search begins there and moves outward until the ground fits
    const settle = (type, c, [name, X, Y], d) => {
      const own = I(Math.round(C + X * C), Math.round(C + Y * C));
      for (let g = 0; g < 6000; g++) {
        const a = r() * 6.283, e = Math.sqrt(r()) * (2.5 + g / 250) * K, x = Math.round(C + X * C + Math.cos(a) * e), y = Math.round(C + Y * C + Math.sin(a) * e);
        if (x < 5 || y < 6 || x > N - 6 || y > N - 6 || sea[I(x, y)] || (g < 3000 && !sea[own] && area[I(x, y)] !== area[own]) || !far(x, y, d * K * (g > 3000 ? 0.5 : g > 1200 ? 0.75 : 1))) continue;
        return put_(type, c, x, y, name);
      }
    };
    put_('final', 'X', C, C - 1, TH.final);
    sites[0].id = 'final';
    for (const c of B) settle('town', c, M.towns[c][0], c === 'X' ? 5 : 10);
    for (let k = 0; k < 5; k++) {
      const c = B[k];
      settle('castle', c, M.castles[c], 10);
      for (const q of M.towns[c].slice(1)) settle('town', c, q, 10);
      for (const q of M.ruins[c]) settle('ruin', c, q, 8);
    }
    for (let k = 0; k < 5; k++) for (let g = 0; g < 9000; g++) {
      const x = 5 + r.int(N - 10), y = 6 + r.int(N - 11);
      if (bio[I(x, y)] !== k || sea[I(x, y)] || !far(x, y, (g < 3000 ? 9 : g < 6000 ? 7 : 5) * K)) continue;
      put_('shrine', B[k], x, y, TH.shrine);
      break;
    }
    // roads: cheapest path over the terrain, existing roads are cheap
    const COST = [1, 4, 2.6, 6, 0.45, 0.6];
    const D = new Float64Array(N * N), P = new Int32Array(N * N);
    function path(a, b) {
      const room = 14 * K + Math.hypot(a.x - b.x, a.y - b.y) * 0.3, X0 = Math.min(a.x, b.x) - room, X1 = Math.max(a.x, b.x) + room, Y0 = Math.min(a.y, b.y) - room, Y1 = Math.max(a.y, b.y) + room;
      D.fill(1e9); P.fill(-1);
      const H = [[0, I(a.x, a.y)]], end = I(b.x, b.y);
      D[H[0][1]] = 0;
      const push = e => {
        let i = H.push(e) - 1;
        for (; i > 0 && H[(i - 1) >> 1][0] > H[i][0]; i = (i - 1) >> 1) [H[i], H[(i - 1) >> 1]] = [H[(i - 1) >> 1], H[i]];
      };
      const pop = () => {
        const t = H[0], l = H.pop();
        if (H.length) {
          H[0] = l;
          for (let i = 0; ; ) {
            let m = i;
            for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c;
            if (m === i) break;
            [H[i], H[m]] = [H[m], H[i]];
            i = m;
          }
        }
        return t;
      };
      while (H.length) {
        const [d, i] = pop();
        if (i === end) break;
        if (d > D[i]) continue;
        const x = i % N, y = (i / N) | 0;
        for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const X = x + ax, Y = y + ay, j = I(X, Y);
          if (X < 2 || Y < 2 || X > N - 3 || Y > N - 3 || X < X0 || X > X1 || Y < Y0 || Y > Y1) continue;
          const e = d + (sea[j] ? 9 : COST[ter[j]]) + n3(X / 2, Y / 2) * 0.8;
          if (e < D[j]) {
            D[j] = e;
            P[j] = i;
            push([e, j]);
          }
        }
      }
      const R = [];
      for (let i = end; i >= 0; i = P[i]) R.push(i);
      return R;
    }
    const lane = new Uint8Array(N * N); // ways that must stay open
    const carve = (a, b, road) => {
      for (const i of path(a, b)) lane[i] = 1, ter[i] = ter[i] === WATER || ter[i] === BRIDGE ? BRIDGE : road ? ROAD : ter[i] === ROAD ? ROAD : GROUND;
    };
    const net = [sites[0]], rest = sites.filter(s => s.type === 'town' || s.type === 'castle');
    while (rest.length) {
      let b = null;
      for (const p of rest) for (const q of net) {
        const d = Math.hypot(p.x - q.x, p.y - q.y) + (q.type === 'castle' ? 30 * K : 0);
        if (!b || d < b.d) b = { d, p, q };
      }
      carve(b.q, b.p, 1);
      net.push(b.p);
      rest.splice(rest.indexOf(b.p), 1);
    }
    // a few more roads between neighbours, so there is more than one way round
    { const T = sites.filter(s => s.type === 'town'), near = [];
      for (const a of T) for (const b of T) if (a.id < b.id) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 24 * K) near.push([d, a, b]); }
      near.sort((a, b) => a[0] - b[0]);
      for (const [d, a, b] of near.filter((_, i) => i % 3 === 0).slice(0, 7)) carve(a, b, 1); }
    for (const s of sites) if (s.type === 'ruin' || s.type === 'shrine') carve([...net].sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0], s, 0);
    for (const s of sites) for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) if (inside(s.x + x, s.y + y)) {
      const i = I(s.x + x, s.y + y);
      if (ter[i] !== ROAD && ter[i] !== BRIDGE) ter[i] = GROUND;
      sea[i] = 0;
    }
    // ---- towns: houses in rows, in a ring or scattered around the middle, on ground that people have trodden
    // gnd: 1 cobbles, 2 trodden earth, 3 field, 4 ash, 5 moss, 6 sand, 7 plates, 8 pale tiles. deco: what stands on a tile, see decoArt
    const gnd = new Uint8Array(N * N), deco = new Uint8Array(N * N), r5 = rngOf(seed + 555), SOIL = { s: { W: 1, U: 6, B: 5, R: 2, G: 2, X: 1 }, z: { W: 6, U: 6, B: 5, R: 2, G: 5, X: 1 }, r: { W: 8, U: 1, B: 5, R: 4, G: 8, X: 1 }, i: { W: 2, U: 1, B: 1, R: 1, G: 2, X: 1 }, p: { W: 8, U: 7, B: 4, R: 4, G: 2, X: 7 } }[TH.id] || {};
    const patch = (x, y, rx, ry, k, over) => { for (let b = -Math.ceil(ry); b <= ry; b++) for (let a = -Math.ceil(rx); a <= rx; a++) if (inside(x + a, y + b)) { const i = I(x + a, y + b); if (Math.hypot(a / rx, b / ry) + (n3((x + a) / 2.3, (y + b) / 2.3) - 0.5) * 0.7 < 0.92 && !sea[i] && (over || !gnd[i])) { gnd[i] = k; if (ter[i] === TREE || ter[i] === ROCK) { if (r5() < 0.85) ter[i] = GROUND; } } } };
    const open_ = i => ter[i] !== ROAD && ter[i] !== BRIDGE && ter[i] !== WATER && !lane[i] && !deco[i] && !sea[i];
    for (const s of sites) if (s.type === 'town') {
      const k = B.indexOf(s.c), form = r5.int(4), big = +s.id.slice(2) ? 0.85 + r5() * 0.2 : 1.15, rx = 8.4 * big, ry = 7 * big, soil = SOIL[s.c] || 2;
      // water towns lie at a bay of their own
      if (s.c === 'U') { const m = r5() < 0.5 ? -1 : 1; for (let b = -5; b <= 6; b++) for (let a = 5; a <= 12; a++) { const x = s.x + a * m, y = s.y + b, i = I(x, y); if (inside(x, y) && !lane[i] && ter[i] !== ROAD && ter[i] !== BRIDGE && Math.hypot((a - 9.5) / 4, (b - 0.5) / 5) + (n3(x / 2.7, y / 2.7) - 0.5) * 0.5 < 1) ter[i] = WATER; } }
      // solid ground below the whole town: no puddles in the streets, and land reclaimed from the sea
      for (let b = -Math.ceil(ry); b <= ry; b++) for (let a = -Math.ceil(rx); a <= rx; a++) { const x = s.x + a, y = s.y + b, i = I(x, y), e = Math.hypot(a / rx, b / ry) + (n3(x / 2.7, y / 2.7) - 0.5) * 0.4; if (inside(x, y) && ter[i] === WATER && !lane[i] && (sea[i] ? e < 0.8 && (s.c !== 'U' || e < 0.62) : s.c !== 'U' && s.c !== 'B' ? e < 1 : e < 0.75)) ter[i] = GROUND, sea[i] = 0; }
      patch(s.x, s.y, rx + 0.6, ry + 0.6, soil, 1);
      const spot = [];
      for (let b = -Math.ceil(ry); b <= ry; b++) for (let a = -Math.ceil(rx); a <= rx; a++) {
        const e = Math.hypot(a / rx, b / ry); if (e > 1 || (Math.abs(a) < 4 && b > -6 && b < 2) || (Math.abs(a) < 2 && b > 0)) continue;
        // rows with lanes between them, a ring, terraces that lean, or loose
        const q = form === 0 ? b % 2 === 0 && (a & 1) === 0 : form === 1 ? Math.abs(e - 0.62) < 0.13 || Math.abs(e - 0.95) < 0.09 : form === 2 ? (((b + a * 2) % 4) + 4) % 4 < 2 : r5() < 0.62;
        if (q) spot.push([a, b, e]);
      }
      let left = Math.round(30 * big);
      // close to the middle first, so that a town is dense inside and frays out at its edge
      for (const [a, b, e] of spot.map(q => [q, q[2] + r5() * 0.45]).sort((p, q) => p[1] - q[1]).map(q => q[0])) {
        if (!left) break;
        const x = s.x + a, y = s.y + b, i = I(x, y);
        if (!inside(x, y) || x < 5 || y < 5 || x > N - 6 || y > N - 6 || !open_(i) || deco[i - 1] || deco[i + 1] || deco[i - N] || deco[i + N] || deco[i - N - 1] && deco[i - N + 1] || (e > 0.85 && r5() < 0.35)) continue;
        deco[i] = (k << 5) | (1 + r5.int(8)); ter[i] = ROCK; left--;
      }
      for (let g = 0, n = 0; g < 90 && n < 8; g++) {
        const a = Math.round((r5() - 0.5) * 2 * rx), b = Math.round((r5() - 0.5) * 2 * ry), i = I(s.x + a, s.y + b);
        if (!inside(s.x + a, s.y + b) || Math.hypot(a / rx, b / ry) > 1 || (Math.abs(a) < 4 && b > -6 && b < 2) || (Math.abs(a) < 2 && b > 0) || !open_(i)) continue;
        deco[i] = (k << 5) | (9 + (n === 0 ? 0 : s.c === 'U' && n === 1 ? 7 : r5.int(7))); ter[i] = ROCK; n++;
      }
      // fields outside, where something grows
      if ('WGX'.includes(s.c) && TH.id !== 'r' && TH.id !== 'p') for (let g = 0, n = 0; g < 24 && n < 3; g++) {
        const a = r5() * 6.283, x = Math.round(s.x + Math.cos(a) * (rx + 4)), y = Math.round(s.y + Math.sin(a) * (ry + 4)), W_ = 2 + r5.int(2), H_ = 1 + r5.int(2), L = [];
        for (let v = -H_; v <= H_; v++) for (let u = -W_; u <= W_; u++) L.push(I(x + u, y + v));
        if (!inside(x - 6, y - 5) || !inside(x + 6, y + 5) || L.some(i => !open_(i) || gnd[i])) continue;
        for (const i of L) gnd[i] = 3, ter[i] = GROUND;
        for (let u = -W_; u <= W_; u += 1) if (r5() < 0.8) { const i = I(x + u, y - H_ - 1); if (open_(i)) deco[i] = (k << 5) | 18, ter[i] = ROCK; }
        n++;
      }
    }
    for (const s of sites) if (s.type !== 'town') { const big = s.type === 'castle' || s.type === 'final', q = SOIL[s.c] || 2; patch(s.x, s.y, big ? 5.4 : 3.8, big ? 3.4 : 2.4, s.type === 'ruin' ? (TH.id === 'r' ? 1 : 5) : q); if (s.c === 'U' && !/shrine|final/.test(s.type)) for (const m of [-1, 1]) for (let b = -2; b <= 2; b++) for (let a = 3; a <= 6; a++) { const x = s.x + a * m, y = s.y + b, i = I(x, y); if (inside(x, y) && open_(i) && Math.hypot((a - 4.6) / 2.4, b / 2.6) + (n3(x / 2, y / 2) - 0.5) * 0.6 < 1) ter[i] = WATER; } }
    // lonely farms, sheds and old yards in between, to look at while travelling
    for (let g = 0, n = 0; g < 9000 && n < 90; g++) {
      const x = 8 + r5.int(N - 16), y = 8 + r5.int(N - 16), i = I(x, y), k = bio[i];
      if (sea[i] || ter[i] !== GROUND || !far(x, y, 15) || !open_(i)) continue;
      let ok = 1; for (let b = -3; b <= 3 && ok; b++) for (let a = -4; a <= 4; a++) if (sea[I(x + a, y + b)] || deco[I(x + a, y + b)] || ter[I(x + a, y + b)] === WATER) { ok = 0; break; }
      if (!ok) continue;
      patch(x, y, 3.6, 2.6, 2); n++;
      for (const [a, b, c] of [[0, 0, 1 + r5.int(8)], [r5() < 0.5 ? 2 : -2, 1, 9 + r5.int(7)], [r5() < 0.5 ? 2 : -2, -1, 1 + r5.int(8)], [1, 2, 18]]) { const j = I(x + a, y + b); if (r5() < 0.8 && open_(j)) deco[j] = (k << 5) | c, ter[j] = ROCK; }
    }
    // reachable tiles; chests only where one can walk
    const reach = new Uint8Array(N * N), Q = [I(net[0].x, net[0].y)];
    reach[Q[0]] = 1;
    while (Q.length) {
      const i = Q.pop();
      for (const j of [i + 1, i - 1, i + N, i - N]) if (!reach[j] && (ter[j] === 0 || ter[j] >= 4)) reach[j] = 1, Q.push(j);
    }
    const chests = [];
    for (let g = 0; chests.length < 170 && g < 90000; g++) {
      const x = 3 + r.int(N - 6), y = 3 + r.int(N - 6), i = I(x, y);
      if (!reach[i] || ter[i] || !far(x, y, 4) || chests.some(c => Math.hypot(c.x - x, c.y - y) < 24)) continue;
      // prefer tucked away corners
      const walls = [i + 1, i - 1, i + N, i - N].filter(j => ter[j] >= 1 && ter[j] <= 3).length;
      if (walls >= (g < 60000 ? 2 : 1)) chests.push({ id: chests.length, x, y });
    }
    // spots where something can happen; which of them are in use at the moment is up to signs.js
    const r2 = rngOf(seed + 77), spots = [];
    for (let g = 0; spots.length < 190 && g < 60000; g++) {
      const x = 4 + r2.int(N - 8), y = 4 + r2.int(N - 8), i = I(x, y);
      if (!reach[i] || ter[i] !== GROUND || ter[i - N] || !far(x, y, 12) || spots.some(c => Math.hypot(c.x - x, c.y - y) < 27) || chests.some(c => Math.hypot(c.x - x, c.y - y) < 3)) continue;
      spots.push({ s: spots.length, x, y, c: B[bio[i]] });
    }
    // one place with a story of its own in every part of the world, away from towns, but where one comes past
    const marks = [], r4 = rngOf(seed + 313);
    AREAS.forEach((q, a) => {
      let best = null;
      const at_ = []; for (let i = 0; i < N * N; i++) if (area[i] === a && reach[i] && ter[i] === GROUND) at_.push(i);
      for (let g = 0; g < 2400 && at_.length && (g < 900 || !best); g++) {
        const i = at_[r4.int(at_.length)], x = i % N, y = (i / N) | 0, near = Math.min(...sites.map(s => Math.hypot(s.x - x, s.y - y))), other = Math.min(99, ...spots.concat(chests).map(c => Math.hypot(c.x - x, c.y - y)));
        if (x < 6 || y < 7 || x > N - 7 || y > N - 5 || near < (g < 900 ? 3.6 : 2.3) || other < (g < 900 ? 2.5 : 1.5)) continue;
        const v = Math.min(near, 9) + Math.min(other, 5) * 0.5 + r4(); if (!best || v > best[0]) best = [v, x, y];
      }
      // crowded or overgrown: a small clearing at the edge of a way
      for (const wide of best ? [] : [2.9, 2.2, 1.6]) {
        const L = []; for (let y = 6; y < N - 6; y++) for (let x = 6; x < N - 6; x++) { const i = I(x, y); if (area[i] === a && !sea[i] && ter[i] < ROAD && [i + N, i - N, i + 1, i - 1].some(j => reach[j]) && sites.every(s => Math.hypot(s.x - x, s.y - y) > wide)) L.push(i); }
        if (!L.length) continue;
        const i = L[r4.int(L.length)]; ter[i] = GROUND; reach[i] = 1; best = [0, i % N, (i / N) | 0]; break;
      }
      if (best) marks.push({ a, c: q[0], x: best[1], y: best[2] });
    });
    // one sealed vault per region, off the beaten track; again with its own random numbers
    const r3 = rngOf(seed + 991);
    for (let k = 0; k < 5; k++) for (let g = 0; g < 9000; g++) {
      const x = 5 + r3.int(N - 10), y = 5 + r3.int(N - 10), i = I(x, y), e = Math.hypot(x - C, y - C) / C, wide = g < 3000 ? 14 : g < 6000 ? 8 : 4;
      if (bio[i] !== k || !reach[i] || ter[i] !== GROUND || (g < 3000 && e < 0.35) || !far(x, y, wide) || marks.some(c => Math.hypot(c.x - x, c.y - y) < 5) || spots.some(c => Math.hypot(c.x - x, c.y - y) < 4) || chests.some(c => Math.hypot(c.x - x, c.y - y) < 3)) continue;
      const A = [];
      for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) A.push(I(x + a, y + b));
      if (A.some(j => ter[j] === WATER || ter[j] === BRIDGE)) continue;
      for (const j of A) { if (ter[j] !== ROAD) ter[j] = GROUND; reach[j] = 1; }
      sites.push({ id: 'v' + B[k], type: 'vault', c: B[k], x, y, name: 'Vault' });
      break;
    }
    for (const q of [...spots, ...marks]) patch(q.x, q.y, 2.6, 1.8, 2);
    for (const s of sites) if (s.type === 'vault') patch(s.x, s.y, 3.6, 2.4, 4);
    // distance of water to the shore, for its colour
    const deep = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (ter[I(x, y)] === WATER) {
      let d = 4;
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (inside(x + a, y + b) && ter[I(x + a, y + b)] !== WATER) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b)));
      deep[I(x, y)] = d;
    }
    return { seed, N, bio, area, areas: AREAS.map(q => q[1]), inward: M.inward, marks, ter, deep, gnd, deco, sites, chests, spots, events: [], reach };
  }
  // the way from one place to another over ground that can be walked on; roads are preferred
  let wayD = null, wayP = null; // kept between calls: the world is large
  function route(w, a, b) {
    const D = (wayD ??= new Int32Array(N * N)).fill(1e9), P = (wayP ??= new Int32Array(N * N)).fill(-1), at = p => Math.floor(p.y) * N + Math.floor(p.x), s = at(a), e = at(b), ex = e % N, ey = (e / N) | 0, Q = [];
    // steps so far plus the steps that are left at least: the search leans towards the goal. Whole steps, so that a list per distance is enough
    const left = i => Math.abs((i % N) - ex) + Math.abs(((i / N) | 0) - ey), {ter, reach} = w;
    D[s] = 0; Q[left(s)] = [s];
    for (let d = left(s); d < Q.length; d++) { const L = Q[d]; if (!L) continue; for (let k = 0; k < L.length; k++) {
      const i = L[k];
      if (D[i] + left(i) < d) continue;
      if (i === e) { d = Q.length; break; }
      for (const j of [i + 1, i - 1, i + N, i - N]) {
        const n = D[i] + (ter[j] >= ROAD ? 1 : 3);
        if (reach[j] && n < D[j]) { D[j] = n; P[j] = i; (Q[n + left(j)] ??= []).push(j); }
      }
    } }
    const R = [];
    for (let i = e; i >= 0; i = P[i]) R.push([(i % N) + 0.5, Math.floor(i / N) + 0.7]);
    return R.length > 1 ? R.reverse() : [];
  }

  // One floor of a ruin or a castle: rooms on a grid, corridors, a sealed last room, guards, chests, a well and an altar.
  // o: gw, gh: size of the grid; guards, chests: how many; down: a stair instead of a boss in the last room; well, altar: 0 for none
  function dungeon(seed, c, kind, o = {}) {
    const { gw = 3, gh = 3, guards: nG = 4, chests: nC = 3, down = 0, well = 1, altar = 1 } = o, big = gw * gh > 9;
    for (let tryN = 0; ; tryN++) {
      const r = rngOf(seed + tryN * 991), ter = new Uint8Array(N * N).fill(WALL), bio = new Uint8Array(N * N).fill(B.indexOf(c)), I = (x, y) => y * N + x, rooms = [];
      for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
        if (big && r() < 0.12) continue; // no two floors have the same outline
        const w = 6 + r.int(4), h = 5 + r.int(3), x = 36 + gx * 13 + r.int(12 - w), y = 38 + gy * 11 + r.int(10 - h);
        rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1), gx, gy, n: [] });
        for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) ter[I(x + a, y + b)] = GROUND;
      }
      const near = (a, b) => Math.abs(a.gx - b.gx) + Math.abs(a.gy - b.gy) === 1, link = (a, b) => {
        a.n.push(b); b.n.push(a);
        let x = a.cx, y = a.cy;
        const dig = () => { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (ter[I(x + i, y + j)] === WALL) ter[I(x + i, y + j)] = ROAD; };
        const hor = a.gy === b.gy;
        for (let k = 0; k < 2; k++) if (hor === !k) while (x !== b.cx) { dig(); x += Math.sign(b.cx - x); } else while (y !== b.cy) { dig(); y += Math.sign(b.cy - y); }
        dig();
      };
      const In = [r.pick(rooms)];
      while (In.length < rooms.length) {
        const L = In.flatMap(a => rooms.filter(b => near(a, b) && !In.includes(b)).map(b => [a, b]));
        if (!L.length) break;
        const [a, b] = r.pick(L);
        link(a, b); In.push(b);
      }
      if (In.length < rooms.length || rooms.length < 6 + (big ? 4 : 0)) continue;
      const dist = a => { const D = new Map([[a, 0]]), Q = [a]; for (const q of Q) for (const n of q.n) if (!D.has(n)) { D.set(n, D.get(q) + 1); Q.push(n); } return D; };
      const ends = rooms.filter(q => q.n.length === 1);
      if (ends.length < 2) continue;
      const start = r.pick(ends), D = dist(start), last = [...rooms].filter(q => q.n.length === 1).sort((a, b) => D.get(b) - D.get(a))[0];
      if (D.get(last) < 4) continue;
      // one more connection makes a loop, but never into the last room
      const X = rooms.flatMap(a => rooms.filter(b => near(a, b) && !a.n.includes(b) && a !== last && b !== last).map(b => [a, b]));
      if (X.length) link(...r.pick(X));
      if (big) { const Y = X.filter(([a, b]) => !a.n.includes(b)); if (Y.length) link(...r.pick(Y)); }
      // seal the last room: every way in becomes a gate
      const inR = (q, x, y) => x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h;
      for (let y = last.y - 1; y <= last.y + last.h; y++) for (let x = last.x - 1; x <= last.x + last.w; x++) if (!inR(last, x, y) && ter[I(x, y)] !== WALL) ter[I(x, y)] = GATE;
      const reach = new Uint8Array(N * N), Q = [I(start.cx, start.cy)];
      reach[Q[0]] = 1;
      while (Q.length) { const i = Q.pop(); for (const j of [i + 1, i - 1, i + N, i - N]) if (!reach[j] && ter[j] < WALL) reach[j] = 1, Q.push(j); }
      const mid = r.mix(rooms.filter(q => q !== start && q !== last));
      if (mid.some(q => !reach[I(q.cx, q.cy)]) || reach[I(last.cx, last.cy)]) continue;
      const torches = [];
      for (let y = 30; y < 90; y++) for (let x = 30; x < 95; x++) if (ter[I(x, y)] === WALL && ter[I(x, y + 1)] === GROUND && (x * 7 + y * 3) % 5 === 0) torches.push([x, y]);
      const corner = q => ({ x: r() < 0.5 ? q.x : q.x + q.w - 1, y: q.y });
      const guards = mid.slice(0, nG).map((q, i) => ({ i, x: q.cx + 0.5, y: q.cy + 0.6, key: i === 0 }));
      // the rooms behind the guards: a well, an altar, and free places for whatever else happens on this floor
      const free = mid.slice(nG), sites = [{ id: 'exit', type: 'stairs', c, x: start.cx, y: start.cy - 1, name: 'Way out' }], spot = () => free.shift();
      if (well) { const q = spot(); sites.push({ id: 'well', type: 'well', c, x: q.cx, y: q.cy - 1, name: 'Healing well' }); }
      if (altar) { const q = spot(); sites.push({ id: 'altar', type: 'altar', c, x: q.cx, y: q.cy - 1, name: 'Old altar' }); }
      if (down) sites.push({ id: 'down', type: 'down', c, x: last.cx, y: last.cy - 1, name: 'Stairs down' });
      const box = down || nC !== 3 || big ? r.mix(mid.slice(1)).slice(0, nC) : [mid[1], mid[3], mid[6]].filter(Boolean), chests = box.map((q, id) => ({ id, ...corner(q) }));
      // halls get pillars, where nothing stands in the way
      if (big || o.halls) for (const q of mid) if (q.w >= 8 && q.h >= 6 && r() < 0.7) for (const [x, y] of [[q.x + 1, q.y + 1], [q.x + q.w - 2, q.y + 1], [q.x + 1, q.y + q.h - 2], [q.x + q.w - 2, q.y + q.h - 2]]) if (ter[I(x, y)] === GROUND && !chests.some(k => Math.abs(k.x - x) + Math.abs(k.y - y) < 3)) ter[I(x, y)] = WALL;
      const far = [...mid].sort((a, b) => D.get(b) - D.get(a))[0];
      return {
        seed, N, bio, ter, deep: new Uint8Array(N * N), reach, dun: kind, down, dark: o.dark, torches, guards, boss: { x: last.cx + 0.5, y: last.cy + 0.4 }, start: [start.cx + 0.5, start.cy + 1.3], events: [], rooms, sites, chests,
        spots: free.map(q => ({ x: q.cx, y: q.cy - 1 })), far: [far.cx + 0.5, far.cy + 0.6],
        mid: [Math.min(...rooms.map(q => q.x)), Math.max(...rooms.map(q => q.x + q.w)), Math.min(...rooms.map(q => q.y)), Math.max(...rooms.map(q => q.y + q.h))]
      };
    }
  }
  const blocked = (w, x, y) => {
    const X = Math.floor(x), Y = Math.floor(y);
    if (X < 0 || Y < 0 || X >= N || Y >= N) return true;
    const t = w.ter[Y * N + X];
    return (t >= 1 && t <= 3) || t >= WALL;
  };

  // ---------- pixels ----------
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PAL0 = {
    //      ground shades (dark to light), road, shore, water deep/mid/light
    W: { g: ['#8fb04f', '#a3c25c', '#b7d06c', '#c9dc83'], r: ['#c9a86a', '#b8955a'], s: '#e2d199', w: ['#2f7fb0', '#3f97c4', '#62b6d6'] },
    U: { g: ['#5fa583', '#74b892', '#8ac9a1', '#a4d8b0'], r: ['#d8c795', '#c5b17e'], s: '#efe0b0', w: ['#1c62a5', '#2a7dbf', '#52a8da'] },
    B: { g: ['#4a4e43', '#565b4c', '#636856', '#737661'], r: ['#7d6f5d', '#6b5f50'], s: '#5d5a48', w: ['#2b3a38', '#374a43', '#4d6354'] },
    R: { g: ['#96583a', '#a86745', '#b97752', '#c98a63'], r: ['#d3a777', '#bf9263'], s: '#c79a6c', w: ['#a83212', '#dc5a16', '#ffab36'] },
    G: { g: ['#2f7038', '#3a8042', '#47904b', '#5ba156'], r: ['#a88a5a', '#94774b'], s: '#a5a56a', w: ['#1f6a78', '#2c8290', '#4aa7ad'] },
    X: { g: ['#6d6480', '#7a708d', '#887e9b', '#998fab'], r: ['#b5a9bd', '#a094aa'], s: '#8d84a0', w: ['#3a2f60', '#4b3d7a', '#6d5ba0'] }
  };
  let PAL = PAL0;
  const RGB = {}, colours = () => { for (const k in PAL) RGB[k] = { g: PAL[k].g.map(hex), r: PAL[k].r.map(hex), s: hex(PAL[k].s), w: PAL[k].w.map(hex) }; };
  colours();
  function theme(t) {
    TH = { ...BASE, ...t };
    PAL = { ...PAL0, ...t?.pal };
    TREES = { ...TREES0, ...t?.leaf };
    colours();
  }
  const cv = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const shade = (h, f) => '#' + hex(h).map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))).toString(16).padStart(2, '0')).join('');
  // Finer pixels: every pixel becomes k x k small ones with smooth diagonals (Scale2x / Scale3x), then light on the
  // upper left edges, shade on the lower right ones, an outline in the colour of its neighbour and a little grain.
  // grain: 0 to 1; bare: ground without an outline
  const LINE = (255 << 24 | 26 << 16 | 18 << 8 | 24) >>> 0;
  function fine(c, k, grain = 0.05, bare = 0) {
    const w = c.width, h = c.height, W = w * k, H = h * k, o = cv(W, H), x = o.getContext('2d'), im = x.createImageData(W, H);
    const s = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), d = new Uint32Array(im.data.buffer);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = j * w + i, e = s[p], up = j ? p - w : p, dn = j < h - 1 ? p + w : p, lf = i ? -1 : 0, rt = i < w - 1 ? 1 : 0;
      const B_ = s[up], D_ = s[p + lf], F_ = s[p + rt], H_ = s[dn], q = j * k * W + i * k;
      if (B_ === H_ || D_ === F_) { for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) d[q + a * W + b] = e; continue; }
      if (k === 2) {
        d[q] = D_ === B_ ? D_ : e; d[q + 1] = B_ === F_ ? F_ : e; d[q + W] = D_ === H_ ? D_ : e; d[q + W + 1] = H_ === F_ ? F_ : e;
      } else {
        const A = s[up + lf], C_ = s[up + rt], G = s[dn + lf], I = s[dn + rt], db = D_ === B_, bf = B_ === F_, dh = D_ === H_, hf = H_ === F_;
        d[q] = db ? D_ : e; d[q + 1] = (db && e !== C_) || (bf && e !== A) ? B_ : e; d[q + 2] = bf ? F_ : e;
        d[q + W] = (db && e !== G) || (dh && e !== A) ? D_ : e; d[q + W + 1] = e; d[q + W + 2] = (bf && e !== I) || (hf && e !== C_) ? F_ : e;
        d[q + 2 * W] = dh ? D_ : e; d[q + 2 * W + 1] = (dh && e !== I) || (hf && e !== G) ? H_ : e; d[q + 2 * W + 2] = hf ? F_ : e;
      }
    }
    const u = bare ? d : d.slice(), mul = (v, f) => { const r = Math.min(255, (v & 255) * f), g = Math.min(255, ((v >> 8) & 255) * f), b = Math.min(255, ((v >> 16) & 255) * f); return ((v & 0xff000000) | (b << 16) | (g << 8) | r) >>> 0; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const p = j * W + i, v = u[p];
      if (v >>> 24 < 200) continue;
      let n = Math.imul(i + 71, 374761393) + Math.imul(j + 13, 668265263);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      n = ((n ^ (n >>> 16)) >>> 0) / 4294967296 - 0.5;
      if (bare) {
        const m = (256 * (1 + n * grain)) | 0, q = ((v & 255) * m) >> 8, g = (((v >> 8) & 255) * m) >> 8, b = (((v >> 16) & 255) * m) >> 8;
        d[p] = (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (q > 255 ? 255 : q)) >>> 0;
        continue;
      }
      const T_ = j ? u[p - W] : 0, L = i ? u[p - 1] : 0, R = i < W - 1 ? u[p + 1] : 0, U = j < H - 1 ? u[p + W] : 0;
      if (v === LINE) {
        // the outer line gets thinner, the rest takes on the colour next to it
        if (!(T_ >>> 24) || !(L >>> 24) || !(R >>> 24) || !(U >>> 24)) { d[p] = k > 2 ? 0 : v; continue; }
        const m = U !== LINE ? U : R !== LINE ? R : T_ !== LINE ? T_ : L;
        if (m !== LINE && m >>> 24 > 200) d[p] = mul(m, 0.34);
      } else {
        const lit = T_ === LINE || L === LINE, dim = U === LINE || R === LINE;
        d[p] = mul(v, (1.05 - (j / H) * 0.12) * (lit && !dim ? 1.2 : dim && !lit ? 0.8 : 1) * (1 + n * grain));
      }
    }
    x.putImageData(im, 0, 0);
    o.k = k;
    return o;
  }
  const TREES0 = {
    W: ['#4d7a2e', '#6a9a3a', '#86b548', '#a8cc5c'], U: ['#2a7a55', '#3a9668', '#55b07c', '#7cc895'], B: ['#3f4f34', '#56683f', '#6f8250', '#8a9c66'], G: ['#143f22', '#1e5a2c', '#2f7638', '#4a9348'],
    R: ['#5e4a26', '#7a5f2e', '#94763a', '#ae8f4c'], X: ['#3d3358', '#54467a', '#6d5c98', '#8a78b5']
  };
  let TREES = TREES0;
  // One picture from land.js or places.js in whole pixels; Q: its size. Light goes on a layer of its own
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const PAD = 6, FINE = 2; // FINE: small pixels per pixel of the map. Land, trees, houses and figures all use the same small ones
  const stamp = (...a) => drain(stampSteps(...a));
  function* stampSteps([hw, h, draw], size, seed, o, v) {
    const Q = size * FINE;
    const mx = Math.ceil(hw * Q) + 1, my = Math.ceil(h * Q), W = mx * 2, H = my + Math.ceil(PAD * Q), w4 = W * SS, big = cv(w4, H * SS), x = big.getContext('2d', { willReadFrequently: true }), light = cv(W, H), l = light.getContext('2d', { willReadFrequently: true });
    x.setTransform(Q * SS, 0, 0, Q * SS, mx * SS, my * SS);
    const g = new Land(x, seed);
    g.low = l; g.roof = o.roof; g.snow = o.snow; g.story = TH.id;
    draw(g, v == null ? o : o.c, v);
    yield;
    const { G, c, put, d, y, im } = yield* squares(x, g, 'land' + seed + o.c + o.roof + o.stone + hw + ',' + h + ',' + Q, W, H, w4, 40, 90);
    // light in three steps, the outer one loosely dotted
    const q = l.getImageData(0, 0, W, H).data;
    for (let i = 0; i < W * H; i++) { const a = q[i * 4 + 3]; const X_ = i % W, Y_ = (i / W) | 0, th = (BAYER[(Y_ & 3) * 4 + (X_ & 3)] + 0.5) / 16, e = Math.floor(a / 24 + th) * 24; if (e < 24) continue; put(i, (q[i * 4] << 16) | (q[i * 4 + 1] << 8) | q[i * 4 + 2], Math.min(150, e * 0.8)); }
    ink(G, W, H, put); y.putImageData(im, 0, 0);
    c.k = Q; c.hw = mx / Q; c.h = h;
    return c;
  }
  const placeOf = s => PLACE[`${TH.id}:${s.type}:${s.c}`] || PLACE[`${TH.id}:${s.type}`] || PLACE[`s:${s.type}`] || PLACE[s.type];

  // people and creatures at a roadside scene, and the titan inside the ring: [look, right, down, size, facing left]
  const folk = (body, hair, o = {}) => ({ k: 'man', skin: '#eab98e', body, hair, ...o });
  const CREW = {
    2: [[folk('#5d6f8f', '#5a3a22', { hat: 'hood', cape: '#46506a' }), 27, 30, 0.72, 1]],
    6: [[{ k: 'wing', body: '#4a6fb5', fig: 'zendikar-sphinx' }, 18, 25, 0.78, 1]],
    7: [[folk('#a5452f', '#c9c4ba', { arm: 'sword', hat: 'helm' }), 28, 31, 0.72, 1]],
    stage: [[folk('#8a3f8f', '#2a1c16', { hat: 'hood', cape: '#c9a040' }), 34, 31, 0.7, 1]],
    tent: [[folk('#3f8f86', '#8a3a22', { cape: '#2f5f6a' }), 4, 32, 0.7]],
    desk: [[folk('#3a3a4c', '#e8e4da', { cape: '#2a2838' }), 36, 31, 0.7, 1]],
    forge: [[folk('#7a3a24', '#1a1210', { skin: '#a86a4a' }), 38, 31, 0.72, 1]],
    boat: [[folk('#5d6f8f', '#5a3a22', { hat: 'hood' }), 26, 25, 0.62, 1]],
    camp: [[folk('#5d6f8f', '#4a3020', { arm: 'spear' }), 6, 28, 0.72], [folk('#8a4a3a', '#7a2f1c', { cape: '#5a3040' }), 32, 28, 0.7, 1], [folk('#6f7a4a', '#caa24a', { skin: '#c98f68' }), 12, 31, 0.52]],
    dice: [[{ k: 'man', body: '#6a4a2a', fig: 'zendikar-tuktuk' }, 18, 21, 0.7]]
  };
  const TITAN = [[{ k: 'drone', body: '#b9a6d9', fig: 'zendikar-last' }, 0, -12, 1.35]], ringed = s => s.type === 'final' && TH.id === 'z' && TITAN;
  const pz = z => Math.max(1, Math.round(z / 2)); // how large a pixel of a figure is on the map: as small as the pixels of trees and houses, always whole ones
  // draws them over a scene whose upper left corner is at X, Y; z: size of a map pixel, K: small pixels in it
  function crew(x, list, K, z, X, Y, t, seed = 0, now = 0) {
    list.forEach(([L, a, b, k, left], i) => {
      const im = shot(L, k * K * 0.93, 0, 0, frameOf(L, t, seed + i * 31, 0), now), h = z / K; // the same small pixels as everywhere
      x.save(); x.translate(Math.round(X + a * z), Math.round(Y + b * z)); if (left) x.scale(-1, 1);
      x.drawImage(im, -im.l * h, -im.u * h, im.width * h, im.height * h); x.restore();
    });
  }

  // specks of light around bosses and well known names
  function motes(x, L, t, cx, by, z, front) {
    const col = { drone: '#d9b8f2', dragon: '#ffb347', wing: '#fff3c0', worm: '#8fe3ee', beast: '#c8f08a', spider: '#ff9a8a' }[L.k] || L.trim || L.cape || '#ffe9a8';
    for (let i = front; i < 8; i += 2) {
      const p = (t * (0.28 + (i % 3) * 0.06) + i * 0.37) % 1, a = Math.sin(i * 2.4 + t * 0.9) * (9 + (i % 3) * 2), e = p < 0.6 ? 2 : 1;
      x.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      x.fillStyle = i % 4 < 2 ? shade(col, 0.35) : col;
      x.fillRect(Math.round(cx + a * z), Math.round(by - (2 + p * 25) * z), Math.max(1, Math.round((e * z) / 2)), Math.max(1, Math.round((e * z) / 2)));
    }
    x.globalAlpha = 1;
  }

  const speck = (a, b) => { const n = Math.imul(Math.imul(a, 374761393) + Math.imul(b, 668265263) ^ 0x5bd1e995, 1274126177); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  function renderer(w) {
    const nz = noise(w.seed + 11), CH = 16, chunks = new Map(), r0 = rngOf(w.seed + 5), var_ = Uint8Array.from({ length: N * N }, () => r0.int(256));
    const at = (A, x, y) => A[Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))];
    const K = FINE;
    const store = {}, low = new Uint8Array(N * N);
    for (const s of [...w.sites, ...(w.spots || []), ...w.chests]) { const big = s.type && !/shrine|well|stairs|altar/.test(s.type), [l, d] = s.type === 'final' ? [4, 4] : big ? [3, 3] : [1, 2]; for (let j = 0; j <= d; j++) for (let i = -l; i <= l; i++) { const X = Math.floor(s.x) + i, Y = Math.floor(s.y) + j; if (X >= 0 && Y >= 0 && X < N && Y < N) low[Y * N + X] = 1; } }
    // what grows and stands in a region: TH.tree and TH.rock name one kind or several that take turns
    const SIZES = [0.8, 0.9, 1, 1.1], thingJob = (kind, b, v, q) => [kind + b + v + q, () => {
      if (kind === 'deco') return stampSteps(decoArt(TH.id, b, v), v < 9 ? 1.22 : 1.05, v * 31 + b.charCodeAt(0), { c: b, roof: '#8a5a45' });
      const L = [].concat(TH[kind][b] || 'rock'), n = L[v % L.length], P = PROP[n], built = /house|gothic|domes|boiler|rotfarm|rubble/.test(n);
      const c = kind === 'rock' && !built ? TH.rockc[b] || '#8a5a45' : built ? TH.built?.[b] || TH.stone[b] : (TREES[b] || TREES0.G)[1];
      return stampSteps(P, Math.min(1, 44 / P[1]) * SIZES[q >> 1] * (q & 1 ? 0.55 : 1), v * 77 + b.charCodeAt(0), { c, roof: TH.roof[b], snow: (TH.snow ?? 'R').includes(b) }, Math.floor(v / L.length) % 4);
    }];
    const foot = (g, w_, s) => {
      const i = s.y * N + s.x, P = PAL[B[w.bio[i]]], paved = TH.pave[B[w.bio[i]]];
      for (let k = 0; k < w_ * 0.9; k++) {
        const x = g.j(w_ * 0.86), y = 2.4 + g.r() * 2.4 - Math.abs(x) / w_ * 2; if (Math.abs(x) < 6) continue;
        if (paved || g.r() < 0.3) { g.ell(g.r() < 0.5 ? P.r[1] : P.g[1], x, y, 0.8 + g.r() * 1.3, 0.6 + g.r() * 0.5, 0, { l: 0.5, d: 0.3 }); }
        else for (let j = -1; j < 2; j++) g.line(P.g[(k + j + 4) % 4], 0.7, x + j * 0.8, y, x + j * 1.5, y - 1.8 - g.r() * 2.4);
      }
    };
    const siteJob = (s, held, front, map) => ['s' + s.id + (s.grown ? 'g' + s.grown : '') + (held || '') + (front || '') + (map ? 'm' : ''), () => {
      const P0 = front ? PLACE['z:front'] : s.type === 'town' ? townArt(TH.id, s, map) : placeOf(s), P = !map ? P0 : [P0[0], P0[1], (g, o) => { g.map = 1; P0[2](g, o); foot(g, P0[0], s); }];
      return stampSteps(!held || s.type !== 'town' ? P : [P[0], P[1] + 8, (g, o) => {
        P[2](g, o);
        const y = -P[1] * 0.62, f = TH.flag || { W: '#ffe9a8', U: '#3f8fe0', B: '#3a2a4a', R: '#e0341c', G: '#2f8a34' }[held];
        g.line('#1b1420', 1.7, 0, 0, 0, y - 24); g.line('#7a6a5a', 0.7, 0, 0, 0, y - 24); g.poly(f, [0.8, y - 23, 8, y - 21, 17, y - 24, 14.4, y - 17, 17, y - 10, 8, y - 12, 0.8, y - 9], { d: 1.1 }); g.poly('#1b1420', [6, y - 17, 8.4, y - 20, 11, y - 17, 8.4, y - 13], { flat: 1, l: 0 });
      }], 1, 77, { roof: TH.roof[s.c] || '#8a78b5', stone: TH.stone[s.c] || '#8f93a6', glow: GLOW[s.c] || GLOW.X });
    }];
    // a picture right now, or in small steps ahead of time
    const made = ([id, f]) => (store[id] ??= drain(f())), thing = (...a) => made(thingJob(...a)), siteArt = (...a) => made(siteJob(...a));
    function* ahead([id, f]) { if (store[id]) return; const im = yield* f(); store[id] ??= im; }
    // for panels: the same picture with everybody in it
    const withCrew = (im, list, dx, dy, front) => { if (!list) return im; const c = cv(im.width, im.height), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0); crew(x, list, im.k, im.k, (im.hw + dx) * im.k, (im.h + dy) * im.k, 0, 0, 1); if (front) x.drawImage(front, 0, 0); return c; };
    const siteImg = (s, held) => withCrew(siteArt(s, held), ringed(s), 0, 0, ringed(s) && siteArt(s, held, 1));
    const evJob = k => ['e' + k, () => stampSteps(PLACE['e:' + k], 1, 77, { stone: '#8f93a6', roof: { r: '#7a4a3a', i: '#4a4656' }[TH.id] || '#a8553a', glow: GLOW.X })], evArt = k => made(evJob(k)), evImg = k => withCrew(evArt(k), CREW[k], -18, -30);
    const small = n => (store[n] ??= stamp(PLACE[n], 1, 5, {}));
    const hall = w.dun ? HALLS.furnish(w, TH.id, var_) : null, hallArt = n => (store[n] ??= stamp(PLACE[n], 1, 5, HALLS.art(hall.q)));
    // a piece of land is made in two steps, so that warm() can spread the work over several frames
    const raw = new Map(), half = new Map(), keyOf = (cx, cy) => K + ':' + cx + ',' + cy;
    function chunk(cx, cy) {
      const k = keyOf(cx, cy);
      let c = chunks.get(k);
      if (c) chunks.delete(k);
      else {
        const at_ = cx + ',' + cy, b = half.get(at_) || fine(raw.get(at_) || ground(cx, cy), K, w.dun ? 0.1 : 0.07, 1);
        raw.delete(at_); half.delete(at_);
        c = w.dun ? b : detail(b, cx, cy);
      }
      chunks.set(k, c);
      if (chunks.size > 60) chunks.delete(chunks.keys().next().value);
      return c;
    }
    // prepares the land just outside the view: ground, trees and buildings, a few milliseconds per frame
    let job = null, was = null, lead = [0, 0];
    function warm(x0, x1, y0, y1, X, Y) {
      if (was) { const d = Math.hypot(X - was[0], Y - was[1]); if (d > 3) lead = [0, 0]; else if (d > 0.002) lead = lead.map((q, i) => q * 0.8 + ([X, Y][i] - was[i]) / d * 0.2); else lead = lead.map(q => q * 0.98); }
      was = [X, Y];
      const M = Math.ceil(N / CH) - 1, end = performance.now() + (Math.hypot(...lead) > 0.3 ? 7 : 4);
      do {
        if (job) { if (job.next().done) job = null; continue; }
        // the piece that will be seen first: near, and where the traveler is heading
        let best = null, low_ = 1e9;
        for (let cy = Math.max(0, y0 - 1); cy <= Math.min(M, y1 + 1); cy++) for (let cx = Math.max(0, x0 - 1); cx <= Math.min(M, x1 + 1); cx++) if (!chunks.has(keyOf(cx, cy))) {
          const dx = (cx + 0.5) * CH - X, dy = (cy + 0.5) * CH - Y, v = Math.hypot(dx, dy) - (dx * lead[0] + dy * lead[1]) * 1.2;
          if (v < low_) low_ = v, best = [cx, cy];
        }
        if (!best) return;
        job = prepare(...best);
      } while (performance.now() < end);
    }
    const kindOf = i => { const v = var_[i], t = w.ter[i], q = w.deco?.[i]; if (q) return ['deco', B[q >> 5], q & 31, 0]; return [t === TREE ? 'tree' : 'rock', B[w.bio[i]], (v ^ ((i % N) * 5 + ((i / N) | 0) * 3)) & 7, ((v >> 3) & 3) * 2 + low[i]]; };
    function* prepare(cx, cy) {
      raw.set(cx + ',' + cy, yield* groundOf(cx, cy));
      if (raw.size > 6) raw.delete(raw.keys().next().value);
      yield;
      if (!w.dun) {
        for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) { const i = (cy * CH + ty) * N + cx * CH + tx; if ((w.ter[i] === TREE || w.ter[i] === ROCK) && !store[kindOf(i).join('')]) { yield* ahead(thingJob(...kindOf(i))); yield; } }
        for (const s of w.sites) if (Math.floor(s.x / CH) === cx && Math.floor(s.y / CH) === cy) { yield* ahead(siteJob(s, 0, 0, 1)); yield; }
        for (const e of w.events) if (Math.floor(e.x / CH) === cx && Math.floor(e.y / CH) === cy) { yield* ahead(evJob(warm.art ? warm.art(e.k) : e.k)); yield; }
      }
      const at_ = cx + ',' + cy;
      if (raw.has(at_)) { half.set(at_, fine(raw.get(at_), K, w.dun ? 0.1 : 0.07, 1)); raw.delete(at_); if (half.size > 4) half.delete(half.keys().next().value); yield; }
      chunk(cx, cy);
    }
    // the ground of a piece at once, or in small steps
    const ground = (cx, cy) => { const g = groundOf(cx, cy); for (;;) { const q = g.next(); if (q.done) return q.value; } };
    const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), soilAt = (k, X, Y, P, g) => {
      const G_ = P.g[Math.max(0, Math.min(3, Math.floor(g * 4)))], R_ = P.r[g > 0.5 ? 1 : 0], n = speck(X, Y), f = (c, q) => c.map(v => Math.min(255, v * q));
      if (k === 1 || k === 7) { const h = k === 1 ? 4 : 9, wd = k === 1 ? 6 : 13, r = Math.floor(Y / h), a = (((X + (r % 2) * (wd >> 1)) % wd) + wd) % wd, b = ((Y % h) + h) % h, c = mixed(R_, [150, 146, 150], k === 1 ? 0.45 : 0.6); return !a || !b ? f(c, 0.74) : a === 1 || b === 1 ? f(c, 1.1) : f(c, 0.92 + speck(r, Math.floor((X + (r % 2) * (wd >> 1)) / wd)) * 0.16); }
      if (k === 8) { const h = 11, a = ((X % h) + h) % h, b = ((Y % h) + h) % h, c = mixed(R_, [236, 226, 208], 0.5); return !a || !b ? f(c, 0.85) : (Math.floor(X / h) + Math.floor(Y / h)) % 2 ? f(c, 0.95) : c; }
      if (k === 3) { const a = ((Y % 5) + 5) % 5; return a < 2 ? mixed(R_, [92, 62, 36], 0.55) : a === 4 ? mixed(G_, [214, 184, 84], n < 0.5 ? 0.65 : 0.35) : mixed(G_, [150, 160, 60], n < 0.4 ? 0.5 : 0.2); }
      if (k === 4) return mixed(G_, n < 0.12 ? [30, 26, 30] : [96, 88, 88], 0.6);
      if (k === 5) return mixed(G_, n < 0.16 ? [58, 70, 42] : R_, n < 0.16 ? 0.7 : 0.5);
      if (k === 6) return mixed(R_, [238, 218, 168], n < 0.14 ? 0.2 : 0.5);
      return n < 0.1 ? f(R_, 0.86) : g > 0.72 ? mixed(R_, G_, 0.5) : R_;
    };
    function* groundOf(cx, cy) {
      const S = CH * T, c = cv(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), D = im.data;
      if (w.dun) { yield* HALLS.paint(w, TH.id, var_, nz, x, D, im, cx, cy, S); return c; }
      const jx = (a, b) => (nz(a / 9, b / 9) - 0.5) * 13 + (nz(a / 3.1, b / 3.1) - 0.5) * 4;
      let trod = false; // is there any ground here that people have changed?
      for (let b = -2; b < CH + 2 && !trod; b++) for (let a = -2; a < CH + 2; a++) if (at(w.gnd, cx * CH + a, cy * CH + b)) { trod = true; break; }
      for (let j = 0; j < S; j++) { if (j % 24 === 23) yield; for (let i = 0; i < S; i++) {
        const X = cx * S + i, Y = cy * S + j, u = jx(X, Y), v = jx(X + 700, Y + 300), tx = Math.floor((X + u) / T), ty = Math.floor((Y + v) / T);
        let t = at(w.ter, tx, ty);
        const b = B[at(w.bio, tx, ty)], P = RGB[b], g = nz.fbm(X / 26, Y / 26) * 1.5 + (speck(X, Y) > 0.2 ? 0 : 0.12) + nz(X / 2.3, Y / 2.3) * 0.35 - 0.45;
        const road = at(w.ter, Math.floor((X + u * 0.45) / T), Math.floor((Y + v * 0.45) / T)) === ROAD, straight = at(w.ter, Math.floor(X / T), Math.floor(Y / T)), rag = trod ? (speck(X + 5, Y + 9) - 0.5) * 9 : 0, soil = trod && (at(w.gnd, Math.floor((X + u * 1.3 + rag) / T), Math.floor((Y + v * 1.3 + rag) / T)));
        let col;
        if (straight === BRIDGE) {
          const px = ((X % T) + T) % T, py = ((Y % T) + T) % T, xx = Math.floor(X / T), yy = Math.floor(Y / T), dry = q => q >= 4 || q === 0;
          const hor = dry(at(w.ter, xx - 1, yy)) && dry(at(w.ter, xx + 1, yy)), q = hor ? px : py, e = hor ? py : px;
          col = e < 2 || e > 13 ? [84, 56, 34] : q % 4 === 0 ? [116, 80, 48] : [158, 114, 70];
        } else if (t === WATER) {
          const near = (a, z) => at(w.ter, Math.floor((X + u + a) / T), Math.floor((Y + v + z) / T)) !== WATER;
          const d = at(w.deep, tx, ty), wv = nz(X / 11, Y / 4);
          col = near(-2, 0) || near(2, 0) || near(0, -2) || near(0, 2) ? (TH.foam[b] || [214, 240, 244]) : P.w[d > 2 ? (wv > 0.8 ? 1 : 0) : d > 1 ? (wv > 0.45 ? 1 : 0) : wv > 0.5 ? 2 : 1];
        } else if (soil && !road && (soil === 3 || nz.fbm(X / 41 + 9, Y / 41 + 3) + rag * 0.006 < 0.62)) col = soilAt(soil, X, Y, P, g);
        else if (road) col = P.r[g > 0.55 || speck(X, Y) < 0.09 ? 1 : 0];
        else {
          col = P.g[Math.max(0, Math.min(3, Math.floor(g * 4)))];
          const pv = TH.pave[b];
          if (pv) { const yy = ((Y % 1e4) + 1e4) % 1e4, o = pv > 9 ? 0 : (Math.floor(yy / pv) % 2) * (pv >> 1), xx = (((X + o) % pv) + pv) % pv, q = yy % pv; if (!xx || !q) col = col.map(v => v * 0.8); else if (xx === 1 || q === 1) col = col.map(v => Math.min(255, v * 1.07)); }
          for (const [a, z] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) if (at(w.ter, Math.floor((X + u + a) / T), Math.floor((Y + v + z) / T)) === WATER) col = P.s;
        }
        const p = (j * S + i) * 4;
        D[p] = col[0]; D[p + 1] = col[1]; D[p + 2] = col[2]; D[p + 3] = 255;
      } }
      x.putImageData(im, 0, 0);
      // small things on the ground
      for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
        const X = cx * CH + tx, Y = cy * CH + ty;
        if (X < 0 || Y < 0 || X >= N || Y >= N || w.ter[Y * N + X] || w.gnd?.[Y * N + X]) continue;
        const v = var_[Y * N + X], b0 = B[w.bio[Y * N + X]], b = TH.decor[b0] || b0, a = tx * T + (v % 11) + 2, z = ty * T + ((v >> 3) % 11) + 2, R = (col, i, j, ww, h) => { x.fillStyle = col; x.fillRect(a + i, z + j, ww, h); };
        if (v > 150) continue;
        if (v < 70) { if (TH.pave[b0]) continue; const g = PAL[b0].g; R(g[0], 0, 0, 1, 3); R(g[0], 2, 1, 1, 2); R(g[3], 1, -1, 1, 3); }
        else if (b === 'none') continue;
        else if (b === 'bone') { R('#efe9dc', 0, 0, 5, 1); R('#efe9dc', 1, 2, 4, 1); R('#cfc6b4', 0, 0, 1, 3); }
        else if (b === 'oil') { R('#0d0d12', 0, 0, 5, 3); R('#0d0d12', 1, -1, 3, 5); R('#5b6480', 1, 0, 2, 1); }
        else if (b === 'ice') { R('#ffffff', 0, 0, 4, 1); R('#a9c4d6', 1, 1, 4, 1); }
        else if (b === 'gem') { R('#ff6a4a', 0, -2, 2, 4); R('#ffd0a0', 0, -2, 1, 2); R('#d8452e', 3, 0, 1, 2); }
        else if (b === 'crate') { if (v % 3) { R('#4b4238', 0, 0, 3, 2); R('#6b5f50', 0, 0, 2, 1); } else { R('#8a5a2a', 0, -3, 6, 6); R('#b8793a', 0, -3, 6, 1); R('#5f3b19', 2, -3, 1, 6); } }
        else if (b === 'W') { const c1 = ['#ffffff', '#f7d94c', '#f08fb0'][v % 3]; R(c1, 0, 0, 2, 2); R(c1, 4, 2, 2, 2); R('#e0a020', 0, 0, 1, 1); }
        else if (b === 'G') { R('#d8452e', 0, 0, 4, 2); R('#fff', 1, 0, 1, 1); R('#efe3cd', 1, 2, 2, 2); }
        else if (b === 'B') { if (v % 2) { R('#d9d3c0', 0, 0, 3, 3); R('#222', 0, 1, 1, 1); R('#222', 2, 1, 1, 1); } else { R('#8a8792', 0, -3, 5, 7); R('#a9a6b0', 0, -3, 1, 7); R('#5a5763', 1, 0, 3, 1); } }
        else if (b === 'R') { R('#6d3f2b', 0, 0, 5, 3); R('#d39a72', 0, 0, 3, 1); }
        else if (b === 'U') { R('#f7efe0', 0, 0, 3, 2); R('#e2a3a0', 1, 0, 1, 2); }
        else { R('#5b5270', 0, 0, 4, 3); R('#b7a9d0', 0, 0, 2, 1); }
      }
      return c;
    }
    // what only small pixels can show: shadows below trees and rocks, blades of grass, pebbles, ripples
    function detail(c, cx, cy) {
      const x = c.getContext('2d'), u = T * K, r = rngOf(w.seed + cx * 977 + cy * 131), R = (col, a, b, e, h) => { x.fillStyle = col; x.fillRect(a | 0, b | 0, e, h); };
      for (let ty = -1; ty < CH; ty++) for (let tx = -1; tx <= CH; tx++) {
        const X = cx * CH + tx, Y = cy * CH + ty;
        if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
        const i = Y * N + X, t = w.ter[i], b = B[w.bio[i]], P = PAL[b], a = tx * u, z = ty * u;
        if (t === TREE || t === ROCK) {
          const q = w.deco?.[i] & 31, e = q > 8 ? 0.5 : q ? 0.86 : t === TREE ? 0.62 : 0.95; x.fillStyle = '#0a08141c';
          for (const k of [1.12, 0.92, 0.7]) { x.beginPath(); x.ellipse(a + u * (0.5 + e * 0.2), z + u * 1.01, u * e * k, u * (q > 8 ? 0.16 : 0.26) * k, 0, 0, 7); x.fill(); }
        }
        if (tx < 0 || ty < 0 || tx >= CH) continue;
        if (t === WATER) {
          for (let n = 0; n < 2; n++) { const e = 2 + r.int(K * 3), q = a + r() * (u - e), l = z + r() * u; R(P.w[2] + '66', q, l, e, 1); if (r() < 0.4) R(P.w[2] + '55', q + 2, l + 2, Math.max(1, e - 3), 1); }
        } else if (t === ROAD) {
          for (let n = 0; n < 3; n++) { const q = a + r() * (u - 4), l = z + r() * (u - 3), e = 1 + r.int(K); R('#00000033', q, l + 1, e + 1, 1); R(shade(P.r[0], 0.3), q, l, e, 1); }
        } else if (t === BRIDGE || t === WALL) continue;
        else if (w.gnd?.[i]) { if (w.gnd[i] !== 3) for (let n = 0; n < 2; n++) { const q = a + r() * (u - 4), l = z + r() * (u - 3), e = 1 + r.int(2); R('#00000026', q, l + 1, e + 1, 1); R(shade(P.r[0], 0.25), q, l, e, 1); } }
        else if (TH.pave[b]) {
          for (let n = 0; n < 3; n++) { const q = a + r() * u, l = z + r() * u; if (r() < 0.5) R(P.g[0], q, l, 1 + r.int(3), 1); else { R(P.g[0], q, l, 1, 2); R(P.g[0], q + 1, l + 2, 1, 2); } R(P.g[3] + '88', a + r() * u, z + r() * u, 1, 1); }
        } else {
          const dry = b === 'R' || b === 'X' || TH.decor[b] === 'ice';
          for (let n = 0; n < 5; n++) {
            const q = a + r() * (u - 4), l = z + r() * (u - 5);
            if (dry) { R(P.g[0], q, l + 1, 2, 1); R(P.g[3], q, l, 1 + r.int(2), 1); if (n === 0 && r() < 0.35) { R(P.g[0], q + 3, l + 1, 3, 1); R(P.g[0], q + 5, l + 2, 1, 2); R(P.g[0], q + 6, l + 4, 2, 1); } }
            else { const g = P.g[r() < 0.5 ? 3 : 0]; R(g, q, l + 1, 1, 3); R(g, q + 2, l, 1, 4); if (r() < 0.5) R(P.g[1], q + 4, l + 2, 1, 2); }
          }
        }
      }
      return c;
    }
    let mini = null;
    const stains = [];
    function minimap() {
      if (mini) return mini;
      mini = cv(N, N);
      const near = i => [1, -1, N, -N].some(d => w.ter[i + d] !== WALL && w.ter[i + d] !== undefined);
      const x = mini.getContext('2d'), im = x.createImageData(N, N);
      for (let i = 0; i < N * N; i++) {
        const P = RGB[B[w.bio[i]]], t = w.ter[i], c = t === WALL ? (w.dun ? (near(i) ? hall.q.F[2].map((v, k) => v * 0.6 + hall.q.A[k] * 0.4) : hall.q.void.map(v => v * 0.7)) : [26, 28, 40]) : t === GATE ? [232, 192, 74] : w.dun ? hall.q.F[3].map(v => v * 0.55 + 74) : t === WATER ? P.w[w.deep[i] > 2 ? 0 : 1] : w.deco?.[i] ? ((w.deco[i] & 31) < 9 ? hex(cotOf(TH.id, B[w.deco[i] >> 5])[1]) : P.r[1]) : t === TREE ? P.g[0].map(v => v * 0.75) : t === ROCK ? hex(TH.rockc[B[w.bio[i]]] || '#8a5a45').map(v => v * 0.72) : t >= 4 ? P.r[0] : P.g[2];
        im.data.set([c[0], c[1], c[2], 255], i * 4);
      }
      x.putImageData(im, 0, 0);
      return mini;
    }
    /* cam: tile at the center; S: {t, night, stain:[{x,y}], actors:[{x,y,look,f,face,flip,name}], held:{siteId:colour}, chests:Set} */
    function draw(x, W, H, z, cam, S) {
      x.imageSmoothingEnabled = false;
      const chest = small('chest'), gate = w.dun && small('gate'), prop = w.dun && small(w.dun === 'castle' ? 'throne' : 'hoard');
      const ox = Math.round(W / 2 - cam.x * T * z), oy = Math.round(H / 2 - cam.y * T * z), px = z * T;
      const x0 = Math.floor(-ox / px), x1 = Math.ceil((W - ox) / px), y0 = Math.floor(-oy / px), y1 = Math.ceil((H - oy) / px);
      for (let cy = Math.floor(y0 / CH); cy <= Math.floor(y1 / CH); cy++) for (let cx = Math.floor(x0 / CH); cx <= Math.floor(x1 / CH); cx++) x.drawImage(chunk(cx, cy), ox + cx * CH * px, oy + cy * CH * px, CH * px, CH * px);
      warm.art = S.art;
      warm(Math.floor(x0 / CH), Math.floor(x1 / CH), Math.floor(y0 / CH), Math.floor(y1 / CH), cam.x, cam.y);
      // land that the enemy holds: blight, oil or red mist
      if (TH.stain) for (const s of S.stain || []) if (s.x > x0 - 9 && s.x < x1 + 9 && s.y > y0 - 9 && s.y < y1 + 9) {
        const v = s.x % 2;
        if (!stains[v]) {
          const c = (stains[v] = cv(256, 208)), y = c.getContext('2d'), im = y.createImageData(256, 208), A = hex(TH.stain[0]), E = hex(TH.stain[1]);
          for (let j = 0; j < 208; j++) for (let i = 0; i < 256; i++) { const d = Math.hypot((i - 128) / 128, (j - 104) / 104) + (nz.fbm(i / 21 + v * 50, j / 21) - 0.5) * 0.95, k = nz(i / 7 + 90, j / 7), net = Math.abs(k - 0.5) < 0.05; if (d < 0.74) im.data.set([...(net ? E : A), (net ? 235 : 200) * Math.min(1, (0.74 - d) * 9)], (j * 256 + i) * 4); }
          y.putImageData(im, 0, 0);
        }
        x.drawImage(stains[v], ox + (s.x + 0.5 - 8) * px, oy + (s.y + 0.5 - 6.5) * px, 16 * px, 13 * px);
      }
      // stains that grow: rats, dust, oil
      for (const s of S.zones || []) if (s.x > x0 - s.r - 1 && s.x < x1 + s.r + 1 && s.y > y0 - s.r - 1 && s.y < y1 + s.r + 1) {
        const id = s.col.join();
        if (!stains[id]) {
          const c = (stains[id] = cv(256, 224)), y = c.getContext('2d'), im = y.createImageData(256, 224), A = hex(s.col[0]), E = hex(s.col[1]);
          for (let j = 0; j < 224; j++) for (let i = 0; i < 256; i++) { const d = Math.hypot((i - 128) / 128, (j - 112) / 112) + (nz.fbm(i / 19, j / 19) - 0.5) * 0.5, k = nz(i / 6 + 40, j / 6); if (d < 0.86) im.data.set([...(k > 0.62 ? E : A), Math.min(1, (0.86 - d) * 6) * (k > 0.62 ? 215 : 185)], (j * 256 + i) * 4); }
          y.putImageData(im, 0, 0);
        }
        const R_ = (s.r / 0.86) * (1 + Math.sin(S.t * 1.3) * 0.012);
        x.drawImage(stains[id], ox + (s.x + 0.5 - R_) * px, oy + (s.y + 0.5 - R_ * 0.875) * px, 2 * R_ * px, 1.75 * R_ * px);
      }
      // glints on the water
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (tx < 0 || ty < 0 || tx >= N || ty >= N || w.ter[ty * N + tx] !== WATER) continue;
        const v = var_[ty * N + tx], p = (S.t * 0.7 + v / 40) % 3;
        if (p < 0.5 && v % 3 === 0) { x.fillStyle = TH.foam[B[w.bio[ty * N + tx]]]?.[2] === 110 ? '#fff0a0aa' : '#ffffff77'; x.fillRect(ox + (tx * T + (v % 10)) * z, oy + (ty * T + ((v >> 2) % 12)) * z, (2 + p * 6) * z, Math.max(1, z / FINE)); }
      }
      const put = (im, wx, wy, flip, k = 1, dip = 0) => {
        k /= im.k;
        const a = im.width * z * k, h = im.height * z * k, X = Math.round(ox + wx * px - a / 2), Y = Math.round(oy + wy * px - h + PAD * z * k * im.k);
        if (dip) {
          // breathing: chest and head sink a little, the feet stay
          const cut = Math.round(im.height * 0.62), hc = cut * z * k;
          x.save(); x.translate(flip ? X + a : X, Y); if (flip) x.scale(-1, 1);
          x.drawImage(im, 0, cut, im.width, im.height - cut, 0, hc, a, h - hc); x.drawImage(im, 0, 0, im.width, cut, 0, dip, a, hc); x.restore();
        } else if (flip) { x.save(); x.translate(X + a, Y); x.scale(-1, 1); x.drawImage(im, 0, 0, a, h); x.restore(); } else x.drawImage(im, X, Y, a, h);
      };
      const shadow = (wx, wy, rw) => { x.fillStyle = '#0a081455'; x.beginPath(); x.ellipse(ox + wx * px, oy + wy * px - z, rw * px, rw * px * 0.42, 0, 0, 7); x.fill(); };
      // below things that do not move: shade with a ragged edge, darkest where they touch the ground
      const shade_ = (wx, wy, rw) => {
        const im = (stains.soft ??= (() => { const c = cv(192, 80), y = c.getContext('2d'), m = y.createImageData(192, 80); for (let j = 0; j < 80; j++) for (let i = 0; i < 192; i++) { const d = Math.hypot((i - 96) / 96, (j - 40) / 40) + (nz(i / 9, j / 6) - 0.5) * 0.3, a = Math.max(0, 1 - d) * 210, q = Math.floor(a / 26 + speck(i, j)) * 26; m.data.set([12, 9, 20, Math.min(84, q)], (j * 192 + i) * 4); } y.putImageData(m, 0, 0); return c; })());
        x.drawImage(im, ox + (wx - rw * 1.25) * px, oy + (wy - rw * 0.44) * px, rw * 2.7 * px, rw * 0.8 * px);
      };
      const rows = new Map(), add = (y, f) => { const k = Math.floor(y * 8); rows.has(k) ? rows.get(k).push(f) : rows.set(k, [f]); };
      for (let ty = y0 - 1; ty <= y1 + 2; ty++) for (let tx = x0 - 1; tx <= x1 + 1; tx++) {
        if (tx < 0 || ty < 0 || tx >= N || ty >= N) continue;
        const i = ty * N + tx, t = w.ter[i], v = var_[i], b = B[w.bio[i]];
        if (t === GATE) add(ty + 1, () => put(gate, tx + 0.5, ty + 0.98));
        else if (t === TREE || t === ROCK) {
          // every one a little different in size and place; low ones in front of a town, so that nothing important is hidden
          const im = thing(...kindOf(i)), k = im.k / FINE;
          const X = tx + 0.5 + ((v >> 3) % 11) / 24 - 0.21, Y = ty + 0.98 - ((v >> 5) % 6) / 16;
          add(ty + 1, () => {
            // what covers the traveler becomes transparent
            const over = ty + 1 > cam.y && Math.abs(X - cam.x) < (im.hw * k) / T + 0.25 && Y - (im.h * k) / T < cam.y - 0.35 && !w.dun;
            if (over) x.globalAlpha = 0.42;
            put(im, X, Y, v & 64, k);
            x.globalAlpha = 1;
          });
        }
      }
      for (const s of w.sites) if (s.x > x0 - 4 && s.x < x1 + 4 && s.y > y0 - 2 && s.y < y1 + 5) add(s.y + 0.98, () => { if (w.dun) shadow(s.x + 0.5, s.y + 0.92, 0.8); else shade_(s.x + 0.5, s.y + 0.84, s.type === 'shrine' ? 1.5 : 2.5); put(w.dun ? siteArt(s, S.held?.[s.id]) : made(siteJob(s, S.held?.[s.id], 0, 1)), s.x + 0.5, s.y + 0.88); if (ringed(s)) { crew(x, TITAN, K, z, ox + (s.x + 0.5) * px, oy + (s.y + 0.88) * px, S.t); put(siteArt(s, 0, 1), s.x + 0.5, s.y + 0.88); }
        // smoke above the houses of a free town
        if (s.type === 'town' && !S.held?.[s.id]) for (const [a, b, o] of [[-15, -42, 0], [21, -44, 0.45]]) for (let n = 0; n < 4; n++) {
          const p = (S.t * 0.16 + n / 4 + o) % 1, e = (1.2 + p * 2) * z; x.fillStyle = `rgba(236,236,244,${0.7 * (1 - p)})`;
          x.fillRect(Math.round(ox + (s.x + 0.5) * px + (a + Math.sin(p * 5 + n) * 2 + p * 5) * z), Math.round(oy + (s.y + 1.25) * px + (b + 14 - p * 15) * z), Math.round(e), Math.round(e));
        } });
      for (const c of w.chests) if (!S.chests.has(c.id) && c.x > x0 - 1 && c.x < x1 + 1 && c.y > y0 - 1 && c.y < y1 + 1) add(c.y + 0.8, () => { shade_(c.x + 0.5, c.y + 0.82, 0.5); put(chest, c.x + 0.5, c.y + 0.86); });
      for (const c of S.scenes?.length ? [...w.events, ...S.scenes] : w.events) if (!S.events?.[c.id] && c.x > x0 - 2 && c.x < x1 + 2 && c.y > y0 - 1 && c.y < y1 + 3) add(c.y + 0.8, () => { shade_(c.x + 0.5, c.y + 0.82, 1.15); const k = S.art ? S.art(c.k) : c.k; put(evArt(k), c.x + 0.5, c.y + 0.9); if (CREW[k]) crew(x, CREW[k], K, z, ox + (c.x + 0.5) * px - 18 * z, oy + (c.y + 1) * px - 32 * z, S.t, c.x * 7 + c.y); });
      if (w.dun && !w.down) add(w.boss.y - 0.45, () => put(prop, w.boss.x, w.boss.y - 0.2));
      if (hall) {
        for (const k of hall.by) if (k.x > x0 - 2 && k.x < x1 + 2 && k.y > y0 - 1 && k.y < y1 + 3) add(k.y, () => { shadow(k.x, k.y + 0.02, 0.5); put(hallArt('h:' + k.k), k.x, k.y, k.flip); });
        for (const k of hall.pillars) { const [a, b] = k.split(',').map(Number); if (a > x0 - 2 && a < x1 + 2 && b > y0 - 1 && b < y1 + 3) add(b + 0.9, () => { shadow(a + 0.62, b + 0.92, 0.62); put(hallArt(HALLS.pillarOf(hall.q)), a + 0.5, b + 0.9); }); }
      }
      for (const [a, b] of w.torches || []) if (a > x0 - 1 && a < x1 + 1 && b > y0 - 1 && b < y1 + 1) add(b + 1, () => { const f = Math.floor(S.t * 9 + a * 3) % 3, q = (col, i, j, e, h) => { x.fillStyle = col; x.fillRect(ox + (a * T + i) * z, oy + (b * T + j) * z, e * z, h * z); }; q('#4b3222', 7, 6, 2, 6); q(hall ? hall.q.fl : '#ff7a1a', 6, 1 + (f & 1), 4, 6 - (f & 1)); q(hall ? '#fff6d8' : '#ffe14a', 7, 3, 2, 3); });
      fresh = 0;
      for (const a of S.actors) add(a.y, () => {
        const F = figure(a.look), [l, r, u, d] = F.box, wide = Math.min(1.7, (l + r) / 52), t = S.t, sd = a.seed || 0;
        const X = Math.round(ox + a.x * px), Y = Math.round(oy + a.y * px), h = pz(z), im = shot(a.look, QF, a.walk ? 1 : 0, a.face === 'u' ? 1 : 0, frameOf(a.look, t, sd, a.walk));
        const M = motion(a.look, t, sd, a);
        shadow(a.x, a.y + 0.04, Math.max(0.3, wide * (a.high ? 1.3 : 0.68)) * (1 - Math.min(0.3, M.up * 0.035)));
        // dust behind running feet
        if (a.walk && !w.dun && !a.high) for (let i = 0; i < 3; i++) { const p = (t * 2.2 + i / 3 + sd) % 1, e = Math.max(1, Math.round((1.4 + p * 2.2) * z)); x.fillStyle = `rgba(236,226,200,${0.4 * (1 - p)})`; x.fillRect(Math.round(X - (a.flip ? -1 : a.face === 'r' || a.hunt ? 1 : 0) * (3 + p * 7) * z - e / 2 + (i - 1) * z), Math.round(Y - (0.6 + p * 3) * z), e, e); }
        if (a.star) motes(x, a.look, t, X, Y + 1.6 * z, z * 0.67 * Math.max(1, F.tall / 30), 0);
        x.save(); x.translate(X, Math.round(Y - M.up * z - (a.high || 0) * px)); if (a.flip) x.scale(-1, 1);
        x.drawImage(im, Math.round(M.step * z - im.l * h), Math.round(-im.u * h), im.width * h, im.height * h); x.restore();
        if (a.star) motes(x, a.look, t, X, Y + 1.6 * z, z * 0.67 * Math.max(1, F.tall / 30), 1);
      });
      for (const k of [...rows.keys()].sort((a, b) => a - b)) for (const f of rows.get(k)) f();
      // night: blue veil with a pool of light around the traveler and the towns
      if (S.night > 0.02) {
        const V = (draw.v ??= cv(1, 1)), q = 4;
        if (V.width !== Math.ceil(W / q) || V.height !== Math.ceil(H / q)) { V.width = Math.ceil(W / q); V.height = Math.ceil(H / q); }
        const y = V.getContext('2d');
        y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, V.width, V.height); y.fillStyle = `rgba(${w.dun ? hall.q.veil : '14,16,58'},${(w.dun ? (w.dark ? 0.9 : 0.64) : 0.52) * S.night})`; y.fillRect(0, 0, V.width, V.height);
        y.globalCompositeOperation = 'destination-out';
        const lamp = (wx, wy, rad, a) => { const X = (ox + wx * px) / q, Y = (oy + wy * px) / q, R = (rad * px) / q, g = y.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(X - R, Y - R, 2 * R, 2 * R); };
        lamp(cam.x, cam.y - 0.5, w.dark ? 3.6 : 6, 0.9);
        for (const a of S.actors) if (a.hunt) lamp(a.x, a.y - 0.5, 2, 0.7);
        for (const [a, b] of w.torches || []) if (Math.abs(a - cam.x) < 24 && Math.abs(b - cam.y) < 16) lamp(a + 0.5, b + 0.8, 3.4 + Math.sin(S.t * 7 + a) * 0.2, 0.62);
        for (const s of w.sites) if (Math.abs(s.x - cam.x) < 34 && Math.abs(s.y - cam.y) < 24) lamp(s.x + 0.5, s.y - 0.8, s.type === 'town' ? 9 : 3, 0.8);
        if (hall && !w.dark) for (const [a, b, rad, k] of hall.lamps) if (Math.abs(a - cam.x) < 24 && Math.abs(b - cam.y) < 16) lamp(a, b, rad + Math.sin(S.t * 5 + a * 3) * 0.12, k);
        x.imageSmoothingEnabled = true; x.drawImage(V, 0, 0, W, H);
        // the colour of the light
        if (hall) {
          y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, V.width, V.height);
          const [cr, cg, cb] = hall.q.G, tint = (wx, wy, rad, a) => { const X = (ox + wx * px) / q, Y = (oy + wy * px) / q, R = (rad * px) / q; if (X < -R || Y < -R || X > V.width + R || Y > V.height + R) return; const g = y.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`); g.addColorStop(0.4, `rgba(${cr},${cg},${cb},${a * 0.36})`); g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); y.fillStyle = g; y.fillRect(X - R, Y - R, 2 * R, 2 * R); };
          if (!w.dark) for (const [a, b] of w.torches) tint(a + 0.5, b + 0.3, 3 + Math.sin(S.t * 7 + a) * 0.15, 0.36);
          for (const [a, b, rad, k] of hall.lamps) tint(a, b, rad * 0.9 + Math.sin(S.t * 5 + a * 3) * 0.1, k * (w.dark ? 0.2 : 0.42));
          x.globalCompositeOperation = 'lighter'; x.drawImage(V, 0, 0, W, H); x.globalCompositeOperation = 'source-over';
        }
        x.imageSmoothingEnabled = false;
      }
      return { ox, oy, px, mote: hall?.q.mote };
    }
    return { eventImg: evImg, draw, minimap, siteImg, motes, thing, small: n => small(n) };
  }
  return { theme, N, T, B, GATE, generate, route, dungeon, blocked, renderer, WATER, TREE, ROCK, ROAD, BRIDGE };
};
if (typeof module !== 'undefined') module.exports = { makeWorld };
