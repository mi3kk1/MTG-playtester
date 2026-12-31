// Requests 350 to 356 with a person: excess damage, destroyed, sacrificed, discarded and countered this way, searches, removed counters.
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({ code: 'REVIEW', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [], stack: [], active: 0, mine: 1, step: 'precombatMain' });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], pool: {}, land: 0 });
  return H;
}
function put(H, seat, k, z = 'bf', extra = {}) {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat, ...extra };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
const pool = H => { H.G.players[0].pool = { W: 9, U: 9, B: 9, R: 9, G: 9, C: 9 }; };
function cast(H, k, a = {}) {
  const i = put(H, 0, k, 'hand');
  pool(H);
  return [act(H, 0, 'cast', { id: i.id, o: {}, ...a }), i];
}
const first = H => H.G.players[0].tr[0];
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };

const battle = (H, seat, i, d) => {
  Object.assign(H.G, { active: seat, mine: 0, step: 'combatDamage', cb: { p: seat, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: seat }] });
  return H.drive();
};

const answer = (H, n, a) => { const r = act(H, 0, n, { t: first(H).id, ...a }); settle(H); return r; };

const upkeep = (H, p) => {
  Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] });
  for (let n = 0; n < 4 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive();
};

const copies = (H, seat = 0) => H.G.players[seat].bf.filter(i => i.tk || i.t != null);
const calm = H => { for (let n = 0; n < 4; n++) settle(H); };

const now = (H, i) => H.G.players.flatMap(p => p.bf).find(x => x.id === i.id); // an answer replays the action on a fresh copy of the game
const pick = (H, seat, n) => {
  const P = H.G.prompts[0], i = typeof n === 'number' ? n : P.options.findIndex(o => o.startsWith(n));
  expect(P.t).toBe('rulePick'); expect(P.h).toBe(seat); expect(i).toBeGreaterThanOrEqual(0);
  const r = act(H, seat, 'rulePick', { seq: P.seq, pick: i });
  for (let k = 0; k < 4 && !H.G.prompts.length; k++) H.drive();
};
const pool0 = (H, p) => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };
const activate = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); settle(H); return r; };
const drive = H => { for (let n = 0; n < 6 && !H.G.prompts.length && !first(H); n++) H.drive(); };

// an opponent's turn, and seat 0 may respond

const seat = (H, n = 0) => H.G.players[n];

const top = (H, s, k) => { const i = put(H, s, k, 'lib'); const L = seat(H, s).lib; L.unshift(L.pop()); return i; };
const life = (H, s) => seat(H, s).life;

const say = (H, name) => { const r = act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: name }); settle(H); return r; };

// what waits for whom: the prompt, or the first effect without a target
const wait = H => H.G.prompts[0] ? `P${H.G.prompts[0].h}:${H.G.prompts[0].title || H.G.prompts[0].n || ''}` : H.G.players.map(p => p.tr[0] && `T${p.i}:${p.tr[0].f.op}`).filter(Boolean)[0] || '-';

const finish = H => { for (let n = 0; n < 12; n++) { H.drive(); if (H.G.prompts.length || first(H)) return; if (H.G.stack.length) act(H, 0, 'pass'); } };
const gy = (H, s, ...L) => L.map(k => put(H, s, k, 'gy'));
const target = (H, i) => answer(H, 'tg', { id: i.id });

const hand = (H, s = 0) => H.G.players[s].hand.length;
const yes = (H, g = {}) => { const r = answer(H, 'trpay', { g }); finish(H); return r; };
const no = H => { answer(H, 'trdrop', { g: '|' }); finish(H); };
const hit = (H, i, d = 1) => {
  Object.assign(H.G, { active: 0, mine: 0, step: 'combatDamage', cb: { p: 0, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 0 }] });
  for (let n = 0; n < 8 && !H.G.prompts.length && !first(H) && H.G.cb; n++) H.drive();
};

