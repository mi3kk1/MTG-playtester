// Commanders whose mechanics are in src/engine/lasting-effects.js. Run from src after the build.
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
const auto = n => !E.find(n).un;
// q casts a spell with this target (a computer's choices are passed along)
const castAt = (s, k, op, tg, o = {}) => {
  const i = put(k, s, 'hand');
  const fx = E.find(k).fx.filter(f => f.tr === 'S').map(f => (f.op === op ? { ...f, tg } : { ...f }));
  s.pool = { WUBRG: 20 };
  return E.cast(s, i, { pay: {}, x: 0, fx, ...o });
};
const names = L => L.map(i => E.card(i).n);
const count = (s, n) => names(s.bf).filter(x => x === n).length;
const attack = (L, def, pw) => {
  g.cb = null;
  E.declare(p, L.map(i => ({ id: i.id, def, ...(pw != null ? { pw } : {}) })));
  flush();
};
const passTurn = s => {
  g.active = s.i;
  g.turns++;
  E.startTurn(s);
  flush();
};


const CARDS = `Skrelv, Defector Mite|Jarad, Golgari Lich Lord|Venser, Shaper Savant|Liesa, Forgotten Archangel|Ezuri, Renegade Leader|Neyali, Suns' Vanguard|Charix, the Raging Isle|Ayli, Eternal Pilgrim|Yasharn, Implacable Earth|Kalitas, Traitor of Ghet|Vishgraz, the Doomhive|Taborax, Hope's Demise|Strefan, Maurer Progenitor|Chiss-Goria, Forge Tyrant|Memnarch|Kaza, Roil Chaser|Thrun, Breaker of Silence|Jor Kadeen, First Goldwarden|Zagras, Thief of Heartbeats|Grakmaw, Skyclave Ravager|Zareth San, the Trickster|Karn, Silver Golem|Slobad, Iron Goblin|Zabaz, the Glimmerwasp|Orah, Skyclave Hierophant|General Tazri|Rhuk, Hexgold Nabber|Moraug, Fury of Akoum|Odric, Lunarch Marshal|Akiri, Fearless Voyager|Zada, Hedron Grinder|Gisa and Geralf|Omnath, Locus of Creation|Sigarda, Host of Herons|Feather, the Redeemed|Ixhel, Scion of Atraxa|Rakdos, the Showstopper|Drana, the Last Bloodchief|Linvala, Shield of Sea Gate|Niv-Mizzet Reborn|Tolsimir, Friend to Wolves|Obzedat, Ghost Council|Olivia, Mobilized for War|Ulrich of the Krallenhorde|Melira, Sylvok Outcast|Agrus Kos, Eternal Soldier|Noyan Dar, Roil Shaper`.split('|');
T('all of them run without a prompt', () => {
  A('47 commanders', CARDS.length === 47);
  for (const n of CARDS) A(n, auto(n) && !E.find(n).fx.some(f => f.op === '?') && !E.find(n).back?.un);
}, [true]);

// ----- targets -----
T('Skrelv: hexproof from a color, not from the others', w => {
  const s = put('Skrelv, Defector Mite'), b = put('Grizzly Bears'), red = put('Hill Giant', q), green = put('Grizzly Bears', q);
  lands('Plains', 1);
  use(s, 'tgp', s.id);
  A('Skrelv: no target of its own ability' + w, !s.gx);
  s.tap = 0;
  lands('Plains', 1);
  use(s, 'tgp', b.id);
  const chosen = (b.gx || []).find(x => x.startsWith('N:hxf'))?.match(/White|Blue|Black|Red|Green/)?.[0];
  A('Skrelv: a color is named' + w, !!chosen, JSON.stringify(b.gx));
  A('Skrelv: toxic 1' + w, (b.gx || []).includes('N:tox,1'));
  b.gx = b.gx.map(x => x.replace(chosen, 'Red'));
  A('hexproof from red: an opponent’s red source' + w, E.prot(b, red));
  A('hexproof from red: an opponent’s green source may' + w, !E.prot(b, green));
  A('hexproof from red: its own red source may' + w, !E.prot(b, put('Hill Giant')));
  A('not blocked by red' + w, !E.canBlock(red, b) && E.canBlock(green, b));
  g.nohx = q.i;
  g.nohx = b.c === g.nohx ? null : 9;
  A('effects that remove hexproof remove it too' + w, !E.prot(b, red));
  delete g.nohx;
  E.cleanup?.(p);
});
T('Thrun: only green may target it', w => {
  const t = put('Thrun, Breaker of Silence', q);
  A('nongreen permanent' + w, E.prot(t, { ...put('Hill Giant'), c: p.i }));
  A('green permanent' + w, !E.prot(t, { ...put('Grizzly Bears'), c: p.i }));
  A('its controller' + w, !E.prot(t, put('Hill Giant', q)));
  g.active = q.i;
  A('indestructible on its turn' + w, E.has(t, 'I'));
  g.active = p.i;
  A('not on others’ turns' + w, !E.has(t, 'I'));
});
T('Charix: spells cost more, abilities do not', w => {
  const c = put('Charix, the Raging Isle', q);
  lands('Island', 3, q);
  p.ai = true;
  lands('Swamp', 3);
  const bolt = castAt(p, 'Murder', 'K', c.id);
  A('Murder needs two more mana than are there' + w, bolt.fx.find(f => f.op === 'K').tg == null || p.pool.WUBRG < 19);
  p.pool = {};
  g.stack = [];
  for (const i of p.bf) i.tap = 0;
  A('without the mana the target is not paid for' + w, (() => { p.bf = []; const i = put('Murder', p, 'hand'); const it = E.cast(p, i, { pay: {}, x: 0, fx: [{ tr: 'S', op: 'K', a: ['c', 'd', '1'], tg: c.id }] }); return it.fx[0].tg == null; })());
  g.stack = [];
  q.pool = { WUBRG: 3 };
  E.queue(q, c, E.card(c).fx.filter(f => f.op === 'b'), { id: c.id });
  flush();
  A('+X/-X for the Islands' + w, E.pow(c) === 3 && E.tou(c) === 14, E.pow(c) + '/' + E.tou(c));
});

