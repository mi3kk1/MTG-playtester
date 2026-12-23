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
// ==== package 2 ====
un('Evasive Action', 2);
un('Oppressive Will', 2, () => ['Opt', 'Opt'].forEach(k => put(k, p, 'hand')));
un('Override', 2, () => ['Sol Ring', 'Ornithopter'].forEach(k => put(k)));
un("Rakshasa's Disdain", 2, () => ['Opt', 'Forest'].forEach(k => put(k, p, 'gy')));
un('Rune Snag', 6, () => (put('Rune Snag', p, 'gy'), put('Rune Snag', q, 'gy')));
un('Spell Rupture', 3, () => put('Hill Giant'));
un('Spell Syphon', 2, () => (put('Merfolk Looter'), put('Prodigal Sorcerer'), put('Hill Giant')));
un("Thassa's Rebuff", 2, () => (put('Merfolk Looter'), put('Prodigal Sorcerer')));
un('Flip the Switch', 4);
un('Spell Contortion', 2);
for (const [k, yes, no] of [['Swan Song', 'Divination', 'Hill Giant'], ['Strix Serenade', 'Hill Giant', 'Divination'], ['Stern Scolding', 'Grizzly Bears', 'Colossal Dreadmaw']]) {
  A(k + ' hits ' + yes, counter(k, yes).gy, JSON.stringify(counter(k, yes)));
  A(k + ' does not hit ' + no, counter(k, no).legal === false);
}
A('Stern Scolding: toughness 2 is enough', counter('Stern Scolding', 'Boggart Brute').gy);
for (const k of ['Swan Song', 'Strix Serenade'])
  T(k + ': the Bird goes to the controller of the spell', () => {
    lands('Island', 1);
    const i = put(k === 'Swan Song' ? 'Divination' : 'Hill Giant', q, 'hand');
    E.cast(q, i, { pay: { free: 1 }, x: 0 });
    const c = put(k, p, 'hand'), it = g.stack.at(-1);
    E.cast(p, c, { pay: E.canCast(p, c), x: 0, ctr: it.id });
    flush();
    A(k + ': Bird', tokens('Bird', q) === 1 && tokens('Bird') === 0 && E.pow(q.bf.find(i => E.card(i).n === 'Bird')) === 2);
  });
A('Thwart: three Islands instead of mana', (z => z.castable && z.tok.split('Island').length === 7)(counter('Thwart', 'Colossal Dreadmaw', () => p.bf.forEach(i => (i.tap = 1)))));

free('Massacre', true, () => (lands('Swamp', 1), put('Plains', q)));
free('Massacre', false, () => (lands('Swamp', 1), lands('Plains', 1)));
free('Massacre', false, () => put('Plains', q));
free('Submerge', true, () => (lands('Island', 1), put('Forest', q)));
free('Submerge', false, () => (lands('Island', 1), put('Plains', q)));
free("Sivvi's Ruse", true, () => (lands('Plains', 1), put('Mountain', q)));
free("Sivvi's Ruse", false, () => (lands('Mountain', 1), put('Mountain', q)));
free('Outbreak', true, () => put('Swamp', p, 'hand'));
free('Outbreak', false, () => put('Island', p, 'hand'));
free('Ramosian Rally', true, () => (lands('Plains', 1), put('Hill Giant')));
free('Ramosian Rally', false, () => (lands('Plains', 1), put('Hill Giant', p, 'bf', { tap: 1 })));
free("Orim's Cure", true, () => (lands('Plains', 1), put('Hill Giant')));
free("Orim's Cure", false, () => put('Hill Giant'));
free('Rouse', true, () => (lands('Swamp', 1), put('Hill Giant')));
free('Rouse', false, () => (lands('Island', 1), put('Hill Giant')));
free('Snapback', true, () => (put('Opt', p, 'hand'), put('Hill Giant', q)));
free('Snapback', false, () => (put('Shock', p, 'hand'), put('Hill Giant', q)));
free('Sunscour', true, () => (put('Soul Warden', p, 'hand'), put('Soul Warden', p, 'hand')));
free('Sunscour', false, () => (put('Soul Warden', p, 'hand'), put('Opt', p, 'hand')));
free('Soul Spike', true, () => (put('Duress', p, 'hand'), put('Duress', p, 'hand')));
free('Soul Spike', false, () => put('Duress', p, 'hand'));
free('Tidal Bore', true, () => (lands('Island', 1), put('Hill Giant', q)));
free('Tidal Bore', false, () => (lands('Forest', 1), put('Hill Giant', q)));
trap('Pitfall Trap', 'Plains', 1, 1, true);
trap('Pitfall Trap', 'Plains', 1, 2, false);
cost('Of One Mind', null, 3);
cost('Of One Mind', () => (put('Soul Warden'), put('Hill Giant')), 1);
cost('Of One Mind', () => put('Hill Giant'), 3);
cost('Mental Modulation', null, 1);
cost('Mental Modulation', () => (g.active = 1), 2);

hit('Pitfall Trap', 'takes the one without flying', atkPair('Hill Giant', 'Serra Angel'));
hit('Sonar Strike', 'takes the tapped one', () => ({ yes: put('Hill Giant', q, 'bf', { tap: 1 }), no: put('Colossal Dreadmaw', q) }));
hit('Surge of Righteousness', 'takes the red attacker', atkPair('Hill Giant', 'Shivan Dragon'));
illegal('Surge of Righteousness', 'not a white attacker', () => (i => (attack(i), i))(put('Serra Angel', q)));
hit("Gideon's Defeat", 'takes the white attacker', atkPair('Serra Angel', 'Hill Giant'));
hit("Liliana's Defeat", 'takes the black one', () => ({ yes: put('Gravedigger', q), no: put('Colossal Dreadmaw', q) }));
hit('Practiced Tactics', 'counts the party', () => (put('Soul Warden'), put('Prodigal Sorcerer'), atkPair('Hill Giant', 'Colossal Dreadmaw')()));
hit('Ghastly Demise', 'takes toughness up to the graveyard', () => (cards(3), { yes: put('Hill Giant', q), no: put('Serra Angel', q) }));
illegal('Ghastly Demise', 'not a black one', () => (cards(9), put('Gravedigger', q)));
both("Liliana's Defeat on a Liliana", n => {
  lands('Swamp', 1);
  const t = put('Liliana of the Veil', q, 'bf', { loy: 3 });
  cast("Liliana's Defeat", {}, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(n, !on(t) && q.life === 37 && p.life === 40, q.life);
});
// Fatal Push looks at revolt once: a permanent of yours that it destroys does not let it destroy a second one
both('Fatal Push', n => {
  for (const [rvt, big] of [[0, 0], [1, 1]]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], rvt: null });
    if (rvt) p.rvt = g.turns;
    lands('Swamp', 1);
    const own = put('Llanowar Elves'), small = put('Grizzly Bears', q), four = put('Serra Angel', r), three = put('Phyrexian Rager', q), five = put('Colossal Dreadmaw', r);
    let k = 0;
    cast('Fatal Push', {}, () => (k++, { tg: rvt ? three.id : own.id }));
    const gone = [own, small, three, four, five].filter(i => !on(i)).length;
    A(n + ' revolt ' + rvt, gone === 1 && on(four) && on(five) && (p.ai ? on(own) : true), gone);
  }
});
both('Prismatic Ending: colors of mana spent', n => {
  lands('Plains', 1), lands('Island', 1);
  const t = put('Grizzly Bears', q), big = put('Hill Giant', q);
  let legal;
  cast('Prismatic Ending', { x: 1 }, f => ((legal = f.a[4]), { tg: t.id }));
  A(n, inZone(t, q, 'ex') && on(big));
});
T('Prismatic Ending: one color does not exile a card with mana value 2', () => {
  lands('Plains', 2);
  const t = put('Grizzly Bears', q);
  cast('Prismatic Ending', { x: 1 });
  A('Prismatic Ending: one color', on(t));
});

after("Essence Flux", 'e', 'Island', 'mine', 'Rattlechains', 'Hill Giant', i => i.p1 === 1);
after("Siren's Ruse", 'e', 'Island', 'mine', 'Kitesail Freebooter', 'Hill Giant', (i, t, d) => d > 0);
after('Splash Portal', 'e', 'Island', 'mine', 'Storm Crow', 'Hill Giant', (i, t, d) => d > 0);
after("Oblivion's Hunger", 'p', 'Swamp', 'mine', 'Servant of the Scale', 'Hill Giant', (i, t, d) => d > 0, { p1: 1 });
for (const [k, want] of [['Bloodshot Cyclops', false], ['Hill Giant', true]])
  T('Eye Gouge on ' + k, () => {
    lands('Swamp', 1);
    const t = put(k, q);
    cast('Eye Gouge', {}, f => (f.op === 'K' ? { tg: t.id } : {}));
    A('Eye Gouge on ' + k, on(t) === want, on(t));
  }, true);
