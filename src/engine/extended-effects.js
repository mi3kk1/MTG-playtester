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
    announceCopy(p,G.stack.at(-1));spellCopied(p,G.stack.at(-1));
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
  const a=e.a,n=e.op==='nto'?1:eplAll(e)?9:num(a[e.op==='E'||e.op==='spm'?1:0],q,it)??1,// "Land.Plains/Land.Island": Plains or Island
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
    case'P':return a[1]==='S'?`put ${n===1?'a':n} +1/+1 counter${n===1?'':'s'} on it`:'put counters on each creature you control';
    case'spm':return`get ${n} ${a[0]}`;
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
    case'rse':{const s=eventSpell(it),k=G.stack.indexOf(s);if(k<0)break;G.stack.splice(k,1);log(p.i,`${sn}: ${card(s.c).n} returns to its owner’s hand.`,'q');if(!s.copy)toZone(s.c,s.fb?'ex':'hand');break} // the spell of the event
    case'cs':copySpells(f,p,src,it,sn,N);break;
    case'spc':copyForOthers(f,p,src,it,sn);break;
    // cpy[,N]: whoever follows this copies the spell that is resolving and may choose new targets (Chain of Vapor, Sevinne's Reclamation). A copy wasn't cast.
    case'cpy':copyResolving(p,src,N(a[0]||'1'),sn);break;
    // storm counts the spells cast before this one, not those cast in response
    case'cq':{const y=G.stack.find(s=>s.c.id===src.id),k=!y||cantCopySpell(y)?0:copyCount(p,a[0]==='sa+-1'&&it.subj?.san!=null?it.subj.san-1:N(a[0]));for(let j=0;j<k;j++)makeSpellCopy(p,y,a[1]||'');if(k)log(p.i,`${sn} is copied ${k}×.`);break}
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
    case'bec':becomesCopy(f,p,src,X,it,sn);break;
    case'bcp':{ // bcp,FILTER,WHO,UNTIL,EXCEPT,MODE[,WHICH]: a permanent becomes a copy of the target
      // UNTIL t: until end of turn, n: until your next turn. k: as long as ~ stays attached. MODE Z: the earlier target becomes the copy, WHICH is its filter. X: the permanent ~ is attached to. MODE J: a copy of the trigger's subject, no target. M: every other permanent that fits WHICH becomes the copy.
      const mode=(a[4]||'')[0]||'',me=byId(src.id),w=mode==='J'&&it?.subj?.id!=null?where(it.subj.id):null;
      const o=mode==='J'?w&&(w.z==='bf'||w.z==='gy')?w.c:null:t;
      if(!o)break;
      const L=mode==='M'?all().filter(i=>i!==o&&fit(i,a[5],p)):mode==='Z'?[byId(f.me)].filter(i=>i&&i!==o):mode==='X'?[byId(me?.at??-1)].filter(i=>i&&i!==o):me?[me]:[],until=a[2]==='n'?{c:p.i}:a[2]==='k'?me&&{s:src.id,o:me.objectId??0,k:me.at}:a[2]==='t',when=a[2]==='t'?' until end of turn':a[2]==='n'?' until your next turn':'';
      // "you may have it become a copy of that creature"
      if(a[4]==='Jm'&&me&&rulePick(p,['becomeCopy',src.id,o.id,G.an],`${sn} — become a copy of ${card(o).n}?`,['Yes','No'],val(o)>val(me)?0:1))break;
      const target={...o,...(o.ct&&{ct:{...o.ct}})},n=card(o).n;let k=0;
      for(const i of L){const was=card(i).n;if(becomeCopy(i,target,f,until,a[3],it)){k++;if(mode!=='M')log(p.i,`${was} becomes a copy of ${n}${when}.`,i.c===HU?'good':'q')}}
      if(mode==='M')log(p.i,`${sn}: ${k} permanent${k===1?' becomes a copy':'s become copies'} of ${n}${when}.`,'q');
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
      copyExcept(i,a[3],it,undefined,o);if(!a[1])entersAsCopy(p,i);
      if(globalRules.has(i.k)||G.layers)refreshLayers();
      if(card(i).loy!=null&&i.loy==null)i.loy=ctMore(i,'loy',+card(i).loy,'',i.c);
      log(p.i,`${sn} becomes a copy of ${card(i).n}.`);
      if(!a[1])entryChoices(p,i,card(i)); // it entered as that copy: a Clone of Meddling Mage names a card, too
      if(!a[1])queue(p,i,fl(i,'e').filter(f=>f.op!=='C'&&f.op!=='cln'),{subj:info(i)});break}
    case'rt':{const y=[...G.stack].reverse().find(s=>s.p!==p.i&&(s.fx||[]).filter(g=>g.tg!=null||g.tf!=null).length===1);if(!y||f.tg==null&&f.tf==null)break;X.tg={mv:card(y.c).cmc,c:y.p};const g=y.fx.find(g=>g.tg!=null||g.tf!=null);g.tg=f.tg;g.tf=f.tf;y.ok=0;log(p.i,`${sn}: ${card(y.c).n} now hits ${f.tg!=null?card(byId(f.tg)).n:nm(G.players[f.tf])}.`,'good');break}
    case'rs':{const k=G.stack.findLastIndex(s=>s.p!==p.i&&!s.trig);if(k>=0){const y=G.stack.splice(k,1)[0];log(p.i,`${sn} returns ${card(y.c).n} to hand.`);if(!y.copy)toZone(y.c,'hand')}break}
    case'spd':p.spd??=1;break;
    // --- Vehicles and transformations
    case'anv':{const L=a[0]==='A'?p.bf.filter(i=>fit(i,a[1]||'Vehicle',p)&&!i.ac&&!card(i).cr):a[0]==='J'?[byId(it.subj?.id)]:a[0]==='S'?[byId(src.id)]:[t||(p.ai?p.bf.filter(i=>fit(i,a[1]||'Vehicle',p)&&!i.ac&&!i.tap&&!i.sick&&i.id!==src.id).sort((x,y)=>val(y)-val(x))[0]:null)];for(const i of L)if(i){i.ac=1;if(a[2]==='p')i.acp=1;log(p.i,`${card(i).n} is an artifact creature${a[2]==='p'?'':' until end of turn'}.`,'q')}break}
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
    case'rol':createRoles(f,p,t,X,it,src,sn);break;
    case'unb':unbecome(byId(src?.id),src,sn);break;
    case'crs':moveCurse(f,p,src,it,sn);break;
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
    case'pvn':{const k=a[1]==='1x'?1:N(a[1]),o=a[0]==='Y'?p:a[0]==='S'?byId(src.id):f.tf!=null?G.players[f.tf]:t;if(a[1]==='0'){if(o){X.rd1=o.lib?{seat:o.i}:{id:o.id};X.hit=o.lib?{seat:o.i}:{id:o.id,obj:o.objectId??0}}break} // only aims
      if(a[7]){ // TO>DEST: damage is dealt to something else (replacing.js)
      if(o){const[to,dest]=a[7].split('>');redirectEffect({...f,a:[to,a[5]||'',a[6]||'',a[1],dest]},p,src,{...X,...(o.lib?{tgl:'p',tp:o.i,tg:null}:{tgl:'',tg:o})},N,sn)}
      break}
      if((a[4]||a[5]||a[6]||a[8])&&o){shieldEffect({...f,a:['Z',a[5]||'',a[6]||'',a[1]==='*'?'':a[1],a[4]||'',a[8]||'']},p,src,{...X,...(o.lib?{tgl:'p',tp:o.i}:{tgl:'',tg:o})},N,sn);break}if(a[1]==='*'){if(o&&!o.lib){o.pva=G.turns;log(p.i,`${sn}: all damage to ${card(o).n} this turn is prevented.`,'q')}break}if(o&&k>0){o.pvn={t:G.turns,n:(o.pvn?.t===G.turns?o.pvn.n:0)+k};log(p.i,`${sn}: the next ${k} damage to ${o.lib?nm(o):card(o).n} this turn is prevented.`,'q')}break}
    case'ndm':{const i=t||byId(X.tg?.id);if(i)i.ndm=G.turns;break}
    case'nby':if(t){X.tg=info(t);const old=t.nby,lives=old&&(old.t===G.turns||old.u>=G.turns),u=a[4]==='n'?playWindow(p,'u').t:0;t.nby={t:G.turns,a:a[2]==='a'||lives&&old.a?1:0,...((u||lives&&old.u)&&{u:Math.max(u,lives&&old.u||0)})};log(p.i,`${sn}: ${a[2]==='a'?'all':'combat'} damage ${card(t).n} would deal ${u?'until the next turn of '+p.name:'this turn'} is prevented.`,'q');if(a[3])shieldEffect({...f,a:['Z','',a[2]==='a'?'':'c','','',a[4]||'']},p,src,X,N,sn)}break;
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
      if(a[2]==='w'){ // w: for as long as ~ remains on the battlefield
        const me=byId(src.id);
        if(me&&me.objectId===src.objectId)for(const i of L){(i.lok??=[]).push({s:'n',by:me.id,bo:me.objectId});log(p.i,`${card0(i).n} loses all abilities as long as ${sn} remains on the battlefield.`,i.c===HU&&p.i!==HU?'bad':'q')}
        refreshLayers();break;
      }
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
      // AA: everyone's, AO: those of your opponents
      if(a[2][0]==='A'){
        const L=(a[2]==='AA'?all():a[2]==='AO'?foes(p).flatMap(q=>q.bf):p.bf).filter(i=>card(i).cr&&(!a[3]||fit(i,dynF(a[3],p,it),p))),P=num(a[0],p,it)??0,Q=num(a[1],p,it)??0;
        for(const i of L){setBasePT(i,P,Q);if(a[4]==='all')i.allTypes=G.turns;else if(a[4])i.eotTypes={t:G.turns,L:[...(i.eotTypes?.t===G.turns?i.eotTypes.L:[]),a[4]]}}
        log(p.i,`${sn}: ${L.length} creature${L.length===1?' has':'s have'} base power and toughness ${P}/${Q} ${lastingEnd()}.`,'q');break;
      }
      const i=a[2]==='T'?t:a[2]==='Z'?byId(X.tg?.id):byId(src.id);if(i){const P=num(a[0],p,it)??0,Q=num(a[1],p,it)??0;setBasePT(i,P,Q);log(p.i,`${card(i).n} has base power and toughness ${P}/${Q} ${lastingEnd()}.`,'q')}break}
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
    case'emb':if(a[2]){if(a[3]&&(!X.tg||X.tgGone))break;passing(p,+a[0],a[2],a[3]&&X.tg,it.x);log(p.i,`${sn}: its effect lasts ${UNTIL[a[2][0]]}.`,'q');break}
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
    case'pen':payAnyEnergy(f,p,src,it,sn);break;
    case'mvc':moveEffect(f,p,t,src,X,it,sn);break;
    case'rca':removeCounters(f,p,t,src,X,it,sn);break;
    case'eck':counterAgain(f,p,t,src,X,it,sn);break;
    case'dbp':for(const q of whoP(a[0],p,f,it))doubleSeat(p,q);break;
    case'pcs':copyCounters(f,p,t,src,X,it,sn);break;
    case'nac':{const me=byId(src.id);if(me){me.nby={t:G.turns,a:me.nby?.t===G.turns?me.nby.a:0};log(p.i,`${sn} assigns no combat damage this turn.`,'q')}break}
    case'nes':planEndStep(p,src,a,it,X);break;
    case'tcp':copyTokens(f,p,src,X,it,sn);break;
    case'xtk':removeTokens(f,p,src,X,it,sn);break;
    case'rbi':{if(X.lostSource)break;let w=null;for(const id of a[3]==='dc'?[X.dc?.at(-1)?.id]:X.tg?[X.tg.id]:[(f.tr[0]==='c'?null:it?.subj?.id)??src?.id]){const z=id!=null&&where(id);if(z&&(z.z==='gy'||z.z==='ex')){w=z;break}}if(!w)break;/* dc: the card just discarded; else the creature that died, the target just exiled (Flicker) or the card itself ("exile ~, then return it") */if(a[0]==='h'){move(w.c,'hand');log(p.i,`${sn}: ${card(w.c).n} returns to its owner’s hand.`,'q');break}if(a[0]==='l'){move(w.c,'top');log(p.i,`${sn}: ${card(w.c).n} goes on top of its owner’s library.`,'q');break}const r=move(w.c,'bf',{c:a[2]==='y'?p.i:w.c.o,tap:a[0]==='t'?1:0});if(!r)break;if(a[0]==='t')r.tap=1;if(a[1]){const[k,n]=a[1].split('*');put(r,k,+n||1)}if(a[4]&&(card(r).cr||a[4].includes('Creature')))becomeMore(p,r,a[4],'p',sn,it);log(p.i,`${sn}: ${card(r).n} returns to the battlefield.`,'q');etb(r);if(a[5]&&byId(r.id)){X.tg=info(r);createRoles({...f,a:[a[5],'Z']},p,undefined,X,it,src,sn)}break} // the sixth argument: with that Role token on it. "return it (that card) to the battlefield [tapped] under its owner's (your) control [with a … counter on it]"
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

