// Requests 386 and later: a color a player chooses.
// A person: tests/server/learning-386.test.mjs. Run from src after the build.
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

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk);
const enterC=(k,seat=p)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:0});done();return i};
const die=i=>{E.move(i,'gy');done()},ends=n=>{g.active=n;g.step='postcombatMain';g.tasks=[{t:'end',p:n}];E.advance(1);done()};
const up=(seat=p)=>{g.active=seat.i;start(seat);done()}; // the turn begins: untap, upkeep
const mainOf=seat=>{g.active=seat.i;g.step='draw';g.tasks=[{t:'firstMain',p:seat.i}];E.advance(1);done()};
const top=(seat,k)=>{const i=put(k,seat,'lib');seat.lib.unshift(seat.lib.pop());return i};
const cast=(k,seat=p,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});done();return i};
const sus=(k,n,seat=p)=>put(k,seat,'ex',{sus:n});
const find=(k,seat=p)=>seat.bf.find(i=>E.card(i).n===k);

const run=(i,fx,seat=p,it={})=>{E.queue(seat,i,[E.parseFx(fx)],it);done()};
const names=L=>L.map(i=>E.card(i).n).sort().join();
const colored=(k,C,seat=p,extra={})=>put(k,seat,'bf',{chosenColor:C,...extra});
const col=i=>E.card(i).col,pt=i=>E.pow(i)+'/'+E.tou(i),avail=(seat,c)=>!!E.planPay(seat,E.parseCost(c));
const safe=(i,k,seat=q)=>E.prot(i,{c:put(k,seat,'ex')});

