// Requests 202 to 205: who attacks or damages whom, extra turns; the computer side (a person: tests/server/learning-202.test.mjs). Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const token=(spec,seat=p,extra={})=>{const i={id:g.nid++,objectId:g.nid++,k:null,t:E.tokIx(spec),o:seat.i,c:seat.i,...extra};delete i.k;seat.bf.push(i);return i};
// all effects of a card with one trigger, the first one aimed at tg
function run(k,tg,seat=p,tr='S',src=put(k,seat,'gy'),it={}){
  it={g:g.nid++,id:src.id,p:seat.i,...it};
  E.card(src).fx.filter(f=>f.tr===tr||tr==='a'&&f.tr[0]==='a').forEach((f,n)=>E.apply({...f,...(n===(it.at||0)&&tg!=null&&(typeof tg==='object'?tg:{tg}))},seat,src,undefined,it));
  E.sba();flush();
  return src;
}
const on=i=>g.players.some(x=>x.bf.includes(i)),name=i=>E.card(i).n;
const turn=seat=>{g.turns++;g.active=seat.i;E.startTurn(seat);E.sba();flush()};
const kill=i=>{E.move(i,'gy');E.sba();flush()};


// seat attacks: [creature, attacked player, planeswalker]; every trigger resolves
const settle=()=>{for(let n=0;n<20;n++){E.sba();if(!g.stack.length)break;flush()}};
function attack(seat,...L){
  Object.assign(g,{active:seat.i,step:'declareAttackers',stack:[],cb:null});
  E.declare(seat,L.map(([i,d,w])=>({id:i.id,def:d.i,...(w&&{pw:w.id})})));
  settle();
}
const lives=()=>g.players.map(x=>x.life).join(),bear=(seat=p,extra={})=>put('Grizzly Bears',seat,'bf',extra);
const lib=()=>{for(const x of g.players)x.lib=Array.from({length:12},()=>({id:g.nid++,k:'Forest',o:x.i,c:x.i}))};

// ---------- 202 a creature attacks: you, one of your opponents, anyone ----------
check('202 "attacks you": not another player, not your planeswalker',()=>{
  put('Hissing Miasma');const w=put('Ajani Goldmane',p,'bf',{loy:4});
  attack(q,[bear(q),p],[bear(q),p],[bear(q),r],[bear(q),p,w]);
  assert.equal(lives(),'40,38,40,40');
});
check('202 "attacks you or a planeswalker you control", and the planeswalker of somebody else',()=>{
  put('Revenge of Ravens');const w=put('Ajani Goldmane',p,'bf',{loy:4}),v=put('Ajani Goldmane',r,'bf',{loy:4});
  attack(q,[bear(q),p],[bear(q),p,w],[bear(q),r,v],[bear(q),s]);
  assert.equal(lives(),'42,38,40,40');
});
check('202 "attacks one of your opponents": your own creatures and those of others, never an attack on you',()=>{
  const l=put('Calculating Lich');
  attack(p,[l,q],[bear(),r]);assert.equal(lives(),'40,39,39,40');
  attack(q,[bear(q),p],[bear(q),s]);assert.equal(lives(),'40,39,39,39');
});
check('202 Gahiji counts planeswalkers of opponents, and pumps the attacker, not itself',()=>{
  const h=put('Gahiji, Honored One'),w=put('Ajani Goldmane',r,'bf',{loy:4}),a=bear(q),b=bear(q);
  attack(q,[a,r,w],[b,p]);
  assert.deepEqual([E.pow(a),E.pow(b),E.pow(h)],[4,2,4]);
});
check('202 "a creature attacks": anyone, with a filter; the damage kills a token',()=>{
  put('Caltrops');put('Windreader Sphinx');lib();const n=p.hand.length;
  const t=token('{Saproling~1/1~G~~Creature}',q),f=put('Wind Drake',q);
  attack(q,[t,r],[f,s]);
  assert(!on(t)&&on(f));assert.equal(f.dmg,1);assert.equal(p.hand.length,n+1);
});
check('202 Raking Canopy and Slumbering Dragon, the dragon attacks from five counters on',()=>{
  put('Raking Canopy');const d=put('Slumbering Dragon'),f=put('Wind Drake',q),b=bear(q);
  attack(q,[f,p],[b,p]);
  assert(!on(f)&&on(b));assert.equal(d.p1,2);assert(!E.canAtk(d));d.p1=5;assert(E.canAtk(d));
});

