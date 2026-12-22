import { test, expect } from 'bun:test';
import { makeHost } from '../../server/game.mjs';
import decks from '../test-decks.js';

function table() {
  const H = makeHost();
  H.start({code:'CORE18', opts:{}, players:['A','B','C','D'].map(name =>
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
function rules(H,i,...fx){const c=H.card(i);c.fx=fx;delete c.un} // hand-written rules for the test: the card counts as automatic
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
test('loss prohibition stabilizes, then losing the source causes elimination',()=>{
  const H=table(),g=H.G,p=g.players[0];
  const angel=permanent(H,0,'Platinum Angel');
  rules(H,angel,op('N','ncl'));
  p.life=0;
  send(H,2,'stops',{b:{}});
  expect(!!p.dead).toBe(false);
  p.bf=[];
  send(H,2,'stops',{b:{}});
  expect(p.dead).toBe(true);
});
for(const [k,dest] of [['Memory Lapse','top'],['Remand','hand'],['Dissipate','ex']])
test(k+' sends the countered card to the correct owner zone',()=>{
  const H=table(),g=H.G,p=g.players[0];
  const h=hand(H,2,k);
  rules(H,h,op('S','C','A','','',dest));
  g.players[2].pool={U:3};
  const bear={k:'Grizzly Bears',o:0,c:1,id:g.nid++,objectId:g.nid++};
  g.stack.push({id:g.nid++,p:1,c:bear,fx:[]});
  g.priority={id:g.stack[0].id,seat:2,wait:'stack',passed:[],seq:1};
  cast(H,h);
  H.drive();
  const moved=dest==='top'?p.lib[0]:p[dest].at(-1);
  expect(moved?.id).toBe(bear.id);
  expect(moved.objectId).not.toBe(bear.objectId);
  expect(p.gy.some(i=>i.id===bear.id)).toBe(false);
});
test('loyalty -3 remembers controller after exile, not owner',()=>{
  const H=table(),p=H.G.players[1],before=p.life;
  const aj=permanent(H,2,'Ajani, Inspiring Leader',{loy:5});
  const bear=permanent(H,1,'Grizzly Bears',{o:0});
  rules(H,aj,op('L-3','K','c','x','1','','Creature'),op('L-3','H','2','Z'));
  send(H,2,'abil',{id:aj.id,tr:'L-3'});
  expect(H.drive()).toBe('ask');
  send(H,2,'tg',{t:H.G.players[2].tr[0].id,id:bear.id});
  H.drive();
  expect(H.G.players[0].ex.some(i=>i.id===bear.id)).toBe(true);
  expect(p.life).toBe(before+2);
});
test('threshold untap accepts three distinct lands and rejects duplicates and overflow',()=>{
  const H=table(),p=H.G.players[2],i=permanent(H,2,'Krosan Restorer');
  rules(H,i,{...op('a|T','ut','Land','3'),cnd:'gy7'});
  const lands=[0,1,2,2].map(n=>permanent(H,n,'Island',{tap:1}));
  p.gy=Array.from({length:7},()=>({id:H.G.nid++,k:'Forest',o:2,c:2}));
  send(H,2,'abil',{id:i.id,tr:'a|T'});
  expect(H.drive()).toBe('ask');
  const t=p.tr[0].id,ids=lands.map(x=>x.id);
  send(H,2,'pk',{t,ids});
  send(H,2,'pk',{t,ids:[ids[0],ids[0]]});
  expect(p.tr[0].id).toBe(t);
  send(H,2,'pk',{t,ids:ids.slice(0,3)});
  H.drive();
  expect(lands.map(x=>!!x.tap)).toEqual([false,false,false,true]);
});
for(const pick of [0,1])test('Ophidian optional draw '+pick,()=>{
  const H=table(),p=H.G.players[2],q=H.G.players[0],before=q.life;
  const i=permanent(H,2,'Ophidian');
  rules(H,i,op('ubk','drawInstead'));
  send(H,2,'atk',{A:[{id:i.id,def:0}]});
  choose(H,pick);
  H.drive();
  expect(H.G.players[2].hand.length).toBe(1-pick);
  expect(H.G.players[0].life).toBe(before-pick);
});

for(const white of [false,true])test('Court Hussar checks actual white mana, including floating mana '+white,()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Court Hussar');
  rules(H,i,{...op('e','ss'),cnd:'^spent!W'});
  const land=permanent(H,2,white?'Plains':'Island');
  permanent(H,2,'Island');permanent(H,2,'Island');
  send(H,2,'tap',{id:land.id});
  cast(H,i);
  const spent=H.G.stack.at(-1).spent;
  expect(spent.colors.U).toBe(white?2:3);
  expect(spent.colors.W||0).toBe(+white);
  expect(spent.sources.some(s=>s.id===land.id)).toBe(true);
  H.drive();
  expect(p.bf.some(x=>x.id===i.id)).toBe(white);
  if(white)expect(p.bf.find(x=>x.id===i.id).spent.colors.W).toBe(1);
  else expect(p.gy.some(x=>x.id===i.id)).toBe(true);
});
test('spentFrom sees a sacrificed Treasure and no unspent mana',()=>{
  const H=table(),p=H.G.players[2],life=p.life,i=hand(H,2,'Sol Ring');
  rules(H,i,{...op('e','H','1','Y'),cnd:'spentFrom!Treasure'});
  const treasure=permanent(H,2,'Treasure',{t:45,tk:1});
  expect(H.card(treasure).t).toContain('Treasure');
  send(H,2,'tap',{id:treasure.id});
  cast(H,i);
  expect(H.G.stack.at(-1).spent.sources[0].type).toContain('Treasure');
  expect(p.bf.some(x=>x.id===treasure.id)).toBe(false);
  H.drive();
  expect(p.life).toBe(life+1);
});
for(const surge of [true,false])test('Reckless Bushwhacker surge paid '+surge,()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Reckless Bushwhacker');
  const ally=permanent(H,2,'Grizzly Bears');
  rules(H,i,{...op('N','aw','1R|','surge'),cnd:'csp'},{...op('e','B','1','0','H','','o'),cnd:'surge'});
  p.pool={R:3};p.sp=0;
  if(surge){cast(H,i,{aw:0});expect(H.G.stack).toHaveLength(0)}
  p.sp=1;
  cast(H,i,surge?{aw:0}:{});
  expect(!!H.G.stack.at(-1).surge).toBe(surge);
  expect(p.pool.R).toBe(+surge);
  H.drive();
  expect(ally.mp||0).toBe(+surge);
});
for(const pick of [0,1])test('choose target before paying Ajani response '+pick,()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,"Ajani's Response");
  rules(H,i,op('N','targetLess','tapped','3'),op('S','K','c','d','1','','Creature'));
  const targets=[permanent(H,0,'Grizzly Bears',{tap:1}),permanent(H,1,'Silvercoat Lion')];
  p.pool={W:5};
  cast(H,i);
  expect(H.G.players[2].pool.W).toBe(5);
  choose(H,pick);
  expect(H.G.players[2].pool.W).toBe(pick?0:3);
  expect(H.G.stack.at(-1).fx[0].tg).toBe(targets[pick].id);
  H.drive();
  expect(H.G.players[pick].gy.some(x=>x.id===targets[pick].id)).toBe(true);
});
test('Bitter Downfall locks a damaged target and does not retarget a returned object',()=>{
  const H=table(),p=H.G.players[2],i=hand(H,2,'Bitter Downfall');
  rules(H,i,op('N','targetLess','damaged','3'),op('S','K','c','d','1','','Creature'),op('S','L','2','Z'));
  const t=permanent(H,0,'Grizzly Bears',{damageTurn:H.G.turns});
  permanent(H,1,'Silvercoat Lion');
  p.pool={B:1};cast(H,i);
  expect(H.G.stack.at(-1).fx[0].tg).toBe(t.id);
  const before=H.G.players[0].life;
  t.objectId++;
  H.drive();
  expect(H.G.players[0].bf).toContain(t);
  expect(H.G.players[0].life).toBe(before);
});

