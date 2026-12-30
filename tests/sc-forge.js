// Cards read with the help of Forge scripts (tools/forge.js, src/forge.json, src/forge-hook.js)
const E = require('../src/engine.js');
const { preList } = require('./test-decks.js');
const fs = require('fs');
E.loadDB(fs.readFileSync('cards.txt', 'utf8'));
let ok = 0;
let bad = 0;
const A = (n, c, x = '') => {
  if (c) return ok++;
  bad++;
  console.log('FAIL', n, x);
};
let id = 9e5;
let g, P, Q, R, S4;
const start = (n = 2) => {
  const seat = (name, deck, ai) => ({ name, ai, sm: false, deck: E.parseDeck(preList(deck)) });
  E.newGame([seat('One', 'mish', false), seat('Two', 'rith', true), seat('Three', 'rith', true), seat('Four', 'mish', true)].slice(0, n), { lvl: 0, stop: 'smart', start: 'me' });
  g = E.G;
  g.prompts = [];
  E.advance();
  g.players.forEach(p => Object.assign(p, { bf: [], hand: [], gy: [], tr: [] }));
  g.stack = [];
  [P, Q, R, S4] = g.players;
};
const put = (k, o = 0, x = {}) => {
  const i = { id: id++, k, o, c: o, ...x };
  if (E.find(k).loy != null) i.loy = E.find(k).loy;
  g.players[o].bf.push(i);
  return i;
};
const on = i => !!E.byId(i.id);
const auto = n => !E.find(n).un;
const T = (n, f, seats) => {
  try {
    start(seats);
    f();
  } catch (e) {
    A(n, false, String(e.stack).split('\n').slice(0, 4).join(' | '));
  }
};
// applies the entries of one trigger in order, like one ability on the stack
const run = (k, tr, aim = () => ({}), src = null) => {
  const it = { id: src?.id ?? id++, k, g: id++ };
  for (const f of E.find(k).fx.filter(f => f.tr === tr)) if (!f.cnd || E.cond(f.cnd, P, src, it)) E.apply({ ...f, ...aim(f) }, P, src, undefined, it);
};
const tokens = (p, n) => p.bf.filter(i => i.t != null && E.TOK[i.t].n === n).length;

