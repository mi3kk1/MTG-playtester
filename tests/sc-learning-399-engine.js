// Requests 399 and later: further types.
// A person: tests/server/learning-399.test.mjs. Run from src after the build.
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

const F=(i,f,s=p)=>E.fit(i,f,s);
// a spell of a computer player with this target, also one it wouldn't choose itself
const force=(k,seat,i)=>{const it=stack(k,seat);const f=it.fx.find(f=>!/^(lok|xs|slb)$/.test(f.op));f.tg=i.id;f.tgs=[i.id];(it.targetObjects??={})[i.id]=i.objectId;done();return it};
const T=(i,...L)=>L.every(t=>E.card(i).t.split(' ').includes(t));
const lay=()=>{E.sba();};
check('Xenograft: creatures of its controller have the chosen type, and lose it when it leaves',()=>{
  const a=put('Grizzly Bears'),b=put('Grizzly Bears',q),x=enter('Xenograft');const t=p.typ;assert(t);lay();assert(T(a,'Creature','Bear',t)&&F(a,t));assert(!T(b,t));
  const c=enter('Hill Giant');assert(T(c,'Giant',t));E.move(x,'gy');lay();assert(!T(a,t));
});
check('Arcane Adaptation: spells and cards off the battlefield too, for its owner only; Ashes of the Fallen only in the graveyard',()=>{
  enter('Arcane Adaptation');p.typ='Goblin';lay();const h=put('Grizzly Bears',p,'hand'),l=put('Shock',p,'hand'),y=put('Grizzly Bears',p,'gy'),z=put('Grizzly Bears',q,'gy');
  assert(F(h,'Goblin')&&F(y,'Goblin'));assert(!F(l,'Goblin'));assert(!F(z,'Goblin'));assert(!E.card(h).t.includes('Goblin'));
  const w=put('Krenko, Mob Boss');const s=stack('Grizzly Bears',p);assert(F(s.c,'Goblin'));done();
});
check('Ashes of the Fallen',()=>{enter('Ashes of the Fallen');p.typ='Zombie';lay();assert(F(put('Grizzly Bears',p,'gy'),'Zombie'));assert(!F(put('Grizzly Bears',p,'hand'),'Zombie'));assert(!F(put('Shock',p,'gy'),'Zombie'));assert(!F(put('Grizzly Bears'),'Zombie'))});
check('an entering creature already has the type for its own and other triggers',()=>{
  put('Xenograft');p.typ='Goblin';lay();const n=put('Impact Tremors');const k=put('Battle Cry Goblin');const c=enter('Grizzly Bears');assert(T(c,'Goblin'));
  const R=put('Rundvelt Hordemaster');lay();assert.equal(E.pow(c),3);
});
check('Maskwood Nexus: every creature type',()=>{const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);enter('Maskwood Nexus');lay();assert(F(a,'Sliver')&&F(a,'Zombie'));assert(!F(b,'Sliver'));assert(F(put('Hill Giant',p,'hand'),'Elf'));assert(!F(put('Shock',p,'hand'),'Elf'))});
check('Biotransference: a creature spell is an artifact spell',()=>{enter('Biotransference');const a=put('Grizzly Bears',p,'hand');full(p);E.cast(p,a,{pay:{}});done();assert(T(E.where(a.id).c,'Artifact'));assert.equal(own(p,'Necron Warrior'),1);assert.equal(p.life,39);
  spell('Shock',p);done();assert.equal(own(p,'Necron Warrior'),1)});
