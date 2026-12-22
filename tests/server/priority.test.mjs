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
function spell(H, p, k='Sol Ring', extra={}) {
  const id = H.G.nid++;
  const it = {id, p, c:{id:H.G.nid++, o:p, c:p, k}, fx:[], ...extra};
  H.G.stack.push(it);
  return it;
}
function passes(H, seats) {
  for (const s of seats) {
    expect(H.drive()).toBe('stack');
    expect(H.owner()).toBe(s);
    expect(H.view(s).priority.seat).toBe(s);
    expect(H.act(s,'ok',{windowSeq:H.G.priority.seq})).toBe('');
  }
}

function smartTable(k) {
  const H=table(), g=H.G;
  for(const p of g.players) {
    H.act(p.i,'stops',{full:false,m:p.i===0?3:0,b:{}});
    p.tr=[]; p.pool={};
  }
  if(k) {
    g.players[0].hand=[{id:g.nid++,k,o:0,c:0}];
    g.players[0].pool={U:5};
  }
  return H;
}

for(const [answer,target,extra] of [
  ['Counterspell','Sol Ring',{trig:1}],
  ['Counterspell','Sol Ring',{trig:1,ab:1}],
  ['Negate','Grizzly Bears',{}],
  ['Essence Scatter','Sol Ring',{}]
]) test('Smart passes an impossible '+answer+' vs '+target+JSON.stringify(extra),()=>{
  const H=smartTable(answer);
  spell(H,2,target,extra);
  expect(H.drive()).toBe('main');
  expect(H.G.stack).toHaveLength(0);
});

test('Smart skips both combat windows for Counterspell alone on an empty stack',()=>{
  const H=smartTable('Counterspell'), g=H.G;
  for(let n=0;n<2;n++)g.players[0].bf.push({id:g.nid++,k:'Island',o:0,c:0});
  const a={id:g.nid++,k:'Grizzly Bears',c:2,o:2};
  g.players[2].bf.push(a);
  const life=g.players[0].life;
  H.view(2);
  expect(H.act(2,'atk',{A:[{id:a.id,def:0}]})).toBe('');
  expect(H.drive()).toBe('main');
  expect(g.players[0].life).toBe(life-2);
});

for(const [answer,target,extra] of [
  ['Cryptic Command','Sol Ring',{trig:1}],
  ['Negate','Sol Ring',{}],
  ['Essence Scatter','Grizzly Bears',{}],
  ['Counterspell','Sol Ring',{nc:1}]
]) test('Smart preserves possible '+answer+' vs '+target,()=>{
  const H=smartTable(answer);
  spell(H,2,target,extra);
  expect(['moment','stack']).toContain(H.drive());
  expect(H.G.priority.seat).toBe(0);
});

test('Smart still sees a spell below a trigger',()=>{
  const H=smartTable('Counterspell');
  spell(H,2);
  spell(H,2,'Sol Ring',{trig:1});
  expect(H.drive()).toBe('moment');
  expect(H.G.stack).toHaveLength(2);
});

test('Smart goes directly to Mana Leak payment when no one can respond',()=>{
  const H=smartTable(), g=H.G;
  const target=spell(H,2);
  g.players[2].pool={C:3};
  const leak=spell(H,0,'Mana Leak',{ctr:target.id,un:3});
  expect(H.drive()).toBe('prompt');
  expect(H.owner()).toBe(2);
  expect(H.view(2).prompts[0].t).toBe('counterPay');
  expect(g.stack.at(-1)).toBe(leak);
  expect(H.act(2,'payun',{})).toBe('');
  expect(H.drive()).toBe('main');
  expect(g.players[2].pool.C||0).toBe(0);
  expect(g.players[2].bf.some(i=>i.k==='Sol Ring')).toBe(true);
});

test('Smart shortens display only, preserving configured moments and manual displays',()=>{
  for(const full of [false,true]){
    const H=smartTable();
    H.act(0,'stops',{full,m:3});
    const it=spell(H,2);
    expect(H.drive(1e9,true)).toBe('show');
    expect(it.mwt).toBe(full?2000:750);
  }
  const H=smartTable('Negate');
  spell(H,2);
  const result=H.drive(1e9,true);
  expect(result==='turn'?H.drive(1e9,true):result).toBe('moment');
  expect(H.momentArm()).toBeGreaterThan(2500);
});

