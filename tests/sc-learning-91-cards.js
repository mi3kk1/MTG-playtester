// Cards that use requests 91, 97 and 100 (mana, returning from the graveyard, graveyard events), with the merged card data.
// Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,tests=0;
function check(name,run,ai=true){
  E.newGame(['A','B','C','D'].map(name=>({name,ai,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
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


const lands=(n,k)=>{for(let j=0;j<n;j++)put(k)};
const inGy=i=>p.gy.some(x=>x.id===i.id),inHand=i=>p.hand.some(x=>x.id===i.id),inPlay=i=>p.bf.some(x=>x.id===i.id);
const upkeep=()=>{E.evp('u',p);flush()};

check('filter: one mana in, one of any color out',()=>{
  const spell=put('Counterspell',p,'hand');put('Prismatic Lens');put('Helionaut');
  lands(1,'Forest');assert(!E.canCast(p,spell),'one Forest is not enough for {U}{U}');
  lands(3,'Forest');assert(E.canCast(p,spell),'two filters turn two green mana into blue');
});
check('Sea Scryer: only blue',()=>{
  put('Sea Scryer');lands(1,'Forest');
  assert(E.canCast(p,put('Opt',p,'hand')));assert(!E.canCast(p,put('Lightning Bolt',p,'hand')));
});
check('Pyre Zombie, Master of Death and Gigapede trigger only in the graveyard',()=>{
  for(const k of ['Pyre Zombie','Master of Death','Gigapede']){
    const b=put(k);E.evp('u',p);assert.equal(onStack(k),0,k+' on the battlefield');p.bf.splice(p.bf.indexOf(b),1);
    const c=put(k,p,'gy');E.evp('u',p);assert.equal(onStack(k),1,k);g.stack=[];
    rule(c,'bre,h');assert(inHand(c),k);
  }
});
check('Deathless Knight: the first life gain only',()=>{
  const d=put('Deathless Knight',p,'gy');E.gain(p,1);flush();assert(inHand(d));
  const b=put('Deathless Knight');E.gain(p,1);flush();assert(inPlay(b));
});
check('Quakebringer in the graveyard needs a Giant',()=>{
  put('Quakebringer',p,'gy');const l=q.life;upkeep();assert.equal(q.life,l);
  put('Hill Giant');upkeep();assert.equal(q.life,l-2);
});
check('Quakebringer on the battlefield triggers once',()=>{
  put('Quakebringer');const l=q.life;upkeep();assert.equal(q.life,l-2);
});
check('Profane Memento: creature cards of opponents only',()=>{
  put('Profane Memento');const l=p.life;
  E.move(put('Grizzly Bears',q,'hand'),'gy');flush();assert.equal(p.life,l+1);
  E.move(put('Opt',q,'hand'),'gy');E.move(put('Grizzly Bears',p,'hand'),'gy');flush();assert.equal(p.life,l+1);
});
check('Vash draws once a turn',()=>{
  put('Vash, Freelance Archaeologist');const a=put('Opt',p,'gy'),b=put('Opt',p,'gy'),n=p.hand.length;
  E.move(a,'ex');flush();assert.equal(p.hand.length,n+1);E.move(b,'ex');flush();assert.equal(p.hand.length,n+1);
});
check('Yuma: Desert cards, not other lands',()=>{
  put('Yuma, Proud Protector');const n=p.bf.length;
  E.move(put('Forest',p,'hand'),'gy');flush();assert.equal(p.bf.length,n);
  E.move(put('Scattered Groves',p,'hand'),'gy');flush();assert.equal(p.bf.length,n);
  E.move(put('Ramunap Ruins',p,'hand'),'gy');flush();assert.equal(p.bf.length,n+1);
});
check('Leyline of the Void exiles cards of opponents',()=>{
  put('Leyline of the Void');const a=put('Opt',q,'hand'),b=put('Opt',p,'hand');
  E.move(a,'gy');E.move(b,'gy');flush();
  assert(q.ex.some(i=>i.id===a.id));assert(inGy(b));
});
check('Along the Crooked Way: a Goblin Army when a creature card leaves the graveyard',()=>{
  put('Along the Crooked Way');const c=put('Grizzly Bears',p,'gy');E.move(c,'ex');flush();
  const army=p.bf.filter(i=>E.fit(i,'Army',p));assert.equal(army.length,1);assert(E.fit(army[0],'Goblin',p));assert.equal(E.pow(army[0]),1);
});
check('Generator Servant: haste for the creature its mana paid for',()=>{
  put('Generator Servant');const h=put('Manakin',p,'hand');pay(h);flush();
  const b=p.bf.find(i=>E.card(i).n==='Manakin');assert(b);assert(E.has(b,'H'));assert(!p.bf.some(i=>E.card(i).n==='Generator Servant'),'sacrificed');
});
check('Gilanra draws for a spell with mana value 6',()=>{
  put('Gilanra, Caller of Wirewood');lands(5,'Forest');const n=p.hand.length;
  pay(put('Craw Wurm',p,'hand'));flush();assert.equal(p.hand.length,n+1);
});
check('Lapis Orb: no scry for a spell that is no Dragon',()=>{
  put('Lapis Orb of Dragonkind');pay(put('Opt',p,'hand'));assert.equal(onStack('Lapis Orb of Dragonkind'),0);
});
check('Hall of Oracles: only after an instant or sorcery',()=>{
  const h=put('Hall of Oracles');put('Grizzly Bears');
  const can=()=>E.cond(E.card(h).fx.find(f=>f.op==='P').cnd,p,h);
  assert(!can(),'no spell yet');put('Island');pay(put('Opt',p,'hand'));flush();assert(can());
});
check('returns from the graveyard fire on the real events',()=>{
  const fires=(k,f)=>{const c=put(k,p,'gy');g.stack=[];f();assert.equal(onStack(k),1,k);g.stack=[];p.gy.splice(p.gy.indexOf(c),1)};
  fires('Curious Cadaver',()=>{put('Island');put('Island');const c=put('Tireless Tracker');rule(c,'e:O,1,33,Y');E.sba();const clue=p.bf.find(i=>E.fit(i,'Clue',p));assert(clue);rule(clue,'a:ss')});
  fires('Blood Operative',()=>{put('Island',p,'lib');rule(put('Island'),'S:v,1')});
  fires('Masked Admirers',()=>{lands(2,'Forest');pay(put('Grizzly Bears',p,'hand'))});
  fires('Aurora Eidolon',()=>{lands(2,'Forest');lands(2,'Plains');pay(put('Watchwolf',p,'hand'))});
  fires('Reach of Branches',()=>{const f=put('Forest',p,'hand');E.move(f,'bf');E.etb(p.bf.at(-1))});
  fires('Old One Eye',()=>{E.evp('f1',p)});
});
// a person decides about optional returns
check('person: Pyre Zombie waits for the decision',()=>{
  const z=put('Pyre Zombie',p,'gy');lands(3,'Swamp');E.evp('u',p);for(let n=0;g.stack.length&&n<9;n++)E.resolve();
  assert(inGy(z));assert(p.tr.some(t=>t.f.op==='bre'&&t.f.price==='1BB|'));
},false);
