// White, blue and black instants and sorceries: the parts a comparison with Forge does not reach
// (kicker, flashback, other costs, conditions, counterspells). Run from src after the build.
const E = require('../src/engine.js');
const { preList } = require('./test-decks.js');
E.loadDB(require('fs').readFileSync('cards.txt', 'utf8'));
let bad = 0;
const A = (n, c, x = '') => {
  if (!c) {
    bad++;
    console.log('FAIL', n, x);
  }
};
let g, p, q, r;
// person: seat 0 is a person, otherwise everyone is a computer
const T = (n, f, person) => {
  try {
    E.newGame(['A', 'B', 'C', 'D'].map((name, k) => ({ name, ai: !(person && k === 0), deck: E.parseDeck(preList('rith')) })), { lvl: 0, stop: 'smart', start: 'rnd' });
    g = E.G;
    Object.assign(g, { active: 0, turns: 3, round: 3, prompts: [], tasks: [], step: 'precombatMain', cb: null });
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], pool: {}, life: 40 });
    [p, q, r] = g.players;
    f();
  } catch (e) {
    A(n, false, String(e.stack).split('\n').slice(0, 4).join(' | '));
  }
};
// the same case for a computer player and for a person
const both = (n, f) => {
  T(n + ' (computer)', () => f(n + ' (computer)', false));
  T(n + ' (person)', () => f(n + ' (person)', true), true);
};
const put = (k, s = p, z = 'bf', x = {}) => {
  if (!E.find(k)) throw new Error('no card ' + k);
  const i = { id: g.nid++, objectId: g.nid++, k, o: s.i, c: s.i, ...x };
  s[z].push(i);
  return i;
};
const lands = (k, n, s = p) => Array.from({ length: n }, () => put(k, s));
const on = i => !!E.byId(i.id);
const inZone = (i, s, z) => s[z].some(x => x.id === i.id);
const tokens = (n, s = p) => s.bf.filter(i => E.card(i).n === n).length;
// a person answers the open instructions; pick names the target of each (function of the instruction)
const answer = pick => {
  for (let n = 0; n < 40 && p.tr.length; n++) {
    const t = p.tr.shift();
    const z = pick?.(t.f) || {};
    for (let k = t.k || 1; k--; ) E.apply({ ...t.f, pay: null, ...z }, p, E.byId(t.s) || t.src, undefined, { ...t.it, id: t.s });
  }
};
const flush = pick => {
  for (let n = 0; g.stack.length && n < 20; n++) {
    E.resolve();
    answer(pick);
  }
  E.sba();
};
// cast with the payment the engine finds; o: {kick, x, ac}. Returns the card, or null when it can't be cast.
const cast = (k, o = {}, pick, s = p) => {
  const i = put(k, s, 'hand');
  const pay = E.canCast(s, i, null, { ...o, checkAlternatives: true });
  if (!pay) return null;
  E.cast(s, i, { pay, x: o.x ?? pay.x, kick: o.kick ?? (s.ai ? pay.kick : 0), ctr: o.ctr });
  i.pay = pay;
  if (!o.hold) flush(pick);
  return i;
};
const fromGy = (k, pick) => {
  const i = put(k, p, 'gy');
  const pay = E.gyCast(p, i);
  if (!pay) return null;
  E.cast(p, i, { pay, x: pay.x });
  i.pay = pay;
  flush(pick);
  return i;
};
const at = i => () => ({ tg: i.id });
const attack = (...L) => {
  g.cb = { atks: L.map(i => ({ id: i.id, def: i.c === 0 ? 1 : 0 })), bl: {} };
  for (const i of L) {
    i.atk = g.turns;
    i.tap = 1;
  }
};
const auto = n => E.find(n) && !E.find(n).un;

