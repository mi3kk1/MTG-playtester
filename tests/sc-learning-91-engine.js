// Requests 91-93, 95, 97 and 100, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const rule=(s,fx,seat=p,it={},extra={})=>E.apply({...E.parseFx(fx),...extra},seat,s,undefined,it);
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const onStack=k=>g.stack.filter(s=>s.trig&&E.card(s.c).n===k).length;
// replaces the commander, wherever the deck's own one is
function commander(k,z='cmd',seat=p){seat.cmd=[];return put(k,seat,z,{cmd:1})}
function pay(spell,seat=p){const y=E.canCast(seat,spell);assert(y,'cannot pay for '+spell.k);return E.cast(seat,spell,{pay:y,x:y.x})}

// ---- 97: rules that work from the graveyard
check('97 Anger gives haste only from the graveyard and only with a Mountain',()=>{
  const bear=put('Grizzly Bears'),foe=put('Grizzly Bears',q),anger=put('Anger',p,'gy');
  assert(!E.has(bear,'H'),'without a Mountain');
  const land=put('Mountain');assert(E.has(bear,'H'));assert(!E.has(foe,'H'),'only your creatures');
  p.bf.splice(p.bf.indexOf(land),1);assert(!E.has(bear,'H'));put('Mountain');
  E.move(anger,'ex');assert(!E.has(bear,'H'),'exiled');
});
check('97 Anger on the battlefield helps only itself',()=>{
  const bear=put('Grizzly Bears'),anger=put('Anger');put('Mountain');
  assert(!E.has(bear,'H'));assert(E.has(anger,'H'));
  E.move(anger,'gy');flush();assert(E.has(bear,'H'),'after it died');
});
check('97 an opponent\'s Wonder counts for its owner',()=>{
  const bear=put('Grizzly Bears'),foe=put('Grizzly Bears',q);put('Wonder',q,'gy');put('Island',p);
  assert(!E.has(bear,'F'));assert(!E.has(foe,'F'));put('Island',q);
  assert(E.has(foe,'F'));assert(!E.has(bear,'F'));
});
check('97 Genesis returns a creature card from the graveyard only',()=>{
  put('Genesis',p,'gy');put('Shivan Dragon',p,'gy');for(let k=0;k<3;k++)put('Forest');
  E.evp('u',p);flush();assert.equal(p.hand.length,1);assert.equal(p.gy.length,1);
  p.hand=[];p.gy=[];put('Shivan Dragon',p,'gy');put('Genesis');for(const l of p.bf)l.tap=0;
  E.evp('u',p);flush();assert.equal(p.hand.length,0,'on the battlefield it does nothing');
});

check('97 Genesis exiled in response: nothing returns and nothing is paid',()=>{
  const x=put('Genesis',p,'gy');put('Shivan Dragon',p,'gy');for(let k=0;k<3;k++)put('Forest');
  E.evp('u',p);assert.equal(g.stack.length,1);assert(p.bf.every(l=>!l.tap),'not paid yet');
  E.move(x,'ex');flush();
  assert.equal(p.hand.length,0);assert.equal(p.gy.length,1);assert(p.bf.every(l=>!l.tap),'nothing paid');
});
check('97 Genesis pays exactly once, on resolution',()=>{
  put('Genesis',p,'gy');put('Shivan Dragon',p,'gy');for(let k=0;k<4;k++)put('Forest');
  E.evp('u',p);flush();assert.equal(p.hand.length,1);assert.equal(p.bf.filter(l=>l.tap).length,3);
});

