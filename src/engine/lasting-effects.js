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
const lastsLong=(how='')=>/[pbstc]/.test(how)&&!how.includes('D'); // for good or for longer than this turn
function becomeAim(p,f,it){
  // something that isn't a creature yet, otherwise a creature that is smaller than what it becomes
  const fits=p.bf.filter(i=>becomesFit(p,f,i)&&!prot(i,it)),still=fits.filter(i=>!card(i).cr),[P,Q]=(f.a[1]||'').split('/').map(Number);
  const L=still.length||!(P+Q)?still:fits.filter(i=>P>=pow(i)&&Q>=tou(i)&&P+Q>pow(i)+tou(i)),good=lastsLong(f.a[5]);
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
  // until its next turn: a good permanent of an opponent is out of the way for a whole round
  if(f.yn)return i.c===p.i?-1:(now-(card(i).cr?Math.min(now,then):0))*.4+(card(i).cr&&!i.tap?.3:0);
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
      log(p.i,`${sn}: ${name} ${shapeT(card(i).cr?x[0]:x[0].replace(/^\/\d+\/\d+\//,'///'))}${x[1]==='p'?'':' '+lastingEnd()}.`,i.c===HU&&p.i!==HU?'bad':'q');break;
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
  if(cantCopySpell(entry))return;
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
    else{zielt(p,i);spellCopied(p,copy)}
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
    // bcr,WHO,P/Q,KEYWORDS,TYPES,COLORS,HOW,FILTER,SIDE,RULE (request 272): becomes a creature. WHO: S this, Z the permanent named before, E the enchanted one, R the land just put onto the battlefield,
    // T a target (T3 up to three), A all; HOW: p for good, else until end of turn; n only if it isn't a creature, m you may, z not for X = 0. TYPES * is every
    // creature type, = in front replaces the other types. RULE is a quoted ability, only until end of turn. An amount after it: that many +1/+1 counters.
    // Requests 465 and 466. P/Q - keeps the size it has, a star is worked out all the time by the RULE `N:p@AMOUNT`; with p the RULE stays for good.
    // HOW: b for as long as ~ is on the battlefield, s as long as you control ~, t as long as ~ is tapped, c as long as it has a counter
    // of the kind in the last argument, e until end of combat; D sacrifice it at the beginning of the next end step.
    case'bcr':{
      const who=a[0][0],how=a[5]||'',L=how.includes('z')&&!(it.x>0)?[]:who==='S'?[here()]:who==='E'?[byId(byId(src?.id)?.at)]:who==='Z'?[byId(X.tg?.id)]:who==='K'?(X.toks||[]).map(byId):who==='R'?[byId(X.lnd)]:who==='A'?all().filter(i=>becomesFit(p,f,i)):[f.tg!=null?byId(f.tg):p.ai?becomeAim(p,f,{...it,id:src.id}):null];
      const keep=a[1]==='-',size=keep?[0,0]:a[1].split('/').map(v=>/^\d+$/.test(v)?+v:v==='*'?v:Math.max(0,num(v,p,it)||0)),stays=/[bstce]/.exec(how)?.[0],made=[];
      for(const i of L){
        if(!i||who==='T'&&(!becomesFit(p,f,i)||prot(i,{...src,c:p.i}))||how.includes('n')&&card(i).cr)continue;
        const [P,Q=P]=keep?[card(i).p||0,card(i).q||0]:size;
        // "you may have it become …": a computer player only wants it on its own turn, before combat
        if(how.includes('m')&&!rulePick(p,['become',src.id,i.id,G.an],`${sn} — ${card(i).n} becomes a ${P}/${Q} creature?`,['No','Yes'],G.active===p.i&&!G.cb&&(!i.sick||has(i,'H'))?1:0))continue;
        const still=how.includes('p')&&LASTING==null;
        animatePermanent(i,[P,Q,a[2]||'',a[3]||'',...(a[4]?[a[4]]:[])].join('~'));
        if(still){i.anp=i.an;i.anpStamp=i.anStamp;delete i.anu;delete i.anw}
        else if(stays==='c')put(i,a[10],1);
        if(!still&&stays)becomeWhile(i,stays,src,p,a[10]);
        if(a[8])for(const rule of a[8].split('+'))still?gainForGood(i,sh2(rule)):(i.gx??=[]).push(sh2(rule));
        if(how.includes('D'))i.eot='s';
        made.push(i);
        if(how.includes('U'))unt(i);
        if(a[9]){const n=Math.max(0,num(a[9],p,it)||0);if(n)put(i,'p1',n)}
        // k, earthbend: "When it dies or is exiled, return it to the battlefield tapped under your control."
        if(how.includes('k'))(i.ebk??=[]).push({p:p.i,s:{id:src.id,k:src.k,c:p.i,o:src.o??p.i,...(src.t!=null&&{t:src.t})}});
        if(who==='T')X.tg={...info(i),o:i.o};
        log(p.i,`${sn&&i.id!==src.id?sn+': ':''}${card(i).n} becomes ${keep||P==='*'?'a':`a ${P}/${Q}`} creature${still||stays?'':' '+lastingEnd()}.`,i.c===HU&&p.i!==HU?'bad':'q');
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
function keepForCopies(spell){for(const s of G.stack)if(s.trig&&s.it?.subj?.id===spell.c?.id&&s.fx?.some(f=>isCopyOf(f.op)))s.it.lastSpell=structuredClone(spell)}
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
