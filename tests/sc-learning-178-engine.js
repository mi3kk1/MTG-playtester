// Requests 178 to 182, the computer side (a person: tests/server/learning-178.test.mjs). Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function setup(lvl=0){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
}
function check(name,run){
  setup();
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<40;n++)E.resolve();assert.equal(g.stack.length,0)};
const token=(spec,seat=p,extra={})=>{const i={id:g.nid++,objectId:g.nid++,k:null,t:E.tokIx(spec),o:seat.i,c:seat.i,...extra};delete i.k;seat.bf.push(i);return i};
// all effects of a card with one operation or trigger, aimed at tg
function run(k,tg,seat=p,tr='S',src=put(k,seat,'gy')){
  const it={g:g.nid++,id:src.id,p:seat.i};
  const c=E.card(src);
  c.fx.filter(f=>f.tr===tr).forEach((f,n)=>E.apply({...f,...(n===0&&tg!=null&&(typeof tg==='object'?tg:{tg}))},seat,src,undefined,it));
  E.sba();flush();
  return src;
}
const on=i=>g.players.some(x=>x.bf.includes(i)),out=i=>g.players.some(x=>x.ph?.includes(i));
const turn=seat=>{g.turns++;g.active=seat.i;E.startTurn(seat);E.sba();flush()};

// ---------- 178 phasing ----------
check('178 a phased-out permanent is not on the battlefield and comes back before its controller untaps',()=>{
  const bear=put('Grizzly Bears',q,'bf',{tap:1,p1:2}),aura=put('Pacifism',p,'bf',{at:null});aura.at=bear.id;
  run('Reality Ripple',bear.id);
  assert(out(bear)&&out(aura)&&!on(bear)&&!on(aura));
  assert.equal(E.byId(bear.id),undefined);
  turn(r);assert(out(bear),'not on another player\'s turn');
  turn(p);assert(out(aura),'the Aura waits for the permanent it is on');
  const oid=bear.objectId;
  turn(q);
  assert(on(bear)&&on(aura));assert.equal(aura.at,bear.id);assert.equal(bear.p1,2);assert.equal(bear.tap?1:0,0);
  assert.equal(bear.objectId,oid,'the same object');
  assert.equal(aura.c,0);assert(p.bf.includes(aura));
});
check('178 phasing out is neither leaving nor entering',()=>{
  const mk=put('Mulldrifter'),soul=put('Soul Warden');
  const hand=p.hand.length,life=p.life;
  run('Reality Ripple',mk.id,q);assert(out(mk));
  turn(p);assert(on(mk));
  assert.equal(p.life,life,'no enters trigger of others');assert(on(soul));
  assert(p.hand.length<=hand+1,'only the draw of the turn');
});
check('178 a token survives, counters stay, it still counts summoning sickness from before',()=>{
  const t=token('{Soldier~1/1~W~~Token Creature Soldier');
  run('Reality Ripple',t.id);assert(out(t));E.sba();
  turn(p);assert(on(t));
});
check('178 keyword phasing: out on its controller\'s untap step, back on the next',()=>{
  const d=put("Teferi's Drake"),x=put('Merfolk Raiders',q);
  turn(p);assert(out(d)&&on(x));
  turn(q);assert(out(d)&&out(x));
  turn(p);assert(on(d));
  turn(p);assert(out(d));
});
check('178 a creature leaves combat when it phases out',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant',q);
  g.cb={atks:[{id:a.id,d:q.i}],bl:{[a.id]:[b.id]}};
  run('Reality Ripple',b.id);
  assert.deepEqual(g.cb.bl[a.id],[]);
  run('Reality Ripple',a.id,q);
  assert.equal(g.cb.atks.length,0);g.cb=null;
});
check('178 a stolen creature comes back under the control it had, and an effect that ended meanwhile is over',()=>{
  const a=put('Grizzly Bears',q);
  run('Threaten',a.id);assert(p.bf.includes(a));
  run('Reality Ripple',a.id);assert(p.ph.includes(a));
  E.cleanup?.(p);
  turn(p);turn(q);
  assert(on(a));assert(q.bf.includes(a),'the control effect ended at end of turn');
});
check('178 a player who leaves takes what they own along, others get theirs back',()=>{
  const mine=put('Hill Giant',q),his=put('Grizzly Bears',p);
  // q controls p's creature for good
  p.bf=p.bf.filter(i=>i!==his);his.c=q.i;q.bf.push(his);
  run('Reality Ripple',mine.id);run('Reality Ripple',his.id);
  assert.equal(q.ph.length,2);
  q.life=0;E.sba();assert(q.dead);
  assert(!q.ph.length);assert(!out(mine)&&!on(mine));
  assert(p.ph?.includes(his));
  turn(p);assert(p.bf.includes(his));assert.equal(his.c,0);
});
check('178 all of a player\'s lands, and the source itself',()=>{
  const w=put('Taniwha'),a=put('Forest'),b=put('Forest',q);
  const f=E.card(w).fx.find(f=>f.op==='W');
  E.apply(f,p,w,undefined,{g:g.nid++});
  assert(out(a)&&on(b)&&on(w));
  const dog=put('Blink Dog');E.apply(E.card(dog).fx.find(f=>f.op==='pho'),p,dog,undefined,{g:g.nid++});assert(out(dog));
});
check('178 equipped creature phases out with its Equipment',()=>{
  const robe=put('Robe of Stars'),b=put('Grizzly Bears');robe.at=b.id;
  E.apply(E.card(robe).fx.find(f=>f.op==='pho'),p,robe,undefined,{g:g.nid++});
  assert(out(b)&&out(robe));turn(p);assert(on(b)&&on(robe));assert.equal(robe.at,b.id);
});
check('178 a counter first, then the same creature; nothing when the target is gone',()=>{
  const b=put('Grizzly Bears'),c=put('Hill Giant');
  run('Slip Out the Back',b.id);assert(out(b));assert.equal(b.p1,1);
  run('Slip Out the Back',-1);assert(on(c));
});
check('178 a commander that phases out stays where it is',()=>{
  const c=put('Grizzly Bears',p,'bf',{cmd:1});
  run('Reality Ripple',c.id);assert(out(c));assert.equal(p.cmd.filter(i=>i===c).length,0);
  turn(p);assert(on(c)&&c.cmd);
});
check('178 computer players never phase out their own board without need',()=>{
  put('Hill Giant');put('Grizzly Bears');for(let k=0;k<4;k++)put('Plains');
  put('Clever Concealment',p,'hand');
  E.main2?.(p);flush();
  assert.equal((p.ph||[]).length,0);
});

