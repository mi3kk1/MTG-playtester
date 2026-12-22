// Command line of tools/forge.js: finds the Forge line for every sentence the text reader cannot read.
const fs = require('fs');
const T = require('./forge.js');
const { X, Refuse, Params, params, effect, chainOf, trigger, triggerExtras, statics, conditions, no } = T;
const { install, key } = require('../src/forge-hook.js');

const [dir, mode = '', arg] = process.argv.slice(2);
if (!dir) {
  console.error('usage: node tools/forge.js FORGE_DIR [--check | --why N | --card NAME]');
  process.exit(1);
}
T.setTokens(dir);
const scripts = T.loadScripts(dir);
const hook = install(T.ctx);
const ORA = JSON.parse(T.read('ora.json'));
const RULES = require('../src/rules.js');
const cards = T.read('cards.txt').split('\n===\n')[0].split('\n').map(l => l.split('\t'));

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Forge's description and the reader's line in the same form
function plain(s, name) {
  name = name.replace(/^A-/, '');
  s = (s || '').replace(/\\n/g, ' ').split('A-' + name).join('~').split(name).join('~');
  if (name.includes(',') && name.split(',')[0].length > 3) s = s.replace(new RegExp('\\b' + esc(name.split(',')[0]) + '\\b', 'g'), '~');
  return s
    .replace(/CARDNAME|NICKNAME/g, '~')
    .replace(/\([^)]*\)/g, '')
    .replace(/[’]/g, "'")
    .replace(/−/g, '-')
    .replace(/\bthis (creature|artifact|enchantment|land|spell|card|permanent|equipment|aura|vehicle|token|planeswalker|saga)\b/gi, '~')
    .replace(/\s*(Activate (?:this ability )?only [^.]*\.|This ability triggers only once each turn\.|Do this only once each turn\.)/gi, '')
    .replace(/^(?:[A-Z][\w',!’ -]{2,40}) — (?=When|At the|Whenever|\{|Sacrifice|Discard|~|Creatures|Each|As long|If )/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
// consecutive steps with a description of their own; steps without one belong to the step before
function segments(chain) {
  const G = [];
  for (const p of chain) {
    // steps before the first description belong to it
    if (!G.length || (p.SpellDescription && G.at(-1).some(q => q.SpellDescription))) G.push([p]);
    else G.at(-1).push(p);
  }
  return G;
}
function unitsOf(c, name) {
  const U = [];
  const add = (kind, chain, o = {}) => {
    const G = segments(chain);
    for (let a = 0; a < G.length; a++)
      for (let b = a; b < G.length; b++) {
        const says = g => plain(g.find(p => p.SpellDescription)?.SpellDescription, name);
        const d = G.slice(a, b + 1).map(says).reduce((x, y) => (x.includes(y) ? x : x + ' ' + y), '').trim();
        // a later step whose sentence is already part of this description belongs to it as well
        if (d && !G.slice(b + 1).some(g => says(g) && d.includes(says(g)))) U.push({ kind, d, chain: G.slice(a, b + 1).flat(), first: a === 0, ...o });
      }
  };
  const chain = p => {
    try {
      return chainOf(c, p);
    } catch {
      return null;
    }
  };
  for (const a of c.A) {
    const L = chain(a);
    if (L) add(a.SP ? 'S' : 'A', L);
  }
  for (const t of c.T) {
    const L = c.V[t.Execute] && chain(params(c.V[t.Execute]));
    if (!L || !t.TriggerDescription) continue;
    const d = plain(t.TriggerDescription, name);
    const twin = U.find(u => u.kind === 'T' && u.d === d);
    if (twin) twin.twins.push({ T: t });
    else U.push({ kind: 'T', d, chain: L, T: t, twins: [], first: true });
  }
  for (const s of c.S) if (s.Description) U.push({ kind: 'N', d: plain(s.Description, name), S: s });
  const spell = c.A.some(a => a.SP);
  // modes, chapters and the like; a step in the middle of another effect is no effect of its own
  const inner = new Set([...c.A, ...Object.values(c.V).map(v => params(v))].map(p => p.SubAbility).filter(Boolean));
  for (const [name, v] of Object.entries(c.V)) {
    if (inner.has(name) || !/^(DB|AB)\$/.test(v) || !/SpellDescription\$/.test(v)) continue;
    const L = chain(params(v));
    if (L) add(spell ? 'S' : 'V', L);
  }
  return U;
}

const COND = /^(IsPresent|PresentCompare|PresentZone|PresentDefined|CheckSVar|SVarCompare|Condition|ConditionPresent|ConditionCompare|ConditionZone|ConditionDefined|ConditionCheckSVar|ConditionSVarCompare|PlayerTurn|Threshold|Delirium|Metalcraft|Hellbent|Morbid|Monarch|Blessing)$/;
const HARM = /^(E,|Q,[^,]*,Y|L,[^,]*,Y|I,|ss$|xs$|i$|k,|tf$|B,|b,-)/;
const reasons = new Map();
const noted = (why, name) => {
  if (!reasons.has(why)) reasons.set(why, []);
  reasons.get(why).push(name);
};

// the trigger codes the reader finds for a line, with the text of the trigger and of its effect
function split(line, ok) {
  const k = line.replace(/^(When|Whenever|At) /, '');
  for (let p = k.indexOf(', '); p > 0 && p < 200; p = k.indexOf(', ', p + 1)) if (ok(k.slice(0, p), k.slice(p + 2))) return [k.slice(0, p), k.slice(p + 2)];
  return null;
}
// tries to supply what one line lacks; entry collects the answers. Returns true if it added something.
function supply(line, c, units, entry, asked, card) {
  const low = plain(line, card.n).replace(/^\[?[+-]?(\d+|x)\]?: /, '');
  const same = units.filter(u => u.d === low || (u.kind !== 'T' && u.kind !== 'N' && (low.endsWith(': ' + u.d) || low.endsWith('— ' + u.d) || low.includes('• ' + u.d))));
  if (!same.length) {
    // modes and other sentences that Forge describes one by one
    let any = false;
    for (const a of asked)
      if (a.slot === 'c' && a.whole && !entry.c?.[key(a.s)] && low.includes(plain(a.s, card.n).replace(/\.$/, '')))
        for (const u of units.filter(u => u.kind !== 'T' && u.kind !== 'N' && u.d.replace(/\.$/, '') === plain(a.s, card.n).replace(/\.$/, ''))) any = one(u, line, low, c, entry, [a], card) || any;
    if (any) return true;
    no('no Forge line with this text');
  }
  let last = null;
  for (const u of same) {
    try {
      if (one(u, line, low, c, entry, asked, card)) return true;
    } catch (e) {
      if (!(e instanceof Refuse)) throw e;
      last = e;
    }
  }
  if (last) throw last;
  no('reader refuses the sentence');
}
function one(u, line, low, c, entry, asked, card) {
  if (u.kind === 'N') {
    const E = { c, types: card.t, pt: card.pt };
    if (!asked.some(a => a.slot === 's' && a.s === line)) no('static read as something else');
    (entry.s ??= {})[key(line)] = statics(u.S, E);
    return true;
  }
  const E = { c, types: card.t, kind: '', spell: u.kind === 'S', act: u.kind === 'A' || u.kind === 'V', x: u.kind === 'S' || u.kind === 'A' };
  E.sacSelf = u.kind === 'A' && /Sac<1\/(CARDNAME|NICKNAME)/.test(u.chain[0].Cost || '');
  let rest = null;
  if (u.kind === 'T') {
    const P = new Params(u.T);
    // the reader's own reading of the trigger, or Forge's
    let cut = split(line, a => T.ctx.ltrig(a));
    let codes = cut && T.ctx.ltrig(cut[0]);
    let own = null;
    try {
      own = trigger(P, E);
    } catch (e) {
      if (!codes || !(e instanceof Refuse)) throw e;
    }
    if (!codes) {
      if (!own) no('trigger');
      const extra = triggerExtras(P, E);
      P.only('OptionalDecider', 'You');
      P.done();
      // "Whenever ~ enters or attacks": Forge has one line for each event, all with the same text and effect
      for (const v of u.twins) {
        const Q = new Params(v.T);
        const more = trigger(Q, E);
        if (triggerExtras(Q, E).join() !== extra.join() || v.T.Execute !== u.T.Execute) no('two different triggers in one line');
        Q.only('OptionalDecider', 'You');
        Q.done();
        own = { codes: [...own.codes, ...more.codes] };
      }
      const eff = u.chain;
      // the first cut whose effect either the reader or Forge understands
      for (const pass of [1, 2]) {
        cut = split(line, (a, b) => {
          if (pass === 1) return T.ctx.leff(b).ok;
          return !/^(?:if|or|and|then)\b/i.test(b) || /, if [^,]+$/i.test(a);
        });
        if (cut) break;
      }
      if (!cut) no('trigger cut');
      if (/\bmay\b|\bif (?:you|they) (?:do|don't)\b|\bpay\b/i.test(cut[0])) no('a choice inside the trigger');
      // the current text decides who controls the object, not an older script
      if (own.codes.some(x => /^(n|dY)(=(?!cmd)|$)/.test(x)) && !/\b(?:you|your)\b/i.test(cut[0])) no('controller not in the text');
      const inText = /^if /i.test(cut[1]);
      if (u.T.OptionalDecider && !/^(?:if [^,]+, )?you may /i.test(cut[1])) no('optional without “you may”');
      if (/for the first time each turn/.test(cut[0]) && !extra.includes('o1')) no('first time each turn');
      const L = inText ? extra.filter(x => /^(o1|my|\^my)$/.test(x)) : extra;
      if (/once each turn/i.test(line)) for (const x of ['o1']) if (L.includes(x)) L.splice(L.indexOf(x), 1);
      const EV = 'enters?|dies|attacks?|blocks?|leaves?|deals?|dealt|gain|loses?|casts?|draws?|discards?|sacrifices?|cycles?|scry|surveil|becomes|unlock|tapped|dies|exiled|crews?|turned';
      if ((/\band (?:at|when|whenever)\b/i.test(cut[0]) || new RegExp(`\\b(?:${EV})\\b.*\\b(?:or|and)\\b.*\\b(?:${EV})\\b`, 'i').test(cut[0])) && own.codes.length < 2) no('two events in one line');
      if (/, if /i.test(cut[0]) && !L.length) no('condition of the trigger');
      (entry.t ??= {})[key(cut[0])] = own.codes.map(t => t + (L.length ? (t.includes('?') ? '&' : '?') + L.join('&') : ''));
      return true;
    }
    if (own && codes.length > 1 && own.codes.length !== codes.length) own = null; // Forge writes one line for each event
    if (own && own.codes.map(x => x.replace(/\?.*/, '')).join() !== codes.map(x => x.replace(/\?.*/, '')).join() && !same(own.codes[0], codes[0])) no(`trigger differs ${codes.join('/').replace(/=.*/, '=')} ${own.codes.join('/').replace(/=.*/, '=')}`);
    const code = codes.length > 1 ? 'two' : codes[0];
    E.kind = code.replace(/\?.*/, '').replace(/=.*/, '=');
    E.self = /^(e|k|dS|lv|h|bl|bk|cs|bt|tu|mo|y)$/.test(E.kind);
    E.subj = /^(n|nA|m|k|H|Hc|dY|dA|dO|bk|bb|c|C|cA)=$/.test(E.kind);
    E.amt = own?.amt || 0;
    E.x = E.kind === 'e';
    rest = cut[1];
    const conds = Object.keys(u.T).filter(k => COND.test(k));
    if (conds.length && !/\?/.test(code) && !/\bif\b/i.test(rest)) no('condition not in the text');
    if (u.T.OptionalDecider && !/\byou may\b/i.test(rest)) no('optional without “you may”');
    if (u.T.ActivationLimit && !/once each turn/i.test(line) && !/o1/.test(code)) no('limit not in the text');
    for (const k in u.T) if (!COND.test(k) && !/^(Mode|Origin|Destination|Valid\w+|Execute|Trigger\w+|OptionalDecider|ActivationLimit|Phase|CombatDamage|Alone|Secondary|FirstTime|Number|ActivatorThisTurnCast|AttackingPlayer|CounterType|OpponentTurn|IsPresentDesc|NoResolvingCheck)$/.test(k)) no('trigger parameter ' + k);
  }
  // the whole effect text the reader could not read: the longest question that ends the description
  const Q = asked.filter(a => a.slot === 'c' && a.whole && u.d.endsWith(plain(a.s.trim().replace(/\.?$/, '.'), card.n).replace(/\.$/, '') + (u.d.endsWith('.') ? '.' : ''))).sort((a, b) => b.s.length - a.s.length);
  if (!Q.length) no('effect text not found');
  const text = Q.at(0).s;
  const tp = plain(text, card.n).replace(/\.$/, '');
  const ix = u.d.lastIndexOf(tp);
  const pre = u.d.slice(0, ix);
  const preEff = u.kind === 'T' ? pre.slice(Math.max(0, pre.length - Math.max(0, plain(rest, card.n).length - tp.length - 1))) : pre;
  let m;
  if (/^(?:or|and|blocks|attacks|dies|enters|leaves|becomes|is)[ ,]/i.test(text)) no('the trigger goes on');
  const nodeCond = u.chain.some(p => Object.keys(p).some(k => /^Condition/.test(k)));
  const trigCond = u.T && Object.keys(u.T).some(k => COND.test(k));
  const drop = [];
  if ((m = text.match(/^if ([^,]+), [^.]+\.?$/i)) && !/^you (?:do|don't)$/i.test(m[1])) {
    // the reader does not know the condition: supply it and ask again
    if (entry.i?.[key(m[1])]) no('condition with an unreadable effect');
    if (nodeCond === !!trigCond) no('condition unclear');
    let L;
    if (trigCond) {
      const P = new Params(Object.fromEntries(Object.entries(u.T).filter(([k]) => COND.test(k))));
      L = conditions(P, E);
    } else {
      if (u.chain.length > 1 && u.chain.slice(1).some(p => Object.keys(p).every(k => !/^Condition/.test(k)))) no('condition on one step');
      L = conditions(new Params(u.chain[0]), E, 'Condition');
    }
    if (!L.length) no('condition missing');
    if (E.act) no('condition in an activated ability');
    (entry.i ??= {})[key(m[1])] = (u.T && nodeCond ? '>' : '') + L.join('&');
    return true;
  }
  const preIf = /\bif (?!you do)/.test(preEff);
  if (preIf) for (const k of ['ConditionPresent', 'ConditionCompare', 'ConditionZone', 'ConditionCheckSVar', 'ConditionSVarCompare', 'ConditionDefined', 'Condition']) drop.push(k);
  if (trigCond && !preIf && !/if /.test(pre)) no('condition not in the text');
  const paid = /\byou may (?:pay|sacrifice|discard|exert)\b/.test(preEff);
  if (u.kind === 'T' && u.chain[0].Cost && !paid) no('cost inside a trigger');
  if (u.kind === 'T' && paid && !u.chain[0].Cost) no('payment elsewhere');
  if (u.kind === 'V' && u.chain[0].Cost) no('cost inside a step');
  if (/\bunless\b/.test(tp) && !u.chain.some(p => p.UnlessCost)) no('unless');
  if (u.kind === 'A' && u.chain[0].AB === 'Mana') no('mana ability');
  if (u.kind === 'A') {
    const only = /activate only/i.test(line);
    for (const k of ['ActivationLimit', 'IsPresent', 'PresentCompare', 'PresentZone', 'CheckSVar', 'SVarCompare', 'PlayerTurn', 'ActivationPhases', 'Activation']) if (k in u.chain[0]) (only ? drop.push(k) : no('activation limit not in the text'));
  }
  const L = effect(u.chain, E, drop);
  // a condition on a step needs its own "if" in the sentence
  if (nodeCond && !preIf && (tp.match(/\bif\b/g) || []).length < 1) no('condition not in the text');
  if (/\bif\b/.test(tp) && !nodeCond && !/\bif able\b/.test(tp)) no('“if” without a condition');
  if (/\byou may $/.test(preEff) && L.fx.some(x => HARM.test(x))) no('optional drawback');
  numbers(tp, L.fx);
  (entry.c ??= {})[key(text)] = L.fx;
  return true;
}
const same = (a, b) => {
  const n = x => x.replace(/\?.*/, '').replace(/^Hc=/, 'H=').split('=').map((y, i) => (i ? y.split('/').map(z => z.split('.').sort().join('.')).sort().join('/') : y)).join('=');
  return n(a) === n(b) || (/^(bk|bb|bl)/.test(a) && /^(bk|bb|bl)/.test(b));
};
// a last check against the sentence: words that change the meaning must show up in the commands
function numbers(t, fx) {
  const s = fx.join(' ; ');
  const need = [
    [/\bmana value (x|\d+|less|greater|\w+ or)/, /\b(lt|mv|eq)[\d#]|Tm|tm|sm|C,/],
    [/\bwith power\b/, /\bp[lw][\d#]/],
    [/\bwith toughness\b/, /\bt[qg]\d/],
    [/\bonto the battlefield tapped|\btapped\b[^.]*\btoken/, /,t|^R|; R/],
    [/\b(target|each|all|other) attacking\b/, /atkr|oat/],
    [/\b(target|each|all) blocking\b|or blocking/, /blkr/],
    [/\bnontoken\b/, /nontoken/],
    [/\blegendary\b/, /Legendary/],
    [/\bcommander\b/, /cmd/],
    [/\b(target|each|all) (\w+ )?creatures? (you control )?with flying\b/, /\bfly/],
    [/\bwithout flying\b/, /nofly/],
    [/\b(an opponent|opponents|you don't) controls?\b/, /opp|,O|octl|O\.|dfc/],
    [/\bup to (two|three|four|five|x)\b/, /,[2-5x]/],
    [/\bat random\b/, /!r|,r/],
    [/\bface down\b|\bcopy\b/, /cp,/],
    [/\bnext (end step|upkeep)|\bend of combat|\bbeginning of/, /,[tsa]*[sx]$|,s,|,x,/],
  ];
  for (const [w, c] of need) if (w.test(t) && !c.test(s)) no('sentence says ' + w.source.slice(0, 40));
  const words = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
  for (const [w, n] of Object.entries(words)) if (new RegExp(`\\b${w}\\b`).test(t) && !new RegExp(`(^|[^\\d])${n}|x|n[A-Z]`).test(s)) no('number ' + w + ' missing');
  for (const m of t.matchAll(/(?<![\w+/-])(\d+)(?![\w/])/g)) if (!s.includes(m[1]) && !s.includes(String(+m[1] + 1))) no('number missing');
  if (/\binstead\b/.test(t)) no('“instead”');
  if (/\bmaximum hand size\b|\brest of the game\b/.test(t)) no('hand size');
  if (/until your next turn|for as long as|this combat|next turn/.test(t)) no('duration');
  if (/\b(chosen|choose|named)\b/.test(t) && !/choose new targets/.test(t)) no('choice');
  if (/\bcan't be regenerated\b/.test(t)) no('no regeneration');
  if (/\bown and control\b|\b(?:permanent|creature|commander|land|artifact)s? you own\b/.test(t)) no('owner and controller');
  if (/-\w+\*0\.5/.test(s)) no('half, rounded down, as a reduction');
  if (/\bother target|another target/.test(t) && !/,o\b|\bopp\b/.test(s)) no('another target');
}

function learn(f, o, entry, listen) {
  hook.use(entry);
  let fresh = false;
  const leff0 = T.ctx.leff;
  const lcl0 = T.ctx.lcl;
  if (listen) {
    // only the first question inside an effect concerns its whole text
    T.ctx.leff = t => {
      const keep = fresh;
      fresh = true;
      const r = leff0(t);
      fresh = keep;
      return r;
    };
    T.ctx.lcl = (s, x) => {
      const w = fresh;
      fresh = false;
      const n = listen.length;
      const r = lcl0(s, x);
      listen.length = n;
      if (r == null) listen.push({ slot: 'c', s, whole: w });
      return r;
    };
    hook.listen((slot, s) => slot !== 'c' && listen.push({ slot, s }));
  }
  try {
    return X.learn({ n: f[0].replace(/^>(A-)?|^A-/, ''), cost: f[1], t: f[2], pt: f[3], o });
  } finally {
    T.ctx.leff = leff0;
    T.ctx.lcl = lcl0;
    hook.listen(null);
    hook.use(null);
  }
}

function translate(f, note = noted) {
  const name = f[0].replace(/^>/, '');
  const o = ORA[name]?.[0];
  const c = scripts.get(name);
  if (!o || !c) return null;
  // the reader itself is only roughly right about these: an Army grows instead of a second one, and "all cards" are not one
  if (/\bamass\b|\breturn all [^.]*cards? from your graveyard/i.test(o.replace(/\([^)]*\)/g, ''))) return null;
  const entry = {};
  const card = { n: name, t: f[2], pt: f[3] };
  const units = unitsOf(c, name);
  let r;
  for (let turn = 0; turn < 12; turn++) {
    const asked = [];
    r = learn(f, o, entry, asked);
    if (!r.un.length) break;
    let any = false;
    for (const line of new Set(r.un)) {
      try {
        any = supply(line, c, units, entry, asked, card) || any;
      } catch (e) {
        if (!(e instanceof Refuse)) throw e;
        note(e.message, name + ' | ' + line);
        return null;
      }
    }
    if (!any) return null;
  }
  if (r.un.length || !Object.keys(entry).length) return null;
  // X must come from the mana cost: other costs are paid by hand and never set it
  const lost = r.fx.find(x => /^a[^X:]*\|[^:]*:/.test(x) && /[:,#-]x\b/.test(x));
  const word = typeWords(Object.values(entry).flatMap(e => Object.values(e).flat()).join(' ; '));
  if (lost || word) {
    note(lost ? 'X from a cost paid by hand' : 'unknown type ' + word, name);
    return null;
  }
  return { entry, r };
}
// a filter word that is no card type would silently match nothing
const TYPES = new Set([...cards.flatMap(f => f[2].split(' ')), 'Basic', 'Snow', 'White', 'Blue', 'Black', 'Red', 'Green', 'Colorless', 'Outlaw', 'WUBRG']);
function typeWords(s) {
  // tokens are written out as "{Name~size~…" up to the next comma
  return (s.replace(/\{[^,;]*/g, '').match(/(?<![a-z])(?:non)?[A-Z][a-z]{2,}\b|(?<=[,#]a|[,#]n)[A-Z][a-z]{2,}\b/g) || []).map(x => x.replace(/^non/, '')).find(x => !TYPES.has(x));
}

if (mode === '--check') require('./forge-check.js')({ T, scripts, cards, ORA, unitsOf, plain, learn, translate });
else {
  const out = {};
  let open = 0;
  // cards that are automatic only because of the last run count as open, so that a new run gives the same result
  const last = JSON.parse(fs.readFileSync(T.SRC + 'forge.json', 'utf8'));
  for (const f of cards) {
    const name = f[0].replace(/^>/, '');
    if (!f[9] && !last[name]) continue;
    if (RULES[name] != null) continue; // hand-checked
    if (mode === '--card' && name !== arg) continue;
    open++;
    const z = translate(f);
    if (z) out[name] = z.entry;
  }
  console.log(`${open} cards are not automatic, ${Object.keys(out).length} of them are complete with Forge's help`);
  if (mode === '--why') {
    for (const [k, v] of [...reasons].filter(x => !x[0].includes(' + ')).sort((a, b) => b[1].length - a[1].length).slice(0, +arg || 40)) console.log(v.length, k, ' e.g.', v[Math.floor(v.length / 2)].slice(0, 150));
  } else if (mode === '--card') console.log(JSON.stringify(out, null, 1), [...reasons]);
  else fs.writeFileSync(T.SRC + 'forge.json', '{\n' + Object.keys(out).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(out[k])).join(',\n') + '\n}\n');
  if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify({ reasons: [...reasons], out }));
}
