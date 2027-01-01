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
const names = (H, seat, z = 'bf') => H.G.players[seat][z].map(i => i.k).sort();
const settle = H => { let r; for (let n = 0; n < 6 && (!n || !first(H) && !H.G.prompts.length); n++) r = H.drive(); return r; };

const battle = (H, seat, i, d) => {
  Object.assign(H.G, { active: seat, mine: 0, step: 'combatDamage', cb: { p: seat, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: seat }] });
  return H.drive();
};

const answer = (H, n, a) => { const r = act(H, 0, n, { t: first(H).id, ...a }); settle(H); return r; };

const lands = (H, k, n, seat = 0) => { for (let j = 0; j < n; j++) put(H, seat, k); };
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
const count = (H, seat, n) => H.G.players[seat].bf.filter(i => H.view(seat) && (i.k === n || H.E?.card?.(i).n === n)).length;
const size = (H, seat, z = 'bf') => H.G.players[seat][z].length;
const pool0 = (H, p) => { H.G.players[0].pool = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, ...p }; };
const activate = (H, i, tr, g = {}) => { const r = act(H, 0, 'abil', { id: i.id, tr, g }); settle(H); return r; };
const drive = H => { for (let n = 0; n < 6 && !H.G.prompts.length && !first(H); n++) H.drive(); };

// an opponent's turn, and seat 0 may respond
const theirs = H => { Object.assign(H.G, { active: 1, mine: 0, step: 'postcombatMain', tasks: [{ t: 'stp', p: 1, k: 5, w: [0] }] }); H.drive(); };

const seat = (H, n = 0) => H.G.players[n];
const walker = (H, k, n) => put(H, 0, k, 'bf', { loy: n });

const loyalty = (H, i, tr, g = {}) => activate(H, i, tr, g);
const top = (H, s, k) => { const i = put(H, s, k, 'lib'); const L = seat(H, s).lib; L.unshift(L.pop()); return i; };
const life = (H, s) => seat(H, s).life;

const dbg = H => JSON.stringify([H.G.prompts[0], first(H)?.f, H.G.stack.map(s => s.c.k)]);
const pw = (H, i) => { const c = H.view(0); return c && now(H, i)?.p1 || 0; };

const say = (H, name) => { const r = act(H, 0, 'rulePick', { seq: H.G.prompts[0].seq, pick: name }); settle(H); return r; };

// what waits for whom: the prompt, or the first effect without a target
const wait = H => H.G.prompts[0] ? `P${H.G.prompts[0].h}:${H.G.prompts[0].title || H.G.prompts[0].n || ''}` : H.G.players.map(p => p.tr[0] && `T${p.i}:${p.tr[0].f.op}`).filter(Boolean)[0] || '-';

const m1 = i => Math.max(0, -(i?.p1 || 0));
const zone = (H, i) => { for (const p of H.G.players) for (const z of ['bf', 'hand', 'gy', 'ex', 'lib']) if (p[z].some(x => x.id === i.id)) return z; };
const finish = H => { for (let n = 0; n < 12; n++) { H.drive(); if (H.G.prompts.length || first(H)) return; if (H.G.stack.length) act(H, 0, 'pass'); } };
const kickCast = (H, k, ch, g = {}) => { const r = cast(H, k, { o: { kick: 1, ch } }); return r; };
const gy = (H, s, ...L) => L.map(k => put(H, s, k, 'gy'));
const target = (H, i) => answer(H, 'tg', { id: i.id });

const hand = (H, s = 0) => H.G.players[s].hand.length;
const yes = (H, g = {}) => { const r = answer(H, 'trpay', { g }); finish(H); return r; };
const no = H => { answer(H, 'trdrop', { g: '|' }); finish(H); };
const hit = (H, i, d = 1) => {
  Object.assign(H.G, { active: 0, mine: 0, step: 'combatDamage', cb: { p: 0, atks: [{ id: i.id, def: d }], bl: {}, s: 0 }, tasks: [{ t: 'dmg', p: 0 }] });
  for (let n = 0; n < 8 && !H.G.prompts.length && !first(H) && H.G.cb; n++) H.drive();
};