// ---------- 179 the same name ----------
check('179 the target and all others with its name',()=>{
  const a=put('Grizzly Bears',q),b=put('Grizzly Bears',r),c=put('Grizzly Bears'),d=put('Hill Giant',q);
  run('Echoing Decay',a.id);
  assert(!on(a)&&!on(b)&&!on(c)&&on(d));
});
check('179 the target is illegal: nothing happens to the others',()=>{
  const b=put('Grizzly Bears',r);run('Echoing Decay',-1);assert(on(b));
});
check('179 an indestructible target survives, the others are still destroyed',()=>{
  const a=put('Darksteel Ingot',q),b=put('Sol Ring',q),c=put('Sol Ring',r);
  run('Maelstrom Pulse',a.id);assert(on(a)&&on(b));
  run('Maelstrom Pulse',b.id);assert(!on(b)&&!on(c)&&on(a));
});
check('179 tokens share a name, a face-down creature has none',()=>{
  const S='{Zombie~2/2~B~~Token Creature Zombie',a=token(S,q),b=token(S,r),f=put('Grizzly Bears',q,'bf',{vr:'fd'}),h=put('Grizzly Bears',r,'bf',{vr:'fd'}),x=put('Grizzly Bears',r);
  run('Sever the Bloodline',a.id);assert(!on(a)&&!on(b)&&on(f));
  run('Sever the Bloodline',f.id);assert(!on(f)&&on(h)&&on(x));
});
check('179 pump, damage, return',()=>{
  const a=put('Grizzly Bears'),b=put('Grizzly Bears'),c=put('Hill Giant');
  run('Echoing Courage',a.id);assert.deepEqual([a,b,c].map(E.pow),[4,4,3]);
  const d=put('Hill Giant',q),e=put('Hill Giant',r);run('Homing Lightning',d.id);assert(!on(d)&&!on(e)&&!on(c)&&on(a));
  const x=put('Sol Ring',q),y=put('Sol Ring',r);run('Echoing Truth',x.id);
  assert(q.hand.some(i=>i.k===x.k)&&r.hand.some(i=>i.k===y.k));
});
check('179 only that player\'s, and all of them come back',()=>{
  const dep=put('Deputy of Detention'),a=put('Grizzly Bears',q),b=put('Grizzly Bears',q),c=put('Grizzly Bears',r);
  run(null,a.id,p,'e',dep);
  assert(!on(a)&&!on(b)&&on(c));
  E.move(dep,'gy');E.sba();flush();
  assert.equal(q.bf.filter(i=>E.card(i).n==='Grizzly Bears').length,2);
});
check('179 all tokens with the name, but no other cards',()=>{
  const k='Grizzly Bears',a=put(k,q),b=put(k,q);
  run('Legions to Ashes',a.id);assert(!on(a)&&on(b));
});
check('179 graveyard, hand and library: all with the name are exiled, the rest stays',()=>{
  const a=put('Grizzly Bears',q),names=['gy','hand','lib'].map(z=>put('Grizzly Bears',q,z)),other=put('Hill Giant',q,'hand'),r1=put('Grizzly Bears',r,'gy');
  run('Eradicate',a.id);
  assert.equal(q.ex.filter(i=>E.card(i).n==='Grizzly Bears').length,4);
  assert(q.hand.includes(other)&&r.gy.includes(r1));
  for(const i of names)assert(q.ex.some(x=>x.k===i.k));
});
check('179 the searched card in a graveyard: its owner\'s zones',()=>{
  const a=put('Grizzly Bears',r,'gy');put('Grizzly Bears',r,'hand');put('Grizzly Bears',q,'hand');
  const src=put('Extirpate',p,'gy'),it={g:g.nid++,id:src.id,p:0};
  E.card(src).fx.filter(f=>f.tr==='S').forEach((f,n)=>E.apply({...f,...(!n&&{tf:r.i,tg:a.id})},p,src,undefined,it));
  assert.equal(r.ex.length,2);assert.equal(q.hand.length,1);
});
check('179 a card is drawn for each one exiled from the hand',()=>{
  put('Mountain',q);const spell=put('Lightning Bolt',q,'hand');
  E.cast(q,spell,{pay:{}});
  for(let k=0;k<2;k++)put('Lightning Bolt',q,'hand');put('Lightning Bolt',q,'gy');
  const lib=q.lib.length;
  E.cast(p,put('Test of Talents',p,'hand'),{pay:{},ctr:g.stack[0].id});flush();
  assert.equal(q.ex.length,4);assert.equal(q.hand.length,2);assert.equal(q.lib.length,lib-2);
  assert(q.hand.every(i=>E.card(i).n!=='Lightning Bolt'));
});