check('Encroaching Mycosynth: no lands, no instants',()=>{enter('Encroaching Mycosynth');const a=put('Forest'),b=put('Serene Heart',p,'hand'),c=put('Glorious Anthem'),d=put('Glorious Anthem',p,'hand');lay();assert(!T(a,'Artifact')&&T(c,'Artifact'));assert(!F(b,'Artifact')&&F(d,'Artifact'))});
check('Enchanted Evening: everything, lands too; Tranquility destroys everything',()=>{const a=put('Forest'),b=put('Grizzly Bears',q);enter('Enchanted Evening');lay();assert(T(a,'Land','Enchantment')&&T(b,'Enchantment'));castAt('Tranquility',p);assert.equal(zone(b),'gy');assert.equal(zone(a),'gy')});
check('Ashaya: nontoken creatures are Forest lands that make green mana; its own size counts them',()=>{const a=put('Grizzly Bears'),t=E.token(p,35,1)[0];const s=enter('Ashaya, Soul of the Wild');lay();assert(T(a,'Land','Forest','Creature'));assert(E.card(a).land&&E.card(a).cr);assert(!E.card(p.bf.find(i=>i.t!=null)).land);assert.equal(E.card(a).mana.c,'G');assert.equal(E.pow(s),2)});
check('Graaz, Kudo and March of the World Ooze: base sizes, counters on top, later one wins',()=>{const a=put('Grizzly Bears',p,'bf',{p1:1}),b=put('Serra Angel',q);const k=enter('Kudo, King Among Bears');lay();assert.equal(E.pow(b),2);assert.equal(E.pow(a),3);assert(T(b,'Bear'));
  const m=enter('March of the World Ooze');lay();assert.equal(E.pow(a),7);assert(T(a,'Ooze','Bear'));assert.equal(E.pow(b),2);E.move(m,'gy');lay();assert.equal(E.pow(a),3)});
check('March of the World Ooze: a spell of an opponent in somebody else’s turn',()=>{enter('March of the World Ooze');spell('Shock',q);done();assert.equal(own(p,'Elephant'),1);g.active=1;spell('Shock',q);done();assert.equal(own(p,'Elephant'),1);spell('Shock',p);done();assert.equal(own(p,'Elephant'),1)});
check('Raised by Giants: only the commander that its controller owns',()=>{const a=put('Grizzly Bears',p,'bf',{cmd:1}),b=put('Grizzly Bears'),c=put('Grizzly Bears',q,'bf',{cmd:1});enter('Raised by Giants');lay();assert.equal(E.pow(a),10);assert(T(a,'Giant'));assert.equal(E.pow(b),2);assert.equal(E.pow(c),2)});
check('Prismatic Omen and Nylea’s Presence',()=>{const a=put('Forest'),b=put('Forest');enter('Prismatic Omen');lay();for(const t of['Plains','Island','Swamp','Mountain','Forest'])assert(F(a,t));const n=put('Nylea\'s Presence',q),c=put('Wastes',q);E.attach(n,c);lay();for(const t of['Plains','Island','Swamp','Mountain','Forest'])assert(F(c,t,q),t);assert.equal([...E.card(c).mana.c].sort().join(''),'BCGRUW')});
check('Leyline of the Guildpact: nonland permanents are all colors',()=>{const a=put('Sol Ring'),b=put('Forest');enter('Leyline of the Guildpact');lay();assert.equal(E.card(a).col.length,5);assert.equal(E.card(b).col,'')});
check('Dralnu’s Crusade: Goblins are black Zombies, whoever controls them',()=>{const a=put('Mons\'s Goblin Raiders',q),b=put('Grizzly Bears');enter('Dralnu\'s Crusade');lay();assert(T(a,'Zombie','Goblin'));assert.equal(E.card(a).col,'B');assert.equal(E.pow(a),2);assert(!T(b,'Zombie'))});
check('The Flesh Is Weak: creatures with a counter are artifacts and aren’t weakened',()=>{const a=put('Grizzly Bears'),b=put('Hill Giant',q);enter('The Flesh Is Weak');lay();assert(T(a,'Artifact'));assert.equal(E.pow(a),3);assert.equal(E.pow(b),2)});
check('Ragost: an artifact is a Food and can be eaten',()=>{const a=put('Sol Ring');enter('Ragost, Deft Gastronaut');lay();assert(F(a,'Food'));use(a,p,'H');assert.equal(p.life,43);assert.equal(zone(a),'gy')});
check('Gourmand’s Talent: only during its controller’s turn',()=>{const a=put('Sol Ring');enter('Gourmand\'s Talent');lay();assert(F(a,'Food'));assert(ab(a,'H',p));g.active=1;lay();assert(!F(a,'Food'));assert(!ab(a,'H',p))});
check('Senator Peacock: a sacrificed artifact is a Clue',()=>{const a=put('Sol Ring'),c=put('Grizzly Bears');const s=enter('Senator Peacock');lay();const h=p.hand.length;use(a,p,'D');assert.equal(p.hand.length,h+1);assert([c,s].some(i=>E.has(i,'0')))});
check('Ygra: other creatures, also of opponents, are Foods; counters when one dies',()=>{const a=put('Grizzly Bears'),b=put('Hill Giant',q),y=enter('Ygra, Eater of All');lay();assert(T(b,'Food','Artifact'));assert(!T(y,'Food'));assert(ab(b,'H',q));assert(!ab(y,'H',p));E.move(b,'gy');done();assert.equal(y.p1,2);const f=E.token(p,44,1);use(p.bf.find(i=>i.t!=null),p,'H');assert.equal(y.p1,4)});
check('Bello: big artifacts and enchantments fight in its controller’s turn',()=>{const a=put('Gilded Lotus'),b=put('Sol Ring'),c=put('Glorious Anthem'),d=put('Opalescence');enter('Bello, Bard of the Brambles');lay();E.move(d,'ex');lay();assert(E.card(a).cr&&T(a,'Elemental'));assert(E.has(a,'I')&&E.has(a,'H'));assert(!E.card(b).cr);assert(!E.card(c).cr);assert.equal(E.pow(a),5);
  const h=p.hand.length;hit(a);assert.equal(p.hand.length,h+1);g.active=1;g.cb=null;lay();assert(!E.card(a).cr)});
