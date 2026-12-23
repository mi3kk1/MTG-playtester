// Black and red creatures with hand-checked rules. Run from src after the build.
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
    Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], step: 'precombatMain', died: 0 });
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
const flush = () => {
  for (let n = 0; g.stack.length && n < 30; n++) E.resolve();
};
const event = (tr, s = p) => {
  E.evp(tr, s);
  flush();
};
const enter = (k, s = p) => {
  const i = put(k, s);
  E.etb(i);
  flush();
  return i;
};
const cast = (k, o) => {
  const i = put(k, p, 'hand');
  E.cast(p, i, o);
  flush();
  return i;
};
const die = i => {
  E.move(i, 'gy');
  flush();
};
const attack = (...L) => {
  E.declare(p, L.map(i => ({ id: i.id, def: 1 })));
  flush();
};
const block = (i, ...B) => {
  g.cb.bl[i.id] = B.map(b => b.id);
  E.blocked();
  flush();
};
const use = (i, n = 0) => {
  const f = E.abils(i).filter(x => /^[ag].*\|/.test(x.tr));
  const tr = [...new Set(f.map(x => x.tr))][n];
  const F = f.filter(x => x.tr === tr);
  const a = E.abil(p, i, F[0]);
  if (!a) return false;
  const c = { ...i };
  const sac = E.payAbil(p, i, a);
  E.queue(p, c, F, { id: i.id, activated: 1, sac });
  flush();
  return true;
};
const names = z => z.map(i => E.card(i).n).join();
const count = (n, s = p) => s.bf.filter(i => E.card(i).n === n).length;
const life = () => g.players.map(s => s.life).join();