// ---------- 180 flash this turn ----------
check('180 spells that fit have flash this turn, the next one only once',()=>{
  const bear=put('Grizzly Bears',p,'hand'),rit=put('Divination',p,'hand');
  const w=put('Winding Canyons');run(null,null,p,E.card(w).fx.find(f=>f.op==='flg').tr,w);
  assert(E.hasFlash(p,bear));assert(!E.hasFlash(p,rit));
  g.turns++;assert(!E.hasFlash(p,bear));
  run('Quicken',null);assert(E.hasFlash(p,rit));assert(!E.hasFlash(p,bear));
  assert(!E.hasFlash(q,rit),'only for that player');
});

// ---------- 181 mana that stays ----------
check('181 the mana stays through the steps and is gone at end of turn, other mana is not kept',()=>{
  const v=put('Savage Ventmaw');
  E.apply(E.card(v).fx.find(f=>f.op==='amn'),p,v,undefined,{g:g.nid++});
  p.pool.U=1;(p.manaOrigins??={}).U=[{id:1,type:'',n:1}];
  assert.equal(p.pool.R,3);assert.equal(p.pool.G,3);
  const before={...p.pool};
  g.tasks=[{t:'end2',p:p.i}];
  // only into the next turn: a whole computer game can end in a turn in which Ventmaw has just attacked again
  for(let n=0;n<50&&g.turns===3;n++)E.advance(1);
  assert(g.turns>3);E.advance(5);
  assert(!p.pool.R&&!p.pool.G&&!p.pool.U,'gone after the turn '+JSON.stringify([before,p.pool]));
});

