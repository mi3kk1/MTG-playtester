// The adventure itself: save game, traveling, towns, quests, castles, deck editor, and the bridge to the duel engine.
// Runs inside the page's script (after ui-menu.js) and uses its globals: G, U, H, S, LS, render, step, go, newGame …
const C = makeCards({ find, NAMES, TOK });
const WORLD = makeWorld(C.rng, ATLAS), SND = makeSound(C.rng);
let ANY = [...FOES, ...LORDS, LAST];
const foeOf = id => (id.includes(':') && foreign(id)) || ANY.find(f => f.id === id) || (id.startsWith('walk-') ? WALK[id.slice(5)].foe : special(id));
const CN = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', X: 'the Waste' };
let ST = STORIES[0], REGION = ST.region, WD = ST.word; // the story that is being played
const DAY = 240; // seconds of travel per day
let SV = null, W = null, R = null, P = null; // save, world, renderer, open panel
let W0 = null, R0 = null; // the world outside, also while the hero is in a ruin or a castle
let keys = {}, ptr = null, mobs = [], T0 = 0, clock = 0, grace = 0, spawnT = 0, saveT = 0, hudT = 0, cam = { x: WORLD.N / 2, y: WORLD.N / 2 }, toasts = [], lastIn = null, raf = 0, demo = 0;
// Shandalar is one mode of the playtester. While it runs, its duels keep their own saved game and record, so solo games stay untouched.
let MODE = 0;
{
  const own = k => (MODE && k === 'game3' ? 'sh.game3' + tail() : MODE && k === 'rec' ? 'sh.rec' : k);
  for (const f of ['get', 'set', 'del']) { const f0 = LS[f]; LS[f] = (k, ...a) => f0(own(k), ...a); }
}
let regionMat = '';
// every story has a saved journey of its own
const tail = (id = campOn ? 'camp' : ST.id) => (id === 'shandalar' ? '' : '.' + id), KEY = id => 'sh.world' + tail(id);
const OILMAX = 5;
let told = null;
function useStory(id) {
  const s = STORIES.find(q => q.id === id) || STORIES[0];
  if (s === told) return;
  told = ST = s; REGION = s.region; WD = s.word;
  FOES = s.foes; LORDS = s.lords; LAST = s.lasts[0]; STARTERS = s.starters; LAWS = s.laws; RELICS = s.relics; RIVAL = s.rival;
  EV = [...EV0.map((e, i) => s.ev[i] || e), ...MORE_EV[s.id], ...HAPS[s.id], ...LORE[s.id].map(q => q[1]), ...(campOn ? ECHO.map(echoEv) : [])];
  EV.push(...yarnList(s.id), ...deepRooms(s.id));
  ANY = [...FOES, ...LORDS, ...s.lasts, ...Object.values(LEGENDS[s.id]).map(q => q.foe), ...[...'WUBRG'].map(c => VAULTS[s.id][c].foe)];
  WORLD.theme(s.theme);
  SND.story(s.id);
  W0 = R0 = W = R = null;
}
// the campaign is picked like a story, and goes on in the world where it was left
function pickStory(id) { if (campOn !== (id === 'camp')) told = null; campOn = id === 'camp'; useStory(campOn ? saved('camp')?.story || ORDER[0] : id); }
const army = t => { const L = FOES.filter(f => f.army && f.tier === t); return L.length ? L : FOES.filter(f => f.tier === t); };
// some creatures only come at night, some only by day
const abroad = f => !(f.night && night() < 0.5) && !(f.day && night() > 0.5);
const heldBy = s => LORDS.find(l => l.c === SV.held[s.id]);
const stained = (x, y) => W0.sites.some(s => SV.held[s.id] && Math.hypot(s.x - x, s.y - y) < 7);
const guilds = () => FOES.filter(f => f.guild), won = () => guilds().filter(f => SV.beat[f.id]).length;

// ---------- chapters ----------
const chap = () => (SV.ch && ST.ch[SV.ch.i]) || null;
// place on the map that the chapter points to
function chSite(c = chap()) {
  const g = c?.goal;
  if (!g) return null;
  if (g.town) { const L = W0.sites.filter(s => s.type === 'town' && s.c === g.town); return L.find(s => s.name === g.name) || L[0]; }
  if (g.ruin) return W0.sites.find(s => s.type === 'ruin' && s.c === g.ruin);
  if (g.won) return W0.sites.find(s => s.type === 'final');
  return null;
}
function chCount(c = chap()) {
  const g = c?.goal;
  return !g ? null : g.lord ? [lords(), g.lord] : g.guild ? [won(), g.guild] : g.beat ? [SV.ch.n, g.n] : null;
}
function chDone() {
  const c = chap(), g = c?.goal, n = chCount(c);
  if (!g || g.won) return false;
  if (n) return n[0] >= n[1];
  if (g.ruin) return !!SV.done[chSite(c).id];
  return !!SV.ch.hit;
}
const chText = c => { const n = chCount(c); return `${c.go}${n ? ` <b>${Math.min(...n)}/${n[1]}</b>` : ''}`; };
// shows the next chapter when the last one is done; then: panel to open afterwards
function chNext(then) {
  if (!SV.ch || !chDone()) return false;
  const c = chap(), w = c.rew, got = [];
  if (w.gold) { SV.gold += w.gold; got.push(`${w.gold} gold`); }
  if (w.xp) { addXp(w.xp); got.push(`${w.xp} experience`); }
  if (w.life) { if (SV.forty) { SV.gold += 100 * w.life; got.push(`${100 * w.life} gold`); } else { SV.life = Math.min(40, SV.life + w.life); got.push(`${w.life} more life at the start of your duels`); } }
  chron(`Chapter ${SV.ch.i + 1} is done: ${c.t}.`);
  SV.ch = { i: SV.ch.i + 1, n: 0 };
  const r = C.rng(C.hash(SV.seed + 'ch' + SV.ch.i)), L = w.pick ? storyCards(r, 3).concat(C.loot(r, { ci: ci(), n: 3, rar: w.pick, not: SV.coll })) : [];
  save();
  SND.fx('level');
  open({ k: 'chapter', got: got.join(', '), pick: [...new Set(L)].slice(0, 3), then });
  return true;
}
// cards that belong to the story and fit the player's colours
const storyCards = (r, n) => r.mix(ST.cards.split(';').filter(x => x && !C.GC.includes(x) && !owned(x) && C.within(x, ci()))).slice(0, n);
const hero = { k: 'man', body: '#2f6fb3', cape: '#b3262e', hair: '#6b4423', arm: 'flame', get fig() { return gearFig(); } };
// what the light of a shrine lends you, by its colour
const LIGHTS = {
  W: ['White Light', 'A 1/1 Soldier begins at your side.', { tok: TK.soldier }], U: ['Blue Light', 'Your first opening hand has three or four lands.', { hand: 1 }], B: ['Black Light', 'The enemy begins with a card less in hand.', { fright: 1 }],
  R: ['Red Light', 'Victories pay half as much gold on top.', { gold: 0.5 }], G: ['Green Light', 'You begin with a basic land from your library on the battlefield.', { land: 1 }]
};
const D = {}; // actions: data-a="sh" data-x="name"
// journeys on the smaller world of earlier versions can't go on: every place has moved
const saved = id => { const s = LS.get(KEY(id), null); return s?.size === WORLD.N ? s : null; };
const save = () => SV && LS.set(KEY(), SV);
const has = id => SV.items.includes(id);
const insteadOf = p => 20 * foeOf(p.d.foes[0]).tier * (1 + bon('instead'));
const sellAt = () => 0.4 + bon('sell');
const siteOf = id => W0.sites.find(s => s.id === id);
const btn = (x, t, more = '', cls = '') => `<button class="shb ${cls}" data-a="sh" data-x="${x}" ${more}>${t}</button>`;
const coin = n => `<span class="gd1">${n}</span>`;
const biomeAt = (x, y, w = W) => WORLD.B[w.bio[Math.floor(y) * WORLD.N + Math.floor(x)]] || 'X';
const ci = () => find(SV.deck.cmd)?.ci || '';
const owned = n => SV.coll.includes(n);
const gain = n => { if (!owned(n)) SV.coll.push(n); };
const maxLife = () => (SV.forty ? 40 : Math.min(40, SV.life)) + bon('life');
const lords = () => Object.keys(SV.lords).length;
function toast(t, k = '') {
  toasts.push({ t, k, at: performance.now() });
  if (toasts.length > 4) toasts.shift();
  hud(1);
}

// ---------- cards on screen ----------
const picOf = n => idUrl(SFI, n);
const pic = n => `<img class="shi" src="${esc(picOf(n) || '')}" alt="" loading="lazy" draggable="false">`;
function tile(n, x, o = {}) {
  const c = find(n), q = C.rarity(n);
  return `<div class="shc rq${q}${o.off ? ' shoff' : ''}${o.on ? ' on' : ''}"><button class="shcard" data-a="sh" data-x="${x || 'noop'}" data-n="${esc(n)}" ${o.at || ''} aria-label="${esc(n)}"><span class="tx k${kcol(c)}"><b>${esc(c.n)}</b><i>${pips(c.cost)}</i><small>${esc(c.t)}</small>${c.cr ? `<em>${c.p}/${c.q}</em>` : ''}</span>${pic(n)}${SV?.ink ? inkMark(n) : ''}</button>${o.foot != null ? `<div class="shft">${o.foot}</div>` : ''}</div>`;
}
const chip = q => (q < 0 ? '' : `<span class="rar rq${q}">${C.RNAME[q]}</span>`);

// ---------- new game and loading ----------
function openWorld(seed) {
  here = null;
  W0 = W = WORLD.generate(seed);
  homeGrow();
  for (const s of W0.sites) if (s.type === 'vault') s.name = vaultOf(s.c).n;
  R0 = R = WORLD.renderer(W);
  mobs = [];
}
// how many cards of a deck the engine can't play completely by itself
const byHand = L => L.filter(n => n && find(n)?.un);
const handNote = (L, cmd) => { const U = byHand(L); return U.length ? `<small class="zun">${U.length === 1 && U[0] === cmd ? 'Not fully automatic: 1 of 100 cards, the commander' : `Not fully automatic: ${U.length} of 100 cards`}</small>` : ''; };
// always the same cards for the same commander; whatever else lies in the collection differs from game to game
function startDeck(cmd, tribe, only) {
  const k = ST.id + ':' + cmd, L = STARTS[k]?.split(';'), c = only ?? find(cmd).ci;
  if (!L?.every(n => find(n) && !find(n).un)) return C.build({ cmd, tribe, tier: 1, seed: C.hash(k), ci: only, pure: !!ST.theme, skip: ST.skip });
  return { cmd, cards: L.map(n => [n, 1]).concat(C.basics(L.filter(n => !find(n).land), c, 99 - L.length)) };
}
function newWorld(o) {
  const [cmd, tribe, , only] = STARTERS[o.st], seed = o.seed || (Math.random() * 1e9) | 0;
  openWorld(seed);
  const deck = startDeck(cmd, tribe, only), c0 = (only || find(cmd).ci)[0] || 'X';
  const home = W0.sites.filter(s => s.type === 'town' && s.c === c0)[0];
  const r = C.rng(seed + 9), extra = C.loot(r, { ci: only || find(cmd).ci, n: 14, rar: [6, 3, 0.4, 0], not: deck.cards.map(x => x[0]) });
  SV = {
    v: 1, size: WORLD.N, story: ST.id, seed, name: o.name || 'Wanderer', start: o.st, deck, coll: [cmd, ...deck.cards.map(x => x[0]).filter(n => !C.isBasic(n)), ...extra],
    gold: 180, food: 40, life: 25, forty: !!o.forty, ante: !!o.ante, lvl: o.lvl, items: [], pos: [home.x + 0.5, home.y + 1.6], home: home.id,
    day: 1, t: 0.3, fog: {}, visited: {}, held: {}, lords: {}, done: {}, chests: [], quests: [], qdone: 0, bought: {}, wins: 0, losses: 0, beat: {}, duel: null, pend: null, won: 0
  };
  upgrade(SV);
  homeGrow();
  evFresh(EVMAX);
  cam = { x: SV.pos[0], y: SV.pos[1] };
  lastIn = home.id;
  reveal();
  oathStart(o);
  save();
  P = { k: 'intro' };
}
function load() {
  const s = saved();
  if (!s || s.v !== 1) return false;
  // The new journey screen previews Zendikar even for a later campaign chapter.
  if (campOn) useStory(s.story || ORDER[s.camp.i]);
  SV = upgrade(s);
  openWorld(SV.seed);
  evSync();
  if (SV.dun) openDun();
  cam = { x: SV.pos[0], y: SV.pos[1] };
  lastIn = W.sites.find(q => Math.hypot(q.x + 0.5 - cam.x, q.y + 0.5 - cam.y) < 2)?.id || null;
  return true;
}

