// Requests 407 and later: token copies.
// A person: tests/server/learning-407.test.mjs. Run from src after the build.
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

const toks=(seat=p)=>seat.bf.filter(i=>i.cp||i.t!=null||i.tk||E.isTok?.(i));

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
// like use(), for the ability whose text starts with tr; the cards exiled or discarded for it are noted as in a game
const useTr=(i,seat,tr,x)=>{const F=(E.where(i.id)?.z==='gy'?E.gyAb(i):E.abilsFor(seat,i)).filter(f=>f.tr.startsWith(tr));assert(F.length,'offered');full(seat);i.used=0;const a=E.abil(seat,i,F[0],x==null?{}:{x});assert(a,'payable');const src={...i},n=g.nid++,sac=E.payAbil(seat,i,a);if(a.dc)(g.cx??={})[n]={dc:a.dc};E.queue(seat,src,F.map(f=>({...f})),{g:n,sac,x:a.x,activated:true,id:i.id});flush();E.sba()};
const top=(seat,...L)=>{const C=L.map(k=>put(k,seat,'lib'));seat.lib=[...C,...seat.lib.filter(i=>!C.includes(i))];return C};
const inHand=(...L)=>L.map(k=>put(k,p,'hand'));
// ---- cascade, discover, ripple
check('Cascade: a lesser spell is cast, the others go to the bottom',()=>{const [f,a,b]=top(p,'Forest','Shivan Dragon','Grizzly Bears');put('Imoti, Celebrant of Bounty');spell('Hill Giant',p);done();assert.equal(own(p,'Grizzly Bears'),0);const i=spell('Shivan Dragon',p);done();assert.equal(own(p,'Grizzly Bears'),1);assert.equal(zone(f),'lib');assert(p.lib.slice(-2).includes(a)||zone(a)==='lib')});
check('Cascade: a card a computer does not want goes to the bottom, not to the hand',()=>{put('Maelstrom Nexus');const [c]=top(p,'Counterspell');spell('Hill Giant',p);done();assert.equal(zone(c),'lib');assert.equal(p.hand.length,0);assert.equal(p.lib.at(-1).id,c.id)});
check('Maelstrom Nexus: only the first spell; Zhulodok: twice',()=>{put('Maelstrom Nexus');top(p,'Grizzly Bears','Grizzly Bears');spell('Hill Giant',p);done();spell('Hill Giant',p);done();assert.equal(own(p,'Grizzly Bears'),1);
  p.bf=[];p.sp=0;put('Zhulodok, Void Gorger');top(p,'Grizzly Bears','Savannah Lions');const i=put('Ulamog, the Ceaseless Hunger',p,'hand');full(p);E.cast(p,i,{pay:{},x:0});done();assert.equal(own(p,'Grizzly Bears')+own(p,'Savannah Lions'),2)});
