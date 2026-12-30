// Computer side; a person: tests/server/learning-238.test.mjs. Run from src after the build.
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
const cost=(k,extra={})=>{const i=put(k,p,'hand',extra),c=E.costOf(p,i);p.hand.pop();return Math.max(0,c.cost.g+c.extra)+'/'+c.cost.pips.join('')};
const enter=(k,seat=p)=>{const i=put(k,seat,'hand');const x=E.move(i,'bf',{c:seat.i});E.etb(x);flush();E.sba();flush();return x};
const die=i=>{E.move(i,'gy');flush()};
const attack=(L,def=1)=>{E.declare(p,L.map(i=>({id:i.id,def})));flush()};
const event=(tr,seat,it={})=>{g.ev=(g.ev||0)+1;E.evp(tr,seat,it);E.sba();flush()};
const upkeep=seat=>{g.active=seat.i;g.step='upkeep';event('u',seat);event('uA',p,{xc:seat.i});if(seat!==p)event('uO',p,{xc:seat.i})};
const ends=()=>{g.active=p.i;g.step='end';event('z',p);event('zA',p)};
const alt=(k,a,z='hand',extra={},fd)=>{const i=put(k,p,z,extra),c=E.costOf(p,i,a,fd);p[z].pop();return Math.max(0,c.cost.g+c.extra)+'/'+c.cost.pips.join('')};
const lands=(k,n)=>{for(let j=0;j<n;j++)put(k)};
const tokens=(seat,n)=>seat.bf.filter(i=>i.t!=null&&(!n||E.card(i).n===n)).length;


const all=()=>g.players.flatMap(s=>s.bf);
const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));
const look=i=>{const c=E.card(i);return c.n+' '+E.pow(i)+'/'+E.tou(i)+' '+(c.col||'-')+' '+c.t};
const combat=()=>{g.active=0;g.step='beginCombat';event('bc',p)};
const cast=(k,o={})=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0,...o});flush();E.sba();flush();return i};

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;
const target=(k,to,o={})=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0,...o});const it=g.stack[g.stack.length-1];for(const f of it.fx||[])if(to(f)){};flush();return i};


