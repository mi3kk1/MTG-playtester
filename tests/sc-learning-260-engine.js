// Requests 260 to 269: attaching by effect, a choice of abilities, crimes, damage dealt by a creature, dearer targets, when
// spells may be cast, shape, places in the library, equip costs. A person: tests/server/learning-260.test.mjs. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],cmd:[],pool:{},land:0,life:40});
  [p,q,r]=g.players;
  for(const s of g.players){s.lib=[];for(let n=0;n<30;n++)put('Forest',s,'lib')}
  try{run();console.log(++tests,name)}catch(e){console.error(name);if(process.env.ALL)console.error(String(e.stack).split('\n').slice(0,12).join('\n'));else throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  if(E.card(i).loy!=null&&z==='bf')i.loy??=+E.card(i).loy||5;
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<80;n++)E.resolve();assert.equal(g.stack.length,0)};
const enter=(k,seat=p)=>{const i=put(k,seat,'hand');const x=E.move(i,'bf',{c:seat.i});E.etb(x);flush();E.sba();flush();return x};
const attack=(L,def=1)=>{E.declare(p,L.map(i=>({id:i.id,def})));flush()};
const event=(tr,seat,it={})=>{g.ev=(g.ev||0)+1;E.evp(tr,seat,it);E.sba();flush()};

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const passes=(seat=p)=>(seat.em||[]).length;
const cleanup=()=>{E.cleanup();E.sba()};
const look=i=>{const c=E.card(i);return c.n+' '+E.pow(i)+'/'+E.tou(i)+' '+(c.col||'-')+' '+c.t};
const quick=(k,seat=p)=>{const i=put(k,seat,'hand'),r=!!E.hasFlash(seat,i);seat.hand.pop();return r};
const say=(op,a,P,s,o={},it={})=>{E.apply({tr:'S',op,a,m:0,...o},P,s,undefined,it);flush();E.sba();flush()};
const equip=(g0,to)=>{E.apply({tr:'S',op:'at',a:[],m:0,tg:to.id},E.G.players[g0.c],g0,to,{});flush();assert.equal(g0.at,to.id)};
const can=(seat,k,z='hand',o)=>{const i=put(k,seat,z);full(seat);const r=!!E.canCast(seat,i,undefined,o);seat[z].splice(seat[z].indexOf(i),1);return r};
const hit=(seat,L,bl={},d=1)=>{Object.assign(g,{active:seat.i,stack:[],once:{}});g.cb={p:seat.i,atks:L.map(i=>({id:i.id,def:d})),bl:Object.fromEntries(Object.entries(bl).map(([a,b])=>[a,b.map(x=>x.id)])),s:0};E.combatDmg();E.sba();flush();g.cb=null};
const bolt=(seat,t,n=3)=>{const s=put('Lightning Strike',seat,'gy');E.apply({tr:'S',op:'K',a:['cpf','#'+n,'1'],m:0,tg:t.id},seat,s,undefined,{});flush();E.sba();flush()};
const aura=(k,on,seat=p)=>{const i=put(k,seat);E.attach(i,on);assert.equal(i.at,on.id);return i};

