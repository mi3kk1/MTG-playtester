// Hand-checked green, multicolor and colorless creatures (package lane "g-creatures").
// The Forge comparison never sees most static abilities work, so they are checked here. Run from src after the build.
const E = require('../src/engine.js');
const { preList } = require('./test-decks.js');
E.loadDB(require('fs').readFileSync(process.env.CARDS || 'cards.txt', 'utf8'));
let ok = 0;
let bad = 0;
const A = (n, c, x = '') => {
  if (c) return ok++;
  bad++;
  console.log('FAIL', n, x);
};
const eq = (n, a, b) => A(n, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} instead of ${JSON.stringify(b)}`);
let g, p, q, r;
const T = (n, f) => {
  try {
    E.newGame(['A', 'B', 'C', 'D'].map(name => ({ name, ai: true, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'rnd' });
    g = E.G;
    Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], step: 'precombatMain' });
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], ex: [], tr: [], pool: {}, life: 40 });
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
const flush = () => {
  for (let n = 0; g.stack.length && n < 40; n++) E.resolve();
};
const pt = i => `${E.pow(i)}/${E.tou(i)}`;
const cast = (k, o = { pay: {} }, s = p) => {
  const h = put(k, s, 'hand');
  E.cast(s, h, o);
  flush();
  return h;
};
const enter = (k, s = p, x = {}) => {
  const i = E.move(put(k, s, 'hand'), 'bf', { c: s.i, ...x });
  E.etb(i);
  flush();
  return i;
};
const die = i => {
  E.move(i, 'gy');
  flush();
};
// the ability number n of a permanent, all its parts, with its costs
const use = (i, n = 0, o = {}) => {
  const trs = [...new Set(E.abils(i).map(f => f.tr))];
  const fs = E.abils(i).filter(f => f.tr === trs[n]);
  i.sick = i.used = 0;
  p.pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 };
  const a = E.abil(p, i, fs[0], o);
  if (!a) return false;
  const c = { ...i };
  const sac = E.payAbil(p, i, a);
  const id = g.nid++;
  if (a.dc) (g.cx ??= {})[id] = { dc: a.dc };
  E.queue(p, c, fs, { g: id, x: a.x, activated: true, sac });
  flush();
  return true;
};
const attack = (L, d = 1) => {
  for (const i of L) i.sick = 0;
  g.step = 'beginCombat';
  E.declare(p, L.map(i => ({ id: i.id, def: d })));
  flush();
};
const n = (s, k) => s.bf.filter(i => E.card(i).n === k).length;

T('Adriana: melee for every attacker', () => {
  const a = put('Adriana, Captain of the Guard'), b = put('Grizzly Bears'), c = put('Grizzly Bears');
  a.sick = b.sick = 0;
  g.step = 'beginCombat';
  E.declare(p, [{ id: a.id, def: 1 }, { id: b.id, def: 2 }]);
  flush();
  eq('two opponents attacked', [pt(a), pt(b), pt(c)], ['6/6', '4/4', '2/2']);
});
T('Multani counts lands on the battlefield and in the graveyard', () => {
  const m = put("Multani, Yavimaya's Avatar");
  put('Forest'); put('Forest'); put('Island', p, 'gy'); put('Forest', q);
  eq('size', pt(m), '3/3');
  const L = E.gyAb(put("Multani, Yavimaya's Avatar", p, 'gy'));
  A('returns from the graveyard only', L.length === 1 && !E.abils(m).length);
});
T('Guardian Augmenter', () => {
  put('Guardian Augmenter');
  const c = put('Grizzly Bears', p, 'bf', { cmd: 1 }), d = put('Grizzly Bears'), o = put('Grizzly Bears', q, 'bf', { cmd: 1 });
  eq('size', [pt(c), pt(d), pt(o)], ['4/4', '2/2', '2/2']);
  eq('hexproof', [E.has(c, 'X'), E.has(d, 'X'), E.has(o, 'X')], [true, false, false]);
  const s = put('Sol Ring', p, 'bf', { cmd: 1 });
  A('a commander that is no creature', E.has(s, 'X'));
});
T('Vela', () => {
  const v = put('Vela the Night-Clad'), b = put('Grizzly Bears'), t = put('Sol Ring');
  A('intimidate for others', E.has(b, 'i'));
  E.move(b, 'hand'); flush();
  eq('another creature leaves', q.life, 39);
  E.move(t, 'hand'); flush();
  eq('an artifact does not count', q.life, 39);
  die(v);
  eq('Vela herself', [q.life, r.life, p.life], [38, 38, 40]);
});
T('Abomination of Llanowar', () => {
  const a = put('Abomination of Llanowar');
  put('Llanowar Elves'); put('Llanowar Elves', q); put('Llanowar Elves', p, 'gy'); put('Grizzly Bears', p, 'gy');
  eq('Elves on the battlefield and in the graveyard', pt(a), '3/3');
});
T('Blood Baron of Vizkopa', () => {
  const b = put('Blood Baron of Vizkopa');
  p.life = 30; q.life = 11;
  eq('no opponent at 10', [pt(b), E.has(b, 'F')], ['4/4', false]);
  q.life = 10;
  eq('both conditions', [pt(b), E.has(b, 'F')], ['10/10', true]);
  p.life = 29;
  eq('29 life', pt(b), '4/4');
});
T('Bloodspore Thrinax gives its counters to later creatures', () => {
  const b = put('Bloodspore Thrinax', p, 'bf', { p1: 2 });
  eq('others', [enter('Grizzly Bears').p1 || 0, enter('Grizzly Bears', q).p1 || 0], [2, 0]);
  b.p1 = 0;
  eq('no counters', enter('Grizzly Bears').p1 || 0, 0);
});
T('Epochrasite', () => {
  eq('not cast', enter('Epochrasite').p1, 3);
  const c = cast('Epochrasite');
  const i = E.byId(c.id);
  eq('cast from hand', i.p1 || 0, 0);
  die(i);
  eq('in exile with time counters', p.ex.find(x => x.id === c.id)?.sus, 3);
});
T('Primordial Hydra', () => {
  const i = put('Primordial Hydra', p, 'bf', { p1: 9 });
  A('nine counters', !E.has(i, 'T'));
  i.p1 = 10;
  A('ten counters', E.has(i, 'T'));
  E.queue(p, i, E.card(i).fx.filter(f => f.tr === 'u'), { id: i.id }); flush();
  eq('doubled', i.p1, 20);
});
T('Mycosynth Fiend and Kyler', () => {
  const f = put('Mycosynth Fiend');
  E.putP(q, 'poison', 2); E.putP(r, 'poison', 1); E.putP(p, 'poison', 4);
  eq('poison of the opponents', pt(f), '5/5');
  const k = put('Kyler, Sigardian Emissary', p, 'bf', { p1: 2 });
  const h = enter('Elite Vanguard');
  eq('a Human enters', [k.p1, pt(h), pt(k), pt(f)], [3, '5/4', '5/5', '5/5']);
});
T('Lovestruck Beast needs a 1/1', () => {
  const b = put('Lovestruck Beast', p, 'bf', { sick: 0 });
  A('alone', !E.canAtk(b));
  put('Grizzly Bears'); put('Elite Vanguard'); put('Llanowar Elves', q);
  A('2/2, 2/1 and an opposing 1/1', !E.canAtk(b));
  const e = put('Llanowar Elves');
  A('with a 1/1', E.canAtk(b));
  e.p1 = 1;
  A('grown to 2/2', !E.canAtk(b));
});
T('Baloth Prime', () => {
  const b = enter('Baloth Prime');
  eq('stunned', [b.tap, b.ct?.stun], [1, 6]);
  const l = put('Forest');
  E.sacr(l); flush();
  eq('a land is sacrificed', [b.tap, b.ct?.stun, n(p, 'Beast'), p.bf.find(i => E.card(i).n === 'Beast')?.tap], [1, 5, 1, 1]);
});
T('Carmen', () => {
  const c = put('Carmen, Cruel Skymarcher');
  E.sacr(put('Sol Ring', q)); flush();
  eq('any player sacrifices', [c.p1, p.life], [1, 41]);
});
T('Felisa', () => {
  put('Felisa, Fang of Silverquill');
  die(put('Grizzly Bears'));
  eq('without counters', n(p, 'Inkling'), 0);
  die(put('Grizzly Bears', p, 'bf', { p1: 2, ct: { shield: 1 } }));
  const L = p.bf.filter(i => E.card(i).n === 'Inkling');
  eq('three counters', [L.length, L.every(i => i.tap)], [3, true]);
});
T('Fathom Mage draws for its counters', () => {
  const f = put('Fathom Mage'), k = p.hand.length;
  E.put(f, 'p1', 2); flush();
  eq('two cards', p.hand.length - k, 2);
});
T('Akim and Adrix', () => {
  put('Akim, the Soaring Wind');
  E.token(p, 2, 1); flush();
  eq('one Bird', n(p, 'Bird'), 1);
  E.token(p, 2, 1); flush();
  eq('only the first time', n(p, 'Bird'), 1);
  put('Adrix and Nev, Twincasters', q);
  E.token(q, 2, 2); flush();
  eq('twice as many', n(q, 'Zombie'), 4);
});
T('Zimone', () => {
  const z = put('Zimone, Quandrix Prodigy');
  for (let k = 7; k--;) put('Forest');
  use(z, 1);
  eq('seven lands', p.hand.length, 1);
  put('Forest'); z.tap = 0;
  use(z, 1);
  eq('eight lands', p.hand.length, 3);
});
T('Scavenging Ooze', () => {
  const s = put('Scavenging Ooze');
  put('Sol Ring', q, 'gy');
  use(s);
  eq('no creature card', [s.p1 || 0, p.life, q.gy.length], [0, 40, 0]);
  put('Grizzly Bears', q, 'gy');
  use(s);
  eq('a creature card', [s.p1, p.life, q.gy.length], [1, 41, 0]);
});
T("General's Enforcer", () => {
  const s = put("General's Enforcer"), h = put('Isamaru, Hound of Konda'), m = put('Merry, Warden of Isengard');
  put('Sol Ring', q, 'gy');
  use(s);
  eq('no creature card', n(p, 'Human Soldier'), 0);
  put('Grizzly Bears', q, 'gy');
  use(s);
  eq('a creature card', n(p, 'Human Soldier'), 1);
});
T('Kaseto', () => {
  const k = put('Kaseto, Orochi Archmage');
  use(k);
  eq('Kaseto is a Snake', [pt(k), E.has(k, '0')], ['4/4', true]);
});
T('Mercurial Chemister', () => {
  const m = put('Mercurial Chemister'), w = put('Hill Giant', q);
  put('Hill Giant', p, 'hand');
  use(m, 1);
  eq('damage by mana value', [E.where(w.id).z, p.gy.length], ['gy', 1]);
});
T('Creeperhulk and Gyome', () => {
  const c = put('Creeperhulk'), b = put('Llanowar Elves');
  use(c);
  eq('base 5/5 and trample', [pt(b), E.has(b, 'T')], ['5/5', true]);
  const y = put('Gyome, Master Chef');
  E.token(p, 44, 1);
  use(y);
  const t = p.bf.filter(i => E.has(i, 'I'));
  eq('indestructible and tapped', [t.length, t[0]?.tap], [1, 1]);
  p.etl = null;
  enter('Grizzly Bears'); E.token(p, 2, 2);
  E.queue(p, y, E.card(y).fx.filter(f => f.tr === 'z'), { id: y.id }); flush();
  eq('one Food for the nontoken creature', n(p, 'Food'), 1);
});
T('Damia and Deathbringer Liege', () => {
  const d = put('Damia, Sage of Stone');
  put('Forest', p, 'hand'); put('Forest', p, 'hand');
  const up = () => { E.queue(p, d, E.card(d).fx.filter(f => f.tr === 'u'), { id: d.id }); flush(); };
  up();
  eq('up to seven', p.hand.length, 7);
  put('Forest', p, 'hand'); up();
  eq('eight cards', p.hand.length, 8);
  const l = put('Deathbringer Liege'), v = put('Elite Vanguard'), z = put('Sengir Vampire');
  eq('white, black', [pt(v), pt(z), pt(l)], ['3/2', '5/5', '3/4']);
});
T('Cyberman Patrol and Locutus', () => {
  const c = put('Cyberman Patrol'), o = put('Ornithopter', p, 'bf', { p1: 1 }), b = put('Grizzly Bears'), w = put('Hill Giant', q), v = put('Hill Giant', q);
  put('Locutus of Borg');
  attack([c, o, b]);
  g.cb.bl = { [c.id]: [w.id], [b.id]: [v.id] };
  E.blocked(); flush();
  eq('afflict 3 for the artifact creature', q.life, 37);
  E.combatDmg(); flush();
  eq('one Borg for the unblocked artifact creature', [q.life, n(p, 'Borg')], [36, 1]);
});
T('Magnus and Licia', () => {
  const m = put('Magnus the Red'), s = put('Divination', p, 'hand');
  eq('no creature tokens', E.costOf(p, s).extra || 0, 0);
  E.token(p, 2, 2);
  eq('two creature tokens', E.costOf(p, s).extra, -2);
  const l = put('Licia, Sanguine Tribune', p, 'hand');
  p.pool = { R: 1, W: 1, B: 1, C: 1 };
  p.gained = 3;
  A('three life gained', !E.canCast(p, l));
  p.gained = 4;
  A('four life gained', !!E.canCast(p, l));
});
T('Kishla Skimmer', () => {
  put('Kishla Skimmer');
  const x = put('Grizzly Bears', p, 'gy'), y = put('Grizzly Bears', p, 'gy');
  g.active = 1;
  E.move(x, 'ex'); flush();
  eq("not in an opponent's turn", p.hand.length, 0);
  g.active = 0;
  const z = put('Grizzly Bears', p, 'gy');
  g.an = (g.an || 0) + 1;
  E.move(y, 'ex'); flush();
  g.an++;
  E.move(z, 'ex'); flush();
  eq('once each turn', p.hand.length, 1);
});
T('Lathiel, Nissa and Ojutai', () => {
  const l = put('Lathiel, the Bounteous Dawn'), b = put('Grizzly Bears');
  const end = () => { E.queue(p, l, E.card(l).fx.filter(f => f.tr === 'zA'), { id: l.id }); flush(); };
  end();
  eq('no life gained', b.p1 || 0, 0);
  p.gained = 3; end();
  eq('three counters on others', [b.p1, l.p1 || 0], [3, 0]);
  p.lib = []; const h = [put('Grizzly Bears', p, 'lib'), put('Forest', p, 'lib'), put('Grizzly Bears', p, 'lib'), put('Forest', p, 'lib'), put('Forest', p, 'lib')];
  put('Nissa, Leyline Tamer');
  enter('Forest'); enter('Forest');
  eq('two cards, one creature', [p.hand.length, n(p, 'Grizzly Bears')], [2, 2]);
  const o = put('Ojutai, Soul of Winter'), v = put('Serra Angel', q);
  attack([o]);
  eq('tapped and frozen', [v.tap, v.frz], [1, 1]);
});
T('Nissa draws first, then reveals', () => {
  p.lib = [];
  for (const k of ['Serra Angel', 'Grizzly Bears', 'Forest']) put(k, p, 'lib');
  put('Nissa, Leyline Tamer');
  enter('Forest');
  eq('drawn, revealed', [p.hand.map(i => i.k), n(p, 'Grizzly Bears')], [['Serra Angel'], 1]);
});
T('Order of Sacred Dusk', () => {
  const o = put('Order of Sacred Dusk'), v = put('Vampire Nighthawk'), b = put('Grizzly Bears');
  attack([b]);
  eq('exalted twice', pt(b), '4/4');
});
T('Partner with finds the partner', () => {
  p.lib = []; put('Forest', p, 'lib'); put('Ukkima, Stalking Shadow', p, 'lib');
  enter('Cazur, Ruthless Stalker');
  eq('in hand', p.hand.map(i => i.k), ['Ukkima, Stalking Shadow']);
});
T('Contaminant Grafter and Courser', () => {
  p.lib = []; const f = put('Forest', p, 'lib');
  put('Courser of Kruphix');
  A('land from the top', E.topOk(p, f));
  A('no creature from the top', !E.topOk(p, put('Grizzly Bears', p, 'lib')));
});
T('Cavalier of Thorns, Battle Mammoth and Broodlord', () => {
  p.lib = [];
  const c = put('Cavalier of Thorns');
  put('Serra Angel', p, 'gy');
  die(c);
  eq('exiled for another card', [p.ex.map(i => i.k), p.lib.map(i => i.k)], [['Cavalier of Thorns'], ['Serra Angel']]);
  const d = put('Cavalier of Thorns');
  p.gy = [];
  die(d);
  eq('no other card', p.lib.length, 1);
  put('Battle Mammoth');
  const b = put('Grizzly Bears'), k = p.hand.length;
  const s = put('Lightning Bolt', q, 'hand');
  q.pool = { R: 1 };
  p.life = 40;
  g.fix = null;
  E.cast(q, s, { pay: {}, fx: [{ ...E.card(s).fx[0], tg: b.id }] });
  flush();
  A('at most one card for one target', p.hand.length - k <= 1, p.hand.length - k);
});
T('Contaminant Grafter: once for all damage', () => {
  const c = put('Contaminant Grafter', p, 'bf', { sick: 0 }), b = put('Grizzly Bears', p, 'bf', { sick: 0, p1: 1 });
  E.declare(p, [{ id: c.id, def: 1 }, { id: b.id, def: 2 }]);
  flush(); g.ev = (g.ev || 0) + 1; E.combatDmg(); flush();
  eq('one proliferate for two players', b.p1, 2);
});
T('Jenson Carthalion and Heroes in a Half Shell', () => {
  put('Jenson Carthalion, Druid Exile');
  cast('Kaseto, Orochi Archmage');
  eq('two colors', n(p, 'Angel'), 0);
  cast('Maelstrom Archangel');
  eq('all colors', n(p, 'Angel'), 1);
});

console.log(bad ? 'FAILED' : 'PASSED', ok, 'ok,', bad, 'failed');
process.exit(bad ? 1 : 0);