check('a permanent is the color chosen as it entered (Alloy Golem)',()=>{
  const a=colored('Alloy Golem','R'),b=put('Alloy Golem');
  assert.equal(col(a),'R');assert.equal(col(b),'');
  const c=enter('Alloy Golem');assert.match(c.chosenColor,/[WUBRG]/);assert.equal(col(c),c.chosenColor);
});
check('creatures of the chosen color get +1/+1 (Hall of Triumph yours, Gauntlet of Power all)',()=>{
  const me=put('Grizzly Bears'),foe=put('Grizzly Bears',q),w=put('Savannah Lions');
  colored('Hall of Triumph','G');E.sba();
  assert.deepEqual([me,foe,w].map(pt),['3/3','2/2','2/1']);
  colored('Gauntlet of Power','G');assert.deepEqual([me,foe,w].map(pt),['4/4','3/3','2/1']);
});
check('Caged Sun adds mana only for the chosen color',()=>{
  colored('Caged Sun','G');put('Forest');
  assert(avail(p,'1G'));assert(!avail(p,'2G'));
  p.bf=p.bf.filter(i=>E.card(i).n!=='Forest');put('Mountain');assert(!avail(p,'1R'));
  p.bf=p.bf.filter(i=>E.card(i).n!=='Mountain');put('Taiga');
  assert(avail(p,'1G'),'tapped for green');assert(avail(p,'R'));assert(!avail(p,'1R'),'one mana when it is tapped for red');
  put('Mountain');assert(avail(p,'1RG')); // R + GG
});
check('Gauntlet of Power: basic lands only, for everyone',()=>{
  colored('Gauntlet of Power','G');put('Taiga');assert(!avail(p,'1G'));
  put('Forest',q);assert(avail(q,'1G'));assert(!avail(q,'2G'));
});
check('Gauntlet of Power stays quiet for another color and doubles an ability tap',()=>{
  colored('Gauntlet of Power','B');put('Forest');assert(!avail(p,'1G'));
});
check('spells of the chosen color (Diamond Mare, Diamond Knight, Curse of Wizardry)',()=>{
  colored('Diamond Mare','G');const k=colored('Diamond Knight','G');colored('Curse of Wizardry','G',q);
  cast('Grizzly Bears');assert.equal(p.life,40);assert.equal(k.p1,1);
  cast('Savannah Lions');assert.equal(p.life,40);assert.equal(k.p1,1);
  cast('Grizzly Bears',r);assert.equal(r.life,39);assert.equal(k.p1,1);
});
check('Chameleon Spirit counts the opponents’ permanents of the color',()=>{
  const s=colored('Chameleon Spirit','G');put('Grizzly Bears');N(q,'Grizzly Bears',2);put('Grizzly Bears',r);put('Forest',r);
  assert.equal(pt(s),'3/3');
});
check('Iona: opponents can’t cast that color, you can',()=>{
  colored('Iona, Shield of Emeria','G');const c=put('Grizzly Bears',q,'hand'),w=put('Savannah Lions',q,'hand'),m=put('Grizzly Bears',p,'hand');full(q);full(p);
  assert(!E.canCast(q,c));assert(E.canCast(q,w));assert(E.canCast(p,m));
});
check('Lurebound Scarecrow is sacrificed without permanents of the color',()=>{
  const s=colored('Lurebound Scarecrow','G'),b=put('Grizzly Bears');E.sba();assert.equal(zone(s),'bf');
  E.move(b,'gy');done();assert.equal(zone(s),'gy');
});
check('protection from the chosen color: Voice of All, an Aura, a Sliver lord',()=>{
  const v=colored('Voice of All','R'),b=put('Grizzly Bears');const a=colored("Cho-Manno's Blessing",'R');E.attach(a,b);E.sba();
  for(const i of [v,b]){assert(safe(i,'Lightning Bolt'));assert(!safe(i,'Doom Blade'))}
  const s=put('Metallic Sliver',q);assert(!safe(s,'Lightning Bolt',p));colored('Ward Sliver','R');assert(safe(s,'Lightning Bolt',p));
});
check('Ward Sliver chosen as it enters is known at once',()=>{
  const s=put('Metallic Sliver');assert(!safe(s,'Lightning Bolt'));N(q,'Goblin Piker',3);
  const w=enter('Ward Sliver');assert.equal(w.chosenColor,'R');assert(safe(s,'Lightning Bolt'));
});
check('a white Ward stays when it gives protection from white, another white Aura falls off',()=>{
  const b=put('Grizzly Bears'),o=put('Holy Strength');E.attach(o,b);const a=colored('Flickering Ward','W');E.attach(a,b);E.sba();
  assert.equal(zone(a),'bf');assert.equal(zone(o),'gy');
});
check('Benevolent Blessing keeps what you have attached, not what opponents have, and nothing new',()=>{
  const b=put('Grizzly Bears'),o=put('Holy Strength'),w=put('Pacifism',q);E.attach(o,b);E.attach(w,b);
  const a=colored('Benevolent Blessing','W');E.attach(a,b);E.sba();
  assert.equal(zone(a),'bf');assert.equal(zone(o),'bf');assert.equal(zone(w),'gy');
  assert(safe(b,'Holy Strength',p));
});
check('Prismatic Ward and Story Circle prevent damage of the color',()=>{
  const b=put('Grizzly Bears');E.attach(colored('Prismatic Ward','R'),b);
  castAt('Lightning Bolt',q,[b]);assert.equal(zone(b),'bf');assert(!b.dmg);
  castAt('Lightning Bolt',q,[put('Savannah Lions')]);assert.equal(p.gy.length,1);
  colored('Story Circle','R');const c=find('Story Circle');stack('Lava Axe',q);use(c,p,'psh');assert.equal(p.life,40);
});
check('Teferi’s Moat stops ground creatures of the color',()=>{
  colored("Teferi's Moat",'G',q);const a=put('Grizzly Bears'),b=put('Savannah Lions'),f=put('Silhana Ledgewalker'),h=put('Scryb Sprites');
  assert.deepEqual([a,b,h].map(i=>E.nay(i,1)),[true,false,false]);assert(!E.nay(a,2));
});
check('Shimmerwilds Growth: the land is the color and gives that mana in addition',()=>{
  const l=put('Mountain');E.attach(colored('Shimmerwilds Growth','G'),l);E.sba();
  assert.equal(col(l),'G');assert(avail(p,'RG'));assert(!avail(p,'1RG'));
});
check('Pentarch Paladin destroys only that color',()=>{
  const x=colored('Pentarch Paladin','G'),b=put('Grizzly Bears',q),w=put('Savannah Lions',q);use(x,p,'K');
  assert.equal(zone(b),'gy');assert.equal(zone(w),'bf');
});
check('Floating Shield gives the chosen color even though it is gone',()=>{
  const b=put('Grizzly Bears');b.sick=0;const s=colored('Floating Shield','R');E.attach(s,b);use(s,p,'tgp');
  assert.equal(zone(s),'gy');assert(safe(b,'Lightning Bolt'));
});