for (const [k, want] of [['Ornithopter', false], ['Hill Giant', true]])
  both('Topple the Statue with ' + k, n => {
    lands('Plains', 3);
    const t = put(k, q);
    cast('Topple the Statue', {}, f => (f.op === 't' ? { tg: t.id } : {}));
    A(n, p.ai ? p.hand.length === 1 : on(t) === want && (!want || t.tap) && p.hand.length === 1, JSON.stringify([on(t), t.tap, p.hand.length, g.log.slice(-4).map(l => l.s)]));
  });
after('Thwip!', 'p', 'Plains', 'mine', 'Giant Spider', 'Hill Giant', () => p.life === 42);
both('Gather the Townsfolk: five at 5 life', n => {
  for (const [life, want] of [[6, 2], [5, 5]]) {
    Object.assign(p, { bf: [], life });
    lands('Plains', 2);
    cast('Gather the Townsfolk');
    A(n + ' ' + life, tokens('Human') === want, tokens('Human'));
  }
});
both('Force Away: loot only with power 4', n => {
  for (const w of [0, 1]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [] });
    g.prompts = [];
    lands('Island', 2);
    if (w) put('Colossal Dreadmaw');
    const t = put('Hill Giant', q), l = p.lib.length;
    cast('Force Away', {}, f => (f.op === 'K' ? { tg: t.id } : {}));
    A(n + ' ' + w, inZone(t, q, 'hand') && (p.ai && w ? l - p.lib.length <= 1 : l - p.lib.length === w), l - p.lib.length);
  }
});
both('two cards or two life: Decode Transmissions, Hymn of the Faller', n => {
  for (const w of [0, 1]) {
    for (const s of g.players) Object.assign(s, { hand: [], life: 40 });
    lands('Swamp', 5);
    g.nlb = w ? g.turns : null;
    cast('Decode Transmissions');
    A(n + ' Decode ' + w, p.hand.length === 2 && p.life === (w ? 40 : 38) && q.life === (w ? 38 : 40), p.life + ' ' + q.life);
    p.hand = [];
    cast('Hymn of the Faller');
    A(n + ' Hymn ' + w, p.hand.length === 1 + w, p.hand.length);
  }
});
both('Gruesome Discovery: you choose after a creature died', n => {
  for (const w of [0, 1]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [] });
    lands('Swamp', 4);
    g.died = w;
    for (const s of [q, r, g.players[3]]) ['Forest', 'Forest', 'Colossal Dreadmaw', 'Shivan Dragon'].forEach(k => put(k, s, 'hand'));
    cast('Gruesome Discovery', {}, () => ({ tf: 1 }));
    const s = [q, r, g.players[3]].find(s => s.gy.length);
    A(n + ' ' + w, s?.gy.length === 2 && (!w || s.gy.every(i => !E.card(i).land)), s?.gy.map(i => i.k).join());
  }
});
back('Predictive Preparations', () => (lands('Plains', 4), (L => ({ L, pick: () => ({ tg: L[0].id, tgs: L.map(i => i.id) }) }))(lands('Hill Giant', 2))), (n, i, z) => A(n, i && z.L.every(i => i.p1 === 1) && inZone(i, p, 'ex')));
for (const [k, n0, want] of [['Morbid Curiosity', 'Colossal Dreadmaw', 6], ['Morbid Curiosity', 'Sol Ring', 1]])
  both(k + ' for ' + n0, n => {
    lands('Swamp', 3);
    put(n0);
    cast(k);
    A(n, p.hand.length === want && tokens(n0) === 0, p.hand.length);
  });
