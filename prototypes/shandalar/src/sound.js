// Ambience and effects, calculated while playing (no sound files).
function makeSound(rngOf) {
  // Every place is a quiet soundscape instead of a tune: air (endless noise that swells like wind or surf), a soft chord
  // that breathes very slowly, single far-off sounds and, now and then, one gentle note. Nothing has a beat.
  // air: [kind, loudness]; pad: [root (midi), steps, loudness]; far: [sound, seconds between, loudness, 'n'ight or 'd'ay only]; note: [instrument, seconds between]
  const PLACE = {
    title: { air: [['wind', 0.5]], pad: [50, [0, 7, 14], 1], note: ['harp', 9] },
    town: { air: [['people', 0.7], ['hearth', 0.45]], pad: [55, [0, 7, 12], 0.5], far: [['hammer', 17, 0.5, 'd'], ['bell', 48, 0.5], ['crackle', 2.5, 0.5], ['cricket', 7, 0.5, 'n']], note: ['lute', 13] },
    W: { air: [['wind', 0.6]], pad: [55, [0, 7, 16], 0.8], far: [['bird', 7, 0.8, 'd'], ['cricket', 5, 0.7, 'n']], note: ['harp', 11] },
    U: { air: [['surf', 1]], pad: [52, [0, 7, 14], 0.8], far: [['gull', 19, 0.5, 'd']], note: ['bell', 13] },
    B: { air: [['wind', 0.45], ['hum', 0.5]], pad: [45, [0, 7, 15], 0.9], far: [['frog', 9, 0.6], ['owl', 21, 0.6, 'n'], ['bubble', 6, 0.5]], note: ['bell', 19] },
    R: { air: [['wind', 0.5], ['rumble', 0.7]], pad: [48, [0, 7, 12], 0.8], far: [['crackle', 3, 0.6], ['stone', 16, 0.5]], note: ['lute', 17] },
    G: { air: [['leaves', 0.8]], pad: [50, [0, 7, 16], 0.8], far: [['bird', 5, 0.9, 'd'], ['cricket', 4, 0.8, 'n'], ['owl', 18, 0.7, 'n']], note: ['harp', 14] },
    X: { air: [['wind', 0.6]], pad: [46, [0, 7, 18], 0.9], far: [['chime', 9, 0.6]], note: ['bell', 15] },
    dun: { air: [['hum', 0.9]], pad: [43, [0, 7, 12], 0.8], far: [['drip', 4, 0.8], ['stone', 23, 0.5]], note: ['bell', 23] }
  };
  // what sounds different in a story
  const TALE = {
    zendikar: {
      W: { air: [['wind', 0.9]], pad: [57, [0, 7, 18], 0.8], far: [['chime', 9, 0.6], ['stone', 24, 0.4]], note: ['bell', 14] },
      R: { air: [['rumble', 0.9], ['wind', 0.4]], pad: [45, [0, 7, 13], 0.8], far: [['crackle', 3, 0.6], ['stone', 13, 0.6]], note: ['lute', 19] },
      X: { air: [['surf', 0.9]], pad: [53, [0, 7, 18], 0.8], far: [['gull', 15, 0.5, 'd'], ['chime', 12, 0.5]], note: ['harp', 12] }
    },
    ravnica: {
      W: { air: [['people', 0.45], ['wind', 0.4]], pad: [53, [0, 7, 16], 0.7], far: [['bell', 31, 0.7], ['dove', 11, 0.6, 'd']], note: ['harp', 14] },
      U: { air: [['surf', 0.6], ['people', 0.25]], pad: [52, [0, 7, 14], 0.8], far: [['bell', 37, 0.5], ['drip', 6, 0.5]], note: ['bell', 14] },
      B: { air: [['hum', 0.7], ['people', 0.2]], pad: [43, [0, 7, 15], 0.8], far: [['drip', 5, 0.7], ['bubble', 7, 0.5]], note: ['bell', 20] },
      R: { air: [['people', 0.35], ['rumble', 0.6]], pad: [48, [0, 7, 10], 0.7], far: [['hammer', 9, 0.6], ['crackle', 4, 0.5]], note: ['lute', 17] },
      G: { air: [['leaves', 0.7], ['people', 0.2]], pad: [50, [0, 7, 16], 0.8], far: [['bird', 6, 0.8, 'd'], ['cricket', 5, 0.7, 'n']], note: ['harp', 13] },
      X: { air: [['people', 0.55], ['wind', 0.3]], pad: [50, [0, 7, 15], 0.7], far: [['bell', 29, 0.6], ['hammer', 21, 0.4, 'd']], note: ['lute', 15] }
    },
    innistrad: {
      title: { air: [['wind', 0.7]], pad: [45, [0, 7, 15], 1], far: [['crow', 21, 0.5], ['bell', 27, 0.6]] },
      town: { air: [['hearth', 0.6], ['people', 0.4], ['wind', 0.3]], pad: [52, [0, 7, 15], 0.5], far: [['bell', 33, 0.6], ['crackle', 2.5, 0.5], ['cricket', 8, 0.4, 'n']], note: ['lute', 15] },
      W: { air: [['wind', 0.8]], pad: [50, [0, 7, 15], 0.8], far: [['crow', 14, 0.6, 'd'], ['bell', 41, 0.5], ['cricket', 5, 0.7, 'n']], note: ['harp', 15] },
      U: { air: [['surf', 0.9], ['wind', 0.4]], pad: [49, [0, 7, 15], 0.8], far: [['bell', 26, 0.5], ['gull', 27, 0.35, 'd']], note: ['bell', 17] },
      R: { air: [['wind', 1]], pad: [47, [0, 7, 15], 0.8], far: [['howl', 31, 0.5, 'n'], ['chime', 14, 0.4]], note: ['harp', 16] },
      G: { air: [['leaves', 0.8], ['wind', 0.3]], pad: [46, [0, 7, 14], 0.8], far: [['owl', 13, 0.7, 'n'], ['howl', 37, 0.5, 'n'], ['crow', 16, 0.5, 'd'], ['cricket', 5, 0.6, 'n']], note: ['harp', 17] },
      X: { air: [['wind', 0.8]], pad: [43, [0, 7, 15], 0.9], far: [['bell', 23, 0.6], ['crow', 19, 0.5]] }
    },
    phyrexia: {
      title: { air: [['hum', 0.8], ['wind', 0.3]], pad: [42, [0, 7, 13], 1], far: [['chime', 11, 0.6]] },
      town: { air: [['people', 0.4], ['hearth', 0.5], ['hum', 0.3]], pad: [50, [0, 7, 15], 0.5], far: [['hammer', 14, 0.5], ['crackle', 3, 0.5]], note: ['lute', 16] },
      W: { air: [['wind', 0.5], ['hum', 0.4]], pad: [54, [0, 7, 13], 0.7], far: [['chime', 7, 0.6]], note: ['bell', 15] },
      U: { air: [['surf', 0.6], ['hum', 0.4]], pad: [49, [0, 7, 18], 0.8], far: [['drip', 5, 0.7], ['chime', 9, 0.5]], note: ['bell', 14] },
      B: { air: [['hum', 0.8]], pad: [41, [0, 7, 13], 0.8], far: [['bubble', 4, 0.8], ['drip', 9, 0.5]] },
      R: { air: [['rumble', 1]], pad: [43, [0, 7, 13], 0.7], far: [['hammer', 8, 0.6], ['crackle', 3, 0.6]] },
      G: { air: [['leaves', 0.4], ['hum', 0.5]], pad: [45, [0, 7, 15], 0.8], far: [['chime', 6, 0.6], ['cricket', 7, 0.6]], note: ['harp', 18] },
      X: { air: [['wind', 1]], pad: [44, [0, 7, 15], 0.8], far: [['stone', 18, 0.5], ['chime', 13, 0.4]] }
    }
  };
  let tale = {};
  let ac = null, music, fx, echo, noise, soft, now = null, name = null, want = null, dark = 0, since = 0, timer = 0, vol = { m: 0.5, f: 0.7 };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function init(ctx) {
    ac = ctx || new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    const out = ac.createDynamicsCompressor();
    out.threshold.value = -14; out.ratio.value = 5;
    out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); echo = ac.createDelay(1);
    const fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
    echo.delayTime.value = 0.43; fb.gain.value = 0.42; lp.frequency.value = 1300; wet.gain.value = 0.5;
    echo.connect(lp).connect(fb).connect(echo); lp.connect(wet).connect(music);
    music.connect(out); fx.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0), r = rngOf(5);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    // softer noise for the air, in stereo and with a seam nobody hears
    const L = ac.sampleRate * 7, E = ac.sampleRate; soft = ac.createBuffer(2, L, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const q = new Float32Array(L + E), o = soft.getChannelData(c); let a = 0, b = 0;
      for (let i = 0; i < L + E; i++) { const w = r() * 2 - 1; a = 0.985 * a + 0.015 * w; b = 0.86 * b + 0.14 * w; q[i] = a * 3.2 + b * 0.55; }
      for (let i = 0; i < L; i++) { const k = i < E ? i / E : 1; o[i] = q[i] * Math.sqrt(k) + (i < E ? q[L + i] * Math.sqrt(1 - k) : 0); }
    }
    volume(vol);
  }
  function osc(type, f, t, len, v, o = {}) {
    const g = ac.createGain(), a = o.a ?? 0.005, q = ac.createOscillator(), F = ac.createBiquadFilter();
    q.type = type; q.frequency.setValueAtTime(f, t);
    if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + (o.sl ?? len));
    if (o.det) q.detune.value = o.det;
    F.type = 'lowpass'; F.frequency.setValueAtTime(o.cut ?? 8000, t);
    if (o.cut2) F.frequency.exponentialRampToValueAtTime(o.cut2, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    if (o.hold) g.gain.setValueAtTime(v, t + Math.max(a, len * o.hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + 0.35); l.connect(lg).connect(q.frequency); l.start(t); l.stop(t + len + 0.05); }
    q.connect(F).connect(g).connect(o.bus || fx);
    if (o.wet) g.connect(echo);
    q.start(t); q.stop(t + len + 0.05);
  }
  function hiss(t, len, v, f, o = {}) {
    const s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true;
    F.type = o.type || 'bandpass'; F.Q.value = o.q ?? 1; F.frequency.setValueAtTime(f, t);
    if (o.to) F.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(F).connect(g).connect(o.bus || fx);
    s.start(t, (t * 0.37) % 0.8); s.stop(t + len + 0.05);
  }
  // the air: filter, frequency, loudness, how much and how slowly it swells
  const AIR = {
    wind: ['bandpass', 420, 0.5, 0.055, 0.6, 11], surf: ['lowpass', 700, 0.3, 0.05, 0.75, 8.5], leaves: ['bandpass', 1500, 0.4, 0.028, 0.55, 7], hum: ['lowpass', 150, 0.6, 0.075, 0.3, 17],
    rumble: ['lowpass', 110, 0.7, 0.09, 0.4, 13], people: ['bandpass', 430, 1.4, 0.05, 0.35, 3.1], hearth: ['lowpass', 380, 0.4, 0.035, 0.3, 5]
  };
  function air(bus, kind, v, k) {
    const [type, f, q, loud, sw, per] = AIR[kind], s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(), all = [s];
    s.buffer = soft; s.loop = true; s.playbackRate.value = 0.9 + k * 0.07;
    F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = loud * v * (1 - sw / 2);
    // two slow waves that never meet, so that it does not repeat
    for (const [m, p] of [[0.34, per], [0.2, per * 2.7]]) { const l = ac.createOscillator(), a = ac.createGain(), b = ac.createGain(); l.frequency.value = 1 / p; a.gain.value = loud * v * sw * m; b.gain.value = f * sw * m * 0.8; l.connect(a).connect(g.gain); l.connect(b).connect(F.frequency); l.start(0); all.push(l); }
    s.connect(F).connect(g).connect(bus); s.start(0, k * 1.7);
    return all;
  }
  const note = (f, t, len, v, bus, o = {}) => osc(o.w || 'sine', f, t, len, v, { a: 0.02, cut: 2200, wet: 1, bus, ...o });
  const INS = {
    harp: (f, t, bus) => { note(f, t, 3, 0.05, bus, { w: 'triangle', cut: 1500, cut2: 400, a: 0.012 }); },
    bell: (f, t, bus) => { note(f, t, 4.5, 0.036, bus, { a: 0.03 }); note(f * 2.01, t, 2.2, 0.007, bus); },
    lute: (f, t, bus) => { note(f, t, 1.8, 0.05, bus, { w: 'triangle', cut: 1200, cut2: 300, a: 0.01 }); }
  };
  // far away: every one of them soft enough to be missed
  const FAR = {
    bird: (t, v, b, r) => { const f = 2100 + r() * 1100, n = 2 + r.int(3); for (let i = 0; i < n; i++) note(f * (1 + (r() - 0.5) * 0.12), t + i * (0.13 + r() * 0.05), 0.11, 0.013 * v, b, { to: f * (r() < 0.5 ? 1.25 : 0.84), a: 0.025, cut: 5000 }); },
    dove: (t, v, b) => { for (const [i, l] of [[0, 0.3], [0.42, 0.55], [1.1, 0.35]]) note(430, t + i, l, 0.02 * v, b, { to: 400, a: 0.08 }); },
    cricket: (t, v, b, r) => { const f = 3700 + r() * 400; for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) note(f, t + k * 0.6 + i * 0.055, 0.045, 0.0055 * v, b, { a: 0.015, cut: 6000, wet: 0 }); },
    owl: (t, v, b) => { note(330, t, 0.35, 0.028 * v, b, { a: 0.09 }); note(320, t + 0.7, 0.8, 0.032 * v, b, { a: 0.12, to: 296 }); },
    crow: (t, v, b) => { for (const i of [0, 0.42]) note(540, t + i, 0.24, 0.011 * v, b, { w: 'sawtooth', to: 430, a: 0.05, cut: 1300 }); },
    gull: (t, v, b) => { for (const [i, f] of [[0, 1050], [0.5, 980], [0.9, 930]]) note(f, t + i, 0.38, 0.011 * v, b, { to: f * 0.78, a: 0.08 }); },
    howl: (t, v, b) => note(300, t, 2.8, 0.026 * v, b, { to: 415, sl: 0.9, a: 0.6, hold: 0.5 }),
    frog: (t, v, b) => { for (let i = 0; i < 3; i++) note(150, t + i * 0.2, 0.13, 0.03 * v, b, { to: 118, a: 0.03, cut: 700 }); },
    bell: (t, v, b) => { for (const [k, q, l] of [[1, 1, 6], [2.02, 0.4, 4], [2.98, 0.2, 2.6]]) note(196 * k, t, l, 0.03 * v * q, b, { a: 0.03 }); },
    chime: (t, v, b, r) => { for (let i = 0; i < 1 + r.int(3); i++) note(r.pick([1175, 1319, 1568, 1760]), t + i * (0.3 + r() * 0.5), 2.6, 0.012 * v, b, { a: 0.015, cut: 5000 }); },
    drip: (t, v, b, r) => { const f = 900 + r() * 500; note(f, t, 0.16, 0.022 * v, b, { to: f * 1.7, a: 0.006, cut: 4000 }); },
    bubble: (t, v, b, r) => { for (let i = 0; i < 2 + r.int(2); i++) note(170 + r() * 80, t + i * 0.16, 0.13, 0.03 * v, b, { to: 340, a: 0.03 }); },
    crackle: (t, v, b, r) => { for (let i = 0; i < 2 + r.int(4); i++) hiss(t + r() * 0.8, 0.03, 0.035 * v, 1500 + r() * 1500, { bus: b }); },
    stone: (t, v, b, r) => { for (let i = 0; i < 4; i++) hiss(t + i * 0.13 + r() * 0.08, 0.12, 0.05 * v / (1 + i * 0.4), 260 + r() * 160, { bus: b, a: 0.015 }); },
    hammer: (t, v, b, r) => { for (let i = 0; i < 2 + r.int(3); i++) note(1240, t + i * 0.62, 0.5, 0.008 * v, b, { a: 0.006, cut: 3000 }); }
  };
  const FIVE = [0, 2, 4, 7, 9, 12, 14, 16], MOLL = [0, 3, 5, 7, 10, 12, 15, 17];
  // a place begins softly while the last one fades
  function begin(n) {
    const t = ac.currentTime;
    if (now) { const o = now, g = o.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 3.5); for (const s of o.air) s.stop(t + 3.7); setTimeout(() => o.bus.disconnect(), 12000); }
    now = null;
    if (!n) return;
    const P = tale[n] || PLACE[n], bus = ac.createGain(), r = rngOf((n.charCodeAt(0) * 131 + n.length * 7 + Math.floor(t * 10)) | 0);
    bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(1, t + 4); bus.connect(music);
    now = { P, bus, r, air: P.air.flatMap(([k, v], i) => air(bus, k, v, i)), pad: t + 0.3, note: t + 5 + r() * 5, far: (P.far || []).map(f => t + 2 + r() * f[1]) };
  }
  function pump(until) {
    if (!ac) return;
    const t = ac.currentTime, lim = until ?? t + 0.6;
    // wait a moment at a border: whoever walks along it should not hear a change with every step
    if (want !== name && (until || !name || !want || (since ||= t) + 1.2 < t)) { name = want; since = 0; begin(name); } else if (want === name) since = 0;
    if (!now) return;
    const { P, bus, r } = now, [root, steps, loud] = P.pad, minor = steps[2] % 12 === 3 || steps[2] % 12 === 1;
    // a tab that slept must not catch up
    if (!until) { if (now.pad < t - 1) now.pad = t; if (now.note < t - 1) now.note = t + 4; now.far = now.far.map(q => (q < t - 1 ? t + 1 + r() * 4 : q)); }
    while (now.pad < lim) {
      const len = 13 + r() * 5, lift = r.pick([0, 0, -5, 0, 5]);
      for (const [i, d] of steps.entries()) for (const det of [-4, 4]) osc(i ? 'sine' : 'triangle', hz(root + d + (i ? 0 : 0) + (i === 1 ? 0 : lift)), now.pad + i * 0.8, len + 5, [0.02, 0.013, 0.009][i] * loud, { a: 5.5, hold: 0.55, cut: 520, det, bus });
      now.pad += len;
    }
    while (P.note && now.note < lim) {
      const k = 1 + (r() < 0.35 ? 1 + r.int(2) : 0); let at = now.note;
      for (let i = 0; i < k; i++) { INS[P.note[0]](hz(root + 12 + r.pick(minor ? MOLL : FIVE)), at, bus); at += 0.9 + r() * 0.9; }
      now.note += P.note[1] * (0.7 + r() * 0.8) + k;
    }
    (P.far || []).forEach(([kind, every, v, when], i) => {
      while (now.far[i] < lim) { if (!when || (when === 'n') === !!dark) FAR[kind](now.far[i], v, bus, r); now.far[i] += every * (0.6 + r() * 0.9); }
    });
  }
  const FX = {
    click: t => osc('triangle', 620, t, 0.05, 0.1, { to: 420 }),
    step: (t, k) => hiss(t, 0.07, 0.055, k === 'stone' ? 900 : k === 'road' ? 620 : 380, { q: 0.7, a: 0.012 }),
    coin: t => { for (const [i, f] of [1480, 1976, 2637].entries()) osc('sine', f * 0.75, t + i * 0.06, 0.3, 0.06, { a: 0.008 }); },
    card: t => hiss(t, 0.16, 0.2, 1400, { to: 4200, q: 0.7, a: 0.03 }),
    door: t => { osc('sawtooth', 90, t, 0.4, 0.13, { cut: 420, to: 60 }); hiss(t + 0.04, 0.3, 0.12, 300, { to: 160 }); },
    alert: t => { osc('triangle', 330, t, 0.2, 0.1, { cut: 1400, a: 0.015 }); osc('triangle', 440, t + 0.14, 0.45, 0.1, { cut: 1400, a: 0.02 }); },
    chest: t => { hiss(t, 0.18, 0.16, 420, { to: 900 }); for (const [i, m] of [67, 71, 74, 79].entries()) osc('triangle', hz(m), t + 0.14 + i * 0.07, 0.45, 0.14); },
    gate: t => { for (let i = 0; i < 6; i++) hiss(t + i * 0.09, 0.08, 0.16, 700 + i * 90, { q: 3 }); osc('sine', 70, t + 0.55, 0.5, 0.35, { to: 38 }); },
    heal: t => { for (const [i, m] of [72, 76, 79, 84].entries()) osc('sine', hz(m), t + i * 0.09, 0.8, 0.12, { a: 0.03 }); },
    magic: t => { osc('sine', 300, t, 0.9, 0.12, { to: 1200, a: 0.2 }); osc('sine', 452, t + 0.08, 0.9, 0.08, { to: 1810, a: 0.2 }); },
    level: t => { for (const [i, m] of [60, 64, 67, 72, 76].entries()) { osc('triangle', hz(m), t + i * 0.1, 0.6, 0.16); osc('sawtooth', hz(m - 12), t + i * 0.1, 0.4, 0.05, { cut: 1200 }); } },
    win: t => { for (const [i, m, l] of [[0, 67, 0.18], [0.18, 67, 0.12], [0.3, 72, 0.3], [0.6, 76, 0.2], [0.8, 79, 0.9]]) for (const k of [0, -5, -12]) osc('sawtooth', hz(m + k), t + i, l + 0.15, 0.07, { a: 0.02, hold: 0.6, cut: 2200 }); },
    lose: t => { for (const [i, m] of [[0, 60], [0.35, 58], [0.7, 55], [1.05, 48]]) osc('sawtooth', hz(m - 5), t + i, 0.6, 0.12, { a: 0.03, cut: 900 }); },
    night: t => { osc('sine', 392, t, 1.6, 0.1, { a: 0.1 }); osc('sine', 392 * 1.5, t + 0.5, 1.6, 0.07, { a: 0.1 }); }
  };
  function volume(v) {
    vol = { ...vol, ...v };
    if (!ac) return;
    music.gain.value = vol.m * vol.m * 3;
    fx.gain.value = vol.f * vol.f * 1.25;
  }
  return {
    PLACE, TALE, FX, init, pump, volume, get vol() { return vol; }, get on() { return !!ac; }, get name() { return want; },
    wake() { if (!ac) { init(); timer = setInterval(pump, 120); } if (ac.state === 'suspended') ac.resume(); },
    scene(n, night = 0) { want = n; dark = night; },
    story(id) { tale = TALE[id] || {}; name = null; },
    fx(n, k) { if (ac && vol.f && ac.state === 'running') FX[n]?.(ac.currentTime + 0.01, k); },
    sleep(b) { if (ac) b ? ac.suspend() : ac.resume(); }
  };
}
if (typeof module !== 'undefined') module.exports = { makeSound };