T('blocked attackers', () => {
  const a = put('Ammit Eternal');
  const b = put('Corrupt Official');
  const c = put('Battle-Scarred Goblin');
  const x = put('Hill Giant', q);
  const y = put('Hill Giant', q);
  const z = put('Grizzly Bears', q);
  put('Opt', q, 'hand');
  put('Opt', r, 'hand');
  attack(a, b, c);
  g.cb.bl = { [a.id]: [x.id], [b.id]: [y.id], [c.id]: [z.id] };
  E.blocked();
  flush();
  A('Ammit takes three life from the defender', q.life === 37 && r.life === 40, life());
  A('Corrupt Official: the defender discards', !q.hand.length && r.hand.length === 1);
  A('Battle-Scarred Goblin hits its blocker only', z.dmg === 1 && !x.dmg && !y.dmg, [x.dmg, y.dmg, z.dmg]);
});
T('Ammit Eternal and spells', () => {
  const a = put('Ammit Eternal');
  E.cast(q, put('Opt', q, 'hand'));
  flush();
  A("an opponent's spell gives a -1/-1 counter", E.cnt(a, 'm1') === 1, a.p1);
  cast('Opt');
  A('an own spell does not', E.cnt(a, 'm1') === 1, a.p1);
});
T('Arclight Phoenix', () => {
  put('Arclight Phoenix', p, 'gy');
  p.isc = 2;
  event('bc');
  A('two spells are not enough', !p.bf.length);
  p.isc = 3;
  event('bc');
  A('it returns after three', count('Arclight Phoenix') === 1 && !p.gy.length);
});
T('Blood Hound', () => {
  const b = put('Blood Hound');
  E.hurt(p, 4, 'test', 1);
  flush();
  A('that many counters', b.p1 === 4, b.p1);
  event('z');
  A('gone at the end of the turn', !b.p1, b.p1);
});
T('Bloodbraid Marauder', () => {
  p.lib.unshift({ id: g.nid++, k: 'Raging Goblin', o: 0, c: 0 });
  cast('Bloodbraid Marauder');
  A('no cascade without delirium', !count('Raging Goblin'), names(p.bf));
  for (const k of ['Opt', 'Grizzly Bears', 'Forest', 'Sol Ring']) put(k, p, 'gy');
  p.bf = [];
  cast('Bloodbraid Marauder');
  A('cascade with it', count('Raging Goblin') === 1, names(p.bf));
});
T('Bob attacks alone', () => {
  let b = put('Bob, Reluctant HYDRA Agent');
  attack(b);
  A('he returns, each opponent loses two', names(p.hand).startsWith('Bob') && life() === '42,38,38,38', life());
  p.hand = [];
  g.cb = null;
  b = put('Bob, Reluctant HYDRA Agent');
  attack(b, put('Grizzly Bears'));
  A('nothing with a second attacker', p.bf.length === 2 && life() === '42,38,38,38', life());
});
T('exiled creature cards', () => {
  put('Opt', q, 'gy');
  enter('Diregraf Scavenger');
  A('Diregraf Scavenger exiles any card, no life for a noncreature', !q.gy.length && life() === '40,40,40,40', life());
  put('Grizzly Bears', q, 'gy');
  enter('Diregraf Scavenger');
  A('a creature card gives life', life() === '42,38,38,38', life());
});
T('Broodrage Mycoid', () => {
  put('Broodrage Mycoid');
  event('z');
  A('nothing without descending', !count('Fungus'));
  p.dsc = g.turns;
  event('z');
  A('a Fungus that cannot block', count('Fungus') === 1 && E.has(p.bf[1], 'j'));
});
T('Burning Sun Cavalry', () => {
  let c = put('Burning Sun Cavalry');
  attack(c);
  A('no bonus without a Dinosaur', E.pow(c) === 2);
  g.cb = null;
  c = put('Burning Sun Cavalry');
  put('Raptor Companion');
  attack(c);
  A('bonus with one', E.pow(c) === 3 && E.tou(c) === 3);
});
T('upkeep payments', () => {
  const c = put('Carnophage');
  p.life = 1;
  event('u');
  A('Carnophage is tapped if nobody pays', c.tap === 1 && p.life === 1, [c.tap, p.life]);
  p.bf = [];
  p.life = 40;
  const x = put('Crovax the Cursed', p, 'bf', { p1: 4 });
  event('u');
  A('Crovax loses a counter without a sacrifice', x.p1 === 3 || (x.p1 === 5 && !p.bf.includes(x)), x.p1);
});
T('Demonlord of Ashmouth', () => {
  enter('Demonlord of Ashmouth');
  A('exiled without another creature', !p.bf.length && names(p.ex) === 'Demonlord of Ashmouth', names(p.ex));
  p.ex = [];
  put('Memnite');
  enter('Demonlord of Ashmouth');
  A('it never dies from this', !names(p.gy).includes('Demonlord') && p.bf.length + p.ex.length >= 1, [names(p.bf), names(p.ex)]);
});
T('Charging Hooligan', () => {
  const c = put('Charging Hooligan');
  attack(c, put('Grizzly Bears'));
  A('+1/+0 for each attacker, no trample', E.pow(c) === 5 && !E.has(c, 'T'), E.pow(c));
  g.cb = null;
  const d = put('Charging Hooligan');
  attack(d, put('Typhoid Rats'));
  A('trample with an attacking Rat', E.pow(d) === 5 && E.has(d, 'T'), E.pow(d));
});
T('static effects', () => {
  const l = put('Lobber Crew');
  const e = put('Air Elemental');
  const b = put('Grizzly Bears');
  put('Caterwauling Boggart');
  A('Caterwauling Boggart', E.has(l, 'M') && E.has(e, 'M') && !E.has(b, 'M'));
  const c = put('Hill Giant', p, 'bf', { cmd: 1 });
  put('Falthis, Shadowcat Familiar');
  A('Falthis: commanders only', E.has(c, 'M') && E.has(c, 'D') && !E.has(b, 'D'));
  const k = put('Bolshack Dragon');
  put('Lightning Bolt', p, 'gy');
  A('Bolshack Dragon at rest', E.pow(k) === 6, E.pow(k));
  attack(k);
  A('Bolshack Dragon attacking', E.pow(k) === 7, E.pow(k));
});
T('Cynical Loner', () => {
  const c = put('Cynical Loner');
  event('M');
  A('untapped: nothing', !p.gy.length);
  c.tap = 1;
  event('M');
  A('tapped: a card into the graveyard', p.gy.length === 1, p.gy.length);
});
T('Demon of Dark Schemes', () => {
  const b = put('Grizzly Bears', q);
  const big = put('Hill Giant', q);
  const d = enter('Demon of Dark Schemes');
  A('the others shrink', !q.bf.includes(b) && E.pow(big) === 1 && E.pow(d) === 5);
  A('energy for the creature that died', p.pm?.energy === 1, JSON.stringify(p.pm));
  p.pm.energy = 4;
  p.pool = { B: 3 };
  use(d);
  A('it takes the creature, tapped', p.bf.some(i => i.k === 'Grizzly Bears' && i.tap) && !p.pm.energy, names(p.bf));
});
T('Desolation Angel', () => {
  put('Swamp');
  put('Forest', q);
  cast('Desolation Angel');
  A('only own lands without kicker', !count('Swamp') && count('Forest', q) === 1);
  put('Swamp');
  cast('Desolation Angel', { kick: 1 });
  A('all lands with it', !count('Swamp') && !count('Forest', q), names(q.bf));
});
T('Endling chooses one', () => {
  p.ai = false;
  const e = put('Endling');
  p.pool = { C: 1 };
  A('payable', use(e, 3));
  A('two modes', p.tr[0]?.opts?.length === 2, JSON.stringify(p.tr).slice(0, 200));
});
T('artifact creatures', () => {
  const m = put('Memnite');
  put('Bio-Asset Allocator');
  put('Hive Mind Coprocessor');
  attack(m);
  A('Bio-Asset Allocator', life() === '41,39,39,39', life());
  const n = p.hand.length;
  E.combatDmg();
  flush();
  A('Hive Mind Coprocessor: one life, one card', p.hand.length === n + 1 && p.life === 40, [p.hand.length, p.life]);
});
T('Slivers', () => {
  const s = put('Muscle Sliver');
  put('Capricious Sliver');
  const b = put('Grizzly Bears');
  attack(s, b);
  const n = p.lib.length;
  E.combatDmg();
  flush();
  A('Capricious Sliver: one card for the Sliver, none for the Bears', p.lib.length === n - 1, n - p.lib.length);
});
T('Lazotep Sliver', () => {
  const s = put('Muscle Sliver');
  put('Lazotep Sliver');
  attack(s);
  block(s, put('Hill Giant', q));
  A('afflict 2', q.life === 38, q.life);
  die(s);
  const a = p.bf.find(i => E.isTok?.(i) || E.card(i).t.includes('Army'));
  A('amass Slivers 2', a?.p1 === 2 && /Sliver/.test(E.card(a).t) && /Army/.test(E.card(a).t), names(p.bf));
});
T('sacrificed artifacts', () => {
  const c = put('Crime Novelist');
  put('Experimental Confectioner');
  E.sacr(put('Sol Ring'));
  flush();
  A('Crime Novelist: a counter', c.p1 === 1, c.p1);
  p.ai = false;
  E.sacr(put('Sol Ring'));
  A('a person gets the trigger', g.stack.length + p.tr.length > 0);
  g.stack.length ? flush() : E.apply(p.tr.find(t => t.f.op === 'M').f, p, c, undefined, {});
  A('red mana for a person', p.pool.R === 1, JSON.stringify([p.pool, p.tr]).slice(0, 400));
  p.ai = true;
  A('Experimental Confectioner wants a Food', !count('Rat'));
  enter('Experimental Confectioner');
  E.sacr(p.bf.find(i => E.card(i).n === 'Food'));
  flush();
  A('a Rat for each Confectioner', count('Rat') === 2, names(p.bf));
});
T('end steps', () => {
  const t = put('Titan Hunter');
  event('zA');
  A('Titan Hunter without a death', p.life === 36, life());
  g.died = 1;
  event('zA');
  A('nothing after a death', p.life === 36, life());
  p.bf = p.bf.filter(i => i !== t);
  put('Archfiend of Despair');
  q.lost = 3;
  event('zA');
  A('Archfiend of Despair doubles the loss', q.life === 37 && r.life === 40, life());
  E.gain(r, 5);
  A('opponents gain no life', r.life === 40, r.life);
});
T('Witch of the Moors', () => {
  put('Witch of the Moors');
  put('Grizzly Bears', q);
  put('Hill Giant', p, 'gy');
  event('z');
  A('nothing without life gain', q.bf.length === 1 && p.gy.length === 1);
  p.gained = 1;
  event('z');
  A('a sacrifice and a card back', !q.bf.length && names(p.hand) === 'Hill Giant', names(p.hand));
});
T('Gau', () => {
  const c = put('Gau, Feral Youth');
  attack(c);
  A('a counter for the attack', c.p1 === 1);
  event('zA');
  A('no damage if no card left the graveyard', q.life === 40, life());
});
T('permanents that leave', () => {
  put("Nadier's Nightblade");
  die(put('Grizzly Bears'));
  A("Nadier's Nightblade ignores a card", life() === '40,40,40,40', life());
  E.queue(p, put('Tuktuk the Explorer'), E.find('Tuktuk the Explorer').fx, {});
  flush();
  const t = p.bf.find(i => /Tuktuk the Returned/.test(E.card(i).n));
  A('Tuktuk the Returned 5/5', t && E.pow(t) === 5, names(p.bf));
  E.move(t, 'hand');
  flush();
  A('a token that leaves', life() === '41,39,39,39', life());
});
T('Tokka and Rahzar, Rat King', () => {
  const t = put('Tokka & Rahzar, Unsupervised');
  E.move(put('Grizzly Bears'), 'hand');
  flush();
  A('counter and Treasure', t.p1 === 1 && count('Treasure') === 1, names(p.bf));
  E.move(put('Grizzly Bears'), 'hand');
  flush();
  A('once each turn', t.p1 === 1 && count('Treasure') === 1, names(p.bf));
});
T('Nikara', () => {
  put('Nikara, Lair Scavenger');
  const n = p.hand.length;
  die(put('Grizzly Bears'));
  A('a creature without counters', p.hand.length === n);
  die(put('Hill Giant', p, 'bf', { p1: 1 }));
  A('one with a counter', p.hand.length === n + 1 && p.life === 39, p.life);
});
T('Necroplasm', () => {
  const n = put('Necroplasm');
  const b = put('Grizzly Bears', q);
  const t = put('Raging Goblin', q);
  event('u');
  event('z');
  A('mana value equal to its counters', n.p1 === 1 && q.bf.includes(b) && !q.bf.includes(t), names(q.bf));
});
T('Akki Battle Squad', () => {
  put('Akki Battle Squad');
  const a = put('Grizzly Bears', p, 'bf', { p1: 1 });
  const b = put('Hill Giant');
  a.tap = b.tap = 1;
  attack(a, b);
  A('untaps the modified creatures only', !a.tap && b.tap, [a.tap, b.tap]);
});
T('Midnight Banshee and Soul Snuffers', () => {
  const m = put('Midnight Banshee');
  const a = put('Hill Giant');
  const b = put('Hill Giant', q);
  event('u');
  A('each nonblack creature', !m.p1 && a.p1 === -1 && b.p1 === -1, [m.p1, a.p1, b.p1]);
  const s = enter('Soul Snuffers');
  A('every creature', s.p1 === -1 && a.p1 === -2 && b.p1 === -2 && m.p1 === -1, [s.p1, a.p1, b.p1, m.p1]);
});
T('Memory Worm', () => {
  const w = put('Memory Worm');
  cast('Opt');
  A('nothing for a spell from hand', !w.p1);
  E.cast(p, put('Opt', p, 'ex'), { from: 'ex' });
  flush();
  A('damage and a counter from exile', w.p1 === 1 && g.players.some(x => x.life === 38), [w.p1, life()]);
});
T('Bloodhusk Ritualist', () => {
  for (let n = 3; n--; ) put('Opt', q, 'hand');
  cast('Bloodhusk Ritualist', { kick: 2 });
  A('one card for each kick', g.players.slice(1).reduce((n, x) => n + x.hand.length, 0) === 1, q.hand.length);
});
T('Reiver Demon', () => {
  put('Grizzly Bears', q);
  put('Memnite', q);
  enter('Reiver Demon');
  A('nothing if it was not cast from hand', q.bf.length === 2);
  cast('Reiver Demon');
  A('nonartifact, nonblack creatures die', names(q.bf) === 'Memnite', names(q.bf));
});
T('a person decides', () => {
  p.ai = false;
  put('Kamber, the Plunderer');
  E.queue(p, p.bf[0], E.find(p.bf[0].k).fx.filter(f => f.tr === 'e'), {});
  E.advance();
  A('partner with is asked', p.tr.length === 1 && !!p.tr[0].f.pay, JSON.stringify(p.tr).slice(0, 200));
  p.tr = [];
  const c = put('Carnophage');
  E.evp('u', p);
  E.advance();
  A('Carnophage asks for the life', p.tr.some(t => t.s === c.id || t.src?.id === c.id), JSON.stringify(p.tr).slice(0, 200));
});
T('every card of this lane runs without a prompt', () => {
  const L = require('fs').readFileSync('rules.js', 'utf8').split('// lane: black-red creatures\n')[1].split('// lane:')[0];
  const cards = [...L.matchAll(/^"([^"]+)":/gm)].map(m => m[1]);
  A('the list was found', cards.length > 100, cards.length);
  for (const n of cards) A(n, E.find(n) && !E.find(n).un);
});
console.log(`lane-br-creatures: ${ok} ok, ${bad} failed`);
