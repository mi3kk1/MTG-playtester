import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

test('legend rule asks the controller, ignores indestructible and preserves other seats', () => {
  const H=makeHost();
  H.start({code:'SBA123',opts:{},players:['A','B','C','D'].map(name=>
    ({id:name,name,deck:{text:decks.preList('zul')}}))});
  const g=H.G;
  g.active=2;g.turns=3;g.mine=3;g.prompts=[];g.tasks=[];
  const legend=(i)=>({id:g.nid++,k:'Avacyn, Angel of Hope',o:i,c:i});
  const keep=legend(2), other=legend(2), theirs=legend(1);
  g.players[2].bf=[keep,other];
  g.players[1].bf=[theirs];
  H.act(2,'stops',{b:{}});
  expect(H.drive()).toBe('prompt');
  expect(H.owner()).toBe(2);
  expect(g.prompts[0].t).toBe('legend');
  H.view(2);
  expect(H.act(2,'skip',{})).toContain('legendary');
  expect(H.act(2,'legend',{id:keep.id})).toBe('');
  expect(g.players[2].bf.map(i=>i.id)).toEqual([keep.id]);
  expect(g.players[2].gy.some(i=>i.id===other.id)).toBe(true);
  expect(g.players[1].bf.map(i=>i.id)).toEqual([theirs.id]);
  expect(H.drive()).toBe('main');
});