// ---- counterspells ----
// opp's spell on the stack; returns what the counterspell asks for
const counter = (k, spell = 'Colossal Dreadmaw', before) => {
  let r0;
  T(k + ' on ' + spell, () => {
    lands('Island', 9);
    lands('Swamp', 3);
    before?.();
    const i = put(spell, q, 'hand');
    E.cast(q, i, { pay: { free: 1 }, x: 0 });
    const it = g.stack.at(-1);
    const c = put(k, p, 'hand');
    const f = E.find(k).fx.find(f => f.tr === 'S' && f.op === 'C');
    if (!E.ctrOk(f, it)) return (r0 = { legal: false });
    const pay = E.canCast(p, c, null, { checkAlternatives: true });
    if (!pay) return (r0 = { legal: true, castable: false });
    E.cast(p, c, { pay, x: 0, ctr: it.id });
    r0 = { legal: true, castable: true, un: g.stack.at(-1).un, pay };
    flush();
    Object.assign(r0, { gone: !inZone(i, q, 'bf'), exiled: inZone(i, q, 'ex'), gy: inZone(i, q, 'gy'), tok: p.bf.map(i => E.card(i).n).join() });
  });
  return r0 || {};
};
const un = (k, n, before) => {
  const z = counter(k, 'Colossal Dreadmaw', before);
  A(k + ': the controller has to pay ' + n, z.un === n && z.gone, JSON.stringify(z));
};
un('Abstruse Interference', 1);
A('Abstruse Interference: a Scion', /Eldrazi Scion/.test(counter('Abstruse Interference').tok));
un('Circular Logic', 2, () => ['Opt', 'Forest'].forEach(k => put(k, p, 'gy')));
un('Countervailing Winds', 3, () => ['Opt', 'Forest', 'Forest'].forEach(k => put(k, p, 'gy')));
un('Daze', 1);
un('Geistlight Snare', 3);
un('Ixidor\'s Will', 4, () => (put('Prodigal Sorcerer', p), put('Merfolk Looter', p), put('Prodigal Sorcerer', q), put('Hill Giant', p)));
un('Spell Stutter', 3, () => (put('Spellstutter Sprite', p), put('Spellstutter Sprite', q)));
A('Concerted Defense does not hit a creature spell', counter('Concerted Defense').legal === false);
{
  const z = counter('Concerted Defense', 'Sol Ring', () => (put('Merfolk Looter', p), put('Soul Warden', p)));
  A('Concerted Defense: {1} plus the party', z.un === 1 + ['Merfolk Looter', 'Soul Warden'].filter(k => /Cleric|Rogue|Warrior|Wizard/.test(E.find(k).t)).length, JSON.stringify(z));
}
A('Confirm Suspicions: countered, three Clues', (z => z.gy && z.tok.split('Clue').length === 4)(counter('Confirm Suspicions')));
A('Force of Negation does not hit a creature spell', counter('Force of Negation').legal === false);
{
  const own = counter('Force of Negation', 'Sol Ring');
  A('Force of Negation: the spell is exiled', own.exiled, JSON.stringify(own));
  const free = my => counter('Force of Negation', 'Sol Ring', () => {
    for (const i of p.bf) i.tap = 1;
    put('Opt', p, 'hand');
    if (!my) g.active = 1;
  });
  A('Force of Negation: free with a blue card on another turn', free(false).castable && free(false).exiled);
  A('Force of Negation: not free on your own turn', free(true).castable === false);
}
{
  const flare = k => counter('Flare of Denial', 'Colossal Dreadmaw', () => {
    for (const i of p.bf) i.tap = 1;
    if (k) put(k, p);
  });
  A('Flare of Denial: a blue creature instead of mana', flare('Merfolk Looter').castable && !/Merfolk/.test(flare('Merfolk Looter').tok));
  A('Flare of Denial: a red creature does not pay', flare('Hill Giant').castable === false);
  const tapped = k => counter(k, 'Colossal Dreadmaw', () => p.bf.forEach(i => (i.tap = 1)));
  A('Daze: return an Island', (z => z.castable && z.tok.split('Island').length === 9)(tapped('Daze')), tapped('Daze').tok);
}
T('Geistlight Snare costs less with a Spirit and with an enchantment', () => {
  const t = k => E.total(E.costOf(p, put(k, p, 'hand')));
  A('Geistlight Snare: 3', t('Geistlight Snare') === 3);
  put('Rattlechains');
  A('Geistlight Snare with a Spirit: 2', t('Geistlight Snare') === 2);
  put('Intangible Virtue');
  A('Geistlight Snare with both: 1', t('Geistlight Snare') === 1);
});

