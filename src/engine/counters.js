// ---------- Counters ----------
// p1 = +1/+1 counters (negative: −1/−1), loy = loyalty, lo = chapter, qc = the card's own counters, ct = all others by name (stun, shield, finality, charge …; single letters = keyword counters)
const kq=(i,k)=>k.length>2&&(card(i).qn===k||card0(i).back&&(card0(i).qn===k||card0(i).back.qn===k))?'qc':k==='lore'&&lastChapter(card(i))?'lo':k; // the card's own kind of counter (charge, spore …), or that of its other face: counters stay when it transforms
// the number of a Saga's final chapter, 0 for everything without chapter abilities
const lastChapter=c=>Math.max(0,...(c.fx||[]).map(f=>+(/^C(\d+)$/.exec(f.tr)||[])[1]||0));
const cnt=(i,k)=>!i?0:(k=kq(i,k),0)||k==='p1'?Math.max(0,i.p1||0):k==='m1'?Math.max(0,-(i.p1||0)):k==='loy'||k==='lo'||k==='qc'?i[k]||0:k==='slumber'&&i.sl!=null?Math.max(0,i.sl):i.ct?.[k]||0;
// permanents with the same key are interchangeable as a cost or a choice: name, counters, token, tapped, attached cards
const permKey=i=>JSON.stringify([card(i).n,allC(i),i.p1||0,i.ct||0,i.tap?1:0,i.cmd?1:0,i.o,isTok(i),all().some(x=>x.at===i.id)?i.id:0]);
const allC=i=>{if(!i)return 0;let n=Math.abs(i.p1||0)+(i.qc||0)+(i.lo||0)+(i.loy||0)+(i.sl>0?i.sl:0)+(i.age||0);if(i.ct)for(const k in i.ct)n+=i.ct[k]>0?i.ct[k]:0;return n};
// the counters "on it" a card counts: its own kind, or its age counters when it has a cumulative upkeep and no other kind
const ownCtr=i=>!i?0:(i.qc||0)+(i.age&&!card(i).qn?i.age:0);
const modif=i=>allC(i)-(i.loy||0)>0||atts(i).some(s=>card(s).eq||card(s).aura&&s.c===i.c);
// replacement effects such as Hardened Scales (+1) or Doubling Season (x2)
// N:nm1,FILTER: -1/-1 counters can't be put on those permanents of yours
const noMinus=i=>stat(G.players[i.c],'nm1').some(({f})=>fit(i,f.a[0],G.players[i.c]));
// N:cmm,FILTER,+1: only for the counters of a modular ability (why: 'modular')
/* `by`: the seat that puts them there. "If you would put counters" (N:cm,…,P) and chf go by that seat, "would be put on a
   permanent you control" by its controller, N:cm,…,A by neither, N:cm,…,B needs both. A fifth argument E: only if an effect puts
   them (Doubling Season), so not for the cost of a loyalty ability (why: 'cost', paid without a question about the order) */
