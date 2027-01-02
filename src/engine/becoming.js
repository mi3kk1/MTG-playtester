/* Entering as a copy and becoming a copy, beyond Clone (cln) and "becomes a copy of target permanent" (bcp).
   N:ecp,FILTER,FROM,EXCEPT,FLAGS,RULE: "you may have ~ enter as a copy of any …" (CR 614.1c, 707.5). It is chosen while the permanent
     enters, so it has the copied counters, enters tapped like the original, and its own enter abilities are those of the copy.
     FROM: b a permanent (default), g a card in any graveyard, G one in yours. FLAGS: t it enters tapped, m two cards from graveyards are
     exiled, the second one only gives counters (The Mimeoplasm). RULE (with @): "when you do, …", J is the copied card.
   N:ecw,FILTER,SRC: what you control and fits enters as a copy of ~ (S) or of the permanent ~ is attached to (X).
   Exceptions as for copyExcept (copy-text.js). */
function entersAsCopy(p,n,cast){
  if(n.vr)return;
  const become=(o,ex)=>{const name=card(n).n;copyInto(n,{...o});copyExcept(n,ex,{x:n.x},{name,fx:[]},o)};
  for(const s of p.bf)if(s.id!==n.id&&card(s).ecw)for(const f of card(s).fx)if(f.op==='ecw'&&f.tr==='N'&&(!f.a[0]||fit(n,f.a[0],p))){
    const o=f.a[1]==='X'?byId(s.at):s;
    if(o&&o.id!==n.id)become(o,'');
  }
  for(let k=0;k<5&&card(n).ecp;k++){ // a copy of a permanent that enters as a copy asks again (CR 707.5)
    const f=card(n).fx.find(f=>f.op==='ecp'&&f.tr==='N'),[flt0='',from='b',ex='',fl='',rule='']=f.a,sn=card(n).n;
    const flt=dynF(flt0,p,{id:n.id,ms:cast?.ms??0}),one=i=>card(i).leg&&!/(^|\+)(nl|nm|name:[^+]*)(\+|$)/.test(ex)&&p.bf.some(x=>card(x).n===card(i).n&&x.id!==n.id)?.1:val(i.c==null?{...i,c:p.i}:i);
    const L=(from==='b'||!from?all():from==='G'?p.gy:alive().flatMap(q=>q.gy)).filter(i=>i.id!==n.id&&fit(i,flt,p)).sort((x,y)=>one(y)-one(x));
    const ask=(L,t,auto)=>{const j=rulePick(p,['entersCopy',n.id,n.objectId??0,k,t],t,[...L.map(i=>card(i).n),'None'],auto,null,[...L.map(cardChoice),null]);return j<L.length?L[j]:null};
    if(!L.length||fl.includes('m')&&L.length<2)return;
    const o=ask(L,`${sn} — enter as a copy of which card?`,card(n).p==='0'||/(^|\+)pt:/.test(ex)||one(L[0])*1.3+.5>=val(n)?0:L.length);
    if(!o)return;
    const was=info(o);
    if(fl.includes('m')){
      const R=L.filter(i=>i!==o).sort((x,y)=>pow(y)-pow(x)),b=R[rulePick(p,['entersCopy2',n.id,n.objectId??0,k],`${sn} — which card gives the +1/+1 counters?`,R.map(i=>card(i).n),0,null,R.map(cardChoice))],N=Math.max(0,pow(b));
      become(o,ex+(N?`${ex?'+':''}c:${N}`:''));
      for(const i of[o,b])move(i,'ex',{force:1});
    }else become(o,ex);
    if(fl.includes('t'))n.tap=1;
    if(rule)(n.cpr??=[]).push({f:plainFx(pfx('e:'+sh2(rule))),subj:was});
    log(p.i,`${sn} enters as a copy of ${was.n}.`,p.i===HU?'good':'q');
  }
}
// "When you do, …" of ecp, once the permanent is on the battlefield
function copiedEntry(p,i){
  const L=i.cpr;
  if(!L)return;
  delete i.cpr;
  for(const r of L)queue(p,i,[r.f],{subj:r.subj});
}
/* bec,WHO,OF,UNTIL,EXCEPT,FLAGS: a permanent becomes a copy of something that isn't a target on the battlefield (that is bcp).
   WHO: S this card, Z the earlier target, J the permanent of the event, X what ~ is attached to, =FILTER every permanent that fits.
   OF: J the object of the event, Z the earlier target (also a card in a graveyard or exile), V what was sacrificed as a cost, E what was exiled as a cost,
     F the card found by the search, S this card, X the attached permanent; with a filter behind it: G a card this effect exiled, L a card exiled
     with ~, C a permanent you choose, T the top card of your library, which is revealed.
   UNTIL: '' for good, t end of turn, n your next turn, u until ~ leaves the battlefield, k as long as ~ is attached to it, h as long as the copied permanent stays tapped.
   FLAGS: m you may. */
