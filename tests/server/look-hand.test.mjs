// Request 75: looking at a player's hand. Only the player who looks may ever receive the names.
import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

const SECRET = ['Counterspell', 'Brainstorm', 'Counterspell'];
const SHOWN = [...SECRET].sort();

function table() {
  const H = makeHost();
  H.start({ code: 'LOOK75', opts: {}, players: ['A', 'B', 'C', 'D'].map(name => ({ id: name, name, deck: { text: decks.preList('zul') } })) });
  const g = H.G;
  Object.assign(g, { turns: 3, prompts: [], tasks: [] });
  for (const p of g.players) Object.assign(p, { hand: [], bf: [], tr: [], gy: [], pool: {} });
  return H;
}
function turnOf(H, seat) { H.G.active = seat; H.G.mine = seat + 1; }
function put(H, seat, k, z = 'hand') {
  const g = H.G, i = { k, id: g.nid++, objectId: g.nid++, o: seat, c: seat };
  g.players[seat][z].push(i);
  return i;
}
const act = (H, seat, n, a = {}) => H.onlineAct(seat, n, { decisionId: H.view(seat).decisionId, ...a });
const send = (H, seat, n, a) => expect(act(H, seat, n, a)).toBe('');
// seat casts a spell that looks at a hand and chooses the target
function look(H, seat, target, names = SECRET, who = 'T') {
  for (const k of names) put(H, target, k);
  const i = put(H, seat, 'Ponder');
  H.card(i).un = 0;
  H.card(i).fx = [{ tr: 'S', op: 'lookHand', a: [who] }];
  H.G.players[seat].pool = { U: 1 };
  send(H, seat, 'cast', { id: i.id, o: {} });
  H.drive();
  const t = H.G.players[seat].tr[0];
  expect(t?.f.op).toBe('lookHand');
  return t;
}
const prompt = (H, seat) => H.view(seat).prompts[0];
function private_(H, viewer, target) {
  for (const seat of [-1, 0, 1, 2, 3]) {
    const text = JSON.stringify(H.view(seat));
    expect(text).not.toContain('ruleReplay');
    if (seat === viewer || seat === target) continue;
    for (const k of SECRET) expect(text).not.toContain(k);
    expect(text).not.toContain('privateHand');
    expect(prompt(H, seat)).toEqual({ t: 'waiting', h: viewer });
  }
  if (target !== viewer) { // the owner knows the cards, but learns nothing about the open prompt
    expect(JSON.stringify(H.view(target).prompts)).toBe(JSON.stringify([{ t: 'waiting', h: viewer }]));
  }
}

for (let seat = 0; seat < 4; seat++) test(`seat ${seat} looks, nobody else sees the names`, () => {
  const H = table(), target = (seat + 1) % 4;
  turnOf(H, seat);
  const t = look(H, seat, target);
  send(H, seat, 'tp', { t: t.id, p: target });
  H.drive(); // the target is named while casting, the look comes on resolution
  const P = prompt(H, seat);
  expect(P).toMatchObject({ t: 'rulePick', h: seat, options: ['Continue'], privateHand: { seat: target, names: SHOWN } });
  private_(H, seat, target);
  // the replay record and its signature stay free of names
  expect(JSON.stringify(H.G.ruleReplay)).not.toMatch(/Counterspell|Brainstorm/);
  // coming back after a lost connection means the same view again
  expect(prompt(H, seat)).toEqual(P);
  // wrong seat, old number, invalid option
  expect(act(H, target, 'rulePick', { seq: P.seq, pick: 0 })).not.toBe('');
  expect(act(H, seat, 'rulePick', { seq: P.seq - 1, pick: 0 })).not.toBe('');
  expect(act(H, seat, 'rulePick', { seq: P.seq, pick: 1 })).not.toBe('');
  expect(prompt(H, seat)).toEqual(P);
  const old = H.view(seat).decisionId;
  send(H, seat, 'rulePick', { seq: P.seq, pick: 0 });
  H.drive();
  // gone from the whole game: no prompt, no log line, no memory of the effect; the hand is unchanged
  expect(act(H, seat, 'rulePick', { seq: P.seq, pick: 0, decisionId: old })).not.toBe('');
  expect(JSON.stringify(H.G)).not.toContain('privateHand');
  expect(H.G.players[target].hand.map(i => H.card(i).n)).toEqual(SECRET);
  expect(H.G.log.filter(l => /hand\.$/.test(l.s) && /look/.test(l.s))).toHaveLength(1);
  for (const v of [-1, 0, 1, 2, 3]) if (v !== target) for (const k of SECRET) expect(JSON.stringify(H.view(v))).not.toContain(k);
});

