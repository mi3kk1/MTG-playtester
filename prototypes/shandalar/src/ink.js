// Rune stones, curses and phials. A rune is carved into one card of the collection and works when this card comes into play, once per duel.
// A curse sits on a card in the same way, until enough victories have broken it. Phials are drunk in the middle of a duel.
// All of it changes the table only with functions of the engine (eng, see build.mjs), and only while nothing is waiting there.
// on: 'in' it comes onto the battlefield, or is cast if it is an instant or a sorcery; 'gy' it goes to the graveyard for the first time; 'late' your fifth turn;
//     'open' the first opening hand; 'win' a victory after it has been played
// ok: which cards can carry it. q: 1 for the rarer ones. w: only in this world
const isSpell = c => !!(c.inst || c.sorc);
const live = () => G.players.slice(1).filter(q => !q.dead);
const brute = () => live().flatMap(q => q.bf).filter(i => card(i).cr).sort((a, b) => eng.pow(b) - eng.pow(a))[0];
const bringLand = p => { const i = p.lib.find(c => C.isBasic(c.k)); if (i) { eng.move(i, 'bf', { c: p.i }); const j = p.bf.at(-1); if (j) j.tap = 1; } return !!i; };
const inkTok = (p, t, n = 1) => eng.token(p, tokIx(t), n);
const STONES = {
  growth: { n: 'Rune of Growth', x: 'The creature arrives with two +1/+1 counters.', on: 'in', ok: c => c.cr, fx: (p, i) => eng.put(i, 'p1', 2) },
  coin: { n: 'Rune of Fortune', x: 'You get a Treasure.', on: 'in', fx: p => inkTok(p, TK.treasure) },
  mind: { n: 'Rune of Insight', x: 'You draw a card.', on: 'in', fx: p => eng.draw(p, 1) },
  life: { n: 'Rune of Life', x: 'You gain 5 life.', on: 'in', fx: p => eng.gain(p, 5) },
  thorn: { n: 'Rune of Thorns', x: 'Every opponent loses 3 life.', on: 'in', fx: p => live().forEach(q => eng.hurt(q, 3, 'Rune of Thorns')) },
  frost: { n: 'Rune of Frost', x: 'The strongest creature of your enemies is tapped and gets a stun counter.', on: 'in', fx: () => { const b = brute(); if (b) b.tap = 1, eng.put(b, 'stun', 1); } },
  storm: { n: 'Rune of the Storm', x: 'The creature can attack at once.', on: 'in', ok: c => c.cr, fx: (p, i) => { i.sick = 0; } },
  company: { n: 'Rune of Company', x: 'A 1/1 Soldier comes along.', on: 'in', fx: p => inkTok(p, TK.soldier) },
  farewell: { n: 'Rune of Farewell', x: 'When the card goes to your graveyard for the first time, you draw a card and every opponent loses 2 life.', on: 'gy', fx: p => { live().forEach(q => eng.hurt(q, 2, 'Rune of Farewell')); eng.draw(p, 1); } },
  fame: { n: 'Rune of Renown', x: 'If you win a duel in which you have played the card, you receive 15 gold and 6 experience more.', on: 'win' },
  back: { n: 'Rune of Return', x: 'When the card goes to your graveyard for the first time, it returns to your hand.', on: 'gy', q: 1, fx: (p, i) => eng.move(i, 'hand', { force: 1 }) },
  dawn: { n: 'Rune of Dawn', x: 'In the first duel of every day the card is in your first opening hand.', on: 'open', q: 1 },
  late: { n: 'Rune of Patience', x: 'If the card is still in your library on your fifth turn, it comes to your hand.', on: 'late', q: 1, fx: (p, i) => eng.move(i, 'hand', { force: 1 }) },
  root: { n: 'Rune of Roots', x: 'You put a basic land from your library onto the battlefield tapped.', on: 'in', q: 1, fx: p => bringLand(p) },
  // what only one world knows
  onakke: { n: 'Rune of the Onakke', x: 'You lose 2 life and draw two cards. The dead ogres of Shandalar have never given anything away for free.', on: 'in', q: 1, w: 'shandalar', fx: p => { eng.hurt(p, 2, 'Rune of the Onakke'); eng.draw(p, 2); } },
  wings: { n: 'Rune of Small Wings', x: 'A 1/1 flying Faerie Dragon comes along.', on: 'in', w: 'shandalar', fx: p => inkTok(p, TK.dragon) },
  ally: { n: 'Rune of the Rope', x: 'A 1/1 Kor Ally comes along, and you gain 2 life.', on: 'in', w: 'zendikar', fx: p => { inkTok(p, TK.kor); eng.gain(p, 2); } },
  roil: { n: 'Rune of the Roil', x: 'The land stands up: you put a basic land from your library onto the battlefield tapped, and every opponent loses 1 life.', on: 'in', q: 1, w: 'zendikar', fx: p => { bringLand(p); live().forEach(q => eng.hurt(q, 1, 'Rune of the Roil')); } },
  stamp: { n: 'Stamp of the Guildpact', x: 'A 1/1 Citizen comes along and brings a Clue.', on: 'in', w: 'ravnica', q: 1, fx: p => { inkTok(p, TK.citizen); inkTok(p, TK.clue); } },
  spark: { n: 'Izzet Fuse', x: 'Every opponent loses 2 life, and you get a Treasure. Please keep away from curtains.', on: 'in', w: 'ravnica', q: 1, ok: isSpell, fx: p => { live().forEach(q => eng.hurt(q, 2, 'Izzet Fuse')); inkTok(p, TK.treasure); } },
  moon: { n: 'Rune of the Moon', x: 'In a duel at night a 2/2 Wolf comes along, by day a 1/1 Human.', on: 'in', w: 'innistrad', fx: p => inkTok(p, SV.duel?.dark ? TK.wolf : TK.human) },
  blood: { n: 'Rune of Old Blood', x: 'Every opponent loses 2 life, you gain 2 life, and you get a Blood token.', on: 'in', q: 1, w: 'innistrad', fx: p => { live().forEach(q => eng.hurt(q, 2, 'Rune of Old Blood')); eng.gain(p, 2); inkTok(p, TK.blood); } },
  halo: { n: 'Drop of Halo', x: 'You lose a poison counter and gain 3 life.', on: 'in', w: 'phyrexia', fx: p => { if (p.pm?.poison) p.pm.poison--; eng.gain(p, 3); } },
  sting: { n: 'Rune of the Sting', x: 'Every opponent gets a poison counter.', on: 'in', q: 1, w: 'phyrexia', fx: p => live().forEach(q => eng.putP(q, 'poison', 1)) }
};
// do: works all the time while the card is in the deck. day: every morning
const HEXES = {
  toll: { n: 'Curse of the Toll', x: 'When the card comes into play, you lose 4 life.', on: 'in', fx: p => eng.hurt(p, 4, 'Curse of the Toll') },
  envy: { n: 'Curse of Envy', x: 'When the card comes into play, every opponent draws a card.', on: 'in', fx: () => live().forEach(q => eng.draw(q, 1)) },
  rust: { n: 'Curse of Rust', x: 'When the card comes into play, one of your lands returns to your hand.', on: 'in', fx: p => { const i = p.bf.find(c => C.isBasic(c.k) && c.tap) || p.bf.find(c => C.isBasic(c.k)); if (i) eng.move(i, 'hand', { force: 1 }); } },
  beacon: { n: 'Curse of the Beacon', x: 'As long as the card is in your deck, enemies begin with 3 more life.', do: { foe: -3 } },
  weight: { n: 'Curse of Lead', x: 'As long as the card is in your deck, you begin with 3 less life.', do: { life: -3 } },
  hunger: { n: 'Curse of Hunger', x: 'As long as the card is in your deck, it eats 6 of your food every morning.', day: () => { SV.food = Math.max(0, SV.food - 6); } },
  fickle: { n: 'Curse of the Fickle Heart', x: 'When the card comes into play, every opponent gains 5 life.', on: 'in', w: 'shandalar', fx: () => live().forEach(q => eng.gain(q, 5)) },
  chalk: { n: 'Curse of Chalk', x: 'When the card comes into play, every opponent gets a 1/1 Eldrazi Scion.', on: 'in', w: 'zendikar', fx: () => live().forEach(q => inkTok(q, TK.scion)) },
  fine: { n: 'Curse of the Fine Print', x: 'As long as the card is in your deck, the Orzhov collect 12 gold every morning.', w: 'ravnica', day: () => { SV.gold = Math.max(0, SV.gold - 12); } },
  howl: { n: 'Curse of the Howl', x: 'As long as the card is in your deck, enemies begin with 6 more life in duels at night.', w: 'innistrad', do: { foe: -6, if: 'night' } },
  drip: { n: 'Curse of the Drip', x: 'When the card comes into play, you get a poison counter.', on: 'in', w: 'phyrexia', fx: p => eng.putP(p, 'poison', 1) }
};
const HEXWINS = 3; // so many victories after playing the card break its curse
const inkIds = (L, q) => Object.keys(L).filter(k => (!L[k].w || L[k].w === ST.id) && (q == null || !!L[k].q === !!q));
const inkOf = n => SV?.ink?.[n] || null, inkDef = n => { const e = inkOf(n); return e && (HEXES[e.r] || STONES[e.r]); };
const inkIn = n => SV.deck.cmd === n || SV.deck.cards.some(x => x[0] === n);
const stones = () => Object.entries(SV.stones || {}).filter(x => x[1] > 0), stoneN = () => stones().reduce((a, x) => a + x[1], 0);
const inkFits = (k, n) => { const c = find(n); return !!c && !c.land && !inkOf(n) && (STONES[k].ok ? STONES[k].ok(c) : 1); };
const hexed = () => Object.keys(SV.ink || {}).filter(n => HEXES[SV.ink[n].r]);
// parts for boonParts: curses that weigh on everything
const inkParts = () => hexed().filter(inkIn).map(n => HEXES[SV.ink[n].r]).filter(h => h.do).map(h => [h, 1]);
// a stone: one in four is of the rarer kind
function stonePick(r, n = 1, q = null) {
  const L = [];
  for (let g = 0; g < 60 && L.length < n; g++) { const k = r.pick(inkIds(STONES, q ?? (r() < 0.25 ? 1 : 0))); if (!L.includes(k)) L.push(k); }
  return L;
}
const stoneGet = k => { (SV.stones ??= {})[k] = (SV.stones[k] || 0) + 1; toast(`A rune stone: ${STONES[k].n}. ${STONES[k].x}`, 'good'); };
function hexCard(n, r, k) {
  gain(n);
  (SV.ink ??= {})[n] = { r: k || r.pick(inkIds(HEXES)), w: 0 };
}
// the curse breaks, and a rune stays
function hexBreak(n) {
  const r = C.rng(C.hash(SV.seed + n)), L = inkIds(STONES).filter(k => !STONES[k].ok || STONES[k].ok(find(n))), old = HEXES[SV.ink[n].r].n, k = r.pick(L);
  SV.ink[n] = { r: k };
  return `The ${old} on ${n} is broken. In its place glows the ${STONES[k].n}.`;
}
const inkMorning = () => { for (const n of hexed()) if (inkIn(n)) HEXES[SV.ink[n].r].day?.(); };
const inkSig = n => { const e = SV && inkOf(n); return e ? e.r + (e.w || 0) : ''; };
const inkMark = n => { const e = inkOf(n); return e ? `<i class="zink${HEXES[e.r] ? ' hx' : ''}" title="${esc(inkDef(n).n)}: ${esc(inkDef(n).x)}"></i>` : ''; };
const inkText = n => { const e = inkOf(n), d = inkDef(n); return e ? `<p class="zinkt${HEXES[e.r] ? ' hx' : ''}"><b>${d.n}</b> ${d.x}${HEXES[e.r] ? ` It breaks after ${HEXWINS - (e.w || 0)} more victories in which you have played the card.` : ''}</p>` : ''; };