// ---- 100: cards put into a graveyard from anywhere
check('100 Vulturous Zombie counts milled, discarded, dead and countered cards of opponents',()=>{
  const z=put('Vulturous Zombie');
  E.move(q.lib[0],'gy');flush();assert.equal(z.p1,1,'milled');
  E.move(put('Opt',q,'hand'),'gy');flush();assert.equal(z.p1,2,'discarded');
  E.move(put('Grizzly Bears',q),'gy');flush();assert.equal(z.p1,3,'died');
  const spell=E.cast(q,put('Grizzly Bears',q,'hand'),{});E.counterIt(p,spell.id,0,'test');flush();
  assert.equal(z.p1,4,'countered');
});
check('100 Vulturous Zombie ignores your cards, tokens and cards that go elsewhere',()=>{
  const z=put('Vulturous Zombie');
  E.move(p.lib[0],'gy');E.move(E.token(q,2,2)[0],'gy');E.move(put('Grizzly Bears',q),'ex');E.move(put('Grizzly Bears',q),'hand');
  flush();assert(!z.p1);
});
check('100 Rest in Peace leaves nothing to count',()=>{
  const z=put('Vulturous Zombie');const rip=put('Rest in Peace',r);
  E.move(put('Grizzly Bears',q),'gy');flush();assert(!z.p1);
  r.bf.splice(r.bf.indexOf(rip),1);E.move(put('Grizzly Bears',q),'gy');flush();assert.equal(z.p1,1);
});
check('100 a sweep that takes the watcher too doesn\'t trigger it',()=>{
  const b=put('Vampire Nighthawk',q),c=put('Compost');put('Compost',r);
  const spell=put('Opt',r,'hand'),h=p.hand.length,k=r.hand.length;
  E.apply(E.parseFx('S:W,ce,d,A'),r,spell,undefined,{});flush();
  assert.equal(E.where(b.id).z,'gy');assert.equal(E.where(c.id).z,'gy');assert.equal(p.hand.length,h);assert.equal(r.hand.length,k);
});
check('100 Syr Konrad: other creature died, creature card milled, creature card left your graveyard',()=>{
  const k=put('Syr Konrad, the Grim'),life=q.life;
  E.move(put('Grizzly Bears',r),'gy');flush();assert.equal(q.life,life-1,'one trigger for a death, not two');
  E.move(put('Grizzly Bears',r,'lib'),'gy');flush();assert.equal(q.life,life-2,'milled');
  E.move(put('Opt',r,'lib'),'gy');flush();assert.equal(q.life,life-2,'no creature card');
  const mine=put('Grizzly Bears',p,'gy');E.move(mine,'ex');flush();assert.equal(q.life,life-3,'left your graveyard');
  E.move(put('Grizzly Bears',q,'gy'),'ex');flush();assert.equal(q.life,life-3,'an opponent\'s graveyard');
  E.move(k,'gy');flush();assert.equal(q.life,life-3,'its own death');
});
check('100 two creature cards leaving at once are two triggers for Syr Konrad',()=>{
  put('Syr Konrad, the Grim');const life=q.life,L=[0,1].map(()=>put('Grizzly Bears',p,'gy'));
  for(const i of L)E.move(i,'ex');flush();assert.equal(q.life,life-2);
});
check('100 casting from the graveyard counts as leaving it',()=>{
  put('Kishla Skimmer');const spell=put('Think Twice',p,'gy');for(let k=0;k<4;k++)put('Island');
  const y=E.gyCast(p,spell);assert(y);E.cast(p,spell,{pay:y});
  assert.equal(onStack('Kishla Skimmer'),1);flush();
  g.active=1;p.hand=[];put('Grizzly Bears',p,'gy');g.turns++;E.move(p.gy.at(-1),'ex');flush();assert.equal(p.hand.length,0,'only during your turn');
});

// ---- 93: attacked with N or more creatures this turn
check('93 creatures that attacked this turn are counted once, also after they left',()=>{
  const A=[0,1,2].map(()=>put('Grizzly Bears'));
  E.declare(p,A.slice(0,2).map(a=>({id:a.id,def:1})));
  assert(E.cond('attackedWith!2',p));assert(!E.cond('attackedWith!3',p));
  g.cb=null;A[0].tap=0;E.declare(p,[{id:A[0].id,def:1}]);assert(!E.cond('attackedWith!3',p),'the same creature again');
  g.cb=null;E.declare(p,[{id:A[2].id,def:2}]);E.move(A[2],'gy');
  assert(E.cond('attackedWith!3',p));assert(!E.cond('attackedWith!2',q));
  g.turns++;assert(!E.cond('attackedWith!1',p),'next turn');
});
check('93 Minas Tirith draws after an attack with two creatures',()=>{
  const m=put('Minas Tirith');for(let k=0;k<2;k++)put('Plains');
  const f=E.abils(m).find(f=>f.op==='D');assert.equal(E.abil(p,m,f),null);
  E.declare(p,[0,1].map(()=>({id:put('Grizzly Bears').id,def:1})));assert(E.abil(p,m,f));
});

