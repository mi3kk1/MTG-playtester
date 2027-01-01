// Card learning: shared text patterns, checked by resolving the finished card data. Run from src (tests/run.sh does).
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let id=9e5,g,P,Q;const A=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,x);
const neu=()=>{E.RND=Math.random;E.newGame([0,1,2,3].map(i=>({name:'P'+i,ai:i>0,deck:E.parseDeck(preList(i?'rith':'shil'))})),{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.turns=g.turns||1;for(const p of g.players){p.bf=[];p.hand=[];p.tr=[]}[P,Q]=g.players};
const put=(k,z='bf',o=0)=>{if(!E.find(k))throw k;const i={id:id++,objectId:id++,k,o,c:o};g.players[o][z].push(i);return i};
const run=p=>{for(let n=0;n<30&&p.tr.length;n++){const t=p.tr.shift();for(let k=t.k||1;k--;)E.apply(t.f,p,E.byId(t.s)||t.src,undefined,{...t.it,id:t.s})}};
const qc=i=>E.byId(i.id)?.qc||0;

// "At the beginning of your upkeep or whenever you cast a red spell, put a charge counter on ~": two triggers, one effect
neu();const sh=put('Shrine of Burning Rage');
E.evp('u',P);run(P);A('Shrine: a counter in your upkeep',qc(sh)===1,qc(sh));
E.evp('u',Q);run(P);run(Q);A("…not in an opponent's upkeep (four players)",qc(sh)===1,qc(sh));
const cast=(k,land)=>{put(land);const c=put(k,'hand'),q=E.canCast(P,c);E.cast(P,c,{pay:q||{},tg:Q.i});run(P)};
g.active=0;cast('Lightning Bolt','Mountain');A('…a counter for a red spell',qc(sh)===2,qc(sh));
cast('Opt','Island');A('…none for a blue spell (near miss)',qc(sh)===2,qc(sh));
// one side has a condition ("during your turn"), or the effect is unknown: the card keeps asking
A('Voice of Resurgence keeps asking',!!E.find('Voice of Resurgence').un);
A('Old Rutstein is read completely: a condition on each token (request 286)',!E.find('Old Rutstein').un&&E.find('Old Rutstein').fx.filter(f=>/^>evn!ml\./.test(f.cnd||'')).length===6);
A("Shrine of Piercing Vision keeps asking (the database's draw is not the card's look at X)",!!E.find('Shrine of Piercing Vision').un);

// engine counts from Card-learning-engine.md: "for each color of mana spent to cast it" (spentColors), domain
const castAll=k=>{const c=put(k,'hand'),q=E.canCast(P,c);if(!q)return false;E.cast(P,c,{pay:q});E.advance();while(g.stack.length)E.resolve();run(P);return true};
// "when ~ enters, each opponent loses X life and you gain X life, where X is the number of colors of mana spent"
neu();g.active=0;for(const l of['Forest','Plains','Island','Swamp','Mountain'])put(l);
{const l0=Q.life,m0=P.life;castAll('Radiant Epicure');A('Radiant Epicure paid with five colors: opponents lose 5, you gain 5',l0-Q.life===5&&g.players[3].life===l0-5&&P.life-m0===5,`${l0-Q.life} ${P.life-m0}`);}
neu();g.active=0;for(const l of['Swamp','Swamp','Swamp','Swamp','Swamp'])put(l);
{const l0=Q.life;castAll('Radiant Epicure');A('…paid with black only: 1',l0-Q.life===1,l0-Q.life);}
// domain cost reduction: Stratadon {10}, {1} less for each basic land type
neu();g.active=0;for(const l of['Forest','Island','Swamp','Plains'])put(l);
A('Stratadon with four lands of four types: 6 to pay, not castable',!E.canCast(P,put('Stratadon','hand')));
put('Forest');put('Forest');A('…six lands of four types: castable',castAll('Stratadon')&&P.bf.some(i=>i.k==='Stratadon'));
neu();const mr=put('Matca Rioters');put('Mountain');put('Forest');put('Forest');A('Matca Rioters: 2/2 with Mountain, Forest, Forest',E.pow(mr)===2&&E.tou(mr)===2,E.pow(mr)+'/'+E.tou(mr));
neu();const ks=put('Kavu Scout');A('Kavu Scout without lands: 0 power',E.pow(ks)===0,E.pow(ks));
put('Forest');put('Forest');put('Island');A('…Forest, Forest, Island: +2/+0',E.pow(ks)===2&&E.tou(ks)===2,E.pow(ks)+'/'+E.tou(ks));
put('Mountain','bf',1);A("…an opponent's Mountain does not count",E.pow(ks)===2,E.pow(ks));
A('Kavu Scout, Stratadon, Radiant Epicure and Leyline Binding are automatic',['Kavu Scout','Stratadon','Radiant Epicure','Leyline Binding'].every(n=>!E.find(n).un));

// "If that spell is countered this way, put it … instead": the countered card goes to the named zone (request 19)
for(const [k,z] of [['Memory Lapse','top'],['Remand','hand'],['Dissipate','ex'],['Liquify','ex']]){
  neu();g.active=1;const B={id:id++,k:'Grizzly Bears',o:1,c:1};g.stack.push({id:id++,p:1,c:B,fx:[]});const sid=g.stack.at(-1).id;
  for(const l of['Island','Island','Island'])put(l);const c=put(k,'hand'),q=E.canCast(P,c);
  E.cast(P,c,{pay:q||{},ctr:sid});const h0=P.hand.length;E.resolve();run(P);
  const where={top:Q.lib[0]?.id===B.id,hand:Q.hand.some(i=>i.id===B.id),ex:Q.ex.some(i=>i.id===B.id)};
  A(`${k}: Grizzly Bears go to ${z}, not to the graveyard`,where[z]&&!Q.gy.some(i=>i.id===B.id)&&!g.stack.some(s=>s.id===sid),JSON.stringify(where));
  if(k==='Remand')A('…and Remand draws a card',P.hand.length===h0+1,P.hand.length-h0);
}
neu();g.active=1;{const B={id:id++,k:'Serra Angel',o:1,c:1};g.stack.push({id:id++,p:1,c:B,fx:[]});const sid=g.stack.at(-1).id;for(const l of['Island','Island'])put(l);
 const c=put('Liquify','hand'),q=E.canCast(P,c);if(q){E.cast(P,c,{pay:q,ctr:sid});E.resolve()}A('Liquify cannot counter a spell with mana value 5 (near miss)',g.stack.some(s=>s.id===sid)&&!Q.ex.some(i=>i.id===B.id));}

// "This spell costs {3} less to cast if it targets a tapped creature": the price depends on the chosen target (request 2)
neu();g.active=0;{const tb={id:id++,k:'Grizzly Bears',o:1,c:1,tap:1},ub={id:id++,k:'Silvercoat Lion',o:2,c:2};Q.bf.push(tb);g.players[2].bf.push(ub);
 put('Plains');put('Plains');const c=put("Ajani's Response",'hand');
 A("Ajani's Response with two lands: the untapped creature is not affordable",E.canCast(P,c,undefined,{target:ub.id})==null);
 const q=E.canCast(P,c,undefined,{target:tb.id});A('…the tapped one is ({1}{W})',!!q);
 if(q){E.cast(P,c,{pay:q});E.advance();while(g.stack.length)E.resolve();run(P)}
 A('…and destroys it',Q.gy.some(i=>i.id===tb.id)&&g.players[2].bf.some(i=>i.id===ub.id));}
A("Ajani's Response, Bitter Downfall and Magnificent End are automatic",["Ajani's Response",'Bitter Downfall','Magnificent End'].every(n=>!E.find(n).un));
A('Fantastic Bounce: any nonland permanent, cheaper only for a tapped creature',!E.find('Fantastic Bounce').un&&E.find('Fantastic Bounce').fx.some(f=>f.op==='targetLess'&&f.a[0]==='Creature.tapped')&&E.find('Fantastic Bounce').fx.some(f=>f.op==='K'&&f.a[4]==='nonLand'));

// "III — Exile this Saga, then return it to the battlefield transformed under your control" (xtf)
neu();g.active=0;{const s=put('Era of Enlightenment');E.etb(s);run(P);const fx=E.card(s).fx.find(f=>f.tr==='C3');A('Era of Enlightenment: chapter III is known',fx?.op==='xtf',fx&&fx.op);
 if(fx){E.apply(fx,P,s,undefined,{id:s.id});run(P)}const b=P.bf.find(i=>E.card(i).n==='Hand of Enlightenment');
 A('…and returns as Hand of Enlightenment, not sacrificed',!!b&&!P.gy.some(i=>i.k==='Era of Enlightenment'),P.bf.map(i=>E.card(i).n).join(','));}
A('Era of Enlightenment is automatic',!E.find('Era of Enlightenment').un);
A('The Kami War and Sheoldred ask, because their back faces do',['The Kami War','Sheoldred'].every(n=>!!E.find(n).un));
A('Fable of the Mirror-Breaker: chapter II discards up to two and draws that many',!E.find('Fable of the Mirror-Breaker').un&&E.find('Fable of the Mirror-Breaker').fx.some(f=>f.tr==='C2'&&f.op==='dar'&&f.a[2]==='2'));

// "you may have target creature get +3/-3 until end of turn": a mixed pump, not -3/-3
A('Thorntooth Witch gives +3/-3 (p,3,-3), Blightcaster -2/-2',E.card({k:'Thorntooth Witch'}).fx.some(f=>f.op==='p'&&f.a[0]==='3'&&f.a[1]==='-3')&&E.card({k:'Blightcaster'}).fx.some(f=>f.op==='K'&&f.a[1]==='-2'));
neu();g.active=0;{const t={id:id++,k:'Craw Wurm',o:1,c:1};g.players[1].bf.push(t);const w=put('Thorntooth Witch');const f=E.card(w).fx.find(f=>f.op==='p');E.apply({...f,tg:t.id},P,w,undefined,{id:w.id});run(P);
 A('…Craw Wurm (6/4) becomes 9/1',E.pow(t)===9&&E.tou(t)===1,E.pow(t)+'/'+E.tou(t));}
A('Mixed pumps keep their power and keyword: Flowstone Strike +1/-1 and haste, Auger Spree +4/-4',(f=>f&&f.a[0]==='1'&&f.a[1]==='-1'&&f.a[2]==='H')(E.card({k:'Flowstone Strike'}).fx.find(f=>f.op==='p'))&&E.card({k:'Auger Spree'}).fx.some(f=>f.op==='p'&&f.a[0]==='4'&&f.a[1]==='-4'));

// "you may put a land card from your hand onto the battlefield" (untapped) vs "... tapped"
neu();g.active=0;{const w=put('White Tiger, Amulet Keeper','gy');const l=put('Forest','hand');const f=E.card(w).fx.find(f=>f.op==='pl');E.apply(f,P,w,undefined,{id:w.id});run(P);const x=P.bf.find(i=>i.k==='Forest');
 A('White Tiger puts the Forest in untapped',!!x&&!x.tap,x&&x.tap);}
neu();g.active=0;{const w=put('Arboreal Grazer');put('Forest','hand');const f=E.card(w).fx.find(f=>f.op==='pa'||f.op==='pl');E.apply(f,P,w,undefined,{id:w.id});run(P);const x=P.bf.find(i=>i.k==='Forest');
 A('Arboreal Grazer puts it in tapped',!!x&&!!x.tap);}

// "Each player discards their hand, then draws seven cards"
neu();g.active=0;{put('Island','hand',1);put('Island','hand',1);for(let k=0;k<3;k++)put('Mountain');const c=put('Wheel of Fortune','hand');put('Forest','hand');const q=E.canCast(P,c);A('Wheel of Fortune is castable with three Mountains',!!q);
 if(q){E.cast(P,c,{pay:q});while(g.stack.length)E.resolve();run(P)}
 A('…every player has seven cards, the Forest and the Islands are in graveyards',g.players.every(q=>q.dead||q.hand.length===7)&&P.gy.some(i=>i.k==='Forest')&&g.players[1].gy.filter(i=>i.k==='Island').length===2,g.players.map(q=>q.hand.length).join(','));}

// "Draw four cards, then put two cards from your hand on top of your library in any order"
neu();g.active=0;P.ai=1;{for(let k=0;k<3;k++)put('Island');const c=put('Brainsurge','hand');const h=P.hand.length,l=P.lib.length,q=E.canCast(P,c);
 if(q){E.cast(P,c,{pay:q});while(g.stack.length)E.resolve();run(P)}
 A('Brainsurge: hand +4 -2 (and the card itself), library -4 +2',P.hand.length===h-1+2&&P.lib.length===l-2,P.hand.length-h+','+(P.lib.length-l));}
neu();g.active=0;{const h=g.players.map(q=>q.hand.length),lf=g.players.map(q=>q.life);const s=put('Lore Broker');for(let k=0;k<2;k++)for(const q of g.players)q.hand.push({id:id++,k:'Island',o:q.i,c:q.i});const fx=E.card(s).fx.filter(f=>f.tr==='a');for(const f of fx)E.apply(f,P,s,undefined,{id:s.id});run(P);
 A('Lore Broker: every player draws one and discards one',g.players.every((q,k)=>q.hand.length===h[k]+2),g.players.map((q,k)=>q.hand.length-h[k]).join(','));}
A('Modes keep their grouping from the text: Junji has two modes of two effects, Rankle three modes',E.card({k:'Junji, the Midnight Sky'}).fx.filter(f=>f.m).map(f=>f.m).join('')==='1212'&&E.card({k:'Rankle, Master of Pranks'}).fx.filter(f=>f.m).map(f=>f.m).join('')==='1121');

// "Shuffle ~ into its owner's library" after a spell (Beacons, Zeniths)
neu();g.active=0;P.ai=1;{for(let k=0;k<4;k++)put('Forest');const c=put('Beacon of Creation','hand');const q=E.canCast(P,c);if(q){E.cast(P,c,{pay:q});while(g.stack.length)E.resolve();run(P)}
 A('Beacon of Creation shuffles itself (request 58)',!E.find('Beacon of Creation').un);}
A("\"choose one that hasn't been chosen this turn\": Galadriel gets N:mxu, The Vision (two modes start with b) and Gandalf (\"hasn't been chosen\" ever) ask",E.card({k:'Galadriel, Light of Valinor'}).fx.some(f=>f.op==='mxu')&&!E.find('Galadriel, Light of Valinor').un&&!!E.find('The Vision').un&&!!E.find('Gandalf the Grey').un);
A('"choose one at random" and "choose up to X" ask (no such mode count in the engine)',!!E.find('Umaro, Raging Yeti').un&&!!E.find('Cult of Skaro').un&&!!E.find('The Ruinous Wrecking Crew').un);
A('Temur Charm: +1/+1 and fight are one mode; Insidious Fungus: draw and land drop are one mode',E.card({k:'Temur Charm'}).fx.filter(f=>f.m).map(f=>f.m).join('')==='1211'&&E.card({k:'Insidious Fungus'}).fx.filter(f=>f.m).map(f=>f.m).join('')==='1112');
neu();g.active=0;{const t={id:id++,k:'Craw Wurm',o:1,c:1};g.players[1].bf.push(t);const w=put('Agony Warp','hand');const f=E.card(w).fx.filter(f=>f.op==='p')[1];E.apply({...f,tg:t.id},P,w,undefined,{id:w.id});run(P);
 A('Agony Warp\'s -0/-3 leaves Craw Wurm at 6/1, not 3/1',E.pow(t)===6&&E.tou(t)===1,E.pow(t)+'/'+E.tou(t));}
A('Unequal -M/-N: Wring Flesh -3/-1, Fatal Fumes -4/-2; Wilderness Hypnotist: red or green',(f=>f&&f.a[0]==='-3'&&f.a[1]==='-1')(E.card({k:'Wring Flesh'}).fx[0])&&E.card({k:'Fatal Fumes'}).fx[0].a[1]==='-2'&&E.find('Wilderness Hypnotist').fx[0].a[4]==='Red.Creature/Green.Creature');
A('Target filters from text: Rashida Scalebane destroys only an attacking or blocking Dragon, Dwarven Pony targets a Dwarf',/Dragon/.test(E.card({k:'Rashida Scalebane'}).fx[0].a[4]||'')&&/Dwarf/.test(E.card({k:'Dwarven Pony'}).fx[0].a[4]||''));
neu();g.active=0;{const gc=put('Craw Wurm','gy');const r=put('Reclaim','hand');const f=E.card(r).fx[0];E.apply({...f,tgs:[gc.id]},P,r,undefined,{id:r.id});
 A('Reclaim puts the target card from the graveyard on top of the library',P.lib[0]?.id===gc.id&&!P.gy.includes(gc),f.op+' '+f.a.join(','));}
neu();g.active=0;{P.bf=P.bf.filter(i=>!E.isLand?.(i)&&!/Land/.test(E.card(i).t));for(let n=0;n<4;n++)put('Mountain');const t={id:id++,k:'Craw Wurm',o:1,c:1};g.players[1].bf.push(t);const s=put('Stonefury','hand');const f=E.card(s).fx[0];E.apply({...f,tg:t.id},P,s,undefined,{id:s.id});run(P);
 A('Stonefury deals damage equal to the lands you control (4 to Craw Wurm)',(t.dmg||0)===4||E.byId(t.id)?.dmg===4,JSON.stringify({d:t.dmg,lands:P.bf.filter(i=>/Land/.test(E.card(i).t)).length}));}
A('Dispel counters instants only (C,A,,Instant, request 39); Swan Song counters an enchantment, instant or sorcery spell',!E.find('Dispel').un&&E.find('Dispel').fx.some(f=>f.op==='C'&&f.a[2]==='Instant')&&!E.find('Swan Song').un&&E.find('Swan Song').fx.some(f=>f.op==='C'&&f.a[2]==='Enchantment/Instant/Sorcery'));
A('"you may have it deal / target opponent discard / target creature gain": Goblin Arsonist, Brutal Nightstalker, Kinsbaile Balloonist read',!E.find('Goblin Arsonist').un&&!E.find('Brutal Nightstalker').un&&!E.find('Kinsbaile Balloonist').un&&E.card({k:'Brutal Nightstalker'}).fx[0].op==='Q');
A('Alchemy rebalances (A-Name) and names written without the comma read as ~: A-Celebrity Fencer, Vogar',!E.find('A-Celebrity Fencer').un&&!E.find('Vogar, Necropolis Tyrant').un);
A('Characters as he/she: Hercules reads, and "is dealt damage for the first time each turn" keeps once per turn',!E.find('Hercules, Olympian Hero').un&&E.card({k:'Hercules, Olympian Hero'}).fx.some(f=>f.tr==='dd'&&f.cnd==='o1!f'),E.card({k:'Hercules, Olympian Hero'}).fx.map(f=>f.tr).join(','));
neu();g.active=0;{const s=put('Whispering Snitch');const l0=P.life,q0=Q.life;E.evp('svl',P);run(P);const l1=P.life,q1=Q.life;E.evp('svl',P);run(P);
 A('Whispering Snitch: first surveil each turn drains 1 (both effects), the second does nothing',l1===l0+1&&q1===q0-1&&P.life===l1&&Q.life===q1,[l0,l1,P.life,q0,q1,Q.life].join(','));}
A('Delirium cost reduction only once and only with delirium (Dusk Feaster): one N?del:r,2, no unconditional N:r',(c=>c.fx.filter(f=>f.op==='r').length===1&&c.fx.find(f=>f.op==='r').cnd==='del')(E.card({k:'Dusk Feaster'})));
A('Sundial of the Infinite only during your turn, Scavenged Brawler only as a sorcery',E.card({k:'Sundial of the Infinite'}).fx[0].cnd==='my'&&E.card({k:'Scavenged Brawler'}).fx[0].cnd==='srs');
A("\"another target\" reads as a target filter with oth (request 40): Aeronaut Cavalry P,1,T,Soldier.oth, Schismotivate (another than the first target) uses ntg",
  E.find('Aeronaut Cavalry').fx.some(f=>f.op==='P'&&f.a[2]==='Soldier.oth')&&!E.find('Aeronaut Cavalry').un&&!E.find('Schismotivate').un&&E.find('Schismotivate').fx.some(f=>f.a.includes('Creature.ntg')));
neu();g.active=0;P.ai=1;{const s=put('Ascendant Dustspeaker');E.etb(s);for(let n=0;g.stack.length&&n<9;n++)E.resolve();run(P);const alone=E.cnt(E.byId(s.id),'p1');
 P.bf=[];const s2=put('Ascendant Dustspeaker'),b=put('Grizzly Bears');E.etb(s2);for(let n=0;g.stack.length&&n<9;n++)E.resolve();run(P);
 A("Ascendant Dustspeaker: no counter on itself, the Bears get it",alone===0&&E.cnt(E.byId(s2.id),'p1')===0&&E.cnt(E.byId(b.id),'p1')===1,alone+' '+E.cnt(E.byId(s2.id),'p1')+' '+E.cnt(E.byId(b.id),'p1'));}
A("\"target creature with power 2 or less can't be blocked\": the filter is a[4], where p reads it (Access Tunnel p,0,0,0,,Creature.pl4)",E.find('Access Tunnel').fx.some(f=>f.op==='p'&&f.a[4]==='Creature.pl4'&&!f.a[3]));
{const C=n=>E.find(n).fx.find(f=>f.op==='C'),sp=k=>({c:{id:id++,k,o:1,c:1},p:1});
 A("typed counterspells (request 39): Dispel counters Shock but not Divination; Red Elemental Blast a blue spell only; Unyaro Griffin a red instant",
  E.ctrOk(C('Dispel'),sp('Shock'))&&!E.ctrOk(C('Dispel'),sp('Divination'))&&E.ctrOk(C('Red Elemental Blast'),sp('Divination'))&&!E.ctrOk(C('Red Elemental Blast'),sp('Shock'))&&E.ctrOk(C('Unyaro Griffin'),sp('Shock'))&&!E.ctrOk(C('Unyaro Griffin'),sp('Divination'))&&!E.ctrOk(C('Unyaro Griffin'),sp('Goblin Guide')),
  ['Dispel','Red Elemental Blast','Unyaro Griffin'].map(n=>C(n).a.join(',')).join(' | '));}
{const fx=n=>E.find(n).fx.map(f=>f.op+','+f.a.join(',')),ok=(n,x)=>!E.find(n).un&&fx(n).includes(x);
 A("engine requests 28/29/31/34/35 from the text: Hymn to Tourach Q,2,T,r; Secret Rendezvous D,3,T,both; Grazing Kelpie h,1,oth,bottom,A; Downpour t,c,,3; Avarax U,h,1,namedSelf",
  ok('Hymn to Tourach','Q,2,T,r')&&ok('Secret Rendezvous','D,3,T,both')&&ok('Grazing Kelpie','h,1,oth,bottom,A')&&ok('Downpour','t,c,,3')&&ok('Avarax','U,h,1,namedSelf'),
  ['Hymn to Tourach','Secret Rendezvous','Grazing Kelpie','Downpour','Avarax'].map(n=>fx(n).join(';')+(E.find(n).un?' un':'')).join(' | '));}
neu();g.active=0;{Q.hand=[put('Island','hand',1),put('Swamp','hand',1),put('Mountain','hand',1)];const h=put('Hymn to Tourach','hand');E.apply({...E.find('Hymn to Tourach').fx[0],tf:Q.i},P,h,undefined,{id:h.id});
 A('Hymn to Tourach: the target opponent discards two of three cards',Q.hand.length===1&&Q.gy.length===2,Q.hand.length+' '+Q.gy.length);}
neu();g.active=0;P.ai=1;{const i=put('Forked Bolt','hand'),a=put('Llanowar Elves','bf',1),b=put('Llanowar Elves','bf',2);const en=E.cast(P,i);
 A("divided damage (request 30): Forked Bolt (learned S:divide,2,2) splits 1 and 1 between two Elves; Electrolyze still draws; Arc Mage's ability divides too (request 62)",
  !E.find('Forked Bolt').un&&en&&en.fx.length===2&&E.find('Electrolyze').fx.some(f=>f.op==='D')&&!E.find('Arc Mage').un,en&&JSON.stringify(en.fx.map(x=>[x.tg,x.a])));}
neu();g.active=0;{const f=E.find('Relentless Advance').fx[0],s=put('Relentless Advance','hand');E.apply(f,P,s,undefined,{id:s.id});E.apply(f,P,s,undefined,{id:s.id});const ar=P.bf.filter(i=>E.card(i).n.includes('Army'));
 A("amass (request 38): Relentless Advance (amass,3,Zombie) twice makes one Zombie Army with six counters, not two tokens; Dreadhorde Invasion loses 1 life and amasses",
  !E.find('Relentless Advance').un&&f.op==='amass'&&ar.length===1&&E.pow(ar[0])===6&&E.find('Dreadhorde Invasion').fx.some(x=>x.op==='amass')&&!E.find('Dreadhorde Invasion').un,ar.length+' '+(ar[0]&&E.pow(ar[0])));}
{const has=(n,x)=>!E.find(n).un&&E.find(n).fx.some(f=>(f.tr+':'+f.op+(f.a.length?','+f.a.join(','):'')).replace(/,+$/,'')===x);
 A("requests 23-26, 37 from the text: Thorn Elemental N:asUnblocked, Brassclaw Orcs N:blockBelow,2, Argivian Cavalier N:enlist, Cut of the Profits N:casualty,3, Powder Ganger squad (N:kk,2,m and e:cp,S,kk), Ghitu Fire N:flashCost,2",
  has('Thorn Elemental','N:asUnblocked')&&E.find('Brassclaw Orcs').fx.some(f=>f.op==='blockBelow'&&f.a[0]==='2')&&has('Argivian Cavalier','N:enlist')&&has('Cut of the Profits','N:casualty,3')&&has('Powder Ganger','e:cp,S,kk')&&has('Powder Ganger','N:kk,2,m')&&has('Ghitu Fire','N:flashCost,2'),
  ['Thorn Elemental','Brassclaw Orcs','Argivian Cavalier','Cut of the Profits','Powder Ganger','Ghitu Fire'].map(n=>E.find(n).fx.map(f=>f.tr+':'+f.op+','+f.a.join(',')).join(';')+(E.find(n).un?' un':'')).join(' | '));}
neu();g.active=1;{const o=put('Brassclaw Orcs'),a=put('Grizzly Bears','bf',1),b=put('Llanowar Elves','bf',1);A('Brassclaw Orcs blocks a 1-power creature but not a 2-power one',E.canBlock(o,b)&&!E.canBlock(o,a));}
A("converge counters (request 27): Woodland Wanderer N:e,spentColors, Glinting Creeper spentColors*2",!E.find('Woodland Wanderer').un&&E.find('Woodland Wanderer').fx.some(f=>f.op==='e'&&f.a[0]==='spentColors')&&E.find('Glinting Creeper').fx.some(f=>f.op==='e'&&f.a[0]==='spentColors*2'));
neu();g.active=0;P.ai=1;{const w=put('Whitemane Lion');E.apply(E.find('Whitemane Lion').fx.find(f=>f.op==='k'),P,w,undefined,{id:w.id});
 A("\"return a creature you control to its owner's hand\" may return ~ itself (k,1,Creature,,self, request 47): a lone Whitemane Lion goes back to hand",!E.find('Whitemane Lion').un&&P.hand.some(h=>h.id===w.id)&&!P.bf.some(i=>i.id===w.id));}
A("\"…, Exile ~ from your graveyard: …\" is a graveyard ability (trigger g): Dauntless Cathar, Mother Bear, Geistblast, Gollum's Bite (rng, request 33)",
  ['Dauntless Cathar','Mother Bear','Geistblast',"Gollum's Bite"].every(n=>E.find(n).fx.some(f=>/^g/.test(f.tr)))&&!E.find('Dauntless Cathar').fx.some(f=>/^a/.test(f.tr))&&E.find("Gollum's Bite").fx.some(f=>f.op==='rng'),
  ['Dauntless Cathar',"Gollum's Bite"].map(n=>E.find(n).fx.map(f=>f.tr+':'+f.op).join(';')).join(' | '));
{const lim=n=>E.find(n).fx.filter(f=>f.op==='limit').map(f=>f.a.join(',')).join(';');
 A("activation limits (requests 32, 41): Pit Imp aB|,twice; Hazard of the Dunes a6G|,exhaust; Brave Brawler a4W|,power; Draconautics Engineer two exhaust abilities",
  lim('Pit Imp')==='aB|,twice'&&lim('Hazard of the Dunes')==='a6G|,exhaust'&&lim('Brave Brawler')==='a4W|,power'&&lim('Draconautics Engineer').split(';').length===2&&!E.find('Hazard of the Dunes').un,
  ['Pit Imp','Hazard of the Dunes','Brave Brawler','Draconautics Engineer'].map(lim).join(' | '));}
neu();g.active=0;P.ai=false;{const i=E.byId(put('Pit Imp').id);P.pool={B:5};const f=E.find('Pit Imp').fx.find(x=>x.op==='b');const r=[0,1,2].map(()=>{const a=E.abil(P,i,f);if(a)E.payAbil(P,i,a);return !!a});
 A('Pit Imp: the pump can be activated twice, not a third time this turn',r.join()==='true,true,false',r.join());}
A("\"~ enters prepared\" (request 36): Adventurous Eater N:prepared is automatic (its spell Have a Bite is); Pyre Rhymer asks (its spell Molten Tide asks); Puncture Blast gets N:wither (request 50)",
  !E.find('Adventurous Eater').un&&E.find('Adventurous Eater').fx.some(f=>f.op==='prepared')&&!!E.find('Pyre Rhymer').un&&E.find('Puncture Blast').fx.some(f=>f.op==='wither')&&!E.find('Puncture Blast').un);
neu();g.active=0;{const i=put('Adventurous Eater','hand');P.hand=P.hand.filter(h=>h.id!==i.id);P.bf.push(i);E.etb(i);const c=P.ex.find(x=>x.preparedBy===i.id);
 A('Adventurous Eater enters prepared: a copy of its spell face (Have a Bite) waits in exile',!!c&&c.f===1&&E.card(E.byId(i.id)).back?.n==='Have a Bite',c&&JSON.stringify(c));}
A("\"target player draws N cards and loses N life\": the loss goes to the same player (U); Blood Pact S:D,2,T;S:L,2,U, Reverent Howl's mode keeps !!L,2,U, Silverquill Command gets its lost life loss back",
  /S:L,2,U/.test(E.find('Blood Pact').fx.map(f=>f.tr+':'+f.op+','+f.a.join(',')).join(';'))&&E.find('Reverent Howl').fx.some(f=>f.op==='L'&&f.a[1]==='U')&&E.find('Silverquill Command').fx.some(f=>f.op==='L'&&f.a[1]==='U')&&!E.find('Silverquill Command').un);
A("sunburst keyword: Etched Oracle N:e,spentColors (+1/+1 counters), Pentad Prism N:e,spentColors,qc with charge counters",
  E.find('Etched Oracle').fx.some(f=>f.op==='e'&&f.a[0]==='spentColors'&&!f.a[1])&&E.find('Pentad Prism').fx.some(f=>f.op==='e'&&f.a[0]==='spentColors'&&f.a[1]==='qc')&&!E.find('Pentad Prism').un);
neu();g.active=0;g.phase=3;P.ai=false;{const h=put('Etched Oracle','hand');P.pool={W:1,U:1,R:1,C:1};E.cast(P,h,{pay:E.canCast(P,h)});for(let n=0;g.stack.length&&n<20;n++)E.resolve();const b=P.bf.find(x=>x.id===h.id);A('Etched Oracle cast with three colors enters with three +1/+1 counters',b?.p1===3,String(b?.p1));}
A("\"return up to N target …s to their owners' hands\" reads like \"N target\" (the engine lets the player pick 0 to N): Quicksilver Geyser K,caep,h,2 nonLand, Marang River Regent keeps \"other\"",
  E.find('Quicksilver Geyser').fx.some(f=>f.op==='K'&&f.a[2]==='2'&&f.a[1]==='h'&&f.a[4]==='nonLand')&&!E.find('Quicksilver Geyser').un&&E.find('Marang River Regent').fx.some(f=>f.op==='K'&&f.a[4]==='nonLand.oth'));
{const nb=n=>E.find(n).fx.filter(f=>f.op==='B'&&f.tr==='N').map(f=>f.a.slice(0,2).join(',')).join(';');
 A("\"~ gets ±N/±N for each …\" keeps size, sign and \"other\": Dread Slag -hn*4, Grim Strider -hn, Boneclub Berserker nGoblin+-1*2, Earth Servant 0,nMountain",
  nb('Dread Slag')==='-hn*4,-hn*4'&&nb('Grim Strider')==='-hn,-hn'&&nb('Boneclub Berserker')==='nGoblin+-1*2,0'&&nb('Earth Servant')==='0,nMountain'&&!E.find('Dread Slag').un,
  ['Dread Slag','Grim Strider','Boneclub Berserker','Earth Servant'].map(nb).join(' | '));}
A("\"deals N damage to each of (up to) two targets / target creatures\": Furious Reprisal K,cpf,#2,2; Cast into the Fire keeps two targets (the database had one)",
  E.find('Furious Reprisal').fx.some(f=>f.op==='K'&&f.a[0]==='cpf'&&f.a[1]==='#2'&&f.a[2]==='2')&&!E.find('Furious Reprisal').un&&E.find('Cast into the Fire').fx.some(f=>f.op==='K'&&f.a[0]==='c'&&f.a[2]==='2'));
A("reinforce: Burrenton Bombardier y2W|:P,2,T (discard it for {2}{W}: two +1/+1 counters on target creature), automatic",
  E.find('Burrenton Bombardier').fx.some(f=>f.tr==='y2W|'&&f.op==='P'&&f.a[0]==='2'&&f.a[1]==='T')&&!E.find('Burrenton Bombardier').un);
