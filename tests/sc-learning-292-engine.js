// Requests 292 to 298: champion, replicate, awaken, earthbend, encore, incubate, manifest and cloak, Backgrounds, and older gaps.
// A person: tests/server/learning-292.test.mjs. Run from src after the build.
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
const activate=(p,i,f)=>{const F=E.abils(i).filter(x=>x.tr===f.tr),a=E.abil(p,i,f);if(!a)return false;const c={...i},u=E.payAbil(p,i,a);E.queue(p,c,F.map(f=>({...f,pay:null})),{sac:u,x:a.x||0});flush();E.sba();flush();return true};
const ability=(i,op)=>E.abils(i).find(f=>f.op===op);
const equal=assert.equal,ok=assert.ok;

check('292 Champion: another creature goes into exile and comes back, without one the champion is sacrificed',()=>{
  const bear=put('Grizzly Bears'),c=enter('Changeling Titan');
  equal(zone(c),'bf');equal(zone(bear),'ex');
  E.move(c,'gy');flush();
  equal(own(p,'Grizzly Bears'),1);
  const alone=enter('Nova Chaser');              // a Bear is no Elemental
  equal(zone(alone),'gy');equal(own(p,'Grizzly Bears'),1);
});
check('293 Replicate: one copy per payment, none without',()=>{
  const s=spell('Train of Thought',p,{pay:{kick:3}});flush();
  equal(p.hand.length,4);
  spell('Train of Thought',p,{pay:{}});flush();
  equal(p.hand.length,5);
});
check('293 A computer replicates as often as it can pay',()=>{
  full(p);p.pool={U:5};const i=put('Train of Thought',p,'hand');
  const pay=E.canCast(p,i);equal(pay.kick,1);
  p.pool={U:6};equal(E.canCast(p,i).kick,2);
});
check('294 Awaken: with the higher cost the land becomes a 4/4 and stays a land, without it nothing happens',()=>{
  const land=put('Forest');
  spell('Coastal Discovery',p,{pay:{}});flush();
  equal(p.hand.length,2);equal(!!E.card(land).cr,false);
  spell('Coastal Discovery',p,{pay:{kick:1}});flush();
  equal(p.hand.length,4);equal(E.pow(land),4);ok(E.card(land).land&&E.has(land,'H'));
  cleanup();equal(E.pow(land),4);
});
check('295 Earthbend: the land returns tapped when it dies, once, as a plain land',()=>{
  const land=put('Forest');spell('Earthbending Lesson',p);flush();
  equal(E.pow(land),4);
  E.strike(land,'d',q,{},null);flush();E.sba();flush();
  const back=p.bf.find(i=>i.id===land.id);
  ok(back&&back.tap);equal(!!E.card(back).cr,false);equal(back.p1||0,0);
  E.sacr(back);flush();equal(own(p,'Forest'),0);
});
check('295 Earthbend twice: two lands or one with both, and exile counts too',()=>{
  put('Forest');spell('Cracked Earth Technique',p);flush();
  const land=p.bf[0];equal(E.pow(land),6);equal(p.life,43);
  E.move(land,'ex');flush();equal(own(p,'Forest'),1);
  equal(p.ex.length,0);
});
check('296 Encore: a copy for each opponent that has to attack that opponent, gone at the end of turn',()=>{
  const c=put('Fin-Clade Fugitives',p,'gy');full(p);p.bf=[];
  {const f=E.card(c).fx.find(f=>f.op==="ecr"),a=E.abil(p,c,f);ok(a);const s={...c};E.payAbil(p,c,a);E.queue(p,s,[{...f,pay:null}],{x:0});flush()}
  const T=toks(p);equal(T.length,3);equal(zone(c),'ex');
  equal(new Set(T.map(i=>i.mst.d)).size,3);
  ok(T.every(i=>E.has(i,'H')&&E.canAtk(i)));
  for(const i of T)assert.deepEqual(E.goadDefs(i,[q,r,s4()]).map(x=>x.i),[i.mst.d]);
  ok(T.every(i=>i.eot==='s'));
});
check('297 Incubate: a token with counters that transforms into a Phyrexian and keeps them',()=>{
  spell('Eyes of Gitaxias',p);flush();
  const t=toks(p)[0];equal(t.p1,3);equal(!!E.card(t).cr,false);equal(p.hand.length,1);
  full(p);ok(activate(p,t,ability(t,'itr')));
  ok(E.card(t).cr);equal(E.pow(t),3);ok(E.card(t).t.includes('Phyrexian'));ok(!E.abils(t).length);
});
check('297 Incubate for the controller of the exiled permanent, twice, X times and for what was exiled',()=>{
  const e=put('Colossal Dreadmaw',q);spell('Excise the Imperfect',p);flush();
  equal(zone(e),'ex');equal(toks(p).length,0);equal(toks(q)[0].p1,6);
  put('Forest');put('Forest');spell('Glistening Dawn',p);flush();
  assert.deepEqual(toks(p).map(i=>i.p1),[2,2]);
  p.bf=[];q.bf=[];put('Grizzly Bears');put('Grizzly Bears',q);put('Grizzly Bears',r);
  spell('Sunfall',p);flush();
  equal(toks(p)[0].p1,3);
});
check('298 Manifest: a face-down 2/2 without the abilities of the card, turned up for its mana cost only if it is a creature',()=>{
  p.lib.unshift({id:g.nid++,k:'Serra Angel',o:0,c:0});
  spell('Soul Summons',p);flush();
  const m=p.bf[0];equal(m.vr,'fd');equal(E.pow(m),2);equal(E.has(m,'F'),false);equal(E.card(m).cmc,0);
  p.pool={W:1};equal(!!E.abil(p,m,ability(m,'fu')),false);
  full(p);ok(activate(p,m,ability(m,'fu')));
  equal(m.vr,undefined);equal(E.pow(m),4);ok(E.has(m,'F'));
  p.bf=[];p.lib.unshift({id:g.nid++,k:'Lightning Bolt',o:0,c:0});
  spell('Soul Summons',p);flush();
  equal(E.abils(p.bf[0]).length,0);
  E.strike(p.bf[0],'d',q,{},null);flush();ok(p.gy.some(i=>i.k==='Lightning Bolt'&&!i.vr));
});
check('298 A manifested land gives no mana, and an effect cannot turn an instant face up',()=>{
  spell('Soul Summons',p);flush();
  equal(!!E.card(p.bf[0]).land,false);equal(!!E.card(p.bf[0]).mana,false);
  p.bf=[];p.lib.unshift({id:g.nid++,k:'Lightning Bolt',o:0,c:0});spell('Soul Summons',p);flush();
  const m=p.bf[0];E.apply({...E.parseFx('S:tup,T'),tg:m.id},p,{id:99,k:'Break Open',c:0});
  equal(m.vr,'fd');
});
check('298 Cloak: ward 2; manifest dread: one down, one into the graveyard; counters go on that creature',()=>{
  p.lib.unshift({id:g.nid++,k:'Serra Angel',o:0,c:0});const coat=enter('Cryptic Coat');
  const m=p.bf.find(i=>i.vr==='fd');equal(m.mf,'c');equal(E.wardOf(m).length||E.has(m,'W')?1:0,1);equal(coat.at,m.id);equal(E.pow(m),3);
  p.bf=[];p.gy=[];p.lib.unshift({id:g.nid++,k:'Lightning Bolt',o:0,c:0},{id:g.nid++,k:'Serra Angel',o:0,c:0});
  const n=p.lib.length;spell('Manifest Dread',p);flush();
  equal(p.lib.length,n-2);equal(p.bf[0].k,'Serra Angel');ok(p.gy.some(i=>i.k==='Lightning Bolt'));
  p.bf=[];spell('Fierce Invocation',p);flush();equal(E.pow(p.bf[0]),4);
});
check('298 Manifest dread for the controller of the destroyed creature, and from the library of an opponent',()=>{
  const e=put('Grizzly Bears',q);spell('Unwanted Remake',p);flush();
  equal(zone(e),'gy');equal(q.bf[0].vr,'fd');equal(q.gy.length,2);equal(p.bf.length,0);
});
check('298 Turned face up: the watchers, only at the moment it happens; "as" it is turned up comes first',()=>{
  const all=put('Aven Farseer',q),mine=put('Growing Dread');
  const h=put('Hooded Hydra',p,'bf',{vr:'fd'});full(p);
  ok(activate(p,h,ability(h,'fu')));
  equal(E.pow(h),5);equal(all.p1,1);equal(mine.p1,1);
  const o=put('Hooded Hydra',q,'bf',{vr:'fd'});full(q);ok(activate(q,o,ability(o,'fu')));
  equal(all.p1,2);equal(mine.p1,1);
});
check('298 Morph with a cost that is not mana',()=>{
  const z=put('Zombie Cutthroat',p,'bf',{vr:'fd'});ok(activate(p,z,ability(z,'fu')));
  equal(p.life,35);equal(z.vr,undefined);
  const s=put('Fathom Seer',p,'bf',{vr:'fd'});put('Island');equal(!!E.abil(p,s,ability(s,'fu')),false);
  put('Island');ok(activate(p,s,ability(s,'fu')));equal(own(p,'Island'),0);equal(p.hand.length,4);
});
check('299 Backgrounds: only the commander on the battlefield has the abilities',()=>{
  const c=put('Grizzly Bears',p,'bf',{cmd:1}),o=put('Grizzly Bears');
  put('Agent of the Shadow Thieves');put('Criminal Past');put('Grizzly Bears',p,'gy');
  equal(E.pow(c),3);ok(E.has(c,'M'));equal(E.pow(o),2);
  q.life=20;r.life=30;attack([c],q.i);equal(c.p1||0,0);
  g.cb=null;c.tap=0;r.life=20;s4().life=10;attack([c],q.i);equal(c.p1,1);ok(E.has(c,'D')&&E.has(c,'I'));
  g.cb=null;attack([o],q.i);equal(o.p1||0,0);
});
check('299 Clan Crafter does both, Inspiring Leader and Master Chef need the commander',()=>{
  put('Clan Crafter');put('Inspiring Leader');put('Master Chef');
  const [t]=E.token(p,E.tokIx('{Soldier~1/1~W'),1);equal(E.pow(t),1);
  equal(enter('Grizzly Bears').p1||0,0);
  const c=put('Grizzly Bears',p,'hand',{cmd:1}),x=E.move(c,'bf',{c:0});E.etb(x);flush();
  equal(x.p1,1);equal(enter('Grizzly Bears').p1,1);equal(E.pow(t),3);
  put('Sol Ring');full(p);const n=p.hand.length;ok(activate(p,x,ability(x,'P')||ability(x,'D')));
  equal(x.p1,2);equal(p.hand.length,n+1);equal(own(p,'Sol Ring'),0);
});
check('Gaps: a count of others leaves the card itself out, the bonus uses the numbers of its source',()=>{
  const a=put('Skycat Sovereign');equal(E.pow(a),1);put('Storm Crow');equal(E.pow(a),2);
});
check('Gaps: the counters a permanent had when it died, hexproof for Spacecraft in your own turn only',()=>{
  const h=put('Hooded Hydra',p,'bf',{p1:4});h.dmg=99;E.sba();flush();
  equal(p.bf.filter(i=>E.card(i).n==='Snake').length,4);
  put('Hemmer, Fixing What Is Broken');const s=put('The Seriema');
  g.mine=1;g.active=0;ok(E.has(s,'X'));g.mine=2;g.active=1;ok(!E.has(s,'X'));
});
check('Gaps: Partner with finds the other card, banding asks',()=>{
  p.lib.push({id:g.nid++,k:'Khorvath Brightflame',o:0,c:0});enter('Sylvia Brightspear');
  ok(p.hand.some(i=>i.k==='Khorvath Brightflame'));
  ok(E.find('Benalish Hero').un);
});
check('A computer flickers a land that is a creature, but no plain land',()=>{
  const l=put('Forest',p),f=()=>({...E.find('Cloudshift').fx.find(f=>f.op==='e')});
  let x=E.aim(p,[f()],put('Cloudshift',p,'hand'))[0];ok(!(x.tg>0));
  Object.assign(l,{an:'0~0~H~Elemental',anp:'0~0~H~Elemental',p1:4});ok(E.card(l).cr);
  x=E.aim(p,[f()],put('Cloudshift',p,'hand'))[0];assert.equal(x.tg,l.id);
});
check('Fear of Impostors: the controller of the countered spell manifests dread',()=>{
  const d=put('Divination',q,'hand');E.cast(q,d,{pay:{}});assert.equal(g.stack.length,1);
  const i=put('Fear of Impostors',p,'hand');E.etb(E.move(i,'bf',{c:0}));flush();
  ok(q.gy.some(i=>i.k==='Divination'));assert.equal(q.hand.length,0);
  assert.equal(q.bf.filter(i=>i.vr==='fd').length,1);assert.equal(p.bf.filter(i=>i.vr==='fd').length,0);
});
