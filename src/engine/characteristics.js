const lands=p=>p.bf.filter(i=>card(i).land).length;
// Effects "until your next turn" (request 271): the last argument yn of an effect. LASTING is the seat whose next turn ends them
// while such an effect resolves; i.ynt holds them on the permanent: {c:seat,p,q,k:keywords,l:lost keywords,stamp}.
let LASTING=null;
function boost(i,p,q,keys){
  if(LASTING!=null){if(p||q)(i.ynt??=[]).push({c:LASTING,p,q})}
  else{i.mp=(i.mp||0)+p;i.mq=(i.mq||0)+q}
  grantUntilCleanup(i,keys);
}
function endLasting(p){
  for(const i of[...all(),...phasedOut()]){
    if(i.copyUntil?.c===p.i||i.copyUntil?.c!=null&&G.players[i.copyUntil.c].dead){const n=card(i).n;restoreCopy(i);refreshLayers();log(i.c,`${n} is ${card(i).n} again.`,'q')}
    if(i.ynt){
      i.ynt=i.ynt.filter(e=>e.c!==p.i&&!G.players[e.c].dead);
      if(!i.ynt.length)delete i.ynt;
    }
    if(i.lok?.some(e=>e.yn!=null)){
      i.lok=i.lok.filter(e=>e.yn==null||e.yn!==p.i&&!G.players[e.yn].dead);
      if(!i.lok.length)delete i.lok;
    }
    if(i.anu&&(i.anu.c===p.i||G.players[i.anu.c].dead)){
      delete i.an;delete i.anStamp;
      if(i.anu.spec){i.anp=i.an=i.anu.spec;i.anpStamp=i.anStamp=i.anu.stamp}
      else{delete i.anp;delete i.anpStamp}
      delete i.anu;
    }
  }
}
const lastingEnd=()=>LASTING==null?'until end of turn':'until '+(vai(G.players[LASTING])?G.players[LASTING].name+'’s':'your')+' next turn';
const star=(v,i)=>{if(/^-?\d+$/.test(v))return +v;const f=i.gx&&i.gx.map(pfx).findLast(f=>f.tr==='N'&&f.op==='p')||card(i).fx.find(f=>f.tr==='N'&&f.op==='p');if(/^\*\+\d+$/.test(v))v=v.slice(2)+'+*';if(f)return (num(f.a[0],G.players[i.c],i)||0)+(parseInt(v)||0);return (i.star??Math.max(1,card(i).cmc))+(parseInt(v)||0)};
// "for as long as ~ remains tapped": a tie names its source and the source's tap session (wtn)
const wtOn=e=>{const x=e&&byId(e.s);return!!x&&!!x.tap&&x.wtn===e.n},wtB=(i,k)=>{let s=0;for(const e of i.wtp)if(wtOn(e))s+=k?e.q:e.p;return s};
// CR 613.4. Keep layer order independent of battlefield array order and card IDs.
function nextLayerStamp(){return G.layerSeq=(G.layerSeq||0)+1}
function animatePermanent(i,spec){
  i.an=spec;
  i.anStamp=nextLayerStamp();
  if(LASTING!=null){
    i.anu={c:LASTING,...(i.anu?{spec:i.anu.spec,stamp:i.anu.stamp}:{spec:i.anp,stamp:i.anpStamp})};
    i.anp=i.an;i.anpStamp=i.anStamp;
  }
}
// Set by hand ("Set" in a card's menu): the creature has this power and toughness now. Kept as a base value in layer 7b, so
// counters and bonuses that come or go later still count, and a later effect that sets the base replaces it.
function setStats(i,p,q){
  if(i.swp===G.turns)[p,q]=[q,p];
  i.setPT={stamp:nextLayerStamp(),p:0,q:0};
  const dp=powR(i),dq=touR(i);
  i.setPT.p=p-dp;i.setPT.q=q-dq;
}
function setBasePT(i,p,q){if(LASTING!=null){(i.ynt??=[]).push({c:LASTING,stamp:nextLayerStamp(),bp:p,bq:q});return}i.bt={t:G.turns,stamp:nextLayerStamp(),p,q}}
// "loses all abilities and becomes a green Elk creature with base power and toughness 3/3": SPEC TYPE/P/Q/COLORS, for good or until end of turn.
// Without TYPE and COLORS it stays what it is, without P it keeps its size ("loses all abilities until end of turn")
// With LASTING until that player's next turn: the look (lok) and an entry of ynt carry its seat (request 510).
function reshape(i,spec,forGood){
  const [type,P,Q,col='']=spec.split('/'),stamp=nextLayerStamp();
  if(!forGood&&LASTING!=null){
    const sized=P&&(type||card(i).cr); // "If it's a creature, it also has base power and toughness 2/2"
    (i.lok??=[]).push({yn:LASTING,s:type||col?'b'+type+'/'+col:'n'});
    (i.ynt??=[]).push({c:LASTING,stamp,none:1,...(sized&&{bp:+P,bq:+Q})});
    if(i.gxp)i.gx=[...i.gxp];else delete i.gx;
    return;
  }
  if(type||col||forGood)(i.lok??=[]).push({...(!forGood&&{t:G.turns}),s:type||col?'b'+type+'/'+col:'n'});
  if(forGood){if(P)i.setPT={stamp,p:+P,q:+Q};i.noAb=stamp;delete i.gx;delete i.gxp}
  else{if(P)i.bt={t:G.turns,stamp,p:+P,q:+Q};i.nul=G.turns;i.nulStamp=stamp}
}
function layer7(i,toughness){
  const c=card(i);
  if(!c.cr)return 0;
  const a=anthems(i),temp=i.bt?.t===G.turns?i.bt:null;
  // 7b replaces 7a, so skip evaluating a superseded characteristic.
  let setter=temp&&(!a.b||(temp.stamp||0)>=a.b.stamp)?temp:a.b;
  if(G.layers&&byId(i.id)===i){
    const stamp=opalStamp(i,c),hum=G.layers.hum;
    if(c.limb&&(!setter||G.layers.limb>=setter.stamp))setter={stamp:G.layers.limb,p:1,q:1};
    if(stamp>=0&&stamp>=hum&&(!setter||stamp>=setter.stamp))setter={stamp,p:c.cmc,q:c.cmc};
    if(hum>=0&&hum>stamp&&(!setter||hum>=setter.stamp))setter={stamp:hum,p:1,q:1};
  }
  if(i.auraPT&&(!setter||i.auraPT.stamp>=setter.stamp))setter=i.auraPT;
  if(i.wearPT&&(!setter||i.wearPT.stamp>=setter.stamp))setter=i.wearPT;
  if(i.setPT&&(!setter||i.setPT.stamp>=setter.stamp))setter=i.setPT;
  if(i.ynt)for(const e of i.ynt)if(e.bp!=null&&(!setter||e.stamp>=(setter.stamp||0)))setter={stamp:e.stamp,p:e.bp,q:e.bq};
  if(i.an&&i.anStamp&&(!setter||i.anStamp>setter.stamp)){
    const [p,q]=i.an.split('~');
    setter={p:star(p,i),q:star(q,i)};
  }
  const base=toughness?setter?.q??i.bq??star(c.q,i):setter?.p??i.bp??star(c.p,i);
  // 7c includes counters and duration-bound modifiers.
  return base+(i.p1||0)+(toughness?(i.mq||0)+a.q:(i.mp||0)+a.p)+(i.wtp?wtB(i,toughness):0)+(i.ynt?i.ynt.reduce((n,e)=>n+((toughness?e.q:e.p)||0),0):0);
}
const powR=i=>layer7(i,false),touR=i=>layer7(i,true);
// Keep negative power. Only damage assignment floors it at zero.
const pow=i=>layer7(i,i.swp===G.turns);
const combatPower=i=>Math.max(0,hitsWithToughness(i)?tou(i):pow(i));
const tou=i=>layer7(i,i.swp!==G.turns);
const KWN={d:'defender',F:'flying',R:'reach',T:'trample',D:'deathtouch',L:'lifelink',1:'first strike',2:'double strike',I:'indestructible',X:'hexproof',9:'shroud',M:'menace',V:'vigilance',H:'haste'};
// CR 613.6-8. An ability granted after a loss survives it. A prohibition still wins.
function survivesLoss(i,k,stamp=0){
  if(G.layers&&stamp<=G.layers.hum&&byId(i.id)===i&&card(i).cr)return false;
  if(i.nul===G.turns&&k!=='j'&&stamp<=(i.nulStamp||0))return false;
  if(i.noAb!=null&&k!=='j'&&stamp<=i.noAb)return false; // for good (request 267)
  if((i.vr==='z'||i.vr==='m')&&stamp<(i.auraStamp||0))return false;
  if(i.alk?.[k]!=null&&stamp<=i.alk[k])return false;
  if(i.ynt?.some(e=>(e.none?k!=='j':e.l?.includes(k))&&stamp<=e.stamp))return false;
  return !(i.lkw?.t===G.turns&&i.lkw.k.includes(k)&&stamp<=(i.lkw.at?.[k]||0));
}
function grantUntilCleanup(i,keys){
  if(!keys)return;
  if(LASTING!=null){(i.ynt??=[]).push({c:LASTING,k:keys,stamp:nextLayerStamp()});return}
  i.kw=(i.kw||'')+keys;
  const stamp=nextLayerStamp();
  for(const k of keys)(i.kwStamp??={})[k]=stamp;
}
function loseKeywords(i,keys){
  if(LASTING!=null){(i.ynt??=[]).push({c:LASTING,l:keys,stamp:nextLayerStamp()});return}
  if(i.lkw?.t!==G.turns)i.lkw={t:G.turns,k:'',at:{}};
  const stamp=nextLayerStamp();
  i.lkw.k+=keys;
  for(const k of keys)(i.lkw.at??={})[k]=stamp;
}
function grantStatic(r,i,s,keys){
  if(!keys)return;
  if(keys.startsWith('xw:'))keys=linkedKeys(s,keys.slice(3));
  for(const k of keys)if(survivesLoss(i,k,s.layerStamp))r.k+=k;
}
function has(i,k,partial){
  if(G.los?.[k]?.some(o=>o!==i.c)||k==='X'&&G.nohx!=null&&i.c!==G.nohx||k==='9'&&G.nosh!=null&&i.c!==G.nosh)return false;
  if((i.kw||'').includes(k)&&survivesLoss(i,k,i.kwStamp?.[k]))return true;
  if(i.ct?.[k]>0&&survivesLoss(i,k,i.counterStamp?.[k]))return true;
  if(i.wtp?.some(e=>e.k?.includes(k)&&wtOn(e)&&survivesLoss(i,k,e.stamp)))return true;
  if(i.an&&i.an.split('~')[2]?.includes(k)&&survivesLoss(i,k,i.anStamp))return true;
  if(i.ynt?.some(e=>e.k?.includes(k)&&survivesLoss(i,k,e.stamp)))return true;
  if(card(i).kw.includes(k)&&survivesLoss(i,k,i.vr==='z'?i.auraStamp:0))return true;
  return (i.kx||'').includes(k)&&survivesLoss(i,k)||(partial||anthems(i)).k.includes(k);
}