test('C retains priority, A responds, Y resolves alone, X gets a fresh round from C', () => {
  const H=table(), g=H.G;
  const x=spell(H,2);
  passes(H,[2,3]);
  expect(H.drive()).toBe('stack');
  expect(H.owner()).toBe(0);
  const old = g.priority.seq;
  expect(H.act(1,'ok',{})).toContain('not your decision');
  const a=g.players[0], card={k:'Dark Ritual',id:g.nid++,o:0,c:0};
  a.hand.push(card);
  a.pool={B:1};
  H.view(0);
  expect(H.act(0,'cast',{id:card.id,o:{},windowSeq:old})).toBe('');
  expect(g.stack.length).toBe(2);
  expect(H.drive()).toBe('stack');
  expect(H.act(0,'ok',{windowSeq:old})).toContain('closed');
  passes(H,[0,1,2,3]);
  expect(H.drive()).toBe('stack');
  expect(g.stack.map(it=>it.id)).toEqual([x.id]);
  expect(H.owner()).toBe(2);
  expect(g.priority.passed).toEqual([]);
  passes(H,[2,3,0,1]);
  for (const s of [2,3,0,1]) {
    expect(H.drive()).toBe('stop');
    expect(H.owner()).toBe(s);
    expect(H.act(s,'pass',{})).toBe('');
  }
  expect(H.drive()).toBe('main');
  expect(g.stack.length).toBe(0);
  expect(g.players[2].bf.some(i=>i.k==='Sol Ring')).toBe(true);
});

test('skip an eliminated seat and wait for a human before asking the AI', () => {
  const H=table(), g=H.G;
  g.players[3].dead=true;
  g.players[0].ai=true;
  spell(H,2);
  passes(H,[2]);
  expect(H.drive()).toBe('stack');
  expect(g.priority.passed).toEqual([2,0]);
  expect(H.owner()).toBe(1);
});

for (const pay of [false,true]) test('Mana Leak waits for passes before the payment decision: '+pay, () => {
  const H=table(), g=H.G;
  const x=spell(H,2);
  g.players[2].pool={C:3};
  const leak=spell(H,0,'Mana Leak',{ctr:x.id,un:3});
  passes(H,[0,1,2,3]);
  expect(H.drive()).toBe('prompt');
  expect(H.owner()).toBe(2);
  expect(g.stack.at(-1)).toBe(leak);
  expect(H.act(2,'ok',{})).toContain('Payment');
  expect(H.act(2,pay?'payun':'skip',{})).toBe('');
  expect(H.drive()).toBe(pay?'stack':'stop');
  expect(g.stack.length).toBe(pay?1:0);
  expect(g.players[2].pool.C || 0).toBe(pay?0:3);
});

test('mana is immediate and previous passes are invalidated', () => {
  const H=table(), g=H.G;
  spell(H,2);
  const land={id:g.nid++,k:'Island',o:0,c:0};
  g.players[0].bf.push(land);
  passes(H,[2,3]);
  expect(H.drive()).toBe('stack');
  H.view(0);
  expect(H.act(0,'tap',{id:land.id})).toBe('');
  expect(H.drive()).toBe('stack');
  expect(H.owner()).toBe(0);
  expect(g.priority.passed).toEqual([]);
  expect(g.stack.length).toBe(1);
  expect(g.players[0].pool.U).toBe(1);
});

test('split second below a trigger allows mana, forbids responses and leaves the trigger on top', () => {
  const H=table(), g=H.G;
  const grip=spell(H,2,'Krosan Grip');
  const top=spell(H,0,'Sol Ring',{trig:1});
  const p=g.players[2], island={id:g.nid++,k:'Island',o:2,c:2};
  p.bf=[island];
  const bolt={id:g.nid++,k:'Lightning Bolt',o:2,c:2};
  p.hand=[bolt];
  p.pool={R:1};
  expect(H.drive()).toBe('stack');
  H.view(2);
  expect(H.act(2,'cast',{id:bolt.id,o:{}})).toContain('Split second');
  expect(H.act(2,'cycle',{id:bolt.id})).toContain('Split second');
  expect(H.act(2,'tap',{id:island.id})).toBe('');
  expect(p.pool.U).toBe(1);
  expect(p.hand[0]).toBe(bolt);
  expect(g.stack).toEqual([grip,top]);
  passes(H,[2,3,0,1]);
  expect(H.drive()).toBe('stack');
  expect(g.stack.length).toBe(1);
  expect(H.act(2,'cast',{id:bolt.id,o:{}})).toContain('Split second');
});