test('an empty hand is shown as empty', () => {
  const H = table();
  turnOf(H, 2);
  const t = look(H, 2, 0, []);
  send(H, 2, 'tp', { t: t.id, p: 0 });
  H.drive();
  expect(prompt(H, 2).privateHand).toEqual({ seat: 0, names: [] });
});

test('targets: opponent only, hexproof, dead or invalid seats', () => {
  const H = table();
  turnOf(H, 2);
  const t = look(H, 2, 0, SECRET, 'O');
  const shield = put(H, 1, 'Leyline of Sanctity', 'bf');
  H.card(shield).fx = [{ tr: 'N', op: 'phx', a: [] }];
  H.G.players[3].dead = true;
  for (const p of [2, 1, 3, 4, -1, '0', null]) {
    act(H, 2, 'tp', { t: t.id, p });
    expect(H.G.players[2].tr.map(x => x.id)).toEqual([t.id]);
    expect(H.G.prompts).toEqual([]);
  }
  send(H, 2, 'tp', { t: t.id, p: 0 });
  H.drive();
  expect(prompt(H, 2).privateHand.names).toEqual(SHOWN);
});

test('"target player" may be yourself, without a prompt', () => {
  const H = table();
  turnOf(H, 2);
  const t = look(H, 2, 2);
  send(H, 2, 'tp', { t: t.id, p: 2 });
  expect(H.G.prompts).toEqual([]);
  expect(H.G.players[2].tr).toEqual([]);
});

test('an enters ability uses the stack and pauses when it resolves', () => {
  const H = table();
  turnOf(H, 2);
  for (const k of SECRET) put(H, 0, k);
  const i = put(H, 2, 'Talas Explorer');
  H.card(i).un = 0;
  H.card(i).fx = [{ tr: 'e', op: 'lookHand', a: ['O'] }];
  H.G.players[2].pool = { U: 2 };
  send(H, 2, 'cast', { id: i.id, o: {} });
  H.drive();
  send(H, 2, 'tp', { t: H.G.players[2].tr[0].id, p: 0 });
  for (let n = 0; n < 9 && !H.G.prompts.length; n++) {
    H.drive();
    if (H.G.prompts.length) break;
    const s = H.G.priority?.seat;
    if (s != null) act(H, s, 'ok');
  }
  expect(prompt(H, 2)).toMatchObject({ t: 'rulePick', privateHand: { seat: 0, names: SHOWN } });
  private_(H, 2, 0);
  send(H, 2, 'rulePick', { seq: prompt(H, 2).seq, pick: 0 });
  H.drive();
  expect(H.G.stack).toEqual([]);
  expect(JSON.stringify(H.G)).not.toContain('privateHand');
});

test('a seat that leaves while looking is continued without the prompt', () => {
  const H = table();
  turnOf(H, 2);
  const t = look(H, 2, 0);
  send(H, 2, 'tp', { t: t.id, p: 0 });
  H.drive();
  H.away(2, 'conn');
  H.drive();
  expect(H.G.prompts.some(P => P.privateHand)).toBe(false);
  expect(H.G.fault).toBeFalsy();
});