check('Zhulodok: not from elsewhere, not with a color',()=>{put('Zhulodok, Void Gorger');top(p,'Grizzly Bears');const d=spell('Shivan Dragon',p);done();assert.equal(own(p,'Grizzly Bears'),0)});
check('The next spell has cascade: Dark Apostle, once',()=>{const a=put('Dark Apostle');top(p,'Savannah Lions','Savannah Lions','Savannah Lions');useTr(a,p,'a3');spell('Hill Giant',p);done();assert.equal(own(p,'Savannah Lions'),0);spell('Divination',p);done();assert.equal(own(p,'Savannah Lions'),1);spell('Divination',p);done();assert.equal(own(p,'Savannah Lions'),1)});
check('Yidris: every spell from the hand this turn',()=>{const y=put('Yidris, Maelstrom Wielder');top(p,'Savannah Lions','Savannah Lions');spell('Hill Giant',p);done();assert.equal(own(p,'Savannah Lions'),0);hit(y);spell('Hill Giant',p);done();spell('Hill Giant',p);done();assert.equal(own(p,'Savannah Lions'),2)});
check('Ripple: the cards with the same name',()=>{const [a,b]=top(p,'Surging Sentinels','Hill Giant');spell('Surging Sentinels',p);done();assert.equal(own(p,'Surging Sentinels'),2);assert.equal(zone(b),'lib');assert(p.lib.slice(-7).includes(b))});
check('Thrumming Stone: every spell',()=>{put('Thrumming Stone');top(p,'Forest','Grizzly Bears','Hill Giant');spell('Grizzly Bears',p);done();assert.equal(own(p,'Grizzly Bears'),2);assert.equal(own(p,'Hill Giant'),0)});
// ---- cast from the hand
check('Omnispell Adept: an instant or sorcery, no creature',()=>{const a=put('Omnispell Adept');inHand('Shivan Dragon');const [d]=inHand('Divination');useTr(a,p,'a2U');assert.equal(zone(d),'gy');assert.equal(own(p,'Shivan Dragon'),0)});
check('Brain in a Jar: exactly that mana value',()=>{const b=put('Brain in a Jar');const [d,o]=inHand('Divination','Opt');useTr(b,p,'a1');assert.equal(zone(o),'gy');assert.equal(zone(d),'hand');b.tap=0;useTr(b,p,'a1');assert.equal(zone(d),'hand');b.tap=0;useTr(b,p,'a1');assert.equal(zone(d),'gy')});
check('Sram\'s Expertise: up to three',()=>{const [a]=inHand('Shivan Dragon'),[b]=inHand('Grizzly Bears');spell('Sram\'s Expertise',p);done();assert.equal(toks().length,3);assert.equal(zone(b),'bf');assert.equal(zone(a),'hand')});
check('Buster Sword, Ken: at most the damage',()=>{const s=put('Buster Sword'),l=put('Savannah Lions');E.attach(s,l);const [h,d]=inHand('Hill Giant','Shivan Dragon');hit(l);assert.equal(zone(h),'bf');assert.equal(zone(d),'hand')});
check('Counterlash: shares a card type with the spell',()=>{const it=stack('Hill Giant',q);const [d,s]=inHand('Divination','Shivan Dragon');const c=put('Counterlash',p,'hand');full(p);E.cast(p,c,{pay:{},x:0,ctr:it.id});done();if(!q.bf.length){assert.equal(zone(s),'bf');assert.equal(zone(d),'hand')}else assert.fail('not countered')});
check('A forbidden spell stays where it is',()=>{const a=put('Omnispell Adept');const [d]=inHand('Divination');q.em=[];put('Grand Abolisher',q);g.active=1;full(p);const ok=can(a,'cfr',p);if(ok){useTr(a,p,'a2U');assert.equal(zone(d),'hand')}});
check('Omnipresence, Fires of Invention: the free spells',()=>{put('Omnipresence');N(p,'Savannah Lions',4);const [h,d]=inHand('Hill Giant','Shivan Dragon');p.pool={};assert(E.canCast(p,h));assert(!E.canCast(p,d));
  p.bf=[];put('Fires of Invention');N(p,'Forest',4);for(const i of p.bf)i.tap=1;assert(E.canCast(p,h));assert(!E.canCast(p,d));p.sp=2;assert(!E.canCast(p,h));p.sp=0;g.active=1;assert(!E.canCast(p,h))});
