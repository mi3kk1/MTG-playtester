// Requests 280 to 285: draw, then discard as one question, what an Aura or Equipment makes of its permanent, Equip for some creatures only,
// planeswalkers and artifacts that become creatures, losing the game, "Then if". A person: tests/server/learning-280.test.mjs. Run from src after the build.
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

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

const s4=()=>g.players[3];
const count=(L,n)=>L.filter(i=>E.card(i).n===n).length;

const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

const own=(seat,n)=>count(seat.bf,n);
const stack=(k,seat,x)=>{const i=put(k,seat,'hand');full(seat);E.cast(seat,i,{pay:{},x:x??0});return g.stack.at(-1)};
const passes=(seat=p)=>(seat.em||[]).length;
const cleanup=()=>{E.cleanup();E.sba()};
const pl=(c,x=0)=>E.planPay(p,E.parseCost(c),x);
check('a Zendikon makes the land a creature that still taps for mana, and gives it back',()=>{
  const l=put('Swamp'),a=put('Corrupted Zendikon',p,'hand');full(p);E.cast(p,a,{pay:{},x:0,at:l.id});flush();
  const z=p.bf.find(i=>i.k==='Corrupted Zendikon');assert.equal(z.at,l.id);
  const c=E.card(l);assert.ok(c.cr&&c.land);assert.equal(c.t,'Basic Land Swamp Creature Ooze');assert.equal(c.col,'B');assert.equal(E.pow(l),3);assert.equal(E.tou(l),3);
  p.pool={};assert.ok(E.planPay(p,E.parseCost('B')));
  l.dmg=3;E.sba();flush();assert.equal(zone(l),'hand');assert.equal(zone(z),'gy');
});
check('without the Aura it is a land again',()=>{
  const l=put('Forest'),z=put('Vastwood Zendikon',p,'bf',{at:l.id});E.sba();assert.equal(E.pow(l),6);l.dmg=2;
  E.move(z,'gy');E.sba();assert.ok(!E.card(l).cr);assert.equal(zone(l),'bf');assert.equal(l.wear,undefined);
});
check('colors and types: added, replaced, base values under counters and bonuses',()=>{
  const b=put('Grizzly Bears'),s=put('Angelic Armaments',p,'bf',{at:b.id});E.sba();
  assert.equal(E.card(b).col.split('').sort().join(''),'GW');assert.ok(/Bear Angel/.test(E.card(b).t));assert.equal(E.pow(b),4);
  const d=put('Grizzly Bears'),e=put('Eye of Nidhogg',q,'bf',{at:d.id});d.p1=1;E.sba();
  assert.equal(E.card(d).col,'B');assert.ok(!/Bear/.test(E.card(d).t)&&/Dragon/.test(E.card(d).t));assert.equal(E.pow(d),5);assert.equal(E.tou(d),3);assert.ok(E.has(d,'F'));assert.ok(s&&e);
});
check('the later of two base values counts',()=>{
  const b=put('Grizzly Bears'),o=put('Octopus Umbra',p,'hand'),i=put('Illusory Wrappings',q,'hand');
  const x=E.move(o,'bf',{c:0});E.attach(x,b);assert.equal(E.pow(b),8);const y=E.move(i,'bf',{c:1});E.attach(y,b);assert.equal(E.pow(b),0);assert.equal(E.tou(b),2);
  E.move(y,'gy');E.sba();assert.equal(E.pow(b),8);
});
check('Ensoul Artifact on an artifact creature and on a Sol Ring; the ring stays an artifact',()=>{
  const r1=put('Sol Ring'),z=put('Ensoul Artifact',p,'bf',{at:r1.id});E.sba();assert.ok(E.card(r1).cr);assert.ok(/Artifact/.test(E.card(r1).t));assert.equal(E.pow(r1),5);assert.ok(z.at);
  put('Doom Blade',q,'hand');E.strike(r1,'d',q,{});E.sba();assert.equal(zone(r1),'gy');assert.equal(zone(z),'gy');
});
check('a Vehicle with Aerial Modification needs no crew, a creature only gets the bonus',()=>{
  const v=put("Smuggler's Copter"),a=put('Aerial Modification',p,'bf',{at:v.id});E.sba();assert.ok(E.card(v).cr);assert.equal(E.pow(v),5);assert.ok(a.at);
  const b=put('Grizzly Bears');put('Aerial Modification',p,'bf',{at:b.id});E.sba();assert.ok(!/Vehicle/.test(E.card(b).t));assert.equal(E.pow(b),4);
});
check('Harmonious Emergence is sacrificed instead of the land, which is indestructible then',()=>{
  const l=put('Forest'),z=put('Harmonious Emergence',p,'bf',{at:l.id});E.sba();assert.equal(E.pow(l),4);
  E.strike(l,'d',q,{});E.sba();assert.equal(zone(l),'bf');assert.equal(zone(z),'gy');assert.ok(!E.card(l).cr);assert.ok(E.has(l,'I'));cleanup();
  E.strike(l,'d',q,{});E.sba();assert.equal(zone(l),'gy');
});
check('Job select: a Hero token that carries the Equipment',()=>{
  const w=enter("Warrior's Sword"),h=toks().find(i=>E.card(i).n==='Hero');assert.ok(h);assert.equal(w.at,h.id);assert.equal(E.pow(h),4);assert.equal(E.tou(h),3);assert.ok(/Hero Warrior/.test(E.card(h).t));
});
check('Equip Knight {1} only for Knights, Equip {3} for everything',()=>{
  const s=put('Steelclaw Lance'),b=put('Grizzly Bears');p.pool={C:1};const F=E.card(s).fx.filter(f=>f.op==='at');
  assert.equal(E.abil(p,s,F[0]),null);p.pool={C:3};assert.ok(E.abil(p,s,F[1]));const k=put('Fervent Champion');p.pool={C:1};assert.ok(E.abil(p,s,F[0]));assert.ok(b&&k);
});
check('Inertia Bubble keeps a noncreature artifact tapped',()=>{
  const r1=put('Sol Ring',p,'bf',{tap:1}),b=put('Inertia Bubble',q,'bf',{at:r1.id}),o=put('Mind Stone',p,'bf',{tap:1});start(p);assert.equal(r1.tap,1);assert.ok(!o.tap);assert.ok(b);
});
check('Warp Artifact: the controller of the artifact, in that upkeep',()=>{
  const r1=put('Sol Ring',q),b=put('Warp Artifact',p,'bf',{at:r1.id});start(p);assert.equal(q.life,40);start(q);assert.equal(q.life,39);assert.equal(p.life,40);assert.ok(b);
});
check('Relic Putrescence and Viridian Harvest watch a noncreature artifact',()=>{
  const r1=put('Sol Ring',q);put('Relic Putrescence',p,'bf',{at:r1.id});put('Viridian Harvest',p,'bf',{at:r1.id});E.tapMana(q,r1);flush();assert.equal(q.pm.poison,1);
  E.strike(r1,'d',p,{});E.sba();flush();assert.equal(p.life,46);
});
check('Mask of Memory: both or nothing',()=>{
  const b=put('Grizzly Bears');put('Mask of Memory',p,'bf',{at:b.id});put('Grizzly Bears',p,'hand');const n=p.hand.length;
  E.queue(p,p.bf[1],E.card(p.bf[1]).fx.filter(f=>f.tr==='xh'),{});flush();assert.equal(p.hand.length,n+1);assert.equal(p.gy.length,1);
});
check('a computer player puts a Zendikon on its own land and Ensoul Artifact on its own artifact',()=>{
  const own=put('Forest'),his=put('Island',q);const a=put('Vastwood Zendikon',p,'hand');full(p);E.cast(p,a,{pay:{},x:0});flush();assert.equal(p.bf.find(i=>i.k==='Vastwood Zendikon').at,own.id);
  put('Sol Ring',q);const m=put('Sol Ring');spell('Ensoul Artifact',p);flush();assert.equal(p.bf.find(i=>i.k==='Ensoul Artifact').at,m.id);assert.ok(his);
});

