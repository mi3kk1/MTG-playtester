// Patterns for the engine requests 54 to 90, read from the card text. Run from src after the build.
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
const attach = (k, i) => {
  const a = put(k);
  E.attach(a, i);
  return a;
};
const flush = () => {
  for (let n = 0; g.stack.length && n < 20; n++) E.resolve();
};
const fire = (i, tr) => {
  E.queue(p, i, E.find(i.k).fx.filter(f => f.tr === tr), { id: i.id });
  flush();
};
const cast = (k, o) => {
  E.cast(p, put(k, p, 'hand'), o);
  flush();
};
const use = i => {
  const f = E.find(i.k).fx.find(x => /^a[^|]*\|[^?]*s/.test(x.tr));
  const a = E.abil(p, i, f);
  const c = { ...i };
  const sac = E.payAbil(p, i, a);
  E.queue(p, c, [f], { id: i.id, activated: 1, sac });
  flush();
};
const auto = n => !E.find(n).un;
const names = z => z.map(i => i.k).join();

T('amounts of what happened this way', () => {
  put('Opt', q, 'hand');
  put('Opt', r, 'hand');
  const n = p.hand.length;
  cast('Syphon Mind');
  A('Syphon Mind draws one for each card really discarded', p.hand.length === n + 2 && !q.hand.length, p.hand.length);
  put('Grizzly Bears');
  put('Grizzly Bears', q);
  put('Darksteel Myr', q);
  cast('Fumigate');
  A('Fumigate counts destroyed creatures, not the indestructible one', p.life === 42 && q.bf.length === 1, p.life);
});
T('Phyrexian Rebirth', () => {
  put('Grizzly Bears', q);
  put('Grizzly Bears', r);
  put('Hill Giant');
  cast('Phyrexian Rebirth');
  A('one 3/3 Horror', p.bf.length === 1 && E.pow(p.bf[0]) === 3 && E.tou(p.bf[0]) === 3);
});
T('sizes', () => {
  put('Grizzly Bears', p, 'gy');
  put('Grizzly Bears', q, 'gy');
  put('Forest', q, 'gy');
  const s = k => {
    const i = put(k);
    return E.pow(i) + '/' + E.tou(i);
  };
  A('Lord of Extinction counts every card', s('Lord of Extinction') === '3/3');
  A('Terravore only lands', s('Terravore') === '1/1');
  A('Necrogoyf keeps its toughness', s('Necrogoyf') === '2/4');
  put('Forest');
  put('Forest');
  put('Island');
  A('The Traveler: two names', s('The Traveler') === '2/3');
});
T('attached cards', () => {
  const k = put('Kor Spiritdancer');
  A('Spiritdancer without an Aura', E.pow(k) === 0);
  attach('Bonesplitter', k);
  A('an Equipment is no Aura', E.pow(k) === 2 && E.tou(k) === 2, E.pow(k));
});
T('divided damage', () => {
  put('Hill Giant', q);
  const t = put('Inferno Titan');
  fire(t, 'e');
  A('Inferno Titan kills a creature with its three damage', !q.bf.length);
  A('an optional payment before divide asks', !auto('Kuldotha Flamefiend'));
});
T('only the matching target is cheaper', () => {
  const i = put('Price of Fame', p, 'hand');
  const a = put('Kemba, Kha Regent', q);
  const b = put('Hill Giant', q);
  p.pool = { B: 2 };
  A('a legendary creature', E.canCast(p, i, null, { target: a.id }));
  A('not another one', !E.canCast(p, i, null, { target: b.id }));
  A('two targets ask', E.find('Rime Chill').un);
});
T('before attackers', () => {
  const i = put('Lu Su, Wu Advisor');
  const f = E.find(i.k).fx[0];
  A('main phase', E.abil(p, i, f));
  g.active = 1;
  A("not in another player's turn", !E.abil(p, i, f));
});
T('the source paid as a cost is no target', () => {
  const x = put('Xiahou Dun, the One-Eyed');
  use(x);
  A('it stays in the graveyard', names(p.gy) === x.k && !p.hand.length, names(p.hand));
  use(put('Xiahou Dun, the One-Eyed'));
  A('another one can come back', names(p.hand) === x.k);
  const c = put('Malevolent Chandelier');
  A('an ability without sacrifice keeps its targets', !/oth/.test(E.find(c.k).fx.map(f => f.a).join()));
});
T('riot is a choice', () => {
  p.ai = false;
  const i = put('Zhur-Taa Goblin');
  E.etb(i);
  A('two modes are offered', p.tr[0]?.opts?.length === 2, JSON.stringify(p.tr).slice(0, 200));
});
T('graveyard shuffled into the library', () => {
  put('Opt', p, 'gy');
  put('Opt', q, 'gy');
  cast("Archangel's Light");
  A('life for each card, then only the own graveyard', p.life === 42 && q.gy.length === 1 && !p.gy.some(i => i.k === 'Opt'), p.life);
});
T('a spell that moves itself', () => {
  const v = put('View from Above', p, 'hand');
  const b = put('Grizzly Bears');
  E.cast(p, v, { tg: b.id });
  flush();
  A('View from Above without a white permanent goes to the graveyard', names(p.gy) === v.k, names(p.hand));
  const w = put('View from Above', p, 'hand');
  put('Serra Angel');
  E.cast(p, w, { tg: b.id });
  flush();
  A('with one it comes back', p.hand.some(i => i.id === w.id), names(p.gy));
  p.gy = [];
  put('Opt', p, 'gy');
  cast('Treasured Find');
  A('Treasured Find exiles itself and brings the card back', !p.gy.length && names(p.hand).includes('Opt'), names(p.gy));
  cast('Beacon of Creation');
  A('Beacon of Creation is shuffled away', !p.gy.length && ![...p.hand, ...p.ex].some(i => i.k === 'Beacon of Creation'), names(p.gy));
});
T('Shrine of Burning Rage deals its counters', () => {
  const s = put('Shrine of Burning Rage', p, 'bf', { qc: 3 });
  p.pool = { R: 5 };
  put('Hill Giant', q);
  use(s);
  const lost = 160 - g.players.reduce((n, x) => n + x.life, 0);
  A('three damage after it was sacrificed', !p.bf.length && (lost === 3 || !q.bf.length), lost);
});
T('what the engine still lacks asks', () => {
  for (const n of ['Hanabi Blast', 'Iron Fist, Hero for Hire', 'Ojutai Exemplars', 'Golem-Skin Gauntlets', 'Prismabasher', 'Profane Command', 'A-Hullbreaker Horror']) A(n, !auto(n));
  A('Aerie Ouphes hits fliers only', E.find('Aerie Ouphes').fx[0].a.includes('Creature.fly'));
});
console.log(`learning-91: ${ok} ok, ${bad} failed`);
