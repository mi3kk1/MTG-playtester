// ---------- What holds for a player's spells and permanents this turn ----------
// p.uct = [{t: turn, f: FILTER, n: 1 for "the next spell"}]
function nextUncounterable(p,it){
  p.uct=p.uct.filter(e=>e.t===G.turns);
  const e=p.uct.filter(e=>e.n&&fit(it.c,e.f,p));
  if(e.length){it.nc=1;p.uct=p.uct.filter(x=>!e.includes(x))}
  if(!p.uct.length)delete p.uct;
}
function playerTurnEffect(f,p,src,it,sn){
  const a=f.a;
  switch(f.op){
    // uct,FILTER[,n]: spells you control that fit (n: only the next one you cast) can't be countered this turn
    case'uct':
      (p.uct??=[]).push({t:G.turns,f:a[0]||'',...(a[1]==='n'&&{n:1})});
      log(p.i,`${sn}: ${a[1]==='n'?'the next':'any'} ${a[0]?a[0].replace(/\//g,' or ')+' ':''}spell of ${vai(p)?p.name:'yours'} can’t be countered this turn.`,'q');
      break;
    // hxc,FILTER: you and permanents you control gain hexproof from sources that fit until end of turn
    case'hxc':
      (p.pst??=[]).push({f:'c',c:a[0],t:G.turns});
      for(const i of p.bf)(i.gx??=[]).push('N:hxf,'+a[0]+',h');
      log(p.i,`${sn}: ${vai(p)?p.name+' and that player’s':'you and your'} permanents gain hexproof from ${a[0].toLowerCase().replace(/\//g,' and ')} this turn.`,'q');
      break;
    // xlb,WHO: exile the whole library; hlb,WHO: shuffle the hand into the library
    case'xlb':
      for(const q of whoP(a[0],p,f,it)){
        const n=q.lib.length;
        for(const i of [...q.lib])move(i,'ex',{force:1});
        log(p.i,`${sn}: ${vai(q)?q.name+' exiles':'you exile'} the whole library (${n} cards).`,q.i===HU?'bad':'q');
      }
      break;
    case'hlb':
      for(const q of whoP(a[0],p,f,it)){
        for(const i of [...q.hand])move(i,'lib',{force:1});
        shuffle(q.lib);
        log(p.i,`${sn}: ${vai(q)?q.name+' shuffles':'you shuffle'} the hand into the library.`,q.i===HU?'bad':'q');
      }
      break;
    // rgn,FILTER: whoever lost permanents to this effect searches for that many basic lands and puts them onto the battlefield tapped
    case'rgn':{
      const lost=cxo(it).gone||[];
      for(const q of G.players){
        const n=lost.filter(k=>k===q.i).length;
        if(n&&!q.dead)apply({tr:f.tr,op:'R',a:[String(n),'b',a[0]||''],m:0},q,{...src,c:q.i},undefined,{...it,p:q.i});
      }
      break;
    }
  }
}
// N:sfl: "If you cast it any time a sorcery couldn't have been cast, … sacrifices it at the beginning of the next
// cleanup step" (Necromancy). The spell and then the permanent carry the mark sfl.
function cleanupSacrifices(){
  const L=all().filter(i=>i.sfl);
  if(L.length)together(()=>{for(const i of L)if(byId(i.id)===i){delete i.sfl;log(i.c,`${card(i).n} is sacrificed at the cleanup step.`,'q');sacr(i)}});
}
