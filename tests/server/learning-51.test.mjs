import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CORE51', opts:{}, players:['A','B','C','D'].map(name =>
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
    p.tr=[];p.gy=[];p.pool={};
  }
  return H;
}


function permanent(H,seat,k,extra={}){
  const g=H.G,i={k,id:g.nid++,objectId:g.nid++,o:seat,c:seat,...extra};
  g.players[seat].bf.push(i);return i;
}
function hand(H,seat,k){
  const g=H.G,i={k,id:g.nid++,objectId:g.nid++,o:seat,c:seat};
  g.players[seat].hand.push(i);return i;
}
function send(H,seat,n,a={}){
  const v=H.view(seat);
  expect(H.onlineAct(seat,n,{...a,decisionId:v.decisionId})).toBe('');
}
test('normal Rift Bolt resolves to graveyard at a human table',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Rift Bolt'),b=permanent(H,0,'Grizzly Bears');
  p.pool={R:3};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  send(H,2,'tg',{t:p.tr[0].id,id:b.id});H.drive();
  expect(p.ex.length).toBe(0);expect(p.gy[0].id).toBe(i.id);
  expect(H.G.players[0].gy[0].id).toBe(b.id);
});
test('Brightmare uses the chosen creature power online',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Brightmare'),b=permanent(H,0,'Serra Angel'),before=p.life;
  p.pool={W:3};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  send(H,2,'tg',{t:p.tr[0].id,id:b.id});H.drive();
  expect(!!b.tap).toBe(true);expect(p.life-before).toBe(4);
});
test('Phalanx Tactics excludes the selected creature online',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Phalanx Tactics'),a=permanent(H,2,'Grizzly Bears'),b=permanent(H,2,'Grizzly Bears');
  p.pool={W:2};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  send(H,2,'tg',{t:p.tr[0].id,id:b.id});H.drive();
  expect([a.mp,b.mp]).toEqual([1,2]);
});
