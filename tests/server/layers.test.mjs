import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'PRIO04', opts:{}, players:['A','B','C','D'].map(name =>
    ({id:name, name, deck:{text:decks.preList('zul')}}))});
  const g = H.G;
  g.active = 2;
  g.turns = 3;
  g.mine = 3;
  g.prompts = [];
  g.tasks = [];
  for (const p of g.players) {
    p.hand = [];
    p.bf = [];
    H.act(p.i, 'stops', {full:true});
  }
  return H;
}

test('only the caster chooses the text target and compatible replacements',()=>{
  const H=table(),g=H.G,p=g.players[2];
  const land={id:g.nid++,k:'Island',o:2,c:2};
  const spell={id:g.nid++,k:'Mind Bend',o:2,c:2};
  p.bf.push(land);p.hand.push(spell);p.pool={U:1};
  for(const x of g.players)H.act(x.i,'stops',{full:false});
  H.view(2);
  expect(H.act(2,'cast',{id:spell.id,o:{}})).toBe('');
  expect(H.drive()).toBe('prompt');
  expect(H.owner()).toBe(2);
  const target=H.view(2).prompts[0];
  expect(target.t).toBe('textChoice');
  expect(H.act(1,'textChoice',{seq:target.seq,value:land.id})).toContain('not your decision');
  expect(H.act(2,'textChoice',{seq:target.seq,value:land.id})).toBe('');
  expect(H.drive()).toBe('prompt');
  const P=H.view(2).prompts[0];
  expect(P.id).toBe(land.id);
  const choose=value=>H.act(2,'textChoice',{seq:P.seq,value});
  choose('Island');
  expect(H.view(2).prompts[0].from).toBe('Island');
  choose('Green');
  expect(g.prompts.length).toBe(1);
  choose('Mountain');
  expect(g.prompts.length).toBe(0);
  expect(g.players[2].bf[0].textChanges).toEqual([{from:'Island',to:'Mountain',temporary:false}]);
});