const ids = L => L.map(i => i.id);
const many = (H, n, k, z = 'bf', s = 0) => Array.from({ length: n }, () => put(H, s, k, z));
const at = (H, i) => ['bf', 'gy', 'hand', 'ex', 'lib'].find(z => H.G.players.some(p => p[z].some(x => x.id === i.id)));
const X = (H, k, ch, x) => cast(H, k, { o: { ch, ...(x == null ? {} : { x, xv: x }) }, ...(x == null ? {} : { x, xv: x }) });

// a spell of an opponent that seat 0 may answer, and seat 0's counter spell for it
const foeSpell = (H, k) => {
  const g = H.G, c = { k, id: g.nid++, objectId: g.nid++, o: 1, c: 1 }, s = { id: g.nid++, p: 1, c, fx: [], x: 0, from: 'hand' };
  s.g = s.id;
  g.stack.push(s);
  g.priority = { id: s.id, seat: 0, wait: 'stack', passed: [], seq: 1 };
  return s;
};
const pass = (H, until) => { for (let n = 0; n < 6 && !H.G.prompts.length && !until(); n++) { act(H, 0, 'pass', {}); H.drive(); } };
const counter = (H, k, c = 'Hill Giant') => {
  const s = foeSpell(H, c), h = put(H, 0, k, 'hand');
  pool(H);
  act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id });
  pass(H, () => !H.G.stack.some(x => x.c.id === h.id));
  return [s.c, h];
};
const lib = (H, ...L) => { seat(H).lib = []; return L.map(k => put(H, 0, k, 'lib')); };
const give = (H, ...L) => { act(H, 0, 'picked', { ids: ids(L) }); calm(H); };
const at0 = (H, z = 'bf') => seat(H)[z].map(i => i.k);
const aimAtCard = (H, i) => { target(H, i); calm(H); };
const face = (H, p = 1) => { act(H, 0, 'tp', { t: first(H).id, p }); calm(H); };
const spell = (H, k, i, x) => { X(H, k, {}, x); settle(H); aimAtCard(H, i); };
const firstMain = H => { Object.assign(H.G, { mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 0 }] }); H.drive(); };

