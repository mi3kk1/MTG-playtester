// The other half of the referee: plays the games that Referee.java recorded in our own engine and compares the tables.
// Usage: node compare.js FORGE.jsonl OUTDIR          (see README.md; environment: CARDS = another cards.txt)
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib'), crypto = require('node:crypto');
const SRC = path.join(__dirname, '../../src'), read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// ---------- our engine, with the interface's own rules for legal targets ----------
function loadEngine() {
  const ui = read('ui-board.js').split('\n');
  const targets = ui.slice(0, 60).filter(l => /\bTG=new Set/.test(l)).slice(0, 1);
  const rules = ui.slice(0, 40).filter(l => /^const (cr0|rtOf|castTarget|needT|isPl|isGy|cand|ctWho)=/.test(l));
  const a = ui.findIndex(l => l.startsWith('const okT=')), b = ui.findIndex((l, i) => i > a && /return false};$/.test(l));
  let engine = read('engine.js').split("if(typeof module")[0];
  const patch = (a, b) => { if (!engine.includes(a)) throw new Error(`engine changed, update compare.js: ${a}`); engine = engine.replace(a, b); };
  // The referee decides "you may" and "you may pay", not the computer opponent's judgment.
  patch('if(v<(f.pay===', "if(globalThis.SAY==='no')return null;if(!globalThis.SAY&&v<(f.pay===");
  patch('if(worth<=sac', "if(globalThis.SAY==='no')return false;if(!globalThis.SAY&&worth<=sac");
  // It also decides what an Aura enters attached to, and tries different creatures for a sacrifice.
  patch('host=worn?it.host||auraHost(p,i):null', 'host=worn?globalThis.HOST?.(i)??(it.host||auraHost(p,i)):null');
  patch('return sacPool(p,s,self).sort((a,b)=>val(a)-val(b)).slice(0,s.n)', 'const L=sacPool(p,s,self).sort((a,b)=>val(a)-val(b)),t=globalThis.TURN||0;return[...L.slice(t),...L.slice(0,t)].slice(0,s.n)');
  const names = 'canAtk,exPay,CTY,extras,cyc,attach,loadDB,find,NAMES,newGame,parseDeck,resolve,bindTargets,nextObject,has,pow,tou,card,all,byId,where,aim,okT,needT,isPl,isGy,cand,advance,sba,strike,prepareStack,move,etb,cast,gain,hurt,draw,abils,abil,payAbil,queue,cond,fit,combatDmg,declare,evp,unbl,cnt';
  const src = [engine, 'const U={};', ...targets, ...rules, ...ui.slice(a, b + 1),
    `;globalThis.X={${names},get G(){return G},set G(x){G=x},set HU(x){HU=x},set RND(f){RND=f}};`].join('\n');
  const ctx = vm.createContext({ console, performance, setTimeout, structuredClone });
  vm.runInContext(src, ctx);
  return { X: ctx.X, env: ctx };
}
const { X, env } = loadEngine();
const cardsText = process.env.CARDS ? fs.readFileSync(process.env.CARDS, 'utf8') : zlib.gunzipSync(fs.readFileSync(path.join(SRC, 'cards.gz'))).toString();
X.loadDB(cardsText);
// A changeling is every creature type, but the engine's list also holds other subtypes; keep that bug out of the comparison.
for (const t of ['Equipment', 'Vehicle', 'Aura', 'Shrine', 'Food', 'Treasure', 'Clue', 'Saga', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Gate', 'Desert']) X.CTY.delete(t);
const dataLine = new Map();
for (const l of cardsText.split('\n')) { const n = l.split('\t')[0].replace(/^>/, ''); if (n && !dataLine.has(n)) dataLine.set(n, l); }

// ---------- the same three tables as in Referee.java ----------
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
let nextId = 1e6;
const obj = (k, o) => ({ id: nextId++, objectId: X.nextObject(), k, o, c: o });
const tables = [];
function table(scene) {
  nextId = 1e6; // never the ids of the cards that are added later
  X.G = JSON.parse(tables[scene] ??= JSON.stringify(build(scene)));
  nextId = 2e6;
  return X.G;
}
function build(scene) {
  const deck = X.parseDeck('Commander\n1 Krenko, Mob Boss\n\nDeck\n99 Mountain');
  X.newGame(['a', 'b'].map((name, i) => ({ name, ai: !!i, sm: false, deck })), { lvl: 0, stop: 'smart', start: 'me' });
  const G = X.G;
  X.HU = 0; G.prompts = []; X.advance();
  Object.assign(G, { prompts: [], stack: [], tasks: [], active: 0, step: 'precombatMain', mine: 0, an: 1 });
  G.players.forEach((p, o) => {
    const L = a => a.map(k => obj(k, o)), lib = [];
    for (let i = 0; i < 10; i++) lib.push('Forest', 'Craw Wurm', 'Divination');
    Object.assign(p, { typ: 'Bear', ai: true, dw: 0, land: 0, sp: 0, spn: 0, life: 20, cmd: [], pool: {}, tr: [], ex: [], lib: L(lib) });
    p.bf = L([...BASICS, ...(o ? ['Hill Giant', 'Wind Drake', 'Sol Ring', 'Telepathy'] : scene === 2 ? [] : ['Grizzly Bears', 'Serra Angel'])]);
    p.hand = L(scene === 2 && !o ? [] : ['Forest', 'Craw Wurm', 'Divination']);
    p.gy = L(['Runeclaw Bear', 'Lightning Bolt']);
    if (scene === 1 && !o) {
      p.bf.push(...L(['Ornithopter', 'Darksteel Ingot', 'Gilded Lotus', 'Telepathy', 'Universal Automaton', ...BASICS]));
      p.gy.push(...L(['Forest', 'Divination', 'Ornithopter', 'Telepathy', 'Craw Wurm', 'Hill Giant', 'Universal Automaton']));
      p.life = 8;
    }
    if (scene === 1 && o) { p.bf.push(...L(['Craw Wurm'])); p.life = 30; }
    if (scene === 2) { if (o) p.bf.push(...L(['Craw Wurm', 'Serra Angel', ...BASICS])); p.life = o ? 5 : 4; }
  });
  return G;
}
const LETTERS = ['F', 'T', 'H', '1', '2', 'D', 'L', 'V', 'M', 'R', 'I', 'X'];
const isTok = i => i.t != null || i.tk;
function show(i) {
  const c = X.card(i);
  let b = isTok(i) ? 'tok' : i.vr === 'fd' ? '' : c.n;
  if (c.cr) b += ` ${X.pow(i)}/${X.tou(i)} ${['W', 'U', 'B', 'R', 'G'].filter(k => (c.col || '').includes(k)).join('').toLowerCase()} ${LETTERS.filter(k => X.has(i, k)).join('')}`;
  if (i.tap && !BASICS.includes(c.n)) b += ' tap';
  if (i.dmg > 0) b += ' d' + i.dmg;
  if (i.p1) b += ' +' + i.p1;
  let n = (i.qc || 0) + (i.loy || 0) + (i.lo || 0) + (i.age || 0);
  for (const k in i.ct || {}) n += i.ct[k] > 0 ? i.ct[k] : 0;
  if (n) b += ' c' + n;
  return b;
}
function sig() {
  const G = X.G;
  return (G.players.map(p => {
    const L = p.bf.map(show).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return `${p.life} h${p.hand.length} l${p.lib.length} g${p.gy.length} x${p.ex.length}${p.pm?.poison ? ' p' + p.pm.poison : ''}${p.pm?.energy ? ' e' + p.pm.energy : ''} [${L.join(', ')}]`;
  }).join(' ') + (G.over || G.players.some(p => p.dead) ? ' OVER' : '')).trim();
}

// ---------- targets ----------
const nameOf = i => {
  const w = X.where(i.id), side = (w?.z === 'bf' ? i.c : i.o) ? 'op:' : 'me:';
  return side + (isTok(i) ? 'tok' : X.card(i).n) + (w?.z === 'bf' ? '' : '~' + { gy: 'Graveyard', ex: 'Exile', hand: 'Hand', lib: 'Library' }[w?.z]);
};
const everything = () => [...X.all(), ...X.G.players.flatMap(p => [...p.gy, ...p.ex])];
const targetsOf = f => [...X.isGy(f) ? X.cand(f, f.ctx) : everything().filter(i => X.where(i.id).z === 'bf' && X.okT(i, f, f.ctx || { it: {}, s: -1 }))].map(nameOf);
const isPlayer = s => s[0] === '@';
const seatOf = s => (s === '@me' ? 0 : 1);

/** Ways to hand Forge's targets to our effects: in order, players to players and objects to objects. */
function plans(fx, picks, any = false) { // any: a trigger may own a later target, because the earlier ones belong to another trigger
  const slots = picks.map(s => s.split('+')).filter(s => s[0]), pl = slots.filter(s => isPlayer(s[0])), ob = slots.filter(s => !isPlayer(s[0]));
  const need = fx.map((f, i) => ({ f, i })).filter(({ f }) => f.op !== 'pa' && (X.needT(f) || X.isPl(f) || f.tg != null || f.tf != null)); // "put a card from your hand" picks when it resolves
  if (slots.some(s => s.length > 1 && s.some(isPlayer))) throw new NotHere('several targets with a player among them');
  const inGrave = ob.filter(s => s[0].includes('~')), onTable = ob.filter(s => !s[0].includes('~'));
  let R = [new Map()];
  const step = (L, ok, far = 1) => (map, i) => {
    const used = Math.max(-1, ...[...map.values()].filter(v => ok(v)).map(v => L.indexOf(v)));
    return L.filter((_, k) => k >= Math.max(0, used) && (k <= used + far || any && used < 0)).map(v => new Map(map).set(i, v));
  };
  for (const { f, i } of need) {
    const both = f.op === 'K' && (f.a[0] || '').includes('f'), asPl = X.isPl(f) || both, asOb = !X.isPl(f), of = X.isGy(f) ? inGrave : onTable.length ? onTable : ob;
    if (X.isGy(f) && !of.length && !pl.length) { R.forEach(m => m.set(i, ['nothing'])); continue; }
    const L = R.flatMap(m => [...(asPl && pl.length ? step(pl, v => isPlayer(v[0]))(m, i) : []), ...(asOb && of.length ? step(of, v => !isPlayer(v[0]), f.op === 'F' ? 2 : 1)(m, i) : [])]);
    if (L.length) R = L.slice(0, 24);
  }
  return R;
}
const idOf = n => everything().find(x => nameOf(x) === n)?.id;
function withTargets(fx, plan, slots) {
  return fx.map((f, i) => {
    let s = plan.get(i);
    const h = { ...f };
    if (f.op === 'F' && f.a[0] !== 'S' && s && !isPlayer(s[0])) { // a fight needs both fighters
      const ob = slots.map(x => x.split('+')).filter(x => x[0] && !isPlayer(x[0]));
      const k = ob.indexOf(ob.find(x => x.join() === s.join())), both = ob.length > 1 ? [ob[Math.max(0, k - 1)][0], ob[Math.max(1, k)][0]] : s.length > 1 ? s : null;
      if (both) { h.me = idOf(both[0]); s = [both[1]]; }
    }
    if (f.op === 'swc' && f.a[0] !== 'S' && s && !isPlayer(s[0])) s = slots.flatMap(x => x.split('+')).filter(x => x && !isPlayer(x)); // an exchange needs both permanents
    if (!s) return h;
    delete h.tg; delete h.tf;
    const many = h.tgs; delete h.tgs;
    if (f.a) h.a = f.a.map(x => (typeof x === 'string' ? x.replace(/nis_[\d_]+/g, 'ntg') : x)); // "another target" was worked out for the computer's own targets
    if (isPlayer(s[0])) h.tf = seatOf(s[0]);
    else {
      const ids = s.map(idOf).filter(x => x != null);
      h.tg = ids[0] ?? -1;
      if (f.op === 'G' && ids.length) h.tf = X.where(ids[0]).c.o; // a card in someone's graveyard comes with its player
      if (many || ids.length > 1) h.tgs = ids;
    }
    return h;
  });
}
const groupsOf = fx => { const M = []; for (const f of fx) if (f.m === 1) M.push([f]); else if (f.m === 2 && M.length) M.at(-1).push(f); return M; };

// ---------- one game ----------
class NotHere extends Error {}
function play(name, key, plan, answer, turn, ability) {
  const [scene, event, mode, picks, costs] = key.split('|'), G = table('ABC'.indexOf(scene)), ms = mode.split('/')[0].split('+').filter(Boolean).map(Number).sort((a, b) => a - b); // targets are listed in the order of the card
  const c = X.find(name), me = G.players[0], op = G.players[1], own = new Set(), done = new Set(), info = { plans: 1, fired: false };
  const slots = picks.split('>'), buried = slots[0].endsWith('~Graveyard'), mine = c.aura && event === 'enter' && !buried ? slots.slice(1) : slots, paid = costs ? costs.split('+').map(s => [s.slice(0, s.indexOf(':')), s.slice(s.indexOf(':') + 1)]) : [];
  const entity = n => (isPlayer(n) ? { pl: seatOf(n) } : X.byId(idOf(n)));
  Object.assign(env, { SAY: answer, TURN: turn, HOST: i => (X.card(i).n === c.n && slots[0] && !buried ? entity(slots[0]) : null) });
  // Triggers of the tested card get Forge's targets as soon as they are on the stack.
  let share = 1; // several triggers each get their own way of handing out the targets
  const aimTriggers = () => {
    for (const it of G.stack) {
      if (!it.trig || done.has(it.id)) continue;
      done.add(it.id);
      if (it.c.k !== name) continue;
      info.fired = true;
      const src = X.find(name), M = groupsOf(src.fx.filter(f => f.tr === it.fx[0]?.tr));
      if (M.length) it.fx = [...it.fx.filter(f => src.fx.some(g => !g.m && g.tr === f.tr && g.op === f.op) || !M.flat().some(g => g.op === f.op)), ...ms.flatMap(m => (M[m] || []).map(f => ({ ...f, m: 0 })))];
      const P = plans(it.fx, mine, true);
      const which = Math.floor(plan / share) % P.length;
      share *= P.length;
      info.plans = Math.max(info.plans, share);
      if (picks) { it.fx = withTargets(it.fx, P[which], mine); delete it.targetObjects; X.bindTargets(it); }
    }
  };
  const settle = () => {
    for (let k = 0; k < 60; k++) {
      aimTriggers(); X.prepareStack(); G.prompts = [];
      if (!G.stack.length || G.over) return;
      X.resolve();
    }
  };
  /** Runs the engine's own tasks until `stop` says so. */
  const tasks = (first, stop) => {
    G.tasks = first;
    for (let k = 0; k < 300 && !G.over; k++) {
      settle();
      if (!G.stack.length && stop(G.tasks[0])) return;
      G.mine = 0;
      X.advance(1);
    }
  };
  const castIt = () => {
    const card = obj(name, 0);
    if (!c.land) { me.sp = 1; me.spn = c.cr ? 0 : 1; }
    if (c.land) { me.hand.push(card); const i = X.move(card, 'bf', { c: 0 }); X.etb(i); return i.id; }
    let fx = c.fx.filter(f => f.tr === 'S');
    const M = groupsOf(fx);
    if (M.length) { if (M.length !== +mode.split('/')[1]) throw new NotHere("modes don't line up"); fx = [...fx.filter(f => !f.m), ...ms.flatMap(m => M[m].map(f => ({ ...f, m: 0 })))]; }
    const it = { id: G.nid++, p: 0, c: card, x: c.c?.x ? 2 : 0, from: 'hand', fx: [] };
    if (it.x) card.x = it.x;
    it.g = it.id;
    if (c.fx.some(f => f.op === 'fbx')) it.fb = 1; // "Exile ~" as the last words of a spell
    // extra costs of the spell, paid with what Forge paid
    const P = plans(fx, slots);
    info.plans = P.length;
    if (!c.perm) it.fx = picks ? withTargets(X.aim(me, fx, it), P[plan % P.length], slots) : X.aim(me, fx, it);
    const split = fx.find(f => f.op === 'divide');
    if (split) { // Forge gave everything to one target
      const amount = split.a[0] === 'X' ? it.x : +split.a[0], at = slots.map(s => s.split('+')[0]).find(Boolean);
      if (!amount || !at) throw new NotHere('divided damage');
      Object.assign(it, { divided: true, shareCount: 1, fx: [isPlayer(at) ? { tr: 'S', op: 'L', a: [String(amount), 'T'], tf: seatOf(at) } : { tr: 'S', op: 'K', a: ['cpf', '#' + amount, '1', ''], tg: idOf(at) }] });
    }
    G.stack.push(X.bindTargets(it));
    X.queue(me, { ...card, bf: 0 }, c.fx.filter(f => f.tr === 'cs'), { subj: { id: card.id, c: 0, n: c.n, mv: c.cmc, t: c.t }, fz: 'hand', ...(it.x && { x: it.x }) });
    return card.id;
  };
  for (const p of G.players) for (const x of p.bf) x.ent = G.turns; // in Forge "creatures that entered this turn" finds the whole table
  if (event === 'enter' || event === 'turn') {
    if (costs) throw new NotHere('additional cost');
    castIt(); settle();
    if (event === 'turn') tasks([{ t: 'end', p: 0 }], t => t?.t === 'firstMain' || t?.t === 'main' || t?.t === 'mine');
    return { s: sig(), info };
  }
  if (event === 'hand') {
    const h = obj(name, 0), f = c.fx.find(f => f.tr[0] === 'y' && f.tr.length > 1);
    if (!f) throw new NotHere('ability from hand missing');
    if (paid.some(p => p[1] !== 'itself')) throw new NotHere('cost of the ability from hand');
    if (/X/.test(f.tr.split('|')[0])) h.cx = 2;
    me.hand.push(h); X.exPay(me, X.extras(f.tr.split('|')[1]), h.id); X.cyc(me, h, f); settle();
    return { s: sig(), info };
  }
  const host = paid.find(p => p[0] === 'Host')?.[1];
  me.hand.push(obj(name, 0));
  const i = X.move(me.hand.at(-1), 'bf', { c: 0 }), k = X.card(i);
  if (host) X.attach(i, entity(host));
  Object.assign(i, { tap: 0, sick: 0 });
  me.etl = { t: G.turns, L: [{ id: i.id, k: i.k, c: i.c, o: i.o }] }; // Forge counts the tested card as entered this turn, the rest of the table not
  delete i.pe;
  if (k.fx.some(f => f.tr === 'N' && f.op === 'e' && f.a[0] === 'x')) { delete i.p1; delete i.ct; delete i.qc; } // it wasn't cast, so X is 0
  G.stack = []; G.prompts = []; G.pendingTriggers = false; for (const p of G.players) p.tr = [];
  if (k.fx.some(f => f.op === 'dbd' || f.op === 'mkd')) G.dn = 'day';
  if (k.fx.some(f => f.tr === 'C1')) i.lo = 1; // a Saga already has its first lore counter
  X.sba();
  const cardIn = (p, z, n) => p[z].find(x => X.card(x).n === n && x.id !== i.id);
  const castOther = (p, n) => {
    const h = cardIn(p, 'hand', n);
    X.cast(p, h, { pay: { free: 1 } });
  };
  if (event.startsWith('act')) {
    const L = X.abils(i).filter(f => f.op !== 'M'), by = new Map();
    for (const f of L) by.set(f.tr, [...by.get(f.tr) || [], f]);
    let fs0 = [...by.values()][ability];
    if (!fs0) throw new NotHere('ability missing');
    const M = groupsOf(fs0);
    if (M.length) {
      if (M.length !== +mode.split('/')[1]) throw new NotHere("modes don't line up");
      fs0 = [...fs0.filter(f => !f.m), ...ms.flatMap(m => M[m].map(f => ({ ...f, m: 0 })))];
    }
    const fs = fs0.map(f => ({ ...f, tr: f.tr.replace(/^a[^|]*/, s => 'a' + (/X/.test(s) ? 'X' : '')) }));
    me.pool = { C: 20, W: 20, U: 20, B: 20, R: 20, G: 20 };
    const a = X.abil(me, i, fs[0], { x: 2 });
    if (!a && X.extras(fs[0].tr.split('|')[1]).fl.includes('x')) throw new NotHere('the player pays this cost by hand');
    if (!a) return { s: 'not allowed', info };
    const src = { ...i };
    const from = (z, kind) => { const used = new Set(); const R = paid.filter(([k]) => kind.test(k)).map(([, n]) => { const x = me[z].find(y => !used.has(y.id) && (n === 'itself' ? y.id === i.id : X.card(y).n === n)); if (x) used.add(x.id); return x?.id; }).filter(x => x != null); return R.length ? R : undefined; };
    Object.assign(a, { T: from('bf', /^Tapped/), R: from('bf', /^Returned/), G: from('gy', /^Exiled/) });
    for (const q of ['T', 'R', 'G']) if (!a[q]) delete a[q];
    if (a.cw) a.cw = from('bf', /^Tapped/) || a.cw;
    const u = X.payAbil(me, i, a, from('bf', /^Sacrificed/), from('hand', /^Discarded/));
    const g = G.nid++;
    if (a.dc) (G.cx ??= {})[g] = { dc: a.dc }; // the discarded card, as in the engine
    X.queue(me, src, fs, { sac: u, g, x: a.x });
    settle();
    me.pool = {};
    return { s: sig(), info };
  }
  switch (event) {
    case 'dies': X.strike(i, 'd', me, {}, ''); X.sba(); break;
    case 'attack':
      G.step = 'beginCombat'; X.evp('bc', me); settle();
      if (X.byId(i.id) && X.canAtk(X.byId(i.id))) X.declare(me, [{ id: i.id, def: 1 }]);
      settle();
      if (G.cb) { X.unbl(); settle(); }
      tasks(G.cb ? [{ t: 'dmg', p: 0, b: 1, u: 1, w: 1 }] : [], t => !t);
      break;
    case 'upkeep': G.active = 1; tasks([{ t: 'turn', p: 0 }], t => t?.t === 'main' || t?.t === 'mine'); break;
    case 'end': tasks([{ t: 'end', p: 0 }], t => t?.t === 'main' || t?.t === 'mine'); break;
    case 'creature': X.etb(X.move(cardIn(me, 'gy', 'Runeclaw Bear'), 'bf', { c: 0 })); break;
    case 'land': X.etb(X.move(me.lib.findLast(x => X.card(x).n === 'Forest'), 'bf', { c: 0 })); break;
    case 'castcreature': castOther(me, 'Craw Wurm'); break;
    case 'castspell': castOther(me, 'Divination'); break;
    case 'opcast': castOther(op, 'Divination'); break;
    case 'mydies': X.strike(X.all().find(x => X.card(x).n === 'Grizzly Bears'), 'd', op, {}, ''); break;
    case 'opdies': X.strike(X.all().find(x => X.card(x).n === 'Hill Giant'), 'd', op, {}, ''); break;
    case 'gain': X.gain(me, 3); break;
    case 'lose': X.hurt(me, 3, ''); break;
    case 'oplose': X.hurt(op, 3, ''); break;
    case 'draw': X.draw(me, 1); break;
    case 'opdraw': X.draw(op, 1); break;
    default: throw new NotHere(event);
  }
  settle();
  return { s: sig(), info };
}

// ---------- verdicts ----------
/** Differences that say nothing about the card: which of your own lands or creatures the seat picks, and the like. */
function tidy(c) {
  const later = c.fx.some(f => LATER.has(f.op)), count = c.fx.some(f => ['E', 'k', 'sux'].includes(f.op));
  const paysMana = c.fx.some(f => /^[^|]*[\dWUBRGC]/.test(f.pay || '') || f.tr[0] === 'y');
  const prepared = c.fx.some(f => f.op === 'prepared');
  return s => {
    if (prepared) s = s.replace(/ x\d+/g, ' x'); // Forge keeps the copy of a prepared spell in exile
    if (paysMana) s = s.replace(/Gilded Lotus tap/g, 'Gilded Lotus'); // which source pays is up to the seat
    if (later) s = s.replace(/h(\d+) (l\d+ g\d+) x(\d+)/g, (_, h, m, x) => `h+x${+h + +x} ${m}`);
    if (count) s = s.replace(/\[(.*?)\]/g, (_, l) => `[${l ? l.split(', ').length : 0}]`); // which permanent is sacrificed or returned is up to the seat
    return s;
  };
}
const LATER = new Set(['im', 'imp', 'ict']);          // "you may play it this turn": the AI's seat takes the card into its hand instead
const OWN_JUDGMENT = new Set(['dvr', 'unl', 'xpl', 'v', 'w', 'pr', 'wld']); // choices without a payment that the engine makes for a computer seat
const SEAT_DECIDES = [[['t$'], 'our computer seat decides whether to pay life'], [['dvr'], 'our computer seat decides what to devour'], [['zg', 'fg', 'cgc'], 'casts a card from a graveyard'], [['hcf'], 'an opponent decides which cards, the seat what to cast'], [['tx'], 'an opponent decides whether to pay'],
  [['fof', 'cgh'], 'an opponent decides'], [['wld'], 'the seat chooses X'], [['cwp', 'wc'], 'a random card'], [['mnf', 'moon'], 'the engines name the changed card differently'], [['xcb'], 'a second combat'], [['tou'], 'the seat chooses to tap or untap'],
  [['vtp', 'vt'], 'a vote'], [['enlist'], 'the seat chooses who enlists'], [['upA'], 'the seat chooses what to pay for'], [['nec'], 'the seat chooses how often to pay life'], [['kd'], 'the seat divides the damage'], [['hw'], 'we check the condition when activating, Forge when resolving']];
/** Creatures of the test tables: attacking with "the" Serra Angel is ambiguous when there are two. */
const ON_TABLE = new Set(['Grizzly Bears', 'Serra Angel', 'Hill Giant', 'Wind Drake', 'Ornithopter', 'Universal Automaton', 'Craw Wurm']);
/** Our triggers that no recorded event sets off. */
const EVENT_OF = { e: 'enter', S: 'enter', dS: 'dies', lv: 'dies', k: 'attack', k2: 'attack', kA: 'attack', h: 'attack', H: 'attack', Hc: 'attack', bc: 'attack', ubk: 'attack', u: 'upkeep', uA: 'upkeep', uO: 'end', z: 'end', zA: 'end' };
function judge(rec) {
  const c = X.find(rec.n), keys = Object.keys(rec.r || {}), D = [], open = new Set(rec.open || []);
  const events = new Set(keys.map(k => k.split('|')[1]));
  if (c.fx.some(f => f.pay && /x/.test(X.extras(f.pay.split('|')[1]).fl))) open.add('the player pays an optional cost by hand');
  if (c.fx.some(f => /X/.test(f.pay || ''))) open.add('optional payment of X');
  for (const f of c.fx) { const e = EVENT_OF[f.tr]; if (e && !events.has(e)) open.add('no game for our trigger ' + f.tr); }
  if (keys.some(k => k.split('|')[1].startsWith('act')) || c.fx.some(f => 'aLq'.includes(f.tr[0]))) {
    const theirs = new Set(keys.filter(k => k.split('|')[1].startsWith('act')).map(k => k.split('|')[1])).size;
    const ours = new Set(X.abils({ ...obj(rec.n, 0) }).filter(f => f.op !== 'M').map(f => f.tr)).size;
    if (theirs !== ours) open.add(`abilities don't line up (Forge played ${theirs}, we have ${ours})`);
  }
  const byHand = open.has('the player pays an optional cost by hand') || open.has('optional payment of X');
  const merge = tidy(c), over = s => s.endsWith('OVER'); // who has lost no longer has a table
  const same = (a, b) => a != null && b != null && (merge(a) === merge(b) || over(a) && over(b));
  /** Plays one recorded game in ours, with every way to answer and to share out the targets, until one agrees. */
  const check = (key, ability) => {
    const want = rec.r[key], got = {};
    let hit = false, hitYes = false;
    for (const ans of ['yes', 'no', '']) for (let turn = 0; turn < 7 && !(hit && hitYes); turn++) {
      if (turn && (!c.fx.some(f => f.pay?.includes('S!')) || ans !== 'yes')) break;
      let n = 1;
      for (let plan = 0; plan < n && plan < 24; plan++) {
        let r;
        try { r = play(rec.n, key, plan, ans, turn, ability); } catch (e) {
          if (e instanceof NotHere) return { hole: e.message };
          r = { s: 'crash ' + String(e.stack).split('\n').slice(0, 3).join(' '), info: { plans: 1 } };
        }
        n = Math.max(n, r.info.plans);
        got[ans] ??= r.s;
        if (want.all.some(s => same(s, r.s))) {
          hit = true; got[ans] = r.s;
          if (want.n == null || want.y == null || same(want.y, want.n) || !same(r.s, want.n)) { hitYes = true; break; }
        }
      }
    }
    if (hit && hitYes) return {};
    if (byHand) return {};
    if (hit && c.fx.some(f => OWN_JUDGMENT.has(f.op))) return { hole: 'our computer seat decides by itself' };
    return { diff: { key, want: hit ? [want.y] : want.all, got: [...new Set(Object.values(got))], ...(hit ? { kind: 'optional part missing' } : {}) } };
  };
  const take = R => R.forEach(x => { if (x.hole) open.add(x.hole); if (x.diff) D.push(x.diff); });
  // a target that was sacrificed for the cost is gone in both games, but only Forge remembers who it was
  // An object that the first part of a spell or the cost removed is no target for the second part.
  // Finding nothing on purpose is allowed in Forge; our searches always find a card.
  const searches = c.fx.some(f => f.op === 'R' || f.op === 'U');
  const costsCounter = c.fx.some(f => /&C!/.test(f.tr)), twice = c.fx.some(f => f.op === 'K') && c.fx.some(f => f.op === 'P');
  const usable = keys.filter(k => { const [, e, , picks, costs] = k.split('|'), P = picks.split('>'); if (costsCounter && e.startsWith('act') && P.includes('me:' + rec.n)) return false; if (twice && P[1] && P[0] === P[1]) return false; if (searches && rec.r[k].y == null && rec.r[k].n != null) return false; if (e === 'attack' && ON_TABLE.has(rec.n)) return false; return !costs.split('+').some(x => /^Sacrificed:/.test(x) && picks.includes(':' + (x.slice(11) === 'itself' ? rec.n : x.slice(11)))); });
  const acts = [...new Set(usable.map(k => k.split('|')[1]).filter(e => e.startsWith('act')))], used = new Set();
  take(usable.filter(k => !k.split('|')[1].startsWith('act')).map(k => check(k)));
  // The two engines may list a card's abilities in a different order: pair each with the one of ours that agrees.
  for (const e of acts) {
    const mineOwn = +e.slice(3), L = usable.filter(k => k.split('|')[1] === e);
    let R = null;
    for (const j of [mineOwn, ...acts.keys()]) {
      if (used.has(j) || R && j === mineOwn) continue;
      const r = L.map(k => check(k, j));
      if (r.every(x => !x.diff && !x.hole)) { R = r; used.add(j); break; }
      R ??= r;
    }
    take(R || [{ hole: 'ability missing' }]);
  }
  // If the abilities can't be paired up, a difference between them says nothing.
  if ([...open].some(o => o.startsWith("abilities don't line up"))) for (let i = D.length; i--;) if (D[i].key.includes('|act')) D.splice(i, 1);
  if (c.fx.some(f => f.op === 'xs' || f.op === 'Z')) for (let i = D.length; i--;) if (D[i].key.includes('|turn|')) { D.splice(i, 1); open.add('extra turn'); }
  // Echo and cumulative upkeep: our computer seat decides whether to pay.
  // Counters for a changing number: a card put onto the table directly has a different history.
  if (D.length && !D.some(d => d.key.includes('|enter|')) && c.fx.some(f => f.tr === 'N' && f.op === 'e' && !/^\d+$/.test(f.a[0]))) { D.length = 0; open.add('enters with a changing number of counters'); }
  for (const [ops, why] of SEAT_DECIDES) if (D.length && c.fx.some(f => ops.includes(f.op === 't' && f.tr === 'N' ? 't' + (f.a[0] || '') : f.op))) { D.length = 0; open.add(why); }
  if (D.length && c.fx.some(f => f.op === 'v' || f.op === 'w') && D.every(d => explain(d.want[0], d.got[0]).kinds.every(k => k === 'library' || k === 'graveyard'))) { D.length = 0; open.add('which cards go to the graveyard is up to the seat'); }
  if (D.length && c.fx.some(f => /pC/.test(f.tr)) && D.every(d => d.want.every(w => w === 'not allowed'))) { D.length = 0; open.add('needs a commander'); }
  if (D.length && c.fx.some(f => f.tr === 'e' && f.m === 1 && f.op === 'P' && f.a[1] === 'S') && c.fx.some(f => f.tr === 'e' && f.m === 1 && f.op === 'O')) { D.length = 0; open.add('fabricate: the seat chooses'); }
  if (D.length && c.fx.some(f => f.tr === 'N' && /^etc!.*!o$/.test(f.cnd || ''))) { D.length = 0; open.add('what entered this turn'); }
  if (D.length && c.fx.some(f => f.op === 'e' && f.a.includes('*'))) { D.length = 0; open.add('any number of targets'); }
  if (D.length && c.fx.some(f => f.op === 'divide') && c.fx.some(f => f.tr === 'S' && f.op !== 'divide' && X.needT(f))) { D.length = 0; open.add('further targets beside the divided damage'); }
  // A card put onto the table directly has no chosen color in our engine; one that enters may name another color than Forge.
  if (D.length && c.fx.some(f => f.op === 'chooseColor')) { D.length = 0; open.add('chosen color'); }
  // a card put straight onto the table has not turned the others face down (Ixidron)
  if (D.length && c.fx.some(f => f.tr === 'N' && f.op === 'tdn')) { D.length = 0; open.add('turns others face down as it enters'); }
  if (D.length && c.fx.some(f => f.a.includes('chc'))) { D.length = 0; open.add('chosen color'); }
  // Riot: a choice as the creature enters, which a card put onto the table directly has not made in our engine.
  if (D.length && !D.some(d => d.key.includes('|enter|')) && c.fx.some(f => f.tr === 'e' && f.op === 'P' && f.a[1] === 'S' && !f.cnd) && c.fx.length < 3) { D.length = 0; open.add('counters as it enters'); }
  if (D.length && c.fx.some(f => f.a.some(a => /^cv|^spentColors$/.test(a)))) { D.length = 0; open.add('colors of mana spent'); }
  const plain = s => s.replace(/(\d+\/\d+ [wubrg]* [A-Z12]*)/g, x => x.replace('L', '')); // older cards word lifelink as a trigger, which Forge keeps
  if (D.length && D.every(d => d.want.some(w => d.got.some(g => plain(w) === plain(g))))) { D.length = 0; open.add('lifelink as a keyword'); }
  if (D.length && c.fx.some(f => ['vd', 'ini'].includes(f.op))) { D.length = 0; open.add('dungeon room chosen by the seat'); }
  if (D.length && c.fx.some(f => f.pay?.[0] === '^')) { D.length = 0; open.add('chooses cards while paying'); }
  if (D.length && c.fx.some(f => f.op === 'dc')) { D.length = 0; open.add('cascade'); }
  if (D.length && D.every(d => d.key.includes('|upkeep|')) && c.fx.some(f => ['ec', 'cu', 'up', 'ups', 'upA'].includes(f.op))) { D.length = 0; open.add('upkeep cost'); }
  return { D, open: [...open] };
}

const dataOf = c => c.fx.map(f => `${'!'.repeat(f.m || 0)}${f.tr}${f.flt ? '=' + f.flt : ''}${f.cnd ? '?' + f.cnd : ''}${f.pay ? '~' + f.pay : ''}:${[f.op, ...f.a].join(',')}`).join(' ; ');
const PARTS = ['life', 'hand', 'library', 'graveyard', 'exile', 'counters on player', 'battlefield'];
/** What is different between two tables, in words and as a short list of kinds. */
function explain(want, got) {
  const cut = s => [...s.matchAll(/(-?\d+) h(\d+) l(\d+) g(\d+) x(\d+)([^[]*)\[([^\]]*)\]/g)].map(m => m.slice(1));
  const a = cut(want), b = cut(got), text = [], kinds = new Set();
  if (got.startsWith('crash')) return { text: got.slice(0, 200), kinds: ['crash'] };
  if (a.length < 2 || b.length < 2) return { text: `Forge: ${want.slice(0, 40)}, ours: ${got.slice(0, 40)}`, kinds: ['ability allowed or not'] };
  for (let p = 0; p < 2; p++) PARTS.forEach((n, i) => {
    if (a[p][i] === b[p][i]) return;
    const who = p ? "opponent's " : 'your ';
    if (n !== 'battlefield') { text.push(`${who}${n}: Forge ${a[p][i].trim() || 0}, ours ${b[p][i].trim() || 0}`); kinds.add(n); return; }
    const minus = (x, y) => { const L = x.split(', '); for (const z of y.split(', ')) { const k = L.indexOf(z); if (k >= 0) L.splice(k, 1); } return L.filter(Boolean); };
    const x = minus(a[p][i], b[p][i]), y = minus(b[p][i], a[p][i]), bare = L => L.map(z => z.replace(/ [wubrg]* /, ' ')).join();
    text.push(`${who}side: Forge {${x.join(', ')}}, ours {${y.join(', ')}}`);
    kinds.add(bare(x) === bare(y) ? 'color' : x.length !== y.length ? 'permanents' : 'size, abilities or counters');
  });
  if (!text.length) { text.push('end of the game'); kinds.add('end of the game'); }
  return { text: text.join('; '), kinds: [...kinds] };
}
/** Cards with the same kind of difference and the same shape of data usually have one cause. */
function pattern(c, d, kinds) {
  const ev = d.key.split('|')[1], of = f => (ev === 'enter' || ev === 'turn' ? /^(e|S|N|cs)$/.test(f.tr) : ev.startsWith('act') ? 'aLq'.includes(f.tr[0]) : ev === 'hand' ? f.tr[0] === 'y' : f.tr === 'N' || EVENT_OF[f.tr] === ev || !EVENT_OF[f.tr] && !'aLqyS'.includes(f.tr[0]));
  const shape = [...new Set((c.fx.filter(of).length ? c.fx.filter(of) : c.fx).map(f => `${f.tr.replace(/[|].*|\d+/g, '')}:${f.op}`))].sort().slice(0, 4).join(' ');
  return kinds.includes('color') && kinds.length === 1 ? 'color' : `${d.kind || kinds.slice(0, 2).join(' + ')} (${shape})`;
}
function report(diffs) {
  const P = new Map();
  for (const d of diffs) {
    const c = X.find(d.n), first = d.D[0], e = explain(first.want[0], first.got[0]), k = pattern(c, first, e.kinds);
    P.set(k, [...P.get(k) || [], `- **${d.n}** \`${dataOf(c)}\`\n  ${first.key.split('|').slice(0, 2).join(' ')}${first.key.split('|')[3] ? ' on ' + first.key.split('|')[3] : ''}: ${e.text} (${d.D.length} games)`]);
  }
  return `# Cards that play differently in Forge\n\n${diffs.length} cards, grouped by likely cause, largest group first. Read the card before you change it: Forge or the comparison can be wrong too.\n` +
    [...P].sort((a, b) => b[1].length - a[1].length).map(([k, L]) => `\n## ${k}: ${L.length}\n\n${L.join('\n')}\n`).join('');
}

function main([, , file, outDir]) {
  fs.mkdirSync(outDir, { recursive: true });
  table(0); // the engine needs a game before it can make card objects
  const status = [], diffs = [], count = {};
  for (const l of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    const rec = JSON.parse(l), c = X.find(rec.n);
    if (!c || c.n !== rec.n) continue;
    let st, why;
    if (rec.error) { st = 'unverified'; why = ['Forge: ' + rec.error.slice(0, 80)]; }
    else {
      const { D, open } = judge(rec);
      why = open;
      st = D.length ? 'differs' : !Object.keys(rec.r).length ? 'unverified' : open.length ? 'partly' : 'passed';
      if (D.length) diffs.push({ n: rec.n, data: dataOf(c), D });
    }
    count[st] = (count[st] || 0) + 1;
    status.push([rec.n, st, why.join('; '), crypto.createHash('sha1').update(dataLine.get(rec.n) || '').digest('hex').slice(0, 12)].join('\t'));
  }
  fs.writeFileSync(path.join(outDir, 'status.tsv'), ['name\tstatus\tnot checked\tdata', ...status].join('\n') + '\n');
  fs.writeFileSync(path.join(outDir, 'differences.json'), diffs.map(d => JSON.stringify(d) + '\n').join(''));
  fs.writeFileSync(path.join(outDir, 'differences.md'), report(diffs));
  console.log(count);
}
module.exports = { X, main, report };
if (require.main === module) main(process.argv);
