// Exercise the prototype functions without a table, browser or card database.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(__dirname + '/../src/' + name + '.js', 'utf8');
const game = source('game'), more = source('more'), oaths = source('oaths');
function fn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name);
  return src.slice(start, src.indexOf('\n}', start) + 2);
}

const data = new Map(), downloads = [];
const ctx = {
  campOn: true, ST: { id: 'zendikar' }, ORDER: ['zendikar', 'ravnica'],
  STORIES: [{ id: 'zendikar' }, { id: 'ravnica' }], WORLD: { N: 704 },
  LS: { get: k => structuredClone(data.get(k)), set: (k, v) => data.set(k, structuredClone(v)), del: k => data.delete(k) },
  KEY: id => id || 'camp', saved: () => ctx.LS.get('camp'), upgrade: s => s,
  useStory(id) { ctx.ST = { id }; },
  pickStory(id) { ctx.campOn = id === 'camp'; ctx.useStory(ctx.campOn ? ctx.saved().story : id); },
  openWorld() { ctx.W = { sites: [], story: ctx.ST.id }; },
  evSync() {}, open() {}, D: {}, DE: false, confirm: () => false,
  downloadJourney: s => downloads.push(s.day),
  C: {
    isBasic: n => n === 'Plains', BASIC: { W: 'Plains' }, within: () => true,
    rng: () => ({ pick: a => a[0] }), basics: (_, c, n) => [['Plains', n]]
  },
  find: n => ({ ci: 'W', land: n.startsWith('land') }), ci: () => 'W',
  deckOf: () => ({ cards: [['Prize', 1]] }), owned: n => ctx.SV.coll.includes(n)
};
vm.createContext(ctx);
vm.runInContext([fn(game, 'load'), fn(game, 'leadsDeck'), fn(game, 'stakeCards'), fn(game, 'fill'),
  fn(oaths, 'dropCard'), fn(more, 'importJourney')].join('\n'), ctx);

const deck = { cmd: 'A', cards: [['B', 1], ['X', 1], ['Plains', 97]] };
const save = { story: 'ravnica', camp: { i: 1 }, day: 10, seed: 11, size: 704, v: 1,
  deck, slot: 0, slots: [null, { cmd: 'B', cards: [['X', 1], ['Plains', 98]] }, null, null],
  pos: [1, 2], coll: ['A', 'B', 'X'], items: [], quests: [] };
ctx.LS.set('camp', save);
ctx.load();
assert.equal(ctx.W.story, 'ravnica');
// The voluntary wager and the collector must protect the same commanders.
Object.assign(ctx.C, { GC: [], rarity: () => 2, price: () => 100 });
ctx.spares = () => [];
ctx.camp = () => ctx.SV.camp;
ctx.SV.camp.keep = ['missing', 'B', 'X'];
const echo = source('echo');
vm.runInContext(fn(source('factions'), 'stakes') + '\n' +
  echo.slice(echo.indexOf('const saleKeepsake'), echo.indexOf('function echoTake')), ctx);
assert.deepEqual([...ctx.stakes({}, 1).mine], ['X']);
assert.equal(vm.runInContext('saleKeepsake()', ctx), 'X');
const duel = { seed: 1 };
ctx.stakeCards(duel, {});
assert.equal(duel.ante[0], 'X');
ctx.dropCard('X');
assert.equal(vm.runInContext('saleKeepsake()', ctx), undefined);
for (const d of [ctx.SV.deck, ctx.SV.slots[1]]) {
  assert.equal(d.cards.reduce((sum, [, q]) => sum + q, 0), 99);
  assert(!d.cards.some(([n]) => n === 'X'));
}
const empty = {};
ctx.stakeCards(empty, {});
assert(!empty.ante);
ctx.SV.deck.cards = Array.from({ length: 102 }, (_, i) => ['land' + i, 1]);
ctx.SV.coll = ['A', 'B', ...ctx.SV.deck.cards.map(([n]) => n)];
ctx.fill();
assert.equal(ctx.SV.deck.cards.length, 99);
assert(ctx.owned('land101'));

const incoming = { ...save, day: 23 };
assert.throws(() => ctx.importJourney({ ...incoming, pos: [-1, 2] }));
ctx.importJourney(incoming);
assert.equal(data.get('camp').day, 10);
assert.equal(downloads.length, 0);
ctx.confirm = () => true;
ctx.D.cont = () => { throw Error('load failed'); };
assert.throws(() => ctx.importJourney(incoming), /load failed/);
assert.equal(data.get('camp').day, 10);
ctx.D.cont = ctx.load;
ctx.importJourney(incoming);
assert.equal(ctx.SV.day, 23);
assert.deepEqual(downloads, [10, 10]);
console.log('Campaign, ante, deck size and import checks passed');
