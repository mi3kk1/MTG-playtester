/* Searching with more than one card, zone or player (request 478).
   sch,WHO,WHERE,N,SLOTS,TO,OPTS,REST,SPLIT
   WHO: whose cards are searched: a player code (Y, A, O, T, To, U, X, P …), Z the controller of the target or of what was chosen before.
     That player searches and decides, with the option y it is you.
   WHERE: letters l library, g graveyard, h hand. "and/or": the library is only searched when the player wants to; L: always.
   N: how many cards for each slot, * any number. SLOTS: filters joined with &, one search for each ("an Island card and a Swamp card").
   TO: h hand, b battlefield, bt tapped, g graveyard, t top of the library (after the shuffle), 3 third from the top, x exile, xf exile face
     down (only the one who searched knows it), l it stays in the library.
   OPTS, joined with dots: y you search and decide, and permanents enter under your control; m the search is optional; u "up to" without a quality;
     dn different names, dp different powers, sn all of the same name; totN total mana value N at most; third: only the top third of the library;
     atS, atJ, atZ, atC: what enters is attached to this card, the permanent of the event, the one named before, a creature you control; atT to
     the target player; cU what enters is under the control of the player targeted before; z later parts mean the card that entered (Z); k what is exiled is meant to be played.
   REST, SPLIT: the cards that fit SPLIT (a filter) go TO, all others to REST. SPLIT N: N cards you choose, rN at random, oN an opponent chooses
     them, UN the target player named before does; minN: only if at least N were found. ? or ?FILTER: for each that fits you may choose between TO and REST.
   Afterwards: N the first permanent that entered, fnd!FILTER!N at least N of the cards found fit, amounts fnd.FILTER (how many) and fmv (their
   total mana value); exiled cards are "exiled this way". */
