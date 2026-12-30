// Requests 216 to 219: alternative costs with taxes and reductions, "for the first time each turn", conditions decided while an effect
// resolves ("E if C. Otherwise, E2"), more counts. Computer side; a person: tests/server/learning-216.test.mjs. Run from src after the build.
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

// ---- 216: an alternative cost replaces the mana cost only
check('Taxes and reductions count for an alternative cost',()=>{
  assert.equal(alt('Mulldrifter','2U'),'2/U');put('Sphere of Resistance',q);assert.equal(alt('Mulldrifter','2U'),'3/U');
  assert.equal(alt('Zurgo Bellstriker','1R'),'2/R');put('Thalia, Guardian of Thraben',q);
  assert.equal(alt('Mulldrifter','2U'),'3/U','Thalia leaves creature spells alone');assert.equal(alt('Faithless Looting','2R'),'4/R');
  put('Goblin Electromancer');assert.equal(alt('Faithless Looting','2R'),'3/R');assert.equal(alt('Cyclonic Rift','6U'),'7/U');
});
check('A face-down spell is a colorless creature spell without a name',()=>{
  put('Thalia, Guardian of Thraben',q);assert.equal(alt('Exalted Angel','3','hand',{},true),'3/');
  put('Sphere of Resistance',q);assert.equal(alt('Exalted Angel','3','hand',{},true),'4/');
});
check('The commander tax is paid on top of an alternative cost',()=>{
  const c=put('Zurgo Bellstriker',p,'cmd',{cmd:1});p.tax={[c.id]:4};const x=E.costOf(p,c,'1R');assert.equal(x.cost.g+x.extra,5);
});
check('The computer can cast for an alternative cost only when it can pay the tax too',()=>{
  lands('Island',3);const m=put('Mulldrifter',p,'hand');assert(E.canCast(p,m),'evoke for {2}{U}');
  put('Sphere of Resistance',q);assert(!E.canCast(p,m));lands('Island',1);assert(E.canCast(p,m));
});
check('Flashback from the graveyard pays the tax and gets the reduction',()=>{
  lands('Mountain',3);const l=put('Faithless Looting',p,'gy');const can=()=>E.moves(p).some(m=>JSON.stringify(m).includes('"id":'+l.id+',')||m.i?.id===l.id||m.g?.i?.id===l.id);
  assert(E.gyCast(p,l),'three lands');
  put('Thalia, Guardian of Thraben',q);assert(!E.gyCast(p,l));put('Goblin Electromancer');assert(E.gyCast(p,l));
});
check('Madness costs one more with a tax on spells',()=>{
  lands('Mountain',1);const f=put('Fiery Temper',p,'hand');put('Hill Giant',q);
  put('Thalia, Guardian of Thraben',q);E.move(f,'gy');flush();assert.equal(p.gy.length+p.ex.length,1);assert.equal(q.life,40);assert.equal(q.bf.length,2);
  p.bf.forEach(i=>i.tap=0);
});
check('A reduction covers X and the kicker, never the colored part',()=>{
  put('Goblin Electromancer');lands('Mountain',3);const f=put('Blaze',p,'hand'),c=E.canCast(p,f);assert(c);assert.equal(c.x,3,'{X}{R} with three lands and {1} less');
});

// ---- "for the first time each turn"
check('"For the first time each turn" triggers an additional time, "only once each turn" does not',()=>{
  put('Isshin, Two Heavens as One');const a=put('Aurelia, the Warleader');g.xc=0;attack([a]);assert.equal(g.xc,2);
  const f=E.card({k:'Whispering Snitch'}).fx[0];assert.equal(f.cnd,'o1!f');
});

