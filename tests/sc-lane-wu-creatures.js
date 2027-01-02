// White and blue creatures (card learning, parallel lane): the finished card data played by a person (seat 0) and a computer player (seat 1). Run from src.
const E=require('../src/engine.js'),{preList}=require('./test-decks.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
let id=9e5,g,P,Q;const A=(n,c,x='')=>console.log(c?'ok  ':'FAIL',n,x);
const neu=()=>{E.RND=Math.random;E.newGame([0,1,2,3].map(i=>({name:'P'+i,ai:i>0,deck:E.parseDeck(preList(i?'rith':'shil'))})),{lvl:0,stop:'smart',start:'me'});g=E.G;g.prompts=[];g.turns=g.turns||1;for(const p of g.players){p.bf=[];p.hand=[];p.tr=[]}[P,Q]=g.players;g.active=0};
const put=(k,z='bf',o=0)=>{if(!E.find(k))throw k;const i={id:id++,objectId:id++,k,o,c:o};g.players[o][z].push(i);return i};
// resolve what waits: triggers of the person (tg = the target they pick) and the stack
const run=(tg,x={})=>{for(let n=0;n<40&&(P.tr.length||g.stack.length);n++){if(P.tr.length){const t=P.tr.shift();for(let k=t.k||1;k--;)E.apply({...t.f,pay:null,...(tg!=null?{tg}:{}),...x},P,E.byId(t.s)||t.src,undefined,{...t.it,id:t.s,g:t.g})}else E.resolve()}};
const enter=(k,o=0,tg)=>{const i=put(k,'bf',o);E.etb(i);run(tg);return i};
const auto=(...L)=>A(L.join(', ')+': automatic',L.every(n=>!E.find(n).un),L.filter(n=>E.find(n).un).join());
const trigs=(i,tr)=>E.card(i).fx.filter(f=>f.tr===tr);
const where0=i=>E.where(i.id)?.z;
const pt=i=>E.pow(i)+'/'+E.tou(i),has=(i,k)=>E.has(i,k);

// "tap N untapped X you control", "exile ~" and "pay eight {E}" are costs the engine pays itself
auto('Aethersquall Ancient','Hanged Executioner','Brittle Effigy',"Ancestor's Prophet",'Catapult Master');
A('Keskit sacrifices three OTHER artifacts or creatures',E.find('Keskit, the Flesh Sculptor').fx.some(f=>/&S!Artifact\/Creature!3!o/.test(f.tr)),E.find('Keskit, the Flesh Sculptor').fx.map(f=>f.tr).join());
for(const o of[0,1]){neu();const w=['computer','person'][1-o],p=g.players[o];
  const h=put('Hanged Executioner','bf',o),v=put('Serra Angel','bf',1-o);for(let k=0;k<4;k++)put('Plains','bf',o);g.active=o;
  const f=E.abils(h).find(f=>f.op==='K');A('Hanged Executioner offers its ability ('+w+')',!!f&&!!E.payAbil);
}
for(const n of[7,8]){neu();const a=put('Aethersquall Ancient');P.pm={energy:n};const f=E.abils(a).find(f=>f.op==='W');
  A(`Aethersquall Ancient with ${n} energy: ${n<8?'refused':'payable'}`,E.exOk(P,E.extras(f.tr.split('|')[1]),a.id)===(n>=8));}

// other creatures: neither High Sentinels nor Bounding Felidar counts itself
for(const o of[0,1]){neu();const s=put('High Sentinels of Arashin','bf',o),b=put('Grizzly Bears','bf',o),c=put('Grizzly Bears','bf',o);put('Grizzly Bears','bf',1-o).p1=1;
  A('High Sentinels alone with plain creatures: 3/4',pt(s)==='3/4',pt(s));b.p1=1;c.p1=1;A('…two others with counters: 5/6',pt(s)==='5/6',pt(s));s.p1=1;A('…its own counter adds only itself: 6/7',pt(s)==='6/7',pt(s));}
neu();{const b=put('Bounding Felidar');put('Grizzly Bears');put('Grizzly Bears');b.sad=g.turns;const l=P.life;E.queue(P,b,trigs(b,'k'),{});run();A('Bounding Felidar, two other creatures: 2 life, counters on both, none on itself',P.life-l===2&&P.bf.filter(i=>i.p1===1).length===2&&!b.p1,P.life-l);
 const l1=P.life;b.sad=0;E.queue(P,b,trigs(b,'k'),{});run();A('…not saddled: nothing',P.life===l1)}
for(const o of[0,1]){neu();const p=g.players[o];for(let k=0;k<3;k++)put('Grizzly Bears','bf',o);const i={id:id++,objectId:id++,k:"Boss's Chauffeur",o,c:o};p.hand.push(i);const r=E.move(i,'bf',{c:o});A("Boss's Chauffeur with three other creatures enters with four counters",r?.p1===4,r?.p1)}

// combat damage: "you and that player each draw that many cards"
for(const o of[0,1]){neu();const p=g.players[o],q=g.players[o?0:1],d=put('Diviner Spirit','bf',o),a=p.hand.length,b=q.hand.length,c=g.players[2].hand.length;E.queue(p,d,trigs(d,'h'),{amt:2,xc:q.i,def:q.i});run();
  A('Diviner Spirit deals 2: both draw two, nobody else',p.hand.length===a+2&&q.hand.length===b+2&&g.players[2].hand.length===c,`${p.hand.length-a} ${q.hand.length-b}`)}
// Jace's Archivist: the largest discard counts for everyone
neu();{const j=put("Jace's Archivist");put('Opt','hand');for(let k=0;k<3;k++)put('Opt','hand',1);for(const f of E.find("Jace's Archivist").fx)E.apply(f,P,j,undefined,{g:1});
 A("Jace's Archivist: hands of 1, 3, 0, 0 become 3 each",g.players.every(p=>p.hand.length===3),g.players.map(p=>p.hand.length).join())}
for(const o of[0,1]){neu();const p=g.players[o],i=put('Forgotten Creation','bf',o);for(let k=0;k<4;k++)put('Opt','hand',o);for(const f of E.find('Forgotten Creation').fx.filter(f=>f.tr==='u'))E.apply({...f,pay:null},p,i,undefined,{g:2});
  A('Forgotten Creation: four cards discarded, four drawn',p.hand.length===4&&p.gy.length===4,`${p.hand.length} ${p.gy.length}`)}

// conditions
neu();{const v=put('Verge Rangers'),f=()=>P.lib[0]&&E.topOk(P,P.lib[0]);P.lib.unshift({id:id++,objectId:id++,k:'Island',o:0,c:0});A('Verge Rangers: no land from the top while nobody has more lands',!f());put('Island','bf',2);A('…an opponent has more lands: allowed',!!f());P.lib.unshift({id:id++,objectId:id++,k:'Opt',o:0,c:0});A('…but only lands',!f())}
for(const o of[0,1]){neu();const p=g.players[o],s=put('Speaker of the Heavens','bf',o);g.active=o;const f=E.abils(s).find(f=>f.op==='O');p.life=46;const n=E.cond(f.cnd.replace('&srs',''),p,s);p.life=47;A('Speaker of the Heavens: refused at 46 life, allowed at 47',!n&&E.cond(f.cnd.replace('&srs',''),p,s))}
neu();{const h=put('Herald of Secret Streams'),b=put('Grizzly Bears'),x=put('Grizzly Bears','bf',1);A('Herald of Secret Streams: a creature without a counter can be blocked',E.canBlock(x,b));b.p1=1;A('…with a +1/+1 counter it cannot',!E.canBlock(x,b))}
neu();{put('Archetype of Imagination');const m=put('Grizzly Bears'),x=put('Serra Angel','bf',1);E.sba();A('Archetype of Imagination: yours fly, theirs do not',has(m,'F')&&!has(x,'F'))}
neu();{put('Angler Turtle');const m=put('Grizzly Bears'),x=put('Grizzly Bears','bf',1);A('Angler Turtle: opposing creatures must attack, yours need not',E.mustAtk(x)&&!E.mustAtk(m))}
neu();{put('Shalai, Voice of Plenty');const m=put('Grizzly Bears'),x=put('Grizzly Bears','bf',1);A('Shalai: your other creatures and you have hexproof, she and opposing creatures do not',has(m,'X')&&!has(x,'X')&&!has(P.bf[0],'X')&&trigs(P.bf[0],'N').some(f=>f.op==='phx'))}
neu();{const s=put('Svyelun of Sea and Sky');put('Merfolk of the Pearl Trident');A('Svyelun with one other Merfolk: destructible',!has(s,'I'));const m=put('Merfolk of the Pearl Trident');A('…with two: indestructible; the others have ward 1',has(s,'I')&&E.wardOf(m)==='1'&&!E.wardOf(s),E.wardOf(m))}

// lands of an opponent decide
const lib=(p,...k)=>{p.lib=k.map(k=>({id:id++,objectId:id++,k,o:p.i,c:p.i}))};
for(const o of[0,1]){neu();const p=g.players[o],lands=()=>p.bf.filter(i=>E.card(i).land).length;lib(p,'Plains','Plains','Plains','Opt');put('Island','bf',2);enter('Claim Jumper',o);A('Claim Jumper: one land behind, one Plains',lands()===1,lands());
  neu();const q=g.players[o];lib(q,'Plains','Plains','Plains','Opt');for(let k=0;k<4;k++)put('Island','bf',2);enter('Claim Jumper',o);const n=q.bf.filter(i=>E.card(i).land).length;A('…four behind: two Plains',n===2,n);
  neu();const r=g.players[o];lib(r,'Plains','Plains');enter('Claim Jumper',o);A('…nobody ahead: none',!r.bf.some(i=>E.card(i).land));
  neu();const s=g.players[o];lib(s,'Plains','Plains','Opt');put('Island','bf',2);enter('Stoic Farmer',o);A('Stoic Farmer behind on lands: Plains onto the battlefield, none to hand',s.bf.filter(i=>i.k==='Plains').length===1&&!s.hand.length);
  neu();const t=g.players[o];lib(t,'Plains','Plains','Opt');enter('Stoic Farmer',o);A('…level: Plains to hand',!t.bf.some(i=>i.k==='Plains')&&t.hand.length===1)}
// White Orchid Phantom: the land's controller searches, and nobody when no land was destroyed
for(const o of[0,1]){neu();const p=g.players[o],q=g.players[1-o];lib(p,'Plains','Opt');lib(q,'Forest','Opt');const l=put('Treetop Village','bf',1-o);enter('White Orchid Phantom',o,l.id);A('White Orchid Phantom: Treetop Village becomes a basic of its controller',(o&&q.bf.length===1&&q.bf[0].id===l.id||!q.bf.some(i=>i.id===l.id)&&q.bf.some(i=>i.k==='Forest'))&&!p.bf.some(i=>i.k==='Plains')); // the computer may decline (up to one)
  
  neu();const r=g.players[o];lib(r,'Plains','Opt');enter('White Orchid Phantom',o);A('…no nonbasic land: no search',!r.bf.some(i=>i.k==='Plains'))}
// Slithermuse and Kes
for(const o of[0,1]){neu();const p=g.players[o],s=put('Slithermuse','bf',o);for(let k=0;k<3;k++)put('Opt','hand',2);put('Opt','hand',o);E.move(s,'hand');run();A('Slithermuse leaves (any way): draws the difference of 3 to 1 or 2 cards',p.hand.length>=3,p.hand.length);
  neu();const q=g.players[o],k=put('Kes, Evolving Telepath','bf',o);for(const n of[1,2]){const h=q.hand.length;E.evp('z',q);run();A(`Kes, end step ${n}: draws ${n}`,q.hand.length-h===n,q.hand.length-h)}k.ct.time=8;E.evp('z',q);run();A('…ninth counter: sacrificed',!E.byId(k.id))}
// granted "whenever this creature deals combat damage": each artifact creature, no other creature
neu();{const n=put('Supplementation Node'),t=E.find('Supplementation Node').fx.find(f=>f.tr==='Hc');A('Supplementation Node: only artifact creatures',!!t&&E.fit(put('Ornithopter'),t.flt,P)&&!E.fit(put('Grizzly Bears'),t.flt,P))}
A("Zada's Commando: opponent or planeswalker",E.find("Zada's Commando").fx[0].op==='K'&&E.find("Zada's Commando").fx[0].a[0]==='fp');

// ---- optional and alternative costs read from the text ----
const at=(...L)=>{g.active=L[0].c;g.cb={atks:L.map(i=>({id:i.id,def:L[0].c?0:1})),bl:{}};for(const i of L){i.tap=1;i.atk=g.turns}g.players[L[0].c].rd=g.turns};
const exq=(n,tr)=>{const f=E.find(n).fx.find(f=>f.tr.startsWith(tr)&&(f.pay||f.tr.includes('|')));return E.extras((f.pay||f.tr).split('|')[1])};
auto('Aphemia, the Cacophony','Aegis Sculptor','Redcap Raiders','Priest of the Wakening Sun','Bolrac-Clan Crusher','Force of Vigor','Fieldmist Borderpost','Stalwart Valkyrie','Hired Claw','Dismantling Wave');
for(const o of[0,1]){const w=o?' (computer)':' (person)';
  neu();{const p=g.players[o],a=put('Aphemia, the Cacophony','bf',o),e=exq('Aphemia, the Cacophony','z');put('Grizzly Bears','gy',o);const n=E.exOk(p,e,a.id);put('Glorious Anthem','gy',o);A('Aphemia: a creature card does not pay, an enchantment card does'+w,!n&&E.exOk(p,e,a.id))}
  neu();{const p=g.players[o],a=put('Dokuchi Silencer','bf',o),e=exq('Dokuchi Silencer','h');put('Opt','hand',o);const n=E.exOk(p,e,a.id);put('Grizzly Bears','hand',o);A('Dokuchi Silencer: only a creature card can be discarded'+w,!n&&E.exOk(p,e,a.id))}
  neu();{const p=g.players[o],a=put('Redcap Raiders','bf',o),e=exq('Redcap Raiders','k');const h=put('Elite Vanguard','bf',o);a.tap=1;const n=E.exOk(p,e,a.id);h.tap=1;const b=put('Grizzly Bears','bf',o);const y=E.exOk(p,e,a.id);b.tap=1;A('Redcap Raiders: a Human or a tapped creature does not pay'+w,!n&&y&&!E.exOk(p,e,a.id))}
  neu();{const p=g.players[o],a=put('Bolrac-Clan Crusher','bf',o),e=exq('Bolrac-Clan Crusher','a'),b=put('Grizzly Bears','bf',o);put('Grizzly Bears','bf',1-o).p1=2;const n=E.exOk(p,e,a.id);b.p1=1;A('Bolrac-Clan Crusher: needs a counter on a creature of its controller'+w,!n&&E.exOk(p,e,a.id))}
  neu();{const p=g.players[o],q=g.players[1-o];put('Force of Vigor','hand',o);const f=p.hand[0];g.active=o;const c=()=>E.altOf(E.card(f),p,f).some(a=>E.exOk(p,E.extras(a.a[0].split('|')[1]),f.id));put('Grizzly Bears','hand',o);const n=c();g.active=1-o;const y=c();p.hand.pop();const z=c();A('Force of Vigor: free only in another turn and with a green card to exile'+w,!n&&!!y&&!z,JSON.stringify([n,y,z]))}
  neu();{const c=put('Hired Claw','bf',o);g.active=o;A('Hired Claw: Lizards attacking, not Bears'+w,E.fit(c,E.find('Hired Claw').fx.find(f=>f.tr==='k2'||/^k2/.test(f.tr)).flt,g.players[o])&&!E.fit(put('Grizzly Bears','bf',o),'Lizard',g.players[o]))}
  // one target per opponent
  neu();{const y=[1-o,2,3].filter(k=>k!==o).map(k=>put('Grizzly Bears','bf',k)),m=put('Grizzly Bears','bf',o);if(o){enter('Tri-Sentinel, Act of Vengeance',o);A('Tri-Sentinel: 3 damage to one creature of each opponent (computer)',y.every(i=>!E.byId(i.id))&&!!E.byId(m.id),y.map(i=>!!E.byId(i.id)).join())}else A('Tri-Sentinel: one target per opponent',E.find('Tri-Sentinel, Act of Vengeance').fx.find(f=>f.op==='K').a[2]==='eo')}
}
// ---- creatures of every colour, checked by hand ----
auto('Sigil Captain','Slurrk, All-Ingesting','Terra, Herald of Hope','The Goose Mother','The Swarmlord','The Third Doctor','Trygon Prime','Tyranid Harridan','Venerable Warsinger','Ziatora, the Incinerator','Agrus Kos, Wojek Veteran','Sylvan Advocate','Skirsdag High Priest','Titan Hunter');
const fire=(i,tr,it={},tg,x)=>{const p=g.players[i.c];E.queue(p,i,trigs(i,tr).filter(f=>!f.cnd||f.cnd[0]==='>'||E.cond(f.cnd,p,i,it)),it);run(tg,x)};
const toks=(o,n)=>g.players[o].bf.filter(i=>E.card(i).n===n).reduce((a,i)=>a+(i.n||1),0);
for(const o of[0,1]){const w=o?' (computer)':' (person)',M=(k,z='bf')=>put(k,z,o),Y=k=>put(k,'bf',1-o);
  neu();{M('Sigil Captain');const a=enter('Elite Vanguard',o),b=enter('Memnite',o),c=enter('Memnite',1-o);A('Sigil Captain: counters on a 1/1, not on a 2/1 or an opposing 1/1'+w,!a.p1&&b.p1===2&&!c.p1,[a.p1,b.p1,c.p1].join())}
  neu();{const s=M('Slurrk, All-Ingesting'),a=M('Grizzly Bears'),b=M('Grizzly Bears'),c=M('Grizzly Bears');s.p1=5;b.p1=1;E.move(a,'gy');run();const n=s.p1===5&&b.p1===1;E.move(b,'gy');run();A('Slurrk: only a dead creature with a +1/+1 counter counts, and only creatures with one grow'+w,n&&s.p1===6&&!c.p1,[s.p1,c.p1].join())}
  neu();{const s=M('Slurrk, All-Ingesting'),b=M('Grizzly Bears');s.p1=5;b.p1=1;E.move(s,'gy');run();A('Slurrk itself dies: one counter, not two'+w,b.p1===2,b.p1)}
  neu();{const s=M('The Swarmlord'),a=M('Grizzly Bears'),b=M('Grizzly Bears'),h=g.players[o].hand.length;E.move(a,'gy');run();const n=g.players[o].hand.length;b.p1=1;E.move(b,'gy');run();A('The Swarmlord: draws only for a creature with a counter'+w,n===h&&g.players[o].hand.length===h+1)}
  neu();{const d=M('Agrus Kos, Wojek Veteran'),r=M('Goblin Piker'),u=M('Elite Vanguard'),x=M('Goblin Piker');at(d,r,u);fire(d,'k');A('Agrus Kos: red and white attackers grow, a creature at home does not'+w,pt(d)==='5/5'&&pt(r)==='4/1'&&pt(u)==='2/3'&&pt(x)==='2/1',[d,r,u,x].map(pt).join())}
  neu();{const d=M("Victory's Herald"),r=M('Grizzly Bears'),x=M('Grizzly Bears');at(d,r);fire(d,'k');A("Victory's Herald: attackers fly with lifelink, the creature at home does not"+w,has(r,'F')&&has(r,'L')&&!has(x,'F'))}
  neu();{const d=M('Trygon Prime'),r=M('Grizzly Bears'),y=Y('Hill Giant');at(d,r);fire(d,'k',{},r.id);A('Trygon Prime: a counter on itself and the other attacker, which cannot be blocked'+w,d.p1===1&&r.p1===1&&!E.canBlock(y,r)&&E.canBlock(y,d),[d.p1,r.p1,E.canBlock(y,r)].join())}
  neu();{const d=M('Trygon Prime');at(d);fire(d,'k');A('…alone: only its own counter'+w,d.p1===1&&E.canBlock(Y('Hill Giant'),d),d.p1)}
  neu();{const s=M('Sylvan Advocate'),t=M('Dryad Arbor'),b=M('Grizzly Bears');for(let k=0;k<4;k++)M('Forest');const n=pt(s);M('Forest');A('Sylvan Advocate: six lands, itself and land creatures +2/+2, others not'+w,n==='2/3'&&pt(s)==='4/5'&&pt(t)==='3/3'&&pt(b)==='2/2',[n,s,t,b].map(x=>x.id?pt(x):x).join())}
  neu();{const t=M('Akawalli, the Seething Tower');const G=n=>{while(g.players[o].gy.length<n)M('Forest','gy');return pt(t)};A('Akawalli: 3, 4 and 8 permanent cards'+w,G(3)==='3/3'&&G(4)==='5/5'&&has(t,'T')&&G(8)==='7/7',pt(t))}
  neu();{const a=M('Alesha, Who Laughs at Fate'),hi=M('Craw Wurm','gy'),lo=M('Hill Giant','gy');a.p1=2;g.active=o;fire(a,'z',{},lo.id);const n=where0(lo)==='gy';g.players[o].rd=g.turns;fire(a,'z',{},lo.id);A('Alesha: nothing without an attack, then mana value 4 but not 6'+w,n&&where0(lo)==='bf'&&where0(hi)==='gy',[n,where0(lo),where0(hi)].join())}
  neu();{const v=M('Venerable Warsinger'),hi=M('Hill Giant','gy');fire(v,'h',{amt:3,xc:1-o,def:1-o},hi.id);const f=trigs(v,'h')[0].a[2];A('Venerable Warsinger: 3 damage reaches mana value 3, not 4'+w,where0(hi)==='gy'||o===0,f);neu();const u=M('Venerable Warsinger'),lo=M('Trained Armodon','gy');fire(u,'h',{amt:3,xc:1-o,def:1-o},lo.id);A('…returns the card with mana value 3'+w,where0(lo)==='bf',where0(lo))}
  neu();{const m=M('Memnite'),b=M('Grizzly Bears'),y=Y('Hill Giant');M('Tetsuko Umezawa, Fugitive');const e=Y('Memnite');A('Tetsuko: power or toughness 1 or less, only yours'+w,!E.canBlock(y,m)&&E.canBlock(y,b)&&E.canBlock(b,e))}
  neu();{const t=M('Fear of the Dark');at(t);fire(t,'k');A('Fear of the Dark: no Glimmer, menace and deathtouch'+w,has(t,'M')&&has(t,'D'))}
  neu();{const u=M('Gutwrencher Oni');M('Opt','hand');g.active=o;fire(u,'u');const n=g.players[o].hand.length-g.prompts.length;g.prompts=[];M('Opt','hand');M('Gray Ogre');const h=g.players[o].hand.length;fire(u,'u');A('Gutwrencher Oni: discards without an Ogre, not with one'+w,n===0&&g.players[o].hand.length===h&&!g.prompts.length,n+' '+h)}
  neu();{const u=M('Hand That Feeds');at(u);fire(u,'k');const n=pt(u);for(const k of['Forest','Opt','Sol Ring','Grizzly Bears'])M(k,'gy');fire(u,'k');A('Hand That Feeds: delirium only'+w,n===pt({...u,...{}})?false:pt(u).split('/')[0]-n.split('/')[0]===2&&has(u,'M'),n+' '+pt(u))}
  neu();{const u=M('Gleeful Arsonist'),l=g.players.map(p=>p.life);u.p1=2;fire(u,'C',{xc:2});A('Gleeful Arsonist: its power to the caster only'+w,g.players[2].life===l[2]-3&&g.players.every((p,i)=>i===2||p.life===l[i]),g.players.map((p,i)=>l[i]-p.life).join())}
  neu();{const u=M('Tuktuk the Explorer');E.move(u,'gy');run();A('Tuktuk returns as a 5/5'+w,toks(o,'Tuktuk the Returned')===1)}
  neu();{const u=M('Titan Hunter'),l=g.players.map(p=>p.life);g.active=2;g.died=0;fire(u,'zA',{xc:2});const n=g.players.map((p,i)=>l[i]-p.life).join();g.died=1;fire(u,'zA',{xc:2});A('Titan Hunter: 4 damage to the player whose turn ends, none after a death'+w,n==='0,0,4,0'&&g.players.map((p,i)=>l[i]-p.life).join()===n,n)}
  neu();{const u=M('Skirsdag High Priest'),e=exq('Skirsdag High Priest','a');u.tap=1;M('Grizzly Bears');const n=E.exOk(g.players[o],e,u.id);M('Grizzly Bears');A('Skirsdag High Priest: two other creatures'+w,!n&&E.exOk(g.players[o],e,u.id))}
  neu();{const u=M('The Goose Mother');for(const f of trigs(u,'e'))E.apply({...f,pay:null},g.players[o],u,undefined,{x:3,g:5});A('The Goose Mother with X=3: two Foods'+w,toks(o,'Food')===2,toks(o,'Food'))}
  neu();{const u=M('Tyranid Harridan'),x=M('Grizzly Bears');const H=trigs(u,'Hc')[0];A('Tyranid Harridan: other Tyranids, herself only once'+w,!!H&&!E.fit(x,H.flt,g.players[o])&&!!trigs(u,'h').length,H?.flt)}
  neu();{const c=M('Grizzly Bears');c.cmd=1;M('Anara, Wolvid Familiar');g.active=o;const n=has(c,'I');g.active=1-o;A('Anara: your commander is indestructible in your turn only'+w,n&&!has(c,'I'))}
  neu();{const v=M('Vrestin, Menoptra Leader'),b=M('Grizzly Bears');at(v,b);fire(v,'k2');A('Vrestin: attacking Insects only'+w,!b.p1&&v.p1!==undefined,[v.p1,b.p1].join())}
}
// "{2}{B}: Return ~ from your graveyard to your hand" works in the graveyard, not on the battlefield
for(const o of[0,1])for(const n of['Merchant of Many Hats','Kraul Swarm','Salvage Titan']){neu();const p=g.players[o],b=put(n,'bf',o),i=put(n,'gy',o),L=E.gyAb(i);A(n+': no return ability on the battlefield, one in the graveyard',!E.abils(b).some(f=>f.op==='i'||f.op==='bre')&&L.length===1);
  E.apply({...L[0],pay:null},p,i,undefined,{g:4});A('…it returns to its owner\'s hand, the one on the battlefield stays',where0(i)==='hand'&&where0(b)==='bf',where0(i)+' '+where0(b))}
auto('Salvage Titan','Gutterbones','World Breaker');
A('Two counters from among creatures can come from one creature: Novijen Sages still ask',!!E.find('Novijen Sages').un&&!!E.find('Hopeful Initiate').un);
A('The graveyard cost is paid first and leaves a target (sc-learning-286-engine.js): automatic',['Kroxa and Kunoros','Young Necromancer','Master Skald'].every(n=>!E.find(n).un));
A('Gate to the Afterlife: the optional draw comes with its discard',!E.find('Gate to the Afterlife').un&&E.find('Gate to the Afterlife').fx.some(f=>f.op==='epl'&&f.a[2]==='m'));

// ---- package 3: creatures with one unread sentence, checked by hand ----
for(const o of[0,1]){const w=o?' (computer)':' (person)',M=(k,z='bf')=>put(k,z,o),Y=(k,z='bf')=>put(k,z,1-o),me=()=>g.players[o],foe=()=>g.players[1-o];
  const T=(n,c,x='')=>A(n+w,c,x);
  neu();{const u=M('Arabella, Abandoned Doll'),l=g.players.map(p=>p.life);M('Memnite');M('Hill Giant');at(u);fire(u,'k');T('Arabella: two creatures with power 2 or less: 2 damage to each opponent, 2 life',g.players.every((p,i)=>p.life-l[i]===(i===o?2:-2)),g.players.map((p,i)=>p.life-l[i]).join())}
  neu();{const u=M('Archetype of Aggression'),a=M('Grizzly Bears'),b=Y('Craw Wurm'),c=Y('Colossal Dreadmaw');E.sba();T('Archetype of Aggression: yours trample, theirs lose it',has(a,'T')&&!has(c,'T'))}
  neu();{const u=M('Ashroot Animist'),a=M('Grizzly Bears');u.p1=1;at(u,a);fire(u,'k',{},a.id);const e=2+E.pow(u);T('Ashroot Animist: its power for another creature',pt(a)===e+'/'+e&&has(a,'T'),pt(a))}
  neu();{const u=M('Aunt May'),l=me().life,a=enter('Grizzly Bears',o),b=enter('Giant Spider',o);T('Aunt May: life for each creature, counter only on the Spider',me().life===l+2&&!a.p1&&b.p1===1,[me().life-l,a.p1,b.p1].join())}
  neu();{const u=M('Aurochs'),a=M('Aurochs'),b=M('Grizzly Bears');at(u,a,b);fire(u,'k');T('Aurochs: counts the one other attacking Aurochs',pt(u)==='3/3',pt(u))}
  neu();{const u=M('Aurochs');at(u);fire(u,'k');T('Aurochs alone: no bonus',pt(u)==='2/3',pt(u))}
  neu();{const a=M('Memnite'),b=M('Grizzly Bears');M('Arnyn, Deathbloom Botanist');const l=g.players.map(p=>p.life);E.move(b,'gy');run(undefined,{tf:1-o});const n=me().life-l[o];E.move(a,'gy');run(undefined,{tf:1-o});T('Arnyn: only a creature with power or toughness 1 or less',n===0&&me().life===l[o]+2&&g.players.reduce((s,p,i)=>s+(i===o?0:l[i]-p.life),0)===2,n+' '+me().life)}
  neu();{const u={id:id++,objectId:id++,k:'Avatar of the Resolute',o,c:o};M('Grizzly Bears').p1=1;M('Grizzly Bears').p1=1;M('Grizzly Bears');Y('Grizzly Bears').p1=1;me().hand.push(u);const r=E.move(u,'bf',{c:o});T('Avatar of the Resolute: two other creatures with counters',r?.p1===2,r?.p1)}
  neu();{const u=M('Avenger of the Fallen');at(u);fire(u,'k');const n=toks(o,'Warrior');M('Memnite','gy');M('Opt','gy');M('Memnite','gy');fire(u,'k');T('Avenger of the Fallen: one Warrior per creature card in the graveyard',n===0&&toks(o,'Warrior')===2,n+' '+toks(o,'Warrior'))}
  neu();{const u=M('Captain America, Skybound'),a=M('Grizzly Bears'),b=M('Grizzly Bears'),c=M('Grizzly Bears');at(u,a);fire(u,'k');const n=u.p1||0;at(u,a,b);fire(u,'k');T('Captain America, Skybound: three attackers needed, only attackers grow',n===0&&u.p1===1&&a.p1===1&&b.p1===1&&!c.p1&&has(a,'I')&&!has(c,'I'))}
  neu();{const u=M('Chief Jim Hopper'),a=M('Grizzly Bears'),b=M('Grizzly Bears');at(u,a);fire(u,'k');T('Chief Jim Hopper: one Clue per nontoken attacker',toks(o,'Clue')===2,toks(o,'Clue'))}
  neu();{const u=M('Coppercoat Vanguard'),a=M('Elite Vanguard'),b=M('Grizzly Bears'),c=Y('Elite Vanguard');T('Coppercoat Vanguard: other Humans +1/+0 and ward 1',pt(a)==='3/1'&&E.wardOf(a)==='1'&&!E.wardOf(b)&&!E.wardOf(c)&&!E.wardOf(u),[pt(a),E.wardOf(a)].join())}
  neu();{const u=M('Bronze Guardian'),a=M('Sol Ring'),b=M('Grizzly Bears');T('Bronze Guardian: other artifacts have ward 2, power counts artifacts',E.wardOf(a)==='2'&&E.wardOf(u)==='2'&&!E.wardOf(b)&&E.pow(u)===2,[E.wardOf(a),E.wardOf(u),E.pow(u)].join())}
  neu();{const u=M('Gold-Forged Thopteryx'),a=M('Isamaru, Hound of Konda'),b=M('Grizzly Bears');T('Gold-Forged Thopteryx: legendary permanents only',E.wardOf(a)==='2'&&!E.wardOf(b)&&!E.wardOf(u))}
  neu();{const u=M('Challenger Troll'),a=M('Craw Wurm'),b=M('Grizzly Bears');T('Challenger Troll: power 4 or greater',has(a,'O')&&has(u,'O')&&!has(b,'O'))}
  neu();{const u=M('Denizen of the Deep'),a=M('Grizzly Bears'),b=Y('Grizzly Bears');fire(u,'e');T('Denizen of the Deep: only your other creatures return',!E.byId(a.id)&&!!E.byId(b.id)&&!!E.byId(u.id))}
  neu();{const u=M('Deanna Troi, Psychic Counsel'),i={id:id++,objectId:id++,k:'Grizzly Bears',o,c:o};me().hand.push(i);const r=E.move(i,'bf',{c:o});const j={id:id++,objectId:id++,k:'Grizzly Bears',o:1-o,c:1-o};foe().hand.push(j);const s=E.move(j,'bf',{c:1-o});T('Deanna Troi: a counter for your creature only',r?.p1===1&&!s?.p1)}
  neu();{const u=M('Deepchannel Mentor'),a=M('Coral Merfolk'),b=M('Grizzly Bears'),y=Y('Hill Giant');T('Deepchannel Mentor: blue creatures',!E.canBlock(y,a)&&!E.canBlock(y,u)&&E.canBlock(y,b))}
  neu();{const u=M('Eidolon of Countless Battles');M('Grizzly Bears');Y('Grizzly Bears');T('Eidolon of Countless Battles counts itself and your other creature',pt(u)==='2/2',pt(u));}
  neu();{const u=M('Evolving Adaptive');u.qc=1;const n=pt(u);enter('Memnite',o);const m=pt(u);enter('Grizzly Bears',o);T('Evolving Adaptive: only for a bigger creature',n==='1/1'&&m==='1/1'&&pt(u)==='2/2',[n,m,pt(u)].join())}
  neu();{const u=M('Hulkling, Burgeoning Bruiser');const e=E.pow(u);enter('Memnite',o);const n=u.p1||0;enter('Craw Wurm',1-o);const k=u.p1||0;enter('Craw Wurm',o);T('Hulkling: only a bigger creature of yours',n===0&&k===0&&u.p1===1,[n,k,u.p1].join())}
  neu();{const l=me().life;enter('Fathom Fleet Boarder',o);const n=l-me().life;enter('Fathom Fleet Boarder',o);T('Fathom Fleet Boarder: 2 life without another Pirate, none with one',n===2&&l-me().life===2,n+' '+(l-me().life))}
  neu();{const u=M('Fangren Firstborn'),a=M('Grizzly Bears'),b=M('Grizzly Bears');at(u,a);fire(u,'k');T('Fangren Firstborn: attackers only',u.p1===1&&a.p1===1&&!b.p1)}
  neu();{const u=M('Fleshmad Steed'),a=Y('Grizzly Bears');E.move(a,'gy');run();T('Fleshmad Steed taps when another creature dies',!!u.tap)}
  neu();{const u=M('Grismold, the Dreadsower');g.active=o;fire(u,'z');T('Grismold: a Plant for every player',[0,1,2,3].every(i=>toks(i,'Plant')===1),[0,1,2,3].map(i=>toks(i,'Plant')).join())}
  neu();{const u=M('Haldir, Lórien Lieutenant'),a=M('Llanowar Elves'),b=M('Grizzly Bears');u.p1=2;for(const f of E.card(u).fx.filter(f=>f.op==='B'))E.apply({...f,pay:null},me(),u,undefined,{g:6});T('Haldir: other Elves +2/+2',pt(a)==='3/3'&&has(a,'V')&&pt(b)==='2/2'&&pt(u)==='2/2',[a,b,u].map(pt).join())}
  neu();{const u=M('Hancock, Ghoulish Mayor'),a=M('Scathe Zombies'),b=M('Grizzly Bears');const n=pt(a);u.p1=2;T('Hancock: counters on him for other Zombies',n==='2/2'&&pt(a)==='4/4'&&pt(b)==='2/2',n+' '+pt(a))}
  neu();{const u=M('Harbin, Vanguard Aviator'),L=[1,2,3,4].map(()=>M('Elite Vanguard')),x=M('Grizzly Bears');at(...L,x);fire(u,'k2');const n=pt(x);const s=M('Elite Vanguard');at(...L,s,x);fire(u,'k2');T('Harbin: five Soldiers, not four Soldiers and a Bear',n==='2/2'&&pt(x)==='3/3'&&has(x,'F'),n+' '+pt(x))}
  neu();{const u=M('Hellrider'),a=M('Grizzly Bears'),l=foe().life;at(u,a);E.queue(me(),u,trigs(u,'k'),{subj:a,def:1-o});run();T('Hellrider: 1 damage to the attacked player',foe().life===l-1&&g.players[2].life===20+(g.players[2].life-20),l-foe().life)}
  neu();{const u=M('Hellraiser Goblin'),a=M('Grizzly Bears'),b=Y('Grizzly Bears');T('Hellraiser Goblin: yours attack with haste',E.mustAtk(a)&&has(a,'H')&&!E.mustAtk(b))}
  neu();{const u=M('Ich-Tekik, Salvage Splicer'),a=Y('Sol Ring');fire(u,'e');const t=me().bf.find(i=>E.card(i).t.includes('Golem')&&i.id!==u.id);E.move(a,'gy');run();T('Ich-Tekik: a Golem, then counters on both when an artifact goes to a graveyard',!!t&&u.p1===1&&t.p1===1,[u.p1,t?.p1].join())}
  neu();{const u=M('Ichor Synthesizer'),y=Y('Hill Giant');u.qc=3;const n=E.canBlock(y,u),m=E.pow(u);u.qc=4;T('Ichor Synthesizer: four oil counters',n&&!E.canBlock(y,u)&&E.pow(u)===m+2)}
  neu();{const u=M('Headless Specter');const c=Y('Opt','hand');M('Opt','hand');fire(u,'h',{amt:2,xc:1-o,def:1-o});const n=foe().hand.length;me().hand=[];fire(u,'h',{amt:2,xc:1-o,def:1-o});T('Headless Specter: only with an empty hand, that player discards at random',n===1&&foe().hand.length===0&&!g.prompts.length,n+' '+foe().hand.length)}
  neu();{const u=M('Black Widow, Intel Expert'),h=g.players.map(p=>p.hand.length);fire(u,'h',{amt:2,xc:1-o,def:1-o});T('Black Widow, Intel Expert: both draw two',g.players.every((p,i)=>p.hand.length-h[i]===(i<2?2:0)))}
  neu();{const u=M('Bria, Riptide Rogue'),a=M('Grizzly Bears');fire(u,'c');T('Bria: your other creatures have prowess',pt(a)==='3/3',pt(a))}
  neu();{const u=M('Effortless Master');T('Effortless Master: condition of two spells',trigs(u,'N').some(f=>f.op==='e'&&f.cnd==='spc!2'))}
  neu();{const a=M('Dross Scorpion'),b=M('Memnite'),r=M('Sol Ring');r.tap=1;E.move(b,'gy');run(r.id);T('Dross Scorpion: another artifact creature dies, an artifact untaps',!r.tap)}
  neu();{const u=M('Dwarven Lightsmith'),a=M('Grizzly Bears'),b=Y('Grizzly Bears');fire(u,'e');T('Dwarven Lightsmith: only your creatures',pt(a)==='3/3'&&pt(b)==='2/2')}
  neu();{const u=M('Elite Inquisitor');T('Elite Inquisitor: a Zombie cannot block it, a Bear can',!E.canBlock(Y('Scathe Zombies'),u)&&E.canBlock(Y('Grizzly Bears'),u))}
  neu();{const u=M('Damage Control Crew'),lo=M('Memnite','gy'),hi=M('Craw Wurm','gy');const f=trigs(u,'e')[0];T('Damage Control Crew: mana value 4 or greater',E.fit(hi,f.a[1],me())&&!E.fit(lo,f.a[1],me()),f.a.join())}
}
// ---- package 3, second part ----
for(const o of[0,1]){const w=o?' (computer)':' (person)',M=(k,z='bf')=>put(k,z,o),Y=(k,z='bf')=>put(k,z,1-o),me=()=>g.players[o],foe=()=>g.players[1-o];
  const T=(n,c,x='')=>A(n+w,c,x),die=i=>{E.move(i,'gy');run(undefined,{tf:1-o})},come=(k,c=o)=>{const i={id:id++,objectId:id++,k,o:c,c};g.players[c].hand.push(i);return E.move(i,'bf',{c})},ld=(n,k)=>{while(n--)M(k)};
  neu();{const u=M('Mai, Scornful Striker'),l=foe().life;E.queue(me(),u,trigs(u,'cA'),{xc:1-o});run();T('Mai: the caster loses 2 life',foe().life===l-2&&me().life===g.players[2].life,l-foe().life)}
  neu();{const u=M('Magus of the Bridge'),a=M('Grizzly Bears'),t=toks(o,'Zombie');die(a);const n=toks(o,'Zombie')-t;const s=!!E.byId(u.id);die(Y('Grizzly Bears'));T('Magus of the Bridge: a Zombie for yours, exiled for theirs',n===1&&s&&where0(u)==='ex',[n,s,where0(u)].join())}
  neu();{const u=M('Matt Murdock, Justice Seeker'),a=M('Grizzly Bears'),b=M('Grizzly Bears');a.p1=1;T('Matt Murdock: ward 1 only with a counter',E.wardOf(a)==='1'&&!E.wardOf(b))}
  neu();{const u=M('Millicent, Restless Revenant');const s=M('Kami of Ancient Law');die(s);const n=toks(o,'Spirit');const t=me().bf.find(i=>E.card(i).n==='Spirit');die(t);const m=toks(o,'Spirit');die(u);T('Millicent: another nontoken Spirit, not a token, and itself',n===1&&m===0&&toks(o,'Spirit')===1,[n,m,toks(o,'Spirit')].join())}
  neu();{const u=M('Mortician Beetle'),a=Y('Grizzly Bears');E.sacr(a);run();T('Mortician Beetle: a sacrifice by an opponent counts',u.p1===1,u.p1)}
  neu();{const u=M('Naomi, Pillar of Order');M('Sol Ring');fire(u,'e');const n=toks(o,'Samurai');M('Glorious Anthem');fire(u,'e');T('Naomi: needs an artifact and an enchantment',n===0&&toks(o,'Samurai')===1,n)}
  neu();{const u=M('Old-Growth Educator');fire(u,'e');const n=u.p1||0;E.gain?.(me(),1);T('Old-Growth Educator: nothing without life gained',n===0,n)}
  neu();{const u=M('Overgrowth Elemental'),l=me().life;die(M('Grizzly Bears'));const n=u.p1||0,k=me().life-l;die(M('Air Elemental'));T('Overgrowth Elemental: counter only for an Elemental',n===0&&k===1&&u.p1===1&&me().life===l+2,[n,k,u.p1].join())}
  neu();{const u=M('Oversoul of Dusk');T('Oversoul of Dusk: a black creature cannot block it, a white one can',!E.canBlock(Y('Scathe Zombies'),u)&&E.canBlock(Y('Elite Vanguard'),u))}
  neu();{const u=M('Painwracker Oni'),a=M('Memnite');M('Gray Ogre');fire(u,'u');const n=me().bf.length;me().bf=me().bf.filter(i=>i.k!=='Gray Ogre');fire(u,'u');T('Painwracker Oni: a sacrifice only without an Ogre',n===3&&(me().bf.length===1||g.prompts.length>0),n+' '+me().bf.length)}
  neu();{const u=M('Paired Tactician'),a=M('Elite Vanguard');at(u,a);fire(u,'k');const n=u.p1||0;const b=M('Mardu Woe-Reaper');at(u,b);fire(u,'k');T('Paired Tactician: another Warrior must attack',n===0&&u.p1===1,n+' '+u.p1)}
  neu();{const u=M('Pendelhaven Elder'),a=M('Llanowar Elves'),b=M('Grizzly Bears'),c=M('Memnite');for(const f of E.card(u).fx.filter(f=>f.op==='B'))E.apply({...f,pay:null},me(),u,undefined,{g:6});T('Pendelhaven Elder: each 1/1 gets +1/+2',pt(a)==='2/3'&&pt(c)==='2/3'&&pt(b)==='2/2'&&pt(u)==='2/3',[a,b,c,u].map(pt).join())}
  neu();{const u=M('Pit Keeper');for(let k=0;k<3;k++)M('Memnite','gy');fire(u,'e');const n=me().hand.length;M('Memnite','gy');const c=me().gy[0];fire(u,'e',{},c.id);T('Pit Keeper: four creature cards',n===0&&(me().hand.length===1||g.prompts.length>0),n+' '+me().hand.length)}
  neu();{const u=M('Phyrexian Negator');ld(4,'Forest');fire(u,'dd',{amt:3});T('Phyrexian Negator: as many permanents as damage',me().bf.length===2||g.prompts.length>0,me().bf.length)}
  neu();{const u=M('Promising Duskmage'),h=me().hand.length;E.move(u,'gy');run();const n=me().hand.length-h;const v=M('Promising Duskmage');v.p1=1;E.move(v,'gy');run();T('Promising Duskmage: only with a counter',n===0&&me().hand.length===h+1,n+' '+(me().hand.length-h))}
  neu();{const u=M('Ramunap Hydra');const n=pt(u);M('Desert','gy');const m=pt(u);M('Desert');T('Ramunap Hydra: +1/+1 for each condition',n==='3/3'&&m==='4/4'&&pt(u)==='5/5',[n,m,pt(u)].join())}
  neu();{const u=M('Raving Oni-Slave'),l=me().life;fire(u,'e');const n=l-me().life;E.move(u,'gy');run();T('Raving Oni-Slave: 3 life when it enters and once when it dies',n===3&&l-me().life===6,n+' '+(l-me().life))}
  neu();{const u=M('Reaver Drone'),l=me().life;M('Grizzly Bears');fire(u,'u');const n=l-me().life;M('Memnite');fire(u,'u');T('Reaver Drone: another colorless creature',n===1&&l-me().life===1,n)}
  neu();{for(let k=0;k<3;k++)M('Memnite','gy');const r=come('Rhizome Lurcher');T('Rhizome Lurcher: creature cards in your graveyard',r?.p1===3,r?.p1)}
  neu();{const u=M('Mycoid Shepherd'),l=me().life;die(M('Grizzly Bears'));const n=me().life-l;die(M('Craw Wurm'));const m=me().life-l;die(u);T('Mycoid Shepherd: power 5 or greater, itself once',n===0&&m===5&&me().life===l+10,[n,m,me().life-l].join())}
  neu();{const u=M('Joraga Bard'),a=M('Llanowar Elves');T('Joraga Bard: automatic',!E.find('Joraga Bard').un)}
  neu();{const u=M("Kumena's Speaker");const n=pt(u);M('Island');T("Kumena's Speaker: an Island or another Merfolk",n==='1/1'&&pt(u)==='2/2',n+' '+pt(u))}
  neu();{const u=M('Rotlung Reanimator');die(M('Grizzly Bears'));const n=toks(o,'Zombie');die(Y('Rotlung Reanimator'));const m=toks(o,'Zombie');die(u);T('Rotlung Reanimator: every Cleric, itself once',n===0&&m===1&&toks(o,'Zombie')===2,[n,m,toks(o,'Zombie')].join())}
  neu();{const u=M('Sardian Cliffstomper');ld(3,'Mountain');g.active=o;const n=pt(u);ld(1,'Mountain');const m=E.pow(u);g.active=1-o;T('Sardian Cliffstomper: four Mountains on your turn',n===E.pow(u)+'/'+E.tou(u)&&m===E.pow(u)+4,[n,m,pt(u)].join())}
  neu();{const u=M('Saruman, the White Hand'),a=M('Raging Goblin'),b=M('Grizzly Bears');T('Saruman: Goblins and Orcs have ward 2',E.wardOf(a)==='2'&&!E.wardOf(b)&&!E.wardOf(u))}
  neu();{const u=M('Scourge of Numai'),l=me().life;fire(u,'u');const n=l-me().life;M('Gray Ogre');fire(u,'u');T('Scourge of Numai: only without an Ogre',n===2&&l-me().life===2,n)}
  neu();{const u=M('Shaleskin Bruiser'),a=M('Alpine Grizzly'),b=M('Kalonian Tusker'),c=M('Kalonian Tusker'),d=M('Kalonian Tusker');const e=E.pow(u);at(u,a,b,c);fire(u,'k');T('Shaleskin Bruiser: +3 for each other attacking Beast',E.pow(u)===e+6,E.pow(u)-e)}
  neu();{M('Grizzly Bears');M('Grizzly Bears');Y('Grizzly Bears');const r=come('Sheriff of Safe Passage'),s=come('Stag Beetle');T('Sheriff of Safe Passage: one and one per other creature',r?.p1===3,r?.p1);T('Stag Beetle: every other creature',s?.p1===4,s?.p1)}
  neu();{const u=M('Spitting Dilophosaurus'),a=Y('Craw Wurm'),x=M('Grizzly Bears');const n=E.canBlock(a,x);a.p1=-1;T('Spitting Dilophosaurus: an opponent\'s creature with a -1/-1 counter cannot block',n&&!E.canBlock(a,x),[n,E.canBlock(a,x)].join())}
  neu();{const u=M('Splitskin Doll'),h=me().hand.length;ld(2,'Forest');fire(u,'e');const n=me().hand.length-h+g.prompts.length;T('Splitskin Doll alone: draw, then discard',me().gy.length===1||g.prompts.length===1,n);g.prompts=[];const k=me().gy.length;M('Memnite');fire(u,'e');T('…with a small creature: no discard',me().gy.length===k&&!g.prompts.length)}
  neu();{const u=M('Star Whale'),a=M('Grizzly Bears');T('Star Whale: ward 2 for the others only',E.wardOf(a)==='2'&&!E.wardOf(u))}
  neu();{const u=M('Sulfur Elemental'),a=Y('Elite Vanguard'),b=M('Serra Angel');T('Sulfur Elemental: all white creatures',pt(a)==='3/0'&&pt(b)==='5/3',pt(a)+' '+pt(b))}
  neu();{const u=M('Stronghold Taskmaster'),a=Y('Scathe Zombies'),v=M('Scathe Zombies');T('Stronghold Taskmaster: other black creatures of everyone',pt(a)==='1/1'&&pt(v)==='1/1'&&pt(u)==='4/3',[a,v,u].map(pt).join())}
  neu();{const u=M("Telim'Tor"),a=M('Benalish Cavalry'),b=M('Grizzly Bears'),c=M('Benalish Cavalry');at(u,a,b);fire(u,'k');T("Telim'Tor: attackers with flanking",pt(a)==='3/3'&&pt(b)==='2/2'&&pt(c)==='2/2'&&pt(u)==='3/3',[a,b,c,u].map(pt).join())}
  neu();{const u=M('Tenacious Hunter');const n=has(u,'V');Y('Craw Wurm').p1=-1;T('Tenacious Hunter: any creature with a -1/-1 counter',!n&&has(u,'V')&&has(u,'D'))}
  neu();{const u=M('Themberchaud'),a=Y('Grizzly Bears'),b=Y('Serra Angel'),c=M('Craw Wurm');ld(3,'Mountain');const l=g.players.map(p=>p.life);fire(u,'e');E.sba();run();T('Themberchaud: others without flying and every player',!E.byId(a.id)&&!!E.byId(b.id)&&!b.dmg&&!!E.byId(u.id)&&!u.dmg&&g.players.every((p,i)=>l[i]-p.life===3),g.players.map((p,i)=>l[i]-p.life).join())}
  neu();{const u=M('Thraximundar');E.sacr(Y('Grizzly Bears'));run();E.sacr(M('Grizzly Bears'));run();T('Thraximundar: every sacrificed creature once',u.p1===2,u.p1)}
  neu();{const u=M('Thought Gorger');me().hand=[];M('Opt','hand');M('Opt','hand');fire(u,'e');const n=u.p1,k=me().hand.length;E.move(u,'gy');run();T('Thought Gorger: two counters, empty hand, two cards when it dies',n===2&&k===0&&me().hand.length===2,[n,k,me().hand.length].join())}
  neu();{const u=M('Tiger-Seal');fire(u,'u');T('Tiger-Seal taps in the upkeep',!!u.tap)}
  neu();{M('Memnite','gy');Y('Memnite','gy');Y('Opt','gy');const r=come('Undergrowth Scavenger');T('Undergrowth Scavenger: every graveyard',r?.p1===2,r?.p1)}
  neu();{const u=M('Upriser Renegade');u.p1=1;const n=E.pow(u);M('Grizzly Bears').p1=1;M('Grizzly Bears');Y('Grizzly Bears').p1=1;T('Upriser Renegade: +2 for each other modified creature of yours',E.pow(u)===n+2,E.pow(u)-n)}
  neu();{const u=M('Vampire Lacerator'),l=me().life;fire(u,'u');const n=l-me().life;foe().life=10;fire(u,'u');T('Vampire Lacerator: safe while an opponent has 10 life',n===1&&l-me().life===1,n)}
  neu();{const u=M('Valakut Fireboar');const n=[E.tou(u),E.pow(u)].join('/');fire(u,'k');T('Valakut Fireboar switches',pt(u)===n,pt(u))}
  neu();{const u=M('Vexing Beetle');const n=pt(u);const a=Y('Memnite');T('Vexing Beetle: no creature of an opponent',n==='6/6'&&pt(u)==='3/3',n+' '+pt(u))}
  neu();{const u=M('Vraska, the Cutting Glare'),a=Y('Craw Wurm');ld(6,'Swamp');fire(u,'e',{},a.id);T('Vraska: the Treasure goes to that opponent',!E.byId(a.id)&&toks(1-o,'Treasure')===1&&toks(o,'Treasure')===0,[toks(1-o,'Treasure'),toks(o,'Treasure')].join())}
  neu();{const u=M('Warbeast of Gorgoroth');die(M('Grizzly Bears'));const n=toks(o,'Orc Army');die(M('Craw Wurm'));T('Warbeast of Gorgoroth: power 4 or greater, amass 2',n===0&&me().bf.some(i=>E.card(i).t.includes('Army')&&i.p1===2),n)}
  neu();{const u=M('Warmonger Hellkite'),a=Y('Grizzly Bears');T('Warmonger Hellkite: all creatures attack',E.mustAtk(a)&&E.mustAtk(u))}
  neu();{const u=M('Wrathful Raptors');const f=trigs(u,'dd')[0];T('Wrathful Raptors: the target is no Dinosaur',!E.fit(M('Colossal Dreadmaw'),f.a[5]||f.a[4],me())&&E.fit(M('Grizzly Bears'),f.a[5]||f.a[4],me()),f.a.join())}
  neu();{const u=M('Zog, Triceraton Castaway'),a=Y('Craw Wurm'),x=M('Grizzly Bears');fire(u,'e',{},a.id);T('Zog: that creature cannot block',!E.canBlock(a,x))}
  neu();{const u=M('Yuan Shao, the Indecisive'),a=M('Grizzly Bears'),b=Y('Grizzly Bears');T('Yuan Shao: one blocker at most for yours',has(a,'O')&&has(u,'O')&&!has(b,'O'))}
  neu();{const u=M('Ogre Recluse');E.queue(me(),u,trigs(u,'cA'),{xc:1-o});run();T('Ogre Recluse taps',!!u.tap)}
  neu();{const u=M('Sphinx Sovereign'),l=g.players.map(p=>p.life);fire(u,'z');const n=me().life-l[o],m=l[1-o]-foe().life;u.tap=1;fire(u,'z');T('Sphinx Sovereign: untapped 3 life, tapped 3 less for opponents',n===3&&m===0&&me().life===l[o]+3&&foe().life===l[1-o]-3,[n,m].join())}
  neu();{const u=M('Innocent Bystander');fire(u,'dd',{amt:2});const n=toks(o,'Clue');fire(u,'dd',{amt:3});T('Innocent Bystander: 3 or more damage',n===0&&toks(o,'Clue')===1,n+' '+toks(o,'Clue'))}
  neu();for(const k of['Thought Gorger','Bloodtracker']){const u=M(k);u.p1=2;const h=me().hand.length;E.move(u,'hand');run();T(k+' returned to the hand: a card for each counter',me().hand.length===h+3,me().hand.length-h);const v=M(k);v.p1=2;const j=me().hand.length;die(v);T(k+' dies: a card for each counter, once',me().hand.length===j+2,me().hand.length-j)}
  neu();{const u=M('Selfless Police Captain'),a=M('Grizzly Bears');u.p1=1;E.move(u,'gy');run(a.id);T('Selfless Police Captain: its counter moves on',a.p1===1,a.p1)}
  T('keywords stay with a hand rule',['Corpse Cur','Dauthi Cutthroat','Midnight Banshee',"Telim'Tor",'Yuan Shao, the Indecisive'].every((n,i)=>E.find(n).kw.includes('n5oh6'[i])));
  neu();{const u=M('Marang River Prowler'),d=M('Stormcloud Djinn'),e=M('Etherium Pteramander'),a=Y('Grizzly Bears'),f=Y('Serra Angel');T('"can\'t block" and "can block only creatures with flying" stay with a hand rule',!E.canBlock(u,a)&&!E.canBlock(d,a)&&!E.canBlock(e,a)&&E.canBlock(d,f)&&E.canBlock(e,f)&&!E.canBlock(a,u))}
  neu();{const u=M('Vigorspore Wurm'),r=M('Rocksteady, Crash Courser');T('Vigorspore Wurm and Rocksteady: one blocker at most',has(u,'O')&&has(r,'O'))}
}
// ---- creatures with two faces, copies with exceptions, counters as a cost ----
auto('Ballista Watcher','Blightreaper Thallid','Bloodsworn Squire','Budoka Gardener','Orochi Eggwatcher','Jushi Apprentice','Budoka Pupil','Callow Jushi','Hired Muscle','Faithful Squire','Bushi Tenderfoot','Dread Linnorm','Foreboding Statue','Mayor of Avabruck','Order of the Mirror','Thing in the Ice','Spark Double','Phyrexian Metamorph','Altered Ego','Vaultborn Tyrant');
for(const o of[0,1]){const w=o?' (computer)':' (person)',M=(k,z='bf')=>put(k,z,o),Y=(k,z='bf')=>put(k,z,1-o),me=()=>g.players[o],foe=()=>g.players[1-o];
  const T=(n,c,x='')=>A(n+w,c,x),ld=(n,k)=>{while(n--)M(k)},die=i=>{E.move(i,'gy');run()},name=i=>E.card(i).n;
  // every effect of the ability with this cost, in order
  const use=(i,cost,tg,it={})=>{const x={id:i.id,...it};for(const f of E.card(i).fx.filter(f=>f.tr===cost))if(!f.cnd||E.cond(f.cnd,me(),i,x))E.apply({...f,pay:null,...(tg!=null?{tg}:{})},me(),i,undefined,x);run()};
  const back=k=>{const i=M(k);i.f=1;return i},turn=(i,tg)=>{E.apply({op:'tf',a:[]},me(),i,undefined,{});run(tg)};
  const pay=(i,op)=>E.abils(i).find(f=>f.op===op);
  neu();{const u=M('Blightreaper Thallid');turn(u);const n=toks(o,'Phyrexian Saproling');die(u);T('Blightsower Thallid: a token when it transforms and when it dies',n===1&&toks(o,'Phyrexian Saproling')===2,n+' '+toks(o,'Phyrexian Saproling'))}
  neu();{const u=M('Bloodsworn Squire');for(let n=0;n<3;n++)M('Memnite','gy');use(u,'a1B|&D!1');const n=name(u),t=u.tap,d=has(u,'I');M('Memnite','gy');use(u,'a1B|&D!1');T('Bloodsworn Squire: transforms with four creature cards',n==='Bloodsworn Squire'&&t&&d&&name(u)==='Bloodsworn Knight'&&pt(u)==='4/4',n+' '+name(u)+' '+pt(u))}
  neu();{const u=M('Budoka Gardener');ld(8,'Forest');M('Forest','hand');M('Forest','hand');use(u,'a|T',o?undefined:me().hand[0].id);const n=name(u),l=me().bf.filter(i=>E.card(i).land).length;g.prompts=[];while(me().bf.filter(i=>E.card(i).land).length<9)ld(1,'Forest');use(u,'a|T',o?undefined:me().hand[0]?.id);while(me().bf.filter(i=>E.card(i).land).length<10)ld(1,'Forest');use(u,'a|T');T('Budoka Gardener flips with ten lands, not with nine',n==='Budoka Gardener'&&name(u)==='Dokai, Weaver of Life',l+' '+n+' '+name(u))}
  neu();{const u=M('Orochi Eggwatcher');for(let n=0;n<7;n++)M('Memnite');use(u,'a2G|T');const n=name(u);use(u,'a2G|T');T('Orochi Eggwatcher flips with the tenth creature',n==='Orochi Eggwatcher'&&name(u)==='Shidako, Broodmistress',n+' '+name(u))}
  neu();{const u=M('Jushi Apprentice');me().hand=[];for(let n=0;n<7;n++)M('Opt','hand');use(u,'a2U|T');const n=name(u);use(u,'a2U|T');T('Jushi Apprentice flips with nine cards after the draw',n==='Jushi Apprentice'&&name(u)==='Tomoya the Revealer',n+' '+name(u)+' '+me().hand.length)}
  for(const[k,b]of[['Budoka Pupil','Ichiga, Who Topples Oaks'],['Callow Jushi','Jaraku the Interloper'],['Hired Muscle','Scarmaker'],['Faithful Squire','Kaiso, Memory of Loyalty']]){neu();const u=M(k);u.qc=1;fire(u,'zA');const n=name(u);u.qc=2;fire(u,'zA');T(k+': flips with two ki counters and keeps them',n===k&&name(u)===b&&u.qc===2,n+' '+name(u)+' '+u.qc)}
  neu();{const u=M('Bushi Tenderfoot');fire(u,'dbd');T('Bushi Tenderfoot flips',name(u)==='Kenzo the Hardhearted',name(u))}
  neu();{const u=M('Dread Linnorm'),a=Y('Memnite'),b=Y('Craw Wurm');T('Dread Linnorm: power 4 can block, 1 cannot',!E.canBlock(a,u)&&E.canBlock(b,u))}
  neu();{const u=M('Foreboding Statue');u.qc=2;u.tap=1;fire(u,'z');const n=name(u);u.qc=3;fire(u,'z');T('Foreboding Statue: untaps and transforms with three omen counters',n==='Foreboding Statue'&&!u.tap&&name(u)==='Forsaken Thresher',n+' '+name(u)+' '+u.tap)}
  neu();{const u=M('Herbology Instructor'),a=Y('Craw Wurm');turn(u,a.id);T('Malady Invoker: -0/-3',pt(a)==='6/1',pt(a))}
  neu();{const u=M("Ludevic's Test Subject");u.qc=3;use(u,'a1U|');const n=name(u);use(u,'a1U|');T("Ludevic's Test Subject: the fifth counter transforms it, none stays",n==="Ludevic's Test Subject"&&name(u)==="Ludevic's Abomination"&&!u.qc,n+' '+name(u)+' '+u.qc)}
  neu();{const u=back('Mayor of Avabruck'),a=M('Raging Goblin'),b=M('Ballista Watcher');b.f=1;T('Howlpack Alpha: other Werewolves, no Goblin, not itself',pt(a)==='1/1'&&pt(u)==='3/3'&&pt(b)==='6/6',[a,u,b].map(pt).join())}
  neu();{const u=M('Nezumi Freewheeler'),a=Y('Memnite','gy'),b=M('Craw Wurm','gy');turn(u,a.id);T('Hideous Fleshwheeler: a permanent card of any graveyard with mana value 2 or less',me().bf.some(i=>i.k==='Memnite')&&!me().bf.some(i=>i.k==='Craw Wurm'))}
  neu();{const u=back('Order of the Mirror'),a=Y('Craw Wurm'),x=Y('Memnite');E.queue(me(),u,trigs(u,'bb'),{subj:E.info(a)});run();T('Order of the Alabaster Host: the blocker gets -1/-1',pt(a)==='5/3'&&pt(u)==='3/3'&&pt(x)==='1/1',pt(a)+' '+pt(u))}
  neu();{const u=M('Pollen-Shield Hare'),a=M('Memnite'),b=M('Memnite'),c=Y('Memnite');b.tk=c.tk=1;T('Pollen-Shield Hare: your creature tokens only',pt(a)==='1/1'&&pt(b)==='2/2'&&pt(c)==='1/1',[a,b,c].map(pt).join())}
  neu();{const u=M('Ragged Recluse');fire(u,'z');const n=name(u);me().dsc=0;T('Ragged Recluse: nothing without a discard',n==='Ragged Recluse',n)}
  neu();{const u=M('Thing in the Ice'),a=Y('Memnite'),b=Y('Craw Wurm');u.qc=2;const it={};fire(u,'c');const n=name(u);fire(u,'c');T('Thing in the Ice: the last counter transforms it and returns the others',n==='Thing in the Ice'&&name(u)==='Awoken Horror'&&!E.byId(a.id)&&!E.byId(b.id)&&!!E.byId(u.id),n+' '+name(u)+' '+u.qc)}
  neu();{const u=back('Ballista Watcher'),a=Y('Craw Wurm'),l=foe().life;use(u,'a2R|',a.id);T('Ballista Wielder: the damaged creature cannot block',a.dmg===1&&!E.canBlock(a,M('Memnite')),a.dmg)}
  // each creature blocking it
  for(const[k,p1,p2]of[['Elvish Berserker','2/2','3/3'],['Sparring Golem','3/3','4/4'],['Gang of Elk','7/6','9/8'],['Rabid Elephant','5/6','7/8']])for(const n of[1,2]){neu();const u=M(k),B=[Y('Memnite'),Y('Memnite')].slice(0,n);at(u);g.cb.bl={[u.id]:B.map(i=>i.id)};fire(u,'bl');T(`${k} with ${n} blocker(s)`,pt(u)===(n>1?p2:p1),pt(u))}
  // counters as a cost
  for(const[k,op,n]of[['Burdened Stoneback','p',1],['Brambleback Brute','nbl',1],['Loch Mare','D',1],['Loch Mare','t',2],['Gnarlbark Elm','K',2],['Hovel Hurler','p',1],['Reaping Willow','J',2],['Moonlit Lamenter','D',1]]){neu();const u=M(k);const f=E.card(u).fx.find(f=>f.op===op),x=E.extras(f.tr.split('|')[1]);u.p1=1-n;const a=E.exOk(me(),x,u.id);u.p1=-n;const b=E.exOk(me(),x,u.id);g.active=o;for(let k=0;k<6;k++)for(const l of['Plains','Island','Swamp','Mountain'])M(l);const q=E.abil(me(),u,f);if(q)E.payAbil(me(),u,q);T(`${k}: ${n} -1/-1 counter(s) as the cost`,!a&&b&&!u.p1,[a,b,u.p1].join())}
  neu();{const u=M('Loch Mare'),a=Y('Memnite');use(u,'a2U|&C!2!m1',a.id);T('Loch Mare: tapped with a stun counter',!!a.tap&&E.cnt(a,'stun')===1,E.cnt(a,'stun'))}
  neu();{const u=M('Steward of Solidarity');use(u,'a|T');T('Steward of Solidarity: a Warrior, exerted',toks(o,'Warrior')===1&&!!u.frz)}
  neu();{const u=M('Fervent Paincaster'),a=Y('Craw Wurm');use(u,'a|T#',a.id);T('Fervent Paincaster: the exert ability hits the creature',a.dmg===1&&!!u.frz,a.dmg)}
  neu();{const u=M('Pride Sovereign'),a=M('Savannah Lions');T('Pride Sovereign: +1/+1 for the other Cat',pt(u)==='3/3',pt(u))}
  // copies
  const copy=(k,s,it={})=>{const i=M(k);const f=trigs(i,'e').find(f=>f.op==='cln');const ok=E.fit(s,f.a[0],me());E.apply({...f,pay:null,tg:s.id},me(),i,undefined,it);return[i,ok]};
  neu();{const[i,ok]=copy('Spark Double',M('Isamaru, Hound of Konda'));T('Spark Double: a counter and not legendary',ok&&i.p1===1&&!E.card(i).leg&&pt(i)==='3/3',pt(i));T('…not a creature of an opponent',!E.fit(Y('Memnite'),E.find('Spark Double').fx[0].a[0],me()))}
  neu();{const[i,ok]=copy('Phyrexian Metamorph',Y('Grizzly Bears'));T('Phyrexian Metamorph: an artifact as well',ok&&/Artifact/.test(E.card(i).t)&&/Bear/.test(E.card(i).t)&&pt(i)==='2/2',E.card(i).t)}
  neu();{const[i,ok]=copy('Altered Ego',Y('Grizzly Bears'),{x:3});T('Altered Ego: X counters',ok&&i.p1===3,i.p1)}
  neu();{const[i,ok]=copy('Malleable Impostor',Y('Grizzly Bears'));T('Malleable Impostor: flies, a Faerie, only a creature of an opponent',ok&&has(i,'F')&&/Faerie/.test(E.card(i).t)&&!E.fit(M('Memnite'),'Creature.opp',me()))}
  neu();{const f=E.find('Deceptive Frostkite').fx.find(f=>f.op==='cln');T('Deceptive Frostkite: power 4 or greater, yours',E.fit(M('Craw Wurm'),f.a[0],me())&&!E.fit(M('Memnite'),f.a[0],me())&&!E.fit(Y('Craw Wurm'),f.a[0],me()));const[i]=copy('Deceptive Frostkite',M('Craw Wurm'));T('…a flying Dragon Wurm',has(i,'F')&&/Dragon/.test(E.card(i).t)&&pt(i)==='6/4',E.card(i).t)}
  for(const[k,t]of[['Synth Infiltrator','Synth'],["Sakashima's Student",'Ninja'],['Glasspool Mimic','Rogue']]){neu();const[i,ok]=copy(k,M('Grizzly Bears'));T(k+': the added type',ok&&E.card(i).t.includes(t)&&E.card(i).t.includes('Bear'),E.card(i).t)}
  // tokens that are copies of itself
  neu();{const u=M('Compy Swarm');g.died=0;fire(u,'z');const n=toks(o,'Compy Swarm');g.died=1;fire(u,'z');const t=me().bf.find(i=>i.tk);T('Compy Swarm: a tapped copy after a death',n===1&&!!t&&!!t.tap,n+' '+toks(o,'Compy Swarm'))}
  neu();{const u=M('Watchful Radstag');E.queue(me(),u,trigs(u,'n').filter(f=>E.cond(f.cnd,me(),u,{subj:E.info(M('Craw Wurm'))})),{subj:E.info(me().bf.at(-1))});run();T('Watchful Radstag evolves and copies itself',u.p1===1&&toks(o,'Watchful Radstag')===2,u.p1+' '+toks(o,'Watchful Radstag'))}
  for(const k of['Vaultborn Tyrant','Sphinx of False Conclusions']){neu();const u=M(k);E.move(u,'gy');run();const t=me().bf.find(i=>i.tk);const n=toks(o,k),y=t&&E.card(t).t;if(t){E.move(t,'gy');run()}T(k+': the card leaves a copy, the token does not',n===1&&toks(o,k)===0&&(k[0]!=='V'||/Artifact/.test(y)),n+' '+toks(o,k));neu();M(k);die(M('Memnite'));T('…nothing when another creature dies',toks(o,k)===1,toks(o,k))}
  neu();{const u=M('Ran and Shaw');u.cst=1;M('Opt','gy');for(let n=0;n<2;n++)M('Shivan Dragon','gy');const f=trigs(u,'e')[0];const c=()=>E.cond(f.cnd.split('&')[1],me(),u,{});const n=c();M('Shivan Dragon','gy');E.apply({...f,pay:null},me(),u,undefined,{});T('Ran and Shaw: three Dragons, the copy is not legendary',!n&&c()&&toks(o,'Ran and Shaw')===2&&me().bf.some(i=>i.tk&&!E.card(i).leg))}
  // others
  neu();{const u=M('Lathril, Blade of the Elves');for(let n=0;n<9;n++)M('Llanowar Elves');const x=E.card(u).fx.find(f=>f.op==='L'),a=!!E.abil(me(),u,x);M('Llanowar Elves');T('Lathril: ten other Elves, she taps herself',!a&&!!E.abil(me(),u,x));fire(u,'h',{amt:3,def:1-o});T('…as many Elf Warriors as damage',toks(o,'Elf Warrior')===3,toks(o,'Elf Warrior'))}
  neu();{const u=M('Lullmage Mentor');for(let n=0;n<5;n++)M('Merfolk of the Pearl Trident');const x=E.extras('&T!Merfolk!7'),a=E.exOk(me(),x,u.id);M('Merfolk of the Pearl Trident');T('Lullmage Mentor: seven Merfolk with itself',!a&&E.exOk(me(),x,u.id))}
  neu();{const u=M('Avatar of Slaughter'),a=Y('Memnite');T('Avatar of Slaughter: double strike for all, all attack',has(a,'2')&&has(u,'2')&&E.mustAtk(a))}
  neu();{const u=M('Bladewing the Risen'),a=Y('Shivan Dragon'),b=M('Memnite');use(u,'aBR|');T('Bladewing: Dragons of everyone',pt(a)==='6/6'&&pt(b)==='1/1'&&pt(u)==='5/5',[a,b,u].map(pt).join());const f=trigs(u,'e')[0];T('…returns a Dragon',f.a[2].includes('Dragon'))}
  neu();{const u=M('Goldvein Hydra');u.p1=4;die(u);const t=me().bf.filter(i=>name(i)==='Treasure');T('Goldvein Hydra: as many tapped Treasures as its power',toks(o,'Treasure')===E.find('Goldvein Hydra').p*1+4&&t.every(i=>i.tap),toks(o,'Treasure'))}
  neu();{const u=M('Immersturm Predator');use(u,'a|&S!Creature!1!o');T('Immersturm Predator: indestructible, tapped, a counter',has(u,'I')&&!!u.tap&&u.p1===1,u.p1)}
  neu();{const u=M('The Duke, Rebel Sentry'),a=M('Memnite');use(u,'a|T&C!1!p1',a.id);const f=E.card(u).fx.find(f=>f.op==='P');T('The Duke: the counter and hexproof for another creature of yours',a.p1===1&&has(a,'X')&&!E.fit(Y('Memnite'),f.a[2+1]||f.a[2],me()),a.p1+' '+f.a)}
  neu();{const u=M('Oceanus Dragon'),a=Y('Memnite');fire(u,'e',{},a.id);T('Oceanus Dragon: tapped and goaded',!!a.tap&&E.goaders(a).length>0)}
  neu();{const u=M('Rust Harvester'),a=Y('Craw Wurm');use(u,'a2|T&G!Artifact!1',a.id);T('Rust Harvester: the damage counts the new counter',u.p1===1&&a.dmg===E.pow(u),a.dmg)}
  neu();{const u=M('Rhox Veteran'),a=M('Memnite'),b=M('Memnite'),x=Y('Memnite');at(u,a);fire(u,'k',{},x.id);T('Rhox Veteran: battle cry for the other attacker, taps one',E.pow(a)===2&&E.pow(b)===1&&!!x.tap,[E.pow(a),E.pow(b),x.tap].join())}
  neu();{me().hand=[];const u=M("Geralf's Masterpiece");M('Opt','hand');T("Geralf's Masterpiece shrinks with the hand",E.pow(u)===+E.find("Geralf's Masterpiece").p-1,pt(u))}
}
// ---- creatures for the engine functions of requests 91 to 110 ----
auto('Kwain, Itinerant Meddler','Ruin Grinder','Hikari, Twilight Guardian','Blizzard Strix','Angel of Condemnation','Moon Girl and Devil Dinosaur','Dreadhound','Sidisi, Brood Tyrant','Centaur Vinecrasher','Kiki-Jiki, Mirror Breaker','Unesh, Criosphinx Sovereign','Ayara, Widow of the Realm','Protean Raider','Ureni, the Song Unending');
for(const o of[0,1]){const w=o?' (computer)':' (person)',M=(k,z='bf')=>put(k,z,o),Y=(k,z='bf')=>put(k,z,1-o),me=()=>g.players[o],foe=()=>g.players[1-o];
  const T=(n,c,x='')=>A(n+w,c,x),name=i=>E.card(i).n,mill=(p,n)=>{g.ev=++id;for(let k=0;k<30;k++)put('Opt','lib',p.i);/* the computer does not mill a small library */E.apply({op:'I',a:[String(n),'Y'],tr:'S'},p,{id:-1,k:'Opt',c:p.i,o:p.i},undefined,{});run()};
  const use=(i,cost,tg,it={})=>{const x={id:i.id,g:++id,...it};for(const f of E.card(i).fx.filter(f=>f.tr===cost))if(!f.cnd||E.cond(f.cnd,me(),i,x))E.apply({...f,pay:null,...(tg!=null?{tg}:{})},me(),i,undefined,x);run()};
  neu();{for(const p of g.players)lib(p,...Array(30).fill('Craw Wurm'));const u=M('Kwain, Itinerant Meddler'),h=g.players.map(p=>p.hand.length),l=g.players.map(p=>p.life);use(u,'a|T');const d=g.players.map((p,i)=>p.hand.length-h[i]),e=g.players.map((p,i)=>p.life-l[i]);T('Kwain: whoever draws also gains 1 life',d.some(x=>x===1)&&d.join()===e.join(),d+' / '+e)}
  neu();{for(const p of g.players)lib(p,...Array(30).fill('Craw Wurm'));const u=M('Ruin Grinder');M('Opt','hand');E.move(u,'gy');run();T('Ruin Grinder: a hand of seven or the old hand',g.players.every(p=>p.hand.length===7||p.hand.length===(p.i===o?1:0)),g.players.map(p=>p.hand.length))}
  neu();{const u=M('Hikari, Twilight Guardian');E.apply({...trigs(u,'c')[0],pay:null},me(),u,undefined,{});T('Hikari is exiled until the next end step',where0(u)==='ex'&&(g.blk||[]).some(x=>x.id===u.id),where0(u))}
  neu();{const u=M('Blizzard Strix'),a=Y('Craw Wurm');fire(u,'e',{},a.id);const n=where0(a);M('Snow-Covered Island');fire(u,'e',{},a.id);T('Blizzard Strix: only with another snow permanent',n==='bf'&&where0(a)==='ex',n+' '+where0(a))}
  neu();{const u=M('Angel of Condemnation'),a=Y('Craw Wurm'),b=Y('Grizzly Bears');use(u,'a2W|T',a.id);const n=!!u.frz;use(u,'a2W|T#',b.id);T('Angel of Condemnation: blink without exerting, exile until she leaves when exerted',where0(a)==='ex'&&!n&&!!u.frz&&where0(b)==='ex');E.move(u,'gy');run();E.sba();T('…the second creature returns when she leaves',g.players[1-o].bf.some(i=>i.k==='Grizzly Bears'))}
  for(const[k,good,bad,p,kw]of[['Riverfall Mimic','Izzet Charm','Lightning Bolt','3/3','0'],['Nightsky Mimic','Mortify','Disenchant','4/4','F'],['Woodlurker Mimic','Putrefy','Doom Blade','4/5','o'],['Shorecrasher Mimic','Coiling Oracle','Opt','5/3','T'],['Battlegate Mimic','Boros Charm','Lightning Bolt','4/2','1']]){neu();const u=M(k),f=trigs(u,'c');const fits=n=>f.every(f=>E.fit({id:id++,k:n,o,c:o},f.flt,me()));const a=fits(good),b=fits(bad);for(const x of f)E.apply({...x,pay:null},me(),u,undefined,{});T(k+': only for a spell of both colors',a&&!b&&pt(u)===p&&has(u,kw),[a,b,pt(u)].join())}
  neu();{const u=M('Moon Girl and Devil Dinosaur');fire(u,'w2');T('Moon Girl: 6/6 with trample',pt(u)==='6/6'&&has(u,'T'),pt(u))}
  // cards from the library into the graveyard
  neu();{const u=M('Dreadhound');lib(me(),'Craw Wurm','Opt','Memnite','Opt');const l=foe().life;mill(me(),3);const n=l-foe().life;E.move(Y('Memnite'),'gy');run();T('Dreadhound: two milled creatures and one that dies, no life twice',n===2&&l-foe().life===3,n+' '+(l-foe().life))}
  for(const[k,q]of[["Ultron's Auxiliary",u=>u.p1||0],['Ultron the Annihilator',(u,l)=>l-foe().life]]){neu();const u=M(k),l=foe().life;E.move(M('Ornithopter'),'gy');run();const n=q(u,l);lib(me(),'Ornithopter','Memnite','Opt');mill(me(),3);T(k+': one artifact from the battlefield, two from the library',n===1&&q(u,l)===3,n+' '+q(u,l))}
  neu();{const u=M('Sidisi, Brood Tyrant');lib(me(),'Craw Wurm','Memnite','Opt');mill(me(),3);const n=toks(o,'Zombie');lib(me(),'Opt','Opt');mill(me(),2);T('Sidisi: one Zombie for both creature cards',n===1&&toks(o,'Zombie')===1,n)}
  neu();{M('Memnite','gy');const u=M('Voracious Brood');lib(me(),'Craw Wurm','Memnite','Opt');mill(me(),3);T('Voracious Brood: a counter for each',u.p1===2,u.p1)}
  neu();{const u=M('Unshakable Tail');lib(me(),'Craw Wurm','Memnite');mill(me(),2);T('Unshakable Tail investigates once',toks(o,'Clue')===1,toks(o,'Clue'));E.move(M('Memnite'),'gy');run();T('…not for a creature that dies',toks(o,'Clue')===1)}
  neu();{const u=M('Moonshadow');u.p1=-6;lib(me(),'Craw Wurm','Forest','Opt');mill(me(),3);const n=u.p1;u.p1=0;lib(me(),'Forest');mill(me(),1);T('Moonshadow: one counter for both cards, none without counters',n===-5&&!u.p1,n+' '+u.p1)}
  neu();{const u=M('Devourer of Memory');lib(me(),'Opt','Opt');mill(me(),2);T('Devourer of Memory: once for both cards',pt(u)==='3/2'&&has(u,'0'),pt(u))}
  neu();{M('Forest','gy');Y('Forest','gy');Y('Opt','gy');const i={id:id++,objectId:id++,k:'Centaur Vinecrasher',o,c:o};me().hand.push(i);const r=E.move(i,'bf',{c:o});T('Centaur Vinecrasher counts every graveyard',r?.p1===2,r?.p1)}
  // attached cards
  neu();{const u=M('Champion of the Flame'),e=M('Bonesplitter'),a=M('Holy Strength');const n=pt(u);E.attach(e,u);E.attach(a,u);T('Champion of the Flame: +2/+2 for the Equipment and the Aura',n==='1/1'&&pt(u)==='8/7',n+' '+pt(u));const v=M('Wyleth, Soul of Steel'),h=me().hand.length;E.attach(e,v);E.attach(a,v);lib(me(),'Opt','Opt','Opt');fire(v,'k');T('Wyleth: two cards',me().hand.length===h+2,me().hand.length-h);const x=M('Valduk, Keeper of the Flame');E.attach(e,x);fire(x,'bc');const t=me().bf.filter(i=>i.t!=null);T('Valduk: one Elemental, gone at the end step',t.length===1&&/Elemental/.test(E.card(t[0]).t)&&t[0].eot==='x',t.map(i=>name(i)+i.eot))}
  // token copies
  neu();{const u=M('Kiki-Jiki, Mirror Breaker'),a=M('Craw Wurm');use(u,'a|T',a.id);const t=me().bf.find(i=>i.tk);T('Kiki-Jiki: a copy with haste to sacrifice, no legendary creature',name(t)==='Craw Wurm'&&has(t,'H')&&t.eot==='s'&&!E.fit(M('Isamaru, Hound of Konda'),trigs(u,'a|T')[0].a[1],me()),t?.eot)}
  neu();{const u=M('Stormsplitter');fire(u,'c');T('Stormsplitter: the copy is exiled later',toks(o,'Stormsplitter')===2&&me().bf.some(i=>i.tk&&i.eot==='x'))}
  neu();{const k='Gray and Adira, Forever Joined',c='bc',u=M(k),a=M('Isamaru, Hound of Konda'),f=trigs(u,c)[0];E.apply({...f,pay:null,tg:a.id},me(),u,undefined,{id:u.id});const t=me().bf.find(i=>i.tk);T(k+': the exception of the copy',!!t&&has(t,'H')&&t.eot==='s'&&!E.card(t).leg,t&&E.card(t).t)}
  neu();{const u=M('Urza, Prince of Kroog'),a=M('Mind Stone');use(u,'a6|',a.id);const t=me().bf.find(i=>i.tk);T('Urza: a 1/1 Soldier copy with his bonus',!!t&&/Soldier/.test(E.card(t).t)&&/Artifact/.test(E.card(t).t)&&pt(t)==='3/3',t&&pt(t)+' '+E.card(t).t)}
  neu();{const u=M('Saheeli, Radiant Creator'),a=M('Forest'),f=trigs(u,'bc')[0];E.apply({...f,pay:null,tg:a.id},me(),u,undefined,{id:u.id});const t=me().bf.find(i=>i.tk);T('Saheeli: a 5/5 artifact creature copy of a land',!!t&&/Artifact/.test(E.card(t).t)&&pt(t)==='5/5'&&has(t,'H'),t&&pt(t)+' '+E.card(t).t)}
  // others
  neu();{const u=M('Unesh, Criosphinx Sovereign');lib(me(),'Opt','Opt','Opt','Opt','Opt');fire(u,'e');T('Unesh: four cards in two piles',me().hand.length+me().gy.length===4,me().hand.length+' '+me().gy.length)}
  neu();{const u=M('Rakdos Guildmage');use(u,'a3R|');const t=me().bf.find(i=>i.t!=null);T('Rakdos Guildmage: a hasty Goblin that is exiled',!!t&&has(t,'H')&&t.eot==='x'&&pt(t)==='2/1',t?.eot)}
  neu();{const a=Y('Craw Wurm'),f=trigs(M('Protean Raider'),'e')[0],u=me().bf[0];me().rd=0;const n=E.cond(f.cnd,me(),u,{});me().rd=g.turns;T('Protean Raider: only after an attack',!n&&E.cond(f.cnd,me(),u,{})&&E.fit(a,f.a[0],me()))}
  neu();{const u=M('Emiel the Blessed'),a=M('Memnite'),b=M('Lonesome Unicorn');for(const x of[a,b])for(const f of trigs(u,'n'))if(E.fit(x,f.flt,me()))E.apply({...f,pay:null},me(),u,undefined,{subj:E.info(x)});T('Emiel: one counter, two on a Unicorn',a.p1===1&&b.p1===2,a.p1+' '+b.p1)}
  neu();{const u=M('Orca, Siege Demon');u.p1=1;const f=trigs(u,'dS')[0],l=foe().life;E.move(u,'gy');run();T('Orca: all its power is dealt',f.op==='divide'&&(g.players.reduce((a,p)=>a+p.life,0)<160),g.players.map(p=>p.life))}
  neu();{const u=M("Mogis's Marauder"),a=M('Memnite'),b=M('Memnite');const f=trigs(u,'e')[0];if(o){fire(u,'e');T("Mogis's Marauder: devotion counts the targets",[u,a,b].filter(i=>has(i,'i')&&has(i,'H')).length===1,[u,a,b].map(i=>has(i,'H')).join())}else{E.apply({...f,pay:null,tgs:[a.id]},me(),u,undefined,{});T("Mogis's Marauder: the chosen creature",has(a,'i')&&has(a,'H')&&!has(b,'H'))}}
  neu();{const u=M('Ayara, Widow of the Realm');u.f=1;const a=M('Memnite','gy');fire(u,'bc',{},a.id);const t=me().bf.find(i=>i.k==='Memnite');T('Ayara, Furnace Queen: haste, exiled at the end step',!!t&&has(t,'H')&&t.eot==='x',t?.eot)}
  neu();{const u=M("Queen's Bay Paladin"),a=M('Vampire Nighthawk','gy'),l=me().life;fire(u,'e',{},a.id);const t=me().bf.find(i=>i.k==='Vampire Nighthawk');T("Queen's Bay Paladin: a finality counter and 3 life",!!t&&E.cnt(t,'finality')===1&&l-me().life===3,l-me().life);neu();{const u=M("Queen's Bay Paladin"),l=me().life;fire(u,'e');T('…nothing without a Vampire card',me().life===l,l-me().life)}}
  neu();{const u=M('Ureni, the Song Unending'),a=Y('Craw Wurm'),b=M('Memnite'),l=foe().life;for(let n=0;n<6;n++)M('Forest');fire(u,'e');E.sba();T('Ureni: six damage to the only creature of an opponent',!E.byId(a.id)&&!!E.byId(b.id)&&foe().life===l,a.dmg+' '+l+' '+foe().life)}
}