test('actual ETB triggers mix AI and human seats in APNAP order', () => {
  const H=table(), g=H.G;
  for (const p of g.players) {
    p.ai = p.i === 0 || p.i === 3;
    p.sm = false;
    p.bf.push({k:'Soul Warden',id:g.nid++,o:p.i,c:p.i});
  }
  spell(H,2,'Llanowar Elves');
  passes(H,[2,1]);
  expect(H.drive()).toBe('stack');
  expect(g.stack.map(it=>it.p)).toEqual([2,3,0,1]);
  expect(H.owner()).toBe(2);
  expect(g.players.map(p=>p.life)).toEqual([40,40,40,40]);
  passes(H,[2,1]);
  expect(H.drive()).toBe('stack');
  expect(g.players.map(p=>p.life)).toEqual([40,41,40,40]);
  expect(g.stack.map(it=>it.p)).toEqual([2,3,0]);
});

test('smart skips empty hands and offers a response to targeted removal', () => {
  for(const respond of [false,true]){
    const H=table(), g=H.G, a=g.players[0];
    g.opts.stop='smart';
    for(const p of g.players) H.act(p.i,'stops',{full:false});
    const body={k:'Llanowar Elves',id:g.nid++,o:0,c:0,sick:1};
    a.bf.push(body);
    if(respond){
      a.hand.push({k:'Counterspell',id:g.nid++,o:0,c:0});
      a.pool={U:2};
    }
    spell(H,2,'Murder',{fx:[{tr:'S',op:'K',a:['c'],tg:body.id}]});
    const state=H.drive();
    if(respond){
      expect(state).toBe('stack');
      expect(H.owner()).toBe(0);
    }else expect(g.stack.length).toBe(0);
  }
});

test('APNAP affects only new triggers, keeps controller choice and separates the second pass', () => {
  const H=table(), g=H.G;
  const old=spell(H,1);
  const trigger=(p,k,onTrigger=false)=>spell(H,p,k,{pendingAP:true,trig:1,it:{onTrigger}});
  const b=trigger(1,'Sol Ring'), second=trigger(2,'Sol Ring',true), a=trigger(0,'Sol Ring');
  const c=trigger(2,'Sol Ring'), d=trigger(3,'Sol Ring'), c2=trigger(2,'Forest');
  g.pendingTriggers=true;
  expect(H.drive()).toBe('prompt');
  expect(H.owner()).toBe(2);
  expect(H.act(2,'trOrder',{entry:c.id})).toBe('');
  expect(H.drive()).toBe('stack');
  expect(g.stack.map(x=>x.id)).toEqual([old,c2,c,d,a,b,second].map(x=>x.id));
  expect(H.owner()).toBe(2);
});

test('two timed seats get separate windows, timeout passes only the first one', () => {
  const H=table(), g=H.G;
  for (const p of g.players) {
    H.act(p.i,'stops',{full:false,m:p.i<2?3:0});
    p.pool={R:1};
    p.hand=[{k:'Lightning Bolt',id:g.nid++,o:p.i,c:p.i}];
  }
  const it=spell(H,2,'Sol Ring',{trig:1});
  expect(H.drive()).toBe('moment');
  expect(it.mw).toEqual([0]);
  H.momentArm();
  it.mwe=Date.now()-1;
  expect(H.momentEnd()).toBe(true);
  expect(H.drive()).toBe('moment');
  expect(it.mw).toEqual([1]);
  expect(H.momentArm()).toBeGreaterThan(2000);
  H.act(1,'moment',{});
  expect(H.drive()).toBe('stack');
  expect(H.owner()).toBe(1);
});