const searchedCards=(X,F,p)=>(X.sch||[]).filter(i=>!F||fit(i,F,p));
// what the one who decides wants most: a card for s out of the zones of q
function searchPick(s,q,L,to,opts){
  const worth=i=>card(i).cr?val(i):card(i).land?1:1+card(i).cmc;
  if(to[0]==='h'||to==='t'||to==='3'||to[0]==='x'&&opts.includes('k'))return q===s?(smart(s)||G.sim?kiTutor(s,L,to==='t'?'t':'hand'):[...L].sort((x,y)=>hv(s,y)-hv(s,x))[0]):[...L].sort((x,y)=>hv(s,y)-hv(s,x))[0];
  if(to[0]==='b')return L.every(i=>card(i).land)?bestLand(s,L):[...L].sort((x,y)=>worth(y)-worth(x))[0];
  if(q!==s)return [...L].sort((x,y)=>worth(y)-worth(x))[0];
  return [...L].sort(to[0]==='g'?(x,y)=>(card(y).cr?val(y):0)-(card(x).cr?val(x):0):(x,y)=>hv(s,x)-hv(s,y))[0];
}
// the hosts for an Aura or Equipment that enters attached
function searchHosts(how,p,src,X,it,i,c){
  const same=o=>{const w=o?.id!=null&&byId(o.id);return w&&(o.objectId==null||w.objectId===o.objectId)?[w]:[]};
  const L=how==='S'?same(src).length||!src?same(src):[src]:how==='J'?same(it?.subj):how==='Z'?same(X.tg):p.bf.filter(x=>card(x).cr);
  if(!i)return L;
  return L.filter(h=>h.id!==i.id&&canHold(h,{...i,c:c.i},c));
}
function searchZones(f,p,src,X,it,sn,N){
  const [who='Y',where0='l',count='1',slots='',to='h',o='',rest='l',split='']=f.a,opts=o.split('.').filter(Boolean),has=k=>opts.includes(k);
  const part=k=>opts.find(x=>x.startsWith(k)&&x.length>k.length)?.slice(k.length);
  const owners=(who==='Z'?[G.players[X.tg?.c??-1]]:whoP(who==='To'?'T':who,p,f,it)).filter(q=>q&&!q.dead);
  const inLib=/l/i.test(where0),both=where0.length>1,host=opts.find(x=>/^at[SJZC]$/.test(x))?.[2],most=part('tot')!=null?N(part('tot')):Infinity,least=part('min');
  // the target it speaks of is no longer there: an ability with an illegal target does nothing
  if((host==='Z'||/nmZ/.test(slots))&&(!X.tg||X.tgGone)||host==='Z'&&!searchHosts('Z',p,src,X,it,null).length)return;
  for(const q of owners){
    const s=has('y')?p:q,c=has('cU')?G.players[X.tp??s.i]:s,F=slots.split('&').map(x=>dynF(x,s,it)),key=[src?.id??0,f.ax??0,q.i];
    const open=[...(where0.includes('h')?q.hand:[]),...(where0.includes('g')?q.gy:[])];
    const fits=(i,k)=>(!F[k]||fit(i,F[k],s))&&(!host||!card(i).aura||searchHosts(host,p,src,X,it,i,c).length>0);
    if(has('m')&&rulePick(s,['searchMay',...key],`${sn}: search ${s===q?'your':q.name+'’s'} ${inLib?'library':'cards'}?`,['Yes','No'],!inLib||!searchBarred(s)||open.length?0:1)!==0)continue;
    let V=null,lib=[];
    const enough=open.some(i=>F.some((_,k)=>fits(i,k)));
    if(inLib&&(!both||where0.includes('L')||rulePick(s,['searchLibrary',...key],`${sn}: search the library, too?`,['Yes','No'],enough&&slots.startsWith('nm_')||searchBarred(s)?1:0)===0)){
      V=startSearch(s,sn,q===s);
      if(V)lib=V.lookIn(q);
      if(has('third'))lib=lib.slice(0,Math.ceil(q.lib.length/3));
    }
    const n=count==='*'?99:count.startsWith('each:')?num(count.slice(5),q,it)??0:N(count),agent=V&&q===s&&V.by,pool=[...lib,...open],got=[];
    const room=()=>most-got.reduce((t,i)=>t+card(i).cmc,0);
    for(let k=0;k<F.length;k++)for(let j=0;j<n;j++){
      const L=pool.filter(i=>!got.includes(i)&&(!agent||where(i.id)?.z!=='ex')&&fits(i,k)&&(most===Infinity||card(i).cmc<=room())&&!(has('dn')&&got.some(x=>card(x).n===card(i).n))&&
        !(has('dp')&&got.some(x=>(+card(x).p||0)===(+card(i).p||0)))&&!(has('sn')&&got.length&&card(got[0]).n!==card(i).n));
      if(!L.length)break;
      // a computer stops when it has nothing to gain: its own cards out of the game, without a use for them
      if(s.ai&&!agent&&count==='*'&&q===s&&(to[0]==='x'&&!has('k')||to==='l')&&!(L.every(i=>card(i).land)&&lands(s)>5))break;
      const i=findCard(s,{by:agent||null,src:V?.src},L,sn,[...key,k,j],!slots&&!has('u')&&count!=='*'&&!has('dn')&&!has('sn'),C=>searchPick(s,q,C,to,opts));
      if(i==='exiled')continue;
      if(!i)break;
      got.push(i);
    }
    // what goes where
    let A=got,B=[];
    if(least!=null&&got.length<+least)[A,B]=[[],got];
    else if(/^\d+$/.test(split)||/^[roU]\d+$/.test(split)){
      const k=/^\d/.test(split)?'':split[0],m=+split.replace(/\D/g,''),left=[...got];A=[];
      const names=group(got.map(i=>card(i).n)),chooser=k==='o'?got.length?chooseFoe(p,src,it,sn,'chooses',`${s.name} reveals ${names}`):null:k==='U'?G.players[X.tp??-1]:s;
      // an opponent takes what helps you least
      const gain=i=>{const V={h:1,b:1.2,t:.8,g:.15,x:0,l:0};return hv(p,i)*((V[to[0]]??0)-(V[rest[0]]??0))};
      while(A.length<m&&left.length){
        const best=left.reduce((a,i)=>(chooser===s?gain(i)>gain(a):gain(i)<gain(a))?i:a,left[0]);
        const at=k==='r'?Math.floor(rnd()*left.length):!chooser||left.length===1?0:rulePick(chooser,['searchSplit',...key,A.length],`${sn}: which card goes ${searchPlace(to)}?`,left.map(i=>card(i).n),left.indexOf(best),null,left.map(cardChoice));
        A.push(left.splice(at,1)[0]);
      }
      B=left;
    }else if(split[0]==='?'){
      const G0=dynF(split.slice(1),s,it);A=[];
      for(const i of got)(fit(i,G0,s)&&rulePick(s,['searchGo',...key,i.id],`${sn}: where does ${card(i).n} go?`,[searchPlace(to),searchPlace(rest)],'bh'.indexOf(to[0])>=0?0:1)===0?A:B).push(i);
    }else if(split){const G0=dynF(split,s,it);A=got.filter(i=>fit(i,G0,s));B=got.filter(i=>!A.includes(i))}
    if(got.length){
      // without a quality, a card is shown only when it goes to a public zone or an opponent chooses among them
      const pub=z=>z[0]==='b'||z==='g'||z==='x',seen=slots||/^[roU]?\d/.test(split)?got:[...pub(to)?A:[],...pub(rest)?B:[]],dark=got.length-seen.length;
      log(s.i,`${sn}: ${vai(s)?s.name+' finds':'you find'} ${[seen.length&&group(seen.map(i=>card(i).n)),dark&&(dark===1?'a card':dark+' cards')].filter(Boolean).join(', ')}${s===q?'':` among the cards of ${vai(q)?q.name:'you'}`}.`,'q');
    }else if(!agent)log(s.i,`${sn}: ${vai(s)?s.name+' finds':'you find'} nothing.`,'q');
    (X.sch??=[]).push(...got.map(cardSeen));
    X.fmv=(X.fmv||0)+got.reduce((t,i)=>t+card(i).cmc,0);
    const late=[],entered=[],stays=[],hosts=new Map();
    const put=(L,z)=>{
      for(const i of L){
        if(z==='t'||z==='3'||z==='l'){if(where(i.id)?.z!=='lib'&&z==='l')late.push([i,'l']);else if(z!=='l')late.push([i,z]);else stays.push(i);continue}
        if(z[0]==='b'){
          if(!card(i).perm)continue;
          const H=host?searchHosts(host,p,src,X,it,i,c):[],h=H.length?H[H.length>1?rulePick(s,['searchHost',...key,i.id],`${sn}: attach ${card(i).n} to which creature?`,H.map(x=>card(x).n),H.reduce((a,x,y)=>val(x)>val(H[a])?y:a,0),null,H.map(cardChoice)):0]:null;
          const r=move(i,'bf',{c:c.i,...(z.includes('t')&&{tap:1}),...(h&&{at:h.id}),...(has('atT')&&{atp:X.tp??f.tf})});
          if(!r)continue;
          if(h&&r.at!==h.id)attach(r,h);
          if(has('atT')&&X.tp!=null)r.atp=X.tp;
          hosts.set(r.id,h&&r.at===h.id?h:has('atT')&&r.atp!=null?{pl:r.atp}:null);
          entered.push(r);continue;
        }
        if(z[0]==='x')recordExile(X,i);
        const mv=card(i).cmc;
        move(i,{h:'hand',g:'gy',x:'ex'}[z[0]],{force:1});
        if(z[0]==='x'){const w=where(i.id);X.exiledMV=mv;if(w?.z==='ex'){w.c.av=src?.id;if(z==='xf')w.c.fdx=s.i}}
      }
    };
    together(()=>{put(A,to);put(B,rest)});
    if(V)shuffle(q.lib);
    for(const [i,z] of late){ // a card that goes back from another zone is shuffled in, the others are put in place after the shuffle
      move(i,'top',{force:1});
      if(z==='l')shuffle(q.lib);
      if(z==='3'){const k=q.lib.findIndex(x=>x.id===i.id);if(k>=0){const [x]=q.lib.splice(k,1);q.lib.splice(Math.min(2,q.lib.length),0,x)}}
    }
    for(const r of entered){(X.made??=[]).push(r.id);X.tok??=r.id;if(has('z'))X.tg=info(r)}
    for(const r of entered)if(byId(r.id))etb(r,hosts.get(r.id)?{host:hosts.get(r.id)}:{});
  }
}
const searchPlace=z=>({h:'to the hand',b:'onto the battlefield',g:'to the graveyard',t:'on top of the library',3:'third from the top',x:'into exile',l:'back into the library'})[z[0]]||'';
// what a search is worth to a computer player p
function searchWorth(p,f,it,q0){
  const [who='Y',where0='l',count='1',slots='',to='h',o='']=f.a,mine=o.split('.').includes('y'),n=count==='*'?2:Math.min(3,(num(count.replace(/^each:/,''),p,it)??1)*slots.split('&').length);
  const V={h:3.4,b:3.5,t:2.2,3:1.5,g:.8,x:.4,l:0}[to[0]]??1;
  if(/[lL]/.test(where0)&&where0.length===1&&searchBarred(mine?p:q0||p))return 0;
  const one=q=>{
    if(mine&&q!==p)return 'bh'.includes(to[0])?q.lib.length?V*n:0:q.lib.length?.8+.15*n+Math.max(0,threat(q))*.005:0;
    if(to[0]==='b'&&q===p){ // what is there to find?
      const F=slots.split('&').map(x=>dynF(x.replace(/\.?(?:eq|lt|le)#s[mpt][-+\d]*/g,''),p,it)),L=[...q.lib,...(where0.includes('g')?q.gy:[]),...(where0.includes('h')?q.hand:[])].filter(i=>F.some(x=>!x||fit(i,x,p)));
      return L.length?Math.max(...L.map(i=>card(i).cr?val(i):1+card(i).cmc*.8))*Math.min(n,L.length)*.8:0;
    }
    return (q===p?1:-.5)*V*n;
  };
  return q0?one(q0):(who==='Z'?[]:whoP(who==='To'?'T':who,p,f,it)).reduce((t,q)=>t+one(q),0);
}
