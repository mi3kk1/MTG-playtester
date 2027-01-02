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
// what the engine asks for often about the effects of a card; also for a copy with more abilities (copyView)
function fxFlags(c){
  c.stg=c.fx.some(f=>f.tr==='st');c.qn=c.fx.find(f=>f.op==='qn')?.a[0];c.cbR=c.fx.some(f=>f.tr==='N'&&/^(?:atd|bld|ubd|mnb|atcs|atw|blw)$/.test(f.op));c.naG=c.fx.some(f=>f.op==='nao');c.tdG=c.fx.some(f=>f.op==='tdm');c.mbG=c.fx.some(f=>f.op==='mbg');c.gdS=c.fx.some(f=>f.op==='gds');c.wo=c.fx.some(f=>f.tr==='xat'||f.tr==='xun');c.tcr=c.fx.some(f=>f.op==='tcr');c.ecp=c.fx.some(f=>f.op==='ecp'&&f.tr==='N');c.ecw=c.fx.some(f=>f.op==='ecw'&&f.tr==='N');c.xtr=c.fx.some(f=>f.op==='xtr');c.itc=c.fx.some(f=>f.op==='itc');c.tty=c.fx.some(f=>f.op==='tty'&&f.tr==='N');c.bea=c.fx.some(f=>f.op==='bea');c.ban=c.fx.some(f=>f.op==='ncz'||f.op==='ncv'||f.op==='cst'||f.op==='enb');c.lnk=c.fx.some(f=>f.tr==='N'&&/^(xps|xab|xsz|xnc)$/.test(f.op));c.dxc=c.fx.some(f=>f.op==='dxc'&&f.tr==='N');c.cpy=c.fx.some(f=>f.op==='cpy'||f.op==='epl'&&f.a.some(x=>/(^|&&|\^)cpy\b/.test(x)));c.xg=c.fx.some(f=>f.tr==='tmA'||f.tr==='N'&&(f.op==='g'||f.op==='mrp'));c.dxb=c.fx.some(f=>f.op==='dxb'&&f.tr==='N');c.blm=c.fx.some(f=>f.op==='blm');c.nya=c.fx.some(f=>f.op==='nya'&&f.tr==='N');c.fcs=c.fx.some(f=>f.op==='fcs');c.srule=c.fx.some(f=>f.op==='sno'||f.op==='sft'||f.op==='sag');c.dwr=c.fx.some(f=>f.op==='dwr'||f.op==='mxd');c.nbt=c.fx.some(f=>f.op==='nbt');c.aT=c.fx.some(f=>f.op==='tdb'||f.op==='tkx');c.rdr=c.fx.some(f=>f.op==='rdr'&&f.tr==='N');c.aP=c.fx.some(f=>f.tr==='pc'||f.tr==='pco'||f.tr==='pcs');c.aB=c.fx.some(f=>/^(?:btA|bt1|ddA|bkA|tmA)$/.test(f.tr));c.aM=c.fx.some(f=>f.op==='cm');c.aH=c.fx.some(f=>f.tr==='H'||f.tr==='Hc');c.aD=c.fx.some(f=>f.op==='sd');c.aLb=c.fx.some(f=>f.tr==='lA');c.aWth=c.fx.some(f=>f.tr==='N'&&f.op==='wth');c.aO=c.fx.some(f=>/^(?:HO|hY|hpY|pds)$/.test(f.tr));c.gR=c.fx.some(f=>f.op==='bre'&&!/^[ag]/.test(f.tr)||f.tr!=='N'&&fromGY(f));c.aG=c.fx.some(f=>f.tr==='N'&&f.op==='N'&&fromGY(f));c.gE=c.fx.some(f=>/^(pg[AOY]|lgE)$/.test(f.tr));c.gT=c.fx.some(f=>f.tr==='N'&&f.op==='gt');c.nC=c.fx.some(f=>f.tr==='N'&&f.op==='ncat');c.dxA=c.fx.some(f=>f.tr==='N'&&f.op==='dxi'&&f.a[0]==='A');c.aL=c.fx.find(f=>f.op==='los')?.a[0];c.alo=c.fx.find(f=>f.op==='alo'&&f.tr==='N')?.a[0]||'';c.gd=c.fx.find(f=>f.op==='god')?.a;c.aN=c.fx.some(f=>f.tr==='N'&&(f.op==='N'||f.op==='bs'||f.op==='coa'));c.eq=c.fx.some(f=>f.op==='at');
}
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
  c.cr=t.includes('Creature');if(c.cr)for(const x of(t.split('Creature ')[1]||'').replace(/^— /,'').split(' '))if(x&&!nonCreatureTypes.has(x))CTY.add(x);
  // creature types that are only on what something becomes (Blinkmoth)
  for(const f of c.fx)if(f.op==='an'||f.op==='bcr')for(const x of(f.a[f.op==='an'?2:3]||'').replace('=','').split(' '))if(/^[A-Z][a-z]+/.test(x)&&!nonCreatureTypes.has(x))CTY.add(x);
  c.chg=c.fx.some(f=>f.tr==='N'&&f.op==='chg');c.land=/\bLand\b/.test(t);c.inst=t.includes('Instant');c.sorc=t.includes('Sorcery');
  c.perm=!c.inst&&!c.sorc;c.emn=/[?&>]emi[&:~]/.test(fx);c.chc=c.fx.some(f=>f.op==='chooseColor'&&f.tr==='N')&&/chcol|chltr|N:isc/.test(fx);c.aura=/\bAura\b/.test(t);fxFlags(c);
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