T('target player draws and loses life', () => {
  const bear = put('Grizzly Bears', 0);
  const mine = P.life;
  run('Cost of Brilliance', 'S', f => (f.a[1] === 'T' ? (f.op === 'P' ? { tg: bear.id } : { tf: 1 }) : {}));
  A('the chosen player draws two', Q.hand.length === 2, Q.hand.length);
  A('and loses the life, not the caster', Q.life === 38 && P.life === mine, [Q.life, P.life].join());
});
T('its controller creates a token', () => {
  const bear = put('Grizzly Bears', 2);
  run('Secure the Scene', 'S', f => (f.op === 'K' ? { tg: bear.id } : {}));
  A('exiled', !on(bear));
  A('its controller has the Soldier', tokens(R, 'Soldier') === 1 && !tokens(P, 'Soldier') && !tokens(Q, 'Soldier'));
}, 4);
T('no token without the exiled permanent', () => {
  const bear = put('Grizzly Bears', 1);
  E.move(E.byId(bear.id), 'gy');
  P.bf.push({ id: id++, k: 'Forest', o: 0, c: 0 });
  run('Secure the Scene', 'S');
  A('no Soldier', !g.players.some(p => tokens(p, 'Soldier')));
});
T('a token that can’t block', () => {
  run('Edgewall Pack', 'e');
  const rat = P.bf.find(i => i.t != null);
  const bear = put('Grizzly Bears', 1);
  const own = put('Grizzly Bears', 0);
  A('one Rat', tokens(P, 'Rat') === 1);
  A('the Rat can’t block, a Bear can', !!rat && !E.canBlock(rat, bear) && E.canBlock(own, bear));
});
T('a step with its own condition', () => {
  run('Hour of Promise', 'S');
  A('no Desert: no Zombies', !tokens(P, 'Zombie'));
  for (let n = 0; n < 3; n++) put('Desert', 0);
  run('Hour of Promise', 'S');
  A('three Deserts: two Zombies', tokens(P, 'Zombie') === 2, tokens(P, 'Zombie'));
});
T('each opponent and their creatures', () => {
  const own = put('Llanowar Elves', 0);
  const L = [1, 2, 3].map(n => put('Llanowar Elves', n));
  const j = put('Jace Beleren', 2);
  run('Goblin Chainwhirler', 'e');
  E.sba();
  A('all three opponents lose 1', [Q, R, S4].every(p => p.life === 39), [Q, R, S4].map(p => p.life).join());
  A('their Elves die, mine stays', L.every(i => !on(i)) && on(own));
  A('their planeswalker loses loyalty', E.byId(j.id)?.loy === 2, E.byId(j.id)?.loy);
}, 4);
T('static bonus in your turn only', () => {
  put('Vibrating Sphere', 0);
  const bear = put('Grizzly Bears', 0);
  g.active = 0;
  A('+2/+0 in my turn', E.pow(bear) === 4 && E.tou(bear) === 2, E.pow(bear) + '/' + E.tou(bear));
  g.active = 1;
  A('-0/-2 in others’ turns', E.pow(bear) === 2 && E.tou(bear) === 0, E.pow(bear) + '/' + E.tou(bear));
});
T('two events in one trigger', () => {
  for (const [n, a, b] of [['Mephitic Draught', 'e', 'dS'], ['Drownyard Lurker', 'cs', 'y']]) A(n, [a, b].every(t => E.find(n).fx.some(f => f.tr === t)));
  A('Archon of Redemption: itself and other fliers', E.find('Archon of Redemption').fx.some(f => f.tr === 'n' && f.flt === 'fly.Creature'));
});
A('Fires of Victory: the damage does not depend on the kicker', auto('Fires of Victory') && E.find('Fires of Victory').fx.some(f => f.op === 'K' && !f.cnd));
A('Metallurgic Summonings: exiles itself and returns every instant and sorcery', auto('Metallurgic Summonings') && E.find('Metallurgic Summonings').fx.some(f => f.op === 'h' && f.a[0] === 'all' && /\|E/.test(f.tr + '|' + (f.pay || '') + (f.x || ''))));
A('Addendum: only in the main phase', E.find("Sentinel's Mark").fx.some(f => f.op === 'b' && f.cnd === 'mp'));
A('Sneaky Homunculus: both directions', auto('Sneaky Homunculus') && ['Creature.pw2,S', 'S,Creature.pw2'].every(a => E.find('Sneaky Homunculus').fx.some(f => f.op === 'nbk' && f.a.join() === a)));
A('Pyrophobia: only Cowards', auto('Pyrophobia') && E.find('Pyrophobia').fx.some(f => f.op === 'nbA' && f.a[1] === 'Coward'));
// sentences of which the engine or the translator covers only a part
for (const n of ['Charismatic Conqueror', 'Catacomb Dragon', 'Lo and Li, Twin Tutors', 'God-Eternal Kefnet', 'Giggling Skitterspike', 'Simic Manipulator', 'Whiplash, Vengeful Engineer']) A(n + ' still asks', !auto(n));
// "Exile ~" as an activation cost is read since the white-blue creature lane
T('Metallurgic Summonings: Construct as big as the spell, return from the graveyard for six artifacts', () => {
  const src = put('Metallurgic Summonings', 0);
  const fx = E.find('Metallurgic Summonings').fx;
  const back = fx.find(f => f.op === 'h');
  A('automatic', auto('Metallurgic Summonings'));
  for (let n = 0; n < 5; n++) put('Sol Ring', 0);
  A('five artifacts are not enough', !E.cond(back.cnd, P, src, {}));
  put('Sol Ring', 0);
  A('six artifacts are', E.cond(back.cnd, P, src, {}));
});
// amass puts counters on the Army you have since request 38; the text reader reads it
A('Dreadhorde Invasion amasses (amass,1,Zombie)', auto('Dreadhorde Invasion') && E.find('Dreadhorde Invasion').fx.some(f => f.op === 'amass'));
// found by playing the same cards in Forge: computed token sizes, "one or more colors"
for (const n of ['Reach of Shadows', 'Ugin\'s Construct']) A(n + ' takes only something colored', auto(n) && E.find(n).fx.some(f => f.a.some(x => /^nonColorless/.test(x))));
A('Barad-dûr: amass Orcs X puts X counters (amass,x,Orc), no computed token size', auto('Barad-dûr') && E.find('Barad-dûr').fx.some(f => f.op === 'amass' && f.a[0] === 'x'));
A('no automatic card makes a token whose computed size it does not name', !E.NAMES.some(n => auto(n) && E.find(n).fx.some(f => f.op === 'O' && f.a[4] !== 'size' && /[a-z*]/i.test(E.TOK[+f.a[1]]?.p || '') && !E.TOK[+f.a[1]].fx.some(x => x.tr === 'N' && x.op === 'p'))));
T('tapped artifacts and creatures only', () => {
  const src = put('Aang and Katara', 0);
  put('Grizzly Bears', 0);
  put('Grizzly Bears', 0, { tap: 1 });
  put('Sol Ring', 0, { tap: 1 });
  put('Sol Ring', 0);
  run('Aang and Katara', 'e', undefined, src);
  A('two Allies', tokens(P, 'Ally') === 2, tokens(P, 'Ally'));
});
A('Nether Traitor: another creature, for one black mana', E.find('Nether Traitor').fx.some(f => f.cnd.split('&').includes('oth') && f.pay === 'B|'), JSON.stringify(E.find('Nether Traitor').fx));
// "… equal to the number of Mountains you control" says nothing about the target
for (const n of ['Skred', 'Spitting Earth', 'Mob Justice']) A(n + ' can hit an opponent’s side', E.find(n).fx.filter(f => f.op === 'K').every(f => f.a[5] !== 'Y'), JSON.stringify(E.find(n).fx));
A('Volley Veteran: a creature an opponent controls', E.find('Volley Veteran').fx[0].a[5] === 'O');
A('Dogpile: any target', !E.find('Dogpile').fx[0].a[4]);
A('Micromancer keeps the mana value', E.find('Micromancer').fx[0].a[2] === 'eq1.Instant/eq1.Sorcery', JSON.stringify(E.find('Micromancer').fx));

