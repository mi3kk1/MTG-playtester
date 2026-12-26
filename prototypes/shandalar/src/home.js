// The town where the journey began grows with whoever set out from it. Five buildings, two steps each, paid with gold. What they bring helps on the road and never at the table.
// At the end of the journey, and at any time before, there is a look back: the way on the map, the great duels, the cards that were always there
const HOUSES = {
  shandalar: { farm: "Orchard", trade: "Guild Hall", forge: "Onakke Smithy", school: "School of Magic", watch: "Beacon" },
  zendikar: { farm: "Hanging Gardens", trade: "Expedition House", forge: "Hook Forge", school: "Hedron Library", watch: "Glider Tower" },
  ravnica: { farm: "Selesnya Courtyard", trade: "Orzhov Counting House", forge: "Boros Armory", school: "Azorius Archive", watch: "Izzet Weather Mast" },
  innistrad: { farm: "Herb Garden", trade: "Market Hall", forge: "Silversmith", school: "Chapel School", watch: "Watch Lantern" },
  phyrexia: { farm: "Clean Spring", trade: "Smugglers’ Cellar", forge: "Goblin Foundry", school: "Hall of Memory", watch: "Listening Post" }
};
const BUILD = {
  farm: { x: ['You find 2 food every morning.', 'You find 4 food every morning.'], do: n => ({ forage: 2 * n }) },
  trade: { x: ['Two more cards for your colors in the market of this town.', 'Four more cards for your colors in the market of this town, and merchants everywhere pay 5 % more.'], do: n => (n > 1 ? { sell: 0.05 } : null) },
  forge: { x: ['The smith of this town works for 15 % less.', 'The smith of this town works for 30 % less.'], do: () => null },
  school: { x: ['Duels give 5 % more experience.', 'Duels give 10 % more experience.'], do: n => ({ xp: 0.05 * n }) },
  watch: { x: ['Your map shows roaming enemies.', 'Your map shows roaming enemies, chests and roadside encounters.'], do: n => (n > 1 ? [{ lens: 1 }, { nose: 1 }] : { lens: 1 }) }
}, BCOST = [120, 320];
const homeLv = k => SV?.town?.[k] || 0, homeSum = () => Object.keys(BUILD).reduce((a, k) => a + homeLv(k), 0);
const STAGE = [0, 2, 5, 8, 10], stageNow = () => STAGE.filter(n => homeSum() >= n).length - 1;
const STAGEN = ['A small town', 'A growing town', 'A proud town', 'A free city', 'A city in songs'];
const STAGEX = [
  'A handful of houses, a well, and people who waved when you left.',
  'There is hammering in the morning. A family from the next valley has moved in, because of you.',
  'The market needs a second street. Children play your duels, and everybody wants to be you.',
  'Nobody here has been afraid of the castles for a while. At the gate stands a guard who knows your first name.',
  'Bards come from far away to see whether it is true. It is.'
];
const homeParts = () => (SV?.town ? Object.keys(BUILD).filter(homeLv).map(k => [{ n: HOUSES[ST.id][k], do: BUILD[k].do(homeLv(k)) }, 1]) : []);
const isHome = s => !!s && s.id === SV.home;
const homeCut = () => (P?.k === 'town' && P.s === SV.home ? 1 - 0.15 * homeLv('forge') : 1);
const homeNo = k => { const n = homeLv(k); return n > 1 ? 'Finished' : n === 1 && lords() < 2 ? 'After two castles have fallen' : SV.gold < BCOST[n] ? '' : null; };
function homeTab() {
  const g = stageNow(), next = STAGE[g + 1];
  return `<div class="zhome"><b>${STAGEN[g]}</b><p>${STAGEX[g]}</p>${pips(homeSum(), 10)}${next ? `<small>${next - homeSum() === 1 ? 'One more step, and the town grows.' : `${next - homeSum()} more steps, and the town grows.`}</small>` : ''}</div>
  ${Object.keys(BUILD).map(k => { const n = homeLv(k), no = homeNo(k); return `<div class="it${n ? ' zon' : ''}">${icon_(k === 'forge' ? 'hammer' : k, { farm: '#d9b84a', trade: '#e0b04a', forge: '#b8c0cc', school: '#b0523a', watch: '#ffcf5a' }[k])}<div><b>${HOUSES[ST.id][k]}</b><span>${BUILD[k].x[Math.max(0, n - 1)]}</span>${n === 1 ? `<small>Extended: ${BUILD[k].x[1]}</small>` : ''}</div>${n > 1 ? `<span>${no}</span>` : `${btn('raise', n ? `Extend for ${BCOST[n]} gold` : `Build for ${BCOST[n]} gold`, `data-i="${k}" ${no == null ? '' : 'disabled'}`)}${no ? `<small>${no}</small>` : ''}`}</div>`; }).join('')}`;
}
// The town starts with a third of its houses. The others come back in the first steps, then it grows outwards.
// Every step brings two houses and something for the yard. The places are always the same, so the town looks the same after loading
function homePlots() {
  if (W0.plots) return W0.plots;
  const s = siteOf(SV.home), N = WORLD.N, r = C.rng(C.hash(SV.seed + 'plots')), L = W0.plots = [], q = new Set(), k = WORLD.B.indexOf(s.c), busy = [...W0.sites, ...(W0.spots || []), ...W0.chests, ...W0.events];
  const old = [];
  for (let b = -10; b <= 11; b++) for (let a = -14; a <= 14; a++) { const i = (s.y + b) * N + s.x + a, c = W0.deco[i] & 31; if (c && c < 17) old.push([i, W0.deco[i], Math.hypot(a, b * 1.4) + r() * 3]); }
  old.sort((a, b) => a[2] - b[2]);
  old.forEach(([i, c], n) => {
    if (n % 3 === 0 || L.length > 23) return;
    const free = [1, -1, N, -N].map(d => W0.ter[i + d]).find(t => ![WORLD.ROCK, WORLD.TREE, WORLD.WATER, WORLD.ROAD, WORLD.BRIDGE].includes(t));
    if (free == null) return;
    W0.deco[i] = 0; W0.ter[i] = free; L.push([i, c]); q.add(i);
  });
  for (let g = 0; g < 900 && L.length < 30; g++) {
    const R_ = 1 + g / 500, a = Math.round((r() - 0.5) * 2 * 8 * R_), b = Math.round((r() - 0.5) * 2 * 6 * R_), x = s.x + a, y = s.y + b, i = y * N + x;
    if ((Math.abs(a) < 4 && b > -6 && b < 2) || (Math.abs(a) < 2 && b > 0) || x < 5 || y < 5 || x > N - 6 || y > N - 6) continue;
    const t = W0.ter[i]; if (t === WORLD.ROAD || t === WORLD.WATER || t === WORLD.BRIDGE || W0.deco[i] || q.has(i)) continue;
    let near = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (W0.deco[i + v * N + u] || q.has(i + v * N + u) || (u * v === 0 && [WORLD.ROAD, WORLD.BRIDGE].includes(W0.ter[i + v * N + u]))) near++;
    if (near || busy.some(z => z !== s && Math.hypot(z.x - x, z.y - y) < 3)) continue;
    q.add(i); L.push([i, (k << 5) | (L.length % 3 === 2 ? 9 + r.int(7) : 1 + r.int(8))]);
  }
  return L;
}
function homeGrow() {
  if (!SV || !W0) return;
  const s = siteOf(SV.home); s.grown = stageNow();
  const [px, py] = SV.pos.map(Math.floor);
  homePlots();
  for (const [i, c] of W0.plots.slice(0, homeSum() * 3)) if (!W0.deco[i] && i !== py * WORLD.N + px) W0.deco[i] = c, W0.ter[i] = WORLD.ROCK;
}
function raise(d) {
  const k = d.i, n = homeLv(k), g0 = stageNow();
  if (P?.k !== 'town' || P.s !== SV.home || !BUILD[k] || homeNo(k) != null) return;
  SV.gold -= BCOST[n]; (SV.town ??= {})[k] = n + 1;
  SND.fx('coin'); toast(`${HOUSES[ST.id][k]}: ${BUILD[k].x[n]}`, 'good');
  const g = stageNow();
  if (g > g0) {
    SND.fx('level'); chron(`${esc(siteOf(SV.home).name)}: ${STAGEN[g]}.`, 'big');
    if (g === 1) brewGet(brewPick(C.rng(SV.seed + 1)));
    if (g === 2) stoneGet(stonePick(C.rng(SV.seed + 2))[0]);
    if (g === 3) { const i = gearFind(C.rng(SV.seed + 3)); if (i) getItem(i), toast(`The town gives you a present: ${ITEMS[i].n}.`, 'good'); else SV.gold += 200; }
    if (g === 4) shard(2);
  }
  homeGrow(); R0 = R = WORLD.renderer(W0); save(); panel(); hud(1);
}

