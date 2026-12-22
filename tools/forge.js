// Translates Forge card scripts into the shorthand, strictly: every parameter of a script line must be understood,
// otherwise the line is refused with a reason. The text reader (src/learn.js) stays in charge; this only supplies the
// single effect, trigger, condition or static ability that the reader could not read.
//   node tools/forge.js FORGE_DIR            writes src/forge.json (needs src/cards.txt and src/ora.json from a build)
//   node tools/forge.js FORGE_DIR --check    compares the translation with what the reader understands on its own
//   node tools/forge.js FORGE_DIR --why [N]  the most common reasons for refusing a line
// FORGE_DIR is a clone of https://github.com/Card-Forge/forge (GPL-3.0).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = path.join(__dirname, '../src/');
const read = f => fs.readFileSync(SRC + f, 'utf8');

class Refuse extends Error {}
const no = why => {
  throw new Refuse(why);
};

// ---------- reading the scripts ----------
const params = s =>
  Object.fromEntries(
    s.split(/\s*\|\s*/).map(p => {
      const i = p.indexOf('$');
      return i < 0 ? [p.trim(), ''] : [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  );
// parameters that only concern the display, the AI or bookkeeping of Forge itself
const COSMETIC =
  /^(SpellDescription|TriggerDescription|StackDescription|Description|AILogic|AI[A-Z]\w*|TgtPrompt|\w*Prompt|\w*Desc|\w*Message|IsCurse|IsPresentDesc|Secondary|TriggerZones|NeedsToPlay\w*|References|Planeswalker|Ultimate|SubAbility|SP|AB|DB|Mode|Execute|ValidDescription|ShowCard|NoReveal|SorcerySpeed|Cost|LeaveBattlefield)$/;
// every parameter that is read is marked; done() refuses what nobody looked at
class Params {
  constructor(o, api) {
    this.o = o;
    this.api = api || o.SP || o.AB || o.DB || o.Mode || o.Event || '';
    this.seen = new Set();
  }
  get(k) {
    this.seen.add(k);
    return this.o[k];
  }
  has(k) {
    return k in this.o;
  }
  // the parameter must be missing or one of the given values
  only(k, ...vals) {
    const v = this.get(k);
    if (v != null && !vals.includes(v)) no(`${this.api}.${k}=${v}`);
    return v;
  }
  done() {
    for (const k in this.o) if (!this.seen.has(k) && !COSMETIC.test(k)) no(`${this.api}.${k}`);
  }
}
function parseScript(text) {
  const c = { K: [], A: [], T: [], S: [], R: [], V: {}, name: '' };
  for (const l of text.split('\n')) {
    let m;
    if ((m = l.match(/^SVar:([^:]+):(.*)$/))) c.V[m[1]] = m[2].trim();
    else if ((m = l.match(/^([ATSR]):(.*)$/))) c[m[1]].push(params(m[2]));
    else if ((m = l.match(/^K:(.*)$/))) c.K.push(m[1].trim());
    else if ((m = l.match(/^Name:(.*)$/))) c.name = m[1].trim();
  }
  return c;
}
function loadScripts(dir) {
  const out = new Map();
  const walk = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(d, e.name));
      else if (e.name.endsWith('.txt'))
        for (const part of fs.readFileSync(path.join(d, e.name), 'utf8').split(/^ALTERNATE\s*$/m)) {
          const c = parseScript(part.replace(/\r/g, ''));
          if (c.name && !out.has(c.name)) out.set(c.name, c);
        }
    }
  };
  walk(path.join(dir, 'forge-gui/res/cardsfolder'));
  return out;
}

// ---------- the engine and the text reader ----------
const ctx = vm.createContext({ console, performance });
vm.runInContext(
  read('engine.js').split('if(typeof module')[0] +
    read('learn.js') +
    ';globalThis.X={loadDB,learn,ltrig,lcl,lasl,lstat,lac,leff,LK,tokSpec,TOK};',
  ctx,
);
const X = ctx.X;
X.loadDB(read('raw.txt'));

