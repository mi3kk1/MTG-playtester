import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CORE54', opts:{}, players:['A','B','C','D'].map(name =>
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
function cast(H,i){
  H.card(i).un=0;
  send(H,2,'cast',{id:i.id,o:{}});H.drive();
}
test('58 delayed return to hand keeps resolving card out of graveyard',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Ponder');
  H.card(i).fx=[{tr:'S',op:'i',a:[]}];p.pool={U:1};cast(H,i);
  expect(p.hand.map(h=>h.id)).toEqual([i.id]);expect(p.gy).toHaveLength(0);
});
test('82 revolt reads the battlefield after the removal',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Decommission'),b=permanent(H,2,'Gilded Lotus'),life=p.life;
  p.pool={W:3};cast(H,i);send(H,2,'tg',{t:p.tr[0].id,id:b.id});H.drive();
  expect(p.life-life).toBe(3);
});
function choose(H,pick){
  const P=H.view(2).prompts[0];expect(P?.t).toBe('rulePick');
  send(H,2,'rulePick',{seq:P.seq,pick});H.drive();
}
test('77 chosen color per entry survives replay',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Coldsteel Heart');
  H.card(i).fx=[{tr:'N',op:'chooseColor',a:[]},{tr:'N',op:'chosenMana',a:['1']}];
  p.pool={W:2};cast(H,i);choose(H,3);
  expect(H.G.players[2].bf.find(b=>b.id===i.id)?.chosenColor).toBe('R');
});
test('62 a human divides activated damage across two opposing creatures',()=>{
  const H=table(),p=H.G.players[2],i=permanent(H,2,'Arc Mage');
  permanent(H,0,'Llanowar Elves');permanent(H,1,'Llanowar Elves');
  H.card(i).fx=[{tr:'a2R|T',op:'divide',a:['2','2','c','Creature.oth']}];
  p.pool={R:3};send(H,2,'abil',{id:i.id,tr:'a2R|T'});H.drive();
  expect(H.view(2).prompts[0]?.options.length).toBe(2);
  choose(H,0);choose(H,0);
  expect(H.G.players.slice(0,2).map(p=>p.gy.length)).toEqual([1,1]);
  expect(H.G.players[2].bf[0].tap).toBe(1);
  expect(H.G.players[2].pool.R||0).toBe(0);
});
test('76 only the chosen graveyard is shuffled',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Ponder');
  H.card(i).fx=[{tr:'S',op:'shuffleGY',a:['T']}];p.pool={U:1};
  for(const q of H.G.players)q.gy.push({id:H.G.nid++,k:'Opt',o:q.i,c:q.i});
  cast(H,i);send(H,2,'tp',{t:p.tr[0].id,p:1});H.drive();
  expect(H.G.players.map(q=>q.gy.length)).toEqual([1,0,2,1]);
});