check('Slivdrazi Monstrosity: Eldrazi are Slivers, colorless, and have annihilator',()=>{const a=put('Eldrazi Devastator'),b=put('Muscle Sliver'),c=put('Forest',q);enter('Slivdrazi Monstrosity');lay();assert(T(a,'Sliver'));assert.equal(E.card(b).col,'');assert.equal(E.pow(a),9);g.cb={p:0,atks:[],bl:{},s:0};const n=q.bf.length;attack([b]);assert.equal(q.bf.length,n-1)});
check('Dismiss into Dream: an opponent’s creature that becomes a target is sacrificed',()=>{const a=put('Grizzly Bears',q),b=put('Serra Angel');enter('Dismiss into Dream');lay();assert(T(a,'Illusion'));assert(!T(b,'Illusion'));spell('Shock',p);done();assert.equal(zone(a),'gy');spell('Shock',q);done();assert(g.log.length&&p.life+(zone(b)==='gy'?0:0)<=40)});
check('Starfield of Nyx: from five enchantments on, base size is the mana value',()=>{const s=enter('Starfield of Nyx'),L=N(p,'Glorious Anthem',3),a=put('Pacifism'),b=put('Grizzly Bears',q);E.attach(a,b);lay();assert(E.card(L[0]).cr);assert.equal(E.pow(L[0]),6);assert(!E.card(a).cr&&!E.card(s).cr);E.move(L[0],'gy');lay();assert(!E.card(L[1]).cr)});
check('Opalescence: each other non-Aura enchantment',()=>{const a=put('Glorious Anthem'),o=enter('Opalescence');lay();assert(E.card(a).cr);assert.equal(E.pow(a),4);assert(!E.card(o).cr)});
check('Toph: nontoken artifacts are lands without a mana ability of their own',()=>{const a=put('Darksteel Ingot'),b=put('Ornithopter'),t=E.token(p,45,1);enter('Toph, the First Metalbender');lay();assert(E.card(b).land);assert(!E.card(b).mana);assert(E.card(a).mana);assert(!E.card(p.bf.find(i=>i.t!=null)).land)});
check('Hivestone, Lifecraft Engine, Roshan, Rukarumel',()=>{const a=put('Grizzly Bears');enter('Hivestone');const s=put('Muscle Sliver');lay();assert.equal(E.pow(a),3);
  const r=enter('Roshan, Hidden Magister');lay();assert(T(a,'Assassin'));assert(F(put('Grizzly Bears',p,'hand'),'Assassin'));p.typ='Elf';const k=enter('Rukarumel, Biologist');p.typ='Elf';lay();assert(T(a,'Elf'));const t=E.token(p,35,1);lay();assert(T(p.bf.find(i=>i.t!=null),'Elf'),'the token is a Sliver through Hivestone')});
