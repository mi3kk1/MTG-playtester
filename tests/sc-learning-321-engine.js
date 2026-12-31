// Requests 321 to 325: abilities any player may activate, losing keywords or all abilities for a turn, skipping a turn, destroying itself, every creature type.
// A person: tests/server/learning-321.test.mjs. Run from src after the build.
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
const nm=i=>E.find(i.k).n;
const counter=(seat,it)=>E.counterIt(seat,it.id,0,'Counterspell',{tr:'S',op:'C',a:['A',''],m:0},{g:g.nid++});
const main=(seat=p)=>{g.active=seat.i;g.tasks=[{t:'main',p:seat.i,n:0}];E.advance(1);flush()};
const upkeep=seat=>{start(seat)};
const act1=(i,op,x={},seat=p)=>{const it={g:g.nid++,id:i.id};for(const f of E.card(i).fx.filter(f=>f.op===op&&f.tr!=='N'))E.apply({...f,...x},seat,i,undefined,it);E.sba();flush()};


const mana=(seat=p)=>E.sources(seat).map(s=>[s.c.split('').sort().join(''),s.n]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
const tapAll=(seat,cost='3')=>{const c=E.parseCost(cost),pl=E.planPay(seat,c);assert(pl,'payable');E.doPay(seat,pl);const n=g.stack.length;flush();E.sba();return n};
const basics=(...L)=>L.map(k=>put(k));

const ab=(i,op,seat)=>E.abilsFor(seat,i).find(f=>f.op===op);
const use=(i,seat,op,x={})=>{ // seat activates the ability with this effect
  const f=ab(i,op,seat);assert(f,'offered');full(seat);const a=E.abil(seat,i,f);assert(a,'payable');
  const F=E.abilsFor(seat,i).filter(y=>y.tr===f.tr).map(y=>({...y,...x})),src={...i},sac=E.payAbil(seat,i,a),it={g:g.nid++,sac,x:a.x,activated:true,id:i.id};
  E.queue(seat,src,F,it);flush();E.sba();
};
const can=(i,op,seat)=>{const f=ab(i,op,seat);if(!f)return false;full(seat);i.used=0;return !!E.abil(seat,i,f)};
const ready=()=>{g.stack=[];g.tasks=[];g.cb=null};

check('Excavation: an opponent sacrifices their own land and draws',()=>{const x=put('Excavation');put('Forest',q);put('Forest');use(x,q,'D');assert.equal(q.hand.length,1);assert.equal(q.bf.length,0);assert.equal(p.bf.length,2);assert.equal(p.hand.length,0)});
check('Excavation: no land of your own, no activation',()=>{const x=put('Excavation');put('Forest');assert(!can(x,'D',q));assert(can(x,'D',p))});
check('an ordinary ability is not offered to others',()=>{const x=put('Endless Atlas'),y=put('Shivan Dragon');assert.equal(E.abilsFor(q,x).length,0);assert.equal(E.abilsFor(q,y).length,0);assert.equal(E.openAb(q).length,0);put('Excavation');assert.equal(E.openAb(q).length,1);assert.equal(E.openAb(p).length,0)});
check('Null Rod and a named card stop everyone',()=>{const x=put('Armageddon Clock');x.qc=2;g.step='upkeep';assert(can(x,'rmc',q));put('Null Rod',r);assert(!can(x,'rmc',q));assert(!can(x,'rmc',p))});
check('Armageddon Clock: any upkeep, nothing else',()=>{const x=put('Armageddon Clock');x.qc=2;assert(!can(x,'rmc',p));assert(!can(x,'rmc',q));g.step='upkeep';assert(can(x,'rmc',p));use(x,q,'rmc');assert.equal(x.qc,1)});
check('Well of Knowledge: only in your own draw step',()=>{const x=put('Well of Knowledge');g.step='draw';assert(can(x,'D',p));assert(!can(x,'D',q));g.active=q.i;assert(can(x,'D',q));assert(!can(x,'D',p));g.step='upkeep';assert(!can(x,'D',q))});
check('Scandalmonger: only as a sorcery of whoever uses it',()=>{const x=put('Scandalmonger');put('Forest',p,'hand');assert(can(x,'Q',p));assert(!can(x,'Q',q));g.active=q.i;assert(can(x,'Q',q));assert(!can(x,'Q',p))});
check('Warmonger: damage comes from Warmonger, everyone is hit',()=>{const x=put('Warmonger'),b=put('Grizzly Bears'),o=put('Ornithopter');use(x,q,'W');assert.equal(b.dmg,1);assert.equal(o.dmg||0,0);assert.deepEqual(g.players.map(s=>s.life),[39,39,39,39])});
check('Saproling Cluster: the token goes to who paid',()=>{const x=put('Saproling Cluster');put('Forest',q,'hand');use(x,q,'O');assert.equal(toks(q).length,1);assert.equal(toks(p).length,0);assert.equal(q.hand.length,0);assert(!can(x,'O',q))});
check('Quicksilver Wall goes home to its owner',()=>{const x=put('Quicksilver Wall');use(x,r,'i');assert.equal(p.hand.length,1);assert.equal(r.hand.length,0)});
check('Quicksilver Wall left in response: nothing happens',()=>{const x=put('Quicksilver Wall'),f=ab(x,'i',q),src={...x};E.move(x,'gy');E.queue(q,src,[f],{g:g.nid++,activated:true,id:x.id});flush();assert.equal(p.gy.length,1);assert.equal(p.hand.length,0)});
check('Feral Hydra: a counter on the Hydra, for whoever pays',()=>{const x=put('Feral Hydra',p,'bf',{p1:1});use(x,q,'P');assert.equal(x.p1,2)});
check('Flailing Soldier: bigger or smaller are two abilities',()=>{const x=put('Flailing Soldier');const A=E.abilsFor(q,x);assert.equal(new Set(A.map(f=>f.tr)).size,2);use(x,q,'b');assert.equal(E.pow(x),3);const f=A.find(f=>f.a[0]==='-1');E.queue(q,{...x},[f],{g:g.nid++,activated:true,id:x.id});flush();assert.equal(E.pow(x),2)});
check('Casey Jones: the power doubles, the toughness doesn’t',()=>{const x=put('Casey Jones, Asphalt Hooligan'),a=E.pow(x),t=E.tou(x);use(x,q,'dpw');assert.equal(E.pow(x),2*a);assert.equal(E.tou(x),t);cleanup();assert.equal(E.pow(x),a)});
check('Tifa Lockhart: a land doubles her power, twice for two lands',()=>{const x=put('Tifa Lockhart'),a=E.pow(x);enter('Forest');assert.equal(E.pow(x),2*a);enter('Forest');assert.equal(E.pow(x),4*a);enter('Forest',q);assert.equal(E.pow(x),4*a)});
check('Mercenaries: the shield protects who paid',()=>{const x=put('Mercenaries');use(x,q,'psh');attack([x],1);E.combatDmg?.();flush();assert.equal(q.life,40)});

check('Ribbon Snake loses flying until end of turn',()=>{const x=put('Ribbon Snake');assert(E.has(x,'F'));use(x,q,'lkw');assert(!E.has(x,'F'));cleanup();g.turns++;assert(E.has(x,'F'))});
check('flying given afterwards works again',()=>{const x=put('Ribbon Snake'),s=put('Sailmonger');use(x,q,'lkw');use(s,p,'p',{tg:x.id});assert(E.has(x,'F'))});
check('Leering Gargoyle: -2/+2 and no flying',()=>{const x=put('Leering Gargoyle'),a=E.pow(x),t=E.tou(x);use(x,p,'b');assert.deepEqual([E.pow(x),E.tou(x),E.has(x,'F')],[a-2,t+2,false])});
check('Vertigo: only the target loses flying',()=>{const a=put('Serra Angel',q),b=put('Serra Angel',q),v=put('Vertigo',p,'hand'),c=E.card(v),it={g:g.nid++};for(const f of c.fx)E.apply({...f,...(f.op==='K'?{tg:a.id}:{})},p,v,undefined,it);assert.equal(a.dmg,2);assert(!E.has(a,'F'));assert(E.has(b,'F'))});
check('Rebel Salvo: indestructible is gone before it dies',()=>{const a=put('Darksteel Myr',q),v=put('Rebel Salvo',p,'hand'),it={g:g.nid++};for(const f of E.card(v).fx.filter(f=>f.tr==='S'))E.apply({...f,...(f.op==='K'?{tg:a.id}:{})},p,v,undefined,it);E.sba();assert.equal(zone(a),'gy')});
check('Talruum Champion: the other creature loses first strike',()=>{const x=put('Talruum Champion'),y=put('White Knight',q),z=put('White Knight',q);assert(E.has(y,'1'));E.declare(p,[{id:x.id,def:1}]);flush();g.cb.bl={[x.id]:[y.id]};E.blocked();flush();assert(!E.has(y,'1'));assert(E.has(z,'1'));assert(E.has(x,'1'))});
check('Gravity Well: attackers with flying lose it, also yours',()=>{put('Gravity Well',q);const a=put('Serra Angel'),b=put('Grizzly Bears');attack([a,b]);assert(!E.has(a,'F'))});

check('Humble: 0/1 without abilities, until end of turn',()=>{const a=put('Serra Angel',q),h=put('Humble',p,'hand');E.apply({...E.card(h).fx[0],tg:a.id},p,h,undefined,{g:g.nid++});assert.deepEqual([E.pow(a),E.tou(a),E.has(a,'F'),E.has(a,'V')],[0,1,false,false]);assert(E.card(a).col.includes('W'));cleanup();g.turns++;assert.deepEqual([E.pow(a),E.has(a,'F')],[4,true])});
check('Humble: counters still count',()=>{const a=put('Serra Angel',q,'bf',{p1:2}),h=put('Humble',p,'hand');E.apply({...E.card(h).fx[0],tg:a.id},p,h,undefined,{g:g.nid++});assert.deepEqual([E.pow(a),E.tou(a)],[2,3])});
check('Merfolk Trickster: tapped, without abilities, same size',()=>{const a=put('Serra Angel',q);enter('Merfolk Trickster');assert.equal(a.tap,1);assert(!E.has(a,'F'));assert.equal(E.pow(a),4);cleanup();g.turns++;assert(E.has(a,'F'))});
check('Merfolk Trickster: nothing to tap, nothing happens',()=>{const a=put('Serra Angel');enter('Merfolk Trickster');assert(E.has(a,'F'));assert(!a.tap)});
check('Dance of the Skywise: a blue 4/4 with flying',()=>{const a=put('Grizzly Bears'),h=put('Dance of the Skywise',p,'hand'),it={g:g.nid++};for(const f of E.card(h).fx)E.apply({...f,...(f.op==='tgp'?{tg:a.id}:{})},p,h,undefined,it);assert.deepEqual([E.pow(a),E.tou(a),E.has(a,'F'),E.card(a).col],[4,4,true,'U']);assert(E.card(a).t.includes('Dragon Illusion'));cleanup();g.turns++;assert.equal(E.pow(a),2);assert(E.card(a).t.includes('Bear'))});
check('Chromium becomes a 1/1 Human with hexproof and keeps its colors',()=>{const a=put('Chromium, the Mutable');put('Forest',p,'hand');use(a,p,'lab');assert.deepEqual([E.pow(a),E.tou(a),E.has(a,'F'),E.has(a,'X'),E.has(a,'0')],[1,1,false,true,true]);assert.equal(E.card(a).col.length,3);assert(/Human/.test(E.card(a).t)&&!/Dragon/.test(E.card(a).t));cleanup();g.turns++;assert.equal(E.pow(a),7)});
check('Stop Cold: an artifact without abilities that stays tapped',()=>{const m=put('Sol Ring',q),a=put('Stop Cold');E.attach(a,m);assert.equal(E.sources(q).length,0);m.tap=1;start(q);assert.equal(m.tap,1);E.move(a,'gy');E.sba();start(q);assert.equal(E.sources(q).length,1)});
check('Stop Cold on a creature',()=>{const m=put('Serra Angel',q),a=put('Stop Cold');E.attach(a,m);assert(!E.has(m,'F'));assert.equal(E.pow(m),4)});

const next=()=>E.nextTurn().p;
check('Meditate: four cards, and the next turn is skipped once',()=>{act1(put('Meditate',p,'hand'),'D');const m=put('Meditate',p,'hand');for(const f of E.card(m).fx)E.apply(f,p,m,undefined,{g:g.nid++});assert.equal(p.skt,1);g.active=3;g.ord=3;assert.equal(next(),1);assert(!p.skt);g.active=3;g.ord=3;assert.equal(next(),0)});
check('two skips add up',()=>{q.skt=2;const L=[];for(let n=0;n<8;n++){const k=next();L.push(k);g.active=g.ord=k}assert.deepEqual(L,[2,3,0,2,3,0,1,2])});
check('an extra turn is skipped as well',()=>{p.skt=1;g.xtra=[0];assert.equal(next(),1);assert(!p.skt)});
check('everybody skips: it goes on',()=>{for(const s of g.players)s.skt=1;assert.equal(next(),1)});
check('Wormfang Manta: a skipped turn, then an extra one when it leaves',()=>{const m=enter('Wormfang Manta');assert.equal(p.skt,1);E.move(m,'gy');flush();assert.equal((g.xtra||[]).length,1);assert.equal(next(),1);assert(!p.skt)});
check('Chronatog: +3/+3 once each turn',()=>{const c=put('Chronatog');use(c,p,'b');assert.equal(E.pow(c),4);assert.equal(p.skt,1);c.used=0;assert(!E.abil(p,c,ab(c,'b',p)))});
check('Chronosavant returns tapped and costs a turn',()=>{const c=put('Chronosavant',p,'gy'),L=E.gyAb(c);full(p);assert(E.abil(p,c,L[0]));E.payAbil(p,c,E.abil(p,c,L[0]));E.queue(p,{...c},L,{g:g.nid++,activated:true,id:c.id});flush();const x=p.bf.find(i=>i.k==='Chronosavant');assert(x&&x.tap);assert.equal(p.skt,1)});
check('a computer player doesn’t use Chronatog without need',()=>{const c=put('Chronatog');full(p);g.opts.lvl=2;main();assert(!p.skt)});

check('Sandals of Abdallah: destroyed when the creature dies this turn',()=>{const s=put('Sandals of Abdallah'),b=put('Grizzly Bears');use(s,p,'p',{tg:b.id});assert.equal(zone(s),'bf');E.move(b,'gy');flush();E.sba();assert.equal(zone(s),'gy')});
check('Sandals of Abdallah: another creature dies',()=>{const s=put('Sandals of Abdallah'),b=put('Grizzly Bears'),c=put('Grizzly Bears');use(s,p,'p',{tg:b.id});E.move(c,'gy');flush();assert.equal(zone(s),'bf')});
check('Runed Stalactite and Amorphous Axe: every creature type',()=>{const b=put('Grizzly Bears'),s=put('Runed Stalactite'),l=put('Goblin Chieftain');assert.equal(E.pow(b),2);s.at=b.id;E.sba();assert.equal(E.pow(b),4);assert(E.has(b,'H'));s.at=null;E.sba();assert.equal(E.pow(b),2)});
check('Arachnoform and Mistform Ultimus',()=>{put('Goblin Chieftain');const m=put('Mistform Ultimus'),b=put('Grizzly Bears'),a=put('Arachnoform');a.at=b.id;E.sba();assert(E.has(m,'H'));assert.deepEqual([E.pow(b),E.has(b,'R'),E.has(b,'H')],[5,true,true])});

for(const lvl of [0,1,2])check('computer (level '+lvl+'): draws from an opponent’s Excavation, leaves Feral Hydra alone',()=>{g.opts.lvl=lvl;const x=put('Excavation',q),h=put('Feral Hydra',q,'bf',{p1:4});for(let n=0;n<9;n++)put('Forest');main();assert.equal(h.p1,4);assert(p.bf.length>=8,'at most one land');assert.equal(x.o,q.i)});
check('needMe: an opponent’s ability counts as a possible answer',()=>{put('Warmonger',q);full(p);assert(E.canAnswer(p));q.bf=[];assert(!E.canAnswer(p))});
check('Tidal Control: anyone counters a red or green spell for {2} or 2 life, no blue one',()=>{const x=put('Tidal Control',q);
  for(const [k,ok] of [['Lava Axe',true],['Divination',false]])for(const tr of ['a2|','a|p2']){g.stack=[];stack(k,q);const f=E.abilsFor(p,x).find(f=>f.tr===tr);assert(f,tr);full(p);x.used=0;assert.equal(!!E.abil(p,x,f),ok,k+' '+tr)}});
check('Xantcha: her controller loses the life, whoever pays',()=>{for(const by of [p,q]){for(const s of g.players){s.life=40;s.hand=[]}q.bf=[];const x=put('Xantcha, Sleeper Agent',q);use(x,by,'D');assert.deepEqual([p.life,q.life,by.hand.length],[40,38,1])}});
if(tests<1)process.exit(1);
