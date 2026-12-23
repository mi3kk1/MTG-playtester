// Cards of the lane "other permanents": artifacts, enchantments, lands. Run from src after the build.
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
// every case runs for a computer player and for a person at seat 0
const T = (n, f, seats = [true, false]) => {
  for (const ai of seats) {
    try {
      E.newGame(['A', 'B', 'C', 'D'].map((name, k) => ({ name, ai: k ? true : ai, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'rnd' });
      g = E.G;
      Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], stack: [], step: 'precombatMain' });
      for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], pool: {} });
      [p, q, r] = g.players;
      f(ai ? ' (computer)' : ' (person)', ai);
    } catch (e) {
      A(n + (ai ? ' (computer)' : ' (person)'), false, String(e.stack).split('\n').slice(0, 4).join(' | '));
    }
  }
};
const put = (k, s = p, z = 'bf', x = {}) => {
  const i = { id: g.nid++, objectId: g.nid++, k, o: s.i, c: s.i, ...x };
  s[z].push(i);
  return i;
};
const on = (k, i, s = p) => {
  const a = put(k, s);
  E.attach(a, i);
  return a;
};
const lands = (k, n, s = p) => Array.from({ length: n }, () => put(k, s));
// a person's triggers wait in p.tr for a choice: run them in order, then the stack
const flush = () => {
  for (let n = 0; n < 40 && (g.stack.length || g.players.some(s => s.tr.length)); n++) {
    for (const s of g.players)
      while (s.tr.length) {
        const t = s.tr.shift();
        // as in the interface: the further steps of the same ability wait, no state-based actions in between
        for (const y of s.tr) if (y.s === t.s && y.it?.g === t.it?.g) y.nst = 1;
        for (let k = t.k || 1; k--; ) E.apply(t.f, s, E.byId(t.s) || t.src, undefined, { ...t.it, x: t.x, id: t.s });
      }
    if (g.stack.length) E.resolve();
  }
};
// activate the ability of i whose operation is op; tg is the chosen target
const abilityOf = (i, op) => E.abils(i).find(f => f.op === op);
const use = (i, op, tg) => {
  const f = abilityOf(i, op);
  if (!f) return null;
  const a = E.abil(p, i, f);
  if (!a) return null;
  const c = { ...i };
  const sac = E.payAbil(p, i, a);
  const all = E.abils(i).filter(x => x.tr === f.tr);
  E.queue(p, c, (all.length ? all : [f]).map(x => ({ ...x, ...(tg != null ? { tg } : {}) })), { id: i.id, activated: 1, sac });
  flush();
  return a;
};
const fire = (i, tr, it = {}) => {
  E.queue(g.players[i.c], i, E.find(i.k).fx.filter(f => f.tr === tr), { id: i.id, ...it });
  flush();
};
const fx = n => E.find(n).fx.map(f => f.tr + ':' + f.op + ',' + f.a.join());
const auto = n => !E.find(n).un;