both("Tormented Thoughts: as many cards as the creature's power", n => {
  lands('Swamp', 3);
  put('Hill Giant');
  for (let k = 0; k < 5; k++) for (const s of [q, r, g.players[3]]) put('Opt', s, 'hand');
  cast('Tormented Thoughts', {}, () => ({ tf: 1 }));
  A(n, [q, r, g.players[3]].some(s => s.hand.length === 2) && tokens('Hill Giant') === 0, q.hand.length);
});
both('Necrotic Fumes exiles your creature', n => {
  lands('Swamp', 3);
  const own = put('Grizzly Bears'), t = put('Colossal Dreadmaw', q);
  cast('Necrotic Fumes', {}, at(t));
  A(n, inZone(own, p, 'ex') && inZone(t, q, 'ex'));
});
T('Necrotic Fumes needs a creature', () => {
  lands('Swamp', 3);
  put('Colossal Dreadmaw', q);
  A('Necrotic Fumes without a creature', !cast('Necrotic Fumes'));
});
both('Ruthless Disposal: a card and a creature for two creatures', n => {
  lands('Swamp', 5);
  put('Opt', p, 'hand'), put('Grizzly Bears');
  const L = [put('Colossal Dreadmaw', q), put('Shivan Dragon', r)];
  cast('Ruthless Disposal', {}, () => ({ tg: L[0].id, tgs: L.map(i => i.id) }));
  A(n, !L.some(on) && p.hand.length === 0 && tokens('Grizzly Bears') === 0, L.map(on).join());
});
both('Scrounge for Eternity: mana value 5 or less', n => {
  lands('Swamp', 3);
  put('Sol Ring');
  const t = put('Serra Angel', p, 'gy'), big = put('Colossal Dreadmaw', p, 'gy');
  cast('Scrounge for Eternity', {}, f => (f.op === 'J' ? { tg: t.id } : {}));
  A(n, inZone(t, p, 'bf') && inZone(big, p, 'gy') && tokens('Lander') === 1, p.bf.map(i => i.k || E.card(i).n).join());
});
both('Desperate Plea: power up to the sacrificed creature', n => {
  if (!p.ai) return;
  lands('Swamp', 2);
  put('Hill Giant');
  const t = put('Serra Angel', p, 'gy');
  put('Colossal Dreadmaw', q);
  cast('Desperate Plea');
  A(n, inZone(t, p, 'gy'), p.bf.map(i => i.k).join());
});
both("Karn's Temporal Sundering needs a legend", n => {
  lands('Island', 6);
  const t = put('Hill Giant', q);
  A(n + ' without', !cast("Karn's Temporal Sundering"));
  put('Isamaru, Hound of Konda');
  const c = cast("Karn's Temporal Sundering", {}, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(n + ' with', c && inZone(c, p, 'ex') && inZone(t, q, 'hand'), JSON.stringify(p.ex));
});
both('Shell Shield: hexproof only when kicked', n => {
  for (const kick of [0, 1]) {
    Object.assign(p, { bf: [], hand: [] });
    lands('Island', 1 + kick);
    const t = put('Hill Giant');
    cast('Shell Shield', { kick }, f => (f.op === 'p' ? { tg: t.id } : {}));
    A(n + ' ' + kick, E.tou(t) === 6 && E.has(t, 'X') === !!kick, E.tou(t));
  }
});
both("can't be blocked", n => {
  for (const k of ["Taigam's Strike", 'Distortion Strike', 'Stealth Mission']) {
    Object.assign(p, { bf: [], hand: [] });
    lands('Island', 4);
    const t = put('Hill Giant'), b = put('Colossal Dreadmaw', q);
    A(n + ' ' + k + ' before', E.canBlock(b, t));
    cast(k, {}, f => (f.a[3] === 'Z' ? {} : { tg: t.id }));
    A(n + ' ' + k, !E.canBlock(b, t));
  }
});
T('Rite of Undoing: delve, yours and theirs', () => {
  A('Rite of Undoing: delve', E.find('Rite of Undoing').kw.includes('v'));
  lands('Island', 5);
  const a = put('Grizzly Bears'), b = put('Hill Giant', q);
  cast('Rite of Undoing', {}, f => ({ tg: f.a[5] === 'Y' ? a.id : b.id }));
  A('Rite of Undoing', inZone(a, p, 'hand') && inZone(b, q, 'hand'), on(a) + ' ' + on(b));
}, true);
T('Swarm Surge: first strike for the colorless ones', () => {
  lands('Swamp', 3);
  const a = put('Ornithopter'), b = put('Hill Giant');
  cast('Swarm Surge');
  A('Swarm Surge', E.has(a, '1') && !E.has(b, '1') && E.pow(b) === 5 && E.pow(a) === 2);
});
T("Sivvi's Ruse: your creatures take no damage", () => {
  lands('Plains', 4);
  const a = put('Grizzly Bears'), b = put('Grizzly Bears', q);
  cast("Sivvi's Ruse");
  for (const i of [a, b]) E.hurtCr(i, 5, null, put('Shivan Dragon', r));
  E.sba();
  A("Sivvi's Ruse", on(a) && !on(b), on(a) + ' ' + on(b));
});

// ==== package 3: red, green, multicolor and colorless ====
// dmg: how much damage the target takes; every case is [setup, expected]
const dmgTo = (k, land, n, cases, o = {}) => cases.forEach(([setup, want], j) => T(k + ' case ' + j, () => {
  const m = k + ' case ' + j;
  lands(land, n);
  const z = setup?.() || {};
  const t = z.t || put('Colossal Dreadmaw', q);
  const c = cast(k, o, f => (f.op === 'K' ? { tg: t.id } : {}));
  A(m, c && (want === 'gone' ? !on(t) : on(t) && (t.dmg || 0) === want), (c && 1) + ' ' + on(t) + ' ' + t.dmg);
}, true));
dmgTo('Dark Temper', 'Mountain', 3, [[null, 2], [() => put('Gravedigger'), 'gone'], [() => put('Gravedigger', q) && {}, 2]]);
dmgTo('Invasive Maneuvers', 'Mountain', 2, [[null, 3]]);
dmgTo("Crater's Claws", 'Mountain', 4, [[null, 3], [() => put('Serra Angel') && {}, 5]], { x: 3 });
dmgTo('Thunder Salvo', 'Mountain', 2, [[null, 2], [() => ((p.sp = 2), {}), 4]]);
dmgTo('Galvanic Bombardment', 'Mountain', 1, [[null, 2], [() => (put('Galvanic Bombardment', p, 'gy'), put('Galvanic Bombardment', q, 'gy'), {}), 3]]);
both('Combustion Technique exiles', n => {
  lands('Mountain', 2);
  const t = put('Hill Giant', q);
  put('Water Whip', p, 'gy');
  cast('Combustion Technique', {}, at(t));
  A(n, inZone(t, q, 'ex'), JSON.stringify(q.gy.map(i => i.k)));
});
// the second instruction depends on the target
for (const [k, land, spell, yes, no, stat] of [
  ['Molten Rain', 'Mountain', 'K', 'Tundra', 'Island', [38, 40]],
  ['Starfall', 'Mountain', 'K', "Erebos's Emissary", 'Hill Giant', [37, 40]],
  ['Burn the Impure', 'Mountain', 'K', 'Glistener Elf', 'Hill Giant', [37, 40]],
  ['Word of Blasting', 'Mountain', 'K', 'Wall of Omens', null, [38, 40]],
])
  for (const [nm, want] of [[yes, stat[0]], [no, stat[1]]])
    if (nm)
      both(k + ' on ' + nm, n => {
        lands(land, 6);
        const t = put(nm, q);
        A(n, cast(k, {}, f => (f.op === spell ? { tg: t.id } : {})) && q.life === want && p.life === 40, q.life);
      });
for (const [k, setup, want] of [
  ["Misthios's Fury", () => put('Short Sword'), 38],
  ["Misthios's Fury", () => put('Sol Ring'), 40],
  ['Judgment Bolt', () => (put('Short Sword'), put('Short Sword')), 38],
  ['Judgment Bolt', () => put('Sol Ring'), 40],
])
  both(k + ' ' + want, n => {
    lands('Mountain', 4), setup();
    const t = put('Hill Giant', q);
    A(n, cast(k, {}, f => (f.op === 'K' ? { tg: t.id } : {})) && q.life === want, q.life);
  });
both('Searing Barrage: three red mana', n => {
  for (const [land, want] of [['Mountain', 37], ['Forest', 40]]) {
    p.bf = [], p.tr = [], q.life = 40;
    lands('Mountain', land === 'Mountain' ? 5 : 1), lands('Forest', land === 'Mountain' ? 0 : 4);
    const t = put('Serra Angel', q);
    A(n + ' ' + land, cast('Searing Barrage', {}, f => (f.op === 'K' ? { tg: t.id } : {})) && q.life === want, q.life);
  }
});
both('Rolling Spoil: black mana', n => {
  for (const [land, want] of [['Swamp', false], ['Forest', true]]) {
    p.bf = [], q.bf = [], p.tr = [];
    lands('Forest', 3), lands(land, 1);
    const l = put('Island', q), c = put('Llanowar Elves', q);
    A(n + ' ' + land, cast('Rolling Spoil', {}, f => (f.op === 'K' ? { tg: l.id } : {})) && !on(l) && on(c) === want, on(l) + ' ' + on(c));
  }
});
both('Smashing Success: a Treasure for an artifact that was destroyed', n => {
  for (const [nm, want] of [['Sol Ring', 1], ['Island', 0], ['Darksteel Ingot', 0]]) {
    p.bf = [], q.bf = [], p.tr = [];
    lands('Mountain', 4);
    const t = put(nm, q);
    cast('Smashing Success', {}, f => (f.op === 'K' ? { tg: t.id } : {}));
    A(n + ' ' + nm, tokens('Treasure') === want && on(t) === (nm === 'Darksteel Ingot'), tokens('Treasure') + ' ' + on(t));
  }
});
// pumps that look at the creature, or at the turn
for (const [k, land, nm, kw, want] of [
  ["Gimli's Fury", 'Mountain', 'Isamaru, Hound of Konda', 'T', true],
  ["Gimli's Fury", 'Mountain', 'Hill Giant', 'T', false],
  ['Built to Smash', 'Mountain', 'Ornithopter', 'T', true],
  ['Built to Smash', 'Mountain', 'Hill Giant', 'T', false],
])
  both(k + ' on ' + nm, n => {
    lands(land, 2);
    const t = put(nm), base = E.pow(t);
    attack(t);
    A(n, cast(k, {}, at(t)) && E.pow(t) === base + 3 && E.has(t, 'T') === want, E.pow(t) + ' ' + E.has(t, 'T'));
  });
illegal('Built to Smash', 'only an attacking creature', () => (lands('Mountain', 1), put('Hill Giant', q)));
for (const act of [0, 1])
  T('Stolen Vitality, active ' + act, () => {
    lands('Mountain', 2);
    g.active = act;
    const t = put('Hill Giant');
    cast('Stolen Vitality', {}, at(t));
    A('Stolen Vitality, active ' + act, E.pow(t) === 6 && E.has(t, 'T') === !act && E.has(t, '1') === !!act);
  }, true);
for (const w of [0, 1])
  both('Efflorescence, life gained ' + w, n => {
    lands('Forest', 3);
    p.gained = w;
    const t = put('Hill Giant');
    cast('Efflorescence', {}, at(t));
    A(n, t.p1 === 2 && E.has(t, 'T') === !!w && E.has(t, 'I') === !!w, t.p1);
  });
both('Surge of Strength: the mana value of the target', n => {
  lands('Mountain', 1), lands('Forest', 1);
  put('Shock', p, 'hand');
  const t = put('Serra Angel');
  A(n, cast('Surge of Strength', {}, at(t)) && E.pow(t) === 9 && E.has(t, 'T') && p.hand.length === 0 && p.gy.length === 2, E.pow(t) + ' ' + p.hand.length);
});
T('Surge of Strength needs a red or green card', () => {
  lands('Mountain', 1), lands('Forest', 1);
  put('Opt', p, 'hand'), put('Serra Angel');
  A('Surge of Strength without a red or green card', !cast('Surge of Strength'));
});
both('Bulk Up doubles the power', n => {
  lands('Mountain', 2);
  const t = put('Serra Angel');
  A(n, cast('Bulk Up', {}, at(t)) && E.pow(t) === 8 && E.tou(t) === 4, E.pow(t));
});
back('Bulk Up', () => (lands('Mountain', 6), (t => ({ t, pick: at(t) }))(put('Serra Angel'))), (n, i, z) => A(n, i && E.pow(z.t) === 8 && inZone(i, p, 'ex')));
back('Lava Dart', () => (put('Mountain'), (t => ({ t, pick: at(t) }))(put('Llanowar Elves', q))), (n, i, z) => A(n, i && !on(z.t) && tokens('Mountain') === 0 && inZone(i, p, 'ex')));
back('Lava Dart', () => (put('Forest'), put('Llanowar Elves', q), null), (n, i) => A(n, !i), 'without a Mountain');
back('Duel Tactics', () => (lands('Mountain', 2), (t => ({ t, pick: at(t) }))(put('Hill Giant', q))), (n, i, z) => A(n, i && (p.ai || z.t.dmg === 1) && (p.ai || !E.canBlock(z.t, put('Hill Giant'))) && inZone(i, p, 'ex')));
back('Shattered Perception', () => (lands('Mountain', 6), put('Forest', p, 'hand'), put('Forest', p, 'hand'), null), (n, i) => A(n, i && p.hand.length === 2 && p.gy.length === 2, p.hand.length));
back('Flash of Defiance', () => (lands('Mountain', 2), ['Serra Angel', 'Llanowar Elves', 'Shivan Dragon'].map(k => put(k, q))), (n, i, L) => {
  const a = put('Hill Giant');
  A(n, i && p.life === 37 && L.map(b => +E.canBlock(b, a)).join('') === '001', p.life);
});
back('Pursue the Past', () => (lands('Mountain', 2), lands('Plains', 2), null), (n, i) => A(n, i && p.life === 42 && (!p.ai || p.hand.length === 0) && inZone(i, p, 'ex'), p.life + ' ' + p.hand.length));
for (const w of [0, 1])
  both('Barrage of Boulders, power 4 ' + w, n => {
    lands('Mountain', 3);
    const a = put(w ? 'Serra Angel' : 'Hill Giant'), g3 = put('Hill Giant'), b = put('Hill Giant', q);
    cast('Barrage of Boulders');
    A(n, b.dmg === 1 && !a.dmg && E.canBlock(b, g3) === !w, b.dmg);
  });
both('Calming Verse', n => {
  for (const w of [0, 1]) {
    p.bf = [], q.bf = [];
    lands('Forest', 4 + w);
    const a = put('Intangible Virtue'), b = put('Intangible Virtue', q);
    cast('Calming Verse');
    A(n + ' untapped land ' + w, !on(b) && on(a) === !w, on(a) + ' ' + on(b));
  }
});
both('Blot Out the Sky', n => {
  for (const x of [5, 6]) {
    p.bf = [], q.bf = [];
    lands('Plains', 4), lands('Swamp', 4);
    const a = put('Sol Ring', q), c = put('Hill Giant', q);
    cast('Blot Out the Sky', { x });
    A(n + ' ' + x, tokens('Inkling') === x && p.bf.filter(i => E.card(i).n === 'Inkling').every(i => i.tap) && on(a) === (x < 6) && on(c), tokens('Inkling') + ' ' + on(a));
  }
});
both('Subterranean Tremors', n => {
  for (const x of [3, 4, 8]) {
    p.bf = [], q.bf = [];
    lands('Mountain', 9);
    const a = put('Sol Ring', q), f = put('Serra Angel', q), c = put('Hill Giant', q);
    cast('Subterranean Tremors', { x });
    A(n + ' ' + x, !on(c) && on(f) && on(a) === (x < 4) && tokens('Lizard') === +(x > 7), on(a) + ' ' + tokens('Lizard'));
  }
});
T('Vicious Rivalry pays X life', () => {
  const n = 'Vicious Rivalry pays X life';
  lands('Swamp', 2), lands('Forest', 2);
  const a = put('Sol Ring', q), b = put('Hill Giant', q), c = put('Grizzly Bears', q);
  lands('Grizzly Bears', 4, r);
  const s = cast('Vicious Rivalry', { x: 2 });
  A(n, s && p.life === 38 && !on(a) && on(b) && !on(c), p.life + ' ' + on(a) + on(b) + on(c));
}, true);
both("Fix What's Broken: exactly X", n => {
  lands('Plains', 2), lands('Swamp', 2);
  const a = put('Grizzly Bears', p, 'gy'), b = put('Hill Giant', p, 'gy'), c = put('Sol Ring', p, 'gy'), d = put('Mind Stone', p, 'gy');
  cast("Fix What's Broken", { x: 2 });
  A(n, p.life === 38 && inZone(a, p, 'bf') && inZone(d, p, 'bf') && inZone(b, p, 'gy') && inZone(c, p, 'gy'), p.life + p.bf.map(i => i.k).join());
});
T("Gaea's Balance", () => {
  const n = "Gaea's Balance";
  lands('Forest', 9);
  for (const k of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) p.lib.unshift({ ...put(k, p, 'hand') }), p.hand.pop();
  const c = cast("Gaea's Balance", {});
  A(n, c && ['Plains', 'Island', 'Swamp', 'Mountain'].every(k => p.bf.some(i => E.card(i).t.includes(k))) && p.gy.filter(i => E.card(i).land).length === 5, p.bf.map(i => i.k).join());
});
T("Gaea's Balance needs five lands", () => {
  lands('Forest', 4);
  A("Gaea's Balance with four lands", !cast("Gaea's Balance"));
});
both('Saproling Migration', n => {
  for (const kick of [0, 1]) {
    p.bf = [];
    lands('Forest', kick ? 6 : 2);
    cast('Saproling Migration', { kick });
    A(n + ' ' + kick, tokens('Saproling') === (kick ? 4 : 2), tokens('Saproling'));
  }
});
T("Nature's Panoply for three", () => {
  lands('Forest', 7);
  const L = lands('Hill Giant', 3);
  cast("Nature's Panoply", { kick: 2 }, () => ({ tg: L[0].id, tgs: L.map(i => i.id) }));
  A("Nature's Panoply for three", L.every(i => i.p1 === 1) && p.bf.filter(i => E.card(i).land && i.tap).length === 7, L.map(i => i.p1).join() + ' ' + p.bf.filter(i => i.tap).length);
}, true);
// choices with a cost while the spell resolves
T('Heated Argument and Vengeful Possession: nothing to pay with', () => {
  const n = 'nothing to pay with';
  lands('Mountain', 9);
  const t = put('Colossal Dreadmaw', q);
  cast('Vengeful Possession', {}, f => (f.op === 'S' ? { tg: t.id } : {}));
  A(n + ' takes it', t.c === 0 && !t.tap && E.has(t, 'H') && p.hand.length === 0, t.c + ' ' + p.hand.length);
  const u = put('Colossal Dreadmaw', q);
  p.gy = [], q.life = 40;
  cast('Heated Argument', {}, f => (f.op === 'K' ? { tg: u.id } : {}));
  A(n + ' kills it', !on(u) && q.life === 40, q.life);
});
T('Heated Argument: the computer exiles a card', () => {
  lands('Mountain', 5);
  cards(2);
  put('Colossal Dreadmaw', q);
  cast('Heated Argument');
  A('Heated Argument: the computer exiles a card', q.life === 38 ? p.ex.length === 1 : p.ex.length === 0, q.life + ' ' + p.ex.length);
});
both('Squirming Emergence: mana value up to the permanent cards', n => {
  lands('Swamp', 2), lands('Forest', 1);
  cards(2);
  put('Opt', p, 'gy');
  const t = put('Hill Giant', p, 'gy'), u = put('Serra Angel', p, 'gy'), big = put('Colossal Dreadmaw', p, 'gy');
  cast('Squirming Emergence', {}, at(u));
  A(n, inZone(u, p, 'bf') && inZone(big, p, 'gy') && inZone(t, p, 'gy'), p.bf.map(i => i.k).join());
});
both('Detonate: only mana value X', n => {
  lands('Mountain', 2);
  const a = put('Sol Ring', q), b = put('Mind Stone', q);
  A(n, cast('Detonate', { x: 1 }, at(a)) && !on(a) && on(b) && q.life === 39, q.life);
});
for (const [k, spell, life] of [['Essence Backlash', 'Hill Giant', 37], ['Mindswipe', 'Hill Giant', 38]])
  T(k + ' on ' + spell, () => {
    lands('Island', 3), lands('Mountain', 3);
    E.cast(q, put(spell, q, 'hand'), { pay: { free: 1 }, x: 0 });
    const c = put(k, p, 'hand');
    E.cast(p, c, { pay: E.canCast(p, c), x: 2, ctr: g.stack.at(-1).id });
    flush();
    A(k, q.life === life && p.life === 40 && tokens(spell, q) === 0, q.life + ' ' + tokens(spell, q));
  });
A('Essence Backlash does not hit a sorcery', counter('Essence Backlash', 'Divination').legal === false);
T('Force of Rowan copies a spell', () => {
  lands('Mountain', 5);
  E.cast(p, put('Divination', p, 'hand'), { pay: { free: 1 }, x: 0 });
  const c = put('Force of Rowan', p, 'hand');
  E.cast(p, c, { pay: E.canCast(p, c), x: 0 });
  flush();
  A('Force of Rowan copies a spell', p.hand.length === 4, p.hand.length);
});
// other costs
free('Pyrokinesis', true, () => (put('Shock', p, 'hand'), put('Hill Giant', q)));
free('Pyrokinesis', false, () => (put('Opt', p, 'hand'), put('Hill Giant', q)));
free('Cave-In', true, () => put('Shock', p, 'hand'));
free('Cave-In', false, () => put('Opt', p, 'hand'));
free('Mogg Alarm', true, () => lands('Mountain', 2));
free('Mogg Alarm', false, () => (lands('Mountain', 1), lands('Forest', 2)));
free('Thunderclap', true, () => (lands('Mountain', 1), put('Hill Giant', q)));
free('Thunderclap', false, () => (lands('Forest', 1), put('Hill Giant', q)));
free('Mogg Salvage', true, () => (lands('Mountain', 1), put('Island', q), put('Sol Ring', q)));
free('Mogg Salvage', false, () => (lands('Mountain', 1), put('Forest', q), put('Sol Ring', q)));
free('Mogg Salvage', false, () => (lands('Forest', 1), put('Island', q), put('Sol Ring', q)));
free('Refreshing Rain', true, () => (lands('Forest', 1), put('Swamp', q)));
free('Refreshing Rain', false, () => (lands('Forest', 1), put('Island', q)));
// divided damage is limited to the right targets and amount
T('Volcanic Wind, Jaws of Stone, Pyrokinesis: the computer kills one creature with the total', () => {
  for (const [k, n] of [['Volcanic Wind', 4], ['Jaws of Stone', 6], ['Pyrokinesis', 4]]) {
    for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], tr: [], life: 40 });
    lands('Mountain', 6);
    const L = [put('Hill Giant'), put('Hill Giant'), put('Colossal Dreadmaw', q), put(n === 6 ? 'Shivan Dragon' : 'Serra Angel', r)];
    cast(k);
    A(k, !on(L[2]) || !on(L[3]), L.map(i => on(i) + ':' + i.dmg).join());
  }
});
both('Lava Storm: attackers or blockers', n => {
  lands('Mountain', 5);
  const a = put('Grizzly Bears', q), b = put('Grizzly Bears', q);
  attack(a);
  cast('Lava Storm', {}, () => ({}));
  if (p.ai) A(n, !on(a) && on(b), on(a) + ' ' + on(b));
});
// ==== package 4: all colors ====
const reset = () => {
  for (const s of g.players) Object.assign(s, { bf: [], hand: [], gy: [], ex: [], tr: [], life: 40 });
};
free('Downhill Charge', true, () => (lands('Mountain', 1), put('Hill Giant')));
free('Downhill Charge', false, () => (lands('Forest', 1), put('Hill Giant')));
free('Flameshot', true, () => (put('Mountain', p, 'hand'), put('Hill Giant', q)));
free('Flameshot', false, () => (put('Forest', p, 'hand'), put('Hill Giant', q)));
free('Flare of Cultivation', true, () => put('Llanowar Elves'));
free('Flare of Cultivation', false, () => put('Hill Giant'));
free('Unmask', true, () => put('Duress', p, 'hand'));
free('Unmask', false, () => put('Opt', p, 'hand'));
free('Force of Vigor', true, () => (put('Llanowar Elves', p, 'hand'), put('Sol Ring', q), (g.active = 1)));
free('Force of Vigor', false, () => (put('Llanowar Elves', p, 'hand'), put('Sol Ring', q)));
free('Force of Vigor', false, () => (put('Opt', p, 'hand'), put('Sol Ring', q), (g.active = 1)));
T('Flare of Duplication copies a spell', () => {
  lands('Mountain', 3);
  E.cast(p, put('Divination', p, 'hand'), { pay: { free: 1 }, x: 0 });
  const c = put('Flare of Duplication', p, 'hand');
  E.cast(p, c, { pay: E.canCast(p, c), x: 0 });
  flush();
  A('Flare of Duplication copies a spell', p.hand.length === 4, p.hand.length);
});
cost('Wilt in the Heat', null, 4);
cost('Wilt in the Heat', () => (p.lgy = g.turns), 2);
// kicker
for (const [k, land, n0, check] of [
  ["Aang's Journey", 'Forest', 2, kick => p.life === 42 && (p.ai ? p.hand.length === 1 : true)],
  ['Reclaim the Wastes', 'Forest', 1, kick => !p.ai || p.hand.length === (kick ? 2 : 1)],
  ['Wild Onslaught', 'Forest', 4, kick => p.bf.filter(i => i.p1 === (kick ? 2 : 1)).length === 1],
  ['Savage Offensive', 'Mountain', 2, kick => p.bf.some(i => E.has(i, '1') && E.pow(i) === (kick ? 4 : 3))],
  ['Strength of Night', 'Forest', 3, kick => p.bf.some(i => E.card(i).n === 'Hill Giant' && E.pow(i) === 4) && p.bf.some(i => E.card(i).n === 'Walking Corpse' && E.pow(i) === (kick ? 5 : 3))],
])
  both(k, n => {
    for (const kick of [0, 1]) {
      reset();
      if (kick) lands(land, 6), lands('Forest', 1), lands('Swamp', 1);
      else lands(land, n0);
      put('Hill Giant');
      if (k === 'Strength of Night') put('Walking Corpse');
      A(n + ' kicked ' + kick, cast(k, { kick }) && check(kick), p.life + ' ' + p.hand.length + ' ' + p.bf.filter(i => E.card(i).cr).map(E.pow));
    }
  });
