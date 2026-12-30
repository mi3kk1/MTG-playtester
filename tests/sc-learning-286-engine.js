// Requests 286 to 291: "this way", everything one player controls, counters on what enters, permanents that stay tapped, commander ninjutsu, Lander, Junk and
// Mutagen tokens. A person: tests/server/learning-286.test.mjs. Run from src after the build.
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
const top=(k,seat=p)=>{const i=put(k,seat,'lib');seat.lib.unshift(seat.lib.pop());return i};
const act=(i,tr)=>{const a=E.usable(p,i).find(a=>a.f.tr===tr||a.tr===tr);return a};
const trig=(tr,i)=>{E.fire?.(p,i,tr)};
const loyal=(k,tr)=>{const i=put(k);i.loy=10;const F=E.card(i).fx.filter(f=>f.tr.replace(/[?].*/,'')===tr);assert(F.length,k+' '+tr);E.queue(p,i,F,{});flush();E.sba();flush();return i};

const foesHurt=()=>[q,r,s4()].some(s=>s.life<40);
check('this way: a land and a nonland card exiled',()=>{const i=put('Bonehoard Dracosaur');top('Grizzly Bears');top('Forest');start(p);
  assert.equal(own(p,'Dinosaur'),1);assert.equal(own(p,'Treasure'),1);assert.equal(zone(i),'bf')});
check('this way: two lands make no Treasure',()=>{put('Bonehoard Dracosaur');top('Forest');top('Forest');start(p);assert.equal(own(p,'Dinosaur'),1);assert.equal(own(p,'Treasure'),0)});
check('Dark Confidant takes the card and its mana value',()=>{put('Dark Confidant');const c=top('Hill Giant');start(p);assert.equal(zone(c),'hand');assert.equal(p.life,36)});
check('Dark Confidant loses nothing for a land',()=>{put('Dark Confidant');const c=top('Forest');start(p);assert.equal(zone(c),'hand');assert.equal(p.life,40)});
check('Twilight Prophet needs the blessing',()=>{put('Twilight Prophet');const c=top('Hill Giant');start(p);assert.notEqual(q.life,36);assert.equal(q.life,40);assert(c)});
check('Aberrant Researcher transforms only for an instant or sorcery',()=>{const i=put('Aberrant Researcher');top('Forest');start(p);assert.equal(E.card(i).n,'Aberrant Researcher');
  top('Lightning Bolt');start(p);assert.notEqual(E.card(i).n,'Aberrant Researcher')});
check('Old Rutstein: a creature card makes only an Insect',()=>{top('Grizzly Bears');enter('Old Rutstein');assert.equal(own(p,'Insect'),1);assert.equal(own(p,'Treasure'),0);assert.equal(own(p,'Blood'),0)});
check('Lorehold Excavation: otherwise',()=>{const i=put('Lorehold Excavation');top('Grizzly Bears');E.queue(p,i,E.card(i).fx.filter(f=>f.tr[0]==='z'),{});flush();assert.equal(p.life,40);assert.equal(q.life,39);
  top('Forest');E.queue(p,i,E.card(i).fx.filter(f=>f.tr[0]==='z'),{});flush();assert.equal(p.life,41);assert.equal(q.life,39)});
check('Seasoned Pyromancer counts the nonland cards discarded',()=>{put('Forest',p,'hand');put('Grizzly Bears',p,'hand');enter('Seasoned Pyromancer');assert.equal(own(p,'Elemental'),1);assert.equal(p.hand.length,2)});
check('Seasoned Pyromancer with an empty hand',()=>{enter('Seasoned Pyromancer');assert.equal(own(p,'Elemental'),0);assert.equal(p.hand.length,2)});
check('Crypt Incursion leaves the other cards',()=>{put('Grizzly Bears',q,'gy');put('Hill Giant',q,'gy');put('Forest',q,'gy');spell('Crypt Incursion',p,{tf:1});flush();assert.equal(q.gy.length,1);assert.equal(p.life,46)});
check('Honor the Fallen takes creature cards of all graveyards',()=>{put('Grizzly Bears',q,'gy');put('Hill Giant',p,'gy');put('Forest',r,'gy');spell('Honor the Fallen',p);flush();assert.equal(r.gy.length,1);assert.equal(q.gy.length,0);assert.equal(p.life,42)});
check("Hag of Scoured Thoughts leaves its player's graveyard",()=>{put('Forest',p,'gy');put('Hag of Scoured Thoughts');start(p);assert.equal(p.gy.length,1);assert.equal(q.gy.length,0);assert.equal(q.ex.length,5)});
check('Malanthrope: a token copy leaves nothing behind, cards count',()=>{put('Grizzly Bears',q,'gy');put('Hill Giant',q,'gy');put('Forest',q,'gy');const i=enter('Malanthrope');assert.equal(i.p1||0,2)});
check('Chandra Nalaar -8 hits the player and only their creatures',()=>{const a=put('Hill Giant',q),b=put('Hill Giant',p),c=put('Hill Giant',r);const w=put('Forest',q);loyal('Chandra Nalaar','L-8');const hit=g.players.filter(s=>s.life===30);assert.equal(hit.length,1);assert.notEqual(hit[0],p);
  assert.equal(zone(b),'bf');assert.equal(zone(w),'bf');assert.equal([a,c].filter(i=>zone(i)==='gy').length,hit[0]===s4()?0:1)});
