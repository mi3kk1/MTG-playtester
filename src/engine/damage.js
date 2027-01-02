// damage doublers and prevention: P deals n damage with source s to player q (or their permanent t)
let SRC=null;
// the fetched land permanently becomes a 0/0 Fractal creature with one counter per land that entered this turn
function fractal(i){const p=G.players[i.c],n=p.bf.filter(x=>card(x).land&&x.ent===G.turns).length;animatePermanent(i,i.anp='0~0~~Fractal~UG');i.anpStamp=i.anStamp;put(i,'p1',n);log(p.i,`${card(i).n} becomes a Fractal creature with ${n} counter${n===1?'':'s'}.`,'q')}
function schad(P,s,q,t,n,cb,preview=false){
  if(n<=0)return 0;let npm;const np=()=>npm??=unpreventable(P,s,cb);
  if((damageStopped(s,t,cb)||!t&&(pState(q,'e')||pProtected(q,s)))&&!np()){if(!preview&&!t)heldBack(q,n);return RDU=[],0}
  n=redirect(P,s,q,t,n,cb,preview);
  if(n<=0)return 0;
  const mods=[],rules=[];
  for(const z of all())if(card(z).aD)for(const f of card(z).fx)if(f.op==='sd'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z)))rules.push([z,f.a,card(z).n]);
  for(const r of G.sdm||[])if(r.t===G.turns||r.u>=G.turns)rules.push([r,r.a,r.n]);
  for(const [z,a,name] of rules){
    if(a[1]==='Y'&&z.c!==P.i||a[1]==='O'&&z.c===P.i||a[1]==='a'&&(z.c!==P.i||s?.id===z.id)||a[1]==='S'&&s?.id!==z.id||a[1]==='H'&&(s?.id==null||s.id!==z.at)||a[2]==='O'&&q.i===z.c||a[2]==='Y'&&q.i!==z.c||a[2]==='J'&&q.i!==z.chp||a[2]==='H'&&q.i!==z.atp||a[2]==='E'&&q.i!==z.seat||a[3]==='n'&&cb||a[3]==='c'&&!cb||a[4]&&!(s&&fit(s,a[4],P))||(a[5]==='-'?t:a[5]==='@s'?t?.id!==z.id:a[5]==='@h'?!t||t.id!==z.at:a[5]&&!(t&&fit(t,a[5],q)))||a[6]&&t?.id===z.id)continue;
    if(a[0]==='i'){if(!preview)damageBecomes(z,a[7],n,s,t,q,P);return 0} // something else happens instead (replacing.js)
    if(!['x','+','h','c','=','^','l'].includes(a[0][0])){ // 0 prevents everything, -N that much, m1 all but 1, bN all of it if it is N or less
      if(np()){if(!preview&&a[0]==='0')prevented(a[7],z.c,n,s,t,P,{src:z,dealt:1});continue}
      if(a[0]==='0'){if(!preview){if(!t)heldBack(q,n);prevented(a[7],z.c,n,s,t,P,{src:z})}return 0}
      if(a[0][0]==='b'){const most=+a[0].slice(1);mods.push({id:z.id,name,op:'prevent',use:m=>{if(m>most)return m;if(!preview&&!t)heldBack(q,m);return 0}});continue}
      const op=a[0]==='m1'?'m1':'-'+(num(a[0].slice(1),G.players[z.c],z)||0);
      if(op!=='-0')mods.push({id:z.id,name,op,...(!t&&{held:k=>heldBack(q,k)})});
      continue;
    }
    mods.push({id:z.id,name,op:modifierOp(z,a[0])});
  }
  const rank=e=>'x+h'.indexOf(e.op[0]);
  mods.sort((a,b)=>rank(a)-rank(b));
  const shields=damageShields(P,s,q,t,cb).filter(()=>!np()),old=t||q;
  if(preview){n=replaceAmount(q,'Damage',n,mods,true);for(const r of shields)n-=shieldTakes(r.n,n);return n}
  if(old.pvn?.t===G.turns&&old.pvn.n>0&&!np())shields.push({old,n:old.pvn.n});
  const use=r=>r.old?m=>pvUse(r.old,m):m=>useShield(r,m,s,t,cb,P,q);
  // a shield that stops everything and does nothing else: no order to choose, no other shield is used up
  const whole=shields.find(r=>!r.old&&r.n==null&&!r.then);if(whole)return use(whole)(n);
  if(!mods.length){for(const r of shields)if(n>0)n=use(r)(n);return n}
  shields.forEach((r,k)=>mods.push({id:'shield'+k,op:'prevent',name:r.n==null?'Prevent it':r.n==='1x'?'Prevent it once':r.n==='h1'?'Prevent half of it':r.n==='b1'?'Prevent all but 1':'Prevent up to '+r.n,use:use(r)}));
  return replaceAmount(q,'Damage',n,mods,preview);
}
// ---- prevention (CR 615) ----
// Damage that can't be prevented (CR 615.12): npv for the whole turn, npv,S for what one spell or ability deals, N:npv[,c combat only][,Y sources you control, S this one]
function unpreventable(P,s,cb){
  if(G.npv?.t===G.turns&&(G.npv.all||s&&G.npv.L.includes(s.id+':'+(s.objectId??0))))return true;
  for(const z of all())for(const f of card(z).fx)if(f.op==='npv'&&f.tr==='N'&&(f.a[0]!=='c'||cb)&&(f.a[1]==='S'?z.id===s?.id:f.a[1]!=='Y'||z.c===P?.i)&&(!f.cnd||cond(f.cnd,G.players[z.c],z)))return true;
  return false;
}
// Sources that deal no damage at all, and protection.
function damageStopped(s,t,cb){
  if(cb&&G.fog)return true;
  if(cb&&t&&t.ndm===G.turns)return true;
  if(!s)return false;
  if(G.pds?.t===G.turns&&G.pds.L.includes(s.id))return true;
  if(t&&t.id!=null&&(s.k||s.t!=null)&&protL(t).some(f=>costHit(card(s),f.a[0])))return true;
  if(t&&t.id!=null&&fromChosen(t,s.c))return true;
  if(s.nby&&(s.nby.t===G.turns||s.nby.u>=G.turns)&&(cb||s.nby.a))return true;
  if(s.id==null||!G.at)return false;
  const S=byId(s.id); // an Aura: "prevent all damage that would be dealt by enchanted creature"
  return !!S&&atts(S).some(z=>card(z).fx.some(f=>f.op==='pdx'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z))&&(f.a[0]!=='c'||cb)));
}
/* psh,TO,FROM,KIND,AMOUNT,THEN: a shield for the rest of the turn.
   TO and FROM: parts joined by &. '' everything, Y you, P each player, S this card, H what it is attached to, Z the earlier
   target, else a filter (.mine and .opp are seen from the shield's controller, checked when the damage would be dealt).
   FROM ?FILTER: a source of your choice, chosen on resolution. KIND: c combat damage, n other damage.
   AMOUNT: '' all of it, 1x the next time, h1 half of it the next time (rounded down), b1 all but 1 of it the next time, N the next N
   damage. THEN: see prevented. UNTIL n: until your next turn.
   TO =FILTER: the permanents that fit now. FROM *c: sources of a color you choose. In a filter notZ is "other than the target", notS "other than this card". */
