// Operator mode: the host sets the table right by hand when something is stuck or went wrong. Evaluated in the same scope
// as engine-host.js (see game.mjs). Everything an operator does is written into everyone's log. The operator sees no more than their own seat sees: no hands, no libraries.
// Who may: the operator (the host of the table, or the player the role was handed to: G.opr) and the sub-operators they
// named (G.subs). Sub-operators can do everything except naming operators and removing players. The host can always take the
// role back. Every 'op' of every player arrives here and is checked in operate().
// G.op: seat of the operator while the mode is on, or missing. G.opPause: the game stands still until the operator goes on.
const Operator = visible => {
  const HIST = [], KEEP = 15; // the state before each of the last commands, for "step back"
  const remember = () => { HIST.push(structuredClone(G)); if (HIST.length > KEEP) HIST.shift(); };
  const seat = p => Number.isInteger(p) && G.players[p] || null;
  const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  let host = 0, actor = 0; // seat of the table's host; who is operating right now
  const lead = () => G.opr ?? host;
  const may = s => s === lead() || !!G.subs?.includes(s);
  const say = s => log(-1, `${actor === lead() ? 'Operator' : 'Sub-operator'} ${G.players[actor]?.name ?? ''}: ${s}.`, 'q');
  const unsub = s => { G.subs = (G.subs || []).filter(k => k !== s); if (!G.subs.length) delete G.subs; };
  // the role goes to seat s; the host needs no entry, so that it keeps going with the host role
  function setLead(s) {
    if (s === host) delete G.opr; else G.opr = s;
    unsub(s);
    if (G.op != null) G.op = s;
  }
  const live = q => q && !q.dead;

  // take something off the stack without any effect
  function offStack(it) {
    G.stack = G.stack.filter(s => s !== it);
    for (const q of G.players) q.tr = q.tr.filter(t => t.ann !== it.id);
    G.prompts = G.prompts.filter(P => P.entry !== it.id);
    G.priority = null;
    if (!it.trig && !it.copy) toZone(it.c, 'gy');
  }
  // before a jump to another step: nothing may wait any more
  function clear() {
    for (const it of [...G.stack].reverse()) offStack(it);
    for (const q of G.players) q.tr = [];
    G.prompts = []; G.priority = null; G.mine = 0; G.pendingTriggers = false;
    for (const k of ['cleanupDiscard', 'ruleReplay', 'cpass', 'priorityStart']) delete G[k];
  }
  // the open decision of a seat is made for them in the plainest way: pass, decline, the default choice
  function force(s) {
    const P = G.prompts[0], p = G.players[s], it = G.stack.at(-1);
    HU = s;
    if (P && !(P.t === 'block' && it)) {
      if (P.t === 'cmz') return void answerCommander(s, P.un ? 'cmzret' : 'cmzcz', P.objectId);
      if (P.t === 'legend') return CM.legend({ id: P.ids[0] });
      if (P.t === 'mull') return CM.keep();
      if (P.t === 'block') return CM.blk({ bl: {} });
      if (P.t === 'disc') return CM.picked({ ids: p.hand.slice(-P.n).map(i => i.id) });
      G.prompts.shift();
      if (P.t === 'mad') madGy({ id: P.id });
      return;
    }
    if (p.tr.length) return dropTr(p.tr[0], 1);
    if (it) return void passStack(s);
    if (stopNow()) return CM.pass();
    if (G.mine === s + 1) return CM.end();
  }

  const rest = () => { const p = G.active; return G.players[p].ai ? [{ t: 'main', p, n: 0, m2: 1 }, { t: 'stp', k: 5, p }, { t: 'end', p }] : [{ t: 'end', p }]; };
  const JUMP = {
    combatEnd() {
      if (!G.cb) return 'There is no combat right now.';
      clear(); G.cb = null; G.step = 'endCombat';
      G.tasks = [{ t: 'combatDone', p: G.active }, ...rest()];
      say('combat ends without damage');
    },
    main() {
      clear(); G.cb = null; G.step = 'precombatMain';
      const p = G.players[G.active];
      G.tasks = p.ai ? [{ t: 'main', p: p.i, n: 0 }, ...rest()] : rest();
      if (!p.ai) G.mine = p.i + 1;
      delete G.atkd; delete G.m2;
      say(`${p.name} is in their main phase again`);
    },
    end() { clear(); G.cb = null; G.tasks = [{ t: 'end', p: G.active }]; say('on to the end step'); },
    turn(a) {
      const p = seat(a.p);
      if (!live(p)) return 'That player is not in the game.';
      clear(); G.cb = null; cleanup();
      G.tasks = [{ t: 'turn', p: p.i }];
      say(`the next turn is ${p.name}'s`);
    },
  };
  // every operation: changes the game or returns why it can't
  const OPS = {
    jump: a => Object.hasOwn(JUMP, a.to) ? JUMP[a.to](a) : 'Unknown step.',
    // ---- the stack
    remove(a) {
      const it = G.stack.find(s => s.id === a.id);
      if (!it) return 'That is no longer on the stack.';
      offStack(it); say(`${card(it.c).n} leaves the stack without effect`);
    },
    resolve(a) {
      const it = G.stack.at(-1);
      if (!it || it.id !== a.id) return 'Only the top of the stack can resolve.';
      if (G.prompts.length || G.players.some(q => !q.ai && q.tr.length)) return 'A choice is still open. Settle it first.';
      say(`${card(it.c).n} resolves now`); resolve();
    },
    // ---- cards
    move(a, w) {
      const i = w.c, n = card(i).n, p = a.p == null ? G.players[i.o] : seat(a.p);
      const Z = { hand: 'hand', gy: 'the graveyard', ex: 'exile', top: 'the top of the library', lib: 'the bottom of the library', cmd: 'the command zone', bf: 'the battlefield' };
      if (!Object.hasOwn(Z, a.z) || !live(p)) return 'That is not possible.';
      say(`${n} → ${Z[a.z]}${a.z === 'bf' ? ` (${p.name}${a.e ? ', entering' : ''})` : ''}`);
      const r = move(i, a.z, a.z === 'bf' ? { c: p.i } : { force: 1 });
      if (a.z === 'bf' && a.e && r) etb(r);
    },
    tap(a, w) { if (w.z !== 'bf') return 'Only on the battlefield.'; w.c.tap = w.c.tap ? 0 : 1; say(`${card(w.c).n} is ${w.c.tap ? 'tapped' : 'untapped'}`); },
    sick(a, w) { if (w.z !== 'bf') return 'Only on the battlefield.'; w.c.sick = w.c.sick ? 0 : 1; say(`${card(w.c).n} ${w.c.sick ? 'has' : 'no longer has'} summoning sickness`); },
    ctr(a, w) {
      if (w.z !== 'bf' || !['p1', 'm1', 'loy', 'lo', 'charge'].includes(a.c) || !int(a.n, -99, 99) || !a.n) return 'That is not possible.';
      if (a.c === 'loy') { if (w.c.loy == null) return 'That card has no loyalty.'; w.c.loy = Math.max(0, w.c.loy + a.n); say(`${card(w.c).n} has ${w.c.loy} loyalty`); return; }
      if (a.n > 0) put(w.c, a.c, a.n); else take(w.c, a.c, Math.min(-a.n, cnt(w.c, a.c)));
      say(`${card(w.c).n} has ${cnt(w.c, a.c)}× ${ctN(a.c)}`);
    },
    pt(a, w) {
      if (w.z !== 'bf' || !card(w.c).cr) return 'That is not a creature on the battlefield.';
      if (a.off) delete w.c.setPT; else if (int(a.x, 0, 999) && int(a.y, 0, 999)) setStats(w.c, a.x, a.y); else return 'Enter power and toughness.';
      say(`${card(w.c).n} is ${pow(w.c)}/${tou(w.c)}`);
    },
    dmg(a, w) { if (w.z !== 'bf' || !int(a.n, -99, 99)) return 'That is not possible.'; w.c.dmg = Math.max(0, (w.c.dmg || 0) + a.n); say(`${card(w.c).n} has ${w.c.dmg} damage`); },
    give(a, w) {
      const p = seat(a.p);
      if (w.z !== 'bf' || !live(p)) return 'That is not possible.';
      w.p.bf.splice(w.p.bf.indexOf(w.c), 1); w.c.c = p.i; w.c.sick = 1; p.bf.push(w.c);
      if (G.cb) uncombat(w.c.id);
      say(`${p.name} controls ${card(w.c).n}`);
    },
    out(a, w) { if (!G.cb || !uncombat(w.c.id)) return 'That card is not in combat.'; say(`${card(w.c).n} is removed from combat`); },
    // ---- players
    life(a, p) { if (!int(a.n, -999, 999) || !a.n) return 'Enter a number.'; p.life += a.n; say(`${p.name} is at ${p.life} life`); if (p.life <= 0) lose(p, '0 life'); },
    draw(a, p) { if (!p.lib.length) return 'The library is empty.'; say(`${p.name} draws a card`); draw(p, 1); },
    disc(a, p) { if (!p.hand.length) return 'The hand is empty.'; const i = pick(p.hand); say(`${p.name} discards ${card(i).n} at random`); move(i, 'gy'); },
    mill(a, p) { if (!p.lib.length) return 'The library is empty.'; say(`${p.name} mills ${card(p.lib[0]).n}`); move(p.lib[0], 'gy', { force: 1 }); },
    shuf(a, p) { if (G.pk) delete G.pk[p.i]; shuffle(p.lib); say(`${p.name}'s library is shuffled`); },
    untap(a, p) { for (const i of p.bf) i.tap = 0; say(`everything of ${p.name} is untapped`); },
    land(a, p) { p.land = (p.land || 0) - 1; say(`${p.name} may play one more land this turn`); },
    mana(a, p) { if (!'WUBRGC'.includes(a.c) || a.c?.length !== 1) return 'Unknown mana.'; p.pool[a.c] = (p.pool[a.c] || 0) + 1; say(`${p.name} gets {${a.c}}`); },
    pm(a, p) {
      if (!['poison', 'energy', 'experience'].includes(a.c) || ![1, -1].includes(a.n)) return 'That is not possible.';
      (p.pm ??= {})[a.c] = Math.max(0, (p.pm[a.c] || 0) + a.n); say(`${p.name} has ${p.pm[a.c]} ${a.c}`);
      if (p.pm.poison >= 10) lose(p, 'poison');
    },
    tok(a, p) {
      const m = String(a.v || '').trim().slice(0, 60).match(/^(.+?)\s+(\d{1,3})\/(\d{1,3})$/), q = int(a.q, 1, 40) ? a.q : 1;
      if (!m) return 'Write a token like "Soldier 1/1".';
      for (let k = 0; k < q; k++) p.bf.push({ id: G.nid++, objectId: nextObject(), o: p.i, c: p.i, sick: 1, cu: { n: m[1], pt: m[2] + '/' + m[3] } });
      say(`${p.name} gets ${q}× ${m[1]} ${m[2]}/${m[3]}`);
    },
    kick(a, p) { say(`${p.name} is out of the game`); lose(p, 'conceded'); },
  };
  const CARD = new Set(['move', 'tap', 'sick', 'ctr', 'pt', 'dmg', 'give', 'out']);
  const PLAYER = new Set(['life', 'draw', 'disc', 'mill', 'shuf', 'untap', 'land', 'mana', 'pm', 'tok', 'kick']);
  function uncombat(id) {
    const at = G.cb.atks.some(x => x.id === id), bl = Object.values(G.cb.bl).some(L => L.includes(id));
    G.cb.atks = G.cb.atks.filter(x => x.id !== id); delete G.cb.bl[id];
    for (const k in G.cb.bl) G.cb.bl[k] = G.cb.bl[k].filter(x => x !== id);
    return at || bl;
  }
  // in tableStep like every command, so a rule question it raises (a commander's zone) is asked and then replayed
  CM.op = a => {
    actor = a.by;
    const e = run(a);
    if (e) throw Object.assign(new Error(e), { refused: e });
  };
  function run(a) {
    let x;
    if (CARD.has(a.k)) { x = where(a.id); if (!x) return 'That card is gone.'; }
    else if (PLAYER.has(a.k)) { x = seat(a.p); if (!live(x)) return 'That player is not in the game.'; }
    return Object.hasOwn(OPS, a.k) ? OPS[a.k](a, x) : 'Unknown operation.';
  }

  // the command of the operator; returns an error text or ''
  function operate(s, a, seats) {
    actor = s;
    if (a.k === 'lead') { // hand the role over, or the host takes it back
      const p = seat(a.p);
      if (s !== lead() && !(s === host && a.p === host)) return 'Only the operator can hand over the role.';
      if (!p || p.ai || a.p === lead()) return 'That is not possible.';
      if (s === a.p) { setLead(s); say('takes the operator role back'); }
      else { say(`hands the operator role to ${p.name}`); setLead(a.p); }
      return '';
    }
    if (a.k === 'sub') {
      const p = seat(a.p);
      if (s !== lead()) return 'Only the operator can name sub-operators.';
      if (!p || p.i === s || a.on && p.ai || !a.on === !G.subs?.includes(p.i)) return 'That is not possible.';
      unsub(p.i);
      if (a.on) (G.subs ??= []).push(p.i);
      say(`${p.name} is ${a.on ? 'now' : 'no longer'} a sub-operator`);
      return '';
    }
    if (!may(s)) return 'Only the operator can do that.';
    if (a.k === 'on') { if (G.op == null) { G.op = lead(); say('operator mode is on'); } return ''; }
    if (G.op == null) return 'Switch on operator mode first.';
    if (a.k === 'kick' && s !== lead()) return 'Only the operator can remove a player.';
    if (a.k === 'off') { say('operator mode is off'); delete G.op; delete G.opPause; return ''; }
    if (a.k === 'back') {
      const old = HIST.pop();
      if (!old) return 'There is no earlier step.';
      // settings and who sits where stay as they are now
      const now = G, keep = ['stops', 'fullPriority', 'mom', 'op', 'opr', 'subs'];
      G = old;
      for (const k of keep) if (now[k] === undefined) delete G[k]; else G[k] = now[k];
      for (const p of G.players) for (const k of ['ai', 'away']) if (now.players[p.i][k] === undefined) delete p[k]; else p[k] = now.players[p.i][k];
      G.opPause = true; // time to look before the game goes on
      say('one step back');
      return '';
    }
    if (G.over) return 'The game is over. Step back to go on.';
    if (a.k === 'pause') { if (a.on) G.opPause = true; else delete G.opPause; say(a.on ? 'the game is paused' : 'the game goes on'); return ''; }
    if (a.k === 'seat') {
      const p = seat(a.p);
      if (!live(p) || G.net.ids[p.i] == null) return 'That is not possible.';
      return a.on ? (seats.away(p.i, 'op') ? '' : 'The computer already plays this seat.') : seats.back(p.i);
    }
    const P = G.prompts[0], held = G.opPause;
    if (a.k === 'force') {
      delete G.opPause; // the seats that may decide are only open while the game runs
      const top = G.stack.at(-1), wait = top && momentOpen(top) ? [G.priority.seat] : openSeats();
      if (held) G.opPause = held;
      if (!wait.includes(a.p)) return 'That player has nothing to decide right now.';
      remember();
      if (P?.t === 'rulePick') { say(`decides for ${G.players[a.p].name}`); return answerRule(P.h, { seq: P.seq, pick: P.fallback }) || ''; }
      delete G.opPause; faceTo(a.p); if (held) G.opPause = held;
      return tableStep(() => { say(`decides for ${G.players[a.p].name}`); delete G.opPause; force(a.p); if (held) G.opPause = held; HU = s; sba(); return ''; }, true, null);
    }
    if (P?.t === 'rulePick') return `${G.players[P.h].name} has an open choice. Decide it for them first.`;
    if (CARD.has(a.k) && !visible(s, a.id)) return 'That card is not visible to you.';
    remember();
    const fault = G.fault, before = structuredClone(G);
    delete G.fault; // a change by hand may have removed what stopped the game
    HU = s;
    let refused = '';
    const e = tableStep(() => {
      const r = run({ ...a, by: s });
      if (r) { refused = r; return ''; }
      sba();
      return '';
    }, true, { name: 'op', args: { ...a, by: s }, actor: s });
    if (refused || e) { HIST.pop(); G = before; if (fault) G.fault = fault; }
    return refused || e || '';
  }
  // the host role is at another seat now; the operator role goes with it unless it was handed to someone (true if something changed)
  function pass(s) {
    if (host === s || !G.players[s]) return false;
    host = s;
    if (G.opr === s) delete G.opr;
    if (G.opr == null) {
      unsub(s);
      if (G.op != null) { G.op = s; actor = s; say('operator mode goes to the new host'); }
    }
    return true;
  }
  // this player has left the table for good
  function gone(s) {
    unsub(s);
    if (G.opr === s) setLead(host);
  }
  const begin = s => { HIST.length = 0; host = s; };
  return { operate, pass, gone, remember, begin, lead, steps: () => HIST.length };
};