function ctMore(i,k,n,why,by=CAUSE??i.c){
  if(n<=0)return n;
  const P=G.players[i.c],B=G.players[by]||P,mods=[];
  for(const s of all())if(card(s).aM)for(const f of card(s).fx)
    if(f.op==='cm'&&f.tr==='N'&&!(why==='cost'&&f.a[4]==='E')&&(f.a[3]==='A'||s.c===(f.a[3]==='P'?B:P).i&&(f.a[3]!=='B'||B===P))&&(f.a[2]?f.a[2]==='*'||kq(i,f.a[2])===kq(i,k):k==='p1')&&(f.a[0]==='S'?s.id===i.id:fit(i,f.a[0],P))&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))mods.push(modifier(s,f.a[1]));
  if(why==='modular'&&k==='p1')for(const {s,f} of stat(P,'cmm'))if(fit(i,f.a[0],P))mods.push(modifier(s,f.a[1]));
  mods.sort((a,b)=>Number(a.op[0]==='x')-Number(b.op[0]==='x'));
  for(const q of foes(B))for(const s of q.bf)if(card(s).fx.some(f=>f.op==='chf'))mods.push(modifier(s,'h'));
  return replaceAmount(P,'Counters on '+card(i).n,n,mods,why==='cost');
}
function playerCtr(B,q,n,k){
  const mods=stat(B,'cm').filter(({f})=>f.a[3]==='P').map(({s,f})=>modifier(s,f.a[1]));
  for(const{s,f}of stat(q,'pcm'))if(f.a[0]===k)mods.push(modifier(s,f.a[1])); // N:pcm,KIND,OP: if you would get counters of that kind
  for(const r of foes(B))for(const s of r.bf)if(card(s).fx.some(f=>f.op==='chf'))mods.push(modifier(s,'h'));
  return mods.length?replaceAmount(B,'Counters on '+q.name,n,mods):n;
}
function rawC(i,k,n){k=kq(i,k);if(k==='p1')i.p1=(i.p1||0)+n;else if(k==='m1')i.p1=(i.p1||0)-n;else if(k==='loy'||k==='lo'||k==='qc')i[k]=Math.max(0,(i[k]||0)+n);else if(k==='slumber'&&i.sl!=null)i.sl=Math.max(0,i.sl+n);else{if(n>0&&k.length===1)(i.counterStamp??={})[k]=nextLayerStamp();const c=i.ct={...i.ct};c[k]=Math.max(0,(c[k]||0)+n);if(!c[k])delete c[k];if(!Object.keys(c).length)delete i.ct}}
// put counters: with replacement effects and triggers. Returns how many it ended up being
function put(i,k,n,why,by){if(!i||!n||n<0)return 0;k=kq(i,k);if(k==='m1'&&noMinus(i)){log(i.c,`${card(i).n} can’t have −1/−1 counters.`,'q');return 0}n=ctMore(i,k,n,why,by);const was=i.lo||0,before=k==='qc'?i.qc||0:0;rawC(i,k,n);if(k==='qc'&&i.c!=null&&byId(i.id)===i)queue(G.players[i.c],i,fl(i,'cth').filter(f=>before<+f.flt&&i.qc>=+f.flt),{subj:info(i)});if(k==='p1')ctEv(i,n);if(k==='lo')chapters(i,was);return n}
function take(i,k,n){if(i)rawC(i,k,-n)}
function ctEv(i,n){if(!byId(i.id))return;if((G.ced||0)>60)throw new Error('Counter event nesting exceeded');G.ced=(G.ced||0)+1;const first=i.pt!==G.turns;i.pt=G.turns;const P=G.players[i.c];let u=null;for(const s of withEm(P)){if(!s.gx&&!card(s).aP&&!grantedTriggers(s).length)continue;const L=[...fl(s,'pc'),...(s.id!==i.id?fl(s,'pco'):fl(s,'pcs'))].filter(f=>fit(i,f.flt,P));if(L.length&&onDuty(s))queue(P,s,L,{subj:u??=info(i),amt:n,first})}G.ced--}
// counters something enters with
// a planeswalker enters with that many loyalty counters, so the rules about counters change them
function entC(n,p,x,cast){if(n.loy>0&&cast?.cpl)n.loy=Math.max(0,n.loy-2*cast.cpl);/* N:cpt, compleated */if(n.loy>0)n.loy=ctMore(n,'loy',n.loy,'',n.c);const c=enteringView(n);let b=0;for(const f of c.fx)if(f.tr==='N'&&f.op==='e'&&(!f.cnd||cond(f.cnd,p,n,{x,from:cast?.from??null,fz:cast?.from,kick:cast?.kick,km:cast?.km,surge:cast?.surge,esc:cast?.esc}))){const k=f.a[1]||'p1',v=num(f.a[0],p,{x,id:n.id,chp:n.chp,spent:n.spent??cast?.spent??{colors:{}},kick:cast?.kick,km:cast?.km,rmv:cast?.rmv,surge:cast?.surge,esc:cast?.esc,from:cast?.from??null,fz:cast?.from,ms:cast?.ms??0})??(p.ai?2:0);if(k==='p1')b+=v;else if(v>0)rawC(n,k,ctMore(n,k,v,'',n.c))}
  // N:xe,FILTER,N,KIND,c,TYPES: others enter with N more counters, +1/+1 without KIND (request 288); also from effects that last for a while
  for(const s of withEm(p))if(s.id!==n.id)for(const f of card(s).fx)if(f.tr==='N'&&f.op==='xe'&&fit(n,f.a[0],p)&&!(f.a[3]==='c'&&!cast)&&(!f.cnd||cond(f.cnd,p,s))){
    const v=num(f.a[1],p,{id:s.id,nid:n.id})||0,k=f.a[2]||'p1';
    if(f.a[4])addTypes(n,f.a[4].split(' ')); // "and as a Mutant in addition to its other types"
    if(k==='p1')b+=v;else if(v>0)rawC(n,k,ctMore(n,k,v,'',n.c));
  }
  for(const f of c.fx)if(f.tr==='N'&&f.op==='ek'&&(!f.cnd||cond(f.cnd,p,n,{x,from:cast?.from??null,fz:cast?.from,kick:cast?.kick,km:cast?.km,surge:cast?.surge,esc:cast?.esc})))n.kx=(n.kx||'')+f.a[0];
  if(cast?.rider){b+=cast.rider.n;if(cast.rider.k)n.kw=(n.kw||'')+cast.rider.k}
  if(b>0){b=ctMore(n,'p1',b,'',n.c);n.p1=(n.p1||0)+b;n.pe=b}n.ent=G.turns}