function shieldPart(w,r,q,t,s){
  const me=G.players[r.c];
  return w.split('&').some(x=>x===''?true:x==='Y'?!t&&q?.i===r.c:x==='P'?!t&&!!q:x==='O'?!t&&!!q&&q.i!==r.c:x==='pl'?!t&&q?.i===r.seat
    :x==='id'?!!(t||s)&&(t||s).id===r.id&&(s||(t.objectId??0)===r.obj):!!(t||s)&&fit(t||s,x,me));
}
const shieldLives=r=>r.t===G.turns||r.u>=G.turns;
// how much of n damage a shield takes
const shieldTakes=(a,n)=>a==null||a==='1x'?n:a==='h1'?Math.floor(n/2):a==='b1'?Math.max(0,n-1):Math.min(n,a);
const damageShields=(P,s0,q,t,cb)=>{const s=s0&&s0.c==null?{...s0,c:P?.i}:s0;return(G.psh||[]).filter(r=>shieldLives(r)&&(r.kind!=='c'||cb)&&(r.kind!=='n'||!cb)&&(typeof r.n!=='string'||r.used==null||r.used===damageEvent(cb))&&r.n!==0
  &&shieldPart(r.to.w,{...r.to,c:r.c},q,t,null)&&(r.from.w===''||!!s&&shieldPart(r.from.w,{...r.from,c:r.c},null,null,s)))
  .sort((a,b)=>(a.n==null?0:typeof a.n==='string'?2:1)-(b.n==null?0:typeof b.n==='string'?2:1))};
// damage dealt at the same time is one event: "the next time" covers all of it
const damageEvent=cb=>cb?'c'+(G.cb?.sh??'')+':'+G.step:'e'+(G.an||0);
function useShield(r,n,s,t,cb,P,q){
  const k=shieldTakes(r.n,n);
  if(cb&&G.cb)G.cb.sh??=G.nid++;
  if(typeof r.n==='string')r.used=damageEvent(cb);else if(r.n!=null)r.n-=k;
  log(r.c,`${r.sn}: ${k} damage prevented.`,'q');
  if(!t&&q)heldBack(q,k);
  prevented(r.then,r.c,k,s,t,P,{src:r.src,hit:r.hit});
  return n-k;
}
/* What happens for prevented damage, parts joined by +, each with FILTER? in front if the source has to fit:
   H you gain that much life, P that many +1/+1 counters on the creature, D the source's controller draws that many cards, Y you
   draw them, M each opponent mills that many, X you exile that many cards from your library, O<token> you create that many tokens,
   G you exile that many from your graveyard, Z that much damage to the other target of the effect (Zm: if you want), C to the source's controller, W to the source if it is a creature, else to
   its controller, !OP@ARGS&OP@ARGS an ability that triggers now (its amount is evamt).
   R that many +1/+1 counters off this permanent (r: and only the number taken off counts for what follows), c<KIND> one counter on it: these happen for damage that can't be prevented, too (CR 615.12). */
