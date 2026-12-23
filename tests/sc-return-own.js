// "Return a permanent you control to its owner's hand": any permanent, not only a land, and "another" never ~ itself.
const E = require('../src/engine.js'), { preList } = require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt', 'utf8'));
let ok = 0, bad = 0;
const A = (n, c, x = '') => { if (c) ok++; else { bad++; console.log('FAIL', n, x); } };
// a computer player puts the creature onto the battlefield; which cards are in hand afterwards?
function enters(name, ...others) {
  E.newGame([0, 1].map(k => ({ name: 'P' + k, ai: true, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'me' });
  const g = E.G, p = g.players[0];
  Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], stack: [] });
  for (const q of g.players) Object.assign(q, { bf: [], hand: [], gy: [], tr: [] });
  const make = (k, x) => ({ id: g.nid++, objectId: g.nid++, k, o: 0, c: 0, ...x });
  for (const [k, x] of others) p.bf.push(make(k, x));
  const i = make(name);
  p.bf.push(i);
  E.etb(i);
  for (let n = 0; g.stack.length && n < 20; n++) E.resolve();
  return p.hand.map(c => c.k).join();
}
A('a creature goes back when there is no land', enters('Invasive Species', ['Grizzly Bears']) === 'Grizzly Bears');
A('a computer player prefers a land', enters('Kor Skyfisher', ['Grizzly Bears', { tap: 1 }], ['Forest']) === 'Forest');
A('"a permanent" may be the creature itself', enters('Kor Skyfisher') === 'Kor Skyfisher');
A('"another permanent" is never the creature itself', enters('Invasive Species') === '');
const own = E.NAMES.map(n => E.find(n)).filter(c => c.fx.some(f => f.op === 'k' && !f.a[1]));
A('no card uses the form without a filter, which means a land', !own.length, own.map(c => c.n).join(', '));
A('the cards stay automatic', ['Kor Skyfisher', 'Rescue Girl, First Responder', "Shi'ar Soldier", 'Aegis Automaton'].every(n => !E.find(n).un), '');
console.log(`ok ${ok} failed ${bad}`);
process.exitCode = bad ? 1 : 0;