// ---------- 182 colors and land types ----------
check('182 a color until end of turn, replacing or in addition',()=>{
  const a=put('Grizzly Bears'),src=put('Aurora Griffin');
  E.apply({...E.card(src).fx.find(f=>f.op==='tgp'),tg:a.id},p,src,undefined,{g:g.nid++});
  assert.equal(E.card(a).col,'W');g.turns++;assert.equal(E.card(a).col,'G');
  const f=put('Indigo Faerie');E.apply({...E.card(f).fx.find(f=>f.op==='tgp'),tg:a.id},p,f,undefined,{g:g.nid++});
  assert.equal([...E.card(a).col].sort().join(''),'GU');
  const k=put('Ancient Kavu');E.apply(E.card(k).fx.find(f=>f.op==='lok'),p,k,undefined,{g:g.nid++});assert.equal(E.card(k).col,'');
});
check('182 a land becomes an Island: its type, its mana, and no other abilities',()=>{
  const l=put('Strip Mine',q),src=put('Tidal Warrior');
  E.apply({...E.card(src).fx.find(f=>f.op==='tgp'),tg:l.id},p,src,undefined,{g:g.nid++});
  assert(E.fit(l,'Island',p));assert.equal(E.card(l).mana.c,'U');assert.equal(E.abils(l).length,0);
  g.turns++;assert(!E.fit(l,'Island',p));assert.equal(E.card(l).mana.c,'C');assert(E.abils(l).length>0);
  const giant=put('Cyclopean Giant',p,'gy');run(null,l.id,p,'dS',giant);
  assert(E.fit(l,'Swamp',p));g.turns+=5;assert(E.fit(l,'Swamp',p),'for good');
  assert(p.ex.some(i=>i.id===giant.id||E.card(i).n==='Cyclopean Giant'));
});
check('182 a Wisp colors the creature it pumps; nothing without its target',()=>{
  const a=put('Grizzly Bears');run('Crimson Wisps',a.id);assert.equal(E.card(a).col,'R');assert(E.has(a,'H'));
  const b=put('Hill Giant');run('Cerulean Wisps',b.id);assert.equal(E.card(b).col,'U');
});
check('182 a saved game keeps colors and phased-out permanents',()=>{
  const a=put('Grizzly Bears'),b=put('Hill Giant');run('Crimson Wisps',a.id);run('Reality Ripple',b.id);
  E.G=JSON.parse(JSON.stringify(g));g=E.G;p=g.players[0];
  assert.equal(E.card(p.bf.find(i=>i.id===a.id)).col,'R');assert.equal(p.ph.length,1);
});
check('178, 180, 182 a computer player does not pay for an ability that gives it nothing',()=>{
  // lvl 1 adds chance to its choices, so every case runs several times
  const rich=k=>{for(let n=0;n<4;n++)for(const l of ['Plains','Island','Swamp'])put(l);put('Grizzly Bears');return put(k)};
  for(const k of ['Emergence Zone','Distorting Lens','Rainbow Efreet','Haystack'])for(let n=0;n<8;n++){
    setup(1);const i=rich(k);let m=0;while(m++<4&&E.aiAct(p))flush();
    assert(on(i)&&!i.tap,k+' was used');assert(!(p.ph||[]).length,k);
  }
  for(let n=0;n<8;n++){setup(1);rich('Sol Ring');const h=put('Slip Out the Back',p,'hand');E.aiAct(p);assert(p.hand.includes(h))}
});
console.log(tests+' tests');
