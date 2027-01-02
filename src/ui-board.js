// Part of the interface, inserted by the build into ui.js at /*BOARD*/ (order: src/ui-parts.js). Table: choices, arrows between related cards, card building blocks, detail area and main button.
// ---------- Table ----------
const bad=k=>k==='bad'||k==='dead'?'bad':k==='turn'?'turn':k==='q'?'q':'';
const isPl=f=>f.op==='pil'&&f.a[0]==='T'||f.op==='lkd'&&f.a[0]==='P'||['xfc','xpl','xcn','hcf','rch','hnd','gdc','dhd','vil','sch'].includes(f.op)&&/^s?T/.test(f.a[0])||f.op==='dnt'&&f.a[1]==='T'||f.op==='lookHand'||f.op==='ru'&&/^T/.test(f.a[0])||f.op==='apc'&&/^T/.test(f.a[2])||f.op==='shuffleGY'&&f.a[0]==='T'||('LEQI'.includes(f.op)&&f.a[WI[f.op]]==='T')||(f.op==='G'&&!'AOYU1'.includes(f.a[0]))||(f.op==='at'&&f.a[0]==='P')||f.op==='D'&&f.a[1]==='T'||f.op==='H'&&f.a[1]==='T'||f.op==='O'&&f.a[2]==='T'||f.op==='P'&&f.a[1]==='G'||f.op==='xp'&&f.a[1]==='T'||f.op==='gwk'||f.op==='rsk'||f.op==='cgh'||f.op==='obs'||f.op==='rwt'||f.op==='ncO'&&f.a[0]==='T'||aimsAtPlayer(f)||f.op==='frp'&&f.a[1]==='T'||f.op==='spm'&&f.a[2]==='T'||f.op==='emb'&&f.a[1]==='T';
const isGy=f=>(f.op==='J'&&f.a[0]!=='9'&&f.a[1]!=='E')||(f.op==='h'&&f.a[0]!=='all'&&f.a[4]!=='o')||f.op==='zg'||(f.op==='G'&&f.a[0]==='1');
// a player can be the target, perhaps next to permanents
const aimsSeat=f=>isPl(f)||(f.op==='K'||f.op==='pvn')&&f.a[0].includes('f')||counterPlayers(f);
const TG=new Set(['bcr','rol','tup','tdn','pil','lkd','itr','cdm','tgp','wt','lac','xse','zfk','nrt','sux','bpt','nby','mbk','nbs','lkw','bku','swp','vtc','tou','pvn','sdt','nbl','dpw','wkt','mva','K','S','t','k','F','ut','pa','pl','at','fz','shc','hi','pc','mc','rfc','rt','cln','cp','bru','bcp','dnt','nbk','swc','eqa','mco','cn','mvc','rca','eck','pcs','cbt']);
const needT=f=>((f.op==='mvc'?moveTargets(f)>0:['rca','eck'].includes(f.op)?f.a[0][0]==='T':f.op==='pcs'||f.op==='cbt'?f.a[1]==='T':0)||(f.op==='anv'||f.op==='ana'||f.op==='rg'||f.op==='gd')&&f.a[0]==='T')||(TG.has(f.op)&&!['mvc','rca','eck','pcs','cbt'].includes(f.op)&&!(f.op==='cp'&&f.a[0]==='S')&&!(f.op==='pc'&&f.a[1]==='S')&&!(f.op==='eqa'&&FIXED.test(f.a[0])&&FIXED.test(f.a[1]))&&!(f.op==='swp'&&f.a[0]==='S')&&!(f.op==='pvn'&&/^[SY]$/.test(f.a[0]))&&!(f.op==='bcr'&&f.a[0][0]!=='T')&&!(f.op==='rol'&&f.a[1]!=='T')&&!(/^(tup|itr|lkd)$/.test(f.op)&&f.a[0]!=='T')&&!(f.op==='tdn'&&!/^[T*]$/.test(f.a[0]))&&!(f.op==='pil'&&f.a[0]!=='c')&&!(f.op==='bcp'&&(f.a[4]||'')[0]==='J')&&!(f.op==='dnt'&&f.a[0]!=='T')&&!(f.op==='nbk'&&f.a[1]!=='T')&&!(f.op==='cn'&&f.a[1]!=='T')&&!(f.op==='cp'&&/^(F|J|Jx|Z|V|E)$/.test(f.a[0]))&&!(f.op==='fz'&&f.a[0]==='m')&&!(f.op==='lkw'&&/^[SZXA]$/.test(f.a[1]||''))&&!(f.op==='rfc'&&f.a[0]==='S')&&!(f.op==='zfk'&&f.a[0]!=='T')&&!(f.op==='xse'&&f.a[0]!=='T')&&!(f.op==='bpt'&&f.a[2]!=='T'))||(f.op==='p'&&(!f.a[3]||f.a[3]==='*'))||isGy(f)||isPl(f)||ctWho(f)==='T'||(f.op==='cn'&&f.a[1]==='T')||(f.op==='e'&&f.a[0]==='1');
const cr0=i=>card(i).cr&&(i.c===HU||!has(i,'X'));
const rtOf=()=>{const y=[...G.stack].reverse().find(s=>s.p&&(s.fx||[]).filter(g=>g.tg!=null||g.tf!=null).length===1);return y&&y.fx.find(g=>g.tg!=null||g.tf!=null)};
// the target is chosen for a spell that is being cast, not for an ability or a copy
const castTarget=t=>!!t&&(t.ann!=null||t.f?.tr==='S')&&!G.stack.find(s=>s.id===t.ann)?.copy;
// the creature that F,Z… lets fight or deal its damage: the target of the part before it
const firstTarget=t=>t?.ann!=null?(G.stack.find(s=>s.id===t.ann)?.fx||[]).filter(o=>o.ax<t.f.ax&&o.tg!=null).at(-1)?.tg:cxo(t?.it).tg?.id;
const okT=(i,f=U.mode?.f,t=U.mode?.t)=>{const p=G.players[HU];if(!f)return false;if(U.mode?.st==='me')return i.c===HU&&(f.op==='mc'?allC(i)>0:card(i).cr&&fit(i,f.a[1],p));
  if(aimedBefore(t).includes(i.id))return false; // "another target"
  if(f.op==='vtc')return i.c!==+f.a[1]&&fit(i,f.a[2],G.players[+f.a[1]]);
  const chosen=f.op==='cln'&&f.a[2]!=='t'; // a Clone doesn't target: protection, hexproof and ward don't matter
  if(t?.src&&!chosen&&prot(i,t.src))return false;if(i.c!==HU&&f.op!=='ut'&&!chosen&&!wardPay(p,i.id,1,castTarget(t)))return false;
  if(f.op==='swc')return(i.c===HU||!has(i,'X'))&&i.id!==(f.a[0]==='S'?t?.s:null)&&(swapFits(p,swapFor(f,t?.s),i,1)||f.a[0]!=='S'&&swapFits(p,swapFor(f,t?.s),i,0));
  if(f.op==='mvc'){const g=moveFor(f,t?.s);return(i.c===HU||!has(i,'X'))&&(f.a[0]==='T'&&moveSide(p,g,i,0)||f.a[1]==='T'&&moveSide(p,g,i,1))}
  if(f.op==='cbt')return(i.c===HU||!has(i,'X'))&&orderFits(p,f,i,{...t?.it,id:t?.s});
  if(f.op==='rca'||f.op==='eck')return(i.c===HU||!has(i,'X'))&&counterTarget(p,f,i);
  if(f.op==='pcs')return(i.c===HU||!has(i,'X'))&&fit(i,f.a[2]||'Creature',p);
  if(f.op==='eqa')return attachPick(p,f,i,{...t?.it,id:t?.s});
  switch(f.op){case'bcr':return becomesFit(p,f,i);case'rol':return roleTarget(p,f,i,{...t?.it,id:t?.s});case'tup':return i.vr==='fd'&&(!f.a[1]||fit(i,f.a[1],p))&&(i.c===HU||!has(i,'X'));case'tdn':return downFits(p,f,i);case'pil':return card(i).cr&&fit(i,'nontoken.own',p)&&(i.c===HU||!has(i,'X'));case'lkd':return i.vr==='fd'&&(i.c===HU||!has(i,'X'));case'itr':return i.c===HU&&isIncubator(i);case'bpt':return card(i).cr&&(!f.a[3]||fit(i,f.a[3],p));case'tgp':return grantTarget(p,f,i,t?.s);case'cdm':return i.c===HU&&cr0(i)&&fit(i,f.a[0]||'Creature',p);case'wt':return matches(i,f.a[4]||'c')&&(!f.a[5]||fit(i,f.a[5],p))&&(i.c===HU||!has(i,'X'))&&(f.a[0]!=='p'||card(i).cr)&&(f.a[0]!=='s'||i.c!==HU);case'pvn':return matches(i,f.a[0])&&(!f.a[2]||fit(i,f.a[2],p))&&(i.c===HU||!has(i,'X'));case'K':return matches(i,f.a[0])&&(i.c===HU||!has(i,'X'))&&!(f.a[5]==='O'&&i.c===HU)&&!(f.a[5]==='Y'&&i.c!==HU)&&(!f.a[4]||fit(i,dynF(f.a[4],p,{...t?.it,id:t?.s}),p))&&!(f.a[3]&&[...f.a[3]].some(x=>card(i).col.includes(x)));
  case'S':return matches(i,f.a[0])&&!has(i,'X')&&i.c!==HU&&(!f.a[2]||fit(i,dynF(f.a[2],p,{...t?.it,id:t?.s}),p));case't':return matches(i,f.a[0])&&!(f.a[2]==='eo'&&i.c===HU)&&(!f.a[1]||fit(i,f.a[1],p))&&(i.c===HU||!has(i,'X'));case'tou':return matches(i,f.a[0])&&(i.c===HU||!has(i,'X'));case'fz':return f.a[1]?fit(i,f.a[1],p)&&(i.c===HU||!has(i,'X')):i.c!==HU&&cr0(i);case'at':{const s=t&&(byId(t.s)||t.src);if(s&&!canHold(i,s,p)||i.c!==HU&&has(i,'X'))return false;return f.a[2]?i.id!==t?.s:f.a[0]==='l'||f.a[0]==='L'?card(i).land:/^(leg$|=)/.test(f.a[0]||'')?i.c===HU&&card(i).cr&&i.id!==t?.s&&equipFits(f,i,p):f.a[0]==='pir'?i.c===HU&&card(i).cr&&card(i).t.includes('Pirate'):f.a[0]!=='P'&&(f.a[1]?matches(i,f.a[1]):card(i).cr)&&(i.c===HU||!has(i,'X'))&&i.id!==t?.s&&!(i.c!==HU&&t&&(byId(t.s)||t.src)&&card(byId(t.s)||t.src).t.includes('Equipment'))}
  case'cn':return cr0(i)&&i.c===HU&&(!f.a[2]||fit(i,f.a[2],p));
  case'nbk':return cr0(i)&&(!f.a[4]||fit(i,f.a[4],p))&&(!f.a[5]||(f.a[5]==='Y')===(i.c===HU));case'F':return(cr0(i)||(/[PB]/.test(f.a[6]||'')&&card(i).loy!=null||f.a[6]==='B'&&card(i).bat)&&(i.c===HU||!has(i,'X')))&&i.id!==(f.a[0]==='Z'?firstTarget(t):null)&&(!f.a[5]||fit(i,f.a[5],p))&&i.id!==(f.a[0]==='J'?t?.it?.subj?.id:null)&&(f.a[4]?i.id!==(f.me??t?.s)&&(f.a[4]==='A'||i.c===HU):i.c!==HU);case'ut':return (i.c===HU||(!has(i,'X')&&wardPay(p,i.id,1)))&&fit(i,f.a[0],p);case'mco':return(i.c===HU||!has(i,'X'))&&fit(i,f.a[1]||'Creature',p);case'cp':return(f.a[0]==='A'||i.c===HU)&&fit(i,f.a[1],p)&&i.id!==t?.s;case'bru':return i.c===HU&&isTok(i);case'anv':return i.c===HU&&fit(i,f.a[1]||'Vehicle',p)&&i.id!==(f.tr[0]==='a'&&f.a[1]!=='Vehicle'?null:t?.s);case'ana':return(i.c===HU||f.a[6]==='a')&&fit(i,f.a[1],p)&&!card(i).cr;case'sdt':return i.c===HU&&card(i).fx.some(g=>g.op==='sdl');case'nbl':return cr0(i)&&!(f.a[2]==='O'&&i.c===HU);case'nby':return(/^c?$/.test(f.a[0]||'')?cr0(i):matches(i,f.a[0])&&(i.c===HU||!has(i,'X')))&&(!f.a[1]||fit(i,f.a[1],p));case'nbs':return cr0(i)&&(!f.a[0]||fit(i,f.a[0],p));case'mbk':return cr0(i)&&(!f.a[2]||fit(i,f.a[2],p))&&i.id!==(f.a[0]==='J'?t?.it?.subj?.id:null);case'lkw':case'bpt':case'nrt':case'lac':return cr0(i);case'zfk':return cr0(i)&&i.c===HU&&i.id!==t?.s;case'xse':return card(i).cr&&i.c===HU;case'dpw':case'rng':return card(i).cr&&i.c===HU;case'wkt':return card(i).cr&&i.c===(t?.it?.def??-1)&&!has(i,'X');case'mva':return card(i).cr&&i.c===HU&&i.id!==t?.s;case'p':if(f.a[4]&&!fit(i,f.a[4],p))return false;if(f.a[3]==='*')return i.c===HU;return cr0(i);case'shc':return f.tr==='S'?cr0(i):card(i).cr&&i.c===HU;case'rg':return(i.c===HU||!has(i,'X'))&&fit(i,f.a[1]||'Creature',p)&&!(f.a[2]==='o'&&i.id===t?.s);case'gd':return cr0(i)&&i.c!==HU&&(!f.a[1]||fit(i,f.a[1],p));case'P':case'ct':case'dbc':{const F=f.op==='P'?f.a[2]:f.op==='ct'?f.a[3]:f.a[1],h=f.op==='P'&&f.a[0][0]==='-'||f.op==='ct'&&f.a[0]==='stun',side=f.op==='P'?f.a[5]:f.op==='ct'?f.a[4]:'';return(h?cr0(i):ctOn(i,F)&&(i.c===HU?side!=='O':side&&!has(i,'X')))&&(!F||fit(i,dynF(F,p,{...t?.it,id:t?.s}),p))}case'hi':case'pc':case'cn':return card(i).cr&&i.c===HU;case'swp':return cr0(i);case'bku':return card(i).cr;
  case'k':return(f.a[1]?fit(i,f.a[1],p):card(i).land)&&i.c===HU&&(f.a[3]!=='o'||i.id!==t?.s);case'sux':return i.c===HU&&i.id!==t?.s&&fit(i,f.a[0],p);case'e':return(!card(i).land||card(i).cr&&/\bCreature\b/.test(f.a[2]||'')||/\bLand\b|^(Permanent|oth)\b/.test(f.a[2]||''))&&i.c===HU&&(!f.a[2]||fit(i,f.a[2],p));case'mc':return i.id!==f.me;case'rfc':return i.c!==HU&&!!G.cb?.atks.some(a=>a.id===i.id);case'bcp':return copyTarget(p,f,i,t?.s,{...t?.it,x:t?.x??t?.it?.x,id:t?.s});case'dnt':return i.c===HU&&(!f.a[2]||fit(i,f.a[2],p));case'cln':return i.id!==t?.s&&!(f.a[2]==='t'&&i.c!==HU&&has(i,'X'))&&(f.a[0]?fit(i,f.a[0],p):card(i).cr);case'rt':{const g=rtOf();return!!g&&matches(i,g.a[0])&&(!g.a[4]||fit(i,g.a[4],p))&&i.id!==g.tg}}return false};
