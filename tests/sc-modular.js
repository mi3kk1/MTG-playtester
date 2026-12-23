// Modular (CR 702.43): the counters go on an artifact creature, never on an artifact that isn't a creature.
const E = require('../src/engine.js'), { preList } = require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt', 'utf8'));
let ok = 0, bad = 0;
const A = (n, c, x = '') => { if (c) ok++; else { bad++; console.log('FAIL', n, x); } };
function dies(...others) {
  E.newGame([0, 1].map(k => ({ name: 'P' + k, ai: true, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'me' });
  const g = E.G, p = g.players[0];
  Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], stack: [] });
  for (const q of g.players) Object.assign(q, { bf: [], hand: [], gy: [], tr: [] });
  const put = (k, x = {}) => { const i = { id: g.nid++, objectId: g.nid++, k, o: 0, c: 0, ...x }; p.bf.push(i); return i; };
  const worker = put('Arcbound Worker', { p1: 1 }), L = others.map(k => put(k));
  E.move(worker, 'gy');
  for (let n = 0; g.stack.length && n < 20; n++) E.resolve();
  return L.map(i => i.p1 || 0);
}
A('the artifact creature gets the counter', String(dies('The Great Henge', 'Memnite')) === '0,1');
A('no artifact creature: nothing happens', String(dies('The Great Henge', 'Grizzly Bears')) === '0,0');
const loose = E.NAMES.filter(n => E.find(n).fx.some(f => f.op === 'P' && f.a[0] === 'tc' && f.a[2] === 'Artifact'));
A('every modular card asks for a creature', !loose.length, loose.join(', '));
console.log(`ok ${ok} failed ${bad}`);
process.exitCode = bad ? 1 : 0;