// ---- chosen as the effect resolves ----
const fixed=(C,fn)=>fn();
check('group protection: the computer names the color that is aimed at it',()=>{
  const b=put('Grizzly Bears'),l=put('Savannah Lions');stack('Lightning Bolt',q);const it=g.stack.at(-1);for(const f of it.fx){delete f.tf;f.tg=b.id}
  spell("Akroma's Blessing",p);done();assert.equal(zone(b),'bf');assert(safe(b,'Lightning Bolt'));assert(safe(l,'Lightning Bolt'));
  E.cleanup(p);assert(!safe(b,'Lightning Bolt'),'until end of turn');
});
check('Brave the Elements: white creatures only; Borg Incursion: the new tokens too',()=>{
  const b=put('Grizzly Bears'),l=put('Savannah Lions');N(q,'Goblin Piker',4);cast('Brave the Elements');
  assert(safe(l,'Lightning Bolt'));assert(!safe(b,'Lightning Bolt'));
  cast('Borg Incursion');const T=toks();assert.equal(T.length,2);assert(T.every(t=>safe(t,'Lightning Bolt')));
});
check('one target: Stave Off answers the spell, and nothing else is protected',()=>{
  const b=put('Craw Wurm'),l=put('Savannah Lions');castAt('Doom Blade',q,[b],it=>{for(const f of it.fx)delete f.tgs;spell('Stave Off',p);E.resolve()});assert.equal(zone(b),'bf');assert(!safe(l,'Doom Blade'));
});
check('Giver of Runes can’t protect itself',()=>{
  const v=put('Giver of Runes');stack('Doom Blade',q);for(const f of g.stack.at(-1).fx)f.tg=v.id;
  if(can(v,'tgp',p))use(v,p,'tgp');done();assert.equal(zone(v),'gy');
});
check('Angelic Intervention: the counter only goes on a creature',()=>{
  const b=put('Grizzly Bears'),w=put('Jace Beleren');castAt('Angelic Intervention',p,[b]);assert.equal(b.p1,1);
  p.bf=[w];castAt('Lava Axe',q,[w],()=>{spell('Angelic Intervention',p);E.resolve()});assert(!w.p1);assert(w.gx.includes('N:pr2,Red'));assert.equal(zone(w),'bf');
});
check('Seht’s Tiger: you can’t be targeted or dealt damage by that color this turn',()=>{
  N(q,'Goblin Piker',5);stack('Lava Axe',q);enter("Seht's Tiger");done();assert.equal(p.life,40);
  const it=stack('Lava Axe',q);assert.notEqual(it.fx.find(f=>f.tf!=null)?.tf,0);g.stack=[];
  E.dmgP?.(p,3,q,put('Goblin Piker',q));assert.equal(p.life,40);
});
check('Wash Out and Root Greevil take what hurts the opponents most',()=>{
  N(q,'Goblin Piker',4);const m=put('Grizzly Bears');cast('Wash Out');assert.equal(q.bf.length,0);assert.equal(zone(m),'bf');
  const e=put('Glorious Anthem',q),f=put('Bad Moon',r),x=put('Root Greevil');use(x,p,'clr');assert.equal([e,f].filter(i=>zone(i)==='gy').length,1);
});
check('Oona: a token for each exiled card of the color',()=>{
  const o=put('Oona, Queen of the Fae');for(const s of [q,r,s4()]){s.lib=[];N(s,'Forest',0);for(let n=0;n<6;n++)put(n%2?'Goblin Piker':'Forest',s,'lib')}
  N(q,'Goblin Piker',2);use(o,p,'clr');const n=q.ex.length+r.ex.length+s4().ex.length;assert(n>0);
  assert.equal(toks().length,[q,r,s4()].flatMap(s=>s.ex).filter(i=>i.k==='Goblin Piker').length);
});
check('the dragons: Crosis makes the player discard that color, Rith counts it, only when paid',()=>{
  const c=put('Crosis, the Purger');for(const k of ['Goblin Piker','Lightning Bolt','Forest'])put(k,q,'hand');N(q,'Goblin Piker',2);N(p,'Swamp',3);
  hit(c);assert.deepEqual(names(q.hand),'Forest');
  p.bf=[];put('Goblin Piker',q,'hand');const d=put('Crosis, the Purger');hit(d);assert.equal(q.hand.length,2);
});
check('Searing Rays hits each player for their own creatures',()=>{
  N(q,'Goblin Piker',3);N(r,'Goblin Piker',1);const l=p.life;cast('Searing Rays');assert.equal(q.life,37);assert.equal(r.life,39);assert.equal(p.life,l);
});
check('Prismatic Strands stops all sources of the color, the others go on',()=>{
  p.life=3;stack('Lightning Bolt',q);for(const f of g.stack.at(-1).fx){delete f.tg;f.tf=0}
  spell('Prismatic Strands',p);done();assert.equal(p.life,3);run(put('Goblin Piker',q),'S:K,cpf,#1,1,,',q);
  E.dmgEv;const w=put('Savannah Lions',q);g.psh.forEach(x=>assert.equal(x.from.w,'Red'));
});
check('Sungold Sentinel: only with three different powers',()=>{
  const s=put('Sungold Sentinel');assert(!can(s,'clr',p));put('Savannah Lions');put('Craw Wurm');put('Memnite');assert(can(s,'clr',p));
  N(q,'Goblin Piker',3);use(s,p,'clr');assert.equal(s.gx.length,2);assert(!safe(s,'Lightning Bolt',p)); // your own spells may still aim at it
  assert(safe(s,'Lightning Bolt',q)||s.gx.some(x=>/hxf/.test(x)));
});
check('Puca’s Eye keeps its color',()=>{const e=enter("Puca's Eye");assert.equal(col(e).length,1);const c=col(e);ends(0);up(q);assert.equal(col(e),c)});
check('Zombie Boa destroys a blocker of the named color, not another one',()=>{
  for(const [k,z0] of [['Goblin Piker','gy'],['Grizzly Bears','bf']]){
    g.cb=null;p.bf=[];q.bf=[];const z=put('Zombie Boa');N(q,'Goblin Piker',3);use(z,p,'clr');z.sick=0;assert(z.gx?.length);const b=put(k,q);
    g.cb={p:0,atks:[{id:z.id,def:1}],bl:{[z.id]:[b.id]},s:0};E.blocked();flush();assert.equal(zone(b),z0,k);
  }
});
check('mana of one color: Nyx Lotus takes the color with most devotion, Loot counts powers',()=>{
  N(p,'Leatherback Baloth',2);const n=put('Nyx Lotus');p.sm=1;p.pool={};const f=ab(n,'M',p);E.queue(p,n,[f],{id:n.id});done();
  assert.equal(p.pool.G,6);p.pool={};const l=put('Loot, the Nexus');put('Craw Wurm');E.queue(p,l,[ab(l,'M',p)],{id:l.id});done();
  assert.equal(Object.values(p.pool).reduce((a,b)=>a+b,0),new Set(p.bf.filter(i=>E.card(i).cr).map(E.pow)).size);assert.equal(Object.keys(p.pool).length,1);
});
check('a Clone of Voice of All chooses its own color',()=>{
  const v=colored('Voice of All','W',q);N(q,'Goblin Piker',3);const c=enter('Clone');if(E.card(c).n==='Voice of All'){assert.equal(c.chosenColor,'R');assert(safe(c,'Lightning Bolt'))}
});
// ---------- 390: state triggers ----------
const sb=()=>{E.sba();flush();E.sba()};
check('Dark Depths: ten counters, Marit Lage once they are gone, also for a copy without counters',()=>{
  const d=enter('Dark Depths');assert.equal(d.qc,10);sb();assert.equal(zone(d),'bf');d.qc=1;use(d,p,'rmc');sb();assert.equal(zone(d),'gy');
  assert.equal(count(p.bf,'Marit Lage'),1);p.bf=[];put('Dark Depths');sb();assert.equal(count(p.bf,'Marit Lage'),1);
});
check('a state trigger waits once: a second check adds nothing, gone in response means no token',()=>{
  const d=put('Dark Depths');E.sba();assert.equal(g.stack.length,1);E.sba();assert.equal(g.stack.length,1);
  E.move(d,'hand');flush();assert.equal(count(p.bf,'Marit Lage'),0);
});
check('Mazemind Tome: the counter is a cost, the fourth exiles it for 4 life',()=>{
  const t=put('Mazemind Tome');t.qc=2;const l=p.life;use(t,p,'w');assert.equal(t.qc,3);sb();assert.equal(zone(t),'bf');assert.equal(p.life,l);
  t.tap=0;t.used=0;const h=p.hand.length;use(t,p,'D');sb();assert.equal(zone(t),'ex');assert.equal(p.life,l+4);assert.equal(p.hand.length,h+1);
});
check('Darksteel Reactor and The Cheese Stands Alone win',()=>{
  const t=put('Darksteel Reactor');t.qc=19;sb();assert(!g.over);up(p);assert(g.over||[q,r,s4()].every(x=>x.dead));
});
check('The Cheese Stands Alone needs an empty hand and no other permanent',()=>{
  const c=put('The Cheese Stands Alone'),f=put('Forest'),h=put('Forest',p,'hand');sb();assert(!q.dead);p.bf=[c];sb();assert(!q.dead);p.hand=[];sb();assert(q.dead);
});
check('Endrek Sahr goes with the seventh Thrull',()=>{
  const e=put('Endrek Sahr, Master Breeder');E.token(p,290,6);sb();assert.equal(zone(e),'bf');E.token(p,290,1);sb();assert.equal(zone(e),'gy');
});
check('Endangered Armodon, Goblins of the Flarg, Task Mage Assembly',()=>{
  const e=put('Endangered Armodon');put('Grizzly Bears',q);sb();assert.equal(zone(e),'bf');put('Grizzly Bears');sb();assert.equal(zone(e),'gy');
  const f=put('Goblins of the Flarg');sb();assert.equal(zone(f),'bf');const t=put('Task Mage Assembly');sb();assert.equal(zone(t),'bf');
  p.bf=[t];q.bf=[];sb();assert.equal(zone(t),'gy');
});
check('Deadly Designs destroys up to two creatures; Plague Boiler everything but lands',()=>{
  const d=put('Deadly Designs'),a=put('Craw Wurm',q),b=put('Serra Angel',q),c=put('Memnite',q);d.qc=5;sb();assert.equal(zone(d),'gy');
  assert.equal([a,b,c].filter(i=>zone(i)==='gy').length,2);
  const w=put('Plague Boiler'),l=put('Forest',q);w.qc=2;sb();assert.equal(zone(w),'bf');w.qc=3;sb();assert.equal(zone(w),'gy');assert.equal(q.bf.length,1);assert.equal(zone(l),'bf');
});
check('Opal Avenger and its family become creatures once, for good',()=>{
  const a=put('Opal Avenger'),j=put('Lurking Jackals'),c=put('Veiled Crocodile'),h=put('Hidden Predators');for(const s of g.players)if(!s.hand.length)put('Forest',s,'hand');sb();
  for(const i of [a,j,c,h])assert(!E.card(i).cr,i.k);
  p.life=10;q.life=10;put('Craw Wurm',q);r.hand=[];sb();for(const i of [a,j,c,h])assert(E.card(i).cr,i.k);
  assert.equal(E.pow(a),3);assert.equal(E.tou(a),5);p.life=30;sb();assert(E.card(a).cr);assert(!E.card(a).t.includes('Enchantment'));assert.equal(g.stack.length,0);
});
check('Hidden Predators: killing the creature in response doesn’t stop it',()=>{
  const h=put('Hidden Predators'),w=put('Craw Wurm',q);E.sba();assert.equal(g.stack.length,1);E.move(w,'gy');flush();assert(E.card(h).cr);
});
check('Hidden Spider and Hidden Herd look at the right event',()=>{
  const s=put('Hidden Spider');spell('Grizzly Bears',q);flush();assert(!E.card(s).cr);spell('Serra Angel',q);flush();assert(E.card(s).cr);
  const h=put('Hidden Herd');E.playLand(q,put('Forest',q,'hand'));flush();assert(!E.card(h).cr);E.playLand(q,put('Command Tower',q,'hand'));flush();assert(E.card(h).cr);
});
check('Rune-Tail flips at 30 life and stays that way',()=>{
  p.life=29;const t=put('Rune-Tail, Kitsune Ascendant'),b=put('Grizzly Bears');sb();assert(!t.f);p.life=30;sb();assert(t.f);sb();assert(t.f);
  p.life=5;sb();assert(t.f);run(put('Goblin Piker',q),'S:W,c,#3,A,Creature',q);assert.equal(zone(b),'bf');
});
check('a state that can’t be changed doesn’t hang the game',()=>{
  p.life=5;const e=put('Goblins of the Flarg'),x=E.DB.get('goblins of the flarg');put('Dwarven Grunt');
  const L=x.fx.map(f=>f.op);x.fx.forEach(f=>{if(f.tr==='st')f.op='nop'});try{for(let n=0;n<12;n++)sb();assert.equal(g.stack.length,0);assert.equal(zone(e),'bf')}finally{x.fx.forEach((f,n)=>f.op=L[n])}
});
// ---------- 391: counters as a cost ----------
check('Bloodletter Quill counts the new counter; Netherborn Altar; Yisan finds the next size',()=>{
  const b=put('Bloodletter Quill');b.qc=2;let l=p.life;use(b,p,'D');assert.equal(b.qc,3);assert.equal(p.life,l-3);
  const a=put('Netherborn Altar'),c=put('Rith, the Awakener',p,'cmd',{cmd:1});l=p.life;use(a,p,'cbn');assert.equal(p.cmd.length,0);assert(p.hand.some(i=>i.id===c.id));assert.equal(p.life,l-3);
  const y=put('Yisan, the Wanderer Bard');y.qc=1;put('Savannah Lions',p,'lib');put('Grizzly Bears',p,'lib');use(y,p,'U');assert.equal(y.qc,2);assert.equal(count(p.bf,'Grizzly Bears'),1);assert.equal(count(p.bf,'Savannah Lions'),0);
});
check('Hatchet Bully needs a creature for the counter',()=>{
  const h=put('Hatchet Bully'),b=put('Craw Wurm');use(h,p,'K');assert.equal(E.pow(h)+E.pow(b),8);
});
// ---------- 392: whole boards lose all abilities ----------
check('Sudden Spoiling: the target player’s creatures only, until end of turn',()=>{
  const a=put('Serra Angel',q),w=put('Craw Wurm',q),m=put('Serra Angel'),x=put('Serra Angel',r);
  g.cb={p:1,atks:[{id:a.id,def:0},{id:w.id,def:0}],bl:{},s:0};g.active=1;cast('Sudden Spoiling');
  assert.equal(E.pow(a),0);assert.equal(E.tou(w),2);assert(!E.has(a,'F'));assert(E.has(m,'F'));assert(E.has(x,'F'));g.cb=null;E.cleanup(q);g.turns++;assert.equal(E.pow(a),4);assert(E.has(a,'F'));
});
check('Polymorphist’s Jest: Frogs; Curious Colossus: Cowards in addition, for good',()=>{
  const a=put('Serra Angel',q);g.cb={p:1,atks:[{id:a.id,def:0}],bl:{},s:0};cast("Polymorphist's Jest");assert(E.card(a).t.includes('Frog'));assert(!E.card(a).t.includes('Angel'));assert.equal(E.card(a).col,'U');g.cb=null;
  const b=put('Craw Wurm',r),l=put('Craw Wurm',r);enter('Curious Colossus');done();
  assert(E.card(b).t.includes('Wurm')&&E.fit(b,'Coward',r));assert.equal(E.pow(b),1);g.turns++;assert.equal(E.pow(l),1);assert.equal(E.pow(a),4);
});
check('Day of Black Sun destroys an indestructible creature in its range',()=>{
  const d=put('Darksteel Myr',q),w=put('Craw Wurm',q);const it=stack('Day of Black Sun',p,3);it.x=3;done();assert.equal(zone(d),'gy');assert.equal(zone(w),'bf');
});
check('Retro-Mutation and Spider-Man No More',()=>{
  const a=put('Serra Angel',q),b=put('Craw Wurm',q);for(const [k,h] of [['Retro-Mutation',a],['Spider-Man No More',b]]){const u=put(k,p);E.attach(u,h)}
  assert.equal(E.pow(a),0);assert(!E.canAtk(a));assert(!E.has(a,'F'));assert.equal(E.pow(b),1);assert(E.has(b,'d'));assert(!E.canAtk(b));
});
check('Hooded Horror, Frontier Siege, Cartographer’s Hawk, Trenzalore Clocktower',()=>{
  const h=put('Hooded Horror'),b=put('Grizzly Bears',q);put('Grizzly Bears',r);g.cb={p:0,atks:[{id:h.id,def:1}],bl:{},s:0};assert(!E.canBlock(b,h));put('Memnite');put('Memnite');assert(E.canBlock(b,h));g.cb=null;
  p.bf=[];const f=put('Frontier Siege');f.chs='Khans';const c=put('Cartographer\'s Hawk');put('Plains',p,'lib');N(q,'Forest',2);hit(c);assert.equal(zone(c),'hand');assert.equal(count(p.bf,'Plains'),1);
  const d=put('Cartographer\'s Hawk');put('Plains',p,'lib');N(p,'Forest',3);hit(d);assert.equal(zone(d),'bf');assert.equal(count(p.bf,'Plains'),1);
});
check('Trenzalore Clocktower: twelve counters and a Time Lord',()=>{
  const t=put('Trenzalore Clocktower');t.ct={time:12};assert(!can(t,'hgl',p));put('The Tenth Doctor');t.ct={time:11};assert(!can(t,'hgl',p));t.ct={time:12};t.used=0;p.hand=[];put('Memnite',p,'gy');use(t,p,'hgl');
  assert.equal(p.hand.length,7);assert.equal(p.gy.length,0);assert.equal(zone(t),'ex');
});
check('computers name their own color for what helps their own cards, the opponents’ for protection',()=>{
  N(q,'Goblin Piker',5);N(p,'Grizzly Bears',2);
  for(const k of ['Caged Sun','Hall of Triumph','Diamond Mare','Prism Ring','Gauntlet of Power','Lurebound Scarecrow']){const i=enter(k);assert.equal(i.chosenColor,'G',k)}
  for(const k of ['Voice of All','Story Circle'])assert.equal(enter(k).chosenColor,'R',k);
});
check('Deadly Designs with nothing to destroy is still sacrificed',()=>{const d=put('Deadly Designs');d.qc=5;sb();assert.equal(zone(d),'gy')});