const PW=(k,n,seat=p)=>{const i=put(k,seat);i.loy=n;return i};
const run=(tr,i,it={})=>{E.queue(p,i,E.card(i).fx.filter(f=>f.tr===tr),it);flush();E.sba();flush()};
check('an artifact becomes a 5/5 for good, artifacts become 5/5 for a turn',()=>{
  const t=PW('Tezzeret, Agent of Bolas',5),m=put('Mind Stone');run('L-1',t);assert.ok(E.card(m).cr);assert.equal(E.pow(m),5);cleanup();assert.ok(E.card(m).cr);assert.ok(/Artifact/.test(E.card(m).t));
  const s=PW('Tezzeret the Seeker',6),a=put('Sol Ring'),h=put('Sol Ring',q);run('L-5',s);assert.equal(E.pow(a),5);assert.ok(!E.card(h).cr);cleanup();assert.ok(!E.card(a).cr);
});
check('a creature becomes an artifact creature and keeps its own types',()=>{
  const b=put('Grizzly Bears');spell("Relic's Roar",p,{tg:b.id});flush();
  for(const t of ['Artifact','Creature','Bear','Dinosaur'])assert.ok(E.card(b).t.split(' ').includes(t),E.card(b).t);assert.equal(E.pow(b),4);assert.equal(E.tou(b),3);
});
check('"that player loses the game" is the damaged player only',()=>{
  const f=put('Phage the Untouchable');f.sick=0;E.queue(p,f,E.card(f).fx.filter(x=>x.tr==='h'),{xc:q.i});flush();E.sba();assert.ok(q.dead);assert.ok(!r.dead&&!p.dead);
});
check('Phage without being cast from the hand loses the game',()=>{
  enter('Phage the Untouchable');assert.ok(p.dead);
});
check('cast from the hand Phage is safe',()=>{
  const f=put('Phage the Untouchable',p,'hand');full(p);E.cast(p,f,{pay:{},x:0});flush();assert.ok(!p.dead);assert.equal(own(p,'Phage the Untouchable'),1);
});
check('Platinum Angel protects from losing the game',()=>{
  put('Platinum Angel',q);const f=put('Phage the Untouchable');E.queue(p,f,E.card(f).fx.filter(x=>x.tr==='h'),{xc:q.i});flush();assert.ok(!q.dead);
});
check('Door to Nothingness: a computer player aims at an opponent',()=>{
  const d=put('Door to Nothingness');E.queue(p,d,E.card(d).fx.filter(x=>x.op==='lsg'),{});flush();assert.ok(!p.dead);assert.equal(g.players.filter(x=>x.dead).length,1);
});
check('Vraska: a creature of yours deals combat damage, the damaged player loses',()=>{
  const v=PW('Vraska, Golgari Queen',9);run('L-9',v);assert.equal(p.em.length,1);const b=put('Grizzly Bears');b.sick=0;
  g.cb={p:0,atks:[{id:b.id,def:r.i}],bl:{},s:0};E.damage?.();E.evp('H',p,{xc:r.i,subj:{...b,t:E.card(b).t}});E.sba();flush();E.sba();assert.ok(r.dead&&!q.dead&&!p.dead);
});
check('Then if: the condition is asked after the first part',()=>{
  const a=put('Archfiend of the Dross',p,'bf',{qc:2});start(p);assert.equal(a.qc,1);assert.ok(!p.dead);start(p);assert.ok(p.dead);
});
check('Pulse of the Fields comes back only while an opponent has more life',()=>{
  p.life=30;spell('Pulse of the Fields',p);flush();assert.equal(p.life,34);assert.equal(p.hand.length,1);p.life=37;p.hand=[];spell('Pulse of the Fields',p);flush();assert.equal(p.life,41);assert.equal(p.hand.length,0);assert.equal(p.gy.length,1);
});
check('Pulse of the Tangle counts the creatures after the token',()=>{
  put('Grizzly Bears',q);spell('Pulse of the Tangle',p);flush();assert.equal(p.hand.length,0);p.gy=[];put('Grizzly Bears',q);put('Grizzly Bears',q);spell('Pulse of the Tangle',p);flush();assert.equal(p.hand.length,1);
});
check('Cursed Recording: seven time counters, 20 damage once, the counters are gone',()=>{
  const c=put('Cursed Recording');c.ct={time:5};spell('Divination',p);flush();assert.equal(p.life,40);assert.equal(c.ct.time,6);spell('Divination',p);flush();assert.equal(p.life,20);assert.equal(c.ct?.time||0,0);
});
check('Garruk, Unleashed: loyalty only if an opponent has more creatures after the token',()=>{
  const x=PW('Garruk, Unleashed',4);put('Grizzly Bears',q);run('L-2',x);assert.equal(x.loy,4);put('Grizzly Bears',q);put('Grizzly Bears',q);run('L-2',x);assert.equal(x.loy,5);
});
check('Vraska +2: nothing without another permanent to sacrifice',()=>{
  const v=PW('Vraska, Golgari Queen',4),n=p.hand.length;const fs=E.card(v).fx.filter(f=>f.tr.startsWith('L+2'));assert.equal(fs.length,2);E.queue(p,v,fs,{});flush();assert.equal(p.hand.length,n);assert.equal(p.life,40);assert.equal(own(p,'Vraska, Golgari Queen'),1);
});
check('Artifice Master draws one or two, Huatli counts creatures',()=>{
  const t=PW('Tezzeret, Artifice Master',5);let n=p.hand.length;run('L+0',t);assert.equal(p.hand.length,n+1);for(let k=0;k<3;k++)put('Sol Ring');n=p.hand.length;run('L+0',t);assert.equal(p.hand.length,n+2);
  const h=PW('Huatli, Radiant Champion',3);put('Grizzly Bears');put('Grizzly Bears');run('L+1',h);assert.equal(h.loy,5);
});
check('Liliana, the Last Hope: two Zombies, then four',()=>{
  const l=PW('Liliana, the Last Hope',9);run('L-7',l);
  E.queue(p,p.em[0],E.card(p.em[0]).fx,{});flush();assert.equal(own(p,'Zombie'),2);E.queue(p,p.em[0],E.card(p.em[0]).fx,{});flush();assert.equal(own(p,'Zombie'),6);
});
check('Thing in the Ice transforms with the spell that takes the last counter',()=>{
  const t=put('Thing in the Ice',p,'bf',{qc:2});spell('Divination',p);flush();assert.equal(t.qc,1);assert.equal(E.card(t).n,'Thing in the Ice');spell('Divination',p);flush();assert.notEqual(E.card(t).n,'Thing in the Ice');
});
check('Edgar Markov\'s Coffin: the counters are gone after it transforms',()=>{
  const i=put('Edgar, Charmed Groom',p,'bf',{f:1,qc:1});assert.equal(E.card(i).n,"Edgar Markov's Coffin");
  event('u',p);assert.equal(i.qc,2);assert.equal(E.card(i).n,"Edgar Markov's Coffin");
  event('u',p);assert.equal(E.card(i).n,'Edgar, Charmed Groom');assert.equal(i.qc||0,0);
});
check('Arlinn Kord: the Wolf, then she transforms',()=>{
  assert.deepEqual(E.find('Arlinn Kord').fx.filter(f=>f.tr==='L+0').map(f=>f.op),['O','tf']);
});
check('Kuja transforms with the fourth Wizard',()=>{
  const k=put('Kuja, Genome Sorcerer');put('Fugitive Wizard');event('z',p);assert.equal(E.card(k).n,'Kuja, Genome Sorcerer');
  event('z',p);assert.notEqual(E.card(k).n,'Kuja, Genome Sorcerer');
});
console.log(tests,'tests passed');
