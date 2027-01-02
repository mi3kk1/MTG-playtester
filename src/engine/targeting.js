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
const foeOnly=f=>!!f.foe||f.a?.[0]==='To'&&counterPlayers(f)||['ru','xfc','xpl','xcn','tcp','hcf','rch','hnd','gdc','dhd','vil'].includes(f.op)&&/^s?To$/.test(f.a[0])||f.op==='sch'&&f.a[0]==='To'||['gwk','rsk','cgh','obs','rwt','lsx'].includes(f.op)||f.op==='D'&&f.a[2]==='both'||f.op==='H'&&f.a[2]==='O'||f.op==='at'&&f.a[0]==='P'&&f.a[3]==='O';
// Effects whose first argument is the player they affect, T for a target.
// lsg,WHO[,FILTER]: those players lose the game; FILTER: only if they control such a permanent, with ^ only if they don't (request 284)
const losesGame=(p,f,q)=>!cantLose(q)&&(!f.a[1]||q.bf.some(i=>fit(i,f.a[1].replace(/^\^/,''),q))!==(f.a[1][0]==='^'));
const playerOps=new Set(['ndr','rch','hnd','gdc','dhd','vil','tcp','pst','lse','lsx','ply','gcm','ltk','Z','epl','lsg','xnn','sch','dnn','nrv','tnv','xlb','cmh','clr','shp','oac']);
// what such an effect on q is worth to p
// effects that go on with the player an earlier part of the instruction targeted: what they are worth to p if that is q
const followsPlayer=g=>g.op==='apc'&&g.a[2]==='U'||(g.a||[]).some(x=>/^(c?tn)\./.test(x));
const followWorth=(p,L,it,q)=>L.reduce((n,g)=>n+(g.op==='apc'&&g.a[2]==='U'?boardWorth(p,g,it,q):(g.a||[]).reduce((m,x)=>m+(/^c?tn\./.test(x)?num(x,p,{...it,tf:q.i})||0:0),0)),0);
// tcp,T: the permanents of a target player (To: of an opponent)
const aimsAtPlayer=f=>playerOps.has(f.op)&&(f.a[0]==='T'||['sch','tcp','rch','hnd','gdc','dhd','vil'].includes(f.op)&&f.a[0]==='To');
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
  if(f.op==='sch')return searchWorth(p,f,it,q);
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
const aplFits=(p,f,q,it)=>mayAim(p,q,it)&&(f.a[1]!=='O'||q!==p)&&(f.a[1]!=='E'||q.i!==it?.xc); // E: everybody but the player of this trigger
const aplSum=f=>f.a[2][0]==='='?f.a[2].slice(1):null;
const aplOne=(f,q)=>({tr:f.tr,op:f.a[2],a:f.a.slice(3),tf:q.i});
function aimSeats(p,f,it){
  const n=numAI(f.a[0],p,it)||0,F=aplSum(f),L=alive().filter(q=>aplFits(p,f,q,it));
  if(F)return L.map(q=>[q,q.bf.filter(i=>fit(i,F,q)).length]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]).slice(0,n).map(x=>x[0]);
  if(f.a[2]==='sch')return L.map(q=>[q,lifeWorth(p,aplOne(f,q),q,it)]).sort((x,y)=>y[1]-x[1]).slice(0,n).map(x=>x[0]); // everybody finds something: you, then those who get least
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
// bcp,…,Z,WHICH: an earlier target becomes the copy. The pair that gains the most: i becomes a copy of o
function copyPair(p,f,it){
  let best=null,top=.3;
  const S=all().filter(i=>copyTarget(p,f,i,it?.id,it||{})&&!prot(i,it)),one=i=>card(i).leg&&!/(^|\+)nl(\+|$)/.test(f.a[3]||'')&&p.bf.some(x=>card(x).n===card(i).n)?.1:val(i);
  const D=all().filter(i=>fit(i,f.a[5]||'Creature',p)&&(i.c===p.i||!has(i,'X'))&&!prot(i,it)).slice(0,60);
  const hi=S.sort((x,y)=>one(y)-one(x)).slice(0,2),lo=S.length?all().filter(i=>copyTarget(p,f,i,it?.id,it||{})).sort((x,y)=>val(x)-val(y)).slice(0,2):[];
  for(const i of D)for(const o of i.c===p.i?hi:lo)if(o!==i){const v=(one(o)-val(i))*(i.c===p.i?1:-1);if(v>top){top=v;best={i,o,v}}}
  return best;
}
const copyTarget=(p,f,i,self,it={id:self})=>!(f.a[4]!=='M'&&f.a[4]!=='Z'&&i.id===(f.a[4]==='X'?byId(self)?.at:self))&&(f.a[1]!=='Y'||i.c===p.i)&&(f.a[1]!=='O'||i.c!==p.i)&&(i.c===p.i||!has(i,'X'))&&(!f.a[0]||fit(i,dynF(f.a[0],p,it),p));
// what becoming a copy of i is worth to a computer player
function copyGain(p,f,i,self){
  if(f.a[4]==='Z')return copyPair(p,f,byId(self)||{id:self})?.v??-1;
  if(f.a[4]==='M')return all().filter(x=>x!==i&&fit(x,f.a[5],p)).reduce((s,x)=>s+(val(i)-val(x))*(x.c===p.i?1:-1),0);
  const me=f.a[4]==='X'?byId(byId(self)?.at??-1):byId(self),c=card(i),X=(f.a[3]||'').split('+');
  // a second legend with that name would cost one of the two
  if(c.leg&&!X.includes('nl')&&!X.includes('nm')&&p.bf.some(x=>x.id!==self&&card(x).leg&&card(x).n===c.n))return-1;
  // with its own size it stays a creature: it only gains what it copies
  if(me&&!c.cr&&X.some(e=>e.startsWith('pt:')))return val(i)*.5;
  return me?val(i)-val(me):0;
}
function copyAim(p,f,it){
  if(f.a[4]==='Z')return copyPair(p,f,it)?.o??null;
  let best=null,top=.3;
  for(const i of all())if(copyTarget(p,f,i,it?.id,it||{})&&!prot(i,it)){const v=copyGain(p,f,i,it?.id);if(v>top){top=v;best=i}}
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
  const pay=fs.find(f=>f.op==='pen');
  if(pay&&cxo(it).mn==null){ // the energy the same effect gives first can be paid, too
    const gain=fs.slice(0,fs.indexOf(pay)).reduce((n,f)=>n+(f.op==='spm'&&f.a[0]==='energy'?num(f.a[1],p,it)||0:0),0),have=(marks(p).energy||0)+gain;
    cxo(it).mn=pay.a[0]?1:have;try{return aim0(p,fs,it)}finally{delete cxo(it).mn}
  }
  const any=fs.find(f=>f.op==='mny');
  if(any&&cxo(it).mn==null){const b=mnyBest(p,any,it?.c?.k!=null?it.c:byId(it?.id)||(it?.k!=null?it:it?.self)||null,it);if(b)cxo(it).mn=b.n;try{return aim0(p,fs,it)}finally{delete cxo(it).mn}}
  return aim0(p,fs,it);
}
function aim0(p,fs,it){
  for(const f of fs)if(f.op==='ncO'&&f.a[0]==='T'&&f.tf==null)f.tf=topT(p).i;
  redirectAim(p,fs,it);
  const back=fs.find(f=>(f.op==='psh'||f.op==='pvn')&&/(^|\+)([^!?@]+\?)?Z/.test(f.a[4]||'')); // "deals that much damage to any target"
  if(back)for(const f of fs)if(f.op==='pvn'&&f.a[1]==='0'&&f.tg==null&&f.tf==null){
    if(f.a[0].includes('f'))f.tf=topT(p).i;
    else{const c=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&!prot(i,it)).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
  }
  for(const f of fs)if(f.op==='pvn'&&f.a[0]!=='Y'&&f.a[0]!=='S'&&!f.a[7]&&f.a[1]!=='0'){const inC=i=>i.dmg>0||!!G.cb?.atks.some(x=>x.id===i.id)||Object.values(G.cb?.bl||{}).some(b=>b.includes(i.id));const C=p.bf.filter(i=>matches(i,f.a[0])&&(card(i).cr||f.a[2])&&(!f.a[2]||fit(i,f.a[2],p))&&!prot(i,it)&&inC(i)).sort((x,y)=>val(y)-val(x)),c=C[0];if(c&&f.a[3]){f.tgs=C.slice(0,f.a[3]==='*'?99:num(f.a[3],p,it)||0).map(i=>i.id);f.tg=f.tgs[0]}else if(c)f.tg=c.id;else if(f.a[0].includes('f'))f.tf=p.i}
  const r=fs.filter(f=>!f.m).map(f=>({...f})),M=[];for(const f of fs){if(f.m===1)M.push([f]);else if(f.m===2&&M.length)M.at(-1).push(f)}
  const me0=it?.id!=null&&byId(it.id),mu1=me0&&card(me0).fx.some(f=>f.op==='mxu')?me0:null;if(mu1){const U=modesUsed(mu1);for(let k=M.length;k--;)if(U.includes(modeKey(M[k][0])))M.splice(k,1)}
  const pw=M.length&&srcC(it)?.fx.find(f=>f.op==='pw')?.a.map(Number);
  if(pw){let best=[0,[]];const S=M.map(g=>g.reduce((a,f)=>a+fxScore(p,f,it),0)),go=(k,rest,sum,L)=>{if(sum>best[0])best=[sum,L];for(let j=k;j<M.length;j++)if(pw[j+1]<=rest&&S[j]>0)go(j,rest-pw[j+1],sum+S[j],[...L,j])};go(0,pw[0],0,[]);for(const j of best[1])r.push(...M[j].map(f=>({...f,m:0})))}
  else if(M.length&&srcC(it)?.fx.find(f=>f.op==='mx')?.a[1])r.push(...repeatModes(p,M,srcC(it).fx.find(f=>f.op==='mx').a,it));
  else if(M.length){const c=srcC(it),x=c?.fx.find(f=>f.op==='mx')?.a[0],mx=modeCount(x,p,c&&{id:it?.id},it,M.length),b=M.map(g=>[g.reduce((a,f)=>a+fxScore(p,f,it),0),g]).sort((a,b)=>b[0]-a[0]);b.slice(0,mx).forEach(([s,g],k)=>{if(x?.endsWith('u')&&s<=0)return;if(!k||s>1.5||(x==='2'&&k<2)||(x==='e'||x==='k')&&it?.kick){if(mu1)muAdd(mu1,g[0]);r.push(...g.map(f=>({...f,m:0})))}})}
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
    else if(f.op==='J'&&f.a[3]==='='){if(f.tg==null)f.tg=reanT(p,{...f,a:[f.a[0],f.a[1],dynF(f.a[2],p,it)]},null,it)?.id??-1}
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
    else if(f.op==='nby'){const C=(G.cb?G.cb.atks.map(a=>byId(a.id)).filter(i=>i&&i.c!==p.i):foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr)).filter(i=>(!f.a[1]||fit(i,f.a[1],p))&&!has(i,'X')&&!prot(i,it)).sort((x,y)=>pow(y)-pow(x)),n=f.a[5]?f.a[5]==='*'?99:num(f.a[5],p,it)||0:0;if(n&&C.length){f.tgs=C.slice(0,n).map(i=>i.id);f.tg=f.tgs[0]}else if(C[0]&&!f.a[5])f.tg=C[0].id}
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
    else if(f.op==='bcp'&&(f.a[4]||'')[0]!=='J'&&f.tg==null){const P=f.a[4]==='Z'&&copyPair(p,f,it);if(P){f.tg=P.o.id;const g=r.slice(0,r.indexOf(f)).filter(g=>g.tg!=null).at(-1);if(g)g.tg=P.i.id}else f.tg=copyAim(p,f,it)?.id??-1}
    else if(f.op==='cln'&&f.a[2]==='t'){const c=all().filter(i=>i.id!==it?.id&&fit(i,f.a[0],p)&&(i.c===p.i||!has(i,'X'))&&!prot(i,it)).sort((x,y)=>val(y)-val(x))[0];if(c)f.tg=c.id}
    else if(f.op==='at'&&f.tg==null&&!f.a[0]){const me=it?.id!=null&&byId(it.id);if(me&&card(me).t.includes('Equipment')){const x=p.bf.filter(i=>card(i).cr&&i.id!==me.id&&canEquip(i,me)).sort((a,b)=>val(b)-val(a))[0];if(x)f.tg=x.id}}
    else if(f.op==='rol'){if(f.a[1]==='T'){const L=roleAim(p,f,it),n=f.a[4]?numAI(f.a[4],p,it)||1:0,M=n?L.filter(x=>x[1]>0).slice(0,n):L.slice(0,1);f.tg=M[0]?.[0].id??-1;if(M.length>1)f.tgs=M.map(x=>x[0].id)}}
    else if(f.op==='bcr'){if(f.a[0][0]==='T'){const c=becomeAim(p,f,it),n=+f.a[0].slice(1)||1;if(c){f.tg=c.id;if(n>1)f.tgs=[c,...p.bf.filter(i=>i!==c&&becomesFit(p,f,i)&&!card(i).cr&&(lastsLong(f.a[5])||!i.tap&&(!i.sick||(f.a[2]||'').includes('H')))&&!prot(i,it))].slice(0,n).map(i=>i.id)}}}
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
const whoP=(w,p,f,it)=>w==='N'?[G.players[it?.subj?.o??-1]].filter(q=>q&&!q.dead)/* the owner of what the event is about */:w==='R'?shuffle([...foes(p)]).slice(0,1)/* an opponent at random */:w==='O'?foes(p):w==='E'?foes(p).filter(q=>q.i!==(it?.def??it?.xc)):w==='A'?alive():w==='Y'?[p]:w==='P'?[G.players[it?.xc??G.active]].filter(q=>q&&!q.dead):w==='X'?[G.players[it?.xc??it?.subj?.c??byId(it?.id)?.atp??-1]].filter(Boolean):w==='F'?[G.players[it?.def??-1]].filter(Boolean):w==='J'?[lastChosen(it)].filter(q=>q&&!q.dead)/* the player chosen as the source entered */:w==='S'?[G.players[byId(it?.id)?.c??-1]].filter(Boolean)/* the controller of the source, whoever activated it (Xantcha) */:w==='U'?[G.players[cxo(it).tp??p.i]]:w==='V'?[G.players[cxo(it).tp??cxo(it).tg?.c??-1]].filter(q=>q&&!q.dead):w==='W'?[G.players[cxo(it).tg?.o??-1]].filter(q=>q&&!q.dead):w==='Z'?[G.players[cxo(it).tg?.c??it?.targetController??-1]].filter(Boolean):f.tf!=null?[G.players[f.tf]]:[];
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