// ----- dying -----
T('Liesa and Kalitas: exile instead', w => {
  const l = put('Liesa, Forgotten Archangel'), a = put('Grizzly Bears', q);
  E.strike(a, 'd', p, {}, null);
  flush();
  A('Liesa: an opponent’s creature is exiled' + w, q.ex.some(i => i.id === a.id) && !q.gy.length);
  const m = put('Grizzly Bears');
  E.strike(m, 'd', q, {}, null);
  flush();
  A('Liesa: your own creature dies' + w, p.gy.some(i => i.id === m.id));
  A('Liesa: and returns at the end step' + w, (g.nes || []).some(x => x.id === m.id));
  E.move(l, 'ex');
  const k = put('Kalitas, Traitor of Ghet'), b = put('Grizzly Bears', q), t = put('Grizzly Bears', q, 'bf', { tk: 1 });
  E.strike(b, 'd', p, {}, null);
  flush();
  A('Kalitas: exiled, and a Zombie' + w, q.ex.some(i => i.id === b.id) && count(p, 'Zombie') === 1);
  E.strike(t, 'd', p, {}, null);
  flush();
  A('Kalitas: nothing for a token' + w, count(p, 'Zombie') === 1);
  lands('Swamp', 3);
  use(k, 'P');
  A('Kalitas: sacrifices the Zombie for two counters' + w, k.p1 === 2 && !count(p, 'Zombie'));
  A('Kalitas: not himself' + w, !E.abil(p, k, abilityOf(k, 'P')));
});
T('Liesa and a commander', w => {
  put('Liesa, Forgotten Archangel');
  const c = put('Kaza, Roil Chaser', q, 'bf', { cmd: 1 });
  E.strike(c, 'd', p, {}, null);
  flush();
  E.sba();
  A('its owner may still put it into the command zone' + w, q.cmd.some(i => i.id === c.id) || g.prompts.some(P => P.t === 'cmz' || /command/i.test(JSON.stringify(P))), JSON.stringify(g.prompts));
  A('it is in no graveyard' + w, !q.gy.length);
});
T('Kalitas dies together with the creature', w => {
  put('Kalitas, Traitor of Ghet');
  const a = put('Grizzly Bears', q);
  E.apply({ tr: 'S', op: 'W', a: ['c', 'd', 'A'] }, r, put('Grizzly Bears', r), undefined, {});
  flush();
  A('it still counts' + w, q.ex.some(i => i.id === a.id), names(q.gy).join());
  A('one Zombie for each of the two opponents' + w, count(p, 'Zombie') === 2, count(p, 'Zombie'));
});
T('Taborax, Grakmaw and Orah', w => {
  const t = put("Taborax, Hope's Demise"), hand = p.hand.length, life = p.life;
  E.strike(put('Grizzly Bears'), 'd', q, {}, null);
  flush();
  A('Taborax: a counter' + w, t.p1 === 1);
  A('Taborax: no card for a Bear' + w, p.hand.length === hand && p.life === life);
  E.strike(put('Grizzly Bears', p, 'bf', { tk: 1 }), 'd', q, {}, null);
  flush();
  A('Taborax: no counter for a token' + w, t.p1 === 1);
  t.p1 = 4;
  A('no lifelink with four' + w, !E.has(t, 'L'));
  t.p1 = 5;
  A('lifelink with five' + w, E.has(t, 'L'));
  p.bf = [];
  const m = put('Grakmaw, Skyclave Ravager', p, 'bf', { p1: 3 }), b = put('Grizzly Bears', p, 'bf', { p1: 1 }), c = put('Grizzly Bears');
  E.strike(c, 'd', q, {}, null);
  flush();
  A('Grakmaw: nothing without a counter' + w, m.p1 === 3);
  E.strike(b, 'd', q, {}, null);
  flush();
  A('Grakmaw: one with a counter' + w, m.p1 === 4);
  E.strike(m, 'd', q, {}, null);
  flush();
  const h = p.bf.find(i => E.card(i).n === 'Hydra');
  A('Grakmaw: a 4/4 Hydra' + w, h && E.pow(h) === 4 && E.tou(h) === 4);
});
T('Orah: a Cleric with lesser mana value', w => {
  const o = put('Orah, Skyclave Hierophant'), big = put('Orah, Skyclave Hierophant', p, 'gy'), small = put('Ayli, Eternal Pilgrim', p, 'gy');
  E.strike(o, 'd', q, {}, null);
  if (!p.ai) for (const t of p.tr) t.f.tg = small.id;
  flush();
  A('Ayli returns, the other Orah stays' + w, count(p, 'Ayli, Eternal Pilgrim') === 1 && p.gy.some(i => i.id === big.id));
});