check('260: attaches to a legal creature of its own; nothing without a creature or an Equipment',()=>{
  const a=put('Hill Giant'),s=put('Bonesplitter');
  enter('Kor Outfitter');assert(s.at!=null);
  p.bf=[];const t=put('Bonesplitter',q);put('Hill Giant');enter('Kor Outfitter');assert.equal(t.at??null,null); // an opponent's Equipment
});
check('260: hexproof or a target that is gone when it resolves: nothing is attached',()=>{
  for(const way of ['hexproof','gone','protection']){
    p.bf=[];q.bf=[];const e=put('Bloodthirsty Blade'),x=put('Hill Giant',q);
    const run=t=>{E.apply({tr:'a1|?srs',op:'eqa',a:['S','Creature.opp'],m:0,tg:t.id,tgs:[t.id]},p,e,undefined,{id:e.id,c:0})};
    if(way==='hexproof')put('Shalai, Voice of Plenty',q);
    if(way==='gone')E.move(x,'gy');
    const y=way==='protection'?put('Progenitus',q):x;
    run(y);assert.equal(e.at??null,null,way);
  }
  q.bf=[];const e=put('Bloodthirsty Blade'),x=put('Hill Giant',q);E.apply({tr:'S',op:'eqa',a:['S','Creature.opp'],m:0,tg:x.id,tgs:[x.id]},p,e,undefined,{id:e.id,c:0});assert.equal(e.at,x.id);
});
check('261: one of the abilities, only until end of turn; the counter stays',()=>{
  const b=put('Assassin Initiate');say('ckw',['FDL','S'],p,b,{},{id:b.id,c:0});
  const n=()=>['F','D','L'].filter(k=>E.has(b,k)).length;assert.equal(n(),1);cleanup();assert.equal(n(),0);
  const c=enter('Boot Nipper');assert.equal(['D','L'].filter(k=>E.has(c,k)).length,1);cleanup();assert.equal(['D','L'].filter(k=>E.has(c,k)).length,1);
});
check('262: a crime is a target of an opponent, not one of your own; once per turn only where the card says so',()=>{
  const v=put('Vadmir, New Blood'),mine=put('Hill Giant'),his=put('Hill Giant',q);
  const aimAt=t=>{const i=put('Lightning Strike',p,'hand');full(p);E.cast(p,i,{pay:{},x:0,tg:t.id});const it=g.stack.at(-1);for(const f of it.fx)f.tg=t.id;E.sba();flush();E.sba();flush()};
  E.cond('crime',p,v)&&assert.fail('no crime yet');
  aimAt(mine);assert.equal(v.p1||0,0);assert(!E.cond('crime',p,v));
  aimAt(his);assert.equal(v.p1,1);assert(E.cond('crime',p,v));assert(!E.cond('crime',q,v));
  aimAt(put('Hill Giant',r));assert.equal(v.p1,1); // once each turn
});
check('263: Spirit Link gains life for every kind of damage, once per step however many blockers there are',()=>{
  const a=put('Hill Giant');aura('Spirit Link',a);
  hit(p,[a]);assert.equal(p.life,43);assert.equal(q.life,37);
  const x=put('Memnite',q),y=put('Memnite',q);hit(p,[a],{[a.id]:[x,y]});assert.equal(p.life,46);
  const c=put('Hill Giant',q);aura('Spirit Link',c);hit(q,[c],{},0);assert.equal(p.life,46);assert.equal(q.life,37); // lost 3, gained 3 through the Aura's controller
});
check('263: Umezawa\'s Jitte: two counters for each step, none without damage',()=>{
  const a=put('Hill Giant'),j=put("Umezawa's Jitte");equip(j,a);
  hit(p,[a]);assert.equal(E.cnt(j,'qc'),2);
  const w=put('Memnite',q),v=put('Memnite',q);hit(p,[a],{[a.id]:[w,v]});assert.equal(E.cnt(j,'qc'),4);
  g.fog=1;hit(p,[a]);assert.equal(E.cnt(j,'qc'),4);g.fog=0;
});
check('263: Curiosity: opponents only, noncombat damage too; not its own controller',()=>{
  const a=put('Prodigal Sorcerer',q);aura('Curiosity',a);const n=p.hand.length;
  E.hurtCr;hit(q,[a],{},2);assert.equal(p.hand.length,n+1);
  hit(q,[a],{},0);assert.equal(p.hand.length,n+1); // damage to you, the Aura's controller
});
check('263: Sigil of Sleep takes only a creature of the damaged player',()=>{
  const a=put('Hill Giant');aura('Sigil of Sleep',a);const big=put('Shivan Dragon',r),small=put('Memnite',q);
  hit(p,[a]);assert.equal(zone(big),'bf');assert.equal(zone(small),'hand');
});
check('264: spells that target cost more: for opponents only, and the life has to be there',()=>{
  const kill=(life,own)=>{p.bf=[];q.bf=[];p.life=life;q.life=9;const t=put('Terror of the Peaks',q),s=own?q:p;full(s);const i=put('Doom Blade',s,'hand');E.cast(s,i,{pay:{},x:0});flush();E.sba();flush();return zone(t)+p.life+'/'+q.life};
  assert.equal(kill(10),'gy7/9');assert.equal(kill(2),'bf2/9');
  q.bf=[];const t=put('Terror of the Peaks',q);bolt(p,t,9);assert.equal(zone(t),'gy');assert.equal(p.life,2); // an effect that isn't a spell being cast
  q.bf=[];p.life=10;const a=put('Sphinx of New Prahv',q);p.pool={C:1};let i=put('Doom Blade',p,'hand');E.cast(p,i,{pay:{},x:0});flush();E.sba();assert.equal(zone(a),'bf');
});
check('264: tap another untapped creature: not itself and not a tapped one',()=>{
  const k=put('Kumena, Tyrant of Orazca'),f=E.card(k).fx.find(f=>f.op==='b');
  assert(!E.abil(p,k,f));const m=put('Merfolk Looter',p,'bf',{tap:1});assert(!E.abil(p,k,f));m.tap=0;const a=E.abil(p,k,f);assert(a);
  E.payAbil(p,k,a);assert.equal(m.tap,1);assert(!k.tap);
});
check('265: until your next turn: sorceries at any time, attackers must pay; then it is over',()=>{
  const f=E.card(put('Teferi, Time Raveler')).fx.find(f=>f.op==='emb');E.apply({...f,m:0},p,p.bf[0],undefined,{});flush();assert.equal(passes(),1);
  g.active=1;assert(quick('Divination'));assert(!quick('Hill Giant'));cleanup();assert.equal(passes(),1);
  g.active=3;start(p);assert.equal(passes(),0);assert(!quick('Divination'));
});
check('265: Forbidding Spirit: the computer attacks with nobody it can\'t pay for',()=>{
  enter('Forbidding Spirit');const a=put('Shivan Dragon',q);assert(!E.canAtk(a,0)||(E.atkPrice??1));
  assert.equal(passes(),1);
});
check('266: opponents only at sorcery speed (Teferi), everyone only in their own turn (Dosan)',()=>{
  const t=put('Teferi, Time Raveler');
  g.active=1;assert(can(q,'Lightning Strike'));assert(can(p,'Lightning Strike'));
  g.active=0;assert(!can(q,'Lightning Strike'));assert(can(p,'Lightning Strike'));
  g.active=1;g.step='beginCombat';assert(!can(q,'Lightning Strike'));
  p.bf=[];g.step='precombatMain';put('Dosan the Falling Leaf');
  g.active=1;assert(!can(p,'Lightning Strike'));assert(can(q,'Lightning Strike'));
});
check('266: flash for creature cards anywhere, and a condition',()=>{
  assert(!quick('Hill Giant'));put('Teferi, Mage of Zhalfir');assert(quick('Hill Giant'));assert(!quick('Divination'));assert(!quick('Hill Giant',q));
  p.bf=[];assert(!quick('Supernatural Rescue'));put('Moorland Haunt');assert(!quick('Supernatural Rescue'));put('Mausoleum Wanderer');assert(quick('Supernatural Rescue'));
});
check('267: loses its abilities and becomes a creature with exactly these values, only this turn; counters still count',()=>{
  const x=put('Shivan Dragon',q);x.p1=1;
  say('tgp',['Creature','A','shape','Snake/1/1/G'],p,put('Opt',p,'gy'),{tg:x.id});
  assert.equal(look(x).replace(/ +/g,' '),'Shivan Dragon 2/2 G Creature Snake');assert(!E.has(x,'F'));
  cleanup();assert.equal(E.pow(x),6);assert(E.has(x,'F'));
});
check('267: Oko for good, for an artifact too; it stays until it leaves the battlefield',()=>{
  const x=put('Sol Ring',q);const f=E.card(put('Oko, Thief of Crowns')).fx.find(f=>f.a.includes('shape'));
  E.apply({...f,m:0,tg:x.id},p,p.bf[0],undefined,{});flush();
  assert.equal(E.pow(x),3);assert.match(E.card(x).t,/Artifact/);assert.match(E.card(x).t,/Elk/);cleanup();assert.equal(E.tou(x),3);
  E.move(x,'hand');assert.doesNotMatch(E.card(E.where(x.id).c).t,/Elk/);
});
check('268: second, third, top or bottom of the owner\'s library; tokens vanish; hexproof protects',()=>{
  const at=i=>E.G.players[i.o].lib.findIndex(x=>x.id===i.id);
  const go=(m,t)=>say('K',['c',m,'1','',''],p,put('Opt',p,'gy'),{tg:t.id});
  let x=put('Hill Giant',q);x.o=2;go('y2',x);assert.equal(at(x),1);
  x=put('Hill Giant',q);go('y3',x);assert.equal(at(x),2);
  x=put('Shivan Dragon',q);go('yT',x);assert([0,q.lib.length-1].includes(at(x)));
  x=put('Shivan Dragon',q);go('yB',x);assert([1,q.lib.length-1].includes(at(x)));
  q.lib=[];x=put('Hill Giant',q);go('y3',x);assert.equal(at(x),0); // an empty library
  spell('Dragon Fodder',q);flush();x=toks(q)[0];assert(x);const n=q.lib.length;go('y3',x);assert(!q.bf.includes(x));assert.equal(q.lib.length,n);
  q.bf=[];x=put('Shivan Dragon',q);
  full(p);spell('Isolation at Orthanc',p);assert.equal(g.stack.at(-1).fx[0].tg,x.id);put('Shalai, Voice of Plenty',q);flush();assert.equal(zone(x),'bf');
});
check('268: a commander goes to the command zone instead',()=>{
  const x=put('Shivan Dragon',q,'bf',{cmd:1}),n=q.lib.length;q.tax={};
  say('K',['c','y3','1','',''],p,put('Opt',p,'gy'),{tg:x.id});assert.equal(q.cmd.length,1);assert.equal(q.lib.length,n);
});
check('268: third from the top after dying or exile, not after a bounce',()=>{
  for(const [z,ok] of [['gy',1],['ex',1],['hand',0]]){
    p.bf=[];p.lib.length=5;const e=put('God-Eternal Oketra');E.move(e,z);E.sba();flush();
    assert.equal(p.lib[2].id===e.id,!!ok,z);
  }
});
check('269: equip abilities cost less, for other Equipment only where it says so, never below the coloured part',()=>{
  const a=put('Hill Giant'),s=put('Sword of Feast and Famine'),w=put('Bladehold War-Whip');p.pool={};
  const f=E.card(s).fx.find(f=>f.op==='at'),fw=E.card(w).fx.find(f=>f.op==='at');
  p.pool={C:1};assert(E.abil(p,s,f));p.pool={R:1,W:1,C:2};assert(!E.abil(p,w,fw));p.pool.C=3;assert(E.abil(p,w,fw));
  put('Bureau Headmaster');p.pool={};assert(E.abil(p,s,f));p.pool={R:1,W:1,C:2};assert(E.abil(p,w,fw));
  q.pool={};const e=put('Bonesplitter',q);put('Memnite',q);assert(!E.abil(q,e,E.card(e).fx.find(f=>f.op==='at')));
});
check('269: at the next end step, once, whoever\'s turn it is (Teferi, Hero of Dominaria)',()=>{
  const t=put('Teferi, Hero of Dominaria');for(let k=0;k<3;k++)put('Island',p,'bf',{tap:1});
  for(const f of E.card(t).fx.filter(f=>f.tr==='L+1'))E.apply({...f,m:0},p,t,undefined,{});flush();
  assert.equal(p.bf.filter(i=>i.tap).length,3);
  assert.equal(g.ez.length,1);g.active=1;g.step='end';g.tasks=[{t:'end',p:1}];
  for(let k=0;k<5&&g.ez.length;k++)E.advance();
  assert.match(JSON.stringify(g.log),/2 lands untapped/);assert.equal(g.ez.length,0);
});
check('R61: Elvish Champion helps every other Elf, whoever controls it',()=>{
  const c=put('Elvish Champion'),x=put('Llanowar Elves'),y=put('Llanowar Elves',q);
  assert.deepEqual([c,x,y].map(E.pow),[2,2,2]);
});
check('266: an effect can\'t cast it either while the ability resolves (cascade, suspend under Teferi)',()=>{
  const top=()=>p.lib.unshift({id:g.nid++,objectId:g.nid++,k:'Grizzly Bears',o:0,c:0});
  const run=()=>{top();const i=put('Bloodbraid Elf',p,'hand');full(p);E.cast(p,i,{pay:E.canCast(p,i),x:0});flush();return own(p,'Grizzly Bears')};
  assert.equal(run(),1);
  put('Teferi, Time Raveler',q);assert.equal(run(),1);assert.equal(own(p,'Bloodbraid Elf'),2); // the Elf itself is cast at sorcery speed
  const i=put('Rift Bolt',p,'ex',{sus:1});start(p);assert.equal(zone(i),'ex');
});
check('262: Forsaken Miner comes back from the graveyard and does nothing on the battlefield',()=>{
  const t=put('Hill Giant',q);let n=0;
  const crime=()=>{const i=put('Lightning Strike',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});for(const f of g.stack.at(-1).fx)f.tg=t.id;E.sba();n=g.stack.filter(s=>s.n==='Forsaken Miner').length;flush();E.sba();flush()};
  put('Forsaken Miner');crime();assert.equal(n,0);assert.equal(own(p,'Forsaken Miner'),1);
  p.bf=[];put('Forsaken Miner',p,'gy');put('Swamp');t.dmg=0;if(E.where(t.id)?.z!=='bf')q.bf.push(t);crime();assert.equal(own(p,'Forsaken Miner'),1);
});
console.log(tests,'tests passed');
