// ---------- State ----------
let G=null,RND=Math.random,HU=0; // HU: the human seat this browser plays (online games switch it)
const rnd=()=>stepRandom(),pick=a=>a[Math.floor(rnd()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Derived views belong to the exact card definition, never to its printed name.
const crewViews=new WeakMap(),blankViews=new WeakMap();
function crv(c){
  if(!crewViews.has(c))crewViews.set(c,Object.assign({},c,{cr:true,t:/Creature/.test(c.t)?c.t:c.t+(c.t.includes('Artifact')?'':' Artifact')+' Creature'+(c.p==null?' Construct':''),p:c.p??'4',q:c.q??'4'}));
  return crewViews.get(c);
}
function withoutAbilities(c){
  if(!blankViews.has(c))blankViews.set(c,{...c,fx:[],kw:'',mana:null,aN:false,aL:null,
    aT:false,aP:false,aM:false,aH:false,aD:false,gR:false,aG:false,gE:false,nos:null,unl:0,qn:null,tcr:false});
  return blankViews.get(c);
}
const animationViews=new WeakMap(),anv=(c,s)=>{if(!animationViews.has(c))animationViews.set(c,new Map());const anC=animationViews.get(c),k=s;if(!anC.has(k)){const[p,q,kw,t,col]=s.split('~');anC.set(k,Object.assign({},c,{cr:true,p,q,kw:c.kw+kw,t:t?.[0]==='='?[...new Set([...c.t.split(' ').filter(x=>['Legendary','Snow','World'].includes(x)),...t.slice(1).split(' ').filter(x=>x==='Legendary'),'Creature',...t.slice(1).split(' ')])].join(' ').trim():c.t+(c.cr?'':' Creature')+(t&&t!=='*'?' '+t:'')},col?{col:col==='C'?'':col}:{},t==='*'?{chg:true}:{},t?.[0]==='='&&c.loy!=null?{loy:undefined}:{}))}return anC.get(k)}; // P~Q~keywords~types~colors; types with = in front replace the old ones (a planeswalker isn't one meanwhile: damage costs no loyalty)
const noC=new Map(),nocv=c=>{if(!noC.has(c))noC.set(c,Object.assign({},c,{cr:false,p:null,q:null,t:(c.leg?'Legendary ':'')+'Artifact',mana:{c:'U',n:'1',f:''}}));return noC.get(c)};
// CR 613.5: an effect begun in layer 4 still sets base P/T in 7b,
// even if its source loses abilities in layer 6.
const globalRules=new Map([['Opalescence','opal'],['Humility','hum'],
  ['Life and Limb','limb'],['Blood Moon','moon'],['Magus of the Moon','moon']]);
const opalViews=new WeakMap(),mountainViews=new WeakMap(),limbViews=new WeakMap();
function refreshLayers(){
  let rules;
  for(const s of all()){
    if(!globalRules.has(s.k)||s.vr==='fd'||s.copyDown||s.t!=null&&!s.ck||s.t2!=null)continue;
    const kind=globalRules.get(s.k);
    if(!kind)continue;
    const stamp=s.layerStamp||0;
    rules??={opal:[],hum:-1,moon:null};
    if(kind==='limb')rules.limb=Math.max(rules.limb??-1,stamp);
    if(kind==='opal')rules.opal.push({id:s.id,stamp});
    if(kind==='hum')rules.hum=Math.max(rules.hum,stamp);
    if(kind==='moon')rules.moon=Math.max(rules.moon??-1,stamp);
  }
  G.layers=rules;
}
function opalStamp(i,c){
  // Enchanted Evening makes it an enchantment: i.wear is added to the card only after this view
  if(c.aura||!c.t.includes('Enchantment')&&!i.wear?.some(w=>/(^| )Enchantment( |,)/.test(w)))return -1;
  let latest=-1;
  for(const s of G.layers.opal)if(s.id!==i.id)latest=Math.max(latest,s.stamp);
  return latest;
}
const typeViews=new WeakMap();
function allTypes(c){if(!typeViews.has(c))typeViews.set(c,{...c,chg:true});return typeViews.get(c)}
const landSubtypes=new Set("Cave Desert Gate Lair Locus Mine Monument Power-Plant Sphere Tower Town Urza’s Urza's".split(' '));
function globalView(i,c){
  const rules=G.layers;
  // CR 613.8: a nonbasic land loses its printed ability before it
  // could grant Swamp or Forest to every land.
  if(rules.moon!=null&&c.land&&!/\bBasic\b/.test(c.t)){
    if(!mountainViews.has(c)){
      const t=c.t.split(' ').filter(x=>!BLT.test(x)&&!landSubtypes.has(x)).join(' ')+' Mountain';
      mountainViews.set(c,{...withoutAbilities(c),t,mana:{c:'R',n:'1',f:''}});
    }
    c=mountainViews.get(c);
  }
  if(rules.limb!=null&&(isT(c,'Forest')||isT(c,'Saproling'))){
    if(!limbViews.has(c)){
      const words=new Set(c.t.split(' '));
      for(const type of ['Land','Forest','Creature','Saproling'])words.add(type);
      const mana=c.mana?{...c.mana,c:[...new Set(c.mana.c+'G')].join('')}:{c:'G',n:'1',f:''};
      limbViews.set(c,{...c,t:[...words].join(' '),cr:true,land:true,col:'G',mana,limb:true});
    }
    c=limbViews.get(c);
  }
  if(!c.cr&&opalStamp(i,c)>=0){
    if(!opalViews.has(c))opalViews.set(c,{...c,cr:true,t:c.t+' Creature'});
    c=opalViews.get(c);
  }
  return c.cr&&rules.hum>=0?withoutAbilities(c):c;
}
// "becomes blue", "becomes an Island": c + colors (cC: colorless), c+ + colors (in addition to its other colors),
// l + a basic land type, which replaces its land types and its rules text (CR 305.7)
// bTYPE/COLORS: it loses all abilities and becomes a creature of that type and color; it keeps its other card types and their
// subtypes, only creature types are replaced (request 267)
const thingSubtypes=new Set('Equipment Vehicle Food Treasure Clue Blood Map Gold Powerstone Fortification Spacecraft Book Contraption Junk Lander Mutagen Aura Saga Shrine Curse Role Rune Cartouche Case Class Room Background'.split(' '));
// N:itc: "~ is the chosen type in addition to its other types" (request 273)
const chosenViews=new WeakMap();
function chosenTypeView(c,type){
  if(!type||c.chg||c.t.split(' ').includes(type))return c;
  if(!chosenViews.has(c))chosenViews.set(c,new Map());
  const M=chosenViews.get(c);
  if(!M.has(type))M.set(type,{...c,t:c.t+' '+type});
  return M.get(type);
}
// N:bea,P/Q,TYPES,COLORS,HOW,FILTER on an Aura or Equipment: what the permanent it is attached to is meanwhile (request 281).
// TYPES are added ("Creature Ooze"); with = in front they replace its creature types. COLORS replace its colors (C colorless),
// with + in front they are added. HOW: w isn't a planeswalker, e is every creature type. FILTER: only while the permanent fits by itself.
const mainTypes=new Set(['Artifact','Creature','Enchantment','Land','Planeswalker','Battle']),wearViews=new WeakMap();
function wearView(c,s){
  if(!wearViews.has(c))wearViews.set(c,new Map());
  const M=wearViews.get(c);
  if(!M.has(s)){
    const [types,col,how]=s.split(','),fresh=types[0]==='=',T=(fresh?types.slice(1):types).split(' ').filter(Boolean);
    let W=c.t.split(' ').filter(Boolean);
    const k=W.lastIndexOf('Creature'),cr=c.cr||T.includes('Creature');
    if(fresh&&k>=0)W=W.filter((x,j)=>j<=k||nonCreatureTypes.has(x));
    if(how.includes('w'))W=W.filter(x=>x!=='Planeswalker');
    W=W.filter(x=>x!=='Creature');
    for(const x of T)if(mainTypes.has(x)&&x!=='Creature'&&!W.includes(x))W.push(x);
    if(cr)W.push('Creature',...c.t.split(' ').slice(k<0?1e3:k+1).filter(x=>W.includes(x)&&!nonCreatureTypes.has(x)));
    W=W.filter((x,j)=>W.lastIndexOf(x)===j);
    for(const x of T)if(!mainTypes.has(x)&&x[0]!=='-'&&!W.includes(x))W.push(x);
    for(const x of T)if(x[0]==='-')W=W.filter(y=>y!==x.slice(1)); // "and isn't an artifact"
    const land=W.includes('Land'),basics=land?T.filter(x=>BLT.test(x)):[]; // a Forest in addition: it also has {T}: Add {G}
    const mana=basics.length?{c:[...new Set((c.mana?.c||'')+basics.map(x=>BLC[x]).join(''))].join(''),n:c.mana?.n||'1',f:c.mana?.f||''}:c.mana;
    M.set(s,{...c,cr,...(how.includes('e')&&cr?{chg:true}:{}),t:W.join(' '),land,mana,...(T.includes('Legendary')&&{leg:true}),...(cr&&c.p==null?{p:'0',q:'0'}:{}),...(how.includes('w')?{loy:undefined}:{}),
      ...(col?{col:col==='C'?'':col[0]==='+'?[...new Set((c.col||'')+col.slice(1))].join(''):col}:{})});
  }
  return M.get(s);
}
// Read again whenever something is attached or enters and in every check of state-based actions; the later timestamp decides the base values.
// N:tty,TYPES,WHO,FILTER,COLORS,P/Q,HOW (request 399): the permanents of WHO (Y yours, A everybody's, O your opponents', C commander
// creatures you own, S this card itself, G only cards in your graveyard; o behind it: not this one) that fit FILTER have these types in addition; @ the chosen
// type. COLORS as for N:bea. P/Q: their base power and toughness, mv: their mana value. HOW: e every creature type, z the same is true for
// your spells and for the cards you own that aren't on the battlefield.
function typeGivers(){
  const L=[];
  for(const s of all())if(card0(s)?.tty){const p=G.players[s.c];for(const f of card(s).fx)if(f.tr==='N'&&f.op==='tty')L.push({s,f,p})}
  return L.sort((x,y)=>(x.s.layerStamp||0)-(y.s.layerStamp||0));
}
const givenTypes=(f,p)=>(f.a[0]||'').split(' ').map(t=>t==='@'?p.typ||'':t).filter(Boolean).join(' ');
function giveTypes(givers){
  // twice: a type that one of them gives can be what the next one asks for, in its filter or its condition
  const on=({s,f,p})=>!f.cnd||cond(f.cnd,p,s);
  for(let round=0;round<(givers.length>1?2:1);round++)for(const g of givers){
    if(!on(g))continue;
    const {s,f,p}=g,[,who='Y',flt,col='',size,how='']=f.a,types=givenTypes(f,p),e=how.includes('e');
    if(who[0]==='G'||!types&&!col&&!size&&!e)continue;
    const word=[types,col,e?'e':''].join(','),key=s.id+':'+word;
    for(const i of who[0]==='S'?[byId(s.id)].filter(Boolean):who[0]==='A'||who[0]==='C'?all():who[0]==='O'?foes(p).flatMap(q=>q.bf):p.bf){
      if(who[1]==='o'&&i.id===s.id||i.wearBy?.includes(key)||who[0]==='C'&&!(i.cmd&&i.o===p.i&&card(i).cr)||flt&&!fit(i,flt,p))continue;
      (i.wearBy??=[]).push(key);
      if(types||col||e)(i.wear??=[]).push(word);
      if(size&&(i.wearPT?.stamp??-1)<=(s.layerStamp||0)){const [P,Q=P]=size==='mv'?[card(i).cmc]:size.split('/').map(v=>/^\d+$/.test(v)?+v:Math.max(0,num(v,p,s)||0));i.wearPT={stamp:s.layerStamp||0,p:P,q:Q}}
    }
  }
  for(const i of all())delete i.wearBy;
  // what isn't on the battlefield: p.oft, read by offType
  for(const q of G.players)delete q.oft;
  delete G.oft;
  for(const g of givers){
    if(!on(g))continue;
    const {f,p}=g,own=f.a[1]?.[0]==='G',how=f.a[5]||'';
    if(!own&&!how.includes('z'))continue;
    const types=givenTypes(f,p);
    if(types||how.includes('e')){(p.oft??=[]).push({t:types.split(' ').filter(Boolean),f:f.a[2]||'',...(how.includes('e')&&{e:1}),...(own&&{g:1})});G.oft=1}
  }
}
// does a spell or a card that isn't on the battlefield have this type through N:tty? p: who asks, if nobody owns what is looked at
function offType(c,t,i,p){
  if(i?.id!=null&&byId(i.id))return false;
  const spell=i&&G.stack.find(s=>!s.trig&&s.c===i),q=G.players[spell?spell.p:i?.o??p?.i];
  return !!q?.oft?.some(e=>(e.e?CTY.has(t):e.t.includes(t))&&(!e.g||i?.id!=null&&where(i.id)?.z==='gy')&&e.f.split('/').some(x=>x.split('.').every(m=>m==='perm'?c.perm:m.startsWith('non')?!isT(c,m.slice(3)):isT(c,m))));
}
function syncWear(){
  let hosts;
  if(G.at)for(const s of all())if(s.at!=null&&card(s).bea){const h=byId(s.at);if(h)((hosts??=new Map()).get(h)||hosts.set(h,[]).get(h)).push(s)}
  for(const i of all()){
    if(!i.wear&&!i.wearPT&&!hosts?.has(i))continue;
    delete i.wear;delete i.wearPT;
    for(const s of(hosts?.get(i)||[]).sort((a,b)=>(a.layerStamp||0)-(b.layerStamp||0)))for(const f of card(s).fx){
      const p=G.players[s.c],[size,types='',col='',how='',flt]=f.a;
      if(f.tr!=='N'||f.op!=='bea'||f.cnd&&!cond(f.cnd,p,s)||flt&&!fit(i,flt,p))continue;
      if((types||col||how)&&col!=='chltr')(i.wear??=[]).push([types,col,how].join(','));
      if(size){const [P,Q=P]=size.split('/').map(v=>/^\d+$/.test(v)?+v:Math.max(0,num(v,p,s)||0));i.wearPT={stamp:s.layerStamp||0,p:P,q:Q}}
    }
  }
  const givers=typeGivers();
  if(givers.length){giveTypes(givers);G.tty=1}
  else if(G.tty){giveTypes(givers);delete G.tty}
}
const lookViews=new WeakMap();
function lookView(c,s){
  if(!lookViews.has(c))lookViews.set(c,new Map());
  const M=lookViews.get(c);
  if(!M.has(s)){
    let v=c;
    if(s[0]==='c')v={...c,col:s[1]==='+'?[...new Set((c.col||'')+s.slice(2))].join(''):s==='cC'?'':s.slice(1)};
    else if(s[0]==='t'){const [types,col='']=s.slice(1).split('/');v=wearView(c,types+','+col+',')} // types (and colors) in addition (request 400)
    else if(s==='n')v=withoutAbilities(c);
    else if(s[0]==='b'){
      const [type,col]=s.slice(1).split('/'),words=c.t.split(' '),k=words.lastIndexOf('Creature');
      const t=k<0?words:words.filter((x,j)=>j<k||thingSubtypes.has(x)||BLT.test(x)||landSubtypes.has(x));
      v={...withoutAbilities(c),cr:true,chg:false,col:col||c.col,t:[...t.filter(x=>x!=='Creature'),'Creature',type].join(' ')};
    }
    else if(c.land){
      const type=s.slice(1),t=c.t.split(' ').filter(x=>!BLT.test(x)&&!landSubtypes.has(x)).join(' ');
      v={...withoutAbilities(c),t:t+' '+type,mana:{c:{Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'}[type],n:'1',f:''}};
    }
    M.set(s,v);
  }
  return M.get(s);
}
function card(i){
  const base=card0(i);
  const c=i.noc?nocv(base):i.an&&(i.vr!=='z'&&i.vr!=='m'||i.anStamp>i.auraStamp)?anv(base,i.an):i.ac&&i.vr!=='m'&&i.vr!=='z'?crv(base):base;
  let derived=G?.layers&&byId(i.id)===i?globalView(i,c):c;
  if(i.ring&&!derived.leg)derived={...derived,leg:true,t:'Legendary '+derived.t};
  if(i.armyTypes)derived={...derived,t:derived.t+' '+i.armyTypes.join(' ')};
  if(i.colPlus)derived={...derived,col:[...new Set((derived.col||'')+i.colPlus)].join('')}; // "is black in addition to its other colors"
  if(base?.chc&&i.chosenColor&&derived.fx.length)derived=chosenColorView(derived,i.chosenColor);
  if(base?.itc&&derived.cr&&derived.fx.length)derived=chosenTypeView(derived,G?.players[i.c]?.typ);
  if(i.wear)for(const s of i.wear)derived=wearView(derived,s);
  if(i.lok)for(const e of i.lok)if((e.t==null||e.t===G?.turns)&&(e.by==null||byId(e.by)&&byId(e.by).objectId===e.bo)&&(e.w==null||(i.ct?.[e.w]||card0(i).qn===e.w&&i.qc)>0))derived=lookView(derived,e.s);
  if(i.kwPlus)derived={...derived,kw:[...new Set((derived.kw||'')+i.kwPlus)].join('')}; // "it gains haste" without an end
  if(i.eotTypes&&i.eotTypes.t===G?.turns&&derived.cr)derived={...derived,t:derived.t+' '+i.eotTypes.L.join(' ')}; // bpt,P,Q,A,FILTER,TYPE until end of turn
  if(i.allTypes!=null&&i.allTypes===G?.turns&&derived.cr&&!derived.chg)derived=allTypes(derived);
  if(i.nmd)derived=namedView(derived,i.nmd);
  return i.nul!=null&&i.nul===G?.turns?withoutAbilities(derived):derived;
}
const KC=new Map(),dbk=k=>{let c=KC.get(k);if(!c){c=DB.get(norm(k));if(c)KC.set(k,c)}return c};DB.set=function(k,v){KC.clear();return Map.prototype.set.call(this,k,v)};DB.clear=function(){KC.clear();return Map.prototype.clear.call(this)};
// special states: m = Imprisoned in the Moon, b = both rooms unlocked, g = God without enough devotion, v = copy as a Vehicle
// N:moon: a colorless land with "{T}: Add {C}"; N:moon,Forest: a colorless Forest land (Song of the Dryads)
const BLC={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
const vrC=new Map(),MOON=(t='')=>{const k='moon'+t;if(!vrC.has(k))vrC.set(k,mkCard([t||'Moon Prison','','Land'+(t?' — '+t:''),'','','',(t?BLC[t]:'C')+':1:'].join('\t')));return vrC.get(k)};
function lzaCard(b,z){const[ty,pt,co,kw]=z.split(','),sup=(b.t.match(/^(Legendary |Snow )+/)||[''])[0];const t=ty?sup+(/ artifact$/i.test(ty)?'Artifact Creature '+ty.replace(/ artifact$/i,''):'Creature '+ty):b.t;const c=mkCard([b.n,b.cost||'',t,pt||(b.p!=null?b.p+'/'+b.q:''),co==='-'?'':co||'',kw||'','',''].join('\t'));c.col=co==='-'?'':co||b.col||'';c.src=b;return c}
function cardV(i){if(i.vr==='m')return MOON(i.vm);let b=card0({...i,vr:i.vr==='z'?i.vr0:null});
  if(i.vr==='z'){
    if(i.an&&!(i.anStamp>i.auraStamp))b=anv(b,i.an);
    else if(i.ac)b=crv(b);
  }
  const k=i.vr+'|'+b.n+'|'+(i.f||0)+(i.vr==='fd'?(i.mf||'')+(i.fdk||''):'');let c=vrC.get(i.vr==='z'?k+'|'+(i.vz||''):k);if(c&&c.src===b)return c;
  if(i.vr==='fd'){
    // mf: manifested (m) or cloaked (c, with ward 2) instead of cast face down. A creature card is also turned up for its mana cost.
    const m=morphOf(b),d=i.mf?i.mf==='c':m?.a[1]==='d',[ft,fp,fq]=(i.fdk||'Creature/2/2').split('/'),up=/^[mc]$/.test(i.mf||'')&&b.cr&&b.cost?[`a${b.cost}|:fu,m`]:[];c=mkCard([fp==null?'Face-down land':'Face-down creature','',ft,fp==null?'':fp+'/'+fq,'',d?'W':'',fp==null?BLC[ft.split(' ').pop()]+':1:':'',[...(m?[`a${m.a[0].includes('|')?m.a[0]:m.a[0]+'|'}:fu,${m.a[1]==='d'?'d':''},${m.a[2]||''}`]:[]),...up,...(d?['N:wd,2']:[])].join(';')].join('\t'))}
  else if(i.vr==='b'){const o=b.back||b.front;c=Object.assign({},b,{n:(b.back?b.n+' // '+o.n:o.n+' // '+b.n),fx:b.back?[...b.fx,...o.fx]:[...o.fx,...b.fx]})}
  else if(i.vr==='g')c=Object.assign({},b,{cr:false,t:b.t.replace('Creature ','')});
  else if(i.vr==='z'){c=lzaCard(b,i.vz||'');vrC.set(k+'|'+(i.vz||''),c);return c} // an Aura: "loses all abilities and is a … with base power and toughness …" (N:lza,type,P/Q,colors,keywords)
  else if(i.vr==='bw')c=Object.assign({},b,{cr:false,aura:true,p:null,q:null,t:b.t.replace(/Creature ?/,'').replace(/—.*$/,'').trim()+' — Aura',fx:[parseFx('N:K,+'),...b.fx.filter(f=>!(f.tr==='N'&&f.op==='aw'&&f.a[1]==='bw'))]});
  else c=Object.assign({},b,{cr:false,leg:b.leg,t:(b.leg?'Legendary ':'')+'Artifact Vehicle',fx:[...b.fx,parseFx('a|:cw,3')]});
  c.av=null;c.src=b;vrC.set(k,c);return c}
// morph, megamorph, disguise: N:mph,COST[,m|d]; a face-down permanent has vr 'fd'
const morphOf=c=>c.fx.find(f=>f.tr==='N'&&f.op==='mph');
