// Red, green, multicolor and colorless instants and sorceries with hand-checked rules, for the computer and for a
// human seat. Run from src after the build.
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
const auto = n => !E.find(n).un;
const names = z => z.map(i => i.k).join();

// ---- the computer's seat: the test picks targets, the engine resolves
let g, p, q, r;
const T = (n, f) => {
  try {
    E.newGame(['A', 'B', 'C'].map(name => ({ name, ai: true, deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'rnd' });
    g = E.G;
    Object.assign(g, { active: 0, turns: 3, prompts: [], tasks: [], step: 'precombatMain' });
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], pool: {}, life: 20 });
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
  for (let n = 0; g.stack.length && n < 20; n++) E.resolve();
  E.sba();
};
// casts k; tg: targets for the S effects in order (null: none), modes: positions of the chosen modes
const cast = (k, { tg = [], modes, ...o } = {}) => {
  const fx = E.find(k).fx.filter(f => f.tr === 'S');
  let use = fx;
  if (modes) {
    const groups = [...new Set(fx.map(f => f.m))].map(m => fx.filter(f => f.m === m));
    use = modes.flatMap(m => groups[m]);
  }
  use = use.map((f, n) => ({ ...f, ...(tg[n] == null ? {} : typeof tg[n] === 'object' && tg[n].id == null ? tg[n] : { tg: tg[n].id }) }));
  E.cast(p, put(k, p, 'hand'), { pay: {}, fx: use, ...o });
  flush();
};
const on = i => !!E.byId(i.id);