// ---------- traveling ----------
const FOGW = WORLD.N / 4, fogKey = (x, y) => Math.floor(x / 4) + Math.floor(y / 4) * FOGW;
function reveal() {
  const [x, y] = SV.pos, F = (SV.dun || SV).fog;
  // on the wide map one sees further, and from a town the whole country around it
  const r = SV.dun ? 2 : W0.sites.some(s => s.type === 'town' && Math.hypot(s.x - x, s.y - y) < 3) ? 11 : 5, q = SV.dun ? (W.dark ? 1 : 3) : r * r + 1;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b < q) { const X = x + a * 4, Y = y + b * 4; if (X >= 0 && Y >= 0 && X < WORLD.N && Y < WORLD.N) F[fogKey(X, Y)] = 1; }
}
const free = (x, y) => !WORLD.blocked(W, x - 0.26, y - 0.12) && !WORLD.blocked(W, x + 0.26, y - 0.12) && !WORLD.blocked(W, x - 0.26, y + 0.1) && !WORLD.blocked(W, x + 0.26, y + 0.1);
function slide(o, dx, dy) {
  let m = 0;
  if (free(o.x + dx, o.y)) { o.x += dx; m = 1; }
  if (free(o.x, o.y + dy)) { o.y += dy; m = 1; }
  return m;
}
const me = { x: 0, y: 0, face: 'd', flip: 0, walk: 0 };
const night = () => { if (SV?.haps?.length && hapSky()?.dark) return 1; const h = SV.t, N = ST.night; if (N) return h < N[0] - 0.05 ? 1 : h < N[0] ? (N[0] - h) * 20 : h > N[1] + 0.05 ? 1 : h > N[1] ? (h - N[1]) * 20 : 0; return h < 0.18 ? 1 : h < 0.28 ? (0.28 - h) * 10 : h > 0.92 ? 1 : h > 0.8 ? (h - 0.8) / 0.12 : 0; };
function roster() {
  // where rats march, there are rats; under a red moon there are wolves
  const z_ = hapZone(), H_ = z_ ? hapKind(z_) : hapSky();
  if (H_?.who && Math.random() < (z_ ? 0.8 : 0.5)) { const L = H_.who.map(foeOf).filter(f => f.tier < 3 || SV.wins > 5); if (L.length) return L[Math.floor(Math.random() * L.length)]; }
  const [x, y] = SV.pos, b = biomeAt(x, y), d_ = Math.hypot(x - WORLD.N / 2, y - WORLD.N / 2) / (WORLD.N / 2), e = W0.inward ? 1.05 - d_ : d_, n = night() > 0.6, step_ = lords() * 0.12 + Math.min(0.25, SV.wins * 0.012);
  let w = e < 0.4 ? [0.85, 0.15, 0] : e < 0.62 ? [0.45, 0.47, 0.08] : [0.2, 0.5, 0.3];
  if (SV.wins < 3) w = [1, 0, 0];
  const z = Math.random() + (SV.wins < 3 ? 0 : step_ + (n ? 0.12 : 0)), tier = z < w[0] ? 1 : z < w[0] + w[1] ? 2 : 3;
  if (ST.theme && stained(x, y) && Math.random() < 0.75) { const A = army(tier).filter(f => f.home.includes(b)); if (A.length) return A[Math.floor(Math.random() * A.length)]; }
  const pool = FOES.filter(f => f.tier === tier && abroad(f) && (f.home.includes(b) || (b === 'X' && tier === 1)));
  return pool[Math.floor(Math.random() * pool.length)] || FOES.find(f => f.home[0] === b) || FOES[0];
}
function spawn() {
  if (mobs.length >= 6) return;
  const a = Math.random() * 6.283, d = 13 + Math.random() * 9, x = me.x + Math.cos(a) * d * 1.3, y = me.y + Math.sin(a) * d;
  if (x < 2 || y < 2 || x > WORLD.N - 3 || y > WORLD.N - 3 || !free(x, y)) return;
  const i = Math.floor(y) * WORLD.N + Math.floor(x);
  if (!W.reach[i] || W.ter[i] === WORLD.ROAD || W0.sites.some(s => Math.hypot(s.x - x, s.y - y) < 4.5)) return;
  const f = roster();
  mobs.push({ x, y, f, look: f.look, ch: champRoll(f), dir: Math.random() * 6.283, turn: 0, sp: 1.1 + Math.random() * 0.5, fast: 3.1 + f.tier * 0.35, seen: 0, seed: (Math.random() * 1e9) | 0 });
}
function tick(dt) {
  me.x = SV.pos[0];
  me.y = SV.pos[1];
  let dx = 0, dy = 0;
  if (keys.a || keys.arrowleft) dx--;
  if (keys.d || keys.arrowright) dx++;
  if (keys.w || keys.arrowup) dy--;
  if (keys.s || keys.arrowdown) dy++;
  if (!dx && !dy && ptr) {
    dx = ptr.x - (view.ox + me.x * view.px);
    dy = ptr.y - (view.oy + me.y * view.px);
    if (Math.hypot(dx, dy) < view.px * 0.4) dx = dy = 0;
  }
  const L = Math.hypot(dx, dy);
  grace = Math.max(0, grace - dt);
  if (L) {
    dx /= L;
    dy /= L;
    const ter = W.ter[Math.floor(me.y) * WORLD.N + Math.floor(me.x)], v = (ter >= 4 || bon('road') ? 6.4 : 4.7) * (1 + bon('speed') + (night() > 0.5 && !SV.dun ? bon('nightrun') : 0)) * (SV.food > 0 ? 1 : 0.6) * dt;
    const moved = slide(me, dx * v, dy * v);
    me.face = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'r' : dy < 0 ? 'u' : 'd';
    me.flip = me.face === 'r' && dx < 0;
    if (moved) {
      const w0 = me.walk;
      me.walk += dt * (ter >= 4 ? 8 : 6.5);
      if (Math.floor(w0) !== Math.floor(me.walk) && Math.floor(me.walk) % 2) SND.fx('step', SV.dun ? 'stone' : ter >= 4 ? 'road' : 'grass');
      const f0 = fogKey(...SV.pos);
      SV.pos = [me.x, me.y];
      if (fogKey(...SV.pos) !== f0) reveal();
      if (!SV.dun) {
        const n0 = night();
        SV.t += dt / DAY;
        SV.foodT = (SV.foodT || 0) + (dt / (bon('diet') ? 28 : 14)) * (bon('glut') ? 2 : 1) * (ST.id === 'zendikar' && !bon('blight') && stained(me.x, me.y) ? 2 : 1);
        if (n0 < 0.6 && night() >= 0.6) { SND.fx('night'); toast(ST.night ? 'Night falls. Stay close to the light, or make a fire.' : 'Night falls. Stronger creatures come out. You can make a fire.'); }
      }
      if (SV.foodT >= 1) {
        SV.foodT = 0;
        if (SV.food > 0 && --SV.food === 0) toast('Your food is gone. You walk slower until you buy more.', 'bad');
        else if (SV.food === 10) toast('Food is running low.', 'bad');
      }
      if (SV.t >= 1) {
        SV.t = 0;
        SV.day++;
        newDay();
      }
    }
  } else me.walk = 0;
  // creatures of the land
  spawnT -= dt;
  if (spawnT < 0) {
    spawnT = 1;
    if (!SV.dun) spawn(), rivalCheck(), walkerCheck(), fateCheck();
    if (!SV.dun) mobs = mobs.filter(m => Math.hypot(m.x - me.x, m.y - me.y) < 32);
  }
  const sneaky = 1 - Math.min(0.6, bon('sneak')), masked = bon('mask');
  for (const m of mobs) {
    const d = Math.hypot(m.x - me.x, m.y - me.y), safe = !SV.dun && W0.sites.some(s => s.type === 'town' && Math.hypot(s.x + 0.5 - me.x, s.y + 0.5 - me.y) < 2.6);
    let vx, vy, sp;
    if (m.gi != null) {
      if (m.gi === 'st') { if (grace > 0) continue; if (d < 0.9) return SND.fx('alert'), open({ k: 'guard', gi: 'st' }); hunter(m, dt); continue; }
      // guards wait in their room, chase what they see and go back afterwards
      const on = !grace && d < (runHas('soft') ? (m.hunt ? 3.4 : 2) : m.hunt ? 6 : 4.2) && sight(m, me);
      if (on && d < 0.95) return SND.fx('alert'), open({ k: 'guard', gi: m.gi });
      if (on && !m.hunt && m.gi !== 'boss') SND.fx('alert');
      m.hunt = on;
      if (m.gi === 'boss') continue;
      const tx = on ? me.x : m.hx, ty = on ? me.y : m.hy, l = Math.hypot(tx - m.x, ty - m.y);
      m.moving = l > 0.15;
      if (!m.moving) continue;
      m.flip = tx < m.x;
      slide(m, ((tx - m.x) / l) * (on ? m.fast : m.sp) * dt, ((ty - m.y) / l) * (on ? m.fast : m.sp) * dt);
      if (!on && !grace && Math.random() < dt * 0.1) m.x = m.hx, m.y = m.hy;
      continue;
    }
    if (d < (m.hunt ? m.far || 8 : m.far || (m.f.army && masked ? 1.1 : 5.2 * sneaky)) && !grace && !safe) {
      if (!m.hunt) SND.fx('alert');
      m.hunt = 1;
      vx = (me.x - m.x) / d;
      vy = (me.y - m.y) / d;
      sp = m.fast;
      if (d < 0.75) {
        mobs = mobs.filter(x => x !== m);
        return open(m.f.walker ? { k: 'walker', i: m.f.walker } : { k: 'meet', id: m.f.id, seed: m.seed, ch: m.ch });
      }
    } else {
      m.hunt = 0;
      m.turn -= dt;
      if (m.turn < 0) {
        m.turn = 1 + Math.random() * 3;
        m.dir = Math.random() < 0.35 ? null : Math.random() * 6.283;
      }
      if (m.dir == null) continue;
      vx = Math.cos(m.dir);
      vy = Math.sin(m.dir);
      sp = m.sp;
    }
    m.flip = vx < 0;
    m.moving = 1;
    if (!slide(m, vx * sp * dt, vy * sp * dt)) m.turn = 0;
  }
  // places
  if (!SV.dun) { hapTick(dt); if (P || U.view !== 'sh') return; }
  let near = null;
  for (const s of W.sites) if (Math.abs(s.x + 0.5 - me.x) < 0.95 && Math.abs(s.y + 0.6 - me.y) < 0.8) near = s;
  if (near && near.id !== lastIn) {
    lastIn = near.id;
    enter(near);
  } else if (!near && lastIn) {
    const s = W.sites.find(s => s.id === lastIn);
    if (!s || Math.hypot(s.x + 0.5 - me.x, s.y + 0.6 - me.y) > 1.5) lastIn = null;
  }
  if (P) return;
  if (SV.dun?.offer) return open({ k: 'runb' });
  if (!SV.dun) { loreStep(clock); if (loreDone() || echoStep()) return; }
  for (const c of W.chests) if (!(SV.dun || SV).chests.includes(c.id) && Math.hypot(c.x + 0.5 - me.x, c.y + 0.7 - me.y) < 0.8) return SV.dun ? dunChest(c) : chestOpen(c);
  for (const e of W.events) {
    const d = Math.hypot(e.x + 0.5 - me.x, e.y + 0.7 - me.y);
    if (evSkip === e.id && d > 2) evSkip = null;
    if (d < 1 && !SV.ev[e.id] && evSkip !== e.id) { evSkip = e.id; return evOpen(e); }
  }
  saveT += dt;
  if (saveT > 8) {
    saveT = 0;
    save();
  }
}
let evSkip = null;
function newDay() {
  const free_ = W0.sites.filter(s => s.type === 'town' && !SV.held[s.id] && s.id !== SV.home), L = LORDS.filter(l => !SV.lords[l.c]);
  if (SV.day % ST.siege === 0 && SV.day > 3 && L.length && free_.length) {
    const r = C.rng(SV.seed + SV.day * 31), l = r.pick(L), castle = W0.sites.find(s => s.type === 'castle' && s.c === l.c);
    const s = free_.sort((a, b) => Math.hypot(a.x - castle.x, a.y - castle.y) - Math.hypot(b.x - castle.x, b.y - castle.y))[r.int(Math.min(4, free_.length))];
    SV.held[s.id] = l.c;
    toast(ST.siegeSay ? `Day ${SV.day}. ${ST.siegeSay(s.name, l.n)}` : `Day ${SV.day}. ${s.name} has fallen to ${l.n}. Drive the garrison out!`, 'bad');
  } else toast(`Day ${SV.day} begins.`);
  morning();
  debtDay();
  evFresh(1);
  save();
}
function chestOpen(c) {
  SV.chests.push(c.id);
  SND.fx('chest');
  const r = C.rng(SV.seed + c.id * 101), z = r();
  if (z < 0.45) {
    const g = (15 + r.int(26)) * (1 + bon('chest'));
    SV.gold += g;
    toast(`A chest! ${g} gold.`, 'good');
  } else if (z < 0.6) {
    SV.food += 20;
    toast('A chest! 20 food.', 'good');
  } else {
    const [n] = C.loot(r, { ci: ci(), n: 1, rar: C.CHEST.map, not: SV.coll });
    if (n) {
      gain(n);
      open({ k: 'found', cards: [n], t: 'Buried treasure', x: 'Under the lid lies a single card, wrapped in oilcloth.' });
    }
  }
  save();
}

// ---------- places ----------
function enter(s) {
  ptr = null;
  keys = {};
  if (SV.dun) return open({ k: s.type });
  SND.fx(s.type === 'shrine' ? 'magic' : 'door');
  if (s.type === 'town') {
    SV.visited[s.id] = 1; trailAdd(s);
    if (SV.held[s.id]) return open({ k: 'held', s: s.id });
    SV.last = s.id;
    for (const q of [...SV.quests]) if (q.type === 'courier' && q.to === s.id) finishQuest(q);
    const T = { k: 'town', s: s.id, tab: 'market' };
    if (chap()?.goal.town && chSite().id === s.id) { SV.ch.hit = 1; if (chNext(T)) return; }
    if (swornGift(s)) return;
    return open(T);
  }
  if (s.type === 'final') return open({ k: 'final' });
  open({ k: s.type, s: s.id });
}
const stockKey = s => s.id + ':' + Math.floor(SV.day / 3);
function stockOf(s) {
  const r = C.rng(C.hash(SV.seed + stockKey(s))), a = C.loot(r, { ci: ci(), n: 6, rar: [4, 4, 1.4, 0.25] }), hc = s.c === 'X' ? 'WUBRG' : s.c;
  const b = C.loot(r, { ci: hc, n: 3, rar: [3, 4, 2, 0.4], not: a }), l = legendsNow(r, s.c === 'X' ? ci() || 'WUBRG' : [...new Set(ci() + s.c)].join(''));
  const it = itemIds().filter(i => !SV.items.includes(i)), item = it.length && r() < 0.75 ? r.pick(it) : null;
  if (ST.cards) a.splice(0, 2, ...r.mix(ST.cards.split(';').filter(x => !C.GC.includes(x) && C.within(x, ci()) && !b.includes(x) && !a.includes(x))).slice(0, 2));
  const plus = bon('stock') + (isHome(s) ? 2 * homeLv('trade') : 0), more = plus ? C.loot(C.rng(C.hash(SV.seed + 'm' + stockKey(s))), { ci: ci(), n: plus, rar: [3, 4, 2, 0.4], not: [...a, ...b, ...l] }) : [];
  return { cards: [...new Set([...a, ...more, ...b, ...l])], item };
}
function questsOf(s) {
  const r = C.rng(C.hash(SV.seed + 'q' + stockKey(s))), Q = [];
  const lv = 1 + (SV.wins > 5) + (SV.wins > 14), near = FOES.filter(f => f.home.includes(s.c) && f.tier <= lv), f = r.pick(near.length ? near : FOES.filter(f => f.tier === 1)), need = 1 + r.int(3 - Math.min(2, f.tier - 1));
  Q.push({ id: 'b' + stockKey(s), type: 'bounty', foe: f.id, need, have: 0, gold: 50 * f.tier * need + r.int(5) * 10, from: s.id });
  const T = W0.sites.filter(q => q.type === 'town' && q.id !== s.id && !SV.held[q.id]).map(q => [q, Math.hypot(q.x - s.x, q.y - s.y)]).filter(q => q[1] < 110), to = r.pick(T);
  if (to) Q.push({ id: 'c' + stockKey(s), type: 'courier', to: to[0].id, gold: 40 + Math.round(to[1] * 1.6), from: s.id });
  const heldT = Object.keys(SV.held)[0];
  if (heldT) Q.push({ id: 'l' + heldT + SV.held[heldT], type: 'free', to: heldT, gold: 200, from: s.id });
  Q.push(...friendQuest(s, C.rng(C.hash(SV.seed + 'f' + stockKey(s)))));
  for (const q of Q) if (!q.friend && r() < 0.45) q.card = C.loot(r, { ci: ci(), n: 1, rar: [2, 4, 0.8, 0], not: SV.coll })[0];
  return Q.filter(q => !(SV.qold || []).includes(q.id));
}
const qText = q => q.type === 'bounty' ? `Defeat ${q.need} × ${foeOf(q.foe).n}` : q.type === 'courier' ? `Carry a sealed letter to ${siteOf(q.to).name}` : `Free ${siteOf(q.to).name} from its garrison`;
const qRew = q => `${coin(q.gold)} gold${q.card ? ` and <span class="cn" data-n="${esc(q.card)}">${esc(q.card)}</span>` : ''}`;
function finishQuest(q) {
  SV.quests = SV.quests.filter(x => x !== q);
  (SV.qold ??= []).push(q.id);
  SV.qdone++;
  const g = Math.round(q.gold * (1 + bon('quest')));
  SV.gold += g;
  addXp(12 + bon('qxp'));
  repAdd(siteOf(q.from).c, 2);
  if (q.card) gain(q.card);
  toast(`Quest done: ${qText(q)}. ${g} gold${q.card ? ' and ' + q.card : ''}.`, 'good');
  if (SV.qdone % 3 === 0) shard();
  save();
}

