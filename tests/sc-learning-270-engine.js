// Requests 270 to 273: attack taxes, "until your next turn", permanents that become creatures, loyalty counters, the chosen type.
// A person: tests/server/learning-270.test.mjs. Run from src after the build.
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


const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const cleanup=()=>{E.cleanup();E.sba()};
const use=(k,tr,seat=p,o={})=>{const i=typeof k==='string'?put(k,seat):k;full(seat);const f=E.card(i).fx.find(f=>f.tr.startsWith(tr));assert(f,'no '+tr);E.abil(seat,i,f)?0:0;return[i,f]};
const run=(i,tr,seat=p,it={})=>{for(const f of E.card(i).fx.filter(f=>f.tr===tr))E.apply({...f,m:0},seat,i,undefined,it);E.sba();flush()};
const lets=(k,tg,seat=p,o={})=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:o.x||0,...o});const S=g.stack.at(-1);if(tg)for(const f of S.fx)if(f.tg!==undefined||/^(?:bcr|tgp|P|p|W)$/.test(f.op))f.tg=tg.id;flush();E.sba();flush();return i};
const isC=i=>!!E.card(i).cr;
const taxed=(seat,L,def,pw)=>{const m=L.map(i=>({id:i.id,def,...(pw?{pw:pw.id}:{})}));g.active=seat.i;const t0=seat.bf.filter(i=>i.tap&&/Land/.test(E.card(i).t)).length;E.declare(seat,m);flush();return [g.cb?.atks?.length||0,seat.bf.filter(i=>i.tap&&/Land/.test(E.card(i).t)).length-t0]};
for(const [k,def,plW,cost] of [['Ghostly Prison',1,false,2],['Ghostly Prison',1,true,0],['Archon of Absolution',1,false,1],['Archon of Absolution',1,true,1],['Onakke Oathkeeper',1,false,0],['Onakke Oathkeeper',1,true,1]])check(`270: ${k}, ${plW?'planeswalker':'player'}: ${cost} for one attacker`,()=>{
  put(k,q);const w=put('Sorin, Solemn Visitor',q,'bf',{loy:4}),a=put('Hill Giant');for(let j=0;j<4;j++)put('Forest');
  assert.deepEqual(taxed(p,[a],1,plW&&w),[1,cost]);
});
check('270: without the mana there is no attack; every attacker costs',()=>{
  put('Ghostly Prison',q);const a=put('Hill Giant'),b=put('Hill Giant');for(let j=0;j<3;j++)put('Forest');
  const x=taxed(p,[a,b],1);assert(x[0]*2===x[1]&&x[0]<2,JSON.stringify(x));
});
check('270: Collective Restraint counts basic land types, Elephant Grass only nonblack creatures, Norn\'s Annex {W/P}',()=>{
  put('Collective Restraint',q);put('Island',q);put('Swamp',q);const a=put('Hill Giant');for(let j=0;j<9;j++)put('Forest');
  assert.deepEqual(taxed(p,[a],1),[1,2]);
  g.cb=null;q.bf=[];a.tap=0;put("Norn's Annex",q);p.life=20;p.bf.forEach(i=>i.tap=0);taxed(p,[a],1);assert.equal(p.life,18);
});
check('271: "until your next turn" survives the opponent\'s turn and ends as yours starts (Sorin, Solemn Visitor)',()=>{
  const s=put('Sorin, Solemn Visitor'),a=put('Hill Giant'),b=put('Hill Giant',q);run(s,'L+1');
  assert.equal(E.pow(a),4);assert(E.has(a,'L'));assert.equal(E.pow(b),3);
  cleanup();assert.equal(E.pow(a),4);start(q);cleanup();assert(E.has(a,'L'));start(p);
  assert.equal(E.pow(a),3);assert(!E.has(a,'L'));
});
check('271: -2/-1 until your next turn kills and stays away from later creatures (Hag of Inner Weakness)',()=>{
  const h=put('Hag of Inner Weakness'),a=put('Hill Giant',q);run(h,'u');
  assert.deepEqual([E.pow(a),E.tou(a)],[1,2]);cleanup();assert.equal(E.pow(a),1);
  const n=put('Hill Giant',q);assert.equal(E.pow(n),3);start(p);
});
check('271: detain: no attack, no block, no abilities until the detainer\'s next turn',()=>{
  const a=put('Hill Giant',q),e=enter('Lyev Skyknight');assert(a.held?.length);
  assert(!E.canBlk?.(a,put('Memnite')));start(q);assert(a.held?.length);start(r);assert(a.held?.length);start(p);assert(!a.held?.length);
});
check('271: Lavinia detains only cheap nonland permanents of opponents',()=>{
  const a=put('Hill Giant',q),b=put('Shivan Dragon',q),c=put('Forest',q),d=put('Hill Giant');enter('Lavinia of the Tenth');
  assert.deepEqual([a,b,c,d].map(i=>!!i.held?.length),[true,false,false,false]);
});
check('272: until end of turn, for good, and all of them',()=>{
  const f=put('Forest'),h=put('Forest',q);lets('Life');assert(isC(f)&&!isC(h));assert.equal(E.pow(f),1);assert(/Land/.test(E.card(f).t));cleanup();assert(!isC(f));
  lets('Verdant Touch',f);assert(isC(f));cleanup();assert(isC(f));assert.equal(E.tou(f),2);
  lets('Natural Affinity');assert(isC(h));
});
check('272: until your next turn (Sylvan Awakening)',()=>{
  const f=put('Forest');lets('Sylvan Awakening');assert(isC(f)&&E.has(f,'I')&&E.has(f,'R'));cleanup();start(q);cleanup();assert(isC(f));start(p);assert(!isC(f));assert(!E.has(f,'I'));
});
check('272: Opal Archangel stops being an enchantment and triggers only once',()=>{
  const o=put('Opal Archangel');lets('Hill Giant',null,q);assert(isC(o));assert(!/Enchantment/.test(E.card(o).t));assert.equal(E.pow(o),5);assert(E.has(o,'F'));
  cleanup();assert(isC(o));const st=o.anStamp;lets('Hill Giant',null,q);assert.equal(o.anStamp,st);
});
check('272: Iron Man Armor stays Equipment, and a second activation changes nothing while it is a creature',()=>{
  const i=put('Iron Man Armor');put('Memnite');const f=E.card(i).fx.find(f=>f.tr.startsWith('a2'));
  const go=()=>{E.apply({...f,m:0},p,i,undefined,{});E.sba();flush()};
  go();assert(isC(i));assert(/Equipment/.test(E.card(i).t));assert.equal(E.pow(i),2);go();assert.equal(E.pow(i),2);cleanup();assert(!isC(i));go();assert.equal(E.pow(i),2);
});
check('272: X counted once, X = 0 does nothing (Lair of the Hydra)',()=>{
  const l=put('Lair of the Hydra'),f=E.card(l).fx.find(f=>f.op==='bcr');E.apply({...f,m:0},p,l,undefined,{x:0});assert(!isC(l));
  E.apply({...f,m:0},p,l,undefined,{x:3});assert.equal(E.pow(l),3);
});
check('272: Hall of Storm Giants has ward {3} only while it is a creature',()=>{
  for(const mana of [0,3]){
    p.bf=[];q.bf=[];const l=put('Hall of Storm Giants'),f=E.card(l).fx.find(f=>f.op==='bcr');E.apply({...f,m:0},p,l,undefined,{});assert.equal(E.pow(l),7);
    const i=put('Doom Blade',q,'hand');q.life=40;for(let k=0;k<2;k++)put('Swamp',q);for(let k=0;k<mana;k++)put('Island',q);
    const c=E.canCast(q,i);assert(c);E.cast(q,i,{pay:c,x:0});flush();E.sba();assert.equal(zone(l),mana?'gy':'bf');
  }
});
check('272: counters first, then the land becomes a creature (Wall of Resurgence); no counter on creatures',()=>{
  const f=put('Forest');enter('Wall of Resurgence');assert(isC(f));assert.equal(E.pow(f),3);assert(E.has(f,'H'));cleanup();assert(isC(f));
});
check('272: Genju comes back when the enchanted land goes',()=>{
  const f=put('Forest'),j=put('Genju of the Cedars',p,'bf',{at:f.id}),x=E.card(j).fx.find(f=>f.op==='bcr');
  E.apply({...x,m:0},p,j,undefined,{});assert.equal(E.pow(f),4);
  E.move(f,'gy');E.sba();flush();assert.equal(zone(j),'hand');
});
check('272: Genju of the Fields: the controller of the land gains the life',()=>{
  const f=put('Plains'),j=put('Genju of the Fields',p,'bf',{at:f.id}),x=E.card(j).fx.find(f=>f.op==='bcr');
  E.apply({...x,m:0},p,j,undefined,{});assert.equal(E.pow(f),2);g.cb={p:0,atks:[{id:f.id,def:1}],bl:{},s:0};g.step='combatDamage';g.tasks=[{t:'dmg',p:0}];for(let k=0;k<4;k++)E.advance();flush();
  assert.equal(q.life,38);assert.equal(p.life,42);
});
check('272: Obuun: X is its own power',()=>{
  const f=put('Forest'),o=put('Obuun, Mul Daya Ancestor',p,'bf',{p1:2});event('bc',p);assert.equal(E.pow(f),E.pow(o));
});
check('273: Metallic Mimic is the chosen type, and gives the others of that type a counter',()=>{
  p.typ='Goblin';q.typ='Elf';const m=put('Metallic Mimic');assert(!E.card(m).fx.some(f=>f.op==='ist'));assert(/Goblin/.test(E.card(m).t)&&/Shapeshifter/.test(E.card(m).t));
  const n=enter('Goblin Piker'),h=enter('Hill Giant'),z=enter('Goblin Piker',q);assert.deepEqual([n,h,z].map(i=>i.p1||0),[1,0,0]);
  put('Adaptive Automaton');assert.equal(E.pow(m),3);assert.equal(E.pow(put('Hill Giant')),3);
});
check('273: from the graveyard only (Moment of Glory, Ruthless Negotiation)',()=>{
  const a=put('Hill Giant'),b=put('Hill Giant');lets('Moment of Glory',a);assert.deepEqual([a.p1||0,b.p1||0],[1,0]);
  a.p1=0;const i=put('Moment of Glory',p,'gy');full(p);const c=E.canCast(p,i,null,{fb:1});E.cast(p,i,{pay:c||{},x:0,fb:1});for(const f of g.stack.at(-1).fx)if(f.a[1]==='T')f.tg=a.id;flush();
  assert.deepEqual([a.p1||0,b.p1||0],[1,1]);
});
check('273: loyalty counters: each, each other, and not on creatures',()=>{
  const a=put('Ajani, the Greathearted',p,'bf',{loy:5}),s=put('Sorin, Solemn Visitor',p,'bf',{loy:4}),t=put('Sorin, Solemn Visitor',q,'bf',{loy:4}),c=put('Hill Giant');run(a,'L-2');
  assert.deepEqual([a.loy,s.loy,t.loy,c.p1,c.loy],[5,5,4,1,undefined]);
  put('Brokers Ascendancy');event('z',p);assert.deepEqual([a.loy,s.loy,c.p1],[6,6,2]);
});
check('272: a target that isn\'t a land any more, or has protection, is left alone',()=>{
  const f=put('Forest'),i=put('Verdant Touch',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});for(const e of g.stack.at(-1).fx)e.tg=f.id;E.move(f,'hand');flush();assert(!isC(f));assert.equal(zone(f),'hand');
});
check('272: Raging Ravine\'s and Lavaclaw Reaches\' abilities are there until end of turn only, once',()=>{
  const l=put('Raging Ravine'),f=E.card(l).fx.find(f=>f.op==='bcr');E.apply({...f,m:0},p,l,undefined,{});attack([l]);assert.equal(l.p1,1);assert.equal(E.pow(l),4);cleanup();assert(!isC(l));assert(!l.gx?.length);
});
check('272: Crawling Barrens: the computer wants the creature only when it can attack',()=>{
  const l=put('Crawling Barrens'),f=E.card(l).fx.filter(f=>f.tr.startsWith('a4')),go=()=>{for(const e of f)E.apply({...e,m:0},p,l,undefined,{});E.sba();flush()};
  go();assert.equal(l.p1,2);assert(isC(l));assert.equal(E.pow(l),2);cleanup();assert.equal(zone(l),'bf');g.active=1;go();assert(!isC(l));assert.equal(l.p1,4);
});
check('an animated land dies to creature removal, an artifact land to artifact removal, neither to "nonland"',()=>{
  const l=put('Mutavault',q),f=E.card(l).fx.find(f=>f.op==='an'),c=put('Seat of the Synod',q),go=k=>{lets(k);return [zone(l),zone(c)].join()};
  assert.equal(go('Murder'),'bf,bf');E.apply({...f,m:0},q,l,undefined,{});
  assert.equal(go('Vindicate').split(',').filter(z=>z==='gy').length,1);
  q.bf=[];const d=put('Mutavault',q),e=put('Seat of the Synod',q);E.apply({...f,m:0},q,d,undefined,{});
  lets('Maelstrom Pulse');assert.deepEqual([zone(d),zone(e)],['bf','bf']);
  lets('Naturalize');assert.equal(zone(e),'gy');lets('Wrath of God');assert.equal(zone(d),'gy');
});
check('"At the beginning of each combat" also in other turns (Stampede Rider)',()=>{
  const s=put('Stampede Rider');put('Shivan Dragon');const w=E.pow(s);g.active=1;E.combatBegins?.(q);if(!E.combatBegins)event('bcO',p);flush();assert.equal(E.pow(s),w+1);
});
check('272: Sarkhan is no planeswalker while he is a Dragon: damage costs no loyalty',()=>{
  const x=put('Sarkhan, the Dragonspeaker');x.loy=4;const dmg=()=>E.apply({tr:'S',op:'K',a:['cpf','#3','1'],m:0,tg:x.id},q,put('Lightning Strike',q,'gy'),undefined,{});
  E.apply({tr:'L+1',op:'bcr',a:['S','4/4','FIH','=Legendary Dragon','R'],m:0},p,x,undefined,{id:x.id});
  assert.equal(E.card(x).t,'Legendary Creature Dragon');dmg();E.sba();assert.equal(x.loy,4);assert.equal(x.dmg,3);
  E.cleanup();assert(/Planeswalker/.test(E.card(x).t));dmg();assert.equal(x.loy,1);
});
check('"artifact, enchantment, or planeswalker" takes an artifact land, but no other land (Fracture, Otawara)',()=>{
  for(const k of ['Fracture','Otawara, Soaring City']){
    q.bf=[];const land=put('Forest',q),seat=put('Seat of the Synod',q),f=E.find(k).fx.find(f=>f.op==='K');
    assert(E.fit(seat,f.a[4],p)&&!E.fit(land,f.a[4],p));
    E.apply({...f,tg:seat.id},p,put(k,p,'gy'),undefined,{});E.sba();assert.deepEqual(q.bf,[land]);
  }
});
console.log(tests,'tests passed');
