// Attacking planeswalkers and battles
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let gut=0,bad=0;const A=(n,c,x='')=>{if(!c){bad++;console.log('FAIL',n,x)}else gut++};let id=9e5,g,P,Q,R;
E.RND=(()=>{let s=12;return()=>(s=(s*16807)%2147483647)/2147483647})();
const neu=(n=2)=>{const S=[{name:'You',ai:false,deck:E.parseDeck(preList('mish'))},{name:'Geg',ai:true,sm:false,deck:E.parseDeck(preList('rith'))},{name:'Dritt',ai:true,sm:false,deck:E.parseDeck(preList('rith'))}].slice(0,n);
  E.newGame(S,{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.gy=[];p.ex=[]});E.advance();g.players.forEach(p=>{p.hand=[];p.tr=[]});g.stack=[];g.tasks=[];g.cb=null;[P,Q,R]=g.players};
const put=(k,o=0,x={})=>{const i={id:id++,k,o,c:o,...x};if(!E.find(k))throw k;if(E.find(k).loy!=null&&i.loy==null)i.loy=E.find(k).loy;g.players[o].bf.push(i);return i};
// a battle enters the battlefield the normal way (defense counters, protector)
const bat=(k,o=0)=>{const i={id:id++,k,o,c:o};g.players[o].hand.push(i);return E.move(i,'bf')};
const b=i=>E.byId(i.id),on=i=>!!b(i);
const fight=(p,L,bl={})=>{E.declare(p,L);if(!g.cb)return false;Object.assign(g.cb.bl,bl);E.combatDmg();return true};
const T=(n,f,k)=>{try{neu(k);f()}catch(e){bad++;console.log('FAIL',n,String(e.stack||e).split('\n').slice(0,4).join(' | '))}};

T('battle card data',()=>{
  const c=E.find('Invasion of Tarkir');A('a battle',c.bat===1&&c.dfn===5,JSON.stringify([c.bat,c.dfn,c.p]));A('no power',c.p==null);A('back face',c.back?.n==='Defiant Thundermaw');
  A('Invasion of Zendikar has defense 3',E.find('Invasion of Zendikar').dfn===3);A('The Battle of Dragon Brothers has defense 6',E.find('The Battle of Dragon Brothers').dfn===6);
});

// ---------- planeswalkers ----------
T('an unblocked attacker damages the planeswalker, not the player',()=>{
  const j=put('Jace Beleren',1),a=put('Grizzly Bears',0);g.active=0;
  A('attackable',E.atkW(P).some(w=>w.id===j.id&&w.d===1));A('not my own',!E.atkW(Q).some(w=>w.id===j.id));
  fight(P,[{id:a.id,def:1,pw:j.id}]);A('loyalty 3 → 1',b(j).loy===1,b(j).loy);A('life unchanged',Q.life===40,Q.life);
});
T('enough damage destroys the planeswalker',()=>{
  const j=put('Jace Beleren',1),a=put('Craw Wurm',0);g.active=0;fight(P,[{id:a.id,def:1,pw:j.id}]);
  A('Jace is gone',!on(j));A('in the graveyard',Q.gy.some(x=>x.k==='Jace Beleren'));A('life unchanged',Q.life===40);
});
T('trample over a blocker goes to the planeswalker',()=>{
  const j=put('Jace Beleren',1,{loy:5}),a=put('Colossal Dreadmaw',0),bl=put('Grizzly Bears',1);g.active=0;
  fight(P,[{id:a.id,def:1,pw:j.id}],{[a.id]:[bl.id]});A('bear dies',!on(bl));A('4 trample to Jace',b(j)?.loy===1,b(j)?.loy);A('player untouched',Q.life===40);
});
T('a removed planeswalker takes nothing and the player neither',()=>{
  const j=put('Jace Beleren',1),a=put('Grizzly Bears',0);g.active=0;E.declare(P,[{id:a.id,def:1,pw:j.id}]);
  E.move(b(j),'gy');E.combatDmg();A('no damage to the player',Q.life===40,Q.life);
});
T('mixed attack: one at the player, one at the planeswalker',()=>{
  const j=put('Jace Beleren',1),a=put('Grizzly Bears',0),c=put('Craw Wurm',0);g.active=0;
  fight(P,[{id:a.id,def:1,pw:j.id},{id:c.id,def:1}]);A('Jace 1',b(j).loy===1);A('player 34',Q.life===34,Q.life);
});
T('illegal planeswalker attacks are cancelled',()=>{
  const j=put('Jace Beleren',0),k=put('Jace Beleren',1),a=put('Grizzly Bears',0),c=put('Grizzly Bears',0);g.active=0;
  E.declare(P,[{id:a.id,def:1,pw:j.id},{id:c.id,def:0,pw:k.id}]);A('both cancelled',!g.cb||!g.cb.atks.length,JSON.stringify(g.cb?.atks));
});
T('the attack only keeps plain fields',()=>{
  const j=put('Jace Beleren',1),a=put('Grizzly Bears',0);g.active=0;E.declare(P,[{id:a.id,def:1,pw:j.id,x:{y:1}}]);
  A('plain',JSON.stringify(g.cb.atks)===JSON.stringify([{id:a.id,def:1,pw:j.id}]),JSON.stringify(g.cb.atks));
});
T('the preview shows the planeswalker',()=>{
  const j=put('Jace Beleren',1),a=put('Grizzly Bears',0);g.active=0;E.declare(P,[{id:a.id,def:1,pw:j.id}]);
  const r=E.kampfV()[0];A('row names Jace',r.w===j.id&&r.wn==='Jace Beleren'&&r.p===2,JSON.stringify(r));
});
T('lifelink works on planeswalkers',()=>{
  const j=put('Jace Beleren',1),a=put('Grizzly Bears',0,{kx:'L'});g.active=0;fight(P,[{id:a.id,def:1,pw:j.id}]);A('gained 2',P.life===42,P.life);
});

