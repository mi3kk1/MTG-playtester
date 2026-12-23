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
test('85 Access Denied uses the stack mana value for a human caster',()=>{
  const H=table(),g=H.G,p=g.players[2],i=hand(H,2,'Access Denied');
  H.card(i).fx=[fx('C','A'),fx('O','tm','20','Y')];p.pool={U:5};
  const c={k:'Grizzly Bears',o:1,c:1,id:g.nid++,objectId:g.nid++};
  g.stack.push({id:g.nid++,p:1,c,fx:[]});
  g.priority={id:g.stack[0].id,seat:2,wait:'stack',passed:[],seq:1};
  cast(H,i);
  expect(g.players[1].gy[0]?.id).toBe(c.id);
  expect(p.bf.length).toBe(2);expect(g.fault).toBeFalsy();
});
for(const bot of [false,true])for(const disc of [false,true])
test('90 '+(bot?'bot':'human')+' waits for both '+(disc?'discards':'sacrifices'),()=>{
  const H=table(),g=H.G,p=g.players[2],i=hand(H,2,'Ponder'),before=p.life;
  H.card(i).un=0;H.card(i).fx=[disc?fx('Q','1','O'):fx('E','c','1','O','Creature'),fx('H',disc?'discarded':'sacrificed','Y')];
  const picks=[0,1].map(s=>disc?hand(H,s,'Opt'):permanent(H,s,'Grizzly Bears'));
  p.pool={U:1};send(H,2,'cast',{id:i.id,o:{}});
  // A bot announces its effects on the stack. A human builds them on resolution.
  if(bot){
    p.ai=true;
    const spell=g.stack.at(-1);
    spell.fx=H.card(i).fx.map(f=>({...f}));
  }
  for(let n=0;n<2;n++){
    expect(H.drive()).toBe('prompt');const P=g.prompts[0];
    expect(P.t).toBe(disc?'disc':'sac');expect(p.life).toBe(before);
    expect(H.view(P.h).afterChoices).toBeUndefined();
    send(H,P.h,'picked',{ids:[picks[P.h].id]});
  }
  p.ai=false;H.drive();
  expect(p.life-before).toBe(2);expect(g.afterChoices).toBeUndefined();
  expect(p.gy.map(c=>c.id)).toEqual([i.id]);
});
test('87 a discounted target is selected before spending, no free redirection',()=>{
  const H=table(),g=H.G,p=g.players[2],i=hand(H,2,'Bury in Books');
  const a=permanent(H,0,'Hill Giant'),b=permanent(H,1,'Grizzly Bears');
  H.card(i).fx=[{tr:'N',op:'targetLess',a:['Red','3']},fx('K','c','h','1','','Creature')];
  p.pool={U:2};cast(H,i);
  expect(g.players[0].hand[0]?.id).toBe(a.id);
  expect(g.players[1].bf[0].id).toBe(b.id);expect(p.pool.U||0).toBe(0);
});