// ---------- 203 once for several attackers ----------
check('203 "attack a player": once for each attacked player, only for your own creatures of that kind',()=>{
  put('Attuma, Atlantean Warlord');lib();const m=()=>put('Merfolk of the Pearl Trident');
  attack(p,[m(),q],[m(),q],[m(),r],[bear(),s]);assert.equal(p.hand.length,2);
  attack(q,[put('Merfolk of the Pearl Trident',q),p]);assert.equal(p.hand.length,2);
});
check('203 "two or more creatures attack a player" looks at each player on its own',()=>{
  put('Trouble in Pairs');put('Mangara, the Diplomat',r);lib();const w=put('Ajani Goldmane',r,'bf',{loy:4});
  attack(q,[bear(q),p],[bear(q),r]);assert.deepEqual([p.hand.length,r.hand.length],[0,0]);
  attack(q,[bear(q),p],[bear(q),p],[bear(q),r],[bear(q),r,w]);assert.deepEqual([p.hand.length,r.hand.length],[1,1]);
});
check('203 Ever-Watching Threshold: one card, however many attack you and your planeswalker',()=>{
  put('Ever-Watching Threshold');lib();const w=put('Ajani Goldmane',p,'bf',{loy:4});
  attack(q,[bear(q),r]);assert.equal(p.hand.length,0);
  attack(q,[bear(q),p],[bear(q),p,w]);assert.equal(p.hand.length,1);
});
check('203 Oath of Kaya: once for each planeswalker, not for an attack on you',()=>{
  put('Oath of Kaya');const w=put('Ajani Goldmane',p,'bf',{loy:4}),v=put('Chandra Nalaar',p,'bf',{loy:6});
  attack(q,[bear(q),p]);assert.equal(lives(),'40,40,40,40');
  attack(q,[bear(q),p,w],[bear(q),p,w],[bear(q),p,v]);assert.equal(lives(),'44,36,40,40');
});
check('203 Breena: the attacker draws only when the attacked player has more life than another opponent of yours',()=>{
  put('Breena, the Demagogue');const b=bear();lib();r.life=30;
  attack(q,[bear(q),r]);assert.equal(q.hand.length,0);
  r.life=41;attack(q,[bear(q),r],[bear(q),r]);assert.equal(q.hand.length,1);
  assert.equal(p.bf.reduce((n,i)=>n+(i.p1||0),0),2);
  attack(q,[bear(q),p]);assert.equal(q.hand.length,1);
  s.life=50;attack(p,[b,s]);assert.equal(p.hand.length,1,'you can be the attacking player');
});
check('203 Karazikar: goads what the attacked player controls; only an opponent attacking another one shares the cards',()=>{
  put('Karazikar, the Eye Tyrant');lib();const x=bear(q),y=put('Hill Giant',r);
  attack(p,[bear(),q]);assert.deepEqual([x.tap,x.gd,y.gd],[1,[0],undefined]);assert.equal(p.hand.length,0);
  attack(q,[bear(q),r],[bear(q),s],[bear(q),p]);
  assert.deepEqual([p.hand.length,q.hand.length],[2,2]);assert.equal(lives(),'38,38,40,40');
});
check('203 Combat Calligrapher and Najeela: the attacking player gets the token, tapped and attacking',()=>{
  put('Combat Calligrapher');attack(q,[bear(q),r],[bear(q),p]);
  let t=q.bf.filter(i=>name(i)==='Inkling');assert.equal(t.length,1);assert(t[0].tap);
  assert.deepEqual(g.cb.atks.filter(a=>a.id===t[0].id).map(a=>a.def),[2]);assert(!p.bf.some(i=>name(i)==='Inkling'));
  put('Najeela, the Blade-Blossom',s);attack(s,[token('{Warrior~1/1~W~~Creature Warrior}',s),q]);
  t=s.bf.filter(i=>name(i)==='Warrior');assert.equal(t.length,2);assert.equal(g.cb.atks.length,3);assert(g.cb.atks.every(a=>a.def===1));
});
check('203 Martial Impetus: the other attackers of any player, not those that attack you',()=>{
  const a=bear(q),b=bear(q),c=bear(q),m=put('Martial Impetus');m.at=a.id;
  attack(q,[a,r],[b,s],[c,p]);
  assert.deepEqual([a,b,c].map(i=>E.pow(i)),[3,3,2]);
});
check('203 Vengeful Ancestor: the goaded creature itself deals the damage',()=>{
  put('Vengeful Ancestor');put('Niv-Mizzet, Visionary');lib();const a=bear(q,{gd:[0]}),b=bear(q);
  attack(q,[a,r],[b,r]);assert.equal(lives(),'40,39,40,40');assert.equal(p.hand.length,0);
});