// ---------- what is written down for the look back ----------
function backEnd(res, d, f, rounds, z) {
  if (d.kind === 'arena' || d.picks) return;
  const S_ = (SV.st ??= { cards: {}, nem: {}, row: 0, lord: {} });
  for (const n of z?.played || []) { const c = find(n); if (c && !c.land && owned(c.n)) S_.cards[c.n] = (S_.cards[c.n] || 0) + 1; }
  if (res.win) {
    S_.row = Math.max(S_.row, SV.row || 0);
    if (!d.free && (!S_.fast || rounds < S_.fast[0])) S_.fast = [rounds, f.n];
    if (d.kind === 'castle') S_.lord[f.c] = [SV.deck.cmd, rounds];
  } else if (!res.draw) S_.nem[f.n] = (S_.nem[f.n] || 0) + 1;
}
const trailAdd = s => { const L = (SV.trail ??= []); if (L.at(-1) !== s.id) L.push(s.id); if (L.length > 240) L.splice(1, 1); };
const topCards = n => Object.entries(SV.st?.cards || {}).filter(x => find(x[0]) && x[0] !== SV.deck.cmd).sort((a, b) => b[1] - a[1] || C.rarity(b[0]) - C.rarity(a[0]) || a[0].localeCompare(b[0])).slice(0, n);
function backPage() {
  const S_ = SV.st || { cards: {}, nem: {}, row: 0, lord: {} }, T_ = topCards(4), nem = Object.entries(S_.nem).sort((a, b) => b[1] - a[1])[0], done = LORDS.filter(l => SV.lords[l.c]).sort((a, b) => SV.lords[a.c] - SV.lords[b.c]), G_ = worn(), rel = relicNow();
  const say = [
    S_.row > 1 && `The longest run: ${S_.row} victories in a row.`,
    S_.fast && `The fastest victory: ${esc(S_.fast[1])}, in round ${S_.fast[0]}.`,
    nem && (nem[1] > 1 ? `Nobody has beaten you more often than ${esc(nem[0])}: ${nem[1]} times.` : `${esc(nem[0])} has beaten you once. You have not forgotten it.`),
    homeSum() > 0 && `${esc(siteOf(SV.home).name)}: ${STAGEN[stageNow()]}. You have built there ${homeSum()} of 10 times.`,
    ...fateList().map((q, i) => (answer(i) ? `${q.t}: “${answer(i).b}”` : 0)),
    ...sworn().map(c => `${faction(c)} have sworn you friendship.`)
  ].filter(Boolean);
  return `<h1>The way you have come</h1><header class="chh">${face(hero, 6)}<div><b>${esc(SV.name)}${heroName() ? ` ${heroName()}` : ''}</b><p>Day ${SV.won || SV.day}, level ${SV.lv}, ${SV.wins} victories, ${SV.losses} defeats</p>${G_.length || rel ? `<p class="dim">${[...G_.filter(i => ITEMS[i].slot).map(i => ITEMS[i].n), ...(rel ? [rel.n] : [])].join(', ')}</p>` : ''}</div></header>
  <canvas class="ztrail" width="960" height="460" role="img" aria-label="Your way on the map"></canvas>
  ${done.length ? `<h2>Who has fallen</h2><div class="zfell">${done.map(l => `<div>${face(l.look, 4)}<b>${esc(l.n)}</b><small>Day ${SV.lords[l.c]}${S_.lord[l.c] ? `, with ${esc(S_.lord[l.c][0])}, in round ${S_.lord[l.c][1]}` : ''}</small></div>`).join('')}</div>` : ''}
  ${T_.length ? `<h2>Cards that were always there</h2><div class="gr">${T_.map(([n, k]) => tile(n, 'noop', { foot: k === 1 ? 'Played in one duel' : `Played in ${k} duels` })).join('')}</div>` : ''}
  ${say.length ? `<h2>Worth telling</h2><ul class="how">${say.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}`;
}
// the way on the map: a line through every place, in the order in which you came there
function drawTrail(c) {
  if (!W0 || !R0?.minimap) return;
  const x = c.getContext('2d'), L = (SV.trail || []).map(siteOf).filter(Boolean), P0 = [siteOf(SV.home), ...L], X = P0.map(s => s.x), Y = P0.map(s => s.y), N = WORLD.N, mx = (Math.min(...X) + Math.max(...X)) / 2, my = (Math.min(...Y) + Math.max(...Y)) / 2;
  const w = Math.min(N, Math.max(90, Math.max(...X) - Math.min(...X) + 40, (Math.max(...Y) - Math.min(...Y) + 40) * c.width / c.height)), h = w * c.height / c.width, k = c.width / w, ox = Math.max(0, Math.min(N - w, mx - w / 2)), oy = Math.max(0, Math.min(N - h, my - h / 2)), at = s => [(s.x + 0.5 - ox) * k, (s.y + 0.5 - oy) * k];
  x.imageSmoothingEnabled = false; x.fillStyle = '#14161f'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(R0.minimap(), -ox * k, -oy * k, N * k, N * k); x.fillStyle = '#1a120855'; x.fillRect(0, 0, c.width, c.height);
  x.lineJoin = 'round'; for (const [col, b] of [['#2a1408', 7], ['#ffe08a', 3]]) { x.strokeStyle = col; x.lineWidth = b; x.beginPath(); P0.forEach((s, i) => { const [a, b] = at(s); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }
  for (const s of new Set(P0)) { const [a, b] = at(s), big = s.type !== 'town' || s.id === SV.home, r = big ? 9 : 6; x.fillStyle = '#1b1008'; x.fillRect(a - r, b - r, 2 * r, 2 * r); x.fillStyle = s.id === SV.home ? '#ffffff' : s.type === 'castle' ? '#ff6a4a' : s.type === 'final' ? '#ff5ad1' : s.type === 'town' ? '#ffe9b8' : '#8fd0ff'; x.fillRect(a - r + 3, b - r + 3, 2 * r - 6, 2 * r - 6); }
}
Object.assign(MORE.PAN, { back: p => box('zwide', `${backPage()}<div class="ac">${btn('chronicle', 'Read the chronicle')}${btn('close', 'Close', '', 'p')}</div>`) });
Object.assign(MORE.D, { raise, back() { open({ k: 'back' }); } });