test('a loss prohibition does not prevent conceding',()=>{
  const H=table(),angel=permanent(H,2,'Platinum Angel');
  rules(H,angel,op('N','ncl'));
  send(H,2,'concede');
  expect(H.G.players[2].dead).toBe(true);
});
test('a consumed loss shield is progress when poison is still lethal',()=>{
  const H=table(),p=H.G.players[0],shield=permanent(H,0,'Platinum Angel');
  rules(H,shield,op('N','gth'));
  p.pm={poison:10};
  send(H,2,'stops',{b:{}});
  expect(p.dead).toBe(true);
});
test('a zero-land selection closes the pending choice without a fallback untap',()=>{
  const H=table(),p=H.G.players[2],i=permanent(H,2,'Krosan Restorer');
  rules(H,i,op('a|T','ut','Land','3'));
  const land=permanent(H,2,'Island',{tap:1});
  send(H,2,'abil',{id:i.id,tr:'a|T'});
  expect(H.drive()).toBe('ask');
  send(H,2,'pk',{t:p.tr[0].id,ids:[]});
  expect(H.drive()).toBe('main');
  expect(land.tap).toBe(1);
});
test('activated ability remembers its target controller even when the source leaves',()=>{
  const H=table(),p=H.G.players[1],before=p.life;
  const source=permanent(H,2,'Krosan Restorer'),t=permanent(H,1,'Grizzly Bears');
  rules(H,source,op('a|T','K','c','x','1','','Creature'),op('a|T','H','2','Z'));
  send(H,2,'abil',{id:source.id,tr:'a|T'});
  expect(H.drive()).toBe('ask');
  send(H,2,'tg',{t:H.G.players[2].tr[0].id,id:t.id});
  H.G.players[2].bf=[];
  H.drive();
  expect(p.life).toBe(before+2);
});
for(const flag of ['copy','fb','nc'])test('Memory Lapse respects '+flag,()=>{
  const H=table(),g=H.G,p=g.players[1],h=hand(H,2,'Memory Lapse');
  rules(H,h,op('S','C','A','','','top'));
  g.players[2].pool={U:2};
  const bear={k:'Grizzly Bears',o:1,c:1,id:g.nid++,objectId:g.nid++};
  g.stack.push({id:g.nid++,p:1,c:bear,fx:[],[flag]:1});
  g.priority={id:g.stack[0].id,seat:2,wait:'stack',passed:[],seq:1};
  cast(H,h);H.drive();
  expect(p.lib[0]?.id).not.toBe(bear.id);
  expect(p.ex.some(x=>x.id===bear.id)).toBe(flag==='fb');
  expect(p.bf.some(x=>x.id===bear.id)).toBe(flag==='nc');
  expect(p.gy.some(x=>x.id===bear.id)).toBe(false);
});
test('surplus from Sol Ring retains the artifact origin when spent later',()=>{
  const H=table(),p=H.G.players[2],ring=permanent(H,2,'Sol Ring');
  const first=hand(H,2,'Bonesplitter'),next=hand(H,2,'Mana Vault');
  cast(H,first);
  expect(H.G.stack.at(-1).spent.colors.C).toBe(1);
  expect(p.pool.C).toBe(1);
  H.drive();cast(H,next);
  expect(H.G.stack.at(-1).spent.sources[0].id).toBe(ring.id);
  expect(p.pool.C).toBe(0);
});

