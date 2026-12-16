// ---------- Interface ----------
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const LS={get(k,d){try{const v=localStorage.getItem('ctt.'+k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem('ctt.'+k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem('ctt.'+k)}catch{}}};
const IMG=LS.get('img3',{});let imgState='';
// Image sources in a fixed order. If one fails, the next takes over. Every start begins with Scryfall again.
const UID=new Map(),QN={sf:'Scryfall',ar:'Archidekt',ed:'EDHREC',ga:'Gatherer'},QS=['sf','ar','ed','ga'],qst={},badI=new Set();
const front=c=>c.front||c;
function imgUrl(q,k){if(q==='sf')return IMG[k]?.u;const c=/^T\d+$/.test(k)?null:find(k);if(!c)return;if(q==='ga')return'https://gatherer.wizards.com/Handlers/Image.ashx?type=card&name='+encodeURIComponent(k);
  const f=front(c),id=UID.get(f.n);if(!id)return;const bk=norm(k)!==norm(f.n)&&/^(Dou|Mod|Mel)/.test(f.mode||f.back?.mode||'');return`https://card-images.${q==='ar'?'archidekt':'edhrec'}.com/grid/${bk?'back':'front'}/${id[0]}/${id[1]}/${id}.webp`}
// best source for a card; fallbacks only once Scryfall has really failed
const imgOf=k=>{for(const q of QS){if(qst[q]==='aus'||badI.has(q+k)||(q!=='sf'&&qst.sf!=='aus'))continue;const u=imgUrl(q,k);if(u)return{u,q}}return null};
const nCnt={};
function imgOk(e){const q=e.dataset.q;nCnt[q]=(nCnt[q]||0)+1;if(q!=='sf'&&qst[q]!=='ok'){qst[q]='ok';upQ()}}
function imgErr(e){const{q,k}=e.dataset;badI.add(q+k);nCnt['-'+q]=(nCnt['-'+q]||0)+1;if(!nCnt[q]&&nCnt['-'+q]>=3&&qst[q]!=='aus'){qst[q]='aus';upQ();redraw()}
  const n=imgOf(k);if(n){e.dataset.q=n.q;e.src=n.u}else{e.parentNode.classList.remove('im');e.remove()}}
function upQ(){const a=QS.find(q=>q!=='sf'&&qst[q]==='ok');imgState=qst.sf==='aus'?(a?'alt':QS.every(q=>qst[q]==='aus')?'off':imgState||'alt'):imgState;const e=$('#qs');if(e)e.textContent=qText()}
const qText=()=>qst.sf!=='aus'?'':imgState==='off'?'No image source can be reached.':`Scryfall can’t be reached here. Card images come from ${QN[QS.find(q=>q!=='sf'&&qst[q]!=='aus')]||'nowhere'} instead.`;
const S=Object.assign({seats:['shil','mish','atla','zeth'],lists:{},lvl:'1',stop:'smart',start:'rnd',tempo:'k',mull:'cmd',theme:'auto',names:['','','','']},LS.get('setup',{}));
const nam=(j,k)=>(S.names?.[j]||'').trim()||(j?dname(k).split(',')[0]:'');
if(!(S.v>=3)){S.v=3;S.seats=['shil','mish','atla','zeth'].map((d,j)=>S.lists[S.seats[j]]?S.seats[j]:d);LS.del('game');LS.del('img')}
if(!(S.v>=3.1)){S.v=3.1;S.tempo='k'}
let U={view:'setup',sel:null,mode:null,def:1,from:0,picks:[],dlg:null,fast:false},undo=[],timer=null,DK={};
const kcol=c=>{const s=c.col||(c.land?(c.mana?.c.length===1&&c.mana.c!=='C'?c.mana.c:''):'');return s.length>1?'M':s||'C'};
const pips=c=>symbols(c).map(s=>`<i class="pip p${s.length===1?s:''}" style="font-style:normal">${esc(s.length===2&&!/\d/.test(s)?s[0]+'/'+s[1]:s)}</i>`).join('');
const typ=t=>t;
const KN={F:'flying',R:'reach',T:'trample',H:'haste',V:'vigilance',D:'deathtouch',L:'lifelink',1:'first strike',2:'double strike',I:'indestructible',X:'hexproof',M:'menace',w:'islandwalk',K:'forestwalk',A:'attacks each combat if able',h:'flanking',O:'can’t be blocked by more than one creature',E:'can block only creatures with flying',e:'doesn’t untap during your untap step',Q:'mountainwalk',P:'plainswalk',S:'can only be blocked by sea monsters',W:'ward',f:'flash',d:'defender',U:'can’t be countered',t:'enters tapped',z:'free if your commander is on the battlefield',Z:'alternative cost available',u:'undying',p:'persist',s:'swampwalk',i:'intimidate',j:'can’t block',0:'unblockable',v:'delve',n:'infect',q:'can’t be blocked by tokens',y:'can only be blocked by Spirits',x:'can’t be blocked by toughness 3 or greater',g:'can’t be blocked by the monarch',o:'wither','&':'myriad','%':'improvise','$':'convoke'};
// Wording of a filter: adjectives first, then the noun, then additions such as "with flying"
const COLW=new Set(['White','Blue','Black','Red','Green','Colorless','Legendary','Basic','Artifact','Enchantment','Creature','Snow']);
const sub=x=>x==='@'||/^[A-Z][a-z]/.test(x)&&!COLW.has(x);
const rank=t=>/^(other|white|blue|black|red|green|colorless|legendary|basic|multicolored|modified|attacking|blocking|nontoken|non.*)$/.test(t)?0:/^(with|without|above|of|that|on|at|died|attacked|damaged|dealt|mana|matching|even|except)\b/.test(t)?3:/^(artifact|enchantment)$/.test(t)?1:2;
// plural: the first type word gets its plural form
const IRR={Elf:'Elves',Dwarf:'Dwarves',Wolf:'Wolves',Werewolf:'Werewolves',sorcery:'sorceries',Myr:'Myr',Merfolk:'Merfolk',Human:'Humans',Samurai:'Samurai',Eldrazi:'Eldrazi',Phyrexian:'Phyrexians',Plains:'Plains',Mercenary:'Mercenaries',Faerie:'Faeries',Ally:'Allies',Harpy:'Harpies',Fungus:'Fungi',Octopus:'Octopuses'};
const plur=w=>IRR[w]||(/(s|x|ch|sh)$/.test(w)?w+'es':w+'s');
const flP=f=>!f?'':flT(f).split(' or ').map(t=>{const w=t.split(' ');let k=w.findIndex(x=>/^(with|without|above|of|that|on|at|died|attacked|damaged|dealt|mana|matching|even|except)$/.test(x));if(k<0)k=w.length;if(!k)return'creatures '+t;if(/^(white|blue|black|red|green|colorless|legendary|basic|nontoken|non\S*|other|multicolored|modified|attacking|blocking)$/.test(w[k-1]))w[k-1]+=' permanents';else w[k-1]=plur(w[k-1]);return w.join(' ')}).join(' or ');
const flT=f=>(f||'').split('/').map(a=>a.split('.').filter((m,_,M)=>m!=='Creature'||!M.some(sub)).map(m=>/^no[#\d]/.test(m)?'other':m==='multi'?'multicolored':m.startsWith('mv#')?'matching mana value':/^mv\d/.test(m)?'mana value '+m.slice(2):m==='@'?'tribal creature':({White:'white',Blue:'blue',Black:'black',Red:'red',Green:'green',Colorless:'colorless',nofly:'without flying',fly:'with flying'})[m]?({White:'white',Blue:'blue',Black:'black',Red:'red',Green:'green',Colorless:'colorless',nofly:'without flying',fly:'with flying'})[m]:m==='Vehicle'?'Vehicle':m==='Pirate'?'Pirate':m==='nontoken'?'nontoken':m==='token'?'token':/^mv/.test(m)?'mana value '+m.slice(2)+' or greater':/^lt/.test(m)?/^lt\d+$/.test(m)?'mana value '+(m.slice(2)-1)+' or less':m==='lt#nLand+1'?'mana value up to your number of lands':m==='lt#sm+1'?'mana value up to that of the sacrificed card':'mana value X or less':m==='p1c'?'with a +1/+1 counter':m==='m1c'?'with a −1/−1 counter':m==='ctr'?'with a counter':m==='mod'?'modified':m==='pgb'?'above its base power':m==='dtt'?'died this turn':m.startsWith('cn:')?`with a ${ctN(m.slice(3))} counter`:m==='atkd'?'attacked this turn':m==='dmgd'?'damaged':m==='hme'?'dealt damage to you':m==='dfd'?'with defender':m==='nown'?'that you don’t own':m==='pir3'?'of a player hit by three Pirates':m==='chc'?'of the chosen color':m==='maxs'?'at max speed':m==='opp'?'of an opponent':m.startsWith('id:')?(byId(+m.slice(3))?card(byId(+m.slice(3))).n:'artifact'):m==='atkr'?'attacking':m==='blkr'?'blocking':m==='perm'?'permanent':m==='even'?'even mana value':m==='onc'?'on a creature':m==='nocmd'?'except commanders':m==='Basic'?'basic':/^pl/.test(m)?'with lesser power':/^eq/.test(m)?'with mana value '+m.slice(2).replace('#x','X'):/^pw/.test(m)?'with power '+m.slice(2)+' or greater':({Creature:'creature',Land:'land',Artifact:'artifact',Enchantment:'enchantment',Instant:'instant',Sorcery:'sorcery',nonCreature:'noncreature',nonLand:'nonland',Legendary:'legendary'}[m]||(/^non(White|Blue|Black|Red|Green|Legendary|Basic|Enchantment|Planeswalker)$/.test(m)?m.toLowerCase():m.replace('non','non-')))).sort((a,b)=>rank(a)-rank(b)).join(' ')).filter(Boolean).join(' or ');
let nnO=null;const fxTn=(f,n)=>{nnO=typeof n==='number'?n:null;const r=fxT(f);nnO=null;return r};
const voteT=a=>{const T=x=>x?x.split('§').map(y=>fxT({tr:'S',...parseFx('S:'+y.replace(/@/g,','))})).join(', '):'nothing';return a[0]==='d'?`each player votes ${a[1]} or ${a[2]}: per ${a[1]} vote ${T(a[3])}; per ${a[2]} vote ${T(a[4])}`:`each player votes ${a[1]} or ${a[2]}: if ${a[1]} wins, ${T(a[3])}; otherwise ${T(a[4])}`};
const nn=s=>nnO!=null&&s!=null&&s!==''&&!/^\d+$/.test(s)?String(nnO):s==null||s===''?'1':/^\d+$/.test(s)?s:s[0]==='v'?'devotion':/^[na][A-Z@]/.test(s)?`1 per ${flT(s.slice(1))}`:s[0]==='g'?`1 per ${flT(s.slice(1))} in the graveyard`:s==='@'?'that much':s==='gp'?'the greatest power among your creatures':s==='ms'?'mana spent':s==='oll'?'the life opponents lost':s==='atn'||s==='atn+-1'?'1 per attacker':s==='shr'?'1 per attacker sharing a type':s==='wk'?'1 per destroyed card':s==='mho'?'1 per card in an opponent’s hand':s==='mxl'?'the damage dealt to an opponent':s==='hdf'?'the difference in hand size':s==='otl'?'1 per tapped land of an opponent':s==='cct'?'1 per commander cast':s==='sa+-1'?'1 per earlier spell':s==='c1'?'1 per +1/+1 counter on it':s==='cs'||s==='qc'?'1 per counter on it':s==='tc'||s==='tca'?'that many':s==='its'?'toughness':s==='net'?'1 per new creature':s==='pen'?'1 per energy':s==='po'?'1 per poison counter on opponents':s==='pex'?'1 per experience':s.startsWith('c:')?`1 per ${ctN(s.slice(2))} counter`:s==='fo'?'1 per opponent':s==='ang'?'1 (Angel: toughness)':s==='tt'||s==='st'?'toughness':s==='tp'||s==='sp'||s==='op'?'power':'X';
const tys=s=>{const t=s.replace('f','');return t.length>=4?'a permanent':[...t].map(x=>({c:'a creature',a:'an artifact',e:'an enchantment',p:'a planeswalker',l:'a land'}[x])).filter(Boolean).join(' or ')||'a player'};
const tyP=s=>s.length>=4?'all permanents':'all '+[...s].map(x=>({c:'creatures',a:'artifacts',e:'enchantments',p:'planeswalkers',l:'lands'}[x])).filter(Boolean).join(', ');
const ktn=(F,one)=>{const t=flT(F);return/^[a-z]+$/.test(t)&&!/^(white|blue|black|red|green|colorless|legendary)$/.test(t)||/^[A-Z][a-z]+$/.test(t)?t+' card'+(one?'':'s'):t?`card${one?'':'s'} (${t})`:'card'+(one?'':'s')};
const TRIV=/^(Creature|Artifact|Enchantment|Planeswalker|nonLand|perm)(\/(Creature|Artifact|Enchantment|Planeswalker))*$/,zus=F=>F&&!TRIV.test(F)?(t=>t?` (${t})`:'')(flT(F).replace(/\bcreature\b ?/g,'').trim()):'';
const VB={d:'destroy #',x:'exile #',h:'return # to hand',s:'shuffle # into the library',q:'sacrifice #'};
const wn=w=>({O:'each opponent',T:'a player of your choice',A:'each player',U:'that player',Y:'you',P:'the active player',X:'the affected player',F:'the defending player'}[w]||'');
const cwN={White:'white',Blue:'blue',Black:'black',Red:'red',Green:'green'},rst={gy:'the rest to the graveyard',top:'the rest stays on top'};
const wardT=c=>{const[m,e]=(c||'').split('|');return costT(m,e).replace(' mana',' mana')};
// texts of the extended commands
const FX2={
  pds:()=>'the top instant or sorcery on the stack deals no damage this turn',zfk:()=>'put this card’s counters on the target',abr:a=>`this card’s abilities cost ${nn(a[0])} less`,
  sd:a=>`${a[4]?flT(a[4])+': ':''}${a[1]==='a'?'your other sources':a[1]==='Y'?'your sources':'sources'}: ${a[3]==='n'?'noncombat damage':'damage'}${a[2]==='O'?' to opponents':a[2]==='Y'?(a[6]?' to your permanents':' to you and your permanents'):''}${a[6]||a[5]?' ('+flT(a[6]||a[5])+')':''} ${({x2:'is doubled',x3:'is tripled',h:'is halved',0:'is prevented'})[a[0]]||'+'+a[0]}`,
  anv:a=>`${a[0]==='T'?'a Vehicle':'it'} becomes an artifact creature until end of turn`,ana:a=>`until end of turn, ${a[0]==='A'?'each noncreature artifact':'a noncreature artifact'} becomes ${a[2]}${a[3]?' with '+[...a[3]].map(k=>KN[k]).join(', '):''}`,sdt:()=>'saddle a Mount',mtv:()=>'the exiled cards return when the token leaves',mlm:()=>'becomes a 4/3 copy of a creature that crewed it until end of turn',ulk:a=>`unlock ${a[0].replace(/‚/g,',')}`,fcl:()=>'cast spells from the graveyard this turn',xtf:()=>'exile and return it transformed',
  ndm:()=>'its combat damage is prevented this turn',palm:()=>'prevent the next damage to you and throw it back',kz:()=>'exile this creature instead',dpw:()=>'double the power of a creature you control',nbl:a=>`up to ${a[0]} creatures can’t block this turn`,rkc:()=>'each creature deals 1 damage to its controller',thl:()=>'each player loses a third of their life',ash:()=>'the second time each turn, 2 damage to opponents and their creatures; the third time, 4 red mana',gwk:()=>'3 damage to an opponent and each of their creatures',wkt:()=>'a creature of the defender becomes 0/1 without abilities',
  kln:a=>`each player keeps ${a[0]} lands`,kpa:()=>'each player keeps one artifact, one creature, one enchantment and one planeswalker',nop:()=>'then this card stays',xp:a=>a.length<3?`attached creature has protection from ${cwN[a[0]]}`:`exile the top ${nn(a[0])} card(s) of ${a[1]==='Y'?'your library':a[1]==='T'?'an opponent’s library':'that player’s library'}, playable ${({0:'this turn',n:'until the end of your next turn','*':'permanently',e:'in turns in which you sacrificed'})[a[2]]}`,xpz:()=>'you may cast this card',xpa:()=>'you may cast the cards exiled with it this turn',xgy:a=>`you may cast ${flT(a[0])} from an opponent’s graveyard this turn`,nrf:()=>'exile a creature or planeswalker from each graveyard',j8:()=>'cast a nonland card from each library for free',gw3:()=>'cast instants and sorceries from any graveyard this turn',vke:()=>'put the cards exiled with it into the graveyard, that much damage to each opponent',ez:a=>a[0]==='gli'?'at end of turn, whatever is left becomes Eldrazi Spawn':'at end of turn',gli:()=>'leftovers become Eldrazi Spawn',esc:a=>a[0]==='nonLand'?`cards in the graveyard have escape (mana cost and exile ${a[2]} cards)`:'creatures in the graveyard have escape this turn',ncs:()=>'no more spells this turn after that',zar:()=>'a creature from the defender’s hand attacks along with yours',grp:()=>'return a card milled or discarded this turn to hand',dar:a=>`${a[1]==='lib'?'put any number of cards from hand on the bottom of the library':'discard any number of cards'}, then draw that many plus ${a[0]}`,drr:a=>`dredge ${a[0]} instead of ${a[1].replace(/‚/g,',')} (mill ${a[0]}, return this card)`,drg:a=>`Dredge ${a[0]}`,
  cbn:()=>'put your commander from the command zone into your hand',xld:a=>nn(a[0])==='1'?'an additional land this turn':`${nn(a[0])} additional lands this turn`,slb:()=>'put this card on the bottom of the library',lb3:()=>'put it third from the top of the library',tps:()=>'tap this card',exr:()=>'exert it, it won’t untap next time',frc:()=>'opposing creatures must attack this turn',mwc:()=>'on your turn nobody blocks, on another player’s turn nobody attacks you',lgi:()=>'exile all your creatures until the next combat',emb:a=>`Emblem: ${descr(TOK[+a[0]]).join(', ')}`,jc1:()=>'until your next turn, attackers against you get −1/−0',win:()=>'you win the game',gxt:a=>`${nn(a[0])} creature(s): “${trT(pfx(sh2(a[1])))}${fxT(pfx(sh2(a[1])))}” until end of turn`,par:()=>'everyone reveals their top card, a Map token for each nonland, then everyone draws',rng:()=>'the Ring tempts you',wmf:()=>'secretly choose a number: the highest takes that much damage, everyone except the lowest gets 7 new cards',rsk:()=>'an opponent takes 4 damage, otherwise you draw 3 cards',cgh:()=>'an opponent lets you draw 3 cards, otherwise you mill 3 and they take damage equal to the mana values',pwb:()=>'reveal the top card, cast it for free if it has the same mana value',tbt:()=>'the opponent mills 1 to 3 and casts the next nonland card for free',mbs:()=>'tap any number of Myr, each gives +1/+0 and 1 damage',enc:()=>'one copy with haste per opponent until end of turn',cvc:()=>'each creature that helped pay connives',ctx:()=>'counter whatever targets you or your creatures',htk:()=>'gain control of all that player’s artifacts',ovm:()=>'your next instant or sorcery can’t be countered',
  warp:a=>`${flP(a[0])} in hand have warp ${symbols(a[1]).join(' ')}`,off:a=>`offering: sacrifice ${flT(a[0])} and pay the difference`,jwl:()=>'if an attacker gets through unblocked, the opponent draws 3 and takes this card',shl:()=>'is shuffled into the library instead of going to the graveyard',gsp:()=>'Treasures give 2 mana',wsp:()=>'once per turn, cast a spell from exile for free',cwp:a=>a[0]?`crews with +${a[0]} power`:'the owner reveals the top card, a permanent enters the battlefield',cwn:a=>`your Vehicles have crew ${a[0]}`,moon:()=>'enchanted permanent is just a colorless land',fls:a=>`${flP(a[0])} castable any time`,god:a=>`only a creature with devotion ${a[1]} or more`,dvp:()=>'your devotion is 1 higher',los:a=>`opponents lose ${KN[a[0]]}`,noag:()=>'attacks each player at most once per turn',tto:a=>`opponents’ permanents enter tapped (${flT(a[0])})`,gem:()=>'Treasures are also Equipment (+2/+0)',krm:()=>'red mana stays in the pool',esc2:()=>'',fbx:()=>'is exiled after it resolves',
pk:a=>`put ${a[0]==='ex'?'a card exiled with it':`${nn(a[2])==='1'?'one':nn(a[2])} of these cards`}${a[1]?' ('+flT(a[1])+')':''} ${a[3]==='bf'?'onto the battlefield':a[3]==='top'?'on top of the library':'into your hand'}`,
  dg:a=>`look at the top ${nn(a[0])} ${nn(a[0])==='1'?'card':'cards'}, ${nn(a[1])==='1'?'one':'up to '+nn(a[1])}${a[4]?' ('+flT(a[4])+')':''} ${{hand:'to hand',bf:'onto the battlefield',hx:'exiled face down',cast:'cast for free',xp:'playable from exile this turn',gy:'to the graveyard',top:'on top'}[a[2]]}, ${rst[a[3]]||'the rest to the bottom of the library'}`,
  fg:a=>`cast ${a[1]?flT(a[1]):'spells'} from ${a[0]==='Y'?'your graveyard':a[0]==='X'?'their graveyard':'each opponent’s graveyard'} for free`,fc:a=>`cast ${flT(a[0])||'a card'} from hand for free`,zx:()=>'exile an instant from your graveyard for each kick',zc:()=>'cast copies of the instants exiled this way for free',
  cpg:a=>`exile ${flT(a[0])} from the graveyard and create it as ${a[1]||'a copy'}`,gsh:()=>'shuffle any cards from your graveyard into your library',hw:()=>'play the hidden card for free',lx:()=>'reveal the exiled card, if it is a creature you lose life equal to its mana value',rx:()=>'cards exiled with it return',mld:a=>`meld with ${a[0].replace(/‚/g,',')}`,
  cn:a=>`${a[1]==='T'?'a creature you control':'this creature'} connives ${nn(a[0])} (draw, discard, a +1/+1 counter for each nonland)`,kp:()=>'each opponent keeps only one permanent of each type',kb:a=>`each player keeps ${tys(a[0])}, the rest is ${a[1]==='q'?'sacrificed':'destroyed'}`,vt:a=>voteT(a),vx:()=>'you get an additional vote',ncO:a=>a[0]==='T'?'a player can’t cast spells this turn':'your opponents can’t cast spells this turn',cfd:a=>`flip a coin: if you lose, ${a[0]} damage to you`,tho:()=>'if your devotion to blue is at least the number of cards in your library, you win',lmw:()=>'drawing from an empty library wins the game instead',rbd:()=>'rebound: cast from your hand, it is cast again at your next upkeep',pvn:a=>`prevent the next ${a[1]} damage to ${a[0]==='Y'?'you':a[0]==='S'?'this card':a[0].includes('f')?'any target':'a creature'} this turn`,lgm:a=>a[0][0]==='x'?'you gain twice as much life':`you gain ${a[0].slice(1)} more life each time`,phx:()=>'you have hexproof',mkd:()=>'if it is neither day nor night, it becomes day',lw:()=>'create a 0/0 Germ token and attach this to it',vd:()=>'venture into the dungeon',ini:()=>'you take the initiative',dbd:()=>'daybound: it becomes night if a player casts no spells during their own turn',nbd:()=>'nightbound: it becomes day if a player casts two spells during their own turn',fu:()=>'turn it face up',mph:a=>`${a[1]==='m'?'Megamorph':a[1]==='d'?'Disguise':'Morph'} ${symbols(a[0]).join(' ')}`,rx:a=>`return the exiled card${a[0]==='h'?' to its owner’s hand':' to the battlefield'}`,ltop:()=>'you may look at the top card of your library any time',up:a=>`at the beginning of your upkeep, sacrifice it unless you pay ${symbols(a[0]).join(" ")}`,tpx:()=>'tap the enchanted creature',ub:a=>`can’t be blocked by ${a[0]==='>'?'creatures with greater power':a[0]==='<'?'creatures with less power':flP(a[0])||'those creatures'}`,rg:a=>`regenerate ${({T:'target '+(flT(a[1])||'creature'),Z:'that creature',X:'the attached creature',A:'each of your '+(flP(a[1])||'creatures')})[a[0]]||'this card'}`,gd:a=>`goad ${({T:'target '+(flT(a[1])||'creature'),Z:'that creature',O:'each creature your opponents control'})[a[0]]||'a creature'} (it attacks each combat, not you)`,shc:()=>'a shield counter on a creature',lk:()=>'your life total can’t change this turn',
  tx:a=>`${fxT({tr:'S',op:a[1],a:a.slice(2)})}, unless the player pays ${a[0]==='op'?'mana equal to the power':nn(a[0])}`,dm:()=>'demonstrate: you and an opponent each get a copy',brd:()=>'search for two cards, an opponent gives you one of them, the other goes to the graveyard',bra:()=>'each opponent sacrifices a card of the same type, otherwise they lose 2 life and you draw',
  ox:a=>{const c=TOK[+a[1]];return`create ${c.n} ${nn(a[2])}/${nn(a[3])}${a[6]==='a'?', tapped and attacking':''}${a[5]==='s'?', sacrifice it at end of turn':''}`},bru:()=>'all your tokens become copies of one of them',crf:a=>`craft with ${flT(a[0])} and transform`,atl:()=>'attach',wc:()=>'exile a random card from your graveyard and cast a copy for free',
  cpa:a=>`a copy of each ${flT(a[0])} until end of turn`,nx:()=>'your next spell costs 1 less per artifact',xt:()=>'exile the top card of your library',xi:a=>`${wn(a[1])} exiles the top ${nn(a[0])} cards`,tsh:()=>'each opponent exiles cards with total mana value 20',sr:()=>'copy your waiting effect',cs:a=>a[0]==='p'?'copy your permanent spell on the stack':'copy an instant or sorcery on the stack',cq:()=>'copy this spell for each earlier spell this turn',
  ben:()=>'copy of the strongest opposing creature with the power of all combined',cla:()=>'clash with the defender',an:a=>`becomes a ${a[0]} creature${a[2]?' with '+[...a[2]].map(k=>KN[k]).join(', '):''} until end of turn`,gr:a=>`${flT(a[0])}: “${trT(pfx(sh2(a[1])))}${fxT(pfx(sh2(a[1])))}” until end of turn`,hi:a=>`a creature: on combat damage you draw ${a[0]?a[0]:'that many'} cards`,fz:()=>'tap an opposing creature, it doesn’t untap',pt:a=>`put ${nn(a[0])} cards from hand on top of the library`,rj:()=>'return this creature to hand',
  nh:()=>'opposing creatures lose hexproof',slv:()=>'case solved',ht:()=>'Islands give 1 extra blue mana this turn',nu:a=>`at the beginning of the next turn: ${fxT({tr:'S',op:a[0],a:a.slice(1,3)})}${a[3]==='C'?' (the opponent)':''}`,vz:()=>'this turn, opponents lose as much life as you gain',lvu:()=>'next level',wl3:()=>'each opponent loses as much life again as they lost this turn',wld:()=>'pay mana and draw that many cards',dbl:()=>'double the life total',rwt:()=>'return transformed, attached to an opponent',
  bre:a=>a[0]==='0'?'this card returns to the battlefield':'this card returns at end of turn',nv:()=>'sacrifice, the Aura moves on',dev:a=>`devour ${a[0]}: sacrifice any number of creatures, ${a[0]} counters each`,kd:a=>`divide ${nn(a[1])} damage among opposing targets`,xcb:()=>'additional combat phase, untap attackers',fof:()=>'reveal the top 5, an opponent splits them into two piles',thr:()=>'discard 2 cards or 1 basic land',eh:()=>'return to hand at end of turn',obs:()=>'exile 4 cards of an opponent and take their exiled lands',sus:a=>`exile with ${a[0]} time counters, then cast for free`,
  cln:()=>'becomes a copy of a creature (artifact only, gives blue mana)',rt:()=>'change the target of an opponent’s spell',rs:()=>'return an opponent’s spell to hand',mc:()=>'move a counter from one of your permanents to another',stn:a=>`charge counters equal to the power (a creature at ${a[0]} or more)`,kc:a=>[...a[0]].map(k=>KN[k]).join(', ')+' permanently',pc:a=>`protection from ${cwN[a[0]]} until end of turn`,shs:()=>'shuffle this card into the library',mnf:a=>a[1]==='Y'?`manifest the top ${nn(a[0])} cards (2/2)`:'its controller manifests their top card',
  cm:a=>`${flT(a[0])||'your permanents'}: ${a[1][0]==='x'?`${a[1].slice(1)}× as many`:`${a[1]} more`}${a[2]==='*'?'':' '+ctN(a[2]||'p1')} counters`,xe:a=>`${flP(a[0])||'creatures'} enter${a[3]==='c'?' (when cast)':''} with ${nn(a[1])} additional +1/+1 counters`,bs:a=>`${flP(a[0])} have base stats ${a[1]}/${a[2]}${a[3]?' and '+[...a[3]].map(k=>KN[k]).join(', '):''}`,gm:a=>`${flP(a[0])||'creatures'} give mana (${a[1]})`,spr:a=>`additional cost per mode ${a.filter(x=>x!=='t').map(x=>symbols(x).join(' ')).join(' / ')}`,sdl:a=>`saddle (tap other creatures with total power ${a[0]})`,gf:()=>'an opponent gets the gift and draws a card',brw:()=>'any number of opponents draw a card, put a counter on this card for each, plus one',bol:a=>`bolster ${nn(a[0])}: counters on your weakest creature`,adp:a=>`adapt ${nn(a[0])}: without a +1/+1 counter it gets ${nn(a[0])}`,mons:a=>`Monstrosity ${nn(a[0])}`,spm:a=>`${a[2]==='Y'?'you get':wn(a[2])+' gets'} ${nn(a[1])} ${a[0]}`,mva:()=>'move all counters from this card to a creature you control',erb:()=>'put its counters on this card',tdb:a=>a[0]==='A'?'everyone creates twice as many tokens':'you create twice as many tokens',chf:()=>'opponents put only half as many counters',tox:a=>`Toxic ${a[0]}`,ren:a=>`renown ${a[0]}: ${a[0]} +1/+1 counters the first time`,van:()=>'remove a time counter, sacrifice it with the last one',rmc:a=>`remove ${a[1]==='a'?'all':nn(a[1])}${a[0]==='qc'?'':' '+ctN(a[0])} counters from this card`,eva:()=>'attach an Aura from hand, otherwise exile this card',
  cbc:()=>'redirect opponents’ spells to the enchanted creature',hfr:()=>'sacrifice this creature, the Aura’s owner draws a card',ramp:a=>`+${a[0]}/+${a[0]} for each blocker beyond the first`,pbi:()=>'return all basic lands from all graveyards tapped',rfc:()=>'untap an attacker and remove it from combat',ncp:()=>'nobody can cast creatures or planeswalkers until your next turn ends',fcx:a=>`cast ${a[0].replace(/‚/g,',')} for free`,mo:()=>'choose',
  wd:a=>`ward: ${wardT(a[0])}`,wa:a=>`${a[2]?'your other ':'your '}${flP(a[0])||'permanents'} have ward: ${wardT(a[1])}`,pr2:a=>`protection from ${cwN[a[0]]||flT(a[0])}`,ec:a=>`Echo ${symbols(a[0]).join(' ')}: pay it next turn or sacrifice`,cu:a=>`cumulative upkeep ${a[0]}`,kk:a=>a[1]==='g'?'promising a gift costs nothing':`${a[1]==='o'?'Offspring':a[1]==='f'?'Fuse':a[1]==='s'?'Strive':a[1]==='b'?'Buyback':'Kicker'} ${symbols(a[0]).join(' ')}${a[1]==='m'?' (any number of times)':''}`,aw:a=>`instead of the mana cost: ${costT(...a[0].split('|'))}`,
  nc:a=>`opponents can’t cast spells: ${flT(a[0])}`,sp:a=>`play from the graveyard once per turn: ${flT(a[0])}`,dx:()=>'discarded cards are exiled',gth:()=>'prevents your loss once',av:()=>'your permanents enter untapped',lg:()=>'play lands from the graveyard',sca:()=>'lands tapped for mana return to hand',tt:()=>'the enchanted player’s creatures enter tapped',er:()=>'creatures enchanted by your Auras can’t attack you',mik:()=>'Humans that deal damage to you are destroyed',
  kl:()=>'spells that target a creature cost 2 less',xl:a=>`${a[0]} additional land per turn${a[1]==='A'?' for everyone':''}`,db:a=>a[2]?`triggers caused by ${flP(a[2])} happen twice`:a[1]?'triggers on damage to your creatures happen twice':`triggers of ${flP(a[0])} happen twice`,ga:a=>`${a[2]?'other ':''}${flP(a[0])} have “${trT(pfx(sh2(a[1])))}${fxT(pfx(sh2(a[1])))}”`,acl:()=>'abilities of your artifacts cost 1 less',spd:()=>'Start your engines',St:()=>'creatures without flying or islandwalk can’t attack',xlf:()=>'X life as an additional cost',isw:()=>'enchanted land is a Swamp'};
const HID=new Set(['pw','my2','mq','mx','mxu','rq','qn']);
function fxT(f){const a=f.a;if(f.op==='K'&&a[6]==='X')return fxT({...f,a:a.map((x,k)=>k===6?'':x)})+' (exiled if it would die this turn)';if(f.op==='K'&&a[6]==='U')return fxT({...f,a:a.map((x,k)=>k===6?'':x)})+' until this leaves the battlefield';if(FX2[f.op])return FX2[f.op](a);if(f.op==='c'&&0)return'';if(f.op==='p'&&(a[3]==='J'||a[3]==='Z'))return fxT({tr:f.tr,op:'b',a}).replace('this creature','it');if(f.op==='B'&&f.tr!=='N'&&a[3])return`${a[3]==='P*'?'all your permanents':(a[4]?'your other ':'your ')+(flP(a[3])||'creatures')} ${a[0]!=='0'||a[1]!=='0'?`get +${nn(a[0])}/+${nn(a[1])}`:'gain'}${a[2]?(a[0]!=='0'||a[1]!=='0'?' and ':' ')+[...a[2]].map(k=>KN[k]).join(', '):''}`;if(f.tr==='N'&&f.op==='S')return'damage to you becomes double milling';if(f.tr==='N'&&f.op==='E')return'sea monsters have emerge';if(f.tr==='N'&&f.op==='M')return'no maximum hand size';if(f.tr==='N'&&f.op==='t')return'sometimes enters tapped';switch(f.op){
  case'C':return'counter '+({A:'a spell',c:'a creature spell',n:'a noncreature spell',i:'an instant or sorcery',s:'certain spells'}[a[0]])+(a[1]?` (unless the opponent pays ${nn(a[1])})`:'');
  case'K':{const n=nn(a[2]||'1');if(n!=='1')return(VB[a[1]]||(a[1][0]==='#'?nn(a[1].slice(1))+' damage to #':'−'+nn(a[1].slice(1))+'/−'+nn(a[1].slice(1))+' to #')).replace('#',()=>`up to ${n} ${a[0].includes('f')?'targets':flT(a[4])||'targets'}`)}const z=zus(a[4])+(a[5]==='O'?' an opponent controls':a[5]==='Y'?' you control':'');return a[1][0]==='#'?`${nn(a[1].slice(1))} damage to ${a[0].includes('f')?a[0]==='fp'?'a player or planeswalker':'any target':tys(a[0])}${z}`:a[1][0]==='-'?`${tys(a[0])}${z} gets −${nn(a[1].slice(1))}/−${nn(a[1].slice(1))}`:(VB[a[1]]||'#').replace('#',()=>(a[4]==='nonLand'&&a[0].length>3?'a nonland permanent':tys(a[0]))+z);
  case'W':return(a[1][0]==='#'?`${nn(a[1].slice(1))} damage to #`:a[1][0]==='-'?`−${nn(a[1].slice(1))}/−${nn(a[1].slice(1))} to #`:VB[a[1]]||'#').replace('#',()=>tyP(a[0])+zus(a[3])+(a[4]==='o'?' except this one':'')+(a[2]==='O'?' your opponents control':''));
  case'G':return{A:'exile all graveyards',P:'exile a player’s graveyard',1:'exile a card from a graveyard'}[a[0]];
  case'D':return a[1]==='A'?`each player draws ${nn(a[0])}`:`draw ${nn(a[0])} card${a[0]==='1'?'':'s'}`;
  case'R':return`search for ${nn(a[0])}× ${!a[2]||a[2]==='Basic'?'basic land':a[2]==='Land'?'land':flT(a[2])} (${a[1]==='b'?a[3]==='q'?'onto the battlefield tapped as a 0/0 Fractal, one counter per land this turn':a[3]==='u'?'onto the battlefield untapped':'onto the battlefield tapped':'to hand'})${a[4]==='Z'?', by its controller':''}`;
  case'O':{const c=TOK[+a[1]];return`create ${nn(a[0])}× ${c.n}${c.p?` ${c.p}/${c.q}`:''}${a[3]==='t'?' (tapped)':''}${'CZ'.includes(a[2]||'-')?' (for the target’s controller)':a[2]==='T'?' (for an opponent)':''}`}
  case'L':if(a[2]==='d')return`${nn(a[0])} damage to ${({O:'each opponent',T:'a player of your choice',A:'each player',X:'the affected player',F:'the defender',P:'the active player',U:'that player'})[a[1]]||'you'}`;return a[1]==='Y'?`you lose ${nn(a[0])} life`:`${wn(a[1])} loses ${nn(a[0])} life`;
  case'H':if(a[1]&&a[1]!=='Y')return`${a[1]==='Z'?'its controller':wn(a[1])} gains ${nn(a[0])} life`;return a[0]==='a'?'gain that much life':`gain ${nn(a[0])} life`;
  case'E':return`${wn(a[2])} sacrifices ${nn(a[1])}× ${tys(a[0])}`;case'Q':if(a[2]==='c')return`${wn(a[1])} reveals their hand, the most expensive ${flT(a[3])||'card'} is discarded`.replace('you reveals','you reveal');return`${wn(a[1])} discards ${a[0]==='9'?'their hand':nn(a[0])}`.replace('you discards','you discard');
  case'U':{const n=nn(a[1]||'1');return`search for ${n==='1'?'one':'up to '+n} ${ktn(a[2],n==='1')} (${{b:'onto the battlefield',g:'to the graveyard',t:'on top of the library',x:'exiled face down'}[a[0]]||'to hand'})`}
  case'J':return`return ${a[0]==='9'?'all':nn(a[0])==='1'?'one':nn(a[0])} ${ktn(a[2]||'Creature',a[0]!=='9'&&nn(a[0])==='1')} from ${a[1]==='A'?'any graveyard':a[1]==='E'?'the graveyard (each player)':'your graveyard'} to the battlefield${(a[3]||'').includes('t')?', tapped':''}${(a[3]||'').includes('f')?', with a finality counter':''}${(a[3]||'').includes('-')?', with a −1/−1 counter':''}`;
  case'S':return`gain control of ${tys(a[0])}${a[2]?` (${flT(a[2])})`:''}${a[3]?' of each opponent':''}${a[1]==='e'?' until end of turn, untapped and with haste':''}`;
  case'h':return`put ${nn(a[0])==='1'?'one':'up to '+nn(a[0])} ${ktn(a[1],nn(a[0])==='1')} from the graveyard ${a[2]==='t'?'on top of the library':'into hand'}${a[4]==='o'?', an opponent chooses':''}`;case'i':return'return this card to hand';case'v':return`surveil ${nn(a[0])}`;case'w':return`scry ${nn(a[0])}`;
  case'm':return'you become the monarch';case'k':return`return one of your permanents to hand: ${flT(a[1])||'land'}${a[2]==='!'?', otherwise sacrifice this card':''}`;case't':return'tap '+tys(a[0]);case'n':return'untap yours: '+(flT(a[0])||'everything');case'b':case'p':return`${f.op==='b'?'this creature':a[3]==='*'?'a permanent you control':'a creature'} ${a[0]==='0'&&a[1]==='0'&&a[2]?'gains ':`gets +${nn(a[0])}/+${nn(a[1])}`}${a[2]?(a[0]==='0'&&a[1]==='0'?'':' and ')+[...a[2]].map(k=>KN[k]).join(', '):''}`;
  case'e':if(f.tr==='N')return`enters with ${nn(a[0])==='1'?'one':nn(a[0])} ${a[1]?ctN(a[1]):'+1/+1'} counter${nn(a[0])==='1'?'':'s'}`;return a[0]==='A'?'exile '+(a[1]==='*'?'any number of your creatures':'your creatures')+' until end of turn':'flicker a permanent you control';case'zg':return`you may cast ${flT(a[0])} from the graveyard this turn`;case'nec':return'card to hand at end of turn (1 life per card)';case'qc':return`${!a[0]||a[0]==='1'?'a counter':nn(a[0])+' counters'} on this card`;case'tf':return'transform this card';case'px':return'put the exiled card onto the battlefield';case'pl':return`put ${nn(a[0])==='1'?'one':'up to '+nn(a[0])} ${flT(a[1])||'land'} from hand onto the battlefield${a[2]==='u'?'':' (tapped)'}`;case'dt':return'what died this turn returns';case'at':return'attach';case'F':return`${a[0]==='S'?'this creature':'a creature you control'+(a[1]?' ('+flT(a[1])+')':'')} ${a[2]?'deals damage equal to its power to another':a[4]==='Y'?'fights another creature you control':a[4]==='A'?'fights another creature':'fights an opposing creature'}${a[3]?', +1/+1 first':''}`;case'dc':return`Discover ${nn(a[0])}`;case'du':return`reveal cards until ${flT(a[0])}, ${a[1]==='b'?'onto the battlefield':'to hand'}`;case'et2':return'cast each player’s top card for free';case'cp':return(a[0]==='S'?'copy of this card':`copy: ${flT(a[1])||'card'}`)+(a[4]?' as '+a[4]:'')+(a[2]?' until end of turn':'');case'ut':return'untap '+(a[1]?'up to '+a[1]+'× ':'')+(flT(a[0])||'permanent');case'pa':return`put ${nn(a[0])==='1'?'one':'up to '+nn(a[0])} ${ktn(a[1],nn(a[0])==='1')} from hand onto the battlefield`;case'cw':return`crew (power ${a[0]})`;case'et':return'end the turn';case'sv':return'look at the top 8, up to 2 artifacts onto the battlefield';case'B':if(f.tr==='N')return`this creature ${a[0]==='0'&&a[1]==='0'&&a[2]?'has ':`gets ${sgn(a[0])}/${sgn(a[1])}`}${a[2]?(a[0]==='0'&&a[1]==='0'?'':' and ')+[...a[2]].map(k=>KN[k]).join(', '):''}`;return`your creatures ${a[0]!=='0'||a[1]!=='0'?`get +${nn(a[0])}/+${nn(a[1])}`:'gain '}${a[2]?(a[0]!=='0'||a[1]!=='0'?' and ':'')+[...a[2]].map(k=>KN[k]).join(', '):''}`;case'ln':return'your lands give any color';case'pv':return`${flP(a[0])} take at most 1 damage`;case'xm':return'enchanted land gives 1 extra mana';case'ua':return'artifacts in the graveyard have unearth (1 U B R)'.replace(' U','');case'tp':return`play ${flT(a[0])||'cards'} from the top of the library`;case'?':return a[0]?'“'+qt(a)+'”':'do this by hand';case'ss':return'sacrifice this card';case'xs':return'exile this card';case'us':return'untap this card';case'pr':return`proliferate${a[0]&&a[0]!=='1'?` ${nn(a[0])}×`:''}: every kind of counter grows by 1`;case'ep':return'explore';case'im':return`exile the top ${nn(a[0])} card(s), playable this turn`;case'ac':return'additional cost: '+a[0].split('/|').map((x,k)=>costT('',k?x:x.split('|')[1])).join(' or ');
  case'A':return`equipped creature: ${a[0]!=='0'||a[1]!=='0'?`${sgn(a[0])}/${sgn(a[1])} `:''}${[...(a[2]||'')].map(k=>KN[k]).join(', ')}${/a/.test(a[3]||'')?' can’t attack':''}${/b/.test(a[3]||'')?' can’t block':''}`;case'l':return`lands are also ${a[0]}`;case'g':return`${a[0]||'lands'} give 1 extra mana`;case'E':return'sea monsters have emerge';case'S':return'damage to you becomes double milling';case's':return'no draw step';case'o':return'untapping mills';
  case'M':return a[1]==='dv'?'add mana equal to your highest devotion':`add ${nn(a[1])} mana (${a[0].length>4?'any color':[...a[0]].filter((x,k,A)=>A.indexOf(x)===k).join('/')})`;case'I':return`${wn(a[1])} mills ${nn(a[0])}`;case'Z':return'an extra turn';case'V':return'prevent combat damage';
  case'P':case'ct':{const g=f.op==='P'&&a[0][0]==='-',v=f.op==='ct'?a[1]:a[0].replace('-',''),w=f.op==='ct'?a[2]:a[1],z=f.op==='ct'?a[3]:a[2],K=f.op==='ct'?ctN(a[0]):g?'−1/−1':'+1/+1',n=nn(v),F=z?flT(z):'creature',own=!g&&a[0]!=='stun';return`${n==='1'?'a':n} ${K} counter${n==='1'?'':'s'} ${a[4]==='d'?'distributed among':'on'} ${({S:'this card',J:'it',X:'the attached creature',Z:'the target',N:'the new token',A:'each creature you control'+(z?` (${F})`:''),O:'each other creature you control'+(z?` (${F})`:''),G:'each creature of a player',Q:'each opposing creature'})[w]||(a[3]&&f.op==='P'?`up to ${nn(a[3])} creatures`:`a creature${own?' you control':''}${z?` (${F})`:''}`)}`}case'dbc':return`double the +1/+1 counters on ${a[0]==='T'?'a creature you control':a[0]==='A'?'each creature you control':a[0]==='S'?'this creature':'the creature'}`;case'N':return`${a[4]?'other ':''}${flP(a[0])||'creatures'} ${a[1]!=='0'||a[2]!=='0'?`get ${sgn(a[1])}/${sgn(a[2])}`:'have'}${a[3]?(a[1]!=='0'||a[2]!=='0'?' and ':' ')+[...a[3]].map(k=>KN[k]).join(', '):''}`;
  case'c':return`${a[2]==='O'?'opponents’ ':''}${a[0]==='Creature'?'creature spells':a[0]==='Creature.@'?'tribal creatures':a[0]?flT(a[0])+' spells':'spells'} cost ${nn(a[1].replace('-',''))} ${a[1][0]==='-'?'less':'more'}`;
  case'Y':return'cards are exiled instead of going to the graveyard';case'X':return'swap all creatures on the battlefield with those in the graveyards'}return f.op}
const qt=a=>a.join(',').replace(/‚/g,',').replace(/\u037e/g,';');
const cap=s=>{if(!s)return'';s=glatt(s);return s[0].toUpperCase()+s.slice(1)};
// smooth out assembled sentences: person, singular, word order
const glatt=s=>s.replace(/\b([Yy]ou) (sacrifice|mill|discard|lose|gain|draw|exile|connive)s\b/g,'$1 $2').replace(/\b([Yy]ou gets)\b/g,m=>m.slice(0,-1)).replace(/(\b[Yy]ou discard) their hand/g,'$1 your hand')
  .replace(/counter counter/g,'counter').replace(/\b1 counters\b/g,'1 counter').replace(/top 1 (card\(s\)|cards)/g,'top card').replace(/(\d+|X) (card|creature)\(s\)/g,(m,n,w)=>n+' '+w+(n==='1'?'':'s')).replace(/\(s\)/g,'s')
  .replace(/\b1 per ([^,;:()]+?) cards\b/g,'1 card per $1').replace(/\b1 per ([^,;:()]+?) (less|more)\b/g,'1 $2 per $1').replace(/\b1 per ([^,;:()]+?) (life|damage|mana)\b/g,'1 $2 per $1').replace(/−1 per ([^,;:()/]+)\/−1 per \1/g,'−1/−1 per $1')
  .replace(/\b(sacrifices?|discards?|create|untap|tap|return|exile|search for) 1× (an? )?(\w)/g,(m,v,a,c)=>v+' '+(/[aeiou]/i.test(c)?'an ':'a ')+c).replace(/× an? (\w)/g,'× $1');
const sgn=x=>x[0]==='-'?'−'+nn(x.slice(1)):'+'+nn(x);
const costT=(m,e)=>{const x=extras(e);m=(m||'').replace('^','');return glatt([m==='T'?'mana equal to the mana value':m&&symbols(m).map(y=>y.length>1&&!/\d/.test(y)?y[0]+'/'+y[1]:y).join(' ')+' mana',x.fl.includes('T')&&'tap',x.fl.includes('s')&&'sacrifice this card',x.sac&&`sacrifice ${x.sac.n}× ${x.sac.flt==='Permanent'?'permanent':flT(x.sac.flt)}`,x.disc&&`discard ${x.disc}× ${flT(x.dfl)||'card'}`,x.each&&`remove a +1/+1 counter from each of ${x.each} creatures`,x.anyo&&'remove a counter from another creature',x.tapc&&`tap ${x.tapc.n}× ${flT(x.tapc.flt)}`,x.ret&&`return ${x.ret.n}× ${flT(x.ret.flt)} to hand`,x.hx&&`exile ${x.hx.n}× ${flT(x.hx.flt)||'card'} from hand`,x.zx&&`exile ${x.zx.n}× ${flT(x.zx.flt)} from the battlefield`,x.gyx&&`exile ${x.gyx.n}× ${flT(x.gyx.flt)||'other card'} from the graveyard`,x.fl.includes('X')&&'exile this card from the graveyard',x.fl.includes('E')&&'exile this card',(x.fl.match(/Q(\d+)/)||0)&&'remove '+x.fl.match(/Q(\d+)/)[1]+' counters',x.ctr&&`remove ${x.ctr.n}× ${x.ctr.k==='p1'?'+1/+1':ctN(x.ctr.k)} counter`,x.any&&`remove ${x.any===1?'a counter':x.any+' counters'} from a permanent you control`,x.en&&`${x.en} energy`,x.life&&`${x.life} life`,x.fl.includes('x')&&'additional cost'].filter(Boolean).join(', ')||'free')};
function trT(f){const t=f.tr;if(t==='S'||t==='N')return'';if(t[0]==='o')return'Overload: ';if(t[0]==='L')return t.slice(1).replace(/[a-z]$/,'').replace('-','−')+(f.pay?', '+costT(...f.pay.split('|')):'')+': ';if(/^g[^l]/.test(t))return'From the graveyard, '+costT(...t.slice(1).split('|'))+': ';if(/^[aqG]/.test(t)||(t[0]==='y'&&t.length>1)){const[c,e]=(t[0]==='G'?t.slice(2):t.slice(1)).split('|');return({q:'Equip ',y:f.op==='sus'?'Suspend ':f.op==='U'?'Transmute ':f.op==='D'||f.op==='R'?'Cycling ':'From hand ',G:'Equipped creature ',a:''}[t[0]])+costT(c,e)+': '}
  const w=flT(f.flt),k=({cr:'When it crews a Vehicle',cwd:'When it is crewed',kA:'When a player attacks',Hc:`When ${w||'your creature'} deals combat damage`,dp:`When ${w||'a source'} you control deals damage to a player`,dp1:`When ${w||'sources'} you control deal damage to a player`,dpS:'Deals damage to a player',ic:'When your spell deals damage to a single creature',mg:'When you cast or copy an instant or sorcery',ig:`When ${w||'cards'} are put into your graveyard`,XA:`When a player sacrifices${w?' ('+w+')':''}`,zs:'Becomes the target of a spell',tm:'Tapped for mana',ul:'When this room is unlocked',pc:`When +1/+1 counters are put on ${w||'a permanent you control'}`,pco:`When +1/+1 counters are put on ${w?'another: '+w:'another permanent you control'}`,zi:`When an opponent targets ${w||'your permanent'}`,mo:'Becomes monstrous',f1:'At the beginning of your first main phase',bl:f.flt!=null?`When ${w||'your creature'} becomes blocked`:'Becomes blocked',xb:'Enchanted creature blocks',bk:'When it blocks',tfi:'When it transforms into this face',tu:'When it is turned face up',xdd:'Enchanted creature is dealt damage',xlv:'Enchanted creature leaves the battlefield',xt:'Enchanted land is tapped',ka:'Enchanted player is attacked',hr:'When you target it with a spell',d5:'When one of your sources deals 5 or more damage',bt:'Becomes tapped',cw:'When you win a clash',gl:`When ${w||'cards'} leave your graveyard`,rb:'When a noncreature permanent returns to hand',mq:`When ${w||'something'} enters under an opponent’s control without being played`,lb:`When ${w||'something'} you control leaves the battlefield`,e:'Enters the battlefield',u:'At the beginning of your turn',uO:'At the beginning of each opponent’s turn',uA:'At the beginning of each turn',z:'At the end of your turn',zO:'At the end of each opponent’s turn',zA:'At the end of each turn',k2:'When you attack',h:'Deals combat damage',n:`When ${w||'something'} enters under your control`,nA:`When ${w||'something'} enters the battlefield`,m:`When ${w||'something'} enters under an opponent’s control`,dS:'Dies',dY:`When this dies on your side: ${w}`,dA:`When this dies anywhere: ${w}`,dO:`When this dies on an opponent’s side: ${w}`,k:f.flt!=null?`When ${w} attacks`:'Attacks',H:'When your creatures deal combat damage',lg:'When you gain life',ll:'When you lose life',X:`When you sacrifice${w?' ('+w+')':''}`,tc:'When you create a token',cs:'When cast',y:'When cycled',M:'After combat',bc:'At the beginning of combat',dd:f.flt!=null?`When ${w||'your creature'} is dealt damage`:'Enrage (is dealt damage)',ne:'When cast with emerge',xk:'Equipped creature attacks',xd:'Equipped creature dies',xh:'Equipped creature deals damage',xu:'At the beginning of its controller’s turn',xz:'At the end of its controller’s turn',wd:'When you draw a card',w2:'When you draw your second card in a turn',wO:'When an opponent draws',wx:'When you discard',lv:'Leaves the battlefield'}[t])||(/^C\d/.test(t)?'Chapter '+t[1]:/^cA/.test(t)?`When anyone casts${t==='cA2'?' their second spell in a turn':''}${w?' ('+w+')':''}`:t==='c2'?`When you cast your second spell in a turn${w?' ('+w+')':''}`:/^c$/.test(t)?`When you cast${w?' ('+w+')':''}`:/^C/.test(t)?`When an opponent casts${w?' ('+w+')':''}`:t);
  return k+(f.pay==='|'?', if you want':f.pay?`, pay ${costT(...f.pay.split('|'))}`:'')+': '}
const CDT={fgy:'it came from the graveyard',mat:'both halves attack',dml:'the defender has more lands',cov:'three creatures have different powers',sp0:'you haven’t cast a spell yet this turn',dsc:'a permanent card was put into your graveyard this turn',fex:'it was cast from exile',tpa:'this land helped pay for it',d7:'an opponent lost 7 life this turn',oll:'an opponent lost life this turn',cbl:'you had 10 permanents',tct:'the top card matches',ev:'it was cast with evoke',fh:'it was cast from hand',sad:'it is saddled',hc:'it had counters',hp1:'it had +1/+1 counters',pf:'~for the first time this turn',trn:'a stronger creature attacks with it',evo:'the new creature is bigger',ut:'it is untapped',al:'it attacks alone',mon:'you are the monarch',nmon:'you are not the monarch',gy7:'there are 7 cards in the graveyard',ngy7:'there are fewer than 7 cards in the graveyard',l47:'you have at least 47 life',lt:'an opponent has more lands',nl:'you lost no life this turn',did:'you did that',del:'there are 4 card types in the graveyard',g3:'you gained 3 life this turn',dh:'the player has the most cards in hand',dl:'the player has the most lands',df:'the player has the most life',dth:'the player has the most life or is tied for it',noc:'there are no creatures on the battlefield',kik:'the additional cost was paid',cst:'it was cast',nh:'it wasn’t cast from hand',mp:'~during your main phase',fn:'~their first noncreature spell this turn',my:'~on your turn',o1:'~once per turn',die:'a creature died this turn',exd:'an opponent’s creature took excess damage',cmd:'your commander is on the battlefield',slv:'the case is solved',att:'it is attached',hl:'the creature is legendary',hh:'it is a Human',hu:'it is untapped',tcr:'the top card is a creature',zh:'a Zombie dealt combat damage this turn',xl:'the player has more lands than you'};
const cdT=f=>{if(!f.cnd)return'';const g=c=>{const no=c[0]==='^';if(no)c=c.slice(1);const a=c.split('!');const t=CDT[a[0]]||({amt:()=>`it is at least ${a[1]}`,atm:()=>`you attack with at least ${a[1]}`,atf:()=>`this attacks too: ${flT(a[1])}`,tgf:()=>`the target is ${flT(a[1])}`,tgt:()=>`it was ${flT(a[1])}`,gyc:()=>`there are ${a[2]}× ${flT(a[1])} in the graveyard`,hle:()=>`you have at most ${a[1]} cards in hand`,c1:()=>`it has ${a[1]} +1/+1 counters`,cs:()=>`it has ${a[1]||1} counters`,cn:()=>`it has ${ctN(a[1])}`,x:()=>`X is at least ${a[1]}`,ctl:()=>`you have ${a[2]}× ${flT(a[1])}`,ml:()=>`${flT(a[1])||'a card'} was among them`,dz:()=>`it was a ${flT(a[1])}`,gyn:()=>`there are ${a[1]} cards in the graveyard`,qc:()=>`it has ${a[1]} counters`,lv:()=>`~from level ${a[1]}`,isc:()=>`you cast ${a[1]} instants or sorceries`,mld:()=>`you also own and control ${a[1].replace(/‚/g,',')}`})[a[0]]?.();return t?t[0]==='~'?(no?'not ':'')+t.slice(1):(no?'unless ':'if ')+t:''};const t=f.cnd.replace(/^>/,'').split('&').map(g).filter(Boolean).join(' and ');return t?cap(t)+': ':''};
function descr(c){const r=[];let lk=null;if(c.kw)r.push([...c.kw].filter(k=>k!=='W'||!c.fx.some(f=>f.op==='wd')).map(k=>KN[k]).filter(Boolean).join(', '));if(c.mana)r.push('Mana: '+(c.mana.c.length>4?'any color':c.mana.c)+(c.mana.n!=='1'?' ×'+nn(c.mana.n.split('-')[0]):'')+(/-\d+$/.test(c.mana.n)?`, costs ${c.mana.n.split('-')[1]} mana`:''));for(const f of c.fx){if(HID.has(f.op))continue;if(f.tr==='N'&&f.op==='r'&&/Creature.(p1c|mod)/.test(f.a[0])){r.push(glatt(`Costs ${nn(f.a[0])} less`));continue}if(f.tr==='N'&&['K','t','z','p','r','y','f'].includes(f.op)){if(f.op==='f')r.push(f.a[0]==='gc'?'Can be cast from the graveyard':({Fl:'Flashback',Ha:'Harmonize',Un:'Unearth',Em:'Embalm',Et:'Eternalize',Es:'Escape',Js:'Jump-start',Di:'Disturb'}[f.a[0]]||'Graveyard')+': '+costT(...f.a[1].split('|')));lk=null;continue}const tk=trT(f),tx=cdT(f)+cap(fxT(f));if(f.m===2&&r.length)r[r.length-1]+=' and '+tx;else if(tk&&tk===lk&&r.length)r[r.length-1]+=(f.m===1?' / or: ':'; ')+tx;else r.push(tk+(f.m===1?'Mode: ':'')+tx);lk=tk}return r.filter(Boolean).map(x=>x.replace(/creatures creature\b/g,'creatures'))}
const MKL=['p1','m1','shield','stun','finality','charge','oil','time','quest','qc','F','R','T','H','V','D','L','1','2','I','X','M'];
const SHORT=i=>{const c=card(i);return c.n.replace(/,.*/,'')};

// automatic mana calculation for a card
const names=ids=>group(ids.map(id=>card(byId(id)).n));
function payFor(i,alt,f,o={}){
  const p=ME(),c=f?card(i).back:card(i);{const fb=forbid(p,c);if(fb)return{n:c.cmc,ok:false,x:0,why:fb===G?'Until the end of the Single Combat turn, nobody can cast creatures or planeswalkers.':`${card(fb).n} doesn’t allow that.`}}
  const rq=c.fx.find(f=>f.op==='rq');if(rq&&(num(rq.a[0],p,i)||0)<+rq.a[1])return{n:c.cmc,ok:false,x:0,why:`You need ${rq.a[1]} matching cards in the graveyard for that.`};
  if(f){const pl=planPay(p,c.c,U.adj||0);return{n:total({cost:c.c,extra:U.adj||0}),ok:!!pl,pay:pl&&{pl},x:0}}
  if(o.aw!=null){const g=altOf(c,p,i)[o.aw],[m,e]=g.a[0].split('|'),x=extras(e),k=parseCost(m),pl=planPay(p,k);const ok=!!pl&&(!g.cnd||cond(g.cnd,p,i))&&exOk(p,x,i.id);return{n:k.cmc,ok,pay:ok?{pl,ex:x,...altX(g)}:null,x:0,cost:k,ex:x}}
  const L=addL(c);let ex=null;if(L){ex=o.ac!=null?L[o.ac]:L.find(x=>exOk(p,x,i.id))||L[0];if(!exOk(p,ex,i.id))return{n:c.cmc,ok:false,x:0,why:'Something is missing for the additional cost: '+fxT(c.fx.find(f=>f.op==='ac')).replace('additional cost: ','')+'.'}}
  const fin=q=>q.pay?{...q,pay:{...q.pay,ex:ex||q.pay.ex},ex}:q;
  {const s=!alt&&spr(c);if(s){const co=costOf(p,i),K=o.md||[s.L.reduce((b,k,j)=>k.cmc<s.L[b].cmc?j:b,0)];let C=co.cost;for(const k of K)C=addCost(C,s.L[k]);const X=co.extra+(U.adj||0),pl=planPay(p,C,X);return fin({n:total({cost:C,extra:X}),ok:!!pl,pay:pl&&{pl,x:0,md:K},x:0,cost:C,ab:!o.md})}}
  const b=canCast(p,i,alt);if(b?.free)return fin({n:0,ok:true,pay:b,x:0,free:1});
  const co=costOf(p,i,alt);if(o.kick)co.cost=addCost(co.cost,parseCost(kickOf(c).a[0]),o.kick);const cost=co.cost,ex0=co.extra+(U.adj||0),n=total({cost,extra:ex0}),cx=cost.x;
  if(c.fx.some(f=>f.op==='xlf')){const x=U.x??Math.max(1,b?.x||1),pl=planPay(p,cost,ex0);return fin({n,ok:!!pl&&x<p.life,pay:pl&&{pl,x,xl:1},x,cost,lx:1})}
  let x=0;if(cx){x=U.x??Math.max(0,Math.floor((avail(p)-n)/cx))}
  const pl=planPay(p,cost,ex0,x);if(!pl&&(b?.dv||b?.tp)&&!U.adj&&!o.kick)return fin({n,ok:true,pay:b,x:b.x,cost});return fin({n:n+cx*x,ok:!!pl,pay:pl&&{pl,x,kick:o.kick},x,cost});
}
function payText(q){
  const p=ME();if(q.why)return q.why;if(q.free)return'Free because your commander is on the battlefield.';
  if(q.ok){const pl=q.pay.pl,v=Object.values(p.pool).reduce((a,b)=>a+b,0)-Object.values(pl.pool).reduce((a,b)=>a+b,0);
    return[pl.tap.length?'Taps automatically: '+names(pl.tap):'',v?v+' mana from the pool':'',pl.life?pl.life+' life':'',q.pay.dv?q.pay.dv.length+' graveyard cards exiled (delve)':'',q.pay.tp?'helps with: '+names(q.pay.tp):''].filter(Boolean).join(', plus ')||'Costs nothing.'}
  const a=avail(p);return a<q.n?`Not enough mana: costs ${q.n}, open ${a}.`:'Missing the right color: needs '+(q.cost?.pips||[]).join(', ')+'.';
}
// cards whose text the game doesn't fully carry out by itself
const manual=c=>c.un>0||c.fx.some(f=>f.op==='?');
const manN=c=>Math.max(c.un||0,c.fx.filter(f=>f.op==='?').length);
const manBox=(c,kurz)=>{const H=c.fx.filter(f=>f.op==='?'&&f.a[0]);return`<div class="man"><b>${manN(c)===1?'One part':manN(c)+' parts'} of this card ${manN(c)===1?'doesn’t':'don’t'} run automatically</b>${kurz?'':`<span>${H.length?H.map(f=>esc(trT(f))+'“'+esc(qt(f.a))+'”').join('<br>'):'Read the card text. Do the rest on the card via “More …”.'}</span>`}</div>`};
const ik=i=>i.t!=null?'T'+i.t:card(i).n;
function cardEl(i,o={}){
  const c=card(i),im=imgOf(ik(i)),cr=c.cr&&!o.raw,ch=im&&o.bf&&(pow(i)+'/'+tou(i)!==c.p+'/'+c.q);
  const cls=['c',im?'im':'','k'+kcol(c),U.sel===i.id?'sel':'',o.bf&&U.plan?.includes(i.id)?'pay':'',o.atk?'atk':'',o.ok?'ok':'',o.pk?'pkd':'',i.sick&&c.cr&&o.bf&&!has(i,'H')?'sick':'',manual(c)?'mn':''].join(' ');
  return`<button class="${cls}" data-a="${o.a||'sel'}" data-id="${i.id}" aria-label="${esc(c.n)}${o.pk?', selected':''}${i.tap?', tapped':''}${o.bf?ctrs(i).map(([k,n])=>', '+esc(ctLang(k,n,c))).join(''):''}${manual(c)?', not fully automatic':''}" title="${esc(c.n)}${i.vr==='fd'&&i.o===HU?' ('+esc(card({...i,vr:null}).n)+')':''}">`+
   (im?plain()+`<img src="${esc(im.u)}" alt="" loading="lazy" data-q="${im.q}" data-k="${esc(ik(i))}">`:plain())+
   (cr&&(!im||ch)?`<span class="pt">${o.bf?pow(i)+'/'+tou(i):c.p+'/'+c.q}</span>`:'')+(c.loy!=null&&(!im||o.bf)?`<span class="pt">${i.loy??c.loy}</span>`:'')+
   (o.q>1?`<span class="q">×${o.q}</span>`:'')+(o.bf?badges(i):'')+(manual(c)?'<span class="hd1" aria-hidden="true">by hand</span>':'')+(o.pk?`<span class="pkm" aria-hidden="true"><b>${o.pk===true?'✓':o.pk}</b></span>`:'')+`</button>`;
  function plain(){return`<span class="f"><span class="n" lang="en">${esc(c.n)}</span>${c.cost?`<span>${pips(c.cost)}</span>`:''}<span class="a"></span><span class="t${c.p!=null||c.loy!=null?" w":""}">${esc(typ(c.t))}</span>${o.big?`<span class="x">${descr(c).map(x=>esc(x)).join('<br>')||'No effect recognized. Please do it by hand.'}</span>`:''}</span>`}
}
// counters as small badges: kind and number
const CK={p1:'ctg',m1:'ctr',stun:'ctr',finality:'ctr'},CL={p1:'+1/+1',m1:'−1/−1',stun:'stunned',shield:'shield',finality:'finality',qc:'counters'};
const ctrs=i=>{const R=[];if(i.p1>0)R.push(['p1',i.p1]);if(i.p1<0)R.push(['m1',-i.p1]);if(i.qc)R.push(['qc',i.qc]);for(const k in i.ct||{})R.push([k,i.ct[k]]);if(i.lo)R.push(['lo',i.lo]);if(i.sl>0)R.push(['slumber',i.sl]);if(i.age)R.push(['age',i.age]);return R};
const ctL=(k,n,c)=>k==='p1'?`+${n}/+${n}`:k==='m1'?`−${n}/−${n}`:k==='lo'?`Chapter ${n}`:k==='qc'?`${n}× ${qnm(c)}`:`${n>1?n+'× ':''}${CL[k]||ctN(k)}`;
const ctLang=(k,n,c)=>k==='p1'||k==='m1'?`${n}× ${CL[k]} counter`:k==='lo'?`Chapter ${n}`:`${n}× ${k==='qc'?qnm(c):ctN(k)}`;
const badges=i=>{const L=ctrs(i);const gd=G?.players&&card(i).cr&&goaders(i).length;return(L.length||i.dmg||i.ring||i.rg||gd||i.sad!=null&&i.sad===G?.turns)?`<span class="cts">${L.map(([k,n])=>`<span class="${CK[k]||'ctb'}" title="${esc(ctLang(k,n,card(i)))}">${esc(ctL(k,n,card(i)))}</span>`).join('')}${i.sad===G?.turns&&G.turns!=null?'<span class="ctb">saddled</span>':''}${i.ring?'<span class="ctb">Ring-bearer</span>':''}${i.rg?'<span class="ctb" title="The next time it would be destroyed this turn, it is tapped instead">regenerates</span>':''}${gd?`<span class="ctb" title="Attacks each combat, and not ${esc(goaders(i).map(k=>G.players[k]?.name).join(' or '))} if it can">goaded</span>`:''}${i.dmg?`<span class="ctr" title="${i.dmg} damage">${i.dmg} damage</span>`:''}</span>`:''};
const qnm=c=>{const k=c?.fx?.find(f=>f.op==='qn')?.a[0];return k?ctN(k):'counter'};
const stackKey=i=>[JSON.stringify(i.ct||0),i.qc||0,i.lo||0,i.sad===G.turns?1:0,i.rg||0,(i.gd||[]).join('+'),card(i).n,i.tap?1:0,i.sick?1:0,i.p1||0,i.dmg||0,i.mp||0,i.loy||0,i.c].join('|');
function groups(L){const m=new Map();for(const i of L){const k=stackKey(i)+(G.cb?.atks.some(a=>a.id===i.id)||U.mode?.atk?.[i.id]!=null||U.mode?.b===i.id||U.sel===i.id||U.picks.includes(i.id)||U.mode?.ids?.includes?.(i.id)||U.ref?.has(i.id)||U.mode?.ids?.includes(i.id)||U.mode?.k==='pk'||U.mode?.k==='cost'&&U.mode.n<4||atts(i).length?i.id:U.plan?.includes(i.id)?'pay':'');m.has(k)?m.get(k).push(i):m.set(k,[i])}return[...m.values()]}

// ---------- Setup ----------
// ---------- Decklists from Archidekt: GitHub fetches them regularly (decks.json), the game loads them from there ----------
const ARK=Object.fromEntries(Object.keys(PRE).filter(k=>PRE[k].ark).map(k=>[k,PRE[k].ark])); // built-in decks that also come from Archidekt (decks/*.txt, "// archidekt: id")
const ARKST='2026-12-16',ARKU=['https://mi3kk1.github.io/MTG-playtester/decks.json','https://raw.githubusercontent.com/mi3kk1/MTG-playtester/main/docs/decks.json'];
const arkD=id=>S.ark&&S.ark.stand>=ARKST?S.ark.d[id]:null,arkId=k=>ARK[k]||(/^ark\d+$/.test(k||'')?+k.slice(3):0);
const arkNeu=()=>S.ark&&S.ark.stand>=ARKST?Object.keys(S.ark.d).filter(id=>!Object.values(ARK).includes(+id)).map(id=>'ark'+id):[];
const zaehl=t=>{const m={},d=parseDeck(t);for(const[n,q]of[...d.cmd.map(n=>[n,1]),...d.cards])m[n]=(m[n]||0)+q;return m};
async function arkLaden(){
  if(U.ark==='lade')return;U.ark='lade';render();let J=null;
  for(const a of[...(/^http/.test(location.protocol)?['decks.json']:[]),...ARKU]){try{const r=await fetch(a+'?t='+Date.now(),{cache:'no-store'});if(r.ok){J=await r.json();if(Array.isArray(J?.decks))break;J=null}}catch{}}
  if(!J){U.ark='The decklists can’t be reached right now. The previous ones stay in use.';return render()}
  const d={},M=[],alt=Object.fromEntries(Object.keys(ARK).map(k=>[ARK[k],[k,deckText(k)]]));for(const k of arkNeu())alt[arkId(k)]=[k,deckText(k)];
  for(const x of J.decks){const id=+x.id,t=String(x.t||'');if(!id||parseDeck(t).n<40)continue;d[id]={n:String(x.name||'Deck').slice(0,40),g:+x.group||0,u:String(x.updated||'').slice(0,10),t};const v=alt[id];
    if(!v){M.push(`New: ${d[id].n} (${gname(d[id].g)})`);continue}
    const A=zaehl(v[1]),B=zaehl(t);let p=0,m=0;for(const n of new Set([...Object.keys(A),...Object.keys(B)])){const z=(B[n]||0)-(A[n]||0);if(z>0)p+=z;else m-=z}if(p||m)M.push(`${dname(v[0]).split(',')[0]}: ${p} card${p===1?'':'s'} in, ${m} out`)}
  S.ark={stand:String(J.stand||'').slice(0,16),d};save();
  if(S.ark.stand<ARKST)U.ark='The stored lists are older than the built-in ones and are not used.';else U.ark=M.length?M.join('\n'):'Everything is up to date, nothing has changed.';render()}
const arkBox=()=>`<div class="arkb"><button class="b" data-a="ark"${U.ark==='lade'?' disabled':''}>${U.ark==='lade'?'Loading …':'Update decklists'}</button><span class="dim s" aria-live="polite">${U.ark&&U.ark!=='lade'?esc(U.ark).replace(/\n/g,'<br>'):`Gets the latest lists from Archidekt. As of ${esc((S.ark?.stand>=ARKST?S.ark.stand:ARKST).slice(0,10))}`}</span></div>`;
const deckText=k=>S.lists[k]?.t??arkD(arkId(k))?.t??(PRE[k]?preList(k):'');
function getDeck(k){const t=deckText(k),c=S.lists[k]?.c,h=t+'|'+c;if(DK[k]?.h===h)return DK[k].d;const d=parseDeck(t);if(c&&d.can.includes(c)&&d.cmd[0]!==c)setCmd(d,c);for(const u of d.unknown)u.s=suggest(u.n);DK[k]={h,d};return d}
const dname=k=>S.lists[k]?.n||PRE[k]?.name||arkD(arkId(k))?.n||'Deck';
function mix(d){const r={Counter:0,Removal:0,Boardwipes:0,'Edicts':0,'Graveyard hate':0};for(const [n,q] of[...d.cards,...d.cmd.map(n=>[n,1])]){const c=find(n),h=o=>c.fx.some(f=>f.op===o);if(h('C'))r.Counter+=q;if(h('W')||h('X'))r.Boardwipes+=q;else if(h('K')||h('S'))r.Removal+=q;if(h('E'))r['Edicts']+=q;if(h('G')||h('Y'))r['Graveyard hate']+=q}return r}
// Deck menu: one group per player (A to Z), then your own lists, then the sample decks.
// The files only contain player numbers; names entered on the start page stay in this browser.
const gname=g=>(S.grp?.[g]||'').trim()||(g?'Player '+g:'Other players');
const abc=(a,b)=>a.localeCompare(b,'en',{sensitivity:'base'});
function deckGroups(){const M={};for(const k of[...Object.keys(PRE).filter(k=>PRE[k].by),...arkNeu()])(M[PRE[k]?.by||arkD(arkId(k)).g||0]??=[]).push(k);
  const R=Object.keys(M).map(g=>[gname(+g),M[g]]).sort((a,b)=>abc(a[0],b[0]));R.push(['Your lists',Object.keys(S.lists)],['Sample decks',Object.keys(PRE).filter(k=>!PRE[k].by&&(!S.noPre||S.seats.includes(k)))]);
  return R.filter(([,L])=>L.length).map(([g,L])=>[g,L.sort((a,b)=>abc(dname(a),dname(b)))])}
const grpBox=()=>`<details class="grpb"${U.gop?' open':''}><summary>Names in the deck menu</summary><p class="dim s">Only saved in this browser.</p><div class="row">${[1,2,3,4].map(g=>`<label class="nm">Player ${g}<input id="grp${g}" data-c="grp" data-g="${g}" maxlength="18" autocomplete="off" value="${esc(S.grp?.[g]||'')}"></label>`).join('')}</div></details>`;
function seat(j,o={}){
  const k=S.seats[j],me=!j,d=k?getDeck(k):null,own=k&&S.lists[k],cmd=d?.cmd[0],rec=me&&LS.get('rec',{})[k];
  const opt=(v,t)=>`<option value="${esc(v)}"${v===k?' selected':''}>${esc(t)}</option>`;
  return`<section class="seat${me?' me':''}"><h2>${me?'Your deck':'Opponent '+j}</h2>
  ${k&&!o.on?`<label class="nm">${me?'Your name':'Name'}<input id="name${j}" data-c="name" data-j="${j}" maxlength="18" autocomplete="off" value="${esc(S.names?.[j]||'')}" placeholder="${me?'You':esc(dname(k).split(',')[0])}"></label>`:''}
  <select id="seat${j}" data-c="seat" data-j="${j}" aria-label="Choose deck">${!me?opt('','Empty seat'):''}${deckGroups().map(([g,L])=>`<optgroup label="${esc(g)}">${L.map(x=>opt(x,dname(x))).join('')}</optgroup>`).join('')}</select>${PLUS.seatBtns(j)}`+
  (!k?'<p class="dim">Nobody sits here.</p>':(cmd?cardEl({id:-1-j,k:cmd},{a:'noop',raw:0}):'')+
   `<div><b>${d.n} cards</b>${d.n&&d.n!==100?` <span class="bad">(Commander: 100)</span>`:''}${d.n&&!cmd?'<br><span class="bad">No commander found</span>':''}${d.unknown.length?`<br><span class="bad">${d.unknown.length} card${d.unknown.length>1?'s':''} not found</span>`:''}</div>`+lernInfo(d,j)+
   `<div class="mix">${Object.entries(mix(d)).map(([a,n])=>`<span>${a}</span><i style="width:${Math.min(100,n*5)}%"></i><b>${n}</b>`).join('')}</div>`+(me&&rec?`<div>Record with this deck: ${rec.w} wins, ${rec.l} losses</div>`:'')+
   `<div class="row"><button class="b s" data-a="edit" data-j="${j}">Edit as text</button>${own?`<button class="b s" data-a="del" data-j="${j}">Delete</button>`:''}</div>`)+`</section>`;
}

// Dialog: paste decklist
function impInfo(){
  const m=U.imp,d=m.d=parseDeck(DIO.read(m.t).t);if(m.c&&d.can.includes(m.c)&&d.cmd[0]!==m.c)setCmd(d,m.c);for(const u of d.unknown)u.s=suggest(u.n);
  if(!d.n&&!d.unknown.length)return'<p class="dim">Once you paste something, you will see here what was recognized.</p>';
  const la=d.cards.reduce((a,[n,q])=>a+(find(n).land?q:0),0);
  return`<div><b>${d.n} cards recognized</b>, ${la} of them lands${d.n!==100?` <span class="bad">(Commander decks have 100)</span>`:''}</div>`+
   (d.can.length?`<label>Commander<select id="impc" data-c="impc">${d.can.map(n=>`<option${n===d.cmd[0]?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`:d.n?'<div class="bad">No legendary creature found. You can still play, just without a commander.</div>':'')+
   neuInfo(d)+lernInfo2(d)+(d.unknown.length&&!lst.busy?`<div><b class="bad">Not found, will be left out:</b></div>${d.unknown.slice(0,12).map(u=>`<div class="row"><span>${esc(u.n)}</span>${u.s?`<button class="b s" data-a="fix" data-o="${esc(u.n)}" data-n="${esc(u.s)}">Replace with ${esc(u.s)}</button>`:''}</div>`).join('')}${d.unknown.length>12?`<div>and ${d.unknown.length-12} more</div>`:''}`:'');
}
const lernInfo2=d=>{const r=pruef(d),n=r.v+r.h.length+r.t.length;return n?`<div>${r.v} of ${n} different cards run fully automatically.</div>`:''};
const impOk=()=>U.imp.d.n>=40;
function impDlg(){
  const m=U.imp;if(!m)return'';const info=impInfo();
  return`<div class="dlg" role="dialog" aria-modal="true" aria-label="Paste decklist"><div class="in imp"><h2>${m.id?'Edit decklist':'Paste decklist'} (${+m.j?'Opponent '+m.j:'your deck'})</h2>
  <div class="cols"><label>List, one card per line<textarea id="impt" data-c="impt" spellcheck="false" placeholder="Commander&#10;1 Shilgengar, Sire of Famine&#10;&#10;Deck&#10;1 Sol Ring&#10;1 Reanimate&#10;18 Swamp&#10;…${ON.avail?'&#10;&#10;or a link to a deck on Archidekt or Moxfield':''}">${esc(m.t)}</textarea></label>
  <div class="side"><label>Name<input id="impn" data-c="impn" value="${esc(m.n)}" placeholder="Leave empty: commander’s name"></label><label>Or load a text file<input type="file" id="impf" data-c="impf" accept=".txt,.dec,.dek,.cod,.dck,.csv,.json,.mwdeck,text/plain,application/json"></label><div id="impi">${info}</div></div></div>
  <div class="row"><button class="b p" id="impok" data-a="impok"${impOk()?'':' disabled'}>Save and use</button><button class="b" data-a="impx">Cancel</button><span class="dim s">English card names, at least 40 cards. Cards the game doesn’t know yet are looked up automatically. The list stays saved in this browser.</span></div></div></div>`;
}
const impUpd=()=>{const I=impInfo();if(U.imp.d.unknown.length)learnNew(U.imp.d.unknown.map(u=>u.n));$('#impi').innerHTML=I;$('#impok').disabled=!impOk()};
function setup(){
  const sel=(id,l,o)=>`<label>${l}<select id="${id}" data-c="opt">${o.map(([v,t])=>`<option value="${v}"${S[id]===v?' selected':''}>${t}</option>`).join('')}</select></label>`;
  learnNew(S.seats.filter(Boolean).flatMap(k=>getDeck(k).unknown.map(u=>u.n)));want(S.seats.filter(Boolean).map(k=>getDeck(k).cmd[0]).filter(Boolean));
  const ok=S.seats[0]&&getDeck(S.seats[0]).n>=40&&S.seats.slice(1).some(k=>k&&getDeck(k).n>=40);
  app.innerHTML=`<div class="setup">${MENU.top()}
  ${PLUS.bar()}${onTabs()}${ON.tab==='online'?onPage():`<div class="seats">${[0,1,2,3].map(seat).join('')}</div>
  <div class="opts">${sel('lvl','Opponents play',[['0','Relaxed, simple turns'],['1','Normal, thinks ahead'],['2','Ruthless, looks for the best play']])}${sel('stop','Stop',[['smart','When it affects me'],['all','On every spell']])}${sel('start','Who starts',[['rnd','Random'],['me','Me']])}${sel('mull','Mulligans',[['cmd','Commander rule (only the first is free)'],['free','Always free, for everyone']])}${sel('tempo','Advance effects',TEMPO)}</div>
  <div class="row startbar"><button class="b p" data-a="start"${ok?'':' disabled'}>Start game</button>${(g=>g?`<button class="b" data-a="resume" title="Saved automatically">Continue last game${g.G?.turns?` (turn ${g.G.turns})`:''}</button>`:'')(LS.get('game3'))}</div>`}
  <p id="qs" class="dim" aria-live="polite">${qText()}</p><footer class="foot">Decks can be imported from files of Cockatrice, Moxfield, Archidekt, Arena, MTGO, Forge and XMage, pasted as text, or dropped anywhere on this page. More in <button class="lk" data-a="mSet">Settings</button>.<br><b class="ver">/*VERSION*/</b></footer></div>${impDlg()}${chkDlg()}${PLUS.dlg()}`;PLUS.edWire();
  if(ON.avail&&ON.tab==='online')onDeckSync();
}
// ---------- Table ----------
const bad=k=>k==='bad'||k==='dead'?'bad':k==='turn'?'turn':k==='q'?'q':'';
const isPl=f=>('LEQI'.includes(f.op)&&f.a[WI[f.op]]==='T')||(f.op==='G'&&f.a[0]!=='A'&&f.a[0]!=='1')||(f.op==='at'&&f.a[0]==='P')||f.op==='D'&&f.a[1]==='T'||f.op==='H'&&f.a[1]==='T'||f.op==='O'&&f.a[2]==='T'||f.op==='P'&&f.a[1]==='G'||f.op==='xp'&&f.a[1]==='T'||f.op==='gwk'||f.op==='rsk'||f.op==='cgh'||f.op==='obs'||f.op==='rwt'||f.op==='ncO'&&f.a[0]==='T';
const isGy=f=>(f.op==='J'&&f.a[0]!=='9'&&f.a[1]!=='E')||(f.op==='h'&&f.a[4]!=='o')||f.op==='zg'||(f.op==='G'&&f.a[0]==='1');
const TG=new Set(['pvn','sdt','nbl','dpw','wkt','rng','mva','K','S','t','k','F','ut','pa','pl','at','fz','shc','hi','pc','mc','rfc','rt','cln','cp','bru']);
const needT=f=>((f.op==='anv'||f.op==='ana'||f.op==='rg'||f.op==='gd')&&f.a[0]==='T')||(TG.has(f.op)&&!(f.op==='cp'&&f.a[0]==='S'))||(f.op==='p'&&(!f.a[3]||f.a[3]==='*'))||isGy(f)||isPl(f)||ctWho(f)==='T'||(f.op==='cn'&&f.a[1]==='T')||(f.op==='e'&&f.a[0]==='1');
const cr0=i=>card(i).cr&&(i.c===HU||!has(i,'X'));
const rtOf=()=>{const y=[...G.stack].reverse().find(s=>s.p&&(s.fx||[]).filter(g=>g.tg!=null||g.tf!=null).length===1);return y&&y.fx.find(g=>g.tg!=null||g.tf!=null)};
const okT=(i,f=U.mode?.f,t=U.mode?.t)=>{const p=G.players[HU];if(!f)return false;if(U.mode?.st==='me')return i.c===HU&&(f.op==='mc'?allC(i)>0:card(i).cr&&fit(i,f.a[1],p));
  if(t?.src&&prot(i,t.src))return false;if(i.c!==HU&&f.op!=='ut'&&f.op!=='cln'&&!wardPay(p,i.id,1))return false;
  switch(f.op){case'pvn':return matches(i,f.a[0]);case'K':return matches(i,f.a[0])&&(i.c===HU||!has(i,'X'))&&!(f.a[5]==='O'&&i.c===HU)&&!(f.a[5]==='Y'&&i.c!==HU)&&(!f.a[4]||fit(i,dynF(f.a[4],p,{...t?.it,id:t?.s}),p))&&!(f.a[3]&&[...f.a[3]].some(x=>card(i).col.includes(x)));
  case'S':return matches(i,f.a[0])&&!has(i,'X')&&i.c!==HU&&(!f.a[2]||fit(i,f.a[2],p));case't':return matches(i,f.a[0])&&(i.c===HU||!has(i,'X'));case'fz':return i.c!==HU&&cr0(i);case'at':return f.a[0]==='l'||f.a[0]==='L'?card(i).land:f.a[0]==='leg'?i.c===HU&&card(i).cr&&card(i).leg:f.a[0]==='pir'?i.c===HU&&card(i).cr&&card(i).t.includes('Pirate'):f.a[0]!=='P'&&(f.a[1]?matches(i,f.a[1]):card(i).cr)&&(i.c===HU||!has(i,'X'))&&i.id!==t?.s&&!(i.c!==HU&&t&&(byId(t.s)||t.src)&&card(byId(t.s)||t.src).t.includes('Equipment'));
  case'F':return cr0(i)&&(f.a[4]?i.id!==(f.me??t?.s)&&(f.a[4]==='A'||i.c===HU):i.c!==HU);case'ut':return i.c===HU&&i.tap&&fit(i,f.a[0],p);case'cp':return(f.a[0]==='A'||i.c===HU)&&fit(i,f.a[1],p)&&i.id!==t?.s;case'bru':return i.c===HU&&isTok(i);case'anv':return i.c===HU&&fit(i,f.a[1]||'Vehicle',p)&&i.id!==(f.tr[0]==='a'&&f.a[1]!=='Vehicle'?null:t?.s);case'ana':return i.c===HU&&fit(i,f.a[1],p)&&!card(i).cr;case'sdt':return i.c===HU&&card(i).fx.some(g=>g.op==='sdl');case'nbl':return cr0(i);case'dpw':case'rng':return card(i).cr&&i.c===HU;case'wkt':return card(i).cr&&i.c===(t?.it?.def??-1)&&!has(i,'X');case'mva':return card(i).cr&&i.c===HU&&i.id!==t?.s;case'p':if(f.a[4]&&!fit(i,f.a[4],p))return false;if(f.a[3]==='*')return i.c===HU;case'shc':return f.tr==='S'?cr0(i):card(i).cr&&i.c===HU;case'rg':return(i.c===HU||!has(i,'X'))&&fit(i,f.a[1]||'Creature',p)&&!(f.a[2]==='o'&&i.id===t?.s);case'gd':return cr0(i)&&i.c!==HU&&(!f.a[1]||fit(i,f.a[1],p));case'P':case'ct':case'dbc':{const F=f.op==='P'?f.a[2]:f.op==='ct'?f.a[3]:f.a[1],h=f.op==='P'&&f.a[0][0]==='-'||f.op==='ct'&&f.a[0]==='stun';return(h?cr0(i):(card(i).cr||/Artifact|perm|Vehicle/.test(F||''))&&i.c===HU)&&(!F||fit(i,dynF(F,p,{...t?.it,id:t?.s}),p))}case'hi':case'pc':case'cn':return card(i).cr&&i.c===HU;
  case'k':return(f.a[1]?fit(i,f.a[1],p):card(i).land)&&i.c===HU;case'e':return!card(i).land&&i.c===HU&&(!f.a[2]||fit(i,f.a[2],p));case'mc':return i.id!==f.me;case'rfc':return i.c!==HU&&!!G.cb?.atks.some(a=>a.id===i.id);case'cln':return i.id!==t?.s&&(f.a[0]?fit(i,f.a[0],p):card(i).cr);case'rt':{const g=rtOf();return!!g&&matches(i,g.a[0])&&(!g.a[4]||fit(i,g.a[4],p))&&i.id!==g.tg}}return false};
const cand=(f,t=U.mode?.t)=>{const p=G.players[HU],own=p.gy,it={...t?.it,id:t?.s};return(f.op==='G'?G.players.flatMap(q=>q.gy):f.op==='J'?(f.a[1]==='A'?G.players.flatMap(q=>q.gy):own).filter(i=>f.a[2]?fit(i,dynF(f.a[2],p,it),p)&&card(i).perm:card(i).cr):f.op==='h'?own.filter(i=>fit(i,dynF(f.a[1],p,it),p)&&(f.a[3]!=='<'||card(i).cmc<(it.subj?.mv??99))):own.filter(i=>fit(i,f.a[0],p))).filter(i=>i.id!==t?.s||f.tr[0]==='a')};
// choosing several cards: {z:'bf'|'dlg', L:candidates, all:cards shown, max, min, pl:players allowed}
// online, face-down cards are never offered as a choice
function multi(t){const r=multi0(t);if(r&&G.net)for(const k of['L','all'])if(r[k])r[k]=r[k].filter(i=>i?.k!==HIDK||i.vr==='fd');return r}
function multi0(t){const f=t.f,p=G.players[HU],it={...t.it,x:t.x,id:t.s},N=s=>num(s||'1',p,it)??1,all1=()=>all();
  if(f.pay?.[0]==='^'&&!f.tgs){const n=N(f.a[0]),L=reanL(p,f,it).filter(i=>i.id!==t.s);return{z:'dlg',L,max:n,min:n,first:1}}
  switch(f.op){case'pk':return{z:'dlg',L:pool(f,p,it),max:N(f.a[2]),min:0,all:f.a[0]==='ex'?null:(cxo(it).ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy').map(w=>w.c)};
    case'dg':{const L=pool(f,p,it),a=p.lib.slice(0,num(f.a[0],p,it)||0),m=N(f.a[1]);return{z:'dlg',L,all:a,max:Math.min(m,L.length),min:!f.a[4]?Math.min(m,L.length):0,sum:f.a[6]?num(f.a[6],p,it):null}}
    case'fg':return{z:'dlg',L:pool(f,p,it),max:f.a[0]==='X'?1:foes(p).length,min:0,own:1};case'fc':case'cpg':case'crf':case'eva':return{z:'dlg',L:pool(f,p,it),max:1,min:0};case'zx':return{z:'dlg',L:pool(f,p,it),max:it.kick||0,min:0};case'gsh':return{z:'dlg',L:pool(f,p,it),max:99,min:0};case'brd':return{z:'dlg',L:pool(f,p,it).sort((a,b)=>card(a).n.localeCompare(card(b).n)),max:2,min:2,flt:1,dn:1};
    case'dev':return{z:'bf',L:p.bf.filter(i=>card(i).cr&&i.id!==cxo(it).tok),max:99,min:0};case'kd':return{z:'bf',L:all().filter(i=>i.c!==HU&&matches(i,f.a[0])&&!has(i,'X')),max:N(f.a[1]),min:0};
    case'e':return f.a[1]==='*'?{z:'bf',L:p.bf.filter(i=>card(i).cr),max:99,min:0}:null;
    case'K':{const n=N(f.a[2]);return n>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0,pl:f.a[0].includes('f'),dc:f.a[6]==='D'}:null}
    case'pa':case'pl':{const n=N(f.a[0]),L=p.hand.filter(i=>fit(i,f.a[1],p)&&(f.op==='pl'?card(i).land:card(i).perm));return n>1?{z:'dlg',L,max:n,min:0}:null}
    case'P':{const n=f.a[1]==='T'?N(f.a[3]):1;return n>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0}:null}case'kpa':return{z:'bf',L:p.bf.filter(i=>!card(i).land),max:4,min:0};case'gxt':return{z:'bf',L:p.bf.filter(i=>card(i).cr),max:N(f.a[0]),min:0};case'mbs':return{z:'bf',L:p.bf.filter(i=>fit(i,'Myr',p)&&!i.tap&&i.id!==t.s),max:99,min:0};case'nbl':return{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[0]||1,min:0};case'S':return f.a[3]?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:foes(p).length,min:0,dc:1}:null;
    case'dar':return{z:'dlg',L:pool(f,p,it),max:99,min:0};case'grp':case'xgy':case'zar':return{z:'dlg',L:pool(f,p,it),max:1,min:0};case'nrf':case'j8':return{z:'dlg',L:pool(f,p,it).sort((a,b)=>a.o-b.o||card(b).cmc-card(a).cmc),max:alive().length,min:0,own:1,flt:f.op==='j8'?1:0};case'brw':return{z:'bf',L:[],max:foes(p).length,min:0,pl:true,po:1};case'ut':return+f.a[1]>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[1],min:0}:null;
    case'J':case'h':{if(!isGy(f))return null;const n=N(f.a[0]);return n>1?{z:'dlg',L:cand(f,t),max:n,min:0}:null}}return null}
const okC=i=>{const M=U.mode;return M?.k==='cost'&&M.z==='bf'&&i.c===HU&&!(M.ty==='T'&&i.tap)&&!(M.ty==='M'&&!anyKind(i))&&fit(i,M.flt==='Permanent'?'':M.flt,G.players[HU])&&!(M.o&&i.id===M.self)};
// number of an effect: false = no number, null = has to be asked
function tnum(t){const f=t.f,p=G.players[HU],a=f.a;let s;switch(f.op){case'nec':s='1';break;case'h':case'pl':case'v':case'w':s=a[0];break;case'b':case'p':s=a[0]==='0'?null:a[0];break;case'J':s=null;break;case'K':s=/^[#-]/.test(a[1])?a[1].slice(1):null;break;case'W':s=/^[#-]/.test(a[1])?a[1].slice(1):null;break;case'D':case'O':case'L':case'Q':case'I':s=a[0];break;case'P':s=a[0]==='its'?null:a[0].replace('-','');break;case'ct':s=a[1];break;case'H':s=a[0]==='a'?'a':a[0];break;case'E':s=a[1];break;case'B':s=a[0];break;case'M':s=a[1];break;default:s=null}
  if(s==null||f.op==='K'&&f.tgs)return false;if(s==='a')return G.drain??0;return num(s,p,{...t.it,x:t.x,id:t.s})}
// what has to be decided for one of your effects? '' = runs automatically, '-' = not possible
function ask(t){const f=t.f,p=ME();
  if(f.cnd?.[0]==='>'&&!cond(f.cnd,p,byId(t.s)||t.src,{...t.it,id:t.s}))return'-';
  if(f.pay)return payable(p,f,byId(t.s)||t.src)?'pay':'-';
  if(f.op==='mo')return'mo';if(f.op==='fof')return p.lib.length?'fof':'-';
  if(f.tgs)return'';const m=multi(t);if(m&&!m.max)return'-';if(m)return m.L.length||m.all?.length||m.po?'multi':f.op==='eva'?'':'-';
  if(f.op==='?')return(U.mute||=[]).includes(t.n)?'-':'man';if('RU'.includes(f.op)&&f.a[4]!=='Z')return p.lib.length?'srch':'-';if('vw'.includes(f.op))return p.lib.length?'look':'-';
  if(isGy(f))return cand(f,t).length?'tgt':'-';
  if(f.op==='pl')return p.hand.some(h=>card(h).land&&fit(h,f.a[1],p))?'tgt':'-';
  if(isPl(f)||(f.op==='K'&&f.a[0].includes('f')))return'tgt';
  if(f.op==='pa')return p.hand.some(h=>fit(h,f.a[1],p)&&card(h).perm)?'tgt':'-';
  if(needT(f))return all().some(i=>okT(i,f,t))||f.op==='k'&&f.a[2]==='!'?'tgt':'-';
  if(f.op==='Q'&&f.a[1]==='Y')return p.hand.length?'':'-';if(f.op==='drr')return'';if(f.op==='pds')return pdZ(ME())?'':'-';
  return f.op==='nec'||f.op==='wld'||f.op==='wmf'||tnum(t)==null?'num':''}
const cdOf=q=>Object.values(q.cd).reduce((a,b)=>Math.max(a,b),0);
const cdBy=q=>Object.entries(G.players[HU].cd).filter(([id])=>{const w=where(+id);return w&&w.c.o===q.i}).reduce((a,[,n])=>a+n,0);
const B=(a,t,x='',p)=>`<button class="b${p?' p':''}" data-a="${a}" ${x}>${t}</button>`;

// ---------- What refers to what ----------
const RED='#b5370f',GRN='#17665c',GLD='#8a6200',GRY='#5d6f69';
const verb=(f,n)=>{const a=f.a,m=n==null||n===false||n==='?'?'':n;if(m===''&&'LH'.includes(f.op))return'Life';if(m===''&&(f.op==='P'||/^[#-]/.test(a[1]||'')))return'';switch(f.op){case'K':return a[1][0]==='#'?`${m} damage`:a[1][0]==='-'?`−${m}/−${m}`:{d:'destroys',x:'exiles',h:'to hand',s:'shuffles away'}[a[1]];case'S':return'takes';case'L':return`−${m} life`;case'H':return`+${m} life`;case'E':return'sacrifices';case'Q':return a[0]==='9'?'discards everything':`discards ${m}`;case'D':return`zieht ${m}`;case'I':return`millt ${m}`;case'G':return a[0]==='1'?'exiles card':'exiles graveyard';case'P':return`+${m} counters`;case'p':case'b':return m?`+${m}`:'';case't':return'taps';case'F':return'fights';case'cp':return'copies';case'at':return'attach';case'e':return'flickers';case'J':case'h':return'returns';case'ut':return'untaps';case'k':return'to hand'}return''};
// references of the current step: arrows A and outlined cards M
function rel(){
  const A=[],M=new Map();if(!G||G.over||G.prompts[0]?.t==='mull')return{A,M};
  const add=(a,b,c,l,d)=>A.push({a,b,c,l:l||'',d});
  const hits=(f,from,c,p,it,n)=>{
    const l=verb(f,n);if(f.tgs){for(const x of f.tgs)hits({...f,tgs:null,...tgo(x)},from,c,p,it,n);return}
    if(f.tg!=null){const w=where(f.tg);if(w?.z==='bf'){add(from,{id:f.tg},c,l);M.set(f.tg,c)}else if(w?.z==='gy')add(from,{z:'gy',p:w.p.i},c,l);return}
    if(f.op==='G'){for(const q of f.a[0]==='A'?alive():f.tf!=null?[G.players[f.tf]]:[])add(from,q.i!==HU?{pl:q.i}:{z:'gy',p:HU},c,l);return}
    if(f.op==='I'&&(f.tf===HU||f.tf==null&&whoP(f.a[1],p,f,it).some(q=>q?.i===HU)))add(from,{z:'lib',p:HU},c,l);
    if(f.tf!=null){if(f.op!=='I'||f.tf)add(from,{pl:f.tf},c,l);return}
    if(f.op==='W'){for(const i of all())if(matches(i,f.a[0])&&!(f.a[2]==='O'&&i.c===p.i)&&(!f.a[3]||fit(i,f.a[3],p)))M.set(i.id,c);return}
    if(f.op==='X'){for(const i of all())if(card(i).cr)M.set(i.id,c);return}
    if(f.op==='B'||(f.op==='e'&&f.a[0]==='A')||(f.op==='P'&&f.a[1]==='A')){for(const i of p.bf)if(card(i).cr)M.set(i.id,c);return}
    if(f.op==='H')return add(from,{pl:p.i},c,l);
    if(f.op==='D'&&p.i===HU&&(f.a[1]==='Y'||!f.a[1]))return add(from,{z:'lib',p:HU},c,l);
    if(WI[f.op]!=null&&f.op!=='D')for(const q of whoP(f.a[WI[f.op]],p,f,it))if(q&&!q.dead&&!(f.op==='I'&&q.i===HU))add(from,{pl:q.i},c,l)};
  const me=ME(),mo=U.mode,t=U.run&&me.tr.find(x=>x.id===U.run.id);
  if(mo?.k==='tgt'){const s=byId(mo.t.s)?{id:mo.t.s}:{tr:mo.t.id};if(U.hv!=null)add(s,{id:U.hv},GRN,verb(mo.f,tnum(mo.t)))}
  else if(mo?.k==='atk'){for(const id in mo.atk)add({id:+id},{pl:mo.atk[id]},RED)}
  else if(t){const s=byId(t.s)?{id:t.s}:{tr:t.id},u=t.it.subj;if(u&&u.id!==t.s&&byId(u.id)&&t.f.tr!=='e')add({id:u.id},s,GLD,'triggers');hits(t.f,s,GLD,me,{...t.it,id:t.s},tnum(t))}
  else if(G.stack.length&&!G.mine||G.stack.length&&G.stack.at(-1)){
    const gone=goneBy(G.stack.at(-1));
    G.stack.forEach((it,k)=>{const p=G.players[it.p],fs=it.fx||card(it.c).fx.filter(f=>f.tr==='S'&&f.op!=='C'),mine=it.p===HU,c=mine?GRN:(it.fx||[]).some(f=>hits0(f,it))||it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===HU?RED:GRY,from=it.trig&&byId(it.c.id)?{id:it.c.id}:{st:it.id};
      if(it.ctr!=null&&G.stack.some(s=>s.id===it.ctr))add(from,{st:it.ctr},c,'counters');
      if(!mine&&k===G.stack.length-1&&innerWidth>=900)add({pl:it.p},{st:it.id},c);
      for(const f of fs){if(mine&&needT(f)&&f.tg==null)continue;
        if(f.tg!=null&&gone.has(f.tg)&&k<G.stack.length-1){add(from,{id:f.tg},c,'loses its target',1);continue}
        hits(f,from,c,p,{...it,...it.it},p.ai?fnum(f,p,{...it,...it.it}):null)}})}
  else if(G.cb&&G.prompts[0]?.t==='block'&&innerWidth<900);
  else if(G.cb){for(const r of kampfV())if(!r.g||r.t)add({id:r.id},{pl:r.d},r.d===HU?RED:G.cb.p===HU?GRN:GRY,r.t?`${r.t} tramples through`:undefined);
    for(const a in G.cb.bl)for(const b of G.cb.bl[a])if(byId(b))add({id:b},{id:+a},GRN,'blocks')}
  else if(U.sel!=null){const i=byId(U.sel);if(i){if(i.at!=null&&byId(i.at))add({id:i.id},{id:i.at},GRN,'attached');for(const s of atts(i))add({id:s.id},{id:i.id},GRN,'attached')}}
  return{A,M};
}
const fnum=(f,p,it)=>{const a=f.a,s=f.op==='K'||f.op==='W'?(/^[#-]/.test(a[1])?a[1].slice(1):null):f.op==='E'?a[1]:a[0];return s==null||s==='a'?null:num(s,p,it)??'?'};
// which targets does the top spell take away from the ones below?
function goneBy(it){const s=new Set();if(!it)return s;const p=G.players[it.p];for(const f of it.fx||card(it.c).fx.filter(f=>f.tr==='S')){if(f.op==='e'&&f.a[0]==='A')for(const i of p.bf)if(card(i).cr)s.add(i.id);if(f.op==='K'&&f.tg!=null&&'xhsd'.includes(f.a[1]))s.add(f.tg)}return s}
const pq=(s)=>document.querySelector(s);
function elOf(r){
  if(r.id!=null)return pq(`.foes [data-id="${r.id}"],.fld [data-id="${r.id}"],.hand [data-id="${r.id}"],.cz [data-id="${r.id}"]`)||(()=>{const w=where(r.id);const a=w&&w.p.i!==HU?pq(`.foe[data-pl="${w.p.i}"]`):null;return a?a.offsetParent?a:pq(`.tabs [data-pl="${w.p.i}"]`):null})();
  if(r.st!=null)return pq(`.det [data-st="${r.st}"] .c`)||pq(`.det [data-st="${r.st}"]`);if(r.tr!=null)return pq(`.det [data-tr="${r.tr}"]`);
  if(r.pl===HU)return pq('#life');const fp=k=>{const a=pq(`.foe[data-pl="${k}"]`);return a?.offsetParent?a:pq(`.tabs [data-pl="${k}"]`)};if(r.pl!=null)return fp(r.pl);
  if(r.z)return r.p!=null&&r.p!==HU?fp(r.p):pq(`.piles [data-z="${r.z}"]`)||pq('#life')}
let AR={A:[],M:new Map()};
function arrows(){
  const g=$('#arr');if(!g)return;const D=isDark(),dc=c=>D?{[RED]:'#ff8a66',[GRN]:'#5fd3bd',[GLD]:'#f0c04a',[GRY]:'#a9bcb6'}[c]:c;const W=innerWidth,Hh=innerHeight,cs=new Set(),P=[],L=[],seen=new Set();
  for(const r of AR.A){const ea=elOf(r.a),eb=elOf(r.b);if(!ea||!eb||ea===eb)continue;
    const a=ea.getBoundingClientRect(),b=eb.getBoundingClientRect();if(!a.width||!b.width)continue;
    const cx=q=>q.left+q.width/2,cy=q=>q.top+q.height/2,pan=ea.closest('.det'),dx=cx(b)-cx(a),dy=cy(b)-cy(a);let x1,y1,x2=cx(b),y2,c1,c2;
    if(eb.id==='life'){x2=b.left+b.width*.55;y2=b.top-5}
    if(pan&&dx<-a.width*.5){x1=a.left+2;y1=a.top+a.height*.35;y2??=b.top>y1-60?b.top-5:b.bottom+5;const up=y2<b.top?-1:1;c1=[x1-Math.min(150,-dx*.3),y1-(up<0?Math.max(46,(y1-y2)*.7+50):0)];c2=[x2+Math.min(90,-dx*.15),y2+up*Math.min(90,40-dx*.07)]}
    else if(Math.abs(dy)<Math.max(40,(a.height+b.height)*.42)&&Math.abs(dx)>a.width*.6){x1=cx(a);y1=a.top+2;y2=b.top-5;const h=Math.min(a.top,b.top)-Math.min(80,22+Math.abs(dx)*.14);c1=[x1+dx*.12,h];c2=[x2-dx*.12,h]}
    else{x1=cx(a);y1=dy>0?a.bottom-2:a.top+2;y2??=dy>0?b.top-5:b.bottom+5;const k=(y2-y1)*.45;c1=[x1,y1+k];c2=[x2,y2-k]}
    const cl=q=>[Math.max(8,Math.min(W-8,q[0])),Math.max(8,Math.min(Hh-8,q[1]))];c1=cl(c1);c2=cl(c2);cs.add(r.c);
    const d=`M${x1} ${y1}C${c1} ${c2} ${x2} ${y2}`;P.push(`<path class="h" d="${d}"/><path d="${d}" stroke="${dc(r.c)}" marker-end="url(#p${r.c.slice(1)})"${r.d?' stroke-dasharray="2 9"':''}/>`);
    const k=r.l+r.c+(r.l==='triggers'?'':JSON.stringify(r.a));if(r.l&&!seen.has(k)){seen.add(k);const q=(m,p0,p1,p2,p3)=>(1-m)**3*p0+3*(1-m)**2*m*p1+3*(1-m)*m*m*p2+m**3*p3;L.push({x:q(.5,x1,c1[0],c2[0],x2),y:q(.5,y1,c1[1],c2[1],y2),l:r.l,c:r.c})}}
  for(let i=0;i<L.length;i++)for(let j=0;j<i;j++)if(Math.abs(L[i].x-L[j].x)<120&&Math.abs(L[i].y-L[j].y)<28)L[i].y=L[j].y+28;
  g.innerHTML=P.length?`<svg width="${W}" height="${Hh}"><defs>${[...cs].map(c=>`<marker id="p${c.slice(1)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:${dc(c)};stroke:none"/></marker>`).join('')}</defs>${P.join('')}</svg>${L.map(l=>`<span style="left:${Math.max(60,Math.min(W-60,l.x))}px;top:${l.y}px;background:${dc(l.c)}">${esc(l.l)}</span>`).join('')}`:'';
}

// ---------- Building blocks ----------
const mk2=i=>{const c=AR.M.get(i.id);return c===RED?' rR':c===GLD?' rY':c===GRN?' rG':c?' rN':''};
// Auras and Equipment lie behind the card they are attached to. If that isn't visible (collapsed lands), they lie in their own zone.
const PBF=()=>U.mode?.k==='pk'&&U.mode.sp.z==='bf'?U.mode:null;
const landOpen=p=>{const L=p.bf.filter(i=>card(i).land);return U.lands===p.i||U.mode?.k==='tgt'&&L.some(i=>okT(i))||!!PBF()?.sp.L.some(i=>L.includes(i))};
const seen=h=>!h.c||!card(h).land||card(h).cr||landOpen(G.players[h.c]);
const tucked=i=>{const h=i.at!=null&&!card(i).cr&&byId(i.at);return!!h&&seen(h)};
function deco(i){ // outline: selectable or selected
  const PB=PBF(),t=U.mode?.k==='tgt';if(i.c!==HU)return{atk:isAtk(i),pk:!!PB?.ids.includes(i.id),ok:t&&okT(i)||!!PB?.sp.L.includes(i)};
  const P=G.prompts[0],A=U.mode?.k==='atk'?U.mode.atk:null;return{atk:isAtk(i),pk:A?.[i.id]!=null||U.blk===i.id||U.picks.includes(i.id)||(U.mode?.k==='cost'&&U.mode.ids.includes(i.id))||!!PB?.ids.includes(i.id),ok:!!PB?.sp.L.includes(i)||(t&&okT(i))||okC(i)||(A&&canAtk(i))||(P?.t==='block'&&!U.blk&&G.cb.atks.some(a=>a.def===HU&&byId(a.id)&&canBlock(i,byId(a.id))))||(['sac','keep','bra'].includes(P?.t)&&!U.mode&&pickOk(i,P))}}
const slot=(i,q)=>`<div class="slot${i.tap?' tap':''}${mk2(i)}">${cardEl(i,{bf:1,q,...deco(i)})}</div>`;
const bfCard=g=>{const i=g[0],T=atts(i).filter(tucked);return T.length?`<div class="ah" style="--n:${T.length}">${T.map((a,k)=>`<div class="as" style="--k:${k}">${slot(a,1)}</div>`).join('')}${slot(i,g.length)}</div>`:slot(i,g.length)};
// noncreatures separated by type
const ZN=[['p','planeswalkers','PW'],['a','artifacts','artifacts'],['e','enchantments','Enchant.'],['u','Auras','Auras'],['s','Other','Other']];
const zk=i=>{const c=card(i);return c.loy!=null?'p':c.aura?'u':c.t.includes('Artifact')?'a':c.t.includes('Enchantment')?'e':'s'};
const zones=p=>{const O=p.bf.filter(i=>!card(i).cr&&!card(i).land&&!tucked(i));return ZN.map(([k,n,s])=>({k,n,s,L:O.filter(i=>zk(i)===k).sort((a,b)=>!!card(a).mana-!!card(b).mana)})).filter(z=>z.L.length)};
const isAtk=i=>G.cb?.atks.some(a=>a.id===i.id);
function foe(p){
  const L=p.bf.filter(i=>card(i).land&&!card(i).cr),C=p.bf.filter(i=>card(i).cr).sort((a,b)=>val(b)-val(a)),cd=cdOf(p),tcd=cdBy(p);
  const top=G.stack.at(-1),act=top&&top.p===p.i,at=U.mode?.k==='atk'&&U.def===p.i;
  return`<section class="foe${G.active===p.i?' act':''}${act?' cast':''}${at?' def':''}${p.dead?' dead':''}${U.ft===p.i?' on':''}" data-pl="${p.i}"><button class="hd" data-a="pl" data-p="${p.i}"><b>${esc(p.name)}</b><span class="inf">${p.dead?'out':`${p.hand.length} cards in hand, ${avail(p)} mana open${G.mon===p.i?', Monarch':''}${G.ini===p.i?', initiative':''}${p.dg?`, ${esc(DGN[p.dg.d].R[p.dg.r][0])}`:''}${p.pm?.poison?`, ${p.pm.poison}/10 poison`:''}${p.pm?.energy?`, ${p.pm.energy} energy`:''}${p.pm?.experience?`, ${p.pm.experience} experience`:''}${cd?`, ${cd} commander damage`:''}${tcd?`, <span class="bad">${tcd}/21 an dir</span>`:''}`}</span><strong>${p.dead?'†':p.life}</strong></button>
  ${p.dead?'':`<div class="fc">${p.cmd.map(i=>`<button class="ti" data-a="sel" data-id="${i.id}" title="Command zone">★ ${esc(SHORT(i))}</button>`).join('')}${groups(C).map(bfCard).join('')}${zones(p).map(z=>`<div class="zf" role="group" aria-label="${z.n}"><small title="${z.n}">${z.s}</small>${groups(z.L).map(bfCard).join('')}</div>`).join('')}<button class="ti" data-a="lands" data-p="${p.i}">${L.length} lands</button>${landOpen(p)?groups(L).map(bfCard).join(''):''}</div>`}</section>`}
function phases(){
  const a=G.players[G.active],T=G.tasks,at=T.findIndex(t=>t.t==='attack'||t.t==='attack2');let k=1;
  if(!a)k=-1;else if(T.some(t=>t.t==='t2'))k=0;else if(G.cb||U.mode?.k==='atk')k=2;else if(!a.ai)k=G.mine?(G.atkd===G.turns?3:1):G.stack.length?1:4;else k=at>=0?1:T[0]?.t==='main'?3:4;
  const me=a&&a.i===HU&&G.mine&&!U.mode&&!G.stack.length&&!G.prompts.length&&!G.over,go={2:me&&k<2&&ME().bf.some(canAtk)&&(G.atkd!==G.turns||G.xc>0)&&['atk','Attack now'],4:me&&['end','End your turn']};
  return`<ol class="ph" aria-label="Phase">${['Draw','Main phase','Combat','Main phase 2','End'].map((n,j)=>`<li${j===k?' class="on" aria-current="step"':''}>${go[j]&&j!==k?`<button data-a="${go[j][0]}" title="${go[j][1]}">${n}</button>`:n}</li>`).join('')}</ol>`}
function pile(z,n){const p=ME(),t=z==='lib'?stat(p,'tp').length?p.lib[0]:null:p[z].at(-1),im=t&&imgOf(ik(t));return`<button class="pile z${z}" data-a="zone" data-p="${HU}" data-z="${z}" aria-label="${n}: ${p[z].length} cards">${im?`<img src="${esc(im.u)}" alt="" data-q="${im.q}" data-k="${esc(ik(t))}">`:''}<b>${p[z].length}</b><span>${n}</span></button>`}
function stats(){
  const p=ME(),cd=cdOf(p),pool=Object.entries(p.pool).filter(x=>x[1]>0),r=(n,v,x='',id='')=>`<div${id?` id="${id}"`:''}><span>${n}</span>${x}<b>${v}</b></div>`;
  if(U.lf!=null&&U.lf!==p.life){U.ld={n:p.life-U.lf+(U.ld&&performance.now()-U.ld.t<2500?U.ld.n:0),t:performance.now()}}U.lf=p.life;
  const ich=G.ich?`<div class="ich">${esc(G.ich)}</div>`:'';
  const d=U.ld&&performance.now()-U.ld.t<4000&&U.ld.n?`<i class="${U.ld.n<0?'bad':'gd'}">${U.ld.n>0?'+':'−'}${Math.abs(U.ld.n)}</i>`:'';
  return`<button class="st" data-a="pl" data-p="${HU}" aria-label="Your stats">${ich}${r('Life',p.life,d,'life')}${r('Mana',avail(p))}${pool.length?r('Pool',pool.reduce((a,x)=>a+x[1],0)):''}${r('Hand',p.hand.length)}${cd?r('Cmdr.<em> damage</em>',cd+'/21'):''}${[['poison','Poison'],['energy','Energy'],['experience','Experience']].map(([k,t])=>p.pm?.[k]?r(t,p.pm[k]+(k==='poison'?'/10':'')):'').join('')}${p.ring?r('Ring',p.ring+'/4'):''}${(p.em||[]).map(i=>`<div title="${esc(descr(card(i)).join(' · '))}"><b>${esc(card(i).n)}</b></div>`).join('')}${G.mon===HU?'<div><b>Monarch</b></div>':''}</button>`}

// ---------- Detail area and main button ----------
const row=(id,k,c,h,t,x='')=>`<div class="sr ${k}" ${id}>${c}<div><b>${h}</b><span>${t}</span>${x}</div></div>`;
const fxLine=(f,it)=>{const t=f.tg!=null&&byId(f.tg);return cap(fxTn(f,it.ai&&it.p!==HU?fnum(f,G.players[it.p],{...it,...it.it}):null))+(t?`: ${card(t).n}${t.c===HU?' (yours)':''}`:f.tf!=null?f.op==='G'?` (${f.tf?G.players[f.tf].name:'yours'})`:`: ${f.tf?G.players[f.tf].name:'you'}`:'')};
function stRow(it,n){const c=card(it.c),p=G.players[it.p],mine=it.p===HU,t=it.ctr!=null&&G.stack.find(s=>s.id===it.ctr),g=G.stack.at(-1)!==it&&goneBy(G.stack.at(-1)),fs=it.fx||c.fx.filter(f=>f.tr==='S'),
  lost=fs.some(f=>f.tg!=null)&&fs.every(f=>f.tg==null||(!byId(f.tg)&&where(f.tg)?.z!=='gy')||g&&g.has(f.tg));
  return{c,p,mine,lost,w:lost?'The target will be gone, the effect fizzles.':t?`Counters ${t.p!==HU?G.players[t.p].name+'’s ':'your '}${card(t.c).n}.`:fs.map(f=>fxLine(f,it)).filter(Boolean).join('. ')||(c.perm?typ(c.t):'See the card for its effect'),d:c.perm&&!it.trig&&it.ctr==null&&!lost?descr(c):null}}
function list(){ // your effects, then the stack
  const p=ME(),T=p.tr,S0=[...G.stack].reverse(),h=[];
  T.slice(0,4).forEach((t,k)=>{const on=k===0,v=tnum(t),run=on&&U.run?.ms,c={...t.src,id:-9-t.id};
    h.push(row(`data-tr="${t.id}"`,on?'on':'',cardEl(c,{a:'noop'}),`${esc(t.n)}${t.k>1?' ×'+t.k:''}`,(t.f.pay?'Pay '+esc(costT(...t.f.pay.split('|')))+': ':'')+esc(cap(fxTn(t.f,tnum(t))||'Effect')),
      (on&&v!==false&&(U.hold||v==null||t.f.op==='nec')?`<label class="nr">Number <input type="number" id="t${t.id}" value="${v??1}" min="0"></label>`:'')+(run?`<i class="pb"><i style="animation-duration:${run}ms;animation-delay:-${Math.round(performance.now()-U.run.t0)}ms${U.hold?';animation-play-state:paused':''}"></i></i>`:'')+
      (on?'':`<span class="row">${B('trf','First',`data-id="${t.id}"`)}${B('trx','Skip',`data-id="${t.id}"`)}</span>`)))});
  if(T.length>4)h.push(`<p class="dim">and ${T.length-4} more effects</p>`);
  S0.slice(0,4).forEach((it,k)=>{const r=stRow(it);h.push(row(`data-st="${it.id}"`,r.mine?'me':hits1(it)?'bd':'',cardEl(it.c,{a:'noop'}),`${T.length+S0.length>1?T.length+k+1+'. ':''}${r.mine?'Your':esc(r.p.name)+':'} ${esc(r.c.n)}`,esc(r.w)))});
  return h.join('')}
const hits1=it=>it.p&&((it.fx||[]).some(f=>hits0(f,it))||it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===HU);
function cinfo(i,o={}){
  const w=where(i.id),c=card(i),on=w?.z==='bf',D=descr(c),own=w&&w.p.i===HU,hand=own&&(w.z==='hand'||w.z==='cmd')&&!c.land;
  return`${manual(c)?manBox(c):''}<div class="ci">${cardEl({...i,id:-5},{a:'noop',bf:on})}<div><h2 lang="en">${esc(c.n)}</h2><span class="dim">${esc(typ(c.t))}</span>${c.cost?`<span>${pips(c.cost)}</span>`:''}${c.cr?`<span>${on?pow(i)+'/'+tou(i):c.p+'/'+c.q}</span>`:''}${on&&w.p.i!==HU?`<span class="dim">belongs to ${esc(w.p.name)}</span>`:''}${on&&ctrs(i).length?`<span>${ctrs(i).map(([k,n])=>esc(ctLang(k,n,c))).join(', ')}</span>`:''}${i.at!=null&&byId(i.at)?`<span>attached to ${esc(card(byId(i.at)).n)}</span>`:''}</div></div>
  ${hand&&o.pay?`<p class="pay">${esc(payText(payFor(i)))}</p>`:''}<div class="ds"><b>${c.land&&!D.length?'land':D.length?'The game does this by itself':'No automatic effect'}</b>${D.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`}
// log: one block per turn, with one section per player
function blocks(L){const R=[];let b=null;for(const l of L){if(l.k==='turn'||!b){const tn=l.k==='turn';b={p:tn?l.p:-1,t:tn?l.s:l.r?`Round ${l.r}`:'Before the first turn',S:[]};R.push(b);if(tn)continue}
    let x=b.S.at(-1);if(!x||x.p!==l.p){x={p:l.p,L:[]};b.S.push(x)}x.L.push(l)}return R}
const pn=p=>p<0?'General':p?G.players[p].name:'You';
const blk=(b,o)=>{const[,rn,wer]=b.t.match(/^(Runde \d+)(?:: (.*))?$/)||[,b.t,''];return`<details class="lb p${b.p}"${o?' open':''}><summary><b>${esc(wer||rn)}</b>${wer?`<span>${esc(rn)}</span>`:''}</summary>${b.S.map(x=>`<div class="ls p${x.p}"><b>${esc(pn(x.p))}</b><div>${x.L.map(l=>`<p class="${bad(l.k)}">${esc(l.s)}</p>`).join('')}</div></div>`).join('')||'<p class="dim">Nothing happened.</p>'}</details>`};
const logs=n=>{const B=blocks(G.log.slice(-Math.max(n,30)));return`<div class="ev" id="ev">${B.slice(-3).map(b=>blk(b,1)).join('')}</div>`};
// what happened since the last click
// combat as a list: per attacker its blockers, damage bars and trample share. v = preview
const wem=k=>k===HU?'you':esc(G.players[k].name);
const kTxt=(r,v,q=1)=>{const tr=r.t,bz=r.b.filter(b=>b.z),S=[...bz.map(b=>`<i style="flex:${b.z}">${b.z}</i>`),tr?`<i class="t" style="flex:${tr}">${tr}</i>`:''].join(''),m=new Map();for(const b of r.b){const k=b.n+(b.tot?'†':''),x=m.get(k)||{n:b.n,z:0,q:0,tot:b.tot};x.z+=b.z;x.q++;m.set(k,x)}
  if(!r.g)return`<span><b class="${r.d===HU?'bad':'gd'}">${q>1?q+'× ':''}${r.p}</b> damage to ${wem(r.d)}</span>`;
  return(tr?`<span class="kb" aria-hidden="true">${S}</span>`:'')+(tr?`<span class="kt">${tr} tramples through to ${wem(r.d)}</span>`:r.b.length?`<span class="dim">nothing gets through</span>`:'')+[...m.values()].map(x=>`<span>${v?'':'blocked by '}<b>${x.q>1?x.q+'× ':''}${esc(x.n)}</b>${v?' blocks':''}: takes ${x.z}${x.tot?', <b class="bad">dies</b>':''}</span>`).join('')+(r.b.length?'':'<span>blocked</span>')+(r.x?`<span>${v?'It takes':'takes in return'} ${r.x}${r.tot?', <b class="bad">dies</b>':''}</span>`:'')};
const kGrp=R=>{const m=new Map();for(const r of R){const k=r.g?r.id:[r.n,r.k,r.d,r.p,r.tot].join('|');m.has(k)?m.get(k).q++:m.set(k,{r,q:1})}return[...m.values()]};
const ksNeu=()=>G.ks&&G.ks.t===G.turns&&!(U.ksd>=G.ks.n)&&!G.cb;
const ksBox=()=>{U.ksv=G.ks.n;const D=new Map();for(const r of G.ks.R){const x=D.get(r.d)||[0,0];x[0]+=r.p;x[1]+=r.t;D.set(r.d,x)}
  return`<div class="kbx"><h2>${G.ks.c!==HU?`Attack by ${esc(G.players[G.ks.c].name)}`:'Your attack'}</h2><p class="big">${[...D].map(([d,[p,t]])=>`<b class="${d===HU&&p?'bad':''}">${p}</b> damage to ${wem(d)}${t?`, including <b class="kt">${t} trample</b>`:''}`).join('<br>')}</p>${kGrp(G.ks.R.filter(r=>r.g||r.p||!G.players[r.d].dead)).map(({r,q})=>`<div class="kr"><b>${q>1?q+'× ':''}${esc(r.n)}</b> <span class="dim">${r.k}</span>${kTxt(r,0)}</div>`).join('')}</div>`};
const ksOff=()=>{if(U.ksv){U.ksd=U.ksv;U.ksv=0}};
const neu=()=>{const K=ksNeu(),B=K?ksBox():'',L=G.log.filter(l=>l.n>(U.seen??G.lc)&&l.k!=='turn'&&!(K&&l.ks)),it=G.stack.at(-1);if(it&&!it.trig&&L.at(-1)?.s.endsWith(`casts ${card(it.c).n}.`))L.pop();return B+(L.length?`<div class="neu"><b>Just happened</b>${L.slice(-9).map(l=>`<p class="${bad(l.k)}">${esc(l.s)}</p>`).join('')}</div>`:'')};
// current step: content of the detail area, main button, side buttons
function step(){
  const me=ME(),P=G.prompts[0],it=G.stack.at(-1),M=U.mode,t=me.tr[0],big=1;
  if(G.over){const o=G.over,s=G.net?G.sts?.[HU]||{ctr:0,rem:0,wipe:0,dmg:0}:G.st;return{big,h:`<h2>${(G.net?o.w===HU:o.win)?'Won':'Lost'} in round ${G.round}</h2><p>${(G.net?o.w===HU:o.win)?'':esc(o.why.charAt(0).toUpperCase()+o.why.slice(1))+'. '}Against you: ${s.ctr} spells countered, ${s.rem} cards removed, ${s.wipe} board wipes, ${s.dmg} damage.</p>`+logs(30),...(G.net?onHost()?{main:['again','Back to the table'],alt:[['setup','Leave the table']]}:{main:['noop',`Waiting for ${esc(ON.room?.seats.find(s=>s.id===ON.room.host)?.name||'the host')} …`],alt:[['setup','Leave the table']]}:{main:['again','Play again'],alt:[['setup','Change decks'],['mHome','Main menu']]})}}
  if(netWatch()){const o=owner(),off=o!=null&&!onlineIds().has(G.net.ids[o]); // online: someone else decides, this browser only shows the table
    return{h:`<h2>${o===HU||NET.wait?'One moment …':o!=null?'Waiting for '+esc(G.players[o].name):esc(G.players[Math.max(0,G.active)].name)+'’s turn'}</h2><p class="dim">${off?'The connection is lost. The seat is kept for a while, then the computer plays on.':NET.wait?'Your action is on its way to the table.':'You can look around the table meanwhile. When it is your turn to decide, the buttons come back by themselves.'}</p>`+logs(12),main:['noop','Waiting …','disabled','n'],alt:[]}}
  if(M?.k==='pk'){const sp=M.sp,n=M.ids.length;return{big,h:`<h2>${sp.max<90?`Choose ${sp.min===sp.max?'':'up to '}${sp.max}`:'Choose any number'}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.n),esc(cap(fxT(M.f))))+(sp.pl?`<div class="row">${(sp.po?foes(ME()):alive()).map(q=>`<button class="b${M.ids.includes('P'+q.i)?' p':''}" data-a="pkp" data-p="${q.i}">${q.i!==HU?esc(q.name):'You'}</button>`).join('')}</div>`:'')+(sp.z==='bf'&&!sp.po?'<p class="dim">Possible targets have a green border.</p>':''),main:['pkok',n?`Confirm (${n})`:'Continue without a choice',n>=sp.min?'':'disabled'],alt:[]}}
  if(M?.k==='mo'&&M.spr){const i=where(M.i).c,q=M.ids.length?payFor(i,null,0,{md:[...M.ids].sort()}):null;return{big,h:`<h2>${M.spr.t?'Choose a tier':'Choose one or more modes'}</h2>`+row('','on',cardEl({...i,id:-9},{a:'noop'}),esc(M.t.n),q?`Costs ${q.n} mana in total.`:'Each mode costs extra.')+`<div class="opt">${M.t.opts.map((o,k)=>{const F=o[0],z=payFor(i,null,0,{md:M.spr.t||M.ids.includes(k)?[k]:[...M.ids,k].sort()}),dead=ask({...M.t,f:{...F,m:0},opts:null})==='-';return`<button class="b${M.ids.includes(k)?' p':''}" data-a="mopt" data-n="${k}"${dead||!z.ok?' disabled':''}>+${M.spr.L[k].cmc} mana: ${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':!z.ok?' (too expensive)':''}</button>`}).join('')}</div>`,main:M.mx>1?['mook',q?`Cast for ${q.n} mana`:'Cast',q?.ok?'':'disabled']:['cancel','Cancel','','n'],alt:M.mx>1?[['cancel','Cancel','']]:[]}}
  if(M?.k==='mo'&&M.t.pw){const W=M.t.pw,sm=M.ids.reduce((a,j)=>a+W[j+1],0);return{big,h:`<h2>Distribute up to ${W[0]} pawprints</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.t.n),`Distributed: ${sm} of ${W[0]}. You can choose the same mode more than once.`)+`<div class="opt">${M.t.opts.map((o,k)=>{const n=M.ids.filter(j=>j===k).length,dead=ask({...M.t,f:o[0],opts:null})==='-',zu=sm+W[k+1]>W[0];return`<button class="b${n?' p':''}" data-a="mopt" data-n="${k}"${dead||zu?' disabled':''}>${n?n+'× ':''}${W[k+1]} pawprint${W[k+1]>1?'s':''}: ${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':''}</button>`}).join('')}</div>`,main:['mook',`Confirm (${sm}/${W[0]})`,sm?'':'disabled'],alt:[['mozr','Clear',sm?'':'disabled'],['trx','None of these',`data-id="${M.t.id}"`]]}}
  if(M?.k==='mo'){const mx=M.mx;return{big,h:`<h2>${mx>1?(mx>=M.t.opts.length?'Choose one or more':'Choose '+mx):'Choose one'}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.t.n),'')+`<div class="opt">${M.t.opts.map((o,k)=>{const F=o[0],dead=!['pa','pl','U','R'].includes(F.op)&&ask({...M.t,f:F,opts:null})==='-';return`<button class="b${M.ids.includes(k)?' p':''}" data-a="mopt" data-n="${k}"${dead?' disabled':''}>${esc(cdT(F))}${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':''}</button>`}).join('')}</div>`,main:mx>1?['mook',`Confirm (${M.ids.length})`,M.ids.length?'':'disabled']:['trx','None of these',`data-id="${M.t.id}"`,'n'],alt:mx>1?[['trx','None of these',`data-id="${M.t.id}"`]]:[]}}
  if(M?.k==='tgt')return{big,h:`<h2>${M.st==='me'?(M.f.op==='mc'?'From which card?':'Choose your creature'):'Choose a target'}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.n),esc(cap(fxT(M.f))),tnum(M.t)!==false?`<label class="nr">Number <input type="number" id="t${M.t.id}" value="${tnum(M.t)??1}" min="0"></label>`:'')+(isPl(M.f)||((M.f.op==='K'||M.f.op==='pvn')&&M.f.a[0].includes('f'))?`<div class="row">${alive().filter(q=>q.i===HU||!pHx(q)).map(q=>B('tp',q.i!==HU?esc(q.name):'You',`data-p="${q.i}"`)).join('')}</div>`:`<p class="dim">Possible targets have a green border.</p>`),main:['cancel',M.f.op==='k'&&M.f.a[2]==='!'?'Sacrifice instead':'Continue without target','','n'],alt:[]};
  if(M?.k==='cost')return{big,h:`<h2>${M.z==='bf'?`${{T:'Tap',R:'Return to hand:'}[M.ty]||'Sacrifice'} ${M.n}× ${esc(flT(M.flt==='Permanent'?'':M.flt)||'permanent')}`:M.z==='gy'?`Exile ${M.n} from the graveyard`:`Discard ${M.n}× ${esc(flT(M.flt)||'card')}`}</h2><p>${esc(M.txt)}</p>`,main:['costok',`Pay (${M.ids.length}/${M.n})`,M.ids.length===M.n?'':'disabled'],alt:[['cancel','Cancel']]};
  if(M?.k==='atk'){const n=Object.keys(M.atk).length;return{big,h:`<h2>Who attacks?</h2><p>Click your creatures. They attack <b>${esc(G.players[U.def].name)}</b>.</p><p class="dim">For a different target, click that opponent first.</p>`,main:['atkgo',n?`Attack with ${n}`:'Attack',n?'':'disabled','r'],alt:[['atkall','All'],['cancel','Cancel']]}}
  if(P?.t==='mull'){const l=me.hand.filter(i=>card(i).land).length,fr=G.opts.mull==='free';return{big,h:`<h2>Opening hand with ${l} ${l===1?'land':'lands'}</h2><p>${esc(G.start!==HU?G.players[G.start].name+' starts.':'You start.')}</p><p class="dim">${fr?`Mulligans are free, you always get 7 new cards.${me.mull?` So far ${me.mull}.`:''}`:me.mull?`Mulligan ${me.mull}${me.mull>1?`. If you keep, ${me.mull===2?'1 card goes':(me.mull-1)+' cards go'} to the bottom of the library.`:', still free.'}`:'The first mulligan is free.'}</p>`,main:['keep','Keep'],alt:[['mull','Mulligan']]}}
  if(t&&U.wait==='ask'&&U.ask==='fof'){const T=me.lib.slice(0,+t.f.a[0]||5).sort((x,y)=>hv(me,y)-hv(me,x)),q=L=>`<div class="pl5">${L.map(i=>cardEl(i,{a:'noop'})).join('')}</div>`;return{big,h:`<h2>${esc(t.n)}: Which pile do you take?</h2><p class="dim">An opponent split the top cards like this. The other pile goes to the graveyard.</p>`+q(T.slice(0,1))+B('fof','Take this card','data-n="0"')+q(T.slice(1))+B('fof',`Take these ${T.length-1}`,'data-n="1"'),main:['fof',`Take ${T.length-1} cards`,'data-n="1"'],alt:[]}}
  if(t&&U.wait==='step')return{big,h:`<h2>${me.tr.length>1?me.tr.length+' effects waiting':'Your effect'}</h2>`+neu()+list(),main:['go','Do it'],alt:[['trx','Skip',`data-id="${t.id}"`]]};
  if(t&&U.wait==='ask'&&U.ask==='man'){const c=card(t.src);return{big,h:`<h2>You do this by hand</h2>`+(t.f.a[0]?`<div class="man"><b>${esc(trT(t.f))||'Effect:'}</b><span>“${esc(qt(t.f.a))}”</span></div>`:manBox(c))+`<div class="ci">${cardEl({...t.src,id:-5},{a:'noop'})}<div><h2 lang="en">${esc(t.n)}</h2><span class="dim">${esc(typ(c.t))}</span></div></div>`+neu(),main:['tr','Done',`data-id="${t.id}"`],alt:[['mute','Stop reporting this',`data-id="${t.id}"`]]}}
  if(t&&U.wait==='ask'){const k=U.ask,b={pay:['tr',t.f.pay==='|'?'Yes':t.f.pay?.[0]==='^'?'Choose targets':'Pay'],srch:['tr','Search for a card'],look:['tr','Look'],man:['tr','Done'],num:['tr','Do it']}[k]||['tr','Continue'];return{big,h:`<h2>${k==='man'?'You do this by hand':k==='pay'?'Do you want to?':'Your decision'}</h2>`+neu()+list(),main:[b[0],b[1],`data-id="${t.id}"`],alt:[k==='man'?['mute','Stop reporting this',`data-id="${t.id}"`]:['trx',k==='pay'?t.f.pay==='|'?'No':'Don’t pay':'Skip',`data-id="${t.id}"`]]}}
  if(t&&U.run){const n=me.tr.length;return{big,h:`<h2>${n>1?n+' effects one after another':'Effect'}</h2>`+list(),main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[['trx','Skip',`data-id="${t.id}"`]]:[['hold','Stop']]}}
  if(P?.t==='tax')return{big,h:`<h2>${esc(P.s)}</h2>`+neu()+`<p>${esc(G.players[P.p].name)}: ${esc(cap(fxT(P.f)))}, unless you pay ${P.n} mana.</p>`,main:['taxno','Don’t pay','','n'],alt:[['taxyes',`Pay ${P.n} mana`,planPay(me,{g:P.n,pips:[],x:0})?'':'disabled']]};
  if(P?.t==='dgs')return{big,h:'<h2>Venture into the dungeon</h2><p>Choose a dungeon.</p>',main:['dg0',DGN.lmp.n],alt:[['dg1',DGN.mad.n],['dg2',DGN.tomb.n]]};
  if(P?.t==='dgr')return{big,h:`<h2>${esc(DGN[P.d].n)}</h2><p>Choose the next room.</p>`,main:['dg0',esc(DGN[P.d].R[P.o[0]][0]+': '+DGN[P.d].R[P.o[0]][1].map(x=>fxT(parseFx('dg:'+x))).join(', '))],alt:P.o.slice(1).map((r,k)=>['dg'+(k+1),esc(DGN[P.d].R[r][0]+': '+DGN[P.d].R[r][1].map(x=>fxT(parseFx('dg:'+x))).join(', '))])};
  if(P?.t==='vote')return{big,h:`<h2>${esc(P.s)}: your vote</h2><p>${P.L.length?'Votes so far: '+esc(P.L.join(', '))+'.':'You vote first.'}${P.k>1?` You have ${P.k} votes.`:''}</p>`,main:['vta',esc(cap(P.l[0]))],alt:[['vtb',esc(cap(P.l[1]))]]};
  if(P?.t==='w2')return{big,h:`<h2>${esc(P.s)}: Which do you prefer?</h2>`+neu()+`<p>${esc(G.players[P.p].name)} lets you choose.</p>`,main:['w2a',esc(P.l[0])],alt:[['w2b',esc(P.l[1])]]};
  if(P?.t==='shock')return{big,h:`<h2>${esc(P.s)}</h2><p>Pay ${P.n} life so the land enters untapped.</p>`,main:['dueno','Leave it tapped','','n'],alt:[['shyes',`Pay ${P.n} life`]]};
  if(P?.t==='due'){const pl=planPay(me,P.c);return{big,h:`<h2>${esc(P.w)}: ${esc(P.s)}</h2><p>Pay ${P.c.cmc} mana, otherwise the card is sacrificed.</p>`,main:['dueyes',`Pay ${P.c.cmc} mana`,pl?'':'disabled'],alt:[['dueno','Sacrifice']]}}
  if(P?.t==='bra')return{big,h:`<h2>${esc(P.s)}</h2><p>Sacrifice a card that shares a type (green border), otherwise you lose 2 life and ${esc(G.players[P.p].name)} draws a card.</p>`,main:['braok',U.picks.length?'Sacrifice':'Don’t sacrifice']  ,alt:[]};
  if(P&&P.t!=='block')return{big,h:`<h2>${P.t==='disc'?`Discard ${P.n} card${P.n>1?'s':''}`:P.t==='sac'?`Sacrifice ${P.n}`:P.t==='keep'?(P.n>1?`You keep ${P.n}, the rest is sacrificed`:'You keep one'):P.t==='top'?`Put ${P.n} on top of the library`:`Put ${P.n} on the bottom of the library`}</h2><p>${P.s?esc(P.s)+'. ':''}Click the cards ${P.t==='sac'||P.t==='keep'?'on your battlefield':'in your hand'}.${P.t==='top'?' The last one you click ends up on top.':''}</p>`,main:['picked',`Confirm (${U.picks.length}/${P.n})`,U.picks.length===P.n||P.bl&&U.picks.length===1&&(typeof P.bl==='string'?fit(where(U.picks[0]).c,P.bl,ME()):card(where(U.picks[0]).c).t.startsWith('Basic'))?'':'disabled'],alt:P.t==='sac'?[['skip','Prevented']]:[]};
  if(P){const V=kampfV().filter(r=>r.d===HU),sp=V.reduce((s,r)=>s+r.p,0),st=V.reduce((s,r)=>s+r.t,0),m=new Map();for(const r of V){const a=byId(r.id),k=(G.cb.bl[r.id]||[]).length?r.id:stackKey(a)+r.p;m.has(k)?m.get(k).q++:m.set(k,{r,a,q:1})}
    return{big,h:`<h2>${esc(G.players[G.cb.p].name)} attacks you</h2><p>${U.blk?`Which attacker does ${esc(SHORT(byId(U.blk)))} block?`:'To block, click your creature first, then the attacker.'+(me.hand.some(respond)?' You can respond first with the cards that have a green border.':'')}</p><div class="bls">${[...m.values()].map(({r,a,q})=>{const K=[...new Set(card(a).kw+anthems(a).k)].filter(k=>'FTD1M2LI'.includes(k)).map(k=>KN[k]).join(', '),L=G.cb.bl[a.id]||[];return`<div class="bl">${cardEl(a,{bf:1,a:'blk',atk:1,q})}<div class="kr"><b>${esc(SHORT(a))}</b> <span class="dim">${r.k}${K?', '+K:''}</span>${L.length&&!r.g?`<span class="bad">${esc(SHORT(byId(L[0])))} alone isn’t enough, this takes two blockers</span>`:''}${kTxt(r,1,q)}</div></div>`}).join('')}</div>`,main:['blkgo',sp?`Take ${sp} damage${st?`<small>including ${st} trample</small>`:''}`:'Resolve combat','','r'],alt:[Object.keys(G.cb.bl).length?['blkno','Undo blocks']:['fog','Prevented']]}}
  if(it){const r=stRow(it),wait=U.wait==='stack',one=G.stack.length===1,can=wait&&me.hand.some(h=>respond(h));
    const stp=U.wait==='step',h=(stp||wait?neu():'')+(one?`<div class="ci one ${r.mine?'me':hits1(it)?'bd':''}" data-st="${it.id}">${cardEl(it.c,{a:'noop'})}<div><span class="dim">${r.mine?'You cast':esc(r.p.name)+(it.trig?' triggers':wait?' responds':' casts')}</span><h2 lang="en">${esc(r.c.n)}</h2></div></div>${r.d?.length?`<div class="ds">${r.d.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:`<p class="big">${esc(r.w)}</p>`}${manual(r.c)&&!it.trig?manBox(r.c,r.mine?0:0):''}${wait?`<p class="dim">${can?'You can respond with the cards that have a green border.':'You have no suitable response in hand right now.'}</p>`:''}`:`<h2>Order</h2>`+list());if(stp)return{big,h,main:['go','Continue'],alt:[['fast','Skip ahead']]};
    if(!wait)return{big,h,main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[]:[['hold','Stop']]};
    return{big,h,main:['ok',it.p===HU?'Resolve':'Allow'],alt:it.p===HU?[]:[...(it.un?[['payun',`Pay ${it.un} mana`,planPay(me,{g:it.un,pips:[],x:0})?'':'disabled']]:[]),['deny','Counter it']]}}
  const sel=U.sel!=null&&where(U.sel);
  if(U.wait==='step')return{big,h:(sel?cinfo(sel.c,{pay:1}):(ksNeu()?'':`<h2>${G.cb?esc(G.cb.p!==HU?G.players[G.cb.p].name:'You')+(G.cb.p!==HU?' attacks':' attack'):G.active!==HU?G.tasks[0]?.t==='ei'&&!G.stack.length?'End of '+esc(G.players[G.active].name)+'’s turn':esc(G.players[G.active].name)+'’s turn':'Your turn'}</h2>`)+(G.active!==HU&&me.hand.some(respond)?'<p class="dim">You can respond now with the cards that have a green border.</p>':'')+neu()),main:['go','Continue'],alt:[['fast','Skip ahead']]};
  if(!sel&&ksNeu()&&(G.mine||G.lc-G.ks.n<5)){const can=me.bf.some(canAtk)&&(G.atkd!==G.turns||G.xc>0),hh=ksBox()+(innerWidth>=900?logs(14):'');return G.mine?{big,h:hh,main:['end','End turn'],alt:[['atk','Attack',can?'':'disabled']]}:{big,h:hh,main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[]:[['hold','Stop']]}}
  const idle=sel?cinfo(sel.c,{pay:1}):`<h2>${G.mine?'Your turn':esc(G.players[G.active]?.name||'')+'’s turn'}</h2>`+logs(14);
  if(G.mine){const can=me.bf.some(canAtk)&&(G.atkd!==G.turns||G.xc>0);return{h:idle,main:['end','End turn'],alt:[['atk','Attack',can?'':'disabled']]}}
  return{h:idle,main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[]:[['hold','Stop']]};
}
// can the card be cast as a response now?
const altJ=i=>altOf(card(i),ME(),i).findIndex((f,n)=>payFor(i,null,0,{aw:n}).ok),kann=i=>!!canCast(ME(),i)||altJ(i)>=0;
const respond=i=>{const c=card(i),t=G.stack.at(-1);if(!(c.inst||c.kw.includes('f')||stat(ME(),'fls').some(({f})=>fit(i,f.a[0],ME()))))return false;if(K(c,'C','S').length&&!(t&&t.p!==HU&&!t.trig))return false;return kann(i)};
const pickOk=(i,P)=>i.id!==P.no&&matches(i,P.t==='bra'?P.ty:P.ts)&&(!P.flt||fit(i,P.flt,ME()));
function mine(){
  const p=ME();if(!p.bf.length)return'<p class="dim">Your battlefield is still empty. Drag a land or a spell from your hand here.</p>';
  const C=p.bf.filter(i=>card(i).cr),L=p.bf.filter(i=>card(i).land&&!card(i).cr),Z=[...(L.length?[{k:'l',n:'lands',s:'lands',L}]:[]),...zones(p)];
  return`<div class="r1">${groups(C).map(bfCard).join('')}</div><div class="r2">${Z.map(z=>`<section class="zn z-${z.k}"><h3 title="${z.n}"><b>${z.n}</b><i>${z.s}</i></h3><div>${groups(z.L).map(bfCard).join('')}</div></section>`).join('')}</div>`}
const hOk=i=>{const f=U.mode.f,p=ME();return f.op==='pa'?fit(i,f.a[1],p)&&card(i).perm:f.op==='pl'&&card(i).land&&fit(i,f.a[1],p)};
function hand(){
  const p=ME(),P=G.prompts[0],ph=P&&['disc','bottom','top'].includes(P.t),t=U.mode?.k==='tgt',cst=U.mode?.k==='cost'&&U.mode.z==='hand';
  return PLUS.sortH(p.hand).map(i=>cardEl(i,{pk:U.picks.includes(i.id)?(['top','bottom'].includes(P?.t)&&P.n>1?U.picks.indexOf(i.id)+1:true):!!(cst&&U.mode.ids.includes(i.id)),ok:t?hOk(i):cst?i.id!==U.mode.self&&(!U.mode.flt||fit(i,U.mode.flt,p)):ph?1:P&&P.t!=='block'||U.mode?0:U.wait==='stack'||U.wait==='step'||P?respond(i):G.mine&&!p.tr.length&&(card(i).land?p.land<landMax(p):!K(card(i),'C','S').length&&kann(i))})).join('')+xpL(p).filter(i=>!(i.xp?.ex&&where(i.id)?.z==='gy'&&0)).map(i=>`<span class="xpk">${cardEl(i,{ok:t||cst||ph||P&&P.t!=='block'||U.mode?0:U.wait==='stack'||U.wait==='step'||P?respond(i):G.mine&&!p.tr.length&&(card(i).land?p.land<landMax(p):!K(card(i),'C','S').length&&kann(i))})}<small>${where(i.id)?.z==='gy'?'Graveyard':'Exile'}</small></span>`).join('')||'<p class="dim">No cards in hand.</p>'}

// ---------- Actions on the card ----------
function pop(){
  if(U.pl!=null){const q=G.players[U.pl],me=!q.ai;return`<h3>${me?'Your stats':esc(q.name)}</h3><div class="row">${[-5,-1,1,5].map(n=>B('life',(n>0?'+':'−')+Math.abs(n),`data-n="${n}" aria-label="${n} life"`)).join('')}<span class="dim">life</span></div><div class="row">${['poison','energy','experience'].map(k=>`<span class="row">${({poison:'Poison',energy:'Energy',experience:'Experience'})[k]} ${q.pm?.[k]||0} ${B('pm','+1',`data-k="${k}" data-n="1"`)}${q.pm?.[k]?B('pm','−1',`data-k="${k}" data-n="-1"`):''}</span>`).join('')}</div>${me?`<div class="row"><b>Mana pool</b></div><div class="mp">${[...new Set(['W','U','B','R','G','C',...Object.keys(q.pool).filter(k=>q.pool[k]>0)])].map(k=>{const n=q.pool[k]||0,t=k.length>1?'color of choice':k;return`<span>${B('pool','−',`data-k="${k}" data-n="-1" aria-label="decrease ${t} in the pool by 1"${n?'':' disabled'}`)}<span class="mz">${k.length>1?`<small>${pips(k)}</small>`:pips(k)}<b>${n}</b></span>${B('pool','+',`data-k="${k}" data-n="1" aria-label="increase ${t} in the pool by 1"`)}</span>`}).join('')}</div>${Object.values(q.pool).some(n=>n>0)?`<div class="row">${B('pool','Empty pool','data-k="*"')}</div>`:''}`:`<div class="row">${B('zone','Graveyard '+q.gy.length,`data-p="${q.i}" data-z="gy"`)+B('zone','Exile '+q.ex.length,`data-p="${q.i}" data-z="ex"`)}</div><details><summary>More …</summary><div class="row">${B('zone','Reveal hand',`data-p="${q.i}" data-z="hand"`)+B('mill','Mills 1')+B('odisc','Discards 1')+B('odraw','Draws 1')}</div></details>`}`}
  if(U.more){const T=U.tl??=[...new Map(TOK.filter(c=>c.cr||/Treasure|Clue|Food|Blood/.test(c.n)).map((c)=>[c.n+(c.p?` ${c.p}/${c.q}`:'')+(c.kw?' '+[...c.kw].map(k=>KN[k]).filter(Boolean).join(', '):''),TOK.indexOf(c)])).entries()];
    return`<h3>Menu</h3><div class="row">${B('showlog','Log')}${G.net?B('setup','Leave the table'):B('mHome','Main menu')}${B('pHelp','Shortcuts <kbd>?</kbd>')}${document.fullscreenEnabled?B('pFull',document.fullscreenElement?'Leave full screen':'Full screen'):''}${G.over||ME().dead?'':B('pConc',U.cc?'Really concede?':'Concede')}</div><label>Advance effects<select id="tempo" data-c="opt">${TEMPO.map(([v,t])=>`<option value="${v}"${S.tempo===v?' selected':''}>${t}</option>`).join('')}</select></label><label>Appearance<select id="theme" data-c="opt">${THEMES.map(([v,t])=>`<option value="${v}"${S.theme===v?' selected':''}>${t}</option>`).join('')}</select></label><label>Hand order<select id="hsort" data-c="opt">${PLUS.HSORT.map(([v,t])=>`<option value="${v}"${(S.hsort||'')===v?' selected':''}>${t}</option>`).join('')}</select></label>
    <details${U.mo?' open':''}><summary>Intervene by hand</summary><div class="row">${B('draw1','Draw a card')}${B('scry','Look at top cards')}${B('mymill','Mill 1')}${B('shuf','Shuffle')}${B('die','Roll a d20')}${B('untapall','Untap all')}</div><label>Create token<input id="tokn" list="tokl" placeholder="e.g. Zombie 2/2"></label><datalist id="tokl">${T.map(x=>`<option value="${esc(x[0])}">`).join('')}</datalist><div class="row"><input type="number" id="tokq" value="1" min="1" max="40" aria-label="Number">${B('tok','Create')}</div></details><p class="ver">/*VERSION*/</p>`}
  const w=U.sel!=null&&!U.mode&&where(U.sel);if(!w||G.over||G.prompts[0]?.t==='mull')return'';
  const i=w.c,c=card(i),p=ME(),own=w.p.i===HU,id=`data-id="${i.id}"`,top=G.stack.at(-1),m=[],x=[];let note='';
  const cyc=()=>{if(w.z==='hand')for(const f of c.fx.filter(f=>f.tr[0]==='y'&&f.tr.length>1))m.push(B('cycle',esc(trT(f)+fxT(f)),`${id} data-tr="${esc(f.tr)}"${planPay(p,parseCost(f.tr.slice(1).split('|')[0]))?'':' disabled'}`))};
  const castB=()=>{
    if(c.land){if(!G.mine)x.push(B('put','Put onto the battlefield',id));else{const sh=c.fx.find(f=>f.op==='t'&&f.a[0][0]==='$');if(sh)m.push(B('land',`Untapped (${sh.a[0].slice(1)||2} life)`,id+' data-pay="1"',1),B('land','Tapped',id));else m.push(B('land',p.land>=landMax(p)?'Play another land':'Play land',id,1))}return cyc()}
    const q=payFor(i),cx=c.c.x,ct=K(c,'C','S').length,ctr=ct&&top&&top.p!==HU&&!top.trig,al=c.fx.find(f=>f.op==='al');
    if(ct&&!ctr)note='There is nothing to counter right now.';
    else{m.push(B('cast',(ctr?`Counter ${esc(SHORT(top.c))}`:'Cast')+(q.free?' (free)':` for ${q.n}${q.ab?'+':''} mana`),id+(q.ok?'':' disabled'),1));if(!q.ok)note=payText(q)}
    {const kk=kickOf(c);if(kk&&!ct)for(let n=1;n<=('ms'.includes(kk.a[1]||'-')?5:1);n++){const z=payFor(i,null,0,{kick:n});if(n>1&&!z.ok)break;m.push(B('cast',`${kk.a[1]==='s'?`Strive, ${n+1} targets`:kk.a[1]==='m'?'kicked '+n+'×':c.n==='Tooth and Nail'?'With entwine':kk.a[1]==='g'?'With gift':kk.a[1]==='f'?'Both halves (fuse)':kk.a[1]==='o'?'With offspring':'With kicker'}, ${z.n} mana`,`${id} data-kick="${n}"${z.ok?'':' disabled'}`))}
      const L=addL(c);if(L&&L.length>1){m.length=0;L.forEach((x,n)=>{const z=payFor(i,null,0,{ac:n});m.push(B('cast',`${z.n} mana and ${costT('',c.fx.find(f=>f.op==='ac').a[0].split('/|')[n].replace(/^\|/,''))}`,`${id} data-ac="${n}"${z.ok?'':' disabled'}`,1))})}
      if(!ct||ctr)altOf(c,p,i).forEach((f,n)=>{const z=payFor(i,null,0,{aw:n});m.push(B('cast',(f.a[1]==='fd'?'Face down (2/2): ':f.a[1]==='dash'?'Dash (haste, back to hand at end of turn): ':f.a[1]==='ev'?'Evoke: ':f.a[1]==='warp'?'Warp (until end of turn): ':f.a[1]==='off'?'Offering: ':f.a[1]?`As ${f.a[1]}: `:'Instead: ')+costT(...f.a[0].split('|')),`${id} data-aw="${n}"${z.ok?'':' disabled'}`))})}
    if(cx||q.lx)m.unshift(`<label class="row">X${q.lx?' (life)':''} <input type="number" id="xv" data-c="xv" value="${q.x}" min="0"></label>`);
    if(al)m.push(B('altl',`For ${al.a[0]} life`,`${id} data-n="${al.a[0]}"`));
    if(w.z==='hand'&&c.cr&&costHit(c,SEA)&&p.bf.some(s=>card(s).fx.some(f=>f.op==='E'&&f.tr==='N')))m.push(B('emerge','With emerge',id));
    for(const a of new Set(c.fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1)))){const z=payFor(i,a);m.push(B('cast',`Overload, ${z.n} mana`,`${id} data-alt="${esc(a)}"${z.ok?'':' disabled'}`))}
    x.push(B('free','Cast without mana',id),`<span class="row">Cost ${B('adj','−1','data-n="-1" aria-label="1 less"')}${B('adj','+1','data-n="1" aria-label="1 more"')}</span>`);cyc()};
  const mkS=()=>{const h=ctrs(i).map(x=>x[0]).filter(k=>k!=='lo'&&!/[A-Z][a-z]/.test(k)),k0=U.mk||h[0]||(c.loy!=null?'loy':'p1');x.push(`<span class="row mk"><label>Counter <select id="mk" data-c="mk">${[...new Set([...(c.loy!=null?['loy']:[]),...MKL,...h])].map(k=>`<option value="${esc(k)}"${k===k0?' selected':''}>${esc(k==='qc'?qnm(c):CL[k]&&k!=='stun'?CL[k]:ctN(k))}</option>`).join('')}</select></label>${B('ctr','+1',id+' data-n="1" aria-label="Add counter"')}${B('ctr','−1',id+' data-n="-1" aria-label="Remove counter"')}</span>`)};
  const mv=L=>{for(const[z,t]of L)x.push(B('mv',t,`${id} data-z="${z}"`))};
  if(U.dlg?.sv)return`<div class="row">${U.dlg.sv==='v'?B('mv','To graveyard',id+' data-z="gy"',1):B('mv','To bottom of library',id+' data-z="lib"',1)}${B('mv','To top',id+' data-z="top"')}</div>`;
  const XP=w.z!=='bf'&&w.z!=='hand'&&xpL(p).some(x=>x.id===i.id);if(XP&&!U.dlg){if(stat(p,'wsp').some(({s})=>s.wst!==G.turns)&&w.z==='ex'&&!c.land)m.push(B('wsp','Free (Warped Space)',id,1));castB();if(c.back?.land)m.push(B('landb','As land '+esc(c.back.n),id));mv(w.p.i===HU?[['gy','To graveyard'],['hand','To hand']]:[])}
  else if(own&&w.z==='bf'){
    const AB=abils(i);if(AB.some(f=>/^[aq][^|]*X/.test(f.tr)))m.push(`<label class="row">X <input type="number" id="xv" data-c="xv" value="${U.x??Math.max(0,...AB.filter(f=>/^[aq][^|]*X/.test(f.tr)).map(f=>abil(p,i,f)?.x||0))}" min="0"></label>`);for(const f of AB.filter((f,k)=>AB.findIndex(g=>g.tr===f.tr)===k))m.push(B('abil',esc(trT(f)+AB.filter(g=>g.tr===f.tr).map(g=>cdT(g)+fxT(g)).join(', ')),`${id} data-tr="${esc(f.tr)}"${abil(p,i,f,{x:U.x??undefined})?'':' disabled'}`,1));
    const SQ=sources(p),sq=SQ.find(s=>s.i===i);if(sq?.fee&&!i.tap){m.push(B('tap',`Pay ${sq.fee} mana, tap: ${sq.n}× ${pips(sq.c.length>4?'C':sq.c)}`,id+(feePlan(p,sq,SQ)?'':' disabled'),1));if(sq.pl)m.push(B('tap',`Just tap: ${sq.pn}× ${pips(sq.pl)}`,id+' data-pl="1"'))}
    const mn=c.mana||!!sq;if(!sq?.fee||i.tap)(mn||!AB.length?m:x).push(B('tap',i.tap?'Untap':mn&&sq?'Tap for mana':'Tap',id,mn&&!AB.length));
    mv([['sac','Sacrifice'],['gy','Destroyed'],['ex','Exile'],['hand','To hand'],['top','To top of library']]);
    mkS();x.push(B('tmp','+1/+1 until end of turn',id),B('cpy','Copy as token',id));if(c.back||c.front)x.push(B('flip','Transform',id));if(c.mana?.n&&!/^\d+$/.test(c.mana.n))x.push(B('pl','Mana by hand',`data-p="${HU}"`))}
  else if(own&&(w.z==='hand'||w.z==='cmd')){castB();
    if(c.back&&(c.mode==='Mod'||c.mode==='Adv'||c.mode==='Spl'||c.back.land)){if(c.back.land)m.push(B('landb','As land '+esc(c.back.n),id));else{const q=payFor(i,null,1);m.push(B('castb',`${esc(c.back.n)} for ${q.n} mana`,id+(q.ok?'':' disabled')))}}
    if(w.z==='hand')mv([['gy','Discard'],['ex','Exile'],['top','To top of library'],['lib','To bottom of library']]);else x.push(B('mvf','To graveyard',id));x.push(B('put','Straight onto the battlefield',id))}
  else if(own&&w.z==='ex'&&(i.im===G.turns||i.adv)||own&&w.z==='lib'&&w.i===0&&topOk(p,i)&&!U.dlg){castB();mv([['gy','To graveyard'],['hand','To hand']])}
  else if(own){const g=w.z==='gy'&&gyInfo(p,i);if(w.z==='gy'){if(gyLand(p,i)&&G.mine)m.push(B('land','Play from graveyard',id+(p.land<landMax(p)?'':' disabled'),1));if(i.gc&&!c.land)castB();const AB=gyAb(i);for(const f of AB.filter((f,k)=>AB.findIndex(g=>g.tr===f.tr)===k))m.push(B('abil',esc(trT(f)+AB.filter(g=>g.tr===f.tr).map(fxT).join(', ')),`${id} data-tr="${esc(f.tr)}"${abil(p,i,f,{x:U.x??undefined})?'':' disabled'}`,1))}if(g)m.push(B('gyc',(({Fl:'Flashback',Ha:'Harmonize',Un:'Unearth',Em:'Embalm',Et:'Eternalize',Es:'Escape',Js:'Jump-start',Di:'Disturb'})[g.k]||'Cast from graveyard')+(g.cost?' ('+esc(costT(...g.cost.split('|')))+')':''),id+(gyCast(p,i)?'':' disabled'),1));
    m.push(B('put','Put onto the battlefield',id),B('mv','To hand',id+' data-z="hand"'));const m0=m.length;if(!(w.z==='gy'&&i.gc))castB();x.unshift(...m.splice(m0));mv([['gy','To graveyard'],['ex','Exile'],['top','To top of library'],['lib','To bottom of library']].filter(a=>a[0]!==w.z))}
  else if(w.z==='bf'){mv([['gy','Destroy'],['ex','Exile'],['hand','To hand'],['lib','Into library']]);mkS();x.push(B('dmg','1 damage',id+' data-n="1"'),B('dmg','3 damage',id+' data-n="3"'),B('tap',i.tap?'Untap':'Tap',id),B('steal','Take control',id));note=`Belongs to ${w.p.name}.`}
  else if(w.z!=='cmd'){if(w.z==='gy'||w.z==='ex')x.push(B('reap','Onto the battlefield under your control',id),B('mv','Exile',id+' data-z="ex"'));if(w.z==='hand')x.push(B('mv','Make them discard',id+' data-z="gy"'))}
  const sf=i.t==null&&!i.cu?`<a href="https://scryfall.com/search?q=${encodeURIComponent('!"'+c.n+'"')}" target="_blank" rel="noopener">Card on Scryfall</a>`:'';
  return`${note?`<span class="dim">${esc(note)}</span>`:''}<div class="row">${m.join('')}${U.mo?'':B('mo','More …')}</div>${U.mo?`<div class="row xs">${x.join('')}${sf}</div>`:''}`;
}
function place(){ // place the actions right above the card
  const e=$('#pop');if(!e)return;const a=U.more?$('#menu'):U.pl!=null?(U.pl!==HU?pq(`.foe[data-pl="${U.pl}"]`):$('#life')):pq(`${U.dlg?'.dlg':'.game'} [data-a=sel][data-id="${U.sel}"]`);if(!a){e.style.visibility='hidden';return}
  const r=a.getBoundingClientRect(),w=e.offsetWidth,h=e.offsetHeight;let x=U.more?r.right-w:r.left-4,y=r.top-h-8;if(y<6){y=r.bottom+8;if(y+h>innerHeight-6)y=Math.max(6,innerHeight-h-6)}
  e.style.left=Math.max(6,Math.min(innerWidth-w-6,x))+'px';e.style.top=y+'px'}
function fitAll(){ // shrink cards until everything fits
  const fitE=(e,v,a,b,s)=>{for(let w=a;;w-=s){e.style.setProperty(v,w+(v==='--w0'?'px':''));if(w<=b||(e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1))break}};
  const sm=innerWidth<900||innerHeight<760;for(const e of document.querySelectorAll('.foe .fc'))if(e.offsetParent)fitE(e,'--w0',sm?58:64,36,4);
  const f=$('.fld');if(f){const m=innerWidth<900?.82:innerHeight<800?.92:1.05;const go=()=>{f.style.setProperty('--s',m);fitE(f,'--z',1,.82,.06);fitE(f,'--s',m,.5,.04);return parseFloat(f.style.getPropertyValue('--s'))};if(go()<m-.01){f.classList.add('eng');go()}} // shrink the side areas first, then the creatures
  const h=$('.hand');if(h&&innerWidth>=900)fitE(h,'--s',1,.62,.04)}
function dlg(){
  const PK=U.mode?.k==='pk'&&U.mode.sp.z==='dlg'?U.mode:U.mode?.k==='cost'&&U.mode.z==='gy'?U.mode:null;
  if(PK){const M=PK,cs=M.k==='cost',p=ME(),sp=cs?{L:M.L,max:M.n,min:M.n}:M.sp,A=(sp.all?.length?sp.all:sp.L).filter(i=>!M.flt2||card(i).n.toLowerCase().includes(M.flt2.toLowerCase())),n=M.ids.length,ok=n>=sp.min&&n<=sp.max;
    return`<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">${esc(cs?M.txt:M.n)}</h2>${B(cs?'costok':'pkok',n||sp.min?`Confirm (${n}${sp.max<90?'/'+sp.max:''})`:'Continue without a choice',ok?'':'disabled',1)}${cs||sp.first?B('cancel','Cancel'):''}</div><p>${esc(cs?`Choose ${M.n}.`:cap(sp.first?`choose ${sp.min>1?sp.min+' targets':'a target'}, then pay: `+costT(...M.f.pay.split('|'))+'. Then: '+fxT(M.f):fxT(M.f)))}</p>${sp.flt?`<input id="flt" data-c="flt" placeholder="Filter by name" aria-label="Filter" value="${esc(M.flt2||'')}">`:''}<div class="g">${A.map(i=>cardEl(i,{ok:sp.L.includes(i),pk:M.ids.includes(i.id)})).join('')||'<p class="dim">No cards.</p>'}</div></div></div>`}
  const d=U.dlg;if(!d)return'';
  if(d.z==='log'){const q=(d.f||'').trim().toLowerCase(),BL=blocks(q?G.log.filter(l=>l.k==='turn'||l.s.toLowerCase().includes(q)):G.log).reverse().filter(b=>!q||b.S.length),w=d.w??-9;return`<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">Log</h2>${B('dclose','Close','',1)}</div><div class="row flt" role="group" aria-label="Only turns of">${[[-9,'All turns'],...G.players.map(p=>[p.i,p.i!==HU?p.name:'You'])].map(([v,t])=>`<button class="b s${v===w?' p':''}" data-a="lw" data-p="${v}" aria-pressed="${v===w}">${esc(t)}</button>`).join('')}</div><input id="flt" data-c="flt" placeholder="Search the log, e.g. a card name" aria-label="Search the log" value="${esc(d.f||'')}" autocomplete="off"><div class="logs">${BL.filter(b=>w===-9||b.p===w).map((b,k)=>blk(b,q||k<4)).join('')||'<p class="dim">No turn yet.</p>'}</div></div></div>`}
  if(d.z==='pick'){const L=cand(U.mode.f,U.mode.t);return`<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">${esc(U.mode.n)}: choose a card</h2>${B('cancel','Continue without target')}</div><p>${esc(cap(fxT(U.mode.f)))}</p><div class="g">${L.map(i=>cardEl(i,{ok:1})).join('')}</div></div></div>`}
  const p=G.players[d.p];let L=[...p[d.z]];if(d.top)L=L.slice(0,d.top);else if(d.z==='lib'){L.sort((a,b)=>card(a).n.localeCompare(card(b).n));if(d.fx?.op==='R')L=L.filter(i=>card(i).land&&fit(i,d.fx.a[2]||'Basic',ME()));if(d.fx?.op==='U'&&d.fx.a[2]){const F=dynF(d.fx.a[2],ME(),d.it);L=L.filter(i=>fit(i,F,ME()))}if(d.f)L=L.filter(i=>(card(i).n+' '+card(i).t+' '+typ(card(i).t)).toLowerCase().includes(d.f.toLowerCase()))}
  const N={lib:'Library',gy:'Graveyard',ex:'Exile',hand:'Hand'}[d.z];
  return`<div class="dlg"><div class="in"><div class="row"><h2 style="flex:1">${d.fx?`${esc(d.n)}: search for ${d.fx.op==='R'?flT(d.fx.a[2])||'basic land':flT(d.fx.a[2])||'card'}${d.q>1?` (${d.q} left)`:''}`:(d.p!=null&&d.p!==HU?esc(p.name)+': ':'')+(d.sv?(d.sv==='v'?'What goes to the graveyard?':'What goes to the bottom of the library?'):d.top?`Top ${d.top}`:`${N} (${L.length})`)}</h2>${d.top&&!d.sv?B('scry','One more'):''}${B('dclose',d.sv?'Keep the rest':d.fx?'Done':d.z==='lib'&&!d.top?'Shuffle and close':'Close','',!d.fx)}</div>${d.z==='lib'&&!d.top?`<input id="flt" data-c="flt" placeholder="Filter by name or type" aria-label="Filter" value="${esc(d.f||'')}">`:''}<div class="g">${L.map(i=>cardEl(i,{})).join('')||'<p class="dim">Empty.</p>'}</div></div></div>`;
}
function render(){
  netBar();
  if(U.view==='setup')return setup();if(U.view==='home')return MENU.home();if(U.view==='settings')return MENU.settings();
  const keep=['.hand','.dlg','.fld','.det'].map(s=>[s,$(s)?.scrollLeft||0,$(s)?.scrollTop||0]),F=foesAll(),ae=document.activeElement,a=ae?.id,ad=ae?.dataset?.a&&`[data-a="${ae.dataset.a}"]${ae.dataset.id?`[data-id="${ae.dataset.id}"]`:''}`;
  const w0=U.sel!=null&&where(U.sel);if(U.sel!=null&&!w0)U.sel=null;U.plan=w0&&!w0.p.i&&w0.z!=='bf'&&!card(w0.c).land&&!U.mode?payFor(w0.c).pay?.pl?.tap:null;
  want([...new Set(G.players.flatMap(p=>p.bf.filter(i=>i.t!=null).map(ik)))]);$('#pv').style.display='none';U.hc=null;
  AR=rel();U.ref=new Set(AR.A.flatMap(r=>[r.a.id,r.b.id]).filter(x=>x!=null));
  const s=step(),p=pop(),k=(x,m)=>`<button class="b ${m?'mb '+(x[3]==='r'?'r':x[3]==='n'?'':'p'):''}" data-a="${x[0]}" ${x[2]||''}>${x[1]}</button>`,nt=U.note;U.note=null;
  const top=G.stack.at(-1);{const o=x=>x!=null&&x!==HU&&G.players[x]?x:null;U.ft=U.ftm??(o(top?.p)??o(G.cb?.p)??o(G.active)??o(U.ft)??F[0]?.i)}if(G.players[U.ft]?.dead||U.ft==null||U.ft===HU)U.ft=foes(ME())[0]?.i??F[0]?.i;
  const ZL=new Set(U.mode?.k==='tgt'||PBF()?F.filter(q=>q.bf.some(i=>U.mode?.k==='tgt'?okT(i):PBF().sp.L.includes(i))).map(q=>q.i):[]);if(ZL.size&&U.mode&&!U.mode.ftd){U.mode.ftd=1;if(!ZL.has(U.ft))U.ft=[...ZL][0]}
  app.innerHTML=`<div class="game${s.big?' must':''}"><header><h1>Round ${G.round||1}</h1>${phases()}<div class="row">${imgState==='off'?'<span class="bad s">No card images</span>':''}<button class="b" data-a="showlog" title="Log (L)">Log</button>${B('undo','Undo',(undo.length?'':'disabled ')+'title="Undo the last step (U or Ctrl+Z)"')}<button class="b hhelp" data-a="pHelp" title="Shortcuts and help (?)" aria-label="Shortcuts and help">?</button><button class="b" id="menu" data-a="more" title="Menu (M)">Menu</button></div></header>
  <nav class="tabs" aria-label="Opponents">${F.map(q=>`<button class="${U.ft===q.i?'on':''}${ZL.has(q.i)?' ziel':''}${G.stack.at(-1)?.p===q.i?' cast':''}" data-a="ft" data-p="${q.i}" data-pl="${q.i}"><b>${q.dead?'†':q.life}</b> ${esc(q.name)}</button>`).join('')}</nav>
  <div class="foes">${F.map(foe).join('')}</div>
  <div class="mid"><div class="fld">${mine()}</div><aside class="det${hits1(top||{})?' bd':''}" aria-live="polite">${nt?`<p class="bad">${esc(nt)}</p>`:''}${s.h}<div id="hov"></div></aside><div class="piles">${pile('lib','Library')}${pile('gy','Graveyard')}${pile('ex','Exile')}</div></div>
  <footer class="band">${stats()}<div class="cz">${[...(stat(ME(),'tp').length&&ME().lib[0]&&topOk(ME(),ME().lib[0])?[ME().lib[0]]:[])].map(i=>cardEl(i,{ok:G.mine&&!U.mode&&!ME().tr.length&&!G.prompts.length&&(card(i).land?ME().land<landMax(ME()):!!canCast(ME(),i))})+'<span>on top of the library</span>').join('')}${stat(ME(),'ltop').length&&ME().lib[0]&&!(stat(ME(),'tp').length&&topOk(ME(),ME().lib[0]))?cardEl(ME().lib[0],{ok:false})+'<span>top of your library</span>':''}${ME().cmd.map(i=>cardEl(i,{ok:G.mine&&!U.mode&&!ME().tr.length&&!G.prompts.length&&!!canCast(ME(),i)})+(ME().tax[i.id]?`<span>+${ME().tax[i.id]} mana</span>`:'')).join('')||'<span class="dim">Commander on the battlefield</span>'}</div><div class="hand" id="hand">${hand()}</div><div class="act"><div class="alt">${s.alt.map(x=>k(x)).join('')}</div>${k(s.main,1)}</div></footer></div>${dlg()}<div id="arr" aria-hidden="true"></div>${p?`<div id="pop" class="pop${U.mo?' wide':''}" role="dialog" aria-label="Actions">${p}</div>`:''}`;
  for(const[q,l,t]of keep){const e=$(q);if(e){e.scrollLeft=l;e.scrollTop=t}}
  fitAll();const e=$('#ev');if(e)e.scrollTop=e.scrollHeight;place();arrows();
  if(a==='flt'){const x=$('#flt');x?.focus();x?.setSelectionRange(99,99)}else if(ad)pq(ad)?.focus({preventScroll:true});
}
const foesAll=()=>{const n=G.players.length;return G.players.filter(p=>p.i!==HU).sort((a,b)=>(a.i-HU+n)%n-(b.i-HU+n)%n)};
// ---------- Flow control ----------
const THEMES=[['auto','Same as device'],['light','Light'],['dark','Dark']],mqD=matchMedia('(prefers-color-scheme:dark)'),isDark=()=>S.theme==='dark'||S.theme==='auto'&&mqD.matches;
const theme=()=>{document.documentElement.dataset.theme=isDark()?'dark':'light'};theme();mqD.addEventListener('change',()=>{theme();if(U.view==='game')arrows()});
const TEMPO=[['k','On click'],['3200','Automatic, relaxed'],['2000','Automatic, normal'],['1000','Automatic, fast'],['0','Instant']];
function snap(){undo.push(JSON.stringify(G));if(undo.length>40)undo.shift()}
// runs step by step until you have to decide something
function go(){
  if(NET.srv)return netGo();
  clearTimeout(timer);const KL=S.tempo==='k'&&!U.fast,T=U.fast||S.tempo==='k'?0:+S.tempo;U.wait=null;U.run=null;U.hv=null;U.seen??=G.lc||0;
  const show=ms=>{render();if(!U.hold)timer=setTimeout(go,ms)},halt=w=>{U.wait=w;U.fast=false;U.done=null;if(!G.net)LS.set('game3',{G,seats:S.seats});render()};
  const hot=b=>KL&&G.log.some(l=>l.n>b&&(l.k==='bad'||l.k==='dead'||l.k==='good'&&l.p>0||/ aktiviert /.test(l.s)));
  for(let n=0;n<20000;n++){
    if(G.over){finish();return halt('over')}
    const p=ME(),t=p.tr[0];
    if(t&&G.prompts.length&&G.prompts[0].t!=='block'&&!U.mode&&!U.dlg?.fx&&!U.dlg?.sv){const q=advance(1);if(q==='prompt'||q==='over')return halt(q);continue}
    if(t){
      if(U.mode||U.dlg?.sv||U.dlg?.fx)return render();
      const k=ask(t);U.ask=k;
      if(k==='-'){p.tr=p.tr.filter(x=>x!==t&&!(t.f.pay&&x.g&&x.g===t.g));if(!t.f.pay&&t.f.op!=='?'&&!t.f.cnd)log(HU,`${t.n}: nothing suitable for “${fxT(t.f)}”.`,'q');continue}
      if(k){U.run={id:t.id};
        if(k==='tgt'){U.mode={k:'tgt',t,f:t.f,n:t.n};U.sel=null;if(isGy(t.f))U.dlg={z:'pick'};
          if((t.f.op==='F'&&t.f.a[0]==='C'||t.f.op==='mc')&&t.f.me==null){U.mode.st='me';const L=p.bf.filter(i=>okT(i));if(!L.length){U.mode=null;p.tr=p.tr.filter(x=>x!==t);log(HU,`${t.n}: no suitable permanent of yours.`,'q');continue}}}
        if(k==='multi'){U.mode={k:'pk',t,f:t.f,n:t.n,ids:[],sp:multi(t)};U.sel=null}
        if(k==='mo'){const x=t.f.a[0];U.mode={k:'mo',t,ids:[],mx:Math.min(+x||1,t.opts.length)};U.sel=null}return halt('ask')}
      if(KL&&U.done!==t.id){U.run={id:t.id};return halt('step')}
      if(T&&U.done!==t.id){U.done=t.id;U.run={id:t.id,t0:performance.now(),ms:T};return show(T)}
      U.done=null;if(t.f.op==='Q'&&t.f.a[1]==='Y'&&t.f.a[2]!=='r'){p.tr.shift();G.prompts.push({t:'disc',n:Math.min(p.hand.length,tnum(t)||1),s:t.n})}else{try{doTr(t)}catch(e){console.error(e);p.tr=p.tr.filter(x=>x!==t);log(HU,`${t.n} could not be carried out. Please do it by hand.`,'q')}sba()}
      if(T)return show(Math.min(500,T*.25));continue;
    }
    const it=G.stack.at(-1);
    if(it&&KL&&!it.sh){it.sh=1;if(!it.ai){it.ai=1;if(aiCounter(it))continue}if(!it.ok&&needMe(it))return halt('stack');if(it.p!==HU||G.stack.length>1)return halt('step')}
    if(it&&T){
      if(!it.sh){it.sh=1;if(!(it.ai&&!it.ok&&needMe(it)))return show(T*(it.p!==HU?.8:G.stack.length>1?1:.4))}
      if(!it.fz&&(it.fx||[]).some(f=>f.tg!=null)&&it.fx.every(f=>f.tg==null||!byId(f.tg))){it.fz=1;return show(T*.8)}
    }
    if(!U.fast&&!G.stack.length&&!G.prompts.length&&G.tasks[0]?.t==='ei'&&!G.tasks[0].n&&G.active!==HU&&nextP(G.active)===HU&&G.eiw!==G.turns){G.eiw=G.turns;if(p.hand.some(h=>!K(card(h),'C','S').length&&respond(h)))return halt('step')}
    const b=G.lc,cb=G.cb,k0=G.ks?.n;let r;try{r=advance(1)}catch(e){console.error(e);const x=G.stack.pop();log(-1,`An effect${x?' of '+card(x.c).n:''} could not be carried out and was skipped.`,'q');r='limit'}
    if(G.players.some(q=>!q.ai&&!q.dead&&q.tr.length))continue; // a human has triggers to handle (online: maybe someone else)
    if(r!=='limit'){if(r==='over')finish();if(r==='main')U.blk=null;return halt(r)}
    const kn=G.ks&&G.ks.n!==k0&&!G.mine&&(G.ks.c===HU||G.ks.R.some(r=>r.d===HU));if(kn){if(KL)return halt('step');if(T)return show(T*2.5)}
    if(KL&&G.lc!==b&&!G.mine&&!(G.stack.at(-1)&&!G.stack.at(-1).sh)){const on0=G.cb&&G.cb!==cb&&G.cb.atks.some(a=>a.def===HU);if(!on0&&(hot(b)||G.cb&&G.cb!==cb&&G.cb.p))return halt('step')}
    if(T&&G.lc!==b&&!G.mine&&!(G.stack.at(-1)&&!G.stack.at(-1).sh))return show(T*(G.log.at(-1)?.k==='q'?.12:G.cb?.5:.3));
  }
  render();
}
function finish(){if(G.done)return;G.done=1;const r=LS.get('rec',{}),k=S.seats[0];r[k]??={w:0,l:0};(G.net?G.over.w===HU:G.over.win)?r[k].w++:r[k].l++;LS.set('rec',r)}
// cmd: a change without its own undo step; act: one player action (undo step, then the game goes on)
function cmd(n,a={}){if(typeof n==='function'){n();return true}if(NET.srv)return netSend(n,a),false;CM[n](a);return true} // a function: only for tests
function act(n,a){ksOff();clearTimeout(timer);if(!NET.srv)snap();U.seen=G.lc;U.hold=false;U.mo=0;U.ftm=null;if(cmd(n,a))sba();go()}
function start(){
  netOff();
  const ds=S.seats.map((k,j)=>k&&{name:j?nam(j,k):'You',ai:j>0,deck:getDeck(k)}).filter((d,j)=>d&&(d.deck.n>=40));
  const seen={};for(const d of ds){seen[d.name]=(seen[d.name]||0)+1;if(seen[d.name]>1)d.name+=' '+seen[d.name]}
  newGame(ds,{lvl:+S.lvl,stop:S.stop,start:S.start,mull:S.mull});G.ich=nam(0);undo=[];U=U0();scrollTo(0,0);loadImg();go();
}
const U0=()=>({view:'game',sel:null,mode:null,def:1,picks:[],dlg:null});
const pause=ms=>new Promise(r=>setTimeout(r,ms)),API='https://api.scryfall.com/cards/';
let qImg=[],busy=false,soon;
const redraw=()=>{clearTimeout(soon);soon=setTimeout(()=>{if(!U.imp&&!document.activeElement?.matches('input,textarea,select'))render()},250)};
const noI=new Set();
function want(L){for(const n of L)if(n!==HIDK&&!IMG[n]&&!noI.has(n)&&!qImg.includes(n))qImg.push(n);pump()}
async function pump(){ // load original images: in batches first, otherwise one by one
  if(busy||qst.sf==='aus')return;busy=true;
  while(qImg.length&&qst.sf!=='aus'){
    const tk=qImg.find(n=>/^T\d+$/.test(n));
    if(tk&&imgState){qImg.splice(qImg.indexOf(tk),1);const c=TOK[+tk.slice(1)];
      try{const q=`t:token !"${c.n}"`+(c.cr&&/^\d+$/.test(c.p)?` pow=${c.p} tou=${c.q} `+(c.col?'c='+c.col:'c=c'):''),r=await fetch(API+'search?unique=cards&q='+encodeURIComponent(q));
        const u=r.ok&&(await r.json()).data?.[0],x=u&&(u.image_uris||u.card_faces?.find(f=>f.name===c.n)?.image_uris)?.normal;if(x&&/^https:/.test(x)){IMG[tk]={u:x};redraw()}}catch{}
      await pause(120);continue}
    const L=qImg.filter(n=>!/^T\d+$/.test(n)).slice(0,75);if(!L.length){await pause(50);if(!imgState)break;continue}
    if(imgState!=='single')try{
      const r=await fetch(API+'collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:L.map(n=>({name:n}))}),signal:AbortSignal.timeout(7000)});
      if(!r.ok)throw 0;const j=await r.json(),set=(n,u)=>{if(!u||!/^https:\/\//.test(u))return;const x=find(n),t=x&&(norm(x.n)===norm(n)?x:x.back&&norm(x.back.n)===norm(n)?x.back:null);if(t)IMG[t.n]={u}};
      for(const c of j.data||[]){const f=c.card_faces;if(f?.[0]?.image_uris)for(const y of f)set(y.name,y.image_uris?.normal);else{const u=c.image_uris?.normal;if(f)for(const y of f)set(y.name,u);else set(c.name,u)}}
      for(const n of L)if(!IMG[n])noI.add(n);imgState='ok';qImg=qImg.filter(n=>!L.includes(n));LS.set('img3',IMG);redraw();await pause(120);continue;
    }catch{}
    const n=L[0],u=API+'named?format=image&version=normal&exact='+encodeURIComponent(n);
    const ok=await new Promise(r=>{const t=new Image();t.onload=()=>r(1);t.onerror=()=>r(0);setTimeout(()=>r(0),6000);t.src=u});
    qImg=qImg.filter(x=>x!==n);
    if(ok){imgState='single';IMG[n]={u};redraw()}else if(imgState!=='single'){qst.sf='aus';upQ();redraw()}
    await pause(110);
  }
  busy=false;
}
function loadImg(){
  const P=G.players,nm=L=>L.filter(i=>i.k).map(i=>card(i).n),first=P.flatMap(p=>nm([...p.cmd,...p.bf,...(p.i!==HU?[]:p.hand)]));
  want([...new Set([...first,...P.flatMap(p=>nm([...p.hand,...p.lib,...p.gy,...p.ex]))])]);
}
const ME=()=>G.players[HU],p2=ME;
function doTr(t,x={},nv){
  const p=ME(),n=tnum(t),el=nv==null&&$('#t'+t.id),v=nv!=null?Math.max(0,+nv||0):el?Math.max(0,+el.value||0):n===false?undefined:n??(t.f.op==='wld'?t.it.amt:1);
  const src=byId(t.s)||t.src;p.tr=p.tr.filter(y=>y!==t);const h={...t.it,ctl:x.ctl??t.ctl,id:t.s};
  for(const id of x.tgs||[x.tg]){const i=typeof id==='number'&&byId(id);if(!i)continue;if(i.c!==HU&&t.f.op!=='cln'&&!wardPay(p,id)){log(HU,`You can’t pay the ward cost of ${card(i).n}.`,'q');return}
    if(t.f.tr==='S'&&i.c===HU&&!t.it.hr){for(const o of p.tr)if(o.s===t.s)o.it.hr=1;queue(p,i,fl(i,'hr'))}}
  if('Jh'.includes(t.f.op)&&x.tg!=null){const w=where(x.tg);if(w)for(const o of p.tr)if(o.s===t.s&&o.it.g===t.it.g)o.it={...o.it,subj:info(w.c)}}
  for(let k=t.k||1;k-->0;)apply({...t.f,...x,pay:null},p,src,v,h);if(t.f.op==='L')G.drain=h.drain??v;
  if(x.ctl!=null)for(const o of p.tr)if(o.s===t.s)o.ctl=x.ctl;
}
// let the player choose sacrifice and discard costs, then continue
function askCost(ex,self,txt,go){
  const st=[],p=ME();if(ex.sac)st.push({ty:'S',z:'bf',flt:ex.sac.flt,n:ex.sac.n,o:ex.sac.o});if(ex.tapc)st.push({ty:'T',z:'bf',flt:ex.tapc.flt,n:ex.tapc.n});if(ex.ret)st.push({ty:'R',z:'bf',flt:ex.ret.flt,n:ex.ret.n});if(ex.gyx)st.push({ty:'G',z:'gy',flt:ex.gyx.flt,n:ex.gyx.n});if(ex.zx)st.push({ty:'Z',z:'bf',flt:ex.zx.flt,n:ex.zx.n,o:1});if(ex.hx)st.push({ty:'H',z:'hand',flt:ex.hx.flt,n:ex.hx.n});if(ex.any===1)st.push({ty:'M',z:'bf',flt:ex.anyo?'Creature':'',n:1,o:ex.anyo});if(ex.each)st.push({ty:'K',z:'bf',flt:'Creature.p1c',n:ex.each});if(ex.disc)st.push({ty:'D',z:'hand',flt:ex.dfl,n:ex.disc});const got={S:null,D:null};
  const nx=()=>{const q=st.shift();if(!q){U.mode=null;return go(got)}U.sel=null;U.dlg=null;U.mode={k:'cost',...q,self,ids:[],txt,done(ids){got[q.ty]=ids;nx()}};
    if(q.z==='gy')U.mode.L=p.gy.filter(i=>fit(i,q.flt,p)&&i.id!==self);
    if(q.z==='bf'){const L=p.bf.filter(okC);if(L.length&&L.every(i=>isTok(i)&&!i.p1&&card(i)===card(L[0]))&&q.n<=L.length)return U.mode.done(L.sort((a,b)=>(b.tap||0)-(a.tap||0)||(b.sick||0)-(a.sick||0)).slice(0,q.n).map(i=>i.id))}render()};nx();
}
function castMe(i,o={},xv){
  const p=ME(),c=o.f?card(i).back:card(i),top=G.stack.at(-1);let pay=null,x=0;
  if(!o.free){const q=payFor(i,o.alt,o.f,o);if(!q.ok)return;pay=q.pay;x=q.x;if(pay.pl?.tap.length)log(HU,`Automatically tapped: ${names(pay.pl.tap)}.`,'q')}
  else x=+(xv??$('#xv')?.value??0)||0;U.adj=0;U.x=null;
  cast(p,i,{pay:pay||{},x,alt:o.alt,f:o.f,kick:o.kick,sacs:o.ch?.S,discs:o.ch?.D,ch:o.ch,ctr:K(c,'C','S').length&&top&&top.p!==HU?top.id:undefined});
}
const setCx=(it,v)=>{const X=cxo(it);Object.assign(X,v)};
// ---------- Commands ----------
// Every change a player makes to the game goes through one of these, with plain arguments (ids, numbers, strings).
// Solo play runs them here; in an online game the server runs them on its own copy of the game (server/game.mjs),
// with HU set to the seat of the player who sent them, and sends everyone back only what they may see.
const trOf=id=>ME().tr.find(x=>x.id===id),dropTr=(t,g)=>{if(t)ME().tr=ME().tr.filter(x=>x!==t&&!(g&&t.f.pay&&x.g&&x.g===t.g))};
const CM={
  trdrop(a){dropTr(trOf(a.t),a.g);if(a.peek!=null)CM.peek({n:a.peek,fx:1})},
  // online: which of your own library cards your browser may see right now (top n, or 'all' while you search it)
  peek(a){if(!G.net)return;const n=a.n==='all'?'all':Math.max(0,Math.min(+a.n||0,99));(G.pk??={})[HU]=n;if(!a.fx)log(HU,n==='all'?'You look through your library.':`You look at the top ${n} card${n>1?'s':''} of your library.`,'q')},
  unpeek(){if(G.pk)delete G.pk[HU]},
  trfirst(a){const T=ME().tr,k=T.findIndex(x=>x.id===a.t);if(k>0)T.unshift(...T.splice(k,1))},
  tr(a){const t=trOf(a.t);if(t)doTr(t,{},a.n)},
  trq(a){const t=trOf(a.t);if(!t)return;dropTr(t);const n=Math.min(ME().hand.length,tnum(t)||1);if(n)G.prompts.push({t:'disc',n,s:t.n})},
  pk(a){const t=trOf(a.t);if(!t)return;const n=a.ids.length;if(!n&&!['dg','pk','eva','brw','kpa','dar'].includes(t.f.op))return dropTr(t);
    if(a.one&&typeof a.ids[0]==='number')doTr(t,{tg:a.ids[0],ctl:byId(a.ids[0])?.c});else doTr(t,{tgs:a.ids,ctl:byId(a.ids[0])?.c})},
  tg(a){const t=trOf(a.t);if(!t)return;if(a.me!=null)t.f.me=a.me;doTr(t,{tg:a.id,...(a.ctl?{ctl:byId(a.id)?.c}:{})})},
  mo(a){const t=trOf(a.t);if(!t)return;const s=byId(t.s);if(s&&card(s).fx.some(f=>f.op==='mxu')){const O=a.ids.map(n=>t.opts[n][0].op);for(const o of O)muAdd(s,o);for(const y of ME().tr)if(y!==t&&y.s===t.s&&y.opts)y.opts=y.opts.filter(x=>!O.includes(x[0].op));ME().tr=ME().tr.filter(y=>y===t||!y.opts||y.opts.length)}
    const T=ME().tr,k=T.indexOf(t);T.splice(k,1,...[...a.ids].sort().flatMap(n=>t.opts[n]).map(f=>({...t,id:G.nid++,f:{...f},it:{...t.it},opts:undefined,g:0})))},
  fof(a){const t=trOf(a.t);if(t)doTr(t,{pile:a.pile})},
  tp(a){const t=trOf(a.t);if(!t)return;if(t.f.op==='at'){dropTr(t);const i=byId(t.s);if(i)attach(i,{pl:a.p})}else doTr(t,{tf:a.p})},
  tc(a){const t=trOf(a.t),i=where(a.id);if(!t||!i)return;if(t.f.op==='G'){dropTr(t);setCx(t.it,{tg:info(i.c)});log(HU,`${card(i.c).n} is exiled from the graveyard.`,'q');move(i.c,'ex')}else doTr(t,{tg:a.id})},
  trpay(a){const t=trOf(a.t);if(!t)return;if(a.tgs)for(const o of ME().tr)if(o===t||o.g&&o.g===t.g)o.f={...o.f,tgs:a.tgs};const p=ME(),q=payable(p,t.f,byId(t.s)||t.src);if(!q)return dropTr(t,1);
    doPay(p,q.pl);const e=exPay(p,q.ex,t.s,a.g||{});setCx(t.it,{did:1,...(e.dc?{dc:e.dc}:{})});
    const g0=t.g;for(const o of ME().tr)if(o===t||g0&&o.g===g0){o.f={...o.f,pay:null};o.it={...o.it,...(e.sac?{sac:e.sac}:{})};o.g=0}},
  dgn(a){const P=G.prompts[0],k=+a.k||0;if(P?.t==='dgs'){G.prompts.shift();dgEnter(G.players[P.h],['lmp','mad','tomb'][k]||'lmp',0)}else if(P?.t==='dgr'){G.prompts.shift();dgEnter(G.players[P.h],P.d,P.o[k]??P.o[0])}},
  vote(a){const P=G.prompts[0];if(P?.t==='vote'){G.prompts.shift();voteCast(P,a.b?1:0)}},
  w2(a){const P=G.prompts.shift();apply(a.b?P.B:P.A,G.players[P.p],P.src,undefined,{g:G.nid++})},
  taxyes(){const P=G.prompts.shift(),pl=planPay(ME(),{g:P.n,pips:[],x:0});if(pl){doPay(ME(),pl);log(HU,`You pay ${P.n} for ${P.s}.`,'q')}},
  taxno(){const P=G.prompts.shift();apply(P.f,G.players[P.p],P.src,undefined,P.it)},
  dueyes(){const P=G.prompts.shift(),pl=planPay(ME(),P.c);if(pl){doPay(ME(),pl);log(HU,`You pay for ${P.s}.`,'q')}},
  shyes(){const P=G.prompts.shift(),i=byId(P.id);if(i){hurt(ME(),P.n,P.s);i.tap=0}},
  dueno(){const P=G.prompts.shift(),i=byId(P.id);if(i&&P.t==='due'){log(HU,`${P.s} is sacrificed.`,'q');sacr(i)}},
  braok(a){const P=G.prompts.shift(),i=a.id!=null&&byId(a.id);if(i){log(HU,`You sacrifice ${card(i).n}.`);sacr(i)}else{hurt(ME(),2,P.s);draw(G.players[P.p],1);log(HU,'You lose 2 life.','bad')}},
  blk(a){if(!G.cb)return;if(a.bl)G.cb.bl=blkMerge(a.bl);for(const x of G.cb.atks){const i=byId(x.id),L=G.cb.bl[x.id];if(i&&L?.length===1&&has(i,'M'))G.cb.bl[x.id]=[];else if(i&&L?.length>1&&has(i,'O'))G.cb.bl[x.id]=L.slice(0,1)}G.prompts.shift()},
  fog(){G.fog=1;G.prompts.shift()},
  keep(){G.prompts.shift();const n=G.opts.mull==='free'?0:ME().mull-1;if(n>0)G.prompts.unshift({t:'bottom',n,...(G.net?{h:HU}:{})})},
  mull(){const p=ME();p.mull++;p.lib.push(...p.hand);shuffle(p.lib);p.hand=p.lib.splice(0,7)},
  picked(a){const P=G.prompts.shift(),ids=a.ids||[];if(P.t==='keep'){const L=ME().bf.filter(i=>matches(i,P.ts)&&!ids.includes(i.id));for(const i of L)if(byId(i.id)){if(P.m==='opf')sacr(i);else strike(i,P.m,ME(),{},null)}log(HU,`You keep ${group(ids.map(byId).filter(Boolean).map(i=>card(i).n))}.`);return}
    for(const id of ids){const w=where(id);if(!w)continue;const i=w.c;if(P.t==='bottom')move(i,'lib');else if(P.t==='top')move(i,'top',{force:1});else{if(P.cn!=null&&!card(i).land){const j=byId(P.cn);if(j)put(j,'p1',1)}log(HU,`You ${P.t==='sac'?'sacrifice':'discard'} ${card(i).n}.`);if(P.t==='sac')sacr(i);else move(i,'gy')}}},
  skip(){G.prompts.shift()},
  ok(){const it=G.stack.at(-1);if(!it)return;if(G.net){it.okh={...it.okh,[HU]:1};if(!G.players.some(q=>needMe(it,q.i)))it.ok=1}else it.ok=1},
  deny(){const it=G.stack.pop();log(HU,`You prevent ${card(it.c).n}.`);if(!it.trig)toZone(it.c,'gy')},
  payun(){const it=G.stack.pop();doPay(ME(),planPay(ME(),{g:it.un,pips:[],x:0}));log(HU,`You pay ${it.un}, ${card(it.c).n} fizzles.`);toZone(it.c,'gy')},
  bc(){G.bc=1;evp('bc',ME())},
  atk(a){G.mine=0;if(G.atkd===G.turns&&G.xc)G.xc--;G.atkd=G.turns;declare(ME(),a.A)},
  end(){if(G.m2!==G.turns){const n=ME().tr.length;main2(ME());if(ME().tr.length>n)return}G.mine=0;ME().tr=[]},
  cast(a){const w=where(a.id);if(!w)return;if(a.wsp){const q=stat(ME(),'wsp').find(({s})=>s.wst!==G.turns);if(q)q.s.wst=G.turns}U.adj=a.adj||0;U.x=a.x??null;castMe(w.c,a.o||{},a.xv)},
  land(a){const w=where(a.id);if(w)playLand(ME(),w.c,a.b?1:0,!!a.pay)},
  put(a){const w=where(a.id);if(!w)return;const r=move(w.c,'bf',{c:HU});if(r){log(HU,a.r?`You put ${card(r).n} onto the battlefield.`:`${card(r).n} goes straight onto the battlefield.`);etb(r)}},
  mv(a){const w=where(a.id);if(!w)return;const i=w.c;if(a.z==='gyf')return move(i,'gy',{force:1});{const W={gy:'Graveyard',sac:'sacrificed',ex:'Exile',hand:'Hand',top:'to the top of the library',lib:'to the bottom of the library'}[a.z];log(HU,`${card(i).n} → ${W}.`,'q',['hand','lib'].includes(w.z)&&['hand','top','lib'].includes(a.z)?`${w.p.name}: a card from ${w.z==='hand'?'hand':'the library'} → ${W}.`:undefined)}if(a.z==='sac')sacr(i);else move(i,a.z)},
  tap(a){const i=byId(a.id);if(!i)return;if(i.c===HU&&(card(i).mana||sources(ME()).some(s=>s.i===i)))tapMana(ME(),i,{pl:a.pl});else i.tap=i.tap?0:1},
  ctr(a){const i=byId(a.id),k=a.k;if(!i)return;if(a.n>0){const z=put(i,k,1);log(HU,`${card(i).n}: added ${z}× ${ctN(k)} by hand.`,'q')}else if(cnt(i,k)>0){take(i,k,1);log(HU,`${card(i).n}: removed 1× ${ctN(k)} by hand.`,'q')}},
  tmp(a){const i=byId(a.id);if(i){i.mp=(i.mp||0)+1;i.mq=(i.mq||0)+1}},
  dmg(a){const i=byId(a.id);if(!i)return;if(card(i).loy!=null)i.loy-=a.n;else i.dmg=(i.dmg||0)+a.n},
  steal(a){const w=where(a.id);if(!w||w.z!=='bf')return;w.p.bf.splice(w.i,1);w.c.c=HU;w.c.sick=1;ME().bf.push(w.c)},
  cpy(a){const i=byId(a.id);if(!i)return;const c=card(i),n={id:G.nid++,o:HU,c:HU,sick:1};if(i.t!=null)n.t=i.t;else if(i.cu)n.cu=i.cu;else{n.k=i.k;n.tk=1;if(i.f)n.f=1}ME().bf.push(n);log(HU,`Created a copy of ${c.n}.`);etb(n)},
  abil(a){const p=ME(),j=where(a.id)?.c;if(!j)return;const F=(where(j.id).z==='gy'?gyAb(j):abils(j)).filter(f=>f.tr===a.tr),g=a.g||{};if(!F.length)return;const c=card(j);
    if(F[0].op==='at'){const b=abil(p,j,F[0]);if(!b)return;payAbil(p,j,Object.assign(b,g),g.S,g.D);p.tr.push({id:G.nid++,s:j.id,n:c.n,src:{...j},f:{tr:'q',op:'at',a:F[0].a},it:{}});return}
    const b=abil(p,j,F[0],{x:a.x??undefined});if(!b)return;const src={...j};log(HU,`You activate ${c.n}.`);const u=payAbil(p,j,Object.assign(b,g),g.S,g.D),it={sac:u,g:G.nid++,x:b.x};if(b.dc)setCx(it,{dc:b.dc});
    if(F.every(f=>['M','cw','et','sr','cs','rg','stn'].includes(f.op)&&!needT(f))){for(const f of F)apply(f,p,src,undefined,it);if(G.ett){G.mine=0;p.tr=[]}return}
    const n=p.tr.length;queue(p,src,F,it);if(n)p.tr.unshift(...p.tr.splice(n));if(b.oth)log(HU,'Please pay the remaining costs by hand.','q')},
  gyc(a){const w=where(a.id),g=a.g||{},q=w&&gyCast(ME(),w.c);if(!q)return;
    if(q.gk==='Un')return unearth(ME(),w.c,q.pl);if(['Em','Et'].includes(q.gk)){doPay(ME(),q.pl);const c=card(w.c);move(w.c,'ex');const n={id:G.nid++,k:w.c.k,o:HU,c:HU,tk:1,sick:1};if(q.gk==='Et'){n.bp=4;n.bq=4}ME().bf.push(n);log(HU,`${c.n}: token copy created.`);etb(n);return}
    cast(ME(),w.c,{pay:q,x:q.x||0,sacs:g.S||[],discs:g.D,ch:g})},
  cycle(a){const p=ME(),w=where(a.id);if(!w)return;const f=card(w.c).fx.find(f=>f.tr===a.tr);if(!f)return;const[m]=f.tr.slice(1).split('|'),C=parseCost(m),x=C.x?a.x??Math.max(0,avail(p)-C.cmc):0,pl=planPay(p,C,0,x);if(!pl)return;doPay(p,pl);if(x)w.c.cx=x;cyc(p,w.c,f)},
  emerge(a){const w=where(a.id),v=byId(a.g?.S?.[0]);if(!w||!v)return;const was=v.tap;v.tap=1;const pl=planPay(ME(),card(w.c).c,-card(v).cmc);v.tap=was;if(pl)cast(ME(),w.c,{pay:{pl},x:0,sacs:a.g.S,em:1})},
  altl(a){const w=where(a.id),c=w&&card(w.c).fx.find(f=>f.op==='al');if(!c)return;hurt(ME(),+c.a[0],'alternative cost');cast(ME(),w.c,{pay:{},x:0})},
  flip(a){const i=byId(a.id);if(!i)return;i.f=i.f?0:1;const c=card(i);if(c.loy!=null&&i.loy==null)i.loy=c.loy;log(HU,`Transformed: ${c.n}.`)},
  srch(a){const w=where(a.id),f=a.f,p=ME();if(!w||w.p!==p||w.z!=='lib')return;const i=w.c;if(f.a[0]==='t'){CM.unpeek();shuffle(p.lib);move(i,'top',{force:1});log(HU,`${a.n}: ${card(i).n} is on top of the library.`,undefined,`${a.n}: a card is on top of the library.`);return}
    const c=card(i),z=f.op==='R'?(f.a[1]==='b'?'bf':'hand'):{b:'bf',g:'gy',x:'ex'}[f.a[0]]||'hand';log(HU,`${a.n}: ${c.n} ${{bf:'enters the battlefield',hand:'to hand',gy:'to the graveyard',ex:'to exile'}[z]}.`,undefined,z==='hand'?`${a.n}: a card to hand.`:undefined);const r=move(i,z,z==='bf'?{c:HU,tap:f.op==='R'&&f.a[3]!=='u'?1:0}:{force:1});const fr=r&&f.op==='R'&&f.a[3]==='q';if(f.a[0]==='x'){const x=where(i.id);if(x)x.c.av=a.s}if(r)etb(r);if(fr)fractal(r);if(a.last){CM.unpeek();shuffle(p.lib)}},
  pm(a){const p=G.players[a.p];if(!p)return;if(a.n>0)putP(p,a.k,1);else p.pm[a.k]=Math.max(0,(p.pm[a.k]||0)-1)},
  concede(){const p=ME();if(p&&!p.dead&&!G.over)lose(p,'conceded')},
  life(a){const p=G.players[a.p];if(!p)return;p.life+=a.n;if(p.life<=0)lose(p,'0 life')},
  pool(a){const p=ME();if(a.k==='*')p.pool={};else p.pool[a.k]=Math.max(0,(p.pool[a.k]||0)+a.n)},
  mill(a){const p=G.players[a.p];if(p?.lib[0])move(p.lib[0],'gy',{force:1})},
  odisc(a){const p=G.players[a.p],i=p?.hand.length&&pick(p.hand);if(i)move(i,'gy')},
  odraw(a){const p=G.players[a.p];if(p)draw(p,1)},
  draw1(){draw(ME(),1)},
  mymill(){const i=ME().lib[0];if(i){log(HU,`Milled: ${card(i).n}.`);move(i,'gy',{force:1})}},
  shuf(a){CM.unpeek();shuffle(ME().lib);if(!a?.q)log(HU,'Library shuffled.','q')},
  die(){log(HU,`W20: ${1+Math.floor(rnd()*20)}`)},
  untapall(){ME().bf.forEach(i=>i.tap=0)},
  tok(a){const v=a.v,q=a.q;if(a.e!=null)token(ME(),a.e,q);else{const m=v.match(/^(.*?)\s*(\d+)\/(\d+)\s*$/);for(let k=0;k<Math.min(q,40);k++)ME().bf.push({id:G.nid++,o:HU,c:HU,sick:1,cu:{n:(m?m[1]:v)||'token',pt:m?m[2]+'/'+m[3]:'1/1'}})}log(HU,`Created ${q}× ${v}.`)},
};
// blocks sent by a defender: only their own creatures change, the other defenders' blocks stay
function blkMerge(bl){const R={};for(const[k,L]of Object.entries(G.cb.bl))R[k]=L.filter(id=>byId(id)?.c!==HU);
  if(bl&&typeof bl==='object')for(const[k,L]of Object.entries(bl)){const a=byId(+k);if(!a||!G.cb.atks.some(x=>x.id===a.id)||!Array.isArray(L))continue;for(const id of L){const b=byId(id);if(b&&b.c===HU&&!Object.values(R).some(x=>x.includes(id))&&canBlock(b,a))(R[k]??=[]).push(id)}}
  return R}
const H={
  noop(){},start,resume(){const g=LS.get('game3');if(!g)return;netOff();G=g.G;HU=0;S.seats=g.seats;undo=[];U=U0();loadImg();go()},
  ark(){arkLaden()},again(){if(G?.net)return H.onend();start()},setup(){if(G?.net)return H.onquit();clearTimeout(timer);U.more=0;U.view='setup';scrollTo(0,0);render()},
  imp(d){U.imp={j:d.j,n:'',t:''};render();$('#impt').focus()},
  edit(d){const k=S.seats[d.j],l=S.lists[k];U.imp={j:d.j,id:l?k:null,n:l?l.n:dname(k)+' (customized)',t:deckText(k),c:l?.c};render()},
  impx(){U.imp=null;render()},
  impok(){const m=U.imp;if(!impOk())return;const id=m.id||'u'+Date.now().toString(36);const r=DIO.read(m.t);S.lists[id]={...(S.lists[id]||{}),n:m.n.trim()||r.name||m.d.cmd[0]||'My list',t:r.fmt==='Text'?m.t:r.t,c:m.d.cmd[0]};S.seats[m.j]=id;U.imp=null;save();render()},
  del(d){const k=S.seats[d.j];delete S.lists[k];S.seats=S.seats.map((x,j)=>x===k?(j?'':'shil'):x);save();render()},
  fix(d){const m=U.imp;m.t=m.t.split('\n').map(l=>l.includes(d.o)?l.replace(d.o,()=>d.n):l).join('\n');$('#impt').value=m.t;impUpd()},
  undo(){clearTimeout(timer);const g=undo.pop();if(!g)return;G=JSON.parse(g);Object.assign(U,{seen:G.lc,sel:null,mode:null,picks:[],blk:null,pl:null,dlg:null,more:0,mo:0,hold:false,done:null,lf:null,ld:null});go()},
  close(){U.adj=0;U.x=null;U.sel=U.pl=null;U.more=0;U.mo=0;render()},mo(){U.mo=1;render()},ft(d){U.ftm=+d.p;if(U.mode?.k==='atk'&&!G.players[+d.p].dead)U.def=+d.p;render()},
  fast(){ksOff();U.fast=true;U.hold=false;if(U.run)U.done=U.run.id;U.seen=G.lc;go()},lw(d){U.dlg.w=+d.p;render()},
  pkok(){const M=U.mode;if(M?.k!=='pk')return;const n=M.ids.length,sp=M.sp,t=M.t;if(n<sp.min||n>sp.max)return;U.mode=null;U.dlg=null;U.sel=null;
    if(sp.first){for(const o of ME().tr)if(o===t||o.g&&o.g===t.g)o.f={...o.f,tgs:M.ids};return H.tr({id:t.id})}
    act('pk',{t:t.id,ids:M.ids,one:sp.max===1})},
  pkp(d){const M=U.mode,k='P'+d.p;M.ids=M.ids.includes(k)?M.ids.filter(x=>x!==k):[...M.ids,k].slice(-M.sp.max);render()},
  mopt(d){const M=U.mode,k=+d.n;if(M.t.pw){const W=M.t.pw,s=M.ids.reduce((a,j)=>a+W[j+1],0);if(s+W[k+1]<=W[0])M.ids=[...M.ids,k];return render()}if(M.mx<2){M.ids=[k];return H.mook()}M.ids=M.ids.includes(k)?M.ids.filter(x=>x!==k):[...M.ids,k].slice(-M.mx);render()},
  mozr(){U.mode.ids=[];render()},
  mook(){const M=U.mode,t=M.t;if(M.spr){const md=[...M.ids].sort();if(!payFor(where(M.i).c,null,0,{md}).ok)return;U.mode=null;return H.cast({id:M.i,md})}U.mode=null;act('mo',{t:t.id,ids:M.ids})},
  fof(d){act('fof',{t:ME().tr[0].id,pile:+d.n})},
  dg0(){act('dgn',{k:0})},dg1(){act('dgn',{k:1})},dg2(){act('dgn',{k:2})},
  vta(){act('vote',{b:0})},vtb(){act('vote',{b:1})},
  w2a(){act('w2',{b:0})},w2b(){act('w2',{b:1})},
  taxyes(){act('taxyes')},taxno(){act('taxno')},
  dueyes(){act('dueyes')},shyes(){act('shyes')},dueno(){act('dueno')},
  braok(){const id=U.picks[0];U.picks=[];act('braok',{id})},mute(d){const t=ME().tr.find(x=>x.id===+d.id);if(t)(U.mute||=[]).push(t.n);go()},hold(){clearTimeout(timer);U.hold=true;render()},go(){ksOff();U.hold=false;U.seen=G.lc;if(U.wait==='step'&&U.run){snap();U.done=U.run.id}go()},
  sel(d){const id=+d.id,w=where(id);if(!w)return;const i=w.c,P=G.prompts[0],M=U.mode;U.pl=null;U.more=0;U.mo=0;if(M?.k==='pk'){if(!M.sp.L.includes(i)&&!M.sp.L.some(x=>x.id===id))return;M.ids=M.ids.includes(id)?M.ids.filter(x=>x!==id):[...M.ids,id].slice(-M.sp.max);if(M.sp.own)M.ids=M.ids.filter((x,k,A)=>A.findLastIndex(y=>where(y).c.o===where(x).c.o)===k);if(M.sp.dc)M.ids=M.ids.filter((x,k,A)=>typeof x!=='number'||A.findLastIndex(y=>typeof y==='number'&&byId(y).c===byId(x).c)===k);if(M.sp.dn)M.ids=M.ids.filter((x,k,A)=>A.findLastIndex(y=>card(where(y).c).n===card(where(x).c).n)===k);if(M.sp.sum!=null)while(M.ids.reduce((a,x)=>a+card(where(x).c).cmc,0)>M.sp.sum)M.ids.shift();return render()}if(U.dlg?.fx)return H.srch(d);
    if(M?.k==='cost'){if(M.z==='bf'?!okC(i)||w.z!=='bf':M.z==='gy'?!M.L.some(x=>x.id===id):w.z!=='hand'||w.p.i!==HU||id===M.self||M.flt&&!fit(i,M.flt,ME()))return;M.ids=M.ids.includes(id)?M.ids.filter(x=>x!==id):[...M.ids,id].slice(-M.n);if(M.n===1)return H.costok();return render()}
    if(M?.k==='tgt'){if(w.z==='bf'){if(!okT(i))return;const t=M.t;if(M.st==='me'){M.f.me=id;t.f.me=id;M.st=null;return render()}U.mode=null;return act('tg',{t:t.id,id,ctl:1,me:t.f.me})}if(w.z==='hand'&&w.p.i===HU){if(!hOk(i))return;const t=M.t;U.mode=null;return act('tg',{t:t.id,id})}if(w.z==='gy'&&cand(M.f,M.t).some(x=>x.id===id))return H.tc({id});return}
    if(M?.k==='atk'&&w.p.i===HU&&w.z==='bf'){if(!canAtk(i))return;M.atk[id]!=null?delete M.atk[id]:M.atk[id]=U.def;return render()}
    if(M?.k==='atk'&&w.p.ai&&!w.p.dead){U.def=w.p.i;return render()}
    if(P&&((['disc','bottom','top'].includes(P.t)&&w.z==='hand'&&w.p.i===HU)||(['sac','keep','bra'].includes(P.t)&&w.z==='bf'&&w.p.i===HU&&pickOk(i,P)))){U.picks=U.picks.includes(id)?U.picks.filter(x=>x!==id):[...U.picks,id].slice(-(P.n||1));return render()}
    if(P?.t==='block'&&w.z==='bf'){if(w.p.i===HU&&card(i).cr&&!i.tap){U.blk=id;return render()}if(U.blk&&G.cb.atks.some(a=>a.id===id))return H.blk({id})}
    U.sel=U.sel===id?null:id;U.adj=0;U.x=null;render()},
  blk(d){const b=U.blk&&byId(U.blk),a=byId(+d.id);if(!b){U.sel=+d.id;return render()}if(!canBlock(b,a)){U.blk=null;return render()}
    for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(x=>x!==b.id);(G.cb.bl[a.id]??=[]).push(b.id);U.blk=null;render()},
  blkno(){G.cb.bl={};U.blk=null;render()},
  blkgo(){U.blk=null;U.sel=null;act('blk',G.net?{bl:G.cb.bl}:{})},
  fog(){U.blk=null;act('fog')},
  pl(d){const p=G.players[+d.p];if(U.mode?.k==='atk'&&p.ai){if(!p.dead)U.def=p.i;return render()}if(U.mode?.k==='tgt')return H.tp(d);U.sel=null;U.more=0;U.mo=0;U.pl=U.pl===p.i?null:p.i;render()},
  tp(d){const M=U.mode;if(!(isPl(M.f)||((M.f.op==='K'||M.f.op==='pvn')&&M.f.a[0].includes('f'))))return;const t=M.t;U.mode=null;act('tp',{t:t.id,p:+d.p})},
  tc(d){const t=U.mode.t;U.mode=null;U.dlg=null;U.sel=null;act('tc',{t:t.id,id:+d.id})},
  costok(){const M=U.mode;if(M?.ids.length===M.n)M.done(M.ids)},
  cancel(){const M=U.mode;U.mode=null;U.dlg=null;if(M?.k==='pk'&&!M.sp.first)return H.trx({id:M.t.id});if(M?.k==='mo'&&!M.spr)return H.trx({id:M.t.id});if(M?.k==='tgt'&&M.f.op==='k'&&M.f.a[2]==='!')return act('tr',{t:M.t.id});if(M?.k==='tgt'){cmd('trdrop',{t:M.t.id});return go()}if(M?.k==='cost'&&ME().tr.length)return go();render()},lands(d){U.lands=U.lands===+d.p?null:+d.p;render()},
  keep(){act('keep')},
  mull(){U.sel=null;act('mull')},
  picked(){const ids=U.picks;U.picks=[];act('picked',{ids})},
  skip(){U.picks=[];act('skip')},
  ok(){U.sel=null;act('ok')},
  deny(){act('deny')},
  payun(){act('payun')},
  atk(){U.seen=G.lc;if(!G.bc&&ME().bf.some(i=>card(i).fx.some(f=>f.tr==='bc'))){U.sel=null;return act('bc')}
    U.mode={k:'atk',atk:{}};U.sel=null;if(G.players[U.def]?.dead||!G.players[U.def]?.ai)U.def=foes(ME())[0].i;render()},
  atkall(){for(const i of ME().bf){if(canAtk(i)&&pow(i)>0)U.mode.atk[i.id]=U.def}render()},
  atkgo(){const A=Object.entries(U.mode.atk).map(([id,def])=>({id:+id,def}));for(const a of A)if(stat(G.players[a.def],'er').length&&atts(byId(a.id)).some(s=>card(s).aura&&s.c===a.def)){U.note=`${card(byId(a.id)).n} can’t attack ${G.players[a.def].name} because of Eriette.`;return render()}
    {const F=foes(ME());for(const i of ME().bf)if(mustAtk(i)&&canAtk(i)){const a=A.find(a=>a.id===i.id),ok=goadDefs(i,F).map(q=>q.i);if(!a){U.note=`${card(i).n} ${i.gd?.length?'is goaded and ':''}must attack this combat.`;return render()}if(!ok.includes(a.def)){U.note=`${card(i).n} is goaded and must attack ${ok.map(k=>G.players[k].name).join(' or ')}.`;return render()}}}
    U.mode=null;act('atk',{A})},
  end(){U.sel=null;act('end')},
  cast(d){const i=where(+d.id).c,o={alt:d.alt,md:d.md,kick:+d.kick||0,ac:d.ac!=null?+d.ac:undefined,aw:d.aw!=null?+d.aw:undefined},q=payFor(i,o.alt,0,o);if(!q.ok)return;{const s=spr(card(i));if(s&&!o.md&&!o.alt){const op=mdL(card(i));U.sel=null;U.mode={k:'mo',spr:s,ids:[],mx:s.t?1:op.length,t:{id:-1,n:card(i).n,src:{...i},f:{tr:'S',op:'mo',a:[]},it:{},opts:op},i:i.id};return render()}}
    askCost(q.pay.ex||{},i.id,`Additional cost for ${card(i).n}`,g=>{U.sel=null;U.dlg=null;act('cast',{id:i.id,o:{...o,ch:g},adj:U.adj,x:U.x})})},
  castb(d){U.sel=null;act('cast',{id:+d.id,o:{f:1},adj:U.adj,x:U.x})},
  wsp(d){U.sel=null;act('cast',{id:+d.id,o:{free:1},wsp:1,xv:$('#xv')?.value})},
  free(d){const xv=$('#xv')?.value;U.sel=null;U.dlg=null;act('cast',{id:+d.id,o:{free:1},xv})},
  land(d){U.sel=null;U.dlg=null;act('land',{id:+d.id,pay:!!d.pay})},
  landb(d){U.sel=null;act('land',{id:+d.id,b:1})},
  put(d){U.sel=null;act('put',{id:+d.id})},
  reap(d){U.sel=null;act('put',{id:+d.id,r:1})},
  mv(d){U.sel=null;if(U.dlg?.sv&&--U.dlg.top<1)U.dlg=null;act('mv',{id:+d.id,z:d.z})},
  mvf(d){U.sel=null;act('mv',{id:+d.id,z:'gyf'})},
  tap(d){U.sel=null;act('tap',{id:+d.id,pl:d.pl})},
  adj(d){U.adj=(U.adj||0)+ +d.n;render()},
  ctr(d){const k=$('#mk')?.value||'p1';act('ctr',{id:+d.id,k,n:+d.n});U.mk=k;U.sel=+d.id;U.mo=1;render()},
  tmp(d){act('tmp',{id:+d.id})},
  dmg(d){act('dmg',{id:+d.id,n:+d.n})},
  steal(d){U.sel=null;act('steal',{id:+d.id})},
  cpy(d){act('cpy',{id:+d.id})},
  abil(d){const w0=where(+d.id),i=w0.c,p=ME(),of=j=>where(j.id)?.z==='gy'?gyAb(j):abils(j),F=of(i).filter(f=>f.tr===d.tr),X={x:U.x??undefined},a=abil(p,i,F[0],X);if(!a)return;const c=card(i);
    askCost(a.ex||{},i.id,c.n+': '+F.map(fxT).join(', '),g=>{U.sel=null;const x=U.x??undefined;U.x=null;act('abil',{id:i.id,tr:d.tr,g,x})})},
  gyc(d){const i=where(+d.id).c,q=gyCast(ME(),i);if(!q)return;askCost(q.ex||{},null,'Cast '+card(i).n+' from the graveyard',g=>{U.sel=null;U.dlg=null;act('gyc',{id:i.id,g})})},
  cycle(d){const i=where(+d.id).c,f=card(i).fx.find(f=>f.tr===d.tr),[m,e]=f.tr.slice(1).split('|');askCost(extras(e),i.id,'Cycling',()=>{U.sel=null;const x=U.x??undefined;U.x=null;act('cycle',{id:i.id,tr:d.tr,x})})},
  emerge(d){const i=where(+d.id).c;askCost({sac:{flt:'Creature',n:1}},null,`Emerge: sacrifice a creature, ${card(i).n} then costs less by its mana value`,g=>{const v=byId(g.S[0]),c=card(i);const was=v.tap;v.tap=1;const pl=planPay(ME(),c.c,-card(v).cmc);v.tap=was;if(!pl){U.note=`Even after sacrificing ${card(v).n} there isn’t enough mana.`;return render()}act('emerge',{id:i.id,g})})},
  altl(d){U.sel=null;act('altl',{id:+d.id})},
  flip(d){act('flip',{id:+d.id})},
  tr(d){const t=ME().tr.find(x=>x.id===+d.id);if(!t)return;
    if(t.f.pay){const src=byId(t.s)||t.src;if(t.f.pay[0]==='^'&&!t.f.tgs){U.mode={k:'pk',t,f:t.f,n:t.n,ids:[],sp:multi(t)};U.sel=null;return render()}
      const q=payable(ME(),t.f,src);if(!q){cmd('trdrop',{t:t.id,g:1});return go()}
      return askCost(q.ex,t.s,t.n+': '+costT(...t.f.pay.split('|')),g=>act('trpay',{t:t.id,g,tgs:t.f.tgs}))}
    if(t.f.op==='?')return act('trdrop',{t:t.id});
    if('vw'.includes(t.f.op)){const n=tnum(t)||1;U.dlg={p:HU,z:'lib',top:n,sv:t.f.op};cmd('trdrop',{t:t.id,peek:n});return render()}
    if('RU'.includes(t.f.op)){const q=num(t.f.a[t.f.op==='R'?0:1]||'1',ME(),{...t.it,id:t.s})||1;U.dlg={p:HU,z:'lib',fx:t.f,n:t.n,s:t.s,it:{...t.it,id:t.s},q,q0:q};cmd('trdrop',{t:t.id,peek:'all'});return render()}
    if(t.f.op==='Q'&&t.f.a[1]==='Y')return act('trq',{t:t.id});
    if(needT(t.f)){U.mode={k:'tgt',t,f:t.f,n:t.n};U.sel=null;return render()}act('tr',{t:t.id,n:$('#t'+t.id)?.value})},
  trx(d){U.mode=null;U.seen=G.lc;cmd('trdrop',{t:+d.id,g:1});U.hold=false;go()},trf(d){cmd('trfirst',{t:+d.id});U.done=null;go()},
  srch(d){const D=U.dlg,f=D.fx,i=where(+d.id)?.c;if(!i)return;const a={id:i.id,f,n:D.n,s:D.s};if(f.a[0]==='t')U.dlg=null;else if(--D.q<1){U.dlg=null;a.last=1}act('srch',a)},
  pm(d){act('pm',{p:U.pl,k:d.k,n:+d.n})},
  life(d){act('life',{p:U.pl,n:+d.n})},
  pool(d){const a=U.pl;act('pool',{k:d.k,n:+d.n});U.pl=a;render()},
  mill(){act('mill',{p:U.pl})},odisc(){act('odisc',{p:U.pl})},odraw(){act('odraw',{p:U.pl})},
  zone(d){U.pl=null;U.more=0;U.sel=null;U.dlg={p:+d.p,z:d.z};if(NET.srv&&d.z==='lib'&&+d.p===HU&&!netWatch())return cmd('peek',{n:'all'});render()},
  dclose(){const x=U.dlg;if(x?.z==='pick')return H.cancel();U.dlg=null;U.sel=null;if(x?.z==='lib'&&x.p===HU){if(!NET.srv){if(!x.top)cmd('shuf',{q:1})}else if(G.pk?.[HU]!=null)cmd(G.pk[HU]==='all'?'shuf':'unpeek',{q:1})}if(x?.fx||x?.sv)return go();render()},
  more(){U.more=U.more?0:1;U.cc=0;U.sel=U.pl=null;U.mo=0;render()},showlog(){U.more=0;U.dlg={z:'log'};render()},
  draw1(){act('draw1')},mymill(){act('mymill')},shuf(){act('shuf')},
  scry(){U.more=0;U.dlg={p:HU,z:'lib',top:(U.dlg?.top||0)+1};cmd('peek',{n:U.dlg.top});render()},die(){act('die')},untapall(){act('untapall')},
  tok(){const v=$('#tokn').value.trim(),q=Math.max(1,+$('#tokq').value||1);if(!v)return;const e=U.tl.find(x=>x[0].toLowerCase()===v.toLowerCase());act('tok',{v,q,e:e?e[1]:null})}
};
const pv=$('#pv');
// large view: in the detail area, floating in dialogs, by long press on a phone
const cOf=id=>{const w=where(id);return w?w.c:G?.stack.find(s=>s.c.id===id)?.c};
function hover(e){
  const c=e.target.closest?.('.c');if(U.view!=='game'||!matchMedia('(hover:hover)').matches)return;
  if(c&&c.closest('.dlg')&&c.classList.contains('im')){const r=c.getBoundingClientRect();pv.src=c.querySelector('img')?.src||'';pv.style.left=(r.right+312<innerWidth?r.right+10:Math.max(6,r.left-310))+'px';pv.style.top=Math.max(6,Math.min(innerHeight-430,r.top-60))+'px';pv.style.display='block';return}
  pv.style.display='none';const h=$('#hov'),id=c&&!c.closest('.det')&&+c.dataset.id;if(!h)return;
  if(U.mode?.k==='tgt'){const i=id&&byId(id),v=i&&okT(i)?id:null;if(v!==U.hv){U.hv=v;AR=rel();arrows()}}
  if(!id||id<0||id===U.sel&&!U.mode||c?.closest('.det')&&$('.det .opt')){if(U.hc){U.hc=null;h.innerHTML='';h.className=''}return}
  if(U.hc===id)return;const i=cOf(id);if(!i)return;U.hc=id;h.innerHTML=cinfo(i);h.className='on'}
document.addEventListener('error',e=>{if(e.target.dataset?.q)imgErr(e.target)},true);document.addEventListener('load',e=>{if(e.target.dataset?.q)imgOk(e.target)},true);app.addEventListener('mouseover',hover);app.addEventListener('mouseleave',()=>{const h=$('#hov');U.hc=null;if(h){h.innerHTML='';h.className=''}pv.style.display='none'});
let lp=null,lpd=0;const lpx=()=>{clearTimeout(lp)};
app.addEventListener('pointerdown',e=>{lpd=0;if(e.pointerType==='mouse'||U.view!=='game')return;const c=e.target.closest('.c'),i=c&&cOf(+c.dataset.id);if(!i)return;lpx();lp=setTimeout(()=>{lpd=1;const b=document.createElement('div');b.className='full';b.innerHTML=cinfo(i);b.onclick=()=>b.remove();document.body.append(b)},420)});
for(const n of['pointerup','pointercancel','scroll'])addEventListener(n,lpx,true);addEventListener('pointermove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>6)lpx()});app.addEventListener('contextmenu',e=>{if(lpd||e.target.closest('.c')&&!matchMedia('(hover:hover)').matches)e.preventDefault()});
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(U.view==='game'&&!document.activeElement?.matches('input,textarea'))render()},120)});
app.addEventListener('scroll',()=>{if(U.view==='game')requestAnimationFrame(()=>{arrows();place()})},true);
const save=()=>LS.set('setup',S);
let lc={t:0,id:null};
function quick(id){if(U.mode||G.prompts.length||U.dlg)return false;const w=where(id);if(!w||w.p.i!==HU)return false;const c=card(w.c);
  if(w.z==='hand'||w.z==='cmd'||xpL(ME()).some(x=>x.id===id)){if(c.land){if(G.mine&&ME().land<landMax(ME())){H.land({id});return true}}else if(kann(w.c)&&!(K(c,'C','S').length&&!(G.stack.at(-1)?.p>0))){H.cast(canCast(ME(),w.c)?{id}:{id,aw:altJ(w.c)});return true}}
  else if(w.z==='bf'){U.sel=null;H.tap({id});return true}return false}
app.addEventListener('click',e=>{if(lpd){lpd=0;return}const b=e.target.closest('[data-a]'),n=performance.now();
  if(!b){if(U.view==='game'&&!e.target.closest('#pop,summary,input,select,label')&&(U.sel!=null||U.pl!=null||U.more))H.close();return}
  if(b.disabled)return;const d=b.dataset;if(netWatch()&&!NETVIEW.has(d.a))return;
  if(U.view==='game'&&d.a==='sel'&&lc.id===+d.id&&n-lc.t<380){const id=lc.id;lc={t:0,id:null};if(!quick(id)){U.sel=id;render()}return}
  lc=d.a==='sel'&&!U.mode&&!U.dlg&&!G?.prompts.length?{t:n,id:+d.id}:{t:0,id:null};H[d.a](d)});
document.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&U.view==='game'&&!netWatch()&&!U.dlg&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=e.target;if(t.matches('input,select,textarea,summary,a')||t.matches('button:focus-visible:not(.mb)'))return;const b=$('.mb');if(!b||b.disabled||['end','again','keep','dueyes','dueno','taxno','deny'].includes(b.dataset.a))return;e.preventDefault();b.click();return}
  if(e.key==='Escape'&&U.view==='setup'){if(U.imp)H.impx();else if(U.chk)H.chkx()}if(e.key==='Escape'&&U.view==='game'){if($('.full'))$('.full').remove();else if(U.mode?.k==='pk'||U.mode?.k==='mo')return;else if(U.sel!=null||U.pl!=null||U.more)H.close();else if(U.mode)H.cancel();else if(U.dlg)H.dclose()}});
app.addEventListener('change',e=>{const t=e.target,c=t.dataset.c,j=t.dataset.j;if(!c||c==='flt')return;
  if(c==='opt'){S[t.id]=t.value;theme();if(U.view==='game'){save();U.more=0;if(t.id==='theme')return render();return go()}}
  else if(c==='impf'){const f=t.files[0];if(f)f.text().then(x=>{const r=DIO.read(x,f.name);U.imp.t=r.t;if(!U.imp.n)U.imp.n=r.name;$('#impt').value=x;$('#impn').value=U.imp.n;impUpd()});return}
  else if(c==='impc'){U.imp.c=t.value;return impUpd()}
  else if(c==='xv'){U.x=Math.max(0,+t.value||0);return render()}
  else if(c==='grp'){S.grp={...(S.grp||{}),[t.dataset.g]:t.value.replace(/[<>&"]/g,'').trim()};U.gop=1;save();render();return}
  else if(c==='name'){S.names=[...(S.names||['','','',''])];S.names[j]=t.value.replace(/[<>&"]/g,'').trim();LS.set('setup',S);return}
  else if(c==='seat')S.seats[j]=t.value;
  else return;
  save();render()});
// ---------- Online play: only when the page comes from the self-hosted server (server/, /ws) ----------
// Lobby: a table with a 6-letter code and up to 4 seats; everyone picks a deck and says they are ready, the host may add
// computer opponents and starts the game. The token from 'welcome' stays in sessionStorage, so a reload takes the seat back.
// Game: the server runs it (server/game.mjs). This browser gets its own view of the game ('view': other hands and the
// libraries face down), draws it from its own seat (HU), and sends what its player does as commands (CM, 'act').
// Only the player whose decision it is (owner()) can act; everyone else watches.
const ON={avail:false,tab:LS.get('ontab','solo'),ws:null,st:'off',me:null,tok:null,fresh:null,room:null,err:'',pend:null,code:'',name:'',try:0,ping:null,again:null,dk:'',ai:'',busy:false};
const NET={srv:false,wait:false,seq:0,fin:false};
const onSS={get(){try{return sessionStorage.getItem('ctt.ontok')}catch{return null}},set(v){try{v?sessionStorage.setItem('ctt.ontok',v):sessionStorage.removeItem('ctt.ontok')}catch{}}};
const onName=()=>(ON.name||LS.get('onname','')||S.names?.[0]||'').trim();
// invite link; a host who opened the page as localhost gets the computer's network address instead, which friends can open
const onLink=c=>{const l=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&ON.lan?.[0];return(l?`${location.protocol}//${ON.lan[0]}${location.port?':'+location.port:''}`:location.origin)+location.pathname+'?table='+c};
const onMeSeat=()=>ON.room?.seats.find(s=>s.id===ON.me);
const onHost=()=>!!ON.room&&ON.room.host===ON.me;
const onDeckOk=k=>!!k&&getDeck(k).n>=40;
// why the host can't start yet ('' = everything is fine)
function onWhy(){const R=ON.room;if(!R)return'';const P=R.seats,n=P.length+R.ai.length;
  if(n<2)return'Invite someone with the link, or add a computer opponent.';
  if(P.some(s=>!s.online))return'Someone at the table has lost the connection.';
  if(!onDeckOk(S.seats[0]))return'Choose your deck.';
  const w=P.filter(s=>s.id!==ON.me&&!s.ready);return w.length?`Waiting until ${w.map(s=>esc(s.name)).join(', ')} ${w.length>1?'are':'is'} ready.`:''}
function onTabs(){const t=(k,l)=>`<button class="ontab${ON.tab===k?' on':''}" data-a="ontab" data-k="${k}" role="tab" aria-selected="${ON.tab===k}">${l}</button>`;
  return`<div class="ontabs" role="tablist">${t('solo','Solo against the computer')}${t('online','Online with friends')}</div>`}
function onPage(){
  if(!ON.avail)return onNoServer();
  const R=ON.room,N=esc(onName()),st=ON.st==='conn'?'Connecting …':ON.st==='lost'?'Connection lost, reconnecting …':'';
  const msg=`<p class="dim s" aria-live="polite">${ON.err?`<b class="bad">${esc(ON.err)}</b> `:''}${st}</p>`;
  const last=!R&&LS.get('onlast',null),back=last&&last.tok!==ON.tok&&Date.now()-last.at<3*3600e3&&/^[A-Z0-9]{6}$/.test(last.code)?last:null;
  if(!R)return`<section id="onl" class="onl">${back?`<div class="oncard onback"><h2>Back to table ${esc(back.code)}?</h2><p class="dim s">You were at this table in another window. If the game is still running, you get your seat back.</p><div class="row"><button class="b p" data-a="onback">Return to the table</button><button class="b" data-a="onforget">No, thanks</button></div></div>`:''}<p>Everyone plays in their own browser. One of you opens a table and sends the link, the others join.</p>
  <label class="onn">Your name<input id="onn" data-c="onn" maxlength="24" autocomplete="nickname" value="${N}" placeholder="Name"></label>
  <div class="onchoice"><div class="oncard"><h2>New table</h2><p class="dim s">You become the host: you can add computer opponents and you start the game.</p><button class="b p" data-a="onnew"${ON.st==='conn'?' disabled':''}>Open a table</button></div>
  <div class="oncard"><h2>Join a table</h2><label>Code from the invitation<input id="onc" data-c="onc" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(ON.code)}" placeholder="ABC234"></label><button class="b p" data-a="onjoin"${ON.st==='conn'?' disabled':''}>Join</button></div></div>${msg}</section>`;
  const me=onMeSeat(),host=onHost(),free=4-R.seats.length-R.ai.length,mine=S.seats[0],ok=onDeckOk(mine);
  const who=s=>`${esc(s.name)}${s.id===ON.me?' <span class="dim">(you)</span>':''}${s.id===R.host?' <span class="tag">host</span>':''}`;
  const state=s=>!s.online?'<span class="bad">offline</span>':s.ready||s.id===R.host&&s.deck?'<span class="gd">ready</span>':s.deck?'<span class="dim">choosing …</span>':'<span class="dim">no deck yet</span>';
  const rows=R.seats.map(s=>`<li><span class="onw">${who(s)}</span><span class="ond">${s.deck?esc(s.deck):'—'}</span><span class="ons">${s.id===R.host?(s.deck?'<span class="gd">starts the game</span>':'<span class="dim">no deck yet</span>'):state(s)}</span></li>`)
    .concat(R.ai.map((a,i)=>`<li class="ai"><span class="onw">${esc(a.name)} <span class="tag">computer</span></span><span class="ond">${esc(a.deck)}</span><span class="ons">${host?`<button class="b s" data-a="ondelai" data-i="${i}">Remove</button>`:'<span class="gd">ready</span>'}</span></li>`))
    .concat(Array.from({length:free},()=>`<li class="free"><span class="onw dim">Free seat</span></li>`)).join('');
  const aiSel=`<select id="onaik" data-c="onai" aria-label="Deck of the computer opponent">${deckGroups().map(([g,L])=>`<optgroup label="${esc(g)}">${L.map(x=>`<option value="${esc(x)}"${x===(ON.ai||mine)?' selected':''}>${esc(dname(x))}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const sel=(id,l,o)=>`<label>${l}<select id="${id}" data-c="opt">${o.map(([v,t])=>`<option value="${v}"${S[id]===v?' selected':''}>${t}</option>`).join('')}</select></label>`;
  const why=onWhy();
  return`<section id="onl" class="onl onr2">
  <div class="onhead"><h2>Table ${esc(R.code)}</h2><button class="b s" data-a="onleave">Leave table</button></div>
  ${free?`<div class="onrow"><label class="grow">Invite friends with this link<input id="onlink" readonly value="${esc(onLink(R.code))}"></label><button class="b" data-a="oncopy">Copy link</button></div>${/^(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)?'<p class="dim s">This link works for friends in the same network (the same Wi-Fi). For friends elsewhere the server needs a public address: see “Self-hosting” in the README (a free tunnel takes one command).</p>':''}`:''}
  <h3>Players</h3><ol class="onp">${rows}</ol>
  <h3>Chat</h3>${chatBox('chin')}
  ${host&&free?`<div class="onrow onaddai"><label class="grow">Add a computer opponent${aiSel}</label><button class="b" data-a="onaddai">Add</button></div>`:''}
  <div class="onme"><div class="seats one">${seat(0,{on:1})}</div>
  <div class="ongo">${host?`<h3>Start</h3>${R.ai.length?sel('lvl','Computer opponents play',[['0','Relaxed, simple turns'],['1','Normal, thinks ahead'],['2','Ruthless, looks for the best play']]):''}${sel('mull','Mulligans',[['cmd','Commander rule (only the first is free)'],['free','Always free, for everyone']])}${sel('clock','Time per decision',[['180','3 minutes'],['60','1 minute'],['600','10 minutes'],['0','No limit']])}
    <button class="b p big" data-a="onstart"${why||ON.busy?' disabled':''}>${ON.busy?'Dealing …':'Start game'}</button><p class="dim s">${why||'Everyone is ready.'}</p>`
    :`<h3>Ready?</h3><p class="dim s">${ok?'When you are happy with your deck, say so. The host starts the game once everyone is ready.':'Choose a deck with at least 40 cards first.'}</p>
    <button class="b ${me?.ready?'':'p '}big" data-a="onready"${ok?'':' disabled'}>${me?.ready?'Not ready after all':'I’m ready'}</button><p class="dim s">${me?.ready?`Waiting for ${esc(R.seats.find(s=>s.id===R.host)?.name||'the host')} to start the game.`:''}</p>`}
  <label class="onn">Your name<input id="onn" data-c="onn" maxlength="24" autocomplete="nickname" value="${N}"></label></div></div>${msg}</section>`}
// the page did not come from the game server (GitHub Pages, a file from disk): explain how to get there
function onNoServer(){const file=location.protocol==='file:';
  return`<section id="onl" class="onl"><p>Online games run on a small server that one of you starts on their computer. ${file?'This page was opened as a file':'This page comes from a site without that server'}, so it cannot open a table itself: open the page from the server instead.</p>
  <div class="onchoice"><div class="oncard"><h2>Go to a server</h2><label>Server address<input id="onsrv" maxlength="200" autocomplete="url" spellcheck="false" value="${esc(ON.srv||LS.get('onsrv',''))}" placeholder="http://192.168.1.20:8080"></label><button class="b p" data-a="onsrvgo">Open</button><p class="dim s">The server shows its address when it starts. An invite link from a friend (ending in ?table=ABC234) works directly, too.</p>${ON.err?`<p class="s"><b class="bad">${esc(ON.err)}</b></p>`:''}</div>
  <div class="oncard"><h2>Start your own server</h2><ol class="s onsteps"><li>Install <b>Bun</b> from bun.sh (one command, free).</li><li>In the game folder, double-click <b>start-server.cmd</b> (Windows) or run <code>bun start</code>.</li><li>Open the address it shows and choose <b>Online with friends</b>. Friends in the same network use the other address it shows; for friends elsewhere see the README.</li></ol></div></div></section>`}
// table chat: a box on the table page, a panel next to the bar during the game
function chatLines(){const L=ON.chat||[];return L.length?L.map(x=>`<p class="${x.me?'me':''}"><b>${esc(x.from)}</b> ${esc(x.text)}</p>`).join(''):'<p class="dim">No messages yet.</p>'}
function chatBox(id){return`<div class="chat"><div class="chl" aria-live="polite">${chatLines()}</div><div class="chr"><input class="chin"${id?` id="${id}"`:''} maxlength="300" autocomplete="off" placeholder="Message to the table" aria-label="Message to the table"><button class="b s" data-a="chsend">Send</button></div></div>`}
function chatSend(inp){const t=(inp?.value||'').trim();if(!t)return;onSend({t:'chat',text:t});inp.value=''}
function chatDraw(){
  for(const l of document.querySelectorAll('.chat .chl')){l.innerHTML=chatLines();l.scrollTop=l.scrollHeight}
  if(G?.net&&U.view==='game')netBar()}
function chatPanel(){let p=$('#chatp');if(!ON.chOpen||!G?.net||U.view!=='game'){p?.remove();return}
  if(!p){p=document.createElement('div');p.id='chatp';p.innerHTML=chatBox();document.body.append(p);
    p.addEventListener('click',e=>{if(e.target.closest('[data-a=chsend]'))chatSend(p.querySelector('.chin'))});
    p.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();chatSend(e.target)}else if(e.key==='Escape')H.chtoggle()});
    setTimeout(()=>p.querySelector('.chin')?.focus())}
  const l=p.querySelector('.chl');l.innerHTML=chatLines();l.scrollTop=l.scrollHeight}
// redraws only the online part, so typing elsewhere on the page is not interrupted
function onDraw(){if(U.view!=='setup'){netBar();return}const e=$('#onl');if(!e){if(ON.avail&&$('.setup'))render();return}
  if(e.contains(document.activeElement)&&document.activeElement.matches('select'))return; // an open menu would close
  const a=document.activeElement,id=a?.id,s=a?.selectionStart,t=a?.selectionEnd;e.outerHTML=onPage();onDeckSync();
  const n=id&&$('#'+id);if(n&&n.closest('#onl')){n.focus();try{n.setSelectionRange(s,t)}catch{}}}
// tells the table which deck this player brings, whenever it changes
function onDeckSync(){const R=ON.room;if(!R||R.playing)return;const k=S.seats[0];if(!onDeckOk(k))return;
  const d={label:dname(k).slice(0,80),text:deckText(k),c:S.lists[k]?.c||null},sig=d.label+'|'+d.c+'|'+d.text;if(sig===ON.dk)return;ON.dk=sig;onSend({t:'deck',...d})}
const onSend=m=>{if(ON.ws?.readyState===1)ON.ws.send(JSON.stringify(m))};
function onConnect(){
  if(ON.ws&&ON.ws.readyState<2)return;clearTimeout(ON.again);ON.fresh=null;
  const u=new URL('ws',location.href);u.protocol=location.protocol==='https:'?'wss:':'ws:';u.search='';
  let w;try{w=new WebSocket(u)}catch{ON.st='off';ON.err='Online play is not available here.';return onDraw()}
  ON.ws=w;if(ON.st!=='lost')ON.st='conn';onDraw();
  w.onmessage=e=>{if(ON.ws===w){let m;try{m=JSON.parse(e.data)}catch{return}onMsg(m)}};
  w.onclose=e=>{if(ON.ws!==w)return;ON.ws=null;clearInterval(ON.ping);
    if(e.code===4000){ON.st='off';ON.room=null;ON.err='This seat was taken over in another tab or window.';return onDraw()}
    if(ON.room||ON.pend){ON.st='lost';ON.try++;ON.again=setTimeout(onConnect,Math.min(15000,1000*2**Math.min(ON.try,4)))}
    else ON.st='off';
    onDraw()}}
const onClose=()=>{onSS.set(null);const w=ON.ws;ON.ws=null;clearInterval(ON.ping);w?.close(1000);ON.st='off'};
function onPend(){if(!ON.pend)return;const p=ON.pend;ON.pend=null;onSend({t:'hello',name:onName()});onSend(p)}
function onMsg(m){
  if(m.t==='welcome'){
    const old=onSS.get();
    if(old&&old!==m.token&&!ON.fresh){ON.fresh=m.token;return onSend({t:'resume',token:old})}
    ON.me=m.id;ON.tok=m.token;onSS.set(m.token);ON.st='ok';ON.try=0;
    clearInterval(ON.ping);ON.ping=setInterval(()=>onSend({t:'ping'}),45000);
    onPend();return onDraw()}
  if(m.t==='room'){const was=ON.room;ON.room=m;ON.err='';ON.code='';if(ON.tok)LS.set('onlast',{tok:ON.tok,code:m.code,at:Date.now()});if(!was)LS.set('ontab',ON.tab='online');
    if(!was||was.code!==m.code){ON.dk='';ON.chat=[];ON.unread=0}
    if(!m.playing&&G?.net&&U.view==='game'){netOff();U.view='setup';ON.tab='online';U.dlg=null;U.mode=null;scrollTo(0,0);ON.busy=false;return render()} // the host went back to the table
    if(!m.playing)ON.busy=false;
    if(G?.net&&U.view==='game')netBar();
    return onDraw()}
  if(m.t==='left'){ON.room=null;LS.del('onlast');onClose();return onDraw()}
  if(m.t==='decks')return netDeal(m);
  if(m.t==='view')return netGot(m);
  if(m.t==='chat'||m.t==='chatlog'){const L=m.t==='chat'?[m]:Array.isArray(m.lines)?m.lines:[];ON.chat=(m.t==='chat'?ON.chat||[]:[]).concat(L.filter(x=>x&&typeof x.text==='string').map(x=>({from:String(x.from||'?'),me:x.id===ON.me,text:x.text}))).slice(-30);
    if(m.t==='chat'&&m.id!==ON.me&&!ON.chOpen)ON.unread=(ON.unread||0)+1;return chatDraw()}
  if(m.t==='error'){
    if(m.code==='resume'){const lost=!!ON.room;ON.room=null;ON.tok=ON.fresh;ON.me=null;onSS.set(ON.fresh);ON.st='ok';ON.try=0;
      LS.del('onlast');ON.err=lost?'Your seat at the table was given up.':'That table no longer keeps a seat for you.';
      if(ON.pend)onPend();else onClose();
      return onDraw()}
    if(m.code==='act'&&NET.srv&&G?.net){NET.wait=false;U.note=m.msg;return netGo()} // the server refused an action
    ON.busy=false;ON.err=m.msg||'Something went wrong.';if(!ON.room&&ON.ws)onClose();return onDraw()}}
function onGo(p){
  const n=onName();if(!n){ON.err='Enter your name first.';onDraw();return $('#onn')?.focus()}
  ON.err='';ON.pend=p;if(ON.ws?.readyState===1&&ON.st==='ok')onPend();else onConnect();onDraw()}

// ---- the game over the network
// whose decision is it? null: nobody's, the holder lets the computer opponents play on
function owner(){
  if(!G||G.over)return null;
  if(G.prompts.length){const P=G.prompts[0];if(!(P.t==='block'&&G.stack.length))return P.h??0}
  const n=G.players.length,a=Math.max(0,G.active);
  for(let k=0;k<n;k++){const q=G.players[(a+k)%n];if(!q.ai&&!q.dead&&q.tr.length)return q.i}
  const it=G.stack.at(-1);if(it&&!it.ok)for(let k=1;k<=n;k++){const j=(it.p+k)%n;if(needMe(it,j))return j}
  if(G.mine)return G.mine-1;
  return null}
const onlineIds=()=>new Set((ON.room?.seats||[]).filter(s=>s.online).map(s=>s.id));
// a command to the server; the next view shows its result (or an error explains why it was refused)
function netSend(n,a){if(ON.ws?.readyState!==1){U.note='No connection to the server right now.';return render()}NET.wait=true;ON.ws.send(JSON.stringify({t:'act',n,a}));render()}
const netOff=()=>{NET.srv=false;NET.wait=false;NET.seq=0;NET.fin=false;clearTimeout(timer)};
// the host deals: the server builds the game from the decks at the table; this browser only looks up unknown cards first
async function netDeal(m){
  const mk=d=>{const x=parseDeck(d.text);if(d.c&&x.can.includes(d.c)&&x.cmd[0]!==d.c)setCmd(x,d.c);return x};
  const miss=[...new Set(m.players.flatMap(p=>mk(p.deck).unknown.map(u=>u.n)))];
  if(miss.length)await learnNew(miss);
  const want=new Set(miss.map(norm)),nm=e=>e.n??e.j?.f?.[0]?.name??'';
  onSend({t:'deal',learned:LV.filter(e=>want.has(norm(nm(e))))})}
// a view from the server: show it from our own seat; keep what the player is doing unless the view makes it moot
async function netGot(m){
  const g=m.g;if(!g?.players||!g.net||!Number.isInteger(m.seat))return;
  const miss=[...new Set(g.players.flatMap(p=>[...p.lib,...p.hand,...p.bf,...p.gy,...p.ex,...p.cmd]).concat(g.stack.map(s=>s.c)).map(i=>i?.k).filter(k=>k&&!find(k)))];
  if(miss.length){for(let n=0;lst.busy&&n<50;n++)await pause(200);await learnNew(miss)}
  if(m.seq<=NET.seq&&NET.srv)return; // an older view that arrived late
  const mine=NET.wait;NET.seq=m.seq;NET.wait=false;NET.srv=true;ON.busy=false;clearTimeout(timer);
  G=g;HU=m.seat;undo=[];NET.clk=g.clock?{s:g.clock.s,end:Date.now()+g.clock.left}:null;
  if(U.view!=='game'){U=U0();scrollTo(0,0);loadImg()}
  else{const D=U.dlg,M=U.mode;
    if(D&&!(D.z==='log'||D.z==='lib'&&D.p===HU&&G.pk?.[HU]!=null||!mine&&!D.fx&&!D.sv&&D.z!=='pick'))U.dlg=null;
    if(U.sel!=null&&(mine||!where(U.sel)))U.sel=null;
    if(M){const t=M.t&&M.t.id>=0&&ME().tr.find(x=>x.id===M.t.id);if(mine||M.k==='cost'||M.t&&M.t.id>=0&&!t)U.mode=null;else if(t){M.t=t;M.f=t.f;if(M.k==='pk')M.sp=multi(t)}}}
  netGo()}
// what this browser shows now: the player's own decision, or the table while others decide
function netGo(){
  clearTimeout(timer);U.hv=null;if(!G)return;
  if(G.over){if(!NET.fin){NET.fin=true;finish()}U.wait='over';return render()}
  if(NET.wait||owner()!==HU){U.wait=null;U.run=null;return render()}
  const p=ME(),t=p.tr[0],P=G.prompts[0];
  if(P&&!(P.t==='block'&&G.stack.length)){U.wait='prompt';return render()}
  if(t){
    if(U.mode||U.dlg?.sv||U.dlg?.fx){U.wait='ask';return render()}
    const k=ask(t);U.ask=k;U.run={id:t.id};
    if(k==='-')return cmd('trdrop',{t:t.id,g:1});
    if(!k)return cmd('tr',{t:t.id}); // the server leaves these to us only when it sees a choice we don't (e.g. muted prompts)
    if(k==='tgt'){U.mode={k:'tgt',t,f:t.f,n:t.n};U.sel=null;if(isGy(t.f))U.dlg={z:'pick'};
      if((t.f.op==='F'&&t.f.a[0]==='C'||t.f.op==='mc')&&t.f.me==null){U.mode.st='me';if(!p.bf.some(i=>okT(i))){U.mode=null;return cmd('trdrop',{t:t.id})}}}
    if(k==='multi'){U.mode={k:'pk',t,f:t.f,n:t.n,ids:[],sp:multi(t)};U.sel=null}
    if(k==='mo'){const x=t.f.a[0];U.mode={k:'mo',t,ids:[],mx:Math.min(+x||1,t.opts.length)};U.sel=null}
    U.wait='ask';return render()}
  U.run=null;const it=G.stack.at(-1);
  U.wait=it&&!it.ok&&needMe(it)?'stack':G.mine?'main':null;render()}
// the bar above the table: whose turn, and leaving the game
function netBar(){
  let b=$('#netbar');const de=document.documentElement.style;if(!G?.net||U.view!=='game'){if(b){b.remove();de.removeProperty('--nbh')}chatPanel();return}
  if(!b){b=document.createElement('div');b.id='netbar';b.setAttribute('aria-live','polite');document.body.prepend(b);b.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a&&H[a])H[a]()})}
  const o=owner(),nm=k=>esc(G.players[k]?.name||'?'),off=o!=null&&!onlineIds().has(G.net.ids[o]);
  const t=G.over?(onHost()?'The game is over.':`The game is over. ${esc(ON.room?.seats.find(s=>s.id===ON.room.host)?.name||'The host')} can open the table again.`)
    :G.players[HU]?.away?`<b>${G.players[HU].away===2?'Your connection was lost.':'Your time ran out.'}</b> The computer is playing for you.`+' <button class="b s p" data-a="netback">Take my seat back</button>'
    :NET.wait?'Sending …':o===HU?'<b>Your decision</b>':o!=null?`Waiting for <b>${nm(o)}</b>${off?' (connection lost, the seat is kept for a while)':''} …`:'The computer opponents are playing …';
  const ck=NET.clk&&NET.clk.s===o&&!G.over&&!NET.wait&&!G.players[HU]?.away?Math.max(0,Math.ceil((NET.clk.end-Date.now())/1000)):null;clearTimeout(NET.tk);if(ck!=null&&ck>0)NET.tk=setTimeout(netBar,1000);
  b.className=o===HU?'me':'';
  b.innerHTML=`<span>Online · table ${esc(G.net.code||ON.room?.code||'')}</span><span class="nt">${t}${ck!=null?` <span class="${ck<=20?'bad':'dim'}" title="Time for this decision; after that the computer plays for ${o===HU?'you':nm(o)}">${Math.floor(ck/60)}:${String(ck%60).padStart(2,'0')}</span>`:''}</span>${onHost()?(G.over?'<button class="b s p" data-a="onend">Back to the table</button>':'<button class="b s" data-a="onstop">End game</button>'):''}<button class="b s${ON.chOpen?' p':''}" data-a="chtoggle" aria-expanded="${!!ON.chOpen}">Chat${ON.unread?` <span class="tag">${ON.unread}</span>`:''}</button><button class="b s" data-a="onquit">Leave</button>`;de.setProperty('--nbh',b.offsetHeight+'px');if(scrollY)scrollTo(0,0);chatPanel()}
// what someone who is only watching may click: look at cards, zones, the log and the menu
const NETVIEW=new Set(['onstop','ft','sel','zone','dclose','pl','more','close','showlog','noop','onend','onquit','lands','setup']);
// only the player whose decision it is can act; everyone else (and that player while a command is on its way) watches
const netWatch=()=>!!(G?.net&&U.view==='game'&&(!NET.srv||NET.wait||G.over||owner()!==HU));

Object.assign(H,{
  ontab(d){ON.tab=d.k;LS.set('ontab',d.k);ON.err='';render()},
  onsrvgo(){let v=($('#onsrv')?.value||'').trim();if(!v){ON.err='Enter the address the server shows, e.g. http://192.168.1.20:8080';return render()}
    if(!/^https?:\/\//i.test(v))v='http://'+v;let u;try{u=new URL(v)}catch{ON.err='That is not a web address.';return render()}
    LS.set('onsrv',u.origin);if(!u.search&&u.pathname==='/')u.search='?online';location.href=u.href},
  onnew(){onGo({t:'create'})},
  onjoin(){const c=ON.code.trim().toUpperCase();if(!/^[A-Z0-9]{6}$/.test(c)){ON.err='The code has 6 letters and digits.';onDraw();return $('#onc')?.focus()}onGo({t:'join',code:c})},
  onleave(){onSend({t:'leave'})},
  onback(){const l=LS.get('onlast',null);if(!l?.tok)return;onSS.set(l.tok);ON.fresh=null;const w=ON.ws;ON.ws=null;w?.close(1000);ON.st='off';onConnect()},
  onforget(){LS.del('onlast');onDraw()},
  onready(){const me=onMeSeat();onDeckSync();onSend({t:'ready',on:!me?.ready})},
  onaddai(){const k=$('#onaik')?.value;if(!onDeckOk(k)){ON.err='This deck has fewer than 40 cards.';return onDraw()}onSend({t:'addai',name:dname(k).split(',')[0].slice(0,24),label:dname(k).slice(0,80),text:deckText(k),c:S.lists[k]?.c||null})},
  ondelai(d){onSend({t:'delai',i:+d.i})},
  onstart(){if(onWhy())return;onDeckSync();ON.busy=true;ON.err='';onSend({t:'start',opts:{lvl:S.lvl||'1',mull:S.mull||'cmd',stop:S.stop||'smart',clock:S.clock||'180'}});onDraw()},
  onend(){onSend({t:'end'})},
  onstop(){if(confirm('End this game for everyone and go back to the table?'))onSend({t:'end'})},
  netback(){netSend('back',{})},
  chtoggle(){ON.chOpen=!ON.chOpen;if(ON.chOpen)ON.unread=0;netBar()},
  chsend(){chatSend($('#onl .chin'))},
  onquit(){if(!G?.over&&!confirm('Leave this online game? Your seat is played by the computer from then on.'))return;netOff();onSend({t:'leave'});G=null;U.view='setup';ON.tab='online';netBar();render()},
  async oncopy(){const l=$('#onlink');if(!l)return;try{await navigator.clipboard.writeText(l.value);const b=$('[data-a=oncopy]');if(b)b.textContent='Copied'}catch{l.focus();l.select()}}});
app.addEventListener('input',e=>{const t=e.target;if(t.id==='onsrv'){ON.srv=t.value;return}if(t.id==='onc'){const v=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(v!==t.value)t.value=v;ON.code=v}else if(t.id==='onn')ON.name=t.value});
app.addEventListener('change',e=>{const t=e.target;if(t.id==='onaik'){ON.ai=t.value;return}if(t.id!=='onn')return;const n=t.value.replace(/\s+/g,' ').trim().slice(0,24);ON.name=n;LS.set('onname',n);if(ON.room&&n)onSend({t:'hello',name:n})});
app.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.classList?.contains('chin')){e.preventDefault();chatSend(e.target)}else if(e.target.id==='onsrv'){e.preventDefault();H.onsrvgo()}else if(e.target.id==='onc'){e.preventDefault();H.onjoin()}else if(e.target.id==='onn'&&!ON.room){e.preventDefault();ON.code?H.onjoin():H.onnew()}});
// the online tab is offered only if this page's server answers /healthz (GitHub Pages and a file opened from disk do not)
(async()=>{if(!/^https?:$/.test(location.protocol))return;
  let j;try{const r=await fetch(new URL('healthz',location.href),{cache:'no-store'});j=r.ok&&await r.json();if(j?.status!=='ok')return}catch{return}
  ON.avail=true;ON.lan=Array.isArray(j.lan)?j.lan.filter(x=>typeof x==='string'&&/^[\d.]+$/.test(x)):null;const sp=new URLSearchParams(location.search),q=sp.get('table');if(sp.has('online'))ON.tab='online';
  if(q&&/^[A-Za-z0-9]{6}$/.test(q)){ON.code=q.toUpperCase();ON.tab='online'}if(q||sp.has('online'))history.replaceState(null,'',location.pathname);
  if(onSS.get()){ON.tab='online';onConnect()}if(U.view==='setup'&&$('.setup'))render()})();
/*LEARN*/
/*TABLE*/
/*PLUS*/
/*MENU*/
let soon2;
app.addEventListener('input',e=>{const t=e.target;if(t.dataset.c==='flt'){if(U.mode?.k==='pk')U.mode.flt2=t.value;else U.dlg.f=t.value;render()}if(t.dataset.c==='impt'){U.imp.t=t.value;clearTimeout(soon2);soon2=setTimeout(()=>U.imp&&impUpd(),200)}if(t.dataset.c==='clt'){U.chk.txt=t.value;clearTimeout(soon2);soon2=setTimeout(()=>{if(U.chk)$('#clr').innerHTML=clRes()},250)}if(t.dataset.c==='impn')U.imp.n=t.value});
if(window.CARDS)(async()=>{
  try{
    const b=Uint8Array.from(atob(window.CARDS),c=>c.charCodeAt(0));
    loadDB(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());window.CARDS=null;{const B=atob(window.IDS),hx=n=>{let s='';for(let j=0;j<16;j++)s+=B.charCodeAt(n+j).toString(16).padStart(2,'0');return s.replace(/^(.{8})(.{4})(.{4})(.{4})(.+)$/,'$1-$2-$3-$4-$5')};UID.get=n=>{const i=NIX.get(n);if(i==null)return;const s=hx(i*16);return/^0{8}-/.test(s)?undefined:s};const NIX=new Map(NAMES.map((n,i)=>[n,i]))}for(const e of LV)try{teach(e)}catch(x){console.warn('Skipped learned card',x)}
    for(const k of S.seats)if(k&&!PRE[k]&&!S.lists[k]&&!arkD(arkId(k)))S.seats[S.seats.indexOf(k)]='';if(!S.seats[0])S.seats[0]='shil';
    render();
  }catch(e){app.innerHTML='<p style="padding:24px">The card data could not be loaded. Please reload the page or use a current browser.</p>';console.error(e)}
})();
