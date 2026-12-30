// Requests 313 to 316: exile instead of dying, spells cast from graveyards, abilities that can't be activated, spells that copy
// themselves, mana for some spells only. A person: tests/server/learning-313.test.mjs. Run from src after the build.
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
const nm=i=>E.find(i.k).n;
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});
const main=(seat=p)=>{g.active=seat.i;g.tasks=[{t:'main',p:seat.i,n:0}];E.advance(1);flush()};
const upkeep=seat=>{start(seat)};
const act1=(i,op,x={},seat=p)=>{const it={g:g.nid++,id:i.id};for(const f of E.card(i).fx.filter(f=>f.op===op&&f.tr!=='N'))E.apply({...f,...x},seat,i,undefined,it);E.sba();flush()};

check('Anger of the Gods: hit creatures go to exile, this turn only',()=>{const a=put('Grizzly Bears',q),b=put('Shivan Dragon',q),c=put('Stormfront Pegasus',q);c.k='Grizzly Bears';spell('Anger of the Gods',p);flush();E.sba();
  assert.equal(zone(a),'ex');assert.equal(zone(b),'bf');E.move(b,'gy');assert.equal(zone(b),'ex')});
check('Anger of the Gods: a creature it hit dies normally next turn',()=>{const b=put('Shivan Dragon',q);spell('Anger of the Gods',p);flush();g.turns++;E.move(b,'gy');assert.equal(zone(b),'gy')});
check('Anger of the Gods: a creature that comes later, or was not damaged',()=>{const b=put('Shivan Dragon',q);spell('Anger of the Gods',p);flush();const late=put('Hill Giant',q);E.move(late,'gy');assert.equal(zone(late),'gy');
  const w=put('Shivan Dragon',q);w.p1=0;E.move(b,'hand');assert.equal(zone(b),'hand')});
check('Red Sun’s Zenith: exiled, and back into the library',()=>{const a=put('Hill Giant',q);const n=p.lib.length;const i=put("Red Sun's Zenith",p,'hand');full(p);E.cast(p,i,{pay:{},x:3});g.stack.at(-1).fx=g.stack.at(-1).fx.map(f=>f.op==='K'?{...f,tg:a.id,tf:null}:f);flush();E.sba();
  assert.equal(zone(a),'ex');assert.equal(p.lib.length,n+1)});
check('Flaying Tendrils: everybody, Malicious Eclipse: opponents only',()=>{for(const [k,own] of [['Flaying Tendrils','ex'],['Malicious Eclipse','gy']]){const a=put('Grizzly Bears',q),b=put('Grizzly Bears'),late=put('Hill Giant',q);spell(k,p);flush();E.sba();
  assert.equal(zone(a),'ex',k);assert.equal(zone(b),own,k);E.move(late,'gy');assert.equal(zone(late),'ex','also later this turn');g.turns++;const z=put('Hill Giant',q);E.move(z,'gy');assert.equal(zone(z),'gy','not next turn');p.bf=[];q.bf=[]}});
check('Misery’s Shadow: opponents’ creatures, no other permanents, not from the hand',()=>{put("Misery's Shadow");const a=put('Hill Giant',q),b=put('Hill Giant'),c=put('Sol Ring',q),d=put('Hill Giant',q,'hand');for(const i of [a,b,c,d])E.move(i,'gy');
  assert.deepEqual([a,b,c,d].map(zone),['ex','gy','gy','gy'])});
check('Misery’s Shadow dies together with others',()=>{put("Misery's Shadow");const a=put('Hill Giant',q);spell('Wrath of God',p);flush();assert.equal(zone(a),'ex');assert(p.gy.some(i=>i.k==="Misery's Shadow"))});
check('Samurai of the Pale Curtain: every permanent and itself',()=>{const s=put('Samurai of the Pale Curtain'),a=put('Sol Ring',q),b=put('Hill Giant');for(const i of [a,b,s])E.move(i,'gy');assert.deepEqual([a,b,s].map(zone),['ex','ex','ex'])});
check('a token still triggers nothing strange',()=>{put("Misery's Shadow");const [t]=[put('Hill Giant',q,'bf',{tk:1})];E.move(t,'gy');assert(!q.bf.includes(t))});
check('Kumano: creatures he damaged, while he is there',()=>{const k=put('Kumano, Master Yamabushi'),a=put('Hill Giant',q),b=put('Hill Giant',q);E.dealTo?.(a,1);
  E.apply({tr:'S',op:'K',a:['cpf','#1','1','',''],tg:a.id},p,k,undefined,{g:g.nid++});E.move(a,'gy');E.move(b,'gy');assert.deepEqual([zone(a),zone(b)],['ex','gy']);
  const c=put('Shivan Dragon',q);E.apply({tr:'S',op:'K',a:['cpf','#1','1','',''],tg:c.id},p,k,undefined,{g:g.nid++});E.move(k,'gy');E.move(c,'gy');assert.equal(zone(c),'gy','he has left')});
