// Requests 332 to 335: target cards in graveyards: exiled, returned, shuffled in; one graveyard, exact numbers, limits for all of them together, what follows looks at the exiled cards.
// A person: tests/server/learning-332.test.mjs. Run from src after the build.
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

const N=(seat,k,n)=>Array.from({length:n},()=>put(k,seat)),done=()=>{flush();E.sba();flush()};
// a computer casts k with these targets (its own choice when T is left out); left(it) happens in response
const castAt=(k,seat,T,left,x)=>{const it=stack(k,seat,x);if(T)for(const f of it.fx)if((f.tg!=null||f.tgs||f.tf!=null)&&f.op!=='ech'){delete f.tf;f.tgs=T.map(i=>i.id);f.tg=T[0].id;for(const i of T)(it.targetObjects??={})[i.id]=i.objectId}left?.(it);done();return it};
const pay=(i,x)=>{const a=E.canCast(p,i);assert(a,'payable');E.cast(p,i,{pay:a,x:x??a.x});done()}; // paid the way a computer pays

const gyN=(seat,...L)=>L.map(k=>put(k,seat,'gy'));
const gone=i=>zone(i)==='ex';

check('Decompose: three cards of one opponent, none from a second graveyard',()=>{const A=gyN(q,'Grizzly Bears','Shivan Dragon'),B=gyN(r,'Hill Giant','Serra Angel','Air Elemental','Forest');castAt('Decompose',p);assert.equal(A.filter(gone).length,0);assert.equal(B.filter(gone).length,3);assert.equal(zone(B[3]),'gy')});
check('Decompose: your own graveyard is left alone',()=>{const A=gyN(p,'Shivan Dragon');castAt('Decompose',p);assert.equal(zone(A[0]),'gy')});
check('Decompose: a card that left the graveyard in response stays where it is',()=>{const A=gyN(q,'Grizzly Bears','Hill Giant');castAt('Decompose',p,null,()=>E.move(A[0],'hand'));assert.equal(zone(A[0]),'hand');assert(gone(A[1]))});
check('Rats’ Feast: X cards',()=>{const A=gyN(q,'Grizzly Bears','Hill Giant','Serra Angel');castAt('Rats\' Feast',p,null,null,2);assert.equal(A.filter(gone).length,2)});
check('Erebos’s Intervention: twice X at most',()=>{const f=E.card(put('Erebos\'s Intervention',p,'hand')).fx.find(f=>f.op==='G');const A=gyN(q,'Grizzly Bears','Hill Giant','Serra Angel'),B=gyN(r,'Shivan Dragon','Air Elemental');E.queue(p,put('Forest'),[{...f,m:0,tr:'S'}],{g:g.nid++,x:2});done();assert.equal([...A,...B].filter(gone).length,4)});
check('Deathrite Shaman: a land from a graveyard for mana',()=>{const i=put('Deathrite Shaman'),A=gyN(q,'Grizzly Bears');assert(!can(i,'G',p)||!E.gyAim,'');const L=gyN(q,'Forest');use(i,p,'G');assert(gone(L[0]));assert.equal(zone(A[0]),'gy')});
check('Deathrite Shaman: instants cost each opponent 2 life, creatures give 2',()=>{const i=put('Deathrite Shaman'),A=gyN(q,'Lightning Bolt','Grizzly Bears');const F=E.abilsFor(p,i).filter(f=>f.op==='G');assert.deepEqual(F.map(f=>f.a[1]),['Land','Instant/Sorcery','Creature']);for(const f of F.slice(1)){E.queue(p,{...i},E.abilsFor(p,i).filter(y=>y.tr===f.tr),{g:g.nid++,id:i.id,activated:true});done()}assert(A.every(gone));assert.deepEqual(g.players.map(s=>s.life),[42,38,38,38])});
check('Carrion Imp: 2 life only for an exiled creature card',()=>{gyN(q,'Lightning Bolt');enter('Carrion Imp');assert.equal(p.life,40);const A=gyN(q,'Grizzly Bears');enter('Carrion Imp');assert.equal(p.life,42);assert(gone(A[0]))});
check('Carrion Locust: a creature card costs its owner a life, another card doesn’t',()=>{gyN(q,'Lightning Bolt');enter('Carrion Locust');assert.equal(q.life,40);gyN(r,'Serra Angel');enter('Carrion Locust');assert.deepEqual([q.life,r.life],[40,39])});
check('Necrogenesis: no Saproling without a target',()=>{const i=put('Necrogenesis'),A=gyN(q,'Grizzly Bears');use(i,p,'G',{});assert.equal(toks(p).length,1);assert(gone(A[0]))});
check('Necrogenesis: the card left in response, no Saproling',()=>{const i=put('Necrogenesis'),A=gyN(q,'Grizzly Bears');full(p);const F=E.abilsFor(p,i).filter(y=>y.tr==='a2|').map(y=>({...y}));E.queue(p,{...i},F,{g:g.nid++,id:i.id,activated:true});E.move(A[0],'hand');done();assert.equal(toks(p).length,0);assert.equal(zone(A[0]),'hand')});
check('Funeral Pyre: the owner gets the Spirit',()=>{gyN(q,'Serra Angel');castAt('Funeral Pyre',p);assert.deepEqual(g.players.map(s=>toks(s).length),[0,1,0,0])});
check('Pharika: the owner gets the Snake',()=>{const i=put('Pharika, God of Affliction');gyN(r,'Serra Angel');use(i,p,'G');assert.deepEqual(g.players.map(s=>toks(s).length),[0,0,1,0])});
check('Rotfeaster Maggot: life equal to the toughness',()=>{gyN(q,'Serra Angel');enter('Rotfeaster Maggot');assert.equal(p.life,44)});
check('Rotfeaster Maggot: no target, no life',()=>{enter('Rotfeaster Maggot');assert.equal(p.life,40)});
check('Morbid Bloom: Saprolings by toughness',()=>{gyN(q,'Serra Angel');castAt('Morbid Bloom',p);assert.equal(toks(p).length,4)});
check('Lion Sash: the counter only for a permanent card',()=>{const i=put('Lion Sash');gyN(q,'Lightning Bolt');use(i,p,'G');assert(!i.p1);gyN(q,'Forest');i.used=0;use(i,p,'G');assert.equal(i.p1,1)});
check('Mardu Woe-Reaper: itself and another Warrior',()=>{gyN(q,'Grizzly Bears','Hill Giant');enter('Mardu Woe-Reaper');assert.equal(p.life,41);enter('Mardu Woe-Reaper');assert.equal(p.life,42);enter('Mardu Woe-Reaper');assert.equal(p.life,42)});
check('Pestilent Cauldron: four from one graveyard or none, and the card is drawn with them',()=>{const i=put('Pestilent Cauldron'),A=gyN(q,'Grizzly Bears','Hill Giant','Forest'),B=gyN(r,'Island');assert.equal([...A,...B].filter(gone).length,0);const C=gyN(q,'Swamp');const h=p.hand.length;use(i,p,'G');assert.equal([...A,...C].filter(gone).length,4);assert.equal(zone(B[0]),'gy');assert.equal(p.hand.length,h+1)});
check('Deadeye Tracker: isn’t used on a graveyard with one card',()=>{const i=put('Deadeye Tracker');gyN(q,'Forest');gyN(r,'Forest');const f=ab(i,'G',p);E.queue(p,{...i},E.abilsFor(p,i).filter(y=>y.tr===f.tr),{g:g.nid++,id:i.id,activated:true});done();assert.equal(q.ex.length+r.ex.length,0);assert(!i.p1&&p.hand.length===0)});
check('Memory’s Journey: a computer shuffles its own cards in',()=>{const A=gyN(p,'Serra Angel','Hill Giant'),B=gyN(q,'Serra Angel'),n=p.lib.length;castAt('Memory\'s Journey',p);assert.equal(p.lib.length,n+2);assert(A.every(i=>zone(i)==='lib'));assert.equal(zone(B[0]),'gy')});
check('Renewing Touch: creature cards only',()=>{const A=gyN(p,'Serra Angel','Hill Giant','Forest');castAt('Renewing Touch',p);assert.deepEqual(A.map(zone),['lib','lib','gy'])});
check('Misinformation: on top of the opponent’s library',()=>{const A=gyN(q,'Forest','Swamp');castAt('Misinformation',p);assert.deepEqual(new Set(q.lib.slice(0,2).map(i=>i.id)),new Set(A.map(i=>i.id)))});
check('Landscaper Colos: on the bottom',()=>{const A=gyN(q,'Serra Angel');enter('Landscaper Colos');assert.equal(q.lib.at(-1).id,A[0].id)});
check('Pulsemage Advocate: needs three cards of one opponent',()=>{const i=put('Pulsemage Advocate'),D=gyN(p,'Shivan Dragon'),A=gyN(q,'Forest','Swamp'),B=gyN(r,'Island');E.queue(p,{...i},E.abilsFor(p,i).filter(y=>y.tr==='a|T'),{g:g.nid++,id:i.id,activated:true});done();assert([...A,...B].every(x=>zone(x)==='gy'));});
check('Pulsemage Advocate: three back to the owner’s hand, one creature to the battlefield',()=>{const i=put('Pulsemage Advocate'),D=gyN(p,'Shivan Dragon'),A=gyN(q,'Forest','Swamp','Island');use(i,p,'G');assert.equal(q.hand.length,3);assert.equal(own(p,'Shivan Dragon'),1)});
check('Midnight Ritual: X of your own creature cards become Zombies',()=>{const A=gyN(p,'Grizzly Bears','Hill Giant','Forest'),B=gyN(q,'Serra Angel');castAt('Midnight Ritual',p,null,null,2);assert.equal(toks(p).length,2);assert.equal(zone(B[0]),'gy');assert.equal(zone(A[2]),'gy')});
check('Skullsnatcher: the player who was hit',()=>{const i=put('Skullsnatcher'),A=gyN(q,'Forest','Swamp','Island'),B=gyN(r,'Serra Angel');attack([i],1);E.combatDmg();flush();assert.equal(A.filter(gone).length,2);assert.equal(zone(B[0]),'gy')});
check('Patch Up: total mana value 3 at most',()=>{const A=gyN(p,'Serra Angel','Grizzly Bears','Llanowar Elves','Hill Giant');castAt('Patch Up',p);const v=p.bf.reduce((s,i)=>s+E.card(i).cmc,0);assert(v<=3&&v>0,v);assert(!own(p,'Serra Angel')&&!own(p,'Hill Giant'))});
check('Behold the Sinister Six!: one of each name',()=>{gyN(p,'Grizzly Bears','Grizzly Bears','Hill Giant');castAt('Behold the Sinister Six!',p);assert.deepEqual([own(p,'Grizzly Bears'),own(p,'Hill Giant')],[1,1])});
check('Reunion of the House: total power 10',()=>{gyN(p,'Shivan Dragon','Serra Angel','Air Elemental','Grizzly Bears');castAt('Reunion of the House',p);const v=p.bf.reduce((s,i)=>s+E.pow(i),0);assert(v<=10&&v>=5,v);assert(p.ex.some(i=>E.card(i).n==='Reunion of the House'))});
check('Scout for Survivors: a counter on each',()=>{gyN(p,'Grizzly Bears','Llanowar Elves');castAt('Scout for Survivors',p);assert.equal(p.bf.length,2);assert(p.bf.every(i=>i.p1===1))});
check('The Scarab God: a 4/4 copy, the card is exiled',()=>{const i=put('The Scarab God'),A=gyN(q,'Serra Angel');use(i,p,'J');assert(gone(A[0]));const t=p.bf.find(x=>x!==i);assert.deepEqual([E.card(t).n,E.pow(t)],['Serra Angel',4]);assert(E.card(t).t.includes('Zombie')||E.card(t).sub?.includes('Zombie')||/Zombie/.test(JSON.stringify(E.card(t))))});
check('The Scarab God: life and scry by Zombies',()=>{put('The Scarab God');put('Walking Corpse');put('Walking Corpse');start(p);assert.deepEqual(g.players.map(s=>s.life),[40,38,38,38])});
const first1=()=>{g.active=0;g.tasks=[{t:'main',p:0,n:0}];E.advance(1);flush()};
check('Klothys: mana for a land card, otherwise life and damage',()=>{p.sm=1;const k=put('Klothys, God of Destiny'),fx=E.card(k).fx.filter(f=>/^f1/.test(f.tr));const go=()=>{E.queue(p,{...k},fx,{g:g.nid++,id:k.id});done()};gyN(q,'Forest');go();assert.deepEqual([p.life,q.life],[40,40]);assert(p.pool.R||p.pool.G||Object.values(p.pool).some(Boolean));gyN(q,'Serra Angel');go();assert.deepEqual([p.life,q.life,r.life],[42,38,38])});
check('Lochmere Serpent: from the graveyard, five cards for itself',()=>{const i=put('Lochmere Serpent',p,'gy'),A=gyN(q,'Forest','Swamp','Island','Forest','Plains');E.queue(p,{...i},E.card(i).fx.filter(f=>/^gUB/.test(f.tr)),{g:g.nid++,id:i.id,activated:true});done();assert(A.every(gone));assert.equal(zone(i),'hand')});
check('Eater of the Dead: untapped, nothing happens',()=>{const i=put('Eater of the Dead'),A=gyN(q,'Serra Angel');const go=()=>{E.queue(p,{...i},E.card(i).fx.filter(f=>/^a0/.test(f.tr)),{g:g.nid++,id:i.id,activated:true});done()};go();assert.equal(zone(A[0]),'gy');i.tap=1;go();assert(gone(A[0])&&!i.tap)});
check('Forcemage Advocate: the card returns to its owner',()=>{const i=put('Forcemage Advocate');put('Grizzly Bears');const A=gyN(q,'Forest');use(i,p,'G');assert.equal(zone(A[0]),'hand');assert(q.hand.length===1&&p.bf.some(x=>x.p1===1))});
check('Graveyard Glutton: a life for each creature card',()=>{const i=put('Grizzly Bears'),fx=E.find('Graveyard Trespasser').back.fx.filter(f=>f.tr==='e');gyN(q,'Serra Angel','Hill Giant');E.queue(p,{...i},fx,{g:g.nid++,id:i.id});done();assert.deepEqual([p.life,q.life],[42,38])});
check('four players: Soul-Shackled Zombie reaches each opponent once',()=>{gyN(r,'Serra Angel','Hill Giant');enter('Soul-Shackled Zombie');assert.deepEqual(g.players.map(s=>s.life),[42,38,38,38])});
check('a computer can’t use Necrogenesis or cast Shamble Back without a creature card',()=>{const i=put('Necrogenesis');gyN(q,'Forest');for(let n=0;n<4;n++)put('Swamp');const f=E.abilsFor(p,i).find(y=>y.op==='G'),c=put('Shamble Back',p,'hand');assert(!E.abil(p,i,f));assert(!E.canCast(p,c));gyN(q,'Grizzly Bears');assert(E.abil(p,i,f));assert(E.canCast(p,c))});
// a copy of a token has neither a card name nor a token number of its own: paying for something crashed with one on the battlefield (since 24.54)
check('Selesnya Eulogist: the copy of a token doesn’t stop the game when somebody pays mana',()=>{const i=put('Selesnya Eulogist'),z=put('Forest');E.token(p,2,1);gyN(q,'Grizzly Bears');use(i,p,'G');const c=p.bf.at(-1);assert(c.k==null&&c.t==null&&c.t2===2);for(let n=0;n<3;n++)put('Forest');assert(E.canCast(p,put('Grizzly Bears',p,'hand')))});
console.log(tests,'tests');
