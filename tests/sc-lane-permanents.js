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
// package 2: triggers of Auras and Equipment, counted upkeeps, monarch
const dies = (i, s) => {
  E.strike(i, 'd', s, { id: 0, k: 'Murder' });
  flush();
};
const hurtBy = (i, src, n) => {
  E.apply({ tr: 'S', op: 'K', a: ['c', '#' + n, '1', '', ''], m: 0, tg: i.id }, p, src, undefined, { id: src.id });
  flush();
};
T('an Aura that destroys what it enchants', w => {
  for (const n of ['Frozen Solid', 'Mire Blight', 'Mortal Wound']) {
    const c = put('Craw Wurm', q), other = put('Craw Wurm', q);
    on(n, c);
    hurtBy(other, put('Shock', p, 'gy'), 1);
    A(n + ': damage to another creature changes nothing' + w, q.bf.includes(c));
    hurtBy(c, put('Shock', p, 'gy'), 1);
    A(n + ' destroys the creature' + w, !q.bf.includes(c));
    A(n + ' leaves the other one' + w, q.bf.includes(other));
  }
});
T('dies with the Aura', w => {
  for (const [n, d] of [['Creature Bond', 4], ['Banewasp Affliction', 4]]) {
    const c = put('Craw Wurm', q), life = q.life, mine = p.life;
    on(n, c);
    dies(c, q);
    A(n + ': loses its toughness in life' + w, q.life === life - d && p.life === mine, q.life);
  }
});
T('lands that die', w => {
  put('Dingus Egg');
  const l = put('Forest', q), life = q.life;
  dies(l, q);
  A('Dingus Egg: 2 damage to its controller' + w, q.life === life - 2, q.life);
  put('Scrapheap');
  const mine = p.life;
  dies(put('Sol Ring'), p);
  A('Scrapheap: 1 life' + w, p.life === mine + 1, p.life);
  dies(put('Sol Ring', q), q);
  A("Scrapheap: not for an opponent's artifact" + w, p.life === mine + 1, p.life);
});
T('rings of the colors', w => {
  for (const [n, yes, no] of [['Ring of Thune', 'Savannah Lions', 'Grizzly Bears'], ['Ring of Valkas', 'Hill Giant', 'Grizzly Bears'], ['Ring of Evos Isle', 'Air Elemental', 'Grizzly Bears'], ['Ring of Kalonia', 'Grizzly Bears', 'Hill Giant'], ['Ring of Xathrid', 'Vampire Nighthawk', 'Grizzly Bears']]) {
    const a = put(yes), b = put(no), r1 = on(n, a), r2 = on(n, b), x = E.pow(a), y = E.pow(b);
    fire(r1, 'u');
    fire(r2, 'u');
    A(n + w, E.pow(a) === x + 1 && E.pow(b) === y, E.pow(a) - x + '/' + (E.pow(b) - y));
  }
});
T('upkeep that counts or compares', w => {
  const win = n => {
    const i = put(n);
    g.over = null;
    fire(i, 'u');
    const r = !!g.over;
    g.over = null;
    for (const s of g.players) Object.assign(s, { dead: false, lost: 0 });
    p.bf = p.bf.filter(x => x !== i);
    return r;
  };
  p.life = 2;
  A('Near-Death Experience: not at 2 life' + w, !win('Near-Death Experience'));
  put('Forest');
  A('Barren Glory: not with another permanent' + w, !win('Barren Glory'));
  for (let k = 0; k < 19; k++) put('Grizzly Bears', p, 'gy');
  A('Mortal Combat: not at 19' + w, !win('Mortal Combat'));
  p.life = 40;
  const s = put('Second Chance');
  fire(s, 'u');
  A('Second Chance: stays above 5 life' + w, p.bf.includes(s));
  p.life = 5;
  fire(s, 'u');
  A('Second Chance: sacrificed at 5' + w, !p.bf.includes(s));
  const arrows = put('Serrated Arrows', p, 'bf', { qc: 1 });
  fire(arrows, 'u');
  A('Serrated Arrows stay with a counter' + w, p.bf.includes(arrows));
  arrows.qc = 0;
  fire(arrows, 'u');
  A('Serrated Arrows go without' + w, !p.bf.includes(arrows));
});
T('winning at the upkeep', () => {
  for (const [n, f] of [['Near-Death Experience', () => (p.life = 1)], ['Barren Glory', () => 0], ['Mortal Combat', () => { for (let k = 0; k < 20; k++) put('Grizzly Bears', p, 'gy'); }]]) {
    p.bf = [];
    p.hand = [];
    f();
    const i = put(n);
    g.over = null;
    fire(i, 'u');
    A(n + ' wins', !!g.over);
    g.over = null;
    for (const s of g.players) Object.assign(s, { dead: false });
    p.life = 40;
  }
}, [true]);
T('the five Sanctuaries: one color, both, none', w => {
  const i = put('Dega Sanctuary');
  const step = () => {
    const l = p.life;
    fire(i, 'u');
    return p.life - l;
  };
  A('none' + w, step() === 0);
  put('Hill Giant');
  A('one color: 2 life' + w, step() === 2);
  put('Vampire Nighthawk');
  A('both colors: 4 life' + w, step() === 4);
});
T('monarch or not', w => {
  const i = put('Court of Embereth');
  put('Grizzly Bears');
  g.mon = 1;
  let l = q.life;
  fire(i, 'u');
  A('Court of Embereth without the monarchy: only the Knight' + w, q.life === l && p.bf.length === 3, q.life);
  g.mon = 0;
  l = q.life;
  fire(i, 'u');
  A('as the monarch: damage with the new Knight counted' + w, q.life === l - 3, l - q.life);
});
T('equipment triggers', w => {
  const c = put('Grizzly Bears'), b = put('Mage Slayer');
  E.attach(b, c);
  g.cb = { p: 0, atks: [{ id: c.id, def: 1 }], bl: {} };
  const l1 = q.life, l2 = r.life;
  fire(b, 'xk', { subj: E.info(c), xc: 0, def: 1 });
  A('Mage Slayer hits only the defending player' + w, q.life === l1 - 2 && r.life === l2, q.life + '/' + r.life);
  const t = put("Reaper's Talisman");
  E.attach(t, c);
  const before = q.life;
  fire(t, 'xk', { subj: E.info(c), xc: 0, def: 1 });
  A("Reaper's Talisman alone: 2 life" + w, q.life === before - 2 && E.has(c, 'D'), q.life);
  const d = put('Hill Giant');
  g.cb.atks.push({ id: d.id, def: 1 });
  const again = q.life;
  fire(t, 'xk', { subj: E.info(c), xc: 0, def: 1 });
  A("Reaper's Talisman with a second attacker: none" + w, q.life === again, q.life);
  g.cb = null;
});
T('attach to the new token', w => {
  const b = put('Ancestral Blade');
  fire(b, 'e');
  const t = p.bf.find(x => x.t != null);
  A('the Soldier carries the Blade' + w, !!t && b.at === t.id && E.pow(t) === 2);
  A('Foot Chopper keeps asking' + w, !auto('Foot Chopper'));
});
T('Paradox Zone', w => {
  const z = put('Paradox Zone', p, 'bf', { qc: 3 });
  fire(z, 'z');
  const t = p.bf.find(x => x.t != null);
  A('counters doubled, then a Fractal of that size' + w, z.qc === 6 && !!t && E.pow(t) === 6, z.qc + '/' + (t && E.pow(t)));
});
console.log(`${ok} ok, ${bad} failed`);