both("Vampire's Bite", n => {
  for (const kick of [0, 1]) {
    reset();
    lands('Swamp', kick ? 4 : 1);
    const t = put('Hill Giant');
    A(n + ' ' + kick, cast("Vampire's Bite", { kick }, f => (f.op === 'p' ? { tg: t.id } : {})) && E.pow(t) === 6 && E.has(t, 'L') === !!kick, E.pow(t));
  }
});
both("Zuko's Conviction", n => {
  for (const kick of [0, 1]) {
    reset();
    lands('Swamp', kick ? 5 : 1);
    const t = put('Hill Giant', p, 'gy');
    cast("Zuko's Conviction", { kick }, at(t));
    A(n + ' ' + kick, inZone(t, p, kick ? 'bf' : 'hand') && (!kick || E.byId(t.id).tap), kick);
  }
});
both('Overload: mana value 2, or 5 with the kicker', n => {
  for (const [kick, yes, no] of [[0, 'Mind Stone', 'Gilded Lotus'], [1, 'Gilded Lotus', 'Meteor Golem']]) {
    reset();
    lands('Mountain', kick ? 3 : 1);
    const t = put(yes, q), u = put(no, q);
    cast('Overload', { kick }, at(t));
    A(n + ' ' + kick, !on(t) && on(u), on(t) + ' ' + on(u));
  }
});
T('Overload without the kicker has no target with mana value 5', () => {
  lands('Mountain', 1);
  const t = put('Gilded Lotus', q);
  cast('Overload');
  A('Overload without the kicker', on(t));
});
T('Wildfire Howl with the gift', () => {
  lands('Mountain', 3);
  const a = put('Grizzly Bears', q), b = put('Hill Giant', q);
  cast('Wildfire Howl', { kick: 1 }, f => (f.op === 'K' ? { tg: b.id } : {}));
  A('Wildfire Howl with the gift', !on(a) && !on(b), on(a) + ' ' + on(b));
}, true);
T('Wildfire Howl without the gift', () => {
  lands('Mountain', 3);
  const a = put('Grizzly Bears', q), b = put('Hill Giant', q), n = g.players.map(s => s.hand.length).join();
  cast('Wildfire Howl');
  A('Wildfire Howl without the gift', !on(a) && on(b) && b.dmg === 2 && g.players.map(s => s.hand.length).join() === n, b.dmg);
}, true);
T('Rude Awakening with entwine', () => {
  const L = lands('Forest', 8);
  cast('Rude Awakening', { kick: 1 });
  A('Rude Awakening with entwine', L.every(i => !i.tap && E.card(i).cr && E.pow(i) === 2), L.map(i => i.tap + '/' + !!E.card(i).cr).join());
});
// from the graveyard
back('Hungry for More', () => (lands('Swamp', 2), lands('Mountain', 1), null), (n, i) => A(n, i && tokens('Vampire') === 1 && p.bf.some(c => c.eot === 's') && inZone(i, p, 'ex')));
back("Ghoulcaller's Harvest", () => (lands('Swamp', 3), lands('Forest', 2), put('Hill Giant', p, 'gy'), put('Hill Giant', p, 'gy'), put('Hill Giant', p, 'gy'), null), (n, i) => A(n, i && tokens('Zombie') === 2 && inZone(i, p, 'ex'), tokens('Zombie')));
back('Rite of the Moth', () => (lands('Swamp', 3), lands('Plains', 3), (t => ({ t, pick: at(t) }))(put('Hill Giant', p, 'gy'))), (n, i, z) => A(n, i && inZone(z.t, p, 'bf') && inZone(i, p, 'ex')));
back("Tracker's Instincts", () => (lands('Island', 3), null), (n, i) => A(n, i && inZone(i, p, 'ex') && (!p.ai || p.gy.length >= 3), p.gy.length));
back("Tracker's Instincts", () => (lands('Forest', 3), null), (n, i) => A(n, !i), 'without blue mana');
back('Winterthorn Blessing', () => (lands('Island', 1), lands('Forest', 2), (z => ({ ...z, pick: f => ({ tg: (f.op === 'P' ? z.a : z.b).id }) }))({ a: put('Hill Giant'), b: put('Serra Angel', q) })), (n, i, z) => A(n, i && z.a.p1 === 1 && z.b.tap && !z.a.tap && inZone(i, p, 'ex'), z.a.p1 + ' ' + z.b.tap));
back('Twinned Vision', () => (lands('Island', 3), put('Forest', p, 'hand'), null), (n, i) => A(n, i && p.hand.length === 2 && inZone(i, p, 'ex'), p.hand.length));
both('Twinned Vision from the hand', n => {
  lands('Island', 2);
  cast('Twinned Vision');
  A(n, p.hand.length === 1, p.hand.length);
});
// conditions
both('Cankerous Thirst', n => {
  for (const [land, up, down] of [['Swamp', 0, 1], ['Forest', 1, 0]]) {
    reset();
    lands(land, 4);
    const a = put('Hill Giant'), b = put('Hill Giant', q);
    cast('Cankerous Thirst', {}, f => ({ tg: (f.op === 'K' ? b : a).id }));
    A(n + ' ' + land, on(b) === !down && E.pow(a) === 3 + 3 * up, on(b) + ' ' + E.pow(a));
  }
});
both("River's Grasp", n => {
  for (const [land, u, b] of [['Swamp', 0, 1], ['Island', 1, 0]]) {
    reset();
    lands(land, 4);
    const t = put('Hill Giant', q);
    for (const s of g.players.slice(1)) put('Opt', s, 'hand');
    cast("River's Grasp", {}, f => (f.op === 'K' ? { tg: t.id } : { tf: 1 }));
    A(n + ' ' + land, on(t) === !u && g.players.slice(1).reduce((c, s) => c + s.gy.length, 0) === b, on(t) + ' ' + g.players.map(s => s.gy.length));
  }
});
T('Mythos of Brokkos', () => {
  for (const w of [0, 1]) {
    reset();
    lands('Forest', 2 + !w * 2), w && (lands('Island', 1), lands('Swamp', 1));
    const n = p.lib.length;
    cast('Mythos of Brokkos');
    A('Mythos of Brokkos ' + w, n - p.lib.length === w, n - p.lib.length);
  }
});
both('Price of Loyalty: mana of a Treasure', n => {
  for (const w of [0, 1]) {
    reset();
    lands('Mountain', w ? 2 : 3);
    if (w) E.token(p, 45, 1);
    const t = put('Hill Giant', q);
    cast('Price of Loyalty', {}, at(t));
    A(n + ' ' + w, t.c === 0 && E.pow(t) === 3 + 2 * w && E.has(t, 'H'), E.pow(t));
  }
});
both("Roku's Mastery", n => {
  lands('Mountain', 6);
  const t = put('Serra Angel', q);
  A(n, cast("Roku's Mastery", { x: 4 }, at(t)) && !on(t));
});
both('Shower of Coals', n => {
  for (const [c, dead] of [[6, 0], [7, 1]]) {
    reset();
    lands('Mountain', 5), cards(c);
    const L = lands('Hill Giant', 3, q).map((i, j) => (j ? i : i));
    cast('Shower of Coals', {}, () => ({ tg: L[0].id, tgs: L.map(i => i.id) }));
    A(n + ' ' + c, p.ai && !dead ? true : L.every(i => on(i) === !dead), L.map(on).join());
  }
});
T('Sundering Stroke', () => {
  for (const [land, dead] of [['Mountain', 3], ['Forest', 1]]) {
    reset();
    lands('Mountain', land === 'Mountain' ? 7 : 1), lands('Forest', 6);
    if (land === 'Mountain') p.bf = p.bf.filter(i => E.card(i).n === 'Mountain');
    const L = [put('Colossal Dreadmaw', q), put('Colossal Dreadmaw', r), put('Colossal Dreadmaw', q)];
    cast('Sundering Stroke');
    A('Sundering Stroke ' + land, L.filter(i => !on(i)).length <= dead && (dead === 1 || L.filter(i => !on(i)).length > 1), L.map(on).join());
  }
});
both('Withering Curse', n => {
  for (const w of [0, 1]) {
    reset();
    p.gained = w;
    lands('Swamp', 3);
    const L = [put('Grizzly Bears', q), put('Colossal Dreadmaw', q), put('Serra Angel', r)];
    cast('Withering Curse');
    A(n + ' ' + w, !on(L[0]) && on(L[1]) === !w && on(L[2]) === !w, L.map(on).join());
  }
});
both('Zealous Display', n => {
  for (const w of [0, 1]) {
    reset();
    g.active = w;
    lands('Plains', 3);
    const t = put('Hill Giant', p, 'bf', { tap: 1 });
    cast('Zealous Display');
    A(n + ' ' + w, E.pow(t) === 5 && !!t.tap === !w, E.pow(t) + ' ' + t.tap);
  }
});
both('Yip Yip!', n => {
  for (const [k, w] of [['Kazandu Blademaster', true], ['Hill Giant', false]]) {
    reset();
    lands('Plains', 1);
    const t = put(k), base = E.pow(t);
    cast('Yip Yip!', {}, at(t));
    A(n + ' ' + k, E.pow(t) === base + 2 && E.has(t, 'F') === w, E.pow(t));
  }
});
both('Edge of Autumn', n => {
  for (const [c, w] of [[4, 1], [5, 0]]) {
    reset();
    lands('Forest', c);
    const l = p.lib.length;
    cast('Edge of Autumn');
    A(n + ' ' + c, l - p.lib.length === w && p.bf.length === c + w, l - p.lib.length + ' ' + p.bf.length);
  }
});
T('Giant Opportunity', () => {
  for (const [f, giant, food] of [[2, 1, 0], [1, 0, 4]]) {
    reset();
    lands('Forest', 3);
    E.token(p, 44, f);
    cast('Giant Opportunity');
    A('Giant Opportunity ' + f, (tokens('Giant') === giant && tokens('Food') === food) || (f === 2 && tokens('Food') === 5), tokens('Giant') + ' ' + tokens('Food'));
  }
});
both('Tend the Pests', n => {
  lands('Swamp', 1), lands('Forest', 1);
  put('Hill Giant');
  A(n, cast('Tend the Pests') && tokens('Pest') === 3 && tokens('Hill Giant') === 0, tokens('Pest'));
});
T("Lumaret's Favor copies itself after life gain", () => {
  for (const w of [0, 1]) {
    reset();
    p.gained = w;
    lands('Forest', 2);
    const t = put('Hill Giant');
    cast("Lumaret's Favor", {}, at(t));
    A("Lumaret's Favor " + w, E.pow(t) === 5 + 2 * w, E.pow(t));
  }
});
both('Unified Strike: Soldiers on the battlefield', n => {
  lands('Plains', 1);
  E.token(q, 14, 2);
  const a = put('Grizzly Bears', q), b = put('Hill Giant', q);
  attack(a, b);
  cast('Unified Strike', {}, at(a));
  A(n, inZone(a, q, 'ex') && on(b), on(a) + ' ' + on(b));
});
T('Wither and Bloom from the graveyard', () => {
  lands('Swamp', 2);
  put('Hill Giant');
  const c = E.find('Wither and Bloom').fx.find(f => f.op === 'P');
  A('Wither and Bloom: works from the graveyard and exiles itself', c && c.tr === 'g1B|E', JSON.stringify(c));
});
T('Lorehold Command: life for the target player, draw two for the sacrifice', () => {
  const L = E.find('Lorehold Command').fx.filter(f => f.tr === 'S').map(f => f.op + f.m);
  A('Lorehold Command', L.join() === 'O1,B1,K1,H2,E1,D2', L.join());
});
// ---- package 5: learn, cleave and overload, replicate, additional combats, damage to a player or planeswalker ----
// cast for the alternative cost in the text (cleave, overload), with exactly the mana it needs
const castAlt = (k, alt, pick) => {
  const i = put(k, p, 'hand'), pay = E.canCast(p, i, alt, {});
  if (!pay) return null;
  E.cast(p, i, { pay, alt, x: pay.x });
  flush(pick);
  return i;
};
const face = s => f => (f.op === 'K' && f.a[0].includes('f') ? { tf: s.i } : {});
both('Path of Peril: mana value 2 or less, all creatures when cleaved', n => {
  for (const cleave of [0, 1]) {
    reset();
    lands('Swamp', 5), lands('Plains', 1);
    const a = put('Grizzly Bears', q), b = put('Hill Giant', q);
    const c = cleave ? castAlt('Path of Peril', '4WB') : cast('Path of Peril');
    A(n + ' ' + cleave, c && !on(a) && on(b) === !cleave, on(a) + ' ' + on(b));
  }
});
both('Winged Portent: flyers only, every creature when cleaved', n => {
  for (const cleave of [0, 1]) {
    reset();
    lands('Island', 5), lands('Forest', 1);
    put('Hill Giant'), put('Wind Drake'), put('Grizzly Bears');
    const h = p.hand.length;
    const c = cleave ? castAlt('Winged Portent', '4GU') : cast('Winged Portent');
    A(n + ' ' + cleave, c && p.hand.length - h === (cleave ? 3 : 1), p.hand.length - h);
  }
  reset();
  lands('Island', 5);
  A(n + ' without green mana', !castAlt('Winged Portent', '4GU'));
});
for (const [k, alt, basic, yes, no, dead] of [
  ['Fierce Retribution', '5W', 'Plains', 'Hill Giant', null, 1],
  ['Parasitic Grasp', '1BB', 'Swamp', 'Elite Vanguard', 'Grizzly Bears', 1],
])
  T(k + ': the cleaved spell takes any creature', () => {
    lands(basic, 6);
    const t = put(no || yes, q);
    A(k + ' cleaved', castAlt(k, alt, at(t)) && !on(t) === !!dead, on(t));
  });