check('Geode Golem: the commander, with the tax',()=>{const a=put('Geode Golem'),c=put('Hill Giant',p,'cmd',{cmd:1});p.tax={[c.id]:2};hit(a);assert.equal(zone(c),'cmd');const b=put('Geode Golem');N(p,'Mountain',2);hit(b);assert.equal(own(p,'Hill Giant'),1);assert.equal(p.bf.filter(i=>i.k==='Mountain'&&i.tap).length,2)});
check('Coveted Prize, Eleven: only under the condition',()=>{const e=put('Eleven, the Mage');const [d]=inHand('Divination');N(p,'Forest',1);for(let n=0;n<8;n++)put('Forest',p,'hand');attack([e]);assert.equal(zone(d),'hand');put('Forest',p,'hand');e.tap=0;attack([e]);assert.equal(zone(d),'gy')});
// ---- library, graveyard
check('Yennett: odd is cast, even is drawn',()=>{const y=put('Yennett, Cryptic Sovereign');const [a]=top(p,'Divination','Forest');attack([y]);assert.equal(zone(a),'gy');assert.equal(p.hand.length,2);p.hand=[];y.tap=0;const [b]=top(p,'Grizzly Bears');attack([y]);assert.equal(zone(b),'hand')});
check('Rashmi: lesser mana value, or into the hand',()=>{put('Rashmi, Eternities Crafter');const [a]=top(p,'Grizzly Bears');spell('Hill Giant',p);done();assert.equal(zone(a),'bf');p.sp=0;const [b]=top(p,'Shivan Dragon');spell('Hill Giant',p);done();assert.equal(zone(b),'hand')});
check('Kellan, the Kid: a land if nothing was cast',()=>{put('Kellan, the Kid');const [f]=inHand('Forest');const b=put('Grizzly Bears',p,'hand');put('Yawgmoth\'s Will',p,'gy');p.gcs=[{t:g.turns,a:['','a*','']}];const c=put('Hill Giant',p,'gy');full(p);E.cast(p,c,{pay:E.gyCast(p,c)||{},x:0});done();assert.equal(zone(b),'bf');assert.equal(zone(f),'hand');const d=put('Hill Giant',p,'gy');full(p);E.cast(p,d,{pay:E.gyCast(p,d)||{},x:0});done();assert.equal(zone(f),'bf')});
check('Invoke Calamity: two spells, six mana value together, all exiled',()=>{const [a,b]=gyN(p,'Divination','Divination');const [c]=inHand('Opt');const s=spell('Invoke Calamity',p);done();assert(gone(a)&&gone(b)&&gone(s));assert.equal(zone(c),'hand')});
check('Invoke Calamity: the total',()=>{const [a,b]=gyN(p,'Mass Manipulation','Divination');const [c,d]=gyN(p,'Inspiration','Inspiration');spell('Invoke Calamity',p);done();assert.equal([c,d,b].filter(gone).length,1+0+(gone(b)?0:0))});
check('Mizzix\'s Mastery: the card stays in exile, a copy is cast; overload takes all',()=>{const [a]=gyN(p,'Divination');const h=p.hand.length;const s=spell('Mizzix\'s Mastery',p);done();assert(gone(a)&&gone(s));assert.equal(p.hand.length,h+2);assert.equal(p.gy.length,0)});
check('Spelltwine, Mnemonic Deluge',()=>{gyN(p,'Divination');gyN(q,'Divination');spell('Spelltwine',p);done();assert.equal(p.hand.length,4);gyN(r,'Divination');p.hand=[];spell('Mnemonic Deluge',p);done();assert.equal(p.hand.length,6)});
check('Improvisation Capstone: four mana value, paradigm',()=>{const [a,b,c]=top(p,'Grizzly Bears','Hill Giant','Hill Giant');const s=spell('Improvisation Capstone',p);done();assert(a&&zone(a)==='bf'&&zone(b)==='bf');assert.equal(zone(c),'lib');assert(gone(s))});
check('Hellcarver Demon: all is lost, six cards are cast',()=>{const d=put('Hellcarver Demon'),f=put('Forest');inHand('Forest');top(p,...Array(6).fill('Grizzly Bears'));hit(d);assert.equal(zone(f),'gy');assert.equal(p.hand.length,0);assert.equal(own(p,'Grizzly Bears'),6)});
check('Muse Vortex: one is cast, the other instants to the hand, the rest to the bottom',()=>{const [a,b,c]=top(p,'Divination','Opt','Hill Giant');const s=put('Muse Vortex',p,'hand');full(p);E.cast(p,s,{pay:{},x:3});done();const Z=[a,b,c].map(zone);assert.equal(Z[2],'lib');assert(Z.includes('gy'));assert(Z.includes('hand')||p.hand.length)});
check('Kotis: not above the damage',()=>{const k=put('Kotis, the Fangkeeper');const pw=E.pow(k);const [a,b]=top(q,'Savannah Lions','Shivan Dragon');hit(k);assert.equal(own(p,'Savannah Lions'),1);if(pw>1)assert(gone(b))});
check('Mind\'s Dilation: the first spell of each opponent',()=>{put('Mind\'s Dilation');p.sp=0;q.sp=0;top(q,'Grizzly Bears','Grizzly Bears');spell('Hill Giant',q);done();assert.equal(own(p,'Grizzly Bears'),1);spell('Hill Giant',q);done();assert.equal(own(p,'Grizzly Bears'),1)});
check('Beseech the Mirror: bargained it is cast, otherwise in hand',()=>{p.lib=[];put('Hill Giant',p,'lib');spell('Beseech the Mirror',p);done();assert.equal(own(p,'Hill Giant'),0);assert.equal(p.hand.length,1)});
check('Aetherflux Conduit: fifty energy',()=>{const c=put('Aetherflux Conduit');full(p);spell('Hill Giant',p);p.pm={energy:50};assert(c);for(let n=0;n<7;n++)top(p,'Grizzly Bears');useTr(c,p,'a|T');assert.equal(own(p,'Grizzly Bears'),7);assert.equal(p.pm.energy||0,0)});
// ---- rebound, cipher, paradigm
check('Cast Through Time: once more next upkeep',()=>{put('Cast Through Time');const d=spell('Divination',p);done();assert(gone(d));p.hand=[];start(p);assert.equal(zone(d),'gy');assert(p.hand.length>=2)});
check('Narset: the next one rebounds; her emblem',()=>{const n=put('Narset Transcendent');n.loy=9;useTr(n,p,'L-2');const a=spell('Divination',p);done();const b=spell('Divination',p);done();assert(gone(a));assert.equal(zone(b),'gy');p.bf=[];const m=put('Narset Transcendent');m.loy=9;useTr(m,p,'L-9');full(q);const d=put('Divination',q,'hand'),h=put('Hill Giant',q,'hand');g.active=1;assert(!E.canCast(q,d));assert(E.canCast(q,h))});
check('Taigam: only after an attack',()=>{const t=put('Taigam, Ojutai Master');const a=spell('Divination',p);done();assert.equal(zone(a),'gy');attack([t]);const b=spell('Divination',p);done();assert(gone(b))});
check('Cipher: a copy at each hit, as long as the creature is there',()=>{const c=put('Serra Angel');const l=spell('Last Thoughts',p);done();assert(gone(l));p.hand=[];hit(c);assert.equal(p.hand.length,1);hit(c,2);assert.equal(p.hand.length,2);E.move(c,'hand');const d=put('Hill Giant');p.hand=[];hit(d);assert.equal(p.hand.length,0)});
check('Cipher: without a creature the card goes to the graveyard',()=>{const l=spell('Last Thoughts',p);done();assert.equal(zone(l),'gy')});
check('Cipher: the new controller of the creature does not cast it',()=>{const c=put('Serra Angel');const l=spell('Last Thoughts',p);done();assert(gone(l));p.bf=[];c.c=1;q.bf.push(c);g.active=1;p.hand=[];q.hand=[];g.step='combatDamage';g.tasks=[{t:'dmg',p:1}];g.cb={p:1,atks:[{id:c.id,def:2}],bl:{},s:0};for(let k=0;k<9&&g.cb;k++){E.advance(1);flush()}done();assert.equal(p.hand.length,0);assert.equal(q.hand.length,1)});
check('Paradigm: a copy in each first main phase, only the first one counts',()=>{const a=spell('Decorum Dissertation',p);done();assert(gone(a));const b=spell('Decorum Dissertation',p);done();assert(gone(b));p.hand=[];g.tasks=[{t:'firstMain',p:0}];g.step='draw';for(let n=0;n<4&&g.tasks.length;n++)E.advance(1);done();assert.equal(p.hand.length+p.bf.length,2)});
// ---- exiled with, plot, hands
check('Rod of Absorption: spells of everybody, total X',()=>{const o=put('Rod of Absorption');const a=spell('Divination',q);done();const b=spell('Divination',p);done();assert(gone(a)&&gone(b));const c=spell('Hill Giant',p);done();assert.equal(own(p,'Hill Giant'),1);p.hand=[];useTr(o,p,'aX',3);assert.equal(p.hand.length,2)});
check('Goliath Daydreamer: a dream counter, cast at the attack',()=>{const o=put('Goliath Daydreamer');const a=spell('Divination',p);done();assert(gone(a));p.hand=[];attack([o]);assert.equal(p.hand.length,2);assert.equal(zone(a),'gy')});
check('River Song\'s Diary: four cards',()=>{put('River Song\'s Diary');for(let n=0;n<3;n++){spell('Divination',q);done()}p.hand=[];start(p);assert(p.hand.length<2);spell('Divination',q);done();p.hand=[];start(p);assert(p.hand.length>=2)});
check('Longhorn Sharpshooter: when it becomes plotted',()=>{const l=put('Longhorn Sharpshooter',p,'hand');full(p);const f=E.card(l).fx.find(f=>f.op==='plt');E.cyc(p,l,f);done();assert(gone(l));assert.deepEqual(g.players.map(s=>s.life).sort(),[38,40,40,40]);});
check('Mindclaw Shaman, Mindleech Mass: from their hand',()=>{for(const s of [q,r,s4()])put('Divination',s,'hand');enter('Mindclaw Shaman');assert.equal(p.hand.length,2);assert.equal([q,r,s4()].filter(s=>s.hand.length===0).length,1)});
check('Reversal of Fortune: a copy, the card stays',()=>{for(const s of [q,r,s4()])put('Divination',s,'hand');spell('Reversal of Fortune',p);done();assert.equal(p.hand.length,2);assert([q,r,s4()].every(s=>s.hand.length===1))});
check('Dauthi Voidwalker: void counters, play one of them',()=>{const d=put('Dauthi Voidwalker'),b=put('Serra Angel',q);E.sacr(b);assert(gone(b));assert(E.where(b.id).c.voi);useTr(d,p,'a|T');const w=E.where(b.id).c;assert.equal(w.xp?.p,0);p.pool={};assert(E.canCast(p,w))});
check('Smuggler\'s Buggy: the card is cast, then it goes home; no land',()=>{const b=put('Smuggler\'s Buggy',p,'bf');b.cr=1;const c=put('Hill Giant',p,'ex',{av:b.id});E.queue(p,b,E.card(b).fx.filter(f=>f.tr==='h'),{g:g.nid++});done();assert.equal(own(p,'Hill Giant'),1);assert.equal(zone(b),'hand');const d=put('Smuggler\'s Buggy');put('Forest',p,'ex',{av:d.id});E.queue(p,d,E.card(d).fx.filter(f=>f.tr==='h'),{g:g.nid++});done();assert.equal(zone(d),'bf')});
check('Hideaway: a land only as the land of the turn',()=>{const b=put('Windbrisk Heights');const f=put('Forest',p,'ex',{av:b.id});p.land=1;E.queue(p,b,E.card(b).fx.filter(f=>f.op==='hw').map(f=>({...f,cnd:undefined})),{g:g.nid++});done();assert.equal(zone(f),'ex');p.land=0;E.queue(p,b,E.card(b).fx.filter(f=>f.op==='hw').map(f=>({...f,cnd:undefined})),{g:g.nid++});done();assert.equal(zone(f),'bf');assert.equal(p.land,1)});
check('Baral and Kari Zev: a token if nothing was cast',()=>{put('Baral and Kari Zev');const [o]=inHand('Opt');spell('Divination',p);done();assert.equal(zone(o),'hand');assert.equal(toks().length,1);p.hand=[];g.turns+=4;p.sp=0;const [x]=inHand('Ponder');spell('Divination',p);done();assert.equal(zone(x),'gy');assert.equal(toks().length,1)});
check('Gix: its controller pays and draws',()=>{put('Gix, Yawgmoth Praetor');const c=put('Hill Giant',q);g.active=1;const h=q.hand.length;g.step='combatDamage';g.tasks=[{t:'dmg',p:1}];g.cb={p:1,atks:[{id:c.id,def:2}],bl:{},s:0};for(let k=0;k<9&&g.cb;k++){E.advance(1);flush()}done();assert.equal(q.hand.length,h+1);assert.equal(q.life,39);assert.equal(p.hand.length,0)});
check('Arcane Bombardment: everything exiled with it',()=>{put('Arcane Bombardment');gyN(p,'Divination');spell('Opt',p);done();assert.equal(p.gy.length,1);assert(p.hand.length>=3)});
check('Wildfire Eternal, Surtland Elementalist',()=>{const w=put('Wildfire Eternal');const [d]=inHand('Divination');attack([w]);hit(w);assert.equal(zone(d),'gy')});
check('Undercity Plague: one player loses life, discards and sacrifices',()=>{for(const s of [q,r,s4()]){put('Forest',s);put('Forest',s,'hand')}spell('Undercity Plague',p);done();const H=[q,r,s4()].filter(s=>s.life===39);assert.equal(H.length,1);assert.equal(H[0].hand.length,0);assert.equal(H[0].bf.length,0);assert.equal([q,r,s4()].reduce((a,s)=>a+s.bf.length,0),2)});
check('Rashmi and Ragavan: a Treasure first, then the card of an opponent',()=>{put('Rashmi and Ragavan');for(const s of [q,r,s4()])top(s,'Ornithopter');p.sp=0;spell('Hill Giant',p);done();assert.equal(own(p,'Ornithopter'),1);assert.equal(own(p,'Treasure'),1)});
check('Widespread Thieving: pays five colors for the hidden card',()=>{const w=put('Widespread Thieving');put('Serra Angel',p,'ex',{av:w.id});const i=put('Watchwolf',p,'hand');for(const l of ['Plains','Island','Swamp','Mountain','Forest'])put(l);full(p);E.cast(p,i,{pay:{},x:0});done();assert.equal(own(p,'Treasure'),1);assert.equal(own(p,'Serra Angel'),1)});
check('Rain of Riches: mana of a Treasure',()=>{const w=enter('Rain of Riches');assert.equal(toks().length,2);top(p,'Savannah Lions');spell('Grizzly Bears',p);done();assert.equal(own(p,'Savannah Lions'),0);N(p,'Forest',1);const i=put('Grizzly Bears',p,'hand');p.pool={};const a=E.canCast(p,i);E.cast(p,i,{pay:a,x:0});done();assert.equal(own(p,'Savannah Lions'),1)});
check('Bargain: a token pays; without it the lesser effect',()=>{const a=put('Grizzly Bears',q),b=put('Hill Giant',q);put('Forest');castAt('Torch the Tower',p,[a]);assert.equal(zone(a),'ex');castAt('Torch the Tower',p,[b]);assert.equal(zone(b),'bf');});
check('Mnemonic Deluge, Mizzix\'s Mastery: the target has left the graveyard',()=>{for(const k of ['Mnemonic Deluge','Mizzix\'s Mastery']){p.hand=[];p.gy=[];const [a]=gyN(p,'Divination');castAt(k,p,[a],()=>E.move(a,'hand'));assert.equal(p.hand.length,1,k)}});
check('Rod of Absorption does not take a countered spell',()=>{put('Rod of Absorption');stack('Divination',q);const it=g.stack.find(s=>!s.trig);while(g.stack.at(-1)!==it)E.resolve();counter(p,it);done();assert.equal(q.gy.length,1);assert.equal(q.ex.length,0)});
check('Kellan Joins Up: plotted this turn, free from the next one on',()=>{const c=put('Grizzly Bears',p,'hand');put('Grizzly Bears',p,'hand');for(let n=0;n<3;n++)put('Forest',p,'hand');enter('Kellan Joins Up');const x=p.ex.find(i=>i.k==='Grizzly Bears');if(x){assert.equal(x.xp.nt,g.turns);assert.equal(x.xp.fc,'0');p.pool={};g.turns+=4;assert(E.canCast(p,x))}});
check('Discover: it goes to the hand if it is not cast',()=>{const [c]=top(p,'Counterspell');enter('Geological Appraiser');assert(['hand','lib'].includes(zone(c)))});
check('Jace\'s Mindseeker, Counterpoint: cast from a graveyard, back into it',()=>{for(const s of [q,r,s4()])top(s,'Divination','Forest','Forest','Forest','Forest');enter('Jace\'s Mindseeker');assert.equal(p.hand.length,2);assert.equal(g.players.reduce((a,s)=>a+s.ex.length,0),0)});
check('A computer casts removal for free only with something to hit',()=>{put('Hill Giant');const [m]=inHand('Murder');const a=put('Omnispell Adept');useTr(a,p,'a2U');assert.equal(zone(m),'hand');a.tap=0;a.used=0;const h=put('Serra Angel',q);useTr(a,p,'a2U');assert.equal(zone(m),'gy');assert.equal(zone(h),'gy')});
check('Two cards that cast each other for free: the computer can still judge them',()=>{
  for(const[z,...L]of[['gy',"Mizzix's Mastery","Mizzix's Mastery",'Mnemonic Deluge','Divination'],['hand','Invoke Calamity','Invoke Calamity','Divination']]){
    p.gy=[];p.hand=[];for(const k of L)put(k,p,z);
    put("Mizzix's Mastery",p,'hand');for(let n=0;n<9;n++)put(n%2?'Mountain':'Island',p);
    g.mine=0;E.aiAct(p);flush();
  }
});