// ---- costs: kicker, flashback, other costs ----
const cost = (k, L, n) => T(k + ' cost', () => {
  L?.();
  const v = E.total(E.costOf(p, put(k, p, 'hand')));
  A(k + ': costs ' + n, v === n, v);
});
cost("Assassin's Ink", null, 4);
cost("Assassin's Ink", () => (put('Sol Ring'), put('Intangible Virtue')), 2);
cost('Coastal Breach', null, 4);
cost("Curtains' Call", null, 3);
cost('Sublime Exhalation', null, 4);
cost('Thwart the Grave', null, 6);
cost('Thwart the Grave', () => put('Prodigal Sorcerer'), 5);

// alt(card, needs, result): castable without mana only while the condition and the payment are there
const free = (k, ok, setup) => {
  let v = null;
  T(k + ' without mana', () => {
    setup();
    for (const i of p.bf) if (E.card(i).land) i.tap = 1;
    v = !!E.canCast(p, put(k, p, 'hand'), null, { checkAlternatives: true });
  });
  A(k + (ok ? ': the other cost pays for it' : ': no other cost here'), v === ok, v);
};
free('Abolish', true, () => (put('Plains', p, 'hand'), put('Sol Ring', q)));
free('Abolish', false, () => (put('Island', p, 'hand'), put('Sol Ring', q)));
free('Dark Triumph', true, () => (lands('Swamp', 1), put('Hill Giant')));
free('Dark Triumph', false, () => put('Hill Giant'));
free('Dark Triumph', false, () => lands('Swamp', 1));
free('Ensnare', true, () => lands('Island', 2));
free('Ensnare', false, () => lands('Island', 1));
free('Gush', true, () => lands('Island', 2));
free('Gush', false, () => (lands('Island', 1), lands('Forest', 1)));
free('Angelic Favor', true, () => (lands('Plains', 1), attack(put('Hill Giant', q)), put('Hill Giant')));
free('Angelic Favor', false, () => (lands('Plains', 1), put('Hill Giant')));
free('Angelic Favor', false, () => (attack(put('Hill Giant', q)), put('Hill Giant')));
// the traps cost less while enough creatures attack: exactly one or two lands stay untapped
const trap = (k, land, n, atk, ok) => T(k + ' with ' + atk + ' attackers', () => {
  lands(land, n);
  if (atk) attack(...lands('Hill Giant', atk, q));
  const v = !!E.canCast(p, put(k, p, 'hand'), null, { checkAlternatives: true });
  A(k + ' with ' + atk + ' attackers', v === ok, v);
});
trap('Arrow Volley Trap', 'Plains', 2, 4, true);
trap('Arrow Volley Trap', 'Plains', 2, 3, false);
trap('Lethargy Trap', 'Island', 1, 3, true);
trap('Lethargy Trap', 'Island', 1, 2, false);
both('Gush for two Islands', n => {
  lands('Island', 3).forEach(i => (i.tap = 1));
  const h = p.hand.length;
  A(n, cast('Gush') && p.hand.length === h + 4 && tokens('Island') === 1, p.hand.length + ' ' + tokens('Island'));
});