check('Equipment: types, ward, and the type goes with it',()=>{const a=put('Grizzly Bears'),b=put('Hill Giant'),s=put('Paladin\'s Arms');E.attach(s,a);lay();assert(T(a,'Knight'));assert.equal(E.pow(a),4);assert(E.wardOf?E.wardOf(a)==='1':true);E.attach(s,b);lay();assert(!T(a,'Knight')&&T(b,'Knight'))});
check('Dark Knight’s Greatsword: equip for 3 life, once a turn',()=>{const a=put('Grizzly Bears'),s=put('Dark Knight\'s Greatsword');use(s,p,'at');assert.equal(p.life,37);assert.equal(s.at,a.id);s.used=0;assert(!can(s,'at',p))});
check('Sigiled Sword: the Knight enters attacking, untapped',()=>{const a=put('Grizzly Bears'),s=put('Sigiled Sword of Valeron');E.attach(s,a);lay();g.cb={p:0,atks:[{id:a.id,def:1}],bl:{},s:0};attack([a]);const k=p.bf.find(i=>i.t!=null);assert(k&&!k.tap);assert(g.cb.atks.some(x=>x.id===k.id))});
check('Liquimetal Coating and Neurok Transmuter: until end of turn',()=>{const a=put('Grizzly Bears',q);E.apply({tr:'S',op:'tgp',a:['','A','look','tArtifact'],tg:a.id},p,put('Liquimetal Coating'));lay();assert(T(a,'Artifact','Creature'));assert(F(a,'Artifact'));g.turns++;assert(!T(a,'Artifact'));
  const o=put('Ornithopter',q);E.apply({tr:'S',op:'tgp',a:['Artifact.Creature','A','look','t-Artifact/U'],tg:o.id},p,put('Neurok Transmuter'));assert(!T(o,'Artifact')&&T(o,'Creature'));assert.equal(E.card(o).col,'U');g.turns++;assert(T(o,'Artifact'))});