// ---- 217: conditions
check('Otherwise: exactly one of the two happens, even when the first changes the condition',()=>{
  const e=put('Cosmos Elixir');p.life=40;ends();assert.equal(p.life,42);assert.equal(p.hand.length,0);
  ends();assert.equal(p.life,42);assert.equal(p.hand.length,1);
  const s=put('Hill Giant');E.queue(p,s,[E.parseFx('e?>#lfe!41:L,5,Y'),E.parseFx('e?>^#lfe!41:H,9')]);flush();assert.equal(p.life,37,'losing life does not make the second part true');
});
check('Gravelighter: a creature died this turn, or each player sacrifices one',()=>{
  put('Grizzly Bears');put('Grizzly Bears',q);enter('Gravelighter');assert.equal(p.hand.length,0);assert.equal(q.bf.length,0);assert.equal(p.bf.length,1);
  enter('Gravelighter');assert.equal(p.hand.length,1);
});
check('Greatest power, toughness and mana value: ties count, someone else’s bigger one does not',()=>{
  put('High Score');put('Triumph of Ferocity');ends();assert.equal(p.hand.length,0,'no creature at all');
  put('Hill Giant');put('Hill Giant',r);ends();assert.equal(p.hand.length,1);upkeep(p);assert.equal(p.hand.length,2);
  put('Craw Wurm',q);ends();upkeep(p);assert.equal(p.hand.length,2);
  p.bf=[];p.hand=[];put('Padeem, Consul of Innovation');put('Sol Ring');put('Sol Ring',q);upkeep(p);assert.equal(p.hand.length,1);put('Gilded Lotus',q);upkeep(p);assert.equal(p.hand.length,1);
});
check('"That player has N or fewer cards in hand" looks at the player whose upkeep it is',()=>{
  put('Lavaborn Muse');q.hand=[];for(let n=0;n<3;n++)put('Forest',r,'hand');
  upkeep(q);assert.equal(q.life,37);upkeep(r);assert.equal(r.life,40);r.hand.pop();upkeep(r);assert.equal(r.life,37);upkeep(p);assert.equal(p.life,40);
});
check('Ghirapur Orrery: only a player without cards draws three',()=>{
  put('Ghirapur Orrery');upkeep(q);assert.equal(q.hand.length,3);upkeep(q);assert.equal(q.hand.length,3);assert.equal(p.hand.length,0);
});
check('Queen Marchesa: an Assassin only while an opponent is the monarch',()=>{
  put('Queen Marchesa');g.mon=null;upkeep(p);assert.equal(tokens(p),0);g.mon=p.i;upkeep(p);assert.equal(tokens(p),0);g.mon=r.i;upkeep(p);assert.equal(tokens(p),1);
});
check('Life lost this turn: one player must have lost enough, all players count for "a player"',()=>{
  put('Sygg, River Cutthroat');const k=put('Knight of the Ebon Legion');q.lost=2;r.lost=2;ends();assert.equal(p.hand.length,0);r.lost=3;ends();assert.equal(p.hand.length,1);
  assert(!k.p1);p.lost=4;ends();assert.equal(E.pow(k),2);
});
check('Field of the Dead: seven lands with different names',()=>{
  const f=put('Field of the Dead');for(const n of ['Forest','Island','Swamp','Mountain','Plains'])put(n);enter('Forest');assert.equal(tokens(p),0);enter('Command Tower');assert.equal(tokens(p),1);
});
check('Two halves of a Desert condition: on the battlefield or in the graveyard',()=>{
  const c=put('Sidewinder Naga'),was=E.pow(c);put('Desert',p,'gy');assert.equal(E.pow(c),was+1);p.gy=[];put('Desert');assert.equal(E.pow(c),was+1);p.bf=[c];put('Desert',q);assert.equal(E.pow(c),was);
});
check('Legate: free only when an opponent has the one land and you the other',()=>{
  const l=put('Kyren Legate',p,'hand');put('Mountain').tap=1;assert(!E.canCast(p,l));put('Plains',q);assert(E.canCast(p,l));p.bf=[];assert(!E.canCast(p,l));
});
check('Compelling Deterrence: only the owner’s side discards, and only with a Zombie',()=>{
  const b=put('Grizzly Bears',q);for(let n=0;n<2;n++)put('Forest',q,'hand');
  const run=()=>{const s=E.card({k:'Compelling Deterrence'}).fx;const it={g:g.nid++};for(const f of s)if(f.op==='K')E.apply({...f,tg:q.bf[0].id},p,null,undefined,it);else E.apply(f,p,null,undefined,it)};
  run();assert.equal(q.hand.length,3);assert.equal(q.gy.length,0);
  put('Grizzly Bears',q);put('Walking Corpse');run();assert.equal(q.gy.length,1);assert.equal(p.hand.length,0);
});

