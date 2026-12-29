// Loyalty, equip and reconfigure at sorcery speed for the computer (a person: tests/server/sorcery-speed.test.mjs). Run from src after the build.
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
const kill=i=>{E.move(i,'gy');E.sba();flush()};
const may=(i,tr)=>!!E.abil(p,i,E.card(i).fx.find(f=>f.tr===tr));
check('equip and loyalty: not in the turn of an opponent, not in combat, not with something on the stack',()=>{
  put('Grizzly Bears');p.pool={C:9,W:9,U:9};
  const e=put('Bonesplitter'),a=put('Ajani Goldmane',p,'bf',{loy:4}),t=put('Teferi, Master of Time',p,'bf',{loy:3}),b=put('Ainok Bond-Kin');
  const L=()=>[may(e,'q1|'),may(a,'L+1'),may(b,'a1W|T'),may(t,'L+1')].map(Number).join('');
  assert.equal(L(),'1111');
  g.active=1;assert.equal(L(),'0001');g.active=0;
  g.cb={p:0,atks:[],bl:{}};assert.equal(L(),'0001');g.cb=null;
  g.stack=[{id:g.nid++,p:1,k:'Shock',n:'Shock',fx:[]}];assert.equal(L(),'0001');g.stack=[];
  const s=put('Leonin Shikari');g.active=1;assert.equal(L(),'1001');kill(s);assert.equal(L(),'0001');
});
check('a computer player still uses planeswalkers and equips in its main phase',()=>{
  const b=put('Grizzly Bears'),e=put('Bonesplitter'),a=put('Ajani Goldmane',p,'bf',{loy:4});
  for(let n=0;n<3;n++)put('Plains');
  g.tasks=[{t:'main',p:0,n:0},{t:'stp',k:3,p:0}];E.advance(12);
  assert(a.used,'loyalty');assert.equal(e.at,b.id);
});
check('reconfigure: the attached card is no creature, can not attack and comes back',()=>{
  const b=put('Grizzly Bears'),k=put('Komainu Battle Armor');
  assert(E.canAtk(k));k.at=b.id;
  assert(!E.card(k).cr);assert.equal(E.card(k).t,'Artifact Equipment');assert(!E.canAtk(k));assert.equal(E.pow(b),4);
  assert(!may(k,'q4|')||!E.card(k).cr);
  kill(b);assert(E.card(k).cr);assert(E.canAtk(k));assert.equal(k.at??null,null);
});
console.log(tests+' tests ok');