// ---- Living Death: exile, sacrifice together, return together
check('100 Living Death: Syr Konrad sees the leaving cards and every creature that dies with it',()=>{
  put('Syr Konrad, the Grim');put('Hill Giant');put('Hill Giant',q);
  put('Grizzly Bears',p,'gy');put('Grizzly Bears',q,'gy');put('Opt',q,'gy');
  const life=[q.life,r.life];rule(put('Swamp'),'S:X');flush();
  // one card leaves your graveyard, two other creatures die; the opponent's leaving card doesn't count
  assert.deepEqual([q.life,r.life],life.map(n=>n-3));
  assert.deepEqual([p,q].map(s=>s.bf.filter(i=>E.card(i).cr).map(i=>i.k)),[['Grizzly Bears'],['Grizzly Bears']]);
  assert.deepEqual(p.gy.map(i=>i.k).sort(),['Hill Giant','Syr Konrad, the Grim']);assert.deepEqual(q.gy.map(i=>i.k).sort(),['Hill Giant','Opt']);
  assert(g.players.every(s=>!s.ex.some(i=>i.k==='Grizzly Bears')));
});
check('100 Living Death: tokens die and do not return, what was not exiled stays',()=>{
  put('Grizzly Bears',p,'bf',{t:2});put('Hill Giant',q);rule(put('Swamp'),'S:X');flush();
  assert(!g.players.some(s=>s.bf.some(i=>E.card(i).cr)));assert.deepEqual(q.gy.map(i=>i.k),['Hill Giant']);
});

// ---- 92: two basic lands that share a land type
const pair=lib=>{p.lib=[];for(const k of lib)put(k,p,'lib');const s=put('Myriad Landscape');rule(s,'S:landPair');return p.bf.filter(i=>i!==s)};
check('92 finds two lands of one type, tapped',()=>{
  const L=pair(['Island','Forest','Mountain','Forest']);
  assert.deepEqual(L.map(i=>i.k),['Forest','Forest']);assert(L.every(i=>i.tap));assert.equal(p.lib.length,2);
});
check('92 never combines different types; nonbasics don\'t count',()=>{
  assert.equal(pair(['Island','Forest','Stomping Ground','Mountain']).length,1);
});
check('92 snow lands share the type, Wastes have none',()=>{
  assert.equal(pair(['Snow-Covered Forest','Forest']).length,2);p.bf=[];
  assert.equal(pair(['Wastes','Wastes']).length,1);p.bf=[];assert.equal(pair(['Opt']).length,0);
});

