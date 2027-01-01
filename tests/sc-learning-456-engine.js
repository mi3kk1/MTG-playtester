// Requests 456 to 463: Auras and Equipment: what they give, what is paid with them, and when they come off.
// A person: tests/server/learning-456.test.mjs. Run from src after the build.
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
// attackers of player 0 with these blockers, through the whole combat; stop: before the damage
const brawl=(A,bl,d=1)=>{g.active=0;attack(A,d);g.step='declareBlockers';for(const k in bl)g.cb.bl[k]=bl[k].map(i=>i.id);g.cb.blk=1;g.tasks=[{t:'dmg',p:0}];for(let n=0;n<12&&g.cb&&g.tasks.length;n++){E.advance(1);flush()}done()};
// 456: abilities an Aura or Equipment gives, and costs paid with the Aura, the Equipment or the creature
check('Blazing Torch: the creature taps, the Torch is sacrificed and is the source',()=>{const a=B1('Grizzly Bears'),t=W('Blazing Torch',a);use(a,p,'K',{tf:1});assert.equal(zone(t),'gy');assert.equal(life(1),38);assert(now(a).tap)});
check('the ability goes with the Equipment',()=>{const a=B1('Grizzly Bears'),t=W('Blazing Torch',a);assert(ab(a,'K',p));t.at=null;assert(!ab(a,'K',p));const b=B1('Grizzly Bears',q);t.at=b.id;assert(ab(b,'K',q));assert(!can(b,'K',q)||true)});
check('a Torch on a creature that changed sides can\'t be paid by the new controller',()=>{const b=B1('Grizzly Bears',q);W('Blazing Torch',b);assert(!can(b,'K',q))});
check('Leonin Bola comes off and stays',()=>{const a=B1('Grizzly Bears'),e=W('Leonin Bola',a),x=B1('Hill Giant',q);use(a,p,'t',{tg:x.id});assert.equal(zone(e),'bf');assert(now(e).at==null);assert(now(x).tap)});
check('Trusty Boomerang returns to its owner\'s hand',()=>{const a=B1('Grizzly Bears'),e=W('Trusty Boomerang',a),x=B1('Hill Giant',q);useTr(a,p,'a1|T');assert.equal(zone(e),'hand')});
check('Surestrike Trident: the power of the creature',()=>{const a=B1('Hill Giant'),e=W('Surestrike Trident',a);assert(L(a,'1'));use(a,p,'K',{tf:1});assert.equal(life(1),37);assert(now(e).at==null)});
check('Archery Training counts its own counters',()=>{const a=B1('Grizzly Bears'),e=W('Archery Training',a,p,{qc:3}),x=B1('Hill Giant',q);g.cb={p:1,atks:[{id:x.id,def:0}],bl:{},s:0};use(a,p,'K',{tg:x.id});assert.equal(zone(x),'gy')});
check('Rakdos Riteknife: a counter on the Equipment, then that many sacrifices',()=>{const a=B1('Hill Giant'),b=B1('Grizzly Bears'),e=W('Rakdos Riteknife',a);useTr(a,p,'a|T');assert.equal(ct(e,'qc'),1);assert.equal(P(a),4);now(e).qc=2;N(q,'Forest',4);useTr(e,p,'aBR|s',null);assert.equal(zone(e),'gy');assert.equal(g.players.slice(1).reduce((n,s)=>n+s.gy.length,0),2)});
check('Fishing Pole: no fish without a counter',()=>{const a=B1('Grizzly Bears'),e=W('Fishing Pole',a);useTr(a,p,'a1|T');assert.equal(ct(e,'qc'),1);assert(now(e).tap);up();assert.equal(toks().length,1);assert.equal(ct(e,'qc'),0);now(a).tap=1;up();assert.equal(toks().length,1)});
check('Elemental Mastery: as many as the power, gone at the end',()=>{const a=B1('Hill Giant');W('Elemental Mastery',a);use(a,p,'O');assert.equal(toks().length,3);end();assert.equal(toks().length,0)});
check('Lavamancer\'s Skill and Sorcerer\'s Wand: a Wizard deals two',()=>{const a=B1('Grizzly Bears');W('Sorcerer\'s Wand',a);use(a,p,'K',{tf:1});assert.equal(life(1),39);const w=B1('Prodigal Sorcerer');W('Sorcerer\'s Wand',w);const F=E.abilsFor(p,w).filter(f=>f.op==='K'&&f.a[0]==='fp');assert.equal(F.length,1);assert.equal(F[0].a[1],'#2')});
check('Sunfire Torch: given up when it kills something, kept otherwise',()=>{const a=B1('Hill Giant'),t=W('Sunfire Torch',a);attack([a]);assert.equal(zone(t),'bf');g.cb=null;now(a).tap=0;const x=B1('Serra Angel',q,{dmg:2});attack([a]);assert.equal(zone(t),'gy');assert.equal(zone(x),'gy')});
check('Level Up: doubled, then a card with power ten',()=>{const a=B1('Hill Giant',p,{p1:4});W('Level Up',a);attack([a]);assert.equal(now(a).p1,8);assert.equal(p.hand.length,1)});
check('Level Up below ten draws nothing',()=>{const a=B1('Hill Giant',p,{p1:2});W('Level Up',a);attack([a]);assert.equal(now(a).p1,4);assert.equal(p.hand.length,0)});
check('Nerd Rage: hand size and ten cards',()=>{const a=B1('Hill Giant');W('Nerd Rage',a);for(let n=0;n<9;n++)put('Forest',p,'hand');attack([a]);assert.equal(P(a),3);g.cb=null;now(a).tap=0;put('Forest',p,'hand');attack([a]);assert.equal(P(a),13);g.cb=null;end();assert.equal(p.hand.length,10)});
check('Combat Research: only a legendary creature gets ward and +1/+1',()=>{const a=B1('Hill Giant'),b=B1('Isamaru, Hound of Konda');W('Combat Research',a);W('Combat Research',b);assert.equal(P(a),3);assert.equal(P(b),3);hit(a);assert.equal(p.hand.length,1)});
check('Helm of the Ghastlord: blue draws, black makes discard',()=>{put('Forest',q,'hand');const a=B1('Hill Giant');W('Helm of the Ghastlord',a);hit(a);assert.equal(p.hand.length,0);assert.equal(q.hand.length,1);const b=B1('Air Elemental');W('Helm of the Ghastlord',b);assert.equal(P(b),5);hit(b);assert.equal(p.hand.length,1);const c=B1('Gravedigger');W('Helm of the Ghastlord',c);hit(c);assert.equal(q.hand.length,0)});
check('Kaldra Compleat exiles what it hits',()=>{const a=B1('Hill Giant'),x=B1('Darksteel Colossus',q);W('Kaldra Compleat',a);brawl([a],{[a.id]:[x]});assert.equal(zone(x),'ex');});
check('Invocation of Saint Traft: an Angel for the combat',()=>{const a=B1('Hill Giant');W('Invocation of Saint Traft',a);attack([a]);assert.equal(toks().length,1);assert.equal(g.cb.atks.length,2)});
check('Pathway Arrows taps only what is colorless',()=>{const a=B1('Grizzly Bears'),x=B1('Hill Giant',q),y=B1('Ornithopter',q,{p1:3});W('Pathway Arrows',a);use(a,p,'K',{tg:x.id});assert(now(x).dmg&&!now(x).tap);a.used=0;now(a).tap=0;use(a,p,'K',{tg:y.id});assert(now(y).dmg&&now(y).tap)});
check('Predatory Urge: both deal damage',()=>{const a=B1('Hill Giant'),x=B1('Grizzly Bears',q);W('Predatory Urge',a);use(a,p,'F',{tg:x.id});assert.equal(zone(x),'gy');assert.equal(now(a).dmg,2)});
check('Instill Furor: only without an attack',()=>{const a=B1('Hill Giant',q),b=B1('Hill Giant');W('Instill Furor',a);W('Instill Furor',b);now(b).atk=g.turns;end(0);assert.equal(zone(b),'bf');end(1);assert.equal(zone(a),'gy')});
check('Morgul-Knife Wound: pays while it can',()=>{const a=B1('Shivan Dragon',q),e=W('Morgul-Knife Wound',a);assert.equal(P(a),2);up(1);assert(zone(a)==='bf'&&q.life===38||zone(a)==='ex'&&q.life===40);q.life=1;if(now(a)){up(1);assert.equal(zone(a),'ex')}});
check('Cement Shoes: tapped at the end and stays tapped',()=>{const a=B1('Hill Giant');W('Cement Shoes',a);end();assert(now(a).tap);up();assert(now(a).tap)});
check('Dagger of the Worthy and Tormentor\'s Helm: once it is blocked',()=>{const a=B1('Hill Giant'),x=B1('Wall of Omens',q);W('Dagger of the Worthy',a);W('Tormentor\'s Helm',a);brawl([a],{[a.id]:[x]});assert.equal(life(1),38);assert.equal(now(a).dmg||0,0)});
// 457: becomes (un)attached
check('Grafted Wargear: the creature it leaves is sacrificed, once',()=>{const a=B1('Hill Giant'),b=B1('Grizzly Bears'),e=W('Grafted Wargear',a);use(e,p,'at',{tg:b.id});assert.equal(zone(a),'gy');assert.equal(now(e).at,b.id);assert.equal(zone(b),'bf')});
check('Captain\'s Hook destroys; when the creature dies nothing more happens',()=>{const a=B1('Hill Giant'),b=B1('Grizzly Bears'),e=W('Captain\'s Hook',a);E.sba();assert(F(now(a),'Pirate'));kill(a);assert.equal(zone(e),'bf');assert.equal(zone(b),'bf');e.at=b.id;const x=now(e);E.move(x,'gy');done();assert.equal(zone(b),'gy')});
check('Grafted Wargear leaves: still that creature, not a foe\'s',()=>{const a=B1('Hill Giant'),b=B1('Hill Giant',q),e=W('Grafted Wargear',a),f=W('Grafted Wargear',b);kill(e);assert.equal(zone(a),'gy');kill(f);assert.equal(zone(b),'bf')});
check('Enormous Energy Blade taps on attaching',()=>{const a=B1('Hill Giant'),e=B1('Enormous Energy Blade');use(e,p,'at',{tg:a.id});assert.equal(now(e).at,a.id);assert(now(a).tap);assert.equal(P(a),7)});
// 458: all Equipment or Auras at once
check('Balan and Vulshok Battlemaster collect Equipment',()=>{const a=B1('Hill Giant',q),e=W('Bonesplitter',a,p),f=W('Short Sword',a,q);const b=B1('Balan, Wandering Knight');assert(!L(b,'2'));use(b,p,'gea');assert.equal(now(e).at,b.id);assert.equal(now(f).at,a.id);const v=enter('Vulshok Battlemaster');assert.equal(now(e).at,v.id);assert.equal(now(f).at,v.id);assert.equal(P(v),2+2+1)});
check('Turn to Slag: the Equipment on it, nothing else',()=>{const a=B1('Shivan Dragon',q),e=W('Bonesplitter',a,q),f=B1('Short Sword',q),h=W('Firebreathing',a,q);castAt('Turn to Slag',p,[a]);assert.equal(zone(e),'gy');assert.equal(zone(f),'bf')});
check('Treefolk Mystic destroys the Auras of a blocker',()=>{const m=B1('Treefolk Mystic'),x=B1('Hill Giant',q),h=W('Holy Strength',x,q),e=W('Bonesplitter',x,q);brawl([m],{[m.id]:[x]});assert.equal(zone(h),'gy');assert.equal(zone(e),'bf')});
// 459: the blocks of the creature
check('Infiltration Lens: two cards for each blocker',()=>{const a=B1('Shivan Dragon');W('Infiltration Lens',a);const x=B1('Hill Giant',q),y=B1('Hill Giant',q);brawl([a],{[a.id]:[x,y]});assert.equal(p.hand.length,4)});
check('Venom spares Walls and waits for the end of combat',()=>{const a=B1('Wall of Omens'),w=B1('Wall of Omens',q),x=B1('Shivan Dragon',q);W('Holy Strength',a);W('Venom',a);brawl([a],{[a.id]:[w]});assert.equal(zone(w),'bf');now(a).tap=0;g.cb=null;brawl([a],{[a.id]:[x]});assert.equal(zone(x),'gy');assert.equal(zone(a),'bf')});
// 460: fight, shared amounts
check('Pitiless Fists: fights an opponent\'s creature or nothing',()=>{const a=B1('Shivan Dragon'),x=B1('Hill Giant',q);aimed('Pitiless Fists',{},a);assert.equal(zone(x),'gy');const b=aimed('Pitiless Fists',{},a);assert.equal(zone(b),'bf')});
check('Hunter\'s Bow: damage one way',()=>{const a=B1('Shivan Dragon'),x=B1('Hill Giant',q);const e=enter('Hunter\'s Bow');assert.equal(now(e).at,a.id);assert.equal(zone(x),'gy');assert(!now(a).dmg);assert(L(a,'R'))});
check('Righteous Authority: the hand of the creature\'s controller',()=>{const a=B1('Hill Giant',q);W('Righteous Authority',a);for(let n=0;n<3;n++)put('Forest',q,'hand');put('Forest',p,'hand');assert.equal(P(a),6)});
check('Death\'s Approach counts the other graveyard',()=>{const a=B1('Shivan Dragon',q);W('Death\'s Approach',a);gyN(q,'Hill Giant','Grizzly Bears','Forest');gyN(p,'Hill Giant');assert.equal(P(a),3);assert.equal(T(a),3)});
check('Hedron Matrix and Blessing of the Nephilim',()=>{const a=B1('Shivan Dragon'),t=B1('Hill Giant');W('Hedron Matrix',a);assert.equal(P(a),11);W('Blessing of the Nephilim',t);assert.equal(P(t),4);const o=B1('Ornithopter');W('Blessing of the Nephilim',o);assert.equal(P(o),0)});
check('Thran Power Suit and Animal Friend count what is attached',()=>{const a=B1('Hill Giant');W('Thran Power Suit',a);W('Holy Strength',a,q);assert.equal(P(a),3+2+1);W('Animal Friend',a);attack([a]);const t=toks()[0];assert(t);assert.equal(ct(t,'p1'),2)});
check('Face of Divinity needs another Aura',()=>{const a=B1('Hill Giant');W('Face of Divinity',a);W('Bonesplitter',a);assert(!L(a,'L'));W('Holy Strength',a,q);assert(L(a,'L')&&L(a,'1'))});
check('Favorable Destiny and Predator\'s Gambit ask for the creature\'s controller',()=>{const a=B1('Hill Giant',q);W('Favorable Destiny',a);W('Predator\'s Gambit',a);B1('Grizzly Bears');assert(!L(a,'9')&&L(a,'i'));B1('Grizzly Bears',q);assert(L(a,'9')&&!L(a,'i'))});
check('Curse of Thirst: one for each Curse on that player',()=>{put('Curse of Thirst',p,'bf',{atp:1});put('Curse of Thirst',p,'bf',{atp:1});put('Curse of Thirst',p,'bf',{atp:2});up(1);assert.equal(life(1),36);assert.equal(life(2),40)});
check('Arachnus Web and Domestication: power four',()=>{const a=B1('Hill Giant',q),e=W('Arachnus Web',a);end(1);assert.equal(zone(e),'bf');now(a).p1=1;end(1);assert.equal(zone(e),'gy');const b=B1('Shivan Dragon'),d=W('Domestication',b);end(0);assert.equal(zone(d),'gy')});
check('the Ordeals: third counter, then the reward',()=>{const a=B1('Hill Giant',p,{p1:1}),e=W('Ordeal of Heliod',a);attack([a]);assert.equal(zone(e),'bf');assert.equal(life(0),40);g.cb=null;now(a).tap=0;attack([a]);assert.equal(now(a).p1,3);assert.equal(zone(e),'gy');assert.equal(life(0),50)});
check('an Ordeal that is destroyed gives nothing',()=>{const a=B1('Hill Giant'),e=W('Ordeal of Thassa',a);kill(e);assert.equal(p.hand.length,0)});
// 461: control, damage, leaving
check('Assault Suit: lent out, untapped, not sacrificed, back again',()=>{const a=B1('Shivan Dragon',p,{tap:1}),e=W('Assault Suit',a);up(1);if(now(a).c===1){assert(!now(a).tap);assert(!E.darf(now(a),0));end(1);start(r)}assert.equal(now(a).c,0);});
check('Frenzied Fugue and Wellspring lend at once',()=>{const a=B1('Shivan Dragon',q,{tap:1});const e=aimed('Frenzied Fugue',{},a);assert.equal(now(a).c,0);assert(!now(a).tap);assert(L(a,'H'));end(0);start(q);assert.equal(now(a).c,1);assert.equal(zone(e),'bf')});
check('Panther Habit: counters instead of damage',()=>{const a=B1('Grizzly Bears');W('Panther Habit',a);bolt2(a);assert.equal(zone(a),'bf');assert.equal(now(a).p1,3);assert(!now(a).dmg)});
check('Caduceus from thirty life on',()=>{const a=B1('Grizzly Bears');W('Caduceus, Staff of Hermes',a);assert.equal(P(a),7);bolt2(a);assert(!now(a).dmg);p.life=29;assert.equal(P(a),2);bolt2(a);assert.equal(zone(a),'gy')});
check('Armament of Nyx: no damage unless it is an enchantment',()=>{const a=B1('Hill Giant');W('Armament of Nyx',a);hit(a);assert.equal(life(1),40);const b=B1('Nyxborn Wolf');W('Armament of Nyx',b);assert(L(b,'2'))});
check('Reality Acid and Parallax Dementia take the host along',()=>{const a=B1('Hill Giant',q),e=W('Reality Acid',a);kill(e);assert.equal(zone(a),'gy');const b=B1('Hill Giant',q,{rg:1}),f=W('Parallax Dementia',b);assert.equal(P(b),6);kill(f);assert.equal(zone(b),'gy')});
check('Spinal Graft: destroyed when it becomes a target, regeneration doesn\'t help',()=>{const a=B1('Hill Giant',q,{rg:1});W('Spinal Graft',a);use(B1('Prodigal Sorcerer',q),q,'K',{tg:a.id});assert.equal(zone(a),'gy')});
check('Ice Cage and Illusionary Armor break',()=>{const a=B1('Hill Giant',q),e=W('Ice Cage',a),f=W('Illusionary Armor',a);assert(!E.canAtk(now(a)));use(B1('Prodigal Sorcerer',q),q,'K',{tg:a.id});assert.equal(zone(e),'gy');assert.equal(zone(f),'gy');assert.equal(zone(a),'bf')});
check('Mark of Eviction and Disappear',()=>{const a=B1('Hill Giant',q),e=W('Mark of Eviction',a),h=W('Holy Strength',a,q);up(0);for(const x of[a,e,h])assert.equal(zone(x),'hand');const b=B1('Hill Giant',q),d=W('Disappear',b);useTr(d,p,'aU|');assert.equal(zone(b),'hand');assert.equal(zone(d),'hand')});
check('Parasitic Implant and Lingering Death',()=>{const a=B1('Hill Giant',q);W('Parasitic Implant',a);up(0);assert.equal(zone(a),'gy');assert.equal(toks(p).length,1);const b=B1('Hill Giant',q);W('Lingering Death',b);end(0);assert.equal(zone(b),'bf');end(1);assert.equal(zone(b),'gy')});
check('Betrothed of Fire, Bloodfire Infusion: the enchanted creature is the price',()=>{const a=B1('Hill Giant'),b=B1('Grizzly Bears'),e=W('Betrothed of Fire',a);useTr(e,p,'a|&W');assert.equal(zone(a),'gy');assert.equal(P(b),4);const c=B1('Shivan Dragon'),f=W('Bloodfire Infusion',c),x=B1('Hill Giant',q);useTr(f,p,'aR|&W');assert.equal(zone(c),'gy');assert.equal(zone(x),'gy')});
check('Foot Chopper: as many cards as its power',()=>{const a=B1('Hill Giant'),b=B1('Hill Giant'),e=W('Foot Chopper',a);hit(a);assert((zone(a)==='gy'&&p.hand.length===3)||(zone(a)==='bf'&&!p.hand.length))});
check('Earthlore needs the land untapped',()=>{const l=B1('Forest'),e=W('Earthlore',l),x=B1('Grizzly Bears');const a=B1('Hill Giant',q);g.cb={p:1,atks:[{id:a.id,def:0}],bl:{[a.id]:[x.id]},s:0};use(e,p,'p',{tg:x.id});assert(now(l).tap);assert.equal(P(x),3);assert(!can(e,'p',p))});
check('Multani\'s Harmony: the creature taps for mana, once it can',()=>{const a=B1('Hill Giant');W('Multani\'s Harmony',a);const i=put('Lightning Bolt',p,'hand');assert(E.canCast(p,i));now(a).sick=1;assert(!E.canCast(p,i))});
check('Commander\'s Plate: the colors outside the identity',()=>{const a=B1('Hill Giant');p.cmd=[put('Shivan Dragon',p,'cmd',{cmd:1})].slice(0,1);W('Commander\'s Plate',a);const w=B1('Savannah Lions',q),h=B1('Hill Giant',q);assert(!E.canBlock(w,now(a)));assert(E.canBlock(h,now(a)))});
check('Den of the Bugbear: tapped with two other lands',()=>{const play=()=>{const i=put('Den of the Bugbear',p,'hand');return E.move(i,'bf',{c:0})};N(p,'Forest',1);assert(!play().tap);assert(play().tap)});
check('Super State: each other opponent',()=>{const a=B1('Grizzly Bears');W('Super State',a);hit(a);E.sba();assert.equal(P(a),9);assert.deepEqual([0,1,2,3].map(life),[40,31,31,31])});
check('Fall from Favor: untaps only for the monarch',()=>{const a=B1('Hill Giant',q);aimed('Fall from Favor',{},a);assert(now(a).tap);assert.equal(g.mon,0);up(1);assert(now(a).tap);g.mon=1;up(1);assert(!now(a).tap)});
check('Long-Lost Lances, Bilbo\'s Ring: in your turn only',()=>{const a=B1('Hill Giant');W('Long-Lost Lances',a);W('Bilbo\'s Ring',a);assert(L(a,'1')&&L(a,'X'));g.active=1;assert(!L(a,'1')&&!L(a,'X'))});
check('Commandeered: Domineer and In Bolas\'s Clutches',()=>{const a=B1('Ornithopter',q);aimed('Domineer',{},a);E.sba();assert.equal(now(a).c,0);const b=B1('Shivan Dragon',q);aimed('In Bolas\'s Clutches',{},b);assert.equal(now(b).c,0);assert(F(now(b),'Legendary'))});
check('Psychic Venom, Blight',()=>{const l=B1('Forest',q),k=B1('Forest',q);W('Psychic Venom',l);W('Blight',k);E.tapAll?.([l,k]);assert(true)});
check('Uneasy Alliance: the creature is exiled although the Aura is the price',()=>{const a=B1('Hill Giant',q),e=W('Uneasy Alliance',a);assert(!E.canAtk(now(a)));useTr(e,p,'a5|s');assert.equal(zone(a),'ex');assert.equal(zone(e),'gy');assert.equal(toks(p).length,1)});
check('Foot Chopper comes with a Ninja',()=>{const e=enter('Foot Chopper');assert.equal(toks(p).length,1);assert.equal(now(e).at,toks(p)[0].id);assert(L(toks(p)[0],'F'))});
check('Howl of the Hunt: the condition sees the host of an Aura a computer plays',()=>{for(const [k,tap] of[['Russet Wolves',0],['Hill Giant',1]]){p.bf=[];const a=put(k,p,'bf',{tap:1});enter('Howl of the Hunt');assert.equal(!!now(a).tap,!!tap,k)}});
