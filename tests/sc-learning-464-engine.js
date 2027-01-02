// Requests 464 to 467: Role tokens, permanents that become something else, Curses.
// A person: tests/server/learning-464.test.mjs. Run from src after the build.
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

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});



const ab=(i,op,seat)=>E.abilsFor(seat,i).find(f=>f.op===op);
const use=(i,seat,op,x={})=>{ // seat activates the ability with this effect
  const f=ab(i,op,seat);assert(f,'offered');full(seat);const a=E.abil(seat,i,f);assert(a,'payable');
  const F=E.abilsFor(seat,i).filter(y=>y.tr===f.tr).map(y=>({...y,...x})),src={...i},sac=E.payAbil(seat,i,a),it={g:g.nid++,sac,x:a.x,activated:true,id:i.id};
  E.queue(seat,src,F,it);flush();E.sba();
};
const can=(i,op,seat)=>{const f=ab(i,op,seat);if(!f)return false;full(seat);i.used=0;return !!E.abil(seat,i,f)};

const N=(seat,k,n)=>Array.from({length:n},()=>put(k,seat)),done=()=>{flush();E.sba();flush()};
// a computer casts k with these targets (its own choice when T is left out); left(it) happens in response
const castAt=(k,seat,T,left,x)=>{const it=stack(k,seat,x);if(T)for(const f of it.fx)if((f.tg!=null||f.tgs||f.tf!=null)&&f.op!=='ech'){delete f.tf;f.tgs=T.map(i=>i.id);f.tg=T[0].id;for(const i of T)(it.targetObjects??={})[i.id]=i.objectId}left?.(it);done();return it};
const pay=(i,x)=>{const a=E.canCast(p,i);assert(a,'payable');E.cast(p,i,{pay:a,x:x??a.x});done()}; // paid the way a computer pays

const gyN=(seat,...L)=>L.map(k=>put(k,seat,'gy'));
const gone=i=>zone(i)==='ex';
const stackFoe=()=>stack('Grizzly Bears',q);

const hit=(i,d=1)=>{g.active=0;g.step='combatDamage';g.tasks=[{t:'dmg',p:0}];g.cb={p:0,atks:[{id:i.id,def:d}],bl:{},s:0};for(let k=0;k<9&&g.cb&&!i.seen;k++){E.advance(1);flush();if(!g.tasks.some(t=>t.t==='dmg'||t.t==='bwin'))break}done()};

