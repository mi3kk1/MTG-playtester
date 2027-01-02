// The game on the server: hidden information in the views, commands only from the seat that decides, a whole game
// between two humans and a computer opponent played through commands alone.
import { test, expect } from 'bun:test';
import { makeHost, unknownCards } from '../../server/game.mjs';
import decks from '../test-decks.js';

const deck = k => ({ text: decks.preList(k) });
const table = (lvl = 0) => {
  const H = makeHost();
  H.start({ code: 'TEST23', opts: { lvl }, players: [{ id: 'a', name: 'Ann', deck: deck('zul') }, { id: 'b', name: 'Ben', deck: deck('krenko') }, { id: null, name: 'Tal', ai: true, deck: deck('talrand') }] });
  return H;
};
// every card id a view shows (hidden cards have negative ids)
const ids = g => new Set([...g.players.flatMap(p => ['lib', 'hand', 'bf', 'gy', 'ex', 'cmd'].flatMap(z => p[z].map(i => i.id))), ...g.stack.map(s => s.c?.id)].filter(x => x > 0));
// nothing secret in a seat's view: no card of another hand, no library card beyond what that seat may see
function secretsOk(H, seat) {
  const G = H.G, v = H.view(seat), seen = ids(v), txt = JSON.stringify(v);
  for (const q of G.players) {
    if (q.i !== seat) for (const i of [...q.hand, ...q.lib]) if (seen.has(i.id)) return `seat ${seat} sees card ${i.id} of ${q.name}'s ${q.hand.includes(i) ? 'hand' : 'library'}`;
    if (q.i !== seat && v.players[q.i].hand.some(i => i.k !== 'Face-down card')) return 'a hand card name is visible';
  }
  const me = G.players[seat], pk = G.pk?.[seat], open = new Set(pk === 'all' ? me.lib.map(i => i.id) : me.lib.slice(0, typeof pk === 'number' ? pk : 0).map(i => i.id));
  if (me.tr[0]?.f.op === 'fof') for (const i of me.lib.slice(0, +me.tr[0].f.a[0] || 5)) open.add(i.id);
  for (const i of me.lib.slice(0, 1)) open.add(i.id); // play-from-top effects
  for (const i of me.lib) if (seen.has(i.id) && !open.has(i.id)) return `seat ${seat} sees its own library card ${i.id}`;
  if (pk === 'all' && v.players[seat].lib.map(i => i.id).join() === me.lib.map(i => i.id).join() && me.lib.length > 5) return 'library order is visible while searching';
  return '';
}

test('views hide other hands and every library', () => {
  const H = table();
  for (const s of [0, 1, 2]) expect(secretsOk(H, s)).toBe('');
  const v = H.view(0);
  expect(v.players[1].hand.length).toBe(7);
  expect(v.players[1].hand.every(i => i.k === 'Face-down card' && i.id < 0)).toBe(true);
  expect(v.players[0].hand.every(i => i.k !== 'Face-down card')).toBe(true);
  expect(v.players.every(p => p.lib.every(i => i.k === 'Face-down card'))).toBe(true);
  expect(v.players[0].lib.length).toBe(H.G.players[0].lib.length);
});

test('only the deciding seat may act, and only on cards it can see', () => {
  const H = table();
  expect(H.open()).toEqual([0, 1]); // everyone chooses an opening hand at the same time
  expect(H.act(0, 'nonsense', {})).toMatch(/Unknown/);
  H.view(0);
  const hidden = H.G.players[1].hand[0].id;
  expect(H.act(0, 'mv', { id: hidden, z: 'gy' })).toMatch(/not visible/);
  expect(H.G.players[1].hand.some(i => i.id === hidden)).toBe(true);
  expect(H.act(0, 'keep', {})).toBe('');
  H.drive();
  expect(H.owner()).toBe(1);
  expect(H.act(0, 'keep', {})).toMatch(/not your decision/);
  expect(H.act(1, 'keep', {})).toBe('');
  H.drive();
});