// ---------- at the table ----------
const calm_ = () => !G.prompts.length && !G.stack.length && !G.cb && !U.mode && !U.dlg && !U.run && G.turns > 0 && G.active >= 0 && !G.fault && !G.players.some(q => q.tr.length);
let inkT = 0;
// Something of ours happens at the table. One step back also takes back what came before it: nobody can stop halfway
function tableDo(f, say) {
  act(() => { f(); return true; });
  undo.pop();
  if (say) PLUS.toast(say);
}
function inkOpen(p, w) {
  if (!w.first) return;
  for (const [n, e] of Object.entries(SV.ink || {})) if (e.r === 'dawn') {
    const j = p.lib.findIndex(c => c.k === n); if (j < 0) continue;
    const a = Math.max(0, p.hand.findIndex(c => !find(c.k)?.land && SV.ink[c.k]?.r !== 'dawn'));
    [p.hand[a], p.lib[j]] = [p.lib[j], p.hand[a]];
  }
}
// looked at before every picture of the table
function inkCheck() {
  if (!MODE || U.view !== 'game' || !G || G.over || !SV?.duel) return;
  const p = G.players[0], done = (G.shR ??= {}), was = (G.shC ??= {}), at = G.shN ?? 0;
  for (const l of G.log) if (l.n > at) { const m = /^You cast (.+?)(?: \(X=\d+\))?(?: for .*)?\.$/.exec(l.s); if (m) was[m[1]] = 1; }
  G.shN = G.lc || 0;
  let go_ = null;
  for (const n of Object.keys(SV.ink || {})) {
    const e = SV.ink[n], d = inkDef(n), c = find(n), on = p.bf.find(i => i.k === n && i.o === 0);
    if (on) was[c.n] = 1;
    if (done[n] || !d?.fx) continue;
    const i = d.on === 'gy' ? p.gy.find(i => i.k === n) : d.on === 'late' ? G.turns > 4 * G.players.length && G.active === 0 && p.lib.find(i => i.k === n) : isSpell(c) ? was[c.n] && {} : on;
    if (d.on === 'late' && G.turns > 5 * G.players.length) continue;
    if (i) { go_ = [n, d, i]; break; }
  }
  if (!go_ || p.dead || !calm_() || inkT) return;
  const id = G.nid;
  inkT = setTimeout(() => {
    inkT = 0;
    if (U.view !== 'game' || !G || G.over || G.nid !== id || !calm_() || G.shR?.[go_[0]]) return U.view === 'game' && G && !G.over && render();
    const [n, d, i] = go_, x = i.id != null ? where(i.id)?.c : i;
    if (!x) return;
    tableDo(() => { G.shR[n] = 1; log(0, `${d.n} on ${n}: ${d.x}`, HEXES[SV.ink[n].r] ? 'bad' : 'good'); d.fx(G.players[0], x); }, `${d.n}: ${d.x}`);
    SND.fx(HEXES[SV.ink[n].r] ? 'alert' : 'magic');
  }, 0);
}
// cards with a rune shine on the table, too
function inkShine() {
  if (!MODE || U.view !== 'game' || !G || !SV?.ink) return;
  const p = G.players[0];
  for (const z of ['hand', 'bf', 'cmd']) for (const i of p[z]) if (i.k && SV.ink[i.k]) for (const e of document.querySelectorAll(`#app [data-id="${i.id}"]`)) e.classList.add('zinked', HEXES[SV.ink[i.k].r] ? 'zhexed' : 'zruned');
}
// what the table still knows at the end of a duel: phials that are empty now, and which cards were played
const inkSnap = () => ({ used: G.shU || [], played: Object.keys(G.shC || {}) });

