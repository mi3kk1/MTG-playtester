// Combat: a priority window after blockers are declared and after first-strike damage (rules 509-510)
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let bad=0;const A=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,x)};let id=9e5,g,P,Q;
const neu=()=>{E.RND=Math.random;E.newGame([{name:'You',ai:false,deck:E.parseDeck(preList('shil'))},{name:'Opp',ai:true,deck:E.parseDeck(preList('rith'))}],{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.tr=[]});g.stack=[];g.tasks=[];g.turns=3;g.active=0;P=g.players[0];Q=g.players[1]};
const put=(k,o,z='bf',x={})=>{const i={id:id++,k,o,c:o,...x};g.players[o][z].push(i);return i};
const run=()=>{let r;for(let n=0;n<40;n++){r=E.advance(1);if(r!=='limit')break}return r};
const stop=()=>{const t=g.tasks[0];return t?.t==='stp'&&t.w?.length?t:null};

// CR 510.4: losing double strike between steps does not grant another hit.
neu();
{
  const bear=put('Grizzly Bears',0),gear=put('Fireshrieker',0),life=Q.life;
  E.attach(gear,bear);
  g.cb={p:0,atks:[{id:bear.id,def:1}],bl:{},s:0};
  E.combatDmg([1]);
  A('double strike hit in first step',Q.life===life-2);
  E.move(gear,'gy');E.sba();
  E.combatDmg([2],true);
  A('lost double strike cannot hit twice',Q.life===life-2);
}

// Gaining first strike late does not take away the regular damage assignment.
neu();
{
  const bear=put('Grizzly Bears',0),ace=put('Fencing Ace',0),gear=put('Bladed Pinions',0),life=Q.life;
  g.cb={p:0,atks:[bear,ace].map(i=>({id:i.id,def:1})),bl:{},s:0};
  E.combatDmg([1]);
  E.attach(gear,bear);
  A('first strike gained after the first step',E.has(bear,'1')&&Q.life===life-1);
  E.combatDmg([2],true);
  A('regular hit and second double strike hit',Q.life===life-4);
}

// you attack with a Giant Growth in hand: you get a window before damage
neu();let b=put('Grizzly Bears',0);put('Forest',0);put('Giant Growth',0,'hand');const l0=Q.life;
E.declare(P,[{id:b.id,def:1}]);let r=run();if(stop()?.bw!==1&&r==='stop'){stop().w=[];r=run()} // the attack stop (k 4) may come first
A('window after blockers, before damage',r==='stop'&&stop()?.bw===1&&Q.life===l0,r+' '+JSON.stringify(stop()));
const gg=P.hand[0];A('Giant Growth can be cast in the window',!!E.canCast(P,gg));E.move(gg,'gy');E.apply({...E.find('Giant Growth').fx[0],tg:b.id},P,gg,undefined,{id:gg.id}); // what the spell does when it resolves
A('the instant resolved in the window',(b.mp||0)===3,String(b.mp));
if(stop())stop().w=[];run();
A('combat damage after the window, pumped',Q.life===l0-5,String(l0-Q.life));

// without anything to answer with there is no window
neu();b=put('Grizzly Bears',0);const l1=Q.life;E.declare(P,[{id:b.id,def:1}]);r=run();
A('no window without an answer',Q.life===l1-2&&!stop()?.bw,r+' '+(l1-Q.life));

// double strike: a window after blockers and one after first-strike damage
neu();b=put('Fencing Ace',0);put('Forest',0);put('Giant Growth',0,'hand');const l2=Q.life;E.declare(P,[{id:b.id,def:1}]);r=run();if(stop()?.bw!==1&&r==='stop'){stop().w=[];r=run()}
A('double strike: first window',stop()?.bw===1&&Q.life===l2);stop().w=[];r=run();
A('double strike: first-strike damage, then a second window',stop()?.bw===2&&Q.life===l2-1,r+' '+(l2-Q.life));stop().w=[];run();
A('double strike: regular damage after it',Q.life===l2-2,String(l2-Q.life));

// the computer attacks you and you block: you get the window too
neu();const a=put('Grizzly Bears',1);const m=put('Grizzly Bears',0);put('Forest',0);put('Giant Growth',0,'hand');g.active=1;E.declare(Q,[{id:a.id,def:0}]);
r=run();for(let n=0;n<4&&r==='stop'&&stop()?.bw!==1;n++){stop().w=[];r=run()}
if(g.prompts[0]?.t==='block'){g.cb.bl[a.id]=[m.id];g.prompts.shift();r=run()}
A('defender gets the window after blocking',stop()?.bw===1&&E.where(a.id)?.z==='bf'&&E.where(m.id)?.z==='bf',r+' '+JSON.stringify(stop()));

// the combat summary (G.ks) covers the first-strike step and the regular step together
const fight=(k,blk)=>{neu();const a=put(k,0),w=blk&&put(blk,1),l=Q.life;E.declare(P,[{id:a.id,def:1}]);
  for(let n=0;n<60;n++){if(w&&g.cb?.blk&&!g.cb.bl[a.id]?.length)g.cb.bl[a.id]=[w.id];const r=E.advance(1);if(stop())stop().w=[];else if(r!=='limit')break}
  return{row:g.ks.R[0],lost:l-Q.life}};
let f=fight('Drana, Liberator of Malakir');A('first strike: the summary shows the damage dealt',f.lost===2&&f.row.p===2,JSON.stringify(f));
f=fight('Fencing Ace');A('double strike: the summary adds both steps',f.lost===2&&f.row.p===2,JSON.stringify(f));
f=fight('Grizzly Bears');A('no first strike: the summary is unchanged',f.lost===2&&f.row.p===2,JSON.stringify(f));
f=fight('Fencing Ace','Serra Angel');A('double strike, blocked: both hits and the damage taken',f.lost===0&&f.row.p===0&&f.row.b[0].z===2&&f.row.x===4&&f.row.tot===1,JSON.stringify(f));
f=fight('Drana, Liberator of Malakir','Grizzly Bears');A('a blocker killed by first strike stays in the summary',f.row.b.length===1&&f.row.b[0].z===2&&f.row.b[0].tot===1&&f.row.x===0&&!f.row.tot,JSON.stringify(f));
A('and is not logged a second time without damage',!g.log.some(l=>/no damage/.test(l.s)),JSON.stringify(g.log.slice(-4).map(l=>l.s)));

// "Pass for this combat" on the stack, with priority set to manual
const trig=(p,fx,x={})=>{const c=put('Grizzly Bears',p),it={id:id++,p,c,trig:1,fx:[{tr:'k',op:'L',a:['1','Y'],...fx}],...x};g.stack.push(it);return it};
const pass=(p,fx,x)=>{neu();g.fullPriority={0:true};g.cb={p:1,atks:[],bl:{}};g.cpass={0:1};trig(p,fx,x);const r=E.advance(1);return{r,on:!!g.cpass?.[0]}};
f=pass(1,{});A('passing for the combat: an untargeted trigger does not ask',f.r!=='stack'&&f.on,JSON.stringify(f));
f=pass(0,{tg:1});A('passing for the combat: neither does an own trigger',f.r!=='stack'&&f.on,JSON.stringify(f));
f=pass(1,{tg:1});A('a targeted trigger of someone else asks again',f.r==='stack'&&!f.on,JSON.stringify(f));
f=pass(1,{},{ab:1});A('so does an activated ability',f.r==='stack'&&!f.on,JSON.stringify(f));
console.log(bad?'FAIL '+bad:'ok all');
