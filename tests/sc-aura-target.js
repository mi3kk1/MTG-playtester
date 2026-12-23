// CR 601.2c, 608.2b: a computer opponent names what its Aura enchants when it casts it; without that target the Aura fizzles.
const E = require('../src/engine.js'), { preList } = require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt', 'utf8'));
let ok = 0, bad = 0, id = 9e5;
const A = (n, c, x = '') => { if (c) ok++; else { bad++; console.log('FAIL', n, x); } };
E.newGame([0, 1, 2].map(k => ({ name: 'P' + k, ai: true, sm: false, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'me' });
const g = E.G, [P, Q, R] = g.players;
const put = (k, o, z = 'bf') => { const i = { id: id++, objectId: id++, k, o, c: o }; g.players[o][z].push(i); return i; };
const cast = (k, foe) => {
  for (const p of g.players) Object.assign(p, { bf: [], hand: [], gy: [], ex: [], tr: [], pool: { W: 9, G: 9 } });
  Object.assign(g, { prompts: [], stack: [], tasks: [], active: 0, mine: 0, turns: 3 });
  const bear = put('Grizzly Bears', foe);
  E.cast(P, put(k, 0, 'hand'), { pay: {}, x: 0 });
  return bear;
};
const settle = () => { for (let n = 0; g.stack.length && n < 20; n++) E.resolve(); E.sba(); };

for (const [k, foe] of [['Pacifism', 1], ['Rancor', 0]]) {
  const bear = cast(k, foe);
  A(k + ' names its host on the stack', g.stack.at(-1)?.fx?.[0]?.tg === bear.id, JSON.stringify(g.stack));
  put('Craw Wurm', foe); // a better one that comes later is not chosen
  settle();
  A(k + ' enchants that host', P.bf.find(i => i.k === k)?.at === bear.id, JSON.stringify(P.bf));
}
cast('Pacifism', 1);
Q.bf = [];
put('Craw Wurm', 2);
settle();
A('without its target the Aura goes to the graveyard', P.gy.some(i => i.k === 'Pacifism') && !P.bf.some(i => i.k === 'Pacifism'), JSON.stringify([P.gy, P.bf]));
console.log(`ok ${ok} failed ${bad}`);
process.exitCode = bad ? 1 : 0;
