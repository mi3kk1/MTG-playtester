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
