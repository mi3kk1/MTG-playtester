// Commanders that die (rule 903.9a): the owner may put them into the command zone; left in the graveyard,
// undying or persist returns them.
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let gut=0,bad=0;const A=(n,c,x='')=>{if(!c){bad++;console.log('FAIL',n,x)}else gut++};let id=9e5,g,P,Q;
E.RND=(()=>{let s=12;return()=>(s=(s*16807)%2147483647)/2147483647})();
const neu=()=>{const S=[{name:'You',ai:false,deck:E.parseDeck(preList('mish'))},{name:'Geg',ai:true,sm:false,deck:E.parseDeck(preList('rith'))}];
  E.newGame(S,{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.gy=[];p.ex=[];p.cmd=[]});E.advance();g.players.forEach(p=>{p.hand=[];p.tr=[]});g.stack=[];g.tasks=[];g.cb=null;[P,Q]=g.players};
const put=(k,o=0,x={})=>{const i={id:id++,k,o,c:o,...x};if(!E.find(k))throw k;g.players[o].bf.push(i);return i};
const T=(n,f)=>{try{neu();f()}catch(e){bad++;console.log('FAIL',n,String(e.stack||e).split('\n').slice(0,4).join(' | '))}};
const z=i=>E.where(i.id)?.z;

T('a person is asked: the commander with undying waits in the graveyard',()=>{
  const c=put('Flayer of the Hatebound',0,{cmd:1});E.move(c,'gy');E.sba();
  A('in the graveyard',z(c)==='gy',z(c));A('owner is asked',g.prompts[0]?.t==='cmz'&&g.prompts[0].un===1,JSON.stringify(g.prompts[0]));
  E.undyRet({id:c.id},0,1);A('undying returns it with a +1/+1 counter',z(c)==='bf'&&E.byId(c.id).p1===1)});
T('the commander zone instead: no undying',()=>{
  const c=put('Flayer of the Hatebound',0,{cmd:1});E.move(c,'gy');E.sba();g.prompts.shift();E.move(E.where(c.id).c,'cmd',{force:1});
  A('in the command zone',z(c)==='cmd',z(c));A('not on the battlefield',!P.bf.some(i=>i.id===c.id))});
T('a computer opponent lets its commander return',()=>{
  const c=put('Kitchen Finks',1,{cmd:1});E.move(c,'gy');E.sba();
  A('persist returns it at once',z(c)==='bf'&&E.byId(c.id).p1===-1,z(c));A('nobody is asked',!g.prompts.length)});
const asked=(c,zz)=>{const p=g.prompts[0];A('owner is asked about '+zz,p?.t==='cmz'&&!p.un&&p.z===zz&&p.id===c.id&&p.h===0,JSON.stringify(p));A('it waits in '+zz,z(c)===zz,z(c))};
T('a dying commander: its owner chooses (graveyard or command zone)',()=>{
  const c=put('Grizzly Bears',0,{cmd:1});E.move(c,'gy');E.sba();asked(c,'gy')});
T('exiled, returned to the hand or put into the library: the owner is asked each time',()=>{
  for(const [to,zz] of [['ex','ex'],['hand','hand'],['lib','lib'],['top','lib']]){g.prompts=[];const c=put('Grizzly Bears',0,{cmd:1});E.move(c,to);E.sba();asked(c,zz)}});
T('a commander with a +1/+1 counter does not come back with undying: the plain choice',()=>{
  const c=put('Flayer of the Hatebound',0,{cmd:1,p1:1});E.move(c,'gy');E.sba();asked(c,'gy')});
T('a computer opponent always takes the command zone',()=>{
  for(const to of ['gy','ex','hand','lib']){const c=put('Grizzly Bears',1,{cmd:1});E.move(c,to);E.sba();A(to+': command zone',z(c)==='cmd',z(c))}
  A('nobody is asked',!g.prompts.length)});
T('flickered: back on the battlefield before the choice, nothing left to choose',()=>{
  const c=put('Grizzly Bears',0,{cmd:1});E.move(c,'ex');const n=E.move(E.where(c.id).c,'bf');E.sba();
  A('on the battlefield',z(c)==='bf',z(c));A('the question is moot',!g.prompts.some(t=>t.t==='cmz'))});
console.log(`${gut} ok, ${bad} failed`);