// ---- 91: mana with a rider, a color limit or a cost
const floating=(k,color)=>{ // tapped for mana, then its source leaves
  const m=put(k);E.tapMana(p,m);p.pool={[color]:1};p.manaOrigins={[color]:Object.values(p.manaOrigins)[0]};E.move(m,'gy');return m;
};
check('Second Chance: only at 5 or less life, and it is sacrificed for the extra turn',()=>{
  const upkeep=()=>{g.tasks=[];g.active=0;for(const f of E.card(c).fx)if(E.cond(f.cnd,p,c))E.apply(f,p,c);return g.tasks.filter(x=>x.t==='turn'&&x.x).length};
  let c=put('Second Chance');p.life=6;assert.equal(upkeep(),0);assert(p.bf.includes(c));
  p.life=5;assert.equal(upkeep(),1);assert(!p.bf.includes(c));
});
const stun=i=>+(i.k0?.stun||i.stun||i.ct?.stun||0);
check('a computer\'s spell taps and stuns the creature it picked, never a protected one',()=>{
  const foe=put('Grizzly Bears',q),safe=put('Great Sable Stag',q),mine=put('Grizzly Bears');
  const s=put('Tranquilize',p,'hand');for(let n=0;n<6;n++)put('Island');
  pay(s);flush();assert(foe.tap&&stun(foe)===3,JSON.stringify(foe));assert(!stun(safe)&&!stun(mine)&&!mine.tap);
});
check('Galvanic Giant taps and stuns the same creature, once per big spell',()=>{
  put('Galvanic Giant');const foe=put('Grizzly Bears',q),mine=put('Grizzly Bears');
  for(let n=0;n<8;n++)put('Island');
  const small=put('Opt',p,'hand');pay(small);assert.equal(onStack('Galvanic Giant'),0,'a cheap spell');flush();assert(!foe.tap);
  const big=put('Air Elemental',p,'hand');pay(big);assert.equal(onStack('Galvanic Giant'),1,'one ability');flush();
  assert(foe.tap&&stun(foe)===1,JSON.stringify(foe));assert(!mine.tap&&!stun(mine));
});
check('Galvanic Giant without a target creature does nothing',()=>{
  put('Galvanic Giant');const mine=put('Grizzly Bears');for(let n=0;n<8;n++)put('Island');
  pay(put('Air Elemental',p,'hand'));flush();assert(!mine.tap&&!stun(mine));
});
check('91 the rider stays with the mana when Biophagus leaves before the spell is cast',()=>{
  floating('Biophagus','G');const bear=put('Llanowar Elves',p,'hand');pay(bear);flush();
  assert.equal(p.bf.find(i=>i.k==='Llanowar Elves').p1,1);
});
check('91 the mana of a source that left gives nothing to a noncreature spell',()=>{
  floating('Biophagus','U');const s=pay(put('Opt',p,'hand'));assert(!s.rider);
});
check('91 Path of Ancestry\'s trigger works after the land left',()=>{
  commander('Krenko, Mob Boss');floating('Path of Ancestry','R');pay(put('Goblin Guide',p,'hand'));
  assert.equal(onStack('Path of Ancestry'),1);flush();
});
check('91 Path of Ancestry: only colors of the commander',()=>{
  commander('Krenko, Mob Boss');const land=put('Path of Ancestry');
  assert.equal(E.sources(p)[0].c,'R');assert(!E.canCast(p,put('Llanowar Elves',p,'hand')));
  assert(E.canCast(p,put('Goblin Guide',p,'hand')));assert(land);
});
check('91 Path of Ancestry scries for a creature spell that shares a type',()=>{
  commander('Krenko, Mob Boss');put('Path of Ancestry');pay(put('Goblin Guide',p,'hand'));
  assert.equal(onStack('Path of Ancestry'),1);flush();
});
check('91 Path of Ancestry does nothing for another type, a noncreature spell or other mana',()=>{
  commander('Krenko, Mob Boss');const land=put('Path of Ancestry');
  pay(put('Monastery Swiftspear',p,'hand'));assert.equal(onStack('Path of Ancestry'),0);g.stack=[];
  land.tap=0;pay(put('Lightning Bolt',p,'hand'));assert.equal(onStack('Path of Ancestry'),0);g.stack=[];
  land.tap=1;put('Mountain');pay(put('Goblin Guide',p,'hand'));assert.equal(onStack('Path of Ancestry'),0);
});
check('91 a filter needs one more mana and turns it into a color',()=>{
  put('Prophetic Prism');const elf=put('Llanowar Elves',p,'hand');
  assert(!E.canCast(p,elf),'no mana to put in');const m=put('Mountain');
  pay(elf);assert(m.tap&&p.bf[0].tap,'both are tapped');flush();
});
check('91 filters add no mana, and one filter fixes one pip',()=>{
  put('Prophetic Prism');put('Mountain');assert.equal(E.avail(p),1);
  put('Mountain');const wild=put('Watchwolf',p,'hand');assert(!E.canCast(p,wild),'GW needs two colors');
  assert(E.canCast(p,put('Goblin Piker',p,'hand')),'without a filter');
});
check('91 two filters fix two pips with two lands',()=>{
  put('Prophetic Prism');put('Mana Cylix');put('Mountain');put('Mountain');
  pay(put('Watchwolf',p,'hand'));assert(p.bf.filter(i=>i.tap).length===4);
});
check('91 the mana paid into a filter doesn\'t count as spent on the spell',()=>{
  put('Prophetic Prism');put('Mountain');const s=pay(put('Llanowar Elves',p,'hand'));
  assert.deepEqual(s.spent.colors,{G:1});assert.equal(s.spent.sources.length,1);
});
check('91 Opal Palace: extra counters for each cast from the command zone',()=>{
  const c=commander('Isamaru, Hound of Konda');put('Opal Palace');put('Wastes');p.tax[c.id]=2;put('Wastes');put('Wastes');
  pay(c);flush();const i=E.byId(c.id);assert.equal(i.p1,2,'second cast');
});
check('91 Opal Palace gives nothing to other spells or when it pays {C}',()=>{
  commander('Isamaru, Hound of Konda');put('Opal Palace');put('Wastes');
  const s=put('Savannah Lions',p,'hand');pay(s);flush();assert(!E.byId(s.id).p1);
  p.bf=[];const c=p.cmd[0];put('Opal Palace');put('Plains');pay(c);flush();assert(!E.byId(c.id).p1,'Plains paid');
});
check('91 Animal Attendant and Carnelian Orb',()=>{
  put('Animal Attendant');const e=put('Llanowar Elves',p,'hand');pay(e);flush();assert.equal(E.byId(e.id).p1,1);
  p.bf=[];put('Animal Attendant');const h=put('Savannah Lions',p,'hand');pay(h);flush();assert.equal(E.byId(h.id).p1,1);
  p.bf=[];put('Animal Attendant');const u=put('Champion of the Parish',p,'hand');pay(u);flush();assert(!E.byId(u.id).p1,'a Human');
  p.bf=[];put('Carnelian Orb of Dragonkind');for(let k=0;k<5;k++)put('Mountain');
  const d=put('Shivan Dragon',p,'hand');pay(d);flush();assert(E.has(E.byId(d.id),'H'));
  E.cleanup();assert(!E.has(E.byId(d.id),'H'),'until end of turn');
});