// ---------- 204 damage ----------
const hit=(seat,...L)=>{Object.assign(g,{active:seat.i,stack:[],step:'combatDamage'});g.cb={p:seat.i,atks:L.map(([i,d])=>({id:i.id,def:d.i})),bl:{},s:0};E.combatDmg([1,2]);settle();g.cb=null};
check('204 Edric: the controller of the creature draws, not when you are hit',()=>{
  put('Edric, Spymaster of Trest');lib();
  hit(q,[bear(q),r],[bear(q),p]);assert.deepEqual([p.hand.length,q.hand.length],[0,1]);
  hit(p,[bear(),q]);assert.equal(p.hand.length,1);
});
check('204 Teysa destroys what hit you and only that',()=>{
  put('Teysa, Envoy of Ghosts');const a=bear(q),b=bear(q);hit(q,[a,p],[b,r]);
  assert(!on(a)&&on(b));assert.equal(p.bf.filter(i=>name(i)==='Spirit').length,1);
});
check('204 noncombat damage to an opponent: spells count, combat and damage to yourself do not',()=>{
  put('Niv-Mizzet, Visionary');lib();const b=put('Lightning Bolt',p,'gy');
  E.apply({tr:'S',op:'L',a:['3','T','d'],tf:1},p,b,undefined,{g:1});settle();assert.equal(p.hand.length,3);
  E.apply({tr:'S',op:'L',a:['3','T','d'],tf:0},p,b,undefined,{g:2});settle();assert.equal(p.hand.length,3);
  hit(p,[bear(),q]);assert.equal(p.hand.length,3);
  E.apply({tr:'S',op:'L',a:['3','T','d'],tf:2},q,put('Lightning Bolt',q,'gy'),undefined,{g:3});settle();assert.equal(p.hand.length,3);
});
check('204 Kediss: the commander deals the damage to each other opponent',()=>{
  put('Kediss, Emberclaw Familiar');const c=put('Hill Giant',p,'bf',{cmd:1}),b=bear();
  hit(p,[c,q],[b,r]);assert.equal(lives(),'40,37,35,37');
});
check('204 the second card of an opponent in a turn, also from the graveyard',()=>{
  lib();put('Black Widow, Agile Avenger');const d=put('Dogged Detective',p,'gy');
  E.draw(q,1);settle();assert.equal(p.hand.length,0);E.draw(r,1);settle();assert.equal(p.hand.length,0);
  E.draw(q,2);settle();assert.equal(p.hand.length,2);assert(!p.gy.includes(d));
});

