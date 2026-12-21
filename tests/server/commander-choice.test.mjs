import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CMZ004', opts:{}, players:['A','B','C','D'].map(name =>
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

function decisions() {
  const H=table(), g=H.G, p=g.players[2];
  p.gy=[];
  for(const k of ['Rograkh, Son of Rohgahh','Silas Renn, Seeker Adept']){
    const i={id:g.nid++,objectId:g.nid++,k,o:2,c:2,cmd:1};
    p.gy.push(i);
    g.prompts.push({t:'cmz',id:i.id,objectId:i.objectId,h:2,z:'gy',s:k});
  }
  expect(H.drive()).toBe('prompt');
  return H;
}
test('a repeated commander choice cannot answer the next partner decision',()=>{
  const H=decisions();
  const first=H.view(2).prompts[0].objectId;
  expect(H.act(2,'cmzcz',{objectId:first})).toBe('');
  const second=H.view(2).prompts[0].objectId;
  expect(second).not.toBe(first);
  const state=JSON.stringify(H.G);
  expect(H.act(2,'cmzcz',{objectId:first})).not.toBe('');
  expect(H.act(2,'cmzret',{objectId:second})).not.toBe('');
  expect(H.act(2,'skip',{})).not.toBe('');
  expect(JSON.stringify(H.G)).toBe(state);
  expect(H.act(2,'cmzno',{objectId:second})).toBe('');
  expect(H.G.prompts.length).toBe(0);
  expect(H.G.players[2].gy[0].objectId).toBe(second);
});
test('a stale zone object or unrelated choice cannot be consumed',()=>{
  const H=decisions(), P=H.G.prompts[0];
  H.G.players[2].gy[0].objectId++;
  expect(H.act(2,'cmzcz',{objectId:P.objectId})).not.toBe('');
  H.G.prompts=[{t:'disc',h:2,n:1}];
  expect(H.act(2,'cmzno',{objectId:P.objectId})).not.toBe('');
  expect(H.G.prompts[0].t).toBe('disc');
});