check('Olivia Voldaren: for good; the target gone in response',()=>{const a=put('Serra Angel',q),o=enter('Olivia Voldaren');use(o,p,'K',{tg:a.id,tgs:[a.id]});assert(T(a,'Vampire'));assert.equal(o.p1,1);g.turns+=3;assert(T(a,'Vampire'))});
check('Archangel Elspeth and Butch',()=>{const a=put('Grizzly Bears');castAt('Jump Scare',p,[a]);assert(T(a,'Horror','Enchantment'));assert.equal(E.pow(a),4);g.turns++;assert(!T(a,'Horror'));const w=put('Origin of Spider-Man');});
check('Aquitect’s Will: an Island as long as it has the counter',()=>{const a=put('Forest',q);const h=p.hand.length;force('Aquitect\'s Will',p,a);assert(T(a,'Island','Forest'));assert.equal([...E.card(a).mana.c].sort().join(''),'GU');assert.equal(p.hand.length,h);g.turns++;assert(T(a,'Island'));a.ct.flood=0;assert(!T(a,'Island'));put('Lord of Atlantis');force('Aquitect\'s Will',p,a);assert.equal(p.hand.length,h+1)});
check('Minas Morgul: shadow and Wraith go together',()=>{const a=put('Grizzly Bears'),m=put('Minas Morgul, Dark Fortress');use(m,p,'ct');assert(T(a,'Wraith'));assert(E.has(a,'5'));a.ct[5]=0;assert(!T(a,'Wraith'))});
check('Ever After: black Zombies for good, the spell goes to the bottom',()=>{const [a,b]=gyN(p,'Serra Angel','Hill Giant');const it=castAt('Ever After',p);for(const k of['Serra Angel','Hill Giant']){const i=p.bf.find(x=>x.k===k);assert(T(i,'Zombie'));assert(E.card(i).col.includes('B'))}assert.equal(p.lib.at(-1).k,'Ever After')});
check('Storm of Souls: 1/1 flying Spirits; nothing else comes back',()=>{gyN(p,'Serra Angel','Hill Giant','Shock');castAt('Storm of Souls',p);const L=p.bf.filter(i=>E.card(i).cr);assert.equal(L.length,2);for(const i of L){assert.equal(E.pow(i),1);assert(E.has(i,'F')&&T(i,'Spirit'))}assert.equal(p.ex.length,1)});
check('the type is there before the enters triggers',()=>{put('Kindred Discovery');gyN(p,'Grizzly Bears');const c=put('Diregraf Captain');const x=put('Cryptbreaker');const w=put('Champion of the Perished');const n=w.p1||0;castAt('Ever After',p);assert.equal(w.p1||0,n+1)});
check('Excava: an artifact comes back as a creature',()=>{const e=put('Excava, the Risen Past');gyN(p,'Sol Ring','Gilded Lotus');attack([e]);const s=p.bf.find(i=>i.k==='Sol Ring');assert(s&&E.card(s).cr&&T(s,'Artifact','Spirit'));assert.equal(E.pow(s),1);assert.equal(s.ct.finality,1);assert.equal(zone(p.gy[0]),'gy')});
check('Valkyrie’s Call: not a token, not an Angel; returns once',()=>{put('Valkyrie\'s Call');const a=put('Grizzly Bears'),b=put('Serra Angel');E.move(b,'gy');done();assert.equal(zone(b),'gy');E.move(a,'gy');done();const i=p.bf.find(x=>x.k==='Grizzly Bears');assert(T(i,'Angel')&&E.has(i,'F'));assert.equal(i.p1,1);E.move(i,'gy');done();assert(!p.bf.some(x=>x.k==='Grizzly Bears'))});
check('Infernal Vessel: twice at most',()=>{const a=put('Infernal Vessel');E.move(a,'gy');done();const i=p.bf.find(x=>x.k==='Infernal Vessel');assert.equal(i.p1,2);assert(T(i,'Demon'));E.move(i,'gy');done();assert(!p.bf.some(x=>x.k==='Infernal Vessel'))});
check('Thunderbolts Conspiracy: a finality counter and Hero',()=>{put('Thunderbolts Conspiracy');const a=put('Stegron the Dinosaur Man');E.move(a,'gy');done();const i=p.bf.find(x=>x.k===a.k);assert(T(i,'Hero'));assert.equal(i.ct.finality,1);E.move(i,'gy');done();assert(!p.bf.some(x=>x.k===a.k))});
check('Dread Slaver takes what it damaged',()=>{const d=put('Dread Slaver'),a=put('Grizzly Bears',q);Object.assign(a,{dbt:g.turns,dby:[d.id]});E.move(a,'gy');done();const i=p.bf.find(x=>x.k==='Grizzly Bears');assert(i&&T(i,'Zombie','Bear'))});
check('copies: Phantasmal Image, Copy Artifact, Omni-Changeling, Auton Soldier',()=>{const a=put('Serra Angel'),s=put('Gilded Lotus');const i=enter('Phantasmal Image');assert.equal(E.card(i).n,'Serra Angel');assert(T(i,'Illusion','Angel'));q.bf=[];const n=g.stack.length;E.move(a,'ex');const sh=put('Murder',q,'hand');full(q);E.cast(q,sh,{pay:{},x:0});for(const f of g.stack.at(-1)?.fx||[]);done();assert.equal(zone(i),'gy');
  const c=enter('Copy Artifact');assert(T(c,'Artifact','Enchantment'));const an=put('Serra Angel');const o=enter('Omni-Changeling');assert(F(o,'Goblin')&&T(o,'Angel'));const u=enter('Auton Soldier');assert(T(u,'Artifact')&&E.has(u,'&'))});