function prevented(then,seat,k,s,t,P,{src,hit,dealt}={}){
  if(!then||k<=0)return;
  let off=0;
  const p=G.players[seat],me=src&&byId(src.id),from=s?.id!=null&&byId(s.id),sn=src?card(src).n:'Prevented damage';
  for(let w of then.split('+')){
    const m=/^([^!?@]+)\?(.+)$/.exec(w);
    if(m){if(!s||!fit(from||s,m[1],p))continue;w=m[2]}
    if(w==='R'||w==='r'){const n=me?Math.min(k,cnt(me,'p1')):0;if(n)take(me,'p1',n);if(w==='r'){off=1;if(!(k=n))return}continue}
    if(w[0]==='c'){if(me)put(me,w.slice(1),1);continue}
    if(dealt&&!off)continue;
    if(w==='H')gain(p,k);
    else if(w==='P'){if(t&&byId(t.id))put(t,'p1',k)}
    else if(w==='D'){if(P)draw(P,k)}
    else if(w==='Y')draw(p,k);
    else if(w==='M'){for(const q of foes(p))millCards(q,k,'gy','Prevented damage')}
    else if(w==='X')millCards(p,k,'ex',sn);
    else if(w==='G'){
      for(let n=Math.min(k,p.gy.length);n-->0;){
        const L=[...p.gy].sort((x,y)=>hv(p,x)-hv(p,y));
        const i=L[rulePick(p,['heldG',me?.id,n,L.length],`${sn}: exile a card from your graveyard.`,L.map(x=>card(x).n),0,null,L.map(cardChoice))];
        log(p.i,`${sn}: ${card(i).n} is exiled from the graveyard.`,'q');move(i,'ex',{force:1});
      }
    }
    else if(w[0]==='O')token(p,+w.replace(/^O@?/,''),k);
    else if(w[0]==='!')queue(p,me||src,w.slice(1).split('&').map(x=>pfx((/^[?:]/.test(x)?'wy':'wy:')+sh2(x))),{amt:k,...(s?.id!=null&&{subj:info(s)}),...(P&&{xc:P.i})});
    else afterDamage({w,k,c:seat,src,hit,...(s?.id!=null&&{from:{id:s.id,obj:s.objectId??0}}),...(P&&{xc:P.i})});
  }
}
// Damage a shield deals in return comes right after the damage it prevented. Combat damage is dealt all at once, so it waits for the rest.
function afterDamage(d){
  (G.adm??=[]).push(d);
  if(!G.adh)dealAfter();
}
function dealAfter(){
  const was=RDU;
  while(G.adm?.length){
    const d=G.adm.shift(),p=G.players[d.c],n=d.k,sn=card(d.src).n,same=x=>{const i=x&&byId(x.id);return i&&(i.objectId??0)===x.obj?i:null};
    const own={...d.src,c:d.c},face=q=>{if(q&&!q.dead)apply0({tr:'S',op:'L',a:[''+n,'X','d']},p,own,undefined,{xc:q.i})};
    if(d.w[0]==='Z'){
      if(d.w==='Zm'&&rulePick(p,['heldZ',d.src.id,d.from?.id??-1,G.nid],`${sn}: deal ${n} damage to the target?`,['Deal it','Don’t'],0)===1)continue;
      const i=same(d.hit);
      if(d.hit?.seat!=null){const q=G.players[d.hit.seat];if(!pHx(q)||q===p)face(q)}
      else if(i&&!prot(i,own)&&(i.c===p.i||!has(i,'X')))strike(i,'#'+n,p,own,sn);
    }else{
      const i=same(d.from);
      if(d.w==='W'&&i&&card(i).cr)strike(i,'#'+n,p,own,sn);
      else face(G.players[d.xc]);
    }
  }
  delete G.adm;
  RDU=was;
}
// "Whenever damage that would be dealt to you is prevented" (pdY)
function heldBack(q,n){
  if(n>0&&!q.dead)for(const z of withEm(q)){const L=fl(z,'pdY');if(L.length)queue(q,z,L,{amt:n,xc:q.i})}
}
// the sources a player can name: spells and abilities on the stack, then permanents
function damageSources(p,flt){
  if(flt==='any')flt='';
  const L=[],add=i=>{if(i&&i.id!=null&&!L.some(x=>x.id===i.id)&&(!flt||fit(i,flt,p)))L.push(i)};
  for(const x of [...G.stack].reverse())add(x.trig?byId(x.c?.id)||x.c:x.c);
  const hot=i=>G.cb?.atks.some(a=>a.id===i.id)||Object.values(G.cb?.bl||{}).some(b=>b.includes(i.id));
  for(const i of all().filter(hot).sort((a,b)=>pow(b)-pow(a)))add(i);
  for(const q of [...foes(p),p])for(const i of q.bf)add(i);
  return L;
}
// how much a shield would save the player now: damage from the current combat and from spells that wait on the stack
function shieldGain(p,r){
  let mine=0,v=0;
  const ok=(P,s,q,t,cb)=>(r.kind!=='c'||cb)&&(r.kind!=='n'||!cb)&&shieldPart(r.to.w,{...r.to,c:p.i},q,t,null)&&(r.from.w===''||shieldPart(r.from.w,{...r.from,c:p.i},null,null,s));
  const most=n=>shieldTakes(r.n,n);
  for(const a of G.cb?.atks||[]){
    const i=byId(a.id),q=G.players[a.def];if(!i||a.pw!=null)continue;
    const B=(G.cb.bl[a.id]||[]).map(byId).filter(Boolean);
    if(!isBlocked(G.cb,a)&&ok(G.players[i.c],i,q,null,1)){const n=most(schad(G.players[i.c],i,q,null,pow(i),1,true));if(q===p)mine+=n;else if(i.c===p.i)v-=n*.4}
    for(const b of B){
      if(pow(b)>=tou(i)&&ok(G.players[b.c],b,G.players[i.c],i,1))v+=val(i)*(i.c===p.i?.5:-.5);
      if(pow(i)>=tou(b)&&ok(G.players[i.c],i,G.players[b.c],b,1))v+=val(b)*(b.c===p.i?.5:-.5);
    }
  }
  for(const x of G.stack)if(x.p!==p.i)for(const f of x.fx||[])if(f.tf===p.i&&(f.op==='K'||f.op==='L'&&f.a[2]==='d')&&ok(G.players[x.p],x.c,p,null,0))mine+=most(num(String(f.a[f.op==='K'?1:0]).replace('#',''),G.players[x.p],x)||0);
  return v+(mine>=p.life?9:mine*.4);
}
// the shield an effect makes; from: the chosen source, if the effect wants one
function shieldOf(p,f,src,X,from){
  const [to,fr]=[f.a[0]||'',f.a[1]||''].map(x=>x.replace(/\bnotZ\b/,()=>'nis_'+(X.tg?.id??-1)).replace(/\bnotS\b/,()=>'nis_'+(src?.id??-1))),[,,kind='',amt='',then='',until='']=f.a,me=src&&(byId(src.id)||src);
  const part=(w,x)=>x==='S'?{w:'id',id:me?.id,obj:me?.objectId??0}:x==='H'?{w:'id',id:me?.at,obj:byId(me?.at)?.objectId??0}
    :x==='Z'?(X.tg&&X.tgl!=='p'?{w:'id',id:X.tg.id,obj:byId(X.tg.id)?.objectId??0}:X.tp!=null?{w:'pl',seat:X.tp}:{w:'id',id:me?.id,obj:me?.objectId??0}):{w:x}; // no target: "it" is the card itself (Goblin Snowman)
  const T=part(to[0]==='='?'is_'+all().filter(i=>fit(i,to.slice(1),p)).map(i=>i.id).join('_'):to,to);
  return {t:G.turns,c:p.i,to:T,from:fr[0]==='?'?{w:'id',id:from?.id}:part(fr,fr),kind,n:amt===''?null:amt,then,...(until==='n'&&{u:playWindow(p,'u').t}),...(src&&{src:{id:src.id,k:src.k,c:p.i,o:src.o,...(src.t!=null&&{t:src.t}),...(src.cp!=null&&{cp:src.cp})}}),...(X.hit&&{hit:X.hit})};
}
function shieldEffect(f,p,src,X,N,sn){
  const [to='',fr='',,amt='']=f.a;let from=null;
  if((to==='Z'||fr==='Z')&&!X.tg&&X.tp==null&&(X.tgGone||!byId(src?.id)))return; // its target is gone
  if(fr[0]==='?'){
    const L=damageSources(p,fr.slice(1));if(!L.length)return;
    let best=0;
    if(p.ai){const S=L.map(i=>shieldGain(p,shieldOf(p,f,src,X,i)));best=S.indexOf(Math.max(...S))}
    const k=rulePick(p,['source',src?.id,f.ax??0],sn+': choose a source',L.map(i=>card(i).n+(i.c!==p.i?' ('+G.players[i.c].name+')':'')),best,null,L.map(cardChoice));
    from=L[k];
  }
  if(fr==='*c'){ // sources of the color of your choice
    const C=['White','Blue','Black','Red','Green'],as=c=>({...f,a:f.a.map((x,k)=>k===1?c:x)});
    let best=0;
    if(p.ai){const S=C.map(c=>shieldGain(p,shieldOf(p,as(c),src,X)));best=S.indexOf(Math.max(...S))}
    const c=C[rulePick(p,['sourceColor',src?.id,f.ax??0],sn+': damage from sources of which color?',C,best)];
    f=as(c);
    log(p.i,`${sn}: ${c} is chosen.`,'q');
  }
  const r=shieldOf(p,f,src,X,from);r.sn=sn;
  if(amt!==''&&!/^(1x|h1|b1)$/.test(amt)){r.n=N(amt);if(!(r.n>0))return}
  G.psh=(G.psh||[]).filter(shieldLives);G.psh.push(r);
  log(p.i,`${sn}: ${from?'damage from '+card(from).n:r.n==null?'damage':r.n==='1x'?'the next damage':r.n==='h1'?'half of the next damage':r.n==='b1'?'all but 1 of the next damage':'the next '+r.n+' damage'} is prevented ${r.u?'until the next turn of '+p.name:'this turn'}.`,'q');
}
// The source's side (request 263): "~ deals damage" (hda), "~ deals combat damage" (hdc), and the same for the permanent an Aura or
// Equipment is attached to (xha, xhc; to a player: xhp). Damage dealt at the same time is one event, so combat damage comes as a sum.
function dealtBy(s,n,cb){
  const i=s&&n>0&&byId(s.id);if(!i)return;
  const X={subj:info(i),xc:i.c,amt:n},on=k=>cb?[k+'a',k+'c']:[k+'a'];
  for(const k of on('hd'))queue(G.players[i.c],i,fl(i,k),X);
  for(const z of atts(i))for(const k of on('xh'))queue(G.players[z.c],z,fl(z,k),X);
}
function dmgEv(P,s,q,n,cb){ // triggers "deals damage to a player"
  if(cb&&G.ini===q.i&&P.i!==q.i&&n>0)takeIni(P);
  const i=s&&byId(s.id);if(i)i.hy=q.i+'-'+G.turns;if(!s)return;const X={subj:info(s),xc:q.i,def:q.i,amt:n};if(i){queue(P,i,fl(i,'dpS'),X);for(const z of atts(i))queue(G.players[z.c],z,fl(z,'xhp'),X)}
  if(!cb&&q!==P)for(const z of[...P.gy])if(card(z).gR)queue(P,z,fl(z,'dn').filter(f=>(f.op==='bre'||fromGY(f))&&fit(s,f.flt,P)),X); // Asgardian Inspiration, from the graveyard
  for(const z of withEm(P)){queue(P,z,fl(z,'dp').filter(f=>fit(s,f.flt,P)),X);if(!cb&&q!==P)queue(P,z,fl(z,'dn').filter(f=>fit(s,f.flt,P)),X);/* noncombat damage to an opponent */const L=fl(z,'dp1').filter(f=>fit(s,f.flt,P));if(L.length){const k='d'+z.id+':'+q.i+':'+(cb?'c'+cb:G.an);if(!(G.once??={})[k]){G.once[k]=1;queue(P,z,L,X)}}}}