const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const activate=(p,i,f)=>{const F=E.abils(i).filter(x=>x.tr===f.tr),a=E.abil(p,i,f);if(!a)return false;const c={...i},u=E.payAbil(p,i,a);E.queue(p,c,F.map(f=>({...f,pay:null})),{sac:u,x:a.x||0});flush();E.sba();flush();return true};
const W=i=>[E.wardOf(i)??[]].flat().filter(x=>x&&x!=='0').length;
const lvl=(i,n)=>{i.lv=n;return i};
const ab=(i,op)=>E.abils(i).find(f=>f.op===op);
check('238: a class gains its levels one after the other, each with its own ability',()=>{
  const i=enter('Ranger Class');assert.equal(tokens(p),1);assert.equal(E.stat?.(p,'tp').length??0,0);
  p.pool={G:20};g.step='precombatMain';
  const L=E.abils(i).filter(f=>f.op==='lvu');assert.equal(L.length,2);
  activate(p,i,L[0]);flush();assert.equal(i.lv,2);assert.equal(E.topOk(p,put('Grizzly Bears',p,'lib')),false);
  activate(p,i,L[0]);flush();assert.equal(i.lv,2,'level 2 only once');
  p.pool={G:20};activate(p,i,L[1]);flush();assert.equal(i.lv,3);
  assert.equal(E.topOk(p,put('Grizzly Bears',p,'lib')),true);assert.equal(E.topOk(p,put('Forest',p,'lib')),false);
});
check('238: "when this Class becomes level N" triggers for that level only',()=>{
  put('Shock',p,'gy');const i=put("Stormchaser's Talent");p.pool={U:30};
  const L=E.abils(i).filter(f=>f.op==='lvu');activate(p,i,L[0]);flush();
  assert.equal(p.hand.length,1);assert.equal(p.hand[0].k,'Shock');p.hand=[];
  p.pool={U:30};activate(p,i,L[1]);flush();assert.equal(p.hand.length,0);assert.equal(tokens(p),0);
  cast('Shock');assert.equal(tokens(p),1);
});
check('239: the first creature spell of the turn costs less, also after other spells',()=>{
  put('Shadow in the Warp');assert.equal(cost('Hill Giant'),'1/R');
  cast('Divination');assert.equal(cost('Hill Giant'),'1/R');
  cast('Grizzly Bears');assert.equal(cost('Hill Giant'),'3/R');assert.equal(cost('Divination'),'2/U');
  g.turns++;assert.equal(cost('Hill Giant'),'1/R');
});
check('239: the second spell costs less, not the first or third',()=>{
  put('Uthros Psionicist');assert.equal(cost('Hill Giant'),'3/R');cast('Opt');assert.equal(cost('Hill Giant'),'1/R');cast('Opt');assert.equal(cost('Hill Giant'),'3/R');
});
check('239: spells from anywhere but the hand',()=>{
  put('Sage of the Beyond');assert.equal(cost('Hill Giant'),'3/R');
  const i=put('Hill Giant',p,'ex',{xp:{p:0,t:null}}),c=E.costOf(p,i);assert.equal(c.cost.g+c.extra,1);
});
check('241: lands and creatures from the top of the library',()=>{
  put('Benjamin Sisko, Besieged');assert(E.topOk(p,put('Forest',p,'lib')));assert(E.topOk(p,put('Hill Giant',p,'lib')));assert(!E.topOk(p,put('Opt',p,'lib')));
  assert(E.topShown(p));assert(!E.topShown(q));
});
check('241: twice as many tokens',()=>{put('Mondrak, Glory Dominus');enter('Ranger Class');assert.equal(tokens(p),2)});
check('240: counters on players are doubled for whoever puts them there',()=>{
  put('Vorinclex, Monstrous Raider');E.putP(p,'energy',2);assert.equal(p.pm.energy,4);
  E.putP(q,'poison',1,p.i);assert.equal(q.pm.poison,2);
  E.putP(q,'energy',3);assert.equal(q.pm.energy,1,'an opponent gets half, rounded down');
  E.putP(q,'energy',1);assert.equal(q.pm.energy,1);
});
check("240: Innkeeper's Talent doubles only at level 3, ward 1 from level 2",()=>{
  const i=lvl(put("Innkeeper's Talent"),2),b=put('Grizzly Bears');E.put(b,'p1',1);assert.equal(b.p1,1);
  assert.equal(W(b),1);assert.equal(W(put('Hill Giant')),0);
  lvl(i,3);E.put(b,'p1',1);assert.equal(b.p1,3);lvl(i,1);assert.equal(W(b),0);
});
check('242: Burning-Rune Demon searches under the rules of the table',()=>{
  p.lib=[];put('Opt',p,'lib');put('Forest',p,'lib');put('Forest',p,'lib');put('Forest',p,'lib');put('Hill Giant',p,'lib');
  put('Aven Mindcensor',q);enter('Burning-Rune Demon');assert.deepEqual([p.hand,p.gy].flat().map(i=>i.k).sort(),['Forest','Opt']);
});
check('242: no search at all, nothing found',()=>{put('Mindlock Orb',q);enter('Burning-Rune Demon');assert.equal(p.hand.length+p.gy.length,0)});
check('242: Jace, Architect of Thought exiles a card from each library, Aven Mindcensor looks at four',()=>{
  for(const s of g.players){s.lib=[];for(let n=0;n<4;n++)put('Forest',s,'lib');put('Hill Giant',s,'lib')}
  put('Aven Mindcensor',q);const j=put('Jace, Architect of Thought');j.loy=8;
  activate(p,j,ab(j,'j8'));flush();assert.equal(p.bf.filter(i=>i.k==='Hill Giant').length,0);
  q.bf=[];for(const s of g.players)assert(s.lib.length===5);
  const k=put('Jace, Architect of Thought');k.loy=8;activate(p,k,ab(k,'j8'));flush();assert.equal(p.bf.filter(i=>i.k==='Hill Giant').length,4);
});
check('243: Cavern of Souls: only creatures of the type, and they can’t be countered',()=>{
  put('Cavern of Souls',p,'bf',{type:'Elf'});p.typ='Elf';const i=put('Llanowar Elves',p,'hand'),h=put('Grizzly Bears',p,'hand');
  const x=E.canCast(p,i);assert(x);E.cast(p,i,{pay:x});assert(g.stack.at(-1).nc);flush();
  p.bf.find(i=>i.k==='Cavern of Souls').tap=0;assert(!E.canCast(p,h));
});
check('243: Eldrazi Temple gives two mana for Eldrazi, one for anything else',()=>{
  put('Eldrazi Temple');assert.equal(E.avail(p),1);const a=put('Matter Reshaper',p,'hand');
  assert(!E.canCast(p,a));put('Wastes');assert(E.canCast(p,a));assert(!E.canCast(p,put('Palladium Myr',p,'hand')));
});
check('243: Jeweled Lotus pays only for the commander',()=>{
  put('Jeweled Lotus');const c=put('Hill Giant',p,'cmd',{cmd:1});p.tax={};put('Mountain');
  assert(E.canCast(p,c));assert(!E.canCast(p,put('Hill Giant',p,'hand')));
});
check('244: Selvala: the strongest creature draws a card for its controller',()=>{
  put('Selvala, Heart of the Wilds');enter('Hill Giant',q);assert.equal(q.hand.length,1);enter('Grizzly Bears',q);assert.equal(q.hand.length,1);enter('Hill Giant',r);assert.equal(r.hand.length,0,'a tie draws nothing');
});
check('244: Guardian Project looks at names on the battlefield and in the graveyard',()=>{
  put('Guardian Project');enter('Hill Giant');assert.equal(p.hand.length,1);enter('Hill Giant');assert.equal(p.hand.length,1);
  put('Grizzly Bears',p,'gy');enter('Grizzly Bears');assert.equal(p.hand.length,1);put('Llanowar Elves',q);enter('Llanowar Elves');assert.equal(p.hand.length,2);
});
check('244: Tymna counts opponents dealt combat damage',()=>{
  put('Tymna the Weaver');q.cdt=g.turns;r.cdt=g.turns;s4().cdt=g.turns-1;g.step='postcombatMain';event('M',p);assert.equal(p.life,38);assert.equal(p.hand.length,2);
  p.hand=[];p.life=40;q.cdt=r.cdt=0;event('M',p);assert.equal(p.life,40);assert.equal(p.hand.length,0);
});
check('245: Winota puts an attacking Human onto the battlefield',()=>{
  put('Winota, Joiner of Forces');const b=put('Grizzly Bears');p.lib=[];put('Grizzly Bears',p,'lib');put('Elite Vanguard',p,'lib');for(let n=0;n<6;n++)put('Forest',p,'lib');
  g.step='declareAttackers';attack([b],2);const h=p.bf.find(i=>i.k==='Elite Vanguard');assert(h&&h.tap);assert(E.has(h,'I'));assert.equal(g.cb.atks.find(a=>a.id===h.id).def,2);assert.equal(p.lib.length,7);
});
check('246: Allosaurus Shepherd: your Elves are 5/5 Dinosaurs this turn',()=>{
  const a=put('Allosaurus Shepherd'),e=put('Llanowar Elves'),b=put('Grizzly Bears'),o=put('Llanowar Elves',q);p.pool={G:9};activate(p,a,ab(a,'bpt'));flush();
  assert.equal(look(e),'Llanowar Elves 5/5 Green Creature Elf Druid Dinosaur'.replace('Green',E.card(e).col));assert.equal(E.pow(b),2);assert.equal(E.pow(o),1);g.turns++;assert(!E.card(e).t.includes('Dinosaur'));
});
check('247: loyalty abilities twice each turn, and once more after The Chain Veil',()=>{
  const j=put('Jace, Architect of Thought'),f=ab(j,'jc1'),use=()=>{const b=j.loy;activate(p,j,f);flush();return j.loy>b};
  assert(use());assert(!use());const o=put('Oath of Teferi');assert(use());assert(!use());
  const v=put('The Chain Veil');p.pool={C:4};activate(p,v,ab(v,'clv'));flush();assert(use());assert(!use());
  o.tap=0;p.bf=p.bf.filter(i=>i!==o);g.turns++;assert(use());assert(!use());
  g.step='end';p.life=40;event('z',p);assert.equal(p.life,40);g.turns++;event('z',p);assert.equal(p.life,38);
});
check('248: Song of the Dryads makes a colorless Forest, Darksteel Mutation a 0/1 Insect',()=>{
  const b=put('Hill Giant',q),s=put('Song of the Dryads',p,'hand');E.move(s,'bf',{c:0});const S=p.bf.find(i=>i.k==='Song of the Dryads');E.attach(S,b);E.sba();
  assert.equal(E.card(b).t,'Land — Forest');assert(!E.card(b).cr);assert.equal(E.card(b).col,'');assert.equal(E.sources(q).find(x=>x.i===b)?.c,'G');
  E.move(S,'gy');E.sba();assert.equal(E.card(b).n,'Hill Giant');
  const D=put('Darksteel Mutation');E.attach(D,b);E.sba();assert.equal(E.pow(b)+'/'+E.tou(b),'0/1');assert(E.has(b,'I'));assert(E.card(b).t.includes('Artifact'));assert.equal(E.card(b).col.length>0,true);
});
check('249: Chrome Mox gives the colors of the exiled card, nothing without one',()=>{
  const m=enter('Chrome Mox');assert.equal(E.sources(p).length,0);
  put('Shock',p,'hand');put('Opt',p,'hand');put('Forest',p,'hand');const n=enter('Chrome Mox');assert.equal(p.ex.length,1);const s=E.sources(p);assert.equal(s.length,1);assert(['R','U'].includes(s[0].c));assert.equal(s[0].i,n);
});
check('249: a Chrome Mox that left and came back has no card',()=>{
  put('Shock',p,'hand');put('Opt',p,'hand');put('Forest',p,'hand');const m=enter('Chrome Mox');assert.equal(E.sources(p).length,1);
  E.move(m,'hand');p.hand=p.hand.filter(i=>i.k==='Chrome Mox');const w=p.hand[0],x=E.move(w,'bf',{c:0});E.etb(x);flush();assert.equal(E.sources(p).length,0);
});
check('247: The Chain Veil also counts for a planeswalker that arrives later this turn',()=>{
  const v=put('The Chain Veil');p.pool={C:4};activate(p,v,ab(v,'clv'));flush();
  const j=put('Jace, Architect of Thought'),f=ab(j,'jc1'),use=()=>{const b=j.loy;activate(p,j,f);flush();return j.loy>b};
  assert(use());assert(use());assert(!use());
});
check('242: Burning-Rune Demon finds exactly two cards or none',()=>{
  p.lib=[];for(let n=0;n<4;n++)put('Forest',p,'lib');enter('Burning-Rune Demon');assert.equal(p.hand.length+p.gy.length,0);assert.equal(p.lib.length,4);
});
check('mana: a second spell with Phyrexian mana in hand is planned for without an error',()=>{
  lands('Forest',2);lands('Island',1);put('Dismember',p,'hand');put('Mutagenic Growth',p,'hand');const i=put('Grizzly Bears',p,'hand');
  assert(E.canCast(p,i));
});
check('250: Ad Nauseam and Tainted Pact stop in time',()=>{
  p.lib=[];for(let n=0;n<30;n++)put('Hill Giant',p,'lib');cast('Ad Nauseam');assert(p.hand.length>3&&p.life>0&&p.life===40-4*p.hand.length);
  p.lib=[];p.hand=[];p.ex=[];for(let n=0;n<4;n++)put('Forest',p,'lib');cast('Tainted Pact');assert.equal(p.hand.length,0);assert.equal(p.ex.length,2);
});
check('251: One with the Multiverse: one free spell in each of your turns, not the commander',()=>{
  put('One with the Multiverse');const h=put('Hill Giant',p,'hand'),c=put('Hill Giant',p,'cmd',{cmd:1});p.tax={};
  assert(E.canCast(p,h));assert(!E.canCast(p,c));E.cast(p,h,{pay:E.canCast(p,h)});flush();assert(!E.canCast(p,put('Hill Giant',p,'hand')));
  g.active=1;g.turns++;assert(!E.canCast(p,put('Shock',p,'hand')));
});
check('252: Torment of Hailfire repeats the choice X times',()=>{
  q.life=r.life=s4().life=40;put('Forest',q);cast('Torment of Hailfire',{x:4});assert.equal(q.life,28);assert.equal(q.bf.length,1);
  put('Hill Giant',r,'hand');const b=r.life;cast('Torment of Hailfire',{x:1});assert(r.hand.length===0||r.life===b-3);
});
check('242: the search of an emblem follows the rules about searching',()=>{
  const j=put('Garruk, Caller of Beasts',p,'bf',{loy:8});activate(p,j,ab(j,'emb'));flush();
  p.lib=[];put('Forest',p,'lib');put('Hill Giant',p,'lib');put('Opposition Agent',q);cast('Grizzly Bears');
  assert(!p.bf.some(i=>i.k==='Hill Giant'));assert.deepEqual(p.ex.map(i=>i.k),['Hill Giant']);
  q.bf=[];p.ex=[];p.lib=[];for(let n=0;n<4;n++)put('Forest',p,'lib');put('Hill Giant',p,'lib');put('Aven Mindcensor',q);cast('Grizzly Bears');
  assert(!p.bf.some(i=>i.k==='Hill Giant'));
  p.lib=[];put('Hill Giant',p,'lib');cast('Grizzly Bears');assert(p.bf.some(i=>i.k==='Hill Giant'));
});