// ---------- duels ----------
const lastLife = f => f.life - (f === LAST ? 3 * won() - (guilds().length ? 4 * Object.keys(SV.held).length : 0) : 0);
// the story gets harder with every fallen lord: the others know now who is coming
const grown = f => (f.tier === 5 ? 20 : f.tier === 4 ? [-10, -6, -4, 4, 10, 10][lords()] : 2 * lords());
const lifeFor = (f, s) => (f.tier === 5 && f.life ? Math.max(SV.forty ? 40 : 20, lastLife(f)) : SV.forty ? Math.max(40, LIFE[f.tier]) : f.life || LIFE[f.tier]) + (ST.nightLife && !SV.dun && f.tier < 4 && night() > 0.5 ? ST.nightLife : 0) + (f.tier === 4 ? 2 * Object.values(SV.held).filter(c => c === f.c).length : 0) - (f.tier === 5 ? 3 * sworn().length - fateFoe() : 0) + campLife(f) + grown(f) + (s || 0);
// The active slot may still hold an older snapshot after a reload.
function leadsDeck(n) {
  return SV.deck.cmd === n || SV.slots.some((k, i) => i !== SV.slot && k?.cmd === n);
}
function stakeCards(d, f) {
  const mine = SV.deck.cards.map(([n]) => n).filter(n => !C.isBasic(n) && !leadsDeck(n));
  const theirs = deckOf(f, d.seed).cards.map(([n]) => n).filter(n => !C.isBasic(n) && !owned(n));
  if (!mine.length || !theirs.length) return;
  const r = C.rng(d.seed + 3);
  d.ante = [r.pick(mine), r.pick(theirs)];
}
function duel(o) {
  const bad = C.check(SV.deck);
  if (bad.length) return open({ k: 'nodeck', bad });
  const d = (SV.duel = { seed: (Math.random() * 1e9) | 0, ...o });
  if (SV.ante && d.kind === 'roam') stakeCards(d, foeOf(d.foes[0]));
  // some helpers want to be paid or fed, but only for duels in which they really help
  const w = about(foeOf(d.foes[0]), d), cost = k => boonParts().reduce((a, [q]) => a + (q[k] && (!q.if || w[q.if]) ? q[k] : 0), 0), fee = cost('fee'), meal = cost('food');
  SV.gold -= fee;
  SV.food -= meal;
  if (fee || meal) d.paid = { fee, food: meal };
  d.first = SV.fought ?? 0; // the day of the last duel
  takeAlly(d);
  save();
  startDuel();
}
const deckOf = (f, seed) => f.own ? SV.deck : C.build({ cmd: f.cmd, tribe: f.tribe, tier: campTier(f), seed, ci: f.ci, add: f.learn ? learnCards(f.cmd) : f.vault ? SV.duel?.offer : f.walker && WALK[f.walker].pw ? [WALK[f.walker].pw] : [] }); // a guardian plays with the treasure it guards
function startDuel() {
  const d = SV.duel, F = d.foes.map(foeOf);
  const list = [{ name: 'You', ai: false, deck: C.toEngine(d.mydeck || SV.deck) }, ...F.map((f, i) => ({ name: f.n, ai: true, deck: C.toEngine(deckOf(f, d.seed + i)) }))];
  newGame(list, { lvl: SV.lvl, stop: S.stop, start: bon('first') ? 'me' : 'rnd', mull: bon('mull', about(F[0], d)) ? 'free' : 'cmd' });
  G.turns ??= 0; // relics lie on the table before the first turn, and the engine compares with the number of the turn
  G.players[0].life = d.kind === 'arena' ? 40 : d.gi != null ? SV.dun?.hp ?? maxLife() + (SV.dun?.mod || 0) : maxLife();
  F.forEach((f, i) => (G.players[i + 1].life = foeLife(f, d) + (d.life || 0)));
  const tok = (p, t) => p.bf.push({ id: G.nid++, t: tokIx(t), o: p.i, c: p.i });
  boonDuel(d, F, tok);
  champTable(d, tok);
  oathTable(d, F, tok);
  F.forEach((f, i) => { if (f.tier >= 4) for (let k = 3; k < f.tier; k++) tok(G.players[i + 1], TK.treasure); });
  for (const n of [d.law, d.relic]) if (n && find(n)) G.players[1].bf.push(mk(n, 1));
  if (ST.oil && SV.oil && d.kind !== 'arena') (G.players[0].pm ??= {}).poison = SV.oil - (d.halo = Math.min(SV.oil, bon('filter')));
  if (d.ally) placeAlly(d);
  fateDuel(d);
  toDuel();
  awaken(d, F);
}
function toDuel() {
  curtain();
  for (const p of G.players) for (const z of ['lib', 'hand', 'cmd', 'bf']) for (const i of p[z]) if (i.k && !IMG[i.k]) { const u = picOf(i.k); if (u) IMG[i.k] = { u }; }
  // the table takes the colours of the region, until the player picks a playmat of their own
  regionMat = SV.ownmat ? '' : SV.dun ? 'slate' : ST.mat?.[biomeAt(...SV.pos)] || { W: 'suncourt', U: 'teal', B: 'night', R: 'ember', G: 'grove', X: 'slate' }[biomeAt(...SV.pos)];
  P = null;
  SND.scene(null);
  undo = [];
  U = U0();
  S.tip1 = 1;
  scrollTo(0, 0);
  loadImg();
  go();
}
// a dark circle that opens over the new scene
function curtain() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const e = document.createElement('div');
  e.className = 'zcurt';
  document.body.append(e);
  setTimeout(() => e.remove(), 700);
}
function resumeDuel() {
  const g = LS.get('game3');
  if (!g?.G?.players) return startDuel();
  G = g.G;
  HU = 0;
  toDuel();
}
function duelEnd() {
  const d = SV.duel, end = d.lost || { how: howWon(), o: G.over, left: G.players[0].life, rounds: G.round, oil: G.players[0].pm?.poison || 0, ink: inkSnap() }, { how, o, left, rounds, oil } = end;
  // time can be turned back before anything is lost
  if (!d.lost && !o.win && !o.draw && d.kind !== 'arena' && !d.free && bon('rewind') && SV.day - (SV.rew ?? -9) >= 3) {
    d.lost = JSON.parse(JSON.stringify(end));
    clearTimeout(timer);
    LS.del('game3');
    G = null;
    save();
    return back({ k: 'rewind' });
  }
  const dark = ST.nightLife && !SV.dun && d.kind !== 'arena' && night() > 0.5, snap_ = G && !d.lost ? heroSnap(rounds, left) : null;
  clearTimeout(timer);
  LS.del('game3');
  SV.duel = null;
  G = null;
  const res = { k: 'result', win: !!o.win && !o.draw, draw: !!o.draw, d, rounds, gold: 0 };
  const F = d.foes.map(foeOf), f = F[0], r = C.rng(d.seed + 17), w = about(f, d);
  if (ST.oil && d.kind !== 'arena' && !d.free) {
    const n0 = SV.oil || 0;
    const all = oil + (d.halo || 0); // what the Halo Flask held back is still there
    SV.oil = Math.max(0, Math.min(OILMAX, res.win || res.draw ? all : Math.min(all, n0) + 1) - (res.win ? bon('clean') : 0));
    if (SV.oil !== n0) res.oil = SV.oil;
  }
  if (ST.oil && d.kind !== 'arena' && bon('taint')) { SV.oil = Math.min(OILMAX, SV.oil + bon('taint')); res.oil = SV.oil; }
  if (res.win) {
    SV.wins++;
    if (!d.free) SV.food += bon('meal');
    const xp = Math.round((d.xp ?? (d.kind === 'arena' ? 45 : f.tier >= 4 && !/rival/.test(f.id) ? 70 : 10 + 8 * f.tier)) * (1 + bon('xp', w)));
    SV.row = (SV.row || 0) + 1;
    addXp(xp);
    res.xp = xp;
    for (const x of F) SV.beat[x.id] = (SV.beat[x.id] || 0) + 1;
    const G_ = chap()?.goal, was = guilds().length && F.find(x => x.guild && SV.beat[x.id] === 1);
    if (G_?.beat && F.some(x => x[G_.beat])) SV.ch.n++;
    if (was) res.note = `The ${was.guild} takes your side. Nicol Bolas loses 3 life. ${won()} of 10 guilds stand with you.`;
    let g = { 1: 35, 2: 70, 3: 130, 4: 500, 5: 1000 }[f.tier] + r.int(20);
    if (d.kind === 'arena') g = 400;
    if (d.free) g = 0;
    if (dark) g = Math.round(g * 1.5);
    g += (d.bonus || 0) + (d.free ? 0 : bon('bonus') + bon('trophy') * f.tier + bon('proud') * Math.max(0, Math.min(40, left)));
    g = Math.round(g * (1 + bon('gold', w) + (rounds <= 6 && !d.free ? bon('quick') : 0)));
    res.gold = g;
    SV.gold += g;
    if (d.ante) gain(d.ante[1]);
    for (const q of [...SV.quests]) if (q.type === 'bounty' && F.some(x => x.id === q.foe) && ++q.have >= q.need) finishQuest(q);
    const rar = d.kind === 'arena' || d.kind === 'ruin' || d.rare || /rival/.test(f.id) ? [0, 2, 5, d.rare && f.tier < 3 ? 0 : 2] : [[3, 5.5, 1.5, 0], [1, 4.5, 3.5, 0], [0, 3, 5, 1], [0, 0, 4, 4], [0, 0, 1, 5]][f.tier - 1];
    // mythics only come from strong enemies
    // two finds for your colours and one card out of the enemy's deck
    if (!d.free || d.rare) {
      const lk = bon('luck'), n = 2 + bon('pick', w), pick = C.loot(r, { ci: ci(), n, rar: lk ? [rar[0] * (1 - lk), rar[1] + rar[0] * lk * 0.8, rar[2] + rar[0] * lk * 0.2, rar[3]] : rar, not: SV.coll });
      const theirs = r.mix(deckOf(f, d.seed).cards.map(x => x[0]).filter(n => !C.isBasic(n) && !owned(n) && !pick.includes(n) && !find(n).land && !C.GC.includes(n) && !C.banned.has(n) && (f.tier > 2 || C.rarity(n) < 3))).sort((a, b) => (C.within(b, ci()) - C.within(a, ci())) * 3 + (r() - 0.5));
      pick.push(...theirs.slice(0, 1 + bon('theirs')));
      if (bon('both') && SV.wins % bon('both') === 0) res.two = 1;
      if (bon('redraw')) res.redraw = rar, res.again = bon('redraw');
      if (bon('dare') && d.kind === 'roam') res.dare = 1;
      if (f.tier === 3 && !owned(f.cmd) && !pick.includes(f.cmd) && !C.GC.includes(f.cmd) && !C.banned.has(f.cmd)) pick.push(f.cmd);
      res.pick = pick;
    }
    if (d.gi != null) res.note = afterGuard(d, left);
    vaultWon(res, d, f);
    if (/rival/.test(f.id)) {
      SV.riv = { n: SV.riv.n + 1, at: Math.max(RIVAL.at[SV.riv.n + 1] || 0, SV.wins + 3) };
      res.note = SV.riv.n > 3 ? RIVAL.done : RIVAL.lose;
      if (SV.riv.n > 3) { const L = vaultOffer('rival'); if (L.length) res.pick = L, res.note += ' Before you part, you may choose one treasure from the other deck.'; }
    }
    if (d.kind === 'siege') {
      delete SV.held[d.site];
      for (const q of [...SV.quests]) if (q.type === 'free' && q.to === d.site) finishQuest(q);
      res.note = `${siteOf(d.site).name} is free again.`;
      SV.last = d.site;
    }
    if (d.kind === 'ruin') {
      SV.vnew = siteOf(d.site).c;
      SV.done[d.site] = 1;
      const it = gearFind(r);
      res.note = 'The treasure room is yours.';
      if (f.leg) legWon(res, d, r);
      else if (it) {
        getItem(it);
        res.note = `At the bottom of the ruin you find a piece of equipment. ${ITEMS[it].n}: ${ITEMS[it].x}`;
      }
    }
    if (d.kind === 'castle') {
      SV.lords[f.c] = SV.day;
      gain(f.cmd);
      SV.life = Math.min(40, SV.life + 3);
      for (const k in SV.held) if (SV.held[k] === f.c) delete SV.held[k];
      if (isFree('r')) SV.relic = f.c;
      (SV.due ??= []).push('pact'); leadDue();
      res.note = `${f.win || `${f.n} has fallen.`} The occupied towns of this enemy are free, ${f.cmd} joins your collection${SV.forty ? '' : ', and you begin duels with 3 more life'}. The relic ${RELICS[f.c]} is yours${SV.relic === f.c ? '' : ' and waits in your bag'}. ${lords() < 5 ? `${5 - lords()} ${lords() === 4 ? WD.seal : WD.seals} ${ST.theme ? 'to go' : 'left ' + WD.of}.` : ST.last}`;
    }
    if (d.kind === 'final') {
      SV.fin = ST.lasts.findIndex(l => l.id === f.id) + 1;
      if (SV.fin >= ST.lasts.length) SV.won = SV.day, res.fin = 1, trialWon();
      else res.mid = 1;
    }
  } else if (!res.draw) {
    SV.losses++;
    res.gold = -Math.round(SV.gold * (d.kind === 'arena' || d.free || bon('grit') ? 0 : 0.25));
    SV.gold += res.gold;
    if (d.ante) {
      res.hole = SV.deck.cards.some(([n]) => n === d.ante[0]);
      dropCard(d.ante[0]);
    }
    if (/rival/.test(f.id)) SV.riv.at = SV.wins + 2;
    if (d.kind !== 'arena' && !d.free) {
      const s = siteOf(SV.last && !SV.held[SV.last] ? SV.last : SV.home);
      if (SV.dun) leaveDun(SV.pos);
      SV.pos = [s.x + 0.5, s.y + 1.7];
      lastIn = s.id;
      SV.food = Math.max(SV.food, 10);
      res.note = `You wake up in ${s.name}. Someone carried you here.`;
      cam = { x: SV.pos[0], y: SV.pos[1] };
    }
  }
  if (d.kind !== 'arena') { blessUsed(w); SV.fought = SV.day; if (!res.draw) SV.beaten = res.win ? 0 : 1; if (!res.win && !res.draw) SV.row = 0; }
  if (res.vault || /rival/.test(f.id)) res.two = res.redraw = 0; // one treasure is one treasure
  heroEnd(res, d, f, snap_, w);
  inkEnd(res, end.ink, d, f);
  gearDrop(res, d, f);
  backEnd(res, d, f, rounds, end.ink);
  if (d.picks && res.win) { SV.kept = d.picks.filter(n => !owned(n)); if (!SV.kept.length) SV.kept = null; SV.gold += 80; }
  walkerWon(res, d, f);
  hapDuel(res, d);
  fateEnd(res, d, f, how);
  campEnd(res, d, f);
  repDuel(res, d, f);
  if (!S.snd) SND.fx(res.win ? 'win' : res.draw ? 'door' : 'lose'); // otherwise the table has already played it
  mobs = [];
  if (SV.dun) openDun();
  grace = 3;
  SV.pend = res;
  save();
  back(res);
}
function back(p) {
  document.querySelector('.zaid')?.remove();
  curtain();
  U = { view: 'sh', sel: null, mode: null, def: 1, from: 0, picks: [], dlg: null };
  scrollTo(0, 0);
  P = p || null;
  const there = !!$('#shw'); // coming from a panel, not from the table
  render();
  if (there) panel(), hud(1);
}
const quitDuel = () => {
  if (G?.over) return duelEnd();
  clearTimeout(timer);
  U = { view: 'sh', sel: null, mode: null, def: 1, picks: [], dlg: null };
  P = { k: 'title' };
  render();
};

