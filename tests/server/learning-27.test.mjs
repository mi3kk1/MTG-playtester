import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CORE27', opts:{}, players:['A','B','C','D'].map(name =>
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
// Isolated rule fixtures in each host. Production card data belongs to learning.
function hand(H,seat,k){
  const g=H.G,i={k,id:g.nid++,objectId:g.nid++,o:seat,c:seat};
  g.players[seat].hand.push(i);return i;
}
function rules(H,i,...fx){H.card(i).un=0;H.card(i).fx=fx}
const op=(tr,op,...a)=>({tr,op,a});
function send(H,seat,n,a={}){
  const v=H.view(seat);
  expect(H.onlineAct(seat,n,{...a,decisionId:v.decisionId})).toBe('');
}
const cast=(H,i,o={})=>send(H,i.c,'cast',{id:i.id,o});
function choose(H,pick){
  expect(H.drive()).toBe('prompt');
  const P=H.view(2).prompts[0];
  expect(P.t).toBe('rulePick');
  send(H,2,'rulePick',{seq:P.seq,pick});
}

test('split before paying, then resolve both shares online',()=>{
  const H=table(),i=hand(H,2,'Forked Bolt');
  rules(H,i,op('S','divide','2','2'));
  permanent(H,0,'Llanowar Elves');permanent(H,1,'Llanowar Elves');
  H.G.players[2].pool={R:1};
  cast(H,i);
  const first=H.view(2).prompts[0];
  const elves=H.G.players.slice(0,2).map(p=>({cardId:p.bf[0].id,objectId:p.bf[0].objectId}));
  expect(first.optionTargets).toEqual([...elves,...[0,1,2,3].map(seat=>({seat}))]);
  expect(first.options.length).toBe(first.optionTargets.length);
  expect(H.view(1).prompts[0]).toEqual({t:'waiting',h:2});
  choose(H,0);
  expect(H.drive()).toBe('prompt');
  expect(H.view(2).prompts[0].optionTargets).toBeUndefined();
  choose(H,0);
  expect(H.drive()).toBe('prompt');
  const second=H.view(2).prompts[0];
  expect(second.optionTargets[0]).toEqual(elves[1]);
  expect(second.optionTargets).not.toContainEqual(elves[0]);
  expect(second.seq).not.toBe(first.seq);
  choose(H,0);
  H.drive();
  expect(H.G.players.slice(0,2).map(p=>p.gy.length)).toEqual([1,1]);
});
test('Hellkite trigger maps the two identical Angels and the player seats',()=>{
  const H=table(),i=hand(H,2,'Bogardan Hellkite');
  rules(H,i,op('e','divide','5'));
  const angels=[0,1].map(s=>permanent(H,s,'Serra Angel'));
  H.G.players[2].pool={R:8};
  cast(H,i);
  expect(H.drive()).toBe('prompt');
  const P=H.view(2).prompts[0];
  expect(P.title).toContain('5 damage left');
  for(const a of angels)expect(P.optionTargets).toContainEqual({cardId:a.id,objectId:a.objectId});
  const j=P.optionTargets.findIndex(t=>t.seat===0);
  expect(j).toBeGreaterThanOrEqual(0);
  const life=H.G.players[0].life;
  choose(H,j);choose(H,4);H.drive();
  expect(H.G.players[0].life).toBe(life-5);
});
test('human chooses second Ring-bearer',()=>{
  const H=table(),i=hand(H,2,'Ponder');
  rules(H,i,op('S','rng'));
  permanent(H,2,'Grizzly Bears');permanent(H,2,'Llanowar Elves');
  H.G.players[2].pool={U:1};
  cast(H,i);expect(H.drive()).toBe('prompt');
  expect(H.view(2).prompts[0].optionTargets.map(t=>t.cardId)).toEqual(H.G.players[2].bf.map(i=>i.id));
  choose(H,1);H.drive();
  expect(H.G.players[2].bf.map(i=>!!i.ring)).toEqual([false,true]);
});
test('instant counter can select the lower spell and leave the top one',()=>{
  const H=table(),g=H.G,h=hand(H,2,'Dispel');
  rules(H,h,op('S','C','A','','Instant'));
  g.players[2].pool={U:1};
  for(const seat of [0,1]){
    const c={k:'Opt',o:seat,c:seat,id:g.nid++,objectId:g.nid++};
    g.stack.push({id:g.nid++,p:seat,c,fx:[]});
  }
  g.priority={id:g.stack.at(-1).id,seat:2,wait:'stack',passed:[],seq:1};
  const lower=g.stack[0].id;
  cast(H,h);
  expect(H.view(2).prompts[0].optionTargets[1]).toEqual({cardId:g.stack[0].c.id,objectId:g.stack[0].c.objectId,stackId:lower});
  choose(H,1);
  expect(H.G.stack.at(-1).ctr).toBe(lower);
});
test('prepared spell with an original printed back is available to its controller',()=>{
  const H=table(),i=hand(H,2,'Adventurous Eater');
  rules(H,i,op('N','prepared'));
  H.G.players[2].pool={B:4};
  cast(H,i);H.drive();
  const p=H.G.players[2],copy=p.ex.find(h=>h.preparedBy===i.id);
  expect(H.card(copy).n).toBe('Have a Bite');
  cast(H,copy);
  expect(p.ex.length).toBe(0);
  expect(!!p.bf[0].prepared).toBe(false);
});