// additional costs: one of two ways, or mana
const kill = (k, before, ok, x) => both(k + ' ' + x, n => {
  before();
  const t = put('Colossal Dreadmaw', q);
  const c = cast(k, {}, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(n, ok ? c && !on(t) : !c, !!c + ' ' + on(t));
});
kill('Annihilating Glare', () => (lands('Swamp', 1), put('Hill Giant')), true, 'sacrifices');
kill('Annihilating Glare', () => lands('Swamp', 5), true, 'pays 4');
kill('Annihilating Glare', () => lands('Swamp', 4), false, 'has neither');
kill('Deadly Precision', () => lands('Swamp', 5), true, 'pays 4');
kill('Deadly Precision', () => lands('Swamp', 1), false, 'has neither');
kill('Bone Shards', () => (lands('Swamp', 1), put('Hill Giant')), true, 'sacrifices');
kill('Bone Shards', () => (lands('Swamp', 1), put('Opt', p, 'hand')), true, 'discards');
kill('Bone Shards', () => lands('Swamp', 6), false, 'has neither');
both('Minion Missile: 2 damage to the controller', n => {
  lands('Swamp', 2);
  put('Opt', p, 'hand');
  const t = put('Hill Giant', q);
  cast('Minion Missile', {}, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(n, !on(t) && q.life === 38 && r.life === 40 && p.gy.length === 2, q.life + ' ' + p.gy.length);
});

// kicker: unkicked and kicked
const kicked = (k, land, n, check) => both(k, m => {
  for (const kick of [0, 1]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], life: 40 });
    lands(land, kick ? 12 : n);
    check(m + (kick ? ' kicked' : ' unkicked'), kick, pick => cast(k, { kick }, pick));
  }
});
kicked('Bold Defense', 'Plains', 3, (n, kick, go) => {
  const b = put('Hill Giant');
  A(n, go() && E.pow(b) === (kick ? 5 : 4) && E.has(b, '1') === !!kick, E.pow(b));
});
kicked('Dauntless Unity', 'Plains', 2, (n, kick, go) => {
  const b = put('Hill Giant');
  A(n, go() && E.pow(b) === (kick ? 5 : 4) && E.tou(b) === 4, E.pow(b) + '/' + E.tou(b));
});
kicked("Conqueror's Pledge", 'Plains', 5, (n, kick, go) => A(n, go() && tokens('Kor Soldier') === (kick ? 12 : 6), tokens('Kor Soldier')));
kicked('Blood Beckoning', 'Swamp', 1, (n, kick, go) => {
  const L = lands('Hill Giant', 0).concat(put('Hill Giant', p, 'gy'), put('Colossal Dreadmaw', p, 'gy'), put('Opt', p, 'gy'));
  go(f => ({ tgs: L.slice(0, kick ? 2 : 1).map(i => i.id), tg: L[0].id }));
  const back = L.filter(i => inZone(i, p, 'hand'));
  A(n, back.length === (kick ? 2 : 1) && !inZone(L[2], p, 'hand'), back.length);
});
kicked('Hypnotic Cloud', 'Swamp', 2, (n, kick, go) => {
  for (let k = 0; k < 4; k++) put('Opt', q, 'hand');
  go(() => ({ tf: 1 }));
  const left = [q, r, g.players[3]].reduce((a, s) => a + s.hand.length, 0);
  A(n, left === (kick ? 1 : 3), left);
});
kicked("Bloodchief's Thirst", 'Swamp', 1, (n, kick, go) => {
  const small = put('Grizzly Bears', q), big = put('Colossal Dreadmaw', q);
  go(f => ({ tg: kick ? big.id : small.id }));
  A(n, kick ? !on(big) : !on(small) && on(big), on(small) + ' ' + on(big));
});
kicked('Expel the Unworthy', 'Plains', 2, (n, kick, go) => {
  const small = put('Grizzly Bears', q), big = put('Colossal Dreadmaw', q);
  go(f => (f.op === 'K' ? { tg: kick ? big.id : small.id } : {}));
  A(n, kick ? inZone(big, q, 'ex') && q.life === 46 : inZone(small, q, 'ex') && on(big) && q.life === 42, q.life + ' ' + on(big));
});

