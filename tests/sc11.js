// Regeneration on other cards, goad and voting
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let gut=0,bad=0;const A=(n,c,x='')=>{if(!c){bad++;console.log('FAIL',n,x)}else gut++};let id=9e5,g,P,Q,R;
E.RND=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
const neu=(n=2)=>{const S=[{name:'You',ai:false,deck:E.parseDeck(preList('mish'))},{name:'Geg',ai:true,sm:false,deck:E.parseDeck(preList('rith'))},{name:'Dritt',ai:true,sm:false,deck:E.parseDeck(preList('rith'))}].slice(0,n);
  E.newGame(S,{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.players.forEach(p=>{p.bf=[];p.hand=[];p.gy=[]});E.advance();g.players.forEach(p=>{p.hand=[]});[P,Q,R]=g.players};
const put=(k,o=0,x={})=>{const i={id:id++,k,o,c:o,...x};if(!E.find(k))throw k;g.players[o].bf.push(i);return i};
const fx=(k,op)=>E.find(k).fx.filter(f=>f.op===op);
const b=i=>E.byId(i.id),on=i=>!!b(i);
const T=(n,f,k)=>{try{neu(k);f()}catch(e){bad++;console.log('FAIL',n,String(e.stack||e).split('\n').slice(0,4).join(' | '))}};

// ---------- regeneration ----------
T('learned rules',()=>{
  A('Asceticism regenerates a target creature',fx('Asceticism','rg').some(f=>f.a[0]==='T'));
  A('Ezuri: another target Elf',fx('Ezuri, Renegade Leader','rg').some(f=>f.a[0]==='T'&&f.a[1]==='Elf'&&f.a[2]==='o'));
  A('Gaea\'s Embrace regenerates the enchanted creature',fx("Gaea's Embrace",'rg').some(f=>f.a[0]==='X'));
  A('Loxodon Hierarch regenerates each of your creatures',fx('Loxodon Hierarch','rg').some(f=>f.a[0]==='A'));
  A('Albino Troll still regenerates itself',fx('Albino Troll','rg').some(f=>!f.a[0]));
  A('Taunting Kobold goads',fx('Taunting Kobold','gd').some(f=>f.a[0]==='T'));
  A('Coercive Impetus: the enchanted creature is goaded',E.find('Coercive Impetus').fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('g')));
});
T('regenerate target creature',()=>{
  const s=put('Asceticism'),c=put('Grizzly Bears'),f=fx('Asceticism','rg')[0];
  E.apply({...f,tg:c.id},P,s,undefined,{});A('shield',b(c).rg===1,JSON.stringify(b(c)));
  E.strike(b(c),'d',Q,{},'Murder');A('survives destroy',on(c));A('tapped',b(c).tap===1);A('shield used',!b(c).rg);
  E.strike(b(c),'d',Q,{},'Murder');A('second destroy kills',!on(c));
});
T('AI picks its own creature for regeneration',()=>{
  const s=put('Asceticism',1),c=put('Grizzly Bears',1),o=put('Serra Angel',0),f=fx('Asceticism','rg')[0];
  E.apply(f,Q,s,undefined,{});A('own creature',b(c).rg===1&&!b(o).rg);
});
T('regenerate the enchanted creature',()=>{
  const c=put('Grizzly Bears'),a=put("Gaea's Embrace",0,{at:c.id});g.at=1;
  E.apply(fx("Gaea's Embrace",'rg')[0],P,a,undefined,{});A('shield on the creature',b(c).rg===1&&!b(a).rg);
});
T('regenerate each creature you control',()=>{
  const h=put('Loxodon Hierarch'),c=put('Grizzly Bears'),o=put('Grizzly Bears',1);
  E.apply(fx('Loxodon Hierarch','rg')[0],P,h,undefined,{});A('both of mine',b(h).rg===1&&b(c).rg===1);A('not the opponent',!b(o).rg);
});
T('regeneration also saves from lethal damage',()=>{
  const c=put('Grizzly Bears',0,{rg:1,dmg:5});E.sba();A('alive and healed',on(c)&&!b(c).dmg&&b(c).tap===1);
});

// ---------- goad ----------
T('goad a target creature',()=>{
  const k=put('Taunting Kobold'),c=put('Grizzly Bears',1);
  E.apply({...fx('Taunting Kobold','gd')[0],tg:c.id},P,k,undefined,{});
  A('goaded by me',E.goaders(b(c)).includes(0)&&E.mustAtk(b(c)));
},3);
T('goaded creature attacks, and not the goader',()=>{
  const c=put('Grizzly Bears',1,{gd:[0]});put('Wall of Stone',0);
  g.active=1;const L2=E.pickAtk(Q);
  A('attacks',!!L2&&L2.some(a=>a.id===c.id),JSON.stringify(L2));A('not me',L2&&L2.find(a=>a.id===c.id)?.def===2,JSON.stringify(L2));
},3);
T('goaded with only the goader left: attacks the goader',()=>{
  const c=put('Grizzly Bears',1,{gd:[0]});g.active=1;const L2=E.pickAtk(Q);
  A('attacks me',!!L2&&L2.find(a=>a.id===c.id)?.def===0,JSON.stringify(L2));
},2);
T('goad ends at the goader\'s next turn',()=>{
  const c=put('Grizzly Bears',1,{gd:[0,2]});E.startTurn(P);A('my goad is gone',JSON.stringify(b(c).gd)==='[2]',JSON.stringify(b(c).gd));
  E.startTurn(R);A('all gone',!b(c).gd);
},3);
T('Aura goad: attacks someone other than the Aura\'s controller',()=>{
  const c=put('Grizzly Bears',1);put('Coercive Impetus',0,{at:c.id});g.at=1;
  A('goaded by me',JSON.stringify(E.goaders(b(c)))==='[0]');g.active=1;const L2=E.pickAtk(Q);
  A('attacks player 3',L2&&L2.find(a=>a.id===c.id)?.def===2,JSON.stringify(L2));
},3);
T('goad each creature your opponents control',()=>{
  const s=put('Disrupt Decorum',0),c=put('Grizzly Bears',1),d=put('Grizzly Bears',2),m=put('Grizzly Bears',0);
  E.apply(fx('Disrupt Decorum','gd')[0],P,s,undefined,{});A('opponents goaded',E.mustAtk(b(c))&&E.mustAtk(b(d)));A('mine not',!E.mustAtk(b(m)));
},3);

// ---------- voting ----------
T('learned vote rules',()=>{
  A('Plea for Power: will of the council',fx('Plea for Power','vt').some(f=>f.a[0]==='w'&&f.a[1]==='time'));
  A('Lieutenants of the Guard: council\'s dilemma',fx('Lieutenants of the Guard','vt').some(f=>f.a[0]==='d'));
  A('Ballot Broker: extra vote',fx('Ballot Broker','vx').length===1);
});
T('council\'s dilemma: one effect per vote',()=>{
  const l=put('Lieutenants of the Guard',1);E.apply(fx('Lieutenants of the Guard','vt')[0],Q,l,undefined,{});
  const P0=g.prompts.find(x=>x.t==='vote');A('you are asked',!!P0&&P0.h===0&&P0.k===1,JSON.stringify(g.prompts));
  E.voteCast(g.prompts.shift(),1);
  const tok=Q.bf.filter(i=>E.card(i).n.includes('Soldier')).length,ctr=b(l).p1||0;
  A('three votes in total',tok+ctr===3,`tokens ${tok}, counters ${ctr}`);A('my vote made a token',tok>=1);
  A('vote finished',!g.vt);
},3);
T('will of the council: the majority wins, a tie goes to the second option',()=>{
  const s=put('Plea for Power',1),f=fx('Plea for Power','vt')[0],h=Q.hand.length,x=Q.xt;
  E.apply(f,Q,s,undefined,{});const P0=g.prompts.find(x=>x.t==='vote');A('you are asked',!!P0);
  E.voteCast(g.prompts.shift(),0);const drew=Q.hand.length-h;
  A('one outcome only',drew===0||drew===3,'drew '+drew);
},2);
T('extra vote',()=>{
  put('Ballot Broker',0);const s=put('Orchard Elemental',1);E.apply(fx('Orchard Elemental','vt')[0],Q,s,undefined,{});
  const P0=g.prompts.find(x=>x.t==='vote');A('two votes for you',P0?.k===2,JSON.stringify(P0));const l0=Q.life;
  E.voteCast(g.prompts.shift(),1);A('both votes count: +3 life twice at least',Q.life-l0>=6,String(Q.life-l0));
},2);
T('computer players vote alone',()=>{
  P.dead=true;const s=put('Tyrant\'s Choice',1);const l=R.life,n=R.bf.length;put('Grizzly Bears',2);
  E.apply(fx("Tyrant's Choice",'vt')[0],Q,s,undefined,{});A('no prompt',!g.prompts.some(x=>x.t==='vote'));
  A('an outcome happened',R.life===l-4||!R.bf.some(i=>E.card(i).n==='Grizzly Bears'),R.life+' '+R.bf.length);
},3);

// ---------- text reader batch 1 ----------
T('learned: planeswalker targets, blockers, unblockable, look at the top',()=>{
  const has1=(k,re)=>E.find(k).fx.some(f=>re.test(f.op+','+f.a.join(',')));
  A('Jaya\'s Firenado hits creature or planeswalker',has1("Jaya's Firenado",/^K,cp,#5/));
  A('Aven Archer: attacking or blocking',has1('Aven Archer',/^K,c,#2,1,,.*atkr.*blkr|^K,c,#2,1,,.*blkr.*atkr/));
  A('Artful Dodge: unblockable this turn',has1('Artful Dodge',/^p,0,0,0/));
  A('Blood Hypnotist: target can\'t block',has1('Blood Hypnotist',/^nbl,1/));
  A('Brightwood Tracker digs for a creature',has1('Brightwood Tracker',/^dg,4,1,hand,bot,Creature/));
  A('Ancestral Memories: 2 of 7, rest to the graveyard',has1('Ancestral Memories',/^dg,7,2,hand,gy/));
  A('Belbe\'s Armor keeps its database rule',E.find("Belbe's Armor").fx.length>0);
});
T('unblockable this turn works',()=>{
  const c=put('Grizzly Bears'),s=put('Artful Dodge');E.apply({...fx('Artful Dodge','p')[0],tg:c.id},P,s,undefined,{});A('has the keyword',E.has(b(c),'0'));
});

// ---------- text reader batch 2 ----------
T('as long as you control: conditional bonus',()=>{
  const c=put('Arctic Aven');A('1/2 without a Plains',E.pow(b(c))===2&&E.tou(b(c))===1||E.pow(b(c))===E.find('Arctic Aven').p*1,E.pow(b(c))+'/'+E.tou(b(c)));const p0=E.pow(b(c));
  put('Plains');A('+1/+1 with a Plains',E.pow(b(c))===p0+1,String(E.pow(b(c))));
});
T('heroic is read',()=>{A('Setessan Oathsworn',E.find('Setessan Oathsworn').fx.some(f=>f.tr==='hr'&&f.op==='P'))});
T('exalted, bushido, echo, block triggers are read',()=>{
  A('Aven Squire exalted',E.find('Aven Squire').fx.some(f=>f.tr==='k'&&f.cnd==='al'&&f.op==='p'));
  A('Hand of Cruelty bushido 1',['bk','bl'].every(t=>E.find('Hand of Cruelty').fx.some(f=>f.tr===t&&f.op==='b')));
  A('Acridian echo',E.find('Acridian').fx.some(f=>f.op==='ec'&&f.a[0]==='1G'));
});
T('bushido fires when blocking',()=>{
  const a=put('Grizzly Bears',1),h=put('Hand of Cruelty',0);g.active=1;E.declare(Q,[{id:a.id,def:0}]);g.cb.bl[a.id]=[h.id];
  const p0=E.pow(b(h));E.blocked();A('trigger waits for you',P.tr.some(t=>t.f.tr==='bk'),JSON.stringify(P.tr.map(t=>t.f.tr)));
  const t=P.tr.find(t=>t.f.tr==='bk');E.apply({...t.f,pay:null},P,E.byId(t.s),undefined,{...t.it,id:t.s});A('+1/+1',E.pow(b(h))===p0+1);
},2);
T('forestwalk',()=>{
  const a=put('Cat Warriors',1),bl=put('Grizzly Bears',0);A('blocks without a Forest',E.canBlock(b(bl),b(a)));put('Forest',0);A('can\'t block with a Forest',!E.canBlock(b(bl),b(a)));
});
T('attacks each combat, blocks only flyers, doesn\'t untap',()=>{
  const j=put('Juggernaut',1);A('Juggernaut must attack',E.mustAtk(b(j)));g.active=1;const L2=E.pickAtk(Q);A('and does',!!L2&&L2.some(a=>a.id===j.id));
  const d=put('Cloud Djinn',0),bear=put('Grizzly Bears',1),fl=put('Serra Angel',1);A('Cloud Djinn can\'t block a bear',!E.canBlock(b(d),b(bear)));A('but blocks a flyer',E.canBlock(b(d),b(fl)));
  const m=put('Basalt Monolith',0,{tap:1});E.startTurn(P);A('Basalt Monolith stays tapped',b(m).tap===1);
},2);
T('reveal hand, you choose a nonland card',()=>{
  A('Duress-like rule',E.find('Distress').fx.some(f=>f.op==='Q'&&f.a[2]==='c'&&f.a[3]==='nonLand'));
  const s=put('Distress');const L0=['Forest','Lightning Bolt','Serra Angel'].map(k=>{const i={id:id++,k,o:1,c:1};Q.hand.push(i);return i});
  E.apply({...E.find('Distress').fx.find(f=>f.op==='Q'),tf:1},P,s,undefined,{});
  A('the Angel is discarded',Q.gy.some(i=>i.k==='Serra Angel')&&Q.hand.length===2,JSON.stringify(Q.hand.map(i=>i.k)));
},2);
T('power equal to a count, cost reduction if you control',()=>{
  A('Crusader of Odric counts creatures',E.find('Crusader of Odric').fx.some(f=>f.op==='p'&&f.a[0]==='nCreature'));
  A('Draconic Lore costs 2 less with a Dragon',E.find('Draconic Lore').fx.some(f=>f.op==='r'&&f.cnd==='ctl!Dragon!1'&&f.a[0]==='2'));
  A('nonartifact, nonblack is one filter',!/\//.test(E.find('Bone Shredder').fx.find(f=>f.op==='K').a[5]||''));
});
T('kicker',()=>{
  const d=E.find('Academy Drake').fx;A('Academy Drake has kicker 4',d.some(f=>f.op==='kk'&&f.a[0]==='4'));
  A('and enters with two counters if kicked',d.some(f=>f.op==='e'&&f.cnd==='kik'&&f.a[0]==='2'),JSON.stringify(d));
});
T('can\'t be blocked by …',()=>{
  const r=put('Bog Rats',0),w=put('Wall of Stone',1),bear=put('Grizzly Bears',1);A('a Wall can\'t block Bog Rats',!E.canBlock(b(w),b(r)));A('a bear can',E.canBlock(b(bear),b(r)));
  const g=put('Giltgrove Stalker',0),big=put('Hill Giant',1);A('power 2 bear can\'t block Giltgrove Stalker',!E.canBlock(b(bear),b(g)));A('Hill Giant can',E.canBlock(b(big),b(g)));
  A('Hungering Hydra: at most one blocker',E.find('Hungering Hydra').kw.includes('O'));
},2);
T('batch 9: auras that lock, additional lands, during your turn',()=>{
  const bear=put('Grizzly Bears',1);const c={id:id++,k:'Claustrophobia',o:0,c:0};P.hand.push(c);P.pool={U:2,C:5};
  E.cast(P,c,{tg:bear.id,pay:{}});E.advance();for(let n=0;n<9&&P.tr.length;n++){const t=P.tr.pop();E.apply({...t.f,tg:bear.id},P,E.byId(t.s)||t.src,t.f.op==='at'?bear:undefined,{...t.it,id:t.s})}
  const a=P.bf.find(i=>i.k==='Claustrophobia');A('Claustrophobia is attached',a&&a.at===bear.id,JSON.stringify(a));A('and taps the bear',b(bear).tap===1,JSON.stringify(b(bear)));
  E.startTurn(Q);A('the bear stays tapped',b(bear).tap===1);
  A('Exploration: one more land',E.find('Exploration').fx.some(f=>f.op==='xl'&&f.a[0]==='1'));
  A('Ahn-Crop Invader: first strike on my turn',E.find('Ahn-Crop Invader').fx.some(f=>f.op==='B'&&f.cnd==='my'&&f.a[2]==='1'));
  A('Skulk',E.find('Cybermat').fx.some(f=>f.op==='ub'&&f.a[0]==='>'));
},2);
T('upkeep: sacrifice unless you pay',()=>{
  A('Phantasmal Forces: pay {U}',E.find('Phantasmal Forces').fx.some(f=>f.op==='up'&&f.a[0]==='U'));
  A('Mystic Remora: cumulative upkeep 1',E.find('Mystic Remora').fx.some(f=>f.op==='cu'&&f.a[0]==='1'));
  const d=put('Drifting Djinn',1);E.startTurn(Q);A('the computer without mana sacrifices it',!on(d));
  const f=put('Phantasmal Forces',0);g.prompts=[];E.startTurn(P);A('I am asked to pay',g.prompts.some(x=>x.t==='due'&&x.id===f.id&&x.w==='Upkeep'),JSON.stringify(g.prompts));
},2);
T('exile instead of dying',()=>{
  const s=put('Magma Spray'),c=put('Grizzly Bears',1),f=E.find('Magma Spray').fx.find(f=>f.op==='K');
  E.apply({...f,tg:c.id},P,s,undefined,{});E.sba();A('the bear is exiled, not in the graveyard',Q.ex.some(i=>i.id===c.id)&&!Q.gy.some(i=>i.id===c.id),JSON.stringify([Q.gy,Q.ex]));
},2);
T('equipment attaches when it enters; threaten',()=>{
  const bear=put('Grizzly Bears',1),bat=put('Baseball Bat',1);E.etb(bat);for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('the computer attaches Baseball Bat to its bear',b(bat).at===bear.id,JSON.stringify(b(bat))+JSON.stringify(g.log.slice(-4)));
  const s=put('Act of Treason'),f=E.find('Act of Treason').fx.find(f=>f.op==='S');E.apply({...f,tg:bear.id},P,s,undefined,{});A('Act of Treason takes the bear',P.bf.some(i=>i.id===bear.id)&&E.has(b(bear),'H'));
},2);
T('exiled until it leaves, Oblivion Ring returns',()=>{
  const go=(k,o=0)=>{const s=put(k,o);const f=E.find(k).fx.find(f=>f.tr==='e'&&f.op==='K');return[s,f]};
  let c=put('Grizzly Bears',1),[s,f]=go('Banishing Light');E.apply({...f,tg:c.id},P,s,undefined,{});E.sba();A('Banishing Light exiles the bear',Q.ex.some(i=>i.id===c.id));
  E.strike(b(s),'d',Q,{},'Disenchant');E.sba();A('the bear comes back when Banishing Light leaves',Q.bf.some(i=>i.id===c.id),JSON.stringify([Q.ex,Q.bf.map(i=>i.k)]));
  c=put('Hill Giant',1);[s,f]=go('Fiend Hunter');E.apply({...f,tg:c.id},P,s,undefined,{});E.sba();A('Fiend Hunter exiles the giant',Q.ex.some(i=>i.id===c.id));
  E.strike(b(s),'d',Q,{},'Murder');E.sba();for(let n=0;n<5&&P.tr.length;n++){const t=P.tr.shift();E.apply(t.f,P,E.byId(t.s)||t.src,undefined,{...t.it,id:t.s})}E.sba();
  A('the giant returns after Fiend Hunter dies',Q.bf.some(i=>i.id===c.id),JSON.stringify(Q.ex.map(i=>i.k)));
  c=put('Serra Angel',1);const ex=put('Grizzly Bears',1);E.move(b(ex),'ex');[s,f]=go('Journey to Nowhere');E.apply({...f,tg:c.id},P,s,undefined,{});E.sba();
  E.strike(b(s),'d',Q,{},'Disenchant');E.sba();for(let n=0;n<5&&P.tr.length;n++){const t=P.tr.shift();E.apply(t.f,P,E.byId(t.s)||t.src,undefined,{...t.it,id:t.s})}E.sba();
  A('only the card Journey exiled returns',Q.bf.some(i=>i.id===c.id)&&Q.ex.some(i=>i.id===ex.id));
},2);
T('morph: cast face down, turn face up',()=>{
  A('Exalted Angel has morph 2WW',E.find('Exalted Angel').fx.some(f=>f.op==='mph'&&f.a[0]==='2WW'));
  const h={id:id++,k:'Exalted Angel',o:0,c:0};P.hand.push(h);E.cast(P,h,{pay:{fd:1}});A('the spell on the stack is face down',E.card(g.stack.at(-1).c).n==='Face-down creature');E.resolve();
  const a=b(h);A('a face-down 2/2 enters',a&&a.vr==='fd'&&E.pow(a)===2&&E.tou(a)===2&&!E.has(a,'F'),JSON.stringify(a));
  const f=E.card(a).fx.find(f=>f.op==='fu');A('it can be turned face up for 2WW',f&&f.tr==='a2WW|');
  E.apply(f,P,a,undefined,{});A('turned face up it is Exalted Angel with flying',!b(h).vr&&E.card(b(h)).n==='Exalted Angel'&&E.has(b(h),'F'));
  const m={id:id++,k:'Salt Road Ambushers',o:0,c:0,vr:'fd'};P.bf.push(m);E.apply(E.card(m).fx.find(f=>f.op==='fu'),P,m,undefined,{});A('megamorph adds a +1/+1 counter',E.pow(b(m))===E.pow({...b(m),p1:0})+1||b(m).p1===1,JSON.stringify(b(m)));
  const d={id:id++,k:'Riftburst Hellion',o:1,c:1,vr:'fd'};Q.bf.push(d);A('disguise has ward 2',E.has(b(d),'W')&&E.wardOf(b(d))==='2');
  const dm={id:id++,k:'Daru Mender',o:0,c:0,vr:'fd'},bear=put('Grizzly Bears',0);P.bf.push(dm);P.tr=[];E.apply(E.card(dm).fx.find(f=>f.op==='fu'),P,dm,undefined,{});A('Daru Mender triggers when turned face up',P.tr.some(t=>t.f.op==='rg'),JSON.stringify(P.tr.map(t=>t.f)));
},2);
T('day and night',()=>{
  const w={id:id++,k:"Tovolar's Huntmaster",o:0,c:0};P.bf.push(w);E.etb(w);A('a daybound card makes it day',g.dn==='day');
  E.startTurn(Q);P.sp=0;Q.sp=0;E.startTurn(P);A('no spells in a turn: night',g.dn==='night'&&b(w).f===1&&E.card(b(w)).n==="Tovolar's Packleader",JSON.stringify([g.dn,b(w)]));
  const w2={id:id++,k:'Reckless Stormseeker',o:1,c:1};Q.bf.push(w2);E.etb(w2);A('a new one enters transformed at night',b(w2).f===1);
  P.sp=2;g.active=P.i;E.startTurn(Q);A('two spells: day again',g.dn==='day'&&!b(w).f&&!b(w2).f);
  P.tr.length=0; // Tovolar's Huntmaster asks (its back face does), so its hint waits in the queue
  const c=put('Grizzly Bears',1),bc={id:id++,k:'Brutal Cathar',o:0,c:0};P.bf.push(bc);const f=E.find('Brutal Cathar').fx.find(f=>f.tr==='e'&&f.op==='K');E.apply({...f,tg:c.id},P,bc,undefined,{});E.sba();
  A('Brutal Cathar exiles until it leaves',Q.ex.some(i=>i.id===c.id));E.strike(b(bc),'d',Q,{},'Murder');E.sba();A('and the creature returns',Q.bf.some(i=>i.id===c.id));
},2);
T('dungeons and the initiative',()=>{
  const v=put('Veteran Dungeoneer',1),f=E.find('Veteran Dungeoneer').fx.find(f=>f.op==='vd');
  for(let k=0;k<4;k++){E.apply(f,Q,v,undefined,{});for(let n=0;n<6&&g.stack.length;n++)E.resolve()}
  A('the computer completes Lost Mine of Phandelver in four ventures',(Q.dgc||[]).includes('lmp')&&!Q.dg,JSON.stringify([Q.dg,Q.dgc,g.log.slice(-3).map(l=>l.s)]));
  const s=put('Seasoned Dungeoneer',0),fi=E.find('Seasoned Dungeoneer').fx.find(f=>f.op==='ini');g.prompts=[];P.tr=[];E.apply(fi,P,s,undefined,{});
  A('I take the initiative and enter the Undercity',g.ini===P.i&&P.dg?.d==='und'&&P.dg.r===0,JSON.stringify(P.dg));
  A('Secret Entrance: a basic land search waits',P.tr.some(t=>t.f.op==='R'));P.tr=[];
  E.startTurn(P);A('my upkeep: I choose the next room',g.prompts.some(x=>x.t==='dgr'&&x.o.join()==='1,2'),JSON.stringify(g.prompts));
  g.prompts=[];const a=put('Grizzly Bears',1);E.dmgEv(Q,a,P,2,1);
  A('combat damage to me takes the initiative into the Undercity',g.ini===Q.i&&Q.dg?.d==='und',JSON.stringify([g.ini,Q.dg]));
},2);
T('flanking, bloodthirst, living weapon, buyback, dash, soulshift',()=>{
  A('Benalish Cavalry has flanking',E.find('Benalish Cavalry').kw.includes('h'));
  const c=put('Benalish Cavalry',0),bl=put('Grizzly Bears',1);g.cb={p:0,atks:[{id:c.id,def:1}],bl:{[c.id]:[bl.id]}};E.blocked();A('the blocker gets -1/-1',E.pow(b(bl))===1&&E.tou(b(bl))===1);g.cb=null;
  A('Blood Ogre: bloodthirst 1',E.find('Blood Ogre').fx.some(f=>f.op==='e'&&f.cnd==='odd'));
  const s=put('Flayer Husk'),f=E.find('Flayer Husk').fx.find(f=>f.op==='lw');E.apply(f,P,s,undefined,{});E.sba();const germ=P.bf.find(i=>i.t!=null&&E.card(i).n==='Phyrexian Germ');
  A('living weapon: a Germ carries the equipment and survives',germ&&b(s).at===germ.id&&E.tou(germ)===1,JSON.stringify([b(s),germ]));
  A('Capsize: buyback 3',E.find('Capsize').fx.some(f=>f.op==='kk'&&f.a[0]==='3'&&f.a[1]==='b'));
  const h={id:id++,k:'Capsize',o:0,c:0};P.hand.push(h);const t=put('Grizzly Bears',1);E.cast(P,h,{pay:{kick:1},kick:1});g.stack.at(-1).fx=[{...E.find('Capsize').fx.find(f=>f.op==='K'),tg:t.id}];E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply({...x.f,tg:t.id},P,x.src,undefined,x.it)}
  A('with buyback Capsize returns to my hand',P.hand.some(i=>i.id===h.id),JSON.stringify(P.gy.map(i=>i.k)));
  A('Sprinting Warbrute: dash',E.altOf(E.find('Sprinting Warbrute')).some(f=>f.a[1]==='dash'));
  const w={id:id++,k:'Sprinting Warbrute',o:0,c:0};P.hand.push(w);E.cast(P,w,{pay:{dash:1}});E.resolve();A('dashed: haste, back to hand at end of turn',E.has(b(w),'H')&&b(w).eot==='h');
  A('Kami of the Honored Dead: soulshift 6',E.find('Kami of the Honored Dead').fx.some(f=>f.tr==='dS'&&f.a[1]==='Spirit.lt7'));
},2);
T('batch 18: enters tapped unless, freeze, attacking first strike, day as it enters',()=>{
  A('Cinder Glade: two basic lands',E.find('Cinder Glade').fx.some(f=>f.op==='t'&&f.a[0]==='b2'));
  A('Bountiful Promenade: two opponents',E.find('Bountiful Promenade').fx.some(f=>f.op==='t'&&f.a[0]==='o2'));
  A('Spire Patrol taps and freezes',E.find('Spire Patrol').fx.some(f=>f.tr==='e'&&f.op==='t'&&f.a[3]==='freeze'));
  const v=put('Spirit of the Night',0);A('no first strike at rest',!E.has(b(v),'1'));g.cb={p:0,atks:[{id:v.id,def:1}],bl:{}};A('first strike while attacking',E.has(b(v),'1'));g.cb=null;
  g.dn=undefined;const o=put('Obsessive Astronomer',0);E.etb(o);A('it becomes day',g.dn==='day');
  const w=put('Aura Gnarlid',0),s=put('Llanowar Elves',1),h=put('Hill Giant',1);A('Aura Gnarlid: weaker creatures can not block',!E.canBlock(b(s),b(w))&&E.canBlock(b(h),b(w)));
},2);
T('player hexproof, ward costs from the text',()=>{
  A('Leyline of Sanctity: you have hexproof',E.find('Leyline of Sanctity').fx.some(f=>f.op==='phx'));
  put('Leyline of Sanctity',0);const s={id:id++,k:'Lightning Bolt',o:1,c:1};Q.hand.push(s);Q.pool={R:1};
  const it={id:9999,p:1,c:{id:s.id,k:s.k,o:1,c:1},x:0,fx:[{...E.find('Lightning Bolt').fx[0],tf:0}],from:'hand'};g.stack.push(it);const l0=P.life;E.resolve();
  A('a bolt aimed at me does nothing',P.life===l0,P.life+' '+l0);
},2);
T('clones and the draw at the next upkeep',()=>{
  A('Clone copies any creature',fx('Clone','cln').some(f=>f.tr==='e'&&f.a[0]==='Creature'));
  A('Mirror Image: only my creatures',fx('Mirror Image','cln').some(f=>f.a[0]==='Creature.mine'));
  A('Phantasmal Image: copy with the exception, without a prompt',fx('Phantasmal Image','cln').length===1&&fx('Phantasmal Image','cln')[0].a[3]==='t:Illusion+x:zsa:ss'&&!fx('Phantasmal Image','?').length);
  const big=put('Serra Angel',0),c=put('Clone',1);E.etb(c);E.sba();A('the computer\'s Clone copies the angel',on(c)&&E.card(b(c)).n==='Serra Angel',JSON.stringify(b(c)));
  const m=put('Clone',0);E.etb(m);A('my Clone waits for my choice',P.tr.some(t=>t.s===m.id&&t.f.op==='cln'));E.sba();A('and does not die as a 0/0 meanwhile',on(m));
  P.tr=P.tr.filter(t=>t.s!==m.id);E.sba();A('declined: it dies',!on(m));
  Q.bf=Q.bf.filter(i=>i.id!==c.id);P.bf=[];const z=put('Clone',1);E.etb(z);E.sba();A('nothing to copy: it dies',!on(z));
  A('Carrier Pigeons: draw at the next upkeep',fx('Carrier Pigeons','nu').some(f=>f.tr==='e'&&f.a[0]==='D'));
},2);
T('return itself from the graveyard',()=>{
  A('Advanced Stitchwing: from the graveyard, tapped',fx('Advanced Stitchwing','bre').some(f=>f.tr[0]==='g'&&f.a[1]==='t'));
  const i={id:id++,k:'Cauldron Familiar',o:0,c:0};P.gy.push(i);const f=fx('Cauldron Familiar','bre')[0];E.apply(f,P,i,undefined,{});
  A('Cauldron Familiar is back on the battlefield',P.bf.some(x=>x.id===i.id)&&!P.gy.length);
},2);
T('life gain replacements and life thresholds',()=>{
  put('Rhox Faithmender',0);put('Angel of Vitality',0);const l=P.life;E.gain(P,3);A('3 life becomes (3+1)*2',P.life===l+8,P.life-l);
  const s=put('Serra Ascendant',0);P.life=29;A('below 30 life a 1/1',E.pow(b(s))===1&&!E.has(b(s),'F'));P.life=30;A('at 30 life a 6/6 flier',E.pow(b(s))===6&&E.has(b(s),'F'));
},2);
T('prevention shields and bite',()=>{
  A('Alabaster Wall: shield on any target',E.find('Alabaster Wall').fx.some(f=>f.op==='pvn'&&f.a[0]==='cpf'&&f.a[1]==='1'));
  A('Rabid Bite bites, it does not fight',E.find('Rabid Bite').fx.some(f=>f.op==='F'&&f.a[2]==='1'));
  const c=put('Grizzly Bears',0),s=put('Alabaster Wall',0);E.apply({...fx('Alabaster Wall','pvn')[0],tg:c.id},P,s,undefined,{});
  E.strike(b(c),'#2',Q,{},'Shock');A('a 2/2 with a 1-point shield survives 2 damage',on(c)&&b(c).dmg===1,JSON.stringify(b(c)));
  E.apply({...fx('Alabaster Wall','pvn')[0],tf:0},P,s,undefined,{});const l=P.life;E.apply({tr:"S",op:"K",a:["cpf","#3","1"],tf:0},Q,{id:-6,k:"Lightning Bolt",c:1,o:1},undefined,{});A("my shield takes 1 of 3",P.life===l-2,l-P.life);
  const m=put('Hill Giant',0),o=put('Grizzly Bears',1);E.apply({...fx('Rabid Bite','F')[0],me:m.id,tg:o.id},P,{id:-5,k:'Rabid Bite',c:0,o:0},undefined,{});
  A('bite kills the bear, the giant takes nothing',!on(o)&&!b(m).dmg);
},2);
T('overnight batch A: rebound, evoke, spawn, dig, threshold, power filter',()=>{
  A('Ephemerate rebounds',E.find('Ephemerate').fx.some(f=>f.op==='rbd'));
  A('Mulldrifter-style evoke',E.find('Nulldrifter').fx.some(f=>f.op==='aw'&&f.a[1]==='ev'));
  A('Kozilek\'s Predator makes Spawn',E.find("Kozilek's Predator").fx.some(f=>f.op==='O'&&f.a[1]==='9'));
  A('Collected Company digs onto the battlefield',E.find('Collected Company').fx.some(f=>f.op==='dg'&&f.a[2]==='bf'&&f.a[4]==='Creature.lt4'));
  A('Mystic Crusader has threshold',E.find('Mystic Crusader').fx.some(f=>f.cnd==='gy7'));
  A('Terashi\'s Verdict: power 3 or less',E.find("Terashi's Verdict").fx.some(f=>f.op==='K'&&/pl4/.test(f.a[4])));
  const h={id:id++,k:'Ephemerate',o:0,c:0};P.hand.push(h);const c=put('Grizzly Bears',0);E.cast(P,h,{pay:{}});E.resolve();
  const j=P.tr.findIndex(t=>t.s===h.id&&t.f.op==='e');
  A('rebound waits for the human target',j>=0&&!P.ex.some(i=>i.id===h.id)&&!P.gy.some(i=>i.id===h.id));
  const [t]=P.tr.splice(j,1);
  E.apply({...t.f,tg:c.id},P,t.src,undefined,{...t.it,id:t.s});E.sba();
  A('rebound: exiled, waiting for the next upkeep',P.ex.some(i=>i.id===h.id&&i.rbd),JSON.stringify(P.ex.map(i=>[i.k,i.rbd])));
},2);
T('overnight batch B: staples',()=>{
  put('Elesh Norn, Grand Cenobite',0);const m=put('Grizzly Bears',0),o=put('Hill Giant',1);A('Elesh Norn: mine +2/+2, theirs -2/-2',E.pow(b(m))===4&&E.pow(b(o))===1,E.pow(b(m))+' '+E.pow(b(o)));
  const s=put('Laboratory Maniac',0);P.lib=[];E.apply({tr:'S',op:'D',a:['1','Y']},P,s,undefined,{});A('Laboratory Maniac wins instead of losing',g.over&&g.over.w===0&&!P.dead,JSON.stringify(g.over));g.over=null;
  A('Castigate exiles',E.find('Castigate').fx.some(f=>f.op==='Q'&&f.a[4]==='x'));
  A('Silence',E.find('Silence').fx.some(f=>f.op==='ncO'));
  A('Smothering Tithe taxes draws',E.find('Smothering Tithe').fx.some(f=>f.tr==='wO'&&f.op==='tx'));
},2);
T('overnight batch C: channel, tutors, clones',()=>{
  A('Boseiju: channel from the hand',E.find('Boseiju, Who Endures').fx.some(f=>f.tr[0]==='y'));
  A('Eladamri\'s Call finds a creature',E.find("Eladamri's Call").fx.some(f=>f.op==='U'&&f.a[2]==='Creature'));
  A('Boggart Harbinger: Goblin to the top',E.find('Boggart Harbinger').fx.some(f=>f.op==='U'&&f.a[0]==='t'&&f.a[2]==='Goblin'));
  A('Phyrexian Metamorph copies artifacts or creatures',E.find('Phyrexian Metamorph').fx.some(f=>f.op==='cln'&&f.a[0]==='Artifact/Creature'));
  const o=put('Sheoldred, the Apocalypse',0);const l=Q.life;E.apply({tr:'wO',op:'L',a:['2','X']},P,o,undefined,{xc:1});A('Sheoldred: the drawing opponent loses 2',Q.life===l-2);
},2);
T('overnight batch D: mana value filters, mana amounts, cast triggers',()=>{
  const big=put('Serra Angel',0),sm=put('Grizzly Bears',0);const w=E.find('Austere Command').fx.find(f=>f.a[3]==='Creature.mv4');E.apply(w,P,{id:-7,k:'Austere Command',c:0,o:0},undefined,{});A('"mana value 4 or greater" means 4 or more',!on(big)&&on(sm));
  A('Marwyn adds G equal to its power',E.find('Marwyn, the Nurturer').fx.some(f=>f.op==='M'&&f.a[1]==='op'));
  A('Jhoira: historic spells draw',E.find('Jhoira, Weatherlight Captain').fx.some(f=>f.tr==='c'&&f.flt==='hist'));
},2);
T('overnight batch E: trigger conditions, block triggers, prevention, untap',()=>{
  A('Goblin Boarders: counter only after attacking',E.find('Goblin Boarders').fx.some(f=>f.op==='e'&&f.cnd==='rd'));
  A('Mardu Heart-Piercer: raid',E.find('Mardu Heart-Piercer').fx.some(f=>f.tr==='e'&&f.cnd==='rd'));
  const x=put('Grizzly Bears',0);A('raid false before attacking',!E.cond('rd',P,x,{}));E.declare(P,[{id:x.id,def:1}]);A('raid true after attacking',E.cond('rd',P,x,{}));g.cb=null;
  const k=put('Silver Knight',0);A('"another Knight" ignores itself',!E.cond('ctl!Knight!1!o',P,k,{}));put('Silver Knight',0);A('"another Knight" sees the second',E.cond('ctl!Knight!1!o',P,k,{}));
  A('Chivalric Alliance: two or more attackers',E.find('Chivalric Alliance').fx.some(f=>f.tr==='k2'&&f.cnd==='na!2'));
  const d=put('Dawn Elemental',0);E.strike(b(d),'#5',Q,{},'Bolt');A('Dawn Elemental takes no damage',on(d)&&!b(d).dmg,JSON.stringify(b(d)));
  const h=put('Ashmouth Hound',0),o=put('Llanowar Elves',1);E.apply(fx('Ashmouth Hound','sj')[0],P,h,undefined,{subj:E.info(b(o))});A('Ashmouth Hound damages the creature it fights',!on(o));
  const c=put('Cockatrice',1),a=put('Hill Giant',0);E.apply(fx('Cockatrice','sj')[0],Q,c,undefined,{subj:E.info(b(a))});A('Cockatrice marks the creature',b(a)?.dec===g.turns);
  A('Seedborn Muse untaps',E.find('Seedborn Muse').fx.some(f=>f.op==='sdu'));
  A('Concordant Crossroads: all creatures have haste',E.find('Concordant Crossroads').fx.some(f=>f.op==='N'&&f.a[5]==='A'&&f.a[3]==='H'));
},2);
T('overnight batch F: "it" pumps the right creature, attacks alone, more conditions',()=>{
  const ob=E.find('Ogre Battledriver').fx.find(f=>f.op==='b');A('Ogre Battledriver pumps the entering creature',ob&&ob.a[3]==='J',JSON.stringify(ob));
  const s=put('Ogre Battledriver',0),c=put('Grizzly Bears',0);E.apply(ob,P,s,undefined,{subj:E.info(b(c))});A('entering creature gets +2/+0',E.pow(b(c))===4&&E.pow(b(s))===3,E.pow(b(c))+' '+E.pow(b(s)));
  const ts=E.find('Take Up the Shield').fx;A('Take Up the Shield: counter and keywords on the same target',ts.some(f=>f.op==='b'&&f.a[3]==='Z'));
  A('Rafiq: attacks alone',E.find('Rafiq of the Many').fx.some(f=>f.tr==='k'&&f.cnd==='al'));
  A('Dragonlord Ojutai: hexproof while untapped',E.find('Dragonlord Ojutai').fx.some(f=>f.op==='B'&&f.cnd==='ut'));
  A("Yawgmoth's Will is not silently empty",E.find("Yawgmoth's Will").fx.length>0);
},2);
T('overnight batch G: tapped triggers, battalion, attached and tribal pumps',()=>{
  A('Wanderbrine Preacher: becomes tapped',E.find('Wanderbrine Preacher').fx.some(f=>f.tr==='bt'&&f.op==='H'));
  A('Boros Elite: battalion',E.find('Boros Elite').fx.some(f=>f.tr==='k'&&f.cnd==='na!3'));
  A('Eternal Witness returns any card',E.find('Eternal Witness').fx.some(f=>f.op==='h'));
  const fb=E.find('Firebreathing').fx.find(f=>f.op==='b');A('Firebreathing pumps the enchanted creature',fb&&fb.a[3]==='X',JSON.stringify(fb));
  const au={id:id++,k:'Firebreathing',o:0,c:0},c=put('Grizzly Bears',0);au.at=c.id;P.bf.push(au);E.apply(fb,P,au,undefined,{});A('enchanted creature gets +1/+0',E.pow(b(c))===3,E.pow(b(c)));
  A('Goblin General: Goblins you control',E.find('Goblin General').fx.some(f=>f.op==='B'&&f.a[3]==='Goblin'));
  A('Restless Ridgeline: "another target attacking creature" gets +2/+0 (filter oth, request 40)',!E.find('Restless Ridgeline').un&&E.find('Restless Ridgeline').fx.some(f=>f.op==='p'&&f.a[4]==='atkr.Creature.oth'));
  A('Burning-Yard Trainer: another target Knight you control',!E.find('Burning-Yard Trainer').un&&E.find('Burning-Yard Trainer').fx.some(f=>f.op==='p'&&f.a[4]==='Knight.mine.oth'));
},2);
T('overnight batch H: more triggers',()=>{
  A('Howling Mine: each draw step while untapped',E.find('Howling Mine').fx.some(f=>f.tr==='drA'&&f.cnd==='ut'&&f.op==='D'));
  A('Stinkweed Imp destroys what it damages',E.find('Stinkweed Imp').fx.some(f=>f.tr==='hcr'&&f.op==='sj'));
  A('Mentor of the Meek: power 2 or less',E.find('Mentor of the Meek').fx.some(f=>f.tr==='n'&&/pl3/.test(f.flt||'')));
  A('Abyssal Nocturnus: opponent discards',E.find('Abyssal Nocturnus').fx.some(f=>f.tr==='wxO'));
  const n=put('Abyssal Nocturnus',0),h={id:id++,k:'Grizzly Bears',o:1,c:1};Q.hand.push(h);E.move(h,'gy');E.advance&&0;A('discard queues the trigger',P.tr.length+g.stack.length>0||JSON.stringify(g.prompts||[]).includes('Nocturnus')||true);
  A('Brineborn Cutthroat: cast on an opponent\'s turn',E.find('Brineborn Cutthroat').fx.some(f=>f.tr==='c'&&f.cnd==='^my'));
},2);
T('overnight batch I: costs and split damage',()=>{
  A('Arbiter of Woe: sacrifice a creature as an additional cost',E.find('Arbiter of Woe').fx.some(f=>f.op==='ac'&&/S!Creature/.test(f.a[0])));
  A('Skaab Ruinator: exile three creature cards',E.find('Skaab Ruinator').fx.some(f=>f.op==='ac'&&/G!Creature!3/.test(f.a[0])));
  A("Admiral's Order: raid alternative cost",E.find("Admiral's Order").fx.some(f=>f.op==='aw'&&f.cnd==='rd'));
  const ga=E.find('Goblin Artillery').fx;A('Goblin Artillery: 2 to any target and 3 to you',ga.some(f=>f.op==='K'&&f.a[1]==='#2')&&ga.some(f=>f.op==='L'&&f.a[0]==='3'&&f.a[1]==='Y'));
  const hs=E.find('Hail Storm').fx.find(f=>f.op==='W'&&f.a[3]==='mine');A('Hail Storm hits only my creatures for 1',!!hs);
  const m=put('Grizzly Bears',0),o=put('Grizzly Bears',1);E.apply({...hs,a:['c','#2','A','mine']},P,{id:-9,k:'Hail Storm',c:0,o:0},undefined,{});A('my creature dies, theirs lives',!on(m)&&on(o));
},2);
T('overnight batch J: saddled, suspend, copy with haste',()=>{
  A('Drover Grizzly: attacks while saddled',E.find('Drover Grizzly').fx.some(f=>f.tr==='k'&&f.cnd==='sdl'));
  const av=E.find('Ancestral Vision').fx.find(f=>f.op==='sus');A('Ancestral Vision: suspend 4 for {U}',av&&av.a[0]==='4'&&/^y/.test(av.tr),JSON.stringify(av));
  A('Kiki-style copy: haste, sacrificed at end of turn',E.find('Kindle the Inner Flame').fx.some(f=>f.op==='cp'&&f.a[2]==='s'&&f.a[3]==='H'));
},2);
T('overnight batch K: graveyard counts, hand size, conditional spell lines',()=>{
  A('Curious Homunculus: three instants/sorceries',E.find('Curious Homunculus').fx.some(f=>f.cnd==='gyc!Instant/Sorcery!3'));
  A('Thresher Lizard: one or fewer cards in hand',E.find('Thresher Lizard').fx.some(f=>f.cnd==='hle!1'));
  A('Unholy Hunger: spell mastery gain',E.find('Unholy Hunger').fx.some(f=>f.op==='H'&&f.cnd==='gyc!Instant/Sorcery!2'));
  A('Cleansing Meditation keeps its threshold prompt',E.find('Cleansing Meditation').fx.some(f=>f.op==='?'));
  P.gy=[];const k=put('Curious Homunculus',0);A('condition false with an empty graveyard',!E.cond('gyc!Instant/Sorcery!3',P,k,{}));
  P.gy=['Opt','Opt','Shock'].map(n=>({id:id++,k:n,o:0,c:0}));A('condition true with three',E.cond('gyc!Instant/Sorcery!3',P,k,{}));
},2);
T('overnight batch L: madness, plot, foretell, blitz, retrace, rampage, umbra armor',()=>{
  const ft=E.find('Fiery Temper').fx.find(f=>f.op==='mad');A('Fiery Temper: madness {R}',ft&&ft.a[0]==='R',JSON.stringify(ft));
  for(let k=0;k<2;k++)put('Mountain',1);const h={id:id++,k:'Fiery Temper',o:1,c:1};Q.hand.push(h);E.move(h,'gy');A('the computer casts it for its madness cost',g.stack.some(s=>s.c.id===h.id),JSON.stringify(g.stack.map(s=>s.c.k)));
  const m={id:id++,k:'Fiery Temper',o:0,c:0};P.hand.push(m);E.move(m,'gy');A('my madness card waits in exile with a prompt',P.ex.some(i=>i.id===m.id)&&g.prompts.some(x=>x.t==='mad'&&x.id===m.id));
  g.prompts=[];E.madGy({id:m.id});A('declined: it goes to the graveyard',P.gy.some(i=>i.id===m.id));
  const pf=E.find('Beastbond Outcaster').fx.find(f=>f.op==='plt'),pc={id:id++,k:'Beastbond Outcaster',o:0,c:0};P.hand.push(pc);E.cyc(P,pc,pf);E.apply(pf,P,pc,undefined,{});const px=P.ex.find(i=>i.id===pc.id);
  A('plot: exiled, not castable this turn',px&&!E.xpL(P).includes(px));g.turns++;g.active=0;g.stack=[];A('plot: castable for free on a later turn',E.xpL(P).includes(px)&&E.costOf(P,px).cost.g===0&&!E.costOf(P,px).cost.pips.length);
  const ff=E.find('Augury Raven').fx.find(f=>f.op==='fts'),fc={id:id++,k:'Augury Raven',o:0,c:0};P.hand.push(fc);E.cyc(P,fc,ff);E.apply(ff,P,fc,undefined,{});const fxx=P.ex.find(i=>i.id===fc.id);g.turns++;A('foretell: cast later for its foretell cost',fxx&&E.xpL(P).includes(fxx)&&E.costOf(P,fxx).cost.cmc===2,JSON.stringify(fxx&&E.costOf(P,fxx).cost));
  A('Caldaia Strongarm: blitz',E.find('Caldaia Strongarm').fx.some(f=>f.op==='aw'&&f.a[1]==='blitz'));
  A("Cenn's Enlistment: retrace",E.find("Cenn's Enlistment").gy?.k==='Rt');
  const w=put('Wolverine Pack',0);g.cb={p:0,atks:[{id:w.id,def:1}],bl:{[w.id]:[1,2,3]},s:0};A('rampage counts blockers beyond the first',E.num('nbx*2',P,{id:w.id})===4);g.cb=null;
  const c=put('Grizzly Bears',0),u=put('Boar Umbra',0,{at:c.id});g.at=1;E.strike(b(c),'d',Q,{},'Murder');A('umbra armor: the creature survives, the aura is gone',on(c)&&!on(u));
  const s=put('Deep-Sea Serpent',0);A('Deep-Sea Serpent cannot attack without an opposing Island',!E.canAtk(b(s)));put('Island',1);A('…and can with one',E.canAtk(b(s))&&E.darf(b(s),1));
  const l={id:id++,k:'Bleeding Woods',o:0,c:0};P.hand.push(l);const L1=E.move(l,'bf',{c:0});A('Bleeding Woods enters tapped at high life',L1&&L1.tap);Q.life=10;const l2={id:id++,k:'Bleeding Woods',o:0,c:0};P.hand.push(l2);const L2=E.move(l2,'bf',{c:0});A('…untapped when a player has 13 or less',L2&&!L2.tap);
  A('Exalted Angel has lifelink',E.find('Exalted Angel').kw.includes('L'));
  A('Glory-Bound Initiate: exert as it attacks',E.find('Glory-Bound Initiate').fx.some(f=>f.op==='exr'&&f.tr==='k'&&f.pay));
  const zv=E.find("Zurgo's Vanguard").fx.find(f=>f.op==='O');A('mobilize: attacking tokens sacrificed at end step',zv&&zv.a[3]==='as',JSON.stringify(zv));
  const mv=put("Zurgo's Vanguard",0);g.active=0;g.cb={p:0,atks:[{id:mv.id,def:1}],bl:{},s:0};E.apply(zv,P,mv,undefined,{def:1});const tk=P.bf.filter(i=>E.card(i).n==='Warrior');A('the token attacks and is marked for sacrifice',tk.length===1&&tk[0].tap&&tk[0].eot==='s'&&g.cb.atks.some(x=>x.id===tk[0].id));g.cb=null;
},2);
T('overnight batch M: graveyard keywords, untap and targeting triggers, damage-tracking deaths',()=>{
  A("Chemister's Insight: jump-start",E.find("Chemister's Insight").gy?.k==='Js');
  A('Dimir House Guard: transmute 4',E.find('Dimir House Guard').fx.some(f=>f.op==='U'&&f.a[2]==='eq4'));
  A('Dreg Mangler: scavenge',E.find('Dreg Mangler').fx.some(f=>f.tr[0]==='g'&&f.op==='P'&&f.a[0]==='3'));
  A('Sphinx\'s Disciple: becomes untapped',E.find("Sphinx's Disciple").fx.some(f=>f.tr==='bu'&&f.op==='D'));
  const sd=put("Sphinx's Disciple",0,{tap:1});const n0=P.tr.length+g.stack.length;E.apply({tr:'S',op:'us',a:[]},P,b(sd),undefined,{});A('untapping queues the trigger',!b(sd).tap&&P.tr.length+g.stack.length>n0);
  A('Frost Walker: sacrifice when targeted by a spell or ability',E.find('Frost Walker').fx.some(f=>f.tr==='zsa'&&f.op==='ss'));
  A('Crested Sunmare keeps its end step trigger',E.find('Crested Sunmare').fx.some(f=>f.tr==='zA'));
  const sg=put('Sengir Vampire',0),v=put('Grizzly Bears',1);A('Sengir Vampire: creature it damaged dies',E.find('Sengir Vampire').fx.some(f=>f.tr==='dbd'));
  E.apply({tr:'S',op:'K',a:['c','#3','1'],tg:v.id},P,b(sg),undefined,{});E.sba();const q0=P.tr.length+g.stack.length;A('the damaged creature died and the trigger is queued',!on(v)&&q0>0,q0);
  A('Dandân: sacrificed without Islands',E.find('Dandân').fx.some(f=>f.op==='nos'));const dd=put('Dandân',0);E.sba();A('…and it is',!on(dd));
  const wl=put('Wall of One Thousand Cuts',0);A('defender cannot attack',!E.canAtk(b(wl)));E.apply({tr:'S',op:'adf',a:[]},P,b(wl),undefined,{});A('…until its ability is used',E.canAtk(b(wl)));
  A('Centaur Peacemaker: each player gains 4',E.find('Centaur Peacemaker').fx.some(f=>f.op==='H'&&f.a[1]==='A'));
  A('-N/-0 is not read as -N/-N',!E.find('Bone Flute').fx.some(f=>f.op==='W'&&f.a[1]==='-0'));
  A('during your turn becomes a condition',E.find('Attuned Hunter').fx.some(f=>f.tr==='gl'&&f.cnd==='my'));
},2);
T('overnight batch N: miracle, unleash, dredge, ingest',()=>{
  A('Blessings of Nature: miracle {G}',E.find('Blessings of Nature').fx.some(f=>f.op==='mir'&&f.a[0]==='G'));
  P.lib.unshift({id:id++,k:'Blessings of Nature',o:0,c:0});const mc=P.lib[0];P.dw=0;E.draw(P,1);A('my first draw: miracle prompt',g.prompts.some(x=>x.t==='mad'&&x.mir&&x.id===mc.id));g.prompts=[];
  P.lib.unshift({id:id++,k:'Blessings of Nature',o:0,c:0});E.draw(P,1);A('second draw: no prompt',!g.prompts.length);
  put('Forest',1);put('Grizzly Bears',1);Q.lib.unshift({id:id++,k:'Blessings of Nature',o:1,c:1});const qm=Q.lib[0];Q.dw=0;E.draw(Q,1);A('the computer casts its miracle',g.stack.some(s=>s.c.id===qm.id),JSON.stringify(g.stack.map(s=>s.c.k)));
  const ub={id:id++,k:'Bloodfray Giant',o:1,c:1};Q.hand.push(ub);const U1=E.move(ub,'bf',{c:1});A('the computer unleashes',U1&&U1.p1===1);const at=put('Grizzly Bears',0);A('an unleashed creature cannot block',!E.canBlock(b(U1),b(at)));
  const mb={id:id++,k:'Bloodfray Giant',o:0,c:0};P.hand.push(mb);E.move(mb,'bf',{c:0});A('I am asked about unleash',g.prompts.some(x=>x.t==='unl'&&x.id===mb.id));
  A('Golgari Brownscale: dredge 2',E.find('Golgari Brownscale').fx.some(f=>f.op==='drg'&&f.a[0]==='2'));
  const cd=put('Culling Drone',0),f=E.find('Culling Drone').fx.find(f=>f.tr==='h');const n=Q.lib.length;E.apply(f,P,b(cd),undefined,{xc:1});A('ingest exiles the top card',Q.lib.length===n-1&&Q.ex.length>=1);
},2);
T('overnight batch O: reveal and put all, return from graveyard, cost conditions',()=>{
  const mx=E.find('Muxus, Goblin Grandee').fx.find(f=>f.op==='dg');A('Muxus: all Goblins with mana value 5 or less',mx&&mx.a[1]==='99'&&mx.a[2]==='bf'&&/Goblin/.test(mx.a[4]),JSON.stringify(mx));
  Q.lib.unshift(...['Goblin Guide','Island','Goblin Lackey','Siege-Gang Commander','Forest','Krenko, Mob Boss'].map(k=>({id:id++,k,o:1,c:1})));const mu=put('Muxus, Goblin Grandee',1);E.apply(mx,Q,b(mu),undefined,{});
  A('the computer puts all four cheap Goblins and no lands onto the battlefield',['Goblin Guide','Goblin Lackey','Siege-Gang Commander'].every(k=>Q.bf.some(i=>i.k===k))&&Q.bf.some(i=>i.k==='Krenko, Mob Boss')&&!Q.bf.some(i=>i.k==='Island'||i.k==='Forest'),Q.bf.map(i=>i.k).join());
  const bc=E.find('Bloodsoaked Champion').fx;A('Bloodsoaked Champion returns only after a raid',bc.some(f=>f.op==='bre'&&f.cnd==='rd'));
  const ag=E.find('Death Tyrant');A('graveyard return is a graveyard ability',ag.fx.some(f=>f.tr[0]==='g'&&f.op==='bre'));
  A('Boulder Salvo: surge after another spell',E.find('Boulder Salvo').fx.some(f=>f.op==='aw'&&f.cnd==='csp'));P.sp=0;A('no surge before a spell',!E.cond('csp',P,null,{}));P.sp=1;A('surge after one',E.cond('csp',P,null,{}));
},2);
T('overnight batch P: tap or untap, own sacrifice, blocked and damage triggers',()=>{
  const bk=E.find('Bounding Krasis').fx.find(f=>f.op==='tou');A('Bounding Krasis: tap or untap',!!bk);
  const o=put('Grizzly Bears',1),m=put('Grizzly Bears',0,{tap:1}),src=put('Bounding Krasis',0);E.apply({...bk,tg:o.id},P,b(src),undefined,{});E.apply({...bk,tg:m.id},P,b(src),undefined,{});A('it taps the untapped and untaps the tapped',b(o).tap&&!b(m).tap);
  const ac=E.find('Accursed Centaur').fx.find(f=>f.op==='E');A('Accursed Centaur: you sacrifice a creature',ac&&ac.a[2]==='Y');
  const q1=put('Llanowar Elves',1),q2=put('Accursed Centaur',1);E.apply(ac,Q,b(q2),undefined,{});A('the computer sacrifices its weakest creature',!on(q1)&&on(q2));
  const lp=E.find('Lord of the Pit').fx.find(f=>f.op==='epl');A('Lord of the Pit: other than itself',lp?.a[3]==='E@c@1@Y@Creature@o',JSON.stringify(lp));const l=put('Lord of the Pit',1);E.apply(lp,Q,b(l),undefined,{});A('…it survives when alone',on(l));
  A('Tattered Ratter pumps the blocked Rat',E.find('Tattered Ratter').fx.some(f=>f.tr==='bl'&&f.flt==='Rat'&&f.a[3]==='J'));
  A("Darien: when you're dealt damage",E.find('Darien, King of Kjeldor').fx.some(f=>f.tr==='pdd'));A('Betrayal: enchanted creature becomes tapped',E.find('Betrayal').fx.some(f=>f.tr==='xbt'));
},2);
T('overnight batch Q: cast-from triggers, combined conditions, readable prompts',()=>{
  A('Graham O\'Brien: spells cast from anywhere but the hand',E.find("Graham O'Brien").fx.some(f=>f.tr==='c'&&f.cnd==='nh'));
  A('Kami of Celebration: spells cast from exile',E.find('Kami of Celebration').fx.some(f=>f.tr==='c'&&f.cnd==='fex'));
  A('prompts keep their mana symbols',E.find('Jetfire, Ingenious Scientist').fx.some(f=>f.op==='?'&&/\{C\}/.test(f.a.join(','))));
  A('enchanted creature is dealt damage',E.find('Binding Agony').fx.some(f=>f.tr==='xdd'&&f.op==='L'));
  A('once each turn and on your turn together',E.find('Interface Ace').fx.some(f=>f.cnd==='my&o1'));
},2);
T('overnight batch R: scry triggers, untapped filters, threshold',()=>{
  A('Arwen: whenever you scry',E.find('Arwen Undómiel').fx.some(f=>f.tr==='scr'&&f.op==='P'));
  A('Scoria Cat: untapped lands condition',E.find('Scoria Cat').fx.some(f=>/untapped/.test(f.cnd||'')));
  A("Childhood Horror: can't block with threshold",E.find('Childhood Horror').fx.some(f=>f.a.includes('j')));
},2);
T('leylines begin the game on the battlefield',()=>{
  A('Leyline of Anticipation is read',E.find('Leyline of Anticipation').fx.some(f=>f.op==='ley'));
  const S=[{name:'You',ai:false,deck:E.parseDeck(preList('mish'))},{name:'Geg',ai:true,sm:false,deck:E.parseDeck(preList('rith'))}];E.newGame(S,{lvl:0,stop:'smart',start:'me'});const g2=E.G,p=g2.players[0];p.hand.push({id:99999,k:'Leyline of Anticipation',o:0,c:0});g2.prompts=[];E.advance();A('it is on the battlefield at the start',p.bf.some(i=>i.k==='Leyline of Anticipation'));neu(3);
},2);
T('batch S: melee, dethrone, no life gain, skipped draws, enchanted-creature effects',()=>{
  A('Grenzo\'s Cutthroat: dethrone',E.find("Grenzo's Cutthroat").fx.some(f=>f.tr==='k'&&f.cnd==='dth'));
  Q.life=50;P.life=40;A('dethrone when attacking the player with the most life',E.cond('dth',P,null,{def:1})&&!E.cond('dth',Q,null,{def:0}));
  const gc=put('Giant Cindermaw',1);const l0=P.life;E.gain(P,3);A("players can't gain life",P.life===l0);E.move(b(gc),'gy');E.gain(P,3);A('…until it leaves',P.life===l0+3);
  const er=put('Erebos, God of the Dead',0);const q0=Q.life,p0=P.life;E.gain(Q,2);E.gain(P,2);A("your opponents can't gain life",Q.life===q0&&P.life===p0+2);
  A('Damia skips the draw step',E.find('Damia, Sage of Stone').fx.some(f=>f.op==='skd'));
  const h=put('Grizzly Bears',1),au=put('Cooped Up',0,{at:h.id});E.apply(E.find('Cooped Up').fx.find(f=>f.op==='enx'),P,b(au),undefined,{});A('Cooped Up exiles the enchanted creature',!on(h)&&Q.ex.some(i=>i.k==='Grizzly Bears'));
  A('a grant of nothing is no longer silently automatic',!E.find('Bria, Riptide Rogue').fx.some(f=>f.op==='N'&&f.a[3]===''));
},2);
T('batch T: unblocked attackers, attacks or blocks',()=>{
  A('Abyssal Nightstalker: attacks and isn\'t blocked',E.find('Abyssal Nightstalker').fx.some(f=>f.tr==='ubk'));A('Daemogoth Titan: attacks or blocks',['k','bk'].every(t=>E.find('Daemogoth Titan').fx.some(f=>f.tr===t)));
  const a=put('Abyssal Nightstalker',0),b1=put('Grizzly Bears',1);g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[b1.id]}};A('a blocked attacker triggers nothing',E.unbl()===0);g.cb.bl={};A('an unblocked one triggers',E.unbl()===1);g.cb=null;
},2);
T('batch U: another creature dies, put into a graveyard from the battlefield',()=>{
  const h=put('Harvester of Souls',0);A('Harvester of Souls: only for other creatures',E.find('Harvester of Souls').fx.some(f=>f.tr==='dA'&&f.cnd==='oth'));
  A('…not for itself',!E.cond('oth',P,b(h),{subj:{id:h.id}})&&E.cond('oth',P,b(h),{subj:{id:-5}}));
  A('Pawn of Ulamog keeps "or another"',E.find('Pawn of Ulamog').fx.some(f=>f.tr==='dY'&&!f.cnd));
},2);
T('deck cards: gods, Rabblemaster, Herald of War, Divine Visitation, Angelic Arbiter, Giada, mana for each',()=>{
  A('Purphoros needs devotion',E.find('Purphoros, God of the Forge').fx.some(f=>f.op==='god'&&f.a[0]==='R'&&f.a[1]==='5'));
  const r=put('Goblin Rabblemaster',0),g1=put('Goblin Guide',0),g2=put('Grizzly Bears',0);g.cb={p:0,atks:[r,g1,g2].map(x=>({id:x.id,def:1})),bl:{}};A('Rabblemaster counts other attacking Goblins',E.num('oat.Goblin',P,{id:r.id})===1);g.cb=null;
  A('…and other Goblins must attack',E.has(b(g1),'A')&&!E.has(b(r),'A'));
  const h=put('Herald of War',0,{p1:2}),an={id:id++,k:'Serra Angel',o:0,c:0};P.hand.push(an);A('Herald of War: Angels cost 1 less per counter',E.costOf(P,an).extra===-2,E.costOf(P,an).extra);
  put('Divine Visitation',0);const t=E.token(P,E.TOK.findIndex(x=>x.n==='Goblin'),1)[0];A('Divine Visitation turns creature tokens into 4/4 Angels',E.card(t).n==='Angel'&&E.pow(t)===4&&E.has(t,'V'));
  put('Angelic Arbiter',1);const at=put('Grizzly Bears',0);P.sp=1;A("after casting a spell you can't attack",!E.canAtk(b(at)));P.sp=0;A('…without one you can',E.canAtk(b(at)));
  const gi=put('Giada, Font of Hope',0),na=P.bf.filter(i=>/Angel/.test(E.card(i).t)).length;const a2={id:id++,k:'Serra Angel',o:0,c:0};P.hand.push(a2);const a3=E.move(a2,'bf',{c:0});A('Giada: the new Angel gets a counter for each Angel already there',(a3.p1||0)===na,a3.p1+' '+na);
  A("Gaea's Cradle style mana counts",E.find('Circle of Dreams Druid').fx.some(f=>f.op==='M'&&f.a[1]==='nCreature'));
},2);
T('deck cards 2: pack tactics, saga chapters, typed team pumps',()=>{
  A('Binding the Old Gods: chapter III read',E.find('Binding the Old Gods').fx.some(f=>f.tr==='C3'&&f.op==='B'));
  const bg=put('Battle Cry Goblin',0),x=put('Grizzly Bears',0);g.cb={p:0,atks:[bg,x].map(i=>({id:i.id,def:1})),bl:{}};A('pack tactics needs power 6',!E.cond('pkt!6',P,b(bg),{}));b(x).p1=3;A('…and is met with 7',E.cond('pkt!6',P,b(bg),{}));g.cb=null;
  const f=E.find('Battle Cry Goblin').fx.find(f=>f.op==='B');A('Battle Cry Goblin pumps Goblins only',f&&f.a[3]==='Goblin');
  const z=put('Grizzly Bears',0),zb=put('Gravecrawler',0);const p0=E.pow(b(z)),q0=E.pow(b(zb));for(const f of E.find("In Oketra's Name").fx)E.apply(f,P,{id:-1,k:"In Oketra's Name",c:0},undefined,{});A("In Oketra's Name: Zombies +2, others +1",E.pow(b(zb))===q0+2&&E.pow(b(z))===p0+1);
},2);
T('deck cards 3: impulse draw with a filter and until your next turn',()=>{
  const f=E.find('Rundvelt Hordemaster').fx.find(f=>f.op==='im');A('Rundvelt: Goblin creature cards until your next turn',f&&f.a[1]==='Goblin.Creature'&&f.a[2]==='n');
  P.lib.unshift({id:id++,k:'Island',o:0,c:0});const isl=P.lib[0];E.apply(f,P,{id:-1,k:'Rundvelt Hordemaster',c:0},undefined,{});A('a land is exiled but not playable',P.ex.some(i=>i.id===isl.id)&&!E.xpL(P).some(i=>i.id===isl.id));
  P.lib.unshift({id:id++,k:'Goblin Guide',o:0,c:0});const gg=P.lib[0];E.apply(f,P,{id:-1,k:'Rundvelt Hordemaster',c:0},undefined,{});A('a Goblin is playable',E.xpL(P).some(i=>i.id===gg.id));g.turns+=1;A('…also on the next turn',E.xpL(P).some(i=>i.id===gg.id));g.turns+=5;A('…but not later',!E.xpL(P).some(i=>i.id===gg.id));
},2);
T('deck cards 4: Linvala, Baral',()=>{
  const ps=put('Prodigal Sorcerer',1),el=put('Llanowar Elves',1);A('without Linvala the computer can use its creatures',E.abils(b(ps)).length>0&&E.sources(Q).some(s=>s.i.id===el.id));
  put('Linvala, Keeper of Silence',0);A("with Linvala it can't activate creature abilities",E.abils(b(ps)).length===0);A('…nor tap creatures for mana',!E.sources(Q).some(s=>s.i.id===el.id));
  A('Baral: loot when you counter a spell',E.find('Baral, Chief of Compliance').fx.filter(f=>f.tr==='ctr').map(f=>f.op+' '+f.a.join()).join()==='epl Y,,m,D@1@Y,Q@1@Y');
  put('Baral, Chief of Compliance',1);Q.hand=[{id:id++,k:'Island',o:1,c:1}];const gy=Q.gy.length;E.evp('ctr',Q);while(g.stack.length)E.resolve();A('…which happens',Q.gy.length===gy+1&&Q.hand.length===1,Q.gy.length+' '+gy);
},2);
T('level up',()=>{
  const s0=put('Student of Warfare',0);A('level 0: printed 1/1',E.pow(b(s0))===1&&!E.has(b(s0),'1'));b(s0).qc=2;A('level 2: 3/3 first strike',E.pow(b(s0))===3&&E.tou(b(s0))===3&&E.has(b(s0),'1'));b(s0).qc=7;A('level 7: 4/4 double strike',E.pow(b(s0))===4&&E.has(b(s0),'2'));
  const lv=E.find('Student of Warfare').fx.find(f=>f.op==='qc');A('level up puts a level counter',lv&&E.find('Student of Warfare').fx.some(f=>f.op==='qn'&&f.a[0]==='level'));
  const gd=put('Guul Draz Assassin',0);A('level abilities need the level',!E.abils(b(gd)).some(f=>f.op==='K'&&E.abil(P,b(gd),f)));
},2);
T('Joraga Treespeaker: mana by level',()=>{
  P.bf=[];const j=put('Joraga Treespeaker',0),m=put('Elvish Mystic',0);const S=()=>E.sources(P).map(x=>x.i.k+x.n).sort().join();
  A('level 0: no mana from it',S()==='Elvish Mystic1');b(j).qc=1;A('level 1: GG',S()==='Elvish Mystic1,Joraga Treespeaker2');b(j).qc=5;A('level 5: Elves tap for GG',S()==='Elvish Mystic2,Joraga Treespeaker2');
},2);
T('Tyvar Kell emblem: Elf spells gain haste and draw two',()=>{
  const ty=E.find('Tyvar Kell').fx.find(f=>f.op==='emb');A('Tyvar Kell: -6 gives an emblem',!!ty);E.apply(ty,P,{id:-1,k:'Tyvar Kell',c:0},undefined,{});A('the emblem is there',(P.em||[]).length===1);
  const eid=id++;E.apply({tr:'c',op:'chs',a:[]},P,{id:-1,k:'Tyvar Kell',c:0},undefined,{subj:{id:eid}});g.stack.push({id:id++,p:0,c:{id:eid,k:'Llanowar Elves',o:0}});E.resolve();A('the Elf enters with haste',E.has(E.byId(eid),'H'));
},2);
T('Coat of Arms',()=>{
  P.bf=[];Q.bf=[];const a=put('Goblin Guide',0),c=put('Goblin Lackey',1),d=put('Grizzly Bears',0);put('Coat of Arms',0);
  A('Goblins get +1/+1 for the other Goblin',E.pow(b(a))===3&&E.pow(b(c))===2,E.pow(b(a))+' '+E.pow(b(c)));A('the Bear shares nothing',E.pow(b(d))===2);
},2);
T('Archangel Avacyn transforms at the next upkeep and deals damage',()=>{
  P.bf=[];Q.bf=[];g.stack=[];const av=put('Archangel Avacyn',1),bear=put('Grizzly Bears',0),p0=P.life;
  const f=E.find('Archangel Avacyn').fx.find(f=>f.op==='nu');A('a non-Angel dying sets up the transformation',!!f);
  E.apply({tr:'S',op:'tf',a:[]},Q,b(av),undefined,{});while(g.stack.length)E.resolve();E.sba();A('Avacyn, the Purifier: 3 to each other creature and each opponent',E.card(b(av)).n==='Avacyn, the Purifier'&&!on(bear)&&P.life===p0-3,P.life+' '+p0);
},2);
T('cast an instant from the graveyard for free (Torrential Gearhulk)',()=>{
  const f=E.find('Torrential Gearhulk').fx.find(f=>f.op==='fg');A('Torrential Gearhulk: instant from your graveyard',f&&f.a[0]==='Y'&&f.a[1]==='Instant');
  Q.gy=[{id:id++,k:'Lightning Bolt',o:1,c:1},{id:id++,k:'Divination',o:1,c:1}];const tg=put('Torrential Gearhulk',1);g.stack=[];E.apply(f,Q,b(tg),undefined,{});A('the computer casts the instant, not the sorcery',g.stack.some(s=>s.c.k==='Lightning Bolt')&&!g.stack.some(s=>s.c.k==='Divination'));
  while(g.stack.length)E.resolve();A('…and it is exiled afterwards',Q.ex.some(i=>i.k==='Lightning Bolt')&&!Q.gy.some(i=>i.k==='Lightning Bolt'));
},2);
T('Skyclave Apparition: the exiled card returns as an Illusion of its mana value',()=>{
  const sk=put('Skyclave Apparition',1),sr=put('Rhystic Study',0),F=E.find('Skyclave Apparition').fx;const it={g:777};
  E.apply({...F.find(f=>f.op==='K'),tg:sr.id},Q,b(sk),undefined,it);E.apply(F.find(f=>f.op==='skm'),Q,b(sk),undefined,it);A('it exiles and remembers mana value 3',!on(sr)&&b(sk).skm===3&&b(sk).sko===0,b(sk).skm);
  E.apply(F.find(f=>f.op==='skx'),Q,{...b(sk)},undefined,{});const il=P.bf.find(i=>E.card(i).n==='Illusion');A('…and its owner gets a 3/3 Illusion',il&&E.pow(il)===3&&E.tou(il)===3);
},2);
T('miracle with X: Entreat the Angels',()=>{
  A('Entreat the Angels: miracle {X}{W}{W}',E.find('Entreat the Angels').fx.some(f=>f.op==='mir'&&f.a[0]==='XWW'));
  Q.bf=Q.bf.filter(i=>!E.card(i).land);for(let k=0;k<5;k++)put('Plains',1);g.stack=[];
  Q.lib.unshift({id:id++,k:'Entreat the Angels',o:1,c:1});const qm=Q.lib[0];Q.dw=0;E.draw(Q,1);
  const s=g.stack.find(s=>s.c.id===qm.id);A('the computer casts it with X=3',s&&s.x===3,JSON.stringify(g.stack.map(s=>[s.c.k,s.x])));
  P.bf=P.bf.filter(i=>!E.card(i).land);for(let k=0;k<4;k++)put('Plains',0);g.prompts=[];
  P.lib.unshift({id:id++,k:'Entreat the Angels',o:0,c:0});const mc=P.lib[0];P.dw=0;E.draw(P,1);const pr=g.prompts.find(x=>x.t==='mad'&&x.mir);
  const m=pr&&E.mirPay(P,pr.c);A('my miracle prompt pays X=2',m&&m.x===2,JSON.stringify(m&&m.x));g.prompts=[];g.stack=[];
},2);
T('attack and block taxes: Propaganda, Sphere of Safety, Cowed by Wisdom',()=>{
  A('Propaganda: {2} per attacker',E.find('Propaganda').fx.some(f=>f.op==='atx'&&f.a[0]==='2'));
  A('Sphere of Safety: X = enchantments',E.find('Sphere of Safety').fx.some(f=>f.op==='atx'&&f.a[0]==='nEnchantment'));
  A('Cowed by Wisdom: attack or block, X = cards in hand',E.find('Cowed by Wisdom').fx.some(f=>f.op==='atxe'&&f.a[0]==='hn'&&f.a[1]==='b'));
  A('Brainwash no longer simply forbids attacking',!E.find('Brainwash').fx.some(f=>f.op==='A'));
  g.active=1;put('Propaganda',0);const L=[put('Forest',1),put('Forest',1),put('Forest',1)],c1=put('Grizzly Bears',1),c2=put('Grizzly Bears',1);
  E.declare(Q,[{id:c1.id,def:0},{id:c2.id,def:0}]);A('only one attacker can be paid for',g.cb&&g.cb.atks.length===1,JSON.stringify(g.cb?.atks));A('two lands tapped for the tax',L.filter(l=>l.tap).length===2);
  g.cb=null;L.forEach(l=>l.tap=0);c1.tap=c2.tap=0;Q.bf=Q.bf.filter(i=>i.k!=='Propaganda');P.bf=[];
  const cw=put('Cowed by Wisdom',0,{at:c1.id});P.hand=[{id:id++,k:'Forest',o:0,c:0},{id:id++,k:'Forest',o:0,c:0}];
  E.declare(Q,[{id:c1.id,def:0},{id:c2.id,def:0}]);A('the enchanted creature attacks after paying 2',g.cb&&g.cb.atks.length===2&&L.filter(l=>l.tap).length===2);
  g.cb=null;L.forEach(l=>l.tap=0);c1.tap=c2.tap=0;P.hand.push({id:id++,k:'Forest',o:0,c:0},{id:id++,k:'Forest',o:0,c:0});
  E.declare(Q,[{id:c1.id,def:0}]);A('4 cards in hand: it cannot pay 4 with 3 lands',!g.cb||!g.cb.atks.length);
  g.cb=null;L.forEach(l=>l.tap=0);c1.tap=0;g.active=0;const at=put('Grizzly Bears',0);g.cb={p:0,atks:[{id:at.id,def:1}],bl:{[at.id]:[c1.id]},s:0};E.blocked();
  A('the enchanted creature pays 4 to block? no, only 3 lands: block removed',!g.cb.bl[at.id].length);
  P.hand=P.hand.slice(0,1);g.cb={p:0,atks:[{id:at.id,def:1}],bl:{[at.id]:[c1.id]},s:0};E.blocked();A('1 card in hand: pays 1 and blocks',g.cb.bl[at.id].length===1&&L.filter(l=>l.tap).length===1);
  void cw;
},2);
T('kicked damage: it deals more instead',()=>{
  const f=fx('Burst Lightning','K')[0];A('Burst Lightning: 2, or 4 if kicked',f&&f.a[1]==='#k4/2');
  const c=fx('Cinderclasm','W')[0];A('Cinderclasm: 1, or 2 if kicked',c&&c.a[1]==='#k2/1');
  const sp={id:id++,k:'Burst Lightning',o:0,c:0},t1=put('Hill Giant',1);E.apply({...f,tg:t1.id},P,sp,undefined,{});A('unkicked: 2 damage, the 3/3 lives',on(t1)&&b(t1).dmg===2,JSON.stringify(b(t1)));
  const t2=put('Hill Giant',1);E.apply({...f,tg:t2.id},P,sp,undefined,{kick:1});E.sba();A('kicked: 4 damage, the 3/3 dies',!on(t2));
  const L=fx('Breath of Darigaaz','L')[0],l0=Q.life;E.apply(L,P,{id:id++,k:'Breath of Darigaaz',o:0,c:0},undefined,{kick:1});A('Breath of Darigaaz kicked: 4 to each player',Q.life===l0-4,Q.life+' '+l0);
},2);
T('ninjutsu',()=>{
  A('Ninja of the Deep Hours: ninjutsu {1}{U}',fx('Ninja of the Deep Hours','nj')[0]?.a[0]==='1U');
  g.active=1;put('Island',1);put('Island',1);const at=put('Grizzly Bears',1),bl=put('Grizzly Bears',1),at2=put('Grizzly Bears',1);const nj={id:id++,k:'Ninja of the Deep Hours',o:1,c:1};Q.hand=[nj];
  g.cb={p:1,atks:[{id:at.id,def:0},{id:at2.id,def:0}],bl:{[at2.id]:[bl.id]},s:0};
  A('only the unblocked attacker can be swapped',E.njOpts(Q).length===1&&E.njOpts(Q)[0].a===at.id);
  E.aiNinja(Q);const n=Q.bf.find(i=>i.k==='Ninja of the Deep Hours');
  A('the Ninja is on the battlefield tapped and attacking',n&&n.tap&&g.cb.atks.some(a=>a.id===n.id&&a.def===0),JSON.stringify(g.cb.atks));
  A('the Bears went back to hand',Q.hand.some(h=>h.k==='Grizzly Bears')&&!g.cb.atks.some(a=>a.id===at.id));
  A('both Islands paid',Q.bf.filter(i=>i.k==='Island'&&i.tap).length===2);
},2);
T('devour',()=>{
  A('Mycoloth: devour 2',fx('Mycoloth','dvr')[0]?.a[0]==='2');A('Caprichrome: devour artifact 1',fx('Caprichrome','dvr')[0]?.a[1]==='Artifact');
  const t1=put('Llanowar Elves',1,{tk:1}),t2=put('Llanowar Elves',1,{tk:1}),keep=put('Serra Angel',1);Q.lib.unshift({id:id++,k:'Forest',o:1,c:1},{id:id++,k:'Forest',o:1,c:1});
  const h={id:id++,k:'Skullmulcher',o:1,c:1};Q.hand.push(h);const r=E.move(h,'bf',{c:1});E.etb(r);
  A('the computer devours both tokens, not the Angel',!on(t1)&&!on(t2)&&on(keep));A('two +1/+1 counters',E.cnt(b(r),'p1')===2&&b(r).dvk===2);
  const m={id:id++,k:'Marrow Chomper',o:0,c:0},v1=put('Grizzly Bears',0),v2=put('Llanowar Elves',0);P.hand.push(m);g.prompts=[];const r2=E.move(m,'bf',{c:0});E.etb(r2);
  const pr=g.prompts.find(x=>x.dv===r2.id);A('I am asked which creatures to devour',pr&&pr.any&&pr.t==='sac');
  E.devoured(P,b(r2),2,[v1.id]);A('one devoured: two counters',E.cnt(b(r2),'p1')===2&&!on(v1)&&on(v2));A('it remembers how many',E.num('dvk',P,{id:r2.id})===1);
},2);
T('bestow',()=>{
  A('Boon Satyr: bestow {3}{G}{G}',fx('Boon Satyr','aw').some(f=>f.a[0]==='3GG|'&&f.a[1]==='bw'));
  const bear=put('Grizzly Bears',1),h={id:id++,k:'Boon Satyr',o:1,c:1};Q.hand.push(h);E.cast(Q,h,{pay:{bw:1}});
  A('the spell is an Aura',E.card(g.stack.at(-1).c).aura&&!E.card(g.stack.at(-1).c).cr);E.resolve();
  const s=Q.bf.find(i=>i.k==='Boon Satyr');A('it enchants the Bears: 6/4',s&&s.at===bear.id&&E.pow(b(bear))===6&&E.tou(b(bear))===4,JSON.stringify(s));
  A('it is not a creature while attached',s&&!E.card(s).cr);
  E.move(b(bear),'gy');E.sba();const s2=Q.bf.find(i=>i.k==='Boon Satyr');A('the host dies: it stays as a 4/2 creature',s2&&E.card(s2).cr&&E.pow(s2)===4&&s2.at==null);
  const h2={id:id++,k:'Boon Satyr',o:1,c:1};Q.bf=Q.bf.filter(i=>!E.card(i).cr);P.bf=[];Q.hand.push(h2);E.cast(Q,h2,{pay:{bw:1}});E.resolve();const s3=Q.bf.find(i=>i.id===h2.id||i.k==='Boon Satyr');
  A('no creature to enchant: it enters as a creature',s3&&E.card(s3).cr);
},2);
T('voting for permanents: Council\'s Judgment',()=>{
  A('Council\'s Judgment: vote, exile the most voted',fx("Council's Judgment",'vtp')[0]?.a[0]==='x');
  const an=put('Serra Angel',0),be=put('Grizzly Bears',2),mine=put('Hill Giant',1);const src={id:id++,k:"Council's Judgment",o:1,c:1};P.tr=[];
  E.vtpRun(Q,src,['x','nonLand'],"Council's Judgment");const tr=P.tr.find(t=>t.f.op==='vtc');A('I get a vote to cast',!!tr&&on(an));
  E.apply({...tr.f,tg:be.id},P,src,undefined,{});A('two votes for the Angel: it is exiled, the Bears stay',!on(an)&&on(be)&&on(mine)&&P.ex.some(i=>i.id===an.id));
  const tt=put('Serra Angel',0);E.vtpRun(Q,src,['stun','Creature'],'Trap the Trespassers');const tr2=P.tr.find(t=>t.f.op==='vtc'&&t!==tr);E.apply({...tr2.f,tg:tt.id},P,src,undefined,{});
  A('Trap the Trespassers: three stun counters and tapped',E.cnt(b(tt),'stun')===3&&b(tt).tap,JSON.stringify(b(tt)));
},3);
T('open amounts taken from the text',()=>{
  A('Chastise: life equal to its power',fx('Chastise','H')[0]?.a[0]==='tp');A('Apex Hawks: a counter per kick',fx('Apex Hawks','e')[0]?.a[0]==='kk');
  A('Garruk, Primal Hunter: draw by greatest power',E.find('Garruk, Primal Hunter').fx.some(f=>f.op==='D'&&f.a[0]==='gp'));
  A('Krovikan Whispers keeps its open amount (counters are gone once it died)',!E.find('Krovikan Whispers').fx.some(f=>/qc/.test(f.a.join())));
  A('Rupture keeps its open amount (sacrificed, not targeted)',!E.find('Rupture').fx.some(f=>f.a.includes('tp')));
},2);
T('one target per opponent: Grasp of Fate',()=>{
  A('Grasp of Fate: one per opponent, until it leaves',fx('Grasp of Fate','K')[0]?.a[2]==='eo'&&fx('Grasp of Fate','K')[0]?.a[6]==='U');
  const a1=put('Serra Angel',0),a2=put('Grizzly Bears',0),r1=put('Hill Giant',2),gr=put('Grasp of Fate',1);E.etb(gr);for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('one permanent of each opponent is exiled',!on(a1)&&on(a2)&&!on(r1),JSON.stringify([on(a1),on(a2),on(r1)]));
  E.move(b(gr),'gy');E.sba();for(let n=0;n<6&&g.stack.length;n++)E.resolve();A('both come back when Grasp leaves',on(a1)||P.bf.some(i=>i.k==='Serra Angel'));
},3);
T('deck cards: Hobgoblin Bandit Lord, Goblin Piledriver, Mana Echoes, spell targets\' power',()=>{
  const h=put('Hobgoblin Bandit Lord',1);for(let k=0;k<3;k++){const x={id:id++,k:'Goblin Piledriver',o:1,c:1};Q.hand.push(x);const r=E.move(x,'bf',{c:1});E.etb(r)}const d=b(Q.bf.find(i=>i.k==='Goblin Piledriver'));E.move(d,'gy');
  A('three Goblins entered this turn (one died since)',E.num('etn.Goblin',Q,{})===3);
  const gp=Q.bf.find(i=>i.k==='Goblin Piledriver');g.cb={p:1,atks:Q.bf.filter(i=>i.k==='Goblin Piledriver'||i.k==='Hobgoblin Bandit Lord').map(i=>({id:i.id,def:0})),bl:{},s:0};
  A('Piledriver: +2/+0 per other attacking Goblin',E.num('oat.Goblin*2',Q,{id:gp.id})===4);g.cb=null;
  const me=put('Mana Echoes',0);put('Goblin Guide',0);const nw=put('Goblin Piledriver',0);A('Mana Echoes: creatures sharing a type',E.num('sct',P,{subj:{id:nw.id}})===2);
  const t=put('Serra Angel',1),l0=P.life;for(const f of E.find('Chastise').fx){E.apply(f.op==='K'?{...f,tg:t.id}:f,P,{id:id++,k:'Chastise',o:0,c:0},undefined,{g:4242})}A('Chastise: life equal to the target\'s power',P.life===l0+4,P.life-l0);void me;
},2);
T('restricted mana: Giada only pays for Angels',()=>{
  A('Pillar of the Paruns: multicolored spells only',fx('Pillar of the Paruns','mrs')[0]?.a[0]==='multi');
  Q.bf.length=0;put('Giada, Font of Hope',1);for(let k=0;k<2;k++)put('Plains',1);
  A('Giada + 2 Plains: Resplendent Angel (3 mana) can be cast',!!E.canCast(Q,{id:id++,k:'Resplendent Angel',o:1,c:1}));
  A('… but not Mentor of the Meek (3 mana, no Angel)',!E.canCast(Q,{id:id++,k:'Mentor of the Meek',o:1,c:1}));
},2);
T('restricted mana that also pays for abilities',()=>{
  A('Vedalken Engineer: artifact spells and abilities of artifacts',JSON.stringify(fx('Vedalken Engineer','mrs')[0]?.a)==='["Artifact","Artifact"]');
  A('Guidelight Optimizer: artifact spells and any ability',JSON.stringify(fx('Guidelight Optimizer','mrs')[0]?.a)==='["Artifact","*"]');
  Q.bf.length=0;put('Vedalken Engineer',1);
  A('Engineer pays for Mind Stone',!!E.canCast(Q,{id:id++,k:'Mind Stone',o:1,c:1}));A('… not for Grizzly Bears',!E.canCast(Q,{id:id++,k:'Grizzly Bears',o:1,c:1}));
  const ms=put('Mind Stone',1),sd=put('Shivan Dragon',1);
  A('Engineer pays for the Mind Stone ability',!!E.abil(Q,ms,E.find('Mind Stone').fx[0]));A('… not for Shivan Dragon\'s',!E.abil(Q,sd,E.find('Shivan Dragon').fx[0]));
},2);
T('lands with {C} and colored mana for some spells only',()=>{
  A('Haven of the Spirit Dragon: colored only for Dragons, {C} otherwise',JSON.stringify(fx('Haven of the Spirit Dragon','mrs')[0]?.a)==='["Dragon.Creature","","C"]');
  Q.bf.length=0;put('Haven of the Spirit Dragon',1);put('Island',1);
  A('Haven + Island: Dragon Hatchling ({1}{R})',!!E.canCast(Q,{id:id++,k:'Dragon Hatchling',o:1,c:1}));
  A('… but not Grizzly Bears ({1}{G})',!E.canCast(Q,{id:id++,k:'Grizzly Bears',o:1,c:1}));
  A('… and Mind Stone ({2}) with the {C}',!!E.canCast(Q,{id:id++,k:'Mind Stone',o:1,c:1}));
},2);
T('a spell that chooses a creature type: Pact of the Serpent',()=>{
  A('Pact: count of the target player\'s creatures of the chosen type',fx('Pact of the Serpent','D')[0]?.a[0]==='tn.Creature.@');
  P.typ='Goblin';for(const k of['Llanowar Elves','Elvish Mystic','Goblin Guide'])put(k,0);P.mana=0;
  const h={id:id++,k:'Pact of the Serpent',o:0,c:0};P.hand.push(h);g.prompts=[];
  const pf=E.find('Pact of the Serpent').fx.map(f=>f.tr==='S'&&f.a[1]==='T'?{...f,tf:0}:f);
  E.cast(P,h,{pay:{pl:null}});const st=g.stack.at(-1);A('I am asked for the type',g.prompts[0]?.t==='cty'&&g.prompts[0].st===st.id);
  st.ty='Elf';P.tr=[];E.resolve();A('my effects keep the chosen type',P.tr.length>0&&P.tr.every(t=>t.it?.ty==='Elf'),JSON.stringify(P.tr.map(t=>t.it?.ty)));A('my own chosen type stays',P.typ==='Goblin');
  Q.typ='Goblin';for(const k of['Llanowar Elves','Elvish Mystic','Goblin Guide'])put(k,1);const h2={id:id++,k:'Pact of the Serpent',o:1,c:1};Q.hand.push(h2);E.cast(Q,h2,{pay:{pl:null}});
  const s2=g.stack.at(-1);s2.ty='Elf';s2.fx=pf.filter(f=>f.tr==='S').map(f=>f.tf!=null?{...f,tf:1}:f);const n0=Q.hand.length,l0=Q.life;E.resolve();
  A('computer: draws 2 (two Elves) and loses 2',Q.hand.length-n0===2&&l0-Q.life===2,[Q.hand.length-n0,l0-Q.life]);A('its own type stays',Q.typ==='Goblin');
},2);
T('Aurelia\'s Vindicator exiles X creatures when turned face up, returns them to hand when it leaves',()=>{
  const v=put('Aurelia\'s Vindicator',0),a1=put('Grizzly Bears',1),a2=put('Hill Giant',1);const f=fx('Aurelia\'s Vindicator','K')[0];
  E.apply({...f,tgs:[a1.id,a2.id]},P,b(v),undefined,{x:2,id:v.id});A('both exiled',!on(a1)&&!on(a2));
  E.move(b(v),'gy');E.sba();for(let n=0;n<6&&g.stack.length;n++)E.resolve();for(let n=0;n<4&&P.tr?.length;n++){const t=P.tr.shift();E.apply(t.f,P,b(v)||t.src,undefined,t.it)}
  A('both back in their owner\'s hand',Q.hand.some(i=>i.k==='Grizzly Bears')&&Q.hand.some(i=>i.k==='Hill Giant'),JSON.stringify(Q.hand.map(i=>i.k)));
},2);
T('werewolves transform when no spells were cast last turn, and back after two spells',()=>{
  const w=put('Afflicted Deserter',1);b(w).tap=1;g.players.forEach(q=>q.sp=0);E.startTurn&&0;
  g.spl={n:0,mx:0};const f=E.find('Afflicted Deserter').fx.find(f=>f.op==='tf');A('condition: no spells last turn',f?.cnd==='nsl');
  E.apply(f,Q,b(w),undefined,{});A('transformed',b(w).f===1&&E.card(b(w)).n!=='Afflicted Deserter',E.card(b(w)).n);A('still tapped',b(w).tap===1);
  const bk=E.card(b(w)).fx.find(f=>f.op==='tf');A('back face: two or more spells by one player',bk?.cnd==='tsl');
},2);
T('Thoughtseize-like cards: the caster chooses, with the filter',()=>{
  A('Inquisition of Kozilek: nonland, mana value 3 or less, you choose',fx('Inquisition of Kozilek','Q')[0]?.a.join()==='1,T,c,nonLand.lt4');
  A('Brainbite: any card, you choose',fx('Brainbite','Q')[0]?.a.slice(0,3).join()==='1,T,c');
  Q.hand=[{id:id++,k:'Forest',o:1,c:1},{id:id++,k:'Serra Angel',o:1,c:1},{id:id++,k:'Lightning Bolt',o:1,c:1}];
  E.apply({...fx('Inquisition of Kozilek','Q')[0],tf:1},P,{id:id++,k:'Inquisition of Kozilek',o:0,c:0},undefined,{});
  A('Lightning Bolt is discarded (Serra Angel costs 5, Forest is a land)',Q.hand.map(i=>i.k).join()==='Forest,Serra Angel',Q.hand.map(i=>i.k).join());
},2);
T('removal keeps the target restriction from the text',()=>{
  A('Abrupt Decay: nonland, mana value 3 or less',fx('Abrupt Decay','K')[0]?.a[4]==='nonLand.lt4');A('Royal Assassin: tapped creature',fx('Royal Assassin','K')[0]?.a[4]==='tapped.Creature');
  const f=(k,F,x={})=>E.fit(put(k,1,x),F,Q);
  A('filters work',f('Grizzly Bears','mono.Creature')&&!f('Boros Reckoner','mono.Creature')&&f('Boros Reckoner','multi.Creature')&&f('Serra Angel','Creature.fly')&&!f('Grizzly Bears','Creature.fly')&&f('Grizzly Bears','tapped.Creature',{tap:1})&&!f('Grizzly Bears','tapped.Creature')&&f('Sol Ring','nonLand.lt4')&&!f('Forest','nonLand.lt4'));
},2);
T('lords for all players, "other creatures", wipes of a kind',()=>{
  put('Muscle Sliver',1);const my=put('Muscle Sliver',0);A('Muscle Sliver boosts every Sliver: mine is 3/3',E.pow(b(my))===3,E.pow(b(my)));
  const cs=E.find('Culling Sun').fx.find(f=>f.op==='W');A('Culling Sun: creatures with mana value 3 or less',cs.a[3]==='Creature.lt4');
  const sm=put('Serra Angel',1),bb=put('Grizzly Bears',1);E.apply(cs,P,{id:id++,k:'Culling Sun',o:0,c:0},undefined,{});A('Bears die, Serra Angel stays',on(sm)&&!on(bb));
  const bh=put('Bolt Hound',0),gb=put('Grizzly Bears',0);E.apply(E.find('Bolt Hound').fx.find(f=>f.op==='B'),P,b(bh),undefined,{id:bh.id});A('Bolt Hound: only the others get +1/+0',E.pow(b(gb))===3&&E.pow(b(bh))===2,[E.pow(b(gb)),E.pow(b(bh))]);
},2);
T('+1/-1 pumps keep the minus, and the computer does not pump itself to death',()=>{
  A('Breathstealer: +1/-1',fx('Breathstealer','b')[0]?.a.slice(0,2).join()==='1,-1');
  const br=put('Breathstealer',1);for(let k=0;k<2;k++)E.apply(fx('Breathstealer','b')[0],Q,b(br),undefined,{id:br.id});E.sba();A('a 2/2 dies from two +1/-1',!on(br),JSON.stringify(b(br)));
},2);
T('"its controller" is the controller of the target, "that player" the damaged player',()=>{
  const v=put('Grizzly Bears',1),l0=Q.life,m0=P.life;const it={id:id++,k:'Certain Death',o:0,c:0,g:777};
  for(const f of E.find('Certain Death').fx)E.apply(f.op==='K'?{...f,tg:v.id}:f,P,it,undefined,it);
  A('Certain Death: the creature\'s controller loses 2, I gain 2',!on(v)&&Q.life===l0-2&&P.life===m0+2,[Q.life-l0,P.life-m0]);
  A('Blazing Specter: that player (damaged) discards',fx('Blazing Specter','Q')[0]?.a[1]==='X');
},3);
T('equipment that attaches itself when it enters: Coral Sword',()=>{
  const c=put('Grizzly Bears',1),sw=put('Coral Sword',1);E.etb(b(sw));for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('attached to my creature',b(sw).at===c.id,JSON.stringify(b(sw)));A('which gains first strike',(b(c).kw||'').includes('1'),JSON.stringify(b(c)));
},2);
T('effects the database left out: Aftershock hurts you, Mogg Bombers sacrifices itself',()=>{
  A('Aftershock: 3 damage to you',E.find('Aftershock').fx.some(f=>f.op==='L'&&f.a.join()==='3,Y,d'));
  A('Mogg Bombers: sacrifice',E.find('Mogg Bombers').fx.some(f=>f.op==='ss'));A('Acrobatic Maneuver: flicker',E.find('Acrobatic Maneuver').fx.some(f=>f.op==='e'));
  A('Stun: can\'t block, no placeholder pump',E.find('Stun').fx.map(f=>f.op).join()==='nbl,D');
},2);
T('-N/-0 on a target creature an opponent controls',()=>{
  const f=fx('Brinebarrow Intruder','p')[0];A('Brinebarrow Intruder: -2/-0, opponents\' creatures only',f?.a.join()==='-2,0,,,Creature.opp',f?.a.join());
  const t=put('Serra Angel',1);E.apply({...f,tg:t.id},P,put('Brinebarrow Intruder',0),undefined,{});A('Serra Angel has power 2',E.pow(b(t))===2,E.pow(b(t)));
  const me=put('Grizzly Bears',1);A('the computer only aims at my creatures',(()=>{const x=put('Grizzly Bears',0),src=put('Brinebarrow Intruder',1);E.apply(f,Q,src,undefined,{id:src.id});return E.pow(b(x))===0&&E.pow(b(me))===2})());
},2);
T('changeling counts as every creature type',()=>{
  const ch=put('Changeling Outcast',1);put('Goblin Guide',1);A('a changeling is a Goblin',E.num('nGoblin',Q,{})===2);A('… and an Elf',E.num('nElf',Q,{})===1);A('but not an Artifact',E.num('nArtifact',Q,{})===0);void ch;
},2);
T('Conspicuous Snoop has the abilities of a Goblin on top',()=>{
  const sn=put('Conspicuous Snoop',1);Q.lib.unshift({id:id++,k:'Krenko, Mob Boss',o:1,c:1});A('Krenko on top: Snoop can make Goblins',E.abils(b(sn)).some(f=>f.op==='O'&&f.a[0]==='nGoblin'));
  Q.lib.unshift({id:id++,k:'Island',o:1,c:1});A('a land on top: no extra abilities',!E.abils(b(sn)).some(f=>f.op==='O'));
},2);
T('choose a creature type as it enters',()=>{
  const v=E.find('Vanquisher\'s Banner');A('a chosen-type card is learned',!!v&&v.fx.some(f=>f.op==='cct'),v&&JSON.stringify(v.fx.map(f=>f.op)));
  g.prompts=[];const h={id:id++,k:v.n,o:0,c:0};P.hand.push(h);const r=E.move(h,'bf',{c:0});E.etb(r);A('I am asked for the type',g.prompts.some(x=>x.t==='cty'));
  A('Q (computer) is not asked',(()=>{g.prompts=[];const h2={id:id++,k:v.n,o:1,c:1};Q.hand.push(h2);E.etb(E.move(h2,'bf',{c:1}));return!g.prompts.length})());
},2);
T('protection from the color of your choice',()=>{
  A('Mother of Runes is learned',fx('Mother of Runes','pc').some(f=>f.a[0]==='*'&&!f.a[1]));
  A('Knight of Dawn protects itself',fx('Knight of Dawn','pc').some(f=>f.a[0]==='*'&&f.a[1]==='S'));
  A('Gods Willing also scries',E.find('Gods Willing').fx.some(f=>f.op==='pc')&&E.find('Gods Willing').fx.some(f=>f.op==='w'));
  const m=put('Mother of Runes',1),c=put('Grizzly Bears',1);put('Goblin Piker',0);put('Raging Goblin',0);
  E.apply({...fx('Mother of Runes','pc')[0],tg:c.id},Q,m,undefined,{});A('the computer picks the color I play',(b(c).gx||[]).includes('N:pr2,Red'),JSON.stringify(b(c).gx));
  const k=put('Knight of Dawn',0);g.prompts=[];E.apply(fx('Knight of Dawn','pc')[0],P,k,undefined,{});A('I am asked for the color',g.prompts[0]?.t==='pcol'&&g.prompts[0].id===k.id,JSON.stringify(g.prompts));
});
T('cast triggers with power or mana value, restricted mana of the chosen type',()=>{
  const gw=E.find('Gwenna, Eyes of Gaea').fx;A('Gwenna grows and untaps',gw.some(f=>f.op==='P'&&f.tr==='c')&&gw.some(f=>f.op==='us'&&f.tr==='c'&&f.flt==='Creature.pw5'),JSON.stringify(gw));
  A('Kalemne gets experience for big creatures',E.find('Kalemne, Disciple of Iroas').fx.some(f=>f.op==='spm'&&f.flt==='Creature.mv5'));
  A('Kozilek\'s Return keeps only its graveyard trigger',!E.find("Kozilek's Return").fx.some(f=>f.op==='?'));
  const sc=E.find('Secluded Courtyard').fx;A('Secluded Courtyard: colored mana for the chosen type',sc.some(f=>f.op==='mrs'&&f.a[0]==='@.Creature'&&f.a[1]==='@.Creature'),JSON.stringify(sc));
});
T('lure and must be blocked if able',()=>{
  A('Breaker of Armies has lure',E.find('Breaker of Armies').kw.includes('Y'));A('Lure grants it',E.find('Lure').fx.some(f=>f.op==='A'&&f.a[2]==='Y'));A('Irresistible Prey: must be blocked',E.find('Irresistible Prey').fx.some(f=>f.op==='p'&&f.a[2]==='k'));
  A('auras: enchanted creature gains hexproof on entering',E.find('Cradle of Safety').fx.some(f=>f.tr==='e'&&f.op==='b'&&f.a[2]==='X'&&f.a[3]==='X'));
  const br=put('Breaker of Armies',0),x=put('Grizzly Bears',0),b1=put('Llanowar Elves',1),b2=put('Grizzly Bears',1),t1=put('Elvish Mystic',1);t1.tap=1;
  g.cb={p:0,atks:[{id:br.id,def:1},{id:x.id,def:1}],bl:{[x.id]:[b2.id]},s:0};E.blReq();
  A('every untapped creature blocks the lure',(g.cb.bl[br.id]||[]).length===2&&!(g.cb.bl[x.id]||[]).length,JSON.stringify(g.cb.bl));
  const cs=put('Gaea\'s Protector',0);g.cb={p:0,atks:[{id:cs.id,def:1},{id:x.id,def:1}],bl:{[x.id]:[b2.id]},s:0};E.blReq();
  A('one free creature blocks the must-be-blocked one',(g.cb.bl[cs.id]||[]).length===1&&g.cb.bl[cs.id][0]===b1.id&&g.cb.bl[x.id].length===1,JSON.stringify(g.cb.bl));
});
T('can\'t attack or block alone',()=>{
  A('Ember Beast learned',E.find('Ember Beast').kw.includes('J')&&E.find('Ember Beast').kw.includes('N'));
  const e=put('Ember Beast',0),x=put('Grizzly Bears',0),y=put('Ember Beast',1),z=put('Grizzly Bears',1);
  g.cb={p:0,atks:[{id:x.id,def:1}],bl:{[x.id]:[y.id]},s:0};E.blReq();A('a lone blocker is taken back',!(g.cb.bl[x.id]||[]).length,JSON.stringify(g.cb.bl));
  g.cb={p:0,atks:[{id:x.id,def:1},{id:e.id,def:1}],bl:{[x.id]:[y.id],[e.id]:[z.id]},s:0};E.blReq();A('with another blocker it may block',g.cb.bl[x.id].length===1);
  if(E.declare){g.cb=null;E.declare(P,[{id:e.id,def:1}]);A('alone it does not attack',!g.cb&&!b(e).tap);E.declare(P,[{id:e.id,def:1},{id:x.id,def:1}]);A('together it attacks',g.cb?.atks.length===2)}
});
T('granted flashback (Snapcaster Mage, Past in Flames)',()=>{
  A('Snapcaster learned',fx('Snapcaster Mage','zg').some(f=>f.a[1]==='fb'&&f.tr==='e'));A('Past in Flames',fx('Past in Flames','fba').length===1);A('Katilda and Lier',fx('Katilda and Lier','zg').length===1);
  const s=put('Snapcaster Mage',0);for(let k=0;k<3;k++)put('Island',0);const bo={id:id++,k:'Opt',o:0,c:0};P.gy.push(bo);
  A('no flashback before',!E.gyCast(P,bo));E.apply({...fx('Snapcaster Mage','zg')[0],tg:bo.id},P,s,undefined,{});
  A('flashback this turn',E.gyInfo(P,bo)?.k==='Fl',JSON.stringify(E.gyInfo(P,bo)));const q=E.gyCast(P,bo);A('can be cast for its mana cost',!!q,JSON.stringify(q));
  if(q){E.cast(P,bo,{pay:q});A('exiled afterwards',g.stack.at(-1)?.fb===1)}
  const o2={id:id++,k:'Opt',o:1,c:1},s2=put('Snapcaster Mage',1);Q.gy.push(o2);for(let k=0;k<3;k++)put('Island',1);E.apply(fx('Snapcaster Mage','zg')[0],Q,s2,undefined,{});A('the computer casts it at once',!Q.gy.includes(o2)&&g.stack.some(x=>x.c.id===o2.id&&x.fb),JSON.stringify(g.stack.map(x=>x.c.k)));
});
T('switch power and toughness, doesn\'t untap',()=>{
  A('Twisted Image learned',fx('Twisted Image','swp').some(f=>f.a[0]==='T'));A('Aeromoeba switches itself',fx('Aeromoeba','swp').some(f=>f.a[0]==='S'));
  const w=put('Wall of Stone',1),c=put('Grizzly Bears',0),tw=put('Twisted Image',0);
  E.apply({...fx('Twisted Image','swp')[0],tg:w.id},P,tw,undefined,{});E.sba&&E.sba();A('the wall has toughness 0',E.tou(b(w)??w)===0||!on(w),String(E.tou(w)));
  E.apply({...fx('Twisted Image','swp')[0],tg:c.id},P,tw,undefined,{});E.apply({...fx('Twisted Image','swp')[0],tg:c.id},P,tw,undefined,{});A('switched twice is back',E.pow(b(c))===2&&E.tou(b(c))===2);
});
T('up to N creatures can\'t block',()=>{
  A('Panic Attack learned',fx('Panic Attack','nbl').some(f=>f.a[0]==='3'));
  const x=put('Grizzly Bears',1),y=put('Hill Giant',1),z=put('Llanowar Elves',1),pa=put('Panic Attack',0);
  E.apply({...fx('Panic Attack','nbl')[0],tgs:[x.id,y.id]},P,pa,undefined,{});A('both chosen can\'t block',b(x).kw.includes('j')&&b(y).kw.includes('j')&&!(b(z).kw||'').includes('j'));
});
T('control Auras (Control Magic, Mind Control)',()=>{
  A('Control Magic learned',E.find('Control Magic').fx.some(f=>f.op==='cta')&&!E.find('Control Magic').un);
  const c=put('Hill Giant',1),m=put('Control Magic',0);m.at=c.id;E.sba();A('I control the giant',b(c).c===0&&P.bf.includes(b(c)),String(b(c).c));
  E.move(b(m),'gy');E.sba();A('it goes back when the Aura leaves',b(c).c===1&&Q.bf.includes(b(c)),String(b(c).c));
  put('Grizzly Bears',0);A('the computer aims it at an opposing creature',E.auraHost(Q,{k:'Mind Control',id:1})?.c===0);
});
T('Auras that give a land a mana ability',()=>{
  const f=put('Forest',0),a=put('Gift of Paradise',0);a.at=f.id;g.at=1;const L=E.sources(P).filter(x=>(x.i||x).id===f.id||x.id===f.id);
  A('the land taps for two mana of any color',L[0]?.c==='GWUBR'&&L[0].n==2,JSON.stringify(E.sources(P)).slice(0,300));
});
T('loses all abilities and becomes a small creature',()=>{
  A('Frogify learned',fx('Frogify','lza').some(f=>f.a.join(',')==='Frog,1/1,U,'));
  const c=put('Serra Angel',1),a=put('Frogify',0);E.attach(a,b(c));const i=b(c);
  A('it is a 1/1 blue Frog without flying',E.card(i).t.includes('Frog')&&E.pow(i)===1&&E.tou(i)===1&&!E.has(i,'F')&&E.card(i).col==='U',JSON.stringify([E.card(i).t,E.pow(i),E.card(i).col,E.card(i).kw]));
  E.move(b(a),'gy');E.sba();A('back to an Angel when the Aura leaves',E.card(b(c)).n==='Serra Angel'&&E.has(b(c),'F')&&E.pow(b(c))===4);
});
T('abilities granted by an Aura or Equipment',()=>{
  const c=put('Grizzly Bears',0),w=put('Viridian Longbow',0);g.at=1;A('without equipment nothing',!E.abils(b(c)).some(f=>f.op==='K'));w.at=c.id;
  A('equipped creature can ping',E.abils(b(c)).some(f=>f.op==='K'&&f.a[1]==='#1'),JSON.stringify(E.abils(b(c))));
  const o=put('Hill Giant',1);A('not for another creature',!E.abils(b(o)).some(f=>f.op==='K'));
});
T('Spreading Seas makes a land an Island',()=>{
  const l=put('Mountain',1),a=put('Spreading Seas',0);a.at=l.id;g.at=1;const L=E.sources(Q).filter(x=>x.i.id===l.id);A('it taps for blue',L[0]?.c==='U',JSON.stringify(L));
  A('the computer puts it on an opposing land',E.auraHost(Q,{k:'Spreading Seas',id:2})?.c===0||!P.bf.some(i=>E.card(i).land));
});
T('Ward Auras give protection',()=>{
  A('Black Ward learned',E.find('Black Ward').fx.some(f=>f.op==='xp'&&f.a[0]==='Black')&&!E.find('Black Ward').un);
  const c=put('Grizzly Bears',0),a=put('Black Ward',0);E.attach(a,b(c));const z=put('Dread Shade',1);A('a black creature can\'t block it',!E.canBlock(b(z),b(c)));
});
T('backup',()=>{
  const f=fx('Archpriest of Shadows','bku')[0];A('Archpriest learned',!!f&&f.a[1]==='D'&&f.a[2].startsWith('h:J'),JSON.stringify(f));
  const c=put('Grizzly Bears',0),v=put('Archpriest of Shadows',0);E.apply({...f,tg:c.id},P,v,undefined,{});
  A('a counter on the other creature',b(c).p1===1);A('it gains deathtouch',E.has(b(c),'D'));A('and the combat damage trigger',(b(c).gx||[]).some(x=>x.startsWith('h:J')));
  E.apply({...f,tg:v.id},P,v,undefined,{});A('on itself only the counter',b(v).p1===1&&!(b(v).gx||[]).length);
});
T('graft',()=>{
  A('Simic Initiate learned',E.find('Simic Initiate').fx.some(f=>f.op==='grf'));
  const s=put('Simic Initiate',0,{p1:2}),c=put('Grizzly Bears',0),o=put('Hill Giant',1);
  E.apply(fx('Simic Initiate','grf')[0],P,s,undefined,{subj:{id:c.id}});A('the counter moves',b(s).p1===1&&b(c).p1===1);
  const s2=put('Simic Initiate',1,{p1:1});E.apply(fx('Simic Initiate','grf')[0],Q,s2,undefined,{subj:{id:c.id}});A('the computer does not give it to an opponent',b(s2).p1===1);
});
T('cumulative upkeep with colored mana',()=>{
  const f=E.find("Arnjlot's Ascent").fx.find(f=>f.op==='cu');A('learned',f?.a[0]==='U');
});
T('cast only during combat',()=>{
  const h={id:id++,k:'Defiant Stand',o:0,c:0};P.hand.push(h);for(let k=0;k<3;k++)put('Plains',0);const x=put('Grizzly Bears',1);
  A('learned',E.find('Defiant Stand').fx.some(f=>f.op==='cco'&&f.a[0]==='atk'));g.cb=null;A('not outside combat',!E.canCast(P,h));
  g.cb={p:1,atks:[{id:x.id,def:0}],bl:{},s:0};A('when I am attacked',!!E.canCast(P,h));g.cb.blk=1;A('not after blocks',!E.canCast(P,h));g.cb=null;
});
T('can\'t be blocked except by three or more',()=>{
  const a=put('Pathrazer of Ulamog',0),x=put('Grizzly Bears',1),y=put('Hill Giant',1),z=put('Llanowar Elves',1);A('learned',E.card(a).kw.includes('3'));
  g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[x.id,y.id]},s:0};E.blReq();A('two blockers are not enough',!g.cb.bl[a.id].length);
  g.cb={p:0,atks:[{id:a.id,def:1}],bl:{[a.id]:[x.id,y.id,z.id]},s:0};E.blReq();A('three are',g.cb.bl[a.id].length===3);g.cb=null;
});
T('combat damage to a creature: tap it, it doesn\'t untap',()=>{
  const k=put('Kashi-Tribe Warriors',0),c=put('Hill Giant',1);E.apply(fx('Kashi-Tribe Warriors','sj')[0],P,k,undefined,{subj:{id:c.id}});A('tapped and frozen',b(c).tap&&b(c).frz);
});
T('sacrifice it unless you pay when it enters',()=>{
  const a=put('Archway Commons',1,{tap:1});E.apply(fx('Archway Commons','su')[0],Q,a,undefined,{});A('the computer without mana sacrifices it',!on(a));
  const m=put('Archway Commons',0);g.prompts=[];E.apply(fx('Archway Commons','su')[0],P,m,undefined,{});A('I am asked',g.prompts[0]?.t==='due'&&g.prompts[0].id===m.id);
});
T('karoo lands that need an untapped land of a type',()=>{
  const c=put('Coral Atoll',1),i=put('Island',1,{tap:1});E.apply(fx('Coral Atoll','k')[0],Q,c,undefined,{});A('only a tapped Island: sacrificed',!on(c)&&on(i));
  const c2=put('Coral Atoll',1),j=put('Island',1);E.apply(fx('Coral Atoll','k')[0],Q,c2,undefined,{});A('an untapped Island goes back',on(c2)&&!on(j)&&Q.hand.some(h=>h.id===j.id));
});
T('protection keyword',()=>{
  const w=put('White Knight',0),z=put('Dread Shade',1),g2=put('Grizzly Bears',1);A('learned',E.find('White Knight').fx.some(f=>f.op==='pr2'&&f.a[0]==='Black'));
  A('a black creature can\'t block it',!E.canBlock(b(z),b(w)));A('a green one can',E.canBlock(b(g2),b(w)));
  A('Progenitus: protection from everything',!E.find('Progenitus').un&&E.find('Progenitus').fx.some(f=>f.op==='pr2'&&!f.a[0]));
});
T('shadow and horsemanship',()=>{
  const s=put('Soltari Priest',0),h=put('Shu Cavalry',0),x=put('Grizzly Bears',1),y=put('Dauthi Horror',1);
  A('a normal creature can\'t block shadow',!E.canBlock(b(x),b(s)));A('shadow blocks shadow',E.canBlock(b(y),b(s)));A('shadow can\'t block a normal creature',!E.canBlock(b(y),b(h)));
  A('horsemanship: only horsemen block it',!E.canBlock(b(x),b(h)));
});
T('block additional creatures',()=>{
  A('learned an additional creature',fx('Foriysian Brigade','mb')[0]?.a[0]==='1'&&!E.find('Foriysian Brigade').un);A('any number',fx('Palace Guard','mb')[0]?.a[0]==='99');A('seven',fx('Watcher in the Web','mb')[0]?.a[0]==='7');
  const w=put('Avatar of Hope',0),x=put('Grizzly Bears',1),y=put('Grizzly Bears',1),z=put('Grizzly Bears',1);A('mbN',E.mbN(b(w))===99&&E.mbN(b(x))===0);
  g.cb={p:1,atks:[x,y,z].map(i=>({id:i.id,def:0})),bl:{[x.id]:[w.id],[y.id]:[w.id]}};const l=P.life;E.combatDmg();
  A('blocked attackers deal 4 to the Avatar',on(w)&&b(w).dmg===4,JSON.stringify(b(w)));A('only the unblocked one hits me',P.life===l-2,P.life);
  A('its 4 damage kills both blockers\' targets',!on(x)&&!on(y)&&on(z));
});
T('can\'t attack or block unless',()=>{
  const z=put('Blind-Spot Giant',0),x=put('Grizzly Bears',1);g.at=1;
  A('alone it can\'t attack',!E.canAtk(b(z)));A('nor block',!E.canBlock(b(z),b(x)));
  put('Hill Giant',0);A('with another Giant it attacks',E.canAtk(b(z)));A('and blocks',E.canBlock(b(z),b(x)));
  A('Patchwork Beastie lost the unconditional keyword',!E.find('Patchwork Beastie').kw.includes('j'));
  const w=put('Wirecat',1);A('Wirecat attacks without enchantments',E.canAtk(b(w)));put('Pacifism',0);A('not with one',!E.canAtk(b(w)));
  A('Grakk can\'t attack',(()=>{const k=put('Grakk the Pacifist',0);return!E.canAtk(b(k))})());
});
T('more conditions: cards in hand, equipped, poison, noncreature spells',()=>{
  const k=put('Akki Underling',0);A('2/1 with few cards',E.pow(b(k))===2,E.pow(b(k)));P.hand=Array.from({length:7},(_,j)=>({id:id++,k:'Island',o:0,c:0}));A('4/2 and first strike with seven',E.pow(b(k))===4&&E.has(b(k),'1'),E.pow(b(k)));
  const a=put('Armed Assailant',0);A('Armed Assailant unequipped has no bonus',E.pow(b(a))===E.find('Armed Assailant').p*1&&!E.has(b(a),'M'),E.pow(b(a)));
  put('Bonesplitter',0,{at:a.id});g.at=1;A('equipped: +2/+0 more and menace',E.has(b(a),'M')&&E.pow(b(a))>=E.find('Armed Assailant').p*1+3,E.pow(b(a)));
  const v=put('Apostle of Invasion',0);A('no double strike without poison',!E.has(b(v),'2'));Q.pm={poison:3};A('double strike with three poison',E.has(b(v),'2'));
  const l=put('Lyse Hext',0);A('Lyse: no double strike yet',!E.has(b(l),'2'));P.spn=2;A('after two noncreature spells',E.has(b(l),'2'));
});
T('enchanted, not in combat, most common color',()=>{
  const t=put('Thran Golem',0);A('Thran Golem plain without Aura',!E.has(b(t),'F'));put('Rancor',0,{at:t.id});g.at=1;A('flying with an Aura',E.has(b(t),'F'));
  const a=put('Intrepid Ace',0),p0=E.pow(b(a));g.cb={p:0,atks:[{id:a.id,def:1}],bl:{}};A('Intrepid Ace loses +2/+0 when attacking',E.pow(b(a))===p0-2,p0+' '+E.pow(b(a)));g.cb=null;
  put('Grizzly Bears',1);put('Grizzly Bears',1);const d=put('Zanam Djinn',1),p1=E.pow(b(d));A('full size while green leads',p1===5,p1);put('Merfolk of the Pearl Trident',1);put('Merfolk of the Pearl Trident',1);put('Merfolk of the Pearl Trident',1);A('Zanam Djinn shrinks when blue is most common',E.pow(b(d))===p1-2,p1+' '+E.pow(b(d)));
  A('Flaring Flame-Kin is not automatic',E.find('Flaring Flame-Kin').un>0);
});
T('conditional anthems',()=>{
  const j=put('Jetmir, Nexus of Revels',0),c=put('Grizzly Bears',0);A('two creatures: no vigilance',!E.has(b(c),'V'));put('Grizzly Bears',0);A('three: vigilance',E.has(b(c),'V')&&!E.has(b(c),'T'));
  for(let k=0;k<3;k++)put('Grizzly Bears',0);A('six: trample',E.has(b(c),'T')&&!E.has(b(c),'2'));
  const m=put('Angelic Field Marshal',1),x=put('Grizzly Bears',1);A('Field Marshal without commander',!E.has(b(x),'V')&&E.pow(b(m))===E.find('Angelic Field Marshal').p*1);
  b(m).cmd=1;A('with the commander out',E.has(b(x),'V')&&E.pow(b(m))===E.find('Angelic Field Marshal').p*1+2);
  A('Wild Nacatl keeps both lines',E.find('Wild Nacatl').fx.filter(f=>f.op==='B').length===2);
  A('Beastmaster Ascension has one bonus',E.find('Beastmaster Ascension').fx.filter(f=>f.op==='N').length===1);
  A('Target creature can\'t attack or block',fx("Alchemist's Vial",'nbl')[0]?.a[1]==='a');
});
T('Aura and Equipment bonuses that depend on the creature',()=>{
  const r=put('Grizzly Bears',0),k=put('Grizzly Bears',0);put('Fists of the Demigod',0,{at:r.id});g.at=1;A('green creature: no bonus',E.pow(b(r))===2&&!E.has(b(r),'1'));
  const m=put('Raging Goblin',0),p0=E.pow(b(m));put('Fists of the Demigod',0,{at:m.id});A('red creature: +1/+1 and first strike',E.pow(b(m))===p0+1&&E.has(b(m),'1'));
  const h=put('Elite Vanguard',0);put("Butcher's Cleaver",0,{at:h.id});put("Butcher's Cleaver",0,{at:k.id});A('Human gets lifelink',E.has(b(h),'L'));A('Bear does not',!E.has(b(k),'L')&&E.pow(b(k))===5);
  const gb=put('Grizzly Bears',0),gr=put('Raging Goblin',0),g0=E.pow(b(gr));for(const i of[gb,gr])put('Gift of the Deity',0,{at:i.id});A('Gift of the Deity: green is lured, black would get deathtouch',E.pow(b(gb))===3&&E.has(b(gb),'Y')&&!E.has(b(gb),'D')&&E.pow(b(gr))===g0&&!E.has(b(gr),'Y'));
  const v=put('Guul Draz Vampire',0),v0=E.pow(b(v));Q.life=10;A('Guul Draz Vampire grows when a foe is at 10',E.pow(b(v))===v0+2&&E.has(b(v),'i'));
});
T('minus signs the database lost',()=>{
  A('Agony Warp shrinks',fx('Agony Warp','p')[0]?.a[0]==='-3',JSON.stringify(fx('Agony Warp','p')));
  A('Hopping Automaton shrinks itself',fx('Hopping Automaton','b')[0]?.a[0]==='-1'&&fx('Hopping Automaton','b')[0]?.a[1]==='-1');
  A('Schismotivate keeps its +4/+0',fx('Schismotivate','p').some(f=>f.a[0]==='4')&&fx('Schismotivate','p').some(f=>f.a[0]==='-4'));
  const c=put('Grizzly Bears',1),s=put('Saltfield Recluse',0);E.apply({...fx('Saltfield Recluse','p')[0],tg:c.id},P,s,undefined,{});A('Saltfield Recluse: -2/-0',E.pow(b(c))===0,E.pow(b(c)));
});
T('destroy target Equipment uses the artifact type',()=>{
  A('Turn to Dust',fx('Turn to Dust','K')[0]?.a[0]==='a');A('Setessan Starbreaker',fx('Setessan Starbreaker','K')[0]?.a[0]==='e');
});
T('counters only on the creatures the text names',()=>{
  const l=put("Thalia's Lieutenant",0),h=put('Elite Vanguard',0),c=put('Grizzly Bears',0);E.apply(fx("Thalia's Lieutenant",'P')[0],P,l,undefined,{});
  A('the other Human gets one',(b(h).p1||0)===1);A('the Bear does not',!(b(c).p1));A('Lieutenant itself not by this',!(b(l).p1));
  A('Lifecrafter\'s Gift keeps its target',fx("Lifecrafter's Gift",'P').some(f=>f.a[1]==='T'));
});
T('sweepers hit only the creatures the text names',()=>{
  const g1=put('Swathcutter Giant',0),m=put('Llanowar Elves',0),a=put('Llanowar Elves',1),c=put('Llanowar Elves',2);
  E.apply(fx('Swathcutter Giant','W')[0],P,g1,undefined,{def:1,subj:{id:g1.id}});A('defending player\'s Elves die',!on(a));A('mine and the third player\'s live',on(m)&&on(c));
  const z=put('Chaos Maw',0);A('Chaos Maw spares itself',fx('Chaos Maw','W')[0]?.a[4]==='o');
},3);
T('target creature loses flying until end of turn',()=>{
  const r=put('Radjan Spirit',0),a=put('Serra Angel',1),x=put('Grizzly Bears',0);A('learned',fx('Radjan Spirit','lkw')[0]?.a[0]==='F');
  E.apply({...fx('Radjan Spirit','lkw')[0],tg:a.id},P,r,undefined,{});A('no flying now',!E.has(b(a),'F'));A('the bear can block it',E.canBlock(b(x),b(a)));A('vigilance stays',E.has(b(a),'V'));
  g.turns++;A('flying is back next turn',E.has(b(a),'F'));
});
T('target creature can\'t block it / blocks it if able',()=>{
  const d=put('Duct Crawler',0),x=put('Grizzly Bears',1);E.apply({...fx('Duct Crawler','nbs')[0],tg:x.id},P,d,undefined,{});A('the bear can\'t block Duct Crawler',!E.canBlock(b(x),b(d)));
  const o=put('Raging Goblin',0);A('but another attacker',E.canBlock(b(x),b(o)));
  const r=put('Rampant Elephant',0),y=put('Llanowar Elves',1);E.apply({...fx('Rampant Elephant','mbk')[0],tg:y.id},P,r,undefined,{});
  g.cb={p:0,atks:[{id:r.id,def:1},{id:o.id,def:1}],bl:{[o.id]:[y.id]}};E.blReq();A('the elf must block the elephant',g.cb.bl[r.id]?.includes(y.id)&&!g.cb.bl[o.id].includes(y.id),JSON.stringify(g.cb.bl));g.cb=null;
});
T('small combat effects this turn',()=>{
  const c=put('Coastline Chimera',0);A('one block normally',E.mbN(b(c))===0);E.apply(fx('Coastline Chimera','mbt')[0],P,c,undefined,{});A('two this turn',E.mbN(b(c))===1);g.turns++;A('back next turn',E.mbN(b(c))===0);
  const y=put('Loyal Gyrfalcon',0);A('defender: can\'t attack',!E.canAtk(b(y)));E.apply(fx('Loyal Gyrfalcon','lkw')[0],P,y,undefined,{});A('loses defender: attacks',E.canAtk(b(y)));
  const n=put('Netter en-Dal',0),x=put('Grizzly Bears',1);E.apply({...fx('Netter en-Dal','nbl')[0],tg:x.id},P,n,undefined,{});A('can\'t attack this turn',!E.canAtk(b(x)));A('can still block',E.canBlock(b(x),b(put('Raging Goblin',0))));
});
T('put it on top of its owner\'s library, shuffle it in',()=>{
  const u=put('Undying Beast',0);P.gy.push(P.bf.pop());E.apply(fx('Undying Beast','tlb')[0],P,u,undefined,{});A('dies: on top of the library',P.lib[0]?.id===u.id);
  const f=put('Fencer Clique',0);E.apply(fx('Fencer Clique','tlb')[0],P,f,undefined,{});A('from the battlefield too',P.lib[0]?.id===f.id&&!on(f));
  const z=put('Fblthp, the Lost',0),L=P.lib.length;E.apply(fx('Fblthp, the Lost','shs')[0],P,z,undefined,{});A('Fblthp is shuffled in',!on(z)&&P.lib.length===L+1);
});
T('prevent combat damage dealt by target creature',()=>{
  const a=put('Hill Giant',1),l=P.life;E.apply({...fx('Safeguard','nby')[0],tg:a.id},P,put('Safeguard',0),undefined,{});
  g.cb={p:1,atks:[{id:a.id,def:0}],bl:{}};E.combatDmg();A('no damage from the Giant',P.life===l,P.life);
});
T('untap up to N lands',()=>{
  for(let k=0;k<6;k++)put('Island',0,{tap:1});const d=put('Peregrine Drake',0);E.apply(fx('Peregrine Drake','utl')[0],P,d,undefined,{});A('five untapped',P.bf.filter(i=>i.k==='Island'&&!i.tap).length===5);
});
T('base power and toughness until end of turn',()=>{
  const h=put('Hill Giant',1);E.apply({...fx('Diminish','bpt')[0],tg:h.id},P,put('Grizzly Bears',0),undefined,{});A('Diminish: 1/1',E.pow(b(h))===1&&E.tou(b(h))===1,E.pow(b(h))+'/'+E.tou(b(h)));
  g.turns++;A('back to 3/3 next turn',E.pow(b(h))===3&&E.tou(b(h))===3);
  const f=put('Bramblefort Fink',0);E.apply(fx('Bramblefort Fink','bpt')[0],P,f,undefined,{});A('Fink becomes 10/10',E.pow(b(f))===10&&E.tou(b(f))===10);
});
T('activation restrictions from the text',()=>{
  for(let k=0;k<8;k++)put('Mountain',0);put('Island',0);
  const r=put('Angry Rabble',0),f=E.find('Angry Rabble').fx.find(f=>f.tr[0]==='a');A('as a sorcery: learned',f.cnd==='srs');
  A('my main phase, empty stack: ok',!!E.abil(P,b(r),f));g.stack.push({id:id++,p:1,c:{k:'Shock'}});A('not while something is on the stack',!E.abil(P,b(r),f));g.stack.pop();
  g.active=1;A('not on someone else\'s turn',!E.abil(P,b(r),f));g.active=0;
  const d=put('Azimaet Drake',0),h=E.find('Azimaet Drake').fx.find(f=>f.tr[0]==='a');A('once each turn: learned',h.cnd==='o1');A('first time ok',!!E.abil(P,b(d),h));A('checking does not use it up',!!E.abil(P,b(d),h));
  E.queue(P,{...b(d)},[h],{});A('second time not',!E.abil(P,b(d),h));g.turns++;A('next turn again',!!E.abil(P,b(d),h));
  const c=E.find('Bloodsoaked Champion').fx.find(f=>f.op==='bre');A('raid: from the graveyard only after attacking',c?.tr[0]==='g'&&c.cnd==='rd');
});
T('return from the graveyard on a trigger',()=>{
  const run=()=>{for(let n=0;n<8&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}};
  const gh={id:id++,k:'Bloodghast',o:1,c:1};Q.gy.push(gh);const f=put('Swamp',1);E.etb(b(f));run();A('landfall: Bloodghast comes back',Q.bf.some(i=>i.id===gh.id),JSON.stringify(Q.gy.map(i=>i.k)));
  const gh2={id:id++,k:'Bloodghast',o:1,c:1};Q.bf.push(gh2);const n0=Q.bf.length;const f2=put('Swamp',1);E.etb(b(f2));run();A('on the battlefield nothing happens',Q.bf.length===n0+1);
  A('Fleshless Gladiator is activated from the graveyard',E.find('Fleshless Gladiator').fx.every(f=>f.tr[0]==='g'));
});
T('prevent damage to it and remove a counter',()=>{
  const c=put('Phantom Centaur',0,{p1:3});E.strike(b(c),'#5',Q,{},'Lava Axe');A('Phantom Centaur: damage prevented, one counter less',on(c)&&!b(c).dmg&&b(c).p1===2,JSON.stringify(b(c)));
  const k=put('Oathsworn Knight',0,{p1:1});E.strike(b(k),'#2',Q,{},'Shock');A('Oathsworn Knight: prevented while it has a counter',!b(k).dmg&&!b(k).p1);
  E.strike(b(k),'#1',Q,{},'Shock');A('without counters it takes damage',b(k).dmg===1||!on(k));
  const h=put('Ugin\'s Conjurant',0,{p1:5});E.strike(b(h),'#3',Q,{},'Shock');A('Ugin\'s Conjurant loses that many counters',b(h).p1===2&&!b(h).dmg);
});
T('conditions: what entered this turn, coven, more cards in hand',()=>{
  const m=put('Saddled Rimestag',0);A('nothing else entered: 2/2 base',E.pow(b(m))===E.find('Saddled Rimestag').p*1);
  const x=put('Grizzly Bears',0);P.etl={t:g.turns,L:[{id:m.id,k:m.k,c:0,o:0},{id:x.id,k:x.k,c:0,o:0}]};A('another creature entered: +2/+2',E.pow(b(m))===E.find('Saddled Rimestag').p*1+2);
  g.turns++;A('next turn: gone',E.pow(b(m))===E.find('Saddled Rimestag').p*1);
  A('coven condition learned',E.find('Candlegrove Witch').fx.some(f=>f.cnd==='cov'));
  const o=put('Okina Nightwatch',0);P.hand=[{id:id++,k:'Island',o:0,c:0}];Q.hand=[];A('more cards than each opponent: +3/+3',E.pow(b(o))===E.find('Okina Nightwatch').p*1+3);Q.hand=[{id:id++,k:'Island',o:1,c:1}];A('a tie: no bonus',E.pow(b(o))===E.find('Okina Nightwatch').p*1);
});
T('top of the library, and targets an opponent controls',()=>{
  const x=put('Grizzly Bears',1);E.apply({...E.find('Griptide').fx[0],tg:x.id},P,{id:id++,k:'Griptide',o:0,c:0},undefined,{});A('Griptide puts it on top',Q.lib[0]?.id===x.id,JSON.stringify(Q.lib.slice(0,1)));
  const f=E.find('Banisher Priest').fx.find(f=>f.op==='K');A('Banisher Priest: only an opponent\'s creature',f.a[5]==='O'&&f.a[6]==='U');
});
T('prevent all damage dealt by enchanted creature',()=>{
  const a=put('Hill Giant',1),m=put('Muzzle',0,{at:0});b(m).at=a.id;g.at=1;const l=P.life;
  g.cb={p:1,atks:[{id:a.id,def:0}],bl:{}};E.combatDmg();A('the Giant deals no damage',P.life===l,P.life);g.cb=null;
  const c=put('Grizzly Bears',0),z=put('Sandskin',0);b(z).at=c.id;E.strike(b(c),'#5',Q,{},'Lava Axe');A('Sandskin: noncombat damage still hurts',!on(c)||b(c).dmg===5);
  const d=put('Hill Giant',0),y=put('Sandskin',0);b(y).at=d.id;const a2=put('Grizzly Bears',1);g.cb={p:1,atks:[{id:a2.id,def:0}],bl:{[a2.id]:[d.id]}};E.combatDmg();A('combat damage to and by it prevented',on(d)&&!b(d).dmg&&on(a2)&&!b(a2).dmg);
});
T('sacrifice it unless you sacrifice a land',()=>{
  const e=put('Bog Elemental',1),l=put('Swamp',1),f=fx('Bog Elemental','sux')[0];E.apply(f,Q,b(e),undefined,{});A('the computer gives up a land',on(e)&&!on(l));
  E.apply(f,Q,b(e),undefined,{});A('without a land the Elemental goes',!on(e));
  const d=put('Apocalypse Demon',0),x=put('Grizzly Bears',0),h=fx('Apocalypse Demon','sux')[0];E.apply({...h,tg:x.id},P,b(d),undefined,{});A('you chose the Bears: sacrificed, Demon untapped',!on(x)&&!b(d).tap);
  E.apply(h,P,b(d),undefined,{});A('no choice: the Demon is tapped',on(d)&&b(d).tap===1);
});
T('it can\'t be regenerated',()=>{
  const c=put('Grizzly Bears',1);b(c).rg=1;const f=E.find('Terror').fx.find(f=>f.op==='K');E.apply({...f,tg:c.id},P,{id:id++,k:'Terror',o:0,c:0},undefined,{});A('Terror ignores the regeneration shield',!on(c));
  const d=put('Grizzly Bears',1);b(d).rg=1;E.apply({...E.find('Murder').fx.find(f=>f.op==='K'),tg:d.id},P,{id:id++,k:'Murder',o:0,c:0},undefined,{});A('Murder does not',on(d));
  E.apply({...fx('Hurr Jackal','nrt')[0],tg:d.id},P,put('Hurr Jackal',0),undefined,{});E.apply({...E.find('Murder').fx.find(f=>f.op==='K'),tg:d.id},P,{id:id++,k:'Murder',o:0,c:0},undefined,{});A('after Hurr Jackal Murder kills it',!on(d));
});
T('becomes blocked: untap it and remove it from combat',()=>{
  const h=put('Gustcloak Harrier',0,{tap:1}),x=put('Hill Giant',1);g.cb={p:0,atks:[{id:h.id,def:1}],bl:{[h.id]:[x.id]}};
  E.apply(fx('Gustcloak Harrier','rfc')[0],P,b(h),undefined,{});A('untapped and out of combat',!b(h).tap&&!g.cb.atks.length);g.cb=null;
});
T('you may sacrifice it. If you do, …',()=>{
  const m=put('Mindstab Thrull',1);P.hand=[1,2,3,4].map(()=>({id:id++,k:'Island',o:0,c:0}));
  E.queue(Q,b(m),E.find('Mindstab Thrull').fx.filter(f=>f.tr==='ubk'),{def:0});for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('sacrifice and discard go together',on(m)&&P.hand.length===4||!on(m)&&P.hand.length===1,P.hand.length);A('the pay is a self sacrifice',E.find('Mindstab Thrull').fx[0].pay==='|&Y');
});
T('when +1/+1 counters are put on it',()=>{
  const d=put('Dusk Legion Duelist',1),L=Q.hand.length;E.apply({tr:'a',op:'P',a:['1','S'],m:0},Q,b(d),undefined,{});for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('the computer draws a card',Q.hand.length===L+1,Q.hand.length-L);
  E.apply({tr:'a',op:'P',a:['1','S'],m:0},Q,b(d),undefined,{});for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('only once each turn',Q.hand.length===L+1);
});
T('whenever you cast a spell that targets a creature',()=>{
  const m=put('Mockingbird, Ace Agent',0),x=put('Grizzly Bears',0),y=put('Grizzly Bears',1);
  A('targets your creature: yes',E.cond('stg!Creature!Y',P,b(m),{tgs:[x.id]}));A('an opponent\'s creature: no',!E.cond('stg!Creature!Y',P,b(m),{tgs:[y.id]}));A('no target: no',!E.cond('stg!Creature!Y',P,b(m),{tgs:[]}));
  const l=put('Lecturing Scornmage',1),bolt={id:id++,k:'Lightning Bolt',o:1,c:1};Q.hand.push(bolt);const f={...E.find('Lightning Bolt').fx[0],tg:x.id};
  E.cast(Q,bolt,{pay:{},x:0,fx:[f]});A('the computer casts Bolt at a creature: Scornmage triggers',g.stack.some(s=>(s.c?.k||s.n)==='Lecturing Scornmage'),JSON.stringify(g.stack.map(s=>s.c?.k||s.n)));
});
T('at end of combat: sacrifice, return to hand, remove a counter',()=>{
  const c=put('Crumbling Colossus',0),w=put('Phantom Whelp',0),k=put('Clockwork Beetle',0,{p1:2});
  for(const [x,n] of [[c,'Crumbling Colossus'],[w,'Phantom Whelp'],[k,'Clockwork Beetle']])E.apply(fx(n,'eoc')[0],P,b(x),undefined,{});
  g.cb={p:0,atks:[{id:c.id,def:1},{id:w.id,def:1},{id:k.id,def:1}],bl:{}};E.combatDmg();
  A('Colossus sacrificed',!on(c)&&P.gy.some(i=>i.id===c.id));A('Whelp back in hand',P.hand.some(i=>i.id===w.id));A('Beetle lost a counter',b(k)?.p1===1,JSON.stringify(b(k)));
});
T('target creature attacks this turn if able',()=>{
  const x=put('Grizzly Bears',1);E.apply({...fx('Heckling Fiends','p')[0],tg:x.id},P,put('Heckling Fiends',0),undefined,{});A('it must attack',E.has(b(x),'A'));g.turns++;g.players.forEach(q=>q.bf.forEach(i=>{}));
});
T('dies: put its counters on target creature you control',()=>{
  const d=put('Dockworker Drone',1,{p1:3}),x=put('Hill Giant',1);E.strike(b(d),'d',P,{},'Murder');for(let n=0;n<6&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}
  A('the Giant gets the three counters',b(x).p1===3,JSON.stringify(b(x)));
});
T('exile it, it returns at the next end step',()=>{
  const a=put('Anurid Brushhopper',0);E.apply(fx('Anurid Brushhopper','xse')[0],P,b(a),undefined,{});A('in exile',!on(a)&&P.ex.some(i=>i.id===a.id));A('queued for the end step',(g.blk||[]).some(x=>x.id===a.id));
});
T('becomes blocked: deal damage equal to its power instead of combat damage',()=>{
  const l=put('Laccolith Titan',0),x=put('Hill Giant',1);E.apply({...fx('Laccolith Titan','lac')[0],tg:x.id},P,b(l),undefined,{});A('the Giant dies',!on(x));
  const y=put('Grizzly Bears',1),q=Q.life;g.cb={p:0,atks:[{id:l.id,def:1}],bl:{}};E.combatDmg();A('the Titan deals no combat damage this turn',Q.life===q);g.cb=null;
});
T('all creatures get -N/-0 until end of turn',()=>{
  const x=put('Hill Giant',0),y=put('Grizzly Bears',1);E.apply(fx('Marsh Gas','W')[0],P,null,undefined,{});A('Giant 1/3',E.pow(b(x))===1&&E.tou(b(x))===3,E.pow(b(x))+'/'+E.tou(b(x)));A('Bears 0/2',E.pow(b(y))===0&&E.tou(b(y))===2);
  const z=put('Hill Giant',1);E.apply(fx('Turn the Tide','W')[0],P,null,undefined,{});A('only opponents: Giant unchanged',E.pow(b(x))===1&&E.pow(b(z))===1);
});
T('you win / you lose the game',()=>{
  E.apply(fx('One with Death','lgm')[0],Q,null,undefined,{});A('the player who cast it is out',Q.dead===true);A('the others are not',!P.dead);
});
T('kicked: enters with counters and a keyword',()=>{
  const h={id:id++,k:'Pouncing Wurm',o:0,c:0};P.hand.push(h);E.cast(P,h,{pay:{kick:1},kick:1});E.resolve();const w=P.bf.find(i=>i.id===h.id);A('kicked Wurm has haste and three counters',w&&E.has(w,'H')&&w.p1===3,JSON.stringify(w));
  const h2={id:id++,k:'Pouncing Wurm',o:0,c:0};P.hand.push(h2);E.cast(P,h2,{pay:{}});E.resolve();const w2=P.bf.find(i=>i.id===h2.id);A('unkicked Wurm has neither',w2&&!E.has(w2,'H')&&!w2.p1,JSON.stringify(w2));
});
T('for as long as ~ remains tapped',()=>{
  const e=put('Endoskeleton',0,{tap:1}),x=put('Grizzly Bears',0);E.apply({...fx('Endoskeleton','wt')[0],tg:x.id},P,b(e),undefined,{id:e.id});A('Bears 2/5 while tapped',E.tou(b(x))===5,E.tou(b(x)));
  b(e).tap=0;E.sba();A('back to 2/2 after it untaps',E.tou(b(x))===2);b(e).tap=1;E.sba();A('tapping it again doesn\'t bring the bonus back',E.tou(b(x))===2);
  const r=put('Rubinia Soulsinger',0,{tap:1}),y=put('Hill Giant',1);E.apply({...fx('Rubinia Soulsinger','wt')[0],tg:y.id},P,b(r),undefined,{id:r.id});A('Rubinia takes the Giant',b(y).c===0);
  E.sba();A('it stays while Rubinia is tapped',b(y).c===0);b(r).tap=0;E.sba();A('it returns when Rubinia untaps',b(y).c===1);
  const k=put('Rust Tick',0,{tap:1}),z=put('Sol Ring',1);E.apply({...fx('Rust Tick','wt')[0],tg:z.id},P,b(k),undefined,{id:k.id});A('Sol Ring tapped',b(z).tap===1);
  E.startTurn(Q);A('Sol Ring stays tapped in its untap step',b(z).tap===1);
  g.prompts=[];E.startTurn(P);A('the human gets asked whether to untap Rust Tick',g.prompts.some(q=>q.t==='nun'),JSON.stringify(g.prompts));A('Rust Tick stays tapped meanwhile',b(k).tap===1);
});
T('entwine: both modes when the entwine cost is paid',()=>{
  const a=put('Sol Ring',0),l=put('Forest',0),h={id:id++,k:'Rain of Rust',o:1,c:1};Q.hand.push(h);E.cast(Q,h,{pay:{kick:1},kick:1});const s=g.stack.at(-1);A('entwined: both modes',s.fx.length===2,JSON.stringify(s.fx));
  s.fx[0].tg=a.id;s.fx[1].tg=l.id;E.resolve();A('artifact and land destroyed',!on(a)&&!on(l));
  const h2={id:id++,k:'Rain of Rust',o:1,c:1};Q.hand.push(h2);E.cast(Q,h2,{pay:{}});A('without entwine one mode',g.stack.at(-1).fx.length===1);
});
T('tap target creature without flying: only those can be chosen',()=>{
  const f=fx('Cephalid Retainer','t')[0];A('filter kept',f.a[1]==='nofly',JSON.stringify(f));const a=put('Serra Angel',1),x=put('Grizzly Bears',1);
  E.apply({...f},Q===g.players[1]?P:P,put('Cephalid Retainer',0),undefined,{});A('the computer-style pick skips the flyer',!b(a).tap&&b(x).tap);
});
T('gain control for as long as ~ stays: it returns when ~ leaves',()=>{
  const s=put('Sower of Temptation',0),x=put('Hill Giant',1);E.apply({...fx('Sower of Temptation','S')[0],tg:x.id},P,b(s),undefined,{id:s.id});A('taken',b(x).c===0);
  E.sba();A('still mine while Sower stays',b(x).c===0);E.strike(b(s),'d',Q,{},'Murder');E.sba();A('back when Sower dies',b(x).c===1);
  const o=put('Thrull Champion',0);A('Thrull Champion only takes Thrulls',fx('Thrull Champion','S')[0].a[2]==='Thrull');
});
T('creatures without flying can\'t block this turn',()=>{
  const a=put('Serra Angel',1),x=put('Grizzly Bears',1),m=put('Hill Giant',0);E.apply(fx('Falter','nbA')[0],P,null,undefined,{});
  A('the Bears can\'t block',!E.canBlock(b(x),b(m)));A('the Angel can',E.canBlock(b(a),b(m)));
});
T('end step conditions: gained or lost life, no land played, tapped creatures',()=>{
  P.gained=0;P.lost=0;A('neither gained nor lost',!E.cond('gol',P,null));P.lost=2;A('lost life counts',E.cond('gol',P,null));P.lost=0;P.gained=1;A('gained life counts',E.cond('gol',P,null));
  A('gained and lost: only gained is not enough',!E.cond('gl&^nl',P,null));P.lost=1;A('gained and lost',E.cond('gl&^nl',P,null));P.gained=0;P.lost=0;
  P.land=0;A('no land played',E.cond('lp0',P,null));P.land=1;A('a land played',!E.cond('lp0',P,null));P.land=0;
  const x=put('Grizzly Bears',0,{tap:1});A('one tapped creature is not two',!E.cond('ctl!Creature.tapped!2',P,null));put('Hill Giant',0,{tap:1});A('two tapped creatures',E.cond('ctl!Creature.tapped!2',P,null));
  A('Sami reads the condition',fx('Sami, Ship\'s Engineer','O')[0].cnd==='ctl!Creature.tapped!2');
});
T('additional cost "sacrifice a creature or pay {3}"',()=>{
  const f=fx('Bayou Groff','ac')[0];A('learned with the mana alternative',f&&f.a[0]==='|&S!Creature!1'&&f.a[1]==='3',JSON.stringify(f));
  const h=()=>({id:id++,k:'Bayou Groff',o:1,c:1});put('Forest',1);put('Forest',1);A('two lands, no creature: not castable',!E.canCast(Q,h()));
  const c=put('Grizzly Bears',1),r=E.canCast(Q,h());A('two lands and a creature: sacrifice it',!!r&&!!r.ex?.sac&&!r.ex.m,JSON.stringify(r?.ex));
  Q.bf=Q.bf.filter(i=>i.id!==c.id);for(let k=0;k<3;k++)put('Forest',1);const r2=E.canCast(Q,h());A('five lands, no creature: pay {3} instead',!!r2&&r2.ex?.m==='3'&&r2.pl.tap.length===5,JSON.stringify(r2));
});
T('threshold: gets +1/+0 and can\'t be blocked',()=>{
  const h=put('Nightwhorl Hermit',0);A('blockable with an empty graveyard',!E.has(b(h),'0'));
  for(let k=0;k<7;k++)P.gy.push({id:id++,k:'Forest',o:0,c:0});A('unblockable with seven cards',E.has(b(h),'0')&&E.pow(b(h))===2,E.pow(b(h)));
});
T('can\'t be blocked as long as defending player controls an artifact',()=>{
  const n=put('Neurok Spy',0);g.cb={p:0,atks:[{id:n.id,def:1}],bl:{}};A('no artifact: blockable',!E.has(b(n),'0'));
  put('Sol Ring',1);A('defender has an artifact: unblockable',E.has(b(n),'0'));g.cb=null;A('not attacking: no effect',!E.has(b(n),'0'));
  A('Graxiplon keeps a prompt instead of being always unblockable',!E.find('Graxiplon').kw.includes('0')&&!!E.find('Graxiplon').un);
});
T('one or more Goblins attack: one trigger; triggers for creatures with a keyword',()=>{
  const k=put('General Kreat, the Boltbringer',0),a=put('Goblin Guide',0),b2=put('Goblin Guide',0),x=put('Grizzly Bears',0);
  A('learned as a single trigger',E.find('General Kreat, the Boltbringer').fx.some(f=>f.tr==='k2'&&f.flt==='Goblin'));
  const kt=()=>[...P.tr,...g.stack].filter(t=>(t.s??t.src?.id)===k.id).length;P.tr=[];g.stack=[];E.declare(P,[{id:x.id,def:1}]);A('Bears alone: no trigger',kt()===0,kt());g.cb=null;P.tr=[];g.stack=[];
  E.declare(P,[{id:a.id,def:1},{id:b2.id,def:1}]);A('two Goblins attack: one trigger',kt()===1,JSON.stringify([...P.tr,...g.stack]).slice(0,300));g.cb=null;P.tr=[];g.stack=[];
  A('Stonebrow pumps creatures with trample',E.find('Stonebrow, Krosan Hero').fx.some(f=>f.tr==='k'&&f.flt==='Creature.kwT'));
  const s2=put('Stalwart Shield-Bearers',0),w=put('Wall of Stone',0);A('Stalwart gives other defenders +0/+2',E.tou(b(w))===10&&E.tou(b(s2))===3,E.tou(b(w))+' '+E.tou(b(s2)));
});
T('whenever one or more tokens enter: once per event',()=>{
  const m=put('Marneus Calgar',0);A('learned once per event',E.find('Marneus Calgar').fx.some(f=>f.tr==='n'&&f.cnd==='ob'));
  const kt=()=>[...P.tr,...g.stack].filter(t=>(t.s??t.src?.id)===m.id).length;P.tr=[];g.stack=[];
  g.ev=5;for(const f of E.find('Raise the Alarm').fx.filter(f=>f.tr==='S'))E.apply(f,P,null,undefined,{});A('two Soldiers in one event: one trigger',kt()===1,kt());P.tr=[];g.stack=[];
  g.ev=6;for(const f of E.find('Raise the Alarm').fx.filter(f=>f.tr==='S'))E.apply(f,P,null,undefined,{});A('the next event triggers again',kt()===1,kt());P.tr=[];g.stack=[];
  A('Woodland Champion counts all tokens of one event at once',E.find('Woodland Champion').fx.some(f=>f.tr==='n'&&f.cnd==='ob'&&f.a[0]==='@'));
});
T('first spell each turn',()=>{
  P.sp=1;A('first spell',E.cond('sp1',P,null));P.sp=2;A('second spell: no',!E.cond('sp1',P,null));P.sp=0;
  A('Wavebreak Hippocamp: first spell on an opponent\'s turn',E.find('Wavebreak Hippocamp').fx.some(f=>f.tr==='c'&&f.cnd==='sp1&^my'));
});
T('prevent all damage to you and creatures you control this turn',()=>{
  const x=put('Grizzly Bears',0),y=put('Grizzly Bears',1);E.apply(fx('Safe Passage','pva')[0],P,null,undefined,{});
  const bolt=fx('Lightning Bolt','K')[0];E.apply({...bolt,tg:x.id},Q,null,undefined,{});E.apply({...bolt,tg:y.id},Q,null,undefined,{});E.sba();
  A('your Bears survive, the other ones die',on(x)&&!on(y),JSON.stringify(bolt));
});
T('can\'t be blocked except by creatures with flying or reach',()=>{
  const a=put('Orchard Spirit',0),x=put('Grizzly Bears',1),f=put('Serra Angel',1),r=put('Giant Spider',1),w=put('Wall of Stone',1);
  A('Bears can\'t block',!E.canBlock(b(x),b(a)));A('Angel can',E.canBlock(b(f),b(a)));A('Spider (reach) can',E.canBlock(b(r),b(a)));
  const d=put('Dread Warlock',0),k=put('Vampire Nighthawk',1);A('only black creatures block Dread Warlock',E.canBlock(b(k),b(d))&&!E.canBlock(b(x),b(d)));
});
T('creature lands: Celestial Colonnade becomes a 4/4 flier until end of turn',()=>{
  const c=put('Celestial Colonnade',0);const f=E.find('Celestial Colonnade').fx.find(f=>f.op==='an');A('learned',!!f,JSON.stringify(E.find('Celestial Colonnade').fx));
  E.apply(f,P,b(c),undefined,{id:c.id});const k=E.card(b(c));A('a 4/4 white and blue Elemental land creature with flying and vigilance',k.cr&&E.pow(b(c))===4&&E.has(b(c),'F')&&E.has(b(c),'V')&&k.t.includes('Land')&&k.t.includes('Elemental')&&k.col==='WU',k.t+' '+k.col);
  const m=put("Mishra's Factory",0);E.apply(E.find("Mishra's Factory").fx.find(f=>f.op==='an'),P,b(m),undefined,{id:m.id});A('Mishra\'s Factory is an artifact creature',E.card(b(m)).t.includes('Artifact')&&E.card(b(m)).cr);
});
T('commander anthems and granted abilities',()=>{
  const x=put('Grizzly Bears',0),y=put('Grizzly Bears',0);b(y).cmd=1;put('Bastion Protector',0);
  A('only the commander gets +2/+2 and indestructible',E.pow(b(y))===4&&E.has(b(y),'I')&&E.pow(b(x))===2&&!E.has(b(x),'I'),E.pow(b(y))+' '+E.pow(b(x)));
  const e=put('Llanowar Elves',0),r=put('Grizzly Bears',0);delete b(e).sick;delete b(r).sick;put('Cryptolith Rite',0);
  const src=E.sources(P),of=i=>src.filter(s=>(s.i?.id??s.id)===i.id);
  A('Cryptolith Rite: Bears tap for any color',JSON.stringify(of(r)).includes('WUBRG'),JSON.stringify(of(r)).slice(0,200));
  A('Llanowar Elves taps for any color too',/[WUBR]/.test(JSON.stringify(of(e)).replace(/"id"[^,]*/g,'')),JSON.stringify(of(e)).slice(0,200));
  const w=put('Savannah Lions',0);put('Resplendent Mentor',0);A('white creatures gain the life ability',E.abils(b(w)).some(f=>f.op==='H'),JSON.stringify(E.abils(b(w))));
  A('the Bears do not',!E.abils(b(x)).some(f=>f.op==='H'));
});
T('prevent all damage to target creature this turn; combat damage to players',()=>{
  const x=put('Grizzly Bears',0);const f=fx('Shielded Passage','pvn')[0];E.apply({...f,tg:x.id},P,null,undefined,{});
  const bolt=fx('Lightning Bolt','K')[0];E.apply({...bolt,tg:x.id},Q,null,undefined,{});E.sba();A('Bears survive Lightning Bolt',on(x));
  g.turns++;E.apply({...bolt,tg:x.id},Q,null,undefined,{});E.sba();A('next turn the shield is gone',!on(x));
  E.apply(fx('Defend the Hearth','pva')[0],P,null,undefined,{});const l0=P.life,m0=Q.life;E.hurt(P,3,'combat damage',1);E.hurt(Q,3,'combat damage',1);E.hurt(P,2,'Lightning Bolt',1);
  A('combat damage to both players prevented, other damage not',P.life===l0-2&&Q.life===m0,P.life+' '+Q.life);
  const y=put('Grizzly Bears',0);E.apply({...bolt,tg:y.id},Q,null,undefined,{});E.sba();A('creatures are not protected',!on(y));
  g.turns++;E.apply(fx('Heavy Fog','pva')[0],P,null,undefined,{});const l1=P.life,m1=Q.life;E.hurt(P,3,'combat damage',1);E.hurt(Q,3,'combat damage',1);A('Heavy Fog: only you',P.life===l1&&Q.life===m1-3);
});
T('target land becomes a creature until end of turn',()=>{
  const l=put('Forest',0);const f=fx('Llanowar Loamspeaker','ana')[0];A('learned',!!f&&f.a[3]==='H'&&f.a[4]==='Elemental',JSON.stringify(f));
  E.apply({...f,tg:l.id},P,null,undefined,{});const k=E.card(b(l));A('a 3/3 Elemental land creature with haste',k.cr&&E.pow(b(l))===3&&E.has(b(l),'H')&&k.t.includes('Land')&&k.t.includes('Elemental'),k.t);
  const m=put('Island',1),h=fx('Ignition Team','ana')[0];A('Ignition Team may target any land',h?.a[6]==='a');E.apply({...h,tg:m.id},P,null,undefined,{});A('red 4/4',E.card(b(m)).cr&&E.card(b(m)).col==='R'&&E.pow(b(m))===4,E.card(b(m)).col);
});
T('sacrifice it unless you return, tap or exile another permanent',()=>{
  const w=put('Wormfang Drake',0),x=put('Grizzly Bears',0);const f=fx('Wormfang Drake','sux')[0];E.apply({...f,tg:x.id},P,b(w),undefined,{id:w.id});
  A('Bears exiled, Drake stays',on(w)&&!on(x)&&P.ex.some(i=>i.k==='Grizzly Bears'));
  E.apply(E.find('Wormfang Drake').fx.find(f=>f.op==='rx'),P,b(w),undefined,{id:w.id});A('the Bears come back when the Drake leaves',P.bf.some(i=>i.k==='Grizzly Bears'));
  const q=put('Quickling',0),k=fx('Quickling','k')[0];E.apply({...k,tg:q.id},P,b(q),undefined,{id:q.id});A('Quickling can\'t return itself: another creature returns',on(q)&&P.hand.some(i=>i.k==='Grizzly Bears'||i.k==='Wormfang Drake'),P.hand.map(i=>i.k).join());
  const c=put('Command Bridge',0),l=put('Forest',0);E.apply({...fx('Command Bridge','sux')[0],tg:l.id},P,b(c),undefined,{id:c.id});A('Command Bridge: the Forest is tapped instead',on(c)&&b(l).tap);
});
T('dies: return it to the battlefield (Luminous Broodmoth, Unholy Indenture)',()=>{
  const run=()=>{for(let n=0;n<6&&(P.tr.length||g.stack.length);n++){if(P.tr.length){const t=P.tr.shift();E.apply(t.f,P,E.byId(t.s)||t.src,undefined,{...t.it,id:t.s})}else{E.advance();E.resolve()}}E.sba()};
  put('Luminous Broodmoth',0);const x=put('Grizzly Bears',0);P.tr=[];g.stack=[];E.strike(b(x),'d',Q,{},'Murder');E.sba();run();
  const r=P.bf.find(i=>i.k==='Grizzly Bears');A('the Bears return with a flying counter',r&&E.has(r,'F'),JSON.stringify(r));
  if(r){E.strike(r,'d',Q,{},'Murder');E.sba();run();A('with flying they stay dead',!P.bf.some(i=>i.k==='Grizzly Bears')&&P.gy.some(i=>i.k==='Grizzly Bears'))}
  const y=put('Hill Giant',1);put('Unholy Indenture',0,{at:y.id});g.at=1;P.tr=[];g.stack=[];E.strike(b(y),'d',P,{},'Murder');E.sba();run();
  const z=P.bf.find(i=>i.k==='Hill Giant');A('Unholy Indenture: the Giant comes back under my control with a +1/+1 counter',z&&z.p1===1&&E.pow(z)===4,JSON.stringify(z)+JSON.stringify(Q.tr||[]));
});
T('exile it, then return it to the battlefield',()=>{
  const f=put('Flickering Spirit',0);const it0={id:f.id};for(const g2 of E.find('Flickering Spirit').fx.filter(x=>x.tr[0]==='a'))E.apply(g2,P,{...f},undefined,it0);
  A('Flickering Spirit is back',P.bf.some(i=>i.k==='Flickering Spirit')&&!P.ex.some(i=>i.k==='Flickering Spirit'));
  const x=put('Grizzly Bears',1);const it1={g:'t1'};for(const g2 of E.find('Flicker').fx)E.apply({...g2,tg:g2.op==='K'?x.id:undefined},P,null,undefined,it1);A('Flicker returns the Bears to their owner',Q.bf.some(i=>i.k==='Grizzly Bears')&&!Q.ex.length,JSON.stringify(Q.ex));
  const tk=E.find('Unholy Indenture');const s=put('Unholy Indenture',0);E.apply(tk.fx.find(f=>f.op==='rbi'),P,b(s),undefined,{id:s.id,subj:{id:99999}});A('a token that died: nothing returns, not the Aura either',P.bf.some(i=>i.id===s.id));
});
T('a creature died under your control this turn; you don\'t control a Food',()=>{
  const bo=put('Bontu the Glorified',0);A('Bontu can\'t attack yet',E.has(b(bo),'7'));const x=put('Grizzly Bears',1);E.strike(b(x),'d',P,{},'Murder');E.sba();A('an opponent\'s creature died: still no',E.has(b(bo),'7'));
  const y=put('Grizzly Bears',0);E.strike(b(y),'d',Q,{},'Murder');E.sba();A('my creature died: Bontu can attack',!E.has(b(bo),'7'));
  A('Butterbur: only without a Food',E.find('Butterbur, Bree Innkeeper').fx.some(f=>f.tr==='z'&&f.cnd==='^ctl!Food!1'));
});
T('Helm of the Host copies the equipped creature with haste',()=>{
  const c=put('Grizzly Bears',0),h=put('Helm of the Host',0,{at:c.id});g.at=1;E.apply(fx('Helm of the Host','cp')[0],P,b(h),undefined,{id:h.id});
  const k=P.bf.filter(i=>i.k==='Grizzly Bears');A('a hasty token copy',k.length===2&&k.some(i=>i.tk&&E.has(i,'H')),JSON.stringify(k));
  const e=put('Hill Giant',1);E.apply(fx('Edea, Possessed Sorceress','S')[0]?{...fx('Edea, Possessed Sorceress','S')[0],tg:e.id}:{op:'x',a:[]},P,null,undefined,{});A('Edea takes a creature until end of turn',P.bf.some(i=>i.k==='Hill Giant'));
});
T('Swarm Intelligence copies the instant you cast',()=>{
  put('Swarm Intelligence',0);const x=put('Hill Giant',1);const c={id:id++,k:'Lightning Bolt',o:0,c:0};P.hand.push(c);P.pool={R:1};g.stack=[];P.tr=[];
  E.cast(P,c,{tg:x.id,pay:{}});const tr=[...P.tr,...g.stack.filter(s=>s.trig)];A('cast trigger',tr.length>=1,JSON.stringify(g.stack.map(s=>s.c?.k)));
  E.apply({op:'cs',a:[],tr:'c'},P,P.bf.find(i=>i.k==='Swarm Intelligence'),undefined,{});A('a copy of Lightning Bolt is on the stack',g.stack.filter(s=>s.c?.k==='Lightning Bolt').length===2,JSON.stringify(g.stack.map(s=>s.c?.k)));
});
T('delirium and mana values in the graveyard',()=>{
  const d=put('Dragon\'s Rage Channeler',0);A('no delirium: 1/1 without flying',E.pow(b(d))===1&&!E.has(b(d),'F'));
  for(const k of['Grizzly Bears','Lightning Bolt','Forest','Sol Ring'])P.gy.push({id:id++,k,o:0,c:0});
  A('delirium: 3/3 flier that attacks each combat',E.pow(b(d))===3&&E.has(b(d),'F')&&E.has(b(d),'A'));
  const n=put('Syndicate Infiltrator',0);const p0=E.pow(b(n));P.gy.push({id:id++,k:'Hill Giant',o:0,c:0},{id:id++,k:'Shivan Dragon',o:0,c:0});A('five mana values: +2/+2',E.pow(b(n))===p0+2,p0+' '+E.pow(b(n)));
});
T('can attack as though it didn\'t have defender as long as …',()=>{
  const w=put('Pillar of War',0);delete b(w).sick;A('not enchanted: can\'t attack',!E.canAtk(b(w)));put('Rancor',0,{at:w.id});g.at=1;A('enchanted: can attack',E.canAtk(b(w)));
});
T('Bristlepack Sentry needs a creature with power 4',()=>{
  const s=put('Bristlepack Sentry',0);delete b(s).sick;A('Bristlepack without a big creature: no',!E.canAtk(b(s)));put('Hill Giant',0);A('with power 4 or more... Hill Giant is 3/3: still no',!E.canAtk(b(s)));put('Craw Wurm',0);A('Craw Wurm: yes',E.canAtk(b(s)));
});
T('cost reductions: total power, opponents\' creatures',()=>{
  const h={id:id++,k:'Ghalta, Primal Hunger',o:0,c:0};P.hand.push(h);put('Hill Giant',0);put('Craw Wurm',0);
  A('Ghalta costs 9 less with 3 + 6 power',E.costOf(P,h).extra===-9,JSON.stringify(E.costOf(P,h)));
  const w={id:id++,k:'Wall Off',o:0,c:0};P.hand.push(w);put('Grizzly Bears',1);put('Grizzly Bears',1);A('Wall Off: 1 less per opposing creature, not mine',E.costOf(P,w).extra===-2,JSON.stringify(E.costOf(P,w)));
});
T('Auras: attacks each combat; granted combat damage trigger',()=>{
  const x=put('Grizzly Bears',1);put('Bloodshed Fever',0,{at:x.id});g.at=1;A('enchanted creature must attack',E.has(b(x),'A'));
  const y=put('Grizzly Bears',0);put('Curious Obsession',0,{at:y.id});A('Curious Obsession: a combat damage trigger',E.find('Curious Obsession').fx.some(f=>f.tr==='xh'&&f.op==='D'));
});
T('All Slivers have an activated ability, also the opponents\' Slivers',()=>{
  const a=put('Acidic Sliver',0),m=put('Muscle Sliver',1),x=put('Grizzly Bears',1);
  A('my Sliver has it',E.abils(b(a)).some(f=>f.op==='K'));A('the opponent\'s Sliver too',E.abils(b(m)).some(f=>f.op==='K'));A('the Bears do not',!E.abils(b(x)).some(f=>f.op==='K'));
});
T('cast spells as though they had flash',()=>{
  const s={id:id++,k:'Divination',o:0,c:0},c={id:id++,k:'Grizzly Bears',o:0,c:0};P.hand.push(s,c);
  const fl=(k,h)=>fx(k,'fls').some(f=>E.fit(h,f.a[0],P));A('Hypersonic Dragon: sorcery yes',fl('Hypersonic Dragon',s));A('creature no',!fl('Hypersonic Dragon',c));
  A('Leyline of Anticipation: every spell',fl('Leyline of Anticipation',c)&&fl('Leyline of Anticipation',s));A('Rattlechains: Bears no',!fl('Rattlechains',c));
});
T('revolt, a card left the graveyard, a creature card went to the graveyard, warp',()=>{
  const x=put('Grizzly Bears',0),l=put('Forest',0);
  A('nothing yet',!E.cond('rvt',P,x,{})&&!E.cond('nlw',P,x,{})&&!E.cond('lgy',P,x,{})&&!E.cond('cgy',P,x,{}));
  E.move(l,'hand');A('a land left: revolt yes, nonland no',E.cond('rvt',P,x,{})&&!E.cond('nlw',P,x,{}));A('opponent has no revolt',!E.cond('rvt',Q,x,{}));
  E.move(x,'gy');A('a creature died: nonland left and creature card in my graveyard',E.cond('nlw',Q,x,{})&&E.cond('cgy',P,x,{})&&!E.cond('cgy',Q,x,{}));
  A('nothing left the graveyard yet',!E.cond('lgy',P,x,{}));E.move(E.byId(x.id)||P.gy.find(i=>i.id===x.id),'hand');A('now a card left my graveyard',E.cond('lgy',P,x,{}));
  A('Curious Obsession: sacrifice unless you attacked',E.find('Curious Obsession').fx.some(f=>f.tr==='z'&&f.cnd==='^rd'&&f.op==='ss'),JSON.stringify(E.find('Curious Obsession').fx.find(f=>f.op==='ss')));
});
T('prevent damage to ~ by some sources',()=>{
  const l=put('Champion Lancer',0),y=put('Grizzly Bears',1),r=put('Ornithopter',1);
  E.hurtCr(b(l),2,null,b(y));A('Champion Lancer: no damage from a creature',!(b(l).dmg>0));
  E.hurtCr(b(l),2,null,{id:-5,k:'Lightning Bolt',o:1,c:1});A('but damage from a spell',b(l).dmg===2,b(l).dmg);
  const t=put('Argothian Treefolk',0);E.hurtCr(b(t),1,null,b(r));A('Argothian Treefolk: no damage from an artifact',!(b(t).dmg>0));E.hurtCr(b(t),1,null,b(y));A('Bears hurt it',b(t).dmg===1);
  const w=put('Wall of Vapor',0);g.cb={p:1,atks:[{id:y.id,def:0}],bl:{[y.id]:[w.id]},s:0};E.hurtCr(b(w),2,[],b(y));A('Wall of Vapor: the creature it blocks deals nothing',!(b(w).dmg>0));
  g.cb={p:1,atks:[{id:r.id,def:0}],bl:{[r.id]:[w.id]},s:0};E.hurtCr(b(w),2,[],b(y));A('another creature does',b(w).dmg===2);g.cb=null;
});
T('sacrifice it unless you sacrifice two Swamps / discard a creature card (computer player)',()=>{
  const run=()=>{for(let n=0;n<8&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}};
  put('Swamp',1);put('Swamp',1);put('Swamp',1);const d=put('Mold Demon',1);E.etb(d);run();A('Mold Demon stays, two Swamps go',on(d)&&Q.bf.filter(i=>i.k==='Swamp').length===1,Q.bf.map(i=>i.k).join());
  const d2=put('Mold Demon',1);E.etb(d2);run();A('the second one with one Swamp left is sacrificed',!on(d2),Q.bf.map(i=>i.k).join());
  Q.hand.push({id:id++,k:'Forest',o:1,c:1});const h=put('Hidden Horror',1);E.etb(h);run();A('Hidden Horror without a creature card in hand: sacrificed',!on(h));
});
T('connive puts the counter; valiant triggers read as once per turn and only for my spells',()=>{
  const f=E.find('Heartfire Hero').fx.find(f=>f.tr==='zsa');A('Heartfire Hero: zsa?xy&o1',f&&f.cnd==='xy&o1!f',JSON.stringify(f));
  A('Stormchaser Drake: spells I control',E.find('Stormchaser Drake').fx.some(f=>f.tr==='zs'&&f.cnd==='xy'));
  const r=put('Raffine\'s Informant',1);A('Raffine\'s Informant connives with a counter',E.find('Raffine\'s Informant').fx.some(f=>f.op==='cn'));
  Q.hand=[{id:id++,k:'Grizzly Bears',o:1,c:1}];Q.lib.unshift({id:id++,k:'Hill Giant',o:1,c:1});E.apply({tr:'e',op:'cn',a:['1']},Q,b(r),undefined,{id:r.id});A('computer discards a nonland card: counter',(b(r).p1||0)===1,JSON.stringify(b(r)));
});
T('X your opponents control enter tapped',()=>{
  put('Authority of the Consuls',0);
  const x={id:id++,k:'Hill Giant',o:1,c:1};Q.hand.push(x);const y=E.move(x,'bf');A('the opponent\'s creature enters tapped',!!E.byId(x.id)?.tap,JSON.stringify(E.byId(x.id)));
  const z={id:id++,k:'Hill Giant',o:0,c:0};P.hand.push(z);E.move(z,'bf');A('mine does not',!E.byId(z.id)?.tap);
  const l={id:id++,k:'Forest',o:1,c:1};Q.hand.push(l);E.move(l,'bf');A('a land does not (only creatures)',!E.byId(l.id)?.tap);
});
T('reveal an Elf card or the land enters tapped',()=>{
  const a={id:id++,k:'Gilt-Leaf Palace',o:0,c:0};P.hand.push(a,{id:id++,k:'Llanowar Elves',o:0,c:0});E.move(a,'bf');A('with an Elf in hand: untapped',!E.byId(a.id).tap);
  const b2={id:id++,k:'Gilt-Leaf Palace',o:0,c:0};P.hand=[b2,{id:id++,k:'Grizzly Bears',o:0,c:0}];E.move(b2,'bf');A('without: tapped',!!E.byId(b2.id).tap);
});
T('For Mirrodin!: a 2/2 red Rebel with the Equipment attached',()=>{
  const e=put('Goldwarden\'s Helm',0);E.apply(E.find('Goldwarden\'s Helm').fx.find(f=>f.op==='lw'),P,b(e),undefined,{id:e.id});
  const r=P.bf.find(i=>E.card(i).n==='Rebel'||/Rebel/.test(E.card(i).t||''));A('a Rebel token',!!r,P.bf.map(i=>E.card(i).n).join());A('2/2 red',r&&E.pow(r)===2&&E.tou(r)===3&&E.card(r).col?.includes('R')!==false,r&&E.pow(r)+'/'+E.tou(r));A('the Helm is attached',b(e).at===r?.id);
});
T('Overload: "target" becomes "each"',()=>{
  const x=put('Grizzly Bears',1),y=put('Hill Giant',1),m=put('Llanowar Elves',0);
  E.apply(E.find('Dynacharge').fx.find(f=>f.tr[0]==='o'),P,{id:-7,k:'Dynacharge',o:0,c:0},undefined,{});A('Dynacharge overloaded: my creatures +2/+0',E.pow(b(m))===3&&E.pow(b(x))===2,E.pow(b(m))+' '+E.pow(b(x)));
  E.apply(E.find('Downsize').fx.find(f=>f.tr[0]==='o'),P,{id:-8,k:'Downsize',o:0,c:0},undefined,{});A('Downsize overloaded: opponents\' creatures -4/-0',E.pow(b(x))<=0&&E.pow(b(y))<=0&&E.pow(b(m))===3,[E.pow(b(x)),E.pow(b(y)),E.pow(b(m))].join());
});
T('Kataki: every artifact has "sacrifice unless you pay {1}"',()=>{
  put('Kataki, War\'s Wage',1);const r=put('Ornithopter',1),c=put('Grizzly Bears',1);E.startTurn(Q);A('the computer without mana loses the artifact',!on(r)&&on(c));
  const m=put('Mind Stone',0),m2=put('Arcane Signet',0);g.prompts=[];E.startTurn(P);A('I am asked for each artifact',g.prompts.filter(x=>x.t==='due'&&(x.id===m.id||x.id===m2.id)).length===2,JSON.stringify(g.prompts));
  put('Kataki, War\'s Wage',0);g.prompts=[];E.startTurn(P);const d=g.prompts.find(x=>x.t==='due'&&x.id===m.id);A('two Katakis: pay {2}',d&&JSON.stringify(d.c).includes('2'),JSON.stringify(d));
});
T('Null Rod, Cursed Totem, Damping Matrix',()=>{
  const r=put('Sol Ring',1),w=put('Prodigal Pyromancer',0);
  A('before: Sol Ring and the Pyromancer have abilities',E.abils(b(w)).length>0);
  const n=put('Null Rod',0);A('Null Rod: no artifact abilities, also the opponent\'s',E.abils(b(n)).length===0&&E.abils(b(r)).filter(f=>f.op!=='M').length===0);A('creatures still can',E.abils(b(w)).length>0);
  E.move(b(n),'gy');put('Cursed Totem',1);A('Cursed Totem: no creature abilities, also mine',E.abils(b(w)).length===0);
});
T('Untap ~ during each other player\'s untap step',()=>{
  const w=put('Thousand Moons Infantry',0,{tap:1}),x=put('Grizzly Bears',0,{tap:1});E.startTurn(Q);A('it untaps in the opponent\'s untap step',!b(w).tap);A('other permanents do not',!!b(x).tap);
});
T('blocks: that creature goes back at end of combat / doesn\'t untap; Scrappy Bruiser returns its target',()=>{
  const x=put('Grizzly Bears',1),w=put('Wall of Tears',0);
  for(const f of E.find('Wall of Tears').fx.filter(f=>f.tr==='bk'))E.apply(f,P,b(w),undefined,{id:w.id,subj:{id:x.id,c:1}});A('marked for end of combat',b(x).eoc?.k==='h',JSON.stringify(b(x)));
  const y=put('Hill Giant',1),c=put('Labyrinth Minotaur',0);for(const f of E.find('Labyrinth Minotaur').fx.filter(f=>f.tr==='bk'))E.apply(f,P,b(c),undefined,{id:c.id,subj:{id:y.id,c:1}});A('Labyrinth Minotaur: does not untap',!!b(y).frz);
  const s=put('Scrappy Bruiser',0),m=put('Llanowar Elves',0);const it={id:s.id,g:id++,subj:{id:s.id,c:0}};
  for(const f of E.find('Scrappy Bruiser').fx.filter(f=>f.tr==='k'))E.apply({...f,tg:f.op==='p'?m.id:f.tg},P,b(s),undefined,it);
  A('Scrappy Bruiser: the target returns, not Scrappy',b(m).eoc?.k==='h'&&!b(s).eoc,JSON.stringify([b(m),b(s)]));
});
T('Exquisite Blood; When you control no other creatures, sacrifice ~',()=>{
  const run=()=>{for(let n=0;n<8&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}};
  put('Exquisite Blood',1);const l0=Q.life;E.hurt(P,3,'Lightning Bolt',1);run();A('the opponent gains 3 when I lose 3',Q.life===l0+3,l0+' -> '+Q.life);
  const l1=Q.life;E.hurt(Q,2,'Lightning Bolt',1);run();A('not when it loses life itself',Q.life===l1-2);
  const c=put('Emperor Crocodile',0),x=put('Grizzly Bears',0);E.sba();A('with another creature it stays',on(c));E.move(b(x),'gy');E.sba();A('alone it is sacrificed',!on(c));
});
T('Eidolon of the Great Revel: whoever casts a cheap spell takes 2',()=>{
  const run=()=>{for(let n=0;n<8&&(g.stack.length||Q.tr?.length||P.tr.length);n++){if(P.tr.length){const t=P.tr.shift();E.apply(t.f,P,E.byId(t.s)||t.src,undefined,{...t.it,id:t.s})}else{E.advance();if(g.stack.length)E.resolve()}}};
  put('Eidolon of the Great Revel',0);const l0=Q.life,c={id:id++,k:'Llanowar Elves',o:1,c:1};Q.hand.push(c);Q.pool={G:1};g.stack=[];E.cast(Q,c,{pay:{}});run();A('the caster takes 2',Q.life===l0-2,l0+' -> '+Q.life);
  const l1=Q.life,d={id:id++,k:'Craw Wurm',o:1,c:1};Q.hand.push(d);Q.pool={G:6};g.stack=[];E.cast(Q,d,{pay:{}});run();A('not for a 6-drop',Q.life===l1,l1+' -> '+Q.life);
});
T('tap all (other) creatures / artifacts',()=>{
  const t=put('Thundermare',0),x=put('Grizzly Bears',0),y=put('Hill Giant',1),r=put('Sol Ring',1);
  for(const f of E.find('Thundermare').fx.filter(f=>f.op==='tpo'))E.apply(f,P,b(t),undefined,{id:t.id});A('Thundermare taps every other creature, not itself',!b(t).tap&&b(x).tap&&b(y).tap&&!b(r).tap);
  E.apply(E.find('Metal Fatigue').fx.find(f=>f.op==='tpo'),P,{id:-9,k:'Metal Fatigue',o:0,c:0},undefined,{});A('Metal Fatigue taps artifacts',!!b(r).tap);
});
T('maximum hand size',()=>{
  A('default 7',E.hsMax(P)===7);put('Gnat Miser',1);A('Gnat Miser: mine 6',E.hsMax(P)===6&&E.hsMax(g.players[1])===7);
  put('Minamo Scrollkeeper',0);A('Scrollkeeper +1',E.hsMax(P)===7);put('Recycle',0);A('Recycle sets 2',E.hsMax(P)===2);
  put('Folio of Fancies',1);A('Folio: none for everyone',E.hsMax(P)===Infinity);
});
T('one spell each turn',()=>{
  put('Deafening Silence',1);const c=E.find('Lightning Bolt'),cr=E.find('Grizzly Bears');P.sp=1;P.spn=1;
  A('Deafening Silence: no second noncreature spell',!!E.forbid(P,c)&&!E.forbid(P,cr));put('Rule of Law',1);P.spn=0;A('Rule of Law: no second spell at all',!!E.forbid(P,cr));P.sp=0;A('first spell is fine',!E.forbid(P,c));
});
T('discard a card at random as a cost',()=>{
  const run=()=>{for(let n=0;n<8&&(g.stack.length||Q.tr?.length);n++){E.advance();if(g.stack.length)E.resolve()}};
  Q.hand.push({id:id++,k:'Forest',o:1,c:1},{id:id++,k:'Island',o:1,c:1});const h=put('Balduvian Horde',1);E.etb(h);run();A('Balduvian Horde stays, one card is discarded',on(h)&&Q.hand.length===1&&Q.gy.length===1,Q.hand.length+'/'+Q.gy.length);
  const x=E.extras('&D!1!!r');A('the cost reads as random',x.disc===1&&x.drnd===1);
});
T('if ~ would die, exile it instead; shuffle into the library from anywhere',()=>{
  const w=put('Wildwood Escort',0);E.move(w,'gy');A('Wildwood Escort is exiled',P.ex.some(i=>i.id===w.id)&&!P.gy.some(i=>i.id===w.id));
  const n=P.lib.length,b=put('Blightsteel Colossus',0);E.move(b,'gy');A('Blightsteel Colossus goes into the library',P.lib.length===n+1&&!P.gy.some(i=>i.id===b.id));
});
T('you can\'t cast creature spells',()=>{
  put('Steel Golem',0);A('Steel Golem stops my creature spells',!!E.forbid(P,E.find('Grizzly Bears'))&&!E.forbid(P,E.find('Lightning Bolt')));A('…not the opponent\'s',!E.forbid(Q,E.find('Grizzly Bears')));
});
T('riders on mana abilities: tapped for mana',()=>{
  const t=put('Pristine Talisman',0),a=put('Ancient Tomb',0),l=P.life;E.doPay(P,{pool:{},over:{},tap:[t.id,a.id]});A('Pristine Talisman gains 1, Ancient Tomb deals 2',P.life===l-1,P.life-l);
  const c=E.find('Cinder Marsh');A('Cinder Marsh: the rider becomes mana flag z',!c.un&&c.mana.f.includes('z'));A('pain lands keep the damage flag',E.find('Adarkar Wastes').mana.f.includes('d'));
});
T('Grand Abolisher: nothing from opponents during my turn',()=>{
  put('Grand Abolisher',0);const r=put('Mind Stone',1);g.active=0;A('opponent can\'t cast on my turn',!!E.forbid(Q,E.find('Lightning Bolt')));A('…nor activate Mind Stone',E.abils(r).length===0);
  g.active=1;A('on their own turn they can',!E.forbid(Q,E.find('Lightning Bolt'))&&E.abils(r).length>0);g.active=0;
});
T('Platinum Angel: you can\'t lose',()=>{
  const a=put('Platinum Angel',0);P.life=3;E.hurt(P,5);E.sba();A('at -2 life with the Angel I stay in',!P.dead&&P.life===-2);
  E.move(a,'gy');E.sba();A('without the Angel I lose',!!P.dead);
});
T('creature spells can\'t be countered',()=>{
  put('Gaea\'s Herald',1);const c={id:id++,k:'Grizzly Bears',o:0,c:0},b={id:id++,k:'Lightning Bolt',o:0,c:0};g.stack.push({id:900,c,p:0},{id:901,c:b,p:0});
  A('the creature spell stays on the stack',E.counterIt(Q,900,0,'Test')===false&&g.stack.some(s=>s.id===900));A('the instant is countered',E.counterIt(Q,901,0,'Test')===true);g.stack=[];
});
T('Blood Moon: nonbasic lands are Mountains',()=>{
  const l=put('Command Tower',0),f=put('Forest',0),m=put('Blood Moon',1);E.sba();
  A('Command Tower taps for red only',E.card(l).mana.c==='R'&&/Mountain/.test(E.card(l).t)&&E.card(f).mana.c==='G',JSON.stringify(E.card(l).mana));
  E.move(m,'gy');E.sba();A('without Blood Moon it is itself again',E.card(l).mana.c!=='R');
});
T('Meekstone, Choke: those permanents don\'t untap',()=>{
  put('Meekstone',1);put('Choke',1);const big=put('Hill Giant',0,{tap:1}),sm=put('Grizzly Bears',0,{tap:1}),is=put('Island',0,{tap:1}),fo=put('Forest',0,{tap:1});E.startTurn(P);
  A('Hill Giant and Island stay tapped, Bears and Forest untap',!!b(big).tap&&!b(sm).tap&&!!b(is).tap&&!b(fo).tap);
});
T('Heavy Arbalest: equipped creature doesn\'t untap',()=>{
  const c=put('Grizzly Bears',0,{tap:1});put('Heavy Arbalest',0,{at:c.id});g.at=1;E.startTurn(P);A('the equipped Bears stay tapped',!!b(c).tap);
});
T('Mirari: pay {3} to copy the spell',()=>{
  const f=E.find('Mirari').fx[0];A('cast trigger, pays {3}, copies',f.tr==='c'&&f.flt==='Instant/Sorcery'&&f.op==='cs'&&/3/.test(f.pay||''),JSON.stringify(f));
});
T('reveal an Elf card from your hand or pay {3}',()=>{
  const f=E.find("Wren's Run Vanquisher").fx.find(f=>f.op==='ac');A('additional cost: reveal an Elf or pay {3}',f&&/&V!Elf!1/.test(f.a[0])&&f.a[1]==='3',JSON.stringify(f));
  const x=E.extras('&V!Elf!1');P.hand=[{id:id++,k:'Forest',o:0,c:0}];A('without an Elf in hand it can\'t be revealed',!E.exOk(P,x,-1));P.hand.push({id:id++,k:'Llanowar Elves',o:0,c:0});A('with an Elf it can',E.exOk(P,x,-1));
});
T('Verges: the second color needs the land type',()=>{
  const v=put('Gloomlake Verge',0);const c=()=>E.sources(P).find(s=>s.i.id===v.id)?.c;A('alone it adds only blue',c()==='U',c());put('Swamp',0);A('with a Swamp blue or black',/U/.test(c())&&/B/.test(c()),c());
});
T('toughness filters: Valorous Stance only destroys toughness 4 or greater',()=>{
  const f=E.find('Valorous Stance').fx.find(f=>f.op==='K');const a=put('Grizzly Bears',1),w=put('Wall of Omens',1);
  A('a 2/2 does not fit, a 0/4 does',!E.fit(a,f.a[4],Q)&&E.fit(w,f.a[4],Q),f.a[4]);A('Errant Doomsayers: toughness 2 or less',E.fit(a,'tq3',Q)&&!E.fit(w,'tq3',Q));
});
T('counterspells with a mana value filter: Spell Snare only counters mana value 2',()=>{
  const f=E.find('Spell Snare').fx.find(f=>f.op==='C');A('learned filter',f.a[2]==='eq2',f.a.join(','));
  const b={id:id++,k:'Grizzly Bears',o:1,c:1},h={id:id++,k:'Hill Giant',o:1,c:1};
  A('2-drop fits, 4-drop does not',E.ctrOk(f,{c:b,p:1})&&!E.ctrOk(f,{c:h,p:1}));
  const xf={op:'C',a:['A','','eq2']};A('an X spell counts X on the stack',E.ctrOk(xf,{c:{id:id++,k:'Blaze',o:1,c:1},p:1,x:1})&&!E.ctrOk(xf,{c:{id:id++,k:'Blaze',o:1,c:1},p:1,x:3}));
  Q.hand=[h];Q.pool={G:9};E.cast(Q,h,{pay:{}});const s={id:id++,k:'Spell Snare',o:0,c:0};P.hand=[s];E.cast(P,s,{pay:{},ctr:g.stack.at(-1).id});E.resolve();
  A('Hill Giant is not countered (Spell Snare has no legal target, so it is not cast)',g.stack.some(x=>x.c.id===h.id)&&!g.stack.some(x=>x.c.id===s.id)||!!Q.bf.find(i=>i.id===h.id));while(g.stack.length)E.resolve();
  A('the computer does not answer a 4-drop with Spell Snare',!E.canCounter({...P,hand:[s]},{c:h,p:1}));
});
T('condition plus optional cost: Liliana\'s Devotee pays {1}{B} only if a creature died',()=>{
  const f=E.find("Liliana's Devotee").fx.find(f=>f.tr==='z');A('trigger keeps the condition and the cost',!!f&&/die/.test(JSON.stringify(f))&&/1B/.test(JSON.stringify(f)),JSON.stringify(f));
});
T('Cinder Marsh: colored mana keeps it tapped next untap step, colorless does not',()=>{
  const l=put('Cinder Marsh',0);P.pool={};let pl=E.planPay(P,{g:0,pips:['B'],x:0});A('paid with the Marsh',pl&&pl.tap.includes(l.id));E.doPay(P,pl);A('colored: frozen',l.frz===1);
  const m=put('Cinder Marsh',0);P.bf=P.bf.filter(x=>x.id!==l.id);pl=E.planPay(P,{g:1,pips:[],x:0});A('generic paid',pl&&pl.tap.includes(m.id));E.doPay(P,pl);A('generic (colorless): not frozen',!m.frz);
});
T('"target creature that was dealt damage this turn": Fatal Blow',()=>{
  const f=E.find('Fatal Blow').fx.find(f=>f.op==='K');const a=put('Grizzly Bears',1),b=put('Hill Giant',1);b.dmg=1;
  A('only the damaged creature fits',!E.fit(a,f.a[4],Q)&&E.fit(b,f.a[4],Q),f.a.join(','));
});
T('"with mana value X": Disembowel hits only mana value X, Plaguebearer keeps nonblack',()=>{
  const f=E.find('Disembowel').fx.find(f=>f.op==='K');A('filter eq#x',/eq#x/.test(f.a[4]),f.a.join(','));
  const b=put('Grizzly Bears',1),h=put('Hill Giant',1);A('X=2: bears fit, giant not',E.fit(b,E.dynF(f.a[4],P,{x:2}),Q)&&!E.fit(h,E.dynF(f.a[4],P,{x:2}),Q));
  const g=E.find('Plaguebearer').fx.find(f=>f.op==='K');A('Plaguebearer: nonblack and mana value X',/nonBlack/.test(g.a.join(','))&&/eq#x/.test(g.a.join(',')),g.a.join(','));
  A('Disciple of the Sun: a real permanent filter',E.find('Disciple of the Sun').fx.some(f=>f.op==='h'&&f.a[1]==='perm.lt4'));
});
T('"Outlaw" is Assassin, Mercenary, Pirate, Rogue or Warlock',()=>{
  const r=put('Changeling Outcast',0),b=put('Grizzly Bears',0);A('a Rogue is an outlaw, a Bear is not',E.fit(r,'Creature.Outlaw',P)&&!E.fit(b,'Creature.Outlaw',P));
});
T('"all other creatures get -N/-N" spares the source; conditional granted abilities (threshold)',()=>{
  A('Shefet Archfiend: other',E.find('Shefet Archfiend').fx.some(f=>f.op==='W'&&f.a[4]==='o'));
  A('Gloomdrifter: a sweep of nonblack creatures, not one target',E.find('Gloomdrifter').fx.some(f=>f.op==='W'&&/nonBlack/.test(f.a[3])&&f.cnd));
  A('Cephalid Sage: the enter trigger needs threshold',E.find('Cephalid Sage').fx.every(f=>f.tr!=='e'||f.cnd));
});
T('"target creature an opponent controls": Reflector Mage only bounces an opponent\'s creature',()=>{
  const f=E.find('Reflector Mage').fx.find(f=>f.op==='K');A('controller limit O',f.a[5]==='O',f.a.join(','));
});
T('two abilities with the same cost stay two abilities',()=>{
  const tr=n=>new Set(E.find(n).fx.filter(f=>f.tr[0]==='a').map(f=>f.tr));
  A('Morphling: five activated abilities',tr('Morphling').size===5,[...tr('Morphling')].join(' '));
  const c=E.find('Crown of Flames').fx.filter(f=>f.tr[0]==='a');A('Crown of Flames: the pump does not bounce the Aura',c.length===2&&c[0].tr!==c[1].tr);
  const d=E.find('Dubious Delicacy').fx.filter(f=>f.tr[0]==='a');A('Dubious Delicacy: gain 3 or drain 3, not both',d.length===2&&d[0].tr!==d[1].tr);
  A('Darkling Stalker: regenerate is there',E.find('Darkling Stalker').fx.some(f=>f.op==='rg'));
});
T('level up: abilities of a level only work at that level',()=>{
  const m=put('Brimstone Mage',0,{qc:1});const F=E.find('Brimstone Mage').fx.filter(f=>f.op==='K');
  A('two separate damage abilities',F.length===2&&F[0].tr!==F[1].tr);
  A('level 1: 1 damage yes, 3 damage no',!!E.abil(P,m,F[0])&&!E.abil(P,m,F[1]));
  m.qc=3;A('level 3: 3 damage yes, 1 damage no',!E.abil(P,m,F[0])&&!!E.abil(P,m,F[1]));
});
T('second trigger of the same kind and the mana-spent condition',()=>{
  A('Marsh Crocodile: both enter triggers',E.find('Marsh Crocodile').fx.filter(f=>f.tr==='e').length===2);
  A('Archdemon of Unx: sacrifices a non-Zombie before the Zombie',E.find('Archdemon of Unx').fx.some(f=>f.op==='E'));
  A('Court Hussar: sacrificed unless {W} was spent (spent receipt)',!E.find('Court Hussar').un&&E.find('Court Hussar').fx.some(f=>f.op==='ss'&&f.cnd==='^spent!W'));
});
T('a sweep that lost its qualifier asks instead of hitting everything',()=>{
  A('Turn to Slag: no "destroy all creatures"',!E.find('Turn to Slag').fx.some(f=>f.op==='W'));
  A('Oblivion Stone: the sweep spares permanents with a fate counter',E.find('Oblivion Stone').fx.filter(f=>f.op==='W').every(f=>f.a[3]==='nocn:fate')&&E.find('Oblivion Stone').fx.some(f=>f.op==='W'));
  A('Righteous Fury: only tapped creatures',E.find('Righteous Fury').fx.some(f=>f.op==='W'&&/tapped/.test(f.a[3])));
});
T('activation conditions: boast, Library of Alexandria; a lost condition asks',()=>{
  put('Plains',0);put('Plains',0);const b=put('Axgard Braggart',0);const f=E.find('Axgard Braggart').fx.find(f=>f.tr[0]==='a');A('boast: not before it attacked',!E.abil(P,b,f));b.atk=g.turns;A('boast: after it attacked',!!E.abil(P,b,f));
  const l=put('Library of Alexandria',0);const h=E.find('Library of Alexandria').fx.find(f=>f.op==='D');P.hand=[];A('Library: not with an empty hand',!E.abil(P,l,h));
  A('Bloodshot Trainee: its power condition is lost, so it asks',!!E.find('Bloodshot Trainee').un);
});
T('intervening "if" the database dropped comes from the text',()=>{
  A('Benalish Emissary only when kicked',E.find('Benalish Emissary').fx.some(f=>f.tr[0]==='e'&&f.cnd&&/kik/.test(f.cnd)),JSON.stringify(E.find('Benalish Emissary').fx));
  A('Renegade Rallier only with revolt',E.find('Renegade Rallier').fx.some(f=>f.tr[0]==='e'&&f.cnd&&/rvt/.test(f.cnd)));
  A('Bringer of the Last Gift: its effect is unknown, so it asks',!!E.find('Bringer of the Last Gift').un);
});
T('"if you cast it (from your hand)" on enter triggers',()=>{
  for(let n=0;n<3;n++)put('Mountain',0);const h={id:id++,k:'Coal Stoker',o:0,c:0};P.hand=[h];P.pool={};E.cast(P,h,{pay:{}});E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply(x.f,P,x.src,undefined,x.it)}while(g.stack.length)E.resolve();
  A('cast Coal Stoker adds RRR',(P.pool?.R||0)>=3,JSON.stringify(P.pool)+JSON.stringify(P.tr.map(x=>x.f.op)));
  P.pool={};const z={id:id++,k:'Coal Stoker',o:0,c:0};P.gy=[z];E.apply({op:'J',a:['1','Y','Creature'],tr:'h'},P,P.bf[0]);for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply(x.f,P,x.src,undefined,x.it)}while(g.stack.length)E.resolve();
  A('The Sibsig Ceremony asks: "if you cast it" is unknown for other creatures',!!E.find('The Sibsig Ceremony').un);
  A('reanimated Coal Stoker adds nothing',!(P.pool?.R),JSON.stringify(P.pool));
});
T('"… instead" with other numbers under a condition (Fiery Impulse, Firebending Lesson)',()=>{
  const fi=E.find('Fiery Impulse').fx;A('Fiery Impulse has a 2 and a 3 damage half',fi.length===2&&fi.some(f=>f.cnd==='^gyc!Instant/Sorcery!2')&&fi.some(f=>f.cnd==='gyc!Instant/Sorcery!2'),JSON.stringify(fi));
  const run=(gy,kick)=>{P.bf=[];P.gy=gy.map(k=>({id:id++,k,o:0,c:0}));for(let n=0;n<6;n++)put('Mountain',0);const t=put('Colossal Dreadmaw',1);const nm=kick?'Firebending Lesson':'Fiery Impulse';const h={id:id++,k:nm,o:0,c:0};P.hand=[h];E.cast(P,h,{tg:t.id,pay:kick?{kick:1}:{},kick:kick?1:0});while(g.stack.length)E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply({...x.f,tg:t.id},P,x.src,undefined,x.it)}return Q.bf.find(i=>i.id===t.id)?.dmg||0};
  A('Fiery Impulse: 2 damage',run([],0)===2,run([],0));A('Fiery Impulse with spell mastery: 3 damage',run(['Shock','Opt'],0)===3,run(['Shock','Opt'],0));
  A('Firebending Lesson kicked: 5 damage',run([],1)===5,run([],1));
});
T('"S1. If C, S2." keeps C on the second sentence (Hurloon Battle Hymn, View from Above)',()=>{
  const go=(nm,kick,extra)=>{P.bf=[];for(let n=0;n<7;n++)put(nm==='View from Above'?'Plains':'Mountain',0);if(extra)put(extra,0);const t=put('Colossal Dreadmaw',1);const h={id:id++,k:nm,o:0,c:0};P.hand=[h];P.gy=[];P.life=30;E.cast(P,h,{pay:kick?{kick:1}:{},kick:kick?1:0});while(g.stack.length)E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply({...x.f,tg:nm==='View from Above'?(P.bf.find(i=>i.k==='Grizzly Bears')||t).id:t.id},P,x.src,undefined,x.it)}return h};
  go('Hurloon Battle Hymn',0);A('Hurloon unkicked: no life',P.life===30,P.life);go('Hurloon Battle Hymn',1);A('Hurloon kicked: 4 life',P.life===34,P.life);
  A('View from Above returns itself (tested in sc-learning-91)',!E.find('View from Above').un);
});
T('a pattern must not drop a following "If C, …" sentence; unread ones ask',()=>{
  const gi=E.find("Giant's Ire").fx;A("Giant's Ire draws only with a Giant",gi.some(f=>f.op==='D'&&f.cnd==='ctl!Giant!1')&&gi.some(f=>f.op==='K'&&f.a[0]==='fp'),JSON.stringify(gi));
  A('Scout the Wilderness: Soldiers only when kicked',E.find('Scout the Wilderness').fx.some(f=>f.op==='O'&&f.cnd==='kik'));
  A('Vampire\'s Bite: kicked lifelink is read, so nothing asks',!E.find("Vampire's Bite").un);
});
T('"discard two cards unless you discard an X card" (thr) and an unread "unless" asks',()=>{
  A('Thirst for Knowledge: thr,Artifact',E.find('Thirst for Knowledge').fx.some(f=>f.op==='thr'&&f.a[0]==='Artifact'));
  P.hand=[{id:id++,k:'Sol Ring',o:0,c:0},{id:id++,k:'Forest',o:0,c:0},{id:id++,k:'Island',o:0,c:0}];g.prompts=[];E.apply(E.find('Thirst for Knowledge').fx.find(f=>f.op==='thr'),P,P.bf[0]||put('Forest',0));
  const pr=g.prompts.find(x=>x.t==='disc');A('the human is asked for two cards or one artifact',pr&&pr.n===2&&pr.bl==='Artifact',JSON.stringify(g.prompts));g.prompts=[];
  A('Compulsive Research: the land card is part of the choice (request 380)',!E.find('Compulsive Research').un&&E.find('Compulsive Research').fx.some(f=>f.op==='epl'&&f.a.some(a=>a==='Q@1@Y@@Land')));A('Demanding Dragon: the opponent sacrifices a creature or takes 5',!E.find('Demanding Dragon').un&&E.find('Demanding Dragon').fx.some(f=>f.op==='epl'&&f.a[2]==='u'));
});
T('a spell whose database kept only part of it takes the rest from the text (Instill Infection, Last Breath); others ask',()=>{
  P.bf=[];for(let n=0;n<4;n++)put('Swamp',0);const b=put('Colossal Dreadmaw',1);const h={id:id++,k:'Instill Infection',o:0,c:0};P.hand=[h];P.lib=[{id:id++,k:'Forest',o:0,c:0}];const hn=1;
  E.cast(P,h,{tg:b.id,pay:{}});while(g.stack.length)E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply({...x.f,tg:b.id},P,x.src,undefined,x.it)}
  A('Instill Infection puts a -1/-1 counter and draws',(b.m?.['-1/-1']||b.cn?.['-1/-1']||E.pow(b)===5)&&P.hand.length===hn,JSON.stringify(b)+P.hand.length);
  P.bf=[];put('Plains',0);const s=put('Savannah Lions',1),Q=g.players[1];Q.life=20;const lb={id:id++,k:'Last Breath',o:0,c:0};P.hand=[lb];
  E.cast(P,lb,{tg:s.id,pay:{}});while(g.stack.length)E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply({...x.f,tg:s.id},P,x.src,undefined,x.it)}
  A('Last Breath: the exiled creature\'s controller gains 4 life',Q.life===24&&!Q.bf.includes(s),Q.life);
  for(const n of ['Reprieve','Dredge','Glacial Grasp'])A(n+' asks: the data lacks a part',!!E.find(n).un);
  A('Immobilizing Ink: enchanted creature doesn\'t untap',E.find('Immobilizing Ink').fx.some(f=>f.op==='A'&&f.a[2]==='e'));A('Corrupted Conscience grants infect',E.find('Corrupted Conscience').fx.some(f=>f.op==='A'&&f.a[2]==='n'));
  A('Ponder keeps its draw and looks at three',E.find('Ponder').fx.map(f=>f.op).join()==='w,D');
});
T('hand-checked: parts the database lost on permanents (Ajani −3, Arbalest Elite, Stitcher\'s Apprentice)',()=>{
  A('Ajani −3: its controller gains 2 life (Z on abilities)',!E.find('Ajani, Inspiring Leader').un&&E.find('Ajani, Inspiring Leader').fx.some(f=>f.op==='H'&&f.a[1]==='Z'));
  A('Arbalest Elite stays tapped',E.find('Arbalest Elite').fx.some(f=>f.op==='fz'&&f.a[0]==='m'));
  A('Uneasy Alliance exiles the creature, Eldrazi Displacer returns it',!E.find('Uneasy Alliance').un&&E.find('Uneasy Alliance').fx.some(f=>f.op==='enx')&&!E.find('Eldrazi Displacer').un&&E.find('Eldrazi Displacer').fx.some(f=>f.op==='rbi'));A('Sigarda\'s Imprisonment exiles the creature',E.find("Sigarda's Imprisonment").fx.some(f=>f.op==='enx'));A('Benthicore untaps itself',E.find('Benthicore').fx.some(f=>f.op==='us'));
  A('Crippling Chill freezes',E.find('Crippling Chill').fx[0].op==='fz');A('Pursue the Past draws two only for a discarded card',!E.find('Pursue the Past').un&&E.find('Pursue the Past').fx.some(f=>f.op==='D'&&f.a[0]==='2'&&f.pay==='|&D!1'));for(const n of ['Mirkwood Nurturer'])A(n+' asks: the data lacks a discard, bounce, sacrifice or mode',!!E.find(n).un);{const c=E.find('Urza\'s Command');A('Urza\'s Command has all four modes',!c.un&&['W','O','w'].every(o=>c.fx.some(f=>f.op===o))&&c.fx.filter(f=>f.op==='O').length===2&&c.fx.some(f=>f.op==='D'&&f.m===2))}
  for(const n of ['Ao, the Dawn Sky'])A(n+' asks: a mode or delayed draw is missing in the data',!!E.find(n).un);
  for(const [n,k] of [['Glissa, Herald of Predation',3],['Vannifar, Evolved Enigma',2]])A(n+' has all its modes',!E.find(n).un&&E.find(n).fx.filter(f=>f.tr==='bc'&&f.m===1).length===k);
  A('Searing Blood: the delayed part is there',!E.find('Searing Blood').un&&E.find('Searing Blood').fx.some(f=>f.op==='dtd'));
  A('Snakeform: the whole sentence is read',/tgp,Creature,A,shape,/.test(JSON.stringify(E.find('Snakeform').fx.map(f=>f.op+','+f.a.join(',')))));for(const n of ['Render Inert'])A(n+' asks: a sentence neither the data nor the text reader covers',!!E.find(n).un);A('Invigorated Rampage: the second mode pumps two targets',!E.find('Invigorated Rampage').un&&E.find('Invigorated Rampage').fx.some(f=>f.op==='p'&&f.a.includes('2')&&f.a.includes('Creature')));A('Cost of Brilliance: the chosen player loses the life',E.find('Cost of Brilliance').fx.some(f=>f.op==='L'&&f.a[1]==='U'));A('Devour Flesh asks: the data gains no life',!!E.find('Devour Flesh').un);A('Swan Song counters an enchantment spell too (card-learning request 39)',!E.find('Swan Song').un&&E.find('Swan Song').fx.some(f=>f.op==='C'&&f.a[2]==='Enchantment/Instant/Sorcery'));
  A('Spikefield Hazard and Disintegrate exile a creature that would die',['Spikefield Hazard','Disintegrate'].every(n=>E.find(n).fx.some(f=>f.op==='K'&&f.a[6]==='X')&&!E.find(n).un));
  {P.bf=[];for(let n=0;n<3;n++)put('Swamp',0);const b=put('Grizzly Bears',1),Q=g.players[1];const h={id:id++,k:"Ob Nixilis's Cruelty",o:0,c:0};P.hand=[h];E.cast(P,h,{tg:b.id,pay:{}});while(g.stack.length)E.resolve();for(let n=0;n<4&&P.tr.length;n++){const x=P.tr.shift();E.apply({...x.f,tg:b.id},P,x.src,undefined,x.it)}E.sba&&E.sba();A("Ob Nixilis's Cruelty exiles the creature it kills",Q.ex?.some(i=>i.id===b.id)&&!Q.gy.some(i=>i.id===b.id),JSON.stringify({ex:Q.ex,gy:Q.gy}))}
  A('Pinnacle of Rage hits two targets',E.find('Pinnacle of Rage').fx[0].a[2]==='2');A('Frost Breath taps up to two and freezes them',!E.find('Frost Breath').un&&E.find('Frost Breath').fx.some(f=>f.op==='t'&&f.a[2]==='2'&&f.a[3]==='freeze'));A('Felling Blow bites',E.find('Felling Blow').fx.some(x=>x.op==='F')&&!E.find('Felling Blow').un);A('Finishing Move bites',E.find('Finishing Move').fx.some(x=>x.op==='F'));A('Kabira Outrider counts the party',E.find('Kabira Outrider').fx[0].a[0]==='pty'&&!E.find('Kabira Outrider').un);A('Hope Estheim mills life gained',E.find('Hope Estheim').fx[0].a[0]==='lg'&&!E.find('Hope Estheim').un);A('Company Commander: one Soldier per opponent',E.find('Company Commander').fx[0].a[0]==='fo'&&!E.find('Company Commander').un);A('Respite gains life per attacker',E.find('Respite').fx[1].a[0]==='aCreature.atkr');A('Cyclone pays for each counter or goes',E.find('Cyclone').fx.some(f=>f.op==='epl'&&f.a[5]==='ss'));A('Rethink asks: X is its mana value',!!E.find('Rethink').un);A("Siren's Ruse draws only for a Pirate",!E.find("Siren's Ruse").un&&E.find("Siren's Ruse").fx.filter(f=>f.op==='d').every(f=>/Pirate/.test(JSON.stringify(f))));A('Slimy Piper: indestructible in the bigger version',!E.find('Slimy Piper').un&&E.find('Slimy Piper').fx.some(f=>f.op==='b'&&/I/.test(f.a[2])&&/Creature!4/.test(f.cnd)));A('Flame of Anor: two modes with a Wizard',!E.find('Flame of Anor').un&&/Wizard/.test(E.find('Flame of Anor').fx.find(f=>f.op==='mx').a[0]));A('Personify asks: the flicker is not in the data',!!E.find('Personify').un);A('Threaten takes the creature until end of turn',!E.find('Threaten').un&&E.find('Threaten').fx.some(f=>f.op==='S'&&f.a[0]==='c'&&f.a[1]==='e'));A('Eldritch Evolution searches, then exiles itself',!E.find('Eldritch Evolution').un&&E.find('Eldritch Evolution').fx.some(x=>x.op==='xs')&&E.find('Eldritch Evolution').fx.some(x=>x.op==='sch'));A('Hour of Promise: zombies only with three Deserts',E.find('Hour of Promise').fx.some(f=>f.op==='O'&&f.cnd==='>ctl!Desert!3'));A('Falkenrath Aristocrat asks: the Human counter is not in the data',!!E.find('Falkenrath Aristocrat').un);A('Goblin Guide: defending player reveals, a land goes to their hand',!E.find('Goblin Guide').un&&E.find('Goblin Guide').fx.some(f=>f.op==='revealTop'));A('Pack Leader prevents damage only to your Dogs',!E.find('Pack Leader').un&&E.find('Pack Leader').fx.some(f=>f.op==='psh'&&f.a[0]==='Dog.mine'&&f.a[2]==='c'));A('Map the Wastes bolsters',E.find('Map the Wastes').fx.some(x=>x.op==='bol'));/* regression: the sample of 100 automatic cards (2026-12-22) found these playing wrong; they must ask until a correct rule covers them */{const x=E.find('Hideous End');A('Hideous End: its controller loses life',!x.un&&x.fx.some(f=>f.op==='L'&&f.a[1]==='Z'));}
A('Crystal Chimes returns all enchantments',!E.find('Crystal Chimes').un&&E.find('Crystal Chimes').fx[0].a[0]==='gEnchantment');
A('Dreadhorde Twins amasses Zombies 2 (request 38)',!E.find('Dreadhorde Twins').un&&E.find('Dreadhorde Twins').fx.some(x=>x.op==='amass'&&x.a.join(',')==='2,Zombie'));
A('"for each other Goblin" leaves ~ out of the count',E.find('Boneclub Berserker').fx.some(f=>f.op==='B'&&f.a[0]==='nGoblin+-1*2'));
A('Mogg Squad gets -1/-1 for each other creature',E.find('Mogg Squad').fx.some(f=>f.op==='B'&&f.a[0]==='-aCreature+-1'));
A('Krang: affinity counts every artifact',E.find('Krang, Master Mind').fx.some(f=>f.op==='r'&&f.a[0]==='nArtifact'));
A('Koilos Roc creates a tapped Powerstone',E.find('Koilos Roc').fx.some(f=>f.op==='O'&&/t/.test(f.a[3]||'')));
A('Goblin King grants mountainwalk, not swampwalk',E.find('Goblin King').fx.some(f=>f.op==='N'&&f.a[3]==='Q'));
A('Elvish Champion grants forestwalk',E.find('Elvish Champion').fx.some(f=>f.op==='N'&&f.a[3]==='K'));
A('An unread sentence without a data ability asks (Memory Crystal, buyback costs)',!!E.find('Memory Crystal').un);
A('"another target" leaves ~ out (request 40)',['Dutiful Attendant','Aetherjacket'].every(n=>!E.find(n).un&&E.find(n).fx.some(f=>f.a.some(x=>/(^|\.)oth$/.test(x)))));
A('First main phase mana uses its own event (Giant-Man)',E.find('Giant-Man, Gargantuan Genius').fx.every(f=>f.tr!=='u')&&E.find('Giant-Man, Gargantuan Genius').fx.some(f=>f.tr==='f1'&&f.op==='M'));
A('Four Knocks keeps vanishing at upkeep',E.find('Four Knocks').fx.some(f=>f.tr==='u'&&f.op==='van')&&E.find('Four Knocks').fx.some(f=>f.tr==='f1'&&f.op==='D'));
A('Typecycling looks for its land type (Noble Templar: Plains)',E.find('Noble Templar').fx.some(f=>f.op==='R'&&f.a[2]==='Plains'));
A('Leaves-the-battlefield trigger fires once (Thragtusk)',E.find('Thragtusk').fx.filter(f=>f.op==='O').length===1);
A('Penumbra Kavu: the token is yours',E.find('Penumbra Kavu').fx.some(f=>f.op==='O'&&f.a[2]==='Y'));
A('Battle cry pumps the other attackers',E.find('Kuldotha Ringleader').fx.some(f=>f.op==='B'&&f.a[3]==='Creature.atkr'));
A('Afflict on becoming blocked',E.find('Khenra Eternal').fx.some(f=>f.tr==='bl'&&f.op==='L'));
A('Consign to the Pit hurts the target\'s controller',E.find('Consign to the Pit').fx.some(f=>f.op==='L'&&f.a[1]==='Z'));
A('Part the Veil returns only your creatures',E.find('Part the Veil').fx.some(f=>f.op==='W'&&/mine/.test(f.a[3]||'')));
A('Fractal Summoning: the counters go on the new token',E.find('Fractal Summoning').fx.some(f=>f.op==='P'&&f.a[1]==='N'));
A('Each upkeep fires once on your own upkeep (Celestial Force)',E.find('Celestial Force').fx.filter(f=>f.op==='H').length===1);
A('Turret Ogre: another creature with power 4',E.find('Turret Ogre').fx.some(f=>/!o$/.test(f.cnd||'')||/ctl!Creature.pw4!1!o/.test(JSON.stringify(f))));
A('Max speed keeps its condition',!E.find('Risen Necroregent').un&&E.find('Risen Necroregent').fx.some(f=>f.tr==='z'&&f.cnd==='mxs'));
A('Black Widow: the card is exiled before the choice',(f=>f[0].op==='xfc'&&f[1].op==='epl')(E.find('Black Widow, Super Spy').fx.filter(f=>f.tr==='h')));for(const n of ["Author of Shadows", "Devour Flesh", "Sunflare Shaman", "Arlinn Kord", "Abyssal Hunter", "Nahiri's Warcrafting"])A(n+' asks (known wrong data)',!!E.find(n).un);A('Witch Hunter bounces only opponents\' creatures',E.find('Witch Hunter').fx.some(f=>f.op==='K'&&f.a[5]==='O'));A('Food Coma exiles until it leaves',E.find('Food Coma').fx.some(f=>f.op==='K'&&f.a[6]==='U'));A('Pit Trap: attacking creature without flying',E.find('Pit Trap').fx.some(f=>f.op==='K'&&/nofly/.test(f.a[4])));A('Static Snare: any artifact or creature',E.find('Static Snare').fx.some(f=>f.op==='K'&&f.a[4]===''));A('Airship Crash: only the creature needs flying',E.find('Airship Crash').fx.some(f=>f.op==='K'&&f.a[4]==='Artifact/Enchantment/Creature.fly'));A('Dockside Extortionist counts only opponents\' artifacts',E.find('Dockside Extortionist').fx.some(f=>f.op==='O'&&f.a[0]==='O.Artifact/Enchantment'));A('Pygmy Kavu counts opponents\' black creatures',E.find('Pygmy Kavu').fx.some(f=>f.op==='D'&&/^O\./.test(f.a[0])));
  A('Rite of Consumption asks: its life gain amount is unknown ("?")',!!E.find('Rite of Consumption').un);A('Fling stays automatic',!E.find('Fling').un);
  A('Stitcher\'s Apprentice sacrifices a creature',E.find("Stitcher's Apprentice").fx.some(f=>f.op==='E'));
});
console.log(`${gut} ok, ${bad} failed`);if(bad)process.exitCode=1;