both('Blustersquall: one creature, overloaded all of the opponents', n => {
  for (const over of [0, 1]) {
    reset();
    lands('Island', 4);
    const own = put('Hill Giant'), a = put('Craw Wurm', q), b = put('Grizzly Bears', r);
    const c = over ? castAlt('Blustersquall', '3U') : cast('Blustersquall', {}, at(a));
    A(n + ' ' + over, c && !own.tap && !!a.tap && !!b.tap === !!over, [own.tap, a.tap, b.tap].join());
  }
});
T('Teleportal overloaded: every own creature', () => {
  lands('Island', 4), lands('Mountain', 1);
  const a = put('Hill Giant'), b = put('Grizzly Bears'), c = put('Grizzly Bears', q);
  A('Teleportal', castAlt('Teleportal', '3UR') && E.pow(a) === 4 && E.pow(b) === 3 && E.pow(c) === 2, [a, b, c].map(E.pow).join());
});
both('Blightning: the player who is dealt damage discards', n => {
  lands('Swamp', 2), lands('Mountain', 1);
  lands('Forest', 0);
  for (const s of [q, r]) for (let k = 0; k < 3; k++) put('Forest', s, 'hand');
  cast('Blightning', {}, face(q));
  const hit = [q, r, g.players[3]].find(s => s.life === 37);
  A(n, hit && (hit === q || p.ai) && (hit === g.players[3] || hit.hand.length === 1) && p.life === 40, [q, r].map(s => s.life + '/' + s.hand.length).join(' '));
});
T('Blightning on a planeswalker: its controller discards', () => {
  lands('Swamp', 2), lands('Mountain', 1);
  for (let k = 0; k < 3; k++) put('Forest', q, 'hand'), put('Forest', p, 'hand');
  const w = put('Garruk Wildspeaker', q, 'bf', { loy: 4 });
  cast('Blightning', {}, f => (f.op === 'K' ? { tg: w.id } : {}));
  A('Blightning, planeswalker', q.life === 40 && w.loy === 1 && q.hand.length === 1 && p.hand.length === 3, [q.life, w.loy, q.hand.length, p.hand.length].join());
}, true);
both('Eternal Flame: half, rounded up, to yourself', n => {
  lands('Mountain', 5);
  cast('Eternal Flame', {}, face(q));
  A(n, p.life === 37 && [q, r, g.players[3]].some(s => s.life === 35), p.life);
});
both('Final Strike: the power of the sacrificed creature', n => {
  A(n + ' without a creature', (lands('Swamp', 4), !E.canCast(p, put('Final Strike', p, 'hand'), null, {})));
});
both('Sulfurous Blast: 3 in your main phase, else 2', n => {
  for (const mine of [1, 0]) {
    reset();
    g.active = mine ? 0 : 1;
    lands('Mountain', 4);
    const t = put('Hill Giant', q);
    cast('Sulfurous Blast');
    const d = mine ? 3 : 2;
    A(n + ' ' + mine, on(t) === !mine && p.life === 40 - d && q.life === 40 - d, on(t) + ' ' + p.life);
  }
  g.active = 0;
});
both('Impossible Inferno: a card from exile only with delirium', n => {
  for (const w of [0, 1]) {
    reset();
    lands('Mountain', 5);
    if (w) for (const k of ['Shock', 'Forest', 'Hill Giant', 'Divination']) put(k, p, 'gy');
    const t = put('Craw Wurm', q), x = p.ex.length;
    cast('Impossible Inferno', {}, at(t));
    A(n + ' ' + w, !on(t) && p.ex.length - x === w, p.ex.length - x);
  }
});
both("Outlaws' Fury: the card needs an outlaw", n => {
  for (const [k, w] of [['Hill Giant', 0], ['Goblin Deathraiders', 0], ['Prosperous Pirates', 1]]) {
    reset();
    lands('Mountain', 3);
    put(k);
    const x = p.ex.length;
    cast("Outlaws' Fury");
    A(n + ' ' + k, p.ex.length - x === w, p.ex.length - x);
  }
});
both("Kami's Flare: 2 more to the controller with a modified creature", n => {
  for (const w of [0, 1]) {
    reset();
    lands('Mountain', 2);
    put('Hill Giant', p, 'bf', w ? { p1: 1 } : {});
    const t = put('Grizzly Bears', q);
    cast("Kami's Flare", {}, at(t));
    A(n + ' ' + w, !on(t) && q.life === 40 - 2 * w, q.life);
  }
});
both('Skull Raid: a card for each one not discarded', n => {
  for (const have of [0, 1, 3]) {
    reset();
    lands('Swamp', 4);
    for (const s of [q, r, g.players[3]]) {
      s.hand = [];
      for (let k = 0; k < have; k++) put('Forest', s, 'hand');
    }
    const l = p.lib.length;
    cast('Skull Raid', {}, f => (f.op === 'Q' ? { tf: q.i } : {}));
    A(n + ' ' + have, l - p.lib.length === Math.max(0, 2 - have), l - p.lib.length);
  }
});
both('Fury of the Horde: only the creatures that attacked untap, one more combat', n => {
  lands('Mountain', 7);
  const a = put('Hill Giant', p, 'bf', { tap: 1, atk: g.turns }), b = put('Hill Giant', p, 'bf', { tap: 1 });
  A(n, cast('Fury of the Horde') && !a.tap && !!b.tap && !!g.xc, [a.tap, b.tap, g.xc].join());
});
T('Quantum Misalignment: the copy of a legend stays beside it', () => {
  const n = 'Quantum Misalignment';
  lands('Island', 5);
  const t = put('Isamaru, Hound of Konda');
  cast('Quantum Misalignment', {}, f => (f.op === 'cp' ? { tg: t.id } : {}));
  A(n, p.bf.filter(i => E.card(i).n === 'Isamaru, Hound of Konda').length === 2, p.bf.length);
}, true);
T('Learn: discard a card to draw one, or nothing', () => {
  for (const have of [0, 1]) {
    reset();
    lands('Island', 3);
    p.hand = [];
    if (have) put('Forest', p, 'hand');
    const l = p.lib.length;
    cast('Pop Quiz');
    A('Pop Quiz ' + have, [1, 2].includes(l - p.lib.length) && p.hand.length === 1 + have, l - p.lib.length + ' ' + p.hand.length);
  }
});
both('Hatred: X life for +X/+0', n => {
  lands('Swamp', 5);
  const t = put('Hill Giant');
  const c = cast('Hatred', p.ai ? {} : { x: 3 }, at(t));
  A(n, c && p.life < 40 && E.pow(t) === 3 + 40 - p.life, p.life + ' ' + E.pow(t));
});
both('Foolish Fate: 3 life only after you gained life', n => {
  for (const w of [0, 1]) {
    reset();
    p.gained = w;
    lands('Swamp', 3);
    const t = put('Hill Giant', q);
    cast('Foolish Fate', {}, at(t));
    A(n + ' ' + w, !on(t) && q.life === 40 - 3 * w, q.life);
  }
  p.gained = 0;
});
both('Aggressive Sabotage: 3 damage only when kicked', n => {
  for (const kick of [0, 1]) {
    reset();
    lands('Swamp', 3);
    if (kick) lands('Mountain', 1);
    for (const s of g.players) if (s !== p) s.hand = [put('Forest', s, 'hand'), put('Forest', s, 'hand')];
    cast('Aggressive Sabotage', { kick }, f => (f.op === 'Q' ? { tf: q.i } : {}));
    const hit = g.players.filter(s => s !== p && !s.hand.length);
    A(n + ' ' + kick, hit.length === 1 && hit[0].life === 40 - 3 * kick && p.life === 40, hit.map(s => s.life).join());
  }
});
both('To the Slaughter: one permanent, both kinds with delirium', n => {
  for (const w of [0, 1]) {
    reset();
    lands('Swamp', 3);
    if (w) for (const k of ['Shock', 'Forest', 'Hill Giant', 'Divination']) put(k, p, 'gy');
    for (const s of g.players) if (s !== p) put('Hill Giant', s), put('Garruk Wildspeaker', s, 'bf', { loy: 3 });
    cast('To the Slaughter', {}, f => (f.op === 'E' && f.a[2] === 'T' ? { tf: q.i } : {}));
    const left = g.players.filter(s => s !== p).map(s => s.bf.length).sort().join();
    A(n + ' ' + w, left === (w ? '0,2,2' : '1,2,2'), left);
  }
});
for (const [k, basic, cost, need] of [
  ["Satyr's Cunning", 'Mountain', 3, 2],
  ['Sleep of the Dead', 'Island', 3, 3],
  ['Sweet Oblivion', 'Island', 4, 4],
])
  T(k + ': escape needs the other cards', () => {
    for (const have of [need - 1, need]) {
      reset();
      lands(basic, cost);
      const t = put('Hill Giant', q);
      for (let n = 0; n < have; n++) put('Forest', p, 'gy');
      const c = fromGy(k, f => (f.op === 't' ? { tg: t.id } : f.op === 'I' ? { tf: q.i } : {}));
      A(k + ' ' + have, !!c === (have === need) && p.ex.length === (c ? need : 0), !!c + ' ' + p.ex.length);
    }
  });