// flashback and escape
const back = (k, before, check, x = '') => both(k + ' from the graveyard ' + x, n => {
  const z = before();
  check(n, fromGy(k, z?.pick), z);
});
back('Battle Screech', () => (put('Soul Warden'), put('Soul Warden'), put('Soul Warden'), null), (n, i) => A(n, i && tokens('Bird') === 2 && inZone(i, p, 'ex') && p.bf.filter(c => c.tap).length === 3, i && tokens('Bird')));
back('Battle Screech', () => lands('Hill Giant', 3) && null, (n, i) => A(n, !i), 'with red creatures');
back('Group Project', () => lands('Hill Giant', 3) && null, (n, i) => A(n, i && tokens('Spirit') === 1 && inZone(i, p, 'ex')));
back('Group Project', () => lands('Hill Giant', 2) && null, (n, i) => A(n, !i), 'with two creatures');
const beast = () => ({ d: put('Colossal Dreadmaw', p, 'gy') });
back('Dread Return', () => (lands('Hill Giant', 3), (z => ({ ...z, pick: at(z.d) }))(beast())), (n, i, z) => A(n, i && inZone(z.d, p, 'bf') && tokens('Hill Giant') === 0 && inZone(i, p, 'ex'), p.bf.map(i => i.k).join()));
back('Dread Return', () => (lands('Hill Giant', 2), beast()), (n, i) => A(n, !i), 'with two creatures');
back('Generous Revival', () => (lands('Plains', 5), (d => ({ d, pick: at(d) }))(put('Grizzly Bears', p, 'gy'))), (n, i, z) => A(n, i && E.pow(E.byId(z.d.id)) === 3 && inZone(i, p, 'ex')));
back('Antiquities on the Loose', () => lands('Plains', 6) && null, (n, i) => A(n, i && p.bf.filter(c => E.card(c).n === 'Spirit' && c.p1 === 1).length === 2 && inZone(i, p, 'ex'), JSON.stringify(p.bf.slice(6))));
both('Antiquities on the Loose from hand', n => {
  lands('Plains', 6);
  cast('Antiquities on the Loose');
  A(n, p.bf.filter(c => E.card(c).n === 'Spirit' && !c.p1).length === 2, JSON.stringify(p.bf.slice(6)));
});
const cards = n => {
  for (let k = 0; k < n; k++) put('Forest', p, 'gy');
};
back('Fruit of Tizerus', () => (lands('Swamp', 4), cards(3), { pick: () => ({ tf: 1 }) }), (n, i) => A(n, i && g.players.some(s => s.life === 38) && p.ex.length === 3 && inZone(i, p, 'gy'), p.ex.length));
back('Fruit of Tizerus', () => (lands('Swamp', 4), cards(2), null), (n, i) => A(n, !i), 'with two other cards');
back('Glimpse of Freedom', () => (lands('Island', 3), cards(5), null), (n, i) => A(n, i && p.hand.length === 1 && p.ex.length === 5, p.hand.length));
back('Glimpse of Freedom', () => (lands('Island', 3), cards(4), null), (n, i) => A(n, !i), 'with four other cards');