T('Culling Ritual', () => {
  const a = put('Sol Ring'), b = put('Llanowar Elves', q), c = put('Hill Giant', q), l = put('Forest', q);
  cast('Culling Ritual');
  A('Culling Ritual destroys mana value 2 or less', !on(a) && !on(b));
  A('Culling Ritual spares 3 and lands', on(c) && on(l));
});
T('All Is Dust', () => {
  const a = put('Sol Ring', q), b = put('Grizzly Bears', q), c = put('Forest', q);
  cast('All Is Dust');
  A('All Is Dust takes only colored permanents', on(a) && !on(b) && on(c));
});
T('Iridian Maelstrom', () => {
  const a = put('Grizzly Bears'), b = put('Fusion Elemental', q), c = put('Ornithopter', q);
  cast('Iridian Maelstrom');
  A('Iridian Maelstrom spares only creatures of all colors', !on(a) && on(b) && !on(c));
});
T('Flame Sweep', () => {
  const a = put('Wind Drake'), b = put('Wind Drake', q), c = put('Grizzly Bears');
  cast('Flame Sweep');
  A('Flame Sweep spares only my own flyers', on(a) && !on(b) && !on(c));
});
T('Dire Tactics', () => {
  cast('Dire Tactics', { tg: [put('Craw Wurm', q)] });
  A('Dire Tactics without a Human costs life', p.life === 16, p.life);
  put('Elite Vanguard');
  cast('Dire Tactics', { tg: [put('Craw Wurm', q)] });
  A('Dire Tactics with a Human costs nothing', p.life === 16, p.life);
});
T('Unlicensed Disintegration', () => {
  cast('Unlicensed Disintegration', { tg: [put('Craw Wurm', q)] });
  A('Unlicensed Disintegration without an artifact', q.life === 20 && !q.bf.length);
  put('Sol Ring');
  cast('Unlicensed Disintegration', { tg: [put('Craw Wurm', q)] });
  A('Unlicensed Disintegration with an artifact', q.life === 17, q.life);
});
T('Provoke the Trolls', () => {
  const a = put('Craw Wurm', q);
  cast('Provoke the Trolls', { tg: [a] });
  A('Provoke the Trolls pumps the creature', E.pow(a) === 11 && a.dmg === 3, E.pow(a));
  const b = put('Craw Wurm', q);
  cast('Provoke the Trolls', { tg: [{ tf: q.i }] });
  A('Provoke the Trolls at a player pumps nothing', q.life === 17 && E.pow(b) === 6);
});
T('Temur Battle Rage', () => {
  const a = put('Grizzly Bears');
  cast('Temur Battle Rage', { tg: [a] });
  A('Temur Battle Rage without ferocious', E.has(a, '2') && !E.has(a, 'T'));
  put('Craw Wurm');
  const b = put('Grizzly Bears');
  cast('Temur Battle Rage', { tg: [b] });
  A('Temur Battle Rage with ferocious', E.has(b, '2') && E.has(b, 'T'));
});
T('Slick Sequence', () => {
  p.sp = 0;
  cast('Slick Sequence', { tg: [{ tf: q.i }] });
  A('Slick Sequence as the first spell', p.hand.length === 0 && q.life === 18);
  cast('Slick Sequence', { tg: [{ tf: q.i }] });
  A('Slick Sequence as the second spell', p.hand.length === 1 && q.life === 16);
});
T('Thermokarst', () => {
  cast('Thermokarst', { tg: [put('Forest', q)] });
  A('Thermokarst at a normal land', p.life === 20 && !q.bf.length);
  cast('Thermokarst', { tg: [put('Snow-Covered Forest', q)] });
  A('Thermokarst at a snow land', p.life === 21, p.life);
});
T('Feast of Worms', () => {
  put('Forest', q);
  cast('Feast of Worms', { tg: [put('Mountain', q)] });
  A('Feast of Worms at a basic land', q.bf.length === 1);
  put('Island', q);
  cast('Feast of Worms', { tg: [put('Yavimaya, Cradle of Growth', q)] });
  A('Feast of Worms at a legendary land', q.bf.length === 1, names(q.bf));
});
T('Hour of Promise', () => {
  for (let n = 0; n < 2; n++) put('Desert');
  p.lib = [];
  cast('Hour of Promise');
  A('Hour of Promise with two Deserts', !p.bf.some(i => i.tok || E.card(i).cr));
  put('Desert');
  cast('Hour of Promise');
  A('Hour of Promise with three Deserts', p.bf.filter(i => E.card(i).cr).length === 2, names(p.bf));
});
T('Coalition Victory', () => {
  for (const k of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Elite Vanguard', 'Wind Drake', 'Walking Corpse', 'Hill Giant']) put(k);
  cast('Coalition Victory');
  A('Coalition Victory without a green creature', !g.over && !q.dead);
  put('Grizzly Bears');
  cast('Coalition Victory');
  A('Coalition Victory wins', !!g.over || (q.dead && r.dead));
});
T('Roots of Wisdom', () => {
  p.lib.unshift(...['Opt', 'Opt', 'Opt', 'Sol Ring'].map(k => ({ id: g.nid++, objectId: g.nid++, k, o: 0, c: 0 })));
  cast('Roots of Wisdom');
  A('Roots of Wisdom without a land draws', names(p.hand) === 'Sol Ring', names(p.hand));
});
T('Artifact Mutation', () => {
  cast('Artifact Mutation', { tg: [put('Gilded Lotus', q)] });
  A('Artifact Mutation creates five Saprolings', p.bf.length === 5 && !q.bf.length, p.bf.length);
});
T('Immortal Servitude', () => {
  for (const k of ['Grizzly Bears', 'Runeclaw Bear', 'Hill Giant', 'Mind Stone']) put(k, p, 'gy');
  cast('Immortal Servitude', { x: 2 });
  A('Immortal Servitude returns creatures with mana value X', p.bf.length === 2 && names(p.gy).includes('Hill Giant,Mind Stone'), names(p.bf));
});
T('spells that exile themselves', () => {
  for (const k of ['Restock', 'Wildest Dreams', 'Seeds of Renewal']) {
    p.ex = [];
    put('Sol Ring', p, 'gy');
    cast(k, { x: 1 });
    A(k + ' is exiled', names(p.ex) === k, names(p.ex));
  }
});
T('counterspells', () => {
  const c = k => E.cast(q, put(k, q, 'hand'), { pay: {} });
  let t = c('Craw Wurm');
  cast('Ionize', { ctr: t.id });
  A('Ionize counters and burns the controller', q.life === 18 && names(q.gy) === 'Craw Wurm', q.life);
  t = c('Craw Wurm');
  cast('Electrosiphon', { ctr: t.id });
  A('Electrosiphon gives energy', p.pm?.energy === 6 && q.bf.length === 0, JSON.stringify(p.pm));
});
T('Warping Wail', () => {
  A('Warping Wail does not take a 2/2', !E.fit(put('Grizzly Bears', q), 'Creature.pl2/Creature.tq2', p));
  A('Warping Wail takes toughness 1', E.fit(put('Raging Goblin', q), 'Creature.pl2/Creature.tq2', p));
});
T('Trip Wire and Avalanche name their targets', () => {
  const f = k => E.find(k).fx.find(x => x.op === 'K').a[4];
  A('Trip Wire needs horsemanship', !E.fit(put('Grizzly Bears', q), f('Trip Wire'), p) && E.fit(put('Shu Cavalry', q), f('Trip Wire'), p));
  A('Avalanche needs a snow land', !E.fit(put('Forest', q), f('Avalanche'), p) && E.fit(put('Snow-Covered Forest', q), f('Avalanche'), p));
});
T('alternative and extra costs', () => {
  A('Crash and Pulverize offer Mountains', ['Crash', 'Pulverize'].every(k => E.find(k).fx.some(f => f.op === 'aw')));
  A('Deflecting Swat needs the commander', E.find('Deflecting Swat').fx.some(f => f.op === 'aw' && f.cnd));
});
A('Venture Forth: exiles itself with three time counters (request 378)', auto('Venture Forth') && E.find('Venture Forth').fx.some(f => f.tr === 'S' && f.op === 'sus'));

// ---- a human seat: the same commands the browser sends
(async () => {
  const { makeHost } = await import('../server/game.mjs');
  const H = makeHost();
  const human = (name, o, check) => {
    try {
      H.start({ code: 'LANERG', opts: {}, players: ['A', 'B', 'C'].map((n, i) => ({ id: i ? null : n, name: n, ai: !!i, deck: { text: preList('zul') } })) });
      const G = H.G;
      Object.assign(G, { op: 0 /* casting free needs operator mode */, active: 0, turns: 4, prompts: [], tasks: [], stack: [], mine: 1, step: 'precombatMain' });
      const add = (s, z, k) => {
        const i = { k, id: G.nid++, objectId: G.nid++, o: s, c: s };
        G.players[s][z].push(i);
        return i;
      };
      for (const s of G.players) Object.assign(s, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, life: 20 });
      const me = G.players[0];
      const cards = Object.fromEntries((o.cards || []).map(([key, s, z, k]) => [key, add(s, z, k)]));
      const spell = add(0, 'hand', name);
      const act = (n, a) => {
        H.view(0);
        const e = H.act(0, n, a);
        if (e) throw new Error(n + ': ' + e);
      };
      act('cast', { id: spell.id, o: { free: 1, kick: o.kick }, xv: o.x || 0 });
      for (const [n, a] of o.steps) {
        H.drive();
        const t = me.tr[0], P = G.prompts[0];
        if (n !== 'picked' && !t) throw new Error('no choice waiting for ' + n + ', prompt ' + P?.t);
        act(n, { ...(n === 'picked' ? {} : { t: t.id }), ...(typeof a === 'function' ? a(cards, me) : a) });
      }
      H.drive();
      A(name + ' (human): no fault', !G.fault, G.fault);
      check({ G, me, opp: G.players[1], ...cards, live: i => G.players.some(s => s.bf.some(x => x.id === i.id)) });
    } catch (e) {
      A(name + ' (human)', false, String(e.stack).split('\n').slice(0, 3).join(' | '));
    }
  };
  const bears = [['a', 0, 'bf', 'Craw Wurm'], ['b', 1, 'bf', 'Hill Giant'], ['c', 1, 'bf', 'Grizzly Bears']];
  human('Comet Storm', { x: 2, kick: 1, cards: bears, steps: [['pk', c => ({ ids: [c.c.id, 'p1'] })]] },
    v => A('Comet Storm hits the creature and the player', !v.live(v.c) && v.live(v.b) && v.opp.life === 18));
  human('Fall of the Hammer', { cards: bears, steps: [['tg', c => ({ id: c.b.id, me: c.a.id })]] },
    v => A('Fall of the Hammer: only the target is dealt damage', !v.live(v.b) && v.live(v.a) && !v.a.dmg));
  human("Soul's Majesty", { cards: bears, steps: [['tg', c => ({ id: c.a.id })]] },
    v => A("Soul's Majesty draws six", v.me.hand.length === 6, v.me.hand.length));
  const hand = [['h', 0, 'hand', 'Opt'], ['i', 0, 'hand', 'Forest']];
  human('Thrilling Discovery', { cards: hand, steps: [['trpay', c => ({ g: { S: [], D: [c.h.id, c.i.id] } })]] },
    v => A('Thrilling Discovery draws three for two cards', v.me.hand.length === 3 && v.me.life === 22 && v.me.gy.length === 3));
  human('Thrilling Discovery', { cards: hand, steps: [['trdrop', { g: 1 }]] },
    v => A('Thrilling Discovery declined', v.me.hand.length === 2 && v.me.life === 22));
  human('Hull Breach', { cards: [['a', 1, 'bf', 'Sol Ring'], ['e', 1, 'bf', 'Telepathy']],
    steps: [['mo', { ids: [2] }], ['tg', c => ({ id: c.a.id })], ['tg', c => ({ id: c.e.id })]] },
    v => A('Hull Breach, third mode', !v.live(v.a) && !v.live(v.e)));

  A('Fiery Confluence repeats a mode', auto('Fiery Confluence') && E.find('Fiery Confluence').fx.some(f => f.op === 'mx' && f.a[1] === 'r'));
  human('Malevolent Whispers', { cards: bears, steps: [['tg', c => ({ id: c.b.id })]] },
    v => A('Malevolent Whispers steals and pumps', v.me.bf.some(i => i.id === v.b.id && i.c === 0)));
  human('Culling Ritual', { cards: bears.concat([['d', 1, 'bf', 'Sol Ring']]), steps: [] },
    v => A('Culling Ritual adds one mana for each destroyed permanent', v.me.pool.BG === 2, JSON.stringify(v.me.pool)));
  human('Genesis Wave', { x: 0, steps: [] }, v => A('Genesis Wave with X = 0', !v.me.bf.length && v.me.gy.length === 1));
  human('Defend the Celestus', { cards: [['a', 0, 'bf', 'Grizzly Bears'], ['b', 0, 'bf', 'Hill Giant']],
    steps: [['pk', c => ({ ids: [c.a.id, c.b.id] })]] },
    v => A('Defend the Celestus distributes three counters', (v.a.p1 || 0) + (v.b.p1 || 0) === 3 && v.a.p1 && v.b.p1));
  human('Restock', { cards: [['a', 0, 'gy', 'Opt'], ['b', 0, 'gy', 'Forest']], steps: [['pk', c => ({ ids: [c.a.id, c.b.id] })]] },
    v => A('Restock returns two cards and is exiled', v.me.hand.length === 2 && v.me.ex.length === 1 && !v.me.gy.length));
  console.log('Red, green and multicolor spells:', ok, 'passed,', bad, 'failed');
  process.exit(bad ? 1 : 0);
})();