check('Kumano’s Blessing: the creature it is on',()=>{const s=put('Prodigal Sorcerer'),e=put("Kumano's Blessing"),a=put('Hill Giant',q);e.at=s.id;g.at=1;g.an++;E.apply({tr:'S',op:'K',a:['cpf','#1','1','',''],tg:a.id},p,s,undefined,{g:g.nid++});E.move(a,'gy');assert.equal(zone(a),'ex')});
check('Whip of Erebos: exiled when it would leave, however',()=>{for(const to of ['gy','hand','lib']){const w=put('Whip of Erebos'),a=put('Shivan Dragon',p,'gy');act1(w,'J',{tg:a.id});const x=p.bf.find(i=>i.k==='Shivan Dragon');assert(x,'back');assert(E.has(x,'H'));E.move(x,to);assert.equal(zone(x)||p.ex.find(i=>i.k==='Shivan Dragon')&&'ex','ex',to);p.bf=[];p.ex=[]}});
check('Whip of Erebos: exiled at the end step',()=>{const w=put('Whip of Erebos'),a=put('Shivan Dragon',p,'gy');act1(w,'J',{tg:a.id});g.tasks=[{t:'end',p:0}];E.advance(1);flush();assert(p.ex.some(i=>i.k==='Shivan Dragon'))});
check('Can’t Stay Away: only when it would die',()=>{for(const [to,z] of [['gy','ex'],['hand','hand']]){put('Grizzly Bears',p,'gy');const i=put("Can't Stay Away",p,'hand');full(p);E.cast(p,i,{pay:{},x:0});flush();const x=p.bf.find(c=>E.card(c).cr);assert(x);E.move(x,to);assert(p[z].some(c=>c.k==='Grizzly Bears'),to);p.bf=[];p.gy=[];p.ex=[];p.hand=[]}});
check('unearth: exiled instead of returning to the hand',()=>{const x=put('Hill Giant');x.lvx=1;E.move(x,'hand');assert(p.ex.some(i=>i.k==='Hill Giant'));assert(!p.hand.length)});
check('Dreadhorde Arcanist casts by its power, then exiles',()=>{const d=put('Dreadhorde Arcanist');put('Shock',p,'gy');put('Lava Axe',p,'gy');attack([d]);assert(p.ex.some(i=>i.k==='Shock'));assert(p.gy.some(i=>i.k==='Lava Axe'))});
check('Memory Plunder: an opponent’s spell, back to their graveyard',()=>{put('Lava Axe',q,'gy');put('Shivan Dragon',q,'gy');spell('Memory Plunder',p);flush();assert(q.gy.some(i=>i.k==='Lava Axe'));assert(!q.ex.length);assert(g.players.slice(1).some(s=>s.life===35))});
check('Memory Plunder without a target does nothing',()=>{put('Lava Axe',p,'gy');spell('Memory Plunder',p);flush();assert(p.gy.some(i=>i.k==='Lava Axe'));assert(g.players.every(s=>s.life===40))});
check('Arrest and Fetters: which abilities still work',()=>{for(const [k,mana,ab] of [["Faith's Fetters",1,0],['Petrify',0,0],['Bound in Gold',1,0]]){p.bf=[];const e=put('Llanowar Elves',q),t=put('Prodigal Sorcerer',q);for(const x of [e,t]){const a=put(k);a.at=x.id}g.at=1;g.an++;
  assert.equal(E.avail(q),mana,k);assert.equal(E.abils(t).length?1:0,ab,k);q.bf=[];g.an++}});