for(const xp of [1,2])test('Meren compares experience with the selected creature at resolution '+xp,()=>{
  const H=table(),p=H.G.players[2],m=permanent(H,2,'Meren of Clan Nel Toth');
  rules(H,m,op('z','J','1','Y','Creature','','experience'));
  const bear={k:'Grizzly Bears',o:2,c:2,id:H.G.nid++,objectId:H.G.nid++};
  p.gy.push(bear);
  p.pm={experience:0};
  H.G.tasks=[{t:'end',p:2},{t:'mine',p:2}];
  send(H,2,'end');
  expect(H.drive()).toBe('ask');
  send(H,2,'tg',{t:p.tr[0].id,id:bear.id});
  p.pm.experience=xp;
  H.drive();
  expect(p.bf.some(x=>x.id===bear.id)).toBe(xp===2);
  expect(p.hand.some(x=>x.id===bear.id)).toBe(xp===1);
});
for(const k of ['Island','Grizzly Bears'])test('Goblin Guide reveals only the defending seat top card '+k,()=>{
  const H=table(),g=H.G,q=g.players[1],i=permanent(H,2,'Goblin Guide');
  rules(H,i,op('k','revealTop','def','land'));
  const id=g.nid++;
  q.lib.unshift({id,k,o:1,c:1});
  const draws=q.dw||0;
  send(H,2,'atk',{A:[{id:i.id,def:1}]});
  H.drive();
  expect(q.hand.some(x=>x.id===id)).toBe(k==='Island');
  expect(q.lib[0]?.id===id).toBe(k!=='Island');
  expect(q.dw||0).toBe(draws);
  expect(g.players[2].hand).toHaveLength(0);
  expect(g.log.some(l=>l.s.includes('reveals '+k))).toBe(true);
});
for(const wizards of [1,2])test('Docent checks Wizards after making the token '+wizards,()=>{
  const H=table(),p=H.G.players[2],d=permanent(H,2,'Docent of Perfection');
  const f=H.card(d).fx.find(f=>f.op==='O');
  rules(H,d,{...f,a:['1',f.a[1],'Y','','tf','Wizard','3']});
  for(let n=0;n<wizards;n++)permanent(H,2,'Prodigal Sorcerer');
  p.pool={U:1};
  cast(H,hand(H,2,'Opt'));H.drive();
  expect(p.bf.some(i=>i.t===+f.a[1])).toBe(true);
  expect(!!d.f).toBe(wizards===2);
});
function resolveEffects(H,fx,it={}){
  const g=H.G,c=permanent(H,2,'Grizzly Bears');
  g.stack.push({id:g.nid++,p:2,trig:1,hum:1,ok:1,c,fx,it:{g:g.nid++,...it}});
  H.drive();
}
test('domain, spent colors, same-name graveyards and positive differences',()=>{
  const H=table(),p=H.G.players[2],life=p.life;
  for(const k of ['Tundra','Island','Forest','Wastes'])permanent(H,2,k);
  for(const seat of [0,2])H.G.players[seat].gy.push({k:'Grizzly Bears',id:H.G.nid++,c:seat,o:seat});
  resolveEffects(H,['domain','spentColors','sameNameGY','diff!domain!hn','diff!hn!domain'].map(k=>op('e','H',k,'Y')),
    {spent:{colors:{C:2,U:2,R:1}}});
  expect(p.life).toBe(life+3+2+2+3+0);
});
test('group values survive revealing, exiling and discarding a card',()=>{
  const H=table(),p=H.G.players[2],life=p.life;
  p.lib.unshift({k:'Serra Angel',id:H.G.nid++,o:2,c:2});
  hand(H,2,'Grizzly Bears');
  resolveEffects(H,[op('e','revealTop','self'),op('e','H','mvRevealed','Y'),
    op('e','xt'),op('e','H','mvExiled','Y'),op('e','Q','1','Y','r'),op('e','H','mvDiscarded','Y')]);
  expect(p.life).toBe(life+5+5+2);
});
test('Balance of Power draws the selected opponent hand difference for its caster',()=>{
  const H=table(),p=H.G.players[2],h=hand(H,2,'Balance of Power');
  rules(H,h,op('S','D','diff!targetHand!hn','T','Y'));
  p.pool={U:5};
  for(let n=0;n<5;n++)hand(H,n<2?0:1,'Forest');
  cast(H,h);expect(H.drive()).toBe('ask');
  send(H,2,'tp',{t:p.tr[0].id,p:0});H.drive();
  expect(p.hand.length).toBe(2);
  expect(H.G.players[0].hand.length).toBe(2);
});
