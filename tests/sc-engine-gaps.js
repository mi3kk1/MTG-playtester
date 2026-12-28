// Engine findings E2 to E11 of the card review: protection and attachments, own sacrifices, whole graveyards, Aura restrictions,
// "becomes the target", copying a spell. The person's choices at the table: tests/server/engine-gaps.test.mjs. Run from src after the build.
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
const sba = () => {
  E.sba();
  flush();
};
const onBf = i => !!E.byId(i.id);
const inGy = (i, s = p) => s.gy.some(x => x.k === i.k);

// E2: protection from the attachment's quality takes it off (CR 702.16c-d)
T('protection drops Auras and Equipment', (w, ai) => {
  const bear = put('Grizzly Bears');
  const pac = on('Pacifism', bear, q);
  const boot = on('Swiftfoot Boots', bear);
  A('attached' + w, pac.at === bear.id && boot.at === bear.id);
  (bear.gx ??= []).push('N:pr2,White');
  sba();
  A('white Aura goes to the graveyard' + w, !onBf(pac) && inGy(pac, q));
  A('colorless Equipment stays' + w, E.byId(boot.id)?.at === bear.id);
  (bear.gx ??= []).push('N:pr2,Artifact');
  sba();
  A('Equipment comes off and stays on the battlefield' + w, onBf(boot) && E.byId(boot.id).at == null);
  E.attach(E.byId(boot.id), bear);
  A("can't be attached again" + w, E.byId(boot.id).at == null);
  void ai;
});
T('other colors stay', w => {
  const bear = put('Grizzly Bears');
  const rancor = on('Rancor', bear);
  (bear.gx ??= []).push('N:pr2,White');
  sba();
  A('green Aura stays' + w, onBf(rancor));
});
T("This effect doesn't remove …", w => {
  const bear = put('Grizzly Bears');
  const holy = on('Holy Strength', bear);
  const ward = on('White Ward', bear);
  sba();
  A('White Ward stays, the other white Aura falls off' + w, onBf(ward) && !onBf(holy));
  const giant = put('Hill Giant');
  const a = on('Holy Strength', giant);
  const spectra = on('Spectra Ward', giant);
  sba();
  A('Spectra Ward removes no Aura' + w, onBf(spectra) && onBf(a));
});
T('a computer does not pay to equip a protected creature', w => {
  const x = put('White Knight');
  const boot = put('Swiftfoot Boots');
  lands('Wastes', 4);
  (x.gx ??= []).push('N:pr2,Artifact');
  for (let n = 0; n < 5; n++) E.aiAct(p);
  A('protected: not attached' + w, E.byId(boot.id).at == null && !p.bf.some(i => i.tap));
  delete x.gx;
  for (let n = 0; n < 5; n++) E.aiAct(p);
  A('unprotected: attached' + w, E.byId(boot.id).at === x.id);
}, [true]);

// E4: the sacrificed permanent sees its own sacrifice, "another" doesn't
T('own sacrifice counts', w => {
  const k = put('Korvold, Fae-Cursed King');
  put('Island', p, 'lib');
  const n = p.hand.length;
  E.sacr(k);
  flush();
  A('Korvold draws for itself' + w, p.hand.length === n + 1, p.hand.length);
  const m = put('Mazirek, Kraul Death Priest');
  const bear = put('Grizzly Bears');
  E.sacr(m);
  flush();
  A('Mazirek: another' + w, !E.byId(bear.id).p1);
  const b = put('Mortician Beetle', q);
  E.sacr(put('Hill Giant'));
  flush();
  A("an opponent's Beetle still sees it once" + w, E.byId(b.id).p1 === 1, E.byId(b.id).p1);
});
T('another still sees others', w => {
  const g1 = put('Gixian Infiltrator');
  E.sacr(put('Grizzly Bears'));
  flush();
  A('Gixian Infiltrator' + w, E.byId(g1.id).p1 === 1);
});

// E7: a whole graveyard into exile is "cards leave your graveyard"
T('exiling a graveyard', w => {
  const s = put('Sela, Tal Shiar Paradox', q);
  for (const k of ['Forest', 'Grizzly Bears', 'Hill Giant']) put(k, q, 'gy');
  put('Island', r, 'gy');
  const n = q.bf.length;
  E.queue(p, put("Tormod's Crypt"), [{ ...E.parseFx('e:G,P'), tf: q.i }]);
  flush();
  A('three cards in exile, the other graveyard stays' + w, q.gy.length === 0 && q.ex.length === 3 && r.gy.length === 1, q.ex.length);
  A('one token for one or more cards' + w, q.bf.length === n + 1, q.bf.length - n);
  void s;
});