const cand=(f,t=U.mode?.t)=>{const p=G.players[HU],own=p.gy,it={...t?.it,id:t?.s};return(f.op==='G'?gyTargets(p,f,it):f.op==='J'?reanZone(p,f.a[1],it).filter(i=>f.a[2]?fit(i,dynF(f.a[2],p,it),p)&&card(i).perm:card(i).cr):f.op==='h'?(f.a[2]==='bottom'&&f.a[3]!=='Y'||f.a[3]==='A'?alive().flatMap(q=>q.gy):own).filter(i=>fit(i,dynF(f.a[1],p,it),p)&&(f.a[3]!=='<'||card(i).cmc<(it.subj?.mv??99))):own.filter(i=>fit(i,f.a[0],p))).filter(i=>(i.id!==t?.s||f.tr[0]==='a')&&!aimedBefore(t).includes(i.id))};
// choosing several cards: {z:'bf'|'dlg', L:candidates, all:cards shown, max, min, pl:players allowed}
// online, face-down cards are never offered as a choice
function multi(t){const r=multi0(t);if(r&&G.net)for(const k of['L','all'])if(r[k])r[k]=r[k].filter(i=>i?.k!==HIDK||i.vr==='fd');return r}
function multi0(t){const f=t.f,p=G.players[HU],it={...t.it,x:t.x,id:t.s},N=s=>num(s||'1',p,it)??1,all1=()=>all();
  if(f.pay?.[0]==='^'&&!f.tgs){const n=N(f.a[0]),L=reanL(p,f,it).filter(i=>i.id!==t.s);return{z:'dlg',L,max:n,min:n,first:1}}
  if(eachFoe(f)){const max=foes(p).length;return f.op==='J'?{z:'dlg',L:cand(f,t),max,min:0,own:1}:{z:'bf',L:all().filter(i=>okT(i,f,t)),max,min:0,ctl:1}}
  switch(f.op){case'pk':return{z:'dlg',L:pool(f,p,it),max:N(f.a[2]),min:0,all:f.a[0]==='ex'?null:(cxo(it).ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy').map(w=>w.c)};
    case'dg':{const L=pool(f,p,it),a=p.lib.slice(0,num(f.a[0],p,it)||0),m=N(f.a[1]);return{z:'dlg',L,all:a,max:Math.min(m,L.length),min:!f.a[4]?Math.min(m,L.length):0,sum:f.a[6]?num(f.a[6],p,it):null}}
    case'gcp':if((f.a[3]||'').includes('e'))return null;return{z:'dlg',L:pool(f,p,it),max:N(f.a[2]||'1'),min:0};case'fg':if((f.a[3]||'').includes('r'))return null;return{z:'dlg',L:pool(f,p,it),max:f.a[0]==='X'?1:f.a[0]==='O'&&!(+f.a[2]===1)?foes(p).length:+(f.a[2]||1),min:0,own:1};case'cgc':return f.a[0]==='R'||f.a[2]==='all'?null:{z:'dlg',L:pool(f,p,it),max:N(f.a[2]||'1'),min:0,own:1};case'fc':case'cpg':case'crf':case'eva':return{z:'dlg',L:pool(f,p,it),max:1,min:0};case'zx':return{z:'dlg',L:pool(f,p,it),max:it.kick||0,min:0};case'gsh':return{z:'dlg',L:pool(f,p,it),max:99,min:0};
    case'nby':case'pvn':{const k=f.a[f.op==='nby'?5:3];return k?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:k==='*'?99:N(k),min:0}:null}
    case'mny':return{z:'stbh'.includes(f.a[0])?'bf':'dlg',L:mnyPool(p,f,it),max:99,min:Math.min(+f.a[2]||0,mnyPool(p,f,it).length)};
    case'dev':return{z:'bf',L:p.bf.filter(i=>card(i).cr&&i.id!==cxo(it).tok),max:99,min:0};case'kd':return{z:'bf',L:all().filter(i=>i.c!==HU&&matches(i,f.a[0])&&!has(i,'X')),max:N(f.a[1]),min:0};
    case'e':if(f.a[0]==='1'&&f.a[3]){const L=all().filter(i=>okT(i,f,t)),n=f.a[3]==='*'?99:N(f.a[3])||0,m=/m/.test(f.a[4]||'');/* m: exactly that many, or none at all */return{z:'bf',L,max:m&&L.length<n?0:n,min:m?n:0}}return f.a[1]==='*'?{z:'bf',L:p.bf.filter(i=>card(i).cr),max:99,min:0}:null;
    case'apl':return{z:'bf',L:[],max:Math.min(N(f.a[0]),alive().filter(q=>aplFits(p,f,q,it)).length),min:0,pl:true,po:1,seats:alive().filter(q=>aplFits(p,f,q,it)).map(q=>q.i)};case'mco':return{z:'bf',L:all().filter(i=>okT(i,f,t)),max:N(f.a[0]),min:0};
    case'dbc':return f.a[0]==='T'&&f.a[2]?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:N(f.a[2]),min:0}:null;
    case'cn':{const n=f.a[1]==='T'&&f.a[3]?N(f.a[3]):1;return n!==1?{z:'bf',L:n?all().filter(i=>okT(i,f,t)):[],max:n,min:0}:null}
    case'cp':{const n=f.a[9]?N(f.a[9]):1;return n>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0}:null}
    case'swc':{if(f.a[0]==='S')return f.a[4]==='x'?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:1,min:0}:null;const L=all().filter(i=>okT(i,f,t)),K=L.filter(x=>L.some(y=>swapOrder(p,swapFor(f,t.s),[x,y])));return{z:'bf',L:K,max:K.length?2:0,min:2,two:1}}
    case'mvc':{if(moveTargets(f)<2)return null;const g=moveFor(f,t.s),L=all().filter(i=>okT(i,f,t)),K=L.filter(x=>L.some(y=>moveOrder(p,g,[x,y])));return{z:'bf',L:K,max:K.length?2:0,min:2,go:x=>x.length===2&&!!moveOrder(p,g,x.map(byId)),say:'First the one that gives the counters, then the one that gets them.'}}
    case'rca':return f.a[0][0]==='T'&&f.a[4]?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:f.a[4]==='*'?99:N(f.a[4]),min:0}:null;
    case'eqa':{const one=FIXED.test(f.a[0])||FIXED.test(f.a[1]);if(one&&(FIXED.test(f.a[0])||f.a[2]!=='*'))return null;const L=all().filter(i=>okT(i,f,t)),K=one?L:L.filter(x=>L.some(y=>attachSplit(p,f,[x,y],it)));return{z:'bf',L:K,max:!K.length?0:f.a[2]==='*'?99:2,min:one?1:2,go:x=>!!attachSplit(p,f,x.map(byId),it)}}
    case'rol':{const n=f.a[1]==='T'&&f.a[4]?N(f.a[4]):0;return n?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0}:null}
    case'bcr':return+f.a[0].slice(1)>0?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[0].slice(1),min:0}:null;
    case'bpt':return f.a[5]&&f.a[2]==='T'?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[5],min:0}:null;
    case'tgp':if(f.a[2]==='shape'&&f.a[5])return{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[5],min:0};return f.a[2]==='lock'&&+f.a[3]>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[3],min:0}:null;
    case'tdn':return f.a[0]==='*'?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:99,min:0}:null;
    case'cbt':return f.a[1]==='T'&&f.a[4]?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:f.a[4]==='*'?99:N(f.a[4]),min:0}:null;
    case'gd':return f.a[0]==='T'&&f.a[3]?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:f.a[3]==='*'?99:N(f.a[3]),min:0}:null;
    case'mbk':return f.a[3]&&needT(f)?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:1,min:0}:null;
    case'nbl':{const n=N(f.a[0]);return n>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0}:null}
    case'K':{const n=N(f.a[2]);if(f.a[2]==='eo')return{z:'bf',L:all().filter(i=>i.c!==HU&&okT(i,f,t)),max:n,min:0,ctl:1};return n>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0,pl:f.a[0].includes('f'),dc:f.a[6]==='D'}:n<1?{z:'bf',L:[],max:0,min:0}:null}
    case'pa':case'pl':{const n=N(f.a[0]),L=p.hand.filter(i=>fit(i,dynF(f.a[1],p,it),p)&&(f.op==='pl'?card(i).land:card(i).perm));return n>1?{z:'dlg',L,max:n,min:0}:null}
    case'p':{const n=f.a[5]?N(f.a[5]):0;return f.a[5]?{z:'bf',L:n>0?all().filter(i=>okT(i,f,t)):[],max:n,min:0}:null}
    case'ct':{const n=f.a[2]==='T'?N(f.a[5]):1;return n>1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0}:null}
    case'P':{const n=f.a[1]==='T'?N(f.a[3]):1;return n!==1?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:n,min:0}:null}case'kpa':return{z:'bf',L:p.bf.filter(i=>!card(i).land),max:4,min:0};case'gxt':return/^[SZJYA]$/.test(f.a[0])?null:{z:'bf',L:p.bf.filter(i=>card(i).cr),max:N(f.a[0]),min:0};case'mbs':return{z:'bf',L:p.bf.filter(i=>fit(i,'Myr',p)&&!i.tap&&i.id!==t.s),max:99,min:0};case'nbl':return{z:'bf',L:all().filter(i=>okT(i,f,t)),max:+f.a[0]||1,min:0};case'S':return f.a[3]?/^[ef]o$/.test(f.a[3])?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:foes(p).length,min:0,dc:1}:{z:'bf',L:all().filter(i=>okT(i,f,t)),max:N(f.a[3]),min:0}:null;
    case'dar':return{z:'dlg',L:pool(f,p,it),max:f.a[2]?+f.a[2]:99,min:0};case'grp':case'xgy':case'zar':return{z:'dlg',L:pool(f,p,it),max:1,min:0};case'nrf':return{z:'dlg',L:pool(f,p,it).sort((a,b)=>a.o-b.o||card(b).cmc-card(a).cmc),max:alive().length,min:0,own:1,flt:0};case'brw':return{z:'bf',L:[],max:foes(p).length,min:0,pl:true,po:1};case't':return f.a[2]?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:N(f.a[2]),min:0}:null;case'ut':return f.a[1]&&f.a[1]!=='1'?{z:'bf',L:all().filter(i=>okT(i,f,t)),max:N(f.a[1]),min:0}:null;
    case'J':case'h':{if(!isGy(f))return null;const n=N(f.a[0]),lim=f.a[f.op==='J'?10:5]||'',L=cand(f,t);return n>1||n===0||lim?{z:'dlg',L:lim?L.filter(i=>gyWithin(p,lim,[i],it)):L,max:n,min:0,...(lim?{lim,it}:{})}:null}
    case'G':{if(f.a[0]!=='1'||gyCount(f)==='1')return null;let L=cand(f,t),n=N(gyCount(f)),min=0;const one=f.a[4]?1:0;
      // exactly N: without enough cards (in one graveyard) there is nothing to choose
      if(f.a[3][0]==='='){if(one)L=L.filter(i=>L.filter(x=>x.o===i.o).length>=n);if(L.length<n)L=[],n=0;min=n}
      return{z:'dlg',L,max:n,min,...(one?{same:1}:{})}}}return null}