function becomeSource(f,p,src,X,it,sn){
  const of=f.a[1]||'',k=of[0],F=dynF(of.slice(1),p,it),ok=i=>!!i&&(!F||fit(i,F,p)),last=L=>[...(L||[])].reverse().map(e=>where(e.id)).find(w=>w?.z==='ex'&&ok(w.c))?.c;
  const choose=(L,t)=>L.length>1?L[rulePick(p,['becomeOf',src.id,it?.g],t,L.map(i=>card(i).n),0,null,L.map(cardChoice))]:L[0];
  const best=L=>L.sort((x,y)=>copyValue(p,y)-copyValue(p,x));
  switch(k){
    case'J':return copySource(it?.subj);
    case'Z':return X.tgGone?null:copySource(X.tg);
    case'V':return copySource(it?.sac);
    case'E':return copySource(X.dc?.at(-1));
    case'F':return copySource(X.su);
    case'S':return byId(src.id)||src;
    case'X':return byId(byId(src.id)?.at??-1)||null;
    case'G':return last(X.xl);
    case'L':return choose(best([...new Set([...exiledWith(src),...imprinted(src)])].filter(ok)),`${sn} — copy which exiled card?`);
    case'C':return choose(best(all().filter(i=>i.id!==src.id&&ok(i))),`${sn} — copy which permanent?`);
    case'T':{const i=p.lib[0];if(!i)return null;log(p.i,`${sn}: ${card(i).n} is revealed from the top of the library.`,'q');return ok(i)?i:null}
  }
  return null;
}
function becomesCopy(f,p,src,X,it,sn){
  const who=f.a[0]||'S',until=f.a[2]||'',me=byId(src.id);
  const same=i=>i&&(src.objectId==null||i.objectId===src.objectId)?i:null; // ~ itself only as long as it is the same object
  const pick=who==='S'?[same(me)]:who==='Z'?[byId(X.tg?.id)]:who==='J'?[byId(it?.subj?.id)]:who==='X'?[byId(me?.at??-1)]:null;
  if(pick&&!pick.some(Boolean)||'uk'.includes(until||'-')&&!same(me))return;
  const o=becomeSource(f,p,src,X,it,sn);
  if(!o)return;
  const L=(pick||all().filter(i=>fit(i,dynF(who.slice(1),p,it),p))).filter(i=>i&&i.id!==o.id);
  if(!L.length)return;
  // The copiable values of a token omit its identity. Track the target itself for duration.
  const tracked=until==='h'&&f.a[1]==='Z'?X.tg:o;
  if(until==='h'&&(!tracked||tracked.id==null))return;
  const model={...o,...(o.ct&&{ct:{...o.ct}})},n=card(o).n;
  const worth=copyValue(p,o);
  if((f.a[4]||'').includes('m')&&rulePick(p,['becomeCopy',src.id,o.id,it?.g],`${sn} — ${pick?card(L[0]).n:'they'} become${pick?'s':''} a copy of ${n}?`,['Yes','No'],L.reduce((s,i)=>s+(worth-val(i))*(i.c===p.i?1:-1),0)>0?0:1))return;
  for(const i of L){
    const was=card(i).n;
    becomeCopy(i,model,f,until==='u'||until==='k'?{s:src.id,o:me.objectId??0,...(until==='k'&&{k:i.id})}:until==='h'?{s:tracked.id,o:tracked.objectId??0,h:1}:until==='n'?{c:p.i}:until,f.a[3],it);
    log(p.i,`${was} becomes a copy of ${n}${{t:' until end of turn',n:' until your next turn'}[until]||''}.`,i.c===HU?'good':'q');
  }
  refreshLayers();
}
// copies that last until something happens, other than the end of the turn: {c:seat} that player's next turn; {s,o} as long as that permanent is there, k: and attached to this one, h: and tapped
function syncCopies(){
  if(!G.cpu)return;
  for(const i of[...all(),...phasedOut()]){
    if(!i.copyRestore)continue;
    const was=card(i).n;
    if(!expireCopies(i,u=>{
      if(u?.s==null)return false;
      const s=byId(u.s)||phasedOut().find(x=>x.id===u.s);
      return !s||(s.objectId??0)!==u.o||(u.k!=null&&s.at!==u.k)||(u.h&&!s.tap);
    }))continue;
    refreshLayers();
    log(i.c,`${was} is ${card(i).n} again.`,'q');
  }
}
// what bec is worth to a computer player
function becomeWorth(p,f,it){
  const [who='S',of='']=f.a,k=of[0],F=dynF(of.slice(1),p,it||{}),me=byId(it?.id);
  const pool=k==='Z'?me&&card(me).fx.some(g=>g.op==='J'&&g.a[3]==='=')?p.gy:all():k==='F'?[...p.gy,...p.lib]:k==='G'?alive().flatMap(q=>q.gy):k==='C'?all().filter(i=>i!==me):k==='L'?[...exiledWith(it||{}),...(me?imprinted(me):[])]:null;
  if(!pool)return .8;
  const top=Math.max(-9,...pool.filter(i=>F?fit(i,F,p):card(i).cr).map(i=>copyValue(p,i)));
  if(who[0]==='=')return Math.min(8,p.bf.filter(i=>fit(i,who.slice(1),p)).reduce((s,i)=>s+top-val(i),0));
  return me?Math.min(6,top-val(me)):.5;
}