// ---------- phials ----------
const BREWS = {
  heal: { n: 'Healing Draught', x: 'You gain 9 life.', c: '#e0475a', fx: p => eng.gain(p, 9) },
  fire: { n: 'Liquid Fire', x: 'Every opponent loses 6 life.', c: '#ff8a2e', fx: () => live().forEach(q => eng.hurt(q, 6, 'Liquid Fire')) },
  mana: { n: 'Mana in a Bottle', x: 'You get two Treasures.', c: '#ffd25a', fx: p => inkTok(p, TK.treasure, 2) },
  wit: { n: 'Draught of Clarity', x: 'You draw two cards.', c: '#5cb8ff', fx: p => eng.draw(p, 2) },
  smoke: { n: 'Smoke Bottle', x: 'All creatures of your enemies are tapped. The way is free.', c: '#9aa3b5', fx: () => live().forEach(q => q.bf.forEach(i => { if (card(i).cr) i.tap = 1; })) },
  cold: { n: 'Bottled Winter', x: 'The strongest creature of your enemies is tapped and gets two stun counters.', c: '#bfeaff', can: () => !!brute(), fx: () => { const b = brute(); b.tap = 1; eng.put(b, 'stun', 2); } },
  giant: { n: 'Growth Tonic', x: 'Each of your creatures gets a +1/+1 counter.', c: '#7fd05a', can: () => G.players[0].bf.some(i => card(i).cr), fx: p => p.bf.filter(i => card(i).cr).forEach(i => eng.put(i, 'p1', 1)) },
  golem: { n: 'Golem in a Jar', x: 'A 3/3 Golem steps out, a little bent.', c: '#b08a5a', fx: p => inkTok(p, TK.golem) },
  soil: { n: 'Rich Soil', x: 'You put two basic lands from your library onto the battlefield tapped.', c: '#8a6a3a', fx: p => { bringLand(p); bringLand(p); } },
  soul: { n: 'Smelling Salts', x: 'The last creature in your graveyard returns to your hand.', c: '#e8e4d0', can: () => G.players[0].gy.some(i => card(i).cr), fx: p => eng.move(p.gy.filter(i => card(i).cr).at(-1), 'hand', { force: 1 }) },
  fae: { n: 'Faerie Wine', x: 'Two 1/1 flying Faerie Dragons come to taste it.', c: '#c88aff', w: 'shandalar', fx: p => inkTok(p, TK.dragon, 2) },
  roil: { n: 'Bottled Roil', x: 'A 3/1 Elemental with trample and haste breaks the glass by itself.', c: '#3fd0a0', w: 'zendikar', fx: p => inkTok(p, TK.elemental) },
  mizzium: { n: 'Unlabeled Izzet Flask', x: 'Nobody knows, not even the Izzet: 10 life for you, 8 less for every opponent, or three cards.', c: '#ff5a3a', w: 'ravnica', fx: p => { const z = C.rng(G.nid + G.turns)(); z < 0.34 ? eng.gain(p, 10) : z < 0.67 ? live().forEach(q => eng.hurt(q, 8, 'Izzet')) : eng.draw(p, 3); } },
  holy: { n: 'Blessed Water', x: 'You gain 4 life, and a 1/1 flying Spirit watches over you.', c: '#f3ecc0', w: 'innistrad', fx: p => { eng.gain(p, 4); inkTok(p, TK.spirit); } },
  halo: { n: 'Vial of Halo', x: 'You lose all of your poison counters and gain 4 life.', c: '#ffe9f4', w: 'phyrexia', fx: p => { if (p.pm?.poison) p.pm.poison = 0; eng.gain(p, 4); } }
};
const brewIds = () => Object.keys(BREWS).filter(k => !BREWS[k].w || BREWS[k].w === ST.id), flaskMax = () => 3 + bon('flasks');
const brewPick = r => { const L = brewIds(), N = L.filter(k => !SV.flask?.includes(k)); return r.pick(N.length ? N : L); };
const brewIcon = k => `<svg class="zbr" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v2h-1v5l5 9a3 3 0 0 1-2.6 4.4H7.6A3 3 0 0 1 5 18l5-9V4H9z" fill="#dfe9f5" fill-opacity=".25" stroke="#dfe9f5" stroke-width="1.4"/><path d="M8.6 14h6.8l2.2 4a1.8 1.8 0 0 1-1.6 2.7H8A1.8 1.8 0 0 1 6.4 18z" fill="${BREWS[k].c}"/></svg>`;
function brewGet(k) {
  SV.flask ??= [];
  if (SV.flask.length >= flaskMax()) { SV.gold += 25; toast(`Your belt is full. You sell the phial “${BREWS[k].n}” for 25 gold.`); return false; }
  SV.flask.push(k);
  toast(`A phial: ${BREWS[k].n}. ${BREWS[k].x}`, 'good');
  return true;
}
let beltOpen = 0;
const brewsLeft = () => (SV.flask || []).map((k, i) => [k, i]).filter(([, i]) => !G.shU?.includes(i));
const brewNow = () => G.active === 0 && G.mine && calm_() && G.shV !== G.turns;
// the belt over the table, beside the friend from another world
function brewChip() {
  const on = MODE && U.view === 'game' && G && !G.over && SV?.duel && G.turns > 0, L = on ? brewsLeft() : [], old = $('#zph');
  if (!L.length) { beltOpen = 0; return old?.remove(); }
  const now = brewNow(), e = old || document.createElement('div'), why = G.shV === G.turns ? 'One phial per turn' : 'In your own main phase, while nothing else is going on';
  e.id = 'zph';
  e.className = now ? 'on' : '';
  const h = `<button data-a="sh" data-x="belt" aria-expanded="${!!beltOpen}" title="Phials">${brewIcon(L[0][0])}<b>${L.length}</b></button>${beltOpen ? `<div>${L.map(([k, i]) => `<button data-a="sh" data-x="sip" data-i="${i}" ${now && (!BREWS[k].can || BREWS[k].can()) ? '' : 'disabled'}>${brewIcon(k)}<span><b>${BREWS[k].n}</b><small>${BREWS[k].x}</small></span></button>`).join('')}${now ? '' : `<p>${why}.</p>`}</div>` : ''}`;
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  if (!old) document.body.append(e);
  const a = $('#shal')?.getBoundingClientRect(), slim = innerWidth <= 1150;
  e.style.left = (slim ? 6 : a ? a.right + 8 : 436) + 'px';
  e.style.top = slim ? (a ? a.bottom + 6 + 'px' : '46%') : '5px';
}
const beltRow = () => { const L = SV.flask || []; return `<h2>Phials</h2>${L.map((k, i) => `<div class="it">${brewIcon(k)}<div><b>${BREWS[k].n}</b><span>${BREWS[k].x}</span></div>${btn('pour', 'Pour it out', `data-i="${i}"`)}</div>`).join('') || '<p class="dim">Your belt is empty.</p>'}<p class="dim">You can carry ${flaskMax()}. In a duel you may drink one per turn, in your main phase.</p>`; };