// ---------- the page ----------
let cvs = null, view = { ox: 0, oy: 0, px: 48 }, zoom = 3;
function mount() {
  if ($('#shw')) return;
  app.innerHTML = '<div id="shw"><div id="shs"></div><div id="shh"></div><div id="sht" role="status"></div><div id="shp"></div><div id="shv"></div></div>';
  cvs ??= document.createElement('canvas');
  $('#shs').append(cvs);
  size();
  hud(1);
}
function size() {
  if (!cvs) return;
  cvs.width = innerWidth;
  cvs.height = innerHeight;
  zoom = Math.min(8, Math.max(2, 2 * Math.round(Math.min(innerHeight / 270, innerWidth / 360) / 2))); // even: houses and trees have two small pixels for every one of the land
}
addEventListener('resize', size);
addEventListener('resize', () => drawBig());
function open(p) {
  P = p;
  if (p.k !== 'deck') SND.fx('card');
  ptr = null;
  keys = {};
  panel();
  hud(1);
}
const close = () => {
  P = null;
  grace = Math.max(grace, 1.5);
  if (SV) clsNews();
  if (blessNews()) return;
  if (pathNews()) return;
  if (vaultNews()) return;
  if (SV?.kept && !G) return open({ k: 'drafted', L: SV.kept, win: 1 });
  if (dueNews()) return;
  if (SV && chNext()) return;
  if ((SV?.up || epicDue()) && levelUp()) return save();
  panel();
  hud(1);
  save();
};
function hud(force) {
  const e = $('#shh');
  if (!e) return;
  const on = SV && P?.k !== 'title' && P?.k !== 'new';
  if (!on) return void (e.innerHTML = '');
  const h = Math.floor(SV.t * 24), b = biomeAt(...SV.pos);
  const key = [SV.gold, SV.food, h, SV.day, SV.dun ? b : areaAt(...SV.pos), SV.life, lords(), SV.quests.map(q => q.have).join(), P?.k, SV.xp, SV.lv, SV.dun?.hp, SV.dun?.mod, SV.dun?.key, SV.dun?.fl, SV.dun?.bag, SV.oil, SV.ch?.i, SV.ch?.n, won(), heroName(), hapLines(), fireNow(), stoneN()].join();
  if (force || key !== hud.k) {
    hud.k = key;
    e.innerHTML = `<div class="zwho" data-a="sh" data-x="hero" title="Your hero"><canvas id="shf" width="56" height="56"></canvas><div><b>${esc(SV.name)}</b><div class="shst"><span title="Life at the start of a duel"><i class="hp"></i>${SV.dun?.hp ?? maxLife() + (SV.dun?.mod || 0)}</span><span title="Gold"><i class="go"></i>${SV.gold}</span>${SV.dun?.bag ? `<span class="zbag" title="Loot. It is yours when you leave this place">+${SV.dun.bag}</span>` : ''}<span title="Food"${SV.food < 11 ? ' class="low"' : ''}><i class="fo"></i>${SV.food}</span>${ST.oil && SV.oil ? `<span title="Poison counters you begin duels with" class="low"><i class="ol"></i>${SV.oil}</span>` : ''}</div><div class="zxp" title="${SV.xp} of ${xpNeed(SV.lv)} experience"><em>Level ${SV.lv}${clsNow() ? ` ${CLS[clsNow()][0]}` : ''}</em><u><s style="width:${(100 * SV.xp) / xpNeed(SV.lv)}%"></s></u></div></div></div>
    <div class="ztm"><b>${SV.dun ? `${esc(siteOf(SV.dun.s).name)} ${(SV.dun.fl || 0) + 1}/${floorsOf(siteOf(SV.dun.s))}` : esc(areaName(...SV.pos))}</b><span>Day ${SV.day}, ${(ST.night ? night() > 0.5 : h < 5 || h > 20) ? 'night' : h < 10 ? 'morning' : h < 16 ? 'midday' : 'evening'}</span><span class="seals" title="${WD.lords} defeated">${[...'WUBRG'].map(c => `<i class="${c}${SV.lords[c] ? ' on' : ''}"></i>`).join('')}</span></div>
    <div class="mm"><canvas id="shm" width="196" height="196"></canvas></div>
    ${SV.quests.length || hapsOn().length || (chap() && !SV.won) ? `<div class="ql">${hapLines()}${chap() && !SV.won ? `<div class="zch">${chText(chap())}</div>` : ''}${SV.quests.map(q => `<div>${qText(q)}${q.type === 'bounty' ? ` <b>${q.have}/${q.need}</b>` : ''}</div>`).join('')}</div>` : ''}
    <nav>${fireNow() ? btn('fire', 'Make a fire <kbd>F</kbd>', '', 'zfr') : ''}${SV.dun?.beat.includes('boss') ? btn('dleave', 'Leave this place', '', 'p') : ''}${btn('deck', 'Deck <kbd>C</kbd>')}${btn('hero', 'Hero <kbd>H</kbd>')}${btn('map', 'Map <kbd>M</kbd>')}${btn('journal', 'Journal <kbd>J</kbd>')}${btn('menu', 'Menu <kbd>Esc</kbd>')}</nav>`;
    const x = $('#shf').getContext('2d');
    x.imageSmoothingEnabled = false;
    drawFace(x, 56, 56, hero, 0, 0, 0, 0, 1);
  }
  const m = $('#shm');
  if (m) drawMap(m, SV.dun ? 30 : 44);
  const t = $('#sht'), now = performance.now();
  toasts = toasts.filter(q => now - q.at < 5000);
  if (P) toasts = toasts.slice(-2);
  const html = toasts.map(q => `<div class="${q.k}">${esc(q.t)}</div>`).join('');
  if (t && t._h !== html) t.innerHTML = t._h = html;
}
// the big map: how close, and what is in the middle. At 1 the whole world is in view, at 7 it is closest
const MV = { z: 1, x: 0, y: 0 };
// size of a tile on it
const mapScale = m => Math.min(m.clientWidth, m.clientHeight) / (SV.dun ? Math.max(W.mid[1] - W.mid[0], W.mid[3] - W.mid[2]) + 8 : WORLD.N / (MV.z || 1)) || 1;
function mapZoom(f, e) {
  const m = $('#shmap');
  if (!m || SV.dun) return;
  // what lies under the pointer stays there
  const b = m.getBoundingClientRect(), dx = e ? e.clientX - b.x - b.width / 2 : 0, dy = e ? e.clientY - b.y - b.height / 2 : 0, s0 = mapScale(m);
  MV.z = Math.max(1, Math.min(7, MV.z * f));
  const s1 = mapScale(m);
  MV.x += dx / s0 - dx / s1; MV.y += dy / s0 - dy / s1;
  drawBig();
}
function drawBig() {
  const m = $('#shmap');
  if (!m || !m.clientWidth) return;
  // at first the world fills the whole box
  if (!MV.z) MV.z = Math.min(2.2, Math.max(m.clientWidth / m.clientHeight, m.clientHeight / m.clientWidth));
  const q = Math.min(2, devicePixelRatio || 1), w = Math.round(m.clientWidth * q), h = Math.round(m.clientHeight * q);
  if (m.width !== w || m.height !== h) { m.width = w; m.height = h; }
  drawMap(m, 0);
}
let mapDrag = null;
// span: tiles across; 0 = the big map
function drawMap(m, span) {
  const x = m.getContext('2d'), N = WORLD.N, S = m.width, SH = m.height, [px, py] = SV.pos, all = !span, dun = SV.dun, fog = (dun || SV).fog, dpr = all ? S / m.clientWidth : 1;
  const s = all ? mapScale(m) * dpr : S / span, sx = S / s, sy = SH / s, mid = (v, n) => (n >= N ? N / 2 : Math.max(n / 2, Math.min(N - n / 2, v)));
  if (all && !dun) { MV.x = mid(MV.x, sx); MV.y = mid(MV.y, sy); }
  const ox = !all ? px - sx / 2 : dun ? (W.mid[0] + W.mid[1]) / 2 - sx / 2 : MV.x - sx / 2, oy = !all ? py - sy / 2 : dun ? (W.mid[2] + W.mid[3]) / 2 - sy / 2 : MV.y - sy / 2;
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#14161f';
  x.fillRect(0, 0, S, SH);
  x.drawImage(R.minimap(), -ox * s, -oy * s, N * s, N * s);
  x.fillStyle = dun ? '#0c0b12' : '#14161f';
  if (!dun) {
    const q = x.createPattern(parchment(all ? 2 : 1), 'repeat');
    q.setTransform(new DOMMatrix().translate(Math.round(-ox * s), Math.round(-oy * s)));
    x.fillStyle = q;
  }
  // only what is in view, whole runs at once
  const f0 = v => Math.max(0, Math.floor(v / 4)), f1 = (v, n) => Math.min(FOGW, Math.ceil((v + n) / 4) + 1);
  for (let b = f0(oy); b < f1(oy, sy); b++) for (let a = f0(ox); a < f1(ox, sx); a++) if (!fog[a + b * FOGW]) {
    const a0 = a;
    while (a + 1 < f1(ox, sx) && !fog[a + 1 + b * FOGW]) a++;
    x.fillRect(Math.floor((a0 * 4 - ox) * s), Math.floor((b * 4 - oy) * s), Math.ceil((a - a0 + 1) * 4 * s) + 1, Math.ceil(4 * s) + 1);
  }
  const seen = q => fog[fogKey(q.x, q.y)], dot = (a, b, c, r, sq) => { const X = (a - ox) * s, Y = (b - oy) * s; if (X < -9 || Y < -9 || X > S + 9 || Y > SH + 9) return; x.fillStyle = '#0b0c12'; x.fillRect(X - r - 1, Y - r - 1, 2 * r + 2, 2 * r + 2); x.fillStyle = c; x.fillRect(X - r, Y - r, 2 * r, 2 * r); if (sq) { x.fillStyle = '#0b0c12'; x.fillRect(X - 1, Y - 1, 2, 2); } };
  const k = !all ? 3 : 4 * dpr * (dun ? 1 : MV.z ** 0.3);
  // something is happening there: a diamond with an exclamation mark, on any ground easy to see
  const mark = (a, b) => {
    const X = (a - ox) * s, Y = (b - oy) * s, e = (all ? 8 * dpr : 6) * (1 + Math.sin(clock * 4) * 0.1);
    if (X < -9 || Y < -9 || X > S + 9 || Y > SH + 9) return;
    x.save(); x.translate(X, Y); x.rotate(Math.PI / 4); x.fillStyle = '#0b0c12'; x.fillRect(-e - 2, -e - 2, 2 * e + 4, 2 * e + 4); x.fillStyle = '#b6ff5a'; x.fillRect(-e, -e, 2 * e, 2 * e); x.restore();
    x.fillStyle = '#0b0c12'; x.fillRect(X - e * 0.17, Y - e * 0.75, e * 0.34, e * 0.85); x.fillRect(X - e * 0.17, Y + e * 0.35, e * 0.34, e * 0.34);
  };
  if (dun) {
    for (const q of W.sites) if (seen(q)) dot(q.x + 0.5, q.y + 0.5, q.type === 'stairs' ? '#ffffff' : q.type === 'down' ? '#ff9a3a' : q.type === 'well' ? '#4fd6e8' : '#d8c7ff', k, 1);
    for (const q of W.chests) if (!dun.chests.includes(q.id) && (seen(q) || runHas('nose'))) dot(q.x + 0.5, q.y + 0.5, '#e8c04a', k - 1);
    for (const q of W.events) if (!SV.ev[q.id] && seen(q)) dot(q.x + 0.5, q.y + 0.5, '#c58be0', k - 1);
    for (const e of mobs) if (e.gi === 'st' || bon('lens') || seen({ x: e.hx, y: e.hy })) dot(e.x, e.y, e.gi === 'boss' ? '#ff5ad1' : '#ff4040', k - 1);
    return dot(px, py, '#4dd2ff', k);
  }
  if (bon('nose')) {
    for (const q of W.chests) if (!SV.chests.includes(q.id)) dot(q.x + 0.5, q.y + 0.5, '#e8c04a', k - 1);
    for (const q of W.events) if (!SV.ev[q.id]) dot(q.x + 0.5, q.y + 0.5, '#c58be0', k - 1);
  }
  const chS = chSite();
  for (const q of W0.sites) {
    const goal = SV.quests.some(z => z.to === q.id) || (q.type === 'vault' && vaultStage(q.c) % 3) || (!SV.won && chS?.id === q.id);
    if (!seen(q) && !goal && q.type !== 'final') continue;
    dot(q.x + 0.5, q.y + 0.5, goal ? '#ffd34d' : q.type === 'town' ? (SV.held[q.id] ? '#ff5a48' : '#ffffff') : q.type === 'castle' ? (SV.lords[q.c] ? '#6b7080' : '#ff9a3a') : q.type === 'final' ? '#ff5ad1' : SV.done[q.id] ? '#6b7080' : '#7fe0ff', q.type === 'castle' || q.type === 'final' ? k + 1.5 : k, q.type !== 'town');
  }
  if (bon('lens')) for (const e of mobs) dot(e.x, e.y, '#ff4040', 1.5);
  for (const h of hapsOn()) if (hapKind(h).kind !== 'sky') { if (hapKind(h).kind === 'grow') { x.fillStyle = hapKind(h).col[1] + '99'; x.beginPath(); x.arc((h.x - ox) * s, (h.y - oy) * s, hapSize(h) * s, 0, 7); x.fill(); } mark(h.x + 0.5, h.y + 0.5); }
  dot(px, py, '#4dd2ff', k);
  if (all) {
    // names: events first, then towns, then the rest. A name that would cover another one looks for a free side
    const fs = Math.round((innerWidth < 700 ? 12.5 : 14) * dpr * MV.z ** 0.2), L = [], rank = q => (q.hap ? 0 : q.type === 'town' || q.type === 'final' ? 1 : q.type === 'castle' ? 2 : 3);
    x.font = `700 ${fs}px Alegreya Sans, sans-serif`;
    x.textAlign = 'center';
    const all_ = [...hapsOn().filter(h => h.x != null).map(h => ({ hap: 1, x: h.x, y: h.y, name: hapKind(h).n })), ...W0.sites.filter(q => seen(q) && q.type !== 'shrine')].filter(q => q.x > ox && q.y > oy && q.x < ox + sx && q.y < oy + sy).sort((a, b) => rank(a) - rank(b));
    for (const q of W0.sites) if (seen(q)) L.push([(q.x + 0.5 - ox) * s - k, (q.y + 0.5 - oy) * s - k, (q.x + 0.5 - ox) * s + k, (q.y + 0.5 - oy) * s + k]);
    for (const q of all_) {
      const w = x.measureText(q.name).width / 2 + 3, X = (q.x + 0.5 - ox) * s, Y = (q.y + 0.5 - oy) * s, up = k + 5 + (q.hap ? 5 : 0);
      const T = [[X, Y - up], [X, Y + up + fs * 0.8], [X + w + up, Y + fs * 0.35], [X - w - up, Y + fs * 0.35]].map(([a, b]) => [Math.max(w, Math.min(S - w, a)), b]);
      const hit = ([a, b]) => L.reduce((n, o) => n + Math.max(0, Math.min(a + w, o[2]) - Math.max(a - w, o[0])) * Math.max(0, Math.min(b + 3, o[3]) - Math.max(b - fs, o[1])), 0), [a, b] = T.reduce((m, t) => (hit(t) < hit(m) ? t : m));
      L.push([a - w, b - fs, a + w, b + 3]);
      x.lineWidth = 4; x.strokeStyle = '#0b0c12dd'; x.strokeText(q.name, a, b); x.fillStyle = q.hap ? '#c8ff8a' : SV.held[q.id] ? '#ff9a8c' : '#fff'; x.fillText(q.name, a, b);
    }
  }
}
// little particles that belong to the region
const parts = [];
function weather(x, Wd, H_, dt, b, mote) {
  const K_ = mote || ST.wind?.[b] || { W: ['#fff7c9', 14, 6], U: ['#e8fbff', 26, 4], B: ['#b7c39a', -5, -5], R: ['#ffb347', 9, -26], G: ['#d8ff8a', 5, -4], X: ['#e6b3ff', 3, -10] }[b];
  while (parts.length < 46) parts.push({ x: Math.random() * Wd, y: Math.random() * H_, s: Math.random(), l: Math.random() * 6 });
  for (const p of parts) {
    p.l -= dt;
    p.x += (K_[1] + Math.sin(clock + p.s * 20) * 12) * dt * (0.6 + p.s);
    p.y += K_[2] * dt * (0.6 + p.s) * 1.5;
    if (p.l < 0 || p.x > Wd + 4 || p.x < -4 || p.y < -4 || p.y > H_ + 4) Object.assign(p, { x: Math.random() * Wd, y: Math.random() * H_, l: 3 + Math.random() * 5 });
    // under the ground dust only shows in the light around you
    const lit = mote ? Math.max(0, 1 - Math.hypot(p.x - Wd / 2, p.y - H_ / 2) / (zoom * 105)) : 1;
    if (!lit) continue;
    x.globalAlpha = Math.min(1, p.l) * (0.35 + p.s * 0.4) * lit;
    x.fillStyle = K_[0];
    const z = zoom * (p.s > 0.75 ? 1.5 : 1);
    x.fillRect(p.x | 0, p.y | 0, z, z);
  }
  x.globalAlpha = 1;
}
function frame(now) {
  raf = 0;
  if (U.view !== 'sh' || !W) return;
  raf = requestAnimationFrame(frame);
  const elapsed = Math.max(0, (now - T0) / 1000);
  T0 = now;
  const dt = Math.min(0.05, elapsed);
  clock += dt;
  const live = SV && !P, title = P?.k === 'title' || P?.k === 'new';
  // At low frame rates retain movement speed without jumping over walls or encounters.
  if (live) {
    const span = Math.min(0.20, elapsed), steps = Math.ceil(span / 0.05);
    for (let i = 0; i < steps && !P && U.view === 'sh'; i++) tick(span / steps);
  }
  if (U.view !== 'sh') return;
  if (SND.on) SND.scene(title || !SV ? 'title' : P?.k === 'town' ? 'town' : SV.dun ? 'dun' : biomeAt(...SV.pos), SV && !title && night() > 0.6);
  if (P && faces.length && clock - faceT > 0.05) faceT = clock, drawFaces();
  const X = cvs.getContext('2d'), w = cvs.width, h = cvs.height;
  let c = cam;
  if (title || !SV) {
    // a slow walk around the first town of the world
    const a = clock * 0.05 + 0.6, s = W0?.sites.find(s => s.id === 'tG0') || { x: WORLD.N / 2, y: WORLD.N / 2 };
    c = { x: s.x + Math.cos(a) * 13, y: s.y + Math.sin(a) * 8 };
  } else {
    const k = 1 - Math.pow(0.0008, dt);
    cam.x += (SV.pos[0] - cam.x) * k;
    cam.y += (SV.pos[1] - 0.4 - cam.y) * k;
  }
  const goes = m => (m.gi != null ? !!m.moving : m.dir != null || !!m.hunt);
  const actors = title || !SV ? [] : [...mobs.map(m => ({ x: m.x, y: m.y, look: m.look, walk: goes(m), face: 'r', flip: m.flip, hunt: m.hunt, seed: m.seed, star: starOf(m.f) || m.ch != null })), ...hapActors(), { x: SV.pos[0], y: SV.pos[1], look: hero, walk: !!me.walk, face: me.face, flip: me.flip, seed: 5 }];
  view = (title || !SV ? R0 : R).draw(X, w, h, zoom, c, { t: clock, night: title || !SV ? 0.15 : SV.dun ? 1 : night(), actors, held: SV && !title ? SV.held : {}, chests: new Set(SV && !title ? (SV.dun || SV).chests : []), events: SV && !title ? SV.ev : {}, done: null, art: evArt, scenes: SV && !title ? hapScenes() : null, zones: SV && !title ? hapZones() : null, stain: !SV || title || SV.dun ? [] : W0.sites.filter(s => SV.held[s.id]) });
  weather(X, w, h, dt, title || !SV ? biomeAt(c.x, c.y, W0) : biomeAt(...SV.pos), view.mote);
  if (!title && SV) {
    X.textAlign = 'center';
    X.font = `600 ${zoom * 7.5}px Grenze, serif`;
    const label = (t, x, y, col = '#fff') => { x = view.ox + x * view.px; y = view.oy + y * view.px; X.lineWidth = zoom * 1.5; X.lineJoin = 'round'; X.strokeStyle = '#0d0f18e6'; X.strokeText(t, x, y); X.fillStyle = col; X.fillText(t, x, y); };
    for (const s of W.sites) if (Math.hypot(s.x - c.x, s.y - c.y) < 14) label(s.name, s.x + 0.5, s.y + (SV.dun ? -1.1 : 1.85), SV.held[s.id] ? '#ff9a8c' : s.type === 'town' ? '#fff' : '#ffd98a');
    for (const e of W.events) if (!SV.ev[e.id] && Math.hypot(e.x - me.x, e.y - me.y) < 5) label(EV[e.k].n, e.x + 0.5, e.y + 1.75, '#e6c9ff');
    if (SV.dun) for (const m of mobs) if (!m.hunt && Math.hypot(m.x - me.x, m.y - me.y) < 8 && (hasKey(m.gi) || m.gi === 'boss')) label(hasKey(m.gi) ? 'has the key' : m.f.n, m.x, m.y + 0.8, '#ffd98a');
    for (const m of mobs) if (m.hunt) { label('!', m.x, m.y - figure(m.look).tall / 16 - 0.25, '#ff5a48'); label(champName(m), m.x, m.y + 0.75, m.ch != null ? '#ffd25a' : '#ffd9d2'); } else if (m.ch != null && !SV.dun && Math.hypot(m.x - me.x, m.y - me.y) < 9) label(champName(m), m.x, m.y + 0.75, '#ffd25a');
    hapPaint(X, w, h, label, c);
    // pointer to quest targets that are out of sight
    const cs = !SV.won && chSite();
    for (const q of SV.dun ? [] : cs ? [...SV.quests, { to: cs.id }] : SV.quests) if (q.to) {
      const s = siteOf(q.to), dx = s.x + 0.5 - SV.pos[0], dy = s.y + 0.5 - SV.pos[1], d = Math.hypot(dx, dy);
      if (d < 7) continue;
      const a = Math.atan2(dy, dx), cx = view.ox + SV.pos[0] * view.px + Math.cos(a) * view.px * 2.6, cy = view.oy + (SV.pos[1] - 0.5) * view.px + Math.sin(a) * view.px * 2.6;
      X.save(); X.translate(cx, cy); X.rotate(a); X.fillStyle = '#ffd34d'; X.strokeStyle = '#0d0f18'; X.lineWidth = zoom; X.beginPath(); X.moveTo(zoom * 5, 0); X.lineTo(-zoom * 3, -zoom * 3.4); X.lineTo(-zoom * 1.2, 0); X.lineTo(-zoom * 3, zoom * 3.4); X.closePath(); X.stroke(); X.fill(); X.restore();
    }
  }
  hudT += dt;
  if (hudT > 0.12) {
    hudT = 0;
    hud();
  }
}
const run = () => {
  if (!raf) {
    T0 = performance.now();
    raf = requestAnimationFrame(frame);
  }
};

