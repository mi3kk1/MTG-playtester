// CR 714: every Saga in the card data is sacrificed in the turn of its final chapter, not a turn later.
const E = require('../src/engine.js'), { preList } = require('./test-decks.js');
const text = require('fs').readFileSync('cards.txt', 'utf8');
E.loadDB(text);
let ok = 0, bad = 0, id = 9e5;
const A = (n, c, x = '') => { if (c) ok++; else { bad++; console.log('FAIL', n, x); } };
E.RND = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
E.newGame([0, 1].map(k => ({ name: 'P' + k, ai: true, sm: false, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'me' });
const g = E.G, [P, Q] = g.players;
const put = (k, o = 0, x = {}) => { const i = { id: id++, k, o, c: o, ...x }; g.players[o].bf.push(i); return i; };
const reset = () => {
  for (const p of g.players) Object.assign(p, { bf: [], hand: [], gy: [], ex: [], tr: [], life: 40, dead: false, pm: {}, lib: Array.from({ length: 40 }, () => ({ id: id++, k: 'Island', o: p.i, c: p.i })) });
  Object.assign(g, { over: null, prompts: [], stack: [], tasks: [], active: 0, mine: 0, turns: g.turns + 1 });
};
const main = p => {
  g.tasks = [{ t: 'firstMain', p }];
  E.advance(1);
  g.tasks = [];
  for (let n = 0; g.stack.length && n < 50; n++) E.resolve();
  E.sba();
};
const chapters = fx => Math.max(...[...fx.matchAll(/(?:^|;)C(\d+)/g)].map(m => +m[1]));
let n = 0;
for (const l of text.split('\n===\n')[0].split('\n')) {
  const [name, , t, , , , , fx = ''] = l.split('\t');
  if (!t?.includes('Saga') || name[0] === '>' || !/(^|;)C1/.test(fx)) continue;
  n++;
  reset();
  const end = chapters(fx), s = put(name, 0, { lo: end - 2 });
  if (end > 2) {
    main(0);
    // some chapters exile or sacrifice something, which can be the Saga itself
    if (!E.byId(s.id)) continue;
    A(name + ' stays before its final chapter', s.lo === end - 1, s.lo);
  } else s.lo = end - 1;
  main(0);
  A(name + ' leaves after its final chapter', !P.bf.some(i => i.id === s.id && !i.f), JSON.stringify(P.bf));
}
A('all Sagas were tried', n > 200, n);

const benalia = lo => { reset(); return put('History of Benalia', 0, { lo }); };
const knights = () => P.bf.filter(i => i.tk || i.tok || E.card(i).n === 'Knight').length;
// Doubling Season: two lore counters at once, both chapters trigger
let s = benalia(0);
put('Doubling Season');
main(0);
A('two counters, two chapters', s.lo === 2 && P.bf.length === 2 + knights() && knights() >= 2, JSON.stringify(P.bf));
// proliferate
s = benalia(1);
E.apply({ tr: 'S', op: 'pr', a: [] }, P, { id: -1, k: 'Flux Channeler', c: 0 }, undefined, {});
A('proliferate adds a lore counter', s.lo === 2 && g.stack.length === 1, s.lo + ' ' + g.stack.length);
// removing counters triggers nothing; the chapter comes again with the next counter
s = benalia(2);
s.lo = 1;
main(0);
A('a chapter repeats after a counter was removed', s.lo === 2 && knights() === 1);
// the final chapter is on the stack: the Saga is still there
s = benalia(2);
g.tasks = [{ t: 'firstMain', p: 0 }];
E.advance(1);
if (g.stack.length) A('it stays while chapter III is on the stack', !!E.byId(s.id));
while (g.stack.length) E.resolve();
E.sba();
A('and goes afterwards', !E.byId(s.id) && P.gy.some(i => i.k === 'History of Benalia'));
// a sacrifice, so it counts for "whenever you sacrifice an enchantment"
s = benalia(2);
put('Narci, Fable Singer');
main(0);
A('its sacrifice is seen by other cards', P.hand.length === 1, P.hand.length);
console.log(`ok ${ok} failed ${bad}`);
process.exitCode = bad ? 1 : 0;