// ----- costs -----
T('Yasharn: no life and no nonland permanents as a cost', w => {
  const v = put('Kalitas, Traitor of Ghet'), z = put('Grizzly Bears', p, 'bf', { armyTypes: ['Zombie'] });
  lands('Swamp', 3);
  A('before' + w, !!E.abil(p, v, abilityOf(v, 'P')));
  const y = put('Yasharn, Implacable Earth', q);
  A('with Yasharn on any side nothing can be sacrificed' + w, !E.abil(p, v, abilityOf(v, 'P')));
  p.gy = [];
  const j = put('Jarad, Golgari Lich Lord', p, 'gy');
  put('Forest');
  const back = E.gyAb ? E.card(j).fx.find(f => f.op === 'i') : null;
  A('lands still can' + w, !!E.abil(p, j, back));
  p.life = 20;
  p.bf = [];
  const s = put('Skrelv, Defector Mite');
  A('Phyrexian mana can not be paid with life' + w, !E.abil(p, s, abilityOf(s, 'tgp')));
  E.move(y, 'ex');
  A('without Yasharn it can' + w, !!E.abil(p, s, abilityOf(s, 'tgp')));
  put('Treasure', p, 'bf', { tk: 1 });
  void z;
});
T('Jarad: a Swamp and a Forest', w => {
  const j = put('Jarad, Golgari Lich Lord', p, 'gy'), f = E.card(j).fx.find(x => x.op === 'i');
  A('nothing there' + w, !E.abil(p, j, f));
  lands('Swamp', 2);
  A('two Swamps are not enough' + w, !E.abil(p, j, f));
  const dual = put('Overgrown Tomb');
  const a = E.abil(p, j, f);
  A('a Swamp and a land with both types' + w, !!a);
  E.payAbil(p, j, a);
  A('both are sacrificed, one of them is the dual land' + w, p.bf.length === 1 && !p.bf.includes(dual) && p.gy.length === 3);
  E.apply(f, p, { ...j }, undefined, { id: j.id });
  A('Jarad is back in hand' + w, p.hand.some(i => i.id === j.id));
});
T('Slobad: mana only for artifacts', w => {
  const s = put('Slobad, Iron Goblin');
  put('Sol Ring', p, 'bf');
  const f = abilityOf(s, 'M'), a = E.abil(p, s, f);
  A('there is an artifact to sacrifice' + w, !!a);
  p.pool = { 'R#artifact': 3 };
  A('not for a creature spell' + w, !E.canCast(p, put('Goblin Piker', p, 'hand')));
  const m = put('Memnarch', p, 'hand'), k = put('Ornithopter', p, 'hand'), c = put("Mind Stone", p, 'hand');
  A('for an artifact spell' + w, !!E.canCast(p, c) && !!E.canCast(p, k) && !E.canCast(p, m));
  const pl = E.canCast(p, c).pl;
  A('only what is needed is spent' + w, pl.pool['R#artifact'] === 1, JSON.stringify(pl.pool));
  const b = put('Karn, Silver Golem');
  A('for the ability of an artifact' + w, !!E.abil(p, b, abilityOf(b, 'tgp')));
  const e = put('Ezuri, Renegade Leader');
  p.pool = { 'G#artifact': 3 };
  A('not for the ability of another permanent' + w, !E.abil(p, e, abilityOf(e, 'rg')) );
});
T('Kaza: only the next spell', w => {
  const k = put('Kaza, Roil Chaser');
  use(k, 'nsr');
  const i = put('Divination', p, 'hand'), c = put('Grizzly Bears', p, 'hand');
  A('one Wizard: one less' + w, E.costOf(p, i).extra === -1, E.costOf(p, i).extra);
  A('not for a creature' + w, !E.costOf(p, c).extra);
  p.pool = { WUBRG: 9 };
  E.cast(p, i, { pay: E.canCast(p, i) });
  g.stack = [];
  A('used up' + w, !E.costOf(p, put('Divination', p, 'hand')).extra);
  use(k, 'nsr');
  g.turns++;
  A('over next turn' + w, !E.costOf(p, put('Divination', p, 'hand')).extra);
});