// rules for the chosen cards together: all from one graveyard, different names, a total
const picksFit=(sp,ids)=>{const C=ids.map(id=>where(id)?.c).filter(Boolean);return(!sp.same||new Set(C.map(i=>i.o)).size<2)&&(!sp.lim||gyWithin(G.players[HU],sp.lim,C,sp.it))};
// a cost of a fixed number of cards, or one that adds up (evidence, teamwork) or has two ways (forage)
const costFits=M=>M.fits?M.fits(M.ids.map(id=>where(id)?.c).filter(Boolean)):M.ids.length===M.n;
const okC=i=>{const M=U.mode;return M?.k==='cost'&&M.z==='bf'&&i.c===HU&&!((M.ty==='T'||M.ty==='tw')&&i.tap)&&!(M.ty==='bl'&&noMinus(i))&&!(M.ty==='M'&&!anyKind(i))&&fit(i,M.flt==='Permanent'?'':M.flt,G.players[HU])&&!(M.o&&i.id===M.self)&&!M.not?.includes(i.id)&&(!M.pair||M.not.length>0||G.players[HU].bf.some(x=>x!==i&&fit(x,M.pair.flt.split('/')[1],G.players[HU])))};
// number of an effect: false = no number, null = has to be asked
function tnum(t){const f=t.f,p=G.players[HU],a=f.a;let s;switch(f.op){case'nec':s='1';break;case'h':case'pl':case'v':case'w':s=a[0];break;case'b':case'p':if(/^-\d+$/.test(a[0]))return false;s=a[0]==='0'?null:a[0].replace(/^-/,'');break;case'J':s=null;break;case'K':s=/^[#-]/.test(a[1])?a[1].slice(1):null;break;case'W':s=/^[#-]/.test(a[1])?a[1].slice(1):null;break;case'D':case'O':case'L':case'Q':case'I':s=a[0];break;case'P':s=a[0]==='its'?null:a[0].replace('-','');break;case'ct':s=a[1];break;case'H':s=a[0]==='a'?'a':a[0];break;case'E':s=a[1];break;case'B':s=a[0];break;case'M':s=a[1];break;default:s=null}
  if(s==null||s.includes('targetHand')||s.startsWith('tw!')/* depends on the target that is chosen next */||f.op==='K'&&f.tgs||/^(t[ng]\.|each:)/.test(s))return false;if(s==='a')return G.drain??0;return num(s,p,{...t.it,x:t.x,id:t.s})}
// what a person chose for this effect when the spell was cast (announce in engine/stack.js)
const chosenFor=t=>t.ann?null:t.chosen?.[t.f.ax];
// a choice for a spell being cast: does this effect have targets to choose now?
function choosesTarget(t){const h=HU;HU=t.src?.c??HU;try{const k=ask(t);return k==='tgt'||k==='multi'}finally{HU=h}}
// what has to be decided for one of your effects? '' = runs automatically, '-' = not possible
// An effect that asks what happened "this way" waits for the earlier parts of its ability, and for a search that is still open.
const WAYW=/(?:^|[!,@#:*])(?:exs|hd|hq|tk|rmd|dty|mn|pwDiscarded|mvDiscarded|pwSacrificed|tgSacrificed|(?:kl|kd|sl|cd|dl|xl|ml|rv)\.[^,!]*)(?=$|[!,@#:*+])/;
const wayFx=t=>WAYW.test([t.f.cnd||'',...(t.f.a||[])].join(',').replace('>','!'));
const wayWait=(t,p=ME())=>{
  if(t.it?.g==null||!wayFx(t))return'';
  return p.sqv&&p.sqg===t.it.g?'srch':p.tr.slice(0,Math.max(0,p.tr.indexOf(t))).some(o=>o.it?.g===t.it.g)?'part':'';
};
function ask(t){const f=t.f,p=ME(),x=chosenFor(t);if(!t.ann&&wayWait(t)==='srch')return'wait';
  if(t.modes)return'';
  if(x){if(x.skip||x.gone||f.cnd?.[0]==='>'&&!cond(f.cnd,p,byId(t.s)||t.src,{...t.it,id:t.s}))return'-';return tnum(t)==null?'num':''}
  if(f.op==='C'&&!t.opts){if(!G.stack.some(s=>s.id===t.it?.ctr||ctrOk(f,s,p,t.s)))return'-';if(!f.pay)return''} // a modal spell's counter mode: its target was chosen when it was cast
  /* "choose target creature …, then you may pay any amount of {E}. If you do, …": the target is chosen while casting */if(f.cnd?.[0]==='>'&&!(t.ann&&/^>mn!/.test(f.cnd))&&!cond(f.cnd,p,byId(t.s)||t.src,{...t.it,id:t.s}))return'-';
  if(f.pay)return payable(p,f,byId(t.s)||t.src)?'pay':'-';
  if(f.op==='mo')return'mo';if(f.op==='fof')return p.lib.length?'fof':'-';
  if(f.tgs)return'';const m=multi(t);if(m&&!m.max)return'-';if(m)return m.L.length||m.all?.length||m.po?'multi':f.op==='eva'||f.op==='swc'&&f.a[4]==='x'?'':'-';
  if(f.op==='?')return(U.mute||=[]).includes(t.n)?'-':'man';if('RU'.includes(f.op)&&f.a[4]!=='Z')return p.lib.length?'srch':'-';if('vw'.includes(f.op))return p.lib.length?'look':'-';
  if(isGy(f))return cand(f,t).length?'tgt':'-';
  if(f.op==='pl')return p.hand.some(h=>card(h).land&&fit(h,f.a[1],p))?'tgt':'-';
  if(f.op==='lookHand'&&!alive().some(q=>lookHandOk(p,f,q)))return'-';
  if(aimsSeat(f)&&!(f.op==='pvn'&&f.a[3]))return'tgt';
  if(f.op==='pa')return p.hand.some(h=>fit(h,dynF(f.a[1],p,{...t?.it,id:t?.s}),p)&&card(h).perm)?'tgt':'-';
  if(needT(f))return all().some(i=>okT(i,f,t))||f.op==='k'&&f.a[2]==='!'||f.op==='sux'?'tgt':'-';
  if(f.op==='Q'&&f.a[1]==='Y')return p[f.a[2]==='g'?'gy':'hand'].length?'':'-';if(f.op==='drr')return'';if(f.op==='pds')return pdZ(ME())?'':'-';
  return f.op==='nec'||f.op==='wld'||f.op==='wmf'||tnum(t)==null?'num':''}
const cdOf=q=>Object.values(q.cd).reduce((a,b)=>Math.max(a,b),0);
const cdBy=q=>Object.entries(G.players[HU].cd).filter(([id])=>{const w=where(+id);return w&&w.c.o===q.i}).reduce((a,[,n])=>Math.max(a,n),0); // 903.10a: 21 from one commander, partners are not added up
// commander damage a player has taken, one entry per commander, the most first
const cdList=q=>Object.entries(q.cd).filter(([,n])=>n>0).map(([id,n])=>{const w=where(+id);return{n,name:w&&w.c.k!==HIDK?SHORT(w.c):'a commander',o:w?.c.o}}).sort((a,b)=>b.n-a.n);
const cdTip=q=>cdList(q).map(x=>`${x.name}: ${x.n}/21`).join(', ');
const taxT=(p,i)=>p.tax?.[i.id]?` <em class="tax" title="Commander tax">+${p.tax[i.id]}</em>`:'';
// buttons of tools by hand are left out where they are not allowed (byHand in ui-commands.js)
const HBTN={reap:'put',mvf:'put',free:'put',adj:'put',scry:'put'};
const btnOff=(a,x)=>{if(handOk())return false;const d=k=>x.match(new RegExp(`data-${k}="([^"]*)"`))?.[1];
  return byHand(HBTN[a]||a,a==='mv'||a==='tap'?{id:+d('id'),z:d('z')}:a==='cast'?{}:{})};
const B=(a,t,x='',p)=>btnOff(a,x)?'':`<button class="b${p?' p':''}" data-a="${a}" ${x}>${t}</button>`;

// ---------- What refers to what ----------
const GRN='#17665c';
const verb=(f,n)=>{const a=f.a,m=n==null||n===false||n==='?'?'':n;if(m===''&&'LH'.includes(f.op))return'Life';if(m===''&&(f.op==='P'||/^[#-]/.test(a[1]||'')))return'';switch(f.op){case'K':return a[1][0]==='#'?`${m} damage`:a[1][0]==='-'?`−${m}/−${m}`:{d:'destroys',x:'exiles',h:'to hand',s:'shuffles away',t:'to library top'}[a[1]];case'S':return'takes';case'L':return`−${m} life`;case'H':return`+${m} life`;case'E':return'sacrifices';case'Q':return a[0]==='9'?'discards everything':`discards ${m}`;case'D':return`draws ${m}`;case'I':return`mills ${m}`;case'G':return a[0]==='1'?'exiles card':'exiles graveyard';case'P':return`+${m} counters`;case'p':case'b':return m?`+${m}`:'';case't':return'taps';case'F':return'fights';case'cp':return'copies';case'at':return'attach';case'e':return'flickers';case'J':case'h':return'returns';case'ut':return'untaps';case'k':return'to hand'}return''};
// references of the current step: arrows A and outlined cards M
// Arrows have the colour of the player whose card, effect or attack it is (the seat colours of the table), whatever it does;
// a label on it says what that is.
const seatC=i=>TABLE.colAt(((i-HU)%G.players.length+G.players.length)%G.players.length)[1];
// how a colour is drawn: the wide table is dark in every theme; on a light page the bright seat colours are darkened
const drawC=c=>{const k=c===GRN?'#5fd3bd':null;return TABLE.on()||isDark()?k||c:k?c:`color-mix(in srgb,${c} 55%,#000)`};
// Combat with first strike has two damage steps. 1: the first strikers deal damage now, 2: the others (and double strikers) are
// next or have just dealt theirs, 0: no damage yet. Only who deals damage in that step has an arrow.
const strikeStage=()=>!G.cb||!['firstStrikeDamage','combatDamage'].includes(G.step)?0:U.strike===1&&!U.wait?1:U.strike||G.step==='firstStrikeDamage'?2:0;
const strikesIn=(id,s)=>{const i=byId(id);return!!i&&(s===1?has(i,'1')||has(i,'2'):!has(i,'1')||has(i,'2'))};
const strikesNow=id=>{const s=strikeStage();return!s||strikesIn(id,s)};
function rel(){
  const A=[],M=new Map(),T=new Map();if(!G||G.over||G.prompts[0]?.t==='mull')return{A,M,T}; // T: what is targeted, with the word for it (aimMarks)
  const add=(a,b,c,l,d)=>A.push({a,b,c,l:l||'affects',d});
  const hits=(f,from,c,p,it,n)=>{
    const l=verb(f,n)||(f.tg!=null||f.tf!=null?'targets':'');if(f.tgs){for(const x of f.tgs)hits({...f,tgs:null,...tgo(x)},from,c,p,it,n);return}
    if(f.tg!=null){const w=where(f.tg);if(w?.z==='bf'){add(from,{id:f.tg},c,l);M.set(f.tg,c);T.set(f.tg,{r:{id:f.tg},c,l})}else if(w?.z==='gy')add(from,{z:'gy',p:w.p.i},c,l);return}
    if(f.op==='G'){for(const q of f.a[0]==='A'?alive():f.tf!=null?[G.players[f.tf]]:[])add(from,q.i!==HU?{pl:q.i}:{z:'gy',p:HU},c,l);return}
    if(f.op==='I'&&(f.tf===HU||f.tf==null&&whoP(f.a[1],p,f,it).some(q=>q?.i===HU)))add(from,{z:'lib',p:HU},c,l);
    if(f.tf!=null){if(f.op!=='I'||f.tf)add(from,{pl:f.tf},c,l);if(f.tf!==HU)T.set('p'+f.tf,{r:{pl:f.tf},c,l});return}
    if(f.op==='W'){for(const i of all())if(matches(i,f.a[0])&&!(f.a[2]==='O'&&i.c===p.i)&&(!f.a[3]||fit(i,f.a[3],p)))M.set(i.id,c);return}
    if(f.op==='X'){for(const i of all())if(card(i).cr)M.set(i.id,c);return}
    if(f.op==='B'||(f.op==='e'&&f.a[0]==='A')||(f.op==='P'&&f.a[1]==='A')){for(const i of p.bf)if(card(i).cr)M.set(i.id,c);return}
    if(f.op==='H')return add(from,{pl:p.i},c,l);
    if(f.op==='D'&&p.i===HU&&(f.a[1]==='Y'||!f.a[1]))return add(from,{z:'lib',p:HU},c,l);
    if(WI[f.op]!=null&&f.op!=='D')for(const q of whoP(f.a[WI[f.op]],p,f,it))if(q&&!q.dead&&!(f.op==='I'&&q.i===HU))add(from,{pl:q.i},c,l)};
  const fight=()=>{const s=strikeStage(),word=id=>has(byId(id),'2')?s?`double strike, hit ${s}`:'double strike':s!==2&&strikesIn(id,1)?'first strike':s===2?'regular damage':'';
    for(const r of kampfV())if((!r.g||r.t)&&strikesNow(r.id))add({id:r.id},r.w!=null&&byId(r.w)?{id:r.w}:{pl:r.d},seatC(G.cb.p),r.t?`${r.t} tramples through`:word(r.id)||'attacks');
    for(const a in G.cb.bl)for(const b of G.cb.bl[a])if(byId(b)&&(strikesNow(+a)||strikesNow(b)))add({id:b},{id:+a},seatC(byId(b).c),'blocks')};
  const me=ME(),mo=U.mode,t=U.run&&me.tr.find(x=>x.id===U.run.id);
  if(mo?.k==='tgt'){const s=byId(mo.t.s)?{id:mo.t.s}:{tr:mo.t.id};if(U.hv!=null)add(s,{id:U.hv},seatC(HU),verb(mo.f,tnum(mo.t)))}
  else if(mo?.k==='atk'){for(const id in mo.atk)add({id:+id},{pl:mo.atk[id]},seatC(HU),'attacks')}
  else if(t){const s=byId(t.s)?{id:t.s}:{tr:t.id},u=t.it.subj;if(u&&u.id!==t.s&&byId(u.id)&&t.f.tr!=='e')add({id:u.id},s,seatC(HU),'triggers');hits(t.f,s,seatC(HU),me,{...t.it,id:t.s},tnum(t))}
  // online: another player is choosing for their trigger: where it comes from and what set it off
  else if(G.net&&owner()!==HU&&byId(G.players[owner()]?.tr[0]?.s)){const x=G.players[owner()].tr[0],u=x.it?.subj,c=seatC(owner());M.set(x.s,c);if(u&&u.id!==x.s&&byId(u.id)&&x.f.tr!=='e')add({id:u.id},{id:x.s},c,'triggers')}
  else if(G.cb&&U.strike&&!U.wait)fight();
  else if(G.stack.length&&!G.mine||G.stack.length&&G.stack.at(-1)){
    const gone=goneBy(G.stack.at(-1));
    const one=typeof TABLE!=='undefined'&&TABLE.on(); // wide table: only the arrows of the top entry, or of the one under the pointer
    G.stack.forEach((it,k)=>{if(one&&(U.hst!=null&&G.stack.some(s=>s.id===U.hst)?it.id!==U.hst:k!==G.stack.length-1))return;const p=G.players[it.p],fs=it.fx||card(it.c).fx.filter(f=>f.tr==='S'&&f.op!=='C'),mine=it.p===HU,c=seatC(it.p),from=it.trig&&byId(it.c.id)?{id:it.c.id}:{st:it.id};
      if(it.ctr!=null&&G.stack.some(s=>s.id===it.ctr))add(from,{st:it.ctr},c,'counters');
      if(!mine&&k===G.stack.length-1&&innerWidth>=900)add({pl:it.p},{st:it.id},c,it.trig?(it.ab?'activates':'triggers'):'casts');
      for(const f of fs){if(mine&&needT(f)&&f.tg==null)continue;
        if(f.tg!=null&&gone.has(f.tg)&&k<G.stack.length-1){add(from,{id:f.tg},c,'loses its target',1);continue}
        hits(f,from,c,p,{...it,...it.it},p.ai?fnum(f,p,{...it,...it.it}):null)}})}
  else if(G.cb&&G.prompts[0]?.t==='block'&&innerWidth<900);
  else if(G.cb)fight();
  else if(U.sel!=null){const i=byId(U.sel);if(i){if(i.at!=null&&byId(i.at))add({id:i.id},{id:i.at},GRN,'attached');for(const s of atts(i))add({id:s.id},{id:i.id},GRN,'attached')}}
  return{A,M,T};
}
const fnum=(f,p,it)=>{const a=f.a,s=f.op==='K'||f.op==='W'?(/^[#-]/.test(a[1])?a[1].slice(1):null):f.op==='E'?a[1]:a[0];return s==null||s==='a'?null:num(s,p,it)??'?'};
// which targets does the top spell take away from the ones below?
function goneBy(it){const s=new Set();if(!it)return s;const p=G.players[it.p];for(const f of it.fx||card(it.c).fx.filter(f=>f.tr==='S')){if(f.op==='e'&&f.a[0]==='A')for(const i of p.bf)if(card(i).cr)s.add(i.id);if(f.op==='K'&&f.tg!=null&&'xhsd'.includes(f.a[1]))s.add(f.tg)}return s}
const pq=(s)=>document.querySelector(s);
function elOf(r){
  if(r.id!=null)return pq(`.foes [data-id="${r.id}"],.fld [data-id="${r.id}"],.hand [data-id="${r.id}"],.cz [data-id="${r.id}"]`)||(()=>{const w=where(r.id);const a=w&&w.p.i!==HU?pq(`.foe[data-pl="${w.p.i}"]`):null;return a?a.offsetParent?a:pq(`.tabs [data-pl="${w.p.i}"]`):null})();
  if(r.st!=null)return pq(`.det [data-st="${r.st}"] .c`)||pq(`.det [data-st="${r.st}"]`);if(r.tr!=null)return pq(`.det [data-tr="${r.tr}"]`);
  if(r.me)return pq(`.foes .foe[data-pl="${HU}"]`)||pq('.game .fld');if(r.pl===HU)return pq('#life');const fp=k=>{const a=pq(`.foe[data-pl="${k}"]`)||pq(`.tbigh[data-pl="${k}"] .hd`);return a?.offsetParent?a:pq(`.tabs [data-pl="${k}"]`)};if(r.pl!=null)return fp(r.pl);
  if(r.z)return r.p!=null&&r.p!==HU?fp(r.p):pq(`.piles [data-z="${r.z}"]`)||pq('#life')}
let AR={A:[],M:new Map(),T:new Map()};
// Every target of the shown stack entry is outlined on the table in the colour of its player. A spell has no card on the
// table an arrow could start from, so the target itself says what happens to it. drawn: targets an arrow points at
function aimMarks(drawn){
  for(const e of document.querySelectorAll('.tgd'))e.classList.remove('tgd');
  for(const e of document.querySelectorAll('.tgm'))e.remove();
  for(const{r,c,l}of AR.T?.values()||[]){
    const e=elOf(r);if(!e)continue;
    e.classList.add('tgd');e.style.setProperty('--tg',drawC(c));
    if(l&&!drawn.has(JSON.stringify(r)))(e.closest('.slot')||e).insertAdjacentHTML('beforeend',`<span class="tgm" style="--tg:${c}">${esc(l)}</span>`);
  }
}
// Life that changed stays visible for a few seconds: the amount next to an opponent's life; what others cost you as a
// banner over your table with its source, while the edge of the screen flashes once. Costs you pay yourself stay small.
const LM={on:{}};
const lifeWhy=L=>[...new Set(L.map(e=>{const s=e.src==='combat damage'?'Combat':cap(String(e.src||''));return e.by===e.p?s:`${s} · ${G.players[e.by]?.name}`}))].slice(0,3).join(', ');
function lifeMarks(){
  const now=performance.now(),seq=G.lhn||0,life=G.players.map(p=>p.life),old=LM.life;
  if(!old||old.length!==life.length||seq<LM.seq||G.turns<LM.turn)LM.on={}; // another game, or a step back
  else life.forEach((n,i)=>{const d=n-old[i];if(!d)return;
    const o=LM.on[i],L=(G.lh||[]).filter(e=>e.id>LM.seq&&e.p===i),more=o&&now<o.end&&o.d<0===d<0;
    LM.on[i]={d:more?o.d+d:d,L:more?[...o.L,...L]:L,at:now,end:now+5000}});
  Object.assign(LM,{life,seq,turn:G.turns});
  for(const e of document.querySelectorAll('.lfm'))e.remove();
  clearTimeout(LM.t);
  let next=0,mine='';
  for(const i in LM.on){
    const o=LM.on[i],k=+i;
    if(now>=o.end){delete LM.on[i];continue}
    next=Math.min(next||1/0,o.end-now);
    const by=o.L.findLast(e=>e.by!==k)?.by,num=`${o.d<0?'−':'+'}${Math.abs(o.d)}`,col=by!=null?seatC(by):o.d<0?'#ff8a66':'#5fd3bd';
    if(k!==HU){for(const e of document.querySelectorAll(`.foe[data-pl="${k}"]>.hd>strong,.tbigh[data-pl="${k}"]>.hd>strong,.tabs [data-pl="${k}"]>b`))
      e.insertAdjacentHTML('afterbegin',`<span class="lfm${o.d<0?' bad':''}" style="--tg:${col};animation-delay:${Math.round(o.at-now)}ms" title="${esc(lifeWhy(o.L))}">${num}</span>`)}
    else if(o.d<0&&(by!=null||!o.L.length))mine=`<div class="lhb" style="--tg:${col}"><b>${num}</b><span>life${o.L.length?`<small>${esc(lifeWhy(o.L.filter(e=>e.by!==k)))}</small>`:''}</span></div>`;
  }
  let h=$('#lhit');
  if(!h&&mine){h=document.createElement('div');h.id='lhit';h.setAttribute('role','status');document.body.append(h)}
  if(h&&LM.html!==mine){h.innerHTML=mine?'<i></i>'+mine:'';LM.html=mine}
  if(next)LM.t=setTimeout(()=>{if(U.view==='game'&&G)lifeMarks()},next+20);
}
function arrows(){
  const g=$('#arr');if(!g)return;const drawn=new Set(),W=innerWidth,Hh=innerHeight,cs=new Set(),P=[],L=[],seen=new Set();
  for(let r of AR.A){const ea=elOf(r.a),eb=elOf(r.b);if(!ea||!eb||ea===eb)continue;if(r.b.me&&eb.matches('.foe'))r={...r,b:{pl:HU},lo:1}; // your board is in a small panel right now
    const a=ea.getBoundingClientRect(),b=eb.getBoundingClientRect();if(!a.width||!b.width)continue;
    const cx=q=>q.left+q.width/2,cy=q=>q.top+q.height/2,pan=ea.closest('.det'),dx=cx(b)-cx(a),dy=cy(b)-cy(a);let x1,y1,x2=cx(b),y2,c1,c2;
    if(eb.id==='life'){x2=b.left+b.width*.55;y2=b.top-5}
    if(r.b.me){x2=Math.max(b.left+30,Math.min(b.right-30,cx(a)));y2=b.top+6}
    const tb=(r.b.me||r.lo)&&ea.parentElement?.querySelector('.tdef')?.getBoundingClientRect(),y0=(tb?tb.bottom:a.bottom)+2;
    // the attacker sits beside your battlefield: to its near side; another player's panel that is not in the same row: to its head
    if(r.b.me&&(a.right<b.left||a.left>b.right)){const l=a.right<b.left,s=l?1:-1;x1=l?a.right:a.left;y1=cy(a);x2=l?b.left+12:b.right-12;y2=Math.max(b.top+40,Math.min(b.bottom-30,y1));c1=[x1+s*30,y1];c2=[x2-s*30,y2]}
    else if(r.b.me){x1=cx(a);y1=y0;c1=[x1,y1+24];c2=[x2,y2-24]}
    else if(r.lo&&Math.abs(b.top-(ea.closest('.foe')||ea).getBoundingClientRect().top)>40){const s=dx<-a.width?-1:1;x1=s>0?a.right:a.left;y1=cy(a);x2=Math.abs(dx)<b.width?b.right-90:s>0?b.left+60:b.right-60;y2=b.top+26;const k=Math.max(40,Math.abs(x2-x1)*.4);c1=[x1+s*k,y1];c2=[x2+(Math.abs(dx)<b.width?70:-s*k),y2]}
    else if(r.lo){x1=cx(a);y1=y0;x2=dx>0?b.left+Math.min(90,b.width*.2):b.right-Math.min(90,b.width*.2);y2=b.bottom+4;const yl=Math.max(y1,y2)+34;c1=[x1,yl];c2=[x2,yl]}
    // from your battlefield to a panel beside it (or back): straight across
    else if((ea.closest('.fld')&&eb.closest('.foe')||ea.closest('.foe')&&eb.closest('.fld'))&&(a.right<b.left||a.left>b.right)&&Math.abs(dy)<Math.abs(dx)){const s=dx>0?1:-1,k=Math.max(24,(Math.abs(dx)-a.width/2-b.width/2)*.4);x1=s>0?a.right-2:a.left+2;y1=cy(a);x2=s>0?b.left-4:b.right+4;y2=cy(b);c1=[x1+s*k,y1];c2=[x2-s*k,y2]}
    else if(pan&&dx<-a.width*.5){x1=a.left+2;y1=a.top+a.height*.35;y2??=b.top>y1-60?b.top-5:b.bottom+5;const up=y2<b.top?-1:1;c1=[x1-Math.min(150,-dx*.3),y1-(up<0?Math.max(46,(y1-y2)*.7+50):0)];c2=[x2+Math.min(90,-dx*.15),y2+up*Math.min(90,40-dx*.07)]}
    else if(Math.abs(dy)<Math.max(40,(a.height+b.height)*.42)&&Math.abs(dx)>a.width*.6){x1=cx(a);y1=a.top+2;y2=b.top-5;const h=Math.min(a.top,b.top)-Math.min(80,22+Math.abs(dx)*.14);c1=[x1+dx*.12,h];c2=[x2-dx*.12,h]}
    else{x1=cx(a);y1=dy>0?a.bottom-2:a.top+2;y2??=dy>0?b.top-5:b.bottom+5;const k=(y2-y1)*.45;c1=[x1,y1+k];c2=[x2,y2-k]}
    const cl=q=>[Math.max(8,Math.min(W-8,q[0])),Math.max(8,Math.min(Hh-8,q[1]))];c1=cl(c1);c2=cl(c2);cs.add(r.c);drawn.add(JSON.stringify(r.b));
    const d=`M${x1} ${y1}C${c1} ${c2} ${x2} ${y2}`;P.push(`<path class="h" d="${d}"/><path d="${d}" stroke="${drawC(r.c)}" marker-end="url(#p${r.c.slice(1)})"${r.d?' stroke-dasharray="2 9"':''}/>`);
    const k=r.l+r.c+(['triggers','attacks','blocks','first strike','regular damage'].includes(r.l)||r.l.startsWith('double strike')?'':JSON.stringify(r.a));if(r.l&&!seen.has(k)){seen.add(k);const q=(m,p0,p1,p2,p3)=>(1-m)**3*p0+3*(1-m)**2*m*p1+3*(1-m)*m*m*p2+m**3*p3;L.push({x:q(.5,x1,c1[0],c2[0],x2),y:q(.5,y1,c1[1],c2[1],y2),l:r.l,c:r.c})}}
  for(let i=0;i<L.length;i++)for(let j=0;j<i;j++)if(Math.abs(L[i].x-L[j].x)<120&&Math.abs(L[i].y-L[j].y)<28)L[i].y=L[j].y+28;
  g.innerHTML=P.length?`<svg width="${W}" height="${Hh}"><defs>${[...cs].map(c=>`<marker id="p${c.slice(1)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:${drawC(c)};stroke:none"/></marker>`).join('')}</defs>${P.join('')}</svg>${L.map(l=>`<span style="left:${Math.max(60,Math.min(W-60,l.x))}px;top:${l.y}px;background:${drawC(l.c)}">${esc(l.l)}</span>`).join('')}`:'';
  aimMarks(drawn);lifeMarks();
}

// ---------- Building blocks ----------
const mk2=i=>{const c=AR.M.get(i.id);return c?` rR" style="--mk:${drawC(c)}`:''}; // the ring around an affected card, in the colour of the arrow
// Auras and Equipment lie behind the card they are attached to. If that isn't visible (collapsed lands), they lie in their own zone.
// a choice of the engine (rulePick) whose options are cards or players: c card id -> option, p seat -> option, s stack entry -> option.
// The engine names the target of option j in P.optionTargets[j]. Only a permanent on the table that is still the same object counts;
// everything else, and a target that several options share, stays a button only. Read anew for every prompt.
let RT0=null;
function ruleT(){const P=G?.prompts?.[0];if(P?.t!=='rulePick'||(P.h??HU)!==HU||NET.spec||!Array.isArray(P.optionTargets)||P.optionTargets.length!==P.options.length)return null;
  if(RT0?.P===P)return RT0;
  const R={P,c:new Map(),p:new Map(),s:new Map()},put=(m,k,j)=>m.set(k,m.has(k)?-1:j);
  P.optionTargets.forEach((t,j)=>{if(!t)return;
    if(t.stackId!=null){if(G.stack.some(x=>x.id===t.stackId))put(R.s,t.stackId,j)}
    else if(t.seat!=null){if(G.players[t.seat]&&!G.players[t.seat].dead)put(R.p,t.seat,j)}
    else if(t.cardId!=null){const i=byId(t.cardId);if(i&&(t.objectId==null||i.objectId===t.objectId))put(R.c,i.id,j)}});
  for(const m of[R.c,R.p,R.s])for(const[k,j]of m)if(j<0)m.delete(k);
  return RT0=R.c.size||R.p.size||R.s.size?R:{P,c:R.c,p:R.p,s:R.s,none:1}}
const PBF=()=>U.mode?.k==='pk'&&U.mode.sp.z==='bf'?U.mode:null;
const landOpen=p=>{const L=p.bf.filter(i=>card(i).land),R=ruleT();return !!R&&L.some(i=>R.c.has(i.id))||U.lands===p.i||U.mode?.k==='tgt'&&L.some(i=>okT(i))||!!PBF()?.sp.L.some(i=>L.includes(i))};
const seen=h=>!h.c||!card(h).land||card(h).cr||landOpen(G.players[h.c]);
const tucked=i=>{const h=i.at!=null&&!card(i).cr&&byId(i.at);return!!h&&seen(h)};
// attack mode: planeswalkers and battles that can be attacked (U.mode.W), the chosen one is picked
const atkTg=i=>U.mode?.k==='atk'&&!!U.mode.W?.includes(i.id);
function deco(i){ // outline: selectable or selected
  const PB=PBF(),t=U.mode?.k==='tgt',R=ruleT();if(R?.c.has(i.id))return{atk:isAtk(i),ok:true};if(i.c!==HU)return{atk:isAtk(i),pk:!!PB?.ids.includes(i.id)||atkTg(i)&&U.def==='w'+i.id,ok:t&&okT(i)||!!PB?.sp.L.includes(i)||atkTg(i)};
  const P=G.prompts[0],A=U.mode?.k==='atk'?U.mode.atk:null;return{atk:isAtk(i),pk:A?.[i.id]!=null||atkTg(i)&&U.def==='w'+i.id||U.blk===i.id||U.picks.includes(i.id)||(U.mode?.k==='cost'&&U.mode.ids.includes(i.id))||!!PB?.ids.includes(i.id),ok:!!PB?.sp.L.includes(i)||(t&&okT(i))||okC(i)||(A&&(canAtk(i)||atkTg(i)))||(P?.t==='block'&&!U.blk&&G.cb.atks.some(a=>a.def===HU&&byId(a.id)&&canBlock(i,byId(a.id))))||(['sac','keep','bra'].includes(P?.t)&&!U.mode&&pickOk(i,P))}}
// opponents' permanents are picture tiles: name, art and power stay readable where a whole card would be tiny. Yours are whole cards.
// Only the look differs: a tile is the same button as the card, so clicks, targets and arrows stay the same.
function tile(i,h){const c=card(i),n=c.cr?pow(i)+'/'+tou(i):c.loy!=null?i.loy??c.loy:c.bat?i.ct?.defense||0:'',d=c.cr&&/^\d+$/.test(c.p)&&/^\d+$/.test(c.q)?Math.sign(pow(i)+tou(i)-+c.p-+c.q):0;
  return h.replace('class="c ','class="c kt ').replace(/<\/button>$/,`<span class="ktx"><b lang="en">${esc(c.n)}</b></span>${n!==''?`<span class="ktn${d>0?' up':d<0?' dn':''}">${n}</span>`:''}${i.tap?'<span class="ktt" aria-hidden="true">tapped</span>':''}</button>`)}
const slot=(i,q,on=i)=>{const h=cardEl(i,{bf:1,q,...deco(i)});return`<div class="slot${i.tap?' tap':''}${mk2(i)}">${on.c===TABLE.shown()&&!PHONE.on()?h:tile(i,h)}</div>`}; // on: the permanent it is attached to decides; whole cards for the board in the large area, tiles everywhere on a phone
const bfCard=g=>{const i=g[0],T=atts(i).filter(tucked);return T.length?`<div class="ah" style="--n:${T.length}">${T.map((a,k)=>`<div class="as" style="--k:${k}">${slot(a,1,i)}</div>`).join('')}${slot(i,g.length)}</div>`:slot(i,g.length)};
// noncreatures separated by type
const ZN=[['p','planeswalkers','PW'],['a','artifacts','artifacts'],['e','enchantments','Enchant.'],['u','Auras','Auras'],['s','Other','Other']];
const zk=i=>{const c=card(i);return c.loy!=null?'p':c.aura?'u':c.t.includes('Artifact')?'a':c.t.includes('Enchantment')?'e':'s'};
const zones=p=>{const O=p.bf.filter(i=>!card(i).cr&&!card(i).land&&!tucked(i));return ZN.map(([k,n,s])=>({k,n,s,L:O.filter(i=>zk(i)===k).sort((a,b)=>!!card(a).mana-!!card(b).mana)})).filter(z=>z.L.length)};
const isAtk=i=>G.cb?.atks.some(a=>a.id===i.id);
function foe(p){
  const L=p.bf.filter(i=>card(i).land&&!card(i).cr),C=p.bf.filter(i=>card(i).cr).sort((a,b)=>val(b)-val(a)),cd=cdOf(p),tcd=cdBy(p);
  const x=actor(),top=G.stack.at(-1),act=top&&top.p===p.i,at=U.mode?.k==='atk'&&(U.def===p.i||typeof U.def==='string'&&byId(+U.def.slice(1))?.c===p.i);
  return`<section class="foe${G.active===p.i?' act':''}${act?' cast':''}${at?' def':''}${p.dead?' dead':''}${U.ft===p.i?' on':''}${x?.p===p.i?' prio':''}" data-pl="${p.i}"><button class="hd${ruleT()?.p.has(p.i)?' rtg':''}" data-a="pl" data-p="${p.i}"><b>${p.i===HU?'You':esc(p.name)}</b>${x?.p===p.i?`<span class="ppill">${x.k==='pri'?'Priority':'Deciding'}</span>`:''}<span class="inf">${p.dead?'out':`${p.hand.length} cards in hand, ${avail(p)} mana open${G.mon===p.i?', Monarch':''}${G.ini===p.i?', initiative':''}${p.dg?`, ${esc(DGN[p.dg.d].R[p.dg.r][0])}`:''}${p.pm?.poison?`, ${p.pm.poison}/10 poison`:''}${p.spd?`, speed ${p.spd}/4`:''}${p.pm?.energy?`, ${p.pm.energy} energy`:''}${p.pm?.experience?`, ${p.pm.experience} experience`:''}${cd?`, ${cd} commander damage`:''}${tcd?`, <span class="bad">${tcd}/21 to you</span>`:''}`}</span><strong>${p.dead?'†':p.life}</strong></button>
  ${p.dead?'':`<div class="fc">${p.cmd.map(i=>`<button class="ti" data-a="sel" data-id="${i.id}" title="Command zone">★ ${esc(SHORT(i))}${taxT(p,i)}</button>`).join('')}${groups(C).map(bfCard).join('')}${zones(p).map(z=>`<div class="zf" role="group" aria-label="${z.n}"><small title="${z.n}">${z.s}</small>${groups(z.L).map(bfCard).join('')}</div>`).join('')}<button class="ti" data-a="lands" data-p="${p.i}">${L.length} lands</button>${landOpen(p)?groups(L).map(bfCard).join(''):''}</div>`}</section>`}
// Where the turn is, from the public field step (reference/commander-v23/Decision-fields.md).
// k: 0 untap, 1 upkeep, 2 draw, 3 main 1, 4 combat, 5 main 2, 6 end, -1 before the first turn; t: the step where a phase has several.
const STEPS={untap:[0,'untap'],upkeep:[1,''],draw:[2,''],precombatMain:[3,''],beginCombat:[4,'beginning of combat'],declareAttackers:[4,'declare attackers'],declareBlockers:[4,'declare blockers'],firstStrikeDamage:[4,'first-strike damage'],combatDamage:[4,'combat damage'],endCombat:[4,'end of combat'],postcombatMain:[5,''],end:[6,''],cleanup:[6,'cleanup']};
const stepNow=()=>{const[k,t]=U.mode?.k==='atk'?STEPS.declareAttackers:STEPS[U.strike===2&&strikeStage()===2?'combatDamage':G.step]||[-1,''];return{k,t}}; // picking attackers is a draft in this browser only
// Who has to act: priority, or a decision without priority. null while the computer players or the rules go on.
const actor=()=>G.decisionSeat==null?null:{p:G.decisionSeat,k:G.prioritySeat===G.decisionSeat?'pri':'dec'};
const isMe=p=>p===HU&&!NET.spec; // someone who only watches sees the table from the first seat, but is nobody at it
const actorT=x=>x.k==='pri'?(isMe(x.p)?'You have priority':esc(G.players[x.p].name)+' has priority'):isMe(x.p)?'Your decision':esc(G.players[x.p].name)+' decides';
// turn and priority side by side: two different things, so two labels, on every screen size
function whoBar(){
  const a=G.players[G.active],x=actor(),S2=p=>TABLE.sym(p);
  return`<div class="who">${a?`<span class="tturn" style="--sc:${TABLE.colOf(a)[1]}">${S2(a)}${isMe(a.i)?'Your turn':esc(a.name)+'’s turn'}</span>`:''}<span class="tpri${x&&isMe(x.p)?' me':''}${x?'':' off'}" role="status"${x?` style="--sc:${TABLE.colOf(G.players[x.p])[1]}"`:''}>${x?S2(G.players[x.p])+actorT(x):G.over?'Game over':'No one has to act'}</span></div>`}
// Combat can be entered without anyone who could attack (CR 506.1): once per combat phase, for "At the beginning of combat".
const canCombat=()=>myMain()&&!G.bc&&!G.cb&&!G.stack.length&&(G.xc>0||G.atkd!==G.turns&&G.m2!==G.turns);
const bcWaits=()=>G.bk2?.length>0||G.xcu>0||ME().bf.some(i=>fl(i,'bc').length)||ME().gy.some(i=>fl(i,'bc').some(fromGY))||foes(ME()).some(q=>q.bf.some(i=>fl(i,'bcO').length));
// the second button of your main phase: attack, or only on to combat when nobody can attack but something happens there
const atkBtn=()=>ME().bf.some(canAtk)&&(G.atkd!==G.turns||G.xc>0)?['atk','Attack']:canCombat()&&bcWaits()?['combat','To combat']:['atk','Attack','disabled'];
function phases(){
  const a=G.players[G.active],{k,t}=stepNow();
  const me=a&&a.i===HU&&myMain()&&!U.mode&&!G.stack.length&&!G.prompts.length&&!G.over,go={4:me&&k<4&&ME().bf.some(canAtk)&&(G.atkd!==G.turns||G.xc>0)?['atk','Attack now']:me&&k<4&&canCombat()&&['combat','Go to combat without attacking'],6:me&&['end','End your turn']};
  return`<ol class="ph" aria-label="Phase">${['Upkeep','Draw','Main 1','Combat','Main 2','End'].map((n,x)=>{const j=x+1,on=j===Math.max(1,k)&&k>=0;return`<li${on?' class="on" aria-current="step"':''}>${go[j]&&!on?`<button data-a="${go[j][0]}" title="${go[j][1]}">${n}</button>`:n+(on&&t?`<small>${t}</small>`:'')}</li>`}).join('')}</ol>`}
// the top card of your library is shown when you may play it or look at it any time (Mystic Forge, Vizier of the Menagerie)
const topSeen=p=>(stat(p,'tp').length||stat(p,'ltop').length)&&p.lib[0]&&p.lib[0].k!==HIDK?p.lib[0]:null;
function pile(z,n){const p=ME(),t=z==='lib'?topSeen(p):p[z].at(-1),im=t&&imgOf(ik(t)),top=z==='lib'&&t;return`<button class="pile z${z}${top?' top':''}" data-a="zone" data-p="${HU}" data-z="${z}"${top?` data-id="${t.id}"`:''} aria-label="${n}: ${p[z].length} cards${top?', top card '+esc(card(t).n):''}">${im?`<img src="${esc(im.u)}" alt="" data-q="${im.q}" data-k="${esc(ik(t))}">`:''}<b>${p[z].length}</b>${top?`<i class="ptop" lang="en">${esc(card(t).n)}</i>`:''}<span>${n}</span></button>`}
function stats(){
  const p=ME(),cd=cdOf(p),pool=Object.entries(p.pool).filter(x=>x[1]>0),r=(n,v,x='',id='')=>`<div${id?` id="${id}"`:''}><span>${n}</span>${x}<b>${v}</b></div>`;
  if(U.lf!=null&&U.lf!==p.life){U.ld={n:p.life-U.lf+(U.ld&&performance.now()-U.ld.t<2500?U.ld.n:0),t:performance.now()}}U.lf=p.life;
  const ich=G.ich?`<div class="ich">${esc(G.ich)}</div>`:'';
  const d=U.ld&&performance.now()-U.ld.t<4000&&U.ld.n?`<i class="${U.ld.n<0?'bad':'gd'}">${U.ld.n>0?'+':'−'}${Math.abs(U.ld.n)}</i>`:'';
  return`<button class="st${ruleT()?.p.has(HU)?' rtg':''}" data-a="pl" data-p="${HU}" aria-label="Your stats">${ich}${r('Life',p.life,d,'life')}${r('Mana',avail(p))}${pool.length?r('Pool',pool.reduce((a,x)=>a+x[1],0)):''}${r('Hand',p.hand.length)}${cd?r('Cmdr.<em> damage</em>',cd+'/21'):''}${[['poison','Poison'],['energy','Energy'],['experience','Experience']].map(([k,t])=>p.pm?.[k]?r(t,p.pm[k]+(k==='poison'?'/10':'')):'').join('')}${p.spd?r('Speed',p.spd+'/4'):''}${p.ring?r('Ring',p.ring+'/4'):''}${(p.em||[]).map(i=>`<div title="${esc(descr(card(i)).join(' · '))}"><b>${esc(card(i).n)}</b></div>`).join('')}${G.mon===HU?'<div><b>Monarch</b></div>':''}</button>`}

// ---------- Detail area and main button ----------
const row=(id,k,c,h,t,x='')=>`<div class="sr ${k}" ${id}>${c}<div><b>${h}</b><span>${t}</span>${x}</div></div>`;
const fxLine=(f,it)=>{const t=f.tg!=null&&byId(f.tg);return cap(fxTn(f,it.ai&&it.p!==HU?fnum(f,G.players[it.p],{...it,...it.it}):null))+(t?`: ${card(t).n}${t.c===HU?' (yours)':''}`:f.tf!=null?f.op==='G'?` (${f.tf?G.players[f.tf].name:'yours'})`:`: ${f.tf?G.players[f.tf].name:'you'}`:'')};
function stRow(it,n){const c=card(it.c),p=G.players[it.p],mine=it.p===HU,t=it.ctr!=null&&G.stack.find(s=>s.id===it.ctr),g=G.stack.at(-1)!==it&&goneBy(G.stack.at(-1)),fs=it.fx||c.fx.filter(f=>f.tr==='S'),
  lost=fs.some(f=>f.tg!=null)&&fs.every(f=>f.tg==null||(!byId(f.tg)&&where(f.tg)?.z!=='gy')||g&&g.has(f.tg));
  return{c,p,mine,lost,w:lost?'The target will be gone, the effect fizzles.':t?`Counters ${t.p!==HU?G.players[t.p].name+'’s ':'your '}${card(t.c).n}.`:fs.map(f=>fxLine(f,it)).filter(Boolean).join('. ')||(c.perm?typ(c.t):'See the card for its effect'),d:c.perm&&!it.trig&&it.ctr==null&&!lost?descr(c):null}}
function list(){ // your effects, then the stack
  const p=ME(),T=p.tr,S0=[...G.stack].reverse(),h=[];
  T.slice(0,4).forEach((t,k)=>{const on=k===0,v=tnum(t),run=on&&U.run?.ms,c={...t.src,id:-9-t.id};
    h.push(row(`data-tr="${t.id}"`,on?'on':'',cardEl(c,{a:'noop'}),`${esc(t.n)}${t.k>1?' ×'+t.k:''}`,(t.f.pay||t.f.price?(t.f.pay?'Pay ':'You may pay ')+esc(costT(...(t.f.pay||t.f.price).split('|')))+': ':'')+esc(cap(fxTn(t.f,tnum(t))||'Effect')),
      (on&&v!==false&&(U.hold||v==null||t.f.op==='nec')?`<label class="nr">Number <input type="number" id="t${t.id}" value="${v??1}" min="0"></label>`:'')+(run?`<i class="pb"><i style="animation-duration:${run}ms;animation-delay:-${Math.round(performance.now()-U.run.t0)}ms${U.hold?';animation-play-state:paused':''}"></i></i>`:'')+
      (on?'':`<span class="row">${B('trf','First',`data-id="${t.id}"`)}${B('trx','Skip',`data-id="${t.id}"`)}</span>`)))});
  if(T.length>4)h.push(`<p class="dim">and ${T.length-4} more effects</p>`);
  S0.slice(0,4).forEach((it,k)=>{const r=stRow(it);h.push(row(`data-st="${it.id}"`,r.mine?'me':hits1(it)?'bd':'',cardEl(it.c,{a:'noop'}),`${T.length+S0.length>1?T.length+k+1+'. ':''}${r.mine?'Your':esc(r.p.name)+':'} ${esc(r.c.n)}`,esc(r.w)))});
  return h.join('')}
const hits1=it=>it.p&&((it.fx||[]).some(f=>hits0(f,it))||it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===HU);
// ---- card details: one sheet with everything about a card. Read from the game only; what the engine doesn't keep isn't shown.
// what a card does, sorted by when it matters. descr() writes the sentences, once per group
const FXG=[['Always',f=>f.tr==='N'],['When you cast it',f=>f.tr==='S'||f.tr[0]==='o'],['Triggers by itself',f=>!fxAct(f)&&f.tr!=='N'&&f.tr!=='S'&&f.tr[0]!=='o'],['You can activate',f=>fxAct(f)]];
const fxAct=f=>/^[aqLG]/.test(f.tr)||/^g[^l]/.test(f.tr)||f.tr[0]==='y'&&f.tr.length>1; // the same prefixes trT() writes as "cost: effect"
const doesOf=c=>FXG.map(([n,t],k)=>[n,descr({...c,kw:k?'':c.kw,mana:k===3?c.mana:null,fx:c.fx.filter(t)})]).filter(x=>x[1].length);
// keywords a permanent has now, printed or from other cards
const kwNow=i=>[...new Set((card(i).kw||'')+(anthems(i).k||''))].filter(k=>KN[k]&&has(i,k));
// its state right now, one short line each
function nowOf(i,w){
  const c=card(i),R=[],nmP=p=>p.i===HU?'you':p.name,L=(t,x,k='')=>R.push([t,x,k]);
  for(const it of G.stack){const f=(it.fx||[]).some(f=>f.tg===i.id||(f.tgs||[]).some(x=>tgo(x).tg===i.id));
    if(it.c?.id===i.id)L('On the stack',it.trig?stRow(it).w:'It is being cast','hot');else if(f)L('Targeted by',`${card(it.c).n} (${nmP(G.players[it.p])})`,'hot')}
  for(const t of ME().tr||[])if(t.s===i.id)L('Waiting for you',cap(fxTn(t.f,tnum(t))||'Effect'),'hot');
  if(w?.z==='bf'){
    const at=G.cb?.atks.find(a=>a.id===i.id),by=at&&(G.cb.bl[i.id]||[]).map(byId).filter(Boolean),bl=G.cb&&Object.keys(G.cb.bl).filter(k=>G.cb.bl[k].includes(i.id)).map(k=>byId(+k)).filter(Boolean),on=i.at!=null&&byId(i.at),hold=atts(i);
    if(at)L('Attacks',(at.pw!=null&&byId(at.pw)?card(byId(at.pw)).n:nmP(G.players[at.def]))+(by.length?', blocked by '+by.map(x=>card(x).n).join(', '):''),'hot');
    if(bl?.length)L('Blocks',bl.map(x=>card(x).n).join(', '),'hot');
    if(i.tap)L('Tapped','');
    if(i.sick&&c.cr&&!has(i,'H'))L('New this turn','can’t attack yet');
    const pt=c.cr&&ptParts(i);if(pt)L('Power / toughness',pt);
    const K=kwNow(i).filter(k=>!(c.kw||'').includes(k));if(K.length)L('Also has',K.map(k=>KN[k]).join(', '));
    const G1=abils(i).filter(f=>!c.fx.includes(f));if(G1.length)L('Granted',descr({...c,kw:'',mana:null,fx:G1}).join('; '));
    const C=ctrs(i);if(C.length)L('Counters',C.map(([k,n])=>ctLang(k,n,c)).join(', '));
    if(i.dmg>0&&i.dmg<99)L('Damage',`${i.dmg} marked`,'hot');
    if(on)L('Attached to',card(on).n);if(hold.length)L('Carries',hold.map(x=>card(x).n).join(', '));
    const gd=c.cr?goaders(i):[];if(gd.length)L('Goaded by',gd.map(k=>nmP(G.players[k])).join(', '));
    if(i.sad!=null&&i.sad===G.turns)L('Saddled','this turn');if(i.ring)L('Ring-bearer','');if(i.rg)L('Regenerates','the next time it would be destroyed this turn');
    if(i.anchor)L('Chosen',i.anchor);if(i.nmd)L('Chosen name',i.nmd);
    if(c.bat&&G.players[i.pr])L('Protected by',nmP(G.players[i.pr]));
    if(i.c!==i.o)L('Owner',nmP(G.players[i.o]))}
  const tx=G.players[i.o]?.tax?.[i.id],cd=G.players.filter(q=>q.cd?.[i.id]>0);
  if(tx)L('Commander tax','+'+tx);if(cd.length)L('Commander damage',cd.map(q=>`${nmP(q)} ${q.cd[i.id]}/21`).join(', '));
  return R}
// where a creature's power and toughness come from: printed, counters, until end of turn, other effects
function ptParts(i){const c=card(i),sg=n=>n<0?'−'+-n:'+'+n,p1=i.p1||0,mp=i.mp||0,mq=i.mq||0,r=[];
  if(p1)r.push(`counters ${sg(p1)}/${sg(p1)}`);if(mp||mq)r.push(`until end of turn ${sg(mp)}/${sg(mq)}`);
  if(/^\d+$/.test(c.p)&&/^\d+$/.test(c.q)){const op=pow(i)-+c.p-p1-mp,oq=tou(i)-+c.q-p1-mq;if(op||oq)r.push(`other cards ${sg(op)}/${sg(oq)}`)}
  return r.length?`printed ${c.p}/${c.q}, ${r.join(', ')}`:''}
// what happened with it: the log lines that name it, newest first. The log knows names, not single copies.
function pastOf(i,n=6){const c=card(i);if(!c.n||c.n===HIDK||i.k===HIDK||i.vr==='fd')return[];
  const q=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),re=new RegExp(`(^|[^\\p{L}\\p{N}])(${[...new Set([c.n,SHORT(i)])].map(q).join('|')})(?![\\p{L}\\p{N}]|[ -]\\p{Lu})`,'u'),R=[];
  for(let k=G.log.length-1;k>=0&&R.length<n;k--){const l=G.log[k];if(l.k!=='turn'&&typeof l.s==='string'&&re.test(l.s))R.push(l)}return R}
const ZNM={hand:'in hand',gy:'in the graveyard',ex:'in exile',cmd:'in the command zone',lib:'in the library'};
function cinfo(i,o={}){
  const w=where(i.id),c=card(i),on=w?.z==='bf',own=w&&w.p.i===HU,hand=own&&(w.z==='hand'||w.z==='cmd')&&!c.land,D=doesOf(c),N=nowOf(i,w),H=pastOf(i),pw=w&&G.players[on?i.c:w.p.i];
  const num=c.cr?(on?pow(i)+'/'+tou(i):c.p+'/'+c.q):c.loy!=null?String(on?i.loy??c.loy:c.loy):c.bat?String(on?i.ct?.defense||0:c.dfn):'';
  const sec=(t,h,k='')=>h?`<section class="cxs ${k}"><h3>${t}</h3>${h}</section>`:'';
  return`<article class="cx k${kcol(c)}"><div class="cxp">${cardEl({...i,id:-5},{a:'noop',bf:on})}</div>
  <div class="cxb"><header><div><h2 lang="en">${esc(c.n)}</h2>${i.vr==='fd'&&i.k!==HIDK&&seesDown(ME(),i)?`<p>The card is <b lang="en">${esc(card({...i,vr:null}).n)}</b>.</p>`:''}<p>${c.cost?`<span class="cxc">${pips(c.cost)}</span>`:''}<span>${esc(typ(c.t))}</span></p>${pw?`<p class="dim">${pw.i===HU?'Yours':esc(pw.name)}${on?`, on the battlefield`:ZNM[w.z]?', '+ZNM[w.z]:''}</p>`:''}</div>${num?`<b class="cxn" title="${c.cr?'Power / toughness':c.bat?'Defense':'Loyalty'}">${num}</b>`:''}</header>
  ${manual(c)?manBox(c):''}${hand&&o.pay?`<p class="pay">${esc(payText(payFor(i)))}</p>`:''}
  <div class="cxg">${sec('Right now',N.length?`<dl>${N.map(([t,x,k])=>`<div class="${k}"><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>`:'','now')}${
    D.map(([t,L])=>sec(t,`<ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`,'does')).join('')||sec('What it does',`<p class="dim">${c.land?'A land without other abilities.':'No automatic effect.'}</p>`)}${
    sec('What happened',H.length?`<ol>${H.map(l=>`<li class="${bad(l.k)}"><small>R${l.r||1}</small>${esc(l.s)}</li>`).join('')}</ol>`:'','past')}</div></div></article>`}
// everything has to fit without scrolling: the text gets a little smaller, then the sheet grows (.cxtall), then older log lines go
function fitInfo(e){const x=e?.querySelector?.('.cx');if(!x||!e.clientHeight)return;const P=[...x.querySelectorAll('.past li')],over=()=>e.scrollHeight>e.clientHeight+1||x.scrollWidth>x.clientWidth+1;
  for(const[f,n,tall]of[[1,6],[.93,6],[1,6,1],[.93,6,1],[.88,5,1],[.83,4,1],[.78,3,1],[.72,2,1],[.66,1,1],[.6,1,1]]){
    x.style.setProperty('--df',f);P.forEach((l,k)=>l.hidden=k>=n);e.classList.toggle('cxtall',!!tall);if(!over())return}}
// log: one block per turn, with one section per player
function blocks(L){const R=[];let b=null;for(const l of L){if(l.k==='turn'||!b){const tn=l.k==='turn';b={p:tn?l.p:-1,t:tn?l.s:l.r?`Round ${l.r}`:'Before the first turn',S:[]};R.push(b);if(tn)continue}
    let x=b.S.at(-1);if(!x||x.p!==l.p){x={p:l.p,L:[]};b.S.push(x)}x.L.push(l)}return R}
// the log shows the newest first everywhere: turns, players within a turn, and lines within a player
const lnew=b=>({...b,S:[...b.S].reverse().map(x=>({...x,L:[...x.L].reverse()}))});
const pn=p=>p<0?'General':p?G.players[p].name:'You';
const blk=(b,o)=>{const[,rn,wer]=b.t.match(/^(Runde \d+)(?:: (.*))?$/)||[,b.t,''];return`<details class="lb p${b.p}"${o?' open':''}><summary><b>${esc(wer||rn)}</b>${wer?`<span>${esc(rn)}</span>`:''}</summary>${b.S.map(x=>`<div class="ls p${x.p}"><b>${esc(pn(x.p))}</b><div>${x.L.map(l=>`<p class="${bad(l.k)}">${esc(l.s)}</p>`).join('')}</div></div>`).join('')||'<p class="dim">Nothing happened.</p>'}</details>`};
const logs=n=>{const B=blocks(G.log.slice(-Math.max(n,30)));return`<div class="ev" id="ev">${B.slice(-3).reverse().map(b=>blk(lnew(b),1)).join('')}</div>`};
// what happened since the last click
// combat as a list: per attacker its blockers, damage bars and trample share. v = preview
const wem=k=>k===HU?'you':esc(G.players[k].name),wer=r=>r.wn!=null?esc(r.wn):wem(r.d); // whom a combat row attacks: a player, or a planeswalker or battle
// the target chosen in attack mode, for the text
const defNm=d=>{if(typeof d!=='string')return esc(G.players[d].name);const i=byId(+d.slice(1));return i?esc(card(i).n):''};
const kTxt=(r,v,q=1)=>{const tr=r.t,bz=r.b.filter(b=>b.z),S=[...bz.map(b=>`<i style="flex:${b.z}">${b.z}</i>`),tr?`<i class="t" style="flex:${tr}">${tr}</i>`:''].join(''),m=new Map();for(const b of r.b){const k=b.n+(b.tot?'†':''),x=m.get(k)||{n:b.n,z:0,q:0,tot:b.tot};x.z+=b.z;x.q++;m.set(k,x)}
  if(!r.g)return`<span><b class="${r.d===HU?'bad':'gd'}">${q>1?q+'× ':''}${r.p}</b> damage to ${wer(r)}</span>`;
  return(tr?`<span class="kb" aria-hidden="true">${S}</span>`:'')+(tr?`<span class="kt">${tr} tramples through to ${wer(r)}</span>`:r.b.length?`<span class="dim">nothing gets through</span>`:'')+[...m.values()].map(x=>`<span>${v?'':'blocked by '}<b>${x.q>1?x.q+'× ':''}${esc(x.n)}</b>${v?' blocks':''}: takes ${x.z}${x.tot?', <b class="bad">dies</b>':''}</span>`).join('')+(r.b.length?'':'<span>blocked</span>')+(r.x?`<span>${v?'It takes':'takes in return'} ${r.x}${r.tot?', <b class="bad">dies</b>':''}</span>`:'')};
const kGrp=R=>{const m=new Map();for(const r of R){const k=r.g?r.id:[r.n,r.k,r.d,r.w,r.p,r.tot].join('|');m.has(k)?m.get(k).q++:m.set(k,{r,q:1})}return[...m.values()]};
const ksNeu=()=>G.ks&&G.ks.t===G.turns&&!(U.ksd>=G.ks.n)&&!G.cb;
const ksBox=()=>{U.ksv=G.ks.n;const D=new Map();for(const r of G.ks.R){const k=r.w!=null?'w'+r.w:r.d,x=D.get(k)||[0,0,r];x[0]+=r.p;x[1]+=r.t;D.set(k,x)}
  return`<div class="kbx"><h2>${G.ks.c!==HU?`Attack by ${esc(G.players[G.ks.c].name)}`:'Your attack'}</h2><p class="big">${[...D.values()].map(([p,t,r])=>`<b class="${r.d===HU&&p?'bad':''}">${p}</b> damage to ${wer(r)}${t?`, including <b class="kt">${t} trample</b>`:''}`).join('<br>')}</p>${kGrp(G.ks.R.filter(r=>r.g||r.p||!G.players[r.d].dead)).map(({r,q})=>`<div class="kr"><b>${q>1?q+'× ':''}${esc(r.n)}</b> <span class="dim">${r.k}</span>${kTxt(r,0)}</div>`).join('')}</div>`};
const ksOff=()=>{if(U.ksv){U.ksd=U.ksv;U.ksv=0}};
const neu=()=>{const K=ksNeu(),B=K?ksBox():'',L=G.log.filter(l=>l.n>(U.seen??G.lc)&&l.k!=='turn'&&!(K&&l.ks)),it=G.stack.at(-1);if(it&&!it.trig&&L.at(-1)?.s.endsWith(`casts ${card(it.c).n}.`))L.pop();return B+(L.length?`<div class="neu"><b>Just happened</b>${L.slice(-9).map(l=>`<p class="${bad(l.k)}">${esc(l.s)}</p>`).join('')}</div>`:'')};
// the spell or ability that resolves next: picture on the left, next to it what it does now and the text of the card, sorted
function stackCard(it,r,who,k){const c=r.c,p=[c.cost?`<span class="cxc">${pips(c.cost)}</span>`:'',c.t?`<span>${esc(typ(c.t))}</span>`:'',c.cr&&c.p!=null?`<b>${c.p}/${c.q}</b>`:''].join(''),D0=c.fx&&c.n!==HIDK?doesOf(c):[],perm=!it.trig&&c.perm&&!r.lost,now=perm&&D0.length?'Enters the battlefield when it resolves.':r.w,
    D=D0.filter(([,L])=>r.d?.length||L.join('. ')!==now).map(([t,L])=>[t==='When you cast it'?'Card text':t,L]);
  return`<div class="ci one sone ${k}" data-st="${it.id}">${cardEl(it.c,{a:'noop'})}<div><span class="dim">${who}</span><h2 lang="en">${esc(c.n)}</h2>${p?`<p class="sty">${p}</p>`:''}
    <section class="cxs now"><h3>Happens now</h3>${r.d?.length&&!perm?`<div class="ds">${r.d.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:`<p class="big">${esc(now)}</p>`}</section>${
    D.length?`<div class="stx">${D.map(([t,L])=>`<section class="cxs does"><h3>${t}</h3><ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}</div>`:''}</div></div>`}
// a look at another player's hand (request 75): the names come with the engine's own prompt, for its player only, and are
// shown only while that prompt is open. They are text: no card lookup, no image, no log line.
const lookHand=P=>{const v=P?.h===HU&&P.privateHand,L=v&&G.players[v.seat]&&Array.isArray(v.names)&&v.names;if(!L)return'';
  return`<section class="pvh"><h3>${v.seat===HU?'Your hand':'Hand of '+esc(G.players[v.seat].name)} <span class="dim">${L.length} card${L.length===1?'':'s'}</span></h3>${
    L.length?`<ul>${L.map(n=>`<li lang="en">${esc(n)}</li>`).join('')}</ul>`:'<p class="dim">No cards in hand.</p>'}</section>`};
// the engine's options as buttons, in its order: numbers and colours side by side, everything else in one or more columns
function ruleOpts(P){const O=P.options.map(String),kc=t=>Object.keys(PCN).find(k=>PCN[k]===t),col=O.every(kc),num=O.every(t=>/^\d+(–\d+)?$/.test(t));
  return`<div class="rps${P.optionTargets?' tg':''}${col?' col':num?' num':O.length>12?' many dense':O.length>4?' many':''}">${O.map((t,j)=>`<button class="b" data-a="rulePick" data-seq="${P.seq}" data-pick="${j}">${col?pips(kc(t)):''}<span>${esc(t)}</span></button>`).join('')}</div>`}
// "choose a card name" (P.names is what it has to be): suggestions from the table, any other card through the search box.
// U.nmq keeps the text while the table is drawn again.
function nameHits(P,q){
  const n=norm(q||'').trim();
  const L=n?[...NAMES.filter(x=>norm(x).startsWith(n)&&nameFits(x,P.names)),...NAMES.filter(x=>{const y=norm(x);return y.includes(n)&&!y.startsWith(n)&&nameFits(x,P.names)})].slice(0,12):P.options;
  return L.length?L.map(x=>`<button class="b" data-a="ruleName" data-seq="${P.seq}" data-name="${esc(x)}"><span lang="en">${esc(x)}</span></button>`).join(''):`<p class="dim">${n?'No card has this name.':'Type the name of a card.'}</p>`}
function nameBox(P){
  if(U.nms!==P.seq){U.nms=P.seq;U.nmq=''}
  return`<label class="nmb">Card name <input id="nmq" data-c="nmq" value="${esc(U.nmq)}" autocomplete="off" spellcheck="false" placeholder="Search all cards"></label><div class="rps many" id="nmr">${nameHits(P,U.nmq)}</div>`}
// current step: content of the detail area, main button, side buttons
const PHN=['Untap','Upkeep','Draw','Main 1','Combat','Main 2','End'];
// Tempo "Flowing": the main button always goes on, the one beside it skips to your turn. Decisions keep their own words.
function step(){const s=stepAll();if(U.strike&&!U.wait&&G.cb&&!G.over)s.h=`<h2>${strikeStage()===1?'First-strike damage':'Regular damage'}</h2>`+s.h.replace(/^<h2>.*?<\/h2>/,'');return FLOW()&&!G.over?flowBtns(s):s}
function flowBtns(s){
  const theirs=G.active!==HU,skip=theirs?[['fast','Skip turn']]:[],a=s.main[0];
  if(U.wait==='stack'&&a==='hold')s.main=['ok','Continue'],s.alt=skip;
  else if(['ok','pass'].includes(a))s.main=[a,'Continue'],s.alt=a==='pass'&&!theirs&&combatStop()?[['passc','Skip combat']]:skip;
  else if(['go','fast'].includes(a)){s.main=['go','Continue'];s.alt=U.run&&ME().tr[0]?(U.hold?[['trx','Skip effect',`data-id="${ME().tr[0].id}"`]]:[['hold','Wait']]):skip}
  return s}
function stepAll(){
  const me=ME(),P=G.prompts[0],it=G.stack.at(-1),M=U.mode,t=me.tr[0],big=1;
  if(G.over){const o=G.over,s=G.net?G.sts?.[HU]||{ctr:0,rem:0,wipe:0,dmg:0}:G.st;return{big,h:`<h2>${o.draw?'Draw':(G.net?o.w===HU:o.win)?'Won':'Lost'} in round ${G.round}</h2><p>${(G.net?o.w===HU:o.win)?'':esc(o.why.charAt(0).toUpperCase()+o.why.slice(1))+'. '}Against you: ${s.ctr} spells countered, ${s.rem} cards removed, ${s.wipe} board wipes, ${s.dmg} damage.</p>`+logs(30),...(G.net?onHost()?{main:['again','Back to the table'],alt:[['setup','Leave the table']]}:{main:ON.rematch?['noop',`Ready again. Waiting for ${esc(ON.room?.seats.find(s=>s.id===ON.room.host)?.name||'the host')} …`]:['onagain','Play again with this table'],alt:[['setup','Leave the table']]}:{main:['again','Play again'],alt:[['setup','Change decks'],['mHome','Main menu']]})}}
  if(netWatch()){const o=owner(),off=o!=null&&!onlineIds().has(G.net.ids[o]); // online: someone else decides, this browser only shows the table
    return{h:`<h2>${o!=null&&isMe(o)||NET.wait?'One moment …':o!=null?'Waiting for '+(G.open?.length>1?G.open:[o]).map(k=>esc(G.players[k].name)).join(', '):esc(G.players[Math.max(0,G.active)].name)+'’s turn'}</h2><p class="dim">${off?'The connection is lost. The seat is kept for a while, then the computer plays on.':NET.wait?'Your action is on its way to the table.':'You can look around the table meanwhile. When it is your turn to decide, the buttons come back by themselves.'}</p>`+(P?.pub?`<p><b>${esc(P.pub)}</b></p>`:'')+logs(12),main:['noop','Waiting …','disabled','n'],alt:[]}}
  if(P?.t==='counterPay')return{big,h:`<h2>Pay ${P.cost} mana?</h2><p>Pay to keep your spell or ability from being countered.</p>`,
    main:['payun','Pay '+P.cost+' mana',planPay(me,{g:P.cost,pips:[],x:0})?'':'disabled'],alt:[['skip','Decline']]};
  if(P?.t==='rulePick'&&P.privateHand&&P.names==null&&P.options.length===1)return{big,h:'<h2>'+esc(P.title)+'</h2>'+lookHand(P),
    main:['rulePick','Continue',`data-seq="${P.seq}" data-pick="0"`],alt:[]};
  if(P?.t==='rulePick')return{big,h:'<h2>'+esc(P.title)+'</h2>'+lookHand(P)+
    (P.names!=null?nameBox(P):ruleOpts(P)),
    main:['noop','Choose','disabled'],alt:[]};
  if(P?.t==='textChoice'){
    const title=P.ids?'Choose a target permanent':P.from?'Replace '+P.from+' with…':'Choose a color word or basic land type';
    const options=P.ids?P.ids.map(byId).filter(Boolean).map(i=>
      `<button class="b" data-a="textChoice" data-seq="${P.seq}" data-id="${i.id}">${esc(card(i).n)} · ${esc(G.players[i.c].name)} #${i.id}</button>`):
      wordGroups.filter(g=>!P.from||g.includes(P.from)).flat().filter(w=>w!==P.from).map(w=>
      `<button class="b" data-a="textChoice" data-seq="${P.seq}" data-word="${w}">${w}</button>`);
    return{big,h:'<h2>'+esc(title)+'</h2>'+options.join(''),main:['noop','Choose','disabled'],alt:[]};
  }
  if(P?.t==='legend')return{big,h:'<h2>Legend rule</h2><p>Choose one '+esc(P.name)+' to keep. The others go to their owners’ graveyards.</p>'+
    P.ids.map(id=>byId(id)).filter(Boolean).map(i=>`<button class="b" data-a="legend" data-id="${i.id}">Keep #${i.id} · ${i.tap?'Tapped':'Untapped'}${i.cmd?' · Commander':''}${card(i).cr?' · '+pow(i)+'/'+tou(i):''}</button>`).join(''),
    main:['noop','Choose a permanent','disabled'],alt:[]};
  if(P?.t==='trOrder'){
    const choices=P.entries.map(id=>G.stack.find(x=>x.id===id)).filter(Boolean);
    return {big,h:'<h2>Order your triggers</h2><p>Choose which of these resolves first.</p>'+
      choices.map(it=>`<button class="b" data-a="trOrder" data-entry="${it.id}">${esc(card(it.c).n)} · ${esc(stRow(it).w)}</button>`).join(''),
      main:['skip','Keep remaining order'],alt:[]};
  }
  if(M?.k==='pk'){const sp=M.sp,n=M.ids.length;return{big,h:`<h2>${sp.max<90?`Choose ${sp.min===sp.max?'':'up to '}${sp.max}`:'Choose any number'}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.n),esc(cap(fxT(M.f))))+(sp.pl?`<div class="row">${(sp.seats?alive().filter(q=>sp.seats.includes(q.i)):sp.po?foes(ME()):alive()).map(q=>`<button class="b${M.ids.includes('P'+q.i)?' p':''}" data-a="pkp" data-p="${q.i}">${q.i!==HU?esc(q.name):'You'}</button>`).join('')}</div>`:'')+(sp.z==='bf'&&!sp.po?`<p class="dim">${sp.say||'Possible targets have a green border.'}</p>`:''),main:['pkok',n?`Confirm (${n})`:'Continue without a choice',n>=sp.min&&(!sp.two||swapOrder(ME(),swapFor(M.f,M.t.s),M.ids.map(byId)))&&(!sp.go||sp.go(M.ids))?'':'disabled'],alt:[]}}
  if(M?.k==='mo'&&M.spr){const i=where(M.i).c,q=M.ids.length?payFor(i,null,0,{md:[...M.ids].sort()}):null;return{big,h:`<h2>${M.spr.t?'Choose a tier':'Choose one or more modes'}</h2>`+row('','on',cardEl({...i,id:-9},{a:'noop'}),esc(M.t.n),q?`Costs ${q.n} mana in total.`:'Each mode costs extra.')+`<div class="opt">${M.t.opts.map((o,k)=>{const F=o[0],z=payFor(i,null,0,{md:M.spr.t||M.ids.includes(k)?[k]:[...M.ids,k].sort()}),dead=ask({...M.t,f:{...F,m:0},opts:null})==='-';return`<button class="b${M.ids.includes(k)?' p':''}" data-a="mopt" data-n="${k}"${dead||!z.ok?' disabled':''}>+${M.spr.L[k].cmc} mana: ${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':!z.ok?' (too expensive)':''}</button>`}).join('')}</div>`,main:M.mx>1?['mook',q?`Cast for ${q.n} mana`:'Cast',q?.ok?'':'disabled']:['cancel','Cancel','','n'],alt:M.mx>1?[['cancel','Cancel','']]:[]}}
  if(M?.k==='mo'&&M.t.pw){const W=M.t.pw,sm=M.ids.reduce((a,j)=>a+W[j+1],0);return{big,h:`<h2>Distribute up to ${W[0]} pawprints</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.t.n),`Distributed: ${sm} of ${W[0]}. You can choose the same mode more than once.`)+`<div class="opt">${M.t.opts.map((o,k)=>{const n=M.ids.filter(j=>j===k).length,dead=ask({...M.t,f:o[0],opts:null})==='-',zu=sm+W[k+1]>W[0];return`<button class="b${n?' p':''}" data-a="mopt" data-n="${k}"${dead||zu?' disabled':''}>${n?n+'× ':''}${W[k+1]} pawprint${W[k+1]>1?'s':''}: ${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':''}</button>`}).join('')}</div>`,main:['mook',`Confirm (${sm}/${W[0]})`,sm?'':'disabled'],alt:[['mozr','Clear',sm?'':'disabled'],['trx','None of these',`data-id="${M.t.id}"`]]}}
  if(M?.k==='mo'&&M.t.f.a[1]){const mx=M.mx,full=M.ids.length>=mx,up=M.t.f.a[1]==='ru';return{big,h:`<h2>Choose ${up?'up to ':''}${mx}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.t.n),`Chosen: ${M.ids.length} of ${mx}. You can choose the same mode more than once.`)+`<div class="opt">${M.t.opts.map((o,k)=>{const n=M.ids.filter(j=>j===k).length,F=o[0],dead=!['pa','pl','U','R'].includes(F.op)&&ask({...M.t,f:F,opts:null})==='-';return`<button class="b${n?' p':''}" data-a="mopt" data-n="${k}"${dead||full?' disabled':''}>${n?n+'× ':''}${esc(cdT(F))}${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':''}</button>`}).join('')}</div>`,main:['mook',`Confirm (${M.ids.length}/${mx})`,(up?M.ids.length:full)?'':'disabled'],alt:[['mozr','Clear',M.ids.length?'':'disabled'],['trx','None of these',`data-id="${M.t.id}"`]]}}
  if(M?.k==='mo'){const mx=M.mx;return{big,h:`<h2>${mx>1?(mx>=M.t.opts.length?'Choose one or more':'Choose '+mx):'Choose one'}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.t.n),'')+`<div class="opt">${M.t.opts.map((o,k)=>{const F=o[0],dead=!['pa','pl','U','R'].includes(F.op)&&ask({...M.t,f:F,opts:null})==='-';return`<button class="b${M.ids.includes(k)?' p':''}" data-a="mopt" data-n="${k}"${dead?' disabled':''}>${esc(cdT(F))}${esc(cap(o.map(fxT).join(' and ')))}${dead?' (no target)':''}</button>`}).join('')}</div>`,main:mx>1?['mook',`Confirm (${M.ids.length})`,M.ids.length?'':'disabled']:['trx','None of these',`data-id="${M.t.id}"`,'n'],alt:mx>1?[['trx','None of these',`data-id="${M.t.id}"`]]:[]}}
  if(M?.k==='tgt')return{big,h:`<h2>${M.st==='me'?(M.f.op==='mc'?'From which card?':'Choose your creature'):'Choose a target'}</h2>`+row(`data-tr="${M.t.id}"`,'on',cardEl({...M.t.src,id:-9},{a:'noop'}),esc(M.n),esc(cap(fxT(M.f))),tnum(M.t)!==false?`<label class="nr">Number <input type="number" id="t${M.t.id}" value="${tnum(M.t)??1}" min="0"></label>`:'')+(aimsSeat(M.f)?`<div class="row">${alive().filter(q=>M.f.op==='lookHand'?lookHandOk(me,M.f,q):mayAim(me,q,M.t)&&(q.i!==HU||!foeOnly(M.f))&&!aimedBefore(M.t).includes('p'+q.i)).map(q=>B('tp',q.i!==HU?esc(q.name):'You',`data-p="${q.i}"`)).join('')}</div>`:`<p class="dim">Possible targets have a green border.</p>`),main:['cancel',M.f.op==='k'&&M.f.a[2]==='!'||M.f.op==='sux'&&M.f.a[1]!=='t'?'Sacrifice instead':M.f.op==='sux'?'Tap it instead':'Continue without target','','n'],alt:[]};
  if(M?.k==='cost'&&M.of==='team')return{big,h:`<h2>Tap creatures with total power ${M.sum} or more</h2><p>${esc(M.txt)}</p>`,main:['costok',`Tap (power ${powerSum(M.ids.map(byId).filter(Boolean))}/${M.sum})`,costFits(M)?'':'disabled'],alt:[['cancel','Cancel']]};
  if(M?.k==='cost'&&M.of==='vary'){const n=M.ids.length,w=esc(flT(M.flt==='Permanent'?'':M.flt)||(M.z==='bf'?'permanent':'card'));return{big,h:`<h2>${{S:'Sacrifice',T:'Tap',R:'Return to hand:',D:'Discard',H:'Exile from your hand:',G:'Exile'}[M.ty]} any number: ${w}${M.rnd?', at random':''}${M.min?` (at least ${M.min})`:''}</h2>${M.rnd?'<p>Mark as many cards as you want to discard. Which ones is random.</p>':''}<p>${esc(M.txt)}</p>`,main:['costok',`Pay (${n})`,costFits(M)?'':'disabled'],alt:[['cancel','Cancel']]}}
  if(M?.k==='cost')return{big,h:`<h2>${M.z==='bf'?`${{T:'Tap',R:'Return to hand:',bl:'Blight:'}[M.ty]||'Sacrifice'} ${M.n}× ${esc(flT(M.flt==='Permanent'?'':M.flt)||'permanent')}`:M.z==='gy'?`Exile ${M.n} from the graveyard`:`Discard ${M.n}× ${esc(flT(M.flt)||'card')}`}</h2><p>${esc(M.txt)}</p>`,main:['costok',`Pay (${M.ids.length}/${M.n})`,M.ids.length===M.n?'':'disabled'],alt:[['cancel','Cancel']]};
  if(M?.k==='atk'){const n=Object.keys(M.atk).length,by={};for(const d of Object.values(M.atk))by[d]=(by[d]||0)+1;const sum=Object.entries(by).map(([d,k])=>`${k} → <b>${defNm(/^w/.test(d)?d:+d)}</b>`).join(', ');return{big,h:`<h2>Who attacks?</h2><p>Click your creatures. They attack <b>${defNm(U.def)}</b>.</p>${n?`<p>Attacking now: ${sum}</p>`:''}<p class="dim">For a different target, click that opponent${M.W?.length?', planeswalker or battle':''} first.</p>`,main:['atkgo',n?`Attack with ${n}`:'Attack',n?'':'disabled','r'],alt:[['atkall','All'],['cancel','Cancel']]}}
  if(P?.t==='mull'){const l=me.hand.filter(i=>card(i).land).length,fr=G.opts.mull==='free';return{big,h:`<h2>Opening hand with ${l} ${l===1?'land':'lands'}</h2><p>${esc(G.start!==HU?G.players[G.start].name+' starts.':'You start.')}</p><p class="dim">${fr?`Mulligans are free, you always get 7 new cards.${me.mull?` So far ${me.mull}.`:''}`:me.mull?`Mulligan ${me.mull}${me.mull>1?`. If you keep, ${me.mull===2?'1 card goes':(me.mull-1)+' cards go'} to the bottom of the library.`:', still free.'}`:'The first mulligan is free.'}</p>${G.net&&G.open?.length>1?`<p class="dim">Everyone decides at the same time. Still choosing: ${G.open.filter(k=>k!==HU).map(k=>esc(G.players[k].name)).join(', ')}.</p>`:''}`,main:['keep','Keep'],alt:[['mull','Mulligan']]}}
  if(t&&U.wait==='ask'&&U.ask==='fof'){const T=me.lib.slice(0,+t.f.a[0]||5).sort((x,y)=>hv(me,y)-hv(me,x)),q=L=>`<div class="pl5">${L.map(i=>cardEl(i,{a:'noop'})).join('')}</div>`;return{big,h:`<h2>${esc(t.n)}: Which pile do you take?</h2><p class="dim">An opponent split the top cards like this. The other pile goes to the graveyard.</p>`+q(T.slice(0,1))+B('fof','Take this card','data-n="0"')+q(T.slice(1))+B('fof',`Take these ${T.length-1}`,'data-n="1"'),main:['fof',`Take ${T.length-1} cards`,'data-n="1"'],alt:[]}}
  if(t&&U.wait==='step')return{big,h:`<h2>${me.tr.length>1?me.tr.length+' effects waiting':'Your effect'}</h2>`+neu()+list(),main:['go','Do it'],alt:[['trx','Skip',`data-id="${t.id}"`]]};
  if(t&&U.wait==='ask'&&U.ask==='man'){const c=card(t.src);return{big,h:`<h2>You do this by hand</h2>`+(t.f.a[0]?`<div class="man"><b>${esc(trT(t.f))||'Effect:'}</b><span>“${esc(qt(t.f.a))}”</span></div>`:manBox(c))+(handOk()?'':'<p>Online this needs operator mode: ask the operator to switch it on, then come back to this effect.</p>')+`<div class="ci">${cardEl({...t.src,id:-5},{a:'noop'})}<div><h2 lang="en">${esc(t.n)}</h2><span class="dim">${esc(typ(c.t))}</span></div></div>`+neu(),main:['tr','Done',`data-id="${t.id}"`],alt:[['mute','Stop reporting this',`data-id="${t.id}"`]]}}
  if(t&&U.wait==='ask'){const k=U.ask,b={pay:['tr',t.f.pay==='|'?'Yes':t.f.pay?.[0]==='^'?'Choose targets':'Pay'],srch:['tr','Search for a card'],look:['tr','Look'],man:['tr','Done'],num:['tr','Do it']}[k]||['tr','Continue'];return{big,h:`<h2>${k==='man'?'You do this by hand':k==='pay'?'Do you want to?':'Your decision'}</h2>`+neu()+list(),main:[b[0],b[1],`data-id="${t.id}"`],alt:[k==='man'?['mute','Stop reporting this',`data-id="${t.id}"`]:['trx',k==='pay'?t.f.pay==='|'?'No':'Don’t pay':'Skip',`data-id="${t.id}"`]]}}
  if(t&&U.run){const n=me.tr.length;return{big,h:`<h2>${n>1?n+' effects one after another':'Effect'}</h2>`+list(),main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[['trx','Skip',`data-id="${t.id}"`]]:[['hold','Stop']]}}
  if(P?.t==='tax')return{big,h:`<h2>${esc(P.s)}</h2>`+neu()+`<p>${esc(G.players[P.p].name)}: ${esc(cap(fxT(P.f)))}, unless you pay ${P.n} mana.</p>`,main:['taxno','Don’t pay','','n'],alt:[['taxyes',`Pay ${P.n} mana`,planPay(me,{g:P.n,pips:[],x:0})?'':'disabled']]};
  if(P?.t==='dgs')return{big,h:'<h2>Venture into the dungeon</h2><p>Choose a dungeon.</p>',main:['dg0',DGN.lmp.n],alt:[['dg1',DGN.mad.n],['dg2',DGN.tomb.n]]};
  if(P?.t==='dgr')return{big,h:`<h2>${esc(DGN[P.d].n)}</h2><p>Choose the next room.</p>`,main:['dg0',esc(DGN[P.d].R[P.o[0]][0]+': '+DGN[P.d].R[P.o[0]][1].map(x=>fxT(parseFx('dg:'+x))).join(', '))],alt:P.o.slice(1).map((r,k)=>['dg'+(k+1),esc(DGN[P.d].R[r][0]+': '+DGN[P.d].R[r][1].map(x=>fxT(parseFx('dg:'+x))).join(', '))])};
  if(P?.t==='pcol'){const i=byId(P.id),C=['White','Blue','Black','Red','Green'];return{big,h:`<h2>${esc(P.s)}: choose a color</h2><p>${esc(i?card(i).n:'It')} gains protection from that color until end of turn.</p>`,main:['pcolx',C[0],'data-id="White"'],alt:C.slice(1).map(c=>['pcolx',c,`data-id="${c}"`])}}
  if(P?.t==='cty'){const m={};for(const z of['lib','hand','bf','gy','cz'])for(const i of me[z]||[])if(i.k!==HIDK&&card(i).cr)for(const t of(card(i).t.split('Creature ')[1]||'').replace(/^— /,'').split(' '))if(t)m[t]=(m[t]||0)+1;const L=[...new Set([me.typ,...Object.entries(m).sort((a,b)=>b[1]-a[1]).map(x=>x[0])].filter(Boolean))].slice(0,8);return{big,h:`<h2>${esc(P.s)}: choose a creature type</h2><p>Cards that refer to “the chosen type” use it.</p>`,main:['ctyx',esc(L[0]||'Human'),`data-id="${esc(L[0]||'Human')}"`],alt:L.slice(1).map(t=>['ctyx',esc(t),`data-id="${esc(t)}"`])}}
  if(P?.t==='nj'){const O=njOpts(me);return{big,h:`<h2>Ninjutsu</h2><p>Return an unblocked attacker to your hand and put a Ninja from your hand${njZone(me).length>me.hand.length?' or the command zone':''} onto the battlefield tapped and attacking?</p>`,main:['njno','No'],alt:O.map((o,k)=>['njx',esc(`${card(njZone(me).find(h=>h.id===o.n)).n} for ${card(byId(o.a)).n}`),`data-id="${k}"`])}}
  if(P?.t==='vote')return{big,h:`<h2>${esc(P.s)}: your vote</h2><p>${P.L.length?'Votes so far: '+esc(P.L.join(', '))+'.':'You vote first.'}${P.k>1?` You have ${P.k} votes.`:''}</p>`,main:['vta',esc(cap(P.l[0]))],alt:[['vtb',esc(cap(P.l[1]))]]};
  if(P?.t==='w2')return{big,h:`<h2>${esc(P.s)}: Which do you prefer?</h2>`+neu()+`<p>${esc(G.players[P.p].name)} lets you choose.</p>`,main:['w2a',esc(P.l[0])],alt:[['w2b',esc(P.l[1])]]};
  if(P?.t==='cmz'&&!P.un){const zn={gy:'your graveyard',ex:'exile',hand:'your hand',lib:'your library'}[P.z]||P.z;return{big,h:`<h2>Your commander ${esc(P.s)}</h2><p>It was put into ${zn}. Move it to the command zone, or leave it there.</p>`,main:['cmzcz','Command zone'],alt:[['cmzno',`Leave it in ${zn}`]]}}
  if(P?.t==='cmz')return{big,h:`<h2>Your commander ${esc(P.s)} died</h2><p>It is in your graveyard. Leave it there and ${P.un>0?'undying':'persist'} returns it to the battlefield with a ${P.un>0?'+1/+1':'−1/−1'} counter, or put it into the command zone.</p>`,main:['cmzret',`Return it (${P.un>0?'undying':'persist'})`],alt:[['cmzcz','Command zone']]};
  const madX=(P,m)=>P.c.x?`<label class="nr">X <input type="number" id="madx" value="${m?.x||0}" min="0" max="${m?.x||0}"></label>`:'';
  const madN=P=>P.c.cmc!==parseCost(P.k).cmc?` (${Math.max(0,P.c.cmc)} mana with everything that changes it)`:'';
  if(P?.t==='mad'){const mq=mirPay(me,P.c)||(P.c.x?mirPay(me,P.c,0):null),pl=mq?.pl;return P.mir?{big,h:`<h2>Miracle: ${esc(P.s)}</h2><p>It is the first card you drew this turn. Cast it now for ${esc(costT(P.k,''))}${madN(P)}, or keep it in your hand.</p>${madX(P,mq)}`,main:['madyes','Cast it',pl?'':'disabled'],alt:[['madno','Keep it']]}:{big,h:`<h2>Madness: ${esc(P.s)}</h2><p>You discarded it. Cast it now for ${esc(costT(P.k,''))}${madN(P)}, or it goes to your graveyard.</p>${madX(P,mq)}`,main:['madyes','Cast it',pl?'':'disabled'],alt:[['madno','Put it into the graveyard']]}}
  if(P?.t==='nun')return{big,h:`<h2>${esc(P.s)}</h2><p>Its effect lasts while it stays tapped. Untap it anyway?</p>`,main:['nunno','Keep it tapped'],alt:[['nunyes','Untap it']]};
  if(P?.t==='unl')return{big,h:`<h2>Unleash: ${esc(P.s)}</h2><p>Put a +1/+1 counter on it? While it has one, it can't block.</p>`,main:['unlyes','Put the counter'],alt:[['unlno','No counter']]};
  if(P?.t==='shock')return{big,h:`<h2>${esc(P.s)}</h2><p>Pay ${P.n} life so the land enters untapped.</p>`,main:['dueno','Leave it tapped','','n'],alt:[['shyes',`Pay ${P.n} life`]]};
  if(P?.t==='due'){const pl=planPay(me,P.c)&&(!P.e||exOk(me,extras(P.e),P.id)),due=[P.c.cmc||!P.e?`${P.c.cmc} mana`:'',P.e?costT('0',P.e).replace(/^0 mana(, | and )?/,''):''].filter(Boolean).join(' and ');return{big,h:`<h2>${esc(P.w)}: ${esc(P.s)}</h2><p>Pay: ${due}. Otherwise ${P.lose?'you lose the game':'the card is sacrificed'}.</p>`,main:['dueyes',`Pay ${P.e?'it':due}`,pl?'':'disabled'],alt:[['dueno',P.lose?'Lose the game':'Sacrifice']]}}
  if(P?.t==='bra')return{big,h:`<h2>${esc(P.s)}</h2><p>Sacrifice a card that shares a type (green border), otherwise you lose 2 life and ${esc(G.players[P.p].name)} draws a card.</p>`,main:['braok',U.picks.length?'Sacrifice':'Don’t sacrifice']  ,alt:[]};
  if(P&&P.t!=='block')return{big,h:`<h2>${P.t==='disc'?`Discard ${P.n} card${P.n>1?'s':''}`:P.t==='sac'?(P.any?'Sacrifice any number':`Sacrifice ${P.n}`):P.t==='keep'?(P.n>1?`You keep ${P.n}, the rest is sacrificed`:'You keep one'):P.t==='top'?`Put ${P.n} on top of the library`:`Put ${P.n} on the bottom of the library`}</h2><p>${P.s?esc(P.s)+'. ':''}Click the cards ${P.t==='sac'||P.t==='keep'?'on your battlefield':'in your hand'}.${P.t==='top'?' The last one you click ends up on top.':''}</p>`,main:['picked',P.any?`Confirm (${U.picks.length})`:`Confirm (${U.picks.length}/${P.n})`,P.any||U.picks.length===P.n||P.bl&&U.picks.length===1&&(typeof P.bl==='string'?fit(where(U.picks[0]).c,P.bl,ME()):card(where(U.picks[0]).c).t.startsWith('Basic'))?'':'disabled'],alt:P.t==='sac'&&!P.any&&handOk()?[['skip','Prevented']]:[]};
  if(P){const V=kampfV().filter(r=>r.d===HU),sp=V.reduce((s,r)=>s+(r.w!=null?0:r.p),0),st=V.reduce((s,r)=>s+(r.w!=null?0:r.t),0),m=new Map();for(const r of V){const a=byId(r.id),k=(G.cb.bl[r.id]||[]).length?r.id:stackKey(a)+r.p;m.has(k)?m.get(k).q++:m.set(k,{r,a,q:1})}
    return{big,h:`<h2>${esc(G.players[G.cb.p].name)} attacks you</h2><p>${U.blk?`Which attacker does ${esc(SHORT(byId(U.blk)))} block?`:'To block, click your creature first, then the attacker.'}</p><div class="bls">${[...m.values()].map(({r,a,q})=>{const K=[...new Set(card(a).kw+anthems(a).k)].filter(k=>'FTD1M2LI'.includes(k)).map(k=>KN[k]).join(', '),L=G.cb.bl[a.id]||[];return`<div class="bl">${cardEl(a,{bf:1,a:'blk',atk:1,q})}<div class="kr"><b>${esc(SHORT(a))}</b> <span class="dim">${r.k}${K?', '+K:''}</span>${L.length&&!r.g?`<span class="bad">${esc(SHORT(byId(L[0])))} alone isn’t enough, this takes two blockers</span>`:''}${kTxt(r,1,q)}</div></div>`}).join('')}</div>`,main:['blkgo',sp?`Take ${sp} damage${st?`<small>including ${st} trample</small>`:''}`:'Resolve combat','','r'],alt:Object.keys(G.cb.bl).length?[['blkno','Undo blocks']]:handOk()?[['fog','Prevented']]:[]}}
  if(U.wait==='stop'){const st=stopNow(),a=G.players[st?.p??G.active];return{big,h:(st?.beforeBlocks?'<h2>Attackers declared</h2><p>Cast an instant or activate an ability before blockers are declared.</p>':st?.afterStack?'<h2>Priority</h2><p>The stack is empty. Act now or pass priority.</p>':st?.bw?`<h2>${st.bw===2?'First-strike damage is dealt':'Blockers are declared'}</h2><p>Before ${st.bw===2?'regular':'combat'} damage: cast instants or activate abilities now, or go on.</p>`:`<h2>Stop: ${PHN[st?.k??0]} · ${a.i===HU?'your turn':esc(a.name)+'’s turn'}</h2><p>You set a stop here. Cast instants or activate abilities now, or go on.</p>`)+(me.hand.some(respond)?'<p class="dim">The cards with a green border can be cast now.</p>':'')+neu()+logs(10),main:['pass','Continue'],alt:combatStop()?[['passc',nextHold()]]:[]}}
  if(it&&U.wait==='moment'){const r=stRow(it),ms=Math.max(0,(U.mwEnd||0)-Date.now());return{big,h:`${stackCard(it,r,`${esc(r.p?.name||'')} ${it.ab?'activates':'triggers'}`,'bd')}${mwBar()}<p class="dim">When time runs out you pass priority. Press Respond to act first.</p>`,main:['moment','Respond'],alt:[['mpass','Pass priority']]}}
  if(it){const r=stRow(it),wait=U.wait==='stack',one=G.stack.length===1||TABLE.on()&&!me.tr.length,can=wait&&me.hand.some(h=>respond(h));
    const stp=U.wait==='step',h=(stp||wait?neu():'')+(one?stackCard(it,r,r.mine?(it.trig?(it.ab?'You activate':'Your ability triggers'):'You cast'):esc(r.p.name)+(it.trig?(it.ab?' activates':' triggers'):wait?' responds':' casts'),r.mine?'me':hits1(it)?'bd':'')+`${manual(r.c)&&!it.trig?manBox(r.c,TABLE.on()?1:0):''}${wait?`<p class="dim">${can?'You can respond with the cards that have a green border.':'You have no suitable response in hand right now.'}</p>`:''}`:`<h2>Order</h2>`+list());if(stp)return{big,h,main:['go','Continue'],alt:[['fast','Skip ahead']]};
    if(!wait)return{big,h,main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[]:[['hold','Stop']]};
    const rx=!G.net&&!G.fullPriority?.[HU]&&it.p!==HU&&!U.hold&&(!it.hold?.[HU]||FLOW())&&+S.tmom>0&&U.mwEnd>Date.now()&&!(FLOW()&&flowBusy());
    if(rx)return{big,h:h+mwBar()+(FLOW()?'<p class="dim">The game goes on when time runs out. Tap a card to respond.</p>':'<p class="dim">You pass priority when time runs out. Press Respond to act first.</p>'),main:['hold','Respond'],alt:[['ok','Pass priority']]};
    return{big,h,main:['ok','Pass priority'],alt:[]}}
  const sel=U.sel!=null&&where(U.sel);
  if(U.wait==='step')return{big,h:(sel?cinfo(sel.c,{pay:1}):(ksNeu()?'':`<h2>${G.cb?esc(G.cb.p!==HU?G.players[G.cb.p].name:'You')+(G.cb.p!==HU?' attacks':' attack'):G.active!==HU?G.tasks[0]?.t==='ei'&&!G.stack.length?'End of '+esc(G.players[G.active].name)+'’s turn':esc(G.players[G.active].name)+'’s turn':'Your turn'}</h2>`)+(G.active!==HU&&me.hand.some(respond)?'<p class="dim">You can respond now with the cards that have a green border.</p>':'')+neu()),main:['go','Continue'],alt:[['fast','Skip ahead']]};
  if(!sel&&ksNeu()&&(G.mine||G.lc-G.ks.n<5)){const hh=ksBox()+(innerWidth>=900?logs(14):'');return G.mine?{big,h:hh,main:['end','End turn'],alt:[atkBtn()]}:{big,h:hh,main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[]:[['hold','Stop']]}}
  const idle=sel?cinfo(sel.c,{pay:1}):`<h2>${G.mine?'Your turn':esc(G.players[G.active]?.name||'')+'’s turn'}</h2>`+(G.mine?nextHint(me):'')+logs(14);
  if(G.mine){return{h:idle,main:['end','End turn'],alt:[atkBtn()]}}
  return{h:idle,main:U.hold?['go','Continue']:['fast','Skip','','n'],alt:U.hold?[]:[['hold','Stop']]};
}
// can the card be cast as a response now?
const altJ=i=>altOf(card(i),ME(),i).findIndex((f,n)=>payFor(i,null,0,{aw:n}).ok),kann=i=>!!canCast(ME(),i)||altJ(i)>=0;
// the bar of a reaction or Moment! window: it starts where the time already is, so a redraw doesn't restart it
// A decision an opponent's effect forces on you (sacrifice, discard, pay …): who does it and with which card. null: your own effect,
// a rule, or not certain. The engine only names the card (P.s), so its controller is looked up in what everyone can see.
const HARM={sac:'makes you sacrifice',keep:'makes you sacrifice',bra:'makes you sacrifice',disc:'makes you discard',tax:'makes you pay',w2:'makes you choose'};
function harmOf(){
  const P=G.prompts[0];if(!P||U.mode||!HARM[P.t]||(P.h??HU)!==HU||P.cleanup||!P.s)return null;
  const O=[...G.stack.map(it=>[it.p,it.c]),...G.players.flatMap(p=>[...p.bf,...p.gy,...p.ex,...p.cmd].map(i=>[p.i,i]))].filter(([,i])=>i?.k!==HIDK&&card(i).n===P.s);
  let p=P.p;if(p==null){const S=new Set(O.map(x=>x[0]));p=S.size===1?[...S][0]:[...G.log].reverse().find(l=>l.p>=0&&(S.has(l.p)||!S.size)&&l.s.includes(P.s))?.p}
  return p==null||p===HU||!G.players[p]?null:{p:G.players[p],c:O.find(x=>x[0]===p)?.[1]||(find(P.s)?{id:-8,k:P.s,o:p,c:p}:null),n:P.s,w:HARM[P.t]}}
const harmBox=x=>`<div class="hrmb" role="note" style="--sc:${TABLE.colOf(x.p)[1]}">${x.c?cardEl({...x.c,id:-8},{a:'noop'}):''}<div><small>Hostile effect</small><b>${TABLE.sym(x.p)}${esc(x.p.name)}</b><span class="hrmn" lang="en">${esc(x.n)}</span><span>${x.w}</span></div></div>`;
const mwBar=()=>{const tot=Math.max(1,U.mwTot||0),ms=Math.max(0,Math.min(tot,(U.mwEnd||0)-Date.now()));return`<div class="mwbar" role="timer" aria-label="Time to respond"><i style="animation-duration:${tot}ms;animation-delay:-${tot-ms}ms"></i></div>`};
const respond=i=>{if(sneakPay(ME(),i))return true;const c=card(i),t=G.stack.at(-1);if(!(c.inst||c.fx.some(f=>f.op==='flashCost')||hasFlash(ME(),i)))return false;if(K(c,'C','S').length&&!modalCtr(c)&&!counterTargets(c).length)return false;return kann(i)};
const pickOk=(i,P)=>i.id!==P.no&&!(P.t==='sac'&&unsacrificed(i))&&matches(i,P.t==='bra'?P.ty:P.ts)&&(!P.flt||fit(i,P.flt,ME()));
function mine(p=ME()){ // the board in the large area: yours, or the one you switched to (TABLE.shown)
  if(!p.bf.length&&p.ph?.length)return`<div class="row"><button data-a="zone" data-p="${p.i}" data-z="ph">Phased out ${p.ph.length}</button></div>`;
  if(!p.bf.length&&!isMe(p.i))return`<p class="dim">${esc(p.name)}’s battlefield is still empty.</p>`;
  if(!p.bf.length)return'<p class="dim">Your battlefield is still empty. Drag a land or a spell from your hand here.</p>';
  const C=p.bf.filter(i=>card(i).cr),L=p.bf.filter(i=>card(i).land&&!card(i).cr),Z=[...(L.length?[{k:'l',n:'lands',s:'lands',L}]:[]),...zones(p)];
  if(p.ph?.length)Z.push({k:'ph',n:'phased out',s:'phased',L:[],h:`<button data-a="zone" data-p="${p.i}" data-z="ph">Phased out ${p.ph.length}</button>`});
  return`<div class="r1">${groups(C).map(bfCard).join('')}</div><div class="r2">${Z.map(z=>`<section class="zn z-${z.k}"><h3 title="${z.n}"><b>${z.n}</b><i>${z.s}</i></h3><div>${z.h||groups(z.L).map(bfCard).join('')}</div></section>`).join('')}</div>`}
const handFits=(i,f,t)=>{const p=ME(),F=dynF(f.a[1],p,{...t?.it,id:t?.s});return f.op==='pa'?fit(i,F,p)&&card(i).perm:f.op==='pl'&&card(i).land&&fit(i,F,p)};
const hOk=i=>handFits(i,U.mode.f,U.mode.t);
// what the player can still do this turn, as one short line under "Your turn"
function nextHint(p){
  if(p.tr.length)return'';
  const land=p.hand.some(i=>card(i).land)&&p.land<landMax(p),play=p.hand.some(i=>!card(i).land&&!K(card(i),'C','S').length&&kann(i)),atk=p.bf.some(canAtk)&&(G.atkd!==G.turns||G.xc>0);
  const L=[land&&'play a land',play&&'cast a card with a green border',atk?'attack':canCombat()&&bcWaits()&&'go to combat'].filter(Boolean);
  return`<p class="dim nxh">${L.length?'You can still '+L.join(L.length>2?', ':' or ').replace(/, (?=[^,]*$)/,' or ')+'.':'Nothing left to do: end your turn.'}</p>`}
// my own main phase (G.mine names whoever is in theirs, online also another player)
const myMain=()=>G.mine===HU+1;
function hand(){
  const p=ME(),P=G.prompts[0],ph=P&&(P.h??HU)===HU&&['disc','bottom','top'].includes(P.t),t=U.mode?.k==='tgt',cst=U.mode?.k==='cost'&&U.mode.z==='hand';
  return PLUS.sortH(p.hand).map(i=>cardEl(i,{pk:U.picks.includes(i.id)?(['top','bottom'].includes(P?.t)&&P.n>1?U.picks.indexOf(i.id)+1:true):!!(cst&&U.mode.ids.includes(i.id)),ok:t?hOk(i):cst?i.id!==U.mode.self&&(!U.mode.flt||fit(i,U.mode.flt,p)):ph?1:P||U.mode?0:U.wait==='stack'||U.wait==='step'||U.wait==='stop'?respond(i):myMain()&&!p.tr.length&&(card(i).land?p.land<landMax(p):!K(card(i),'C','S').length&&kann(i))})).join('')+xpL(p).filter(i=>!(i.xp?.ex&&where(i.id)?.z==='gy'&&0)).map(i=>`<span class="xpk">${cardEl(i,{ok:t||cst||ph||P||U.mode?0:U.wait==='stack'||U.wait==='step'||U.wait==='stop'?respond(i):myMain()&&!p.tr.length&&(card(i).land?p.land<landMax(p):!K(card(i),'C','S').length&&kann(i))})}<small>${where(i.id)?.z==='gy'?'Graveyard':'Exile'}</small></span>`).join('')||'<p class="dim">No cards in hand.</p>'}

