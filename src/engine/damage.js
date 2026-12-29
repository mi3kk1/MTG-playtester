// damage doublers and prevention: P deals n damage with source s to player q (or their permanent t)
let SRC=null;
// the fetched land permanently becomes a 0/0 Fractal creature with one counter per land that entered this turn
function fractal(i){const p=G.players[i.c],n=p.bf.filter(x=>card(x).land&&x.ent===G.turns).length;animatePermanent(i,i.anp='0~0~~Fractal~UG');i.anpStamp=i.anStamp;put(i,'p1',n);log(p.i,`${card(i).n} becomes a Fractal creature with ${n} counter${n===1?'':'s'}.`,'q')}
function schad(P,s,q,t,n,cb,preview=false){
  if(n<=0)return 0;if(s&&G.pds?.t===G.turns&&G.pds.L.includes(s.id))return 0;if(s&&t&&t.id!=null&&(s.k||s.t!=null)&&protL(t).some(f=>costHit(card(s),f.a[0])))return 0;if(cb&&t&&t.ndm===G.turns)return 0;if(s?.nby&&s.nby.t===G.turns&&(cb||s.nby.a))return 0;if(s?.id!=null&&G.at){const S=byId(s.id);if(S&&atts(S).some(z=>card(z).fx.some(f=>f.op==='pdx'&&f.tr==='N'&&(f.a[0]!=='c'||cb))))return 0} // an Aura: "prevent all damage that would be dealt by enchanted creature"
const mods=[];
  for(const z of all()){if(!card(z).aD)continue;for(const f of card(z).fx)if(f.op==='sd'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z))){const a=f.a;
    if(a[1]==='Y'&&z.c!==P.i||a[1]==='a'&&(z.c!==P.i||s?.id===z.id)||a[2]==='O'&&q.i===z.c||a[2]==='Y'&&q.i!==z.c||a[3]==='n'&&cb||a[4]&&!(s&&fit(s,a[4],P))||a[5]&&!(t&&fit(t,a[5],q))||a[6]&&t?.id===z.id)continue;
    if(!['x','+','h'].includes(a[0][0]))return 0;
    mods.push(modifier(z,a[0]));
  }}
  const rank=e=>'x+h'.indexOf(e.op[0]);
  mods.sort((a,b)=>rank(a)-rank(b));
  const shield=t||q;
  if(!preview&&mods.length&&shield.pvn?.t===G.turns&&shield.pvn.n>0)
    mods.push({id:'shield',op:'prevent',name:'Prevent up to '+shield.pvn.n,target:shield});
  return replaceAmount(q,'Damage',n,mods,preview);
}
function dmgEv(P,s,q,n,cb){ // triggers "deals damage to a player"
  if(cb&&G.ini===q.i&&P.i!==q.i&&n>0)takeIni(P);
  const i=s&&byId(s.id);if(i)i.hy=q.i+'-'+G.turns;if(!s)return;const X={subj:info(s),xc:q.i,def:q.i,amt:n};if(i)queue(P,i,fl(i,'dpS'),X);
  for(const z of[...P.bf]){queue(P,z,fl(z,'dp').filter(f=>fit(s,f.flt,P)),X);const L=fl(z,'dp1').filter(f=>fit(s,f.flt,P));if(L.length){const k='d'+z.id+':'+q.i+':'+(cb?'c'+cb:G.an);if(!(G.once??={})[k]){G.once[k]=1;queue(P,z,L,X)}}}}
function dmgP(q,n,P,s,sn){
  n=pvUse(q,schad(P,s,q,null,n,0));if(n<=0||q.dead)return 0;if(q.palm&&P!==q){q.palm=0;log(q.i,`Deflecting Palm prevents ${n} damage and throws it back.`,'good');dmgP(P,n,q,{k:'Deflecting Palm',id:-1,c:q.i,o:q.i},'Deflecting Palm');return 0}
  const i=s&&byId(s.id);if(isSource(i||s)&&has(i||s,'n'))putP(q,'poison',n);else hurt(q,n,sn,1,false,P.i);if(i&&has(i,'L'))gain(P,n);if(n>=5)evp('d5',P);dmgEv(P,s,q,n,0);return n}