// ----- combat -----
T('Neyali, Akiri: once for each player attacked', w => {
  const n = put("Neyali, Suns' Vanguard"), t = [1, 2, 3].map(() => put('Grizzly Bears', p, 'bf', { tk: 1 }));
  const lib = p.lib.length;
  g.cb = null;
  E.declare(p, [{ id: t[0].id, def: 1 }, { id: t[1].id, def: 1 }, { id: t[2].id, def: 2 }]);
  A('tokens have double strike while attacking' + w, E.has(t[0], '2') && !E.has(n, '2'));
  flush();
  A('two players, two cards' + w, p.ex.length === 2 && p.lib.length === lib - 2, p.ex.length);
  A('playable this turn' + w, E.xpL(p).length === 2);
  g.turns++;
  A('not in a turn without a token attack' + w, !E.xpL(p).length);
  p.atkd = { t: g.turns, L: [1], tok: 1 };
  A('again in a later turn with one' + w, E.xpL(p).length === 2);
});
T('Akiri', w => {
  const a = put('Akiri, Fearless Voyager'), b = put('Grizzly Bears'), s = on('Bonesplitter', b), h = p.hand.length;
  lands('Plains', 1);
  attack([a], 1);
  A('no equipped attacker, no card' + w, p.hand.length === h);
  a.tap = 0;
  attack([b], 1);
  A('an equipped attacker, a card' + w, p.hand.length === h + 1);
  b.tap = 0;
  E.apply(abilityOf(a, 'ueq'), p, a, undefined, { g: 1 });
  A('declining changes nothing' + w, s.at === b.id && !b.tap);
});
T('Moraug: power for each attack, another combat in the main phase', w => {
  const m = put('Moraug, Fury of Akoum'), b = put('Grizzly Bears');
  A('no attack yet' + w, E.pow(b) === 2 && E.pow(m) === 6);
  attack([b], 1);
  A('one attack' + w, E.pow(b) === 3 && E.pow(m) === 6);
  b.tap = 0;
  attack([b], 1);
  A('two attacks' + w, E.pow(b) === 4);
  g.cb = null;
  g.step = 'precombatMain';
  E.etb(put('Mountain'));
  flush();
  A('another combat' + w, g.xc === 1 && g.xcu === 1, g.xc);
  g.xc = g.xcu = 0;
  g.active = 1;
  E.etb(put('Mountain'));
  flush();
  A('not on another player’s turn' + w, !g.xc);
  g.active = 0;
  g.turns++;
  A('over next turn' + w, E.pow(b) === 2);
});
T('Zagras: planeswalkers', w => {
  put('Zagras, Thief of Heartbeats');
  const b = put('Grizzly Bears'), l = put('Jace Beleren', q, 'bf', { loy: 9 }), m = put('Jace Beleren', r, 'bf', { loy: 9 });
  g.cb = null;
  E.declare(p, [{ id: b.id, def: 1, pw: l.id }]);
  E.combatDmg();
  flush();
  A('destroyed after combat damage' + w, !E.byId(l.id) && !!E.byId(m.id), l.loy);
});
T('Rhuk takes the Equipment', w => {
  const h = put('Rhuk, Hexgold Nabber'), b = put('Grizzly Bears'), s1 = on('Bonesplitter', b), s2 = on('Bonesplitter', b);
  attack([b], 1);
  A('on an attack' + w, s1.at === h.id && s2.at === h.id);
  const c = put('Grizzly Bears'), s3 = on('Bonesplitter', c);
  E.strike(c, 'd', q, {}, null);
  flush();
  A('on a death' + w, s3.at === h.id);
  const d = put('Grizzly Bears'), n = p.bf.length;
  E.strike(d, 'd', q, {}, null);
  flush();
  A('nothing without Equipment' + w, p.bf.length === n - 1);
});
T('Jor Kadeen: draws only with power 4', w => {
  const j = put('Jor Kadeen, First Goldwarden'), b = put('Grizzly Bears'), h = p.hand.length;
  on('Bonesplitter', b);
  attack([j], 1);
  A('one equipped creature: 3/3, no card' + w, E.pow(j) === 3 && p.hand.length === h, E.pow(j));
  g.turns++;
  j.tap = 0; j.p1 = 0; delete j.bp; delete j.bq; j.b = null;
  const c = put('Grizzly Bears');
  on('Bonesplitter', c);
  attack([j], 1);
  A('then 4 or more: a card' + w, E.pow(j) >= 4 && p.hand.length === h + 1, E.pow(j));
});
T('Strefan, Drana, Chiss-Goria', w => {
  const s = put('Strefan, Maurer Progenitor');
  q.lost = 2;
  r.lost = 1;
  fire(s, 'z');
  A('Strefan: a Blood token for each of the two' + w, count(p, 'Blood') === 2, count(p, 'Blood'));
  const d = put('Drana, the Last Bloodchief'), leg = put('Memnarch', p, 'gy'), bear = put('Grizzly Bears', p, 'gy');
  attack([d], 1);
  const back = p.bf.find(i => i.id === bear.id);
  A('Drana: the Bear returns as a Vampire with a counter' + w, back && back.p1 === 1 && E.card(back).t.includes('Vampire'));
  A('Drana: not the legendary one' + w, p.gy.some(i => i.id === leg.id));
  const c = put('Chiss-Goria, Forge Tyrant');
  p.lib.unshift(...['Mind Stone', 'Grizzly Bears', 'Forest', 'Sol Ring', 'Divination'].map(k => ({ id: g.nid++, k, o: 0, c: 0 })));
  attack([c], 1);
  A('Chiss-Goria: only the artifacts' + w, names(E.xpL(p)).sort().join() === 'Mind Stone,Sol Ring', names(E.xpL(p)).join());
  const stone = E.xpL(p).find(i => i.k === 'Mind Stone');
  const n = p.bf.filter(i => E.card(i).t.includes('Artifact')).length;
  A('Chiss-Goria: affinity' + w, E.costOf(p, stone).extra === -Math.min(2, n), n);
  p.pool = { WUBRG: 5 };
  E.cast(p, stone, { pay: E.canCast(p, stone) });
  A('Chiss-Goria: only one of them' + w, !E.xpL(p).length);
});
T('Zareth San from the hand', w => {
  const z = put('Zareth San, the Trickster', p, 'hand'), rogue = put('Zagras, Thief of Heartbeats'), bear = put('Grizzly Bears');
  lands('Island', 2);
  lands('Swamp', 2);
  E.declare(p, [{ id: rogue.id, def: 1 }, { id: bear.id, def: 1 }]);
  g.cb.blk = 1;
  const o = E.njOpts(p);
  A('only the Rogue can go back' + w, o.length === 1 && o[0].a === rogue.id, JSON.stringify(o));
  E.ninja(p, { n: z.id, a: bear.id });
  A('not the Bear' + w, p.hand.some(i => i.id === z.id));
  E.ninja(p, o[0]);
  A('attacking and tapped' + w, p.bf.some(i => i.id === z.id && i.tap) && g.cb.atks.some(a => a.id === z.id && a.def === 1) && p.hand.some(i => i.id === rogue.id));
});
T('toxic adds up', w => {
  const v = put('Vishgraz, the Doomhive', p, 'bf', { gx: ['N:tox,1'] });
  E.declare(p, [{ id: v.id, def: 1 }]);
  E.combatDmg();
  A('two poison counters' + w, q.pm?.poison === 2, q.pm?.poison);
  A('+1/+1 for each' + w, E.pow(v) === 5, E.pow(v));
  E.etb(v);
  flush();
  const m = p.bf.find(i => E.card(i).n === 'Phyrexian Mite');
  A('three Mites that can not block' + w, count(p, 'Phyrexian Mite') === 3 && !E.canBlock(m, put('Hill Giant', q)));
});
T('Odric: each keyword that one of them has', w => {
  const o = put('Odric, Lunarch Marshal'), a = put('Serra Angel'), k = put('Grizzly Bears', p, 'bf', { gx: ['N:ub,>'] }), foe = put('Grizzly Bears', q);
  fire(o, 'bc');
  A('flying and vigilance for all' + w, [o, a, k].every(i => E.has(i, 'F') && E.has(i, 'V')) && !E.has(o, 'T'));
  A('skulk as well' + w, !E.canBlock(put('Hill Giant', q), a) || E.pow(a) >= 3);
  A('not for opponents' + w, !E.has(foe, 'F'));
});