test('looking at your own library shows the cards but not their order, and is logged', () => {
  const H = table();
  H.act(0, 'keep', {}); H.drive(); H.act(1, 'keep', {}); H.drive();
  const seat = H.owner();
  H.view(seat);
  H.G.op = seat; // tools by hand need operator mode
  // the library stays closed until a card effect is handled by hand this turn
  const order = H.G.players[seat].lib.map(i => i.id).join();
  expect(H.act(seat, 'peek', { n: 'all' })).toBe('');
  expect(H.view(seat).players[seat].lib.every(i => i.k === 'Face-down card')).toBe(true);
  expect(H.act(seat, 'shuf', {})).toBe('');
  expect(H.G.players[seat].lib.map(i => i.id).join()).toBe(order);
  H.G.players[seat].manT = H.G.turns;
  expect(H.act(seat, 'peek', { n: 'all' })).toBe('');
  expect(secretsOk(H, seat)).toBe('');
  const v = H.view(seat), real = H.G.players[seat].lib;
  expect(v.players[seat].lib.every(i => i.k !== 'Face-down card')).toBe(true);
  expect(v.players[seat].lib.map(i => i.k).join('|')).toBe([...real].map(i => i.k).sort((a, b) => a.localeCompare(b)).join('|'));
  expect(H.G.log.at(-1).s).toMatch(/looks through/);
  for (const s of [0, 1, 2]) if (s !== seat) expect(secretsOk(H, s)).toBe('');
  expect(H.act(seat, 'shuf', { q: 1 })).toBe('');
  expect(H.view(seat).players[seat].lib.every(i => i.k === 'Face-down card')).toBe(true);
});

// a simple player for the humans: keeps, plays a land and the cheapest spells it can, attacks with nothing, passes
function decide(H, s) {
  const G = H.G, p = G.players[s], P = G.prompts[0];
  H.view(s);
  if (P && (P.h ?? 0) === s && !(P.t === 'block' && G.stack.length)) {
    if (P.t === 'rulePick') return ['rulePick', { seq: P.seq, pick: 0 }];
    if (P.t === 'legend') return ['legend', { id: P.ids[0] }];
    if (P.t === 'mull') return ['keep', {}];
    if (P.t === 'block') return ['blk', { bl: {} }];
    if (['disc', 'bottom', 'top'].includes(P.t)) return ['picked', { ids: p.hand.slice(0, P.n).map(i => i.id) }];
    if (P.t === 'sac' || P.t === 'keep') { G.op = 0; return ['skip', {}]; } // needs operator mode
    if (P.t === 'tax' || P.t === 'w2') return [P.t === 'tax' ? 'taxno' : 'w2', { b: 0 }];
    if (P.t === 'due' || P.t === 'shock') return ['dueno', {}];
    if (P.t === 'bra') return ['braok', {}];
    return ['skip', {}];
  }
  if (p.tr.length) return ['trdrop', { t: p.tr[0].id }];
  if (!G.stack.length && G.tasks[0]?.t === 'stp' && G.tasks[0].w?.[0] === s) return ['pass', {}]; // a stop, e.g. after attackers are declared
  const it = G.stack.at(-1);
  if (it && !it.ok) return ['ok', {}];
  if (G.mine === s + 1) {
    const land = p.hand.find(i => H.card(i).land);
    if (land && p.land < 1) return ['land', { id: land.id }];
    return ['end', {}];
  }
  return ['skip', {}];
}

test('a whole game between two humans and the computer, through commands only', () => {
  const H = table(0);
  let n = 0, err = '';
  for (; n < 3000 && !H.over; n++) {
    H.drive();
    const s = H.owner();
    if (s == null) continue;
    for (const k of [0, 1, 2]) { const e = secretsOk(H, k); if (e) { err = e; break; } }
    if (err) break;
    const [c, a] = decide(H, s), e = H.act(s, c, a);
    if (e) { err = `${c}: ${e}`; break; }
    if (H.G.round > 12) { H.leave(0); H.leave(1); }
  }
  expect(err).toBe('');
  expect(H.G.round).toBeGreaterThan(2);
}, 60_000);

test('a game in its own worker sends every seat its view and takes commands', async () => {
  const { createGame } = await import('../../server/game.mjs');
  const got = [];
  let wake = () => {};
  const g = createGame({ pace: 0, onViews: m => { got.push(m); wake(); }, onError: m => { got.push({ err: m }); wake(); } });
  const next = () => new Promise(r => { wake = r; setTimeout(r, 20_000); });
  try {
    g.start({ code: 'WORKER', opts: { lvl: 0 }, players: [{ id: 'a', name: 'Ann', deck: deck('zul') }, { id: null, name: 'Tal', ai: true, deck: deck('talrand') }] });
    await next();
    expect(got[0].views.length).toBe(2);
    const v0 = JSON.parse(got[0].views[0]);
    expect(v0.players[1].hand.every(i => i.k === 'Face-down card')).toBe(true);
    const choice={decisionId:v0.decisionId};
    expect(Number.isSafeInteger(choice.decisionId)).toBe(true);
    g.act(0, 'keep', choice);
    await next();
    expect(got.at(-1).seq).toBe(2);
    expect(JSON.parse(got.at(-1).views[0]).players[0].hand.length).toBeGreaterThanOrEqual(7);
    g.act(0, 'keep', choice);
    await next();
    expect(got.some(m=>m.err?.msg==='This decision has closed.')).toBe(true);
  } finally { g.stop(); }
}, 30_000);