test('excess damage: counted for permanents only, a condition, the controller takes it', () => {
  const H = table(), x = put(H, 1, 'Grizzly Bears');
  spell(H, 'Hell to Pay', x, 5);
  expect(copies(H).length).toBe(3); expect(copies(H).every(i => i.tap)).toBe(true);
  spell(H, 'Flame Spill', put(H, 1, 'Grizzly Bears')); expect(life(H, 1)).toBe(38);
  spell(H, 'Orbital Plunge', put(H, 1, 'Colossal Dreadmaw')); expect(copies(H).length).toBe(3);
  spell(H, 'Orbital Plunge', put(H, 1, 'Darksteel Myr')); expect(copies(H).length).toBe(4);
  X(H, 'Bottle-Cap Blast', {}); settle(H); face(H); expect(life(H, 1)).toBe(33); expect(copies(H).length).toBe(4);
});
test('Unleash the Inferno: the second target is within the excess, a dearer one is refused', () => {
  const H = table(), x = put(H, 1, 'Craw Wurm'), a = put(H, 1, 'Sol Ring'), b = put(H, 1, 'Gilded Lotus');
  spell(H, 'Unleash the Inferno', x);
  act(H, 0, 'tg', { t: first(H).id, id: b.id }); expect(at(H, b)).toBe('bf');
  aimAtCard(H, a); expect(at(H, a)).toBe('gy');
});
test('Bolg: the sacrifice is paid first, nothing happens when declined', () => {
  const H = table(), s = put(H, 0, 'Hill Giant'), x = put(H, 1, 'Grizzly Bears');
  cast(H, 'Bolg of the North'); settle(H);
  expect([at(H, x), at(H, s)]).toEqual(['bf', 'bf']);
  act(H, 0, 'trpay', { t: first(H).id, g: { S: [s.id] } }); calm(H);
  aimAtCard(H, x); expect(at(H, x)).toBe('gy'); expect(copies(H).map(i => i.p1)).toEqual([1]);
  const J = table(), y = put(J, 1, 'Grizzly Bears'); put(J, 0, 'Hill Giant');
  cast(J, 'Bolg of the North'); settle(J); act(J, 0, 'trdrop', { t: first(J).id, g: '|' }); calm(J);
  expect(first(J)).toBeUndefined(); expect(at(J, y)).toBe('bf'); expect(at0(J)).toContain('Hill Giant');
});
test('Kalitas and Saw in Half: something only when it died', () => {
  const H = table(), k = put(H, 0, 'Kalitas, Bloodchief of Ghet'); pool(H);
  activate(H, k, 'aBBB|T'); aimAtCard(H, put(H, 1, 'Craw Wurm')); expect(copies(H).length).toBe(1);
  spell(H, 'Saw in Half', put(H, 1, 'Craw Wurm')); expect(copies(H, 1).length).toBe(2);
  spell(H, 'Saw in Half', put(H, 1, 'Darksteel Myr')); expect(copies(H, 1).length).toBe(2);
});
test('Tuktuk Scrapper asks once: destroying the artifact is the choice, the damage follows', () => {
  const H = table(), x = put(H, 1, 'Gilded Lotus'), y = put(H, 1, 'Darksteel Ingot');
  cast(H, 'Tuktuk Scrapper'); settle(H); aimAtCard(H, x);
  expect(first(H)).toBeUndefined(); expect(life(H, 1)).toBe(39);
  cast(H, 'Kazandu Blademaster'); settle(H); aimAtCard(H, y); expect(life(H, 1)).toBe(39);
  cast(H, 'Kazandu Blademaster'); settle(H); act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); calm(H);
  expect(first(H)).toBeUndefined(); expect(life(H, 1)).toBe(39);
});
test('Zero Point Ballad: only a creature destroyed this way', () => {
  const H = table(), a = put(H, 1, 'Craw Wurm'), o = put(H, 1, 'Hill Giant', 'gy');
  X(H, 'Zero Point Ballad', {}, 6); calm(H);
  act(H, 0, 'tc', { t: first(H).id, id: o.id }); expect(at(H, o)).toBe('gy');
  act(H, 0, 'tc', { t: first(H).id, id: a.id }); calm(H); expect(at0(H)).toEqual(['Craw Wurm']);
});
test('The Elderspell: counters on your planeswalker, also castable without one', () => {
  const H = table(), g = put(H, 1, 'Garruk Wildspeaker', 'bf', { loy: 3 });
  X(H, 'The Elderspell', {}); settle(H); act(H, 0, 'pk', { t: first(H).id, ids: [g.id] }); calm(H); expect(at(H, g)).toBe('gy'); expect(first(H)).toBeUndefined();
  const j = put(H, 0, 'Jace Beleren', 'bf', { loy: 3 }), h = put(H, 1, 'Garruk Wildspeaker', 'bf', { loy: 3 });
  X(H, 'The Elderspell', {}); settle(H); act(H, 0, 'pk', { t: first(H).id, ids: [h.id] }); calm(H); aimAtCard(H, j); expect(now(H, j).loy).toBe(5);
});
test('Dire-Strain Rampage: the controller of a land finds up to two', () => {
  const H = table(), f = put(H, 0, 'Forest'); cast(H, 'Dire-Strain Rampage'); settle(H); aimAtCard(H, f);
  expect(H.G.prompts[0].title).toContain('up to 2 basic land');
  const J = table(), r = put(J, 1, 'Sol Ring'); cast(J, 'Dire-Strain Rampage'); settle(J); aimAtCard(J, r);
  expect(J.G.prompts[0].h).toBe(1); expect(J.G.prompts[0].title).not.toContain('up to 2');
});
test('sacrificed this way: another card than the one given up, nothing without a sacrifice', () => {
  const H = table(), c = put(H, 0, 'Craw Wurm'), r = put(H, 0, 'Sol Ring', 'gy'); put(H, 0, 'Hill Giant');
  X(H, 'Rise of the Witch-king', {}); settle(H); give(H, c);
  act(H, 0, 'tc', { t: first(H).id, id: c.id }); expect(at(H, c)).toBe('gy');
  act(H, 0, 'tc', { t: first(H).id, id: r.id }); calm(H); expect(at(H, r)).toBe('bf');
  const J = table(), s = put(J, 0, 'Sol Ring', 'gy'); X(J, 'Rise of the Witch-king', {}); settle(J); calm(J); expect(at(J, s)).toBe('gy'); expect(first(J)).toBeUndefined();
});
test('Bubbling Cauldron: only a Festering Newt pays for the second ability', () => {
  const H = table(), c = put(H, 0, 'Bubbling Cauldron'), n = put(H, 0, 'Festering Newt'), b = put(H, 0, 'Hill Giant'); pool(H);
  activate(H, c, 'a1|T&S!nm_Festering%20Newt!1', { S: [b.id] }); calm(H);
  expect([at(H, b), at(H, n), life(H, 1)]).toEqual(['bf', 'gy', 36]); // the giant sent by a changed browser is not taken
});
test('discarded this way: the card the player picks decides', () => {
  for (const [k, n] of [['Craw Wurm', 1], ['Forest', 0]]) {
    const H = table(); lib(H, 'Forest', 'Sol Ring');
    const w = put(H, 0, k, 'hand'), g = put(H, 1, 'Hill Giant');
    X(H, 'Fiery Encore', {}); settle(H); give(H, w);
    expect(!!first(H)).toBe(!!n); if (n) { aimAtCard(H, g); expect(at(H, g)).toBe('gy'); }
    const J = table(); lib(J, 'Shock'); const c = put(J, 0, k, 'hand'); cast(J, 'Silvan Reveler'); settle(J); give(J, c);
    expect(at(J, c)).toBe(n ? 'gy' : 'bf'); if (!n) expect(now(J, c).tap).toBe(1);
    const K = table(); lib(K, 'Shock', 'Shock'); const d = put(K, 0, k, 'hand'); put(K, 0, 'Shock', 'hand'); X(K, 'Strongarm Tactics', {}); settle(K); give(K, d); expect(life(K, 0)).toBe(n ? 40 : 36);
  }
});
test('Glacial Dragonhunt: the discard is a choice', () => {
  for (const yes of [true, false]) {
    const H = table(); lib(H, 'Forest'); const c = put(H, 0, 'Shock', 'hand'), x = put(H, 1, 'Hill Giant');
    X(H, 'Glacial Dragonhunt', {}); settle(H); say(H, yes ? 0 : 1);
    if (yes) { say(H, H.G.prompts[0].options.findIndex(o => o.startsWith('Shock'))); calm(H); aimAtCard(H, x); }
    expect(first(H)).toBeUndefined(); expect([at(H, c), at(H, x)]).toEqual(yes ? ['gy', 'gy'] : ['hand', 'bf']);
  }
});
test('Seasoned Cryomancer taps and stuns, not more than the nonland cards discarded', () => {
  const H = table(); lib(H, 'Forest', 'Sol Ring', 'Shock');
  const a = put(H, 1, 'Craw Wurm'), b = put(H, 1, 'Hill Giant');
  cast(H, 'Seasoned Cryomancer'); settle(H); give(H, ...seat(H).hand);
  act(H, 0, 'pk', { t: first(H).id, ids: [a.id, b.id] }); expect(now(H, a).tap).toBeFalsy();
  act(H, 0, 'pk', { t: first(H).id, ids: [a.id] }); calm(H);
  expect([now(H, a).tap, now(H, a).ct?.stun, now(H, b).tap]).toEqual([1, 1, undefined]);
});
test('Psychic Miasma waits for the other player’s discard', () => {
  const H = table(), c = put(H, 1, 'Forest', 'hand'), [, m] = cast(H, 'Psychic Miasma'); settle(H); face(H);
  expect(at(H, m)).not.toBe('hand'); act(H, 1, 'picked', { ids: [c.id] }); calm(H); expect(at(H, m)).toBe('hand');
});
test('countered this way: top or bottom, free from exile, under your control, suspended', () => {
  let H = table(), [c] = counter(H, 'Hinder'); say(H, 1); expect(H.G.players[1].lib.at(-1).id).toBe(c.id);
  H = table(); [c] = counter(H, 'Spelljack'); expect(at(H, c)).toBe('ex'); calm(H); pool0(H, {}); Object.assign(H.G, { stack: [], priority: null });
  act(H, 0, 'cast', { id: c.id, o: {} }); expect(H.G.stack.length).toBe(1);
  H = table(); [c] = counter(H, 'Desertion'); expect(at0(H)).toEqual(['Hill Giant']); expect(c.o).toBe(1);
  H = table(); [c] = counter(H, 'Desertion', 'Shock'); expect(at(H, c)).toBe('gy');
  H = table(); [c] = counter(H, 'Delay'); expect(H.G.players[1].ex[0].sus).toBe(3);
  let h; H = table(); [c, h] = counter(H, 'Spell Crumple'); expect(H.G.players[1].lib.at(-1).id).toBe(c.id); expect(seat(H).lib.at(-1).id).toBe(h.id);
});
test('Transcendent Dragon: counter, then the choice to cast it for free', () => {
  const H = table(), s = foeSpell(H, 'Hill Giant'), h = put(H, 0, 'Transcendent Dragon', 'hand'); pool(H);
  act(H, 0, 'cast', { id: h.id, o: {} }); pass(H, () => !!first(H));
  expect(H.G.prompts[0].options[0]).toBe('Cast it'); say(H, 1); expect(at(H, s.c)).toBe('ex');
});
test('a card put into the hand this way: the look comes first, and a search counts when it is closed', () => {
  const look = f => { const H = table(), L = lib(H, 'Forest', 'Craw Wurm', 'Forest', 'Forest', 'Forest', 'Forest', 'Island'); X(H, 'Adventure Awaits', {}); settle(H); f(H, L); calm(H); return at0(H, 'hand'); };
  expect(look((H, L) => act(H, 0, 'pk', { t: first(H).id, ids: [L[1].id] }))).toEqual(['Craw Wurm']);
  expect(look(H => act(H, 0, 'pk', { t: first(H).id, ids: [] })).length).toBe(1);
  expect(look(H => { act(H, 0, 'tr', { t: seat(H).tr[1].id }); act(H, 0, 'trfirst', { t: seat(H).tr[1].id }); })).toEqual([]); // the draw can't be carried out before the look
  const H = table(); lib(H, 'Forest', 'Shock'); const e = put(H, 0, 'Golden Egg', 'lib');
  cast(H, 'Courier of Comestibles'); settle(H); const f = first(H).f;
  act(H, 0, 'trdrop', { t: first(H).id, peek: 'all' }); calm(H); expect(copies(H).length).toBe(0);
  act(H, 0, 'srch', { id: e.id, f, last: 1 }); calm(H); expect(at(H, e)).toBe('hand'); expect(copies(H).length).toBe(0);
  cast(H, 'Courier of Comestibles'); settle(H); act(H, 0, 'trdrop', { t: first(H).id, peek: 'all' }); calm(H);
  expect(act(H, 0, 'shuf', { q: 1 })).toBe(''); calm(H); expect(copies(H).length).toBe(1); // closed without a find
  expect(act(H, 0, 'shuf', { q: 1 })).not.toBe(''); // no search is open any more
});
test('counters removed this way: Molten Hydra, Coalition Relic', () => {
  const H = table(), h = put(H, 0, 'Molten Hydra', 'bf', { p1: 3 }), x = put(H, 1, 'Hill Giant');
  activate(H, h, 'a|T&C!all!p1'); calm(H); aimAtCard(H, x); expect([at(H, x), now(H, h).p1]).toEqual(['gy', 0]);
  put(H, 0, 'Coalition Relic', 'bf', { qc: 2 }); firstMain(H); calm(H); expect(Object.values(seat(H).pool).reduce((a, b) => a + b, 0)).toBe(2);
});
test('damage riders: The Black Arrow, Sonic Shrieker, Screaming Nemesis, Incinerate', () => {
  let H = table(), d = put(H, 1, 'Shivan Dragon'); cast(H, 'The Black Arrow'); settle(H); aimAtCard(H, d); expect(at(H, d)).toBe('gy');
  H = table(); d = put(H, 1, 'Craw Wurm'); cast(H, 'The Black Arrow'); settle(H); aimAtCard(H, d); expect(at(H, d)).toBe('bf');
  H = table(); put(H, 1, 'Forest', 'hand'); cast(H, 'Sonic Shrieker'); settle(H); face(H); expect(H.G.prompts[0]).toMatchObject({ t: 'disc', h: 1 });
  H = table(); const n = put(H, 0, 'Screaming Nemesis'); spell(H, 'Shock', n);
  act(H, 0, 'tg', { t: first(H).id, id: n.id }); expect(first(H).f.op).toBe('K'); face(H); expect(life(H, 1)).toBe(38); expect(H.G.players[1].pst[0].f).toBe('z');
  H = table(); d = put(H, 1, 'Drudge Skeletons', 'bf', { rg: 1 }); spell(H, 'Incinerate', d); expect(at(H, d)).toBe('gy');
  d = put(H, 1, 'Drudge Skeletons', 'bf', { rg: 1 }); spell(H, 'Shock', d); expect(at(H, d)).toBe('bf');
});
test('Froghemoth: up to that many cards, counters and life by their kind', () => {
  const H = table(); gy(H, 1, 'Craw Wurm', 'Shock'); const f = put(H, 0, 'Froghemoth'); hit(H, f);
  act(H, 0, 'pk', { t: first(H).id, ids: ids(seat(H, 1).gy) }); calm(H); expect([now(H, f).p1, life(H, 0)]).toEqual([1, 41]);
});
test('a countered copy of a spell counts as countered this way', () => {
  const H = table(), s = foeSpell(H, 'Hill Giant'), g = put(H, 1, 'Craw Wurm', 'hand'), h = put(H, 0, 'Fold into Aether', 'hand');
  s.copy = 1; pool(H);
  act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id });
  for (let n = 0; n < 6 && !first(H); n++) { for (const o of [...H.open()]) act(H, o, 'pass'); H.drive(); }
  expect(first(H).f.op).toBe('epl'); expect(at(H, g)).toBe('hand');
});
test('a spell that did not resolve goes to the graveyard: no adventure in exile, no buyback, no rebound', () => {
  const H = table(), s = foeSpell(H, 'Bonecrusher Giant'), h = put(H, 0, 'Desertion', 'hand');
  s.c.f = 1; pool(H);
  act(H, 0, 'cast', { id: h.id, o: {}, ctr: s.id }); pass(H, () => !H.G.stack.length);
  expect(at(H, s.c)).toBe('gy'); expect(at0(H)).toEqual([]);
  for (const [k, o] of [['Bonecrusher Giant', { f: 1 }], ['Capsize', { kick: 1 }], ['Staggershock', {}]]) {
    const H = table(), b = put(H, 1, 'Hill Giant'), i = put(H, 0, k, 'hand');
    put(H, 1, 'Shock', 'hand'); H.G.players[1].pool = { R: 9 }; pool(H);
    expect(act(H, 0, 'cast', { id: i.id, o })).toBe(''); settle(H);
    act(H, 0, 'tg', { t: first(H).id, id: b.id }); settle(H); expect(H.G.stack.length).toBe(1);
    H.G.players[1].bf = []; pass(H, () => !H.G.stack.length);
    expect([k, at(H, i)]).toEqual([k, 'gy']);
  }
  // when it resolves, the adventure does wait in exile
  const R = table(), b = put(R, 1, 'Hill Giant'), i = put(R, 0, 'Bonecrusher Giant', 'hand'); pool(R);
  act(R, 0, 'cast', { id: i.id, o: { f: 1 } }); settle(R); act(R, 0, 'tg', { t: first(R).id, id: b.id }); settle(R); pass(R, () => !R.G.stack.length);
  expect(at(R, i)).toBe('ex');
});
test('a creature cast from suspend has haste', () => {
  const H = table(), i = put(H, 0, 'Hill Giant', 'ex', { sus: 1 });
  upkeep(H, 0); for (let n = 0; n < 8 && at(H, i) !== 'bf'; n++) { for (const o of [...H.open()]) act(H, o, 'pass'); H.drive(); }
  expect(now(H, i).kw).toContain('H');
});