const many = (H, n, k, z = 'bf', s = 0) => Array.from({ length: n }, () => put(H, s, k, z));
const at = (H, i) => ['bf', 'gy', 'hand', 'ex', 'lib'].find(z => H.G.players.some(p => p[z].some(x => x.id === i.id)));
const X = (H, k, ch, x) => cast(H, k, { o: { ch, ...(x == null ? {} : { x, xv: x }) }, ...(x == null ? {} : { x, xv: x }) });
const up = (H, p) => { Object.assign(H.G, { mine: 0, step: 'cleanup', tasks: [{ t: 'turn', p }] }); for (let n = 0; n < 5 && !first(H) && H.G.step !== 'draw' && !H.G.prompts.length; n++) H.drive(); };
const go = H => { for (let n = 0; n < 8 && !H.G.prompts.length && !H.G.players.some(p => p.tr[0]); n++) { H.drive(); if (H.G.stack.length && !H.G.prompts.length) act(H, 0, 'pass'); } };
const options = H => H.G.prompts[0]?.options || [];
const resolves = (H, k, a) => { const r = cast(H, k, a); finish(H); return r; };
const enters = (H, k, a) => resolves(H, k, a)[1];


const setLib = (H, s, ...L) => { seat(H, s).lib = []; for (const k of L) put(H, s, k, 'lib'); };
const pend = (H, i, d = 0) => { hit(H, i, 1); finish(H); };
const exiled = (H, s, q) => { const v = H.view(s); return (v.G ?? v.g ?? v).players[q].ex.map(i => i.k); };
const xile = (H, s, i, k, x = {}) => put(H, s, k, 'ex', { xl: i.id, xlo: i.objectId, ...x });
// what waits: the options of the prompt, chosen by their start
const opt = (H, s, n) => { pick(H, s, n); finish(H); };
const cmdr = (H, k, tax = 0) => { const i = put(H, 0, k, 'cmd', { cmd: 1 }), p = seat(H); p.cmd = [i]; p.tax = { [i.id]: tax }; return i; };
const views = H => { for (const s of [-1, 0, 1, 2, 3]) H.view(s); };
const log = H => JSON.stringify(H.G.log || []);
const search = (H, i) => { const t = first(H), f = t.f; act(H, 0, 'trdrop', { t: t.id, peek: 'all' }); act(H, 0, 'srch', { id: i.id, f, n: t.n, s: t.s, last: 1 }); finish(H); };
const scryOff = H => { while (first(H)?.f.op === 'w') act(H, 0, 'trdrop', { t: first(H).id, g: '|' }); finish(H); };
test('Omnispell Adept: the instants and sorceries of your hand, or none; nobody else sees them', () => {
  for (const way of ['Divination', 'None']) {
    const H = table(), a = put(H, 0, 'Omnispell Adept'), d = put(H, 0, 'Divination', 'hand'); put(H, 0, 'Shivan Dragon', 'hand'); pool(H); setLib(H, 0, 'Forest', 'Forest', 'Forest');
    activate(H, a, 'a2U|T'); finish(H); expect(options(H).map(o => o.split(' ')[0])).toEqual(['Divination', 'None']); views(H); expect(JSON.stringify(H.view(1))).not.toContain('Divination'); expect(JSON.stringify(H.view(-1))).not.toContain('Divination');
    opt(H, 0, way); expect(at(H, d)).toBe(way === 'None' ? 'hand' : 'gy');
  }
});
test('Cascade: cast it, or it goes to the bottom', () => {
  for (const way of ['Cast', 'Put']) {
    const H = table(); put(H, 0, 'Maelstrom Nexus'); setLib(H, 0, 'Forest', 'Grizzly Bears', 'Forest', 'Forest'); const b = seat(H).lib[1]; cast(H, 'Hill Giant'); finish(H); views(H); expect(options(H)[1]).toContain('bottom');
    opt(H, 0, way); expect(at(H, b)).toBe(way === 'Cast' ? 'bf' : 'lib'); expect(hand(H)).toBe(0); expect(size(H, 0, 'ex')).toBe(0);
  }
});
test('Discover: otherwise it goes to the hand', () => {
  const H = table(); setLib(H, 0, 'Grizzly Bears', 'Forest'); const b = seat(H).lib[0]; cast(H, 'Geological Appraiser'); finish(H); expect(options(H)[1]).toContain('hand'); opt(H, 0, 'Put'); expect(at(H, b)).toBe('hand');
});
test('Cascade into a spell with a target: you choose it', () => {
  const H = table(), a = put(H, 1, 'Grizzly Bears'); put(H, 0, 'Maelstrom Nexus'); setLib(H, 0, 'Shock', 'Forest'); cast(H, 'Hill Giant'); finish(H); opt(H, 0, 'Cast'); target(H, a); finish(H); expect(at(H, a)).toBe('gy');
});
test('The additional costs of a free spell are paid: Village Rites', () => {
  const H = table(), a = put(H, 0, 'Omnispell Adept'), b = put(H, 0, 'Grizzly Bears'), c = put(H, 0, 'Hill Giant'); put(H, 0, 'Village Rites', 'hand'); pool(H); setLib(H, 0, 'Forest', 'Forest', 'Forest');
  activate(H, a, 'a2U|T'); finish(H); opt(H, 0, 'Village Rites'); opt(H, 0, 'Grizzly Bears'); expect(at(H, b)).toBe('gy'); expect(at(H, c)).toBe('bf'); expect(hand(H)).toBe(2);
});
test('The additional costs of a free spell cannot be paid: it is not offered', () => {
  const H = table(), a = put(H, 0, 'Brain in a Jar'); const v = put(H, 0, 'Village Rites', 'hand'); pool(H); activate(H, a, H.card(a).fx.find(f => f.op === 'cfr').tr); finish(H); expect(options(H)).toEqual([]); expect(at(H, v)).toBe('hand');
});
test('Geode Golem: your commander, and its tax', () => {
  for (const n of [1, 2]) {
    const H = table(), g = put(H, 0, 'Geode Golem'), c = cmdr(H, 'Hill Giant', 2); lands(H, 'Mountain', n); hit(H, g); finish(H);
    if (n === 1) { expect(options(H)).toEqual([]); expect(count(H, 0, 'Hill Giant')).toBe(0); continue; }
    opt(H, 0, 'Hill Giant'); expect(count(H, 0, 'Hill Giant')).toBe(1); expect(seat(H).bf.filter(i => i.k === 'Mountain' && i.tap)).toHaveLength(2); views(H); void c;
  }
});
test('Yennett: the card is revealed to everybody; odd may be cast, otherwise you draw', () => {
  for (const [k, way, z] of [['Divination', 'Divination', 'gy'], ['Divination', 'None', 'hand'], ['Grizzly Bears', null, 'hand']]) {
    const H = table(), y = put(H, 0, 'Yennett, Cryptic Sovereign'); setLib(H, 0, k, 'Forest', 'Forest', 'Forest'); const c = seat(H).lib[0]; act(H, 0, 'atk', { A: [{ id: y.id, def: 1 }] }); finish(H); if (way) opt(H, 0, way); expect(at(H, c)).toBe(z); expect(hand(H)).toBe(way === 'Divination' ? 2 : 1);
  }
});
test('Counterlash: the countered spell decides', () => {
  const H = table(); const s = put(H, 1, 'Hill Giant', 'hand'); put(H, 0, 'Divination', 'hand'); const d = put(H, 0, 'Shivan Dragon', 'hand'); seat(H, 1).pool = { W: 0, U: 0, B: 0, G: 0, C: 5, R: 5 };
  H.G.active = 1; H.G.mine = 2; act(H, 1, 'cast', { id: s.id, o: {} }); const id = H.G.stack.at(-1).id; H.G.priority = { id, seat: 0, wait: 'stack', passed: [], seq: 1 };
  const c = put(H, 0, 'Counterlash', 'hand'); pool(H); act(H, 0, 'cast', { id: c.id, o: {}, ctr: id }); finish(H); expect(options(H).some(o => o.startsWith('Divination'))).toBe(false); opt(H, 0, 'Shivan Dragon'); expect(at(H, d)).toBe('bf'); expect(at(H, s)).toBe('gy');
});
test('Mizzix\'s Mastery: the target stays in exile, the copy may be cast', () => {
  for (const way of ['Divination', 'None']) {
    const H = table(), [a, b] = gy(H, 0, 'Divination', 'Hill Giant'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); const [, m] = cast(H, 'Mizzix\'s Mastery'); answer(H, 'tc', { id: b.id }); expect(first(H)).toBeDefined(); answer(H, 'tc', { id: a.id }); finish(H); opt(H, 0, way); expect(at(H, a)).toBe('ex'); expect(at(H, m)).toBe('ex'); expect(hand(H)).toBe(way === 'None' ? 0 : 2); views(H);
  }
});
test('Mizzix\'s Mastery with nothing to target', () => {
  const H = table(); put(H, 0, 'Hill Giant', 'gy'); cast(H, 'Mizzix\'s Mastery'); finish(H); expect(options(H)).toEqual([]); views(H);
});
test('Mnemonic Deluge: three copies, one after the other', () => {
  const H = table(), [a] = gy(H, 1, 'Divination'); setLib(H, 0, ...Array(9).fill('Forest')); cast(H, 'Mnemonic Deluge'); answer(H, 'tc', { id: a.id }); finish(H); opt(H, 0, 'Divination'); opt(H, 0, 'Divination'); opt(H, 0, 'None'); expect(hand(H)).toBe(4); expect(at(H, a)).toBe('ex');
});
test('Invoke Calamity: hand and graveyard, six mana value together', () => {
  const H = table(), [a] = gy(H, 0, 'Concentrate'), b = put(H, 0, 'Divination', 'hand'), c = put(H, 0, 'Opt', 'hand'); setLib(H, 0, ...Array(9).fill('Forest')); cast(H, 'Invoke Calamity'); finish(H); opt(H, 0, 'Concentrate'); expect(options(H).map(o => o.split(' ')[0])).toEqual(['Opt', 'None']); opt(H, 0, 'Opt'); scryOff(H); finish(H); expect(at(H, a)).toBe('ex'); expect(at(H, b)).toBe('hand');
  expect(at(H, c)).toBe('ex'); views(H);
});
test('Cipher: you choose the creature, and whether the copy is cast', () => {
  const H = table(), a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Hill Giant'); setLib(H, 0, ...Array(6).fill('Forest')); const [, l] = cast(H, 'Last Thoughts'); finish(H); opt(H, 0, 'Hill Giant'); expect(at(H, l)).toBe('ex'); expect(hand(H)).toBe(1); views(H);
  hit(H, a); finish(H); expect(options(H)).toEqual([]); hit(H, b); finish(H); opt(H, 0, 'Cast the copy'); expect(hand(H)).toBe(2); hit(H, b, 2); finish(H); opt(H, 0, 'No'); expect(hand(H)).toBe(2); expect(at(H, l)).toBe('ex');
});
test('Cipher declined: into the graveyard', () => {
  const H = table(); put(H, 0, 'Grizzly Bears'); setLib(H, 0, 'Forest', 'Forest'); const [, l] = cast(H, 'Last Thoughts'); finish(H); opt(H, 0, 'None'); expect(at(H, l)).toBe('gy');
});
test('Undercity Plague: one player for all of it', () => {
  const H = table(); put(H, 0, 'Grizzly Bears'); put(H, 1, 'Forest'); put(H, 1, 'Island', 'hand'); cast(H, 'Undercity Plague'); answer(H, 'tp', { p: 1 }); finish(H); expect(life(H, 1)).toBe(39); for (let n = 0; n < 4 && H.G.prompts[0]?.h === 1; n++) { const P = H.G.prompts[0]; act(H, 1, 'picked', { ids: [(P.t === 'sac' ? seat(H, 1).bf : seat(H, 1).hand)[0].id] }); finish(H); } expect(size(H, 1)).toBe(0); expect(hand(H, 1)).toBe(0); expect(options(H).length).toBe(2);
});
test('Rebound: Cast Through Time, at the next upkeep', () => {
  for (const way of ['Cast', 'Leave']) {
    const H = table(); put(H, 0, 'Cast Through Time'); setLib(H, 0, ...Array(9).fill('Forest')); const [, d] = cast(H, 'Divination'); finish(H); expect(at(H, d)).toBe('ex'); H.G.turns += 4; upkeep(H, 0); opt(H, 0, way); expect(at(H, d)).toBe(way === 'Cast' ? 'gy' : 'ex'); views(H);
  }
});
test('Narset: the next instant or sorcery only', () => {
  const H = table(), n = walker(H, 'Narset Transcendent', 6); setLib(H, 0, ...Array(9).fill('Forest')); loyalty(H, n, 'L-2'); finish(H); const [, a] = cast(H, 'Divination'); finish(H); const [, b] = cast(H, 'Divination'); finish(H); expect(at(H, a)).toBe('ex'); expect(at(H, b)).toBe('gy');
});
test('Paradigm: a copy at each first main phase', () => {
  const H = table(); setLib(H, 0, ...Array(9).fill('Forest')); const [, d] = cast(H, 'Decorum Dissertation'); answer(H, 'tp', { p: 0 }); finish(H); expect(at(H, d)).toBe('ex'); expect(hand(H)).toBe(2); expect(life(H, 0)).toBe(38);
  for (const way of ['Cast', 'No']) { Object.assign(H.G, { mine: 0, step: 'draw', tasks: [{ t: 'firstMain', p: 0 }] }); for (let n = 0; n < 4 && !H.G.prompts.length; n++) H.drive(); pick(H, 0, way); if (way === 'Cast') { settle(H); answer(H, 'tp', { p: 1 }); finish(H); expect(life(H, 1)).toBe(38); } } expect(at(H, d)).toBe('ex'); views(H);
});
test('Ripple: you may reveal, and cast each of them', () => {
  const H = table(); setLib(H, 0, 'Surging Sentinels', 'Hill Giant', 'Surging Sentinels', 'Forest', 'Island'); cast(H, 'Surging Sentinels'); finish(H); opt(H, 0, 'Reveal'); opt(H, 0, 'Cast it'); finish(H); while (options(H).includes('Reveal')) opt(H, 0, 'No'); opt(H, 0, 'No'); while (options(H).includes('Reveal')) opt(H, 0, 'No'); expect(count(H, 0, 'Surging Sentinels')).toBe(2); views(H);
});
test('Mindclaw Shaman: everybody sees the hand; Mindleech Mass: only you', () => {
  const H = table(); put(H, 1, 'Divination', 'hand'); put(H, 1, 'Hill Giant', 'hand'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); cast(H, 'Mindclaw Shaman'); finish(H); answer(H, 'tp', { p: 1 }); finish(H); expect(options(H).map(o => o.split(' ')[0])).toEqual(['Divination', 'None']); opt(H, 0, 'Divination'); expect(hand(H)).toBe(2); expect(log(H)).toContain('Hill Giant'); expect(seat(H, 1).gy).toHaveLength(1);
  const K = table(), m = put(K, 0, 'Mindleech Mass'); put(K, 1, 'Divination', 'hand'); put(K, 1, 'Hill Giant', 'hand'); setLib(K, 0, 'Forest', 'Forest', 'Forest'); hit(K, m); finish(K); expect(JSON.stringify(K.view(2))).not.toContain('Divination'); expect(JSON.stringify(K.view(-1))).not.toContain('Divination'); opt(K, 0, 'Hill Giant'); expect(count(K, 0, 'Hill Giant')).toBe(1); expect(log(K)).not.toContain('Divination');
});
test('Extract Brain: the opponent chooses the cards', () => {
  const H = table(); put(H, 1, 'Divination', 'hand'); put(H, 1, 'Hill Giant', 'hand'); setLib(H, 0, 'Forest', 'Forest', 'Forest'); X(H, 'Extract Brain', {}, 1); answer(H, 'tp', { p: 1 }); finish(H); expect(H.G.prompts[0].h).toBe(1); opt(H, 1, 'Hill Giant'); expect(options(H).map(o => o.split(' ')[0])).toEqual(['Hill', 'None']); expect(JSON.stringify(H.view(2))).not.toContain('Hill Giant'); opt(H, 0, 'Hill Giant'); expect(count(H, 0, 'Hill Giant')).toBe(1);
});
test('Dauthi Voidwalker: you choose one of the cards with a void counter and play it', () => {
  const H = table(), d = put(H, 0, 'Dauthi Voidwalker'), a = put(H, 1, 'Serra Angel'), b = put(H, 1, 'Hill Giant'); for (const x of [a, b]) { cast(H, 'Murder'); target(H, x); finish(H); } expect([a, b].map(i => at(H, i))).toEqual(['ex', 'ex']); put(H, 1, 'Shivan Dragon', 'ex');
  activate(H, d, 'a|Ts'); finish(H); expect(options(H)).toHaveLength(2); opt(H, 0, 'Serra Angel'); pool0(H, {}); const r = act(H, 0, 'cast', { id: a.id, o: {} }); finish(H); void r; expect(count(H, 0, 'Serra Angel')).toBe(1); views(H);
});
test('Goliath Daydreamer: your card with a dream counter', () => {
  const H = table(), o = put(H, 0, 'Goliath Daydreamer'); setLib(H, 0, ...Array(9).fill('Forest')); const [, d] = cast(H, 'Divination'); finish(H); expect(at(H, d)).toBe('ex'); put(H, 0, 'Concentrate', 'ex'); act(H, 0, 'atk', { A: [{ id: o.id, def: 1 }] }); finish(H); expect(options(H)).toHaveLength(2); opt(H, 0, 'Divination'); expect(at(H, d)).toBe('gy'); expect(hand(H)).toBe(4);
});
test('Rod of Absorption: the total is at most X', () => {
  const H = table(), o = put(H, 0, 'Rod of Absorption'); setLib(H, 0, ...Array(12).fill('Forest')); const [, a] = cast(H, 'Divination'); finish(H); const [, b] = cast(H, 'Divination'); finish(H); expect([a, b].map(i => at(H, i))).toEqual(['ex', 'ex']); pool(H); act(H, 0, 'abil', { id: o.id, tr: 'aX|Ts', x: 5, g: {} }); finish(H); opt(H, 0, 'Divination'); expect(options(H)).toEqual([]); expect([a, b].map(i => at(H, i)).sort()).toEqual(['ex', 'gy']);
});
test('Kellan Joins Up: the card becomes plotted and is free on a later turn', () => {
  const H = table(), h = put(H, 0, 'Hill Giant', 'hand'), c = put(H, 0, 'Grizzly Bears', 'hand'); cast(H, 'Kellan Joins Up'); finish(H); opt(H, 0, 'Grizzly Bears'); expect(at(H, c)).toBe('ex'); pool0(H, {}); H.G.turns += 4; act(H, 0, 'cast', { id: c.id, o: {} }); finish(H); expect(count(H, 0, 'Grizzly Bears')).toBe(1); void h; views(H);
});
test('Longhorn Sharpshooter: plotted, and you choose the target', () => {
  const H = table(), l = put(H, 0, 'Longhorn Sharpshooter', 'hand'); pool(H); act(H, 0, 'cycle', { id: l.id, tr: 'y3R|', g: {} }); settle(H); answer(H, 'tp', { p: 2 }); finish(H); expect(life(H, 2)).toBe(38); expect(at(H, l)).toBe('ex');
});
test('Beseech the Mirror: face down in exile, and only you know it', () => {
  for (const kick of [0, 1]) {
    const H = table(); setLib(H, 0, 'Serra Angel', 'Hill Giant', 'Forest'); const s = put(H, 0, 'Sol Ring'), h = seat(H).lib[1]; cast(H, 'Beseech the Mirror', kick ? { o: { kick: 1, ch: { S: [s.id] } } } : {}); finish(H); search(H, h); views(H);
    expect(JSON.stringify(H.view(1))).not.toContain('Hill Giant'); if (kick) { opt(H, 0, 'Hill Giant'); expect(count(H, 0, 'Hill Giant')).toBe(1); expect(at(H, s)).toBe('gy'); } else expect(at(H, h)).toBe('hand');
  }
});
test('Torch the Tower: bargained with a token', () => {
  const H = table(), a = put(H, 1, 'Hill Giant'); const t = { id: H.G.nid++, objectId: H.G.nid++, t: 45, tk: 1, o: 0, c: 0 }; seat(H).bf.push(t); kickCast(H, 'Torch the Tower', { S: [t.id] }); target(H, a); scryOff(H); expect(at(H, a)).toBe('ex'); expect(at(H, t)).toBeUndefined();
});
test('Smuggler\'s Buggy: home only if you cast it; a land stays', () => {
  for (const way of ['Hill Giant', 'None']) { const H = table(), b = put(H, 0, 'Smuggler\'s Buggy', 'bf', { ac: 1 }); put(H, 0, 'Hill Giant', 'ex', { av: b.id, fdx: 0 }); hit(H, b); finish(H); opt(H, 0, way); expect(at(H, b)).toBe(way === 'None' ? 'bf' : 'hand'); }
  const K = table(), b = put(K, 0, 'Smuggler\'s Buggy', 'bf', { ac: 1 }); put(K, 0, 'Forest', 'ex', { av: b.id, fdx: 0 }); hit(K, b); finish(K); expect(options(K)).toEqual([]); expect(at(K, b)).toBe('bf');
});
test('Muse Vortex: the rest is sorted into hand and library', () => {
  const H = table(); setLib(H, 0, 'Divination', 'Opt', 'Hill Giant', 'Forest', 'Forest', 'Forest'); const [a, b, c] = seat(H).lib; X(H, 'Muse Vortex', {}, 3); finish(H); opt(H, 0, 'Divination'); expect([a, b, c].map(i => at(H, i))).toEqual(['gy', 'hand', 'lib']);
});
test('Gix: the controller of the creature decides', () => {
  const H = table(), c = put(H, 1, 'Hill Giant'); put(H, 0, 'Gix, Yawgmoth Praetor'); setLib(H, 1, 'Forest', 'Forest'); battle(H, 1, c, 2); finish(H); expect(H.G.prompts[0].h).toBe(1); opt(H, 1, 'Yes'); expect(life(H, 1)).toBe(39); expect(hand(H, 1)).toBe(1);
});
test('Chandra\'s ultimate: free spells from the hand this turn only', () => {
  const H = table(), n = walker(H, 'Chandra, Flame\'s Catalyst', 9); setLib(H, 0, ...Array(9).fill('Hill Giant')); loyalty(H, n, 'L-8'); finish(H); expect(hand(H)).toBe(7); pool0(H, {}); const [a, b] = seat(H).hand; act(H, 0, 'cast', { id: a.id, o: { aw: 0 } }); finish(H); expect(count(H, 0, 'Hill Giant')).toBe(1); H.G.turns += 4; act(H, 0, 'cast', { id: b.id, o: { aw: 0 } }); finish(H); expect(count(H, 0, 'Hill Giant')).toBe(1);
});
test('Omniscience: the additional cost stays (CR 118.9d), and without it the spell can\'t be cast', () => {
  const H = table(); put(H, 0, 'Omniscience'); const a = put(H, 0, 'Grizzly Bears'), b = put(H, 0, 'Hill Giant'); setLib(H, 0, ...Array(9).fill('Forest'));
  const free = (k, o = {}) => { const i = put(H, 0, k, 'hand'); pool0(H, {}); act(H, 0, 'cast', { id: i.id, o: { aw: 0, ...o } }); finish(H); return at(H, i); };
  expect(free('Harrow')).toBe('hand'); expect(free('Altar\'s Reap', { ch: { S: [b.id] } })).toBe('gy'); expect([a, b].map(i => at(H, i))).toEqual(['bf', 'gy']);
  expect(free('Village Rites')).toBe('gy'); expect(at(H, a)).toBe('gy'); expect(free('Village Rites')).toBe('hand'); expect(free('Divination')).toBe('gy');
});
test('Bone Shards for free: the chosen way to pay the additional cost', () => {
  const H = table(); put(H, 0, 'Omniscience'); const b = put(H, 0, 'Hill Giant'), e = put(H, 1, 'Serra Angel'), d = put(H, 0, 'Opt', 'hand'), i = put(H, 0, 'Bone Shards', 'hand'); pool0(H, {});
  act(H, 0, 'cast', { id: i.id, o: { aw: 0, ac: 7 } }); expect(at(H, i)).toBe('hand');
  act(H, 0, 'cast', { id: i.id, o: { aw: 0, ac: 1, ch: { D: [d.id] } } }); target(H, e); finish(H); expect([b, d, e].map(x => at(H, x))).toEqual(['bf', 'gy', 'gy']);
});
test('Thalia: a spell cast without paying its mana cost still costs {1} more', () => {
  for (const n of [3, 4]) {
    const H = table(); put(H, 1, 'Thalia, Guardian of Thraben'); const o = put(H, 0, 'Omnispell Adept'), i = put(H, 0, 'Divination', 'hand'), L = []; setLib(H, 0, 'Forest', 'Forest', 'Forest'); for (let k = 0; k < n; k++) L.push(put(H, 0, 'Island')); pool0(H, {});
    act(H, 0, 'abil', { id: o.id, tr: 'a2U|T', g: {} }); finish(H); if (n === 3) { expect(options(H)).toEqual([]); expect(at(H, i)).toBe('hand'); } else { opt(H, 0, 'Divination'); expect(at(H, i)).toBe('gy'); expect(seat(H).bf.filter(x => x.tap).length).toBe(5); }
  }
});