both('Caught in the Crossfire: outlaws and the others are separate modes', n => {
  lands('Mountain', 4);
  const a = put('Prosperous Pirates', q, 'bf', { dmg: 1 }), b = put('Grizzly Bears', q);
  A(n, cast('Caught in the Crossfire', { md: [1] }) && (p.ai || (on(a) && !on(b))), on(a) + ' ' + on(b));
});
both('Assault on Osgiliath: an Orc Army with X counters, haste and double strike for Goblins and Orcs', n => {
  lands('Mountain', 6);
  const a = put('Hill Giant');
  cast('Assault on Osgiliath', { x: 3 });
  const army = p.bf.find(i => E.isT?.(E.card(i), 'Army') || /Army/.test(E.card(i).t));
  A(n, army && E.pow(army) === 3 && E.has(army, 'H') && E.has(army, '2') && !E.has(a, 'H'), army && E.pow(army));
});
both('Formless Genesis: as big as your lands in the graveyard', n => {
  lands('Forest', 3);
  for (let k = 0; k < 4; k++) put('Forest', p, 'gy');
  cast('Formless Genesis');
  const t = p.bf.find(i => E.card(i).n === 'Shapeshifter');
  A(n, t && E.pow(t) === 4 && E.tou(t) === 4 && E.has(t, 'D'), t && E.pow(t));
});
both('Faebloom Trick without a creature to tap', n => {
  lands('Island', 3);
  A(n, cast('Faebloom Trick') && tokens('Faerie') === 2, tokens('Faerie'));
});
T('Ooze Spill: counter and a Mutagen', () => {
  lands('Island', 3);
  const c = counter('Ooze Spill', 'Hill Giant');
  A('Ooze Spill', c && tokens('Mutagen') === 1, tokens('Mutagen'));
});
T('Return of the Nightstalkers: only your own Swamps', () => {
  lands('Swamp', 7);
  lands('Swamp', 2, q);
  const c = put('Abyssal Nightstalker', p, 'gy'), d = put('Hill Giant', p, 'gy');
  cast('Return of the Nightstalkers');
  A('Return of the Nightstalkers', on(c) && !on(d) && p.bf.length === 1 && q.bf.length === 2, p.bf.length + ' ' + q.bf.length);
});
both('Ideas Unbound: three cards, gone at the next end step', n => {
  lands('Island', 2);
  const l = p.lib.length;
  cast('Ideas Unbound');
  A(n, l - p.lib.length === 3 && g.ez?.length === 1 && g.ez[0].f.op === 'Q' && g.ez[0].f.a[0] === '3', JSON.stringify(g.ez));
  g.ez = [];
});
// package 6: spells that need the functions of requests 98, 99, 101 and 110
for (const [k, land, cost, type] of [
  ['Fumarole', 'Swamp', 0, 'c'],
  ['Spiteful Blow', 'Swamp', 6, 'c'],
  ['Plague Spores', 'Swamp', 0, 'c'],
  ['Stomp and Howl', 'Forest', 3, 'ae'],
])
  both(k + ': destroys both and needs both targets', n => {
    const pay = () => (cost ? lands(land, cost) : (lands('Swamp', 5), lands('Mountain', 2)));
    pay();
    const one = type === 'c' ? put('Hill Giant', q) : put('Sol Ring', q);
    const two = type === 'c' ? put('Forest', q) : put('Propaganda', q);
    const life = p.life;
    const aim = f => (f.op === 'K' ? { tg: (/[ca]/.test(f.a[0]) ? one : two).id } : {});
    A(n, cast(k, {}, aim) && !on(one) && (type === 'c' ? p.bf.length + q.bf.length === (cost || 7) : !on(two)), on(one) + ' ' + on(two));
    if (k === 'Fumarole') A(n + ' life', p.life === life - 3, p.life);
    if (type === 'c') return;
    reset();
    pay();
    const alone = put('Sol Ring', q);
    A(n + ' without an enchantment', !cast(k) && on(alone), on(alone));
  });