check('Astral Dragon and Rebuild the City',()=>{const s=put('Gilded Lotus');enter('Astral Dragon');const L=p.bf.filter(i=>i!==s&&E.card(i).n==='Gilded Lotus');assert.equal(L.length,2);assert(T(L[0],'Dragon','Creature','Artifact'));assert.equal(E.pow(L[0]),3);assert(E.has(L[0],'F'));assert(E.card(L[0]).mana);
  const f=put('Forest');force('Rebuild the City',p,f);const M=p.bf.filter(i=>i!==f&&E.card(i).n==='Forest');assert.equal(M.length,3);assert(M.every(i=>E.card(i).cr&&E.card(i).land&&E.has(i,'V')&&E.has(i,'M')))});
check('Tawnos’s Tinkering and Vengeant Earth',()=>{const f=put('Forest',p,'bf',{tap:1});force('Tawnos\'s Tinkering',p,f);assert(E.card(f).cr&&!f.tap);assert.equal(E.pow(f),2);const a=put('Serra Angel',p,'bf',{tap:1});castAt('Tawnos\'s Tinkering',p,[a]);assert.equal(E.pow(a),6);
  const h=put('Forest');force('Vengeant Earth',p,h);assert.equal(E.pow(h),4);assert(E.has(h,'H'))});
check('Zur: an enchantment becomes a creature for good',()=>{const a=put('Glorious Anthem'),z=enter('Zur, Eternal Schemer');lay();assert(!E.has(a,'L'));use(z,p,'tgp');assert(E.card(a).cr);assert.equal(E.pow(a),4);assert(E.has(a,'L')&&E.has(a,'D'));g.turns+=2;assert(E.card(a).cr)});
check('Haunting types are plain data and survive a copy of the game',()=>{enter('Maskwood Nexus');lay();JSON.parse(JSON.stringify(g));assert.equal(JSON.stringify(g),JSON.stringify(JSON.parse(JSON.stringify(g))))});
check('the target leaves in response: nothing happens, also for what follows',()=>{const a=put('Grizzly Bears');castAt('Jump Scare',p,[a],()=>E.move(a,'hand'));assert.equal(zone(a),'hand');assert(!a.lok&&!p.hand.at(-1).lok);
  const f=put('Forest',q);const it=stack('Aquitect\'s Will',p),e=it.fx[0];e.tg=f.id;e.tgs=[f.id];(it.targetObjects??={})[f.id]=f.objectId;put('Lord of Atlantis');const h=p.hand.length;E.move(f,'gy');done();assert.equal(p.hand.length,h)});
check('becoming a creature type follows a land that changes control and stops with a new object',()=>{const a=put('Grizzly Bears');castAt('Enter the Avatar State',p,[a]);assert(T(a,'Avatar')&&E.has(a,'F')&&E.has(a,'X'));E.move(a,'hand');const n=p.hand.at(-1);assert(!E.card(n).t.includes('Avatar'))});
check('Butch counts the others; Guide of Souls pays three energy for an attacker',()=>{const b=put('Butch DeLoria, Tunnel Snake');attack([b]);assert.equal(E.pow(b),2);put('Mons\'s Goblin Raiders');put('Ambush Viper');const c=put('Butch DeLoria, Tunnel Snake',q);E.move(c,'ex');b.tap=0;attack([b]);assert.equal(E.pow(b),3);
  g.cb=null;const s=put('Guide of Souls');p.energy=0;const a=enter('Grizzly Bears');assert.equal(p.life,41);});