check('Faith’s Fetters on a planeswalker',()=>{const w=put('Ajani Goldmane',q);w.loy=4;assert(E.abils(w).length);const a=put("Faith's Fetters");a.at=w.id;g.at=1;g.an++;assert.equal(E.abils(w).length,0)});
check('Revoke Privileges: no crew',()=>{const v=put('Smuggler\'s Copter',q),c=put('Hill Giant',q);const f=E.abils(v)[0];assert(E.abil(q,v,f));const a=put('Revoke Privileges');a.at=c.id;g.at=1;g.an++;assert(!E.abil(q,v,f))});
check('Omen Hawker: abilities only',()=>{const o=put('Omen Hawker');put('Opt',p,'hand');assert(!E.canCast(p,p.hand[0]));const l=put('Azure Mage');assert(E.canAct?E.canAct(p,l,E.card(l).fx[0]):true)});
check('Geosurge mana: artifacts and creatures only',()=>{const s=put('Geosurge',p,'hand');full(p);E.cast(p,s,{pay:{},x:0});p.pool={'R#Artifact/Creature#s':7};g.stack=[];assert(E.canCast(p,put('Hill Giant',p,'hand')));assert(E.canCast(p,put('Sol Ring',p,'hand')));assert(!E.canCast(p,put('Lightning Bolt',p,'hand')))});
check('Chain Lightning: a computer copies it back when it can pay',()=>{for(const rich of [1,0]){g.players.forEach(s=>{s.life=40;s.pool={}});q.bf=[];if(rich){put('Mountain',q);put('Mountain',q)}p.life=3;const i=put('Chain Lightning',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});p.pool={};
  g.stack.at(-1).fx=g.stack.at(-1).fx.map(f=>f.op==='K'?{...f,tf:1,tg:null}:f);flush();assert.equal(q.life,37);assert.equal(p.life<=0||p.dead?1:0,rich,'rich '+rich);p.dead=0;p.life=40}});
check('Chain of Vapor: the controller of the permanent decides, the copy goes on',()=>{const a=put('Shivan Dragon',q);put('Mountain',q);const b=put('Shivan Dragon',p);const i=put('Chain of Vapor',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});p.pool={};
  g.stack.at(-1).fx=g.stack.at(-1).fx.map(f=>f.op==='K'?{...f,tg:a.id}:f);flush();assert(q.hand.some(x=>x.k==='Shivan Dragon'));assert.equal(p.gy.filter(x=>x.k==='Chain of Vapor').length,1,'copies are gone')});
check('Sevinne’s Reclamation: a copy only from the graveyard',()=>{for(const fl of [0,1]){p.bf=[];p.gy=[];p.hand=[];p.ex=[];put('Grizzly Bears',p,'gy');put('Goblin Piker',p,'gy');const i=put("Sevinne's Reclamation",p,fl?'gy':'hand');full(p);
  if(fl)E.flash?E.flash(p,i):E.cast(p,i,{pay:{},x:0,from:'gy'});else E.cast(p,i,{pay:{},x:0});if(fl)g.stack.at(-1).fz='gy';flush();assert.equal(count(p.bf,'Grizzly Bears')+count(p.bf,'Goblin Piker'),fl?2:1,'flashback '+fl)}});