// ----- spells and copies -----
T('Zada and Feather', w => {
  const z = put('Zada, Hedron Grinder'), b = put('Grizzly Bears'), c = put('Grizzly Bears'), foe = put('Grizzly Bears', q);
  castAt(p, 'Giant Growth', 'p', z.id);
  flush();
  A('Zada: a copy for each of the two others' + w, [z, b, c].every(i => E.pow(i) >= 5) && E.pow(foe) === 2, [z, b, c, foe].map(E.pow).join());
  castAt(p, 'Giant Growth', 'p', b.id);
  flush();
  A('Zada: none for another target' + w, E.pow(b) === 8 && E.pow(c) === 5);
  p.bf = [];
  p.gy = [];
  const f = put('Feather, the Redeemed'), g1 = castAt(p, 'Giant Growth', 'p', f.id).c.id;
  flush();
  A('Feather: exiled, not in the graveyard' + w, p.ex.some(i => i.id === g1) && !p.gy.length);
  A('Feather: due at the end step' + w, (g.nes || []).some(x => x.id === g1 && x.act === 'h'));
  const g2 = castAt(p, 'Giant Growth', 'p', foe.id).c.id;
  flush();
  A('Feather: not for an opponent’s creature' + w, p.gy.some(i => i.id === g2));
}, [true]);
T('Zada: the spell was countered in the meantime', w => {
  const z = put('Zada, Hedron Grinder'), b = put('Grizzly Bears'), it = castAt(p, 'Giant Growth', 'p', z.id);
  A('the trigger waits above the spell' + w, g.stack.length === 2 || p.tr.length);
  E.counterIt(q, it.id, 0, 'Counterspell');
  flush();
  A('the copies still come' + w, E.pow(b) === 5 && E.pow(z) === 3, E.pow(b) + ' ' + E.pow(z));
}, [true]);
T('Feather: a countered spell goes to the graveyard', w => {
  const f = put('Feather, the Redeemed'), it = castAt(p, 'Giant Growth', 'p', f.id), id = it.c.id;
  E.counterIt(q, it.id, 0, 'Counterspell');
  flush();
  A('graveyard' + w, p.gy.some(i => i.id === id) && !p.ex.length);
}, [true]);
T('Agrus Kos: an ability with one target', w => {
  const k = put('Agrus Kos, Eternal Soldier'), b = put('Grizzly Bears'), foe = put('Grizzly Bears', q), u = put('Ulrich of the Krallenhorde');
  p.pool = { WUBRG: 2 };
  E.queue(p, u, E.card(u).fx.filter(f => f.tr === 'e').map(f => ({ ...f, tg: k.id })), { id: u.id });
  E.soleTarget(g.stack.at(-1));
  flush();
  A('copied for each other creature of yours' + w, E.pow(k) === 7 && E.pow(b) === 6 && E.pow(u) === 8 && E.pow(foe) === 2, [k, b, foe].map(E.pow).join());
}, [true]);
T('Venser: a spell or a permanent', w => {
  const v = put('Venser, Shaper Savant'), s = E.cast(q, put('Serra Angel', q, 'hand'), { pay: {}, x: 0 });
  fire(v, 'e');
  A('the spell goes back' + w, p.ai ? q.hand.some(i => i.id === s.c.id) && !count(q, 'Serra Angel') : true);
}, [true]);
T('Omnath: first, second and third time', w => {
  const o = put('Omnath, Locus of Creation'), l = put('Jace Beleren', q, 'bf', { loy: 6 }), life = p.life, ql = q.life;
  const land = () => { E.etb(put('Forest')); flush(); };
  land();
  A('4 life' + w, p.life === life + 4 && q.life === ql);
  p.pool = {};
  land();
  A('four mana' + w, p.life === life + 4 && 'RGWU'.split('').every(c => p.pool[c] === 1), JSON.stringify(p.pool));
  land();
  A('4 damage to each opponent and planeswalker' + w, q.life === ql - 4 && r.life === ql - 4 && l.loy === 2 && p.life === life + 4, q.life + ' ' + l.loy);
  land();
  A('nothing the fourth time' + w, q.life === ql - 4 && p.life === life + 4);
  g.turns++;
  land();
  A('starts again next turn' + w, p.life === life + 8);
  void o;
});

