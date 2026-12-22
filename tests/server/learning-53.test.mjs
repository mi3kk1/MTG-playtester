import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CORE53', opts:{}, players:['A','B','C','D'].map(name =>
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
for(const count of [0,1,6,7])test('Ancestral Tribute counts '+count+' prior cards',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Ancestral Tribute'),before=p.life;
  for(let n=0;n<count;n++)p.gy.push({k:'Opt',id:H.G.nid++,o:2,c:2});
  p.pool={W:7};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  expect(p.life-before).toBe(count*2);
  expect(p.gy.map(x=>x.id).filter(id=>id===i.id)).toHaveLength(1);
});
test('spell remains outside graveyard while waiting for target, then moves once',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Rift Bolt'),b=permanent(H,0,'Grizzly Bears');
  p.pool={R:3};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  expect(p.gy).toHaveLength(0);
  send(H,2,'tg',{t:p.tr[0].id,id:b.id});H.drive();
  expect(p.gy.map(x=>x.id)).toEqual([i.id]);
});
for(const manual of [true,false])test('Pooling Venom triggers once on '+(manual?'manual':'automatic')+' tap',()=>{
  const H=table(),p=H.G.players[2],land=permanent(H,2,'Forest'),before=p.life;
  const aura=permanent(H,0,'Pooling Venom',{at:land.id});H.G.at=1;
  H.card(aura).fx=[{tr:'xbt',op:'L',a:['2','X']}];
  if(manual)send(H,2,'tap',{id:land.id});
  else send(H,2,'cast',{id:hand(H,2,'Llanowar Elves').id,o:{}});
  H.drive();
  expect(!!land.tap).toBe(true);
  expect(before-p.life).toBe(2);expect(H.G.players[0].life).toBe(before);
});
for(const n of [6,7])test('Cabal Ritual checks threshold at '+n+' prior cards',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Cabal Ritual');
  for(let k=0;k<n;k++)p.gy.push({k:'Opt',id:H.G.nid++,o:2,c:2});
  p.pool={B:2};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  expect(p.pool.B).toBe(n===6?3:5);expect(p.gy).toHaveLength(n+1);
});
test('a mana creature triggers its own bt only when becoming tapped',()=>{
  const H=table(),p=H.G.players[2],i=permanent(H,2,'Llanowar Elves'),before=p.life;
  H.card(i).fx=[...H.card(i).fx,{tr:'bt',op:'H',a:['1']}];
  send(H,2,'tap',{id:i.id});H.drive();expect(p.life-before).toBe(1);
  send(H,2,'tap',{id:i.id});H.drive();expect(p.life-before).toBe(1);
});
test('no legal target still finishes the spell',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Rift Bolt');
  H.card(i).fx=[{tr:'S',op:'K',a:['c','#3','1']}];
  p.pool={R:3};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  expect(p.gy.map(x=>x.id)).toEqual([i.id]);expect(H.G.spellEnds).toBeUndefined();
});
test('rebound waits for the selected creature to blink online',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Ephemerate'),b=permanent(H,2,'Grizzly Bears'),old=b.objectId;
  p.pool={W:1};send(H,2,'cast',{id:i.id,o:{}});H.drive();
  expect(p.ex).toHaveLength(0);
  send(H,2,'tg',{t:p.tr[0].id,id:b.id});H.drive();
  expect(p.bf.find(x=>x.id===b.id).objectId).not.toBe(old);
  expect(p.ex.find(x=>x.id===i.id).rbd).toBe(1);
  expect(p.gy).toHaveLength(0);
});
