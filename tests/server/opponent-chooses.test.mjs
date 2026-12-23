// Request 104: "reveal the top N cards, an opponent chooses K of them" (ocr). The caster chooses the opponent,
// that opponent chooses the cards; only the asked seat gets each question.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table(ai = []) {
  const H = makeHost();
  H.start({ code: 'OCR104', opts: {}, players: ['A', 'B', 'C', 'D'].map((name, i) => ({ id: name, name, ai: ai.includes(i), deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [] });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], ex: [], lib: [], pool: {} });
  return H;
}
function put(H, seat, k, z = 'hand') {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a = {}) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
const send = (H, seat, n, a) => expect(act(H, seat, n, a)).toBe('');
const prompt = (H, seat) => H.view(seat).prompts[0];
function cast(H, seat, fx) {
  H.G.active = seat; H.G.mine = seat + 1;
  const i = put(H, seat, 'Ponder');
  H.card(i).un = 0;
  H.card(i).fx = fx.map(([op, ...a]) => ({ tr: 'S', op, a }));
  H.G.players[seat].pool = { U: 1 };
  send(H, seat, 'cast', { id: i.id, o: {} });
  H.drive();
}
function answer(H, seat, options, pick) {
  const P = prompt(H, seat);
  expect(P).toMatchObject({ t: 'rulePick', h: seat, options });
  for (const other of [0, 1, 2, 3]) if (other !== seat) expect(prompt(H, other)?.t).not.toBe('rulePick');
  send(H, seat, 'rulePick', { seq: P.seq, pick });
  H.drive();
}
const names = z => z.map(i => i.k).sort();
const top3 = H => ['Island', 'Lightning Bolt', 'Craw Wurm'].map(k => put(H, 0, k, 'lib'));

test('Murmurs from Beyond: you choose the opponent, they choose the card for your graveyard, the rest go to your hand', () => {
  const H = table();
  top3(H); put(H, 0, 'Forest', 'lib');
  cast(H, 0, [['ocr', '3', '1', 'g', 'h']]);
  answer(H, 0, ['B', 'C', 'D'], 1);            // seat 0 picks C
  answer(H, 2, ['Island', 'Lightning Bolt', 'Craw Wurm'], 1);
  const P = H.G.players[0];
  expect(names(P.gy.filter(i => i.k !== 'Ponder'))).toEqual(['Lightning Bolt']);
  expect(names(P.hand)).toEqual(['Craw Wurm', 'Island']);
  expect(P.lib.map(i => i.k)).toEqual(['Forest']);
  expect(H.G.prompts.length).toBe(0);
});

test('two cards to the hand, the rest exiled; the chosen card never comes from outside the revealed ones', () => {
  const H = table();
  top3(H);
  cast(H, 0, [['ocr', '3', '2', 'h', 'e']]);
  answer(H, 0, ['B', 'C', 'D'], 0);
  const P1 = prompt(H, 1);
  expect(act(H, 1, 'rulePick', { seq: P1.seq, pick: 7 })).not.toBe('');   // out of range
  answer(H, 1, ['Island', 'Lightning Bolt', 'Craw Wurm'], 0);
  answer(H, 1, ['Lightning Bolt', 'Craw Wurm'], 1);
  const P = H.G.players[0];
  expect(names(P.hand)).toEqual(['Craw Wurm', 'Island']);
  expect(names(P.ex)).toEqual(['Lightning Bolt']);
});

test('Thran Tome: the chosen card goes to the graveyard, the rest stay on top, then you draw two', () => {
  const H = table();
  top3(H); put(H, 0, 'Forest', 'lib');
  cast(H, 0, [['ocr', '3', '1', 'g', 't'], ['D', '2', 'Y']]);
  answer(H, 0, ['B', 'C', 'D'], 2);
  answer(H, 3, ['Island', 'Lightning Bolt', 'Craw Wurm'], 0);
  const P = H.G.players[0];
  expect(names(P.gy.filter(i => i.k !== 'Ponder'))).toEqual(['Island']);
  expect(names(P.hand)).toEqual(['Craw Wurm', 'Lightning Bolt']);
  expect(P.lib.map(i => i.k)).toEqual(['Forest']);
});

test('a computer opponent chooses by itself and keeps the best card away from your hand', () => {
  const H = table([1, 2, 3]);
  top3(H);
  cast(H, 0, [['ocr', '3', '1', 'g', 'h']]);
  answer(H, 0, ['B', 'C', 'D'], 0);
  expect(H.G.prompts.filter(p => p.t === 'rulePick').length).toBe(0);
  const P = H.G.players[0];
  expect(P.hand.length).toBe(2);
  expect(P.gy.filter(i => i.k !== 'Ponder').length).toBe(1);
});

const five = H => ['Island', 'Lightning Bolt', 'Craw Wurm', 'Counterspell', 'Forest'].map(k => put(H, 0, k, 'lib'));
const PILES = ['Pile 1', 'Pile 2'];

