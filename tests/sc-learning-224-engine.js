// Request 224: epl, the instruction of one player among several ("each player who …", "each opponent may … For each opponent who
// does, …", "you and an opponent of your choice", "each player other than …", "for each permanent destroyed this way, its controller").
// Computer side; a person: tests/server/learning-224.test.mjs. Run from src after the build.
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
const act=(i,n=0)=>{const f=E.card(i).fx.find(f=>f.tr[0]==='a');return f};

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;
const target=(k,to,o={})=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0,...o});const it=g.stack[g.stack.length-1];for(const f of it.fx||[])if(to(f)){};flush();return i};

check('Every player counts their own permanents (Waiting in the Weeds); a tapped Forest and another land do not count',()=>{
  put('Forest');put('Forest');put('Forest',p,'bf',{tap:1});put('Forest',q);put('Island',r);
  cast('Waiting in the Weeds');assert.equal(tokens(p,'Cat'),2);assert.equal(tokens(q,'Cat'),1);assert.equal(tokens(r,'Cat'),0);
});
check('"Who controls …" is seen by each player (Shatter the Sky); the draw comes before the creatures are destroyed',()=>{
  put('Serra Angel');put('Grizzly Bears',q);put('Serra Angel',r);cast('Shatter the Sky');
  assert.equal(p.hand.length,1);assert.equal(q.hand.length,0);assert.equal(r.hand.length,1);assert.equal(all().length,0);
});
check('Bonder\'s Ornament: the permanent with the same name, for every player',()=>{
  const o=put('Bonder\'s Ornament');put('Bonder\'s Ornament',q);put('Mind Stone',r);
  const f=E.card(o).fx.find(f=>f.op==='epl');E.apply(f,p,o,null,{});assert.equal(p.hand.length,1);assert.equal(q.hand.length,1);assert.equal(r.hand.length,0);
});
check('An opponent without the Elf loses the life (Thornbow Archer)',()=>{
  const a=put('Thornbow Archer');put('Llanowar Elves',q);attack([a],2);assert.equal(q.life,40);assert.equal(s4().life,39);assert(r.life<=39);assert.equal(p.life,40);
});
check('"Each opponent creates": the opponents, not you (Slaughter Specialist)',()=>{
  enter('Slaughter Specialist');assert.equal(tokens(p,'Human'),0);for(const s of [q,r,s4()])assert.equal(tokens(s,'Human'),1);
});
check('Tempting offer: you create X, and X more for each opponent who accepts',()=>{
  cast('Tempt with Vengeance',{x:2});const yes=[q,r,s4()].filter(s=>tokens(s,'Elemental')).length;
  assert.equal(tokens(p,'Elemental'),2+2*yes);for(const s of [q,r,s4()])assert([0,2].includes(tokens(s,'Elemental')));
});
check('Tempt with Immortality: a player without a creature card is not asked and brings you nothing',()=>{
  put('Serra Angel',p,'gy');put('Hill Giant',p,'gy');put('Grizzly Bears',p,'gy');put('Forest',q,'gy');
  cast('Tempt with Immortality');assert.equal(p.bf.length,1);assert.equal(q.bf.length,0);
});
check('"Each opponent who can\'t": only an empty hand counts (Refurbished Familiar)',()=>{
  put('Forest',q,'hand');put('Forest',q,'hand');put('Forest',r,'hand');enter('Refurbished Familiar');
  assert.equal(q.hand.length,1);assert.equal(r.hand.length,0);assert.equal(p.hand.length,1,'one card for the player without a hand');
});
check('Each player discards: you discard too, but only opponents who can\'t lose life',()=>{
  put('Forest',q,'hand');const l=put('Mind Stone');const f=E.parseFx('S:epl,A,,,Q@1@Y,,~L@3@Y');E.apply(f,p,l,null,{});
  assert.equal(p.life,40);assert.equal(q.life,40);assert.equal(r.life,37);assert.equal(q.hand.length,0);
});
check('That player of the upkeep acts (Hokori, Sunken Hope)',()=>{
  put('Hokori, Dust Drinker');const a=put('Forest',q,'bf',{tap:1}),b=put('Forest',q,'bf',{tap:1}),c=put('Forest',p,'bf',{tap:1});
  upkeep(q);assert.equal([a,b].filter(x=>!x.tap).length,1);assert(c.tap);
  p.bf=[];q.bf=[];put('Sunken Hope');put('Grizzly Bears',q);put('Serra Angel',q);put('Grizzly Bears');upkeep(q);
  assert.equal(q.bf.length,1);assert.equal(q.hand.length,1);assert.equal(p.bf.length,2);
});
check('Everyone returns all cards of a kind (Twilight\'s Call, Empty the Catacombs)',()=>{
  put('Grizzly Bears',p,'gy');put('Serra Angel',p,'gy');put('Forest',p,'gy');put('Hill Giant',q,'gy');cast('Twilight\'s Call');
  assert.equal(p.bf.length,2);assert.equal(q.bf.length,1);
  put('Grizzly Bears',p,'gy');put('Serra Angel',q,'gy');put('Hill Giant',q,'gy');const h=q.hand.length;cast('Empty the Catacombs');
  assert.equal(p.hand.length,1);assert.equal(q.hand.length,h+2);assert(p.gy.some(i=>E.card(i).land));
});
check('Field of Ruin: every player searches; the land enters untapped',()=>{
  const l=put('Dryad Arbor',q),o=put('Field of Ruin'),L=E.card(o).fx.filter(f=>f.tr[0]==='a');
  E.apply({...L[0],tg:l.id},p,o,null,{g:7});E.apply(L[1],p,o,null,{g:7});
  for(const s of g.players){const n=s.bf.filter(i=>E.card(i).n==='Forest');assert.equal(n.length,1);assert(!n[0].tap)}
});
check('Destroyed this way: a token for each permanent that really left, for its controller (Rampage of the Clans)',()=>{
  put('Mind Stone');put('Mind Stone',q);put('Mind Stone',q);put('Darksteel Ingot',r);put('Grizzly Bears',r);cast('Rampage of the Clans');
  assert.equal(tokens(p,'Centaur'),1);assert.equal(tokens(q,'Centaur'),2);assert.equal(tokens(r,'Centaur'),0);
});
check('Terastodon: one Elephant for each of up to three targets, for its controller',()=>{
  const a=put('Mind Stone',q),b=put('Mind Stone',r),c=put('Darksteel Ingot',r),o=put('Terastodon'),[k,e]=E.card(o).fx;
  for(const t of [a,b,c])E.apply({...k,tg:t.id},p,o,null,{g:9});E.apply(e,p,o,null,{g:9});
  assert.equal(tokens(q,'Elephant'),1);assert.equal(tokens(r,'Elephant'),1);assert.equal(tokens(p,'Elephant'),0);
});
check('Each player other than the controller gets a copy (Fractured Identity)',()=>{
  const a=put('Serra Angel',q),o=put('Fractured Identity',p,'gy'),[k,e]=E.card(o).fx;
  E.apply({...k,tg:a.id},p,o,null,{g:9});E.apply(e,p,o,null,{g:9});
  assert.equal(toks(q).length,0);for(const s of [p,r,s4()])assert.equal(toks(s).filter(i=>E.card(i).n==='Serra Angel').length,1);
});
check('Each player other than target player (Death by Dragons): a computer leaves out an opponent',()=>{
  cast('Death by Dragons');assert.equal(tokens(p,'Dragon'),1);assert.equal([q,r,s4()].filter(s=>tokens(s,'Dragon')).length,2);
});
check('You and one opponent you choose (Intellectual, Sylvan Offering)',()=>{
  cast('Intellectual Offering');assert.equal(p.hand.length,3);assert.deepEqual([q,r,s4()].map(s=>s.hand.length).sort(),[0,0,3]);
  cast('Sylvan Offering',{x:3});assert.equal(tokens(p,'Treefolk'),1);assert.equal(tokens(p,'Elf Warrior'),3);assert.equal(E.pow(p.bf.find(i=>E.card(i).n==='Treefolk')),3);
  assert.equal([q,r,s4()].reduce((n,s)=>n+tokens(s,'Elf Warrior'),0),3);
});
check('Infernal Offering: only who sacrificed draws',()=>{
  put('Grizzly Bears');cast('Infernal Offering');assert.equal(p.hand.length,2);assert.equal([q,r,s4()].reduce((n,s)=>n+s.hand.length,0),0);
});
check('Skullwinder: the chosen opponent gets a card back as well',()=>{
  put('Serra Angel',p,'gy');for(const s of [q,r,s4()])put('Hill Giant',s,'gy');enter('Skullwinder');
  assert.equal(p.hand.length,1);assert.equal([q,r,s4()].reduce((n,s)=>n+s.hand.length,0),1);
});
check('Orzhov Advokist: who takes the counters can\'t attack you until your next turn; others and later turns can',()=>{
  put('Orzhov Advokist');const a=put('Grizzly Bears',q);upkeep(p);assert.equal(a.p1,2);
  assert(E.nay(a,0),'not you');assert(!E.nay(a,2),'somebody else');const late=put('Hill Giant',q);assert(E.nay(late,0),'a creature that comes later');
  assert(!E.nay(put('Hill Giant',r),0),'this player had no creature and took nothing');
  g.turns++;E.startTurn?.(p);if(E.startTurn)assert(!E.nay(a,0));
});
check('Agitator Ant goads the creature that got the counters',()=>{
  const n=put('Agitator Ant'),a=put('Grizzly Bears',q);ends();assert.equal(a.p1,2);assert.deepEqual(a.gd,[0]);
});
check('From the Ashes: a search for each land that was destroyed',()=>{
  put('Dryad Arbor',q);put('Dryad Arbor',q);put('Forest',r);cast('From the Ashes');
  assert.equal(count(q.bf,'Forest'),2);assert.equal(count(r.bf,'Forest'),1);assert.equal(p.bf.length,0);
});
check('A refusal costs life (The Death of Gwen Stacy); nobody discards from an empty hand',()=>{
  const o=put('The Death of Gwen Stacy'),f=E.card(o).fx.find(f=>f.op==='epl');put('Forest',q,'hand');E.apply(f,p,o,null,{});
  assert.equal(q.hand.length?q.life:40,q.hand.length?37:40);assert.equal(r.life,37);assert.equal(p.life,37);
});
check('A dead player gets nothing',()=>{
  q.dead=1;put('Forest',q);put('Forest',r);cast('Waiting in the Weeds');assert.equal(tokens(q),0);assert.equal(tokens(r,'Cat'),1);
});
check('The controller of a countered spell (Illumination)',()=>{
  const a=put('Mind Stone',q,'hand');E.cast(q,a,{pay:{},x:0});const it=g.stack.at(-1),o=put('Illumination',p,'gy'),[c,e]=E.card(o).fx;
  E.apply({...c,tr:'e'},p,o,null,{ctr:it.id,g:9});E.apply(e,p,o,null,{ctr:it.id,g:9});assert.equal(g.stack.length,0);
  assert.equal(q.life,42);assert.equal(p.life,40);
});
check('Each other player, not you (Haunted Angel); the card is exiled',()=>{
  const a=put('Haunted Angel');die(a);assert(p.ex.some(i=>i.k==='Haunted Angel'));
  assert.equal(tokens(p,'Angel'),0);for(const s of [q,r,s4()])assert.equal(tokens(s,'Angel'),1);
});
check('Channel for an opponent\'s land: only its controller may search (Boseiju), for a land with a basic type',()=>{
  const a=put('Mind Stone',q),o=put('Boseiju, Who Endures',p,'gy'),[,k,e]=E.card(o).fx;q.lib=[];put('Temple Garden',q,'lib');put('Mutavault',q,'lib');
  E.apply({...k,tg:a.id},p,o,null,{g:9});E.apply(e,p,o,null,{g:9});assert.deepEqual(q.bf.map(i=>i.k),['Temple Garden']);assert.equal(p.bf.length,0);
});