check('Ajani Vengeant -7 destroys the lands of one player',()=>{for(let n=0;n<4;n++)put('Forest',q);put('Forest',r);put('Forest',p);loyal('Ajani Vengeant','L-7');assert.equal(own(q,'Forest'),0);assert.equal(own(r,'Forest'),1);assert.equal(own(p,'Forest'),1)});
check('Theft of Dreams counts the tapped creatures of one opponent',()=>{for(const s of [q,q,q])put('Hill Giant',s,'bf',{tap:1});put('Hill Giant',q);put('Hill Giant',r,'bf',{tap:1});spell('Theft of Dreams',p);flush();assert.equal(p.hand.length,3)});
check('Ember Gale: damage and no blocks for one player only',()=>{const a=put('Savannah Lions',q),c=put('Savannah Lions',r),b=put('Savannah Lions',p);put('Savannah Lions',q);put('Hill Giant');spell('Ember Gale',p,{tf:1});flush();assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');assert.equal(zone(c),'bf')});
check('Arwen: only the others, by her toughness',()=>{const a=enter('Arwen, Weaver of Hope');assert.equal(a.p1||0,0);const b=enter('Grizzly Bears'),c=enter('Grizzly Bears',q);assert.equal(b.p1,E.tou(a));assert.equal(c.p1||0,0)});
check('Oath of Gideon: one more loyalty',()=>{const a=enter('Chandra Nalaar');enter('Oath of Gideon');const b=enter('Chandra Nalaar');assert.equal(a.loy,6);assert.equal(b.loy,7)});
check('Arlinn, Voice of the Pack: Wolves, no Bears',()=>{put('Arlinn, Voice of the Pack');const b=enter('Grizzly Bears');assert.equal(b.p1||0,0);loyal('Arlinn, Voice of the Pack','L-2');const w=p.bf.find(i=>E.card(i).n==='Wolf');assert.equal(w.p1,2)});
check('Zameck Guildmage: this turn only',()=>{const z=put('Zameck Guildmage');E.queue(p,z,E.card(z).fx.filter(f=>f.tr==='aGU|'),{});flush();assert.equal(enter('Grizzly Bears').p1,1);cleanup();assert.equal(enter('Hill Giant').p1||0,0)});
check('Vampire Socialite needs a loss of life',()=>{put('Vampire Socialite');const v='Vampire of the Dire Moon';assert.equal(enter(v).p1||0,0);spell('Lightning Bolt',p,{tf:1});flush();assert(foesHurt());assert.equal(enter(v).p1,1);assert.equal(enter('Grizzly Bears').p1||0,0)});
check('Frost Titan taps any permanent, which stays tapped',()=>{const a=put('Forest',q);enter('Frost Titan');assert.equal(a.tap,1);start(q);assert.equal(a.tap,1);start(q);assert.equal(!!a.tap,false)});
check('Gideon, Ally of Zendikar becomes a creature that takes no damage',()=>{const i=loyal('Gideon, Ally of Zendikar','L+1');assert(E.card(i).cr);assert.equal(E.pow(i),5);const l=i.loy;spell('Lightning Bolt',q,{tg:i.id});flush();assert.equal(zone(i),'bf');assert.equal(i.dmg||0,0);assert.equal(i.loy,l)});
check('Yuriko from the command zone without tax',()=>{const y=put("Yuriko, the Tiger's Shadow",p,'cmd');y.cmd=1;p.tax={[y.id]:4};const a=put('Ornithopter');put('Island');put('Swamp');E.declare(p,[{id:a.id,def:1}]);flush();g.cb.blk=1;
  assert.equal(E.njOpts(p).length,1);E.ninja(p,E.njOpts(p)[0]);flush();assert.equal(zone(y),'bf');assert.equal(zone(a),'hand');assert(g.cb.atks.some(x=>x.id===y.id));assert.equal(p.tax[y.id],4);assert.equal(p.bf.filter(i=>i.tap&&E.card(i).land!==0&&/Island|Swamp/.test(i.k)).length,2)});
check('An ordinary ninja stays in the command zone',()=>{const y=put('Ingenious Infiltrator',p,'cmd');y.cmd=1;const a=put('Ornithopter');put('Island');put('Swamp');E.declare(p,[{id:a.id,def:1}]);flush();assert.equal(E.njOpts(p).length,0)});
check("Yuriko: each opponent loses the card's mana value",()=>{const y=put("Yuriko, the Tiger's Shadow"),c=top('Hill Giant');g.active=0;E.declare(p,[{id:y.id,def:1}]);flush();g.cb.blk=1;E.combatDmg();flush();assert.equal(zone(c),'hand');assert.equal(r.life,36);assert.equal(q.life,40-E.pow(y)-4)});
check('A Lander is an artifact that fetches a land',()=>{enter('Biotech Specialist');const l=p.bf.find(i=>E.card(i).n==='Lander');assert(l);assert.match(E.card(l).t,/Artifact/)});
check('Junk, Map and Mutagen work only as a sorcery',()=>{enter('Crustacean Commando');put('Junktown');const j=p.bf.find(i=>E.card(i).n==='Junktown');E.queue(p,j,E.card(j).fx.filter(f=>f.tr==='a4R|Ts'),{});flush();for(const n of ['Junk','Mutagen']){const i=p.bf.find(i=>E.card(i).n===n);assert(i,n);assert(E.card(i).fx.length&&E.card(i).fx.every(f=>/srs/.test(f.cnd||'')),n)}assert.equal(own(p,'Junk'),3)});
check('A legendary sorcery needs a legendary creature',()=>{for(let n=0;n<9;n++)put('Forest');const i=put("Kamahl's Druidic Vow",p,'hand');full(p);assert(!E.canCast(p,i));put('Isamaru, Hound of Konda');assert(E.canCast(p,i))});
check('Emergency Eject gives the Lander to the controller',()=>{put('Hill Giant',q);spell('Emergency Eject',p);flush();assert.equal(own(q,'Lander'),1);assert.equal(own(p,'Lander'),0)});
check('Lord Windgrace: the additional card only for a land',()=>{put('Forest',p,'hand');loyal('Lord Windgrace','L+2');assert.equal(p.hand.length,2);p.hand=[];put('Hill Giant',p,'hand');loyal('Lord Windgrace','L+2');assert.equal(p.hand.length,1)});
check('Death Frenzy counts every creature that dies',()=>{put('Grizzly Bears',q);put('Grizzly Bears',p);put('Hill Giant',r);spell('Death Frenzy',p);flush();E.sba();flush();assert.equal(p.life,42)});
check('Chandra, the Firebrand: six damage to up to six targets',()=>{const L=[];for(let n=0;n<4;n++)L.push(put('Hill Giant',q));loyal('Chandra, the Firebrand','L-6');assert.equal(L.filter(i=>zone(i)==='gy').length,4)});
check('Practiced Offense: counters on the creatures of one player',()=>{const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);spell('Practiced Offense',p);flush();assert.equal(a.p1,1);assert.equal(b.p1||0,0)});
check('Mastermind Plum: a Treasure only for an artifact card',()=>{const i=put('Mastermind Plum');put('Forest',q,'gy');attack([i]);assert.equal(own(p,'Treasure'),0);assert.equal(q.gy.length,0)});
check('Tamiyo -2 may count your own tapped creatures',()=>{for(let n=0;n<3;n++)put('Hill Giant',p,'bf',{tap:1});loyal('Tamiyo, the Moon Sage','L-2');assert.equal(p.hand.length,3)});
check('Renewing Dawn: two life for each Mountain of one opponent',()=>{put('Mountain',q);put('Mountain',q);put('Mountain',p);spell('Renewing Dawn',p);flush();assert.equal(p.life,44)});
check('Young Necromancer exiles other cards and keeps the best creature',()=>{const a=put('Ornithopter',p,'gy'),b=put('Hill Giant',p,'gy');put('Forest',p,'gy');enter('Young Necromancer');assert.equal(zone(b),'bf');assert.equal(p.ex.length,2);assert.equal(zone(a),'ex')});
check('Young Necromancer pays nothing when no creature card would be left',()=>{put('Hill Giant',p,'gy');put('Forest',p,'gy');enter('Young Necromancer');assert.equal(p.ex.length,0);assert.equal(p.gy.length,2)});
check('Master Skald needs another card to return',()=>{const o=put('Ornithopter',p,'gy');enter('Master Skald');assert.equal(zone(o),'gy');put('Hill Giant',p,'gy');enter('Master Skald');assert.equal(zone(o),'hand')});