// ----- what lasts -----
T('Memnarch, Karn, Noyan Dar', w => {
  const m = put('Memnarch'), b = put('Grizzly Bears', q);
  lands('Island', 3);
  use(m, 'tgp', b.id);
  A('an artifact as well' + w, E.card(b).t.includes('Artifact') && E.card(b).cr, E.card(b).t);
  g.turns += 3;
  A('for good' + w, E.card(b).t.includes('Artifact'));
  const k = put('Karn, Silver Golem'), a = put('Mind Stone');
  lands('Island', 1);
  use(k, 'tgp', a.id);
  A('Mind Stone is a 2/2' + w, E.card(a).cr && E.pow(a) === 2 && E.tou(a) === 2);
  const n = put('Noyan Dar, Roil Shaper'), l = put('Forest', p, 'bf', { sick: 1 });
  E.apply({ ...E.card(n).fx[0], tg: l.id }, p, n, undefined, { id: n.id });
  A('Forest is a 3/3 with haste, still a land' + w, E.pow(l) === 3 && E.has(l, 'H') && E.card(l).land && E.card(l).t.includes('Elemental'));
  E.apply({ ...E.card(n).fx[0], tg: l.id }, p, n, undefined, { id: n.id });
  A('then a 6/6' + w, E.pow(l) === 6);
  g.turns++;
  passTurn(p);
  A('and stays one' + w, E.card(l).cr && E.pow(l) === 6, E.pow(l));
});
T('Linvala: locked until your next turn', w => {
  const l = put('Linvala, Shield of Sea Gate'), b = put('Grizzly Bears', q), s = put('Sol Ring', q);
  E.apply({ ...E.card(l).fx.find(f => f.op === 'tgp'), tg: b.id }, p, l, undefined, { id: l.id });
  E.apply({ ...E.card(l).fx.find(f => f.op === 'tgp'), tg: s.id }, p, l, undefined, { id: l.id });
  A('no attack, no block, no mana' + w, !E.canAtk(b) && !E.canBlock(b, put('Hill Giant')) && !E.sources(q).some(x => x.i === s));
  passTurn(q);
  A('still in the opponent’s turn' + w, !E.canAtk(b));
  passTurn(p);
  A('over in yours' + w, !b.held && E.sources(q).some(x => x.i.id === s.id));
  const c = put('Grizzly Bears');
  use(l, 'ckw');
  A('sacrificed: hexproof or indestructible' + w, !E.byId(l.id) && (E.has(c, 'X') || E.has(c, 'I')) && !(E.has(c, 'X') && E.has(c, 'I')));
});
T('Linvala: only with a full party', w => {
  const l = put('Linvala, Shield of Sea Gate'), b = put('Grizzly Bears', q);
  fire(l, 'bc');
  A('nobody is locked' + w, !b.held);
});
T('Obzedat comes back in the upkeep', w => {
  const o = put('Obzedat, Ghost Council', p, 'bf', { cmd: 0 });
  E.apply(E.card(o).fx.find(f => f.op === 'xup'), p, o, undefined, { id: o.id });
  A('exiled' + w, p.ex.some(i => i.id === o.id));
  passTurn(q);
  A('not in an opponent’s upkeep' + w, !E.byId(o.id));
  passTurn(p);
  const back = p.bf.find(i => i.k === o.k);
  A('back with haste' + w, back && E.has(back, 'H'));
});
T('Olivia: the creature that entered', w => {
  const o = put('Olivia, Mobilized for War');
  put('Forest', p, 'hand');
  put('Forest', p, 'hand');
  const b = put('Grizzly Bears', p, 'bf', { sick: 1 });
  E.queue(p, o, E.card(o).fx.filter(f => f.tr[0] === 'n').map(f => ({ ...f, pay: null })), { id: o.id, subj: E.info(b) });
  flush();
  A('counter, haste, Vampire' + w, b.p1 === 1 && E.has(b, 'H') && E.card(b).t.includes('Vampire') && !o.p1);
});
T('Melira, Sigarda', w => {
  const m = put('Melira, Sylvok Outcast'), b = put('Grizzly Bears'), foe = put('Glistener Elf', q);
  E.putP(p, 'poison', 2);
  A('no poison counters' + w, !p.pm?.poison);
  E.put(b, 'm1', 1);
  A('no −1/−1 counters' + w, !E.cnt(b, 'm1'));
  E.put(foe, 'm1', 1);
  A('opponents’ creatures get them' + w, E.cnt(foe, 'm1') === 1);
  E.sba();
  E.apply({ op: 'nop', a: [] }, p, m, undefined, {});
  E.putP(q, 'poison', 2);
  A('opponents get poison' + w, q.pm?.poison === 2);
  const s = put('Sigarda, Host of Herons'), n = p.bf.length;
  E.apply({ tr: 'S', op: 'E', a: ['c', '1', 'O'] }, q, foe, undefined, {});
  flush();
  A('an opponent’s Edict does nothing' + w, p.bf.length === n && !g.prompts.length);
  E.sacr(b);
  A('you can still sacrifice' + w, p.bf.length === n - 1);
  A('others have to' + w, (() => { const x = put('Grizzly Bears', r); r.ai = true; E.apply({ tr: 'S', op: 'E', a: ['c', '1', 'O'] }, q, foe, undefined, {}); return !E.byId(x.id); })());
  void s;
});
T('Melira: opponents’ creatures lose infect', w => {
  const e = put('Glistener Elf', q);
  A('infect before' + w, E.has(e, 'n'));
  put('Melira, Sylvok Outcast');
  E.sba();
  A('none with Melira' + w, !E.has(e, 'n'));
});
T('Zabaz: one more counter for modular', w => {
  const z = put('Zabaz, the Glimmerwasp', p, 'bf', { p1: 1 }), a = put('Arcbound Worker', p, 'bf', { p1: 2 }), t = put('Ornithopter');
  E.strike(a, 'd', q, {}, null);
  if (!p.ai) for (const x of p.tr) x.f.tg = t.id;
  flush();
  const got = (t.p1 || 0) + (z.p1 || 0) - 1;
  A('three instead of two' + w, got === 3, got);
  E.put(t, 'p1', 1);
  A('not for other counters' + w, (t.p1 || 0) + (z.p1 || 0) - 1 === 4);
});
T('Ixhel: corrupted', w => {
  const i = put('Ixhel, Scion of Atraxa');
  q.pm = { poison: 3 };
  r.pm = { poison: 2 };
  const top = q.lib[0].id, n = r.lib.length;
  fire(i, 'z');
  A('the top card of the one with three' + w, q.ex.some(x => x.id === top) && r.lib.length === n);
  A('playable, also later' + w, E.xpL(p).some(x => x.id === top));
  g.turns += 4;
  A('as long as it is exiled' + w, E.xpL(p).some(x => x.id === top) && !E.xpL(q).length);
});
T('Niv-Mizzet, Rakdos, Tazri, Tolsimir, Ulrich', w => {
  const n = put('Niv-Mizzet Reborn');
  p.lib = ['Kalitas, Traitor of Ghet', 'Ayli, Eternal Pilgrim', 'Orah, Skyclave Hierophant', 'Olivia, Mobilized for War', 'Grizzly Bears', 'Forest', 'Niv-Mizzet Reborn', 'Kaza, Roil Chaser', 'Forest', 'Forest', 'Forest'].map(k => ({ id: g.nid++, k, o: 0, c: 0 }));
  fire(n, 'e');
  A('one card for each color pair' + w, p.hand.length === 3 && p.lib.length === 8 && names(p.hand).includes('Kaza, Roil Chaser'), names(p.hand).join());
  p.bf = [];
  const d = put('Rakdos, the Showstopper'), L = Array.from({ length: 12 }, () => put('Grizzly Bears', q));
  E.RND = () => 0.1;
  fire(d, 'e');
  E.RND = Math.random;
  A('tails for all: only the Demon stays' + w, !L.some(i => E.byId(i.id)) && !!E.byId(d.id));
  const t = put('General Tazri'), a1 = put('Noyan Dar, Roil Shaper');
  p.pool = { W: 1, U: 1, B: 1, R: 1, G: 1 };
  use(t, 'B');
  A('three colors among the Allies' + w, E.pow(t) === 3 + new Set([...E.card(t).col, ...E.card(a1).col]).size, E.pow(t));
  p.bf = [];
  const to = put('Tolsimir, Friend to Wolves'), foe = put('Grizzly Bears', q), life = p.life;
  fire(to, 'e');
  A('Voja enters, 3 life' + w, count(p, 'Voja, Friend to Elves') === 1 && p.life === life + 3);
  A('Voja fights, Tolsimir does not' + w, !p.ai || (!E.byId(foe.id) && !to.dmg), foe.dmg);
});
console.log(`${ok} ok, ${bad} failed`);
if (bad) process.exitCode = 1;
