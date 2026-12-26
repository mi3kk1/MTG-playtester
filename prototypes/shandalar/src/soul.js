// What makes somebody out of a figure: a face, a way to stand and a habit that shows now and then.
// "face habit posture". face: calm stern angry sad smug wide sly happy mad tired. posture: h bent, p proud, l ready to jump
const SOUL = {
  shandalar: `deserter:wide shiver h;knight:stern salute p;cleric:stern pray;angel:sad flutter p;raider:sly spin l;apprentice:wide conjure h;drake:calm flutter;tinker:happy nod h;robber:sly dig h;rats:mad sniff h;vampire:smug bow p;necro:mad laugh h;demon:smug beckon;goblin:mad jump l;barbarian:angry roar l;minotaur:angry roar l;pyro:mad conjure;elf:calm look;spider:sly sniff h;snake:sly look l;judith:mad laugh p;meren:sly conjure h;aurelia:stern salute p;griffin:calm look;cats:stern look;mirror:smug beckon p;baron:smug bow p;pirate:happy laugh;fang:angry roar h;faerie:happy flutter;orochi:calm conjure;geist:sad sigh;elenda:sad pray;cyclops:angry stomp h;lordW:stern salute p;lordU:smug conjure p;lordB:stern beckon p;last:smug laugh p;rival:smug spin p;wardW:angry salute p;wardU:smug beckon p;wardB:mad beckon h`,
  zendikar: `hook:happy spin l;emeria:calm flutter p;scale:sly look l;jori:happy think l;bloodchief:smug beckon p;nullr:tired shiver h;sage:sly think;witch:mad laugh;tuktuk:mad jump l;pyro:happy conjure;joraga:angry roar l;lordW:stern salute p;lordB:mad roar l;rival:smug spin p;wardW:stern salute p;wardB:sly beckon h;twins:happy look`,
  ravnica: `azorius:stern shush p;boros:stern salute p;orzhov:smug coin p;dimir:sly look h;simic:smug think;golgari:sly conjure;rakdos:mad laugh;gruul:angry roar h;selesnya:calm pray;advokist:smug coin;zonot:wide flutter;kraul:sly sniff h;thrill:mad spin l;tin:happy coin h;rubble:angry stomp l;lazotep:stern salute;butcher:angry spin l;herald:stern salute p;scorpion:angry roar h;locust:angry flutter;lordW:stern salute p;lordU:stern conjure p;lordB:angry salute p;lordR:angry roar l;lordG:stern flex p;rival:happy coin p;sunhome:stern salute;weird:wide shiver;minotaur:angry roar l;wardW:stern salute p;wardB:sly beckon p`,
  innistrad: `cathar:wide shiver h;mob:angry stomp l;inquisitor:stern shush p;flight:calm flutter p;guard:stern salute p;youth:mad laugh;stitch:happy think h;sleuth:sly look h;skaab:tired shiver h;grimgrin:mad laugh h;ghoul:tired shiver h;vault:smug beckon p;stromkirk:smug bow l;voldaren:smug bow p;markov:smug bow p;devil:mad jump l;sorcerer:mad conjure;hunter:stern look;mayor:smug roar;crone:tired sigh h;pilgrim:calm pray;revenant:angry shiver;baron:smug bow p;host:sad sigh;rutstein:happy coin h;lordW:angry salute p;lordU:happy think h;lordB:stern beckon p;lordR:smug bow p;last:stern salute p;last2:mad salute p;rival:tired sigh p;wardW:calm flutter p;wardB:mad roar h;wolves:angry look`,
  phyrexia: `acolyte:calm pray;blightsteel:angry shiver;legion:stern salute p;chancellor:calm flutter p;auriok:wide look h;raksha:angry roar l;gitaxian:sly think h;neurok:sly look h;brudi:wide nod;thane:mad spin l;slobad:mad jump h;vulshok:happy stomp;solphim:mad laugh;swarm:angry sniff h;migloz:angry stomp h;splicer:calm conjure;sylvok:sad sigh h;ezuri:sly flex;malcator:stern shush p;aron:sad sigh h;selenia:angry salute p;lordW:calm flutter p;lordU:smug think h;lordB:smug beckon p;last:smug beckon p;rival:sly spin l;wardW:sad pray p;wardU:calm look p`,
  who: `Tazri:stern salute p;Jori En:happy think;Drana:smug beckon p;Mina and Denn:happy look;Lavinia:stern salute p;Aurelia:stern salute p;Vraska:sly look p;Thalia:stern salute p;Halana and Alena:happy look;Sigarda:calm flutter p;Sorin:tired sigh p;Melira:happy nod;Koth:happy stomp`,
  walk: `ajani:calm roar l;jace:calm conjure h;liliana:smug conjure p;chandra:happy conjure l;garruk:angry stomp h;gideon:stern flex p;nissa:calm conjure;teyo:wide jump;ral:smug laugh p;kaya:sly spin;domri:mad jump l;vivien:stern look p;tamiyo:calm nod;nahiri:angry spin p;arlinn:happy look;elspeth:sad salute p;kaito:sly spin l;tyvar:smug flex p`
};
const souls = {};
for (const w in SOUL) for (const q of SOUL[w].split(';')) { const [n, v] = q.split(':'); souls[w + '-' + n] = v.split(' '); }
const soulOf = k => souls[(k || '').replace(/[\d.]+$/, m => (souls[k] ? m : ''))] || ['calm', 'look', ''];
// habits. p runs from 0 to 1, e rises and falls again. Each one gives back what is different from standing still
const HABIT = {
  look: p => ({ hx: Math.sin(p * TAU) * 0.9, tilt: Math.sin(p * TAU) * 0.06 }),
  laugh: (p, e) => ({ hy: -Math.abs(Math.sin(p * TAU * 2)) * 0.9, tilt: -0.16 * e, mood: 'laugh', lean: -0.07 * e }),
  roar: (p, e, o) => ({ hy: -0.7 * e, tilt: -0.2 * e, mood: 'roar', lean: -0.1 * e, La: 'up', shake: e > 0.7 }),
  salute: (p, e) => (e > 0.35 ? { Ra: 'raise', Rw: 0.02, hy: -0.5 * e } : {}),
  spin: p => ({ Rw: 0.22 + p * TAU, Ra: 'fore' }),
  bow: (p, e) => ({ lean: 0.34 * e, La: e > 0.3 ? 'cross' : undefined, mood: 'shut' }),
  nod: p => ({ hy: Math.max(0, Math.sin(p * TAU * 2)) * 1.1 }),
  pray: (p, e) => (e > 0.25 ? { La: 'cross', hy: 0.9 * e, tilt: 0.14 * e, mood: 'shut' } : {}),
  sigh: (p, e) => ({ hy: p < 0.4 ? -0.6 * e : 1 * e, tilt: 0.12 * e, lean: 0.07 * e, mood: p > 0.4 ? 'shut' : 0 }),
  shiver: p => ({ shake: 1, mood: 'wide', hy: 0.6 }),
  think: (p, e) => ({ La: e > 0.3 ? [3.4, 4.4, -3.8, -1.6] : undefined, tilt: 0.12 * e, hx: 0.3 * e, mood: 'sly' }),
  shush: (p, e) => (e > 0.3 ? { La: [3.2, 3.6, -4.6, -2.4], tilt: -0.05, mood: 'stern' } : {}),
  beckon: p => ({ La: Math.sin(p * TAU * 2) > 0 ? 'cast' : 'fore', mood: 'smug' }),
  flex: (p, e) => (e > 0.3 ? { La: 'up', Ra: 'up', lean: -0.06, mood: 'smug' } : {}),
  stomp: p => ({ dy: -Math.abs(Math.sin(p * TAU)) * 2.2, mood: 'roar', La: 'up' }),
  jump: p => ({ dy: -Math.abs(Math.sin(p * TAU)) * 4, La: 'up', mood: 'laugh' }),
  flutter: (p, e) => ({ dy: -2.4 * e, fast: 1 + e * 0.5, La: 'out' }),
  sniff: p => ({ hx: 1.1, hy: Math.sin(p * TAU * 3) * 0.6, lean: 0.12 }),
  dig: p => ({ lean: 0.2, La: Math.sin(p * TAU * 2) > 0 ? 'down' : 'fore', hy: 0.6 }),
  coin: p => ({ La: 'fore', coin: p, mood: 'smug' }),
  conjure: (p, e) => ({ La: e > 0.25 ? 'up' : 'cast', orb: e })
};
const STAND = { h: { lean: 0.11, hx: 0.9, hy: 0.6 }, p: { lean: -0.05, hy: -0.4 }, l: { lean: 0.08, wide: 1.25 } };
// one habit takes HAB frames; g.qk tells how far it is
function soul(g, o) {
  g.souled = 1;
  const [face, habit, st] = soulOf(g.who), S = o.sit || o.still ? {} : STAND[st] || {}, a = { ...o, mood: o.mood || face, wides: S.wide || 1, lean: (o.lean || 0) + (S.lean || 0), hx: (o.hx || 0) + (S.hx || 0), hy: (o.hy || 0) + (S.hy || 0) };
  if (g.qk == null || g.qk < 0) return a;
  const p = g.qk, e = Math.sin(p * Math.PI), h = o.sit ? HABIT.look(p, e, o) : (HABIT[habit] || HABIT.look)(p, e, o);
  for (const k of ['lean', 'hx', 'hy']) if (h[k]) a[k] += h[k];
  for (const k of ['La', 'Ra', 'Rw', 'mood']) if (h[k] != null && h[k] !== 0) a[k] = h[k];
  if (h.Ra === 'raise' && !o.R) a.Ra = 'up';
  a.tilt = (o.tilt || 0) + (h.tilt || 0); a.dy = h.dy || 0; a.shake = h.shake; a.orb = h.orb; a.coin = h.coin;
  if (h.fast && o.wings) a.wings = { ...o.wings, open: Math.min(1, 0.62 + 0.38 * Math.sin(p * TAU * 3)) };
  return a;
}
// brows, eyes and a mouth in whole pixels; x0,x1: where the eyes are, y: their height
function features(g, o) {
  if (o.oneeye) return;
  const k = g.k, n = k > 2.1 ? 2 : 1, s = tone2x(o.skin), dark = tone2(s, -0.62), m = g.act >= 0 ? (o.mood === 'calm' || o.mood === 'sad' ? 'stern' : 'angry') : o.mood || 'calm', blink = g.t > 0.85 && g.act < 0 && !(g.qk >= 0);
  const brow = o.hair && o.hairk !== 'bald' && mat(tone2x(o.hair)).L < 0.62 ? tone2(tone2x(o.hair), -0.45) : dark, E = o.eye, ink = E ? E : '#171424';
  const [ax, ay] = g.px(-0.9, -0.2).map(Math.floor), [bx, by] = g.px(1.9, -0.2).map(Math.floor), P = (c, x, y, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.set(c, x + i, y + j); };
  const shut = blink || m === 'shut' || m === 'laugh', high = m === 'wide' ? 1 : 0, low = m === 'sly' || m === 'tired' || m === 'roar';
  if (E) { g.glow(E, -0.9, -0.1, 2, 0.45); g.glow(E, 1.9, -0.1, 2, 0.45); }
  for (const [x, y, q] of [[ax, ay, -1], [bx, by, 1]]) {
    if (shut) { P(dark, x - (n > 1 ? 1 : 0), y + n - 1, n + (n > 1 ? 1 : 0)); if (m === 'laugh') P(dark, x + (q < 0 ? -1 : 1), y + n); }
    else {
      const h = low ? n : n + 1 + high * (n - 1);
      if (n > 1 && E) { // a glowing eye: large, slanted, with a glint
        const z = k > 4.4 ? 2 : 1, e = tone2x(E), d = tone2(e, -0.35), S = q < 0 ? ['XX..', 'XWX.', 'dXWX', '.dXX'] : ['..X', '.XX', 'dXd', 'Xd.'], A = m === 'sad' || m === 'wide' ? S.map(r => [...r].reverse().join('')) : S;
        A.slice(low ? 2 : 0).forEach((r, j) => [...r].forEach((v, i) => v !== '.' && P(v === 'W' ? '#ffffff' : v === 'd' ? d : e, x - 1 * z + i * z, y - z + j * z, z, z))); continue;
      }
      if (n > 1) { P('#f4f0f4', x - 1, y, 1, h); P(tone2x(ink), x, y, 2, h); if (E) P('#ffffff', x, y); }
      else { P(tone2x(ink), x, y, 1, h); if (high) P('#f4f0f4', x - 1, y); }
    }
    // brows
    const by_ = y - 1 - high - (n > 1 ? 1 : 0), w = n + 1, L = x - (q < 0 ? 1 : 0), c = brow, B = (i, d) => P(c, L + i, by_ + d, 1, n > 1 ? 2 : 1);
    if (m === 'angry' || m === 'roar' || m === 'mad') { for (let i = 0; i < w; i++) B(i, (q < 0 ? i : w - 1 - i) >= w / 2 ? n - 1 + (n > 1 ? 0 : 0) : -1 + (n > 1 ? 1 : 0)); }
    else if (m === 'sad' || m === 'wide') { for (let i = 0; i < w; i++) B(i, (q < 0 ? i : w - 1 - i) >= w / 2 ? -1 : 0); }
    else if (m === 'smug') { for (let i = 0; i < w; i++) B(i, q > 0 ? -1 : 0); }
    else if (m === 'stern' || m === 'tired' || m === 'sly') { for (let i = 0; i < w; i++) B(i, 0); }
    else if (n > 1) for (let i = 0; i < w; i++) B(i, -1);
  }
  if (o.fang && !['roar', 'laugh', 'mad'].includes(m)) { const [X, Y] = g.px(0.55, 1.75).map(Math.floor); P('#ffffff', X, Y + 1, 1, n); P('#ffffff', X + n + 1, Y + 1, 1, n); }
  if (o.beard && !['roar', 'laugh'].includes(m)) return;
  const [mx, my] = g.px(0.55, 1.75).map(Math.floor), w = n + 1, red = '#6a1a24';
  if (m === 'roar') { P(red, mx, my, w + n - 1, n + 1); P('#fff6ea', mx, my, w + n - 1); }
  else if (m === 'laugh') { P(red, mx, my, w + n - 1, n + 1); P('#fff6ea', mx, my, w + n - 1); }
  else if (m === 'mad') { P('#fff6ea', mx - 1, my, w + n); P(dark, mx - 1, my + 1, w + n); }
  else if (m === 'happy') { P(dark, mx, my + n - 1, w); P(dark, mx + w, my + n - 2); P(dark, mx - 1, my + n - 2); }
  else if (m === 'smug') { P(dark, mx, my, w); P(dark, mx + w, my - 1); }
  else if (m === 'sad' || m === 'tired') { P(dark, mx, my, w); P(dark, mx + w, my + 1); }
  else if (m === 'wide') P(red, mx + 1, my, n, n);
  else if (m === 'stern' || m === 'angry') P(dark, mx, my, w + n - 1);
  else if (n > 1) P(dark, mx, my, w);
}