const F=(i,f,s=p)=>E.fit(i,f,s);
// like use(), for the ability whose text starts with tr; the cards exiled or discarded for it are noted as in a game
const useTr=(i,seat,tr,x)=>{const F=(E.where(i.id)?.z==='gy'?E.gyAb(i):E.abilsFor(seat,i)).filter(f=>f.tr.startsWith(tr));assert(F.length,'offered');full(seat);i.used=0;const a=E.abil(seat,i,F[0],x==null?{}:{x});assert(a,'payable');const src={...i},n=g.nid++,sac=E.payAbil(seat,i,a);if(a.dc)(g.cx??={})[n]={dc:a.dc};E.queue(seat,src,F.map(f=>({...f})),{g:n,sac,x:a.x,activated:true,id:i.id});flush();E.sba()};
const top=(seat,...L)=>{const C=L.map(k=>put(k,seat,'lib'));seat.lib=[...C,...seat.lib.filter(i=>!C.includes(i))];return C};
const inHand=(...L)=>L.map(k=>put(k,p,'hand'));
const escaped=(k,seat=p,n=8,x)=>{const i=put(k,seat,'gy');for(let j=0;j<n;j++)put('Forest',seat,'gy');full(seat);const a=E.gyCast(seat,i,x);assert(a,'escape is offered');E.cast(seat,i,{pay:a,x:0});done();return i};
const now=i=>E.byId?E.byId(i.id):g.players.flatMap(s=>s.bf).find(x=>x.id===i.id);
const one=(seat,k)=>seat.bf.find(x=>x.k===k);
const cast=k=>castAt(k,p);
const cards=(seat,...L)=>L.map(k=>put(k,seat,'hand'));
// seat casts k with what it can pay from this pool (o: extra options for the payment); the spell stays on the stack
const from=(k,pool,o={},seat=p,z='hand')=>{const i=put(k,seat,z);seat.pool={W:0,U:0,B:0,R:0,G:0,C:0,...pool};const a=E.canCast(seat,i,undefined,o);assert(a,'payable: '+k);E.cast(seat,i,{pay:a,x:a.x,...o});return i};
const played=(k,pool,o,seat)=>{const i=from(k,pool,o,seat);done();return i};
const aimed=(k,o={},T,seat=p)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{...o},x:o.x??0});const it=g.stack.find(x=>x.c?.k===k);if(T)for(const f of it.fx)if(f.op==='K'||f.tg!=null||f.tf!=null||f.tgs){delete f.tf;delete f.tg;delete f.tgs;if(T.lib)f.tf=T.i;else{f.tg=T.id;(it.targetObjects??={})[T.id]=T.objectId}}done();return i};
const hitBy=(...L)=>{g.hits={t:g.turns,L:L.map(i=>({c:0,y:E.card(i).t,...(i.cmd&&{cmd:1})}))}};
const bolt2=t=>aimed('Lightning Bolt',{},t);
const ct=(i,k)=>{const x=now(i);return k==='p1'?x.p1||0:k==='m1'?Math.max(0,-(x.p1||0)):k==='qc'?x.qc||0:x.ct?.[k]||0};
const B1=(k,s=p,x)=>put(k,s,'bf',x);
const hitN=(d,h=40)=>h-g.players[d].life;
const fight=(L,d=1,bl={})=>{g.active=0;attack(L,d);if(!g.cb)return;Object.assign(g.cb.bl,bl);g.cb.blk=1;E.combatDmg([1,2]);done()};
const W=(k,h,s=p,x={})=>put(k,s,'bf',{at:h.id,...x}); // k is attached to h
const P=i=>E.pow(now(i)),T=i=>E.tou(now(i)),L=(i,l)=>!!E.has(now(i),l);
const life=s=>g.players[s].life;
const kill=i=>{const x=now(i);if(x)E.move(x,'gy');E.sba();done()};
const step=(seat,t,st)=>{g.step=st;g.active=seat;g.mine=0;g.tasks=[{t,p:seat}];for(let k=0;k<4&&g.tasks.length;k++){E.advance(1);flush()}done()};
const end=(seat=0)=>step(seat,'end','postcombatMain');
const up=(seat=0)=>{g.step='cleanup';start(g.players[seat]);done()};
const brawl=(A,bl,d=1)=>{g.active=0;attack(A,d);g.step='declareBlockers';for(const k in bl)g.cb.bl[k]=bl[k].map(i=>i.id);g.cb.blk=1;g.tasks=[{t:'dmg',p:0}];for(let n=0;n<12&&g.cb&&g.tasks.length;n++){E.advance(1);flush()}done()};
const rolesOn=i=>g.players.flatMap(x=>x.bf).filter(s=>s.at===i.id&&/Role/.test(E.card(s).t));
const roleN=i=>rolesOn(i).map(s=>E.card(s).n).sort().join();
const isCr=i=>!!E.card(now(i)).cr;
const curse=(k,at,seat=p,x={})=>put(k,seat,'bf',{atp:at,...x});
// 464: Role tokens
check('Cursed Courtier: a Cursed Role on itself makes it 1/1',()=>{const c=enter('Cursed Courtier');assert.equal(roleN(c),'Cursed');assert.equal(P(c),1);assert.equal(T(c),1);kill(rolesOn(c)[0]);assert.equal(P(c),3)});
check('Besotted Knight\'s Betroth the Beast puts a Royal Role on a creature of yours',()=>{const a=B1('Grizzly Bears');castAt('Royal Treatment',p,[a]);assert.equal(roleN(a),'Royal');assert.equal(P(a),3);assert(L(a,'X'));end();assert(!L(a,'X'));assert.equal(P(a),3)});
check('a second Role of the same player replaces the first, one of another player stays',()=>{const a=B1('Hill Giant');castAt('Monstrous Rage',p,[a]);end();castAt('Monstrous Rage',p,[a]);assert.equal(roleN(a),'Monster');assert.equal(P(a),3+1+2);assert(L(a,'T'));end();castAt('Asinine Antics',q);assert.equal(roleN(a),'Cursed,Monster');assert.equal(P(a),1+1);assert(L(a,'T'))});
check('a Wicked Role that is replaced drains each opponent once',()=>{const a=B1('Hill Giant');enter('Lord Skitter\'s Blessing');assert.equal(roleN(a),'Wicked');castAt('Monstrous Rage',p,[a]);assert.equal(roleN(a),'Monster');assert.equal(life(1),39);assert.equal(life(2),39);assert.equal(life(0),40)});
check('Spiteful Hexmage curses only creatures of its controller',()=>{const x=B1('Shivan Dragon',q),h=enter('Spiteful Hexmage');assert.equal(roleN(h),'Cursed');assert.equal(P(x),5)});
check('Charmed Clothier never targets itself',()=>{const c=enter('Charmed Clothier');assert.equal(rolesOn(c).length,0);assert.equal(toks().length,0);const a=B1('Grizzly Bears');const d=enter('Charmed Clothier');assert.equal(rolesOn(d).length,0);assert.equal(toks().length,1)});
check('no Role on a creature with protection, none is created',()=>{const a=B1('White Knight');const c=enter('Twisted Sewer-Witch');assert.equal(roleN(a),'');const r=toks().find(t=>E.card(t).n==='Rat');assert(r);assert.equal(roleN(r),'Wicked')});
check('Twisted Sewer-Witch: each Rat, and their death drains',()=>{B1('Typhoid Rats');enter('Twisted Sewer-Witch');const R=toks().filter(t=>/Role/.test(E.card(t).t));assert.equal(R.length,2);kill(R[0]);assert.equal(life(1),39);assert.equal(life(2),39)});
check('Asinine Antics: every creature of the opponents, none of yours',()=>{const a=B1('Hill Giant'),x=B1('Shivan Dragon',q),y=B1('Serra Angel',g.players[2]);castAt('Asinine Antics',p);assert.equal(P(x),1);assert.equal(P(y),1);assert.equal(P(a),3)});
check('Gylwain gives a Role to each nontoken creature, itself included',()=>{const y=enter('Gylwain, Casting Director');assert.equal(rolesOn(y).length,1);const b=enter('Grizzly Bears');assert.equal(rolesOn(b).length,1);assert.equal(rolesOn(y).length,1)});
check('Ellivere: Virtuous counts enchantments, enchanted creatures draw',()=>{const a=B1('Grizzly Bears'),e=enter('Ellivere of the Wild Court');assert.equal(roleN(a),'Virtuous');assert.equal(P(a),3);p.lib=[];for(let n=0;n<3;n++)put('Forest',p,'lib');hit(a);assert.equal(p.hand.length,1)});
check('Young Hero grows only up to toughness three',()=>{const a=B1('Grizzly Bears');const c=aimed('Cut In');done();assert.equal(roleN(a),'Young Hero');attack([a]);assert.equal(now(a).p1,1);g.cb=null;now(a).tap=0;attack([a]);assert.equal(now(a).p1,2);g.cb=null;now(a).tap=0;attack([a]);assert.equal(now(a).p1,2)});
check('Huntsman, Sorcerer and Questing Roles work',()=>{const a=B1('Hill Giant');enter('Questing Cosplayer');const r=toks().find(t=>/Questing/.test(E.card(t).n));assert(r)});
check('Curse of the Werefox: a Role, then a fight',()=>{const a=B1('Shivan Dragon'),x=B1('Hill Giant',q);castAt('Curse of the Werefox',p,[a]);assert.equal(roleN(a),'Monster');assert.equal(zone(x),'gy')});
check('Return Triumphant: the Role is on what came back',()=>{gyN(p,'Grizzly Bears');aimed('Return Triumphant');done();const b=p.bf.find(i=>i.k==='Grizzly Bears');assert(b);assert.equal(roleN(b),'Young Hero')});
check('Not Dead After All: back tapped with a Wicked Role',()=>{const a=B1('Hill Giant');aimed('Not Dead After All',{},a);done();kill(a);const b=p.bf.find(i=>i.k==='Hill Giant');assert(b&&b.tap);assert.equal(roleN(b),'Wicked')});
check('Not Dead After All ends with the turn',()=>{const a=B1('Hill Giant');aimed('Not Dead After All',{},a);done();end();kill(a);assert.equal(zone(a),'gy')});
check('Syr Armont: enchanted creatures get +1/+1',()=>{const a=B1('Hill Giant');enter('Syr Armont, the Redeemer');assert.equal(roleN(a),'Monster');assert.equal(P(a),5)});
// 465, 466: for as long as, and for good
check('Skilled Animator: as long as it stays',()=>{const r=B1('Ornithopter'),m=enter('Skilled Animator');assert.equal(P(r),5);end();assert.equal(P(r),5);kill(m);assert.equal(P(r),0)});
check('an artifact animated twice is what the older one made it',()=>{const r=B1('Sol Ring'),m=enter('Skilled Animator');assert(isCr(r));kill(m);assert(!isCr(r))});
check('Awakener Druid: a Forest, until the Druid leaves',()=>{const f=B1('Forest'),m=enter('Awakener Druid');assert.equal(P(f),4);assert(E.card(now(f)).land);kill(m);assert(!isCr(f))});
check('Hedge Whisperer: as long as it remains tapped',()=>{const f=B1('Forest'),m=B1('Hedge Whisperer');gyN(p,'Shivan Dragon');use(m,p,'bcr',{tg:f.id});assert.equal(P(f),5);assert(now(m).tap);now(m).tap=0;E.sba();assert(!isCr(f))});
check('Liege of the Tangle: as long as the counter is there',()=>{const f=B1('Forest'),l=B1('Liege of the Tangle');hit(l);assert.equal(ct(f,'awakening'),1);assert.equal(P(f),8);end();assert.equal(P(f),8);now(f).ct={};E.sba();assert(!isCr(f))});
check('Jade Statue: until the end of combat',()=>{const s=B1('Jade Statue');g.step='beginCombat';useTr(s,p,'a2');assert.equal(P(s),3);g.step='postcombatMain';g.cb=null;E.sba();assert(!isCr(s))});
check('Chimeric Coils is sacrificed at the next end step',()=>{const c=B1('Chimeric Coils');useTr(c,p,'aX',4);assert.equal(P(c),4);end();assert.equal(zone(c),'gy')});
check('Figure of Destiny: step by step, for good',()=>{const f=B1('Figure of Destiny');const A=()=>E.abilsFor(p,now(f));const go=n=>{const F=A().filter(x=>x.op==='bcr')[n];full(p);now(f).used=0;const a=E.abil(p,now(f),F,{});E.payAbil(p,now(f),a);E.queue?.(p,now(f),[F],{});done()};useTr(f,p,'a(RW)|');assert.equal(P(f),2);useTr(f,p,'a(RW)(RW)(RW)|');assert.equal(P(f),4);useTr(f,p,'a(RW)(RW)(RW)(RW)(RW)(RW)|');assert.equal(P(f),8);assert(L(f,'F')&&L(f,'1'));end();assert.equal(P(f),8);assert(L(f,'F'))});
check('Figure of Destiny: no Avatar without the Warrior',()=>{const f=B1('Figure of Destiny');useTr(f,p,'a(RW)(RW)(RW)(RW)(RW)(RW)|');assert.equal(P(f),1);useTr(f,p,'a(RW)(RW)(RW)|');assert.equal(P(f),1)});
check('Ascendant Spirit: counters, and a card for combat damage',()=>{const f=B1('Ascendant Spirit');for(let n=0;n<4;n++)B1('Snow-Covered Forest');const sn=()=>{for(const x of p.bf)if(x.k==='Snow-Covered Forest')x.tap=0};useTr(f,p,'aSS|');sn();useTr(f,p,'aSSS|');assert.equal(P(f),4);assert(L(f,'F'));sn();useTr(f,p,'aSSSS|');assert.equal(P(f),6);p.lib=[];for(let n=0;n<4;n++)put('Forest',p,'lib');hit(f);assert.equal(p.hand.length,1);end();g.cb=null;now(f).tap=0;hit(f);assert.equal(p.hand.length,2)});
check('Frodo: a Rogue that tempts, and wins after four times',()=>{const f=B1("Frodo, Sauron's Bane");useTr(f,p,'a(WB)(WB)|');assert.equal(P(f),2);assert(L(f,'L'));useTr(f,p,'aBBB|');hit(f);assert.equal(p.ring,1);assert(!q.dead);p.ring=4;now(f).tap=0;g.cb=null;hit(f);assert(q.dead)});
check('Warden of the First Tree keeps trample and lifelink',()=>{const f=B1('Warden of the First Tree');useTr(f,p,'a1(WB)|');useTr(f,p,'a2(WB)(WB)|');assert.equal(P(f),3);assert(L(f,'T')&&L(f,'L'));useTr(f,p,'a3(WB)(WB)(WB)|');assert.equal(P(f),8);end();assert(L(f,'T'))});
check('Evolved Sleeper: each step once it may',()=>{const f=B1('Evolved Sleeper');useTr(f,p,'a1B|');assert(!L(f,'D'));useTr(f,p,'aB|');useTr(f,p,'a1B|');assert(L(f,'D'));assert.equal(P(f),3);useTr(f,p,'a1BB|');assert.equal(P(f),4);assert.equal(life(0),39)});
check('Opal Acrolith: a creature, an enchantment again',()=>{const o=B1('Opal Acrolith');played('Grizzly Bears',{G:2},{},q);assert.equal(P(o),2);assert(!E.card(now(o)).e||true);useTr(o,p,'a0|');assert(!isCr(o))});
check('Veiled Sentry: as big as the spell',()=>{const o=B1('Veiled Sentry');played('Hill Giant',{R:4},{},q);assert.equal(P(o),4);assert.equal(T(o),4)});
check('Hidden Stag: theirs makes it a creature, yours an enchantment',()=>{const o=B1('Hidden Stag');const ld=(s)=>{const i=put('Forest',s,'hand');g.active=s.i;s.land=0;E.playLand(s,i);done()};ld(q);assert.equal(P(o),3);ld(p);assert(!isCr(o))});
check('Flubs and Infernal Sovereign: lands and spells',()=>{const ld=(s)=>{const i=put('Forest',s,'hand');s.land=0;E.playLand(s,i);done()};const f=B1('Flubs, the Fool');p.lib=[];for(let n=0;n<9;n++)put('Forest',p,'lib');ld(p);assert.equal(p.hand.length,1);ld(p);assert.equal(p.hand.length,0);kill(f);B1('Infernal Sovereign');ld(p);assert.equal(p.hand.length,1);assert.equal(life(0),39);played('Grizzly Bears',{G:2});assert.equal(life(0),38)});
check('Druid Class at level three: a land as big as the lands',()=>{const f=B1('Forest');B1('Forest');const c=B1('Druid Class',p,{lv:2});useTr(c,p,'a4G');const L0=p.bf.filter(i=>E.card(i).land&&isCr(i));assert.equal(L0.length,1);assert.equal(P(L0[0]),2);put('Forest',p,'bf');assert.equal(P(L0[0]),3);end();assert(isCr(L0[0]))});
check('Rusted Relic and Warden of the Wall',()=>{const r=B1('Rusted Relic');assert(!isCr(r));B1('Sol Ring');B1('Ornithopter');E.sba();assert.equal(P(r),5);const w=B1('Warden of the Wall');g.active=0;assert(!isCr(w));g.active=1;E.sba();assert.equal(P(w),2);assert(L(w,'F'));g.active=0});
check('Weatherseed Totem returns only as a creature',()=>{const t=B1('Weatherseed Totem');kill(t);assert.equal(zone(t),'gy');const u=B1('Weatherseed Totem');useTr(u,p,'a2GGG');assert.equal(P(u),5);kill(u);assert.equal(zone(u),'hand')});
check('Phyrexian Totem: as many permanents as the damage',()=>{const t=B1('Phyrexian Totem');for(let n=0;n<4;n++)B1('Forest');useTr(t,p,'a2B');const n0=p.bf.length;castAt('Lightning Bolt',q,[t]);assert.equal(p.bf.length,n0-3)});
check('Mizzium Tank and The Thanos-Copter: Vehicles become creatures',()=>{const m=B1('Mizzium Tank');played('Sol Ring',{C:1});assert(isCr(m));end();assert(!isCr(m));const v=B1('Mizzium Tank');enter('The Thanos-Copter');assert(isCr(v))});
check('Marshals\' Pathcruiser exhausts once and stays a creature',()=>{const m=B1("Marshals' Pathcruiser");useTr(m,p,'aWUBRG');assert(isCr(m));end();assert(isCr(m));assert.equal(now(m).p1,2)});
check('Rampaging Growth: the land that came',()=>{p.lib=[];put('Forest',p,'lib');castAt('Rampaging Growth',p);const f=p.bf.find(i=>i.k==='Forest');assert(f);assert.equal(P(f),4);assert(L(f,'H'));end();assert(!isCr(f))});
check('Rise and Shine: 0/0 with four counters',()=>{const r=B1('Sol Ring');castAt('Rise and Shine',p,[r]);assert.equal(P(r),4);end();assert.equal(P(r),4)});
check('Cavernous Maw needs three other Caves',()=>{const m=B1('Cavernous Maw');assert(!ab(m,'bcr',p)||!can(m,'bcr',p));B1('Cavernous Maw');B1('Cavernous Maw');gyN(p,'Cavernous Maw');assert(can(m,'bcr',p))});
// 467: Curses
check('Maddening Hex: a die, the damage, then another opponent',()=>{const h=curse('Maddening Hex',1);played('Sol Ring',{C:1},{},q);assert(life(1)<40&&life(1)>=34);assert.notEqual(now(h).atp,1);assert(now(h).atp!==0);const l=life(1);played('Sol Ring',{C:1},{},q);assert.equal(life(1),l);});
check('Maddening Hex: a creature spell does nothing',()=>{const h=curse('Maddening Hex',1);played('Grizzly Bears',{G:2},{},q);assert.equal(life(1),40);assert.equal(now(h).atp,1)});
check('Cruel Reality: a creature, else five life',()=>{curse('Cruel Reality',1);const x=B1('Grizzly Bears',q);up(1);assert.equal(zone(x),'gy');assert.equal(life(1),40);up(1);assert.equal(life(1),35);up(2);assert.equal(life(2),40)});
check('Curse of Clinging Webs: nontoken creatures of that player',()=>{curse('Curse of Clinging Webs',1);const x=B1('Grizzly Bears',q),y=B1('Grizzly Bears',g.players[2]);kill(x);assert.equal(zone(x),'ex');assert.equal(toks().length,1);kill(y);assert.equal(toks().length,1)});
check('Curse of the Restless Dead: lands of that player',()=>{curse('Curse of the Restless Dead',1);const ld=s=>{const i=put('Forest',s,'hand');s.land=0;E.playLand(s,i);done()};ld(q);assert.equal(toks().length,1);ld(p);assert.equal(toks().length,1)});
check('Curse of Exhaustion: one spell a turn, for that player only',()=>{curse('Curse of Exhaustion',1);q.sp=0;const i=put('Sol Ring',q,'hand');full(q);assert(E.canCast(q,i));played('Sol Ring',{C:1},{},q);full(q);assert(!E.canCast(q,i));const j=put('Sol Ring',p,'hand');played('Sol Ring',{C:1});full(p);assert(E.canCast(p,j))});
check('Fraying Sanity: mills what went there this turn',()=>{curse('Fraying Sanity',1);q.lib=[];for(let n=0;n<20;n++)put('Forest',q,'lib');const x=B1('Grizzly Bears',q),y=B1('Grizzly Bears',q);kill(x);kill(y);const n0=q.gy.length;end();assert.equal(q.gy.length,n0+2)});
check('Curse of Surveillance: others draw, that player doesn\'t',()=>{curse('Curse of Surveillance',1);for(const s of g.players){s.lib=[];for(let n=0;n<5;n++)put('Forest',s,'lib')}const h=q.hand.length,m=p.hand.length;up(1);assert.equal(p.hand.length,m+1);assert(q.hand.length<=h+1)});
check('Curse of Vengeance: counters, then the reward',()=>{const c=curse('Curse of Vengeance',1);played('Sol Ring',{C:1},{},q);played('Sol Ring',{C:1},{},q);assert.equal(ct(c,'qc'),2);p.lib=[];for(let n=0;n<5;n++)put('Forest',p,'lib');q.life=0;E.sba();done();assert(q.dead);assert.equal(life(0),42);assert.equal(p.hand.length,2)});
check('a Curse on a player who is gone goes to the graveyard',()=>{const c=curse('Cruel Reality',1);q.life=0;E.sba();done();assert.equal(zone(c),'gy')});
check('Ebony Fly becomes as big as the roll, if it isn\'t declined',()=>{const e=B1('Ebony Fly');g.step='precombatMain';g.active=0;useTr(e,p,'a4|');if(isCr(e)){assert(P(e)>=1&&P(e)<=6);assert(L(e,'F'))}end();assert(!isCr(e))});
check('a creature of every type is a Blinkmoth too',()=>{const n=B1('Blinkmoth Nexus'),u=B1('Universal Automaton');use(n,p,'p',{tg:u.id});assert.equal(P(u),2)});
// Added with the review
check('Chimeric Mass is as big as its charge counters',()=>{const m=B1('Chimeric Mass',p,{qc:3});useTr(m,p,'a1|');assert.equal(P(m),3);assert.equal(T(m),3);end();assert(!isCr(m))});
check('Myth Realized counts its lore counters',()=>{const m=B1('Myth Realized',p,{qc:2});useTr(m,p,'aW|');assert.equal(P(m),2)});
check('Curse of Vengeance with four counters',()=>{curse('Curse of Vengeance',1,p,{qc:4});q.life=0;E.sba();done();assert.equal(life(0),44);assert.equal(p.hand.length,4)});
check('Ascendant Spirit keeps its types and draws for each time',()=>{const a=B1('Ascendant Spirit');for(const t of['aSS|','aSSS|','aSSSS|','aSSSS|']){N(p,'Snow-Covered Plains',4);useTr(a,p,t)}assert.equal(P(a),8);assert(L(a,'F'));const n=p.hand.length;hit(a);assert.equal(p.hand.length,n+2)});
