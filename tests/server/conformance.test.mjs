import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'STEP06', opts:{}, players:['A','B','C','D'].map(name =>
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
function trigger(H,p,fx,src){
  const g=H.G;
  g.stack.push({id:g.nid++,p,trig:1,hum:1,ok:1,c:src||{id:g.nid++,o:p,c:p,k:'Sol Ring'},fx});
}
function choice(H,seat,pick){
  expect(H.drive()).toBe('prompt');
  expect(H.owner()).toBe(seat);
  const P=H.view(seat).prompts[0];
  expect(P.t).toBe('rulePick');
  expect(H.view((seat+1)%4).prompts[0].t).toBe('waiting');
  expect(H.view(seat).ruleReplay).toBeUndefined();
  const a={seq:P.seq,pick};
  expect(H.act((seat+1)%4,'rulePick',a)).not.toBe('');
  expect(H.act(seat,'rulePick',a)).toBe('');
  expect(H.act(seat,'rulePick',a)).not.toBe('');
}
for(const [mode,zone] of [['h','hand'],['t','lib'],['s','lib']]){
  for(const pick of [0,1])test('commander replacement before '+zone+' '+mode+' '+pick,()=>{
    const H=table(),x=permanent(H,1,'Serra Angel',{cmd:1,o:3});
    trigger(H,2,[{tr:'e',op:'K',a:['c',mode],tg:x.id},{tr:'e',op:'H',a:['2','Y']}]);
    expect(H.drive()).toBe('prompt');
    expect(H.G.players[1].bf[0].id).toBe(x.id);
    expect(H.G.players[2].life).toBe(40);
    choice(H,3,pick);
    H.drive();
    const p=H.G.players[3];
    expect(p[pick?zone:'cmd'].some(c=>c.id===x.id)).toBe(true);
    expect(p[pick?'cmd':zone].some(c=>c.id===x.id)).toBe(false);
    expect(H.G.players[2].life).toBe(42);
    expect(H.G.prompts.length).toBe(0);
  });
}
test('two replacement decisions replay one resolution with no partial commits',()=>{
  const H=table();
  permanent(H,2,'Angel of Vitality');permanent(H,2,'Boon Reflection');
  trigger(H,2,[{tr:'e',op:'H',a:['2','Y']},{tr:'e',op:'H',a:['1','Y']}]);
  choice(H,2,1);
  expect(H.drive()).toBe('prompt');
  expect(H.G.players[2].life).toBe(40);
  choice(H,2,0);
  H.drive();
  expect(H.G.players[2].life).toBe(49);
});
test('controller orders counter replacements',()=>{
  const H=table(),x=permanent(H,2,'Llanowar Elves');
  permanent(H,2,'Hardened Scales');permanent(H,2,'Branching Evolution');
  trigger(H,2,[{tr:'e',op:'P',a:['1','T'],tg:x.id}]);
  choice(H,2,1);H.drive();
  expect(H.G.players[2].bf[0].p1).toBe(3);
});
test('damaged player orders damage replacements',()=>{
  const H=table(),x=permanent(H,2,'Goblin Guide');
  permanent(H,2,'Furnace of Rath');permanent(H,2,'Mechanized Warfare');
  trigger(H,2,[{tr:'e',op:'K',a:['c','#2'],tf:1}],x);
  choice(H,1,1);H.drive();
  expect(H.G.players[1].life).toBe(34);
});
test('optional token trigger can be declined',()=>{
  const H=table(),oak=permanent(H,2,'Scurry Oak');
  trigger(H,2,H.card(oak).fx.filter(f=>f.tr==='pcs'),oak);
  choice(H,2,1);H.drive();
  expect(H.G.players[2].bf.length).toBe(1);
  expect(H.G.over).toBeFalsy();
});
test('draw stop precedes chapter advancement and mana expires at boundaries',()=>{
  const H=table(),g=H.G,p=g.players[2];
  const saga=permanent(H,2,'The Eldest Reborn',{lo:1});
  permanent(H,1,'Ashling, Flame Dancer');
  g.players[1].pool={R:2,U:1};p.pool={G:1};
  H.act(2,'stops',{b:{2:4}});
  g.mine=0;g.tasks=[{t:'t2',p:2}];
  expect(H.drive()).toBe('stop');
  expect(saga.lo).toBe(1);
  expect(p.hand.length).toBe(1);
  expect(p.pool).toEqual({});
  expect(g.players[1].pool).toEqual({R:2});
  H.act(2,'pass',{});H.drive();
  expect(saga.lo).toBe(2);
});
test('cleanup waits for a valid discard before expiring effects',()=>{
  const H=table(),g=H.G,p=g.players[2];
  const x=permanent(H,2,'Serra Angel',{mp:3,dmg:2});
  p.hand=p.lib.splice(0,8);
  g.mine=0;g.tasks=[{t:'end2',p:2}];
  expect(H.drive()).toBe('prompt');
  H.view(2);
  expect(x.mp).toBe(3);
  H.act(2,'picked',{ids:[]});
  expect(g.prompts[0].cleanup).toBe(true);
  expect(H.act(2,'picked',{ids:[p.hand[0].id]})).toBe('');
  expect(x.mp).toBe(0);
  expect(x.dmg).toBe(0);
  expect(g.tasks[0].t).toBe('turn');
});

test('dredge is chosen before the top card is revealed and replaces just one draw',()=>{
  const H=table(),g=H.G,p=g.players[2];
  const d={k:'Dakmor Salvage',id:g.nid++,o:2,c:2};
  p.gy.push(d);
  const old=p.lib.map(i=>i.id);
  trigger(H,2,[{tr:'e',op:'D',a:['2','Y']}]);
  expect(H.drive()).toBe('prompt');
  expect(H.G.players[2].hand.length).toBe(0);
  expect(H.G.players[2].lib.map(i=>i.id)).toEqual(old);
  expect(H.view(2).players[2].lib[0].k).toBe('Face-down card');
  choice(H,2,1);H.drive();
  expect(H.G.players[2].hand.map(i=>i.id)).toEqual([d.id,old[2]]);
  expect(H.G.players[2].dw).toBe(1);
});
test('prevention can precede doubling and spends the shield once',()=>{
  const H=table(),g=H.G;
  permanent(H,2,'Furnace of Rath');
  g.players[1].pvn={t:g.turns,n:1};
  trigger(H,2,[{tr:'e',op:'K',a:['c','#3'],tf:1}]);
  choice(H,1,1);H.drive();
  expect(H.G.players[1].life).toBe(36);
  expect(H.G.players[1].pvn.n).toBe(0);
});
test('timeout answers once and reconnect cannot repeat the choice',()=>{
  const H=table();
  permanent(H,2,'Angel of Vitality');permanent(H,2,'Boon Reflection');
  trigger(H,2,[{tr:'e',op:'H',a:['2','Y']}]);
  expect(H.drive()).toBe('prompt');
  const P=H.view(2).prompts[0];
  H.away(2,'conn');H.drive(100);
  expect(H.act(2,'back',{})).toBe('');
  expect(H.act(2,'rulePick',{seq:P.seq,pick:1})).not.toBe('');
  expect(H.G.players[2].life).toBe(46);
});
test('cleanup with a discard trigger schedules another cleanup',()=>{
  const H=table(),g=H.G,p=g.players[2];
  permanent(H,2,'Glint-Horn Buccaneer');
  p.hand=p.lib.splice(0,8);
  g.mine=0;g.tasks=[{t:'end2',p:2}];
  expect(H.drive()).toBe('prompt');H.view(2);
  expect(H.act(2,'picked',{ids:[p.hand[0].id]})).toBe('');
  expect(H.G.tasks[0].t).toBe('end2');
  expect(H.G.players[2].tr.length).toBeGreaterThan(0);
});

test('closed landfall loop draws only after a response window',()=>{
  const H=table(),g=H.G;
  const source=permanent(H,0,'Sporemound');
  permanent(H,0,'Life and Limb');
  g.players[0].ai=true;
  const f=H.card(source).fx.find(f=>f.tr==='n');
  H.act(2,'stops',{b:{}});
  trigger(H,0,[f],source);
  for(const seat of [2,3,1]){
    expect(H.drive(2000)).toBe('stack');
    expect(H.owner()).toBe(seat);
    expect(H.G.over).toBeFalsy();
    expect(H.act(seat,'ok',{})).toBe('');
  }
  expect(H.drive()).toBe('over');
  expect(H.G.over.draw).toBe(true);
});
test('a command giving a commander a library destination resumes once',()=>{
  const H=table(),g=H.G,p=g.players[2];
  const c={k:'Ghalta, Primal Hunger',o:2,c:2,cmd:1,id:g.nid++,objectId:g.nid++};
  p.hand.push(c);g.prompts.push({t:'bottom',n:1,h:2});
  H.view(2);
  expect(H.act(2,'picked',{ids:[c.id]})).toBe('');
  expect(H.G.players[2].hand[0].id).toBe(c.id);
  choice(H,2,0);
  expect(H.G.players[2].cmd.filter(i=>i.id===c.id).length).toBe(1);
  expect(H.G.players[2].lib.some(i=>i.id===c.id)).toBe(false);
  expect(H.G.prompts.length).toBe(0);
});

function attack(H,k='Serra Angel',def=0){
  const g=H.G,a=permanent(H,2,k,{tap:1});
  g.mine=0;
  g.cb={p:2,atks:[{id:a.id,def}],bl:{},s:0};
  g.tasks=[{t:'block'},{t:'nj'},{t:'dmg'},{t:'mine',p:2}];
}
test('smart skips impossible declarations but deals damage',()=>{
  for(const [k,b] of [['Serra Angel',null],['Serra Angel','Grizzly Bears'],['Grizzly Bears','tapped'],['Boggart Brute','Grizzly Bears']]){
    const H=table(),g=H.G,life=g.players[0].life;
    attack(H,k);
    if(b)permanent(H,0,b==='tapped'?'Grizzly Bears':b,{tap:b==='tapped'});
    expect(H.drive()).toBe('main');
    expect(g.players[0].life).toBeLessThan(life);
  }
});
test('smart keeps reach, two blockers for menace and distinct defending seats',()=>{
  for(const k of ['Serra Angel','Boggart Brute']){
    const H=table();attack(H,k,1);
    H.G.cb.atks.unshift({id:permanent(H,2,'Grizzly Bears').id,def:0});
    permanent(H,1,k==='Serra Angel'?'Giant Spider':'Grizzly Bears');
    if(k!=='Serra Angel')permanent(H,1,'Grizzly Bears');
    expect(H.drive()).toBe('prompt');
    expect(H.owner()).toBe(1);
    expect(H.G.prompts.map(p=>p.h)).toEqual([1]);
  }
});
test('no blockers still allows an instant before damage',()=>{
  const H=table(),g=H.G,p=g.players[0],life=p.life;
  attack(H);
  permanent(H,0,'Plains');
  p.hand.push({k:'Swords to Plowshares',id:g.nid++,o:0,c:0});
  expect(H.drive()).toBe('stop');
  expect(H.owner()).toBe(0);
  expect(g.tasks[0].bw).toBe(1);
  expect(p.life).toBe(life);
});
test('manual preserves empty block prompt and priority before damage',()=>{
  const H=table(),g=H.G;attack(H);
  g.fullPriority={0:1};
  expect(H.drive()).toBe('prompt');
  expect(g.prompts[0].t).toBe('block');
  expect(H.act(0,'blk',{bl:{}})).toBe('');
  expect(H.drive()).toBe('stop');
  expect(g.tasks[0].bw).toBe(1);
});

test('empty stack priority has a stable ID across seats and a fresh ID for the same seat',()=>{
  const H=table(),g=H.G;
  g.mine=0;
  g.tasks=[3,5].map(k=>({t:'stp',k,p:2,w:[0]}));
  expect(H.drive()).toBe('stop');
  const first=H.view(0);
  expect(first).toMatchObject({step:'precombatMain',activeSeat:2,prioritySeat:0,decisionSeat:0});
  expect(first.stack).toHaveLength(0);
  const a={decisionId:first.decisionId};
  expect(H.view(-1).decisionId).toBe(a.decisionId);
  expect(H.view(1).decisionId).toBe(a.decisionId);
  expect(H.onlineAct(0,'pass',{})).not.toBe('');
  expect(H.onlineAct(1,'pass',a)).not.toBe('');
  expect(H.onlineAct(0,'pass',a)).toBe('');
  expect(H.drive()).toBe('stop');
  const second=H.view(0);
  expect(second.step).toBe('postcombatMain');
  expect(second.decisionId).toBeGreaterThan(a.decisionId);
  expect(H.onlineAct(0,'pass',a)).not.toBe('');
  expect(H.owner()).toBe(0);
  expect(H.view(0).decisionId).toBe(second.decisionId);
});
test('combat distinguishes declaration from priority and first strike damage',()=>{
  const H=table(),g=H.G;
  attack(H,'White Knight');
  g.fullPriority={0:1};
  g.tasks.unshift({t:'stp',p:2,k:4,w:[0]});
  g.step='declareAttackers';
  expect(H.drive()).toBe('stop');
  const one=H.view(0);
  expect(one).toMatchObject({step:'declareAttackers',prioritySeat:0});
  expect(H.onlineAct(0,'pass',{decisionId:one.decisionId})).toBe('');
  expect(H.drive()).toBe('prompt');
  const two=H.view(0);
  expect(two).toMatchObject({step:'declareBlockers',prioritySeat:null,decisionSeat:0});
  expect(H.onlineAct(0,'blk',{bl:{},decisionId:two.decisionId})).toBe('');
  expect(H.drive()).toBe('stop');
  const three=H.view(0);
  expect(three).toMatchObject({step:'declareBlockers',prioritySeat:0});
  expect(H.onlineAct(0,'pass',{decisionId:three.decisionId})).toBe('');
  expect(H.drive()).toBe('stop');
  const four=H.view(0);
  expect(four).toMatchObject({step:'firstStrikeDamage',prioritySeat:0});
  expect(H.onlineAct(0,'pass',{decisionId:three.decisionId})).not.toBe('');
  expect(H.onlineAct(0,'pass',{decisionId:four.decisionId})).toBe('');
  for(const step of ['combatDamage','endCombat']){
    expect(H.drive()).toBe('stop');
    const view=H.view(0);
    expect(view.step).toBe(step);
    expect(view.prioritySeat).toBe(0);
    expect(H.onlineAct(0,'pass',{decisionId:view.decisionId})).toBe('');
  }
  expect(H.drive()).toBe('main');
  expect(H.view(2)).toMatchObject({step:'postcombatMain',prioritySeat:2});
});
test('consecutive identical prompts cannot share a click',()=>{
  const H=table(),g=H.G;
  g.prompts=[{t:'block',h:0},{t:'block',h:0}];
  attack(H);
  const a={decisionId:H.view(0).decisionId,bl:{}};
  expect(H.onlineAct(0,'blk',a)).toBe('');
  expect(H.onlineAct(0,'blk',a)).not.toBe('');
  expect(g.prompts).toHaveLength(1);
  expect(H.view(0).decisionId).toBeGreaterThan(a.decisionId);
});

function snuffTable(mana,blocker){
  const H=table(),g=H.G,p=g.players[0];
  g.step='precombatMain';g.stops={};g.fullPriority={};
  const attacker=permanent(H,2,'Grizzly Bears');
  permanent(H,0,'Swamp',{tap:!mana});
  if(mana)for(let i=0;i<3;i++)permanent(H,0,'Plains');
  if(blocker)permanent(H,0,'Grizzly Bears');
  const spell={id:g.nid++,objectId:g.nid++,k:'Snuff Out',o:0,c:0};
  p.hand.push(spell);
  const act=(seat,n,a={})=>expect(H.onlineAct(seat,n,{...a,decisionId:H.view(seat).decisionId})).toBe('');
  act(2,'atk',{A:[{id:attacker.id,def:0}]});
  return {H,g,p,attacker,spell,act};
}
for(const mana of [false,true])test('Snuff Out before blockers with '+(mana?'3B':'four life and a tapped Swamp'),()=>{
  const {H,g,p,attacker,spell,act}=snuffTable(mana,mana);
  const before=p.life;
  expect(H.drive()).toBe('stop');
  expect(H.view(0).step).toBe('declareAttackers');
  expect(H.owner()).toBe(0);
  expect(p.life).toBe(before);
  act(0,'cast',{id:spell.id,o:mana?{}:{aw:0}});
  expect(H.drive()).toBe('ask');
  expect(p.life).toBe(before-(mana?0:4));
  act(0,'tg',{t:p.tr[0].id,id:attacker.id});
  expect(g.stack.at(-1).fx[0].tg).toBe(attacker.id); // named while casting, everyone may answer
  expect(H.drive()).toBe('main');
  expect(g.players[2].gy.some(i=>i.k==='Grizzly Bears')).toBe(true);
  expect(p.life).toBe(before-(mana?0:4));
  expect(p.gy.filter(i=>i.k==='Snuff Out')).toHaveLength(1);
});

test('Snuff Out after passing the attack window still resolves before damage',()=>{
  const {H,p,spell,attacker,act}=snuffTable(false,true);
  const life=p.life;
  expect(H.drive()).toBe('stop');
  act(0,'pass');
  expect(H.drive()).toBe('prompt');
  expect(H.view(0).prompts[0].t).toBe('block');
  expect(H.onlineAct(0,'cast',{id:spell.id,o:{aw:0},decisionId:H.view(0).decisionId})).not.toBe('');
  act(0,'blk',{bl:{}});
  expect(H.drive()).toBe('stop');
  expect(H.view(0).step).toBe('declareBlockers');
  act(0,'cast',{id:spell.id,o:{aw:0}});
  expect(H.drive()).toBe('ask');
  act(0,'tg',{t:p.tr[0].id,id:attacker.id});
  expect(H.drive()).toBe('main');
  expect(p.life).toBe(life-4);
});
test('Snuff Out without a Swamp or mana does not force a Smart stop',()=>{
  const {H,p}=snuffTable(false,false);
  p.bf[0].k='Island';
  const life=p.life;
  expect(H.drive()).toBe('main');
  expect(p.life).toBe(life-2);
});
