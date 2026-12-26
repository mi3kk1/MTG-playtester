// Every story, many seeds: all places exist and can be reached. node test/world.test.js
const { STORIES } = require('./load.cjs'), { makeCards } = require('../src/cards.js'), C = makeCards({ find: () => null, NAMES: [] }), W = require('../src/world.js').makeWorld(C.rng, require('../src/atlas.js').ATLAS);
let bad = 0; const F = (...a) => { bad++; console.log(...a); };
for (const q of STORIES) {
  W.theme(q.theme); let ch = 99, land = 0;
  for (let s = 1; s <= 25; s++) {
    const w = W.generate(s * 977), n = {};
    for (const x of w.sites) { n[x.type] = (n[x.type] || 0) + 1; if (!w.reach[x.y * W.N + x.x]) F(q.id, s, 'unreachable', x); }
    if (w.marks.length !== w.areas.length || w.marks.some(m => !w.reach[m.y * W.N + m.x])) F(q.id, s, 'marks', w.areas.filter((_, a) => !w.marks.some(m => m.a === a)).join());
    if (n.town !== 21 || n.castle !== 5 || n.ruin !== 10 || n.shrine !== 5 || n.vault !== 5 || w.chests.length < 30 || w.spots.length < 36) F(q.id, s, n, w.chests.length, w.spots.length);
    { const T = w.sites.filter(x => x.type === 'town'); for (const a of T.slice(0, 5)) for (const b of T) if (a !== b && W.route(w, a, b).length < 5) F(q.id, s, 'no way', a.name, b.name); }
    for (const c of q.ch) if (c.goal.name && !w.sites.some(x => x.name === c.goal.name && x.c === c.goal.town)) F(q.id, s, 'missing', c.goal.name);
    for (const c of 'WUBRG') if (!w.sites.some(x => x.type === 'town' && x.c === c)) F(q.id, s, 'no town', c);
    ch = Math.min(ch, w.chests.length); land += w.ter.filter(t => t !== 1).length / W.N / W.N / 25;
  }
  console.log(q.id, 'chests >=', ch, 'land', (land * 100).toFixed(0) + ' %');
}
console.log('bad', bad);
if (bad) process.exitCode = 1;
// every starting commander has exactly one deck, plays by itself and is nobody's enemy in that story
{
  const L = require('./load.cjs'), seen = {}, bad = [];
  for (const s of L.STORIES) {
    const foes = new Set([...s.foes, ...s.lords, ...s.lasts, s.rival].map(f => f.cmd));
    for (const [c] of s.starters) { if (seen[c]) bad.push(c + ' twice: ' + seen[c] + ', ' + s.id); if (foes.has(c)) bad.push(c + ' is an enemy in ' + s.id); seen[c] = s.id; }
  }
  console.log('starting commanders', Object.keys(seen).length, 'bad', bad.length, bad.join('; '));
  if (bad.length) process.exitCode = 1;
}