// ---------- filters ----------
const LAND = /^(Plains|Island|Swamp|Mountain|Forest|Desert|Gate|Cave|Locus|Town|Lair|Sphere)$/;
const ARTI = /^(Equipment|Vehicle|Treasure|Food|Clue|Blood|Powerstone|Map|Gold|Contraption|Fortification|Junk)$/;
const ENCH = /^(Aura|Saga|Shrine|Curse|Room|Class|Case|Cartouche|Role|Background)$/;
const LETTER = { Creature: 'c', Artifact: 'a', Enchantment: 'e', Land: 'l', Planeswalker: 'p' };
const COLOR = /^(White|Blue|Black|Red|Green|Colorless)$/;
const NOTYPE = /^(Card|Permanent|Any|Player|Opponent|You|Spell|SpellAbility|Self|Other|Targeted|Triggered\w*|Remembered\w*|Chosen\w*|Named\w*|Is\w+|Effect|Emblem|Battle)$/;
const KWP = { Flying: 'F', Haste: 'H', Deathtouch: 'D', Lifelink: 'L', Trample: 'T', Menace: 'M', Defender: 'd', Vigilance: 'V', Reach: 'R', 'First Strike': '1', 'Double Strike': '2', Indestructible: 'I', Hexproof: 'X', Infect: 'n' };
// one property of a filter → { w: filter word } or { who } or { other }
function prop(p, E) {
  let m;
  const X1 = v => {
    if (/^\d+$/.test(v)) return +v;
    if (E && E.c.V[v] === 'Count$xPaid') return '#x';
    no('filter number ' + v);
  };
  const plus = v => (typeof v === 'number' ? v + 1 : v + '+1');
  if (/^(YouCtrl|YouOwn)$/.test(p)) return { who: 'Y' };
  if (/^(OppCtrl|YouDontCtrl|OppOwn)$/.test(p)) return { who: 'O' };
  if (/^(DefenderCtrl|ControlledBy TriggeredDefendingPlayer)$/.test(p)) return { who: 'O', def: 1 };
  if (/^(Other|StrictlyOther)$/.test(p)) return { other: 1 };
  if (p === 'inZoneBattlefield') return {};
  if (p === 'withFlying') return { w: 'fly' };
  if (p === 'withoutFlying') return { w: 'nofly' };
  if ((m = p.match(/^with(out)?(.+)$/)) && KWP[m[2]]) return { w: (m[1] ? 'nkw' : 'kw') + KWP[m[2]] };
  if ((m = p.match(/^power(LE|GE|LT|GT)(\w+)$/))) {
    const v = X1(m[2]);
    if (m[1] === 'LE') return { w: 'pl' + plus(v) };
    if (m[1] === 'GE') return { w: 'pw' + v };
    if (m[1] === 'LT') return { w: 'pl' + v };
    return { w: 'pw' + plus(v) };
  }
  if ((m = p.match(/^toughness(LE|GE)(\d+)$/))) return { w: m[1] === 'LE' ? 'tq' + (+m[2] + 1) : 'tg' + m[2] };
  if ((m = p.match(/^cmc(LE|GE|EQ|LT|GT)(\w+)$/))) {
    const v = X1(m[2]);
    return { w: { LE: 'lt' + plus(v), GE: 'mv' + v, EQ: 'eq' + v, LT: 'lt' + v, GT: 'mv' + plus(v) }[m[1]] };
  }
  if (p === 'tapped' || p === 'untapped') return { w: p };
  if (p === 'attacking') return { w: 'atkr' };
  if (p === 'blocking') return { w: 'blkr' };
  if (p === 'token') return { w: 'token' };
  if (p === '!token' || p === 'nonToken') return { w: 'nontoken' };
  if (p === 'counters_GE1_P1P1') return { w: 'p1c' };
  if (p === 'counters_GE1_M1M1') return { w: 'm1c' };
  if (p === 'HasCounters') return { w: 'ctr' };
  if (p === 'Historic') return { w: 'hist' };
  if (p === 'MultiColor') return { w: 'multi' };
  if (p === 'nonColorless') no('filter one or more colors'); // the engine's "non…" filters only know card types and colors
  if (p === 'MonoColor') return { w: 'mono' };
  if (p === 'modified') return { w: 'mod' };
  if (p === 'IsCommander') return { w: 'cmd' };
  if (p === 'wasDealtDamageThisTurn') return { w: 'dmgd' };
  if (p === 'attackedThisTurn') return { w: 'atkd' };
  if (p === 'nonLand' || p === 'nonCreature' || p === 'nonBasic' || p === 'nonLegendary') return { w: p };
  if ((m = p.match(/^non([A-Z][a-z]+)$/)) && !NOTYPE.test(m[1])) return { w: p };
  if (/^[A-Z][a-z'-]+$/.test(p) && !NOTYPE.test(p)) return { w: p };
  no('filter ' + p);
}
// "Creature.YouCtrl+Other,Artifact.YouCtrl" → { flt, ts, who, other }; the same shape the text reader's lnp gives
function filter(v, E, o = {}) {
  if (!v) no('filter missing');
  const alts = [];
  let who = null;
  let other = null;
  const ts = new Set();
  for (const alt of v.split(',')) {
    const i = alt.indexOf('.');
    const base = i < 0 ? alt : alt.slice(0, i);
    const words = [];
    let w = 'A';
    let ot = 0;
    let letters;
    for (const p of i < 0 ? [] : alt.slice(i + 1).split('+')) {
      const r = prop(p, E);
      if (r.who) w = r.who;
      if (r.other) ot = 1;
      if (r.def && !o.def) no('defending player’s permanents'); // the shorthand would mean all opponents
      if (r.w) words.push(r.w);
    }
    if (/^(Card|Permanent)$/.test(base)) {
      letters = 'caepl';
      if (base === 'Permanent' && o.cards) words.push('perm');
    } else if (/^(Any|Player|Opponent|You|Spell|SpellAbility|Self|Targeted|Triggered\w*|Remembered\w*)$/.test(base)) no('filter base ' + base);
    else {
      if (!/^[A-Z][A-Za-z'-]+$/.test(base)) no('filter base ' + base);
      letters = LETTER[base] || (COLOR.test(base) ? 'caepl' : LAND.test(base) ? 'l' : ARTI.test(base) ? 'a' : ENCH.test(base) ? 'e' : 'c');
      words.push(base);
    }
    for (const x of words) {
      if (x === 'nonLand') letters = letters.replace('l', '');
      if (x === 'nonCreature') letters = letters.replace('c', '');
      if (LETTER[x] && letters.length > 1) letters = LETTER[x];
    }
    for (const x of letters) ts.add(x);
    if (who != null && who !== w) no('filter mixed controllers');
    if (other != null && other !== ot) no('filter mixed other');
    who = w;
    other = ot;
    alts.push([...new Set(words)].sort((a, b) => !!LETTER[a] - !!LETTER[b]).join('.'));
  }
  return { flt: alts.includes('') ? '' : [...new Set(alts)].join('/'), ts: [...'caepl'].filter(x => ts.has(x)).join(''), who, other };
}
const PLAIN = /^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/;
const kFlt = q => (PLAIN.test(q.flt) ? '' : q.flt); // filter next to type letters
const cFlt = q => (q.flt === 'Creature' ? '' : q.flt); // filter of a command that only touches creatures
const isCr = q => q.ts === 'c';
// a filter for commands without a controller argument of their own
const sided = (q, creatureOnly) => {
  const s = q.who === 'O' ? 'opp' : q.who === 'Y' ? 'mine' : '';
  const f = creatureOnly ? cFlt(q) : q.flt;
  if (!s) return f;
  return f ? f.split('/').map(x => x + '.' + s).join('/') : creatureOnly ? s : 'perm.' + s;
};

// ---------- amounts ----------
function svar(E, k) {
  const v = E.c.V[k];
  if (v == null) no('amount ' + k);
  return v;
}
function countOf(s, E) {
  let m;
  let suffix = '';
  if ((m = s.match(/^(.*?)\/(Times|Plus|Twice|HalfDown|Negative|Minus|Thrice)\.?(\w*)$/))) {
    s = m[1];
    if (m[2] === 'Twice') suffix = '*2';
    else if (m[2] === 'Thrice') suffix = '*3';
    else if (m[2] === 'HalfDown') suffix = '*0.5';
    else if (/^\d+$/.test(m[3]) && m[2] === 'Times') suffix = '*' + m[3];
    else if (/^\d+$/.test(m[3]) && m[2] === 'Plus') suffix = '+' + m[3];
    else if (/^\d+$/.test(m[3]) && m[2] === 'Minus') suffix = '+-' + m[3];
    else no('amount /' + m[2]);
  }
  const base = countBase(s, E);
  if (suffix && /[*+]/.test(base)) no('amount nested');
  return base + suffix;
}
const safe = f => (/[!:;#,*+]/.test(f) ? no('amount filter ' + f) : f);
function countBase(s, E) {
  let m;
  const fix = {
    'Count$xPaid': E.x ? 'x' : null,
    'Count$CardsInYourHand': 'hn',
    'Count$ValidHand Card.YouOwn': 'hn',
    'Count$InYourHand': 'hn',
    'Count$LifeYouGainedThisTurn': 'lg',
    'Count$YouDrewThisTurn': 'dwn',
    'Count$PlayerCountOpponents': 'fo',
    'PlayerCountOpponents$Amount': 'fo',
    'Count$CardPower': 'op',
    'Count$CardCounters.P1P1': 'c1',
    'Count$Party': 'pty',
    'Count$TimesKicked': 'kk',
    'Sacrificed$CardPower': 'sp',
    'Sacrificed$CardToughness': 'st',
    'Sacrificed$CardManaCost': 'sm',
    'Count$ThisTurnEntered_Graveyard_from_Battlefield_Creature': 'dn',
    'Count$Valid Creature.YouCtrl$GreatestPower': 'gp',
  }[s];
  if (/^s[ptm]$/.test(fix || '') && E.sacSelf) no('its own power after the sacrifice');
  if (fix) return fix;
  if (/^Targeted\$Card(Power|Toughness|ManaCost)$/.test(s) && E.spell && E.tg) return { P: 'Tp', T: 'Tt', M: 'Tm' }[s[13]];
  if (/^Triggered\w*\$Card(Power|Toughness|ManaCost)(LKI)?$/.test(s) && E.subj) return { P: 'tp', T: 'tt', M: 'tm' }[s.match(/\$Card(.)/)[1]];
  if (/^TriggerCount\$(DamageAmount|LifeAmount)$/.test(s) && E.amt) return '@';
  if ((m = s.match(/^Count\$Devotion\.(White|Blue|Black|Red|Green)$/))) return 'v' + { White: 'W', Blue: 'U', Black: 'B', Red: 'R', Green: 'G' }[m[1]];
  if ((m = s.match(/^Count\$CardCounters\.(\w+)$/))) return /^(TIME|FADE|STUN|SHIELD|FINALITY)$/.test(m[1]) ? 'c:' + m[1].toLowerCase() : /^(M1M1|LOYALTY|ALL)$/.test(m[1]) ? no('amount ' + s) : 'qc';
  if ((m = s.match(/^Count\$Valid ([^$]+)$/))) {
    const q = filter(m[1], E);
    if (q.other) {
      if (q.who === 'Y' && !E.spell) return 'nx.' + safe(q.flt || 'Permanent');
      no('amount other');
    }
    if (q.who === 'O') return 'O.' + safe(q.flt || 'Permanent');
    return (q.who === 'Y' ? 'n' : 'a') + safe(q.flt || 'Permanent');
  }
  if ((m = s.match(/^Count\$ValidGraveyard ([^$]+)$/))) {
    const q = filter(m[1], E, { cards: 1 });
    if (q.who !== 'Y' || q.other) no('amount graveyard');
    return 'g' + safe(q.flt);
  }
  if ((m = s.match(/^Count\$Valid ([^$]+)\$SumPower$/))) {
    const q = filter(m[1], E);
    if (q.who !== 'Y' || q.other || !isCr(q)) no('amount sum');
    return 'P.' + safe(q.flt);
  }
  no('amount ' + s.replace(/ .*/, ' …'));
}
// a number, a variable or a direct count
function amount(v, E, def = '1') {
  if (v == null) return def;
  v = v.replace(/^\+/, '');
  if (/^\d+$/.test(v)) return v;
  if (v.includes('$')) return countOf(v, E);
  const s = svar(E, v);
  // Number$0 is Forge's placeholder for an amount that it fills in while the card resolves
  if (/^Number\$[1-9]\d*$/.test(s)) return s.slice(7);
  if (/^Number\$/.test(s)) no('amount remembered while resolving');
  return countOf(s, E);
}
const signed = (v, E) => {
  if (v == null) return '0';
  const neg = v[0] === '-';
  const n = amount(v.replace(/^[-+]/, ''), E);
  return neg && n !== '0' ? '-' + n : n;
};
const isNum = v => /^-?\d+$/.test(v);

// ---------- keywords ----------
function keywords(v) {
  let o = '';
  for (const k0 of v.split(' & ')) {
    const k = k0.trim();
    const c = {
      "HIDDEN CARDNAME can't block.": 'j',
      "CARDNAME can't block.": 'j',
      "HIDDEN CARDNAME attacks each combat if able.": 'A',
      'CARDNAME attacks each combat if able.': 'A',
    }[k] || X.LK[k.toLowerCase()];
    if (!c || /^(flash|shroud|ward|landwalk)$/i.test(k)) no('keyword ' + k.replace(/:.*/, ''));
    o += c;
  }
  return o;
}

// ---------- who ----------
// a player: Y you, O each opponent, A everyone, T chosen, X, F, Z …
function player(v, E) {
  if (v == null || v === 'You') return 'Y';
  if (/^(Opponent|Player\.Opponent|OpponentsOf You)$/.test(v)) return 'O';
  if (v === 'Player') return 'A';
  if (v === 'TriggeredDefendingPlayer' && /^(k|k=|bl)$/.test(E.kind)) return 'F';
  if (v === 'TriggeredTarget' && /^(h|H=|Hc=|xh)$/.test(E.kind)) return 'X';
  if (v === 'TriggeredCardController' && E.self) return 'Y';
  if (v === 'TriggeredCardController' && /^(dA=|dO=|nA=|m=)$/.test(E.kind)) return 'X';
  if (v === 'TargetedController' && E.spell && E.tg) return 'Z';
  if (v === 'TriggeredPlayer' && /^(uA|zA|uO|zO)$/.test(E.kind)) return 'P';
  no('player ' + v);
}
// the target or the affected players of a command that takes either
function playerOrTarget(P, E) {
  const t = P.get('ValidTgts');
  if (t == null) {
    const d = P.get('Defined');
    if (/^(Targeted|TargetedPlayer|ParentTarget)$/.test(d) && !E.tg) return !E.tp || E.act ? no('second effect on the chosen player') : 'U';
    if (d === 'ParentTarget') no('player ParentTarget');
    return player(d, E);
  }
  if (P.has('Defined')) no(P.api + '.Defined next to a target');
  if (!/^(Player|Opponent|Player\.Opponent)$/.test(t)) no('player target ' + t);
  one(P);
  E.tp = 1;
  return 'T';
}
// exactly one target; "up to one" is the same because a target may be left out
function one(P) {
  P.only('TargetMin', '0', '1');
  P.only('TargetMax', '1');
}
function targets(P, E) {
  const min = P.get('TargetMin');
  const max = P.get('TargetMax');
  if (max == null || max === '1') {
    if (min != null && !/^[01]$/.test(min)) no('TargetMin');
    return '1';
  }
  if (/^\d$/.test(max)) return max;
  if (E.c.V[max] === 'Count$xPaid' && E.x) return 'x';
  no('TargetMax ' + max);
}
// a permanent the command acts on without a target: S itself, J of the trigger, Z the earlier target, X the attached one
function subject(v, E) {
  if (v == null || v === 'Self') return 'S';
  if (/^(Enchanted|Equipped)$/.test(v)) return 'X';
  if (/^(Targeted|ParentTarget|ThisTargetedCard)$/.test(v) && E.tg) return E.act ? no('earlier target in an activated ability') : 'Z';
  if (/^Triggered(Card|Attacker|Blocker|Source|NewCard)(LKICopy|LKI)?$/.test(v)) {
    if (E.self) return 'S';
    if (E.subj) return 'J';
  }
  no('object ' + v);
}
const mark = (E, q) => {
  E.tg = q || null; // null: the target can be a player
};

// ---------- commands ----------
const COUNTER = { P1P1: 'p1', M1M1: 'm1', TIME: 'time', FADE: 'fade', STUN: 'stun', SHIELD: 'shield', FINALITY: 'finality', Flying: 'F', 'First Strike': '1', Lifelink: 'L', Deathtouch: 'D', Trample: 'T', Vigilance: 'V', Reach: 'R', Menace: 'M', Hexproof: 'X', Indestructible: 'I', Haste: 'H', 'Double Strike': '2' };
function lifeLike(op, key) {
  return (P, E) => {
    const w = playerOrTarget(P, E);
    const n = amount(P.get(key), E);
    return [`${op},${n},${w}`];
  };
}
function moveTarget(P, E, act, extra = '') {
  // K: destroy, exile, return to hand or library, damage
  const v = P.get('ValidTgts');
  const n = targets(P, E);
  if (/^(Any|Creature,Player|Player,Creature|Creature,Planeswalker,Player)$/.test(v)) {
    if (act[0] !== '#') no('any target');
    mark(E, null);
    return [`K,cpf,${act},${n},,`];
  }
  if (/^(Player,Planeswalker|Opponent,Planeswalker|Player\.Opponent,Planeswalker)$/.test(v)) {
    if (act[0] !== '#') no('player target');
    mark(E, null);
    return [`K,fp,${act},${n},,${/Opp/.test(v) ? ',O' : ''}`];
  }
  const q = filter(v, E);
  if (q.other && !(q.who === 'A' && E.spell)) no('another target');
  if (n === '1') mark(E, q);
  else E.tg = null;
  const who = q.who === 'A' ? '' : q.who;
  const tail = who || extra ? ',' + who + (extra ? ',' + extra : '') : '';
  return [`K,${q.ts},${act},${n},,${kFlt(q)}${tail}`];
}
const whoAll = q => (q.who === 'O' ? 'O' : q.who === 'Y' ? no('sweep of own permanents') : 'A');
const DEST = { Exile: 'x', Hand: 'h' };

const API = {
  Draw: lifeLike('D', 'NumCards'),
  Mill(P, E) {
    P.only('Destination', 'Graveyard');
    return lifeLike('I', 'NumCards')(P, E);
  },
  LoseLife: lifeLike('L', 'LifeAmount'),
  GainLife(P, E) {
    const n0 = P.get('LifeAmount');
    const w = playerOrTarget(P, E);
    const n = amount(n0, E);
    if (w === 'Y') return [`H,${n}`];
    if (w === 'Z') return [`H,${n},Z`];
    no('others gain life');
  },
  Scry(P, E) {
    P.only('Defined', 'You');
    return [`w,${amount(P.get('ScryNum'), E)}`];
  },
  Surveil(P, E) {
    P.only('Defined', 'You');
    return [`v,${amount(P.get('Amount'), E)}`];
  },
  Investigate(P, E) {
    P.only('Defined', 'You');
    return [`O,${amount(P.get('Num'), E)},${X.tokSpec('Clue')},Y`];
  },
  Proliferate(P, E) {
    const n = amount(P.get('Amount'), E);
    return [n === '1' ? 'pr' : 'pr,' + n];
  },
  Fog: () => ['V'],
  Discover: (P, E) => ['dc,' + amount(P.get('Num'), E)],
  Venture(P) {
    P.only('Defined', 'You');
    P.only('Dungeon');
    return ['vd'];
  },
  TakeInitiative(P) {
    P.only('Defined', 'You');
    return ['ini'];
  },
  BecomeMonarch(P) {
    P.only('Defined', 'You');
    return ['m'];
  },
  Discard(P, E) {
    const w = playerOrTarget(P, E);
    const mode = P.get('Mode');
    if (mode === 'Hand') return [`Q,9,${w}`];
    if (mode !== 'TgtChoose') no('Discard.Mode=' + mode);
    return [`Q,${amount(P.get('NumCards'), E)},${w}`];
  },
  DealDamage(P, E) {
    const n = amount(P.get('NumDmg'), E);
    P.only('DamageSource', 'Self');
    if (!P.has('ValidTgts')) {
      const d = P.get('Defined');
      if (/^(Targeted|ParentTarget)$/.test(d)) no('second damage to the target');
      if (/^Triggered(Card|Attacker|Blocker|Source)(LKICopy|LKI)?$/.test(d) && E.subj && !E.self) return ['sj,#' + n];
      return [`L,${n},${player(d, E)},d`];
    }
    const flag = P.only('ReplaceDyingDefined', 'ThisTargetedCard', 'Targeted') ? 'X' : '';
    if (P.has('DividedAsYouChoose')) no('divided damage');
    if (/^(Player|Opponent|Player\.Opponent)$/.test(P.o.ValidTgts)) return [`L,${n},${playerOrTarget(P, E)},d`];
    if (P.has('Defined')) no('damage to two things');
    return moveTarget(P, E, '#' + n, flag);
  },
  DamageAll(P, E) {
    const n = amount(P.get('NumDmg'), E);
    const out = [];
    const c = P.get('ValidCards');
    const p = P.get('ValidPlayers');
    if (c) {
      const q = filter(c, E);
      if (!isCr(q) && !/^(cp|pc|p)$/.test(q.ts)) no('damage to all non-creatures');
      if (q.other && E.spell) no('other');
      out.push(isCr(q) ? `W,c,#${n},${whoAll(q)},${cFlt(q)}${q.other ? ',o' : ''}` : `W,${q.ts},#${n},${whoAll(q)},${kFlt(q)}${q.other ? ',o' : ''}`);
    }
    if (p) out.push(`L,${n},${player(p, E)},d`);
    if (!out.length) no('damage to nothing');
    return out;
  },
  Destroy(P, E) {
    P.only('Sacrifice');
    P.only('NoRegen', 'True');
    if (P.has('ValidTgts')) return moveTarget(P, E, 'd');
    const s = subject(P.get('Defined'), E);
    if (s === 'X') return ['enx,d'];
    no('destroy ' + s);
  },
  DestroyAll(P, E) {
    P.only('NoRegen', 'True');
    const q = filter(P.get('ValidCards'), E);
    if (q.other && E.spell) no('other');
    return [`W,${q.ts},d,${whoAll(q)},${kFlt(q)}${q.other ? ',o' : ''}`];
  },
  ChangeZoneAll(P, E) {
    const from = P.get('Origin');
    const to = P.get('Destination');
    const v = P.get('ChangeType');
    if (from !== 'Battlefield' || !DEST[to]) no(`ChangeZoneAll ${from} ${to}`);
    const q = filter(v, E);
    if (q.other && E.spell) no('other');
    return [`W,${q.ts},${DEST[to]},${whoAll(q)},${kFlt(q)}${q.other ? ',o' : ''}`];
  },
  ChangeZone(P, E) {
    const from = P.get('Origin');
    const to = P.get('Destination');
    if (from === 'Library') return search(P, E, to);
    if (from === 'Battlefield') {
      if (!P.has('ValidTgts')) {
        const s = subject(P.get('Defined'), E);
        if (s === 'S') return [to === 'Hand' ? 'i' : to === 'Exile' ? 'xs' : no('self to ' + to)];
        if (s === 'X') return [to === 'Hand' ? 'enx,h' : to === 'Exile' ? 'enx,x' : no('host to ' + to)];
        no('move ' + s);
      }
      if (P.has('Defined')) no('ChangeZone.Defined');
      let act = DEST[to];
      let fl = '';
      if (to === 'Library') {
        const at = P.get('LibraryPosition');
        if (P.only('Shuffle', 'True') || at === '-1') act = 's';
        else if (at == null || at === '0') act = 't';
        else no('library position');
      }
      if (P.only('Duration', 'UntilHostLeavesPlay')) {
        if (to !== 'Exile') no('duration');
        fl = 'U';
      }
      if (!act) no('battlefield to ' + to);
      return moveTarget(P, E, act, fl);
    }
    if (from === 'Graveyard') {
      if (!P.has('ValidTgts')) no('graveyard without a target');
      const n = targets(P, E);
      const q = filter(P.get('ValidTgts'), E, { cards: 1 });
      if (q.other) no('other card');
      if (P.only('TargetsWithDefinedController', 'TriggeredCardController', 'You') && (E.self || P.o.TargetsWithDefinedController === 'You')) q.who = 'Y';
      if (to === 'Exile' && n === '1' && q.who === 'A' && !q.flt) return ['G,1'];
      if (to === 'Battlefield') {
        const fl = P.only('Tapped', 'True') ? ',t' : '';
        P.only('GainControl', 'You', 'True');
        if (q.who === 'O') no('opponents’ graveyard');
        if (q.who === 'A' && !P.o.GainControl) no('owner’s control');
        return [`J,${n},${q.who},${q.flt}${fl}`];
      }
      if (q.who !== 'Y') no('graveyard of others');
      if (to === 'Hand') return [`h,${n},${q.flt},h`];
      if (to === 'Library') {
        P.only('LibraryPosition', '0');
        return [`h,${n},${q.flt},t`];
      }
    }
    if (from === 'Hand' && to === 'Battlefield' && !P.has('ValidTgts')) {
      P.only('Defined', 'You');
      P.only('ChangeNum', '1');
      const q = filter(P.get('ChangeType'), E, { cards: 1 });
      if (q.who === 'O' || q.other || /[!:;,#]/.test(q.flt) || !q.flt) no('hand filter');
      E.may = 1;
      return [`pa,1,${q.flt},${P.only('Tapped', 'True') ? 't' : ''}`];
    }
    no(`ChangeZone ${from} ${to}`);
  },
  Pump(P, E) {
    const a = signed(P.get('NumAtt'), E);
    const b = signed(P.get('NumDef'), E);
    const kw = P.has('KW') ? keywords(P.get('KW')) : '';
    P.only('Duration');
    if (!P.has('NumAtt') && !P.has('NumDef') && !P.has('KW')) no('Pump without an effect');
    if (!P.has('ValidTgts')) {
      const s = subject(P.get('Defined'), E);
      return [`b,${a},${b},${kw}${s === 'S' ? '' : ',' + s}`];
    }
    if (P.has('Defined')) no('Pump.Defined');
    const n = targets(P, E);
    const q = filter(P.get('ValidTgts'), E);
    if (!isCr(q)) no('pump a non-creature');
    if (q.other && q.who !== 'Y' && !E.spell) no('another target');
    if (n !== '1') no('pump several targets');
    mark(E, q);
    if (kw === 'j' && a === '0' && b === '0') return q.who !== 'Y' && !cFlt(q) ? ['nbl,1'] : no('filtered can’t block');
    if (/j/.test(kw)) no('can’t block next to a bonus');
    if (b[0] === '-' && a === b && !kw) return [`K,c,${b},1,,${cFlt(q)}${q.who === 'A' ? '' : ',' + q.who}`];
    const f = sided(q, true);
    return [`p,${a},${b},${kw}${f ? ',,' + f : ''}`];
  },
  PumpAll(P, E) {
    const a = signed(P.get('NumAtt'), E);
    const b = signed(P.get('NumDef'), E);
    const kw = P.has('KW') ? keywords(P.get('KW')) : '';
    const q = filter(P.get('ValidCards'), E);
    if (!isCr(q)) no('PumpAll non-creatures');
    if (q.other && E.spell) no('other');
    if (b[0] === '-' && a === b && !kw && q.who !== 'Y') return [`W,c,${b},${whoAll(q)},${cFlt(q)}${q.other ? ',o' : ''}`];
    if (q.who !== 'Y') no('PumpAll for others');
    const f = cFlt(q);
    return [`B,${a},${b},${kw}${f || q.other ? ',' + f : ''}${q.other ? ',o' : ''}`];
  },
  PutCounter(P, E) {
    const t = P.get('CounterType');
    const n = amount(P.get('CounterNum'), E);
    if (t === 'ENERGY' || t === 'EXPERIENCE') {
      if (player(P.get('Defined'), E) !== 'Y') no('player counters');
      return [`spm,${t.toLowerCase()},${n},Y`];
    }
    if (t === 'POISON') return [`spm,poison,${n},${playerOrTarget(P, E)}`];
    const k = COUNTER[t];
    if (!k && !/^[A-Z]+$/.test(t || '')) no('counter ' + t);
    if (t === 'LOYALTY') no('loyalty counters');
    if (P.has('DividedAsYouChoose')) no('divided counters');
    let w;
    let f = '';
    let mx = '';
    if (P.has('ValidTgts')) {
      if (P.has('Defined')) no('PutCounter.Defined');
      const c = targets(P, E);
      const q = filter(P.get('ValidTgts'), E);
      if (!isCr(q)) no('counters on a non-creature target');
      if (q.other && !E.spell) no('another target');
      mark(E, q);
      w = 'T';
      f = cFlt(q);
      if (q.who === 'O') f = sided(q, true);
      if (c !== '1') {
        mx = c;
        E.tg = null; // later steps can only mean one earlier target
      }
    } else w = subject(P.get('Defined'), E);
    if (!k) return w === 'S' ? [`qc,${n}`] : no('counter ' + t);
    if (k === 'p1' || k === 'm1') {
      if (k === 'm1' && !/^(\d+|x)$/.test(n)) no('-1/-1 counters');
      return [`P,${k === 'm1' ? '-' : ''}${n},${w}${f || mx ? ',' + f : ''}${mx ? ',' + mx : ''}`];
    }
    if (mx) no('several targets');
    return [`ct,${k},${n},${w}${f ? ',' + f : ''}`];
  },
  PutCounterAll(P, E) {
    const k = COUNTER[P.get('CounterType')];
    const n = amount(P.get('CounterNum'), E);
    const q = filter(P.get('ValidCards'), E);
    if (!k || !isCr(q)) no('PutCounterAll');
    const w = q.who === 'Y' ? (q.other ? 'O' : 'A') : q.who === 'O' ? 'Q' : no('counters on everyone’s creatures');
    const f = cFlt(q);
    if (k === 'p1' || k === 'm1') {
      if (k === 'm1' && !/^(\d+|x)$/.test(n)) no('-1/-1 counters');
      return [`P,${k === 'm1' ? '-' : ''}${n},${w}${f ? ',' + f : ''}`];
    }
    return [`ct,${k},${n},${w}${f ? ',' + f : ''}`];
  },
  Token(P, E) {
    const n = amount(P.get('TokenAmount'), E);
    const w = playerOrTarget({ get: k => (k === 'ValidTgts' ? P.get(k) : k === 'Defined' ? P.get('TokenOwner') : P.get(k)), has: k => P.has(k === 'Defined' ? 'TokenOwner' : k), only: (...a) => P.only(...a), api: 'Token' }, E);
    const own = { Y: 'Y', T: 'T', A: 'A', Z: 'Z' }[w] || no('token for ' + w);
    let fl = '';
    if (P.only('TokenTapped', 'True')) fl += 't';
    if (P.only('TokenAttacking', 'True')) fl = 'a';
    const end = P.only('AtEOT', 'Sacrifice', 'Exile');
    if (end) fl += end === 'Sacrifice' ? 's' : 'x';
    const pw = P.get('TokenPower');
    const tf = P.get('TokenToughness');
    const extra = P.has('PumpKeywords') ? (P.only('PumpDuration'), keywords(P.get('PumpKeywords'))) : '';
    if (own === 'Z' && fl) no('token for Z');
    return (P.get('TokenScript') || '').split(',').map(t => `O,${n},${token(t, pw && amount(pw, E), tf && amount(tf, E), extra, E)},${own}${fl ? ',' + fl : ''}`);
  },
  Tap(P, E) {
    if (!P.has('ValidTgts')) {
      const s = subject(P.get('Defined'), E);
      return s === 'X' ? ['tpx'] : no('tap ' + s);
    }
    if (targets(P, E) !== '1') no('tap several');
    const q = filter(P.get('ValidTgts'), E);
    if (q.who === 'Y' || q.other) no('tap own');
    mark(E, q);
    const words = q.flt.split('/').length > 1 ? (PLAIN.test(q.flt) ? [] : no('tap filter')) : q.flt.split('.').filter(x => x && !LETTER[x]);
    if (q.who === 'O') words.push('opp');
    return [`t,${q.ts}${words.length ? ',' + words.join('.') : ''}`];
  },
  TapAll(P, E) {
    const q = filter(P.get('ValidCards'), E);
    if (q.who === 'Y' || (q.other && E.spell)) no('TapAll own');
    return [`tpo,${q.flt},${q.who === 'O' ? '' : 'A'},${q.other ? 'o' : ''}`];
  },
  Untap(P, E) {
    if (!P.has('ValidTgts')) {
      const s = subject(P.get('Defined'), E);
      return [s === 'S' ? 'us' : s === 'X' ? 'enx,u' : 'us,' + s];
    }
    if (targets(P, E) !== '1') no('untap several');
    const q = filter(P.get('ValidTgts'), E);
    if (q.who === 'O') no('untap theirs');
    mark(E, q);
    return [`ut,${q.flt}`];
  },
  UntapAll(P, E) {
    const q = filter(P.get('ValidCards'), E);
    if (q.who !== 'Y') no('UntapAll others');
    if (q.other) no('UntapAll other');
    return [`n,${q.flt}`];
  },
  TapOrUntap(P, E) {
    one(P);
    const q = filter(P.get('ValidTgts'), E);
    if (kFlt(q) || q.other || q.who !== 'A') no('TapOrUntap filter');
    mark(E, q);
    return [`tou,${q.ts}`];
  },
  Regenerate(P, E) {
    if (!P.has('ValidTgts')) {
      const s = subject(P.get('Defined'), E);
      return [s === 'S' ? 'rg' : 'rg,' + s];
    }
    one(P);
    const q = filter(P.get('ValidTgts'), E);
    if (!isCr(q) && q.flt !== 'Artifact') no('regenerate filter');
    mark(E, q);
    return [`rg,T,${cFlt(q)}${q.other ? ',o' : ''}`];
  },
  Sacrifice(P, E) {
    const v = P.get('SacValid');
    if (v == null || v === 'Self') {
      P.only('Defined', 'Self');
      if (P.has('ValidTgts')) no('sacrifice target');
      return ['ss'];
    }
    const w = playerOrTarget(P, E);
    const q = filter(v, E);
    if (q.other && w !== 'Y') no('sacrifice other');
    if (q.other) no('sacrifice another');
    const n = amount(P.get('Amount'), E);
    const f = kFlt(q);
    return [`E,${q.ts},${n},${w}${f ? ',' + f : w === 'Y' || w === 'T' || w === 'A' || w === 'O' || w === 'F' || w === 'X' ? ',' : no('sacrifice')}`];
  },
  SetState(P, E) {
    P.only('Mode', 'Transform');
    if (P.o.Mode !== 'Transform') no('SetState');
    if (subject(P.get('Defined'), E) !== 'S') no('transform another');
    return ['tf'];
  },
  Counter(P, E) {
    P.only('TargetType', 'Spell');
    P.only('Destination', 'Graveyard');
    const q = P.get('ValidTgts');
    const k = { Card: 'A', Creature: 'c', 'Card.nonCreature': 'n', 'Instant,Sorcery': 'i' }[q];
    let f = '';
    let kind = k;
    if (!k) {
      const m = (q || '').match(/^Card\.cmc(LE|GE|EQ)(\d+)$/) || no('counter ' + q);
      kind = 'A';
      f = { LE: 'lt' + (+m[2] + 1), GE: 'mv' + m[2], EQ: 'eq' + m[2] }[m[1]];
    }
    const u = P.get('UnlessCost');
    P.only('UnlessPayer', 'TargetedController');
    const c = u == null ? '' : /^\d+$/.test(u) ? u : E.c.V[u] === 'Count$xPaid' && E.x ? 'x' : no('unless ' + u);
    return [`C,${kind},${c}${f ? ',' + f : ''}`];
  },
  Explore(P, E) {
    if (subject(P.get('Defined'), E) !== 'S') no('explore another');
    P.only('Num', '1');
    return ['ep'];
  },
  Connive(P, E) {
    if (subject(P.get('Defined'), E) !== 'S') no('connive another');
    return [`cn,${amount(P.get('ConniveNum'), E)}`];
  },
  Fight(P, E) {
    one(P);
    if (subject(P.get('Defined'), E) !== 'S') no('another creature fights');
    const q = filter(P.get('ValidTgts'), E);
    if (!isCr(q) || cFlt(q) || q.who !== 'O') no('fight filter');
    mark(E, q);
    return ['F,S'];
  },
  Goad(P, E) {
    if (!P.has('ValidTgts')) {
      const s = subject(P.get('Defined'), E);
      return s === 'Z' ? ['gd,Z'] : no('goad ' + s);
    }
    one(P);
    const q = filter(P.get('ValidTgts'), E);
    if (!isCr(q) || q.who === 'Y' || q.other) no('goad filter');
    mark(E, q);
    return [`gd,T,${cFlt(q)}`];
  },
  Attach(P, E) {
    P.only('Object', 'Self');
    if (P.get('ValidTgts') !== 'Creature.YouCtrl') no('attach to another kind');
    one(P);
    return ['at'];
  },
  RearrangeTopOfLibrary(P, E) {
    P.only('Defined', 'You');
    P.only('MayShuffle');
    return [`w,${amount(P.get('NumCards'), E)},o`];
  },
  Mana(P, E) {
    const v = P.get('Produced');
    const n = amount(P.get('Amount'), E);
    if (v === 'Any') return [`M,WUBRG,${n}`];
    if (/^[WUBRGC]$/.test(v)) return [`M,${v},${n}`];
    if (/^([WUBRGC])( \1)+$/.test(v) && n === '1') return [`M,${v[0]},${v.split(' ').length}`];
    no('mana ' + v);
  },
  Dig(P, E) {
    P.only('Defined', 'You');
    const n = P.get('DigNum');
    const k0 = P.get('ChangeNum');
    const k = k0 == null ? '1' : k0 === 'All' ? '99' : /^\d+$/.test(k0) ? k0 : no('dig ' + k0);
    if (!/^\d+$/.test(n)) no('dig number');
    const to = P.get('DestinationZone') || 'Hand';
    const rest = P.get('DestinationZone2');
    const at = P.get('LibraryPosition2');
    if (P.has('LibraryPosition')) no('dig position');
    P.only('RestRandomOrder', 'True');
    P.only('ForceRevealToController', 'True');
    P.only('Optional', 'True');
    const reveal = P.only('Reveal', 'True');
    const v = P.get('ChangeValid');
    if (v && !P.o.Optional && k0 !== 'All' && !reveal) no('dig forced choice');
    const f = v ? filter(v, E, { cards: 1 }) : { flt: '' };
    if (f.who && f.who !== 'A') no('dig filter');
    if (/[!:;,]/.test(f.flt)) no('dig filter');
    const r = rest === 'Graveyard' ? 'gy' : rest == null || rest === 'Library' ? (at === '0' ? 'top' : 'bot') : no('dig rest ' + rest);
    if (to === 'Hand') return [`dg,${n},${k},hand,${r}${f.flt ? ',' + f.flt : ''}`];
    if (to === 'Battlefield' && f.flt) return [`dg,${n},${k},bf,${r},${f.flt}${P.only('Tapped', 'True') ? ',t' : ''}`];
    no('dig to ' + to);
  },
  PreventDamage(P, E) {
    const n = amount(P.get('Amount'), E);
    if (!P.has('ValidTgts')) {
      const d = P.get('Defined');
      return [`pvn,${d === 'You' ? 'Y' : d == null || d === 'Self' ? 'S' : no('prevent for ' + d)},${n}`];
    }
    one(P);
    const w = { Any: 'cpf', Creature: 'c' }[P.get('ValidTgts')] || no('prevent filter');
    return [`pvn,${w},${n}`];
  },
  Protection(P, E) {
    const g = P.get('Gains');
    const ch = P.get('Choices');
    const c = g === 'Choice' && ch === 'AnyColor' ? '*' : /^(white|blue|black|red|green)$/.test(g) ? g[0].toUpperCase() + g.slice(1) : no('protection ' + g);
    if (!P.has('ValidTgts')) return subject(P.get('Defined'), E) === 'S' ? [`pc,${c},S`] : no('protection for another');
    one(P);
    if (P.get('ValidTgts') !== 'Creature.YouCtrl') no('protection filter');
    mark(E, {});
    return [`pc,${c}`];
  },
  CopyPermanent(P, E) {
    if (!P.has('ValidTgts')) {
      const s = subject(P.get('Defined'), E);
      if (s !== 'S') no('copy ' + s);
      for (const k of ['NumCopies']) P.only(k, '1');
      return ['cp,S,,,,,'];
    }
    no('copy a target');
  },
  Amass(P, E) {
    P.get('Type');
    const n = amount(P.get('Num'), E);
    return [`O,1,${X.tokSpec('Army', n + '/' + n, 'B', '', 'Token Creature Army')},Y`];
  },
  GainControl(P, E) {
    one(P);
    const q = filter(P.get('ValidTgts'), E);
    if (q.other || q.who === 'Y') no('GainControl filter');
    const lose = P.get('LoseControl');
    const f = kFlt(q);
    mark(E, q);
    if (lose === 'EOT') {
      if (P.get('Untap') !== 'True' || P.get('AddKWs') !== 'Haste') no('GainControl until end of turn');
      return [`S,${q.ts},e${f ? ',' + f : ''}`];
    }
    P.only('Untap');
    P.only('AddKWs');
    if (lose == null) return [`S,${q.ts}${f ? ',,' + f : ''}`];
    if (lose === 'LeavesPlay,LoseControl') return [`S,${q.ts},c${f ? ',' + f : ''}`];
    if (lose === 'LeavesPlay') return [`S,${q.ts},b${f ? ',' + f : ''}`];
    no('LoseControl ' + lose);
  },
  RemoveCounter(P, E) {
    if (subject(P.get('Defined'), E) !== 'S') no('remove counters elsewhere');
    const t = P.get('CounterType');
    const n = amount(P.get('CounterNum'), E);
    if (!isNum(n)) no('remove counters');
    if (!t || !/^[A-Z0-9]+$/.test(t) || /^(LOYALTY|Any|All)$/i.test(t)) no('remove ' + t);
    return [`rmc,${COUNTER[t] || 'qc'},${n}`];
  },
  // the card itself becomes a creature, or a creature gets new base values, until end of turn
  Animate(P, E) {
    P.only('Duration');
    const p = P.get('Power');
    const q = P.get('Toughness');
    if (!/^\d+$/.test(p || '') || !/^\d+$/.test(q || '')) no('Animate size');
    if (P.has('ValidTgts')) {
      one(P);
      if (P.get('ValidTgts') !== 'Creature') no('Animate target');
      mark(E, {});
      return [`bpt,${p},${q},T`];
    }
    if (subject(P.get('Defined'), E) !== 'S') no('Animate another');
    const ty = P.get('Types');
    if (!ty) return [`bpt,${p},${q},S`];
    const gone = P.only('RemoveCreatureTypes', 'True');
    if (/Creature/.test(E.types || '') && !gone) no('Animate a creature');
    if (!/\bCreature\b/.test(ty)) no('Animate types');
    const kw = P.has('Keywords') ? keywords(P.get('Keywords')) : '';
    const C = { White: 'W', Blue: 'U', Black: 'B', Red: 'R', Green: 'G' };
    const col = P.has('Colors') ? P.get('Colors').split(',').map(x => C[x] || no('Animate colour')).join('') : '';
    if (col && P.get('OverwriteColors') !== 'True') no('Animate colour');
    const types = ty.split(',').filter(x => x !== 'Creature').join(' ');
    return [`an,${p}/${q},${kw},${types}${col ? ',' + col : ''}`];
  },
  RingTemptsYou(P) {
    P.only('Defined', 'You');
    return ['rng'];
  },
  WinsGame(P) {
    P.only('Defined', 'You');
    return ['wgm'];
  },
  Cleanup(P) {
    for (const k in P.o) P.get(k); // Forge's own bookkeeping
    return [];
  },
};
function search(P, E, to) {
  P.only('Defined', 'You');
  P.only('Reveal', 'True');
  P.only('Shuffle', 'True');
  P.only('Hidden', 'True');
  P.only('Mandatory');
  const v = P.get('ChangeType');
  const n0 = P.get('ChangeNum');
  const n = amount(n0, E);
  const q = filter(v, E, { cards: 1 });
  if (q.who !== 'A' && q.who !== 'Y') no('search filter');
  if (q.other || /[!:;]/.test(q.flt)) no('search filter');
  const land = q.ts === 'l';
  if (land && /^(Hand|Battlefield)$/.test(to)) {
    const tapped = P.only('Tapped', 'True');
    const f = q.flt === 'Basic.Land' ? '' : q.flt;
    if (to === 'Hand') return [`R,${n},h${f ? ',' + f : ''}`];
    return [`R,${n},b,${f || 'Basic'}${tapped ? '' : ',u'}`];
  }
  if (to === 'Library') {
    P.only('LibraryPosition', '0');
    return [`U,t,${n},${q.flt}`];
  }
  const d = { Hand: 'h', Battlefield: 'b', Graveyard: 'g', Exile: null }[to] || no('search to ' + to);
  if (P.has('Tapped')) no('search tapped');
  return [`U,${d},${n},${q.flt}`];
}

// ---------- tokens ----------
let TOKDIR = '';
const tokCache = new Map();
function token(name, pw, tf, extra, E) {
  if (!name || name.includes(',')) no('several token kinds');
  if (!tokCache.has(name)) {
    let t = null;
    try {
      t = fs.readFileSync(path.join(TOKDIR, name + '.txt'), 'utf8').replace(/\r/g, '');
    } catch {}
    tokCache.set(name, t);
  }
  const t = tokCache.get(name) || no('token script ' + name);
  const g = k => (t.match(new RegExp('^' + k + ':(.*)$', 'm')) || [])[1]?.trim();
  const nm = g('Name').replace(/ Token$/, '');
  if (name === 'c_a_lander_sac_search' && !pw && !extra) return X.tokSpec(nm);
  if (/^(Treasure|Food|Clue|Blood|Powerstone|Map|Gold|Junk)$/.test(nm) && !pw && !extra) {
    if (!/^c_a_/.test(name)) no('token ' + name);
    if (/^(Treasure|Food|Clue|Blood|Powerstone|Map)$/.test(nm)) return X.tokSpec(nm);
    no('token ' + nm);
  }
  // the engine gives tokens keywords, and a few names their own abilities (TFX in src/engine/cards.js); nothing else
  let own = '';
  if (nm === 'Eldrazi Spawn' || nm === 'Eldrazi Scion' || name === 'bg_1_1_pest_lifegain') {
    if ((t.match(/^[ATSR]:/gm) || []).length !== 1 || pw || extra) no('token with an ability');
  } else
    for (const m of t.matchAll(/^([ATSR]):(.*)$/gm)) {
      const d = params(m[2]);
      const only = Object.keys(d).every(k => /^(Mode|ValidCard|ValidAttacker|Description)$/.test(k)) && /^(Card|Creature)\.Self$/.test(d.ValidCard || d.ValidAttacker || '');
      own += (m[1] === 'S' && only && { CantBlock: 'j', CantBlockBy: '0' }[d.Mode]) || no('token with an ability');
    }
  const types = g('Types');
  if (!/Creature/.test(types)) no('token ' + nm);
  let kw = (extra || '') + own;
  for (const m of t.matchAll(/^K:(.*)$/gm)) {
    const c = X.LK[m[1].trim().toLowerCase()];
    if (!c) no('token keyword ' + m[1]);
    kw += c;
  }
  const C = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
  const col = (g('Colors') || '').split(',').filter(Boolean).map(x => C[x] || no('token colour')).join('');
  const pt = g('PT').split('/');
  // the engine has no computed token sizes: "x/x" or a count would enter as 1/1
  if (![pw || pt[0], tf || pt[1]].every(v => /^\d+$/.test(v))) no('token size');
  return X.tokSpec(nm, (pw || pt[0]) + '/' + (tf || pt[1]), col, kw, 'Token ' + types);
}

// ---------- conditions ----------
const CMP = /^(GE|LE|EQ|GT|LT|NE)(\d+)$/;
// a test "count compared with n" where at(n) is the code for "at least n"
function atLeast(cmp, at) {
  const m = (cmp || 'GE1').match(CMP) || no('compare ' + cmp);
  const n = +m[2];
  if (m[1] === 'GE') return n < 1 ? no('always true') : at(n);
  if (m[1] === 'GT') return at(n + 1);
  if (m[1] === 'LE') return '^' + at(n + 1);
  if (m[1] === 'LT') return '^' + at(n);
  if (m[1] === 'EQ' && n === 0) return '^' + at(1);
  no('compare ' + cmp);
}
function presence(v, cmp, zone, E) {
  let m;
  const self = v.match(/^(?:Card|Creature|Permanent|Artifact|Land|Enchantment)\.Self\+(.+)$/);
  if (self) {
    if (cmp && !/^(GE1|EQ1)$/.test(cmp)) no('self compare');
    const p = self[1];
    const one = { tapped: '^ut', untapped: 'ut', attacking: 'iatk', enchanted: 'ench', equipped: 'eqp', kicked: 'kik', IsMonstrous: 'mns' }[p];
    if (one) return one;
    if ((m = p.match(/^counters_GE(\d+)_(\w+)$/))) return m[2] === 'P1P1' ? 'c1!' + m[1] : /^(TIME|STUN|SHIELD|FINALITY)$/.test(m[2]) ? `cn!${m[2].toLowerCase()}!${m[1]}` : m[2] === 'M1M1' ? no('self -1/-1') : 'qc!' + m[1];
    no('self ' + p);
  }
  if (/DefenderCtrl/.test(v)) {
    if (zone) no('defending player’s cards');
    const d = filter(v, E, { def: 1 });
    return atLeast(cmp, n => `dfc!${d.flt || 'Permanent'}${n > 1 ? '!' + n : ''}`);
  }
  const q = filter(v, E, zone ? { cards: 1 } : {});
  if (/[!:;&#]/.test(q.flt)) no('condition filter');
  if (zone === 'Graveyard') {
    if (q.who !== 'Y' || q.other) no('graveyard condition');
    return atLeast(cmp, n => (q.flt ? `gyc!${q.flt}!${n}` : 'gyn!' + n));
  }
  if (zone === 'Hand') {
    if (q.who !== 'Y' || q.other || q.flt) no('hand condition');
    return atLeast(cmp, n => 'hmo!' + n);
  }
  if (zone) no('zone ' + zone);
  if (q.who === 'Y') return atLeast(cmp, n => `ctl!${q.flt || 'Permanent'}!${n}${q.other ? '!o' : ''}`);
  if (q.who === 'O' && !q.other) return atLeast(cmp, n => (n === 1 ? 'octl!' + (q.flt || 'Permanent') : no('opponents control several')));
  no('condition on everyone');
}
function counted(s, cmp, E) {
  let m;
  const at = {
    'Count$YourLifeTotal': n => 'lfe!' + n,
    'Count$LifeYouGainedThisTurn': n => 'gl!' + n,
    'Count$LifeOppsLostThisTurn': n => (n === 1 ? 'oll' : no('life lost')),
    'Count$YouDrewThisTurn': n => 'dw!' + n,
    'Count$CardsInYourHand': n => 'hmo!' + n,
    'Count$InYourHand': n => 'hmo!' + n,
    'Count$ThisTurnEntered_Graveyard_from_Battlefield_Creature': n => (n === 1 ? 'die' : no('deaths')),
    'Count$ThisTurnEntered_Graveyard_from_Battlefield_Creature.YouCtrl': n => (n === 1 ? 'dieY' : no('deaths')),
    'Count$Morbid.1.0': n => 'die',
    'Count$AttackersDeclared': n => (n === 1 ? 'rd' : no('attackers')),
    'Count$ThisTurnCast_Card.YouCtrl': n => 'spc!' + n,
  }[s];
  if (at) return atLeast(cmp, at);
  if ((m = s.match(/^Count\$Valid ([^$/]+)$/))) return presence(m[1], cmp, null, E);
  if ((m = s.match(/^Count\$ValidGraveyard ([^$/]+)$/))) return presence(m[1], cmp, 'Graveyard', E);
  if ((m = s.match(/^Count\$ValidHand ([^$/]+)$/))) return presence(m[1], cmp, 'Hand', E);
  no('condition ' + s.replace(/ .*/, ' …'));
}
const NAMED = { PlayerTurn: 'my', NotPlayerTurn: '^my', Threshold: 'gy7', Delirium: 'del', Metalcraft: 'ctl!Artifact!3', Hellbent: 'h0', Morbid: 'die', Blessing: 'cbl', Monarch: 'mon' };
// the conditions of a trigger, a static ability (pre '') or a single step (pre 'Condition') → list of codes
function conditions(P, E, pre = '') {
  const L = [];
  const K = pre ? { p: 'ConditionPresent', c: 'ConditionCompare', z: 'ConditionZone', d: 'ConditionDefined', s: 'ConditionCheckSVar', v: 'ConditionSVarCompare' } : { p: 'IsPresent', c: 'PresentCompare', z: 'PresentZone', d: 'PresentDefined', s: 'CheckSVar', v: 'SVarCompare' };
  if (P.has(K.d)) no(K.d);
  if (P.has(K.p)) L.push(presence(P.get(K.p), P.get(K.c), P.get(K.z), E));
  if (P.has(K.s)) {
    const k = P.get(K.s);
    L.push(counted(k.includes('$') ? k : svar(E, k), P.get(K.v), E));
  }
  if (P.has('Condition')) L.push(NAMED[P.get('Condition')] || no('Condition ' + P.o.Condition));
  if (!pre) for (const k of Object.keys(NAMED)) if (P.o[k] === 'True') (P.get(k), L.push(NAMED[k]));
  return L;
}

// ---------- triggers ----------
// → { codes, kind, subj, self, amt }: the codes without conditions, and what the effect may refer to
function trigger(P, E) {
  const v = P.get('ValidCard');
  const F = (x, o) => {
    const q = filter(x, E, o);
    if (/[!:;,#]/.test(q.flt)) no('trigger filter');
    return q;
  };
  const by = (x, me, opp, all) => {
    const q = F(x);
    const k = q.who === 'Y' ? me : q.who === 'O' ? opp : all;
    if (!k) no('trigger side');
    if (!q.other && q.who !== 'O' && selfMatch(q, E)) no('trigger counts the card itself');
    return { codes: [k + '=' + (q.flt || 'Permanent')], kind: k + '=', subj: 1 };
  };
  const SELF = /^(Card|Creature|Permanent|Artifact|Land|Enchantment)\.Self$/;
  const HOST = /^(Card|Creature)\.(AttachedBy|EnchantedBy|EquippedBy)$/;
  const me = c => ({ codes: [c], kind: c, self: 1 });
  // "Whenever ~ or another X …": two codes; the effect must not refer to the card of the event
  const pair = v && v.match(/^(?:Card|Creature|Permanent|Artifact|Land|Enchantment)\.Self,(.+)$/);
  if (pair && !P.pair) {
    const one = x => Object.assign(new Params({ ...P.o, ValidCard: x }), { pair: 1 });
    const a = one('Card.Self');
    const b = one(pair[1]);
    const A = trigger(a, E);
    const B = trigger(b, E);
    for (const k of a.seen) P.get(k);
    for (const k of b.seen) P.get(k);
    if (!filter(pair[1], E).other) no('trigger pair without “another”');
    return { codes: [...A.codes, ...B.codes], kind: 'two' };
  }
  switch (P.api) {
    case 'ChangesZone': {
      const from = P.get('Origin') || 'Any';
      const to = P.get('Destination') || 'Any';
      if (to === 'Battlefield' && from === 'Any') return SELF.test(v) ? me('e') : by(v, 'n', 'm', 'nA');
      if (from === 'Battlefield' && to === 'Graveyard') return SELF.test(v) ? me('dS') : HOST.test(v) ? { codes: ['xd'], kind: 'xd' } : isCr(F(v)) ? by(v, 'dY', 'dO', 'dA') : no('non-creature to the graveyard');
      if (from === 'Battlefield' && to === 'Any' && SELF.test(v)) return me('lv');
      no(`trigger ${from} ${to}`);
    }
    case 'Attacks': {
      const al = P.only('Alone', 'True');
      if (SELF.test(v)) return al ? no('attacks alone') : me('k');
      if (HOST.test(v) && !al) return { codes: ['xk'], kind: 'xk' };
      const q = F(v);
      if (q.who !== 'Y') no('others attack');
      return { codes: ['k=' + q.flt + (al ? '?al' : '')], kind: 'k=', subj: 1 };
    }
    case 'AttackersDeclared': {
      P.only('AttackingPlayer', 'You');
      const n = P.get('ValidAttackersAmount');
      const a = P.get('ValidAttackers');
      if (!P.o.AttackingPlayer && !(a && a.split(',').every(x => /[.+]YouCtrl\b/.test(x)))) no('others attack');
      if (n) return /^(Creature|Creature\.YouCtrl)$/.test(a || 'Creature') && /^GE\d+$/.test(n) ? { codes: ['k2?na!' + n.slice(2)], kind: 'k2' } : no('attackers');
      if (!a || a === 'Creature') return { codes: ['k2'], kind: 'k2' };
      const q = F(a);
      return { codes: ['k2=' + q.flt], kind: 'k2' };
    }
    case 'Phase': {
      const ph = P.get('Phase');
      const w = P.get('ValidPlayer');
      const s = w === 'You' ? 0 : w == null || w === 'Player' ? 1 : /^(Opponent|Player\.Opponent)$/.test(w) ? 2 : w === 'Player.EnchantedController' && ph === 'Upkeep' ? 3 : no('phase of ' + w);
      if (s === 3) return { codes: ['xu'], kind: 'xu' };
      const c = { Upkeep: ['u', 'uA', 'uO'], 'End of Turn': ['z', 'zA', 'zO'], BeginCombat: ['bc'], Main2: ['M'], Main1: ['f1'], Draw: ['u'] }[ph]?.[s] || no(`phase ${ph} ${w || ''}`);
      return { codes: [c], kind: c };
    }
    case 'SpellCast': {
      const a = P.get('ValidActivatingPlayer');
      if (SELF.test(v || '')) return me('cs');
      const k = a === 'You' ? 'c' : /^(Opponent|Player\.Opponent)$/.test(a || '') ? 'C' : a == null || a === 'Player' ? 'cA' : no('caster ' + a);
      const nth = P.get('ActivatorThisTurnCast');
      const q = v ? F(v) : { flt: '', who: 'A' };
      if (q.other || (q.who === 'O' && k !== 'C')) no('cast filter');
      if (nth === 'EQ2' && !q.flt && k !== 'C') return { codes: [k + '2='], kind: k + '=' };
      if (nth) no('nth spell');
      return { codes: [k + '=' + q.flt], kind: k + '=', subj: 1, spellSubj: 1 };
    }
    case 'DamageDone': {
      const s = P.get('ValidSource') || '';
      const t = P.get('ValidTarget');
      const cd = P.only('CombatDamage', 'True');
      if (!cd) no('non-combat damage');
      if (!/^(Player|Opponent|Player\.Opponent|Player,Planeswalker)$/.test(t)) {
        if (SELF.test(s) && t === 'Creature') return { codes: ['hcr'], kind: 'hcr' };
        no('damage to ' + t);
      }
      if (SELF.test(s)) return { codes: ['h'], kind: 'h', self: 1, amt: 1 };
      if (HOST.test(s)) return { codes: ['xh'], kind: 'xh', amt: 1 };
      const q = F(s);
      if (q.who !== 'Y' || q.other) no('damage source');
      return { codes: ['Hc=' + q.flt], kind: 'Hc=', subj: 1, amt: 1 };
    }
    case 'DamageDoneOnce': {
      const cd = P.only('CombatDamage', 'True');
      if (P.has('ValidTarget') && /^(Player|Opponent)$/.test(P.get('ValidTarget')) && cd) {
        const q = F(P.get('ValidSource'));
        if (q.who === 'Y' && !q.other) return { codes: ['H=' + q.flt], kind: 'H=' };
      }
      no('trigger DamageDoneOnce');
    }
    case 'ChangesZoneAll': {
      const from = P.get('Origin') || 'Any';
      const to = P.get('Destination') || 'Any';
      const q = F(P.get('ValidCards') || 'Card', { cards: from === 'Graveyard' });
      if (from === 'Graveyard' && to === 'Any' && q.who === 'Y' && !q.other) return { codes: ['gl' + (q.flt ? '=' + q.flt : '')], kind: 'gl' };
      if (selfMatch(q, E) && !q.other) no('trigger counts the card itself');
      if (from === 'Battlefield' && to === 'Graveyard' && isCr(q)) return { codes: [{ Y: 'dY', O: 'dO', A: 'dA' }[q.who] + '=' + q.flt + '?ob'], kind: 'dZ' };
      if (from === 'Any' && to === 'Battlefield' && q.who === 'Y') return { codes: ['n=' + (q.flt || 'Permanent') + '?ob'], kind: 'nZ' };
      no(`trigger ChangesZoneAll ${from} ${to}`);
    }
    case 'Discarded':
      if (/^Card\.(YouCtrl|YouOwn)$/.test(v)) return { codes: ['wx'], kind: 'wx' };
      if (v === 'Card.OppOwn') return { codes: ['wxO'], kind: 'wxO' };
      no('discarded ' + v);
    case 'LifeGained':
      if (P.get('ValidPlayer') !== 'You') no('others gain life');
      return { codes: ['lg'], kind: 'lg', amt: 1 };
    case 'LifeLost':
      if (P.get('ValidPlayer') !== 'You') no('others lose life');
      return { codes: ['ll'], kind: 'll', amt: 1 };
    case 'Drawn': {
      const n = P.only('Number', '2');
      if (/^Card\.(YouCtrl|YouOwn)$/.test(v)) return { codes: [n ? 'w2' : 'wd'], kind: 'wd' };
      if (v === 'Card.OppOwn' && !n) return { codes: ['wO'], kind: 'wO' };
      no('drawn ' + v);
    }
    case 'Taps':
      return SELF.test(v) ? me('bt') : HOST.test(v) ? { codes: ['xbt'], kind: 'xbt' } : no('taps ' + v);
    case 'AttackerBlocked':
      return SELF.test(v) && !P.has('ValidBlocker') ? me('bl') : no('blocked ' + v);
    case 'Blocks':
      return SELF.test(v) ? me('bk') : no('blocks ' + v);
    case 'TurnFaceUp':
      return SELF.test(v) ? me('tu') : no('turned up ' + v);
    case 'BecomeMonstrous':
      return SELF.test(v) ? me('mo') : no('monstrous ' + v);
    case 'Cycled':
      return SELF.test(v) ? me('y') : no('cycled ' + v);
    case 'Scry':
    case 'Surveil':
      if (P.get('ValidPlayer') !== 'You') no('others scry');
      return { codes: [P.api === 'Scry' ? 'scr' : 'svl'], kind: 'scr' };
    case 'Sacrificed': {
      const w = P.get('ValidPlayer');
      const q = F(v);
      if (w !== 'You' && q.who !== 'Y') no('others sacrifice');
      return { codes: ['X=' + q.flt], kind: 'X=' };
    }
  }
  no('trigger ' + P.api);
}
// would the trigger also count the card it is on? The engine never does for creatures that enter or die.
function selfMatch(q, E) {
  const t = E.types || '';
  return q.flt.split('/').some(a => a.split('.').every(w => (/^(nontoken|Permanent|perm)$/.test(w) || !w ? true : /^non/.test(w) ? !t.includes(w.slice(3)) : /^[A-Z]/.test(w) && !COLOR.test(w) ? t.split(' ').includes(w) : COLOR.test(w) ? true : false)));
}
// conditions and limits of the whole trigger
function triggerExtras(P, E) {
  const L = conditions(P, E);
  if (P.has('ActivationLimit')) L.push(P.get('ActivationLimit') === '1' ? 'o1' : no('ActivationLimit'));
  const during = P.o.Mode !== 'Phase' && P.get('Phase');
  if (during && (during !== 'Main1,Main2' || P.o.PlayerTurn !== 'True')) no('during ' + during);
  if (P.only('PlayerTurn', 'True')) L.push(during ? 'mp' : 'my');
  if (P.only('OpponentTurn', 'True')) L.push('^my');
  if (new Set(L).size !== L.length) return [...new Set(L)];
  return L;
}

// ---------- static abilities ----------
function statics(S, E) {
  const P = new Params(S);
  const v = P.get('ValidCard');
  if (P.has('Cost') || P.has('Color') || P.has('Relative')) no('static cost');
  const cd = conditions(P, E);
  const N = 'N' + (cd.length ? '?' + cd.join('&') : '') + ':';
  let out;
  if (P.api === 'Continuous') {
    let who = P.get('AffectedDefined');
    const aff = P.get('Affected');
    P.only('AffectedZone', 'Battlefield');
    if (!who && /^(Card|Creature)\.Self$/.test(aff)) who = 'Self';
    if (!who && /^(Card|Creature)\.(EnchantedBy|EquippedBy|AttachedBy)$/.test(aff)) who = 'Enchanted';
    else if (who && aff && !/^(Creature|Card)$/.test(aff)) no('static host filter');
    const a = signed(P.get('AddPower'), E);
    const b = signed(P.get('AddToughness'), E);
    const kw = P.has('AddKeyword') ? keywords(P.get('AddKeyword')) : '';
    // "its power and toughness are each equal to …"
    if (P.only('CharacteristicDefining', 'True')) {
      const x = P.get('SetPower');
      if (!x || x !== P.get('SetToughness') || E.pt !== '*/*' || cd.length) no('own size');
      const n = amount(x, E);
      if (/^(\d+|x)$|[@+]/.test(n)) no('own size');
      P.done();
      return ['N:p,' + n];
    }
    if (!P.has('AddPower') && !P.has('AddToughness') && !P.has('AddKeyword')) no('static without a bonus');
    if (/[@tsTS]/.test((a + b).replace(/^-/, '')[0]) && !isNum(a)) no('static amount');
    if (who === 'Self') out = [`B,${a},${b},${kw}`];
    else if (/^(Enchanted|Equipped)$/.test(who || '')) out = [`A,${a},${b},${kw},`];
    else if (who) no('static ' + who);
    else {
      const q = filter(aff, E);
      if (/[!:;#]/.test(q.flt)) no('static filter');
      if (!isCr(q)) no('static for non-creatures');
      if (q.who === 'O' && q.other) no('static filter');
      out = [`N,${cFlt(q)},${a},${b},${kw},${q.other ? 'o' : ''}${q.who === 'Y' ? '' : ',' + q.who}`];
    }
  } else if (/^(CantAttack|CantBlock|CantAttack,CantBlock)$/.test(P.api)) {
    const at = /Attack/.test(P.api);
    const bk = /Block/.test(P.api);
    if (/^Card\.Self$/.test(v)) out = [`B,0,0,${at ? '7' : ''}${bk ? 'j' : ''}`];
    else if (/^(Creature|Card)\.(EnchantedBy|EquippedBy|AttachedBy)$/.test(v)) out = [`A,0,0,,${at ? 'a' : ''}${bk ? 'b' : ''}`];
    else no('can’t attack ' + v);
  } else if (P.api === 'ReduceCost' || P.api === 'RaiseCost') {
    P.only('Type', 'Spell');
    if (P.o.Type !== 'Spell') no('cost of abilities');
    const w = P.get('Activator');
    const n = amount(P.get('Amount'), E);
    const zone = P.only('EffectZone', 'All');
    if (v === 'Card.Self') {
      if (!zone || P.api !== 'ReduceCost') no('own cost');
      if (/^x|^@/.test(n)) no('own cost');
      out = [`r,${n}`];
    } else {
      if (zone || !isNum(n)) no('cost change');
      const q = v ? filter(v, E) : { flt: '', who: 'A' };
      if (q.who !== 'A' || q.other) no('cost filter');
      const s = w === 'You' ? 'Y' : /^(Opponent|Player\.Opponent)$/.test(w || '') ? 'O' : w == null || w === 'Player' ? 'A' : no('cost for ' + w);
      out = [`c,${q.flt},${P.api === 'ReduceCost' ? '-' : ''}${n},${s}`];
    }
  } else if (P.api === 'CantBlockBy') {
    const a = P.get('ValidAttacker');
    if (!/^(Creature|Card)\.Self$/.test(a)) no('evasion for ' + a);
    const b = P.get('ValidBlocker');
    if (b == null) out = ['B,0,0,0'];
    else {
      const q = filter(b, E);
      if (q.who !== 'A' || q.other || !isCr(q)) no('blocker filter');
      if (cd.length) no('conditional evasion');
      out = [`ub,${q.flt}`];
    }
  } else no('static ' + P.api);
  P.done();
  // one sentence can stand for several script lines, of which only the first has the description
  for (let k = E.c.S.indexOf(S) + 1; E.c.S[k] && !E.c.S[k].Description; k++) {
    const Q = new Params(E.c.S[k]);
    if (conditions(Q, E).join() !== cd.join() || P.api !== 'Continuous' || out.length !== 1) no('static with a second line');
    const who = Q.get('ValidCard') || Q.get('ValidCreature') || Q.get('ValidAttacker');
    const host = /^(Creature|Card)\.(EnchantedBy|EquippedBy|AttachedBy)$/.test(who || '');
    const f = out[0].split(',');
    if (!(f[0] === 'A' && host) && !(f[0] === 'B' && /^(Card|Creature)\.Self$/.test(who || ''))) no('static with a second line');
    const add = { MustAttack: 'A', CantBlock: 'j', CantAttack: '7', 'CantAttack,CantBlock': '7j', CantBlockBy: '0' }[Q.api] || no('static with a second line');
    Q.done();
    if (host && /[7j]/.test(add)) f[4] = (f[4] || '') + { 7: 'a', j: 'b', '7j': 'ab' }[add];
    else f[3] = (f[3] || '') + add;
    out = [f.join(',')];
  }
  // the same sentence on another static or replacement line: that line does something this one doesn't
  if ([...E.c.S, ...(E.c.R || [])].some(q => q !== S && q.Description && q.Description === S.Description)) no('static says more');
  const t = (S.Description || '').toLowerCase();
  const all = out.join(' ');
  if (/can't be countered|as though|\bspells you control\b/.test(t)) no('static says more');
  if (/"|\b(loses?|instead|isn't|assigns?|chosen|lure|base power|otherwise|only once)\b|\bprotection\b/.test(t)) no('static says more');
  if ((t.match(/less to cast|more to cast|\bgets?\b/g) || []).length > 1) no('static says more');
  if (/attacks? each/.test(t) && !/A(,|$)/.test(all)) no('static says more');
  if (/can't (attack|block)/.test(t) && !/^(CantAttack|CantBlock)/.test(P.api) && !/[7j]|,(a|b|ab)$/.test(all)) no('static says more');
  if (/can't be blocked/.test(t) && P.api !== 'CantBlockBy' && !/,[^,]*[A-Za-z]?0[^,]*,?$/.test(all)) no('static says more');
  if (/can block (an additional|any|only)/.test(t)) no('static says more');
  return out.map(x => N + x);
}

// ---------- a whole effect ----------
function chainOf(c, p) {
  const L = [];
  while (p && L.length < 9) {
    L.push(p);
    p = p.SubAbility ? params(c.V[p.SubAbility] || no('SVar ' + p.SubAbility)) : null;
  }
  return L;
}
// drop: parameters whose sentence stays in the card text and is read there.
// A step with a condition of its own gets it in front, as [[condition]]command (see src/forge-hook.js).
function effect(chain, E, drop = []) {
  const out = [];
  const bad = [];
  chain.forEach((p, i) => {
    try {
      const P = new Params(p);
      for (const k of drop) P.get(k);
      const f = API[P.api] || no('command ' + P.api);
      if (P.has('UnlessCost') && P.api !== 'Counter') no('UnlessCost');
      if (P.has('Optional') && P.api !== 'Dig') no('optional step');
      let cnd = [];
      if (P.api !== 'Cleanup' && Object.keys(p).some(k => /^Condition/.test(k) && !drop.includes(k))) {
        cnd = conditions(P, E, 'Condition');
        if (E.act && cnd.some(x => /^\^?(kik)$/.test(x))) no('kicked ability');
      }
      const r = f(P, E);
      P.done();
      out.push(...r.map(x => (cnd.length ? `[[${cnd.join('&')}]]${x}` : x)));
      if (cnd.length) (E.steps ??= []).push(...cnd);
    } catch (e) {
      if (!(e instanceof Refuse)) throw e;
      bad.push(e.message);
    }
  });
  if (bad.length) no([...new Set(bad)].join(' + '));
  if (out.some(x => /(^|,)\?/.test(x.replace(/^\[\[.*?\]\]/, '')))) no('open amount');
  if (!out.length) no('no effect');
  return { fx: out };
}

module.exports = { X, ctx, Refuse, Params, params, loadScripts, effect, chainOf, trigger, triggerExtras, statics, conditions, no, setTokens: d => (TOKDIR = path.join(d, 'forge-gui/res/tokenscripts')), read, SRC };
if (require.main === module) require('./forge-run.js');
