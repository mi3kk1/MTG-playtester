// Sound effects as code: every sound of the game is calculated here from noise, resonances and tones, so there are no
// sound files and no licences. No browser functions in this file (played by ui-sound.js, checked by tests/sc-sounds.js).
// Recorded sounds can replace them one by one: see src/sounds/README.md.
// Inserted by the build into ui.js at /*SYNTH*/ (order: src/ui-parts.js).
const SYNTH = (() => {
  const SR = 44100,
    TAU = Math.PI * 2;
  // Note names of the common key: D minor pentatonic for the table, D major for good news. So sounds that overlap fit together.
  const N = Object.fromEntries(
    ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'].flatMap((n, i) =>
      [1, 2, 3, 4, 5, 6, 7].map(o => [n + o, 440 * 2 ** ((i - 9) / 12 + o - 4)])
    )
  );
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // the same seed always gives the same sound
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The room: every sound is folded with the echo of a hall (noise that fades, its highs first, and a few early walls).
  const TW = new Map(),
    HALL = new Map();
  function fft(re, im, inv) {
    const n = re.length;
    if (!TW.has(n)) TW.set(n, [Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((TAU * i) / n)), Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((TAU * i) / n))]); // prettier-ignore
    const [C, S] = TW.get(n);
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const h = len >> 1,
        st = n / len;
      for (let i = 0; i < n; i += len)
        for (let j = 0, k = 0; j < h; j++, k += st) {
          const wr = C[k],
            wi = inv ? S[k] : -S[k],
            a = i + j,
            b = a + h,
            xr = re[b] * wr - im[b] * wi,
            xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
        }
    }
  }
  function hall(W, L, R, g) {
    const m = Math.round(SR * 1.3);
    let n = 1;
    while (n < W.length + m) n <<= 1;
    if (!HALL.has(n)) {
      // left ear in the real part, right ear in the imaginary part: one fold makes both
      const hr = new Float64Array(n),
        hi = new Float64Array(n),
        r = rng(77);
      let a = 0,
        b = 0;
      for (let i = 0; i < m; i++) {
        const t = i / SR,
          c = 0.12 + 0.6 * Math.exp(-t * 6),
          e = Math.exp(-t * 5.2) * Math.min(1, t / 0.018) * 0.055;
        a += ((r() * 2 - 1) - a) * c; // prettier-ignore
        b += ((r() * 2 - 1) - b) * c; // prettier-ignore
        hr[i] = a * e;
        hi[i] = b * e;
      }
      for (let k = 0; k < 9; k++) {
        const s = r() < 0.5 ? -1 : 1;
        hr[Math.round(SR * (0.007 + r() * 0.045))] += 0.16 * s * r();
        hi[Math.round(SR * (0.007 + r() * 0.045))] += 0.16 * s * r();
      }
      fft(hr, hi);
      HALL.set(n, [hr, hi]);
    }
    const [hr, hi] = HALL.get(n),
      x = new Float64Array(n),
      y = new Float64Array(n);
    x.set(W);
    fft(x, y);
    for (let i = 0; i < n; i++) {
      const p = x[i] * hr[i] - y[i] * hi[i];
      y[i] = x[i] * hi[i] + y[i] * hr[i];
      x[i] = p;
    }
    fft(x, y, true);
    for (let i = 0; i < W.length; i++) {
      L[i] += (x[i] / n) * g * 1.6;
      R[i] += (y[i] / n) * g * 1.6;
    }
  }

  // One sound while it is made: a dry stereo buffer and the amount that goes into the room.
  function track(len, seed) {
    const n = Math.ceil(len * SR),
      L = new Float32Array(n),
      R = new Float32Array(n),
      W = new Float32Array(n),
      rnd = rng(seed);
    // f(time, index) returns one sample; o: g volume, pan -1…1, wet share for the room
    function put(t0, dur, f, { g = 1, pan = 0, wet = 0.2 } = {}) {
      const a = Math.round(t0 * SR),
        m = Math.min(n - a, Math.round(dur * SR)),
        l = g * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2,
        r = g * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
      for (let i = 0; i < m; i++) {
        const v = f(i / SR, i);
        L[a + i] += v * l;
        R[a + i] += v * r;
        W[a + i] += v * g * wet;
      }
    }
    const white = () => rnd() * 2 - 1;
    // attack and decay: rises within a seconds, then falls to 1/1000 within d seconds
    const ad = (a, d) => t => (t < a ? t / a : Math.exp((-6.9 * (t - a)) / d));
    // a hump: from nothing to full at share p of the length and back
    const hump =
      (d, p = 0.5, k = 1.6) =>
      t => {
        const x = clamp(t / d, 0, 1);
        return (x < p ? Math.sin(((x / p) * Math.PI) / 2) : Math.cos((((x - p) / (1 - p)) * Math.PI) / 2)) ** k;
      };
    // state variable filter (trapezoidal, stable while the frequency moves); mode l, b or h
    function filter(mode, q) {
      let s1 = 0,
        s2 = 0;
      return (x, fc) => {
        const w = Math.tan((Math.PI * clamp(fc, 20, 18000)) / SR),
          k = 1 / q,
          a1 = 1 / (1 + w * (w + k)),
          v3 = x - s2,
          v1 = a1 * s1 + w * a1 * v3,
          v2 = s2 + w * a1 * s1 + w * w * a1 * v3;
        s1 = 2 * v1 - s1;
        s2 = 2 * v2 - s2;
        return mode === 'l' ? v2 : mode === 'b' ? v1 * k : x - k * v1 - v2;
      };
    }
    return {
      rnd,
      put,
      // air or paper that moves: filtered noise whose colour glides from f0 to f1; grain makes it rough like card stock
      swish(t0, d, f0, f1, o = {}) {
        const { q = 1.1, p = 0.45, grain = 0, mode = 'b', k = 1.6 } = o,
          e = hump(d, p, k),
          F = filter(mode, q);
        let gr = 1,
          tg = 1;
        put(
          t0,
          d,
          (t, i) => {
            if (grain && i % 60 === 0) tg = 1 - grain * rnd();
            gr += (tg - gr) * 0.03;
            return F(white(), f0 * (f1 / f0) ** (t / d)) * e(t) * gr * 1.8;
          },
          o
        );
      },
      // the short snap of a card: a click with the resonances of stiff paper
      snap(t0, o = {}) {
        const { f = 2100, d = 0.035 } = o,
          A = [1, 1.63, 2.41].map((m, j) => [f * m * (0.97 + rnd() * 0.06), 9 - j * 2, filter('b', 5 - j)]),
          e = ad(0.0006, d);
        put(
          t0,
          d * 1.3,
          t => {
            const x = white() * e(t);
            return A.reduce((s, [fc, g, F]) => s + F(x, fc) * g, 0) * 0.28;
          },
          o
        );
      },
      // something with weight lands: a sine that drops in pitch
      thump(t0, f0, f1, d, o = {}) {
        const e = ad(o.a ?? 0.002, d);
        let ph = 0;
        put(
          t0,
          d * 1.1,
          t => {
            ph += (f1 + (f0 - f1) * Math.exp(-t * (o.drop ?? 38))) / SR;
            const s = Math.sin(TAU * ph);
            return Math.tanh(s * (o.drive ?? 1.3)) * e(t);
          },
          { wet: 0.12, ...o }
        );
      },
      // struck body (bell, metal, stone, glass, wood): partials [ratio, volume, decay in seconds]
      body(t0, f, P, o = {}) {
        const X = P.map(([m, g, d]) => [
            f * m * (1 + (rnd() - 0.5) * (o.loose ?? 0.004)),
            g,
            d,
            rnd() * (o.ph ?? 0.3)
          ]).filter(x => x[0] < 17000),
          a = o.a ?? 0.0015,
          D = Math.max(...X.map(x => x[2]));
        for (const [w, g, d, p0] of X) {
          const e = ad(a, d);
          put(t0, Math.min(D, d) * 1.05, t => Math.sin(TAU * (w * t + p0)) * g * e(t), { wet: 0.35, ...o });
        }
      },
      // plucked string (harp, lute)
      pluck(t0, f, d, o = {}) {
        const m = Math.max(2, Math.floor(SR / f - 0.5)),
          fr = SR / f - 0.5 - m,
          B = new Float32Array(m + 1),
          lo = filter('l', 0.7);
        for (let i = 0; i <= m; i++) B[i] = lo(white(), o.tone ?? 3800) * 1.6;
        let mean = 0;
        for (const x of B) mean += x / B.length;
        for (let i = 0; i <= m; i++) B[i] -= mean;
        const loss = 10 ** (-3 / (d * f)),
          e = ad(0.001, d * 2.2);
        let j = 0,
          y1 = 0;
        put(
          t0,
          d * 1.2,
          t => {
            const a = B[j],
              b = B[(j + 1) % (m + 1)],
              y = a * (1 - fr) + b * fr,
              v = (y * 0.5 + y1 * 0.5) * loss;
            y1 = y;
            B[j] = v;
            j = (j + 1) % (m + 1);
            return y * e(t) * Math.min(1, (d * 1.2 - t) * 40);
          },
          { wet: 0.3, ...o }
        );
      },
      // held tone of slightly detuned saws behind a moving filter (horns, strings, dark drones)
      pad(t0, f, d, o = {}) {
        const { p = 0.2, lo = 300, hi = 1800, q = 0.8, voices = 4, det = 0.006, vib = 0 } = o,
          e = hump(d, p, o.k ?? 1.2),
          F = filter('l', q),
          V = Array.from({ length: voices }, (_, i) => [
            rnd(),
            f * (1 + det * (i / Math.max(1, voices - 1) - 0.5) * 2)
          ]);
        put(
          t0,
          d,
          t => {
            const w = 1 + vib * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 3);
            let s = 0;
            for (const v of V) {
              const dt = (v[1] * w) / SR;
              v[0] = (v[0] + dt) % 1;
              const x = v[0];
              // band-limited saw (PolyBLEP), without the harsh mirror tones of a plain one
              s += 2 * x - 1 - (x < dt ? -((1 - x / dt) ** 2) : x > 1 - dt ? (1 - (1 - x) / dt) ** 2 : 0);
            }
            return (F(s / voices, lo + (hi - lo) * e(t)) * e(t)) / 0.8;
          },
          { wet: 0.35, ...o }
        );
      },
      // soft round tone, may glide
      sine(t0, f0, f1, d, o = {}) {
        const e = o.hump ? hump(d, o.hump) : ad(o.a ?? 0.005, d);
        let ph = 0;
        put(
          t0,
          d,
          t => {
            ph += (f0 * (f1 / f0) ** (t / d)) / SR;
            return Math.sin(TAU * ph + (o.fm ? o.fm * Math.sin(TAU * ph * (o.fr ?? 2)) * e(t) : 0)) * e(t);
          },
          { wet: 0.3, ...o }
        );
      },
      // many tiny grains over a time: fire, gravel, leaves, sparks
      grains(t0, d, n, f0, f1, o = {}) {
        const e = hump(d, o.p ?? 0.4, 1);
        for (let i = 0; i < n; i++) {
          const t = rnd() * d,
            f = f0 * (f1 / f0) ** rnd(),
            F = filter('b', o.q ?? 4),
            l = (o.len ?? 0.012) * (0.5 + rnd()),
            c = ad(0.0005, l);
          put(t0 + t, l * 1.2, u => F(white(), f) * c(u) * 3, {
            ...o,
            g: (o.g ?? 1) * e(t) * (0.3 + 0.7 * rnd()),
            pan: clamp((o.pan ?? 0) + (rnd() - 0.5) * (o.wide ?? 0.9), -1, 1)
          });
        }
      },
      // moving air with a soft edge on both sides of the head; the base of every spell and swing
      air(t0, d, f0, f1, o = {}) {
        for (const side of [-1, 1])
          this.swish(t0, d, f0 * (1 + side * 0.09), f1 * (1 - side * 0.09), {
            q: 0.75,
            ...o,
            g: (o.g ?? 1) * 0.6,
            pan: side * 0.6
          });
      },
      // something hits: click, weight that falls in pitch, and the burst of dust; w is how heavy it is (0.4 … 1.6)
      impact(t0, w, o = {}) {
        const f = 78 / Math.sqrt(w);
        this.snap(t0, { f: 1700 / (0.7 + w * 0.5), d: 0.02, g: 0.55, wet: 0.2, ...o });
        this.thump(t0, f * 3.4, f * 0.75, 0.16 + 0.34 * w, {
          g: 0.75 + 0.3 * w,
          drive: 1.4 + w,
          drop: 34 / (0.6 + w * 0.6),
          wet: 0.18,
          ...o
        });
        this.thump(t0, 420, 170, 0.07 + 0.03 * w, { g: 0.45, drive: 2, drop: 60, ...o }); // so that small speakers show it too
        this.swish(t0, 0.12 + 0.26 * w, 2600, 260, { mode: 'l', p: 0.03, k: 2, g: 0.45, ...o });
      },
      // throat of a beast: rough pulses and breath through a mouth that opens and closes
      roar(t0, d, f0, o = {}) {
        const { open = 0.7, noise = 0.35, fall = 0.8 } = o,
          e = hump(d, 0.22, 1.1),
          F = [filter('b', 4), filter('b', 5), filter('b', 5), filter('l', 0.8)];
        let ph = 0,
          jit = 0,
          tj = 0,
          sub = 1,
          pulse = 0;
        put(
          t0,
          d,
          (t, i) => {
            if (i % 180 === 0) tj = rnd() * 2 - 1;
            jit += (tj - jit) * 0.012;
            const x = t / d,
              m = open * Math.sin(Math.PI * Math.min(1, x * 1.15)) ** 0.7;
            ph +=
              (f0 * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, x * 1.6))) * (1 - (1 - fall) * x) * (1 + jit * 0.16)) /
              SR;
            if (ph >= 1) {
              ph -= 1;
              sub = 0.35 + 0.65 * rnd(); // every pulse has its own strength: that is what makes it rough
              pulse = 1;
            }
            pulse *= 0.988;
            const src = (pulse * 2 - 0.35) * sub + white() * noise * (0.35 + pulse);
            return (
              Math.tanh(
                (F[0](src, 260 + 520 * m) * 1.5 +
                  F[1](src, 820 + 640 * m) * 1.1 +
                  F[2](src, 2300 + 500 * m) * 0.55 +
                  F[3](src, 190) * 0.7) *
                  1.8
              ) *
              e(t) *
              0.8
            );
          },
          { wet: 0.25, ...o }
        );
      },
      // voices without words: detuned pulses through the resonances of "ah"
      choir(t0, f, d, o = {}) {
        const e = hump(d, o.p ?? 0.3, 1.3),
          F = [filter('b', 6), filter('b', 8), filter('b', 9)],
          V = Array.from({ length: 5 }, (_, i) => [rnd(), f * (1 + (i - 2) * 0.0035), 4.6 + rnd() * 1.4, rnd()]);
        put(
          t0,
          d,
          t => {
            let s = 0;
            for (const v of V) {
              const dt = (v[1] * (1 + 0.005 * Math.sin(TAU * (v[2] * t + v[3])))) / SR;
              v[0] = (v[0] + dt) % 1;
              const x = v[0];
              s += 2 * x - 1 - (x < dt ? -((1 - x / dt) ** 2) : x > 1 - dt ? (1 - (1 - x) / dt) ** 2 : 0);
            }
            s = s / 5 + white() * 0.05;
            return (F[0](s, 720) * 1.6 + F[1](s, 1180) * 1.1 + F[2](s, 2750) * 0.7 + s * 0.05) * e(t);
          },
          { wet: 0.5, ...o }
        );
      },
      // struck metal: many partials that don't fit together, the high ones die first
      clang(t0, f, d, o = {}) {
        const P = Array.from({ length: 22 }, (_, i) => {
          const m = 1 + i * 0.47 + rnd() * 0.4;
          return [m, 0.32 / (1 + i * 0.07), Math.max(0.03, d / m ** 0.55)];
        });
        this.body(t0, f, P, { loose: 0.01, ph: 1, a: 0.0008, ...o });
      },
      // glass breaks: one burst, then pieces that fall
      shatter(t0, d, o = {}) {
        this.swish(t0, 0.09, 7500, 4200, { q: 0.7, p: 0.04, ...o });
        for (let i = 0; i < 26; i++) {
          const x = rnd() ** 2;
          this.body(t0 + x * d * 0.7, 1900 + rnd() * 5200, [[1, 1, 0.09], [1.58, 0.6, 0.06], [2.31, 0.4, 0.04]], { ph: 1, ...o, g: (o.g ?? 1) * 0.4 * (1 - 0.7 * x), pan: rnd() * 1.6 - 0.8 }); // prettier-ignore
        }
      },
      // light dust: tiny pings without a melody
      sparks(t0, d, n, f0, f1, o = {}) {
        const e = hump(d, o.p ?? 0.3, 1);
        for (let i = 0; i < n; i++) {
          const t = rnd() * d;
          this.body(t0 + t, f0 * (f1 / f0) ** rnd(), [[1, 1, 0.16], [2.76, 0.3, 0.07]], { a: 0.003, wet: 0.7, ...o, g: (o.g ?? 0.1) * (0.3 + 0.7 * e(t)), pan: rnd() * 1.6 - 0.8 }); // prettier-ignore
        }
      },
      // drops and bubbles: short tones that rise, the smaller the faster
      drops(t0, d, n, f0, f1, o = {}) {
        for (let i = 0; i < n; i++) {
          const f = f0 * (f1 / f0) ** rnd(),
            l = (o.len ?? 0.06) * (0.6 + 0.8 * rnd());
          this.sine(t0 + rnd() * d, f, f * (1.35 + 0.9 * rnd()), l, {
            a: 0.003,
            wet: 0.35,
            ...o,
            g: (o.g ?? 0.3) * (0.3 + 0.7 * rnd()),
            pan: rnd() * 1.4 - 0.7
          });
        }
      },
      // flames: a fluttering low roar and dry cracks
      fire(t0, d, o = {}) {
        const e = hump(d, 0.12, 1.3),
          A = filter('l', 0.7),
          B = filter('b', 0.6);
        let fl = 1,
          tf = 1;
        put(
          t0,
          d,
          (t, i) => {
            if (i % 900 === 0) tf = 0.45 + 0.75 * rnd();
            fl += (tf - fl) * 0.002;
            const x = white();
            return (A(x, 420) * 2.6 + B(x, 1300) * 0.7) * fl * e(t);
          },
          { wet: 0.2, ...o }
        );
        this.grains(t0, d, Math.round(d * 42), 1200, 5500, { len: 0.007, p: 0.2, q: 2, ...o, g: (o.g ?? 1) * 0.9 });
      },
      // power that crackles: broken noise bursts, not a tone
      zap(t0, d, o = {}) {
        const e = hump(d, o.p ?? 0.15, 1.2),
          F = filter('b', 1.6);
        let on = 0,
          f = 3000,
          ph = 0;
        put(
          t0,
          d,
          (t, i) => {
            if (i % 110 === 0) {
              on = rnd() < 0.42 ? rnd() : 0;
              f = 1500 + rnd() * 4200;
            }
            ph += (70 + 50 * on) / SR;
            return F(white() * on * 1.6 + ((ph % 1) - 0.5) * on, f) * e(t) * 1.8;
          },
          { wet: 0.35, ...o }
        );
      },
      // breath that forms no words
      whisper(t0, d, o = {}) {
        const n = 6;
        for (let i = 0; i < n; i++)
          this.swish(t0 + (i * d) / n, (d / n) * 1.5, 1300 + rnd() * 1500, 1800 + rnd() * 2600, {
            q: 3,
            wet: 0.7,
            ...o,
            pan: (i % 2 ? 1 : -1) * 0.7
          });
      },
      // wood that bends: slow clicks through the resonance of a trunk
      creak(t0, d, o = {}) {
        const e = hump(d, 0.4, 1),
          F = [filter('b', 9), filter('b', 11), filter('b', 9)];
        let ph = 0;
        put(
          t0,
          d,
          t => {
            ph += (38 + 70 * Math.sin((Math.PI * t) / d) + 16 * white()) / SR;
            let x = 0;
            if (ph >= 1) {
              ph -= 1;
              x = 9 * (0.4 + 0.6 * rnd());
            }
            return (F[0](x, 310) + F[1](x, 720) + F[2](x, 1450) * 0.6) * e(t) * 2.2;
          },
          { wet: 0.25, ...o }
        );
      },
      // room, even loudness, clean ends
      done(level, room = 0.5) {
        // a small, dry room for blows and drops (s.small in a recipe)
        const smallRoom = () => {
          const D = [1557, 1617, 1491, 1422, 1277, 1356],
            one = off => {
              const C = D.map(d => ({ b: new Float32Array(d + off), i: 0, s: 0 })),
                P = [556 + off, 341 + off].map(d => ({ b: new Float32Array(d), i: 0 })),
                g = 0.68 + 0.2 * room;
              return x => {
                let s = 0;
                for (const c of C) {
                  const y = c.b[c.i];
                  c.s += (y - c.s) * 0.62;
                  c.b[c.i] = x + c.s * g;
                  if (++c.i === c.b.length) c.i = 0;
                  s += y;
                }
                s /= 6;
                for (const p of P) {
                  const y = p.b[p.i];
                  p.b[p.i] = s + y * 0.5;
                  s = y - s * 0.5;
                  if (++p.i === p.b.length) p.i = 0;
                }
                return s;
              };
            },
            a = one(0),
            b = one(23);
          for (let i = 0; i < n; i++) {
            L[i] += a(W[i]) * 1.5;
            R[i] += b(W[i]) * 1.5;
          }
        };
        if (this.small) smallRoom();
        else hall(W, L, R, 0.25 + 0.75 * room);
        const dv = this.drive || 0;
        if (dv) {
          // glue the layers of heavy sounds together like an overdriven tape
          let m = 1e-9;
          for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i]));
          for (let i = 0; i < n; i++) {
            L[i] = Math.tanh((L[i] / m) * dv * 1.5);
            R[i] = Math.tanh((R[i] / m) * dv * 1.5);
          }
        }
        let dl = 0,
          dr = 0,
          xl = 0,
          xr = 0;
        for (let i = 0; i < n; i++) {
          // take out what lies below hearing, it only costs headroom
          const l = L[i],
            r = R[i];
          dl = l - xl + 0.9965 * dl;
          dr = r - xr + 0.9965 * dr;
          xl = l;
          xr = r;
          L[i] = dl;
          R[i] = dr;
        }
        // loudness: the loudest 50 ms get the wanted level (dB), peaks are rounded off. Deep bass counts less, as for the ear.
        const w = Math.round(0.05 * SR),
          Q = new Float32Array(n);
        let top = 1e-9,
          s = 0,
          bl = 0,
          br = 0;
        for (let i = 0; i < n; i++) {
          bl += (L[i] - bl) * 0.022;
          br += (R[i] - br) * 0.022;
          Q[i] = (L[i] - bl) ** 2 + (R[i] - br) ** 2;
          s += Q[i] - (i >= w ? Q[i - w] : 0);
          top = Math.max(top, s);
        }
        const k = 10 ** (level / 20) / Math.sqrt(top / (2 * w)),
          lim = x => (Math.abs(x) < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((Math.abs(x) - 0.6) / 0.35))),
          fade = Math.round(0.06 * SR);
        for (let i = 0; i < n; i++) {
          const f = Math.min(1, i / 20, (n - 1 - i) / fade);
          L[i] = lim(L[i] * k) * f;
          R[i] = lim(R[i] * k) * f;
        }
        return { L, R, sr: SR };
      }
    };
  }

  // ---------- materials ----------
  const GLASS = [[1, 1, 0.9], [2.32, 0.4, 0.5], [4.25, 0.22, 0.28], [6.63, 0.1, 0.16]], // prettier-ignore
    METAL = [[1, 0.8, 0.5], [1.47, 0.7, 0.42], [2.09, 0.6, 0.36], [2.56, 0.6, 0.3], [3.37, 0.5, 0.24], [4.61, 0.35, 0.18], [5.93, 0.3, 0.12]], // prettier-ignore
    WOOD = [
      [1, 1, 0.13],
      [2.57, 0.5, 0.07],
      [4.3, 0.25, 0.04]
    ],
    STONE = [
      [1, 1, 0.09],
      [1.71, 0.8, 0.07],
      [2.9, 0.55, 0.05],
      [4.2, 0.35, 0.03]
    ],
    short = (P, k) => P.map(([m, g, d]) => [m, g, d * k]);
  // a card slides and is laid down on the table
  const lay = (s, t, g = 1) => {
    s.swish(t, 0.11, 2600, 5200, { g: 0.32 * g, grain: 0.7, p: 0.7 });
    s.snap(t + 0.1, { g: 0.8 * g, wet: 0.1 });
    s.thump(t + 0.1, 190, 95, 0.09, { g: 0.55 * g });
  };
  const blade = (s, t, f = 1900, g = 1) => {
    s.swish(t, 0.2, 1400, 7000, { g: 0.5 * g, q: 1.6, p: 0.75 });
    s.body(t + 0.13, f, short(METAL, 1.3), { g: 0.13 * g, a: 0.02, loose: 0.02 });
  };

  // ---------- the sounds: [group, name, when, length, level dB, variants, room, recipe] ----------
  const LIST = {
    // Cards: paper on a table
    draw: [
      'Cards',
      'Draw a card',
      'A card is drawn',
      0.4,
      -23,
      3,
      0.2,
      s => {
        s.swish(0, 0.15, 1900, 6200, { g: 0.7, grain: 0.75, p: 0.65, pan: -0.15 });
        s.snap(0.135, { f: 2600, d: 0.022, g: 0.55, wet: 0.08, pan: 0.1 });
      }
    ],
    lay: [
      'Cards',
      'Lay a card down',
      'A permanent without a sound of its own enters',
      0.45,
      -21,
      3,
      0.25,
      s => lay(s, 0)
    ],
    tap: [
      'Cards',
      'Tap',
      'Permanents are tapped',
      0.28,
      -26,
      3,
      0.15,
      s => {
        s.swish(0, 0.075, 3200, 1900, { g: 0.6, grain: 0.7, p: 0.4 });
        s.snap(0.06, { f: 1500, d: 0.02, g: 0.5, wet: 0.05 });
      }
    ],
    untap: [
      'Cards',
      'Untap all',
      'Your untap step',
      0.6,
      -24,
      2,
      0.2,
      s => {
        for (let i = 0; i < 4; i++) {
          const t = i * 0.055 + s.rnd() * 0.012,
            pan = -0.45 + i * 0.3;
          s.swish(t, 0.08, 1900, 3800, { g: 0.45, grain: 0.7, pan });
          s.snap(t + 0.065, { f: 1900 + i * 160, d: 0.018, g: 0.42, pan, wet: 0.06 });
        }
      }
    ],
    shuffle: [
      'Cards',
      'Shuffle',
      'A game begins or a library is shuffled',
      1.5,
      -22,
      2,
      0.2,
      s => {
        // riffle: two halves fall into each other, faster and faster, then the bridge and one tap on the table
        let t = 0.02;
        for (let i = 0; i < 40; i++) {
          s.snap(t, {
            f: 1500 + s.rnd() * 1500,
            d: 0.013,
            g: 0.22 + 0.3 * s.rnd(),
            pan: (i % 2 ? 1 : -1) * 0.35,
            wet: 0.05
          });
          t += (0.023 - 0.013 * (i / 40)) * (0.7 + 0.6 * s.rnd());
        }
        s.swish(0, t, 1500, 3000, { g: 0.12, grain: 0.9 });
        for (let i = 0; i < 26; i++)
          s.snap(t + 0.07 + 0.24 * (i / 26) ** 0.8, { f: 2300 - i * 28, d: 0.01, g: 0.16 + 0.1 * s.rnd(), wet: 0.05 });
        s.swish(t + 0.06, 0.3, 3800, 1700, { g: 0.32, grain: 0.6 });
        s.snap(t + 0.42, { f: 1300, d: 0.03, g: 0.7, wet: 0.1 });
        s.thump(t + 0.42, 170, 90, 0.08, { g: 0.5 });
      }
    ],
    discard: [
      'Cards',
      'Discard',
      'A card goes from a hand to the graveyard',
      0.45,
      -23,
      2,
      0.2,
      s => {
        // pulled out of the hand, dropped face up on the pile
        s.swish(0, 0.09, 2400, 4600, { g: 0.55, grain: 0.75, p: 0.6 });
        s.swish(0.1, 0.1, 3800, 2300, { g: 0.35, grain: 0.7, p: 0.5 });
        s.snap(0.19, { f: 1750, d: 0.03, g: 0.85, wet: 0.1 });
        s.snap(0.225, { f: 2300, d: 0.012, g: 0.3, wet: 0.1 });
        s.thump(0.19, 170, 90, 0.08, { g: 0.5 });
      }
    ],
    mill: [
      'Cards',
      'Mill',
      'Cards go from a library to a graveyard',
      0.75,
      -23,
      2,
      0.35,
      s => {
        for (let i = 0; i < 6; i++) {
          s.swish(i * 0.07, 0.07, 4200 - i * 380, 2000 - i * 130, {
            g: 0.5 - i * 0.04,
            grain: 0.7,
            pan: -0.3 + i * 0.12
          });
          s.snap(i * 0.07 + 0.055, { f: 2000 - i * 150, d: 0.018, g: 0.4, pan: -0.3 + i * 0.12 });
        }
      }
    ],
    bounce: [
      'Cards',
      'Back to the hand',
      'A permanent returns to a hand',
      0.5,
      -23,
      2,
      0.2,
      s => {
        // picked up from the table and put between the other cards
        s.snap(0, { f: 1900, d: 0.02, g: 0.6, wet: 0.08 });
        s.swish(0.01, 0.15, 1700, 4800, { g: 0.55, grain: 0.75, p: 0.6 });
        s.swish(0.18, 0.09, 4600, 3000, { g: 0.6, grain: 0.85, p: 0.4 });
        s.snap(0.26, { f: 2700, d: 0.018, g: 0.6, wet: 0.08 });
      }
    ],

    // Lands: the card, then its colour
    landW: [
      'Lands',
      'Plains',
      'A land for white mana',
      1.8,
      -21,
      1,
      0.9,
      s => {
        lay(s, 0, 0.8);
        s.air(0.08, 1.2, 900, 4200, { g: 0.36, p: 0.35, wet: 0.5 });
        s.choir(0.08, N.D4, 1.4, { g: 0.36, p: 0.35, wet: 0.6 });
        s.choir(0.08, N.A4, 1.4, { g: 0.25, p: 0.4, pan: 0.3, wet: 0.6 });
        s.sparks(0.2, 0.9, 9, 2300, 5200, { g: 0.07 });
      }
    ],
    landU: [
      'Lands',
      'Island',
      'A land for blue mana',
      1.6,
      -21,
      1,
      0.8,
      s => {
        s.small = true;
        lay(s, 0, 0.6);
        [
          [0.1, 420, 1150, 0.085],
          [0.21, 620, 1500, 0.06],
          [0.3, 500, 1700, 0.05]
        ].forEach(([t, a, b, d], i) =>
          s.sine(t, a, b, d * 1.8, { g: 0.55 - i * 0.12, a: 0.004, pan: i * 0.35 - 0.3, wet: 0.6 })
        );
        s.swish(0.1, 1.1, 500, 1100, { g: 0.22, p: 0.35, q: 0.9, wet: 0.4 });
        s.swish(0.35, 0.8, 1500, 700, { g: 0.12, p: 0.4, q: 1.2, pan: 0.4, wet: 0.4 });
      }
    ],
    landB: [
      'Lands',
      'Swamp',
      'A land for black mana',
      1.9,
      -20,
      1,
      0.9,
      s => {
        lay(s, 0, 0.7);
        s.drops(0.1, 1.1, 12, 110, 380, { g: 0.6, len: 0.13 });
        s.air(0.05, 1.6, 700, 260, { g: 0.55, p: 0.35, wet: 0.5 });
        s.roar(0.2, 1.3, 46, { g: 0.32, open: 0.25, noise: 0.5, wet: 0.5 });
        s.whisper(0.35, 1.1, { g: 0.22 });
      }
    ],
    landR: [
      'Lands',
      'Mountain',
      'A land for red mana',
      1.5,
      -20,
      1,
      0.5,
      s => {
        s.small = true;
        lay(s, 0, 0.6);
        s.thump(0.09, 110, 48, 0.45, { g: 0.6 });
        s.swish(0.08, 0.85, 1500, 420, { g: 0.6, mode: 'l', p: 0.2, grain: 0.6 });
        s.grains(0.12, 1.1, 34, 1500, 6500, { g: 0.55, len: 0.009, p: 0.25 });
        s.grains(0.1, 0.5, 9, 250, 700, { g: 0.6, len: 0.035, p: 0.2, q: 3 });
      }
    ],
    landG: [
      'Lands',
      'Forest',
      'A land for green mana',
      1.5,
      -21,
      1,
      0.6,
      s => {
        s.small = true;
        lay(s, 0, 0.6);
        s.body(0.1, 330, WOOD, { g: 0.6 });
        s.body(0.2, 440, WOOD, { g: 0.4, pan: 0.3 });
        s.grains(0.15, 1.05, 70, 2600, 8000, { g: 0.16, len: 0.03, q: 1.6, p: 0.35 });
        s.swish(0.12, 1, 2400, 4200, { g: 0.1, grain: 0.8, p: 0.35 });
        [
          [0.55, 2900, 3700],
          [0.66, 3500, 2900]
        ].forEach(([t, a, b]) => s.sine(t, a, b, 0.075, { g: 0.07, hump: 0.4, pan: 0.5, wet: 0.7 }));
      }
    ],
    landC: [
      'Lands',
      'Other lands',
      'A colourless land or one with several colours',
      1.3,
      -21,
      1,
      0.6,
      s => {
        lay(s, 0, 0.8);
        s.impact(0.09, 0.45);
        s.grains(0.1, 0.55, 22, 300, 1600, { g: 0.7, len: 0.03, p: 0.15, q: 2.5 });
        s.air(0.1, 0.9, 900, 2400, { g: 0.25, p: 0.3, wet: 0.6 });
      }
    ],
    mana: [
      'Lands',
      'Tap for mana',
      'A land is tapped, one short tick each',
      0.55,
      -25,
      3,
      0.35,
      s => {
        s.swish(0, 0.05, 2600, 4200, { g: 0.4, grain: 0.6, p: 0.5 });
        s.snap(0.03, { f: 1700, d: 0.018, g: 0.6, wet: 0.08 });
        s.sine(0.032, 520, 780, 0.09, { g: 0.5, a: 0.002, fm: 0.9, wet: 0.5 });
        s.sparks(0.04, 0.12, 3, 3000, 5200, { g: 0.09 });
      }
    ],

    // Spells and permanents
    cast: [
      'Spells',
      'Cast a spell',
      'A spell goes on the stack',
      1,
      -21,
      2,
      0.7,
      s => {
        // power gathers and is let go: the first beat, the second is the effect when it resolves
        s.air(0, 0.42, 260, 2600, { g: 0.8, p: 0.88, wet: 0.35 });
        s.swish(0, 0.4, 900, 6000, { g: 0.35, p: 0.9, q: 1.4 });
        s.zap(0.1, 0.45, { g: 0.3 });
        s.impact(0.38, 0.4);
        s.air(0.38, 0.55, 3800, 900, { g: 0.45, p: 0.05, wet: 0.6 });
        s.sparks(0.38, 0.4, 7, 2200, 5000, { g: 0.06 });
      }
    ],
    ability: [
      'Spells',
      'Ability',
      'An ability is activated or triggers',
      0.6,
      -25,
      2,
      0.6,
      s => {
        s.air(0, 0.2, 900, 3600, { g: 0.6, p: 0.6 });
        s.snap(0.1, { f: 1500, d: 0.03, g: 0.5, wet: 0.3 });
        s.sine(0.1, 330, 495, 0.16, { g: 0.35, fm: 1.4, a: 0.004, wet: 0.5 });
        s.sparks(0.11, 0.25, 5, 2600, 5200, { g: 0.08 });
      }
    ],
    resolve: [
      'Spells',
      'Resolves',
      'An instant or a sorcery without a single colour resolves',
      0.9,
      -21,
      1,
      0.6,
      s => {
        s.small = true;
        s.thump(0, 170, 70, 0.3, { g: 0.8 });
        s.swish(0, 0.45, 2400, 500, { g: 0.4, p: 0.08, q: 0.7 });
        s.body(0, N.D4, GLASS, { g: 0.16 });
      }
    ],
    spellW: [
      'Spells',
      'White spell',
      'A white instant or sorcery resolves',
      1.6,
      -20,
      1,
      1,
      s => {
        s.impact(0.02, 0.45);
        s.air(0.02, 1.1, 4800, 1200, { g: 0.4, p: 0.06, wet: 0.6 });
        [N.D4, N.A4, N.D5].forEach((f, i) =>
          s.choir(0.02, f, 1.3, { g: 0.42 - i * 0.08, p: 0.12, pan: i * 0.35 - 0.35, wet: 0.6 })
        );
        s.sparks(0.05, 0.9, 14, 2400, 6000, { g: 0.08 });
      }
    ],
    spellU: [
      'Spells',
      'Blue spell',
      'A blue instant or sorcery resolves',
      1.4,
      -20,
      1,
      0.7,
      s => {
        s.small = true;
        // the Island, but stronger: three big drops and a wave that runs out
        s.thump(0.02, 160, 70, 0.25, { g: 0.5 });
        [
          [0.02, 380, 1050, 0.1],
          [0.13, 560, 1400, 0.075],
          [0.22, 460, 1600, 0.06]
        ].forEach(([t, a, b, d], i) =>
          s.sine(t, a, b, d * 1.8, { g: 0.6 - i * 0.12, a: 0.004, pan: i * 0.35 - 0.3, wet: 0.6 })
        );
        s.swish(0.02, 1.1, 1300, 420, { g: 0.4, p: 0.12, q: 0.9, wet: 0.4 });
      }
    ],
    spellB: [
      'Spells',
      'Black spell',
      'A black instant or sorcery resolves',
      1.8,
      -19,
      1,
      0.9,
      s => {
        // the Swamp without the card: moor, breath, a dull blow
        s.impact(0.02, 0.6);
        s.drops(0.05, 0.9, 12, 110, 380, { g: 0.6, len: 0.13 });
        s.air(0.02, 1.4, 800, 240, { g: 0.6, p: 0.12, wet: 0.5 });
        s.whisper(0.1, 1.2, { g: 0.35 });
        s.choir(0.05, N.D3, 1.3, { g: 0.28, p: 0.2, wet: 0.6 });
      }
    ],
    spellR: [
      'Spells',
      'Red spell',
      'A red instant or sorcery resolves',
      1.5,
      -18,
      1,
      0.5,
      s => {
        s.drive = 1.1;
        s.swish(0, 0.12, 600, 2600, { g: 0.6, p: 0.9, mode: 'l' });
        s.impact(0.1, 1);
        s.fire(0.1, 1.2, { g: 1 });
        s.zap(0.1, 0.35, { g: 0.35 });
      }
    ],
    spellG: [
      'Spells',
      'Green spell',
      'A green instant or sorcery resolves',
      1.4,
      -19,
      1,
      0.6,
      s => {
        s.impact(0.02, 0.75);
        s.creak(0.04, 0.6, { g: 0.55 });
        s.grains(0.04, 0.9, 90, 1300, 6000, { g: 0.35, len: 0.035, q: 1.2, p: 0.1 });
        s.roar(0.04, 0.6, 82, { g: 0.3, open: 0.5 });
      }
    ],
    counter: [
      'Spells',
      'Countered',
      'A spell is countered',
      1.2,
      -18,
      1,
      0.7,
      s => {
        s.air(0, 0.24, 400, 5200, { g: 0.9, p: 0.95 }); // drawn in backwards …
        s.zap(0, 0.24, { g: 0.35, p: 0.95 });
        s.impact(0.25, 0.8); // … shut off, and it breaks like glass
        s.shatter(0.25, 0.8, { g: 0.55 });
        s.sine(0.25, 420, 70, 0.45, { g: 0.4, fm: 2.2, fr: 1.41 });
      }
    ],
    creature: [
      'Spells',
      'Creature',
      'A creature up to power 4 enters',
      0.9,
      -20,
      2,
      0.5,
      s => {
        s.small = true;
        lay(s, 0, 0.7);
        s.thump(0.1, 150, 62, 0.28, { g: 0.85 });
        s.thump(0.27, 120, 55, 0.22, { g: 0.45, pan: 0.2 });
        s.swish(0.09, 0.3, 900, 350, { g: 0.35, mode: 'l', p: 0.15 });
        s.grains(0.11, 0.25, 8, 400, 1500, { g: 0.35, len: 0.018 });
      }
    ],
    flyer: [
      'Spells',
      'Flying creature',
      'A creature with flying up to power 4 enters',
      0.95,
      -21,
      2,
      0.4,
      s => {
        // wings only
        for (let i = 0; i < 4; i++) {
          s.swish(i * 0.14, 0.13, 420, 900, { g: 1 - i * 0.17, mode: 'l', p: 0.3, pan: -0.45 + i * 0.3 });
          s.swish(0.01 + i * 0.14, 0.1, 1500, 2500, { g: 0.4 - i * 0.07, p: 0.3, grain: 0.8, pan: -0.45 + i * 0.3 });
          s.thump(i * 0.14, 130, 70, 0.07, { g: 0.35 - i * 0.07 });
        }
        lay(s, 0.52, 0.6);
      }
    ],
    big: [
      'Spells',
      'Big creature',
      'A creature with power 5 or more enters',
      1.3,
      -16.5,
      2,
      0.5,
      s => {
        s.small = true;
        lay(s, 0, 0.7);
        s.thump(0.1, 150, 45, 0.6, { g: 1.1, drive: 2.2, drop: 24 });
        s.thump(0.1, 300, 110, 0.14, { g: 0.5, drive: 2 });
        s.thump(0.34, 110, 42, 0.4, { g: 0.6 });
        s.swish(0.09, 0.5, 1300, 260, { g: 0.55, mode: 'l', p: 0.06 });
        s.grains(0.12, 0.5, 18, 350, 1600, { g: 0.45, len: 0.024, p: 0.1 });
      }
    ],
    artifact: [
      'Spells',
      'Artifact',
      'An artifact enters',
      1.1,
      -20,
      2,
      0.5,
      s => {
        lay(s, 0, 0.6);
        s.impact(0.1, 0.4);
        s.clang(0.1, 310, 0.65, { g: 0.5 });
        for (let i = 0; i < 5; i++) {
          // a gear runs in
          s.snap(0.26 + i * 0.055, { f: 2600 - i * 130, d: 0.014, g: 0.5, pan: 0.15 });
          s.clang(0.26 + i * 0.055, 1250, 0.05, { g: 0.12, pan: 0.15 });
        }
      }
    ],
    enchantment: [
      'Spells',
      'Enchantment',
      'An enchantment enters',
      1.7,
      -21,
      1,
      1,
      s => {
        lay(s, 0, 0.5);
        s.air(0.05, 0.9, 600, 3400, { g: 0.38, p: 0.45, wet: 0.6 });
        s.choir(0.1, N.D4, 1.2, { g: 0.4, p: 0.4, wet: 0.7 });
        s.choir(0.14, N.F4, 1.2, { g: 0.3, p: 0.45, pan: 0.35, wet: 0.7 });
        s.sparks(0.15, 1.1, 26, 1900, 5600, { g: 0.09, p: 0.45 });
      }
    ],
    walker: [
      'Spells',
      'Planeswalker',
      'A planeswalker enters',
      2.4,
      -16.5,
      1,
      1,
      s => {
        s.drive = 1.5;
        s.air(0, 0.4, 250, 4200, { g: 0.8, p: 0.93, wet: 0.35 });
        s.zap(0.05, 0.35, { g: 0.35, p: 0.9 });
        s.impact(0.38, 1.15);
        s.shatter(0.38, 0.6, { g: 0.2 });
        [N.D3, N.A3, N.D4, N.F4].forEach((f, i) =>
          s.choir(0.38, f, 1.8, { g: 0.32 - i * 0.03, p: 0.1, pan: -0.4 + i * 0.27, wet: 0.5 })
        );
        s.pad(0.38, N.D2, 1.7, { g: 0.4, lo: 150, hi: 1200, p: 0.08, det: 0.01 });
        s.sparks(0.4, 1.1, 14, 2300, 5800, { g: 0.07 });
      }
    ],
    commander: [
      'Spells',
      'Commander',
      'A commander enters',
      2.6,
      -16,
      1,
      0.9,
      s => {
        // a harp runs up, then the blow with voices over it
        [N.D3, N.A3, N.D4, N.A4].forEach((f, i) =>
          s.pluck(i * 0.09, f, 1.6, { g: 0.65, tone: 2400, pan: -0.4 + i * 0.27 })
        );
        s.impact(0.38, 1.2);
        [N.D3, N.A3, N.D4].forEach((f, i) =>
          s.choir(0.38, f, 1.9, { g: 0.4 - i * 0.05, p: 0.1, pan: i * 0.5 - 0.5, wet: 0.5 })
        );
        s.sparks(0.42, 1, 12, 2300, 5400, { g: 0.07 });
      }
    ],
    token: [
      'Spells',
      'Token',
      'Tokens are created',
      0.5,
      -23,
      3,
      0.35,
      s => {
        // a coin or a die on the table
        s.body(0, 2350, short(GLASS, 0.22), { g: 0.35 });
        s.body(0, 620, STONE, { g: 0.5 });
        [0.085, 0.145, 0.185].forEach((t, i) =>
          s.body(t, 2350 + i * 60, short(GLASS, 0.13), { g: 0.2 - i * 0.05, pan: 0.1 * i })
        );
        s.thump(0, 210, 120, 0.05, { g: 0.35 });
      }
    ],
    counters: [
      'Spells',
      'Counters',
      'Counters are put on a permanent',
      0.6,
      -23,
      2,
      0.4,
      s => {
        // a glass bead is set down, with a small rise of power
        s.body(0.05, 1650, short(GLASS, 0.16), { g: 0.5 });
        s.body(0.05, 480, WOOD, { g: 0.6 });
        s.body(0.12, 1720, short(GLASS, 0.1), { g: 0.25, pan: 0.1 });
        s.air(0.03, 0.35, 500, 2600, { g: 0.45, p: 0.6, wet: 0.4 });
      }
    ],
    dies: [
      'Spells',
      'Dies',
      'A creature or another permanent goes to the graveyard',
      1.1,
      -20,
      2,
      0.8,
      s => {
        s.small = true;
        s.thump(0, 170, 44, 0.42, { g: 0.8, drop: 16 });
        s.grains(0.01, 0.3, 14, 700, 3200, { g: 0.55, len: 0.02, p: 0.1 });
        s.swish(0.06, 0.75, 2600, 320, { g: 0.42, p: 0.2, q: 1.3, wet: 0.5 });
        s.sine(0.05, N.A3, N.D2, 0.55, { g: 0.22, fm: 0.9 });
      }
    ],
    exile: [
      'Spells',
      'Exiled',
      'A permanent is exiled',
      0.95,
      -21,
      1,
      0.9,
      s => {
        s.air(0, 0.4, 400, 3800, { g: 0.8, p: 0.93 });
        s.choir(0, N.D4, 0.42, { g: 0.35, p: 0.93, wet: 0.5 });
        s.thump(0.4, 190, 60, 0.14, { g: 0.7 });
        s.snap(0.4, { f: 1500, d: 0.03, g: 0.7, wet: 0.4 });
      }
    ],
    wipe: [
      'Spells',
      'Board wipe',
      'Four or more permanents leave at once',
      2.9,
      -14,
      1,
      0.9,
      s => {
        s.drive = 1.7;
        s.air(0, 0.42, 140, 2600, { g: 0.8, p: 0.95 });
        s.impact(0.42, 1.6);
        s.swish(0.42, 2, 5200, 130, { g: 1.1, mode: 'l', p: 0.02, k: 2.2, wet: 0.35 });
        s.grains(0.44, 1.8, 90, 180, 2800, { g: 0.8, len: 0.05, p: 0.08, q: 2.5 });
        s.fire(0.5, 1.8, { g: 0.5 });
        s.impact(0.85, 0.8);
      }
    ],

    // Combat
    attack: [
      'Combat',
      'Attack',
      'Attackers are declared',
      1.2,
      -18,
      2,
      0.7,
      s => {
        s.small = true;
        blade(s, 0);
        s.thump(0.17, 125, 52, 0.38, { g: 0.85, wet: 0.3 });
        s.thump(0.36, 135, 55, 0.4, { g: 0.7, wet: 0.3, pan: 0.15 });
        s.pad(0.17, N.D3, 0.7, { g: 0.24, lo: 200, hi: 1300, p: 0.12, det: 0.01 });
        s.pad(0.17, N.A3, 0.7, { g: 0.15, lo: 200, hi: 1300, p: 0.12, det: 0.01 });
      }
    ],
    block: [
      'Combat',
      'Block',
      'Blockers are declared',
      1,
      -18,
      3,
      0.5,
      s => {
        s.drive = 1;
        s.impact(0, 0.7);
        s.clang(0, 230, 0.8, { g: 0.75 });
        s.clang(0.01, 610, 0.35, { g: 0.35, pan: 0.2 });
        s.body(0, 190, WOOD, { g: 0.7 });
      }
    ],
    hit: [
      'Combat',
      'Damage',
      'A player loses up to 4 life',
      0.6,
      -19,
      3,
      0.4,
      s => {
        s.small = true;
        s.swish(0, 0.07, 1500, 3500, { g: 0.35, p: 0.9 });
        s.thump(0.06, 210, 62, 0.2, { g: 1, drive: 2 });
        s.swish(0.06, 0.14, 2200, 500, { g: 0.7, mode: 'l', p: 0.05 });
        s.snap(0.06, { f: 900, d: 0.03, g: 0.5 });
      }
    ],
    crush: [
      'Combat',
      'Heavy damage',
      'A player loses 5 or more life',
      1.3,
      -15.5,
      1,
      0.7,
      s => {
        s.small = true;
        s.swish(0, 0.13, 700, 3600, { g: 0.4, p: 0.92 });
        s.thump(0.12, 170, 36, 0.6, { g: 1.2, drive: 3, drop: 20 });
        s.swish(0.12, 0.45, 3600, 200, { g: 0.9, mode: 'l', p: 0.04 });
        s.body(0.12, 290, short(METAL, 0.9), { g: 0.14, loose: 0.04 });
        s.grains(0.14, 0.6, 22, 350, 2600, { g: 0.5, len: 0.025, p: 0.1 });
      }
    ],
    gain: [
      'Combat',
      'Gain life',
      'A player gains life',
      1.4,
      -22,
      1,
      0.9,
      s => {
        s.air(0, 0.8, 600, 3200, { g: 0.32, p: 0.4, wet: 0.5 });
        [N.D4, N.Fs4, N.A4].forEach((f, i) =>
          s.choir(i * 0.07, f, 1.1, { g: 0.36, p: 0.35, pan: i * 0.3 - 0.3, wet: 0.6 })
        );
        s.sparks(0.15, 0.7, 10, 2300, 4700, { g: 0.07 });
      }
    ],
    poison: [
      'Combat',
      'Poison',
      'A player gets poison counters',
      0.9,
      -21,
      1,
      0.6,
      s => {
        s.small = true;
        [0, 0.09, 0.15, 0.24, 0.31].forEach((t, i) =>
          s.sine(t, 190 + 70 * (i % 3), 420 + 130 * (i % 2), 0.09, {
            g: 0.4,
            a: 0.008,
            fm: 0.7,
            pan: 0.4 * (i % 2) - 0.2
          })
        );
        s.swish(0, 0.6, 3800, 5200, { g: 0.16, grain: 0.8 });
        s.pad(0, N.Gs2, 0.7, { g: 0.24, hi: 600, lo: 150, det: 0.02 });
      }
    ],
    out: [
      'Combat',
      'Player is out',
      'An opponent leaves the game',
      2.4,
      -17,
      1,
      1,
      s => {
        s.impact(0, 1.2);
        s.shatter(0.02, 0.6, { g: 0.35 });
        s.clang(0, 120, 2, { g: 0.6 });
        s.air(0.02, 1.3, 1800, 220, { g: 0.45, p: 0.05, wet: 0.5 });
      }
    ],

    // Notices: must be recognised without looking
    turn: [
      'Notices',
      'Your turn',
      'Your turn begins',
      1.2,
      -18,
      1,
      0.6,
      s => {
        // family of "your decision": three knocks that climb, with a drum
        [
          [0, 1],
          [0.15, 1.5],
          [0.3, 2]
        ].forEach(([t, m], i) => {
          s.body(t, 294 * m, WOOD, { g: 1 });
          s.pluck(t, N.D3 * m, 0.8, { g: 0.6, tone: 1900 });
          if (i !== 1) s.thump(t, 130, 65, 0.22, { g: 0.6 });
        });
        s.choir(0.3, N.D4, 0.8, { g: 0.18, p: 0.15, wet: 0.6 });
      }
    ],
    decide: [
      'Notices',
      'Your decision',
      'The game waits for you in someone else’s turn',
      0.8,
      -19,
      1,
      0.5,
      s => {
        // two knocks on wood with a tuned tail
        [
          [0, 1],
          [0.14, 1.5]
        ].forEach(([t, m]) => {
          s.body(t, 392 * m, WOOD, { g: 1 });
          s.snap(t, { f: 1500 * m, d: 0.015, g: 0.4 });
          s.pluck(t, N.D4 * m, 0.5, { g: 0.5, tone: 2200 });
        });
      }
    ],
    clock: [
      'Notices',
      'Time is running out',
      'The last ten seconds of your time, once per second',
      0.28,
      -24,
      1,
      0.2,
      s => {
        s.body(0, 980, WOOD, { g: 0.8 });
        s.snap(0, { f: 3400, d: 0.009, g: 0.35 });
      }
    ],
    click: [
      'Notices',
      'Button',
      'A button is pressed',
      0.18,
      -31,
      1,
      0.1,
      s => {
        s.body(0, 700, short(WOOD, 0.5), { g: 0.6, wet: 0 });
        s.snap(0, { f: 2700, d: 0.008, g: 0.3, wet: 0 });
      }
    ],
    dice: [
      'Notices',
      'Roll a die',
      'A d20 is rolled',
      1.1,
      -21,
      2,
      0.35,
      s => {
        let t = 0.01,
          d = 0.055;
        for (let i = 0; i < 9; i++) {
          s.body(t, 1150 + s.rnd() * 700, short(STONE, 0.7), { g: 0.7 - i * 0.05, pan: -0.5 + i * 0.1 });
          s.body(t, 380 + s.rnd() * 80, WOOD, { g: 0.35 - i * 0.03, pan: -0.5 + i * 0.1 });
          t += d * (0.75 + 0.5 * s.rnd());
          d = i < 4 ? d * 1.22 : d * 0.8;
        }
      }
    ],
    win: [
      'Notices',
      'Victory',
      'You win the game',
      3,
      -15.5,
      1,
      0.9,
      s => {
        s.impact(0, 0.6);
        [N.D3, N.A3, N.D4, N.Fs4, N.A4, N.D5].forEach((f, i) =>
          s.pluck(i * 0.1, f, 1.6, { g: 0.6, tone: 2600, pan: -0.4 + i * 0.16 })
        );
        s.impact(0.62, 1.1);
        s.clang(0.62, 420, 1.4, { g: 0.2 });
        [N.D3, N.A3, N.Fs4].forEach((f, i) =>
          s.choir(0.62, f, 2.1, { g: 0.36, p: 0.12, pan: i * 0.5 - 0.5, wet: 0.5 })
        );
      }
    ],
    lose: [
      'Notices',
      'Defeat',
      'You lose the game',
      2.6,
      -17.5,
      1,
      0.9,
      s => {
        [N.A3, N.F3, N.D3, N.A2].forEach((f, i) =>
          s.pluck(i * 0.24, f, 1.4, { g: 0.7, tone: 1500, pan: 0.3 - i * 0.2 })
        );
        s.impact(0.96, 0.9);
        s.clang(0.96, 104, 1.5, { g: 0.35 });
        s.air(0.96, 1.2, 900, 200, { g: 0.4, p: 0.08, wet: 0.5 });
      }
    ]
  };
  const info = Object.fromEntries(
    Object.entries(LIST).map(([k, [group, name, when, len, level, variants]]) => [
      k,
      { group, name, when, len, level, variants }
    ])
  );
  // one finished sound {L, R, sr}; variants differ slightly so that repeated cards don't sound like a machine
  function make(k, v = 0) {
    const [, , , len, level, , room, f] = LIST[k];
    let h = 17 + v * 7919;
    for (const c of k) h = Math.imul(h, 31) + c.charCodeAt(0);
    const s = track(len, h);
    f(s);
    return s.done(level, room);
  }
  return { info, make, SR };
})();
