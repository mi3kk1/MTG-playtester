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
// a land was played from exile: lk is the source that had exiled it (condition fxw)
function playedFromExile(p,n,lk){p.pfx=G.turns;if(lk[0]!=null)n.xlk=lk}
// fxw: the spell cast or the land played was exiled with this source
function playedWith(s,it){
  const k=it?.xlk||byId(it?.subj?.id)?.xlk,o=s?.objectId??byId(s?.id)?.objectId;
  return !!k&&k[0]===s?.id&&(k[1]==null||o==null||k[1]===o);
}
// trigger xle: one or more cards are put into exile from your library and/or your graveyard, once for each effect
function exiledFromPiles(own){
  if(own.dead)return;
  for(const s of withEm(own)){
    const L=fl(s,'xle');
    if(L.length&&s.xla!==G.an){s.xla=G.an;queue(own,s,L,{})}
  }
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
   FLAGS: i only cards you own, a mana of any type, f without paying, o only one of them, p choose that one now, t only those this effect has just exiled. */
function linkedPermit(f,p,src,X,it,sn){
  const [flt='',fl='',until='0']=f.a,has=k=>fl.includes(k);
  const now=new Set((X.xl||[]).map(e=>e.id));
  let L=(has('t')?[...now].map(id=>where(id)).filter(w=>w?.z==='ex').map(w=>w.c):exiledWith(src,'',p)).filter(i=>!(has('i')&&i.o!==p.i)&&(!flt||!card(i).land&&fit(i,flt,p)));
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
