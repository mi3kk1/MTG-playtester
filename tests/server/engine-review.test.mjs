import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CORE84', opts:{}, players:['A','B','C','D'].map(name =>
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

const fx=(op,...a)=>({tr:'S',op,a});

function trigger(H){
  // Seat 2 activates Spiketail Hatchling against a person's spell.
  const g=H.G,s=permanent(H,2,'Spiketail Hatchling');
  const c={k:'Grizzly Bears',o:1,c:1,id:g.nid++,objectId:g.nid++},t={id:g.nid++,p:1,c,fx:[]};
  g.stack.push(t);
  g.stack.push({id:g.nid++,p:2,c:{...s},trig:1,ab:1,it:{ctr:t.id},fx:[H.card(s).fx.find(f=>f.op==='C')],ok:true});
  return t;
}
for(const pays of [true,false])test('85 the spell\'s controller may '+(pays?'pay':'decline')+' for a counter ability',()=>{
  const H=table(),g=H.G;g.players[1].pool={C:1};
  const t=trigger(H);
  expect(H.drive()).toBe('prompt');
  expect(g.prompts[0]).toMatchObject({t:'counterPay',h:1,cost:1});
  if(pays)send(H,1,'payun');else send(H,1,'skip');
  for(let n=0;n<8&&g.stack.length;n++){H.drive();if(g.priority)send(H,g.priority.seat,'ok')}
  expect(g.stack).toHaveLength(0);
  expect(g.players[1].bf.some(i=>i.id===t.c.id)).toBe(pays);
  expect(g.players[1].gy.some(i=>i.id===t.c.id)).toBe(!pays);
  expect(g.players[1].pool.C||0).toBe(pays?0:1);
  expect(g.fault).toBeFalsy();
});
test('84 the entry record hides a face-down creature from the other seats',()=>{
  const H=table(),g=H.G,k='Exalted Angel';
  g.players[2].etl={t:g.turns,L:[{id:1,k,vr:'fd',c:2,o:2},{id:2,k:'Opt',c:2,o:2}]};
  const seen=s=>H.view(s).players[2].etl.L.map(i=>i.k);
  expect(seen(2)[0]).toBe(k);
  for(const s of [0,1,3]){expect(seen(s)[0]).not.toBe(k);expect(seen(s)[1]).toBe('Opt')}
});
test('90 a waiting choice survives saving and the chooser leaving',()=>{
  const H=table(),g=H.G,p=g.players[2],i=hand(H,2,'Ponder'),before=p.life;
  H.card(i).un=0;H.card(i).fx=[fx('E','c','1','O','Creature'),fx('H','sacrificed','Y')];
  for(const s of [0,1])permanent(H,s,'Grizzly Bears');
  p.pool={U:1};send(H,2,'cast',{id:i.id,o:{}});
  p.ai=true;g.stack.at(-1).fx=H.card(i).fx.map(f=>({...f}));
  expect(H.drive()).toBe('prompt');
  expect(JSON.parse(JSON.stringify(g)).afterChoices).toEqual(g.afterChoices);
  H.leave(g.prompts[0].h);H.drive();
  for(let n=0;n<4&&g.prompts[0]?.t==='sac';n++){
    const h=g.prompts[0].h;send(H,h,'picked',{ids:[g.players[h].bf[0].id]});H.drive();
  }
  p.ai=false;H.drive();
  expect(g.afterChoices).toBeUndefined();expect(g.fault).toBeFalsy();
  expect(p.life-before).toBeGreaterThanOrEqual(1);
  expect(p.gy.filter(c=>c.id===i.id)).toHaveLength(1);
});