// ---------- battles ----------
T('a Siege enters with defense counters and an opponent protects it',()=>{
  const s=bat('Invasion of Tarkir',0);A('5 defense',E.cnt(s,'defense')===5,JSON.stringify(s));A('protected by the opponent',s.pr===1);
  A('attackable by its controller',E.atkW(P).some(w=>w.id===s.id&&w.d===1));A('not by its protector',!E.atkW(Q).some(w=>w.id===s.id));
});
T('Siege protector: the opponent with the least untapped power',()=>{
  put('Craw Wurm',1);put('Grizzly Bears',2);const s=bat('Invasion of Tarkir',0);A('Dritt protects',s.pr===2,s.pr);
  A('Geg may attack it too',E.atkW(Q).some(w=>w.id===s.id&&w.d===2));
},3);
T('attacking a battle removes defense counters',()=>{
  const s=bat('Invasion of Tarkir',0),a=put('Grizzly Bears',0);g.active=0;fight(P,[{id:a.id,def:1,pw:s.id}]);
  A('3 defense left',E.cnt(b(s),'defense')===3);A('protector unhurt',Q.life===40);
});
T('the protector blocks for the battle',()=>{
  const s=bat('Invasion of Tarkir',0),a=put('Grizzly Bears',0),d=put('Grizzly Bears',1);g.active=0;fight(P,[{id:a.id,def:1,pw:s.id}],{[a.id]:[d.id]});
  A('defense unchanged',E.cnt(b(s),'defense')===5);
});
T('a defeated Siege is exiled and cast transformed',()=>{
  const s=bat('Invasion of Tarkir',0),a=put('Craw Wurm',0);g.active=0;fight(P,[{id:a.id,def:1,pw:s.id}]);
  A('battle gone',!on(s));const it=g.stack.at(-1);A('back face on the stack',it&&it.c.id===s.id&&it.c.f===1,JSON.stringify(it));
  E.resolve();const t=P.bf.find(x=>x.id===s.id);A('Defiant Thundermaw on the battlefield',t&&E.card(t).n==='Defiant Thundermaw',t&&E.card(t).n);
});
T('the protector cannot attack it',()=>{
  const s=bat('Invasion of Tarkir',0),a=put('Grizzly Bears',1);g.active=1;E.declare(Q,[{id:a.id,def:1,pw:s.id}]);A('cancelled',!g.cb||!g.cb.atks.length);
});
T('damage from a spell removes defense counters',()=>{
  const s=bat('Invasion of Tarkir',0);E.strike(b(s),'#3',Q,{},'Shock');A('2 left',E.cnt(b(s),'defense')===2,JSON.stringify(b(s)));
});
T('a new protector when the old one is out',()=>{
  const s=bat('Invasion of Tarkir',0);const k=s.pr,o=k===1?2:1;E.hurt(g.players[k],99,'test');E.sba();A('the other opponent protects it',b(s)?.pr===o,b(s)?.pr);
},3);
T('proliferate does not add defense counters',()=>{
  const s=bat('Invasion of Tarkir',0);const j=put('Jace Beleren',0);E.apply(E.parseFx('S:pr'),P,{id:-1,k:'Grizzly Bears',c:0,o:0},undefined,{});A('still 5',E.cnt(b(s),'defense')===5,E.cnt(b(s),'defense'));A('proliferate ran (Jace 4)',b(j).loy===4,b(j).loy);
});

// ---------- computer opponents ----------
T('an unblockable attacker goes after a planeswalker',()=>{
  const j=put('Jace Beleren',0),a=put('Craw Wurm',1);g.active=1;const L=E.pickAtk(Q);
  A('attacks Jace',L&&L.some(x=>x.id===a.id&&x.pw===j.id&&x.def===0),JSON.stringify(L));
});
T('the computer attacks its own Siege',()=>{
  const s=bat('Invasion of Tarkir',1),a=put('Craw Wurm',1);g.active=1;const L=E.pickAtk(Q);
  A('attacks the battle',L&&L.some(x=>x.id===a.id&&x.pw===s.id&&x.def===0),JSON.stringify(L));
});
T('a lethal attack still goes at the player',()=>{
  const j=put('Jace Beleren',0),a=put('Craw Wurm',1);P.life=5;g.active=1;const L=E.pickAtk(Q);
  A('attacks the player',L&&L.some(x=>x.id===a.id&&x.pw==null),JSON.stringify(L));
});

console.log(`${gut} ok, ${bad} failed`);
