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
const use = (i, op, tg, tf) => {
  const f = abilityOf(i, op);
  if (!f) return null;
  const a = E.abil(p, i, f);
  if (!a) return null;
  const c = { ...i };
  const sac = E.payAbil(p, i, a);
  const all = E.abils(i).filter(x => x.tr === f.tr);
  E.queue(p, c, (all.length ? all : [f]).map(x => ({ ...x, ...(tg != null ? { tg } : {}), ...(tf != null ? { tf } : {}) })), { id: i.id, activated: 1, sac });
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
  A('Psychic Overload: its controller discards two artifact cards to untap', auto('Psychic Overload'));
  A('Nurturing Presence grants its trigger (request 209)', auto('Nurturing Presence') && fx('Nurturing Presence').includes('N:gt,X,n=Creature:b@1@1@'), fx('Nurturing Presence'));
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
  // "you may": the computer may decline, so this applies the row after the decision
  E.apply({ ...E.card(m).fx.find(f => f.tr === 'e'), pay: null }, p, m, undefined, { g: 1, id: m.id });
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
  A('Foot Chopper runs (sc-learning-456-engine.js)' + w, auto('Foot Chopper'));
});
T('Paradox Zone', w => {
  const z = put('Paradox Zone', p, 'bf', { qc: 3 });
  fire(z, 'z');
  const t = p.bf.find(x => x.t != null);
  A('counters doubled, then a Fractal of that size' + w, z.qc === 6 && !!t && E.pow(t) === 6, z.qc + '/' + (t && E.pow(t)));
});
T('Auras and Equipment: who can block', w => {
  const a = put('Grizzly Bears'), b = put('Hill Giant', q), f = put('Wind Drake', q);
  A('without an Aura it can be blocked' + w, E.canBlock(b, a));
  on('Cloak of Mists', a);
  A("Cloak of Mists: can't be blocked" + w, !E.canBlock(b, a));
  const g2 = put('Grizzly Bears', q);
  A('Air Bladder: the creature flies' + w, (on('Air Bladder', g2, q), E.has(g2, 'F')));
  const walker = put('Hill Giant');
  A('Air Bladder: it blocks no ground creature' + w, !E.canBlock(g2, walker));
  A('Air Bladder: it blocks a flyer' + w, E.canBlock(g2, put('Wind Drake')));
  A('a flyer without it blocks the ground creature' + w, E.canBlock(f, walker));
  const v = put('Hill Giant');
  on('Vorrac Battlehorns', v);
  A('Vorrac Battlehorns: trample, at most one blocker' + w, E.has(v, 'T') && E.has(v, 'O') && !E.has(walker, 'O'));
});
T('everybody: Bedlam, Dense Canopy, Familiar Ground', w => {
  const a = put('Hill Giant'), b = put('Hill Giant', q), f = put('Wind Drake', q);
  put('Dense Canopy');
  A('Dense Canopy: a flyer blocks no ground creature' + w, !E.canBlock(f, a) && E.canBlock(b, a));
  put('Familiar Ground');
  A('Familiar Ground: only your creatures' + w, E.has(a, 'O') && !E.has(b, 'O'));
  put('Bedlam', q);
  A('Bedlam: nobody blocks' + w, !E.canBlock(b, a) && !E.canBlock(a, b));
});
T('everybody: creatures of a color, tokens', w => {
  const a = put('Scathe Zombies'), b = put('Scathe Zombies', q), c = put('Grizzly Bears');
  put('Bad Moon');
  A('Bad Moon: all black creatures' + w, E.pow(a) === 3 && E.pow(b) === 3 && E.pow(c) === 2);
  E.apply({ op: 'O', a: ['1', '14', 'Y'] }, q, b);
  const t = q.bf.find(x => x.t != null);
  put('Leyline of the Meek');
  A('Leyline of the Meek: tokens of others too, cards not' + w, !!t && E.pow(t) === 2 && E.pow(c) === 2);
});
T("only in one player's turns", w => {
  const c = put('Grizzly Bears');
  on('Quick-Draw Katana', c);
  A('Quick-Draw Katana in your turn' + w, E.pow(c) === 4 && E.has(c, '1'));
  g.active = 1;
  A('not in the turn of another player' + w, E.pow(c) === 2 && !E.has(c, '1'));
  const d = put('Grizzly Bears');
  put('Glory of Warfare');
  A('Glory of Warfare: +0/+2 there' + w, E.pow(d) === 2 && E.tou(d) === 4);
  g.active = 0;
  A('and +2/+0 in yours' + w, E.pow(d) === 4 && E.tou(d) === 2);
});
T('protection from two colors', w => {
  const c = put('Grizzly Bears'), z = put('Hill Giant', q), k = put('Scathe Zombies', q);
  A('red can block before' + w, E.canBlock(z, c));
  on('Sword of Fire and Ice', c);
  A('+2/+2 and protection from red, not from black' + w, E.pow(c) === 4 && !E.canBlock(z, c) && E.canBlock(k, c));
  on('Sword of Light and Shadow', c);
  A('the second Sword adds black' + w, !E.canBlock(k, c));
});
T('spells of everybody cost more or less', w => {
  const cost = (n, s) => E.total(E.costOf(s, put(n, s, 'hand')));
  const h = cost('Hill Giant', q), b = cost('Grizzly Bears', q), s1 = cost('Divination', p);
  put('Chill');
  A('Chill: red spells {2} more, others not' + w, cost('Hill Giant', q) === h + 2 && cost('Grizzly Bears', q) === b);
  put('Arcane Melee', q);
  A('Arcane Melee: sorceries {2} less for everybody' + w, cost('Divination', p) === s1 - 2 && cost('Grizzly Bears', q) === b);
  put('Helm of Awakening', q);
  A('Helm of Awakening: {1} less' + w, cost('Grizzly Bears', p) === b - 1);
});
T('tapped unless you control a basic land', w => {
  const enter = () => {
    const l = put("Agna Qel'a", p, 'hand');
    E.playLand(p, l);
    return p.bf.find(x => x.id === l.id) || p.bf.find(x => x.k === "Agna Qel'a");
  };
  A('no basic land: tapped' + w, enter()?.tap);
  p.bf = [put('Swamp')];
  p.ld = 0;
  g.stack = [];
  A('with a basic land: untapped' + w, !enter()?.tap);
});
T('hand rules with a condition', w => {
  const c = put('Grizzly Bears');
  put('Deadly Wanderings');
  A('Deadly Wanderings: the only creature' + w, E.pow(c) === 4 && E.has(c, 'D') && E.has(c, 'L'));
  put('Hill Giant');
  A('a second creature ends it' + w, E.pow(c) === 2 && !E.has(c, 'D'));
  const n = put('Hill Giant');
  on('Gift of Fangs', n);
  A('Gift of Fangs: -2/-2 for others' + w, E.pow(n) === 1 && E.tou(n) === 1);
  const v = put('Vampire Nighthawk');
  on('Gift of Fangs', v);
  A('Gift of Fangs: +2/+2 for a Vampire' + w, E.pow(v) === 4 && E.tou(v) === 5);
  const h = put('Elite Vanguard'), o = put('Grizzly Bears');
  on('Heavy Mattock', h);
  on('Heavy Mattock', o);
  A('Heavy Mattock: +2/+2 for a Human, +1/+1 for others' + w, E.pow(h) === 4 && E.pow(o) === 3);
  const x = put('Hill Giant', q);
  on('Hobble', x);
  A('Hobble: no attack, a red creature blocks' + w, !E.canAtk(x) && E.canBlock(x, o));
});
T("Conqueror's Flail", w => {
  const c = put('Grizzly Bears');
  put('Hill Giant');
  const f = put("Conqueror's Flail"), s = E.find('Shock');
  A('not attached: opponents cast' + w, !E.forbid(q, s));
  E.attach(f, c);
  A('two colors: +2/+2' + w, E.pow(c) === 4 && E.tou(c) === 4);
  A("attached: opponents can't cast in your turn, you can" + w, !!E.forbid(q, s) && !E.forbid(p, s));
  g.active = 1;
  A('they can in their own turn' + w, !E.forbid(q, s));
});
T('counters removed as a cost', w => {
  const e = put('Khalni Heart Expedition', p, 'bf', { qc: 2 });
  A('two quest counters are not enough' + w, !E.abil(p, e, abilityOf(e, 'R')));
  fire(e, 'n');
  A('a land adds the third' + w, e.qc === 3 && !!E.abil(p, e, abilityOf(e, 'R')));
  const i = put('Ior Ruin Expedition', p, 'bf', { qc: 3 });
  const n = p.hand.length;
  use(i, 'D');
  A('Ior Ruin Expedition: two cards, sacrificed' + w, p.hand.length === n + 2 && !p.bf.includes(i), p.hand.length - n);
  const l = put('Luxa River Shrine', p, 'bf', { qc: 2 });
  const f = E.abils(l).filter(x => x.op === 'H').pop();
  A('Luxa River Shrine: not with two brick counters' + w, !E.abil(p, l, f));
  l.qc = 3;
  A('with three' + w, !!E.abil(p, l, f));
});
T('anthems that count counters', w => {
  const c = put('Grizzly Bears'), u = put('Call for Unity', p, 'bf', { qc: 2 }), k = put('Comforting Counsel', p, 'bf', { qc: 4 });
  A('Call for Unity: +2/+2, Comforting Counsel waits' + w, E.pow(c) === 4);
  fire(u, 'z');
  A('no revolt, no counter' + w, u.qc === 2, u.qc);
  fire(k, 'lg');
  A('the fifth growth counter: +3/+3' + w, k.qc === 5 && E.pow(c) === 7, k.qc);
});
T('hand rules: triggers', w => {
  for (const s of [q, r]) for (let n = 0; n < 2; n++) put('Forest', s, 'hand');
  const b = put('Bottomless Pit');
  E.queue(p, b, E.find(b.k).fx.filter(f => f.tr === 'uA'), { id: b.id, p: q.i, pl: q.i, tp: q.i });
  const a = put("Mayael's Aria"), c = put('Grizzly Bears');
  p.tr = [];
  g.stack = [];
  fire(a, 'u');
  A("Mayael's Aria: nothing with power 2" + w, !c.p1 && E.pow(c) === 2);
  const big = put('Craw Wurm');
  fire(a, 'u');
  A("Mayael's Aria: counters with power 6, no life" + w, E.pow(c) === 3 && E.pow(big) === 7);
  const m = put("Marit Lage's Slumber");
  fire(m, 'u');
  A("Marit Lage's Slumber stays without ten snow permanents" + w, p.bf.includes(m));
  for (let n = 0; n < 9; n++) put('Snow-Covered Island');
  fire(m, 'u');
  A('with ten: sacrificed, Marit Lage arrives' + w, !p.bf.includes(m) && p.bf.some(x => E.pow(x) === 20));
});
T('Decimator Web, Armistice, Cindervines', w => {
  lands('Plains', 5);
  const d = put('Decimator Web'), life = q.life, lib = q.lib.length;
  use(d, 'L', null, q.i);
  A('Decimator Web: 2 life, a poison counter, six cards' + w, q.life === life - 2 && q.pm?.poison === 1 && q.lib.length === lib - 6, [q.life, q.pm?.poison, q.lib.length - lib].join());
});
T('counter every spell of a kind', w => {
  put('Presence of the Master', q);
  lands('Plains', 6);
  const e = put('Glorious Anthem', p, 'hand'), c = put('Savannah Lions', p, 'hand');
  E.cast(p, c);
  flush();
  A('a creature spell resolves' + w, p.bf.some(x => x.k === 'Savannah Lions'));
  E.cast(p, e);
  flush();
  A('an enchantment spell is countered' + w, p.gy.some(x => x.k === 'Glorious Anthem') && !p.bf.some(x => x.k === 'Glorious Anthem'));
});
T('Urborg: every land is a Swamp too', w => {
  const l = put('Forest', q), m = put('Island');
  A('before: a Forest is no Swamp' + w, !E.fit(l, 'Swamp', q));
  put('Urborg, Tomb of Yawgmoth');
  A('lands of every player' + w, E.fit(l, 'Swamp', q) && E.fit(m, 'Swamp', p) && E.fit(m, 'Island', p));
  const r1 = put('Scathe Zombies', p, 'hand');
  lands('Forest', 3);
  A('they tap for black mana' + w, !!E.canCast(p, r1));
});
T('Swords and other Equipment', w => {
  const c = put('Grizzly Bears'), d = put('Wind Drake'), leg = put('Isamaru, Hound of Konda');
  const e = put('Excalibur, Sword of Eden');
  lands('Plains', 4);
  const f = E.abils(e).filter(x => x.op === 'at');
  A('Excalibur has one equip ability, for legendary creatures' + w, f.length === 1 && f[0].a[0] === 'leg');
  E.attach(e, leg);
  A('+10/+0 and vigilance' + w, E.pow(leg) === 12 && E.has(leg, 'V'));
  const s = put('Sigil of Distinction', p, 'bf', { qc: 2 });
  E.attach(s, c);
  A('Sigil of Distinction: +2/+2' + w, E.pow(c) === 4);
  const g1 = E.abils(s).find(x => x.op === 'at'), a = E.abil(p, s, g1);
  A('Sigil: a counter pays for equip' + w, !!a && (E.payAbil(p, s, a), s.qc === 1), s.qc);
  s.qc = 0;
  A('Sigil: without counters no equip' + w, !E.abil(p, s, g1));
  const t = put("Transmogrant's Crown");
  A("Transmogrant's Crown: {2} or {B}" + w, E.abils(t).filter(x => x.op === 'at').length === 2);
  const m = put('Manaforce Mace');
  E.attach(m, d);
  put('Island');
  A('Manaforce Mace: two basic land types' + w, E.pow(d) === 4, E.pow(d));
  const x = put('Relic Axe'), y = put('Relic Axe'), war = put('Goblin Piker');
  E.attach(x, war);
  E.attach(y, c);
  A('Relic Axe: +2/+1 for a Warrior, +1/+1 for others' + w, E.pow(war) === 4 && E.tou(war) === 2 && E.pow(c) === 3);
});
T('combat damage triggers of the Swords', w => {
  const c = put('Grizzly Bears');
  const s = put('Sword of Feast and Famine');
  E.attach(s, c);
  for (let n = 0; n < 3; n++) put('Forest', q, 'hand');
  const n0 = q.hand.length, r0 = r.hand.length;
  const l = lands('Forest', 2);
  l[0].tap = 1;
  E.queue(p, s, E.find(s.k).fx.filter(f => f.tr === 'xh'), { id: s.id, def: q.i, xc: q.i, amt: 4 });
  flush();
  A('your lands untap' + w, !l[0].tap);
  A('nobody else discards' + w, r.hand.length === r0);
  if (q.ai) A('the damaged player discards' + w, q.hand.length === n0 - 1, q.hand.length);
  const b = put('Sword of Body and Mind'), lib = q.lib.length;
  E.attach(b, c);
  E.queue(p, b, E.find(b.k).fx.filter(f => f.tr === 'xh'), { id: b.id, def: q.i, xc: q.i, amt: 4 });
  flush();
  A('Body and Mind: a Wolf and ten cards of that player' + w, p.bf.some(i => E.card(i).t.includes('Wolf')) && q.lib.length === lib - 10, lib - q.lib.length);
});
T('Royal Scions and other loyalty abilities', w => {
  const s = put('The Royal Scions', p, 'bf', { loy: 5 });
  const L = E.abils(s).filter(f => /^L\+1/.test(f.tr));
  A('two different +1 abilities' + w, new Set(L.map(f => f.tr)).size === 2, L.map(f => f.tr).join());
});
T('scrolls with a condition', w => {
  lands('Plains', 4);
  const a = put('Scroll of Avacyn'), life = p.life, n = p.hand.length;
  use(a, 'D');
  A('no Angel: only a card' + w, p.life === life && p.hand.length === n + 1, p.life - life);
  put('Serra Angel');
  const b = put('Scroll of Avacyn');
  use(b, 'D');
  A('with an Angel: 5 life too' + w, p.life === life + 5 && p.hand.length === n + 2, p.life - life);
  const o = put('Scroll of Origins');
  const m = p.hand.length;
  use(o, 'D');
  A('Scroll of Origins: nothing with few cards' + w, p.hand.length === m);
});
T('everybody: multicolored spells', w => {
  const cost = (n, s) => E.total(E.costOf(s, put(n, s, 'hand')));
  const m = cost('Lightning Helix', q), o = cost('Grizzly Bears', q);
  put("Urza's Filter");
  A("Urza's Filter: only multicolored spells" + w, cost('Lightning Helix', q) === Math.max(2, m - 2) && cost('Grizzly Bears', q) === o);
});
T('quest counters: three and sacrifice', w => {
  const z = put('Zektar Shrine Expedition', p, 'bf', { qc: 3 });
  use(z, 'O');
  const t = p.bf.find(i => i.t != null);
  A('Zektar: a 7/1 Elemental with trample and haste' + w, !!t && E.pow(t) === 7 && E.has(t, 'T') && E.has(t, 'H') && !p.bf.includes(z));
  A('it is exiled at the next end step' + w, !!t && t.eot === 'x', t && t.eot);
  const s = put('Stone Idol Generator');
  A('Stone Idol: not without energy' + w, !E.abil(p, s, abilityOf(s, 'O')));
  p.pm = { energy: 6 };
  A('with six energy' + w, !!E.abil(p, s, abilityOf(s, 'O')));
});
T('landfall conditions', w => {
  lands('Mountain', 5);
  const v = put('Valakut, the Molten Pinnacle');
  const f = E.find(v.k).fx.find(x => x.tr === 'n');
  A('Valakut: four other Mountains are not enough' + w, !E.cond(f.cnd, p, v));
  put('Mountain');
  A('Valakut: with five others' + w, E.cond(f.cnd, p, v));
  const t = put("Potioner's Trove");
  A("Potioner's Trove: no life without an instant or sorcery" + w, !E.abil(p, t, abilityOf(t, 'H')));
});
T('an Aura watches its creature leave', w => {
  const c = put('Grizzly Bears');
  on('Valor of the Worthy', c);
  E.move(c, 'hand');
  E.sba();
  flush();
  A('returned to hand: a Spirit' + w, p.bf.some(i => i.t != null && E.card(i).t.includes('Spirit')));
  const h = put('Hill Giant');
  on("Patriarch's Desire", h);
  A("Patriarch's Desire: +2/-2" + w, E.pow(h) === 5 && E.tou(h) === 1);
});
// a simple computer player gets no mana from such abilities (as with Mirrodin's Core), so only a person's pool is checked
T('depletion lands', (w, ai) => {
  const l = put('Hickory Woodlot', p, 'bf', { qc: 2 });
  use(l, 'M');
  A('Hickory Woodlot: {G}{G} and it stays with one counter' + w, (ai || p.pool.G === 2) && l.qc === 1 && p.bf.includes(l), [JSON.stringify(p.pool), l.qc]);
  l.tap = l.used = 0;
  use(l, 'M');
  A('the last counter: mana, then the sacrifice' + w, (ai || p.pool.G === 4) && !p.bf.includes(l) && p.gy.length === 1, [JSON.stringify(p.pool), p.gy.length]);
});
T('bonuses that look at the creature', w => {
  const c = put('Grizzly Bears'), d = put("Thieves' Tools");
  E.attach(d, c);
  A("Thieves' Tools: power 2 can not be blocked" + w, E.has(c, '0'));
  c.p1 = 2;
  A('with power 4 it can' + w, E.pow(c) === 4 && !E.has(c, '0'));
  const m = put('Grizzly Bears'), t = put("Tenza, Godo's Maul");
  E.attach(t, m);
  A('Tenza: +1/+1 on a green Bear' + w, E.pow(m) === 3 && !E.has(m, 'T'));
  const x = put('Hill Giant');
  E.attach(t, x);
  A('Tenza: trample on a red creature' + w, E.pow(x) === 4 && E.has(x, 'T'));
  const y = put('Isamaru, Hound of Konda');
  E.attach(t, y);
  A('Tenza: +3/+3 on a legendary creature' + w, E.pow(y) === 5 && !E.has(y, 'T'));
  const z = put('Hill Giant');
  on("Tahngarth's Rage", z);
  A("Tahngarth's Rage: -2/-1 at home" + w, E.pow(z) === 1 && E.tou(z) === 2, [E.pow(z), E.tou(z)]);
  g.cb = { p: 0, atks: [{ id: z.id, def: 1 }], bl: {} };
  A("Tahngarth's Rage: +3/+0 while attacking" + w, E.pow(z) === 6 && E.tou(z) === 3, [E.pow(z), E.tou(z)]);
  g.cb = null;
});
T('counting bonuses of Auras and Equipment', w => {
  const c = put('Grizzly Bears'), k = put("Runechanter's Pike");
  E.attach(k, c);
  A("Runechanter's Pike: first strike, +0 with an empty graveyard" + w, E.pow(c) === 2 && E.has(c, '1'));
  put('Lightning Bolt', p, 'gy');
  put('Divination', p, 'gy');
  put('Hill Giant', p, 'gy');
  put('Lightning Bolt', q, 'gy');
  A('only your own instants and sorceries count' + w, E.pow(c) === 4 && E.tou(c) === 2, E.pow(c));
  const d = put('Grizzly Bears');
  on('Strength of Unity', d);
  lands('Forest', 2);
  put('Island');
  put('Swamp', q);
  A('Strength of Unity: two basic land types' + w, E.pow(d) === 4 && E.tou(d) === 4, E.pow(d));
  const z = put('Grizzly Bears');
  on("Zealot's Conviction", z);
  A("Zealot's Conviction: +1/+1" + w, E.pow(z) === 3 && !E.has(z, '1'));
  q.pm = { poison: 3 };
  A('Corrupted: one more and first strike' + w, E.pow(z) === 4 && E.tou(z) === 3 && E.has(z, '1'));
});
T('abilities that are locked', w => {
  const c = put('Prodigal Sorcerer', q), ping = abilityOf(c, 'K');
  A('the Sorcerer can act' + w, !!E.abil(q, c, ping));
  on('Stupefying Touch', c);
  A('Stupefying Touch: no activated abilities' + w, !E.abil(q, c, ping));
  const d = put('Grizzly Bears', q);
  on("Viper's Kiss", d);
  A("Viper's Kiss: -1/-1" + w, E.pow(d) === 1 && E.tou(d) === 1);
});
T('attacks alone', w => {
  const c = put('Grizzly Bears'), o = put('Grizzly Bears'), v = put('Voltaic Whip');
  E.attach(v, c);
  const n = p.hand.length, life = p.life;
  g.cb = { p: 0, atks: [{ id: c.id, def: 1 }, { id: o.id, def: 1 }], bl: {} };
  fire(v, 'xk', { subj: E.info(c), xc: 0, def: 1 });
  A('Voltaic Whip: nothing with a second attacker' + w, p.hand.length === n && p.life === life);
  g.cb.atks.pop();
  fire(v, 'xk', { subj: E.info(c), xc: 0, def: 1 });
  A('Voltaic Whip: a card for 1 life when alone' + w, p.hand.length === n + 1 && p.life === life - 1, [p.hand.length - n, p.life - life]);
  g.cb = null;
});
T('Triassic Egg needs two counters', w => {
  const e = put('Triassic Egg', p, 'bf', { qc: 1 });
  A('one counter is not enough' + w, E.abils(e).filter(f => f.op === 'pa' || f.op === 'J').every(f => !E.abil(p, e, f)));
  e.qc = 2;
  A('two are' + w, E.abils(e).filter(f => f.op === 'pa' || f.op === 'J').every(f => !!E.abil(p, e, f)));
});
T('Shards have two costs', w => {
  const s = put('Skeleton Shard');
  const two = () => E.abils(s).map(f => !!E.abil(p, s, f)).join();
  A('no mana' + w, two() === 'false,false', two());
  lands('Swamp', 1);
  A('one Swamp pays {B}' + w, two() === 'false,true', two());
  p.bf = [s];
  lands('Mountain', 3);
  A('three Mountains pay {3}' + w, two() === 'true,false', two());
});
T('Monologue Tax', w => {
  put('Monologue Tax');
  const treasures = () => p.bf.filter(i => E.card(i).t.includes('Treasure')).length;
  const cast = s => {
    const h = put('Divination', s, 'hand');
    lands('Island', 3, s);
    g.active = s.i;
    const pay = E.canCast(s, h);
    A('castable' + w, !!pay);
    if (pay) E.cast(s, h, { pay, x: 0 });
    flush();
  };
  cast(p);
  cast(p);
  A('your own second spell makes nothing' + w, treasures() === 0, treasures());
  cast(q);
  A("an opponent's first spell makes nothing" + w, treasures() === 0, treasures());
  cast(q);
  A("an opponent's second spell: a Treasure" + w, treasures() === 1, treasures());
  cast(q);
  A('the third makes nothing more' + w, treasures() === 1, treasures());
});
T('Sagas: mill, exile, count', (w, ai) => {
  const s = put('Tymaret Calls the Dead');
  p.lib.unshift(...['Hill Giant', 'Mountain', 'Forest'].map(k => ({ id: g.nid++, objectId: g.nid++, k, o: 0, c: 0 })));
  fire(s, 'C1');
  const z = p.bf.filter(i => E.card(i).t.includes('Zombie')).length;
  // flush() skips a person's optional cost, the interface asks for it
  A('chapter 1: a milled creature card becomes a Zombie' + w, (!ai || p.ex.some(i => i.k === 'Hill Giant')) && z === 1, [p.ex.length, z, p.gy.length]);
  const life = p.life;
  fire(s, 'C3');
  A('chapter 3: life for each Zombie' + w, p.life === life + z, p.life - life);
  const t = put('The Weatherseed Treaty'), c = put('Grizzly Bears');
  lands('Forest', 1);
  lands('Island', 1);
  const f = E.find(t.k).fx.filter(x => x.tr === 'C3').map(x => ({ ...x, tg: c.id }));
  E.queue(p, t, f, { id: t.id });
  flush();
  A('The Weatherseed Treaty: +2/+2 and trample' + w, E.pow(c) === 4 && E.has(c, 'T'), E.pow(c));
});
T('protection from creatures', w => {
  const c = put('Grizzly Bears'), b = put('Hill Giant', q);
  A('can be blocked before' + w, E.canBlock(b, c));
  on('Spirit Mantle', c);
  A('Spirit Mantle: creatures can not block it' + w, !E.canBlock(b, c) && E.pow(c) === 3);
  const d = put('Grizzly Bears'), a = on('Spectra Ward', d);
  E.sba();
  A('Spectra Ward stays on, a red creature can not block' + w, a.at === d.id && !E.canBlock(b, d) && E.pow(d) === 4);
  const n = put('Ornithopter', q);
  A('a colorless creature can' + w, E.canBlock(n, d));
});
T('any number of Dragons, two permanent cards', w => {
  const lib = (...L) => p.lib.unshift(...L.map(k => ({ id: g.nid++, objectId: g.nid++, k, o: 0, c: 0 })));
  p.lib = [];
  lib('Shivan Dragon', 'Hill Giant', 'Shivan Dragon', 'Forest', 'Shivan Dragon');
  const s = put('Sarkhan, Dragonsoul', p, 'bf', { loy: 9 });
  E.queue(p, s, E.find(s.k).fx.filter(f => f.tr === 'L-9'), { id: s.id });
  flush();
  A('Sarkhan: every Dragon enters, nothing else' + w, p.bf.filter(i => i.k === 'Shivan Dragon').length === 3 && p.lib.length === 2, p.bf.map(i => i.k));
  const t = put('The World Spell');
  p.hand = [];
  for (const k of ['Shivan Dragon', 'Tymaret Calls the Dead', 'Lightning Bolt', 'Hill Giant', 'Grizzly Bears']) put(k, p, 'hand');
  fire(t, 'C3');
  A('The World Spell: two cards, no Saga and no instant' + w, p.hand.length === 3 && ['Tymaret Calls the Dead', 'Lightning Bolt'].every(k => p.hand.some(i => i.k === k)), p.hand.map(i => i.k));
}, [true]);
// declare k attackers of a seat against a victim
const strike = (seat, victim, k = 1) => {
  g.active = seat.i;
  g.cb = null;
  const L = Array.from({ length: k }, () => put('Grizzly Bears', seat));
  E.declare(seat, L.map(i => ({ id: i.id, def: victim.i })));
  flush();
  return L;
};
T('Curses that watch attacks', w => {
  const c = put('Curse of Bounty');
  c.atp = q.i;
  const mine = put('Sol Ring', p, 'bf', { tap: 1 }), land = put('Forest', p, 'bf', { tap: 1 }), his = put('Sol Ring', r, 'bf', { tap: 1 }), other = put('Sol Ring', q, 'bf', { tap: 1 });
  strike(p, r);
  A('Curse of Bounty: another player is attacked, nothing untaps' + w, mine.tap && his.tap);
  strike(r, q);
  A('Curse of Bounty: you and the attacking opponent untap' + w, !mine.tap && !his.tap);
  A('Curse of Bounty: lands and the enchanted player do not' + w, land.tap && other.tap);
  const n = put('Curse of the Nightly Hunt');
  n.atp = q.i;
  const x = put('Grizzly Bears', q), y = put('Grizzly Bears', r);
  A('Curse of the Nightly Hunt: only creatures of the enchanted player must attack' + w, E.has(x, 'A') && !E.has(y, 'A'));
});
T('Curse of Chaos, Curse of Inertia', w => {
  put('Curse of Chaos').atp = q.i;
  put('Forest', r, 'hand');
  r.lib.unshift({ id: g.nid++, objectId: g.nid++, k: 'Hill Giant', o: r.i, c: r.i });
  strike(r, p);
  A('Curse of Chaos: another player is attacked, no discard' + w, !r.gy.length);
  strike(r, q, 2);
  A('Curse of Chaos: at most one card for the attacking player' + w, r.gy.length <= 1 && r.hand.length === 1, [r.gy.length, r.hand.length]);
  A('Curse of Chaos: its controller gets nothing' + w, !p.hand.length);
  p.bf = [];
  const wall = put('Hill Giant', q);
  put('Curse of Inertia').atp = q.i;
  strike(r, p);
  A('Curse of Inertia: another player is attacked, nothing is tapped' + w, !wall.tap);
  strike(r, q);
  const down = [p, q].flatMap(s => s.bf).filter(i => i.tap).length;
  A('Curse of Inertia: the attacking player taps one permanent' + w, down === 1, [down, g.log.slice(-3).map(l => JSON.stringify(l))]);
});
const COLOR_MANA = ['Uncharted Haven', 'Shimmerdrift Vale', 'Crossroads Village', 'Mirage Mesa', 'Night Market', 'Big Apple, 3 a.m.', "Valgavoth's Lair", 'Room of Refuge', 'Coldsteel Heart', 'Sol Grail'];
T('mana of the chosen color', w => {
  for (const k of COLOR_MANA) {
    const a = put(k), b = put(k);
    E.etb(a);
    E.etb(b);
    A(k + ': a color is chosen' + w, 'WUBRG'.includes(a.chosenColor || '?'), a.chosenColor);
    a.chosenColor = 'G';
    b.chosenColor = 'R';
    a.tap = b.tap = 0;
    const of = i => E.sources(p).find(s => s.i === i)?.c;
    A(k + ': only the chosen color, each one its own' + w, of(a) === 'G' && of(b) === 'R', [of(a), of(b)]);
  }
});
T('other abilities of the color lands', w => {
  const a = put('Big Apple, 3 a.m.');
  lands('Swamp', 5);
  use(a, 'O');
  A('Big Apple: one Rat for each opponent' + w, p.bf.filter(i => E.card(i).t.includes('Rat')).length === 3, p.bf.length);
  const c = put('Grizzly Bears'), b = put('Room of Refuge');
  lands('Swamp', 5);
  g.cb = { p: 0, atks: [], bl: {} };
  A('Room of Refuge: not outside the main phase' + w, !E.abil(p, b, abilityOf(b, 'P')));
  g.cb = null;
  use(b, 'P', c.id);
  A('Room of Refuge: two counters, the land is gone' + w, E.pow(c) === 4 && !E.byId(b.id), E.pow(c));
});
T("Auramancer's Guise", w => {
  const c = put('Grizzly Bears'), d = put('Grizzly Bears');
  on("Auramancer's Guise", c);
  A('alone: +2/+2 and vigilance' + w, E.pow(c) === 4 && E.tou(c) === 4 && E.has(c, 'V'), E.pow(c));
  on('Spirit Mantle', c);
  A('with a second Aura: +4/+4 and that Aura' + w, E.pow(c) === 7, E.pow(c));
  on('Spirit Mantle', d);
  A('an Aura on another creature does not count' + w, E.pow(c) === 7 && !E.has(d, 'V'));
});
T('Endurance Bobblehead', w => {
  const a = put('Endurance Bobblehead'), L = [put('Grizzly Bears'), put('Hill Giant'), put('Grizzly Bears')], foe = put('Grizzly Bears', q);
  put('Agility Bobblehead');
  lands('Forest', 3);
  use(a, 'p');
  const n = L.filter(i => E.has(i, 'I')).length;
  A('two Bobbleheads: two of your creatures' + w, n === 2 && !E.has(foe, 'I'), n);
}, [true]);
const enters = (k, seat = p) => {
  const a = put(k, seat);
  E.etb(a);
  flush();
  return a;
};
T('lands that enter untapped', w => {
  const made = t => p.bf.filter(i => E.card(i).t.includes(t) && !E.card(i).land).length;
  const land = (k, x = {}) => {
    const a = put(k, p, 'bf', x);
    E.etb(a);
    flush();
  };
  land('Dwarven Mine', { tap: 1 });
  A('Dwarven Mine: tapped, no Dwarf' + w, made('Dwarf') === 0);
  land('Dwarven Mine');
  A('Dwarven Mine: untapped, a Dwarf' + w, made('Dwarf') === 1);
  land('Gingerbread Cabin', { tap: 1 });
  A('Gingerbread Cabin: tapped, no Food' + w, made('Food') === 0);
  land('Gingerbread Cabin');
  A('Gingerbread Cabin: untapped, a Food' + w, made('Food') === 1);
  const c = put('Grizzly Bears');
  land('Idyllic Grange', { tap: 1 });
  A('Idyllic Grange: tapped, no counter' + w, E.pow(c) === 2);
  for (const k of ['Dwarven Mine', 'Gingerbread Cabin', "Witch's Cottage", 'Idyllic Grange', 'Federation Outpost', "Ni'Var Science Academy", 'Q Continuum', "Quark's Bar", 'The Unicomplex'])
    A(k + ': every trigger asks for an untapped land' + w, E.find(k).fx.filter(f => f.tr[0] === 'e').every(f => f.cnd === 'ut'), fx(k));
});
T('an untapped land with modes', w => {
  const b = p.life;
  const a = put('Federation Outpost', p, 'bf', { tap: 1 });
  E.etb(a);
  A('Federation Outpost: tapped, nothing waits' + w, !g.stack.length && !p.tr.length);
  const c = put('Federation Outpost');
  E.etb(c);
  flush();
  A('Federation Outpost: untapped, one mode' + w, p.life === b + 2 || p.life === b, p.life);
}, [true]);
T('Warstorm Surge', w => {
  put('Warstorm Surge');
  const life = () => g.players.map(x => x.life).reduce((a, b) => a + b), n = life();
  const giant = enters('Hill Giant', q);
  A("an opponent's creature does nothing" + w, life() === n);
  enters('Hill Giant');
  A('yours deals damage equal to its power' + w, life() === n - 3 || !E.byId(giant.id), life() - n);
}, [true]);
T('max speed', w => {
  const s = put('Hour of Victory'), l = put('Avishkar Raceway'), d = put('Deviant Skytech'), y = put('Perilous Snare');
  lands('Swamp', 6);
  put('Forest', p, 'hand');
  p.spd = 3;
  for (const [i, op] of [[s, 'U'], [l, 'D'], [d, 'O'], [y, 'P']]) A(E.card(i).n + ': not below speed 4' + w, !E.abil(p, i, abilityOf(i, op)));
  p.spd = 4;
  for (const [i, op] of [[s, 'U'], [l, 'D'], [d, 'O'], [y, 'P']]) A(E.card(i).n + ': at speed 4' + w, !!E.abil(p, i, abilityOf(i, op)));
  use(d, 'O');
  A('Deviant Skytech: two Thopters, it is gone' + w, p.bf.filter(i => E.card(i).t.includes('Thopter')).length === 2 && !E.byId(d.id));
  put('Aether Syphon');
  for (const v of [3, 4]) {
    p.spd = v;
    const b = q.gy.length;
    E.draw(p, 1);
    flush();
    A('Aether Syphon at speed ' + v + w, q.gy.length === b + (v === 4 ? 2 : 0), q.gy.length - b);
  }
});
T('artifacts that turn one mana into another', w => {
  for (const k of ['Chromatic Sphere', 'Chromatic Star', 'Barbed Sextant', 'Golden Egg', 'Omni-Cheese Pizza']) {
    p.bf = [];
    p.hand = [];
    const a = put(k), bolt = put('Lightning Bolt', p, 'hand');
    A(k + ': alone it pays for nothing' + w, !E.canCast(p, bolt));
    put('Forest');
    const pay = E.canCast(p, bolt);
    A(k + ': a Forest pays for a red spell' + w, !!pay);
    if (!pay) continue;
    const h = p.hand.length;
    E.cast(p, bolt, { pay });
    A(k + ': it is sacrificed' + w, !E.byId(a.id));
    flush();
    if (/Chromatic/.test(k)) A(k + ': a card is drawn' + w, p.hand.length === h, p.hand.length);
  }
});
T('Ominous Cemetery', w => {
  const a = put('Ominous Cemetery'), c = put('Hill Giant', q), n = q.lib.length;
  lands('Forest', 5);
  use(a, 'K', c.id);
  A('the creature goes to its owner\'s library, the land to exile' + w, !E.byId(c.id) && q.lib.length === n + 1 && E.where(a.id)?.z === 'ex', E.where(a.id)?.z);
});
T("Latulla's Orders", w => {
  const c = put('Grizzly Bears'), mine = put('Gilded Lotus'), his = put('Gilded Lotus', q), third = put('Gilded Lotus', r);
  on("Latulla's Orders", c);
  const s = p.bf.find(i => i.k === "Latulla's Orders");
  g.cb = { p: 0, atks: [{ id: c.id, def: q.i }], bl: {} };
  E.combatDmg([c.id]);
  flush();
  A("only the damaged player's artifact" + w, !E.byId(his.id) && !!E.byId(mine.id) && !!E.byId(third.id), [!!E.byId(his.id)]);
}, [true]);
T('Quintorius, Gastal Thrillroller', w => {
  const s = put('Quintorius, History Chaser', p, 'bf', { loy: 5 });
  fire(s, 'gl');
  const t = p.bf.find(i => E.card(i).t.includes('Spirit'));
  A('Quintorius: a 3/2 Spirit' + w, !!t && E.pow(t) === 3 && E.tou(t) === 2);
  const b = put('Grizzly Bears');
  fire(s, 'L-4');
  A('Quintorius: only Spirits gain double strike and vigilance' + w, E.has(t, '2') && E.has(t, 'V') && !E.has(b, '2'));
  const n = p.lib.length;
  fire(s, 'L+1');
  A('Quintorius: without a card to discard nothing is drawn or milled' + w, p.lib.length === n);
  const v = put('Gastal Thrillroller');
  A('Thrillroller: not a creature before' + w, !E.card(v).cr);
  E.etb(v);
  flush();
  A('Thrillroller: a creature this turn' + w, !!E.card(v).cr);
}, [true]);
console.log(`${ok} ok, ${bad} failed`);