// ---- 95: can't attack you or planeswalkers you control
check('95 a Vow protects its controller and their planeswalkers, nobody else',()=>{
  const bear=put('Grizzly Bears',q),v=put('Vow of Duty',p);E.attach(v,bear);g.active=1;
  const w=put('Chandra, Torch of Defiance',p,'bf',{loy:4});
  assert(!E.darf(bear,0));assert(!E.darf(bear,0,w.id));assert(E.darf(bear,2));assert(E.canAtk(bear));assert.equal(E.pow(bear),4);
  E.declare(q,[{id:bear.id,def:0}]);assert(!g.cb,'the attack is rejected');
  E.declare(q,[{id:bear.id,def:2}]);assert.equal(g.cb.atks.length,1);
});
check('95 with only the protected player left the creature can\'t attack',()=>{
  const bear=put('Grizzly Bears',q);E.attach(put('Vow of Duty',p),bear);
  for(const s of g.players.slice(2))s.dead=true;assert(!E.canAtk(bear));
});
check('95 a goaded creature with a Vow and no other player stays home without an error',()=>{
  const bear=put('Grizzly Bears',q,'bf',{gd:[2]});E.attach(put('Vow of Duty',p),bear);g.active=1;
  E.aiAttack(q);assert(!g.cb||g.cb.atks.every(a=>a.def!==0));
});
check('95 Promise of Loyalty: one creature each, bound while it has the counter',()=>{
  const s=put('Promise of Loyalty',p,'hand');for(const seat of [p,q])for(const k of ['Grizzly Bears','Shivan Dragon'])put(k,seat);
  rule(s,'S:vow');flush();
  for(const seat of [p,q])assert.deepEqual(seat.bf.map(i=>i.k),['Shivan Dragon']);assert.equal(r.bf.length,0);
  const d=q.bf[0];assert.equal(E.cnt(d,'vow'),1);assert(!E.darf(d,0));assert(E.darf(d,2));
  E.take(d,'vow',1);assert(E.darf(d,0),'without the counter');
});

check('card review R1-R7: filters, protection and what asks',()=>{
  const has=(k,x)=>assert(E.find(k).fx.some(f=>[f.op,...f.a].join(',')===x),k+' '+x);
  const s=put('Doctor Spectrum'),bear=put('Grizzly Bears');rule(s,'e:P,1,O,Hero');assert(!s.p1&&!bear.p1);
  has('Doctor Spectrum','P,1,O,Hero');has('Lossarnach Captain','t,c,opp');has('Dauntless Aven','ut,Creature.mine');
  for(const k of ['Court Street Denizen','Frostfist Strider','Tranquilize','Lossarnach Captain'])assert(!E.find(k).fx.some(f=>f.op==='t'&&f.a.length===1),k);
  assert(E.find('Goblin Piledriver').fx.some(f=>f.op==='pr2'&&f.a[0]==='Blue'));assert(!E.find('Goblin Piledriver').un);
  for(const k of ['Camellia, the Seedmiser','Smokestack'])assert(!E.find(k).un,k+' has all its parts since request 152');
});
check('a card never copies itself on every entry (Jace, Mirror Mage looped)',()=>{
  const bad=E.NAMES.filter(n=>E.find(n).fx.some(f=>f.tr==='e'&&f.op==='cp'&&f.a[0]==='S'&&f.a[1]!=='kk'&&!f.cnd&&!f.pay));
  assert.deepEqual(bad,[]);
  const i=put('Jace, Mirror Mage',p,'bf',{loy:4});E.etb(i);flush();assert.equal(p.bf.length,1);
});