// ---------- panels ----------
const box = (cls, html) => `<div class="bg"><section class="pan ${cls}" role="dialog">${html}</section></div>`;
// a picture as large as it fits, standing on the lower edge
// a picture in a window: pixels stay whole, and what is too large loses a little at the edges
const fitIn = (x, im) => { const c = x.canvas; if (c.clientWidth) { c.width = c.clientWidth; c.height = c.clientHeight; } const { width: W, height: H } = c, k = Math.max(1, Math.floor(Math.min(W / im.width, H / im.height) + 0.2)), w = im.width * k, h = im.height * k; x.imageSmoothingEnabled = false; x.drawImage(im, Math.round((W - w) / 2), Math.min(H - h, 0) + Math.max(0, H - h), w, h); };
const face = (look, k = 6, star = 0) => `<canvas class="face${TITAN[look.fig] ? ' huge' : ''}"${star ? ' data-star' : ''} data-look="${esc(JSON.stringify(look))}" width="${28 * k}" height="${28 * k}"></canvas>`;
const stars = t => `<span class="stars" title="Strength ${t} of 5">${'◆'.repeat(t)}<i>${'◆'.repeat(5 - t)}</i></span>`;
// the painting of a card, large, with the figure standing in front of it. in: what else stands there
const CARDOF = { Aurelia: 'Aurelia, Exemplar of Justice', Drana: 'Drana, Liberator of Malakir', 'Halana and Alena': 'Halana and Alena, Partners', 'Jori En': 'Jori En, Ruin Diver', Koth: 'Koth of the Hammer', Lavinia: 'Lavinia, Azorius Renegade', Melira: 'Melira, Sylvok Outcast', 'Mina and Denn': 'Mina and Denn, Wildborn', 'Niv-Mizzet': 'Niv-Mizzet, Parun', Sigarda: 'Sigarda, Host of Herons', Sorin: 'Sorin, Solemn Visitor', Tazri: 'General Tazri', Thalia: 'Thalia, Heretic Cathar', 'Urabrask’s envoy': 'Urabrask the Hidden', Vraska: 'Vraska, Golgari Queen' };
const artist = w => CARDOF[w] || FOES.concat(LORDS).find(f => f.n === w)?.cmd;
function painting(n, look, inn = '', star = 0) {
  const u = n && find(n) && picOf(n);
  return `<div class="zart${u ? '' : ' zno'}">${u ? [u, u.replace('/normal/', '/large/')].map(v => `<img src="${esc(v)}" alt="" draggable="false">`).join('') : ''}${face(look, 8, star)}${inn}</div>`;
}
function versus(f, o = {}) {
  return `<div class="vs">${painting(f.cmd, f.look, `<div class="cc">${tile(f.cmd, 'noop')}</div>`, starOf(f))}<div class="sd"><h2>${esc(f.n)}</h2>${stars(f.tier)}<p class="say">${f.vault || /^leg/.test(f.id) ? esc(f.say) : `“${esc(f.say)}”`}</p><p><i class="hp"></i>${o.life ?? foeLife(f)} life <small>${find(f.cmd).leg ? 'Commander' : 'Leader of the deck'}: ${esc(f.cmd)}</small></p></div></div>${tableLawBox(f)}${aidLine(f)}${helpers(f)}`;
}
const oilNote = p => (p.oil == null ? '' : `<p class="note">${p.oil ? `The oil in your blood: ${p.oil} poison counter${p.oil > 1 ? 's' : ''}. A healer in any town can wash it out.` : 'The oil in your blood is gone.'}</p>`);
const PAN = {
  title: () => {
    const s = saved(), ok = s?.v === 1, v0 = saved('camp'), C_ = campOn && { title: CAMPT, blurb: 'One traveler, four worlds, one after the other: Zendikar, Ravnica, Innistrad and Phyrexia. On every world you begin again, with a commander and a deck from there. But your spark grows with every story, a relic and a card of each journey come along, and the enemies know it, too.', rule: { t: 'The spark', x: 'It gives you more choices, not more strength. Whoever is more than a guest on a world wakes it twice.' } }, T_1 = C_ || ST;
    return `<div class="shttl"><h1>Shandalar</h1><p>Shattered Planes</p><div class="zstl" role="tablist" aria-label="Stories">${btn('pick', `${CAMPT}<small>${v0?.v === 1 ? (v0.camp.over ? 'The way has ended' : `World ${v0.camp.i + 1} of 4, day ${v0.day}`) : 'All worlds, one journey'}</small>`, `data-i="camp" role="tab" aria-selected="${campOn}"`, campOn ? 'on' : '')}${STORIES.map(q => { const v = q === ST && !campOn ? s : saved(q.id); return btn('pick', `${q.title}<small>${v?.v === 1 ? (v.won ? 'Finished' : `Day ${v.day}${v.ch ? `, chapter ${v.ch.i + 1}` : ''}`) : q.sub}</small>`, `data-i="${q.id}" role="tab" aria-selected="${q === ST && !campOn}"`, q === ST && !campOn ? 'on' : ''); }).join('')}</div>
    <div class="zblurb"><h2>${T_1.title}</h2><p>${T_1.blurb}</p>${T_1.rule ? `<p class="dim"><b>${T_1.rule.t}.</b> ${T_1.rule.x}</p>` : ''}<div class="ac">${ok ? btn('cont', `Continue<small>${esc(s.name)}, day ${s.day}${s.duel ? ', in the middle of a duel' : ''}</small>`, '', 'p') : ''}${btn('new', 'New journey', '', ok ? '' : 'p')}</div></div>
    <div class="ac zlow">${btn('import', 'Load a journey from a file')}${btn('sound', 'Sound')}${btn('exit', 'Back to the Playtester')}</div><footer>Prototype. Unofficial fan project, not affiliated with Wizards of the Coast. Card images from Scryfall.</footer></div>`;
  },
  new: p => box('zwide newg', `<h1>${campOn ? CAMPT : 'New journey'}</h1><div class="zopt"><label>Name<input id="shname" maxlength="18" value="${esc(p.name || '')}" placeholder="Wanderer" autocomplete="off"></label>
    <div><span>Opponents</span><div class="sg">${['Relaxed', 'Normal', 'Ruthless'].map((t, i) => btn('nlvl', t, `data-i="${i}"`, p.lvl === i ? 'on' : '')).join('')}</div></div>
    <div><span>Life</span><div class="sg">${btn('nlife', 'Grow from 25 to 40', 'data-i="0"', p.forty ? '' : 'on')}${btn('nlife', 'Always 40', 'data-i="1"', p.forty ? 'on' : '')}</div></div>
    <div><span>Ante on the road</span><div class="sg">${btn('nante', 'Off', 'data-i="0"', p.ante ? '' : 'on')}${btn('nante', 'On', 'data-i="1" title="Both sides stake a random card. The winner keeps both."', p.ante ? 'on' : '')}</div></div>${trialRow(p)}${campOn ? `<div><span>A lost duel against a master</span><div class="sg">${btn('nhard', 'You wake up in town', 'data-i="0"', p.hard ? '' : 'on')}${btn('nhard', 'Hardcore: the way ends', 'data-i="1"', p.hard ? 'on' : '')}</div></div>` : ''}</div>
    <h2>Choose your first commander</h2><div class="gr shpk">${STARTERS.map(([n, , t], i) => tile(n, 'nst', { on: p.st === i, at: `data-i="${i}"`, foot: esc(t) + handNote([n, ...(STARTS[ST.id + ':' + n] || '').split(';')], n) })).join('')}</div>
    <div class="ac">${btn('begin', 'Begin', '', 'p')}${btn('title', 'Back')}</div>`),
  intro: () => box('', `<h1>${ST.intro.t}</h1>${ST.intro.p.map(t => `<p>${t}</p>`).join('')}${ST.rule ? `<p class="note"><b>${ST.rule.t}.</b> ${ST.rule.x}</p>` : ''}
    <ul class="how">${matchMedia('(hover:none)').matches ? '<li>Hold your finger on the map to walk in that direction</li><li>Hold a card to read it</li>' : '<li><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>, the arrow keys, or hold the mouse button to walk</li>'}<li>Roads are faster, and creatures avoid them</li><li>Walk into a town, a ruin, a castle or anything odd at the roadside</li>${matchMedia('(hover:none)').matches ? '' : '<li><kbd>C</kbd> opens your deck</li>'}</ul><div class="ac">${chap() ? btn('chapter', 'Continue', '', 'p') : btn('close', 'Set out', '', 'p')}</div>`),
  chapter: p => { const c = chap(); return box(p.pick?.length ? 'zwide' : '', `${p.got ? `<p class="note">Your reward: ${p.got}.</p>` : ''}${painting(artist(c.who[0]), c.who[1])}<div class="chh"><div><small>Chapter ${SV.ch.i + 1} of ${ST.ch.length}</small><h1>${c.t}</h1><b>${esc(c.who[0])}</b></div></div>${c.p.map(t => `<p>${t}</p>`).join('')}<p class="zgo">${chText(c)}</p>${p.pick?.length ? `<h2>Take one card along</h2><div class="gr zbig">${p.pick.map(n => tile(n, 'chnext', { foot: chip(C.rarity(n)) })).join('')}</div>` : `<div class="ac">${btn('chnext', 'Set out', '', 'p')}</div>`}`); },
  between: () => box('', `<h1>${ST.between[0]}</h1><p>${ST.between[1]}</p><p>You can prepare first. The way stays open.</p><div class="ac">${btn('last', 'Go on', '', 'p')}${btn('close', 'Catch your breath')}</div>`),
  meet: p => {
    const f = foeOf(p.id), bribe = bribeOf(f);
    if (/rival/.test(p.id)) return box('', `${versus(f)}${f.note ? `<p class="note">“${f.note}”</p>` : ''}<div class="ac">${btn('fight', 'Accept the duel', '', 'p')}${btn('later', 'Not today', 'title="You will meet again"')}</div>`);
    return box('', `${versus(f, { life: foeLife(f) + (p.ch != null ? champAt(p.ch).life || 0 : 0) })}${champLine(p)}${forbidRow(p)}<div class="ac">${btn('fight', 'Fight', '', 'p')}${p.ch != null ? '' : btn('bribe', `Pay ${bribe} gold`, SV.gold < bribe ? 'disabled' : '')}${p.ch == null && canStake(f, p.seed) ? btn('stake', 'Bet cards on it', 'title="Both sides stake a card. The winner keeps both."') : ''}${p.ch == null && f.tier === 1 && bon('scare') ? btn('scare', 'Scare them away', 'title="They drop their purse, but you learn nothing"') : ''}${btn('flee', 'Run away', 'title="Works about two times out of three. Otherwise you have to fight."')}</div>`);
  },
  held: p => {
    const s = siteOf(p.s), l = heldBy(s), f = garrison(s);
    return box('', `<h1>${esc(s.name)} is occupied</h1><p>${WD.flag} ${esc(l.n)}${ST.theme ? '.' : ' hangs over the gate.'} The shops are shut. Defeat the garrison to free the town.</p>${versus(f)}<div class="ac">${btn('siege', 'Attack the garrison', '', 'p')}${btn('close', 'Leave')}</div>`);
  },
  town: p => {
    const s = siteOf(p.s), st = stockOf(s), key = stockKey(s), B_ = (SV.bought[key] ??= []), first = W0.sites.filter(q => q.type === 'town' && q.c === s.c)[0].id === s.id;
    const tabs = [['market', 'Market'], ['inn', 'Inn'], ['sell', 'Sell cards'], ['shop', 'Workshop'], ['road', 'Caravan'], ...(isHome(s) ? [['home', 'Your town']] : []), ...(first ? [['arena', 'Arena']] : [])];
    let h = '';
    if (p.tab === 'market' && standing(s.c) === 'Hostile') h = `<p>The shutters go down when you come around the corner. ${faction(s.c)} do not trade with you. Somebody at the inn would perhaps talk to you, if you brought something.</p>`;
    else if (p.tab === 'market')
      h = `<div class="gr">${st.cards.filter(n => !owned(n) || B_.includes(n)).map(n => { const pr = prc(n), has_ = owned(n); return tile(n, 'buy', { off: has_ || pr > SV.gold, at: `data-g="${pr}"`, foot: has_ ? 'Bought' : `${coin(pr)} ${chip(C.rarity(n))}` }); }).join('')}</div>${st.item && !has(st.item) ? `<div class="it">${itemIcon(st.item)}<div><b>${ITEMS[st.item].n}</b><span>${ITEMS[st.item].x}</span><small>${PIECES[ITEMS[st.item].slot]}, ${SETS[ITEMS[st.item].set].n}</small></div>${btn('item', `Buy for ${itemPrice(st.item)} gold`, `data-i="${st.item}" ${SV.gold < itemPrice(st.item) ? 'disabled' : ''}`)}</div>` : ''}${brewRow(s)}<p class="dim">New goods arrive every three days.</p>`;
    if (p.tab === 'inn') {
      const Q = questsOf(s).filter(q => !SV.quests.some(z => z.id === q.id));
      h = `<div class="it"><div><b>Provisions</b><span>You have ${SV.food} food. Walking uses it up.</span></div>${btn('food', '20 food for 20 gold', `data-n="20" ${SV.gold < 20 ? 'disabled' : ''}`)}${btn('food', '60 food for 50 gold', `data-n="60" ${SV.gold < 50 ? 'disabled' : ''}`)}</div>${helpRow(s)}
      ${ST.oil && SV.oil ? `<div class="it"><div><b>Healer</b><span>You carry ${SV.oil} poison counter${SV.oil > 1 ? 's' : ''} into every duel.</span></div>${btn('cure', `Wash out the oil for ${20 * SV.oil} gold`, SV.gold < 20 * SV.oil ? 'disabled' : '')}</div>` : ''}<h3>Notice board</h3>${Q.map(q => `<div class="it"><div><b>${qText(q)}</b><span>Reward: ${qRew(q)}</span></div>${btn('quest', 'Accept', `data-i="${q.id}" ${SV.quests.length >= 3 + bon('pack') ? 'disabled' : ''}`)}</div>`).join('') || '<p class="dim">Nothing new. Come back in a few days.</p>'}
      ${SV.quests.length >= 3 + bon('pack') ? `<p class="dim">You can carry ${3 + bon('pack')} quests at a time.</p>` : ''}<div class="it"><div><b>Rest until morning</b><span>${SV.bless?.length && SV.bless[0].n !== 'Well Rested' ? 'The night belongs to stronger creatures. The blessing you carry stays.' : `A real bed: for 2 duels you begin with ${3 + bon('guest')} more life.`}</span></div>${btn('rest', bon('guest') ? 'Take a room for free' : 'Take a room for 10 gold', !bon('guest') && SV.gold < 10 ? 'disabled' : '')}</div><div class="it"><div><b>Listen to the travelers</b><span>Somebody always knows a place that isn’t on your map.</span></div>${btn('rumor', 'Buy a round for 15 gold', SV.gold < 15 || !rumors(s).length ? 'disabled' : '')}</div>`;
    }
    if (p.tab === 'sell') {
      const L = spares().sort((a, b) => C.price(b) - C.price(a));
      h = L.length ? `<p class="dim">Cards that aren’t in one of your decks. The merchant pays ${Math.round(sellAt() * 100)} % of their price.</p><div class="gr">${L.slice(0, 60).map(n => tile(n, 'sell', { foot: `${coin(Math.round(C.price(n) * sellAt()))} ${chip(C.rarity(n))}` })).join('')}</div>` : '<p class="dim">All of your cards are in your deck.</p>';
    }
    if (p.tab === 'shop') h = shopTab(p);
    if (p.tab === 'home') h = homeTab();
    if (p.tab === 'road') {
      const L = W0.sites.filter(q => q.type === 'town' && q.id !== s.id && SV.visited[q.id] && !SV.held[q.id]).map(q => [q, Math.round(8 + Math.hypot(q.x - s.x, q.y - s.y) * 0.3)]).sort((a, b) => a[1] - b[1]);
      h = `<p class="dim">The caravan takes you to any free town you have already visited. The trip lasts half a day.</p>${L.map(([q, g]) => `<div class="it"><div><b>${esc(q.name)}</b><span>${REGION[q.c]}</span></div>${btn('ride', `Travel for ${g} gold`, `data-i="${q.id}" data-g="${g}" ${SV.gold < g ? 'disabled' : ''}`)}</div>`).join('') || '<p class="dim">You haven’t visited another town yet.</p>'}`;
    }
    if (p.tab === 'arena') {
      const F = arena(s);
      h = `<p>A full Commander table: four players, 40 life each, everyone against everyone. The last one standing takes 400 gold and a rare card. Losing costs only the entry fee.</p><div class="row3">${F.map(f => `<div class="sd">${face(f.look, 4)}<b>${esc(f.n)}</b><span class="cn" data-n="${esc(f.cmd)}">${esc(f.cmd)}</span></div>`).join('')}</div><div class="ac">${SV.arena?.[s.id] === Math.floor(SV.day / 3) ? '<p class="dim">You have already played here. The next table opens in a few days.</p>' : btn('arena', 'Sit down for 100 gold', SV.gold < 100 ? 'disabled' : '', 'p')}</div>`;
    }
    return box('zwide town', `<header>${`<canvas class="site" data-s="${s.id}" width="240" height="216"></canvas>`}<div><h1>${esc(s.name)}</h1><p>${ST.towns[s.c]}</p><p class="mon"><i class="go"></i>${SV.gold} gold</p>${repLine(s)}</div>${btn('close', 'Leave town', '', 'p')}</header><nav class="tabs2">${tabs.map(([k, t]) => btn('tab', t, `data-i="${k}"`, p.tab === k ? 'on' : '')).join('')}</nav><div class="zbd">${h}</div>`);
  },
  shrine: p => {
    const s = siteOf(p.s);
    return SV.done[s.id] ? box('', `<h1>${WD.shrine}</h1><p>The light has gone out. You have already taken its gift.</p><div class="ac">${btn('close', 'Leave', '', 'p')}</div>`)
      : box('', `<h1>${ST.theme ? '' : CN[s.c] + ' '}${WD.shrine}</h1><p>${CN[s.c]} light hums ${ST.theme ? 'in the air' : 'between the pillars'}. It offers you one gift.${ST.oil && SV.oil ? ' Whatever you choose, it also takes the oil from you.' : ''}</p><div class="ac zcol">${btn('boon', `Strength<small>${SV.forty ? '40 gold' : 'A heart shard. Four of them give you 2 more life for good'}</small>`, 'data-i="life"', 'p')}${btn('boon', `${LIGHTS[s.c][0]}<small>For 3 duels: ${LIGHTS[s.c][1]}</small>`, 'data-i="bless"')}${btn('boon', 'Knowledge<small>Choose one of three cards</small>', 'data-i="card"')}${btn('close', 'Leave')}</div>`);
  },
  ruin: p => {
    const s = siteOf(p.s);
    if (SV.done[s.id]) return box('', `<h1>${esc(s.name)}</h1><p>Silence. You have already emptied this place.</p><div class="ac">${btn('close', 'Leave', '', 'p')}</div>`);
    const L = LAWS[s.c];
    return box(legOf(s) ? 'zlegp' : '', `${legOf(s) ? '<p class="zleg">Legendary</p>' : ''}<h1>${esc(s.name)}</h1>${legOf(s) ? `${legOf(s).x.map(t => `<p>${t}</p>`).join('')}${versus(legOf(s).foe)}<p>Four floors. At the bottom you choose one of three rare or mythic cards, and you find something that exists only here.</p>` : `<p>A stair leads down into the dark, ${floorsOf(s) === 2 ? 'two' : 'three'} floors deep. At the bottom wait a stronger opponent, a magic item and a rare card.</p>`}<p>You go in with ${maxLife()} life. What you lose stays lost until you are outside again, and your loot is only yours once you have carried it out.</p><p>The law of this ruin: <span class="cn" data-n="${esc(L)}">${esc(L)}</span> is on the battlefield in every duel.</p>${SV.duns?.[s.id]?.fl && SV.day - SV.duns[s.id].day < 3 ? `<p class="note">Your rope still hangs down to floor ${SV.duns[s.id].fl + 1}.</p>` : ''}<div class="ac">${btn('enterd', 'Descend', '', 'p')}${btn('close', 'Leave')}</div>`);
  },
  castle: p => {
    const s = siteOf(p.s), f = LORDS.find(l => l.c === s.c);
    if (SV.lords[s.c]) return box('', `<h1>${esc(s.name)}</h1><p>It is quiet in here now. ${esc(f.n)} was defeated on day ${SV.lords[s.c]}.</p><div class="ac">${btn('close', 'Leave', '', 'p')}</div>`);
    return box('', `<h1>${esc(s.name)}</h1>${versus(f)}<p>Two floors lie between you and ${ST.theme ? esc(f.n) : 'the throne room'}. Every guard you defeat costs the ${ST.theme ? 'enemy' : 'lord'} 3 life. You start each duel in here with full life.</p><p class="dim">${ST.theme ? 'Every town that is occupied in this name gives 2 more life. Victory frees those towns. With every one who falls, the others grow stronger.' : 'Lords gain 2 life for every town they occupy. Victory frees those towns and breaks a seal. With every lord who falls, the others grow stronger.'}</p><div class="ac">${btn('enterd', ST.theme ? 'Go in' : 'Storm the castle', '', 'p')}${btn('close', 'Not yet')}</div>`);
  },
  final: () => lords() < 5
    ? box('', `<h1>${ST.gate}</h1><p>${ST.locked} ${ST.theme ? `You have won ${lords()} of 5.` : `${lords() ? `${lords()} of them ${lords() === 1 ? 'is' : 'are'} already dark.` : 'None of them is broken.'} Defeat the lord of every castle to open the way.`}</p><p class="seals zbig">${[...'WUBRG'].map(c => `<i class="${c}${SV.lords[c] ? ' on' : ''}"></i>`).join('')}</p><div class="ac">${btn('close', 'Leave', '', 'p')}</div>`)
    : SV.won ? box('', `<h1>${WD.final}</h1><p>${ST.after}</p><div class="ac">${mayLeap() ? btn('leap', nextStory() ? 'Go to the next world' : 'Look back on the long way', '', 'p') : ''}${btn('again', 'Remember how it ended')}${btn('close', 'Leave', '', 'p')}</div>`)
    : box('', `<h1>${ST.open}</h1>${versus(lastNow())}${finText()}${guilds().length ? `<p>${won()} of 10 guilds fight on your side and take ${3 * won()} life from the dragon. ${Object.keys(SV.held).length ? `He still holds ${Object.keys(SV.held).length} town${Object.keys(SV.held).length > 1 ? 's' : ''}, worth 4 life each.` : 'He holds no town anymore.'}</p>` : ''}${ST.lasts.length > 1 && !SV.fin ? '<p class="dim">You feel that this may not be the last duel here.</p>' : ''}<div class="ac">${btn('last', 'End this', '', 'p')}${btn('close', 'Not yet')}</div>`),
  result: p => {
    const F = p.d.foes.map(foeOf);
    if (p.fin) return PAN.ending(p);
    const an = p.d.ante ? `<p>${p.win ? `You win the ante: <span class="cn" data-n="${esc(p.d.ante[1])}">${esc(p.d.ante[1])}</span>.` : p.draw ? '' : `You lose the ante: <span class="cn" data-n="${esc(p.d.ante[0])}">${esc(p.d.ante[0])}</span>.${p.hole ? ' A basic land takes its place in your deck.' : ''}`}</p>` : '';
    if (p.vault) { const v = vaultOf(p.vault); return box('zwide vlt', `<h1>${esc(v.n)}</h1><p>${v.after}</p><p>You receive ${coin(p.gold)} gold and ${p.xp} experience. ${esc(p.note)}</p>${oilNote(p)}${heroNote(p)}${p.pick.length ? `<h2>Choose one treasure</h2><p class="dim">Cards like these change every game, and nobody in this world sells them. The others will find a new hiding place.</p><div class="gr zbig">${p.pick.map(n => tile(n, 'take', { foot: chip(C.rarity(n)) })).join('')}</div>` : `<div class="ac">${btn('take', 'Continue', '', 'p')}</div>`}`); }
    if (p.win) return box('zwide', `<h1>Victory</h1><p>${F.length > 1 ? 'The table is yours' : esc(F[0].n) + ' is defeated'} in round ${p.rounds}. You receive ${p.gold ? `${coin(p.gold)} gold and ` : ''}${p.xp} experience.</p>${an}${oilNote(p)}${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}${heroNote(p)}${p.pick?.length ? `<h2>${p.two ? 'Take two cards' : 'Take one card'}</h2><div class="gr zbig">${p.pick.map(n => tile(n, 'take', { foot: `${chip(C.rarity(n))}${C.within(n, ci()) ? '' : ' <small>other colors</small>'}` })).join('')}</div><div class="ac">${p.second ? '' : btn('take', `Take ${insteadOf(p)} gold instead`, 'data-g="1"')}${p.redraw ? btn('redraw', `Show me other cards<small>${p.again > 1 ? `${p.again} times left` : 'Once'}</small>`) : ''}${p.dare ? btn('dare', 'Once more!<small>Leave this and fight again for more</small>') : ''}${p.folk && !p.second ? btn('mercy', `Help them up and take nothing<small>${faction(p.folk)} will remember it</small>`) : ''}</div>` : `<div class="ac">${btn('take', 'Continue', '', 'p')}</div>`}`);
    return box('', `<h1>${p.draw ? 'A draw' : 'Defeat'}</h1><p>${p.draw ? 'You both walk away.' : p.gold ? `You lose ${coin(-p.gold)} gold.` : 'At least your purse is still full.'}</p>${an}${oilNote(p)}${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}${heroNote(p)}<div class="ac">${btn('take', 'Continue', '', 'p')}${camp()?.over ? '' : btn('deck', 'Change my deck')}</div>`);
  },
  found: p => box('', `<h1>${esc(p.t)}</h1><p>${esc(p.x)}</p><div class="gr zbig">${p.cards.map(n => tile(n, 'noop', { foot: chip(C.rarity(n)) })).join('')}</div><div class="ac">${btn('close', 'Take it', '', 'p')}</div>`),
  boon: p => box('zwide', `<h1>${esc(p.t || 'Knowledge')}</h1><p>${p.x ? esc(p.x) + ' ' : ''}Choose one.</p><div class="gr zbig">${p.cards.map(n => tile(n, 'boonc', { foot: chip(C.rarity(n)) })).join('')}</div>`),
  nodeck: p => box('', `<h1>Your deck isn’t legal</h1><ul>${p.bad.map(b => `<li>${esc(b)}</li>`).join('')}</ul><p>A Commander deck has exactly 100 cards with your commander, one copy of each card except basic lands, and only your commander’s colors.</p><div class="ac">${btn('nfill', 'Fix it for me', '', 'p')}${btn('deck', 'Open the deck')}${btn('close', 'Back')}</div>`),
  map: () => box('zfull map', `<header><h1>${SV.dun ? esc(siteOf(SV.dun.s).name) : ST.title}</h1><div class="zlg">${SV.dun ? ['4dd2ff|You', 'fff|Way out', ...(W.sites.some(q => q.type === 'down') ? ['ff9a3a|Stairs down'] : []), '4fd6e8|Healing well', 'd8c7ff|Altar', 'e8c04a|Chest or sealed door', 'ff4040|Guard', 'ff5ad1|' + (siteOf(SV.dun.s).type === 'castle' ? 'Lord' : 'Treasure room')].map(q => `<span><i style="background:#${q.split('|')[0]}"></i>${q.split('|')[1]}</span>`).join('') : `<span><i style="background:#4dd2ff"></i>You</span><span><i style="background:#fff"></i>Town</span><span><i style="background:#ff5a48"></i>Occupied town</span><span><i style="background:#ff9a3a"></i>${WD.castle}</span><span><i style="background:#7fe0ff"></i>Ruin or shrine</span><span><i style="background:#ffd34d"></i>Quest, chapter or vault</span><span><i style="background:#b6ff5a"></i>Event</span><span><i style="background:#ff5ad1"></i>${WD.final}</span>`}</div>${SV.dun ? '' : `<span class="mzo">${btn('mzoom', '−', 'data-i="out" title="Show more of the world"')}${btn('mzoom', '+', 'data-i="in" title="Look closer"')}</span>`}${stepDue() ? btn('cstep', 'Sidestep', 'title="Into a town you have visited"') : ''}${btn('close', 'Close', '', 'p')}</header><canvas id="shmap"></canvas>`),
  journal: () => box('zwide', `<h1>Journal</h1><p>${btn('chronicle', 'Read the chronicle')}${btn('bag', 'Your things')}</p>${chap() ? `<h2>Chapter ${SV.ch.i + 1}: ${chap().t}</h2>${chap().p.map(t => `<p>${t}</p>`).join('')}<p class="zgo">${SV.won ? 'The story is told.' : chText(chap())}</p>` : ''}${ST.rule ? `<p class="dim"><b>${ST.rule.t}.</b> ${ST.rule.x}</p>` : ''}${guilds().length ? `<h2>Guilds</h2><div class="zgl">${guilds().map(f => `<span class="${SV.beat[f.id] ? 'on' : ''}">${face(f.look, 2)}<b>${f.guild}</b><small>${SV.beat[f.id] ? 'On your side' : `${esc(f.n)}, ${f.home.split('').map(c => REGION[c].replace(/^The /, '')).join(' or ')}`}</small></span>`).join('')}</div>` : ''}${hapsOn().length ? `<h2>In the world right now</h2>${hapLines()}` : ''}<h2>Quests</h2>${SV.quests.map(q => `<div class="it"><div><b>${qText(q)}${q.type === 'bounty' ? ` (${q.have}/${q.need})` : ''}</b><span>Reward: ${qRew(q)}${q.type === 'bounty' ? `. Lives in ${foeOf(q.foe).home.replace('X', '').split('').map(c => REGION[c]).join(', ')}.` : ''}</span></div>${btn('drop', 'Give up', `data-i="${q.id}"`)}</div>`).join('') || '<p class="dim">No quests. Inns have a notice board.</p>'}
    ${campList()}${mayLeap() ? `<p>${btn('leap', nextStory() ? 'Go to the next world' : 'Look back on the long way', '', 'p')}</p>` : ''}${loreList()}<h2>${WD.lords}</h2>${LORDS.map(l => `<div class="it${SV.lords[l.c] ? ' zdn' : ''}"><i class="sl ${l.c}"></i><div><b>${esc(l.n)}</b><span>${SV.lords[l.c] ? `Defeated on day ${SV.lords[l.c]}` : `${W0.sites.find(s => s.type === 'castle' && s.c === l.c).name} in ${REGION[l.c]}`}${SV.lords[l.c] ? `. Relic: ${esc(RELICS[l.c])}` : ''}</span></div></div>`).join('')}
    ${SV.riv.n || SV.wins >= SV.riv.at ? `<h2>Rival</h2><div class="it"><div><b>${RIVAL.n}</b><span>${SV.riv.n > 3 ? 'You have won all four duels. There is respect now.' : `${SV.riv.n} of 4 duels won. The next one is only a question of time.`}</span></div></div>` : ''}${repList()}${vaultList()}${walkerList()}${blessList()}<p class="dim">Level ${SV.lv}. ${SV.wins} victories, ${SV.losses} defeats, ${SV.qdone} quests, ${SV.coll.length} different cards.</p><div class="ac">${btn('close', 'Close', '', 'p')}</div>`),
  rewind: () => box('', `<h1>Time holds its breath</h1><p>You have lost. The last card is still falling, very slowly, and you feel that you could catch it.</p><div class="ac zcol">${btn('undo', 'Turn back time<small>The duel begins again. After that this power rests for three days</small>', '', 'p')}${btn('accept', 'Accept the defeat')}</div>`),
  bond: () => box('zwide', `<h1>Soulbound Card</h1><p>Choose the card that is in your first opening hand, in the first duel of every day. You can change it in the journal.</p><div class="gr">${[...new Set(SV.deck.cards.map(x => x[0]))].filter(n => !find(n).land).map(n => tile(n, 'bond', { on: n === SV.bond })).join('')}</div>`),
  menu: () => box('', `<h1>Paused</h1><div class="ac zcol">${btn('close', 'Keep playing', '', 'p')}${btn('sound', 'Sound')}${btn('export', 'Save the journey as a file')}${btn('title', 'Main menu<small>The game is saved automatically</small>')}</div>`),
  deck: p => deckPanel(p),
  ...MORE.PAN
};
const rumors = s => W0.sites.filter(q => q.type !== 'final' && !SV.fog[fogKey(q.x, q.y)]).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
const lastNow = () => ST.lasts[Math.min(SV.fin || 0, ST.lasts.length - 1)];
const garrison = s => ST.theme && FOES.some(f => f.army) ? C.rng(C.hash(SV.seed + s.id + 'g')).pick(army(lords() > 1 ? 3 : 2).filter((f, i, A) => f.home.includes(s.c) || !A.some(q => q.home.includes(s.c)))) : C.rng(C.hash(SV.seed + s.id + 'g')).pick(FOES.filter(f => f.tier === (lords() > 1 ? 3 : 2) && f.home.includes(SV.held[s.id])));
const arena = s => C.rng(C.hash(SV.seed + 'a' + stockKey(s))).mix(FOES.filter(f => f.tier === 2)).slice(0, 3);