test('face-down creatures show only to their controller', () => {
  const H = table();
  const G = H.G, a = G.players[0], c = a.hand[0];
  a.hand.splice(0, 1); c.k = 'Abzan Guide'; c.vr = 'fd'; c.c = 0; a.bf.push(c);
  const it = a.hand[0]; a.hand.splice(0, 1); it.k = 'Abomination of Gudul';
  G.stack.push({ id: 900, p: 0, c: { id: it.id, k: it.k, o: 0, c: 0, vr: 'fd' }, x: 0, from: 'hand', g: 900 });
  const mine = H.view(0), theirs = H.view(1);
  expect(mine.players[0].bf.find(i => i.id === c.id).k).toBe('Abzan Guide');
  expect(mine.stack[0].c.k).toBe('Abomination of Gudul');
  expect(theirs.players[0].bf.find(i => i.id === c.id).k).toBe('Face-down card');
  expect(theirs.stack[0].c.k).toBe('Face-down card');
  expect(JSON.stringify(theirs)).not.toMatch(/Abzan Guide|Abomination of Gudul/);
  expect(H.card(theirs.players[0].bf.find(i => i.id === c.id)).n).toBe('Face-down creature');
});

test('"look at the top card of your library any time" shows it only to its controller', () => {
  const H = table();
  const G = H.G, a = G.players[0], c = a.hand[0];
  a.hand.splice(0, 1); c.k = 'Crystal Skull, Isu Spyglass'; c.c = 0; a.bf.push(c);
  const mine = H.view(0), theirs = H.view(1);
  expect(mine.players[0].lib[0].k).toBe(a.lib[0].k);
  expect(mine.players[0].lib.slice(1).every(i => i.k === 'Face-down card')).toBe(true);
  expect(theirs.players[0].lib.every(i => i.k === 'Face-down card')).toBe(true);
});

test('log lines about secret cards and cards exiled face down stay with their player', () => {
  const H = table();
  const G = H.G, a = G.players[0], i = a.lib[0];
  G.log.push({ p: 0, s: 'Tutor: Abzan Guide to hand.', x: 'Tutor: a card to hand.', r: 1, n: 999 });
  a.lib.splice(0, 1); i.k = 'Abzan Guide'; i.fdx = 0; a.ex.push(i);
  const mine = H.view(0), theirs = H.view(1);
  expect(mine.log.at(-1).s).toBe('Tutor: Abzan Guide to hand.');
  expect(theirs.log.at(-1).s).toBe('Tutor: a card to hand.');
  expect(mine.log.at(-1).x).toBeUndefined();
  expect(mine.players[0].ex.at(-1).k).toBe('Abzan Guide');
  expect(theirs.players[0].ex.at(-1).k).toBe('Face-down card');
  expect(JSON.stringify(theirs)).not.toMatch(/Abzan Guide/);
});

test('the clock: when a decision takes too long the computer plays the seat until the player is back', async () => {
  const { createGame } = await import('../../server/game.mjs');
  const got = [];
  let wake = () => {};
  const g = createGame({ pace: 20, onViews: m => { got.push(m); wake(); }, onError: m => { got.push({ err: m }); wake(); } });
  const until = async f => { for (let n = 0; n < 60; n++) { const v = got.at(-1)?.views && JSON.parse(got.at(-1).views[0]); if (v && f(v)) return v; await new Promise(r => { wake = r; setTimeout(r, 500); }); } throw new Error('timeout'); };
  try {
    g.start({ code: 'CLOCK1', opts: { lvl: '0', clock: '0.6' }, players: [{ id: 'a', name: 'Ann', deck: deck('zul') }, { id: 'b', name: 'Ben', deck: deck('krenko') }] });
    const v0 = await until(v => v.clock);
    expect(v0.clock.s).toBe(0);
    expect(v0.clock.left).toBeLessThanOrEqual(600);
    const v1 = await until(v => v.players[0].away); // Ben's time runs out with it: the computer plays for both, Ann still gets in
    expect(v1.log.some(e => /Ann ran out of time/.test(e.s))).toBe(true);
    g.act(0, 'back', {});
    const v2 = await until(v => !v.players[0].away);
    expect(v2.players[0].ai).toBe(false);
    expect(v2.log.some(e => /Ann takes their seat back/.test(e.s))).toBe(true);
  } finally { g.stop(); }
}, 40_000);

test('a change by hand to another player is written into the log for everyone', () => {
  const H = table(), s = H.owner(), o = s === 0 ? 1 : 0, other = H.G.players[o].name, life = H.G.players[o].life;
  H.G.op = s; // tools by hand need operator mode
  expect(H.act(s, 'life', { p: o, n: -3 })).toBe('');
  expect(H.G.players[o].life).toBe(life - 3);
  expect(H.G.log.at(-1).s).toBe(`${H.G.players[s].name} by hand: changes the life of ${other} by -3.`);
  const n = H.G.log.length;
  H.act(s, 'life', { p: s, n: 1 }); // your own life: no extra line
  expect(H.G.log.slice(n).some(e => e.s.includes('by hand'))).toBe(false);
});

