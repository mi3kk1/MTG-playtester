// A computer player's effect whose target is gone does nothing instead of picking another creature (CR 608.2b).
// Run from src after the build.
const E = require('../src/engine.js');
const { preList } = require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt', 'utf8'));
let ok = 0;
let bad = 0;
const A = (n, c, x = '') => {
  if (c) return ok++;
  bad++;
  console.log('FAIL', n, x);
};
let g, p, q;
const table = () => {
  E.newGame(['A', 'B', 'C', 'D'].map(name => ({ name, ai: true, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'rnd' });
  g = E.G;
  Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], stack: [], step: 'precombatMain' });
  for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], pool: {} });
  [p, q] = g.players;
};
const put = (k, s = p, z = 'bf') => {
  const i = { id: g.nid++, objectId: g.nid++, k, o: s.i, c: s.i };
  s[z].push(i);
  return i;
};

for (const gone of [false, true]) {
  table();
  const bears = put('Grizzly Bears'), giant = put('Hill Giant'), growth = put('Giant Growth', p, 'hand');
  const fx = E.find('Giant Growth').fx.filter(f => f.tr === 'S').map(f => ({ ...f, tg: bears.id }));
  E.cast(p, growth, { pay: {}, x: 0, fx });
  if (gone) E.move(bears, 'hand');
  while (g.stack.length) E.resolve();
  A('the other creature stays 3/3', E.pow(giant) === 3, E.pow(giant));
  if (!gone) A('the target grows', E.pow(bears) === 5, E.pow(bears));
}
for (const [fx, seat] of [['p,3,3,', 0], ['P,1,T,', 0], ['shc', 0], ['F,C,', 1]]) {
  const f = E.parseFx('S:' + fx);
  for (const gone of [true, false]) {
    table();
    const own = put('Craw Wurm'), other = put('Hill Giant', g.players[seat]), before = JSON.stringify([own, other]);
    E.apply({ ...f, tg: gone ? -1 : other.id }, p, put('Sol Ring', p, 'gy'), undefined, {});
    const same = JSON.stringify([own, other]) === before && !!E.byId(other.id);
    A(`${fx}: ${gone ? 'nothing happens' : 'the target is affected'}`, same === gone);
  }
}
console.log('ok', ok, 'failed', bad);
if (bad) process.exitCode = 1;