// ---------- 205 extra turns ----------
const Z=(seat,...a)=>{E.apply({tr:'S',op:'Z',a,...(a[0]==='T'&&{tf:a[2]})},seat,put('Lightning Bolt',seat,'gy'),undefined,{g:g.nid++})};
// plays on until n turns have begun and lists whose they were
function turns(n){
  const L=[];let last=g.turns;
  for(const x of g.players)x.lib=Array.from({length:40},()=>({id:g.nid++,k:'Forest',o:x.i,c:x.i}));
  for(let k=0;k<4000&&L.length<n;k++){E.advance(1);if(g.turns!==last){last=g.turns;L.push(g.active)}}
  return L.join('');
}
const inMain=seat=>Object.assign(g,{active:seat.i,ord:seat.i,tasks:[{t:'main',p:seat.i,n:0},{t:'end',p:seat.i}]});
check('205 an extra turn starts after this one has ended, then the normal order goes on',()=>{
  inMain(p);const b=bear();b.mp=3;Z(p);
  assert.equal(E.pow(b),5,'still this turn');assert.equal(turns(1),'0');assert.equal(E.pow(b),2,'the first turn had its cleanup');
  assert.equal(turns(4),'1230');assert.equal(g.tasks.filter(t=>t.t==='end').length<2,true);
});
check('205 two extra turns, the newest first, and one given to an opponent keeps the order',()=>{
  inMain(p);Z(p,'T','2',2);assert.equal(turns(4),'2212');
});
check('205 the last extra turn created is taken first',()=>{inMain(p);Z(p,'T','1',3);Z(p);assert.equal(turns(4),'0312')});
check('205 nobody takes the extra turn of a player who has left',()=>{inMain(p);Z(p,'T','1',3);s.dead=true;assert.equal(turns(3),'120')});
check('205 Trouble in Pairs: opponents skip extra turns, its controller does not',()=>{
  put('Trouble in Pairs',q);inMain(p);Z(p);assert.equal(turns(2),'12');
});
check('205 Trouble in Pairs does not stop its controller',()=>{put('Trouble in Pairs',p);inMain(p);Z(p);assert.equal(turns(2),'01')});
check('205 a loyalty ability can be used again, goad and a permission to play end with the right turn',()=>{
  inMain(p);const w=put('Ajani Goldmane',p,'bf',{loy:4,lu:g.turns}),x=bear(q,{gd:[0]});
  const mine=put('Hill Giant',p,'ex',{xp:{p:0,t:g.turns+4}}),his=put('Hill Giant',q,'ex',{xp:{p:1,t:g.turns+1}});
  Z(p);turns(1);
  assert(w.lu!==g.turns);assert(!x.gd,'until your next turn');
  assert.equal(mine.xp.t,g.turns);assert.equal(his.xp.t,g.turns+1);
});
check('205 a computer player takes the extra turns itself',()=>{
  const src=put('Time Stretch',p,'gy'),f=E.card(src).fx.find(f=>f.op==='Z');
  inMain(p);assert.equal(E.aim(p,[f],{g:1,id:src.id})[0].tf,0);
});
const land=(n,k,seat)=>{for(let j=0;j<n;j++)put(k,seat)};
const cast=(k,seat)=>{const i=put(k,seat,'hand'),y=E.canCast(seat,i);assert(y,k);E.cast(seat,i,{pay:y,x:y.x});flush()};
check('204 the second spell of an opponent is not chapter 2: Trouble in Pairs draws once and has no counter',()=>{
  const t=put('Trouble in Pairs',p,'hand');p.lib=[];for(let j=0;j<5;j++)put('Forest',p,'lib');
  const i=E.move(t,'bf');E.etb(i);E.sba();flush();assert(!i.lo,'no lore counter');assert.equal(p.hand.length,0);
  land(3,'Mountain',q);g.active=1;q.sp=0;
  cast('Shock',q);assert.equal(p.hand.length,0,'first spell');cast('Shock',q);assert.equal(p.hand.length,1,'second');cast('Shock',q);assert.equal(p.hand.length,1,'third');
});
check('204 your own second spell does not count',()=>{
  put('Trouble in Pairs');for(let j=0;j<5;j++)put('Forest',p,'lib');land(2,'Mountain',p);p.sp=0;p.hand=[];
  cast('Shock',p);cast('Shock',p);assert.equal(p.hand.length,0);
});
check('205 Nexus of Fate goes from the stack into the library, an ordinary spell into the graveyard',()=>{
  land(7,'Island',p);p.lib=[];const n=cast('Nexus of Fate',p);
  assert.deepEqual(p.lib.map(i=>i.k),['Nexus of Fate']);assert.equal(p.gy.length,0);assert.deepEqual(g.xtra,[0]);
  p.bf=[];land(1,'Mountain',p);cast('Shock',p);assert.deepEqual(p.gy.map(i=>i.k),['Shock']);
});
check('202 Storm pumps another attacker, never itself',()=>{
  const st=put('Storm, Queen of Wakanda'),n=E.pow(st);attack(p,[st,q]);assert.equal(E.pow(st),n);
});
check('205 in the extra turn of somebody else "your next turn" is counted from the normal order',()=>{
  inMain(p);Z(p,'T','1',2);assert.equal(turns(1),'2');lib();
  E.apply({tr:'S',op:'xpl',a:['Y','1','','','n']},q,{id:-1,k:'Island',o:1,c:1},undefined,{});
  assert.equal(q.ex[0].xp.t,g.turns+1);assert.equal(turns(1),'1');
});
check('205 Single Combat and Jace, Architect of Thought last one turn longer when somebody else takes an extra turn',()=>{
  inMain(p);const x=put('Island');
  E.apply({tr:'S',op:'ncp',a:[]},p,x,undefined,{});E.apply({tr:'S',op:'jc1',a:[]},p,x,undefined,{});
  Z(p,'T','1',2);turns(1);assert.equal(g.ncp,g.turns+4);assert.equal(p.jc,g.turns+3);
  turns(3);assert.equal(p.jc,g.turns);turns(1);assert.equal(g.active,0);assert(p.jc<g.turns);assert.equal(g.ncp,g.turns);
});
check('205 Single Combat and Jace, Architect of Thought: your own extra turn is your next turn',()=>{
  inMain(p);const x=put('Island');
  E.apply({tr:'S',op:'ncp',a:[]},p,x,undefined,{});E.apply({tr:'S',op:'jc1',a:[]},p,x,undefined,{});
  Z(p);turns(1);assert.equal(g.ncp,g.turns);assert(p.jc<g.turns);
});
check('204 Baeloth: only a goaded attacker or blocker gives a Treasure',()=>{
  put('Baeloth Barrityl, Entertainer');const n=()=>p.bf.length;let k=n();
  const fight=(gd,blk)=>{const a=bear(q),b=bear(r);(blk?b:a).gd=gd?[0]:undefined;
    Object.assign(g,{active:1,step:'declareBlockers',cb:{p:1,atks:[{id:a.id,def:2}],bl:{[a.id]:[b.id]}}});kill(blk?b:a);const d=n()-k;k=n();return d};
  assert.deepEqual([fight(1,0),fight(0,0),fight(1,1),fight(0,1)],[1,0,1,0]);
});
console.log(tests+' tests');