test('cards looked up by the host: only for unknown names in the decks, only in the looked-up form', () => {
  const H = makeHost(), fake = 'Zzyzx Test Familiar', other = 'Qwerty Not In Any Deck';
  const sf = (name, o = {}) => ({ t: 'sf', j: { ci: ['U'], m: '', f: [{ name, mana_cost: '{1}{U}', type_line: 'Creature — Bird', oracle_text: 'Flying', power: '1', toughness: '1', ...o }] } });
  const solRing = H.card({ k: 'Sol Ring' });
  H.start({
    code: 'TEST24', opts: { lvl: 0 },
    players: [{ id: 'a', name: 'Ann', deck: { text: decks.preList('zul') + '\n1 ' + fake } }, { id: null, name: 'Tal', ai: true, deck: deck('talrand') }],
    learned: [sf(fake), { t: 'cl', n: fake, fx: 'S:x' }, sf(other), { t: 'cl', n: 'Sol Ring', fx: 'S:M,C,9' }, sf(fake + ' 2', { power: { evil: 1 } })],
  });
  expect(H.card({ k: fake })?.n).toBe(fake);        // the unknown card from the deck was learned
  expect(H.card({ k: fake }).fx.map(f => f.tr + ':' + f.op)).toContain('S:x'); // with the translation that came with it
  expect(H.card({ k: other })?.n).not.toBe(other);  // a card nobody plays was not
  expect(H.card({ k: 'Sol Ring' })).toEqual(solRing); // a known card keeps its rules
});

test('a looked-up card goes along with a view only once that seat can see it', () => {
  const H = makeHost(), fake = 'Zzyzx Test Familiar';
  const sf = name => ({ t: 'sf', j: { ci: ['U'], m: '', f: [{ name, mana_cost: '{1}{U}', type_line: 'Creature — Bird', oracle_text: 'Flying', power: '1', toughness: '1' }] } });
  H.start({
    code: 'TEST25', opts: { lvl: 0 },
    players: [{ id: 'a', name: 'Ann', deck: { text: decks.preList('zul') + '\n1 ' + fake } }, { id: 'b', name: 'Bob', deck: deck('talrand') }],
    learned: [sf(fake), { t: 'cl', n: fake, fx: 'S:x' }],
  });
  const ann = H.G.players[0], hidden = v => !(v.lrn || []).length;
  expect(hidden(H.view(1))).toBe(true);              // Bob doesn't see the card anywhere: nothing about it
  const zone = ann.hand.some(i => i.k === fake) ? 'hand' : 'lib', i = ann[zone].find(x => x.k === fake);
  ann[zone] = ann[zone].filter(x => x !== i); ann.bf.push(i);
  const v = H.view(1);
  expect(v.lrn.map(e => e.t)).toEqual(['sf', 'cl']);  // now on the battlefield: the card and its translation
  expect(v.lrn[0].j.f[0].name).toBe(fake);
});

test('with show, every spell and trigger stops with a bar that everyone sees', () => {
  const H = table(), s = H.owner(), o = s === 0 ? 1 : 0;
  H.G.prompts = []; for (const p of H.G.players) p.tr = [];
  H.G.stack.push({ p: o, c: H.G.players[o].hand[0] || { id: 999999, k: 'Sol Ring' }, fx: [] });
  expect(H.drive(1e9, true)).toBe('show');           // seen once
  expect(H.G.stack.at(-1).shw).toBe(1);
  expect(H.G.stack.at(-1).mwt).toBe(750);            // Smart display, no decision timer
  // identical triggers of one card put on the stack together share one bar
  const tr = () => ({ p: o, c: { id: 999998, k: 'Sol Ring' }, trig: 1, fx: [{ op: 'D', a: ['1', 'Y'] }] });
  const a = tr(), b = tr(), c = tr();
  H.G.stack.push(a, b, c);
  expect(H.drive(1e9, true)).toBe('show');
  expect([a.shw, b.shw, c.shw, !!c.mwe, !!a.mwe]).toEqual([1, 1, 1, true, false]);
});

test('the host learns only the unknown card names of the decks at the table', () => {
  expect(unknownCards(['1 Sol Ring\n1 Totally Made Up Card\n2 Island', 'Commander\n1 Krenko, Mob Boss\n1 Another Fake One (ABC) 12', '1 Fire // Ice\n1 Delver of Secrets'])).toEqual(['Totally Made Up Card', 'Another Fake One']);
});