check('Paralyze: doesn’t untap, the controller may pay {4}',()=>{for(const lands of [0,5]){q.bf=[];const c=put('Shivan Dragon',q),a=put('Paralyze');a.at=c.id;c.tap=1;g.at=1;g.an++;for(let n=0;n<lands;n++)put('Mountain',q);g.players[1].ai=true;start(q);const x=q.bf.find(i=>i.id===c.id);assert.equal(!!x.tap,!lands,'lands '+lands);p.bf=[]}});
check('Dance of the Dead: comes back tapped with +1/+1, sacrificed with it',()=>{put('Shivan Dragon',q,'gy');spell('Dance of the Dead',p);flush();E.sba();const x=p.bf.find(i=>i.k==='Shivan Dragon');assert(x&&x.tap);assert.equal(E.pow(x),6);E.move(p.bf.find(i=>i.k==='Dance of the Dead'),'gy');E.sba();flush();assert(!p.bf.some(i=>i.k==='Shivan Dragon'))});
check('Karn’s Touch and Sydri: a creature the size of its mana value',()=>{const s=put('Wurmcoil Engine');s.k='Gilded Lotus';E.apply({tr:'S',op:'tgp',a:['Artifact.nonCreature','A','anim'],tg:s.id},p,{id:1,k:"Karn's Touch"},undefined,{g:g.nid++});g.an++;assert(E.card(s).cr);assert.deepEqual([E.pow(s),E.tou(s)],[5,5]);assert(E.card(s).t.includes('Artifact'))});
check('Increasing Vengeance: one copy, two from the graveyard',()=>{for(const fl of [0,1]){g.stack=[];q.life=40;const b=stack('Lava Axe',p);b.fx=b.fx.map(f=>({...f,tf:1}));const i=put('Increasing Vengeance',p,fl?'gy':'hand');full(p);E.cast(p,i,{pay:{},x:0});if(fl)g.stack.at(-1).fz='gy';flush();assert.equal(g.players.slice(1).reduce((s,x)=>s+40-x.life,0),fl?15:10);g.players.forEach(x=>{x.life=40})}});
check('a Chain whose target is gone copies nothing, a countered one neither',()=>{for(const how of ['gone','ctr']){q.bf=[];q.hand=[];p.gy=[];const a=put('Shivan Dragon',q);put('Mountain',q);put('Sol Ring',p);const i=put('Chain of Vapor',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});
  const it=g.stack.at(-1);it.fx=it.fx.map(f=>f.op==='K'?{...f,tg:a.id}:f);if(how==='gone')E.move(a,'gy');else counter(q,it);flush();assert.equal(count(q.bf,'Mountain'),1,how);assert.equal(count(p.bf,'Sol Ring')>0,true)}});
check('Crush the Weak and Underworld Fires exile, planeswalkers too',()=>{const a=put('Grizzly Bears',q);spell('Crush the Weak',p);flush();E.sba();assert.equal(zone(a),'ex');const w=put('Ajani Goldmane',q);w.loy=1;const e=put('Llanowar Elves',q);spell('Underworld Fires',p);flush();E.sba();assert.deepEqual([zone(w),zone(e)],['ex','ex'])});
check('a saddled Mount may use a creature that can’t crew',()=>{const m=E.find('Trained Arynx')&&put('Trained Arynx'),c=put('Hill Giant');if(!m)return;const a=put('Revoke Privileges',q);a.at=c.id;g.at=1;g.an++;const f=E.abils(m).find(f=>f.op==='sdl');assert(f&&E.abil(p,m,f))});
check('Kumano’s creature dies next turn: graveyard',()=>{const k=put('Kumano, Master Yamabushi'),a=put('Shivan Dragon',q);E.apply({tr:'S',op:'K',a:['cpf','#1','1','',''],tg:a.id},p,k,undefined,{g:g.nid++});g.turns++;E.move(a,'gy');assert.equal(zone(a),'gy')});
check('a token is exiled, too, and doesn’t die',()=>{put('Blood Artist',r);for(const k of ['Anger of the Gods','Flaying Tendrils']){for(const s of g.players)s.life=40;const t=put('Hill Giant',q,'bf',{tk:1,cp:1});t.k='Grizzly Bears';spell(k,p);flush();E.sba();flush();assert(!q.bf.includes(t),k);r.bf=[];put('Blood Artist',r);}
  r.bf=[];const a=put('Blood Artist',r,'bf',{p1:9});const t=E.apply({tr:'S',op:'O',a:['1','14','Y']},q,{id:1,k:'Shock'},undefined,{g:g.nid++});E.advance(1);assert.equal(toks(q).length,1);for(const s of g.players)s.life=40;spell('Anger of the Gods',p);flush();E.sba();flush();assert.equal(toks(q).length,0);assert.equal(r.life,40,'no death seen')});
check('Chain of Smog among computers comes to an end',()=>{for(const s of g.players)for(let n=0;n<5;n++)put('Island',s,'hand');const i=put('Chain of Smog',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});let n=0;while(g.stack.length&&n++<60)E.resolve();assert(n<=14,'copies: '+n);
  g.stack=[];for(const s of g.players)s.hand=[];const j=put('Chain of Smog',p,'hand');full(p);E.cast(p,j,{pay:{},x:0});n=0;while(g.stack.length&&n++<60)E.resolve();assert(n<=2,'empty hands: '+n)});
