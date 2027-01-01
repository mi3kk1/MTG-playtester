// Requests 199 and 200, the computer side (a person: tests/server/learning-199.test.mjs). Run from src after the build.
const E=require('../src/engine.js'),assert=require('node:assert/strict');
const {preList}=require('./test-decks.js');
E.loadDB(require('node:fs').readFileSync('cards.txt','utf8'));
let g,p,q,r,s,tests=0;
function check(name,run){
  E.newGame(['A','B','C','D'].map(name=>({name,ai:true,deck:E.parseDeck(preList('rith'))})),{lvl:0,stop:'smart',start:'rnd'});
  g=E.G;g.active=0;g.turns=3;g.prompts=[];g.tasks=[];g.step='precombatMain';g.at=1;
  for(const seat of g.players)Object.assign(seat,{bf:[],hand:[],gy:[],ex:[],tr:[],em:[],pool:{},land:0,life:40});
  [p,q,r,s]=g.players;
  try{run();console.log(++tests,name)}catch(e){console.error(name);throw e}
}
function put(k,seat=p,z='bf',extra={}){
  assert(E.find(k),k);
  const i={id:g.nid++,objectId:g.nid++,k,o:seat.i,c:seat.i,...extra};
  seat[z].push(i);
  return i;
}
const flush=()=>{for(let n=0;g.stack.length&&n<60;n++)E.resolve();assert.equal(g.stack.length,0)};
const token=(spec,seat=p,extra={})=>{const i={id:g.nid++,objectId:g.nid++,k:null,t:E.tokIx(spec),o:seat.i,c:seat.i,...extra};delete i.k;seat.bf.push(i);return i};
// all effects of a card with one trigger, the first one aimed at tg
function run(k,tg,seat=p,tr='S',src=put(k,seat,'gy'),it={}){
  it={g:g.nid++,id:src.id,p:seat.i,...it};
  E.card(src).fx.filter(f=>f.tr===tr||tr==='a'&&f.tr[0]==='a').forEach((f,n)=>E.apply({...f,...(n===(it.at||0)&&tg!=null&&(typeof tg==='object'?tg:{tg}))},seat,src,undefined,it));
  E.sba();flush();
  return src;
}
const on=i=>g.players.some(x=>x.bf.includes(i)),name=i=>E.card(i).n;
const turn=seat=>{g.turns++;g.active=seat.i;E.startTurn(seat);E.sba();flush()};
const kill=i=>{E.move(i,'gy');E.sba();flush()};


const main=seat=>{g.active=seat.i;g.step='precombatMain';g.stack=[];g.tasks=[]};
const ab=(i,op)=>E.abils(i).find(f=>f.op===op&&f.tr!=='N');

// ---------- 199 abilities at sorcery speed ----------
check('199 equip, loyalty, level up, outlast, station and saddle only in the own main phase with an empty stack',()=>{
  p.pool={C:9,W:9,U:9,R:9,G:9,B:9};put('Hill Giant');
  for(const [k,op,extra] of [['Bonesplitter','at'],['Ajani Goldmane','H',{loy:4}],['Brimstone Mage','qc'],['Abzan Falconer','P'],['Alacrian Jaguar','sdl'],['Komainu Battle Armor','at']]){
    const i=put(k,p,'bf',extra),f=ab(i,op);assert(f,k);
    main(p);assert(E.abil(p,i,f),k+' in the main phase');
    main(q);assert(!E.abil(p,i,f),k+' in the turn of another player');
    main(p);g.stack=[{id:1,c:put('Lightning Bolt',q,'gy'),p:1,fx:[]}];assert(!E.abil(p,i,f),k+' with a spell on the stack');
    main(p);g.cb={atks:[]};assert(!E.abil(p,i,f),k+' in combat');g.cb=null;
  }
});
check('199 an attach ability that is not equip still works at any time',()=>{
  p.pool={B:9};put('Hill Giant');const i=put('Cranial Plating'),f=E.abils(i).find(f=>f.op==='at'&&f.tr[0]==='a');assert(f);
  main(q);assert(E.abil(p,i,f));
});
check('199 Leonin Shikari frees equip only for its controller; Teferi only himself',()=>{
  p.pool={C:9};put('Hill Giant');const i=put('Bonesplitter'),s=put('Leonin Shikari',q);
  main(q);assert(!E.abil(p,i,ab(i,'at')));E.move(s,'gy');put('Leonin Shikari');assert(E.abil(p,i,ab(i,'at')));
  const a=put('Ajani Goldmane',p,'bf',{loy:4}),t=put('Teferi, Master of Time',p,'bf',{loy:3});
  assert(!E.abil(p,a,ab(a,'H')));assert(E.abil(p,t,ab(t,'D')));
  E.payAbil(p,t,E.abil(p,t,ab(t,'D')));assert(!E.abil(p,t,ab(t,'D')),'once each turn');
  g.turns++;assert(E.abil(p,t,ab(t,'D')),'again in the next turn of anybody');
});
check('199 the emblem of Teferi, Temporal Archmage frees every planeswalker',()=>{
  const a=put('Ajani Goldmane',p,'bf',{loy:4});main(q);assert(!E.abil(p,a,ab(a,'H')));
  run('Teferi, Temporal Archmage',null,p,'L-10');assert(E.abil(p,a,ab(a,'H')));assert(!q.em.length);
});
check('199 The Wandering Emperor: only in the turn it entered, and it exiles only a tapped creature',()=>{
  const e=put('The Wandering Emperor',p,'bf',{loy:4,ent:g.turns}),f=ab(e,'O');main(q);assert(E.abil(p,e,f));
  g.turns++;assert(!E.abil(p,e,f));
  const x=put('Serra Angel',q),k=E.card(e).fx.find(f=>f.op==='K');
const aim=()=>E.aim(p,[{...k}],{self:e})?.[0]?.tg;
  assert.notEqual(aim(),x.id);x.tap=1;assert.equal(aim(),x.id);
});

check('199 unearth, embalm and eternalize only as a sorcery; flashback of an instant at any time',()=>{
  p.pool={C:9,W:9,U:9,R:9,G:9,B:9};
  for(const [k,free] of [['Archfiend of Sorrows',0],['Anointer Priest',0],['Adorned Pouncer',0],['Think Twice',1]]){
    const i=put(k,p,'gy');const ok=()=>{const f=E.card(i).fx.find(f=>f.tr[0]==='g');return f?E.abil(p,i,f):E.gyCast(p,i)}; // embalm and eternalize are abilities
    main(p);assert(ok(),k);main(q);assert.equal(!!ok(),!!free,k);
  }
});
// ---------- 200 reconfigure ----------
check('200 a creature with reconfigure is no creature while attached and one again afterwards',()=>{
  const i=put('Komainu Battle Armor'),b=put('Hill Giant');
  assert(E.card(i).cr);assert(E.canAtk(i));E.attach(i,b);
  assert(!E.card(i).cr);assert(!E.canAtk(i));assert(/Equipment/.test(E.card(i).t));assert.equal(E.pow(b),5);
  run('Komainu Battle Armor',null,p,'a4|',i);assert(E.card(i).cr);assert.equal(i.at,null);assert.equal(E.pow(b),3);
});
check('200 it survives a sweep while attached and is a creature again when its host dies',()=>{
  const i=put('Komainu Battle Armor'),b=put('Hill Giant');E.attach(i,b);
  kill(b);assert(on(i));assert(E.card(i).cr);assert(E.pow(i)===2);
});