const shield=(t,n)=>n>1&&G.players[t.c].bf.some(s=>s.id!==t.id&&card(s).fx.some(f=>f.op==='pv'&&fit(t,f.a[0],G.players[t.c])))?1:n;
// "prevent the next N damage" shields on a player or a permanent, valid this turn
function pvUse(o,n){if(n>0&&o?.pvn&&o.pvn.t===G.turns&&o.pvn.n>0){const k=Math.min(n,o.pvn.n);o.pvn.n-=k;n-=k;log(o.lib?o.i:o.c,`${k} damage prevented.`,'q')}return n}
// "If damage would be dealt to ~, prevent that damage. Remove a +1/+1 counter from it" and kin (N:phd,MODE[,c]): 1 one counter off, n that many off, g that many +1/+1 on, m that many -1/-1 on; c only while it has a +1/+1 counter
function phdU(t,n){const f=card(t).fx.find(f=>f.op==='phd'&&f.tr==='N');if(!f||n<=0||f.a[1]==='c'&&!cnt(t,'p1'))return false;const m=f.a[0];if(m==='1')take(t,'p1',1);else if(m==='n')take(t,'p1',Math.min(n,cnt(t,'p1')));else if(m==='g')put(t,'p1',n);else if(m==='m')put(t,'m1',n);log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return true}
const pdTo=(t,cb)=>G.at&&atts(t).some(z=>card(z).fx.some(f=>f.op==='pdx'&&f.tr==='N'&&f.a[1]==='b'&&(f.a[0]!=='c'||cb))); // "… dealt to and dealt by enchanted creature"
// "prevent all damage that would be dealt to creatures / to you and creatures you control this turn" (pva)
const pvaHit=t=>t.pva===G.turns||(G.pva||[]).some(x=>x.t===G.turns&&(x.w==='c'||(x.w==='cy'||x.w==='ycy')&&x.p===t.c));
/* N:npd,c,FLT: only damage from sources that fit FLT; @bd = a creature this one blocks, @bg = a creature blocking this one */
const npdS=(f,t,s)=>!f.a[1]||!!s&&(f.a[1]==='@bd'?(G.cb?.bl?.[s.id]||[]).includes(t.id):f.a[1]==='@bg'?(G.cb?.bl?.[t.id]||[]).includes(s.id):fit(s,f.a[1],G.players[s.c]||G.players[0]));
// a card or token, not a last-known snapshot (info), whose t is a type line
function isSource(s){return !!s&&(s.k!=null||typeof s.t==='number')}
function hurtCr(t,n,late,s){if(pdTo(t,!!late))return;if(pvaHit(t)){log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return}if(phdU(t,n))return;if(card(t).fx.some(f=>f.op==='npd'&&f.tr==='N'&&(f.a[0]!=='c'||late)&&npdS(f,t,s))){log(t.c,`Damage to ${card(t).n} is prevented.`,'q');return}n=pvUse(t,n);if(n<=0)return;n=shield(t,n);if(cnt(t,'shield')){take(t,'shield',1);log(t.c,`The shield counter protects ${card(t).n}.`,'q');return}if(n>0)t.damageTurn=G.turns;if(isSource(s)&&has(s,'D'))t.deathHit=true;if(isSource(s)&&(has(s,'n')||has(s,'o')||card(s).fx.some(f=>f.tr==='N'&&f.op==='wither')))put(t,'m1',n);else t.dmg=(t.dmg||0)+n;if(s?.id!=null){if(t.dbt!==G.turns){t.dbt=G.turns;t.dby=[]}if(!t.dby.includes(s.id))t.dby.push(s.id)}if(t.dmg>tou(t)&&!(G.exd??=[]).includes(t.c))G.exd.push(t.c);if(late){late.push([t,n]);return}enrage(t,n)}
// umbra armor: the aura is destroyed instead and the damage is removed
function umbra(i){const a=atts(i).find(s=>card(s).aura&&card(s).fx.some(f=>f.op==='umb'&&f.tr==='N'));if(!a)return false;i.dmg=0;log(a.c,`${card(a).n} is destroyed instead of ${card(i).n} (umbra armor).`);move(a,'gy');return true}
function enrage(t,n){const p=G.players[t.c],u=info(t),it={subj:u,amt:n};if((G.ed||0)>60)throw new Error('Event nesting exceeded');G.ed=(G.ed||0)+1;queue(p,t,fl(t,'dd').filter(f=>f.flt==null),it);for(const s of atts(t))queue(G.players[s.c],s,fl(s,'xdd'),{...it,xc:p.i});for(const s of[...p.bf])if(where(s.id)?.z==='bf')queue(p,s,fl(s,'dd').filter(f=>f.flt!=null&&fit(t,f.flt,p)),it);G.ed--}
function strike(i,m,p,it,sn,n){
  const c=card(i),me=i.c===HU&&p.i!==HU;
  if(m==='d'&&has(i,'I')){if(sn)log(p.i,`${c.n} is indestructible.`);return}
  if(m[0]==='#'){const z=SRC&&byId(SRC.id),d=schad(p,SRC,G.players[i.c],i,n??numAI(m.slice(1),p,it),0);if(sn)log(p.i,`${sn}: ${d} damage to ${c.n}.`,me?'bad':'');if(d<=0)return 0;i.dmt=G.turns;if(c.loy!=null)i.loy-=d;else if(c.bat)take(i,'defense',d);else{hurtCr(i,d,undefined,z||SRC)}if(z&&has(z,'L'))gain(p,d);return d}
  if(m[0]==='~'){const[x,y]=m.slice(1).split('/').map(Number);i.mp=(i.mp||0)+x;i.mq=(i.mq||0)+y;if(sn)log(p.i,`${sn}: ${c.n} gets ${x<0?'−'+-x:'+'+x}/${y<0?'−'+-y:'+'+y}.`,me?'bad':'');return}
  if(m[0]==='-'){const d=n??numAI(m.slice(1),p,it);i.mp=(i.mp||0)-d;i.mq=(i.mq||0)-d;if(sn)log(p.i,`${sn}: ${c.n} gets −${d}/−${d}.`,me?'bad':'');return}
  if(m==='d'&&c.cr&&umbra(i))return;
  if(m==='d'&&(i.rg&&i.nrt!==G.turns&&!(SRC&&card(SRC)?.fx.some(f=>f.op==='nrg'&&f.tr==='N'))||cnt(i,'shield'))){const sh=cnt(i,'shield');if(sh)take(i,'shield',1);else{i.rg--;i.tap=1;i.dmg=0}log(i.c,`${c.n} survives (${sh?'shield counter':'regeneration'}).`);return}
  if(sn&&(G.net?i.c!==p.i:me))stOf(i.c).rem++;
  if(sn)log(p.i,`${sn} ${{d:'destroys',x:'exiles',h:'returns to hand:',s:'shuffles away:',t:'puts on top of the library:',q:'sacrifices'}[m]} ${c.n}.`,me?'bad':'');
  if(m==='q')sacr(i);else move(i,{d:'gy',x:'ex',h:'hand',s:'lib',t:'top'}[m]);
}
// Players a source dealt combat damage to this turn (filter hitBy).
function noteHit(s,q){
  if(G.hits?.t!==G.turns)G.hits={t:G.turns,L:[]};
  G.hits.L.push({id:s.id,o:s.objectId??0,q:q.i});
}
function wasHitBy(id,q){
  if(G.hits?.t!==G.turns)return false;
  const live=byId(id);
  return G.hits.L.some(h=>h.id===id&&h.q===q&&(!live||(live.objectId??0)===h.o));
}
function recordDiscard(X,i){
  (X.dc??=[]).push(info(i));
  X.discarded=(X.discarded||0)+1;
}
function effectSacrifice(i,group){
  const u=sacr(i);
  if(group!=null&&u){
    const X=cxo({g:group});
    X.sacrificed=(X.sacrificed||0)+1;
  }
}
// N:nsa: spells and abilities your opponents control can't cause you to sacrifice permanents (CR 101.2).
// SRC and CAUSE describe the effect that is being carried out. Costs you pay are not affected.
let CAUSE=null;
const sacrificeBanned=q=>CAUSE!=null&&CAUSE!==q.i&&stat(q,'nsa').length>0;
function edict(q,ts,n,sn,flt,g,xid,group){
  if(sacrificeBanned(q)){log(q.i,`${sn}: ${nm(q)} can’t be made to sacrifice.`,'q');return}
  let L=q.bf.filter(i=>matches(i,ts)&&!(g==='o'&&i.id===xid)&&(!flt||fit(i,flt,q)));if(g==='g'&&L.length){const m=Math.max(...L.map(i=>card(i).cmc));L=L.filter(i=>card(i).cmc===m);flt='mv'+m}
  if(g==='p'&&L.length){const m=Math.max(...L.map(pow));L=L.filter(i=>pow(i)===m);if(m>=0)flt=(flt?flt.split('/').map(x=>x+'.pw'+m).join('/'):'pw'+m)} // the greatest power among them
  if(!L.length)return;
  if(q.ai)for(const i of L.sort((a,b)=>val(a)-val(b)).slice(0,n)){log(q.i,`${q.name} sacrifices ${card(i).n}.`);effectSacrifice(i,group)}
  else G.prompts.push({t:'sac',h:q.i,n:Math.min(n,L.length),ts,flt,s:sn,sacGroup:group,no:g==='o'?xid:undefined});
}