// E11: an Aura's restriction
T('restrictions while attached', w => {
  const bear = put('Grizzly Bears');
  const roots = on('Roots', bear, q);
  const threads = on('Threads of Disloyalty', bear, q);
  sba();
  A('legal hosts' + w, onBf(roots) && onBf(threads));
  bear.kw = 'F';
  sba();
  A('without flying' + w, !onBf(roots) && onBf(threads));
  const angel = put('Serra Angel');
  const t2 = put('Threads of Disloyalty', q);
  E.attach(t2, angel);
  A('mana value 2 or less' + w, !onBf(t2) && inGy(t2, q));
});
T('creature you control follows the controller', w => {
  const bear = put('Grizzly Bears');
  const own = on('Accelerated Evolution', bear);
  sba();
  A('own creature' + w, onBf(own));
  p.bf = p.bf.filter(i => i !== bear);
  bear.c = q.i;
  q.bf.push(bear);
  sba();
  A('falls off when an opponent takes the creature' + w, !onBf(own));
});
T('Daybreak Coronet needs another Aura', w => {
  const bear = put('Grizzly Bears');
  const rancor = on('Rancor', bear);
  const crown = on('Daybreak Coronet', bear);
  sba();
  A('with Rancor' + w, onBf(crown));
  E.move(E.byId(rancor.id), 'gy');
  sba();
  A('its own presence is not enough' + w, !onBf(crown));
});
T('a computer picks only legal hosts', w => {
  const host = (k, s = p) => E.auraHost(s, { id: g.nid++, k, o: s.i, c: s.i });
  put('Serra Angel', q);
  A("Threads: no creature with mana value 2 or less" + w, !host('Threads of Disloyalty'));
  const bear = put('Grizzly Bears', q);
  A('Threads: the small one' + w, host('Threads of Disloyalty')?.id === bear.id);
  put('Plains');
  A('Utopia Sprawl needs a Forest' + w, !host('Utopia Sprawl'));
  const f = put('Forest');
  A('Utopia Sprawl' + w, host('Utopia Sprawl')?.id === f.id);
  put('Hill Giant');
  A("Betrayal goes on an opponent's creature" + w, host('Betrayal')?.c === q.i);
}, [true]);
T('an ordinary Aura is unchanged', w => {
  const bear = put('Grizzly Bears');
  const pac = on('Pacifism', bear, q);
  sba();
  A('Pacifism stays' + w, onBf(pac));
});

// E3: "becomes the target of a spell or ability an opponent controls"
T('Battle Mammoth and abilities', w => {
  put('Battle Mammoth');
  const bear = put('Grizzly Bears');
  const shambler = put('Swarm Shambler');
  Object.assign(shambler, { p1: 1 });
  for (let k = 0; k < 5; k++) put('Island', p, 'lib');
  const n = p.hand.length;
  E.queue(q, put('Prodigal Pyromancer', q), [{ ...E.parseFx('e:K,c,x,1,'), tg: bear.id }]);
  flush();
  A("an opponent's ability" + w, p.hand.length === n + 1, p.hand.length - n);
  const own = put('Hill Giant');
  E.queue(p, put('Prodigal Pyromancer'), [{ ...E.parseFx('e:K,c,x,1,'), tg: own.id }]);
  flush();
  A('not your own ability' + w, p.hand.length === n + 1, p.hand.length - n);
  const bf = p.bf.length;
  E.queue(q, put('Prodigal Pyromancer', q), [{ ...E.parseFx('e:t,c,'), tg: shambler.id }]);
  flush();
  A('Swarm Shambler only sees spells' + w, p.bf.length === bf, p.bf.length - bf);
}, [true]);

// E6 for the computer: card type and side
T('one card from a graveyard', w => {
  put('Grizzly Bears', p, 'gy');
  const land = put('Forest', q, 'gy');
  const m = put('Conversion Chamber');
  const fx = E.find('Conversion Chamber').fx.find(f => f.op === 'G');
  E.queue(p, m, [{ ...fx }]);
  flush();
  A('no artifact card, nothing exiled' + w, q.gy.length === 1 && p.gy.length === 1);
  const sol = put('Sol Ring', q, 'gy');
  E.queue(p, m, [{ ...fx }]);
  flush();
  A('the artifact card' + w, !q.gy.includes(sol) && q.gy.includes(land));
}, [true]);

// the text rules themselves
const word = n => JSON.stringify(E.find(n).fx.map(f => [f.tr, f.op, ...f.a]));
A('Enchant creature you control', E.find('Accelerated Evolution').fx.find(f => f.op === 'K').a[5] === 'Y');
A('plain Enchant creature has no filter', !E.find('Pacifism').fx.find(f => f.op === 'K').a[4]);
A('Hunter of Eyeblights', /"P","1","T","","","","O"/.test(word('Hunter of Eyeblights')), word('Hunter of Eyeblights'));
A('Mirkwood: you control', !/"A"/.test(word('Mirkwood')), word('Mirkwood'));
A('Korvold has no "another"', !E.find('Korvold, Fae-Cursed King').fx.some(f => f.tr === 'X' && f.cnd));
A('Forge Boss keeps "once each turn"', E.find('Forge Boss').fx.find(f => f.tr === 'X').cnd === 'oth&o1');

console.log(`${ok} ok, ${bad} bad`);
if (bad) process.exit(1);