function dmgP(q,n,P,s,sn){
  n=schad(P,s,q,null,n,0);if(n<=0||q.dead)return 0;if(q.palm&&P!==q){q.palm=0;log(q.i,`Deflecting Palm prevents ${n} damage and throws it back.`,'good');dmgP(P,n,q,{k:'Deflecting Palm',id:-1,c:q.i,o:q.i},'Deflecting Palm');return 0}
  const i=s&&byId(s.id);if(isSource(i||s)&&has(i||s,'n'))putP(q,'poison',n,P.i);else hurt(q,n,sn,1,false,P.i);if(i&&has(i,'L'))gain(P,n);if(n>=5)evp('d5',P);dmgEv(P,s,q,n,0);dealtBy(i,n);return n}
const shield=(t,n)=>n>1&&G.players[t.c].bf.some(s=>s.id!==t.id&&card(s).fx.some(f=>f.op==='pv'&&fit(t,f.a[0],G.players[t.c])))?1:n;
// "prevent the next N damage" shields on a player or a permanent, valid this turn
function pvUse(o,n){if(n>0&&o?.pvn&&o.pvn.t===G.turns&&o.pvn.n>0){const k=Math.min(n,o.pvn.n);o.pvn.n-=k;n-=k;if(o.lib)heldBack(o,k);log(o.lib?o.i:o.c,`${k} damage prevented.`,'q')}return n}
// "If damage would be dealt to ~, prevent that damage. Remove a +1/+1 counter from it" and kin (N:phd,MODE[,c]): 1 one counter off, n that many off, g that many +1/+1 on, m that many -1/-1 on; c only while it has a +1/+1 counter
function phdU(t,n,np=()=>false){const f=card(t).fx.find(f=>f.op==='phd'&&f.tr==='N');if(f?.a[2]==='i')np=()=>false;if(!f||n<=0||f.a[1]==='c'&&!cnt(t,'p1'))return false;const m=f.a[0];if(m==='1')take(t,'p1',1);else if(m==='n')take(t,'p1',Math.min(n,cnt(t,'p1')));else if(m==='g')put(t,'p1',n);else if(m==='m'&&!np())put(t,'m1',n);if(!np())log(t.c,f.a[2]==='i'?`${card(t).n} replaces ${n} damage.`:`Damage to ${card(t).n} is prevented.`,'q');return true}
const pdTo=(t,cb)=>G.at&&atts(t).some(z=>card(z).fx.some(f=>f.op==='pdx'&&f.tr==='N'&&f.a[1]==='b'&&(f.a[0]!=='c'||cb))); // "… dealt to and dealt by enchanted creature"
// "prevent all damage that would be dealt to creatures / to you and creatures you control this turn" (pva)
const pvaHit=t=>t.pva===G.turns||(G.pva||[]).some(x=>x.t===G.turns&&(x.w==='c'||(x.w==='cy'||x.w==='ycy')&&x.p===t.c));
/* N:npd,c,FLT: only damage from sources that fit FLT; @bd = a creature this one blocks, @bg = a creature blocking this one */
const npdS=(f,t,s)=>!f.a[1]||!!s&&(f.a[1]==='@bd'?(G.cb?.bl?.[s.id]||[]).includes(t.id):f.a[1]==='@bg'?(G.cb?.bl?.[t.id]||[]).includes(s.id):fit(s,f.a[1],G.players[s.c]||G.players[0]));
// a card or token, not a last-known snapshot (info), whose t is a type line
function isSource(s){return !!s&&(s.k!=null||typeof s.t==='number')}
// Marks damage on a creature; false when it was prevented. Shields that also do something else still do it when damage can't be prevented (CR 615.12).
// noncombat damage from the creature s itself (a fight, "deals damage equal to its power"): its lifelink counts
// Excess damage (CR 120.10): what goes beyond lethal damage, which is 1 from a source with deathtouch, or beyond the loyalty or defense.
// lethalLeft is asked before the damage is dealt, noteExcess adds up what an effect dealt "this way" (amounts exs and hd).
const CARDTYPES=['Artifact','Battle','Creature','Enchantment','Instant','Kindred','Land','Planeswalker','Sorcery'];
function lethalLeft(t,s){
  const c=card(t),L=[];
  if(c.cr){const left=Math.max(0,tou(t)-(t.dmg||0));L.push(isSource(s)&&has(s,'D')?Math.min(left,1):left)}
  if(c.loy!=null)L.push(Math.max(0,t.loy||0));
  if(c.bat)L.push(cnt(t,'defense'));
  return L.length?Math.min(...L):0;
}
function noteExcess(X,n,left){if(n>0){X.hd=(X.hd||0)+n;X.exs=(X.exs||0)+Math.max(0,n-left)}}
// returns whether the damage was dealt
function creatureHits(s,t,n){const hit=hurtCr(t,n,undefined,s);if(hit&&has(s,'L'))gain(G.players[s.c],n);return hit}
function hurtCr(t,n,late,s){
  let npm;const np=()=>npm??=unpreventable(G.players[s?.c],s,!!late),stopped=()=>{log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return false};
  if(pdTo(t,!!late)&&!np())return false;
  if(pvaHit(t)&&!np())return stopped();
  if(phdU(t,n,np)&&(!np()||card(t).fx.some(f=>f.op==='phd'&&f.a[2]==='i')))return false;
  if(card(t).fx.some(f=>f.op==='npd'&&f.tr==='N'&&(f.a[0]!=='c'||late)&&npdS(f,t,s))&&!np())return stopped();
  if(!np())n=shield(t,n);
  if(cnt(t,'shield')){take(t,'shield',1);log(t.c,`The shield counter protects ${card(t).n}.`,'q');if(!np())return false}
  if(n<=0)return false;
  t.damageTurn=G.turns;
  if(isSource(s)&&has(s,'D'))t.deathHit=true;
  if(isSource(s)&&(has(s,'n')||has(s,'o')||globalWither()||card(s).fx.some(f=>f.tr==='N'&&f.op==='wither')))put(t,'m1',n,'',s.c);else t.dmg=(t.dmg||0)+n;
  if(s?.id!=null){if(t.dbt!==G.turns){t.dbt=G.turns;t.dby=[]}if(!t.dby.includes(s.id))t.dby.push(s.id)}
  if(t.dmg>tou(t)&&!(G.exd??=[]).includes(t.c))G.exd.push(t.c);
  if(late){late.push([t,n,s]);return true}
  enrage(t,n);dealtBy(s,n);return true;
}
// Damage to a planeswalker or battle: false when it is prevented ("prevent all damage that would be dealt to him this turn", a shield
// counter). One that is a creature too takes it both ways: marked here, the loyalty is the caller's (CR 120.3).
function placeHit(t,n,late,s){
  if(card(t).cr)return hurtCr(t,n,late,s);
  const np=()=>unpreventable(G.players[s?.c],s,!!late),stopped=()=>{log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return false};
  if(t.pva===G.turns&&!np())return stopped();
  if(cnt(t,'shield')){take(t,'shield',1);log(t.c,`The shield counter protects ${card(t).n}.`,'q');if(!np())return false}
  return true;
}
// umbra armor: the aura is destroyed instead and the damage is removed
function umbra(i){const a=atts(i).find(s=>card(s).aura&&card(s).fx.some(f=>f.op==='umb'&&f.tr==='N'));if(!a)return false;if(card(a).fx.some(f=>f.op==='umb'&&f.a[0]==='s')){i.dmg=0;log(a.c,`${card(a).n} is sacrificed instead of ${card(i).n} being destroyed.`);grantUntilCleanup(i,'I');sacr(a);return true}i.dmg=0;log(a.c,`${card(a).n} is destroyed instead of ${card(i).n} (umbra armor).`);move(a,'gy');return true}
function enrage(t,n){const p=G.players[t.c],u=info(t),it={subj:u,amt:n};if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;queue(p,t,fl(t,'dd').filter(f=>f.flt==null),it);for(const s of atts(t))queue(G.players[s.c],s,fl(s,'xdd'),{...it,xc:p.i});for(const s of withEm(p))if(onDuty(s))queue(p,s,fl(s,'dd').filter(f=>f.flt!=null&&fit(t,f.flt,p)),it);wounded(t,it);G.ed--}
// ddA=FILTER: any permanent is dealt damage, a planeswalker or battle too
function wounded(t,it){for(const q of alive())for(const s of withEm(q))if((card(s).aB||s.gx)&&onDuty(s))queue(q,s,fl(s,'ddA').filter(f=>fit(t,f.flt,q)),{...it,xc:t.c})}
// Into the library at a certain place (request 268): 2 or 3 = second or third from the top; T, 2B: the player `by` chooses the
// top or the bottom, or second from the top or the bottom
const LIBPLACE={y2:'2',y3:'3',yT:'T',yB:'2B',yb:'b',yx:'x'};
// a commander's owner may choose the command zone instead (CR 903.9b), so it isn't always in the library afterwards
function libraryPlace(i,how,by,sn){
  const own=G.players[i.o],name=card(i).n;
  if(how==='T'||how==='2B'){
    const high=how==='T'?'On top':'Second from the top';
    how=rulePick(by,['libraryPlace',i.id,i.objectId??0,G.an],sn+' — '+name,[high,'On the bottom'],isTok(i)||val(i)>1.5===(by===own)?0:1)?'b':how==='T'?'1':'2';
  }
  const had=new Set(own.lib.map(x=>x.id)),r=move(i,how==='b'?'lib':'top'),k=own.lib.findIndex(x=>!had.has(x.id));
  if(k===0&&+how>1){const [x]=own.lib.splice(0,1);own.lib.splice(+how-1,0,x)}
  if(k>=0)log(own.i,`${sn}: ${name} goes ${{b:'on the bottom',1:'on top',2:'second from the top',3:'third from the top'}[how]||`number ${how} from the top`} of ${vai(own)?own.name+'’s':'your'} library.`,'q');
  return r;
}
function strike(i,m,p,it,sn,n){
  const c=card(i),me=i.c===HU&&p.i!==HU;
  if(m==='o'){if(sn)log(p.i,`${c.n} phases out.`,me?'bad':'');phaseOut([i]);return}
  if(LIBPLACE[m]){if(sn&&(G.net?i.c!==p.i:me))stOf(i.c).rem++;libraryPlace(i,m==='yx'?String((it?.x||0)+1):LIBPLACE[m],G.players[i.o],sn||'');return}
  if(m==='d'&&has(i,'I')){if(sn)log(p.i,`${c.n} is indestructible.`);return}
  if(m[0]==='#'){const z=SRC&&byId(SRC.id),d=schad(p,SRC,G.players[i.c],i,n??numAI(m.slice(1),p,it),0);if(sn)log(p.i,`${sn}: ${d} damage to ${c.n}.`,me?'bad':'');if(d<=0)return 0;i.dmt=G.turns;const left=lethalLeft(i,z||SRC);if(c.loy!=null||c.bat){if(!placeHit(i,d,undefined,z||SRC))return 0;if(c.loy!=null)i.loy-=d;if(c.bat)take(i,'defense',d);if(!c.cr){wounded(i,{subj:info(i),amt:d});dealtBy(z,d)}}else{if(!hurtCr(i,d,undefined,z||SRC))return 0}if(z&&has(z,'L'))gain(p,d);if(it?.g!=null)noteExcess(cxo(it),d,left);return d}
  if(m[0]==='~'){const[x,y]=m.slice(1).split('/').map(Number);boost(i,x,y);if(sn)log(p.i,`${sn}: ${c.n} gets ${x<0?'−'+-x:'+'+x}/${y<0?'−'+-y:'+'+y}.`,me?'bad':'');return}
  if(m[0]==='-'){const d=n??numAI(m.slice(1),p,it);i.mp=(i.mp||0)-d;i.mq=(i.mq||0)-d;if(sn)log(p.i,`${sn}: ${c.n} gets −${d}/−${d}.`,me?'bad':'');return}
  if(m==='d'&&c.cr&&umbra(i))return;
  if(m==='d'&&(i.rg&&i.nrt!==G.turns&&!(SRC&&card(SRC)?.fx.some(f=>f.op==='nrg'&&f.tr==='N'&&(!f.cnd||SRC.kkd)))||cnt(i,'shield'))){const sh=cnt(i,'shield');if(sh)take(i,'shield',1);else{i.rg--;tapAll([i]);i.dmg=0}log(i.c,`${c.n} survives (${sh?'shield counter':'regeneration'}).`);return}
  if(sn&&(G.net?i.c!==p.i:me))stOf(i.c).rem++;
  if(sn)log(p.i,`${sn} ${{d:'destroys',x:'exiles',h:'returns to hand:',s:'shuffles away:',t:'puts on top of the library:',q:'sacrifices'}[m]} ${c.n}.`,me?'bad':'');
  if(m==='q')sacr(i);else move(i,{d:'gy',x:'ex',h:'hand',s:'lib',t:'top'}[m]);
}
// Players a source dealt combat damage to this turn (filter hitBy).
function noteHit(s,q){
  if(G.hits?.t!==G.turns)G.hits={t:G.turns,L:[]};
  const c=card(s);
  G.hits.L.push({id:s.id,o:s.objectId??0,q:q.i,...(c.cr&&{c:s.c,y:c.t,...(c.chg&&{chg:1}),...(s.cmd&&{cmd:1})})});
}
function wasHitBy(id,q){
  if(G.hits?.t!==G.turns)return false;
  const live=byId(id);
  return G.hits.L.some(h=>h.id===id&&h.q===q&&(!live||(live.objectId??0)===h.o));
}
// request 286: the cards one instruction exiled, for "if a creature card was exiled this way" (amount xl.FILTER)
const cardSeen=i=>({id:i.id,k:i.k,o:i.o,c:i.o});
function recordExile(X,i){(X.xl??=[]).push(cardSeen(i))}
const seenThisWay=(L,F,p)=>(L||[]).filter(i=>!F||i.k&&fit({id:-1,k:i.k,o:i.o,c:i.o},F,p)).length;
// The permanents destroyed (kl) or sacrificed (sl) this way as they were: amounts kl.FILTER, kd.FILTER (those that died) and sl.FILTER
const goneSnap=i=>({...i,id:-1,x0:i.id,pw:pow(i),tu:tou(i)});
function recordKill(X,snap){
  const w=where(snap.x0);
  (X.kl??=[]).push({...snap,...(w?.z!=='ex'&&{dd:1})});
}
function recordDiscard(X,i){
  (X.dc??=[]).push({...info(i),k:i.k});
  X.discarded=(X.discarded||0)+1;
}
function effectSacrifice(i,group){
  const snap=group!=null&&byId(i.id)===i?goneSnap(i):null,u=sacr(i);
  if(group!=null&&u){
    const X=cxo({g:group});
    if(snap)(X.sl??=[]).push(snap);
    X.sacrificed=(X.sacrificed||0)+1;
  }
}
// N:nsa: spells and abilities your opponents control can't cause you to sacrifice permanents (CR 101.2).
// SRC and CAUSE describe the effect that is being carried out. Costs you pay are not affected.
let CAUSE=null;
const asCause=(by,run)=>{const c=CAUSE;CAUSE=by??null;try{return run()}finally{CAUSE=c}}; // a choice that is carried out later
const sacrificeBanned=q=>CAUSE!=null&&CAUSE!==q.i&&stat(q,'nsa').length>0;
function edict(q,ts,n,sn,flt,g,xid,group){
  const cannot=()=>{if(g==='d'&&q.hand.length)apply({op:'Q',a:['1','T'],tf:q.i,m:0,tr:'S',by:CAUSE??undefined},q,where(xid)?.c||null,undefined,{})}; // "each player who can't discards a card"
  if(sacrificeBanned(q)){log(q.i,`${sn}: ${nm(q)} can’t be made to sacrifice.`,'q');cannot();return}
  let L=q.bf.filter(i=>matches(i,ts)&&!unsacrificed(i)&&!(g==='o'&&i.id===xid)&&(!flt||fit(i,flt,q)));if(g==='g'&&L.length){const m=Math.max(...L.map(i=>card(i).cmc));L=L.filter(i=>card(i).cmc===m);flt='mv'+m}
  if(g==='p'&&L.length){const m=Math.max(...L.map(pow));L=L.filter(i=>pow(i)===m);if(m>=0)flt=(flt?flt.split('/').map(x=>x+'.pw'+m).join('/'):'pw'+m)} // the greatest power among them
  if(!L.length){cannot();return}
  if(q.ai)for(const i of L.sort((a,b)=>val(a)-val(b)).slice(0,n)){log(q.i,`${q.name} sacrifices ${card(i).n}.`);effectSacrifice(i,group)}
  else G.prompts.push({t:'sac',h:q.i,n:Math.min(n,L.length),ts,flt,s:sn,sacGroup:group,no:g==='o'?xid:undefined});
}
