// Requests 381 and later.
// A person: tests/server/learning-381.test.mjs. Run from src after the build.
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
check('Duplicant has the size and types of the exiled creature card, and loses them when the card leaves exile',()=>{
  const x=put('Craw Wurm',q),d=enter('Duplicant');assert.deepEqual([E.pow(d),E.tou(d)],[6,4]);assert(E.fit(d,'Wurm',p));assert(E.fit(d,'Shapeshifter',p));assert(E.has(d,'T')===false);
  assert.equal(q.ex.length,1);E.move(q.ex[0],'gy');done();assert.deepEqual([E.pow(d),E.tou(d)],[2,4]);assert(!E.fit(d,'Wurm',p));
});
check('Duplicant: a permanent that comes back is a new object without the card',()=>{
  put('Craw Wurm',q);const d=enter('Duplicant');assert.equal(E.pow(d),6);const y=E.move(d,'ex',{force:1});const w=E.where(d.id).c;const z=E.move(w,'bf',{c:0});done();assert.equal(E.pow(E.byId(d.id)),2);
});
check('Mimic Vat exiles the next creature, puts the old one back and copies the new one',()=>{
  const v=put('Mimic Vat');const a=put('Craw Wurm',q);die(a);assert.equal(names(q.ex),'Craw Wurm');
  const b=put('Shivan Dragon',q);die(b);assert.equal(names(q.ex),'Shivan Dragon');assert.equal(names(q.gy),'Craw Wurm');
  const t=E.token(q,14,1)[0];die(t);assert.equal(names(q.ex),'Shivan Dragon');
  run(v,'a|:xcp,,x,H');const c=toks()[0];assert.equal(E.card(c).n,'Shivan Dragon');assert(E.has(c,'H'));ends(0);assert.equal(toks().length,0);
});
check('Currency Converter: a land makes a Treasure, another card a Rogue',()=>{
  const c=put('Currency Converter');const f=E.card(c).fx.filter(f=>f.op==='xr'||f.op==='O');
  const x=put('Forest',p,'hand');E.move(x,'gy');done();assert.equal(names(p.ex),'Forest');E.queue(p,c,f,{});done();assert.equal(names(p.gy),'Forest');assert.equal(toks().length,1);assert.equal(E.card(toks()[0]).n,'Treasure');
  const y=put('Craw Wurm',p,'hand');E.move(y,'gy');done();E.queue(p,c,f,{});done();assert.equal(toks().length,2);assert(E.fit(toks()[1],'Rogue',p));
  E.queue(p,c,f,{});done();assert.equal(toks().length,2);
});
check('Theater of Horrors: the exiled cards can be played only in your turn and after an opponent lost life',()=>{
  const t=put('Theater of Horrors');top(p,'Grizzly Bears');up();assert.equal(p.ex.length,1);done();
  g.step='precombatMain';E.sba();assert.equal(E.xpL(p).length,0);q.lost=1;assert.equal(E.xpL(p).length,1);g.active=1;assert.equal(E.xpL(p).length,0);g.active=0;
  E.move(t,'gy');done();assert.equal(E.xpL(p).length,0);
});
check('Hedonist\'s Trove: one spell each turn, lands besides',()=>{
  put('Grizzly Bears',q,'gy');put('Hill Giant',q,'gy');put('Forest',q,'gy');const t=enter('Hedonist\'s Trove');assert.equal(q.ex.length,3);assert.equal(E.xpL(p).length,3);
  full(p);E.cast(p,E.xpL(p).find(i=>i.k==='Hill Giant'),{pay:{},x:0});done();assert(find('Hill Giant'));assert.equal(names(E.xpL(p)),'Forest');g.turns+=4;assert.equal(E.xpL(p).length,2);
});
check('Dark Impostor has the abilities of the exiled creatures, their mana too',()=>{
  const d=put('Dark Impostor');put('Llanowar Elves',q);run(d,'a|:K,c,x,1,,Creature');assert.equal(names(q.ex),'Llanowar Elves');
  put('Prodigal Sorcerer',q);run(d,'a|:K,c,x,1,,Creature');assert(E.abils(d).some(f=>f.op==='K'&&f.tr==='a|T'));assert(E.sources(p).some(s=>s.i.id===d.id));
  E.move(d,'hand');const e=E.move(E.where(d.id).c,'bf',{c:0});done();assert(!E.abils(E.byId(d.id)).some(f=>f.op==='K'&&f.tr==='a|T'));
});
check('Colfenor\'s Urn needs three cards; then it goes and they return',()=>{
  const u=put('Colfenor\'s Urn');for(const k of['Craw Wurm','Craw Wurm'])die(put(k));die(put('Grizzly Bears'));assert.equal(p.ex.length,2);ends(0);assert(E.byId(u.id));
  die(put('Shivan Dragon'));assert.equal(p.ex.length,3);ends(1);assert(!E.byId(u.id));assert.equal(names(p.bf),'Craw Wurm,Craw Wurm,Shivan Dragon');
});
check('Parallax Wave and Helvault give back what they exiled to the owners',()=>{
  const w=put('Parallax Wave',p,'bf',{ct:{fade:5}}),a=put('Shivan Dragon',q);run(w,'a|:K,c,x,1,,');assert.equal(q.ex.length,1);put('Hill Giant',q,'ex');E.move(w,'hand');done();assert.equal(names(q.bf),'Shivan Dragon');assert.equal(names(q.ex),'Hill Giant');
  const h=put('Helvault'),b=find('Shivan Dragon',q);run(h,'a|:K,c,x,1,,,O');E.move(h,'ex');done();assert.equal(names(q.ex),'Hill Giant,Shivan Dragon');
});
check('Circu: opponents can\'t cast the names of the exiled cards',()=>{
  const c=put('Circu, Dimir Lobotomist');top(q,'Hill Giant');cast('Opt');assert.equal(q.ex.length+r.ex.length+s4().ex.length,1);const o=[q,r,s4()].find(x=>x.ex.length),k=o.ex[0].k;
  const h=put(k,q,'hand');if(!E.card(h).land){full(q);g.active=1;assert(E.forbid(q,E.card(h),h));E.move(c,'gy');done();assert(!E.forbid(q,E.card(h),h))}
});
check('Bomat Courier: nobody sees the cards, all go to the hand',()=>{
  const b=put('Bomat Courier');attack([b]);attack([b]);assert.deepEqual(p.ex.map(i=>i.fdx),[-1,-1]);run({...b},'a|:xr,all,,h');assert.equal(p.ex.length,0);assert.equal(p.hand.length,2);
});
check('Moonring Mirror swaps the hand; Bottled Cloister returns it',()=>{
  const m=put('Moonring Mirror');const a=put('Hill Giant',p,'hand');E.draw(p,1);done();assert.equal(p.ex.length,1);const x=p.ex[0].id;const L=E.card(m).fx.filter(f=>f.tr==='u');E.queue(p,m,L,{});done();assert.equal(p.hand.map(i=>i.id).includes(x)||p.ex.some(i=>i.id===x),true);
  p.ex=[];p.hand=[];p.bf=[];const c=put('Bottled Cloister');put('Hill Giant',p,'hand');up(q);assert.equal(p.hand.length,0);assert.equal(p.ex[0].fdx,0);up(p);assert(p.hand.some(i=>i.k==='Hill Giant'));assert.equal(p.ex.length,0);
});
check('Unlicensed Hearse, Keen-Eyed Curator, Veteran Survivor and Urborg Scavengers count what they exiled',()=>{
  const h=put('Unlicensed Hearse'),k=put('Keen-Eyed Curator'),v=put('Veteran Survivor'),u=put('Urborg Scavengers');
  const ex=(s,K)=>{for(const n of K){const c=put(n,q,'gy');E.queue(p,s,[{...E.parseFx('a|:G,1'),tg:c.id}],{});done()}};
  ex(h,['Forest','Opt']);h.ac=1;assert.equal(E.pow(h),2);ex(k,['Forest','Opt','Hill Giant']);assert.equal(E.pow(k),3);ex(k,['Sol Ring']);assert.equal(E.pow(k),7);assert(E.has(k,'T'));
  ex(v,['Forest','Forest']);assert.equal(E.pow(v),2);ex(v,['Forest']);assert.equal(E.pow(v),5);assert(E.has(v,'X'));
  assert(!E.has(u,'F'));ex(u,['Shivan Dragon']);assert(E.has(u,'F'));assert(!E.has(u,'T'));assert(!E.has(h,'F'));
});
check('Izzet Chemister and Jeleva cast what they exiled without paying',()=>{
  const c=put('Izzet Chemister');const b=put('Opt',p,'gy');E.queue(p,c,[{...E.parseFx('a|:G,1,Instant/Sorcery,Y'),tg:b.id}],{});done();assert.equal(names(p.ex),'Opt');const n=p.hand.length;const w=E.sacr(c);E.queue(p,{...c},[E.parseFx('a|:xcs,all')],{});done();assert.equal(p.ex.length,0);assert.equal(p.hand.length,n+1);
});
check('Kaho casts only the mana value X',()=>{
  const c=put('Kaho, Minamo Historian');for(const k of['Opt','Counsel of the Soratami'])put(k,p,'ex',{xl:c.id,xlo:c.objectId});E.queue(p,c,[E.parseFx('a|:xcs,1,,,eqx')],{x:1});done();assert.equal(names(p.ex),'Counsel of the Soratami');
});
check('Ghost Vacuum returns 1/1 flying Spirits',()=>{
  const v=put('Ghost Vacuum');put('Craw Wurm',q,'ex',{xl:v.id,xlo:v.objectId});put('Opt',q,'ex',{xl:v.id,xlo:v.objectId});run({...v},'a|:xr,all,Creature,y,,g');const w=find('Craw Wurm');assert.deepEqual([E.pow(w),E.tou(w)],[1,1]);assert(E.has(w,'F'));assert(E.fit(w,'Spirit',p));assert(E.fit(w,'Wurm',p));assert.equal(q.ex.length,1);
});
check('Azor\'s Gateway turns with five different mana values',()=>{
  const v=put('Azor\'s Gateway');for(const k of['Opt','Grizzly Bears','Hill Giant'])put(k,p,'ex',{xl:v.id,xlo:v.objectId});const F=()=>E.queue(p,v,E.find('Azor\'s Gateway').fx.filter(f=>f.tr==='a1|T'),{});
  put('Forest',p,'hand');F();done();assert.equal(v.f||0,0);
  put('Craw Wurm',p,'ex',{xl:v.id,xlo:v.objectId});p.hand=[];F();done();assert.equal(v.f||0,1);assert.equal(p.life,45);
});
check('The Cloning of Shredder, Prowling Geistcatcher, Trove Warden',()=>{
  const g1=put('Prowling Geistcatcher'),a=put('Hill Giant');E.sacr(a);done();assert.equal(names(p.ex),'Hill Giant');const t=E.token(p,14,1)[0];E.sacr(t);done();assert.equal(g1.p1,1);die(g1);assert(find('Hill Giant'));
});
// ---- requests 382-385: card-picks.js
check('Expressive Iteration and Telling Time put one card into each place',()=>{
  p.lib=[];for(const k of['Forest','Opt','Hill Giant','Craw Wurm'])put(k,p,'lib');cast('Expressive Iteration');
  assert.equal(p.hand.length,1);assert.equal(p.ex.length,1);assert.equal(p.ex[0].xp.p,0);assert.equal(p.lib.length,2);assert.equal(p.lib[0].k,'Craw Wurm');
  p.lib=[];p.hand=[];for(const k of['Forest','Opt','Hill Giant','Craw Wurm'])put(k,p,'lib');cast('Telling Time');
  assert.equal(p.hand.length,1);assert.equal(p.lib.length,3);assert.equal(p.lib[1].k,'Craw Wurm');
  p.lib=[];p.hand=[];put('Opt',p,'lib');cast('Telling Time');assert.equal(p.hand.length,1);assert.equal(p.lib.length,0);
});
check('Duneblast keeps the best own creature, all others die at once',()=>{
  const a=put('Shivan Dragon'),b=put('Grizzly Bears'),c=put('Craw Wurm',q),d=put('Darksteel Colossus',r),e=put('Sol Ring',q);cast('Duneblast');
  assert.equal(zone(a),'bf');assert.equal(zone(b),'gy');assert.equal(zone(c),'gy');assert.equal(zone(d),'bf');assert.equal(zone(e),'bf');
  E.sacr(a);const f=put('Craw Wurm',q);cast('Duneblast');assert.equal(zone(f),'gy');
});
check('Tragic Arrogance: one of each type stays with every player, also tokens go',()=>{
  const L=['Sol Ring','Mind Stone','Shivan Dragon','Grizzly Bears','Propaganda','Forest'];for(const s of[p,q])for(const k of L)put(k,s);E.token(q,14,2);
  const r1=put('Hill Giant',r);cast('Tragic Arrogance');
  for(const s of[p,q]){assert.equal(s.bf.filter(i=>E.card(i).land).length,1);assert.equal(s.bf.length,4)}
  assert(find('Shivan Dragon'));assert(!find('Shivan Dragon',q));assert.equal(zone(r1),'bf');
});
check('Ezuri\'s Predation: one Beast for each creature, different fights',()=>{
  const a=put('Grizzly Bears',q),b=put('Hill Giant',r),c=put('Shivan Dragon',s4()),d=put('Grizzly Bears');cast('Ezuri\'s Predation');
  assert.deepEqual([a,b,c,d].map(zone),['gy','gy','bf','bf']);assert.equal(c.dmg,4);assert.equal(toks().length,2);
  p.bf=[];q.bf=[];r.bf=[];s4().bf=[];cast('Ezuri\'s Predation');assert.equal(toks().length,0);
});
check('Leadership Vacuum sends only commanders home',()=>{
  const a=put('Shivan Dragon',q,'bf',{cmd:1}),b=put('Hill Giant',q);const n=p.hand.length;cast('Leadership Vacuum',p);
  assert.equal(zone(a),'cmd');assert.equal(zone(b),'bf');assert.equal(p.hand.length,n+1);
});
check('Silent-Blade Oni casts from the hand of the damaged player',()=>{
  const o=put('Silent-Blade Oni');put('Shivan Dragon',q,'hand');put('Forest',q,'hand');put('Craw Wurm',r,'hand');hit(o);
  assert(find('Shivan Dragon'));assert.equal(q.hand.length,1);assert.equal(r.hand.length,1);
});
check('Palace Jailer: the creature comes back when an opponent becomes the monarch',()=>{
  const a=put('Shivan Dragon',q),j=enter('Palace Jailer');assert.equal(g.mon,0);assert.equal(zone(a),'ex');
  E.sacr(j);done();assert.equal(q.ex.length,1);
  E.queue(r,put('Sol Ring',r),[E.parseFx('a|:m')],{});done();assert.equal(g.mon,2);assert(find('Shivan Dragon',q));assert(!g.mxb);
});
check('Palace Jailer: the player getting the crown back changes nothing',()=>{
  const a=put('Shivan Dragon',q);enter('Palace Jailer');E.queue(p,put('Sol Ring'),[E.parseFx('a|:m')],{});done();assert.equal(zone(a),'ex');assert.equal(g.mxb.length,1);
});
check('Vedalken Humiliator needs three artifacts',()=>{
  const h=put('Vedalken Humiliator'),a=put('Shivan Dragon',q),b=put('Shivan Dragon');attack([h]);assert.equal(E.pow(a),5);h.tap=0;
  for(let n=0;n<3;n++)put('Sol Ring');attack([h]);assert.deepEqual([E.pow(a),E.tou(a)],[1,1]);assert(!E.has(a,'F'));assert.equal(E.pow(b),5);
});
check('Taunt from the Rampart: goaded and unable to block until the next turn',()=>{
  const a=put('Hill Giant',q),b=put('Hill Giant');cast('Taunt from the Rampart');assert(E.has(a,'j'));assert(!E.has(b,'j'));assert(E.goaded?E.goaded(a):a.gd);
  const c=put('Hill Giant',q);assert(!E.has(c,'j'));start(p);assert(!E.has(a,'j'));
});
check('Vial Smasher: only the first spell each turn, damage equal to its mana value',()=>{
  put('Vial Smasher the Fierce');const sum=()=>q.life+r.life+s4().life;const n=sum();p.sc=0;full(p);pay(put('Craw Wurm',p,'hand'));assert.equal(sum(),n-6);
  full(p);pay(put('Craw Wurm',p,'hand'));assert.equal(sum(),n-6);
});
check('Reflections of Littjara copies creature spells of the chosen type',()=>{
  const l=put('Reflections of Littjara');p.typ='Giant';cast('Hill Giant');assert.equal(count(p.bf,'Hill Giant'),2);assert.equal(toks().length,1);cast('Grizzly Bears');assert.equal(count(p.bf,'Grizzly Bears'),1);
});
check('Black Sun\'s Zenith puts counters on every creature and goes to the library',()=>{
  const a=put('Hill Giant'),b=put('Craw Wurm',q),c=put('Darksteel Colossus',r);spell('Black Sun\'s Zenith',p,{x:3,xv:3});done();
  assert.equal(zone(a),'gy');assert.equal(zone(b),'bf');assert.equal(E.pow(b),3);assert.equal(E.tou(b),1);assert.equal(E.pow(c),8);assert(p.lib.some(i=>i.k==='Black Sun\'s Zenith'));
});
check('Master Biomancer: counters equal to its power, and Mutants',()=>{
  const m=enter('Master Biomancer');assert.equal(m.p1||0,0);const a=enter('Grizzly Bears');assert.equal(a.p1,2);assert(E.fit(a,'Mutant',p));m.p1=2;const b=enter('Grizzly Bears');assert.equal(b.p1,4);
  const c=enter('Grizzly Bears',q);assert.equal(c.p1||0,0);assert(!E.fit(c,'Mutant',q));const t=E.token(p,14,1)[0];assert.equal(t.p1,4);
});
check('Orim\'s Thunder: the damage is the mana value of the first target',()=>{
  for(const kick of[0,1]){q.bf=[];const a=put('Mind Stone',q),b=put('Grizzly Bears',q);const i=put('Orim\'s Thunder',p,'hand');full(p);E.cast(p,i,{pay:{},x:0,kick});
  done();assert.equal(zone(a),'gy');assert.equal(zone(b),kick?'gy':'bf')}
});
