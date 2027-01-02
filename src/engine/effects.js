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
  const t=f.tg!=null?byId(f.tg):null,X=cxo(it);if((f.op==='F'||f.op==='mbk')&&a[0]==='Z'||f.op==='bcp'&&a[4]==='Z')f={...f,me:X.tg?.id};if(f.lk)X.tg=f.lk;if(f.tf!=null)X.tp=f.tf;if(f.tg===-1)X.tgGone=1;if(f.tg!=null&&f.op!=='rt'){const w=t?{c:t}:where(f.tg);if(w){noteWas(X,w.c,p,src&&card(src).fx,f);X.tg={...info(w.c),o:w.c.o};it.targetController=w.c.c}}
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
    case'C':{ // a modal spell's counter mode: what was chosen when it was cast
      if(f.tr==='S'&&!it?.mdc)break;
      // A mode of a triggered or activated ability, and a second counter mode of a spell, choose now.
      const at=it.ctr!=null&&G.stack.find(s=>s.id===it.ctr),own=src?{...src}:it,more=f.tr==='S'&&(at?!ctrOk(f,at,p,it.id):!!X.countered);
      const id=it.ctr!=null&&!more?it.ctr:more||!/^[ScC]/.test(f.tr)?chooseCounter(p,own,f,it.g,more)?.id:null;
      if(id!=null)counterIt(p,id,a[1]?N(a[1]):0,sn,f,it,src&&card(src).fx);
      break;
    }
    // cts: counter the spell or ability that this permanent has just become the target of
    case'cts':{
      const s=[...G.stack].reverse().find(s=>s.p===it?.xc&&targetsOf(s).includes(it.subj?.id??src?.id));
      if(s)counterIt(p,s.id,0,sn,f,it);
      break;
    }
    // nax: activated abilities of the permanent before (Z) can't be activated this turn
    case'nax':{const i=byId(X.tg?.id);if(i){i.nax=G.turns;log(p.i,`${sn}: abilities of ${card(i).n} can’t be activated this turn.`,i.c===HU&&p.i!==HU?'bad':'q')}break}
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
        if(a[1]==='x'&&where(i.id)?.z==='ex')recordExile(X,where(i.id).c); // "each card exiled this way"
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
    case'R':{const q=a[4]==='Z'?G.players[X.tg?.c??p.i]:p,count=q===p?N(a[0]):+a[0]||1,V=startSearch(q,sn);if(V)for(let k=0;k<count;k++){const L=V.look().filter(i=>card(i).land&&fit(i,a[2]||'Basic',q));if(V.by){if(!findCard(q,V,L,sn,[src?.id??0,q.i,k]))break;continue}const D=q.ai?[]:[...new Map(L.map(x=>[card(x).n,x])).values()].sort((x,y)=>card(x).n<card(y).n?-1:1),i=q.ai?bestLand(q,L):D[rulePick(q,['land',src?.id??0,q.i,k],`${sn}: choose a land from your library.`,D.map(x=>card(x).n),0)];if(!i)break;if(a[1]==='b'){const r=move(i,'bf',{tap:a[3]==='u'?0:1});if(r){X.lnd=r.id;log(q.i,`${sn}: ${card(r).n} enters the battlefield.`,'q');etb(r);if(a[3]==='q')fractal(r)}}else move(i,'hand')}shuffle(q.lib);break}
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
    case'U':{if(!p.ai&&!searchRule(p))break;const V=startSearch(p,sn);if(!V){shuffle(p.lib);break}const F=dynF(a[2],p,it),had=new Set(),C=V.look().filter(i=>!F||fit(i,F,p)),pickU=L=>L.length&&(G.sim||smart(p))&&!'gxb'.includes(a[0]||'-')?kiTutor(p,L,a[0]==='t'?'t':'hand'):L.sort((x,y)=>'gx'.includes(a[0]||'-')?(card(y).cr?val(y):0)-(card(x).cr?val(x):0):card(y).cmc+card(y).fx.length-card(x).cmc-card(x).fx.length)[0];for(let k=a[1]?p.ai?numAI(a[1],p,it):N(a[1]):1;k-->0;){const L=C.filter(i=>where(i.id)?.z==='lib'&&!(a[3]==='dn'&&had.has(card(i).n))),i=V.by||!p.ai?findCard(p,V,L,sn,[src?.id??0,k],!F,pickU):pickU(L);if(i==='exiled')continue;if(!i)break;had.add(card(i).n);if(/^[bg]/.test(a[0])||a[0]==='x'&&a[3]!=='f')X.su=info(i);if(a[0]==='x'){recordExile(X,i);move(i,'ex',{force:1});const w=where(i.id);if(w)w.c.av=src.id;if(w&&a[3]==='f')w.c.fdx=p.i}else if(a[0]==='b'&&card(i).perm){const r=move(i,'bf',{c:p.i});if(r)etb(r)}else if(a[0]==='t'){shuffle(p.lib);move(i,'top',{force:1});log(p.i,`${sn}: one card on top of the library.`,'q');return sba()}else{move(i,a[0]==='g'?'gy':'hand',{force:1});if(a[0]!=='g')X.tk=(X.tk||0)+1;if(G.sim&&a[0]!=='g'){const w=where(i.id);if(w)w.c.tu=1}}}shuffle(p.lib);log(p.i,`${sn} searches the library.`,'q');break}
    // slg,FILTER,TO: search your library and/or graveyard for a card; TO h hand, b battlefield, bt tapped. The library is only
    // shuffled if it was searched. The rules about searching (search.js) concern the library alone.
    case'sch':searchZones(f,p,src,X,it,sn,N);break;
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
    case'J':{if(a[0]==='eo'&&f.tg==null||a[3]==='=')break;let k=n??(a[0]==='9'?99:numAI(a[0],p,it));const got=[];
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
      const original=G.stack.find(s=>s.id===it.original)||it.lastSpell;
      if(original&&cantCopySpell(original)){log(p.i,`${sn} can’t be copied.`);break}
      // conspire and replicate, and casualty for a permanent spell
      if(!original?.priced){for(let j=copyCount(p,+(a[0]||1));j-->0;)makeSpellCopy(p,original);log(p.i,`${sn} is copied (${f.tr}).`);break}
      const spell=structuredClone(original);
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
      G.stack.push(copy);announceCopy(p,copy);spellCopied(p,copy);log(p.i,sn+' copied by casualty.');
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
      if(!o||w==='T'&&(o.c!==p.i||flt&&!fit(o,flt,p)))break;if(w==='T'&&byId(o.id))X.tg=info(o); /* later parts may copy it again */const n={id:G.nid++,objectId:nextObject(),o:p.i,c:p.i,sick:1,tk:1};if(it.swap){o=it.swap;pt='';ex=''}copyInto(n,o);X.tok=n.id;(X.toks??=[]).push(n.id);if(card(src).fx.some(f=>f.op==='xtk'))n.mw=madeWith(src);
      if(ac)n.ac=1,n.acp=1;if(a[6]&&a[6]!=='b')n.tap=1;if(pt){const[x,y]=pt.split('/');n.bp=+x;n.bq=+y;n.prt=1}if(k)n.copyKW=(n.copyKW||'')+k;if(e)if(e[0]==='c')n.eoc={t:G.turns,k:e[1]};else if(e[0]==='y'||e==='E')(G.nes??=[]).push({id:n.id,object:n.objectId,z:'bf',p:p.i,act:e==='E'?'E':e[1],how:e[0]==='y'?'y':'',n:sn});else n.eot=e;copyExcept(n,ex,it,undefined,o);entersAsCopy(p,n);if(card(n).loy!=null&&n.loy==null)n.loy=card(n).loy;entC(n,p);p.bf.push(n);if(a[6]?.[0]==='a')joinAttack(p,[n],{...it,def:G.cb?.atks.find(x=>x.id===o.id)?.def??it.def},src,a[6][1]!=null?+a[6][1]:undefined);if(a[6]==='b'&&card(n).cr&&G.cb?.atks.some(x=>x.id===o.id))(G.cb.bl[o.id]??=[]).push(n.id);log(p.i,`${sn}: copy of ${card(n).n}${pt?' as '+pt:''}${e?' until end of turn':''}.`,'');evp('tc',p,{subj:info(n)});etb(n);if(it.nd!==2)copyExtras(p,n,it,n.tap);break}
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
    case'im':{const k=N(a[0]);for(let j=0;j<k&&p.lib.length;j++){const c=p.lib[0],ok=!a[1]||fit(c,a[1],p);recordExile(X,c);X.exiledMV=card(c).cmc;move(c,'ex',{force:1});const w=where(c.id);if(w&&ok){w.c.im=G.turns;if(a[2]==='n')w.c.imE=playWindow(p,'n').t;if(a[2]==='e')w.c.imE=G.turns+turnsToEnd(p)}if(!ok){log(p.i,`${sn}: ${card(c).n} is exiled.`,'q');continue}log(HU,`${sn}: ${card(c).n} is in exile and can be played.`)}break}
    case'B':{const who=dynF(a[3],p,it);
      const otherSpell=a[4]==='o'&&f.tr==='S',exclude=a[4]==='j'?it?.subj?.id:otherSpell?X.tg?.id:src?.id; // j: all but the creature of the trigger
      if(otherSpell&&exclude==null)break;
      const x=N(a[0]),y=a[1]===a[0]?x:numAI(a[1],p,it);for(const i of a[5]==='A'?all():p.bf)if((a[4]==='o'||a[4]==='j')&&i.id===exclude)continue;else if(who?.startsWith('P*')?!who[3]||fit(i,who.slice(3),p):card(i).cr&&fit(i,who,p)){boost(i,x,y,a[2])}log(p.i,`${sn}: ${who&&who!=='P*'?who[0]==='P'?'Matching permanents':'Matching creatures':'Team'} gets ${x||y?`+${x}/+${y}`:'abilities'} ${lastingEnd()}.`.replace(/^(.*: Matching \w+) gets/,'$1 get'));break}
    case'sj':{/* that creature: the trigger's subject, else the target chosen earlier in this ability (f, h use it) */const sb=it?.subj?.id!=null&&it.subj.id!==src?.id?byId(it.subj.id):null,i=sb||(X.tg?byId(X.tg.id):null)||(!sb&&it?.subj?.id===src?.id&&!'fh'.includes(a[0])?byId(it.subj.id):null);if(!i||!card(i).cr&&f.tr!=='pds'&&f.tr!=='tmA'&&f.tr!=='btA')break;if(a[0]==='S'){gainControl(i,p.i,a[1],src);log(p.i,`${sn}: ${nm(p)} ${vai(p)?'gains':'gain'} control of ${card(i).n}.`,i.c===HU&&p.i!==HU?'bad':'');break}if(a[0]==='z'||a[0]==='t'){if(!i.tap){i.tap=1;btEv(G.players[i.c],i)}if(a[0]==='z')i.frz=1;log(p.i,`${sn}: ${card(i).n} is tapped${a[0]==='z'?' and doesn’t untap next time':''}.`);break}if(a[0]==='f'){i.frz=1;log(p.i,`${sn}: ${card(i).n} doesn’t untap during its controller’s next untap step.`);break}if(a[1]==='e'&&a[0]==='h'){i.eoc={t:G.turns,k:'h'};log(p.i,`${sn}: ${card(i).n} returns to its owner’s hand at end of combat.`,i.c===HU&&p.i!==HU?'bad':'');break}if(a[1]==='e'){i.dec=G.turns;log(p.i,`${sn}: ${card(i).n} will be destroyed at end of combat.`,i.c===HU&&p.i!==HU?'bad':'');break}strike(i,a[0],p,it,sn);break}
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
    case'sdl':{const i=byId(a[1]==='J'?it.subj?.id:src.id);if(i){i.sad=G.turns;log(p.i,`${card(i).n} is saddled until end of turn.`,'q')}break}
    case'gf':{const q=foes(p).sort((x,y)=>threat(x)-threat(y))[0];if(q&&a[0]){token(q,a[0],1,a[1]==='t');log(p.i,`${sn}: ${q.name} gets the gift.`);break}if(q){draw(q,1);log(p.i,`${sn}: ${q.name} gets the gift and draws a card.`)}break}
    case'brw':{const Q=f.tgs?f.tgs.map(x=>G.players[+String(x).slice(1)]).filter(Boolean):p.ai?foes(p):[];for(const q of Q)draw(q,1);const i=byId(src.id);if(i)put(i,'qc',1+Q.length);log(p.i,`${sn}: ${Q.length?Q.map(q=>q.name).join(', ')+(Q.length>1?' draw':' draws')+' a card, ':''}${1+Q.length} ingredient counters.`);break}
    case'M':if(a[0]==='each'){ // one mana for each color among your permanents
      if(!p.ai||G.sim||smart(p))for(const k of 'WUBRG')if(p.bf.some(i=>card(i).col.includes(k)&&fit(i,a[1],p)))floatMana(p,k,1,src);
      break}
      if(a[0].startsWith('one'))f=oneColorMana(f,p,src,it,sn),a=f.a; // M,one,AMOUNT: "Choose a color. Add N mana of that color"
      {const dv=a[1]==='dv'&&mostDevotion(p,it),k=(dv?num('v'+dv,p,it)||0:N(a[1]))*(/^[ag][^|]*\|[A-Za-z0-9]*T/.test(f.tr)?manaTimes(p,byId(src.id)):1),ky=dv||a[0],made=/^[ag][^|]*\|[A-Za-z0-9]*T/.test(f.tr)&&byId(src.id)&&k>0?manaSwap(manaRules(p).mrp,byId(src.id)):null;if(!p.ai||G.sim||smart(p)){const n1=made?.one?1:k,key=made?made.c+(ky.match(/#.*/)?.[0]||''):ky,[cs,...only]=key.split('#'),L=cs.split('+');for(const c of L)floatMana(p,[c,...only].join('#'),n1,src,a[2]==='k');log(p.i,`${sn}: ${n1*L.length} mana${vai(p)?'':' in the pool'}.`,'q')}break}
    case'I':if(p.ai&&a[1]==='Y'&&a[2]!=='x'&&p.lib.length<25)break;for(const q of whoP(a[1],p,f,it)){const L=[];for(let k=a[2]==='x'?NQ(a[0],q):millAmount(q,NQ(a[0],q));k-->0&&q.lib.length;){L.push(q.lib[0]);if(a[2]==='x')recordExile(X,q.lib[0]);move(q.lib[0],a[2]==='x'?'ex':'gy',{force:1})}(X.ml??=[]).push(...L.map(i=>i.id));if(L.length)log(p.i,`${sn}: ${vai(q)?q.name+(a[2]==='x'?' exiles':' mills'):a[2]==='x'?'you exile':'you mill'} ${q.ai&&L.length>4?L.length:group(L.map(i=>card(i).n))}.`,q.i===HU&&p.i!==HU?'bad':'q')}break;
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