// translated cards are automatic only in the state that passed the comparison with Forge
{
  // forge-checked.json: Forge could play these only in part, every sentence was compared with the text by hand
  const passed = { ...JSON.parse(fs.readFileSync('forge-passed.json', 'utf8')), ...JSON.parse(fs.readFileSync('forge-checked.json', 'utf8')) };
  const names = Object.keys(JSON.parse(fs.readFileSync('forge.json', 'utf8')));
  const open = new Set(fs.readFileSync('cards.txt', 'utf8').split('\n===\n')[0].split('\n').map(l => l.split('\t')).filter(f => f[9]).map(f => f[0].replace(/^>/, '')));
  // a translation only of sentences the text reader reads itself is not used: amass (request 38), the Ring tempts you (request 33), target player draws and loses life, ~ gets ±N/±N for each card in your hand
  const F = JSON.parse(fs.readFileSync('forge.json', 'utf8')), onlyAmass = n => { const k = Object.values(F[n]).flatMap(v => Object.keys(v || {})); return k.length && k.every(x => /^amass |^the ring tempts you$|^target (?:player|opponent) draws \w+ cards? and loses \w+ life$|^~ gets [+-]\d+\/[+-]\d+ for each card in your hand$/.test(x)); };
  // more generally: when the text reader alone reads every sentence of the card, merge.js never uses the translation
  const vm = require('vm'), ctx = vm.createContext({ console, performance }), ORA = JSON.parse(fs.readFileSync('ora.json', 'utf8'));
  vm.runInContext(fs.readFileSync('engine.js', 'utf8').split('if(typeof module')[0] + fs.readFileSync('learn.js', 'utf8') + ';globalThis.X={learn,loadDB,find};', ctx);
  ctx.X.loadDB(fs.readFileSync('cards.txt', 'utf8'));
  const readsAlone = n => { const c = ctx.X.find(n), o = ORA[n]; if (!c || !o) return false; return !ctx.X.learn({ n, cost: c.cost || '', t: c.t || '', pt: c.p != null ? c.p + '/' + c.q : '', o: o[0] }).un.length; };
  // hand-checked rules win over the translation, so merge.js doesn't use it for those cards either
  const hand = new Set([...fs.readFileSync('rules.js', 'utf8').matchAll(/^\s*("(?:[^"\\]|\\.)+"):/gm)].map(m => JSON.parse(m[1])));
  const early = names.filter(n => passed[n] == null && !open.has(n) && !hand.has(n) && !onlyAmass(n) && !readsAlone(n));
  A('no translated card without a passed comparison', !early.length, early.slice(0, 5).join());
}
// often played cards read by the text reader
T('its controller searches', () => {
  A('data', E.find('Ghost Quarter').fx.some(f => f.op === 'R' && f.a[4] === 'Z') && E.find('Krosan Verge').fx.filter(f => f.op === 'R').map(f => f.a[2]).join() === 'Forest,Plains');
});
T('mana for the sacrificed artifact', () => {
  const x = E.find('Priest of Yawgmoth').fx.find(f => f.op === 'M');
  P.pool = {};
  E.apply(x, P, put('Priest of Yawgmoth', 0), undefined, { sac: { p: 0, q: 0, mv: 3 } });
  A('three black mana', JSON.stringify(P.pool).includes('3'), JSON.stringify(P.pool));
});
T('an additional land this turn', () => {
  P.land = 1;
  run('Explore', 'S');
  A('one more land', P.land === 0 && P.hand.length === 1, P.land);
});
T('indestructible for all permanents', () => {
  const ring = put('Sol Ring', 0);
  run('Heroic Intervention', 'S');
  A('Sol Ring is indestructible and hexproof', E.has(ring, 'I') && E.has(ring, 'X'));
});
// the second round of often played cards: conditions on the mana spent, vehicles, taxes
const lands = (k, n) => Array.from({ length: n }, () => put(k, 0));
const castNow = k => {
  const i = { id: id++, k, o: 0, c: 0 };
  g.phase = 'main1';
  P.hand.push(i);
  E.cast(P, i, { pay: E.canCast(P, i), x: 0 });
  for (let n = 0; n < 9 && (g.stack.length || P.tr.length); n++) {
    while (P.tr.length) {
      const x = P.tr.shift();
      if (!x.f.cnd || E.cond(x.f.cnd.replace(/^>/, ''), P, x.src, x.it)) E.apply(x.f, P, x.src, x.f.tg ?? undefined, x.it);
    }
    if (g.stack.length) E.resolve();
  }
  return i;
};
T('sacrificed unless blue mana was spent', () => {
  lands('Plains', 3);
  P.life = 20;
  const a = castNow('Azorius Herald');
  A('white mana only: sacrificed', !P.bf.some(i => i.k === 'Azorius Herald'), P.bf.map(i => i.k).join());
  start();
  lands('Plains', 2);
  lands('Island', 1);
  castNow('Azorius Herald');
  A('with blue mana it stays', P.bf.some(i => i.k === 'Azorius Herald'));
});
T('adamant', () => {
  lands('Plains', 4);
  put('Serra Angel', 0);
  const l = P.life;
  castNow('Rally for the Throne');
  A('three white mana: 3 life for 3 creatures', P.life === l + 3, P.life - l);
  start();
  lands('Mountain', 2);
  lands('Plains', 1);
  const l2 = P.life;
  castNow('Rally for the Throne');
  A('one white mana: no life', P.life === l2 && tokens(P, 'Human') === 2, P.life - l2);
});
T('untap the number the text names', () => {
  for (const n of ['Argothian Elder', 'Ley Weaver']) A(n, E.find(n).fx.some(f => f.op === 'ut' && f.a[1] === '2'), JSON.stringify(E.find(n).fx));
});
T("can't block creatures with power 2 or greater", () => {
  const orc = put('Ironclaw Orcs', 0);
  A('not a Serra Angel sized attacker', !E.canBlock(orc, put('Hill Giant', 1)));
  A('a 1/1 yes', E.canBlock(orc, put('Mons\'s Goblin Raiders', 1)));
});
T('another creature leaves the battlefield: one counter', () => {
  A('one trigger only', ['Ninth Bridge Patrol', 'Flaming Fist Officer'].every(n => E.find(n).fx.filter(f => f.op === 'P').length === 1));
});
T('its own "becomes tapped" trigger with "tap it" (request 54)', () => {
  A('Immersturm Predator', auto('Immersturm Predator') && auto('Iron-Shield Elf'));
});
A('a land tapped for mana starts its "becomes tapped" trigger', ['Pooling Venom', 'Chronic Flooding'].every(auto));
// engine requests 27 to 53
T('amass makes an Army of the named type', () => {
  run('Lazotep Reaver', 'e');
  const army = P.bf.find(i => i.t != null);
  A('one Army with one counter', army && /Army/.test(E.card(army).t) && E.pow(army) === 1, JSON.stringify(P.bf));
});
T('another target leaves out the source', () => {
  const clue = put('Kelpie Guide', 0);
  const f = E.find('Kelpie Guide').fx.find(f => f.op === 'ut');
  A('filter says another', /oth/.test(f.a[0]) && /mine/.test(f.a[0]), JSON.stringify(f));
  A('source stays on', on(clue));
});
T('random discard', () => {
  Q.hand = P.library?.splice(0, 0) || [];
  A('both players of the text', E.find('Hymn to Tourach').fx.some(f => f.op === 'Q' && f.a[0] === '2' && f.a[1] === 'T' && f.a[2] === 'r') && E.find('Desperate Ravings').fx.some(f => f.op === 'Q' && f.a[1] === 'Y' && f.a[2] === 'r'));
});
T('a token whose size is counted', () => {
  for (let i = 0; i < 3; i++) put('Forest', 0);
  put('Grizzly Bears', 0);
  run('Miming Slime', 'S');
  const ooze = P.bf.find(i => i.t != null);
  A('as big as the greatest power', ooze && E.pow(ooze) === 2 && E.tou(ooze) === 2, ooze && E.pow(ooze));
});
T('"can\'t be blocked" keeps the filter of its target', () => {
  for (const n of ['Goblin Tunneler', 'Clammy Prowler', 'Passenger Ferry', "Bessie, the Doctor's Roadster"]) {
    const f = E.find(n).fx.find(f => f.op === 'p');
    A(n, auto(n) && f && !f.a[3] && !!f.a[4], JSON.stringify(f));
  }
});
A('activation limits', ['Fire-Belly Changeling', 'Hazard of the Dunes', 'Aerial Doombot'].every(n => auto(n) && E.find(n).fx.some(f => f.op === 'limit')));
A('Relic Crush destroys up to two', auto('Relic Crush'));
// Embrose's own side is complete, but the card asks because of its front face Shaile
A('Embrose, Dean of Shadow asks', !auto('Embrose, Dean of Shadow'));
A('Burning Cloak: "that creature" is the target chosen before (behavior in sc-learning-54.js)', auto('Burning Cloak'));
// a translation answers only for exactly the text it was made from
{
  const vm = require('vm');
  const read = f => fs.readFileSync(f, 'utf8');
  const ctx = vm.createContext({ console, performance });
  vm.runInContext(read('engine.js').split('if(typeof module')[0] + read('learn.js') + ';globalThis.X={loadDB,learn};', ctx);
  ctx.X.loadDB(read('raw.txt'));
  const hook = require('../src/forge-hook.js').install(ctx);
  const card = { n: 'Mephitic Draught', cost: '1B', t: 'Artifact', pt: '' };
  const o = 'When Mephitic Draught enters or is put into a graveyard from the battlefield, you draw a card and you lose 1 life.';
  const entry = JSON.parse(read('forge.json'))[card.n];
  A('unread without the translation', ctx.X.learn({ ...card, o }).un.length === 1);
  hook.use(entry);
  A('read with it', !ctx.X.learn({ ...card, o }).un.length);
  A('a changed text asks again', ctx.X.learn({ ...card, o: o.replace('enters or is', 'leaves or is') }).un.length === 1);
  A('an unknown second sentence asks', ctx.X.learn({ ...card, o: o + '\\nWhenever you frobnicate, draw a card.' }).un.length === 1);
  hook.use(null);
}
T('hideaway: the exiled card is played for free once the condition holds', () => {
  const bridge = put('Mosswort Bridge');
  const hidden = { id: id++, k: 'Shivan Dragon', o: 0, av: bridge.id, fdx: 0 };
  P.ex = [hidden];
  const f = E.find('Mosswort Bridge').fx.find(f => f.op === 'hw');
  put('Hill Giant');
  A('power 3 is not enough', !E.cond(f.cnd, P, bridge, {}));
  put('Shivan Dragon');
  put('Grizzly Bears');
  A('total power 10 is enough', E.cond(f.cnd, P, bridge, {}));
});
A('token entry history enables the learned conditions', ['Idol of Oblivion', 'Armory Mice', 'Gargoyle Flock', 'Bennie Bracks, Zoologist'].every(n => auto(n)) && auto('Groundswell') && auto('Oath of Liliana'));
T('Eldrazi Displacer returns the target tapped under its owner', () => {
  const src = put('Eldrazi Displacer');
  const bear = put('Grizzly Bears', 1);
  const tr = E.find('Eldrazi Displacer').fx[0].tr;
  run('Eldrazi Displacer', tr, f => (f.op === 'K' ? { tg: bear.id } : {}), src);
  const back = Q.bf.find(i => i.k === 'Grizzly Bears');
  A('back and tapped', back && back.tap === 1 && !P.bf.some(i => i.k === 'Grizzly Bears'), JSON.stringify(back));
});
T('Condemn: the owner library, its controller gains the toughness', () => {
  const b = put('Hill Giant', 1);
  const life = Q.life;
  run('Condemn', 'S', f => (f.op === 'K' ? { tg: b.id } : {}));
  A('on the bottom', !on(b) && Q.lib.at(-1).k === 'Hill Giant', Q.lib.at(-1)?.k);
  A('three life for its controller', Q.life === life + 3 && P.life === 40, [Q.life, P.life].join());
});
T('a hole in the data is filled from the text', () => {
  const b = put('Hill Giant', 1);
  run('Death Mutation', 'S', f => (f.op === 'K' ? { tg: b.id } : {}));
  A('one Saproling for each mana value', tokens(P, 'Saproling') === 4, tokens(P, 'Saproling'));
  const a = put('Hill Giant');
  run('Nantuko Mentor', E.find('Nantuko Mentor').fx[0].tr, () => ({ tg: a.id }));
  A('+X/+X from its own power', E.pow(a) === 6 && E.tou(a) === 6, [E.pow(a), E.tou(a)].join());
});

console.log(`${ok} ok, ${bad} failed`);
if (bad) process.exitCode = 1;
