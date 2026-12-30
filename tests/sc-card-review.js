// Data errors found by the card review (reference/commander-v23/Card-review.md). Run from src after the build.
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
let g, p, q, r;
const T = (n, f) => {
  try {
    E.newGame(['A', 'B', 'C', 'D'].map(name => ({ name, ai: true, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'rnd' });
    g = E.G;
    Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], step: 'precombatMain' });
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], pool: {} });
    [p, q, r] = g.players;
    f();
  } catch (e) {
    A(n, false, String(e.stack).split('\n').slice(0, 4).join(' | '));
  }
};
const put = (k, s = p, z = 'bf', x = {}) => {
  const i = { id: g.nid++, objectId: g.nid++, k, o: s.i, c: s.i, ...x };
  s[z].push(i);
  return i;
};
const auto = n => !E.find(n).un;
const fxOf = n => E.find(n).fx;

T('counters on each other Hero, not on every creature', () => {
  const s = put('Doctor Spectrum');
  const hero = put('Agent Phil Coulson');
  const bear = put('Grizzly Bears');
  E.apply(
    fxOf('Doctor Spectrum').find(f => f.op === 'P'),
    p,
    s,
    undefined,
    { id: s.id }
  );
  A('only the other Hero grows', hero.p1 === 1 && !bear.p1 && !s.p1, [hero.p1, bear.p1, s.p1].join());
});
T('tap a creature of an opponent', () => {
  for (const n of ['Court Street Denizen', 'Tranquilize', 'Lossarnach Captain', 'Frostfist Strider'])
    A(n, fxOf(n).filter(f => f.op === 't').every(f => f.a[1] === 'opp'));
  const mine = put('Serra Angel');
  const other = put('Grizzly Bears', q);
  // the target is given, as for a person; a computer still misses the counters (engine request)
  const src = put('Tranquilize', p, 'gy');
  const it = { id: src.id, g: 'review' };
  for (const f of fxOf('Tranquilize')) E.apply(f.op === 't' ? { ...f, tg: other.id } : f, p, src, undefined, it);
  A('three stun counters on the opponent’s creature', other.tap && other.ct?.stun === 3 && !mine.tap, JSON.stringify(other));
});
T('untap a creature of your own', () => {
  const f = fxOf('Dauntless Aven').find(x => x.op === 'ut');
  const mine = put('Grizzly Bears', p, 'bf', { tap: 1 });
  const other = put('Serra Angel', q, 'bf', { tap: 1 });
  A('the filter allows only yours', E.fit(mine, f.a[0], p) && !E.fit(other, f.a[0], p));
  E.apply({ ...f, tg: other.id }, p, mine, undefined, {});
  A("an opponent's creature stays tapped", other.tap);
  E.apply({ ...f, tg: mine.id }, p, mine, undefined, {});
  A('yours untaps', !mine.tap);
});
T('single cards', () => {
  A('Goblin Piledriver has protection from blue', fxOf('Goblin Piledriver').some(f => f.op === 'pr2' && f.a[0] === 'Blue'));
  A('Smokestack: the counter is optional', auto('Smokestack') && fxOf('Smokestack').some(f => f.op === 'qc' && f.pay === '|'));
  A('Camellia: one Squirrel for several Foods', auto('Camellia, the Seedmiser') && fxOf('Camellia, the Seedmiser').some(f => f.tr === 'X' && f.cnd === 'ob'));
});
T('the draw of "you may draw a card. If you do, discard a card" is a choice', () => {
  for (const n of ["Smuggler's Copter", 'Stadium Tidalmage', 'Jeskai Ascendancy']) {
    const L = fxOf(n).filter(f => f.op === 'D' || f.op === 'Q' || f.op === 'epl');
    A(n, L.length >= 1 && L.every(f => f.op === 'epl' && f.a.join() === 'Y,,m,D@1@Y,Q@1@Y'), JSON.stringify(L)); // m: you may, both parts together
  }
  p.ai = false;
  const c = put('Stadium Tidalmage');
  E.queue(p, c, fxOf('Stadium Tidalmage').filter(f => f.tr === 'k'), { subj: { id: c.id } });
  A('one question for both parts', p.tr.length === 1 && p.tr[0].f.op === 'epl'); // the answers: tests/server/learning-280.test.mjs
});
T('a target "that player controls" is limited to the damaged player', () => {
  for (const n of ['Trygon Predator', 'Blind Zealot', 'Dokuchi Silencer', 'Hammer of Ruin'])
    A(n, auto(n) && fxOf(n).some(f => f.op === 'K' && /\bdefp\b/.test(f.a[4])));
  A('handed on by backup it is not', !auto('P-Joven and Chandler'));
});
T('counter spells: "its controller mills" or "draws" means the player of the countered spell', () => {
  const library = Array.from({ length: 6 }, (_, n) => n);
  for (const [name, mill, drawn, own] of [['Countermand', 4, 0, 0], ["Didn't Say Please", 3, 0, 0], ['Psychic Strike', 2, 0, 0], ['Thought Collapse', 3, 0, 0], ['Dream Fracture', 0, 1, 1]]) {
    for (const x of [p, q]) Object.assign(x, { hand: [], gy: [], lib: library.map(() => ({ k: 'Forest', id: g.nid++, objectId: g.nid++, o: x.i, c: x.i })) });
    g.stack = [];
    const cast = (x, k, o) => { const i = { k, id: g.nid++, objectId: g.nid++, o: x.i, c: x.i }; x.hand.push(i); E.cast(x, i, { pay: { free: 1 }, ...o }); };
    cast(q, 'Opt');
    const opt = g.stack[0];
    cast(p, name, { ctr: opt.id });
    E.resolve();
    A(name, g.stack.length === 0 && 6 - q.lib.length === mill + drawn && q.hand.length === drawn && 6 - p.lib.length === own, JSON.stringify([q.lib.length, q.hand.length, p.lib.length, g.stack.length]));
  }
});
T('bestowed, Gnarled Scarhide keeps the enchanted creature from blocking', () => {
  const f = fxOf('Gnarled Scarhide').find(f => f.op === 'A');
  A('+2/+1 and no blocking', f.a.join() === '2,1,,b' && fxOf('Gnarled Scarhide').some(f => f.op === 'aw'));
  const [bear, other, attacker] = [put('Grizzly Bears', q), put('Hill Giant', q), put('Craw Wurm')];
  E.attach(put('Gnarled Scarhide', p, 'bf', { vr: 'bw' }), bear);
  A('4/3', E.pow(bear) === 4 && E.tou(bear) === 3);
  A('the enchanted creature stays out, another one can block', !E.canBlock(bear, attacker) && E.canBlock(other, attacker));
});
console.log(`card review: ${ok} ok, ${bad} failed`);