// the belt and the friend lie beside the page of the table, so their clicks have to be picked up here
document.addEventListener('click', e => { const b = e.target.closest?.('#zph [data-x],#shal [data-x]'); if (b && !b.disabled) { SND.fx('click'); D[b.dataset.x]?.(b.dataset); } else if (beltOpen && !e.target.closest?.('#zph')) { beltOpen = 0; if (U.view === 'game') brewChip(); } });

// ---------- after a duel ----------
function inkEnd(res, z, d, f) {
  if (d.kind === 'arena') { if (z?.used.length) SV.flask = SV.flask.filter((_, i) => !z.used.includes(i)); return; }
  if (z?.used.length) SV.flask = SV.flask.filter((_, i) => !z.used.includes(i));
  if (!res.win) return;
  const L = (res.hero ??= []), r = C.rng(d.seed + 41);
  for (const n of Object.keys(SV.ink || {})) {
    if (!z?.played.includes(find(n)?.n)) continue;
    const e = SV.ink[n];
    if (e.r === 'fame' && !d.free) { SV.gold += 15; addXp(6); L.push(`${n} makes your name known: 15 gold and 6 experience more.`); }
    if (HEXES[e.r]) { e.w = (e.w || 0) + 1; L.push(e.w >= HEXWINS ? hexBreak(n) : `The ${HEXES[e.r].n} on ${n} gets weaker. ${HEXWINS - e.w} more ${HEXWINS - e.w === 1 ? 'victory' : 'victories'}.`); }
  }
  if (d.free) return;
  if (d.kind === 'ruin' || d.kind === 'castle' || f.tier === 5 || (f.tier === 3 && r() < 0.22)) { const [k] = stonePick(r, 1, d.kind === 'castle' ? 1 : null); stoneGet(k); L.push(`Among their things you find a rune stone: ${STONES[k].n}.`); }
  else if (r() < (f.tier > 1 ? 0.24 : 0.14)) { const k = brewPick(r); if (brewGet(k)) L.push(`They leave a phial behind: ${BREWS[k].n}.`); }
}

