// ---------- Card data ----------
const DB=new Map(),TOK=[],NAMES=[];
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9/]+/g,' ').trim();
const symbols=c=>[...c.matchAll(/\(([^)]*)\)|./g)].map(m=>m[1]??m[0]);
function parseCost(c){
  const r={g:0,pips:[],x:0,cmc:0};
  for(const s of symbols(c)){
    if(/^\d+$/.test(s)){r.g+=+s;r.cmc+=+s}
    else if(s==='X')r.x++;
    else{r.pips.push(s.replace(/[^WUBRGCP2S]/g,'')||'C');r.cmc+=1}
  }
  return r;
}
// The player target To (target opponent) is kept as T with the mark foe; K with the letter F: "target opponent or planeswalker".
function parseFx(s){const i=s.indexOf(':');let b=s.slice(i+1),m=0;if(b.startsWith('!!')){m=2;b=b.slice(2)}else if(b[0]==='!'){m=1;b=b.slice(1)}const [op,...a]=b.split(','),yn=a.at(-1)==='yn'&&!!a.pop();let t=s.slice(0,i);const o={tr:t,op,a,m};if(yn)o.yn=1;if(!/^[aLoyqG]/.test(t)&&!/^g[^l]/.test(t)||t==='y'){const q=t.match(/^([^=?~]*)(?:=([^?~]*))?(?:\?([^~]*))?(?:~(.*))?$/);o.tr=q[1];if(q[2]!=null)o.flt=q[2];if(q[3])o.cnd=q[3];if(q[4])o.pay=q[4]}else{const q=t.match(/^([^?~]*)(?:\?([^~]*))?(?:~(.*))?$/);o.tr=q[1];if(q[2])o.cnd=q[2];if(q[3])o.pay=q[3]}{const k=a.indexOf('To');if(k>=0){a[k]='T';o.foe=1}else if(op==='K'&&t!=='N'&&a[0].includes('F')){a[0]=a[0].replace('F','f');o.foe=1}}for(const k of[0,1])if((op==='O'||op==='ox')&&a[1]?.[0]==='{')a[1]=String(tokIx(a[1]));if((op==='emb'||op==='lw')&&a[0]?.[0]==='{')a[0]=String(tokIx(a[0]));return o}
// rules that only work while the card is in its owner's graveyard: condition inGY (Anger, Genesis)
const fromGY=f=>!!f.cnd&&f.cnd.replace(/^>/,'').split('&').includes('inGY');
const pfxC=new Map(),pfx=s=>{if(!pfxC.has(s))pfxC.set(s,parseFx(s));return pfxC.get(s)};
// every creature type seen in the card data, so a changeling counts as each of them
const CTY=new Set();
// Mixed type lines also contain subtypes of other card types (CR 205.3).
const nonCreatureTypes=new Set(("Artifact Enchantment Land Planeswalker Battle Kindred Legendary Snow Basic World "+
  "Attraction Blood Bobblehead Book Clue Communicator Contraption Equipment Food Fortification Gold Heartwood Incubator Infinity Junk Lander Map Mutagen Powerstone Spacecraft Stone Treasure Vehicle Vibranium "+
  "Aura Background Cartouche Case Class Curse Plan Role Room Rune Saga Shard Shrine "+
  "Cave Desert Forest Gate Island Lair Locus Mine Mountain Plains Planet Power-Plant Sphere Swamp Tower Town Urza's Urza’s Siege").split(' '));
// Embalm and eternalize (N:f,Em,COST and N:f,Et,COST) are abilities that work from the graveyard: exile the card, and create a token that
// is a copy of it, except it has no mana cost and is a white Zombie, or a 4/4 black Zombie, in addition (CR 702.128, 702.129).
const embalmFx=fx=>fx.replace(/N:f,(Em|Et),([^|;,]*)\|([^;,]*)/g,(_,k,cost,more)=>`g${cost}|E${more}?srs:tcp,S,,,,${k==='Et'?'pt:4/4+col:B':'col:W'}+t:Zombie+nmc`);
function mkCard(l){
  const [n,cost='',t='',pt='',ci='',kw='',mana='',fx='',mode='',un='',indicator='']=l.split('\t');
  const c={n:n.replace(/^>/,''),cost,t,ci,kw,mode,un:+un||0,c:parseCost(cost)};
  c.cmc=c.c.cmc;
  if(mode==='Pre'&&l[0]!=='>')c.prepareName=l.split('\t')[11];
  if(t.includes('Planeswalker'))c.loy=parseInt(pt)||3;
  else if(/\bBattle\b/.test(t)){c.bat=1;c.dfn=parseInt(pt)||0}
  else if(pt){const [a,b]=pt.split('/');c.p=a;c.q=b}
  if(mana){const [a,b,f]=mana.split(':');c.mana={c:a,n:b,f:f||''}}
  c.fx=fx?embalmFx(fx).split(';').map(parseFx):[];
  if(n==='Mind Bend'||n==='Whim of Volrath')for(const f of c.fx){
    if(f.tr==='S'&&f.op==='?'&&/^Change the text of target permanent/i.test(f.a[0])){
      f.op='txt';f.a=[n==='Whim of Volrath'?'e':''];
    }
  }
  c.cr=t.includes('Creature');if(c.cr)for(const x of(t.split('Creature ')[1]||'').replace(/^— /,'').split(' '))if(x&&!nonCreatureTypes.has(x))CTY.add(x);c.chg=c.fx.some(f=>f.tr==='N'&&f.op==='chg');c.land=/\bLand\b/.test(t);c.inst=t.includes('Instant');c.sorc=t.includes('Sorcery');
  c.perm=!c.inst&&!c.sorc;c.stg=c.fx.some(f=>f.tr==='st');c.qn=c.fx.find(f=>f.op==='qn')?.a[0];c.cbR=c.fx.some(f=>f.tr==='N'&&/^(?:atd|bld|ubd|mnb|atcs|atw|blw)$/.test(f.op));c.naG=c.fx.some(f=>f.op==='nao');c.tdG=c.fx.some(f=>f.op==='tdm');c.mbG=c.fx.some(f=>f.op==='mbg');c.gdS=c.fx.some(f=>f.op==='gds');c.wo=c.fx.some(f=>f.tr==='xat'||f.tr==='xun');c.emn=/[?&>]emi[&:~]/.test(fx);c.tcr=c.fx.some(f=>f.op==='tcr');c.xtr=c.fx.some(f=>f.op==='xtr');c.itc=c.fx.some(f=>f.op==='itc');c.chc=c.fx.some(f=>f.op==='chooseColor'&&f.tr==='N')&&/chcol|chltr|N:isc/.test(fx);c.tty=c.fx.some(f=>f.op==='tty'&&f.tr==='N');c.bea=c.fx.some(f=>f.op==='bea');c.ban=c.fx.some(f=>f.op==='ncz'||f.op==='ncv'||f.op==='cst'||f.op==='enb');c.lnk=c.fx.some(f=>f.tr==='N'&&/^(xps|xab|xsz|xnc)$/.test(f.op));c.dxc=c.fx.some(f=>f.op==='dxc'&&f.tr==='N');c.cpy=c.fx.some(f=>f.op==='cpy'||f.op==='epl'&&f.a.some(x=>/(^|&&|\^)cpy\b/.test(x)));c.xg=c.fx.some(f=>f.tr==='tmA'||f.tr==='N'&&(f.op==='g'||f.op==='mrp'));c.dxb=c.fx.some(f=>f.op==='dxb'&&f.tr==='N');c.blm=c.fx.some(f=>f.op==='blm');c.nya=c.fx.some(f=>f.op==='nya'&&f.tr==='N');c.fcs=c.fx.some(f=>f.op==='fcs');c.srule=c.fx.some(f=>f.op==='sno'||f.op==='sft'||f.op==='sag');c.dwr=c.fx.some(f=>f.op==='dwr'||f.op==='mxd');c.nbt=c.fx.some(f=>f.op==='nbt');c.aT=c.fx.some(f=>f.op==='tdb'||f.op==='tkx');c.rdr=c.fx.some(f=>f.op==='rdr'&&f.tr==='N');c.aP=c.fx.some(f=>f.tr==='pc'||f.tr==='pco'||f.tr==='pcs');c.aB=c.fx.some(f=>/^(?:btA|bt1|ddA|bkA|tmA)$/.test(f.tr));c.aM=c.fx.some(f=>f.op==='cm');c.aH=c.fx.some(f=>f.tr==='H'||f.tr==='Hc');c.aD=c.fx.some(f=>f.op==='sd');c.aLb=c.fx.some(f=>f.tr==='lA');c.aWth=c.fx.some(f=>f.tr==='N'&&f.op==='wth');c.aO=c.fx.some(f=>/^(?:HO|hY|hpY|pds)$/.test(f.tr));c.gR=c.fx.some(f=>f.op==='bre'&&!/^[ag]/.test(f.tr)||f.tr!=='N'&&fromGY(f));c.aG=c.fx.some(f=>f.tr==='N'&&f.op==='N'&&fromGY(f));c.gE=c.fx.some(f=>/^(pg[AOY]|lgE)$/.test(f.tr));c.gT=c.fx.some(f=>f.tr==='N'&&f.op==='gt');c.nC=c.fx.some(f=>f.tr==='N'&&f.op==='ncat');c.dxA=c.fx.some(f=>f.tr==='N'&&f.op==='dxi'&&f.a[0]==='A');c.aL=c.fx.find(f=>f.op==='los')?.a[0];c.alo=c.fx.find(f=>f.op==='alo'&&f.tr==='N')?.a[0]||'';c.gd=c.fx.find(f=>f.op==='god')?.a;c.aN=c.fx.some(f=>f.tr==='N'&&(f.op==='N'||f.op==='bs'||f.op==='coa'));c.aura=/\bAura\b/.test(t);c.eq=c.fx.some(f=>f.op==='at');
  for(const f of c.fx)if(f.tr==='N'&&f.op==='nos'){c.nos=f.a[0];if(f.a[1])c.nosA=1}if(c.fx.some(f=>f.tr==='N'&&f.op==='unl'))c.unl=1;for(const f of c.fx)if(f.tr==='N'&&f.op==='f')(c.gyL??=[]).push(c.gy={k:f.a[0],cost:f.a[1],flt:f.a[2],cnt:+f.a[3]||1,...(f.a[4]&&{enters:f.a[4]}),...(f.cnd&&{cnd:f.cnd})}); // N?COND:f,KIND,COST,FILTER,N,ENTERS (flags of N:sp)
  c.sl=+(c.fx.find(f=>f.tr==='N'&&f.op==='z')?.a[0]||0);if(c.sl){c.z=Object.assign(Object.create(Object.getPrototypeOf(c)),c,{cr:false,land:true,t:t.replace('Creature','Land')})}c.leg=t.includes('Legendary');
  c.col=indicator==='-'?'':indicator||[...'WUBRG'].filter(x=>cost.includes(x)).join('');
  return c;
}
// find or create a token from its description '{Name~p/q~Colors~Abilities~Type~Rules'
// Rules is the shorthand of the token's own abilities (a mana ability first, as mana=C:n:flags) with , ; @ : written as ‚ ¶ ¤ ¦,
// so that it fits into one argument. A token inside those rules is written the same way.
const RXE={',':'‚',';':'¶','@':'¤',':':'¦'},RXD={'‚':',','¶':';','¤':'@','¦':':'};
const rxEnc=s=>s.replace(/[,;@:]/g,x=>RXE[x]),rxDec=s=>s.replace(/[‚¶¤¦]/g,x=>RXD[x]);
function tokCard(n,t,pt,col,kw,mana,rx){
  const R=rx||TFX[n]||'',L=R?R.split(';'):[],own=L[0]?.startsWith('mana=')?L.shift().slice(5):'';
  const c=mkCard([n,'',t,pt||'',col,kw||'',mana||own,L.join(';')].join('\t'));
  c.col=col||'';c.tok=true;c.rx=R;return c;
}
function tokIx(s){
  const [n,pt,col,kw,t,...r]=s.slice(1).split('~'),S=x=>[...x||''].sort().join('');
  const rx=rxDec(r.join('~')).replace(/(?<=[,@])\{[^,;@]*~[^,;@]*/g,x=>String(tokIx(x)));
  let k=TOK.findIndex(c=>(rx?c.rx===rx&&(c.t===t||!!TFX[c.n]&&c.rx===TFX[c.n]):!c.rx||c.rx===TFX[c.n])&&
    (!t?.includes('Enchantment')||c.t.includes('Enchantment'))&&
    (pt?c.p+'/'+c.q===pt&&S(c.col)===S(col)&&S(c.kw)===S(kw)&&(c.n===n||c.t.endsWith('Creature '+n)):c.n===n));
  if(k<0)k=TOK.push(tokCard(n,t||(pt?'Token Creature '+n:'Token Artifact '+n),pt,col,kw,'',rx))-1;
  return k;
}
function loadDB(txt){
  const [a,b]=txt.split('\n===\n');let last=null;loadTok(b);
  for(const l of a.split('\n')){
    const c=mkCard(l);
    if(l[0]==='>'){if(last){last.back=c;c.front=last;const k=norm(c.n);if(!DB.has(k))DB.set(k,last)}continue}
    last=c;DB.set(norm(c.n),c);NAMES.push(c.n);
  }
  for(const [key,c] of DB)if(c.prepareName&&!c.back&&key===norm(c.n)){
    const face=DB.get(norm(c.prepareName));
    if(face&&(face.inst||face.sorc))c.back={...face,mode:'Pre',front:c};
  }
  DB.set(norm(HIDK),mkCard(HIDK+'\t\tCard'));
}
// online games: a card the local player may not see (another player's hand, a library) arrives as {id,k:HIDK,o,c}
const HIDK='Face-down card';
const PIL='N:cwp,2',TFX={Pilot:PIL,'Phyrexian Mite':'N:tox,1;N:B,0,0,j',Pest:'dS:H,1',Lander:'a2|Ts:R,1,b',Mechtitan:'lv:rx','Emblem Elspeth':'N:N,,2,2,F,','Emblem Tyvar':'c=Elf:chs;c=Elf:D,2,Y',Blood:'a1|Ts&D!1:D,1,Y',Clue:'a2|s:D,1,Y',Food:'a2|Ts:H,3',Junk:'a|Ts?srs:im,1',Map:'a1|Ts?srs:ep',Mutagen:'a1|Ts?srs:P,1,T'};
function loadTok(b){
  for(const l of b.split('\n')){
    const [n,col,t,pt,kw,mana,rx]=l.split('\t');TOK.push(tokCard(n,t,pt,col,kw,mana,rx));
  }
}
const find=n=>DB.get(norm(n))||DB.get(norm(n.split('//')[0]))||DB.get(norm(n.split('/')[0]));

// ---------- Decklists ----------
function suggest(n){
  const a=norm(n),A=new Set(),bi=s=>{const r=[];for(let i=0;i<s.length-1;i++)r.push(s.slice(i,i+2));return r};
  bi(a).forEach(x=>A.add(x));let best=null,bs=.55;
  for(const m of NAMES){const b=norm(m);if(Math.abs(b.length-a.length)>6)continue;const B=bi(b);let h=0;for(const x of B)if(A.has(x))h++;const s=2*h/(A.size+B.length);if(s>bs){bs=s;best=m}}
  return best;
}
function parseDeck(txt){
  const d={cards:[],unknown:[],cmd:[],n:0};let sec='main';
  for(let l of txt.split(/\r?\n/)){
    l=l.trim();if(!l)continue;
    const h=l.replace(/^[\/#\s]+/,'').replace(/[:\s]*(\(\d+\))?[:\s]*$/,'').toLowerCase();
    if(/^(commander|kommandeur|commanders)$/.test(h)){sec='cmd';continue}
    if(/^(sideboard|maybeboard|considering|tokens?)$/.test(h)){sec='skip';continue}
    if(/^(deck|main|mainboard|creatures?|lands?|instants?|sorcer(y|ies)|artifacts?|enchantments?|planeswalkers?|kreaturen|länder|about|name .*|spontanzauber|hexereien|artefakte|verzauberungen|battles?|ramp|draw|removal)$/.test(h)){sec='main';continue}
    if(/^(\/\/|#)/.test(l))continue;
    if(/^SB:/i.test(l)||sec==='skip')continue;
    const m=l.match(/^(?:(\d+)\s*x?\s+)?(.+)$/i);let q=+(m[1]||1),n=m[2],isC=sec==='cmd'||/\*CMDR\*|\[Commander/i.test(n);
    n=n.replace(/\*[^*]*\*/g,'').replace(/\^.*$/,'').replace(/\[[^\]]*\]/g,'').replace(/\s+#.*$/,'').trim();
    let c=find(n);
    if(!c){n=n.replace(/\s+\([^)]*\).*$/,'').trim();c=find(n)}
    if(!c){d.unknown.push({n,q});continue}
    if(isC){d.cmd.push(c.n);d.n+=q;continue}
    d.cards.push([c.n,q]);d.n+=q;
  }
  const can=c=>c&&((c.leg&&c.cr)||c.kw.includes('!'));
  d.can=[...new Set([...d.cmd,...d.cards.map(x=>x[0])])].filter(n=>can(find(n)));
  if(!d.cmd.length&&d.can.length){
    const ci=new Set(d.cards.flatMap(([n])=>[...find(n).ci])),first=d.cards[0]?.[0],lastC=d.cards.at(-1)?.[0];
    const fit=d.can.filter(n=>[...ci].every(x=>find(n).ci.includes(x)));
    const pick=fit.includes(first)?first:fit.includes(lastC)?lastC:fit[0]||d.can[0];
    setCmd(d,pick);
  }
  return d;
}
function setCmd(d,n){
  for(const c of d.cmd)d.cards.unshift([c,1]);
  d.cmd=n?[n]:[];
  const i=d.cards.findIndex(x=>x[0]===n);
  if(i>=0){if(d.cards[i][1]>1)d.cards[i][1]--;else d.cards.splice(i,1)}
}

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
// creatures you own, G only cards in your graveyard; o behind it: not this one) that fit FILTER have these types in addition; @ the chosen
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
    for(const i of who[0]==='A'||who[0]==='C'?all():who[0]==='O'?foes(p).flatMap(q=>q.bf):p.bf){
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
  if(i.lok)for(const e of i.lok)if((e.t==null||e.t===G?.turns)&&(e.w==null||(i.ct?.[e.w]||card0(i).qn===e.w&&i.qc)>0))derived=lookView(derived,e.s);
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
// Layer 1 (CR 707.2). Copy only the current face and explicit copy
// exceptions. Never snapshot counters, text changes or derived views.
const copyFields=['k','k0','f','t2','copyCustom','copyDown','copyKW','noc','copyVehicle','bp','bq','prt','copyNL','copyNSB','copyAddT','copyFx','copyName','copyLeg','ck','copyCol','copyAddC','copySub','copyOnly','copyLoy','copyNMC'];
// What a copy of i needs once i itself is gone (a token, or a permanent that was a copy): last known information.
function copyValues(i){
  const r={};
  for(const k of ['t','cu','vr','copyColor','copyType',...copyFields])if(i[k]!=null)r[k]=i[k];
  return r;
}
// The object of a trigger or effect to copy: its last known values if it was a token or a copy, otherwise the card wherever it is now.
const copySource=u=>!u?null:u.lk??(u.id!=null&&where(u.id)?.c)??null;
const faceDownCopy=mkCard('\t\tCreature\t2/2');
function copyInto(i,o,temporary=false){
  if(i===o)return;
  if(temporary&&!i.copyRestore){
    i.copyRestore={};
    for(const k of copyFields)if(i[k]!=null)i.copyRestore[k]=i[k];
    if(o.copyColor!=null)i.copyColor=o.copyColor;
    if(o.copyType)i.copyType=o.copyType;
  }
  // ck: a token (with its own i.t or i.cu) that copies a card
  const own=i.t!=null||i.cu,original=!own&&(i.k0||i.k);
  for(const k of copyFields)delete i[k];
  if(original){i.k0=original;i.k=original}
  if(o.vr==='fd'||o.copyDown)i.copyDown=true;
  else{
    if(o.t2!=null||o.t!=null&&!o.ck)i.t2=o.t2??o.t;
    else if(o.copyCustom||o.cu&&!o.ck)i.copyCustom={...(o.copyCustom||o.cu)};
    else {i.k=o.k;if(o.f)i.f=1;if(own)i.ck=i.tk=1}
    if(o.prt){i.prt=1;i.bp=o.bp;i.bq=o.bq}
    if(o.noc)i.noc=1;
    if(o.copyVehicle)i.copyVehicle=true;
    if(o.copyKW)i.copyKW=o.copyKW;
    // exceptions of an earlier copy are part of the copiable values (CR 707.9b)
    if(o.copyNL)i.copyNL=1;
    if(o.copyAddT)i.copyAddT=o.copyAddT;
    if(o.copyFx)i.copyFx=structuredClone(o.copyFx);
    if(o.copyName)i.copyName=o.copyName;
    if(o.copyLeg)i.copyLeg=1;
    if(o.copyCol!=null)i.copyCol=o.copyCol;
    if(o.copyAddC)i.copyAddC=o.copyAddC;
    if(o.copySub)i.copySub=o.copySub;
    if(o.copyOnly)i.copyOnly=o.copyOnly;
    if(o.copyLoy!=null)i.copyLoy=o.copyLoy;
    if(o.copyNMC)i.copyNMC=1;
  }
}
// Copy exceptions written after a copy operation, joined by '+' (CR 707.9):
// nl = it isn't legendary, t:Type Type = those types in addition, k:LETTERS = those keywords, u:LETTERS = those until end of turn,
// c:N = N additional +1/+1 counters (a loyalty counter instead if it's a planeswalker), c:X = X of the spell.
// For a permanent that becomes a copy (bcp): self = it has this ability, nm = its name stays, leg = it's legendary in addition,
// pt:N/N = that power and toughness, x:RULE = one more rule (@ for its commas).
// col:WU = those colors instead (C: colorless), cad:B = those colors in addition, sub:Type Type = those creature types instead of its own.
// nmc = it has no mana cost, name:NAME = its name, only:Type = it loses all other card types, loy:N = its starting loyalty.
// The counters are placed as it enters; the rest stays part of the copy.
function copyExcept(i,ex,it,own){
  if(!i||!ex)return;
  for(const e of ex.split('+')){
    if(e==='nl')i.copyNL=1;
    else if(e==='nsb')i.copyNSB=1; // without soulbond (sbp)
    else if(e==='self'){if(own?.fx.length)i.copyFx=[...(i.copyFx||[]),...own.fx]}
    else if(e==='nm'){if(own)i.copyName=own.name}
    else if(e==='leg')i.copyLeg=1;
    else if(e==='nmc')i.copyNMC=1;
    else if(e.startsWith('name:'))i.copyName=e.slice(5);
    else if(e.startsWith('only:'))i.copyOnly=e.slice(5);
    else if(e.startsWith('loy:'))i.copyLoy=+e.slice(4);
    else if(e.startsWith('pt:')){i.prt=1;[i.bp,i.bq]=e.slice(3).split('/').map(Number)}
    else if(e.startsWith('x:'))i.copyFx=[...(i.copyFx||[]),plainFx(pfx(sh2(e.slice(2))))];
    else if(e.startsWith('t:'))i.copyAddT=[...new Set([...(i.copyAddT||'').split(' '),...e.slice(2).split(' ')].filter(Boolean))].join(' ');
    else if(e.startsWith('col:'))i.copyCol=e.slice(4);
    else if(e.startsWith('cad:'))i.copyAddC=(i.copyAddC||'')+e.slice(4);
    else if(e.startsWith('sub:'))i.copySub=e.slice(4);
    else if(e.startsWith('u:'))grantUntilCleanup(i,e.slice(2));
    else if(e.startsWith('k:'))i.copyKW=(i.copyKW||'')+e.slice(2);
    else if(e.startsWith('c:')){const n=e[2]==='X'?+(it?.x||0):+e.slice(2);if(n>0){if(card(i).loy!=null&&!card(i).cr)i.loy=(i.loy??+card(i).loy)+n;else put(i,'p1',n)}}
  }
}
const plainFx=({tr,op,a,m,flt,cnd,pay,foe})=>({tr,op,a:[...a],m,...(flt!=null&&{flt}),...(cnd&&{cnd}),...(pay&&{pay}),...(foe&&{foe})});
// i, which is on the battlefield already, becomes a copy of o (CR 707.2): counters, attachments and whether it is tapped
// stay, and nothing enters. f is the effect that says so.
function becomeCopy(i,o,f,temporary,ex,it){
  if(!i||!o||i===o)return false;
  const c=card(i),same=g=>g.tr===f.tr&&g.flt===f.flt&&(g.cnd||'')===(f.cnd||''),own={name:c.n,fx:c.fx.filter(same).map(plainFx)};
  copyInto(i,o,temporary);
  copyExcept(i,ex,it,own);
  // a lasting copy made while another copy effect runs out at end of turn: the lasting one stays
  if(!temporary&&i.copyRestore){i.copyRestore={};for(const k of copyFields)if(i[k]!=null)i.copyRestore[k]=i[k]}
  if(card(i).loy!=null&&i.loy==null)i.loy=0;
  return true;
}
function restoreCopy(i){
  if(!i.copyRestore)return;
  for(const k of copyFields)delete i[k];
  Object.assign(i,i.copyRestore);delete i.copyRestore;
}
const copiedViews=new WeakMap();
function copyView(i,c){
  if(i.copyColor==null&&!i.copyType&&!i.copyKW&&!i.copyVehicle&&!i.prt&&!i.copyNL&&!i.copyAddT&&!i.copyFx&&!i.copyName&&!i.copyLeg&&i.copyCol==null&&!i.copyAddC&&!i.copySub&&!i.copyOnly&&i.copyLoy==null&&!i.copyNMC)return c;
  const key=[i.copyKW,i.copyVehicle,i.bp,i.bq,i.copyColor??'-',i.copyType,i.copyNL?1:0,i.copyAddT||'',i.copyName||'',i.copyLeg?1:0,i.copyFx?JSON.stringify(i.copyFx):'',i.copyCol??'-',i.copyAddC||'',i.copySub||'',i.copyOnly||'',i.copyLoy??'',i.copyNMC?1:0].join('|');
  let views=copiedViews.get(c);
  if(!views)copiedViews.set(c,views=new Map());
  if(!views.has(key)){
    const v={...c,kw:c.kw+(i.copyKW||'')};
    if(i.copyColor!=null)v.col=i.copyColor==='C'?'':i.copyColor;
    if(i.copyCol!=null)v.col=i.copyCol==='C'?'':i.copyCol;
    if(i.copyAddC)v.col=[...new Set([...(v.col||''),...i.copyAddC])].join('');
    if(i.copySub){const own=new Set(ctyp(c));v.t=v.t.split(' ').filter(w=>!own.has(w)).join(' ')+' '+i.copySub}
    if(i.copyType&&!v.t.split(' ').includes(i.copyType))v.t+=' '+i.copyType;
    if(i.copyNL&&v.leg){v.t=v.t.split(' ').filter(w=>w!=='Legendary').join(' ');v.leg=false}
    if(i.copyOnly){v.t=[...v.t.split(' ').filter(w=>/^(Legendary|Basic|Snow|World)$/.test(w)),i.copyOnly].join(' ');v.cr=/\bCreature\b/.test(i.copyOnly);v.land=/\bLand\b/.test(i.copyOnly);v.aura=false;if(v.loy!=null)v.loy=null}
    if(i.copyLoy!=null&&v.loy!=null)v.loy=i.copyLoy;
    if(i.copyNMC)Object.assign(v,{cost:'',c:parseCost(''),cmc:0});
    if(i.copyAddT)for(const w of i.copyAddT.split(' '))if(!v.t.split(' ').includes(w)){v.t+=' '+w;if(w==='Creature')v.cr=true}
    if(i.copyName)v.n=i.copyName;
    if(i.copyLeg&&!v.leg){v.t='Legendary '+v.t;v.leg=true}
    if(i.copyFx){v.fx=[...v.fx,...i.copyFx];if(i.copyFx.some(f=>f.tr==='N'&&f.op==='chg'))v.chg=true}
    if(i.prt){v.p=String(i.bp);v.q=String(i.bq)}
    if(i.copyVehicle)Object.assign(v,{cr:false,t:(c.leg?'Legendary ':'')+'Artifact Vehicle',fx:[...c.fx,parseFx('a|:cw,3')]});
    views.set(key,v);
  }
  return views.get(key);
}
// Layer 3. Replace typed words in the compiled rules, never mana symbols,
// a card's name, free-form hints, or words granted by subsequent layers.
const wordGroups=[['White','Blue','Black','Red','Green'],['Plains','Island','Swamp','Mountain','Forest']];
const textViews=new WeakMap();
const filterSlots={N:[0],l:[0],pr2:[0],gm:[0],bs:[0],B:[3],p:[4],S:[2],K:[2],W:[3],t:[1],cp:[1],cln:[0],bcp:[0],gcm:[1],own:[0],dnt:[2],xfc:[1]};
function textView(c,from,to){
  let views=textViews.get(c);
  if(!views)textViews.set(c,views=new Map());
  const key=from+'>'+to;
  if(views.has(key))return views.get(key);
  const replace=s=>s?.split(/([./!&])/).map(x=>x===from?to:x).join('');
  const v={...c,fx:c.fx.map(f=>{
    if(f.op==='?')return f;
    const g={...f,a:f.a.slice()};
    if(f.flt)g.flt=replace(f.flt);
    if(f.cnd&&/^(?:>|\^)*(?:ctl|hlt|gyc|atf|tgt|stg)!/.test(f.cnd))g.cnd=replace(f.cnd);
    for(const n of filterSlots[f.op]||[])if(g.a[n])g.a[n]=replace(g.a[n]);
    return g;
  })};
  if(c.land&&BLT.test(from)&&c.t.split(' ').includes(from)){
    v.t=c.t.split(' ').map(x=>x===from?to:x).join(' ');
    const colors='WUBRG',color=t=>colors[wordGroups[1].indexOf(t)];
    if(c.mana&&c.mana.n==='1')v.mana={...c.mana,c:[...new Set(c.mana.c.replace(color(from),color(to)))].join('')};
  }
  views.set(key,v);return v;
}
function changeWord(i,from,to,temporary){
  if(!i||from===to||!wordGroups.some(g=>g.includes(from)&&g.includes(to)))return;
  (i.textChanges??=[]).push({from,to,temporary:!!temporary});
  log(i.c,`${card(i).n}: ${from} → ${to}.`,'q');
}
function textTarget(p,src,i){
  return !!i&&byId(i.id)===i&&(p.i===i.c||!has(i,'X'))&&!prot(i,src);
}
function setTextTarget(it,i){
  const p=G.players[it.p];
  if(!textTarget(p,it.c,i))return false;
  const f={...card(it.c).fx.find(f=>f.op==='txt'),tg:i.id};
  it.fx=[f];bindTargets(it);
  if(!wardPay(p,i.id))f.tg=-1;
  else{if(i.c===p.i)queue(p,i,fl(i,'hr'));zielt(p,i)}
  return true;
}
function textDecision(seat,seq,value){
  const P=G.prompts[0];
  if(P?.t!=='textChoice'||P.h!==seat||P.seq!==seq)return false;
  if(P.st!=null){
    const it=G.stack.find(x=>x.id===P.st&&x.p===seat);
    if(!it||!P.ids.includes(value)||!setTextTarget(it,byId(value)))return false;
  }else{
    const group=wordGroups.find(g=>g.includes(value));
    if(!group)return false;
    if(!P.from){P.from=value;return true}
    if(!group.includes(P.from)||value===P.from)return false;
    const i=byId(P.id);
    if(i&&(i.objectId??0)===P.objectId)changeWord(i,P.from,value,P.temporary);
  }
  G.prompts.splice(G.prompts.indexOf(P),1);return true;
}
function resolveText(it,p,c){
  const i=byId(it.fx?.[0]?.tg);
  if(!textTarget(p,it.c,i))return;
  const temporary=c.fx.find(f=>f.op==='txt').a[0]==='e';
  if(!p.ai){
    G.prompts.unshift({t:'textChoice',h:p.i,id:i.id,objectId:i.objectId??0,seq:G.nid++,temporary});
    return;
  }
  const from=wordGroups[1].find(w=>card(i).t.split(' ').includes(w))||'White';
  const to=from==='White'?'Blue':from==='Island'?'Mountain':'Island';
  changeWord(i,from,to,temporary);
}
// N:rcf, reconfigure: while it is attached it isn't a creature and has no creature types (CR 702.151b)
const attachedViews=new WeakMap();
function attachedView(c){
  let v=attachedViews.get(c);
  if(!v)attachedViews.set(c,v={...c,cr:false,t:c.t.split(' ').filter(w=>/^(?:Legendary|Artifact|Enchantment|Equipment)$/.test(w)).join(' ')});
  return v;
}
function card0(i){
  if(i.dgn)return dgCard(i.dgn);
  if(i.vr)return cardV(i);
  const c=i.copyDown?faceDownCopy:i.copyCustom?CUSTOM({cu:i.copyCustom}):i.t2!=null?TOK[i.t2]:i.ck?(i.f&&dbk(i.k).back)||dbk(i.k):
    i.sl>0?dbk(i.k).z:i.t!=null?TOK[i.t]:i.cu?CUSTOM(i):(i.f&&dbk(i.k).back)||dbk(i.k);
  let v=copyView(i,c);
  if(i.at!=null&&v.cr&&v.fx.some(f=>f.tr==='N'&&f.op==='rcf'))v=attachedView(v);
  if(i.textChanges)for(const e of i.textChanges)v=textView(v,e.from,e.to);
  return v;
}
const CUSTOM=i=>mkCard([i.cu.n,'','Token Creature '+i.cu.n,i.cu.pt,'',i.cu.kw||''].join('\t'));
const CT={0:6,1:4.2,2:2.9};
const THR={0:6.2,1:4.8,2:3.4};
// online games: the log is shared, so it speaks of everyone by name ("Ann draws") instead of "you"
const vai=p=>p.ai||!!G.net;
const VB3={are:'is',have:'has',can:'can','can’t':'can’t',may:'may',do:'does'};
const third=(s,n)=>s.replace(/\b[Yy]ou (are|have|can’t|can|may|do|[a-z]+)\b/g,(m,v)=>n+' '+(VB3[v]||(/(s|sh|ch|x|o)$/.test(v)?v+'es':v+'s'))).replace(/\b[Yy]ours\b/g,'theirs').replace(/\b[Yy]our\b/g,n+'’s').replace(/\b[Yy]ou\b/g,n);
// statistics against a player (end screen): solo G.st for the human, online one set per seat
const stOf=i=>G.net?((G.sts??={})[i]??={ctr:0,rem:0,wipe:0,dmg:0}):G.st;
// x: what the other players read instead in online games, when s names a card only p may know
const log=(p,s,k,x)=>{G.lc=(G.lc||0)+1;if(G.net&&typeof s==='string')s=third(s,G.players[HU]?.name||'');const e={p,s,k,r:G.round,n:G.lc};if(G.net&&x!=null)e.x=x;G.log.push(e);if(G.log.length>700)G.log.shift()};
const mk=(k,o)=>({id:G.nid++,k,o,c:o});
function newGame(decks,opts){
  G={round:0,active:-1,players:[],stack:[],tasks:[],prompts:[],log:[],nid:1,opts,cb:null,over:null,st:{ctr:0,rem:0,wipe:0,dmg:0}};if(opts.net)G.net=opts.net;else HU=0;
  decks.forEach((d,i)=>{
    const p={i,name:d.name,ai:d.ai,sm:d.sm,life:40,lib:[],hand:[],bf:[],gy:[],ex:[],cmd:[],tax:{},cd:{},land:0,pool:{},dead:false,tr:[],mull:0};
    G.players.push(p);
    for(const [n,q] of d.deck.cards)for(let j=0;j<q;j++)p.lib.push(mk(n,i));
    for(const n of d.deck.cmd){const c=mk(n,i);c.cmd=1;p.cmd.push(c)}
    {const m={};for(const c of p.lib){const x=card(c);if(x.cr)for(const t of(x.t.split('Creature ')[1]||'').split(' '))if(t&&!/Human/.test(t))m[t]=(m[t]||0)+1}p.typ=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'Human'}
    {const m={};for(const c of[...p.lib,...p.cmd])for(const x of card(c).col)if(card(c).cr)m[x]=(m[x]||0)+1;p.mcol=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'W'}
    p.ctl=p.lib.filter(c=>card(c).fx.some(f=>f.op==='C')).length;p.rea=Math.min(.35,[...p.lib,...p.cmd].filter(c=>card(c).fx.some(f=>f.op==='J'||f.op==='zg')).length*.035);
    shuffle(p.lib);p.hand=p.lib.splice(0,7);
  });
  for(const p of G.players)if(p.ai){
    for(let m=0;m<(opts.mull==='free'?6:3);m++){const l=p.hand.filter(c=>card(c).land).length;if(smart(p)?kiMull(p.hand,p):l>=2&&l<=5)break;p.lib.push(...p.hand);shuffle(p.lib);p.hand=p.lib.splice(0,7);p.mull=m+1}
    if(opts.mull!=='free')for(let k=1;k<p.mull;k++){const w=worst(p);p.lib.push(...p.hand.splice(p.hand.indexOf(w),1))}
  }
  for(const p of G.players)if(p.cmd.some(c=>c.k==='The Noble Serpent'))for(let k=4;k-->0;)p.gy.push(p.lib.shift());
  G.start=opts.start==='me'?0:Math.floor(rnd()*G.players.length);
  for(const p of G.players)if(!p.ai)G.prompts.push({t:'mull',h:p.i});
  G.tasks=[{t:'turn',p:G.start}];
  log(-1,`${G.players[G.start].name} ${vai(G.players[G.start])?'starts':'start'}.`);
  return G;
}
const alive=()=>G.players.filter(p=>!p.dead),foes=p=>alive().filter(q=>q!==p);
const all=()=>G.players.flatMap(p=>p.em?.length?[...p.bf,...p.em]:p.bf);
// what a player's triggers and static rules come from: the battlefield and the emblems (CR 114.4)
const withEm=p=>p.em?.length?[...p.bf,...p.em]:[...p.bf];
// eminence: a commander in the command zone with a trigger whose condition is emi. The copy only has those triggers (trigRules).
const withCmd=p=>p.cmd.some(i=>i.k!==HIDK&&card(i).emn)?[...withEm(p),...p.cmd.filter(i=>i.k!==HIDK&&card(i).emn).map(i=>({...i,em1:1}))]:withEm(p);
const byId=id=>{if(id==null)return;for(const p of G.players)for(const c of p.bf)if(c.id===id)return c};
let AC=null,ATC=null,ANC=null; // cache, valid while the battlefield doesn't change
function pure(f){if(AC)return f();const A=all();{const B=gyAnthems();AC=A.filter(i=>card(i).aN);if(B)AC.push(...B)}ANC=new Map();if(G.at){ATC=new Map();for(const s of A)if(s.at!=null)ATC.has(s.at)?ATC.get(s.at).push(s):ATC.set(s.at,[s])}try{return f()}finally{AC=ATC=ANC=null}}
function where(id){for(const p of G.players)for(const z of['bf','hand','gy','ex','lib','cmd']){const i=p[z].findIndex(c=>c.id===id);if(i>=0)return{p,z,i,c:p[z][i]}}return null}
const CW={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G'};
const OUTL=['Assassin','Mercenary','Pirate','Rogue','Warlock'];/* "Outlaw" is a batch of creature types */
const isT=(c,w)=>w==='Outlaw'?OUTL.some(x=>isT(c,x)):c.chg&&CTY.has(w)?true:CW[w]?c.col.includes(CW[w]):w==='Legendary'?c.leg:w==='Creature'?c.cr:w==='Permanent'?true:c.t.split(' ').includes(w)||(w[0]==='C'&&c.t.includes(w));
function atts(i){return ATC?ATC.get(i.id)||[]:G.at?all().filter(s=>s.at===i.id):[]}
// During a nested condition read, expose only the grants already applied.
const readingAnthems=new WeakMap();
function anthems(i){
  const cached=ANC?.get(i.id)||readingAnthems.get(i);
  if(cached)return cached;
  const r={p:0,q:0,k:''};
  readingAnthems.set(i,r);
  try{anthems0(i,r);ANC?.set(i.id,r);return r}
  finally{readingAnthems.delete(i)}
}
// Coat of Arms: other creatures that share a creature type; counted once per battlefield state (per type set)
const ctyp=c=>c.chg?['*']:c.cr?(c.t.split('Creature ')[1]||'').split(' ').filter(Boolean):[],COAW=new WeakMap();
function coaN(i){const T=ctyp(card(i));if(!T.length)return 0;let C=AC&&COAW.get(AC);if(!C){C={L:G.players.flatMap(p=>p.bf).filter(x=>card(x).cr).map(x=>({id:x.id,T:ctyp(card(x))})),m:new Map()};if(AC)COAW.set(AC,C)}
  const k=[...T].sort().join(' ');let n=C.m.get(k);if(n==null){n=C.L.filter(x=>x.T.length&&(x.T.includes('*')||T.includes('*')||x.T.some(t=>T.includes(t)))).length;C.m.set(k,n)}return n-1}
// Resolve conditional anthem grants only after their keyword providers.
// A mutual dependency cannot block its own group (CR 613.8b).
function dependentAnthems(pending,c,i,P,r){
  while(pending.length){
    const waiting=pending.map(x=>pending.filter(y=>x!==y&&
      x.read.some(k=>y.keys.includes(k)&&!has(i,k,r)&&survivesLoss(i,k,y.s.layerStamp))));
    const reaches=(x,to,seen=new Set())=>{
      if(x===to)return true;
      if(seen.has(x))return false;
      seen.add(x);
      return waiting[pending.indexOf(x)].some(y=>reaches(y,to,seen));
    };
    let pick;
    for(let n=0;n<pending.length;n++){
      const x=pending[n];
      if(waiting[n].some(y=>!reaches(y,x)))continue;
      if(!pick||(x.s.layerStamp||0)<(pick.s.layerStamp||0))pick=x;
    }
    pending.splice(pending.indexOf(pick),1);
    const {s,f}=pick;
    if(costHit(c,f.a[0],P,i,r))addAnthem(i,P,r,s,f);
  }
}
function addAnthem(i,P,r,s,f){
  const [,p,q,k]=f.a;
  // "you" in the amount is the controller of the static, also when it changes an opponent's creature (Meishin)
  const mine=G.players[s.c]||P,v=x=>{const ref=x.includes('.Attached')||x==='attacks'?i:s;return x[0]==='-'?-(num(x.slice(1),mine,ref)||0):num(x,mine,ref)||0};
  r.p+=v(p);r.q+=v(q);grantStatic(r,i,s,k);
}
// Cards in graveyards whose static ability works there (N?inGY:N,…). Kept per graveyard until its contents change.
const gyStatics=new WeakMap();
function gyAnthems(){
  let found;
  for(const p of G.players){
    const z=p.gy,last=z.at(-1);
    if(!last)continue;
    let c=gyStatics.get(z);
    if(!c||c.n!==z.length||c.last!==last)gyStatics.set(z,c={n:z.length,last,L:z.filter(i=>card(i).aG)});
    if(c.L.length)(found??=[]).push(...c.L);
  }
  return found;
}
const anthemSources=()=>{const B=gyAnthems();return B?[...all(),...B]:all()};
function anthems0(i,r){
  let pending;
  const c=card(i),NC=!c.cr;/* what a static gives a noncreature only counts if something can: a rule of its controller, or an Aura on it ("doesn't untap") */if(NC&&!i.kw&&!(AC||anthemSources()).some(s=>card(s).aN&&s.c===i.c)&&!(G.at&&atts(i).length))return r;const P=G.players[i.c];
  for(const s of AC||anthemSources()){if(!card(s).aN)continue;if(s.c===i.c)for(const f of card(s).fx)if(f.op==='bs'&&costHit(c,f.a[0],P,i)){if(!r.b||(s.layerStamp||0)>=r.b.stamp)r.b={stamp:s.layerStamp||0,p:+f.a[1],q:+f.a[2]};grantStatic(r,i,s,f.a[3])}for(const f of card(s).fx)if(f.op==='coa'&&f.tr==='N'&&c.cr){const n=coaN(i);r.p+=n;r.q+=n}else if(f.tr==='N'&&f.op==='N'&&(f.a[5]==='E'?s.atp===i.c:f.a[5]==='O'?s.c!==i.c:s.c===i.c||f.a[5]==='A')){
    const [w,p,q,k,o]=f.a;if(o&&s.id===i.id)continue;if(f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;if(NC&&!/Artifact|perm|Land|Enchantment|Equipment|Vehicle|Spacecraft|Treasure|Planeswalker|Food|Clue|Shrine/.test(w||''))continue;if(w&&/(^|[./])(n?kw.|fly|nofly|dfd)([./]|$)/.test(w)){
      const read=w.split(/[./]/).filter(t=>/^(n?kw.|fly|nofly|dfd)$/.test(t)).map(t=>t.endsWith('fly')?'F':t.at(-1));
      (pending??=[]).push({s,f,read,keys:k||''});continue;
    }
    if(w==='Q'?inPair(s,i):!w||costHit(c,w,P,i))addAnthem(i,P,r,s,f);
  }}
  for(const f of i.gx?[...c.fx,...i.gx.map(pfx)]:c.fx)if(f.tr==='N'&&f.op==='B'&&(!f.cnd||cond(f.cnd,P,i))){const v=x=>x[0]==='-'?-(num(x.slice(1),P,i)||0):num(x,P,i)||0;r.p+=v(f.a[0]);r.q+=v(f.a[1]);grantStatic(r,i,i,f.a[2])}
  for(const s of atts(i))if(card(s).t.includes('Treasure')&&stat(G.players[s.c],'gem').length)r.p+=2;
  for(const s of atts(i))for(const f of card(s).fx)if(f.op==='A'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))){/* .Attached counts on the creature, not on the Aura or Equipment itself */const v=x=>{const ref=x.includes('.Attached')?i:s;return x[0]==='-'?-(num(x.slice(1),G.players[s.c],ref)||0):num(x,G.players[s.c],ref)||0};r.p+=v(f.a[0]);r.q+=v(f.a[1]);grantStatic(r,i,s,f.a[2]);r.f=(r.f||'')+(f.a[3]||'')}
  if(pending)dependentAnthems(pending,c,i,P,r);
  return r;
}
const locked=(i,k)=>!!i.held?.length&&'abx'.includes(k)||!!G.at&&(anthems(i).f||'').includes(k);
// conditions of individual cards
// "only once each turn" is remembered on the permanent: o1 for its first such ability, o1!2 for the second, …
// o1!f: "for the first time each turn", which an effect may let trigger an additional time
const onceKey=n=>n?'oc'+n:'oc';
// >#COND: decided once per resolution, so "E1 if C. Otherwise, E2" and an effect with several parts don't look again after the first one happened (request 217)
function condKept(c,p,s,it){
  return c.slice(1).split('&').every(part=>{
    const m=part.match(/^(\^?)#(.+)$/);if(!m)return cond(part,p,s,it);
    const kept=cxo(it).kept??={},key=p.i+' '+m[2];
    kept[key]??=cond(m[2],p,s,it)?1:0;return !!kept[key]!==!!m[1];
  });
}
function cond(c,p,s,it){
  if(c[0]==='>')c=c.slice(1);
  if(/^\^?#/.test(c)){const no=c[0]==='^',k=c.slice(no?2:1),v=cxo(it).kept?.[p.i+' '+k]??cond(k,p,s,it);return !!v!==no}
  if(c.includes('&'))return c.split('&').every(x=>cond(x,p,s,it));if(c.startsWith('^roll!')&&(cxo(it).roll??it?.roll)==null)return false;/* "otherwise" needs a roll */if(c[0]==='^')return!cond(c.slice(1),p,s,it);const more=(f)=>{const d=G.players[it?.def??it?.xc??-1];return!!d&&alive().every(q=>q===d||f(d)>f(q))};
  const a=c.split('!');switch(a[0]){
    case'wst':return !!it?.subj&&isT(it.subj,a[1]); // what died or left had this type (as it last was on the battlefield)
    case'slf':{const i=byId(s?.id);return!!i&&fit(i,a[1],p)} // this permanent fits a filter
    case'esc':return!!it?.esc; // it was cast for its escape cost
    case'ftd':return!!it?.ftd; // this spell was foretold
    case'cfg':return it?.from==='gy'||it?.fz==='gy'; // this spell was cast from a graveyard
    case'newc':return !!(s&&byId(s.id))?.sick; // it came under your control this turn
    case'hfb':return p.hfb===G.turns; // a permanent was put into your hand from the battlefield this turn
    case'evfd':{const q=eventPlayer(it||{});return !!q&&foes(q).some(x=>x.dmgd>0)} // an opponent of that player was dealt damage this turn
    case'tgp1':{const i=byId(cxo(it).tg?.id);return !!i&&(i.p1||0)>=+a[1]} // the target has N or more +1/+1 counters now
    case'left':return !!cxo(it).leftSource; // this permanent was destroyed or sacrificed by the ability
    case'nmt':return (cxo(it).nmh||0)>0; // a card with the chosen name was found
    case'nolib':return!p.lib.length; // your library has no cards in it
    case'chp':{const q=chosenPlayer(s);return !!q&&q.i===(it?.xc??G.active)} // the player of the event is the one chosen as it entered
    case'chs':return !!s&&(byId(s.id)||s).anchor===a[1]; // the anchor word chosen as it entered
    case'omore':return foes(p).some(q=>countOf(q,a[1])>=countOf(p,a[1])+ +(a[2]||1)); // an opponent controls more of these than you (at least N more)
    // request 212: num!AMOUNT!N an amount is N or more; foe!FILTER!N one opponent controls N or more; ocast / odrew!N one opponent cast / drew N this turn
    case'num':return(num(a.slice(1,-1).join('!').replace(/\both\b/,()=>'no'+(s?.id??-1)),p,s)||0)>=+a.at(-1);
    case'foe':return foes(p).some(q=>q.bf.filter(i=>fit(i,a[1],q)).length>=+(a[2]||1));
    case'foeNo':return foes(p).some(q=>!q.bf.some(i=>fit(i,a[1],q)));
    case'ocst':return foes(p).some(q=>castSoFar(q,a[1])>0); // an opponent cast a spell that fits this turn
    case'ocast':return foes(p).some(q=>(q.sp||0)>=+a[1]);
    case'odrew':return foes(p).some(q=>(q.dw||0)>=+a[1]);
    // request 217: top!FILTER!K you control the one with the greatest K (p power, q toughness, m mana value) on the battlefield, or one tied for it
    case'top':{const v=i=>a[2]==='m'?card(i).cmc:a[2]==='q'?tou(i):pow(i),L=all().filter(i=>fit(i,a[1],G.players[i.c])&&(a[2]==='m'||card(i).cr));
      return L.length>0&&L.some(i=>i.c===p.i&&v(i)===Math.max(...L.map(v)))}
    case'xrl':case'xrn':case'xra':{const L=cxo(it).xrc||[];return L.length>0&&(a[0]==='xra'||L.some(x=>!!card(x).land===(a[0]==='xrl')))} // the card xr moved was a land, wasn't one, or there was one
    case'evn':{const v=num(a.slice(1,-1).join('!'),p,/^(?:xw[.TMP]|knS$)/.test(a[1])?s:it||s);return v!=null&&v>=+a.at(-1)} // an amount of "that player" is N or more
    case'evmon':return G.mon!=null&&G.mon===eventPlayer(it||{})?.i; // that player is the monarch
    case'defmon':return G.mon!=null&&G.mon===defender(it||{})?.i; // the defending player is the monarch
    case'evact':return G.active===eventPlayer(it||{})?.i;
    case'evcmd':return !!eventPlayer(it||{})?.bf.some(i=>i.cmd);
    case'plost':return G.players.some(q=>(q.lost||0)>=+a[1]); // a player lost N or more life this turn
    case'olost':return foes(p).some(q=>(q.lost||0)>=+a[1]);
    case'omon':return G.mon!=null&&G.mon!==p.i&&!G.players[G.mon]?.dead;
    case'dmx':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id),d=G.players[x?.def??it?.def];return !!d&&d.i!==p.i&&x?.pw==null&&!foes(p).some(q=>q.life>d.life)} // it attacks a player, and no opponent has more life than that player
    case'olifeless':return foes(p).some(q=>q.life<p.life); // you have more life than an opponent
    case'olf':return foes(p).some(q=>q.life<=+a[1]); // an opponent has N or less life
    case'nhd':return alive().some(q=>!q.hand.length); // a player has no cards in hand
    case'ocl':return foes(p).some(q=>countOf(q,a[1])>=+(a[2]||1)); // an opponent controls N or more of these
    case'dfmc':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id),d=x&&G.players[x.def];return !!d&&alive().every(q=>countOf(q,a[1])<=countOf(d,a[1]))} // the defending player controls the most of these or is tied for it
    case'eachlife':return alive().every(q=>q.life<=+a[1]);
    case'anylife':return alive().some(q=>q.life<=+a[1]); // a player has N or less life
    case'endY':return G.active===p.i&&G.step==='end';
    case'nomon':return G.mon==null; // there is no monarch
    case'emvgt':return (it?.subj?.mv??0)>(num(a.slice(1).join('!'),p,s)||0); // the mana value of the spell of this event is greater than …
    case'crime':return p.crT===G.turns; // you committed a crime this turn
    case'fpl':return p.i===G.start; // you were the starting player
    case'night':return G.dn==='night';
    case'ttou':return p.bf.filter(i=>card(i).cr).reduce((n,i)=>n+Math.max(0,tou(i)),0)>=+a[1]; // total toughness
    case'nfd':return!it?.fd; // not the first card of that player's draw step
    case'firstCombat':return!(G.cbn?.t===G.turns&&G.cbn.n>1); // the first combat phase of the turn
    case'olife':return foes(p).some(q=>q.life>p.life);
    case'ohand':return foes(p).some(q=>q.hand.length>=p.hand.length+(+a[1]||1));
    case'xmore':{const q=G.players[it?.xc??-1];return !!q&&!q.dead&&countOf(q,a[1])>countOf(p,a[1])} // that player controls more than you
    case'sameLand':case'sameN':{ // N or more lands (permanents that fit a[2]) with the same name
      const n={};
      return p.bf.some(i=>(a[0]==='sameN'?i.vr!=='fd'&&fit(i,a[2],p):card(i).land)&&(n[card(i).n]=(n[card(i).n]||0)+1)>=+a[1]);
    }
    case'fst':return castSoFar(p,a[1])===(+a[2]||1)-1; // request 239: the next such spell is the Nth you cast this turn
    // request 244: the creature of the event has greater power than every other creature; it shares no name with another creature you control or a creature card in your graveyard
    case'gpw':{const u=it?.subj,i=u&&byId(u.id),w=i?pow(i):u?.p;return w!=null&&all().every(x=>x.id===u.id||!card(x).cr||pow(x)<w)}
    case'unq':{const u=it?.subj,i=u&&byId(u.id),n=i?i.vr==='fd'?null:card(i).n:u?.n;return !!u&&(!n||!p.bf.some(x=>x.id!==u.id&&card(x).cr&&x.vr!=='fd'&&card(x).n===n)&&!p.gy.some(x=>x.id!==u.id&&card(x).cr&&card(x).n===n))}
    case'abk':return it?.act?.kind.includes(a[1]); // xa: the activated ability is a loyalty ability (abk!L)
    case'loyT':return p.loyT===G.turns; // you activated a loyalty ability this turn
    case'surge':return !!(it?.surge??s?.surge);
    case'heq':return !!it?.subj?.eq?.length; // the creature of the event was equipped
    case'csf':return castSoFar(p,a[1])>=+(a[2]||1); // csf!FILTER!N: you cast N or more such spells this turn
    case'xtn':return !!G.xt; // it is an extra turn
    case'anyb':return all().filter(i=>fit(i,a[1],p)&&!(a[3]==='o'&&i.id===s?.id)).length>=+(a[2]||1); // on the battlefield, whoever controls it
    case'rgb':return !!(byId(s?.id)||s)?.ring; // it is your Ring-bearer
    case'cse':return allC(byId(s.id)||s)%2===0; // an even number of counters on it
    case'exn':return G.players.reduce((n,q)=>n+q.ex.length,0)>=+a[1]; // cards in exile
    case'pwr':{const i=s&&(byId(s.id)||s);return !!i&&pow(i)>=+a[1]} // its own power is N or more
    case'stgOnly':return !!it?.tgs?.length&&it.tgs.every(id=>id===s?.id); // the spell targets only ~
    case'party':return partySize(p)>=4; // a full party
    case'odm':return foes(p).some(q=>(q.dmgd||0)>=+a[1]); // an opponent was dealt N or more damage this turn
    case'died':return(a[2]?(G.dd||[]).filter(c=>costHit(c,a[2],p)).length:G.died||0)>=+a[1]; // N or more creatures (that fit) died this turn
    case'hini':return G.ini===p.i;case'mxs':return p.spd>=4;
    case'dgn':return (Array.isArray(p.dgc)?p.dgc.length:p.dgc||0)>=+(a[1]||1); // completed dungeons
    case'crs':{ // the creature spell of this event is your Nth this turn; fixed when it was cast
      const n=it?.cspn??((p.sp||0)-(p.spn||0));if(it)it.cspn=n;
      return n===+a[1]}
    case'flip':case'clash':{const w=cxo(it).won;return w===undefined||w===1} // decided by flipBefore (chance.js)
    case'won':return(it?.clw??cxo(it).won)===1; // the coin flip or clash of this ability (chance.js)
    case'lost':return(it?.clw??cxo(it).won)===0;
    case'roll':{const v=cxo(it).roll??it?.roll;return v!=null&&v>=+(a[1]||-99)&&v<=+(a[2]||999)} // the die result is in this row (chance.js)
    case'fwn':return(cxo(it).fw||0)>=+(a[1]||1);
    case'untapped':return!!s&&!(byId(s.id)||s).tap;
    case'spent':return ((it?.spent??s?.spent)?.colors[a[1]]||0)>=+(a[2]||1);
    case'mayh':return !!s&&s.gz==='hand'+G.turns; // it was discarded this turn (Mayhem)
    case'inGY':return!!s&&G.players[s.o]?.gy.some(i=>i.id===s.id);
    case'attackedWith':return p.atkd?.t===G.turns&&p.atkd.L.length>=+a[1];
    case'zone':return a[1].split('/').includes(it?.fz||it?.from); // the zone a card came from
    case'spentFrom':return ((it?.spent??G.stack.find(x=>it?.sid!=null&&x.id===it.sid)?.spent??s?.spent)?.sources||[]).reduce((n,x)=>n+(x.type.split(' ').includes(a[1])?x.n:0),0)>=+(a[2]||1);
    case'xy':return it?.xc===p.i;case'ctl':return p.bf.filter(i=>(a[3]!=='o'||i.id!==s?.id)&&(a[1]==='namedSelf'?!!s&&i.vr!=='fd'&&card(i).n===card(s).n:fit(i,a[1],p))).length>=+a[2];case'gl':return(p.gained||0)>=+(a[1]||1);case'lvl':{const n=(byId(s?.id)||s)?.qc||0;return n>=+a[1]&&(a[2]==null||n<=+a[2])}case'pkt':return(G.cb?.atks||[]).map(x=>byId(x.id)).filter(i=>i&&i.c===p.i).reduce((n,i)=>n+pow(i),0)>=+a[1];case'oth':return!!it?.subj&&it.subj.id!==s?.id;case'dth':{const d=G.players[it?.def??-1];return!!d&&alive().every(q=>d.life>=q.life)}case'dw':return(p.dw||0)>=+a[1];case'h0':return!p.hand.length;case'oh0':return foes(p).some(q=>!q.hand.length);case'olf':return foes(p).some(q=>q.life<=+a[1]);case'ngy':return!p.gy.length;case'atd':return!!s&&s.atk===G.turns;case'spc':return(p.sp||0)>=+a[1];case'hst':{const h=s?.at!=null&&byId(s.at);return!!h&&fit(h,a[1],a[1]==='mine'||a[1]==='opp'?p:G.players[h.c])}case'ench':return!!s&&atts(s).some(x=>card(x).t.includes('Aura'));case'iab':return!!s&&!!G.cb&&(G.cb.atks.some(x=>x.id===s.id)||Object.values(G.cb.bl).some(L=>L.includes(s.id)));case'mcc':{const n={};for(const i of all())for(const k of new Set(card(i).col||''))n[k]=(n[k]||0)+1;const v=n[a[1]]||0;return v>0&&Object.values(n).every(x=>x<=v)}case'spn':return(p.spn||0)>=+a[1];case'hmo':return p.hand.length>=+a[1];case'eqp':return!!s&&atts(s).some(x=>card(x).t.includes('Equipment'));case'enq':return!!s&&atts(s).some(x=>/Aura|Equipment/.test(card(x).t));case'mns':return!!s?.mons;case'opz':return foes(p).some(q=>(marks(q).poison||0)>=+a[1]);case'tpw':return p.bf.filter(i=>card(i).cr).reduce((n,i)=>n+Math.max(0,pow(i)),0)>=+a[1];case'icm':return!!s?.cmd;case'ah0':return alive().some(q=>!q.hand.length);case'bfa':return all().some(i=>fit(i,a[1],G.players[i.c]));case'sdl':return(byId(s?.id)||s)?.sad===G.turns;case'xo':return it?.xc!=null&&it.xc!==p.i;case'octl':return foes(p).some(q=>q.bf.some(i=>fit(i,a[1],q)));case'na':return(G.cb?.atks?.length||0)>=+a[1];
    case'evo':{const u=it?.subj;return!!u&&(u.p>pow(s)||u.q>tou(s))}case'o1':{const k=onceKey(a[1]),b=byId(s.id);if(s[k]===G.turns)return false;if(b)b[k]=G.turns;s[k]=G.turns;return true}
    case'mor':{const n=q=>a[1]==='life'?q.life:q.bf.filter(i=>fit(i,a[1],q)).length,k=n(p);return foes(p).some(q=>n(q)>k)}case'lt':return foes(p).some(q=>lands(q)>lands(p));case'nl':return!p.lost;case'mon':return G.mon===p.i;case'icb':return!!G.cb||/ombat|declare/.test(G.step||'')&&!/Main/.test(G.step);case'dmon':return G.mon!=null&&G.mon===it?.def;case'ato':return it?.xc!==p.i; /* the attacker is an opponent */case'dmo':{const d=G.players[it?.def??-1];return!!d&&foes(p).some(q=>q!==d&&q.life<d.life)}case'nmon':return G.mon!==p.i;
    case'gy7':return p.gy.length>=7;case'ngy7':return p.gy.length<7;case'l47':return p.life>=47;case'lfe':return p.life>=+a[1];case'ogy':return foes(p).some(q=>q.gy.length>=+a[1]);case'ml':return(cxo(it).ml||[]).map(id=>where(id)?.c).filter(i=>i&&fit(i,a[1],p)).length>=+(a[2]||1);case'gone':return!!cxo(it).gone?.length;/* something was exiled or destroyed this way */case'did':return!!cxo(it).did;case'dz':return(cxo(it).dc||[]).some(d=>d.t.includes(a[1]));case'gyn':return p.gy.length>=+a[1];case'gmv':return new Set(p.gy.map(i=>card(i).cmc)).size>=+a[1];case'del':return new Set(p.gy.flatMap(i=>card(i).t.split(' ').filter(x=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(x)))).size>=4;
    case'g3':return(p.gained||0)>=3;case'dh':return more(q=>q.hand.length);case'dl':return more(lands);case'df':return more(q=>q.life);case'noc':return!all().some(i=>card(i).cr);case'mld':return!s.f&&s.o===p.i&&p.bf.some(i=>i.k===a[1].replace(/‚/g,',')&&i.o===p.i);case'mat':{const A=(G.cb?.atks||[]).map(x=>byId(x.id)).filter(Boolean);return A.some(i=>i.id===s.id)&&A.some(i=>i.k===a[1].replace(/‚/g,',')&&i.c===p.i)}case'fgy':{const q=byId(s.id)||s;return(q.ff==='gy'||it?.from==='gy'&&!it.copy)&&(a[1]!=='Y'||q.o===p.i)} // a permanent, or the spell itself, was cast from a graveyard
    case'gtp':return (it?.subj?.paid||0)>pow(byId(s?.id)||s); // more mana was spent to cast that spell than ~'s power
    case'lpd':{const u=a[1]==='T'?cxo(it).tg:it?.subj;return !!u&&(u.paid||0)<u.mv} // less mana was spent to cast that spell than its mana value (T: the spell this effect countered)
    case'kik':return a[1]?!!((it?.km||0)&+a[1]):!!it?.kick;/* kik!1, kik!2: with its first or second kicker; wkk[!N]: this permanent was kicked */case'wkk':{const k=(byId(s?.id)||s)?.wk||0;return a[1]?!!(k&+a[1]):!!k}case'evk':return !!it?.subj?.kk;/* that spell was kicked */case'prw':return prowled(p,a[1]);case'snk':return sneakTime(p);case'adm':{const c=(it?.spent??s?.spent)?.colors||{};return[...'WUBRG'].some(k=>(c[k]||0)>=3)}/* three mana of the same color */case'cst':return it?.from!=null;case'nh':return it?.fz!=='hand';case'unpaid':return !it?.subj?.paid; /* no mana was spent on that spell */case'nocol':{const t=G.stack.find(x=>x.id===it?.sid);return !!t&&!['W','U','B','R','G'].some(k=>t.spent?.colors?.[k]>0)} /* no colored mana */case'tby':return a[1]==='O'?it?.xc!==p.i:it?.xc===p.i; /* who controls the spell or ability that targets */case'mp':return G.active===p.i&&!G.cb;
    case'fsp':return G.players[it?.subj?.c]?.sp===1;/* the first spell of that player this turn */case'fn':return G.players[it?.subj?.c]?.ns===1;case'my':return G.active===p.i;/* tupd: a permanent entered face down under your control or you turned one face up this turn */case'tupd':return p.tup===G.turns||!!(p.etl?.t===G.turns&&p.etl.L.some(i=>i.vr==='fd'));/* any: every player may activate this ability (openAb) */case'any':return true;case'anyUpkeep':return G.step==='upkeep';case'myDraw':return G.active===p.i&&G.step==='draw';case'uky':return G.active===p.i&&G.step==='upkeep';case'stg':return(it?.tgs||[]).some(id=>{const i=byId(id);return!!i&&fit(i,a[1],p)&&(a[2]!=='Y'||i.c===p.i)});case'etc':{const L=p.etl&&p.etl.t===G.turns?p.etl.L:[];return L.filter(x=>(a[3]!=='o'||x.id!==s?.id)&&fit({...x,id:-1},a[2],p)).length>=+a[1]}case'set':return!!p.etl&&p.etl.t===G.turns&&p.etl.L.some(x=>x.id===s?.id);case'hmx':return foes(p).every(q=>p.hand.length>q.hand.length);case'beforeAttack':return G.active===p.i&&G.declaredTurn!==G.turns&&['upkeep','draw','precombatMain','beginCombat'].includes(G.step);case'srs':{const t=G.tasks?.[0];return G.active===p.i&&!G.stack.length&&!G.cb&&!(t?.t==='stp'&&t.k!==3&&t.k!==5)}case'csp':return(p.sp||0)>=1;case'xl':{const c=it?.subj?.c;return lands(G.players[c!=null&&c!==p.i?c:it?.xc??it?.def??p.i])>lands(p)}case'isc':return(p.isc||0)>=+a[1];case'slv':return!!(byId(s.id)||s).slv;case'lv':return((byId(s.id)||s).lv||1)>=+a[1];case'die':return(G.died||0)>0;case'dieY':return(p.cdd||0)>0;case'rd':return p.rd===G.turns;case'rvt':return p.rvt===G.turns;case'nlw':return G.nlb===G.turns||G.wrp===G.turns;case'lgy':return p.lgy===G.turns;case'cgy':return p.cgy===G.turns;case'exd':return(G.exd||[]).some(c=>c!==p.i);case'cmd':return hasCmd(p);case'dth':{const d=G.players[it?.def??-1];return!!d&&alive().every(q=>q.life<=d.life)}
    case'entn':return(byId(s?.id)||s)?.ent===G.turns; // it entered this turn
    case'att':{if(!a[1])return s.at!=null;const h=hostOf(s);return!!h&&cond(a.slice(1).join('!'),G.players[h.c],h)}/* att!CONDITION: asked for the attached permanent, by its controller */case'sjf':{const i=byId(it?.subj?.id);return!!i&&fit(i,a[1],p)}/* the permanent of the event fits a filter now */case'mn':return(cxo(it).mn||0)>=+(a[1]||1);case'amt':return(it?.amt||0)>=+a[1];case'atm':return(G.cb?.atks||[]).filter(x=>byId(x.id)?.c===p.i).length>=+a[1];case'atf':return(G.cb?.atks||[]).some(x=>{const i=byId(x.id);return i&&(i.c===p.i||a[2]==='A')&&fit(i,a[1],p)});case'tgf':{const x=cxo(it),i=byId(x.tg?.id)||(x.rcn?where(x.tg?.id)?.c:null);/* a card that went from the graveyard to the hand as well */return!!i&&fit(i,a[1],p)}/* what the target was before the first effect on it (noteWas); a third part n: there was a target, and it wasn't */case'tw':{const w=cxo(it).tw?.[a[1]];return a[2]==='n'?w===false:!!w}case'tgt':return(cxo(it).tg?.t||'').includes(a[1]);case'dml':{const d=G.players[it?.def??-1];return!!d&&lands(d)>lands(p)}
    case'sbjcst':return !!it?.subj?.cast; // the permanent that has entered was cast
    case'atpl':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id);return !!x&&x.pw==null} // this creature attacks a player, no planeswalker
    case'emi':return /^(bf|cmd)$/.test(where(s?.id)?.z||''); // eminence: on the battlefield or in the command zone
    case'stg1':{const L=[...new Set(it?.tgs||[])],i=L.length===1&&!it.tpl&&byId(L[0]);return !!i&&fit(i,a[1],p)} // the spell has one single target, which fits
    case'istok':return !!s&&isTok(byId(s.id)||s); // this permanent is a token
    case'tok':return !!cxo(it).tok&&(i=>!!i&&fit(i,a[1],p))(byId(cxo(it).tok)); // the last token created by this effect fits
    case'dcf':return it?.by!=null;/* an opponent's spell or ability caused the discard (wx) */
    case'cov':return new Set(p.bf.filter(i=>card(i).cr).map(pow)).size>=3;case'sp0':return!p.sp;case'sp1':return(p.sp||0)===1;case'spn1':return(p.spn||0)===1;case'gol':return(p.gained||0)>0||(p.lost||0)>0;case'ob':{const b=byId(s?.id)||s;if(!b||b.obe===G.ev)return false;b.obe=G.ev;if(s)s.obe=G.ev;return true} /* "whenever one or more …": once per event */case'dfc':{const x=(G.cb?.atks||[]).find(x=>x.id===s?.id),d=x&&G.players[x.def];return!!d&&d.bf.filter(i=>fit(i,a[1],d)).length>=+(a[2]||1)}case'lp0':return!p.land;case'nsl':return!(G.spl?.n);case'tsl':return(G.spl?.mx||0)>=2;case'gyc':return p.gy.filter(i=>fit(i,a[1],p)).length>=+a[2];case'dsc':return p.dsc===G.turns;case'fex':return it?.fz==='ex';case'tpa':return(byId(s.id)||s).tpa===G.an;case'd7':return foes(p).some(q=>(q.lost||0)>=7);case'oll':return foes(p).some(q=>q.lost>0);case'iatk':return(G.cb?.atks||[]).some(x=>x.id===s?.id);case'odd':return foes(p).some(q=>q.dmgd>0);case'hle':return p.hand.length<=+a[1];case'cbl':if(p.bf.length>=10)p.cbl=1;return!!p.cbl;case'tct':return!!p.lib[0]&&card(p.lib[0]).cr&&fit(p.lib[0],'@',p);case'asc2':return(byId(s.id)||s).mgn===+a[1];case'c1':return cnt(byId(s.id)||s,'p1')>=+a[1];case'cn':return cnt(byId(s.id)||s,a[1])>=+(a[2]||1);case'cs':return allC(byId(s.id)||s)>=+(a[1]||1);case'hc':return(it?.subj?.cc||0)>0;case'hp1':return(it?.subj?.p1c||0)>0;case'x':return(it?.x||0)>=+a[1];case'sad':return(byId(s.id)||s).sad===G.turns;case'pf':return!!it?.first;case'ev':return!!it?.evk;case'dcl':return!!it?.decl;case'fh':return it?.from==='hand';case'trn':return(G.cb?.atks||[]).some(x=>x.id!==s.id&&byId(x.id)?.c===p.i&&pow(byId(x.id))>pow(byId(s.id)||s));case'mk':return(p.pm?.[a[1]]||0)>=+a[2];case'ut':{const i=byId(s.id);return!!i&&!i.tap}case'al':return G.cb?.atks.length===1;case'hl':{const h=byId(s.at);return!!h&&card(h).leg}case'hh':{const h=byId(s.at);return!!h&&isT(card(h),'Human')}case'hu':{const h=byId(s.at);return!!h&&!h.tap}case'tcr':return!!p.lib[0]&&card(p.lib[0]).cr;case'qc':return((byId(s.id)||s).qc||0)>=+a[1];case'fly':return!!it?.subj&&!!byId(it.subj.id)&&has(byId(it.subj.id),'F');case'zh':return!!p.zh;}
  return true;
}
const lands=p=>p.bf.filter(i=>card(i).land).length;
// Effects "until your next turn" (request 271): the last argument yn of an effect. LASTING is the seat whose next turn ends them
// while such an effect resolves; i.ynt holds them on the permanent: {c:seat,p,q,k:keywords,l:lost keywords,stamp}.
let LASTING=null;
function boost(i,p,q,keys){
  if(LASTING!=null){if(p||q)(i.ynt??=[]).push({c:LASTING,p,q})}
  else{i.mp=(i.mp||0)+p;i.mq=(i.mq||0)+q}
  grantUntilCleanup(i,keys);
}
function endLasting(p){
  for(const i of[...all(),...phasedOut()]){
    if(i.ynt){
      i.ynt=i.ynt.filter(e=>e.c!==p.i&&!G.players[e.c].dead);
      if(!i.ynt.length)delete i.ynt;
    }
    if(i.anu&&(i.anu.c===p.i||G.players[i.anu.c].dead)){
      delete i.an;delete i.anStamp;
      if(i.anu.spec){i.anp=i.an=i.anu.spec;i.anpStamp=i.anStamp=i.anu.stamp}
      else{delete i.anp;delete i.anpStamp}
      delete i.anu;
    }
  }
}
const lastingEnd=()=>LASTING==null?'until end of turn':'until '+(vai(G.players[LASTING])?G.players[LASTING].name+'’s':'your')+' next turn';
const star=(v,i)=>{if(/^-?\d+$/.test(v))return +v;const f=card(i).fx.find(f=>f.tr==='N'&&f.op==='p');if(/^\*\+\d+$/.test(v))v=v.slice(2)+'+*';if(f)return (num(f.a[0],G.players[i.c],i)||0)+(parseInt(v)||0);return (i.star??Math.max(1,card(i).cmc))+(parseInt(v)||0)};
// "for as long as ~ remains tapped": a tie names its source and the source's tap session (wtn)
const wtOn=e=>{const x=e&&byId(e.s);return!!x&&!!x.tap&&x.wtn===e.n},wtB=(i,k)=>{let s=0;for(const e of i.wtp)if(wtOn(e))s+=k?e.q:e.p;return s};
// CR 613.4. Keep layer order independent of battlefield array order and card IDs.
function nextLayerStamp(){return G.layerSeq=(G.layerSeq||0)+1}
function animatePermanent(i,spec){
  i.an=spec;
  i.anStamp=nextLayerStamp();
  if(LASTING!=null){
    i.anu={c:LASTING,...(i.anu?{spec:i.anu.spec,stamp:i.anu.stamp}:{spec:i.anp,stamp:i.anpStamp})};
    i.anp=i.an;i.anpStamp=i.anStamp;
  }
}
// Set by hand ("Set" in a card's menu): the creature has this power and toughness now. Kept as a base value in layer 7b, so
// counters and bonuses that come or go later still count, and a later effect that sets the base replaces it.
function setStats(i,p,q){
  if(i.swp===G.turns)[p,q]=[q,p];
  i.setPT={stamp:nextLayerStamp(),p:0,q:0};
  const dp=powR(i),dq=touR(i);
  i.setPT.p=p-dp;i.setPT.q=q-dq;
}
function setBasePT(i,p,q){i.bt={t:G.turns,stamp:nextLayerStamp(),p,q}}
// "loses all abilities and becomes a green Elk creature with base power and toughness 3/3": SPEC TYPE/P/Q/COLORS, for good or until end of turn.
// Without TYPE and COLORS it stays what it is, without P it keeps its size ("loses all abilities until end of turn")
function reshape(i,spec,forGood){
  const [type,P,Q,col='']=spec.split('/'),stamp=nextLayerStamp();
  if(type||col||forGood)(i.lok??=[]).push({...(!forGood&&{t:G.turns}),s:type||col?'b'+type+'/'+col:'n'});
  if(forGood){if(P)i.setPT={stamp,p:+P,q:+Q};i.noAb=stamp;delete i.gx}
  else{if(P)i.bt={t:G.turns,stamp,p:+P,q:+Q};i.nul=G.turns;i.nulStamp=stamp}
}
function layer7(i,toughness){
  const c=card(i);
  if(!c.cr)return 0;
  const a=anthems(i),temp=i.bt?.t===G.turns?i.bt:null;
  // 7b replaces 7a, so skip evaluating a superseded characteristic.
  let setter=temp&&(!a.b||(temp.stamp||0)>=a.b.stamp)?temp:a.b;
  if(G.layers&&byId(i.id)===i){
    const stamp=opalStamp(i,c),hum=G.layers.hum;
    if(c.limb&&(!setter||G.layers.limb>=setter.stamp))setter={stamp:G.layers.limb,p:1,q:1};
    if(stamp>=0&&stamp>=hum&&(!setter||stamp>=setter.stamp))setter={stamp,p:c.cmc,q:c.cmc};
    if(hum>=0&&hum>stamp&&(!setter||hum>=setter.stamp))setter={stamp:hum,p:1,q:1};
  }
  if(i.auraPT&&(!setter||i.auraPT.stamp>=setter.stamp))setter=i.auraPT;
  if(i.wearPT&&(!setter||i.wearPT.stamp>=setter.stamp))setter=i.wearPT;
  if(i.setPT&&(!setter||i.setPT.stamp>=setter.stamp))setter=i.setPT;
  if(i.an&&i.anStamp&&(!setter||i.anStamp>setter.stamp)){
    const [p,q]=i.an.split('~');
    setter={p:star(p,i),q:star(q,i)};
  }
  const base=toughness?setter?.q??i.bq??star(c.q,i):setter?.p??i.bp??star(c.p,i);
  // 7c includes counters and duration-bound modifiers.
  return base+(i.p1||0)+(toughness?(i.mq||0)+a.q:(i.mp||0)+a.p)+(i.wtp?wtB(i,toughness):0)+(i.ynt?i.ynt.reduce((n,e)=>n+((toughness?e.q:e.p)||0),0):0);
}
const powR=i=>layer7(i,false),touR=i=>layer7(i,true);
// Keep negative power. Only damage assignment floors it at zero.
const pow=i=>layer7(i,i.swp===G.turns);
const combatPower=i=>Math.max(0,hitsWithToughness(i)?tou(i):pow(i));
const tou=i=>layer7(i,i.swp!==G.turns);
const KWN={d:'defender',F:'flying',R:'reach',T:'trample',D:'deathtouch',L:'lifelink',1:'first strike',2:'double strike',I:'indestructible',X:'hexproof',9:'shroud',M:'menace',V:'vigilance',H:'haste'};
// CR 613.6-8. An ability granted after a loss survives it. A prohibition still wins.
function survivesLoss(i,k,stamp=0){
  if(G.layers&&stamp<=G.layers.hum&&byId(i.id)===i&&card(i).cr)return false;
  if(i.nul===G.turns&&k!=='j'&&stamp<=(i.nulStamp||0))return false;
  if(i.noAb!=null&&k!=='j'&&stamp<=i.noAb)return false; // for good (request 267)
  if((i.vr==='z'||i.vr==='m')&&stamp<(i.auraStamp||0))return false;
  if(i.alk?.[k]!=null&&stamp<=i.alk[k])return false;
  if(i.ynt?.some(e=>e.l?.includes(k)&&stamp<=e.stamp))return false;
  return !(i.lkw?.t===G.turns&&i.lkw.k.includes(k)&&stamp<=(i.lkw.at?.[k]||0));
}
function grantUntilCleanup(i,keys){
  if(!keys)return;
  if(LASTING!=null){(i.ynt??=[]).push({c:LASTING,k:keys,stamp:nextLayerStamp()});return}
  i.kw=(i.kw||'')+keys;
  const stamp=nextLayerStamp();
  for(const k of keys)(i.kwStamp??={})[k]=stamp;
}
function loseKeywords(i,keys){
  if(LASTING!=null){(i.ynt??=[]).push({c:LASTING,l:keys,stamp:nextLayerStamp()});return}
  if(i.lkw?.t!==G.turns)i.lkw={t:G.turns,k:'',at:{}};
  const stamp=nextLayerStamp();
  i.lkw.k+=keys;
  for(const k of keys)(i.lkw.at??={})[k]=stamp;
}
function grantStatic(r,i,s,keys){
  if(!keys)return;
  if(keys.startsWith('xw:'))keys=linkedKeys(s,keys.slice(3));
  for(const k of keys)if(survivesLoss(i,k,s.layerStamp))r.k+=k;
}
function has(i,k,partial){
  if(G.los?.[k]?.some(o=>o!==i.c)||k==='X'&&G.nohx!=null&&i.c!==G.nohx||k==='9'&&G.nosh!=null&&i.c!==G.nosh)return false;
  if((i.kw||'').includes(k)&&survivesLoss(i,k,i.kwStamp?.[k]))return true;
  if(i.ct?.[k]>0&&survivesLoss(i,k,i.counterStamp?.[k]))return true;
  if(i.wtp?.some(e=>e.k?.includes(k)&&wtOn(e)&&survivesLoss(i,k,e.stamp)))return true;
  if(i.an&&i.an.split('~')[2]?.includes(k)&&survivesLoss(i,k,i.anStamp))return true;
  if(i.ynt?.some(e=>e.k?.includes(k)&&survivesLoss(i,k,e.stamp)))return true;
  if(card(i).kw.includes(k)&&survivesLoss(i,k,i.vr==='z'?i.auraStamp:0))return true;
  return (i.kx||'').includes(k)&&survivesLoss(i,k)||(partial||anthems(i)).k.includes(k);
}
const tl=c=>(c.cr?'c':'')+(c.t.includes('Artifact')?'a':'')+(c.t.includes('Enchantment')?'e':'')+(c.loy!=null?'p':'')+(c.land?'l':'');
const NONLAND=/^(?=.*a)(?=.*e)(?=.*p)[^l]*$/;
const matches=(i,ts)=>[...tl(card(i))].some(x=>ts.includes(x))&&!(card(i).land&&NONLAND.test(ts)); // an animated land is a creature, an artifact land an artifact; only "nonland permanent" leaves lands out
// Party: up to one each of Cleric, Rogue, Warrior and Wizard; a creature with several of these types fills the role that makes the party largest.
function partySize(p){
  const roles=['Cleric','Rogue','Warrior','Wizard'];let sets=new Set([0]);
  for(const i of p.bf)if(card(i).cr){
    const can=roles.map((t,n)=>fit(i,t,p)?1<<n:0).filter(Boolean);
    if(can.length)sets=new Set([...sets].flatMap(s=>[s,...can.map(b=>s|b)]));
  }
  return Math.max(...[...sets].map(s=>[1,2,4,8].filter(b=>s&b).length));
}
const countOf=(q,F)=>q.bf.filter(i=>fit(i,F,q)).length;
// all mana of a payment receipt
const paidMana=spent=>Object.values(spent?.colors||{}).reduce((a,b)=>a+b,0);
const cardTypes=L=>new Set(L.flatMap(i=>card(i).t.split(' ').filter(x=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(x)))).size;
// "that player": the target, the player of the trigger or whose turn it is
const eventPlayer=it=>G.players[it?.tf??cxo(it).tp??it?.xc??G.active];
// power (p) or toughness (q) of a creature now, or as it last was on the battlefield this turn (CR 608.2h). Null: unknown.
function powerNow(id,object,k){
  const i=byId(id);
  if(i&&i.objectId===object&&card(i).cr)return k==='p'?pow(i):tou(i);
  const last=G.lk?.[id];
  return last&&last.o===object?last[k]:null;
}
// the player attacked by the creature of the trigger or by the source itself
const defender=it=>G.players[it?.def??G.cb?.atks.find(a=>a.id===it?.id)?.def];
function num(s,p,it){if(s==='KGN'||s==='KGP')return cxo(it)[s==='KGN'?'gdn':'gdw']||0; // creatures goaded this way, their total power
  if(it?.ty!=null&&p&&p.typ!==it.ty){const o=p.typ;p.typ=it.ty;try{return num(s,p,it)}finally{p.typ=o}} // a spell's chosen type (cty)
  if(s==='aAura.Attached'||s==='aEquipment.Attached'||s==='aWorn.Attached'){ // aWorn: Auras and Equipment
    const owner=byId(it?.id);
    return owner?atts(owner).filter(x=>card(x).t.split(' ').some(t=>s[1]==='W'?t==='Aura'||t==='Equipment':t===s.split('.')[0].slice(1))).length:0;
  }
  if(typeof s==='string'&&(s==='curs'||/^(at|gv)\./.test(s)))return wornAmount(s,it);
  if(typeof s==='string'&&s.startsWith('each:'))return num(s.slice(5),p,it); // counted for each player on their own (perPlayer)
  if(typeof s==='string'&&/^xw(\.[^+*]*|Types|MVs|Pow)$/.test(s))return exiledAmount(s,it,p); // cards exiled with the source
  if(s==='nmt')return cxo(it).nmh||0; // cards with the chosen name found by the effect before
  if(s==='domain'){
    const lands=p.bf.filter(i=>card(i).land);
    return ['Plains','Island','Swamp','Mountain','Forest'].filter(t=>lands.some(i=>hatT(card(i),t,i))).length;
  }
  if(typeof s==='string'&&s.startsWith('spf.')) // mana spent to cast it that came from permanents of a type
    return ((it?.spent??byId(it?.id)?.spent)?.sources||[]).reduce((n,x)=>n+(x.type.split(' ').includes(s.slice(4))?x.n:0),0);
  if(s==='spentColors'){
    const spent=it?.spent??byId(it?.id)?.spent;
    return [...'WUBRG'].filter(k=>spent?.colors?.[k]>0).length;
  }
  if(s==='sameNameGY'){
    const name=it?.sourceName??it?.c?.k??where(it?.id)?.c?.k;
    return name?alive().reduce((n,q)=>n+q.gy.filter(i=>i.id!==it?.c?.id&&card(i).n===name).length,0):null;
  }
  if(s==='cmdCasts')return (p.tax?.[it?.subj?.id??it?.id]||0)/2; // how often this commander was cast from the command zone
  if(s==='mvRevealed')return cxo(it).revealedMV??0;
  if(s==='fwn')return cxo(it).fw||0; // coin flips won and lost by this ability
  if(s==='fln')return cxo(it).fl||0;
  if(s==='roll'||s==='roll2'||s==='rollDiff'){const v=cxo(it)[s]??(s==='roll'?it?.roll:null);return v!=null?Math.max(0,v):p.ai?3:null} // before the roll the computer reckons with 3
  if(s==='mvShown')return cxo(it).shownMV??0; // the card rvt revealed (request 289)
  if(s==='jf')return cxo(it).jf??(p.ai?Math.max(0,avail(p)-1):null); // mana paid with join forces
  if(typeof s==='string'&&s.startsWith('cj.')&&!/[+*]/.test(s))return chosenAmount(s,it);
  if(s==='revealed')return cxo(it).revealed||0; // cards ru turned over
  if(s==='rcn'||s==='rcm'||s==='rcp')return cxo(it)[s]??(p.ai&&!cxo(it).on?Math.max(0,...p.gy.map(i=>s==='rcn'?1:s==='rcm'?card(i).cmc:+card(i).p||0)):0); // cards moved by rch: how many, their total mana value, their total power
  if(s==='cfn')return cxo(it).cfn??0; // spells cast for free by this effect (cfr)
  if(s==='mvDiscover')return cxo(it).dcm??0;
  if(s==='mvCast')return cxo(it).cfm??0;
  if(s==='mvExiled')return cxo(it).exiledMV??0;
  if(s==='discarded'||s==='sacrificed')return cxo(it)[s]||0;
  if(s==='wkNontoken')return cxo(it).wkNontoken||0;
  if(s==='lifeTotal')return p.life;
  if(s==='speed')return p.spd||0;
  if(s==='lifeStart')return 40;
  if(s==='lifeMax'||s==='lifeMin')return Math[s==='lifeMax'?'max':'min'](...alive().map(q=>q.life));
  if(s==='lifeLosers')return G.players.filter(q=>q.lost>0).length; // players who lost life this turn
  if(s==='attacks')return it?.atn&&it.atn.t===G.turns?it.atn.n:0; // how often this creature attacked this turn
  if(typeof s==='string'&&s.startsWith('colors.'))return [...'WUBRG'].filter(k=>p.bf.some(i=>card(i).col.includes(k)&&fit(i,s.slice(7),p))).length;
  if(s==='landNames')return new Set(p.bf.filter(i=>card(i).land).map(i=>card(i).n)).size;
  if(s==='colorCount')return [...'WUBRG'].filter(k=>p.bf.some(i=>card(i).col.includes(k))).length;
  if(s==='allGY'||typeof s==='string'&&s.startsWith('allGY.')&&!/[+*]/.test(s)){
    const filter=s.slice(6);
    return alive().reduce((n,q)=>n+(filter?q.gy.filter(i=>fit(i,filter,p)).length:q.gy.length),0);
  }
  // request 212: amounts for "costs less"
  if(s==='attackedAll'||s==='attackedMine')return(s==='attackedMine'?[p]:G.players).reduce((n,q)=>n+(q.atkd?.t===G.turns?q.atkd.L.length:0),0); // creatures that attacked this turn
  if(s==='foeSpells')return foes(p).reduce((n,q)=>n+(q.sp||0),0); // spells your opponents cast this turn
  if(s==='dmgFoes')return foes(p).reduce((n,q)=>n+(q.dmgd||0),0); // damage dealt to your opponents this turn
  if(s==='foesHurt')return foes(p).filter(q=>q.dmgd>0).length; // opponents dealt damage this turn
  if(s==='sacAll')return G.players.reduce((n,q)=>n+(q.sct?.t===G.turns?q.sct.L.length:0),0); // permanents sacrificed this turn
  if(typeof s==='string'&&!/[+*]/.test(s)){
    if(s.startsWith('sacMine.'))return p.sct?.t===G.turns?p.sct.L.filter(t=>s==='sacMine.Permanent'||t.split(' ').includes(s.slice(8))).length:0; // … by you, of one type
    if(s.startsWith('oMax.'))return Math.max(0,...foes(p).map(q=>q.bf.filter(i=>fit(i,s.slice(5),q)).length)); // the most that one opponent controls
    if(s.startsWith('hnd.'))return p.hand.filter(i=>i.id!==it?.id&&fit(i,s.slice(4),p)).length; // other cards in your hand
  }
  // request 210: more amounts
  if(s==='foesHit')return p.atkd?.t===G.turns?(p.atkd.foes||[]).length:0; // opponents you attacked this turn
  if(s==='spentSnow')return ((it?.spent??byId(it?.id)?.spent)?.sources||[]).reduce((n,x)=>n+(x.sn?x.n:0),0); // the amount of {S} spent to cast this spell
  if(s==='manaIt')return it?.paid??paidMana(it?.spent??byId(it?.id)?.spent); // mana spent to cast this spell or permanent
  if(s==='evx')return it?.subj?.x??null; // X of the spell of the trigger
  if(s==='fmh')return foes(p).filter(q=>q.hand.length>p.hand.length).length; // opponents with more cards in hand
  if(s==='tgSacrificed')return(cxo(it).sl||[]).reduce((n,i)=>n+(i.tu||0),0);
  if(s==='kkEv')return it?.subj?.kk||0; // how often that spell was kicked
  if(s==='scEv')return it?.subj?.sc||0; // colors of mana spent to cast that spell
  if(s==='Tpaid')return cxo(it).tg?.paid??null; // mana spent to cast the countered spell
  if(s==='lackEv')return Math.max(0,(it?.subj?.mv||0)-(it?.subj?.paid||0)); // how much less mana was spent to cast that spell than its mana value
  if(s==='rmv')return it?.rmv||0; // mana value of the creature returned to pay the web-slinging cost
  if(s==='manaEv')return it?.subj?.paid??null; // mana spent to cast the spell of the trigger
  if(s==='diedMine')return p.cdd||0; // creatures that died under your control this turn
  if(s==='discardedTurn')return p.dcn||0;
  if(s==='typesMine')return cardTypes(p.gy);
  if(s==='typesAll')return cardTypes(alive().flatMap(q=>q.gy));
  if(s==='typesOpp')return cardTypes(foes(p).flatMap(q=>q.gy));
  if(s==='cmdMV'||s==='cmdMVany'){ // greatest mana value of a commander you own: on the battlefield or in the command zone, or anywhere
    const zones=s==='cmdMV'?[p.cmd]:[p.cmd,p.hand,p.lib,p.gy,p.ex];
    return Math.max(0,...[...all().filter(i=>i.o===p.i),...zones.flat()].filter(i=>i.cmd).map(i=>card(i).cmc));
  }
  if(s==='foesOnMe')return (G.cb?.atks||[]).filter(a=>a.def===p.i&&a.pw==null&&byId(a.id)).length; // creatures attacking you
  if(s==='handsAll')return alive().reduce((n,q)=>n+q.hand.length,0);
  if(s==='colsEv')return it?.subj?.cols??null; // colors of the spell of the trigger
  if(s==='difpow')return new Set(p.bf.filter(i=>card(i).cr).map(pow)).size; // different powers among creatures you control
  if(typeof s==='string'&&s.startsWith('evh.'))return eventPlayer(it)?.hand.filter(i=>i.k!==HIDK&&fit(i,s.slice(4),p)).length??null; // cards in that player's hand that fit
  if(s==='dfHand')return defender(it)?.hand.length??0;
  if(s==='evHand')return eventPlayer(it)?.hand.length??null;
  if(typeof s==='string'&&/^(evc|dfc|ogy|tgh)\./.test(s)&&!/[+*]/.test(s)){
    const kind=s.slice(0,3),F=s.slice(4);
    if(kind==='ogy')return foes(p).reduce((n,q)=>n+(F==='Card'?q.gy.length:q.gy.filter(i=>fit(i,F,p)).length),0); // cards in your opponents' graveyards
    if(kind==='tgh')return Math.max(0,...p.bf.filter(i=>card(i).cr&&fit(i,F,p)).map(tou)); // greatest toughness
    const q=kind==='dfc'?defender(it):eventPlayer(it); // of the defending player, of "that player"
    return q?q.bf.filter(i=>fit(i,F,q)).length:kind==='dfc'?0:null;
  }
  // request 218
  if(typeof s==='string'&&!/[+*]/.test(s)){
    const F=s.slice(s.indexOf('.')+1);
    if(s.startsWith('evg.')||s.startsWith('dfg.')){ // cards in the graveyard of "that player" or the defending player
      const q=s[0]==='d'?defender(it):eventPlayer(it);
      return q?F==='Card'?q.gy.length:q.gy.filter(i=>fit(i,F,q)).length:null;
    }
    if(s==='myTurns')return p.tno||0; // turns of the game you have had, this one included
    if(s==='lostMine')return p.lost||0; // life you lost this turn
    if(s.startsWith('mvGY.'))return new Set(p.gy.filter(i=>F==='Card'||fit(i,F,p)).map(i=>card(i).cmc)).size; // different mana values among cards in your graveyard
    if(s.startsWith('foesHand.'))return foes(p).filter(q=>q.hand.length>=+F).length; // opponents with N or more cards in hand
    if(s.startsWith('gpw.'))return Math.max(0,...p.bf.filter(i=>card(i).cr&&fit(i,F,p)).map(pow)); // greatest power among your …
    if(s==='ocd')return foes(p).filter(q=>q.cdt===G.turns).length; // opponents dealt combat damage this turn
    if(s==='spc')return p.sp||0; // spells you cast this turn
    if(s==='gpo')return Math.max(0,...p.bf.filter(i=>card(i).cr&&i.id!==it?.id).map(pow)); // … among your other creatures
    if(s==='toMyGY')return p.cdg||0; // creatures, tokens too, put into your graveyard from the battlefield this turn
    if(s==='diedNt')return G.players.reduce((n,q)=>n+(q.cdn||0),0); // nontoken creatures that died this turn
    if(s==='diedMineNt')return p.cdn||0; // nontoken creatures of yours put into your graveyard from the battlefield this turn
    if(s==='mvMilled')return (cxo(it).ml||[]).reduce((n,id)=>{const w=where(id);return n+(w?card(w.c).cmc:0)},0);
  }
  // amounts for creatures whose size counts something (request 310)
  if(typeof s==='string'&&s.startsWith('sk.'))return it?.sac?.sk&&fit(it.sac.sk,s.slice(3),p)?1:0; // the permanent sacrificed as a cost fits
  if(s==='dty')return new Set((cxo(it).dc||[]).flatMap(i=>CARDTYPES.filter(t=>i.t?.split(' ').includes(t)))).size; // card types among the cards discarded this way
  if(s==='hq')return cxo(it).hq||0; // damage dealt to a player this way
  if(s==='exs')return cxo(it).exs||0; // excess damage dealt this way
  if(s==='hd')return cxo(it).hd||0; // damage dealt to permanents this way
  if(s==='rmd')return cxo(it).rmd||0; // counters removed this way
  if(s==='tk')return cxo(it).tk||0; // cards put into your hand this way
  if(s==='pwDiscarded')return cxo(it).dc?.at(-1)?.p??0;
  if(s==='pwSacrificed')return(cxo(it).sl||[]).reduce((n,i)=>n+(i.pw||0),0);
  if(s==='foesLost')return foes(p).filter(q=>q.lost>0).length; // opponents who lost life this turn
  if(s==='descended')return p.dscT===G.turns?p.dscN||0:0; // how often you descended this turn
  if(s==='untappedStart')return G.uls||0; // untapped lands the active player had when this turn began
  if(s==='fgm')return cxo(it).fgm??0; // mana value of the spell cast with fg
  if(s==='mn')return cxo(it).mn??0; // how many were chosen for "any number" (mny)
  if(s==='exMine')return p.ex.length; // cards you own in exile
  if(s==='foeLifeMax')return Math.max(0,...foes(p).map(q=>q.life));
  if(typeof s==='string'&&s.startsWith('tw!')){ // tw!FILTER!A!B: A if the target fitted before the effect, else B
    const v=s.split('!');return num(cxo(it).tw?.[v[1]]?v[2]:v[3],p,it);
  }
  if(typeof s==='string'&&s.startsWith('rest!')){ // rest!20!lifeMax: 20 minus the highest life total, below 0 too
    const [,a,b]=s.split('!'),x=num(a,p,it),y=num(b,p,it);
    return x==null||y==null?null:x-y;
  }
  if(typeof s==='string'&&/^(gyHi|gyPw|allPw|hx|Mx|p1on|gsym)\./.test(s)&&!/[+*]/.test(s)){
    const [kind]=s.split('.'),F=s.slice(kind.length+1),mv=L=>L.map(i=>card(i).cmc);
    const others=()=>p.bf.filter(i=>i.id!==it?.id&&fit(i,F,p)),powers=L=>L.filter(i=>fit(i,F,p)).map(i=>parseInt(card(i).p)||0);
    if(kind==='gyHi')return Math.max(0,...mv(p.gy.filter(i=>F==='Card'||fit(i,F,p)))); // greatest mana value in your graveyard
    if(kind==='gyPw')return Math.max(0,...powers(p.gy)); // greatest power among cards in your graveyard, in all graveyards
    if(kind==='allPw')return Math.max(0,...powers(alive().flatMap(q=>q.gy)));
    if(kind==='hx')return Math.max(0,...mv(others())); // greatest mana value among your other …
    if(kind==='Mx')return mv(others()).reduce((x,y)=>x+y,0); // their total mana value
    if(kind==='p1on')return p.bf.filter(i=>fit(i,F,p)).reduce((n,i)=>n+cnt(i,'p1'),0); // +1/+1 counters on your …
    if(kind==='gsym')return p.gy.reduce((n,i)=>n+symbols(card(i).cost).filter(x=>x.includes(F)).length,0); // mana symbols of a color in your graveyard
  }
  if(s==='mvDiscarded')return cxo(it).dc?.at(-1)?.mv??0;
  if(s==='targetHand')return G.players[it?.tf??cxo(it).tp]?.hand.length??null;
  if(typeof s==='string'&&s.startsWith('diff!')){
    const parts=s.split('!');
    if(parts.length!==3)return null;
    const a=num(parts[1],p,it),b=num(parts[2],p,it);
    return a==null||b==null?null:Math.max(0,a-b);
  }
  if(typeof s==='string'&&s.startsWith('sum!')){ // "the number of Elves you control plus the number of Elf cards in your graveyard"
    let n=0;
    for(const part of s.slice(4).split('!')){const v=num(part,p,it);if(v==null)return null;n+=v}
    return n;
  }
  if(s==='wkMine')return cxo(it).wkBy?.[p.i]||0; // creatures this player controlled that the sweep destroyed
  if(typeof s==='string'&&!/[+*]/.test(s)){
    const F=s.slice(s.indexOf('.')+1);
    if(s.startsWith('fewer.'))return foes(p).filter(q=>countOf(q,F)<countOf(p,F)).length; // opponents who control fewer than you
    if(s.startsWith('more.'))return foes(p).filter(q=>countOf(q,F)>countOf(p,F)).length;
    if(s.startsWith('ml.'))return (cxo(it).ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&fit(w.c,F,p)).length; // cards milled this way
    if(s.startsWith('xl.')||s.startsWith('dl.'))return seenThisWay(cxo(it)[s[0]==='x'?'xl':'dc'],F,p); // cards exiled / discarded this way (request 286)
    if(/^(?:kl|kd|sl|cd)\./.test(s))return(cxo(it)[{kl:'kl',kd:'kl',sl:'sl',cd:'cd'}[s.slice(0,2)]]||[]).filter(i=>(s[1]!=='d'||s[0]==='c'||i.dd)&&(!F||fit(i,F,p))).length; // destroyed, died, sacrificed, countered this way
    if(s.startsWith('rv.'))return (cxo(it).rv||[]).map(id=>where(id)).filter(w=>w&&fit(w.c,F,p)).length; // cards revealed by rva
    if(s.startsWith('tg.'))return G.players[it?.tf??cxo(it).tp]?.gy.filter(i=>fit(i,F,p)).length??null; // in the target player's graveyard
    if(s.startsWith('gx.'))return [...p.gy,...p.ex.filter(i=>i.o===p.i&&i.fdx==null)].filter(i=>fit(i,F,p)).length; // yours in exile and in your graveyard
  }
  if(typeof s==='string'&&s.startsWith('tn.')&&!/[+*]/.test(s))return G.players[it?.tf??cxo(it).tp??p.i].bf.filter(i=>fit(i,s.slice(3),p)).length;
  if(typeof s==='string'&&/^(?:knS$|(?:kn|cts|ctn)\.|ctx:)/.test(s)&&!/[+*]/.test(s))return counterAmount(s,p,it);
  if(s==null||s==='')return 1;if(/^\d+$/.test(s))return +s;if(s==='pty')return partySize(p);
  if(s.startsWith('if~'))return ifAmount(s,p,it);
  const m=s.match(/^(.*?)([*+])(-?[\d.]+)$/);if(m){const b=num(m[1],p,it);return b==null?null:m[2]==='*'?Math.floor(b*m[3]):Math.max(0,b+ +m[3])}
  if(s[0]==='k'&&/^k\d+\/\d+$/.test(s)){const[a,b]=s.slice(1).split('/');return it?.kick?+a:+b}
  const u=it?.subj;
  switch(s){case'x':return it?.x??null;case'fdl':return(cxo(it).fdl||[]).length;case'ms':return it?.ms??null;case'@':case'evamt':return it?.amt??null;case'tp':case'tt':case'tm':{
    // A counter effect binds the stack object. Otherwise lowercase prefers the event.
    const ref=cxo(it).countered??u??cxo(it).tg;
    if(ref&&ref===u&&s!=='tm'){const now=powerNow(u.id,u.objectId,s==='tp'?'p':'q');if(now!=null)return now}
    return ref?.[s==='tp'?'p':s==='tt'?'q':'mv']??null;
  }
    case'sp':return it?.sac?.p??null;case'st':return it?.sac?.q??null;case'sm':return it?.sac?.mv??null;case'ang':return it?.sac?(it.sac.ang?it.sac.q:1):null;
    case'Tp':return cxo(it).tg?.p??null;case'Tt':return cxo(it).tg?.q??null;case'Tm':return cxo(it).tg?.mv??null;case'Tc':return cxo(it).tg?.cc??null;case'lg':return p.gained||0;case'o2d':return foes(p).filter(q=>(q.dw||0)>=2).length;case'o2l':return foes(p).filter(q=>(q.le||0)>=2).length;case'gp':return Math.max(0,...p.bf.filter(i=>card(i).cr).map(pow));case'gpn':return Math.max(0,...p.bf.filter(i=>card(i).cr&&!card(i).t.includes('Human')).map(pow));case'gpa':return Math.max(0,...(G.cb?.atks||[]).filter(a=>a.id!==it?.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i).map(pow));case'oat':return(G.cb?.atks||[]).filter(a=>a.id!==it?.id&&byId(a.id)?.c===p.i).length;case'mxd':return G.mxd||0;case'isc':return p.isc||0;case'qc':{const x=it?.sac||byId(it?.id);return it?.sac?.qc??(!x&&it?.subj?.id===it?.id?it?.subj?.oc||0:ownCtr(x))} /* gone: as it last was */case'cv':return Math.min(3,new Set(sources({...p,bf:p.bf.map(i=>({...i,tap:0}))}).flatMap(s=>s.c.length<5?[...s.c]:['W','U','B'])).size);case'eau':return(it?.au||[]).filter(c=>c===p.i).length;case'kk':return it?.kick||0;
    case'evid':return it?.subj?.id??-1; // the object of the event, for no#evid
    case'dvk':return byId(it?.id)?.dvk||0;/* X divided evenly among the targets, rounded down */case'xdv':return Math.floor((it?.x||0)/(cxo(it).tn||1));case'eo':return foes(p).length;case'sid':return it?.id??0;case'mel':return new Set((G.cb?.atks||[]).filter(a=>byId(a.id)?.c===p.i&&G.players[a.def]).map(a=>a.def)).size;case'dwn':return p.dw||0;case'nbx':return Math.max(0,(G.cb?.bl[it?.id]?.length||0)-1);case'op':case'oq':{const k=s==='op'?'p':'q',i=it?.id!=null&&byId(it.id);return i?(k==='p'?pow:tou)(i):it?.id!=null?G.lk?.[it.id]?.[k]??null:null}case'dn':return G.died||0;case'hn':return p.hand.length;case'lsz':return p.lib.length;case'fo':return foes(p).length;case'sc':return p.sp||0;case'sa':return G.players.reduce((a,q)=>a+(q.sp||0),0);case'nh':return p.hand.length;case'oll':return foes(p).reduce((a,q)=>a+(q.lost||0),0);case'atn':return(G.cb?.atks||[]).filter(a=>byId(a.id)?.c===p.i).length;case'shr':{const S=u&&byId(u.id);if(!S)return 0;const T=x=>(card(x).t.split('Creature ')[1]||'').split(' ').filter(Boolean),A=T(S);return(G.cb?.atks||[]).filter(a=>a.id!==S.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i&&T(i).some(t=>A.includes(t))).length}case'sct':{const S=u&&(byId(u.id)||u),T=x=>(card(x).t.split('Creature ')[1]||'').replace(/^— /,'').split(' ').filter(Boolean);if(!S||!S.k)return 0;const A=T(S);return A.length?p.bf.filter(i=>card(i).cr&&T(i).some(t=>A.includes(t))).length:0}case'wk':return cxo(it).wk||0;case'mho':return Math.max(0,...foes(p).map(q=>q.hand.length));case'mxl':return Math.max(0,...foes(p).map(q=>q.lost||0));case'hdf':return Math.max(0,...foes(p).map(q=>q.hand.length-p.hand.length));case'otl':return foes(p).reduce((a,q)=>a+q.bf.filter(i=>card(i).land&&i.tap).length,0);case'cct':return Object.values(p.tax||{}).reduce((a,b)=>a+b/2,0);case'c1':{const i=byId(it?.id);/* a permanent that is gone: its counters as it left */return!i&&u?.id===it?.id&&u?.p1c!=null?u.p1c:cnt(i||it,'p1')};case'cs':return allC(byId(it?.id)||it);case'tc':return u?.p1c??null;case'tca':return u?.cc??null;case'tcn':return p.bf.reduce((a,i)=>a+(card(i).cr?cnt(i,'p1'):0),0);case'net':return p.bf.filter(i=>card(i).cr&&!isTok(i)&&i.ent===G.turns).length;case'po':return foes(p).reduce((a,q)=>a+(q.pm?.poison||0),0);case'pen':return p.pm?.energy||0;case'pex':return p.pm?.experience||0}if(s.startsWith('c:'))return cnt(byId(it?.id)||it,s.slice(2))
  ;if(s[0]==='v'){let n=0;for(const i of p.bf){for(const x of symbols(card(i).cost))if([...s.slice(1)].some(k=>x.includes(k)))n++;for(const f of card(i).fx)if(f.op==='dvp')n++}return n}
  if(s.startsWith('etn.'))return p.etl?.t===G.turns?p.etl.L.filter(i=>fit(i,s.slice(4),p)).length:0;
  if(s.startsWith('nx.'))return p.bf.filter(i=>i.id!==(it?.nid??it?.id)&&fit(i,s.slice(3),p)).length;
  if(s.startsWith('oat.'))return(G.cb?.atks||[]).filter(a=>a.id!==it?.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i&&fit(i,s.slice(4),p)).length;
  if(s.startsWith('P.')||s.startsWith('T.'))return p.bf.filter(i=>card(i).cr&&fit(i,s.slice(2),p)).reduce((n,i)=>n+Math.max(0,s[0]==='P'?pow(i):tou(i)),0); // total power or toughness
  if(s.startsWith('O.'))return foes(p).reduce((n,q)=>n+q.bf.filter(i=>fit(i,s.slice(2),q)).length,0); // permanents your opponents control
  if(s[0]==='n')return p.bf.filter(i=>fit(i,s.slice(1),p)).length;
  if(s==='alent')return all().filter(i=>i.o===p.i&&i.c!==p.i).length; // yours, but someone else controls it
  if(s[0]==='a')return all().filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='g')return p.gy.filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='h')return Math.max(0,...p.bf.filter(i=>fit(i,s.slice(1),p)).map(i=>card(i).cmc));
  if(s[0]==='M')return p.bf.filter(i=>fit(i,s.slice(1),p)).reduce((a,i)=>a+card(i).cmc,0);
  return null;
}
// ---------- Counters ----------
// p1 = +1/+1 counters (negative: −1/−1), loy = loyalty, lo = chapter, qc = the card's own counters, ct = all others by name (stun, shield, finality, charge …; single letters = keyword counters)
const kq=(i,k)=>k.length>2&&(card(i).qn===k||card0(i).back&&(card0(i).qn===k||card0(i).back.qn===k))?'qc':k==='lore'&&lastChapter(card(i))?'lo':k; // the card's own kind of counter (charge, spore …), or that of its other face: counters stay when it transforms
// the number of a Saga's final chapter, 0 for everything without chapter abilities
const lastChapter=c=>Math.max(0,...(c.fx||[]).map(f=>+(/^C(\d+)$/.exec(f.tr)||[])[1]||0));
const cnt=(i,k)=>!i?0:(k=kq(i,k),0)||k==='p1'?Math.max(0,i.p1||0):k==='m1'?Math.max(0,-(i.p1||0)):k==='loy'||k==='lo'||k==='qc'?i[k]||0:k==='slumber'&&i.sl!=null?Math.max(0,i.sl):i.ct?.[k]||0;
// permanents with the same key are interchangeable as a cost or a choice: name, counters, token, tapped, attached cards
const permKey=i=>JSON.stringify([card(i).n,allC(i),i.p1||0,i.ct||0,i.tap?1:0,i.cmd?1:0,i.o,isTok(i),all().some(x=>x.at===i.id)?i.id:0]);
const allC=i=>{if(!i)return 0;let n=Math.abs(i.p1||0)+(i.qc||0)+(i.lo||0)+(i.loy||0)+(i.sl>0?i.sl:0)+(i.age||0);if(i.ct)for(const k in i.ct)n+=i.ct[k]>0?i.ct[k]:0;return n};
// the counters "on it" a card counts: its own kind, or its age counters when it has a cumulative upkeep and no other kind
const ownCtr=i=>!i?0:(i.qc||0)+(i.age&&!card(i).qn?i.age:0);
const modif=i=>allC(i)-(i.loy||0)>0||atts(i).some(s=>card(s).eq||card(s).aura&&s.c===i.c);
// replacement effects such as Hardened Scales (+1) or Doubling Season (x2)
// N:nm1,FILTER: -1/-1 counters can't be put on those permanents of yours
const noMinus=i=>stat(G.players[i.c],'nm1').some(({f})=>fit(i,f.a[0],G.players[i.c]));
// N:cmm,FILTER,+1: only for the counters of a modular ability (why: 'modular')
/* `by`: the seat that puts them there. "If you would put counters" (N:cm,…,P) and chf go by that seat, "would be put on a
   permanent you control" by its controller, N:cm,…,A by neither, N:cm,…,B needs both. A fifth argument E: only if an effect puts
   them (Doubling Season), so not for the cost of a loyalty ability (why: 'cost', paid without a question about the order) */
function ctMore(i,k,n,why,by=CAUSE??i.c){
  if(n<=0)return n;
  const P=G.players[i.c],B=G.players[by]||P,mods=[];
  for(const s of all())if(card(s).aM)for(const f of card(s).fx)
    if(f.op==='cm'&&f.tr==='N'&&!(why==='cost'&&f.a[4]==='E')&&(f.a[3]==='A'||s.c===(f.a[3]==='P'?B:P).i&&(f.a[3]!=='B'||B===P))&&(f.a[2]?f.a[2]==='*'||kq(i,f.a[2])===kq(i,k):k==='p1')&&(f.a[0]==='S'?s.id===i.id:fit(i,f.a[0],P))&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))mods.push(modifier(s,f.a[1]));
  if(why==='modular'&&k==='p1')for(const {s,f} of stat(P,'cmm'))if(fit(i,f.a[0],P))mods.push(modifier(s,f.a[1]));
  mods.sort((a,b)=>Number(a.op[0]==='x')-Number(b.op[0]==='x'));
  for(const q of foes(B))for(const s of q.bf)if(card(s).fx.some(f=>f.op==='chf'))mods.push(modifier(s,'h'));
  return replaceAmount(P,'Counters on '+card(i).n,n,mods,why==='cost');
}
function playerCtr(B,q,n,k){
  const mods=stat(B,'cm').filter(({f})=>f.a[3]==='P').map(({s,f})=>modifier(s,f.a[1]));
  for(const{s,f}of stat(q,'pcm'))if(f.a[0]===k)mods.push(modifier(s,f.a[1])); // N:pcm,KIND,OP: if you would get counters of that kind
  for(const r of foes(B))for(const s of r.bf)if(card(s).fx.some(f=>f.op==='chf'))mods.push(modifier(s,'h'));
  return mods.length?replaceAmount(B,'Counters on '+q.name,n,mods):n;
}
function rawC(i,k,n){k=kq(i,k);if(k==='p1')i.p1=(i.p1||0)+n;else if(k==='m1')i.p1=(i.p1||0)-n;else if(k==='loy'||k==='lo'||k==='qc')i[k]=Math.max(0,(i[k]||0)+n);else if(k==='slumber'&&i.sl!=null)i.sl=Math.max(0,i.sl+n);else{if(n>0&&k.length===1)(i.counterStamp??={})[k]=nextLayerStamp();const c=i.ct={...i.ct};c[k]=Math.max(0,(c[k]||0)+n);if(!c[k])delete c[k];if(!Object.keys(c).length)delete i.ct}}
// put counters: with replacement effects and triggers. Returns how many it ended up being
function put(i,k,n,why,by){if(!i||!n||n<0)return 0;k=kq(i,k);if(k==='m1'&&noMinus(i)){log(i.c,`${card(i).n} can’t have −1/−1 counters.`,'q');return 0}n=ctMore(i,k,n,why,by);const was=i.lo||0,before=k==='qc'?i.qc||0:0;rawC(i,k,n);if(k==='qc'&&i.c!=null&&byId(i.id)===i)queue(G.players[i.c],i,fl(i,'cth').filter(f=>before<+f.flt&&i.qc>=+f.flt),{subj:info(i)});if(k==='p1')ctEv(i,n);if(k==='lo')chapters(i,was);return n}
function take(i,k,n){if(i)rawC(i,k,-n)}
function ctEv(i,n){if(!byId(i.id))return;if((G.ced||0)>60)throw new Error('Counter event nesting exceeded');G.ced=(G.ced||0)+1;const first=i.pt!==G.turns;i.pt=G.turns;const P=G.players[i.c];let u=null;for(const s of withEm(P)){if(!s.gx&&!card(s).aP&&!grantedTriggers(s).length)continue;const L=[...fl(s,'pc'),...(s.id!==i.id?fl(s,'pco'):fl(s,'pcs'))].filter(f=>fit(i,f.flt,P));if(L.length&&onDuty(s))queue(P,s,L,{subj:u??=info(i),amt:n,first})}G.ced--}
// counters something enters with
// a planeswalker enters with that many loyalty counters, so the rules about counters change them
function entC(n,p,x,cast){if(n.loy>0)n.loy=ctMore(n,'loy',n.loy,'',n.c);const c=enteringView(n);let b=0;for(const f of c.fx)if(f.tr==='N'&&f.op==='e'&&(!f.cnd||cond(f.cnd,p,n,{x,from:cast?.from??null,fz:cast?.from,kick:cast?.kick,km:cast?.km,surge:cast?.surge,esc:cast?.esc}))){const k=f.a[1]||'p1',v=num(f.a[0],p,{x,id:n.id,chp:n.chp,spent:n.spent??cast?.spent??{colors:{}},kick:cast?.kick,km:cast?.km,rmv:cast?.rmv,surge:cast?.surge,esc:cast?.esc,from:cast?.from??null,fz:cast?.from,ms:cast?.ms??0})??(p.ai?2:0);if(k==='p1')b+=v;else if(v>0)rawC(n,k,ctMore(n,k,v,'',n.c))}
  // N:xe,FILTER,N,KIND,c,TYPES: others enter with N more counters, +1/+1 without KIND (request 288); also from effects that last for a while
  for(const s of withEm(p))if(s.id!==n.id)for(const f of card(s).fx)if(f.tr==='N'&&f.op==='xe'&&fit(n,f.a[0],p)&&!(f.a[3]==='c'&&!cast)&&(!f.cnd||cond(f.cnd,p,s))){
    const v=num(f.a[1],p,{id:s.id,nid:n.id})||0,k=f.a[2]||'p1';
    if(f.a[4])addTypes(n,f.a[4].split(' ')); // "and as a Mutant in addition to its other types"
    if(k==='p1')b+=v;else if(v>0)rawC(n,k,ctMore(n,k,v,'',n.c));
  }
  for(const f of c.fx)if(f.tr==='N'&&f.op==='ek'&&(!f.cnd||cond(f.cnd,p,n,{x,from:cast?.from??null,fz:cast?.from,kick:cast?.kick,km:cast?.km,surge:cast?.surge,esc:cast?.esc})))n.kx=(n.kx||'')+f.a[0];
  if(cast?.rider){b+=cast.rider.n;if(cast.rider.k)n.kw=(n.kw||'')+cast.rider.k}
  if(b>0){b=ctMore(n,'p1',b,'',n.c);n.p1=(n.p1||0)+b;n.pe=b}n.ent=G.turns}
// "double the number of each kind of counter on": as many again of every kind (CR 701.10e)
function doubleCounters(p,i,sn){
  const kinds=[...['p1','m1','loy','lo','qc'].filter(k=>cnt(i,k)>0),...Object.keys(i.ct||{})];
  for(const k of kinds)put(i,k,cnt(i,k));
  if(kinds.length)log(p.i,`${sn}: the counters on ${card(i).n} are doubled.`);
}
const marks=p=>p.pm||(p.pm={});
/* `by`: the seat that puts them there. N:cm,,x2,*,P also multiplies the counters its controller puts on players, chf halves an opponent's (request 240) */
function putP(q,k,n,by=q.i){if(q.dead||n<=0)return;if(k==='poison'&&stat(q,'npo').length){log(q.i,`${vai(q)?q.name:'You'} can’t get poison counters.`,'q');return}n=playerCtr(G.players[by]||q,q,n,k);if(n<=0)return;const m=marks(q);m[k]=(m[k]||0)+n;log(q.i,`${vai(q)?q.name+' gets':'You get'} ${n}× ${({poison:'poison',energy:'energy',experience:'experience'})[k]||k}${k==='poison'?` (${m[k]} of 10)`:` (now ${m[k]})`}.`,k==='poison'&&!q.i?'bad':'q');}
const unt=i=>{if(!i.tap)return;if(cnt(i,'stun')){take(i,'stun',1);log(i.c,`${card(i).n}: removes a stun counter instead of untapping.`,'q')}else{i.tap=0;const L=fl(i,'bu');if(L.length&&G.active>=0)queue(G.players[i.c],i,L)}};
// any counters as a cost: whatever hurts least goes first
const anyPick=(p,o,self)=>p.bf.filter(i=>allC(i)-(i.loy||0)-(i.lo||0)>0&&(!o||i.id!==self&&(o===2||card(i).cr))).sort((a,b)=>(cnt(b,'m1')+cnt(b,'stun')-cnt(a,'m1')-cnt(a,'stun'))||(b.qc||0)-(a.qc||0)||val(a)-val(b));
const anyKind=i=>cnt(i,'m1')?'m1':cnt(i,'stun')?'stun':i.qc?'qc':Object.keys(i.ct||{})[0]||(i.p1>0?'p1':null);
const info=i=>({...(i.p1||i.ct||i.qc||i.loy>0||i.lo||i.age||i.sl>0?{cl:counterKinds(i).map(([k,n])=>[k,n])}:{}),p1c:cnt(i,'p1'),cc:allC(i),...(ownCtr(i)&&{oc:ownCtr(i)}),id:i.id,...(i.objectId!=null&&{objectId:i.objectId}),c:i.c,o:i.o??i.c,n:card(i).n,p:pow(i),q:tou(i),...((isTok(i)||i.cu||i.k0)&&{lk:copyValues(i)}),mv:card(i).cmc,ang:card(i).t.includes('Angel'),t:card(i).t});
const numAI=(s,p,it)=>num(s,p,it)??2;

// ---------- Mana ----------
// p's commanders wherever they are, the stack included
const commandersOf=p=>[...G.players.flatMap(q=>['cmd','bf','gy','ex','hand','lib','ph'].flatMap(z=>(q[z]||[]).filter(i=>i.cmd&&i.o===p.i))),
  ...G.stack.filter(s=>!s.trig&&!s.copy&&s.c?.cmd&&s.c.o===p.i).map(s=>s.c)];
// the colors in the identity of p's commanders ('' = colorless), null without a commander
function identityOf(p){
  const C=commandersOf(p);
  if(!C.length)return null;
  const ids=C.flatMap(i=>{const c=dbk(i.k0||i.k);return[...(c?.ci||c?.col||'')]});
  return [...'WUBRG'].filter(k=>ids.includes(k)).join('');
}
// "any type (color) that a land you control (an opponent controls) could produce": what the lands of these players add.
// Lands with the same sentence add nothing to it (Reflecting Pool next to Reflecting Pool).
function producible(p,seats,colorless){
  const C=new Set(),basic={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
  for(const q of seats){
    const granted=landGrants(q.i),lantern=q.bf.some(s=>card(s).fx.some(f=>f.op==='ln'));
    for(const i of q.bf){
      const c=card(i);if(!c.land)continue;
      for(const t of granted(c))C.add(basic[t]);
      if(lantern)for(const k of 'WUBRG')C.add(k); // Chromatic Lantern
      const held=atts(i).flatMap(s=>card(s).fx),swamp=held.find(f=>f.op==='isw');
      if(swamp){C.add(swamp.a[0]||'B');continue} // "Enchanted land is a Swamp"
      for(const f of held)if(f.op==='lm')for(const k of f.a[0])C.add(k); // "Enchanted land has "{T}: Add …""
      // mana abilities with a cost of their own (Gemstone Mine, the storage lands, Nykthos)
      for(const f of c.fx)if(f.op==='M'&&f.tr[0]==='a')for(const k of f.a[0]==='one'?'WUBRG':f.a[0].split('#')[0])if('WUBRGC'.includes(k))C.add(k);
      const flags=c.mana?.f||'',chosen=i.chosenColor&&c.fx.find(f=>f.tr==='N'&&f.op==='chosenMana');
      if(chosen){for(const k of (chosen.a[1]||'')+i.chosenColor)C.add(k);continue}
      if(!c.mana||/[ol]/i.test(flags))continue;
      for(const k of flags.includes('i')?identityOf(q)??c.mana.c:flags.includes('h')?q.mcol||'':c.mana.c)C.add(k);
      for(const k of flags.match(/[WUBRGC]/g)||[])C.add(k);
      for(const f of c.fx)if(f.op==='mif')for(const k of f.a[1])C.add(k);
    }
  }
  return [...'WUBRGC'].filter(k=>C.has(k)&&(colorless||k!=='C')).join('');
}
// the spell being paid for, so sources() can offer restricted mana (Giada, Pillar of the Paruns)
let PAYC=null;const withPay=(i,fn)=>{const o=PAYC;PAYC=i;try{return fn()}finally{PAYC=o}};
// a creature that came this turn may use {T}: with haste, or with "you may activate abilities of (other) creatures you control as though those creatures had haste" (N:hab[,o])
const tapReady=i=>has(i,'H')||G.players[i.c].bf.some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='hab'&&(f.a[0]!=='o'||s.id!==i.id)));
// "If you tap a permanent for mana, it produces twice as much of that mana instead" (N:mmul,2). Extra mana from
// other rules (Mirari's Wake, Wild Growth) isn't produced by the permanent and isn't multiplied.
const manaTimes=(p,i)=>stat(p,'mmul').reduce((k,{f})=>f.a[1]&&!(i&&fit(i,f.a[1],p))?k:k*(+f.a[0]||1),1);
// the cards exiled with a permanent (imprint); one that left and came back is a new object without them. N:imc: it taps for one mana of any of their colors (Chrome Mox, request 249)
const imprinted=i=>G.players.flatMap(q=>q.ex.filter(x=>x.av===i.id&&(x.avo==null||x.avo===i.objectId)||x.xl===i.id&&x.xlo===i.objectId));
// N:mrs,F,AB as the end of a pool key, for the mana such a source leaves over
const restriction=([F,AB])=>F==='-'?`#${AB==='*'?'':AB}#a`:!AB?`#${F}#s`:AB==='*'?`#${F}#*`:AB===F?`#${F}#=`:`#${F}#+${AB}`;
// N:g,FILTER,COLOR[,WHO[,C]]: "whenever you tap a land for mana, add an additional …". COLOR *: one of what it made. WHO A: whoever taps it
// (Mana Flare). FILTER imprint: lands with the name of the exiled card (Extraplanar Lens). C or a color word: only when it was tapped for
// that mana (Forsaken Monument, Caged Sun).
// The rules on the battlefield that change what p's mana sources make: {g, mrp, barbs}. It runs for every payment, so the printed
// card is looked up first and the full view is built only where such a rule can be.
// A copy of a token has only t2, a custom token neither k nor t: then the full view decides.
const mayHave=(i,key)=>{const c=i.copyDown||i.copyCustom||i.cu||i.vr?null:i.t2!=null?TOK[i.t2]:i.t!=null&&!i.ck?TOK[i.t]:i.k!=null?dbk(i.k):null;return !c||!!(c[key]||c.back?.[key]||c.front?.[key]||i.gx||i.copyFx||i.textChanges)};
function manaRules(p){
  const r={g:[],mrp:[],barbs:[]};
  for(const q of G.players)if(!q.dead)for(const s of q.em?.length?withEm(q):q.bf)if(mayHave(s,'xg')){
    const c=card(s);if(!c.xg)continue;
    for(const f of c.fx){
      const k=f.tr==='N'?f.op:f.tr==='tmA'&&(f.op==='L'||f.op==='K')&&f.a[1]==='X'?'barbs':'';
      if(!r[k])continue;
      if(k!=='barbs'&&!(q===p||(k==='g'?f.a[2]==='A':f.a[2]!=='Y'))||f.cnd&&k!=='barbs'&&!cond(f.cnd,q,s))continue;
      r[k].push({f,s,q});
    }
  }
  return r;
}
function extraFor({f,s,q},i,c,basics){
  const F=f.a[0];
  if(F==='nonLand')return !c.land;
  if(F==='Creature')return !!c.cr;
  if(F==='perm')return true;
  if(F==='imprint')return c.land&&imprinted(s).some(x=>card(x).n===c.n);
  if(!F||/^[A-Z][a-z]+$/.test(F)&&F!=='Artifact')return c.land&&(!F||c.t.includes(F)||basics.includes(F));
  return fit(i,F,q);
}
// N:mrp,FILTER,COLORS[,WHO[,1]]: "if a land is tapped for mana, it produces {B} instead of any other type" (a[3]: and amount), Contamination
function sources(p){
  const granted=landGrants(p.i);
  const r=[],{g:ex,mrp:swaps,barbs}=manaRules(p);
  const ln=p.bf.some(s=>card(s).fx.some(f=>f.op==='ln'));const LC={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
  const linkedM=xabL().length,MM=stat(p,'mmul').length,gmL=stat(p,'gm'),nca=ncaOn(p.i),strict=noLifeOrSacrifice();for(const i of p.bf){const c=card(i),mul=MM?manaTimes(p,i):1;if(nca&&c.cr||noAct(i)===2||strict&&c.mana&&(c.mana.f.includes('s')&&!c.land||c.mana.f.includes('p')&&!c.mana.c.includes('C')))continue;let m=c.mana;
    const chosen=i.chosenColor&&c.fx.find(f=>f.tr==='N'&&f.op==='chosenMana');
    if(chosen)m={c:[...new Set((chosen.a[1]||'')+i.chosenColor)].join(''),n:chosen.a[0]||'1',f:''}; // N:chosenMana,1,R: {R} or one mana of the chosen color
    if(gmL.length&&c.cr&&(!m||/^\d+$/.test(m.n))){const g=gmL.find(({f})=>fit(i,f.a[0],p));if(g&&(!m||+(g.f.a[2]||1)>+m.n))m={c:g.f.a[1],n:g.f.a[2]||'1',f:''};else if(g&&+(g.f.a[2]||1)===+m.n)m={...m,c:[...new Set(m.c+g.f.a[1])].join('')}}if(linkedM)m=linkedMana(i,m);const add=c.land?granted(c):[];
    if(ln&&c.land)m={c:'WUBRG',n:m?.n||'1',f:m?.f||''};{const w=atts(i).flatMap(s=>card(s).fx.filter(f=>f.op==='isw'))[0];if(w)m={c:w.a[0]||'B',n:'1',f:''}} // "Enchanted land is a Swamp/Island …" (N:isw[,color])
    for(const s of atts(i))for(const f of card(s).fx)if(f.op==='lm'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))&&(!m||/^\d+$/.test(m.n)))m={c:[...new Set((m?.c||'')+f.a[0])].join(''),n:String(Math.max(+(m?.n||1),+(f.a[1]||1))),f:m?.f||''}; // an Aura or Equipment: enchanted land/equipped creature has "{T}: Add …" (N:lm,colors,amount)
    if(add.length)m={c:[...new Set((m?.c||'')+add.map(t=>LC[t]).join(''))].join(''),n:m?.n||'1',f:m?.f||''};
    {const im=c.fx.some(f=>f.op==='imc')&&imprinted(i);if(im!==false){if(!im)continue;const C=[...new Set(im.flatMap(x=>[...card(x).col]))].join('');if(!C)continue;m={c:C,n:'1',f:''}}}
    if(!m||i.tap||i.held?.length||(c.cr&&i.sick&&!tapReady(i)))continue;let only=''; // what the mana left over may still pay for
    {const rs=c.fx.find(f=>f.tr==='N'&&f.op==='mrs');if(rs)only=restriction(rs.a);if(rs&&!(PAYC&&(PAYC.ab?rs.a[1]&&(rs.a[1]==='*'||fit(PAYC.ab,rs.a[1],p)):rs.a[0]!=='-'&&fit(PAYC,rs.a[0],p)))){if(!rs.a[2])continue;only='';m={...m,c:rs.a[2],n:rs.a[3]||m.n}}} // mana that may only be spent on some spells (a[2]: what it adds for anything else) // mana that may only be spent on some spells
    const mq=c.fx.find(f=>f.op==='mq');if(mq&&!cond(mq.a[0],p,i)){if(!mq.a[1])continue;m={...m,c:mq.a[1]}}
    // "If CONDITION, add … instead": N:mif,CONDITION,COLORS,AMOUNT
    for(const f of c.fx)if(f.op==='mif'&&cond(f.a[0],p,i))m={...m,c:f.a[1]||m.c,n:f.a[2]};
    const swap=swaps.length?manaSwap(swaps,i):null;if(swap){m={...m,c:swap.c,f:m.f.replace(/[dilohpz]/g,''),n:swap.one?'1':m.n};if(/[WUBRGC]/.test(m.f))m.f=m.f.replace(/[WUBRGC]/g,'')+swap.c}
    let n;const x=m.n.match(/^(.*?)-(\d+)$/);let bon=0,fee=0,full=0,pl='';
    if(m.f.includes('i')){const C=identityOf(p);if(C!=null)m={...m,c:C||'-'};if(m.c==='-'){if(!m.f.includes('C'))continue;m={...m,c:'C',n:'1',f:''}}}
    if(m.f.includes('h'))m={...m,c:p.mcol};if(c.t.includes('Treasure')&&stat(p,'gsp').length)m={...m,n:'2'};
    let more='';const also={}; // extra mana only when it is tapped for that color (a[3])
    for(const e of ex)if(extraFor(e,i,c,add)){if(e.f.a[3]){const k=colorLetter(e.f.a[3]);if(k)also[k]=(also[k]||0)+1;continue}bon++;if(/^[WUBRGC]+$/.test(e.f.a[1]||''))more+=e.f.a[1]}
    if(also[m.c]){bon+=also[m.c];delete also[m.c]} // it can't make anything else
    let cc=m.c;if(x){const own=(m.f.match(/[WUBRGC]/g)||[]).join('');pl=[...new Set(own+(swap?[]:add).map(t=>LC[t]).join(''))].join('');cc=swap||m.f.includes('i')?m.c:c.mana?.c||m.c;if(own==='C')cc=cc.replace('C','')||'C';full=(num(x[1],p,{id:i.id})||0)*mul;fee=+x[2];if(full+bon<=fee&&pl&&!(full+bon===fee&&[...cc].some(k=>!pl.includes(k))))fee=full=0;else if(full<1)continue;n=fee?full:1;if(!fee)cc=pl}else n=(num(m.n,p,{id:i.id})??(p.ai?2:1))*mul;
    const own=/\bSnow\b/.test(c.t)?n:0;n+=bon;if(c.land)for(const a of atts(i))for(const f of card(a).fx)if(f.op==='xm'){const k=f.a[0]==='chosen'?a.chosenColor:f.a[0];if(k){n+=Math.max(0,num(f.a[1]||'1',G.players[a.c],{id:a.id})??1);cc=[...new Set(cc+k)].join('')}} // N:xm,chosen: the color chosen as the Aura entered
    if(more)cc=[...new Set(cc+more)].join('');
    if(n<1)continue;
    if(p.ht&&c.land&&c.t.includes('Island')){n+=p.ht;cc=[...new Set(cc+'U')].join('')}if(m.f.includes('o')){const O=producible(p,foes(p),false);if(!O)continue;cc=O}if(/l/i.test(m.f)){const O=producible(p,[p],m.f.includes('l'));if(!O)continue;cc=O}const alsoK=Object.keys(also).filter(k=>cc.includes(k)).sort((x,y)=>also[y]-also[x])[0];
    r.push({i,c:cc,n,...(swap&&{sw:1}),...(only&&{only}),...(own&&{sn:own}),s:m.f.includes('s'),z:m.f.includes('z'),d:m.f.includes('d'),safe:m.f.split('d')[1]||'',...(fee?{fee,pl,pn:1+bon}:{}),...(alsoK&&!fee?{alt:{c:alsoK,n:n+also[alsoK]}}:{})})}
  if(p.ai&&!G.sim&&barbs.length)return spareLife(p,r,barbs).sort(byUse);
  return r.sort(byUse);
}
const byUse=(a,b)=>a.s-b.s||(a.d||0)-(b.d||0)||a.c.length-b.c.length||a.n-b.n;
// A computer doesn't tap itself to death next to Manabarbs: it keeps the lands whose damage it can't afford.
function spareLife(p,L,barbs){
  let life=p.life-1;
  return L.filter(s=>{const n=barbs.reduce((k,{f,q})=>k+(fit(s.i,f.flt,q)?+f.a[0]||1:0),0);if(n>life)return false;life-=n;return true});
}
const avail=p=>{const S=sources(p);let a=S.reduce((a,s)=>a+(s.fee?0:s.alt?.n||s.n),0)+Object.keys(p.pool).filter(k=>manaUsable(p,k)).reduce((a,k)=>a+p.pool[k],0);for(const s of S.filter(s=>s.fee).sort((x,y)=>y.n-x.n))if(a>=s.fee&&s.n-s.fee>(s.pl?s.pn:0))a+=s.n-s.fee;else if(s.pl)a+=s.pn;return a};
const fits=(pip,c)=>[...pip].some(x=>x==='P'||x==='2'||c.includes(x));
// returns a plan {tap:[ids],pool,life} or null
function planPay(p,cost,extra=0,x=0){
  const S=sources(p),F=S.filter(s=>s.fee).sort((a,b)=>b.n-a.n),g=Math.max(0,cost.g+extra+cost.x*x);if(!F.length)return smartManaPlan(p,cost.pips,g,S,planP(p,cost.pips,g,S));
  const N=S.filter(s=>!s.fee),pl=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl})),ok=planP(p,cost.pips,g,N)||planP(p,cost.pips,g,[...N,...pl(F)]);if(ok)return ok;
  const filters=F.filter(s=>s.n===1&&s.fee===1),big=F.filter(s=>!filters.includes(s));
  const filtered=filterPlan(p,cost.pips,g,[...N,...pl(big)],filters);if(filtered)return filtered;
  for(let k=1;k<=big.length;k++){const r=filterPlan(p,cost.pips,g,[...N,...pl(big.slice(k))],filters,big.slice(0,k));if(r)return r}return null}
// "{1}, {T}: Add one mana of …" (Prophetic Prism): such a source turns one colored pip into {1}.
// The plan taps it last, after the mana for its own cost.
function filterPlan(p,pips,g,src,filters,act=[]){
  const plain=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl}));
  const whole=planP(p,pips,g,[...src,...plain(filters)],act);
  if(whole||!filters.length)return whole;
  const [f,...rest]=filters,tried=new Set();
  for(let j=0;j<pips.length;j++){
    const pip=pips[j];
    if(tried.has(pip)||!(pip==='S'?f.sn:[...pip].some(k=>f.c.includes(k))))continue;
    tried.add(pip);
    const r=filterPlan(p,pips.filter((_,k)=>k!==j),g+1,src,rest,act);
    if(!r)continue;
    // One generic mana paid the filter, not the spell.
    for(let k=r.debits.length;k--;){const d=r.debits[k];if(!d.add&&!d.pip&&!d.fee){r.debits[k]={...d,fee:true};break}}
    r.debits.push({key:f.c,pip,id:f.i.id,fee:false,sn:!!f.sn});
    return {...r,tap:[...r.tap,f.i.id]};
  }
  return filterPlan(p,pips,g,[...src,...plain([f])],rest,act);
}
// Compare legal payments using only this seat's hand. Keep the original plan
// on ties. Preview mana affordability, never cast a spell or mutate a source.
function smartManaPlan(p,pips,g,S,base){
  if(!base||!PAYC||PAYC.ab||G.sim||!g||!p.hand.length)return base;
  const poolCount=Object.values(p.pool).reduce((a,b)=>a+b,0);
  const remaining=S.reduce((n,s)=>n+s.n,poolCount)-g-pips.length;
  if(!base.tap.length&&Object.keys(p.pool).length<2)return base;
  const goals=[],restricted=p.bf.some(i=>!i.tap&&card(i).fx.some(f=>f.op==='mrs'));
  if(remaining<1&&!restricted)return base;
  for(const h of p.hand){
    if(h.id===PAYC.id||card(h).land||!card(h).c?.pips.length)continue;
    const {cost,extra}=costOf(p,h);
    const generic=Math.max(0,cost.g+extra);
    if(cost.x||!cost.pips.length||(!restricted&&generic+cost.pips.length>remaining))continue;
    const src=restricted?withPay(h,()=>sources(p)).filter(s=>!s.fee):S;
    goals.push({pips:cost.pips,generic,src});
  }
  if(!goals.length)return base;
  function score(pl){
    const used=new Set(pl.tap),pool={...pl.pool};
    if(!p.ai)for(const k in pl.over)pool[k]=(pool[k]||0)+pl.over[k];
    const after={...p,hand:undefined,pool,life:p.life-pl.life}; // no hand: nothing is noted as paid here
    let count=0;
    for(const goal of goals){
      const next=planP(after,goal.pips,goal.generic,goal.src.filter(s=>!used.has(s.i.id)));
      if(next&&!next.life)count++;
    }
    return count;
  }
  let best=base,high=score(base);
  const seen=new Set(),sacrifices=pl=>S.filter(s=>s.s&&pl.tap.includes(s.i.id)).length;
  const limit=sacrifices(base);
  for(const goal of goals){
    if(high===goals.length||seen.size>=12)break;
    const key=goal.pips.join('/');
    if(seen.has(key))continue;
    seen.add(key);
    const weight=c=>goal.pips.reduce((n,pip)=>n+Number([...pip].some(k=>c.includes(k))),0);
    // Reserve individual pips, e.g. one W and one U out of WWUU.
    const reserve=planP(p,goal.pips,0,goal.src);
    if(!reserve)continue;
    const ids=new Set(reserve.tap);
    const rank=s=>Number(ids.has(s.i.id));
    const ordered=S.slice().sort((a,b)=>a.s-b.s||rank(a)-rank(b));
    const pl=planP(p,pips,g,ordered,[],{rank,weight,spare:reserve.pool});
    if(!pl||pl.life>base.life||sacrifices(pl)>limit)continue;
    const n=score(pl);
    if(n>high){best=pl;high=n}
  }
  return best;
}
// Mana provenance stays with the pool when the source has left play.
// Plans contain debits only. Evaluating a preview must not consume mana.
// sn: mana from a snow source, the only mana that pays for {S}. Extra mana that something else adds
// (Wild Growth on a snow land) isn't snow mana.
const isSnow=i=>!!i&&/\bSnow\b/.test(card(i).t);
function manaOrigin(i,n,sn=isSnow(i)){
  const o={id:i?.id,type:i?card(i).t:'',n,...(sn&&{sn:1})},rules=i?card(i).fx.filter(isRider):[];
  if(rules.length){
    o.rules=rules.map(riderText);
    // a trigger still needs its source when that has left the battlefield
    if(rules.some(f=>f.tr==='msp'))o.when={id:i.id,objectId:i.objectId,k:i.k,o:i.o,c:i.c,...(i.t!=null&&{t:i.t})};
  }
  return o;
}
// keep: "until end of turn, you don't lose this mana as steps and phases end"
function floatMana(p,key,n,i,keep,sn){
  if(!(n>0))return;
  p.pool[key]=(p.pool[key]||0)+n;
  const list=(p.manaOrigins??={})[key]??=[];
  if(keep)list.push({...manaOrigin(i,n,sn),keep:G.turns});
  else pushOrigin(list,manaOrigin(i,n,sn));
}
// mana that stays until end of turn is spent last
function pushOrigin(list,origin){
  const k=list.findIndex(o=>o.keep!=null);
  if(k<0)list.push(origin);else list.splice(k,0,origin);
}
function spendReceipt(p,pl,spell){
  const colors={},sources=[];
  function record(origin,key,pip,n){
    if(!spell||!n)return;
    const available=[...manaKey(key)].filter(c=>'WUBRGC'.includes(c)&&(!pip||pip==='S'||pip.includes(c)));
    if(!available.length)return;
    const choice=available.length>1&&card(spell).fx.some(f=>f.cnd?.includes('spent!'))?
      rulePick(p,['mana',spell.id,origin.id,sources.length],'Choose mana for '+card(spell).n,available):0;
    const color=available[choice];
    colors[color]=(colors[color]||0)+n;
    sources.push({...origin,color,n});
  }
  for(const d of pl.debits||[]){
    if(d.add){pushOrigin((p.manaOrigins??={})[d.key]??=[],manaOrigin(byId(d.id),d.add));continue}
    if(d.id!=null){if(!d.fee)record(manaOrigin(byId(d.id),1,d.sn),d.key,d.pip,1);continue}
    const list=p.manaOrigins?.[d.key];
    let at=d.sn==null?0:list?.findIndex(o=>!!o.sn===d.sn)??0;
    if(at<0)at=0;
    const origin=list?.[at];
    if(!d.fee)record(origin||{type:''},d.key,d.pip,1);
    if(origin&&!--origin.n)list.splice(at,1);
  }
  return {colors,sources};
}
// act = lands such as Cabal Coffers whose cost is paid beforehand
// A pool key such as R#artifact is mana that may only be spent on spells that fit the filter behind # and on
// activated abilities of permanents that fit it. A third part narrows that: #s only spells, #a only abilities, #* such
// spells and any ability (C##a: only to activate abilities), #= both alike, #+FILTER abilities of permanents that fit another filter.
const manaKey=k=>k.split('#')[0];
function manaUsable(p,key){
  const [,only,mode]=key.split('#'),ab=PAYC?.ab;
  if(only==null)return true;
  if(!PAYC||mode==='s'&&ab||mode==='a'&&!ab)return false;
  if(ab&&mode?.[0]==='+')return fit(ab,mode.slice(1),p);
  // without a third part the filter is written in lower case (R#artifact), with one it stands as in the card data
  return !only||mode==='*'&&!!ab||fit(ab||PAYC,mode?only:only.replace(/(^|\/)([a-z])/g,(w,s,c)=>s+c.toUpperCase()),p);
}
// {S} is paid with mana from a snow source, whatever its color. The other pips take other mana first; if that
// doesn't work out, {S} takes its mana first.
function planP(p,pips0,g,src,act=[],prefer=null){
  const snow=pips0.filter(q=>q==='S');
  if(!snow.length)return planQ(p,pips0,g,src,act,prefer);
  const rest=pips0.filter(q=>q!=='S').sort((a,b)=>a.length-b.length);
  const own=()=>prefer&&{...prefer,spare:{...prefer.spare}};
  return planQ(p,[...rest,...snow],g,src,act,own(),true)||planQ(p,[...snow,...rest],g,src,act,own(),true);
}
const snowMana=(p,k)=>Math.min(p.pool[k]||0,(p.manaOrigins?.[k]||[]).reduce((n,o)=>n+(o.sn?o.n:0),0));
function planQ(p,pips0,g,src,act,prefer,snowy=false){
  const usable=k=>manaUsable(p,k);src=[...src];
  // a land that pays for its own ability (Faceless Haven, Mutavault) is tapped last
  const own=s=>!!PAYC?.ab&&s.i.id===PAYC.ab.id;if(src.some(own))src=[...src.filter(s=>!own(s)),...src.filter(own)];
  const pool={...p.pool},use=[],fz=[];let life=0;const left=src.map(s=>s.n),leftS=src.map(s=>Math.min(s.sn||0,s.n));
  const poolS={};if(snowy)for(const k in pool)poolS[k]=snowMana(p,k);
  const debits=[];
  const debit=(key,pip,id,fee=false,sn)=>{if(p.hand)debits.push({key,pip,id,fee,...(sn!=null&&{sn})})};
  // one mana of a source: next to {S} its other mana goes first (only extra mana of a snow land isn't snow mana)
  const take=(j,pip,fee)=>{
    if(src[j].alt&&!use.includes(j)&&(!pip||pip.includes(src[j].alt.c))){src[j]={...src[j],...src[j].alt,alt:null};left[j]=src[j].n} // tapped for {C}, it gives more (Forsaken Monument)
    const sn=leftS[j]>0&&(pip==='S'||!snowy||left[j]<=leftS[j]);
    debit(src[j].c,pip,src[j].i.id,fee,sn);left[j]--;if(sn)leftS[j]--;
  };
  const takePool=(k,pip,fee)=>{
    if(!snowy){debit(k,pip,undefined,fee);pool[k]--;return}
    const sn=poolS[k]>0&&(pip==='S'||pool[k]<=poolS[k]);
    debit(k,pip,undefined,fee,sn);pool[k]--;if(sn)poolS[k]--;
  };
  const pips=snowy?pips0:[...pips0].sort((a,b)=>a.length-b.length);
  const plain=(have,snow)=>snowy&&have<=snow?1:0;
  const pip1=pip=>{
    const pk=Object.keys(pool).filter(k=>pool[k]>0&&usable(k)&&(pip==='S'?poolS[k]>0:[...pip].some(q=>manaKey(k).includes(q)))).sort((a,b)=>plain(pool[a],poolS[a])-plain(pool[b],poolS[b])||b.includes('#')-a.includes('#')||a.length-b.length)[0];if(pk){takePool(pk,pip);return true}
    const order=src.map((s,j)=>j);if(snowy)order.sort((a,b)=>plain(left[a],leftS[a])-plain(left[b],leftS[b]));
    for(const j of order)if(left[j]>0&&(pip==='S'?leftS[j]>0:[...pip].some(k=>src[j].c.includes(k)))){take(j,pip);if(!use.includes(j))use.push(j);if(src[j].d&&!(pip==='S'&&src[j].c.includes('C'))&&![...pip].some(k=>k==='C'||src[j].safe.includes(k)&&src[j].c.includes(k)))life++;if(src[j].z&&!/C/.test(pip==='S'?src[j].c:pip))fz.push(src[j].i.id);return true}
    if(pip.includes('P')&&p.life>6&&!lifeFixed(p)&&!noLifeOrSacrifice()){life+=2;return true}return false};
  const gen=(g,fee=false)=>{
    for(const j of use)while(g>0&&left[j]>0){take(j,null,fee);g--}
    if(prefer)for(const k of Object.keys(pool).filter(usable))while(g>0&&pool[k]>0&&prefer.spare[k]>0){takePool(k,null,fee);prefer.spare[k]--;g--}
    for(const k of Object.keys(pool).filter(usable).sort((a,b)=>b.includes('#')-a.includes('#')||(prefer?prefer.weight(a)-prefer.weight(b):0)||(a!=='C')-(b!=='C')||a.length-b.length))while(g>0&&pool[k]>0){takePool(k,null,fee);g--}
    const rest=src.map((s,j)=>j).filter(j=>!use.includes(j)).sort((a,b)=>own(src[a])-own(src[b])||src[a].s-src[b].s||(prefer?prefer.rank(src[a])-prefer.rank(src[b]):0)||(src[a].c!=='C')-(src[b].c!=='C')||src[a].c.length-src[b].c.length);
    while(g>0){
      if(!rest.length)return false;
      const fit=rest.filter(j=>left[j]<=g&&!src[j].s),pool1=fit.length?fit:rest.filter(j=>!src[j].s).length?rest.filter(j=>!src[j].s):rest;
      let j=prefer&&fit.length?fit.find(j=>!prefer.rank(src[j])):undefined;
      j??=fit.length?fit.reduce((a,b)=>left[b]>left[a]?b:a):pool1.reduce((a,b)=>left[b]<left[a]?b:a);
      rest.splice(rest.indexOf(j),1);if(g>0&&left[j]>0){take(j,null,fee);g--}use.push(j);while(g>0&&left[j]>0){take(j,null,fee);g--}}
    return true};
  const ac=act.map(s=>s.c).join(''),late=act.length?pips.filter(q=>[...q].some(k=>ac.includes(k))):[];
  for(const q of pips)if(!late.includes(q)&&!pip1(q))return null;
  for(const s of act){if(!gen(s.fee,true))return null;debits.push({add:s.n,id:s.i.id,key:s.c});pool[s.c]=(pool[s.c]||0)+s.n}
  for(const q of late)if(!pip1(q))return null;
  if(!gen(g))return null;
  const over={},surplus=[];
  for(const j of use)if(left[j]>0){
    const key=src[j].c+(src[j].only||'');
    over[key]=(over[key]||0)+left[j];
    if(leftS[j])surplus.push({key,id:src[j].i.id,n:leftS[j],sn:true});
    if(left[j]>leftS[j])surplus.push({key,id:src[j].i.id,n:left[j]-leftS[j],sn:false});
  }
  return{debits,surplus,tap:[...use.map(j=>src[j].i.id),...act.map(s=>s.i.id)],pool,life,over,...(fz.length?{fz}:{})};
}
const tmA=(p,i)=>{for(const f of card(i).fx)if(f.tr==='tm'&&(!f.cnd||cond(f.cnd,p,i)))apply(f,p,i,undefined,{id:i.id})};
function tapForMana(p,i){
  if(i.tap)return;
  i.tap=1;
  btEv(p,i);
  tmA(p,i);
  manaWatchers(p,i);
}
function manaWatchers(p,i){
  for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xt'),{xc:p.i});
  // tms: "whenever you tap ~ for mana" when it isn't a mana ability itself; tmA=FILTER: whenever anyone taps such a permanent for mana
  const own=fl(i,'tms');if(own.length){i.pmx=G.turns;queue(p,i,own,{xc:p.i})} // pmx: something watched, so the tap can't be taken back
  for(const q of alive())for(const s of q.em?.length?withEm(q):q.bf)if(mayHave(s,'aB')&&card(s).aB&&onDuty(s))
  {const L=fl(s,'tmA').filter(f=>fit(i,f.flt,q));if(L.length){i.pmx=G.turns;queue(q,s,L,{subj:info(i),xc:p.i})}}
}
// An ability with {T} and a cost of its own that adds mana (Nykthos, Castle Garenbrig) taps the permanent for mana, too
const mostDevotion=(p,it)=>[...'WUBRG'].sort((x,y)=>(num('v'+y,p,it)||0)-(num('v'+x,p,it)||0))[0];
function abilityTapsForMana(p,i,f){
  tmA(p,i);manaWatchers(p,i);
  const made=[...new Set(card(i).fx.filter(x=>x.op==='M'&&x.tr===f.tr).flatMap(x=>x.a[1]==='dv'?[mostDevotion(p,{id:i.id})]:[...x.a[0]==='one'?'WUBRG':x.a[0].split('#')[0]]).filter(k=>'WUBRGC'.includes(k)))].join(''),c=card(i);
  if(!made||p.ai&&!G.sim&&!smart(p))return;
  const rules=manaRules(p),swap=manaSwap(rules.mrp,i),same=swap?.c||made;
  for(const e of rules.g)if(extraFor(e,i,c,[])&&(!e.f.a[3]||same===colorLetter(e.f.a[3])))floatMana(p,/^[WUBRGC]+$/.test(e.f.a[1]||'')?e.f.a[1]:same,1,i,false,false);
  if(c.land)for(const a of atts(i))for(const x of card(a).fx)if(x.op==='xm'){
    const k=x.a[0]==='chosen'?a.chosenColor:x.a[0];
    if(k)floatMana(p,k,Math.max(0,num(x.a[1]||'1',G.players[a.c],{id:a.id})??1),i,false,false);
  }
}
// What a permanent makes instead (N:mrp). With several such rules its controller decides which one counts last.
function manaSwap(rules,i){
  const L=rules.filter(({f,q})=>fit(i,f.a[0],q)).map(({f})=>f);
  return L.length?{c:[...'WUBRGC'].filter(k=>L.some(f=>f.a[1].includes(k))).join(''),one:L.some(f=>f.a[3])}:null;
}
// Rules on the source of mana that look at what the mana is spent on. They are noted with the mana when it is
// made (manaOrigin), because the source may be gone when it is spent.
const isRider=f=>f.tr==='msp'||f.tr==='N'&&(f.op==='mrc'||f.op==='mrk'||f.op==='mru');
const riderText=f=>f.tr+(f.flt!=null?'='+f.flt:'')+(f.cnd?'?'+f.cnd:'')+':'+[f.op,...f.a].join(',');
const riderSources=spent=>[...new Map((spent?.sources||[]).filter(x=>x.rules).map(x=>[x.id,x])).values()];
// "If that mana is spent on …": N:mrc,FILTER,N (it enters with N more +1/+1 counters) and N:mrk,FILTER,KEYWORDS
// (it has them until end of turn). N:mru,FILTER: that spell can't be countered (Cavern of Souls, request 243).
function manaRiders(p,i,c,it){
  for(const m of riderSources(it.spent))for(const f of m.rules.map(parseFx)){
    if(f.tr!=='N'||!costHit(c,f.a[0],p,i))continue;
    if(f.op==='mru'){it.nc=1;continue}
    const r=it.rider??={n:0,k:''};
    if(f.op==='mrk')r.k+=f.a[1];
    else r.n+=num(f.a[1]||'1',p,{id:m.id,subj:{id:i.id}})||0;
  }
}
function doPay(p,pl,spell){
  const spent=spendReceipt(p,pl,spell);
  p.pool={...pl.pool};
  if(!p.ai){
    if(pl.surplus)for(const x of pl.surplus)floatMana(p,x.key,x.n,byId(x.id),false,x.sn);
    else for(const k in pl.over)floatMana(p,k,pl.over[k]);
  }
  if(pl.life)hurt(p,pl.life,'pain land');/* mana flag z: tapped for colored mana, it doesn't untap during the next untap step (Cinder Marsh) */for(const id of pl.fz||[]){const i=byId(id);if(i)i.frz=1}
  for(const id of pl.tap){const i=byId(id);if(!i||i.tap)continue;i.tpa=G.an;i.pm=null;tapForMana(p,i);if(card(i).mana?.f.includes('s'))sacr(i);else if(card(i).land&&all().some(s=>card(s).fx.some(f=>f.op==='sca')))move(i,'hand')}
  return spent;
}
const BLT=/^(Plains|Island|Swamp|Mountain|Forest)$/;
// Land type additions start in layer 4, before ability removal in layer 6.
// A type setter invalidates a grant on the land itself (dependency).
// Independent grants on other permanents instead compare timestamps.
function landGrants(seat){
  const normal=[],afterMoon=[],moon=G.layers?.moon;
  for(const s of all()){
    const c=card0(s);
    if(moon!=null&&c.land&&!/\bBasic\b/.test(c.t))continue;
    for(const f of c.fx)if(f.tr==='N'&&f.op==='l'&&(f.a[1]==='A'||s.c===seat)){
      normal.push(f.a[0]);
      if(moon!=null&&(s.layerStamp||0)>=moon)afterMoon.push(f.a[0]);
    }
  }
  return c=>moon!=null&&!/\bBasic\b/.test(c.t)?afterMoon:normal;
}
const landT=i=>{
  const r=landGrants(i.c)(card(i));
  for(const s of atts(i))for(const f of card(s).fx)if(f.op==='isw')r.push(wordGroups[1]['WUBRG'.indexOf(f.a[0]||'B')]);
  return r;
};
const hatT=(c,t,i,p)=>isT(c,t)||!!G?.oft&&offType(c,t,i,p)||!!i&&c.land&&BLT.test(t)&&i.id!=null&&byId(i.id)===i&&landT(i).includes(t);
const sharesType=(c,L)=>{const T=ctyp(c);return T.length>0&&L.some(x=>{const U=ctyp(card(x));return U.length>0&&(T.includes('*')||U.includes('*')||U.some(t=>T.includes(t)))})};
const costHit=(c,flt,p,i,partial)=>!flt||flt.split('/').some(a=>!a||a.split('.').every(m=>{
  if(m.startsWith('nm_'))return c.n===decodeURIComponent(m.slice(3)); // a card named …
  if(m.startsWith('nnm_'))return c.n!==decodeURIComponent(m.slice(4));
  if(m.startsWith('name:'))return encodeURIComponent(c.n).replaceAll('.','%2E')===m.slice(5);
  if(m==='atkopp'){const a=i&&p&&G.cb?.atks.find(x=>x.id===i.id);return !!a&&a.def!==p.i&&a.pw==null} // attacking one of your opponents
  if(/^if[A-Z]/.test(m))return !p?.ai||costHit(c,m.slice(2),p,i); // "counter target spell if it's blue": any target is legal for a person, the effect checks it (request 230)
  if(m==='odd'||m==='even')return !!(c.cmc%2)===(m==='odd'); // its mana value (on the stack with X: cmc of the card)
  if(m==='ntg')return true; // "another target": what the earlier targets rule out is checked where targets are chosen (notAimed, aim0)
  if(/^n?is_/.test(m))return !!i&&m.slice(m.indexOf('_')+1).split('_').includes(''+(i.x0??i.id))===(m[0]==='i'); // one of these objects (wayFilter)
  if(m==='goaded')return !!i&&i.id!=null&&goaders(i).length>0;
  if(m==='gyex')return !!i&&i.id!=null&&['gy','ex'].includes(where(i.id)?.z); // a spell cast from a graveyard or from exile
  if(m==='casc')return c.fx.some(f=>f.tr==='cs'&&f.op==='dc'); // it has cascade
  if(m==='nhand')return !!i&&i.id!=null&&where(i.id)?.z!=='hand'; // a spell cast from anywhere other than the hand
  if(m==='fromGY'||m==='fromEX')return !!i&&i.id!=null&&where(i.id)?.z===(m==='fromGY'?'gy':'ex'); // a spell cast from there
  // mana for turning a permanent face up (turnsMorph: for a morph cost or the mana cost of a manifested card), for unlocking a door
  if(m==='turnsUp')return !!i?.fu;if(m==='turnsMorph')return i?.fu===1;if(m==='unlocks')return !!i?.ulk;
  if(m==='faceUp')return !i||i.vr!=='fd';
  if(m==='tuT')return i?.tuT!=null&&i.tuT===G.turns; // it was turned face up this turn
  if(m==='hasMorph')return !!i&&i.vr!=='fd'&&/^m?$/.test(morphOf(c)?.a[1]??'-');
  if(m==='faceDown')return c===FDSPELL||!!i&&i.vr==='fd'; // a spell cast face down
  if(m==='tough')return c.cr&&(i&&G&&byId(i.id)===i?tou(i)>pow(i):(+c.q||0)>(+c.p||0)); // toughness greater than power
  if(m==='xcost')return !!c.c?.x; // {X} in its mana cost
  if(m==='notHand')return !!i&&!(i.wasCast&&i.cff==='hand'); // it wasn't cast from the hand
  if(m==='castOut')return !!i&&!!i.wasCast&&i.cff!=='hand'; // it was cast from anywhere other than the hand
  if(m==='fromGr')return !!i&&(i.ff==='gy'||i.cff==='gy'); // it entered or was cast from a graveyard
  if(m==='fromMyGr')return !!i&&(i.ff==='gy'||i.cff==='gy')&&i.o===p?.i;
  if(m==='natkd')return !!i&&i.atk!==G.turns; // it didn't attack this turn
  if(m==='nfresh')return !!i&&i.ent!==G.turns;
  if(m==='dcy'||m==='ndcy')return (!!c.fx?.some(f=>f.tr==='k'&&f.op==='eoc')&&(c.kw||'').includes('j'))===(m==='dcy'); // it has (doesn't have) decayed
  if(m==='gyBf')return i?.gz==='bf'+G.turns; // put into the graveyard from the battlefield this turn
  if(m==='shy')return !!p&&sharesType(c,p.bf.filter(x=>card(x).cr)); // shares a creature type with a creature you control
  if(m==='gyLib')return i?.gz==='lib'+G.turns; // put into the graveyard from the library this turn
  if(m==='gyNbf'){const g=/^([a-z]+)(\d+)$/.exec(i?.gz||'');return !!g&&+g[2]===G.turns&&g[1]!=='bf'} // from anywhere but the battlefield
  if(m==='gyTurn'){const g=/^([a-z]+)(\d+)$/.exec(i?.gz||'');return !!g&&+g[2]===G.turns} // put into the graveyard this turn
  if(m==='noctr')return !i||!allC(i); // no counters
  if(m==='nop1c')return !(i?.p1>0);
  if(m==='cyc')return c.fx.some(f=>f.tr[0]==='y'&&f.op!=='sus'&&f.op!=='fts'); // it has a cycling ability
  if(m==='nosame'||m==='nosameT')return !!p&&!p.bf.some(x=>x.id!==i?.id&&(m==='nosame'||isTok(x))&&card(x).n===c.n); // you control no other permanent (no token) with its name
  if(m==='own')return !!i&&!!p&&i.o===p.i; // a permanent you own
  if(m==='fresh')return !!i&&i.ent===G.turns; // it entered this turn
  if(m==='enchanted'||m==='unenchanted')return (!!i&&atts(i).some(x=>card(x).aura))===(m==='enchanted');
  if(m==='myAura')return !!i&&!!p&&atts(i).some(x=>card(x).aura&&x.c===p.i); // enchanted by an Aura you control
  if(m==='non@')return !(p&&hatT(c,p.typ,i,p)); // not of the chosen type
  if(m==='atkme'||m==='atkmine')return attacksPlayer(i,p,m==='atkmine'); // attacking you (atkmine: or a planeswalker you control)
  if(m==='@')return !!p&&hatT(c,p.typ,i,p);if(m==='token')return!!i&&isTok(i);if(m==='fly'||m==='nofly')return(i&&G?has(i,'F',partial):c.kw.includes('F'))===(m==='fly');if(m==='nontoken')return!i||!isTok(i);
  if(m==='equipped')return !!i&&atts(i).some(x=>card(x).t.includes('Equipment'));if(m==='cmdr'||m==='noncmdr')return !!i?.cmd===(m==='cmdr');if(m.startsWith('xct_'))return i?.xct===m.slice(4);if(/^ctl\d/.test(m))return !!i&&i.c===+m.slice(3);if(/^hitBy\d/.test(m))return !!i&&wasHitBy(+m.slice(5),i.c);if(m==='cmdType')return !!p&&sharesType(c,commandersOf(p));
  if(m==='perm')return c.perm;if(m==='Kicked')return!!i?.kkd;if(m==='Unpaid')return!!i?.npd;if(m==='hasKick')return !!kickOf(c)&&isKicked(c);if(m==='manab')return !!c.mana;if(m==='hist')return/Artifact|Legendary|Saga/.test(c.t);if(m==='mono')return(c.col||'').length===1;if(m==='multi')return(c.col||'').length>1;if(m==='onc'){const h=i?.at!=null&&byId(i.at);return!!h&&card(h).cr}if(/^no\d/.test(m))return i?.id!==+m.slice(2);if(/^pl\d/.test(m))return c.cr&&(i?pow(i):+c.p||0)<+m.slice(2);if(m==='atkr')return!!i?.wa||!!G.cb?.atks.some(a=>a.id===i?.id);if(m==='ubk'||m==='bkd'){const a=G.cb?.atks.find(a=>a.id===i?.id);return!!a&&G.step!=='declareAttackers'&&isBlocked(G.cb,a)===(m==='bkd')}if(m==='blkr')return!!i?.wb||!!G.cb&&(Object.values(G.cb.bl).some(b=>b.includes(i?.id)));if(m==='tox')return i&&G?toxic(i)>0:c.fx.some(f=>f.op==='tox');if(m==='p1c')return i?.p1>0;if(m==='m1c')return i?.p1<0;if(m==='ctr')return!!i&&allC(i)>0;if(m==='mod')return!!i&&modif(i);if(m==='pgb')return!!i&&c.cr&&pow(i)>(i.bp??star(c.p,i));if(m==='dtt')return!!i&&(G.dt||[]).includes(i.id);if(m.startsWith('nocn:'))return!cnt(i,m.slice(5));if(m.startsWith('cn:')||m.startsWith('cn_'))return cnt(i,m.slice(3))>0;if(m==='even')return c.cmc%2===0;if(m==='atkd')return!!i&&i.atk===G.turns;if(m==='dmgd')return!!i&&(i.dmg>0||i.dmt===G.turns);if(m==='hme')return!!i&&i.hy===(p?.i??0)+'-'+G.turns;if(m==='dfd')return i&&G?has(i,'d',partial):c.kw.includes('d');if(m==='nown')return!!i&&i.o!==(p?.i??i.c);if(m==='pir3'){const d=i&&G.players[i.c]?.pdn;return d?.t===G.turns&&d.L.length>=3}if(m==='chc')return!!p&&c.col.includes(p.mcol);if(m==='maxs')return!!i&&G.players[i.c].spd>=4;if(m==='opp')return!!i&&!!p&&i.c!==p.i;if(m==='mine')return!!i&&!!p&&i.c===p.i;if(m.startsWith('obj:'))return !!i&&i.id+'-'+(i.objectId??0)===m.slice(4);if(m.startsWith('id:'))return i?.id===+m.slice(3);if(m==='nocmd')return !i?.cmd;if(m==='cmd')return !!i?.cmd;if(m==='tapped')return !!i?.tap;if(m==='untapped')return !!i&&!i.tap;if(/^n?kw.$/.test(m)){const k=m.at(-1);return(i&&G?has(i,k,partial):c.kw.includes(k))===(m[0]==='k')}if(m==='untapped')return!!i&&!i.tap;if(/^le\d/.test(m))return c.cmc<=+m.slice(2);if(/^eq\d/.test(m))return c.cmc===+m.slice(2);if(/^mv\d/.test(m))return c.cmc>=+m.slice(2);if(/^lt\d/.test(m))return c.cmc<+m.slice(2);if(/^pw\d/.test(m))return i?pow(i)>=+m.slice(2):(+c.p||0)>=+m.slice(2);if(/^tg\d/.test(m))return i?tou(i)>=+m.slice(2):(+c.q||0)>=+m.slice(2);if(/^tq\d/.test(m))return i?tou(i)<+m.slice(2):(+c.q||0)<+m.slice(2);
  if(m==='nonColorless')return !!c.col;return m.startsWith('non')?!hatT(c,m.slice(3),i,p):m==='Colorless'?!c.col:hatT(c,m,i,p)}));
function attacksPlayer(i,p,walkers){
  const a=i&&p&&G.cb?.atks.find(x=>x.id===i.id);
  if(!a||a.def!==p.i)return false;
  if(a.pw==null)return true;
  const w=walkers&&byId(a.pw);
  return !!w&&card(w).loy!=null;
}
const isTok=i=>i.t!=null||!!i.cu&&!i.k||!!i.tk;
/* the spells a player cast this turn, for "the first creature spell you cast each turn" (condition fst!FILTER!N: the next one
   that fits is the Nth). A face-down spell is kept without its name, since every player's list is public. */
const noteCast=(p,i,back)=>{const L=p.csl&&p.csl.t===G.turns?p.csl.L:[];p.csl={t:G.turns,L:[...L,i.vr==='fd'?{fd:1}:{k:i.k,...(i.vr&&{vr:i.vr}),...(i.t!=null&&{t:i.t}),...(back&&{f:1})}]}};
const castSoFar=(p,flt)=>!p.csl||p.csl.t!==G.turns?0:p.csl.L.filter(x=>costHit(x.fd?FDSPELL:x.f?card(x).back||card(x):card(x),flt,p)).length;
const fit=(i,flt,p)=>costHit(card(i),flt,p,i);
const total=(o,x=0)=>o.cost.pips.length+Math.max(0,o.cost.g+o.extra+(o.cost.x||0)*x);
function normalTiming(p){
  return G.active===p.i&&!G.stack.length&&!G.cb&&(G.mine===p.i+1||p.ai&&['precombatMain','postcombatMain','main1','main2'].includes(G.step));
}
// flash as printed, under a condition (N?ctl!Desert!1:B,0,0,f) or granted to the player's spells (N:fls,FILTER)
function hasFlash(p,i){
  const c=card(i);
  return c.kw.includes('f')||c.fx.some(f=>f.tr==='N'&&f.op==='B'&&f.cnd&&(f.a[2]||'').includes('f')&&cond(f.cnd,p,i))||
    p.flg?.t===G.turns&&p.flg.L.some(e=>!e.f||fit(i,e.f,p))|| // this turn (op flg)
    stat(p,'fls').some(({f})=>fit(i,f.a[0],p));
}
function flashFee(p,i){
  const c=card(i),f=c.fx.find(x=>x.tr==='N'&&x.op==='flashCost');
  if(!f||c.inst||normalTiming(p)||hasFlash(p,i))return 0;
  return +f.a[0];
}
function preparedSource(i){
  const s=byId(i.preparedBy);
  return s&&s.objectId===i.preparedObject&&s.prepared===i.id?s:null;
}
function preparePermanent(i){
  const c=card(i),p=G.players[i.c];
  if(c.mode!=='Pre'||!c.back||i.prepared!=null)return;
  const copy={id:G.nid++,objectId:nextObject(),k:c.n,c:p.i,o:p.i,f:1,preparedBy:i.id,preparedObject:i.objectId};
  p.ex.push(copy);i.prepared=copy.id;
}
// An alternative cost (alt: overload, evoke, flashback, madness …) takes the place of the mana cost only: the commander tax,
// increases and reductions still apply (CR 118.9d). fd: cast face down, a colorless creature spell without a name.
const FDSPELL={n:'',t:'Creature',cr:true,perm:true,col:'',ci:'',kw:'',cmc:0,fx:[],c:{g:0,pips:[],x:0,cmc:0}};
// the spell a counterspell is being cast at, for costOf
let COUNTERED=null;const withCountered=(it,fn)=>{const o=COUNTERED;COUNTERED=it||null;try{return fn()}finally{COUNTERED=o}};
const cardTypesShared=(c,L)=>new Set(L.flatMap(x=>'Artifact Battle Creature Enchantment Instant Kindred Land Planeswalker Sorcery'.split(' ').filter(t=>isT(c,t)&&isT(card(x),t)))).size;
// What activating costs: "This ability costs {N} less" (N:abr,COUNT[,COLORS][,COST of the ability it belongs to]) and
// "Activated abilities of FILTER cost {N} less" (N:acl,FILTER,N[,WHO][,FLAGS]). WHO: empty = yours, A = everybody's.
// A negative N makes them cost more. FLAGS: 0 = may drop below one mana, m = not for mana abilities, y = cycling only. FILTER @x = the permanent it is
// attached to, gy = cards in your graveyard. chosenX: the X that was chosen, if there is one.
function abilityCost(p,i,f,cost,chosenX){
  const key=f.tr.slice(1).split('|')[0],pips=[...cost.pips];
  let cut=0,keep=0;
  for(const q of card(i).fx)if(q.op==='abr'&&q.tr==='N'&&(!q.a[2]||q.a[2]===key)&&(!q.cnd||cond(q.cnd,p,i))){
    const n=num(q.a[0],p,i)||0;
    if(!q.a[1]){cut+=n;continue}
    for(let k=0;k<n;k++)for(const x of q.a[1]){const at=pips.indexOf(x);if(at>=0)pips.splice(at,1);else cut++}
  }
  // turning a permanent up: a disguise cost that gets cheaper (fu,d,N), more for morph costs (N:mpc,N), less for this one (i.fuc)
  if(f.op==='fu'){
    if(f.a[1])cut+=num(f.a[1],p,i)||0;
    if(i.fuc)cut+=i.fuc;
    if(!f.a[0])for(const q of G.players)for(const{f:r}of stat(q,'mpc'))cost={...cost,g:cost.g+ +r.a[0],cmc:cost.cmc+ +r.a[0]};
  }
  const inGY=p.gy.includes(i),onBf=byId(i.id)===i,cycling=f.tr[0]==='y';
  for(const q of G.players)for(const{s,f:r}of stat(q,'acl')){
    const [flt,n,who='',flags='']=r.a;
    if(q!==p&&who!=='A'||flags.includes('m')&&f.op==='M'||flags.includes('y')!==cycling&&!flags.includes('*')&&!flt.startsWith('nm_'))continue;
    if(!(flt.startsWith('nm_')?costHit(card(i),flt):flt==='@x'?s.at===i.id:flt==='gy'?inGY&&card(i).cr:flags.includes('*')||flags.includes('y')||onBf&&fit(i,flt,q)))continue;
    const k=/^-\d+$/.test(n)?+n:num(n||'1',q,s)||0; // negative: costs more
    if(k<0||flags.includes('0'))cut+=k;else keep+=k;
  }
  if(f.op==='at'&&f.tr[0]==='q'&&!card(i).fx.some(q=>q.op==='rcf')) // "Equip abilities you activate cost {N} less": eqd,N or, for other Equipment only, eqd,N,oth
    cut+=stat(p,'eqd').reduce((k,{s,f:q})=>k+(q.a[1]==='oth'&&s.id===i.id?0:+q.a[0]),0);
  if(!cut&&!keep&&pips.length===cost.pips.length)return cost;
  // generic mana: with {X} all of it can be reduced, however large X is
  const xs=cost.x?cost.x*(chosenX??99):0;
  // the reductions that stop at one mana come first, the others then take what is left (601.2f: the player picks the order)
  keep=Math.max(0,Math.min(keep,cost.g+xs,cost.g+xs+pips.length-1));
  cut=Math.min(cut+keep,cost.g+xs);
  const g=cost.g-cut;
  return{...cost,g,pips,cmc:g+pips.length};
}
function costOf(p,i,alt,fd){
  const c=fd?FDSPELL:card(i);
  let extra=i.cmd&&p.cmd.includes(i)?(p.tax[i.id]||0):0,cost=alt?parseCost(alt):topLife(p,i)?parseCost('0'):i.xp?.fc!=null&&(p.ex.includes(i)||/^(ex|gy)$/.test(where(i.id)?.z||''))?parseCost(i.xp.fc||'0'):c.c;
  // "costs {W}{B} less": one of each of these per count. What the cost lacks in that color comes off the generic part
  // (CR 118.7c), unless the text says "reduces only the amount of colored mana you pay".
  const cutPips=(n,colors,only)=>{
    const pips=[...cost.pips];
    for(;n>0;n--)for(const k of colors){
      let at=pips.indexOf(k);
      if(at<0)at=pips.findIndex(q=>q.length>1&&q.includes(k));
      if(at>=0)pips.splice(at,1);else if(!only)cut(1);
    }
    cost={...cost,pips};
  };
  const cut=n=>{extra-=Math.max(0,n)};
  // N:c,FILTER,[-]COUNT,WHO[,COLORS[!]][,em]: em (eminence) also works from the command zone, for its owner's other spells
  const price=(s,f)=>{
    const q=G.players[s.c??s.o];
    if(!(f.a[2]==='A'||(f.a[2]==='N'?G.active!==p.i:(f.a[2]==='Y')===(q.i===p.i))))return;
    if(f.a[4]==='em'&&s.id===i.id)return;
    if(!(f.a[0]==='chosen'?s.chosenColor&&c.col.includes(s.chosenColor):f.a[0]==='anchor'?s.anchor&&isT(c,s.anchor):f.a[0]==='imprint'?cardTypesShared(c,imprinted(s))>0:costHit(c,f.a[0],q,i)))return;
    if(f.cnd&&!cond(f.cnd,q,s))return;
    const less=f.a[1][0]==='-',x=less?f.a[1].slice(1):f.a[1];
    const n=(x==='sameName'?c.n&&q.gy.filter(h=>h.id!==i.id&&card(h).n===c.n).length:x==='sharedTypes'?cardTypesShared(c,imprinted(s)):num(x,q,s))||0;
    if(f.a[3]&&less)cutPips(n,f.a[3].replace('!',''),f.a[3].endsWith('!'));
    else if(less)cut(n);else extra+=n;
  };
  for(const s of all())for(const f of card(s).fx)if(f.op==='c'&&f.tr==='N')price(s,f);
  for(const s of p.cmd)for(const f of card(s).fx)if(f.op==='c'&&f.a[4]==='em')price(s,f);
  // A reduction takes generic mana: the tax, X, kicker and other additional costs included. `total` and `planPay`
  // stop at zero once everything is added up (CR 601.2f, 118.7), so extra may be lower than the printed generic mana here.
  if(p.nx)cut(p.bf.filter(i=>card(i).t.includes('Artifact')).length);if(stat(p,'kl').length&&((c.aura&&!/^[PlL]/.test(c.fx.find(f=>f.op==='K'&&f.tr==='N')?.a[0]||''))||c.fx.some(f=>f.tr==='S'&&(f.op==='p'||f.op==='K'&&f.a[0].includes('c')))))cut(2);
  for(const f of c.fx)if(f.tr==='N'&&f.op==='r'&&(!f.cnd||cond(f.cnd,p,i))){
    const n=num(f.a[0],p,i)||0;
    if(!f.a[1]){cut(n);continue}
    cutPips(n,f.a[1]); // N:r,N,PIPS: colored mana less per count
  }
  // N:counterLess,FILTER,N[,COLORS]: "costs {N} less if it targets a blue spell" (Mystical Dispute). The spell it is
  // cast at is known while it is paid for; before that, any spell it could counter counts.
  for(const f of c.fx)if(f.tr==='N'&&f.op==='counterLess'){
    const counter=c.fx.find(g=>g.tr==='S'&&g.op==='C'),L=COUNTERED?[COUNTERED]:G.stack.filter(t=>ctrOk(counter,t));
    if(!L.some(t=>costHit(card(t.c),f.a[0],G.players[t.p],t.c)))continue;
    if(+f.a[1])cut(+f.a[1]);
    if(f.a[2])cutPips(1,f.a[2]);
  }
  if(i.xp?.af)cut(p.bf.filter(x=>fit(x,'Artifact',p)).length);
  if(p.nsr)for(const r of p.nsr.L)if((r.go||p.nsr.t===G.turns)&&costHit(c,r.flt,p,i))cut(r.n);
  if(!fd)extra+=flashFee(p,i);
  if(i.xp?.em)cost=addCost(cost,parseCost(i.xp.em)); // an effect that lets it be cast adds this cost
  if(i.xp?.any){const snow=cost.pips.filter(q=>q==='S');cost={...cost,g:cost.g+cost.pips.length-snow.length,pips:snow}};return{cost,extra};
}
// one cost with everything added, for a price that is offered later (madness, miracle)
const flat=o=>{const g=Math.max(o.cost.x?-99:0,o.cost.g+o.extra);return{...o.cost,g,cmc:g+o.cost.pips.length}};
const flatCost=(p,i,alt)=>flat(costOf(p,i,alt));
// tap a source by hand: the mana goes to the pool, untapping takes it back
const feePlan=(p,s,S)=>planP(p,[],s.fee,(S||sources(p)).filter(x=>!x.fee));
function tapMana(p,i,o={}){
  if(i.tap&&i.pmx!=null&&i.pmx===G.turns)return; // something has seen it (tms, tmA)
  if(i.tap){const m=i.pm;if(m&&(p.pool[m.k]||0)>=m.n){p.pool[m.k]-=m.n;if(p.manaOrigins?.[m.k])p.manaOrigins[m.k]=p.manaOrigins[m.k].filter(o=>o.id!==i.id);if(m.l)p.life++}i.pm=null;i.tap=0;return}
  const S=sources(p),s=S.find(x=>x.i===i);let c=s?.c,n=s?.n;
  if(s?.fee){const q=o.pl?null:feePlan(p,s,S);if(q){doPay(p,q);log(p.i,`${card(i).n}: ${s.fee} mana paid, ${s.n}× ${s.c} in the pool.`,'q')}else if(s.pl){c=s.pl;n=s.pn}else return}
  if (s && G.priority?.seat === p.i) {
    // Mana abilities resolve immediately but break the chain of passes.
    G.priority = null;
    G.priorityStart = p.i;
  }
  if(s?.alt&&rulePick(p,['tapC',i.id,i.objectId,G.turns],`${card(i).n} — which mana?`,[`{${s.alt.c}} ×${s.alt.n}`,`${[...c].map(k=>`{${k}}`).join('/')} ×${n}`],0)===0){c=s.alt.c;n=s.alt.n}
  tapForMana(p,i);if(s){const sn=Math.min(s.sn||0,n);if(sn)floatMana(p,c,sn,i,false,true);if(n>sn)floatMana(p,c,n-sn,i,false,false);i.pm={k:c,n};if(card(i).mana?.f.includes('p')&&!s.sw&&!c.includes('C')){i.pm.l=1;hurt(p,1,card(i).n)}if(card(i).mana?.f.includes('z')&&!c.includes('C'))i.frz=1;if(s.s)sacr(i)}
}
const hasCmd=p=>p.bf.some(i=>i.cmd);
const dvv=i=>card(i).cr?5+val(i):card(i).gy?4:card(i).land?0:1;
// sacrifice and discard costs: 'T&S!Creature!3'
function extras(str){const o={fl:'',sac:null,disc:0,life:0};const[a,...b]=(str||'').split('&');o.fl=a;const l=a.match(/p(\d+)/);if(l)o.life=+l[1];for(const x of b){const q=x.split('!');if(q[0]==='S')o.sac={flt:q[1],n:varyOf(o,'S',q[2]),o:!!q[3],...(q[4]&&{pair:1})};if(q[0]==='D'){o.disc=varyOf(o,'D',q[1]);if(q[2])o.dfl=q[2];if(q[3]==='r')o.drnd=1}if(q[0]==='T')o.tapc={flt:q[1],n:varyOf(o,'T',q[2]),...(q[3]&&{o:1})};if(q[0]==='R')o.ret={flt:q[1],n:varyOf(o,'R',q[2]),...(q[3]&&{o:1})};if(q[0]==='C')o.ctr={n:q[1]==='X'||q[1]==='all'?q[1]:+q[1],k:q[2]||'qc'};if(q[0]==='c'){o.any=+q[1];o.anyo=q[2]==='p'?2:q[2]?1:0}if(q[0]==='K')o.each=+q[1];if(q[0]==='E')o.en=+q[1];if(q[0]==='Z')o.zx={flt:q[1],n:+q[2]};if(q[0]==='H')o.hx={flt:q[1],n:varyOf(o,'H',q[2])};if(q[0]==='G')o.gyx={flt:q[1],n:varyOf(o,'G',q[2])};if(q[0]==='Y')o.ssf=1;/* m!N mill, t!N exile the top cards, n!N put -1/-1 counters on ~, q!N[!KIND] put N other counters on ~, A discard the hand, h return ~ to its owner's hand */if(q[0]==='m')o.mill=+q[1];if(q[0]==='t')o.topx=+q[1];if(q[0]==='n')o.m1=+q[1];if(q[0]==='q')o.own={n:+q[1],k:q[2]||'qc'};if(q[0]==='A')o.hand=1;if(q[0]==='h')o.home=1;if(q[0]==='b')o.blight=+q[1];if(q[0]==='e')o.evidence=+q[1];if(q[0]==='f')o.forage=1;if(q[0]==='o')o.either={flt:q[1]==='Permanent'?'':q[1],dfl:q[2]||'',...(q[3]&&{o:1})};if(q[0]==='x')o.proc=+q[1];if(q[0]==='w')o.team=+q[1];if(q[0]==='W')o.worn={m:q[1],ref:q[2],...(q[3]&&{by:1})};if(q[0]==='V')o.rv={flt:q[1],n:+q[2]||1,b:q[3]==='b'}}return o}
const sacPool=(p,s,self)=>p.bf.filter(i=>fit(i,s.flt==='Permanent'?'':s.flt,p)&&!(s.o&&i.id===self)&&!unsacrificed(i));
// 1 a rule for lands (N:lg[,FILTER]) or Yawgmoth's Will, 2 a permission that is used up or adds something (N:sp)
const gyLand=(p,i)=>card(i).land&&(p.fcll===G.turns||stat(p,'lg').some(({f})=>!f.a[0]||fit(i,f.a[0],p))?1:gyRules(p,i).length?2:0);
const canPayLife=(p,n)=>!n||p.life>=n+(p.ai?8:0)&&!lifeFixed(p)&&!noLifeOrSacrifice(); // a computer player keeps some life
const xpOk=(p,i)=>{const x=i.xp;if(!x||x.p!==p.i)return false;if(x.flt&&(card(i).land||!fit(i,x.flt,p)))return false;if(x.ws&&(x.ws===2?!byId(x.s):byId(x.s)?.c!==p.i)||x.pl&&!card(i).land&&!canPayLife(p,card(i).cmc)||x.ue&&G.turns>=x.t&&['end','cleanup'].includes(G.step))return false;if(x.ls&&!linkedPlayOk(p,i,x))return false;if(x.t==='k')return G.active===p.i&&p.atkd?.t===G.turns&&!!p.atkd?.tok;if(x.nt!=null&&(G.turns<=x.nt||x.so&&(G.active!==p.i||G.stack.length)))return false;if(x.t==='e')return G.active===p.i&&p.snt===G.turns&&!!byId(x.s);return x.t==null||G.turns<=x.t};
const xpL=p=>G.players.flatMap(q=>[...q.ex,...q.gy].filter(i=>i.xp&&xpOk(p,i)||q===p&&(i.im===G.turns||i.imE>=G.turns||i.preparedBy!=null&&preparedSource(i)?.c===p.i)));
// N:ltop,R: the top card of that library is revealed to everyone (Future Sight)
const topShown=p=>stat(p,'ltop').some(({f})=>f.a[0]==='R');
// N:tp,FILTER,pl: spells cast this way cost life equal to their mana value instead of mana (Bolas's Citadel)
const topRules=(p,i)=>stat(p,'tp').filter(({f})=>fit(i,f.a[0],p));
const topLife=(p,i)=>{if(p.lib[0]?.id!==i.id||card(i).land)return false;const L=topRules(p,i);return L.length>0&&L.every(({f})=>f.a[1]==='pl')};
const topOk=(p,i)=>topRules(p,i).length>0&&(!topLife(p,i)||canPayLife(p,card(i).cmc)&&(!p.ai||p.life-card(i).cmc>7));
const escL=(p,i)=>{if(card(i).land)return null;if(p.fcl===G.turns)return{k:'gc'};if(stat(p,'rtr').some(({f})=>fit(i,f.a[0],p)))return{k:'Rt',cost:card(i).cost+'|&D!1!Land'};const s=stat(p,'esc').find(({f})=>fit(i,f.a[0],p));if(s)return{k:'Es',cost:card(i).cost+'|&G!!'+s.f.a[2]};if(p.esc?.t===G.turns&&fit(i,p.esc.flt,p))return{k:'Es',cost:p.esc.cost};return null};
function gyInfo(p,i){
  const c=card(i);
  for(const g of c.gyL||[])if((!g.cnd||cond(g.cnd,p,i))&&(!g.flt||p.bf.filter(x=>fit(x,g.flt,p)).length>=(g.cnt||1)))return g;
  if((i.fbk===G.turns||i.o===p.i&&stat(p,'fbs').some(({f})=>fit(i,f.a[0],p)))&&!c.land)return{k:'Fl',cost:c.cost+'|'};
  if(i.gc===G.turns)return{k:'gc'};
  if(i.esk?.t===G.turns&&escapeGiven(i))return escapeGiven(i);
  const e=escL(p,i),r=!e&&!c.land&&gyRules(p,i)[0];
  if(e)return e;
  if(r)return{k:'sp',r,...(r.a[2]&&{cost:(c.cost||'0')+r.a[2]})};
  return c.t.includes('Artifact')&&p.bf.some(s=>card(s).fx.some(f=>f.op==='ua'))?{k:'Un',cost:'1BR|'}:null;
}
function unearth(p,i,pl){doPay(p,pl);abilityUsed(p,i,null,{});const r=move(i,'bf',{c:p.i});if(!r)return;r.kw='H';r.eot='x';r.lvx=1;log(p.i,`${card(r).n} returns with unearth until end of turn.`);etb(r)}
// disturb casts the back face
const castFace=(i,gk)=>gk==='Di'&&card(i).back?{...i,f:1}:i;
function gyCast(p,i,o={}){if(splitSecondActive())return null;const g=gyInfo(p,i);if(!g)return null;if(g.k==='Un'&&(!cond('srs',p,i)||nameBanned(i)))return null; /* unearth: only as a sorcery */if(g.k==='sp'){
    const x=g.r.a[2]?extras(g.r.a[2].slice(1)):null;
    if(x&&!exOk(p,x,i.id))return null;
    const c=varyPlan(p,x,o.ch,i.id,()=>canCast(p,i,null,{ch:o.ch,x0:!p.ai})),ex=c&&bothCosts(c.ex,x);
    return c&&ex!==false?{...c,gk:'sp',gr:gyRef(g.r),...(ex?{ex}:{})}:null;
  }
  const gr=g.enters&&{gr:{F:g.enters}};
  if(g.k==='gc'){const c=canCast(p,i,null,{x0:!p.ai});return c&&{...c,gk:'gc',...gr}}
  const [m,e]=g.cost.split('|');let x=extras(e);if(!exOk(p,x,i.id))return null;if(x.vary&&!(x=varyFill(p,x,i,card(i).fx.filter(f=>f.tr==='S'),o.ch)))return null;const co=g.k==='Un'?{cost:parseCost(m),extra:0}:costOf(p,castFace(i,g.k),m||'0');/* unearth is an ability */if(g.k==='Ha'){const C=flat(co),q=planPay(p,C);if(q)return{pl:q,x:0,gk:'Ha',ex:x};for(const h of p.bf.filter(h=>card(h).cr&&!h.tap).sort((a,b)=>pow(a)-pow(b))){h.tap=1;const y=planPay(p,C,-Math.min(C.g,pow(h)));h.tap=0;if(y)return{pl:y,x:0,gk:'Ha',ex:x,tp:[h.id]}}return null}const C=co.cost,n=C.x?Math.max(0,Math.min(maxX(p,card(i)),Math.floor((avail(p)-C.pips.length-C.g-co.extra)/C.x))):0,pl=varyPlan(p,x,o.ch,i.id,()=>planPay(p,C,co.extra,n)); // n: the most for {X}
  return pl?{pl,x:x.varied||n,gk:g.k,ex:x,...gr}:null}
const addL=c=>{const f=c.fx.find(f=>f.op==='ac');if(!f)return null;const L=f.a[0].split('/|').map((s,k)=>extras((k?'|'+s:s).split('|')[1]));if(f.a[1])L.push({...extras(''),m:f.a[1]});return L}; // m: mana paid instead of the additional cost
const addc=(c,k)=>{const L=addL(c);return L?L[k||0]:null};
const addCost=(a,b,n=1)=>{const r={g:a.g,pips:[...a.pips],x:a.x,cmc:a.cmc};for(let k=0;k<n;k++){if(b.x)r.x=(r.x||0)+b.x;r.g+=b.g;r.pips.push(...b.pips);r.cmc+=b.cmc}return r};
const squadOf=c=>c.fx.some(f=>f.tr==='e'&&f.op==='cp'&&f.a[0]==='S'&&f.a[1]==='kk');
// N:kk,MANA|EXTRA,KIND: EXTRA is a cost that isn't mana (Kicker—Sacrifice a land)
// The kicker paid n times. Several payments of a cost that isn't mana are only possible for "any number of times" (m) and for
// cards to discard or to exile from the graveyard (squad); ex is false otherwise.
const kickCost=(kk,n=1)=>{
  const [m,e]=kk.a[0].split('|'),ex=e?extras(e):null;
  if(!ex||n===1)return{mana:parseCost(m||'0'),ex};
  const often=kk.a[1]==='m'&&/^(?:&D!\d+(?:![^&]*)?|&G![^!&]*!\d+)$/.test(e);
  return{mana:parseCost(m||'0'),ex:often&&{...ex,disc:ex.disc*n,...(ex.gyx&&{gyx:{...ex.gyx,n:ex.gyx.n*n}})}};
};
const kickOf=c=>c.fx.find(f=>f.tr==='N'&&f.op==='kk');
// spree and tiered: additional cost per chosen mode
const spr=c=>{const f=c.fx.find(f=>f.op==='spr');if(!f)return null;const t=f.a.at(-1)==='t';return{t,L:(t?f.a.slice(0,-1):f.a).map(parseCost)}};
const mdL=c=>{const R=[];for(const f of c.fx)if(f.tr==='S'){if(f.m===1)R.push([f]);else if(f.m===2)R.at(-1)?.push(f)}return R};
// counter the spell or ability with stack id sid (unless its controller pays un: the computer pays when it can)
/* can't be countered: keyword U, "the next spell" (nc), or N:ucn,FILTER on a permanent its controller controls (Gaea's Herald: N:ucn,Creature,A for everyone) */
// N?COND:ucs on the spell itself (Banefire); uct,FILTER on its player for this turn (Domri)
const ucnt=t=>!t.trig&&(card(t.c).kw.includes('U')||!!t.nc||card(t.c).fx.some(f=>f.op==='ucs'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[t.p],t.c,t)))||
  !!G.players[t.p].uct?.some(e=>e.t===G.turns&&!e.n&&fit(t.c,e.f,G.players[t.p]))||all().some(s=>card(s).fx.some(f=>f.op==='ucn'&&f.tr==='N'&&(f.a[1]==='A'||s.c===t.p)&&fit(t.c,f.a[0],G.players[t.p]))));
// the "if it's blue" part of a target filter, checked while the effect is carried out
const ifMiss=(flt,i)=>{const w=flt?.split('.').find(x=>/^if[A-Z]/.test(x));return !!w&&!fit(i,w.slice(2))};
// Where a countered card goes: fx.a[3] is hand, top, lib, ex, or
//   tb  the top or the bottom of its owner's library, p chooses
//   xf  exile, and p may cast it without paying its mana cost for as long as it stays there (xF: play it)
//   xc  exile, then p may cast it that way now
//   xs  exile with three time counters, it has suspend
//   bf  the battlefield under p's control
// fx.a[4] is a filter for the spells this holds for, the others go to the graveyard.
function counterTo(p,t,fx,sn,context){
  let dest=fx?.a[3];
  const x=t.c,c=card(x);
  if(dest&&fx.a[4]&&!fit(x,fx.a[4],p))dest='';
  if(t.fb)return toZone(x,'ex');
  if(dest==='bf'){
    const i={id:x.id,objectId:nextObject(),k:x.k,o:x.o,c:x.o,...(x.cmd&&{cmd:1})};
    G.players[x.o].ex.push(i);
    const r=move(i,'bf',{c:p.i});
    if(r){log(p.i,`${card(r).n} enters the battlefield under ${vai(p)?p.name+'’s':'your'} control.`,t.p===HU&&p.i!==HU?'bad':'q');etb(r)}
    return;
  }
  if(dest==='tb')dest=rulePick(p,['counterTo',x.id,t.id],`${sn}: ${c.n}`,['On top of the library','On the bottom of the library'],t.p===p.i?0:1)?'lib':'top';
  toZone(x,['hand','top','lib','ex'].includes(dest)?dest:/^x[fFcs]$/.test(dest||'')?'ex':'gy',true);
  const w=where(x.id);
  if(w?.z!=='ex'||!/^x[fFcs]$/.test(dest||''))return;
  if(dest==='xs')w.c.sus=3;
  else if(dest==='xc'){
    const f=card(w.c),good=!f.land&&!K(f,'C','S').length&&pure(()=>spellScore(p,w.c))>0;
    if(!f.land&&rulePick(p,['castFree',context?.id,context?.g,x.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Cast it','Leave it in exile'],good?0:1)===0)freeCast(p,w.c);
  }
  else if(dest==='xF'||!card(w.c).land)w.c.xp={p:p.i,t:null,s:context?.id,fc:'0'};
}
function counterIt(p,sid,un,sn,fx,context,list){const k=G.stack.findIndex(s=>s.id===sid);if(k<0)return false;const t=G.stack[k],q=G.players[t.p];
  if(t.trig)return false;
  keepForCopies(t);
  // Save last known characteristics before the stack object changes zones.
  const remember=()=>{
    if(!context)return;
    const c=card(t.c),snap={...info(t.c),o:t.c.o,c:t.p,mv:c.cmc+(t.x||0)*(c.c.x||0),paid:paidMana(t.spent)};
    noteWas(cxo(context),t.c,p,list,{},{...c,cmc:snap.mv}); // X counts on the stack
    Object.assign(cxo(context),{tg:snap,countered:snap});
    context.targetController=t.p;
  };
  // An uncounterable spell is still a legal target: the rest of the effect uses it (CR 608.2c).
  if(ucnt(t)){if(!fx||ctrOk(fx,t))remember();log(p.i,`${card(t.c).n} can’t be countered.`,'q');return false}if(fx&&!ctrOk(fx,t))return false;if(fx&&ifMiss(fx.a[2],t.c)){log(p.i,`${sn}: ${card(t.c).n} doesn’t match, so nothing happens.`,'q');return false}
  if(un&&q.ai){const pl=planPay(q,{g:un,pips:[],x:0});if(pl){doPay(q,pl);log(q.i,`${q.name} pays ${un}.`);return false}}
  remember();
  G.stack.splice(k,1);log(p.i,`${sn} counters ${card(t.c).n}.`,t.p===HU?'bad':'good');if(!t.trig)evp('ctr',p);if(G.net?t.p!==p.i:t.p===HU)stOf(t.p).ctr++;
  if(context?.g!=null)(cxo(context).cd??=[]).push({...t.c,id:-1,c:t.p}); // countered this way, a copy of a spell too
  if(!t.copy){
    counterTo(p,t,fx,sn,context);
  }
  return true}
// a modal spell with "counter target spell" as one of several modes
const modalCtr=c=>c.fx.some(f=>f.m===1&&f.op==='C')&&c.fx.some(f=>f.m===1&&f.op!=='C');
const mdFx=(c,md,fs)=>md?[...fs.filter(f=>!f.m),...md.flatMap(k=>(mdL(c)[k]||[]).map(f=>({...f,m:0})))]:fs;
function sprPay(p,i,c,s,co,md){const M=mdL(c),go=K=>{let C=co.cost;for(const k of K)C=addCost(C,s.L[k]);const pl=planPay(p,C,co.extra);return pl&&{pl,x:0,md:K}};if(md)return go(md);
  if(!p.ai){for(let k=0;k<M.length;k++){const r=go([k]);if(r)return r}return null}
  const v=M.map(F=>F.reduce((a,f)=>a+fxScore(p,{...f,m:0},{self:i}),0)),O=M.map((_,k)=>k).filter(k=>v[k]>.2).sort((a,b)=>v[b]-v[a]);if(!O.length)return null;if(s.t){for(const k of O){const r=go([k]);if(r)return r}return null}
  let R=[],b=null;for(const k of O){const r=go([...R,k].sort());if(r){R=r.md;b=r}}return b}
const altX=f=>f.fcs?{fcs:f.fcs}:KNOWNALT.test(f.a[1]||'')?{surge:true,...(f.a[1]==='snk'&&{snk:1})}:f.a[1]==='bw'?{bw:1}:f.a[1]==='fd'?{fd:1}:f.a[1]==='dash'?{dash:1}:f.a[1]==='ev'?{ev:1}:f.a[1]==='warp'?{warp:1}:f.a[1]==='blitz'?{blz:1}:f.a[1]==='off'||f.a[1]==='emg'?{}:{pt:f.a[1]};
// N:fcs,COST,FLT,FLAGS: you may pay COST (empty: nothing) rather than the mana cost of spells that fit FLT.
// Flags: h only from your hand, H from your hand or library, x only from exile, 1 once each turn, m only during your turn, A for every player.
// @c in COST: the colors of the spell ("discard a card that shares a color with that spell").
function freeCosts(c,p,i){
  const L=[],z=where(i.id)?.z;
  if(c.land)return L;
  if(z==='hand')(p.fcp||[]).forEach((e,k)=>{if(e.t===G.turns&&(!e.f||fit(i,e.f,p)))L.push({tr:'N',op:'aw',a:['|','fcs'],fcs:-2-k,from:e.n})});
  for(const s of all())if(card(s).fcs)for(const f of card(s).fx){
    if(f.op!=='fcs'||f.tr!=='N')continue;
    const [C,flt='',w='']=f.a;
    if(s.c!==p.i&&!w.includes('A')||w.includes('h')&&z!=='hand'||w.includes('H')&&z!=='hand'&&z!=='lib'||w.includes('x')&&z!=='ex'||w.includes('m')&&G.active!==p.i||w.includes('1')&&s.fct===G.turns)continue;
    if(f.cnd&&!cond(f.cnd,G.players[s.c],s)||flt&&!fit(i,dynF(flt,p,s),p))continue;
    if(C.includes('@c')&&!c.col)continue;
    const cost=C.replace('@c',[...c.col].map(k=>Object.keys(CW).find(w=>CW[w]===k)).join('/'));
    L.push({tr:'N',op:'aw',a:[cost.includes('|')?cost:cost+'|','fcs'],fcs:s.id,from:card(s).n});
  }
  return L;
}
// a spell cast face down is that for mana that may only be spent on such spells
const asDown=(f,i,run)=>f.a[1]==='fd'?withPay({...i,vr:'fd'},run):run();
const altOf=(c,p,i)=>{const L=c.fx.filter(f=>f.tr==='N'&&f.op==='aw');if(morphOf(c))L.push({tr:'N',op:'aw',a:['3|','fd']});if(!p||!i)return L;for(let k=L.length;k--;)if(L[k].cnd&&!cond(L[k].cnd,p,i)||L[k].a[1]==='warp'&&!p.hand.includes(i))L.splice(k,1);
  if(p.hand.includes(i))for(const{f}of stat(p,'warp'))if(fit(i,f.a[0],p)){L.push({tr:'N',op:'aw',a:[f.a[1]+'|','warp']});break}
  L.push(...freeCosts(c,p,i));
  const o=c.fx.find(f=>f.op==='off');if(o){const C=c.c,seen=new Set();for(const s of p.bf.filter(x=>fit(x,o.a[0],p)).sort((a,b)=>card(b).cmc-card(a).cmc)){const k=p.ai?card(s).n:permKey(s);if(seen.has(k)||seen.size>5)continue;seen.add(k);const g=Math.max(0,C.g-card(s).cmc);L.push({tr:'N',op:'aw',a:[(g?'('+g+')':'')+C.pips.map(x=>x.length>1?`(${x})`:x).join('')+`|&S!id:${s.id}!1`,'off']})}}
  // Emerge (CR 702.119): N:emg,COST,FLT on the card, N:gemg,FLT gives it to spells for their mana cost. One entry per creature that can be sacrificed;
  // its mana value comes off the generic part of the emerge cost. A computer gives up the cheapest one that pays for it, nothing worth more than the spell.
  const E=c.fx.filter(f=>f.tr==='N'&&f.op==='emg').map(f=>[parseCost(f.a[0]),f.a[1]||'Creature']);for(const{f}of stat(p,'gemg'))if(c.c&&fit(i,f.a[0],p))E.push([c.c,'Creature']);
  for(const[C,flt]of E){const seen=new Set();for(const s of p.bf.filter(x=>fit(x,flt,p)&&(!p.ai||!x.cmd&&val(x)<=c.cmc*.8)).sort((a,b)=>p.ai?val(a)-val(b):card(b).cmc-card(a).cmc)){const k=p.ai?card(s).n:permKey(s);if(seen.has(k)||seen.size>7)continue;seen.add(k);const g=Math.max(0,C.g-card(s).cmc);L.push({tr:'N',op:'aw',a:[(g?'('+g+')':'')+C.pips.map(x=>x.length>1?`(${x})`:x).join('')+`|&S!id:${s.id}!1`,'emg']})}}
  return L};
// N:ncz,WHO,ZONE: spells can't be cast from there (nh: from anywhere but the hand, else a list like gy/lib).
// N:ncv,WHO,FILTER: … with mana value greater than the number of lands that player controls.
function zoneBan(p,i){
  const z=where(i.id)?.z;if(!z)return null;
  for(const s of all())if(card(s).ban)for(const f of card(s).fx)if(f.op==='ncz'&&f.tr==='N'&&(f.a[0]==='A'||s.c!==p.i)&&(f.a[1]==='nh'?z!=='hand':f.a[1].split('/').includes(z)))return s;
  return null;
}
// the highest X such a rule leaves: the mana value of a spell counts the chosen X
function maxX(p,c){
  const k=c.c.x;
  if(!k||c.land)return Infinity;
  for(const s of all())if(card(s).ban&&s.c!==p.i)for(const f of card(s).fx)if(f.op==='ncv'&&f.tr==='N'&&costHit(c,f.a[1]))return Math.floor((lands(p)-c.cmc)/k);
  return Infinity;
}
// N:cst,WHEN,WHO: those players (O your opponents, A all, Y you) can cast spells only when they could cast a sorcery (s),
// only during their own turn (m), or not during combat (c)
// free: an effect casts it while it resolves (cascade, suspend), never a time for a sorcery
function timeBan(p,free){
  const no={s:()=>free||!normalTiming(p),m:()=>G.active!==p.i,c:()=>!!G.cb||/ombat|attack|block|damage/i.test(G.step||'')&&!/main/i.test(G.step)};
  for(const s of all())if(card(s).ban)for(const f of card(s).fx)
    if(f.op==='cst'&&f.tr==='N'&&(f.a[1]==='A'||(f.a[1]==='Y'?s.c===p.i:s.c!==p.i))&&no[f.a[0]]())return s;
  return null;
}
// "Cast this spell only if …": N?^CONDITION:nocast. It also holds for an effect that casts the spell (cascade).
// So does "only if you control a legendary creature or planeswalker" (N:rq,AMOUNT,N).
const noCastNow=(p,c,i)=>c.fx.some(f=>f.tr==='N'&&(f.op==='nocast'&&cond(f.cnd,p,i)||f.op==='rq'&&(num(f.a[0],p,i)||0)<+f.a[1]||f.op==='cco'&&!ccoOk(p,f.a[0]))); // cco: "cast this spell only during …"
function forbid(p,c,i,free){ // free: an effect casts it while it resolves
  if(i&&!c.land){const s=zoneBan(p,i)||timeBan(p,free);if(s)return s}
  if(i&&noCastNow(p,c,i))return i;
  if(!c.land&&c.n){const s=linkedNameBan(p,c);if(s)return s}
  if(i?.xp?.ot&&!c.land){const s=byId(i.xp.s);if(s?.lpu===G.turns)return s} // N:xps with flag 1
  if(p.ncof&&p.ncof.t===G.turns&&costHit(c,p.ncof.f))return G;
  if(!c.land)for(const s of all())if(card(s).ban)for(const f of card(s).fx)if(f.op==='ncv'&&f.tr==='N'&&s.c!==p.i&&costHit(c,f.a[1])&&c.cmc>lands(p))return s;
  if(p.rd===G.turns){const s=all().find(s=>s.c!==p.i&&card(s).fx.some(f=>f.tr==='N'&&f.op==='arb'));if(s)return s}if(p.nco!=null&&p.nco===G.turns)return G;if(p.ncs===G.turns&&p.sp>0)return p.bf.find(i=>card(i).fx.some(f=>f.op==='ncs'))||p.bf[0];if(G.ncp>=G.turns&&(c.cr||c.loy!=null))return G;/* N:ycs: opponents can't cast spells during your turn (Grand Abolisher) */if(G.active!==p.i&&G.active>=0){const s=G.players[G.active]?.bf.find(s=>card(s).fx.some(f=>f.op==='ycs'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))));if(s)return s}/* N:one,[n],A|Y,N: can't cast more than one (N) (noncreature) spells each turn */if(p.sp>0)for(const s of all())for(const f of card(s).fx)if(f.op==='one'&&f.tr==='N'&&(f.a[1]==='A'||s.c===p.i)&&(f.a[0]==='n'?!c.cr&&p.spn>0:p.sp>=(+f.a[2]||1)))return s;/* N:nc,FLT: opponents can't cast FLT; N:nc,FLT,Y: you can't */for(const s of all())for(const f of card(s).fx)if(f.op==='nc'&&f.tr==='N'&&(f.a[1]==='A'||(f.a[1]==='Y'?s.c===p.i:s.c!==p.i))&&costHit(c,f.a[0])&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))return s;return null}
// can it be cast? o: {kick, ac}
// CR 702.61. Generated from Oracle text by tools/build.mjs, also extended
// when a newly looked-up card is taught. An ability from the same source
// does not carry the spell's casting restriction.
const splitSecondCards = new Set(["Angel's Grace","Diabolical Salvation","Extirpate","In Too Deep","Inventory Management","Krosan Grip","Legolas's Quick Reflexes","Quagnoth","Siege Smash","Stonewood Invocation","Sudden Death","Sudden Edict","Sudden Shock","Sudden Spoiling","Sudden Substitution","Take Possession","Trickbind","V.A.T.S.","Wipe Away","Word of Seizing"]);
const untargetedChoices = {"A Good Day to Pie":"g","A-Druidic Ritual":"g","Accumulate Wisdom":"g","Adversary by Algorithm":"k","Agonizing Remorse":"g","All Hallow's Eve":"g","Another Chance":"g","Ascend from Avernus":"g","Asgardian Inspiration":"g","Ate-o'-Clock":"p","Battle Cry":"u","Benefactor's Draught":"u","Black Sun's Twilight":"g","Blinkmoth Infusion":"u","Blood for Bones":"g","Blood on the Snow":"g","Bloodline Bidding":"g","Boarding Action":"k","Bond of Insight":"g","Bound":"g","Breach the Multiverse":"g","Breaking Wave":"u","Brilliant Restoration":"g","Call from the Grave":"g","Call to Glory":"u","Cauldron's Gift":"g","Charnel Serenade":"g","Chocobo Kick":"k","Cleansing Meditation":"g","Command the Stage":"g","Concoct":"g","Controvert":"g","Corpse Churn":"g","Coursers' Accord":"p","Covetous Urge":"g","Creeping Renaissance":"g","Critical Hit":"g","Dark Intimations":"g","Darkblast":"g","Dawn":"g","Daze":"k","Deadly Brew":"g","Death of a Thousand Stings":"g","Deprive":"k","Desecrate Reality":"g","Devour in Flames":"k","Dig Up the Body":"g","Disappearing Act":"k","Dramatic Reversal":"u","Dreams of Steel and Oil":"g","Dredge the Mire":"g","Druid's Deliverance":"p","Druidic Ritual":"g","Dryad's Caress":"u","Eerie Ultimatum":"g","Empty the Catacombs":"g","Endless Ranks of HYDRA":"g","Energize":"k","Entering":"g","Escape Detection":"k","Exhume":"g","Exile into Darkness":"g","Experimental Overload":"g","Extract from Darkness":"g","Eyes in the Skies":"p","Faith's Reward":"g","Familiar's Ruse":"k","Federation Resupply":"k","Fiery Gambit":"u","Final Frontier":"k","Finale of Eternity":"g","Finale of Revelation":"u","Fix What's Broken":"g","Flying Crane Technique":"u","Fossil Find":"g","Frantic Search":"u","Full Flowering":"p","Full Throttle":"u","Fury of the Horde":"u","Ghired's Belligerence":"p","Ghouls' Night Out":"g","Gix's Command":"g","Glyph of Reincarnation":"g","Grapple with the Past":"g","Grave Endeavor":"g","Grave Strength":"g","Great Train Heist":"u","Grim Captain's Call":"g","Grim Reminder":"g","Gruesome Menagerie":"g","Hammer of Bogardan":"g","Haunting Voyage":"g","Horncaller's Chant":"p","Hostile Negotiations":"g","Hunting Wilds":"u","Icefall":"g","Ill-Gotten Gains":"g","Immortal Servitude":"g","Incarnation Technique":"g","Infernal Offering":"g","Innistrad Charm":"g","Inspiration from Beyond":"g","Insurrection":"u","Intellectual Offering":"u","Join Shields":"u","Killian's Confidence":"g","Kozilek's Return":"g","Krovikan Rot":"g","Kruphix's Insight":"g","Legion's Chant":"g","Lich-Knights' Conquest":"g","Life Cloud":"g","Lively Dirge":"g","Make a Wish":"g","Mangara's Blessing":"g","Mapping the Maze":"g","Memory Leak":"g","Memory Theft":"g","Merciful Mandate":"u","Might Beyond Reason":"g","Mission Briefing":"g","Mobilize":"u","Molten Note":"u","Mycoid Resurrection":"g","Mythos of Brokkos":"g","Never Happened":"g","Nightmare Void":"g","Open Communications":"k","Open the Vaults":"g","Overpowering Attack":"u","Own the Day":"u","Pair o' Dice Lost":"g","Path of the Schemer":"g","Patriarch's Bidding":"g","Pattern Buffer Preservation":"k","Pieces of the Puzzle":"g","Planar Birth":"g","Pore Over the Pages":"u","Praetor's Counsel":"g","Primevals' Glorious Rebirth":"g","Processor Assault":"g","Psychic Intrusion":"g","Punishing Fire":"g","Pure Intentions":"g","Push the Limit":"g","Pyrrhic Revival":"g","Raise the Past":"g","Rally of Wings":"u","Rally the Ancestors":"g","Rally the Troops":"u","Reach of Branches":"g","Reap the Past":"g","Recall":"g","Recursive Recruitment":"g","Redress Fate":"g","Reincarnation":"g","Rejoin the Fight":"g","Rekindled Flame":"g","Relentless Assault":"u","Repeating Barrage":"g","Replenish":"g","Reset":"u","Resize":"g","Resurgent Belief":"g","Retether":"g","Return of the Nightstalkers":"g","Return to the Light Realms":"g","Revival Experiment":"g","Revivify":"g","Rewind":"u","Rise of the Dark Realms":"g","Rise of the Witch-king":"g","Riveteers Confluence":"g","Roar of Reclamation":"g","Roar of the Kha":"u","Rofellos's Gift":"g","Rootborn Defenses":"p","Roots of Wisdom":"g","Rowan's Grim Search":"g","Rude Awakening":"u","Sail into the West":"g","Savage Beating":"u","Say Its Name":"g","Search for Survivors":"g","Seasons Past":"g","Second Sunrise":"g","Serpentine Curve":"g","Shadow of the Grave":"g","Shenanigans":"g","Slime Against Humanity":"g","Snap":"u","Sosuke's Summons":"g","Soulquake":"g","Spider-Sense":"k","Spit Flame":"g","Splendid Reclamation":"g","Stargaze":"g","Storm of Souls":"g","Sudden Reclamation":"g","Summon Undead":"g","Summon the School":"g","Sun's Bounty":"g","Sundering Growth":"p","Supper for Spiders":"g","Surreal Memoir":"g","Take the Bait":"u","Tempt with Immortality":"g","The Promise of Kahless":"g","There's Coffee in that Nebula":"k","Thoughtweft Gambit":"u","Thrilling Encore":"g","Tidal Bore":"k","Time Spiral":"u","Time Wipe":"k","To Arms!":"u","Tracker's Instincts":"g","Tragic Lesson":"k","Transporter Malfunction":"k","Travel Through Caradhras":"g","Triumphant Reckoning":"g","Trostani's Judgment":"p","Twilight's Call":"g","Uncle's Musings":"g","Unconventional Tactics":"g","Under the Skin":"g","Unlawful Entry":"g","Unseal the Necropolis":"g","Unwind":"u","Veil of Secrecy":"k","Virtus's Maneuver":"g","Vitalize":"u","Vivi's Persistence":"g","Wake the Past":"g","Wake the Reflections":"p","Waves of Aggression":"u","Whiteout":"g","Wisdom of Ages":"g","Woodland Guidance":"u","World at War":"u","Worldsoul's Rage":"g","Wreck and Rebuild":"g","Zombie Apocalypse":"g"};
function splitSecondActive() {
  return G.stack.some(it => !it.trig && !it.ab && it.c && (splitSecondCards.has(card(it.c)?.n) || it.kick && card(it.c).fx.some(f => f.op === 'ssp')));
}
function manaActivation(f) {
  return f.op === 'M' && /^[aqg]/.test(f.tr) && f.tg == null && f.tf == null && !f.tgs;
}
function canCast(p,i,alt,o={}){if(splitSecondActive())return null;return withPay(i,()=>canCast1(p,i,alt,o))}
// "Cast this spell only during combat …" (N:cco,kind): atk = declare attackers step after you were attacked, cmb = during combat, pre = combat before blockers, post = after blockers
function ccoOk(p,k){const b=G.cb;if(!b)return false;if(k==='opp')return!G.players[G.active]||G.active!==p.i;if(k==='atk')return!b.blk&&b.atks.some(a=>a.def===p.i);if(k==='pre')return!b.blk;if(k==='post')return!!b.blk;if(k==='blk')return!!b.blk&&!/Damage|endCombat/.test(G.step||'');return true}
// N:allTargets: each target of the spell is required, so without one of them it can't be cast.
function targetMissing(p,i){
  const c=card(i);
  return c.fx.some(f=>f.tr==='N'&&f.op==='allTargets')&&
    c.fx.some(f=>f.tr==='S'&&f.op==='K'&&!(p.ai?bestTarget(p,f,i):all().some(t=>costTargetLegal(p,i,f,t))));
}
// "At the beginning of your next upkeep, pay …": a computer player only casts it when its untapped permanents could pay
const pactAhead=(p,c)=>{
  const f=c.fx.find(f=>f.tr==='S'&&f.op==='dly'&&f.a[1]==='pct');
  if(!f)return true;
  if(G.dly?.some(d=>d.p===p.i&&d.f.op==='pct'))return false;
  const tapped=p.bf.filter(i=>i.tap);
  const pool=p.pool;
  p.pool={};
  for(const i of tapped)i.tap=0;
  const plan=planPay(p,parseCost(f.a[2]));
  for(const i of tapped)i.tap=1;
  p.pool=pool;
  return !!plan;
};
function canCast1(p,i,alt,o={}){
  const c=card(i);if(forbid(p,c,i))return null;if(p.ai&&!pactAhead(p,c))return null;
  if(i.preparedBy!=null&&(preparedSource(i)?.c!==p.i||!p.ex.includes(i)||!c.inst&&!c.kw.includes('f')&&!normalTiming(p)))return null;
  if(c.fx.some(f=>f.op==='txt')&&!all().some(t=>textTarget(p,i,t)))return null;if(p.ai&&csNur(c)&&!c.perm&&!csZiel(p,'a'))return null;const rq=c.fx.find(f=>f.op==='rq');if(rq&&(num(rq.a[0],p,i)||0)<+rq.a[1])return null;
  if(gyShort(p,i,c.fx.find(f=>f.tr==='S'),{id:i.id,x:o.x})||targetMissing(p,i)||p.ai&&entryShort(p,i))return null;
  if(topLife(p,i)&&(alt||!canPayLife(p,c.cmc)))return null; // one alternative cost only
  const L=addL(c);let r=null,ex=null;if(L){for(let x of(o.ac!=null?[L[o.ac]]:L))if(x&&exOk(p,x,i.id)){if(x.vary?.less){const v=varyLess(p,x,i,o.ch,n=>canCast0(p,i,alt,{...o,less:n}));if(!v)continue;return{...v.r,ex:v.x}}if(x.vary){x=varyFill(p,x,i,c.fx.filter(f=>f.tr==='S'||f.tr==='e'),o.ch);if(!x)continue}ex=x;r=varyPlan(p,x,o.ch,i.id,()=>canCast0(p,i,alt,{...o,exm:x.m}));if(r)break}if(!ex)return null}
  // a computer player takes "without paying its mana cost" first, unless X would be 0
  if(p.ai&&!alt&&!ex&&!c.c.x)for(const f of freeCosts(c,p,i))if(f.a[0]==='|'){const co=costOf(p,i,'0'),pl=planPay(p,co.cost,co.extra);if(pl)return {pl,x:0,ex:extras(''),fcs:f.fcs}}
  if(!L)r=canCast0(p,i,alt,o);if(r&&ex?.varied!=null)r={...r,x:ex.varied};
  if(r&&p.ai&&!alt)r=dearAlt(p,i,c,o)||r;
  if(!r&&!alt&&(p.ai||o.checkAlternatives))for(const f of altOf(c,p,i)){r=altPay(p,i,f,{ch:o.ch});if(r)break}
  if(r&&c.fx.some(f=>f.op==='xlf')){if(noLifeOrSacrifice()||lifeFixed(p))return null;let b=0,bs=0;const f=c.fx.find(f=>f.op==='W');if(!f&&p.ai)b=Math.max(0,Math.min(8,Math.floor(p.life/3)));if(f)for(let x=1;x<=Math.min(15,p.life-5);x++){const s=wipeDelta(p,f,{x})-x*.35;if(s>bs){bs=s;b=x}}if(p.ai&&!b)return null;r={...r,x:b||1,xl:1}}
  return r&&{...r,ex:r.ex||ex}}
// N:targetLess,<filter>,<generic amount> is for a single K target. A
// preview lists payable choices. Only the cast command selects and pays.
function costTargetLegal(p,i,f,t){
  const a=f.a;
  return !!t&&matches(t,a[0])&&!prot(t,i)&&(t.c===p.i||!has(t,'X'))&&
    !(a[5]==='O'&&t.c===p.i)&&!(a[5]==='Y'&&t.c!==p.i)&&
    (!a[4]||fit(t,dynF(a[4],p,{id:i.id}),p))&&
    !(a[3]&&[...a[3]].some(x=>card(t).col.includes(x)));
}
function pricedTargets(p,i,adjust=0){
  const c=card(i),rule=c.fx.find(f=>f.tr==='N'&&f.op==='targetLess');
  if(!rule)return null;
  const targets=c.fx.filter(f=>f.tr==='S'&&f.op==='K');
  if(targets.length!==1||+targets[0].a[2]!==1||!rule.a[0]||!/^-?\d+$/.test(rule.a[1]))return [];
  const co=costOf(p,i),list=[];
  for(const t of all()){
    if(!costTargetLegal(p,i,targets[0],t))continue;
    const filter=rule.a[0];
    const reduced=filter==='tapped'?t.tap:filter==='damaged'?t.damageTurn===G.turns||t.dmg>0:
      fit(t,filter,p);
    const extra=co.extra+adjust-(reduced?+rule.a[1]:0);
    const pl=withPay(i,()=>planPay(p,co.cost,extra));
    if(pl)list.push({target:t.id,objectId:t.objectId??0,pl,x:0,n:total({cost:co.cost,extra})});
  }
  return list.sort((a,b)=>a.n-b.n);
}
// what a kicker that isn't mana may cost a computer player: a little life, a token or a weak creature, a land only with plenty of them
function kickWorth(p,x){
  if(x.ret)return p.bf.filter(i=>fit(i,x.ret.flt,p)).some(i=>card(i).land&&i.tap||card(i).cr&&val(i)<2);
  if(x.sac){const L=sacPool(p,x.sac).sort((a,b)=>val(a)-val(b)).slice(0,x.sac.n);return L.every(i=>card(i).land?lands(p)>6+x.sac.n:val(i)<1.6)}
  if(keywordCost(x))return keywordCostWorth(p,x,null)<1.6;
  return (x.life||0)<=p.life/5&&(!x.disc||p.hand.length>x.disc+2);
}
function canCast0(p,i,alt,o={}){
  const choices=!alt&&pricedTargets(p,i);
  if(choices)return choices.find(x=>o.target!=null?x.target===o.target:!p.ai||byId(x.target).c!==p.i)||null;
  const c=card(i);
  if(!alt&&c.kw.includes('z')&&hasCmd(p))return{free:1};
  let {cost,extra}=costOf(p,i,alt),x=0;if(o.less)extra-=o.less;if(o.exm)cost=addCost(cost,parseCost(o.exm));const sp0=!alt&&spr(c);if(sp0)return sprPay(p,i,c,sp0,{cost,extra},o.md);const kk=!alt&&kickOf(c);if(kk&&(p.ai||o.kick)){const{mana:kc,ex:k1}=kickCost(kk);if(k1){for(let n=o.kick||(kk.a[1]==='m'?6:1);n>0;n--){const ke=kickCost(kk,n).ex;if(ke&&exOk(p,ke,i.id)&&(o.kick||kickWorth(p,ke))){const pl=withTeam(p,ke,o.ch?.tw,()=>varyPlan(p,ke,o.ch,i.id,()=>planPay(p,addCost(cost,kc,n),extra)));if(pl)return{pl,x:0,kick:n,ex:ke}}if(o.kick)return null}}else if(o.kick||!cost.x)for(let n=o.kick||('mr'.includes(kk.a[1]||'-')?6:kk.a[1]==='s'?Math.min(7,spellTargets(p,i,c)-1):twoKicks(kk)?3:1);n>0;n--){const C=addCost(cost,kickMana(kk,n)),x=C.x?Math.max(0,Math.floor((avail(p)-C.pips.length-C.g-extra)/C.x)):0,pl=C.x&&!x?null:planPay(p,C,extra,x);if(pl)return{pl,x,kick:n};if(o.kick)return null}}
  if(cost.x){x=Math.max(0,Math.floor((avail(p)-cost.pips.length-cost.g-extra)/cost.x));x=Math.min(x,maxX(p,c));if(!x&&!o.x0)return null}/* o.x0: a person may choose X = 0 */
  const pl=planPay(p,cost,extra,x);
  if(pl)return{pl,x};
  if(c.kw.includes('v')){const G0=p.gy.filter(h=>h.id!==i.id);for(let n=1;n<=Math.min(cost.g+Math.max(0,extra),G0.length);n++){const q=planPay(p,cost,extra-n,x);if(q)return{pl:q,x,dv:G0.sort((a,b)=>dvv(a)-dvv(b)).slice(0,n).map(h=>h.id)}}}
  for(const [k,T] of[['%','Artifact'],['$','Creature']])if(c.kw.includes(k)){const L=p.bf.filter(h=>isT(card(h),T)&&!h.tap).sort((a,b)=>!!card(a).mana-!!card(b).mana||pow(a)-pow(b));
    for(let n=1;n<=Math.min(cost.g+Math.max(0,extra),L.length);n++){const U=L.slice(0,n);U.forEach(h=>h.tap=1);const q=planPay(p,cost,extra-n,x);U.forEach(h=>h.tap=0);if(q)return{pl:q,x,tp:U.map(h=>h.id)}}}
  if(!alt&&c.kw.includes('Z')&&p.ai&&G.round>3&&!altOf(c).length){const f=p.hand.find(h=>h!==i&&card(h).col.includes(c.col[0]));if(f)return{pitch:f.id}}
  return null;
}

// ---------- Casting cards from a graveyard (requests 358 to 361) ----------
// N:sp,FILTER,FLAGS,|COST: you may cast a spell that fits (or play such a land) from your graveyard, once during each of your turns.
// FLAGS: s instants and sorceries as well (without it only permanent cards), * any number, a in every turn, m one spell or land of each
// permanent type, x an instant or sorcery is exiled instead of going to a graveyard. What the permanent enters with: f a finality
// counter, cN N +1/+1 counters, t tapped, l exiled whenever it would leave, 1 exiled instead of dying with 2 life (Serra Paragon).
// COST is an additional cost. S:gcs,FILTER,FLAGS,|COST gives the same permission until end of turn (p.gcs).
const PERMT=['Land','Artifact','Creature','Enchantment','Planeswalker','Battle'];
const mulLeft=(s,c)=>PERMT.filter(t=>c.t.includes(t)&&!(s.mul?.t===G.turns&&s.mul.L.includes(t)));
function gyRules(p,i){
  const c=card(i),R=[];
  const test=(s,a)=>{
    const F=a[1]||'';
    if(s&&!F.includes('a')&&G.active!==p.i||!c.perm&&!F.includes('s'))return;
    if(s&&(F.includes('m')?!mulLeft(s,c).length:!F.includes('*')&&s.spt===G.turns))return;
    const flt=dynF(a[0],p,s||{});
    if(!flt||fit(i,flt,p))R.push({s,a,F});
  };
  for(const{s,f}of stat(p,'sp'))test(s,f.a);
  for(const e of p.gcs||[])if(e.t===G.turns)test(null,e.a);
  // free of a further cost first, then the ones that aren't used up
  const rank=r=>(r.a[2]?2:0)+(r.s&&!r.F.includes('*')?1:0);
  return R.sort((a,b)=>rank(a)-rank(b));
}
const gyRef=r=>({F:r.F,...(r.s&&{s:r.s.id}),...(r.F.includes('o')&&{a:r.a[0]})});
// the permission is used: once each turn, or for one of the card's types (the player chooses which)
function useGyRule(p,i,ref){
  if(ref.F.includes('o')){const k=(p.gcs||[]).findIndex(e=>e.t===G.turns&&e.a[0]===ref.a&&e.a[1]===ref.F);if(k>=0)p.gcs.splice(k,1);return} // gcs,FILTER,o: only one spell
  const s=ref.s!=null&&withEm(p).find(x=>x.id===ref.s);
  if(!s||ref.F.includes('*'))return;
  if(!ref.F.includes('m')){s.spt=G.turns;return}
  const L=mulLeft(s,card(i)),k=L.length>1?rulePick(p,['gyType',s.id,i.id],`${card(s).n} — ${card(i).n} counts as which permanent type?`,L,0):0;
  if(s.mul?.t!==G.turns)s.mul={t:G.turns,L:[]};
  s.mul.L.push(L[k]);
}
function gyEnter(n,F){
  if(F.includes('t'))n.tap=1;
  if(F.includes('f'))rawC(n,'finality',1);
  if(F.includes('l'))n.lvx=1;
  if(F==='1')n.spx=1;
  const k=/c(\d)/.exec(F);
  if(k)put(n,'p1',+k[1]);
}
// a person chooses X of a spell cast from the graveyard; q is what gyCast plans for the most mana
function askGraveX(p,i,q,ch){
  const g=gyInfo(p,i),alt=g&&g.k!=='sp'&&g.cost,co=costOf(p,castFace(i,q.gk),alt?alt.split('|')[0]||'0':null);
  if(!q.x||!q.pl||q.ex?.varied!=null||!co.cost.x)return q;
  const x=q.x-rulePick(p,['castX',i.id],`${card(i).n} — choose X`,Array.from({length:q.x+1},(_,k)=>'X = '+(q.x-k)));
  const pl=x===q.x?null:varyPlan(p,q.ex,ch,i.id,()=>planPay(p,co.cost,co.extra,x));
  return pl?{...q,pl,x}:q;
}
// two additional costs of one spell as one; false if both need the same kind of choice
function bothCosts(a,b){
  if(!a||!b)return a||b||null;
  const r={...a,fl:(a.fl||'')+(b.fl||''),life:(a.life||0)+(b.life||0)};
  for(const k in b){
    if(k==='fl'||k==='life'||!b[k])continue;
    if(!r[k])r[k]=b[k];else if(k==='disc'&&!a.dfl&&!b.dfl&&!a.drnd&&!b.drnd)r.disc+=b.disc;else return false;
  }
  return r;
}
// fg / gcp, FLAGS: k the card isn't exiled afterwards, p its costs are paid (y with mana of any type; COST more mana).
function castNow(p,i,F,cost){
  const o=F.includes('k')||card(i).perm?{nx:1}:{ex:1},n=card(i).n;
  if(!F.includes('p')){freeCast(p,i,o);return true}
  const had=i.xp;
  i.xp={p:p.i,...(F.includes('y')&&{any:1}),...(cost&&{em:cost})};
  const r=canCast(p,i,null,{x0:!p.ai});
  let x=r?.x||0,pay=r;
  if(r&&x&&card(i).c.x&&!p.ai){
    x-=rulePick(p,['castX',i.id],`${n} — choose X`,Array.from({length:x+1},(_,k)=>'X = '+(x-k)));
    const co=costOf(p,i);
    pay={...r,pl:planPay(p,co.cost,co.extra,x),x};
  }
  if(!pay?.pl&&!pay?.free){if(had)i.xp=had;else delete i.xp;log(p.i,`${n} can’t be cast.`,'q');return false}
  cast(p,i,{pay,x,...o});
  return true;
}
// a person only gets the cards offered that can be paid for
function castable(p,i,f){
  const F=f.a[3]||'';
  if(p.ai||!F.includes('p'))return true;
  const had=i.xp;
  i.xp={p:p.i,...(F.includes('y')&&{any:1}),...(f.a[4]&&{em:f.a[4]})};
  try{return !!canCast(p,i,null,{x0:1})}finally{if(had)i.xp=had;else delete i.xp}
}
// what the computer thinks of casting it now; it needn't wait for a better moment, as it would with a card in hand
const castWorth=(p,i,F)=>{
  const now=x=>Math.max(spellScore(p,i,x),['K','M','V'].some(o=>K(card(i),o).length)?.1:-1);
  if(!F.includes('p'))return now(0);
  const had=i.xp;
  i.xp={p:p.i,any:1};
  try{const r=canCast(p,i);return r?now(r.x):-1}finally{if(had)i.xp=had;else delete i.xp}
};
// CR 616.1. Suspend the current atomic step before committing its event.
// Only serializable inputs and random draws survive a retry, never closures.
// The host excludes the replay record and other seats' choices from views.
let decisionFrame=null;
const pendingRule=Symbol('waiting for an affected player');
function stepRandom(){
  const f=decisionFrame;
  if(!f)return RND();
  if(f.draw===f.tape.random.length)f.tape.random.push(RND());
  return f.tape.random[f.draw++];
}
// privateHand {seat,names}: shown to this player only while the prompt is open (a single Continue will do then).
// Keep the names out of key and options: those are recorded in the replay signature.
// Match only a public instance, never a printed name or a hidden card.
function cardChoice(i){
  return i?.id==null?null:{cardId:i.id,objectId:i.objectId??null};
}
function rulePick(player,key,title,options,fallback=0,privateHand=null,optionTargets=null,pub=null){
  const f=decisionFrame;
  if(!f||G.sim||player.dead||options.length<(privateHand?1:2))return fallback;
  const previous=f.tape.answers[f.index];
  if(optionTargets&&optionTargets.length!==options.length)throw Error('Rule choices and targets differ');
  const sig=JSON.stringify(optionTargets?[player.i,key,options,optionTargets]:[player.i,key,options]);
  if(previous?.sig===sig){f.index++;return previous.pick}
  if(player.ai)return fallback;
  f.tape.answers.length=f.index;
  f.pending={h:player.i,title,options,fallback,sig,...(optionTargets&&{optionTargets}),...(privateHand&&{privateHand}),...(pub&&{pub})};
  throw pendingRule;
}
function ruleAnswerOK(seat,a){
  const P=G.prompts[0];
  return P?.t==='rulePick'&&seat===P.h&&P.seq===a?.seq&&(Number.isInteger(a.pick)&&a.pick>=0&&a.pick<P.options.length||P.names!=null&&typeof a.pick==='string'&&nameFits(a.pick,P.names))&&!!G.ruleReplay;
}
function answerRule(seat,a){
  if(!ruleAnswerOK(seat,a))return 'Decision closed or invalid.';
  const tape=G.ruleReplay;
  G.prompts.shift();
  tape.answers.push({sig:tape.sig,pick:a.pick});
  delete tape.sig;
  // An automatic step is still first in the queue. A command was consumed
  // by the transport, so resume it explicitly under its original seat.
  if(!tape.action)return '';
  const {name,args,actor}=tape.action,old=HU;
  try{
    HU=actor;
    return tableStep(()=>{CM[name](structuredClone(args));sba();return ''},true,tape.action);
  }finally{HU=old}
}
function commanderDestination(i,z){
  const owner=G.players[i.o];
  if(!i.cmd||!owner||owner.dead||!['hand','lib','top'].includes(z))return z;
  if(!decisionFrame&&!owner.ai)return z; // standalone imports retain the existing deferred choice
  const to=z==='hand'?'hand':z==='top'?'top of library':'library';
  return rulePick(owner,['commander',i.id,i.objectId,z],card(i).n+' would enter your '+to,
    ['Command zone','Keep destination'])===0?'cmd':z;
}
function replaceAmount(p,kind,n,effects,preview=false){
  // Independent, commuting operations require no prompt. A choice is
  // meaningful when different orders can change the result.
  const remaining=effects.slice();
  while(n>0&&remaining.length){
    const group=remaining[0].op[0];
    const index=!preview&&remaining.some(e=>e.op[0]!==group)
      ?rulePick(p,[kind,n,remaining.map(e=>e.id)],kind+' ('+n+'): apply first',
        remaining.map(e=>e.name+' '+(e.op==='h'?'÷2':e.op)),0,null,
        remaining.map(e=>cardChoice(byId(e.id)))):0;
    const {op,use}=remaining.splice(index,1)[0];
    if(op==='prevent'){n=use(n);continue}
    if(op==='m1'){n=Math.min(n,1);continue}
    if('c=^'.includes(op[0])){const k=Number(op.slice(1));n=op[0]==='c'?Math.min(n,k):op[0]==='='?k:Math.max(n,k);continue} // at most, exactly, at least
    n=op==='h'?Math.floor(n/2):op[0]==='x'?n*Number(op.slice(1)):Math.max(0,n+Number(op));
    if(!Number.isFinite(n))throw new Error('Invalid replacement amount');
  }
  return n;
}
// an amount that is no number ('+pow') is counted now, for the permanent the rule is on
function modifierOp(s,op){
  if(/^\d+$/.test(op))return '+'+op;
  if(op[0]==='l')return '-'+op.slice(1); // that much less, which is no prevention
  return /^[+^]/.test(op)&&!/^[+^]-?\d+$/.test(op)?op[0]+(num(op.slice(1),G.players[s.c],s)||0):op;
}
const modifier=(s,op)=>({id:s.id,name:card(s).n,op:modifierOp(s,op)});
// ---------- Zones ----------
// id stays stable for the physical card, tax, damage and linked returns.
// Each new zone object gets a different identity even after a round trip.
function nextObject(){return G.objectSeq=(G.objectSeq||0)+1}
function bindTargets(entry){
  for(const f of entry.fx||[]){
    if(!f)continue;
    for(const id of f.tgs||[f.tg]){
      if(typeof id!=='number')continue;
      const obj=where(id)?.c;
      if(obj)(entry.targetObjects??={})[id]=obj.objectId??0;
    }
  }
  return entry;
}
function checkTargets(entry){
  if(!entry.targetObjects)return;
  const valid=id=>{
    if(!(id in entry.targetObjects))return true;
    const w=where(id);
    return !!w && (w.c.objectId??0)===entry.targetObjects[id];
  };
  entry.fx=entry.fx.map(f=>{
    if(f.tgs){
      const tgs=f.tgs.filter(valid);
      return {...f,tgs,tg:tgs[0]??-1};
    }
    return f.tg!=null&&!valid(f.tg)?{...f,tg:-1}:f;
  });
}
// CR 903.9a. The option belongs only to the object that just arrived.
function commanderChoice(n,z,extra={}){
  const choice={t:'cmz',h:n.o,id:n.id,objectId:n.objectId,z,s:card(n).n,...extra};
  if(z==='gy'||z==='ex')(G.commanderArrivals??=[]).push(choice);
  else G.prompts.push(choice);
}
// A partner can be waiting in the same zone. Validate the specific arrival
// and the available choices before consuming anything from the prompt queue.
function commanderDecision(seat,action,objectId){
  const choice=G.prompts[0];
  if(choice?.t!=='cmz'||choice.h!==seat||objectId==null||choice.objectId!==objectId)return false;
  if(action!=='cmzcz'&&action!==(choice.un?'cmzret':'cmzno'))return false;
  const w=where(choice.id);
  return w?.z===choice.z&&w.c.cmd&&w.c.o===seat&&w.c.objectId===objectId;
}
function answerCommander(seat,action,objectId){
  if(!commanderDecision(seat,action,objectId))return false;
  const choice=G.prompts.shift();
  if(action==='cmzret')undyRet({id:choice.id},choice.c,choice.un);
  else if(action==='cmzcz'){
    move(where(choice.id).c,'cmd',{force:1});
    log(seat,`${choice.s} goes to the command zone.`);
  }else{
    const zone={gy:'in the graveyard',ex:'in exile',hand:'in the hand',lib:'in the library'};
    log(seat,`${choice.s} stays ${zone[choice.z]}.`);
  }
  return true;
}
function commanderCheckpoint(){
  if(!G.commanderArrivals?.length)return;
  const entries=G.commanderArrivals;
  delete G.commanderArrivals;
  for(const seat of apnapSeats())for(const entry of entries){
    if(entry.h!==seat)continue;
    const w=where(entry.id);
    if(w?.z!==entry.z || w.c.objectId!==entry.objectId)continue;
    if(G.players[seat].ai)move(w.c,'cmd',{force:1});
    else G.prompts.push(entry);
  }
}
// N:dxc,FILTER[,TOKEN[,WHO]]: "if a creature an opponent controls would die, exile it instead" (and create the token).
// WHO: Y a creature you control, A any other creature, P any permanent, this one too (Samurai of the Pale Curtain).
// N:dxc,FILTER,,WHO,FX[,PAY]: with the exile FX happens ("exile it instead. When you do, …"); @ stands for the comma in FX, and
// ! in front of it means that it is part of the replacement and doesn't use the stack. WHO o: a creature an opponent owns.
// Sources that die in the same event still count. With several, the creature's controller chooses (CR 616.1): one that
// gives the opponent no token.
const dxcFor=(who,s,i,c)=>who==='P'||c.cr&&s.id!==i.id&&(who==='A'||(who==='o'?s.c!==i.o:who==='Y'?s.c===i.c:s.c!==i.c));
// xdt[,O]: "if a creature (an opponent controls) would die this turn, exile it instead", a rule for the rest of the turn
const dieExiled=(i,c)=>!!c.cr&&!!G.xdt?.some(e=>e.t===G.turns&&(e.w!=='O'||e.p!==i.c));
// N:dxb: "if a creature dealt damage by ~ (or, on an Aura, by enchanted creature) this turn would die, exile it instead". The source has to be there still, or to leave in the same event.
const hitExiled=(i,c)=>!!c.cr&&i.dbt===G.turns&&(i.dby||[]).some(id=>{
  const s=byId(id)||(LBK||[]).find(x=>x.s.id===id)?.s;
  return !!s&&(card(s).dxb||!!G.at&&atts(s).some(a=>card(a).dxb));
});
function exiledInstead(i,c){
  const L=[];
  for(const s of [...all(),i,...(LBK||[]).map(x=>({...x.s,c:x.c}))])if(card(s).dxc) // i itself is no longer in all()
    for(const f of card(s).fx)if(f.tr==='N'&&f.op==='dxc'&&dxcFor(f.a[2],s,i,c)&&(!f.a[0]||costHit(c,f.a[0],G.players[s.c],i)))L.push({s,f});
  return L.find(x=>!x.f.a[1]&&!x.f.a[3])||L[0];
}
// N:Y,WHO[,FILTER[,FLAGS]]: cards that would be put into a graveyard from anywhere are exiled instead. WHO: A everyone's, Y your own, O your
// opponents'. FLAGS: h not from the battlefield, t tokens as well (they don't die either). own: the seat whose graveyard it is.
// A permanent that leaves is no longer in all(): its rule still counts for itself and for what leaves together with it (LBK.yx).
function graveExiles(i,own,from){
  for(const s of [...all(),...(from==='bf'?[i,...(LBK?.yx||[])]:[])])for(const f of card(s).fx){
    if(f.op!=='Y'||f.tr!=='N'||f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;
    const [who,flt,F]=[f.a[0],f.a[1],f.a[2]||''];
    if(who!=='A'&&(who==='Y')!==(s.c===own)||isTok(i)&&!F.includes('t')||F.includes('h')&&from==='bf')continue;
    if(!flt||fit(i,flt,G.players[s.c]))return s;
  }
  return null;
}
// flag v: exiled with a void counter on it (voi, free-casting.js)
const voidMark=s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='Y'&&(f.a[2]||'').includes('v'));
// N:dxl,Z: "if ~ would die, put it on top (top) or on the bottom (lib) of its owner's library, or shuffle it into it (shl), instead"
const diesTo=c=>c.cr&&c.fx.find(f=>f.tr==='N'&&f.op==='dxl')?.a[0];
/* N:enb,ZONES,FILTER: matching cards in those zones can't enter the battlefield (Grafdigger's Cage). N:enb,,FILTER,ex: they are
   exiled instead (Containment Priest). A resolving permanent spell doesn't come through move, so everything here wasn't cast. */
function enterBan(i,from){
  if(isTok(i))return null;
  for(const s of all())if(card(s).ban)for(const f of card(s).fx)
    if(f.op==='enb'&&f.tr==='N'&&(!f.a[0]||f.a[0].split('/').includes(from))&&fit(i,f.a[1],G.players[s.c]))return f.a[2]==='ex'?'ex':'stay';
  return null;
}
function move(i,z,o={}){
  let w=where(i.id);if(!w)return;i=w.c;
  if(i.tmpc)return;
  if(z==='bf'&&w.z!=='bf'&&!o.mf&&!payEntry(i,G.players[o.c??i.o])){if(w.z==='gy')return;z='gy'}
  w=where(i.id);if(!w)return; // the payment may have moved other cards
  if(z==='bf'&&w.z!=='bf'){const ban=enterBan(i,w.z);if(ban==='stay')return;if(ban)z='ex'}
  if(i.prepared!=null){const h=where(i.prepared);if(h?.z==='ex')h.p.ex.splice(h.i,1);delete i.prepared}
  if(i.preparedBy!=null){const s=preparedSource(i);if(s)delete s.prepared;w.p.ex.splice(w.i,1);return}
  if(i.cmd)G.prompts=G.prompts.filter(t=>t.t!=='cmz'||t.id!==i.id);
  if(!o.force)z=commanderDestination(i,z);
  if(z==='gy'&&w.z==='hand'&&CAUSE!=null&&!o.nomad){const r=discardOntoBattlefield(i);if(r)return r}
  const from=w.z,ctrl=G.players[i.c],c=card(i),u=from==='bf'?info(i):null,un=from==='bf'&&z==='gy'&&c.cr&&!isTok(i)&&((has(i,'u')&&!(i.p1>0))?1:(has(i,'p')&&!(i.p1<0))?-1:0);
  if(u&&c.cr)(G.lk??={})[i.id]={o:i.objectId,p:u.p,q:u.q}; // last power and toughness, for effects that resolve later this turn
  if(from==='bf')for(const s of G.stack)if(s.it?.helper===i.id&&s.it.helperObject===i.objectId)s.it.helperPower=pow(i);
  if(from==='bf'&&!i.gtL){const L=grantedTriggers(i);if(L.length)i.gtL=L}
  const A=from==='bf'?atts(i):[];if(from==='bf'&&z==='gy'&&!isTok(i)&&(cnt(i,'finality')||i.spx||i.lvx||i.xit===G.turns||c.fx.some(f=>f.op==='dxi'&&f.tr==='N'))){z='ex';if(i.spx)gain(ctrl,2)}if(from==='hand'&&z==='gy'&&stat(G.players[i.o],'dx').length)z='ex';if(z==='gy'&&!isTok(i)&&c.dxA)z='ex';if(from==='bf'&&i.lvx===1&&!isTok(i)&&z!=='bf')z='ex';let mad=null;if(from==='hand'&&z==='gy'&&!isTok(i)&&G.active>=0&&!o.nomad){mad=c.fx.find(f=>f.op==='mad'&&f.tr==='N');if(mad)z='ex'}w.p[w.z].splice(w.i,1);
  if(u&&A.length){const eq=A.filter(s=>card(s).t.includes('Equipment')).map(s=>s.id);if(eq.length)u.eq=eq}
  if(from==='bf'&&G.layers&&globalRules.has(i.k))refreshLayers();
  const own=G.players[i.o];
  const wb=from==='bf'&&!!G.cb?.bl&&Object.values(G.cb.bl).some(b=>b.includes(i.id)); // it was blocking when it left
  const wa=from==='bf'&&!!G.cb?.atks.some(a=>a.id===i.id);if(from==='bf'&&G.cb){G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(x=>x!==i.id)}
  if(z==='gy'&&!isTok(i)&&dbk(i.k0||i.k)?.fx.some(f=>f.op==='shl')){z='lib';log(i.o,`${c.n} is shuffled into the library.`,'q');own.shl=1}
  if(z==='gy'&&!isTok(i)&&(own.fcl===G.turns))z='ex';
  if(from==='bf'&&z==='gy'&&!isTok(i)&&diesTo(c)){
    const to=diesTo(c);z=to==='top'?'top':'lib';if(to==='shl')own.shl=1;
    log(i.o,`${c.n} ${to==='shl'?'is shuffled into':to==='top'?'goes on top of':'goes on the bottom of'} the library instead of dying.`,'q');
  }
  let voided;
  if(z==='gy'&&(voided=graveExiles(i,i.o,from)))z='ex';
  if(LBK&&from==='bf'&&c.fx.some(f=>f.op==='Y'&&f.tr==='N'))(LBK.yx??=[]).push({...i});
  const taker=from==='bf'&&z==='gy'?exiledInstead(i,c):null;if(taker||from==='bf'&&z==='gy'&&(dieExiled(i,c)||hitExiled(i,c)))z='ex';
  /* per-turn marks: revolt, a nonland permanent left, a card left your graveyard, a creature card went to your graveyard */if(from==='bf'){ctrl.rvt=G.turns;if(!c.land)G.nlb=G.turns}if(z==='gy'&&c.cr&&!isTok(i))own.cgy=G.turns;if(from==='bf'&&z==='hand')own.hfb=G.turns;
  if(from==='bf'){if(i.ra&&i.at!=null){const h=byId(i.at);if(h)sacr(h)}for(const s of A)if(byId(s.id))queue(G.players[s.c],s,fl(s,'xlv'),{subj:u,xc:ctrl.i});ev('lb',ctrl,i,u);for(const q of alive())for(const s of[...q.bf])if(card(s).aLb)queue(q,s,fl(s,'lA').filter(f=>fit(i,f.flt,q)),{subj:u,xc:ctrl.i})}
  if(from==='bf'&&i.at!=null)unattached(i,byId(i.at));if(from==='bf'&&fl(i,'lv').length)queue(ctrl,{...i},fl(i,'lv'),{subj:u});if(from==='bf'&&z==='ex'&&fl(i,'exS').length)queue(ctrl,{...i},fl(i,'exS'),{subj:u}); // exS: ~ is put into exile from the battlefield
  if(from==='bf'&&G.players.some(q=>q.ex.some(x=>x.xu&&x.xw===i.id)))(G.xq??=[]).push(i.id);
  const snap=wa?{...i,wa:1}:wb?{...i,wb:1}:{...i},died=from==='bf'&&(z==='gy'||(isTok(i)&&z==='gy'));let ret;
  if(!isTok(i)){
    const n={id:i.id,objectId:nextObject(),k:i.k0||i.k,o:i.o,c:i.o};if(i.cmd)n.cmd=1;if(voided&&voidMark(voided))n.voi=1;
    if(i.mel!=null){const m=where(i.mel);if(m?.z==='ex'){m.p.ex.splice(m.i,1);G.players[m.c.o][z==='bf'?'bf':z==='top'||z==='lib'?'lib':z].push(m.c)}}
    if(from==='gy'&&z!=='gy')gyDeparture(own,i);
    if(from==='bf'&&z==='hand'&&!c.cr)evp('rb',ctrl);
    if(z==='bf'){Object.assign(n,{c:o.c??i.o,sick:1});if(i.f)n.f=i.f;if(o.f)n.f=1;if(o.tf)n.f=1;if(o.mf){n.vr='fd';n.mf=o.mf;if(o.fdk)n.fdk=o.fdk}n.ff=from;enter(n,o.x??i.x,o);G.players[n.c].bf.push(n)}
    else if(n.cmd&&un&&!o.force&&z==='gy'&&from==='bf')own.gy.push(n); // a commander with undying/persist: the owner chooses below (903.9a)
    // a commander going anywhere else: a person chooses between that zone and the command zone (903.9), the computer takes the command zone
    else if(n.cmd&&!o.force&&z!=='cmd'&&from!=='cmd'&&((own.ai&&z!=='gy'&&z!=='ex')||own.dead||!/^(gy|ex|hand|lib|top)$/.test(z))){own.cmd.push(n);if(from==='bf')log(own.i,`${c.n} goes to the command zone.`)}
    else if(z==='top')own.lib.unshift(n);else if(z==='lib')own.lib.push(n);
    else own[z].push(n);
    if(n.cmd&&!o.force&&from!=='cmd'&&!own.dead&&!(un&&died) &&
       (z==='gy'||z==='ex'||(!decisionFrame&&!own.ai&&/^(hand|lib|top)$/.test(z))))commanderChoice(n,z==='top'?'lib':z);
    if(z==='ex'&&SRC?.id!=null&&SRC.id!==i.id){if(from==='bf')n.xw=SRC.id;n.xl=SRC.id;if(SRC.objectId!=null)n.xlo=SRC.objectId} // the source of the effect (exile-links.js)
    if(z==='bf')ret=n;
    if(z==='gy'&&from!=='gy')gyArrival(n,from);
    if(own.shl){own.shl=0;shuffle(own.lib)}if(z==='gy'){if(from==='hand'||from==='lib')n.gd=G.turns;n.gz=from+G.turns;if(dbk(n.k)?.perm){own.dscN=own.dscT===G.turns?(own.dscN||0)+1:1;own.dsc=own.dscT=G.turns}if(G.active>=0&&!own.dead)for(const s of withEm(own)){if(s.iga!=null&&s.iga===G.an)continue;const L=fl(s,'ig').filter(f=>fit(n,f.flt,own));if(L.length){s.iga=G.an;queue(own,s,L,{subj:{...info(n),t:dbk(n.k)?.t||''}})}}}if(died)(G.dt??=[]).push(i.id);if(from==='hand'&&(z==='gy'||z==='ex'&&(mad||stat(own,'dx').length))&&!own.dead&&G.active>=0)discardedEvents(own,n);if(mad)madness(own,n,mad.a[0]);
  }
  if(taker){log(taker.s.c,`${c.n} is exiled instead of dying (${card(taker.s).n}).`,'q');if(taker.f.a[1])token(G.players[taker.s.c],/^\d+$/.test(taker.f.a[1])?+taker.f.a[1]:tokIx(taker.f.a[1]),1);
    if(taker.f.a[3]){
      const s=taker.s,P=G.players[s.c],now=taker.f.a[3][0]==='!',g=pfx('dS'+(taker.f.a[4]?'~'+taker.f.a[4]:'')+':'+sh2(taker.f.a[3].slice(now?1:0)));
      if(now)apply(g,P,s,undefined,{subj:u,xc:ctrl.i,g:G.nid++});else queue(P,s,[g],{subj:u,xc:ctrl.i});
    }
  }
  if(i.ebk&&from==='bf'&&(z==='gy'||z==='ex')&&!isTok(i))for(const e of i.ebk)if(!G.players[e.p].dead)queue(G.players[e.p],{...e.s},[{...pfx('dS:rbi,t,,y')}],{subj:u,xc:ctrl.i,db:1});
  if(i.dtd)laterDeath(i.dtd,ctrl,u,died&&c.cr);
  if(died){if(c.cr){G.died=(G.died||0)+1;(G.dd??=[]).push({n:c.n,t:c.t,kw:c.kw,col:c.col,cr:1,...(c.chg&&{chg:1}),...(c.leg&&{leg:1})});ctrl.cdd=(ctrl.cdd||0)+1;if(snap.o!=null){const own=G.players[snap.o];own.cdg=(own.cdg||0)+1;if(!isTok(snap))own.cdn=(own.cdn||0)+1}}fireDeath(snap,ctrl,u,A);if(LBK){LBK.push({s:snap,c:ctrl.i});if(c.xtr||c.nbt)(LBK.rules??=[]).push(snap)}
    if(un&&where(i.id)?.z==='gy'){
      // a commander dies into the graveyard; its owner may put it into the command zone (rule 903.9a). Left in the
      // graveyard, undying or persist returns it. The computer always lets it return; a person is asked.
      if(i.cmd&&!own.ai&&!own.dead)commanderChoice(where(i.id).c,'gy',{c:ctrl.i,un});
      else undyRet(i,ctrl.i,un)}}
  return ret;
}
// how a permanent enters the battlefield
// CR 614.12: existing continuous effects also affect how a permanent enters.
const enteringView=i=>G.layers?globalView(i,card0(i)):card(i);
function enter(n,x,o={}){
  const c=enteringView(n),p=G.players[n.c];if(c.sl){n.sl=c.sl;n.tap=1}
  if(c.kw.includes('t')||o.tap)n.tap=1;if(x)n.x=x;
  if(c.loy!=null)n.loy=c.loy;
  if(c.bat){rawC(n,'defense',ctMore(n,'defense',c.dfn,'',n.c));n.pr=protOf(p,c);if(n.pr!==p.i&&G.active>=0)log(p.i,`${G.players[n.pr].name} protects ${c.n}.`,'q')}
  for(const f of c.fx)if(f.tr==='N'){if(f.op==='y')n.loy=num(f.a[0],p)||0;
    if(f.op==='t'&&c.land&&!o.tap){const k=f.a[0],L=p.bf.filter(i=>card(i).land&&i.id!==n.id);
      if(k[0]==='$'){if(!lifeFixed(p)&&(p.ai?p.life>12&&G.round<9:o.pay)){hurt(p,+k.slice(1)||2,c.n)}else{n.tap=1;if(!p.ai&&o.pay===undefined&&G.active>=0&&!lifeFixed(p))G.prompts.push({t:'shock',h:p.i,id:n.id,n:+k.slice(1)||2,s:c.n})}}
      else if(k[0]==='#'?L.filter(i=>card(i).t.includes(k.slice(1,-1))).length<+k.at(-1):k==='b2'?L.filter(i=>card(i).t.startsWith('Basic')).length<2:k==='o2'?foes(p).length<2:k==='l13'?!alive().some(q=>q.life<=13):k==='ol8'?foes(p).reduce((a,q)=>a+lands(q),0)<8:k==='lc'?!p.bf.some(i=>card(i).cr&&card(i).leg):/^f\d$/.test(k)?L.length>+k[1]:k==='s2'?L.length<2:k[0]==='h'?!p.hand.some(h=>k.split('/').slice(1).some(t=>card(h).t.includes(t))):!k.split('/').some(t=>L.some(i=>card(i).t.includes(t))))n.tap=1}}
  if(c.unl&&c.cr){if(p.ai){if(!(p.life<15&&G.round>4))rawC(n,'p1',1)}else if(G.active>=0)G.prompts.push({t:'unl',h:p.i,id:n.id,s:c.n})}
  if(c.fx.some(f=>f.op==='e'&&f.tr==='N'&&/^cj\./.test(f.a[0])))choosePlayer(p,n,c); // the counters it enters with depend on the chosen player (Canker Abomination)
  entC(n,p,x,o.cast);if(c.p==='0'&&c.cr&&x&&!n.p1&&!c.fx.some(f=>f.tr==='e'&&f.op==='cln'))n.p1=n.pe=x;
  if(c.cr&&all().some(s=>s.atp===n.c&&card(s).fx.some(f=>f.op==='tt')))n.tap=1;if(ttO(n,p))n.tap=1;if(n.tap&&stat(p,'av').some(({f})=>!f.a[0]||fit(n,f.a[0],p)))n.tap=0;if(c.fx.some(f=>f.op==='spd'))p.spd??=1;
}
const ttO=(n,p)=>foes(p).some(q=>q.bf.some(s=>card(s).fx.some(f=>f.op==='tto'&&fit(n,f.a[0],p))));
// madness: the discarded card waits in exile; it is cast for its madness cost or put into the graveyard
function madness(p,n,cost){const c=flatCost(p,n,cost),nm=card(n).n;c.cmc??=c.g+c.pips.length;if(p.dead){madGy(n);return}
  if(p.ai){const q=mirPay(p,c),pl=q?.pl;if(pl){log(p.i,`${p.name} casts ${nm} for its madness cost${q.x?` with X=${q.x}`:''}.`,'q');cast(p,n,{pay:{pl,surge:1},x:q.x});return}madGy(n);return}
  G.prompts.push({t:'mad',h:p.i,id:n.id,c,s:nm,k:cost})}
// miracle: the first card drawn this turn may be cast right away for its miracle cost
// miracle with {X}: X is the largest amount the player can pay, as for normal casts
// x: exactly this X, 0 too, if it can be paid
function mirPay(p,c,x0){if(c.x&&x0!=null){const pl=planPay(p,c,0,x0);return pl&&{pl,x:x0}}if(!c.x){const pl=planPay(p,c);return pl&&{pl,x:0}}for(let x=Math.floor((avail(p)-c.cmc)/c.x);x>0;x--){const pl=planPay(p,c,0,x);if(pl)return{pl,x}}return null}
function miracle(p,h,cost){const c=flatCost(p,h,cost),nm=card(h).n;c.cmc??=c.g+c.pips.length;
  if(p.ai){const q=mirPay(p,c),f=card(h).fx.filter(f=>f.tr==='S');if(q&&!card(h).land&&f.reduce((a,f)=>a+fxScore(p,f,{}),0)>0){log(p.i,`${p.name} reveals ${nm} and casts it for its miracle cost${q.x?` with X=${q.x}`:''}.`,'q');cast(p,h,{pay:{pl:q.pl},x:q.x})}return}
  G.prompts.push({t:'mad',mir:1,h:p.i,id:h.id,c,s:nm,k:cost})}
// undying / persist: back onto the battlefield with a +1/+1 or -1/-1 counter
function undyRet(i,c,un){const w=where(i.id);if(w?.z!=='gy')return;const n=move(w.c,'bf',{c});if(!n)return;(un>0?put:rawC)(n,'p1',un);log(c,`${card(n).n} returns (${un>0?'Undying':'Persist'}).`);etb(n)}
function madGy(n){const w=where(n.id);if(w?.z==='ex')move(w.c,'gy',{force:1,nomad:1})}
function sacr(i){const p=G.players[i.c],u=info(i);if(sacrificeBanned(p)||unsacrificed(i))return u;const tk=isTok(i),sn={...i};if(!tk)p.snt=G.turns;if(p.sct?.t!==G.turns)p.sct={t:G.turns,L:[]};if(p.sct.L.length<200)p.sct.L.push(u.t||'');move(i,'gy');
  ev('X',p,sn,u);for(const q of alive())ev('XA',q,sn,u);
  // The sacrificed permanent sees its own sacrifice: leaves-the-battlefield triggers look back (CR 603.10a). "Another" is the condition oth.
  const seen=['X','XA'].flatMap(tr=>fl(sn,tr).filter(f=>!fromGY(f)&&fit(sn,f.flt,p)));
  if(seen.length)queue(p,sn,seen,{subj:u});
  return u}
// life gain replacements (Rhox Faithmender, Angel of Vitality): "plus N" first, then doubling, the order that helps the player most
function lgMod(p,n){
  const mods=stat(p,'lgm').map(({s,f})=>modifier(s,f.a[0]));
  mods.sort((a,b)=>Number(a.op[0]==='x')-Number(b.op[0]==='x'));
  return replaceAmount(p,'Life gain',n,mods);
}
function gain(p,n){if(n<=0||p.dead||noGain(p))return;if(G.players.some(q=>stat(q,'ngl').some(({f})=>f.a[0]==='A'||q!==p)))return;if(gainReplaced(p,n))return;n=lgMod(p,n);p.life+=n;p.gained=(p.gained||0)+n;evp('lg',p,{amt:n});if(p.vz)for(const q of foes(p))hurt(q,n*p.vz,'Vizkopa Guildmage',0,false,p.i)}
// Offer eligible dredge cards before inspecting the library.
function replaceDraw(p){
  if(p.ai||G.sim||!decisionFrame||G.active<0||p.dead||!p.gy.length)return false;
  const eligible=[];
  for(const i of p.gy){
    const d=card(i).fx.find(f=>f.op==='drg');
    if(d&&p.lib.length>=+d.a[0])eligible.push({i,count:+d.a[0]});
  }
  if(!eligible.length)return false;
  const pick=rulePick(p,['dredge',eligible.map(e=>e.i.id)],'Replace your next draw?',
    ['Draw a card',...eligible.map(e=>card(e.i).n+' · dredge '+e.count)],0,null,[null,...eligible.map(e=>cardChoice(e.i))]);
  if(!pick)return false;
  const {i,count}=eligible[pick-1],milled=p.lib.slice(0,count);
  together(()=>{for(const x of milled)move(x,'gy')});
  if(p.gy.includes(i))move(i,'hand');
  log(p.i,`Dredge: ${card(i).n}, ${count} milled.`);
  return true;
}
/* "If … would draw a card, instead …": N:dwr,WHO,WHEN,WHAT. WHO: Y you, O an opponent, A any player. WHEN: '' every card,
   nfd not the first one of that player's draw step, two an instruction to draw two or more cards. WHAT: a number (that many
   cards instead), you (its controller draws instead), each (that player and its controller draw one card each), else an effect
   of its controller with @ for commas. N:mxd,WHO,N: no more than N cards each turn.
   Every rule replaces the same draw only once (CR 614.5); the drawing player chooses the order (CR 616.1). */
function drawBan(p){
  for(const s of all())if(card(s).dwr)for(const f of card(s).fx)
    if(f.op==='mxd'&&f.tr==='N'&&(f.a[0]==='A'||(f.a[0]==='Y')===(s.c===p.i))&&(p.dw||0)>=+f.a[1])return s;
  return null;
}
let DRU=[]; // the rules that already changed the draw whose replacement is being carried out
function drawRules(p,used,many){
  const L=[],first=G.step==='draw'&&G.active===p.i&&p.dst!==G.turns;
  if(!many)for(const r of p.ndr||[])if(r.t===G.turns&&!used.includes(r.id))L.push({s:{...r.src,id:r.id,c:r.c,real:r.src.id},f:{a:['Y','',r.what,'']},r});
  for(const s of all())if(card(s).dwr&&!used.includes(s.id))for(const f of card(s).fx){
    if(f.op!=='dwr'||f.tr!=='N'||f.a[0]==='Y'&&s.c!==p.i||f.a[0]==='O'&&s.c===p.i)continue;
    if(/^(two|ins)$/.test(f.a[1])!==!!many||f.a[1]==='two'&&many<2||f.a[1]==='nfd'&&first)continue;
    if((f.a[3]||'').includes('1')&&(first||(p.dw||0)>(p.dst===G.turns?1:0)||s.dwx===G.turns))continue; // the first such draw each turn
    if(f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;
    L.push({s,f});
  }
  return L;
}
function drawInstead(p,used,many){
  if(p.dead||G.active<0)return false;
  const L=drawRules(p,used,many);
  if(!L.length)return false;
  const names=[...new Set(L.map(x=>card(x.s).n))];
  const k=names.length>1?rulePick(p,['drawRule',p.dw||0,used,L.map(x=>x.s.id)],'You would draw: apply first',L.map(x=>card(x.s).n),0,null,L.map(x=>cardChoice(x.s))):0;
  const {s,f,r}=L[k],q=G.players[s.c],what=f.a[2],U=[...used,s.id];
  if((f.a[3]||'').includes('?')&&rulePick(p,['drawMay',p.dw||0,s.id],`${card(s).n}: replace this draw?`,['Yes','Draw the card'],what==='0'&&p.lib.length>3?1:0))return drawInstead(p,U,many);
  if((f.a[3]||'').includes('1'))s.dwx=G.turns;
  if(r?.once)p.ndr=p.ndr.filter(x=>x!==r);
  if(/^\d+$/.test(what))draw(p,+what,U);
  else if(what==='+1')draw(p,many+1,U);
  else if(what==='you'){log(q.i,`${card(s).n}: ${vai(q)?q.name+' draws':'you draw'} instead of ${vai(p)?p.name:'you'}.`,'q');draw(q,1,U)}
  else if(what==='each'){draw(q,1,U);draw(p,1,U)}
  else{ // effects, several joined by &&; ~ in front: the drawing player carries them out
    const own=what[0]==='~',by=own?p:q,at=r?{...s,id:s.real}:s,it={g:G.nid++,xc:p.i},old=DRU;
    DRU=U;
    try{for(const x of what.slice(own?1:0).split('&&'))apply({...parseFx('S:'+x.replace(/@/g,',')),...(r?.aim||{})},by,at,undefined,it)}finally{DRU=old}
  }
  return true;
}
function draw(p,n,used=DRU){
  if(n>0&&drawInstead(p,used,n))return;
  for(let k=0;k<n;k++){if(drawBan(p))return;if(drawInstead(p,used))continue;if(!p.lib.length){if(!p.dead&&stat(p,'lmw').length){apply({tr:'N',op:'win',a:[]},p,stat(p,'lmw')[0].s,undefined,{});return}if(!p.dead)p.failedDraw=1;return}if(replaceDraw(p))continue;
    const dh=p.lib.shift();dh.objectId=nextObject();dh.dwt=G.turns+':'+dh.objectId;p.hand.push(dh);if(G.active>=0&&!p.dead){p.dw=(p.dw||0)+1;if(p.dw===1&&!G.sim){const mr=card(dh).fx.find(f=>f.op==='mir'&&f.tr==='N');if(mr)miracle(p,dh,mr.a[0])}const fd=G.step==='draw'&&G.active===p.i&&p.dst!==G.turns?1:0;if(fd)p.dst=G.turns;evp('wd',p,{fd});if(p.dw===3)evp('w3',p);if(p.dw===2){evp('w2',p);for(const q of foes(p))evp('wO2',q,{xc:p.i})}for(const q of foes(p))evp('wO',q,{xc:p.i,fd})}}
}
// N:ncl: you can't lose and your opponents can't win; N:ncl,O: your opponents can't lose; N:nwn: you can't win
const cantLose=p=>pState(p,'g')||stat(p,'ncl').some(({f})=>f.a[0]!=='O')||foes(p).some(q=>stat(q,'ncl').some(({f})=>f.a[0]==='O'));
const cantWin=p=>stat(p,'nwn').length>0||foes(p).some(q=>pState(q,'g')||stat(q,'ncl').some(({f})=>f.a[0]!=='O'));
// "Your life total becomes N": the player gains or loses the difference (CR 119.5)
function setLife(p,n,src,by){
  const d=n-p.life;
  if(d>0)gain(p,d);else if(d<0)hurt(p,-d,src,0,false,by);
}
function lose(p,why,batch=false){
  if(p.dead)return false;
  if(why!=='conceded'){
    if(cantLose(p))return false;
    const g=stat(p,'gth')[0];
    if(g){
      move(g.s,'ex');p.life=1;
      log(p.i,`${card(g.s).n} prevents the loss: ${vai(p)?p.name+' has':'You have'} 1 life.`,'good');
      return true;
    }
  }
  p.dead=true;log(p.i,vai(p)?`${p.name} is out (${why}).`:`You are out (${why}).`,'dead');
  G.stack=G.stack.filter(s=>s.p!==p.i && (s.trig || s.copy || s.c?.o!==p.i));
  if(G.cb){G.cb.atks=G.cb.atks.filter(a=>a.def!==p.i);if(G.cb.p===p.i)G.cb=null}
  // Owned objects leave the game, even under someone else's control.
  // End control-changing effects before exiling objects still controlled by p.
  for(const q of G.players)q.bf=q.bf.filter(i=>i.o!==p.i);
  ctlSync();
  phasedLeave(p);
  for(const i of [...p.bf]){
    const back=i.rb??i.wtc?.o??i.wts?.o??i.cto??i.originalController;
    const recipient=G.players[back??i.o];
    if(!recipient || recipient.dead)continue;
    if(back!=null || i.ff==null){
      delete i.rb;delete i.wtc;delete i.wts;delete i.cto;delete i.cts;
      i.c=recipient.i;i.sick=1;recipient.bf.push(i);
    }else move(i,'ex');
  }
  for(const z of ['bf','hand','gy','lib','ex','cmd','tr'])p[z]=[];
  G.prompts=G.prompts.filter(t=>(t.h??0)!==p.i);
  if (!batch) checkWinners(why);
  return true;
}
function checkWinners(why){
  const a=alive();
  if (!a.length) { G.over={win:false,draw:true,w:-1,why:'All players lost simultaneously.'}; return; }
  const p=G.players[HU];
  if(!G.net && p?.dead && !p.ai)G.over={win:false,why};
  else if(a.length===1)G.over={win:!a[0].ai,why,w:a[0].i};
  else if(G.net&&!a.some(q=>!q.ai))G.over={win:false,why,w:-1}; // online: the game goes on while a human is still in it
}
// "becomes tapped": the permanent's own triggers and those of auras on it
// (btA=FILTER, each one; bt1=FILTER, one or more at once) those of every other permanent. at: 1 while attackers are declared.
function btEv(p,i,at){tapMany([i],at)}
function tapMany(L,at){
  if(!L.length)return;
  for(const i of L){queue(G.players[i.c],i,fl(i,'bt'));if(G.at)for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xbt'),{subj:info(i),xc:i.c})}
  for(const q of alive())for(const s of withEm(q)){
    if(!card(s).aB&&!s.gx&&!grantedTriggers(s).length||!onDuty(s))continue;
    const A=fl(s,'btA'),B=fl(s,'bt1');
    if(A.length)for(const i of L)queue(q,s,A.filter(f=>fit(i,f.flt,q)),{subj:info(i),xc:i.c,decl:at?1:0});
    if(B.length)queue(q,s,B.filter(f=>L.some(i=>fit(i,f.flt,q))),{decl:at?1:0});
  }
}
// taps the untapped ones of these cards and tells everyone
function tapAll(L){const T=L.filter(i=>i&&!i.tap);for(const i of T)i.tap=1;tapMany(T);return T.length}
function preventPlayerHit(p,n,src){
  if((G.pva||[]).some(x=>x.t===G.turns&&(x.w==='ycy'&&x.p===p.i||src==='combat damage'&&(x.w==='Pc'||x.w==='yP'&&x.p===p.i)))){log(p.i,`Damage to ${nm(p)} is prevented.`,'q');return true}
  if(p.bf.some(i=>card(i).fx.some(f=>f.op==='S'&&f.tr==='N'))){log(p.i,`Damage prevented, ${n*2} cards milled.`);for(let k=millAmount(p,n*2);k-->0&&p.lib.length;)move(p.lib[0],'gy',{force:1});return true}
  return false;
}
// what cost a player life last, for the table: who (p) lost how much (n) to what (src) and whose it was (by; the player's own cost otherwise)
function lifeNote(p,n,src,by){
  if(G.sim)return;
  G.lhn=(G.lhn||0)+1;
  G.lh=[...(G.lh||[]).slice(-11),{id:G.lhn,p:p.i,n,src,by:by??p.i}];
}
function hurt(p,n,src,dmg,checked=false,by){
  if(n<=0||p.dead)return;
  if(dmg && !checked && preventPlayerHit(p,n,src))return;
  if(dmg)p.dmgd=(p.dmgd||0)+n;
  // damage is dealt even if the life total can't change; N:lflr and the flag m keep it from bringing the total below 1
  const floor=dmg&&p.life-n<1&&(pState(p,'m')||stat(p,'lflr').length>0),k=lifeFixed(p)?0:floor?Math.max(0,p.life-1):lossAmount(p,n);
  if(k){
    const A=G.players[G.active];
    if(A&&A!==p&&A.spd&&A.spd<4&&A.spt!==G.turns){A.spd++;A.spt=G.turns}
    p.life-=k;lifeNote(p,k,src,by);p.lost=(p.lost||0)+k;
    if(!p.ai)stOf(p.i).dmg+=k;
    evp('ll',p,{amt:k});
    // "Whenever an opponent loses life" (olz)
    for(const q of G.players)if(q!==p&&!q.dead&&q.bf.some(s=>fl(s,'olz').length))evp('olz',q,{amt:k,xc:p.i});
  }
  if(dmg){
    evp('pdd',p,{amt:n});
    if(src!=='combat damage'&&SRC)hitBySource(p,SRC,n);
  }
}
// pds=FILTER: "whenever a creature (a permanent) deals damage to you". Combat damage comes from combatHit.
function hitBySource(p,s,n){
  const i=s.id!=null&&byId(s.id);
  if(!i||(i.objectId??0)!==(s.objectId??i.objectId??0))return;
  for(const z of withEm(p)){
    const L=fl(z,'pds').filter(f=>fit(i,f.flt,p));
    if(L.length)queue(p,z,L,{subj:info(i),xc:i.c,def:p.i,amt:n});
  }
}
// cards exiled "until ~ leaves the battlefield" (xu) or returned by a leave trigger (rx) come back
function xBack(id,m,sn){for(const q of G.players)for(const x of[...q.ex]){if(m==='u'?!(x.xu&&x.xw===id):x.xw!==id&&x.av!==id)continue;const hand=m==='h'||m==='u'&&x.xu==='h';delete x.xw;delete x.xu;const n=card(x).n;if(hand){move(x,'hand');log(x.o,`${n} returns to its owner's hand.`,'q')}else{const r=move(x,'bf',{c:x.o});if(r){log(x.o,`${n} returns to the battlefield.`,'q');etb(r)}}}}
// a clone whose "enter as a copy" choice is still waiting is not a 0/0 yet
const cpW=i=>i.k0==null&&card(i).fx.some(f=>f.op==='cln'&&f.tr==='e')&&(G.players.some(q=>q.tr.some(t=>t.s===i.id&&t.f.op==='cln'))||G.stack.some(s=>s.c?.id===i.id&&s.fx?.some(f=>f.op==='cln')));
// ---- face-down permanents: morph, manifest, cloak ----
const INCUBATOR='{Incubator~~~~Token Artifact Incubator~a2|¦itr‚S';
const isIncubator=i=>isTok(i)&&!i.vr&&card(i).t.includes('Incubator')&&!card(i).cr;
// N:ntu: permanents the opponents of its controller control can't be turned face up during that player's turn (Karlov Watchdog)
const staysDown=i=>foes(G.players[i.c]).some(q=>G.active===q.i&&stat(q,'ntu').length);
// Turn it face up. Megamorph's counter only comes with the megamorph cost. x: the X paid for that
function turnUp(p,i,paid,x){
  if(staysDown(i)){log(p.i,'It can’t be turned face up during this turn.','q');return false}
  delete i.vr;delete i.mf;delete i.fdk;delete i.sn;
  if(i.vr1){i.vr=i.vr1;delete i.vr1}
  const m=morphOf(card(i));
  log(p.i,`${vai(p)?p.name+' turns':'You turn'} ${card(i).n} face up.`,'q');
  if(card(i).loy!=null&&i.loy==null)i.loy=card(i).loy;
  if(paid&&m?.a[1]==='m')put(i,'p1',1);
  p.tup=G.turns; // "if you turned a permanent face up this turn" (condition tupd)
  i.tuT=G.turns;
  // tux: "as ~ is turned face up" happens at once, tu is the trigger
  for(const f of fl(i,'tux'))apply(f,p,i,undefined,{id:i.id,g:G.nid++});
  queue(p,i,fl(i,'tu'),{subj:info(i),...(x!=null&&{x})});
  ev('tuY',p,i,info(i));
  for(const q of alive())ev('tuA',q,i,info(i));
  return true;
}
// An instant or sorcery card is only revealed when an effect would turn it up (CR 701.40g).
const printedCard=i=>i.k0||i.k?dbk(i.k0||i.k):card0({...i,vr:null}); // a token has no card
const canTurnUp=i=>i.vr==='fd'&&!!printedCard(i)?.perm&&!staysDown(i);
// Put a card onto the battlefield face down as a 2/2 creature (CR 701.40, 701.58). HOW: c cloaked, x put there by another
// effect (it is not manifested: no turning up for its mana cost), t tapped. KIND: what it is instead, "TYPE/P/Q". c: who controls it
function faceDown(p,i,how,kind){
  const r=move(i,'bf',{c:p.i,mf:how.includes('c')?'c':how.includes('x')?'x':'m',fdk:kind,tap:how.includes('t')?1:0});
  if(!r)return null;
  const what=kind?fdName(kind):'a 2/2 creature';
  log(p.i,how.includes('x')?`A card enters face down as ${what}${vai(p)?' for '+p.name:''}.`:`${vai(p)?p.name+(how.includes('c')?' cloaks':' manifests'):how.includes('c')?'You cloak':'You manifest'} a card as a 2/2 creature.`,p.i!==HU?'bad':'');
  etb(r);return byId(r.id)||null;
}
// "Artifact Creature Cyberman/2/2" in words: a 2/2 Artifact Creature Cyberman
const fdName=kind=>{const [t,a,b]=kind.split('/');return a==null?'a '+t.replace(/^Land — /,'')+' land':`a ${a}/${b} ${t}`};
// Turn a face-up permanent face down. A double-faced card can't be (CR 712.17). What changed it otherwise comes back when it is turned up.
const canTurnDown=i=>i.vr!=='fd'&&!(/^[zm]$/.test(i.vr||'')&&i.vr0==='fd')&&!printedCard(i)?.back&&!card(i).back&&!card(i).front;
function turnDown(p,i,kind){
  if(!canTurnDown(i)){if(i.vr!=='fd')log(p.i,`${card(i).n} can’t be turned face down.`,'q');return false}
  log(p.i,`${card(i).n} is turned face down${kind?` (${fdName(kind)})`:''}.`,i.c===HU&&p.i!==HU?'bad':'q');
  if(/^[zm]$/.test(i.vr||''))i.vr0='fd';else{if(i.vr)i.vr1=i.vr;i.vr='fd'}
  i.mf='x';if(kind)i.fdk=kind;else delete i.fdk;
  delete i.sn;
  return true;
}
// what turning it face down is worth to p
const downWorth=(p,i,kind)=>canTurnDown(i)?(val({...i,vr:'fd',mf:'x',fdk:kind||undefined})-val(i))*(i.c===p.i?1:-1):0;
// tdn,WHO,FILTER,KIND. WHO: S ~, T a target, * any number of targets, O each other nontoken permanent that fits
const downFits=(p,f,i,self)=>(!f.a[1]||fit(i,f.a[1],p))&&(i.c===p.i||!has(i,'X'))&&i.vr!=='fd';
function turnsDown(f,p,src,t){
  const [who,flt,kind]=f.a;
  const L=who==='S'?[byId(src.id)]:who==='O'?all().filter(i=>i.id!==src.id&&!isTok(i)&&fit(i,flt||'Creature',p)):
    f.tgs?f.tgs.map(byId):[t];
  for(const i of L)if(i&&(who==='S'||who==='O'||(!flt||fit(i,flt,p))&&!prot(i,{...src,c:p.i})))turnDown(p,i,kind);
}
// Give the cards of a shuffled face-down pile new ids: nobody can tell which of them is which. A commander keeps its own, the tax
// it costs belongs to it.
function shufflePile(L){shuffle(L);for(const i of L)if(!i.cmd)i.id=G.nid++;return L}
// pil,WHAT,HOW: exile these cards in a face-down pile, shuffle it, then manifest (m) or cloak (c) them, t: tapped.
// WHAT: S ~ and the top card of your library, c a target creature and the top two, T the creature cards in a target player's graveyard,
// D any number of your face-up creatures with disguise
function facePile(f,p,src,t,it,sn){
  const [what,how]=f.a;let L=[];
  if(what==='S'){const me=byId(src.id);L=[...(me?[me]:[]),...p.lib.slice(0,1)]}
  else if(what==='c'){if(!t||!fit(t,'nontoken.own',p)||prot(t,{...src,c:p.i}))return;L=[t,...p.lib.slice(0,2)]}
  else if(what==='T'){const q=G.players[f.tf];if(q)L=q.gy.filter(i=>card(i).cr)}
  else{
    const C=p.bf.filter(i=>!i.vr&&!isTok(i)&&morphOf(card(i))?.a[1]==='d');
    for(let k=0;C.length;k++){
      // a computer player hides what has an ability for being turned up, and only if it can afford that
      const best=C.findIndex(i=>fl(i,'tu').length&&i.tuT!==G.turns&&lands(p)>=5);
      const o=rulePick(p,['pile',src.id,it.g,k],`${sn} — which creatures go into the pile?`,[...C.map(i=>card(i).n),'No more'],best<0?C.length:best,null,[...C.map(cardChoice),null]);
      if(o>=C.length)break;
      L.push(...C.splice(o,1));
    }
  }
  if(!L.length)return;
  const ids=L.map(i=>i.id);
  together(()=>{for(const i of L)move(i,'ex',{force:1})});
  const P=ids.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c);
  if(what!=='D'&&what!=='T')log(p.i,`${sn}: ${P.length} cards are exiled in a face-down pile and shuffled.`,'q');
  for(const i of shufflePile(P))faceDown(p,i,how);
}
// fdp,WHO,FLAGS,KIND: put cards onto the battlefield face down without manifesting them. WHO: J the card the trigger is about, S ~,
// M the creature cards milled this way, H any number of cards from your hand, l2 the top two cards of that player's library.
// FLAGS: o under its owner's control, t tapped, p only a permanent card, u then turn it face up, c your choice, face up or down
function putsDown(f,p,src,it,X,sn,N){
  const [who,flags='',kind]=f.a;let L=[];
  if(who==='J'||who==='S'){const w=where(who==='S'?src.id:it?.subj?.id);if(w&&(w.z==='gy'||w.z==='ex'))L=[w.c]}
  else if(who==='M')L=(X.ml||[]).map(id=>where(id)).filter(w=>w&&(w.z==='gy'||w.z==='ex')&&card(w.c).cr).map(w=>w.c);
  else if(who[0]==='l')L=(G.players[it?.xc??-1]?.lib||[]).slice(0,N(who.slice(1)));
  else if(who==='H'){
    const C=[...p.hand];
    for(let k=0;C.length;k++){
      // a computer player keeps the cards it can cast and that are worth more than a 5/5
      const best=C.findIndex(i=>card(i).land&&lands(p)>5||card(i).cmc<5);
      const o=rulePick(p,['handDown',src.id,it.g,k],`${sn} — which cards go face down onto the battlefield?`,[...C.map(i=>card(i).n),'No more'],best<0?C.length:best,null,[...C.map(cardChoice),null]);
      if(o>=C.length)break;
      L.push(...C.splice(o,1));
    }
  }
  if(flags.includes('p'))L=L.filter(i=>dbk(i.k)?.perm);
  for(const i of L){
    const q=flags.includes('o')?G.players[i.o]:p;
    if(flags.includes('c')&&!rulePick(p,['faceWay',src.id,it.g],`${sn} — ${card(i).n}: face up or face down?`,['Face up','Face down'],0)){
      const r=move(i,'bf',{c:q.i});if(r){log(q.i,`${sn}: ${card(r).n} returns to the battlefield.`,'q');etb(r)}continue;
    }
    const r=faceDown(q,i,'x'+(flags.includes('t')?'t':''),kind);
    if(r){X.tok=r.id;if(flags.includes('u')&&canTurnUp(r))turnUp(q,r,false)}
  }
}
// mnl,N,K,HOW,REST: look at the top N cards, put K of them face down (HOW m manifested, c cloaked), the rest b on the bottom in a random
// order or e on the top or the bottom, as you like
function manifestOf(f,p,src,it,sn,N){
  const L=p.lib.slice(0,N(f.a[0])),take=[];
  for(let k=0;k<N(f.a[1])&&L.length;k++){
    const best=L.reduce((b,i,j)=>manifestWorth(p,i)>manifestWorth(p,L[b])?j:b,0);
    take.push(...L.splice(L.length>1?rulePick(p,['manifestOf',src.id,it.g,k],`${sn} — which card goes face down onto the battlefield?`,L.map(x=>card(x).n),best,null,L.map(cardChoice)):0,1));
  }
  const low=f.a[3]!=='e'||L.length&&rulePick(p,['manifestRest',src.id,it.g],`${sn} — the other card: ${L.map(x=>card(x).n).join(', ')}`,['On top','On the bottom'],hv(p,L[0])>1?0:1);
  const ids=new Set(L.map(i=>i.id));
  p.lib=p.lib.filter(i=>!ids.has(i.id));
  if(low)p.lib.push(...shuffle(L)||L);else p.lib.unshift(...L);
  for(const i of take)faceDown(p,i,f.a[2]||'m');
}
// Who may look at a face-down permanent: its controller, with N:lkf everybody else's (N:lkf,O: only opponents'), until end of turn
// (lkd,E) or this one for as long as it stays the same object (lkd with a target)
// p is undefined for a spectator (view of seat -1), who sees none
const seesDown=(p,i)=>!!p&&(i.c===p.i||p.lkt!=null&&p.lkt===G.turns||!!i.sn?.includes(p.i)||stat(p,'lkf').length>0);
// lkd,WHO: T a target face-down creature, P those a target player controls, C those attacking or blocking, E all until end of turn
function looksDown(f,p,src,t,sn){
  if(f.a[0]==='E'){p.lkt=G.turns;return}
  const L=(f.a[0]==='T'?[t]:f.a[0]==='P'?G.players[f.tf]?.bf||[]:all().filter(i=>fit(i,'atkr',p)||fit(i,'blkr',p))).filter(i=>i?.vr==='fd'&&(f.a[0]!=='T'||!prot(i,{...src,c:p.i})));
  // what it is isn't logged: everybody reads the log
  for(const i of L)if(!i.sn?.includes(p.i))(i.sn??=[]).push(p.i);
  if(L.length)log(p.i,`${sn}: ${vai(p)?p.name+' looks':'you look'} at ${L.length} face-down card${L.length>1?'s':''}.`,'q')
}
// which card a computer player puts face down: a creature it can turn up later, otherwise the card it needs least
function manifestWorth(p,i){
  const c=card(i),v=hv(p,i);
  return c.cr?2+val({...i,c:p.i})-Math.max(0,c.cmc-lands(p)-1)*.7:c.land?1:1.5-v*.3;
}
// what a computer player gains when its face-down permanent is turned up
const upGain=i=>val({...i,vr:null,mf:null,fdk:null})-val(i)+(fl({...i,vr:null},'tu').length?1:0);
// ---- soulbond (CR 702.95) ----
// i.sb={id,ob}: the creature it is paired with. Both hold each other; the pair ends when one of them leaves, stops being a
// creature or changes its controller. FILTER Q in N:N, N:ga and N:gt means "~ and the creature it is paired with".
function mate(i){
  if(!i?.sb)return null;
  const x=byId(i.sb.id);
  return x&&(x.objectId??0)===i.sb.ob&&x.sb?.id===i.id&&x.sb.ob===(i.objectId??0)&&x.c===i.c&&card(x).cr&&card(i).cr?x:null;
}
const inPair=(s,i)=>{const x=mate(s);return!!x&&(i.id===s.id||i.id===x.id)};
// state-based: a pair that has ended doesn't come back
function pairsEnd(){for(const i of all())if(i.sb&&!mate(i)){const x=byId(i.sb.id);if(x?.sb?.id===i.id)delete x.sb;delete i.sb}}
// sbp: ~ enters: pair it with another unpaired creature you control. sbp,J: pair it with the creature that entered.
function pairUp(f,p,src,it,sn){
  const i=byId(src.id);
  if(!i||src.objectId!=null&&i.objectId!==src.objectId||i.c!==p.i||mate(i)||i.copyNSB||!card(i).cr)return;
  const free=x=>x&&x!==i&&x.c===p.i&&card(x).cr&&!mate(x);
  const L=f.a[0]==='J'?[byId(it.subj?.id)].filter(x=>free(x)&&(it.subj.objectId==null||x.objectId===it.subj.objectId)):p.bf.filter(free);
  if(!L.length)return;
  const best=L.reduce((x,y)=>val(y)+(y.sick||y.tap?0:1)>val(x)+(x.sick||x.tap?0:1)?y:x);
  const k=rulePick(p,['soulbond',i.id,it.g],`${sn}: pair it with another creature?`,[...L.map(x=>card(x).n),'No pair'],L.indexOf(best),null,[...L.map(cardChoice),null]);
  if(k>=L.length)return;
  const x=L[k];
  i.sb={id:x.id,ob:x.objectId??0};x.sb={id:i.id,ob:i.objectId??0};
  G.an++;
  log(p.i,`${card(i).n} is paired with ${card(x).n}.`,p.i!==HU?'bad':'');
}
// ---- activated abilities as an event, copies of abilities ----
// xa=FILTER: you activate an ability of such a card, xaO an opponent does, xaA any player, xaX an ability of the permanent
// ~ is attached to. Mana abilities don't count. Condition abk!L: a loyalty ability.
// it.act keeps what was activated, so that cab can copy it even when the ability has already left the stack.
// fs=null: an ability that is carried out at once (unearth, ninjutsu, the computer's equip). It counts, but can't be copied: nothing is offered.
function abilityUsed(p,src,fs,it){
  if(!fs)fs=[{tr:p.bf.some(i=>i.id===src.id)?'q':'g',op:'',a:[]}];
  // plotting, foretelling and suspending a card and turning one face up are special actions, not abilities
  if(!fs.length||fs.every(f=>manaActivation(f)||/^(?:plt|fts|sus|fu)$/.test(f.op)))return;
  const table=/^[aqL]/.test(fs[0].tr); // "an ability of a creature" means one on the battlefield, not a cycled creature card
  const act={p:p.i,src:{...src},fs:fs.map(f=>({...f})),it:{...it},kind:/^L[-+]/.test(fs[0].tr)?'L':'',...(G.cx?.[it.g]&&{cx:structuredClone(G.cx[it.g])})};
  const u={...info(src),c:p.i},X={subj:u,xc:p.i,act};
  const fire=(q,s,tr)=>queue(q,s,fl(s,tr).filter(f=>(fs[0].op||f.op!=='cab')&&(!f.flt||table&&fit(src,f.flt,p))),X);
  for(const q of alive())for(const s of withEm(q)){
    if(q===p)fire(q,s,'xa');else fire(q,s,'xaO');
    fire(q,s,'xaA');
    if(s.at===src.id)fire(q,s,'xaX');
  }
}
// Put a copy on the stack: the same choices of modes and X, new targets (CR 707.10c)
function copyActivation(p,act,sn){
  const g=G.nid++,fs=act.fs.map(({tg,tgs,tf,ann,ax,...f})=>f);
  if(act.cx)(G.cx??={})[g]=structuredClone(act.cx);
  log(p.i,`${sn}: ${vai(p)?p.name+' copies':'you copy'} the ability of ${card(act.src).n}.`,p.i!==HU?'bad':'');
  queue(p,{...act.src,c:p.i},fs,{...act.it,g,activated:true});
}
// the abilities on the stack that "copy target activated or triggered ability you control from a … source" may choose
const abilitiesOf=(p,flt,self,only)=>G.stack.filter(s=>s.trig&&!s.nocopy&&s.p===p.i&&s.c.id!==self&&(!flt||fit(s.c,flt,p))&&!(only&&s.it?.activated));
// A person's effects wait in p.tr until they are carried out, and they may answer their own ones only there.
// One entry per ability: its parts share it.g.
function waitingAbilities(p,flt,self,only){
  const M=new Map();
  if(!p.ai)for(const t of p.tr)if(t.src&&t.s!==self&&!t.nocopy&&(t.f.op==='mo'||onStk(t.f))&&(!flt||fit(t.src,flt,p))&&!(only&&(t.it?.activated||isAb(t.f)))){
    const k=t.it?.g??t.id;if(!M.has(k))M.set(k,[]);M.get(k).push(t);
  }
  return [...M.values()];
}
// the copy waits right behind the original, so its targets and modes are chosen anew
function copyWaiting(p,L,sn){
  const g=G.nid++,old=L[0].it?.g,pays={};
  if(G.cx?.[old])(G.cx)[g]=structuredClone(G.cx[old]);
  const C=L.map(t=>{const {k,...y}=structuredClone(t);return {...y,id:G.nid++,it:{...y.it,g},...(y.g&&{g:pays[y.g]??=G.nid++})}});
  log(p.i,`${sn}: you copy the ability of ${L[0].n}.`);
  p.tr.splice(p.tr.indexOf(L.at(-1))+1,0,...C);
}
// cab: copy the ability that was activated. cab,T,FILTER,N: copy target ability you control N times; cab,T,FILTER,N,t: a triggered one
function copyAbility(f,p,src,it,sn,N){
  if(f.a[0]!=='T'){if(it.act?.fs[0]?.op)copyActivation(p,it.act,sn);return}
  const W=waitingAbilities(p,f.a[1],src.id,f.a[3]==='t'),L=abilitiesOf(p,f.a[1],src.id,f.a[3]==='t').reverse();
  if(!L.length&&!W.length){log(p.i,`${sn}: there is no ability to copy.`,'q');return}
  const worth=s=>(s.fx||[]).reduce((a,x)=>a+fxScore(p,x,s.it||{}),0),best=L.length?L.reduce((x,y)=>worth(y)>worth(x)?y:x):null;
  const k=rulePick(p,['copyAbility',src.id,it.g],`${sn}: copy which ability?`,[...L.map(s=>card(s.c).n+' #'+s.id),...W.map(w=>w[0].n+' #'+w[0].id)],Math.max(0,L.indexOf(best)),null,
    [...L.map(s=>({...cardChoice(s.c),stackId:s.id})),...W.map(w=>cardChoice(w[0].src))]);
  if(k>=L.length){for(let n=f.a[2]?N(f.a[2]):1;n-->0;)copyWaiting(p,W[k-L.length],sn);return}
  const s=L[k];
  for(let k=f.a[2]?N(f.a[2]):1;k-->0;){
    if(s.divided){const y=structuredClone(s);y.id=G.nid++;y.copy=1;G.stack.push(y);continue}
    copyActivation(p,{src:s.c,fs:[...s.fx,...(s.rest||[]).map(t=>t.f)],it:{...s.it,...(s.x!=null&&{x:s.x})},cx:G.cx?.[s.it?.g]},sn);
  }
}
// ---- "If ~ would enter, sacrifice … instead" and exchanges with the library ----
// N:ife,HOW,FILTER,N: what is given up instead of simply entering (CR 614). HOW: s sacrifice (whenever possible), d discard
// (optional). Without it the card goes to its owner's graveyard and never was on the battlefield.
const entryRule=i=>isTok(i)||i.vr==='fd'?null:card(i).fx.find(f=>f.op==='ife'&&f.tr==='N');
const entryPool=(p,i,f)=>(f.a[0]==='d'?p.hand:p.bf).filter(x=>x.id!==i.id&&fit(x,f.a[1],p));
const entryShort=(p,i)=>{const f=entryRule(i);return!!f&&entryPool(p,i,f).length<+f.a[2]};
function payEntry(i,p){
  const f=entryRule(i);
  if(!f)return true;
  const n=+f.a[2],hand=f.a[0]==='d',name=card(i).n,picked=[];
  if(entryShort(p,i))return false;
  for(let k=0;k<n;k++){
    const L=entryPool(p,i,f).filter(x=>!picked.includes(x)).sort((x,y)=>hand?hv(p,x)-hv(p,y):(card(x).mana?1:0)-(card(y).mana?1:0)||val(x)-val(y));
    const at=rulePick(p,['entry',i.id,i.objectId??0,k],`${name}: ${hand?'discard':'sacrifice'} ${n>1?`(${k+1} of ${n})`:'so that it enters'}`,
      [...L.map(x=>card(x).n),...(hand?[`Put ${name} into the graveyard`]:[])],0,null,[...L.map(cardChoice),...(hand?[null]:[])]);
    if(at>=L.length)return false;
    picked.push(L[at]);
  }
  for(const x of picked){
    log(p.i,`${name}: ${card(x).n} is ${hand?'discarded':'sacrificed'}.`,'q');
    if(hand)move(x,'gy');else sacr(x);
  }
  return true;
}
// scr (Scroll Rack): any number of cards from your hand change places with as many from the top of your library
const rackJunk=p=>{
  const lands=p.bf.filter(i=>card(i).land).length;
  return p.hand.filter(h=>card(h).land?lands>5:hv(p,h)<2.2).slice(0,p.lib.length);
};
function rackSwap(f,p,src,it,sn){
  let C=[];
  if(p.ai)C=rackJunk(p).sort((x,y)=>hv(p,y)-hv(p,x));
  else for(;;){
    const L=p.hand.filter(h=>!C.includes(h));
    if(!L.length)break;
    const k=rulePick(p,['rack',src.id,it.g,C.length],`${sn}: exile a card from your hand? ${C.length?`${C.length} so far. `:''}The first one ends up on top.`,
      [...L.map(h=>card(h).n),'Done'],L.length,null,[...L.map(cardChoice),null]);
    if(k>=L.length)break;
    C.push(L[k]);
  }
  if(!C.length)return;
  const ids=C.map(h=>h.id);
  for(const h of C)move(h,'ex',{force:1});
  const back=ids.map(where).filter(w=>w?.z==='ex').map(w=>w.c);
  for(const top of p.lib.slice(0,ids.length))move(top,'hand',{force:1});
  for(const h of back.reverse())move(h,'top',{force:1});
  log(p.i,`${sn}: ${vai(p)?p.name+' exchanges':'you exchange'} ${ids.length} card${ids.length>1?'s':''} with the top of the library.`,p.i!==HU?'bad':'');
}
// syl (Sylvan Library): draw two more, then two cards drawn this turn cost 4 life each or go back on top
const drawnNow=(p,h)=>h.dwt===G.turns+':'+h.objectId;
function sylvan(f,p,src,it,sn){
  if(rulePick(p,['sylvan',src.id,it.g],`${sn}: draw two additional cards?`,['Draw two cards','No'],p.lib.length>4?0:1))return;
  draw(p,2);
  const picked=[];
  for(let k=0;k<2;k++){
    const L=p.hand.filter(h=>drawnNow(p,h)&&!picked.includes(h)).sort((x,y)=>hv(p,x)-hv(p,y));
    if(!L.length)break;
    picked.push(L[rulePick(p,['sylvanCard',src.id,it.g,k],`${sn}: choose a card drawn this turn (${k+1} of 2)`,L.map(h=>card(h).n),0,null,L.map(cardChoice))]);
  }
  picked.forEach((h,k)=>{
    const able=canPayLife(p,4),keep=p.life>24&&hv(p,h)>3;
    if(able&&rulePick(p,['sylvanPay',src.id,it.g,k],`${sn}: ${card(h).n}`,['Put it on top of the library','Pay 4 life'],keep?1:0)===1)hurt(p,4,sn);
    else move(h,'top',{force:1});
  });
}
// spellScore keeps instants for later; a copy that is free right now is only worth what it does
const copyWorth=(p,i)=>{
  if(K(card(i),'C','S').length)return -1;
  const E=card(i).fx.filter(f=>f.tr==='S'&&f.op!=='?'),mod=E.filter(f=>f.m),s=f=>fxScore(p,f,{x:0,self:i});
  return pure(()=>E.filter(f=>!f.m).reduce((a,f)=>a+s(f),0)+(mod.length?Math.max(...mod.map(s)):0));
};
// cci (Isochron Scepter): cast a copy of the card exiled with ~ without paying its mana cost
function castImprinted(f,p,src,it,sn){
  const me={id:src.id,objectId:src.objectId};
  for(const i of imprinted(me)){
    if(K(card(i),'C','S').length)continue;
    if(rulePick(p,['imprintCopy',src.id,it.g,i.id],`${sn}: cast a copy of ${card(i).n}?`,['Cast the copy','No'],copyWorth(p,i)>0?0:1)===0)castCopy(p,i.k);
  }
}
// ---- choosing a card name (requests 309 and 310) ----
// N:cnm,KIND[,look]: as ~ enters, its controller chooses the name of a card that fits KIND; look: they look at an
// opponent's hand first. The filter word nmd stands for that name in every ability of the permanent (namedView).
// nmc,KIND: choose a name while a spell or ability resolves. cxo(it).nm keeps it for the effects after it, cxo(it).nmh
// counts the cards with that name they found: condition nmt, amount nmt.
const nameFits=(n,kind)=>{const c=typeof n==='string'&&n.length<200&&n!==HIDK?find(n):null;return !!c&&(!kind||costHit(c,kind))};
// the name as printed; the back of a double-faced card has its own one
const printedName=n=>{const c=find(n);return c.back&&norm(c.back.n)===norm(n)?c.back.n:c.n};
const nameKind=k=>k?k.toLowerCase().split('.').join(' ')+' ':'';
// what everybody can see: a list of suggestions must not give a hidden card away
function publicNames(p,kind){
  const L=[];
  for(const q of [...foes(p),p])for(const i of [...q.cmd,...q.bf,...q.gy,...q.ex])if(!i.fdx&&i.vr!=='fd'&&(!i.tk||find(card(i).n)))L.push(card(i).n);
  for(const s of G.stack)if(!s.trig&&s.c.vr!=='fd')L.push(card(s.c).n);
  return [...new Set(L)].filter(n=>nameFits(n,kind)).slice(0,40);
}
// a decision whose answer is a name: one of the options by its number, or any other fitting name as text
function askName(player,key,title,kind,fallback,look=null){
  const f=decisionFrame;
  if(!f||G.sim||player.dead)return fallback;
  const options=publicNames(player,kind),previous=f.tape.answers[f.index],sig=JSON.stringify([player.i,key,options,kind]);
  if(previous?.sig===sig){f.index++;return typeof previous.pick==='string'?printedName(previous.pick):options[previous.pick]}
  if(player.ai)return fallback;
  f.tape.answers.length=f.index;
  f.pending={h:player.i,title,options,names:kind||'',fallback,sig,...(look&&{privateHand:look})};
  throw pendingRule;
}
// Computer players only guess: what they name has to come from what they can see, never from a hidden card.
const NAME_GUESSES=['Cyclonic Rift','Rhystic Study','Smothering Tithe','Swords to Plowshares','Demonic Tutor','Toxic Deluge','Eternal Witness','Beast Within','Blasphemous Act',
  'Dockside Extortionist','Solemn Simulacrum','Sol Ring','Arcane Signet','Command Tower','Reliquary Tower','Forest'];
function guessName(q,kind){
  const id=new Set(q?identityOf(q)??'WUBRG':[...'WUBRG']),seen=new Set(q?[...q.bf,...q.gy,...q.ex].map(i=>card(i).n):[]);
  const L=NAME_GUESSES.filter(n=>nameFits(n,kind)),fit1=n=>[...(find(n).col||'')].every(k=>id.has(k));
  return L.find(n=>fit1(n)&&!seen.has(n))||L[0]||NAMES.find(n=>nameFits(n,kind))||'Sol Ring';
}
// the best name for a permanent: what its own rules do to the cards with that name
function nameWorth(p,c,kind){
  const fx=c.fx.filter(f=>f.flt==='nmd'||f.a.includes('nmd')),mine=new Set(p.bf.concat(p.cmd).map(i=>card(i).n));
  const own=fx.length>0&&fx.every(f=>f.op==='c'&&f.a[1]?.[0]==='-'),stops=fx.some(f=>f.op==='nca'||f.op==='acl'),spells=fx.some(f=>f.op!=='nca'&&f.op!=='acl');
  if(own)return guessName(p,kind);
  let best=null,top=0;
  for(const q of foes(p)){
    for(const i of [...q.cmd,...q.bf]){
      const n=card(i).n;if(mine.has(n)||i.vr==='fd'||!nameFits(n,kind))continue;
      const A=stops?(q.bf.includes(i)?abils(i):card(i).fx.filter(f=>/^[aL]/.test(f.tr))).filter(f=>f.op!=='M'&&f.op!=='at').length:0;
      const v=(A?2+val(i)+Math.min(3,A):0)+(spells&&i.cmd?(q.cmd.includes(i)?6:2)+val(i)*.5:0)+threat(q)*.01;
      if(v>top){top=v;best=n}
    }
  }
  return best||guessName(foes(p)[0],kind);
}
// as ~ enters
function chooseEntryName(p,i,c){
  const f=c.fx.find(f=>f.tr==='N'&&f.op==='cnm');
  if(!f||i.nmd)return;
  const kind=f.a[0]||'';let look=null;
  if(f.a[1]==='look'){
    const Q=foes(p),q=Q[rulePick(p,['nameLook',i.id,i.objectId],`${c.n}: look at whose hand?`,Q.map(q=>q.name),Math.max(0,Q.reduce((b,q,j)=>q.hand.length>Q[b].hand.length?j:b,0)),null,Q.map(q=>({p:q.i})))];
    if(q){look={seat:q.i,names:q.hand.map(h=>card(h).n).sort()};log(p.i,`${c.n}: ${vai(p)?p.name+' looks':'you look'} at the hand of ${nm(q)==='you'?'you':q.name}.`,q.i===HU?'bad':'q')}
  }
  // a computer player that has looked at a hand may name what it saw
  const seen=look&&p.ai?G.players[look.seat].hand.filter(h=>nameFits(card(h).n,kind)&&(!c.fx.some(f=>f.op==='nca'&&f.a[0]==='nmd')||card(h).fx.some(f=>f.tr[0]==='a'&&f.op!=='M'))).sort((x,y)=>val(y)-val(x))[0]:null;
  const best=seen&&!foes(p).some(q=>q.bf.some(x=>card(x).n===nameWorth(p,c,kind)))?card(seen).n:nameWorth(p,c,kind);
  i.nmd=askName(p,['cardName',i.id,i.objectId],`${c.n}: choose a ${nameKind(kind)}card name`,kind,best,look);
  G.an++;
  log(p.i,`${c.n}: ${vai(p)?p.name+' names':'you name'} ${i.nmd}.`,p.i!==HU?'bad':'');
}
// the abilities of a permanent with its chosen name put in
const NMV=new WeakMap(),NMD=/(^|[./])nmd(?=$|[./])/g;
function namedView(c,n){
  let M=NMV.get(c);if(!M)NMV.set(c,M=new Map());
  if(!M.has(n)){
    const w='nm_'+encodeURIComponent(n).replaceAll('.','%2E'),put1=x=>typeof x==='string'?x.replace(NMD,(_,s)=>s+w):x;
    M.set(n,c.fx.some(f=>f.flt?.includes('nmd')||f.a.some(x=>typeof x==='string'&&x.includes('nmd')))?{...c,fx:c.fx.map(f=>({...f,...(f.flt&&{flt:put1(f.flt)}),a:f.a.map(put1)}))}:c);
  }
  return M.get(n);
}
const hasName=(i,X)=>!!X.nm&&card(i).n===X.nm;
/* the effects after "choose a card name":
   nmc,KIND        choose the name
   xnn,WHO,N,MOD   search WHO's graveyard, hand and library for up to N (empty: all) cards with that name and exile them;
                   d: that player draws a card for each one from the hand, z: creates a 2/2 Zombie for each instead
   dnn,WHO,N       WHO reveals their hand and discards N (empty: all) cards with that name; N = 0: they only reveal it
   nrv,L           reveal the top card of your library;  nrv,R: a card at random from your hand
   nrv,T,N         target player reveals N cards at random from their hand and discards those with that name
   nrv,M           look for the name among the cards milled this way
   cns,N,l         exile the top N cards, then reveal until a card has the name: it goes to your hand, the others into exile;
                   l: lose 1 life for each card exiled
   tnn,N,REST      reveal the top N cards, those with the name go to your hand, the rest to REST (gy or ex)
   tnv,WHO         WHO reveals cards until one has the name; it goes on top, the others to the graveyard. Without one: shuffle */
function nameEffect(f,p,src,it,sn,X,N){
  const a=f.a,who=()=>whoP(a[0],p,f,it).filter(q=>q&&!q.dead),you=q=>nm(q)==='you';
  if(f.op==='nmc'){
    const kind=a[0]||'',rest=card(src).fx,q=foes(p)[0];
    const own=rest.some(g=>['cns','tnn'].includes(g.op)||g.op==='nrv'&&/[LR]/.test(g.a[0]));
    // the own library or hand: something that is still in it, which the player knows from the deck list
    const pool=own?(rest.some(g=>g.op==='nrv'&&g.a[0]==='R')?p.hand:[...p.lib,...p.hand]).filter(i=>nameFits(card(i).n,kind)):[];
    const count={};for(const i of pool)count[card(i).n]=(count[card(i).n]||0)+1;
    const mostly=Object.keys(count).sort((x,y)=>count[y]-count[x]||(x<y?-1:1))[0];
    X.nm=askName(p,['cardName',src.id,it.g,f.ax??0],`${sn}: choose a ${nameKind(kind)}card name`,kind,mostly||guessName(q,kind));
    X.nmh=0;
    log(p.i,`${sn}: ${vai(p)?p.name+' names':'you name'} ${X.nm}.`,p.i!==HU?'bad':'');
    return;
  }
  if(!X.nm)return;
  const reveal=(q,L)=>log(q.i,`${sn}: ${you(q)?'you reveal':q.name+' reveals'} ${L.length?group(L.map(i=>card(i).n)):'nothing'}.`,'q');
  if(f.op==='xnn'){
    for(const q of who()){
      const V=startSearch(p,sn),max=a[1]?N(a[1]):Infinity;
      const L=(V?['gy','hand','lib']:['gy','hand']).flatMap(z=>(z==='lib'?V.lookIn(q):q[z]).filter(i=>hasName(i,X))).slice(0,max),hand=L.filter(i=>q.hand.includes(i)).length;
      X.nmh=L.length;
      together(()=>{for(const i of L)move(i,'ex',{force:1})});
      shuffle(q.lib);
      log(p.i,`${sn}: ${L.length} ${X.nm} exiled from ${you(q)?'your':q.name+'’s'} graveyard, hand and library.`,q.i===HU&&p.i!==HU?'bad':'q');
      if(hand&&a[2]==='d')draw(q,hand);
      if(hand&&a[2]==='z')apply(parseFx(`S:O,${hand},{Zombie~2/2~B,Y`),q,src,undefined,{g:G.nid++});
    }
  }else if(f.op==='dnn'){
    for(const q of who()){
      reveal(q,q.hand);
      const L=q.hand.filter(i=>hasName(i,X));X.nmh=L.length;
      if(!discardBanned(q))for(const h of L.slice(0,a[1]?+a[1]:Infinity)){recordDiscard(X,h);log(p.i,`${sn}: ${card(h).n} is discarded.`,q.i===HU?'bad':'q');move(h,'gy')}
    }
  }else if(f.op==='nrv'){
    if(a[0]==='M')X.nmh=(X.ml||[]).map(id=>where(id)).filter(w=>w&&hasName(w.c,X)).length;
    else if(a[0]==='L'){const i=p.lib[0];X.nmh=0;if(i){reveal(p,[i]);X.nmh=+hasName(i,X)}}
    else for(const q of a[0]==='R'?[p]:who()){
      const L=[...q.hand],R=[];
      for(let k=a[0]==='R'?1:N(a[1]);k-->0&&L.length;)R.push(...L.splice(L.indexOf(pick(L)),1));
      reveal(q,R);
      const H1=R.filter(i=>hasName(i,X));X.nmh=H1.length;
      if(a[0]!=='R'&&!discardBanned(q))for(const h of H1){recordDiscard(X,h);log(p.i,`${sn}: ${card(h).n} is discarded.`,q.i===HU?'bad':'q');move(h,'gy')}
    }
  }else if(f.op==='cns'){
    const first=p.lib.slice(0,N(a[0])||0);
    for(const i of first)move(i,'ex',{force:1});
    const at=p.lib.findIndex(i=>hasName(i,X)),L=at<0?[...p.lib]:p.lib.slice(0,at),hit=at<0?null:p.lib[at];
    X.nmh=hit?1:0;
    log(p.i,`${sn}: ${hit?X.nm+' goes to '+(vai(p)?p.name+'’s':'your')+' hand':X.nm+' isn’t found'}, ${first.length+L.length} cards are exiled.`,p.i!==HU?'bad':'');
    for(const i of L)move(i,'ex',{force:1});
    if(hit)move(hit,'hand',{force:1});
    if(a[1]==='l'&&L.length+first.length)hurt(p,L.length+first.length,sn);
  }else if(f.op==='tnn'){
    const L=p.lib.slice(0,N(a[0])||0),H1=L.filter(i=>hasName(i,X));
    reveal(p,L);X.nmh=H1.length;
    for(const i of L)move(i,H1.includes(i)?'hand':a[1]||'gy',{force:1});
  }else if(f.op==='tnv'){
    for(const q of who()){
      const at=q.lib.findIndex(i=>hasName(i,X)),L=q.lib.slice(0,at<0?q.lib.length:at);
      X.nmh=at<0?0:1;
      log(q.i,`${sn}: ${at<0?X.nm+' isn’t in the library of '+(you(q)?'you':q.name):L.length+' cards go to '+(you(q)?'your':q.name+'’s')+' graveyard, '+X.nm+' stays on top'}.`,q.i===HU?'bad':'q');
      if(at<0)shuffle(q.lib);else for(const i of L)move(i,'gy',{force:1});
    }
  }
}
// ---------- What holds for a player's spells and permanents this turn ----------
// p.uct = [{t: turn, f: FILTER, n: 1 for "the next spell"}]
function nextUncounterable(p,it){
  p.uct=p.uct.filter(e=>e.t===G.turns);
  const e=p.uct.filter(e=>e.n&&fit(it.c,e.f,p));
  if(e.length){it.nc=1;p.uct=p.uct.filter(x=>!e.includes(x))}
  if(!p.uct.length)delete p.uct;
}
function playerTurnEffect(f,p,src,it,sn){
  const a=f.a;
  switch(f.op){
    // uct,FILTER[,n]: spells you control that fit (n: only the next one you cast) can't be countered this turn
    case'uct':
      (p.uct??=[]).push({t:G.turns,f:a[0]||'',...(a[1]==='n'&&{n:1})});
      log(p.i,`${sn}: ${a[1]==='n'?'the next':'any'} ${a[0]?a[0].replace(/\//g,' or ')+' ':''}spell of ${vai(p)?p.name:'yours'} can’t be countered this turn.`,'q');
      break;
    // hxc,FILTER: you and permanents you control gain hexproof from sources that fit until end of turn
    case'hxc':
      (p.pst??=[]).push({f:'c',c:a[0],t:G.turns});
      for(const i of p.bf)(i.gx??=[]).push('N:hxf,'+a[0]+',h');
      log(p.i,`${sn}: ${vai(p)?p.name+' and that player’s':'you and your'} permanents gain hexproof from ${a[0].toLowerCase().replace(/\//g,' and ')} this turn.`,'q');
      break;
    // xlb,WHO: exile the whole library; hlb,WHO: shuffle the hand into the library
    case'xlb':
      for(const q of whoP(a[0],p,f,it)){
        const n=q.lib.length;
        for(const i of [...q.lib])move(i,'ex',{force:1});
        log(p.i,`${sn}: ${vai(q)?q.name+' exiles':'you exile'} the whole library (${n} cards).`,q.i===HU?'bad':'q');
      }
      break;
    case'hlb':
      for(const q of whoP(a[0],p,f,it)){
        for(const i of [...q.hand])move(i,'lib',{force:1});
        shuffle(q.lib);
        log(p.i,`${sn}: ${vai(q)?q.name+' shuffles':'you shuffle'} the hand into the library.`,q.i===HU?'bad':'q');
      }
      break;
    // rgn,FILTER: whoever lost permanents to this effect searches for that many basic lands and puts them onto the battlefield tapped
    case'rgn':{
      const lost=cxo(it).gone||[];
      for(const q of G.players){
        const n=lost.filter(k=>k===q.i).length;
        if(n&&!q.dead)apply({tr:f.tr,op:'R',a:[String(n),'b',a[0]||''],m:0},q,{...src,c:q.i},undefined,{...it,p:q.i});
      }
      break;
    }
  }
}
// N:sfl: "If you cast it any time a sorcery couldn't have been cast, … sacrifices it at the beginning of the next
// cleanup step" (Necromancy). The spell and then the permanent carry the mark sfl.
function cleanupSacrifices(){
  const L=all().filter(i=>i.sfl);
  if(L.length)together(()=>{for(const i of L)if(byId(i.id)===i){delete i.sfl;log(i.c,`${card(i).n} is sacrificed at the cleanup step.`,'q');sacr(i)}});
}
// ---------- Phasing (CR 702.26) ----------
// p.ph: the phased-out permanents p controlled. They are treated as though they didn't exist, so no rule looks there:
// byId and where don't find them, targets become illegal, and nothing leaves or enters the battlefield. The object stays
// the same (id, objectId, counters, attachments). i.phb: the permanent it phased out with (an Aura or Equipment on it).
const phasedOut=()=>G.players.flatMap(p=>p.ph||[]);
function phaseOut(L){
  const direct=new Set(L.filter(i=>byId(i.id)===i)),out=new Map();
  // attached to something that phases out too: it goes, and comes back, with that permanent
  const add=(i,host)=>{if(out.has(i))return;out.set(i,host);for(const s of all())if(s.at===i.id&&s!==i)add(s,i.id)};
  const carried=i=>{const seen=new Set([i]);for(let h=byId(i.at);h&&!seen.has(h);h=byId(h.at)){if(direct.has(h))return true;seen.add(h)}return false};
  for(const i of direct)if(!carried(i))add(i,null);
  for(const [i,host] of out){
    const p=G.players[i.c],k=p.bf.indexOf(i);
    if(k<0)continue;
    p.bf.splice(k,1);
    if(host==null)delete i.phb;else i.phb=host;
    if(G.cb){
      G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);
      for(const b in G.cb.bl)G.cb.bl[b]=G.cb.bl[b].filter(id=>id!==i.id);
    }
    (p.ph??=[]).push(i);
  }
  if(out.size)refreshLayers();
  return [...out.keys()];
}
// Before a player untaps: what phased out directly under their control phases in, and their permanents with phasing phase out.
function phasingStep(p){
  const back=(p.ph||[]).filter(i=>i.phb==null),away=p.bf.filter(i=>card(i).fx.some(f=>f.tr==='N'&&f.op==='phs'));
  const names=L=>group(L.map(i=>i.vr==='fd'?'a face-down creature':card(i).n));
  if(away.length)log(p.i,`${names(away)} ${away.length===1?'phases':'phase'} out.`,'q');
  phaseOut(away);
  const enters=i=>{
    const q=G.players.find(q=>q.ph?.includes(i));
    if(!q)return;
    q.ph.splice(q.ph.indexOf(i),1);
    delete i.phb;
    G.players[i.c].bf.push(i);
    for(const s of phasedOut())if(s.phb===i.id)enters(s);
  };
  for(const i of back)enters(i);
  if(back.length){refreshLayers();log(p.i,`${names(back)} ${back.length===1?'phases':'phase'} in.`,'q')}
}
// A player leaves the game: their cards go, and what they controlled of others comes back under its owner's control (CR 702.26n).
function phasedLeave(p){
  for(const q of G.players)if(q.ph)q.ph=q.ph.filter(i=>i.o!==p.i);
  const rest=p.ph||[];p.ph=[];
  for(const i of rest){
    const q=G.players[i.o];
    if(q.dead)continue;
    delete i.controlBase;delete i.controlEffects;
    i.c=q.i;i.sick=1;(q.ph??=[]).push(i);
  }
  const L=phasedOut();
  for(const i of L)if(i.phb!=null&&!L.some(h=>h.id===i.phb))delete i.phb;
}
// Layer 2. Keep the underlying controller and the still-live grants separate.
// Commit only the final controller, never a transient battlefield traversal order.
function transferControl(i,seat){
  const q=G.players[seat];
  if(!q||q.dead||i.c===seat)return;
  const from=G.players[i.c],at=from.bf.indexOf(i);
  if(at<0)return;
  from.bf.splice(at,1);
  delete i.ring;
  if(i.prepared!=null){
    const w=where(i.prepared);
    if(w?.z==='ex'){w.p.ex.splice(w.i,1);w.c.c=w.c.o=seat;q.ex.push(w.c)}
  }
  i.c=seat;i.sick=1;q.bf.push(i);
  if(G.cb){
    G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);
    for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(id=>id!==i.id);
  }
  log(seat,`${vai(q)?q.name+' takes':'You take'} ${card(i).n}.`,from.i===HU?'bad':'');
}
// An effect until end of turn, or until the end of its controller's next turn, is over in this cleanup step
const controlEnds=e=>!!e.untilCleanup||e.nextTurn!=null&&G.active===e.seat&&G.turns>e.nextTurn;
function gainControl(i,seat,mode,src,session){
  const e={seat,stamp:nextLayerStamp()};
  if(mode==='e'||mode==='u')e.untilCleanup=true;
  if(mode?.startsWith('cn:')){e.k=mode.slice(3);if(!cnt(i,e.k))put(i,e.k,1);if(!cnt(i,e.k))return} // with a counter, for as long as it has one
  if(mode==='N')e.nextTurn=G.turns; // until the end of your next turn
  if(mode==='c'||mode==='b'||session){
    const s=byId(src?.id);
    if(!s||src.objectId!=null&&s.objectId!==src.objectId)return;
    e.s=s.id;e.objectId=s.objectId;e.requireControl=mode!=='b';
    if(session)e.n=session.n;
    if(e.requireControl&&s.c!==seat)return;
  }
  i.controlBase??=i.c;
  (i.controlEffects??=[]).push(e);
  transferControl(i,seat);
}
// gcm,WHO,FILTER,MODE: you gain control of every permanent that fits (request 189).
// WHO: A everyone's, O your opponents', T a target player's, X that player's, Y your own cards.
// MODE: e until end of turn, untapped and with haste (your own that fit as well), u until end of turn, h untapped as well;
// x you and the target player swap those permanents until end of turn, all untapped and with haste.
function massControl(f,p,src,X,it,sn){
  const [who='A',flt='',mode='']=f.a,swap=mode==='x',own=who==='Y';
  const S=own||who==='A'?alive():whoP(who,p,f,it).filter(q=>q&&!q.dead);
  if(!S.length)return;
  const fits=i=>(!flt||fit(i,flt,p))&&(!own||i.o===p.i);
  const theirs=S.flatMap(q=>q.bf.filter(fits)),mine=swap?p.bf.filter(fits):[];
  if(mode==='e'||mode==='h'||swap)for(const i of[...theirs,...mine])if(i.tap)unt(i);
  const until=mode==='e'||swap?'e':mode;
  let k=0;
  for(const i of theirs)if(i.c!==p.i){gainControl(i,p.i,until==='h'?'':until,src);k++}
  for(const i of mine)gainControl(i,S[0].i,'e',src);
  if(mode==='e'||swap)for(const i of[...theirs,...mine])grantUntilCleanup(i,'H');
  log(p.i,`${sn}: ${vai(p)?p.name+' gains':'you gain'} control of ${k} permanent${k===1?'':'s'}${until==='e'||until==='u'?' until end of turn':''}.`,p.i!==HU?'bad':'good');
}
// own,FILTER: each player gains control of the permanents they own that fit
function returnToOwners(f,p,src){
  const L=all().filter(i=>i.c!==i.o&&G.players[i.o]&&!G.players[i.o].dead&&(!f.a[0]||fit(i,f.a[0],p)));
  for(const i of L)gainControl(i,i.o,'',src);
}
// dnt,WHAT,WHO,FILTER,UNTIL: another player gains control of a permanent.
// WHAT: S this card, J the permanent of the event, T a target permanent you control that fits.
// WHO: T a target player, X that player, o an opponent you choose, V the player chosen by ply just before.
function giveAway(f,p,t,src,X,it,sn){
  const [what,who,flt='',until='']=f.a,s=byId(src.id);
  const i=what==='S'?(s&&(src.objectId==null||s.objectId===src.objectId)?s:null):what==='J'?byId(it?.subj?.id):t;
  if(!i||what==='T'&&(i.c!==p.i||flt&&!fit(i,flt,p)))return;
  const q=who==='T'?G.players[f.tf]:who==='V'?G.players[X.tp]:who==='o'?chooseFoe(p,src,it,sn,'gains control of '+card(i).n):whoP(who,p,f,it)[0];
  if(!q||q.dead)return;
  X.tg=info(i);
  gainControl(i,q.i,until,src);
}
// swc,FIRST,SECOND,SIDES,RELATION,FLAGS: exchange control of two permanents (request 259, CR 701.12). FIRST is S for this
// card (then only SECOND is a target) or a filter; SIDES says whose they are: two letters of Y yours, O an opponent's,
// A anyone's, N neither owned nor controlled by you. RELATION: t they share a card type, p a permanent type, a an artifact
// or creature type; d different players control them; m the second one's mana value isn't higher, w its power isn't.
// FLAGS: x up to one target, and this card is sacrificed when nothing was exchanged.
const SHARED={t:['Artifact','Battle','Creature','Enchantment','Kindred','Land','Planeswalker'],p:['Artifact','Battle','Creature','Enchantment','Land','Planeswalker'],a:['Artifact','Creature']};
function swapFits(p,f,i,k){
  const side=(f.a[2]||'AA')[k],flt=f.a[k];
  return (side==='A'||(side==='Y')===(i.c===p.i))&&(side!=='N'||i.o!==p.i)&&(!flt||fit(i,flt,p));
}
// "another": this card itself doesn't fit
const swapFor=(f,id)=>id==null?f:{...f,a:f.a.map((x,k)=>k<2&&x?sourceFilter(x,id):x)};
function swapPair(p,f,x,y){ // may x be the first and y the second?
  if(!x||!y||x.id===y.id||!swapFits(p,f,x,0)||!swapFits(p,f,y,1))return false;
  const rel=f.a[3]||'',T=SHARED[rel];
  if(T)return T.some(t=>costHit(card(x),t,p,x)&&costHit(card(y),t,p,y));
  return rel==='d'?x.c!==y.c:rel==='m'?card(y).cmc<=card(x).cmc:rel==='w'?pow(y)<=pow(x):true;
}
const swapOrder=(p,f,[x,y])=>swapPair(p,f,x,y)?[x,y]:swapPair(p,f,y,x)?[y,x]:null;
// what an exchange is worth to a computer player, with the permanents it would choose
function swapAim(p,f0,it){
  const f=swapFor(f0,it?.id);
  const self=it?.id!=null?byId(it.id):null,free=i=>!prot(i,it)&&(i.c===p.i||!has(i,'X')),best={v:0,ids:[]};
  const theirs=all().filter(i=>i.c!==p.i&&free(i)).map(i=>[val(i),i]).sort((a,b)=>b[0]-a[0]);
  if(f.a[0]==='S'){
    if(!self)return best;
    const y=theirs.find(([,i])=>swapFits(p,f,i,1));
    if(!y||self.c!==p.i)return best;
    const v=y[0]-(f.a[4]==='x'?0:val(self));
    return v>0?{v,ids:[y[1].id]}:best;
  }
  const mine=p.bf.filter(free).map(i=>[val(i),i]).sort((a,b)=>a[0]-b[0]).slice(0,12);
  for(const [vy,y] of theirs.slice(0,12))for(const [vx,x] of mine){
    if(vy-vx<=best.v)break;
    const L=swapOrder(p,f,[x,y]);
    if(L){best.v=vy-vx;best.ids=L.map(i=>i.id)}
  }
  return best;
}
function exchangeControl(f0,p,t,src,it,sn){
  const f=swapFor(f0,src.id);
  const s=byId(src.id),self=s&&(src.objectId==null||s.objectId===src.objectId)?s:null;
  let L=null;
  if(f.a[0]==='S'){const y=t||(f.tgs?byId(f.tgs[0]):null);if(self&&y&&y!==self&&swapFits(p,f,y,1))L=[self,y]}
  else if(f.tgs?.length===2)L=swapOrder(p,f,f.tgs.map(byId));
  // a target that became illegal in the meantime (hexproof, protection): no exchange (CR 608.2b, 701.12)
  if(L?.some(i=>i!==self&&(i.c!==p.i&&has(i,'X')||prot(i,{...it,id:src.id,c:it?.c??src}))))L=null;
  const [x,y]=L||[];
  if(x&&x.c!==y.c&&!G.players[x.c].dead&&!G.players[y.c].dead){
    const [a,b]=[x.c,y.c];
    gainControl(x,b,'',src);gainControl(y,a,'',src);
    log(p.i,`${sn}: ${card(x).n} and ${card(y).n} change sides.`,'q');
    return true;
  }
  log(p.i,`${sn}: nothing is exchanged.`,'q');
  if(f.a[4]==='x'&&self&&self.c===p.i)sacr(self);
  return false;
}
// how much a computer player gains or loses by it
function massControlGain(p,f,it){
  const [who='A',flt='',mode='']=f.a,V=(L,k)=>L.reduce((s,i)=>s+val(i)*k(i),0),fits=i=>(!flt||fit(i,flt,p))&&(who!=='Y'||i.o===p.i);
  const q=who==='T'?G.players[f.tf]??topT(p):null,L=(who==='A'||who==='Y'?foes(p):who==='T'?[q]:whoP(who,p,f,it)).filter(Boolean).flatMap(q=>q.bf.filter(fits));
  if(mode==='x')return G.active===p.i&&['precombatMain','beginCombat'].includes(G.step)?V(L,i=>card(i).cr?.5:0)-V(p.bf.filter(fits),i=>.3):-1;
  if(mode==='e'||mode==='u')return G.active===p.i&&G.declaredTurn!==G.turns?V(L,i=>card(i).cr?.5:.05):-1;
  return V(L,()=>1);
}
function ctlSync(cleaning=false){
  const board=all(),targets=new Set(),auras=new Map();
  for(const s of board){
    if(s.wtn!=null&&!s.tap)delete s.wtn;
    if(s.controlBase!=null)targets.add(s);
    if(s.at==null||!card(s).fx.some(f=>f.op==='cta'))continue;
    const i=byId(s.at);
    if(!i)continue;
    targets.add(i);i.controlBase??=i.c;
    if(!auras.has(i)||(auras.get(i).layerStamp||0)<(s.layerStamp||0))auras.set(i,s);
  }
  if(!targets.size)return;
  // Removing a duration can end other "for as long as you control" grants.
  // Each repeat removes at least one grant.
  for(;;){
    const chosen=new Map(),resolved=new Map();
    for(const i of targets){
      const aura=auras.get(i);
      if(i.controlEffects)i.controlEffects=i.controlEffects.filter(e=>{
        if(G.players[e.seat]?.dead||cleaning&&controlEnds(e))return false;
        if(e.k&&!cnt(i,e.k))return false;
        if(e.s==null)return true;
        const x=byId(e.s);
        return x&&x.objectId===e.objectId&&(e.n==null||wtOn(e));
      });
      const e=i.controlEffects?.at(-1);
      if(aura&&(!e||(aura.layerStamp||0)>e.stamp))chosen.set(i,aura);
      else resolved.set(i,e?.seat??i.controlBase);
    }
    // A control Aura reads its own effective controller. Break a cycle
    // by applying its earliest grant first, then propagate that result.
    for(const i of targets){
      const path=[];let x=i;
      while(chosen.has(x)&&!resolved.has(x)){
        const n=path.indexOf(x);
        if(n>=0){
          const first=path.slice(n).reduce((a,b)=>chosen.get(a).layerStamp<=chosen.get(b).layerStamp?a:b);
          const src=chosen.get(first);
          resolved.set(first,src.controlEffects?.at(-1)?.seat??src.controlBase);
          x=first;break;
        }
        path.push(x);x=chosen.get(x);
      }
      const seat=resolved.get(x)??x.c;
      for(const y of path)resolved.set(y,seat);
    }
    let removed=false;
    for(const i of targets)if(i.controlEffects?.length){
      i.controlEffects=i.controlEffects.filter(e=>{
        if(!e.requireControl)return true;
        const s=byId(e.s);
        if((resolved.get(s)??s?.c)===e.seat)return true;
        removed=true;return false;
      });
    }
    if(removed)continue;
    for(const i of targets){
      const seat=resolved.get(i);
      transferControl(i,seat);
      if(!i.controlEffects?.length&&!auras.has(i)){
        delete i.controlEffects;delete i.controlBase;
      }
    }
    break;
  }
}
// eqa,WHAT,ONTO,N,FLAGS: attach something to a creature through an effect (request 260, CR 701.3). WHAT: S this card, J the
// permanent the trigger is about, or a filter for target Equipment and Auras. ONTO: S this card, J the creature the trigger
// is about, E the creature this card is attached to, Z the creature named or returned before, or a filter for the target. N: how many of WHAT, * any number.
// FLAGS: o "up to one", n nothing is targeted (the choice is made while it resolves).
const FIXED=/^[SJEZ]$/;
function attachEnd(f,k,it){ // the permanent a fixed end of the effect means, or null when it isn't there anymore
  const w=f.a[k],me=it?.id!=null?byId(it.id):null;
  const same=x=>{const i=byId(x?.id);return i&&(x.objectId==null||(i.objectId??0)===x.objectId)?i:null};
  return w==='S'?me:w==='E'?(me?.at!=null?byId(me.at)||null:null):w==='J'?(it?.subj?same(it.subj):me):w==='Z'?same(cxo(it).tg):null;
}
const attachFits=(p,f,i,k,it)=>fit(i,dynF(f.a[k],p,it),p)&&(!k||card(i).cr);
// may this permanent be chosen for one end of the effect? The other end, if it is fixed, has to go with it.
function attachPick(p,f,i,it){
  const [W,H]=[0,1].map(k=>FIXED.test(f.a[k])),w=W&&attachEnd(f,0,it),h=H&&attachEnd(f,1,it);
  if(W&&!w||H&&!h||!(f.a[3]||'').includes('n')&&(prot(i,it)||i.c!==p.i&&has(i,'X')))return false;
  const gear=!W&&i!==h&&attachFits(p,f,i,0,it)&&(!h||i.at!==h.id&&canHold(h,i)),host=!H&&i!==w&&attachFits(p,f,i,1,it)&&(!w||w.at!==i.id&&canHold(i,w));
  return gear||host;
}
// the chosen permanents, split into what is attached and what it is attached to; null when they don't go together
function attachSplit(p,f,L,it){
  const W=FIXED.test(f.a[0]),H=FIXED.test(f.a[1]),w=W&&attachEnd(f,0,it),h=H&&attachEnd(f,1,it),max=f.a[2]==='*'?99:+(f.a[2]||1);
  if(W&&!w||H&&!h)return null;
  if(W&&H)return{gear:[w],host:h};
  const ok=(gear,host)=>host&&gear.length>0&&gear.length<=max&&!gear.includes(host)&&(H||attachFits(p,f,host,1,it))&&gear.every(i=>(W||attachFits(p,f,i,0,it))&&canHold(host,i))?{gear,host}:null;
  if(W)return L.length===1?ok([w],L[0]):null;
  if(H)return ok(L,h);
  const tries=f.eh!=null?L.filter(i=>i.id===f.eh):L;
  for(const x of tries){const r=ok(L.filter(i=>i!==x),x);if(r)return r}
  return null;
}
// what a computer player would attach, and what that is worth to it
function attachAim(p,f,it){
  const none={v:0,ids:[]},W=FIXED.test(f.a[0]),H=FIXED.test(f.a[1]),w=W&&attachEnd(f,0,it),h=H&&attachEnd(f,1,it);
  if(W&&!w||H&&!h)return none;
  const targeted=!(f.a[3]||'').includes('n'),free=i=>!targeted||!prot(i,it)&&(i.c===p.i||!has(i,'X'));
  const bad=i=>card(i).aura&&hostile(card(i)),max=f.a[2]==='*'?99:+(f.a[2]||1);
  const gears=W?[w]:p.bf.filter(i=>free(i)&&attachFits(p,f,i,0,it)&&!bad(i));
  if(!gears.length)return none;
  const worth=(i,g)=>i&&card(i).cr?(val(i)+(has(i,'F')?1:0)+(G.active===p.i&&i.c===p.i&&(i.sick||i.tap)?-1.5:0))*((i.c===p.i)===!bad(g)?1:-1):0;
  const hosts=H?[h]:all().filter(i=>card(i).cr&&free(i)&&attachFits(p,f,i,1,it)).sort((a,b)=>val(b)-val(a)).slice(0,24);
  let best=none;
  for(const x of hosts){
    const L=gears.filter(g=>g!==x&&g.at!==x.id&&canHold(x,g)).map(g=>({g,v:worth(x,g)-worth(g.at!=null&&byId(g.at),g)-.5})).filter(y=>y.v>0).sort((a,b)=>b.v-a.v).slice(0,max);
    const v=L.reduce((s,y)=>s+y.v,0);
    if(v>best.v)best={v,ids:[...W?[]:L.map(y=>y.g.id),...H?[]:[x.id]],eh:H?null:x.id};
  }
  return best;
}
function attachByEffect(f,p,t,X,it0,src,sn){
  const s=byId(src.id),it={...it0,id:s&&(src.objectId==null||s.objectId===src.objectId)?s.id:-1};
  const targeted=!(f.a[3]||'').includes('n');
  // hexproof or protection gained in the meantime: that target is illegal, the rest still happens (CR 608.2b)
  const legal=i=>!targeted||!(prot(i,{...it,id:src.id,c:it.c??src})||i.c!==p.i&&has(i,'X'));
  const L=(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&legal(i)),r=attachSplit(p,f,L,it);
  if(!r){log(p.i,`${sn}: nothing is attached.`,'q');return}
  for(const g of r.gear)if(g.at!==r.host.id)attach(g,r.host);
  X.tg=info(r.host);
}
// What a permanent is attached to, seen from the Aura or Equipment, and the other way round (requests 456-463).

// `$$` in an ability that an Aura or Equipment gives (N:ga, N:gt) is that Aura or Equipment itself. It is replaced by its
// id and object id as the ability is handed out, so the ability still knows the right object when it resolves.
const wornRef=s=>s.id+'_'+(s.objectId??0);
const withGiver=(rule,s)=>rule.includes('$$')?rule.split('$$').join(wornRef(s)):rule;
function wornBy(ref){
  const [id,o]=String(ref).split('_').map(Number),i=byId(id);
  return i&&(i.objectId??0)===o?i:null;
}
// the permanent ~ is attached to
const hostOf=s=>{const me=s?.id!=null?byId(s.id)||s:s;return me?.at!=null?byId(me.at)||null:null};

// Costs &W!MODE!WHAT: s sacrifice, x exile, u unattach, t tap the permanent WHAT ($$, S for the source of the ability or H for what that is attached to).
const wornCostItem=(x,self)=>{const me=byId(self?.id??self);return x.worn.ref==='S'?me:x.worn.ref==='H'?me&&hostOf(me):wornBy(x.worn.ref)};
function wornCostOk(p,x,self){
  const i=wornCostItem(x,self),m=x.worn.m;
  if(!i||x.worn.ref==='H'&&m==='s'&&sacrificeBanned(p))return false;
  if(m==='u')return i.at!=null;
  return i.c===p.i&&(m!=='t'||!i.tap)&&(m!=='s'||!unsacrificed(i));
}
const wornCostWorth=(x,self)=>{const i=wornCostItem(x,self);return !i?0:x.worn.m==='t'?.1:x.worn.m==='u'?.6:val(i)*.6};
// &W!MODE!$$!b: that permanent, not the creature, is the source of what the ability does ("~ deals 2 damage to any target")
const abilitySource=(i,a)=>({...(a.ex?.worn?.by&&wornBy(a.ex.worn.ref)||i)});
function payWornCost(p,x,self,r){
  const i=wornCostItem(x,self);
  if(!i)return;
  const m=x.worn.m;
  if(m==='u'){comesOff(i);return}
  if(m==='t'){i.tap=1;btEv(p,i);return}
  log(p.i,`${card(i).n} is ${m==='s'?'sacrificed':'exiled'}.`,'q');
  const was=info(i);
  if(m==='s')sacr(i);else move(i,'ex',{force:1});
  r.worn=was;
  if(m==='s')r.sac??=was;
}
// ~ stops being attached without leaving the battlefield
function comesOff(i){
  const h=hostOf(i);
  i.at=null;
  if(h)log(i.c,`${card(i).n} comes off ${card(h).n}.`,'q');
  if(card(i).fx.some(f=>f.op==='moon'||f.op==='lza')&&h)syncAuras(h);
  if(card(i).bea||h?.wear)syncWear();
  unattached(i,h);
}
// xun: "whenever ~ becomes unattached from a permanent", xat: "whenever ~ becomes attached to a creature"
function unattached(i,h){if(h&&card(i).wo)queue(G.players[i.c],i,fl(i,'xun'),{subj:info(h)})}
function nowAttached(i,h){if(card(i).wo&&card(h).cr)queue(G.players[i.c],i,fl(i,'xat'),{subj:info(h)})}
// flag S of N:A: "equipped creature can't be sacrificed"
const unsacrificed=i=>!!G.at&&i.at==null&&atts(i).some(s=>card(s).fx.some(f=>f.op==='A'&&f.tr==='N'&&(f.a[3]||'').includes('S')&&(!f.cnd||cond(f.cnd,G.players[s.c],s))));

// op giv,WHAT($$),DO: h return it to its owner's hand, d destroy it, s its controller sacrifices it, q put one of its own counters on it, r remove one, rd remove one and
// destroy it when none is left
function toGiver(f,p,it,sn){
  const i=wornBy(f.a[0]),k=f.a[1];
  if(!i)return;
  if(k==='h'){log(p.i,`${card(i).n} returns to its owner’s hand.`,'q');move(i,'hand')}
  else if(k==='d')strike(i,'d',p,it,sn);
  else if(k==='s')sacr(i);
  else if(k==='q')put(i,'qc',1);
  else if(k[0]==='r'){if(cnt(i,'qc'))cxo(it).did=1;take(i,'qc',1);if(k==='rd'&&!cnt(i,'qc'))strike(i,'d',p,{},sn)}
}
// op gea,DO,FILTER,TO[,A]: a attach all of them you control (A: all on the battlefield) to TO, u unattach all of them from TO, d destroy all of them attached to TO.
// TO: S this creature, J the creature of the event, Z the creature named or targeted before, X the permanent this card is attached to
function massGear(f,p,src,it,X,sn){
  const [k,flt,to,whose]=f.a,h=to==='S'?byId(src.id):to==='J'?byId(it?.subj?.id):to==='X'?hostOf(src):byId(X.tg?.id);
  if(!h||to==='Z'&&X.tg.objectId!=null&&(h.objectId??0)!==X.tg.objectId)return;
  if(k==='a'){for(const i of(whose==='A'?all():p.bf).filter(i=>i!==h&&i.at!==h.id&&fit(i,flt,p)&&canHold(h,i)))attach(i,h);return}
  const L=atts(h).filter(i=>fit(i,flt,p));
  if(k==='u'){for(const i of L)comesOff(i);sba();return}
  together(()=>{for(const i of L)strike(i,'d',p,it,sn)});
}
// op enx,c,WHO,FLAGS: WHO (Y you, X the player of the event) gains control of the attached permanent until end of turn; u untap it, H haste
function lendHost(f,p,src,it,sn){
  const i=hostOf(src),q=f.a[1]==='X'?G.players[it?.xc??-1]:p,w=f.a[2]||'';
  if(!i||!q||q.dead)return;
  gainControl(i,q.i,'e',src);
  if(i.c!==q.i)return;
  log(p.i,`${sn}: ${nm(q)} ${vai(q)?'gains':'gain'} control of ${card(i).n} until end of turn.`,'q');
  if(w.includes('u')&&i.tap)unt(i);
  if(w.includes('H'))grantUntilCleanup(i,'H');
}
// Amounts: at.AMOUNT is counted for the attached permanent by its controller ("for each card in its controller's hand"),
// at.mv its mana value, at.cols the number of its colors; gv.$$ the own counters of the card that gave the ability, curs the Curses attached to the player ~ enchants.
function wornAmount(s,it){
  if(s.startsWith('gv.')){const i=wornBy(s.slice(3));return i?cnt(i,'qc'):0}
  if(s==='curs'){const me=byId(it?.id)||it;return me?.atp==null?0:all().filter(x=>x.atp===me.atp&&/\bCurse\b/.test(card(x).t)).length}
  const h=hostOf(it);
  if(h&&s==='at.mv')return card(h).cmc||0;
  if(h&&s==='at.cols')return[...new Set(card(h).col||'')].filter(k=>'WUBRG'.includes(k)).length;
  return h?num(s.slice(3),G.players[h.c],h)||0:0;
}
// a battle without defense counters is defeated: a Siege is exiled and its controller casts it transformed for free
function defeat(i){const c=card(i),p=G.players[i.c];log(p.i,`${c.n} is defeated.`);if(!/\bSiege\b/.test(c.t)||!c.back||isTok(i)){move(i,'gy');return}move(i,'ex');const w=where(i.id);if(w?.z!=='ex'||p.dead)return;if(G.sim){move(w.c,'bf',{c:p.i,f:1});return}freeCast(p,w.c,{f:1})} // the AI's look-ahead sees the back face at once
// a battle whose protector is gone gets a new one, or goes to the graveyard
function protChk(){for(const i of all()){const c=card(i);if(!c.bat||i.pr!=null&&G.players[i.pr]&&!G.players[i.pr].dead&&(i.pr!==i.c||!/\bSiege\b/.test(c.t)))continue;const p=G.players[i.c],n=protOf(p,c);if(n===i.c&&/\bSiege\b/.test(c.t)){log(p.i,`${c.n} has no one to protect it and goes to the graveyard.`,'q');move(i,'gy')}else{i.pr=n;log(p.i,`${G.players[n].name} now protects ${c.n}.`,'q')}}}
// CR 704. Check all players from the same state before deciding the winner.
function checkLosses(){
  const losers = [];
  for (const p of alive()) {
    const why = p.life <= 0 ? '0 life' : p.failedDraw ? 'empty library'
      : p.pm?.poison >= 10 ? '10 poison counters'
      : Object.values(p.cd || {}).some(n => n >= 21) ? '21 commander damage' : null;
    if (why) losers.push([p,why]);
    delete p.failedDraw;
  }
  // A continuous prohibition is not progress. A consumed replacement
  // (e.g. a one-shot loss shield) still requires another SBA pass.
  let changed=false;
  for(const [p,why] of losers)if(lose(p,why,true))changed=true;
  if(losers.some(([p])=>p.dead))checkWinners(losers[0][1]);
  return changed;
}
function sba(){
  if(G.cleanupDiscard || G.resolving || G.checking || G.over || G.prompts[0]?.t==='textChoice') return;
  if(G.afterChoices&&!resumeChoices())return;
  if(G.spellEnds){
    finishReadySpells();
    if(G.spellEnds)return;
  }
  if(G.players.some(p=>!p.dead&&!p.ai&&p.tr.some(t=>t.nst || t.f?.tr==='S'))) return;
  if(G.stack.length)crimes();
  G.checking=true;
  try {
    for(let n=0; n<1000; n++){
      const changed = checkLosses();
      if(G.over) return;
      commanderCheckpoint();
      if(!sbaRound() && !changed && !G.commanderArrivals?.length){ stateTriggers(); return; }
      if(G.inCleanup)G.cleanupChanged=true;
    }
    throw new Error('State-based actions did not stabilize');
  } finally { delete G.checking; }
}
// CR 603.8. st?COND: a state trigger ("When ~ has no ice counters on it, …"). It triggers as soon as the state is there and
// not again while the ability waits. The first part's condition is that state. What can't change it (a sacrifice that is
// forbidden) would go on for ever: after five times in a turn it stops.
const stateWaits=i=>G.stack.some(x=>x.trig&&x.c?.id===i.id&&x.fx?.some(f=>f.tr==='st'))||G.players.some(p=>p.tr.some(t=>t.s===i.id&&t.f?.tr==='st'));
function stateTriggers(){
  for(const seat of apnapSeats())for(const i of [...G.players[seat].bf]){
    if(!i.k||!dbk(i.k)?.stg)continue;
    const p=G.players[seat],F=fl(i,'st');
    if(!F.length||!cond(F[0].cnd,p,i,{id:i.id})||stateWaits(i))continue;
    if(i.stn?.t!==G.turns)i.stn={t:G.turns,n:0};
    if(++i.stn.n>5)continue;
    queue(p,i,F);
  }
}
// CR 704.5j. Ask all controllers before moving any of the affected objects.
function legendLosses(){
  // nlr,FILTER,WHO: the "legend rule" doesn't apply to those permanents (yours, or everybody's with A); read only when two share a name
  let free;
  const exempt=i=>(free??=alive().flatMap(q=>stat(q,'nlr').map(({f})=>({q,f})))).some(({q,f})=>(f.a[1]==='A'||i.c===q.i)&&(!f.a[0]||fit(i,f.a[0],q)));
  const removed = new Set();
  for(const seat of apnapSeats()){
    const p=G.players[seat], groups=new Map();
    for(const i of p.bf){
      const c=card(i);
      if(!c.leg || !c.n)continue;
      if(!groups.has(c.n))groups.set(c.n,[]);
      groups.get(c.n).push(i);
    }
    for(const [name,all1] of groups){
      if(all1.length<2)continue;
      const group=all1.filter(i=>!exempt(i));
      if(group.length<2)continue;
      const ids=group.map(i=>i.id), key=seat+'|'+ids.join(',');
      let keep=G.legendKeep?.[key];
      if(!ids.includes(keep)){
        if(!p.ai&&!G.sim){
          if(!G.prompts.some(t=>t.t==='legend'))G.prompts.unshift({t:'legend',h:seat,name,ids,key});
          return null;
        }
        keep=group.reduce((a,b)=>val(a)>=val(b)?a:b).id;
      }
      for(const i of group)if(i.id!==keep)removed.add(i);
    }
  }
  delete G.legendKeep;
  return removed;
}
// Recompute the active transformation from all remaining Auras. Each
// characteristic retains the last setter that actually specified it.
function syncAuras(i){
  const effects=[];
  for(const s of atts(i)){
    const f=card(s).fx.find(f=>f.op==='lza'||f.op==='moon');
    if(f)effects.push({f,stamp:s.layerStamp||0});
  }
  if(!effects.length){
    if(i.vr==='z'||i.vr==='m')i.vr=i.vr0||null;
    delete i.vr0;delete i.vz;delete i.vm;delete i.auraStamp;delete i.auraPT;
    return;
  }
  if(i.vr!=='z'&&i.vr!=='m')i.vr0=i.vr;
  effects.sort((a,b)=>a.stamp-b.stamp);
  const fields=['','','',''];
  delete i.auraPT;
  for(const {f,stamp} of effects){
    i.auraStamp=stamp;
    if(f.op==='moon'){i.vr='m';i.vm=f.a[0]||'';continue}
    i.vr='z';
    for(let n=0;n<3;n++)if(f.a[n])fields[n]=f.a[n];
    fields[3]=f.a[3]||'';
    if(f.a[1]){
      const [p,q]=f.a[1].split('/').map(Number);
      i.auraPT={stamp,p,q};
    }
  }
  i.vz=fields.join(',');
}
function sbaRound(){refreshLayers();monarchReturns();syncLinkedPlay();syncExiledSize();ctlSync();syncWear();pairsEnd();protChk();
  if(G.xq?.length){const L=G.xq;G.xq=[];for(const id of L)xBack(id,'u')}
  {let L=null,AL=null;for(const i of all()){if(i.alk)delete i.alk;const c=i.k?dbk(i.k):null;
      if(i.vr==='m'||i.vr==='z')syncAuras(i);
      if(c?.gd&&i.vr!=='m'&&i.vr!=='z'){const q=G.players[i.c],g=(num('v'+c.gd[0],q,i)||0)<+c.gd[1];if(g!==(i.vr==='g'))i.vr=g?'g':null}
      const l=card(i).aL;if(l)((L??={})[l]??=[]).push(i.c);if(i.at!=null&&card(i).alo)(AL??=[]).push(i)}G.los=L;
    // N:alo,KEYWORDS: the enchanted or equipped creature loses them (Colossus Hammer, request 230)
    if(AL)for(const s of AL){const t=byId(s.at);if(t)for(const k of card(s).alo)(t.alk??={})[k]=Math.max(t.alk[k]??0,s.layerStamp||0)}}
  for(const i of all()){const n=card(i).nos;if(n&&!i.tk){const P=G.players[i.c],A=card(i).nosA;if(!(A?all():P.bf).some(x=>x!==i&&fit(x,n,P))){log(i.c,`${card(i).n} is sacrificed (no ${n} ${A?'on the battlefield':'under your control'}).`,'q');sacr(i)}}}
  {
    let detached=false;
    const legends=legendLosses();
    if(!legends)return false;
    const d=pure(()=>all().filter(i=>{if(legends.has(i))return true;const c=card(i);if(c.cr){const q=tou(i);if(q<=0&&cpW(i))return false;return q<=0||(((i.dmg||0)>=q||i.deathHit)&&!has(i,'I'))}return c.loy!=null&&i.loy<=0||!!c.bat&&!cnt(i,'defense')}));
    for(const i of all())if(i.deathHit)delete i.deathHit;
    for(const s of G.at?all():[])if(s.at!=null&&(!byId(s.at)||(card(s).aura?false:!card(byId(s.at)).cr)||!canHold(byId(s.at),s))){detached=true;if(byId(s.at))log(s.c,`${card(s).n} can no longer be attached to ${card(byId(s.at)).n}.`,'q');s.lat=s.at;{const h=byId(s.at);s.at=null;unattached(s,h)}if(s.vr==='bw'){delete s.vr;log(s.c,`${card(s).n} is no longer attached and becomes a creature again.`,'q')}else if(card(s).aura)move(s,'gy')}
    const sagas=finishedSagas().filter(i=>!d.includes(i));
    for(const i of sagas)if(byId(i.id)){log(i.c,`${card(i).n} is complete and sacrificed.`,'q');sacr(i)}
    if(!d.length)return detached || !!sagas.length || !!G.xq?.length;
    together(()=>{for(const i of d){if(where(i.id)){
      if(legends.has(i)){
        log(i.c,card(i).n+' goes to the graveyard under the legend rule.','q');
        move(i,'gy');continue;
      }
      if(card(i).bat&&!card(i).cr){defeat(i);continue}if(card(i).cr&&tou(i)>0&&umbra(i))continue;if(card(i).cr&&tou(i)>0&&i.rg&&i.nrt!==G.turns){i.rg--;tapAll([i]);i.dmg=0;log(i.c,`${card(i).n} regenerates.`);continue}log(i.c,`${card(i).n} dies.`);move(i,'gy')}}})
    return true;
  }
}
// N:manuf (Academy Manufactor): instead of a Clue, Food or Treasure token, one of each; every further one triples them
const trinkets=['Clue','Food','Treasure'];
// made: true inside Academy Manufactor's own set, 'k' when the rules about other and additional tokens (replacing.js) are done
function token(p,t,n,tap,size,made){
  if(!made&&n>0&&tokenRules(p,'=?+*').length){
    const c=TOK[t],g=tokenPlan(p,t,n,[],c?.cr?(size?size[0]+size[1]:(+c.p||0)+(+c.q||0))+1:1);
    if(g.length>1||!g[0].own)return g.flatMap(x=>token(p,x.t,x.n,tap,x.own?size:undefined,'k'));
  }
  if(made!==true&&TOK[t]&&trinkets.includes(TOK[t].n)&&!TOK[t].cr){
    const makers=p.bf.reduce((k,s)=>k+(card(s).fx.some(f=>f.tr==='N'&&f.op==='manuf')?1:0),0);
    if(makers)return trinkets.flatMap(name=>token(p,TOK[t].n===name?t:TOK.findIndex(x=>x.n===name&&!x.cr),n*3**(Math.min(makers,5)-1),tap,size,true));
  }
  const original=t;
  if(TOK[t]?.cr){const R=p.bf.find(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='trp'));if(R)t=+card(R).fx.find(f=>f.op==='trp').a[0]}
  const r=[];n*=tokenFactor(p,t);
  if(!Number.isFinite(n)||n>4096)throw new Error('Token batch exceeds engine budget');
  const swap=n>0?tokensInstead(p,TOK[t].cr?((size?size[0]:+TOK[t].p||0)+(size?size[1]:+TOK[t].q||0))*.6:.8,TOK[original].n):null;
  for(let k=0;k<n;k++){const i={id:G.nid++,objectId:nextObject(),layerStamp:nextLayerStamp(),...(swap?{tk:1}:{t}),o:p.i,c:p.i,sick:1};if(swap){copyInto(i,swap);if(card(i).loy!=null)i.loy=card(i).loy}else if(size&&t===original){i.bp=size[0];i.bq=size[1];i.prt=1}if(tap||ttO(i,p))i.tap=1;entC(i,p);p.bf.push(i);r.push(i)}
  for(const i of r)recordEntry(p,i);
  if((G.td||0)>=60)throw new Error('Nested token events exceed engine budget');
  G.td=(G.td||0)+1;
  try{for(const i of r){ev('tc',p,i,info(i));arrive(i);queue(p,i,fl(i,'e'),{subj:info(i)})}}
  finally{G.td--}
  return r;
}

// ---------- Evaluation ----------
const FXV={K:2.2,W:4,C:1,D:1.2,O:1.1,L:.8,E:1.6,J:2.5,U:1.8,S:3,N:1.6,R:1,Z:5,G:.8,Q:1,B:2,H:.3,P:.6};
const val=i=>{const c=card(i);if(c.land)return .6+c.fx.length*.2;if((i.t!=null||i.cu)&&!i.ck)return c.cr?pow(i)*.5+.3:.5;
  return c.cmc*.5+(c.cr?pow(i)*.55:c.cmc*.25)+c.fx.filter(f=>'uzcCdnNaLkhHmX'.includes(f.tr[0])).reduce((a,f)=>a+(FXV[f.op]||.4),0)*.7+(c.eq?.6:0)+(i.p1||0)*.3+(i.cmd?1.5:0)+(i.loy||0)*.4+((i.qc||0)+Object.entries(i.ct||{}).reduce((a,[k,n])=>a+(k==='stun'||k==='finality'||k==='defense'?-.6:.6)*n,0))*.3};
const board=p=>pure(()=>p.bf.reduce((a,i)=>a+val(i),0));
function threat(p){return board(p)+Math.max(0,p.life)*.08+p.hand.length*.4+(!p.ai?[-4,0,5][G.opts.lvl]:0)}
const isTop=p=>pure(()=>threat(p)>=Math.max(...alive().map(threat))-.01);
const K=(c,op,tr)=>c.fx.filter(f=>f.op===op&&(tr==null||f.tr===tr));
function worst(p){return [...p.hand].sort((a,b)=>hv(p,a)-hv(p,b))[0]}
function hv(p,i){const c=card(i),l=p.bf.filter(x=>card(x).land).length;if(c.land)return l+p.hand.filter(x=>card(x).land).length>6?0:5-l*.4;return c.cmc<=l+2?c.cmc*.6+c.fx.length+1:1}
function kills(i,m,p,it){
  if(has(i,'X')&&i.c!==p.i)return false;
  if(m==='d')return !has(i,'I');
  if(m[0]==='#')return card(i).loy!=null?(i.loy<=numAI(m.slice(1),p,it)):tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it)&&!has(i,'I');
  if(m[0]==='-')return tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it);
  return true;
}
const srcC=it=>it?.c&&typeof it.c==='object'?card(it.c):it?.k||it?.t!=null?card(it):it?.self?card(it.self):null;
const PCN={W:'White',U:'Blue',B:'Black',R:'Red',G:'Green'};
function pcAI(p,i){const m={W:0,U:0,B:0,R:0,G:0};for(const s of G.stack)if(s.p!==p.i){const c=srcC(s);if(c)for(const x of c.col||'')if(x in m)m[x]+=5}for(const q of foes(p))for(const x of q.bf)if(!card(x).land)for(const y of card(x).col||'')if(y in m)m[y]++;return PCN[Object.keys(m).sort((a,b)=>m[b]-m[a])[0]]} // protection from the color of your choice: the color the opponents use most
// the color a computer player's own cards need most, compared with the lands that already make it
function ownColor(p,colors){
  const need=k=>[...p.cmd,...p.hand,...p.lib].reduce((n,i)=>n+(card(i).c?.pips||[]).filter(x=>x.includes(k)).length,0);
  const have=k=>p.bf.filter(i=>{const m=card(i).mana;return m&&(i.chosenColor?i.chosenColor===k||card(i).fx.some(f=>f.op==='chosenMana'&&f.a[1]===k):m.c.includes(k))}).length;
  const worth=Object.fromEntries(colors.map(k=>[k,need(k)/(1+have(k))]));
  return [...colors].sort((a,b)=>worth[b]-worth[a])[0];
}
// permanents that give protection to a kind of permanents: "Cats you control have protection from Rats" (N:ga,Cat,N:pr2@Rat)
let PGc=null;
const protGivers=()=>{const k=bfKey();if(PGc?.g!==G||PGc.k!==k)PGc={g:G,k,L:all().flatMap(s=>card(s).fx.filter(f=>f.op==='ga'&&f.tr==='N'&&f.a[1].startsWith('N:pr2@')).map(f=>({s,f})))};return PGc.L};
const givenProt=i=>{const L=protGivers();return L.length?L.filter(({s,f})=>(s.c===i.c||f.a[3]==='A')&&!(f.a[2]&&s.id===i.id)&&fit(i,f.a[0],G.players[i.c])).map(({f})=>pfx(sh2(f.a[1]))):L};
// N:xp,noid: protection from each color that isn't in your commander's color identity
const outsideColors=p=>{const C=identityOf(p);return C==null?'nothing':Object.keys(PCN).filter(k=>!C.includes(k)).map(k=>PCN[k]).join('/')||'nothing'};
const protL=i=>[...givenProt(i),...fl(i,'N').filter(f=>f.op==='pr2'&&(f.a[0]!=='chosen'||i.chosenColor)&&(!f.cnd||cond(f.cnd,G.players[i.c],i))).map(f=>f.a[0]==='chosen'?{...f,a:[PCN[i.chosenColor]]}:f),...atts(i).flatMap(s=>card(s).fx.filter(f=>f.op==='xp').map(f=>f.a[0]==='noid'?{...f,a:[outsideColors(G.players[s.c]),...f.a.slice(1)]}:f))];
// Protection makes an Aura or Equipment that has the quality fall off (CR 702.16c-d). xp's second field is the card's own
// exception: "This effect doesn't remove this Aura" (self) or "… doesn't remove Auras" (auras).
const repels=(h,s)=>{
  if(fromChosen(h,s.c))return true;
  const L=protL(h);if(!L.length)return false;
  const c=card(s),own=new Set(card(s).fx.filter(f=>f.op==='xp'&&/^(self|mine)$/.test(f.a[1])));
  // mine: "… doesn't remove Auras and Equipment you control that are already attached to it" (Benevolent Blessing)
  if(s.at===h.id)for(const z of atts(h))if(z.c===s.c)for(const f of card(z).fx)if(f.op==='xp'&&f.a[1]==='mine')own.add(f);
  return L.some(f=>!own.has(f)&&!(f.op==='xp'&&f.a[1]==='auras'&&c.aura)&&costHit(c,f.a[0]));
};
const enchants=c=>c.fx.find(f=>f.op==='K'&&f.tr==='N');
// The Aura's "Enchant …" restriction, seen from the player who controls the Aura. "With another Aura attached" doesn't count the Aura itself.
function mayEnchant(p,s,h){
  const k=enchants(card(s)),flt=k?.a[4],side=k?.a[5];
  if(side&&(h.c===p.i)!==(side==='Y'))return false;
  if(k&&!(k.a[0]==='l'||k.a[0]==='L'?card(h).land:k.a[0]!=='P'&&(flt||card(h).cr)))return false;
  if(!flt)return true;
  if(/\benchanted\b/.test(flt)&&!atts(h).some(x=>x.id!==s.id&&card(x).aura))return false;
  return fit(h,flt,p);
}
const canHold=(h,s,p=G.players[s.c])=>!repels(h,s)&&(!card(s).aura||mayEnchant(p,s,h));
// a computer player's equip ability or Aura spell targets the host, so its own creature with shroud is no host
// "gets -0/-X", "+1/-1", "-2/-0": people may aim it at any creature; what only weakens, a computer player aims at an opponent's
const weakens=a=>/^-/.test(a[0])||a[0]==='0'&&/^-/.test(a[1]||'');
const canEquip=(h,s)=>!has(h,'9')&&canHold(h,s);
// "Equip legendary creature {1}", "Equip Knight {1}": at,leg or at,=FILTER
const equipFits=(f,h,p)=>f.a[0]==='leg'?card(h).leg:f.a[0]?.[0]!=='='||fit(h,f.a[0].slice(1),p);
// 9: shroud. Nobody can target it, its controller neither (X beside it covers the opponents)
const prot=(i,it)=>{if(has(i,'9'))return true;if(i.chp!=null&&it&&fromChosen(i,it.p??(typeof it.c==='number'?it.c:it.c?.c)))return true;const L=protL(i),H=fl(i,'N').filter(f=>f.op==='hxf');if(!L.length&&!H.length)return false;const c=srcC(it);return!!c&&(L.some(f=>costHit(c,f.a[0]))||H.some(f=>hexFrom(i,f,c,it)))};
// N:hxf,FILTER: opponents can't target it with spells that fit or abilities of sources that fit. N:hxf,FILTER,h is the
// keyword "hexproof from" (CR 702.11d), which effects that remove hexproof also remove.
function hexFrom(i,f,c,it){
  const seat=it.p??(typeof it.c==='number'?it.c:it.c?.c);
  if(seat==null||seat===i.c||!costHit(c,f.a[0]))return false;
  return f.a[1]!=='h'||!(G.nohx!=null&&i.c!==G.nohx)&&survivesLoss(i,'X',nextGrant(i));
}
const nextGrant=i=>i.kwStamp?.X||0;
// how dangerous a creature is to p: power that can get through, lifelink, commander damage (only for opponents that think ahead)
function danger(i,p){if(!G.opts.lvl||OLD(p)||!card(i).cr)return 0;const w=Math.max(0,pow(i))*(has(i,'2')?2:1);let v=w*(pure(()=>evas(i,p))?.35:.15);if(has(i,'L'))v+=w*.1;if(i.cmd)v+=((p.cd?.[i.id]||0)+w>=21?6:(p.cd?.[i.id]||0)/7);return v}
function bestTarget(p,f,it,only){
  const [ts,m,,ex,fx2]=f.a;let b=null,bs=0;
  for(const q of foes(p)){const w=isTop(q)?1.25:1;
    for(const i of q.bf){if(only&&!only(i))continue;if(!matches(i,ts)||!kills(i,m,p,it))continue;if(ex&&[...ex].some(x=>card(i).col.includes(x)))continue;if(fx2&&!fit(i,dynF(fx2,p,it),p))continue;if(locked(i,'a')&&locked(i,'b')&&m!=='d')continue;if(prot(i,it))continue;if(!wardPay(p,i.id,1,it?.k!=null&&!byId(it.id)))continue;if(f.a[5]==='Y')continue;if(f.no?.includes(i.id)||f.a[6]==='D'&&f.no?.some(x=>byId(x)?.c===i.c))continue;
      if(!(card(i).cr||card(i).loy!=null)&&/^[#-]/.test(m))continue;
      const s=(val(i)+danger(i,p)+(q.ai?0:[-1.5,0,1][G.opts.lvl]))*w*(m==='h'?.75:m==='o'?.3:1);if(s>bs){bs=s;b=i}}}
  return b?{i:b,s:bs}:null;
}
// Exile until the next end step: a token doesn't return, a card of yours enters again, a creature of an opponent is only away for a while.
function blinkTarget(p,f,it){
  const src=it?.id!=null?byId(it.id)||it:it;let best=null;
  for(const i of all()){
    if(!costTargetLegal(p,src,f,i)||i.id===it?.id||i.c!==p.i&&!wardPay(p,i.id,1,f.tr==='S'))continue;
    const s=i.c===p.i?(isTok(i)?-val(i):fl(i,'e').length*1.5-(atts(i).length?1:0)-(card(i).land?.4:.2))
      :isTok(i)?val(i):card(i).cr&&!i.tap?val(i)*.2:val(i)*.1;
    if(!best||s>best.s)best={i,s};
  }
  return best;
}
function wipeDelta(p,f,it){
  const [ts,m,sc]=f.a,ft=dynF(f.a[3],p,it);let mine=0,th=0;
  for(const i of all()){if(!matches(i,ts)||(ft&&!fit(i,ft,p)))continue;const me=i.c===p.i;if(me&&sc==='O')continue;
    const x={...i};if(!me&&sc==='Y')continue;if(m!=='q'&&m!=='x'&&m!=='h'&&m!=='s'&&!killsW(x,m,p,it))continue;
    const v=val(i)*(m==='h'?.6:m==='o'?.15:1);if(me)mine+=v;else th+=isTop(G.players[i.c])?v*1.1:v*.8}
  return th-mine*1.4;
}
const killsW=(i,m,p,it)=>m==='d'?!has(i,'I'):m[0]==='#'?tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it)&&!has(i,'I'):m[0]==='-'?tou(i)<=numAI(m.slice(1),p,it):m[0]==='~'?tou(i)+ +m.split('/')[1]<=0:true;
// benefit when one of your creatures dies (Atla's Eggs, Grave Pact …) or is dealt damage (enrage)
let DB0=0;
function deathBonus(p,i){if(DB0)return 0;DB0=1;let v=0;const it={subj:info(i)};for(const s of p.bf)for(const f of card(s).fx)if((f.tr==='dY'||f.tr==='dA')&&fit(i,f.flt,p))v+=Math.max(0,fxScore(p,f,it));for(const f of card(i).fx)if(f.tr==='dS')v+=Math.max(0,fxScore(p,f,it));DB0=0;return Math.min(5,v)}
function rageBonus(p,i,n){if(DB0||tou(i)-(i.dmg||0)<=n)return 0;DB0=1;let v=0;for(const f of card(i).fx)if(f.tr==='dd'&&f.flt==null)v+=Math.max(0,fxScore(p,f,{...i,subj:info(i)}));for(const s of p.bf)for(const f of card(s).fx)if(f.tr==='dd'&&f.flt!=null&&fit(i,f.flt,p))v+=.7;DB0=0;return Math.min(4,v)}
// how likely roll!A!B is before the roll, for a d6 or a d20 (the condition doesn't name the die)
function rollChance(c){
  const m=/(^|[>&])(\^?)roll!(\d*)!?(\d*)/.exec(c||'');
  if(!m)return 1;
  const a=+(m[3]||1),b=+(m[4]||0),faces=Math.max(a,b)>6?20:6,v=Math.max(0,Math.min(b||faces,faces)-a+1)/faces;
  return m[2]?1-v:v;
}
function fxScore(p,f,it){return pure(()=>fxScore0(p,f,it))*(/(^|[>&^])(won|lost|flip|clash|fwn)\b/.test(f.cnd||'')?.5:rollChance(f.cnd))} // half the coin flips are won
function fxScore0(p,f,it){
  const a=f.a,n=numAI(a[0],p,it);
  switch(f.op){
    case'dtn':return Math.min(10,all().filter(i=>i.c!==p.i&&fit(i,a[0],p)).reduce((s,i)=>s+Math.min(4,val(i)*.6),0));case'shp':return a[0]==='T'?Math.max(0,...foes(p).map(q=>shapeSum(p,f,it,[q]))):shapeSum(p,f,it,a[0]==='J'?[]:whoP(a[0],p,f,it));case'tgp':{const t=grantAim(p,f,it);return t?a[2]==='lock'?Math.min(4,val(t)*.6):a[2]==='type'?(p.bf.some(s=>card(s).fx.some(g=>g.tr[0]==='a'&&g.op==='S'))?2:.2):a[2]==='anim'&&t.c!==p.i?val(t):a[2]==='look'?a[3][0]==='t'?moreGain(t,a[3]):.05:a[2]==='shape'?shapeGain(p,f,t):1.5:0}case'epl':{if((a[2]||'').includes('u')){const no=eplFx((a[5]||'').replace(/^\^/,'')),W=a[0][0]==='T'?(f.tf!=null?[G.players[f.tf]]:[lifeAim(p,f,it)].filter(Boolean)):whoP(a[0],p,f,it);return W.reduce((s,q)=>s+(q===p?-1:.45)*(a[5][0]==='^'?lifeLossWorth(q,no[0].a[0]):-eplWorth(q,no[0],it)),0)}const g=(q,L)=>L.reduce((s,e)=>s+eplWorth(q,e,it),0),L=eplFx(a[3]),M=a[2]||'';let s=0;const W0=a[0]==='c'?foes(p).slice(0,1):a[0]==='T'?(f.tf!=null?[G.players[f.tf]]:[lifeAim(p,f,it)].filter(Boolean)):a[0]==='G'?[]:whoP(a[0],p,f,it);for(const q of M.includes('n')?alive().filter(q=>!W0.includes(q)):M.includes('b')?[p,...W0]:W0)if(!a[1]||cond(a[1],q,byId(it?.id),it)){const v=g(q,L);s+=(q===p?1:-.5)*(M.includes('m')?Math.max(0,v):v);if(a[4]?.[0]==='^')s+=.4*g(p,eplFx(a[4].slice(1)));if(a[5]&&a[5][0]!=='^')s+=.5}return s}case'rvh':return .1;case'clr':return Math.min(12,bestColor(p,f,it)[1]);case'pho':case'lok':case'flg':return 0;case'dtd':return .4;case'rgy':return p.gy.filter(i=>fit(i,a[1],p)).length?Math.min(n||1,3)*(a[2]==='h'?1.3:3):0;case'frp':return a[1]==='Y'?-1.5:a[1]==='T'?2.5:.3;case'bcp':{if((a[4]||'')[0]==='J')return .8;const i=copyAim(p,f,it);return i?Math.min(6,copyGain(p,f,i,it?.id)):-1}case'gyx':return .5;case'pst':case'lsg':case'lse':case'lsx':return whoP(a[0],p,f.a[0]==='T'?{...f,tf:f.tf??lifeAim(p,f,it)?.i}:f,it).reduce((s,q)=>s+lifeWorth(p,f,q,it),0);case'xnm':return .6;
    case'srd':return n*.75;case'mny':return Math.max(0,mnyBest(p,f,it?.id!=null?byId(it.id)||it.self||null:it?.self||null,it)?.s||0);case'slg':{const F=dynF(a[0],p,it);return p.gy.some(i=>!F||fit(i,F,p))||!searchBarred(p)&&p.lib.some(i=>!F||fit(i,F,p))?3:0}case'mvc':case'rca':case'eck':case'dbp':case'pcs':return counterOpWorth(p,f,it);case'swc':return swapAim(p,f,it).v;case'eqa':return Math.min(4,attachAim(p,f,it).v);case'gcm':return massControlGain(p,f,it);case'own':return all().reduce((s,i)=>s+(i.c!==i.o?val(i)*(i.o===p.i?1:i.c===p.i?-1:0):0),0);case'ply':return 0;
    case'dnt':{if(a[0]!=='T'){const i=a[0]==='S'?byId(it?.id):null;return i?-val(i):0}const L=p.bf.filter(i=>!a[2]||fit(i,a[2],p)).map(val);return L.length?-Math.min(...L):-1}
    case'slf':return all().reduce((s,i)=>s+(card(i).cr&&!has(i,'I')&&pow(i)>=tou(i)-(i.dmg||0)&&(!f.a[0]||fit(i,f.a[0],p))?(i.c===p.i?-1:.8)*val(i):0),0);
    case'gyr':return p.gy.length?1.5:0;case'jf':return .1;case'ttr':return p.ex.some(i=>i.sus>0)||p.bf.some(i=>cnt(i,'time')>0)?1.5:.1;case'sxt':return .3;case'sxh':return 1;
    case'die':return .05;case'blt':return whoP(a[1]||'Y',p,f,it).reduce((s,q)=>{const L=q.bf.filter(i=>card(i).cr).map(i=>blightLoss(i,+a[0]||1));return s+(L.length?Math.min(...L)*(q===p?-1:.8):0)},0);case'wyd':return a.slice(1).reduce((s,x)=>s+Math.max(0,fxScore(p,pfx('wy'+sh2(x)),it)),0);case'cdm':{const c=f.tg!=null?byId(f.tg):cdmAim(p,f,it);return c?cdmWorth(p,f,c):-1}
    case'nbk':return G.active===p.i&&!G.nbr?.some(r=>r.s===it?.id)&&G.step!=='postcombatMain'?1.1:.1;case'xpl':return n*(f.a[5]?.includes('f')?2:1.1)*(f.a[2]?1/Math.max(1,n):1)*(f.a[0]==='O'?foes(p).length:1);case'ltk':return /^see/.test(f.a[2]||'see')?.1:.7;case'lt1':return 1.3;case'dsl':return -.4;case'cla':return .3;case'coin':return .05;case'xcn':return Math.max(1,n)*(f.a[3]==='1'?2/Math.max(1,n)+.3:.9);case'xfc':return a[4]==='w'?(a[0]==='Y'?3:-2):a[4]==='p'?1.4:a[0]==='O'?2.5*foes(p).length:3;
    case'apc':{const Q=/^T/.test(a[2])?[boardAim(p,f,it)]:whoP(a[2],p,f,it);return Q.reduce((s,q)=>s+(q?boardWorth(p,f,it,q):0),0)}
    case'nsr':return p.hand.some(h=>fit(h,a[0],p)&&card(h).cmc>lands(p)-2)&&num(a[1],p,it)>0?1.5:0;
    case'xup':return 1;
    case'ckw':return a[2]?2:a[1]==='S'?(G.active===p.i&&!G.cb&&byId(it?.id)&&canAtk(byId(it.id))?1:0):G.active===p.i&&!G.cb&&p.bf.some(canAtk)?1.5:0;
    case'ueq':return -1;
    // another combat after this main phase only helps creatures that already attacked and are untapped with it
    case'xcm':return a[0]!=='-'?2:G.active===p.i&&G.step==='postcombatMain'?p.bf.filter(i=>i.tap&&i.atk===G.turns).reduce((n,i)=>n+Math.max(0,pow(i)),0)*.7:-6;
    case'spa':return it.entryCopy?.p===p.i?p.bf.filter(i=>card(i).cr&&i.id!==it.id).length*.9:0; // its own ability helps, one of an opponent mostly harms
    case'K':{if(/^[Ee]$/.test(f.a[6]||'')){const b=blinkTarget(p,f,it);return b?Math.max(0,b.s):0}const t=bestTarget(p,f,it);if(t)return t.s>=2.2?t.s*.9:0;return f.a[0].includes('f')?1:0}
    case'tpo':if(f.a[1]==='Y')return 0;return alive().filter(q=>q.i!==p.i).reduce((a,q)=>a+q.bf.filter(i=>card(i).cr&&!i.tap).length,0)*.6-(f.a[1]==='A'?p.bf.filter(i=>card(i).cr&&!i.tap).length*.6:0); // tap the opponents' creatures
    case'W':{const d=wipeDelta(p,f,it);if(f.a[1]==='#1'){const e=p.bf.filter(i=>card(i).cr&&matches(i,f.a[0])).reduce((a,i)=>a+rageBonus(p,i,1),0);if(d+e>1.5)return d+e}return d>7?d:-6}
    case'pds':{const y=pdZ(p);return y&&y.p!==p.i&&card(y.c).fx.some(f=>f.tr==='S'&&f.a.some(a=>(''+a)[0]==='#'))?4:0}case'ltp':return 3;case'hnd':case'gdc':case'dhd':case'vil':return handWorth(f,p);case'tcp':return f.a[0][0]==='T'?Math.max(0,...foes(p).concat(p).map(q=>copiesWorth(p,f,it,[q]))):copiesWorth(p,f,it);case'xtk':return f.a[2]==='s'?-2:-1;case'kro':return kroWorth(p,f);case'kpo':return keepWorth(p);case'tff':return foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr).length*2.5;case'cmh':return 1;case'fch':return 3;case'mxb':return 0;case'nbn':return 1.5;case'rdo':return(num(f.a[0],p,it)||2)*.6;case'xsj':return .8;case'rbi':return returnedWorth(p,f,it);case'rch':return chosenWorth(p,f,it||{});case'xgc':return .8;case'xhd':return .3;case'xr':case'xcs':case'xpu':case'xcp':return linkedWorth(p,f,it);case'zfk':return 1;case'kin':return 1.2;case'rop':return .1;case'ctm':return 0;case'lpw':return .6;case'dntog':return p.bf.some(i=>fl(i,'swi').length)?1:.1;case'bra':return 3;case'crf':return 2.4;case'hfr':return 3.2;case'stn':return .9;case'fcx':return 3;case'pbi':return 2;case'ncp':return 0;case'rfc':case'mc':return 0;case'brd':return 3.4;case'im':return n*1.1;case'pk':return f.a[3]==='bf'?3:1.5;case'dg':return f.a[2]==='bf'||f.a[2]==='cast'?3:1.3*numAI(f.a[1]||'1',p,it);case'fg':{const L=pool(f,p,it||{});return L.length?Math.max(0,...L.map(i=>castWorth(p,i,f.a[3]||'')))*.8:0}case'gcp':return pool(f,p,it||{}).length?1.5:0;case'gcs':return p.gy.filter(i=>!f.a[0]||fit(i,f.a[0],p)).length?1.5:0;case'fc':return 3;case'cfr':case'cgc':case'fcp':case'ccy':case'cph':case'rpl':case'rbs':case'plx':case'hcf':case'nst':case'xut':case'voi':case'hw':return freeWorth(p,f,it);case'xdt':return .1;case'cpy':return .5;case'cn':return .9*n;case'kb':{const m=Math.max(0,...foes(p).map(q=>q.bf.filter(i=>matches(i,f.a[0])).length))-p.bf.filter(i=>matches(i,f.a[0])).length;return m>2?m*2:-3}case'kp':return 8;case'tx':return .8;case'dly':return f.a[1]==='pct'?-1.2:.7*fxScore0(p,{tr:'S',op:f.a[1],a:f.a.slice(2)},it);case'ech':return 1.5*fxScore0(p,{tr:'S',op:f.a[0],a:f.a.slice(1)},it);case'apl':{const L=aimSeats(p,f,it),F=aplSum(f);return F?.7*L.reduce((s,q)=>s+q.bf.filter(i=>fit(i,F,q)).length,0):L.reduce((s,q)=>s+Math.max(0,fxScore0(p,aplOne(f,q),it)),0)}case'mco':{const b=mcoBest(p,f);return b?Math.max(-1,...p.bf.filter(i=>i!==b&&fit(i,f.a[1]||'Creature',p)).map(i=>val(b)-val(i)-1)):-1}case'mayd':return Math.max(0,fxScore0(p,{tr:'S',op:f.a[0],a:f.a.slice(1)},it));case'lw':return 2;case'vd':return 1.5;case'ini':return 3;case'mbk':{const me=byId(it?.id);return me&&foes(p).some(q=>q.bf.some(i=>card(i).cr&&!i.tap&&pow(me)>=tou(i)))?.8:-1}case'nbs':return foes(p).some(q=>q.bf.some(i=>card(i).cr&&!i.tap))?.6:-1;case'mbt':return .2;case'bpt':{if(f.a[2]==='T')return 1;const me=byId(it?.id);return me&&powR(me)<+f.a[0]&&G.cb?1:-.5}case'utl':return Math.min(n||1,p.bf.filter(i=>card(i).land&&i.tap).length)*.8;case'nby':return G.cb&&G.cb.p!==p.i&&G.cb.atks.some(a=>a.def===p.i)?1.5:-1;case'tlb':return /^(?:dS|exS)/.test(f.tr)?1:-.5;case'sux':return -1;case'eoc':return -1;case'wt':{const L=f.a[0]==='p'?p.bf:foes(p).flatMap(q=>q.bf),b=L.filter(i=>matches(i,f.a[4]||'c')&&(!f.a[5]||fit(i,f.a[5],p))&&(f.a[0]!=='f'||!i.tap)&&(i.c===p.i||!has(i,'X'))).sort((x,y)=>val(y)-val(x))[0];return b?(f.a[0]==='s'?val(b)*1.2:f.a[0]==='f'?val(b)*.6:1):0}case'nbA':return G.active===p.i&&!G.cb&&p.bf.some(i=>card(i).cr&&!i.sick&&!i.tap)?2:-1;case'wgm':return 99;case'lgm':return -99;case'xse':return -.5;case'lac':return 1;case'nac':{const i=byId(it?.id);return i?-.3*Math.max(0,pow(i)):0}case'nrt':return foes(p).some(q=>q.bf.some(i=>i.rg))?.8:-1;case'dss':{const i=byId(it?.id);return i?(i.c===p.i?-1:1)*val(i):0}case'skt':return whoP(f.a[0]||'Y',p,f,it).reduce((s,q)=>s+(q===p?-7:5),0);case'lab':{if(f.a[0]==='A')return .3;const i=byId(f.a[0]==='S'?it?.id:f.tg??it?.subj?.id);return i&&i.c===p.i?-.3:.3}case'lkw':if(f.a[1])return .3;return foes(p).some(q=>q.bf.some(i=>card(i).cr&&[...f.a[0]].some(k=>has(i,k))))?1:-1;case'fu':{const me=byId(it?.id);return me?.vr==='fd'?Math.max(.5,val({...me,vr:null})-val(me)):0}case'ox':return numAI(f.a[2],p,it)*.7;case'fof':return 4;case'kd':return 3.5;case'shc':case'rg':return .3;case'gd':return f.a[0]==='O'?2.5:1.2;case'cbt':return orderValue(p,f,it);case'oac':return f.a[1]==='o'?G.active===p.i&&!G.cb&&p.bf.some(canAtk)?2:.1:1.2;case'vtp':{const L=foes(p).flatMap(q=>q.bf).filter(i=>fit(i,a[1]||'nonLand',p));return L.length?Math.max(...L.map(val))*(a[0]==='x'?.8:.3):0}case'vt':{const sc=F=>F.reduce((s,g)=>s+fxScore0(p,g,it),0),A=sc(voteFx(f.a[3])),B=sc(voteFx(f.a[4]));return f.a[0]==='d'?(A+B)*alive().length/2:Math.min(A,B)*.6+Math.max(A,B)*.4}case'fz':return 1;case'obs':return 3;case'tsh':return 3;case'xi':return .5;case'ben':return 5;case'sa':return-1;case'dm':return 1;case'cln':return 2;case'ncO':return G.active===p.i?1.5:.3;case'cfd':return 0;case'tho':return num('vU',p,it)>=p.lib.length?50:-2;case'pvn':if(f.a[7]||f.a[1]==='0')return replacingWorth(p,f,it);return G.cb||p.life<10?.8:.1;case'rdt':case'sdm':case'ndr':case'tdt':return replacingWorth(p,f,it);case'pva':return G.cb?1.2:.1;case'rva':return .1;case'ru':{const w=f.a[0]||'Y',b=/^[by]/.test(f.a[3]||''),k=f.a[2]?num(f.a[2],p,it)??1:1,own=w==='Y'||w==='Z'&&byId(f.tg??-1)?.c===p.i;if(f.a[3]?.[0]==='y')return 3.5*k;return own?(b?3.5:f.a[3]==='g'?.3:1.3)*k:b?-2.5*k:f.a[3]==='g'?.9*k:-1.3*k}case'psh':{if(/Z/.test(f.a[0]+f.a[1])||f.tr==='N')return .1;if(!G.cb&&!G.stack.length)return -1;const s=it?.id!=null&&(byId(it.id)||it),W=x=>shieldGain(p,{...shieldOf(p,f,s,cxo(it),x),...(f.a[3]>0?{n:+f.a[3]}:{})});return Math.max(-1,...(f.a[1]?.[0]==='?'?damageSources(p,f.a[1].slice(1)).slice(0,30).map(W):[W(null)]))-.5}case'npv':return .05;case'bre':return !it?.k?0:f.a[0]==='0'?Math.max(1,val(it)*.8):f.a[0]==='h'?Math.max(1.4,val(it)*.6):0;case'ss':return -val(it?.id!=null&&byId(it.id)||{k:'Forest',id:-1,o:0,c:0})*.6;case'pr':return 1;case'ep':return 1.4;case'D':return f.a[1]==='T'?n*.8:n*1.4;case'h':{const best=Math.max(0,...p.gy.filter(i=>fit(i,f.a[1],p)).map(i=>val(i)));return p.gy.some(i=>fit(i,f.a[1],p))?Math.min(3,Math.max(1.8,best*.5)):0}case'v':case'w':return .5*n;case'm':return G.mon===p.i?0:3;case't':return .6;case'tpx':{const me=byId(it?.id),i=me&&byId(me.at);return!i||i.tap?0:i.c===p.i?-.6:.6}case'e':return f.a[0]==='1'?f.tgs?.8*f.tgs.length:f.tg===-1?-1:.8:-3;case'i':return 1.5;case'b':{const d=+f.a[1];if(d<0&&(!f.a[3]||f.a[3]==='I')){const i=byId(it?.id);if(!i||tou(i)+d<=0)return -3}if(!f.a[2]&&(+f.a[0]||0)<=0&&d<=0&&((+f.a[0]||0)<0||d<0))return -1;return .5}case'p':return f.a[2]==='A'&&!+f.a[0]&&!+f.a[1]?-1:.3;case'nec':return p.life>22&&p.hand.length<5?4:0;case'zg':return 0;case'pl':return p.hand.some(h=>card(h).land)?2.5:0;case'tf':return 3;case'qc':return 1;case'px':return 4;case'n':return .5;case'at':return 0;case'F':{const m=f.a[0]==='S'?it?.id!=null&&byId(it.id):p.bf.filter(i=>card(i).cr).sort((x,y)=>pow(y)-pow(x))[0];const P=m?pow(m):it?.self?+card(it.self).p||0:0;const b=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&tou(i)<=P);return b.length?Math.max(...b.map(val))*.8:0}case'dc':return numAI(f.a[0],p,it)*.9;case'du':return 4;case'et2':return 5;case'cp':{if(/^(J|Jx|Z|V|E)$/.test(f.a[0]))return 3;if(f.a[0]==='F')return all().filter(i=>fit(i,f.a[1],p)).reduce((s,i)=>s+val(i),0)-1;const L=(f.a[0]==='A'?all():p.bf).filter(i=>fit(i,f.a[1],p)&&!card(i).land);return f.a[0]==='S'?3:L.length?Math.max(...L.map(val))*(f.a[2]?.7:1)+1:0}case'ut':return .7;case'pa':{const L=p.hand.filter(h=>fit(h,f.a[1],p)&&card(h).perm);return L.length?Math.max(...L.map(val))*.9:0}case'cw':return 0;case'et':return -1;case'sv':return 3;case'dt':return (G.dt||[]).length>1?3:-2;case'R':return(f.a[1]==='b'?3:1.8)+(G.round<6?3:0);
    case'bcr':{const good=(f.a[5]||'').includes('p'),v=+f.a[1].split('/')[0]||2;if(f.a[0][0]==='S'){const i=byId(it?.id);return i&&!card(i).cr?good?v*1.2:.3:0}return f.a[0][0]==='T'?becomeAim(p,f,it||{})?good?v*1.1:v*.4:0:f.a[0]==='A'?G.active===p.i&&!G.cb?1.5:.1:good?v:.3}
    case'uct':return .3;case'hxc':return G.stack.some(s=>s.p!==p.i)?1.5:.1;case'xlb':return whoP(a[0],p,f,it).includes(p)?-30:20;case'hlb':return 0;case'rgn':return -.8;case'nmc':return 0;case'xnn':return .7;case'dnn':return .5;case'nrv':return a[0]==='M'?0:a[0]==='T'?.6:.3;case'tnn':return 1.5;case'tnv':return .4;case'cns':return -9; // a computer player doesn't gamble its library
    case'emb':if(f.a[2])return f.a[2][1]?1.6:2.4;return f.a[1]==='O'?10:14; // stays for the rest of the game
    case'O':return f.a[2]==='C'||f.a[2]==='E'?0:n*(TOK[+f.a[1]].cr?((f.a[4]==='size'?num(f.a[5],p,it):+TOK[+f.a[1]].p)||1)*.9+.3:.8);
    case'L':if(perPlayer(a[0]))return whoP(a[1],p,f,it).reduce((s,q)=>{const k=num(a[0],q,it)||0;return s+(q===p?-(k>=p.life?30:k*.6):k*.5+(q.life<=k?20:0))},0);if(a[1]==='S'&&byId(it?.id)?.c===p.i)return n>=p.life-3?-30:-.35*n;return f.a[1]==='Y'?-.2:n*.5+(foes(p).some(q=>q.life<=n)?20:0);case'H':return f.a[2]==='O'?-n*.1:f.a[0]==='a'?.5:n*.2;case'nes':{const back={b:3,B:3.5,h:1.5}[f.a[1]];if(f.a[0]==='J'&&back)return back;if(f.a[0]==='S'){const me=byId(it?.id);return f.a[1]==='h'?-1:me?-.8*val(me):0}return f.a[1]==='h'?-.8:back||-2.5}case'atl':return f.a[0]==='S'?hostGain(p,it):.3;
    case'E':return f.a[2]==='X'||f.a[2]==='P'?2:foes(p).some(q=>q.bf.some(i=>card(i).cr&&(!f.a[3]||fit(i,f.a[3],q))))?2.6:0;case'Q':return f.a[2]==='g'?.3:f.a[1]==='Y'&&f.a[2]==='x'?-1:1.5;
    case'U':if(searchBarred(p)||searchRules(p,['sag']).length)return 0;return f.a[0]==='t'?2.2:3.4;case'J':{const g=reanT(p,{...f,a:[f.a[0],f.a[1],dynF(f.a[2],p,it||{})]},null,it);return g?val(g)*1.1:-3}
    case'S':{const t=bestTarget(p,{a:[f.a[0],'x']});return t?t.s*(f.a[1]==='u'?.4:1.5):0}
    case'G':{if(f.a[0]==='1'){const L=gyAim(p,f,it);return L.length?.2+.1*L.length:/^u|^[^=]/.test(f.a[3]||'')?0:-3}const g=Math.max(0,...foes(p).map(q=>q.gy.filter(i=>card(i).cr).length));return g>3?g*.6:.2}
    case'B':return p.bf.filter(i=>card(i).cr&&!i.sick).length*numAI(f.a[0],p,it)*.5;
    case'clv':return p.bf.filter(i=>card(i).loy!=null&&i.lu===G.turns).length*2;case'adn':return 6;case'tpk':return 2.5;case'imp':return 1;
    case'X':{const g=q=>gv(q)-q.bf.filter(i=>card(i).cr).reduce((a,i)=>a+val(i),0);const d=g(p)-Math.max(0,...foes(p).map(g));return d>5?d:-6}case'P':case'ct':case'dbc':{const w=ctWho(f),L=w==='A'?p.bf.filter(i=>card(i).cr).length:1,k=f.op==='ct'?1:f.op==='dbc'?3:Math.abs(n);return w==='T'&&f.op!=='ct'&&!ctAim(p,f,it).length?-1:k*.75*Math.min(8,L)}case'mnf':return n*2;case'mnd':return 2.4*(a[1]?Math.max(1,num(a[1],p,it)||0):1);
    case'fdc':return n;
    case'mnl':return 2.2*(num(a[1],p,it)||1);
    case'fdp':return a[0]==='H'?1.5:a[0]==='M'?2:a[0][0]==='l'?2*(+a[0].slice(1)||1):(a[1]||'').includes('o')&&it?.subj?.c!==p.i&&it?.subj?.c!=null?-1:1.5;
    case'pil':if(a[0]==='T'){const q=f.tf!=null?G.players[f.tf]:null;return q?q.gy.filter(i=>card(i).cr).length*2+(q===p?0:.5):-1}
      if(a[0]==='c')return f.tg==null||f.tg<0?-1:4-.3*val(byId(f.tg)||{});
      return a[0]==='D'?p.bf.some(i=>!i.vr&&morphOf(card(i))?.a[1]==='d'&&fl(i,'tu').length)?.8:0:1.5;
    case'tdn':if(a[0]==='S'){const me=byId(it?.id);return me?downWorth(p,me,a[2]):-1}
      if(a[0]==='O')return all().filter(i=>i.id!==it?.id&&!isTok(i)&&fit(i,a[1]||'Creature',p)).reduce((s,i)=>s+downWorth(p,i,a[2]),0);
      return(f.tgs||[f.tg]).reduce((s,x)=>s+(byId(x)?downWorth(p,byId(x),a[2]):0),0)||-1;
    case'tup':{const i=a[0]==='T'?byId(f.tg):a[0]==='N'?null:p.bf.filter(x=>canTurnUp(x)&&(!a[1]||fit(x,a[1],p))).sort((x,y)=>upGain(y)-upGain(x))[0];return i?canTurnUp(i)?upGain(i)*(i.c===p.i?1:-1)-(a[2]==='s'?2:0):-1:a[0]==='N'?1:-1}
    case'lkd':return -.5;case'skn':return 3*whoP(a[0],p,f,it).reduce((s,q)=>s+(q===p?-1:1),0);case'nab':return 1;case'inc':return a[1]&&a[1]!=='Y'?-.5*n-.5:n*.8+.4;case'itr':return Math.max(-1,...p.bf.filter(isIncubator).map(i=>(i.p1||0)*(a[0]==='S'&&i.id!==it?.id?0:1)));case'ecr':return foes(p).length*3;case'sbp':return 1.5;case'scr':return rackJunk(p).length*.9;case'syl':return 2.5;case'cci':{const L=imprinted({id:it?.id,objectId:byId(it?.id)?.objectId});return L.length?Math.max(-1,...L.map(i=>copyWorth(p,i))):0}case'cab':{const w=L=>L.reduce((s,g)=>s+fxScore(p,g,it.act?.it||{}),0);return a[0]==='T'?Math.max(-1,...abilitiesOf(p,a[1],it?.id).map(s=>w(s.fx||[])))*(a[2]?n:1):it.act?w(it.act.fs):0}case'tup':return a[0]==='N'?2:Math.max(-1,...p.bf.filter(i=>canTurnUp(i)&&(!a[1]||fit(i,a[1],p))&&(a[2]!=='c'||dbk(i.k0||i.k).cr)).map(i=>val({...i,vr:null})-val(i)));case'bol':case'adp':case'mons':return n*.75;case'spm':return n*(f.a[0]==='poison'?1.2:.4);case'sdl':return.2;case'brw':return 3;case'nop':return a[0]==='k'?(p.bf.some(s=>fl(s,'evd').length||fl(s,'frg').length)?3:-1):a[0]==='n'?2:6;case'xp':return n*1.1;case'kpa':return wipeDelta(p,{a:['caep','q','A','']},it)>4?5:-5;case'kln':return 2;case'dpw':return 1.5;case'emb':return 6;case'rng':return 1.2;case'wmf':return p.hand.length<3?3:-1;case'rsk':return 3;case'cgh':return 3.5;case'dar':return 2;case'xtf':return 2;case'ulk':return 2.2;case'win':return 50;case'htk':return 5;case'thl':return 2;case'xgy':case'grp':return 1.5;case'swp':return a0swp(p,f);case'bku':return 1.5+(+f.a[0]||1);case'grf':return .5;case'fba':return Math.min(6,p.gy.filter(i=>fit(i,f.a[0],p)&&!card(i).land).length*1.5);case'zar':return 4;case'anv':case'ana':return .3;case'mwc':return 0;case'lgi':return-5;case'jc1':return 1.5;case'j8':return 8;case'gxt':return .8;case'par':return 2;case'enc':return 4;case'cbn':return hasCmd(p)?-1:.2;case'mbs':return 2;case'fcl':return 1;case'ez':return 0;case'ren':return n*.75;case'van':return 0;case'rmc':return-.2;case'Z':return 9;case'N':return 2;default:return 0;
  }
}
// whose graveyards J looks at: Y yours, A any, O an opponent's
const reanZone=(p,w,it)=>w==='F'?G.players[it?.def??-1]?.gy||[]:w==='A'?G.players.flatMap(q=>q.gy):w==='O'?foes(p).flatMap(q=>q.gy):p.gy;
const reanT=(p,f,ok,it)=>{const z=reanZone(p,f.a[1],it);return z.filter(i=>(!ok||ok(i))&&(f.a[2]?fit(i,f.a[2],p)&&card(i).perm:card(i).cr)).sort((a,b)=>val(b)-val(a))[0]};
function imp(it){ // how important is a spell on the stack?
  const p=G.players[it.p],c=card(it.c);let s=c.cmc*.75+(it.c.cmd?1.5:0);
  if(c.cr)s+=Math.max(0,(+c.p||c.cmc)-3)*.4;
  for(const f of c.fx){if(f.m)continue;if(f.op==='W'||f.op==='X')s+=3.5;else if('JUSZ'.includes(f.op))s+=2;else if(f.op==='K'||f.op==='D')s+=.8;else if(f.op==='L'&&f.a[1]!=='Y')s+=numAI(f.a[0],p,it)*.35;else if(f.op==='N'||f.op==='B')s+=1}
  return s;
}
// ckw: the keyword a computer player takes, as a place in the list. One that the creatures don't have yet and that helps now:
// evasion and damage while it attacks, protection otherwise.
function keywordChoice(p,L,keys){
  const attack=G.active===p.i&&['upkeep','draw','precombatMain','beginCombat'].includes(G.step),i=L[0],big=pow(i)>=3;
  const W=attack?{2:9,F:7,I:5,M:4,L:big?6:3,T:big?5:2,H:i.sick?8:0,D:3,X:2,1:3,V:2,'+':3,5:6}:{I:9,X:8,'+':6,F:6,L:5,2:5,D:4,V:4,M:3,1:3,T:3,H:0,R:2};
  const worth=k=>k!=='+'&&L.every(x=>has(x,k))?-1:W[k]??1;
  return keys.reduce((b,k,n)=>worth(k)>worth(keys[b])?n:b,0);
}
// what further types with a base size and keywords (tTYPES/COLORS/P/Q/KEYWORDS) are worth to a computer player
function moreGain(i,spec){
  const [,,P='',,kw='']=spec.split('/'),c=card(i);
  return .05+(P==='mv'?c.cr?0:c.cmc*.7:/^\d/.test(P)?Math.max(0,+P-(c.cr?pow(i):0))*.5:0)+kw.length*.5;
}
// ---------- Effects ----------
const WI={E:2,Q:1,L:1,I:1,D:1};
const hits0=(f,it,k=HU)=>{ // does the effect hit you (seat k)?
  const me=G.players[k];if(me.ai||me.dead||it.p===k)return false;
  switch(f.op){
    case'K':case'S':{const t=f.tg!=null&&byId(f.tg);return f.tf===k||!!(t&&t.c===k)}
    case'W':return me.bf.some(i=>matches(i,f.a[0])&&(!f.a[3]||fit(i,f.a[3],me)));case'X':return true;
    case'E':case'Q':{const w=f.a[WI[f.op]];return(w==='O'||w==='A'||f.tf===k||(w==='X'&&(it.it?.xc??it.it?.subj?.c)===k)||(w==='P'&&(it.it?.xc??G.active)===k)||(w==='F'&&it.it?.def===k))&&(f.op==='Q'?me[f.a[2]==='g'?'gy':'hand'].length>0:me.bf.some(i=>matches(i,f.a[0])&&(!f.a[3]||fit(i,f.a[3],me))))}
    case'G':return ('AO'.includes(f.a[0])||f.tf===k)&&me.gy.length>0;
    case'L':return f.tf===k||f.a[1]==='P'&&(it.it?.xc??G.active)===k;
    default:return false;
  }
};
const ctWho=f=>f.op==='P'?f.a[1]:f.op==='ct'?f.a[2]:f.op==='dbc'?f.a[0]:null;
// counters go on creatures, unless the filter names another type ("each Saga you control")
const ctOn=(i,F)=>card(i).cr||/\b(Saga|Artifact|Land|Enchantment|Planeswalker|Vehicle|perm)\b/.test(F||'');
function ctAim(p,f,it){const ft=dynF(f.op==='dbc'?f.a[1]:f.op==='ct'?f.a[3]:f.a[2],p,it),ng=f.op==='P'&&f.a[0][0]==='-';
  if(ng||f.op==='ct'&&f.a[0]==='stun'){const b=bestTarget(p,{a:['c',ng?f.a[0]:'x','1','',ft]},it)||bestTarget(p,{a:['c','x','1','',ft]},it);return b?[b.i]:[]}
  const e=i=>(f.op==='dbc'?cnt(i,'p1')*3:f.op==='ct'&&f.a[0]==='dbl'?(allC(i)-2*cnt(i,'m1')-2*cnt(i,'stun'))*3:0)+val(i)*.3+(has(i,'F')||has(i,'0')||has(i,'T')?2:0)+(has(i,'2')?2:0)+(has(i,'d')||locked(i,'a')?-4:0)-(i.sick?.3:0)-(i.eot?6:0);
  // only an opponent's creature is allowed (Hunter of Eyeblights): the least useful one
  if(f.op==='P'&&f.a[5]==='O')return foes(p).flatMap(q=>q.bf).filter(i=>ctOn(i,ft)&&fit(i,ft,p)&&!has(i,'X')&&!prot(i,{...it,p:p.i})).sort((x,y)=>e(x)-e(y));
  return p.bf.filter(i=>ctOn(i,ft)&&fit(i,ft,p)).sort((x,y)=>e(y)-e(x))}

// lookHand,T: any player; lookHand,O: an opponent
// D,n,T,both and H,n,T,O: only an opponent can be the target
// "For each opponent, up to one target … that player controls (in their graveyard)": t,T,F,eo; gd,T,F,eo; J,eo,O,F
const eachFoe=f=>f.op==='t'&&f.a[2]==='eo'||f.op==='gd'&&f.a[2]==='eo'||f.op==='J'&&f.a[0]==='eo';
function eachFoeAim(p,f,it,q){
  const best=L=>L.sort((a,b)=>val(b)-val(a))[0];
  if(f.op==='J'){const F=dynF(f.a[2],p,it);return best(q.gy.filter(i=>card(i).perm&&fit(i,F||'Creature',p)))}
  const free=i=>!has(i,'X')&&!prot(i,it);
  if(f.op==='gd')return best(q.bf.filter(i=>card(i).cr&&fit(i,f.a[1],p)&&free(i)&&!goaders(i).includes(p.i)));
  return best(q.bf.filter(i=>matches(i,f.a[0])&&fit(i,f.a[1],p)&&free(i)&&!i.tap));
}
// G,1,FILTER,WHO,COUNT,SINGLE,TO: target cards in graveyards. WHO: O opponents, Y yours, X the event's player, p a target
// player (one who can be targeted), empty anyone. COUNT: u up to one, N up to N, =N exactly N. SINGLE: all from one graveyard.
// TO: empty exile, h owner's hand, t top of the library, b bottom, s shuffled into it
const gySeats=(p,w,it)=>w==='O'?foes(p):w==='Y'?[p]:w==='X'?whoP('X',p,{a:[]},it).filter(Boolean):w==='p'?alive().filter(q=>mayAim(p,q,it)):G.players;
const gyTargets=(p,f,it)=>gySeats(p,f.a[2],it).flatMap(q=>q.gy).filter(i=>fit(i,dynF(f.a[1],p,it),p));
const gyCount=f=>(f.a[3]||'1').replace(/^=|^u$/,'')||'1';
// Does an ability or spell that begins with required target cards in a graveyard have too few of them? Then it can't be
// cast or activated, and a trigger is removed (CR 601.2c, 603.3d). Cards that still ask are left alone.
function gyShort(p,src,f,it){
  if(f?.op!=='G'||f.a[0]!=='1'||f.m||f.cnd?.[0]==='>'||/^[^=]/.test(f.a[3]||'')||card(src).un)return false;
  if(it.x==null&&(f.a[1]||'').includes('#x'))return false; // X isn't chosen yet
  const L=gyTargets(p,f,it).filter(i=>i.id!==src.id),n=+gyCount(f);
  return f.a[4]?!L.some(i=>L.filter(x=>x.o===i.o).length>=n):L.length<n;
}
// what several cards from a graveyard have to be together: dn different names, dv different mana values, mvN total mana value
// at most N, pwN total power at most N
const gyWithin=(p,lim,L,it)=>{
  if(lim==='dn'||lim==='dv')return new Set(L.map(i=>lim==='dn'?card(i).n:card(i).cmc)).size===L.length;
  const most=num(lim.slice(2),p,it)??0;return L.reduce((s,i)=>s+(lim[0]==='m'?card(i).cmc:+card(i).p||0),0)<=most};
// a computer exiles from opponents and moves its own cards
function gyAim(p,f,it){
  const n=numAI(gyCount(f),p,it)||0,mine=f.a[2]==='Y'||!!f.a[5]&&f.a[2]!=='O',L=gyTargets(p,f,it).filter(i=>i.id!==it?.id&&(i.o===p.i)===mine).sort((x,y)=>val(y)-val(x));
  const worth=q=>L.filter(i=>i.o===q.i).slice(0,n).reduce((s,i)=>s+val(i)+.1,0),q=f.a[4]&&alive().sort((x,y)=>worth(y)-worth(x))[0],C=(q?L.filter(i=>i.o===q.i):L).slice(0,n);
  return f.a[3]?.[0]==='='&&C.length<n?[]:C;
}
// cdm: which of its creatures the computer lets hit everything else, and what that is worth
function cdmWorth(p,f,me){
  const n=pow(me);let v=0;
  if(n<=0)return 0;
  for(const i of all())if(i!==me&&card(i).cr&&(!f.a[1]||fit(i,f.a[1],p))&&!has(i,'I')&&(tou(i)-(i.dmg||0)<=n||has(me,'D')))v+=val(i)*(i.c===p.i?-1:1);
  if(f.a[2]==='O')for(const q of foes(p))v+=q.life<=n?40:n*.4;
  return v;
}
const cdmAim=(p,f,it)=>p.bf.filter(i=>card(i).cr&&fit(i,f.a[0]||'Creature',p)&&!prot(i,it)&&!has(i,'0')).map(i=>[i,cdmWorth(p,f,i)]).sort((x,y)=>y[1]-x[1])[0]?.[0];
const foeOnly=f=>!!f.foe||f.a?.[0]==='To'&&counterPlayers(f)||['ru','xfc','xpl','xcn','tcp','hcf','rch','hnd','gdc','dhd','vil'].includes(f.op)&&/^s?To$/.test(f.a[0])||['gwk','rsk','cgh','obs','rwt','lsx'].includes(f.op)||f.op==='D'&&f.a[2]==='both'||f.op==='H'&&f.a[2]==='O'||f.op==='at'&&f.a[0]==='P'&&f.a[3]==='O';
// Effects whose first argument is the player they affect, T for a target.
// lsg,WHO[,FILTER]: those players lose the game; FILTER: only if they control such a permanent, with ^ only if they don't (request 284)
const losesGame=(p,f,q)=>!cantLose(q)&&(!f.a[1]||q.bf.some(i=>fit(i,f.a[1].replace(/^\^/,''),q))!==(f.a[1][0]==='^'));
const playerOps=new Set(['ndr','rch','hnd','gdc','dhd','vil','tcp','pst','lse','lsx','ply','gcm','ltk','Z','epl','lsg','xnn','dnn','nrv','tnv','xlb','cmh','clr','shp','oac']);
// what such an effect on q is worth to p
// effects that go on with the player an earlier part of the instruction targeted: what they are worth to p if that is q
const followsPlayer=g=>g.op==='apc'&&g.a[2]==='U'||(g.a||[]).some(x=>/^(c?tn)\./.test(x));
const followWorth=(p,L,it,q)=>L.reduce((n,g)=>n+(g.op==='apc'&&g.a[2]==='U'?boardWorth(p,g,it,q):(g.a||[]).reduce((m,x)=>m+(/^c?tn\./.test(x)?num(x,p,{...it,tf:q.i})||0:0),0)),0);
// tcp,T: the permanents of a target player (To: of an opponent)
const aimsAtPlayer=f=>playerOps.has(f.op)&&(f.a[0]==='T'||['tcp','rch','hnd','gdc','dhd','vil'].includes(f.op)&&f.a[0]==='To');
function lifeWorth(p,f,q,it){
  const side=q===p?1:-1;
  if(f.op==='tcp')return copiesWorth(p,f,it,[q]);
  if(f.op==='rch')return chosenWorth(p,f,it,[q]);
  if(f.op==='oac')return q===p?-3:q.bf.filter(i=>card(i).cr&&!i.tap).length+threat(q)*.01;
  if(f.op==='ndr')return q===p?-1:q.i===G.active?2:1;
  if(f.op==='hnd'||f.op==='gdc')return q===p||!q.hand.length?-1:2+q.hand.length*.3;
  if(f.op==='dhd'||f.op==='vil')return q===p?-1:1+threat(q)*.01;
  if(f.op==='lsg')return losesGame(p,f,q)?-side*60:0;
  if(f.op==='pst')return side*(/[zZ]/.test(f.a[1])?-1.5:lifeDanger(q)?8:.4);
  if(f.op==='epl'){const v=eplFx(f.a[3]).reduce((s,e)=>s+eplWorth(q,e,it),0);return(f.a[2]||'').includes('n')?-side*v:side*v}
  if(f.op==='shp')return shapeSum(p,f,it,[q]);
  if(f.op==='clr')return -side*(.5+Math.max(...colorWords().map(w=>colorShare(p,q,w)))*.1+q.hand.length*.05);
  if(f.op==='Z')return side*(alive().some(z=>stat(z,'nxt').some(({f:g})=>g.a[0]==='A'||z!==q))?0:6);
  if(['xnn','dnn','nrv','tnv'].includes(f.op))return side*-(.3+Math.max(0,threat(q))*.01+(f.op==='xnn'?0:q.hand.length*.1));
  if(f.op==='xlb')return side*-(20+threat(q)*.01);
  if(f.op==='lsx')return Math.max(-20,Math.min(20,(q.life-p.life)*.4));
  // your own library: put it in order or clear away what you don't need; of another player: take the good cards away
  if(f.op==='ltk')return q===p?(/^[ob]/.test(f.a[2]||'')?1.2:-1):q.lib.length?1+q.hand.length*.02:0;
  const k=num(perPlayer(f.a[1])?f.a[1].slice(5):f.a[1],perPlayer(f.a[1])?q:p,it);
  return k==null?0:side*Math.max(-15,Math.min(15,(k-q.life)*.3))-(q===p&&k<=5&&q.life>k?10:0);
}
// attackers that are not blocked yet would bring this player to 0
const lifeDanger=q=>!!G.cb&&G.cb.atks.reduce((s,a)=>{const i=a.def===q.i&&byId(a.id);return s+(i&&!(G.cb.bl?.[a.id]||[]).length?pow(i):0)},0)>=q.life;
const lifeAim=(p,f,it)=>alive().filter(q=>mayAim(p,q,it)&&(q!==p||!foeOnly(f))).sort((x,y)=>lifeWorth(p,f,y,it)-lifeWorth(p,f,x,it))[0];
// apl,COUNT,WHO,OP,…: up to COUNT target players (WHO O: opponents) each get the effect; with =FILTER instead of OP the
// effect behind it happens once with X = the matching permanents those players control
const aplFits=(p,f,q,it)=>mayAim(p,q,it)&&(f.a[1]!=='O'||q!==p);
const aplSum=f=>f.a[2][0]==='='?f.a[2].slice(1):null;
const aplOne=(f,q)=>({tr:f.tr,op:f.a[2],a:f.a.slice(3),tf:q.i});
function aimSeats(p,f,it){
  const n=numAI(f.a[0],p,it)||0,F=aplSum(f),L=alive().filter(q=>aplFits(p,f,q,it));
  if(F)return L.map(q=>[q,q.bf.filter(i=>fit(i,F,q)).length]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]).slice(0,n).map(x=>x[0]);
  return L.filter(q=>(q===p)===['D','H','mnf'].includes(f.a[2])).sort((x,y)=>threat(y)-threat(x)).slice(0,n);
}
// mco,COUNT,FILTER,CHOICE: target creatures become a copy of one on the battlefield that is chosen on resolution
const mcoBest=(p,f)=>all().filter(i=>fit(i,f.a[2]||'Creature',p)&&!(card(i).leg&&i.c===p.i)).sort((x,y)=>val(y)-val(x))[0];
// how many targets a computer player has for a spell that costs more for each one (N:kk,…,s)
function spellTargets(p,i,c){
  const L=aim(p,c.fx.filter(f=>f.tr==='S').map(f=>({...f})),{id:-1,p:p.i,c:{...i},kick:8,x:0});
  return Math.max(1,...L.map(f=>f.tgs?.length||1));
}
// bcp: the permanent to copy
const copyTarget=(p,f,i,self)=>!(f.a[4]!=='M'&&i.id===self)&&(f.a[1]!=='Y'||i.c===p.i)&&(f.a[1]!=='O'||i.c!==p.i)&&(i.c===p.i||!has(i,'X'))&&(!f.a[0]||fit(i,f.a[0],p));
// what becoming a copy of i is worth to a computer player
function copyGain(p,f,i,self){
  if(f.a[4]==='M')return all().filter(x=>x!==i&&fit(x,f.a[5],p)).reduce((s,x)=>s+(val(i)-val(x))*(x.c===p.i?1:-1),0);
  const me=byId(self),c=card(i),X=(f.a[3]||'').split('+');
  // a second legend with that name would cost one of the two
  if(c.leg&&!X.includes('nl')&&!X.includes('nm')&&p.bf.some(x=>x.id!==self&&card(x).leg&&card(x).n===c.n))return-1;
  return me?val(i)-val(me):0;
}
function copyAim(p,f,it){
  let best=null,top=.3;
  for(const i of all())if(copyTarget(p,f,i,it?.id)&&!prot(i,it)){const v=copyGain(p,f,i,it?.id);if(v>top){top=v;best=i}}
  return best;
}
const lookHandOk=(p,f,q)=>!!q&&!q.dead&&mayAim(p,q)&&(q!==p||f.a[0]!=='O');
// "Choose three. You may choose the same mode more than once" (N:mx,3,r; N:mx,4,ru for "up to four"): the best mode
// again and again, each time with the targets that are still free.
function repeatModes(p,M,[count,kind],it){
  const L=[],used=[];
  for(let k=0;k<+count;k++){
    const free=M.map(g=>g.map(f=>({...f,m:0,...(used.length&&'KS'.includes(f.op)?{no:[...used]}:{})})));
    const scores=free.map(g=>g.reduce((a,f)=>a+fxScore(p,f,it),0)),j=scores.indexOf(Math.max(...scores));
    if(kind==='ru'&&k&&scores[j]<=0)break;
    for(const f of free[j])if(f.op==='K'){const b=bestTarget(p,f,it);if(b)used.push(b.i.id)}
    L.push([j,free[j]]);
  }
  return L.sort((a,b)=>a[0]-b[0]).flatMap(x=>x[1]);
}
function aim(p,fs,it){ // the AI picks targets
  // "sacrifice any number of creatures. Damage equal to …": the number it will choose decides which targets are worth it
  const any=fs.find(f=>f.op==='mny');
  if(any&&cxo(it).mn==null){const b=mnyBest(p,any,it?.c?.k!=null?it.c:byId(it?.id)||(it?.k!=null?it:it?.self)||null,it);if(b)cxo(it).mn=b.n;try{return aim0(p,fs,it)}finally{delete cxo(it).mn}}
  return aim0(p,fs,it);
}
function aim0(p,fs,it){
  for(const f of fs)if(f.op==='ncO'&&f.a[0]==='T'&&f.tf==null)f.tf=topT(p).i;
  redirectAim(p,fs,it);
  for(const f of fs)if(f.op==='pvn'&&f.a[0]!=='Y'&&f.a[0]!=='S'&&!f.a[7]&&f.a[1]!=='0'){const inC=i=>i.dmg>0||!!G.cb?.atks.some(x=>x.id===i.id)||Object.values(G.cb?.bl||{}).some(b=>b.includes(i.id));const c=p.bf.filter(i=>matches(i,f.a[0])&&(card(i).cr||f.a[2])&&(!f.a[2]||fit(i,f.a[2],p))&&!prot(i,it)&&inC(i)).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id;else if(f.a[0].includes('f'))f.tf=p.i}
  const r=fs.filter(f=>!f.m).map(f=>({...f})),M=[];for(const f of fs){if(f.m===1)M.push([f]);else if(f.m===2&&M.length)M.at(-1).push(f)}
  const me0=it?.id!=null&&byId(it.id),mu1=me0&&card(me0).fx.some(f=>f.op==='mxu')?me0:null;if(mu1){const U=modesUsed(mu1);for(let k=M.length;k--;)if(U.includes(modeKey(M[k][0])))M.splice(k,1)}
  const pw=M.length&&srcC(it)?.fx.find(f=>f.op==='pw')?.a.map(Number);
  if(pw){let best=[0,[]];const S=M.map(g=>g.reduce((a,f)=>a+fxScore(p,f,it),0)),go=(k,rest,sum,L)=>{if(sum>best[0])best=[sum,L];for(let j=k;j<M.length;j++)if(pw[j+1]<=rest&&S[j]>0)go(j,rest-pw[j+1],sum+S[j],[...L,j])};go(0,pw[0],0,[]);for(const j of best[1])r.push(...M[j].map(f=>({...f,m:0})))}
  else if(M.length&&srcC(it)?.fx.find(f=>f.op==='mx')?.a[1])r.push(...repeatModes(p,M,srcC(it).fx.find(f=>f.op==='mx').a,it));
  else if(M.length){const c=srcC(it),x=c?.fx.find(f=>f.op==='mx')?.a[0],mx=modeCount(x,p,c&&{id:it?.id},it,M.length),b=M.map(g=>[g.reduce((a,f)=>a+fxScore(p,f,it),0),g]).sort((a,b)=>b[0]-a[0]);b.slice(0,mx).forEach(([s,g],k)=>{if(!k||s>1.5||(x==='2'&&k<2)||(x==='e'||x==='k')&&it?.kick){if(mu1)muAdd(mu1,g[0]);r.push(...g.map(f=>({...f,m:0})))}})}
  // Select before resolution so both instructions refer to the same object.
  if(r.length===2&&r[1].needsTarget){
    const f=r[0];
    if(f.op==='t')f.tg=foes(p).flatMap(q=>q.bf)
      .filter(i=>matches(i,f.a[0])&&fit(i,f.a[1],p)&&!has(i,'X')&&!prot(i,it))
      .sort((a,b)=>Number(!!a.tap)-Number(!!b.tap)||val(b)-val(a))[0]?.id;
    if(f.op==='J')f.tg=reanT(p,f,null,it)?.id;
    if(f.op==='h')f.tg=p.gy.filter(i=>fit(i,f.a[1],p)).sort((a,b)=>hv(p,b)-hv(p,a))[0]?.id;
  }
  const others=r.some(otherTarget),bites=r.some(f=>(f.op==='F'||f.op==='mbk')&&f.a[0]==='Z');
  for(const f of r){
    if(others&&otherTarget(f)){ // "another target": the earlier targets take the place of the word
      const L=r.slice(0,r.indexOf(f)).flatMap(aimsOf),ids=L.filter(x=>typeof x==='number'&&x>=0).join('_')||'0';
      f.a=f.a.map(x=>typeof x==='string'?x.replace(/(^|[./])ntg(?=$|[./])/g,(_,s)=>s+'nis_'+ids):x);
      f.nop=L.filter(x=>typeof x==='string').map(x=>+x.slice(1));
    }
    if((others||bites)&&f.op==='p'&&!f.a[3]&&!f.a[5]&&f.tg==null){ // known to the later parts before it resolves
      const away=weakens(f.a),filter=dynF(f.a[4],p,it),L=(away?foes(p).flatMap(q=>q.bf):p.bf).filter(i=>card(i).cr&&(!filter||fit(i,filter,p))&&!prot(i,it)&&(!away||!has(i,'X')));
      f.tg=L.sort((x,y)=>bites&&pow(y)-pow(x)||val(y)-val(x))[0]?.id??-1;
      continue;
    }
    if(f.op==='K'&&/^[Ee]$/.test(f.a[6]||'')){const b=blinkTarget(p,f,it);if(b)f.tg=b.i.id}
    else if(f.op==='p'&&f.a[5]){
      // up to N targets
      const n=numAI(f.a[5],p,it)||0,filter=dynF(f.a[4],p,it),away=weakens(f.a);
      f.tgs=(away?foes(p).flatMap(q=>q.bf):p.bf).filter(i=>card(i).cr&&(!filter||fit(i,filter,p))&&!prot(i,it)&&(!away||!has(i,'X')))
        .sort((x,y)=>val(y)-val(x)).slice(0,n).map(i=>i.id);
      f.tg=f.tgs[0]??-1;
    }
    else if(f.op==='p'&&!f.a[3]&&!f.a[4]&&r.some(g=>g.op==='sj'&&/^#\d/.test(g.a[0]))){
      // the pumped creature is dealt damage afterwards: one of theirs that dies, else one of yours that survives
      const n=+r.find(g=>g.op==='sj').a[0].slice(1),left=i=>tou(i)-(i.dmg||0)+(+f.a[1]||0);
      const L=all().filter(i=>card(i).cr&&!prot(i,it)&&(i.c===p.i?left(i)>n:!has(i,'X')&&left(i)<=n));
      f.tg=L.sort((x,y)=>(y.c!==p.i)-(x.c!==p.i)||val(y)-val(x))[0]?.id??-1;
    }
    else if(f.op==='K'){const t=bestTarget(p,f,it);if(f.a[0].includes('f')&&f.a[1][0]==='#'){const n=numAI(f.a[1].slice(1),p,it),Q=foes(p).filter(q=>mayAim(p,q,it)&&!f.nop?.includes(q.i)),q=Q.find(q=>q.life<=n);if(q||!t)f.tf=(q||(f.nop?.length?Q[0]:topT(p,it)))?.i}if(t&&f.tf==null&&f.a[2]==='eo'){const g={...f,a:[...f.a]};g.a[2]='1';f.tgs=[];for(const q of foes(p)){const y=bestTarget(p,g,it,i=>i.c===q.i);if(y)f.tgs.push(y.i.id)}f.tg=f.tgs[0]??null;if(!f.tgs.length)f.tgs=null}else if(t&&f.tf==null){f.tg=t.i.id;const k=numAI(f.a[2]||'1',p,it);if(k===0)f.tg=-1;if(k>1){f.tgs=[f.tg];while(f.tgs.length<k){const y=bestTarget(p,{...f,no:f.tgs},it);if(!y)break;f.tgs.push(y.i.id)}}}}
    else if(f.op==='S'){const t=bestTarget(p,{a:[f.a[0],'x','1','',f.a[2]||'']},it);if(t)f.tg=t.i.id;if(t&&f.a[3]&&!/^[ef]o$/.test(f.a[3])){const k=numAI(f.a[3],p,it)||0;f.tgs=[];for(let y=t;y&&f.tgs.length<k;y=bestTarget(p,{a:[f.a[0],'x','1','',f.a[2]||''],no:f.tgs},it))f.tgs.push(y.i.id)}else if(t&&f.a[3]){f.tgs=[];for(const q of foes(p)){const y=bestTarget(p,{a:[f.a[0],'x','1','',f.a[2]||'']},it,i=>i.c===q.i);if(y)f.tgs.push(y.i.id)}}}
    else if(f.op==='ru'&&/^T/.test(f.a[0]))f.tf=topT(p,it).i;
    else if(f.op==='ply'&&/^T/.test(f.a[0])&&r.some(g=>followsPlayer(g))){
      // "draw a card for each tapped creature target opponent controls": the player who gives the most
      f.tf=alive().filter(q=>mayAim(p,q,it)&&(q!==p||!foeOnly(f))).map(q=>[q,followWorth(p,r,it,q)-(q===p?.5:0)]).sort((x,y)=>y[1]-x[1])[0]?.[0].i}
    else if((f.op==='ply'||f.op==='xfc'||f.op==='xpl'||f.op==='xcn'||f.op==='hcf'||f.op==='gcm'||f.op==='dnt'&&f.a[1]==='T')&&/^T/.test(f.a[f.op==='dnt'?1:0])){f.tf=foes(p).filter(q=>mayAim(p,q)).map(q=>[q,f.op==='gcm'?massControlGain(p,{...f,tf:q.i},it):f.op==='hcf'?q.hand.length:['xfc','xpl','xcn'].includes(f.op)?q.lib.length:-threat(q)]).sort((x,y)=>y[1]-x[1])[0]?.[0].i}
    else if(f.op==='dnt'&&f.a[0]==='T')f.tg=p.bf.filter(i=>(!f.a[2]||fit(i,f.a[2],p))&&!prot(i,it)).sort((x,y)=>val(x)-val(y))[0]?.id??-1;
    else if(aimsAtPlayer(f))f.tf=lifeAim(p,f,it)?.i;
    else if(['gwk','rsk','cgh'].includes(f.op)||f.op==='xp'&&f.a[1]==='T')f.tf=topT(p,it).i;
    else if(f.op==='bpt'&&f.a[2]==='T'){const small=+f.a[0]<=2,c=(small?foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&powR(i)>+f.a[0]&&(!f.a[3]||fit(i,f.a[3],p))).sort((x,y)=>val(y)-val(x)):p.bf.filter(i=>card(i).cr&&!prot(i,it)&&powR(i)<+f.a[0]&&(!f.a[3]||fit(i,f.a[3],p))).sort((x,y)=>powR(x)-powR(y)))[0];if(c)f.tg=c.id}
    else if(f.op==='wt'){const L=f.a[0]==='p'?p.bf.filter(i=>card(i).cr&&!prot(i,it)&&!(+f.a[2]<0&&tou(i)+ +f.a[2]<=0)):foes(p).flatMap(q=>q.bf),b=L.filter(i=>matches(i,f.a[4]||'c')&&(!f.a[5]||fit(i,f.a[5],p))&&(f.a[0]!=='f'||!i.tap)&&(i.c===p.i||!has(i,'X'))).sort((x,y)=>val(y)-val(x))[0];if(b)f.tg=b.id}
    else if(f.op==='lac'){const me=byId(it?.id),c=me&&foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&tou(i)-(i.dmg||0)<=pow(me)).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='cdm'){const c=cdmAim(p,f,it);if(c)f.tg=c.id}
    else if(f.op==='xse'&&f.a[0]==='T'){const c=p.bf.filter(i=>card(i).cr&&!prot(i,it)&&i.id!==it?.id&&fl(i,'e').length).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='zfk'&&f.a[0]==='T'){const c=p.bf.filter(i=>card(i).cr&&!prot(i,it)&&i.id!==it?.id).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='nrt'){const c=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')).sort((x,y)=>(y.rg?10:0)+val(y)-(x.rg?10:0)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='nby'){const c=(G.cb?G.cb.atks.map(a=>byId(a.id)).filter(i=>i&&i.c!==p.i):foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr)).filter(i=>(!f.a[1]||fit(i,f.a[1],p))&&!has(i,'X')&&!prot(i,it)).sort((x,y)=>pow(y)-pow(x))[0];if(c)f.tg=c.id}
    else if(f.op==='cbt'&&f.a[1]==='T'){const L=orderAim(p,f,it);if(f.a[4])f.tgs=L.map(i=>i.id);f.tg=L[0]?.id??-1}
    else if(f.op==='gd'&&f.a[0]==='T'&&f.a[3]&&!eachFoe(f)){const L=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&(!f.a[1]||fit(i,f.a[1],p))&&!has(i,'X')&&!prot(i,it)&&!goaders(i).includes(p.i)).sort((x,y)=>pow(y)-pow(x)).slice(0,f.a[3]==='*'?99:numAI(f.a[3],p,it)||0);f.tgs=L.map(i=>i.id);f.tg=L[0]?.id??-1}
    else if(f.op==='mbk'){const me=f.a[0]==='Z'?byId(r.slice(0,r.indexOf(f)).filter(g=>g.tg!=null).at(-1)?.tg):byId(f.a[0]==='J'?it?.subj?.id:it?.id),c=me&&foes(p).flatMap(q=>q.bf).filter(i=>i!==me&&card(i).cr&&(!f.a[2]||fit(i,f.a[2],p))&&!i.tap&&!has(i,'X')&&pow(me)>=tou(i)).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='cn'&&f.a[1]==='T'){ // the creature that gets most out of a counter
      const n=f.a[3]?numAI(f.a[3],p,it)||0:1,L=n?p.bf.filter(i=>card(i).cr&&(!f.a[2]||fit(i,f.a[2],p))&&!prot(i,it)).sort((x,y)=>canAtk(y)-canAtk(x)||val(y)-val(x)).slice(0,n).map(i=>i.id):[];
      f.tg=L[0]??-1;
      if(L.length>1)f.tgs=L;
    }
    else if(f.op==='nbk'&&f.a[1]==='T'){const c=p.bf.filter(i=>card(i).cr&&(!f.a[4]||fit(i,f.a[4],p))&&!prot(i,it)&&f.a[5]!=='O').sort((x,y)=>(canAtk(y)||isAtkE(y))-(canAtk(x)||isAtkE(x))||pow(y)-pow(x))[0];if(c)f.tg=c.id}
    else if(f.op==='nbs'){const c=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&(!f.a[0]||fit(i,f.a[0],p))&&!i.tap&&!has(i,'X')).sort((x,y)=>tou(y)-tou(x))[0];if(c)f.tg=c.id}
    else if(f.op==='lkw'&&!f.a[1]){const c=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&[...f.a[0]].some(k=>has(i,k))&&!has(i,'X')).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='nbl'){const n=numAI(f.a[0]||'1',p,it)||1;if(n>1){f.tgs=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!i.tap&&!has(i,'X')).sort((x,y)=>pow(y)-pow(x)).slice(0,n).map(i=>i.id);if(f.tgs[0]!=null)f.tg=f.tgs[0]}else{const t=bestTarget(p,{a:['c','x']},it);if(t)f.tg=t.i.id}}
    else if(f.op==='mvc'){const k=moveTargets(f);if(k){const {ids}=moveAim(p,f,it);if(k===1)f.tg=ids[0]??-1;else f.tgs=ids}}
    else if(['rca','eck'].includes(f.op)&&f.a[0][0]==='T'){const b=counterAim(p,f,it);if(b.tf!=null)f.tf=b.tf;else f.tg=b.tg}
    else if(f.op==='pcs'&&f.a[1]==='T')f.tg=recountAim(p,f,it).tg;
    else if(f.op==='swc'){const {ids}=swapAim(p,f,it);if(f.a[0]==='S')f.tg=ids[0]??-1;else f.tgs=ids}
    else if(f.op==='eqa'){const {ids,eh}=attachAim(p,f,it);f.eh=eh;if(f.a[0]==='S'||f.a[0]==='J'||/^[SJE]$/.test(f.a[1])&&f.a[2]!=='*')f.tg=ids[0]??-1;else f.tgs=ids}
    else if(f.op==='swp'&&f.a[0]==='T'){const t=swpT(p);if(t)f.tg=t.id}
    else if(f.op==='bku'){const me=it?.id!=null&&byId(it.id),L=p.bf.filter(i=>card(i).cr&&i.id!==me?.id&&!i.sick&&!i.tap).sort((x,y)=>pow(y)-pow(x));f.tg=(G.active===p.i&&L[0]?L[0]:me||L[0])?.id} // backup: on a creature that can still attack this turn, else on itself
    else if((f.op==='frp'||f.op==='emb')&&f.a[1]==='T')f.tf=topT(p,it).i;
    else if(f.op==='spm'&&f.a[2]==='T')f.tf=f.a[0]==='poison'?foes(p).filter(q=>mayAim(p,q)).sort((x,y)=>(y.pm?.poison||0)-(x.pm?.poison||0)||threat(y)-threat(x))[0]?.i:p.i;
    else if(f.op==='bcp'&&(f.a[4]||'')[0]!=='J')f.tg=copyAim(p,f,it)?.id??-1;
    else if(f.op==='cln'&&f.a[2]==='t'){const c=all().filter(i=>i.id!==it?.id&&fit(i,f.a[0],p)&&(i.c===p.i||!has(i,'X'))&&!prot(i,it)).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='at'&&f.tg==null&&!f.a[0]){const me=it?.id!=null&&byId(it.id);if(me&&card(me).t.includes('Equipment')){const x=p.bf.filter(i=>card(i).cr&&i.id!==me.id&&canEquip(i,me)).sort((a,b)=>val(b)-val(a))[0];if(x)f.tg=x.id}}
    else if(f.op==='bcr'){if(f.a[0][0]==='T'){const c=becomeAim(p,f,it),n=+f.a[0].slice(1)||1;if(c){f.tg=c.id;if(n>1)f.tgs=[c,...p.bf.filter(i=>i!==c&&becomesFit(p,f,i)&&!card(i).cr&&!i.tap&&(!i.sick||(f.a[2]||'').includes('H'))&&!prot(i,it))].slice(0,n).map(i=>i.id)}}}
    else if(f.op==='tdn'&&/^[T*]$/.test(f.a[0])){
      const L=all().filter(i=>downFits(p,f,i)&&!prot(i,it)).map(i=>[i,downWorth(p,i,f.a[2])]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).map(x=>x[0].id);
      f.tg=L[0]??-1;if(f.a[0]==='*')f.tgs=L;
    }
    else if(f.op==='pil'&&f.a[0]==='c')f.tg=p.bf.filter(i=>card(i).cr&&!card(i).leg&&fit(i,'nontoken.own',p)&&!prot(i,it)).sort((x,y)=>val(x)-val(y))[0]?.id??-1;
    else if(f.op==='pil'&&f.a[0]==='T')f.tf=alive().filter(q=>mayAim(p,q,it)).sort((x,y)=>y.gy.filter(i=>card(i).cr).length-x.gy.filter(i=>card(i).cr).length)[0]?.i;
    else if(f.op==='lkd'&&f.a[0]==='T')f.tg=all().find(i=>i.vr==='fd'&&i.c!==p.i&&!has(i,'X')&&!prot(i,it))?.id??-1;
    else if(f.op==='lkd'&&f.a[0]==='P')f.tf=foes(p).find(q=>mayAim(p,q,it))?.i;
    else if(f.op==='tup'&&f.a[0]==='T'){const c=p.bf.filter(i=>canTurnUp(i)&&(!f.a[1]||fit(i,f.a[1],p))&&(f.a[2]!=='c'||dbk(i.k0||i.k).cr)).sort((x,y)=>val({...y,vr:null})-val({...x,vr:null}))[0];if(c)f.tg=c.id}
    else if(f.op==='itr'&&f.a[0]==='T'){const c=p.bf.filter(isIncubator).sort((x,y)=>(y.p1||0)-(x.p1||0))[0];if(c)f.tg=c.id}
    else if(f.op==='tgp'){const c=grantAim(p,f,it);if(c)f.tg=c.id;if(c&&f.a[2]==='lock'&&+f.a[3]>1)f.tgs=all().filter(i=>i.c!==p.i&&grantTarget(p,f,i,it?.id)&&!prot(i,it)).sort((x,y)=>val(y)-val(x)).slice(0,+f.a[3]).map(i=>i.id)}
    else if(f.op==='lookHand')f.tf=foes(p).filter(q=>mayAim(p,q,it)).sort((a,b)=>threat(b)-threat(a))[0]?.i;
    else if(f.op==='shuffleGY'&&f.a[0]==='T')f.tf=foes(p).find(q=>mayAim(p,q,it))?.i;
    else if(f.op==='G'&&f.a[0]==='1'){const L=gyAim(p,f,it).map(i=>i.id);f.tg=L[0]??-1;if(gyCount(f)!=='1')f.tgs=L}
    else if(f.op==='G'&&!'AOYU'.includes(f.a[0])){const L=foes(p),q=L.sort((a,b)=>gv(b)-gv(a))[0];if(q)f.tf=q.i}
    else if(ctWho(f)==='T'){const L=ctAim(p,f,it),k=f.op==='P'?numAI(f.a[3]||'1',p,it):f.op==='ct'&&f.a[5]?numAI(f.a[5],p,it):f.op==='dbc'&&f.a[2]?numAI(f.a[2],p,it):1;if(k<1)f.tg=-1;else if(L[0]){f.tg=L[0].id;if(k>1&&L.length>1&&f.a[4]!=='d')f.tgs=L.slice(0,k).map(i=>i.id)}}
    else if(f.op==='P'&&f.a[1]==='G')f.tf=f.a[0][0]==='-'?topT(p,it).i:p.i;
    else if(f.op==='D'&&f.a[1]==='T'&&f.a[2]!=='Y'){
      // "target player draws": the computer itself, unless that would empty its library
      f.tf=!foeOnly(f)&&p.lib.length>(numAI(f.a[0],p,it)||0)?p.i:foes(p).filter(q=>mayAim(p,q,it)).sort((a,b)=>threat(a)-threat(b))[0]?.i;
    }
    else if(eachFoe(f)){
      f.tgs=[];
      for(const q of foes(p)){const i=eachFoeAim(p,f,it,q);if(i)f.tgs.push(i.id)}
      f.tg=f.tgs[0]??-1;
    }
    else if(f.op==='apc'&&/^T/.test(f.a[2]))f.tf=boardAim(p,f,it,r)?.i;
    else if(f.op==='t'&&f.a[2]){
      f.tgs=foes(p).flatMap(q=>q.bf).filter(i=>matches(i,f.a[0])&&fit(i,f.a[1],p)&&!has(i,'X')&&(!i.tap||f.a[3]==='freeze')&&!prot(i,it))
        .sort((a,b)=>val(b)-val(a)).slice(0,numAI(f.a[2],p,it)||0).map(i=>i.id);
    }
    else if(f.op==='ut'&&f.a[1])f.tgs=p.bf.filter(i=>fit(i,f.a[0],p)&&!prot(i,it)&&(i.tap||r.some(g=>g.op==='ech')))
      .sort((x,y)=>(y.tap||0)-(x.tap||0)||(card(y).mana?1:0)-(card(x).mana?1:0)||val(y)-val(x)).slice(0,numAI(f.a[1],p,it)||0).map(i=>i.id);
    else if(f.op==='cp'&&f.a[9]&&/^[AT]$/.test(f.a[0]))f.tgs=(f.a[0]==='A'?all():p.bf).filter(i=>fit(i,dynF(f.a[1],p,it),p)&&!prot(i,it)&&(i.c===p.i||!has(i,'X')))
      .sort((x,y)=>val(y)-val(x)).slice(0,numAI(f.a[9],p,it)||1).map(i=>i.id);
    else if(f.op==='apl')f.tgs=aimSeats(p,f,it).map(q=>'p'+q.i);
    else if(f.op==='mco'){const best=mcoBest(p,f);f.tgs=best?p.bf.filter(i=>i!==best&&fit(i,f.a[1]||'Creature',p)&&!prot(i,it)&&val(i)+1<val(best)).sort((x,y)=>val(x)-val(y)).slice(0,numAI(f.a[0],p,it)||0).map(i=>i.id):[]}
    else if(f.op==='e'&&f.a[3]){ // several: tokens would be gone, so only what does something on entering
      const filter=dynF(f.a[2]||'Creature',p,it),n=f.a[3]==='*'?99:numAI(f.a[3],p,it);
      const L=p.bf.filter(i=>!isTok(i)&&fit(i,filter,p)&&!prot(i,it)&&(fl(i,'e').length||i.o!==p.i&&/y/.test(f.a[4]||'')))
        .sort((a,b)=>fl(b,'e').length-fl(a,'e').length||val(b)-val(a)).slice(0,n);
      if(/m/.test(f.a[4]||'')&&L.length&&L.length<n) // exactly that many: filled up with what loses least, else nothing
        L.push(...p.bf.filter(i=>!isTok(i)&&!L.includes(i)&&fit(i,filter,p)&&!prot(i,it)&&!atts(i).length).sort((a,b)=>val(a)-val(b)).slice(0,n-L.length));
      if(L.length&&(!/m/.test(f.a[4]||'')||L.length===n))f.tgs=L.map(i=>i.id);else f.tg=-1;
    }
    else if(f.op==='e'&&f.a[2]){
      const filter=dynF(f.a[2],p,it);
      f.tg=p.bf.filter(i=>(!card(i).land||card(i).cr&&/\bCreature\b/.test(f.a[2])||/\bLand\b|^(Permanent|oth)\b/.test(f.a[2]))&&fit(i,filter,p)&&!prot(i,it))
        .sort((a,b)=>fl(b,'e').length-fl(a,'e').length||val(b)-val(a))[0]?.id;
    }
    else if(f.op==='fz'){const t=bestTarget(p,{a:f.a[1]?['caepl','x','1','',f.a[1]]:['c','x']},it);if(t)f.tg=t.i.id}
    else if(f.op==='H'&&f.a[1]==='T')f.tf=foeOnly(f)?foes(p).filter(q=>mayAim(p,q,it)).sort((a,b)=>threat(a)-threat(b))[0]?.i:p.i;
    else if(f.op==='O'&&f.a[2]==='T')f.tf=!foeOnly(f)?p.i:foes(p).filter(q=>mayAim(p,q,it)).sort((a,b)=>threat(a)-threat(b))[0]?.i;
    else if((f.op==='L'||f.op==='E'||f.op==='Q'||f.op==='I')&&f.a[WI[f.op]]==='T')f.tf=f.op==='L'?(foes(p).find(q=>q.life<=numAI(f.a[0],p,it)&&mayAim(p,q,it))||topT(p,it)).i:topT(p,it).i;
  }
  return r;
}
const gv=q=>q.gy.filter(i=>card(i).cr).reduce((a,i)=>a+val(i),0);
const top=p=>[...foes(p)].sort((a,b)=>threat(b)-threat(a))[0]||p,topT=(p,it)=>[...foes(p)].filter(q=>mayAim(p,q,it)).sort((a,b)=>threat(b)-threat(a))[0]||top(p);
const whoP=(w,p,f,it)=>w==='O'?foes(p):w==='E'?foes(p).filter(q=>q.i!==(it?.def??it?.xc)):w==='A'?alive():w==='Y'?[p]:w==='P'?[G.players[it?.xc??G.active]].filter(q=>q&&!q.dead):w==='X'?[G.players[it?.xc??it?.subj?.c??-1]].filter(Boolean):w==='F'?[G.players[it?.def??-1]].filter(Boolean):w==='J'?[lastChosen(it)].filter(q=>q&&!q.dead)/* the player chosen as the source entered */:w==='S'?[G.players[byId(it?.id)?.c??-1]].filter(Boolean)/* the controller of the source, whoever activated it (Xantcha) */:w==='U'?[G.players[cxo(it).tp??p.i]]:w==='V'?[G.players[cxo(it).tp??cxo(it).tg?.c??-1]].filter(q=>q&&!q.dead):w==='W'?[G.players[cxo(it).tg?.o??-1]].filter(q=>q&&!q.dead):w==='Z'?[G.players[cxo(it).tg?.c??it?.targetController??-1]].filter(Boolean):f.tf!=null?[G.players[f.tf]]:[];
// n overrides the number (you can adjust it)
const MI={v:(f,p,it)=>.35*numAI(f.a[0],p,it),w:(f,p,it)=>.3*numAI(f.a[0],p,it),Z:()=>10,nu:f=>f.a[0]==='D'&&f.a[3]!=='C'?1.8*f.a[1]:0,hi:()=>1,im:(f,p,it)=>-.6*numAI(f.a[0],p,it),lvu:()=>1.5,slv:()=>1,dg:f=>f.a[2]==='hand'?.9:0,pk:()=>.9,sus:()=>2,hx:()=>1,U:f=>f.a[0]==='t'?2.2:f.a[0]==='x'?2.4:0};
let AD=0;
// regeneration and goad: who is affected. a[0]: '' this card, T target (a[1] filter, a[2] 'o' = another), Z the earlier target, X the attached creature, A each of yours (a[1]), O each creature opponents control (goad)
const rgAt=i=>(G.cb?.atks.some(a=>a.id===i.id)||Object.values(G.cb?.bl||{}).some(L=>L.includes(i.id))?3:0)+(i.dmg||0)/Math.max(1,tou(i))+val(i)*.1;
function rgWho(f,p,src,t,X){const a=f.a,me=byId(src?.id);switch(a[0]||''){
  case'':return me?[me]:[];case'Z':{const i=byId(X.tg?.id)||me;return i?[i]:[]}case'X':{const i=me&&byId(me.at);return i?[i]:[]}
  case'A':return p.bf.filter(i=>fit(i,a[1]||'Creature',p));
  case'T':{if(t)return[t];if(!p.ai)return[];const L=p.bf.filter(i=>fit(i,a[1]||'Creature',p)&&!(a[2]==='o'&&i.id===src?.id)).sort((x,y)=>rgAt(y)-rgAt(x));return L.slice(0,1)}}return[]}
function gdWho(f,p,src,t,X,it){const a=f.a;switch(a[0]){
  case'Z':{const i=byId(X.tg?.id);return i&&card(i).cr?[i]:[]}
  case'O':return foes(p).flatMap(q=>q.bf.filter(i=>card(i).cr&&fit(i,a[1]||'Creature',q)));
  case'U':return(G.players[X.tp??-1]?.bf||[]).filter(i=>card(i).cr); // each creature of the target player named before (ply,T)
  case'A':return all().filter(i=>card(i).cr&&(!a[1]||fit(i,a[1],p)));
  case'K':return(X.made||[]).map(byId).filter(i=>i&&card(i).cr);case'S':case'J':{const i=byId(a[0]==='S'?src?.id:it?.subj?.id);return i&&card(i).cr?[i]:[]}
  case'T':{if(f.tgs)return f.tgs.map(byId).filter(i=>i&&card(i).cr&&(!a[1]||fit(i,a[1],p)));if(t)return card(t).cr?[t]:[];if(!p.ai||a[2]==='eo'||a[3])return[];const L=foes(p).flatMap(q=>q.bf.filter(i=>card(i).cr&&fit(i,a[1]||'Creature',q)&&!has(i,'X')&&!goaders(i).includes(p.i))).sort((x,y)=>pow(y)-pow(x));return L.slice(0,1)}}return[]}
// goad: until the goading player's next turn the creature attacks each combat if able, and attacks someone other than the goaders if able
function goad(i,by){if(!(i.gd||[]).includes(by))(i.gd??=[]).push(by)}
const goaders=i=>[...(i.gd||[]),...lastingGoaders(i),...atts(i).filter(s=>card(s).fx.some(f=>f.op==='A'&&f.tr==='N'&&(f.a[3]||'').includes('g'))).map(s=>s.c)];
// i.mst: attacks that player this turn if able (encore)
const mustAtk=i=>!!i.gd?.length||(!!i.gdp||goadRules().length>0)&&lastingGoaders(i).length>0||i.mst?.t===G.turns||locked(i,'g')||has(i,'A');
// defenders a goaded creature may attack: players who did not goad it, if there are any
const goadDefs=(i,F0)=>{const F1=F0.filter(q=>!nay(i,q.i)),must=i.mst?.t===G.turns&&F1.filter(q=>q.i===i.mst.d),F=must&&must.length?must:F1,g=goaders(i),L=F.filter(q=>!g.includes(q.i));return L.length?L:F};
// voting. a = [w (will of the council: the option with more votes, ties go to the second) or d (council's dilemma: each option once per vote), word 1, word 2, commands 1, commands 2]; commands are separated by § with commas written as @
const voteFx=x=>x?x.split('§').map(y=>parseFx('S:'+sh2(y))):[];
function voteAI(q,p,src,A,B){
  if(G.sim){const sc=F=>F.reduce((s,f)=>s+fxScore(p,f,{}),0)*(q===p?1:-1);return sc(A)>=sc(B)?0:1}
  const ev=F=>sim(q,Q=>{const P=G.players[p.i],s=byId(src.id)||src;for(const f of F)apply(f,P,s,undefined,{g:G.nid++});flush();return evalS(Q)})??0;return ev(A)>=ev(B)?0:1}
// voting for permanents (Council's Judgment: S:vtp,x,FILTER exiles the most voted; Trap the Trespassers: S:vtp,stun,FILTER puts that many stun counters)
function vtpAI(q,p,F){const L=all().filter(i=>i.c!==p.i&&fit(i,F,p));if(!L.length)return null;const O=L.filter(i=>i.c!==q.i);return O.length?O.sort((x,y)=>val(y)-val(x))[0]:L.sort((x,y)=>val(x)-val(y))[0]}
function vtpRun(p,src,a,sn){const F=a[1]||'nonLand';if(!all().some(i=>i.c!==p.i&&fit(i,F,p)))return;const v={p:p.i,m:a[0],F,V:{},n:0,sn,L:[]},hum=[];
  for(const q of[p,...alive().filter(q=>q!==p)]){const k=1+stat(q,'vx').length;if(q.ai){const i=vtpAI(q,p,F);if(i){v.V[i.id]=(v.V[i.id]||0)+k;v.L.push(`${q.name}: ${card(i).n}${k>1?' ×'+k:''}`)}}else hum.push(q)}
  if(!hum.length)return vtpEnd(v);const id=G.nid++;(G.vt??={})[id]=v;v.n=hum.length;for(const q of hum)q.tr.push({id:G.nid++,s:src.id,n:sn,src:{...src},f:{tr:'S',op:'vtc',a:[String(id),String(p.i),F]},it:{}})}
function vtpEnd(v){const p=G.players[v.p];if(!p||p.dead)return;const E=Object.entries(v.V).filter(([id])=>byId(+id));log(p.i,`${v.sn}: the votes are ${v.L.join(', ')||'none'}.`);if(!E.length)return;
  if(v.m==='x'){const mx=Math.max(...E.map(e=>e[1]));for(const[id,n]of E)if(n===mx){const i=byId(+id);if(i){log(p.i,`${v.sn} exiles ${card(i).n}.`,i.c===HU?'bad':'');move(i,'ex')}}}
  else if(v.m==='stun')for(const[id,n]of E){const i=byId(+id);if(i){put(i,'stun',n);tapAll([i]);log(p.i,`${v.sn}: ${card(i).n} gets ${n} stun counter${n>1?'s':''} and is tapped.`,'q')}}
  sba()}
function voteRun(p,src,a,sn){
  const v={p:p.i,src:{...src},a:[...a],V:[0,0],n:0,sn,L:[]},A=voteFx(a[3]),B=voteFx(a[4]),hum=[];
  for(const q of alive()){const k=1+stat(q,'vx').length;if(q.ai){const c=voteAI(q,p,src,A,B);v.V[c]+=k;v.L.push(`${q.name}: ${a[1+c]}${k>1?' ×'+k:''}`)}else hum.push([q,k])}
  if(!hum.length)return voteEnd(v);const id=G.nid++;(G.vt??={})[id]=v;v.n=hum.length;for(const[q,k]of hum)G.prompts.push({t:'vote',h:q.i,s:sn,vid:id,k,l:[a[1],a[2]],L:[...v.L]})}
function voteCast(P,c){const v=G.vt?.[P.vid];if(!v)return;v.V[c]+=P.k;v.L.push(`${G.players[P.h].name}: ${v.a[1+c]}${P.k>1?' ×'+P.k:''}`);if(--v.n<=0){delete G.vt[P.vid];if(!Object.keys(G.vt).length)delete G.vt;voteEnd(v)}}
function voteEnd(v){const p=G.players[v.p];if(!p||p.dead)return;const src=byId(v.src.id)||v.src,[m,wa,wb]=v.a,A=voteFx(v.a[3]),B=voteFx(v.a[4]);
  log(p.i,`${v.sn}: the vote is ${wa} ${v.V[0]}, ${wb} ${v.V[1]} (${v.L.join(', ')}).`);
  const run=(F,k)=>{for(let j=0;j<k&&!G.over;j++)for(const f of F)apply(f,p,src,undefined,{g:G.nid++})};
  if(m==='w')run(v.V[0]>v.V[1]?A:B,1);else{run(A,v.V[0]);run(B,v.V[1])}sba()}
function apply(f,p,src,n,it){const was=LASTING;LASTING=f.yn&&p?p.i:null;try{return applyEffect(f,p,src,n,it)}finally{LASTING=was}}
function applyEffect(f,p,src,n,it){
  try{return applyEffect0(f,p,src,n,it)}finally{if(p&&!p.ai&&it?.g!=null&&(f.tgs||f.tg!=null||f.tf!=null))(cxo(it).aims??=[]).push(...aimsOf(f))}
}
function applyEffect0(f,p,src,n,it){if(it?.ty!=null&&p&&p.typ!==it.ty){const o=p.typ;p.typ=it.ty;try{return apply(f,p,src,n,it)}finally{p.typ=o}} // a spell's chosen type (cty)
  if(AD>60)throw new Error('Effect nesting exceeded');it??={};if(f.cnd&&FLIP1.test(f.cnd))flipBefore(f,p,src,it);if(f.cnd?.[0]==='>'&&!condKept(f.cnd,p,src,it))return;const S0=SRC,C0=CAUSE;SRC=src;CAUSE=f.by??p.i;if(!AD)G.an=(G.an||0)+1;if(!f.ech&&(f.tgs||f.tg!=null)){noteTargets(f,it,p,src);if(f.a?.[1]==='#xdv')n=undefined} // a share depends on the targets, a number read earlier doesn't know them
  if(G.sim&&p.i===G.me&&MI[f.op])G.mi+=MI[f.op](f,p,it);AD++;try{if(f.tgs&&f.op==='P'&&f.a[4]==='d'){const z=n??num(f.a[0],p,it)??1,L=f.tgs;L.forEach((x,k)=>{const m=Math.floor(z/L.length)+(k<z%L.length?1:0);if(m)apply0({...f,tgs:null,tg:x},p,src,m,it)})}else if(f.tgs&&!NOLOOP.has(f.op))for(const x of f.tgs)apply0({...f,tgs:null,mlt:f.tgs.length>1,...tgo(x)},p,src,f.op==='J'?1:n,it);else apply0(f,p,src,n,it)}finally{AD--;SRC=S0;CAUSE=C0}}
// X.tl: the permanents or cards the last effect with targets had ("those creatures", op ech); X.tn: how many of them are still legal (value xdv)
// Requests 342 and 343: "Return target creature to its owner's hand. If it was tapped, …". Conditions and amounts tw!FILTER
// of the card are answered while the target is still what it was; a later target of the same ability starts anew.
function noteWas(X,i,p,list,f,c=card(i)){
  if(!list||X.tw&&X.tw.id===i.id)return;
  let s='';for(const g of list)if(g.cnd?.includes('tw!')||g.a.some(y=>typeof y==='string'&&y.includes('tw!')))s+=' '+(g.cnd||'')+' '+g.a.join(' ');
  if(f.cnd?.includes('tw!'))s+=' '+f.cnd;
  if(!s)return;
  X.tw={id:i.id};for(const m of s.matchAll(/\btw!([\w.\/]+)/g))X.tw[m[1]]=!!costHit(c,m[1],p,i);
}
function noteTargets(f,it,p,src){const X=cxo(it),L=f.tgs||[f.tg];X.tl=L.filter(x=>typeof x==='number'&&x>=0).map(id=>{const w=where(id);return w?{...info(w.c),o:w.c.o}:null}).filter(Boolean);X.tn=L.filter(x=>{if(typeof x!=='number')return x!=null;const t=byId(x);return t&&!prot(t,src)&&(t.c===p.i||!has(t,'X'))}).length||1}
// Effects that let a computer player pick a creature when none was chosen. tg -1 is a target that is gone (checkTargets):
// then nothing happens, instead of a new pick (CR 608.2b).
const PICKS=new Set(['p','P','F','shc','hi']);
function apply0(f,p,src,n,it){
  if(f.tg===-1&&PICKS.has(f.op))return;
  it??={};if(it.id==null&&src)it.id=src.id;if(G.over)return;let a=f.a;const N=s=>n??(/^t[ng]\./.test(s)?num(s,p,{...it,tf:f.tf}):p.ai?numAI(s,p,it):num(s,p,it)??1),NQ=(s,q)=>n==null&&perPlayer(s)?num(s,q,it)||0:N(s),me=vai(p)?p.name:'You',sn=src?card(src).n:'';
  const t=f.tg!=null?byId(f.tg):null,X=cxo(it);if((f.op==='F'||f.op==='mbk')&&a[0]==='Z')f={...f,me:X.tg?.id};if(f.lk)X.tg=f.lk;if(f.tf!=null)X.tp=f.tf;if(f.tg===-1)X.tgGone=1;if(f.tg!=null&&f.op!=='rt'){const w=t?{c:t}:where(f.tg);if(w){noteWas(X,w.c,p,src&&card(src).fx,f);X.tg={...info(w.c),o:w.c.o};it.targetController=w.c.c}}
  if(it.ctr!=null&&!X.countered&&f.op!=='C'&&a?.some(v=>/^[#-]?[tT][mpt](?:$|[+*])/.test(v)))return;
  if(f.op==='K'&&t&&ifMiss(a[4],t)){log(p.i,`${sn}: ${card(t).n} doesn’t match, so nothing happens.`,'q');return}
  if(apply1(f,p,src,n,it)){sba();return}
  switch(f.op){
    case'K':
      if(t&&a[4]&&/(^|[./])(?:oth|no\d+)(?=$|[./])/.test(a[4])&&!fit(t,dynF(a[4],p,it),p))break;
      // A: and all Auras attached to it
      if(t&&a[6]==='A'){
        const L=all().filter(i=>i.at===t.id&&card(i).t.includes('Aura')),one=a.slice();one[6]='';
        together(()=>{for(const i of L)strike(i,a[1],p,it||src,sn);apply0({...f,a:one},p,src,n,it)});
        break;
      }
      if(f.tf!=null){const q=G.players[f.tf],d=dmgP(q,N(a[1].slice(1)),p,src,sn);if(d>0)X.hq=(X.hq||0)+d;log(p.i,`${sn}: ${d} damage to ${nm(q)}.`,q.i===HU?'bad':'');break}
      // N: and all others with the same name; Nc: those of the same controller, Nt: that player's tokens. A U behind it: until ~ leaves.
      if(t&&a[6]?.[0]==='N'){
        const name=t.vr==='fd'?null:card(t).n,rest=a[6].replace(/^N[ct]?/,''),one=a.slice();
        one[6]=rest;
        const L=name==null?[]:all().filter(i=>i!==t&&i.vr!=='fd'&&card(i).n===name&&matches(i,a[0])&&(!/^N[ct]/.test(a[6])||i.c===t.c)&&(a[6][1]!=='t'||isTok(i)));
        const first={...X.tg};
        together(()=>{
          apply0({...f,a:one},p,src,n,it);
          one[4]='';
          for(const i of L)if(byId(i.id)===i)apply0({...f,a:one,tg:i.id,mlt:true},p,src,n,it);
        });
        X.tg=first;it.targetController=first.c;
        break;
      }
      if(t){if(a[6]==='X'&&!t.t)t.xit=G.turns;const c0=t.c,snap=a[1]==='d'?goneSnap(t):null;
      // C: excess damage is dealt to that creature's controller instead
      let over=0;
      if(a[6]==='C'){const z=src&&byId(src.id)||src,q=G.players[t.c],all=n??N(a[1].slice(1)),left=lethalLeft(t,z);if(all>left){over=all-left;n=left}if(over&&!left){dmgP(q,over,p,src,sn);log(p.i,`${sn}: ${over} damage to ${nm(q)}.`,q.i===HU?'bad':'');break}}
      // R: a creature dealt damage this way can't be regenerated this turn (also when this damage kills it)
      const nr=t.nrt;if(a[6]==='R')t.nrt=G.turns;
      const dz=strike(t,a[1],p,it||src,sn,n);if(a[6]==='R'&&!(dz>0))t.nrt=nr;if(over){const q=G.players[c0],d=dmgP(q,over,p,src,sn);log(p.i,`${sn}: ${d} damage to ${nm(q)}.`,q.i===HU?'bad':'')}
      if(snap&&byId(t.id)!==t)recordKill(X,snap);
      if(a[1]==='x'&&where(t.id)?.z!=='bf')X.exiledMV=card(t).cmc;(X.exc??=[]).push(c0);if(byId(t.id)!==t)(X.gone??=[]).push(c0); // who lost a creature to this exile ("its controller creates …"); gone: only what really left
      // E: it returns at the beginning of the next end step under its owner's control, e: under yours
      if(a[1]==='x'&&(a[6]==='E'||a[6]==='e'||a[6]==='Et')&&where(t.id)?.z==='ex')(G.blk??=[]).push({id:t.id,c:a[6]==='e'?p.i:t.o,...(a[6]==='Et'&&{tap:1})});
      if(a[6]==='U'&&a[1]==='x'){const w=where(t.id);if(w?.z==='ex'&&src&&w.c.xw===src.id){if(where(src.id)?.z==='bf'||phasedOut().some(i=>i.id===src.id))w.c.xu=1;else xBack(src.id,'')}}if(dz>0&&!f.mlt&&src&&(card(src).inst||card(src).sorc))evp('ic',p,{amt:dz});if(a[6]==='L'&&!t.t){const w=where(t.id);if(w?.z==='ex')w.c.av=src.id}}break;
    case'S':if(t&&(!a[2]||fit(t,dynF(a[2],p,{...it,id:src?.id??it?.id}),p))){gainControl(t,p.i,a[1],src);if(a[1]==='e'){t.tap=0;grantUntilCleanup(t,'H')}if(a[1]==='L'&&p.bf.some(i=>i!==t&&i.id!==src.id&&card(i).col.includes('W')&&!card(i).land))put(t,'L',1)}break;
    case'tpo':{/* tpo[,FLT,A,o]: tap all FLT (creatures) of the opponents, A = of every player, o = other than this */const k=tapAll(alive().filter(q=>a[1]==='A'||(q===p)===(a[1]==='Y')).flatMap(q=>q.bf.filter(i=>(a[0]?fit(i,a[0],q):card(i).cr)&&!(a[2]==='o'&&i.id===src?.id))));log(p.i,a[1]==='A'?`${sn} taps ${k} permanent${k===1?'':'s'}.`:`${sn} taps ${k} creature${k===1?'':'s'} of ${vai(p)?p.name+'’s':'your'} opponents.`,'q');break}
    case'C':if(it?.ctr!=null&&(it.mdc||f.tr!=='S'))counterIt(p,it.ctr,a[1]?N(a[1]):0,sn,f,it,src&&card(src).fx);break; // a modal spell's counter mode: the spell chosen when it was cast
    case'cas':for(const s of [...G.stack].reverse())if(!s.trig&&s.c&&(!a[0]||fit(s.c,a[0],p)))counterIt(p,s.id,0,sn,null,it);break; // counter all other spells
    case'W':{
      const filter=dynF(a[3],p,it);
      const L=all().filter(i=>matches(i,a[0])&&!(a[4]==='o'&&i.id===src?.id)&&!(a[2]==='O'&&i.c===p.i)&&!(a[2]==='Y'&&i.c!==p.i)&&!(a[2]==='X'&&i.c!==(it?.xc??X.tp))&&!(a[2]==='F'&&i.c!==it?.def)&&(!filter||fit(i,filter,p)));if(!L.length)break;
      if(a[1]==='o'){log(p.i,`${sn}: ${L.length} permanent${L.length===1?' phases':'s phase'} out.`,L.some(i=>i.c===HU)&&p.i!==HU?'bad':'q');phaseOut(L);break}
      log(p.i,`${sn} sweeps the board (${L.length} affected).`,'bad');
      if(G.net){for(const q of G.players)if(q.i!==p.i&&L.some(i=>i.c===q.i))stOf(q.i).wipe++}else if(p.i!==HU&&L.some(i=>i.c===HU))G.st.wipe++;
      X.wk=X.wkNontoken=0;X.wkBy={};
      together(()=>{for(const i of L)if(byId(i.id)===i){
        const owner=i.c,creature=card(i).cr,snap=a[1]==='d'?goneSnap(i):null;
        // X: "if a creature dealt damage this way would die this turn, exile it instead"
        if(a[5]==='X')i.xit=G.turns;
        const nr=i.nrt;if(a[5]==='R')i.nrt=G.turns;
        const hit=strike(i,a[1],p,it||src,null,n);
        if(hit===0&&a[5]==='X')delete i.xit;
        if(a[5]==='R'&&!(hit>0))i.nrt=nr;
        if(snap&&byId(i.id)!==i)recordKill(X,snap);
        if(byId(i.id)!==i)(X.gone??=[]).push(owner);
        if(creature&&a[1]==='d'&&byId(i.id)!==i)X.wkBy[owner]=(X.wkBy[owner]||0)+1;
        if(a[1]==='d'||a[1]==='x'?byId(i.id)!==i:!isTok(i)){X.wk++;if(!isTok(i))X.wkNontoken++}
      }});break}
    case'G':{const Q=a[0]==='U'?whoP('U',p,f,it):a[0]==='A'?alive():a[0]==='O'?foes(p):a[0]==='Y'?[p]:f.tf!=null?[G.players[f.tf]]:[];
      if(a[0]==='1'){
        const w=f.tg!=null?where(f.tg):null,i=f.tg!=null?w?.z==='gy'&&w.c:Q[0]&&Q[0].gy.filter(x=>fit(x,a[1],p)).sort((x,y)=>val(y)-val(x))[0];
        if(!i)break;
        const q=G.players[i.o],to=a[5];noteWas(X,i,p,src&&card(src).fx,f);X.tg=info(i);
        if(!to){recordExile(X,i);move(i,'ex');log(p.i,`${sn} exiles ${card(i).n} from the graveyard.`,q.i===HU?'bad':'');break}
        const n=card(i).n;move(i,to==='h'?'hand':to==='t'?'top':'lib');if(to==='s')shuffle(q.lib);
        log(p.i,`${sn}: ${n} goes from the graveyard ${{h:'to its owner’s hand',t:'on top of its owner’s library',b:'on the bottom of its owner’s library',s:'into its owner’s library'}[to]}.`,'q');
      }
      else for(const q of Q){const L=a[1]?q.gy.filter(i=>fit(i,a[1],p)):[...q.gy];if(L.length)log(p.i,a[1]?`${sn} exiles ${group(L.map(i=>card(i).n))} from the graveyard of ${vnm(q)}.`:`${sn} exiles the graveyard of ${vnm(q)} (${L.length}).`,q.i===HU?'bad':'');for(const i of L){recordExile(X,i);move(i,'ex')}}break}
    case'D':if(a[1]==='T'&&a[2]==='both'){
      const q=G.players[f.tf];if(!q||q===p||q.dead||pHx(q))break;
      const count=N(a[0]);for(const k of apnapSeats())if(k===p.i||k===q.i)draw(G.players[k],count);
      break}
    if(a[1]==='T'&&a[2]==='Y'){
      const worth=q=>num(a[0],p,{...it,tf:q.i})??0;
      const tf=f.tf??(p.ai?(f.foe?foes(p):alive()).filter(q=>q===p||!pHx(q)).sort((x,y)=>worth(y)-worth(x)||y.hand.length-x.hand.length)[0]?.i:null);
      if(tf!=null&&!(f.foe&&tf===p.i)&&!G.players[tf]?.dead){X.tp=tf;draw(p,worth(G.players[tf]))}
      break;
    }
    for(const q of whoP(a[1]==='T'&&f.tf==null?'Y':a[1],p,f,it))draw(q,NQ(a[0],q));break;
    case'R':{const q=a[4]==='Z'?G.players[X.tg?.c??p.i]:p,count=q===p?N(a[0]):+a[0]||1,V=startSearch(q,sn);if(V)for(let k=0;k<count;k++){const L=V.look().filter(i=>card(i).land&&fit(i,a[2]||'Basic',q));if(V.by){if(!findCard(q,V,L,sn,[src?.id??0,q.i,k]))break;continue}const D=q.ai?[]:[...new Map(L.map(x=>[card(x).n,x])).values()].sort((x,y)=>card(x).n<card(y).n?-1:1),i=q.ai?bestLand(q,L):D[rulePick(q,['land',src?.id??0,q.i,k],`${sn}: choose a land from your library.`,D.map(x=>card(x).n),0)];if(!i)break;if(a[1]==='b'){const r=move(i,'bf',{tap:a[3]==='u'?0:1});if(r){log(q.i,`${sn}: ${card(r).n} enters the battlefield.`,'q');etb(r);if(a[3]==='q')fractal(r)}}else move(i,'hand')}shuffle(q.lib);break}
    case'amass':{
      const type=a[1]||'Zombie',amount=N(a[0]);
      const armies=()=>p.bf.filter(i=>card(i).cr&&fit(i,'Army',p));
      if(!armies().length)token(p,tokIx('{'+type+' Army~0/0~B~~Creature '+type+' Army'),1);
      const L=armies(),i=L[rulePick(p,['amass',type,L.map(i=>i.id)],'Choose an Army',L.map(i=>card(i).n+' #'+i.id),0,null,L.map(cardChoice))];
      if(i){
        if(!fit(i,type,p))(i.armyTypes??=[]).push(type);
        put(i,'p1',amount);
      }
      break}
    case'O':{const c=TOK[+a[1]];
      const size=a[4]==='size'?[num(a[5],p,it),num(a[6]||a[5],p,it)]:null;
      if(size&&!size.every(Number.isFinite))throw Error('Missing token size');
      if(f.tr==='pcs'&&sn==='Scurry Oak'){
        if(p.ai&&G.chainSteps>12)break;
        if(rulePick(p,['may',src.id,it.g],'Scurry Oak: create a Squirrel?',['Create token','Decline'])===1)break;
      }
      if(a[2]==='E'){for(const k of X.exc||[]){const q=G.players[k];if(q&&!q.dead){token(q,+a[1],N(a[0]),false,size);log(p.i,`${vai(q)?q.name+' gets':'You get'} ${N(a[0])}× ${c.n}.`)}}break} // E: one for each creature exiled this way, for its controller
      if(a[3]==='ae'){ // "for each opponent, … tapped and attacking that player"
        for(const q of foes(p)){const R=token(p,+a[1],N(a[0]),true,size);if(G.cb?.p===p.i)joinAttack(p,R,it,src,q.i)}
        log(p.i,`${sn}: ${N(a[0])}× ${c.n} for each opponent, attacking.`,p.i!==HU?'bad':'');break}
      if('CZTX'.includes(a[2]||'-')){const q=a[2]==='X'?whoP('X',p,f,it)[0]:a[2]==='T'?G.players[f.tf??-1]:G.players[a[2]==='Z'?X.tg?.c??-1:it?.ctl??X.tg?.c??-1];if(q&&!q.dead){const at=a[3]==='a'&&a[2]==='X'&&G.cb?.p===q.i&&!G.players[it?.def??-1]?.dead?it?.def:null,R=token(q,+a[1],N(a[0]),a[3]==='a'||a[3]==='t',size);if(at!=null)joinAttack(q,R,it,src,at); /* O,N,TOKEN,X,a: tapped and attacking the player of this trigger */log(p.i,`${vai(q)?q.name+' gets':'You get'} ${N(a[0])}× ${c.n}.`)}break}const k=N(a[0]);if(k>0){if(a[2]==='A'||a[2]==='O'){for(const q of a[2]==='O'?foes(p):alive())token(q,+a[1],k,a[3]==='t',size);log(p.i,`${sn}: Each ${a[2]==='O'?'opponent':'player'} gets ${k}× ${c.n}.`);break}const R=token(p,+a[1],k,(a[3]||'').includes('t')||(a[3]||'').includes('a'),size);X.tok=R[0]?.id;X.made=R.map(i=>i.id);if(/[aA]/.test(a[3]||''))joinAttack(p,R,it,src);/* A: attacking, but not tapped */if((a[3]||'').includes('x'))for(const i of R){if(a[3].includes('a'))i.my=1;else i.eot='x'};if((a[3]||'').includes('s'))for(const i of R)i.eot='s';log(p.i,`${me} ${vai(p)?'creates':'create'} ${k}× ${c.n}${size?' '+size.join('/'):c.p?` ${c.p}/${c.q}`:''}.`)}
      if(a[4]==='tf'&&p.bf.filter(i=>card(i).cr&&fit(i,a[5],p)).length>=+a[6]){
        const live=byId(src.id);
        if(live&&live.objectId===src.objectId&&!live.f)apply0({tr:f.tr,op:'tf',a:[]},p,live,undefined,it);
      }
      break}
    case'L':{const k0=N(a[0]),JS=a[2]==='dj'&&it?.subj?byId(it.subj.id)||it.subj:null,DM=a[2]==='d'||!!JS; /* dj: the creature of the trigger deals the damage */let k=k0;if(it)it.drain=0;const Q=whoP(a[1],p,f,it),z=Q.length===1&&Q[0].i===HU&&!G.net;for(const q of Q){const k1=n==null&&perPlayer(a[0])?num(a[0],q,it)||0:k0;if(perPlayer(a[0]))k=k1;if(DM)k=JS?dmgP(q,k1,G.players[JS.c]||p,JS,card(JS).n):dmgP(q,k1,p,src,sn);else hurt(q,k,sn,0,false,p.i);if(it)it.drain+=k;if(perPlayer(a[0])&&k)log(p.i,`${sn}: ${nm(q)==='you'?'you lose':q.name+' loses'} ${k} life.`,q.i===HU&&p.i!==HU?'bad':'')}if(perPlayer(a[0]))break;if(DM){if(k0>0&&Q.length)log(p.i,`${sn}: ${k} damage to ${Q.length>1?a[1]==='O'?'each opponent':'everyone':nm(Q[0])}.`,Q.some(q=>q.i===HU)&&p.i!==HU?'bad':'')}else if(a[1]!=='Y'&&k>0&&Q.length)log(p.i,`${sn}: ${z?'you lose':Q.length===1?Q[0].name+' loses':a[1]==='O'?'each opponent loses':'everyone loses'} ${k} life.`,Q.some(q=>q.i===HU)&&p.i!==HU?'bad':'');break}
    case'H':{if(f.needsTarget&&!X.tg)break;const k=a[0]==='a'?(n??it?.drain??0):N(a[0]);if(a[1]&&a[1]!=='Y'){for(const q of whoP(a[1],p,f,it)){const k2=perPlayer(a[0])?NQ(a[0],q):k;gain(q,k2);log(q.i,`${vai(q)?q.name+' gains':'You gain'} ${k2} life.`,'q')}break}gain(p,k);if(k>2)log(p.i,`${me} ${vai(p)?'gains':'gain'} ${k} life.`,'q');break}
    case'E':for(const q of whoP(a[2],p,f,it))edict(q,a[0],NQ(a[1],q),sn,a[3],a[4],src.id,it.g);break;
    case'Q':if(a[2]==='x'||a[2]==='g'){ // that player exiles N cards of their choice from the hand (x) or the graveyard (g)
      for(const q of whoP(a[1],p,f,it))for(let k=0,n=NQ(a[0],q);k<n;k++){
        const L=(a[2]==='x'?q.hand:q.gy).filter(i=>!a[3]||fit(i,a[3],q));
        if(!L.length)break;
        const v=i=>a[2]==='x'?hv(q,i):card(i).cmc+val(i)*.1,best=L.reduce((b,i)=>v(i)<v(b)?i:b);
        const i=q.ai?best:L[rulePick(q,['exileOwn',src?.id??0,q.i,k],`${sn}: exile a card from your ${a[2]==='x'?'hand':'graveyard'}.`,L.map(i=>card(i).n),0,null,L.map(cardChoice))];
        log(q.i,`${sn}: ${q.i===HU&&!G.net?'you exile':q.name+' exiles'} ${a[4]==='f'?'a card face down':card(i).n}.`,'q');
        Object.assign(X,{exiledMV:card(i).cmc,exiledCr:!!card(i).cr});recordExile(X,i);
        move(i,'ex',{force:1});
        if(a[4]==='f'&&where(i.id)?.z==='ex')where(i.id).c.fdx=p.i; // face down
        const w=a[4]==='p'&&where(i.id); // “you may play that card for as long as it remains exiled”
        if(w?.z==='ex')w.c.xp={p:p.i,s:src?.id};
      }
      break}
      if(a[2]==='c'){for(const q of whoP(a[1],p,f,it)){const L=q.hand.filter(h=>!a[3]||fit(h,a[3],q)).sort((x,y)=>card(y).cmc+val(y)*.3-card(x).cmc-val(x)*.3);log(p.i,`${sn}: ${q.i===HU&&!G.net?'you reveal':q.name+' reveals'} ${q.hand.length?group(q.hand.map(h=>card(h).n)):'an empty hand'}.`,'q');if(a[4]!=='x'&&discardBanned(q)){log(q.i,`${sn}: ${nm(q)} can’t be made to discard.`,'q');continue}for(let k=Math.min(L.length,N(a[0]));k-->0;){
        // a person chooses from the revealed hand
        const h=L.splice(p.ai||L.length<=k+1?0:rulePick(p,['handPick',src?.id??0,q.i,k],`${sn}: choose a card from ${q===p?'your':q.name+'’s'} hand.`,L.map(i=>card(i).n),0,{seat:q.i,names:q.hand.map(i=>card(i).n).sort()}),1)[0];if(a[4]==='x'){X.exiledMV=card(h).cmc;recordExile(X,h);log(p.i,`${card(h).n} is exiled.`,q.i===HU?'bad':'');move(h,'ex',{force:1});const w=where(h.id);if(w&&src)w.c.xw=src.id;continue}recordDiscard(X,h);log(p.i,`${card(h).n} is discarded.`,q.i===HU?'bad':'');move(h,'gy')}}break}if(a[2]==='r'){for(const q of whoP(a[1]||'Y',p,f,it))if(!discardBanned(q))for(let k=Math.min(q.hand.length,N(a[0]));k-->0&&q.hand.length;){const h=pick(q.hand);recordDiscard(X,h);log(p.i,`${sn}: ${card(h).n} is discarded at random.`,'q');move(h,'gy')}break}if(a[0]==='9')G.mxd=0;for(const q of whoP(a[1],p,f,it)){if(discardBanned(q)){log(q.i,`${sn}: ${nm(q)} can’t be made to discard.`,'q');continue}const k=Math.min(q.hand.length,NQ(a[0],q));if(a[0]==='9')G.mxd=Math.max(G.mxd,q.hand.length);if(!k)continue;if(q.ai||a[0]==='9')for(let j=0;j<k;j++){const h=a[0]==='9'?q.hand[0]:CAUSE!==q.i&&q.hand.find(h=>card(h).fx.length&&welcomesDiscard(G.players[CAUSE],h))||worst(q);recordDiscard(X,h);move(h,'gy')}else G.prompts.push({t:'disc',h:q.i,n:k,s:sn,discardGroup:it.g,by:CAUSE??undefined});log(p.i,`${sn}: ${q.i===HU&&!G.net?'you discard':q.name+' discards'} ${k}.`,q.i===HU?'bad':'')}break;
    case'U':{if(!p.ai&&!searchRule(p))break;const V=startSearch(p,sn);if(!V){shuffle(p.lib);break}const F=dynF(a[2],p,it),had=new Set(),C=V.look().filter(i=>!F||fit(i,F,p)),pickU=L=>L.length&&(G.sim||smart(p))&&!'gxb'.includes(a[0]||'-')?kiTutor(p,L,a[0]==='t'?'t':'hand'):L.sort((x,y)=>'gx'.includes(a[0]||'-')?(card(y).cr?val(y):0)-(card(x).cr?val(x):0):card(y).cmc+card(y).fx.length-card(x).cmc-card(x).fx.length)[0];for(let k=a[1]?p.ai?numAI(a[1],p,it):N(a[1]):1;k-->0;){const L=C.filter(i=>where(i.id)?.z==='lib'&&!(a[3]==='dn'&&had.has(card(i).n))),i=V.by||!p.ai?findCard(p,V,L,sn,[src?.id??0,k],!F,pickU):pickU(L);if(i==='exiled')continue;if(!i)break;had.add(card(i).n);if(a[0]==='x'){recordExile(X,i);move(i,'ex',{force:1});const w=where(i.id);if(w)w.c.av=src.id;if(w&&a[3]==='f')w.c.fdx=p.i}else if(a[0]==='b'&&card(i).perm){const r=move(i,'bf',{c:p.i});if(r)etb(r)}else if(a[0]==='t'){shuffle(p.lib);move(i,'top',{force:1});log(p.i,`${sn}: one card on top of the library.`,'q');return sba()}else{move(i,a[0]==='g'?'gy':'hand',{force:1});if(a[0]!=='g')X.tk=(X.tk||0)+1;if(G.sim&&a[0]!=='g'){const w=where(i.id);if(w)w.c.tu=1}}}shuffle(p.lib);log(p.i,`${sn} searches the library.`,'q');break}
    // slg,FILTER,TO: search your library and/or graveyard for a card; TO h hand, b battlefield, bt tapped. The library is only
    // shuffled if it was searched. The rules about searching (search.js) concern the library alone.
    case'slg':{
      const F=dynF(a[0],p,it),ok=i=>!F||fit(i,F,p),key=[src?.id??0,'slg'],to=a[1]||'h';
      let i=null,seen=false;
      const best=L=>smart(p)||G.sim?kiTutor(p,L,'hand'):[...L].sort((x,y)=>hv(p,y)-hv(p,x))[0];
      const library=()=>{
        seen=true;
        const V=startSearch(p,sn);
        if(!V)return null;
        const found=findCard(p,V,V.look().filter(ok),sn,key,false,best);
        if(!found)shuffle(p.lib);
        return found;
      };
      const own=p.gy.filter(ok);
      if(p.ai){
        const g=own.length?best(own):null,L=searchBarred(p)?[]:p.lib.filter(ok),l=L.length?best(L):null;
        i=l&&(!g||card(l).n!==card(g).n&&hv(p,l)>hv(p,g))?library():g;
        if(!i&&i!=='exiled'&&g)i=g;
      }
      else while(!i){
        const names=[...own.map(x=>`${card(x).n} (graveyard)`),...(seen?[]:['Search the library']),'No card'];
        const k=rulePick(p,['slg',...key,seen?1:0],`${sn}: where do you take the card from?`,names,0,null,[...own.map(cardChoice),...(seen?[null]:[null,null])]);
        if(k<own.length)i=own[k];
        else if(!seen&&k===own.length)i=library();
        else break;
      }
      if(!i||i==='exiled'){if(i)shuffle(p.lib);break}
      const from=where(i.id)?.z,n=card(i).n;
      if(to==='h'){move(i,'hand');log(p.i,`${sn}: ${vai(p)?p.name+' takes':'you take'} ${n} from the ${from==='gy'?'graveyard':'library'}.`,'q')}
      else{const r=move(i,'bf',{c:p.i,tap:to==='bt'?1:0});if(r){log(p.i,`${sn}: ${n} enters the battlefield from the ${from==='gy'?'graveyard':'library'}.`,p.i!==HU?'bad':'');X.tok??=r.id;etb(r)}}
      if(from==='lib')shuffle(p.lib);
      break;
    }
    // reveal the top card: a[1] if it fits a[0], otherwise a[2]; a ? at the end means "you may". cast: cast it free, otherwise a[2]'s
    // place. a[3] rep: again as long as it fits. The permanent it becomes is the one later parts call N.
    case'rvt':for(;;){
      const i=p.lib[0];
      if(!i)break;
      const c=card(i),ok=!a[0]||fit(i,dynF(a[0],p,it),p);
      let to=(ok?a[1]:a[2])||'';
      X.did=ok?1:0;X.shownMV=c.cmc;
      log(p.i,`${sn}: ${p.name} reveals ${c.n}.`,'q');
      if(to.endsWith('?')){
        to=to.slice(0,-1);
        const name={bf:'Put it onto the battlefield',bft:'Put it onto the battlefield tapped',hand:'Put it into your hand',gy:'Put it into your graveyard',bot:'Put it on the bottom'}[to];
        const keep=p.ai&&/^(gy|bot)$/.test(to)&&hv(p,i)>=3?1:0;
        if(rulePick(p,['rvt',src?.id,it.g,i.id],`${sn}: ${c.n}`,[name,'Leave it on top'],keep))break;
      }
      if(to==='cast'){
        const can=!K(c,'C','S').length;
        if(can&&!(p.ai?castWorth(p,i,'')<=0:rulePick(p,['rvtCast',src?.id,it.g,i.id],`${sn} — cast ${c.n} without paying its mana cost?`,['Cast it','No'])===1))freeCast(p,i);
        if(p.lib[0]===i)to=a[2]||'';
      }
      if(to==='bf'||to==='bft'){
        const x=move(i,'bf',{c:p.i,tap:to==='bft'?1:0});
        if(x){log(p.i,`${sn}: ${c.n} enters the battlefield.`,p.i!==HU?'bad':'');X.tok=x.id;etb(x)}
      }
      else if(to==='hand')move(i,'hand');
      else if(to==='gy')move(i,'gy',{force:1});
      else if(to==='bot')p.lib.push(p.lib.shift());
      else if(to==='draw')draw(p,1);
      if(!(a[3]==='rep'&&ok&&p.lib[0]!==i))break;
    }
      break;
    case'hgl':for(const q of whoP(a[0],p,f,it)){ // hand and graveyard into the library
      for(const i of [...q.hand,...q.gy])move(i,'lib',{force:1});
      shuffle(q.lib);
      log(p.i,`${sn}: ${vai(q)?q.name+' shuffles their':'you shuffle your'} hand and graveyard into the library.`,'q');
    }break;
    case'rmall':for(const i of all()){const k=cnt(i,a[0]);if(k)take(i,a[0],k)}break; // remove all counters of this kind from all permanents
    case'xsj':{const w=it.subj&&where(it.subj.id);if(w?.z==='gy'){recordExile(X,w.c);log(p.i,`${sn} exiles ${card(w.c).n}.`,'q');move(w.c,'ex',{force:1});if(a[0])playExiled(p,it.subj.id,a[0],src)}break} // exile the card that died
    case'hr':{ // return N cards at random from your graveyard to your hand
      for(let k=N(a[0]);k-->0;){
        const i=pick(p.gy.filter(x=>fit(x,a[1],p)));
        if(!i)break;
        move(i,'hand');log(p.i,`${sn}: ${card(i).n} returns to hand.`,'q');
      }
      break;
    }
    case'revealTop':{
      const q=a[0]==='def'?G.players[it.def]:p;
      const i=q&&!q.dead&&q.lib[0];
      if(!i){X.revealedMV=0;break}
      X.revealedMV=card(i).cmc;
      log(p.i,`${sn}: ${q.name} reveals ${card(i).n}.`,'q');
      if(a[1]==='land'&&card(i).land)move(i,'hand');
      break;
    }
    case'J':{if(a[0]==='eo'&&f.tg==null)break;let k=n??(a[0]==='9'?99:numAI(a[0],p,it));const got=[];
      for(const q of a[1]==='E'?alive():[p]){let m=k;const ff={a:[a[0],a[1]==='E'?'Y':a[1],dynF(a[2],p,it)]};const took=[];while(m-->0){const own=f.tg!=null&&q===p,i=own?stillFits(f.tg,ff.a[2],p):reanT(q,ff,a[10]?x=>gyWithin(p,a[10],[...took,x],it):null,it);if(!i)break;took.push(i);
        if(a[4]==='experience'){
          if(!q.gy.includes(i)||!card(i).cr)break;
          if(card(i).cmc>(q.pm?.experience||0)){
            move(i,'hand');log(p.i,`${sn}: ${card(i).n} returns to hand.`,'q');break;
          }
        }
        if(/[CX]/.test(a[3]||'')){ // C: a token copy of the card instead; X: exile the card first
          const o={...i};if(a[3].includes('X'))move(i,'ex',{force:1});
          apply0({tr:f.tr,op:'cp',a:['=','',a[5]||'',a[6]||'','','',a[7]||'',a[8]||'',...(a[9]?[a[9]]:[])],of:o},p,src,undefined,it);
          if(own)break;continue;
        }
        if(a[12]&&card(i).aura&&!hostsFor(a[12],p,src,X,it,i).length){log(p.i,`${sn}: ${card(i).n} can’t be attached and stays in the graveyard.`,'q');if(own)break;continue}
        countReturned(X,i);
        const x=move(i,'bf',{c:(a[3]||'').includes('O')?i.o:q.i,tap:/[tA]/.test(a[3]||'')?1:0});if(x){got.push(x);markReturned(x,a[3]||'',p,src,it,a[11])}if(own)break}}
      if((a[3]||'').includes('a')&&!got.length){const s=byId(src.id);if(s)move(s,'gy')}
      if(got.length){if(!it.subj)it.subj=info(got[0]);if(X.tg?.id===got[0].id)X.tg.objectId=got[0].objectId;/* the target is that permanent now */if(!a[12]){X.tg??=info(got[0]);X.back=info(got[0])}if(f.tg==null)X.tl=got.map(info);log(p.i,`${sn}: ${group(got.map(x=>card(x).n))} ${got.length>1?'enter':'enters'} the battlefield from the graveyard.`,p.i!==HU?'bad':'');for(const x of got)if(byId(x.id))enterOn(x,a[12],p,src,X,it)}break}
    case'h':{if(a[0]==='all'){for(const i of [...p.gy])if(fit(i,dynF(a[1],p,it),p))move(i,'hand');break}if(a[2]==='bottom'||a[2]==='ontop'){
      const valid=i=>fit(i,dynF(a[1],p,it),p)&&(a[3]!=='Y'||i.o===p.i);
      const w=f.tg!=null?where(f.tg):null;
      const i=f.tg!=null?(w?.z==='gy'&&valid(w.c)?w.c:null):p.ai?alive().flatMap(q=>q.gy).filter(i=>valid(i)&&(a[2]!=='ontop'||i.o===p.i)).sort((a,b)=>hv(p,b)-hv(p,a))[0]:null;
      if(i)move(i,a[2]==='ontop'?'top':'lib');break}
      if(f.tg!=null&&where(f.tg)?.z!=='gy')break;
      if(a[1]){
        a=[...a];a[1]=dynF(a[1],p,it);
        if(/(^|[./])no\d+(?=$|[./])/.test(a[1])){
          const eligible=id=>{const w=where(id);return w?.z==='gy'&&fit(w.c,a[1],p)};
          if(f.tgs)f={...f,tgs:f.tgs.filter(eligible)};
          else if(f.tg!=null&&!eligible(f.tg))break;
        }
      }let k=n??numAI(a[0],p,it);if(a[4]==='o'){const C=p.gy.filter(i=>fit(i,a[1],p)).sort((x,y)=>hv(p,x)-hv(p,y))[0];if(C){move(C,'hand');log(p.i,`${sn}: ${card(C).n} back to hand.`)}break}if(f.tgs){for(const id of f.tgs){const w=where(id);if(w?.z==='gy'){countReturned(X,w.c);move(w.c,a[2]==='t'?'top':'hand');log(p.i,`${sn}: ${card(w.c).n} ${a[2]==='t'?'on top of the library':'back to hand'}.`)}}break}const took=[];while(k-->0){const i=f.tg!=null&&where(f.tg)?.z==='gy'?where(f.tg).c:p.gy.filter(i=>fit(i,a[1],p)&&(!a[5]||gyWithin(p,a[5],[...took,i],it))&&(a[3]!=='<'||card(i).cmc<(it.subj?.mv??99))).sort((x,y)=>hv(p,y)-hv(p,x))[0];if(!i)break;took.push(i);countReturned(X,i);if(f.tg==null){noteWas(X,i,p,src&&card(src).fx,f);X.tg??=info(i)}move(i,a[2]==='t'?'top':'hand');log(p.i,`${sn}: ${card(i).n} ${a[2]==='t'?'on top of the library':'back to hand'}.`);if(f.tg!=null)break}break}
    case'i':{const w=where(src.id);if(f.tr==='S'&&w?.z!=='bf'){X.spellZone='hand';break}if(w&&/^a/.test(f.tr)&&(w.z!=='bf'||src.objectId!=null&&w.c.objectId!==src.objectId))break; /* an activated ability follows it only while it is still that permanent */if(w&&w.z!=='hand'&&w.z!=='lib'){move(w.c,'hand');if(byId(src.id)==null&&w.z==='bf')X.leftSource=1;log(p.i,`${sn} returns to hand.`)}break}
    case'v':for(let k=N(a[0]);k-->0&&p.lib.length;){const c=card(p.lib[0]);if(c.gy||(c.cr&&c.cmc>lands(p)+1)||(c.land&&lands(p)>5))move(p.lib[0],'gy',{force:1});else break}if(a[1]!=='n')evp('svl',p);break;
    case'w':{const c=p.lib[0]&&card(p.lib[0]);if(a[1]==='o')break;if(c&&(c.land?lands(p)>5:c.cmc>lands(p)+3))p.lib.push(p.lib.shift());if(a[1]!=='n')evp('scr',p);break}
    case'm':G.mon=p.i;log(p.i,vai(p)?`${p.name} becomes the monarch.`:'You become the monarch.');break;
    case'k':{if(a[2]==='!'&&!t&&!p.ai){const i=byId(src.id);if(i)sacr(i);break}const L=p.bf.filter(i=>(a[1]?fit(i,a[1],p):card(i).land)&&(a[3]==='self'||i.id!==src.id)),i=(a[3]==='o'&&t?.id===src.id?null:t)||L.sort((x,y)=>(x.id===src.id)-(y.id===src.id)||(card(y).land?1:0)-(card(x).land?1:0)||(y.tap||0)-(x.tap||0)||(card(x).t.startsWith('Basic')?-1:1))[0];if(i){if(!t){noteWas(X,i,p,src&&card(src).fx,f);X.tg=info(i)}move(i,'hand')}else if(a[2]==='!'){const j=byId(src.id);if(j)sacr(j)}break}
    case'fu':{const me=byId(src.id);if(!me||me.vr!=='fd')break;turnUp(p,me,a[0]!=='m',it?.x);break}
    // tup,WHO,FILTER,FLAG: turn a face-down permanent face up without paying (T a target, N the one put down last, C one you choose, if you
    // like). c: only a creature card, s: sacrifice it at the beginning of the next end step
    case'tup':{
      let i=a[0]==='N'?byId(X.tok):t;
      if(a[0]==='C'){
        const L=p.bf.filter(x=>x.vr==='fd'&&(!a[1]||fit(x,a[1],p))&&canTurnUp(x)).sort((x,y)=>upGain(y)-upGain(x));
        i=L[L.length?rulePick(p,['turnUp',src.id,it?.g],`${sn} — which one is turned face up?`,[...L.map(x=>card0({...x,vr:null}).n),'None'],upGain(L[0])>0?0:L.length,null,[...L.map(cardChoice),null]):0];
      }
      if(i?.vr!=='fd'||a[1]&&!fit(i,a[1],p)||a[0]!=='C'&&prot(i,{...src,c:p.i}))break;
      const back=printedCard(i);
      if(!canTurnUp(i)||a[2]==='c'&&!back?.cr){log(p.i,staysDown(i)?`${sn}: it can’t be turned face up during this turn.`:`${sn}: the card is ${back?.n||'a token'}. It stays face down.`,'q');break}
      turnUp(G.players[i.c],i,false);X.tg=info(i);
      if(a[2]==='s')apply(pfx('x:nes,Z,s'),p,src,undefined,it);
      break;
    }
    case'tdn':turnsDown(f,p,src,t);break;
    case'pil':facePile(f,p,src,t,it||{},sn);break;
    case'fdp':putsDown(f,p,src,it||{},X,sn,N);break;
    case'mnl':manifestOf(f,p,src,it||{},sn,N);break;
    case'lkd':looksDown(f,p,src,t,sn);break;
    // skn,WHO: those players skip their next untap step
    case'skn':for(const q of whoP(a[0],p,f,it)){q.sku=(q.sku||0)+1;log(p.i,`${sn}: ${vai(q)?q.name+' skips':'you skip'} the next untap step.`,q.i===HU?'bad':'good')}break;
    // nab,O: counter all abilities your opponents control (A: everybody's)
    case'nab':{
      const L=G.stack.filter(s=>s.trig&&(a[0]==='A'||s.p!==p.i)&&!(s.fx||[]).some(g=>g.op==='nab'&&g===f));
      G.stack=G.stack.filter(s=>!L.includes(s));
      for(const q of a[0]==='A'?alive():foes(p))q.tr=[];
      log(p.i,`${sn}: ${L.length} ${L.length===1?'ability is':'abilities are'} countered.`,'q');break;
    }
    // atc: as ~ is turned face up, you may attach it to a creature it can enchant
    case'atc':{
      const me=byId(src.id);if(!me)break;
      const L=all().filter(i=>i!==me&&card(i).cr&&canHold(i,me,p)).sort((x,y)=>(y.c===p.i?1:-1)*val(y)-(x.c===p.i?1:-1)*val(x));
      const o=L.length?rulePick(p,['attachUp',src.id,it?.g],`${sn} — attach it to which creature?`,[...L.map(i=>`${card(i).n} (${G.players[i.c].name})`),'None'],L[0].c===p.i?0:L.length,null,[...L.map(cardChoice),null]):0;
      if(L[o])attach(me,L[o]);else{me.at=-1;G.at=1} // on nothing: the state-based actions put it into the graveyard
      break;
    }
    case'lw':{/* living weapon: a 0/0 Germ; with a token number (For Mirrodin!: a 2/2 Rebel) that token */const me=byId(src.id),r=token(p,a[0]?+a[0]:+parseFx('x:O,1,{Phyrexian Germ~0/0~B~~Token Creature Phyrexian Germ,Y').a[1],1);if(me&&r[0])attach(me,r[0]);break}
    case'vd':venture(p,0);break;
    case'ini':takeIni(p);break;
    case'rx':xBack(src.id,a[0]==='h'?'h':'',sn);break;
    case'enx':{const me=byId(src?.id)||src,i=me?.at!=null&&byId(me.at);if(!i)break;if(a[0]==='c'){lendHost(f,p,me,it,sn);break}if(a[0]==='u'){if(i.tap){i.tap=0;log(p.i,`${sn} untaps ${card(i).n}.`,'q')}}else{const A=a[1]==='A'?all().filter(x=>x.at===i.id&&card(x).t.includes('Aura')):[];/* A: with all Auras attached to it */together(()=>{for(const x of[...A,i])strike(x,a[0],p,it,sn)})}break}
    case'skm':{const me=byId(src?.id),t=cxo(it).tg;if(me&&t){me.skm=t.mv||0;me.sko=t.o??t.c}break}
    case'skx':{if(src?.skm==null)break;const q=G.players[src.sko??p.i];if(q&&!q.dead){const i=tokEx(q,tokIx('{Illusion~0/0~U~~Token Creature Illusion'),src.skm,src.skm);if(i)log(p.i,`${sn}: ${vai(q)?q.name+' gets':'you get'} a ${src.skm}/${src.skm} Illusion.`,'q')}break}
    case'chs':{const u=it?.subj;if(u?.id!=null)(G.hst??={})[u.id]=G.turns;break}
    case'tpx':{const me=byId(src?.id),i=me&&byId(me.at);if(me&&!i)me.tpx=1;if(i&&tapAll([i]))log(p.i,`${sn} taps ${card(i).n}.`,'q');break}
    case'tou':{const i=t||foes(p).flatMap(q=>q.bf).filter(i=>matches(i,a[0])&&!i.tap&&!has(i,'X')).sort((x,y)=>val(y)-val(x))[0];if(i){if(i.tap){unt(i);log(p.i,`${sn} untaps ${card(i).n}.`,'q')}else{i.tap=1;btEv(G.players[i.c],i);log(p.i,`${sn} taps ${card(i).n}.`,i.c===HU&&p.i!==HU?'bad':'q')}}break}
    case't':{if(f.tg!=null&&!t)break;if(a[2]){
      if(t&&matches(t,a[0])&&fit(t,a[1],p)&&!prot(t,src)&&(t.c===p.i||!has(t,'X'))){
        if(!t.tap){t.tap=1;btEv(G.players[t.c],t)}
        if(a[3]==='freeze')t.frz=1;
        if(a[3]==='stun')put(t,'stun',1);
      }
      break}
      const i=t||foes(p).flatMap(q=>q.bf).filter(i=>matches(i,a[0])&&(!a[1]||fit(i,a[1],p))&&!has(i,'X')&&!prot(i,src)).sort((x,y)=>(x.tap?1:0)-(y.tap?1:0)||val(y)-val(x))[0];
      if(i&&!t){noteWas(X,i,p,src&&card(src).fx,f);X.tg=info(i)} // later parts may put counters on it
      if(i&&!i.tap){i.tap=1;btEv(G.players[i.c],i);log(p.i,`${sn} taps ${card(i).n}.`,i.c===HU&&p.i!==HU?'bad':'q')}break}
    case'n':for(const i of p.bf)if(fit(i,a[0],p)&&!(a[1]==='o'&&i.id===src.id))unt(i);break;
    case'b':{const i=a[3]==='J'?byId(it?.subj?.id):a[3]==='N'?byId(X.tok):a[3]==='Z'?byId(X.tg?.id):a[3]==='X'?byId(byId(src.id)?.at):byId(src.id);if(i){const ng=x=>/^-/.test(x||'');const dp=ng(a[0])?-N(a[0].slice(1)):N(a[0]);
      const dq=a[1]===a[0]?dp:(ng(a[1])?-(numAI(a[1].slice(1),p,it)||0):numAI(a[1],p,it));
      boost(i,dp,dq,a[2])}break}
    case'p':{if(a[4]){
        a=[...a];a[4]=dynF(a[4],p,it);
        if(t&&!fit(t,a[4],p)||f.tg!=null&&!t)break;
      }if(p.ai&&!t&&!a[3]&&(a[4]||weakens(a))){const c=(weakens(a)?foes(p).flatMap(q=>q.bf):p.bf).filter(i=>card(i).cr&&!prot(i,{...src,c:p.i})&&(i.c===p.i||!has(i,'X'))&&(!a[4]||fit(i,a[4],p))).sort((x,y)=>val(y)-val(x))[0];if(!c)break;f={...f,tg:c.id};return apply0(f,p,src,n,it)}const i=a[3]==='Z'?byId(X.tg?.id):a[3]==='J'?byId(it.subj?.id):t||p.bf.filter(i=>card(i).cr&&!prot(i,{...src,c:p.i})&&(!a[4]||fit(i,a[4],p))&&(!/^-/.test(a[1]||'')||tou(i)>N(a[1].slice(1)))).sort((x,y)=>val(y)-val(x))[0];/* a mixed pump such as +2/-1 must not kill the computer's own creature */if(i){if(!t&&!a[3])X.tg={...info(i),o:i.o}; // "that creature" later in the text
      const ng=x=>/^-/.test(x||'');const dp=ng(a[0])?-N(a[0].slice(1)):N(a[0]);
      const dq=a[1]===a[0]?dp:(ng(a[1])?-(numAI(a[1].slice(1),p,it)||0):numAI(a[1],p,it));
      boost(i,dp,dq,a[2])}break}
    // e,1,,FILTER,COUNT,FLAGS (COUNT * = any number) or e,A: flicker. The cards return at once under their owner's control; y: yours, t: tapped, z: at the next end step
    case'e':{if(f.tg!=null&&!t||a[2]&&!t&&!f.tgs||t&&a[2]&&!fit(t,dynF(a[2],p,it),p))break;const how=a[4]||'',L=f.tgs?f.tgs.map(byId).filter(i=>i&&i.c===p.i&&(!a[2]||fit(i,dynF(a[2],p,it),p))):a[0]==='A'?p.bf.filter(i=>card(i).cr):[t||p.bf.filter(i=>!card(i).land&&i.id!==src.id&&fl(i,'e').length).sort((x,y)=>val(y)-val(x))[0]].filter(Boolean);if(!L.length)break;
      log(p.i,`${sn}: ${L.length===1?card(L[0]).n+' is flickered':L.length+' permanents are '+(a[0]==='A'||how.includes('z')?'exiled until the next end step':'flickered')}.`);
      const gone=L.map(i=>({i,c:how.includes('y')?p.i:i.o}));
      together(()=>{for(const {i} of gone)move(i,'ex',{force:1})});
      if(a[0]==='A'||how.includes('z')){for(const {i,c} of gone)(G.blk??=[]).push({id:i.id,c,...(how.includes('t')?{tap:1}:{})});break}
      const back=gone.map(({i,c})=>{const w=where(i.id);return w?.z==='ex'?move(w.c,'bf',{c,...(how.includes('t')?{tap:1}:{})}):null}).filter(Boolean);
      for(const x of back)etb(x);
      break}
    case'zg':if(p.ai&&/^es/.test(a[1]||'')){const w=f.tg!=null?where(f.tg):p.gy.filter(i=>!card(i).land&&fit(i,a[0],p)).sort((x,y)=>val(y)-val(x)).map(i=>where(i.id))[0];if(w?.z==='gy')w.c.esk={t:G.turns,n:+a[1].slice(2)};break}if(p.ai){const L=p.gy.filter(i=>fit(i,a[0],p)&&canCast(p,i)).sort((x,y)=>spellScore(p,y)-spellScore(p,x));if(L[0]&&a[1]==='fb'&&!card(L[0]).t.includes('Instant')){L[0].fbk=G.turns;break}if(L[0]){const q=canCast(p,L[0]);cast(p,L[0],{pay:q,x:q.x})}}else if(t||f.tg!=null){const w=where(f.tg);if(w){if(/^es/.test(a[1]||''))w.c.esk={t:G.turns,n:+a[1].slice(2)};else if(a[1]==='fb')w.c.fbk=G.turns;else w.c.gc=G.turns;log(p.i,`${card(w.c).n} can be cast from the graveyard this turn${a[1]==='fb'?' (flashback)':a[1]?' (escape)':''}.`)}}break;
    case'swp':{const i=a[0]==='S'?byId(src?.id):t;if(i&&card(i).cr){i.swp=i.swp===G.turns?null:G.turns;log(p.i,`${card(i).n}: power and toughness switched until end of turn.`)}break}
    case'bku':{const i=t||byId(src?.id);if(!i)break;apply({tr:f.tr,op:'P',a:[a[0],'T'],tg:i.id,m:0},p,src,undefined,it);if(i.id!==src?.id&&byId(i.id)){const w=byId(i.id);if(a[1])grantUntilCleanup(w,a[1]);for(const g of(a[2]||'').split('^').filter(Boolean))(w.gx??=[]).push(sh2(g));log(p.i,`${card(w).n} gains ${card(byId(src.id)||src).n}’s abilities until end of turn.`)}break} // backup N
    case'grf':{const m=byId(src?.id),i=byId(it?.subj?.id);if(!m||!i||i.id===m.id||!(m.p1>0)||!card(i).cr)break;if(p.ai&&i.c!==p.i)break;take(m,'p1',1);put(i,'p1',1);log(p.i,`${card(m).n}: a +1/+1 counter moves to ${card(i).n} (graft).`);break} // graft
    case'su':{const i=byId(src?.id);if(!i)break;const c=parseCost(a[0]);c.cmc??=c.g;if(p.ai){const pl=planPay(p,c);if(pl&&val(i)>=c.cmc*.4){doPay(p,pl);log(p.i,`${p.name} pays for ${card(i).n}.`,'q')}else{log(p.i,`${card(i).n} is not paid for and is sacrificed.`,'q');sacr(i)}}else G.prompts.push({t:'due',h:p.i,id:i.id,c,s:card(i).n,w:'Enters'});break} // "sacrifice it unless you pay …" when it enters
    case'fba':for(const i of p.gy)if(fit(i,a[0],p)&&!card(i).land)i.fbk=G.turns;log(p.i,`${sn}: ${a[0]||'cards'} in the graveyard have flashback this turn.`);break; // flashback for a turn, its cost the card's mana cost (i.fbk)
    case'nec':{const k=n??(p.ai?Math.max(0,Math.min(7-p.hand.length,p.life-16)):1);if(k>1&&lifeFixed(p))break;p.life-=Math.max(0,k-1);p.nec=(p.nec||0)+k;log(p.i,`${sn}: ${k} card${k===1?'':'s'} at end of turn.`);break}
    case'qc':{const i=byId(src.id);if(i){put(i,'qc',a[0]?N(a[0]):1);log(p.i,`${sn}: ${i.qc} counters.`,'q')}break}
    case'tf':{const i=byId(src.id);if(i&&(card0(i).back||i.f)){i.f=i.f?0:1;if(card(i).loy!=null)i.loy=card(i).loy;log(p.i,`${sn} transforms into ${card(i).n}.`,p.i!==HU?'bad':'');queue(G.players[i.c],i,fl(i,'tfi'),{subj:info(i)})}break}
    case'px':{const L=p.ex.filter(i=>i.av===src.id);for(const i of L){if(card(i).cr){const x=move(i,'bf',{c:p.i});if(x)etb(x)}else move(i,'hand');log(p.i,`${sn} puts ${card(i).n}.`)}break}
    case'pl':for(let k=N(a[0]);k-->0;){const i=t||(f.tg!=null?where(f.tg)?.c:null)||bestLand(p,p.hand.filter(h=>card(h).land&&fit(h,a[1],p)));if(!i)break;const x=move(i,'bf',{tap:a[2]==='u'?0:1});if(!x)break;log(p.i,`${sn}: ${card(x).n} enters the battlefield.`,'q');etb(x);if(f.tg!=null)break}break;
    case'dt':{const L=(G.dt||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&(a[0]==='A'||w.p===p));const R=[];for(const w of L){const x=move(w.c,'bf',{c:w.p.i});if(x)R.push(x)}if(R.length)log(p.i,`${sn}: ${R.length} cards return.`,'bad');for(const x of R)etb(x);break}
    case'F':{const A=p.bf.filter(i=>card(i).cr),me1=a[0]==='S'?byId(src.id):a[0]==='J'?byId(it.subj?.id):a[0]==='X'?hostOf(src):a[0]==='Z'?byId(f.me):f.me!=null?byId(f.me):A.filter(i=>fit(i,a[1],p)).sort((x,y)=>pow(y)-pow(x))[0];if(!me1||!card(me1).cr)break;
      if(t&&a[5]&&!fit(t,a[5],p))break;
      const walker=i=>!card(i).cr&&(/[PB]/.test(a[6]||'')&&card(i).loy!=null||a[6]==='B'&&!!card(i).bat),left0=i=>card(i).loy!=null?i.loy:cnt(i,'defense'),times=a[2]==='2'?2:1; // P: "target creature or planeswalker", B: or battle; a[2] 2: twice its power
      const b=t||p.ai&&foes(p).flatMap(q=>q.bf).filter(i=>(card(i).cr||walker(i)&&left0(i)<=pow(me1)*times)&&i!==me1&&(!a[5]||fit(i,a[5],p))&&!has(i,'X')&&!prot(i,{...src,c:p.i})&&(walker(i)||tou(i)-(i.dmg||0)<=pow(me1)*times&&!has(i,'I'))).sort((x,y)=>val(y)-val(x))[0];if(!b)break;if(a[3]){me1.mp=(me1.mp||0)+ +a[3];me1.mq=(me1.mq||0)+ +a[3]}const bz=x=>schad(G.players[x.c],x,G.players[(x===me1?b:me1).c],x===me1?b:me1,pow(x)*times,0);if(a[2]&&walker(b)){const d=bz(me1);if(d>0&&placeHit(b,d,undefined,me1)){if(card(b).loy!=null)b.loy-=d;if(card(b).bat)take(b,'defense',d);if(has(me1,'L'))gain(G.players[me1.c],d);wounded(b,{subj:info(b),amt:d});dealtBy(me1,d)}log(p.i,`${card(me1).n} deals ${d} damage to ${card(b).n}.`,b.c===HU&&p.i!==HU?'bad':'');break}
      if(a[2]){const dealt=bz(me1);log(p.i,`${card(me1).n} deals ${dealt} damage to ${card(b).n}.`,b.c===HU&&p.i!==HU?'bad':'');{
        const left=lethalLeft(b,me1),over=a[6]==='C'&&has(me1,'T')?Math.max(0,dealt-left):0,q=G.players[b.c]; // C: with trample, excess damage goes to its controller
        if((!over||left)&&creatureHits(me1,b,dealt-over))noteExcess(X,dealt-over,left);
        if(over){const d=dmgP(q,over,p,me1,card(me1).n);log(p.i,`${card(me1).n}: ${d} damage to ${nm(q)}.`,q.i===HU?'bad':'')}
      }break}
      log(p.i,`${card(me1).n} fights ${card(b).n}.`,b.c===HU&&p.i!==HU?'bad':'');const x=bz(me1),y=bz(b);{const left=lethalLeft(b,me1);if(creatureHits(me1,b,x))noteExcess(X,x,left)}if(byId(me1.id))creatureHits(b,me1,y);break}
    case'dc':discover(f,p,src,X,it,N(a[0]),sn);break;
    case'du':{const L=[];let hit=null;while(p.lib.length&&!hit){const i=p.lib.shift();if(fit(i,a[0],p))hit=i;else L.push(i)}
      p.lib.push(...shuffle(L));if(!hit)break;p.lib.unshift(hit);const c=card(hit);
      if(a[1]==='b'){const x=move(hit,'bf',{c:p.i});log(p.i,`${sn} puts ${c.n} onto the battlefield.`,p.i!==HU?'bad':'');if(x)etb(x)}else{move(hit,'hand');log(p.i,`${sn}: ${c.n} to hand.`)}break}
    case'fcx':{const w=where(f.tg);if(w)freeCast(p,w.c);break}
    case'et2':if(!p.ai){for(const q of alive()){const i=q.lib[0];if(!i)continue;move(i,'ex',{force:1});log(p.i,`${sn} exiles ${card(i).n} from ${vnm(q)}.`,'q');if(!card(i).land)p.tr.unshift({id:G.nid++,s:src.id,n:sn,src:{...src},f:{tr:'k',op:'fcx',a:[card(i).n.replace(/,/g,'‚')],pay:'|',tg:i.id},it:{},g:G.nid++})}break}
    for(const q of alive()){const i=q.lib[0];if(!i)continue;const c=card(i);move(i,'ex',{force:1});log(p.i,`${sn} exiles ${c.n} from ${vnm(q)}.`,'q');const w=where(i.id);if(!c.land&&w&&K(c,'C').length===0&&(!c.aura||p.ai))cast(p,w.c,{pay:{},x:0})}break;
    case'casualtyCopy':{
      const spell=structuredClone(G.stack.find(s=>s.id===it.original)||it.lastSpell);
      const id=G.nid++,copy={...spell,id,g:id,c:{...spell.c,id:G.nid++,objectId:nextObject()},copy:1,sh:1};
      for(const k of ['spent','wardFailed','ok','hold','mw','fb'])delete copy[k];
      if(copy.priced){
        const kill=copy.fx.find(f=>f.op==='K');
        const L=all().filter(t=>costTargetLegal(p,copy.c,kill,t)&&(t.id!==kill.tg||t.objectId!==copy.targetObjects[kill.tg]));
        const pick=rulePick(p,['casualtyTarget',id,L.map(t=>t.id)],sn+' — Copy',
          ['Keep target',...L.map(t=>card(t).n+' ('+G.players[t.c].name+')')],0,null,[null,...L.map(cardChoice)]);
        const t=L[pick-1];
        if(t){kill.tg=t.id;copy.ctl=t.c;copy.targetObjects={[t.id]:t.objectId??0}}
        const chosen=byId(kill.tg);
        if(chosen&&(chosen.objectId??0)===copy.targetObjects[kill.tg]){
          zielt(p,chosen);
          if(!wardPay(p,chosen.id))copy.wardFailed=true;
        }
      }
      G.stack.push(copy);announceCopy(p,copy);mgc(p,card(copy.c));log(p.i,sn+' copied by casualty.');
      break}
    case'enlistBoost':{
      const i=byId(src.id),b=byId(it.helper);
      if(i&&i.objectId===src.objectId)i.mp=(i.mp||0)+(b&&b.objectId===it.helperObject?pow(b):it.helperPower);
      break}
    case'cp':{
      if(a[0]==='S'&&a[1]==='kk'){
        for(let j=0;Number.isSafeInteger(it.kick)&&j<it.kick;j++)apply0({...f,a:['S']},p,src,undefined,it);
        break}
      it=swapOnce(it,p,sn);
      // Jx: exile the card of the event from the graveyard, and only then; Z: the earlier target; V: what was sacrificed;
      // E: what was exiled or discarded as a cost
      if(/^(Jx|Z|V|E)$/.test(a[0])){
        const u=a[0]==='Jx'?it.subj:a[0]==='Z'?X.tg:a[0]==='V'?it.sac:X.dc?.at(-1),x=u?.id!=null?where(u.id):null;
        let o=copySource(u);
        if(!o)break;
        o={...o};
        // half: base power and toughness are half of what it had, rounded up (Saw in Half)
        if(a[4]==='half')a=[...a.slice(0,4),`${Math.ceil(Math.max(0,u.p||0)/2)}/${Math.ceil(Math.max(0,u.q||0)/2)}`,...a.slice(5)];
        if(a[0]==='Jx'){if(x?.z!=='gy')break;move(x.c,'ex',{force:1})}
        apply0({...f,a:['=','',...a.slice(2)],of:o,tg:undefined},p,src,undefined,it);
        break;
      }
      if(a[9]){ // a[9]: up to that many targets
        const L=f.tg!=null||t?[t?.id??f.tg]:(a[0]==='A'?all():p.bf).filter(i=>fit(i,dynF(a[1],p,it),p)&&(i.c===p.i||!has(i,'X'))).sort((x,y)=>val(y)-val(x)).slice(0,num(a[9],p,it)||1).map(i=>i.id);
        for(const id of L)apply0({...f,a:a.slice(0,9),tg:id},p,src,undefined,it);
        break;
      }
      if(a[8]){ // a[8]: that many copies
        const target=t?.id??f.tg??(/^[AT]?$/.test(a[0])?copyPick(p,a[0],dynF(a[1],p,it),src,a[4],a[7])?.id:undefined);
        for(let j=num(a[8],p,it)??1;j-->0;)apply0({...f,a:a.slice(0,8),tg:target},p,src,undefined,it);
        break;
      }
      // F: a copy of each permanent that fits, all chosen before the first token
      if(a[0]==='F'){
        for(const x of all().filter(i=>fit(i,a[1],p)))apply0({...f,a:['=','',...a.slice(2)],of:x},p,src,undefined,it);
        break;
      }
      if(!it.nd&&(p.tdt?.t===G.turns||all().some(s=>card(s).aT))){
        // what is copied decides which rules about tokens count
        const o0=copyOriginal(f,p,src,t,it),other=o0&&copySwap(p,o0,it);
        if(other!=null){token(p,other,1,a[6]&&a[6]!=='b'?1:0,undefined,'k');break}
        const z=o0?Math.min(8,tokenFactor(p,o0)):1;
        if(z>1){const T0=t?.id??f.tg;for(let k=z;k-->0;)apply0({...f,tg:T0},p,src,undefined,{...it,nd:k?2:1});break}
      }
      let[w,,e,k,pt,ac]=a,ex=a[7];const flt=dynF(a[1],p,it.id!=null?it:{...it,id:src.id});if(/^[AT]$/.test(w)&&f.tg!=null&&!t)break;let o=copyOriginal(f,p,src,t,it);
      if(!o||w==='T'&&(o.c!==p.i||flt&&!fit(o,flt,p)))break;const n={id:G.nid++,objectId:nextObject(),o:p.i,c:p.i,sick:1,tk:1};if(it.swap){o=it.swap;pt='';ex=''}copyInto(n,o);X.tok=n.id;(X.toks??=[]).push(n.id);if(card(src).fx.some(f=>f.op==='xtk'))n.mw=madeWith(src);
      if(ac)n.ac=1,n.acp=1;if(a[6]&&a[6]!=='b')n.tap=1;if(pt){const[x,y]=pt.split('/');n.bp=+x;n.bq=+y;n.prt=1}if(k)n.copyKW=(n.copyKW||'')+k;if(e)if(e[0]==='c')n.eoc={t:G.turns,k:e[1]};else if(e[0]==='y'||e==='E')(G.nes??=[]).push({id:n.id,object:n.objectId,z:'bf',p:p.i,act:e==='E'?'E':e[1],how:e[0]==='y'?'y':'',n:sn});else n.eot=e;copyExcept(n,ex,it);if(card(n).loy!=null&&n.loy==null)n.loy=card(n).loy;entC(n,p);p.bf.push(n);if(a[6]?.[0]==='a')joinAttack(p,[n],{...it,def:G.cb?.atks.find(x=>x.id===o.id)?.def??it.def},src,a[6][1]!=null?+a[6][1]:undefined);if(a[6]==='b'&&card(n).cr&&G.cb?.atks.some(x=>x.id===o.id))(G.cb.bl[o.id]??=[]).push(n.id);log(p.i,`${sn}: copy of ${card(n).n}${pt?' as '+pt:''}${e?' until end of turn':''}.`,'');evp('tc',p,{subj:info(n)});etb(n);if(it.nd!==2)copyExtras(p,n,it,n.tap);break}
    case'noCombat':case'drawInstead':{
      const live=byId(src.id);
      if(f.op==='drawInstead'&&rulePick(p,['drawInstead',src.id,it.g],'Draw instead of assigning combat damage?',
          ['Draw a card','Keep combat damage'],p.ai&&live&&combatPower(live)>=G.players[it.def]?.life?1:0))break;
      if(live&&live.objectId===src.objectId)live.noCombat=G.turns;
      if(f.op==='drawInstead')draw(p,1);
      break;
    }
    case'ut':{if(f.tg!=null){if(t&&fit(t,a[0],p)&&!prot(t,src)&&(t.c===p.i||!has(t,'X')))unt(t);break}if(a[1]&&p.ai)break;const i=t||p.bf.filter(i=>i.tap&&fit(i,a[0],p)).sort((x,y)=>(card(y).mana?1:0)-(card(x).mana?1:0)||val(y)-val(x))[0];if(i)unt(i);break}
    case'pa':for(let k=N(a[0]);k-->0;){const F=dynF(a[1],p,it),L=p.hand.filter(h=>fit(h,F,p)&&card(h).perm),i=t||(f.tg!=null?where(f.tg)?.c:L.sort((x,y)=>val(y)-val(x))[0]);if(!i)break;const x=move(i,'bf',{c:p.i,tap:a[2]?1:0});if(x){const z=a[2]||'';X.tok=x.id;log(p.i,`${sn}: ${card(x).n} enters the battlefield from hand.`,p.i!==HU?'bad':'');if(z.includes('h'))x.eot='h';if(z.includes('a'))joinAttack(p,[x],it,src);etb(x)}if(f.tg!=null)break}break;
    case'cw':{const i=byId(src.id);if(i){i.ac=1;log(p.i,`${sn} is crewed.`,'q');for(const id of i.cwl||[]){const x=byId(id);if(x)queue(p,x,fl(x,'cr'),{subj:info(i)})}queue(p,i,fl(i,'cwd'),{subj:info(i)})}break}
    case'et':for(const i of p.bf)i.eot=null;if(G.active===p.i){G.ett=1;log(p.i,`${me} ${vai(p)?'ends':'end'} the turn early (${sn}). Temporary copies stay.`,p.i!==HU?'bad':'')}else log(p.i,`${sn}: the turn of ${vnm(G.players[G.active])} ends.`);
      G.stack=[];if(G.active!==p.i||!p.ai)G.ett=1;break;
    case'sv':{const mv=it.sac?.mv??3,L=p.lib.splice(0,8);let left=mv,n=2;const R=[];for(const i of [...L].filter(i=>{const c=card(i);return c.t.includes('Artifact')&&!c.cr&&!c.land}).sort((x,y)=>card(y).cmc-card(x).cmc))if(n&&card(i).cmc<=left){left-=card(i).cmc;n--;R.push(i)}
      p.lib.push(...shuffle(L.filter(i=>!R.includes(i))));for(const i of R){p.lib.unshift(i);const x=move(i,'bf',{c:p.i});log(p.i,`${sn}: ${card(x).n} enters the battlefield.`);etb(x)}break}
    case'at':if(t){const me=byId(src.id)||src;attach(me,t);if(me.tpx){delete me.tpx;const i=byId(me.at);if(i&&tapAll([i]))log(p.i,`${sn} taps ${card(i).n}.`,'q')}}break;
    case'?':if(p.ai)log(p.i,`${sn}: “${(a.join(',')||'Effect').replace(/‚/g,',').replace(/\u037e/g,';')}” (not automatic)`,'q');break;
    case'ss':{const i=byId(src.id);if(i){log(p.i,`${sn} is sacrificed.`,'q');sacr(i);if(!byId(src.id))X.leftSource=1}break}
    case'xs':{if(f.tr==='S'){X.spellZone='ex';break}const w=where(src.id);/* it left the battlefield before its own trigger or ability resolved: a new object, neither exiled nor returned by the rbi that follows */if(w&&w.z!=='bf'&&/^(?:[ac]|st)/.test(f.tr)&&src.objectId!=null&&w.c.objectId!==src.objectId||w&&w.z!=='gy'&&/^dS/.test(f.tr)){X.lostSource=1;break}if(w){const from=w.z;move(w.c,'ex');if(where(src.id)?.z!==from)X.leftSource=1}break}
    case'us':{const i=a[0]==='X'?byId((byId(src.id)||src).at):a[0]==='J'?byId(it?.subj?.id):a[0]==='Z'?byId(X.tg?.id):byId(src.id);if(i)unt(i);break}
    case'pr':{let k=(a[0]?N(a[0]):1)*2**stat(p,'prx').length;const z=k;for(;k-->0;){for(const i of[...p.bf]){if(i.p1>0)put(i,'p1',1);if(i.loy>0)put(i,'loy',1);if(i.qc)put(i,'qc',1);if(i.lo&&i.lo<lastChapter(card(i)))put(i,'lo',1);for(const q in i.ct||{})if(!/^(stun|finality|defense|.)$/.test(q))put(i,q,1)}
      for(const q of foes(p)){for(const i of q.bf){if(i.p1<0)rawC(i,'m1',1);if(cnt(i,'stun'))rawC(i,'stun',1)}if(q.pm?.poison)putP(q,'poison',1,p.i)}for(const q of['energy','experience'])if(p.pm?.[q])putP(p,q,1)}if(z)log(p.i,`${sn}: Proliferate${z>1?` ${z}×`:''}.`,p.i!==HU?'bad':'');break}
    case'ep':{const i=byId(src.id),c=p.lib[0];if(!c)break;if(card(c).land){move(c,'hand');log(p.i,`${sn} explores: ${card(c).n} to hand.`)}else{if(i)put(i,'p1',1);log(p.i,`${sn} explores and grows.`);if(p.ai&&hv(p,c)<3)move(c,'gy',{force:1})}break}
    case'im':{const k=N(a[0]);if(p.ai&&!a[1]){for(const c of p.lib.slice(0,k))recordExile(X,c);draw(p,k);break}for(let j=0;j<k&&p.lib.length;j++){const c=p.lib[0],ok=!a[1]||fit(c,a[1],p);recordExile(X,c);if(p.ai&&ok){draw(p,1);continue}move(c,'ex',{force:1});const w=where(c.id);if(w&&ok){w.c.im=G.turns;if(a[2]==='n')w.c.imE=playWindow(p,'n').t;if(a[2]==='e')w.c.imE=G.turns+turnsToEnd(p)}if(!ok){log(p.i,`${sn}: ${card(c).n} is exiled.`,'q');continue}log(HU,`${sn}: ${card(c).n} is in exile and can be played.`)}break}
    case'B':{
      const otherSpell=a[4]==='o'&&f.tr==='S',exclude=a[4]==='j'?it?.subj?.id:otherSpell?X.tg?.id:src?.id; // j: all but the creature of the trigger
      if(otherSpell&&exclude==null)break;
      const x=N(a[0]),y=a[1]===a[0]?x:numAI(a[1],p,it);for(const i of a[5]==='A'?all():p.bf)if((a[4]==='o'||a[4]==='j')&&i.id===exclude)continue;else if(a[3]?.startsWith('P*')?!a[3][3]||fit(i,a[3].slice(3),p):card(i).cr&&fit(i,a[3],p)){boost(i,x,y,a[2])}log(p.i,`${sn}: ${a[3]&&a[3]!=='P*'?a[3][0]==='P'?'Matching permanents':'Matching creatures':'Team'} gets ${x||y?`+${x}/+${y}`:'abilities'} ${lastingEnd()}.`.replace(/^(.*: Matching \w+) gets/,'$1 get'));break}
    case'sj':{/* that creature: the trigger's subject, else the target chosen earlier in this ability (f, h use it) */const sb=it?.subj?.id!=null&&it.subj.id!==src?.id?byId(it.subj.id):null,i=sb||(X.tg?byId(X.tg.id):null)||(!sb&&it?.subj?.id===src?.id&&!'fh'.includes(a[0])?byId(it.subj.id):null);if(!i||!card(i).cr&&f.tr!=='pds'&&f.tr!=='tmA'&&f.tr!=='btA')break;if(a[0]==='S'){gainControl(i,p.i,a[1],src);log(p.i,`${sn}: ${p.n} gains control of ${card(i).n}.`,i.c===HU&&p.i!==HU?'bad':'');break}if(a[0]==='z'||a[0]==='t'){if(!i.tap){i.tap=1;btEv(G.players[i.c],i)}if(a[0]==='z')i.frz=1;log(p.i,`${sn}: ${card(i).n} is tapped${a[0]==='z'?' and doesn’t untap next time':''}.`);break}if(a[0]==='f'){i.frz=1;log(p.i,`${sn}: ${card(i).n} doesn’t untap during its controller’s next untap step.`);break}if(a[1]==='e'&&a[0]==='h'){i.eoc={t:G.turns,k:'h'};log(p.i,`${sn}: ${card(i).n} returns to its owner’s hand at end of combat.`,i.c===HU&&p.i!==HU?'bad':'');break}if(a[1]==='e'){i.dec=G.turns;log(p.i,`${sn}: ${card(i).n} will be destroyed at end of combat.`,i.c===HU&&p.i!==HU?'bad':'');break}strike(i,a[0],p,it,sn);break}
    case'P':case'ct':case'dbc':{const ng=f.op==='P'&&a[0][0]==='-',K0=f.op==='ct'?a[0]:ng?'m1':'p1',w=f.op==='dbc'?a[0]:f.op==='ct'?a[2]:a[1],ft=f.op==='dbc'?a[1]:f.op==='ct'?a[3]:a[2],nv=f.op==='ct'?a[1]:a[0],own=p.bf.filter(x=>ctOn(x,ft)&&fit(x,dynF(ft,p,it),p)),hst=ng||K0==='stun';
      const L=w==='A'?own:w==='O'?own.filter(x=>x.id!==src.id&&(byId(src.id)||x.id!==X.tg?.id)):w==='X'?[byId((byId(src.id)||src).at)]:w==='J'?[byId(it.subj?.id)]:w==='Z'?[byId(X.tg?.id)].filter(x=>!ft||x&&fit(x,ft,p)):w==='N'?[byId(X.tok)]:w==='G'?(f.tf!=null?G.players[f.tf]:p).bf.filter(x=>card(x).cr):w==='Q'?foes(p).flatMap(q=>q.bf).filter(x=>card(x).cr&&fit(x,ft,p)):w==='T'?[t||(p.ai||f.auto?ctAim(p,f,it)[0]:null)]:[byId(src.id)];
      if(K0==='dbl'){for(const j of L)if(j&&byId(j.id))doubleCounters(p,j,sn);break}
      const D=[];for(const j of L){if(!j||!byId(j.id))continue;const v=f.op==='dbc'?cnt(j,'p1'):nv==='its'?tou(j):n??(p.ai?numAI:(x,q,z)=>num(x,q,z)??1)(ng?nv.slice(1):nv,p,it),k=put(j,K0,v,f.tr==='dS'&&nv==='tc'&&w==='T'&&ft==='Artifact.Creature'?'modular':undefined);if(k)D.push([j,k])}
      if(D.length)log(p.i,`${sn}: ${D.length>3?`${D.length} creatures get counters`:D.map(([j,k])=>`${card(j).n} gets ${k}× ${ctN(K0)}`).join(', ')}.`,hst&&D.some(([j])=>!j.c)&&p.i!==HU?'bad':'q');break}
    case'bol':{const i=p.bf.filter(x=>card(x).cr).sort((x,y)=>tou(x)-tou(y)||val(y)-val(x))[0];if(i){const k=put(i,'p1',N(a[0]));log(p.i,`${sn}: Bolster, ${card(i).n} gets ${k}× +1/+1.`,'q')}break}
    case'adp':{const i=byId(src.id);if(i&&!cnt(i,'p1')){const k=put(i,'p1',N(a[0]));log(p.i,`${sn} adapts: ${k}× +1/+1.`)}break}
    case'mons':{const i=byId(src.id);if(i&&!i.mons){i.mons=1;const k=put(i,'p1',N(a[0]));log(p.i,`${sn} becomes monstrous: ${k}× +1/+1.`,p.i!==HU?'bad':'');queue(p,i,fl(i,'mo'),{subj:info(i),amt:k,x:N(a[0])})}break}
    case'mva':{const von=a[0]==='S'?byId(src.id):null,zu=t||(p.ai?ctAim(p,{op:'P',a:['1','T']},it)[0]:null);if(!von||!zu||von===zu)break;const K=[];if(von.p1>0)K.push(['p1',von.p1]);if(von.p1<0)K.push(['m1',-von.p1]);for(const k in von.ct||{})K.push([k,von.ct[k]]);for(const[k,n]of K){take(von,k,n);put(zu,k,n)}if(K.length)log(p.i,`All counters move from ${card(von).n} to ${card(zu).n}.`);break}
    case'erb':{const i=byId(src.id),s=it.subj;if(i&&s?.cl)for(const[k,n]of s.cl)put(i,k,n);if(i&&s?.cl?.length)log(p.i,`${sn} takes the counters of ${s.n}.`,'q');break}
    case'ren':{const i=byId(src.id);if(i&&!i.ren){i.ren=1;const k=put(i,'p1',N(a[0]));log(p.i,`${sn} becomes renowned: ${k}× +1/+1.`)}break}
    case'van':{const i=byId(src.id);if(!i)break;if(a[0]==='f'?!cnt(i,'fade'):cnt(i,'time')===1){if(a[0]!=='f')take(i,'time',1);log(p.i,`${sn}: the last time counter is gone.`,'q');sacr(i)}else take(i,a[0]==='f'?'fade':'time',1);break}
    case'pds':{const y=pdZ(p);if(y){if(G.pds?.t!==G.turns)G.pds={t:G.turns,L:[]};G.pds.L.push(y.c.id);log(p.i,`${sn}: ${card(y.c).n} deals no damage this turn.`,p.i!==HU?'bad':'good')}break}
    case'zfk':{const z=a[0]==='T'?t:X.tg&&byId(X.tg.id);if(!z)break;const L=[];if(src.p1>0)L.push(['p1',src.p1]);if(src.qc)L.push(['qc',src.qc]);for(const k in src.ct||{})L.push([k,src.ct[k]]);for(const[k,n]of L)put(z,k,n);if(L.length)log(p.i,`${sn}: the counters go to ${card(z).n}.`,'q');const q=p.bf.find(s=>card(s).eq&&s.at==null&&s.lat===src.id);if(q)attach(q,z);break}
    case'rmc':{const i=a[2]==='T'?t:byId(src.id);if(i){const k=Math.min(cnt(i,a[0]),a[1]==='a'?99:N(a[1]));if(k){take(i,a[0],k);X.rmd=(X.rmd||0)+k;log(p.i,`${card(i).n}: ${k}× ${ctN(a[0])} removed.`,'q')}}break}
    case'spm':for(const q of whoP(a[2],p,f,it))putP(q,a[0],N(a[1]),p.i);break;
    case'sdl':{const i=byId(src.id);if(i){i.sad=G.turns;log(p.i,`${sn} is saddled until end of turn.`,'q')}break}
    case'gf':{const q=foes(p).sort((x,y)=>threat(x)-threat(y))[0];if(q&&a[0]){token(q,a[0],1,a[1]==='t');log(p.i,`${sn}: ${q.name} gets the gift.`);break}if(q){draw(q,1);log(p.i,`${sn}: ${q.name} gets the gift and draws a card.`)}break}
    case'brw':{const Q=f.tgs?f.tgs.map(x=>G.players[+String(x).slice(1)]).filter(Boolean):p.ai?foes(p):[];for(const q of Q)draw(q,1);const i=byId(src.id);if(i)put(i,'qc',1+Q.length);log(p.i,`${sn}: ${Q.length?Q.map(q=>q.name).join(', ')+(Q.length>1?' draw':' draws')+' a card, ':''}${1+Q.length} ingredient counters.`);break}
    case'M':if(a[0]==='each'){ // one mana for each color among your permanents
      if(!p.ai||G.sim||smart(p))for(const k of 'WUBRG')if(p.bf.some(i=>card(i).col.includes(k)&&fit(i,a[1],p)))floatMana(p,k,1,src);
      break}
      if(a[0]==='one')f=oneColorMana(f,p,src,it,sn),a=f.a; // M,one,AMOUNT: "Choose a color. Add N mana of that color"
      {const dv=a[1]==='dv'&&mostDevotion(p,it),k=(dv?num('v'+dv,p,it)||0:N(a[1]))*(/^[ag][^|]*\|[A-Za-z0-9]*T/.test(f.tr)?manaTimes(p,byId(src.id)):1),ky=dv||a[0],made=/^[ag][^|]*\|[A-Za-z0-9]*T/.test(f.tr)&&byId(src.id)&&k>0?manaSwap(manaRules(p).mrp,byId(src.id)):null;if(!p.ai||G.sim||smart(p)){const n1=made?.one?1:k;floatMana(p,made?made.c+(ky.match(/#.*/)?.[0]||''):ky,n1,src,a[2]==='k');log(p.i,`${sn}: ${n1} mana${vai(p)?'':' in the pool'}.`,'q')}break}
    case'I':if(p.ai&&a[1]==='Y'&&p.lib.length<25)break;for(const q of whoP(a[1],p,f,it)){const L=[];for(let k=a[2]==='x'?NQ(a[0],q):millAmount(q,NQ(a[0],q));k-->0&&q.lib.length;){L.push(q.lib[0]);if(a[2]==='x')recordExile(X,q.lib[0]);move(q.lib[0],a[2]==='x'?'ex':'gy',{force:1})}(X.ml??=[]).push(...L.map(i=>i.id));if(L.length)log(p.i,`${sn}: ${vai(q)?q.name+(a[2]==='x'?' exiles':' mills'):a[2]==='x'?'you exile':'you mill'} ${q.ai&&L.length>4?L.length:group(L.map(i=>card(i).n))}.`,q.i===HU&&p.i!==HU?'bad':'q')}break;
    case'Z':for(const q of whoP(a[0]||'Y',p,f,it)){ // Z,WHO,N
      const k=a[1]?N(a[1]):1;
      for(let j=0;j<k;j++)(G.xtra??=[]).push(q.i);
      if(k>0)log(q.i,`${vai(q)?q.name+' gets':'You get'} ${k>1?k+' extra turns':'an extra turn'}.`,q.i!==HU?'bad':'');
    }break;
    case'V':G.fog=1;break;
    case'pva':G.pva=(G.pva||[]).filter(x=>x.t===G.turns);G.pva.push({t:G.turns,w:a[0],...(a[0]==='c'?{}:{p:p.i})});log(p.i,`${sn}: damage is prevented this turn.`,'q');break;
    case'X':swapGraveyards(f,p,sn);break; // Living Death (graveyard-returns.js)
  }
  sba();
}
const CN={5:'shadow',ingredient:'ingredient',supply:'supply',verse:'verse',spore:'spore',storage:'storage',depletion:'depletion',ice:'ice',wish:'wish',divinity:'divinity',fade:'fade',level:'level',p1:'+1/+1',m1:'−1/−1',loy:'loyalty',defense:'defense',lo:'chapter',qc:'counter',stun:'stun',shield:'shield',finality:'finality',charge:'charge',oil:'oil',time:'time',quest:'quest',F:'flying',R:'reach',T:'trample',H:'haste',V:'vigilance',D:'deathtouch',L:'lifelink',1:'first strike',2:'double strike',I:'indestructible',X:'hexproof',M:'menace'};
const ctN=k=>CN[k]||k[0].toUpperCase()+k.slice(1);
const nm=q=>vai(q)?q.name:'you',vnm=q=>vai(q)?q.name:'dir';
// damage doublers and prevention: P deals n damage with source s to player q (or their permanent t)
let SRC=null;
// the fetched land permanently becomes a 0/0 Fractal creature with one counter per land that entered this turn
function fractal(i){const p=G.players[i.c],n=p.bf.filter(x=>card(x).land&&x.ent===G.turns).length;animatePermanent(i,i.anp='0~0~~Fractal~UG');i.anpStamp=i.anStamp;put(i,'p1',n);log(p.i,`${card(i).n} becomes a Fractal creature with ${n} counter${n===1?'':'s'}.`,'q')}
function schad(P,s,q,t,n,cb,preview=false){
  if(n<=0)return 0;let npm;const np=()=>npm??=unpreventable(P,s,cb);
  if((damageStopped(s,t,cb)||!t&&(pState(q,'e')||pProtected(q,s)))&&!np())return RDU=[],0;
  n=redirect(P,s,q,t,n,cb,preview);
  if(n<=0)return 0;
  const mods=[],rules=[];
  for(const z of all())if(card(z).aD)for(const f of card(z).fx)if(f.op==='sd'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z)))rules.push([z,f.a,card(z).n]);
  for(const r of G.sdm||[])if(r.t===G.turns||r.u>=G.turns)rules.push([r,r.a,r.n]);
  for(const [z,a,name] of rules){
    if(a[1]==='Y'&&z.c!==P.i||a[1]==='O'&&z.c===P.i||a[1]==='a'&&(z.c!==P.i||s?.id===z.id)||a[1]==='S'&&s?.id!==z.id||a[1]==='H'&&(s?.id==null||s.id!==z.at)||a[2]==='O'&&q.i===z.c||a[2]==='Y'&&q.i!==z.c||a[2]==='J'&&q.i!==z.chp||a[2]==='H'&&q.i!==z.atp||a[2]==='E'&&q.i!==z.seat||a[3]==='n'&&cb||a[3]==='c'&&!cb||a[4]&&!(s&&fit(s,a[4],P))||(a[5]==='-'?t:a[5]==='@s'?t?.id!==z.id:a[5]==='@h'?!t||t.id!==z.at:a[5]&&!(t&&fit(t,a[5],q)))||a[6]&&t?.id===z.id)continue;
    if(a[0]==='i'){if(!preview)damageBecomes(z,a[7],n,s,t,q,P);return 0} // something else happens instead (replacing.js)
    if(!['x','+','h','c','=','^','l'].includes(a[0][0])){ // 0 prevents everything, -N that much, m1 all but 1
      if(np())continue;
      if(a[0]==='0'){if(!preview)prevented(a[7],z.c,n,s,t,P);return 0}
      const op=a[0]==='m1'?'m1':'-'+(num(a[0].slice(1),G.players[z.c],z)||0);
      if(op!=='-0')mods.push({id:z.id,name,op});
      continue;
    }
    mods.push({id:z.id,name,op:modifierOp(z,a[0])});
  }
  const rank=e=>'x+h'.indexOf(e.op[0]);
  mods.sort((a,b)=>rank(a)-rank(b));
  const shields=damageShields(P,s,q,t,cb).filter(()=>!np()),old=t||q;
  if(preview){n=replaceAmount(q,'Damage',n,mods,true);for(const r of shields)n-=r.n==null||r.n==='1x'?n:Math.min(n,r.n);return n}
  if(old.pvn?.t===G.turns&&old.pvn.n>0&&!np())shields.push({old,n:old.pvn.n});
  const use=r=>r.old?m=>pvUse(r.old,m):m=>useShield(r,m,s,t,cb,P);
  // a shield that stops everything and does nothing else: no order to choose, no other shield is used up
  const whole=shields.find(r=>!r.old&&r.n==null&&!r.then);if(whole)return use(whole)(n);
  if(!mods.length){for(const r of shields)if(n>0)n=use(r)(n);return n}
  shields.forEach((r,k)=>mods.push({id:'shield'+k,op:'prevent',name:r.n==null?'Prevent it':r.n==='1x'?'Prevent it once':'Prevent up to '+r.n,use:use(r)}));
  return replaceAmount(q,'Damage',n,mods,preview);
}
// ---- prevention (CR 615) ----
// Damage that can't be prevented (CR 615.12): npv for the whole turn, npv,S for what one spell or ability deals, N:npv[,c combat only][,Y sources you control, S this one]
function unpreventable(P,s,cb){
  if(G.npv?.t===G.turns&&(G.npv.all||s&&G.npv.L.includes(s.id+':'+(s.objectId??0))))return true;
  for(const z of all())for(const f of card(z).fx)if(f.op==='npv'&&f.tr==='N'&&(f.a[0]!=='c'||cb)&&(f.a[1]==='S'?z.id===s?.id:f.a[1]!=='Y'||z.c===P?.i)&&(!f.cnd||cond(f.cnd,G.players[z.c],z)))return true;
  return false;
}
// Sources that deal no damage at all, and protection.
function damageStopped(s,t,cb){
  if(cb&&G.fog)return true;
  if(cb&&t&&t.ndm===G.turns)return true;
  if(!s)return false;
  if(G.pds?.t===G.turns&&G.pds.L.includes(s.id))return true;
  if(t&&t.id!=null&&(s.k||s.t!=null)&&protL(t).some(f=>costHit(card(s),f.a[0])))return true;
  if(t&&t.id!=null&&fromChosen(t,s.c))return true;
  if(s.nby?.t===G.turns&&(cb||s.nby.a))return true;
  if(s.id==null||!G.at)return false;
  const S=byId(s.id); // an Aura: "prevent all damage that would be dealt by enchanted creature"
  return !!S&&atts(S).some(z=>card(z).fx.some(f=>f.op==='pdx'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z))&&(f.a[0]!=='c'||cb)));
}
/* psh,TO,FROM,KIND,AMOUNT,THEN: a shield for the rest of the turn.
   TO and FROM: parts joined by &. '' everything, Y you, P each player, S this card, H what it is attached to, Z the earlier
   target, else a filter (.mine and .opp are seen from the shield's controller, checked when the damage would be dealt).
   FROM ?FILTER: a source of your choice, chosen on resolution. KIND: c combat damage, n other damage.
   AMOUNT: '' all of it, 1x the next time, N the next N damage. THEN: see prevented. */
function shieldPart(w,r,q,t,s){
  const me=G.players[r.c];
  return w.split('&').some(x=>x===''?true:x==='Y'?!t&&q?.i===r.c:x==='P'?!t&&!!q:x==='O'?!t&&!!q&&q.i!==r.c:x==='pl'?!t&&q?.i===r.seat
    :x==='id'?!!(t||s)&&(t||s).id===r.id&&(s||(t.objectId??0)===r.obj):!!(t||s)&&fit(t||s,x,me));
}
const damageShields=(P,s0,q,t,cb)=>{const s=s0&&s0.c==null?{...s0,c:P?.i}:s0;return(G.psh||[]).filter(r=>r.t===G.turns&&(r.kind!=='c'||cb)&&(r.kind!=='n'||!cb)&&(r.n!=='1x'||r.used==null||r.used===damageEvent(cb))&&r.n!==0
  &&shieldPart(r.to.w,{...r.to,c:r.c},q,t,null)&&(r.from.w===''||!!s&&shieldPart(r.from.w,{...r.from,c:r.c},null,null,s)))
  .sort((a,b)=>(a.n==null?0:a.n==='1x'?2:1)-(b.n==null?0:b.n==='1x'?2:1))};
// damage dealt at the same time is one event: "the next time" covers all of it
const damageEvent=cb=>cb?'c'+(G.cb?.sh??'')+':'+G.step:'e'+(G.an||0);
function useShield(r,n,s,t,cb,P){
  const k=r.n==null||r.n==='1x'?n:Math.min(n,r.n);
  if(cb&&G.cb)G.cb.sh??=G.nid++;
  if(r.n==='1x')r.used=damageEvent(cb);else if(r.n!=null)r.n-=k;
  log(r.c,`${r.sn}: ${k} damage prevented.`,'q');
  prevented(r.then,r.c,k,s,t,P);
  return n-k;
}
// What happens for prevented damage: H you gain that much life, P that many +1/+1 counters on the creature, D the source's
// controller draws that many cards, M each opponent mills that many, O<token> you create that many tokens
function prevented(then,seat,k,s,t,P){
  if(!then||k<=0)return;const p=G.players[seat];
  if(then==='H')gain(p,k);
  else if(then==='P'){if(t&&byId(t.id))put(t,'p1',k)}
  else if(then==='D'){if(P)draw(P,k)}
  else if(then==='M'){for(const q of foes(p))millCards(q,k,'gy','Prevented damage')}
  else if(then[0]==='O')token(p,+then.slice(1),k);
}
// the sources a player can name: spells and abilities on the stack, then permanents
function damageSources(p,flt){
  if(flt==='any')flt='';
  const L=[],add=i=>{if(i&&i.id!=null&&!L.some(x=>x.id===i.id)&&(!flt||fit(i,flt,p)))L.push(i)};
  for(const x of [...G.stack].reverse())add(x.trig?byId(x.c?.id)||x.c:x.c);
  const hot=i=>G.cb?.atks.some(a=>a.id===i.id)||Object.values(G.cb?.bl||{}).some(b=>b.includes(i.id));
  for(const i of all().filter(hot).sort((a,b)=>pow(b)-pow(a)))add(i);
  for(const q of [...foes(p),p])for(const i of q.bf)add(i);
  return L;
}
// how much a shield would save the player now: damage from the current combat and from spells that wait on the stack
function shieldGain(p,r){
  let mine=0,v=0;
  const ok=(P,s,q,t,cb)=>(r.kind!=='c'||cb)&&(r.kind!=='n'||!cb)&&shieldPart(r.to.w,{...r.to,c:p.i},q,t,null)&&(r.from.w===''||shieldPart(r.from.w,{...r.from,c:p.i},null,null,s));
  const most=n=>r.n==null||r.n==='1x'?n:Math.min(n,r.n);
  for(const a of G.cb?.atks||[]){
    const i=byId(a.id),q=G.players[a.def];if(!i||a.pw!=null)continue;
    const B=(G.cb.bl[a.id]||[]).map(byId).filter(Boolean);
    if(!isBlocked(G.cb,a)&&ok(G.players[i.c],i,q,null,1)){const n=most(schad(G.players[i.c],i,q,null,pow(i),1,true));if(q===p)mine+=n;else if(i.c===p.i)v-=n*.4}
    for(const b of B){
      if(pow(b)>=tou(i)&&ok(G.players[b.c],b,G.players[i.c],i,1))v+=val(i)*(i.c===p.i?.5:-.5);
      if(pow(i)>=tou(b)&&ok(G.players[i.c],i,G.players[b.c],b,1))v+=val(b)*(b.c===p.i?.5:-.5);
    }
  }
  for(const x of G.stack)if(x.p!==p.i)for(const f of x.fx||[])if(f.tf===p.i&&(f.op==='K'||f.op==='L'&&f.a[2]==='d')&&ok(G.players[x.p],x.c,p,null,0))mine+=most(num(String(f.a[f.op==='K'?1:0]).replace('#',''),G.players[x.p],x)||0);
  return v+(mine>=p.life?9:mine*.4);
}
// the shield an effect makes; from: the chosen source, if the effect wants one
function shieldOf(p,f,src,X,from){
  const [to='',fr='',kind='',amt='',then='']=f.a,me=src&&(byId(src.id)||src);
  const part=(w,x)=>x==='S'?{w:'id',id:me?.id,obj:me?.objectId??0}:x==='H'?{w:'id',id:me?.at,obj:byId(me?.at)?.objectId??0}
    :x==='Z'?(X.tg&&X.tgl!=='p'?{w:'id',id:X.tg.id,obj:byId(X.tg.id)?.objectId??0}:X.tp!=null?{w:'pl',seat:X.tp}:{w:'id',id:me?.id,obj:me?.objectId??0}):{w:x}; // no target: "it" is the card itself (Goblin Snowman)
  const T=part(to,to);
  return {t:G.turns,c:p.i,to:T,from:fr[0]==='?'?{w:'id',id:from?.id}:part(fr,fr),kind,n:amt===''?null:amt==='1x'?'1x':amt,then};
}
function shieldEffect(f,p,src,X,N,sn){
  const [to='',fr='',,amt='']=f.a;let from=null;
  if((to==='Z'||fr==='Z')&&!X.tg&&X.tp==null&&(X.tgGone||!byId(src?.id)))return; // its target is gone
  if(fr[0]==='?'){
    const L=damageSources(p,fr.slice(1));if(!L.length)return;
    let best=0;
    if(p.ai){const S=L.map(i=>shieldGain(p,shieldOf(p,f,src,X,i)));best=S.indexOf(Math.max(...S))}
    const k=rulePick(p,['source',src?.id,f.ax??0],sn+': choose a source',L.map(i=>card(i).n+(i.c!==p.i?' ('+G.players[i.c].name+')':'')),best,null,L.map(cardChoice));
    from=L[k];
  }
  const r=shieldOf(p,f,src,X,from);r.sn=sn;
  if(amt!==''&&amt!=='1x'){r.n=N(amt);if(!(r.n>0))return}
  G.psh=(G.psh||[]).filter(x=>x.t===G.turns);G.psh.push(r);
  log(p.i,`${sn}: ${from?'damage from '+card(from).n:r.n==null?'damage':r.n==='1x'?'the next damage':'the next '+r.n+' damage'} is prevented this turn.`,'q');
}
// The source's side (request 263): "~ deals damage" (hda), "~ deals combat damage" (hdc), and the same for the permanent an Aura or
// Equipment is attached to (xha, xhc; to a player: xhp). Damage dealt at the same time is one event, so combat damage comes as a sum.
function dealtBy(s,n,cb){
  const i=s&&n>0&&byId(s.id);if(!i)return;
  const X={subj:info(i),xc:i.c,amt:n},on=k=>cb?[k+'a',k+'c']:[k+'a'];
  for(const k of on('hd'))queue(G.players[i.c],i,fl(i,k),X);
  for(const z of atts(i))for(const k of on('xh'))queue(G.players[z.c],z,fl(z,k),X);
}
function dmgEv(P,s,q,n,cb){ // triggers "deals damage to a player"
  if(cb&&G.ini===q.i&&P.i!==q.i&&n>0)takeIni(P);
  const i=s&&byId(s.id);if(i)i.hy=q.i+'-'+G.turns;if(!s)return;const X={subj:info(s),xc:q.i,def:q.i,amt:n};if(i){queue(P,i,fl(i,'dpS'),X);for(const z of atts(i))queue(G.players[z.c],z,fl(z,'xhp'),X)}
  if(!cb&&q!==P)for(const z of[...P.gy])if(card(z).gR)queue(P,z,fl(z,'dn').filter(f=>(f.op==='bre'||fromGY(f))&&fit(s,f.flt,P)),X); // Asgardian Inspiration, from the graveyard
  for(const z of withEm(P)){queue(P,z,fl(z,'dp').filter(f=>fit(s,f.flt,P)),X);if(!cb&&q!==P)queue(P,z,fl(z,'dn').filter(f=>fit(s,f.flt,P)),X);/* noncombat damage to an opponent */const L=fl(z,'dp1').filter(f=>fit(s,f.flt,P));if(L.length){const k='d'+z.id+':'+q.i+':'+(cb?'c'+cb:G.an);if(!(G.once??={})[k]){G.once[k]=1;queue(P,z,L,X)}}}}
function dmgP(q,n,P,s,sn){
  n=schad(P,s,q,null,n,0);if(n<=0||q.dead)return 0;if(q.palm&&P!==q){q.palm=0;log(q.i,`Deflecting Palm prevents ${n} damage and throws it back.`,'good');dmgP(P,n,q,{k:'Deflecting Palm',id:-1,c:q.i,o:q.i},'Deflecting Palm');return 0}
  const i=s&&byId(s.id);if(isSource(i||s)&&has(i||s,'n'))putP(q,'poison',n,P.i);else hurt(q,n,sn,1,false,P.i);if(i&&has(i,'L'))gain(P,n);if(n>=5)evp('d5',P);dmgEv(P,s,q,n,0);dealtBy(i,n);return n}
const shield=(t,n)=>n>1&&G.players[t.c].bf.some(s=>s.id!==t.id&&card(s).fx.some(f=>f.op==='pv'&&fit(t,f.a[0],G.players[t.c])))?1:n;
// "prevent the next N damage" shields on a player or a permanent, valid this turn
function pvUse(o,n){if(n>0&&o?.pvn&&o.pvn.t===G.turns&&o.pvn.n>0){const k=Math.min(n,o.pvn.n);o.pvn.n-=k;n-=k;log(o.lib?o.i:o.c,`${k} damage prevented.`,'q')}return n}
// "If damage would be dealt to ~, prevent that damage. Remove a +1/+1 counter from it" and kin (N:phd,MODE[,c]): 1 one counter off, n that many off, g that many +1/+1 on, m that many -1/-1 on; c only while it has a +1/+1 counter
function phdU(t,n,np=()=>false){const f=card(t).fx.find(f=>f.op==='phd'&&f.tr==='N');if(f?.a[2]==='i')np=()=>false;if(!f||n<=0||f.a[1]==='c'&&!cnt(t,'p1'))return false;const m=f.a[0];if(m==='1')take(t,'p1',1);else if(m==='n')take(t,'p1',Math.min(n,cnt(t,'p1')));else if(m==='g')put(t,'p1',n);else if(m==='m'&&!np())put(t,'m1',n);if(!np())log(t.c,f.a[2]==='i'?`${card(t).n} replaces ${n} damage.`:`Damage to ${card(t).n} is prevented.`,'q');return true}
const pdTo=(t,cb)=>G.at&&atts(t).some(z=>card(z).fx.some(f=>f.op==='pdx'&&f.tr==='N'&&f.a[1]==='b'&&(f.a[0]!=='c'||cb))); // "… dealt to and dealt by enchanted creature"
// "prevent all damage that would be dealt to creatures / to you and creatures you control this turn" (pva)
const pvaHit=t=>t.pva===G.turns||(G.pva||[]).some(x=>x.t===G.turns&&(x.w==='c'||(x.w==='cy'||x.w==='ycy')&&x.p===t.c));
/* N:npd,c,FLT: only damage from sources that fit FLT; @bd = a creature this one blocks, @bg = a creature blocking this one */
const npdS=(f,t,s)=>!f.a[1]||!!s&&(f.a[1]==='@bd'?(G.cb?.bl?.[s.id]||[]).includes(t.id):f.a[1]==='@bg'?(G.cb?.bl?.[t.id]||[]).includes(s.id):fit(s,f.a[1],G.players[s.c]||G.players[0]));
// a card or token, not a last-known snapshot (info), whose t is a type line
function isSource(s){return !!s&&(s.k!=null||typeof s.t==='number')}
// Marks damage on a creature; false when it was prevented. Shields that also do something else still do it when damage can't be prevented (CR 615.12).
// noncombat damage from the creature s itself (a fight, "deals damage equal to its power"): its lifelink counts
// Excess damage (CR 120.10): what goes beyond lethal damage, which is 1 from a source with deathtouch, or beyond the loyalty or defense.
// lethalLeft is asked before the damage is dealt, noteExcess adds up what an effect dealt "this way" (amounts exs and hd).
const CARDTYPES=['Artifact','Battle','Creature','Enchantment','Instant','Kindred','Land','Planeswalker','Sorcery'];
function lethalLeft(t,s){
  const c=card(t),L=[];
  if(c.cr){const left=Math.max(0,tou(t)-(t.dmg||0));L.push(isSource(s)&&has(s,'D')?Math.min(left,1):left)}
  if(c.loy!=null)L.push(Math.max(0,t.loy||0));
  if(c.bat)L.push(cnt(t,'defense'));
  return L.length?Math.min(...L):0;
}
function noteExcess(X,n,left){if(n>0){X.hd=(X.hd||0)+n;X.exs=(X.exs||0)+Math.max(0,n-left)}}
// returns whether the damage was dealt
function creatureHits(s,t,n){const hit=hurtCr(t,n,undefined,s);if(hit&&has(s,'L'))gain(G.players[s.c],n);return hit}
function hurtCr(t,n,late,s){
  let npm;const np=()=>npm??=unpreventable(G.players[s?.c],s,!!late),stopped=()=>{log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return false};
  if(pdTo(t,!!late)&&!np())return false;
  if(pvaHit(t)&&!np())return stopped();
  if(phdU(t,n,np)&&(!np()||card(t).fx.some(f=>f.op==='phd'&&f.a[2]==='i')))return false;
  if(card(t).fx.some(f=>f.op==='npd'&&f.tr==='N'&&(f.a[0]!=='c'||late)&&npdS(f,t,s))&&!np())return stopped();
  if(!np())n=shield(t,n);
  if(cnt(t,'shield')){take(t,'shield',1);log(t.c,`The shield counter protects ${card(t).n}.`,'q');if(!np())return false}
  if(n<=0)return false;
  t.damageTurn=G.turns;
  if(isSource(s)&&has(s,'D'))t.deathHit=true;
  if(isSource(s)&&(has(s,'n')||has(s,'o')||globalWither()||card(s).fx.some(f=>f.tr==='N'&&f.op==='wither')))put(t,'m1',n,'',s.c);else t.dmg=(t.dmg||0)+n;
  if(s?.id!=null){if(t.dbt!==G.turns){t.dbt=G.turns;t.dby=[]}if(!t.dby.includes(s.id))t.dby.push(s.id)}
  if(t.dmg>tou(t)&&!(G.exd??=[]).includes(t.c))G.exd.push(t.c);
  if(late){late.push([t,n,s]);return true}
  enrage(t,n);dealtBy(s,n);return true;
}
// Damage to a planeswalker or battle: false when it is prevented ("prevent all damage that would be dealt to him this turn", a shield
// counter). One that is a creature too takes it both ways: marked here, the loyalty is the caller's (CR 120.3).
function placeHit(t,n,late,s){
  if(card(t).cr)return hurtCr(t,n,late,s);
  const np=()=>unpreventable(G.players[s?.c],s,!!late),stopped=()=>{log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return false};
  if(t.pva===G.turns&&!np())return stopped();
  if(cnt(t,'shield')){take(t,'shield',1);log(t.c,`The shield counter protects ${card(t).n}.`,'q');if(!np())return false}
  return true;
}
// umbra armor: the aura is destroyed instead and the damage is removed
function umbra(i){const a=atts(i).find(s=>card(s).aura&&card(s).fx.some(f=>f.op==='umb'&&f.tr==='N'));if(!a)return false;if(card(a).fx.some(f=>f.op==='umb'&&f.a[0]==='s')){i.dmg=0;log(a.c,`${card(a).n} is sacrificed instead of ${card(i).n} being destroyed.`);grantUntilCleanup(i,'I');sacr(a);return true}i.dmg=0;log(a.c,`${card(a).n} is destroyed instead of ${card(i).n} (umbra armor).`);move(a,'gy');return true}
function enrage(t,n){const p=G.players[t.c],u=info(t),it={subj:u,amt:n};if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;queue(p,t,fl(t,'dd').filter(f=>f.flt==null),it);for(const s of atts(t))queue(G.players[s.c],s,fl(s,'xdd'),{...it,xc:p.i});for(const s of withEm(p))if(onDuty(s))queue(p,s,fl(s,'dd').filter(f=>f.flt!=null&&fit(t,f.flt,p)),it);wounded(t,it);G.ed--}
// ddA=FILTER: any permanent is dealt damage, a planeswalker or battle too
function wounded(t,it){for(const q of alive())for(const s of withEm(q))if((card(s).aB||s.gx)&&onDuty(s))queue(q,s,fl(s,'ddA').filter(f=>fit(t,f.flt,q)),{...it,xc:t.c})}
// Into the library at a certain place (request 268): 2 or 3 = second or third from the top; T, 2B: the player `by` chooses the
// top or the bottom, or second from the top or the bottom
const LIBPLACE={y2:'2',y3:'3',yT:'T',yB:'2B',yb:'b',yx:'x'};
// a commander's owner may choose the command zone instead (CR 903.9b), so it isn't always in the library afterwards
function libraryPlace(i,how,by,sn){
  const own=G.players[i.o],name=card(i).n;
  if(how==='T'||how==='2B'){
    const high=how==='T'?'On top':'Second from the top';
    how=rulePick(by,['libraryPlace',i.id,i.objectId??0,G.an],sn+' — '+name,[high,'On the bottom'],isTok(i)||val(i)>1.5===(by===own)?0:1)?'b':how==='T'?'1':'2';
  }
  const had=new Set(own.lib.map(x=>x.id)),r=move(i,how==='b'?'lib':'top'),k=own.lib.findIndex(x=>!had.has(x.id));
  if(k===0&&+how>1){const [x]=own.lib.splice(0,1);own.lib.splice(+how-1,0,x)}
  if(k>=0)log(own.i,`${sn}: ${name} goes ${{b:'on the bottom',1:'on top',2:'second from the top',3:'third from the top'}[how]||`number ${how} from the top`} of ${vai(own)?own.name+'’s':'your'} library.`,'q');
  return r;
}
function strike(i,m,p,it,sn,n){
  const c=card(i),me=i.c===HU&&p.i!==HU;
  if(m==='o'){if(sn)log(p.i,`${c.n} phases out.`,me?'bad':'');phaseOut([i]);return}
  if(LIBPLACE[m]){if(sn&&(G.net?i.c!==p.i:me))stOf(i.c).rem++;libraryPlace(i,m==='yx'?String((it?.x||0)+1):LIBPLACE[m],G.players[i.o],sn||'');return}
  if(m==='d'&&has(i,'I')){if(sn)log(p.i,`${c.n} is indestructible.`);return}
  if(m[0]==='#'){const z=SRC&&byId(SRC.id),d=schad(p,SRC,G.players[i.c],i,n??numAI(m.slice(1),p,it),0);if(sn)log(p.i,`${sn}: ${d} damage to ${c.n}.`,me?'bad':'');if(d<=0)return 0;i.dmt=G.turns;const left=lethalLeft(i,z||SRC);if(c.loy!=null||c.bat){if(!placeHit(i,d,undefined,z||SRC))return 0;if(c.loy!=null)i.loy-=d;if(c.bat)take(i,'defense',d);if(!c.cr){wounded(i,{subj:info(i),amt:d});dealtBy(z,d)}}else{if(!hurtCr(i,d,undefined,z||SRC))return 0}if(z&&has(z,'L'))gain(p,d);if(it?.g!=null)noteExcess(cxo(it),d,left);return d}
  if(m[0]==='~'){const[x,y]=m.slice(1).split('/').map(Number);boost(i,x,y);if(sn)log(p.i,`${sn}: ${c.n} gets ${x<0?'−'+-x:'+'+x}/${y<0?'−'+-y:'+'+y}.`,me?'bad':'');return}
  if(m[0]==='-'){const d=n??numAI(m.slice(1),p,it);i.mp=(i.mp||0)-d;i.mq=(i.mq||0)-d;if(sn)log(p.i,`${sn}: ${c.n} gets −${d}/−${d}.`,me?'bad':'');return}
  if(m==='d'&&c.cr&&umbra(i))return;
  if(m==='d'&&(i.rg&&i.nrt!==G.turns&&!(SRC&&card(SRC)?.fx.some(f=>f.op==='nrg'&&f.tr==='N'&&(!f.cnd||SRC.kkd)))||cnt(i,'shield'))){const sh=cnt(i,'shield');if(sh)take(i,'shield',1);else{i.rg--;tapAll([i]);i.dmg=0}log(i.c,`${c.n} survives (${sh?'shield counter':'regeneration'}).`);return}
  if(sn&&(G.net?i.c!==p.i:me))stOf(i.c).rem++;
  if(sn)log(p.i,`${sn} ${{d:'destroys',x:'exiles',h:'returns to hand:',s:'shuffles away:',t:'puts on top of the library:',q:'sacrifices'}[m]} ${c.n}.`,me?'bad':'');
  if(m==='q')sacr(i);else move(i,{d:'gy',x:'ex',h:'hand',s:'lib',t:'top'}[m]);
}
// Players a source dealt combat damage to this turn (filter hitBy).
function noteHit(s,q){
  if(G.hits?.t!==G.turns)G.hits={t:G.turns,L:[]};
  const c=card(s);
  G.hits.L.push({id:s.id,o:s.objectId??0,q:q.i,...(c.cr&&{c:s.c,y:c.t,...(c.chg&&{chg:1}),...(s.cmd&&{cmd:1})})});
}
function wasHitBy(id,q){
  if(G.hits?.t!==G.turns)return false;
  const live=byId(id);
  return G.hits.L.some(h=>h.id===id&&h.q===q&&(!live||(live.objectId??0)===h.o));
}
// request 286: the cards one instruction exiled, for "if a creature card was exiled this way" (amount xl.FILTER)
const cardSeen=i=>({id:i.id,k:i.k,o:i.o,c:i.o});
function recordExile(X,i){(X.xl??=[]).push(cardSeen(i))}
const seenThisWay=(L,F,p)=>(L||[]).filter(i=>!F||i.k&&fit({id:-1,k:i.k,o:i.o,c:i.o},F,p)).length;
// The permanents destroyed (kl) or sacrificed (sl) this way as they were: amounts kl.FILTER, kd.FILTER (those that died) and sl.FILTER
const goneSnap=i=>({...i,id:-1,x0:i.id,pw:pow(i),tu:tou(i)});
function recordKill(X,snap){
  const w=where(snap.x0);
  (X.kl??=[]).push({...snap,...(w?.z!=='ex'&&{dd:1})});
}
function recordDiscard(X,i){
  (X.dc??=[]).push({...info(i),k:i.k});
  X.discarded=(X.discarded||0)+1;
}
function effectSacrifice(i,group){
  const snap=group!=null&&byId(i.id)===i?goneSnap(i):null,u=sacr(i);
  if(group!=null&&u){
    const X=cxo({g:group});
    if(snap)(X.sl??=[]).push(snap);
    X.sacrificed=(X.sacrificed||0)+1;
  }
}
// N:nsa: spells and abilities your opponents control can't cause you to sacrifice permanents (CR 101.2).
// SRC and CAUSE describe the effect that is being carried out. Costs you pay are not affected.
let CAUSE=null;
const asCause=(by,run)=>{const c=CAUSE;CAUSE=by??null;try{return run()}finally{CAUSE=c}}; // a choice that is carried out later
const sacrificeBanned=q=>CAUSE!=null&&CAUSE!==q.i&&stat(q,'nsa').length>0;
function edict(q,ts,n,sn,flt,g,xid,group){
  const cannot=()=>{if(g==='d'&&q.hand.length)apply({op:'Q',a:['1','T'],tf:q.i,m:0,tr:'S',by:CAUSE??undefined},q,where(xid)?.c||null,undefined,{})}; // "each player who can't discards a card"
  if(sacrificeBanned(q)){log(q.i,`${sn}: ${nm(q)} can’t be made to sacrifice.`,'q');cannot();return}
  let L=q.bf.filter(i=>matches(i,ts)&&!unsacrificed(i)&&!(g==='o'&&i.id===xid)&&(!flt||fit(i,flt,q)));if(g==='g'&&L.length){const m=Math.max(...L.map(i=>card(i).cmc));L=L.filter(i=>card(i).cmc===m);flt='mv'+m}
  if(g==='p'&&L.length){const m=Math.max(...L.map(pow));L=L.filter(i=>pow(i)===m);if(m>=0)flt=(flt?flt.split('/').map(x=>x+'.pw'+m).join('/'):'pw'+m)} // the greatest power among them
  if(!L.length){cannot();return}
  if(q.ai)for(const i of L.sort((a,b)=>val(a)-val(b)).slice(0,n)){log(q.i,`${q.name} sacrifices ${card(i).n}.`);effectSacrifice(i,group)}
  else G.prompts.push({t:'sac',h:q.i,n:Math.min(n,L.length),ts,flt,s:sn,sacGroup:group,no:g==='o'?xid:undefined});
}
// revealing cards from the top of libraries (requests 176 and 177)
/* ru,WHO,FILTER,COUNT,DEST,REST,MOD: WHO reveals cards from the top of the library until COUNT cards fit.
   WHO: a player code of whoP, T target player, To target opponent. FILTER may end in '~' and a comparison with the sacrificed
   card, the earlier target or the card of the event: ct shares a creature type, card shares a card type, gt / lt / le / eq
   higher, lower, at most the same or the same mana value.
   DEST: h hand, g graveyard, b battlefield, y battlefield under your control; t tapped, a attacking as well.
   sN exile with N time counters and suspend; with H after b or y you may put it onto the battlefield, otherwise into the
   hand, with B otherwise it stays with the rest.
   REST: b bottom in a random order, g graveyard, s shuffled into the library, x exile, h hand. MOD may: you may do it.
   Afterwards: revealed is the number of cards turned over, mvRevealed the mana value of those that fit. */
function revealFits(flt,p,ref){
  const [plain,rel,...more]=flt.split('~');
  if(more.length){const A=revealFits(plain+'~'+rel,p,ref),B=revealFits('~'+more.join('~'),p,ref);return i=>A(i)&&B(i)} // both: ~lt~card
  if(!rel)return i=>fit(i,plain,p);
  if(!ref)return()=>false;
  const words=t=>(t||'').split(' // ')[0].split(' ').filter(w=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(w));
  const kinds=t=>((t||'').split('Creature ')[1]||'').split(' ').filter(Boolean),had=kinds(ref.t),all1=had.length&&!!find(ref.n)?.chg;
  const test={
    ct:i=>{const T=ctyp(card(i));return T.length>0&&(T.includes('*')?had.length>0||all1:all1||T.some(t=>had.includes(t)))},
    card:i=>words(card(i).t).some(t=>words(ref.t).includes(t)),
    gt:i=>card(i).cmc>ref.mv,lt:i=>card(i).cmc<ref.mv,le:i=>card(i).cmc<=ref.mv,eq:i=>card(i).cmc===ref.mv,
  }[rel];
  return i=>fit(i,plain,p)&&test(i);
}
function revealUntil(f,p,src,X,it,N,sn){
  const [who='Y',flt='',count='',dest='h',rest='b',mod='']=f.a,want=count===''?1:N(count);
  if(!(want>0))return;
  if(mod==='may'&&rulePick(p,['reveal',src?.id,f.ax??0],sn+': reveal cards until you find one?',['Yes','No'],0)===1)return;
  const fits=revealFits(dynF(flt,p,it),p,it?.sac??X.tg??it?.subj),got=[];
  X.revealed=0;X.revealedMV=0;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const hits=[],others=[];
    for(const i of q.lib){(fits(i)?hits:others).push(i);if(hits.length>=want)break}
    X.revealed+=hits.length+others.length;
    const n=hits.length+others.length;
    log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${n} card${n===1?'':'s'}: ${hits.length?hits.map(i=>card(i).n).join(', '):'none fits'}.`,'q');
    X.revealedMV+=hits.reduce((s,i)=>s+card(i).cmc,0);
    // "you may put that card onto the battlefield"
    const no=/[HB]/.test(dest)?hits.filter(i=>rulePick(p,['revealPut',src?.id,it?.g,i.id],`${sn}: ${card(i).n}`,['Put it onto the battlefield',dest.includes('H')?'Put it into your hand':'Leave it with the rest'],p.ai&&card(i).aura&&!auraHost(p,i)?1:0,null,[cardChoice(i),cardChoice(i)])===1):[];
    if(dest.includes('B'))for(const i of no){hits.splice(hits.indexOf(i),1);others.push(i)}
    if(rest==='g'||rest==='x'||rest==='h')for(const i of others)move(i,{g:'gy',x:'ex',h:'hand'}[rest],{force:1});
    if(rest==='b'){const L=new Set(others);q.lib=[...q.lib.filter(i=>!L.has(i)),...shuffle(others)]}
    for(const i of hits){
      if(dest==='h'||dest.includes('H')&&no.includes(i)){move(i,'hand');continue}
      if(dest[0]==='s'){move(i,'ex',{force:1});suspendCard(i,+dest.slice(1),sn);continue}
      if(dest==='g'){move(i,'gy');continue}
      const c=dest[0]==='y'?p:q,tap=/[ta]/.test(dest.slice(1)),x=move(i,'bf',{c:c.i,tap:tap?1:0});
      if(!x)continue;
      if(dest.includes('a'))joinAttack(c,[x],it,src);
      got.push(x);
    }
    if(rest==='s'){q.lib=shuffle([...q.lib]);log(q.i,`${vai(q)?q.name+' shuffles':'You shuffle'}.`,'q')}
  }
  for(const x of got)if(byId(x.id))etb(x);
}
/* xfc,WHO,FILTER,REST,COND,MODE (request 191): WHO exiles cards from the top of the library until one fits; you may cast
   it without paying its mana cost. WHO and FILTER as for ru. REST: b everything you didn't cast goes to the bottom in a
   random order, h the card goes to your hand if you don't cast it, s the library is shuffled with the rest; otherwise the
   cards stay in exile. COND: only if the mana value is at most N (leN) or less than N (ltN).
   MODE: empty now, t any time this turn, p this turn for its normal cost, w its owner may cast it, not you. */
function exileUntil(f,p,src,X,it,N,sn){
  const [who='Y',flt='',rest='',cnd='',mode='']=f.a,fits=revealFits(flt,p,it?.sac??it?.subj),hits=[];
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const L=[];let hit=null;
    for(const i of q.lib){L.push(i);if(fits(i)){hit=i;break}}
    if(!L.length)continue;
    log(q.i,`${sn}: ${vai(q)?q.name+' exiles':'You exile'} ${L.length} card${L.length===1?'':'s'}: ${hit?card(hit).n:'none fits'}.`,'q');
    const others=[];
    for(const i of L){const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w?.z==='ex'&&i!==hit)others.push(id)}
    hits.push({q,id:hit?.id,others});
  }
  for(const h of hits){
    const w=h.id!=null?where(h.id):null,r=mode==='w'?h.q:p;
    if(w?.z!=='ex')continue;
    const i=w.c,c=card(i),limit=cnd?N(cnd.slice(2)):0,ok=!c.land&&(!cnd||(cnd.startsWith('le')?c.cmc<=limit:c.cmc<limit));
    if(mode==='t'||mode==='p'){
      i.xp={p:r.i,t:G.turns,s:src.id,...(mode==='t'&&{fc:'0'})};
      log(r.i,`${sn}: ${c.n} can be ${c.land?'played':'cast'} this turn${mode==='t'?' without paying':''}.`,r.i!==HU?'bad':'good');continue}
    if(!ok)continue;
    const good=!K(c,'C','S').length&&pure(()=>spellScore(r,i))>0;
    if(rulePick(r,['castFree',src?.id,it?.g,i.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Yes','No'],good?0:1,null,[cardChoice(i),null])===0)freeCast(r,i);
  }
  for(const h of hits){
    const L=h.others.filter(id=>where(id)?.z==='ex'),left=mode!=='t'&&mode!=='p'&&h.id!=null&&where(h.id)?.z==='ex';
    if(rest==='h'&&left)move(where(h.id).c,'hand');
    if(rest!=='b'&&rest!=='s')continue;
    if(left)L.push(h.id);
    for(const id of shuffle(L))move(where(id).c,'lib',{force:1});
    if(rest==='s'){h.q.lib=shuffle([...h.q.lib]);log(h.q.i,`${vai(h.q)?h.q.name+' shuffles':'You shuffle'}.`,'q')}
  }
}
/* xpl,WHO,N,PICK,FILTER,UNTIL,OPTS (request 193): the top N cards of WHO's library go to exile and you may play them.
   PICK: empty all of them; cK exile all, then choose K of them; kK and a letter: look at them, exile K that fit FILTER
   (k0K: up to K), the others go to the bottom in a random order (b) or to the graveyard (g).
   FILTER: only a spell of that kind may be cast, no land; empty: any card may be played.
   UNTIL: 0 this turn, n end of your next turn, z your next end step, u your next turn begins, d only during your next turn,
   w as long as you control the source, b as long as the source is on the battlefield, * as long as they stay in exile,
   c only right now, without paying.
   OPTS: a mana of any type, f without paying, l pay life equal to the mana value instead, d face down (only you may look at them), o only one of them, s shuffle first,
   q no permission (another effect gives it), n with d: nobody may look at them. */
function playWindow(p,code){
  let k=1;
  for(let s=nextP(orderSeat());s!==p.i&&k<=G.players.length;s=nextP(s))k++;
  const next=G.turns+k;
  return code==='*'?{t:null}:code==='n'?{t:next}:code==='z'?{t:G.turns+turnsToEnd(p),ue:1}:code==='u'?{t:next-1,u:1}:code==='d'?{t:next,nt:next-1}:code==='w'?{t:null,ws:1}:code==='b'?{t:null,ws:2}:{t:G.turns};
}
// one of a group was played: the others stay in exile
function clearOne(k){for(const q of G.players)for(const h of q.ex)if(h.xp?.one===k)delete h.xp}
const WINDOW_T={n:'until the end of your next turn',z:'until your next end step',u:'until your next turn',d:'during your next turn',w:'as long as you control the source',b:'as long as the source stays on the battlefield','*':'as long as it stays in exile'};
function exilePlay(f,p,src,X,it,N,sn){
  const [who='Y',count='1',pick='',flt='',until='0',opts='']=f.a,want=N(count);
  if(!(want>0))return;
  const has=o=>opts.includes(o),group1=has('o')?G.nid++:null,down=has('d'),me=vai(p)?p.name:'You';
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    if(has('s'))q.lib=shuffle([...q.lib]);
    const top=q.lib.slice(0,want),K1=pick?+pick.slice(1).replace(/\D+$/,''):0,look=pick[0]==='k',most=pick.startsWith('k0');
    if(!top.length)continue;
    const fits=i=>!flt||!card(i).land&&fit(i,flt,p),got=[],worth=i=>card(i).land?1:2+card(i).cmc;
    const choose=L=>{
      let left=[...L].sort((x,y)=>worth(y)-worth(x));
      for(let n=0;n<K1&&left.length;n++){
        const names=left.map(i=>card(i).n),may=look&&most,o=rulePick(p,['exilePlay',src?.id,it?.g,q.i,n],`${sn}: which card ${look?'do you exile':'may you play'}?`,may?[...names,'None']:names,0,null,may?[...left.map(cardChoice),null]:left.map(cardChoice),`${sn}: choose a card`);
        if(o>=left.length)break;
        got.push(left[o]);left.splice(o,1);
      }
    };
    if(look)choose(flt==='nonLand'&&!most?top:top.filter(fits)); // "exile one of them … you may cast it": it can be a land
    const out=(look?got:top).map(i=>i.id),rest=look?top.filter(i=>!got.includes(i)):[];
    if(top.length&&out.length)X.exiledMV=card(where(out[0]).c).cmc;
    for(const id of out)move(where(id).c,'ex',{force:1});
    if(pick.endsWith('g'))for(const i of rest)move(i,'gy',{force:1});
    else if(rest.length){const L=new Set(rest);q.lib=[...q.lib.filter(i=>!L.has(i)),...shuffle(rest)]}
    const there=out.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c);
    if(!there.length)continue;
    for(const i of there)recordExile(X,i); // "for each red card exiled this way"
    if(until==='c'){for(const i of there){i.av=src.id;const c=card(i),good=freeGood(p,i);if(!c.land&&rulePick(p,['castFree',src?.id,it?.g,i.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Yes','No'],good?0:1,null,[cardChoice(i),null])===0)freeCast(p,i)}continue}
    got.length=0;if(!look&&K1)choose(there);else got.push(...there);
    for(const i of there){
      i.av=src.id;
      if(down)i.fdx=has('n')?-1:p.i;
      if(!has('q')&&got.includes(i))i.xp={p:p.i,s:src.id,...playWindow(p,until),...(has('a')&&{any:1}),...((has('f')||has('l'))&&{fc:'0'}),...(has('l')&&{pl:1}),...(flt&&{flt}),...(group1!=null&&{one:group1})};
    }
    // face down: the line may not tell the others whether it is a card that can be cast
    const names=down?`${there.length} card${there.length===1?'':'s'} face down`:group(there.map(i=>card(i).n)),free=down?got:got.filter(fits),many=free.length>1;
    const what=down?(many?'them':'it'):has('o')&&many?'one of them':free.length<there.length?group(free.map(i=>card(i).n)):many?'them':'it';
    const may=free.length&&!has('q')?`; ${vai(p)?p.name:'you'} may ${flt?'cast':'play'} ${what}${down&&flt?` if ${many?'they are':'it is a'} spell${many?'s':''}`:''} (${until==='0'?'this turn':WINDOW_T[until]})`:'';
    log(p.i,`${sn}: ${names} in exile${q===p?'':` from ${q.i===HU?'your library':'the library of '+q.name}`}${may}.`,q!==p&&q.i===HU?'bad':'');
  }
}
/* xcn,WHO,N,FILTER,K,COND,REST (request 194): the top N cards of WHO's library go to exile; you may cast K of them that fit
   (empty: any number) right away without paying. COND: mana value at most N (leN) or less (ltN). REST for what wasn't cast:
   b bottom in a random order, g graveyard, h your hand; otherwise it stays in exile. s before WHO: shuffle first. */
function exileCastNow(f,p,src,X,it,N,sn){
  const [who0='Y',count='1',flt='',k='',cnd='',rest='']=f.a,mix=who0[0]==='s',who=mix?who0.slice(1)||'Y':who0,want=N(count),most=k===''?Infinity:+k,limit=cnd?N(cnd.slice(2)):0,ids=[],tried=new Set();
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    if(mix)q.lib=shuffle([...q.lib]);
    const L=q.lib.slice(0,Math.max(0,want||0)).map(i=>i.id),names=L.map(id=>card(where(id).c).n);
    if(L.length)log(q.i,`${sn}: ${group(names)} in exile.`,'q');
    for(const id of L){move(where(id).c,'ex',{force:1});if(where(id)?.z==='ex')ids.push(id)}
  }
  const open=()=>ids.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c),ok=i=>{const c=card(i);return!c.land&&!tried.has(i.id)&&(!flt||fit(i,flt,p))&&(!cnd||(cnd.startsWith('le')?c.cmc<=limit:c.cmc<limit))};
  castFromExile(p,ids,src,it,sn,ok,most,tried);
  if(rest)for(const i of shuffle(open()))move(i,rest==='g'?'gy':rest==='h'?'hand':'lib',{force:1});
}
// the player may cast those exiled cards (at most `most` of them that are ok) right now without paying
function castFromExile(p,ids,src,it,sn,ok=i=>!card(i).land&&!tried.has(i.id),most=Infinity,tried=new Set()){
  const open=()=>ids.map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c);
  for(let n=0;n<most;n++){
    const L=open().filter(ok).sort((x,y)=>card(y).cmc-card(x).cmc);
    if(!L.length)break;
    let auto=L.findIndex(i=>freeGood(p,i));if(auto<0)auto=L.length;
    const o=rulePick(p,['castNow',src?.id,it?.g,n],`${sn}: cast a card without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null]);
    if(o>=L.length)break;
    const mv=card(L[o]).cmc;if(freeCast(p,L[o]))noteFree(it,mv);
    tried.add(L[o].id);
  }
}
/* rva,WHO,THEN: each of those players reveals the top card of their library; it stays there. rv.FILTER counts the
   revealed cards that fit. THEN l: the player loses life equal to its mana value; h: and puts it into their hand. */
function revealTops(f,p,X,it,sn){
  const [who='A',then='']=f.a,L=whoP(who,p,f,it).filter(q=>!q.dead&&q.lib.length).map(q=>({q,i:q.lib[0]}));
  X.rv=L.map(x=>x.i.id);
  for(const {q,i} of L)log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${card(i).n}.`,'q');
  if(then.includes('l'))for(const {q,i} of L)hurt(q,card(i).cmc,sn,0,false,p.i);
  if(then.includes('h'))for(const {q,i} of L)if(q.lib.includes(i))move(i,'hand');
}
// Looking at the top cards of a library (request 197). Only the player who looks sees the names: the options of the
// prompt go to that seat, everyone else gets the public title.

/* ltk,WHO,N,HOW: look at the top N cards of WHO's library. HOW, several in a row with + :
   see        nothing more
   gK xK bK   exactly K of them go to the graveyard, into exile, to the bottom; g* x* b* any number of them; g? x? b? one or none
   o          put the cards that are left back on top in any order (always done when a choice was made and two are left)
   kg kb      at most one stays on top, the others go to the graveyard (kg) or to the bottom in a random order (kb)
   s          then you may have that player shuffle */
function lookTop(f,p,src,X,it,N,sn){
  const [who='Y',count='1',how='see']=f.a,want=N(count);
  if(!(want>0))return;
  for(const q of whoP(who,p,f,it)){
    if(!q||q.dead)continue;
    let left=q.lib.slice(0,want);
    if(!left.length)continue;
    const own=q===p,seen=vai(p)?p.name+' looks':'You look',of=own?(vai(p)?'their':'your')+' library':q.i===HU?'your library':`the library of ${q.name}`;
    log(p.i,`${sn}: ${seen} at the top ${left.length===1?'card':left.length+' cards'} of ${of}.`,'q');
    // the computer: good cards of its own on top, good cards of others away
    const worth=i=>own?hv(p,i):-hv(q,i),keep=own?i=>hv(p,i)>1.5:i=>hv(q,i)<=1.5;
    const ask=(step,title,L,none,fallback)=>rulePick(p,['lookTop',src?.id,it?.g,q.i,f.ax??0,step],`${sn}: ${title}`,[...L.map(i=>card(i).n),...(none?[none]:[])],fallback,null,[...L.map(cardChoice),...(none?[null]:[])],`${sn}: choose a card`);
    if(how.startsWith('see'))rulePick(p,['lookTop',src?.id,it?.g,q.i,f.ax??0,'see'],`${sn}: the top of the library`,['Continue'],0,{seat:q.i,names:left.map(i=>card(i).n)});
    let chose=0;
    for(const step of how.split('+')){
      const where1={g:'graveyard',x:'exile',b:'bottom of the library'}[step[0]];
      if(where1){
        const most=step[1]==='*'?left.length:step[1]==='?'?1:Math.min(+step[1],left.length),free=/[*?]/.test(step[1]),got=[];
        chose=1;
        while(got.length<most){
          const L=left.filter(i=>!got.includes(i)),worst=L.reduce((b,i,k)=>worth(i)<worth(L[b])?k:b,0);
          const k=ask(step+got.length,`which card goes to the ${where1}?`,L,free?'None':'',free&&keep(L[worst])?L.length:worst);
          if(k>=L.length)break;
          got.push(L[k]);
        }
        left=left.filter(i=>!got.includes(i));
        if(step[0]==='b')q.lib=[...q.lib.filter(i=>!got.includes(i)),...got];
        else for(const i of got){
          const n=card(i).n;move(i,step[0]==='g'?'gy':'ex',{force:1});
          log(p.i,`${sn}: ${n} goes ${step[0]==='g'?'to the graveyard':'into exile'}.`,q.i===HU&&!own?'bad':'q');
        }
        if(step[0]==='b'&&got.length)log(p.i,`${sn}: ${got.length} card${got.length===1?' goes':'s go'} to the bottom.`,'q');
      }
      if(step[0]==='k'){
        const best=left.reduce((b,i,k)=>worth(i)>worth(left[b])?k:b,0),k=ask(step,'which card stays on top?',left,'None',keep(left[best])?best:left.length);
        const rest=left.filter((_,j)=>j!==k);left=left.filter((_,j)=>j===k);
        if(step==='kg')for(const i of rest)move(i,'gy',{force:1});
        else q.lib=[...left,...q.lib.filter(i=>!left.includes(i)&&!rest.includes(i)),...shuffle(rest)];
        log(p.i,`${sn}: ${rest.length} card${rest.length===1?' goes':'s go'} to the ${step==='kg'?'graveyard':'bottom'}.`,'q');
      }
      if(step==='o')chose=1;
      if(step==='s'){
        order();
        const bad=own?left.every(i=>!keep(i)):left.every(i=>!keep(i))&&left.length>1;
        if(rulePick(p,['lookShuffle',src?.id,it?.g,q.i],`${sn}: shuffle ${own?'your library':'the library of '+q.name}?`,['Shuffle','Keep the order'],bad?0:1)===0){
          q.lib=shuffle([...q.lib]);log(q.i,`${vai(q)?q.name+' shuffles':'You shuffle'}.`,'q');
        }
        chose=0;
      }
    }
    order();
    function order(){
      if(!chose||left.length<2)return;
      const top=[],rest=[...left];
      while(rest.length>1){
        const best=rest.reduce((b,i,k)=>worth(i)>worth(rest[b])?k:b,0);
        top.push(...rest.splice(ask('o'+top.length,`which card is ${top.length?'next':'on top'}?`,rest,'',best),1));
      }
      top.push(...rest);
      q.lib=[...top,...q.lib.filter(i=>!top.includes(i))];chose=0;
    }
  }
}
/* lt1,FILTER,DO,ELSE: look at the top card of your library. If it fits FILTER you may DO: h reveal it and put it into your
   hand, b onto the battlefield, t the same tapped, c cast it without paying, r reveal it and transform the source.
   ELSE, when you don't: h it goes to your hand, g you may put it into your graveyard, b you may put it on the bottom. */
function lookOne(f,p,src,X,it,N,sn){
  const [flt0='',act='h',other='']=f.a,flt=dynF(flt0,p,it),i=p.lib[0];
  if(!i)return;
  const c=card(i),fits=!flt||fit(i,flt,p),self=byId(src.id);
  const good=act==='r'?!self?.f:act==='c'?!c.land&&!K(c,'C','S').length&&pure(()=>spellScore(p,i))>0:true;
  const can=fits&&(act!=='c'||!c.land)&&((act!=='b'&&act!=='t')||c.perm);
  log(p.i,`${sn}: ${vai(p)?p.name+' looks':'You look'} at the top card of ${vai(p)?'their':'your'} library.`,'q');
  const opts=[],codes=[];
  if(can){opts.push({h:'Reveal it, into your hand',b:'Onto the battlefield',t:'Onto the battlefield tapped',c:'Cast it without paying',r:'Reveal it and transform'}[act]);codes.push(act)}
  if(other==='h'){opts.push('Into your hand');codes.push('H')}
  if(other==='g'){opts.push('Into your graveyard');codes.push('g')}
  if(other==='b'){opts.push('On the bottom');codes.push('B')}
  if(other!=='h'){opts.push('Leave it on top');codes.push('')}
  const away=hv(p,i)<=1.5,fallback=can&&good?0:other==='h'?codes.indexOf('H'):away&&(other==='g'||other==='b')?codes.indexOf(other==='g'?'g':'B'):codes.length-1;
  // one option is still shown to a person: they get to see the card
  const k=opts.length===1?(rulePick(p,['lookOne',src?.id,it?.g],`${sn}: the top card of your library`,['Continue'],0,{seat:p.i,names:[c.n]}),0)
    :rulePick(p,['lookOne',src?.id,it?.g],`${sn}: ${c.n}`,opts,fallback,null,opts.map(()=>cardChoice(i)),`${sn}: look at the top card`);
  const to=codes[k];
  if(to==='h'||to==='H'){move(i,'hand');log(p.i,`${sn}: ${to==='h'?c.n:'the card'} goes to ${vai(p)?'the hand of '+p.name:'your hand'}.`,'q')}
  if(to==='g'){move(i,'gy',{force:1});log(p.i,`${sn}: ${c.n} goes to the graveyard.`,'q')}
  if(to==='B'){p.lib=[...p.lib.filter(x=>x!==i),i];log(p.i,`${sn}: the card goes to the bottom.`,'q')}
  if(to==='c')freeCast(p,i);
  if(to==='b'||to==='t'){const r=move(i,'bf',{c:p.i,tap:to==='t'?1:0});log(p.i,`${sn}: ${c.n} enters the battlefield.`,'q');if(r)etb(r)}
  if(to==='r'){log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${c.n}.`,'q');apply({tr:f.tr,op:'tf',a:[]},p,src,undefined,it)}
}
// Rules about searching a library (request 231).
//   N:sno,WHO[,COST]  players (A), opponents (O) can't search libraries; with COST a player may pay it and ignores the rule this turn
//   N:sft,O,N         an opponent searches the top N cards instead
//   N:sag             Opposition Agent: you choose for a searching opponent, the found card is exiled and you may play it
//   srO               "whenever an opponent searches their library"
// S:sno: nobody can search a library this turn (G.sno)
const searchRules=(p,ops)=>all().filter(s=>card(s).srule).flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&ops.includes(f.op)&&(f.op!=='sno'||f.a[0]!=='A'?s.c!==p.i:true)&&(!f.cnd||cond(f.cnd,G.players[s.c],s))).map(f=>({s,f})));
// a person's own search window is enough as long as no such rule is around
const searchRule=p=>G.sno===G.turns||searchRules(p,['sno','sft','sag']).length>0;
const searchBarred=p=>G.sno===G.turns||searchRules(p,['sno']).some(({s,f})=>!f.a[1]||p.snp?.t!==G.turns||!p.snp.L.includes(s.id)&&!planPay(p,parseCost(f.a[1])));
function searched(p){
  for(const q of alive())if(q!==p)for(const s of [...q.bf]){
    const L=fl(s,'srO');
    if(L.length)queue(q,s,L,{xc:p.i});
  }
}
// Starts a search by p in the own library. null: p can't search. Otherwise by: who decides instead of p, look(): the cards p gets to see.
function startSearch(p,sn){
  const no=s=>{log(p.i,`${sn}: ${vai(p)?p.name+' can’t':'you can’t'} search a library${s?` (${card(s).n})`:''}.`,'q');return null};
  if(G.sno===G.turns)return no();
  for(const{s,f}of searchRules(p,['sno'])){
    const paid=p.snp?.t===G.turns?p.snp.L:[];
    if(paid.includes(s.id))continue;
    const pl=f.a[1]&&planPay(p,parseCost(f.a[1]));
    if(!pl||rulePick(p,['searchPay',s.id],`${card(s).n}: pay {${f.a[1]}} to search your library?`,['Pay','Don’t search'],0)!==0)return no(s);
    doPay(p,pl);
    p.snp={t:G.turns,L:[...paid,s.id]};
    log(p.i,`${vai(p)?p.name+' pays':'You pay'} {${f.a[1]}} for ${card(s).n}.`,'q');
  }
  const most=Math.min(Infinity,...searchRules(p,['sft']).map(({f})=>+f.a[1]||4));
  const seen=most<Infinity?new Set(p.lib.slice(0,most).map(i=>i.id)):null;
  const agent=searchRules(p,['sag'])[0];
  searched(p);
  return {by:agent?G.players[agent.s.c]:null,src:agent?.s,look:()=>seen?p.lib.filter(i=>seen.has(i.id)):[...p.lib],lookIn:q=>q.lib.slice(0,most)}; // lookIn: another player's library, before anything left it
}
// One card is found among L. must: the text names no quality, so a card has to be found. auto(L): the computer's pick for its own search.
function findCard(p,V,L,sn,key,must,auto){
  if(!L.length)return null;
  const q=V.by||p;
  let i;
  if(q.ai)i=V.by?[...L].sort((x,y)=>(card(y).land?1:2+hv(q,y))-(card(x).land?1:2+hv(q,x)))[0]:auto(L);
  else{
    const D=[...new Map(L.map(x=>[card(x).n,x])).values()].sort((x,y)=>card(x).n<card(y).n?-1:1);
    const names=D.map(x=>card(x).n),shown=D.map(cardChoice);
    if(!must){names.push('No card');shown.push(null)}
    i=D[rulePick(q,['search',...key],V.by?`${sn}: which card does ${p.name} find?`:`${sn}: choose a card from your library.`,names,0,null,shown)];
  }
  if(!i||!V.by)return i||null;
  move(i,'ex',{force:1});
  const w=where(i.id);
  if(w?.z==='ex')w.c.xp={p:q.i,s:V.src.id,any:1};
  log(q.i,`${card(V.src).n}: ${card(i).n} is exiled from the library of ${p.i===HU&&!G.net?'you':p.name}; ${vai(q)?q.name:'you'} may play it.`,p.i===HU?'bad':'q');
  return 'exiled';
}
// Coin flips, clashes and dice. The outcome is kept for the rest of the ability: X.won is 1 or 0, X.fw and X.fl count the
// flips that were won and lost. Later effects of the same ability read it with the conditions won, lost (?>won:…) and
// fwn!N, or with the counts fwn and fln.

/* One flip. call: somebody calls it, so it can be won or lost; without a call only heads (true) and tails count.
   Krark's Thumb (N:thumb): two coins for one, one of them is ignored. Edgar (N:flh): the first coins of a turn are won. */
function flipCoin(p,src,it,sn,n,sure){
  if(sure)return true;
  const thumbs=Math.min(4,stat(p,'thumb').length),coins=Array.from({length:2**thumbs},()=>rnd()>=.5);
  if(coins.every(x=>x===coins[0]))return coins[0];
  return rulePick(p,['coin',src?.id,it?.g,n],`${sn}: which coin counts?`,['Won (heads)','Lost (tails)'],0)===0;
}
/* coin,N,MODE: flip N coins (default 1; u: until you lose a flip). MODE h: nobody calls it. */
function flipCoins(f,p,src,X,it,N,sn){
  const [count='',mode='']=f.a,until=count==='u',n=until?99:Math.max(0,Math.min(99,count===''?1:N(count)??0));
  const sure=p.flT!==G.turns&&stat(p,'flh').length>0;
  let won=0,lost=0;
  for(let k=0;k<n;k++){
    if(flipCoin(p,src,it,sn,k,sure&&(!until||k===0)))won++;
    else{lost++;if(until)break}
  }
  if(!won&&!lost)return;
  p.flT=G.turns;
  // several coins without a call: all heads or all tails, anything else is neither
  Object.assign(X,{fw:won,fl:lost,won:lost?mode==='h'&&won?null:0:1});
  const who=vai(p)?`${p.name} flips`:'You flip',words=mode==='h'?['heads','tails']:['won','lost'];
  log(p.i,`${sn}: ${who} ${won+lost===1?`a coin: ${words[won?0:1]}`:`${won+lost} coins: ${won} ${words[0]}, ${lost} ${words[1]}`}.`,'q');
  if(mode==='h')return;
  for(const [tr,k] of [['fw',won],['fl',lost]])for(let j=0;j<k;j++){
    evp(tr,p,{xc:p.i});
    for(const q of alive())evp(tr+'A',q,{xc:p.i});
  }
}
// The conditions flip and clash stand for "flip a coin (clash with an opponent). If you win, …" on an effect with a target:
// the target is chosen first, the coin falls when that effect resolves. After that they read like won.
const FLIP1=/(?:^>?|&)(?:flip|clash)(?:&|$)/;
function flipBefore(f,p,src,it){
  const X=cxo(it);
  if(X.won!==undefined)return;
  const sn=src?card(src).n:'Coin flip',g={...f,cnd:null,a:/clash/.test(f.cnd)?['O']:[]};
  const t=f.tg!=null?byId(f.tg):null;if(t)X.tg=info(t); // "if you lose, it …" means the target, too
  if(/clash/.test(f.cnd))clash(g,p,src,X,it,sn);else flipCoins(g,p,src,X,it,x=>+x,sn);
}
/* cla[,O]: clash with the defending player, or with an opponent you choose. Both reveal the top card of their library and put
   it back on top or on the bottom; the higher mana value wins. Triggers: clh (you clashed), cw (you won). */
function clash(f,p,src,X,it,sn){
  let d=f.a[0]==='O'?null:G.players[it.def??-1];
  if(!d||d.dead){
    const F=foes(p);if(!F.length)return;
    const best=F.reduce((b,q,k)=>q.lib.length&&!F[b].lib.length?k:b,0);
    d=F[rulePick(p,['clashWith',src?.id,it?.g],`${sn}: clash with whom?`,F.map(q=>q.name),best)];
  }
  const seats=[p,d].map(q=>({q,i:q.lib[0]})),mv=s=>s.i?card(s.i).cmc:-1,[a,b]=seats.map(mv);
  const show=s=>`${vai(s.q)?s.q.name:'you'}: ${s.i?`${card(s.i).n} (${card(s.i).cmc})`:'no card'}`;
  log(p.i,`${sn}: clash, ${seats.map(show).join(', ')}. ${a===b?'Nobody wins':(()=>{const w=a>b?p:d;return vai(w)?w.name+' wins':'You win'})()}.`,'q');
  for(const {q,i} of seats){
    if(!i)continue;
    const c=card(i),down=c.land?lands(q)>5:c.cmc>lands(q)+3;
    if(rulePick(q,['clashPut',src?.id,it?.g,i.id],`${sn}: where does ${c.n} go?`,['Top of the library','Bottom of the library'],down?1:0,null,[cardChoice(i),cardChoice(i)])===1)
      q.lib=[...q.lib.filter(x=>x!==i),i];
  }
  X.won=a>b?1:0;X.tp??=d.i;X.clw=d.i;
  for(const [q,w,o] of [[p,a>b,d],[d,b>a,p]]){
    evp('clh',q,{clw:w?1:0,xc:o.i});
    if(w)evp('cw',q,{clw:1,xc:o.i});
  }
}

/* die,FACES,N,MODE,ADD: roll N dice (default 1). MODE: empty = the total, h/l = keep the highest/lowest, c = you choose one of two.
   ADD: an amount that is added ("roll a d20 and add …"), -AMOUNT subtracts. X.roll is the result; X.roll2 the other die of a choice,
   X.rollDiff the difference between two. Later effects of the ability read them as amounts and with roll!A!B.
   N:rlx: "roll that many dice plus one and ignore the lowest roll". Triggers: rl (you rolled one or more dice), rle (each die). */
function rollDice(f,p,src,X,it,N,sn){
  const faces=+f.a[0]||6,mode=f.a[2]||'',n=Math.max(0,Math.min(99,f.a[1]?N(f.a[1])??0:1));
  if(!n)return void(X.roll=0);
  const spare=stat(p,'rlx').length,all=Array.from({length:n+spare},()=>1+Math.floor(rnd()*faces));
  const kept=[...all];
  for(let k=0;k<spare;k++)kept.splice(kept.indexOf(Math.min(...kept)),1);
  const total=kept.reduce((a,b)=>a+b,0),hi=Math.max(...kept),lo=Math.min(...kept);
  let v=mode==='h'?hi:mode==='l'?lo:total;
  if(mode==='c'){
    v=hi;
    if(hi!==lo&&rulePick(p,['die',src?.id,it?.g],`${sn}: which result do you choose?`,[`${hi} (the other is ${lo})`,`${lo} (the other is ${hi})`],0)===1)v=lo;
    X.roll2=v===hi?lo:hi;
  }
  X.rollDiff=hi-lo;
  const add=f.a[3]||'',by=add?num(add.replace(/^-/,''),p,it)||0:0;
  X.roll=v+(add[0]==='-'?-by:by);
  log(p.i,`${sn}: ${vai(p)?p.name+' rolls':'You roll'} ${n===1?`${[8,11,18].includes(v)?'an':'a'} ${v} on a d${faces}`:`${kept.join(' and ')} on ${n} d${faces}`}${spare?` (${all.join(', ')})`:''}${by?`, with the bonus ${X.roll}`:''}.`,'q');
  evp('rl',p,{xc:p.i,amt:hi,roll:v});
  for(const x of kept)evp('rle',p,{xc:p.i,amt:x,roll:x});
}
// Choices that involve another player: join forces, demonstrate, the player chosen as a permanent enters.
/* jf[,0] (request 375, join forces): starting with you, each player may pay any amount of mana. The total is the amount jf.
   A computer player pays all it can for its own spell or ability and nothing for somebody else's. */
function joinForces(f,p,src,X,it,sn){
  X.jf=0;
  const first=p.i,seats=[first,...apnapSeats(first).filter(k=>k!==first)];
  for(const k of seats){
    const q=G.players[k];
    if(q.dead)continue;
    const cost=n=>parseCost(String(n));
    let max=Math.min(40,avail(q));
    while(max>0&&!planPay(q,cost(max)))max--;
    if(!max)continue;
    const n=rulePick(q,['joinForces',src?.id,it?.g,k],`${sn}: how much mana do you pay? (${X.jf} so far)`,Array.from({length:max+1},(_,j)=>String(j)),q===p?max:0);
    if(!n)continue;
    doPay(q,planPay(q,cost(n)));
    X.jf+=n;
    log(q.i,`${sn}: ${q.name} pays {${n}}.`,'q');
  }
}
/* dm (request 376, demonstrate): when you cast this spell, you may copy it. If you do, choose an opponent to also copy it.
   Each of the two players may choose new targets for their copy. */
function demonstrate(f,p,src,X,it,sn){
  const y=G.stack.find(s=>s.c.id===src.id&&!s.trig);
  // a computer player would aim its copy at the same target: a second removal then does nothing
  const same=p.ai&&(y.fx||[]).some(e=>e.op==='K'&&e.tg!=null);
  if(!y||rulePick(p,['demonstrate',src.id,it.g],`${sn}: demonstrate?`,['Copy it, and an opponent copies it too','Don’t copy it'],same?1:0))return;
  const o=chooseFoe(p,src,it,sn,'also copies it');
  copyFor(p,y,sn);
  if(o)copyFor(o,y,sn);
}
// a copy of the spell y on the stack that q controls
function copyFor(q,y,sn){
  const z={...y,p:q.i,spent:undefined,id:G.nid++,c:{...y.c,c:q.i,id:G.nid++},copy:1,sh:1,g:G.nid++};
  G.stack.push(z);
  if(q.i===y.p)announceCopy(q,z);
  else{
    // the old targets were chosen by somebody else: this player starts anew
    delete z.ann;delete z.fx;
    if(q.ai)finishCast(q,z);else announceCopy(q,z);
  }
  mgc(q,card(y.c));
  log(q.i,`${q.name} copies ${sn}.`,q.i!==HU?'bad':'q');
}
/* N:chp,WHO,HINT (request 377): as this permanent enters, choose a player (A) or an opponent (O); i.chp is the seat.
   HINT is what a computer player looks for: an amount cj.… of the player it might choose, with - the lowest.
   The chosen player: J as a player code, cj.WHAT as an amount, chp as a condition (the player of the event is the chosen one),
   and N:pr2,chosenPlayer is protection from that player. */
const chosenPlayer=s=>{const i=s&&(byId(s.id)||s);return i?.chp!=null?G.players[i.chp]:null};
// a trigger that resolves after its source has left still means that player
const lastChosen=it=>chosenPlayer(it)||G.players[G.chpL?.[it?.id]];
function choosePlayer(p,i,c){
  const f=c.fx.find(f=>f.tr==='N'&&f.op==='chp');
  if(!f||i.chp!=null)return;
  const L=f.a[0]==='O'?foes(p):alive();
  if(!L.length)return;
  const hint=f.a[1]||'',low=hint[0]==='-',v=q=>(low?-1:1)*playerAmount(hint.slice(low?4:3),q);
  const best=hint?L.reduce((b,q)=>v(q)>v(b)?q:b):foes(p).includes(top(p))?top(p):L[0];
  i.chp=L[rulePick(p,['choosePlayer',i.id,i.objectId],`${c.n}: choose ${f.a[0]==='O'?'an opponent':'a player'}`,L.map(q=>q.name),Math.max(0,L.indexOf(best)))].i;
  (G.chpL??={})[i.id]=i.chp;
  log(p.i,`${c.n}: ${vai(p)?p.name+' chooses':'you choose'} ${G.players[i.chp].name}.`);
}
/* cj.hand cards in the chosen player's hand, cj.gy[.FILTER] in their graveyard, cj.FILTER permanents they control */
function chosenAmount(s,it){
  const q=chosenPlayer(it);
  if(!q||q.dead)return 0;
  return playerAmount(s.slice(3),q);
}
function playerAmount(w,q){
  if(w==='hand')return q.hand.length;
  if(w==='gy')return q.gy.length;
  return w.startsWith('gy.')?q.gy.filter(i=>fit(i,w.slice(3),q)).length:q.bf.filter(i=>fit(i,w,q)).length;
}
// protection from a player: from everything that player controls (cp is that player's seat, from is the seat of the source)
const fromChosen=(i,from)=>i?.chp!=null&&from===i.chp&&card(i).fx.some(f=>f.tr==='N'&&f.op==='prp');
/* slf[,FILTER]: each creature deals damage to itself equal to its power (Wave of Reckoning). */
function selfDamage(f,p,src,it,sn){
  const L=all().filter(i=>card(i).cr&&(!f.a[0]||fit(i,f.a[0],p))).map(i=>[i,Math.max(0,pow(i))]);
  log(p.i,`${sn}: ${L.length} creatures deal damage to themselves.`,'bad');
  together(()=>{for(const [i,n] of L)if(n&&byId(i.id)===i){
    const q=G.players[i.c],d=schad(q,i,q,i,n,0);
    if(d>0)creatureHits(i,i,d);
  }});
  sba();
}
/* gyr: choose a card at random in your graveyard: a creature card goes onto the battlefield, any other into your hand. */
function randomReturn(f,p,sn){
  if(!p.gy.length)return;
  const i=pick(p.gy),cr=card(i).cr;
  log(p.i,`${sn}: ${card(i).n} ${cr?'enters the battlefield':'goes to hand'}.`,'q');
  const x=move(i,cr?'bf':'hand',cr?{c:p.i}:{});
  if(cr&&x)etb(x);
}
// N:wth: all damage is dealt as though its source had wither
const globalWither=()=>G.players.some(q=>q.bf.some(s=>card(s).aWth));
// Time counters: suspend, cards that go into exile with time counters, time travel (request 378).
// A suspended card is a card in exile with i.sus time counters; the upkeep of its owner removes one (turns.js).
/* Remove n time counters from a suspended card. Triggers of that card: tmo for each counter, tml for the last one.
   After the last one its owner casts it without paying its mana cost. */
function timeOff(p,i,n=1){
  for(let k=0;k<n&&i.sus>0;k++){
    i.sus--;
    log(p.i,`${card(i).n}: ${i.sus} time counter${i.sus===1?'':'s'} left.`,'q');
    const s={...i,c:i.o},L=[...fl(i,'tmo'),...(i.sus?[]:fl(i,'tml'))];
    if(L.length)queue(p,s,L,{});
  }
  if(i.sus)return;
  delete i.sus;
  freeCast(p,i,{sus:1});
}
/* ttr[,N]: time travel N times. For each suspended card you own and each permanent you control with a time counter on it,
   you may add or remove a time counter. A computer player speeds up its cards and keeps its permanents. */
function timeTravel(f,p,src,it,sn){
  for(let k=0;k<(+f.a[0]||1);k++){
    const cards=[...p.ex.filter(i=>i.sus>0),...p.bf.filter(i=>cnt(i,'time')>0)],ways=[];
    for(const i of cards){
      const inEx=i.sus>0;
      ways.push(rulePick(p,['timeTravel',src?.id,it?.g,k,i.id],`${sn}: ${card(i).n} (${inEx?i.sus:cnt(i,'time')} time counters)`,['Remove a time counter','Add a time counter','Leave it as it is'],inEx?0:1,null,[cardChoice(i),cardChoice(i),null]));
    }
    cards.forEach((i,j)=>{
      const w=ways[j];
      if(w===2)return;
      if(i.sus>0){if(w===0)timeOff(p,i);else{i.sus++;log(p.i,`${card(i).n}: ${i.sus} time counters.`,'q')}}
      else if(byId(i.id)===i){
        if(w===1){put(i,'time',1);return}
        take(i,'time',1);
        log(p.i,`${card(i).n}: ${cnt(i,'time')} time counters left.`,'q');
        if(!cnt(i,'time')&&card(i).fx.some(f=>f.op==='van'&&f.a[0]!=='f'))sacr(i); // vanishing
      }
    });
  }
}
// the card i in exile gets n time counters and suspend
function suspendCard(i,n,sn){
  const w=where(i.id);
  if(w?.z!=='ex'||!(n>0))return;
  w.c.sus=(w.c.sus||0)+n;
  log(w.c.o,`${sn}: ${card(w.c).n} is suspended with ${w.c.sus} time counter${w.c.sus===1?'':'s'}.`,'q');
}
/* sxt,N[,FILTER]: each card this effect exiled gets N time counters (mv: as many as its mana value) and suspend. */
function suspendExiled(f,p,X,N,sn){
  for(const e of X.xl||(X.tg?[X.tg]:[])){
    const w=where(e.id);
    if(w?.z!=='ex'||f.a[1]&&!fit(w.c,f.a[1],p))continue;
    suspendCard(w.c,f.a[0]==='mv'?card(w.c).cmc:N(f.a[0]),sn);
  }
}
/* sxh,N,FILTER,WHO: that player may exile a card from their hand with N time counters (mv: its mana value) and suspend. */
function suspendFromHand(f,p,src,X,it,N,sn){
  const [n,flt,who='Y']=f.a;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    const time=i=>n==='mv'?card(i).cmc:N(n),L=q.hand.filter(i=>(!flt||fit(i,flt,q))&&time(i)>0).sort((x,y)=>hv(q,y)-hv(q,x));
    if(!L.length)continue;
    // a computer player suspends what it can't cast soon
    const late=L.findIndex(i=>card(i).cmc>lands(q)+1&&time(i)<=6);
    const k=rulePick(q,['handPick',src?.id,it?.g,q.i],`${sn}: exile a card from your hand with time counters on it?`,[...L.map(i=>card(i).n),'None'],late<0?L.length:late,{seat:q.i,names:q.hand.map(i=>card(i).n).sort()});
    if(k===L.length)continue;
    const i=L[k];
    recordExile(X,i);
    move(i,'ex',{force:1});
    suspendCard(i,time(i),sn);
  }
}
// "Exiled with ~" (request 381): every card an effect of a source puts into exile knows that source, x.xl its id and
// x.xlo its objectId (zones.js, move). A permanent that left and came back is a new object without those cards.
function exiledWith(s,F,p){
  if(s?.id==null)return[];
  const o=s.objectId??byId(s.id)?.objectId;
  return G.players.flatMap(q=>q.ex.filter(x=>x.xl===s.id&&(x.xlo==null||o==null||x.xlo===o)&&(!F||x.k!==HIDK&&fit(x,F,p))));
}
// amounts: xw.FILTER how many, xwTypes card types, xwMVs different mana values, xwPow power of the last one
function exiledAmount(s,it,p){
  const src=it?.k!=null?it:SRC||it,L=exiledWith(src,s.startsWith('xw.')?s.slice(3):'',p);
  if(s==='xwTypes')return cardTypes(L);
  if(s==='xwMVs')return new Set(L.map(x=>card(x).cmc)).size;
  if(s==='xwPow'){const x=L.filter(x=>card(x).cr).at(-1);return x?exiledSize(x)[0]:0}
  return L.length;
}
const exiledSize=x=>{const c=card(x),v=n=>/^-?\d+$/.test(n)?+n:pure(()=>star(''+n,{...x,c:x.o}))||0;return[v(c.p),v(c.q)]};
/* choose up to n of the linked cards L. opt: "None" is possible. The computer takes the first ones, sorted by the caller. */
function chooseLinked(L,n,p,src,it,title,opt){
  const left=[...L],got=[];
  for(let k=0;k<n&&left.length;k++){
    const o=left.length===1&&!opt?0:rulePick(p,['exiledWith',src?.id,it?.g,k],title,[...left.map(i=>i.fdx===-1?'a face-down card':card(i).n),...(opt?['None']:[])],0,null,[...left.map(i=>i.fdx===-1?null:cardChoice(i)),...(opt?[null]:[])]);
    if(o>=left.length)break;
    got.push(left.splice(o,1)[0]);
  }
  return got;
}
/* xr,N,FILTER,TO,FLAGS,MARKS: N (or all) cards exiled with the source go to their owner's hand (h) or graveyard (g), on the
   bottom of the library (b), or enter the battlefield under their owner's control (o) or yours (y).
   FLAGS: r at random, m you may, i only cards you own, x not the ones this effect has just exiled, X the same and only if
   it did exile one, t tapped.
   MARKS: the flags of J for what enters (f finality counter, H haste, e exiled at the next end step …). */
function linkedReturn(f,p,src,X,it,N,sn){
  const [n='all',flt='',to='h',fl='',marks='']=f.a,has=k=>fl.includes(k),field=to==='o'||to==='y',fresh=(X.xl||[]).map(e=>e.id);
  if(has('X')&&!fresh.length)return;
  let L=exiledWith(src,flt,p).filter(i=>!(has('i')&&i.o!==p.i)&&!(/x/i.test(fl)&&fresh.includes(i.id))&&!(field&&!card(i).perm));
  if(n!=='all'){
    const k=N(n),worth=i=>to==='y'?val(i):(i.o===p.i?1:-1)*(card(i).cmc+1)*(to==='g'||to==='b'?-1:1);
    L=has('r')?shuffle([...L]).slice(0,k):chooseLinked(L.sort((x,y)=>worth(y)-worth(x)),k,p,src,it,`${sn}: choose a card exiled with it`,has('m'));
  }
  X.xrc=L.map(i=>cardSeen(i));
  if(!L.length)return;
  const names=group(L.map(i=>card(i).n));
  if(!field){
    for(const i of L)move(i,{h:'hand',g:'gy',b:'lib'}[to]);
    log(p.i,`${sn}: ${names} ${L.length>1?'go':'goes'} to ${{h:'the owner’s hand',g:'the owner’s graveyard',b:'the bottom of the library'}[to]}.`,'q');
    return;
  }
  const got=[];
  for(const i of L){
    const x=move(i,'bf',{c:to==='y'?p.i:i.o,tap:has('t')?1:0});
    if(x){got.push(x);markReturned(x,marks,p,src,it)}
  }
  if(n==='all')for(const i of exiledWith(src))delete i.fdx; // the ones that stay were turned face up
  if(!got.length)return;
  X.tg??=info(got[0]);
  log(p.i,`${sn}: ${group(got.map(x=>card(x).n))} ${got.length>1?'enter':'enters'} the battlefield from exile.`,p.i!==HU?'bad':'');
  for(const x of got)if(byId(x.id))etb(x);
}
/* xcs,N,FILTER,FLAGS,LIMIT: cast up to N (all: any number) of the cards exiled with the source without paying.
   FLAGS: r one chosen at random, i only cards you own, c copies of them (the cards stay). LIMIT eqN / leN: mana value. */
function linkedCast(f,p,src,it,N,sn){
  const [n='1',flt='',fl='',lim='']=f.a,m=lim?N(lim.slice(2)):0,most=n==='all'?Infinity:N(n);
  let L=exiledWith(src,flt,p).filter(i=>!card(i).land&&!(fl.includes('i')&&i.o!==p.i)&&(!lim||(lim.startsWith('eq')?card(i).cmc===m:card(i).cmc<=m)));
  if(fl.includes('r'))L=shuffle([...L]).slice(0,1);
  if(!fl.includes('c')){castFromExile(p,L.map(i=>i.id),src,it,sn,undefined,most);return}
  const good=i=>freeGood(p,i);
  for(let k=0;k<most&&L.length;k++){
    L.sort((x,y)=>good(y)-good(x)||card(y).cmc-card(x).cmc);
    const o=rulePick(p,['copyNow',src?.id,it?.g,k],`${sn}: cast a copy without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],good(L[0])?0:L.length,null,[...L.map(cardChoice),null]);
    if(o>=L.length)break;
    castCopy(p,L[o].k);
    L.splice(o,1);
  }
}
/* xpu,FILTER,FLAGS,UNTIL: you may play the cards exiled with the source (FILTER: cast only such spells), UNTIL as for xpl.
   FLAGS: i only cards you own, a mana of any type, f without paying, o only one of them, p choose that one now. */
function linkedPermit(f,p,src,X,it,sn){
  const [flt='',fl='',until='0']=f.a,has=k=>fl.includes(k);
  let L=exiledWith(src,'',p).filter(i=>!(has('i')&&i.o!==p.i)&&(!flt||!card(i).land&&fit(i,flt,p)));
  if(has('p'))L=chooseLinked(L.sort((x,y)=>card(y).cmc-card(x).cmc),1,p,src,it,`${sn}: which card may you play?`);
  if(!L.length)return;
  const one=has('o')?G.nid++:null;
  for(const i of L)i.xp={p:p.i,s:src.id,...playWindow(p,until),...(has('a')&&{any:1}),...(has('f')&&{fc:'0'}),...(flt&&{flt}),...(one!=null&&{one})};
  log(p.i,`${sn}: ${vai(p)?p.name:'you'} may play ${L.length>1?has('o')?'one of the exiled cards':'the exiled cards':L[0].fdx!=null?'the exiled card':card(L[0]).n} (${until==='0'?'this turn':WINDOW_T[until]}).`,'q');
}
/* N[?COND]:xps,FILTER,FLAGS: you may play the cards exiled with ~ (FILTER: cast only such spells) while COND holds.
   FLAGS: a mana of any type, i only cards you own, 1 only one spell each turn this way. The permission sits on the cards
   (xp.ls) and follows the permanent: checked with the state-based actions. */
function syncLinkedPlay(){
  const want=new Map();
  for(const s of all()){
    if(!card(s).lnk)continue;
    for(const f of card(s).fx){
      if(f.tr!=='N'||f.op!=='xps')continue;
      const [flt='',fl='']=f.a;
      for(const i of exiledWith(s,'',G.players[s.c]))
        if(!(fl.includes('i')&&i.o!==s.c)&&(!i.xp||i.xp.ls))want.set(i,{p:s.c,s:s.id,t:null,ls:1,...(flt&&{flt}),...(fl.includes('a')&&{any:1}),...(fl.includes('1')&&{ot:1}),...(f.cnd&&{cnd:f.cnd})});
    }
  }
  if(!want.size&&!G.lpl)return;
  for(const q of G.players)for(const i of q.ex)if(i.xp?.ls&&!want.has(i))delete i.xp;
  for(const [i,x] of want)i.xp=x;
  if(want.size)G.lpl=1;else delete G.lpl;
}
const linkedPlayOk=(p,i,x)=>{
  const s=byId(x.s);
  return !!s&&s.c===p.i&&!(x.ot&&!card(i).land&&s.lpu===G.turns)&&(!x.cnd||cond(x.cnd,p,s));
};
// N:xab,FILTER[,WHO]: ~ (WHO: each such permanent you control) has all activated abilities of those cards exiled with ~
let XAc=null;
const plainMana=m=>!m.f&&/^[WUBRGC]+$/.test(m.c)&&/^\d+$/.test(m.n);
const xabL=()=>{const k=bfKey()+'/'+G.players.map(q=>q.bf.at(-1)?.objectId);if(XAc?.g!==G||XAc.k!==k)XAc={g:G,k,L:all().filter(s=>card(s).lnk&&card(s).fx.some(f=>f.op==='xab'&&f.tr==='N'))};return XAc.L};
function linkedAbilities(i){
  const R=[];
  for(const s of xabL())for(const f of card(s).fx){
    if(f.op!=='xab'||f.tr!=='N'||(f.a[1]?s.c!==i.c||!fit(i,f.a[1],G.players[s.c]):s.id!==i.id))continue;
    for(const x of exiledWith(s,f.a[0],G.players[s.c])){
      const c=card(x),m=c.mana;
      for(const g of c.fx)if(g.tr[0]==='a')R.push({k:x.id,f:g});
      if(m&&!plainMana(m))R.push({k:x.id,f:pfx(sh2(`a|T:?@use the mana ability of ${c.n.replace(/,/g,'‚')}`))});
    }
  }
  return R;
}
// the creature types it has from the exiled card (i.xst) replace the ones from the card before
function setTypes(i,T){
  if(i.xst){i.armyTypes=(i.armyTypes||[]).filter(t=>!i.xst.includes(t));if(!i.armyTypes.length)delete i.armyTypes;delete i.xst}
  const L=T.filter(t=>!fit(i,t,G.players[i.c]));
  if(L.length){addTypes(i,L);i.xst=L}
}
// the plain mana abilities i has that way, as one source: all their colors, the highest amount
function linkedMana(i,m){
  for(const s of xabL())for(const f of card(s).fx){
    if(f.op!=='xab'||f.tr!=='N'||(f.a[1]?s.c!==i.c||!fit(i,f.a[1],G.players[s.c]):s.id!==i.id))continue;
    for(const x of exiledWith(s,f.a[0],G.players[s.c])){
      const n=card(x).mana;
      if(!n||!plainMana(n)||m&&!/^\d+$/.test(m.n)||m&&+m.n>+n.n)continue;
      m=!m||+n.n>+m.n?{...n}:{...m,c:[...new Set(m.c+n.c)].join('')};
    }
  }
  return m;
}
// N:xsz: while a creature card is exiled with ~, it has the power, toughness and creature types of the last one (Duplicant)
function syncExiledSize(){
  for(const i of all()){
    if(!card(i).lnk||!card(i).fx.some(f=>f.op==='xsz'&&f.tr==='N'))continue;
    const x=exiledWith(i,'Creature').at(-1),k=x?x.objectId:null;
    if((i.xsz??null)===k)continue;
    if(x){
      const [p,q]=exiledSize(x);
      i.xsz=k;i.setPT={stamp:nextLayerStamp(),p,q};
      setTypes(i,(card(x).t.split('Creature')[1]||'').split(' ').filter(t=>/^[A-Z]/.test(t)));
    }else{delete i.xsz;delete i.setPT;setTypes(i,[])}
  }
}
/* xcp,FILTER,END,KEYWORDS,EXCEPT: a token copy of a card exiled with the source (END and EXCEPT as for cp) */
function linkedCopy(f,p,src,it,sn){
  const [flt='',end='',kw='',ex='']=f.a,L=exiledWith(src,flt,p).sort((x,y)=>val(y)+fl(y,'e').length*1.5-val(x)-fl(x,'e').length*1.5);
  const [o]=chooseLinked(L,1,p,src,it,`${sn}: copy which card?`);
  if(o)apply({tr:f.tr,op:'cp',a:['=','',end,kw,'','','',ex],of:{...o}},p,src,undefined,it);
}
// xw:KEYS as the keywords of a static ability: those of KEYS that a card exiled with the permanent s has
const linkedKeys=(s,keys)=>{const L=exiledWith(s);return L.length?[...keys].filter(k=>L.some(x=>x.k!==HIDK&&card(x).kw.includes(k))).join(''):''};
/* xgc,FILTER,WHO,FLAGS: you choose a card in a graveyard (WHO: Y yours, O an opponent's, empty any) and exile it; no target.
   FLAGS: r at random, m you may. The computer takes the best card of an opponent before its own. */
function chooseGyExile(f,p,src,X,it,sn){
  const [flt='',who='',fl='']=f.a,worth=i=>val(i)+.1+(i.o===p.i?-50:0);
  let L=(who==='Y'?[p]:who==='O'?foes(p):alive()).flatMap(q=>q.gy).filter(i=>!flt||fit(i,flt,p));
  if(!L.length)return;
  L=fl.includes('r')?[pick(L)]:chooseLinked(L.sort((x,y)=>worth(y)-worth(x)),1,p,src,it,`${sn}: exile which card?`,fl.includes('m'));
  for(const i of L){
    recordExile(X,i);X.exiledMV=card(i).cmc;
    log(p.i,`${sn} exiles ${card(i).n} from the graveyard.`,i.o===HU&&p.i!==HU?'bad':'');
    move(i,'ex');
  }
}
// xhd: exile all cards from your hand face down (you may look at them)
function handExile(p,src,X,sn){
  const L=[...p.hand];
  for(const i of L){recordExile(X,i);move(i,'ex',{force:1});const w=where(i.id);if(w?.z==='ex')w.c.fdx=p.i}
  if(L.length)log(p.i,`${sn}: ${L.length} card${L.length>1?'s':''} from ${vai(p)?p.name+'’s':'your'} hand in exile, face down.`,'q');
}
// N:xnc: your opponents can't cast spells with the same name as a card exiled with ~
const linkedNameBan=(p,c)=>all().find(s=>s.c!==p.i&&card(s).lnk&&card(s).fx.some(f=>f.op==='xnc'&&f.tr==='N')&&exiledWith(s).some(x=>x.k!==HIDK&&card(x).n===c.n));
// the flags of J (and xr) on a card that has just come back to the battlefield
function markReturned(x,z,p,src,it,more){
  if(more)becomeMore(p,x,more,'p',src?.id!=null&&card(src).n||card(x).n); // "It's a Zombie in addition to its other types" as it enters (request 401)
  if(z.includes('A')){x.tap=1;joinAttack(p,[x],it,src)} /* A: tapped and attacking */
  if(z.includes('f'))rawC(x,'finality',1);
  if(z.includes('-'))rawC(x,'m1',1);
  if(z.includes('+'))put(x,'p1',1);
  if(z.includes('h'))x.kw='H';
  if(z.includes('H'))x.kwPlus='H';
  if(z.includes('I'))x.kwPlus=(x.kwPlus||'')+'I';
  if(z.includes('d')){x.kwPlus=(x.kwPlus||'')+'j';(x.gx??=[]).push('k:eoc,q')} // decayed
  if(z.includes('g')){rawC(x,'F',1);x.bp=x.bq=1;addTypes(x,['Spirit'])} // Ghost Vacuum
  if(z.includes('4')){x.bp=x.bq=4;if(!card(x).cr)x.ac=x.acp=1}
  if(z.includes('z')){addTypes(x,['Zombie']);x.colPlus='B'}
  if(z.includes('v')&&card(x).t.includes('Vehicle'))x.ac=x.acp=1;
  if(z.includes('e'))x.eot='x';
  if(z.includes('x'))x.lvx=1;
  if(z.includes('y'))x.lvx=2;
  if(z.includes('a')){const s=byId(src.id);if(s){s.at=x.id;s.ra=1;G.at=1;
  if(z.includes('n')&&(G.active!==p.i||G.cb))x.eot='s'}}
}
// what xr, xcs, xpu and xcp are worth to a computer player: the best cards exiled with the source, which `it` or the ability names
function linkedWorth(p,f,it){
  const src=it?.k!=null||it?.id!=null?it:SRC,L=exiledWith(src,f.op==='xpu'||f.op==='xcp'?f.a[0]:f.op==='xr'?f.a[1]:f.a[1],p);
  if(!L.length)return 0;
  const to=f.a[2],v=i=>f.op==='xr'&&to!=='y'?(to==='g'||to==='b'?.05:(to==='o'?val(i):1.6)*(i.o===p.i?1:-1)):card(i).land?1:Math.max(.5,f.op==='xcs'||f.op==='xpu'?1+card(i).cmc*.6:val(i)),V=L.map(v).sort((x,y)=>y-x);
  const all=f.a[0]==='all'&&f.op!=='xpu'&&f.op!=='xcp';
  return V.slice(0,all?99:1).reduce((s,x)=>s+x,0);
}
/* Tokens that are copies, beyond one copy of one target (that is cp, effects.js).
   tcp,SRC,FILTER,WHO,HOW,EXCEPT,END,KW,N
   SRC: F every permanent that fits; T every permanent of the target player that fits (To: an opponent); C one you choose, no
     target; J the object of the event, Z the earlier target, N what this effect put onto the battlefield, X what this is or was
     attached to, S this card; G each card this effect exiled (Gc: up to one of them that you choose), L one of the cards exiled with this permanent; K each permanent
     this effect destroyed; D a card just discarded, which is exiled for it; B everything
     that entered together with the object of the event (Bc: one of them, you choose); W one of the permanents the spell of the event targets.
     With a FILTER the object has to fit it. All are noted before the first token is made.
   WHO creates them: empty you, c the controller of each object, or a player letter (O each opponent, X …).
   HOW: t tapped, a tapped and attacking like the original, o one for each opponent, tapped and attacking that player,
     e the same for each opponent except the attacked one, b blocking the attacker it copies.
   EXCEPT, END, KW as for cp. N: that often (for C a new choice each time). */
function tokenOriginals(f,p,src,X,it,sn){
  const [from='',flt0='']=f.a,flt=dynF(flt0,p,it),me=byId(src.id);
  const one=(u,o)=>o?[{o,c:u?.c??o.c}]:[],seen=u=>one(u,copySource(u));
  const fits=L=>L.filter(x=>!flt||fit(x.o,flt,p));
  const chosen=(L,opt)=>chooseLinked(L.sort((x,y)=>copyValue(p,y)-copyValue(p,x)),1,p,src,it,`${sn}: copy what?`,opt).map(i=>({o:i,c:i.c??p.i}));
  const here=L=>L.map(i=>({o:i,c:i.c}));
  switch(from[0]){
    case'F':return here(all().filter(i=>fit(i,flt,p)));
    case'T':{const q=G.players[f.tf??-1];return q&&!q.dead?here(q.bf.filter(i=>fit(i,flt,p))):[]}
    case'J':return fits(seen(it?.subj));
    case'Z':return fits(seen(X.tg));
    case'N':return fits(here([byId(X.tok)].filter(Boolean)));
    case'S':return fits(one(null,me||src));
    case'X':return fits(here([byId(me?me.at:src.at)].filter(Boolean)));
    case'G':if(from==='Gc')break;return (X.xl||[]).map(e=>where(e.id)).filter(w=>w?.z==='ex').map(w=>({o:w.c,c:p.i})).filter(x=>!flt||fit(x.o,flt,p));
    case'K':return (X.kl||[]).map(e=>({o:copySource({...e,id:e.x0,lk:isTok(e)||e.k0?copyValues(e):undefined}),c:e.c,e})).filter(x=>x.o&&(!flt||fit({...x.e,id:-1},flt,p)));
    case'D':{
      const w=X.dc?.at(-1)&&where(X.dc.at(-1).id);
      if(w?.z!=='gy'||flt&&!fit(w.c,flt,p))return[];
      recordExile(X,w.c);move(w.c,'ex');
      const now=where(w.c.id);
      return now?.z==='ex'?[{o:now.c,c:p.i}]:[];
    }
  }
  if(from==='Gc')return chosen(tokenOriginals({...f,a:['G',flt0]},p,src,X,it,sn).map(x=>x.o),true);
  const same=u=>all().filter(i=>u?.enb!=null&&i.enb===u.enb&&fit(i,flt,p));
  if(from==='B')return here(same(it?.subj));
  const pool=from[0]==='B'?same(it?.subj):from[0]==='L'?exiledWith(src,flt,p):from[0]==='W'?[...new Set(it?.tgs||[])].map(byId).filter(i=>i&&fit(i,flt,p)&&i.id!==src.id):all().filter(i=>fit(i,flt,p));
  return chosen(pool);
}
// what cp copies
function copyOriginal(f,p,src,t,it){
  const [w='',flt0,,,pt]=f.a,x=w==='J'&&it.subj?.id!=null?where(it.subj.id):null;
  switch(w){
    case'=':return f.of;
    case'J':return it.subj?.lk&&!byId(it.subj.id)?it.subj.lk:x&&(x.z==='bf'||x.z==='gy'||x.z==='ex')?x.c:null;
    case'S':return byId(src.id)||src;
    case'X':{const me=byId(src.id);return me?.at!=null?byId(me.at):null}
  }
  return t||(/^[AT]$/.test(w)&&f.tg!=null?null:copyPick(p,w,dynF(flt0,p,it.id!=null?it:{...it,id:src.id}),src,pt,f.a[7]));
}
// what a token copy of i is worth to a computer player: a second legendary permanent of its own only replaces the first
const copyValue=(p,i)=>card(i).leg&&i.c===p.i?.1:val(i)+(i.p1>0?-i.p1:0);
function copyTokens(f,p,src,X,it,sn){
  const [from='',flt='',who='',how='',ex='',end='',kw='',count='']=f.a,times=count?num(count,p,it)||0:1;
  const own={},again=from[0]==='C',L=again?null:tokenOriginals(f,p,src,X,it,sn).map(x=>({c:x.c,o:{...x.o}}));
  for(let k=0;k<Math.min(times,200);k++){
    for(const {o,c} of again?tokenOriginals(f,p,src,X,{...it,g:`${it?.g}-${k}`},sn):L){
      const makers=!who?[p]:who==='c'?[G.players[c]].filter(q=>q&&!q.dead):whoP(who,p,f,it);
      for(const q of makers){
        const attacked=it?.def??G.cb?.atks.find(a=>a.id===src.id)?.def;
        const sides=how[0]==='o'||how[0]==='e'?foes(q).filter(r=>how[0]==='o'||r.i!==attacked).map(r=>'a'+r.i):[how];
        for(const side of sides)apply0({...f,op:'cp',a:['=','',end,kw,'','',side,ex],of:o,tg:undefined,tgs:undefined},q,src,undefined,own[q.i]??=swapOnce({...it,swd:0,swap:undefined},q,sn));
      }
    }
  }
}
/* xtk,WHICH,FILTER,ACT: exile (ACT s: sacrifice) tokens. WHICH: m those created with this permanent, n the ones you control
   except what this effect has just created, mn both, j those named like the object of the event. */
const madeWith=s=>s.id+'-'+(s.objectId??0);
function removeTokens(f,p,src,X,it,sn){
  const [which='',flt='',act='x']=f.a,fresh=X.toks||[],name=it?.subj?.n;
  const L=all().filter(i=>isTok(i)&&(!which.includes('m')||i.mw===madeWith(src))&&(!which.includes('n')||!fresh.includes(i.id))&&(which.includes('m')||which.includes('j')||i.c===p.i)&&
    (!which.includes('j')||card(i).n===name)&&(!flt||fit(i,flt,p)));
  if(L.length)log(p.i,`${sn}: ${group(L.map(i=>card(i).n))} ${L.length>1?'are':'is'} ${act==='s'?'sacrificed':'exiled'}.`,'q');
  for(const i of L)if(act==='s'){if(i.c===p.i)sacr(i)}else move(i,'ex',{force:1});
}
/* N:tcr,WHAT[,my]: "the first time you would create one or more tokens each turn, you may instead create that many tokens that
   are copies of …" WHAT: X the attached permanent, C a creature other than this one. my: only during your turns.
   Called before tokens are made; the object to copy, or nothing. */
function tokensInstead(p,worth,sn){
  const first=p.tkt!==G.turns;
  p.tkt=G.turns;
  if(!first)return null;
  for(const s of p.bf)if(card(s).tcr)for(const r of card(s).fx){
    if(r.tr!=='N'||r.op!=='tcr'||r.a[1]&&G.active!==p.i)continue;
    const L=(r.a[0]==='X'?[byId(s.at)]:all().filter(i=>i.id!==s.id&&card(i).cr)).filter(Boolean).sort((x,y)=>copyValue(p,y)-copyValue(p,x));
    if(!L.length||p.ai&&copyValue(p,L[0])<=worth)continue;
    const [o]=chooseLinked(L,1,p,s,{g:'t'+G.turns},`${card(s).n}: create copies instead? (${sn})`,true);
    if(o)return{...o};
  }
  return null;
}
// cp asks once for all tokens of one effect: it.swd says that it did, it.swap is what is copied instead
const swapOnce=(it,p,sn)=>{if(it?.swd)return it;const swap=tokensInstead(p,3,sn);return{...it,swd:1,...(swap&&{swap})}};
// what a tcp is worth to a computer player; for a target player Q only counts that player's permanents
function copiesWorth(p,f,it,Q){
  const [from='',flt0='',who='',how='',,end='']=f.a,flt=dynF(flt0,p,it||{}),times=f.a[7]?numAI(f.a[7],p,it||{})||0:1;
  const gain=(i,c)=>(who==='c'?c===p.i?1:-1:who==='O'||who==='X'&&it?.xc!==p.i?-1:1)*Math.max(0,copyValue(p,i))*(end&&end[0]!=='y'?.6:1);
  if('FT'.includes(from[0]))return times*all().filter(i=>fit(i,flt,p)&&(!Q||Q.includes(G.players[i.c]))).reduce((s,i)=>s+gain(i,i.c),0);
  if(from[0]==='C')return times*Math.max(0,...all().filter(i=>fit(i,flt,p)).map(i=>gain(i,i.c)));
  return times*3*(how[0]==='o'||how[0]==='e'?Math.max(1,foes(p).length-(how[0]==='e'?1:0)):1)*(who==='O'?-1:1);
}
// what a computer player copies when no target was announced: the best one; a legendary one of its own only if the token has another name or isn't legendary
const copyPick=(p,w,flt,src,pt,ex)=>(w==='A'?all():p.bf).filter(i=>fit(i,flt,p)&&i.id!==src.id&&!card(i).land&&!card(i).aura&&!(card(i).leg&&!pt&&!/(^|\+)(nl|name:)/.test(ex||'')&&i.c===p.i))
  .sort((x,y)=>val(y)+fl(y,'e').length*1.5-val(x)-fl(x,'e').length*1.5)[0];
// Choices among cards and permanents while an effect resolves (requests 382-385)
/* ltp,PLACES: look at the top cards of your library, one for each letter of PLACES, and put one into each place, in that order:
   h your hand, t the top, b the bottom of the library, x exile (you may play it this turn), g your graveyard. */
function spreadTop(f,p,src,it,sn){
  const L=p.lib.slice(0,f.a[0].length),W={h:'into your hand',t:'on top of your library',b:'on the bottom of your library',x:'into exile, to play it this turn',g:'into your graveyard'},to=[];
  const playable=i=>card(i).land?p.land<landMax(p):card(i).cmc<=avail(p);
  const best=c=>{
    const v=i=>hv(p,i),order=[...L].sort((x,y)=>v(y)-v(x));
    return c==='x'?order.find(playable)||order.at(-1):c==='b'||c==='g'?order.at(-1):order[0];
  };
  const places=p.ai?[...f.a[0]].sort((x,y)=>'xhtgb'.indexOf(x)-'xhtgb'.indexOf(y)):[...f.a[0]]; // a computer looks first for what it can play now
  for(const c of places){
    if(!L.length)break;
    const auto=L.indexOf(best(c)),k=L.length>1&&places.slice(to.length).some(x=>x!=='g')?rulePick(p,['spreadTop',src?.id,it?.g,to.length],`${sn}: which card goes ${W[c]}?`,L.map(i=>card(i).n),auto,null,L.map(cardChoice)):0;
    to.push([c,L.splice(k,1)[0]]);
  }
  for(const [c,i] of to){
    if(c==='t')continue; // stays: the others leave from above and below it
    move(i,{h:'hand',b:'lib',x:'ex',g:'gy'}[c],{force:1});
    if(c==='x'){const w=where(i.id);if(w?.z==='ex')w.c.xp={p:p.i,t:G.turns,s:src?.id}}
  }
  const x=to.find(([c])=>c==='x');
  log(p.i,`${sn}: ${vai(p)?p.name+' sorts':'you sort'} the top ${to.length} cards${x?`; ${card(x[1]).n} is exiled and can be played this turn`:''}.`,'q');
}
/* kro,FILTER,N,HOW: choose up to N permanents that fit; all others that fit are destroyed (d) or exiled (x) */
function strikeRest(f,p,src,it,sn){
  const [flt='Creature',n='1',how='d']=f.a,L=all().filter(i=>fit(i,flt,p)),own=i=>val(i)*(i.c===p.i?1:-1),keep=[];
  for(let k=0;k<+n;k++){
    const left=L.filter(i=>!keep.includes(i)).sort((x,y)=>own(y)-own(x));
    if(!left.length)break;
    const o=rulePick(p,['strikeRest',src?.id,it?.g,k],`${sn}: which one stays?`,[...left.map(i=>`${card(i).n} (${G.players[i.c].name})`),'None'],own(left[0])>0?0:left.length,null,[...left.map(cardChoice),null]);
    if(o>=left.length)break;
    keep.push(left[o]);
  }
  if(keep.length)log(p.i,`${sn}: ${group(keep.map(i=>card(i).n))} ${keep.length>1?'stay':'stays'}.`,'q');
  together(()=>{for(const i of L)if(!keep.includes(i)&&byId(i.id)===i)strike(i,how,p,it,sn)});
}
/* kpo: for each player, you choose an artifact, a creature, an enchantment and a planeswalker that player controls; then each
   player sacrifices all other nonland permanents they control (Tragic Arrogance). One permanent can be chosen for two types. */
function keepOneEach(p,src,it,sn){
  const keep=new Set(),K0=[['Artifact','artifact'],['Creature','creature'],['Enchantment','enchantment'],['Planeswalker','planeswalker']];
  for(const s of apnapSeats(p.i)){
    const q=G.players[s];
    if(q.dead)continue;
    for(const [T,word] of K0){
      const L=q.bf.filter(i=>!card(i).land&&card(i).t.split(' ').includes(T)).sort((x,y)=>(q===p?-1:1)*(val(x)-val(y)));
      if(!L.length)continue;
      keep.add(L[L.length>1?rulePick(p,['keepOne',src?.id,it?.g,s,T],`${sn}: which ${word} of ${q===p?'yours':q.name} stays?`,L.map(i=>card(i).n),0,null,L.map(cardChoice)):0].id);
    }
  }
  const gone=all().filter(i=>!card(i).land&&!keep.has(i.id));
  together(()=>{for(const i of gone)if(byId(i.id)===i)sacr(i)});
  log(p.i,`${sn}: ${gone.length} permanent${gone.length===1?' is':'s are'} sacrificed.`,'bad');
}
/* tff,TOKEN: for each creature your opponents control, create that token; each of them fights a different one of those creatures */
function tokensFight(f,p,src,it,sn){
  const L=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr),made=token(p,/^\d+$/.test(f.a[0])?+f.a[0]:tokIx(f.a[0]),L.length)||[];
  log(p.i,`${sn}: ${made.length} token${made.length===1?'':'s'}.`,p.i!==HU?'bad':'');
  L.forEach((i,k)=>{const t=made[k];if(t&&byId(t.id)&&byId(i.id)===i)apply0({tr:f.tr,op:'F',a:['','','','','',''],me:t.id,tg:i.id},p,{...src,c:p.i},undefined,it)});
}
/* cmh,WHO: each commander those players control goes from the battlefield to the command zone */
function commandersHome(f,p,it,sn){
  for(const q of whoP(f.a[0]==='To'?'T':f.a[0],p,f,it))for(const i of q.bf.filter(i=>i.cmd)){
    log(p.i,`${sn}: ${card(i).n} goes to the command zone.`,i.c===HU&&p.i!==HU?'bad':'q');
    move(i,'cmd');
  }
}
/* fch[,FILTER]: look at the hand of that player (the one of the event); you may cast a spell from it without paying its mana cost */
function castFromTheirHand(f,p,src,it,sn){
  const q=G.players[it?.xc??it?.def??-1];
  if(!q||q.dead)return;
  if(!q.hand.length){log(p.i,`${sn}: ${q.name} has no cards in hand.`,'q');return}
  const L=q.hand.filter(i=>!card(i).land&&(!f.a[0]||fit(i,f.a[0],p))).sort((x,y)=>card(y).cmc-card(x).cmc),good=i=>!K(card(i),'C','S').length&&pure(()=>spellScore(p,i))>0,auto=L.findIndex(good);
  const o=rulePick(p,['castTheirs',src?.id,it?.g],`${sn}: cast a card from the hand of ${q.name} without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto<0?L.length:auto,{seat:q.i,names:q.hand.map(i=>card(i).n).sort()},[...L.map(cardChoice),null]);
  if(o<L.length)freeCast(p,L[o]);
}
/* mxb: what the effect before exiled comes back as soon as an opponent of this player becomes the monarch (Palace Jailer).
   G.mxb: the cards (ids and their objects in exile), the player, and who the monarch was. */
function exileUntilMonarch(p,X){
  for(const e of X.xl||(X.tg?[X.tg]:[])){
    const w=where(e.id);
    if(w?.z==='ex')(G.mxb??=[]).push({id:e.id,o:w.c.objectId,p:p.i,m:G.mon??null});
  }
}
function monarchReturns(){
  if(!G.mxb?.length)return;
  const back=[],left=[];
  for(const e of G.mxb){
    const now=G.mon??null;
    if(now!==e.m&&now!=null&&now!==e.p)back.push(e);
    else{e.m=now;left.push(e)}
  }
  if(!back.length)return;
  if(left.length)G.mxb=left;else delete G.mxb;
  const got=[];
  for(const e of back){
    const w=where(e.id);
    if(w?.z!=='ex'||w.c.objectId!==e.o)continue;
    const r=move(w.c,'bf',{c:w.c.o});
    if(r){log(r.o,`${card(r).n} returns to the battlefield: there is a new monarch.`,'q');got.push(r)}
  }
  for(const r of got)if(byId(r.id))etb(r);
}
/* nbn,WHO: until your next turn, the creatures those players control now can't block */
function noBlocksUntilNextTurn(f,p,it,sn){
  const L=whoP(f.a[0],p,f,it).flatMap(q=>q.bf).filter(i=>card(i).cr);
  for(const i of L)(i.ynt??=[]).push({c:p.i,p:0,q:0,k:'j',stamp:nextLayerStamp()});
  if(L.length)log(p.i,`${sn}: ${L.length} creature${L.length>1?'s':''} can’t block until ${vai(p)?p.name+'’s':'your'} next turn.`,p.i!==HU?'bad':'');
}
/* rdo,N: N damage to an opponent chosen at random or a planeswalker of that player; you choose which */
function randomFoeDamage(f,p,src,it,N,sn){
  const q=pick(foes(p)),n=N(f.a[0]);
  if(!q||!(n>0))return;
  const L=q.bf.filter(i=>card(i).loy!=null).sort((x,y)=>(x.loy<=n)-(y.loy<=n)||y.loy-x.loy),die=L.findIndex(i=>i.loy<=n);
  const o=L.length?rulePick(p,['randomFoe',src?.id,it?.g],`${sn}: ${n} damage to …`,[q.name,...L.map(i=>card(i).n)],q.life>n*2&&die>=0?die+1:0,null,[null,...L.map(cardChoice)]):0;
  if(o)apply0({tr:'S',op:'K',a:['Fp','#'+n,'1'],tg:L[o-1].id},p,src,undefined,it);
  else apply0({tr:'S',op:'L',a:[''+n,'X','d']},p,src,undefined,{...it,xc:q.i});
}
// what kro and kpo are worth to a computer player: what the opponents lose less what it loses itself
function kroWorth(p,f){
  const L=all().filter(i=>fit(i,f.a[0]||'Creature',p)),mine=L.filter(i=>i.c===p.i).map(val).sort((x,y)=>y-x),theirs=L.filter(i=>i.c!==p.i).reduce((s,i)=>s+val(i),0);
  return theirs*.7-mine.slice(+f.a[1]||1).reduce((s,x)=>s+x,0);
}
function keepWorth(p){
  const lost=q=>{
    const L=q.bf.filter(i=>!card(i).land),V=L.map(val),keep=['Artifact','Creature','Enchantment','Planeswalker'].map(T=>L.filter(i=>card(i).t.split(' ').includes(T)).map(val)).filter(x=>x.length);
    return V.reduce((s,x)=>s+x,0)-keep.reduce((s,x)=>s+(q===p?Math.max(...x):Math.min(...x)),0);
  };
  return foes(p).reduce((s,q)=>s+Math.max(0,lost(q)),0)*.6-Math.max(0,lost(p));
}
// ---------- A color a player chooses (requests 386–389) ----------
// "As ~ enters, choose a color" (N:chooseColor) keeps the color on the permanent. In its rules chcol then stands for that color
// as a filter word (White …) and chltr for its letter (W …), so every rule that takes a filter can use it: c=chcol:H,1.
// N:isc: "~ is the chosen color". Without a chosen color chcol fits nothing.
const chosenColorViews=new WeakMap();
function chosenColorView(c,k){
  let M=chosenColorViews.get(c);if(!M)chosenColorViews.set(c,M=new Map());
  if(!M.has(k)){
    const put=s=>typeof s==='string'?s.replace(/chcol/g,PCN[k]).replace(/chltr/g,k):s;
    const fx=c.fx.map(f=>({...f,a:f.a.map(put),flt:put(f.flt),cnd:put(f.cnd)}));
    M.set(k,{...c,fx,...(c.nos&&{nos:put(c.nos)}),...(c.fx.some(f=>f.tr==='N'&&f.op==='isc')&&{col:k})});
  }
  return M.get(k);
}
const colorLetter=w=>Object.keys(PCN).find(k=>PCN[k]===w)||(w==='C'?w:'');

// clr,WHO,OPS,MORE: choose a color on resolution, then do OPS (joined by &&, arguments separated by @ as in epl, ¤ for an @ inside
// one), with * for the color and % for its letter. WHO: T or To, a target player the OPS then name as T. MORE: c "colorless or a
// color", a "artifacts or a color".
function colorOps(f,word){
  const letter=PCN&&colorLetter(word);
  return eplFx(f.a[1]).map(e=>({...e,tr:f.tr,a:e.a.map(x=>x.replace(/\*/g,word).replace(/%/g,letter).replace(/¤/g,'@')),...(f.tf!=null&&{tf:f.tf})}));
}
const colorWords=more=>[...Object.values(PCN),...(more?.includes('c')?['Colorless']:[]),...(more?.includes('a')?['Artifact']:[])];
const colorNames=L=>L.map(w=>w==='Artifact'?'Artifacts':w);
// protection for the turn: against what is on the stack, or to get past blockers
function protectionWorth(p,L,word){
  const stack=G.stack.filter(s=>s.p!==p.i&&costHit(srcC(s)||{t:'',col:'',fx:[]},word)).flatMap(targetsOf);
  let v=L.reduce((s,i)=>s+(i.c!==p.i?-.2:stack.includes(i.id)?Math.max(2,val(i)):0),0);
  if(G.active===p.i&&!G.cb&&G.step!=='postcombatMain'){
    const wall=foes(p).some(q=>q.bf.some(x=>card(x).cr&&!x.tap&&fit(x,word,q)));
    if(wall)v+=L.filter(i=>i.c===p.i&&canAtk(i)).reduce((s,i)=>s+pow(i)*.4,0);
  }
  return v;
}
function colorWorth(p,f,word,it){
  return colorOps(f,word).reduce((s,e)=>{
    if(e.op==='gxt'&&e.a[1].startsWith('N:pr2'))return s+protectionWorth(p,e.a[0]==='S'?[byId(it?.id)].filter(Boolean):(e.a[0]==='A'?all():p.bf).filter(i=>fit(i,e.a[2]||'Creature',p)),word);
    if(e.op==='pst')return s+(e.a[1]==='k'&&G.stack.some(x=>x.p!==p.i&&fit(x.c,word,p))?2:.3);
    if(e.op==='gxt')return s+.3;
    if(e.op==='Q'&&e.a[3]){const q=e.tf!=null?G.players[e.tf]:G.players[it?.xc]||top(p),n=q.hand.length;return s+(+e.a[0]>1?1.3*Math.ceil(n/2):Math.min(n,1)*1.2)}
    if(e.op==='psh')return s+shieldGain(p,shieldOf(p,e,byId(it?.id),cxo(it),null));
    return s+fxScore(p,e,it);
  },0);
}
// how much there is of a color on the opponents' side: decides between colors that are worth the same (a hand isn't looked at)
const colorShare=(p,q,word)=>(q?[q]:foes(p)).reduce((n,z)=>n+[...z.bf,...z.gy].filter(i=>fit(i,word,z)).length,0);
function bestColor(p,f,it,L=colorWords(f.a[2])){
  const q=f.tf!=null?G.players[f.tf]:it?.xc!=null&&it.xc!==p.i?G.players[it.xc]:null;
  return L.map(w=>[w,colorWorth(p,f,w,it),colorShare(p,q,w)]).sort((x,y)=>y[1]-x[1]||y[2]-x[2])[0];
}
// Rules that reward the player's own cards of the color chosen on entering (Caged Sun, Diamond Mare, Lurebound Scarecrow):
// a computer names the color it plays most, what is on the battlefield counts more than the cards to come
const homeColor=c=>c.fx.some(f=>f.op==='N'&&f.a[0]?.startsWith('chcol')||f.op==='g'&&f.a.includes('chcol')||f.op==='nos'&&f.a[0]==='chcol'||f.op==='H'&&/^c/.test(f.tr)&&f.flt==='chcol'||f.op==='P'&&f.tr==='c'&&f.flt==='chcol');
function mostlyPlayed(p,i,c,colors){
  const shared=c.fx.some(f=>f.op==='N'&&f.a[5]==='A'),needs=c.fx.some(f=>f.op==='nos');
  const count=(L,k)=>L.filter(x=>x!==i&&x.id!==i.id&&(card(x).col||'').includes(k)).length;
  const worth=k=>count(p.bf,k)*(needs?50:4)+count([...p.cmd,...p.hand],k)*2+count(p.lib,k)*.3-(shared?Math.max(...foes(p).map(q=>count(q.bf,k)))*3:0);
  return [...colors].sort((a,b)=>worth(b)-worth(a))[0];
}
function chooseColorAndDo(f,p,src,it,sn){
  const L=colorWords(f.a[2]),best=p.ai?L.indexOf(bestColor(p,f,{...it,id:src?.id},L)[0]):0;
  const word=L[rulePick(p,['clr',src?.id,it.g??0,G.an],sn+' — choose '+(L.length>5?colorNames(L.slice(5))[0].toLowerCase()+' or a color':'a color'),colorNames(L),best)];
  log(p.i,`${sn}: ${vai(p)?p.name+' chooses':'you choose'} ${word.toLowerCase()}.`,'q');
  if(f.tf!=null)cxo(it).tp??=f.tf;
  for(const e of colorOps(f,word))apply(e,p,src,undefined,it);
}
// M,one,AMOUNT: all of it in one color, % in AMOUNT is its letter (v%: devotion to it). A computer takes the color that gives most, then its own.
function oneColorMana(f,p,src,it,sn){
  const L=Object.keys(PCN),amount=k=>num(f.a[1].replace('%',k),p,{...it,id:src?.id})||0,own=ownColor(p,L);
  const best=[...L].sort((x,y)=>amount(y)-amount(x)||(y===own)-(x===own))[0];
  const k=L[rulePick(p,['oneColor',src?.id,it.g??0,G.an],sn+' — choose a color',L.map(x=>f.a[1].includes('%')?`${PCN[x]} (${amount(x)})`:PCN[x]),L.indexOf(best))];
  return {...f,a:[k,f.a[1].replace('%',k),...f.a.slice(2)]};
}
// Casting spells without paying their mana costs (requests 407 to 413)
// ---- what every free cast goes through: freeCast (payments.js) asks freeOk and freeCosted here
// A rule that forbids the spell also holds for an effect that casts it: "can't cast noncreature spells", one spell each turn …
const freeOk=(p,i,copy)=>{const c=card(i);return !c.land&&!splitSecondActive()&&(copy||!forbid(p,c,i,1))&&!!freeWays(p,i).length&&(!freeTax(p,i)||!!planPay(p,parseCost(''+freeTax(p,i))))};
// what is left to pay: the commander tax and what makes spells cost more, minus what makes them cost less (CR 118.9d, 601.2f)
const freeTax=(p,i)=>{const {cost,extra}=costOf(p,i,'0');return Math.max(0,cost.g+extra-flashFee(p,i))};
// The additional costs of a spell have to be paid even then (CR 118.8d). The ways to pay one: [null] without such a cost.
function freeWays(p,i){
  const L=addL(card(i));
  if(!L)return [null];
  return L.filter(x=>x.vary||exOk(p,x,i.id)&&(!x.m||planPay(p,parseCost(x.m),freeTax(p,i))));
}
// What an alternative cost (e: its part that isn't mana) is paid together with: it takes the place of the mana cost only, so the
// additional cost stays (CR 118.9d). k: the way a person chose. null: it can't be paid. A card cast face down has no such text.
function altExtras(p,i,g,e,k){
  const L=!e&&g.a[1]!=='fd'&&addL(card(i));
  if(!L)return extras(e);
  if(k!=null&&!L[k])return null;
  const x=k!=null?L[k]:freeWays(p,i)[0];
  return x?.vary?extras(''):x||null;
}
// pays it and returns what cast expects as the payment; a person chooses the way and what is given up
function freeCosted(p,i){
  const tax=freeTax(p,i),L=freeWays(p,i).filter(x=>x&&!x.vary);
  if(tax){doPay(p,planPay(p,parseCost(''+tax)));log(p.i,`${card(i).n} still costs {${tax}}.`,'q')}
  if(!L.length)return {};
  const n=card(i).n,x=L[L.length>1?rulePick(p,['freeWay',i.id],`${n} — additional cost`,L.map(x=>x.m?'Pay '+x.m.replace(/(\d+|[A-Z])/g,'{$1}'):costWords(x)),0):0];
  if(x.m){doPay(p,planPay(p,parseCost(x.m)));return {}}
  const ask=(key,pool,k,word)=>{
    if(p.ai||pool.length<=k)return;
    const left=[...pool],got=[];
    for(let j=0;j<k;j++){const o=rulePick(p,['freeCost',i.id,key,j],`${n} — ${word}`,left.map(b=>card(b).n),0,null,left.map(cardChoice),`${n} — ${word}`);got.push(left.splice(o,1)[0].id)}
    return got;
  };
  const S=x.sac&&!x.sac.pair&&ask('S',sacPool(p,x.sac,null),x.sac.n,'sacrifice'),D=x.disc&&!x.drnd&&ask('D',p.hand.filter(h=>h.id!==i.id&&(!x.dfl||fit(h,x.dfl,p))),x.disc,'discard');
  return {ex:x,ch:{...(S&&{S}),...(D&&{D})}};
}
const costWords=x=>x.sac?'Sacrifice':x.disc?'Discard':x.life?`Pay ${x.life} life`:x.gyx?'Exile from your graveyard':x.rv?'Reveal a card':'Pay the other cost';
// would a computer player cast it right now?
// (removal has no score of its own: it is good as soon as an opponent has something it can hit)
const freeGood=(p,i)=>{
  const c=card(i);
  if(K(c,'C','S').length)return false;
  return pure(()=>spellScore(p,i)>0||!c.perm&&(['M','V'].some(o=>K(c,o,'S').length)||K(c,'K','S').some(f=>f.a[0].includes('f')&&f.a[1]?.[0]==='#'||bestTarget(p,f,{x:0,self:i}))));
};
const noteFree=(it,mv)=>{if(it){const X=cxo(it);X.cfn=(X.cfn||0)+1;X.cfm=mv}};
/* cfr,POOL,N,FILTER,REST,FLAGS,TOTAL (request 408): cast up to N spells (empty: any number) from POOL right now without paying.
   POOL, one letter or several: h your hand, g your graveyard, c your commanders in the command zone, x the cards this effect has
   exiled, m the cards it milled, d the cards it discarded, e cards you own in exile, t the top card of your library (everyone sees it), w the cards exiled with the source.
   FILTER: as for ru, also with ~card / ~lt / ~gt and ~le against the card of the event.
   REST, what happens to a card of x, m, d or t that wasn't cast (with N 0: only to those that fit FILTER): h into your hand, b to the bottom in a random order, g into the graveyard.
   FLAGS: c copies of them (the cards stay), e exiled afterwards instead of going to a graveyard, 1 one of each card type,
   H a creature cast this way has haste.
   TOTAL: the highest total mana value.
   Afterwards: amount cfn how many were cast, mvCast the mana value of the last one. */
function freePool(p,pool,X,it,src){
  const ids=L=>(L||[]).map(e=>where(e.id??e)).filter(Boolean),L=[];
  for(const k of pool){
    if(k==='h')L.push(...p.hand);
    if(k==='g')L.push(...p.gy);
    if(k==='c')L.push(...p.cmd.filter(i=>i.cmd));
    if(k==='e')L.push(...p.ex.filter(i=>i.o===p.i&&i.k!==HIDK));
    if(k==='x')L.push(...ids((X.xl||[]).map(e=>e.id)).filter(w=>w.z==='ex').map(w=>w.c));
    if(k==='m')L.push(...ids(X.ml).filter(w=>w.z==='gy').map(w=>w.c));
    if(k==='d')L.push(...ids((X.dc||[]).map(e=>e.id)).filter(w=>w.z==='gy').map(w=>w.c));
    if(k==='t'&&p.lib[0])L.push(p.lib[0]);
    if(k==='w')L.push(...exiledWith(src,'',p));
  }
  return L;
}
function freeFrom(f,p,src,X,it,N,sn){
  const [pool='h',count='',flt='',rest='',fl='',sum='']=f.a,most=count===''?Infinity:N(count),has=k=>fl.includes(k),hidden=pool.includes('h');
  const fits=revealFits(dynF(flt,p,it),p,it?.sac??X.countered??X.tg??it?.subj),tried=new Set(),kinds=new Set();
  let left=sum===''?Infinity:N(sum);
  const start=freePool(p,pool,X,it,src).filter(i=>count!=='0'||fits(i)).map(i=>i.id),top=pool.includes('t')?p.lib[0]:null;
  if(top)log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${card(top).n}.`,'q');
  X.cfn??=0;
  const type=c=>['Creature','Artifact','Enchantment','Planeswalker','Battle','Instant','Sorcery'].filter(t=>c.t.includes(t)&&!kinds.has(t));
  for(let n=0;n<most;n++){
    const L=start.map(id=>where(id)).filter(Boolean).map(w=>w.c).filter(i=>!tried.has(i.id)&&where(i.id).z!=='bf'&&fits(i)&&card(i).cmc<=left&&(!has('1')||type(card(i)).length)&&freeOk(p,i,has('c')))
      .sort((x,y)=>card(y).cmc-card(x).cmc);
    if(!L.length)break;
    let auto=L.findIndex(i=>freeGood(p,i));if(auto<0)auto=L.length;
    const o=rulePick(p,['castFrom',src?.id,it?.g,f.ax??0,n],`${sn}: cast a ${has('c')?'copy':'card'} without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null],hidden?`${sn}: cast a spell without paying?`:undefined);
    if(o>=L.length)break;
    const i=L[o],c=card(i);
    tried.add(i.id);
    if(!(has('c')?castCopy(p,i.k):freeCast(p,i,{...(has('e')?{ex:1}:where(i.id).z==='gy'&&{nx:1}),...(has('H')&&{sus:1})})))continue;
    left-=c.cmc;noteFree(it,c.cmc);
    if(has('1'))kinds.add(type(c)[0]);
  }
  if(!rest)return;
  const from=pool.includes('x')?'ex':pool.includes('t')?'lib':'gy',stay=start.map(id=>where(id)).filter(w=>w&&w.z===from).map(w=>w.c);
  if(rest==='b'&&from==='lib'){const S=new Set(stay);p.lib=[...p.lib.filter(i=>!S.has(i)),...stay];return}
  for(const i of shuffle([...stay]))move(i,rest==='h'?'hand':rest==='g'?'gy':'lib',{force:1});
}
/* cgc,WHO,FILTER,COUNT,COPIES (request 409): exile up to COUNT (all: every one) instant, sorcery … cards from a graveyard, copy each of them COPIES times;
   you may cast the copies without paying. WHO as for fg; R a player chosen at random, who chooses the card. */
function copyFromGraves(f,p,src,X,it,N,sn,L){
  const [who,flt='',count='1',copies='1']=f.a,ks=[];
  if(who==='R'){
    const q=pick(alive()),C=q.gy.filter(i=>fit(i,dynF(flt,p,it),q)).sort((x,y)=>card(x).cmc-card(y).cmc);
    log(p.i,`${sn}: ${q.i===HU&&!G.net?'you were':q.name+' was'} chosen at random.`,'q');
    L=C.length?[C[rulePick(q,['cgcPick',src?.id,it?.g],`${sn}: exile which card?`,C.map(i=>card(i).n),0,null,C.map(cardChoice))]]:[];
  }else if(count==='all')L=pool(f,p,it);
  else L=L.sort((x,y)=>p.ai?freeGood(p,y)-freeGood(p,x)||card(y).cmc-card(x).cmc:0).slice(0,N(count));
  X.did=L.length?1:0;
  for(const i of L){
    recordExile(X,i);X.exiledMV=card(i).cmc;
    log(p.i,`${sn} exiles ${card(i).n} and copies it.`,p.i!==HU?'bad':'');
    for(let k=N(copies);k-->0;)ks.push(i.k);
    move(i,'ex',{force:1});
  }
  for(let n=0;ks.length;n++){
    const C=ks.map(k=>({id:-1,k,o:p.i,c:p.i}));
    let auto=C.findIndex(i=>freeGood(p,i));if(auto<0)auto=C.length;
    const o=rulePick(p,['copyFrom',src?.id,it?.g,n],`${sn}: cast a copy without paying its mana cost?`,[...C.map(i=>card(i).n),'None'],auto,null,[...C.map(cardChoice),null]);
    if(o>=C.length)break;
    if(castCopy(p,ks[o]))noteFree(it,card(C[o]).cmc);
    ks.splice(o,1);
  }
}
/* fcp,FILTER,FLAGS (request 410): this turn you may cast spells from your hand that fit without paying. FLAGS 1: only one of them. */
function permitFree(f,p,it,sn){
  p.fcp=[...(p.fcp||[]).filter(e=>e.t===G.turns),{t:G.turns,f:dynF(f.a[0]||'',p,it),...((f.a[1]||'').includes('1')&&{one:1}),n:sn}];
  log(p.i,`${sn}: ${vai(p)?p.name:'you'} can cast ${f.a[0]?'some ':''}spells from the hand without paying this turn.`,p.i!==HU?'bad':'good');
}
// the free permission was used
function usePermit(p,k){const e=p.fcp?.[-2-k];if(e?.one)p.fcp=p.fcp.filter(x=>x!==e)}
/* hcf,WHO,FILTER,FLAGS,N (request 415): look at the hand of that player (T target player, To target opponent, X the one of the event) and cast
   a spell from it without paying. FLAGS: v they reveal it to everyone, c cast a copy of an instant or sorcery, the card stays.
   N: that player chooses N cards of it first. */
function castFromHandOf(f,p,src,it,N,sn){
  const [who,flt='',fl='',n='']=f.a;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead||!q.hand.length)continue;
    let L=[...q.hand];
    if(n!==''){
      const left=L.sort((x,y)=>hv(q,x)-hv(q,y)),got=[];
      for(let k=0;k<N(n)&&left.length;k++){const o=rulePick(q,['handFor',src?.id,it?.g,k],`${sn}: which card do you show?`,left.map(i=>card(i).n),0,null,left.map(cardChoice),`${sn}: choose a card`);got.push(left.splice(o,1)[0])}
      L=got;
    }
    if(fl.includes('v'))log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'You reveal'} ${group(L.map(i=>card(i).n))}.`,'q');
    const names=L.map(i=>card(i).n).sort(),C=L.filter(i=>!card(i).land&&(!flt||fit(i,dynF(flt,p,it),p))&&freeOk(p,i,fl.includes('c'))).sort((x,y)=>card(y).cmc-card(x).cmc);
    let auto=C.findIndex(i=>freeGood(p,i));if(auto<0)auto=C.length;
    const o=rulePick(p,['castTheirs',src?.id,it?.g],`${sn}: cast a card from the hand of ${q.name} without paying its mana cost?`,[...C.map(i=>card(i).n),'None'],auto,{seat:q.i,names},[...C.map(cardChoice),null]);
    if(o<C.length){const mv=card(C[o]).cmc;if(fl.includes('c')?castCopy(p,C[o].k):freeCast(p,C[o]))noteFree(it,mv)}
  }
}
/* nst,FILTER,RULE,FLAGS (request 416): the next spell that fits its player casts this turn has the rule RULE (an effect with @ for commas), as
   if it were printed on it: "has cascade" is dc@tm+-1@c. FLAGS: * every such spell, h only from the hand. */
function nextSpellRule(f,p,it,sn){
  const [flt='',rule,fl='']=f.a,e={t:G.turns,f:dynF(flt,p,it),r:rule.replaceAll('@',','),...(fl.includes('*')&&{all:1}),...(fl.includes('h')&&{h:1})};
  p.nst=[...(p.nst||[]).filter(x=>x.t===G.turns),e];
  log(p.i,`${sn}: ${e.all?'spells':'the next spell'} ${vai(p)?p.name+' casts':'you cast'} this turn ${e.all?'have':'has'} another ability.`,'q');
}
function spellRules(p,i,it,from,X){
  const L=p.nst.filter(e=>e.t===G.turns&&(!e.h||from==='hand')&&(!e.f||fit(i,e.f,p)));
  p.nst=p.nst.filter(e=>!L.includes(e)||e.all);
  for(const e of L)queue(p,{...it.c,bf:0},[pfx('cs:'+e.r)],X);
}
/* xut,WHO,TOTAL,FILTER: those players exile cards from the top of their library until their total mana value is TOTAL or more,
   or (FILTER) until one fits. What may be done with them comes after it (cfr,x …). */
function exileUpTo(f,p,src,X,it,N,sn){
  const [who='Y',sum='',flt='']=f.a,most=sum===''?Infinity:N(sum);
  for(const q of whoP(who,p,f,it)){
    if(!q||q.dead)continue;
    const names=[];let n=0;
    while(q.lib.length&&n<most){
      const i=q.lib[0],c=card(i),hit=flt&&fit(i,dynF(flt,p,it),p);
      names.push(c.n);n+=c.cmc;recordExile(X,i);X.exiledMV=c.cmc;
      move(i,'ex',{force:1});
      if(hit)break;
    }
    if(names.length)log(q.i,`${sn}: ${group(names)} in exile.`,'q');
  }
}
/* voi (request 417): choose a card an opponent owns that a rule like "instead exile it with a void counter on it" (N:Y) has exiled;
   you may play it this turn without paying. */
function playVoid(f,p,src,it,sn){
  const L=foes(p).flatMap(q=>q.ex.filter(i=>i.voi&&i.k!==HIDK)).sort((x,y)=>freeGood(p,y)-freeGood(p,x)||card(y).cmc-card(x).cmc);
  if(!L.length)return;
  const i=L[L.length>1?rulePick(p,['void',src?.id,it?.g],`${sn}: which card may you play?`,L.map(i=>card(i).n),0,null,L.map(cardChoice)):0];
  i.xp={p:p.i,t:G.turns,s:src.id,fc:'0'};
  log(p.i,`${sn}: ${vai(p)?p.name:'you'} may play ${card(i).n} this turn without paying.`,p.i!==HU?'bad':'');
}
/* hw[,N[,c]] (hideaway): you may play the cards exiled with the source without paying, N: only so many of them. c: cast, no lands.
   A land only while you could play one. */
function playHidden(f,p,src,it,sn){
  const [n='',how='']=f.a,tried=new Set();
  for(let k=n===''?99:+n;k-->0;){
    const L=p.ex.filter(i=>i.av===src.id&&!tried.has(i.id)&&(card(i).land?how!=='c'&&G.active===p.i&&p.land<landMax(p):freeOk(p,i)));
    if(!L.length)return;
    const good=i=>card(i).land||freeGood(p,i);
    let auto=L.findIndex(good);if(auto<0)auto=L.length;
    const o=rulePick(p,['hidden',src.id,it?.g,tried.size],`${sn}: play ${L.length>1?'an exiled card':card(L[0]).n} without paying its mana cost?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null]);
    if(o>=L.length)return;
    const i=L[o],mv=card(i).cmc;
    tried.add(i.id);
    if(!card(i).land){if(freeCast(p,i))noteFree(it,mv);continue}
    noteFree(it,0);playLand(p,i);
  }
}
// ---- rebound (request 411): N:rbd on the spell, N:rbg,FILTER on a permanent, rbs on the spell of the event
// (rbs,n: on the next instant or sorcery its player casts from the hand this turn)
function giveRebound(f,p,it,sn){
  if(f.a[0]==='n'){p.rbn=G.turns;log(p.i,`${sn}: the next instant or sorcery spell from the hand gains rebound.`,'q');return}
  const s=G.stack.find(s=>s.id===it?.sid);
  if(s&&!s.copy){s.rb=1;log(p.i,`${sn}: ${card(s.c).n} gains rebound.`,'q')}
}
const rebounds=(it,c)=>!c.perm&&!it.fb&&it.from==='hand'&&(!!it.rb||c.fx.some(f=>f.tr==='N'&&f.op==='rbd')||stat(G.players[it.p],'rbg').some(({f})=>fit(it.c,f.a[0],G.players[it.p])));
function rebound(p,i){
  delete i.rbd;
  log(p.i,`${card(i).n} rebounds.`,'q');
  if(freeOk(p,i)&&rulePick(p,['rebound',i.id],`${card(i).n}: cast it without paying its mana cost?`,['Cast it','Leave it in exile'],0,null,[cardChoice(i),null])===0)freeCast(p,i);
}
/* sxl,COUNTER (request 418): the spell of the event is exiled as it resolves instead of going to a graveyard; it is then "exiled with ~".
   COUNTER: a counter of that name lies on it (filter word xct_COUNTER). */
function exileAsResolves(f,src,it){
  const s=G.stack.find(s=>!s.trig&&!s.copy&&s.c?.id===it?.subj?.id),c=s&&card(s.c);
  if(s&&!c.perm)s.exw={id:src.id,o:src.objectId,...(f.a[0]&&{n:f.a[0]})};
}
// ---- cipher (request 412): S:cph as the last effect of the spell; the card is exiled and encoded on a creature (enc: its id and object)
function cipher(p,src,X,it,sn){
  if(it?.copy||it?.p==null)return;
  const L=p.bf.filter(i=>card(i).cr).sort((x,y)=>cipherWorth(p,y)-cipherWorth(p,x));
  if(!L.length)return;
  const o=rulePick(p,['cipher',src?.id,it.g],`${sn}: encode it on which creature?`,[...L.map(i=>card(i).n),'None'],0,null,[...L.map(cardChoice),null]);
  if(o>=L.length)return;
  X.spellZone='ex';X.enc={id:L[o].id,o:L[o].objectId??0};
  log(p.i,`${sn} is encoded on ${card(L[o]).n}.`,p.i!==HU?'bad':'');
}
const cipherWorth=(p,i)=>(has(i,'F')?3:0)+(card(i).kw.includes('5')||has(i,'u')?4:0)+(i.sick?0:1)+val(i)*.2+(pow(i)>0?2:-5);
function encodeCard(c,enc){
  const w=where(c.id);
  if(w?.z==='ex'){w.c.enc=enc;G.enc=1}
}
// the abilities a creature has from the cards encoded on it
const encodedRules=i=>!G.enc?[]:G.players.flatMap(q=>q.ex.filter(x=>x.enc?.id===i.id&&x.enc.o===(i.objectId??0)).map(x=>'h:ccy,'+x.id));
function castEncoded(f,p,src,it,sn){
  const w=where(+f.a[0]);
  if(w?.z!=='ex')return;
  const i=w.c;
  if(rulePick(p,['encoded',src?.id,it?.g,i.id],`${sn}: cast a copy of ${card(i).n} without paying its mana cost?`,['Cast the copy','No'],freeGood(p,i)?0:1,null,[cardChoice(i),null])===0&&castCopy(p,i.k))noteFree(it,card(i).cmc);
}
// ---- paradigm (request 413): N:pdg. The first spell with this name a player resolves is exiled; from then on that player may
// cast a copy of it at the beginning of each of their first main phases.
const paradigm=(c,it)=>!it.copy&&c.fx.some(f=>f.tr==='N'&&f.op==='pdg');
function beginParadigm(c,p){
  const w=where(c.id),n=card(c).n;
  if(w?.z!=='ex'||p.pdg?.includes(n))return;
  (p.pdg??=[]).push(n);w.c.pdg=p.i;
}
function paradigms(p){
  for(const i of[...p.ex])if(i.pdg===p.i&&i.k!==HIDK&&rulePick(p,['paradigm',i.id,G.turns],`${card(i).n}: cast a copy without paying its mana cost?`,['Cast a copy','No'],freeGood(p,i)?0:1,null,[cardChoice(i),null])===0)castCopy(p,i.k);
}
/* rpl,N (ripple, CR 702.60): reveal the top N cards, cast those with the name of the spell of the event for free, the rest goes to the bottom */
function ripple(f,p,src,it,N,sn){
  const n=it?.subj?.n,L=p.lib.slice(0,N(f.a[0]));
  if(!n||!L.length||rulePick(p,['ripple',src?.id,it?.g],`${sn}: ripple ${L.length}?`,['Reveal','No'],0)===1)return;
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${group(L.map(i=>card(i).n))}.`,'q');
  const ids=L.map(i=>i.id),same=id=>{const w=where(id);return w?.z==='lib'&&card(w.c).n===n?w.c:null};
  for(const id of ids){
    const i=same(id);
    if(i&&freeOk(p,i)&&rulePick(p,['rippleCast',src?.id,it?.g,id],`${sn}: cast ${n} without paying its mana cost?`,['Cast it','No'],freeGood(p,i)?0:1,null,[cardChoice(i),null])===0)freeCast(p,i);
  }
  const rest=new Set(ids),stay=p.lib.filter(i=>rest.has(i.id));
  p.lib=[...p.lib.filter(i=>!rest.has(i.id)),...stay];
}
/* plx: the cards this effect has exiled become plotted (request 414). Each owner may cast that card as a sorcery on a later turn for free.
   Trigger bpl on the card: "when ~ becomes plotted". */
function becomePlotted(X,sn){
  for(const e of X.xl||[]){
    const w=where(e.id);
    if(w?.z==='ex'&&!card(w.c).land)plotCard(G.players[w.c.o],w.c,sn);
  }
}
function plotCard(p,i,sn){
  i.xp={p:p.i,t:null,nt:G.turns,fc:'0',so:1};
  log(p.i,`${card(i).n} is plotted: it can be cast for free on a later turn.`,'q');
  queue(p,{...i,c:p.i},fl(i,'bpl'));
}
// what these effects are worth to a computer player. Two such cards can find each other (two Mizzix's Masteries in the
// graveyard): inside one of these looks, another one counts as a fixed value.
let freeLooks=0;
function freeWorth(p,f,it){
  const best=L=>{
    if(!L.length)return 0;
    if(freeLooks)return 1;
    freeLooks++;
    try{return Math.max(0,...L.map(i=>K(card(i),'C','S').length?0:spellScore(p,i)))*.8}finally{freeLooks--}
  };
  if(f.op==='cgc')return f.a[0]==='R'?1.5:best(pool(f,p,it||{}));
  if(f.op==='hcf')return 3;
  if(f.op==='hw'){const L=p.ex.filter(i=>i.av===(it?.c?.id??it?.id??it?.sid));return L.length?Math.max(...L.map(i=>card(i).land?1.5:0),best(L.filter(i=>!card(i).land))):0}
  if(f.op==='voi')return best(foes(p).flatMap(q=>q.ex.filter(i=>i.voi&&!card(i).land)));
  if(f.op==='cfr'){
    const k=f.a[0]||'h';
    if(/[xmdt]/.test(k))return 2.5;
    return best(freePool(p,k,{},it,it?.c).filter(i=>!card(i).land&&fit(i,dynF((f.a[2]||'').split('~')[0],p,it),p)));
  }
  return{fcp:p.hand.filter(i=>!card(i).land).length>1?6:2,ccy:2,cph:.5,rpl:.3,rbs:1,plx:1.5,nst:1.5,xut:1}[f.op];
}
/* dc,N[,c]: discover N, or with c (and as cs) cascade: exile cards until a nonland card with mana value N or less. You may cast it without
   paying; otherwise it goes to the hand (discover) or to the bottom with the others (cascade). dcm: its mana value. */
function discover(f,p,src,X,it,mv,sn){
  const casc=f.tr==='cs'||f.a[1]==='c',L=[];let hit=null;
  while(p.lib.length&&!hit){const i=p.lib.shift(),c=card(i);if(!c.land&&c.cmc<=mv)hit=i;else L.push(i)}
  p.lib.push(...shuffle(L));X.dcm=hit?card(hit).cmc:0;
  if(!hit)return;
  p.lib.unshift(hit);
  const c=card(hit);
  log(p.i,`${sn}: ${casc?'Cascade':'Discover'} ${casc?'':mv+' '}finds ${c.n}.`,p.i!==HU?'bad':'');
  move(hit,'ex',{force:1});
  const w=where(hit.id);
  if(w?.z!=='ex')return;
  if(freeOk(p,w.c)&&rulePick(p,['discover',src?.id,it?.g,hit.id],`${sn}: cast ${c.n} without paying its mana cost?`,['Cast it',casc?'Put it on the bottom':'Put it into your hand'],freeGood(p,w.c)?0:1,null,[cardChoice(w.c),null])===0&&freeCast(p,w.c)){noteFree(it,c.cmc);return}
  const x=where(hit.id);
  if(x?.z==='ex')move(x.c,casc?'lib':'hand',{force:1});
}
// Cards chosen in graveyards while an effect resolves, and cards that come back attached (requests 419 to 424)
/* rch,FROM,FILTER,N,WHO,TO,FLAGS,LIMIT,HOST,MORE (request 419): cards are chosen in graveyards, without targets, and then all of them move together.
   FROM: a player code (Y, A, O, T, To, X …): N from each of these graveyards. m: N from all graveyards together; l: N of the cards this effect
   has milled; v: N of the cards whose arrival in your graveyard triggered this. An h behind it (Yh): from that player's hand as well.
   N: how many, all, or uN: up to N.
   WHO chooses: empty you, P the owner of the graveyard, E each opponent in turn one card that hasn't been chosen, R at random.
   TO: y onto the battlefield under your control, o under the owner's, h into the hand, x exiled, b on the bottom of the library, t on top.
   FLAGS: those of J for what enters (t tapped, f finality counter, H haste, x exiled if it would leave …).
   LIMIT: as for J (dn, dv, mvN, pwN), dt: one card for each permanent type, gp: one with the greatest power, or ty:
   you choose a permanent type first. HOST: see hostOf. MORE: further types, as for J.
   Afterwards: rcn how many moved, rcm their total mana value, rcp their total power, Z the first one that entered; exiled ones are "exiled this way". */
function returnChosen(f,p,src,X,it,N,sn){
  const [from='Y',flt='',count='1',who='',to='y',fl='',lim='',host='',more='']=f.a,hand=from.length>1&&from.endsWith('h'),F=dynF(flt,p,it);
  const fits=i=>(!F||fit(i,F,p))&&('yo'.includes(to)?card(i).perm&&i.k!==HIDK:true)&&!(to==='y'&&host&&!hostsFor(host,p,src,X,it,i).length);
  const k=hand?from.slice(0,-1):from,own=q=>[...q.gy,...(hand?q.hand:[])];
  const pools=k==='v'?[[p,p.gy.filter(i=>i.gev!=null&&i.gev===it?.gev)]]:k==='m'?[[p,alive().flatMap(own)]]:k==='l'?[[p,(X.ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy').map(w=>w.c)]]:whoP(k==='To'?'T':k,p,f,it).filter(q=>q&&!q.dead).map(q=>[q,own(q)]);
  const all1=count==='all',upTo=count[0]==='u',n=all1?0:N(upTo?count.slice(1):count),got=[];
  const good=(q,i)=>to==='h'||to==='t'?hv(p,i)*(i.o===q.i?1:-1):to==='y'?val(i)*(q===p?1:-1):to==='o'?val(i)*(i.o===q.i?1:-1):-(val(i)+.1)*(i.o===q.i?1:-1);
  if(lim==='ty'){ // a permanent type is chosen first
    const T=PERMT.slice().sort((a,b)=>p.gy.filter(i=>card(i).t.includes(b)).length-p.gy.filter(i=>card(i).t.includes(a)).length);
    const t=T[rulePick(p,['returnType',src?.id,it?.g],`${sn}: choose a permanent type.`,T,0)];
    for(const e of pools)e[1]=e[1].filter(i=>card(i).t.includes(t));
  }
  const word={y:'goes onto the battlefield',o:'goes onto the battlefield',h:'goes to the hand',x:'is exiled',b:'goes to the bottom of the library',t:'goes on top of the library'}[to];
  for(const [q,cards] of pools){
    const L=cards.filter(fits);
    if(lim==='gp'){const most=Math.max(...L.map(i=>+card(i).p||0));for(const i of [...L])if((+card(i).p||0)<most)L.splice(L.indexOf(i),1)}
    if(all1){got.push(...to==='b'?shuffle(L):L);continue}
    if(who==='R'){for(let j=0;j<n&&L.length;j++)got.push(L.splice(Math.floor(rnd()*L.length),1)[0]);continue}
    const seats=who==='E'?apnapSeats(p.i).filter(s=>s!==p.i&&!G.players[s].dead).map(s=>G.players[s]):[who==='P'?q:p],took=[];
    for(const r of seats)for(let j=0;j<n;j++){
      const C=L.filter(i=>!took.includes(i)&&(lim==='dt'?typeLeft(took,i):!lim||lim==='gp'||lim==='ty'||gyWithin(p,lim,[...took,i],it))).sort((a,b)=>good(r,b)-good(r,a));
      if(!C.length)break;
      const o=C.length===1&&!upTo?0:rulePick(r,['returnChosen',src?.id,it?.g,f.ax??0,q.i,r.i,j],`${sn}: which card ${word}?`,[...C.map(i=>card(i).n),...(upTo?['None']:[])],upTo&&(to==='y'&&r===p?good(r,C[0])<0:good(r,C[0])<=0)?C.length:0,null,[...C.map(cardChoice),...(upTo?[null]:[])],hand?`${sn}: choose a card`:undefined);
      if(o>=C.length)break;
      took.push(C[o]);
    }
    got.push(...took);
  }
  X.rcn=got.length;X.rcm=got.reduce((s,i)=>s+card(i).cmc,0);X.rcp=got.reduce((s,i)=>s+(+card(i).p||0),0);
  if(!got.length)return;
  const names=got.map(i=>card(i).n);
  if('yo'.includes(to)){
    log(p.i,`${sn}: ${group(names)} ${got.length>1?'enter':'enters'} the battlefield.`,p.i!==HU?'bad':'');
    enterTogether(got,p,src,X,it,{own:to==='o',fl,host,more});
    return;
  }
  log(p.i,`${sn}: ${group(names)} ${{h:'to hand',x:'exiled',b:'to the bottom of the library',t:'on top of the library'}[to]}.`,'q');
  for(const i of got){
    if(to==='x')recordExile(X,i);
    move(i,{h:'hand',x:'ex',b:'lib',t:'top'}[to],{force:1});
  }
}
// "for each permanent type, up to one card of that type": every card needs a type of its own
function typeLeft(took,i){
  const L=[...took,i].map(x=>PERMT.filter(t=>card(x).t.includes(t)));
  const place=(k,used)=>k===L.length||L[k].some(t=>!used.includes(t)&&place(k+1,[...used,t]));
  return place(0,[]);
}
// the cards enter at the same time, then their triggers are looked at
function enterTogether(L,p,src,X,it,{own,fl,host,more}){
  const came=[];
  for(const i of L){
    const x=move(i,'bf',{c:own?i.o:p.i,tap:/[tA]/.test(fl)?1:0});
    if(!x)continue;
    markReturned(x,fl,p,src,it,more);came.push(x);
  }
  if(!came.length)return;
  X.tl=came.map(info);
  if(!host){X.tg=info(came[0]);if(!it.subj)it.subj=info(came[0])}
  for(const x of came)if(byId(x.id)===x)enterOn(x,host,p,src,X,it);
}
/* HOST (request 420, for rch and as the 13th argument of J): what the card comes back attached to.
   Z the earlier target or the card that came before, S the source, X what the source is attached to, J the permanent of the event, N the new token,
   c a creature you control (you choose), a any creature (you choose), q an Aura to anything it can enchant, an Equipment to a creature you control. A ? behind it: you may leave an Equipment unattached. */
function hostsFor(host,p,src,X,it,i){
  const one=x=>x&&card(x)&&(card(x).cr||card(i).aura)?[x]:[],k=host[0];
  const L=k==='Z'?one(byId((X.back||X.tg)?.id)):k==='S'?one(byId(src?.id)):k==='X'?one(byId(byId(src?.id)?.at??src?.at)):k==='J'?one(byId(it?.subj?.id)):k==='N'?one(byId(X.tok)):
    k==='q'?card(i).aura?all():p.bf.filter(x=>card(x).cr):k==='c'?p.bf.filter(x=>card(x).cr):all().filter(x=>card(x).cr);
  return card(i).aura||card(i).t.includes('Equipment')?L.filter(x=>x.id!==i.id&&!x.ph&&canHold(x,i,p)):L;
}
function enterOn(x,host,p,src,X,it){
  if(!host){etb(x);return}
  const aura=card(x).aura,L=hostsFor(host,p,src,X,it,x).sort((a,b)=>(a.c===p.i?1:-1)*val(a)<(b.c===p.i?1:-1)*val(b)?1:-1),may=host.includes('?')&&!aura;
  const bad=aura&&auraHost(p,x),first=bad?Math.max(0,L.findIndex(h=>h.id===bad.id)):0;
  const o=!L.length?0:L.length===1&&!may?0:rulePick(p,['returnHost',src?.id,x.id,it?.g],`${card(x).n}: attach it to what?`,[...L.map(h=>card(h).n),...(may?['Nothing']:[])],first,null,[...L.map(h=>({id:h.id})),...(may?[null]:[])]);
  const h=L[o];
  if(aura){if(h)etb(x,{host:h});else{log(p.i,`${card(x).n} has nothing to enchant.`,'q');move(x,'gy')}return}
  etb(x);
  if(h&&byId(x.id)===x&&byId(h.id))attach(x,h);
}
/* X,FILTER[,x] (request 421): each player exiles the cards that fit from their graveyard, sacrifices the permanents that fit and puts the exiled
   cards onto the battlefield. Without FILTER creatures (Living Death). */
function swapGraveyards(f,p,sn){
  const flt=f.a[0]||'Creature',back=alive().map(q=>[q,q.gy.filter(i=>card(i).perm&&fit(i,flt,q))]),entered=[];
  for(const [,L] of back)for(const i of L)move(i,'ex',{force:1});
  together(()=>{for(const i of all())if(fit(i,flt,G.players[i.c])&&byId(i.id)===i)sacr(i)});
  for(const [q,L] of back)for(const i of L){
    const w=where(i.id);
    if(w?.z!=='ex')continue;
    const r=move(w.c,'bf',{c:q.i});
    if(r)entered.push(r);
  }
  for(const r of entered)if(byId(r.id)===r)etb(r);
  log(p.i,`${sn}: ${flt==='Creature'?'all creatures':flt.toLowerCase()+'s'} swap places with the graveyards.`,'bad');
}
/* what rch is worth to a computer player; Q: only the graveyards of these players */
function chosenWorth(p,f,it,Q){
  const [from='Y',flt='',count='1',who='',to='y']=f.a,hand=from.length>1&&from.endsWith('h'),k=hand?from.slice(0,-1):from,F=dynF(flt,p,it);
  if(k==='l'||k==='v')return 1;
  const fits=i=>(!F||fit(i,F,p))&&(!'yo'.includes(to)||card(i).perm),n=count==='all'?99:numAI(count.replace(/^u/,''),p,it)||1;
  const v=(i,q)=>to==='y'?val(i)*1.1:to==='o'?val(i)*(i.o===p.i?1:-1):to==='h'||to==='t'?1.5*(q===p?1:-1):to==='x'||to==='b'?.3*(i.o===p.i?-1:1):0;
  const own=q=>[...q.gy,...(hand?q.hand:[])].filter(fits),best=(L,q,m)=>L.map(i=>v(i,q)).sort((a,b)=>who==='P'&&to==='y'&&q!==p?a-b:b-a).slice(0,m).reduce((s,x)=>s+x,0);
  if(k==='m')return best(alive().flatMap(own),p,n);
  return (Q||whoP(k==='To'?'T':k,p,f,it)).filter(Boolean).reduce((s,q)=>s+best(own(q),q,who==='E'?foes(p).length:n),0);
}
/* zg,FILTER,esN (request 422): the card has escape until end of turn: its mana cost and N other cards exiled from the graveyard */
const escapeGiven=i=>i.esk?.t===G.turns&&!card(i).land?{k:'Es',cost:card(i).cost+'|&G!!'+i.esk.n}:null;
// the graveyard card an effect targets, if it is still a legal target: "power less than that of ~" is asked again (CR 608.2b)
function stillFits(id,flt,p){
  const w=where(id);
  return w?.z==='gy'&&(!flt||/\bntg\b/.test(flt)||fit(w.c,flt,p))?w.c:null;
}
// what rbi is worth to a computer player: the card of the event comes back
function returnedWorth(p,f,it){
  const w=it?.subj?where(it.subj.id):null;
  if(!w||w.z==='bf')return 1;
  return f.a[0]==='h'||f.a[0]==='l'?(w.c.o===p.i?1.5:-1.5):val(w.c)*(w.c.o===p.i||f.a[2]==='y'?.9:-.9);
}
// what J and h have moved, for the amounts rcn, rcm and rcp
function countReturned(X,i){X.rcn=(X.rcn||0)+1;X.rcm=(X.rcm||0)+card(i).cmc;X.rcp=(X.rcp||0)+(+card(i).p||0)}
// xsj,UNTIL (request 423): you may play the card of the event from exile (UNTIL as for xpl)
function playExiled(p,id,until,src){
  const w=where(id);
  if(w?.z!=='ex')return;
  w.c.xp={p:p.i,s:src?.id,...playWindow(p,until)};
  log(p.i,`${vai(p)?p.name:'You'} may play ${card(w.c).n} (${until==='0'?'this turn':WINDOW_T[until]}).`,'q');
}
// Cards chosen from a revealed hand, discards caused by an opponent, connive and villainous choices (requests 425 to 430)
/* hnd,WHO,FILTER,N,TO,FLAGS,REVEAL (request 425): that player reveals their hand and you choose N cards (that fit FILTER) from it.
   WHO: a player code; T target player, To target opponent.   N: how many, or all.
   TO: d discarded, x exiled, u exiled until ~ leaves the battlefield, p exiled and you may play it while it stays exiled (pa: with mana of
   any type, pc: only while you control ~), o exiled and its owner may play it for {2} more, b on the bottom of the library, t on top,
   3 third from the top, s shuffled into the library.
   FLAGS: l only you look at the hand, m you may, u up to N, r the chosen card is revealed (with l), g from the hand or the graveyard (G: any card of the graveyard), y only from the graveyard.
   REVEAL: the player reveals only so many cards, which they choose themselves.
   Afterwards "did" says whether a card was taken; taken cards are "discarded" or "exiled this way". */
function chooseFromHand(f,p,src,X,it,N,sn){
  const [who='To',flt='',count='1',to='d',fl='',reveal='']=f.a,F=dynF(flt,p,it);
  X.did=0;
  for(const q of whoP(who==='To'?'T':who,p,f,it)){
    if(!q||q.dead)continue;
    const all1=count==='all',n=all1?99:N(count),may=/[mu]/.test(fl),secret=fl.includes('l');
    let seen=[...q.hand];
    if(fl.includes('y'))seen=[];
    else if(reveal){
      const left=[...q.hand].sort((a,b)=>hv(q,a)-hv(q,b)),k=N(reveal);
      seen=[];
      while(seen.length<k&&left.length)seen.push(left.splice(left.length<=k-seen.length?0:rulePick(q,['handShow',src?.id??0,it?.g,seen.length],`${sn}: reveal a card from your hand.`,left.map(i=>card(i).n),0,null,left.map(cardChoice)),1)[0]);
    }
    if(fl.includes('y'));
    else if(!secret)log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'you reveal'} ${seen.length?group(seen.map(i=>card(i).n)):q.hand.length?'no card':'an empty hand'}.`,'q');
    else log(p.i,`${sn}: ${vai(p)?p.name+' looks':'you look'} at the hand of ${vai(q)?q.name:'you'}.`,'q');
    const worth=i=>(card(i).cmc+val(i)*.3+(to==='d'&&welcomesDiscard(p,i)?-20:0))*(q===p?-1:1);
    const C=[...seen.filter(i=>!F||fit(i,F,p)),...(/[gGy]/.test(fl)?q.gy.filter(i=>!F||fl.includes('G')||fit(i,F,p)):[])].sort((a,b)=>worth(b)-worth(a)),took=[];
    const view=fl.includes('y')?null:{seat:q.i,names:seen.map(i=>card(i).n).sort()};
    let shown=false;
    while(C.length&&took.length<n){
      const names=[...C.map(i=>card(i).n+(q.gy.includes(i)?' (graveyard)':'')),...(may?['None']:[])];
      const forced=!may&&C.length<=n-took.length;
      // whoever chooses sees the hand once, also when there is nothing to decide
      if(all1&&!shown&&q!==p)rulePick(p,['lookHand',src?.id??0,q.i,it?.g],`${sn}: these cards are taken.`,['Continue'],0,view);
      const k=forced&&(shown||all1||q===p||!view)?0:rulePick(p,['handPick',src?.id??0,q.i,it?.g,took.length],`${sn}: choose a card from ${q===p?'your':q.name+'’s'} hand.`,names,may&&worth(C[0])<0?C.length:0,view);
      shown=true;
      if(k>=C.length)break;
      took.push(C.splice(k,1)[0]);
    }
    // a hand without a fitting card is looked at, too
    if(!shown&&q!==p&&q.hand.length&&!fl.includes('y'))rulePick(p,['lookHand',src?.id??0,q.i,it?.g],`${sn}: no card to choose.`,['Continue'],0,view);
    if(took.length)X.did=1;
    takeFromHand(took,to,q,p,src,X,sn,secret&&!fl.includes('r'));
  }
}
function takeFromHand(L,to,q,p,src,X,sn,secret){
  if(!L.length||to[0]==='d'&&discardBanned(q))return;
  const word={d:'is discarded',b:'goes to the bottom of the library',t:'goes on top of the library',3:'goes into the library, third from the top',s:'is shuffled into the library'}[to[0]]||'is exiled';
  for(const i of L){
    const n=card(i).n;
    if(to[0]==='d')recordDiscard(X,i);
    else if('xupo'.includes(to[0])){X.tg=info(i);X.exiledMV=card(i).cmc;recordExile(X,i)}
    // on the way from a hand that only you have seen into the library, nobody else learns what the card is
    log(p.i,`${sn}: ${secret&&'bt3s'.includes(to[0])?'a card':n} ${word}.`,q.i===HU?'bad':'');
    if(to[0]==='d'){move(i,'gy');continue}
    if('bt3s'.includes(to[0])){
      move(i,to==='t'?'top':'lib',{force:1});
      const w=where(i.id);
      if(to==='3'&&w?.z==='lib'){q.lib.splice(q.lib.indexOf(w.c),1);q.lib.splice(2,0,w.c)}
      continue;
    }
    if(to==='u'&&!byId(src?.id))continue; // ~ has already left: nothing is exiled
    move(i,'ex',{force:1});
    const w=where(i.id);
    if(w?.z!=='ex')continue;
    w.c.xw=src?.id;
    if(to==='u')w.c.xu='h';
    if(to[0]==='p')w.c.xp={p:p.i,t:null,s:src?.id,...(to.includes('a')&&{any:1}),...(to.includes('c')&&{ws:1})};
    if(to==='o')w.c.xp={p:w.c.o,t:null,s:src?.id,em:'2'};
  }
  if(to==='s')shuffle(q.lib);
}
// N:ndc: spells and abilities your opponents control can't cause you to discard cards (request 427)
const discardBanned=q=>CAUSE!=null&&CAUSE!==q.i&&stat(q,'ndc').length>0;
// a card its owner would like to discard to an effect of p
const welcomesDiscard=(p,i)=>p.i!==i.o&&card(i).fx.some(f=>f.op==='dcb'&&f.tr==='N'||f.tr==='wxd');
/* Discards caused by an opponent (request 427). N:dcb[,COUNTERS]: the card enters the battlefield instead of going to the graveyard.
   wxs: when you discard this card. wxd: when a spell or ability an opponent controls causes you to discard this card (X is that player).
   Condition dcf on wx: an opponent caused it. */
function discardedEvents(own,n){
  own.dcn=(own.dcn||0)+1;
  const u=info(n),foe=CAUSE!=null&&CAUSE!==own.i?CAUSE:null,self={...n},L=[...fl(self,'wxs'),...(foe!=null?fl(self,'wxd'):[])];
  if(L.length)queue(own,self,L,{subj:u,xc:foe??own.i});
  ev('wx',own,n,u,foe!=null?{by:foe}:undefined);
  for(const q of foes(own))ev('wxO',q,n,u,{xc:own.i});
}
function discardOntoBattlefield(i){
  const f=CAUSE!=null&&CAUSE!==i.o&&!G.players[i.o].dead&&card(i).fx.find(f=>f.op==='dcb'&&f.tr==='N');
  if(!f)return null;
  log(i.o,`${card(i).n} enters the battlefield instead of going to the graveyard.`,i.o===HU?'':'bad');
  const r=move(i,'bf',{c:i.o});
  if(!r)return null;
  if(f.a[0])put(r,'p1',+f.a[0]);
  discardedEvents(G.players[i.o],r);
  etb(r);
  return r;
}
// Connive (CR 701.50, request 426): cn,N,WHO with WHO empty ~, T target (FILTER, COUNT), J the trigger's creature, Z the earlier target.
// Its controller draws N cards and discards N, and it gets a +1/+1 counter for each nonland card. wcv: when a creature connives.
function connive(i,n,p,sn){
  const q=i?G.players[i.c]:p;
  if(!(n>0)||q.dead)return;
  const name=i?card(i).n:sn;
  const more=stat(q,'cnd').length;if(i&&more)draw(q,more); // N:cnd: you draw a card first
  draw(q,n);
  log(q.i,`${name}: Connive ${n}.`,'q');
  if(q.ai){
    for(let j=0;j<n&&q.hand.length;j++){
      const h=worst(q),land=card(h).land;
      move(h,'gy');
      if(!land&&i&&byId(i.id))put(i,'p1',1);
    }
  }else if(q.hand.length)G.prompts.push({t:'disc',h:q.i,n:Math.min(n,q.hand.length),s:`Connive (${name})`,cn:i?.id});
  if(i&&!q.dead)ev('wcv',q,i,info(i));
}
const conniver=(f,src,t,X,it)=>{
  const w=f.a[1]||'';
  if(w==='T')return t;
  return byId(w==='J'?it?.subj?.id:w==='Z'?X.tg?.id:src?.id);
};
/* dhd,WHO,MORE,TOKEN (request 428): each of these players discards their hand, then draws that many cards plus MORE (may be negative);
   with TOKEN they create that many of these tokens instead. */
function discardAndDraw(f,p,X,it,sn){
  const L=whoP(f.a[0]||'Y',p,f,it).filter(q=>!q.dead),got=new Map();
  for(const q of L){
    const had=discardBanned(q)?0:q.hand.length;
    got.set(q,had);
    if(had)log(q.i,`${sn}: ${vai(q)?q.name+' discards':'you discard'} ${had} card${had>1?'s':''}.`,'q');
    for(let k=had;k-->0&&q.hand.length;){const h=q.hand[0];recordDiscard(X,h);move(h,'gy')}
  }
  for(const q of L){
    const n=Math.max(0,got.get(q)+(+f.a[1]||0));
    if(n&&!q.dead)f.a[2]?token(q,+f.a[2],n):draw(q,n);
  }
}
/* vil,WHO,LABEL=EFFECTS,LABEL=EFFECTS (request 429): these players, in turn order, each face a villainous choice (CR 701.55). EFFECTS are written as
   in epl; ^ in front: you carry them out, and X is that player. A player may choose what is impossible. */
function villainous(f,p,src,it,sn){
  const part=s=>{const k=s.indexOf('='),fx=s.slice(k+1),mine=fx[0]==='^';return{label:s.slice(0,k),mine,L:eplFx(mine?fx.slice(1):fx)}};
  const A=f.a.slice(1,3).map(part),W=whoP(f.a[0],p,f,it),I={...it,epl:1,sid:src.id};
  for(const k of apnapSeats()){
    const q=G.players[k];
    if(!W.includes(q)||q.dead)continue;
    for(let r=0,z=1+(foes(q).some(x=>stat(x,'vlm').length)?1:0);r<z&&!q.dead;r++){
      const cost=o=>o.L.reduce((s,e)=>s+(o.mine?-fxScore(p,{...e,tr:f.tr},{...I,id:src.id,xc:q.i}):eplWorth(q,e,{...I,id:src.id})),0);
      const o=A[rulePick(q,['villainous',src.id,it.g??0,q.i,r],`${sn}: you face a villainous choice.`,A.map(x=>x.label),q.ai?cost(A[1])>cost(A[0])?1:0:0)];
      log(q.i,`${sn}: ${vai(q)?q.name+' chooses':'you choose'} “${o.label}”.`,'q');
      eplRun(o.L,o.mine?p:q,src,o.mine?{...I,xc:q.i}:I,sn,p);
    }
  }
}
// gdc,WHO,FILTER (request 430): that player discards a card (that fits) with the greatest mana value in their hand
function discardGreatest(f,p,X,it,sn){
  for(const q of whoP(f.a[0]==='To'?'T':f.a[0],p,f,it)){
    if(q.dead||discardBanned(q))continue;
    const C=q.hand.filter(i=>!f.a[1]||fit(i,f.a[1],q)),m=Math.max(...C.map(i=>card(i).cmc)),L=C.filter(i=>card(i).cmc===m).sort((a,b)=>hv(q,a)-hv(q,b));
    if(!L.length)continue;
    const i=L[rulePick(q,['greatest',it?.g,q.i],`${sn}: discard which card?`,L.map(i=>card(i).n),0,null,L.map(cardChoice))];
    recordDiscard(X,i);
    log(q.i,`${sn}: ${vai(q)?q.name+' discards':'you discard'} ${card(i).n}.`,q.i===HU?'bad':'q');
    move(i,'gy');
  }
}
// what these effects are worth to a computer
function handWorth(f,p){
  const foe=q=>q!==p&&!q.dead,L=f.tf!=null?[G.players[f.tf]]:G.players.filter(foe),cards=Math.max(0,...L.filter(foe).map(q=>q.hand.length));
  if(f.op==='hnd')return cards?2.2+(/^[pu]/.test(f.a[3]||'')?.6:0):0;
  if(f.op==='gdc')return cards?2.2:0;
  if(f.op==='vil')return 2;
  const mine=/^[AY]/.test(f.a[0]||'Y')?p.hand.length:null,gain=q=>{const n=q.hand.length,m=+f.a[1]||0;return f.a[2]?n*.6:m*1.2+(n?.4:0)};
  return (mine!=null?gain(p)-(f.a[2]?p.hand.reduce((s,i)=>s+hv(p,i),0)*.5:0):0)-(f.a[0]==='A'||f.a[0]==='O'?foes(p).reduce((s,q)=>s+gain(q)*.5-(f.a[2]?q.hand.length*.8:0),0):0);
}
// Replacement effects that change what happens, not only how much of it (requests 431 to 435): other or additional tokens,
// redirected damage, something else instead of drawing, and rules about life, energy, mill and unspent mana.

/* ---- tokens (431) ----
   N:tkx,HOW,FILTER,TOKEN,N[,WHO]: if tokens that fit FILTER would be created under your control (WHO O: an opponent's),
   HOW +  those tokens plus N TOKENs        *  those tokens plus that many TOKENs
       =  that many TOKENs instead           ?  the same, if the player wants; a second kind to choose from as sixth argument
   N:tdb[,WHO[,FILTER[,FACTOR]]]: FACTOR (2) times that many tokens that fit. */
const tkxToken=t=>/^\d+$/.test(t)?+t:tokIx(t);
function tokenRules(p,how){
  const L=[];
  for(const s of all())if(card(s).aT)card(s).fx.forEach((f,k)=>{
    if(f.op==='tkx'&&f.tr==='N'&&how.includes(f.a[0])&&(f.a[4]==='O')!==(s.c===p.i)&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))L.push({s,f,key:s.id+':'+k});
  });
  return L;
}
// a token that is about to be created, for filters; a copy brings its own card values
const tokenProbe=(p,t)=>({id:-1,o:p.i,c:p.i,...(typeof t==='number'?{t}:{k:t.k,...(t.t!=null&&{t:t.t}),...(t.cu!=null&&{cu:t.cu}),tk:1})});
function tokenFactor(p,t){
  let n=p.tdt&&p.tdt.t===G.turns?p.tdt.n:1,probe=null;
  for(const s of all())if(card(s).aT)for(const f of card(s).fx){
    if(f.op!=='tdb'||f.tr!=='N'||f.a[0]!=='A'&&s.c!==p.i||f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;
    if(f.a[1]&&!fit(probe??=tokenProbe(p,t),f.a[1],G.players[s.c]))continue;
    n*=+(f.a[2]||2);
  }
  return n;
}
/* The rules are applied in the order that gives the most: first what replaces the tokens, then fixed extras, then "that many"
   extras; doubling comes last, in token. Every rule changes the same event once (CR 614.5). used: rules that already did. */
function tokenPlan(p,t,n,used,worth){
  const first={t,n,own:1},groups=[first],hit=(x,f,s)=>!f.a[1]||fit(tokenProbe(p,x.t),f.a[1],G.players[s.c]);
  const swapped=x=>{for(;;){
    const r=tokenRules(p,'=?').find(({s,f,key})=>!used.includes(key)&&hit(x,f,s));
    if(!r)return;
    const {s,f}=r,K=[f.a[2],f.a[5]].filter(Boolean).map(tkxToken),w=k=>TOK[k].cr?(+TOK[k].p||0)+(+TOK[k].q||0)+1:1;
    used.push(r.key);
    if(f.a[0]==='?'){
      const L=[...K.map(k=>TOK[k].n),'No'],best=K.reduce((a,k,j)=>w(k)>w(K[a])?j:a,0);
      const o=rulePick(p,['tokensAs',s.id,G.an,x.n],`${card(s).n}: create ${x.n>1?x.n+' other tokens':'another token'} instead?`,L,w(K[best])>worth?best:K.length);
      if(o===K.length)continue;
      x.t=K[o];
    }else x.t=K[0];
    x.own=0;
  }};
  swapped(first);
  for(const how of '+*')for(let again=true;again;){
    again=false;
    for(const {s,f,key} of tokenRules(p,how)){
      if(used.includes(key))continue;
      const k=groups.filter(x=>hit(x,f,s)).reduce((a,x)=>a+x.n*(how==='*'&&!f.a[1]?setSize(p,x.t):1),0);
      if(!k)continue;
      used.push(key);
      groups.push({t:tkxToken(f.a[2]),n:(how==='*'?k:1)*(+f.a[3]||1)});
      again=true;
    }
  }
  return groups;
}
// how many tokens one token becomes with Academy Manufactor (token in tokens.js makes the set); "that many" extras count them all
function setSize(p,t){
  if(!TOK[t]||TOK[t].cr||!trinkets.includes(TOK[t].n))return 1;
  const k=p.bf.filter(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='manuf')).length;
  return k?3**Math.min(k,5):1;
}
// what a copy effect would create: another token instead (the number of each), or null
function copySwap(p,o,it){
  if(!tokenRules(p,'=?').length)return null;
  const used=cxo(it).tku??=[],before=tokenProbe(p,o),c=card(before);
  const g=tokenPlan(p,o,1,used.slice(),c.cr?(+c.p||0)+(+c.q||0)+1:1)[0];
  return g.own?null:g.t;
}
// the extra tokens that come with a copy
function copyExtras(p,n,it,tap){
  if(!tokenRules(p,'+*').length)return;
  const used=cxo(it).tku??=[],mine=used.slice(),groups=tokenPlan(p,n,1,mine,99).slice(1);
  // "plus an additional" counts once for the whole effect, "plus that many" for every copy
  for(const {key} of tokenRules(p,'+'))if(mine.includes(key)&&!used.includes(key))used.push(key);
  for(const g of groups)token(p,g.t,g.n,tap,undefined,'k');
}
// tdt,N: until end of turn, N times that many tokens are created under your control
function tokensThisTurn(f,p,sn){
  p.tdt={t:G.turns,n:(p.tdt?.t===G.turns?p.tdt.n:1)*(+f.a[0]||2)};
  log(p.i,`${sn}: ${vai(p)?p.name+' creates':'you create'} ${p.tdt.n===2?'twice':p.tdt.n+' times'} as many tokens this turn.`,p.i!==HU?'bad':'');
}

/* ---- damage dealt to something else instead (432) ----
   N:rdr,TO,FROM,KIND,DEST: damage that would be dealt to TO by FROM is dealt to DEST instead.
   rdt,TO,FROM,KIND,AMOUNT,DEST: the same for the rest of the turn. TO, FROM, KIND and AMOUNT are written as for psh; FROM can
   also be ub, an unblocked creature. 1 stands for the target of an earlier pvn,TYPES,0, Z for the latest one.
   pvn,…,TO>DEST aims and makes such a rule (Z is its target).
   DEST: S this card, H what it is attached to, C the source's controller, M the source itself, V or W the controller or owner of what
   would be dealt damage, Y you, Z, 1, ?FILTER a permanent of yours that you choose on resolution. TO O: your opponents. */
let RDU=[],RDHIT=null; // for the next damage: rules that already changed this damage; the running list of combat damage
function redirectPart(x,p,me,X){
  const perm=i=>({w:'id',id:i?.id,obj:i?.objectId??0});
  if(x==='S')return perm(me);
  if(x==='H')return perm(byId(me?.at));
  if(x==='Y')return {w:'pl',seat:p.i};
  if(/^[CMVW]$/.test(x))return {w:x};
  if(x==='1'){const a=X.rd1;return !a?null:a.seat!=null?{w:'pl',seat:a.seat}:byId(a.id)&&perm(byId(a.id))}
  if(x==='Z')return X.tgl==='p'||X.tg==null&&X.tp!=null?{w:'pl',seat:X.tp}:X.tg&&byId(X.tg.id)?perm(byId(X.tg.id)):null;
  if(x[0]==='O'&&x.length===1)return {w:'O'};
  // several parts: this card is written as its id
  return {w:x.split('&').map(y=>y==='S'?'is_'+(me?.id??-1):y==='H'?'is_'+(me?.at??-1):y).join('&')};
}
function redirectRules(P,s,q,t,cb,used){
  const L=[],ok=r=>(r.kind!=='c'||cb)&&(r.kind!=='n'||!cb)&&shieldPart(r.to.w,{...r.to,c:r.c},q,t,null)
    &&(r.from.w===''||!!s&&(r.from.w==='ub'?!!cb&&!!G.cb?.atks.some(a=>a.id===s.id&&!isBlocked(G.cb,a)):shieldPart(r.from.w,{...r.from,c:r.c},null,null,s)));
  for(const z of all())if(card(z).rdr)for(const [j,f] of card(z).fx.entries())if(f.op==='rdr'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z))){
    const p=G.players[z.c],it={id:z.id},part=(x='')=>redirectPart(dynF(x,p,it),p,z,{});
    const r={key:'s'+z.id+':'+j,c:z.c,n:null,sn:card(z).n,to:part(f.a[0]),from:part(f.a[1]),kind:f.a[2]||'',dest:redirectPart(f.a[3],p,z,{})};
    if(!used.includes(r.key)&&ok(r))L.push(r);
  }
  for(const r of G.rdr||[])if(r.t===G.turns&&!used.includes(r.key)&&r.n!==0&&(r.n!=='1x'||r.used==null||r.used===damageEvent(cb))&&ok(r))L.push(r);
  return L.filter(r=>{const d=redirectTo(r,P,s,t);return d&&d!==(t||q)});
}
// the permanent or player that takes the damage, null if it can't (CR 614.9)
function redirectTo(r,P,s,t){
  const d=r.dest;
  if(!d)return null;
  const q=d.w==='pl'?G.players[d.seat]:d.w==='C'?P:d.w==='V'||d.w==='W'?t&&G.players[d.w==='V'?t.c:t.o]:null;
  if(q)return q.dead?null:q;
  const i=byId(d.w==='M'?s?.id:d.id);
  if(!i||d.w!=='M'&&(i.objectId??0)!==d.obj)return null;
  const c=card(i);
  return c.cr||c.loy!=null||c.bat?i:null;
}
// returns how much of the damage stays where it was
function redirect(P,s,q,t,n,cb,preview){
  const used=RDU;RDU=[];
  if(!G.rdr?.length&&!all().some(z=>card(z).rdr))return n;
  const from=s&&s.c==null?{...s,c:P?.i}:s;
  while(n>0){
    const L=redirectRules(P,from,q,t,cb,used);
    if(!L.length)break;
    const same=L.every(r=>r.sn===L[0].sn&&redirectTo(r,P,s,t)===redirectTo(L[0],P,s,t));
    const r=preview||same?L[0]:L[rulePick(t?G.players[t.c]:q,['redirect',s?.id,t?.id??q.i,L.map(r=>r.key)],`${n} damage: apply first`,L.map(r=>r.sn+' → '+destName(redirectTo(r,P,s,t))),0)];
    const k=r.n==null||r.n==='1x'?n:Math.min(n,r.n),to=redirectTo(r,P,s,t);
    n-=k;
    if(preview){used.push(r.key);continue}
    if(r.n==='1x'){if(cb&&G.cb)G.cb.sh??=G.nid++;r.used=damageEvent(cb)}else if(r.n!=null)r.n-=k;
    log(r.c,`${r.sn}: ${k} damage goes to ${destName(to)} instead.`,'q');
    const U=[...used,r.key];
    used.push(r.key);
    if(cb&&RDHIT)RDHIT.push([s,to,k,undefined,!to.lib&&!card(to).cr?1:0,U]);
    else{
      RDU=U;
      if(to.lib)dmgP(to,k,P,s,r.sn);
      else{const old=SRC;SRC=s;try{strike(to,'#0',P,null,r.sn,k)}finally{SRC=old}}
      RDU=[];
    }
  }
  return n;
}
const destName=d=>d.lib?nm(d):card(d).n;
function redirectEffect(f,p,src,X,N,sn){
  const [to='',fr='',kind='',amt='',dest='S']=f.a,me=src&&(byId(src.id)||src);let from;
  let D;
  if(dest[0]==='?'){
    const L=p.bf.filter(i=>fit(i,dest.slice(1),p)).sort((x,y)=>(has(y,'I')-has(x,'I'))||tou(y)-tou(x));
    if(!L.length)return;
    const i=L[L.length>1?rulePick(p,['redirectTo',src?.id,f.ax??0],sn+': which one takes the damage?',L.map(i=>card(i).n),0,null,L.map(cardChoice)):0];
    D={w:'id',id:i.id,obj:i.objectId??0};
  }else D=redirectPart(dest,p,me,X);
  const T=redirectPart(to,p,me,X);
  if(!T||!D||D.w==='id'&&!byId(D.id))return;
  if(fr[0]==='?'){
    const L=damageSources(p,fr.slice(1));if(!L.length)return;
    let best=0;
    if(p.ai){const S=L.map(i=>shieldGain(p,{to:T,from:{w:'id',id:i.id},kind,n:null}));best=S.indexOf(Math.max(...S))}
    const k=rulePick(p,['source',src?.id,f.ax??0],sn+': choose a source',L.map(i=>card(i).n+(i.c!==p.i?' ('+G.players[i.c].name+')':'')),best,null,L.map(cardChoice));
    from={w:'id',id:L[k].id};
  }else from=redirectPart(fr,p,me,X);
  if(!from)return;
  const n=amt===''||amt==='*'?null:amt==='1x'?'1x':N(amt);
  if(n!==null&&n!=='1x'&&!(n>0))return;
  G.rdr=(G.rdr||[]).filter(r=>r.t===G.turns);
  G.rdr.push({t:G.turns,key:'t'+G.nid++,c:p.i,sn,to:T,from,kind,n,dest:D});
  const d=D.w==='id'?card(byId(D.id)).n:D.w==='pl'?nm(G.players[D.seat]):({C:'its source’s controller',V:'its controller',W:'its owner'})[D.w]||'its source';
  log(p.i,`${sn}: ${n===null?'damage':n==='1x'?'the next damage':'the next '+n+' damage'} is dealt to ${d} instead this turn.`,'q');
}

/* ---- damage that does something else instead: sd,i,WHO,TO,KIND,SOURCE,TARGET,oth,THEN ---- steps joined by +:
   mill that player mills that many, exl exiles that many cards from the top of the library, p1 that many +1/+1 counters on ~,
   qc that many of its own counters on ~, m1 that many −1/−1 counters on the creature */
function damageBecomes(z,then,n,s,t,q,P){
  const sn=card(z).n;
  log(z.c,`${sn} replaces ${n} damage.`,'q');
  for(const x of then.split('+')){
    if(x==='mill'||x==='exl')millCards(q,n,x==='exl'?'ex':'gy',sn);
    else if(x==='p1'||x==='qc')put(byId(z.id),x,n);
    else if(x==='m1'&&t&&byId(t.id))put(t,'m1',n,'',P?.i);
  }
}
// The rules "this turn, if a source … would deal damage" (sdm,OP,WHO,TO,KIND,SOURCE,TARGET,oth), written like sd
function damageThisTurn(f,p,src,it,X,N,sn){
  const a=[...f.a];
  if(/^\+/.test(a[0])&&!/^\+\d+$/.test(a[0]))a[0]='+'+(N(a[0].slice(1))||0);
  if(a[4]==='Z'){if(!X.tg)return;a[4]='is_'+X.tg.id}
  const until=a[7]==='n';a.length=Math.min(a.length,7); // n: until your next turn
  G.sdm=(G.sdm||[]).filter(r=>r.t===G.turns||r.u>=G.turns);
  G.sdm.push({t:G.turns,...(until&&{u:playWindow(p,'u').t}),...(a[2]==='E'&&{seat:it?.xc??X.tp}),c:p.i,id:src?.id??-1,k:src?.k,...(src?.t!=null&&{tk:src.t}),n:sn,a});
  log(p.i,`${sn}: damage is changed for the rest of the turn.`,'q');
}

/* ---- mill ---- N:mlx,WHO,OP: that player mills OP (x2, +4) cards when they would mill. WHO: O your opponents, Y you, A everyone */
function millAmount(q,n){
  if(!(n>0))return n;
  const mods=[];
  for(const p of alive())for(const {s,f} of stat(p,'mlx'))if(f.a[0]==='A'||(f.a[0]==='Y')===(p===q))mods.push(modifier(s,f.a[1]));
  if(!mods.length)return n;
  mods.sort((a,b)=>Number(a.op[0]==='x')-Number(b.op[0]==='x'));
  return replaceAmount(q,'Mill',n,mods);
}
function millCards(q,n,z,sn){
  const L=[];
  if(z==='gy')n=millAmount(q,n);
  for(;n-->0&&q.lib.length;){L.push(card(q.lib[0]).n);move(q.lib[0],z,{force:1})}
  if(L.length)log(q.i,`${sn}: ${vai(q)?q.name+(z==='ex'?' exiles ':' mills '):z==='ex'?'you exile ':'you mill '}${L.length>4?L.length+' cards':group(L)}.`,'q');
}

/* ---- life ---- N:lgl,WHO: life that player would gain is lost instead (O an opponent, A anyone, C only if their own spell or
   ability causes it). N:llx,OP,WHO: life loss is multiplied. */
function gainReplaced(p,n){
  for(const q of alive())for(const {s,f} of stat(q,'lgl'))if(f.a[0]==='C'?CAUSE===p.i:f.a[0]==='A'||q!==p){
    log(p.i,`${card(s).n}: ${vai(p)?p.name+' loses':'you lose'} ${n} life instead of gaining it.`,'q');
    hurt(p,n,card(s).n,0,false,q.i);
    return true;
  }
  return false;
}
function lossAmount(p,n){
  const mods=[];
  for(const q of alive())for(const {s,f} of stat(q,'llx'))if(f.a[1]==='A'||(f.a[1]==='Y')===(q===p))mods.push(modifier(s,f.a[0]));
  return mods.length?replaceAmount(p,'Life loss',n,mods):n;
}

/* ---- draws (433) ---- what dwr and ndr can put in place of a draw, for the drawing player (WHAT starting with ~) or the controller.
   A target aimed at before (pvn,TYPES,0) is used by the effect. ndr,WHO,ONCE,WHAT: until end of turn that player's next draw (ONCE 1) or every draw is replaced; #x in WHAT is the X of now. */
function drawsThisTurn(f,p,src,it,X,sn){
  const [who='Y',once='1',what='']=f.a;
  for(const q of who==='T'?[G.players[f.tf]].filter(Boolean):whoP(who,p,f,it)){
    q.ndr=(q.ndr||[]).filter(r=>r.t===G.turns);
    q.ndr.push({t:G.turns,id:'n'+G.nid++,c:p.i,src:{...src},once:once==='1'?1:0,what:what.replace(/#x/g,String(it?.x??0)),...(X.rd1&&{aim:X.rd1.seat!=null?{tf:X.rd1.seat}:{tg:X.rd1.id}})});
    log(p.i,`${sn}: ${once==='1'?'the next card':'every card'} ${vai(q)||G.net?q.name+' would draw':'you would draw'} this turn is replaced.`,'q');
  }
}
// abu[,r]: choose land or nonland, reveal cards until one turns up; it goes to your hand, the others to the bottom
function revealKind(f,p,src,it,sn){
  const need=lands(p)+p.hand.filter(i=>card(i).land).length<5?0:1;
  const land=rulePick(p,['landKind',src?.id,it?.g,p.dw||0],`${sn}: reveal cards until you find …`,['a land card','a nonland card'],need)===0;
  const at=p.lib.findIndex(i=>!!card(i).land===land),L=p.lib.slice(0,at<0?p.lib.length:at+1);
  if(!L.length)return;
  const got=at<0?null:L.at(-1),rest=L.filter(i=>i!==got);
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'you reveal'} ${L.length>4?L.length+' cards':group(L.map(i=>card(i).n))}${got?'; '+card(got).n+' goes to hand':''}.`,'q');
  if(got)move(got,'hand');
  p.lib=p.lib.filter(i=>!rest.includes(i));
  p.lib.push(...shuffle(rest));
}
// gyi,FILTER,ZONE[,L]: return a card of your choice that fits from your graveyard to ZONE (hand or bf); L: if you can't, you lose the game
function returnInstead(f,p,src,it,sn){
  const [flt='',z='hand',or='']=f.a,L=p.gy.filter(i=>!flt||fit(i,flt,p)).sort((x,y)=>val(y)-val(x));
  if(!L.length){if(or==='L'&&!cantLose(p))lose(p,sn);return}
  const i=L[L.length>1?rulePick(p,['returnInstead',src?.id,it?.g,p.dw||0],`${sn}: which card returns?`,L.map(i=>card(i).n),0,null,L.map(cardChoice)):0];
  const r=move(i,z,z==='bf'?{c:p.i}:{});
  log(p.i,`${sn}: ${card(i).n} returns ${z==='bf'?'to the battlefield':'to hand'}.`,'q');
  if(z==='bf'&&r)etb(r);
}
// sgs,N,FILTER: reveal the top N cards, all that fit go to your hand, the rest to the bottom of the library
function revealFitting(f,p,sn){
  const L=p.lib.slice(0,+f.a[0]),got=L.filter(i=>fit(i,f.a[1],p));
  if(!L.length)return;
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'you reveal'} ${group(L.map(i=>card(i).n))}.`,'q');
  for(const i of got)move(i,'hand');
  const rest=L.filter(i=>!got.includes(i));
  p.lib=p.lib.filter(i=>!rest.includes(i));
  p.lib.push(...shuffle(rest));
}
// lko,N: look at the top N cards, one stays on top, the others go to the bottom in a random order; then draw a card
function keepOneOnTop(f,p,src,it,N,sn){
  const L=p.lib.slice(0,N(f.a[0]));
  if(L.length>1){
    const best=L.reduce((a,i,k)=>hv(p,i)>hv(p,L[a])?k:a,0),k=rulePick(p,['keepTop',src?.id,it?.g],`${sn}: which card stays on top?`,L.map(i=>card(i).n),best,null,L.map(cardChoice)),rest=L.filter((_,j)=>j!==k);
    p.lib=p.lib.filter(i=>!rest.includes(i));
    p.lib.push(...shuffle(rest));
  }
  draw(p,1);
}

/* ---- computer players ---- */
// the damage that is about to be dealt in combat or by spells on the stack: {P, s source, q, t, n, cb}
function comingDamage(){
  const L=[];
  for(const a of G.cb?.atks||[]){
    const i=byId(a.id);
    if(!i)continue;
    const P=G.players[i.c],B=(G.cb.bl[a.id]||[]).map(byId).filter(Boolean);
    if(!isBlocked(G.cb,a)){if(a.pw==null)L.push({P,s:i,q:G.players[a.def],t:null,n:pow(i),cb:1})}
    else if(B.length)L.push({P,s:i,q:G.players[B[0].c],t:B[0],n:pow(i),cb:1});
    for(const b of B)L.push({P:G.players[b.c],s:b,q:P,t:i,n:pow(b),cb:1});
  }
  for(const x of G.stack)for(const f of x.fx||[]){
    const n=f.op==='K'&&f.a[1]?.[0]==='#'?num(f.a[1].slice(1),G.players[x.p],x):f.op==='L'&&f.a[2]==='d'?num(f.a[0],G.players[x.p],x):0;
    if(!(n>0))continue;
    const t=f.tg!=null&&byId(f.tg),q=f.tf!=null?G.players[f.tf]:t?G.players[t.c]:null;
    if(q)L.push({P:G.players[x.p],s:x.c,q,t:t||null,n,cb:0});
  }
  return L.filter(h=>h.n>0);
}
// what it is worth to p that k damage is dealt to a permanent or player
function hitWorth(p,d,k){
  if(d.lib)return(d===p?-1:1)*(k>=d.life?25:k*.4);
  const side=d.c===p.i?-1:1;
  return side*(!card(d).cr||has(d,'I')||k<tou(d)-(d.dmg||0)?.05*k:val(d));
}
// the worth of a rule {to,from,kind,n,dest} now
function redirectWorth(p,r,coming){
  let left=r.n==null||r.n==='1x'?Infinity:r.n,v=0,sum=0;
  for(const h of coming){
    if(left<=0||r.kind==='c'&&!h.cb||r.kind==='n'&&h.cb||r.n==='1x'&&sum)continue;
    if(!shieldPart(r.to.w,{...r.to,c:p.i},h.q,h.t,null))continue;
    if(r.from.w==='ub'?h.t||!h.cb:r.from.w!==''&&!shieldPart(r.from.w,{...r.from,c:p.i},null,null,h.s))continue;
    const to=redirectTo(r,h.P,h.s,h.t),k=Math.min(left,h.n);
    if(!to||to===(h.t||h.q))continue;
    left-=k;sum+=k;
    v+=hitWorth(p,to,k)-hitWorth(p,h.t||h.q,h.n)+(h.n>k?hitWorth(p,h.t||h.q,h.n-k):0);
  }
  return sum?v:-1;
}
// the best targets for an effect that redirects damage, [worth, first target, target]; first: the earlier part that only aims
function redirectPlan(p,f,it,first){
  const coming=comingDamage(),none=[-1];
  if(!coming.length)return none;
  const own=f.op==='rdt',[to,dest]=own?[f.a[0],f.a[4]||'S']:f.a[7].split('>'),fr=own?f.a[1]:f.a[5]||'',kind=own?f.a[2]||'':f.a[6]||'';
  const amt=own?f.a[3]||'':f.a[1],me=byId(it?.id)||it?.c;
  const hits=x=>coming.some(h=>h.t===x||h.q===x&&!h.t||h.s?.id===x.id);
  const fits=(g,hot)=>{
    const L=all().filter(i=>matches(i,g.a[0])&&(!g.a[2]||fit(i,(g.a[2]||'').replace(/(^|\.)ntg/,''),p))&&!prot(i,it)&&!(i.c!==p.i&&has(i,'X'))&&(!hot||hits(i)));
    const P=/[fp]/.test(g.a[0])?alive().filter(q=>mayAim(p,q,it)&&(!hot||hits(q))):[];
    return [...P,...L.sort((x,y)=>val(y)-val(x)).slice(0,16)];
  };
  const A=own?[null]:/1/.test(to)?fits(first||{a:['c','0','mine']},1):[null],B=own?[null]:fits(f,/Z/.test(to+fr));
  const sources=fr[0]==='?'?coming.map(h=>h.s):[null],part=(x,X)=>redirectPart(dynF(x,p,it),p,me,X);
  let best=none;
  for(const a of A)for(const b of B){
    if(a&&a===b)continue;
    const X={...(a&&{rd1:a.lib?{seat:a.i}:{id:a.id}}),...(b&&(b.lib?{tgl:'p',tp:b.i}:{tg:b}))},n=amt===''||amt==='*'?null:amt==='1x'?'1x':numAI(amt,p,it)||1;
    for(const s of sources){
      const T=part(to,X),F=s?{w:'id',id:s.id}:part(fr,X);
      const D=dest[0]==='?'?p.bf.filter(i=>fit(i,dest.slice(1),p)).map(i=>({w:'id',id:i.id,obj:i.objectId??0})):[part(dest,X)];
      if(T&&F)for(const d of D)if(d){const v=redirectWorth(p,{to:T,from:F,kind,n,dest:d},coming);if(v>best[0])best=[v,a,b]}
    }
  }
  return best;
}
function redirectAim(p,fs,it){
  const f=fs.find(f=>f.op==='pvn'&&f.a[7]),first=fs.find(f=>f.op==='pvn'&&f.a[1]==='0');
  if(!f)return;
  const [v,a,b]=redirectPlan(p,f,it,first),set=(g,x)=>{if(g&&x)if(x.lib)g.tf=x.i;else g.tg=x.id};
  if(v>0){set(first,a);set(f,b)}
}
// fxScore for the effects above
function replacingWorth(p,f,it){
  const a=f.a;
  if(f.op==='pvn'&&a[1]==='0')return 0;
  if(f.op==='pvn'||f.op==='rdt')return redirectPlan(p,f,it)[0];
  if(f.op==='tdt')return .3;
  if(f.op==='sdm'){
    if(a[0][0]==='='||a[1]!=='Y')return .2;
    const now=G.active===p.i&&G.step!=='postcombatMain'?p.bf.filter(i=>G.cb?G.cb.atks.some(x=>x.id===i.id):canAtk(i)).reduce((s,i)=>s+pow(i),0):0;
    return now?.3+now*.25:-1;
  }
  // the player's own next draw: nothing to gain without a plan; a draw of someone else is taken in their upkeep
  if(f.op==='ndr')return a[0]==='T'?G.active!==p.i&&G.step==='upkeep'?2.5:-1:a[0]==='Y'?-1:.5;
  return 0;
}
// How a spell was cast, and what it does differently because of it (requests 436 to 441)
// if~COND~A~B: the amount A if the condition holds, else B ("deals 2 damage. If …, it deals 4 damage instead")
function ifAmount(s,p,it){
  const [,c,a,b]=s.split('~');
  return num(cond(c,p,byId(it?.id)||it,it)?a:b,p,it);
}
// how many modes may be chosen: N:mx,HOW with k two if kicked, e all if kicked, c two with a commander, if~COND~N~M, else a number
function modeCount(how,p,src,it,all){
  if(how==='k')return it?.kick?2:1;
  if(how==='e')return it?.kick?all:1;
  if(how==='c')return hasCmd(p)?2:1;
  if(how?.startsWith('if~'))return ifAmount(how,p,{...it,id:src?.id??it?.id})||1;
  return +(how||1);
}

// ---- two different kickers: N:kk,COST1,d,COST2. Chosen as 1, 2 or 3 (both); the spell knows the number of times (kick) and which (km)
const twoKicks=kk=>kk?.a[1]==='d';
const kickTimes=(c,n)=>twoKicks(kickOf(c))?(n&1)+(n>>1&1):n;
const kickMana=(kk,n)=>{const two=twoKicks(kk),none=parseCost('0');return two?addCost(n&1?parseCost(kk.a[0]):none,n&2?parseCost(kk.a[2]):none):addCost(none,kickCost(kk).mana,n)};
// kicked, and not only an additional cost of another name (bargain, squad, offspring, entwine, teamwork, buyback …)
const BARGAIN='|&S!Artifact/Enchantment/token!1';
const isKicked=c=>{
  const k=kickOf(c);
  return !!k&&/^[md]?$/.test(k.a[1]||'')&&!k.a[0].startsWith(BARGAIN)&&!squadOf(c)&&!c.fx.some(f=>f.op==='mx'&&f.a[0]==='k'||f.op==='cp'&&f.a[0]==='S'&&f.a[5]==='1/1');
};

// The mana of the kicker paid n times next to an alternative cost (an additional cost is still paid, CR 118.9d), or null: kickers
// that cost something else than mana and additional costs of other names (squad, strive, replicate …) aren't supported there
function altKick(c,n){
  const kk=kickOf(c);
  if(!kk||!isKicked(c)||kickCost(kk).ex||!Number.isInteger(n)||n<1||n>(twoKicks(kk)?3:kk.a[1]==='m'?20:1))return null;
  const m=kickMana(kk,n);
  return m.x?null:m;
}

// ---- alternative costs that stay known: N:aw,COST,KIND with surge, prowl, free (freerunning), web, snk, paid. The condition is surge.
const KNOWNALT=/^(surge|prowl|free|web|snk|paid)$/;
// prw!Goblin/Rogue: a creature of one of these types (or cmd, a commander) dealt combat damage to a player under your control this turn
function prowled(p,types){
  return G.hits?.t===G.turns&&G.hits.L.some(h=>h.c===p.i&&types.split('/').some(t=>t==='cmd'?h.cmd:h.chg||(h.y||'').split(' ').includes(t)));
}
// one way to pay an alternative cost f, or null
function altPay(p,i,f,o={}){
  const [m,e]=f.a[0].split('|'),x=altExtras(p,i,f,e,o.ac);
  if(f.cnd&&!cond(f.cnd,p,i)||!x||!exOk(p,x,i.id))return null;
  // a computer player gives up a creature only for something better
  if(p.ai&&x.ret&&f.a[1]!=='snk'){const L=p.bf.filter(b=>b.id!==i.id&&fit(b,x.ret.flt,p)).map(val);if(Math.min(...L)>(card(i).cr?val(i):2))return null}
  const co=costOf(p,i,m||'0',f.a[1]==='fd');
  if(x.m)co.cost=addCost(co.cost,parseCost(x.m));
  const k=co.cost.x,most=k?Math.max(0,Math.min(maxX(p,card(i)),Math.floor((avail(p)-co.cost.g-co.cost.pips.length-co.extra)/k))):0;
  for(let n=k&&p.ai?most:0;n>=(k&&p.ai?1:0);n--){
    const pl=asDown(f,i,()=>varyPlan(p,x,o.ch,i.id,()=>planPay(p,co.cost,co.extra,n)));
    if(pl)return {pl,x:n,ex:x,...altX(f)};
  }
  return null;
}

// An alternative cost that asks for more mana than the card's own gives more in return: a computer player takes it when it can
function dearAlt(p,i,c,o){
  const own=c.c,size=k=>k.g+k.pips.length;
  for(const f of altOf(c,p,i)){
    if(!/^(surge|prowl|free|paid)$/.test(f.a[1]||''))continue;
    const k=parseCost(f.a[0].split('|')[0]||'0');
    if(!(k.x&&!own.x||size(k)>size(own)))continue;
    const r=altPay(p,i,f,{ch:o.ch});
    if(r&&(!k.x||r.x>2))return r;
  }
  return null;
}

// ---- sneak: N?snk:aw,COST|&R!ubk!1,snk. Only while blockers have been declared, for an unblocked attacker that returns to its owner's hand.
// A creature spell cast this way enters tapped and attacking what that attacker attacked.
const sneakTime=p=>!!G.cb?.blk&&G.cb.p===p.i&&G.step==='declareBlockers';
const sneakAlt=i=>i.k===HIDK?null:card(i).fx.find(f=>f.tr==='N'&&f.op==='aw'&&f.a[1]==='snk');
const sneakPay=(p,i)=>{const f=sneakAlt(i);return f&&sneakTime(p)&&!forbid(p,card(i),i)?withPay(i,()=>altPay(p,i,f)):null};
// the spell could not be cast now without it
const onlySneak=(p,i)=>!!sneakAlt(i)&&sneakTime(p)&&!card(i).inst&&!hasFlash(p,i);
function sneakIn(i,it){
  const w=it.snk;
  if(!w||!G.cb||!card(i).cr||G.players[w.def]?.dead||G.cb.atks.some(a=>a.id===i.id))return;
  i.tap=1;
  G.cb.atks.push({id:i.id,def:w.def,...(w.pw!=null&&byId(w.pw)&&{pw:w.pw})});
}
function aiSneak(p){
  for(let k=0;k<3&&sneakTime(p);k++){
    const L=G.cb.atks.map(a=>byId(a.id)).filter(i=>i?.c===p.i&&fit(i,'ubk',p)).sort((a,b)=>val(a)-val(b));
    if(!L.length)return;
    let b=null,bs=1;
    for(const h of [...p.hand,...p.cmd]){
      const pay=sneakPay(p,h);if(!pay)continue;
      const c=card(h),s=spellScore(p,h,pay.x)+(c.cr?(+c.p||0)*.4:0)-val(L[0])*.3-pow(L[0])*.4;
      if(s>bs){bs=s;b={h,pay}}
    }
    if(!b)return;
    log(p.i,`${p.name} returns ${card(L[0]).n} to hand and casts ${card(b.h).n} for its sneak cost.`,'q');
    cast(p,b.h,{pay:b.pay,x:b.pay.x,ch:{R:[L[0].id]}});
  }
}
// Counters that move, are taken away or are given again (requests 442 to 447)
// Every kind of counter on a permanent or in its last known state: [name, how many, the key it is stored under]. The card's own
// kind goes by its printed name, so that it is the same kind on another card.
function counterKinds(i){
  if(!i)return [];
  const L=[],own=card(i).qn||'charge',add=(name,n,key=name)=>{if(n>0)L.push([name,n,key])};
  add('p1',i.p1);add('m1',-(i.p1||0));add('loy',i.loy);add('lore',i.lo,'lo');add(own,i.qc,'qc');
  // the age counters of a cumulative upkeep are kept apart
  add('age',i.age,'age');
  add('slumber',i.sl);
  for(const k in i.ct||{})if(k!==own||!i.qc)add(k,i.ct[k]);
  return L;
}
const kindFits=(kind,[name,,key])=>!kind||kind===name||kind===key;
const counterMayLand=(i,name)=>!(name==='m1'&&noMinus(i));
function dropCounters(i,key,n){if(key==='age')i.age=Math.max(0,(i.age||0)-n);else take(i,key,n)}
// what one counter of a kind is worth to the controller of i
function kindWorth(i,name){
  const c=card(i);
  if(name==='p1')return c.cr?1:.05;
  if(name==='m1')return c.cr?-1:0;
  if(name==='stun')return -1.2;
  if(name==='finality')return -.3;
  if(name==='loy')return c.loy!=null?1:0;
  if(name==='shield')return 1.5;
  if(name.length===1)return c.cr?has(i,name)?.05:1:0;
  return c.qn===name?.6:.1;
}
const sideOf=(p,i)=>i.c===p.i?1:-1;
// what it is worth to p that a counter goes from x to y
const moveWorth=(p,x,y,name)=>sideOf(p,y)*kindWorth(y,name)-sideOf(p,x)*kindWorth(x,name)+(x.c===p.i&&y.c===p.i?(val(y)-val(x))*.01*kindWorth(y,name):0);
const numberWords=n=>Array.from({length:n+1},(_,j)=>String(j));

/* Moves counters from x to y and returns how many. HOW: a all, u any number, o one or more, e one of each kind that y doesn't
   have, else a number. The player who moves them chooses the kinds and the numbers. */
function moveCounters(p,x,y,kind,how,key,sn){
  if(!x||!y||x===y)return 0;
  let L=counterKinds(x).filter(k=>kindFits(kind,k)&&counterMayLand(y,k[0]));
  if(how==='e')L=L.filter(([name])=>!counterKinds(y).some(k=>k[0]===name)).map(([name,,k])=>[name,1,k]);
  const moves=[],of=(name,n)=>`${n}× ${ctN(name)}`;
  if(how==='a'||how==='e')moves.push(...L);
  else if(how==='u'||how==='o')for(const [name,n,k] of L){
    const last=how==='o'&&!moves.length&&L.at(-1)[0]===name?1:0,good=moveWorth(p,x,y,name)>0;
    const m=rulePick(p,['moveCounters',...key,x.id,y.id,name],`${sn}: how many ${ctN(name)} counters move from ${card(x).n} to ${card(y).n}?`,numberWords(n).slice(last),good||!p.ai?n-last:0)+last;
    if(m)moves.push([name,m,k]);
  }else{
    let n=Math.max(0,+how||0);
    L=L.map(k=>[...k]);
    for(let j=0;n>0&&L.some(k=>k[1]>0);j++){
      const C=L.filter(k=>k[1]>0),best=C.map((k,i)=>[moveWorth(p,x,y,k[0]),i]).sort((a,b)=>b[0]-a[0])[0][1];
      const k=C.length>1?C[rulePick(p,['moveKind',...key,x.id,y.id,j],`${sn}: which counter moves from ${card(x).n} to ${card(y).n}?`,C.map(k=>of(k[0],k[1])),best)]:C[0];
      const m=C.length>1?1:Math.min(n,k[1]);
      k[1]-=m;n-=m;
      const was=moves.find(z=>z[2]===k[2]);
      if(was)was[1]+=m;else moves.push([k[0],m,k[2]]);
    }
  }
  for(const [name,m,k] of moves){dropCounters(x,k,m);put(y,name,m,undefined,p.i)}
  if(moves.length)log(p.i,`${sn}: ${moves.map(([name,m])=>of(name,m)).join(', ')} from ${card(x).n} to ${card(y).n}.`);
  return moves.reduce((s,k)=>s+k[1],0);
}

/* mvc,FROM,TO,KIND,HOW,FILTER1,FILTER2,c (request 442): move counters. FROM: S this card, T a target that fits FILTER1, A any
   number of permanents that fit it. TO: S, T a target that fits FILTER2, J the permanent of the trigger, Z the earlier target.
   KIND empty: any kind. HOW as above. c: both targets have the same controller. With two targets the first gives. */
const moveTargets=f=>f.op==='mvc'?(f.a[0]==='T')+(f.a[1]==='T'):0;
const moveSide=(p,f,i,k)=>fit(i,f.a[4+k]||'Creature',p);
const moveFor=(f,id)=>id==null?f:{...f,a:f.a.map((x,k)=>(k===4||k===5)&&x?sourceFilter(x,id):x)};
const movePair=(p,f,x,y)=>!!x&&!!y&&x.id!==y.id&&moveSide(p,f,x,0)&&moveSide(p,f,y,1)&&(f.a[6]!=='c'||x.c===y.c);
const hasKind=(i,kind)=>counterKinds(i).some(k=>kindFits(kind,k));
// the two targets in the order they were chosen; turned round if only the other way is possible or moves anything
function moveOrder(p,f,[x,y]){
  const a=movePair(p,f,x,y),b=movePair(p,f,y,x);
  return a&&!(b&&!hasKind(x,f.a[2])&&hasKind(y,f.a[2]))?[x,y]:b?[y,x]:null;
}
const moveGain=(p,f,x,y)=>{
  const W=counterKinds(x).filter(k=>kindFits(f.a[2],k)&&counterMayLand(y,k[0])).map(([name,n])=>[moveWorth(p,x,y,name),n]),how=f.a[3]||'1';
  if(how==='a'||how==='e')return W.reduce((s,[w,n])=>s+w*(how==='e'?1:n),0);
  if(how==='u'||how==='o')return W.reduce((s,[w,n])=>s+Math.max(0,w*n),0);
  return W.length?Math.max(...W.map(([w,n])=>w*Math.min(n,+how||1))):0;
};
function moveAim(p,f0,it){
  const f=moveFor(f0,it?.id),self=it?.id!=null?byId(it.id):null,best={v:0,ids:[]};
  const free=i=>!prot(i,it)&&(i.c===p.i||!has(i,'X')),near=L=>L.sort((a,b)=>val(b)-val(a)).slice(0,20);
  const X=f.a[0]==='S'?[self]:near(all().filter(i=>(f.a[0]!=='T'||free(i))&&hasKind(i,f.a[2])&&moveSide(p,f,i,0)));
  const Y=f.a[1]==='S'?[self]:f.a[1]==='J'?[byId(it?.subj?.id)]:f.a[1]==='Z'?[byId(cxo(it).tg?.id)]:near(all().filter(i=>free(i)&&moveSide(p,f,i,1)));
  for(const x of X)for(const y of Y){
    if(!x||!y||x===y||f.a[6]==='c'&&x.c!==y.c)continue;
    const v=moveGain(p,f,x,y);
    if(v>best.v){best.v=v;best.ids=[...(f.a[0]==='T'?[x.id]:[]),...(f.a[1]==='T'?[y.id]:[])]}
  }
  return best;
}
function moveEffect(f0,p,t,src,X,it,sn){
  const f=moveFor(f0,src.id),[from,to,kind='',how='1']=f.a,key=[src.id,it.g],s=byId(src.id),self=s&&(src.objectId==null||s.objectId===src.objectId)?s:null;
  const n=/^[auoe]$/.test(how)?how:num(how,p,it)??0;
  let x=self,y=self;
  if(from==='T'&&to==='T'){
    if(f.tgs?.length!==2)return; // one of them is gone: nothing can move
    [x,y]=f.tgs.map(byId);
    if(!movePair(p,f,x,y)||[x,y].some(i=>i.c!==p.i&&has(i,'X')||prot(i,{...it,id:src.id,c:it?.c??src})))return;
  }else{
    if(from==='T')x=t&&moveSide(p,f,t,0)?t:null;
    if(to==='T')y=t&&moveSide(p,f,t,1)?t:null;
  }
  if(to==='J')y=byId(it?.subj?.id);
  if(to==='Z')y=byId(X.tg?.id);
  if(!y)return;
  if(from!=='A'){X.rmd=(X.rmd||0)+moveCounters(p,x,y,kind,n,key,sn);return}
  const L=all().filter(i=>i!==y&&moveSide(p,f,i,0)&&hasKind(i,kind));
  if(!L.length)return;
  let each=n;
  if(n==='u'){
    const good=L.filter(i=>counterKinds(i).some(k=>kindFits(kind,k)&&moveWorth(p,i,y,k[0])>0));
    const w=p.ai?2:rulePick(p,['moveAmong',...key],`${sn}: which counters move to ${card(y).n}?`,['All of them','None','Choose for each permanent'],0);
    if(w===1)return;
    each=w?'u':'a';
    if(p.ai)L.splice(0,L.length,...good);
  }
  for(const i of L)X.rmd=(X.rmd||0)+moveCounters(p,i,y,kind,each,key,sn);
}

/* rca,WHO,FILTER,KIND,HOW,MAX (request 443): remove counters. WHO: T a target that fits FILTER, Tf such a target or a target player, V permanents of "that player",
   To the same with an opponent, A every permanent that fits, S, Z, J, H the permanent this is attached to. KIND empty: every kind.
   HOW empty: all of them; b all but one; u any number, uN up to N, together. rmd is how many this effect removed. */
const counterPlayers=f=>['rca','eck'].includes(f.op)&&/^T[fo]$/.test(f.a[0]);
const counterTarget=(p,f,i)=>fit(i,f.a[1]||'Permanent',p);
function removeCounters(f,p,t,src,X,it,sn){
  const [who,flt='',kind='',how='']=f.a,self=byId(src.id),out=[];
  let gone=0;
  if(f.tf!=null&&counterPlayers(f)){
    const q=G.players[f.tf],m=q.pm||{};
    for(const k of Object.keys(m))if((!kind||k===kind)&&m[k]>0){gone+=m[k];m[k]=0}
    if(gone)log(p.i,`${sn}: ${vai(q)?q.name+' loses':'you lose'} ${gone} counter${gone>1?'s':''}.`);
    X.rmd=gone;return;
  }
  const L=who[0]==='T'?(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&counterTarget(p,f,i)):who==='A'||who==='V'?(who==='V'?eventPlayer(it)?.bf||[]:all()).filter(i=>!flt||fit(i,flt,p))
    :[who==='S'?self:who==='H'?byId((self||src).at):who==='J'?byId(it?.subj?.id):byId(X.tg?.id)];
  const num0=how==='u'?Infinity:how[0]==='u'?num(how.slice(1),p,it)??0:null;
  let left=num0;
  for(const i of L)if(i)for(const [name,n,k] of counterKinds(i)){
    if(!kindFits(kind,[name,n,k]))continue;
    let m=how==='b'?n-1:n;
    if(num0!=null){
      const most=Math.min(n,left),bad=sideOf(p,i)*kindWorth(i,name)<0||i.c===p.i&&name!=='p1'&&name!=='loy'&&kindWorth(i,name)<=.1;
      m=most>0?rulePick(p,['removeCounters',src.id,it.g,i.id,name],`${sn}: how many ${ctN(name)} counters do you remove from ${card(i).n}?`,numberWords(most),bad?most:0):0;
      left-=m;
    }
    if(m>0){dropCounters(i,k,m);gone+=m;out.push(`${m}× ${ctN(name)} from ${card(i).n}`)}
  }
  X.rmd=gone;
  if(out.length)log(p.i,`${sn} removes ${out.length>6?gone+' counters':out.join(', ')}.`);
}
// what it is worth to p to remove the counters of i, or to add one of each kind to it
const removeWorth=(p,i,kind)=>-sideOf(p,i)*counterKinds(i).filter(k=>kindFits(kind,k)).reduce((s,[name,n])=>s+n*kindWorth(i,name),0);
const againWorth=(p,i,either)=>counterKinds(i).reduce((s,[name])=>{const w=sideOf(p,i)*kindWorth(i,name);return s+(either?Math.abs(w):w)},0);
const PMW={poison:-2,rad:-1,energy:.5,experience:2};
const seatAgain=(p,q)=>Object.entries(q.pm||{}).reduce((s,[k,n])=>s+(n>0?(q===p?1:-1)*(PMW[k]??.3)*(k==='poison'&&n>=9?20:1):0),0);
const seatGone=(p,q)=>Object.entries(q.pm||{}).reduce((s,[k,n])=>s-(q===p?1:-1)*(PMW[k]??.3)*n,0);
function counterAim(p,f,it){
  const free=i=>!prot(i,it)&&(i.c===p.i||!has(i,'X')),w=i=>f.op==='rca'?removeWorth(p,i,f.a[2]):againWorth(p,i,f.a[2]==='r'),best={v:0,tg:-1};
  for(const i of all()){
    if(!i.p1&&!i.ct&&!i.qc&&!i.loy&&!i.lo&&!i.age&&!i.sl||!free(i)||!counterTarget(p,f,i))continue;
    const v=w(i);if(v>best.v){best.v=v;best.tg=i.id}
  }
  if(counterPlayers(f))for(const q of alive()){
    if(!mayAim(p,q,it)||f.a[0]==='To'&&q===p)continue;
    const v=f.op==='rca'?seatGone(p,q):seatAgain(p,q);if(v>best.v){best.v=v;delete best.tg;best.tf=q.i}
  }
  return best;
}

/* eck,WHO,FILTER,r (request 444): another counter of each kind that is there. WHO: T, Tf (or a target player), S, Z, J. r: put one
   there or remove one, for each kind. dbp,WHO: double each kind of counter those players have. */
function counterAgain(f,p,t,src,X,it,sn){
  if(f.tf!=null&&counterPlayers(f)){const q=G.players[f.tf];for(const [k,n] of Object.entries({...q.pm}))if(n>0)putP(q,k,1,p.i);return}
  const who=f.a[0],i=who[0]==='T'?t&&counterTarget(p,f,t)?t:null:who==='S'?byId(src.id):who==='J'?byId(it?.subj?.id):byId(X.tg?.id);
  if(!i)return;
  const done=[];
  for(const [name,,k] of counterKinds(i)){
    const off=f.a[2]==='r'&&rulePick(p,['counterAgain',src.id,it.g,i.id,name],`${sn}: ${ctN(name)} on ${card(i).n}`,['Put another one on it','Remove one from it'],sideOf(p,i)*kindWorth(i,name)<0?1:0);
    if(off)dropCounters(i,k,1);else put(i,name,1,undefined,p.i);
    done.push((off?'−1 ':'+1 ')+ctN(name));
  }
  if(done.length)log(p.i,`${sn}: ${card(i).n} ${done.join(', ')}.`);
}
function doubleSeat(p,q){for(const [k,n] of Object.entries({...q.pm}))if(n>0)putP(q,k,n,p.i)}

/* pcs,FROM,TO,FILTER,KIND (request 445): put the same counters on another permanent, as new ones. FROM: X the object of the trigger
   as it last was, S this card (as it is, or as it last was), K,… one of each kind among your permanents that fit FILTER. TO: T a
   target that fits FILTER, S, J the permanent of the trigger; with K: S or N one of the tokens this effect made, for each kind.
   KIND: only those; with K: p also offers a +1/+1 counter instead. */
function copyCounters(f,p,t,src,X,it,sn){
  const [from,to,flt='',kind='']=f.a,key=[src.id,it.g],self=byId(src.id);
  if(from==='K'){
    const kinds=new Set(p.bf.filter(i=>!flt||fit(i,flt,p)).flatMap(i=>counterKinds(i).map(k=>k[0]))),T=to==='N'?(X.made||[]).map(byId).filter(Boolean):[self].filter(Boolean);
    if(!T.length)return;
    for(const name of kinds){
      const i=T[T.length>1?rulePick(p,['whichToken',...key,name],`${sn}: which token gets the ${ctN(name)} counter?`,T.map((x,n)=>`${card(x).n} ${n+1}`),0):0];
      const w=kindWorth(i,name),c=kind==='p'?rulePick(p,['kindOrPlus',...key,name],`${sn}: ${ctN(name)} counter`,name==='p1'?['+1/+1 counter','No counter']:['+1/+1 counter','No counter',ctN(name)+' counter'],name!=='p1'&&w>1?2:0):2;
      if(c!==1)put(i,c?name:'p1',1,undefined,p.i);
    }
    return;
  }
  const x=from==='X'?it?.subj:self||src,y=to==='T'?t&&moveSide(p,{a:[,,,,flt]},t,0)?t:null:to==='S'?self:byId(it?.subj?.id);
  if(!x||!y)return;
  const L=(from==='X'?x.cl||[]:counterKinds(x)).filter(([k])=>!kind||k===kind);
  for(const [k,n] of L)put(y,k,n,undefined,p.i);
  if(L.length)log(p.i,`${sn}: ${card(y).n} gets ${L.map(([k,n])=>`${n}× ${ctN(k)}`).join(', ')}.`);
}
const giftWorth=(y,L)=>L.reduce((s,[k,n])=>s+n*kindWorth(y,k),0);
function recountAim(p,f,it){
  const src=byId(it?.id),L=(f.a[0]==='X'||!src?it?.subj?.cl||[]:counterKinds(src)).filter(([k])=>!f.a[3]||k===f.a[3]),best={v:0,tg:-1};
  for(const i of all())if((i.c===p.i||!has(i,'X'))&&!prot(i,it)&&fit(i,f.a[2]||'Creature',p)){
    const v=sideOf(p,i)*giftWorth(i,L)+(i.c===p.i?val(i)*.02:0);if(L.length&&v>best.v){best.v=v;best.tg=i.id}
  }
  return best;
}
// Amounts: kn.FILTER kinds of counters among your permanents, knS on this card, cts.FILTER counters on your permanents, ctn.FILTER
// on those of the target player; with :KIND only those (cts.Creature:p1). ctx:KIND on the object of the trigger as it last was
function counterAmount(s,p,it){
  if(s==='knS')return counterKinds(byId(it?.id)||it?.self).length;
  if(s[2]==='x')return(it?.subj?.cl||[]).find(k=>k[0]===s.slice(4))?.[1]||0;
  const [flt,kind]=s.slice(s.indexOf('.')+1).split(':'),q=s[2]==='n'?G.players[it?.tf??cxo(it).tp??p.i]:p;
  const L=q.bf.filter(i=>fit(i,flt,p));
  if(s[0]==='k')return new Set(L.flatMap(i=>counterKinds(i).map(k=>k[0]))).size;
  return L.reduce((n,i)=>n+counterKinds(i).reduce((m,k)=>m+(kindFits(kind,k)?k[1]:0),0),0);
}
const counterOpWorth=(p,f,it)=>{
  switch(f.op){
    case'mvc':return Math.min(6,moveAim(p,f,it).v);
    case'rca':case'eck':if(/^T/.test(f.a[0]))return Math.min(6,counterAim(p,f,it).v);return f.a[0]==='A'&&f.op==='rca'?Math.max(-6,Math.min(6,all().filter(i=>!f.a[1]||fit(i,f.a[1],p)).reduce((s,i)=>s+removeWorth(p,i,f.a[2]),0))):.5;
    case'dbp':return Math.min(6,seatAgain(p,p));
    case'pcs':return f.a[1]==='T'?Math.min(6,recountAim(p,f,it).v):1;
  }
  return 0;
};
// Triggers
const RNG=[[],['k:D,1,Y','k:Q,1,Y'],['k:D,1,Y','k:Q,1,Y'],['k:D,1,Y','k:Q,1,Y','h:L,3,O']];
// N:gt,FILTER,TRIGGER,o,SCOPE: other permanents have a triggered ability of their own ("Equipped creature has …", "All Slivers
// have …", "Commander creatures you own have …"). FILTER X: what the source is attached to. o: not the source itself.
// SCOPE: empty = what the source's controller controls, A = every player's, C = commander creatures its controller owns.
// The list of sources is kept until something enters or leaves or the next effect starts.
let GTS=null;
// quick test on the printed card; anything transformed, copied or renamed is looked at in full
const mayGrant=s=>s.f||s.vr||s.ck||s.copyFx||s.sl>0||s.t==null&&(s.k==null||!dbk(s.k)||dbk(s.k).gT);
function triggerGrantors(){
  const P=G.players;let c=GTS;
  if(c&&c.g===G&&c.an===G.an&&c.n.length===P.length){
    let k=P.length;
    while(k--){const b=P[k].bf;if(c.n[k]!==b.length||c.l[k]!==b[b.length-1]?.id)break}
    if(k<0)return c.L;
  }
  GTS={g:G,an:G.an,n:P.map(q=>q.bf.length),l:P.map(q=>q.bf.at(-1)?.id),L:all().filter(s=>mayGrant(s)&&card(s).gT)};
  return GTS.L;
}
// The triggers a permanent has from others, as rules. gtL: fixed as it leaves the battlefield (last known information).
function grantedTriggers(i){
  if(i.gtL)return i.gtL;
  const L=triggerGrantors();
  if(!L.length&&!G.enc||i.c==null||byId(i.id)!==i)return NOGT;
  const r=encodedRules(i);
  for(const s of L)for(const f of card(s).fx){
    if(f.tr!=='N'||f.op!=='gt')continue;
    const [F,rule,other,scope]=f.a,P=G.players[s.c];
    if(other&&s.id===i.id)continue;
    if(F==='X'?s.at!==i.id:F==='Q'?!inPair(s,i):scope==='C'?!(i.cmd&&i.o===s.c&&card(i).cr&&(!F||fit(i,F,P))):scope!=='A'&&s.c!==i.c||!fit(i,F,P))continue;
    if(f.cnd&&!cond(f.cnd,P,s)||!survivesLoss(i,'gt',s.layerStamp))continue;
    // "only once each turn" is counted for each source of the ability
    r.push(withGiver(sh2(rule),s).replace('o1!9','o1!g'+s.id));
  }
  return r;
}
const NOGT=[];
// every rule that can hold a trigger of this card: printed, until end of turn, granted
// the chosen creature of a passing effect (wtg in its filters)
const boundRules=i=>card(i).fx.map(f=>f.flt?.includes('wtg')?{...f,flt:f.flt.replace(/\bwtg\b/g,'obj:'+i.wt)}:f);
const trigRules=i=>{if(i.wt!=null)return boundRules(i);if(i.em1)return card(i).fx.filter(f=>/(^|[>&])emi(&|$)/.test(f.cnd||''));const g=grantedTriggers(i);return i.gx||g.length?[...card(i).fx,...(i.gx||[]).map(pfx),...g.map(pfx)]:card(i).fx};
const fl=(i,tr)=>{
  if(tr==='N')return i.gx?[...card(i).fx,...i.gx.map(pfx)].filter(f=>f.tr===tr):card(i).fx.filter(f=>f.tr===tr);
  const L=trigRules(i);
  return(i.ring&&(tr==='k'||tr==='h')?[...L,...RNG[Math.min(3,(G.players[i.c].ring||1)-1)].map(pfx)]:L).filter(f=>f.tr===tr);
};
// event for your own cards (evp) or with an affected card and filter (ev)
function lgiB(){for(const b of(G.bk2||[]).splice(0)){const w=where(b.id);if(w?.z==='ex'){const x=move(w.c,'bf',{c:w.c.o});if(x){x.kw='H';etb(x)}}}}
// the beginning of combat: bc on the active player's turn, bcO on every other player's
const countCombat=()=>{G.cbn={t:G.turns,n:(G.cbn?.t===G.turns?G.cbn.n:0)+1}}; // combat phases of this turn; a person's counts with the attack
function combatBegins(p){
  if(p.ai)countCombat();
  if(G.xcu>0){G.xcu--;for(const i of p.bf)if(card(i).cr)unt(i)}
  evp('bc',p);
  for(const q of alive())if(q!==p)evp('bcO',q,{xc:p.i});
}
// still a permanent, or an emblem, which never leaves
const onDuty=s=>G.players[s.c]?.em?.includes(s)||where(s.id)?.z===(s.em1?'cmd':'bf');
function evp(tr,p,it={}){if(tr==='bc'&&G.bk2?.length)lgiB();if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;for(const s of[...p.gy])if(card(s).gR)queue(p,s,fl(s,tr).filter(f=>f.op==='bre'||fromGY(f)),{...it});for(const s of withCmd(p))if(fl(s,tr).length&&onDuty(s)){if(tr==='gl'){if(s.gla===G.an)continue;const L=fl(s,tr).filter(f=>fit(it.gf,f.flt,p));if(L.length){s.gla=G.an;queue(p,s,L,{subj:it.subj})}continue}queue(p,s,fl(s,tr).filter(f=>f.op!=='bre'),{...it})}G.ed--}
function ev(tr,p,i,u,it={}){if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;for(const s of[...p.gy])if(card(s).gR)queue(p,s,fl(s,tr).filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,p)),{...it,subj:u});for(const s of withEm(p)){if(!onDuty(s))continue;queue(p,s,fl(s,tr).filter(f=>fit(i,f.flt,p)&&!(s.atp!=null&&s.atp!==i.c)),{...it,subj:u})}G.ed--}
// g: the person's choices for the cost
const payable=(p,f,src,g,n=0)=>{if(f.pay[0]==='^'&&!f.tgs)return reanL(p,f,{...src}).some(i=>i.id!==src.id)&&exOk(p,extras(f.pay.split('|')[1]),src.id)?{first:1}:null;const x=extras(f.pay.split('|')[1]),pl=varyPlan(p,x,g,src.id,()=>planPay(p,payCost(p,f,n)));if(!pl||!exOk(p,x,src.id)||x.fl.includes('x'))return null;return{pl,ex:x}};
function aiSac(p,s,self){if(s.pair)return sacPair(p,s)||[];return sacPool(p,s,self).sort((a,b)=>val(a)-val(b)).slice(0,s.n)}
const isAb=f=>/^[aqgGL]/.test(f.tr),onStk=f=>!/^[SNo]/.test(f.tr)&&!['M','cln','ben','mlm'].includes(f.op)&&!(f.op==='ckw'&&f.a[2]==='e');
function resolvingCondition(f){
  return f.tr==='S'&&f.cnd&&f.cnd[0]!=='>'?{...f,cnd:'>'+f.cnd}:f;
}
// effects that always wait on the stack, for a person too (compare trOnStk in ui-flow.js)
const lateOk=f=>onStk(f)&&!f.m&&f.pay?.[0]!=='^'&&!['?','at','dg','pk','eva','brw','kpa','dar','v','w','nec','wld','wmf','mo'].includes(f.op);
const DEFP=/(^|[./])defp(?=$|[./])/g;
// Request 213: "If CAUSE causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time".
// N:xtr,CAUSE,CAUSING,SOURCE,FLAGS: CAUSE k attacking, d dying, e entering, h combat damage to a player, c casting or copying a spell,
// g gaining life, w drawing, t becoming a target, empty for any; CAUSING types of the object that does it; SOURCE a filter for the permanent with the
// ability (@a: ~ or what is attached to it, @x: the permanent ~ is attached to, @t: the chosen type); FLAGS m that object is yours, o another source than ~.
const CAUSES={
  k:/^(?:k|k2|kE|kOw?|kYw?|kW|kp|kpW|kpYw?|kpOw?|kqO|kA|ka[OPC]?|xk)$/,
  d:/^(?:d[SYAO]|xd|dbd|lv|lb|xlv)$/,
  e:/^(?:e|n|nA|m|mq)$/,
  h:/^(?:h|H|Hc|HO|xh|xhp|hpE|dpS)$/,
  c:/^(?:[cC]A?2?|mg|hr)$/,
  g:/^lg$/,
  w:/^(?:wd|w[23]|wO2?)$/,
  t:/^(?:zsa?|zia?|zo)$/,
};
// N:nbt,CAUSES,CAUSING,WHO: such objects entering (e) or dying (d) don't cause abilities to trigger; WHO O: only not those of permanents of its opponents
// Leaves-the-battlefield triggers look back (CR 603.10a): what died in the same event, the dying creature itself included, still counts.
let DYING=null;
const lateRules=(cause,key)=>cause!=='d'||!LBK&&!DYING?[]:[...(LBK?.rules||[]),...(DYING?[DYING]:[])].filter(s=>card(s)[key]&&where(s.id)?.z!=='bf');
// riot is a choice as the creature enters, not a triggered ability
const riot=(src,f0)=>f0.op==='ckw'&&f0.a[2]==='e'||f0.tr==='e'&&f0.m===1&&(f0.op==='P'||f0.op==='b')&&(L=>L.some(f=>f.op==='P'&&f.a[1]==='S')&&L.some(f=>f.op==='b'&&f.a[2]==='H'))(card(src).fx.filter(f=>f.tr==='e'&&f.m===1));
function triggerSilenced(p,src,f0,it){
  const cause='ed'.split('').find(k=>CAUSES[k].test(f0.tr));
  if(!cause||!onStk(f0)||riot(src,f0))return false;
  const u=f0.tr==='e'?it.subj??info(src):it.subj;
  const late=lateRules(cause,'nbt');
  return alive().some(q=>[...q.bf,...late.filter(s=>s.c===q.i)].some(s=>card(s).nbt&&card(s).fx.some(f=>{
    if(f.op!=='nbt'||!f.a[0].includes(cause)||f.a[2]==='O'&&q===p)return false;
    if(cause==='d'&&/^l|^xl/.test(f0.tr)&&!isTok(src)&&where(u?.id)?.z!=='gy')return false;
    return!f.a[1]||f.a[1].split('/').some(k=>(u?.t||'').split(' ').includes(k));
  })));
}
function extraTriggers(p,src,f0,it){
  if(f0.tr==='N'||f0.tr==='S'||f0.tr==='cs'||f0.tr==='ctr'||/^[aLqoyg]/.test(f0.tr)||!onStk(f0))return 0;
  if(riot(src,f0)||where(src.id)?.z==='gy'&&fromGY(f0))return 0; // not an ability of a permanent
  if(/(^|&)o1(?!!f)(?=!|&|$)/.test(f0.cnd||''))return 0; // "triggers only once each turn" stays once
  let n=0;
  const late=lateRules(CAUSES.d.test(f0.tr)?'d':'','xtr').filter(s=>s.c===p.i).flatMap(s=>card(s).fx.filter(f=>f.op==='xtr'&&(!f.cnd||cond(f.cnd,p,s))).map(f=>({s,f})));
  for(const {s,f} of [...stat(p,'xtr'),...late]){
    const [cause='',kinds='',own='',flags='']=f.a,u=cause==='k'&&f0.tr==='k'||f0.tr==='e'?it.subj??info(src):it.subj;
    if(cause&&!CAUSES[cause].test(f0.tr))continue;
    if(cause==='h'&&/^(?:dpS|xhp)$/.test(f0.tr)&&!/Damage$/.test(G.step||''))continue;
    if(cause==='d'&&(!u?.t?.includes('Creature')||!isTok(src)&&/^l|^xl/.test(f0.tr)&&where(u.id)?.z!=='gy'))continue;
    if(cause==='k'&&flags.includes('m')&&G.active!==p.i)continue;
    if(cause!=='k'&&flags.includes('m')&&(u?.c??p.i)!==p.i)continue;
    if(kinds&&!kinds.split('/').some(k=>(u?.t||'').split(' ').includes(k)))continue;
    if(flags.includes('o')&&src.id===s.id)continue;
    if(own==='@a'?src.id!==s.id&&src.at!==s.id:own==='@x'?s.at!==src.id:own==='@t'?!fit(src,'@',p):own&&!fit(src,own,p))continue;
    n++;
  }
  return n;
}
function queue(p,src,fs,it={}){
  if(fs[0]?.op==='rso'&&it.ctr==null)fs=[spellOrPermanent(p,src,fs[0],it={...it,g:it.g??G.nid++}),...fs.slice(1)];
  if(fs.some(f=>f.cnd))fs=fs.map(f=>{
    if(it.activated&&f.cnd&&isAb(f))return {...f,cnd:f.cnd.split('&').filter(x=>x!=='srs'&&x!=='beforeAttack').join('&')};
    return resolvingCondition(f);
  });
  if(it.sac?.qc===0)fs=fs.filter(f=>!(f.op==='K'&&f.a[2]==='qc'));
  // A linked life gain needs a legal target even if the trigger has a subject.
  if(fs.length===2&&fs[0].tr==='e'&&['t','J','h','K'].includes(fs[0].op)&&
      fs[1].op==='H'&&['tp','tt','tm'].includes(fs[1].a[0]))
    fs=[fs[0],{...fs[1],a:['T'+fs[1].a[0].slice(1),...fs[1].a.slice(1)],needsTarget:true}];
  if(fs.some(f=>f.a?.some(x=>typeof x==='string'&&/(^|[./])oth($|[./])/.test(x))))
    fs=fs.map(f=>({...f,a:f.a?.map(x=>typeof x==='string'?sourceFilter(x,src.id):x)}));
  // defp in a filter: only what the attacked, damaged or active player of this trigger controls
  if(fs.some(f=>f.a?.some(x=>typeof x==='string'&&x.search(DEFP)>=0))){
    const seat=it.def??it.xc??G.active;
    fs=fs.map(f=>({...f,a:f.a?.map(x=>typeof x==='string'?x.replace(DEFP,(_,sep)=>sep+'ctl'+seat):x)}));
  }
  if(fs.some(f=>f.op==='U'&&f.a[2]==='namedSelf'))
    fs=fs.map(f=>f.op==='U'&&f.a[2]==='namedSelf'?{...f,a:f.a.map((x,j)=>j===2?'name:'+encodeURIComponent(card(src).n).replaceAll('.','%2E'):x)}:f);
  // an additional time (request 213): the conditions have been checked for the first one
  const repeated=it.repeated;if(repeated){it={...it};delete it.repeated}
  if(!repeated&&fs.some(f=>f.cnd)){const C={};fs=fs.filter(f=>!f.cnd||f.cnd[0]==='>'||(C[f.cnd]??=cond(f.cnd,p,src,it)))}
  if(!fs.length||p.dead)return;
  if(src?.once&&!it.db){ // only the first time: all its parts for the same event
    const e=it.sid??it.subj?.id??-1;
    if(src.did==null){src.did=e;p.em=(p.em||[]).filter(x=>x.id!==src.id)}
    else if(src.did!==e)return;
  }
  if(/^[demnlx]/.test(fs[0].tr)&&triggerSilenced(p,src,fs[0],it))return;
  if(src?.spent&&it.paid==null&&fs.some(f=>f.a?.some(x=>typeof x==='string'&&x.includes('manaIt'))))it={...it,paid:paidMana(src.spent)}; // the source may be gone on resolution
  // A rule that works from the graveyard ("if ~ is in your graveyard, you may pay …") is checked again on
  // resolution, and only then is its cost offered (CR 603.4). See lateGate.
  if(fs.some(fromGY)&&fs.every(lateOk))
    fs=fs.map(f=>fromGY(f)?{...f,cnd:null,again:f.cnd.replace(/^>/,''),pay:null,...(f.pay&&{price:f.pay})}:f);
  // double triggers (Harmonic Prodigy, Wayta)
  if(!it.db&&!riot(src,fs[0])&&fs[0].tr!=='S'&&!/^[aLqoy]/.test(fs[0].tr)&&!/(^|&)o1(?!!f)(?=!|&|$)/.test(fs[0].cnd||''))for(const{s,f}of stat(p,'db'))if((!f.a[0]||fit(src,f.a[0],p)&&s.id!==src.id)&&(!f.a[1]||f.a[1]===fs[0].tr)&&(!f.a[2]||f.a[2].split('/').some(x=>(it.subj?.t||'').includes(x))))queue(p,src,fs,{...it,db:1,g:null});
  if(!it.db&&(p.bf.some(s=>card(s).xtr)||DYING||LBK?.rules))for(let n=extraTriggers(p,src,fs[0],it);n>0;n--)queue(p,src,fs,{...it,db:1,repeated:1,g:null});
  it={...it,g:it.g??G.nid++,sourceName:card(src).n};
  // "Counter that spell" on a cast trigger names no target, and its open clauses are handled by hand.
  if(/^[cC]/.test(fs[0].tr)&&it.sid!=null&&it.ctr==null&&!card(src).un&&fs.some(f=>f.op==='C'||f.op==='tx'&&f.a.includes('C')))it.ctr=it.sid; // "counter that spell"
  if(fs[0].tr!=='S'&&fs[0].op==='C'&&!fs[0].m&&it.ctr==null&&!(/^[cC]/.test(fs[0].tr)&&card(src).un)){
    const targets=G.stack.filter(s=>ctrOk(fs[0],s)).reverse();
    if(!targets.length)return;
    const k=rulePick(p,['counterTrigger',src.id,targets.map(s=>s.id)],'Choose a spell for '+card(src).n,
      targets.map(s=>card(s.c).n+' #'+s.id),Math.max(0,targets.findIndex(s=>s.p!==p.i)),null,
      targets.map(s=>({...cardChoice(s.c),stackId:s.id})));
    it.ctr=targets[k].id;
  }
  if(fs[0].tr!=='S'&&!isAb(fs[0])&&gyShort(p,src,fs[0],{...it,id:src.id}))return;
  if(fs[0].op==='divide'&&fs[0].tr!=='S'){
    const shares=divideDamage(p,src,fs[0],it.x,it);
    if(!shares.length)return;
    const entry={id:G.nid++,trig:1,ab:isAb(fs[0])?1:0,p:p.i,c:{...src},it,
      divided:true,fx:shares,shareCount:shares.length,after:fs.slice(1)};
    // "You may pay. If you do, … divided": targets are chosen now, the cost is offered on resolution.
    if(fs[0].pay)entry.price=fs[0].pay;
    G.stack.push(markAbility(entry));
    for(const f of shares)if(f.tg!=null){
      zielA(p,byId(f.tg));
      if(!wardPay(p,f.tg))entry.wardFailed=true;
    }
    if(!aimPlayers(p,shares))entry.wardFailed=true;
    return;
  }
  if(!p.ai){const gs={};let mo=null;for(const f of fs){const g=f.pay?(gs[f.pay]??=G.nid++):0;
      if('DOLHP'.includes(f.op)&&/^(n|a|g|sp|st|dn|o2|eau|lg|c1|cs|c:|tc|pe)/.test(f.a[0])&&!f.pay&&f.m!==1&&!fs.slice(0,fs.indexOf(f)).some(g=>['P','ct','J','O','I','E','U'].includes(g.op))&&num(f.a[0],p,{...it,id:src.id})===0)continue;
      if(f.m===1){if(!mo){const x=card(src).fx.find(f=>f.op==='mx')?.a[0];mo={id:G.nid++,s:src.id,n:card(src).n,src:{...src},f:{tr:f.tr,op:'mo',a:[String(modeCount(x,p,src,it,card(src).fx.filter(g=>g.m===1).length)),card(src).fx.find(f=>f.op==='mx')?.a[1]].filter(Boolean),pay:f.pay,cnd:f.cnd},it:{...it},x:it.x,ctl:it.ctl,g,opts:[]};const pw=card(src).fx.find(f=>f.op==='pw');if(pw)mo.pw=pw.a.map(Number);p.tr.push(mo)}const mu=card(src).fx.some(f=>f.op==='mxu')&&byId(src.id);if(mu&&modesUsed(mu).includes(modeKey(f))){mo.skip=1;continue}mo.skip=0;mo.opts.push([{...f,m:0,pay:null}]);continue}
      if(f.m===2&&mo){if(mo.skip)continue;mo.opts.at(-1).push({...f,m:0,pay:null});continue}
      const o=p.tr.find(t=>t.s===src.id&&t.f.tr===f.tr&&t.f.op===f.op&&t.f.a.join()===f.a.join()&&!f.pay&&!f.cnd&&fs.length===1&&JSON.stringify(t.it.subj?.p)===JSON.stringify(it.subj?.p)&&t.it.amt===it.amt&&t.it.xc===it.xc);
      if(o&&'OLHDPIb'.includes(f.op)&&f.a[0]!=='@'&&!needT2(f)){o.k=(o.k||1)+1;continue}
      p.tr.push({id:G.nid++,s:src.id,n:card(src).n,src:{...src},f:{...f},it:{...it},x:it.x,ctl:it.ctl,g})}return}
  if(fs[0].pay){/* an optional loop (two copies of Omarthis): the computer declines once the chain no longer shrinks */const F=fs.filter(f=>f.pay===fs[0].pay),q=G.chainSteps>60?null:payAI(p,src,F,it);if(q){if(q.sac)it.sac=q.sac;Object.assign(cxo(it),{did:1,dc:q.dc});for(const f of F)if(F[0].tgs)f.tgs=F[0].tgs}else{fs=fs.filter(f=>f.pay!==F[0].pay);if(!fs.length)return}fs=fs.map(f=>f.pay===F[0].pay?{...f,pay:null}:f)}
  const c0={...src,...it,id:src.id},tf=aim(p,fs,c0);if(G.fix?.id===src.id){const f=tf.find(f=>'KS'.includes(f.op));if(f){f.tg=G.fix.tg;f.tf=G.fix.tf;if(f.tgs)f.tgs=null}}for(const f of tf){if(f.tg!=null&&!wardPay(p,f.tg))f.tg=f.tgs=null;for(const id of f.tgs||(f.tg!=null?[f.tg]:[]))if(typeof id==='number')zielA(p,byId(id))}
  if(!tf.length)return;
  if(tf[1]?.needsTarget&&tf[0].tg==null)return;
  const warded=!aimPlayers(p,tf);
  // triggered and activated abilities go on the stack (spell effects, statics and mana abilities don't), so players can respond
  if(onStk(tf[0])||tf.some(f=>hits0(f,{p:p.i,it})))G.stack.push(markAbility({id:G.nid++,p:p.i,c:{...src},trig:1,ab:isAb(tf[0])?1:0,fx:tf,ai:0,it,...(warded&&{wardFailed:true})}));
  else if(!warded)runFx(p,src,tf,{...it,id:src.id})
}
const needT2=f=>f.a.includes('T')||f.op==='cp'&&/^[AT]?$/.test(f.a[0]||'');
const trigs=fl;
function recordEntry(p,i){
  if(!p.etl||p.etl.t!==G.turns)p.etl={t:G.turns,L:[]};
  const {id,k,t,tk,t2,cu,f,c,o,vr}=i;
  p.etl.L.push({id,k,t,tk,t2,cu,f,c,o,vr});
}
function arrive(i){ // other cards react to something entering
  if(i.pe){const n=i.pe;delete i.pe;ctEv(i,n)}
  const p=G.players[i.c],u={...info(i),...(i.wasCast&&{cast:1}),enb:i.enb=G.ev};if(card(i).land)p.le=(p.le||0)+1;
  for(const s of withCmd(p))if(s.id!==i.id)queue(p,s,fl(s,'n').filter(f=>fit(i,f.flt,p)),{subj:u});
  for(const s of all())if(s.id!==i.id)queue(G.players[s.c],s,fl(s,'nA').filter(f=>fit(i,f.flt,G.players[s.c])),{subj:u});
  for(const s of[...p.gy])if(card(s).gR)queue(p,s,fl(s,'n').filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,p)),{subj:u}); // "return ~ from your graveyard" triggers work from the graveyard
  for(const q of alive())for(const s of[...q.gy])if(card(s).gR)queue(q,s,fl(s,'nA').filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,q)),{subj:u});
  for(const q of foes(p)){ev('m',q,i,u);ev(G.plg?'mp':'mq',q,i,u)}
}
// prompt if part of your card doesn't run automatically and there is no stop of its own for it
function hint(p,i,c){if(!p.ai&&c.un&&!i.tk&&!c.fx.some(f=>f.op==='?'))p.tr.push({id:G.nid++,s:i.id,n:c.n,src:{...i},f:{tr:'S',op:'?',a:[]},it:{}})}
// devour N: as it enters, sacrifice any number of other creatures; it gets N +1/+1 counters for each
function devour(p,i,n,F){const L=p.bf.filter(x=>x.id!==i.id&&(F?fit(x,F,p):card(x).cr));if(!L.length)return;
  if(!p.ai){G.prompts.unshift({t:'sac',ts:F?'acdelp':'c',flt:F||'',n:L.length,any:1,dv:i.id,dvn:n,no:i.id,h:p.i,s:`${card(i).n}: devour ${n}, sacrifice any number of other creatures`});return}
  const S=L.filter(x=>!x.cmd&&!card(x).t.includes('Legendary')&&(F&&F!=='Creature'?isTok(x):isTok(x)?pow(x)+tou(x)<=2*n+1:pow(x)+tou(x)<2*n&&val(x)<2));devoured(p,i,n,S.map(x=>x.id))}
function devoured(p,i,n,ids){let k=0;for(const id of ids){const x=byId(id);if(!x||x.id===i.id||x.c!==p.i)continue;sacr(x);k++}const j=byId(i.id);if(j)j.dvk=k;if(k&&j){put(j,'p1',k*n);log(p.i,`${card(j).n} devours ${k} creature${k>1?'s':''} and gets ${k*n} +1/+1 counter${k*n>1?'s':''}.`,'q')}}
// "as this enters, choose": a color, a card name, one of two words, a player. A Clone does it as the card it becomes (cln).
function entryChoices(p,i,c){
  const colorChoice=c.fx.find(f=>f.tr==='N'&&f.op==='chooseColor');
  if(colorChoice&&!i.chosenColor){
    // N:chooseColor,R: "choose a color other than red". For mana a computer looks at its own deck, otherwise at the opponents.
    const colors=Object.keys(PCN).filter(k=>k!==colorChoice.a[0]);
    const threat=p.ai&&pcAI(p),preferred=!p.ai?PCN[colors[0]]:
      c.fx.some(f=>f.op==='chosenMana'||f.op==='xm')||threat===PCN[colorChoice.a[0]]?PCN[ownColor(p,colors)]:homeColor(c)?PCN[mostlyPlayed(p,i,c,colors)]:threat;
    const pick=rulePick(p,['chooseColor',i.id,i.objectId],c.n+' — choose a color',
      colors.map(k=>PCN[k]),colors.findIndex(k=>PCN[k]===preferred));
    i.chosenColor=colors[pick];
    PGc=GAc=null; // what its rules give to others depends on the color
  }
  chooseEntryName(p,i,c);
  // N:anchor,Khans,Dragons: "as it enters, choose Khans or Dragons"; the abilities ask with the condition chs!WORD
  const anchor=c.fx.find(f=>f.tr==='N'&&f.op==='anchor');
  if(anchor&&i.anchor==null){
    // among card types a computer player takes the one it has the most of
    const have=t=>[...p.lib,...p.hand].filter(x=>isT(card(x),t)).length,types=p.ai&&anchor.a.every(t=>nonCreatureTypes.has(t)||/^(Creature|Instant|Sorcery)$/.test(t));
    const best=types?anchor.a.map(have).reduce((b,n,j,L)=>n>L[b]?j:b,0):0;
    i.anchor=anchor.a[rulePick(p,['anchor',i.id,i.objectId],c.n+' — choose one',anchor.a,best)];
    log(p.i,`${c.n}: ${vai(p)?p.name+' chooses':'you choose'} ${i.anchor}.`);
  }
  choosePlayer(p,i,c);
  for(const f of c.fx)if(f.tr==='N'&&f.op==='tdn')turnsDown(f,p,i); // "as it enters, turn all other … face down" (Ixidron)
}
function etb(i,it={}){
  i.layerStamp=nextLayerStamp();
  if(globalRules.has(i.k))refreshLayers();
  if(G.tty||card0(i)?.tty)syncWear();
  if(dnB(i)){if(!G.dn)dnSet('day');else i.f=G.dn==='night'?1:0}else if(!G.dn&&card(i).fx.some(f=>f.tr==='N'&&f.op==='mkd'))dnSet('day');
  if(i.vr==='bw'&&!all().some(x=>x.id!==i.id&&card(x).cr))delete i.vr; // bestow without a creature to enchant: it enters as a creature
  const p=G.players[i.c],c=card(i);if(!where(i.id))return;
  entryChoices(p,i,c);
  if(c.mode==='Pre'&&c.fx.some(f=>f.tr==='N'&&f.op==='prepared'))preparePermanent(i);
  it={...it,g:null};
  recordEntry(p,i);
  if(!p.ai&&c.fx.some(f=>f.tr==='N'&&f.op==='cct'))G.prompts.unshift({t:'cty',h:p.i,s:c.n}); // "as it enters, choose a creature type": the player's chosen type (@)
  {const f=c.fx.find(f=>f.tr==='N'&&f.op==='dvr');if(f&&!i.dvd){i.dvd=1;devour(p,i,+f.a[0]||1,f.a[1])}}
  if(c.aura&&c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')));else if(c.aura&&!p.ai&&!it.host)p.tr.push({id:G.nid++,s:i.id,n:c.n,src:{...i},f:auraTarget(c),it:{}});
  const worn=c.aura&&(p.ai||it.host)&&!c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')),host=worn?it.host||auraHost(p,i):null;
  // an Aura enters attached: conditions of its own trigger about the enchanted permanent (hst, att) look at the host it gets right after this.
  // A person picks the host as the first thing after this, so there the condition waits until the ability resolves.
  const later=c.aura&&!worn&&!p.ai,hostCnd=f=>f.cnd&&/^\^?(?:hst|att)\b/.test(f.cnd);
  const seen=host&&c.fx.some(f=>f.tr==='e'&&hostCnd(f))?{...i,at:host.id}:i;
  queue(p,seen,fl(i,'e').filter(f=>it.kick||f.op!=='cp'||f.a[0]!=='S'||f.a[1]!=='kk').map(f=>later&&hostCnd(f)?{...f,cnd:'>'+f.cnd}:f),{...it,subj:info(i)});
  if(it.em)queue(p,i,p.bf.flatMap(s=>fl(s,'ne')),it);if(c.t.includes('Room'))queue(p,i,fl(i,'ul'),it);
  if(worn)attach(i,host);
  if(lastChapter(c))put(i,'lo',1);
  hint(p,i,c);arrive(i);sba();
}
// CR 714.2: every chapter whose number the lore counters reach or pass triggers, whatever put them there
function chapters(i,was){
  const p=G.players[i.c],c=card(i);
  for(let k=was+1;k<=i.lo&&k<=lastChapter(c);k++){log(p.i,`${c.n}: chapter ${k}.`,'q');queue(p,i,fl(i,'C'+k))}
}
// CR 714.4: a Saga is sacrificed once it has its final number of lore counters, but not while one of its
// chapter abilities waits, is on the stack or still asks for choices
function finishedSagas(){
  const ofChapter=t=>/^C\d/.test(t?.f?.tr||'');
  return all().filter(i=>{
    if(!i.lo)return false;
    const end=lastChapter(card(i));
    if(!end||i.lo<end)return false;
    return !G.prompts.some(t=>t.t!=='block')&&
      !G.players.some(q=>q.tr.some(t=>t.s===i.id&&ofChapter(t)))&&
      !G.stack.some(s=>s.trig&&s.c.id===i.id&&((s.fx||[]).some(f=>ofChapter({f}))||(s.rest||[]).some(ofChapter)));
  });
}
// what an Aura can be put on, as the effect a person chooses for
const auraTarget=c=>{const k=enchants(c);return{tr:'e',op:'at',a:[k?.a[0]==='L'||k?.a[0]==='l'?'l':k?.a[0]==='P'?'P':'','',k?.a[4]||'',k?.a[5]||'']}};
function hostile(c){const k=c.fx.find(f=>f.op==='K'&&f.tr==='N');return k?.a[0]==='-'||c.fx.some(f=>f.op==='cta'||f.op==='lza')||c.fx.some(f=>f.op==='A'&&(/^-/.test(f.a[0])||/[ab]/.test(f.a[3]||'')||f.a[2]?.includes('e')))||c.fx.some(f=>/^x(?:[ukz]|dr)/.test(f.tr)&&f.op==='L'||/^xh[ac]$/.test(f.tr)&&(f.op==='sj'||f.op==='L'&&f.a[1]==='X'))}
// the best host for a computer player's Aura, only among the permanents it may enchant
// aimed: for an Aura spell, which targets its host (an Aura put onto the battlefield doesn't, so shroud is no obstacle)
function auraHost(p,i,aimed){
  const c=card(i),kind=enchants(c)?.a[0],flt=enchants(c)?.a[4],has1=op=>c.fx.some(f=>f.op===op);
  if(kind==='P')return{pl:top(p).i};
  const legal=x=>(x.c===p.i||!has(x,'X'))&&!(aimed&&has(x,'9'))&&!repels(x,i)&&mayEnchant(p,i,x),best=(a,b)=>val(b)-val(a);
  const foesBf=()=>foes(p).flatMap(q=>q.bf).filter(legal),own=()=>p.bf.filter(x=>x.id!==i.id&&legal(x));
  if(kind==='l'||kind==='L'){
    const land=x=>card(x).land,basic=x=>card(x).t.includes('Basic')?0:1,forest=x=>card(x).t.includes('Forest')?1:0;
    if(kind==='l'&&has1('isw'))return foesBf().filter(land).sort((a,b)=>basic(b)-basic(a)||best(a,b))[0];
    if(kind==='l'&&has1('cta'))return foesBf().filter(land).sort(best)[0];
    if(kind==='L')return foesBf().filter(land)[0];
    return own().filter(land).sort((a,b)=>atts(a).length-atts(b).length||forest(b)-forest(a))[0];
  }
  const side=enchants(c)?.a[5],fits=x=>flt||card(x).cr;
  if(side==='O'||hostile(c)&&side!=='Y'){
    const D=c.fx.find(f=>f.op==='A'),dq=D&&/^-\d/.test(D.a[1])?-D.a[1]:0,worth=x=>val(x)+(dq&&card(x).cr&&tou(x)<=dq?2:0);
    return foesBf().filter(x=>fits(x)&&!locked(x,'a')).sort((a,b)=>worth(b)-worth(a))[0];
  }
  // a creature first, if the Aura can also go on something else
  return own().filter(fits).sort((a,b)=>(card(b).cr?1:0)-(card(a).cr?1:0)||best(a,b))[0];
}
// nes,WHO,ACT[,HOW]: something happens to one object at the beginning of the next end step.
// WHO: S this card, Z the earlier target, N what an earlier part created or put onto the battlefield, J the trigger's subject or the permanent sacrificed as a cost.
// ACT: s sacrifice (S: whoever controls it), d destroy, x exile, h to its owner's hand, b back to the battlefield (B under your control).
// HOW for b and B: t tapped, f transformed, c with a +1/+1 counter. Only this object counts, not the card after a zone change (CR 603.7c).
function planEndStep(p,src,[who,act,how=''],it,X){
  const id=who==='S'?src.id:who==='Z'?X.tg?.id:who==='N'?X.tok:it.subj?.id??it.sac?.id??src.id,w=id!=null&&where(id);
  if(!w)return;
  // The object the effect means: still the same permanent, the card that went to the graveyard, or what the effect itself exiled.
  // Anything else has already moved on, for example a commander that went to the command zone.
  const from=who==='S'?src:who==='J'?it.subj:null;
  // a card whose ability works in the graveyard returns itself later (Prized Amalgam)
  const own=who==='S'&&w.z==='gy'&&/^b$/i.test(act)&&(src.objectId??0)===(w.c.objectId??0);
  if(w.z==='bf'?from&&(from.objectId??0)!==(w.c.objectId??0):!(own||who==='J'&&w.z==='gy'||who==='Z'&&w.z==='ex'))return;
  (G.nes??=[]).push({id,object:w.c.objectId??0,z:w.z,p:p.i,act,how,n:card(src).n});
}
function runEndStep(){
  for(const e of (G.nes||[]).splice(0)){
    if((e.how||'').includes('y')&&G.active!==e.p&&!G.players[e.p].dead){G.nes.push(e);continue} // "at the beginning of your next end step"
    const w=where(e.id),p=G.players[e.p],i=w?.c;
    if(!w||p.dead||w.z!==e.z||(i.objectId??0)!==e.object)continue;
    const back=e.act==='b'||e.act==='B';
    if(back?w.z==='bf':w.z!=='bf'&&e.act!=='h')continue;
    if(e.act==='E'){ // sacrifice it unless you pay energy equal to its mana value
      const n=card(i).cmc,can=i.c===p.i&&(marks(p).energy||0)>=n;
      if(can&&rulePick(p,['energyKeep',i.id,G.turns],`${e.n}: pay ${n} energy to keep ${card(i).n}?`,['Pay','Sacrifice it'],val(i)>n*.3?0:1)===0){if(n)marks(p).energy-=n;log(p.i,`${e.n}: ${n} energy is paid for ${card(i).n}.`,'q');continue}
      e.act='s';
    }
    log(e.p,`${e.n}: ${card(i).n} ${({s:'is sacrificed',S:'is sacrificed',d:'is destroyed',x:'is exiled',h:'returns to hand'})[e.act]||'returns to the battlefield'}.`,'q');
    if(e.act==='S'||e.act==='s'){if(e.act==='S'||i.c===e.p)sacr(i)}
    else if(e.act==='d')strike(i,'d',p,{});
    else if(e.act==='x')move(i,'ex',{force:1});
    else if(e.act==='h')move(i,'hand');
    else{
      const r=move(i,'bf',{c:e.act==='B'?e.p:i.o,tap:e.how.includes('t')?1:0,...(e.how.includes('f')&&{tf:1})});
      if(!r)continue;
      if(e.how.includes('t'))r.tap=1;
      if(e.how.includes('c'))put(r,'p1',1);
      etb(r);
    }
  }
}
// atl,S: the creature that entered, if this Aura or Equipment can be attached to it now (CR 701.3)
function enteredHost(s,subj){
  const o=s&&byId(subj?.id);
  if(!o||o===s||s.at===o.id||(o.objectId??0)!==(subj.objectId??0)||!card(o).cr||prot(o,s))return null;
  return card(s).aura||!card(s).cr?o:null;
}
// What the move is worth to a computer player: a better creature of its own, or a dangerous one for a harmful Aura.
function hostGain(p,it){
  const s=byId(it?.id),o=enteredHost(s,it?.subj);
  if(!o)return 0;
  const harmful=card(s).aura&&hostile(card(s)),worth=i=>i&&card(i).cr?(val(i)+(has(i,'F')?1:0))*((i.c===p.i)===!harmful?1:-1):0;
  return worth(o)-worth(s.at!=null&&byId(s.at))-.5;
}
function attach(i,h){G.at=1;const aimed=i.aimed;delete i.aimed; // its host became a target while it was cast
  // it can't be attached to something it couldn't stay on: it stays where it is, a new Aura goes to the graveyard (CR 701.3b, 303.4i)
  if(h&&h.id!=null&&!canHold(h,i)){
    log(i.c,`${card(i).n} can't be attached to ${card(h).n}.`,'q');
    if(card(i).aura&&i.at==null)move(i,'gy');
    return;
  }
  if(!h){if(card(i).aura)move(i,'gy');return}if(h.pl!=null){i.atp=h.pl;log(i.c,`${card(i).n} curses ${nm(G.players[h.pl])}.`,h.pl===HU?'bad':'');return}const oldHost=i.at!=null&&byId(i.at);
  const moved=i.at!==h.id;
  if(moved)i.layerStamp=nextLayerStamp();
  i.at=h.id;i.ra=0;
  if(moved){unattached(i,oldHost);nowAttached(i,h)}
  if(card(i).fx.some(f=>f.op==='moon'||f.op==='lza')){
    if(oldHost&&oldHost!==h)syncAuras(oldHost);
    syncAuras(h);
  }
  if(card(i).bea||h.wear)syncWear();
  if(card(i).aura&&h.c===i.c&&!aimed)queue(G.players[h.c],h,fl(h,'hr'));log(i.c,`${card(i).n} → ${card(h).n}.`,h.c===HU&&i.c!==HU?'bad':'');sba()}
// deaths of one event (a board wipe, one round of state-based actions): {s:snapshot,c:controller}. Not part of G.
let LBK=null;const together=fn=>{
  const o=LBK;LBK=o||[];
  let r,mine;
  // What leaves together still has what the others gave it (a Sliver that dies with the Sliver that granted the trigger).
  const kept=o||!triggerGrantors().length?[]:all().filter(i=>!i.gtL);
  for(const i of kept)i.gtL=grantedTriggers(i);
  try{r=fn();mine=!o&&LBK.toGY}finally{LBK=o;for(const i of kept)delete i.gtL}
  // Cards that arrived together are seen by what is still there afterwards.
  for(const[n,from]of mine||[])gyArrival(n,from);
  return r;
};
// "Whenever a card is put into a graveyard from anywhere": pgA any, pgO an opponent's, pgY your graveyard, pgs ~ itself.
// it.fz is the zone it came from (condition zone!…), it.xc the graveyard's owner. Tokens aren't cards.
function gyArrival(n,from){
  if(G.active<0||isTok(n))return;
  if(LBK){(LBK.toGY??=[]).push([n,from]);return}
  const own=G.players[n.o];
  n.gev=from+G.ev; // the event that put it there, for "one of them" (rch,v)
  let it;
  // "When ~ is put into a graveyard from anywhere": the card itself, controlled by its owner
  const self=own.dead?[]:card(n).fx.filter(f=>f.tr==='pgs');
  if(self.length)queue(own,n,self,{subj:{...info(n),c:n.o},xc:n.o,fz:from});
  for(const q of alive())for(const s of withEm(q)){
    if(!card(s).gE)continue;
    const L=card(s).fx.filter(f=>(f.tr==='pgA'||f.tr===(q===own?'pgY':'pgO'))&&fit(n,f.flt,q));
    if(L.length)queue(q,s,L,it??={subj:{...info(n),c:n.o},xc:n.o,fz:from,gev:from+G.ev});
  }
}
// "Whenever a card leaves your graveyard": lgE for each card, gl once for one or more
function gyDeparture(own,i){
  own.lgy=G.turns;
  if(own.dead)return;
  const u={...info(i),t:card(i).t};
  for(const s of withEm(own))if(card(s).gE)queue(own,s,fl(s,'lgE').filter(f=>fit(i,f.flt,own)),{subj:u});
  evp('gl',own,{subj:u,gf:i});
}
// i.dtd: "When that creature dies this turn, …" (dtd,d,EFFECTS) or "… leaves the battlefield this turn" (dtd,l,EFFECTS).
// The effects are known when the creature is chosen; they happen for whoever controlled that spell or ability.
function laterDeath(L,ctrl,u,dies){
  for(const e of L){
    if(e.t!==G.turns||e.m==='d'&&!dies||G.players[e.p].dead)continue;
    queue(G.players[e.p],{...e.s},e.fx.map(x=>({...pfx('dS:'+sh2(x))})),{subj:u,xc:ctrl.i,db:1});
  }
}
function fireDeath(i,p,u,A=[]){
  const outer=DYING;DYING=card(i).xtr||card(i).nbt?i:null;
  try{deathTriggers(i,p,u,A)}finally{DYING=outer}
}
function deathTriggers(i,p,u,A){
  if((G.dep||0)>6)return;G.dep=(G.dep||0)+1;const it={subj:u,au:A.filter(s=>card(s).aura).map(s=>s.c)};
  // "return ~ from your graveyard" works only while the card is there, not from the battlefield (CR 113.6k)
  const sees=(f,q)=>f.op!=='bre'&&fit(i,f.flt,q);
  for(const s of A)if(where(s.id))queue(G.players[s.c],s,fl(s,'xd'),{...it,xc:p.i});
  if(i.dbt===G.turns&&card(i).cr)for(const id of i.dby||[]){const s=byId(id);if(s&&s.id!==i.id)queue(G.players[s.c],s,fl(s,'dbd'),it)}
  {const D=fl(i,'dS'),same=f=>D.some(g=>g.op===f.op&&g.a.join()===f.a.join());queue(p,i,[...D,...[...fl(i,'dY'),...fl(i,'dA')].filter(f=>sees(f,p)&&!same(f))],it)}
  for(const q of alive())for(const s of withEm(q)){if(!onDuty(s))continue;
    if(q===p&&card(i).cr)for(const a of atts(s))if(card(a).fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('w')))s.tap=0;
    if(q!==p&&card(i).cr)for(const a of atts(s))if(card(a).fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('w')))s.tap=0;
    queue(q,s,fl(s,'dA').filter(f=>sees(f,q)),it);if(q===p)queue(q,s,fl(s,'dY').filter(f=>sees(f,q)),it);else queue(q,s,fl(s,'dO').filter(f=>sees(f,q)),it)}
  // cards that wait in a graveyard; one that died in the same event was still on the battlefield
  for(const q of alive())for(const s of[...q.gy])if(card(s).gR&&s.id!==i.id&&!(LBK||[]).some(e=>e.s.id===s.id))
    queue(q,s,[...fl(s,'dA'),...fl(s,q===p?'dY':'dO')].filter(f=>(f.op==='bre'||fromGY(f))&&fit(i,f.flt,q)),it);
  /* 603.10a: permanents that died in the same event still see this death ("look back in time") */
  for(const e of LBK||[]){const s=e.s,q=G.players[e.c];if(s.id===i.id||where(s.id)?.z==='bf'||q.dead)continue;
    if(i.dbt===G.turns&&card(i).cr&&(i.dby||[]).includes(s.id))queue(q,s,fl(s,'dbd'),it); // it dealt damage to the creature this turn
    queue(q,s,fl(s,'dA').filter(f=>sees(f,q)),it);queue(q,s,fl(s,q===p?'dY':'dO').filter(f=>sees(f,q)),it)}
  G.dep--;
}

// ---------- Extended rules ----------
// shared context of all effects of a trigger: target hit (tg), milled cards (ml), discarded cards (dc), new token (tok)
const cxo=it=>it?.g!=null?((G.cx??={})[it.g]??={}):{};
function sourceFilter(flt,id){
  return flt?.replace(/(^|[./])(oth|hitBy)(?=$|[./])/g,(_,sep,word)=>sep+(word==='oth'?'no':word)+id);
}
// "died": a card this effect destroyed; "nsac": not one that was sacrificed this way. The ids take the place of the word.
const wayIds=L=>(L||[]).map(i=>i.x0).join('_')||'0';
const wayFilter=(flt,it)=>/(?:^|[./])(?:died|nsac)(?=$|[./])/.test(flt)?flt.replace(/(^|[./])died(?=$|[./])/g,(_,s)=>s+'is_'+wayIds(cxo(it).kl)).replace(/(^|[./])nsac(?=$|[./])/g,(_,s)=>s+'nis_'+wayIds(cxo(it).sl)):flt;
const dynF=(flt,p,it)=>flt?sourceFilter(wayFilter(flt,it),it?.c?.id??it?.id).replace(/#([\w@]+(?:[*+]-?\d+)?)/g,(_,c)=>num(c,p,it)??0):flt;
// "another target": filter word ntg on a later part of the same spell or ability. The targets chosen before, as ids and 'p2' for a
// player: for a spell being cast those of its other parts, otherwise those of the parts that were already carried out.
const NTG=/(?:^|[./])ntg(?=$|[./])/,otherTarget=f=>!!f&&f.a.some(x=>typeof x==='string'&&NTG.test(x));
const aimsOf=f=>f.tgs?[...f.tgs]:f.tf!=null?['p'+f.tf]:f.tg!=null&&f.tg!==-1?[f.tg]:[];
function aimedBefore(t){
  if(!t?.f)return [];
  if(t.ann!=null){
    const own=otherTarget(t.f);
    return (G.stack.find(s=>s.id===t.ann)?.fx||[]).filter(o=>o.ax!==t.f.ax&&(own||otherTarget(o)&&o.ax>t.f.ax)).flatMap(aimsOf);
  }
  return otherTarget(t.f)&&cxo(t.it).aims||[];
}
const tgo=x=>typeof x==='string'?{tf:+x.slice(1),tg:null}:{tg:x,tf:null};
const NOLOOP=new Set(['pk','dg','dev','kd','e','mo','fof','fg','gcp','cgc','fc','zx','cpg','gsh','brw','kpa','dar','gxt','mbs','swc','mvc','rca','eqa','apl','mco','mny','cbt','gd']);
const landMax=p=>1+all().reduce((a,s)=>a+card(s).fx.filter(f=>f.tr==='N'&&f.op==='xl'&&(f.a[1]==='A'||s.c===p.i)&&(!f.cnd||cond(f.cnd,G.players[s.c],s))).reduce((b,f)=>b+ +f.a[0],0),0);
const stat=(p,op)=>withEm(p).flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op===op&&(!f.cnd||cond(f.cnd,p,s))).map(f=>({s,f})));
const sh2=s=>s.replace(/@/g,',');
/* changes when a permanent enters or leaves (cache key for whole-table scans) */const bfKey=()=>G.an+'/'+G.players.map(q=>q.bf.length+':'+(q.bf.at(-1)?.id??'')).join(',');
let GAc=null;const gaAll=()=>{const k=bfKey();if(GAc?.g!==G||GAc.k!==k)GAc={g:G,k,L:all().filter(s=>card(s).fx.some(f=>f.op==='ga'&&f.a[3]==='A'))};return GAc.L};
const grants=(i,from)=>{const r=[],add=(k,g)=>{r.push(g);from?.push(k)};/* from: filled with the id of the granting card for each entry */const P=G.players[i.c];for(const s of[...withEm(P),...gaAll().filter(s=>s.c!==i.c)])for(const f of card(s).fx)if(f.op==='ga'&&f.tr==='N'&&f.a[0]!=='X'&&(s.c===i.c||f.a[3]==='A')&&(!f.cnd||cond(f.cnd,G.players[s.c],s))&&(f.a[0]==='Q'?inPair(s,i):fit(i,f.a[0],P))&&!(f.a[2]&&s.id===i.id))add(s.id,pfx(withGiver(sh2(f.a[1]),s)));/* a[3]=A: "All Slivers have …" reaches every player's Slivers */for(const s of atts(i))for(const f of card(s).fx)if(f.op==='ga'&&f.tr==='N'&&f.a[0]==='X'&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))add(s.id,pfx(withGiver(sh2(f.a[1]),s))); // X: the enchanted or equipped creature
  for(const g of i.gx||[])add('gx',pfx(g));for(const x of linkedAbilities(i))add(x.k,x.f);return r};
// ward: additional cost for opponents' targets
function wardOf(i){const c=card(i);let f=(i.gx?fl(i,'N'):c.fx).find(f=>f.op==='wd'&&f.tr==='N');if(f)return f.a[0];for(const s of atts(i))for(const g of card(s).fx)if(g.op==='ga'&&g.a[0]==='X'&&/^N:wd@/.test(g.a[1]))return g.a[1].slice(5);/* equipped creature has ward */const P=G.players[i.c];for(const s of P.bf)for(const g of card(s).fx)if(g.op==='wa'&&(!g.cnd||cond(g.cnd,P,s))&&fit(i,g.a[0],P)&&!(g.a[2]&&s.id===i.id))return g.a[1];return null}
// N:tgc,N,LIFE: spells your opponents cast that target ~ cost {N} more, or that much life. N:tga,FLT,N,LIFE: the same for all those
// permanents of yours (request 264). cast: it is a spell being cast, no ability and no copy.
function targetTax(i){
  const T={n:0,life:0},add=(n,l)=>{T.n+=+n||0;T.life+=+l||0};
  for(const f of card(i).fx)if(f.tr==='N'&&f.op==='tgc')add(f.a[0],f.a[1]);
  for(const{f}of stat(G.players[i.c],'tga'))if(fit(i,f.a[0],G.players[i.c]))add(f.a[1],f.a[2]);
  return T;
}
function wardPay(p,id,dry,cast){
  const i=id!=null&&byId(id);
  if(!i||i.c===p.i)return true;
  const w=wardOf(i),tax=cast?targetTax(i):{n:0,life:0};
  if(!w&&!tax.n&&!tax.life)return true;
  const [m,e]=(w||'0').split('|'),x=extras(e),pl=varyPlan(p,x,null,null,()=>planPay(p,parseCost(m),tax.n));
  x.life+=tax.life;
  if(!pl||!exOk(p,x,null))return false;
  if(!dry){
    doPay(p,pl);
    exPay(p,x,null);
    log(p.i,`${vai(p)?p.name+' pays':'You pay'} the ${w?'ward cost':'higher cost'} of ${card(i).n}.`,'q');
  }
  return true;
}
function wardPlayer(p,P,dry){
  for(const{s,f}of stat(P,'wdp')){
    const [m,e]=f.a[0].split('|'),x=extras(e),pl=varyPlan(p,x,null,null,()=>planPay(p,parseCost(m||'0')));
    if(!pl||!exOk(p,x,null))return false;
    if(dry)continue;
    doPay(p,pl);exPay(p,x,null);
    log(p.i,`${vai(p)?p.name+' pays':'You pay'} for targeting ${P.i===HU&&!G.net?'you':P.name} (${card(s).n}).`,'q');
  }
  return true;
}
// check and pay additional costs
// o: "another untapped …", not the permanent whose ability it is
const tapPool=(p,t,self)=>p.bf.filter(i=>fit(i,t.flt,p)&&!i.tap&&!(t.o&&i.id===self)).sort((a,b)=>val(a)-val(b));
const eachPick=p=>p.bf.filter(i=>card(i).cr&&i.p1>0).sort((a,b)=>(tou(a)<2)-(tou(b)<2)||b.p1-a.p1);
// N:nsc: players can't pay life or sacrifice nonland permanents to cast spells or activate abilities. PAYC says that
// a spell or an activated ability is being paid for; ward and "you may pay" are not affected.
const noLifeOrSacrifice=()=>all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='nsc'));
function costForbidden(x,self){
  if(!PAYC||!noLifeOrSacrifice())return false;
  if(x.life||(x.ssf||x.fl.includes('s'))&&!card(where(self)?.c||PAYC).land)return true;
  if(x.sac&&!x.sac.landsOnly)x.sac={...x.sac,landsOnly:1,flt:x.sac.flt==='Permanent'||!x.sac.flt?'Land':x.sac.flt.split('/').map(s=>s+'.Land').join('/')};
  return false;
}
// &S!Swamp/Forest!2!!p: one permanent for each filter, a land with both types counts for only one of them
function sacPair(p,s,L=sacPool(p,s,null)){
  const [a,b]=s.flt.split('/');
  L=[...L].sort((x,y)=>val(x)-val(y));
  for(const x of L)if(fit(x,a,p))for(const y of L)if(y!==x&&fit(y,b,p))return [x,y];
  return null;
}
// permanents that can be returned to hand as a cost (o: another one than the source)
const retPool=(p,r,self)=>p.bf.filter(i=>fit(i,r.flt==='Permanent'?'':r.flt,p)&&!(r.o&&i.id===self));
function exOk(p,x,self){if(costForbidden(x,self)||!keywordCostOk(p,x,self))return false;if(x.sac?.pair&&!sacPair(p,x.sac)||x.worn&&!wornCostOk(p,x,self))return false;if((x.ssf||x.m1||x.own||x.home)&&where(self)?.z!=='bf')return false;if((x.mill||0)+(x.topx||0)>p.lib.length)return false;
  if(x.sac&&sacPool(p,x.sac,x.sac.o?self:null).length<x.sac.n)return false;if(x.ret&&retPool(p,x.ret,self).length<x.ret.n)return false;
  if(x.tapc&&tapPool(p,x.tapc,self).length<x.tapc.n)return false;if(x.gyx&&p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self).length<x.gyx.n)return false;
  if(x.zx&&p.bf.filter(i=>i.id!==self&&fit(i,x.zx.flt,p)).length<x.zx.n)return false;
  if(x.hx&&p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)).length<x.hx.n)return false;/* reveal from the hand; b (behold): or choose one you control */if(x.rv&&p.hand.filter(h=>h.id!==self&&fit(h,x.rv.flt,p)).length+(x.rv.b?p.bf.filter(i=>fit(i,x.rv.flt,p)).length:0)<x.rv.n)return false;
  if(x.ctr&&x.ctr.n!=='X'&&cnt(byId(self),x.ctr.k)<x.ctr.n||x.en&&(p.pm?.energy||0)<x.en||x.each&&eachPick(p).length<x.each||x.any&&anyPick(p,x.anyo,self).reduce((a,i)=>a+allC(i)-(i.loy||0)-(i.lo||0),0)<x.any)return false;
  if(x.disc>p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p))).length)return false;if(x.life&&(lifeFixed(p)||(p.ai?x.life>=p.life:x.life>p.life)))return false;if(x.fl.includes('X')&&where(self)?.z!=='gy')return false;return true}
function exPay(p,x,self,ch={}){
  // a choice that doesn't fit the cost (someone else's permanent, too few, "another" with the source itself) is not taken: the usual pick pays instead
  const legal=(L,pool,n)=>(L?.length||L&&!n)&&!(new Set(L).size<n)&&L.every(id=>pool.some(i=>i.id===id));
  if(ch.S&&x.sac&&!x.sac.pair&&!legal(ch.S,sacPool(p,x.sac,x.sac.o?self:null),x.sac.n))ch={...ch,S:null};
  if(ch.G&&x.gyx&&!legal(ch.G,p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self),x.gyx.n))ch={...ch,G:null};
  if(ch.T&&x.tapc&&!legal(ch.T,tapPool(p,x.tapc,self?.id??self),x.tapc.n))ch={...ch,T:null};
  if(ch.H&&x.hx&&!legal(ch.H,p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)),x.hx.n))ch={...ch,H:null};
  if(ch.R&&x.ret&&!legal(ch.R,retPool(p,x.ret,self),x.ret.n))ch={...ch,R:null};
  const r={};if(x.rv){const L=[...(x.rv.b?p.bf.filter(i=>fit(i,x.rv.flt,p)):[]),...p.hand.filter(h=>h.id!==self&&fit(h,x.rv.flt,p))].slice(0,x.rv.n);if(L.length)log(p.i,`${vai(p)?p.name+' reveals':'You reveal'} ${L.map(h=>card(h).n).join(', ')}.`,'q')}if(x.ssf){const i=byId(self);if(i&&where(i.id)?.z==='bf'){r.sac=info(i);log(p.i,`${card(i).n} is sacrificed.`,'q');sacr(i)}}if(x.life)hurt(p,x.life,'life payment');if(x.ctr)take(byId(self),x.ctr.k,x.ctr.n);if(x.en)p.pm.energy-=x.en;for(let k=0;k<(x.any||0);k++){const i=byId(ch.M?.[k])||anyPick(p,x.anyo,self)[0],z=i&&anyKind(i);if(z){take(i,z,1);log(p.i,`Removed a counter from ${card(i).n}.`,'q')}}
  if(x.each)for(const id of ch.K||eachPick(p).slice(0,x.each).map(i=>i.id)){const i=byId(id);if(i){take(i,'p1',1);log(p.i,`Removed a +1/+1 counter from ${card(i).n}.`,'q')}}
  if(x.tapc){const L=(ch.T||tapPool(p,x.tapc,self?.id??self).slice(0,x.tapc.n).map(i=>i.id)).map(byId).filter(Boolean);for(const i of L){i.tap=1;r.sac=info(i)}tapMany(L)}
  if(x.ret)for(const id of ch.R||retPool(p,x.ret,self).sort((a,b)=>(b.tap||0)-(a.tap||0)||val(a)-val(b)).slice(0,x.ret.n).map(i=>i.id)){const i=byId(id);if(i){const atk=G.cb?.atks.find(a=>a.id===id);(r.ret??=[]).push({...info(i),...(atk&&{atk:{def:atk.def,...(atk.pw!=null&&{pw:atk.pw})}})});move(i,'hand')}}
  if(x.gyx)for(const i of ch.G?ch.G.map(id=>where(id)?.c).filter(Boolean):p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self).sort((a,b)=>val(a)-val(b)).slice(0,x.gyx.n)){(r.dc??=[]).push(info(i));log(p.i,`${card(i).n} is exiled from the graveyard.`,'q');move(i,'ex',{force:1})}
  if(x.sac)for(const id of ch.S&&(ch.S.length||!x.sac.n)&&(!x.sac.pair||sacPair(p,x.sac,[...new Set(ch.S)].map(byId).filter(i=>i?.c===p.i)))?ch.S.slice(0,x.sac.pair?2:undefined):aiSac(p,x.sac,x.sac.o?self:null).map(i=>i.id)){const i=byId(id);if(i){log(p.i,`${card(i).n} is sacrificed.`,'q');const sk=goneSnap(i);r.sac=sacr(i);if(r.sac)r.sac={...r.sac,sk}}}
  if(x.disc){r.dc=[];for(let k=0;k<x.disc;k++){const H=p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p))),h=x.drnd?pick(H):H.find(h=>h.id===ch.D?.[k])||H.sort((a,b)=>hv(p,a)-hv(p,b))[0];if(h){r.dc.push({...info(h),k:h.k});log(p.i,`${card(h).n} is discarded${x.drnd?' at random':''}.`,'q');move(h,'gy')}}}
  if(x.zx){r.zx=[];for(const id of ch.Z||p.bf.filter(i=>i.id!==self&&fit(i,x.zx.flt,p)).sort((a,b)=>val(a)-val(b)).slice(0,x.zx.n).map(i=>i.id)){const i=byId(id);if(i){log(p.i,`${card(i).n} is exiled.`,'q');move(i,'ex',{force:1});r.zx.push(id)}}G.zxl=r.zx}
  if(x.hx)for(const id of ch.H||p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)).sort((a,b)=>hv(p,a)-hv(p,b)).slice(0,x.hx.n).map(h=>h.id)){const h=where(id)?.c;if(h){log(p.i,`${card(h).n} is exiled from hand.`,'q');move(h,'ex',{force:1})}}
  if(x.fl.includes('X')){const w=where(self);if(w)move(w.c,'ex',{force:1})}
  payKeywordCosts(p,x,self,ch,r);
  if(x.worn)payWornCost(p,x,self,r);
  plainCosts(p,x,self,r);
  return r}
const payStr=(p,f)=>{let m=f.pay.split('|')[0].replace('^','');if(m==='T'){const w=where(f.tgs?.[0]??f.tg);m=String(w?card(w.c).cmc:0)}return m.replace(/X/g,'')};
// "you may pay {X}": how often X stands in the price, the cost with X = n, the most that can be paid, and a person's choice
const payXs=f=>f.pay[0]==='^'?0:(f.pay.split('|')[0].match(/X/g)||[]).length;
const payCost=(p,f,n=0)=>{const c=parseCost(payStr(p,f));return n?{...c,g:c.g+n*payXs(f)}:c};
const maxPayX=(p,x,g,self,f)=>{let n=0;while(n<200&&varyPlan(p,x,g,self,()=>planPay(p,payCost(p,f,n+1))))n++;return n};
function askPayX(p,x,g,src,f){
  if(!payXs(f))return 0;
  const m=maxPayX(p,x,g,src.id,f);
  return m-rulePick(p,['payX',src.id],`${card(src).n} — choose X`,Array.from({length:m+1},(_,k)=>'X = '+(m-k)));
}
// the AI pays for "you may …, then"
// Costs that need no choice: mill, exile the top cards, -1/-1 counters on ~, discard the hand, return ~ to hand (last, ~ leaves).
function plainCosts(p,x,self,r){
  if(x.mill||x.topx){
    const n=x.mill||x.topx,L=p.lib.slice(0,n);
    together(()=>{for(const i of L)move(i,x.mill?'gy':'ex',{force:1})});
    log(p.i,`${vai(p)?p.name+(x.mill?' mills':' exiles'):'You '+(x.mill?'mill':'exile')} ${group(L.map(i=>card(i).n))}.`,'q');
  }
  if(x.hand){
    r.dc=[];
    for(const h of p.hand.filter(h=>h.id!==self)){r.dc.push({...info(h),k:h.k});move(h,'gy')}
    log(p.i,`${vai(p)?p.name+' discards their':'You discard your'} hand (${r.dc.length}).`,'q');
  }
  const i=byId(self);
  if(x.m1&&i)put(i,'m1',x.m1);
  if(x.own&&i)put(i,x.own.k,x.own.n);
  if(x.home&&i){log(p.i,`${card(i).n} returns to hand.`,'q');move(i,'hand')}
}
// what an effect is worth before it has a target ("you may sacrifice ~. When you do, it deals 2 damage to any target"): with the target it would get
function payGain(p,f,src,h){
  const it={...src,...h,id:src.id},plain=fxScore(p,f,{...src,...h});
  if(f.op!=='K'||f.tg!=null||f.tf!=null||f.tgs)return plain;
  const g=aim(p,[{...f,pay:null}],it)[0];
  return g&&(g.tg!=null||g.tf!=null)?Math.max(plain,fxScore(p,g,it)):plain;
}
function payAI(p,src,F,h){
  const f=F[0],x=extras(f.pay.split('|')[1]);
  if(f.pay[0]==='^'){const L=reanL(p,f,h).filter(i=>i.id!==src.id),n=Math.max(1,numAI(f.a[0],p,h)||1),pick=payStr(p,{...f,tgs:null})==='0'&&f.pay.startsWith('^T')?L.filter(i=>planPay(p,parseCost(String(card(i).cmc)))):L;f.tgs=pick.slice(0,n).map(i=>i.id);if(!f.tgs.length)return null}
  if(!exOk(p,x,src.id))return null;
  if(payXs(f)){ // "you may pay {X}": the amount that is worth most
    let best=0,top=0;
    for(let n=1,m=Math.min(20,avail(p));n<=m&&planPay(p,payCost(p,f,n));n++){
      const v=F.reduce((a,g)=>a+fxScore(p,{...g,tg:null,tgs:null},{...src,...h,x:n}),0)-n*payXs(f)*.25;
      if(v>top){top=v;best=n}
    }
    if(!best)return null;
    h.x=best;
  }
  const pl=varyPlan(p,x,null,src.id,()=>planPay(p,payCost(p,f,payXs(f)&&h.x)));if(!pl)return null;
  let ch;
  if(x.gyx){ // "you may exile two cards from your graveyard. When you do, return target creature card": keep the best target
    const back=F.find(g=>g.op==='J'&&g.a[1]==='Y'||g.op==='h'&&g.a[0]!=='all');
    if(back){
      const flt=dynF(back.a[back.op==='J'?2:1],p,h),keep=p.gy.find(i=>i.id===(back.tg??back.tgs?.[0]))||p.gy.filter(i=>i.id!==src.id&&(!flt||fit(i,flt,p))).sort((a,b)=>val(b)-val(a))[0];
      const G=p.gy.filter(i=>i!==keep&&i.id!==src.id&&fit(i,x.gyx.flt,p)).sort((a,b)=>val(a)-val(b)).slice(0,x.gyx.n);
      if(!keep||G.length<x.gyx.n)return null;
      ch={G:G.map(i=>i.id)};
    }
  }
  const S=x.sac?aiSac(p,x.sac,x.sac.o?src.id:null):[],v=f.tgs?f.tgs.reduce((a,id)=>a+val(where(id).c),0):F.reduce((a,g)=>a+payGain(p,g,src,h),0);
  if(v<(f.pay==='|'||keywordCost(x)?.1:1.2)+S.reduce((a,i)=>a+val(i)*.8,0)+pl.tap.length*.25+(x.life||0)*(p.life<12?.8:.2)+(x.disc||0)+plainWorth(p,x,src)+(x.ssf?val(src)*.8:0))return null;
  doPay(p,pl);return exPay(p,x,src.id,ch)}
function runFx(p,src,fs,h,D={}){
  cxo(h).on=1; // it resolves now: nothing is estimated anymore
  for(const [index,f] of fs.entries()){
    if(f.pay){
      if(!(f.pay in D)){
        D[f.pay]=f.cnd?.[0]==='>'&&!cond(f.cnd,p,src,h)?null:payAI(p,src,fs.filter(g=>g.pay===f.pay),h);
        if(D[f.pay]){
          Object.assign(h,D[f.pay].sac?{sac:D[f.pay].sac}:{});
          Object.assign(cxo(h),{did:1,dc:D[f.pay].dc});
        }
      }
      if(!D[f.pay])continue;
    }
    apply({...f,pay:null},p,src,undefined,h);
    // Human choices in a bot's effect complete before the next instruction.
    if(index+1<fs.length&&(f.op==='Q'||f.op==='E')&&h?.g!=null&&
        G.prompts.some(t=>t.discardGroup===h.g||t.sacGroup===h.g)){
      (G.afterChoices??=[]).push({p:p.i,src,fs:fs.slice(index+1),h,D});
      return;
    }
  }
}
// The condition and the cost of a trigger that waited on the stack (f.again, f.price, set in queue).
// Returns whether the effect happens. Nothing is offered or paid once the condition is false or the target is gone.
function lateGate(p,it,src,h){
  const f=it.fx.find(f=>f.again||f.price);
  if(!f)return true;
  if(f.again&&!cond(f.again,p,src,h))return false;
  if(f.tg===-1||'Jh'.includes(f.op)&&f.tg!=null&&where(f.tg)?.z!=='gy')return false;
  if(!f.price)return true;
  const F=it.fx.filter(g=>g.price===f.price);
  let paid;
  if(p.ai)paid=payAI(p,src,F.map(g=>({...g,pay:g.price})),h);
  else{
    const x=extras(f.price.split('|')[1]),plan=varyPlan(p,x,null,src.id,()=>planPay(p,parseCost(payStr(p,{...f,pay:f.price}))));
    if(!plan||!exOk(p,x,src.id))return false;
    if(rulePick(p,['latePay',src.id,it.id],f.price==='|'?card(src).n+' — use its ability?':card(src).n+' — pay '+symbols(f.price.split('|')[0]).map(x=>'{'+x+'}').join('')+'?',[f.price==='|'?'Yes':'Pay','Decline'])===1)return false;
    const g={pay:f.price},n=askPayX(p,x,null,src,g);
    if(payXs(g))h.x=n;
    doPay(p,n?varyPlan(p,x,null,src.id,()=>planPay(p,payCost(p,g,n))):plan);paid=exPay(p,x,src.id);
  }
  if(!paid)return false;
  if(paid.sac)h.sac=paid.sac;
  Object.assign(cxo(h),{did:1,dc:paid.dc});
  for(const t of it.rest||[])if(t.f.price===f.price){t.f={...t.f,price:null,again:null};if(payXs({pay:f.price}))t.it={...t.it,x:h.x}}
  return true;
}
function resumeChoices(){
  while(G.afterChoices?.length){
    const {p,src,fs,h,D}=G.afterChoices[0];
    if(G.prompts.some(t=>t.discardGroup===h.g||t.sacGroup===h.g))return false;
    G.afterChoices.shift();
    G.resolving=true;
    try{if(!G.players[p].dead)runFx(G.players[p],src,fs,h,D)}
    finally{G.resolving=false}
  }
  delete G.afterChoices;
  return true;
}
const reanL=(p,f,it)=>{const z=reanZone(p,f.a[1],it),F=dynF(f.a[2],p,it);return z.filter(i=>F?fit(i,F,p)&&card(i).perm:card(i).cr).sort((a,b)=>val(b)-val(a))};
// candidates for a choice from the graveyard, milled cards or cards on top
function pool(f,p,it){const X=cxo(it);switch(f.op){
  case'pk':if(f.a[0]==='ex')return p.ex.filter(i=>i.av===it?.id&&fit(i,f.a[1],p));return(X.ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&fit(w.c,dynF(f.a[1],p,it),p)).map(w=>w.c);
  case'dg':{const F=dynF(f.a[4],p,it);return p.lib.slice(0,num(f.a[0],p,it)||0).filter(i=>!F||fit(i,F,p))}
  case'fg':case'gcp':if(f.a[0]==='S'){const w=where(it?.c?.id??it?.id);return w?.z==='gy'?[w.c]:[]}return(/^[UVPT]$/.test(f.a[0])?whoP(f.a[0],p,f,it):f.a[0]==='X'?[G.players[it?.xc??it?.subj?.c??-1]].filter(Boolean):f.a[0]==='Y'?[p]:f.a[0]==='A'?alive():foes(p)).flatMap(q=>q.gy).filter(i=>(!card(i).land||(f.a[3]||'').includes('e'))&&fit(i,dynF(f.a[1],p,it),p)&&(f.op!=='fg'||castable(p,i,f)));
  case'cgc':return(f.a[0]==='Y'?[p]:f.a[0]==='A'?alive():f.a[0]==='R'?[]:/^[UVPT]$/.test(f.a[0])?whoP(f.a[0],p,f,it):foes(p)).flatMap(q=>q.gy).filter(i=>!card(i).land&&fit(i,dynF(f.a[1],p,it),p));
  case'fc':return p.hand.filter(i=>!card(i).land&&!K(card(i),'C','S').length&&fit(i,dynF(f.a[0],p,it),p));
  case'crf':return[...p.gy.filter(i=>fit(i,f.a[0],p)),...p.bf.filter(i=>fit(i,f.a[0],p)&&i.id!==it?.id)];case'eva':return p.hand.filter(i=>card(i).aura&&card(i).cmc<=(it?.x||0));
  case'zx':return p.gy.filter(i=>card(i).inst);
  case'cpg':return p.gy.filter(i=>fit(i,dynF(f.a[0],p,it),p));
  case'grp':return G.players.flatMap(q=>q.gy).filter(i=>i.gd===G.turns);
  case'xgy':return foes(p).flatMap(q=>q.gy).filter(i=>fit(i,f.a[0],p));
  case'nrf':return G.players.flatMap(q=>q.gy).filter(i=>card(i).cr||card(i).loy!=null);
  case'zar':return(G.players[it?.def??-1]?.hand||[]).filter(i=>card(i).cr);
  case'dar':return p.hand.filter(h=>h.id!==it?.id);
  case'gsh':return p.gy}return[]}
function freeCast(p,i,o={}){
  const c=card(i),w=!c.land&&where(i.id);
  if(!w)return false;
  if(!freeOk(p,w.c)){log(p.i,`${c.n} can’t be cast.`,'q');return false}
  log(p.i,`${c.n} is cast for free.`,'q');
  const {ex,ch}=freeCosted(p,w.c);
  return !!cast(p,w.c,{pay:{...(ex&&{ex})},...(ch&&{ch}),x:0,...o});
}
// cast a copy of a spell without moving the card
function castCopy(p,k,o={}){
  const n={id:G.nid++,k,o:p.i,c:p.i,tmpc:1};
  p.ex.push(n);
  if(!freeOk(p,n,1)){p.ex=p.ex.filter(x=>x!==n);log(p.i,`${card(n).n} can’t be cast.`,'q');return false}
  const {ex,ch}=freeCosted(p,n);
  return !!cast(p,n,{pay:{...(ex&&{ex})},...(ch&&{ch}),x:0,copy:1,...o});
}
const isAtkE=i=>!!G.cb?.atks.some(a=>a.id===i.id);
const tokEx=(p,ix,P,Q,kw,eot,atk)=>{const r=token(p,ix,1,atk);const i=r[0];if(!i)return;if(P!=null){i.bp=P;i.bq=Q}if(kw)i.kx=kw;if(eot)i.eot=eot;if(atk)joinAttack(p,[i]);sba();return i};
// ---------- Costs that are keyword actions (requests 338 to 341) ----------
// In a cost string: &b!N blight N, &e!N collect evidence N, &f forage, &w!N teamwork N. extras() turns them into
// x.blight, x.evidence, x.forage and x.team. A person's choice arrives in ch.bl, ch.ev, ch.fo, ch.tw (lists of ids).
// &o!FILTER!CARDS[!o] sacrifice a permanent or discard a card (o: not the source), x.either, ch.eo (one id);
// &x!N put N cards your opponents own from exile into their owners' graveyards, x.proc, ch.px.
// Whoever chooses nothing or something that doesn't fit pays with the pick of a computer player.
const blightPool=p=>p.bf.filter(i=>card(i).cr&&!noMinus(i));
const blightLoss=(i,n)=>tou(i)-(i.dmg||0)<=n?val(i)+.1:n*.6;
const evidencePool=(p,self)=>p.gy.filter(i=>i.id!==self);
const manaSum=L=>L.reduce((n,i)=>n+card(i).cmc,0);
const powerSum=L=>L.reduce((n,i)=>n+pow(i),0);
const teamPool=p=>p.bf.filter(i=>card(i).cr&&!i.tap);
const foods=p=>PAYC&&noLifeOrSacrifice()?[]:p.bf.filter(i=>fit(i,'Food',p));
const evidenceFits=(L,n)=>manaSum(L)>=n;
const teamFits=(L,n)=>powerSum(L)>=n;
// forage: exile three cards from your graveyard or sacrifice a Food
const forageFits=(p,L)=>L.length===3&&L.every(i=>p.gy.includes(i))||L.length===1&&p.bf.includes(L[0]);
// the cards that are missed least and still add up; what turns out not to be needed stays
function fewest(L,loss,size,need){
  const got=[],sum=()=>got.reduce((n,i)=>n+size(i),0);
  for(const i of L.filter(i=>size(i)>0).sort((a,b)=>loss(a)/size(a)-loss(b)/size(b))){if(sum()>=need)break;got.push(i)}
  if(sum()<need)return null;
  for(const i of [...got].sort((a,b)=>loss(b)-loss(a)))if(sum()-size(i)>=need)got.splice(got.indexOf(i),1);
  return got;
}
const graveUse=i=>card(i).gy||card(i).gR||card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl')?3:card(i).cr?.4+val(i)*.05:.2;
const evidencePick=(p,n,self)=>n>0?fewest(evidencePool(p,self),graveUse,i=>card(i).cmc,n):[];
const teamPick=(p,n)=>n>0?fewest(teamPool(p),i=>.3+pow(i)*.4+(i.sick?0:.3),pow,n):[];
function foragePick(p,self){
  const F=foods(p),L=evidencePool(p,self).sort((a,b)=>graveUse(a)-graveUse(b)).slice(0,3);
  const cards=L.length===3&&L.every(i=>graveUse(i)<3)?L:null;
  return cards||(F.length?[F.sort((a,b)=>val(a)-val(b))[0]]:L.length===3?L:null);
}
// "sacrifice an artifact or discard a card": every permanent and card that can pay
const eitherPool=(p,x,self)=>[...p.bf.filter(i=>fit(i,x.flt,p)&&!(x.o&&i.id===self)&&!(card(i).cr&&PAYC&&noLifeOrSacrifice())),
  ...p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p)))];
const eitherLoss=(p,i)=>p.hand.includes(i)?hv(p,i):val(i)*.8;
const procPool=p=>foes(p).flatMap(q=>q.ex).filter(i=>i.fdx==null&&i.k!==HIDK);
// a card that isn't waiting for anything first, then what its owner needs least in the graveyard
const procPick=(p,n)=>procPool(p).sort((a,b)=>graveUse(a)-graveUse(b)).slice(0,n);
const keywordCost=x=>!!(x.either||x.proc||x.blight||x.evidence!=null||x.forage||x.team!=null);
function keywordCostOk(p,x,self){
  return !(x.either&&!eitherPool(p,x.either,self).length||x.proc&&procPool(p).length<x.proc||x.blight&&!blightPool(p).length||x.evidence!=null&&!evidenceFits(evidencePool(p,self),x.evidence)||
    x.forage&&!foods(p).length&&evidencePool(p,self).length<3||x.team!=null&&!teamFits(teamPool(p).filter(i=>pow(i)>0),x.team));
}
// how much a computer player minds the cost
function keywordCostWorth(p,x,self){
  let n=0;
  if(x.blight){const L=blightPool(p).map(i=>blightLoss(i,x.blight));n+=L.length?Math.min(...L):9}
  if(x.evidence!=null)n+=(evidencePick(p,x.evidence,self)||[]).reduce((s,i)=>s+graveUse(i)*.4,0);
  if(x.either)n+=1+Math.min(9,...eitherPool(p,x.either,self).map(i=>eitherLoss(p,i)));
  if(x.worn)n+=wornCostWorth(x,self);
  if(x.proc)n+=.1;
  if(x.forage)n+=(foragePick(p,self)||[]).reduce((s,i)=>s+(p.gy.includes(i)?graveUse(i)*.4:.8),0);
  if(x.team!=null)n+=(teamPick(p,x.team)||[]).reduce((s,i)=>s+.2+pow(i)*(G.active===p.i&&!i.sick&&G.step==='precombatMain'?.4:.2),0);
  return n;
}
function payKeywordCosts(p,x,self,ch,r){
  const chosen=(ids,pool)=>ids?.length&&new Set(ids).size===ids.length&&ids.every(id=>pool.some(i=>i.id===id))?ids.map(id=>pool.find(i=>i.id===id)):null;
  const names=L=>group(L.map(i=>card(i).n)),who=vai(p)?p.name:'You',s=vai(p)?'s':'';
  const exile=L=>{(r.dc??=[]).push(...L.map(info));together(()=>{for(const i of L)move(i,'ex',{force:1})})};
  if(x.blight){
    const L=blightPool(p),t=chosen(ch.bl,L)?.[0]||L.sort((a,b)=>blightLoss(a,x.blight)-blightLoss(b,x.blight))[0];
    if(t){log(p.i,`${who} blight${s} ${x.blight}: ${card(t).n}.`,'q');put(t,'m1',x.blight)}
  }
  if(x.evidence!=null){
    const pool=evidencePool(p,self),own=chosen(ch.ev,pool),L=own&&evidenceFits(own,x.evidence)?own:evidencePick(p,x.evidence,self)||[];
    log(p.i,`${who} collect${s} evidence ${x.evidence}: ${L.length?names(L):'no cards'}.`,'q');
    exile(L);
    evp('evd',p);
  }
  if(x.either){
    const pool=eitherPool(p,x.either,self),i=chosen(ch.eo,pool)?.[0]||pool.sort((a,b)=>eitherLoss(p,a)-eitherLoss(p,b))[0];
    if(i&&p.hand.includes(i)){(r.dc??=[]).push({...info(i),k:i.k});log(p.i,`${card(i).n} is discarded.`,'q');move(i,'gy')}
    else if(i){log(p.i,`${card(i).n} is sacrificed.`,'q');r.sac=sacr(i)}
  }
  if(x.proc){
    const own=chosen(ch.px,procPool(p)),L=own?.length===x.proc?own:procPick(p,x.proc);
    log(p.i,`${who} put${s} ${names(L)} from exile into the graveyard.`,'q');
    together(()=>{for(const i of L)move(i,'gy')});
  }
  if(x.forage){
    const pool=[...foods(p),...evidencePool(p,self)],own=chosen(ch.fo,pool),L=own&&forageFits(p,own)?own:foragePick(p,self)||[];
    if(L.length){
      log(p.i,`${who} forage${s}: ${names(L)}.`,'q');
      if(p.bf.includes(L[0]))r.sac=sacr(L[0]);else exile(L);
      evp('frg',p);
    }
  }
  if(x.team!=null){
    const own=chosen(ch.tw,teamPool(p)),L=own&&teamFits(own,x.team)?own:teamPick(p,x.team)||[];
    for(const i of L)i.tap=1;
    if(L.length)log(p.i,`${who} tap${s} ${names(L)} for teamwork.`,'q');
    tapMany(L);
  }
}
// Creatures tapped for teamwork can't be tapped for mana as well: plan the mana without them.
function withTeam(p,x,ids,plan){
  if(x?.team==null)return plan();
  const pool=teamPool(p),own=(ids||[]).map(id=>pool.find(i=>i.id===id)).filter(Boolean),L=own.length&&teamFits(own,x.team)?own:teamPick(p,x.team);
  if(!L)return null;
  for(const i of L)i.tap=1;
  try{return plan()}finally{for(const i of L)i.tap=0}
}
// ---------- A number of cards or permanents that its player chooses (requests 347 to 349) ----------
// In a cost string the number is x (0 or more) or x1 (at least one): &S!Creature!x sacrifice, &T!Artifact!x tap, &D!x!Land discard,
// &G!Creature!x exile from the graveyard, &H!White!x exile from the hand, &R!Swamp!x return to hand. How many were chosen is X.
// x-2 (or x1-2): X stays what it is, but the spell costs {2} less for each.
// extras() leaves x.vary={ty,min,less}; varyTo fills in the number: from here on it is a cost like any other.
function varyOf(o,ty,s){
  const m=/^x(\d?)(?:-(\d+))?$/.exec(s||'');
  if(!m)return +s;
  o.vary={ty,min:+m[1]||0,less:+m[2]||0};
  return o.vary.min;
}
const VARYC=/&[STDGHR]![^&]*?\bx\d?(?:-\d+)?(?=[!&]|$)/;
const VARYP={S:'sac',T:'tapc',G:'gyx',H:'hx',R:'ret'};
function varyPool(p,x,self){
  switch(x.vary.ty){
    case'S':return sacPool(p,x.sac,x.sac.o?self:null);
    case'T':return tapPool(p,x.tapc,self);
    case'R':return retPool(p,x.ret,self);
    case'G':return p.gy.filter(i=>i.id!==self&&fit(i,x.gyx.flt,p));
    case'H':return p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p));
    default:return p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p)));
  }
}
function varyTo(x,n,most){
  const k=VARYP[x.vary.ty],y={...x,varied:n,most};
  if(k)y[k]={...x[k],n};else y.disc=n;
  return y;
}
// what a computer player loses with one of them
const varyLoss=(p,ty,i)=>ty==='S'?card(i).land?lands(p)>7?1.4:3:val(i)*.8+.1:ty==='T'?.15+(card(i).cr&&!i.sick&&G.active===p.i&&G.step==='precombatMain'?Math.max(0,pow(i))*.35:0):
  ty==='R'?.3+val(i)*(card(i).land&&i.tap?.2:.5):ty==='G'?graveUse(i)*.35:ty==='X'?-.1:.4+hv(p,i)*.7;
// the number that is worth most: worth(n) is the gain from n of them
function varyBest(p,ty,L,min,most,worth){
  const loss=L.map(i=>varyLoss(p,ty,i)).sort((a,b)=>a-b);
  let best=null,top=-Infinity,sum=0;
  for(let n=0;n<=Math.min(most,L.length,20);n++){
    if(n)sum+=loss[n-1];
    if(n<min)continue;
    const s=worth(n)-sum;
    if(s>top+1e-9){top=s;best=n}
  }
  return best==null?null:{n:best,s:top};
}
// the person's own choice, if it fits
function varyChosen(x,ch,pool){
  const L=ch?.[x.vary.ty];
  return Array.isArray(L)&&L.length>=x.vary.min&&new Set(L).size===L.length&&L.every(id=>pool.some(i=>i.id===id))?L.length:null;
}
// What effects are worth whose amounts depend on the number: more targets count one by one, and nothing is gained beyond the last of them.
function varyWorth(p,fx,it){
  return fx.reduce((s,f)=>{
    const a=f.a,counted=/^(?:x|mn)\b/;
    if(f.op==='wyd')return s+varyWorth(p,a.slice(1).map(x=>x.replace(/^\?mn!1:/,'')).map(x=>({tr:'S',op:x.split('@')[0],a:x.split('@').slice(1),m:0})),it)*((cxo(it).mn??1)?1:0);
    if(f.op==='O'&&a[4]==='size')return s+(numAI(a[0],p,it)||0)*((numAI(a[5],p,it)||0)*.9);
    if(f.op==='divide'){ // creatures it can kill, cheapest first; what is left goes to a player
      let n=numAI(a[0],p,it)||0,v=0;
      if(a[2]!=='c'&&foes(p).some(q=>q.life<=n&&!pHx(q)))v+=20;
      for(const i of foes(p).flatMap(q=>q.bf).filter(i=>divideLegal(p,it,i,a[2],sourceFilter(a[3],it.id))).map(i=>[tou(i)-(i.dmg||0),i]).sort((x,y)=>x[0]-y[0]))if(i[0]>0&&i[0]<=n){n-=i[0];v+=val(i[1])}
      return s+v+(a[2]==='c'?0:n*.45);
    }
    // the targets are known already: a number chosen while the effect happens
    if(f.op==='K'&&(f.tf!=null||f.tg!=null)){
      const n=a[1][0]==='#'?numAI(a[1].slice(1),p,it)||0:0,q=f.tf!=null&&G.players[f.tf];
      if(q)return s+(q===p?-1:1)*(n*.5+(q.life<=n?20:0));
      return s+(f.tgs||[f.tg]).map(id=>byId(id)).reduce((t,i)=>t+(i&&kills(i,a[1],p,it)?(i.c===p.i?-1:1)*(val(i)+danger(i,p))*.9:0),0);
    }
    if(f.op==='K'&&!/^[Ee]$/.test(a[6]||'')){
      const most=counted.test(a[2])?numAI(a[2],p,it)||0:+a[2]||1,no=[];let v=0;
      for(let t;no.length<most&&(t=bestTarget(p,{...f,no},it))&&t.s>=2.2;no.push(t.i.id))v+=t.s*.9;
      if(a[0].includes('f')&&a[1][0]==='#'){const n=numAI(a[1].slice(1),p,it)||0;v=Math.max(v,n*.5+(foes(p).some(q=>q.life<=n&&!pHx(q))?20:0))}
      return s+v;
    }
    if((f.op==='h'||f.op==='J')&&counted.test(a[0])){
      const flt=dynF(a[f.op==='h'?1:2],p,it),L=p.gy.filter(i=>i.id!==it.id&&(!flt||fit(i,flt,p))).map(val).sort((x,y)=>y-x);
      return s+L.slice(0,numAI(a[0],p,it)||0).reduce((t,v)=>t+v*(f.op==='h'?.6:.9)+.2,0);
    }
    return s+(fxScore(p,{...f,m:0},it)||0);
  },0);
}
// The cost with its number filled in, or null. fx: what the X is for; most: how many the mana allows.
function varyFill(p,x,i,fx,ch,most=99){
  const L=varyPool(p,x,i.id),top=Math.min(L.length,most);
  if(top<x.vary.min)return null;
  if(!p.ai){
    const n=varyChosen(x,ch,L);
    return ch?.[x.vary.ty]&&n==null||n>most?null:varyTo(x,n??x.vary.min,top);
  }
  const b=varyBest(p,x.vary.ty,L,x.vary.min,top,n=>varyWorth(p,fx,{...i,x:n}));
  return b&&(b.n||b.s>0)?varyTo(x,b.n,top):null;
}
// One permanent can't be tapped or sacrificed for the cost and give its mana for the same cost: plan the mana without them.
// x: the cost beside the mana, ch: the person's choices, self: the source.
function varyPlan(p,x,ch,self,plan){
  const rest=()=>x?.tapc?.n?tapPlan(p,x.tapc,ch?.T,self,plan):plan();
  return x?.sac?.n&&!x.sac.pair?sacPlan(p,x,ch?.S,self,rest):rest();
}
function tapPlan(p,t,ids,self,plan){
  const pool=tapPool(p,t,self),own=ids?pool.filter(i=>ids.includes(i.id)):[];
  if(own.length>=t.n)return withoutThem(own,plan);
  const r=plan(),used=r&&((r.pl||r).tap||[]);
  if(!r||pool.filter(i=>!used.includes(i.id)).length>=t.n)return r;
  // the ones that give no mana first
  const mana=new Set(sources(p).map(s=>s.i.id));
  return withoutThem([...pool.filter(i=>!mana.has(i.id)),...pool.filter(i=>mana.has(i.id))].slice(0,t.n),plan);
}
function withoutThem(L,plan){
  const was=L.map(i=>i.tap);
  for(const i of L)i.tap=1;
  try{return plan()}finally{L.forEach((i,k)=>{if(was[k]===undefined)delete i.tap;else i.tap=was[k]})}
}
// A Treasure can be sacrificed for its mana or for the cost, not for both. (A land may give its mana first.)
function sacPlan(p,x,ids,self,plan){
  const pool=sacPool(p,x.sac,x.sac.o?self:null),burn=new Set(sources(p).filter(s=>s.s).map(s=>s.i.id));
  if(!pool.some(i=>burn.has(i.id)))return plan();
  const own=ids?pool.filter(i=>ids.includes(i.id)):[];
  let L=own.length>=x.sac.n?own:null;
  if(!L){
    const r=plan(),used=r&&((r.pl||r).tap||[]);
    if(!r||pool.filter(i=>!(burn.has(i.id)&&used.includes(i.id))).length>=x.sac.n)return r;
    L=aiSac(p,x.sac,x.sac.o?self:null);
  }
  return withoutThem(L.filter(i=>burn.has(i.id)),plan);
}
// "costs {N} less for each": as few as make the spell payable. A person's own number counts; a computer player gives up no more than the spell is worth.
function varyLess(p,x,i,ch,plan){
  const L=varyPool(p,x,i.id),k=x.vary.less,own=p.ai?null:varyChosen(x,ch,L);
  if(!p.ai&&ch?.[x.vary.ty]&&own==null)return null;
  const loss=p.ai?L.map(j=>varyLoss(p,x.vary.ty,j)).sort((a,b)=>a-b):null;
  let sum=0;
  for(let n=own??x.vary.min;n<=(own??Math.min(L.length,20));n++){
    if(loss&&n){sum+=loss[n-1];if(sum>card(i).cmc*.6)return null}
    const y=varyTo(x,n,L.length),r=varyPlan(p,y,ch,i.id,()=>plan(n*k));
    if(r)return{x:y,r};
  }
  return null;
}

// Request 348: "Sacrifice any number of lands. …": mny,ACTION,FILTER,MIN. ACTION s sacrifice, d discard, t tap, x exile from your graveyard,
// h return to hand. The number is the amount mn (and mn!N the condition "N or more") for the rest of the ability.
const MNY={s:'S',d:'D',t:'T',x:'G',h:'R'};
function mnyPool(p,f,it){
  const act=f.a[0],flt=dynF(f.a[1],p,it),L=act==='d'?p.hand:act==='x'?p.gy:p.bf;
  return L.filter(i=>(!flt||fit(i,flt,p))&&!(act==='t'&&i.tap));
}
function mnyBest(p,f,src,it){
  const X=cxo(it),had=X.mn,L=mnyPool(p,f,it),own=it?.fx?.filter(g=>g!==f&&g.op!=='mny'&&g.tr===f.tr),rest=own?.length?own:src?card(src).fx.filter(g=>g.tr===f.tr&&g!==f&&g.op!=='mny'):[];
  try{
    return varyBest(p,MNY[f.a[0]],L,Math.min(+f.a[2]||0,L.length),99,n=>{
      X.mn=n;
      return rest.reduce((s,g)=>s+(g.cnd&&!cond(g.cnd.replace(/^>/,''),p,src,it)?0:varyWorth(p,[g],it)),0);
    });
  }finally{if(had==null)delete X.mn;else X.mn=had}
}
function anyNumber(f,p,src,it){
  const act=f.a[0],pool=mnyPool(p,f,it),ids=f.tgs;
  let L;
  if(p.ai&&!ids){
    const b=mnyBest(p,f,src,it);
    L=pool.sort((a,b)=>varyLoss(p,MNY[act],a)-varyLoss(p,MNY[act],b)).slice(0,b?.n||0);
  }else L=pool.filter(i=>ids?.includes(i.id));
  cxo(it).mn=L.length;
  if(!L.length)return;
  const who=vai(p)?p.name:'You',s=vai(p)?'s':'',names=group(L.map(i=>card(i).n));
  log(p.i,`${who} ${{s:'sacrifice',d:'discard',t:'tap',x:'exile',h:'return'}[act]}${s} ${names}${act==='h'?' to hand':''}.`,'q');
  if(act==='t'){for(const i of L)i.tap=1;tapMany(L);return}
  together(()=>{for(const i of L)act==='s'?sacr(i):move(i,{d:'gy',x:'ex',h:'hand'}[act],act==='x'?{force:1}:{})});
}
// short texts for the question of epm (each player may …)
// epm supports only effects without a choice of their own (a person who says yes would not get to make it):
// draw, discard (the discard asks the person as usual), gain life, mill. Anything else stays a manual prompt.
const EPM_T={D:a=>`draw ${a[0]==='1'?'a card':a[0]+' cards'}`,Q:a=>a[0]==='9'?'discard your hand':`discard ${a[0]==='1'?'a card':a[0]+' cards'}`,
  H:a=>`gain ${a[0]} life`,I:a=>`mill ${a[0]}`};
// Request 224, epl: the instruction of one player ("each player …", "that player …") as a list of effects with that player as
// "you". Only operations that are complete without a choice, or whose choice epl asks the player for, are allowed.
const EPL_ZONE={J:'graveyard',h:'graveyard',pl:'hand',pa:'hand',k:'battlefield',nto:'battlefield',pch:'battlefield',E:'battlefield',Q:'hand'};
const eplFx=s=>s.split('&&').map(x=>{const[op,...a]=x.split('@');return{tr:'S',op,a}});
// the objects among which that player chooses: J, h, pl, pa (a card from the hand onto the battlefield), k (return a permanent), nto (untap
// one), pch,N[,g] (N +1/+1 counters on a creature, which is then goaded), E and Q (a person's sacrifice or discard, chosen at once)
function eplPool(q,e,it){
  if(e.op==='pch')return q.bf.filter(i=>card(i).cr);
  if(e.op==='E')return sacrificeBanned(q)?[]:q.bf.filter(i=>matches(i,e.a[0])&&(!e.a[3]||fit(i,dynF(e.a[3],q,it),q))&&!(e.a[4]==='o'&&i.id===it?.sid));
  if(e.op==='Q')return e.a[3]&&!e.a[2]?q.hand.filter(i=>fit(i,e.a[3],q)):q.hand; // Q@1@Y@@Land: a land card
  const F=dynF(e.a[e.op==='J'?2:e.op==='nto'?0:1]||'',q,it);
  if(e.op==='pa')return q.hand.filter(i=>card(i).perm&&(!F||fit(i,F,q)));
  if(e.op==='J')return q.gy.filter(i=>card(i).perm&&(F?fit(i,F,q):card(i).cr));
  if(e.op==='h')return q.gy.filter(i=>!F||fit(i,F,q));
  if(e.op==='pl')return q.hand.filter(i=>card(i).land&&(!F||fit(i,F,q)));
  return q.bf.filter(i=>(!F||fit(i,F,q))&&(e.op!=='nto'||i.tap));
}
// a computer's view of losing N life
const lifeLossWorth=(q,n)=>{const k=num(n,q)||+n||1;return k>=q.life?30:k*(q.life-k<8?1:.35)};
// what such an effect is worth to the player who follows it
// pm,COST[,AMOUNT]: that cost AMOUNT times
const eplCost=(e,q,it)=>{const c=parseCost(e.a[0]);if(!e.a[1])return c;const n=Math.max(0,num(e.a[1],q,{...it,id:it?.sid??it?.id})||0);return{...c,g:c.g*n,pips:Array(n).fill(c.pips).flat(),cmc:(c.g+c.pips.length)*n}};
const eplWorth=(q,e,it)=>DUTY[e.op]?DUTY[e.op].worth(q,e):SELF_LOSS[e.op]?selfLoss(q,e,it):e.op==='cdr'?-1.2*e.a[0]:e.op==='L'&&e.a[1]==='Y'?-lifeLossWorth(q,e.a[0]):e.op==='cpy'?selfCopyWorth(q):e.op==='lp'?-(num(e.a[0],q,it)??1)*(q.life-(num(e.a[0],q,it)??1)<8?1:.35):e.op==='pm'?-.4*(eplCost(e,q,it).g+eplCost(e,q,it).pips.length):e.op==='pch'?(q.bf.some(i=>card(i).cr)?.9*(num(e.a[0],q,it)??1)*(e.a[1]&&q.i!==it?.p?.6:1):0):e.op==='nat'?-.6:e.op==='nto'?.5:
  e.op==='Q'&&!eplAll(e)?-1*Math.min(q.hand.length,num(e.a[0],q,it)??1):e.op==='E'?-Math.min(...eplPool(q,e,it).map(val),9):e.op==='k'?-.5:
  e.op==='pa'||e.op==='J'?(eplPool(q,e,it).length?2:0):fxScore0(q,e,it);
// "that player may pay …; if they do, untap the creature" (Paralyze)
const untapWorth=(q,src)=>{const i=byId(byId(src.id)?.at);return i?.tap&&i.c===q.i?.4+.5*val(i):0};
// The spell that is resolving (kept in G.rsp, because it has left the stack by now).
const resolvingSpell=src=>G.rsp&&(src==null||G.rsp.c.id===src.id)?G.rsp:null;
function copyResolving(p,src,n,sn){
  const y=resolvingSpell(src);if(!y)return;
  const c=card(y.c),{from,fz,...z}=structuredClone(y);
  for(;n-->0;){
    G.stack.push({...z,p:p.i,fx:p.ai?aim(p,c.fx.filter(f=>f.tr==='S'),z):y.p===p.i||y.ann?structuredClone(y.fx):undefined,ok:0,id:G.nid++,c:{...y.c,id:G.nid++,c:p.i},copy:1,sh:0,cpn:(y.cpn||0)+1,g:G.nid++});
    announceCopy(p,G.stack.at(-1));mgc(p,c);
    log(p.i,`${sn}: ${vai(p)||G.net?p.name+' copies':'you copy'} it.`,p.i!==HU?'bad':'q');
  }
}
// what a copy would be worth to that player, with the best targets the computer finds
function selfCopyWorth(q){
  const y=resolvingSpell();if(!y)return 0;
  const L=aim(q,card(y.c).fx.filter(f=>f.tr==='S'&&f.op!=='epl'&&f.op!=='cpy'),{...y,p:q.i});
  if((y.cpn||0)>=12)return 0; // computers don't answer each other's free copies forever
  if(L.some(f=>f.op==='Q'&&f.tf!=null&&!G.players[f.tf].hand.length))return 0;
  if(!L.length||L.some(f=>f.op!=='J'&&f.tg==null&&f.tf==null&&f.tgs==null))return 0;
  const kills=f=>f.op==='K'&&f.tf!=null&&f.a[1]?.[0]==='#'&&(num(f.a[1].slice(1),q,y)??0)>=G.players[f.tf].life;
  return .3+L.reduce((s,f)=>s+fxScore0(q,f,y)+(kills(f)?20:0),0);
}
const eplAll=e=>e.a[0]==='9'||e.a[0]==='all';
// can that player do it at all ("each opponent who can't …")?
const eplCan=(q,e,it)=>DUTY[e.op]?DUTY[e.op].can(q,e,it):e.op==='lp'?q.life>=(num(e.a[0],q,it)??1)&&!noLifeOrSacrifice():e.op==='pm'?!!planPay(q,eplCost(e,q,it)):EPL_ZONE[e.op]&&(!eplAll(e)||e.op==='Q')?eplPool(q,e,it).length>0:true;
function eplText(q,e,it){
  const a=e.a,n=e.op==='nto'?1:eplAll(e)?9:num(a[e.op==='E'?1:0],q,it)??1,// "Land.Plains/Land.Island": Plains or Island
    F=x=>(x||'').split('/').map(y=>{const W=y.split('.').filter(w=>/^[A-Z]/.test(w)),B=W.filter(w=>/^(Plains|Island|Swamp|Mountain|Forest)$/.test(w));return B.length?B.join(' '):!W.length&&y==='token'?y:W.join(' ').toLowerCase()}).filter(Boolean).join(' or ');
  if(DUTY[e.op])return DUTY[e.op].text(e);
  if(e.op==='pm'&&a[1]){const c=eplCost(e,q,it),s=(c.g||!c.pips.length?`{${c.g}}`:'')+symbols(a[0]).filter(x=>!/^\d+$/.test(x)).map(x=>`{${x}}`).join('').repeat(a[1]?Math.max(0,num(a[1],q,{...it,id:it?.sid??it?.id})||0):1);return`pay ${s}`}
  if(e.op==='Q'&&a[3])return`discard ${n===1?'a':n} ${F(a[3])} card${n===1?'':'s'}`;
  switch(e.op){
    case'cdr':return`let the controller draw ${a[0]==='1'?'a card':a[0]+' cards'}`;case'tf':return'transform it';
    case'O':return`create ${n===1?'a':n} ${TOK[+a[1]].n} token${n===1?'':'s'}`;
    case'lp':return`pay ${n} life`;case'pm':return`pay ${symbols(a[0]).map(s=>`{${s}}`).join('')}`;case'cpy':return'copy this spell';
    case'L':return`lose ${n} life`;
    case'E':{const w=F(a[3])||({c:'creature',a:'artifact',e:'enchantment',l:'land'})[a[0]]||'permanent';return`sacrifice ${n===1?/^[aeiou]/i.test(w)?'an':'a':n} ${w}`}
    case'J':return`return ${eplAll(e)?'all':n===1?'a':n} ${F(a[2])||'creature'} card${n===1?'':'s'} from your graveyard to the battlefield`;
    case'h':return`return ${eplAll(e)?'all':n===1?'a':n} ${F(a[1])} card${n===1?'':'s'} from your graveyard to your hand`.replace('  ',' ');
    case'R':return`search your library for ${n===1?'a':'up to '+n} ${a[2]?F(a[2]):'basic land'} card${n===1?'':'s'}`;
    case'pl':return`put ${n===1?'a':n} land card${n===1?'':'s'} from your hand onto the battlefield`;
    case'pa':return`put ${n===1?'a':n} ${F(a[1])||'permanent'} card${n===1?'':'s'} from your hand onto the battlefield`;
    case'pch':return`put ${n} +1/+1 counter${n===1?'':'s'} on a creature you control`;
    case'cp':return'create a token that’s a copy of it';
    case'P':return'put counters on each creature you control';
    default:return EPM_T[e.op]?.([String(n===9&&eplAll(e)?'9':n),...a.slice(1)])||'do that';
  }
}
function eplRun(L,q,src,it,sn,by){
  for(const e of L){
    if(e.op==='nat'){if(q!==by&&!(q.nat??=[]).includes(by.i))q.nat.push(by.i);continue}
    if(e.op==='lp'){const n=num(e.a[0],q,it)??1;hurt(q,n,sn);log(q.i,`${sn}: ${q.name} pays ${n} life.`,'q');continue}
    if(DUTY[e.op]){DUTY[e.op].run(q,e,src,it,sn);continue}
    if(e.op==='cdr'){draw(by,+e.a[0]);continue}
    if(e.op==='pm'){const pl=planPay(q,eplCost(e,q,it));if(pl){doPay(q,pl);log(q.i,`${sn}: ${q.name} pays ${eplText(q,e,it).slice(4)}.`,'q')}continue}
    if(!EPL_ZONE[e.op]||eplAll(e)||q.ai&&(e.op==='E'||e.op==='Q'&&!e.a[3])||e.op==='Q'&&e.a[2]){apply0(e.op==='Q'?{...e,by:by.i}:e,q,src,undefined,it);continue}
    for(let k=num(e.op==='nto'||e.op==='pch'?'1':e.a[e.op==='E'?1:0],q,it)??1;k-->0;){
      const pool=eplPool(q,e,it);if(!pool.length)break;
      const kinds=new Map();for(const i of pool){const t=EPL_ZONE[e.op]==='battlefield'?permKey(i):card(i).n;if(!kinds.has(t))kinds.set(t,i)}
      const D=[...kinds.values()].sort((x,y)=>e.op==='k'||e.op==='E'?val(x)-val(y):e.op==='Q'?hv(q,x)-hv(q,y):val(y)-val(x));
      const w={J:'to put onto the battlefield',h:'to return to your hand',pl:'to put onto the battlefield',k:'to return to its owner’s hand',nto:'to untap',pa:'to put onto the battlefield',pch:'to put the counters on',E:'to sacrifice',Q:'to discard'}[e.op];
      const i=D[rulePick(q,['eplc',src.id,q.i,e.op,k],`${sn}: choose ${EPL_ZONE[e.op]==='battlefield'?'one of your permanents':'a card'} ${w}.`,D.map(x=>card(x).n+(EPL_ZONE[e.op]==='battlefield'&&allC(x)>0?' (with counters)':'')),0)];
      if(e.op==='nto')unt(i);
      else if(e.op==='E'){log(q.i,`${q.name} sacrifices ${card(i).n}.`);effectSacrifice(i,it.g)}
      else if(e.op==='Q'){log(q.i,`${sn}: ${q.name} discards ${card(i).n}.`,'q');recordDiscard(cxo(it),i);move(i,'gy')}
      else if(e.op==='pch'){put(i,'p1',num(e.a[0],q,it)??1);if(e.a[1])goad(i,by.i);log(q.i,`${sn}: counters on ${card(i).n}.`,'q')}
      else if(e.op==='k'){log(q.i,`${sn}: ${card(i).n} returns to its owner’s hand.`,'q');move(i,'hand')}
      else apply0({...e,a:['1',...e.a.slice(1)],tg:i.id},q,src,undefined,it);
    }
  }
}
// "an opponent …": the controller chooses which opponent (CR 800.4 as for "an opponent"); with one opponent no question
function chooseFoe(p,src,it,sn,what,pub=null){
  const fo=apnapSeats(p.i).filter(k=>k!==p.i).map(k=>G.players[k]);
  if(!fo.length)return null;
  return fo[fo.length>1?rulePick(p,['foe',src.id,it.g],`${sn}: ${pub?pub+'. ':''}which opponent ${what}?`,fo.map(x=>x.name),0,null,null,pub):0];
}
function apply1(f,p,src,n,it){ // true = done
  const a=f.a,X=cxo(it),N=s=>n??(/^c?tn\./.test(s)?num(s,p,{...it,tf:f.tf}):p.ai?numAI(s,p,it):num(s,p,it)??1),me=vai(p)?p.name:'You',sn=src?card(src).n:'',t=f.tg!=null?byId(f.tg):null;
  const L=()=>{const c=pool(f,p,it);if(f.tgs)return f.tgs.map(id=>where(id)?.c).filter(Boolean);if(f.tg!=null)return[where(f.tg)?.c].filter(Boolean);return p.ai||f.auto?c:[]};
  switch(f.op){
    case'pk':{const k=numAI(a[2]||'1',p,it),C=L().sort((x,y)=>a[3]==='bf'?val(y)-val(x):hv(p,y)-hv(p,x)).slice(0,k);X.did=C.length?1:0;for(const i of C){log(p.i,`${sn}: ${card(i).n} ${a[3]==='bf'?'enters the battlefield':a[3]==='top'?'goes on top of the library':'to hand'}.`);const r=move(i,a[3]||'hand',a[3]==='bf'?{c:p.i,tap:a[4]==='t'?1:0}:{force:1});if(r)etb(r)}break}
    case'dg':{const k=num(a[0],p,it)||0,top=p.lib.slice(0,k),m=numAI(a[1]||'1',p,it),C0=L().sort((x,y)=>p.ai?hv(p,y)-hv(p,x):0).slice(0,m);let C=C0;if(a[6]){let R=num(a[6],p,it)??0;C=C.filter(i=>card(i).cmc<=R&&(R-=card(i).cmc,1))}let got=0;
      for(const i of C){got++;if(a[2]==='cast'){freeCast(p,i);continue}const r=move(i,{hand:'hand',bf:'bf',top:'top',hx:'ex',ex:'ex',gy:'gy',xp:'ex'}[a[2]],a[2]==='bf'?{c:p.i,tap:(a[5]||'').includes('t')?1:0}:{force:1});if(a[2]==='bf'&&r&&(a[5]||'').includes('a')&&G.cb?.p===p.i&&card(r).cr){r.tap=1;joinAttack(p,[r],it,src)}if(a[2]==='bf'&&r&&a[7])grantUntilCleanup(r,a[7]);if(a[2]==='hx'){const w=where(i.id);if(w){w.c.av=src.id;w.c.fdx=p.i}}if(a[2]==='xp'){const w=where(i.id);if(w)w.c.xp={p:p.i,t:G.turns}}{const W={hand:'to hand',bf:'enters the battlefield',top:'to the top',gy:'to the graveyard',ex:'to exile',xp:'to exile, playable this turn'}[a[2]];log(p.i,a[2]==='hx'?`${sn} exiles a card face down.`:`${sn}: ${p.ai&&a[2]==='hand'?'a card':card(i).n} ${W}.`,undefined,a[2]==='hand'||a[2]==='top'?`${sn}: a card ${W}.`:undefined)}if(r)etb(r)}if(a[2]==='hand')X.tk=(X.tk||0)+got;
      const rest=top.filter(i=>!C.includes(i)&&where(i.id)?.z==='lib');if(a[3]==='gy'||a[3]==='hand')for(const i of rest)move(i,a[3],{force:1});else if(a[3]!=='top'){p.lib=p.lib.filter(i=>!rest.includes(i));p.lib.push(...shuffle(rest));if(a[3]==='shuf')shuffle(p.lib)}break}
    // fg,WHO,FILTER,COUNT,FLAGS,COST: cast cards from graveyards now (flags: castNow; r one at random, exiled first)
    case'fg':{
      const F=a[3]||'',s=new Set();
      if(F.includes('r')){
        const i=pick(pool(f,p,it));
        if(!i)break;
        move(i,'ex',{force:1});
        const w=where(i.id);
        log(p.i,`${sn} exiles ${card(i).n}.`,'q');
        if(w?.z!=='ex'||K(card(i),'C','S').length||(p.ai?castWorth(p,w.c,'')<=0:rulePick(p,['castIt',src.id,it.g,i.id],`${sn} — cast ${card(i).n}?`,['Cast it','Leave it in exile'])===1))break;
        freeCast(p,w.c,{ex:1});break;
      }
      const worth=p.ai&&new Map(L().map(i=>[i,castWorth(p,i,F)]));
      for(const i of L().sort((x,y)=>p.ai?worth.get(y)-worth.get(x):card(y).cmc-card(x).cmc)){
        if(p.ai&&worth.get(i)<=0||a[0]==='O'&&s.has(i.o)||K(card(i),'C','S').length||s.size>=numAI(a[2]||'9',p,it))continue;
        if(castNow(p,i,F,a[4])){X.fgm=card(i).cmc;s.add(a[0]==='O'?i.o:i.id)}
        if(a[0]==='X'&&!a[2])break;
      }
      X.did=s.size?1:0;break;
    }
    // gcp,WHO,FILTER,COUNT,FLAGS: those cards may be cast this turn, where they are (F free, y with mana of any type, k not exiled afterwards,
    // e every card that is there now, lands too)
    case'gcp':{
      const F=a[3]||'',C=(F.includes('e')?pool(f,p,it):L()).sort((x,y)=>p.ai?castWorth(p,y,F.includes('F')?'':'p')-castWorth(p,x,F.includes('F')?'':'p'):0).slice(0,F.includes('e')?99:numAI(a[2]||'1',p,it));
      for(const i of C){
        i.xp={p:p.i,t:G.turns,s:src.id,...(F.includes('F')&&{fc:'0'}),...(F.includes('y')&&{any:1}),...(!F.includes('k')&&{ex:1})};
        log(p.i,`${sn}: ${card(i).n} can be cast this turn.`);
      }
      break;
    }
    case'gcs':p.gcs=[...(p.gcs||[]).filter(e=>e.t===G.turns),{t:G.turns,a:[a[0]||'',(a[1]||'')+'a*',a[2]||'']}];log(p.i,`${sn}: ${vai(p)?p.name:'you'} can cast ${a[0]?'some':'any'} cards from the graveyard this turn.`,p.i!==HU?'bad':'');break;
    case'fc':{const i=L().filter(i=>!p.ai||freeGood(p,i)).sort((x,y)=>card(y).cmc-card(x).cmc)[0];if(i&&freeCast(p,i))noteFree(it,card(i).cmc);break}
    case'cfr':freeFrom(f,p,src,X,it,N,sn);break;case'cgc':copyFromGraves(f,p,src,X,it,N,sn,L());break;case'fcp':permitFree(f,p,it,sn);break;
    case'rbs':giveRebound(f,p,it,sn);break;case'cph':cipher(p,src,X,it,sn);break;case'ccy':castEncoded(f,p,src,it,sn);break;case'rpl':ripple(f,p,src,it,N,sn);break;case'plx':becomePlotted(X,sn);break;case'hcf':castFromHandOf(f,p,src,it,N,sn);break;case'nst':nextSpellRule(f,p,it,sn);break;case'xut':exileUpTo(f,p,src,X,it,N,sn);break;case'voi':playVoid(f,p,src,it,sn);break;case'sxl':exileAsResolves(f,src,it);break;
    case'xr':linkedReturn(f,p,src,X,it,N,sn);break;
    case'ltp':spreadTop(f,p,src,it,sn);break;
    case'kro':strikeRest(f,p,src,it,sn);break;
    case'kpo':keepOneEach(p,src,it,sn);break;
    case'tff':tokensFight(f,p,src,it,sn);break;
    case'cmh':commandersHome(f,p,it,sn);break;
    case'fch':castFromTheirHand(f,p,src,it,sn);break;
    case'mxb':exileUntilMonarch(p,X);break;
    case'nbn':noBlocksUntilNextTurn(f,p,it,sn);break;
    case'rdo':randomFoeDamage(f,p,src,it,N,sn);break;
    case'rch':returnChosen(f,p,src,X,it,N,sn);break;
    case'xgc':chooseGyExile(f,p,src,X,it,sn);break;
    case'xcs':linkedCast(f,p,src,it,N,sn);break;
    case'xpu':linkedPermit(f,p,src,X,it,sn);break;
    case'xcp':linkedCopy(f,p,src,it,sn);break;
    case'xhd':handExile(p,src,X,sn);break;
    case'zx':for(const i of L().slice(0,it.kick||0)){move(i,'ex',{force:1});const w=where(i.id);if(w)w.c.av=src.id;log(p.i,`${sn} exiles ${card(i).n}.`)}break;
    case'zc':for(const i of p.ex.filter(i=>i.av===src.id))if(!K(card(i),'C','S').length)castCopy(p,i.k);break;
    case'cpg':{const i=L().sort((x,y)=>val(y)-val(x))[0];if(!i)break;move(i,'ex',{force:1});const y={id:G.nid++,k:i.k,objectId:nextObject(),o:p.i,c:p.i,tk:1,sick:1,copyColor:a[2]??'B',copyType:a[3]??'Zombie'};if(a[1]){[y.bp,y.bq]=a[1].split('/').map(Number);y.prt=1}p.bf.push(y);log(p.i,`${sn}: copy of ${card(y).n}.`);etb(y);break}
    case'prepare':{
      const live=byId(src.id);
      if(live&&live.objectId===src.objectId)preparePermanent(live);
      break}
    case'landPair':{ // up to two basic land cards that share a land type, onto the battlefield tapped (Myriad Landscape)
      const types=i=>card(i).t.split(' ').filter(t=>BLT.test(t)),got=[];
      const V=startSearch(p,sn);if(!V){shuffle(p.lib);break}
      if(V.by){for(let k=0,first=null;k<2;k++){const L=V.look().filter(i=>/\bBasic\b/.test(card(i).t)&&card(i).land&&(!first||types(i).some(t=>first.includes(t)))),names=new Map(L.map(i=>[i.id,types(i)])),at=new Set(p.lib.map(i=>i.id));if(!findCard(p,V,L,sn,[src.id,k]))break;first=names.get([...at].find(id=>!p.lib.some(i=>i.id===id)))||[]}shuffle(p.lib);break}
      const basics=()=>V.look().filter(i=>/\bBasic\b/.test(card(i).t)&&card(i).land&&!got.includes(i));
      const mates=(i,L)=>L.filter(x=>x!==i&&types(x).some(t=>types(i).includes(t)));
      while(got.length<2){
        const all0=basics(),L=got.length?mates(got[0],all0):all0,kinds=[...new Map(L.map(i=>[i.k,i])).values()];
        if(!kinds.length)break;
        const paired=L.filter(i=>got.length||mates(i,all0).length),best=bestLand(p,paired.length?paired:L);
        const k=rulePick(p,['landPair',src.id,got.length,kinds.map(i=>i.k)],sn+(got.length?' — a second basic land':' — a basic land'),
          ['No more',...kinds.map(i=>card(i).n)],p.ai?kinds.findIndex(i=>i.k===best.k)+1:0);
        if(!k)break;
        got.push(kinds[k-1]);
      }
      const entered=got.map(i=>move(i,'bf',{c:p.i,tap:1})).filter(Boolean);
      shuffle(p.lib);
      log(p.i,`${sn}: ${group(entered.map(i=>card(i).n))||'no land'}${entered.length?' enters tapped':''}.`,'q');
      for(const i of entered)etb(i);
      break;
    }
    case'vow':{ // each player keeps one creature with a vow counter; it can't attack p while it has one
      const kept=[];
      for(const q of apnapSeats().map(k=>G.players[k])){
        const L=q.bf.filter(i=>card(i).cr);
        if(!L.length)continue;
        const best=L.reduce((a,b)=>val(b)>val(a)?b:a);
        kept.push(L[rulePick(q,['vow',src.id,L.map(i=>i.id)],sn+' — keep one creature',L.map(i=>card(i).n+' ('+pow(i)+'/'+tou(i)+')'),L.indexOf(best),null,L.map(cardChoice))]);
      }
      for(const i of kept){put(i,'vow',1);(i.nay??=[]).push({p:p.i,k:'vow'})}
      const gone=all().filter(i=>card(i).cr&&!kept.includes(i));
      together(()=>{for(const i of gone)if(byId(i.id))sacr(i)});
      log(p.i,`${sn}: each player keeps one creature.`,'q');
      break;
    }
    case'shuffleGY':{
      const q=a[0]==='T'?G.players[f.tf]:p;
      if(!q||q.dead||q!==p&&pHx(q))break;
      const self=a[1]==='self'?byId(src.id):null;
      for(const i of [...q.gy])move(i,'lib',{force:1});
      if(self){move(self,'lib',{force:1});if(self.o!==q.i)shuffle(G.players[self.o].lib)}
      shuffle(q.lib);break}
    case'lookHand':{ // CR 701 (reveal, look at): only this player sees the cards, the log just says that it happened
      const q=G.players[f.tf];
      if(!lookHandOk(p,f,q))break;
      log(p.i,`${sn}: ${me} ${vai(p)?'looks':'look'} at ${q===p?(vai(p)?'their own':'your own'):nm(q)==='you'?'your':q.name+'’s'} hand.`,'q');
      if(q!==p)rulePick(p,['lookHand',src.id,q.i],sn,['Continue'],0,{seat:q.i,names:q.hand.map(i=>card(i).n).sort()});
      break}
    case'gsh':for(const i of [...L()]){move(i,'lib',{force:1})}shuffle(p.lib);break;
    case'hw':playHidden(f,p,src,it,sn);break; // free-casting.js
    case'lx':for(const i of p.ex.filter(i=>i.av===src.id)){log(p.i,`${sn} reveals ${card(i).n}.`);if(card(i).cr)hurt(p,card(i).cmc,sn)}break;
    case'mld':{const q=p.bf.find(i=>i.k===a[0].replace(/‚/g,',')&&i.o===p.i),i=byId(src.id);if(!q||!i)break;const m={id:q.id,k:q.k,o:q.o,c:q.o};if(q.cmd)m.cmd=1;p.bf.splice(p.bf.indexOf(q),1);p.ex.push(m);i.mel=m.id;i.f=1;i.tap=a[1]==='a'?1:0;i.p1=a[1]==='a'?0:(i.p1||0)+(q.p1||0);if(a[1]==='a'&&G.cb)G.cb.atks=G.cb.atks.filter(x=>x.id!==q.id);log(p.i,`${card(q).n} and ${sn} meld into ${card(i).n}.`,p.i!==HU?'bad':'good');if(a[1]==='a')queue(p,i,fl(i,'e'));break}
    case'cn':{const i=conniver(f,src,t,X,it);if(i||!a[1])connive(i,N(a[0]),p,sn);break}
    case'hnd':chooseFromHand(f,p,src,X,it,N,sn);break;case'dhd':discardAndDraw(f,p,X,it,sn);break;case'vil':villainous(f,p,src,it,sn);break;case'gdc':discardGreatest(f,p,X,it,sn);break;
    case'kp':for(const q of foes(p)){const keep=new Set();for(const y of'caepl'){const b=q.bf.filter(i=>matches(i,y)).sort((x,z)=>val(z)-val(x))[0];if(b)keep.add(b.id)}const R=q.bf.filter(i=>!keep.has(i.id));if(q.ai)for(const i of R){if(byId(i.id))sacr(i)}else if(R.length&&!sacrificeBanned(q))G.prompts.push({t:'sac',h:q.i,n:R.length,ts:'caepl',s:sn});log(p.i,`${sn}: ${nm(q)==='you'?'You keep':q.name+' keeps'} only one permanent of each type.`,q.i?'':'bad')}break;
    case'kb':for(const q of alive()){const C=q.bf.filter(i=>matches(i,a[0])).sort((x,z)=>val(z)-val(x));if(C.length<2)continue;if(q.ai)for(const i of C.slice(1))strike(i,a[1],p,it||src,null);else G.prompts.push({t:'keep',h:q.i,n:1,ts:a[0],m:a[1],s:sn})}log(p.i,`${sn}: each player keeps only one.`,'bad');break;
    case'rg':{const L=rgWho(f,p,src,t,X);for(const i of L)i.rg=(i.rg||0)+1;if(L.length)log(p.i,`${group(L.map(i=>card(i).n))} ${L.length>1?'have':'has'} a regeneration shield.`,'q');break}
    case'cty':break;case'vt':voteRun(p,src,a,sn);break;case'vtp':vtpRun(p,src,a,sn);break;case'vtc':{const v=G.vt?.[a[0]];if(!v)break;const k=1+stat(p,'vx').length;if(t&&t.c!==v.p&&fit(t,v.F,G.players[v.p])){v.V[t.id]=(v.V[t.id]||0)+k;v.L.push(`${p.name}: ${card(t).n}${k>1?' ×'+k:''}`)}if(--v.n<=0){delete G.vt[a[0]];if(!Object.keys(G.vt).length)delete G.vt;vtpEnd(v)}break}
    case'cbt':combatOrder(f,p,t,src,X,it,sn);break;
    case'oac':ownChoice(f,p,src,X,it,sn);break;
    case'gd':{const L=gdWho(f,p,src,t,X,it);X.gdn=L.length;X.gdl=L.map(i=>i.id);X.gdw=L.reduce((s,i)=>s+Math.max(0,pow(i)),0);for(const i of L)goadFor(i,p.i,src,a[4]);if(L.length)log(p.i,`${sn} goads ${group(L.map(i=>card(i).n))}.`,'q');break}
    case'shc':{const i=t||p.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0];if(i){put(i,'shield',1);log(p.i,`${card(i).n} gets a shield counter.`,'q')}break}
    case'dtd':{ // on the target chosen before
      const i=X.tg&&!X.tgGone&&byId(X.tg.id);
      const later={t:G.turns,m:a[0],p:p.i,s:{id:src.id,objectId:src.objectId,k:src.k,...(src.k0!=null&&{k0:src.k0}),...(src.f&&{f:1}),o:src.o,c:p.i},fx:a.slice(1)};
      if(i&&(i.objectId??0)===(X.tg.objectId??i.objectId??0))(i.dtd??=[]).push(later);
      // the damage or -N/-N of this same spell has finished it off already: the ability was there in time
      else if(X.tg&&!X.tgGone&&where(X.tg.id)?.z!=='bf')laterDeath([later],G.players[X.tg.c]||p,{...X.tg},where(X.tg.id)?.z!=='ex');
      break;
    }
    case'wyd':{ // requests 336 and 337: "EFFECT. When you do, …" is a trigger of its own, and its targets are chosen only now
      const own=byId(src.id),same=own&&(own.objectId??0)===(src.objectId??own.objectId??0);
      const done={m:(X.ml||[]).length>0,b:!!same&&ctMore(own,'p1',1)>0,x:!!X.leftSource}[a[0]]??true;
      if(!done)break;
      const {tg,tl,tgGone,lostSource,spellZone,leftSource,...known}=X,g=G.nid++;
      (G.cx??={})[g]=structuredClone(known);
      const {tgs,repeated,db,...event}=it||{};
      queue(p,{...src},a.slice(1).map(x=>({...pfx('wy'+sh2(x))})),{...event,g,...(src.once&&{db:1})});
      break;
    }
    case'gyx':{ // J: exile the card of the creature that died; X: every card in its controller's graveyard
      if(a[0]==='X'){const q=whoP('X',p,f,it)[0];if(!q)break;const L=[...q.gy];together(()=>{for(const i of L)move(i,'ex')});if(L.length)log(p.i,`${sn}: ${nm(q)==='you'?'your':q.name+'’s'} graveyard is exiled.`);break}
      const w=it?.subj?.id!=null&&where(it.subj.id);
      if(w&&w.z==='gy'){log(p.i,`${sn}: ${card(w.c).n} is exiled.`);move(w.c,'ex')}
      break;
    }
    case'pst':for(const q of whoP(a[0],p,f,it)){
      (q.pst??=[]).push({f:a[1],...(a[1]==='k'&&{c:a[3]}),...(a[2]==='n'?{n:1}:a[2]==='r'?{}:{t:G.turns})});
      const has=vai(q)||G.net?q.name+' has':'You have',can=vai(q)||G.net?q.name:'You';
      const T={k:has+' protection from '+flTxt(a[3]||''),e:has+' protection from everything',h:has+' hexproof',l:(vai(q)||G.net?q.name+'’s':'Your')+' life total can’t change',n:can+' can’t lose life',z:can+' can’t gain life',g:can+' can’t lose the game',m:'Damage can’t bring '+(vai(q)||G.net?q.name:'you')+' below 1 life'};
      log(p.i,`${sn}: ${[...a[1]].map(k=>T[k]).join(', ')}${a[2]==='n'?' until '+(vai(q)||G.net?'that player’s':'your')+' next turn':a[2]==='r'?' for the rest of the game':' this turn'}.`,'q');
    }break;
    case'lsg':{ // all of them at the same time
      const L=whoP(a[0],p,f,it).filter(q=>!q.dead&&(!a[1]||losesGame(p,f,q)));
      for(const q of L)if(cantLose(q))log(q.i,`${vai(q)?q.name:'You'} can’t lose the game now.`,'q');else lose(q,sn,true);
      if(L.some(q=>q.dead))checkWinners(sn);
      break;
    }
    case'lse':{ // life totals become a number; all numbers are known before the first one changes
      const L=whoP(a[0],p,f,it).map(q=>[q,n??num(perPlayer(a[1])?a[1].slice(5):a[1],perPlayer(a[1])?q:p,it)??q.life]);
      for(const[q,k]of L){setLife(q,k,sn,p.i);log(p.i,`${sn}: ${vai(q)||G.net?q.name+' is':'you are'} at ${q.life} life.`,q.i===HU&&p.i!==HU?'bad':'q')}
      break;
    }
    case'lsx':{ // exchange life totals: nothing happens if one of them can't change that way (CR 701.12)
      const q=whoP(a[0],p,f,it)[0];
      if(!q||q===p||q.dead||q.life===p.life)break;
      const [lo,hi]=q.life<p.life?[q,p]:[p,q],x=lo.life,y=hi.life;
      if(noGain(lo)||lifeFixed(hi)||G.players.some(z=>stat(z,'ngl').some(({f:g})=>g.a[0]==='A'||z!==lo)))break;
      setLife(lo,y,sn,p.i);setLife(hi,x,sn,p.i);
      log(p.i,`${sn}: ${nm(p)} and ${nm(q)} exchange life totals (${p.life} and ${q.life}).`,q.i===HU?'bad':'q');
      break;
    }
    case'lk':p.lk=1;log(p.i,`${sn}: life totals can’t change this turn.`);break;
    // "Each player may …" / "each opponent may …" (request 103): epm,WHO,GROUP,OP,args… asks every living player of WHO
    // (A each player, O each opponent) in turn order from the active player (CR 101.4). A yes applies the inner
    // effect with that player as "you" (Y). Instructions with the same GROUP share one answer per player, so
    // "may discard their hand and draw seven cards" is one question. The computer answers with its own score.
    case'epm':{const who=a[0],grp=a[1]||'0',e={tr:f.tr,op:a[2],a:a.slice(3)};
      const seats=apnapSeats().filter(k=>who!=='O'||k!==p.i);
      // the answers of one resolution (it.g), kept in G so the later instructions of the same spell see them
      const key=src.id+':'+(it.g??''),M=(G.epm?.k===key?G.epm:(G.epm={k:key,a:{}})),memo=M.a[grp]??={};
      // an effect with its own choice: a person handles it by hand (a manual task), a computer player decides itself
      if(!EPM_T[e.op]){const txt=`Each ${who==='O'?'opponent':'player'} may: ${e.op} ${e.a.join(' ')}. Do it by hand if you want to.`;
        for(const k of seats){const q=G.players[k];if(q.dead)continue;
          if(!q.ai)q.tr.push({id:G.nid++,s:src.id,n:sn,src:{...src},f:{tr:'S',op:'?',a:[txt]},it:{}});
          else if(fxScore(q,e,{...it,id:src.id})>0)apply0(e,q,src,undefined,{...it,epmSeat:k})}
        break}
      const what=EPM_T[e.op](e.a);
      // a computer player scores the whole group (discard your hand AND draw seven) and never draws its library empty
      const group=card(src).fx.filter(x=>x.op==='epm'&&x.tr===f.tr&&(x.a[1]||'0')===grp&&x.a[0]===who).map(x=>({tr:f.tr,op:x.a[2],a:x.a.slice(3)}));
      const aiYes=q=>{const draw=group.filter(x=>x.op==='D').reduce((n,x)=>n+(num(x.a[0],q)||0),0);
        if(draw&&q.lib.length<=draw)return false;
        // its own cards: what it throws away (hand value of the actual cards) against what it draws (the average
        // value of its library, not its order); life is worth a little, milling a little less than nothing
        const hand=q.hand.map(i=>hv(q,i)).sort((x,y)=>x-y),avg=q.lib.length?q.lib.reduce((t,i)=>t+hv(q,i),0)/q.lib.length:0;
        let v=draw*avg;
        for(const x of group){const n=num(x.a[0],q)||0;
          if(x.op==='Q')v-=x.a[0]==='9'?hand.reduce((t,h)=>t+h,0):hand.slice(0,n).reduce((t,h)=>t+h,0);
          if(x.op==='H')v+=n*.3;if(x.op==='I')v-=n*.05}
        return v>.5};
      for(const k of seats){const q=G.players[k];if(q.dead)continue;
        if(memo[k]==null){const fb=aiYes(q)?0:1;
          memo[k]=rulePick(q,['epm',src.id,grp,k],`${sn}: you may ${what}.`,['Yes','No'],fb)===0?1:0;
          log(q.i,`${q.name} ${memo[k]?'does':'doesn’t'}: ${what}.`,'q')}
        if(memo[k])apply0(e,q,src,undefined,{...it,epmSeat:k})}
      break}
    // Request 224: epl,WHO,COND,MODE,FX,YES,NO. Every player of WHO for whom COND is true ("who controls …", seen by that player)
    // follows FX as "you", in turn order from the active player (CR 101.4). MODE m: each of them may; everyone answers before
    // anything happens. YES runs for each player who did, NO for each who didn't (mode m) or couldn't. A ^ before
    // YES or NO: the controller of the ability follows it, once per such player; a ~ before NO: only opponents count.
    // Further WHO: T a target player, c an opponent you choose, Z the controller of the target, G the controller of each permanent that
    // this effect destroyed or exiled (once per permanent). MODE b: you and that player, n: every player other than that one. FX: effects with @ for commas, joined by &&.
    case'epl':{
      // a seventh argument repeats the whole process that many times (Torment of Hailfire)
      if(a[6]){const z=Math.min(200,num(a[6],p,it)||0);for(let k=0;k<z&&!G.over&&foes(p).length;k++)apply0({...f,a:a.slice(0,6)},p,src,undefined,{...it,g:`${it.g??0}.${k}`});break}
      const[who,C,mode='',F,Y,Z]=a,ALT=F.split('||').map(eplFx),L=ALT[0],how=new Map(),I={...it,epl:1,sid:src.id};it=I;
      const foe=who==='c'?[chooseFoe(p,src,it,sn,'do you choose')].filter(Boolean):null;
      const W0=who==='G'?cxo(it).gone?.map(k=>G.players[k])||[]:foe||whoP(who,p,f,it),W=(mode.includes('n')?alive().filter(q=>!W0.includes(q)):mode.includes('b')?[p,...W0]:W0).filter(q=>!q.dead);
      const S=apnapSeats().map(k=>G.players[k]).flatMap(q=>W.filter(x=>x===q)).filter(q=>!C||cond(C,q,src,it));
      const did=[],not=[];
      const good=(q,L)=>L.reduce((s,e)=>s+eplWorth(q,e,{...it,id:src.id}),0);
      const each=(s,q)=>{if(!s)return;const mine=s[0]==='^';eplRun(eplFx(mine?s.slice(1):s),mine?p:q,src,mine&&ALT.length&&mode.includes('u')?{...I,xc:q.i}:I,sn,p)};
      for(const q of S){
        // MODE u, "… unless that player A or B": the ways to pay are separated by ||, whoever pays none of them gets NO
        if(mode.includes('u')){
          const O=ALT.filter(A=>A.every(e=>eplCan(q,e,it)&&(!/^[EQk]$/.test(e.op)||eplAll(e)||eplPool(q,e,it).length>=(+e.a[0]||1)))),no=eplFx(Z.replace(/^\^/,'')),worst=Z[0]==='^'?-lifeLossWorth(q,no[0].a[0]):good(q,no);
          let best=O.length;O.forEach((A,k)=>{const v=good(q,A);if(v>(best<O.length?good(q,O[best]):worst))best=k});
          const T=O.map(A=>A.map(e=>eplText(q,e,it)).join(' and ')),k=O.length?rulePick(q,['epl',src.id,it.g??0,q.i],`${sn}: you may ${T.join(' or ')}.`,[...T.map(t=>t[0].toUpperCase()+t.slice(1)),'No'],best):0;
          if(O[k]){how.set(q,O[k]);did.push(q)}else not.push(q);
          continue;
        }
        const can=L.some(e=>eplCan(q,e,it));let yes=can;const may=mode.includes('m');
        if(may&&can){
          // a computer weighs its own gain, what a refusal costs it and what a yes gives to an opponent
          const v=good(q,L)-(Z&&!/^~?\^/.test(Z)?good(q,eplFx(Z.replace('~',''))):0)-(Y&&Y[0]==='^'&&q!==p?good(p,eplFx(Y.slice(1)))/Math.max(1,alive().length-1):0)+(Y&&Y[0]!=='^'?good(q,eplFx(Y)):0)+(Y==='^enx@u'?untapWorth(q,src):0);
          yes=rulePick(q,['epl',src.id,it.g??0,q.i],`${sn}: you may ${L.map(e=>eplText(q,e,it)).join(' and ')}.`,['Yes','No'],v>.3?0:1)===0;
        }
        if(may)log(q.i,`${sn}: ${q.name} ${yes?'accepts':'declines'}.`,'q');
        (yes?did:not).push(q);
      }
      for(const q of did)eplRun(how.get(q)||L,q,src,I,sn,p);
      for(const q of did)each(Y,q);
      for(const q of not)if(Z?.[0]!=='~')each(Z,q);else if(q!==p)each(Z.slice(1),q);
      break}
    // "Reveal the top N cards of your library. An opponent chooses K of them. Put those cards into ZA and the rest into ZB"
    // (request 104): ocr,N,K,ZA,ZB with zones h hand, g graveyard, e exile, t top of the library (stay), b bottom.
    // You choose the opponent (CR 800.4 for "an opponent"), that player chooses the cards; both through rulePick,
    // so online play replays them and only the asked seat sees the question. The revealed cards are public.
    // Two piles from the top of your library (request 104): pile,N,SEP,ZA,ZB. SEP o: an opponent separates the cards
    // and you choose the pile for ZA (Fact or Fiction); SEP y: you separate and an opponent chooses the pile for ZA
    // (Steam Augury). N is a number, X or X+1. Every card is put into pile 1 or 2 by a rulePick of the separating
    // player, the pile choice is one more; online play replays them and only the asked seat sees each question.
    case'pile':{const n=a[0]==='X'?+(it.x||0):a[0]==='X+1'?+(it.x||0)+1:+a[0]||5,T=p.lib.slice(0,n);if(!T.length)break;
      const Z={h:'hand',g:'gy',e:'ex',b:'lib'},ZA=a[2]||'h',ZB=a[3]||'g',rv=`${p.name} reveals ${T.map(i=>card(i).n).join(', ')}`;log(p.i,`${sn}: ${rv}.`);
      const o=chooseFoe(p,src,it,sn,a[1]==='y'?'chooses a pile':'separates the cards',rv);if(!o)break;

      const sep=a[1]==='y'?p:o,cho=a[1]==='y'?o:p,v=i=>hv(p,i);
      // computer split: the opponent puts the best card alone, you balance the piles by value
      const srt=T.slice().sort((x,y)=>v(y)-v(x)),auto=new Map();
      if(sep===o)srt.forEach((i,j)=>auto.set(i,j?1:0));
      else{let s0=0,s1=0;for(const i of srt){if(s0<=s1){auto.set(i,0);s0+=v(i)}else{auto.set(i,1);s1+=v(i)}}}
      const P=[[],[]];
      const val=L=>L.reduce((s,i)=>s+v(i),0),lbl=L=>L.length?L.map(i=>card(i).n).join(', '):'nothing';
      T.forEach((i,j)=>P[rulePick(sep,['pile',src.id,it.g,j],`${sn}: ${rv}. Separate them into two piles (so far pile 1: ${lbl(P[0])}; pile 2: ${lbl(P[1])}). ${card(i).n} goes to`,['Pile 1','Pile 2'],auto.get(i),null,[cardChoice(i),cardChoice(i)],rv)].push(i));
      const best=val(P[1])>val(P[0])?1:0,fb=cho===p?best:1-best;
      const w=rulePick(cho,['pile-pick',src.id,it.g],`${sn}: choose the pile that goes to ${({h:'the hand',g:'the graveyard',e:'exile',b:'the bottom of the library'})[ZA]}.`,[`Pile 1: ${lbl(P[0])}`,`Pile 2: ${lbl(P[1])}`],fb,null,null,`${rv}. Pile 1: ${lbl(P[0])}; pile 2: ${lbl(P[1])}`);
      log(cho.i,`${cho.name} chooses pile ${w+1} (${lbl(P[w])}).`);
      for(const i of P[w])move(i,Z[ZA],{force:1});for(const i of P[1-w])move(i,Z[ZB],{force:1});
      break}
    case'ocr':{const T=p.lib.slice(0,+a[0]||1),K=Math.min(+a[1]||1,T.length),ZA=a[2]||'h',ZB=a[3]||'g';if(!T.length)break;
      const Z={h:'hand',g:'gy',e:'ex',t:'top',b:'lib'},V={h:1,t:.8,g:.15,b:.1,e:0},names=T.map(i=>card(i).n);
      const rv=`${p.name} reveals ${names.join(', ')}`;log(p.i,`${sn}: ${rv}.`);
      const q=chooseFoe(p,src,it,sn,'chooses',rv);if(!q)break;
      // the opponent's own pick: the cards that help you least where they go
      const gain=i=>hv(p,i)*(V[ZA]-V[ZB]),left=T.slice(),pick=[];
      for(let j=0;j<K;j++){const best=left.reduce((m,i)=>gain(i)<gain(m)?i:m,left[0]);
        const n=rulePick(q,['ocr',src.id,it.g,j],`${sn}: ${rv}. Choose ${K-j>1?'a card':'the card'} that goes to ${({h:'the hand',g:'the graveyard',e:'exile',t:'the top of the library',b:'the bottom of the library'})[ZA]}${pick.length?` (chosen: ${pick.map(i=>card(i).n).join(', ')})`:''}.`,left.map(i=>card(i).n),left.indexOf(best),null,left.map(cardChoice),rv);
        pick.push(left.splice(n,1)[0])}
      log(q.i,`${q.name} chooses ${pick.map(i=>card(i).n).join(', ')}.`);
      for(const i of pick)if(ZA!=='t')move(i,Z[ZA],{force:1});
      for(const i of (ZB==='t'?[]:left))move(i,Z[ZB],{force:1});
      break}
    case'tx':{const q=G.players[it.subj?.c??it.xc??-1],k=N(a[0]),e={tr:f.tr,op:a[1],a:a.slice(2)};if(!q||q.dead)break;if(q.ai){const pl=planPay(q,{g:k,pips:[],x:0});if(pl&&rnd()<(G.round<5?.3:.55)){doPay(q,pl);log(q.i,`${q.name} pays ${k} for ${sn}.`,'q')}else apply(e,p,src,undefined,it)}else G.prompts.push({t:'tax',h:q.i,n:k,s:sn,p:p.i,src:{...src},f:e,it:{...it}});break}
    case'dm':demonstrate(f,p,src,X,it,sn);break;
    // "Search your library for exactly two cards not named ~ that have different names. An opponent chooses one of them for your hand, the other goes to the graveyard."
    case'brd':{
      const V=startSearch(p,sn),got=[];if(!V)break;
      for(let k=0;k<2;k++){
        const L=V.look().filter(i=>card(i).n!==sn&&!got.some(x=>card(x).n===card(i).n)),before=new Map(p.lib.map(i=>[i.id,i]));
        const i=findCard(p,V,L,sn,[src.id,k],true,L=>[...L].sort((x,y)=>hv(p,y)+card(y).cmc-hv(p,x)-card(x).cmc)[0]);
        if(!i)break;
        if(i!=='exiled')got.push(i);else for(const [id,c] of before)if(!p.lib.some(x=>x.id===id))got.push(c);
      }
      if(!V.by&&got.length===2){ // "exactly two … If you do"
        const o=chooseFoe(p,src,it,sn,'chooses the card for your hand');
        const C=[...got].sort((x,y)=>hv(p,x)+card(x).cmc-hv(p,y)-card(y).cmc),h=C[rulePick(o,['brd',src.id],`${sn}: which card goes to ${p.name}’s hand? The other one goes to the graveyard.`,C.map(i=>card(i).n),0,null,C.map(cardChoice))];
        log(p.i,`${sn}: ${card(h).n} goes to ${vai(p)?p.name+'’s':'your'} hand, ${card(C.find(i=>i!==h)).n} to the graveyard.`);
        for(const i of got)move(i,i===h?'hand':'gy',{force:1});
      }
      shuffle(p.lib);break}
    case'bra':for(const q of foes(p)){const ty=tl({...it.sac,t:it.sac?.t||'',cr:/Creature/.test(it.sac?.t||''),land:/Land/.test(it.sac?.t||''),loy:/Planeswalker/.test(it.sac?.t||'')?1:null}),C=q.bf.filter(i=>[...tl(card(i))].some(x=>ty.includes(x))).sort((x,y)=>val(x)-val(y)).slice(0,sacrificeBanned(q)?0:1)[0];if(q.ai){if(C&&val(C)<1.3){log(q.i,`${q.name} sacrifices ${card(C).n}.`,'q');sacr(C)}else{hurt(q,2,sn,0,false,p.i);draw(p,1)}}else if(C)G.prompts.push({t:'bra',h:q.i,s:sn,p:p.i,ty});else{hurt(q,2,sn,0,false,p.i);draw(p,1)}}log(p.i,`${sn}: whoever sacrifices nothing loses 2 life.`);break;
    case'ox':for(let k=N(a[0]);k-->0;){const P=numAI(a[2],p,it),Q=numAI(a[3],p,it),ix=+a[1];const i=tokEx(p,ix,P,Q,a[4],a[5],a[6]==='a');if(i){X.tok=i.id;log(p.i,`${me} ${vai(p)?'creates':'create'} ${card(i).n} ${P}/${Q}.`)}}break;
    case'bru':{const i=t||p.bf.filter(isTok).sort((x,y)=>val(y)-val(x))[0];if(!i)break;for(const o of p.bf.filter(isTok))if(o!==i){for(const k of['t','cu','k','f','bp','bq','ac','acp','tk'])delete o[k];for(const k of['t','cu','k','f','bp','bq','ac','acp','tk'])if(i[k]!=null)o[k]=i[k]}log(p.i,`${sn}: all your tokens become ${card(i).n}.`.replace('your',vai(p)?'':'your'));break}
    case'crf':{const c=(f.tg!=null?where(f.tg)?.c:null)||p.gy.filter(i=>fit(i,a[0],p)).sort((x,y)=>val(x)-val(y))[0]||p.bf.filter(i=>fit(i,a[0],p)&&i.id!==src.id).sort((x,y)=>val(x)-val(y))[0],i=byId(src.id);if(!c||!i)break;log(p.i,`${sn}: ${card(c).n} is used as crafting material.`);move(c,'ex',{force:1});const r=(move(i,'ex',{force:1}),where(i.id));if(r){const x=move(r.c,'bf',{c:p.i,f:1});if(x)etb(x)}break}
    case'cwp':{const q=G.players[X.tg?.o??X.tg?.c??-1];if(!q)break;shuffle(q.lib);const i=q.lib[0];if(i){log(p.i,`${sn}: ${nm(q)==='you'?'You reveal':q.name+' reveals'} ${card(i).n}.`);if(card(i).perm){const r=move(i,'bf',{c:q.i});if(r)etb(r)}}break}
    case'atl':{const s=byId(src.id);if(a[0]==='S'){const o=enteredHost(s,it.subj);if(o)attach(s,o);break}const i=byId(X.tok),o=a[0]==='J'?byId(it.subj?.id):s;if(i&&o)attach(o,i);break}
    case'wc':{const C=p.gy.filter(i=>!card(i).land),i=C.length&&pick(C);if(!i)break;log(p.i,`${sn} exiles ${card(i).n} at random and copies it.`);move(i,'ex',{force:1});if(!K(card(i),'C','S').length)castCopy(p,i.k);break}
    case'cpa':for(const i of p.bf.filter(i=>fit(i,a[0],p))){if(p.bf.length>80)break;const y={id:G.nid++,o:p.i,c:p.i,tk:1,eot:a[1],kx:a[2]};if(i.t!=null)y.t=i.t;else{y.k=i.k;if(i.f)y.f=1}p.bf.push(y);etb(y)}log(p.i,`${sn} copies everything that matches.`);break;
    case'nx':p.nx=1;log(p.i,`${sn}: the next spell costs less.`,'q');break;
    case'xt':{const i=p.lib[0];X.exiledMV=i?card(i).cmc:0;if(i){recordExile(X,i);move(i,'ex',{force:1});log(p.i,`${sn} exiles ${card(i).n}.`,'q')}break}
    case'xi':for(const q of whoP(a[1],p,f,it)){const k=N(a[0]);for(let j=0;j<k&&q.lib.length;j++){X.exiledMV=card(q.lib[0]).cmc;recordExile(X,q.lib[0]);move(q.lib[0],'ex',{force:1})}log(p.i,`${sn}: ${k} cards of ${vnm(q)} exiled.`,q.i?'':'bad')}break;
    case'tsh':for(const q of foes(p)){let s=0,k=0;while(q.lib.length&&s<20){s+=card(q.lib[0]).cmc;k++;move(q.lib[0],'ex',{force:1})}log(p.i,`${sn}: ${k} cards of ${vnm(q)} exiled.`,q.i?'':'bad')}break;
    case'sr':{const y=p.tr[0];if(y){p.tr.splice(1,0,{...y,id:G.nid++,f:{...y.f},it:{...y.it}});log(p.i,`${sn} copies the effect of ${y.n}.`)}else log(p.i,`${sn}: none of your effects is waiting right now.`,'q');break}
    case'cs':{const y=a[0]==='e'?G.stack.find(s=>!s.trig&&s.ctr==null&&s.c?.id===it.subj?.id):csPick(p,a[0],src,sn)/* e: the spell of the trigger */;if(y){for(let k=a[1]?N(a[1]):1;k-->0;){G.stack.push({...y,spent:undefined,p:p.i,fx:y.priced?y.fx.map(f=>({...f})):p.ai?aim(p,card(y.c).fx.filter(f=>f.tr==='S'),y):y.p===p.i||y.ann?y.fx:undefined,ok:0,id:G.nid++,c:{...y.c,id:G.nid++},copy:1,sh:0,g:G.nid++});announceCopy(p,G.stack.at(-1));mgc(p,card(y.c));log(p.i,`${sn} copies ${card(y.c).n}.`)}}else log(p.i,`${sn}: no matching spell of yours on the stack.`,'q');break}
    // cpy[,N]: whoever follows this copies the spell that is resolving and may choose new targets (Chain of Vapor, Sevinne's Reclamation). A copy wasn't cast.
    case'cpy':copyResolving(p,src,N(a[0]||'1'),sn);break;
    case'cq':{const k=N(a[0]),y=G.stack.find(s=>s.c.id===src.id);for(let j=0;j<k&&y;j++)G.stack.push({...y,spent:undefined,id:G.nid++,c:{...y.c,id:G.nid++},copy:1,sh:1,g:G.nid++}),announceCopy(p,G.stack.at(-1)),mgc(p,card(y.c));if(k&&y)log(p.i,`${sn} is copied ${k}×.`);break}
    case'ben':{const B=foes(p).map(q=>q.bf.filter(i=>card(i).cr).sort((x,y)=>pow(y)-pow(x))[0]).filter(Boolean);if(!B.length)break;const b=[...B].sort((x,y)=>val(y)-val(x))[0],y={id:G.nid++,o:p.i,c:p.i,tk:1,sick:1,objectId:nextObject(),copyColor:'',copyType:'Eldrazi',prt:1,bp:B.reduce((s,i)=>s+pow(i),0),bq:B.reduce((s,i)=>s+tou(i),0)};if(b.t!=null)y.t=b.t;else{y.k=b.k;if(b.f)y.f=1}p.bf.push(y);log(p.i,`${sn}: copy of ${card(y).n} as ${y.bp}/${y.bq}.`);etb(y);break}
    case'cla':clash(f,p,src,X,it,sn);break;
    case'ltk':lookTop(f,p,src,X,it,N,sn);break;
    case'kin':kinship(f,p,src,it,sn);break;
    case'rop':randomAttack(f,p,src,sn);break;
    case'ctm':controlByCount(f,p,src,it,sn);break;
    case'lpw':weakest(p,src,it,sn);break;
    case'lt1':lookOne(f,p,src,X,it,N,sn);break;
    case'coin':flipCoins(f,p,src,X,it,N,sn);break;
    case'die':rollDice(f,p,src,X,it,N,sn);break;
    case'an':{const i=byId(src.id);if(!i)break;const[P,Q]=a[0].split('/');animatePermanent(i,[P,Q,a[1]||'',a[2]||'',...(a[3]?[a[3]]:[])].join('~'));log(p.i,`${card(i).n} becomes a ${P}/${Q} creature until end of turn.`);break}
    case'gr':for(const i of p.bf)if(fit(i,a[0],p))(i.gx??=[]).push(sh2(a[1]));log(p.i,`${sn}: ${a[0]||'Your cards'} gain an ability until end of turn.`);break;
    case'hi':{const i=t||(a[1]==='Z'?byId(X.tg?.id):p.ai?p.bf.filter(x=>canAtk(x)).sort((x,y)=>pow(y)-pow(x))[0]:null);if(i)(i.gx??=[]).push('h:D,'+(a[0]||'@')+',Y',...(a[2]?['hW:D,'+(a[0]||'@')+',Y']:[]));break}
    case'fz':if(a[0]==='m'){const i=byId(src?.id);if(i){i.frz=1;log(p.i,`${card(i).n} doesn’t untap during the next untap step.`)}break}if(t||f.auto){if(a[0]!=='n')tapAll([t]);t.frz=1; // a[1]: what can be the target, creatures of others without it (request 290)
     if(a[0]==='s')t.fzb=src.id;log(p.i,`${sn} taps ${card(t).n}, it doesn’t untap next turn.`,t.c?'':'bad')}break;
    case'pt':if(p.ai)for(let k=N(a[0]);k-->0&&p.hand.length;)move(worst(p),'top');else G.prompts.push({t:'top',h:p.i,n:Math.min(N(a[0]),p.hand.length),s:sn});break;
    case'rj':{const i=byId(it.subj?.id);if(i)move(i,'hand');break}
    case'nh':{ // nh: hexproof, nh,s: hexproof and shroud
      G.nohx=p.i;if(a[0]==='s')G.nosh=p.i;
      log(p.i,`${sn}: opposing creatures lose hexproof${a[0]==='s'?' and shroud':''} until end of turn.`);break}
    case'slv':{const i=byId(src.id);if(i&&!i.slv){i.slv=1;log(p.i,`${sn} is solved.`)}break}
    case'ht':p.ht=(p.ht||0)+1;log(p.i,`${sn}: Islands give 1 extra blue mana this turn.`);break;
    case'nu':(G.nu??=[]).push({p:a[3]==='C'?it.ctl??p.i:p.i,f:{op:a[0],a:a.slice(1,3),tr:'S'},src:{...src}});break;
    // delayed until your next upkeep (u) or your next main phase (m); an amount from the countered spell is fixed now (request 230)
    case'dly':{const b=a.slice(2).map(x=>/^T([mpt]|paid)$/.test(x)?''+(num(x,p,it)||0):x);(G.dly??=[]).push({p:p.i,w:a[0],f:{op:a[1],a:b,tr:'S'},src:{...src}});break}
    // pay or lose the game (the Pacts)
    case'pct':{const c=parseCost(a[0]);c.cmc??=c.g+c.pips.length;
      if(p.ai){const pl=planPay(p,c);if(pl){doPay(p,pl);log(p.i,`${p.name} pays for ${sn}.`,'q')}else lose(p,sn)}
      else G.prompts.push({t:'due',h:p.i,id:src?.id??-1,c,s:sn,w:'Upkeep',lose:1});break}
    case'vz':p.vz=(p.vz||0)+1;log(p.i,`${sn}: when you gain life this turn, opponents lose that much.`);break;
    case'lvu':{const i=byId(src.id);if(i){i.lv=(i.lv||1)+1;log(p.i,`${sn} is now level ${i.lv}.`);queue(p,i,fl(i,'lu'+i.lv))}break}
    case'wl3':for(const q of foes(p))if(q.lost)hurt(q,q.lost,sn,0,false,p.i);break;
    case'wld':{const k=Math.min(n??99,it.amt||0,avail(p)),pl=k>0&&planPay(p,{g:k,pips:[],x:0});if(pl){doPay(p,pl);draw(p,k);log(p.i,`${sn}: ${k} paid, ${k} drawn.`)}break}
    case'dbl':{const i=byId(byId(src.id)?.at),q=i?G.players[i.c]:p;log(p.i,`${sn} doubles the life of ${vnm(q)}.`);gain(q,q.life);break}
    case'rwt':{const w=where(src.id);if(w?.z!=='gy')break;const q=f.tf!=null?G.players[f.tf]:top(p),r=move(w.c,'bf',{c:p.i,f:1});if(r){attach(r,{pl:q.i});arrive(r)}break}
    case'bre':{const w=where(src.id);if(w?.z!=='gy')break;if(a[0]==='h'||a[0]==='t'){move(w.c,a[0]==='t'?'top':'hand');break}if(a[0]==='0'){/* t tapped, a attacking as well, c with a +1/+1 counter (c2: two); a[3] J: attached to the creature of the event, only if it can be */const h=a[1]||'',on=a[3]==='J'?byId(it.subj?.id):a[3]==='Z'?byId(X.tg?.id):null;if(a[3]&&!(on&&canHold(on,w.c)))break;const r=move(w.c,'bf',{c:p.i,tap:h.includes('t')?1:0});if(r){if(a[2]==='f')rawC(r,'finality',1);if(h.includes('c'))put(r,'p1',+(h.match(/c(\d+)/)?.[1]||1));if(h.includes('a'))joinAttack(p,[r],it,src);etb(r,on?{host:on}:{})}}else(G.blk??=[]).push({id:src.id,c:p.i});break}
    case'nv':{const s=byId(src.id),h=byId(s?.at);if(!s||!h)break;const q=G.players[h.c];s.at=null;log(p.i,`${card(h).n} is sacrificed (${sn}).`,h.c?'':'bad');sacr(h);const y=q.bf.filter(i=>(card(i).cr||card(i).land)&&!card(i).fx.some(f=>f.op==='xx')).sort((x,z)=>p.ai?val(z)-val(x):val(x)-val(z))[0];if(byId(s.id)){if(y)attach(s,y);else move(s,'gy')}break}
    case'dev':{const C=f.tgs?f.tgs.map(byId).filter(Boolean):[];const i=byId(X.tok);for(const c of C){sacr(c);if(i)put(i,'p1',+a[0])}break}
    case'kd':{let d=a[1]==='x'?it.x??N('x'):N(a[1]);const C=f.tgs?f.tgs.map(x=>typeof x==='string'?G.players[+x.slice(1)]:byId(x)).filter(Boolean):(()=>{const r=[];let k=d;for(const i of foes(p).flatMap(q=>q.bf).filter(i=>matches(i,a[0])&&!has(i,'X')).sort((x,y)=>val(y)-val(x))){const q=card(i).loy!=null?i.loy:tou(i)-(i.dmg||0);if(q<=k&&q>0){r.push(i);k-=q}}return r})();
      C.forEach((i,j)=>{if(d<=0)return;const q=i.lib?99:card(i).loy!=null?i.loy:Math.max(1,tou(i)-(i.dmg||0)),k=j===C.length-1?d:Math.min(d,q);d-=k;if(i.lib)dmgP(i,k,p,src,sn);else strike(i,'#',p,it,sn,k)});break}
    case'xcb':{if(G.active!==p.i)break;if(a[0]!=='-')for(const a of G.cb?.atks||[]){const i=byId(a.id);if(i&&i.c===p.i)i.tap=0}G.xc=(G.xc||0)+1;if(p.ai){const k=G.tasks.findIndex(t=>t.t==='dmg');G.tasks.splice(k+1,0,{t:'attack',p:p.i})}log(p.i,`${sn}: additional combat phase.`,p.i!==HU?'bad':'');break}
    case'fof':{const T=p.lib.slice(0,+a[0]||5).sort((x,y)=>hv(p,y)-hv(p,x)),A=T.slice(0,1),R=T.slice(1),w=p.ai?(R.reduce((s,i)=>s+hv(p,i),0)>hv(p,A[0]||0)?R:A):f.pile===1?R:A;for(const i of T)move(i,w.includes(i)?'hand':a[1]==='bot'?'lib':'gy',{force:1});log(p.i,`${sn}: ${w.length} to hand, ${T.length-w.length} ${a[1]==='bot'?'to the bottom of the library':'to the graveyard'}.`);break}
    case'thr':{if(a[0]){if(p.ai){const b=p.hand.find(h=>fit(h,a[0],p));if(b)move(b,'gy');else for(let k=2;k-->0&&p.hand.length;)move(worst(p),'gy')}else if(p.hand.length)G.prompts.push({t:'disc',h:p.i,n:Math.min(2,p.hand.length),s:sn+': 2 cards or 1× '+a[0],bl:a[0]});break}if(p.ai){const b=p.hand.find(h=>card(h).t.startsWith('Basic'));if(b&&lands(p)>4)move(b,'gy');else for(let k=2;k-->0&&p.hand.length;)move(worst(p),'gy')}else if(p.hand.length)G.prompts.push({t:'disc',h:p.i,n:Math.min(2,p.hand.length),s:sn+': 2 cards or 1 basic land',bl:1});break}
    case'eh':{const i=byId(src.id);if(i)i.eot='h';break}
    case'obs':{const q=f.tf!=null?G.players[f.tf]:foes(p).sort((x,y)=>y.ex.length-x.ex.length)[0];if(!q)break;for(let j=0;j<4&&q.lib.length;j++)move(q.lib[0],'ex',{force:1});const C=q.ex.filter(i=>card(i).land);for(const i of C){const r=move(i,'bf',{c:p.i});if(r)etb(r)}log(p.i,`${sn}: ${C.length} lands of ${vnm(q)}.`,q.i?'':'bad');break}
    case'plt':case'fts':{const w=where(src.id),i=w?.c;if(!i||w.z==='bf'||w.z==='lib')break;if(w.z!=='ex')move(i,'ex',{force:1});const x=where(src.id);if(x){x.c.xp={p:p.i,t:null,nt:G.turns,fc:f.op==='plt'?'0':a[0],so:f.op==='plt'?1:0,...(f.op==='fts'&&{fo:1})};if(f.op==='fts')x.c.fdx=p.i;else queue(p,{...x.c,c:p.i},fl(x.c,'bpl'))}log(p.i,f.op==='plt'?`${sn} is plotted: it can be cast for free on a later turn.`:`${vai(p)?p.name:'You'} foretell${vai(p)?'s':''} a card.`,'q');break}
    case'adf':{const i=t||byId(src.id);if(i){i.adf=G.turns;log(p.i,`${card(i).n} can attack this turn as though it didn't have defender.`,'q')}break}
    case'slf':selfDamage(f,p,src,it,sn);break;case'gyr':randomReturn(f,p,sn);break;case'jf':joinForces(f,p,src,X,it,sn);break;case'ttr':timeTravel(f,p,src,it,sn);break;case'sxt':suspendExiled(f,p,X,N,sn);break;case'sxh':suspendFromHand(f,p,src,X,it,N,sn);break;
    case'sus':{if(f.tr==='S'){X.spellZone='ex';X.spellSus=+a[0];break} /* the resolving spell itself */const w=where(src.id);const i=w?.c;if(i){move(i,'ex',{force:1});const x=where(src.id);const k=a[0]==='x'?it?.x||0:+a[0];if(x&&k>0)x.c.sus=k;log(p.i,`${sn} is in exile with ${k} time counters.`)}break}
    case'frp': // "Lands you control don't untap during your next untap step", those that come later too (CR 611.2c); A: these permanents now
      if(a[1]==='A'){for(const i of all())if(fit(i,a[0],p))i.frz=1;log(p.i,`${sn}: ${a[0].includes('atkr')?'attacking creatures':'those permanents'} don’t untap next time.`,'q');break}
      for(const q of whoP(a[1],p,f,it)){(q.fru??=[]).push(a[0]);log(p.i,`${sn}: ${nm(q)==='you'?'your':q.name+'’s'} ${a[0].toLowerCase().replaceAll('/','s and ')}s don’t untap during the next untap step.`,q.i===HU?'bad':'q')}
      break;
    case'rgy':{ // N cards at random from your graveyard: to the hand (h) or onto the battlefield (b, t tapped)
      const L=p.gy.filter(i=>fit(i,a[1],p)&&(a[2]==='h'||card(i).perm));
      for(let k=N(a[0]);k-->0&&L.length;){
        const i=L.splice(Math.floor(rnd()*L.length),1)[0],n=card(i).n;
        if(a[2]==='h'){move(i,'hand');log(p.i,`${sn}: ${n} returns to hand at random.`,'q')}
        else{const r=move(i,'bf',{c:p.i,tap:a[2]==='t'?1:0});if(r){if(a[2]==='t')r.tap=1;etb(r);log(p.i,`${sn}: ${n} returns to the battlefield at random.`,'q')}}
      }
      break;
    }
    case'bcp':{ // bcp,FILTER,WHO,UNTIL,EXCEPT,MODE[,WHICH]: a permanent becomes a copy of the target
      // UNTIL t: until end of turn. MODE J: a copy of the trigger's subject, no target. M: every other permanent that fits WHICH becomes the copy.
      const mode=(a[4]||'')[0]||'',me=byId(src.id),w=mode==='J'&&it?.subj?.id!=null?where(it.subj.id):null;
      const o=mode==='J'?w&&(w.z==='bf'||w.z==='gy')?w.c:null:t;
      if(!o)break;
      const L=mode==='M'?all().filter(i=>i!==o&&fit(i,a[5],p)):me?[me]:[];
      // "you may have it become a copy of that creature"
      if(a[4]==='Jm'&&me&&rulePick(p,['becomeCopy',src.id,o.id,G.an],`${sn} — become a copy of ${card(o).n}?`,['Yes','No'],val(o)>val(me)?0:1))break;
      const target={...o,...(o.ct&&{ct:{...o.ct}})},n=card(o).n;let k=0;
      for(const i of L){const was=card(i).n;if(becomeCopy(i,target,f,a[2]==='t',a[3],it)){k++;if(mode!=='M')log(p.i,`${was} becomes a copy of ${n}${a[2]==='t'?' until end of turn':''}.`,i.c===HU?'good':'q')}}
      if(mode==='M')log(p.i,`${sn}: ${k} permanent${k===1?' becomes a copy':'s become copies'} of ${n}${a[2]==='t'?' until end of turn':''}.`,'q');
      if(G.layers||L.some(i=>globalRules.has(i.k)))refreshLayers();
      break;
    }
    case'cln':{const i=byId(src.id),o=t||(p.ai?a[2]!=='t'&&all().filter(x=>x.id!==src.id&&fit(x,a[0],p)).sort((x,y)=>val(y)-val(x))[0]:null);if(!i||!o||i===o)break;
      const embalmed=i.copyNMC;
      copyInto(i,o,a[2]==='e'||a[2]==='t'); // e: until end of turn with haste, t: until end of turn
      if(a[2]==='e')i.copyKW=(i.copyKW||'')+'H';
      if(a[2]==='v')i.copyVehicle=true;
      if(a[1])i.noc=1;
      if(a[4]==='emb'&&embalmed)copyExcept(i,'col:W+t:Zombie+nmc'); // "except if ~ was embalmed …"
      copyExcept(i,a[3],it);
      if(globalRules.has(i.k)||G.layers)refreshLayers();
      if(card(i).loy!=null&&i.loy==null)i.loy=ctMore(i,'loy',+card(i).loy,'',i.c);
      log(p.i,`${sn} becomes a copy of ${card(i).n}.`);
      if(!a[1])entryChoices(p,i,card(i)); // it entered as that copy: a Clone of Meddling Mage names a card, too
      if(!a[1])queue(p,i,fl(i,'e').filter(f=>f.op!=='C'&&f.op!=='cln'),{subj:info(i)});break}
    case'rt':{const y=[...G.stack].reverse().find(s=>s.p!==p.i&&(s.fx||[]).filter(g=>g.tg!=null||g.tf!=null).length===1);if(!y||f.tg==null&&f.tf==null)break;X.tg={mv:card(y.c).cmc,c:y.p};const g=y.fx.find(g=>g.tg!=null||g.tf!=null);g.tg=f.tg;g.tf=f.tf;y.ok=0;log(p.i,`${sn}: ${card(y.c).n} now hits ${f.tg!=null?card(byId(f.tg)).n:nm(G.players[f.tf])}.`,'good');break}
    case'rs':{const k=G.stack.findLastIndex(s=>s.p!==p.i&&!s.trig);if(k>=0){const y=G.stack.splice(k,1)[0];log(p.i,`${sn} returns ${card(y.c).n} to hand.`);if(!y.copy)toZone(y.c,'hand')}break}
    case'spd':p.spd??=1;break;
    // --- Vehicles and transformations
    case'anv':{const L=a[0]==='J'?[byId(it.subj?.id)]:a[0]==='S'?[byId(src.id)]:[t||(p.ai?p.bf.filter(i=>fit(i,a[1]||'Vehicle',p)&&!i.ac&&!i.tap&&!i.sick&&i.id!==src.id).sort((x,y)=>val(y)-val(x))[0]:null)];for(const i of L)if(i){i.ac=1;log(p.i,`${card(i).n} is an artifact creature until end of turn.`,'q')}break}
    case'ana':{const L=a[0]==='A'?p.bf.filter(i=>fit(i,a[1],p)&&!card(i).cr):[t||(p.ai?p.bf.filter(i=>fit(i,a[1],p)&&!card(i).cr&&!i.tap).sort((x,y)=>val(y)-val(x))[0]:null)];for(const i of L)if(i){if(card(i).t.includes('Vehicle')&&a[0]!=='A'){i.ac=1;grantUntilCleanup(i,a[3])}else animatePermanent(i,[...a[2].split('/'),a[3]||'',a[4]||'',...(a[5]?[a[5]]:[])].join('~'))}log(p.i,`${sn}: ${a[0]==='A'?'Your artifacts become':(L[0]?card(L[0]).n:'Nothing')+' becomes'} ${a[2]} until end of turn.`);break}
    case'sdt':if(t){t.sad=G.turns;log(p.i,`${card(t).n} is saddled.`,'q')}break;
    case'mtv':for(const id of G.zxl||[]){const w=where(id);if(w?.z==='ex')w.c.av=X.tok}break;
    case'mlm':{const i=byId(src.id),C=(i?.cwl||[]).map(byId).filter(x=>x&&!card(x).leg&&card(x).cr).sort((x,y)=>val(y)-val(x)),o=C[0];if(!i||!o||i.mlt===G.turns)break;i.mlt=G.turns;copyInto(i,o,true);i.ac=1;i.bp=4;i.bq=3;i.prt=1;i.copyKW=(i.copyKW||'')+'F';log(p.i,`${sn} becomes a 4/3 copy of ${card(o).n} with flying until end of turn.`);break}
    case'ulk':{const i=byId(src.id);if(i&&!i.vr){const c=card0(i),o=c.back||c.front;i.vr='b';log(p.i,`${me} ${vai(p)?'unlocks':'unlock'} ${o.n}.`);queue(p,i,o.fx.filter(g=>g.tr==='ul'),{})}break}
    case'fcl':p.fcl=G.turns;if(a[0]==='L')p.fcll=G.turns;/* L: lands as well */log(p.i,`${sn}: this turn you can ${a[0]==='L'?'play lands and ':''}cast spells from your graveyard.`);break;
    case'xtf':{const w=where(src.id);if(w?.z!=='bf')break;const fz=w.c.f?0:1,o=w.c.o;move(w.c,'ex',{force:1});const x=where(src.id);if(!x)break;const r=move(x.c,'bf',{c:o,...(fz?{f:1}:{})});if(r){log(p.i,`${sn} returns as ${card(r).n}.`,p.i!==HU?'bad':'');etb(r)}break}
    // --- damage and protection
    case'ru':revealUntil(f,p,src,X,it,N,sn);break;
    case'xfc':exileUntil(f,p,src,X,it,N,sn);break;
    case'xpl':exilePlay(f,p,src,X,it,N,sn);break;
    case'xcn':exileCastNow(f,p,src,X,it,N,sn);break;
    case'gcm':massControl(f,p,src,X,it,sn);break;
    case'swc':exchangeControl(f,p,t,src,it,sn);break;
    case'giv':toGiver(f,p,it,sn);break;
    case'gea':massGear(f,p,src,it,X,sn);break;
    case'eqa':attachByEffect(f,p,t,X,it,src,sn);break;
    case'own':returnToOwners(f,p,src);break;
    case'ply':break; // only chooses the player (X.tp)
    case'dnt':giveAway(f,p,t,src,X,it,sn);break;
    case'rva':revealTops(f,p,X,it,sn);break;
    case'rvh':for(const q of whoP(a[0],p,f,it))log(q.i,`${sn}: ${vai(q)?q.name+' reveals':'you reveal'} ${q.hand.length?group(q.hand.map(i=>card(i).n)):'an empty hand'}.`,'q');break;
    case'clr':chooseColorAndDo(f,p,src,it,sn);break;
    case'psh':shieldEffect(f,p,src,X,N,sn);break;
    case'rdt':redirectEffect(f,p,src,X,N,sn);break;case'sdm':damageThisTurn(f,p,src,it,X,N,sn);break;case'tdt':tokensThisTurn(f,p,sn);break;
    case'ndr':drawsThisTurn(f,p,src,it,X,sn);break;case'abu':revealKind(f,p,src,it,sn);break;case'gyi':returnInstead(f,p,src,it,sn);break;
    case'sgs':revealFitting(f,p,sn);break;case'lko':keepOneOnTop(f,p,src,it,N,sn);break;
    case'xdt':(G.xdt??=[]).push({t:G.turns,p:p.i,w:a[0]||''});G.xdt=G.xdt.filter(e=>e.t===G.turns);break;
    case'npv':{if(G.npv?.t!==G.turns)G.npv={t:G.turns,L:[]};if(a[0]==='S')G.npv.L.push(src.id+':'+(src.objectId??0));else{G.npv.all=1;log(p.i,`${sn}: damage can’t be prevented this turn.`,'q')}break}
    case'pvn':{const k=a[1]==='1x'?1:N(a[1]),o=a[0]==='Y'?p:a[0]==='S'?byId(src.id):f.tf!=null?G.players[f.tf]:t;if(a[1]==='0'){if(o)X.rd1=o.lib?{seat:o.i}:{id:o.id};break} // only aims
      if(a[7]){ // TO>DEST: damage is dealt to something else (replacing.js)
      if(o){const[to,dest]=a[7].split('>');redirectEffect({...f,a:[to,a[5]||'',a[6]||'',a[1],dest]},p,src,{...X,...(o.lib?{tgl:'p',tp:o.i,tg:null}:{tgl:'',tg:o})},N,sn)}
      break}
      if((a[4]||a[5]||a[6])&&o){shieldEffect({...f,a:['Z',a[5]||'',a[6]||'',a[1]==='*'?'':a[1],a[4]||'']},p,src,{...X,...(o.lib?{tgl:'p',tp:o.i}:{tgl:'',tg:o})},N,sn);break}if(a[1]==='*'){if(o&&!o.lib){o.pva=G.turns;log(p.i,`${sn}: all damage to ${card(o).n} this turn is prevented.`,'q')}break}if(o&&k>0){o.pvn={t:G.turns,n:(o.pvn?.t===G.turns?o.pvn.n:0)+k};log(p.i,`${sn}: the next ${k} damage to ${o.lib?nm(o):card(o).n} this turn is prevented.`,'q')}break}
    case'ndm':{const i=t||byId(X.tg?.id);if(i)i.ndm=G.turns;break}
    case'nby':if(t){X.tg=info(t);t.nby={t:G.turns,a:a[2]==='a'?1:0};log(p.i,`${sn}: ${a[2]==='a'?'all':'combat'} damage ${card(t).n} would deal this turn is prevented.`,'q');if(a[3])shieldEffect({...f,a:['Z','',a[2]==='a'?'':'c']},p,src,X,N,sn)}break;
    case'palm':p.palm=1;log(p.i,`${sn}: the next damage to ${vai(p)?p.name:'you'} is thrown back.`,p.i!==HU?'bad':'good');break;
    case'kz':{const i=byId(X.tg?.id);if(i)strike(i,a[0],p,it||src,sn);break}
    case'dsl':{const i=byId(src.id);if(i)strike(i,'#'+a[0],p,it,sn);break} // it deals damage to itself
    case'dpw':{if(a[0]==='A'){for(const i of p.bf.filter(i=>card(i).cr)){const x=pow(i),y=tou(i);i.mp=(i.mp||0)+x;if(a[1]==='b')i.mq=(i.mq||0)+y}log(p.i,`${sn}: the power${a[1]==='b'?' and toughness':''} of each creature ${vai(p)?p.name+' controls':'you control'} is doubled.`,'q');break}const i=a[0]==='S'?byId(src.id):t||(p.ai?ctAim(p,{op:'P',a:['1','T']},it)[0]:null);if(i){X.tg=info(i);const q=tou(i);i.mp=(i.mp||0)+pow(i);if(a[1]==='b')i.mq=(i.mq||0)+q;log(p.i,`${card(i).n} now has power ${pow(i)}${a[1]==='b'?` and toughness ${tou(i)}`:''}.`,'q')}break}
    case'mbk':{const at=a[0]==='Z'?byId(f.me):a[0]==='J'?byId(it?.subj?.id):src;if(t&&at&&t.id!==at.id&&(!a[2]||fit(t,a[2],p))){t.mbk={t:G.turns,id:at.id};log(p.i,`${card(t).n} blocks ${card(at).n} this turn if able.`,'q')}break} // Z: the earlier target of the same spell
    case'una':{const i=byId(src.id);if(!i||i.at==null)break;comesOff(i);sba();break} // reconfigure: unattach it
    case'nbk':noBlockTurn(f,p,src,X,t,sn);break;
    case'nbs':if(t&&(!a[0]||fit(t,a[0],p))){t.nbs={t:G.turns,id:src.id};log(p.i,`${card(t).n} can’t block ${sn} this turn.`,'q')}break;
    case'mbt':{const i=byId(src.id);if(i){i.mbt={t:G.turns,n:(i.mbt?.t===G.turns?i.mbt.n:0)+N(a[0]||'1')};log(p.i,`${sn} can block ${i.mbt.n} additional creature${i.mbt.n>1?'s':''} this turn.`,'q')}break}
    case'sno':G.sno=G.turns;log(p.i,`${sn}: players can’t search libraries this turn.`,'q');break;
    // lka,KEYS,FLT,WHO: all matching permanents of your opponents (O) or of everyone (A) lose the abilities until end of turn
    case'lka':for(const i of a[2]==='A'?all():foes(p).flatMap(q=>q.bf))if(!a[1]||fit(i,a[1],p))loseKeywords(i,a[0]);log(p.i,`${sn}: ${a[1]?a[1].split('/')[0].toLowerCase()+'s':'permanents'} ${a[2]==='A'?'':'of the opponents '}lose ${[...a[0]].map(k=>KWN[k]||k).join(' and ')} until end of turn.`,'q');break;
    // lab,WHO,SPEC: it loses all abilities until end of turn (WHO: S this permanent, Z the target before, X the one that triggered,
    // A every creature); SPEC as in reshape
    case'lab':{
      const one=id=>id==null?null:byId(id),L=(a[0]==='A'?all().filter(i=>card(i).cr):[one(a[0]==='S'?src.id:a[0]==='Z'?X.tg?.id:it?.subj?.id)]).filter(Boolean);
      for(const i of L)reshape(i,a[1]||'///',false);
      if(L.length)log(p.i,L.length>1?`${sn}: every creature ${shapeT(a[1]||'///')} until end of turn.`:`${card0(L[0]).n} ${shapeT(a[1]||'///')} until end of turn.`,'q');
      break;
    }
    // dss: destroy this permanent itself
    case'dss':{const i=byId(src.id);if(i){if(a[0]==='f')i.nrt=G.turns;/* f: it can't be regenerated */strike(i,'d',p,it||src,sn);if(!byId(src.id))X.leftSource=1}break}
    // skt,WHO: that player skips their next turn
    case'skt':for(const q of whoP(a[0]||'Y',p,f,it)){q.skt=(q.skt||0)+1;log(p.i,`${vai(q)?q.name+' will skip their':'You will skip your'} next turn.`,q.i===HU?'bad':'q')}break;
    case'lkw':{if(a[1]==='A'){for(const i of all())if(card(i).cr)loseKeywords(i,a[0]);log(p.i,`All creatures lose ${[...a[0]].map(k=>KWN[k]||k).join(' and ')} ${lastingEnd()}.`,'q');break}const t2=a[1]==='S'?byId(src.id):a[1]==='Z'?byId(X.tg?.id):a[1]==='X'?byId(it?.subj?.id):t;if(t2){loseKeywords(t2,a[0]);log(p.i,`${card(t2).n} loses ${[...a[0]].map(k=>KWN[k]||k).join(' and ')} ${lastingEnd()}.`,'q')}break}
    case'nbA':{let k=0;for(const i of all())if(card(i).cr&&(a[0]!=='O'||i.c!==p.i)&&(!a[1]||fit(i,a[1],p))){i.kw=(i.kw||'')+'j';k++}if(k)log(p.i,`${sn}: ${a[0]==='O'?'creatures your opponents control':'those creatures'} can’t block this turn.`,'q');break}
    case'nbl':for(const i of(f.tgs?f.tgs.map(byId):[t]).filter(Boolean)){grantUntilCleanup(i,f.a[1]==='a'?'7j':f.a[1]==='t'?'7':'j');log(p.i,`${card(i).n} can’t ${f.a[1]==='a'?'attack or block':f.a[1]==='t'?'attack':'block'} ${LASTING==null?'this turn':lastingEnd()}.`,'q')}break;
    case'rkc':for(const q of alive()){const k=q.bf.filter(i=>card(i).cr).length;if(k)for(const i of q.bf.filter(i=>card(i).cr))if(!q.dead)dmgP(q,1,q,i,sn);if(k)log(p.i,`${sn}: ${k} damage to ${nm(q)}.`,q.i?'':'bad')}break;
    case'thl':for(const q of alive())hurt(q,Math.ceil(q.life/3),sn,0,false,p.i);log(p.i,`${sn}: each player loses a third of their life.`,p.i!==HU?'bad':'');break;
    case'ash':{const i=byId(src.id);if(!i)break;if(i.mgt!==G.turns){i.mgt=G.turns;i.mgn=0}i.mgn++;if(i.mgn===2){for(const q of foes(p)){dmgP(q,2,p,src,sn)}for(const i of foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr))if(byId(i.id))strike(i,'#2',p,it,null);log(p.i,`${sn}: 2 damage to each opponent and their creatures.`,p.i!==HU?'bad':'')}if(i.mgn===3){p.pool.R=(p.pool.R||0)+4;log(p.i,`${sn}: 4 red mana.`)}break}
    case'gwk':{const q=f.tf!=null?G.players[f.tf]:top(p);dmgP(q,3,p,src,sn);for(const i of q.bf.filter(i=>card(i).cr))if(byId(i.id))strike(i,'#3',p,it,null);log(p.i,`${sn}: 3 damage to ${nm(q)} and their creatures.`,q.i?'':'bad');break}
    case'wkt':{const i=t||(p.ai?G.players[it.def??-1]?.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0]:null);if(i){setBasePT(i,0,1);i.nul=G.turns;i.nulStamp=i.bt.stamp;log(p.i,`${card(i).n} is 0/1 without abilities until end of turn.`,i.c?'':'bad')}break}
    // --- sacrificing, keeping
    case'kln':for(const q of alive()){const n0=q.bf.filter(i=>card(i).land).length-a[0];if(n0>0&&!sacrificeBanned(q)){if(q.ai)edict(q,'l',n0,sn);else G.prompts.push({t:'keep',h:q.i,n:+a[0],ts:'l',m:'opf',s:sn})}}log(p.i,`${sn}: each player keeps at most ${a[0]} lands.`,'bad');break;
    case'kpa':{const ok=(q,L)=>{const K0=[];for(const y of['c','p','a','e']){const b=L.filter(i=>!K0.includes(i)&&matches(i,y)&&!card(i).land).sort((x,z)=>val(z)-val(x))[0];if(b)K0.push(b)}return K0};
      for(const q of alive()){const M=q.bf.filter(i=>!card(i).land),pk=q===p&&f.tgs?f.tgs.map(byId).filter(Boolean):M,keep=ok(q,pk);for(const i of M)if(!keep.includes(i)&&byId(i.id))sacr(i)}log(p.i,`${sn}: each player keeps at most one artifact, one creature, one enchantment and one planeswalker.`,'bad');break}
    case'nop':break;
    case'blt':{ // blt,N,WHO: blight N as an effect: that player puts N -1/-1 counters on a creature they control
      const n=N(a[0]);if(!(n>0))break;
      for(const q of whoP(a[1]||'Y',p,f,it)){
        const L=q.bf.filter(i=>card(i).cr).sort((x,y)=>blightLoss(x,n)-blightLoss(y,n));
        if(!L.length)continue;
        const k=q.ai||L.length<2?0:rulePick(q,['blight',src.id,L.map(i=>i.id)],`${sn} — blight ${n}: choose a creature`,L.map(i=>card(i).n+' #'+i.id),0,null,L.map(cardChoice));
        log(q.i,`${vai(q)?q.name+' blights':'You blight'} ${n}: ${card(L[k]).n}.`,'q');
        put(L[k],'m1',n);
      }
      break;
    }
    // --- permission to play cards
    case'xp':{const q=a[1]==='X'?G.players[it.xc??-1]:a[1]==='T'?(f.tf!=null?G.players[f.tf]:top(p)):p;if(!q||q.dead)break;const T=a[2]==='*'?null:a[2]==='e'||a[2]==='k'?a[2]:a[2]==='n'?G.turns+alive().length:G.turns,R=[];for(let k=N(a[0]);k-->0&&q.lib.length;){const i=q.lib[0],id=i.id;move(i,'ex',{force:1});const w=where(id);if(w){w.c.av=src.id;w.c.xp={p:p.i,t:T,s:src.id,...(a[3]?{any:1}:{})};R.push(card(w.c).n)}}if(R.length)log(p.i,`${sn}: ${group(R)} in exile, ${vai(p)?p.name:'you'} can play ${R.length>1?'them':'it'}${a[2]==='0'?' (this turn only)':a[2]==='n'?' (until the end of your next turn)':''}.`,q!==p&&!q.i?'bad':'');break}
    case'xpz':{const w=where(X.tg?.id);if(w?.z==='ex')w.c.xp={p:p.i,t:null,s:src.id,any:1};break}
    case'xpa':for(const q of G.players)for(const i of q.ex)if(i.av===src.id)i.xp={p:p.i,t:G.turns,s:src.id,any:1};log(p.i,`${sn}: the exiled cards can be cast this turn.`);break;
    case'xgy':{const i=L().sort((x,y)=>card(y).cmc-card(x).cmc)[0];if(!i)break;const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w){w.c.xp={p:p.i,t:G.turns,s:src.id,any:1,ex:1};log(p.i,`${sn}: ${card(w.c).n} can be cast this turn.`)}break}
    case'nrf':{const s=new Set();for(const i of L().sort((x,y)=>val(y)-val(x))){if(s.has(i.o))continue;s.add(i.o);const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w){w.c.av=src.id;log(p.i,`${sn} exiles ${card(w.c).n}.`)}}break}
    // "Search each player's library for a nonland card and exile it. You may cast those cards without paying their mana costs."
    case'clv':p.lux={t:G.turns,n:(p.lux?.t===G.turns?p.lux.n:0)+1}; // kept on the player: planeswalkers that arrive later count too
      log(p.i,`${sn}: one more loyalty ability of each planeswalker this turn.`,'q');break;
    // Ad Nauseam (request 250): the top card is revealed and goes to the hand for its mana value in life, any number of times
    case'adn':for(let k=0;p.lib.length&&!G.over&&!p.dead;k++){
        const i=p.lib[0],v=card(i).cmc;
        move(i,'hand');hurt(p,v,sn);log(p.i,`${sn}: ${card(i).n}, ${v} life.`,'q');
        if(p.dead||p.life<=0||!p.lib.length)break;
        if(rulePick(p,['adn',src.id,k],`${sn}: ${card(i).n} cost you ${v} life, you have ${p.life}. Reveal another card?`,['Reveal another card','Stop'],p.life>16&&p.hand.length<12?0:1)!==0)break;
      }break;
    // Tainted Pact: exile the top card; it may go to the hand unless a card with its name was exiled this way before
    case'tpk':{
      const names=new Set();
      for(let k=0;p.lib.length;k++){
        const i=p.lib[0],n=card(i).n,twin=names.has(n);
        move(i,'ex',{force:1});log(p.i,`${sn}: ${n} is exiled.`,'q');
        if(twin){log(p.i,`${sn}: a second ${n}, nothing goes to the hand.`,'q');break}
        names.add(n);const w=where(i.id);
        if(w?.z!=='ex')continue;
        const want=p.lib.some(x=>names.has(card(x).n))&&k>5||!card(i).land&&card(i).cmc>=Math.min(5,2+k/3)||k>12;
        if(rulePick(p,['tpk',src.id,k],`${sn}: put ${n} into your hand?`,['Put it into your hand','Exile the next card'],want?0:1)===0){move(w.c,'hand',{force:1});break}
      }break}
    // imp,FILTER: you may exile such a card from your hand, imprinted on this permanent (Chrome Mox)
    case'imp':{
      const s=byId(src.id),copied=a[1]==='c',L=p.hand.filter(i=>!a[0]||fit(i,dynF(a[0],p,it),p)).sort((x,y)=>copied?val(y)-val(x):hv(p,x)-hv(p,y));if(!s||!L.length)break; // a[1] c: a token copy of it follows
      const auto=copied||p.hand.length>2&&card(L[0]).col||/^Instant/.test(a[0])?0:L.length,k=rulePick(p,['imp',src.id],`${sn}: exile a card from your hand?`,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null]);
      if(k>=L.length)break;
      const i=L[k];recordExile(X,i);move(i,'ex',{force:1});const w=where(i.id);if(w?.z==='ex'){w.c.av=src.id;w.c.avo=src.objectId??s.objectId}log(p.i,`${sn}: ${card(i).n} is exiled.`,'q');break}
    case'j8':{
      const V=startSearch(p,sn),got=[];if(!V)break;
      for(const q of apnapSeats().map(k=>G.players[k]).filter(q=>!q.dead)){
        const own=q===p,L=(own?V.look():V.lookIn(q)).filter(i=>!card(i).land);
        const i=findCard(p,own?V:{},L,own?sn:`${sn} (${q.name})`,[src.id,q.i],false,L=>[...L].filter(i=>!K(card(i),'C','S').length).sort((x,y)=>card(y).cmc-card(x).cmc)[0]);
        if(i&&i!=='exiled'){move(i,'ex',{force:1});if(where(i.id)?.z==='ex')got.push(i.id)}
      }
      for(const q of alive())shuffle(q.lib);
      castFromExile(p,got,src,it,sn);
      break}
    case'gw3':for(const q of G.players)for(const i of q.gy)if(card(i).inst||card(i).sorc)i.xp={p:p.i,t:G.turns,s:src.id,ex:1};log(p.i,`${sn}: this turn, instants and sorceries can be cast from any graveyard.`,p.i!==HU?'bad':'');break;
    case'vke':{let k=0;for(const i of[...p.ex])if(i.av===src.id){move(i,'gy');k++}if(k){for(const q of foes(p))dmgP(q,k,p,src,sn);log(p.i,`${sn}: ${k} damage to each opponent.`,p.i!==HU?'bad':'')}break}
    case'ez':(G.ez??=[]).push({p:p.i,f:{op:a[0],a:a.slice(1),tr:'S'},src:{...src}});break;
    case'gli':{let k=0;for(const i of[...p.ex])if(i.av===src.id){move(i,'gy');k++}if(k){token(p,+a[0],k);log(p.i,`${sn}: ${k}× Eldrazi Spawn.`)}break}
    case'esc':p.esc={t:G.turns,flt:a[0],cost:a[1]};log(p.i,`${sn}: creatures in ${vai(p)?'their':'your'} graveyard have escape this turn.`);break;
    case'ncs':p.ncs=G.turns;break;
    case'zar':{const i=f.tgs||f.tg!=null?where(f.tgs?f.tgs[0]:f.tg)?.c:L().sort((x,y)=>val(y)-val(x))[0];if(!i)break;const r=move(i,'bf',{c:p.i,tap:1});if(r){r.eot='h';log(p.i,`${sn} puts ${card(r).n} onto the battlefield.`,p.i!==HU?'bad':'');joinAttack(p,[r],it,src,it.def);etb(r)}break}
    case'grp':{const i=L().sort((x,y)=>hv(p,y)-hv(p,x))[0];if(i){log(p.i,`${sn}: ${card(i).n} to the hand of ${vnm(G.players[i.o])}.`);move(i,'hand',{force:1})}break}
    case'scr':rackSwap(f,p,src,it,sn);break;
    case'syl':sylvan(f,p,src,it,sn);break;
    case'cci':castImprinted(f,p,src,it,sn);break;
    case'dar':{const C=(p.ai?p.hand.filter(h=>hv(p,h)<2.2):L()).slice(0,a[2]?+a[2]:99),k=C.length;for(const h of[...C])move(h,a[1]==='lib'?'lib':'gy');log(p.i,`${sn}: ${k} ${a[1]==='lib'?'to the bottom of the library':'discarded'}, ${k+ +a[0]} drawn.`);draw(p,k+ +a[0]);break}
    case'drr':{const w=where(src.id),h=where(it.dr);if(w?.z!=='gy'||h?.z!=='hand')break;move(h.c,'top',{force:1});for(let k=millAmount(p,+a[0]);k-->0&&p.lib.length;)move(p.lib[0],'gy',{force:1});const x=where(src.id);if(x)move(x.c,'hand');log(p.i,`Dredge: ${sn} to hand, ${a[0]} milled.`);break}
    case'cbn':{const i=p.cmd[0];if(i){p.cmd.splice(0,1);p.hand.push(i);log(p.i,`${card(i).n} is put into hand.`)}break}
    case'xld':p.land-=N(a[0]);log(p.i,`${sn}: ${N(a[0])} additional land${N(a[0])>1?'s':''} this turn.`,'q');break;
    // Teferi's Puzzle Box: the whole hand goes under the library, then that player draws as many
    case'phb':for(const q of whoP(a[0],p,f,it)){const C=[...q.hand];together(()=>{for(const h of C)move(h,'lib',{force:1})});log(p.i,`${sn}: ${q.i===HU&&!G.net?'you put':q.name+' puts'} ${C.length} card${C.length===1?'':'s'} on the bottom of the library and draw${q.i===HU&&!G.net?'':'s'} as many.`,'q');draw(q,C.length)}break;
    case'shfl':shuffle(p.lib);log(p.i,`${sn}: ${vai(p)?p.name+' shuffles':'you shuffle'} the library.`,'q');break;
    case'bpt':{
      // A: each creature you control now that fits a[3]; a[4]=all: they gain all creature types.
      if(a[2]==='A'){
        const L=p.bf.filter(i=>card(i).cr&&(!a[3]||fit(i,dynF(a[3],p,it),p))),P=num(a[0],p,it)??0,Q=num(a[1],p,it)??0;
        for(const i of L){setBasePT(i,P,Q);if(a[4]==='all')i.allTypes=G.turns;else if(a[4])i.eotTypes={t:G.turns,L:[...(i.eotTypes?.t===G.turns?i.eotTypes.L:[]),a[4]]}}
        log(p.i,`${sn}: ${L.length} creature${L.length===1?' has':'s have'} base power and toughness ${P}/${Q} until end of turn.`,'q');break;
      }
      const i=a[2]==='T'?t:a[2]==='Z'?byId(X.tg?.id):byId(src.id);if(i){setBasePT(i,+a[0],+a[1]);log(p.i,`${card(i).n} has base power and toughness ${a[0]}/${a[1]} until end of turn.`,'q')}break}
    case'utl':{let n=N(a[0]);const L=p.bf.filter(i=>card(i).land&&i.tap).sort((x,y)=>(card(y).mana?.n||'').length-(card(x).mana?.n||'').length);let k=0;for(const i of L){if(k>=n)break;unt(i);k++}if(k)log(p.i,`${sn}: ${k} land${k>1?'s':''} untapped.`,'q');break}
    case'tlb':{const w=where(a[1]==='J'?it?.subj?.id:src.id);if(a[0]&&w&&w.z!=='lib'){if(!/^(?:dS|exS)$/.test(f.tr)||w.z==='gy'||w.z==='ex')libraryPlace(w.c,a[0],p,sn);break}if(w&&w.z!=='lib'){move(w.c,'top',{force:1});log(p.i,`${sn} is put on top of its owner’s library.`,'q')}break}
    case'slb':{if(f.tr==='S'){X.spellZone='bot';break}/* the resolving spell itself */const w=where(src.id);if(w&&w.z!=='lib'){move(w.c,'lib',{force:1})}break}
    case'lb3':{const w=where(src.id);if(w&&(w.z==='gy'||w.z==='ex')){const q=w.p,id=w.c.id;move(w.c,'top',{force:1});const i=q.lib.findIndex(c=>c.id===id);if(i===0){const[y]=q.lib.splice(0,1);q.lib.splice(2,0,y);log(p.i,`${sn} is third from the top of the library.`,'q')}}break}
    case'tps':{const i=byId(src.id);if(i&&!i.tap){i.tap=1;btEv(G.players[i.c],i)}break}
    case'exr':{const i=byId(src.id);if(i){i.frz=1;log(p.i,`${sn} is exerted and won’t untap next time.`,'q')}break}
    case'frc':G.frc=G.turns;log(p.i,`${sn}: opposing creatures must attack this turn.`);break;
    case'mwc':if(G.active===p.i){G.nob=G.turns;log(p.i,`${sn}: nobody blocks this turn.`,p.i!==HU?'bad':'good')}else{G.mwc={t:G.turns,p:p.i};log(p.i,`${sn}: nobody attacks ${vai(p)?p.name:'you'} this turn.`)}break;
    case'lgi':{const C=p.bf.filter(i=>card(i).cr);for(const i of C){const id=i.id;move(i,'ex',{force:1});if(where(id)?.z==='ex')(G.bk2??=[]).push({id})}log(p.i,`${sn}: ${C.length} creatures are in exile until the next combat.`);break}
    // emb,TOKEN,WHO,UNTIL: with UNTIL no emblem but triggers of this spell or ability for a while: t this turn, u until
    // your next turn, n until the end of your next turn; followed by 1 only for the first time ("When you next cast …").
    // srd,N,KEYWORDS: the creature spell this triggered for enters with N more +1/+1 counters (and these keywords)
    case'srd':{const y=G.stack.find(s=>s.id===it.sid);if(!y||!card(y.c).perm)break;const r=y.rider={n:0,k:'',...y.rider},n=N(a[0]);r.n+=n;r.k+=a[1]||'';log(p.i,`${sn}: ${card(y.c).n} will enter with ${n} more +1/+1 counter${n===1?'':'s'}.`,'q');break}
    case'emb':if(a[2]){if(a[3]&&(!X.tg||X.tgGone))break;passing(p,+a[0],a[2],a[3]&&X.tg);log(p.i,`${sn}: its effect lasts ${UNTIL[a[2][0]]}.`,'q');break}
      for(const q of whoP(a[1]||'Y',p,f,it)){(q.em??=[]).push({id:G.nid++,t:+a[0],o:q.i,c:q.i});log(q.i,`${sn}: ${vai(q)?q.name+' gets':'You get'} an emblem.`,(q===p)!==(p.i===HU)?'bad':'good')}break;
    case'jc1':p.jc=G.turns+alive().length-1;log(p.i,`${sn}: attackers against ${vai(p)?p.name:'you'} have −1/−0 until the next turn.`,'q');break;
    // mayd,OP,…: "you may …" asked while the effect resolves. The computer does it unless its library runs out.
    case'mayd':{
      const e={...f,op:a[0],a:a.slice(1),cnd:null};
      const go=p.ai?a[0]!=='D'||p.lib.length>8:rulePick(p,['mayd',src?.id,it.sid??it.g??0,a.join()],sn+' — '+eplText(p,e,it)+'?',['Yes','No'],0)===0;
      if(go)apply(e,p,src,undefined,it);
      break;
    }
    // ech,OP,…: the effect once for each of the targets of the effect before it ("they gain", "on each of them"); in OP it is Z or the target
    case'ech':{
      const L=X.tl??(X.tg&&!X.tgGone?[X.tg]:[]),e={...f,op:a[0],a:a.slice(1),cnd:null,ech:1};
      // what has left the battlefield is known as it was (its controller creates a token)
      for(const u of [...L]){const i=byId(u.id);apply({...e,tg:i?u.id:null,lk:i?null:u},p,src,undefined,it)}
      break;
    }
    case'apl':{
      const Q=(f.tgs||[]).map(x=>G.players[+String(x).slice(1)]).filter(q=>q&&!q.dead&&aplFits(p,f,q,it)),F=aplSum(f);
      if(!Q.length)break;
      if(F!=null)apply({...f,op:a[3],a:a.slice(4),cnd:null,tgs:null},p,src,undefined,{...it,x:Q.reduce((s,q)=>s+q.bf.filter(i=>fit(i,F,q)).length,0)});
      else for(const q of Q)apply({...aplOne(f,q),ech:1},p,src,undefined,it);
      break;
    }
    case'mco':{
      const L=(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&fit(i,a[1]||'Creature',p)),C=all().filter(i=>fit(i,a[2]||'Creature',p)).sort((x,y)=>val(y)-val(x));
      if(!L.length||!C.length)break;
      const o=C[rulePick(p,['mco',src.id,it.g],`${sn} — become a copy of which creature?`,C.map(i=>card(i).n),Math.max(0,C.indexOf(mcoBest(p,f))),null,C.map(cardChoice))];
      if(!o)break;
      const model={...o,...(o.ct&&{ct:{...o.ct}})},n=card(o).n;
      for(const i of L)if(i!==o){const was=card(i).n;if(becomeCopy(i,model,f,true,'',it))log(p.i,`${was} becomes a copy of ${n} until end of turn.`,i.c===HU?'good':'q')}
      refreshLayers();
      break;
    }
    case'ncO':for(const q of f.tf!=null?[G.players[f.tf]]:foes(p)){if(a[0]&&a[0]!=='T')q.ncof={t:G.turns,f:a[0]};else q.nco=G.turns;log(p.i,`${sn}: ${nm(q)} can’t cast ${a[0]&&a[0]!=='T'?'some ':''}spells this turn.`,'q')}break;
    case'cfd':flipCoins({a:[]},p,src,X,it,N,sn);if(X.won===0)dmgP(p,N(a[0]),p,src,sn);break;
    case'tho':{const x=num('vU',p,it)||0;log(p.i,`${sn}: devotion to blue ${x}, ${p.lib.length} cards in the library.`,'q');if(x>=p.lib.length)apply({tr:f.tr,op:'win',a:[]},p,src,undefined,it);break}
    case'win':if(cantWin(p)){log(p.i,`${sn}: ${vai(p)?p.name:'you'} can't win the game now.`,'q');break}G.over={win:!p.ai,why:sn,w:p.i};log(p.i,`${sn}: ${vai(p)?p.name+' wins':'You win'} the game!`,vai(p)?'dead':'good');break;
    // gxt,N,TRIGGER: up to N target creatures; gxt,WHO,TRIGGER,FILTER: S itself, Z that target, J the creature of the trigger,
    // Y your creatures or permanents that match, A everyone's. They have the trigger until end of turn.
    case'gxt':{
      const w=a[0],one=x=>[x&&byId(x.id)].filter(Boolean),F=a[2]||'Creature';
      const L0=f.tgs?f.tgs.map(byId).filter(Boolean):t?[t]:w==='S'?one(src):w==='Z'?one(X.tg):w==='J'?one(it.subj):
        w==='Y'?p.bf.filter(i=>fit(i,F,p)):w==='A'?all().filter(i=>fit(i,F,p)):
        p.bf.filter(i=>canAtk(i)).sort((x,y)=>pow(y)-pow(x)).slice(0,N(w));
      for(const i of L0)(i.gx??=[]).push(sh2(a[1]).replace('o1!9','o1!g'+src.id));
      log(p.i,`${sn}: ${group(L0.map(i=>card(i).n))||'nobody'} ${L0.length>1?'gain':'gains'} an ability until end of turn.`);
      break;
    }
    // cdm,FILTER,GROUP,O: target creature you control deals damage equal to its power to each other creature (that fits
    // GROUP) and, with O, to each opponent. That creature is the source, all at once.
    case'cdz':case'cdm':{const u=f.op==='cdz'?byId(X.tg?.id):t; // cdz: the creature named before, no target
      if(!u||u.c!==p.i||!fit(u,a[0]||'Creature',p))break;
      if(a[3]==='u'&&canTurnUp(u))turnUp(p,u,false); // turn it face up first (Showstopping Surprise)
      const n=pow(u);
      if(n<=0){log(p.i,`${card(u).n} deals no damage.`,'q');break}
      const L=all().filter(i=>i!==u&&card(i).cr&&(!a[1]||fit(i,a[1],p)));
      log(p.i,`${card(u).n} deals ${n} damage to each other creature${a[2]==='O'?' and each opponent':''}.`,'bad');
      together(()=>{for(const i of L)if(byId(i.id)===i)creatureHits(u,i,schad(p,u,G.players[i.c],i,n,0))});
      if(a[2]==='O')for(const q of foes(p))dmgP(q,n,p,u,card(u).n);
      break;
    }
    case'par':{let k=0;for(const q of alive())if(q.lib[0]&&!card(q.lib[0]).land)k++;log(p.i,`${sn}: ${k} nonland cards revealed.`);if(k)token(p,+a[0],k);for(const q of alive())draw(q,1);break}
    case'ringDelay':(G.ringDelays??=[]).push({seat:p.i,src:{...src},blocker:it.blocker,object:it.object});break;
    case'ringSac':{const b=byId(it.blocker);if(b&&b.objectId===it.object)sacr(b);break}
    case'rng':{p.ring=Math.min(4,(p.ring||0)+1);
      const L=p.bf.filter(i=>card(i).cr);
      const best=p.ai?[...L].sort((x,y)=>(y.ring||0)-(x.ring||0)||val(y)-val(x))[0]:L[0];
      const i=L[rulePick(p,['ring',src.id,L.map(x=>x.id)],'Choose your Ring-bearer',L.map(x=>card(x).n+' #'+x.id),Math.max(0,L.indexOf(best)),null,L.map(cardChoice))];for(const x of p.bf)if(x!==i)delete x.ring;if(i)i.ring=1;log(p.i,`The Ring tempts ${vai(p)?p.name:'you'} (level ${p.ring})${i?`, ring-bearer is ${card(i).n}`:''}.`);break}
    case'wmf':{const W=alive().map(q=>({q,n:q.ai?Math.floor(rnd()*(q.life>25?8:q.life>12?5:2)):Math.max(0,Math.min(99,n??0))})),hi=Math.max(...W.map(w=>w.n)),lo=Math.min(...W.map(w=>w.n));log(p.i,`${sn}: ${W.map(w=>`${vai(w.q)?w.q.name:'du'} ${w.n}`).join(', ')}.`);for(const w of W){if(w.n===hi&&hi>0)dmgP(w.q,hi,p,src,sn)}for(const w of W)if(w.n!==lo&&!w.q.dead){for(const h of[...w.q.hand])move(h,'gy');draw(w.q,7)}break}
    case'rsk':case'cgh':{const q=f.tf!=null?G.players[f.tf]:top(p);if(!q)break;const R=f.op==='rsk',A=R?{op:'L',a:['4','T','d'],tr:'S',tf:q.i}:{op:'D',a:['3','Y'],tr:'S'},B=R?{op:'D',a:['3','Y'],tr:'S'}:{op:'cg2',a:[],tr:'S',tf:q.i};
      if(q.ai){const g=R?q.life>13||p.hand.length>6&&q.life>6:q.life<22;log(p.i,`${q.name} decides: ${R?(g?'4 damage':'3 cards for '+(vai(p)?p.name:'you')):(g?(vai(p)?p.name:'you')+' draws 3':'mill cards')}.`.replace('you draws','you draw'));apply(g?A:B,p,src,undefined,{g:G.nid++,...(g?{}:{})})}else G.prompts.push({t:'w2',h:q.i,s:sn,p:p.i,src:{...src},A,B,l:R?['Take 4 damage',p.name+' draws 3 cards']:[p.name+' draws 3 cards','Mill 3 cards, take damage equal to their mana values']});break}
    case'cg2':{const L0=[];for(let k=millAmount(p,3);k-->0&&p.lib.length;){L0.push(card(p.lib[0]));move(p.lib[0],'gy',{force:1})}const d=L0.reduce((s,c)=>s+c.cmc,0),q=G.players[f.tf];log(p.i,`${sn}: ${group(L0.map(c=>c.n))} milled, ${d} damage to ${nm(q)}.`,q.i?'':'bad');dmgP(q,d,p,src,sn);break}
    case'pwb':{const i=p.lib[0];if(!i)break;log(p.i,`${sn} reveals ${card(i).n}.`,'q');if(!card(i).land&&card(i).cmc===it.subj?.mv&&!K(card(i),'C','S').length)freeCast(p,i);break}
    case'tbt':{const q=G.players[it.ctl??-1];if(!q)break;for(let k=millAmount(q,1+Math.floor(rnd()*3));k-->0&&q.lib.length;)move(q.lib[0],'gy',{force:1});const B=[];let h=null;while(q.lib.length&&!h){const i=q.lib.shift();if(!card(i).land)h=i;else B.push(i)}q.lib.push(...shuffle(B));if(h){q.lib.unshift(h);log(p.i,`${sn}: ${vai(q)?q.name+' finds':'You find'} ${card(h).n}.`);if(!K(card(h),'C','S').length)freeCast(q,h)}break}
    case'mbs':{const C=(f.tgs?f.tgs.map(byId):p.ai?p.bf.filter(i=>fit(i,'Myr',p)&&!i.tap&&(i.sick||pow(i)<2)&&!isAtkE(i)):[]).filter(Boolean),i=byId(src.id);tapAll(C);if(i&&C.length){i.mp=(i.mp||0)+C.length;const q=G.players[it.def??-1];if(q)dmgP(q,C.length,p,src,sn);log(p.i,`${sn}: ${C.length} Myr tapped, +${C.length}/+0 and ${C.length} damage.`,p.i!==HU?'bad':'')}break}
    case'enc':for(const q of foes(p)){const y={id:G.nid++,k:src.k,o:p.i,c:p.i,tk:1,kw:'H',eot:'s'};p.bf.push(y);log(p.i,`${sn}: copy for ${nm(q)}.`,'q');etb(y)}break;
    case'cvc':{const C=(it.cvo||[]).map(byId).filter(i=>i&&card(i).cr);for(const i of C)apply({tr:'S',op:'cn',a:['1']},p,i,undefined,{id:i.id,g:G.nid++});break}
    case'ctx':{const k=G.stack.findLastIndex(s=>s.p!==p.i&&((s.fx||[]).some(g=>g.tf===p.i||g.tg!=null&&byId(g.tg)?.c===p.i&&card(byId(g.tg)).cr)));if(k<0){log(p.i,`${sn}: nothing on the stack targets ${vai(p)?p.name:'you'}.`,'q');break}const y=G.stack.splice(k,1)[0];log(p.i,`${sn} counters ${card(y.c).n}.`,'good');if(!y.trig)evp('ctr',p);if(!y.copy&&!y.trig)toZone(y.c,'gy');break}
    case'htk':{const q=G.players[it.xc??-1];if(!q)break;const C=q.bf.filter(i=>card(i).t.includes('Artifact'));for(const i of C)gainControl(i,p.i);if(C.length)log(p.i,`${sn} takes ${C.length} artifacts.`,q.i?'':'bad');break}
    case'ovm':p.ovm=1;log(p.i,`${sn}: the next instant or sorcery can’t be countered.`,'q');break;
    case'ifx':break;
    case'mc':{const i=t,m=f.me!=null?byId(f.me):null;if(!i||!m)break;const k=m.p1>0?'p1':m.p1<0?'m1':m.qc>0?'qc':Object.keys(m.ct||{})[0]||(m.loy>0?'loy':m.lo?'lo':null);if(!k)break;take(m,k,1);put(i,k,1);log(p.i,`${sn}: one counter from ${card(m).n} to ${card(i).n}.`);break}
    case'stn':{const i=byId(src.id);if(!i)break;i.qc=(i.qc||0)+(it.sac?.p||0);log(p.i,`${sn}: ${i.qc} of ${a[0]} charge counters.`,'q');if(i.qc>=+a[0]&&!i.acp&&a[1]!=='-'){i.ac=1;i.acp=1;i.kx=(i.kx||'')+(a[1]||'');log(p.i,`${sn} is now a creature.`,p.i!==HU?'bad':'good')}break}
    case'kc':{const i=t||byId(X.tg?.id);if(i)for(const k of a[0])put(i,k,1);break}
    case'pc':{const i=a[1]==='S'?byId(src?.id):t||p.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0];if(i&&a[0]==='*'&&!p.ai){G.prompts.unshift({t:'pcol',h:p.i,id:i.id,s:sn});break}const C=a[0]==='*'?pcAI(p,i):a[0];if(i){(i.gx??=[]).push('N:pr2,'+C);log(p.i,`${card(i).n} has protection from ${C.toLowerCase()} until end of turn.`)}break}
    case'shs':{if(f.tr==='S'){X.spellZone='lib';break}const w=where(src.id);/* a trigger from the graveyard finds the card only there */if(w&&w.z!=='lib'&&(w.z==='gy'||f.tr!=='pgs'&&f.tr!=='dS')){const q=G.players[w.c.o];move(w.c,'lib',{force:1});shuffle(q.lib);log(p.i,`${sn} is shuffled into the library.`,'q')}break}
    // mnf,N,WHO,FROM,KIND: WHO (Y you, Z the controller of the target, X the event's player, T a target player) manifests the top N cards of
    // the library. FROM h: a card from the hand; o: the top cards of the library of the event's player. KIND c: cloaks them; t: tapped
    case'mnf':{
      const how=a[3]||'',owner=a[2]==='o'?G.players[it.xc??-1]:null;
      for(const q of a[2]==='o'?[p]:a[1]==='Y'||!a[1]?[p]:whoP(a[1],p,f,it)){
        for(let k=a[0]?N(a[0]):1;k-->0;){
          let i=null;
          if(a[2]==='h'){
            const L=[...q.hand];if(!L.length)break;
            const worst=L.reduce((x,y)=>manifestWorth(q,y)>manifestWorth(q,x)?y:x);
            i=L[rulePick(q,['manifestHand',src.id,it.g,k],`${sn} — choose the card to put face down`,L.map(x=>card(x).n),L.indexOf(worst),null,L.map(cardChoice))];
          }else i=(owner||q).lib[0];
          if(!i)break;
          const r=faceDown(q,i,how);if(r){X.tok=r.id;(X.fdl??=[]).push(r.id)}
        }
      }
      break;
    }
    // mnd,WHO,TIMES: manifest dread. Look at the top two cards, one goes onto the battlefield face down and the other into the graveyard
    case'mnd':for(let k=a[1]?N(a[1]):1;k-->0;)for(const q of a[0]&&a[0]!=='Y'?whoP(a[0],p,f,it):[p]){
      const L=q.lib.slice(0,2);if(!L.length)continue;
      const best=L.length>1&&manifestWorth(q,L[1])>manifestWorth(q,L[0])?1:0;
      const pick=L.length>1?rulePick(q,['manifestDread',src.id,it.g,q.i,k],`${sn} — which card goes face down onto the battlefield? The other goes to the graveyard`,L.map(x=>card(x).n),best,null,L.map(cardChoice)):0;
      const rest=L[1-pick],r=faceDown(q,L[pick],'');
      if(r){X.tok=r.id;(X.fdl??=[]).push(r.id)}
      if(rest)move(rest,'gy',{force:1});
      evp('mdY',q,rest&&where(rest.id)?.z==='gy'?{subj:info(rest)}:{}); // the card put into the graveyard
    }break;
    // fdc,N: N +1/+1 counters on each card put face down this way
    case'fdc':{const n=N(a[0]);if(n>0)for(const id of X.fdl||[]){const i=byId(id);if(i)put(i,'p1',n)}break}
    // inc,N,WHO,TIMES: an Incubator token with N +1/+1 counters; itr turns one over
    case'inc':for(const q of whoP(a[1]||'Y',p,f,it)){
      const n=Math.max(0,a[0]==='Tm'?X.tg?.mv||0:num(a[0],a[1]&&a[1]!=='Y'?p:q,it)??0);
      for(let k=a[2]?num(a[2],p,it)||0:1;k-->0;)for(const i of token(q,tokIx(INCUBATOR),1)){if(n&&byId(i.id))put(i,'p1',n);X.tok=i.id}
      log(q.i,`${sn}: ${vai(q)?q.name+' incubates':'you incubate'} ${n}${a[2]&&a[2]!=='1'?` (${a[2]==='2'?'twice':(num(a[2],p,it)||0)+' times'})`:''}.`,q.i!==HU?'bad':'');
    }break;
    // itr,WHO: transform Incubator tokens: S this one, T a target, A all of yours, N the one made last, 1 one you choose
    case'itr':{
      const mine=p.bf.filter(isIncubator),pick=()=>mine[mine.length>1?rulePick(p,['incubator',src.id,it.g],`${sn} — transform which Incubator?`,mine.map(i=>`Incubator with ${i.p1||0} counters`),mine.indexOf(mine.reduce((x,y)=>(y.p1||0)>(x.p1||0)?y:x))):0];
      const L=a[0]==='A'?mine:a[0]==='N'?[byId(X.tok)]:a[0]==='1'?(mine.length?[pick()]:[]):[a[0]==='T'?t||(p.ai?mine.reduce((x,y)=>!x||(y.p1||0)>(x.p1||0)?y:x,null):null):byId(src.id)];
      for(const i of L)if(i&&isIncubator(i)){i.t=tokIx('{Phyrexian~0/0~~~Token Artifact Creature Phyrexian');i.layerStamp=nextLayerStamp();X.tg={...info(i),o:i.o};log(p.i,`The Incubator transforms into a ${pow(i)}/${tou(i)} Phyrexian.`,p.i!==HU?'bad':'');queue(G.players[i.c],i,fl(i,'tfi'),{subj:info(i)})}
      refreshLayers();break;
    }
    case'sbp':pairUp(f,p,src,it,sn);break;
    case'uct':case'hxc':case'xlb':case'hlb':case'rgn':playerTurnEffect(f,p,src,it,sn);break;
    case'nmc':case'xnn':case'dnn':case'nrv':case'cns':case'tnn':case'tnv':nameEffect(f,p,src,it,sn,X,N);break;
    case'cab':copyAbility(f,p,src,it,sn,N);break;
    // ecr: encore. For each opponent a copy of the exiled card that has to attack that opponent this turn
    case'ecr':for(const q of foes(p)){
      const had=new Set(p.bf.map(i=>i.id));
      apply0({...f,op:'cp',a:['=','','s','H'],of:{...src,vr:undefined},tg:undefined},p,src,undefined,it);
      for(const i of p.bf)if(!had.has(i.id)&&isTok(i)&&i.eot==='s')i.mst={t:G.turns,d:q.i};
    }break;
    case'eva':{const w=where(src.id);if(w?.z!=='bf')break;const c=f.tg!=null?where(f.tg)?.c:null;if(!c){move(w.c,'ex',{force:1});log(p.i,`${sn} is exiled.`,'q');break}const x=move(c,'bf',{c:p.i});attach(x,w.c);queue(p,x,fl(x,'e'),{subj:info(x)});arrive(x);break}
    case'cbc':{const y=G.stack.at(-1),h=byId(byId(src.id)?.at),L=(y?.fx||[]).filter(g=>g.tg!=null||g.tf!=null);if(!y||!h||y.p===p.i||L.length!==1||L[0].op!=='K'&&L[0].op!=='S'||!matches(h,L[0].a[0])||L[0].a[4]&&!fit(h,L[0].a[4],p)||L[0].tg===h.id)break;L[0].tg=h.id;L[0].tf=L[0].tgs=null;log(p.i,`${sn} redirects ${card(y.c).n} to ${card(h).n}.`,'good');break}
    case'hfr':for(const s of atts(byId(src.id)||{id:-1}))if(card(s).fx.some(g=>g.op==='hfr')){const q=G.players[s.c];log(p.i,`${card(s).n} is sacrificed, ${nm(q)==='you'?'you draw':q.name+' draws'} a card.`);sacr(s);draw(q,1)}break;
    case'ramp':{const b=(G.cb?.bl[src.id]||[]).length-1,i=byId(src.id);if(i&&b>0){i.mp=(i.mp||0)+b*a[0];i.mq=(i.mq||0)+b*a[0]}break}
    case'pbi':{const R=[];for(const q of alive())for(const i of q.gy.filter(i=>card(i).t.startsWith('Basic'))){const x=move(i,'bf',{tap:1});if(x)R.push(x)}log(p.i,`${sn}: ${R.length} basic lands return.`);for(const x of R)etb(x);break}
    case'rfc':{const i=a[0]==='S'?byId(src.id):t||(p.ai&&G.cb?.p!==p.i?(G.cb?.atks||[]).filter(a=>a.def===p.i).map(a=>byId(a.id)).sort((x,y)=>pow(y)-pow(x))[0]:null);if(!i||!G.cb)break;i.tap=0;G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);delete G.cb.bl[i.id];log(p.i,`${sn} removes ${card(i).n} from combat.`,'good');break}
    case'nrt':if(t){t.nrt=G.turns;log(p.i,`${sn}: ${card(t).n} can’t be regenerated this turn.`,'q')}break;
    case'eoc':{const i=byId(src.id);if(i&&where(i.id)?.z==='bf'){i.eoc={t:G.turns,k:a[0]};log(p.i,`${sn}: at end of combat it is ${{d:'destroyed',q:'sacrificed',h:'returned to hand',r:'loses a +1/+1 counter'}[a[0]]}.`,'q')}break} // "sacrifice it / return it to hand / remove a +1/+1 counter from it at end of combat"
    case'wt':{const x=byId(src?.id);if(!t||!x||!x.tap)break;x.wtn??=G.nid++;const e={s:x.id,n:x.wtn};
      if(a[0]==='p'){(t.wtp??=[]).push({...e,stamp:nextLayerStamp(),p:+a[1]||0,q:+a[2]||0,k:a[3]||''});log(p.i,`${sn}: ${card(t).n} gets ${a[1]||'+0'}/${a[2]||'+0'}${a[3]?' and '+a[3]:''} while ${card(x).n} stays tapped.`)}
      else if(a[0]==='f'){tapAll([t]);t.fzt=e;log(p.i,`${sn} taps ${card(t).n}; it stays tapped while ${card(x).n} does.`,t.c===HU?'bad':'')}
      else if(a[0]==='s')gainControl(t,p.i,'c',x,e);break}
    case'wgm':if(cantWin(p)){log(p.i,`${sn}: ${vai(p)?p.name:'you'} can't win the game now.`,'q');break}for(const q of alive())if(q!==p)lose(q,`${sn}: ${vai(p)?p.name+' wins':'you win'} the game`);break;
    case'lgm':lose(p,sn);break;
    case'xse':{const i=a[0]==='T'?t:byId(src.id);if(!i||where(i.id)?.z!=='bf')break;log(p.i,`${sn}: ${card(i).n} is exiled until the next end step.`,'q');move(i,'ex',{force:1});(G.blk??=[]).push({id:i.id,c:i.o});break} // exile it, return it at the beginning of the next end step
    case'lac':{const me=byId(src.id);if(!t||!me)break;strike(t,'#'+pow(me),p,it||src,sn);me.nby={t:G.turns,a:0};break} // "have it deal damage equal to its power to target creature. If you do, ~ assigns no combat damage this turn"
    case'mny':anyNumber(f,p,src,it);break;
    case'mvc':moveEffect(f,p,t,src,X,it,sn);break;
    case'rca':removeCounters(f,p,t,src,X,it,sn);break;
    case'eck':counterAgain(f,p,t,src,X,it,sn);break;
    case'dbp':for(const q of whoP(a[0],p,f,it))doubleSeat(p,q);break;
    case'pcs':copyCounters(f,p,t,src,X,it,sn);break;
    case'nac':{const me=byId(src.id);if(me){me.nby={t:G.turns,a:me.nby?.t===G.turns?me.nby.a:0};log(p.i,`${sn} assigns no combat damage this turn.`,'q')}break}
    case'nes':planEndStep(p,src,a,it,X);break;
    case'tcp':copyTokens(f,p,src,X,it,sn);break;
    case'xtk':removeTokens(f,p,src,X,it,sn);break;
    case'rbi':{if(X.lostSource)break;let w=null;for(const id of a[3]==='dc'?[X.dc?.at(-1)?.id]:X.tg?[X.tg.id]:[(f.tr[0]==='c'?null:it?.subj?.id)??src?.id]){const z=id!=null&&where(id);if(z&&(z.z==='gy'||z.z==='ex')){w=z;break}}if(!w)break;/* dc: the card just discarded; else the creature that died, the target just exiled (Flicker) or the card itself ("exile ~, then return it") */if(a[0]==='h'){move(w.c,'hand');log(p.i,`${sn}: ${card(w.c).n} returns to its owner’s hand.`,'q');break}if(a[0]==='l'){move(w.c,'top');log(p.i,`${sn}: ${card(w.c).n} goes on top of its owner’s library.`,'q');break}const r=move(w.c,'bf',{c:a[2]==='y'?p.i:w.c.o,tap:a[0]==='t'?1:0});if(!r)break;if(a[0]==='t')r.tap=1;if(a[1]){const[k,n]=a[1].split('*');put(r,k,+n||1)}if(a[4]&&(card(r).cr||a[4].includes('Creature')))becomeMore(p,r,a[4],'p',sn,it);log(p.i,`${sn}: ${card(r).n} returns to the battlefield.`,'q');etb(r);break} // "return it (that card) to the battlefield [tapped] under its owner's (your) control [with a … counter on it]"
    case'sux':{const me=byId(src.id);if(!me)break;const ok=i=>i&&i.c===p.i&&i.id!==me.id&&where(i.id)?.z==='bf'&&fit(i,a[0],p);let c=t&&ok(t)?t:null;if(p.ai&&!c){const L=p.bf.filter(ok).sort((x,y)=>val(x)-val(y));if(L[0]&&val(L[0])<val(me)*.9)c=L[0]}
      if(c&&a[2]==='p'){tapAll([c]);log(p.i,`${sn}: ${card(c).n} is tapped instead.`,'q')}else if(c&&a[2]==='x'){log(p.i,`${sn}: ${card(c).n} is exiled instead.`,'q');const r=move(c,'ex');if(r)r.xw=me.id}else if(c){log(p.i,`${sn}: ${card(c).n} is sacrificed instead.`,'q');sacr(c)}else if(a[1]==='t'){tapAll([me]);log(p.i,`${sn} is tapped.`,'q')}else{log(p.i,`${sn} is sacrificed.`,'q');sacr(me)}break} // "sacrifice (tap) ~ unless you sacrifice a …"
    case'ncp':G.ncp=G.turns+alive().length;G.ncpBy=p.i;log(p.i,`${sn}: until the end of ${vai(p)?'the next turn of '+p.name:'your next turn'}, nobody can cast creatures or planeswalkers.`,'bad');break;
    default:return lastingEffect(f,p,src,n,it)}
  return true}
// echo and cumulative upkeep
const cuCost=(a,n)=>{const q=parseCost(/^\d+$/.test(a)?'':a);return{g:(/^\d+$/.test(a)?+a:q.g)*n,pips:Array.from({length:n},()=>q.pips).flat(),x:0}}; // cumulative upkeep: the cost once per age counter
// the part of an upkeep cost that isn't mana, N times over
const timesExtra=(e,n)=>(e||'').replace(/^p(\d+)|(&[DtmE]!|&[SGHRT]![^!&]*!)(\d+)/g,(_,l,h,k)=>l?'p'+l*n:h+k*n);
const dueOf=(i,U)=>{const c=card(i),e=c.fx.find(f=>f.op==='ec'&&f.tr==='N');if(e&&!i.ecd)return{c:e.a[0],e:1};const u=c.fx.find(f=>f.op==='cu'&&f.tr==='N');if(u)return{c:u.a[0],u:1};const k=c.fx.find(f=>f.op==='up'&&f.tr==='N');if(k)return{c:k.a[0],k:1};/* N:upA,FLT,N (Kataki): every FLT permanent has that upkeep; several add up */if(U?.length){let n=0;for(const f of U)if(fit(i,f.a[0],G.players[i.c]))n+=+f.a[1]||0;if(n)return{c:String(n),k:1}}return null};
const dueWorth=(p,x,self)=>(x.life||0)*(p.life<15?1:.35)+(x.disc||0)*1.5+(x.sac?sacPool(p,x.sac).filter(i=>i!==self).sort((a,b)=>val(a)-val(b)).slice(0,x.sac.n).reduce((s,i)=>s+(card(i).land?4:val(i)),0):0)+(x.topx||0)*.2;
function dues(p){const U=all().flatMap(s=>card(s).fx.filter(f=>f.op==='upA'&&f.tr==='N'));for(const i of[...p.bf]){const d=dueOf(i,U);if(!d)continue;const[dm,de]=d.c.split('|'),n=d.u?(i.age||0)+1:1,c=d.u?dm?cuCost(dm,n):{g:0,pips:[],x:0}:parseCost(dm||'0'),e=timesExtra(de,n),x=e?extras(e):null;c.cmc??=c.g+c.pips.length;if(d.e)i.ecd=1;else if(d.u)i.age=(i.age||0)+1;
  if(p.ai){const pl=planPay(p,c);if(pl&&(!x||exOk(p,x,i.id)&&val(i)>dueWorth(p,x,i))&&(d.e?val(i)>3&&G.round>4:d.k?val(i)>=c.cmc*.5:i.age<4)){doPay(p,pl);if(x)exPay(p,x,i.id);log(p.i,`${p.name} pays for ${card(i).n}.`,'q')}else{log(p.i,`${card(i).n} is not paid for and is sacrificed.`,'q');sacr(i)}}
  else G.prompts.push({t:'due',h:p.i,id:i.id,c,...(e&&{e}),s:card(i).n,w:d.e?'Echo':d.k?'Upkeep':'Cumulative upkeep'})}}

// Effects of abilities that trigger at the beginning of a step (requests 368 to 374).
// Modes of "choose one that hasn't been chosen": N:mxu forgets them at the end of the turn, N:mxu,e never does.
const modeKey=f=>f.op+':'+(f.a||[]).join();
const modesForever=i=>card(i).fx.some(f=>f.op==='mxu'&&f.a[0]==='e');
const modesUsed=i=>i?.mu&&(i.mu.t===G.turns||modesForever(i))?i.mu.L:[];
const muAdd=(i,f)=>{if(!i.mu||i.mu.t!==G.turns&&!modesForever(i))i.mu={t:G.turns,L:[]};i.mu.L.push(modeKey(f))};
// kin,EFFECTS[,FILTER]: look at the top card of your library; if it shares a creature type with this creature (or fits FILTER)
// you may reveal it, and then the effects happen (kinship, CR 702.- ability word). Whoever looks sees the card in any case.
function kinship(f,p,src,it,sn){
  const i=p.lib[0];
  if(!i)return;
  const L=eplFx(f.a[0]),I={...it,id:src.id,sid:src.id},fits=f.a[1]?fit(i,f.a[1],p):sharesType(card(i),[byId(src.id)||src]);
  log(p.i,`${sn}: ${vai(p)?p.name+' looks':'You look'} at the top card of ${vai(p)?'their':'your'} library.`,'q');
  if(!fits){rulePick(p,['kin',src.id,it.g],`${sn}: the top card of your library`,['Continue'],0,{seat:p.i,names:[card(i).n]});return}
  const good=L.reduce((s,e)=>s+eplWorth(p,e,I),0)>=0;
  if(rulePick(p,['kin',src.id,it.g],`${sn}: ${card(i).n}`,['Reveal it','Leave it unrevealed'],good?0:1,null,[cardChoice(i),cardChoice(i)],`${sn}: look at the top card`))return;
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${card(i).n}.`);
  cxo(it).did=1;
  eplRun(L,p,src,I,sn,p);
}
// rop[,n]: this creature attacks an opponent chosen at random this combat if able (n: one it didn't attack in your last combat;
// if there is none, tap it). i.la is the player it attacked in that combat, set by declare.
function randomAttack(f,p,src,sn){
  const i=byId(src.id),last=i?.la;
  if(i)delete i.la;
  const L=foes(p).filter(q=>f.a[0]!=='n'||q.i!==last);
  if(!L.length){if(i&&f.a[0]==='n')tapAll([i]);return}
  const q=pick(L);
  log(p.i,`${sn}: ${q.name} is chosen at random.`);
  if(i)i.mst={t:G.turns,d:q.i};
}
// ctm,WHAT[,low]: the player with the most WHAT (life, hand or permanents of a filter) gains control of this permanent. A tie
// means that nobody has more than each other player; with low (the lowest) the controller of the ability picks one of the tied.
function controlByCount(f,p,src,it,sn){
  const [what,low]=f.a,v=q=>what==='life'?q.life:what==='hand'?q.hand.length:countOf(q,what);
  const i=byId(src.id);
  if(!i||src.objectId!=null&&i.objectId!==src.objectId)return;
  const A=alive(),m=Math[low?'min':'max'](...A.map(v)),T=A.filter(q=>v(q)===m);
  if(T.length>1&&!low)return;
  const q=T[rulePick(p,['ctm',src.id,it.g],`${sn}: who gains control of it?`,T.map(q=>q.name),Math.max(0,T.indexOf(p)))];
  if(q.i===i.c)return;
  cxo(it).tg=info(i);
  gainControl(i,q.i,'',src);
}
// lpw: destroy the creature with the least power; its controller chooses among tied ones
function weakest(p,src,it,sn){
  const L=all().filter(i=>card(i).cr),m=Math.min(...L.map(pow)),T=L.filter(i=>pow(i)===m);
  if(!T.length)return;
  const D=T.sort((x,y)=>(x.c===p.i)-(y.c===p.i)||(x.c===p.i?val(x)-val(y):val(y)-val(x)));
  const i=D[rulePick(p,['lpw',src.id,it.g],`${sn}: which creature is destroyed?`,D.map(x=>`${card(x).n} (${G.players[x.c].name})`),0,null,D.map(cardChoice))];
  strike(i,'d',p,it,sn);
}
// Payments an epl choice offers besides mana, life, a sacrifice and a discard:
//   mil,N           mill N cards (only with that many cards in the library)
//   ygy,N,FILTER,ZONE[,top]  cards from your graveyard: ex into exile, bot to the bottom of the library; top: the topmost one that fits
//   rct,KIND,N      remove N counters of a kind from this permanent
//   en,N            pay N energy
const gyPay=(q,e)=>{const L=q.gy.filter(i=>!e.a[1]||fit(i,e.a[1],q));return e.a[3]==='top'?L.slice(-1):L};
const DUTY={
  mil:{can:(q,e)=>q.lib.length>=+e.a[0],worth:(q,e)=>q.lib.length<=+e.a[0]+3?-20:-.1*e.a[0],text:e=>`mill ${e.a[0]==='1'?'a card':e.a[0]+' cards'}`,
    run:(q,e,src,it)=>apply0({tr:'S',op:'I',a:[e.a[0],'Y']},q,src,undefined,it)},
  ygy:{can:(q,e)=>gyPay(q,e).length>=+e.a[0],worth:(q,e)=>-.15*e.a[0],
    text:e=>`${e.a[2]==='ex'?'exile':'put'} ${e.a[3]==='top'?'the top':e.a[0]==='1'?'a':e.a[0]} ${e.a[1]?e.a[1].toLowerCase()+' ':''}card${e.a[0]==='1'?'':'s'} ${e.a[3]==='top'?'of':'from'} your graveyard${e.a[2]==='ex'?'':' on the bottom of your library'}`,
    run:(q,e,src,it,sn)=>{
      for(let k=+e.a[0];k-->0;){
        const L=gyPay(q,e).sort((x,y)=>hv(q,x)-hv(q,y));
        if(!L.length)break;
        const i=L[rulePick(q,['ygy',src.id,q.i,k],`${sn}: choose a card from your graveyard.`,L.map(x=>card(x).n),0,null,L.map(cardChoice))];
        log(q.i,`${sn}: ${card(i).n} goes ${e.a[2]==='ex'?'into exile':'to the bottom of the library'}.`,'q');
        move(i,e.a[2]==='ex'?'ex':'lib',{force:1});
      }
    }},
  rct:{can:(q,e,it)=>{const i=byId(it?.sid);return !!i&&(e.a[0]==='p1'?(i.p1||0):cnt(i,e.a[0]))>=+e.a[1]},worth:(q,e)=>-.5*e.a[1],
    text:e=>`remove ${e.a[1]==='1'?'a':e.a[1]} ${ctN(e.a[0])} counter${e.a[1]==='1'?'':'s'} from it`.replace(/counters? counter/,'counter'),
    run:(q,e,src,it,sn)=>{const i=byId(src.id);if(i){take(i,e.a[0],+e.a[1]);log(q.i,`${sn}: ${e.a[1]}× ${ctN(e.a[0])} removed.`,'q')}}},
  en:{can:(q,e)=>(marks(q).energy||0)>=+e.a[0],worth:(q,e)=>-.3*e.a[0],text:e=>`pay ${'{E}'.repeat(+e.a[0])}`,
    run:(q,e,src,it,sn)=>{marks(q).energy-=+e.a[0];log(q.i,`${sn}: ${q.name} pays ${e.a[0]} energy.`,'q')}},
};
// what happens to this permanent itself when nothing is paid, as a loss for its controller
const SELF_LOSS={ss:1,dss:1,i:.5,pho:.3,tps:.25,S:1};
const selfLoss=(q,e,it)=>{const i=byId(it?.sid??it?.id);return i?(i.c===q.i?-1:1)*SELF_LOSS[e.op]*val(i):0};
// ---------- Effects that change a chosen permanent, a spell or a permission for a while ----------
// Called by apply1 for every operation it doesn't know. true = done.

// tgp,FILTER,WHO,KIND,…: one target permanent (WHO: Y yours, O an opponent's, A any; "Yo" another one of yours).
// KIND color: choose a color, the target gets the rules that follow until end of turn, with * for the color
//      color+c, color+a: "from colorless or from the color of your choice", "from artifacts or …"
//      give: the target gets the rules that follow until end of turn
//      type,T,…: it has these types in addition, for good
//      anim: it is also a creature with power and toughness equal to its mana value until end of turn
//      lock: until your next turn it can't attack, block or have its activated abilities activated
//      look,SPEC[,p]: it becomes a color or a basic land type until end of turn (p: for good), see becomeLook
//      shape,TYPE/P/Q/COLORS[,p]: it loses all abilities and becomes such a creature until end of turn (p: for good)
//      awaken,N,T,KEYWORDS: N +1/+1 counters, and it is a 0/0 T creature with those keywords that's still a land, for good
function grantTarget(p,f,i,self){
  const [flt,who]=f.a;
  return (who[0]==='A'||(who[0]==='Y')===(i.c===p.i))&&(i.c===p.i||!has(i,'X'))&&!(who[1]==='o'&&i.id===self)&&(!flt||fit(i,flt,p));
}
const becomesFit=(p,f,i)=>(f.a[7]!=='Y'||i.c===p.i)&&(i.c===p.i||f.a[0][0]!=='T'||!has(i,'X'))&&(!f.a[6]||fit(i,f.a[6],p));
// the computer animates its own permanents: for good the one that costs it least, for a turn one that can attack
function becomeAim(p,f,it){
  // something that isn't a creature yet, otherwise a creature that is smaller than what it becomes
  const fits=p.bf.filter(i=>becomesFit(p,f,i)&&!prot(i,it)),still=fits.filter(i=>!card(i).cr),[P,Q]=(f.a[1]||'').split('/').map(Number);
  const L=still.length||!(P+Q)?still:fits.filter(i=>P>=pow(i)&&Q>=tou(i)&&P+Q>pow(i)+tou(i)),good=(f.a[5]||'').includes('p');
  const quick=(f.a[2]||'').includes('H'),ready=L.filter(i=>!i.tap&&(!i.sick||quick));
  const M=good?L:G.active===p.i&&!G.cb?ready:[];
  return M.sort((x,y)=>(good?(x.sick?1:0)-(y.sick?1:0):0)||val(x)-val(y))[0]||null;
}
// the permanent a computer player chooses, null if none is worth it
function grantAim(p,f,it){
  const self=it?.id,L=all().filter(i=>grantTarget(p,f,i,self)&&!prot(i,it)),best=(M,v=val)=>M.length?M.reduce((a,b)=>v(b)>v(a)?b:a):null;
  const mine=G.active===p.i&&!G.cb;
  switch(f.a[2].split('+')[0]){
    case'give':case'color':{ // something of its own that an opponent aims at
      const aimed=new Set(G.stack.filter(s=>s.p!==p.i).flatMap(targetsOf)),hurt=best(L.filter(i=>i.c===p.i&&aimed.has(i.id)));
      if(hurt)return hurt;
    }
      return mine?best(L.filter(i=>i.c===p.i&&canAtk(i)&&pow(i)>0)):null;
    case'type':return best(L.filter(i=>i.c!==p.i&&!card(i).land&&f.a.slice(3).some(t=>!fit(i,t,p))));
    case'anim':{
      const dies=L.filter(i=>i.c!==p.i&&!card(i).cmc&&!i.p1);
      return best(dies)||(mine?best(L.filter(i=>i.c===p.i&&!i.sick&&!i.tap&&!card(i).mana&&card(i).cmc>1),i=>card(i).cmc):null);
    }
    case'lock':return best(L.filter(i=>i.c!==p.i));
    case'look':return best(L.filter(i=>i.c===p.i),i=>-val(i));
    case'shape':{const L2=L.map(i=>[i,shapeGain(p,f,i)]).sort((a,b)=>b[1]-a[1]);return L2[0]?.[1]>0?L2[0][0]:null}
    case'awaken':return best(L.filter(i=>i.c===p.i),i=>(i.an?5+pow(i):0)-(i.tap?1:0));
  }
  return null;
}
// what a computer player gains: something good of an opponent gets small, or something small of its own gets big
function shapeGain(p,f,i){
  const spec=f.a[3].split('/'),sized=!!spec[1],P=sized?+spec[1]:pow(i),Q=sized?+spec[2]:tou(i),now=val(i),then=P*.8+Q*.4;
  if(!sized&&f.a[4]!=='p'){const n=Math.min(1.5,(i.kw||card(i).kw||'').length*.3);return i.c===p.i?-n:n}
  if(f.a[4]==='p')return i.c===p.i?(i.at!=null||i.cmd?0:then-now-(card(i).loy!=null?3:0)):now-then;
  const fights=G.cb&&!G.cb.done&&(G.cb.atks.some(a=>a.id===i.id)||Object.values(G.cb.bl).flat().includes(i.id));
  return fights&&card(i).cr?(i.c===p.i?1:-1)*(P-pow(i)+(Q-tou(i)))*.4:0;
}
// what the log says about a SPEC of reshape
function shapeT(spec){
  const [type,P,Q]=spec.split('/');
  return 'loses all abilities'+(type?` and becomes a ${P}/${Q} ${type}`:P?` and is ${P}/${Q}`:'');
}
// shp,WHO,FILTER,SPEC[,p]: every such creature of these players loses all abilities and becomes SPEC (as for shape above; + before
// the type: in addition to its other types) until end of turn, p for good. WHO J: the creature this trigger is about.
const shapeHits=(p,f,it,Q)=>f.a[0]==='J'?[byId(it?.subj?.id)].filter(i=>i&&card(i).cr):Q.flatMap(q=>q.bf.filter(i=>card(i).cr&&(!f.a[1]||fit(i,dynF(f.a[1],p,it),p))));
function shapeAll(f,p,src,it,sn){
  const [kind,P,Q,col='']=f.a[2].split('/'),also=kind[0]==='+',forGood=f.a[3]==='p',spec=also?`/${P}/${Q}/${col}`:f.a[2];
  const L=shapeHits(p,f,it,f.a[0]==='J'?[]:whoP(f.a[0],p,f,it));
  for(const i of L){reshape(i,spec,forGood);if(also)addTypes(i,[kind.slice(1)])}
  log(p.i,`${sn}: ${L.length?group(L.map(i=>card(i).n))+(L.length>1?' lose all abilities':' loses all abilities')+(P?` and ${L.length>1?'are':'is'} ${P}/${Q}${kind?' '+kind.replace('+',''):''}`:'')+(forGood?'':' until end of turn'):'nothing to change'}.`,L.some(i=>i.c===HU)&&p.i!==HU?'bad':'q');
}
const shapeSum=(p,f,it,Q)=>shapeHits(p,f,it,Q).reduce((n,i)=>n+shapeGain(p,{a:[0,0,0,f.a[2],f.a[3]]},i),0);
function grantApply(f,p,src,i,sn,it){
  const [,,kind,...x]=f.a,name=card(i).n;
  switch(kind.split('+')[0]){
    case'give':
      for(const rule of x)(i.gx??=[]).push(sh2(rule));
      log(p.i,`${sn}: ${name} gains an ability until end of turn.`,'q');break;
    case'color':{
      const names=colorWords(kind.split('+')[1]),c=names[rulePick(p,['grantColor',src.id,i.id,G.an],sn+' — choose '+(names.length>5?colorNames(names.slice(5))[0].toLowerCase()+' or a color':'a color'),colorNames(names),names.indexOf(pcAI(p,i)))];
      for(const rule of x)(i.gx??=[]).push(sh2(rule).replace(/\*/g,c));
      log(p.i,`${sn}: ${name}, ${c.toLowerCase()}, until end of turn.`,'q');break;
    }
    case'type':addTypes(i,x);log(p.i,`${sn}: ${name} is ${/^[AEIO]/.test(x[0])?'an':'a'} ${x.join(' ').toLowerCase()} in addition to its other types.`,'q');break;
    case'anim':{const n=card(i).cmc;animatePermanent(i,`${n}~${n}~~`);log(p.i,`${sn}: ${name} is a ${n}/${n} artifact creature until end of turn.`,'q');break}
    case'lock':(i.held??=[]).push(p.i);log(p.i,`${sn}: ${name} can’t attack, block or use activated abilities until ${vai(p)?p.name+'’s':'your'} next turn.`,i.c===HU?'bad':'q');break;
    case'look':x[0][0]==='t'?becomeMore(p,i,x[0],x[1],sn,it??null):becomeLook(p,src,i,x[0],x[1]==='p',sn);break;
    case'shape':{
      reshape(i,x[0],x[1]==='p');
      log(p.i,`${sn}: ${name} ${shapeT(x[0])}${x[1]==='p'?'':' until end of turn'}.`,i.c===HU&&p.i!==HU?'bad':'q');break;
    }
    case'awaken':{
      const n=put(i,'p1',+x[0]);
      animatePermanent(i,i.anp=`0~0~${x[2]||''}~${x[1]}`);i.anpStamp=i.anStamp;
      log(p.i,`${sn}: ${name} is a 0/0 ${x[1]} creature with ${n} more +1/+1 counters that’s still a land.`,'q');break;
    }
  }
}
// SPEC as in lookView: c + colors, c+ + colors, l + basic land type. c* one color of the player's choice, c** one or more, l* a basic land type.
// tTYPES/COLORS/P/Q/KEYWORDS: types in addition (colors as for N:bea), with a base power and toughness and keywords; forGood may also be
// cn:KIND: as long as it has such a counter (request 400)
function becomeMore(p,i,spec,until,sn,it){
  let [types,col='',P,Q,kw]=spec.slice(1).split('/');
  if(P==='mv')P=Q=card(i).cmc; // its mana value
  else if(P)[P,Q]=[P,Q??P].map(v=>/^\d+$/.test(v)?+v:Math.max(0,num(v,p,it)||0));
  const forGood=until==='p',w=/^cn:/.test(until||'')?until.slice(3):null,stamp=nextLayerStamp();
  (i.lok??=[]).push({...(!forGood&&w==null&&{t:G.turns}),...(w!=null&&{w}),s:`t${types}/${col}`});
  if(P)if(forGood)i.setPT={stamp,p:+P,q:+Q};else i.bt={t:G.turns,stamp,p:+P,q:+Q};
  if(kw)if(forGood)i.kwPlus=[...new Set((i.kwPlus||'')+kw)].join('');else grantUntilCleanup(i,kw);
  const T=types.split(' ').filter(Boolean),plus=T.filter(t=>t[0]!=='-'),minus=T.filter(t=>t[0]==='-').map(t=>t.slice(1).toLowerCase());
  log(p.i,`${sn}: ${card(i).n} ${plus.length?`is ${/^[AEIO]/.test(plus[0])?'an':'a'} ${plus.join(' ')}${P?` ${P}/${Q}`:''} in addition to its other types`:''}${minus.length?`${plus.length?' and ':''}isn’t ${minus.join(' or ')}`:''}${forGood||w!=null?'':' until end of turn'}.`,'q');
}
function becomeLook(p,src,i,spec,forGood,sn){
  const names=Object.values(PCN);
  if(spec==='c*'||spec==='c**'){
    const usual='WUBRG'.indexOf(card(i).col?.[0]||'W');
    const ask=(have=[])=>{
      const L=Object.keys(PCN).filter(k=>!have.includes(k)),options=[...(have.length?['Done']:[]),...L.map(k=>PCN[k])];
      const k=rulePick(p,['lookColor',src.id,i.id,G.an,have.join('')],sn+' — choose a color'+(have.length?' to add':''),options,have.length?0:usual);
      return have.length?k?[...have,L[k-1]]:null:[L[k]];
    };
    let have=ask();
    for(let next;spec==='c**'&&have.length<5&&(next=ask(have));)have=next;
    spec='c'+have.join('');
  }
  if(spec==='l*'){
    const L=wordGroups[1];
    spec='l'+L[rulePick(p,['lookLand',src.id,i.id,G.an],sn+' — choose a basic land type',L,0)];
  }
  (i.lok??=[]).push({...(!forGood&&{t:G.turns}),s:spec});
  const what=spec[0]==='l'?spec.slice(1):spec==='cC'?'colorless':[...spec.replace(/^c\+?/,'')].map(k=>PCN[k].toLowerCase()).join(' and ');
  log(p.i,`${sn}: ${card(i).n} becomes ${what}${forGood?'':' until end of turn'}.`,'q');
}
// types a permanent has in addition, as long as it stays on the battlefield
function addTypes(i,types){for(const t of types)if(!fit(i,t,G.players[i.c]))(i.armyTypes??=[]).push(t)}

// the damage of a creature with toxic: that many poison counters
const toxic=i=>[...fl(i,'N'),...(G.at?atts(i).flatMap(s=>card(s).fx).filter(f=>f.op==='ga'&&f.a[0]==='X'&&f.a[1].startsWith('N:tox')).map(f=>({op:'tox',a:[f.a[1].split('@')[1]]})):[])].reduce((n,f)=>f.op==='tox'?n+ +f.a[0]:n,0);

// how often this ability of this object has resolved this turn, this time included
function countResolution(src,tr){
  if(!G.resolved||G.resolved.t!==G.turns)G.resolved={t:G.turns,n:{}};
  const key=[src.id,src.objectId??0,tr].join(':');
  return G.resolved.n[key]=(G.resolved.n[key]||0)+1;
}

// Could this effect of a spell or ability target the permanent i? The interface knows the rules of every
// operation (okT); without it (tests of the bare engine) the common ones are checked here.
function couldTarget(p,entry,f,i){
  if(!i||prot(i,entry.trig?{...entry.c,c:p.i}:entry)||i.c!==p.i&&has(i,'X'))return false;
  if(typeof okT==='function'){
    const seat=HU,mode=U.mode;
    HU=p.i;U.mode=null;
    try{return okT(i,f,{f,s:entry.c.id,src:entry.c,it:entry.it||{},x:entry.x})}finally{HU=seat;U.mode=mode}
  }
  if(f.op==='K')return costTargetLegal(p,entry.c,f,i);
  if(f.op==='tgp')return grantTarget(p,f,i,entry.c.id);
  const flt={p:f.a[4],P:f.a[2],t:f.a[1],ut:f.a[0],rg:f.a[1]||'Creature'}[f.op];
  return card(i).cr&&(!flt||fit(i,dynF(flt,p,{...entry.it,id:entry.c.id}),p));
}
const targetsOf=entry=>(entry.fx||[]).flatMap(f=>f?f.tgs||(f.tf!=null?['p'+f.tf]:f.tg!=null?[f.tg]:[]):[]);
const targetsOnly=(entry,id)=>{const T=targetsOf(entry);return T.length>0&&T.every(x=>x===id)};
// copy a spell or ability that targets only `self` for each other creature of p that it could target (Zada, Agrus Kos)
function spreadCopies(p,entry,self,sn){
  const aimed=entry.fx.filter(f=>f.tg===self||f.tgs?.includes(self));
  const L=p.bf.filter(i=>i.id!==self&&card(i).cr&&aimed.every(f=>couldTarget(p,entry,f,i)));
  for(const i of L){
    const id=G.nid++,copy=structuredClone(entry);
    Object.assign(copy,{id,p:p.i,copy:1,c:{...copy.c,c:p.i}});
    for(const k of ['spent','wardFailed','ok','hold','mw','mwe','fb','targetObjects','pendingAP','spreadSeen','returnTo'])delete copy[k];
    if(entry.trig){
      const g=G.nid++;
      if(G.cx?.[entry.it?.g])G.cx[g]=structuredClone(G.cx[entry.it.g]);
      copy.it={...copy.it,g};
    }else{copy.g=id;copy.c.id=G.nid++;copy.c.objectId=nextObject()}
    for(const f of copy.fx){if(f.tg===self)f.tg=i.id;if(f.tgs)f.tgs=f.tgs.map(x=>x===self?i.id:x)}
    copy.ctl=i.c;
    G.stack.push(bindTargets(copy));
    if(entry.trig)zielA(p,i);
    else{zielt(p,i);mgc(p,card(copy.c))}
  }
  log(p.i,`${sn}: ${L.length} cop${L.length===1?'y':'ies'} of ${card(entry.c).n}.`,'q');
}
// "Whenever ~ becomes the target of an ability that targets only it" (tr zo): looked at once, when the ability waits
// on the stack with its targets.
function soleTarget(entry){
  if(!entry?.trig||entry.spreadSeen||entry.copy)return;
  const id=targetsOf(entry)[0],i=typeof id==='number'&&byId(id),rules=i&&targetsOnly(entry,id)?fl(i,'zo'):[];
  if(!rules.length)return;
  entry.spreadSeen=1;
  queue(G.players[i.c],i,rules,{subj:info(i),entry:entry.id,entryCopy:structuredClone(entry)});
}

// apc,ACTS,FILTER,WHO: everything of one player that fits (creatures without a filter). WHO: T target player,
// To target opponent, V the player or the controller of the planeswalker targeted before, else as in whoP (X, F, P, U, O …). ACTS, joined with +, happen in this order:
//   t tap · u untap · z doesn't untap during its controller's next untap step · g goad · o phases out · S gain control for good
//   p/X/Y/KEYWORDS until end of turn · c/KIND/N counters · d x h s destroy, exile, hand, library · #N damage · -N −N/−N
const perPlayer=s=>typeof s==='string'&&s.startsWith('each:');
function boardOf(p,f,it,q){
  const flt=dynF(f.a[1],p,it)||'Creature';
  return q.bf.filter(i=>fit(i,flt,p));
}
const boardSize=(s,p,it)=>s?.[0]==='-'?-(num(s.slice(1),p,it)||0):num(s,p,it)||0;
function boardAct(act,L,p,src,it){
  const [kind,...x]=act.split('/');
  if(/^[dxhs#-]/.test(kind)){
    const X=cxo(it); // "for each creature destroyed this way", as with W
    X.wk=X.wkNontoken=0;
    together(()=>{for(const i of L)if(byId(i.id)===i){
      const token=isTok(i),snap=act==='d'?goneSnap(i):null;
      strike(i,act,p,it||src,null);
      if(snap&&byId(i.id)!==i)recordKill(X,snap);
      if(act==='d'?byId(i.id)!==i:!token){X.wk++;if(!token)X.wkNontoken++}
    }});
    return;
  }
  if(kind==='o'){phaseOut(L.filter(i=>byId(i.id)===i));return}
  const dp=kind==='p'?boardSize(x[0],p,it):0,dq=kind==='p'?boardSize(x[1],p,it):0;
  if(kind==='t')tapAll(L.filter(i=>byId(i.id)===i));
  for(const i of L){
    if(byId(i.id)!==i||kind==='t')continue;
    if(kind==='u')unt(i);
    else if(kind==='z')i.frz=1;
    else if(kind==='g'){if(card(i).cr)goad(i,p.i)}
    else if(kind==='S')gainControl(i,p.i,'',src);
    else if(kind==='p'){i.mp=(i.mp||0)+dp;i.mq=(i.mq||0)+dq;if(x[2])grantUntilCleanup(i,x[2])}
    else if(kind==='c')put(i,x[0],num(x[1]||'1',p,it)||0);
  }
}
// what this is worth to p when it happens to q's permanents
function boardWorth(p,f,it,q){
  const L=boardOf(p,f,it,q),mine=q===p;let sum=0;
  for(const act of f.a[0].split('+')){
    const [kind,...x]=act.split('/');
    for(const i of L){
      let v=0; // the harm for q
      if(kind==='t')v=i.tap?0:card(i).cr?.6:.3;
      else if(kind==='z'||kind==='o')v=.8;
      else if(kind==='u')v=i.tap?-.5:0;
      else if(kind==='g')v=mine?1:.6;
      else if(kind==='S')v=mine?0:val(i)*1.5;
      else if(kind==='p'){const a=boardSize(x[0],p,it),b=boardSize(x[1],p,it);v=b<0&&tou(i)-(i.dmg||0)+b<=0?val(i):-(a+b)*.3+(x[2]?.includes('j')?i.tap||G.active!==p.i?0:.5:x[2]?.includes('A')?.2:0)}
      else if(kind==='c'){const k=num(x[1]||'1',p,it)||0;v=x[0]==='m1'?tou(i)<=k?val(i):k*.8:x[0]==='stun'?.8:-k*.8}
      else if(kind[0]==='#'||kind[0]==='-'){const k=num(kind.slice(1),p,it)||0;v=tou(i)-(i.dmg||0)<=k?val(i):k*(kind[0]==='-'?.3:.1)}
      else v=kind==='d'&&has(i,'I')?0:val(i)*(kind==='h'?.6:1);
      sum+=mine?-v:v*(isTop(q)?1.1:1);
    }
  }
  return sum;
}
// rest: the other effects of the instruction, which may go on with the same player
function boardAim(p,f,it,rest=[]){
  const Q=alive().filter(q=>mayAim(p,q,it)&&(q!==p||!foeOnly(f)));
  const worth=q=>boardWorth(p,f,it,q)+followWorth(p,rest,it,q);
  return Q.length?Q.reduce((a,b)=>worth(b)>worth(a)?b:a):null;
}

function lastingEffect(f,p,src,n,it){
  const a=f.a,X=cxo(it),me=vai(p)?p.name:'You',sn=src?card(src).n:'',here=()=>{const i=byId(src?.id);return i&&(i.objectId??0)===(src.objectId??0)?i:null};
  const subject=()=>{const i=byId(it.subj?.id);return i&&(it.subj.objectId==null||it.subj.objectId===i.objectId)?i:null};
  switch(f.op){
    case'apc':{
      for(const q of whoP(a[2],p,f,it)){
        const L=boardOf(p,f,{...it,id:src?.id},q); // the same permanents for every part of the instruction
        if(!L.length)continue;
        for(const act of a[0].split('+'))boardAct(act,L,p,src,{...it,id:src?.id});
        log(p.i,`${sn}: ${L.length} permanent${L.length===1?'':'s'} of ${nm(q)}.`,q.i===HU&&p.i!==HU?'bad':'q');
      }
      break;
    }
    // bcr,WHO,P/Q,KEYWORDS,TYPES,COLORS,HOW,FILTER,SIDE,RULE (request 272): becomes a creature. WHO: S this, Z the permanent named before, E the enchanted one,
    // T a target (T3 up to three), A all; HOW: p for good, else until end of turn; n only if it isn't a creature, m you may, z not for X = 0. TYPES * is every
    // creature type, = in front replaces the other types. RULE is a quoted ability, only until end of turn. An amount after it: that many +1/+1 counters.
    case'bcr':{
      const who=a[0][0],how=a[5]||'',L=how.includes('z')&&!(it.x>0)?[]:who==='S'?[here()]:who==='E'?[byId(byId(src?.id)?.at)]:who==='Z'?[byId(X.tg?.id)]:who==='K'?(X.toks||[]).map(byId):who==='A'?all().filter(i=>becomesFit(p,f,i)):[f.tg!=null?byId(f.tg):p.ai?becomeAim(p,f,{...it,id:src.id}):null];
      const [P,Q=P]=a[1].split('/').map(v=>/^\d+$/.test(v)?+v:Math.max(0,num(v,p,it)||0));
      for(const i of L){
        if(!i||who==='T'&&(!becomesFit(p,f,i)||prot(i,{...src,c:p.i}))||how.includes('n')&&card(i).cr)continue;
        // "you may have it become …": a computer player only wants it on its own turn, before combat
        if(how.includes('m')&&!rulePick(p,['become',src.id,i.id,G.an],`${sn} — ${card(i).n} becomes a ${P}/${Q} creature?`,['No','Yes'],G.active===p.i&&!G.cb&&(!i.sick||has(i,'H'))?1:0))continue;
        animatePermanent(i,[P,Q,a[2]||'',a[3]||'',...(a[4]?[a[4]]:[])].join('~'));
        if(how.includes('p')&&LASTING==null){i.anp=i.an;i.anpStamp=i.anStamp;delete i.anu}
        if(a[8])(i.gx??=[]).push(sh2(a[8]));
        if(how.includes('U'))unt(i);
        if(a[9]){const n=Math.max(0,num(a[9],p,it)||0);if(n)put(i,'p1',n)}
        // k, earthbend: "When it dies or is exiled, return it to the battlefield tapped under your control."
        if(how.includes('k'))(i.ebk??=[]).push({p:p.i,s:{id:src.id,k:src.k,c:p.i,o:src.o??p.i,...(src.t!=null&&{t:src.t})}});
        if(who==='T')X.tg={...info(i),o:i.o};
        log(p.i,`${sn&&i.id!==src.id?sn+': ':''}${card(i).n} becomes a ${P}/${Q} creature${how.includes('p')&&LASTING==null?'':' '+lastingEnd()}.`,i.c===HU&&p.i!==HU?'bad':'q');
      }
      refreshLayers();
      break;
    }
    // dtn,FILTER,WHO: detain everything that fits
    case'dtn':{
      const L=all().filter(i=>fit(i,a[0],p)&&(a[1]!=='O'||i.c!==p.i));
      for(const i of L)(i.held??=[]).push(p.i);
      if(L.length)log(p.i,`${sn}: ${group(L.map(i=>card(i).n))} can’t attack, block or use activated abilities until ${vai(p)?p.name+'’s':'your'} next turn.`,L.some(i=>i.c===HU)?'bad':'q');
      break;
    }
    case'shp':shapeAll(f,p,src,it,sn);break;
    case'tgp':{
      const i=f.tg!=null?byId(f.tg):p.ai?grantAim(p,f,{...src,...it,id:src.id}):null;
      if(i&&grantTarget(p,f,i,src.id)&&!prot(i,{...src,c:p.i}))grantApply(f,p,src,i,sn,it);
      break;
    }
    // pho,WHO: ~ (S), the enchanted or equipped permanent (E), the permanent of the event (J) or the target chosen before (Z) phases out
    // lok,WHO,SPEC[,p]: the same permanents, or everything that fits (A, then a filter), become a color or a land type
    case'pho':case'lok':{
      const same=x=>{const i=byId(x?.id);return i&&(x.objectId==null||(i.objectId??0)===x.objectId)?i:null};
      const L=a[0]==='A'?all().filter(i=>fit(i,a[3],p)&&!(a[4]==='Y'&&i.c!==p.i)):[a[0]==='S'?here():a[0]==='E'?byId(byId(src?.id)?.at):a[0]==='J'?subject():same(X.tg)].filter(Boolean);
      if(f.op==='pho'){for(const i of L)log(p.i,`${card(i).n} phases out.`,i.c===HU&&p.i!==HU?'bad':'q');phaseOut(L)}
      else{
        let spec=a[1];
        if(spec[0]==='t')for(const i of L)becomeMore(p,i,spec,a[2],sn,it);
        else for(const i of L){becomeLook(p,src,i,spec,a[2]==='p',sn);spec=i.lok.at(-1).s}
      }
      break;
    }
    // flg,FILTER[,1]: you may cast spells that fit this turn as though they had flash (1: only the next one)
    case'flg':{
      if(p.flg?.t!==G.turns)p.flg={t:G.turns,L:[]};
      p.flg.L.push({f:a[0]||'',...(a[1]&&{one:1})});
      log(p.i,`${sn}: ${vai(p)?p.name:'you'} can cast ${a[1]?'the next ':''}${a[0]?flTxt(a[0])+' ':''}spell${a[1]?'':'s'} this turn as though ${a[1]?'it':'they'} had flash.`,'q');break;
    }
    // xnm[,O][,d]: search the graveyard, hand and library of the controller (O: owner) of the card before for all cards with
    // its name and exile them; d: that player draws a card for each one exiled from their hand
    case'xnm':{
      const x=X.tg,q=x&&G.players[a[0]==='O'?x.o??x.c:x.c];
      if(!q||q.dead||!x.n||x.fd)break;
      const V=startSearch(p,sn); // a rule about searching stops only the library
      const L=(V?['gy','hand','lib']:['gy','hand']).flatMap(z=>(z==='lib'?V.lookIn(q):q[z]).filter(i=>card(i).n===x.n)),hand=L.filter(i=>q.hand.includes(i)).length;
      together(()=>{for(const i of L)move(i,'ex',{force:1})});
      shuffle(q.lib);
      log(p.i,`${sn}: ${L.length} more ${x.n} exiled from ${nm(q)==='you'?'your':q.name+'’s'} graveyard, hand and library.`,q.i===HU&&p.i!==HU?'bad':'q');
      if(a[1]==='d'&&hand)draw(q,hand);
      break;
    }
    case'sty':{const i=subject();if(i)addTypes(i,a);break} // that creature has these types in addition
    case'dntog':dnSet(G.dn==='night'?'day':'night');break; // if it's night, it becomes day; otherwise, it becomes night
    case'skw':{const i=subject();if(i)grantUntilCleanup(i,a[0]);break} // that creature gains keywords until end of turn
    case'evs':{const i=subject();if(i)strike(i,a[0],p,it,sn);break} // the permanent of the event, whatever its type
    // The next spell that fits costs N less this turn; N is counted now. A third argument: t = every such spell this turn,
    // g = the next one, whenever that is.
    case'nsr':{
      const k=num(a[1],p,{...it,id:src.id})||0;
      if(!p.nsr||p.nsr.t!==G.turns)p.nsr={t:G.turns,L:(p.nsr?.L||[]).filter(r=>r.go)};
      p.nsr.L.push({flt:a[0],n:k,...(a[2]==='t'&&{all:1}),...(a[2]==='g'&&{go:1})});
      const kind=a[0]==='faceDown'?'face-down ':a[0]?flTxt(a[0])+' ':'';
      log(p.i,a[2]==='t'?`${sn}: ${kind}spells cost ${k} less this turn.`:`${sn}: the next ${kind}spell${a[2]==='g'?'':' this turn'} costs ${k} less.`,'q');break;
    }
    // Exile the top N cards; one of those that fit may be cast this turn (af: it has affinity for artifacts).
    case'xpo':{
      const L=p.lib.slice(0,num(a[0],p,it)||0),names=L.map(i=>card(i).n),group1=G.nid++;
      for(const {id} of L){
        move(byLib(p,id),'ex',{force:1});
        const w=where(id);
        if(w?.z==='ex')Object.assign(w.c,{av:src.id,xp:{p:p.i,t:G.turns,s:src.id,flt:a[1],one:group1,...(a[2]==='af'&&{af:1})}});
      }
      if(L.length)log(p.i,`${sn}: ${group(names)} in exile, ${vai(p)?p.name:'you'} can cast one ${flTxt(a[1])} spell from among them this turn.`);
      break;
    }
    // Each opponent with N or more poison counters exiles their top card face down; you may look at it and play it.
    case'xpc':for(const q of foes(p)){
      if((q.pm?.poison||0)<+a[0]||!q.lib.length)continue;
      const {id}=q.lib[0];
      move(q.lib[0],'ex',{force:1});
      const w=where(id);
      if(w?.z==='ex')Object.assign(w.c,{av:src.id,fdx:p.i,xp:{p:p.i,t:null,s:src.id,any:1}});
      log(p.i,`${sn}: ${nm(q)==='you'?'you exile':q.name+' exiles'} the top card of ${nm(q)==='you'?'your':'their'} library face down.`,q.i===HU?'bad':'q');
    }break;
    // The n-th time this ability resolves in a turn, the n-th list of commands (§ between commands, @ for commas) happens.
    case'nth':{
      // an entry with * in front also counts for every later time ("otherwise")
      const k=countResolution(src,f.tr)-1,list=(a[k]??(a.at(-1)?.[0]==='*'?a.at(-1):''))?.replace(/^\*/,'');
      for(const cmd of list?list.split('§'):[])apply(parseFx(f.tr.replace(/[=?~].*/,'')+':'+sh2(cmd)),p,src,undefined,it);
      break;
    }
    case'amn':for(const k of a[0])floatMana(p,k,1,src,a[1]==='k');log(p.i,`${sn}: ${[...a[0]].map(k=>'{'+k+'}').join('')}.`,'q');break;
    // Equipment on the creature of the event moves to ~.
    case'aeq':{
      const i=here(),host=subject(),dead=!host&&it.subj;
      const L=(host?atts(host).filter(s=>card(s).t.includes('Equipment')).map(s=>s.id):dead?.eq||[]).map(byId)
        .filter(s=>s&&card(s).t.includes('Equipment')&&(host||s.at==null||s.at===it.subj.id)&&s.id!==i?.id);
      if(!i||!card(i).cr||!L.length)break;
      if(rulePick(p,['moveEquipment',src.id,it.g],`${sn} — attach ${group(L.map(s=>card(s).n))}?`,['Attach','Decline'],p.ai&&val(i)<.5?1:0,null,null,sn+' may take the Equipment'))break;
      for(const s of L)if(!repels(i,s))attach(s,i); // nothing is targeted here
      break;
    }
    // You may unattach an Equipment from a creature you control: that creature is tapped and gains the keywords.
    case'ueq':{
      const L=p.bf.flatMap(i=>card(i).cr?atts(i).filter(s=>card(s).t.includes('Equipment')).map(s=>[s,i]):[]);
      const k=rulePick(p,['unattach',src.id,it.g,L.map(([s])=>s.id)],sn+' — unattach an Equipment',
        ['Decline',...L.map(([s,i])=>`${card(s).n} from ${card(i).n}`)],0,null,[null,...L.map(([,i])=>cardChoice(i))]);
      if(!k||!L[k-1])break;
      const [s,i]=L[k-1];
      comesOff(s);
      if(!i.tap){i.tap=1;btEv(p,i)}
      grantUntilCleanup(i,a[0]);
      break;
    }
    // Your creatures gain each of these keywords that one of them has.
    case'okw':{
      // > is skulk, which is a blocking rule (N:ub,>) and not a keyword letter
      const L=p.bf.filter(i=>card(i).cr),skulk=i=>fl(i,'N').some(f=>f.op==='ub'&&f.a[0]==='>'&&!f.a[1]);
      const found=[...a[0]].filter(k=>L.some(i=>k==='>'?skulk(i):has(i,k))),keys=found.filter(k=>k!=='>').join('');
      for(const i of L){
        grantUntilCleanup(i,keys);
        if(found.includes('>')&&!skulk(i))(i.gx??=[]).push('N:ub,>');
      }
      if(found.length)log(p.i,`${sn}: ${vai(p)?p.name+'’s':'your'} creatures have ${found.map(k=>k==='>'?'skulk':KWN[k]||k).join(', ')} until end of turn.`,'q');
      break;
    }
    // ckw,KEYS,WHO,HOW: choose one of these keywords (+ a +1/+1 counter). WHO gains it until end of turn: '' your creatures,
    // S this card, Z the target, J the trigger's creature, X the attached creature, N the new token; HOW c: as a counter,
    // e: the counter it enters with. (request 261)
    case'ckw':{
      const self=byId(src.id),L=!a[1]?p.bf.filter(i=>card(i).cr):[a[1]==='S'?(self&&(src.objectId==null||self.objectId===src.objectId)?self:null):byId({Z:X.tg?.id,J:it.subj?.id,X:self?.at,N:X.tok}[a[1]])].filter(Boolean);
      if(!L.length)break;
      const keys=[...a[0]],how=a[2]||'',name=k=>k==='+'?'+1/+1':KWN[k]||k,main=keywordChoice(p,L,keys);
      const k=keys[rulePick(p,['chooseKeyword',src.id,it.g],sn+' — choose '+(how?'a counter':'an ability'),keys.map(name),main)];
      for(const i of L)if(how)put(i,k==='+'?'p1':k,1);else grantUntilCleanup(i,k);
      log(p.i,how?`${card(L[0]).n} gets a ${name(k)} counter.`:`${sn}: ${a[1]?card(L[0]).n+' gains':'creatures '+(vai(p)?p.name+' controls':'you control')+' gain'} ${name(k)} until end of turn.`,'q');break;
    }
    // Flip a coin for each permanent that fits; those with tails are destroyed.
    case'cfw':{
      const L=all().filter(i=>fit(i,a[0],p)),sure=p.flT!==G.turns&&stat(p,'flh').length>0,tails=L.filter((i,k)=>!flipCoin(p,src,it,sn,k,sure));if(L.length)p.flT=G.turns;
      log(p.i,`${sn}: ${L.length} coin flip${L.length===1?'':'s'}, tails for ${group(tails.map(i=>card(i).n))||'nobody'}.`,'q');
      together(()=>{for(const i of tails)if(byId(i.id))strike(i,'d',p,{},null)});
      break;
    }
    // The defending player chooses a card in your graveyard; it returns with a +1/+1 counter and more types.
    case'dcr':{
      const q=G.players[it.def??-1],L=p.gy.filter(i=>fit(i,a[0],p));
      if(!q||!L.length)break;
      const worst1=L.reduce((x,y)=>val(y)<val(x)?y:x);
      const i=L[rulePick(q,['chooseReturn',src.id,it.g,L.map(i=>i.id)],`${sn} — choose the card that returns for ${p.name}`,L.map(i=>card(i).n),L.indexOf(worst1),null,L.map(cardChoice))];
      const r=move(i,'bf',{c:p.i});
      if(!r)break;
      addTypes(r,a.slice(1));put(r,'p1',1);
      log(p.i,`${sn}: ${card(r).n} returns, chosen by ${nm(q)}.`,p.i!==HU?'bad':'');
      etb(r);break;
    }
    // Reveal the top ten cards: for each color pair one card that is exactly those colors goes to the hand.
    case'cpr':{
      const top=p.lib.slice(0,+a[0]),got=[];
      log(p.i,`${sn} reveals ${group(top.map(i=>card(i).n))}.`,'q');
      const cols='WUBRG';
      for(let x=0;x<5;x++)for(let y=x+1;y<5;y++){
        const L=top.filter(i=>{const c=card(i).col;return c.length===2&&c.includes(cols[x])&&c.includes(cols[y])});
        if(!L.length)continue;
        const best=L.reduce((b,i)=>hv(p,i)>hv(p,b)?i:b);
        got.push(L[rulePick(p,['colorPair',src.id,it.g,L.map(i=>i.id)],`${sn} — ${PCN[cols[x]].toLowerCase()} and ${PCN[cols[y]].toLowerCase()}`,L.map(i=>card(i).n),L.indexOf(best),null,L.map(cardChoice))]);
      }
      for(const i of got)move(i,'hand',{force:1});
      const rest=top.filter(i=>!got.includes(i));
      p.lib=p.lib.filter(i=>!rest.includes(i));p.lib.push(...shuffle(rest));
      log(p.i,`${sn}: ${group(got.map(i=>card(i).n))||'no card'} to hand.`);break;
    }
    // Exile ~, it returns under its owner's control at the beginning of your next upkeep.
    case'xup':{
      const i=here();
      if(!i)break;
      log(p.i,`${sn} is exiled until ${vai(p)?p.name+'’s':'your'} next upkeep.`,'q');
      move(i,'ex',G.players[i.o].ai?{force:1}:{});
      const w=where(i.id);
      if(w?.z==='ex')w.c.rup={p:p.i,k:a[0]||''};
      break;
    }
    // An additional combat phase after this main phase; your creatures untap as it begins.
    case'xcm':{
      if(G.active!==p.i||G.cb||!/Main$/.test(G.step))break;
      G.xc=(G.xc||0)+1;if(a[0]!=='-')G.xcu=(G.xcu||0)+1; // -: without untapping at its beginning
      if(p.ai){
        const next=G.tasks.findIndex(t=>t.t==='attack'||t.t==='stp'&&t.k===5);
        G.tasks.splice(Math.max(0,next),0,{t:'attack',p:p.i});
      }
      log(p.i,`${sn}: additional combat phase after this phase.`,p.i!==HU?'bad':'');break;
    }
    // The spell of the event is exiled as it resolves and returns to its owner's hand at the beginning of the next end step.
    case'rsp':{const s=G.stack.find(s=>!s.trig&&!s.copy&&s.c?.id===it.subj?.id);if(s)s.returnTo={p:p.i,n:sn};break}
    // copies of the spell of the event for each other creature it could target
    case'spc':{
      const s=G.stack.find(s=>!s.trig&&s.c?.id===it.subj?.id)||it.lastSpell;
      if(s&&targetsOnly(s,src.id))spreadCopies(p,s,src.id,sn);
      break;
    }
    case'spa':{const s=G.stack.find(s=>s.id===it.entry)||it.entryCopy;if(s)spreadCopies(p,s,src.id,sn);break}
    // Return the target spell to its owner's hand (a permanent instead is an ordinary K, chosen in queue).
    case'rso':{
      const k=G.stack.findIndex(s=>s.id===it.ctr&&!s.trig);
      if(k<0)break;
      const [s]=G.stack.splice(k,1);
      log(p.i,`${sn}: ${card(s.c).n} returns to its owner’s hand.`,s.p===HU&&p.i!==HU?'bad':'');
      if(!s.copy)toZone(s.c,s.fb?'ex':'hand');
      break;
    }
    default:return false;
  }
  return true;
}
// A spell that leaves the stack is still copied by a trigger that waits for it (its last known information).
function keepForCopies(spell){for(const s of G.stack)if(s.trig&&s.it?.subj?.id===spell.c?.id&&s.fx?.some(f=>f.op==='spc'))s.it.lastSpell=structuredClone(spell)}
const byLib=(p,id)=>p.lib.find(i=>i.id===id);
const flTxt=s=>s.toLowerCase().split('/').join(' or ');
// "return target spell or permanent to its owner's hand": the player says first which of the two it is
function spellOrPermanent(p,src,f,it){
  const S=G.stack.filter(s=>!s.trig&&!s.ab).reverse();
  const permanent={...f,op:'K',a:['caepl','h','1']};
  if(!S.length)return permanent;
  const foe=S.findIndex(s=>s.p!==p.i);
  const k=rulePick(p,['spellOrPermanent',src.id,it.g,S.map(s=>s.id)],card(src).n+' — return a spell or a permanent',
    ['A permanent',...S.map(s=>card(s.c).n+' ('+G.players[s.p].name+')')],p.ai?foe+1:0,null,[null,...S.map(s=>({...cardChoice(s.c),stackId:s.id}))]);
  if(!k)return permanent;
  it.ctr=S[k-1].id;
  return f;
}
// cards that come back at the beginning of p's upkeep (xup)
function returnAtUpkeep(p){
  for(const q of G.players)for(const i of [...q.ex])if(i.rup?.p===p.i){
    const {k}=i.rup;
    delete i.rup;
    const r=move(i,'bf',{c:i.o});
    if(!r)continue;
    if(k)r.kx=(r.kx||'')+k;
    log(r.c,`${card(r).n} returns to the battlefield.`,r.c!==HU?'bad':'');
    etb(r);
  }
}
// ---------- Stack ----------
const mgc=(p,c)=>{if(c.inst||c.sorc)for(const s of withEm(p))queue(p,s,fl(s,'mg'),{subj:{id:-1,c:p.i,n:c.n,mv:c.cmc,t:c.t,p:0,q:0}})};
// CR 601.2d. Announce the division before paying. Store one ordinary
// target per share so a departed target never redirects its damage.
function divideLegal(p,i,t,kind,filter){
  return !!t&&(kind==='c'?card(t).cr:card(t).cr||card(t).loy!=null||card(t).bat)&&
    (!filter||fit(t,filter,p))&&!prot(t,i)&&(t.c===p.i||!has(t,'X'));
}
function divideDamage(p,i,f,x,context={}){
  let left=num(f.a[0],p,{...context,id:i.id,x}),limit=+f.a[1]||left;
  if(!Number.isSafeInteger(left)||left<1||limit<1)return [];
  const kind=f.a[2]||'cpf',filter=dynF(f.a[3],p,{...context,id:i.id,x});
  const targets=all().filter(t=>divideLegal(p,i,t,kind,filter))
    .map(t=>({tg:t.id,label:card(t).n+' #'+t.id+' ('+G.players[t.c].name+')',own:t.c===p.i,need:card(t).cr?Math.max(1,tou(t)-(t.dmg||0)):Infinity}));
  if(kind.includes('f'))for(const q of alive())if(mayAim(p,q))targets.push({tf:q.i,label:q.name,own:q===p,need:Math.max(1,q.life)});
  const result=[];
  while(left&&targets.length&&limit>0){
    const key=['divide',i.id,result.length,left];
    let best=targets.findIndex(t=>!t.own&&t.need<=left);
    if(best<0)best=targets.findIndex(t=>!t.own&&t.tf!=null);
    const j=rulePick(p,key,card(i).n+' — '+left+' damage left',targets.map(t=>t.label),p.ai?Math.max(0,best):0,null,
      targets.map(t=>t.tf!=null?{seat:t.tf}:cardChoice(byId(t.tg))));
    const t=targets.splice(j,1)[0];limit--;
    let n=left;
    if(limit&&targets.length&&left>1){
      if(p.ai)n=Math.min(left,t.need);
      else {
        // A page is bounded even when a large X was announced.
        let lo=1,hi=left;
        while(hi-lo>=32){
          const mid=lo+Math.floor((hi-lo)/2);
          if(rulePick(p,[...key,lo,hi],'Damage to '+t.label,[lo+'–'+mid,(mid+1)+'–'+hi]))lo=mid+1;else hi=mid;
        }
        n=lo+rulePick(p,[...key,lo],'Damage to '+t.label,Array.from({length:hi-lo+1},(_,k)=>String(lo+k)));
      }
    }
    result.push({tr:f.tr,op:'K',a:[kind,'#'+n,'1','',filter||''],...(t.tf!=null?{tf:t.tf}:{tg:t.tg})});
    left-=n;
  }
  return result;
}
// Offers the cost of a divided trigger while it resolves. A person decides
// through rulePick, a computer player weighs it like any other optional cost.
function payDivided(p,it,ctx){
  const f={tr:'e',op:'K',pay:it.price,a:[]},x=extras(it.price.split('|')[1]);
  if(p.ai){
    // Each share counts, but only the first one carries the cost.
    const worth=it.fx.reduce((sum,s)=>sum+(s.tf!=null?+s.a[1].slice(1)*.5:divideWorth(p,byId(s.tg),+s.a[1].slice(1))),0);
    const sac=x.sac?aiSac(p,x.sac,x.sac.o?it.c.id:null):[];
    if(worth<=sac.reduce((sum,i)=>sum+val(i)*.8,0))return false;
  }
  const plan=ids=>varyPlan(p,x,ids&&{S:ids},it.c.id,()=>planPay(p,parseCost(payStr(p,f))));
  let mana=plan();
  if(!mana||!exOk(p,x,it.c.id))return false;
  const S=[];
  if(!p.ai){
    let L=x.sac?sacPool(p,x.sac,x.sac.o?it.c.id:null):[];
    if(x.sac?.n===1)L=L.filter(i=>plan([i.id])); // not the Treasure whose mana is needed
    if(rulePick(p,['payDivided',it.c.id,it.id],card(it.c).n+' — pay the cost?',['Pay','Decline'])===1)return false;
    if(x.sac)for(let k=0;k<x.sac.n;k++){
      const j=rulePick(p,['payDivided',it.c.id,it.id,k,L.map(i=>i.id)],card(it.c).n+' — sacrifice',
        L.map(i=>card(i).n+' #'+i.id),0,null,L.map(cardChoice));
      S.push(L.splice(j,1)[0].id);
    }
  }
  if(S.length)mana=plan(S)||mana;
  doPay(p,mana);
  const paid=exPay(p,x,it.c.id,S.length?{S}:{});
  if(paid.sac)ctx.sac=paid.sac;
  return true;
}
const divideWorth=(p,t,n)=>!t?0:t.c===p.i?-val(t):card(t).cr&&tou(t)-(t.dmg||0)>n?.2*n:val(t);
// These effects ask nothing, so they belong to the same resolution as the divided damage before them.
const quietAfter=f=>!f.m&&!f.pay&&(f.op==='P'&&f.a[1]==='S'||f.op==='b'||f.op==='H'&&!f.a[1]||f.op==='D'&&(!f.a[1]||f.a[1]==='Y'));
function cast(p,i,o={}){
  if(splitSecondActive())return null;
  if(!o.copy&&(zoneBan(p,i)||!o.pay?.pl&&(timeBan(p,1)||i.vr!=='fd'&&noCastNow(p,o.f?card(i).back||card(i):card(i),i))))return null; // free spells of an effect, too (cascade under Drannith Magistrate)
  // disturb: the back face is cast from the graveyard
  if(o.pay?.gk==='Di'&&card(i).back)o={...o,f:1};
  if(o.f&&card(i).mode==='Pre')return null;
  const prepared=i.preparedBy!=null?preparedSource(i):null;
  if(i.preparedBy!=null&&(!prepared||prepared.c!==p.i||!p.ex.includes(i)||!o.pay?.pl||!canCast(p,i)))return null;
  if(o.pay?.target!=null&&card(i).fx.some(f=>f.tr==='N'&&f.op==='targetLess')){
    const target=byId(o.pay.target),f=card(i).fx.find(f=>f.tr==='S'&&f.op==='K');
    if(!target||!f||(target.objectId??0)!==o.pay.objectId||!costTargetLegal(p,i,f,target))return null;
  }
  const requiredCounter=[counterOf(o.f?card(i).back:card(i),o.kick||o.pay?.kick)].find(f=>f&&(!f.cnd||KIK.test(f.cnd)));
  if(requiredCounter&&!o.alt&&!o.copy&&!ctrOk(requiredCounter,G.stack.find(s=>s.id===o.ctr)))return null;
  // o: {pay, x, alt, f(face), gk(from the graveyard), em(emerge)}
  if(o.pay?.fd&&morphOf(card(i)))i.vr='fd';G.an=(G.an||0)+1;const w=where(i.id),c=o.f?card(i).back:card(i);let sc=o.sacs||[];
  // S?kik:divide,… counts only with the kicker; what was spent is known later (divide,…,COND in the last place)
  const split=c.fx.find(f=>f.tr==='S'&&f.op==='divide'&&(!f.cnd||cond(f.cnd,p,i,{kick:o.kick||o.pay?.kick,x:o.x,surge:o.pay?.surge})));
  const shares=split&&divideDamage(p,i,split,o.x??o.pay?.x??0);
  if(split&&!shares.length&&num(split.a[0],p,{x:o.x??0})!==0)return null;
  const casualty=!o.copy&&(c.inst||c.sorc)&&c.fx.find(f=>f.tr==='N'&&f.op==='casualty');
  let victim;
  if(casualty){
    const n=+casualty.a[0],L=p.bf.filter(b=>card(b).cr&&pow(b)>=n&&!sc.includes(b.id)&&(card(b).land||!noLifeOrSacrifice()));
    const pick=rulePick(p,['casualty',i.id,L.map(b=>b.id)],c.n+' — Casualty '+n,
      ['Decline',...L.map(b=>'Sacrifice '+card(b).n+' ('+pow(b)+'/'+tou(b)+')')],p.ai?L.findIndex(b=>isTok(b)&&pow(b)===n)+1:0,null,[null,...L.map(cardChoice)]);
    victim=L[pick-1];
  }
  const ms=c.fx.some(f=>f.op==='e'&&f.a[0]==='ms')?(o.pay?.pl?total(costOf(p,i),o.x||0):0):null;
  const byLife=w.z==='lib'&&topLife(p,i)&&!!o.pay?.pl;
  if(w.z==='cmd')p.tax[i.id]=(p.tax[i.id]||0)+2;w.p[w.z].splice(w.i,1);if(w.z==='gy')gyDeparture(w.p,w.c);const spent=o.pay?.pl?doPay(p,o.pay.pl,i):null;if(byLife&&c.cmc)hurt(p,c.cmc,c.n);if(o.pay?.xl)hurt(p,o.x||0,c.n);if(i.xp?.pl&&o.pay?.pl&&c.cmc){hurt(p,c.cmc,c.n)}p.nx=0;if(p.nsr)p.nsr.L=p.nsr.L.filter(r=>r.all||!costHit(i.vr==='fd'?FDSPELL:c,r.flt,p,i));if(i.xp?.one!=null)clearOne(i.xp.one);if(i.xp?.ot){const s=byId(i.xp.s);if(s)s.lpu=G.turns}let ep={};if(o.pay?.gr)useGyRule(p,i,o.pay.gr);
  if(o.pay?.ex)ep=exPay(p,o.pay.ex,i.id,{S:sc,D:o.discs,...o.ch});else for(const id of sc){const x=byId(id);if(x){log(p.i,`${card(x).n} is sacrificed.`,'q');ep.sac=sacr(x)}}
  const helped=(o.pay?.tp||[]).map(byId).filter(h=>h&&!h.tap);for(const h of helped)h.tap=1;if(o.pay?.tp?.length)log(p.i,`Tapped to help: ${group(o.pay.tp.map(id=>card(byId(id)).n))}.`,'q');
  for(const id of o.pay?.dv||[]){const h=where(id);if(h?.z==='gy'){move(h.c,'ex',{force:1});const y=where(id);if(y)y.c.av=i.id}}
  if(o.pay?.pitch){const h=p.hand.find(x=>x.id===o.pay.pitch);if(h){move(h,'ex');p.life--}}
  const paidCasualty=victim&&byId(victim.id)===victim&&sacr(victim);
  const it={id:G.nid++,p:p.i,c:{id:i.id,objectId:nextObject(),k:i.k,o:i.o,c:p.i,cmd:i.cmd,t:i.t},x:o.x||0,from:w.z};if(i.vr==='fd'){it.c.vr='fd';delete i.vr}if(o.pay?.bw)it.c.vr='bw';if(ms!=null)it.ms=ms;if(o.pay?.pt)it.c.pt=o.pay.pt;if(o.pay?.ev)it.evk=1;if(o.pay?.gk==='Es')it.esc=1;if(i.xp?.fo)it.ftd=1;if(o.pay?.warp){it.warp=1;G.wrp=G.turns}if(o.pay?.dash)it.dash=1;if(o.sus)it.hasty=1;if(o.pay?.blz)it.blz=1;if(o.pay?.tp)it.cvo=o.pay.tp;if((c.inst||c.sorc)&&p.ovm){it.nc=1;p.ovm=0}if(p.uct&&!o.copy)nextUncounterable(p,it);if(c.fx.some(f=>f.tr==='N'&&f.op==='sfl')&&(G.resolving||!normalTiming(p)))it.sfl=1;it.g=it.id;if(spent&&!o.copy){it.spent=spent;manaRiders(p,i,c,it)}if(o.pay?.surge)it.surge=true;if(o.pay?.snk&&ep.ret?.[0]?.atk)it.snk=ep.ret[0].atk;if(o.pay?.surge&&ep.ret?.length)it.rmv=ep.ret[0].mv||0;if(o.pay?.fcs<0)usePermit(p,o.pay.fcs);else if(o.pay?.fcs){const s=byId(o.pay.fcs);if(s)s.fct=G.turns}if(ep.sac)it.sac=ep.sac;if(ep.dc?.some(d=>d.k))cxo(it).dc=ep.dc.filter(d=>d.k);/* "the discarded card" of an additional cost */if(o.kick||o.pay?.kick){const k=squadOf(c)?o.pay?.kick||0:o.kick||o.pay.kick;it.kick=kickTimes(c,k);if(twoKicks(kickOf(c)))it.km=k;if(it.kick&&isKicked(c))it.c.kkd=it.kick}if(!paidMana(spent))it.c.npd=1;if(o.copy)it.copy=1;if(o.pay?.md)it.md=o.pay.md;if(o.ex)it.fb=1;if(o.pay?.gr)it.gyn=o.pay.gr.F;if(!c.cr)p.ns=(p.ns||0)+1;if(c.inst||c.sorc){p.isc=(p.isc||0)+1;if(p.rbn===G.turns&&w.z==='hand'&&!o.copy){it.rb=1;delete p.rbn}}
  if(o.pay?.gk==='Fl'||o.pay?.gk==='Ha'||o.pay?.gk==='Js'||o.pay?.gk==='Bm'||(w.z==='gy'&&!c.perm&&!i.gc&&!['Es','Rt'].includes(o.pay?.gk)&&(o.pay?.gk!=='sp'||o.pay.gr.F.includes('x')))||i.xp?.ex||c.fx.some(f=>f.op==='fbx'))it.fb=1;if(o.nx)delete it.fb; // nx: cast from a graveyard and goes back there (Memory Plunder)
  if(o.em)it.em=1;p.sp=(p.sp||0)+1;noteCast(p,it.c,o.f);if(p.flg)p.flg.L=p.flg.L.filter(e=>!(e.one&&(!e.f||fit(i,e.f,p))));if(!c.cr)p.spn=(p.spn||0)+1;
  if(prepared){delete prepared.prepared;it.c.f=1;it.copy=1;it.prepareCast=true}
  if(o.f)it.c.f=1;if(it.x)it.c.x=it.x;
  if(split){
    it.divided=true;it.shareCount=shares.length;it.fx=shares;
    if(split.a[4])it.fullIf=[split.a[4],split.a[0]];
    for(const f of shares)if(f.tg!=null){
      const t=byId(f.tg);zielt(p,t);
      if(t.c===p.i)queue(p,t,fl(t,'hr'));
      if(!wardPay(p,t.id,0,!o.copy))it.wardFailed=true;
    }
    if(!aimPlayers(p,shares))it.wardFailed=true;
  }
  else if(o.pay?.target!=null&&c.fx.some(f=>f.op==='targetLess')){
    const id=o.pay.target,t=byId(id);
    it.priced=true;
    it.fx=c.fx.filter(f=>f.tr==='S').map(f=>f.op==='K'?{...f,tg:id}:{...f});
    it.targetObjects={[id]:o.pay.objectId};
    if(t){it.ctl=t.c;zielt(p,t);if(t.c===p.i)queue(p,t,fl(t,'hr'))}
    if(!wardPay(p,id,0,!o.copy))it.wardFailed=true;
  }
  else if(p.ai){const fs=c.fx.filter(f=>o.alt?f.tr==='o'+o.alt:f.tr==='S');it.fx=aim(p,mdFx(c,it.md,fs.filter(f=>f.op!=='C')),it);if(o.fx)it.fx=o.fx;const aimedAt=new Set();for(const f of it.fx){const ids=f.tg==null?[]:(f.tgs||[f.tg]).filter(x=>typeof x==='number');if(!ids.every(id=>wardPay(p,id,0,!o.copy))){f.tg=f.tgs=null;continue}for(const id of ids){const t=byId(id);if(!t||aimedAt.has(id))continue;aimedAt.add(id);if(t.c===p.i)queue(p,t,fl(t,'hr'));zielt(p,t)}}if(!aimPlayers(p,it.fx))it.wardFailed=true}
  else if(o.alt)it.alt=o.alt;
  if(o.ctr!=null){
    it.ctr=o.ctr;it.ctl=G.stack.find(s=>s.id===o.ctr)?.p;
    const cost=counterOf(c,it.kick)?.a[1];
    if(cost)it.un=num(cost,p,it);
  }
  if(p.ai&&c.perm)aimAura(p,it);
  G.priorityStart = p.i;
  G.stack.push(bindTargets(it));
  const announced=announce(p,it);
  if(c.fx.some(f=>f.op==='txt')){
    const targets=all().filter(t=>textTarget(p,it.c,t));
    if(p.ai)setTextTarget(it,targets.find(t=>t.c!==p.i&&card(t).land)||targets[0]);
    else if(targets.length)G.prompts.unshift({t:'textChoice',h:p.i,st:it.id,seq:G.nid++,ids:targets.map(t=>t.id)});
  }
  if(c.fx.some(f=>f.tr==='S'&&f.op==='cty')){it.ty=p.ai&&c.fx.some(f=>f.a.includes('non@'))?sparedType(p):p.typ||'';if(!p.ai)G.prompts.unshift({t:'cty',h:p.i,s:c.n,st:it.id})} // "choose a creature type" on a spell: kept on the spell (it.ty)
  log(p.i,`${vai(p)?p.name+' casts':'You cast'} ${c.n}${it.x?` (X=${it.x})`:''}.`);
  const u={id:i.id,c:p.i,n:c.n,p:+c.p||0,q:+c.q||0,mv:c.cmc+it.x*(c.c.x||0),...(c.c.x&&{x:it.x||0}),t:c.t,paid:paidMana(it.spent),sc:[...'WUBRG'].filter(k=>it.spent?.colors?.[k]>0).length,...(it.c.kkd&&{kk:it.kick}),cols:c.col.length},X={subj:u,xc:p.i,sid:it.id,fz:w.z,tgs:(it.fx||[]).flatMap(f=>f.tgs||(f.tg!=null?[f.tg]:[])),...((it.fx||[]).some(f=>f.tf!=null)&&{tpl:1})},S0=G.stack.length;
  const seen=it.c.kkd||it.c.npd?{...i,kkd:it.c.kkd,npd:it.c.npd}:i; // the card as cast: kicked, cast without mana
  if(p.nst)spellRules(p,i,it,w.z,X);
  tapMany(helped); // tapped for convoke, improvise or crew-like help
  queue(p,{...it.c,bf:0},c.fx.filter(f=>f.tr==='cs'),{...X,...(it.kick&&{kick:it.kick}),...(c.c?.x&&{x:it.x||0})});
  for(const m of riderSources(it.spent))if(m.when)queue(p,byId(m.id)?.objectId===m.when.objectId?byId(m.id):m.when,m.rules.map(parseFx).filter(f=>f.tr==='msp'&&costHit(c,f.flt,p,i)),X);
  if(!p.ai)for(const t of[...p.tr])if(t.f.op==='cq'&&t.s===i.id&&!t.f.pay){p.tr=p.tr.filter(y=>y!==t);apply(t.f,p,{...it.c},undefined,{...t.it})}
  for(const q of alive())for(const s of withCmd(q)){if(s.sl>0&&q===p){s.sl--;if(!s.sl)log(p.i,`${card(s).n} awakens.`)}
    const rules=trigRules(s);
    for(const f of rules){const e=f.tr;if(!/^[cC](A|2|A2)?$/.test(e))continue;if(e.endsWith('2')&&p.sp!==2)continue;
      if(!e.includes('A')&&(e[0]==='c')!==(q===p))continue;if(!costHit(c,f.flt,q,seen))continue;const once=/(^|&)o1(!|&|$)/.test(f.cnd||'');
      const own=rules.filter(g=>g.tr===f.tr&&g.flt===f.flt);
      // "tap target creature and put a stun counter on it": a part that uses the target (Z) or the power after a counter (op) belongs to the same ability
      const linked=!f.pay&&!f.m&&!once&&own.slice(1).some(g=>!g.m&&g.cnd===f.cnd&&g.pay===f.pay&&(g.a?.includes('Z')||g.a?.includes('op')||g.a?.includes('N')||g.op==='xcs'||g.op==='cfr'&&/[xmdt]/.test(g.a?.[0])));
      // "put a counter on ~. Then if it has seven, …": a part whose condition is checked on resolution (>) belongs to the ability before it
      const late=g=>g.cnd?.[0]==='>',under=(b,g)=>(g.cnd||'')===(b.cnd||'')||late(g)&&(!b.cnd||late(b)||g.cnd.slice(1).startsWith(b.cnd+'&'));
      const plain=g=>!g.m&&!g.pay,head=!f.m&&!once&&!f.pay&&own.some(g=>plain(g)&&late(g))&&own.find(g=>plain(g)&&(g===f||under(g,f)));
      const group=head&&own.some(g=>plain(g)&&late(g)&&under(head,g))?own.filter(g=>plain(g)&&under(head,g)):f.m||once||f.pay||linked?own.filter(g=>
        f.m?g.m:once?g.cnd===f.cnd:linked?!g.m&&g.cnd===f.cnd&&g.pay===f.pay:g.pay===f.pay):[f];
      if(group[0]===f)queue(q,s,group,X)}}
  for(const s of[...p.gy])if(card(s).gR&&s.id!==i.id)for(const f of card(s).fx)if(f.op==='bre'&&f.tr==='c'&&costHit(c,f.flt,p,i))queue(p,s,[f],X); // "whenever you cast …, return ~ from your graveyard"
  if(paidCasualty){
    log(p.i,paidCasualty.n+' sacrificed for casualty.');
    G.stack.push(markAbility({id:G.nid++,p:p.i,trig:1,c:{...it.c},fx:[{tr:'casualty',op:'casualtyCopy',a:[]}],
      it:{original:it.id,lastSpell:structuredClone(it)}}));
  }
  p.tr.unshift(...announced);
  mgc(p,c);return it;
}
// ---- targets of a person's spell (CR 601.2b–c): modes and targets are chosen when the spell is cast, before
// anyone can respond. Each choice waits in p.tr like the effects of a resolving spell, marked with the spell's stack
// id (ann). The answer is kept on the spell: it.fx carries the targets, so everyone sees them, and it.ann what else was said.
const announceOps=new Set(['K','P','p','b','Q','L','F','t','D','G','S','E','I','H','J','h','ut','cp','ct','dbc','pvn','nbl','pc','fz','rg','gd','bpt',
  'swp','hnd','gdc','dhd','vil','cn','bcr','shp','tup','tdn','pil','lkd','itr','shuffleGY','tou','rt','lkw','nby','nbs','mbk','hi','ana','anv','shc','kd','nrt','gxt','cdm','dpw','xse','zg','ncO','e','lookHand','tn','xp','lac','wkt','mva','mc','at','k','rsk','mvc','rca','eck','pcs','cbt','oac','tgp','apc','ru','pst','lsg','lse','lsx','bcp','frp','ply','gcm','dnt','swc','eqa','xfc','xpl','xcn','nbk','ltk','una','Z','xnn','dnn','nrv','tnv','xlb','apl','mco','clr','tcp','hcf','cgc','rch']);
// the creature type a computer player names when creatures of every other type are hit: the one that keeps most of
// its own side and least of the others'
function sparedType(p){
  const T=new Set(p.bf.filter(i=>card(i).cr).flatMap(i=>ctyp(card(i))).filter(t=>t!=='*'));
  let best=p.typ||'',top=0;
  for(const t of T){
    const v=all().filter(i=>card(i).cr&&isT(card(i),t)).reduce((n,i)=>n+val(i)*(i.c===p.i?1:-.8),0);
    if(v>top){top=v;best=t}
  }
  return best;
}
// the effects a person's instant or sorcery has when it resolves, each with its number (ax)
function spellEffects(it){
  const c=card(it.c),counters=!c.perm&&modalCtr(c);
  return mdFx(c,it.md,c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&(f.op!=='C'||counters&&f.m))).map((f,ax)=>({...f,ax}));
}
function announces(t){ // is this waiting effect chosen for while casting?
  const f=t.f,why=untargetedChoices[t.n]||'';
  if(f.op==='mo')return !f.pay&&!t.pw;
  if(f.pay||!announceOps.has(f.op)||f.op==='e'&&f.a[0]!=='1'||f.op==='eqa'&&(f.a[3]||'').includes('n'))return false;
  if(why.includes('g')&&'Jh'.includes(f.op)||why.includes('p')&&f.op==='cp'||why.includes('u')&&f.op==='ut'||why.includes('k')&&f.op==='k')return false;
  return typeof choosesTarget==='function'&&choosesTarget(t);
}
function announce(p,it){
  if(p.ai||G.sim||it.trig||it.divided||it.priced||typeof choosesTarget!=='function')return [];
  const c=card(it.c),own=p.tr;
  let fs,T;
  if(c.perm){
    if(!c.aura||c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')))return [];
    fs=[{...auraTarget(c),ax:0}];
    T=[{id:G.nid++,s:it.c.id,n:c.n,src:{...it.c},f:fs[0],it:{}}];
  }else{
    if(c.fx.some(f=>f.op==='txt'))return [];
    fs=spellEffects(it);
    p.tr=[];
    try{queue(p,it.c,fs,it);T=p.tr}finally{p.tr=own}
  }
  T=T.filter(t=>(t.ann=it.id,announces(t)));
  if(T.length){it.ann={x:{}};it.fx=fs.map(f=>({...f}))}
  return T;
}
// A copy keeps the modes and the targets; its controller may choose new ones right away (CR 707.10c). Skipping keeps them.
function announceCopy(p,it){
  if(it.priced||it.trig)return;
  const old=it.ann;
  delete it.ann;
  if(p.ai||typeof choosesTarget!=='function')return;
  it.c.c=p.i;
  if(!old){delete it.fx;p.tr.unshift(...announce(p,it));return}
  it.ann=structuredClone(old);it.fx=structuredClone(it.fx);
  const own=p.tr;
  p.tr=[];
  try{queue(p,it.c,it.fx.filter(f=>it.ann.x[f.ax]),it);own.unshift(...p.tr.filter(t=>(t.ann=it.id,announces(t))))}finally{p.tr=own}
}
// the computer's choices for a spell a person has cast but not finished (the seat changed hands)
function finishCast(p,it){
  const c=card(it.c);
  delete it.ann;
  if(c.perm)aimAura(p,it);
  else it.fx=aim(p,mdFx(c,it.md,c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&f.op!=='C')),it);
  bindTargets(it);
}
// the computer names what its Aura spell enchants when it casts it
function aimAura(p,it){
  const c=card(it.c);
  if(!c.aura||c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')))return;
  const h=auraHost(p,it.c,true);
  if(h)it.fx=[{...auraTarget(c),...(h.pl!=null?{tf:h.pl}:{tg:h.id})}];
}
// the answer x to one of these choices: {tg, tgs, tf, …}, {skip} or {modes}
// The effects of the chosen modes in printed order. A mode chosen again gets its own numbers (ax), so that every
// repetition keeps its own target.
const REPEAT=100;
const chosenModes=(opts,ids)=>{
  const seen={};
  return [...ids].sort((a,b)=>a-b).flatMap(n=>{
    const k=seen[n]=(seen[n]??-1)+1;
    return opts[n].map(f=>f.ax==null||!k?{...f}:{...f,ax:f.ax+k*REPEAT});
  });
};
function announceAnswer(p,t,x){
  const it=G.stack.find(s=>s.id===t.ann);
  if(!it?.ann)return;
  if(x.modes){
    it.ann.modes=[...x.modes].sort((a,b)=>a-b);
    const at=it.fx.findIndex(f=>f.m),plain=it.fx.filter(f=>!f.m);
    const parts=chosenModes(t.opts,it.ann.modes).map(f=>({...it.fx.find(y=>y.ax===f.ax%REPEAT),ax:f.ax,m:0}));
    it.fx=[...plain.slice(0,at),...parts,...plain.slice(at)];
    return;
  }
  const {tg,tgs,tf,...rest}=x,f=it.fx.find(f=>f.ax===t.f.ax);
  if(x.skip&&it.copy&&it.ann.x[t.f.ax])return; // a copy keeps its target
  it.ann.x[t.f.ax]=rest;
  if(!f)return;
  if(x.skip){it.fx=it.fx.filter(y=>y!==f);return}
  delete f.tg;delete f.tgs;delete f.tf;
  Object.assign(f,tgs?{tgs,tg:typeof tgs[0]==='number'?tgs[0]:null}:tf!=null?{tf}:{tg});
  bindTargets(it);
  const names=(tgs||[tf!=null?'p'+tf:tg]).map(id=>typeof id==='string'?nm(G.players[+id.slice(1)]):where(id)?card(where(id).c).n:'').filter(Boolean);
  if(names.length)log(p.i,`${t.n} targets ${group(names)}.`,'q');
}
// hand the choices made while casting to the effects that wait now that the spell resolves
function giveChoices(p,it,{x,modes}){
  for(const t of p.tr)if(t.s===it.c.id&&!t.ann&&(t.f.ax!=null||t.opts||t.f.op==='at')){
    if(t.f.op==='at'&&t.f.ax==null)t.f.ax=0;
    t.chosen=x;
    if(t.opts&&modes)t.modes=modes;
  }
}
// at resolution: what was chosen for every effect, without the targets that are no longer legal (CR 608.2b)
function announcedChoices(p,it){
  if(!it.ann)return null;
  const legal=id=>{
    if(typeof id==='string'){const q=G.players[+id.slice(1)];return mayAim(p,q)}
    const w=where(id);
    if(!w||it.targetObjects&&id in it.targetObjects&&(w.c.objectId??0)!==it.targetObjects[id])return false;
    return w.z!=='bf'||(w.c.c===p.i||!has(w.c,'X'))&&!prot(w.c,it.c);
  };
  const x={};
  let all=0,left=0;
  for(const k in it.ann.x){
    const a=it.ann.x[k],f=(it.fx||[]).find(f=>f.ax===+k);
    if(a.skip){x[k]=a;continue}
    const ids=f?f.tgs||[f.tf!=null?'p'+f.tf:f.tg]:[],ok=ids.filter(legal);
    all++;
    if(!ok.length){x[k]={gone:1};continue}
    left++;
    x[k]={...a,...(f.tgs?{tgs:ok}:f.tf!=null?{tf:f.tf}:{tg:f.tg})};
  }
  return {x,modes:it.ann.modes,fizzles:all>0&&!left};
}
// "whenever you cast a spell that targets …" for a spell whose targets are chosen after casting (your own spells): fired once its target is known
// more: the spell has other targets too
function stgFire(p,sp,ids,more){const c=card(sp);if(!c)return;for(const s of withEm(p))for(const f of card(s).fx)if(f.tr==='c'&&f.cnd?.includes('stg')&&costHit(c,f.flt,p,sp))queue(p,s,[f],{subj:{id:sp.id,c:p.i,n:c.n,mv:c.cmc,t:c.t,p:+c.p||0,q:+c.q||0},tgs:ids,...(more&&{tpl:1})})}
// zty: you or a permanent you control becomes the target of a spell or ability an opponent controls, once for each such target
function youAimed(p,P){for(const s of [...P.bf])queue(P,s,fl(s,'zty'),{xc:p.i})}
// A player becomes the target. N:wdp,COST: ward for that player. False: the cost wasn't paid, the spell or ability is countered.
function aimPlayers(p,fs){
  let ok=true;
  for(const k of new Set(fs.map(f=>f.tf).filter(k=>k!=null&&k!==p.i))){
    const P=G.players[k];
    if(!P||P.dead)continue;
    youAimed(p,P);
    if(!wardPlayer(p,P))ok=false;
  }
  return ok;
}
// becoming the target of a spell or ability: zsa on the permanent itself, zia on another card for an opponent's spell or ability
const zielA=(p,i)=>{
  if(!i)return;
  const P=G.players[i.c];
  if(i.c!==p.i)youAimed(p,P);
  queue(P,i,fl(i,'zsa'),{subj:info(i),xc:p.i});
  if(i.c!==p.i)for(const s of [...P.bf])queue(P,s,fl(s,'zia').filter(f=>fit(i,f.flt,P)),{subj:info(i),xc:p.i});
  targeted('zta',p,i);
};
// zta=FILTER: any permanent becomes the target of a spell or ability, zts=FILTER: of a spell. Who controls the source: condition tby!Y, tby!O
function targeted(tr,p,i){
  for(const q of alive())for(const s of [...q.bf]){
    const L=fl(s,tr).filter(f=>fit(i,f.flt,q));
    if(L.length)queue(q,s,L,{subj:info(i),xc:p.i});
  }
}
// zi=FILTER: a permanent you control becomes the target of an opponent's spell
function foeSpellAims(p,i){const P=G.players[i.c];for(const s of [...P.bf])queue(P,s,fl(s,'zi').filter(f=>fit(i,f.flt,P)),{subj:info(i),xc:p.i})}
const zielt=(p,i)=>{queue(G.players[i.c],i,fl(i,'zs'),{subj:info(i),xc:p.i});targeted('zts',p,i);zielA(p,i);if(i.c!==p.i)foeSpellAims(p,i)};
/* a counter effect can hit this spell: its kind (a[0]) and an optional filter (a[2], "spell with mana value 2") */
// "Counter target spell unless …. If ~ was kicked, counter it instead" (request 341): the counter effect that counts
const KIK=/^\^?kik$/,counterOf=(c,kick)=>{const L=K(c,'C','S').filter(f=>!f.m);return L.find(f=>f.cnd===(kick?'kik':'^kik'))||L.find(f=>!KIK.test(f.cnd||''))};
const ctrOk=(f,it)=>{if(!it||it.trig||it.ab)return false;const c=card(it.c),k=f.a[0];return(k==='A'||(k==='c'&&c.cr)||(k==='n'&&!c.cr)||(k==='i'&&(c.inst||c.sorc))||(k==='s'&&!c.cr&&!c.land))&&(!f.a[2]||costHit(c.c?.x&&it.x?{...c,cmc:c.cmc+it.x*c.c.x}:c,f.a[2],G.players[it.p],it.c))}; /* on the stack an X spell's mana value includes X */
// a non-modal counter spell's instruction with a target of its own ("Return target permanent to its owner's hand")
const otherCounterTarget=f=>f.tr==='S'&&!f.m&&('KSJt'.includes(f.op)||f.op==='ut'||f.op==='h'&&f.a[3]==='t'||'Pp'.includes(f.op)&&f.a.includes('T'));
function counterTargets(c,kick){ // kick undefined: with or without the kicker
  const one=kick==null?null:counterOf(c,kick),modes=one?[one]:K(c,'C','S');
  return G.stack.filter(s=>modes.some(f=>ctrOk(f,s))).reverse();
}
function canCounter(q,it){
  const c=card(it.c);if(ucnt(it))return null;
  const L=[];
  for(const h of q.hand)for(const f of K(card(h),'C','S')){
    if(!ctrOk(f,it))continue;
    const pay=withCountered(it,()=>canCast(q,h));if(pay&&KIK.test(f.cnd||'')&&counterOf(card(h),pay.kick)!==f)continue;if(pay)L.push({h,f,pay});
  }
  return L.sort((a,b)=>card(a.h).cmc-card(b.h).cmc)[0]||null;
}
// a spell a copy spell can hit; copy spells themselves don't count, otherwise they copy each other forever
const csNur=c=>c.fx.some(f=>f.tr==='S'&&f.op==='cs'&&!f.m);
const csList=(p,w)=>[...G.stack].reverse().filter(s=>(s.p===p.i||w==='a')&&!s.trig&&s.ctr==null&&!csNur(card(s.c))&&(w==='p'?card(s.c).perm:!card(s.c).perm));
const csZiel=(p,w)=>csList(p,w)[0];
// the spell a copy effect copies: with several on the stack a person picks one, a computer player takes the topmost
function csPick(p,w,src,sn){
  const L=csList(p,w);
  if(L.length<2||p.ai)return L[0];
  return L[rulePick(p,['copySpell',src.id,L.map(s=>s.id)],sn+' — which spell do you copy?',L.map(s=>`${card(s.c).n} (${G.players[s.p].name})`+(s.x?`, X = ${s.x}`:'')))];
}
function aiKopie(it){const q=G.players[it.p];if(!q.ai||q.dead||it.trig||it.copy||it.ctr!=null||card(it.c).perm||csNur(card(it.c))||imp(it)<3)return false;
  for(const h of q.hand)if(card(h).inst&&csNur(card(h))){const pay=canCast(q,h);if(pay){cast(q,h,{pay,x:0});return true}}return false}
const pdZ=p=>{const L=[...G.stack].reverse().filter(s=>!s.trig&&s.ctr==null&&!card(s.c).perm);return L.find(s=>s.p!==p.i)||L[0]};
function aiCounter(it,q){
    const who=G.players[it.p];
    if(smart(q))return kiCounter(it,q);
    const x=canCounter(q,it);if(!x)return false;
    let go=false;
    if(it.ctr!=null){const t=G.stack.find(s=>s.id===it.ctr);go=!!t&&t.p===q.i&&imp(t)>=5&&rnd()<.75}
    else{
      let s=imp(it);const aimMe=(it.fx||[]).some(f=>f.tg!=null&&byId(f.tg)?.c===q.i);
      if(aimMe)s+=1.5;if(isTop(who))s+=.7;else s-=.8;
      if(!who.ai)s+=[-1,0,.8][G.opts.lvl];
      go=s>=CT[G.opts.lvl]&&rnd()<[.6,.8,.95][G.opts.lvl];
    }
    if(go){const u=x.f.a[1];cast(q,x.h,{pay:x.pay,ctr:it.id,fx:aim(q,card(x.h).fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!f.m),it)});if(u)G.stack.at(-1).un=numAI(u,q);return true}
  return false;
}
// can this human do anything at instant speed now: cast an instant or flash card, or use an ability that isn't a mana
// ability. Only skip a response when we can rule it out. The coarse 's'
// encoding includes ability counters; 'i' also covers some enchantments.
function smartStackTarget(c){
  if(c.un||c.back||c.fx.some(f=>f.m||f.tr[0]==='y'||f.tr[0]==='o'||f.op==='?'))return true;
  const counter=c.fx.find(f=>f.tr==='S'&&f.op==='C'&&!f.cnd);
  if(!counter)return !csNur(c)||G.stack.length>0;
  const kind=counter.a[0];
  if(!['A','c','n'].includes(kind))return true;
  // Even an uncounterable spell can be targeted. Check below the top too.
  return G.stack.some(s=>ctrOk(counter,s));
}
function canAnswer(p){
  if(splitSecondActive())return false;
  return [...p.hand,...p.ex.filter(i=>i.preparedBy!=null),...(sneakTime(p)?p.cmd.filter(sneakAlt):[])].some(h=>{
    const c=card(h);
    if(sneakPay(p,h))return true;
    if(!c.inst&&!c.fx.some(f=>f.op==='flashCost')&&!hasFlash(p,h))return false;
    return smartStackTarget(c)&&!!canCast(p,h,null,{checkAlternatives:true});
  })||[...p.bf,...openAb(p)].some(i=>abilsFor(p,i).some(f=>f.tr[0]==='a'&&!manaActivation(f)&&!card(i).fx.some(g=>g.op==='sor')&&!!abil(p,i,f)));
}
function needMe(it,k=HU,available=()=>canAnswer(G.players[k])){
  if (G.priority && G.priority.id === it.id && G.priority.seat !== k) return false;
  const me=G.players[k];if(me.ai||me.dead||it.okh?.[k])return false;if(it.hold?.[k])return true;
  if(it.p===k)return!it.trig&&!it.copy&&!card(it.c).perm&&!csNur(card(it.c))&&me.hand.some(h=>{const c=card(h);return(c.inst||c.kw.includes('f'))&&c.fx.some(f=>f.op==='cs')&&!!canCast(me,h)});
  if(G.opts.stop!=='all'&&!available())return false;
  if(it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===k)return true;
  if((it.fx||[]).some(f=>hits0(f,it,k)))return true;
  if(it.trig)return G.opts.stop==='all'&&it.p!==k&&me.hand.some(h=>{const c=card(h);return(c.inst||c.kw.includes('f'))&&!!canCast(me,h)});
  if(G.opts.stop==='all')return true;
  return imp(it)>=3&&!!canCounter(me,it);
}
// A checkpoint belongs after the whole resolution, including nested effects.
function resolve(){
  const previous = G.resolving;
  G.resolving = true;
  try { resolveEntry(); } finally { G.resolving = previous || false; }
  sba();
}
function resolveEntry(){const t=G.stack.at(-1);if(t&&!t.trig&&card(t.c).cpy)G.rsp=structuredClone({...t,spent:undefined});if(t?.ty==null)return resolve1();const p=G.players[t.p],o=p.typ;p.typ=t.ty;try{return resolve1()}finally{p.typ=o}} // a spell's chosen type stands in for the player's (@) while it resolves
// Effects such as drawing or small life gain write no line of their own. An ability that left none gets one with what
// everyone at the table can see: life totals and hand sizes, never which cards.
function abilityLog(p,it){
  if(G.sim)return()=>{};
  const lines=G.lc,before=G.players.map(q=>[q.life,q.hand.length]),name=card(it.c).n;
  return()=>{
    if(G.lc!==lines||G.prompts.length)return;
    const L=G.players.flatMap((q,k)=>{
      const life=q.life-before[k][0],cards=q.hand.length-before[k][1],who=G.net||q.ai?q.name:'you',R=[];
      if(life)R.push(`${who} ${life>0?'+':'−'}${Math.abs(life)} life`);
      if(cards)R.push(`${who} ${cards>0?'+':'−'}${Math.abs(cards)} card${Math.abs(cards)>1?'s':''} in hand`);
      return R});
    log(p.i,`${name}: ${L.join(', ')||'ability resolves'}.`,'q');
  };
}
// a computer player's spell or ability whose targets are all gone does nothing (CR 608.2b). One that never had a target
// ("up to two target creatures", nobody there) carries out the rest.
function targetsGone({fx,targetObjects}){
  // target cards in a graveyard that have to be there (G,1 without "up to"): without any, nothing could be cast or triggered
  if(!Object.keys(targetObjects||{}).length&&[fx?.[0]].some(f=>f?.op==='G'&&f.a[0]==='1'&&f.tg===-1&&!/^[^=]/.test(f.a[3]||'')))return true;
  if(!Object.keys(targetObjects||{}).length||fx?.some(f=>f?.op==='swc'&&f.a[4]==='x'))return false; // swc…x: "this ability still resolves if its target becomes illegal"
  const aimed=(fx||[]).filter(f=>f.tg!=null||f.tf!=null||f.tgs);
  return aimed.length>0&&aimed.every(f=>f.tf==null&&(f.tgs?!f.tgs.length:f.tg===-1));
}
function resolve1(){
  nextEvent(); // event number: what happens while one spell or ability resolves counts as one event ("whenever one or more …")
  for(const s of G.stack)if(s.hb)delete s.hb;
  const it=G.stack.pop();if(!it)return;checkTargets(it);if(it.fx?.some(f=>f.tf!=null&&!G.players[f.tf].dead&&!mayAim(G.players[it.p],G.players[f.tf],it))){it.fx=it.fx.filter(f=>!(f.tf!=null&&!G.players[f.tf].dead&&!mayAim(G.players[it.p],G.players[f.tf],it)));log(it.p,'That player can’t be targeted.','q')}if(G.players[it.p].ai)for(const f of it.fx||[])if(f.tg!=null){const lost=(f.tgs||[f.tg]).filter(id=>{const t=byId(id),hx=t&&t.c!==it.p&&has(t,'X');return t&&(hx||prot(t,it.trig?{...it.c,c:it.p}:it))&&(log(it.p,`${card(t).n} has ${hx?'hexproof':'protection'}, ${card(it.c).n} loses this target.`,'q'),1)});if(lost.length){if(f.tgs){f.tgs=f.tgs.filter(id=>!lost.includes(id));f.tg=f.tgs[0]??-1}else f.tg=-1}}
  const p=G.players[it.p],c=card(it.c);
  if(it.trig&&!it.divided){const source=byId(it.c.id),src=source&&source.objectId===it.c.objectId?source:it.c;
    const h={...it.it,id:it.c.id,g:it.it?.g??it.id};
    const counter=h.ctr!=null&&it.fx[0]?.op==='C'&&!it.fx[0].m?it.fx[0]:null;
    if(counter){
      if(!ctrOk(counter,G.stack.find(s=>s.id===h.ctr))&&![...it.fx,...(it.rest||[]).map(t=>t.f)].some(f=>f.tg!=null||otherCounterTarget({...f,tr:'S'})))return;
      if(it.counterPaid)it.fx=it.fx.filter(f=>f!==counter);
    }
    if(!lateGate(p,it,src,h))return;
    if(it.wardFailed){log(p.i,`${card(it.c).n} is countered: the cost for its target wasn’t paid.`,'q');return}
    if(p.ai&&targetsGone(it)){log(p.i,`${card(it.c).n}: its target is no longer legal, it does nothing.`,'q');return}
    const quiet=abilityLog(p,it);
    if(it.hum){for(let k=it.k||1;k-->0;)for(const f of it.fx)apply(f,p,src,it.v,h);if(it.fx[0]?.op==='L')G.drain=h.drain??it.v;
      if(it.rest){for(const t of it.rest)t.it={...t.it,g:h.g,targetController:h.targetController};if(p.ai){for(const t of it.rest)for(let k=t.k||1;k-->0;)apply({...t.f,pay:null},p,byId(t.s)||t.src,undefined,{...t.it,id:t.s})}else p.tr.unshift(...it.rest)}}else runFx(p,src,it.fx,h);quiet();return}
  if(it.divided){
    const shares=it.fx.filter(f=>{
      if(f.tf!=null)return mayAim(p,G.players[f.tf],it);
      const t=byId(f.tg);
      return divideLegal(p,it.c,t,f.a[0],f.a[4]);
    });
    if(!it.wardFailed&&(shares.length||it.shareCount===0)){
      const ctx=it.trig?{...it.it,id:it.c.id}:it;
      if(it.price&&!payDivided(p,it,ctx))return;
      const rest=it.trig?it.after||[]:c.fx.filter(f=>f.tr==='S'&&f.op!=='divide'),quiet=rest.every(quietAfter);
      together(()=>{
        // "If …, instead it deals 7 damage to each of those permanents and/or players"
        const full=it.fullIf&&cond(it.fullIf[0],p,it.c,ctx)?'#'+num(it.fullIf[1],p,ctx):null;
        runFx(p,it.c,full?shares.map(f=>({...f,a:[f.a[0],full,...f.a.slice(2)]})):shares,ctx);
        if(quiet)runFx(p,it.c,rest,ctx);
      });
      if(rest.length&&!quiet)queue(p,it.c,rest,ctx);
      if(it.trig)return;
    }
    if(!it.trig&&!it.copy)spDone(it,c);
    return;
  }
  if(it.priced){
    const f=it.fx.find(f=>f.op==='K'),target=byId(f.tg);
    if(!it.wardFailed&&costTargetLegal(p,it.c,f,target))
      runFx(p,it.c,it.fx.map(resolvingCondition),it);
    if(!it.copy)spDone(it,c);
    return;
  }
  if(c.fx.some(f=>f.op==='txt')){
    resolveText(it,p,c);
    if(!it.copy)spDone(it,c);
    return;
  }
  const mdC=!p.ai&&!c.perm&&modalCtr(c); // a person's modal spell: "counter" is one of the modes, chosen when it resolves
  if(it.ctr!=null&&!mdC&&!it.counterPaid){
    const fx=counterOf(c,it.kick);
    // Only a spell without any other target is removed for its illegal counter target (CR 608.2b).
    if(fx&&!ctrOk(fx,G.stack.find(s=>s.id===it.ctr))){
      if(!c.fx.some(otherCounterTarget)){
        if(!it.copy)unresolved(it);
        return;
      }
    }else counterIt(p,it.ctr,it.un,c.n,fx,it,c.fx);
  }
  if(it.wardFailed){
    log(p.i,`${c.n} is countered: the cost for its target wasn’t paid.`,'q');
    if(!it.copy)unresolved(it);
    return;
  }
  const chosen=!p.ai&&announcedChoices(p,it);
  const host=p.ai&&c.aura&&it.fx?.find(f=>f.op==='at');
  const gone=p.ai&&!c.perm&&targetsGone(it);
  if(chosen?.fizzles||gone||host&&(host.tf!=null?G.players[host.tf].dead:!byId(host.tg)||!canHold(byId(host.tg),it.c,p))){
    log(p.i,`${c.n}: its target is no longer legal, it does nothing.`,'q');
    if(!it.copy)unresolved(it);
    return;
  }
  if(c.perm&&!it.copy&&!payEntry(it.c,p)){toZone(it.c,'gy');return}
  if(c.perm){
    const i={id:it.c.id,objectId:nextObject(),k:it.c.k,o:it.c.o,c:p.i,sick:1};if(G.hst?.[i.id]===G.turns)i.kw=(i.kw||'')+'H';if(it.c.cmd&&!it.copy)i.cmd=1;if(it.copy)i.tk=1;else if(it.spent)i.spent=it.spent;if(it.surge)i.surge=true;if(it.c.kkd)i.wk=it.km||1;if(it.c.vr==='fd'||it.c.vr==='bw')i.vr=it.c.vr;if(it.c.f)i.f=1;
    if(it.c.pt)[i.bp,i.bq]=it.c.pt.split('/').map(Number);if(it.c.pt)i.prt=1;if(it.sfl)i.sfl=1;if(it.warp)i.eot='w';if(it.hasty)i.kw=(i.kw||'')+'H';if(it.dash){i.eot='h';i.kw=(i.kw||'')+'H'}if(it.blz){i.eot='s';i.kw=(i.kw||'')+'H';(i.gx??=[]).push('dS:D,1,Y')}enter(i,it.x,{cast:{from:it.from,kick:it.kick,...(it.km&&{km:it.km}),...(it.surge&&{surge:true}),...(it.rmv!=null&&{rmv:it.rmv}),...(it.esc&&{esc:1}),ms:it.ms,rider:it.rider}});if(it.gyn)gyEnter(i,it.gyn);if(it.from&&!it.copy)i.cff=it.from;if(!it.copy)i.wasCast=1;p.bf.push(i);if(it.snk)sneakIn(i,it);if(chosen&&c.aura)i.aimed=1;etb(i,host?{...it,host:host.tf!=null?{pl:host.tf}:byId(host.tg)}:it);
    if(chosen)giveChoices(p,it,chosen);
    if(byId(i.id)&&!c.land)aiInstants('perm',i);
  }else{
    if(p.ai){for(const f of it.fx||[])if(f.tg!=null)it.ctl=byId(f.tg)?.c??it.ctl;runFx(p,it.c,(it.fx||[]).map(resolvingCondition),it);if(!it.copy)spDone(it,c)}
    else{if(mdC)it.mdc=1;queue(p,it.c,spellEffects(it),it);if(chosen)giveChoices(p,it,chosen);if(!it.copy)hint(p,it.c,c);if(!it.copy)spDone(it,c)}
    if(!p.ai&&c.fx.some(f=>f.op==='W'))G.wiped=1;
  }
  sba();
}
// where a resolved instant or sorcery goes: flashback exile, buyback hand, rebound exile (cast again next upkeep)
// The stack entry is already popped, but a human may still have to choose
// targets or finish later instructions. Keep the card out of all zones until then.
function spellPending(end){
  const p=G.players[end.p];
  return !p.dead&&(p.tr.some(t=>t.it?.g===end.g&&t.s===end.c.id)||
    G.prompts.some(t=>t.t!=='block'));
}
// a spell that didn't resolve: no buyback, no rebound, and an adventure doesn't stay in exile to be cast
const unresolved=it=>toZone(it.c,it.fb?'ex':'gy',true);
function spDone(it,c){
  const pdg=paradigm(c,it),rb=!pdg&&rebounds(it,c);
  const end={p:it.p,g:it.g,c:it.c,...(it.returnTo&&{back:it.returnTo}),...(it.exw&&{exw:it.exw}),rb,...(pdg&&{pdg:1}),z:it.fb||rb||pdg?'ex':it.kick&&kickOf(c)?.a[1]==='b'?'hand':'gy'};
  if(spellPending(end))(G.spellEnds??=[]).push(end);
  else finishSpell(end);
}
function finishSpell(end){
  const dest=G.cx?.[end.g]?.spellZone;
  // Flashback replaces any departure. Rebound only replaces a graveyard move.
  const z=end.z==='ex'&&!end.rb?'ex':dest||end.z;
  // "exile that card instead of putting it into your graveyard as it resolves. If you do, return it to your hand …"
  const back=end.back&&(z==='gy'||z==='ex'&&end.z==='ex'&&!end.rb);
  const held=end.exw&&!back&&z==='gy';
  toZone(end.c,back||held?'ex':z==='bot'?'lib':z);
  if(held){const w=where(end.c.id);if(w?.z==='ex'){w.c.xl=end.exw.id;if(end.exw.o!=null)w.c.xlo=end.exw.o;if(end.exw.n)w.c.xct=end.exw.n}}
  const sus=G.cx?.[end.g]?.spellSus;
  if(sus&&z==='ex'&&!end.rb){const w=where(end.c.id);if(w?.z==='ex')suspendCard(w.c,sus,card(end.c).n)}
  if(back){const w=where(end.c.id);if(w?.z==='ex')(G.nes??=[]).push({id:w.c.id,object:w.c.objectId??0,z:'ex',p:end.back.p,act:'h',how:'',n:end.back.n})}
  if(dest==='lib')shuffle(G.players[end.c.o].lib);
  if(end.rb&&!dest){const w=where(end.c.id);if(w?.z==='ex')w.c.rbd=1}
  if(end.pdg)beginParadigm(end.c,G.players[end.p]);
  if(G.cx?.[end.g]?.enc)encodeCard(end.c,G.cx[end.g].enc);
}
function finishReadySpells(){
  const pending=G.spellEnds;
  delete G.spellEnds;
  for(const end of pending){
    if(spellPending(end))(G.spellEnds??=[]).push(end);
    else finishSpell(end);
  }
}
function toZone(c,z,failed){ // move a card from the stack to a zone
  if(c.t!=null)return;const own=G.players[c.o],n={id:c.id,objectId:nextObject(),k:c.k,o:c.o,c:c.o};
  if(c.cmd)n.cmd=1;
  if(!failed&&c.f&&z==='gy'&&card({k:c.k}).mode==='Adv'){z='ex';n.adv=1}
  // Nexus of Fate: shuffled into the library instead, also from the stack (move() does the same for every other zone)
  const shuffled=z==='gy'&&!!dbk(c.k)?.fx.some(f=>f.op==='shl');if(shuffled){z='lib';log(c.o,`${card(c).n} is shuffled into the library.`,'q')}
  if(z==='gy'&&card(c).dxA)z='ex';
  const by=z==='gy'&&graveExiles(c,c.o,'stack');
  if(by||z==='gy'&&own.fcl===G.turns){z='ex';if(by&&voidMark(by))n.voi=1}
  z=commanderDestination(n,z);
  if(z==='top')own.lib.unshift(n);else own[z].push(n);
  if(shuffled&&z==='lib')shuffle(own.lib);
  if(z==='gy'){n.gz='stack'+G.turns;gyArrival(n,'stack')}
  if(n.cmd && !own.dead && z!=='cmd'){
    if(own.ai&&z!=='gy'&&z!=='ex')move(n,'cmd',{force:1});
    else if(!decisionFrame||z==='gy'||z==='ex')commanderChoice(n,z==='top'?'lib':z);
  }
}

// ---------- Simple AI ----------
function aiInstants(ev,i){
  const ctrl=i?i.c:G.active;
  const only=ev==='perm'?x=>x===i:ev==='atk'?x=>G.cb?.atks.some(a=>a.id===x.id):null;
  for(let k=1;k<G.players.length;k++){
    const q=G.players[(ctrl+k)%G.players.length];if(!q.ai||q.dead||q.i===ctrl)continue;if(smart(q)){if(kiInstants(ev,i,q))return true;continue}
    for(const h of[...q.hand]){const c=card(h);if(!c.inst||K(c,'C').length)continue;
      const f=c.fx.find(f=>f.op==='K'&&f.tr==='S');if(!f)continue;
      const pay=canCast(q,h);if(!pay)continue;
      const t=bestTarget(q,f,{x:pay.x},only);if(!t)continue;
      const atkMe=ev==='atk'&&G.cb.atks.some(a=>a.id===t.i.id&&a.def===q.i);
      const thr=THR[G.opts.lvl]-.3-(ev==='end'?.9:0)-(atkMe?1:0);
      if(t.s<thr||rnd()>.8)continue;
      cast(q,h,{pay,x:pay.x,fx:[{...f,tg:t.i.id},...c.fx.filter(g=>g!==f&&g.tr==='S'&&!g.m&&g.op!=='K')]});return true}
  }
  if(ev==='end'){const q=G.players[(G.active+1)%G.players.length];if(q.ai&&!q.dead&&!smart(q))for(const h of[...q.hand]){const c=card(h);
    if((c.inst||(c.cr&&c.kw.includes('f')))&&!K(c,'C').length&&!K(c,'K').length&&(K(c,'D').length||c.cr)){const pay=canCast(q,h);if(pay){cast(q,h,{pay,x:pay.x});return true}}}}
  return false;
}
function bestLand(p,L){
  L=L.filter(i=>!entryShort(p,i));
  const have=p.bf.filter(i=>card(i).mana).map(i=>card(i).mana.c).join(''),need={};
  for(const h of[...p.hand,...p.cmd])for(const s of card(h).c.pips)for(const x of s)need[x]=(need[x]||0)+1;
  const sc=i=>{const c=card(i),m=c.mana?.c||'';let s=c.mana?1:.5;for(const x of m)s+=(need[x]?1:0)*(have.includes(x)?.4:3);if(c.kw.includes('t'))s+=G.round<3?.5:-.6;return s+c.fx.length*.1};
  return [...L].sort((a,b)=>sc(b)-sc(a))[0];
}
function playLand(p,i,f,pay){
  p.land++;if(i.xp?.one!=null)clearOne(i.xp.one);const gl=p.gy.includes(i)&&gyLand(p,i)===2&&gyRules(p,i)[0];if(gl)useGyRule(p,i,gyRef(gl));const n=move(i,'bf',f?{f:1,pay,c:p.i}:{pay,c:p.i});if(!n){G.plg=0;log(p.i,`${card(i).n} doesn't enter.`,'q');return}if(gl)gyEnter(n,gl.F);G.plg=1;log(p.i,`${vai(p)?p.name+' plays':'You play'} ${card(n).n}.`,'q');
  const fe=card(n).fx.find(f=>f.tr[0]==='a'&&/T.*s/.test(f.tr)&&f.op==='R'&&f.a[1]==='b');
  if(p.ai&&fe&&!card(n).mana){const L=p.lib.filter(x=>card(x).land&&fit(x,fe.a[2]||'Basic',p));if(!searchRule(p)){const b=bestLand(p,L);move(n,'gy');searched(p);if(b){if(/p1/.test(fe.tr))hurt(p,1,card(n).n);const r=move(b,'bf',{tap:fe.a[3]==='u'?0:1});etb(r)}shuffle(p.lib);G.plg=0;return}}
  etb(n);G.plg=0;
}
const ncol=p=>new Set([...p.cmd,...p.bf,...p.gy,...p.ex,...p.hand].filter(c=>c.cmd).flatMap(c=>[...(dbk(c.k)?.ci||card(c).col)])).size||1;
// "Any player may activate this ability" (?any): what p may use on the other players' permanents. "You" in such an ability is who activates it.
const anyAb=f=>!!f.cnd&&f.cnd.split('&').includes('any');
let OPc=null;
function openAb(p){
  const k=bfKey();
  if(OPc?.g!==G||OPc.k!==k)OPc={g:G,k,L:all().filter(i=>card(i).fx.some(anyAb))};
  return OPc.L.filter(i=>i.c!==p.i);
}
// the abilities of a permanent that p may activate
const abilsFor=(p,i)=>i.c===p.i?abils(i):abils(i).filter(anyAb);
// what only changes the permanent itself: a simple computer player leaves that alone on someone else's permanent
const selfOnly=f=>['b','i','rmc','qc','dss'].includes(f.op)||f.op==='P'&&f.a[1]==='S'||f.op==='lkw'&&f.a[1]==='S'||f.op==='dpw'&&f.a[0]==='S'||f.op==='lab'&&f.a[0]==='S';
// makes the permanent itself better: a computer player never pays for that on someone else's
const giftOnly=f=>f.op==='P'&&f.a[1]==='S'||f.op==='b'&&f.a[0][0]!=='-'||f.op==='dpw'&&f.a[0]==='S';
// turning a face-down permanent up is a special action: it doesn't use the stack and nobody can respond (CR 116.2b)
const isUp=f=>f.op==='fu';
function abil(p,i,f,o={}){if(f.op==='fu'&&staysDown(i)||splitSecondActive()&&!manaActivation(f)&&f.op!=='fu')return null;if(gyShort(p,i,card(i).fx.find(g=>g.tr===f.tr)||f,{id:i.id,x:o.x}))return null;return withPay({ab:f.op==='fu'?{...i,fu:f.a[0]==='d'||f.a[0]==='m'&&i.mf==='c'?2:1}:f.op==='ulk'?{...i,ulk:1}:i},()=>abil1(p,i,f,o))} // restricted mana (mrs) knows it pays for an ability of i
// N:limit,<activation>,twice|exhaust|power. The receipt belongs to this object.
function activationLimit(i,f){
  return card(i).fx.find(r=>r.tr==='N'&&r.op==='limit'&&r.a[0]===f.tr)?.a[1];
}
function powerCost(cost,printed){
  const pips=[...cost.pips];
  for(const pip of printed.pips){const j=pips.indexOf(pip);if(j>=0)pips.splice(j,1)}
  const g=Math.max(0,cost.g-printed.g);
  return {...cost,pips,g,cmc:g+pips.length};
}
// The mana value a computer player names for "destroy each … with mana value X".
function sweepX(p,i,f,most){
  let best=0,score=0;
  for(let x=0;x<=Math.min(most,20);x++){const s=wipeDelta(p,f,{id:i.id,x});if(s>score){score=s;best=x}}
  return best;
}
// is X chosen for this ability: in its mana cost, or as a number of counters to remove?
const asksX=f=>!VARYC.test(f.tr)&&(f.tr==='L-X'||/^[aq][^|]*X/.test(f.tr)||/^[aq].*&C!X/.test(f.tr));
// "{X}, exile a card with mana value X from your graveyard": the mana value of the best card p can pay for
function gyardX(p,flt,cost){
  const c=parseCost(cost),most=(avail(p)-c.cmc)/(c.x||1);
  return p.gy.filter(i=>fit(i,flt.replace('.eq#x',''),p)&&card(i).cmc<=most).sort((x,y)=>val(y)-val(x)).map(i=>card(i).cmc)[0]??0;
}
// how many stored counters buy a spell in hand that p can't pay for yet (null: none)
function storedX(p,f,i,most,fee){
  if(f.op!=='M')return most||null;
  const extra=x=>(num(f.a[1],p,{id:i.id,x})||0)-fee,pool=p.pool;
  let best=null,top=0;
  for(const h of [...p.hand,...p.cmd]){
    const c=card(h);
    if(c.land||c.c.x||c.cmc<=top||canCast(p,h))continue;
    for(let x=0;x<=most;x++){
      if(extra(x)<1)continue;
      p.pool={...pool,[f.a[0]]:(pool[f.a[0]]||0)+extra(x)};
      if(canCast(p,h)){best=x;top=c.cmc;break}
    }
    p.pool=pool;
  }
  return best;
}
// "−X" of a planeswalker: a person names X, a computer player takes the X that is worth more than the loyalty it costs
function loyaltyX(p,i,f,o){
  if(o.x!=null)return o.x;
  if(!p.ai)return i.loy||0;
  let best=0,top=0;
  for(let x=1;x<=(i.loy||0)&&x<=20;x++){
    const s=fxScore(p,f,{...i,x})-x*.5-(x===i.loy?2:0);
    if(s>top+1e-9){best=x;top=s}
  }
  return best;
}
// Loyalty abilities, equip and reconfigure: only in your own main phase with an empty stack (CR 606.3, 702.6a). N:ist,q (equip) or
// N:ist,L (planeswalkers; L,S: only this one) allows them at any time. Level up, outlast, scavenge and others carry ?srs in the data.
const sorceryTimed=f=>f.tr[0]==='L'||f.tr[0]==='q';
const instantUse=(p,i,f)=>stat(p,'ist').some(({s,f:g})=>g.a[0]===f.tr[0]&&(g.a[1]!=='S'||s.id===i.id));
// loyalty abilities of a planeswalker: once each turn, twice with N:loy2 (Oath of Teferi), once more after The Chain Veil (op clv)
const loyaltyUses=(p,i)=>(stat(p,'loy2').length?2:1)+(p.lux?.t===G.turns?p.lux.n:0);
function abil1(p,i,f,o={}){
  if(sorceryTimed(f)&&!cond('srs',p,i)&&!instantUse(p,i,f))return null;
  const limit=activationLimit(i,f),used=i.activationUses?.[f.tr];
  if(limit&&used&&(limit!=='twice'||used.turn===G.turns&&used.n>=2))return null;
  if(f.op==='divide'&&f.a[2]==='c'&&!all().some(t=>divideLegal(p,i,t,'c',sourceFilter(f.a[3],i.id))))return null;
  if(f.tr[0]==='g'&&!p.gy.includes(i))return null;
  if(f.op==='C'&&!f.m&&!G.stack.some(s=>ctrOk(f,s)))return null; // no target: nothing may be paid
  if(f.tr[0]==='L'){if(i.lu===G.turns&&(i.lun||1)>=loyaltyUses(p,i)||alive().some(q=>stat(q,'nolo').length))return null;const k=f.tr.slice(1).replace(/[a-z]$/,''),d=k[1]==='X'?0:+k;
    if(k==='-X'){const x=loyaltyX(p,i,f,o);return Number.isInteger(x)&&x>=0&&x<=(i.loy||0)?{loy:0-x,x}:null}
    if(i.loy+d<0)return null;return{loy:d}}
  if(!/^[aqg]/.test(f.tr))return null;if(f.op!=='fu'&&(locked(i,'x')||f.op!=='M'&&locked(i,'m')))return null;
  if(f.cnd&&f.cnd[0]!=='>'&&!f.cnd.split('&').every(x=>/^o1(!|$)/.test(x)?i[onceKey(x.split('!')[1])]!==G.turns:cond(x,p,i)))return null; // o1 is only looked at here; it is used up when the ability is put on the stack
  const [cs,e0]=f.tr.slice(1).split('|'),e=(e0||'').replace('pC','p'+ncol(p));let x=extras(e);if(x.gyx?.flt?.includes('.eq#x')){o={...o,x:o.x??gyardX(p,x.gyx.flt,cs)};x={...x,gyx:{...x.gyx,flt:x.gyx.flt.replace('#x',o.x)}}}const fl=x.fl;if(fl.includes('x')&&p.ai)return null;if(fl.includes('b')&&(i.atk!==G.turns||i.used))return null;if(fl.includes('m')&&!(p.spd>=4))return null;{const v=fl.match(/v(\d)/);if(v&&(i.lv||1)!==+v[1])return null}
  if(fl.includes('T')&&(i.tap||(card(i).cr&&i.sick&&!tapReady(i))))return null;
  {const q=fl.match(/[qQ](\d+)/);if(q&&!((i.qc||0)>=+q[1]))return null}if(f.op==='sdl'&&(i.sad===G.turns||G.active!==p.i))return null;if(f.op==='cw'||f.op==='sdl'){if(i.ac&&f.op==='cw')return null;const C=crew(p,i,+f.a[0]);if(!C)return null;return{pl:planPay(p,parseCost(cs)),cw:C}}
  if(p.ai&&!limit&&!fl.includes('v')&&(i.used||0)>=(x.sac?3:1))return null;
  const was=i.tap;if(fl.includes('T'))i.tap=1;const ok=exOk(p,x,i.id);let C=parseCost(cs),X=0;if(x.vary){x=ok&&varyFill(p,x,i,card(i).fx.filter(g=>g.tr===f.tr),o.ch,C.x?Math.max(0,Math.floor((avail(p)-C.cmc)/C.x)):99);if(!x){i.tap=was;return null}X=x.varied;o={...o,x:X}}if(limit==='power'&&i.ent===G.turns)C=powerCost(C,card(i).c);const printed=C;C=abilityCost(p,i,f,printed,o.x);
  if(f.op==='et'&&f.a[0]==='y'&&G.active!==p.i)return null;if(f.op==='at'&&/^(leg$|=)/.test(f.a[0]||'')&&!p.bf.some(x=>x!==i&&card(x).cr&&equipFits(f,x,p)))return null;if(C.x){X=o.x??(p.ai&&f.op==='W'&&f.a[3]?.includes('#x')?sweepX(p,i,f,avail(p)-C.cmc):Math.max(0,avail(p)-C.cmc))}if(x.ctr?.n==='X'){
    // "Remove X counters from ~": a computer player takes what its next spell needs
    const most=cnt(i,x.ctr.k);
    X=o.x??(p.ai?storedX(p,f,i,most,C.cmc):most);
    if(!Number.isInteger(X)||X<0||X>most){i.tap=was;return null}
    x.ctr.n=X;C={...C,x:0};
  }
  // "Remove all counters from ~": how many there were is X
  if(x.ctr?.n==='all'){X=cnt(i,x.ctr.k);x.ctr.n=X}
  if(C.x)C=abilityCost(p,i,f,printed,X);
  const pl=ok&&varyPlan(p,x,o.ch,i.id,()=>planPay(p,C,0,X));i.tap=was;
  return pl?{pl,limitKey:limit?f.tr:null,tap:fl.includes('T'),...(fl.includes('T')&&manaActivation(f)&&{forMana:f}),sac:fl.includes('s'),exs:fl.includes('E'),oth:fl.includes('x'),life:x.life,S:x.sac,D:x.disc,ex:{...x,life:0},x:C.x||x.vary||x.ctr&&/&C!(?:X|all)/.test(f.tr)?X:undefined,rq:(fl.match(/Q(\d+)/)||[])[1]}:null;
}
function aiSaddle(p){for(const i of p.bf)for(const f of card(i).fx)if(f.op==='sdl'&&i.sad!==G.turns&&canAtk(i)){const C=crew(p,i,+f.a[0]);if(C&&C.every(id=>!canAtk(byId(id))||pow(byId(id))<2)){tapAll(C.map(byId));i.sad=G.turns;log(p.i,`${card(i).n} is being saddled.`,'q')}}}
// who crews a Vehicle: weak creatures or ones that just entered go first
const cwP=x=>pow(x)+card(x).fx.reduce((a,f)=>a+(f.op==='cwp'?+f.a[0]:0),0);
function crew(p,i,n){if(card(i).t.includes('Vehicle')){const k=stat(p,'cwn')[0];if(k)n=Math.min(n,+k.f.a[0])}const L=p.bf.filter(x=>x.id!==i.id&&card(x).cr&&!x.tap&&!(card(i).t.includes('Vehicle')&&locked(x,'c'))).sort((a,b)=>(b.sick||0)-(a.sick||0)||cwP(a)-cwP(b)),R=[];let s=0;for(const x of L){if(s>=n)break;s+=cwP(x);R.push(x.id)}return s>=n?R:null}
// what a computer player gives up with the costs of plainCosts
const plainWorth=(p,x,i)=>(x.hand?p.hand.length*1.2:0)+(x.home?val(i)*.4:0)+(x.m1?tou(i)<=x.m1?val(i):x.m1*1.5:0)+(x.mill||x.topx?p.lib.length<15?9:.2:0)+keywordCostWorth(p,x,i.id);
function payAbil(p,i,a,S,D){ // returns info about what was sacrificed
  if(a.limitKey){
    const uses=i.activationUses??={},last=uses[a.limitKey];
    uses[a.limitKey]={turn:G.turns,n:last?.turn===G.turns?last.n+1:1};
  }
  if(a.cw){tapAll(a.cw.map(byId));i.cwl=a.cw}
  if(a.pl)doPay(p,a.pl);if(a.tap){i.tap=1;btEv(p,i);if(a.forMana)abilityTapsForMana(p,i,a.forMana)}i.used=(i.used||0)+1;if(a.loy!=null){i.loy+=a.loy>0?ctMore(i,'loy',a.loy,'cost',p.i):a.loy;i.lun=i.lu===G.turns?(i.lun||1)+1:1;i.lu=p.loyT=G.turns}if(a.rq)i.qc-=+a.rq;if(a.life)hurt(p,a.life,card(i).n);let u=null;
  if(a.ex){const r=exPay(p,a.ex,i.id,{S,D,R:a.R,T:a.T,G:a.G,M:a.M,bl:a.bl,ev:a.ev,fo:a.fo,tw:a.tw,eo:a.eo,px:a.px});u=r.sac||null;a.dc=r.dc}
  if(a.sac){const qc=cnt(i,'qc');u={...sacr(i),qc}}if(a.exs)move(i,'ex',{force:1});sba();return u}
function spellScore(p,i,x){
  const c=card(i),it={x,self:i,subj:c.cr?{p:+c.p||0,q:+c.q||0,mv:c.cmc}:null};let s;
  const E=c.fx.filter(f=>f.op!=='?'&&(c.perm?f.tr==='e':f.tr==='S')),mod=E.filter(f=>f.m),nm=E.filter(f=>!f.m);
  const es=nm.reduce((a,f)=>a+fxScore(p,f,it),0)+(mod.length?Math.max(...mod.map(f=>fxScore(p,f,it))):0);
  if(c.perm){
    if(c.leg&&p.bf.some(b=>b.k===i.k))return -1;
    // its size counts something: it would die at once (Death's Shadow at a high life total)
    if(c.cr&&c.fx.some(f=>f.tr==='N'&&(f.op==='p'||f.op==='B'&&f.a[1]?.[0]==='-'))&&!c.fx.some(f=>f.op==='e'||f.op==='aw')&&tou(i)<=0)return -3;
    if(c.aura&&!auraHost(p,i,true))return -1;if(c.eq&&p.bf.filter(x=>card(x).eq).length>2)return -1;
    s=2+c.cmc*.8+es*.6+c.fx.filter(f=>'uzcCdnNL'.includes(f.tr[0])).length*.8+(i.cmd?2:0);
    if(c.mana&&G.round<7)s+=5;
    if(c.kw.includes('f')&&c.cr&&!i.cmd)s-=1.5;
    return s;
  }
  if(K(c,'C').length)return -1;
  if(c.inst&&K(c,'K').length&&es<6.5)return -1;
  if(K(c,'M').length||K(c,'V').length)return -1;
  if(!E.length)return c.inst?-.5:.6;
  return es;
}
const SEA='Kraken/Leviathan/Octopus/Serpent/Whale',SEA4='Kraken/Leviathan/Octopus/Serpent';
// all activated abilities, including those granted by Equipment
// Pithing Needle and the like name a source: that goes for abilities of cards outside the battlefield too
const nameBanned=i=>ncaL().some(({s,f})=>f.a[0].startsWith('nm_')&&(f.a[1]==='A'||s.c!==(i.c??i.o))&&costHit(card(i),f.a[0]));
const gyAb=i=>nameBanned(i)?[]:card(i).fx.filter(f=>f.tr[0]==='g'&&f.tr!=='gl');
const ulkF=i=>{if(i.vr||i.t!=null)return[];const c=card0(i),o=c.back||c.front;return c.t.includes('Room')&&o?[{tr:'a'+o.cost+'|',op:'ulk',a:[o.n.replace(/,/g,'‚')],m:0}]:[]};
const ncaOn=c=>G.players.some(q=>q.i!==c&&q.bf.some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='nca'&&!f.a[0])));
/* N:nca,FLT,A (Null Rod: artifacts, Cursed Totem: creatures; A = every player's): those activated abilities, mana abilities too, can't be activated */
let NCc=null;const ncaL=()=>{const k=bfKey();if(NCc?.g!==G||NCc.k!==k)NCc={g:G,k,L:all().flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='nca'&&f.a[0]).map(f=>({s,f})))};return NCc.L};
/* 2: none of its activated abilities, 1: only its mana abilities (a[2]=n, Damping Matrix), 0: all */const noAct=i=>{if(locked(i,'x'))return 2;const L=ncaL();let r=locked(i,'m')?1:0;if(L.length)for(const{s,f}of L)if((f.a[1]==='A'||s.c!==i.c)&&(f.a[3]!=='t'||G.active===s.c)&&fit(i,f.a[0],G.players[i.c])){if(f.a[2]!=='n')return 2;r=1}return r};
// Conspicuous Snoop (N:snp,FILTER): has the activated abilities of the top library card while it matches
const snpF=i=>{const f=card(i).fx.find(f=>f.tr==='N'&&f.op==='snp'),p=f&&G.players[i.c],t=p?.lib[0];return t&&t.k!==HIDK&&fit(t,f.a[0],p)?card(t).fx.filter(g=>g.tr[0]==='a'):[]};
// Activated abilities on the card and those other cards give it. An ability is known by its tr (all its effects share it), so a
// given one with the same cost as another gets a mark of its own: a third part (a|T|2), for loyalty a letter (L+1z).
// The same ability from two cards is offered once. Mana abilities stay as they are.
function withGranted(i){
  const act=f=>'aLq'.includes(f.tr[0]),L=card(i).fx.filter(act),from=[],G0=grants(i,from),groups=new Map();
  G0.forEach((f,k)=>{if(!act(f))return;if(f.op==='M'){L.push(f);return}const key=from[k]+' '+f.tr;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(f)});
  if(!groups.size)return L;
  const same=(A,B)=>A.length===B.length&&A.every((f,k)=>f.op===B[k].op&&f.a.join()===B[k].a.join()&&f.cnd===B[k].cnd),seen=new Map();
  for(const g of groups.values()){
    const tr=g[0].tr;
    if(!seen.has(tr)){const own=L.filter(f=>f.tr===tr&&f.op!=='M');seen.set(tr,own.length?[own]:[])}
    const S=seen.get(tr);
    if(S.some(x=>same(x,g)))continue;
    S.push(g);
    const n=S.length;
    L.push(...(n<2?g:g.map(f=>({...f,tr:tr[0]==='L'?tr.replace(/[a-z]$/,'')+String.fromCharCode(124-n):tr.split('|').concat('','').slice(0,2).join('|')+'|'+n}))));
  }
  return L;
}
const abils=i=>{const n=noAct(i);return n===1?abils0(i).filter(f=>f.op==='M'):n?[]:abils0(i)};const abils0=i=>card(i).cr&&ncaOn(i.c)?[]:[...ulkF(i),...snpF(i),...withGranted(i),...atts(i).flatMap(s=>card(s).fx.filter(f=>f.tr[0]==='G').map(f=>({...f,tr:f.tr.slice(1)})))];
function aiCycle(p){if(lands(p)<3&&G.round<5)return false;for(const h of p.hand)for(const f of card(h).fx)if(f.tr[0]==='y'&&f.tr.length>1&&(!f.cnd||cond(f.cnd,p,h))&&!nameBanned(h)){const c=card(h);const [m,e]=f.tr.slice(1).split('|'),x=extras(e),C0=parseCost(m);if(c.land?lands(p)<5:c.cmc<=lands(p)+1&&!(C0.x&&f.op==='sus'))continue;const X=C0.x&&f.op==='sus'?Math.min(3,avail(p)-abilityCost(p,h,f,C0).cmc):0;if(C0.x&&f.op==='sus'&&X<1)continue;const pl=withPay({ab:h},()=>exOk(p,x,h.id)&&planPay(p,abilityCost(p,h,f,C0,X),0,X));if(!pl||x.sac||x.life&&p.life<8+x.life)continue;doPay(p,pl);exPay(p,x,h.id);if(X)h.cx=X;cyc(p,h,f);return true}return false}
function cyc(p,h,f){const c=card(h);if(f.op==='D'||f.op==='R'){evp('cy',p);for(const q of alive())evp('cyA',q,{xc:p.i})}{const xz=/^(sus|plt|fts)$/.test(f.op);move(h,xz?'ex':'gy',xz?{force:1}:{})}log(p.i,`${vai(p)?p.name+' uses':'You use'} ${f.op==='sus'?'Suspend':f.op==='U'?'Transmute':f.op==='D'||f.op==='R'?'Cycling':'the ability from hand'}: ${c.n}.`);queue(p,{...h},c.fx.filter(g=>g.tr===f.tr&&f.tr!=='y').map(g=>({...g,pay:null})),{x:h.cx});queue(p,{...h},c.fx.filter(g=>g.tr==='y'),{x:h.cx});abilityUsed(p,{...h,c:p.i},c.fx.filter(g=>g.tr===f.tr&&f.tr!=='y').map(g=>({...g,pay:null})),{x:h.cx})}
// "Activate only during your upkeep" (uky): a computer player uses these before drawing, one at a time, but keeps its mana for a card it could cast this turn
const upkeepOnly=f=>(f.cnd||'').split('&').includes('uky');
function aiUpkeep(p){
  let b=null;const av=avail(p),wants=Math.max(0,...p.hand.filter(h=>!card(h).land&&card(h).cmc<=av).map(h=>card(h).cmc));
  for(const i of[...p.bf,...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&upkeepOnly(f)))]){
    const A=p.bf.includes(i)?abils(i):gyAb(i);
    for(const tr of new Set(A.filter(upkeepOnly).map(f=>f.tr))){
      const F=A.filter(f=>f.tr===tr);if(F.some(f=>f.op==='?'))continue;
      const a=abil(p,i,F[0]);if(!a)continue;
      if(a.pl?.tap?.length&&av-a.pl.tap.length<wants)continue;
      const S=a.S?aiSac(p,a.S,a.S.o?i.id:null):[],src=S.length?{...i,sac:info(S[0])}:i;
      let s=F.reduce((n,f)=>n+(f.op==='us'?(byId(i.id)?.tap?2:-9):fxScore(p,f,src)),0);
      if(a.sac||a.exs&&p.bf.includes(i))s-=val(i)*.7;
      s-=S.reduce((n,y)=>n+val(y)*.95-deathBonus(p,y),0)+(a.D||0)*1.2+(a.life||0)*.25;
      if(s>1&&(!b||s>b.s))b={s,i,F,a};
    }
  }
  if(!b)return false;
  const src={...b.i};log(p.i,`${p.name} activates ${card(src).n}.`);
  const sac=payAbil(p,b.i,b.a),g=G.nid++;
  const it={sac,g,x:b.a.x,activated:true};
  queue(p,src,b.F,it);abilityUsed(p,src,b.F,it);
  return true;
}
function aiAct(p){
  if(smart(p))return kiAct(p);
  const M=G.opts.lvl;
  if(p.land<landMax(p)){const L=[...p.hand,...xpL(p),...p.gy.filter(i=>gyLand(p,i)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])].filter(i=>card(i).land);let l=bestLand(p,L),f=0;
    if(!l){l=p.hand.find(i=>card(i).back?.land);f=1}
    if(l){playLand(p,l,f);return true}}
  const av=avail(p),ctr=p.hand.filter(h=>K(card(h),'C','S').length||(card(h).inst&&K(card(h),'K','S').length)).map(h=>card(h).cmc).sort((a,b)=>a-b)[0];
  if(p.hold==null)p.hold=p.ctl>=5&&ctr&&G.round>2&&rnd()<[.4,.65,.8][M]?ctr:0;
  let b=null;
  const alts=h=>[null,...new Set(card(h).fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1)))];
  const sea=p.bf.some(i=>card(i).fx.some(f=>f.op==='E'&&f.tr==='N'));
  if(sea)for(const h of p.hand){const c=card(h);if(!c.cr||!costHit(c,SEA))continue;for(const v of p.bf.filter(i=>card(i).cr&&!i.cmd).sort((a,b)=>card(b).cmc-card(a).cmc).slice(0,3)){const em=costOf(p,h),pl=planPay(p,em.cost,em.extra-card(v).cmc);if(!pl||pl.tap.includes(v.id)||val(v)>c.cmc*.8)continue;const s=spellScore(p,h)+3-val(v)*.6;if(!b||s>b.s)b={s,h,pay:{pl,x:0},sacs:[v.id],em:1}}}
  const xl=xpL(p);
  for(const h of[...p.hand,...p.cmd,...xl,...p.gy.filter(h=>!xl.includes(h)&&gyInfo(p,h)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])])for(const alt of alts(h)){
    const ig=p.gy.includes(h)&&!xl.includes(h),gk=ig&&gyInfo(p,h).k,face=castFace(h,gk),c=card(face);if(c.land||(ig&&alt))continue;
    if(ig&&!['Fl','Ha','Js','Es','gc','Di','Un','sp','Rt','Bm'].includes(gk))continue;
    const pay=ig?gyCast(p,h):canCast(p,h,alt);if(!pay)continue;
    if(pay.pitch)continue;
    let s=alt?c.fx.filter(f=>f.tr==='o'+alt).reduce((a,f)=>a+fxScore(p,f,{}),0):spellScore(p,face,pay.x);if(pay.gk==='Un')s=c.cr?s*.6:c.fx.some(f=>f.tr==='e')?s*.45:-1;if(pay.ex?.disc)s-=pay.ex.disc*1.5;if(pay.ex?.ret)s-=pay.ex.ret.n*2;if(pay.ex?.sac)s-=aiSac(p,pay.ex.sac).reduce((a,i)=>a+val(i),0);
    const co=costOf(p,h,alt),tot=total(co);
    if(p.hold&&av-tot<p.hold&&s<9)continue;
    s+=rnd()*.8;if(s>0&&(!b||s>b.s))b={s,h,pay,alt};
  }
  for(const i of[...p.bf,...openAb(p),...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl'))])for(const f of p.gy.includes(i)?gyAb(i):abilsFor(p,i))if(!(i.c!==p.i&&p.bf.indexOf(i)<0&&!p.gy.includes(i)&&selfOnly(f))&&f.op!=='M'&&f.op!=='cw'&&f.op!=='?'&&f.op!=='et'){
    const a=abil(p,i,f);if(!a)continue;
    if(f.op==='at'){if(i.used)continue;const L=p.bf.filter(x=>card(x).cr&&!x.sick&&x.id!==i.at&&equipFits(f,x,p)&&canEquip(x,i)).sort((x,y)=>val(y)-val(x))[0],cur=i.at&&byId(i.at);if(!L||(cur&&val(cur)>=val(L)-1))continue;if(!b||2.4>b.s)b={s:2.4,i,f,a,h2:L.id};continue}
    if(f.op==='zg'){const L=p.gy.filter(x=>fit(x,f.a[0],p)),o=i.tap;i.tap=1;const best=Math.max(0,...L.map(x=>canCast(p,x)?spellScore(p,x):0));i.tap=o;if(best>1&&(!b||best>b.s))b={s:best+.5,i,f,a};continue}
    const S=a.S?aiSac(p,a.S,a.S.o?i.id:null):[],ctx=S.length?{...i,sac:info(S[0])}:a.loy!=null&&a.x!=null?{...i,x:a.x}:i;
    let s=fxScore(p,f,ctx)*(a.loy!=null?1.6:1);if(a.sac||a.exs&&p.bf.includes(i))s-=val(i)*.7;if(a.ex)s-=plainWorth(p,a.ex,i);if(f.op==='P')s=1.1;s-=S.reduce((x,y)=>x+val(y)*.95,0)+(a.D||0)*1.2+(a.life||0)*.25;for(const y of S)s+=deathBonus(p,y);if(S.length&&f.op==='P')s=S.length&&deathBonus(p,S[0])>1.5?deathBonus(p,S[0]):-1;
    if(a.loy>0)s+=1.5;if(s>1&&(!b||s>b.s))b={s,i,f,a};
  }
  if(!b)return aiCycle(p);
  if(b.h&&b.pay.gk==='Un')unearth(p,b.h,b.pay.pl);
  else if(b.h)cast(p,b.h,{pay:b.pay,x:b.pay.x,alt:b.alt,sacs:b.sacs,em:b.em});
  else if(b.h2){payAbil(p,b.i,b.a);abilityUsed(p,b.i,null,{});const h=byId(b.h2);if(h&&byId(b.i.id))attach(b.i,h)}
  else{const src=abilitySource(b.i,b.a),tr=b.f.tr,F=(p.gy.some(x=>x.id===b.i.id)?gyAb(b.i):abils(b.i)).filter(f=>f.tr===tr);if(F.every(isUp)){const u=payAbil(p,b.i,b.a);for(const f of F)apply(f,p,src,undefined,{sac:u,x:b.a.x,g:G.nid++});return true}log(p.i,`${p.name} activates ${card(src).n}.`);const u=payAbil(p,b.i,b.a);const g=G.nid++;if(b.a.dc)((G.cx??={})[g]={dc:b.a.dc});{const it={sac:u,g,x:b.a.x,activated:true};queue(p,src,F,it);abilityUsed(p,src,F,it)}}
  return true;
}
// landwalk: K forestwalk, Q mountainwalk, P plainswalk (w islandwalk and s swampwalk are older)
const LWK={K:'Forest',Q:'Mountain',P:'Plains'},walkT=(p,t)=>p.bf.some(i=>card(i).t.includes(t))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]===t&&f.a[1]==='A'));
const swampy=p=>p.bf.some(i=>card(i).t.includes('Swamp'))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]==='Swamp'&&f.a[1]==='A'));
const atuOk=(i,d)=>{const f=card(i).fx.find(f=>f.op==='atu'&&f.tr==='N');if(!f)return true;const Q=d!=null?[G.players[d]]:foes(G.players[i.c]);return Q.some(q=>q&&q.bf.some(x=>fit(x,f.a[0],q)))};
// "can't attack you or planeswalkers you control": Auras with N:nay, and i.nay entries {p,k} while the creature has a k counter
const nayBoth=(i,d)=>atts(i).some(s=>s.c===d&&card(s).fx.some(f=>f.tr==='N'&&f.op==='nay'))||!!i.nay?.some(x=>x.p===d&&cnt(i,x.k)>0)||!!G.players[i.c].nat?.includes(d)||noAttack(i,d,true); // nat: seats this player's creatures can't attack until that seat's next turn
// "Creatures [that fit FILTER] can't attack you [or planeswalkers you control]": N:ncat,FILTER[,p] on a permanent of seat d
const noAttack=(i,d,walkers)=>withEm(G.players[d]).some(s=>(s.k==null||s.t!=null||s.f||s.cu||dbk(s.k)?.nC)&&card(s).nC&&
  card(s).fx.some(f=>f.tr==='N'&&f.op==='ncat'&&(!walkers||f.a[1]==='p')&&fit(i,f.a[0],G.players[d])&&(!f.cnd||cond(f.cnd,G.players[d],s))));
const nay=(i,d)=>nayBoth(i,d)||noAttack(i,d);
const nayAll=i=>{const F=foes(G.players[i.c]);return F.length>0&&F.every(q=>nay(i,q.i))&&!atkW(G.players[i.c]).some(w=>card(byId(w.id)).bat||!nayBoth(i,w.d))};
/* Creatures that enter attacking: their controller chooses which player, planeswalker or battle each one attacks (CR 508.4),
   `fix` is the seat when the card names it ("attacking that player"). A computer player joins the attack that caused it. */
function joinAttack(p,L,it,src,fix){
  L=L.filter(i=>i&&byId(i.id));if(G.cb?.p!==p.i||!L.length)return;
  const live=d=>d!=null&&G.players[d]&&!G.players[d].dead,def=[fix,it?.def,G.cb.atks[0]?.def,foes(p)[0]?.i].find(live);if(def==null)return;
  const O=[{def},...foes(p).filter(q=>q.i!==def).map(q=>({def:q.i})),...atkW(p).map(w=>({def:w.d,pw:w.id}))],T=O.map(o=>o.pw!=null?card(byId(o.pw)).n:G.players[o.def].name);
  const ask=(what,k,more=[])=>rulePick(p,['joinAttack',src?.id??0,k],`${what} attacking. Whom?`,[...T,...more],0);
  let all=0;if(fix==null&&L.length>1)all=ask(`${L.length} creatures enter`,'all',['Choose for each one']);
  for(const i of L)G.cb.atks.push({id:i.id,...O[fix!=null?0:all<O.length&&L.length>1?all:ask(`${card(i).n} enters`,i.id)]});
}
const canAtk=i=>card(i).cr&&!attackBan(i)&&mayAttackSeat(i)&&attackCostOk(i)&&!nayAll(i)&&!i.tap&&!has(i,'7')&&atuOk(i)&&!(G.players[i.c].sp>0&&all().some(s=>s.c!==i.c&&card(s).fx.some(f=>f.tr==='N'&&f.op==='arb')))&&(!i.sick||has(i,'H'))&&!(has(i,'d')&&i.adf!==G.turns&&!has(i,'a')&&!card(i).fx.some(f=>f.tr==='N'&&f.op==='adq'&&(!f.cnd||cond(f.cnd,G.players[i.c],i))))&&!locked(i,'a')&&!G.players[i.c].bf.some(s=>card(s).nya)&&!(!has(i,'F')&&!has(i,'w')&&all().some(s=>card(s).fx.some(f=>f.op==='St')));
// N:ub,FILTER — "can't be blocked by FILTER" ('>' = creatures with greater power)
const ubBy=(a,b)=>fl(a,'N').some(f=>f.op==='ub'&&(!f.cnd||cond(f.cnd,G.players[a.c],a))&&(f.a[0]==='>'?pow(b)>pow(a):f.a[0]==='<'?pow(b)<pow(a):costHit(card(b),f.a[0],null,b)));
/* nbk,BLOCKER,ATTACKER,BLOCKER SIDE,ATTACKER SIDE (request 195): "BLOCKER can't block ATTACKER". Each of the two is empty (any
   creature), S the source, E what it is attached to, or a filter; ^filter everything else; <X and >X less or more power than X (S or
   E; #N a number). Sides: Y the controller of the rule, O the opponents. As a static, or as an effect for this turn (G.nbr), where
   ATTACKER may be T, the target (f.a[4] its filter, f.a[5] its side), or Z, the earlier target. */
let NBKc=null;
const nbkAll=()=>{const k=bfKey();if(NBKc?.g!==G||NBKc.k!==k)NBKc={g:G,k,L:all().filter(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='nbk'))};return NBKc.L};
function nbkFits(i,spec,side,c,s,at){
  if(side&&(side==='Y')!==(i.c===c))return false;
  if(!spec)return true;
  if(spec==='S')return i.id===s;
  if(spec==='E')return at!=null&&i.id===at;
  const P=G.players[c];
  if(/^[<>]/.test(spec)){
    const ref=spec.slice(1),x=ref[0]==='#'?null:byId(ref==='E'?at:s),n=ref[0]==='#'?num(ref.slice(1),P,byId(s)):x?pow(x):null;
    return n!=null&&(spec[0]==='<'?pow(i)<n:pow(i)>n);
  }
  return spec[0]==='^'?!fit(i,spec.slice(1),P):fit(i,spec,P);
}
function noBlockRule(b,a){
  for(const s of nbkAll())for(const f of card(s).fx)if(f.tr==='N'&&f.op==='nbk'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))&&nbkFits(b,f.a[0],f.a[2],s.c,s.id,s.at)&&nbkFits(a,f.a[1],f.a[3],s.c,s.id,s.at))return true;
  return!!G.nbr&&G.nbr.some(r=>r.t===G.turns&&nbkFits(b,r.b,r.bs,r.c,r.s)&&(r.q==null||b.c===r.q)&&nbkFits(a,r.a,r.as,r.c,r.s)&&(r.on==null||a.id===r.on&&a.objectId===r.obj));
}
function noBlockTurn(f,p,src,X,t,sn){
  const [b='',a='',bs='',as='']=f.a,aim=a==='T'?t:a==='Z'?byId(X.tg?.id):null;
  if((a==='T'||a==='Z')&&!aim)return;
  if(a==='T')X.tg=info(t);
  if(a==='S'&&!byId(src.id))return;
  const on=aim||(a==='S'?byId(src.id):null);
  (G.nbr??=[]).push({t:G.turns,c:p.i,s:src.id,b,a:on?'':a,...(bs&&{bs}),...(as&&!on&&{as}),...(on&&{on:on.id,obj:on.objectId})});
  log(p.i,`${sn}: ${noBlockT(on?[b,'S',bs]:f.a).replace('this creature',on?card(on).n:'this creature')} this turn.`,p.i!==HU?'bad':'good');
}
// a filter for creatures in words: "White.Creature.pw2" → "white creatures with power 2 or greater"
function kindTxt(flt,side=''){
  const plural=w=>w==='Dwarf'?'Dwarves':w==='Elf'?'Elves':w==='Wolf'?'Wolves':w==='Mercenary'?'Mercenaries':w+'s';
  return flt.split('/').map(alt=>{
    const front=[],back=[];let noun='creatures';
    for(const w of alt.split('.')){
      const m=w.match(/^(p[wl])(\d+)$/),k=w.match(/^(n?)kw(.)$/);
      if(m)back.push(m[1]==='pw'?`with power ${m[2]} or greater`:`with power ${m[2]-1} or less`);
      else if(k)back.push(`${k[1]?'without':'with'} ${KWN[k[2]]||k[2]}`);
      else if(w==='fly'||w==='nofly')back.push(w==='fly'?'with flying':'without flying');
      else if(w==='Creature')continue;
      else if(/^(non)?(White|Blue|Black|Red|Green|Colorless|Artifact|Enchantment|Legendary|[Tt]oken)$/.test(w))front.push(w.toLowerCase());
      else if(/^non[A-Z]/.test(w))front.push('non-'+w.slice(3));
      else noun=plural(w);
    }
    return[...front,noun+side,back.join(' and ').replace(/ and with(out)? /g,(x,o)=>o?' and without ':' and ')].filter(Boolean).join(' ');
  }).join(' or ');
}
function noBlockT(a){
  const [b='',t='',bs='',as='']=a,side=s=>s==='Y'?' you control':s==='O'?' your opponents control':'';
  const who=(x,s)=>x==='S'?'this creature':x==='E'?'the attached creature':x==='T'?'target creature':x==='Z'?'that creature':/^[<>]/.test(x)?`creatures${side(s)} with ${x[0]==='<'?'less':'greater'} power than ${x[1]==='#'?'the number of '+(x[2]==='n'?kindTxt(x.slice(3)):flTxt(x.slice(2))):x[1]==='E'?'the attached creature':'this creature'}`:x[0]==='^'?`creatures${side(s)} other than ${kindTxt(x.slice(1))}`:x?kindTxt(x,side(s)):`creatures${side(s)}`;
  return`${who(b,bs)} can’t block${t||as?' '+who(t,as):''}`;
}
// N:mb,K: this creature can block K additional creatures each combat
const mbN=i=>card(i).fx.reduce((a,f)=>f.tr==='N'&&f.op==='mb'&&(!f.cnd||cond(f.cnd,G.players[i.c],i))?a+(+f.a[0]||num(f.a[0],G.players[i.c],i)||0):a,0)+moreBlocks(i)+(i.mbt?.t===G.turns?i.mbt.n:0);
const canBlock=(b,a)=>!noBlockRule(b,a)&&!seatRulesBlock(b,a)&&!card(b).fx.some(f=>f.tr==='N'&&f.op==='blockBelow'&&pow(a)>=+f.a[0])&&!(G.nob===G.turns)&&!(b.nbs&&b.nbs.t===G.turns&&b.nbs.id===a.id)&&!((has(a,'5')||has(b,'5'))&&has(a,'5')!==has(b,'5'))&&!(has(a,'6')&&!has(b,'6'))&&!(card(b).unl&&b.p1>0)&&!ubBy(a,b)&&!(has(a,'q')&&isTok(b))&&!(has(a,'y')&&!card(b).t.includes('Spirit'))&&!(has(a,'x')&&tou(b)>=3)&&!(has(a,'g')&&G.mon===b.c)&&!(a.ring&&pow(b)>pow(a))&&!b.tap&&card(b).cr&&!(has(a,'w')&&(G.players[b.c].bf.some(i=>card(i).t.includes('Island'))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]==='Island'&&f.a[1]==='A'))))&&!(has(a,'S')&&!costHit(card(b),SEA4))&&!fromChosen(a,b.c)&&!protL(a).some(f=>costHit(card(b),f.a[0],null,b))&&!has(b,'j')&&!locked(b,'b')&&!has(a,'0')&&!(has(a,'s')&&swampy(G.players[b.c]))&&!(has(b,'E')&&!has(a,'F'))&&!Object.keys(LWK).some(k=>has(a,k)&&walkT(G.players[b.c],LWK[k]))&&!(has(a,'i')&&!card(b).t.includes('Artifact')&&![...card(a).col].some(x=>card(b).col.includes(x)))&&!(has(a,'8')&&!card(b).t.includes('Artifact')&&!card(b).col.includes('B'))&&!(has(a,'F')&&!has(b,'F')&&!has(b,'R'));
function kiCrew(p){for(const i of[...p.bf])for(const f of card(i).fx)if(f.op==='cw'&&!i.ac&&!i.tap&&!i.sick){const C=crew(p,i,+f.a[0]);if(C&&C.reduce((a,id)=>{const x=byId(id);return a+(x.sick?0:pow(x))},0)<numAI(card(i).p,p,i)){tapAll(C.map(byId));i.cwl=C;apply(f,p,i,undefined,{})}}}
function aiAttack(p){
  if(smart(p))return kiAttack(p);kiCrew(p);const L=pure(()=>pickAtk(p));if(!L)return false;declare(p,L);return true}
function pickAtk(p){
  const A=p.bf.filter(i=>canAtk(i)&&(combatPower(i)>0||mustAtk(i)));
  if(!A.length)return false;
  let best=null;const avgL=foes(p).reduce((a,q)=>a+q.life,0)/foes(p).length;
  for(const d of foes(p)){
    const er=stat(d,'er').length,B=d.bf.filter(i=>card(i).cr&&!i.tap),set=[];let dmg=0;
    const tot=A.reduce((s,a)=>s+combatPower(a),0),thru=[...A].sort((x,y)=>combatPower(x)-combatPower(y)).slice(0,Math.max(0,A.length-B.length)).reduce((s,a)=>s+combatPower(a),0);
    const alpha=thru>=d.life||(A.length>B.length*2+2&&tot>d.life*.5);
    for(const a of A){if(nay(a,d.i)||er&&atts(a).some(s=>card(s).aura&&s.c===d.i))continue;
      const bl=B.filter(b=>canBlock(b,a)),kill=bl.filter(b=>combatPower(b)>=tou(a)||has(b,'D')),trade=kill.length&&kill.every(b=>(combatPower(a)>=tou(b)||has(a,'D'))&&val(b)>=val(a)*.8);
      const safe=!kill.length||has(a,'I')||minBlk(a)>Math.max(1,B.length);
      if(mustAtk(a)){if(!goadDefs(a,foes(p)).includes(d))continue;set.push(a);dmg+=combatPower(a)*(bl.length?.3:1);continue}
      if(alpha||safe||(trade&&rnd()<.6)){set.push(a);if(!bl.length||minBlk(a)>Math.max(1,B.length))dmg+=combatPower(a);else dmg+=has(a,'T')?combatPower(a)*.5:combatPower(a)*.15}
    }
    if(!set.length)continue;
    const s=dmg*1.2+(dmg>=d.life?100:0)+(isTop(d)?5:0)+(d.life-avgL)*.22+(d.ai?0:[-4,-1,3][G.opts.lvl])+rnd()*6;
    if(!best||s>best.s)best={s,d,set,alpha,dmg};
  }
  const F0=A.filter(a=>mustAtk(a)&&!best?.set.includes(a)),forced=()=>F0.map(a=>({id:a.id,def:goadDefs(a,foes(p)).sort((x,y)=>x.life-y.life)[0]?.i})).filter(a=>a.def!=null);
  if(!best||best.dmg<1&&!best.alpha)return F0.length?forced():false;
  // hold back defenders
  const inc=Math.max(0,...foes(p).map(q=>q.bf.filter(i=>card(i).cr&&!i.tap).reduce((s,i)=>s+combatPower(i),0)));
  if(!best.alpha&&inc>=p.life*.6){const keep=best.set.filter(a=>!has(a,'V')).sort((a,b)=>tou(b)-tou(a)).slice(0,Math.ceil(best.set.length/2));best.set=best.set.filter(a=>!keep.includes(a)||mustAtk(a))}
  if(!best.set.length&&!F0.length)return false;
  const tg={};if(best.dmg<best.d.life&&!best.alpha){const fr=best.set.filter(a=>!mustAtk(a)&&!best.d.bf.some(b=>canBlock(b,a))).sort((a,b)=>combatPower(a)-combatPower(b));
    for(const w of atkW(p).filter(w=>w.d===best.d.i).map(w=>byId(w.id)).sort((x,y)=>(y.c===p.i)-(x.c===p.i)||val(y)-val(x))){const need=card(w).bat?cnt(w,'defense'):w.loy;let n=0;const U=[];for(const a of fr)if(tg[a.id]==null&&n<need){U.push(a);n+=combatPower(a)}if(n>=need||w.c===p.i&&U.length)for(const a of U)tg[a.id]=w.id}}
  return [...best.set.map(a=>tg[a.id]!=null?{id:a.id,def:best.d.i,pw:tg[a.id]}:{id:a.id,def:best.d.i}),...forced()];
}
// battles: a Siege is protected by an opponent of its controller (the one with the least untapped power), other battles by their controller
const protOf=(p,c)=>{if(!/\bSiege\b/.test(c.t))return p.i;const F=foes(p);if(!F.length)return p.i;const P=q=>q.bf.reduce((s,i)=>s+(card(i).cr&&!i.tap?Math.max(0,pow(i)):0),0);return F.reduce((b,q)=>P(q)<P(b)?q:b).i};
// permanents p can attack: opponents' planeswalkers and battles that another player protects; d = the defending player
const atkW=p=>{const R=[];for(const q of alive())for(const i of q.bf){const c=card(i);if(c.loy!=null&&q!==p)R.push({id:i.id,d:q.i});else if(c.bat&&i.pr!=null&&i.pr!==p.i&&!G.players[i.pr]?.dead)R.push({id:i.id,d:i.pr})}return R};
const wOk=(p,a)=>{if(a.pw==null)return true;const w=byId(a.pw);return!!w&&a.def!==p.i&&(card(w).loy!=null?w.c===a.def:!!card(w).bat&&w.pr===a.def)};
// the player or permanent an attacker attacks, for the log
const atkT=a=>{const w=a.pw!=null&&byId(a.pw);return w?card(w).n:nm(G.players[a.def])};
const darf=(i,d,pw)=>!!i&&atuOk(i,d)&&mayAttackSeat(i,d)&&!(pw==null?nay(i,d):nayBoth(i,d)&&!card(byId(pw)||i).bat)&&!(i.agz?.[0]===G.turns&&i.agz.includes('d'+d))&&!(G.mwc?.t===G.turns&&G.mwc.p===d);
// N:atm,N: no more than N creatures can attack you each combat; N:atm,N,A: no more than N creatures can attack at all.
// A computer keeps its strongest attackers.
function attackLimit(p,atks){
  const L=p.ai?[...atks].sort((x,y)=>pow(byId(y.id))-pow(byId(x.id))):atks,count={},R=[];
  let all1=Infinity;const lim={};
  for(const q of alive())for(const{f}of stat(q,'atm')){
    if(f.a[1]==='A')all1=Math.min(all1,+f.a[0]);
    else lim[q.i]=Math.min(lim[q.i]??Infinity,+f.a[0]);
  }
  for(const a of L){
    if(R.length>=all1)break;
    if(a.pw==null){if((count[a.def]||0)>=(lim[a.def]??Infinity))continue;count[a.def]=(count[a.def]||0)+1}
    R.push(a);
  }
  return atks.filter(a=>R.includes(a));
}
// a new event for "whenever one or more …" (condition ob)
const nextEvent=()=>{G.ev=(G.ev||0)+1};
function declare(p,atks){
  G.step='declareAttackers';G.declaredTurn=G.turns;
  emptyMana();
  const N0=atks.length;atks=atks.filter(a=>darf(byId(a.id),a.def,a.pw)&&wOk(p,a)).map(a=>a.pw!=null?{id:a.id,def:a.def,pw:a.pw}:{id:a.id,def:a.def});if(N0>atks.length&&!p.ai)log(HU,'An attack was not allowed and is cancelled.','q');if(!atks.length)return;if(atks.length===1&&has(byId(atks[0].id),'J')){log(p.i,`${card(byId(atks[0].id)).n} can’t attack alone.`,'q');return}
  {const AE=atxE(),D={},ok=[];let tot=gCost(0),nd=0;for(const a of atks){const sum=addTax(tot,atxOf(byId(a.id),a.def,AE,D,a.pw));if(sum.cmc>tot.cmc&&!planPay(p,sum)){nd++;continue}tot=sum;ok.push(a)}
   if(nd)log(p.i,`${vai(p)?p.name+' cannot':'You cannot'} pay the attack tax for ${nd} creature${nd>1?'s':''}; ${nd>1?'they stay':'it stays'} home.`,'q');atks=ok;if(!atks.length)return;if(tot.cmc){doPay(p,planPay(p,tot));log(p.i,`${vai(p)?p.name+' pays':'You pay'} ${tot.g?`{${tot.g}}`:''}${'{W/P}'.repeat(tot.pips.length)} to attack.`,'q')}}
  {const n=atks.length;atks=attackLimit(p,atks);if(n>atks.length)log(p.i,`Only ${atks.length} creature${atks.length===1?'':'s'} can attack.`,'q');if(!atks.length)return}
  {const n=atks.length,L=new Set(inCompany(atks.map(a=>byId(a.id)),'atw').map(i=>i.id));atks=atks.filter(a=>L.has(a.id));if(n>atks.length)log(p.i,'A creature that can’t attack without others stays home.','q');atks=payAttackCosts(p,atks);if(!atks.length)return}
  for(const a of atks){const i=byId(a.id);if(mustAtk(i))i.hta=G.turns;if(card(i).fx.some(f=>f.op==='noag')){if(i.agz?.[0]!==G.turns)i.agz=[G.turns];i.agz.push('d'+a.def)}const J=G.players[a.def];if(J.jc>=G.turns)i.mp=(i.mp||0)-1}
  delete G.cpass;
  if(!p.ai)countCombat();
  G.cb={p:p.i,atks,bl:{},s:0};p.rd=G.turns;
  if(p.atkd?.t!==G.turns)p.atkd={t:G.turns,L:[]};
  for(const a of atks){const o=byId(a.id);if(a.pw==null&&card(o).fx.some(f=>f.op==='rop'))o.la=a.def}
  for(const a of atks){const o=byId(a.id),k=o.id+':'+(o.objectId??0);if(!p.atkd.L.includes(k))p.atkd.L.push(k);if(isTok(o))p.atkd.tok=1;o.atn={t:G.turns,n:o.atn?.t===G.turns?o.atn.n+1:1}} // every creature declared as an attacker this turn
  for(const a of atks)if(a.pw==null&&a.def!==p.i&&!(p.atkd.foes??=[]).includes(a.def))p.atkd.foes.push(a.def); // opponents attacked this turn, not their planeswalkers
 
  {const T=atks.map(a=>byId(a.id)).filter(i=>!has(i,'V')&&!i.tap);for(const i of T)i.tap=1;tapMany(T,1)}
  for(const a of atks){
    const i=byId(a.id);
    if(!i||!card(i).fx.some(f=>f.tr==='N'&&f.op==='enlist'))continue;
    const L=p.bf.filter(b=>card(b).cr&&!b.tap&&(!b.sick||has(b,'H'))&&!atks.some(x=>x.id===b.id));
    const pick=rulePick(p,['enlist',i.id,L.map(b=>b.id)],card(i).n+' — Enlist',
      ['Decline',...L.map(b=>'Tap '+card(b).n+' ('+pow(b)+'/'+tou(b)+')')],p.ai?L.findIndex(b=>pow(b)>0)+1:0,null,[null,...L.map(cardChoice)]);
    const b=L[pick-1];if(!b)continue;
    b.tap=1;
    G.stack.push(markAbility({id:G.nid++,p:p.i,trig:1,c:{...i},fx:[{tr:'enlisted',op:'enlistBoost',a:[]}],
      it:{helper:b.id,helperObject:b.objectId,helperPower:pow(b)}}));
    btEv(p,b);
  }
  const d=[...new Set(atks.map(a=>a.def))],dt=[...new Set(atks.map(atkT))];
  log(p.i,`${vai(p)?p.name+' attacks':'You attack'} ${dt.join(' and ')}: ${group(atks.map(a=>card(byId(a.id)).n))}.`,d.includes(HU)?'bad':'');
  for(const d of new Set(atks.map(a=>a.def)))for(const s of all())if(s.atp===d){
    // Enchanted player is attacked: ka for you, kaO for an attacking opponent of yours, kaP for the attacking player, kaC for each attacking creature.
    const own=G.players[s.c],on=atks.filter(a=>a.def===d&&a.pw==null);
    if(!on.length)continue;
    queue(own,s,fl(s,'ka'),{xc:d});
    if(s.c!==p.i)queue(p,s,fl(s,'kaO'),{xc:d});
    queue(p,s,fl(s,'kaP'),{xc:d});
    for(const a of on){const i=byId(a.id);if(i)queue(own,s,fl(s,'kaC').filter(f=>fit(i,f.flt,own)),{subj:info(i)})} // X is the creature's controller
  }
  nextEvent();
  const declared=[...atks]; // without the creatures that enter attacking below
  for(const a of[...atks]){const i=byId(a.id);if(!i)continue;i.atk=G.turns;const u=info(i);queue(p,i,trigs(i,'k').filter(f=>f.flt==null||fit(i,f.flt,p)),{def:a.def,subj:u});
    for(const s of withEm(p))queue(p,s,fl(s,'k').length&&s.id===i.id?[]:fl(s,'k').filter(f=>f.flt!=null&&fit(i,f.flt,p)),{subj:u,def:a.def});
    for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xk'),{subj:u,xc:p.i,def:a.def});
    if(has(i,'&'))for(let my=card(i).fx.some(f=>f.op==='my2')?2:1;my-->0;)for(const q of foes(p))if(q.i!==a.def&&G.cb){const n={id:G.nid++,k:i.k,o:p.i,c:p.i,tk:1,tap:1,my:1};if(i.t!=null)n.t=i.t;p.bf.push(n);G.cb.atks.push({id:n.id,def:q.i})}}
  {const nk=f=>f.flt==null?atks.length:atks.filter(a=>{const x=byId(a.id);return!!x&&fit(x,f.flt,p)}).length;for(const i of[...withCmd(p),...p.gy.filter(z=>card(z).gR)]){const F=(p.gy.includes(i)?fl(i,'k2').filter(f=>f.op==='bre'||fromGY(f)):trigs(i,'k2')).filter(f=>nk(f)>0);if(F.length)queue(p,i,F,{def:atks[0].def,amt:nk(F[0])})}} // k2=filter: one or more matching creatures attack; amt: how many
  whoAttacksWhom(p,declared);
  for(const q of alive())for(const s of withEm(q))queue(q,s,fl(s,'kA'),{xc:p.i,def:atks[0].def,amt:atks.length});
  G.tasks.unshift({t:'stp',k:4,p:p.i,beforeBlocks:true,cs:1},{t:'atkwin'},{t:'block'},{t:'nj'},{t:'dmg'});
}
// Triggers that ask who is attacked. xc is always the attacking player, def the attacked one, amt how many creatures matched.
//   kE=F  any matching creature attacks                  kp=F   you attack a player with one or more F (once for each player)
//   kY=F  a matching creature attacks you                kpY=F  you are attacked by one or more F (once)
//   kO=F  a matching creature attacks one of your opponents   kpO=F  the same for one or more F, once for each opponent
//   kqO=F one or more of your opponents are attacked (once for all of them)
// w at the end (kYw, kOw, kpYw, kpOw): planeswalkers that player controls count as well.
//   kpW   an opponent attacks one or more planeswalkers you control; kW: the same, once for each planeswalker
const ATTACK_TRIGGER=/^k(?:E|p|W|pW|[pq]?[YO]w?)$/;
function whoAttacksWhom(p,declared){
  const walker=a=>{const w=a.pw!=null&&byId(a.pw);return!!w&&card(w).loy!=null};
  for(const q of alive())for(const s of[...withEm(q)]){
    const own=(s.ring||s.gx?[...card(s).fx,...(s.gx||[]).map(pfx)]:card(s).fx).filter(f=>ATTACK_TRIGGER.test(f.tr));
    const kinds={}; // the effects of one ability stay together
    for(const f of own)(kinds[f.tr+'='+(f.flt||'')]??=[]).push(f);
    for(const F of Object.values(kinds)){
      const f=F[0];
      const wide=f.tr.endsWith('w'),kind=f.tr.replace(/w$/,'');
      if(kind==='kp'&&q!==p)continue;
      const L=declared.filter(a=>{
        const i=byId(a.id);
        if(!i||!fit(i,f.flt,q))return false;
        if(kind==='kE')return true;
        if(kind.endsWith('W'))return a.def===q.i&&walker(a);
        if(a.pw!=null&&!(wide&&walker(a)))return false;
        return kind.endsWith('Y')?a.def===q.i:a.def!==q.i;
      });
      if(!L.length)continue;
      if(/^k[EYO]$/.test(kind))for(const a of L)queue(q,s,F,{subj:info(byId(a.id)),xc:p.i,def:a.def});
      else if(kind==='kW')for(const w of new Set(L.map(a=>a.pw)))queue(q,s,F,{xc:p.i,def:q.i,amt:L.filter(a=>a.pw===w).length});
      else if(kind==='kqO'||kind==='kpY'||kind==='kpW')queue(q,s,F,{xc:p.i,def:L[0].def,amt:L.length});
      else for(const d of new Set(L.map(a=>a.def)))queue(q,s,F,{xc:kind==='kp'?d:p.i,def:d,amt:L.filter(a=>a.def===d).length});
    }
  }
}
// Combat damage to a player, seen from the other side of the table. xc is the creature's controller, def the damaged player.
//   HO=F a matching creature (anyone's) damages one of your opponents; hY=F damages you; hpY=F one or more of them damage you
//   (once for each of the two damage steps and attacking player)
function combatHit(watch,s,t,n,pass){
  for(const[q,z]of watch){
    const X={subj:info(s),xc:s.c,def:t.i,amt:n};
    if(t!==q)queue(q,z,fl(z,'HO').filter(f=>fit(s,f.flt,q)),X);
    else{
      queue(q,z,fl(z,'hY').filter(f=>fit(s,f.flt,q)),X);
      queue(q,z,fl(z,'pds').filter(f=>fit(s,f.flt,q)),X);
      const L=fl(z,'hpY').filter(f=>fit(s,f.flt,q)),k='hpY'+z.id+':'+s.c+':'+pass;
      if(L.length&&!(G.once??={})[k]){G.once[k]=1;queue(q,z,L,X)}
    }
  }
}
const group=L=>{const m={};for(const n of L)m[n]=(m[n]||0)+1;return Object.entries(m).map(([n,q])=>q>1?`${q}× ${n}`:n).join(', ')};
// "all creatures able to block it do so" (kw Y) and "must be blocked if able" (kw k): applied to the declared blocks of every defender
// N:blm,N: no more than N creatures can block each combat (all defending players together, in turn order)
const blockMax=()=>Math.min(Infinity,...all().flatMap(s=>card(s).blm?card(s).fx.filter(f=>f.tr==='N'&&f.op==='blm').map(f=>+f.a[0]):[]));
function blockersLeft(){
  const n=blockMax();
  return n===Infinity?n:n-new Set(Object.values(G.cb.bl).flat()).size;
}
function capBlocks(){
  const max=blockMax();
  if(max===Infinity)return;
  const bl=G.cb.bl,n=G.players.length,turn=i=>(i.c-G.cb.p+n)%n;
  const L=[...new Set(Object.values(bl).flat())].map(byId).filter(Boolean).sort((a,b)=>turn(a)-turn(b)),out=new Set(L.slice(max).map(i=>i.id));
  if(!out.size)return;
  for(const k in bl)bl[k]=bl[k].filter(id=>!out.has(id));
  for(const k in bl){const A=byId(+k),need=A?minBlk(A):1;if(bl[k].length&&bl[k].length<need)bl[k]=[]}
  log(G.cb.p,`Only ${max} creature${max===1?'':'s'} can block each combat.`,'q');
}
function blReq(){if(!G.cb)return;capBlocks();blReq1();capBlocks()}
function blReq1(){const bl=G.cb.bl,on=b=>Object.keys(bl).find(k=>bl[k].includes(b.id)),off=b=>{const k=on(b);if(k!=null)bl[k]=bl[k].filter(x=>x!==b.id)};
  for(let pass=0;pass<2;pass++){for(const a of G.cb.atks){const A=byId(a.id),d=G.players[a.def];if(!A||!d||d.dead||!(has(A,'Y')||has(A,'k')))continue;const able=d.bf.filter(b=>card(b).cr&&!b.tap&&!has(b,'j')&&canBlock(b,A));
    if(has(A,'Y')){for(const b of able){const k=on(b);if(k!=null&&(+k===A.id||(byId(+k)&&has(byId(+k),'Y'))))continue;off(b);(bl[A.id]??=[]).push(b.id);log(d.i,`${card(b).n} has to block ${card(A).n}.`,'q')}}
    else if(!(bl[A.id]||[]).length&&able.length){const b=able.find(b=>on(b)==null)||[...able].sort((x,y)=>val(x)-val(y))[0];off(b);(bl[A.id]??=[]).push(b.id);log(d.i,`${card(b).n} has to block ${card(A).n}.`,'q')}}
   for(const k in bl){const A=byId(+k);if(!A||!bl[k].length)continue;const need=minBlk(A);if(bl[k].length<need){if(need>2)log(A.c,`${card(A).n} can only be blocked by ${need===3?'three':need} or more creatures.`,'q');bl[k]=[]}}} // menace: one blocker alone is not allowed
  dutyBlocks(bl,on);
  for(const a of G.cb.atks){const A=byId(a.id),d=G.players[a.def];if(!A||!d)continue;for(const b of d.bf)if(b.mbk?.t===G.turns&&b.mbk.id===A.id&&card(b).cr&&!b.tap&&canBlock(b,A)&&on(b)!=a.id){off(b);(bl[A.id]??=[]).push(b.id);log(d.i,`${card(b).n} has to block ${card(A).n}.`,'q')}} // "target creature blocks ~ this turn if able"
  for(const d of new Set(G.cb.atks.map(a=>a.def))){const L=Object.values(bl).flat().map(byId).filter(b=>b&&b.c===d);if(L.length===1&&has(L[0],'N')){off(L[0]);log(d,`${card(L[0]).n} can’t block alone.`,'q')}const C=new Set(L),K=new Set(inCompany(L,'blw'));for(const b of C)if(!K.has(b)){off(b);log(d,`${card(b).n} can’t block without the others.`,'q')}}} // "can't block alone" (kw N)
// switching power and toughness: the computer aims it at an opposing creature that dies from it (power 0), or at its own creature that hits harder
const swpT=p=>foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&powR(i)<=0&&touR(i)>0).sort((x,y)=>val(y)-val(x))[0]||null;
const a0swp=(p,f)=>f.a[0]==='T'&&swpT(p)?4:0;
// Smart skips only the declaration UI. The blockers step and priority still run.
function hasBlockChoice(d){
  if(blockersLeft()<1)return false;
  return G.cb.atks.some(({id,def})=>{
    if(def!==d.i)return false;
    const a=byId(id);
    if(!a)return false;
    let need=minBlk(a);
    if(need>1&&has(a,'O'))return false;
    for(const b of d.bf)if(canBlock(b,a)&&!--need)return true;
    return false;
  });
}
function aiBlock(d){if(smart(d))return kiBlock(d);return pure(()=>aiBlock0(d))}
function aiBlock0(d){
  const A=G.cb.atks.filter(a=>a.def===d.i).map(a=>byId(a.id)).filter(Boolean).sort((a,b)=>combatPower(b)-combatPower(a));
  let free=d.bf.filter(i=>card(i).cr&&!i.tap),inc=A.reduce((s,a)=>s+combatPower(a),0);
  const use=(a,b)=>{(G.cb.bl[a.id]??=[]).push(b.id);free=free.filter(x=>x!==b)};
  for(const a of A){
    const L=free.filter(b=>canBlock(b,a));if(!L.length)continue;if(minBlk(a)>1){const k=minBlk(a);if(L.length>=k&&inc>=d.life){for(const b of L.slice(0,k))use(a,b);inc-=combatPower(a)}continue}
    const kl=b=>(combatPower(b)>=tou(a)-(a.dmg||0)||has(b,'D'))&&!has(a,'I'),sv=b=>has(b,'I')||(combatPower(a)<tou(b)&&!has(a,'D'));
    let b=L.filter(b=>kl(b)&&sv(b)).sort((x,y)=>val(x)-val(y))[0]||L.filter(sv).sort((x,y)=>val(x)-val(y))[0]||L.filter(b=>kl(b)&&val(b)<=val(a)*1.1).sort((x,y)=>val(x)-val(y))[0];
    if(!b&&inc>=d.life-(d.life>15?0:4))b=L.sort((x,y)=>val(x)-val(y))[0];
    if(b){use(a,b);inc-=combatPower(a)}
  }
}
const main2=p=>{if(!p||p.dead||G.m2===G.turns)return;G.step='postcombatMain';emptyMana();G.m2=G.turns;delayed(p,'m');evp('M',p)}; // second main phase
// attack and block taxes: N:atx,amount[,attacker filter][,scope] on the defender's permanents. Without a scope only attacks on the
// player cost something (Ghostly Prison, Propaganda), w: on the player or their planeswalkers (Sphere of Safety), W: only on their
// planeswalkers. The amount is generic mana, or wp for {W/P}. Auras like Brainwash and Cowed by Wisdom (N:atxe,amount[,b]) count
// for the creature they enchant, the amount from the Aura's controller.
const gCost=n=>({g:n,pips:[],x:0,cmc:n});
const atxE=b=>alive().flatMap(q=>stat(q,'atxe').filter(({f})=>!b||f.a[1]==='b').map(x=>({...x,q})));
const addTax=(x,y)=>({g:x.g+y.g,pips:[...x.pips,...y.pips],x:0,cmc:x.cmc+y.cmc});
function atxOf(i,d,AE,D={},pw){
  let cost=gCost(0);
  if(!i)return cost;
  // N:blx,AMOUNT[,FILTER[,SIDE]]: creatures can't block unless their controller pays; @ in front: counted for the blocker
  if(d==null)for(const s of all())if(card(s).fx.some(f=>f.op==='blx'))for(const f of ruleOf(s,'blx'))if((!f.a[1]||fit(i,f.a[1],G.players[s.c]))&&(!f.a[2]||(f.a[2]==='Y')===(i.c===s.c)))cost=addTax(cost,gCost(num(f.a[0].replace('@',''),G.players[s.c],f.a[0][0]==='@'?i:s)||0));
  const P=G.players[d],target=pw==null?null:byId(pw);
  if(P&&!(target&&card(target).bat))for(const{s,f}of D[d]??=stat(P,'atx')){
    if(target?!f.a[2]:f.a[2]==='W')continue;
    if(f.a[1]&&!fit(i,f.a[1],P))continue;
    cost=addTax(cost,f.a[0]==='wp'?{g:0,pips:['WP'],cmc:1}:gCost(num(f.a[0].replace('@',''),P,f.a[0][0]==='@'?i:s)||0));
  }
  for(const{s,f,q}of AE)if((f.a[2]==='S'?s.id:s.at)===i.id)cost=addTax(cost,gCost(num(f.a[0],q,s)||0));
  return cost;
}
function blTax(){if(!G.cb||G.cb.btx)return;G.cb.btx=1;const AE=atxE(1);if(!AE.length&&!all().some(s=>card(s).fx.some(f=>f.op==='blx')))return;const paid=new Set(),no=new Set();
  for(const k in G.cb.bl)for(const b of G.cb.bl[k]){if(paid.has(b)||no.has(b))continue;const i=byId(b),t=atxOf(i,null,AE).cmc;if(!t){paid.add(b);continue}const P=G.players[i.c],pl=planPay(P,gCost(t));if(pl){doPay(P,pl);paid.add(b);log(P.i,`${vai(P)?P.name+' pays':'You pay'} {${t}} so ${card(i).n} can block.`,'q')}else{no.add(b);log(P.i,`${card(i).n} cannot block: ${vai(P)?P.name+' cannot':'you cannot'} pay {${t}}.`,'q')}}
  if(no.size)for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(b=>!no.has(b))}
// ninjutsu: after blockers, return an unblocked attacker you control to hand and put a Ninja from your hand onto the battlefield tapped and attacking
// N:nj,COST,FILTER,z: commander ninjutsu works from the command zone too and costs no commander tax, because nothing is cast
const njF=h=>h.k===HIDK?null:card(h).fx.find(f=>f.op==='nj'&&f.tr==='N');
const njZone=p=>[...p.hand,...p.cmd.filter(h=>njF(h)?.a[2]==='z')];
// CR 509.1h: a blocked attacker stays blocked, even when all its blockers have left combat. a: entry in G.cb.atks;
// a.bk is set once the blocks are final. Before that the declared blocks count.
const isBlocked=(cb,a)=>!!(a.bk||cb.bl[a.id]?.length);
const fixBlocks=cb=>{for(const a of cb.atks)if(cb.bl[a.id]?.length)a.bk=1};
function njOpts(p){if(!G.cb||G.cb.p!==p.i)return[];const U=G.cb.atks.filter(a=>!isBlocked(G.cb,a)&&byId(a.id)?.c===p.i);if(!U.length)return[];const R=[];for(const h of njZone(p)){const f=njF(h);if(!f||nameBanned(h)||!planPay(p,parseCost(f.a[0])))continue;for(const a of U)if(!f.a[1]||fit(byId(a.id),f.a[1],p))R.push({n:h.id,a:a.id})}return R}
function ninja(p,o){const h=njZone(p).find(x=>x.id===o.n),A=G.cb?.atks.find(x=>x.id===o.a),i=A&&byId(o.a);if(!h||!i||isBlocked(G.cb,A))return;const f=njF(h),pl=f&&(!f.a[1]||fit(i,f.a[1],p))&&planPay(p,parseCost(f.a[0]));if(!pl)return;doPay(p,pl);abilityUsed(p,h,null,{});const d=A.def,pw=A.pw,fz=where(h.id)?.z;
  log(p.i,`${vai(p)?p.name+' returns':'You return'} ${card(i).n} to ${vai(p)?'their':'your'} hand: ${f.a[1]?'':'ninjutsu, '}${card(h).n} enters tapped and attacking.`,'q');move(i,'hand');const r=move(h,'bf',{c:p.i,tap:1});if(!r)return;G.cb.atks.push(pw!=null?{id:r.id,def:d,pw}:{id:r.id,def:d});etb(r,{fz})}
function aiNinja(p){for(let k=0;k<3;k++){const O=njOpts(p);let b=null,bs=0;for(const o of O){const s=val(njZone(p).find(x=>x.id===o.n))-val(byId(o.a));if(s>bs){bs=s;b=o}}if(!b)return;ninja(p,b)}}
function unbl(){ // "attacks and isn't blocked" triggers; returns how many were queued
  blTax();
  const cb=G.cb,p=G.players[cb.p];let n=0;for(const x of cb.atks){if(isBlocked(cb,x))continue;const a=byId(x.id),F=a?fl(a,'ubk'):[];if(!F.length)continue;n+=F.length;queue(p,a,F,{subj:info(a),def:x.def,xc:p.i})}return n}
// xbx[=FILTER]: the attached creature blocks or becomes blocked by a creature, xbb: only the latter. The event is about that other creature.
const metInCombat=(s,tr,z)=>queue(G.players[s.c],s,fl(s,tr).filter(f=>!f.flt||fit(z,f.flt,G.players[s.c])),{subj:info(z),xc:z.c});
function blocked(){ // triggers on blocking
  blTax();fixBlocks(G.cb);
  const cb=G.cb,p=G.players[cb.p];for(const k in cb.bl){const a=byId(+k),B=cb.bl[k].map(byId).filter(Boolean);if(!a||!B.length)continue;const d=cb.atks.find(x=>x.id===a.id)?.def,it={subj:info(a),def:d,xc:p.i};
    if(a.ring&&p.ring>=3)for(const b of B)
      G.stack.push(markAbility({id:G.nid++,trig:1,p:p.i,c:{...a},fx:[{tr:'bb',op:'ringDelay',a:[]}],it:{blocker:b.id,object:b.objectId}}));
    queue(p,a,fl(a,'bl').filter(f=>f.flt==null),it);for(const s of withEm(p))queue(p,s,fl(s,'bl').filter(f=>f.flt!=null&&fit(a,f.flt,p)),it);
    for(const s of atts(a))queue(G.players[s.c],s,fl(s,'xbl'),it); // the attached creature becomes blocked
    if(has(a,'h'))for(const b of B)if(!has(b,'h')){b.mp=(b.mp||0)-1;b.mq=(b.mq||0)-1;log(p.i,`Flanking: ${card(b).n} gets -1/-1.`,'q')}
    for(const b of B)queue(p,a,fl(a,'bb').filter(f=>!f.flt||fit(b,f.flt,p)),{subj:info(b),def:d,xc:b.c});
    for(const b of B){queue(G.players[b.c],b,fl(b,'bk').filter(f=>!f.flt||fit(a,f.flt,G.players[b.c])),{subj:info(a),xc:b.c});for(const s of atts(b)){queue(G.players[s.c],s,fl(s,'xb'),{subj:info(b),xc:b.c});metInCombat(s,'xbx',a)}for(const s of atts(a)){metInCombat(s,'xbx',b);metInCombat(s,'xbb',b)}}}
  // bkA=FILTER: every blocking creature once, whoever controls it and however many attackers it blocks
  const B=[...new Set(Object.values(cb.bl).flat())].map(byId).filter(Boolean);
  if(B.length)for(const q of alive())for(const s of withEm(q))if((card(s).aB||s.gx)&&onDuty(s))for(const b of B)queue(q,s,fl(s,'bkA').filter(f=>fit(b,f.flt,q)),{subj:info(b),xc:b.c})}
// combat rows: per attacker, what goes to blockers (b.z), what it takes (x), what reaches the player (p) and how much of that is trample (t)
const kRows=cb=>cb.atks.map(a=>{const i=byId(a.id),L=cb.bl[a.id]||[];const w=a.pw!=null?byId(a.pw):null;return i&&{id:a.id,n:card(i).n,k:pow(i)+'/'+tou(i),d:a.def,...(a.pw!=null?{w:a.pw,wn:w?card(w).n:'—'}:{}),p:0,t:0,x:0,g:isBlocked(cb,a)?1:0,b:L.map(byId).filter(Boolean).map(b=>({id:b.id,n:card(b).n,z:0}))}}).filter(Boolean);
// The summary of a combat covers both damage steps (CR 510.4): the regular step goes on with the rows of the first-strike step.
function ksRows(cb,first){
  const now=kRows(cb),before=!first&&cb.ks;
  if(!before)return cb.ks=now;
  const hit=r=>r.p||r.b.some(b=>b.z);
  return cb.ks=[...before.map(o=>{
    const r=now.find(r=>r.id===o.id);
    return r?{...o,k:hit(o)?o.k:r.k,b:[...o.b,...r.b.filter(b=>!o.b.some(x=>x.id===b.id))]}:o;
  }),...now.filter(r=>!before.some(o=>o.id===r.id))];
}
// preview: computes combat damage with the current blocks without changing anything
function kampfV(){const cb=G.cb;if(!cb)return[];return pure(()=>{
  const bl={};for(const k in cb.bl){const i=byId(+k),L=cb.bl[k];bl[k]=i&&L.length<minBlk(i)?[]:i&&L.length>1&&has(i,'O')?L.slice(0,1):L}
  const R=kRows({atks:cb.atks,bl}),dm={},tot=new Set(),weh=(s,t,n)=>{dm[t.id]=(dm[t.id]||0)+n;if((dm[t.id]+(t.dmg||0)>=tou(t)||has(s,'D'))&&!has(t,'I'))tot.add(t.id)};
  for(const pass of[1,2]){const act=i=>i.noCombat!==G.turns&&(pass===1?has(i,'1')||has(i,'2'):!has(i,'1')||has(i,'2')),H=[];
    for(const r of R){if(tot.has(r.id))continue;const i=byId(r.id),q=G.players[r.d],P=G.players[i.c],B=r.b.filter(b=>!tot.has(b.id)),W=r.w!=null?byId(r.w):null,hw=n=>r.w==null?schad(P,i,q,null,n,1,true):W?schad(P,i,G.players[W.c],W,n,1,true):0;
      if(act(i)){let n=combatPower(i);if(!r.g)r.p+=hw(n);else{for(const b of B){const c=byId(b.id),need=has(i,'D')?1:Math.max(0,tou(c)-(c.dmg||0)-(dm[c.id]||0)),k=b===B.at(-1)&&!has(i,'T')?n:Math.min(n,need),z=schad(P,i,G.players[c.c],c,k,1,true);b.z+=z;if(z>0)H.push([i,c,z]);n-=k}
        if(has(i,'T')&&n>0){const z=hw(n);r.p+=z;r.t+=z}}}
      for(const b of B){const c=byId(b.id);if(act(c)){const z=schad(G.players[c.c],c,P,i,combatPower(c),1,true);r.x+=z;if(z>0)H.push([c,i,z])}}}
    for(const x of H)weh(...x)}
  for(const r of R){if(tot.has(r.id))r.tot=1;for(const b of r.b)if(tot.has(b.id))b.tot=1}return R})}
const kSum=(L,f)=>{const m=new Map();for(const b of L)m.set(b.n,(m.get(b.n)||0)+b[f]);return[...m].filter(x=>x[1])};
// combat damage to an attacked planeswalker or battle: loyalty or defense counters go, a creature (an animated planeswalker) is also damaged
function dmgW(t,n,s,late){const c=card(t),place=c.loy!=null||!!c.bat;if(place&&n>0&&!placeHit(t,n,late,s))return;if(!c.cr&&(c.loy!=null||c.bat)&&n>0)wounded(t,{subj:info(t),amt:n});if(c.loy!=null){t.loy-=n;/* hw=FILTER: a creature of yours deals combat damage to a planeswalker */const P=G.players[s.c],X={subj:info(t),xc:t.c,amt:n};for(const z of withEm(P))queue(P,z,fl(z,'hw').filter(f=>fit(s,f.flt,P)),X)}if(c.bat)take(t,'defense',n);if(c.loy!=null||c.bat)hitPlace(t,n,s,c);if(c.cr&&(place?n>0:hurtCr(t,n,late,s))&&has(s,'D')&&!has(t,'I'))t.dmg=999}
// "… deals combat damage to a player or planeswalker" (hW, xhW; watchers of your creatures: hwp=) and "… or battle" (hB, xhB, hwb=)
function hitPlace(t,n,s,c){
  const P=G.players[s.c],k=c.loy!=null?'W':'B',def=G.cb?.atks.find(a=>a.id===s.id)?.def??t.c,X={subj:info(s),xc:def,def,amt:n};
  queue(P,s,fl(s,'h'+k),X);
  for(const z of atts(s))queue(G.players[z.c],z,fl(z,'xh'+k),X);
  for(const z of withEm(P))queue(P,z,fl(z,k==='B'?'hwb':'hwp').filter(f=>fit(s,f.flt,P)),X);
}
function assignUnblocked(p,i,pass,target){
  const grants=s=>s&&s.c===p.i&&card(s).fx.some(f=>f.tr==='N'&&f.op==='asUnblocked'&&(s===i||f.a[0]==='team'));
  if(!target||!G.cb.atks.some(a=>grants(byId(a.id)))&&!atts(i).some(z=>card(z).fx.some(f=>f.op==='asUnblocked'&&f.a[0]==='X')))return false; // X: on an Aura, the enchanted creature
  const name=target.life!=null?target.name:card(target).n;
  const yes=rulePick(p,['asUnblocked',i.id,pass],card(i).n+' — Combat damage',
    ['Assign normally','Assign to '+name],p.ai?1:0);
  if(yes)log(p.i,card(i).n+' assigns damage to '+name+' as though unblocked.');
  return yes;
}
function combatDmg(ps=[1,2],deferEnd=false){ // ps: the damage steps to run now (first strike [1], regular [2])
  const cb=G.cb;if(!cb)return;
  G.step=ps[0]===1?'firstStrikeDamage':'combatDamage';
  const fog=G.fog&&![...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].some(id=>{const i=byId(id);return i&&unpreventable(G.players[i.c],i,1)});
  if(fog){if(ps.includes(2)){log(cb.p,'Combat damage is prevented.');if(G.fog===2)G.fog=0}}
  else{
  for(const d of new Set(cb.atks.map(a=>a.def)))if(d!==cb.p&&cb.atks.some(a=>a.def===d&&a.pw==null&&byId(a.id)&&!isBlocked(cb,a)))for(const s of[...G.players[d].bf])if(card(s).fx.some(f=>f.op==='jwl')){const q=G.players[cb.p];gainControl(s,q.i);s.tap=0;log(q.i,`${nm(q)==='you'?'You take':q.name+' takes'} ${card(s).n} and draws three cards.`.replace('take Coveted Jewel and draws','take Coveted Jewel and draw'),d?'':'bad');draw(q,3)}
  const p=G.players[cb.p],blocked=new Set(cb.atks.filter(a=>isBlocked(cb,a)).map(a=>a.id));
  const sum={},again=!ps.includes(1)&&!!cb.ks,KS=G.sim?null:ksRows(cb,!again),here=new Set([...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].filter(id=>byId(id))),trp={},sumW={};let dop=again?1:0;
  const rec=(s,t,n,iP,tr)=>{if(!KS)return;const r=KS.find(r=>r.id===s.id);if(r){if(iP){r.p+=n;if(tr){r.t+=n;r.t1=(r.t1||0)+n;trp[t.i]=(trp[t.i]||0)+n}}else{const b=r.b.find(b=>b.id===t.id);if(b){b.z+=n;b.z1=(b.z1||0)+n}}r.j=1}else{const q=!iP&&KS.find(r=>r.id===t.id);if(q){q.x+=n;q.x1=(q.x1||0)+n;q.j=1}}};
  const zeile=pass=>{if(!KS)return;const Z={};for(const r of KS){if(r.g&&(r.j||pass===2&&!r.gz)){r.gz=1;const t=kSum(r.b,'z1').map(([n,z],k)=>`${z}${k?'':' damage'} to ${n}`);if(r.t1)t.push(`${r.t1} tramples through to ${r.wn??nm(G.players[r.d])}`);const s=`${r.n} blocked${r.b.length?' by '+group(r.b.map(b=>b.n)):''}: ${[...t,...(r.x1?[`takes ${r.x1}${t.length?'':' damage'}`]:[])].join(', ')||'no damage'}.`;Z[s]=(Z[s]||0)+1}r.j=r.t1=r.x1=0;for(const b of r.b)b.z1=0}
    for(const s in Z){log(cb.p,(dop||pass===1?(pass===1?'First strike: ':'Then: '):'')+(Z[s]>1?Z[s]+'× ':'')+s,'');G.log.at(-1).ks=1}if(pass===1)dop=1};
  const MB=new Map();{const C={};for(const k in cb.bl)for(const b of cb.bl[k])(C[b]??=[]).push(+k);for(const b in C)if(C[b].length>1)MB.set(+b,C[b])}
  for(const pass of ps){
    nextEvent();
    G.step=pass===1?'firstStrikeDamage':'combatDamage';
    const act=i=>i.noCombat!==G.turns&&(pass===1?has(i,'1')||has(i,'2'):!has(i,'1')||has(i,'2'));
    if(pass===1&&![...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].some(id=>{const i=byId(id);return i&&act(i)}))continue;
    const hit=[];
    for(const a of cb.atks){const i=byId(a.id);if(!i)continue;const d=G.players[a.def],W=a.pw!=null?byId(a.pw):null,to=(n,tr)=>{if(a.pw==null)hit.push([i,d,n,tr]);else if(W)hit.push([i,W,n,tr,1])}; // a removed planeswalker or battle takes no damage
      const B=(cb.bl[a.id]||[]).map(byId).filter(Boolean);
      if(act(i)){let n=combatPower(i);
        if(!blocked.has(a.id)||n>0&&assignUnblocked(p,i,pass,a.pw==null?d:W)){to(n)}
        else{for(const b of B){const need=has(i,'D')?1:Math.max(0,tou(b)-(b.dmg||0)),k=b===B.at(-1)&&!has(i,'T')?n:Math.min(n,need);hit.push([i,b,k]);n-=k}if(has(i,'T')&&n>0)to(n,1)}}
      for(const b of B)if(act(b)&&!MB.has(b.id))hit.push([b,i,combatPower(b)]);
    }
    for(const [bid,L] of MB){const b=byId(bid);if(!b||!act(b))continue;let n=combatPower(b);const A=L.map(byId).filter(Boolean);for(const a of A){const k=a===A.at(-1)?n:Math.min(n,has(b,'D')?1:Math.max(0,tou(a)-(a.dmg||0)));if(k>0)hit.push([b,a,k]);n-=k}}
    const watch=alive().flatMap(q=>[...withEm(q)].filter(z=>z.gx||card(z).aO||grantedTriggers(z).length).map(z=>[q,z]));
    RDHIT=hit;
    const late=[],dealt=new Map(),count=(s,n)=>dealt.set(s,(dealt.get(s)||0)+n);for(const [s,t,n0,tr,wq,done] of hit){RDU=done||[];const iP=t.life!==undefined&&!!t.lib,n=schad(G.players[s.c],s,iP?t:G.players[t.c],iP?null:t,n0,1);if(n<=0)continue;
      if(wq){if(!byId(t.id))continue;const r=KS?.find(r=>r.id===s.id);if(r){r.p+=n;if(tr){r.t+=n;r.t1=(r.t1||0)+n}r.j=1}const k=sumW[t.id]??={n:card(t).n,d:0,t:0,c:t.c};k.d+=n;if(tr)k.t+=n;if(has(s,'L'))gain(G.players[s.c],n);if(!card(t).cr)count(s,n);dmgW(t,n,s,late);continue}if(iP&&t.palm){t.palm=0;log(t.i,`Deflecting Palm prevents ${n} damage from ${card(s).n}.`,'good');dmgP(G.players[s.c],n,t,{k:'Deflecting Palm',id:-1,c:t.i,o:t.i},'Deflecting Palm');continue}
      if(iP && preventPlayerHit(t,n,'combat damage'))continue;
      rec(s,t,n,iP,tr);if(!iP&&byId(s.id)&&fl(s,'hcr').length)queue(G.players[s.c],s,fl(s,'hcr'),{subj:info(t),xc:t.c,amt:n});
      if(has(s,'L'))gain(G.players[s.c],n);if(iP)count(s,n);
      if(t.life!==undefined&&t.lib){t.cdt=G.turns;sum[t.i]=(sum[t.i]||0)+n;if(s.cmd){t.cd[s.id]=(t.cd[s.id]||0)+n}
        {const tx=toxic(s);if(has(s,'n'))putP(t,'poison',n+tx,s.c);else{hurt(t,n,'combat damage',1,true,s.c);if(tx&&!t.dead)putP(t,'poison',tx,s.c)}}const P=G.players[s.c];if(card(s).t.includes('Pirate')){if(t.pdn?.t!==G.turns)t.pdn={t:G.turns,L:[]};if(!t.pdn.L.includes(s.id))t.pdn.L.push(s.id)}if(!G.sim){const k=t.i+'-'+P.i;(G.grud??={})[k]=Math.min(6,(G.grud[k]||0)+n*.15)}if(n>=5)evp('d5',P);if(card(s).t.includes('Human')&&stat(t,'mik').length&&byId(s.id))strike(s,'d',t,s,'Mikaeus, the Unhallowed');if(G.mon===t.i){G.mon=P.i;log(P.i,vai(P)?`${P.name} becomes the monarch.`:'You become the monarch.')}if(card(s).t.includes('Zombie'))P.zh=1;
        if(G.over)break;const X={subj:info(s),xc:t.i,def:t.i,amt:n};queue(P,s,trigs(s,'h'),X);noteHit(s,t);for(const z of all())if(z.atp===t.i)queue(G.players[z.c],z,fl(z,'hpE').filter(f=>fit(s,f.flt,G.players[z.c])),X);for(const z of atts(s))queue(G.players[z.c],z,fl(z,'xh'),X);if(watch.length)combatHit(watch,s,t,n,pass);dmgEv(P,s,t,n,pass);const HG=P.gy.filter(z=>card(z).gR&&card(z).aH),HB=[...withEm(P).filter(z=>z.gx||z.ring||card(z).aH||grantedTriggers(z).length),...HG],hf=(z,tr)=>HG.includes(z)?fl(z,tr).filter(f=>f.op==='bre'||fromGY(f)):fl(z,tr);for(const z of HB)queue(P,z,hf(z,'Hc').filter(f=>fit(s,f.flt,P)),X);for(const z of HB)for(const f of hf(z,'H')){const key=z.id+':'+t.i;if((G.once??={})[key])continue;if(fit(s,f.flt,P)){G.once[key]=1;queue(P,z,hf(z,'H').filter(g=>fit(s,g.flt,P)),X)}}}
      else if(hurtCr(t,n,late,s)&&has(s,'D')&&!has(t,'I'))t.dmg=999}
    RDHIT=null;if(G.over)break;for(const [,n,s] of late)count(s,n);for(const [s,n] of dealt)dealtBy(s,n,1);for(const t of new Set(late.map(x=>x[0])))enrage(t,late.filter(x=>x[0]===t).reduce((a,x)=>a+x[1],0));zeile(pass);if(G.over)break;sba();
  }
  for(const k in sumW){const w=sumW[k];log(cb.p,`${w.d} combat damage to ${w.n}${w.t?w.d===w.t?', all of it trample':`, including ${w.t} trample`:''}.`,w.c===HU?'bad':'');if(KS)G.log.at(-1).ks=1}
  for(const k in sum){log(cb.p,`${sum[k]} combat damage to ${nm(G.players[k])}${trp[k]?sum[k]===trp[k]?', all of it trample':`, including ${trp[k]} trample`:''}.`,k==='0'?'bad':'');if(KS)G.log.at(-1).ks=1}
  if(KS?.length){const w=id=>here.has(id)&&where(id)?.z!=='bf';for(const r of KS){if(w(r.id))r.tot=1;for(const b of r.b)if(w(b.id))b.tot=1;delete r.j;if(ps.includes(2))delete r.gz}G.ks={t:G.turns,n:G.lc,c:cb.p,R:KS}}
  }
  if(!ps.includes(2))return; // first-strike damage only: combat goes on
  if(deferEnd)return;
  finishCombatStep();
  if(!G.xc)main2(G.players[G.active]);
}
function finishCombatStep(){
  G.step='endCombat';
  for(const d of G.ringDelays||[]){
    if(!G.players[d.seat].dead)G.stack.push(markAbility({id:G.nid++,trig:1,p:d.seat,c:d.src,fx:[{tr:'endCombat',op:'ringSac',a:[]}],it:d}));
  }
  delete G.ringDelays;
  G.once={};for(const i of all())if(i.my)move(i,'ex');for(const i of all())if(i.dec===G.turns){delete i.dec;strike(i,'d',G.players[i.c],null,'End of combat')}for(const i of all())if(i.eoc?.t===G.turns){const k=i.eoc.k;delete i.eoc;const q=G.players[i.c];if(k==='q'){log(q.i,`End of combat: ${card(i).n} is sacrificed.`,'q');sacr(i)}else if(k==='d')strike(i,'d',q,null,'End of combat');else if(k==='x'){log(q.i,`End of combat: ${card(i).n} is exiled.`,'q');move(i,'ex',{force:1})}else if(k==='h'){log(q.i,`End of combat: ${card(i).n} returns to hand.`,'q');move(i,'hand')}else if(k==='r'&&cnt(i,'p1')){take(i,'p1',1);log(q.i,`End of combat: ${card(i).n} loses a +1/+1 counter.`,'q')}}G.cb=null;sba();
}
// Who has to attack or block, who can't, and what it costs (requests 448 to 455)
/* N:atd,COND: ~ can't attack a player unless COND holds for that player ("unless defending player controls an Island").
   N:bld,COND: ~ can't block unless COND holds for the attacking player. N:ubd,COND: ~ can't be blocked as long as COND holds for
   the defending player. COND is read with that player as "you"; more.FILTER: you control more FILTER than that player. */
const rivalHolds=(c,Q,i)=>{
  if(c.startsWith('mk.'))return(marks(Q)[c.slice(3)]||0)>0; // that player has such a counter
  if(!c.startsWith('more.'))return cond(c,Q,i,{});
  const F=c.slice(5),P=G.players[i.c],n=q=>q.bf.filter(x=>fit(x,F,q)).length;
  return n(P)>n(Q);
};
const ruleOf=(i,op)=>card(i).fx.filter(f=>f.tr==='N'&&f.op===op&&(!f.cnd||cond(f.cnd,G.players[i.c],i)));
const mayAttackSeat=(i,d)=>!card(i).cbR||ruleOf(i,'atd').every(f=>(d!=null?[G.players[d]]:foes(G.players[i.c])).some(Q=>Q&&!Q.dead&&rivalHolds(f.a[0],Q,i)));
const seatRulesBlock=(b,a)=>!!card(b).cbR&&ruleOf(b,'bld').some(f=>!rivalHolds(f.a[0],G.players[a.c],b))||!!card(a).cbR&&ruleOf(a,'ubd').some(f=>rivalHolds(f.a[0],G.players[b.c],a));
// how many creatures have to block A together; N:mnb,N: can't be blocked except by N or more creatures
const minBlk=A=>Math.max(has(A,'3')?3:has(A,'M')?2:1,...(card(A).cbR?ruleOf(A,'mnb').map(f=>+f.a[0]||1):[]));
// N:mbg,N,FILTER: creatures you control can block N more creatures each combat; N:mbg,N,E: the attached creature
const moreBlocks=i=>{
  let n=0;
  for(const s of withEm(G.players[i.c]))if(card(s).mbG)for(const {f} of ruleOf(s,'mbg').map(f=>({f})))if(f.a[1]!=='E'&&(!f.a[1]||fit(i,f.a[1],G.players[i.c])))n+=num(f.a[0],G.players[s.c],s)||0;
  for(const s of atts(i))if(card(s).mbG)for(const f of ruleOf(s,'mbg'))if(f.a[1]==='E')n+=num(f.a[0],G.players[s.c],s)||0;
  return n;
};
// "creatures can't attack this turn": also those that enter later
// N:nao,FILTER,SIDE: these creatures can't attack; FILTER may hold an amount (Creature.pw#hn+1)
let NAc=null;
const attackBan=i=>{
  const k=bfKey();
  if(NAc?.g!==G||NAc.k!==k)NAc={g:G,k,L:all().filter(s=>card(s).naG)};
  return NAc.L.some(s=>ruleOf(s,'nao').some(f=>(!f.a[1]||(f.a[1]==='Y')===(i.c===s.c))&&fit(i,dynF(f.a[0],G.players[s.c],s),G.players[s.c])))||turnBan(i);
};
const turnBan=i=>!!G.nar?.some(r=>r.t===G.turns&&(r.q==null||i.c===r.q)&&r.x!==i.id&&(!r.f||fit(i,r.f,G.players[r.c])));

/* Costs to attack that aren't mana. N:atcs,ACT!FILTER!N[,WHO[,SIDE]]: ACT S sacrifice, R return to hand, T tap (not an attacker).
   Without WHO the cost is for ~ itself, otherwise for each attacking creature that fits WHO. Paid by its controller. */
function attackCosts(i){
  const L=[];
  for(const s of all())if(card(s).cbR)for(const f of ruleOf(s,'atcs'))if(f.a[1]?fit(i,f.a[1],G.players[s.c])&&(!f.a[2]||(f.a[2]==='Y')===(i.c===s.c)):s.id===i.id){
    const [act,flt,n]=f.a[0].split('!');
    L.push({act,flt,n:+n||1});
  }
  return L;
}
const costPool=(p,x,i,atks)=>p.bf.filter(b=>b.id!==i.id&&fit(b,x.flt,p)&&(x.act!=='T'||!b.tap&&!atks.some(a=>a.id===b.id)));
// a computer only attacks for such a cost if it can spare the permanents
const attackCostOk=i=>{
  const L=attackCosts(i),p=G.players[i.c];
  return L.every(x=>{const n=costPool(p,x,i,[]).length;return n>=x.n&&(!p.ai||(x.act==='T'?pow(i)>=3:x.act==='R'?pow(i)>=4:n-x.n>=5&&pow(i)>=3))});
};
function payAttackCosts(p,atks){
  const out=[];
  for(const a of atks){
    const i=byId(a.id),L=i?attackCosts(i):[];
    if(!i)continue;
    let ok=true;
    const used=[];
    for(const x of L){
      for(let k=0;k<x.n&&ok;k++){
        const C=costPool(p,x,i,atks).filter(b=>!used.some(u=>u.b===b)).sort((u,v)=>val(u)-val(v));
        if(C.length<x.n-k){ok=false;break}
        const verb=x.act==='S'?'sacrifice':x.act==='R'?'return to hand':'tap';
        const pick=rulePick(p,['attackCost',i.id,used.length],`${card(i).n} can only attack if you ${verb} ${x.n>1?`${x.n} permanents (${k+1} of ${x.n})`:'a permanent'}. Which one?`,[...C.map(b=>card(b).n),'It stays home'],0,null,[...C.map(cardChoice),null]);
        if(!C[pick]){ok=false;break}
        used.push({b:C[pick],act:x.act});
      }
    }
    if(!ok){if(L.length)log(p.i,`${card(i).n} stays home: the cost to attack isn’t paid.`,'q');continue}
    for(const {b,act} of used){
      log(p.i,`${vai(p)?p.name+' ':'You '}${act==='S'?'sacrifice':act==='R'?'return':'tap'}${vai(p)?'s':''} ${card(b).n} so that ${card(i).n} can attack.`,'q');
      if(act==='S')sacr(b);else if(act==='R')move(b,'hand');else tapAll([b]);
    }
    out.push(a);
  }
  return out.filter(a=>byId(a.id));
}
// N:atw,N,FILTER: can't attack unless N other creatures that fit attack, too; N:blw for blocks. '>': with greater power.
const company=(i,f,L)=>L.filter(x=>x.id!==i.id&&(f.a[1]==='>'?pow(x)>pow(i):!f.a[1]||fit(x,f.a[1],G.players[i.c]))).length>=(+f.a[0]||1);
function inCompany(L,op){
  for(let n=-1;n!==L.length;){n=L.length;L=L.filter(i=>!card(i).cbR||ruleOf(i,op).every(f=>company(i,f,L)))}
  return L;
}

/* N:tdm,FILTER,SIDE: these creatures assign combat damage equal to their toughness (request 448). FILTER S this creature,
   E the attached one; SIDE A everybody's, otherwise yours. cbt with t: this turn. */
let TDc=null;
function hitsWithToughness(i){
  if(i.tdm===G.turns)return true;
  const k=bfKey();
  if(TDc?.g!==G||TDc.k!==k)TDc={g:G,k,L:all().filter(s=>card(s).tdG)};
  for(const s of TDc.L)for(const f of ruleOf(s,'tdm')){
    const F=f.a[0];
    if(F==='S'?s.id===i.id:F==='E'?s.at===i.id:(f.a[1]==='A'||i.c===s.c)&&(!F||fit(i,F,G.players[s.c])))return true;
  }
  return false;
}

/* Goad that lasts. i.gdp: [{p,s}] for good, or while p controls the permanent s. N:gds,FILTER,SIDE,o: a static rule. */
let GDSc=null;
const goadRules=()=>{const k=bfKey();if(GDSc?.g!==G||GDSc.k!==k)GDSc={g:G,k,L:all().filter(s=>card(s).gdS)};return GDSc.L};
function lastingGoaders(i){
  const L=(i.gdp||[]).filter(e=>e.s==null||byId(e.s)?.c===e.p).map(e=>e.p);
  for(const s of goadRules())for(const f of ruleOf(s,'gds'))
    if(!(f.a[2]==='o'&&s.id===i.id)&&(f.a[1]==='A'||(f.a[1]==='Y')===(i.c===s.c))&&(!f.a[0]||fit(i,f.a[0].startsWith('<')?'Creature':f.a[0],G.players[s.c]))&&(f.a[0]?.[0]!=='<'||pow(i)<pow(s)))L.push(s.c);
  return L;
}
function goadFor(i,p,src,how){
  if(how==='P')(i.gdp??=[]).push({p});
  else if(how==='s')(i.gdp??=[]).push({p,s:src.id});
  else goad(i,p);
}

/* The creatures p has to attack with. Nobody has to pay for an attack (CR 508.1d). A: the attack as chosen so far.
   The answer is what is wrong, or ''. */
function attackDuty(p,A){
  const F=foes(p);
  let AE,D;
  for(const i of p.bf){
    if(!card(i).cr||!mustAtk(i)||!canAtk(i)||has(i,'J')&&!p.bf.some(x=>x!==i&&canAtk(x))||card(i).cbR&&ruleOf(i,'atw').length||attackCosts(i).length)continue;
    AE??=atxE();D??={};
    const free=q=>darf(i,q.i)&&!atxOf(i,q.i,AE,D).cmc,to=goadDefs(i,F).filter(free).map(q=>q.i),a=A.find(x=>x.id===i.id);
    const strict=goaders(i).length>0||i.mst?.t===G.turns;
    if(!to.length){if(strict||a||!F.some(free))continue}
    const word=goaders(i).length?'is goaded and ':'';
    if(!a)return`${card(i).n} ${word}must attack this combat.`;
    if(strict&&(!to.includes(a.def)||a.pw!=null))return`${card(i).n} ${word}must attack ${to.map(k=>G.players[k].name).join(' or ')}.`;
  }
  return'';
}

// "blocks if able" (kw l): a creature that blocks nothing yet gets an attacker it can block
function dutyBlocks(bl,on){
  let AE;
  for(const a0 of new Set(G.cb.atks.map(a=>a.def)))for(const b of G.players[a0]?.bf||[]){
    if(!card(b).cr||b.tap||!has(b,'l')||on(b)!=null||blockersLeft()<1)continue;
    AE??=atxE(1);
    if(atxOf(b,null,AE).cmc)continue;
    const L=G.cb.atks.filter(a=>a.def===a0).map(a=>byId(a.id)).filter(A=>A&&canBlock(b,A)&&(bl[A.id]?.length||0)+1>=minBlk(A)&&!(has(A,'O')&&bl[A.id]?.length));
    const worth=A=>(pow(b)>=tou(A)?val(A):0)-(pow(A)>=tou(b)?val(b):0)+pow(A)*.1,A=L.sort((x,y)=>worth(y)-worth(x))[0];
    if(!A)continue;
    (bl[A.id]??=[]).push(b.id);
    log(b.c,`${card(b).n} has to block ${card(A).n}.`,'q');
  }
}

/* cbt,HOW,WHO,FILTER,SIDE,MAX,TO: an order for this turn (with yn: until your next turn).
   HOW, one or more of: a attacks if able, b blocks if able, A can't attack, B can't block, u can't be blocked, k must be blocked,
   d can attack as though it had no defender, o can't be blocked by more than one creature, t deals combat damage with its toughness, m blocks one more, M blocks any number.
   WHO: T target, A all that are there now, S ~, Z the earlier target, J the trigger's creature, K the tokens just made, G those goaded by the effect, H attached,
   R a rule for the whole turn (A and B only; FILTER notZ: all but the earlier target). SIDE: Y yours, O opponents', D the defending player's, Z the other ones of Z's controller, U the player named before.
   MAX: up to so many targets, * any number. TO (with a): Y attacks you, U the player named before, R an opponent at random. */
const ORDER_KW={a:'A',b:'l',A:'7',B:'j',u:'0',k:'k',d:'a',o:'O'};
const orderSide=(p,f,i,it)=>{const s=f.a[3]||'';return!s||(s==='Y'?i.c===p.i:s==='O'?i.c!==p.i:s==='D'?i.c===(it?.def??G.cb?.atks[0]?.def):s==='Z'?i.c===cxo(it).tg?.c&&i.id!==cxo(it).tg?.id:i.c===(cxo(it).tp??-1))};
const orderFits=(p,f,i,it)=>card(i).cr&&orderSide(p,f,i,it)&&(!f.a[2]||fit(i,dynF(f.a[2],p,it),p));
const orderGood=f=>/[ukdomMt]/.test(f.a[0])&&!/[AB]/.test(f.a[0]);
function orderAim(p,f,it){
  const n=f.a[4]?f.a[4]==='*'?99:numAI(f.a[4],p,it)??1:1,good=orderGood(f),L=all().filter(i=>orderFits(p,f,i,it)&&i.id!==(f.oth?it?.id:null)&&(i.c===p.i||!has(i,'X'))&&!prot(i,{...it,p:p.i}));
  const w=i=>orderWorth(p,f,i);
  const R=L.filter(i=>w(i)>0).sort((x,y)=>w(y)-w(x)).slice(0,n);
  return R.length||f.a[4]||!L.length?R:[L.sort((x,y)=>w(y)-w(x))[0]];
}
function orderWorth(p,f,i){
  const mine=i.c===p.i,how=f.a[0],turn=G.active===p.i&&G.step!=='postcombatMain',can=p.bf.some(x=>x!==i&&canAtk(x)&&!x.tap);
  let v=0;
  for(const h of how)v+=h==='u'?(mine&&turn&&(canAtk(i)||i.tap&&G.cb)&&!has(i,'0')?.4+pow(i)*.5:mine?.05:-pow(i)*.3)
    :h==='B'?(mine?-.6:turn&&can&&!i.tap&&!has(i,'j')?.8+pow(i)*.12:.05)
    :h==='A'?(mine?-pow(i)*.3:.1+pow(i)*.15)
    :h==='b'?(mine?-.3:turn&&!i.tap?.5+.1*val(i):.05)
    :h==='a'?(mine?-.5:G.active===i.c&&!G.cb?.4+pow(i)*.05:.05)
    :h==='d'?(mine&&turn&&has(i,'d')&&!i.sick&&!i.tap?pow(i)*.5:0)
    :h==='t'?(mine&&tou(i)>pow(i)&&(turn||G.cb)?(tou(i)-pow(i))*.4:0)
    :h==='k'?(mine?.3:0):mine?.2:-.2;
  return v;
}
const orderValue=(p,f,it)=>{
  const w=f.a[1];
  if(w==='R')return f.a[0]==='B'?(G.active===p.i&&p.bf.some(canAtk)&&!G.cb?2:.1):G.active!==p.i&&!G.cb?1.5:.1;
  if(w==='T')return orderAim(p,f,it).reduce((s,i)=>s+Math.max(0,orderWorth(p,f,i)),0);
  if(w==='A')return all().filter(i=>orderFits(p,f,i,it)).reduce((s,i)=>s+orderWorth(p,f,i),0)*.6;
  const i=w==='S'?byId(it?.id):null;
  return i?orderWorth(p,f,i):.4;
};
const orderWords=(f,n=1)=>{
  const s=n===1?'s':'',W={a:`attack${s} ${f.a[5]==='Y'?'you ':f.a[5]==='U'?'that player ':f.a[5]==='R'?'a random opponent ':''}this turn if able`,b:`block${s} this turn if able`,A:'can’t attack this turn',B:'can’t block this turn',u:'can’t be blocked this turn',k:'must be blocked this turn if able',d:'can attack this turn as though it didn’t have defender',o:'can’t be blocked by more than one creature this turn',t:`assign${s} combat damage equal to ${n===1?'its':'their'} toughness this turn`,m:'can block an additional creature this turn',M:'can block any number of creatures this turn'};
  if(f.a[0]==='AB')return'can’t attack or block this turn';
  if(f.a[0]==='ab')return`attack${s} or block${s} this turn if able`;
  return[...f.a[0]].map(h=>W[h]).join(' and ');
};
function combatOrder(f,p,t,src,X,it,sn){
  const [how,who,flt,,,to]=f.a;
  if(who==='R'){
    const q=f.a[3]==='U'?X.tp??-1:null,side=f.a[3]==='Y'||f.a[3]==='O'?f.a[3]:'';
    const oth=flt==='notZ',F=oth?'':flt||'';
    if(how.includes('A')){
      const seats=side?G.players.filter(x=>(side==='Y')===(x.i===p.i)).map(x=>x.i):[q];
      for(const s of seats)(G.nar??=[]).push({t:G.turns,c:p.i,f:F,...(s!=null&&{q:s}),...(oth&&X.tg&&{x:X.tg.id})});
      G.nar=G.nar.filter(r=>r.t===G.turns);
    }
    if(how.includes('B'))(G.nbr??=[]).push({t:G.turns,c:p.i,s:src.id,b:F,a:'',...(side&&{bs:side}),...(q!=null&&{q})});
    log(p.i,`${sn}: ${F?kindTxt(F):oth?'other creatures':'creatures'}${side==='O'?' your opponents control':q!=null?` ${G.players[q]?.name} controls`:''} ${orderWords(f,2)}.`);
    return;
  }
  let L=who==='T'?(f.tgs?f.tgs.map(byId):[t]).filter(i=>i&&orderFits(p,f,i,it)):who==='A'?all().filter(i=>orderFits(p,f,i,it)&&!(f.a[6]==='o'&&i.id===src.id))
    :who==='K'?(X.made||[]).map(byId):who==='G'?(X.gdl||[]).map(byId):[byId(who==='S'?src.id:who==='J'?it?.subj?.id:who==='H'?(byId(src.id)||src).at:X.tg?.id)];
  L=L.filter(i=>i&&card(i).cr);
  if(who==='T'&&L.length)X.tg=info(L[0]);
  if(!L.length)return;
  const keys=[...how].map(h=>ORDER_KW[h]||'').join(''),F=foes(p),def=to==='Y'?p.i:to==='U'?X.tp:to==='R'?F[Math.floor(rnd()*F.length)]?.i:null;
  for(const i of L){
    if(def!=null&&def!==i.c)i.mst={t:G.turns,d:def};
    grantUntilCleanup(i,def!=null?keys.replace('A',''):keys);
    if(how.includes('t'))i.tdm=G.turns;
    if(/[mM]/.test(how))i.mbt={t:G.turns,n:(i.mbt?.t===G.turns?i.mbt.n:0)+(how.includes('M')?99:1)};
  }
  const txt=orderWords(f,L.length).replace('you ',`${p.name} `);
  log(p.i,`${group(L.map(i=>card(i).n))} ${LASTING==null?txt:txt.replace('this turn',lastingEnd())}${to==='R'&&def!=null?` (${G.players[def].name})`:''}.`,L.some(i=>i.c===HU)&&p.i!==HU&&!orderGood(f)?'bad':'q');
}
/* oac,WHO,WHAT: each of these players chooses a creature they control. WHAT: o their other creatures can't block this turn,
   g it is tapped and goaded, b it blocks ~ this turn if able (an untapped one). */
function ownChoice(f,p,src,X,it,sn){
  const [who,what]=f.a;
  for(const q of whoP(who,p,f,it)){
    const L=q.bf.filter(i=>card(i).cr&&(what!=='b'||!i.tap)).sort((x,y)=>val(x)-val(y));
    if(!L.length)continue;
    const best=what==='o'?L.length-1:0,i=L[rulePick(q,['oac',src.id,it?.g,q.i],`${sn}: choose a creature you control`,L.map(x=>card(x).n),best,null,L.map(cardChoice))];
    log(q.i,`${vai(q)?q.name+' chooses':'You choose'} ${card(i).n}.`,'q');
    if(what==='o')for(const x of q.bf)if(x!==i&&card(x).cr)grantUntilCleanup(x,'j');
    if(what==='g'){if(!i.tap)tapAll([i]);goad(i,p.i)}
    if(what==='b'){i.mbk={t:G.turns,id:src.id}}
    X.tg=info(i);
  }
}
/*AI-START*/
// ---------- Smart opponents ----------
// The AI plays through its options on a copy of the game and takes the best one. It doesn't use other players' hidden cards or the order of libraries.
// on huge boards the AI no longer works everything out and plays by simple rules instead
const smart=p=>!G.sim&&p.ai&&(p.sm??G.opts.lvl>0)&&G.players.reduce((a,q)=>a+q.bf.length,0)<260;
const cl=x=>{if(x===null||typeof x!=='object')return x;if(Array.isArray(x)){const r=new Array(x.length);for(let i=0;i<x.length;i++)r[i]=cl(x[i]);return r}const r={};for(const k in x)r[k]=cl(x[k]);return r};
const THINK=.6; // share of the thinking time below that computer players use: 1 = up to 0.8 s per decision, .6 = up to 0.48 s
let NS=0,DL=0;const uhr=()=>performance.now(),frist=(ms,p)=>{DL=uhr()+ms*(G.opts.lvl>1&&!OLD(p)?1.6:1)*THINK},spaet=()=>uhr()>DL; // think for at most this long
// evaluation weights, tuned in comparison games
let KP={wA:.2,wB:.5,hand:1.6,mana:.1,life:4.5,risk:26,tempo:.45,thr:.12,land:7,rsv:1.5,big:.75};const KV={};const KQ=()=>KV[G.sm]||KP;
// KV[name]={...KP,old:1} with p.sm=name plays without the newer improvements, for comparison games
const OLD=p=>!!KV[p?.sm]?.old;
// run f on a copy; p is the player whose point of view is used
function sim(p,f,base){
  const g=G,ad=AD;NS++;AC=ATC=ANC=null;const L=g.log;g.log=[];G=cl(base||g);g.log=L;
  if(!G.sim){G.sim=1;G.mi=0;G.me=p.i;G.sm=p.sm;G.prompts=[];G.kn=null;for(const q of G.players){q.ai=true;q.tr=[];shuffle(q.lib)}for(const it of G.stack)if(!it.fx){const c=card(it.c);it.fx=c.perm?[]:aim(G.players[it.p],c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&f.op!=='C'),it)}for(const h of G.players[p.i].hand)h.kn=1}
  try{return f(G.players[p.i])}catch(e){if(globalThis.KIERR)throw e;return null}finally{G=g;AD=ad;AC=ATC=ANC=null}}
const flush=()=>{for(let n=0;n<200&&G.stack.length&&!G.over;n++)resolve();G.prompts=[]};
// ---- position value
const lifeV=l=>l<=0?0:KQ().life*Math.sqrt(l);
function sval(i){const c=card(i);let v;
  if(c.aura)return i.at!=null||i.atp!=null?c.cmc*.35:0;
  v=val(i);if(c.land)return c.fx.length*.15;if(c.mana&&!c.cr)return .4+c.fx.length*.2;
  if(c.cr){const w=pow(i);if(has(i,'F')||has(i,'0')||has(i,'w')||has(i,'s'))v+=w*.16;if(has(i,'T'))v+=w*.06;if(has(i,'D'))v+=.6;if(has(i,'I'))v+=1;if(has(i,'X'))v+=.6;if(has(i,'L'))v+=w*.12;if(has(i,'2'))v+=w*.35;if(i.frz)v*=.8;
    if(G.at){const a=locked(i,'a'),b=locked(i,'b');if(a&&b)v*=locked(i,'x')?.15:.35;else if(a||b)v*=.65}}
  if(i.eot)v*=i.eot==='h'?.5:.12;return v}
const manaCap=q=>{let m=0;for(const i of q.bf){const c=card(i);if(c.land)m+=/^\d+$/.test(c.mana?.n||'')?+c.mana.n:1;else if(c.mana&&!/token/i.test(c.t))m+=parseInt(c.mana.n)||1;else if(c.mana)m+=.35}return m};
function strength(q,me){
  if(q.dead)return 0;let b=0;for(const i of q.bf)b+=sval(i);for(const i of q.ph||[])b+=val(i)*.85;if(b>26)b=26+(b-26)*KQ().big;let s=b+lifeV(q.life)+KQ().land*Math.log(1+manaCap(q));
  if(me){let h=0,n=0;const l=lands(q);for(const i of q.hand){n++;const c=card(i);h+=(i.tu?3.4:!i.kn?2:c.land?(l<6?1.7:.6):c.cmc>l+4?KQ().hand*.7:KQ().hand)*(n>6?.45:1)}s+=h}else s+=2*Math.min(q.hand.length,7);
  if(G.mon===q.i)s+=3;if(q.rea&&q.gy.length){let a=0,c=0;for(const i of q.gy)if(card(i).cr){const v=card(i).cmc;if(v>a){c=a;a=v}else if(v>c)c=v}s+=(a+c*.5)*q.rea}
  for(const k in q.cd){const d=q.cd[k];s-=10*(d/21)**2}return s}
const evas=(i,d)=>{const B=d.bf;for(const b of B)if(card(b).cr&&!b.tap&&canBlock(b,i))return false;return true};
// how much damage could q get through next round?
function threatOf(q,p){let un=0,cmd=0;const R=[];for(const i of q.bf){if(!card(i).cr||has(i,'d')||locked(i,'a'))continue;const w=pow(i)*(has(i,'2')?2:1);if(w<=0)continue;if(evas(i,p)){un+=w;if(!OLD(p)&&i.cmd&&(p.cd[i.id]||0)+w>=21)cmd=1}else R.push(w)}
  if(cmd)return Math.max(p.life,1);let b=0;for(const i of p.bf)if(card(i).cr&&!i.tap&&!has(i,'j')&&!locked(i,'b'))b++;R.sort((x,y)=>y-x);return un+R.slice(b).reduce((a,x)=>a+x,0)}
const evalS=p=>{AC=ATC=ANC=null;return pure(()=>evalS0(p))};
function evalS0(p){
  if(p.dead)return-400;const F=G.players.filter(q=>q!==p&&!q.dead);if(!F.length)return 400;
  const S=F.map(q=>strength(q)+(G.grud?.[p.i+'-'+q.i]||0)),T=S.reduce((a,x)=>a+x*x,0)||1;let v=strength(p,1)+(G.mi||0);
  const mx=Math.max(...S),lead=v>=mx;F.forEach((q,k)=>{v-=S[k]*(KQ().wA+KQ().wB*S[k]*S[k]/T);});v-=F.length*7;
  if(p.skt)v-=9*p.skt;for(const q of F)if(q.skt)v+=5*q.skt; // a turn that will be skipped
  let worst=0;for(const q of F){const d=threatOf(q,p),pr=lead?.6:.42;if(d>=p.life)worst=Math.max(worst,KQ().risk*pr);else v-=pr*KQ().tempo*(lifeV(p.life)-lifeV(p.life-d))}v-=worst;
  if(G.active===p.i||G.rsv)for(const h of p.hand){const c=card(h);if(c.inst&&!c.kw.includes('Z')&&(K(c,'C','S').length||K(c,'K','S').length)&&canCast(p,h)){v+=KQ().rsv;break}}
  return v}
// evaluate the position after a sensible attack (counts haste, pumps, removed blockers)
function fight(p){if(G.active!==p.i||G.m2===G.turns||G.atkd2===G.turns)return;aiAttack(p);if(!G.cb)return;runCb()}
function runCb(skip){flush();if(!G.cb)return;for(const d of new Set(G.cb.atks.map(a=>a.def)))if(d!==skip&&!G.players[d].dead)aiBlock(G.players[d]);if(Object.values(G.cb.bl).some(b=>b.length)){blocked();flush()}if(G.cb)combatDmg();flush()}
// ---- list and carry out plays
const isM=f=>f.op==='M';
function targetsFor(p,f,it,n){const L=[];if(!'KS'.includes(f.op)||f.a[5]==='Y')return L;const no=[];for(let k=0;k<n;k++){const t=bestTarget(p,f.op==='S'?{a:[f.a[0],'x'],no}:{...f,no},it);if(!t)break;L.push({tg:t.i.id});no.push(t.i.id)}
  if(f.a[0].includes('f')&&f.a[1]?.[0]==='#')for(const q of foes(p))L.push({tf:q.i});return L}
const moves=(p,inst)=>pure(()=>moves0(p,inst));
// effects a computer player gains nothing from: flash for this turn, a color or land type, and, in its own main phase, phasing out its own permanents
// also: a copy of something that is no better, a life exchange that does not help, protection while nothing threatens, and a promise for a creature that is not about to die
const idleAb=(f,own,p,i)=>f.op==='eqa'&&attachAim(p,f,i).v<1||f.op==='clv'&&!p.bf.some(x=>card(x).loy!=null&&x.lu===G.turns)||f.op==='lka'||f.op==='nbk'&&(!own||G.step==='postcombatMain'||!!G.nbr?.some(r=>r.s===i.id)||f.a[1]==='S'&&!canAtk(i))||f.op==='ply'||f.op==='una'||f.op==='dnt'||f.op==='gcm'&&massControlGain(p,f,i)<=1||f.op==='own'&&!all().some(x=>x.c!==x.o&&x.o===p.i)||f.op==='bcp'&&(f.a[4]||'')[0]!=='J'&&!copyAim(p,f,i)||f.op==='lsx'&&lifeWorth(p,f,lifeAim(p,f,i)||p,i)<2||f.op==='pst'&&!f.a[1].includes('z')&&!lifeDanger(p)||own&&(f.op==='dtd'||f.op==='p'&&f.a[0]==='0'&&f.a[1]==='0'&&!f.a[2])||f.op==='flg'||f.op==='lok'||f.op==='tgp'&&f.a[2]==='look'||own&&(f.op==='pho'||f.op==='K'&&f.a[1]==='o'&&f.a[5]==='Y');
function moves0(p,inst){
  const R=[],own=G.active===p.i&&!inst;
  for(const h of[...p.hand,...p.cmd,...p.gy.filter(h=>gyInfo(p,h)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])]){
    const ig=p.gy.includes(h),gk=ig&&gyInfo(p,h).k,c=card(castFace(h,gk));if(c.land||K(c,'C','S').length||c.fx.some(f=>f.op==='V'))continue;if(!own&&!c.inst&&!hasFlash(p,h))continue;if(own&&c.inst&&c.fx.some(f=>f.tr==='S'&&['pho','K','pst'].includes(f.op)&&idleAb(f,own,p,h)))continue;if(c.leg&&c.perm&&p.bf.some(b=>b.k===h.k))continue;
    if(ig&&!['Fl','Ha','gc','Di','Un','sp'].includes(gk))continue;if(gk==='Un'&&!own)continue;
    for(const alt of[null,...(ig?[]:new Set(c.fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1))))]){
      const pay=ig?gyCast(p,h):canCast(p,h,alt);if(!pay||pay.pitch)continue;const f=alt||c.perm?null:c.fx.find(f=>f.tr==='S'&&'KS'.includes(f.op)&&!f.m&&!f.pay);
      const T=f?targetsFor(p,f,{x:pay.x,self:h},inst?3:4):[];if(T.length)for(const t of T)R.push({k:'c',id:h.id,alt,t});else R.push({k:'c',id:h.id,alt})}}
  for(const i of[...p.bf,...openAb(p),...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl'))]){const on=!p.gy.includes(i),seen=new Set();const A=on?abilsFor(p,i):gyAb(i);for(const f of A){if(seen.has(f.tr)||['cw','?','et','sr','cs'].includes(f.op))continue;seen.add(f.tr);if(A.every(g=>g.tr!==f.tr||idleAb(g,own,p,i)||on&&i.c!==p.i&&giftOnly(g)))continue;
    if(A.some(g=>g.tr===f.tr&&g.op==='xcm'&&g.a[0]==='-')&&fxScore(p,{tr:f.tr,op:'xcm',a:['-'],m:0},{id:i.id})<2)continue; // another combat: once the attackers are tapped
    if(!own&&(f.tr[0]!=='a'||card(i).fx.some(f=>f.op==='sor')))continue;if(!abil(p,i,f))continue;
    if(f.op==='at'){if(i.used)continue;for(const x of p.bf.filter(x=>card(x).cr&&x.id!==i.at&&x.id!==i.id&&equipFits(f,x,p)&&canEquip(x,i)).sort((x,y)=>val(y)-val(x)).slice(0,3))R.push({k:'a',id:i.id,tr:f.tr,h:x.id});continue}
    const T=!f.m&&'KS'.includes(f.op)?targetsFor(p,f,{...i},3):[];if(T.length)for(const t of T)R.push({k:'a',id:i.id,tr:f.tr,t});else R.push({k:'a',id:i.id,tr:f.tr})}}
  return R}
function doMove(p,m,o={}){
  const w=where(m.id);if(!w)return false;const i=w.c;
  if(m.k==='c'){const ig=w.z==='gy',pay=ig?gyCast(p,i):canCast(p,i,m.alt);if(!pay)return false;if(pay.gk==='Un'){unearth(p,i,pay.pl);return true}
    let fx;if(m.t||o.ctr!=null){const c=card(i),it={x:pay.x,self:i,kick:pay.kick};fx=aim(p,c.fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!(o.ctr!=null&&f.m)),it);if(m.t){const f=fx.find(f=>'KS'.includes(f.op));if(f){f.tg=m.t.tg;f.tf=m.t.tf;if(f.tgs)f.tgs=[m.t.tg,...f.tgs.filter(x=>x!==m.t.tg)].slice(0,f.tgs.length)}}}
    cast(p,i,{pay,x:pay.x,alt:m.alt,fx,ctr:o.ctr});if(o.ctr!=null){const u=(counterOf(card(i),pay.kick)||card(i).fx.find(f=>f.op==='C'))?.a[1];if(u)G.stack.at(-1).un=numAI(u,p)}return true}
  const F=(w.z==='gy'?gyAb(i):abilsFor(p,i)).filter(f=>f.tr===m.tr),a=F.length&&abil(p,i,F[0]);if(!a)return false;
  if(m.h!=null){payAbil(p,i,a);abilityUsed(p,i,null,{});const h=byId(m.h);if(h&&byId(i.id))attach(i,h);return true}
  const src=abilitySource(i,a);log(p.i,`${p.name} activates ${card(src).n}.`);const u=payAbil(p,i,a),g=G.nid++;if(a.dc)((G.cx??={})[g]={dc:a.dc});
  if(F.every(isM)||F.every(isUp)){for(const f of F)apply(f,p,src,undefined,{sac:u,x:a.x});return true}
  if(m.t)G.fix={id:src.id,...m.t};const it={sac:u,g,x:a.x};queue(p,src,F,it);G.fix=null;abilityUsed(p,src,F,it);return true}
const jit=()=>G.opts.lvl>1?0:rnd()*1.1-.3;
function kiAct(p){
  if(p.land<landMax(p)){const L=[...p.hand,...p.gy.filter(i=>gyLand(p,i)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])].filter(i=>card(i).land);let l=bestLand(p,L),f=0;
    if(!l&&(lands(p)<7)){l=p.hand.find(i=>card(i).back?.land);f=1}if(l){playLand(p,l,f);return true}}
  const M=moves(p);if(!M.length)return aiCycle(p);frist(450,p);
  const pre=G.m2!==G.turns,v0=sim(p,q=>{const a=evalS(q);if(pre){fight(q);return Math.max(a,evalS(q))}return a});
  // step 1: each play on its own, step 2: the best ones with a follow-up
  const run=(m,b,full)=>sim(p,q=>{const a=avail(q);if(!doMove(q,m))return null;flush();if(q.dead)return-400;const sp=Math.max(0,a-avail(q))*KQ().mana;G.mi+=sp;let v=evalS(q);const st=G;if(full===1&&pre){fight(q);v=Math.max(v,evalS(q))}return full===2?{v,g:st}:v},b);
  let R=M.slice(0,40).map(m=>({m,v:run(m,null,0)})).filter(x=>x.v!=null);if(!R.length)return aiCycle(p);
  R.sort((a,b)=>b.v-a.v);
  const deep=G.opts.lvl>1&&!OLD(p);for(const x of R.slice(0,deep?8:6))if(pre)x.v=run(x.m,null,1)??x.v;
  const ri=R.filter(x=>x.m.k==='a'?card(where(x.m.id).c).fx.some(f=>f.tr===x.m.tr&&isM(f)):card(where(x.m.id).c).fx.some(f=>f.tr==='S'&&isM(f))).slice(0,2);
  for(const x of[...new Set([...R.slice(0,deep?4:3),...ri])]){if(spaet())break;const s=run(x.m,null,2);if(!s)continue;let b=x.v,bm=null;
    const Q=sim(p,q=>moves(q).filter(y=>!(y.id===x.m.id&&y.k===x.m.k)).slice(0,ri.includes(x)?14:8),s.g)||[];for(const y of Q){if(spaet())break;const v=run(y,s.g,0);if(v!=null&&v>b){b=v;bm=y}}if(bm&&pre)b=Math.max(b,run(bm,s.g,1)??-999);x.v2=b}
  for(const x of R)x.s=Math.max(x.v,(x.v2??-999)-.15)+jit();R.sort((a,b)=>b.s-a.s);
  if(R[0].s<=v0+KP.thr)return aiCycle(p);
  return doMove(p,R[0].m)||aiCycle(p)}
// ---- attack
function kiAttack(p){
  kiCrew(p);frist(500,p);const A=p.bf.filter(i=>canAtk(i)&&(combatPower(i)>0||mustAtk(i)||card(i).fx.some(f=>f.tr==='k'))).sort((a,b)=>pow(b)-pow(a));if(!A.length)return false;const F=foes(p);
  const key=s=>A.map(a=>s[a.id]??'-').join(),seen=new Map();let n=0;
  // a target is a player's seat or 'w'+id for a planeswalker or battle (WD: its defending player)
  const W=atkW(p).slice(0,4),WD=Object.fromEntries(W.map(w=>['w'+w.id,w.d])),tA=(id,d)=>typeof d==='string'?{id,def:WD[d],pw:+d.slice(1)}:{id,def:d};
  const er=d=>stat(G.players[d],'er').length,legal=(a,d)=>typeof d==='string'?!(er(WD[d])&&atts(a).some(s=>card(s).aura&&s.c===WD[d]))&&!mustAtk(a):!nay(a,d)&&!(er(d)&&atts(a).some(s=>card(s).aura&&s.c===d))&&(!mustAtk(a)||goadDefs(a,F).some(q=>q.i===d));
  const ev=s=>{const k=key(s);if(seen.has(k))return seen.get(k);n++;const L=Object.entries(s).map(([id,d])=>tA(+id,d));const v=sim(p,q=>{if(L.length){declare(q,L);runCb()}return evalS(q)})??-999;seen.set(k,v);return v};
  const v0=ev({});let C=[{}];const h=sim(p,q=>{aiAttack(q);return G.cb?G.cb.atks.filter(a=>A.some(x=>x.id===a.id)).map(a=>[a.id,a.pw!=null?'w'+a.pw:a.def]):null});if(h)C.push(Object.fromEntries(h));
  for(const d of F)C.push(Object.fromEntries(A.filter(a=>legal(a,d.i)).map(a=>[a.id,d.i])));for(const d of F)C.push(Object.fromEntries(A.filter(a=>legal(a,d.i)&&evas(a,d)).map(a=>[a.id,d.i])));for(const w of W)C.push(Object.fromEntries(A.filter(a=>legal(a,'w'+w.id)&&evas(a,G.players[w.d])).map(a=>[a.id,'w'+w.id])));
  C=C.map(s=>[ev(s),s]).sort((a,b)=>b[0]-a[0]);let[v,s]=C[0];const X=A.slice(0,9),cap=G.opts.lvl>1?90:55;
  for(let r=0;r<2;r++){let ch=false;for(const a of X){for(const d of[null,...F.map(q=>q.i),...W.map(w=>'w'+w.id)]){if(n>cap||spaet())break;if((s[a.id]??null)===d||d!=null&&!legal(a,d))continue;const t={...s};if(d==null)delete t[a.id];else t[a.id]=d;const w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}}if(!ch)break}
  // forced attackers
  for(const a of A)if((mustAtk(a)||G.frc===G.turns)&&s[a.id]==null){const d=goadDefs(a,F)[0];if(d)s[a.id]=d.i}
  const L=Object.entries(s).map(([id,d])=>tA(+id,d));if(!L.length||v<=v0+.05&&G.frc!==G.turns&&!A.some(a=>mustAtk(a)))return false;declare(p,L);return true}
// ---- blocking, also with several creatures
function kiBlock(d){
  const at=G.cb.atks.filter(a=>a.def===d.i).map(a=>byId(a.id)).filter(Boolean),B=d.bf.filter(i=>card(i).cr&&!i.tap).sort((a,b)=>pow(b)-pow(a)).slice(0,9);if(!at.length||!B.length)return;frist(450,d);
  const can={};for(const b of B)can[b.id]=at.filter(a=>canBlock(b,a)).map(a=>a.id);const seen=new Map();let n=0;
  const ev=s=>{const bl={};for(const b in s)(bl[s[b]]??=[]).push(+b);for(const a of at)if(bl[a.id]?.length&&bl[a.id].length<minBlk(a)||bl[a.id]?.length>1&&has(a,'O'))return-999;const k=B.map(b=>s[b.id]??'-').join();if(seen.has(k))return seen.get(k);n++;
    const v=sim(d,q=>{for(const a of at)delete G.cb.bl[a.id];for(const a in bl)G.cb.bl[a]=bl[a];for(const e of new Set(G.cb.atks.map(a=>a.def)))if(e!==d.i&&!G.players[e].dead&&!G.cb.atks.some(a=>a.def===e&&G.cb.bl[a.id]?.length))aiBlock(G.players[e]);if(Object.values(G.cb.bl).some(b=>b.length)){blocked();flush()}if(G.cb)combatDmg();flush();return evalS(q)})??-999;seen.set(k,v);return v};
  const h=sim(d,q=>{aiBlock(q);const r={};for(const a in G.cb.bl)for(const b of G.cb.bl[a])if(B.some(x=>x.id===b))r[b]=+a;return r})||{};let s={},v=ev(s);const vh=ev(h);if(vh>v){v=vh;s=h}
  for(let r=0;r<2;r++){let ch=false;for(const b of B)for(const a of[null,...can[b.id]]){if(n>70||spaet())break;if((s[b.id]??null)===a)continue;const t={...s};if(a==null)delete t[b.id];else t[b.id]=a;const w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}
    // two blockers together
    if(!r)for(const a of at.slice(0,3)){const fr=B.filter(b=>s[b.id]==null&&can[b.id].includes(a.id)).slice(0,4);for(let x=0;x<fr.length;x++)for(let y=x+1;y<fr.length;y++){if(n>70||spaet())break;const t={...s,[fr[x].id]:a.id,[fr[y].id]:a.id},w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}}
    if(!ch)break}
  for(const b in s)(G.cb.bl[s[b]]??=[]).push(+b)}
// ---- responses to the stack
function kiCounter(it,q){
  const me=it.p===q.i;if(me)return false;const aimed=(it.fx||[]).some(f=>f.tg!=null&&byId(f.tg)?.c===q.i)||it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===q.i,w=imp(it);if(!aimed&&w<(it.trig?99:2.4))return false;
  const M=[];const ct=canCounter(q,it);if(ct)M.push({k:'c',id:ct.h.id,ctr:it.id});
  if(aimed||card(it.c).fx.some(f=>'WXE'.includes(f.op)))M.push(...moves(q,1).slice(0,10));if(!M.length)return false;
  const v0=sim(q,p=>{flush();return evalS(p)});if(v0==null)return false;let b=null,thr=G.opts.lvl>1?.5:1.2;
  for(const m of M){const v=sim(q,p=>{if(!doMove(p,m,{ctr:m.ctr}))return null;flush();return evalS(p)});if(v!=null&&v>(b?.v??v0+thr))b={v,m}}
  if(!b||G.opts.lvl<2&&rnd()<.12)return false;return doMove(q,b.m,{ctr:b.m.ctr})}
// ---- instants and abilities on other players' turns
function kiInstants(ev,i,q){
  const nx=ev==='end'&&nextP(G.active)===q.i,M=moves(q,1).slice(0,14);if(!M.length)return false;const thr=nx?.1:ev==='end'?2.2:ev==='perm'?2.4:.9;
  const fin=p=>{if(ev==='atk')runCb();else flush();return evalS(p)},v0=sim(q,fin);if(v0==null)return false;let b=null;
  for(const m of M){const v=sim(q,p=>{if(!doMove(p,m))return null;flush();return fin(p)});if(v!=null&&v>(b?.v??v0+thr))b={v,m}}
  if(!b||G.opts.lvl<2&&!nx&&rnd()<.15)return false;return doMove(q,b.m)}
// ---- searching: the card that helps most right now
function kiTutor(p,C,z){
  const l=lands(p);if((z==='hand'||z==='t')&&l<4&&!p.hand.some(h=>card(h).land)){const L=C.filter(i=>card(i).land);if(L.length)return bestLand(p,L)}
  const seen=new Set(),U=C.filter(i=>!card(i).land&&!seen.has(i.k)&&seen.add(i.k));if(!U.length)return C[0];const h=i=>{const c=card(i);return spellScore(p,i)-(Math.max(0,c.cmc-l-2))*1.5};U.sort((a,b)=>h(b)-h(a));if(G.sim||z!=='hand'&&z!=='t')return U[0];
  let b=U[0],bv=-999;for(const i of U.slice(0,10)){const v=sim(p,q=>{const w=where(i.id);if(!w)return null;if(card(w.c).cmc>l+3)return-500+card(w.c).cmc*.1;q.pool={WUBRG:card(w.c).cmc+1};cast(q,w.c,{pay:{},x:0});flush();return evalS(q)-card(i).cmc*.35});if(v!=null&&v>bv){bv=v;b=i}}return b}
// keep a hand with 2 to 5 mana sources and at least one early spell that its lands can actually pay for
const kiMull=(h,p)=>{if(OLD(p)){const l=h.filter(c=>card(c).land).length,r=h.filter(c=>card(c).mana&&!card(c).land&&card(c).cmc<3).length,s=h.filter(c=>!card(c).land&&card(c).cmc<=4).length;return l>=2&&l<=5&&l+r>=3&&s>=1||l===2&&r>=1}const C=h.map(card),src=C.filter(c=>c.land||c.mana&&c.cmc<3).map(c=>c.mana?.c??'WUBRG').join(''),pay=c=>c.c.pips.every(s=>[...s].some(x=>!'WUBRG'.includes(x)||src.includes(x))),l=C.filter(c=>c.land).length,r=C.filter(c=>c.mana&&!c.land&&c.cmc<3).length,s=C.filter(c=>!c.land&&c.cmc<=4&&pay(c)).length;return l>=2&&l<=5&&l+r>=3&&s>=1||l===2&&r>=1};
/*AI-END*/
// ---------- Flow ----------
// ---------- dungeons and the initiative ----------
// p.dg = {d, r}: the dungeon and room a player is in; p.dgc: completed dungeons; G.ini: the seat with the initiative.
// Rooms: [name, effects, next rooms]. Effects that the engine can't do are '?' prompts with the room's text.
const DGN={
  lmp:{n:'Lost Mine of Phandelver',R:[['Cave Entrance',['w,1'],[1,2]],['Goblin Lair',['O,1,{Goblin~1/1~R~~Token Creature Goblin,Y'],[3,4]],['Mine Tunnels',['O,1,{Treasure~~~~,Y'],[4,5]],['Storeroom',['P,1,T'],[6]],['Dark Pool',['L,1,O','H,1'],[6]],['Fungi Cavern',['?,Target creature gets -4/-0 until your next turn.'],[6]],['Temple of Dumathoin',['D,1,Y'],[]]]},
  mad:{n:'Dungeon of the Mad Mage',R:[['Yawning Portal',['H,1'],[1]],['Dungeon Level',['w,1'],[2,3]],['Goblin Bazaar',['O,1,{Treasure~~~~,Y'],[4]],['Twisted Caverns',["?,Target creature can't attack until your next turn."],[4]],['Lost Level',['w,2'],[5,6]],['Runestone Caverns',['?,Exile the top two cards of your library. You may play them.'],[7]],["Muiral's Graveyard",['O,2,{Skeleton~1/1~B~~Token Creature Skeleton,Y'],[7]],['Deep Mines',['w,3'],[8]],["Mad Wizard's Lair",['D,3,Y','?,Reveal the three cards you drew. You may cast one of them without paying its mana cost.'],[]]]},
  tomb:{n:'Tomb of Annihilation',R:[['Trapped Entry',['L,1,A'],[1,2]],['Veils of Fear',['?,Each player loses 2 life unless they discard a card.'],[3]],['Oubliette',['?,Discard a card and sacrifice an artifact‚ a creature‚ and a land.'],[4]],['Sandfall Cell',['?,Each player loses 2 life unless they sacrifice an artifact‚ a creature‚ or a land.'],[4]],['Cradle of the Death God',['O,1,{God Horror~4/4~B~D~Token Creature God Horror,Y'],[]]]},
  und:{n:'Undercity',R:[['Secret Entrance',['R,1,h'],[1,2]],['Forge',['P,2,T'],[3,4]],['Lost Well',['w,2'],[4,5]],['Trap!',['L,5,T'],[6]],['Arena',['gd,T,'],[6,7]],['Stash',['O,1,{Treasure~~~~,Y'],[7]],['Archives',['D,1,Y'],[8]],['Catacombs',['O,1,{Skeleton~4/1~B~M~Token Creature Skeleton,Y'],[8]],['Throne of the Dead Three',['?,Reveal the top ten cards of your library. Put a creature card from among them onto the battlefield with three +1/+1 counters on it. It gains hexproof until your next turn. Then shuffle.'],[]]]}};
// a player with hexproof (N:phx) can't be the target of opponents' spells and abilities
const pHx=q=>!!q&&(pState(q,'h')||pState(q,'e')||stat(q,'phx').length>0);
// p.pst: what holds for a player for a while (pst,WHO,FLAGS[,n]): {f: flags, t: the turn it ends with} or {f, n: 1} until
// that player's next turn. Flags: e protection from everything, h hexproof, l the life total can't change, n can't lose
// life, z can't gain life, g can't lose the game (and the opponents can't win), m damage never brings the life total
// below 1. The flag r marks "for the rest of the game".
// {f:'c', c: FILTER}: hexproof from spells and abilities of sources that fit (Veil of Summer).
const pState=(q,k)=>!!q.pst&&q.pst.some(e=>e.f.includes(k));
// nobody, not even that player, can target a player with protection from everything (CR 702.16)
const aimSource=s=>s?srcC(s)||(s.id!=null&&where(s.id)?card(where(s.id).c):null):null;
const pHxFrom=(q,s)=>{const L=q.pst?.filter(e=>e.f==='c');if(!L?.length)return false;const c=aimSource(s);return!!c&&L.some(e=>costHit(c,e.c))};
// {f:'k', c: FILTER}: protection from those sources, also from your own (Seht's Tiger); damage.js prevents their damage
const pProtected=(q,s)=>{const L=q.pst?.filter(e=>e.f==='k');if(!L?.length)return false;const c=aimSource(s);return!!c&&L.some(e=>costHit(c,e.c))};
const mayAim=(p,q,s)=>!!q&&!q.dead&&!pProtected(q,s)&&(q===p?!pState(q,'e'):!pHx(q)&&!pHxFrom(q,s));
// the life total can't change, or that player can't lose life: such a player can't pay life either (CR 119.7-8)
const lifeFixed=q=>!!q.lk||pState(q,'l')||pState(q,'n')||stat(q,'lkt').length>0;
const noGain=q=>!!q.lk||pState(q,'l')||pState(q,'z')||stat(q,'lkt').length>0;
// Triggers for a while (emb with a third argument): they stand with the emblems of the player whose spell or ability
// it was, whatever happens to its source. e.eu: t this turn, u until that player's next turn, n until the end of it.
const UNTIL={t:'for this turn',u:'until your next turn',n:'until the end of your next turn'};
function passing(p,t,until,on){(p.em??=[]).push({id:G.nid++,t,o:p.i,c:p.i,...(on&&{wt:on.id+'-'+(on.objectId??0)}),eu:until[0],...(until[1]&&{once:1})})}
function endPassing(q,over){if(q.em?.some(e=>e.eu)){q.em=q.em.filter(e=>!e.eu||!over(e));if(!q.em.length)delete q.em}}
function endStates(q,over){
  if(!q.pst)return;
  q.pst=q.pst.filter(e=>!over(e));
  if(!q.pst.length)delete q.pst;
}
const dgFx=(d,r)=>DGN[d].R[r][1].map(x=>parseFx('dg:'+x)),dgCard=d=>vrC.get('dg|'+d)||(vrC.set('dg|'+d,mkCard([DGN[d].n,'','Dungeon'].join('\t'))),vrC.get('dg|'+d));
function dgEnter(p,d,r){const D=DGN[d],R=D.R[r];p.dg={d,r};log(p.i,`${vai(p)?p.name+' ventures':'You venture'} into ${R[0]} (${D.n}).`,'q');
  queue(p,{id:-900-p.i,dgn:d,o:p.i,c:p.i},dgFx(d,r),{});
  if(!R[2].length){p.dg=null;(p.dgc??=[]).push(d);log(p.i,`${vai(p)?p.name+' completes':'You complete'} ${D.n}.`,'q')}}
function venture(p,und){if(p.dead)return;
  if(!p.dg){if(und)return dgEnter(p,'und',0);if(!p.ai){G.prompts.push({t:'dgs',h:p.i});return}return dgEnter(p,(p.dgc||[]).includes('lmp')?'mad':'lmp',0)}
  const{d,r}=p.dg,nx=DGN[d].R[r][2];if(!nx.length){p.dg=null;return venture(p,und)}
  if(nx.length>1&&!p.ai){G.prompts.push({t:'dgr',h:p.i,d,o:nx});return}
  const sc=x=>dgFx(d,x).reduce((a,f)=>a+fxScore(p,f,{}),0);dgEnter(p,d,nx.length>1?[...nx].sort((x,y)=>sc(y)-sc(x))[0]:nx[0])}
function takeIni(p){if(p.dead)return;if(G.ini!==p.i){G.ini=p.i;log(p.i,`${vai(p)?p.name+' takes':'You take'} the initiative.`,'q')}venture(p,1)}
// day and night: daybound permanents show their front by day and their back by night
const dnB=i=>{if(i.t!=null||i.cu||!(i.k0||i.k))return false;const b=dbk(i.k0||i.k);return!!b?.back&&b.fx.some(f=>f.tr==='N'&&f.op==='dbd')};
function dnSet(v){if(G.dn===v)return;const turned=G.dn!=null;G.dn=v;log(-1,v==='night'?'It becomes night.':'It becomes day.','q');for(const i of all())if(dnB(i)){i.f=v==='night'?1:0;queue(G.players[i.c],i,fl(i,'tfi'),{subj:info(i)})}if(turned)for(const q of alive())evp('swi',q)} // swi: whenever day becomes night or night becomes day
function emptyMana(){
  for(const q of G.players){
    const old=q.pool||{},red=Object.keys(old).some(k=>old[k]&&manaKey(k)==='R')&&stat(q,'krm').length>0,origins=q.manaOrigins||{},pool={},left={};
    for(const k in old){
      if(!old[k])continue;
      const all=red&&manaKey(k)==='R',L=(origins[k]||[]).filter(o=>all||o.keep===G.turns&&o.n>0);
      const n=all?old[k]:Math.min(old[k],L.reduce((a,o)=>a+o.n,0));
      if(n){pool[k]=n;left[k]=L}
    }
    // N:kpm,C: unspent mana becomes colorless (or that color) instead of being lost
    const keep=q.bf.length&&!q.dead&&stat(q,'kpm')[0]?.f.a[0];
    if(keep){
      const lost=Object.keys(old).reduce((a,k)=>a+old[k]-(pool[k]||0),0);
      if(lost>0)pool[keep]=(pool[keep]||0)+lost;
    }
    q.pool=pool;
    if(q.manaOrigins)q.manaOrigins=left;
    for(const i of q.bf)if(i.pm)delete i.pm;
  }
}
function startTurn(p,x){
  p.tno=(p.tno||0)+1; // how many turns this player has had (amount myTurns)delete G.cpass;
  G.step='untap';
  emptyMana();
  const noStep=p.sku>0;if(noStep&&!--p.sku)delete p.sku; // it skips its untap step (op skn)
  if(G.dn&&G.active>=0&&!noStep){const n=G.players[G.active]?.sp||0;if(G.dn==='day'&&!n)dnSet('night');else if(G.dn==='night'&&n>=2)dnSet('day')}
  if(!x&&!G.turns)for(const q of G.players)for(const i of q.hand.filter(i=>card(i).fx.some(f=>f.op==='ley'&&f.tr==='N')))move(i,'bf',{c:q.i});
  G.turns=(G.turns||0)+1;G.xt=x?1:0;if(x)extraTurnWindows(p);else G.ord=p.i;if(G.grud)for(const k in G.grud)G.grud[k]*=.9;
  if(!x){const o=(p.i-G.start+G.players.length)%G.players.length;if(G.lo==null||o<=G.lo)G.round++;G.lo=o}
  for(const q of G.players)if(q.nat){q.nat=q.nat.filter(k=>k!==p.i);if(!q.nat.length)delete q.nat}
  G.active=p.i;for(const i of [...all(),...phasedOut()])if(i.gd){i.gd=i.gd.filter(k=>k!==p.i);if(!i.gd.length)delete i.gd}for(const i of [...all(),...phasedOut()])if(i.held){i.held=i.held.filter(k=>k!==p.i&&!G.players[k].dead);if(!i.held.length)delete i.held}G.xcu=0;p.land=0;p.hold=null;
  endStates(p,e=>e.n);endPassing(p,e=>e.eu==='u');for(const e of p.em||[])if(e.eu==='n')e.eu='t';
  endLasting(p);if(!noStep)phasingStep(p); // CR 502.1, also in an extra turn
  G.uls=p.bf.filter(i=>card(i).land&&!i.tap).length; // amount untappedStart
  let un=0;const orb=all().some(s=>card(s).fx.some(f=>f.op==='o'&&f.tr==='N'));
  G.xc=0;G.nohx=G.nosh=null;G.exd=[];if(!G.stack.length&&!G.players.some(q=>q.tr.length))G.cx={};const wtH=new Set(p.bf.filter(i=>i.tap&&card(i).fx.some(f=>f.op==='nun')&&i.wtn!=null&&all().some(x=>wtOn(x.fzt)&&x.fzt.s===i.id||x.controlEffects?.some(e=>e.s===i.id&&e.n!=null&&wtOn(e))||x.wtp?.some(e=>e.s===i.id&&wtOn(e)))).map(i=>i.id)),wtF=new Set(p.bf.filter(i=>wtOn(i.fzt)).map(i=>i.id));for(const i of wtH)if(!p.ai){const x=byId(i);G.prompts.push({t:'nun',h:p.i,id:i,s:card(x).n})}
  /* N:dnu,FILTER: those permanents don't untap during their controllers' untap steps (Choke, Meekstone) */const DU=all().flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='dnu'));
  for(const i of p.bf){if(noStep||wtH.has(i.id)||wtF.has(i.id)){}else if(i.frz||i.fzb&&byId(i.fzb)||p.fru?.some(F=>fit(i,F,p))){i.frz=0}else if(i.tap&&(has(i,'e')||DU.length&&DU.some(f=>fit(i,f.a[0],p)))){}else if(i.tap){unt(i);if(!i.tap)un++}i.sick=0;i.used=0;i.pm=null}if(!noStep)delete p.fru;for(const q of noStep?[]:G.players)if(q!==p&&!q.dead)for(const s of q.bf)for(const f of card(s).fx)if(f.tr==='N'&&f.op==='sdu')for(const i of q.bf)if(i.tap&&!i.frz&&!has(i,'e')&&(f.a[0]==='S'?i.id===s.id:fit(i,f.a[0]||'Permanent',q)))unt(i);
  G.spl={n:G.players.reduce((a,q)=>a+(q.sp||0),0),mx:Math.max(0,...G.players.map(q=>q.sp||0))}; // spells cast last turn (werewolves)
  for(const q of G.players){q.ns=0;q.isc=0;q.le=0;q.ht=0;q.vz=0;q.nx=0;q.dw=0;q.lost=0;q.dmgd=0;q.gained=0;q.sp=0;q.spn=0;q.zh=0;q.cdd=0;q.cdn=0;q.cdg=0;q.dcn=0}G.died=0;G.dd=[];G.lk={};G.dt=[];G.once={};for(const i of G.players.flatMap(q=>q.gy))if(i.gc)i.gc=0;
  log(p.i,`Round ${G.round}: ${vai(p)?p.name:'Your turn'}${x?' (extra turn)':''}`,'turn');
  if(orb&&un){log(p.i,`Mesmeric Orb: ${vai(p)?p.name+' mills':'you mill'} ${un}.`,'q');un*=millAmount(p,1);while(un-->0&&p.lib.length)move(p.lib[0],'gy',{force:1})}
  G.step='upkeep';
  dues(p);if(G.ini===p.i&&!x)venture(p,1);phase('u',p);
  for(const d of(G.nu||[]).splice(0)){const q=G.players[d.p];if(!q.dead)apply(d.f,q,d.src,undefined,{g:G.nid++})}
  delayed(p,'u');if(p.dead)return;
  returnAtUpkeep(p);
  for(const i of[...p.ex])if(i.rbd)rebound(p,i);
  for(const i of[...p.ex])if(i.sus>0)timeOff(p,i);
}
function drawStep(p){
  emptyMana();
  if(p.bf.some(i=>card(i).fx.some(f=>f.tr==='N'&&f.op==='skd')))log(p.i,'Draw step skipped.','q');else { G.step='draw';draw(p,1);phase('dr',p);return true }
  return false;
}
// effects that wait for this player's next upkeep (u) or main phase (m)
function delayed(p,w){
  const due=(G.dly||[]).filter(d=>d.p===p.i&&d.w===w);
  if(!due.length)return;
  G.dly=G.dly.filter(d=>!due.includes(d));
  for(const d of due)if(!p.dead)apply(d.f,p,d.src,undefined,{g:G.nid++});
}
function firstMain(p){
  G.step='precombatMain';
  emptyMana();
  for(const i of[...p.bf])if(lastChapter(card(i)))put(i,'lo',1);
  delayed(p,'m');
  evp('f1',p);
  if(p.pdg)paradigms(p);
  for(const q of alive())evp('f1A',q,{xc:p.i}); // "at the beginning of each player's first main phase"
}
function phase(k,p){ // upkeep and end step with everyone involved
  evp(k,p);for(const q of alive()){evp(k+'A',q,{xc:p.i});if(q!==p)evp(k+'O',q,{xc:p.i});
    for(const s of[...q.bf])if(s.at!=null&&byId(s.at)?.c===p.i||s.atp===p.i)queue(q,s,fl(s,'x'+k),{xc:p.i})}
}
// CR 514. Discard before simultaneous damage removal and expiry.
function finishCleanup(p){
  delete G.cleanupDiscard;
  cleanup();
  G.inCleanup=true;
  try{sba()}finally{delete G.inCleanup}
  const repeat=G.cleanupChanged||G.stack.length||G.prompts.length||G.players.some(q=>q.tr.length);
  delete G.cleanupChanged;
  if(repeat){
    G.tasks.unshift({t:'end2',p:p.i});
    if(!G.stack.length&&!G.players.some(q=>q.tr.length)){
      const w=apnapSeats().filter(k=>!G.players[k].ai&&(G.fullPriority?.[k]||canAnswer(G.players[k])));
      if(w.length)G.tasks.unshift({t:'stp',k:6,p:p.i,w});
    }
  }else G.tasks.unshift(nextTurn());
}
function cleanup(){ctlSync(true);delete G.epm;delete G.nbr;
  // effects until end of turn also end for what is phased out (CR 702.26f)
  for(const i of [...all(),...phasedOut()]){restoreCopy(i);if(i.controlEffects)i.controlEffects=i.controlEffects.filter(e=>!controlEnds(e));if(i.lok){i.lok=i.lok.filter(e=>e.t==null);if(!i.lok.length)delete i.lok}
    if(i.textChanges){
      i.textChanges=i.textChanges.filter(e=>!e.temporary);
      if(!i.textChanges.length)delete i.textChanges;
    }
    for(const k of ['bt','swp','lkw','nul','nulStamp'])if(i[k]!=null)delete i[k];
    i.dmg=0;i.mp=0;i.mq=0;i.rg=0;if(i.an){if(i.anp){i.an=i.anp;i.anStamp=i.anpStamp}else{delete i.an;delete i.anStamp}}if(i.gx)delete i.gx;if(i.dtd)delete i.dtd;if(i.ac&&!i.acp)i.ac=0;if(i.kw)i.kw='';delete i.kwStamp}for(const q of G.players){q.lk=0;endStates(q,e=>e.t!=null&&e.t<=G.turns);endPassing(q,e=>e.eu==='t')}G.fog=0;refreshLayers()}
// CR 500.7: extra turns come directly after the turn in which they were created, the newest first. After them the
// normal order goes on from the player whose regular turn it was (G.ord).
// op skt: "you skip your next turn", also an extra one (CR 500.11); several of these add up
function skipsTurn(p){
  if(!p.skt)return false;
  if(!--p.skt)delete p.skt;
  log(p.i,`${vai(p)?p.name+' skips a':'You skip your'} turn.`);
  return true;
}
function nextTurn(){
  while(G.xtra?.length){
    const k=G.xtra.pop(),q=G.players[k];
    if(q.dead||skipsTurn(q))continue;
    const no=alive().flatMap(z=>stat(z,'nxt').map(({s,f})=>[z,s,f])).find(([z,,f])=>f.a[0]==='A'||z!==q); // N:nxt,O / N:nxt,A
    if(no){log(k,`${card(no[1]).n}: ${vai(q)?q.name+' skips the':'You skip your'} extra turn.`,'q');continue}
    return{t:'turn',p:k,x:1};
  }
  let k=nextP(G.ord??G.active);
  while(skipsTurn(G.players[k]))k=nextP(G.ord=k);
  return{t:'turn',p:k};
}
// The seat after which the normal order goes on: in an extra turn that is not the active player's.
const orderSeat=()=>G.xt&&G.ord!=null?G.ord:G.active;
// An extra turn starts: "until the end of your next turn" means this one for its player, everyone else keeps the full time.
function extraTurnWindows(p){
  if(G.ncp>=G.turns)G.ncp=G.ncpBy===p.i?G.turns:G.ncp+1; // Single Combat
  for(const q of G.players){
    if(q.jc>=G.turns)q.jc=q===p?G.turns-1:q.jc+1; // Jace, Architect of Thought: until that player's next turn
    for(const i of [...q.ex,...q.gy]){
      const x=i.xp;
      if(typeof x?.t==='number'&&x.t>=G.turns){
        if(x.p!==p.i){x.t++;if(x.nt!=null)x.nt++}
        else{x.t=G.turns-(x.u?1:0);if(x.nt!=null)x.nt=G.turns-1}
      }
      if(i.imE>=G.turns)i.imE=q===p?G.turns:i.imE+1;
    }
  }
}
// turns until this player's next end step: 0 during their own turn before it
function turnsToEnd(p){
  if(G.active===p.i&&!['end','cleanup'].includes(G.step))return 0;
  let n=1;
  for(let s=nextP(orderSeat());s!==p.i&&n<=G.players.length;s=nextP(s))n++;
  return n;
}
function nextP(i){for(let k=1;k<=G.players.length;k++){const q=G.players[(i+k)%G.players.length];if(!q.dead)return q.i}return i}
// stops: G.stops[seat]={active seat: bits of the phases} (1 untap, 2 upkeep, 4 draw, 8 main 1, 16 combat, 32 main 2, 64 end).
// Each phase of a turn has a task {t:'stp',k,p}; there the game halts for every human with a stop on it, in turn order, until each passes.
// On your own turn only untap/upkeep and end can stop (you decide in your main phases anyway). G.mom[seat]: seconds of the "Moment!"
// window that seat gets when someone else's triggered ability is put on the stack (0 or missing: none).
const STPB=[3,3,4,8,16,32,64];
// A phase stop and an available response share one seat in turn order.
function windowSeats(t){
  const requested=stopSeats(t.k,t.p);
  if(!t.beforeBlocks||!G.cb)return requested;
  return apnapSeats(t.p).filter(k=>requested.includes(k)||
    (!G.players[k].ai&&(G.fullPriority?.[k]||canAnswer(G.players[k]))));
}
// Stops for one combat, set by each player and gone when it ends: G.cstop[seat] = bits 1 before blocks, 2 before damage
// (also between first-strike and regular damage), 4 after damage. A window knows its bit as t.cs. Where someone holds the
// game, the players get priority one after the other (t.ord); "pass for this combat" (G.cpass) ends at an own stop.
const held=(k,t)=>!!(t.cs&&(G.cstop?.[k]&t.cs));
function askSeats(t){
  const base=t.afterStack?apnapSeats().filter(k=>G.fullPriority?.[k]):t.bw?combatResponders(t.p):windowSeats(t);
  return t.cs?apnapSeats(t.p).filter(k=>!G.players[k].ai&&(base.includes(k)||held(k,t))):base.filter(k=>!G.players[k].ai);
}
// (re)opens a window: who is asked, and whether in turn order
function openWindow(t){t.w=askSeats(t);delete t.pd;t.ord=t.w.some(k=>held(k,t))||undefined}
// drops everyone who no longer needs to be asked
function settleWindow(t){
  if(!t.w)openWindow(t);
  for(const k of t.w)if(G.cpass?.[k]&&held(k,t))delete G.cpass[k];
  return t.w=t.w.filter(k=>!G.players[k].ai&&!G.players[k].dead&&!G.cpass?.[k]);
}
function stopSeats(k,a){const n=G.players.length,w=[];if(!G.stops)return w;
  for(let j=0;j<n;j++){const q=G.players[(a+j)%n];if(q.ai||q.dead||q.i===a&&k!==1&&k!==2&&k!==6)continue;if(G.fullPriority?.[q.i]||((G.stops[q.i]?.[a]|0)&STPB[k]))w.push(q.i)}return w}
const stopNow=()=>{const t=G.tasks[0];return(!G.mine||t?.afterStack)&&!G.stack.length&&t?.t==='stp'&&t.w?.length?t:null};
// Identical triggers of one card put on the stack together (Noxious Ghoul and 13 Zombies) share one window: the
// first one opens it, the others below it in the same batch don't open their own (mwx).
const trKey=it=>it.trig&&it.c?it.c.id+'|'+it.p+'|'+JSON.stringify((it.fx||[]).map(f=>[f.op,f.a])):null;
// CR 101.4, 603.3b. Only order newly collected triggered abilities.
// Previously stacked objects, spells and activated abilities keep their positions.
function apnapSeats(start = G.active) {
  const n = G.players.length, seats = [];
  for (let j = 0; j < n; j++) {
    const k = (Math.max(0, start) + j) % n;
    if (!G.players[k].dead) seats.push(k);
  }
  return seats;
}
// cri: "whenever you commit a crime" (request 262, CR 700.13): a spell or ability of yours targets an opponent, a spell,
// ability or permanent an opponent controls or a card in an opponent's graveyard. Looked at once for each, when it waits
// on the stack with all its targets. A copy targets nothing new.
function crimes() {
  for (const it of [...G.stack]) {
    if (it.crd || it.copy) continue;
    const p = G.players[it.p];
    if (!p || !p.ai && p.tr.some(t => t.ann === it.id)) continue; // still choosing
    const foe = k => k != null && k !== p.i,
      ids = (it.fx || []).flatMap(f => f ? [...(f.tgs || []), f.tg, f.tf != null ? 'P' + f.tf : null] : []);
    const w = it.ctr ?? (it.trig ? it.it?.ctr : null);
    if (w == null && ids.every(id => id == null)) continue; // nothing is targeted (yet)
    it.crd = 1;
    if (ids.some(id => {
      if (typeof id === 'string') return foe(+id.slice(1));
      if (id == null || id < 0) return false;
      const x = where(id);
      return x && (x.z === 'bf' ? foe(x.c.c) : x.z === 'gy' && foe(x.c.o));
    }) || w != null && foe(G.stack.find(s => s.id === w)?.p)) commitCrime(p, it.it?.g ?? it.id);
  }
}
function commitCrime(p, key) {
  if (p.crk === key) return; // another step of the same ability
  p.crk = key;
  p.crT = G.turns;
  evp('cri', p);
}
function prepareStack() {
  // A skipped or declined last instruction can leave the queue without apply().
  if(G.spellEnds||G.afterChoices)sba();
  soleTarget(G.stack.at(-1));
  crimes();
  if (!G.pendingTriggers) return;
  const seats = apnapSeats(), batch = [];
  G.pendingTriggers = false;
  G.stack = G.stack.filter(it => {
    if (!it.pendingAP) return true;
    delete it.pendingAP;
    if (seats.includes(it.p)) batch.push(it);
    return false;
  });
  // Stable sort preserves each controller's chosen order. Triggers on
  // another ability triggering form the second APNAP pass.
  const rank = it => (it.it?.onTrigger ? seats.length : 0) + seats.indexOf(it.p);
  batch.sort((a,b) => rank(a) - rank(b));
  for (const it of batch) G.stack.push(it);
  // In manual mode controllers select their own resolution order.
  const choices = [];
  for (let i = 0; i < batch.length;) {
    let end = i + 1;
    while (end < batch.length && rank(batch[end]) === rank(batch[i])) end++;
    const h = batch[i].p;
    if (end > i + 1 && !G.players[h].ai && G.fullPriority?.[h]) {
      const entries = batch.slice(i, end).reverse();
      if (entries.some(x => trKey(x) !== trKey(entries[0]) || x.fx?.some(f => f.tg != null || f.tf != null)))
        choices.push({t:'trOrder', h, entries:entries.map(x => x.id)});
    }
    i = end;
  }
  G.prompts.unshift(...choices);
}
function markAbility(it) {
  bindTargets(it);
  if (it.ab) G.priorityStart = it.p;
  else { it.pendingAP = true; G.pendingTriggers = true; }
  return it;
}

// CR 117.3–4. A window belongs to a single visit to the top of the stack.
// Passing on X before a response never passes on X after that response.
function manualCombatStop(p,cs){
  const t={t:'stp',p:p.i,k:4,afterStack:true,cs};
  openWindow(t);
  if(t.w.length)G.tasks.unshift(t);
}
function combatResponders(start){
  return apnapSeats(start).filter(k=>!G.players[k].ai&&(G.fullPriority?.[k]||canAnswer(G.players[k])));
}
// "Pass for this combat" (G.cpass) ends for seat k when a spell, an activated ability or a targeted trigger is put on the
// stack. Triggers without a target, and k's own triggers, are nothing new to k: they resolve without asking again.
const combatNews = (it, k) => !it.trig || !!it.ab ||
  it.p !== k && (it.fx || []).some(f => f.tg != null || f.tgs || f.tf != null);
const passesCombat = k => !!G.cpass?.[k]; // G.cpass goes when the combat is over
function priorityWindow(it) {
  if (G.priority && G.priority.id === it.id) return G.priority;
  for (const k in G.cpass) if (combatNews(it, +k)) delete G.cpass[k];
  const start = G.priorityStart ?? (it.trig && !it.ab || it.copy ? G.active : it.p);
  delete G.priorityStart;
  const seat = apnapSeats(start)[0];
  const stop = G.tasks[0];
  if (stop?.t === 'stp' && stop.w) {
    // An action during an empty-stack stop invalidates earlier passes.
    openWindow(stop);
  }
  delete it.okh;
  delete it.hold;
  delete it.mw;
  delete it.mwe;
  delete it.mwt;
  if (!it.grouped) delete it.mwx;
  return G.priority = { id: it.id, seat, passed: [], seq: G.prioritySeq = (G.prioritySeq || 0) + 1 };
}
function passStack(seat) {
  const it = G.stack.at(-1), w = G.priority;
  if (!it || !w || w.id !== it.id || w.seat !== seat || w.passed.includes(seat)) return false;
  w.passed.push(seat);
  w.seat = nextP(seat);
  w.wait = null;
  delete it.hold;
  delete it.mw;
  delete it.mwe;
  delete it.mwt;
  return true;
}
function momentOpen(it) {
  const w = G.priority;
  return !!w && w.id === it.id && w.wait === 'moment' && it.mw?.[0] === w.seat &&
    !G.players[w.seat].ai && !G.players[w.seat].dead;
}
function offerMoment(it, seat, available) {
  if (it.grouped || !(it.trig || G.net) || it.p === seat || !G.mom?.[seat] || !available()) return false;
  const key = trKey(it);
  if (key) for (let j = G.stack.length - 2; j >= 0; j--) {
    const s = G.stack[j];
    if (trKey(s) !== key) break;
    s.grouped = true;
  }
  it.mw = [seat];
  return true;
}
// CR 733.4. Prove a closed token loop from a live source and an actual
// token produced on the previous pass. Additional rule text, intervening
// triggers and optional actions disqualify this proof. A limit is never a draw.
function forcedTokenLoop(it){
  if(!it.trig||it.ab||it.copy||it.rest?.length||it.fx?.length!==1||G.prompts.length||
     G.players.some(p=>p.tr.length)||G.layers?.limb==null)return false;
  const f=it.fx[0],source=byId(it.c.id),token=byId(it.it?.subj?.id);
  if(!source||source.c!==it.p||card(source).n!=='Sporemound'||!token||token.c!==it.p||
     token.t!==+f.a[1]||TOK[token.t]?.n!=='Saproling'||!card(token).land||!card(token).limb)return false;
  if(f.op!=='O'||f.tr!=='n'||f.flt!=='Land'||f.a[0]!=='1'||f.a[2]!=='Y'||f.pay||f.cnd||f.m)return false;
  if(!card(source).fx.some(g=>g.tr==='n'&&g.op==='O'&&g.flt==='Land'&&!g.pay&&!g.cnd&&g.a.join()===f.a.join()))return false;
  return all().every(i=>!i.gx?.length&&(i===source||!card(i).fx.length))&&
    G.players.every(q=>!q.gy.some(i=>card(i).gR));
}
function stackRound(it) {
  const forced=forcedTokenLoop(it);
  const w = priorityWindow(it);
  for (const k of apnapSeats(w.seat)) {
    if (w.passed.includes(k)) continue;
    const player = G.players[k];
    w.seat = k;
    if (player.ai) {
      if (!splitSecondActive() && (k === it.p ? aiKopie(it) : aiCounter(it, player))) return 'action';
    } else if (!passesCombat(k)) {
      // Share the probe only during this seat's uninterrupted decision.
      // A mana payment or a different stack target can change the next one.
      let answer;
      const available=()=>answer??=canAnswer(player);
      if (forced || G.fullPriority?.[k] || needMe(it, k, available)) return w.wait = 'stack';
      if (offerMoment(it, k, available)) return w.wait = 'moment';
    }
    passStack(k);
  }
  return 'resolve';
}
/* maximum hand size: 7; N:M none (N:M,A for every player); N:mhs,+N/-N/=N yours; N:mhs,-N,O each opponent's */
function hsMax(p){let n=7,set=null;for(const q of G.players)for(const i of withEm(q))for(const f of card(i).fx){if(f.tr!=='N'||f.cnd&&(f.op==='M'||f.op==='mhs')&&!cond(f.cnd,q,i))continue;const me=q===p;if(f.op==='M'&&(me||f.a[0]==='A'))return Infinity;if(f.op==='mhs'&&(f.a[1]==='O'?!me:f.a[1]==='J'?i.chp===p.i:me)){const v=f.a[0];if(v[0]==='=')set=+v.slice(1);else n+=+v}}return Math.max(0,set??n)}
// Checkpoint real table steps only. AI simulations use advance() directly.
// A failed automatic step pauses the table. Reject a bad command without
// letting one player's input lock the other seats out of the game.
function tableStep(run, command = false, action = null) {
  if (G.fault) return 'paused';
  if(G.prompts[0]?.t==='rulePick')return command?'Decision pending.':'prompt';
  const before = structuredClone(G);
  const outer=decisionFrame;
  const tape=G.ruleReplay||{answers:[],random:[],action:action&&structuredClone(action)};
  delete G.ruleReplay;
  const frame=decisionFrame={tape,index:0,draw:0};
  try {
    return run();
  } catch (error) {
    const interruptedStep=G.step;
    G = before;
    if(error===pendingRule&&frame.pending){
      const {sig,...choice}=frame.pending;
      if(interruptedStep)choice.step=interruptedStep;
      G.ruleReplay={...tape,sig};
      G.ruleSeq=(G.ruleSeq||0)+1;
      G.prompts.unshift({t:'rulePick',seq:G.ruleSeq,...choice});
      return command?'':'prompt';
    }
    const id = 'E-' + Date.now().toString(36);
    console.error('Game step failed', id, error);
    if (command) return 'Action rejected. State restored (' + id + ').';
    G.fault = id;
    return 'paused';
  } finally {decisionFrame=outer}
}
// runs until it's your turn or you have to decide
function advance(max=1e5){
  while(max-->0){
    if(G.over)return'over';
    if(G.fault)return'paused';
    if(G.prompts.length&&!(G.prompts[0].t==='block'&&G.stack.length)){ // prompts that can't be fulfilled (e.g. a second sacrifice without a creature) are dropped
      const P=G.prompts[0],p=G.players[P.h??0],n=P.t==='sac'?p.bf.filter(i=>matches(i,P.ts)&&!unsacrificed(i)&&(!P.flt||fit(i,P.flt,p))).length:P.t==='keep'?p.bf.filter(i=>matches(i,P.ts)).length:'due shock'.includes(P.t)?(P.lose||byId(P.id)?1:0):'tax bra'.includes(P.t)?99:P.t==='disc'||P.t==='bottom'||P.t==='top'?p.hand.length:P.t==='block'&&!G.cb?.atks.some(a=>a.def===(P.h??0))?0:99;
      if(!n){G.prompts.shift();continue}if(P.n>n&&'disc sac bottom top keep'.includes(P.t))P.n=n;return'prompt'}
    prepareStack();
    if (G.prompts[0]?.t === 'trOrder') return 'prompt';
    const it = G.stack.at(-1);
    if (it) {
      if (!it.ok) {
        const result = stackRound(it);
        if (result === 'action') continue;
        if (result !== 'resolve') return result;
      }
      // "Unless its controller pays" is a choice during resolution,
      // not a response that can consume the counterspell early.
      const own = it.trig && it.fx?.[0]?.op === 'C' && !it.fx[0].m && it.it?.ctr != null ? it.fx[0] : null;
      const price = own ? own.a[1] && num(own.a[1], G.players[it.p], {...it.it, id:it.c.id}) : it.un;
      const target = price && G.stack.find(x => x.id === (own ? it.it.ctr : it.ctr));
      if (target && !it.paymentAsked && !G.players[target.p].ai && !G.players[target.p].dead) {
        it.paymentAsked = true;
        G.prompts.unshift({t:'counterPay', h:target.p, cost:price, entry:it.id});
        return 'prompt';
      }
      G.priority = null;
      delete G.priorityStart;
      if(forcedTokenLoop(it)){
        G.over={win:false,draw:true,w:-1,why:'Mandatory loop: Sporemound and Life and Limb.'};
        log(-1,G.over.why);return 'over';
      }
      const size = G.stack.length;
      resolve();
      // Budget only a growing/non-shrinking chain. Never erase pending objects.
      G.chainSteps = G.stack.length < size ? 0 : (G.chainSteps || 0) + 1;
      if (G.chainSteps >= 1000) {
        G.fault = 'chain-' + G.ev;
        return 'paused';
      }
      if (G.stack.length) G.priorityStart = G.active;
      else if (!G.over && G.tasks[0]?.t !== 'stp' && G.fullPriority) {
        const w = apnapSeats().filter(k => !G.players[k].ai && G.fullPriority[k]);
        if (w.length) G.tasks.unshift({t:'stp', p:w[0], w, afterStack:true});
      }
      continue;
    }
    G.priority = null;
    delete G.priorityStart;
    if (G.tasks[0]?.afterStack) {
      const t = G.tasks[0];
      if (settleWindow(t).length) return 'stop';
      G.tasks.shift();
    }
    if(G.mine)return'main';
    const t=G.tasks.shift();G.ev=(G.ev||0)+1;
    if(!t){G.tasks.push(nextTurn());continue}
    const p=G.players[t.p??G.active];
    if(p.dead&&t.t!=='next'){if(t.t==='turn'){if(!t.x)G.ord=t.p;G.tasks.unshift(nextTurn())}continue}
    switch(t.t){
      case'turn':startTurn(p,t.x);if(p.dead)break;G.tasks.unshift(...(p.ai?[{t:'upk',p:p.i,n:0}]:[]),{t:'stp',k:1,p:p.i},{t:'t2',p:p.i});break;
      case'upk':if(t.n<4&&aiUpkeep(p))G.tasks.unshift({t:'upk',p:p.i,n:t.n+1});break;
      case'stp':if(!t.bw&&!t.afterStack&&!G.inCleanup&&[3,5].includes(t.k))G.step=t.k===3?'precombatMain':'postcombatMain';if(settleWindow(t).length){G.tasks.unshift(t);return'stop'}break;
      case'mine':G.mine=p.i+1;break;
      case'decl':if(G.active===p.i&&!G.cb){const A=(t.A||[]).filter(a=>{const i=byId(a.id);return i&&i.c===p.i&&!i.tap&&G.players[a.def]&&!G.players[a.def].dead});if(A.length)declare(p,A);else G.mine=p.i+1}break;
      case't2':{
        const drawn=drawStep(p);
        G.tasks.unshift({t:'firstMain',p:p.i});
        if(drawn)G.tasks.unshift({t:'stp',k:2,p:p.i});
        break;
      }
      case'firstMain':firstMain(p);if(p.dead)break;if(p.ai)G.tasks.unshift({t:'main',p:p.i,n:0},{t:'stp',k:3,p:p.i},{t:'attack',p:p.i},{t:'main',p:p.i,n:0,m2:1},{t:'stp',k:5,p:p.i},{t:'end',p:p.i});else G.tasks.unshift({t:'mine',p:p.i},{t:'end',p:p.i});break;
      case'main':if(t.m2)main2(p);if(t.n<14&&aiAct(p))G.tasks.unshift({t:'main',p:p.i,n:t.n+1});break;
      case'attack':G.step='beginCombat';emptyMana();aiSaddle(p);combatBegins(p);G.tasks.unshift({t:'attack2',p:p.i});break;
      case'attack2':G.step='declareAttackers';aiAttack(p);break;
      case'atkwin':if(G.cb)aiInstants('atk');break;
      // 508-510: after blockers are declared (and after first-strike damage) every player gets priority before damage.
      // Computer opponents may use removal; each human who can answer gets a stop, in turn order from the attacker.
      case'bwin':{
        if(!G.cb)break;
        aiInstants('atk');
        if(!G.cb)break;
        G.tasks.unshift({t:'stp',k:4,p:G.cb.p,bw:t.fs?2:1,cs:2});
        break;
      }
      case'block':if(!G.cb)break;G.step='declareBlockers';emptyMana();for(const d of new Set(G.cb.atks.map(a=>a.def))){const q=G.players[d];if(q.ai)aiBlock(q);else if(!q.dead&&(G.fullPriority?.[d]||hasBlockChoice(q)))G.prompts.push({t:'block',h:d})}break;
      case'nj':blReq();if(G.cb)G.cb.blk=1;if(G.cb){const q=G.players[G.cb.p];if(q.ai){aiNinja(q);aiSneak(q)}else if(njOpts(q).length)G.prompts.push({t:'nj',h:q.i})}break;
      case'dmg':if(G.cb&&!t.b&&!t.u){const n=unbl();fixBlocks(G.cb);if(n){G.tasks.unshift({t:'dmg',u:1});break}}if(G.cb&&!t.b&&Object.values(G.cb.bl).some(b=>b.length)){blocked();G.tasks.unshift({t:'dmg',b:1});break}if(G.cb&&!t.w&&!t.f){G.tasks.unshift({t:'bwin'},{t:'dmg',b:1,u:1,w:1});break} // blocking triggers first, then the window
        if(!t.f&&G.cb&&[...G.cb.atks.map(a=>a.id),...Object.values(G.cb.bl).flat()].some(id=>{const i=byId(id);return i&&(has(i,'1')||has(i,'2'))})){emptyMana();combatDmg([1]);if(G.cb&&!G.over){G.tasks.unshift({t:'bwin',fs:1},{t:'dmg',b:1,u:1,w:1,f:1});break}}
        emptyMana();combatDmg([2],true);
        G.tasks.unshift({t:'combatEnd',p:p.i},{t:'combatDone',p:p.i});
        manualCombatStop(p,4);break;
      case'combatEnd':finishCombatStep();manualCombatStop(p);break;
      case'combatDone':
        delete G.cpass;delete G.cstop;
        if(!G.xc)main2(p);
        if(!p.ai&&!p.dead)G.mine=p.i+1;
        break;
      case'end':G.step='end';emptyMana();G.bc=0;if(p.ai&&p.bf.some(i=>i.eot&&val(i)>1.5))for(const i of[...p.bf]){const f=abils(i).find(f=>f.op==='et'),a=f&&abil(p,i,f);if(a){payAbil(p,i,a);apply(f,p,i);break}}
        if(G.ett){G.ett=0;G.tasks.unshift({t:'end2',p:p.i});break}
        for(const i of all())if(i.eot){if(i.eot==='s')sacr(i);else{const z=i.eot,id=i.id;i.eot=null;move(i,z==='h'?'hand':'ex',{force:1});if(z==='w'){const w=where(id);if(w?.z==='ex'){w.c.xp={p:w.c.o,t:null};log(w.c.o,`${card(w.c).n} goes to exile and can be cast from there (warp).`,'q')}}}}
        runEndStep();
        for(const z of(G.ez||[]).splice(0)){const q=G.players[z.p];if(!q.dead)apply(z.f,q,z.src,undefined,{g:G.nid++})}
        for(const b of(G.blk||[]).splice(0)){const w=where(b.id);if(w?.z==='ex'||w?.z==='gy'){const x=move(w.c,'bf',{c:b.c,...(b.tap?{tap:1}:{})});if(x)etb(x)}}
        phase('z',p);if(G.mon===p.i)draw(p,1);if(p.nec){draw(p,p.nec);p.nec=0}G.tasks.unshift({t:'stp',k:6,p:p.i},{t:'ei',n:0},{t:'end2',p:p.i});break;
      case'ei':if(!p.dead&&aiInstants('end')&&t.n<5)G.tasks.unshift({t:'ei',n:t.n+1});break;
      case'end2':{
        G.step='cleanup';
        emptyMana();
        cleanupSacrifices();
        const L=hsMax(p);
        if(p.hand.length>L){
          if(!p.ai){
            G.cleanupDiscard=p.i+1;
            G.prompts.push({t:'disc',h:p.i,n:p.hand.length-L,cleanup:true,s:'Hand size limit'});
            break;
          }
          while(p.hand.length>L)move(worst(p),'gy');
        }
        finishCleanup(p);break;
      }
    }
    sba();
  }
  return'limit';
}
if(typeof module!=='undefined')module.exports={counterKinds,moveAim,counterAim,recountAim,seesDown,canTurnUp,turnUp,turnDown,canTurnDown,downWorth,schad,aiCycle,aiSneak,openAb,abilsFor,nextTurn,mayAim,ucnt,cleanupSacrifices,abilityUsed,mate,topShown,aim,dynF,hasFlash,prot,nay,ctrOk,canCounter,hsMax,forbid,extras,doPay,counterIt,tableStep,answerRule,textDecision,cleanup,HIDK,undyRet,canAnswer,CTY,blReq,combatDmg,atkW,kampfV,mbN,declare,auraHost,fit,withPay,vtpRun,vtpAI,devour,devoured,mirPay,njOpts,ninja,aiNinja,unbl,num,draw,darf,cyc,madGy,umbra,dmgEv,noteHit,runEndStep,drawStep,venture,takeIni,blocked,voteCast,voteRun,goaders,mustAtk,goadDefs,aiAttack,pickAtk,startTurn,strike,sba,playLand,altOf,xpL,tapMana,avail,feePlan,cnt,allC,put,take,rawC,putP,ctN,sim:(...a)=>sim(...a),evalS:p=>evalS(p),moves:(...a)=>moves(...a),get NS(){return NS},KV,get KP(){return KP},gyAb,gyLand,topOk,main2,addL,cond,pool,canBlock,exOk,wardOf,landMax,parseFx,hurtCr2:hurtCr,addc,mkCard,loadTok,tokIx,parseCost,norm,loadDB,DB,TOK,NAMES,find,parseDeck,setCmd,suggest,newGame,advance,get G(){return G},set G(x){G=x},set RND(f){RND=f},get HU(){return HU},set HU(x){HU=x},needMe,soleTarget,stopSeats,stopNow,momentOpen,card,pow,tou,has,tapMana,planPay,costOf,abilityCost,withCountered,dnSet,total,sources,cast,canCast,board,threat,resolve,imp,val,where,byId,etb,move,declare,apply,abil,abils,payAbil,queue,gyCast,attach,gain,hurt,sacr,info,token,attackDuty,minBlk,combatPower,attackCosts,evp,hurtCr,unearth,canAtk,gyInfo,aiAct,aiUpkeep};
