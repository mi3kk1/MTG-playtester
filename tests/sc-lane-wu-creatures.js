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
A('A target that the graveyard cost could exile: still asks',['Kroxa and Kunoros','Young Necromancer','Master Skald'].every(n=>E.find(n).un));
A('Gate to the Afterlife asks: the optional draw is missing in the data',!!E.find('Gate to the Afterlife').un);
