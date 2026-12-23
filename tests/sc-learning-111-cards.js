// Cards read with the engine functions of requests 111, 112, 114, 116 and 119, with the merged card data. Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run,ai=true){
  E.newGame(['A','B','C','D'].map(name=>({name,ai,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],tr:[],pool:{}});
  [p,q,r]=g.players;g.at=1;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k)&&!E.find(k).un,k+' is automatic');
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<30;n++)E.resolve();assert.equal(g.stack.length,0)};
const lands=(k,n,seat=p)=>{for(let j=0;j<n;j++)put(k,seat)};
const on=i=>!!E.byId(i.id);
const swing=(who,i,def)=>{g.cb=null;g.active=who.i;E.declare(who,[{id:i.id,def:def.i}]);flush()};
const use=(i,n=0)=>{const a=E.abils(i)[n],y=E.abil(p,i,a);assert(y,E.card(i).n+' can be used');E.payAbil(p,i,y);E.queue(p,i,E.abils(i).filter(f=>f.tr===a.tr));flush()};

check('Grimgrin does not untap by itself, a sacrifice untaps it and adds a counter',()=>{
  const i=put('Grimgrin, Corpse-Born',p,'bf',{tap:1});put('Grizzly Bears');assert(E.has(i,'e')&&E.has(i,'t'));
  use(i);assert(!E.byId(i.id).tap);assert.equal(E.byId(i.id).p1,1);assert.equal(p.gy.length,1);
});
check('Grimgrin destroys only a creature of the attacked player and gets one counter',()=>{
  const i=put('Grimgrin, Corpse-Born'),a=put('Grizzly Bears',q),b=put('Colossal Dreadmaw',r);
  swing(p,i,q);assert(!on(a)&&on(b));assert.equal(E.byId(i.id).p1,1);
});
check('Grimgrin still gets the counter when the attacked player has no creature',()=>{
  const i=put('Grimgrin, Corpse-Born'),b=put('Colossal Dreadmaw',r);
  swing(p,i,q);assert(on(b));assert.equal(E.byId(i.id).p1||0,1);
});
check('cards whose data lacks a working part ask',()=>{
  // no event for "at the beginning of combat on each opponent's turn"; extra costs of cycling are not paid
  // a token for the controller of the entering land would go to the owner of the enchantment
  for(const k of ['Seed the Land','Sentinel of the Eternal Watch','Jyoti, Moag Ancient','Timin, Youthful Geist','Edge of Autumn','Street Wraith'])assert(E.find(k).un,k);
});
check('Queen Mother Ramonda: small creatures only, and only for the monarch',()=>{
  put('Queen Mother Ramonda');const s=put('Grizzly Bears',q),b=put('Colossal Dreadmaw',q);
  g.mon=p.i;assert(E.nay(s,p.i)&&!E.nay(b,p.i)&&!E.nay(s,r.i));
  g.mon=q.i;assert(!E.nay(s,p.i));
});
check('Distracting Geist: the Aura taps a creature of the attacked player only',()=>{
  const h=put('Grizzly Bears'),x=put('Distracting Geist',p,'bf',{f:1,at:h.id}),a=put('Grizzly Bears',q),b=put('Colossal Dreadmaw',r);
  assert.equal(E.card(x).n,'Clever Distraction');swing(p,h,q);assert(E.byId(a.id).tap&&!E.byId(b.id).tap);
});
check('Prison Term moves to a creature that an opponent gets, not to its own',()=>{
  const a=put('Grizzly Bears',q),t=put('Prison Term',p,'bf',{at:a.id});
  const own=put('Colossal Dreadmaw');E.etb(own);flush();assert.equal(E.byId(t.id).at,a.id);
  const n=put('Colossal Dreadmaw',q);E.etb(n);flush();assert.equal(E.byId(t.id).at,n.id);
});
check('Allied Assault counts the party, not the creatures',()=>{
  const a=put('Grizzly Bears'),b=put('Grizzly Bears');put('Soul Warden');
  const f=E.find('Allied Assault').fx[0],s=put('Allied Assault',p,'gy');E.apply({...f,tgs:[a.id,b.id],tg:a.id},p,s,undefined,{});
  assert.deepEqual([a,b].map(E.pow),[3,3]);
});
check('Lord of Atlantis: other Merfolk of every player, not itself',()=>{
  const i=put('Lord of Atlantis'),a=put('Merfolk of the Pearl Trident'),b=put('Merfolk of the Pearl Trident',q),c=put('Grizzly Bears');
  assert.deepEqual([i,a,b,c].map(E.pow),[2,2,2,2]);assert(E.has(a,'w')&&E.has(b,'w')&&!E.has(i,'w')&&!E.has(c,'w'));
});
check('Eladamri: forestwalk and shroud for other Elves',()=>{
  const i=put('Eladamri, Lord of Leaves'),a=put('Llanowar Elves',q);assert(E.has(a,'K')&&E.has(a,'X')&&!E.has(i,'X'));
});
check('attack limits look at the defending player',()=>{
  for(const [k,x] of [['Lurking Green Dragon','Storm Crow'],['Whimwader','Storm Crow'],['Ronom Serpent','Snow-Covered Island']]){
    for(const z of g.players)z.bf=[];
    const i=put(k);if(k==='Ronom Serpent')put('Snow-Covered Island');put(x,q);put('Grizzly Bears',r);
    assert(E.canAtk(i),k);swing(p,i,q);assert(E.G.cb===null||on(i));
    q.bf=[];g.cb=null;i.tap=0;assert(!E.canAtk(i),k+' without it');
  }
});
check('Arctic Foxes: power 2 cannot block while the attacked player has a snow land',()=>{
  const i=put('Arctic Foxes'),b=put('Grizzly Bears',q),s=put('Merfolk of the Pearl Trident',q);
  g.cb={atks:[{id:i.id,def:q.i}],bl:{}};assert(E.canBlock(b,i));put('Snow-Covered Island',q);assert(!E.canBlock(b,i));assert(E.canBlock(s,i));
});
check('Gutter Skulker and its Aura: unblockable only when attacking alone',()=>{
  const i=put('Gutter Skulker'),b=put('Grizzly Bears',q),o=put('Colossal Dreadmaw'),h=put('Grizzly Bears');put('Gutter Skulker',p,'bf',{f:1,at:h.id});
  g.cb={atks:[{id:i.id,def:q.i}],bl:{}};assert(!E.canBlock(b,i));
  g.cb={atks:[{id:h.id,def:q.i}],bl:{}};assert(!E.canBlock(b,h));
  g.cb={atks:[{id:i.id,def:q.i},{id:h.id,def:q.i}],bl:{}};assert(E.canBlock(b,i)&&E.canBlock(b,h));
});
check('Spire Serpent: metalcraft',()=>{
  const i=put('Spire Serpent');lands('Sol Ring',2);assert.equal(E.pow(i),3);assert(!E.canAtk(i));
  put('Sol Ring');assert.equal(E.pow(i),5);assert(E.canAtk(i));
});
check('Iridescent Angel: no coloured creature can block it, a colourless one can',()=>{
  const i=put('Iridescent Angel'),b=put('Storm Crow',q),c=put('Ornithopter',q);assert(!E.canBlock(b,i));assert(E.canBlock(c,i));
});
check('Devoted Grafkeeper: a spell from the graveyard taps, one from hand does not',()=>{
  const f=E.find('Devoted Grafkeeper').fx.find(f=>f.tr==='c'),s=put('Devoted Grafkeeper');
  assert.equal(E.cond(f.cnd,p,s,{fz:'gy'}),true);assert.equal(E.cond(f.cnd,p,s,{fz:'hand'}),false);
});
check('Latulla’s Orders: only an artifact of the damaged player',()=>{
  const h=put('Grizzly Bears'),a=put('Gilded Lotus',q),b=put('Gilded Lotus',r);put("Latulla's Orders",p,'bf',{at:h.id});
  g.active=0;E.declare(p,[{id:h.id,def:q.i}]);flush();E.combatDmg([2],true);flush();assert(!on(a)&&on(b));
});
console.log(tests+' tests ok');