T('abilities granted by an Aura', w => {
  const l = put('Forest');
  on('Squirrel Nest', l);
  use(l, 'O');
  A('Squirrel Nest: the land makes a Squirrel' + w, p.bf.filter(i => E.card(i).t.includes('Squirrel')).length === 1, p.bf.length);
  A('Squirrel Nest: the land is tapped' + w, l.tap);
  const l2 = put('Forest');
  A('a land without the Aura has no such ability' + w, !abilityOf(l2, 'O'));
  const c = put('Grizzly Bears');
  on('Arcane Teachings', c);
  A('Arcane Teachings: +2/+2' + w, E.pow(c) === 4 && E.tou(c) === 4);
  A('Arcane Teachings: the creature has the ability' + w, !!abilityOf(c, 'K'));
  const s = put('Grizzly Bears', p, 'bf', { sick: 1 });
  on('Arcane Teachings', s);
  A('a summoning-sick creature can not tap for it' + w, !E.abil(p, s, abilityOf(s, 'K')));
});
T('granted cost: other creatures', w => {
  const c = put('Grizzly Bears');
  on('Consecrated by Blood', c);
  put('Grizzly Bears');
  A('the creature itself does not pay for "two other creatures"' + w, !E.abil(p, c, abilityOf(c, 'rg')));
  put('Grizzly Bears');
  A('two others pay' + w, !!E.abil(p, c, abilityOf(c, 'rg')));
});
T('granted upkeep and end step triggers', () => {
  A("Cathar's Call has its trigger once", fx("Cathar's Call").filter(x => x.startsWith('xz:')).length === 1, fx("Cathar's Call"));
  for (const n of ['Nurturing Presence', 'Psychic Overload']) A(n + ' keeps asking', !auto(n));
}, [true]);
T('a cost reduction that counts', w => {
  const b = put('Diary of Dreams');
  lands('Island', 3);
  const f = abilityOf(b, 'D');
  A('Diary of Dreams costs {5}: three lands are not enough' + w, !E.abil(p, b, f));
  b.qc = 2;
  A('two page counters: {3}' + w, !!E.abil(p, b, f));
  b.qc = 9;
  p.bf = [b];
  A('never below zero' + w, !!E.abil(p, b, f));
});
T("other artifacts: Tamiyo's Logbook does not count itself", w => {
  const b = put("Tamiyo's Logbook");
  lands('Island', 5);
  const f = abilityOf(b, 'D');
  A('alone it costs {5}{U}' + w, !E.abil(p, b, f));
  put('Sol Ring', p, 'bf', { tap: 1 });
  A('one other artifact makes it {4}{U}' + w, !!E.abil(p, b, f));
});
T('until you reveal, top cards', w => {
  p.lib = [];
  for (const k of ['Forest', 'Island', 'Grizzly Bears', 'Hill Giant']) put(k, p, 'lib');
  const e = put('Evolutionary Leap');
  lands('Forest', 1);
  put('Llanowar Elves');
  use(e, 'du');
  A('Evolutionary Leap takes the first creature card' + w, p.hand.map(i => i.k).join() === 'Grizzly Bears', p.hand.map(i => i.k).join());
  A('the other cards stay in the library' + w, p.lib.length === 3, p.lib.length);
});
T('Elixir of Immortality', w => {
  const e = put('Elixir of Immortality');
  lands('Forest', 2);
  put('Grizzly Bears', p, 'gy');
  const other = put('Hill Giant', q, 'gy');
  const life = p.life;
  use(e, 'H');
  A('5 life' + w, p.life === life + 5);
  A('graveyard and Elixir are in the library' + w, !p.gy.length && p.lib.some(i => i.k === 'Elixir of Immortality') && p.lib.some(i => i.k === 'Grizzly Bears'));
  A("another player's graveyard stays" + w, q.gy.includes(other));
});
T("Tormod's Crypt", w => {
  const c = put("Tormod's Crypt");
  put('Grizzly Bears', q, 'gy');
  put('Grizzly Bears', p, 'gy');
  const f = abilityOf(c, 'G');
  const a = E.abil(p, c, f);
  const src = { ...c };
  E.payAbil(p, c, a);
  E.queue(p, src, [{ ...f, tf: 1 }], { id: c.id, activated: 1 });
  flush();
  A('only the target player loses the graveyard' + w, !q.gy.length && p.gy.length === 2, q.gy.length + '/' + p.gy.length);
});
T('counters as a mana value', w => {
  const b = put('Ratchet Bomb', p, 'bf', { qc: 2 });
  const two = put('Grizzly Bears', q), one = put('Llanowar Elves', q), land = put('Forest', q), mine = put('Runeclaw Bear');
  use(b, 'W');
  A('Ratchet Bomb destroys mana value 2 on every side' + w, !q.bf.includes(two) && !p.bf.includes(mine));
  A('other mana values and lands stay' + w, q.bf.includes(one) && q.bf.includes(land));
  const k = put('Powder Keg', p, 'bf', { qc: 1 });
  const ench = put('Utopia Sprawl', q);
  use(k, 'W');
  A('Powder Keg: creature yes, enchantment no' + w, !q.bf.includes(one) && q.bf.includes(ench));
});
T('Eldrazi Monument', w => {
  const m = put('Eldrazi Monument');
  fire(m, 'u');
  A('no creature: the Monument is sacrificed' + w, !p.bf.includes(m));
  const n = put('Eldrazi Monument'), c = put('Grizzly Bears');
  A('+1/+1 and flying' + w, E.pow(c) === 3 && E.has(c, 'F'));
  fire(n, 'u');
  A('with a creature the Monument stays' + w, p.bf.includes(n));
}, [true]);
T('Blade of the Bloodchief', w => {
  const c = put('Grizzly Bears'), v = put('Vampire Nighthawk'), x = put('Hill Giant', q), y = put('Hill Giant', q);
  const b = on('Blade of the Bloodchief', c);
  E.move(x, 'gy');
  E.strike(y, 'd', q, { id: 0, k: 'Murder' });
  flush();
  A('one counter on a creature that is no Vampire' + w, E.pow(c) >= 3, E.pow(c));
  const before = E.pow(v);
  E.attach(b, v);
  const z = put('Hill Giant', q);
  E.strike(z, 'd', q, { id: 0, k: 'Murder' });
  flush();
  A('two counters on a Vampire' + w, E.pow(v) === before + 2, E.pow(v));
});
T("can't be blocked as a part of the sentence", () => {
  for (const n of ['Distortion Strike', "Taigam's Strike", 'Pym Particles', "Marchesa's Smuggler"]) A(n + ' keeps the evasion', E.find(n).fx.some(f => f.op === 'p' && (f.a[2] || '').includes('0')), fx(n));
  A('Contested Cliffs: only a Beast fights', fx('Contested Cliffs').some(x => x.includes('F,C,Beast')), fx('Contested Cliffs'));
  A('Dawn of the Dead: haste and exile', fx('Dawn of the Dead').some(x => /J,1,Y,Creature,he/.test(x)), fx('Dawn of the Dead'));
}, [true]);
T('return a permanent, not only a land', () => {
  put('Forest');
  p.bf.length = 0;
  const c = put('Grizzly Bears'), m = put('Aviary Mechanic');
  fire(m, 'e');
  A('Aviary Mechanic returns the creature', p.hand.includes(c) || p.hand.some(i => i.id === c.id), p.hand.map(i => i.k).join());
}, [true]);
T('"Activate only as a sorcery" after modes', w => {
  A('Transmogrifying Wand waits for the main phase' + w, E.find('Transmogrifying Wand').fx.filter(f => f.tr[0] === 'a').every(f => f.cnd === 'srs'));
}, [true]);
T('token for the controller of the target', w => {
  const t = put('Hill Giant', q), wand = put('Transmogrifying Wand', p, 'bf', { qc: 3 });
  lands('Forest', 1);
  use(wand, 'K', t.id);
  A('the target is destroyed and its controller gets the Ox' + w, !q.bf.includes(t) && q.bf.some(i => E.card(i).t.includes('Ox')) && !p.bf.some(i => E.card(i).t.includes('Ox')), q.bf.map(i => i.k).join());
}, [true]);
T('more hand-checked cards', w => {
  const v = put('Gratuitous Violence'), c = put('Grizzly Bears'), l = q.life;
  const hit = src => E.apply({ tr: 'S', op: 'L', a: ['2', 'T', 'd'], m: 0, tf: 1 }, p, src, undefined, { id: src.id });
  hit(c);
  A('Gratuitous Violence doubles creature damage' + w, q.life === l - 4, q.life);
  hit(put('Lightning Bolt', p, 'gy'));
  A('but not the damage of a spell' + w, q.life === l - 6, q.life);
  p.bf = [];
  const pod = put("Heroes' Podium"), leg = put('Isamaru, Hound of Konda'), leg2 = put('Kytheon, Hero of Akros');
  const alone = E.pow(leg);
  A("Heroes' Podium: +1 for the one other legendary creature" + w, alone === 3, alone);
  A('the Podium itself does not count' + w, E.pow(leg2) === 3, E.pow(leg2));
  void pod; void v;
});
T('Spiteful Visions', w => {
  put('Spiteful Visions');
  const a = p.life, b = q.life;
  p.lib.length || put('Forest', p, 'lib');
  E.draw(p, 1); flush();
  E.draw(q, 2); flush();
  A('each card drawn costs its player 1' + w, p.life === a - 1 && q.life === b - 2, p.life + '/' + q.life);
});
T('Skyclave Relic', w => {
  const i = put('Skyclave Relic');
  E.queue(p, i, E.find(i.k).fx.filter(f => f.tr === 'e'), { id: i.id, kick: 1 });
  flush();
  const t = p.bf.filter(x => x.tk);
  A('kicked: two tapped tokens' + w, t.length === 2 && t.every(x => x.tap), t.length);
  const j = put('Skyclave Relic');
  fire(j, 'e');
  A('not kicked: none' + w, p.bf.filter(x => x.tk).length === 2);
});
T('Fractal Harness', w => {
  const h = put('Fractal Harness');
  E.queue(p, h, E.find(h.k).fx.filter(f => f.tr === 'e'), { id: h.id, x: 3 });
  flush();
  const t = p.bf.find(x => x.t != null);
  A('a 3/3 Fractal carries the Harness' + w, !!t && E.pow(t) === 3 && h.at === t.id, t && E.pow(t));
});
T('Sun Droplet and Door of Destinies', w => {
  const d = put('Sun Droplet');
  fire(d, 'pdd', { amt: 3 });
  A('three damage, three counters' + w, d.qc === 3, d.qc);
  const door = put('Door of Destinies', p, 'bf', { qc: 2 });
  p.typ = 'Bear';
  const c = put('Grizzly Bears'), x = put('Hill Giant');
  A('Door of Destinies: +2/+2 for the chosen type only' + w, E.pow(c) === 4 && E.pow(x) === 3, E.pow(c) + '/' + E.pow(x));
  void door;
});
T('counters on the new token', () => {
  for (const n of ['Berta, Wise Extrapolator', 'Fractal Anomaly']) A(n, E.find(n).fx.some(f => f.op === 'P' && f.a[1] === 'N'), fx(n));
}, [true]);
console.log(`${ok} ok, ${bad} failed`);
