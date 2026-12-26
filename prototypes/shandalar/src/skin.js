// The look of the windows: every world has its own frame, colours and stone, and the signs on the buttons are drawn here, pixel by pixel.
const UISKIN = {
  //            panel, raised, metal of the frame, light, cloth, corner
  shandalar: ['#1a2136', '#2a3454', '#b38a42', '#ffd36a', '#2f4f8c', 'gem'],
  zendikar: ['#15272c', '#22414a', '#6fa9a6', '#ffd36a', '#2f7f86', 'hedron'],
  ravnica: ['#221f2c', '#393448', '#b9804c', '#ffcf6e', '#7a3f34', 'cog'],
  innistrad: ['#1d1721', '#35283a', '#9a8a98', '#f2cf86', '#7a2436', 'moon'],
  phyrexia: ['#201e22', '#3a3338', '#cfc2b8', '#ffc27a', '#a02a24', 'spike']
};
// 12 x 12, one letter for each pixel: k ink, w white, g gold, o orange, r red, b blue, t wood, s steel, l leather, e leaf, p violet, d dark
const INKS = { k: '#120d1a', w: '#fff6dc', g: '#ffcf5a', o: '#d98a2c', r: '#ee4d48', b: '#58a8ee', t: '#9a6636', s: '#c3cddd', l: '#c98b52', e: '#67b04e', p: '#b06bea', d: '#5d6880', c: '#e9d7ac' };
const SIGNS = {
  hp: '..kk...kk...|.krrk.krrk..|krwrrkrrrrk.|krwrrrrrrrk.|krrrrrrrrrk.|krrrrrrrrrk.|.krrrrrrrk..|..krrrrrk...|...krrrk....|....krk.....|.....k......|............',
  go: '...kkkkk....|..kgggggk...|.kgwwggggk..|kgwggkgggok.|kgwgkkkggok.|kgggkgkggok.|kgggkkkggok.|kggggkgggok.|.kggggggok..|..kgooook...|...kkkkk....|............',
  fo: '............|...kkkkkk...|..kllllllk..|.klclclcllk.|.klllllllok.|kllllllllook|kllllllllook|kclllllllook|.kcloooook..|..kkkkkkkk..|............|............',
  deck: '..kkkkkk....|..kwwwwkkk..|..kwbbwkwwk.|..kwbbwkrwk.|..kwbbwkrwk.|..kwwwwkwwk.|..kwccwkcwk.|..kwccwkcwk.|..kwwwwkwwk.|..kkkkkkkkk.|............|............',
  hero: '....kkkk....|...kddddk...|..kddddddk..|..kdkkkkdk..|..kdkcckdk..|..kddccddk..|...krrrrk...|..krrrrrrk..|.kddrrdddk..|.kdddddddk..|.kkkkkkkkk..|............',
  map: 'kk....kk....|kckk.kcckkk.|kccckcccckck|kcrcccecccck|kccrccceccck|kcccrcccccck|kccccrcckcck|kckccckrkcck|kcckkccckrck|kkk..kkk.kkk|............|............',
  journal: '.kkkkkkkkk..|kllllllllgk.|klggggglllk.|klllllllcck.|klgggglllck.|klllllllcck.|klllllllcck.|kllllrllcck.|kkkkkrkkcck.|.kccrccccck.|..kkkkkkkk..|............',
  menu: '....kkk.....|.kk.ksk.kk..|kskkssskksk.|.kssssssssk.|..kskkkkssk.|kksskddksskk|kssskddksssk|kksskkkksskk|..kssssssk..|.kskkssskksk|..k.kskk.k..|.....k......',
  fire: '.....k......|....kok.....|...kook.k...|..korook.k..|..korgookok.|.krogggook..|.krggwggok..|.krggwggrk..|..krgggrk...|.tkkrrrkkt..|..ttktktt...|.tt.....tt..',
  fight: 'k..........k|ksk......ksk|.kssk..kssk.|..kssk.kssk.|...ksskssk..|....kwssk...|...ksskssk..|.gkssk.kssgk|..gsk...kgk.|.tkgg..ggkt.|kt..k..k..tk|............',
  flee: '....kkkk....|....kllk....|....kllk....|....kllk....|....kllkk...|...klllllk..|..kllllllkk.|.kttllllllok|.ktttlllloook|..kkkkkkkkk.|............|............',
  bribe: '....k..k....|....kggk....|.....kk.....|...kkllkk...|..klllgllk..|.kllllgglk..|.kllgggllk..|.klllggglk..|.klggglllk..|..kllgllk...|...kkkkk....|............',
  inn: '............|.kkkkkkk....|kwcwcwwwk...|kkkkkkkkkkk.|kogogoggkk.k|kogogogok..k|kogogogok..k|kogogogokkk.|kogogogok...|koooooook...|.kkkkkkk....|............',
  market: '.kkkkkkkkkk.|krwrrwrrwrrk|krwrrwrrwrrk|.krkrkrkrkk.|.kt......tk.|.kt.k.kk.tk.|.kt.r.gg.tk.|.kttttttttk.|.klllllllllk|.kt......tk.|.kk......kk.|............',
  sell: '.....k......|....kgk.....|kkkkkgkkkkk.|kg..kgk..gk.|k.k.kgk.k.k.|k.k.kgk.k.k.|ggggkgkgggg.|.gg.kgk.gg..|....kgk.....|...kggok....|..kggggok...|..kkkkkkk...',
  shop: '..kkkkkk....|.kssssssk...|ksswssssdk..|.kddkkddk...|..kkttkk....|....ttk.....|...kttk.....|...kttk.....|...kttk.....|...kttk.....|...kkkk.....|............',
  road: '..kkkkkkk...|.kwwcwwcwk..|kwwwcwwcwwk.|kwwwcwwcwwk.|kttttttttttk|kltltltltltk|kkkkkkkkkkkk|.kttk..kttk.|kttttkkttttk|.kttk..kttk.|..kk....kk..|............',
  home: '.....kk.....|....krrk....|...krrrrk...|..krrrrrrk..|.krrrrrrrrk.|krrrrrrrrrrk|.kwwwwwwwwk.|.kwggwwkkwk.|.kwggwwkkwk.|.kwwwwwkkwk.|.kkkkkkkkkk.|............',
  arena: 'k.kkkkkkkk..|tkrrrrrrrrk.|tkrrggrrrk..|tkrggggrk...|tkrrggrrrk..|tkrrrrrrrrk.|tkkkkkkkkk..|tk..........|tk..........|tk..........|tk..........|kk..........',
  close: '.kkkkkkkk...|.kttttttk...|.kttttttk.k.|.kttttttk.gk|.ktttttgkkgg|.ktttttgkggg|.kttttttkkgg|.kttttttk.gk|.kttttttk.k.|.kttttttk...|.kkkkkkkk...|............',
  rune: '.....kk.....|....kbbk....|...kbwbbk...|..kbwbbbbk..|.kbwbkkbbbk.|kbbbkbbkbbbk|kbbbbkkbbbbk|.kbbkbbkbbk.|..kbbbbbbk..|...kbbbbk...|....kbbk....|.....kk.....'
};
const signs_ = {};
function signUrl(k) {
  if (signs_[k]) return signs_[k];
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 12;
  SIGNS[k].split('|').forEach((r, j) => [...r].forEach((q, i) => { if (INKS[q]) { x.fillStyle = INKS[q]; x.fillRect(i, j, 1, 1); } }));
  return (signs_[k] = `url(${c.toDataURL()})`);
}
let skinK = '';
function uiSkin() {
  const id = UISKIN[ST?.id] ? ST.id : 'shandalar';
  if (skinK === id && $('#shskin')) return;
  skinK = id;
  const [p1, p2, m, gd, cl, corner] = UISKIN[id], H = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mx = (a, b, f) => '#' + H(a).map((v, i) => Math.round(v + (H(b)[i] - v) * f).toString(16).padStart(2, '0')).join('');
  const D = '#0b0812', dk = mx(m, D, 0.62), md = mx(m, D, 0.3), lt = mx(m, '#fffbe8', 0.5);
  // every picture is drawn small and shown with whole, larger pixels
  const cv_ = (w, h, f, k = 2) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; f((q, a, b, e = 1, g = 1) => { x.fillStyle = q; x.fillRect(a, b, e, g); }, x); const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = w * k; o.height = h * k; y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, w * k, h * k); return `url(${o.toDataURL()})`; };
  const frame = (m1, m2, m3, orn) => cv_(48, 48, (R, x) => {
    const ring = (c, i) => { R(c, i, i, 48 - 2 * i, 1); R(c, i, 47 - i, 48 - 2 * i, 1); R(c, i, i, 1, 48 - 2 * i); R(c, 47 - i, i, 1, 48 - 2 * i); };
    ring(D, 3); ring(m3, 4); ring(m1, 5); ring(m2, 6); ring(D, 7);
    // a corner, four times
    const C_ = (c, a, b, e = 1, g = 1) => { for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) R(c, fx ? 48 - a - e : a, fy ? 48 - b - g : b, e, g); };
    const dia = (c, X, Y, r) => { for (let j = -r; j <= r; j++) C_(c, X - (r - Math.abs(j)), Y + j, 2 * (r - Math.abs(j)) + 1); };
    if (orn === 'gem') { C_(D, 1, 1, 13, 13); C_(m2, 2, 2, 11, 11); C_(m3, 2, 2, 11); C_(m3, 2, 2, 1, 11); C_(m1, 3, 3, 9, 9); dia(D, 7, 7, 4); dia(cl, 7, 7, 3); dia(mx(cl, '#ffffff', 0.45), 6, 6, 1); C_(D, 14, 3, 4, 5); C_(m1, 14, 4, 3, 3); C_(D, 3, 14, 5, 4); C_(m1, 4, 14, 3, 3); }
    if (orn === 'hedron') { dia(D, 7, 7, 7); dia(m2, 7, 7, 6); dia(m1, 7, 7, 5); for (let i = 0; i < 6; i++) C_(m3, 7 - i, 2 + i); dia(D, 7, 7, 3); dia(mx(cl, '#9ffff0', 0.55), 7, 7, 2); dia('#e8fffa', 7, 7, 0); for (let i = 0; i < 4; i++) { C_(m1, 16 + i * 2, 5, 1, 2); C_(m1, 5, 16 + i * 2, 2, 1); } }
    if (orn === 'cog') { for (const [a, b] of [[6, 0], [6, 12], [0, 6], [12, 6], [2, 2], [10, 2], [2, 10], [10, 10]]) { C_(D, a - 0, b - 0, 4, 4); C_(m2, a + 1, b + 1, 2, 2); } for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); C_(D, 7 - w, 7 + j, 2 * w + 1); } for (let j = -4; j <= 4; j++) { const w = Math.round(Math.sqrt(19 - j * j)); C_(j < 0 ? m1 : m2, 7 - w, 7 + j, 2 * w + 1); } dia(D, 7, 7, 2); dia(cl, 7, 7, 1); }
    if (orn === 'moon') { for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j), e = Math.hypot(i - 3, j - 2.4); if (d < 6.6) C_(D, 7 + i, 7 + j); if (d < 5.6) C_(e < 4.4 ? p1 : d > 4.6 && j > 0 ? m2 : i + j < -4 ? m3 : lt, 7 + i, 7 + j); } dia(cl, 10, 9, 1); for (let i = 0; i < 3; i++) { C_(m1, 16 + i * 5, 2, 1, 3); C_(m1, 2, 16 + i * 5, 3, 1); C_(m2, 15 + i * 5, 4); C_(m2, 4, 15 + i * 5); } }
    if (orn === 'spike') { for (let i = 0; i < 17; i++) { const w = Math.max(1, Math.round((17 - i) / 4)); C_(D, 2 + i, 3, 1, w + 4); C_(D, 3, 2 + i, w + 4, 1); } for (let i = 0; i < 15; i++) { const w = Math.max(1, Math.round((15 - i) / 4)); C_(i % 5 ? m1 : m2, 4 + i, 4, 1, w + 1); C_(i % 5 ? lt : m2, 4, 4 + i, w + 1, 1); } C_(D, 0, 0, 6, 6); C_(lt, 1, 1, 4, 4); C_(cl, 2, 2, 2, 2); for (let i = 0; i < 9; i++) C_(cl, 5 + i, 5 + (i >> 2)); }
  });
  const button = (e, a, b) => cv_(16, 16, R => { R(D, 1, 0, 14, 16); R(D, 0, 1, 16, 14); R(e, 1, 1, 14, 14); R(D, 1, 1); R(D, 14, 1); R(D, 1, 14); R(D, 14, 14); R(b, 2, 2, 12, 12); R(a, 2, 2, 12, 9); R(mx(a, '#ffffff', 0.22), 2, 2, 12, 1); });
  const tex = cv_(64, 64, R => {
    const r = C.rng(77), j = mx(p1, D, 0.28), l = mx(p1, p2, 0.5); R(p1, 0, 0, 64, 64);
    if (corner === 'hedron') { for (let i = 0; i < 64; i++) for (const o of [0, 32]) { R(j, i, (i + o) % 64); R(j, i, (63 - i + o) % 64); } for (let i = 8; i < 24; i++) { R(l, i, i + 32); R(l, i + 32, 31 - i); } }
    else if (corner === 'cog') { for (let b = 0; b < 4; b++) { R(j, 0, b * 16, 64, 1); for (let a = 0; a < 2; a++) R(j, a * 32 + (b % 2) * 16, b * 16, 1, 16); R(l, 1, b * 16 + 1, 62, 1); } }
    else if (corner === 'moon') { for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const X = a * 16 + (b % 2) * 8, Y = b * 16 + 8; for (let i = -3; i <= 3; i++) { R(i % 3 ? j : l, (X + i + 64) % 64, Y); R(j, X % 64, (Y + i + 64) % 64); } } }
    else if (corner === 'spike') { for (let i = 0; i < 64; i++) { const a = Math.round(16 + Math.sin((i / 64) * 6.2832) * 7); R(j, a, i); R(l, a + 1, i); R(j, (a + 32) % 64, (i + 32) % 64); } }
    else for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const X = a * 32 + 16, Y = b * 32 + 16; for (let i = 0; i < 9; i++) { R(j, X - 8 + i, Y - i); R(j, X + i, Y - 8 + i); R(j, X - 8 + i, Y + i); R(j, X + i, Y + 8 - i); } R(l, X, Y); }
    for (let i = 0; i < 90; i++) R(i % 3 ? j : l, r.int(64), r.int(64));
  });
  const rule = cv_(120, 9, R => { for (let i = 0; i < 120; i++) { const f = Math.max(0, 1 - i / 120); if (i > 13 && (i % 3 < 2 * f + 0.5)) R(mx(m, p1, 1 - f), i, 4); } for (let j = -4; j <= 4; j++) R(D, 5 - (4 - Math.abs(j)), 4 + j, 9 - 2 * Math.abs(j)); for (let j = -3; j <= 3; j++) R(j < 0 ? gd : m, 5 - (3 - Math.abs(j)), 4 + j, 7 - 2 * Math.abs(j)); R('#fffbe8', 5, 3); });
  const b = (e, h) => button(e, mx(h, '#ffffff', 0.06), mx(h, D, 0.34)), V = {
    p1, p2, ed: mx(m, p2, 0.25), gd, cl, frame: frame(m, md, lt, corner), frameg: frame('#d8a43c', '#8a5a1c', '#ffe9a0', corner), tex, rule,
    b0: b(md, p2), b1: b(m, mx(mx(p2, cl, 0.45), m, 0.08)), bp: b('#ffd37a', '#b0701c'), bph: b('#ffe9b0', '#c88626'), bon: b('#fff1c9', '#e2c98e'), bx: b('#b06ae0', '#46285c'), bf: b('#ffb04a', '#8a3f14'), bg: b('#ffd25a', p2), bd: b(mx(md, p1, 0.5), mx(p2, p1, 0.5))
  };
  let e = $('#shskin'); if (!e) { e = document.createElement('style'); e.id = 'shskin'; document.head.append(e); }
  const on = (sel, k) => (sel.includes(' i.') ? `${sel}{--ic:${signUrl(k)}}` : `:is(${sel})::before{content:"";display:inline-block;width:24px;height:24px;margin-right:.4em;vertical-align:middle;image-rendering:pixelated;background:${signUrl(k)} 0 0/100% 100%}`);
  e.textContent = `:root #shw{${Object.entries(V).map(([k, v]) => `--${k}:${v}`).join(';')}}` + Object.entries({
    '#shw i.hp': 'hp', '#shw i.go': 'go', '#shw i.fo': 'fo', '#shh nav [data-x=deck]': 'deck', '#shh nav [data-x=hero]': 'hero', '#shh nav [data-x=map]': 'map', '#shh nav [data-x=journal]': 'journal', '#shw [data-x=chronicle]': 'journal', '#shh nav [data-x=menu]': 'menu', '#shw [data-x=fire]': 'fire',
    '#shw [data-x=fight],#shw [data-x=gfight],#shw [data-x=siege],#shw [data-x=wduel]': 'fight', '#shw [data-x=flee],#shw [data-x=gback]': 'flee', '#shw [data-x=bribe]': 'bribe', '#shw [data-x=stake]': 'deck', '#shw [data-x=runes]': 'rune', '#shw [data-x=dleave],#shw .town header [data-x=close]': 'close',
    ...Object.fromEntries(['market', 'inn', 'sell', 'shop', 'road', 'arena', 'home'].map(k => [`#shw .tabs2 [data-i=${k}]`, k]))
  }).map(([s, k]) => on(s, k)).join('');
}
// what nobody has drawn yet on the map: a sheet of old parchment
const SHEET = { shandalar: '#7a6544', zendikar: '#6d6a50', ravnica: '#75614c', innistrad: '#574a52', phyrexia: '#766e68' }, sheets = {};
function parchment(k) {
  const id = SHEET[ST?.id] ? ST.id : 'shandalar', key = id + k;
  if (sheets[key]) return sheets[key];
  const c = document.createElement('canvas'), x = c.getContext('2d'), r = C.rng(5), H = [1, 3, 5].map(i => parseInt(SHEET[id].slice(i, i + 2), 16)), n = 96, t = f => `rgb(${H.map(v => Math.round(v * f))})`;
  c.width = c.height = n * k; x.fillStyle = t(1); x.fillRect(0, 0, n * k, n * k);
  const dot = (f, a, b, w = 1, h = 1) => { x.fillStyle = t(f); x.fillRect(((a + n) % n) * k, ((b + n) % n) * k, w * k, h * k); };
  for (let i = 0; i < 260; i++) dot(i % 2 ? 0.93 : 1.06, r.int(n), r.int(n), 1 + r.int(4));
  // small waves and hills, as a mapmaker fills the empty places
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = i * 24 + (j % 2) * 12 + 4, Y = j * 24 + 8; if ((i + j) % 3) { for (const [a, b] of [[0, 1], [1, 0], [2, 0], [3, 1], [4, 1], [5, 0], [6, 0], [7, 1]]) dot(0.74, X + a, Y + b); } else for (let q = 0; q < 5; q++) { dot(0.72, X + q, Y + 4 - q); if (q < 4) dot(0.72, X + 5 + q, Y + 1 + q); if (q > 1) dot(0.82, X + 4 + (q >> 1), Y + q); } }
  return (sheets[key] = c);
}