// "double the number of each kind of counter on": as many again of every kind (CR 701.10e)
function doubleCounters(p,i,sn){
  const kinds=[...['p1','m1','loy','lo','qc'].filter(k=>cnt(i,k)>0),...Object.keys(i.ct||{})];
  for(const k of kinds)put(i,k,cnt(i,k));
  if(kinds.length)log(p.i,`${sn}: the counters on ${card(i).n} are doubled.`);
}
const marks=p=>p.pm||(p.pm={});
/* `by`: the seat that puts them there. N:cm,,x2,*,P also multiplies the counters its controller puts on players, chf halves an opponent's (request 240) */
function putP(q,k,n,by=q.i){if(q.dead||n<=0)return;if(k==='poison'&&stat(q,'npo').length){log(q.i,`${vai(q)?q.name:'You'} can’t get poison counters.`,'q');return}n=playerCtr(G.players[by]||q,q,n,k);if(n<=0)return;const m=marks(q);m[k]=(m[k]||0)+n;log(q.i,`${vai(q)?q.name+' gets':'You get'} ${n}× ${({poison:'poison',energy:'energy',experience:'experience'})[k]||k}${k==='poison'?` (${m[k]} of 10)`:` (now ${m[k]})`}.`,k==='poison'&&!q.i?'bad':'q');if(k==='energy')evp('enG',q,{amt:n,xc:q.i});}
const unt=i=>{if(!i.tap)return;if(cnt(i,'stun')){take(i,'stun',1);log(i.c,`${card(i).n}: removes a stun counter instead of untapping.`,'q')}else{i.tap=0;const L=fl(i,'bu');if(L.length&&G.active>=0)queue(G.players[i.c],i,L)}};
// any counters as a cost: whatever hurts least goes first
const anyPick=(p,o,self)=>p.bf.filter(i=>allC(i)-(i.loy||0)-(i.lo||0)>0&&(!o||i.id!==self&&(o===2||card(i).cr))).sort((a,b)=>(cnt(b,'m1')+cnt(b,'stun')-cnt(a,'m1')-cnt(a,'stun'))||(b.qc||0)-(a.qc||0)||val(a)-val(b));
const anyKind=i=>cnt(i,'m1')?'m1':cnt(i,'stun')?'stun':i.qc?'qc':Object.keys(i.ct||{})[0]||(i.p1>0?'p1':null);
const info=i=>({...(i.p1||i.ct||i.qc||i.loy>0||i.lo||i.age||i.sl>0?{cl:counterKinds(i).map(([k,n])=>[k,n])}:{}),p1c:cnt(i,'p1'),cc:allC(i),...(ownCtr(i)&&{oc:ownCtr(i)}),id:i.id,...(i.objectId!=null&&{objectId:i.objectId}),c:i.c,o:i.o??i.c,n:card(i).n,p:pow(i),q:tou(i),...((isTok(i)||i.cu||i.k0)&&{lk:copyValues(i)}),mv:card(i).cmc,...(card(i).col&&{col:card(i).col}),ang:card(i).t.includes('Angel'),t:card(i).t});
const numAI=(s,p,it)=>num(s,p,it)??2;