// ---- targets and conditions ----
// hit: the legal target goes although a better illegal one is there; alone, the illegal one stays
const hit = (k, n0, setup) => both(k + ' ' + n0, n => {
  lands('Plains', 6), lands('Swamp', 6), lands('Island', 6);
  const { yes, no } = setup();
  const c = cast(k, {}, f => (f.op === 'K' ? { tg: yes.id } : {}));
  A(n, c && !on(yes) && on(no), !!c + ' ' + on(yes) + ' ' + on(no));
});
const illegal = (k, n0, setup) => T(k + ' ' + n0, () => {
  lands('Plains', 6), lands('Swamp', 6), lands('Island', 6);
  const no = setup();
  cast(k);
  A(k + ' ' + n0, on(no));
});
const atkPair = (a, b) => () => {
  const yes = put(a, q), no = put(b, q);
  attack(yes);
  return { yes, no };
};
hit("Assassin's Blade", 'takes the attacker', atkPair('Hill Giant', 'Colossal Dreadmaw'));
illegal("Assassin's Blade", 'not a black attacker', () => (i => (attack(i), i))(put('Erebos\'s Emissary', q)));
hit('Artillery Blast', 'takes the tapped one', () => ({ yes: put('Grizzly Bears', q, 'bf', { tap: 1 }), no: put('Colossal Dreadmaw', q) }));
hit('Focus Fire', 'takes the attacker', () => (put('Hill Giant'), put('Hill Giant'), atkPair('Hill Giant', 'Colossal Dreadmaw')()));
both('Exile: life equal to the toughness', n => {
  lands('Plains', 3);
  const t = put('Colossal Dreadmaw', q);
  attack(t);
  cast('Exile', {}, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(n, inZone(t, q, 'ex') && p.life === 46, p.life);
});
illegal('Exile', 'not a white attacker', () => (i => (attack(i), i))(put('Serra Angel', q)));
both('Blazing Hope: power at least your life total', n => {
  lands('Plains', 1);
  const t = put('Colossal Dreadmaw', q);
  p.life = 6;
  cast('Blazing Hope', {}, at(t));
  A(n, inZone(t, q, 'ex'));
});
T('Blazing Hope at 7 life', () => {
  lands('Plains', 1);
  const t = put('Colossal Dreadmaw', q);
  p.life = 7;
  cast('Blazing Hope');
  A('Blazing Hope: 6 power is not enough at 7 life', on(t));
});
both('Lay Down Arms: as many Plains as mana value', n => {
  lands('Plains', 2);
  const t = put('Grizzly Bears', q), big = put('Hill Giant', q);
  cast('Lay Down Arms', {}, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(n, inZone(t, q, 'ex') && on(big) && q.life === 43, q.life);
});
both('Command of Unsummoning: two attackers', n => {
  lands('Island', 3);
  const L = lands('Hill Giant', 2, q), home = put('Colossal Dreadmaw', q);
  attack(...L);
  const c = cast('Command of Unsummoning', {}, () => ({ tg: L[0].id, tgs: L.map(i => i.id) }));
  A(n, c && L.every(i => inZone(i, q, 'hand')) && on(home), !!c + L.map(on));
});
both('Back in Town: X outlaws', n => {
  lands('Swamp', 4);
  const L = ['Merfolk Looter', 'Merfolk Looter', 'Prodigal Sorcerer'].map(k => put(k, p, 'gy'));
  cast('Back in Town', { x: 2 }, () => ({ tg: L[0].id, tgs: [L[0].id, L[1].id] }));
  A(n, tokens('Merfolk Looter') === 2 && tokens('Prodigal Sorcerer') === 0, p.bf.map(i => i.k).join());
});
both('Grim Return: a creature that died this turn', n => {
  lands('Swamp', 3);
  const old = put('Colossal Dreadmaw', q, 'gy'), t = put('Hill Giant', q);
  E.move(t, 'gy', { die: 1 });
  cast('Grim Return', {}, at(t));
  A(n, inZone(t, p, 'bf') && inZone(old, q, 'gy'), p.bf.map(i => i.k).join());
});
// a follow-up that depends on the target
const after = (k, legal, land, z, yes, no, check, x) => {
  for (const [nm, want] of [[yes, true], [no, false]])
    both(k + ' with ' + nm, n => {
      lands(land, 9);
      const t = put(nm, z === 'gy' || z === 'mine' ? p : q, z === 'gy' ? 'gy' : 'bf', x);
      if (!want) delete t.p1;
      const h = p.hand.length;
      const c = cast(k, {}, f => (legal.includes(f.op) ? { tg: t.id } : {}));
      const v = c && check(E.byId(t.id), t, p.hand.length - h);
      A(n, c && !!v === want, String(v));
    });
};
after('Blessing of Belzenlok', 'p', 'Swamp', 'mine', 'Isamaru, Hound of Konda', 'Hill Giant', i => E.has(i, 'L'));
after('Dual-Sun Technique', 'p', 'Plains', 'mine', 'Servant of the Scale', 'Hill Giant', (i, t, d) => d > 0, { p1: 1 });
after('Built to Last', 'p', 'Plains', 'mine', 'Ornithopter', 'Hill Giant', i => E.has(i, 'I'));
after('Flare of Faith', 'p', 'Plains', 'mine', 'Soul Warden', 'Hill Giant', (i, t) => E.pow(i) === 4 && E.has(i, 'I'));
after('Fearsome Awakening', 'J', 'Swamp', 'gy', 'Shivan Dragon', 'Colossal Dreadmaw', i => i.p1 === 2);
after('Defy Death', 'J', 'Plains', 'gy', 'Serra Angel', 'Colossal Dreadmaw', i => i.p1 === 2);
after('Return Upon the Tide', 'J', 'Swamp', 'gy', 'Llanowar Elves', 'Hill Giant', () => tokens('Elf Warrior') === 2);
after('Choking Sands', 'K', 'Swamp', 'opp', 'Tundra', 'Island', () => q.life === 38);
after('Icequake', 'K', 'Swamp', 'opp', 'Snow-Covered Island', 'Island', () => q.life === 39);
both('Grip of Desolation: a creature and a land', n => {
  lands('Swamp', 6);
  const c = put('Hill Giant', q), l = put('Tundra', q);
  cast('Grip of Desolation', {}, f => ({ tg: f.a[0] === 'l' ? l.id : c.id }));
  A(n, inZone(c, q, 'ex') && inZone(l, q, 'ex'));
});
// X large enough
for (const [x, want] of [[4, false], [5, true]])
  both("Black Sun's Twilight with X = " + x, n => {
    lands('Swamp', x + 2);
    const t = put('Hill Giant', q), b = put('Grizzly Bears', p, 'gy');
    cast("Black Sun's Twilight", { x }, f => ({ tg: f.op === 'J' ? b.id : t.id }));
    A(n, !on(t) && inZone(b, p, 'bf') === want && (!want || !!E.byId(b.id).tap), p.bf.map(i => i.k).join());
  });
for (const [x, want] of [[9, 0], [10, 10]])
  both('Finale of Glory with X = ' + x, n => {
    lands('Plains', x + 2);
    cast('Finale of Glory', { x });
    A(n, tokens('Soldier') === x && tokens('Angel') === want, tokens('Soldier') + ' ' + tokens('Angel'));
  });
for (const [x, want] of [[9, false], [10, true]])
  both('Finale of Eternity with X = ' + x, n => {
    lands('Swamp', x + 2);
    const t = put('Colossal Dreadmaw', q), b = put('Grizzly Bears', p, 'gy');
    cast('Finale of Eternity', { x }, f => (f.op === 'K' ? { tg: t.id, tgs: [t.id] } : {}));
    A(n, !on(t) && inZone(b, p, 'bf') === want, p.bf.length);
  });
both("Liliana's Triumph with and without a Liliana", n => {
  for (const lili of [0, 1]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], tr: [] });
    lands('Swamp', 2);
    if (lili) put('Liliana of the Veil', p, 'bf', { loy: 3 });
    const t = put('Hill Giant', q);
    put('Opt', q, 'hand');
    cast("Liliana's Triumph");
    A(n + ' ' + lili, !on(t) && q.hand.length === 1 - lili, on(t) + ' ' + q.hand.length);
  }
});
both('Chart a Course: no discard after an attack', n => {
  for (const rd of [0, 1]) {
    Object.assign(p, { bf: [], hand: [], gy: [], rd: rd ? g.turns : null });
    lands('Island', 2);
    cast('Chart a Course', {}, () => ({}));
    A(n + ' ' + rd, p.ai ? p.hand.length === 1 + rd : p.hand.length + g.prompts.length >= 1, p.hand.length);
  }
});
both("Cauldron's Gift: mills only for three black mana", n => {
  for (const b of [2, 3]) {
    Object.assign(p, { bf: [], hand: [], gy: [], tr: [] });
    lands('Swamp', b), lands('Island', 5 - b);
    const t = put('Hill Giant', p, 'gy'), l = p.lib.length;
    cast("Cauldron's Gift", {}, f => (f.op === 'J' ? { tg: t.id } : {}));
    A(n + ' ' + b, E.byId(t.id)?.p1 === 1 && l - p.lib.length === (b === 3 ? 4 : 0), l - p.lib.length);
  }
});
both('Malicious Affliction: a copy only after a creature died', n => {
  const seen = [];
  for (const died of [0, 1]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [] });
    g.died = died;
    lands('Swamp', 2);
    const L = [put('Hill Giant', q), put('Colossal Dreadmaw', q)];
    cast('Malicious Affliction', { hold: 1 });
    if (g.stack.at(-1).trig) E.resolve();
    seen.push(g.stack.length);
    flush(() => ({ tg: L.find(on)?.id }));
    // the computer's copy keeps the target, a person chooses another one
    A(n + ' ' + died, L.filter(on).length === (p.ai ? 1 : 1 - died) && seen.at(-1) === 1 + died, L.filter(on).length + ' ' + seen);
  }
});
T("Mentor's Guidance is copied with a Wizard", () => {
  for (const w of [0, 1]) {
    Object.assign(p, { bf: [], hand: [], gy: [], tr: [] });
    lands('Island', 3);
    put(w ? 'Prodigal Sorcerer' : 'Hill Giant');
    cast("Mentor's Guidance");
    A("Mentor's Guidance " + w, p.hand.length === 1 + w, p.hand.length);
  }
});
T('Aphetto Dredging returns three of one type', () => {
  p.typ = 'Elf';
  lands('Swamp', 4);
  const L = ['Llanowar Elves', 'Elvish Mystic', 'Fyndhorn Elves', 'Hill Giant'].map(k => put(k, p, 'gy'));
  cast('Aphetto Dredging');
  A('Aphetto Dredging', L.slice(0, 3).every(i => inZone(i, p, 'hand')) && inZone(L[3], p, 'gy'), p.hand.map(i => i.k).join());
});
T('Bloodline Bidding: only the chosen type, convoke', () => {
  A('Bloodline Bidding has convoke', E.find('Bloodline Bidding').kw.includes('$'));
  p.typ = 'Elf';
  lands('Swamp', 8);
  const L = ['Llanowar Elves', 'Elvish Mystic', 'Hill Giant'].map(k => put(k, p, 'gy'));
  cast('Bloodline Bidding');
  A('Bloodline Bidding', inZone(L[0], p, 'bf') && inZone(L[1], p, 'bf') && inZone(L[2], p, 'gy'), p.bf.map(i => i.k).join());
});
T('Coordinated Barrage counts the chosen type', () => {
  p.typ = 'Elf';
  lands('Plains', 1);
  lands('Llanowar Elves', 4);
  const t = put('Hill Giant', q), home = put('Grizzly Bears', q);
  attack(t);
  cast('Coordinated Barrage');
  A('Coordinated Barrage', !on(t) && on(home), on(t));
});
T('Riot Control: life per opposing creature, no damage to you', () => {
  lands('Plains', 3);
  put('Hill Giant', q), put('Hill Giant', r), put('Hill Giant');
  cast('Riot Control');
  A('Riot Control: 2 life', p.life === 42, p.life);
  E.apply({ tr: 'S', op: 'L', a: ['5', 'T', 'd'], tf: 0 }, q, put('Fireball', q, 'gy'), undefined, {});
  A('Riot Control: damage prevented', p.life === 42, p.life);
});
T('March of Progress overloaded', () => {
  lands('Island', 9);
  put('Ornithopter'), put('Ornithopter', q), put('Sol Ring');
  E.apply(E.find('March of Progress').fx.find(f => f.tr[0] === 'o'), p, put('March of Progress', p, 'gy'), undefined, {});
  A('March of Progress: each artifact creature you control', tokens('Ornithopter') === 2 && tokens('Sol Ring') === 1, p.bf.map(i => i.k).join());
});
T('Adverse Conditions freezes two creatures', () => {
  lands('Island', 4);
  const L = lands('Hill Giant', 2, q);
  cast('Adverse Conditions');
  A('Adverse Conditions', L.every(i => i.tap) && tokens('Eldrazi Scion') === 1, L.map(i => i.tap).join());
});
// aftermath (cast the second half only from the graveyard) is missing in the engine
T('Dusk // Dawn keeps asking', () => A('Dusk // Dawn', !auto('Dusk')));
T('the rest at the next upkeep', () => {
  for (const k of ['Bone Harvest', 'Clairvoyance']) A(k + ' draws later', E.find(k).fx.some(f => f.op === 'nu') && auto(k));
});
console.log(bad ? bad + ' failed' : 'all ok');