// ---- 218: amounts
check('Creatures that went to your graveyard: tokens count for Fresh Meat, not for Caller of the Claw',()=>{
  const t=E.token(p,E.TOK.findIndex(x=>x.n==='Saproling'),1);die(t?.[0]||p.bf.at(-1));die(put('Grizzly Bears'));die(put('Grizzly Bears',q));
  assert.equal(E.num('toMyGY',p),2);assert.equal(E.num('diedMineNt',p),1);assert.equal(E.num('diedNt',p),2);
  enter('Caller of the Claw');assert.equal(tokens(p,'Bear'),1);
});
check('A creature you only control goes to its owner’s graveyard',()=>{
  const b=put('Grizzly Bears');b.o=q.i;die(b);assert.equal(E.num('toMyGY',p),0);assert.equal(E.num('toMyGY',q),1);assert.equal(E.num('diedMine',p),1);
});
check('Wolfcaller’s Howl counts opponents with four cards, chroma counts mana symbols',()=>{
  put("Wolfcaller's Howl");for(let n=0;n<4;n++){put('Forest',q,'hand');put('Forest',p,'hand')}put('Forest',r,'hand');upkeep(p);assert.equal(tokens(p),1);
  p.bf=[];put('Goblin Electromancer');const h=enter('Heartlash Cinder');assert.equal(E.pow(h),1+E.num('vR',p));assert(E.num('vR',p)>=2);
});
check('Radiating Lightning and Shockmaw Dragon: only the creatures of that player',()=>{
  const a=put('Savannah Lions'),b=put('Savannah Lions',q),c=put('Savannah Lions',r);
  const d=put('Shockmaw Dragon');E.queue(p,d,E.card(d).fx.filter(f=>f.tr==='h'),{xc:q.i,amt:4});flush();
  assert(!q.bf.includes(b));assert(p.bf.includes(a)&&r.bf.includes(c));
  const it={g:g.nid++};for(const f of E.card({k:'Radiating Lightning'}).fx)E.apply(f.op==='L'?{...f,tf:r.i}:f,p,null,undefined,it);
  assert.equal(r.life,37);assert(!r.bf.includes(c));assert(p.bf.includes(a));
});
check('Siege Dragon: creatures without flying of the defending player, only without a Wall',()=>{
  const d=put('Siege Dragon');put('Grizzly Bears',q);put('Grizzly Bears',r);put('Wind Drake',q);attack([d],1);assert.deepEqual(q.bf.map(i=>i.k),['Wind Drake']);assert.equal(r.bf.length,1);
  g.cb=null;d.tap=0;put('Grizzly Bears',q);put('Wall of Wood',q);attack([d],1);assert.equal(q.bf.length,3);
});
check('Xyris: you and that player draw, nobody else',()=>{
  const x=put('Xyris, the Writhing Storm');E.queue(p,x,E.card(x).fx.filter(f=>f.tr==='h'),{xc:q.i,amt:3});flush();assert.equal(p.hand.length,3);assert.equal(q.hand.length,3);assert.equal(r.hand.length,0);assert(tokens(p)>=2);
});

// ---- 219
check('Plaguecrafter: who has nothing to sacrifice discards',()=>{
  put('Grizzly Bears',q);for(const s of [q,r])for(let n=0;n<2;n++)put('Forest',s,'hand');
  enter('Plaguecrafter');assert.equal(q.hand.length,2);assert.equal(q.gy.length,1);assert.equal(r.hand.length,1);assert.equal(p.hand.length,0);
});
check('Basandra: nobody casts during combat, everybody outside of it',()=>{
  put('Basandra, Battle Seraph');lands('Mountain',2);const s=put('Lightning Bolt',p,'hand');put('Mountain',q);const t=put('Lightning Bolt',q,'hand');
  assert(E.canCast(p,s)&&E.canCast(q,t));g.step='declareAttackers';g.cb={p:0,atks:[],bl:{},s:0};assert(!E.canCast(p,s));assert(!E.canCast(q,t));
});
check('Staff of the Storyteller: one counter for several tokens, none for a Treasure',()=>{
  const s=put('Staff of the Storyteller'),n=()=>E.cnt(s,'qc');g.ev=1;const ix=x=>E.TOK.findIndex(t=>t.n===x);E.token(p,ix('Saproling'),3);flush();assert.equal(n(),1);g.ev++;E.token(p,ix('Treasure'),2);flush();assert.equal(n(),1);g.ev++;E.token(q,ix('Saproling'),2);flush();assert.equal(n(),1);
});
check('Champion of Stray Souls goes on top of the library from the graveyard',()=>{
  const c=put('Champion of Stray Souls',p,'gy');E.apply(E.parseFx('g5BB|:bre,t'),p,c,undefined,{id:c.id});assert.equal(p.lib[0].k,'Champion of Stray Souls');assert.equal(p.gy.length,0);
});
check('Xyris and Leela: the first card of the draw step does not count, every other card does',()=>{
  put('Xyris, the Writhing Storm');const l=put('Leela, Sevateem Warrior');E.draw(q,1);flush();assert.equal(tokens(p),1,'outside of the draw step the first card counts');
  g.active=q.i;g.step='draw';g.turns++;E.draw(q,1);flush();assert.equal(tokens(p),1);E.draw(q,2);flush();assert.equal(tokens(p),3);assert.equal(l.p1,3);
  E.draw(r,1);flush();assert.equal(tokens(p),4,'not the draw step of that player');E.draw(p,1);flush();assert.equal(tokens(p),4);
  g.active=r.i;g.turns++;E.draw(r,1);flush();assert.equal(tokens(p),4);
});
check('Cantankerous Captain and Thickest in the Thicket: "that creature" is the target',()=>{
  const c=put('Cantankerous Captain'),w=put('Craw Wurm');event('bc',p);assert.equal([c,w].filter(i=>E.has(i,'M')).length,1);
  const b=[c,w].find(i=>E.has(i,'M'));assert.equal(E.pow(b),E.card(b).p*1+1);
  p.bf=[];const x=put('Craw Wurm');enter('Thickest in the Thicket');assert.equal(x.p1,6);
});
console.log(tests+' checks passed');