both('Plague Spores: not a black creature', n => {
  lands('Swamp', 5);
  lands('Mountain', 2);
  const t = put('Vampire Nighthawk', q);
  put('Forest', q);
  A(n, !cast('Plague Spores') && on(t) && q.bf.length === 2, on(t));
});
T('Boom: one land of yours and one of theirs (person)', () => {
  const n = 'Boom';
  lands('Mountain', 2);
  A(n + ' alone', !cast('Boom') && p.bf.length === 2, p.bf.length);
  reset();
  lands('Mountain', 3);
  lands('Island', 2, q);
  A(n, cast('Boom', {}, f => ({ tg: (f.a[5] === 'Y' ? p : q).bf[0].id })) && p.bf.length === 2 && q.bf.length === 1, p.bf.length + ' ' + q.bf.length);
}, true);
both('Rally the Monastery: up to two of your creatures, cheaper after another spell', n => {
  lands('Plains', 4);
  const mine = ['Grizzly Bears', 'Hill Giant', 'Craw Wurm'].map(k => put(k)), other = put('Hill Giant', q);
  const base = mine.map(E.pow);
  const c = cast('Rally the Monastery');
  if (!p.ai) E.apply({ ...E.card(c).fx.find(f => f.op === 'p'), tgs: [mine[0].id, mine[1].id] }, p, c, undefined, { id: c.id }); // the mode a person picks
  const up = mine.map((i, k) => E.pow(i) - base[k]);
  A(n, p.ai ? up.filter(Boolean).length <= 2 && E.pow(other) === 3 : up.join() === '2,2,0', up.join());
  for (const [spells, castable] of [[0, false], [1, true]]) {
    reset();
    lands('Plains', 2);
    p.sp = spells;
    A(n + ' after ' + spells, !!cast('Rally the Monastery') === castable, spells);
  }
});
T('Aquatic Ingress: two creatures get +1/+0 and can’t be blocked', () => {
  const c = put('Sea Hag', p, 'hand'), [a, b, d] = ['Grizzly Bears', 'Hill Giant', 'Craw Wurm'].map(k => put(k));
  const f = E.find('Sea Hag').back.fx.find(x => x.op === 'p');
  E.apply({ ...f, tgs: [a.id, b.id] }, p, c, undefined, { id: c.id });
  A('Aquatic Ingress', +f.a[5] === 2 && [a, b, d].map(i => E.pow(i) + (E.has(i, '0') ? 'u' : '')).join() === '3u,4u,6', [a, b, d].map(i => E.pow(i)).join());
}, true);
T('Exact target counts and unread amounts still ask', () => {
  const open = new Set(require('fs').readFileSync('cards.txt', 'utf8').split('\n').map(l => l.split('\t')).filter(f => f[9]).map(f => f[0]));
  for (const k of ['Candlekeep Inspiration', "Oko's Hospitality", 'Symbiosis', 'Hearts on Fire', 'Fight with Fire', 'Fiery Justice', 'Hide on the Ceiling', 'Temporal Tribulation']) A(k, open.has(k));
});
console.log(bad ? bad + ' failed' : 'all ok');
