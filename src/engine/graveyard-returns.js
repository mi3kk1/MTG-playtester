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