test('Steam Augury: you separate, the opponent you name chooses the pile for your hand', () => {
  const H = table();
  five(H); put(H, 0, 'Swamp', 'lib');
  cast(H, 0, [['pile', '5', 'y', 'h', 'g']]);
  answer(H, 0, ['B', 'C', 'D'], 2);                 // D chooses
  for (const pick of [0, 1, 1, 0, 1]) answer(H, 0, PILES, pick); // you separate
  const P = prompt(H, 3);
  expect(P.options).toEqual(['Pile 1: Island, Counterspell', 'Pile 2: Lightning Bolt, Craw Wurm, Forest']);
  answer(H, 3, P.options, 0);
  const me = H.G.players[0];
  expect(names(me.hand)).toEqual(['Counterspell', 'Island']);
  expect(names(me.gy.filter(i => i.k !== 'Ponder'))).toEqual(['Craw Wurm', 'Forest', 'Lightning Bolt']);
  expect(me.lib.map(i => i.k)).toEqual(['Swamp']);
  expect(H.G.prompts.length).toBe(0);
});

test('Fact or Fiction form: the opponent separates, you choose; a pile may be empty', () => {
  const H = table();
  five(H);
  cast(H, 0, [['pile', '5', 'o', 'h', 'g']]);
  answer(H, 0, ['B', 'C', 'D'], 0);                 // B separates
  for (let j = 0; j < 5; j++) answer(H, 1, PILES, 1); // all five in pile 2
  const P = prompt(H, 0);
  expect(P.options[0]).toBe('Pile 1: nothing');
  answer(H, 0, P.options, 1);
  const me = H.G.players[0];
  expect(me.hand.length).toBe(5);
  expect(me.gy.filter(i => i.k !== 'Ponder').length).toBe(0);
});

test('Epiphany at the Drownyard: X plus one cards', () => {
  const H = table();
  five(H);
  H.G.active = 0; H.G.mine = 1;
  const i = put(H, 0, 'Ponder');
  H.card(i).un = 0;
  H.card(i).fx = [{ tr: 'S', op: 'pile', a: ['X+1', 'y', 'h', 'g'] }];
  H.card(i).x = 1;
  H.G.players[0].pool = { U: 1 };
  // resolve directly with X = 2: three cards are separated
  H.G.stack.push({ p: 0, c: i, id: i.id, x: 2, fx: H.card(i).fx, g: 1 });
  H.G.players[0].hand = H.G.players[0].hand.filter(x => x !== i);
  H.drive();
  answer(H, 0, ['B', 'C', 'D'], 0);
  for (let j = 0; j < 3; j++) answer(H, 0, PILES, j % 2);
  expect(prompt(H, 1).options.length).toBe(2);
  answer(H, 1, prompt(H, 1).options, 1);
  const me = H.G.players[0];
  expect(names(me.hand)).toEqual(['Lightning Bolt']);
  expect(me.lib.map(i => i.k)).toEqual(['Counterspell', 'Forest']);
});

test('computer opponent separating: the best card alone, and you get to choose', () => {
  const H = table([1, 2, 3]);
  five(H);
  cast(H, 0, [['pile', '5', 'o', 'h', 'g']]);
  answer(H, 0, ['B', 'C', 'D'], 0);
  const P = prompt(H, 0);
  expect(P.options.length).toBe(2);
  const sizes = P.options.map(o => o.split(': ')[1].split(', ').length).sort();
  expect(sizes).toEqual([1, 4]);
});

test('everyone sees the revealed cards while a pile or card question is open (review of PR 7)', () => {
  const H = table();
  five(H);
  cast(H, 0, [['pile', '5', 'o', 'h', 'g']]);
  const all = ['Island', 'Lightning Bolt', 'Craw Wurm', 'Counterspell', 'Forest'];
  // the caster's question about the opponent already names the cards
  for (const k of all) expect(JSON.stringify(H.view(0).prompts[0])).toContain(k);
  answer(H, 0, ['B', 'C', 'D'], 0);
  // the separating player sees all five at the first question, the waiting seats see them too
  const first = prompt(H, 1);
  for (const k of all) expect(first.title).toContain(k);
  for (const seat of [0, 2, 3]) {
    const w = prompt(H, seat);
    expect(w.t).toBe('waiting');
    for (const k of all) expect(w.pub).toContain(k);
  }
  answer(H, 1, PILES, 0);
  expect(prompt(H, 1).title).toContain('pile 1: Island');
});

test('ocr: the waiting caster sees the revealed cards; the bottom-of-library pile is named right', () => {
  const H = table();
  top3(H);
  cast(H, 0, [['ocr', '3', '1', 'g', 'h']]);
  answer(H, 0, ['B', 'C', 'D'], 1);
  const w = prompt(H, 0);
  expect(w.t).toBe('waiting');
  for (const k of ['Island', 'Lightning Bolt', 'Craw Wurm']) expect(w.pub).toContain(k);
  answer(H, 2, ['Island', 'Lightning Bolt', 'Craw Wurm'], 0);
  const H2 = table();
  five(H2);
  cast(H2, 0, [['pile', '2', 'o', 'b', 'g']]);
  answer(H2, 0, ['B', 'C', 'D'], 0);
  answer(H2, 1, PILES, 0); answer(H2, 1, PILES, 1);
  expect(prompt(H2, 0).title).toContain('the bottom of the library');
});