// ---------- where runes are carved ----------
const stoneOffer = s => { const r = C.rng(C.hash(SV.seed + stockKey(s) + 'st')); return { k: stonePick(r)[0], b: r.pick(brewIds()) }; };
const stonePrice = k => Math.round((STONES[k].q ? 170 : 110) * (1 - Math.min(0.4, bon('price'))) * homeCut());
const smithRow = s => { const { k } = stoneOffer(s), g = stonePrice(k), sold = SV.bought[stockKey(s)]?.includes('stone'); return `<div class="it"><i class="zink big"></i><div><b>${STONES[k].n}</b><span>${STONES[k].x} You carve it into one card of your choice.</span></div>${sold ? '<span>Bought</span>' : btn('stonebuy', `Buy for ${g} gold`, SV.gold < g ? 'disabled' : '')}</div>${stoneN() || Object.keys(SV.ink || {}).length ? `<p>${btn('runes', `Runes and curses${stoneN() ? ` (${stoneN()} to carve)` : ''}`)}</p>` : ''}`; };
const brewRow = s => { const { b } = stoneOffer(s), g = Math.round(35 * (1 - Math.min(0.4, bon('price')))), sold = SV.bought[stockKey(s)]?.includes('phial'); return `<div class="it">${brewIcon(b)}<div><b>${BREWS[b].n}</b><span>A phial for one duel. ${BREWS[b].x}</span></div>${sold ? '<span>Bought</span>' : btn('phialbuy', `Buy for ${g} gold`, `data-g="${g}" ${SV.gold < g || (SV.flask || []).length >= flaskMax() ? 'disabled' : ''}`)}</div>`; };
const hexPrice = 90, CHISEL = 30;
Object.assign(MORE.PAN, {
  runes: p => {
    const S_ = stones(), k = p.r && SV.stones[p.r] > 0 ? p.r : null, all = [SV.deck.cmd, ...SV.deck.cards.map(x => x[0]).filter(n => !C.isBasic(n))], L = k ? all.filter(n => inkFits(k, n)) : [], I = Object.keys(SV.ink || {});
    return box('zwide', `<h1>Runes and curses</h1><p>A rune belongs to one card and works once per duel. Every card can carry one.</p>${S_.length ? `<h2>Stones to carve</h2><div class="zstn">${S_.map(([s, n]) => btn('rpick', `<i class="zink big"></i><span><b>${STONES[s].n}${n > 1 ? ` × ${n}` : ''}</b><small>${STONES[s].x}</small></span>`, `data-i="${s}" aria-pressed="${k === s}"`, k === s ? 'on' : '')).join('')}</div>` : '<p class="dim">You have no rune stones. Strong enemies, guardians of ruins, workshops and some strangers have them.</p>'}
    ${k ? `<h2>Which card shall carry it?</h2><div class="gr">${L.map(n => tile(n, 'carve')).join('') || '<p class="dim">No card in your deck can carry this rune.</p>'}</div>` : ''}
    ${I.length ? `<h2>Cards with a sign</h2>${I.map(n => { const e = SV.ink[n], h = HEXES[e.r], d = inkDef(n); return `<div class="it"><i class="zink big${h ? ' hx' : ''}"></i><div><b><span class="cn" data-n="${esc(n)}">${esc(n)}</span>: ${d.n}</b><span>${d.x}${h ? ` ${HEXWINS - (e.w || 0)} more ${HEXWINS - (e.w || 0) === 1 ? 'victory' : 'victories'} after playing it, and the curse breaks.` : ''}${inkIn(n) ? '' : ' Not in this deck.'}</span></div>${h ? btn('unhex', `Lift it for ${hexPrice} gold`, `data-n="${esc(n)}" ${SV.gold < hexPrice ? 'disabled' : ''}`) : btn('chisel', `Chisel off for ${CHISEL} gold`, `data-n="${esc(n)}" ${SV.gold < CHISEL ? 'disabled' : ''}`)}</div>`; }).join('')}` : ''}<div class="ac">${btn('rback', 'Done', '', 'p')}</div>`);
  }
});
Object.assign(MORE.D, {
  belt() { beltOpen = !beltOpen; brewChip(); },
  sip(d) {
    const i = +d.i, b = BREWS[SV.flask?.[i]];
    if (!b || G.shU?.includes(i) || !brewNow() || (b.can && !b.can())) return;
    beltOpen = 0;
    act(() => { (G.shU ??= []).push(i); G.shV = G.turns; log(0, `You drink: ${b.n}. ${b.x}`, 'good'); b.fx(G.players[0]); return true; });
    PLUS.toast(`${b.n}. ${b.x}`);
    SND.fx('heal');
  },
  pour(d) { SV.flask.splice(+d.i, 1); SND.fx('card'); save(); panel(); },
  runes() { const b = P; open({ k: 'runes', r: stones()[0]?.[0], back: b && b.k !== 'runes' && ['town', 'hero', 'deck'].includes(b.k) ? b : null }); },
  rback() { P.back ? open(P.back) : close(); save(); },
  rpick(d) { P.r = d.i; panel(); },
  carve(d) {
    const k = P.r;
    if (!(SV.stones?.[k] > 0) || !inkFits(k, d.n)) return;
    if (!--SV.stones[k]) delete SV.stones[k];
    (SV.ink ??= {})[d.n] = { r: k };
    SND.fx('magic');
    toast(`${d.n} now carries the ${STONES[k].n}.`, 'good');
    P.r = stones()[0]?.[0];
    save(); panel(); hud(1);
  },
  chisel(d) { const e = inkOf(d.n); if (!e || HEXES[e.r] || SV.gold < CHISEL) return; SV.gold -= CHISEL; delete SV.ink[d.n]; (SV.stones ??= {})[e.r] = (SV.stones[e.r] || 0) + 1; SND.fx('card'); save(); panel(); hud(1); },
  unhex(d) { const e = inkOf(d.n); if (!e || !HEXES[e.r] || SV.gold < hexPrice) return; SV.gold -= hexPrice; delete SV.ink[d.n]; SND.fx('heal'); toast(`The curse on ${d.n} is lifted.`, 'good'); save(); panel(); hud(1); },
  stonebuy() { const s = siteOf(P.s), { k } = stoneOffer(s), g = stonePrice(k), B = (SV.bought[stockKey(s)] ??= []); if (SV.gold < g || B.includes('stone')) return; SV.gold -= g; B.push('stone'); stoneGet(k); SND.fx('coin'); save(); panel(); hud(1); },
  phialbuy(d) { const s = siteOf(P.s), { b } = stoneOffer(s), B = (SV.bought[stockKey(s)] ??= []); if (SV.gold < +d.g || B.includes('phial') || (SV.flask || []).length >= flaskMax()) return; SV.gold -= +d.g; B.push('phial'); brewGet(b); SND.fx('coin'); save(); panel(); hud(1); }
});
