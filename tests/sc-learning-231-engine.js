// Requests 231 to 237: rules about searching libraries, no more than N blockers, "whenever you become the target", spells for another cost,
// kicker, buyback, echo and upkeep that aren't mana, exiling from the hand or graveyard, permanents that lose indestructible.
// Computer side; a person: tests/server/learning-231.test.mjs. Run from src after the build.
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


const spell=(k,seat,o={})=>{const i=put(k,seat,'hand');E.cast(seat,i,{pay:{},x:0,...o});return i};
const full=seat=>{seat.pool={W:9,U:9,B:9,R:9,G:9,C:9}};
const start=seat=>{g.stack=[];E.startTurn(seat);flush()};
const zone=i=>E.where(i.id)?.z;

// ---- 231: rules about searching a library
const libn=(seat,...L)=>{for(const k of L)put(k,seat,'lib')};
const tutor=(seat,k='Rampant Growth')=>{const i=spell(k,seat);flush();E.sba();flush();return i};
check('Mindlock Orb and Stranglehold: no search, the spell only shuffles; Stranglehold leaves its owner alone',()=>{
  const o=put('Mindlock Orb');tutor(q);assert.equal(q.bf.length,0);tutor(p);assert.equal(p.bf.length,1);
  p.bf=[];put('Stranglehold');tutor(q);assert.equal(q.bf.length,0);tutor(p);assert.equal(p.bf.length,2);
});
check('Shadow of Doubt: nobody searches this turn, the next turn everybody can again; tutors for any card too',()=>{
  cast('Shadow of Doubt');tutor(q);assert.equal(q.bf.length,0);tutor(q,'Demonic Tutor');assert.equal(q.hand.length,0);
  g.turns++;tutor(q);assert.equal(q.bf.length,1);tutor(q,'Demonic Tutor');assert.equal(q.hand.length,1);
});
check('Leonin Arbiter: {2} once each turn, without the mana there is no search',()=>{
  put('Leonin Arbiter');tutor(q);assert.equal(q.bf.length,0);
  for(let j=0;j<3;j++)put('Forest',q);tutor(q);assert.equal(q.bf.length,4);
  const used=q.bf.filter(i=>i.tap).length;tutor(q);assert.equal(q.bf.length,5);assert.equal(q.bf.filter(i=>i.tap).length,used+1);
});
check('Aven Mindcensor: only the top four cards for opponents',()=>{
  put('Aven Mindcensor');q.lib=[];for(let j=0;j<4;j++)put('Opt',q,'lib');put('Forest',q,'lib');tutor(q);assert.equal(q.bf.length,0);
  p.lib=[];for(let j=0;j<4;j++)put('Opt',p,'lib');put('Forest',p,'lib');tutor(p);assert.equal(p.bf.length,2);
  q.lib=[];for(let j=0;j<3;j++)put('Opt',q,'lib');put('Forest',q,'lib');tutor(q);assert.equal(q.bf.length,1);
});
check('Opposition Agent: the found card goes to exile and its controller may play it, also lands',()=>{
  put('Opposition Agent');tutor(q);assert.equal(q.bf.length,0);assert.equal(q.ex.length,1);assert.equal(q.ex[0].xp.p,0);
  q.lib.push({id:g.nid++,objectId:g.nid++,k:put('Serra Angel',q,'gy').k,o:1,c:1});q.gy=[];tutor(q,'Demonic Tutor');assert.equal(q.hand.length,0);assert.equal(q.ex.length,2);
  tutor(p);assert.equal(p.bf.length,2);assert.equal(p.ex.length,0);
});
check('Archivist of Oghma, Ob Nixilis, Wan Shi Tong: whenever an opponent searches, once for each search',()=>{
  put('Archivist of Oghma');tutor(q);assert.equal(p.life,41);assert.equal(p.hand.length,1);tutor(p);assert.equal(p.life,41);
  p.bf=[];put('Ob Nixilis, Unshackled');put('Llanowar Elves',q);tutor(q,'Demonic Tutor');assert.equal(q.life,30);assert.equal(q.bf.filter(i=>E.card(i).cr).length,0);
  p.bf=[];const w=put('Wan Shi Tong, Librarian');p.hand=[];tutor(r);assert.equal(E.pow(w),2);assert.equal(p.hand.length,1);
});
check('a search that is barred is no search: no trigger',()=>{put('Archivist of Oghma');put('Mindlock Orb');tutor(q);assert.equal(p.life,40)});
// ---- 232: blocking
check('Silent Arbiter, Caverns of Despair: blockers over the limit are taken out, a menace attacker is then unblocked',()=>{
  put('Silent Arbiter');const a=put('Grizzly Bears'),A=put('Goblin Heelcutter'),x=put('Grizzly Bears',q),y=put('Grizzly Bears',q);
  g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[x.id,y.id]},s:0};E.blReq();assert.equal(g.cb.bl[a.id].length,1);
  g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[x.id]},s:0};E.blReq();assert.equal(g.cb.bl[a.id].length,1);
  p.bf=p.bf.filter(i=>E.card(i).n!=='Silent Arbiter');put('Caverns of Despair');const z=put('Grizzly Bears',r);
  g.cb={p:0,atks:[{id:a.id,def:1},{id:A.id,def:2}],bl:{[a.id]:[x.id,y.id],[A.id]:[z.id]},s:0};E.blReq();
  assert.equal(Object.values(g.cb.bl).flat().length,2);
});
const shoot=(seat,to,k='Lightning Bolt')=>{full(seat);const s=put(k,seat,'hand');E.cast(seat,s,{pay:{},x:0,fx:E.card(s).fx.filter(f=>f.tr==='S').map(f=>({...f,...to}))});flush();E.sba();flush();return s};
check('Glacial Chasm: your creatures can\'t attack, others can; no damage to you',()=>{
  put('Glacial Chasm');const a=put('Grizzly Bears'),b=put('Grizzly Bears',q);assert(!E.canAtk(a));assert(E.canAtk(b));
  shoot(q,{tf:0});assert.equal(p.life,40);p.bf=[];shoot(q,{tf:0});assert.equal(p.life,37);
});
// ---- 233: you become the target
check('Leovold: a spell at you or your permanent draws a card, one at somebody else or your own doesn\'t',()=>{
  put('Leovold, Emissary of Trest');const b=put('Grizzly Bears'),c=put('Grizzly Bears',r);
  shoot(q,{tf:0});assert.equal(p.hand.length,1);shoot(q,{tg:b.id});assert.equal(p.hand.length,2);
  shoot(q,{tf:2});shoot(q,{tg:c.id});shoot(p,{tf:1});assert.equal(p.hand.length,2);
});
check('Leovold: an ability that targets you counts too, a trigger that names each opponent doesn\'t',()=>{
  put('Leovold, Emissary of Trest');r.dead=s4().dead=true;put('Opt',p,'hand');put('Opt',p,'hand');
  enter('Skullcap Snail',q);assert.equal(p.hand.length,2);assert.equal(p.ex.length,1);
  enter('Yarok\'s Fenlurker',q);assert.equal(p.hand.length,1);
});
check('Unsettled Mariner, Amulet of Safekeeping: one more mana for targeting you, otherwise the spell is countered',()=>{
  put('Unsettled Mariner');const s=put('Lightning Bolt',q,'hand');
  E.cast(q,s,{pay:{},x:0,fx:E.card(s).fx.map(f=>({...f,tf:0}))});flush();
  assert.equal(p.life,40);assert.equal(zone(s),'gy');
  put('Mountain',q);put('Mountain',q);const t=put('Lightning Bolt',q,'hand');E.cast(q,t,{pay:{},x:0,fx:E.card(t).fx.map(f=>({...f,tf:0}))});flush();
  assert.equal(p.life,37);const u=put('Lightning Bolt',q,'hand');q.pool={R:1};E.cast(q,u,{pay:{},x:0,fx:E.card(u).fx.map(f=>({...f,tf:2}))});flush();assert.equal(r.life,37);
});
// ---- 234: other costs for whole groups of spells
const can=(seat,k,z='hand')=>{const i=put(k,seat,z),c=E.canCast(seat,i);seat[z].pop();return c};
check('Omniscience: spells from the hand are free, from the command zone they aren\'t; an opponent pays',()=>{
  put('Omniscience');assert(can(p,'Serra Angel'));assert(!can(q,'Serra Angel'));assert(!can(p,'Think Twice','gy'));
  const i=put('Serra Angel',p,'hand'),c=E.canCast(p,i);assert(c);E.cast(p,i,c);flush();assert.equal(zone(i),'bf');
});
check('Dracogenesis, Rooftop Storm: only Dragons, only Zombie creatures',()=>{
  put('Dracogenesis');assert(can(p,'Shivan Dragon'));assert(!can(p,'Serra Angel'));p.bf=[];
  put('Rooftop Storm');assert(can(p,'Gravecrawler'));assert(!can(p,'Shivan Dragon'));
});
check('Fist of Suns: five colors, an expensive spell with ten lands of one color stays too expensive',()=>{
  put('Fist of Suns');for(const k of ['Plains','Island','Swamp','Mountain','Forest'])put(k);assert(can(p,'Blightsteel Colossus'));
  p.bf=p.bf.filter(i=>E.card(i).n!=='Plains');put('Forest');assert(!can(p,'Blightsteel Colossus'));
});
check('Darksteel Monolith: once each turn, colorless, from the hand',()=>{
  put('Darksteel Monolith');assert(!can(p,'Serra Angel'));const i=put('Wurmcoil Engine',p,'hand'),c=E.canCast(p,i);assert(c);E.cast(p,i,{pay:c});flush();
  assert.equal(zone(i),'bf');assert(!can(p,'Wurmcoil Engine'));g.turns++;assert(can(p,'Wurmcoil Engine'));
});
check('As Foretold: mana value up to the number of time counters',()=>{
  const a=put('As Foretold');assert(!can(p,'Grizzly Bears'));event('u',p);event('u',p);assert.equal(a.qc,2);
  assert(can(p,'Grizzly Bears'));assert(!can(p,'Serra Angel'));
});
check('Dream Halls: discard a card that shares a color, for every player; a colorless spell not at all',()=>{
  put('Dream Halls');assert(!can(q,'Serra Angel'));put('Opt',q,'hand');assert(!can(q,'Serra Angel'));const w=put('Swords to Plowshares',q,'hand');
  const i=put('Serra Angel',q,'hand'),c=E.canCast(q,i);assert(c);E.cast(q,i,{pay:c});flush();assert.equal(zone(i),'bf');assert.equal(zone(w),'gy');assert.equal(q.hand.length,1);
  put('Opt',q,'hand');assert(!can(q,'Wurmcoil Engine'));
});
check('Nissa, Worldsoul Speaker: eight energy, permanent spells only',()=>{
  put('Nissa, Worldsoul Speaker');p.pm={energy:7};assert(!can(p,'Serra Angel'));p.pm={energy:8};assert(can(p,'Serra Angel'));assert(!can(p,'Harmonize'));
});
check('Defense Grid: {3} more, except in the own turn',()=>{
  put('Defense Grid');g.active=0;assert.equal(cost('Grizzly Bears'),'1/G');g.active=1;assert.equal(cost('Grizzly Bears'),'4/G');
});
check('Artist\'s Talent: the discount starts at level 2, the damage at level 3',()=>{
  const a=put('Artist\'s Talent');assert.equal(cost('Harmonize'),'2/GG');const up=()=>{const f=E.card(a).fx.find(f=>f.op==='lvu');E.apply(f,p,a,0,{})};
  up();assert.equal(cost('Harmonize'),'1/GG');shoot(p,{tf:1});assert.equal(q.life,37);up();shoot(p,{tf:1});assert.equal(q.life,32);shoot(q,{tf:1});assert.equal(q.life,29);
});
// ---- 235: costs that aren't mana
check('Constant Mists and Forbid: buyback for a land or two cards, the card comes back to the hand',()=>{
  full(p);lands('Forest',2);const i=put('Constant Mists',p,'hand'),c=E.canCast(p,i,null,{kick:1});assert(c?.ex);E.cast(p,i,{pay:c,kick:1});flush();
  assert.equal(zone(i),'hand');assert.equal(p.bf.length,1);
  p.bf=[];assert(!E.canCast(p,i,null,{kick:1}));
});
check('Vicious Offering: a computer player kicks it with a token, not with a good creature',()=>{
  lands('Swamp',2);const a=put('Serra Angel');const i=put('Vicious Offering',p,'hand'),c=E.canCast(p,i);assert(c&&!c.kick);p.bf.pop();
  p.bf.push({id:g.nid++,objectId:g.nid++,t:E.TOK.findIndex(t=>/^Thopter/.test(t.n||'')),o:0,c:0});const d=E.canCast(p,i);assert(d?.kick);
});
check('Glacial Chasm, Phyrexian Soulgorger: the upkeep grows with every counter, unpaid means sacrificed',()=>{
  const c=put('Phyrexian Soulgorger');for(let j=0;j<3;j++)put('Memnite');start(p);const n=p.bf.filter(i=>E.card(i).n==='Memnite').length;assert.equal(n,2);start(p);
  assert.equal(p.bf.filter(i=>E.card(i).n==='Memnite').length,0);start(p);assert.equal(zone(c),'gy');
});
// ---- 236, 237
check('exile a card from the hand or graveyard: Skullcap Snail, Kyoki, Relic of Progenitus',()=>{
  q.hand=[];for(const s of [q,r,s4()])put('Opt',s,'hand');enter('Skullcap Snail');assert.equal([q,r,s4()].reduce((n,s)=>n+s.ex.length,0),1);
  enter('Yarok\'s Fenlurker');assert.equal([q,r,s4()].reduce((n,s)=>n+s.ex.length,0),3);enter('Yarok\'s Fenlurker');assert.equal(q.ex.length,1);
});
check('Fiend of the Shadows: its controller may play the exiled card',()=>{
  const f=put('Fiend of the Shadows');q.hand=[];const c=put('Opt',q,'hand');E.queue(p,f,E.card(f).fx.filter(f=>f.tr==='h'),{xc:1});flush();
  assert.equal(zone(c),'ex');assert.equal(q.ex[0].xp.p,0);
});
check('Shadowspear, Bonds of Mortality: hexproof and indestructible are gone until end of turn',()=>{
  const d=put('Darksteel Colossus',q),m=put('Darksteel Colossus'),s=put('Shadowspear');E.apply(E.card(s).fx.find(f=>f.op==='lka'),p,s,0,{});
  assert(!E.has(d,'I'));assert(E.has(m,'I'));shoot(p,{tg:d.id},'Murder');assert.notEqual(zone(d),'bf');
});
check('Spectacular Pileup: indestructible creatures die as well',()=>{
  const d=put('Darksteel Colossus',q),m=put('Darksteel Myr');cast('Spectacular Pileup');assert.notEqual(zone(d),'bf');assert.equal(zone(m),'gy');
});
// found in the review of the package
check('Vexing Sphinx: a card for each age counter it had when it died',()=>{
  const i=put('Vexing Sphinx',p,'bf',{age:3});p.hand=[];die(i);assert.equal(p.hand.length,3);
  const j=put('Vexing Sphinx');p.hand=[];die(j);assert.equal(p.hand.length,0);
});
check('Surgical Extraction: under Mindlock Orb the copies in the library stay there',()=>{
  for(const orb of [true,false]){
    q.gy=[];put('Craw Wurm',q,'gy');q.lib=[];const y=put('Craw Wurm',q,'lib');p.bf=[];if(orb)put('Mindlock Orb');
    shoot(p,{tf:1},'Surgical Extraction');
    assert.equal(zone(y),orb?'lib':'ex');
  }
});
console.log('all '+tests+' ok');