// ---------- deck editor ----------
const TYPES = [['Creatures', c => c.cr], ['Instants', c => c.inst], ['Sorceries', c => c.sorc], ['Artifacts', c => c.t.includes('Artifact')], ['Enchantments', c => c.t.includes('Enchantment')], ['Planeswalkers', c => c.t.includes('Planeswalker')], ['Lands', c => c.land]];
const typeOf = n => { const c = find(n); return c.land ? 'Lands' : (TYPES.find(t => t[1](c)) || TYPES[3])[0]; };
function deckPanel(p) {
  const d = SV.deck, cc = ci(), inD = new Set(d.cards.map(x => x[0])), bad = C.check(d), n = d.cards.reduce((a, x) => a + x[1], 0) + 1;
  p.f ??= '';
  p.ty ??= '';
  p.fit ??= 1;
  let L = SV.coll.filter(x => x !== d.cmd && !inD.has(x));
  const tot = L.length;
  if (p.leg) L = SV.coll.filter(x => { const c = find(x); return c.leg && c.cr; });
  else {
    if (p.fit) L = L.filter(x => C.within(x, cc));
    if (p.ty) L = L.filter(x => typeOf(x) === p.ty);
    if (p.f) { const q = p.f.toLowerCase(); L = L.filter(x => (x + ' ' + find(x).t).toLowerCase().includes(q)); }
  }
  L.sort((a, b) => find(a).cmc - find(b).cmc || a.localeCompare(b));
  // the search also looks through the deck itself
  const hit = x => !p.f || (x + ' ' + find(x).t).toLowerCase().includes(p.f.toLowerCase()), have = p.f && !p.leg ? [d.cmd, ...d.cards.map(x => x[0])].filter(hit) : [];
  const cur = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const [x, q] of d.cards) if (!find(x).land) cur[Math.min(7, find(x).cmc)] += q;
  const mx = Math.max(...cur, 1);
  return box('zfull deck', `<header><h1>Deck</h1><div class="sg" title="Four decks from the same collection">${[0, 1, 2, 3].map(i => btn('slot', i + 1, `data-i="${i}" aria-label="Deck ${i + 1}"`, SV.slot === i ? 'on' : '')).join('')}</div><b class="${bad.length ? 'bad' : 'ok'}">${bad.length ? esc(bad.join(', ')) : '100 cards, ready to play'}</b>${btn('fill', 'Fill up for me', 'title="Adds the best cards of your collection and basic lands until the deck has 100 cards"')}${btn('runes', `Runes${stoneN() ? ` (${stoneN()})` : ''}`)}${btn('exportd', 'Copy list')}${btn('deckx', 'Done', '', 'p')}</header>
  <div class="ztwo"><div class="lf"><div class="fl"><input id="shfl" placeholder="Search deck and collection" value="${esc(p.f)}" autocomplete="off">${btn('dty', 'All', 'data-i=""', !p.ty && !p.leg ? 'on' : '')}${TYPES.map(([t]) => btn('dty', t, `data-i="${t}"`, p.ty === t && !p.leg ? 'on' : '')).join('')}${btn('dleg', 'Commanders', '', p.leg ? 'on' : '')}${btn('dfit', 'Only my colors', '', p.fit ? 'on' : '')}</div>
  <p class="dim">${p.leg ? 'Click a legendary creature to make it your commander.' : `${L.length} of ${tot} spare cards. Click one to add it.`}</p>${have.length ? `<p class="zhave">Already in your deck: <b>${have.slice(0, 8).map(esc).join(', ')}${have.length > 8 ? ' …' : ''}</b></p>` : ''}<div class="gr">${L.slice(0, 90).map(x => tile(x, p.leg ? 'dcmd' : 'dadd', { on: p.leg && x === d.cmd, foot: chip(C.rarity(x)) })).join('') || (have.length ? '' : '<p class="dim">Nothing here. Win duels or visit a market to find more cards.</p>')}</div></div>
  <div class="zrt"><div class="cmdr">${tile(d.cmd, 'noop')}<div><small>Commander</small><h3>${esc(d.cmd)}</h3><p class="cur">${cur.map((q, i) => `<span title="Mana value ${i}${i === 7 ? ' or more' : ''}: ${q}"><i style="height:${(q / mx) * 52}px"></i>${i}${i === 7 ? '+' : ''}</span>`).join('')}</p><p>${n} of 100 cards</p>${byHand([d.cmd, ...d.cards.map(x => x[0])]).length ? `<p class="zun" title="You carry out a part of their text yourself, with the tools at the table">Not fully automatic (${byHand([d.cmd, ...d.cards.map(x => x[0])]).length}): ${byHand([d.cmd, ...d.cards.map(x => x[0])]).map(esc).join(', ')}</p>` : ''}</div></div>
  <div class="zls">${TYPES.map(([t]) => { const M = d.cards.filter(x => typeOf(x[0]) === t).sort((a, b) => find(a[0]).cmc - find(b[0]).cmc || a[0].localeCompare(b[0])); const k = M.reduce((a, x) => a + x[1], 0); return M.length || t === 'Lands' ? `<h4>${t} <span>${k}</span></h4>${M.filter(x => !C.isBasic(x[0]) && hit(x[0])).map(([x]) => `<button class="ln${C.within(x, cc) ? '' : ' bad'}" data-a="sh" data-x="drem" data-n="${esc(x)}"><span>${esc(x)}${inkMark(x)}</span><i>${pips(find(x).cost)}</i></button>`).join('')}${t === 'Lands' ? [...cc].map(c => { const b = C.BASIC[c], q = d.cards.find(x => x[0] === b)?.[1] || 0; return `<div class="ln bs"><span>${b}</span>${btn('bas', '−', `data-n="${b}" data-q="-1" aria-label="One ${b} less" ${q ? '' : 'disabled'}`)}<b>${q}</b>${btn('bas', '+', `data-n="${b}" data-q="1" aria-label="One ${b} more"`)}</div>`; }).join('') : ''}` : ''; }).join('')}</div></div></div>`);
}
const basicSet = (n, q) => {
  const d = SV.deck, e = d.cards.find(x => x[0] === n);
  if (e) e[1] = Math.max(0, e[1] + q);
  else if (q > 0) d.cards.push([n, q]);
  d.cards = d.cards.filter(x => x[1] > 0);
};
function fill() {
  const d = SV.deck, c = ci();
  // Keep the first 99 legal nonbasics. Extras stay in the collection.
  d.cards = d.cards.filter(([x]) => x !== d.cmd && !C.isBasic(x) && C.within(x, c)).slice(0, 99);
  const nl = d.cards.filter(x => !find(x[0]).land).map(x => x[0]), have = new Set(d.cards.map(x => x[0]));
  const spare = SV.coll.filter(x => x !== d.cmd && !have.has(x) && !find(x).land && C.within(x, c)).sort((a, b) => C.rarity(b) - C.rarity(a) || find(a).cmc - find(b).cmc);
  while (d.cards.length < 99 && nl.length < 62 && spare.length) {
    const x = spare.shift();
    nl.push(x);
    d.cards.push([x, 1]);
  }
  const n = 99 - d.cards.length;
  if (n > 0) d.cards.push(...C.basics(nl, c, n));
}
// portraits in a panel breathe and blink, too
let faces = [], faceT = 0;
const faceDot = (W, H) => Math.min(4, Math.max(1, Math.floor(Math.min(W, H) / 56)));
function drawFace(x, W, H, L, t, s, star, walk = 0, now = 0) {
  // one size of pixel for everybody in a window; whoever is too large for it is painted smaller, not with finer pixels
  const [l, r, u, d] = figure(L).box, big = faceDot(W, H), huge = TITAN[L.fig] && W > 150, Q = Math.min(QF, Math.floor((huge ? Math.min((W * 1.15) / (l + r), (H * 1.6) / (u + d)) : Math.min((W * 0.94) / (l + r), (H * 0.92) / (u + d))) / big * 20) / 20), k0 = Q * big, im = shot(L, Q, walk, 0, frameOf(L, t, s, walk), now), M = motion(L, t, s, { star, walk, quiet: W < 80 }), tall = im.height * big, foot = (im.height - im.u) * big, low = Math.min(foot, (d + 1) * big); // the room below the feet
  x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false;
  if (star) R0.motes(x, L, t, W / 2, H * 0.97, W / 30, 0);
  // a titan does not fit into the window: its head is up there, and the rest goes on below. Everybody else:
  // whole pixels; the ground point stands a little above the lower edge
  x.drawImage(im, Math.round(W / 2 - (im.l + (r - l) / 2 * Q - M.step * Q) * big), huge ? Math.round(H * 0.05 - (im.u - u * Q + Math.min(M.up, 2) * Q) * big) : Math.round(H - low - Math.max(0, H - (u + d) * k0) * 0.35 - Math.min(M.up, 2) * Q * big - im.u * big), im.width * big, tall);
  if (star) R0.motes(x, L, t, W / 2, H * 0.97, W / 30, 1);
}
function drawFaces() {
  fresh = 0;
  for (const { c, x, L, s, star } of faces) drawFace(x, c.width, c.height, L, clock, s, star);
}
const starOf = f => !!f && (f.tier >= 4 || /^rival/.test(f.id) || !!find(f.cmd)?.leg);
function panel() {
  const e = $('#shp');
  if (!e) return;
  const old = P && e.dataset.k === P.k ? [...e.querySelectorAll('.zbd,.lf,.zls,.pan')].map(q => q.scrollTop) : null;
  e.dataset.k = P?.k || '';
  uiSkin();
  peek(null);
  e.innerHTML = P ? PAN[P.k](P) : '';
  if (old) [...e.querySelectorAll('.zbd,.lf,.zls,.pan')].forEach((q, i) => (q.scrollTop = old[i] || 0));
  faces = [];
  for (const c of e.querySelectorAll('canvas.face')) {
    const x = c.getContext('2d');
    if (c.clientWidth) { c.width = c.clientWidth; c.height = c.clientHeight; } // one dot of the picture is one dot of the screen
    x.imageSmoothingEnabled = false;
    faces.push({ c, x, L: JSON.parse(c.dataset.look), s: C.hash(c.dataset.look), star: 'star' in c.dataset });
  }
  drawFaces();
  for (const c of e.querySelectorAll('canvas.site')) {
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    fitIn(x, R.siteImg(siteOf(c.dataset.s)));
  }
  for (const c of e.querySelectorAll('canvas.ztrail')) drawTrail(c);
  for (const c of e.querySelectorAll('canvas.evi')) {
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    fitIn(x, R0.eventImg(isNaN(c.dataset.k) ? c.dataset.k : +c.dataset.k));
  }
  const m = $('#shmap');
  if (m) drawBig();
}
function peek(n, ev) {
  const e = $('#shv');
  if (!e) return;
  if (!n || !find(n)) return void (e.className = '');
  if (e.dataset.n !== n || !e.className || e.dataset.i !== inkSig(n)) {
    const c = find(n);
    e.dataset.n = n;
    e.dataset.i = inkSig(n);
    e.innerHTML = `<div class="bigc">${tile(n, 'noop')}</div><div class="zds">${SV?.ink ? inkText(n) : ''}${descr(c).slice(0, 7).map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
    e.className = 'on';
  }
  const w = e.offsetWidth, h = e.offsetHeight, x = ev.clientX, y = ev.clientY;
  e.style.left = (x + 26 + w < innerWidth ? x + 26 : Math.max(4, x - w - 26)) + 'px';
  e.style.top = Math.max(6, Math.min(innerHeight - h - 6, y - h / 2)) + 'px';
}

// ---------- what buttons do ----------
Object.assign(D, {
  noop() {},
  title() { save(); toasts = []; open({ k: 'title' }); },
  new() { if (campOn) { useStory(ORDER[0]); C.init(); if (!W0) openWorld(977); } open({ k: 'new', st: 3, lvl: 1, forty: 0, ante: 0 }); },
  cont() {
    if (!load()) return;
    P = SV.pend || null;
    if (SV.duel?.lost) return open({ k: 'rewind' });
    if (SV.duel) return resumeDuel();
    if (camp()?.over && !P) P = { k: 'cend' };
    panel();
    hud(1);
  },
  nlvl(d) { P.lvl = +d.i; panel(); },
  nlife(d) { P.forty = +d.i; panel(); },
  nhard(d) { P.hard = +d.i; panel(); },
  nante(d) { P.ante = +d.i; panel(); },
  nst(d) { P.st = +d.i; panel(); },
  chapter() { open({ k: 'chapter' }); },
  begin() {
    if (saved()?.v === 1 && !P.sure) {
      P.sure = 1;
      const b = $('[data-x=begin]');
      b.textContent = 'Replace the old journey?';
      return;
    }
    LS.del('game3');
    { const o = P; newWorld(o); if (campOn) campStart(o); }
    panel();
    hud(1);
  },
  close,
  fight() { duel({ kind: /rival/.test(P.id) ? 'rival' : 'roam', foes: [P.id], seed: P.seed, ...champDuel(P) }); },
  forbid(d) { if (bon('forbid') && seenCards(P).includes(d.n)) duel({ kind: 'roam', foes: [P.id], seed: P.seed, ban: d.n, ...champDuel(P) }); },
  bribe() { SV.gold -= bribeOf(foeOf(P.id)); toast('The purse changes hands, and the road is yours.'); close(); },
  later() { SV.riv.at = SV.wins + 2; toast('“Then I will find you again.”'); close(); },
  scare() { const g = 8 + ((P.seed || 0) % 8); SV.gold += g; grace = 2; SND.fx('coin'); toast(`They run, and lose ${g} gold on the way.`, 'good'); close(); },
  flee() {
    if (bon('nofly')) { toast('The mark of the hunter burns. You can’t run.', 'bad'); return D.fight(); }
    if (bon('escape') || Math.random() < 0.65 + (bon('sneak') ? 0.15 : 0) + bon('dodge')) { toast('You got away.', 'good'); grace = 4; close(); }
    else { toast('Too slow!', 'bad'); D.fight(); }
  },
  ...MORE.D,
  exit() { leaveMode(); },
  siege() { duel({ kind: 'siege', site: P.s, foes: [garrison(siteOf(P.s)).id] }); },
  last() { if (fateCheck({ k: 'final' })) return; duel({ kind: 'final', foes: [lastNow().id] }); },
  chnext(d) {
    if (d.n) { gain(d.n); toast(`${d.n} joins your collection.`, 'good'); }
    const t = P.then;
    save();
    t ? open(t) : close();
  },
  pick(d) { pickStory(d.i); LS.set('sh.last', d.i); C.init(); openWorld(saved()?.seed || 977); SV = null; open({ k: 'title' }); },
  cure() { const g = 20 * SV.oil; if (!SV.oil || SV.gold < g) return; SV.gold -= g; SV.oil = 0; SND.fx('heal'); toast('The oil runs out of your skin like sweat. You are clean.', 'good'); save(); panel(); hud(1); },
  arena() {
    const s = siteOf(P.s), F = arena(s);
    if (C.check(SV.deck).length) return open({ k: 'nodeck', bad: C.check(SV.deck) });
    SV.gold -= 100;
    (SV.arena ??= {})[s.id] = Math.floor(SV.day / 3);
    duel({ kind: 'arena', site: s.id, foes: F.map(f => f.id) });
  },
  take(d) {
    if (P.second && !P.pick.includes(d.n)) return;
    if (d.n && P.folk) tookFrom(P.folk);
    if (d.n) { gain(d.n); toast(`${d.n} joins your collection.`, 'good'); }
    if (d.g) SV.gold += insteadOf(P);
    if (d.n && P.two) {
      // Taking the first card commits to cards, including after a reload.
      P.two = P.redraw = P.dare = 0;
      P.second = true;
      P.pick = P.pick.filter(n => n !== d.n);
      if (P.pick.length) { save(); hud(1); return panel(); }
    }
    const mid = P.mid;
    SV.pend = null;
    if (camp()?.over) return save(), open({ k: 'cend' });
    if (mid) return save(), open({ k: 'between' });
    close();
  },
  redraw() {
    if (!P.redraw) return;
    const r = C.rng(P.d.seed + 99 + P.again), n = P.pick.length;
    P.pick = C.loot(r, { ci: ci(), n, rar: P.redraw, not: [...SV.coll, ...P.pick] });
    if (!(--P.again > 0)) P.redraw = 0;
    SND.fx('card');
    save();
    panel();
  },
  dare() {
    if (!P.dare) return;
    const f = foeOf(P.d.foes[0]);
    SV.pend = null;
    duel({ kind: 'event', foes: [f.id], life: 10, rare: 1, bonus: 70 * f.tier });
  },
  undo() { const d = SV.duel; if (!d?.lost) return; SV.rew = SV.day; Object.assign(d, { lost: null, seed: (Math.random() * 1e9) | 0 }); SND.fx('magic'); save(); startDuel(); },
  accept() { if (SV.duel?.lost) duelEnd(); },
  bond(d) { SV.bond = d.n; SND.fx('level'); toast(`${d.n} will be there, in the first duel of every day.`, 'good'); close(); },
  bonds() { open({ k: 'bond' }); },
  tab(d) { P.tab = d.i; P.sure = 0; panel(); },
  buy(d) {
    const g = prc(d.n);
    if (owned(d.n) || SV.gold < g) return;
    SND.fx('coin');
    SV.gold -= g;
    gain(d.n);
    (SV.bought[stockKey(siteOf(P.s))] ??= []).push(d.n);
    save();
    panel();
    hud(1);
  },
  item(d) { if (SV.gold < itemPrice(d.i) || has(d.i)) return; SV.gold -= itemPrice(d.i); SND.fx('coin'); getItem(d.i); save(); panel(); hud(1); },
  sell(d) { if (!spares().includes(d.n)) return; SND.fx('coin'); SV.coll = SV.coll.filter(x => x !== d.n); SV.gold += Math.round(C.price(d.n) * sellAt()); save(); panel(); hud(1); },
  food(d) { const n = +d.n, g = n === 60 ? 50 : 20; if (SV.gold < g) return; SV.gold -= g; SV.food += n; save(); panel(); hud(1); },
  rest() { const fee = bon('guest') ? 0 : 10; if (SV.gold < fee) return; SV.gold -= fee; if (!SV.bless?.length || SV.bless[0].n === 'Well Rested') { const n = 3 + bon('guest'); bless({ n: 'Well Rested', x: `+${n} life.`, left: 2, do: { life: n } }); } if (SV.t > 0.28) { SV.day++; newDay(); } SV.t = 0.3; if (SV.held[P.s]) delete SV.held[P.s]; save(); panel(); hud(1); },
  rumor() {
    const s = rumors(siteOf(P.s))[0];
    if (!s || SV.gold < 15) return;
    SV.gold -= 15;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) SV.fog[fogKey(s.x + a * 4, s.y + b * 4)] = 1;
    toast(`Somebody marks ${s.name} on your map. It lies in ${areaName(s.x, s.y)}.`, 'good');
    save(); panel(); hud(1);
  },
  quest(d) { const q = questsOf(siteOf(P.s)).find(q => q.id === d.i); if (!q || SV.quests.some(z => z.id === q.id) || SV.quests.length >= 3 + bon('pack')) return; SV.quests.push(q); save(); panel(); hud(1); },
  drop(d) { SV.quests = SV.quests.filter(q => q.id !== d.i); save(); panel(); hud(1); },
  ride(d) {
    const s = siteOf(d.i);
    if (SV.gold < +d.g) return;
    SV.gold -= +d.g;
    SV.pos = [s.x + 0.5, s.y + 1.2];
    cam = { x: SV.pos[0], y: SV.pos[1] };
    mobs = [];
    reveal();
    SV.t += 0.5;
    if (SV.t >= 1) { SV.t -= 1; SV.day++; newDay(); }
    lastIn = s.id;
    enter(s);
  },
  boon(d) {
    const s = siteOf(P.s);
    if (SV.done[s.id]) return;
    if (SV.oil) SV.oil = 0;
    if (d.i === 'life') { SV.done[s.id] = 1; shard(); return close(); }
    if (d.i === 'bless') { const b = LIGHTS[s.c]; SV.done[s.id] = 1; bless({ n: b[0], x: b[1], left: 3, do: b[2] }); SND.fx('magic'); toast(`${b[0]}: ${b[1]}`, 'good'); return close(); }
    open({ k: 'boon', s: s.id, cards: C.loot(C.rng(C.hash(SV.seed + s.id + 'b')), { ci: ci(), n: 3, rar: C.thin([1, 5, 2, 0.2]), not: SV.coll }) });
  },
  boonc(d) { if (P.s) SV.done[P.s] = 1; SND.fx('magic'); gain(d.n); toast(`${d.n} joins your collection.`, 'good'); close(); },
  deck() { const b = P; open({ k: 'deck', back: b && ['town', 'result', 'nodeck'].includes(b.k) ? (b.k === 'nodeck' ? null : b) : null }); },
  deckx() { P.back ? open(P.back) : close(); save(); },
  map() { Object.assign(MV, { z: 0, x: SV.pos[0], y: SV.pos[1] }); open({ k: 'map' }); },
  mzoom(d) { mapZoom(d.i === 'in' ? 1.5 : 1 / 1.5); },
  journal() { open({ k: 'journal' }); },
  menu() { open({ k: 'menu' }); },
  dty(d) { P.ty = d.i; P.leg = 0; panel(); },
  dleg() { P.leg = P.leg ? 0 : 1; panel(); },
  dfit() { P.fit = P.fit ? 0 : 1; P.leg = 0; panel(); },
  dadd(d) { if (!SV.deck.cards.some(x => x[0] === d.n)) SV.deck.cards.push([d.n, 1]); save(); panel(); },
  drem(d) { SV.deck.cards = SV.deck.cards.filter(x => x[0] !== d.n); save(); panel(); },
  bas(d) { basicSet(d.n, +d.q); save(); panel(); },
  dcmd(d) {
    const o = SV.deck.cmd;
    if (o === d.n) return;
    SV.deck.cards = SV.deck.cards.filter(x => x[0] !== d.n && (!C.isBasic(x[0]) || C.within(x[0], find(d.n).ci)));
    SV.deck.cmd = d.n;
    if (C.within(o, find(d.n).ci)) SV.deck.cards.push([o, 1]);
    P.leg = 0;
    save();
    panel();
  },
  nfill() { fill(); const bad = C.check(SV.deck); if (bad.length) return open({ k: 'nodeck', bad }); toast('Your deck has 100 legal cards again.', 'good'); close(); },
  fill() { fill(); save(); panel(); },
  async exportd() {
    const t = `Commander\n1 ${SV.deck.cmd}\n\nDeck\n` + SV.deck.cards.map(([n, q]) => `${q} ${n}`).join('\n');
    try { await navigator.clipboard.writeText(t); toast('The deck list is on the clipboard.', 'good'); } catch { toast('The browser does not allow copying here.', 'bad'); }
  },
  export() { downloadJourney(SV); },
  duelEnd
});
H.sh = d => { if (d.x !== 'noop') SND.fx('click'); D[d.x]?.(d); };
SND.volume(LS.get('sh.snd', {}) || {});
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => MODE && SND.wake(), true);
document.addEventListener('visibilitychange', () => {
  T0 = performance.now();
  SND.sleep(document.hidden);
});
for (const k of ['mHome', 'setup', 'again', 'fbOpen']) {
  const f0 = H[k];
  H[k] = function () { return MODE ? (k === 'fbOpen' ? undefined : quitDuel()) : f0?.apply(this, arguments); };
}
H.shan = enterMode;
// touch: hold a card to read it, tap to close it again
let hold = 0, ate = 0;
const readCard = n => { peek(n, { clientX: 0, clientY: 0 }); const e = $('#shv'); e.className = 'on zpin'; e.style.left = e.style.top = '0'; };
app.addEventListener('touchstart', e => {
  if (U.view !== 'sh') return;
  clearTimeout(hold);
  ate = 0;
  if ($('#shv')?.className.includes('zpin')) { ate = 1; return peek(null); }
  const n = e.target.closest?.('[data-n]');
  if (n && find(n.dataset.n) && !n.matches('.shb')) hold = setTimeout(() => { ate = 1; readCard(n.dataset.n); }, 380);
}, { passive: true });
for (const t of ['touchmove', 'touchend', 'touchcancel']) app.addEventListener(t, () => clearTimeout(hold), { passive: true });
app.addEventListener('contextmenu', e => { if (U.view === 'sh') e.preventDefault(); });
app.addEventListener('click', e => {
  if (U.view !== 'sh') return;
  if (ate) { ate = 0; e.stopPropagation(); e.preventDefault(); return; }
  const n = e.target.closest?.('[data-x=noop][data-n],.cn[data-n]');
  if (n && matchMedia('(hover:none)').matches) readCard(n.dataset.n);
}, true);
app.addEventListener('mousemove', e => { if (U.view === 'sh') { const n = e.target.closest?.('[data-n]'); peek(n && !n.closest('.zbig,#shv') && !n.matches('.shb') ? n.dataset.n : null, e); } });
app.addEventListener('input', e => {
  if (e.target.id === 'shname') P.name = e.target.value.replace(/[<>&"]/g, '').trim();
  if (e.target.id === 'shvm') SND.volume({ m: e.target.value / 100 });
  if (e.target.id === 'shvf') { SND.volume({ f: e.target.value / 100 }); SND.fx('coin'); }
  if (e.target.id === 'shfl') { P.f = e.target.value; const a = e.target.selectionStart; panel(); const i = $('#shfl'); i.focus(); i.setSelectionRange(a, a); }
});
document.addEventListener('error', e => { if (e.target.classList?.contains('shi')) e.target.remove(); }, true);
addEventListener('keydown', e => {
  if (U.view !== 'sh' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (e.target.matches?.('input')) { if (k === 'escape') e.target.blur(); return; }
  if (!SV || P?.k === 'title' || P?.k === 'new') return;
  const same = { b: 'bag', c: 'deck', m: 'map', j: 'journal', h: 'hero' }[k];
  if (P) {
    if (k === 'escape' || P.k === same) { if (['runes', 'fire', 'town', 'map', 'journal', 'hero', 'bag', 'menu', 'between', 'found', 'held', 'castle', 'ruin', 'vault', 'vclue', 'wjoin', 'stake', 'shrine', 'final', 'back', 'ending', 'chron', 'nodeck', 'stairs', 'well', 'altar', 'floor', 'down'].includes(P.k)) close(); else if (P.k === 'sound') D.sback(); else if (P.k === 'intro') chap() ? D.chapter() : close(); else if (P.k === 'chapter' && !P.pick?.length) D.chnext({}); else if (P.k === 'guard') D.gback(); else if (P.k === 'event' && !P.pot) close(); else if (P.k === 'deck') D.deckx(); }
    return;
  }
  if (same) return D[same]();
  if (k === 'escape') return D.menu();
  if (k === 'f' && fireNow()) return D.fire();
  if (/^(arrow|[wasd]$)/.test(k)) { keys[k] = 1; e.preventDefault(); }
});
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; });
addEventListener('blur', () => { keys = {}; ptr = null; });
app.addEventListener('pointerdown', e => { if (U.view === 'sh' && !P && SV && e.target === cvs) ptr = { x: e.clientX, y: e.clientY }; });
// the big map can be moved and looked at more closely
app.addEventListener('pointerdown', e => { if (e.target.id === 'shmap') { mapDrag = mapDrag || new Map(); mapDrag.set(e.pointerId, e); } });
addEventListener('pointermove', e => {
  const m = mapDrag?.has(e.pointerId) && $('#shmap');
  if (!m) return;
  const old = mapDrag.get(e.pointerId), two = [...mapDrag.values()].find(q => q.pointerId !== e.pointerId), far = q => Math.hypot(q.clientX - two.clientX, q.clientY - two.clientY);
  if (two) mapZoom(far(e) / Math.max(1, far(old)), two); else { MV.x -= (e.clientX - old.clientX) / mapScale(m); MV.y -= (e.clientY - old.clientY) / mapScale(m); drawBig(); }
  mapDrag.set(e.pointerId, e);
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { mapDrag?.delete(e.pointerId); if (!mapDrag?.size) mapDrag = null; });
app.addEventListener('wheel', e => { if (e.target.id === 'shmap') { e.preventDefault(); mapZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e); } }, { passive: false });
addEventListener('pointermove', e => { if (ptr) ptr = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { ptr = null; });
addEventListener('beforeunload', () => { if (U.view === 'sh') save(); });

// ---------- into the page ----------
const step0 = step;
step = function () {
  const r = step0();
  if (MODE && SV?.duel && G?.over) {
    r.main = ['sh', 'Continue', 'data-x="duelEnd"'];
    r.alt = [];
  }
  return r;
};
const render0 = render;
let over_ = null; // the duel whose end has already been shown
// the two ways out of a duel stand first in the menu of the table, with words that say what happens
function wayOut() {
  const a = $('[data-a=mHome]'), b = $('[data-a=pConc]');
  if (a) a.textContent = 'Leave the duel, continue later', a.classList.add('zway'), a.parentElement.prepend(a);
  if (b) b.textContent = U.cc ? 'Really give up? You lose this duel' : 'Give up the duel', b.classList.add('zway'), a ? a.after(b) : b.parentElement.prepend(b);
}
render = function () {
  document.body.classList.toggle('shon', U.view === 'sh');
  document.body.classList.toggle('shmode', !!MODE);
  if (U.view === 'sh') for (const e of document.querySelectorAll('.fxt,.lifl,#hov')) e.className === '' || (e.id ? (e.className = '') : e.remove());
  if (U.view !== 'sh') {
    // the table takes the colors of the region, until the player picks a playmat of their own; the setting itself never changes
    const m = S.mat, swap = MODE && U.view === 'game' && regionMat;
    if (swap) S.mat = regionMat;
    phaseCheck();
    if (MODE) heroSeen(), inkCheck(), gearCheck(), lawCheck();
    // the end of a duel closes whatever was still open, so nothing lies over the way out
    if (MODE && U.view === 'game' && G?.over && over_ !== G) { over_ = G; Object.assign(U, { sel: null, mode: null, dlg: null, more: 0, pl: null, pbd: null, tpin: null, tlog: 0, tstops: 0 }); $('#shph')?.remove(); }
    const x = render0.apply(this, arguments);
    if (swap) S.mat = m;
    if (MODE && U.view === 'game') wayOut();
    if (U.view === 'home' && !$('.mgrid [data-a=shan]')) homeTile();
    allyChip();
    brewChip();
    lawChip();
    inkShine();
    return x;
  }
  $('#shal')?.remove();
  $('#zph')?.remove();
  $('#shph')?.remove();
  const fresh = !$('#shw');
  mount();
  if (fresh) panel();
  run();
};
app.addEventListener('change', e => { if (MODE && e.target.dataset?.c === 'tmat') { regionMat = ''; SV.ownmat = 1; save(); } }, true);
// the entry in the main menu
function homeTile() {
  const l_ = LS.get('sh.last', 'shandalar'), q = l_ === 'camp' ? { id: 'camp', title: CAMPT } : STORIES.find(q => q.id === l_) || STORIES[0], s = saved(q.id), at = $('.mgrid [data-a=mSolo]');
  if (!at) return;
  at.insertAdjacentHTML('afterend', `<button class="mt" data-a="shan"><svg viewBox="0 0 24 24" aria-hidden="true" class="mi"><path d="M3 20V10l2 1V8l2 1V6l2 1v13M15 20V8l2-1v2l2-1v3l2-1v10M9 20V4l3-2 3 2v16M11 20v-4h2v4M2 20h20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg><b>Shandalar</b><span>${s?.v === 1 ? `Continue ${q.title}: ${esc(s.name)}, day ${s.day}.` : 'Five stories in worlds you can walk through: Shandalar, Zendikar, Ravnica, Innistrad and New Phyrexia. Win cards in Commander duels.'}</span></button>`);
}
function enterMode() {
  netOff();
  clearTimeout(timer);
  MODE = 1;
  ownPictures();
  // a journey from the time when Shandalar was a program of its own
  if (!LS.get('sh.world', null)) for (const [a, b] of [['world', 'sh.world'], ['game3', 'sh.game3']]) try { const v = localStorage.getItem('shd.' + a); if (v) localStorage.setItem('ctt.' + b, v); } catch {}
  G = null;
  U = { view: 'sh', sel: null, mode: null, def: 1, picks: [], dlg: null };
  pickStory(LS.get('sh.last', 'shandalar'));
  if (!W0) { C.init(); openWorld(saved()?.seed || 977); }
  P = { k: 'title' };
  scrollTo(0, 0);
  render();
}
function leaveMode() {
  if (SV) save();
  SND.scene(null);
  MODE = 0;
  SV = null;
  W = W0;
  R = R0;
  mobs = [];
  G = null;
  P = null;
  U = U0();
  U.view = 'home';
  render();
}
return { startDuel, gearCheck, lawCheck, panel, homeSum, homeGrow, stageNow, homePlots, leadPicks, FORMS, COMERS, legendsNow, topCards, LAWOF, lawNow, worn, SETS, GEFF, getItem, setCount, gearFig, gearFind, forged, itemIds, boonParts, aids, takeAlly, lords, opts, STONES, HEXES, BREWS, VOWS, vowList, PACTS, pactList, pactIds, TRIAL, YARNS, YARNAT, yarnList, yarnsOpen, GUEST, guestDue, fireNow, nightNo, hexCard, hexBreak, stoneGet, brewGet, stonePick, inkIds, brewIds, flaskMax, oathParts, evOpen, evNo, shot, leaveDun, dunChest, LEGENDS, legOf, planOf, planNow, floorsOf, RUNB, DEEPAT, deepRooms, openDun, dive, deepest() { const d = SV.dun; d.fl = floorsOf(siteOf(d.s)) - 1; d.beat = []; d.key = 0; openDun(); SV.pos = [...W.start]; if (P) close(); grace = 1.5; }, shard, ECHO, echoEv, ECHOAT, MARKS, FAVORS, HERALD, kindDeeds, echoDue, echoStep, SPARKS, CREL, ORDER, sparkGain, relicPicks, keepPicks, campGo, campTier, campLife, stepDue, get campOn() { return campOn; }, LORE, LOREAT, areaAt, HAPS, hapStart, hapsOn, hapKind, hapWay, hapGone, hapOpen, hapZone, hapParts, night, evFresh, EVMAX, saved, get painting() { return [painters() ? painters().length : 0, wantedShots.size, shots.size]; }, CLS, clsNow, clsOpen, clsRank, CHAMPS, champAt, deedsNow, TRIALS, heroParts, canMake, spares, spawn, get mobs() { return mobs; }, get EV() { return EV; }, GIFTS, ATTRS, levelKind, EPICS, epicDue, PERKS, ITEMS, perkIds, insteadOf, repAdd, newDay, evOwn, evNo, bon, bless, power: n => C.power(n), rarity: n => C.rarity(n), get SV() { return SV; }, get P() { return P; }, get W() { return W; }, get W0() { return W0; }, SND, enterDun, evOpen, addXp, levelUp, foeOf, dunFoes, get grace() { return grace; }, set grace(v) { grace = v; }, get mobs() { return mobs; }, C, D, open, close, duel, me, ITEMS, get FOES() { return FOES; }, get LORDS() { return LORDS; }, get ST() { return ST; }, STORIES, useStory, chDone, chSite, WORLD, VAULTS, PHASE, FATES, ENDS, LEARN, fateDue, learnCards, deckOf, enter, lifeFor, FACTIONS, repAdd, repOf, standing, stakes, walkers, walkerCheck, join, restOf, WALK, vaultOffer, vaultStage, stockOf, questsOf };
