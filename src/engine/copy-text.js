// Layer 1 (CR 707.2). Copy only the current face and explicit copy
// exceptions. Never snapshot counters, text changes or derived views.
const copyFields=['k','k0','f','copyColor','copyType','t2','copyCustom','copyDown','copyKW','noc','copyVehicle','bp','bq','prt','copyNL','copyNSB','copyAddT','copyFx','copyName','copyLeg','ck','copyCol','copyAddC','copySub','copyOnly','copyLoy','copyNMC'];
// What a copy of i needs once i itself is gone (a token, or a permanent that was a copy): last known information.
function copyValues(i){
  const r={};
  for(const k of ['t','cu','vr',...copyFields])if(i[k]!=null)r[k]=i[k];
  return r;
}
// The object of a trigger or effect to copy: its last known values if it was a token or a copy, otherwise the card wherever it is now.
const copySource=u=>!u?null:u.lk??(u.id!=null&&where(u.id)?.c)??null;
const faceDownCopy=mkCard('\t\tCreature\t2/2');
function copyInto(i,o,temporary=false){
  if(i===o)return;
  // Preserve each distinct duration. Consecutive end-of-turn copies expire together.
  if(temporary&&(!i.copyRestore||i.copyUntil||typeof temporary==='object')){
    const prior={};
    for(const k of copyFields)if(i[k]!=null)prior[k]=i[k];
    if(i.copyRestore)prior.copyRestore=i.copyRestore;
    if(i.copyUntil)prior.copyUntil=i.copyUntil;
    i.copyRestore=prior;
    delete i.copyUntil;
  }else if(!temporary){
    delete i.copyRestore;delete i.copyUntil;
  }
  // ck: a token (with its own i.t or i.cu) that copies a card
  const own=i.t!=null||i.cu,original=!own&&(i.k0||i.k);
  for(const k of copyFields)delete i[k];
  if(o.copyColor!=null)i.copyColor=o.copyColor;
  if(o.copyType)i.copyType=o.copyType;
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
// sup:Snow = that supertype in addition, ct:KIND = it enters with one such counter, same = with as many counters of each kind as the original,
// cr:… and my:… = the exception behind it only if it is a creature, or if you control the original. ⁺ in a rule stands for +.
function copyExcept(i,ex,it,own,orig){
  if(!i||!ex)return;
  for(let e of ex.split('+')){
    if(e.startsWith('cr:')){if(!card(i).cr)continue;e=e.slice(3)}
    if(e.startsWith('my:')){if(orig?.c!==i.c)continue;e=e.slice(3)}
    e=e.replaceAll('⁺','+');
    if(e.startsWith('sup:')){i.copyAddT=[i.copyAddT,e.slice(4)].filter(Boolean).join(' ');continue}
    if(e.startsWith('ct:')){const k=e.slice(3);rawC(i,k,ctMore(i,k,1,'',i.c));continue}
    if(e==='same'){for(const [k,n] of orig?counterKinds(orig):[])if(n>0)put(i,k,n);continue}
    if(e==='nl')i.copyNL=1;
    else if(e==='nsb')i.copyNSB=1; // without soulbond (sbp)
    else if(e==='self'){if(own?.fx.length)keepRules(i,own.fx)}
    else if(e==='self1'){if(own)keepRules(i,own.one||[])} // only this effect, for a trigger other abilities may have, too
    else if(e.startsWith('vn:')){if(!card(i).fx.some(f=>f.op==='van'))i.copyFx=[...(i.copyFx||[]),plainFx(pfx(`N:e,${e.slice(3)},time`)),plainFx(pfx('u:van'))]} // vanishing unless it has it
    else if(e==='nm'){if(own)i.copyName=own.name}
    else if(e==='leg')i.copyLeg=1;
    else if(e==='nmc')i.copyNMC=1;
    else if(e.startsWith('name:'))i.copyName=e.slice(5);
    else if(e.startsWith('only:'))i.copyOnly=e.slice(5);
    else if(e.startsWith('loy:'))i.copyLoy=+e.slice(4);
    else if(e.startsWith('pt:')){i.prt=1;[i.bp,i.bq]=e.slice(3).split('/').map(Number)}
    else if(e.startsWith('x:')){
      // nmM in the filter of a trigger is the name it has as a copy
      const k=e.indexOf(':',2),rule=(k<0?'':e.slice(2,k).replace(/(^|[=./])nmM(?=$|[./?~])/g,(_,b)=>b+'nm_'+encodeURIComponent(card(i).n).replaceAll('.','%2E')))+e.slice(k<0?2:k);
      i.copyFx=[...(i.copyFx||[]),plainFx(pfx(sh2(rule)))];
      if(rule.startsWith('N:p@')){delete i.prt;delete i.bp;delete i.bq}
    }
    else if(e.startsWith('t:'))i.copyAddT=[...new Set([...(i.copyAddT||'').split(' '),...e.slice(2).split(' ')].filter(Boolean))].join(' ');
    else if(e.startsWith('col:'))i.copyCol=e.slice(4);
    else if(e.startsWith('cad:'))i.copyAddC=(i.copyAddC||'')+e.slice(4);
    else if(e.startsWith('sub:'))i.copySub=e.slice(4);
    else if(e.startsWith('u:'))grantUntilCleanup(i,e.slice(2));
    else if(e.startsWith('k:'))i.copyKW=(i.copyKW||'')+e.slice(2);
    else if(e.startsWith('c:')){const n=e[2]==='X'?+(it?.x||0):+e.slice(2);if(n>0){if(card(i).loy!=null&&!card(i).cr)i.loy=(i.loy??+card(i).loy)+n;else put(i,'p1',n)}}
  }
}
// "and it has this ability": not once more if the original has exactly that ability, or copies of copies would collect more and more of them
function keepRules(i,rules){
  const have=new Set(card(i).fx.map(f=>JSON.stringify(plainFx(f)))),mine=new Map(rules.map(f=>[JSON.stringify(f),f]));
  if([...mine.keys()].some(k=>!have.has(k)))i.copyFx=[...(i.copyFx||[]),...mine.values()];
}
const plainFx=({tr,op,a,m,flt,cnd,pay,foe})=>({tr,op,a:[...a],m,...(flt!=null&&{flt}),...(cnd&&{cnd}),...(pay&&{pay}),...(foe&&{foe})});
// i, which is on the battlefield already, becomes a copy of o (CR 707.2): counters, attachments and whether it is tapped
// stay, and nothing enters. f is the effect that says so.
function becomeCopy(i,o,f,temporary,ex,it){
  if(!i||!o||i===o)return false;
  const c=card(i),late=g=>/^[>#]/.test(g.cnd||'')?'':g.cnd||'',same=g=>g.tr===f.tr&&g.flt===f.flt&&late(g)===late(f),own={name:c.n,fx:c.fx.filter(same).map(plainFx),one:[plainFx(f)]};
  copyInto(i,o,temporary);
  if(temporary&&typeof temporary==='object'){i.copyUntil=temporary;G.cpu=1}
  copyExcept(i,ex,it,own,o);
  if(card(i).loy!=null&&i.loy==null)i.loy=0;
  return true;
}
// An older copy can expire while hidden by another. Remove it before it can resurface.
function expireCopies(i,expired){
  let changed=false;
  for(let layer=i;layer.copyRestore;){
    if(!expired(layer.copyUntil)){layer=layer.copyRestore;continue}
    restoreCopy(layer);
    if(layer===i)changed=true;
  }
  return changed;
}
function restoreCopy(i){
  if(!i.copyRestore)return;
  const r=i.copyRestore;
  for(const k of copyFields)delete i[k];
  delete i.copyRestore;delete i.copyUntil;
  Object.assign(i,r);
}
const copiedViews=new WeakMap();
// the given rules as text; the lists are replaced, never changed
const rulesKeys=new WeakMap();
const rulesKey=L=>rulesKeys.get(L)??(rulesKeys.set(L,JSON.stringify(L)),rulesKeys.get(L));
function copyView(i,c){
  if(i.copyColor==null&&!i.copyType&&!i.copyKW&&!i.copyVehicle&&!i.prt&&!i.copyNL&&!i.copyAddT&&!i.copyFx&&!i.copyName&&!i.copyLeg&&i.copyCol==null&&!i.copyAddC&&!i.copySub&&!i.copyOnly&&i.copyLoy==null&&!i.copyNMC)return c;
  const key=[i.copyKW,i.copyVehicle,i.bp,i.bq,i.copyColor??'-',i.copyType,i.copyNL?1:0,i.copyAddT||'',i.copyName||'',i.copyLeg?1:0,i.copyFx?rulesKey(i.copyFx):'',i.copyCol??'-',i.copyAddC||'',i.copySub||'',i.copyOnly||'',i.copyLoy??'',i.copyNMC?1:0].join('|');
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
    if(i.copyAddT)for(const w of i.copyAddT.split(' '))if(!v.t.split(' ').includes(w)){v.t=/^(Snow|World|Basic)$/.test(w)?w+' '+v.t:v.t+' '+w;if(w==='Creature')v.cr=true}
    if(i.copyName)v.n=i.copyName;
    if(i.copyLeg&&!v.leg){v.t='Legendary '+v.t;v.leg=true}
    if(i.copyFx){const own=i.copyFx.findLast(f=>f.tr==='N'&&f.op==='p');v.fx=[...(own?v.fx.filter(f=>!(f.tr==='N'&&f.op==='p')):v.fx),...i.copyFx.filter(f=>f===own||!(f.tr==='N'&&f.op==='p'))];if(own)v.p=v.q='*';fxFlags(v);if(i.copyFx.some(f=>f.tr==='N'&&f.op==='chg'))v.chg=true}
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
