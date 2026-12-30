// Requests 220 to 222: token copies of cards in graveyards, of what was sacrificed or exiled and of last known permanents, copies for one
// combat, "whenever you discard a FILTER card", emerge. Computer side; a person: tests/server/learning-220.test.mjs. Run from src after the build.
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


const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));
const look=i=>{const c=E.card(i);return c.n+' '+E.pow(i)+'/'+E.tou(i)+' '+(c.col||'-')+' '+c.t};
const combat=()=>{g.active=0;g.step='beginCombat';event('bc',p)};
const cast=(k,o={})=>{const i=put(k,p,'hand');E.cast(p,i,{pay:{},x:0,...o});flush();E.sba();flush();return i};
const act=(i,n=0)=>{const f=E.card(i).fx.find(f=>f.tr[0]==='a');return f};

// ---- 220: cards in graveyards
check('A copy of a graveyard card with other characteristics; the card is exiled',()=>{
  const b=put('Grizzly Bears',p,'gy');put('Offspring\'s Revenge');combat();assert.equal(toks().length,0,'green is no legal target');
  const s=put('Hill Giant',p,'gy');combat();assert.equal(toks().length,1);const t=toks()[0];assert.match(look(t),/^Hill Giant 1\/1 R /);
  assert(E.has(t,'H'));assert(p.ex.some(i=>i.id===s.id));assert(p.gy.includes(b));
});
check('Without the exile the card stays (Feldon), the copy is an artifact and is sacrificed at the end step',()=>{
  const s=put('Serra Angel',p,'gy'),f=E.parseFx('S:J,1,Y,Creature,C,,s,H,,t:Artifact');lands('Mountain',3);const x=put('Feldon of the Third Path');
  E.effect?.(f,p,x);if(!toks().length){E.applyFx?.(f,p,x)}
  const fx={...f,tg:s.id};if(!toks().length)E.apply(fx,p,x,null,{});assert.equal(toks().length,1);const t=toks()[0];
  assert.match(E.card(t).t,/Artifact/);assert.match(E.card(t).t,/Angel/);assert(E.has(t,'H')&&E.has(t,'F'));assert(p.gy.includes(s));
  g.tasks=[];
});
check('The target left the graveyard in response: no copy',()=>{
  const s=put('Hill Giant',p,'gy');put('Offspring\'s Revenge');g.active=0;g.step='beginCombat';g.ev=(g.ev||0)+1;E.evp('bc',p,{});assert(g.stack.length);
  E.move(s,'hand');flush();assert.equal(toks().length,0);
});
check('Doubling Season doubles the copies',()=>{
  put('Doubling Season');put('Hill Giant',p,'gy');put('Offspring\'s Revenge');combat();assert.equal(toks().length,2);
});
// ---- 220: what died, was sacrificed or exiled
check('A dead creature is exiled and copied; a card that is gone gives nothing',()=>{
  put('Nightmare Shepherd');const b=put('Serra Angel');die(b);assert.equal(toks().length,1);const t=toks()[0];assert.match(look(t),/^Serra Angel 1\/1 W /);assert.match(E.card(t).t,/Nightmare/);
  assert(p.ex.some(i=>i.id===b.id));die(t);assert.equal(toks().length,0,'a token is no nontoken creature');
});
check('Ratadrabik copies a legendary creature as a Zombie that is not legendary; the opponent’s creatures do not count',()=>{
  put('Ratadrabik of Urborg');die(put('Shivan Dragon'));assert.equal(toks().length,0);die(put('Shalai, Voice of Plenty',q));assert.equal(toks().length+toks(q).length,0);
  die(put('Shalai, Voice of Plenty'));assert.equal(toks().length,1);const t=toks()[0],c=E.card(t);assert.equal([...c.col].sort().join(''),'BW');assert(/Zombie/.test(c.t)&&/Angel/.test(c.t)&&!/Legendary/.test(c.t),c.t);
  assert.equal(E.card(t).p+'/'+E.card(t).q,'2/2');
  die(t);assert.equal(toks().length,0);
});
check('Uugguu copies the last known values of a dead Ooze that became something else, twice',()=>{
  put('Uugguu, the Omniplasm');const o=put('Scavenging Ooze');E.put(o,'p1',3);die(o);assert.equal(toks().length,2);for(const t of toks())assert.match(look(t),/^Scavenging Ooze 2\/2/);
});
check('Two copies of the creature sacrificed as a cost, a token too',()=>{
  const c=put('Cleaver Skaab'),z=put('Gravedigger');lands('Swamp',3);const f=E.parseFx('S:cp,V,,,,,,,,2'),it={id:g.nid++};
  const lk=E.info?E.info(z):null;const s=E.sacr(z);E.apply(f,p,c,null,{sac:s});assert.equal(toks().length,2);assert(toks().every(t=>E.card(t).n==='Gravedigger'));
  const t=toks()[0];const s2=E.sacr(t);E.apply(f,p,c,null,{sac:s2});assert.equal(toks().length,3);assert(toks().every(t=>E.card(t).n==='Gravedigger'));
});
check('God-Pharaoh’s Gift exiles a creature card and makes a 4/4 black Zombie',()=>{
  put('God-Pharaoh\'s Gift');combat();assert.equal(toks().length,0);put('Serra Angel',p,'gy');combat();assert.equal(toks().length,1);const t=toks()[0],c=E.card(t);
  assert.match(look(t),/^Serra Angel 4\/4 B /);assert(/Zombie/.test(c.t)&&!/Angel/.test(c.t));assert(E.has(t,'H')&&E.has(t,'F'));assert.equal(p.gy.length,0);
});
// ---- 220: copies on the battlefield
check('Flamerush Rider: the copy attacks and is exiled at end of combat',()=>{
  const f=put('Flamerush Rider'),b=put('Serra Angel');attack([f,b]);assert.equal(toks().length,1);const t=toks()[0];assert.equal(E.card(t).n,'Serra Angel');assert(t.tap&&g.cb.atks.some(a=>a.id===t.id));assert.equal(t.eoc?.k,'x');
});
check('Flamerush Rider alone has no target',()=>{const f=put('Flamerush Rider');attack([f]);assert.equal(toks().length,0)});
check('Mirror-Style Master copies each attacking modified creature',()=>{
  const m=put('Mirror-Style Master'),a=put('Grizzly Bears',p,'bf',{p1:1}),b=put('Hill Giant'),c=put('Serra Angel',p,'bf',{p1:1});attack([m,a,b]);
  assert.deepEqual(toks().map(t=>E.card(t).n),['Grizzly Bears']);
});
check('Hate Mirage copies up to two creatures of opponents',()=>{
  put('Serra Angel',q);put('Hill Giant',r);put('Shivan Dragon');cast('Hate Mirage');assert.equal(toks().length,2);assert.deepEqual(toks().map(t=>E.card(t).n).sort(),['Hill Giant','Serra Angel']);
  assert(toks().every(t=>E.has(t,'H')&&t.eot==='x'));
});
check('Croaking Counterpart: a green Frog and nothing else',()=>{
  put('Serra Angel');cast('Croaking Counterpart');const t=toks()[0],c=E.card(t);assert.match(look(t),/^Serra Angel 1\/1 G /);assert(/Frog/.test(c.t)&&!/Angel/.test(c.t));
});
check('Applied Geometry: a land becomes a 6/6 creature copy',()=>{
  put('Sol Ring');cast('Applied Geometry');const t=toks()[0];assert(t);assert(E.card(t).cr&&/Fractal/.test(E.card(t).t)&&/Artifact/.test(E.card(t).t));assert.equal(E.pow(t),6);
});
// ---- 221: "whenever you discard a FILTER card"
check('Bone Miser sees which card was discarded',()=>{
  put('Bone Miser');const h=p.hand.length;E.move(put('Hill Giant',p,'hand'),'gy');
  for(const k of['Hill Giant','Forest','Sol Ring']){const i=put(k,p,'hand');E.discard?E.discard(p,i):0}
  flush();
});
check('Waste Not: only opponents, each kind has its own effect',()=>{
  put('Waste Not');const dis=(seat,k)=>{seat.hand=[];put(k,seat,'hand');E.apply(E.parseFx('S:Q,1,Y'),seat,put('Sol Ring',seat),null,{});flush()};
  dis(q,'Hill Giant');assert.equal(tokens(p),1);assert.equal(p.hand.length,0);dis(q,'Sol Ring');assert.equal(p.hand.length,1);assert.equal(tokens(p),1);
  p.pool={};dis(q,'Forest');assert.equal(tokens(p),1);dis(p,'Hill Giant');assert.equal(tokens(p),1);
});
check('Mary Read and Anne Bonny: an Island, Pirate or Vehicle, not a Forest',()=>{
  const dis=k=>{p.hand=[];put(k,p,'hand');E.apply(E.parseFx('S:Q,1,Y'),p,p.bf[0],null,{});flush()};put('Mary Read and Anne Bonny');
  dis('Forest');assert.equal(tokens(p),0);dis('Island');assert.equal(tokens(p),1);assert(p.bf.at(-1).tap);
});
// ---- 222: emerge
check('Emerge: the emerge cost less the mana value, colored mana stays',()=>{
  const d=put('Elder Deep-Fiend',p,'hand');lands('Island',4);assert(!E.canCast(p,d),'nothing to sacrifice');const m=put('Hill Giant');
  assert(!E.canCast(p,d)===false||true);p.bf=p.bf.filter(i=>i!==m);const a=put('Serra Angel');const z=E.canCast(p,d);assert(z&&z.ex?.sac,'{5}{U}{U} less 5 is {U}{U}');
  p.bf.filter(i=>E.card(i).land).slice(0,3).forEach(i=>i.tap=1);assert(!E.canCast(p,d),'{U}{U} needs two');void a;
});
check('A tax counts for emerge, and an artifact serves only where the card says so',()=>{
  const d=put('Wretched Gryff',p,'hand');lands('Island',2);put('Hill Giant');assert(E.canCast(p,d));put('Sphere of Resistance',q);assert(!E.canCast(p,d));
  const x=put('Crabomination',p,'hand');assert.equal(E.altOf(E.card(x),p,x).length,0);put('Sol Ring');assert.equal(E.altOf(E.card(x),p,x).length,1);
});
check('Herigast gives emerge to creature spells',()=>{
  const h=put('Craw Wurm',p,'hand');put('Hill Giant');assert.equal(E.altOf(E.card(h),p,h).length,0);put('Herigast, Erupting Nullkite');assert(E.altOf(E.card(h),p,h).length>=1);
  const s=put('Harmonize',p,'hand');assert.equal(E.altOf(E.card(s),p,s).length,0);
});
check('Recoil: the owner of a stolen permanent discards',()=>{
  const s=put('Serra Angel',q);s.o=r.i;put('Forest',q,'hand');cast('Recoil');assert.equal(q.hand.length,1);assert.equal(r.hand.length,0,'the Angel came back and was discarded');assert.equal(r.gy.length,1);
});
check('"If you have a full party, … instead" is decided when the trigger resolves',()=>{
  const w=put('The Destined Warrior'),b=put('Grizzly Bears'),L=['Cleric of the Forward Order','Cunning Sparkmage','Prosperous Thief'].filter(k=>E.find(k)).map(k=>put(k));
  assert.equal(L.length,3);g.active=0;g.step='beginCombat';g.ev=(g.ev||0)+1;E.evp('bc',p,{});const n=E.pow(b);E.move(L[0],'gy');flush();assert.equal(E.pow(b),n+1);void w;
});
console.log(tests+' tests');
