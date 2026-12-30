// ---- "If ~ would enter, sacrifice … instead" and exchanges with the library ----
// N:ife,HOW,FILTER,N: what is given up instead of simply entering (CR 614). HOW: s sacrifice (whenever possible), d discard
// (optional). Without it the card goes to its owner's graveyard and never was on the battlefield.
const entryRule=i=>isTok(i)||i.vr==='fd'?null:card(i).fx.find(f=>f.op==='ife'&&f.tr==='N');
const entryPool=(p,i,f)=>(f.a[0]==='d'?p.hand:p.bf).filter(x=>x.id!==i.id&&fit(x,f.a[1],p));
const entryShort=(p,i)=>{const f=entryRule(i);return!!f&&entryPool(p,i,f).length<+f.a[2]};
function payEntry(i,p){
  const f=entryRule(i);
  if(!f)return true;
  const n=+f.a[2],hand=f.a[0]==='d',name=card(i).n,picked=[];
  if(entryShort(p,i))return false;
  for(let k=0;k<n;k++){
    const L=entryPool(p,i,f).filter(x=>!picked.includes(x)).sort((x,y)=>hand?hv(p,x)-hv(p,y):(card(x).mana?1:0)-(card(y).mana?1:0)||val(x)-val(y));
    const at=rulePick(p,['entry',i.id,i.objectId??0,k],`${name}: ${hand?'discard':'sacrifice'} ${n>1?`(${k+1} of ${n})`:'so that it enters'}`,
      [...L.map(x=>card(x).n),...(hand?[`Put ${name} into the graveyard`]:[])],0,null,[...L.map(cardChoice),...(hand?[null]:[])]);
    if(at>=L.length)return false;
    picked.push(L[at]);
  }
  for(const x of picked){
    log(p.i,`${name}: ${card(x).n} is ${hand?'discarded':'sacrificed'}.`,'q');
    if(hand)move(x,'gy');else sacr(x);
  }
  return true;
}
// scr (Scroll Rack): any number of cards from your hand change places with as many from the top of your library
const rackJunk=p=>{
  const lands=p.bf.filter(i=>card(i).land).length;
  return p.hand.filter(h=>card(h).land?lands>5:hv(p,h)<2.2).slice(0,p.lib.length);
};
function rackSwap(f,p,src,it,sn){
  let C=[];
  if(p.ai)C=rackJunk(p).sort((x,y)=>hv(p,y)-hv(p,x));
  else for(;;){
    const L=p.hand.filter(h=>!C.includes(h));
    if(!L.length)break;
    const k=rulePick(p,['rack',src.id,it.g,C.length],`${sn}: exile a card from your hand? ${C.length?`${C.length} so far. `:''}The first one ends up on top.`,
      [...L.map(h=>card(h).n),'Done'],L.length,null,[...L.map(cardChoice),null]);
    if(k>=L.length)break;
    C.push(L[k]);
  }
  if(!C.length)return;
  const ids=C.map(h=>h.id);
  for(const h of C)move(h,'ex',{force:1});
  const back=ids.map(where).filter(w=>w?.z==='ex').map(w=>w.c);
  for(const top of p.lib.slice(0,ids.length))move(top,'hand',{force:1});
  for(const h of back.reverse())move(h,'top',{force:1});
  log(p.i,`${sn}: ${vai(p)?p.name+' exchanges':'you exchange'} ${ids.length} card${ids.length>1?'s':''} with the top of the library.`,p.i!==HU?'bad':'');
}
// syl (Sylvan Library): draw two more, then two cards drawn this turn cost 4 life each or go back on top
const drawnNow=(p,h)=>h.dwt===G.turns+':'+h.objectId;
function sylvan(f,p,src,it,sn){
  if(rulePick(p,['sylvan',src.id,it.g],`${sn}: draw two additional cards?`,['Draw two cards','No'],p.lib.length>4?0:1))return;
  draw(p,2);
  const picked=[];
  for(let k=0;k<2;k++){
    const L=p.hand.filter(h=>drawnNow(p,h)&&!picked.includes(h)).sort((x,y)=>hv(p,x)-hv(p,y));
    if(!L.length)break;
    picked.push(L[rulePick(p,['sylvanCard',src.id,it.g,k],`${sn}: choose a card drawn this turn (${k+1} of 2)`,L.map(h=>card(h).n),0,null,L.map(cardChoice))]);
  }
  picked.forEach((h,k)=>{
    const able=canPayLife(p,4),keep=p.life>24&&hv(p,h)>3;
    if(able&&rulePick(p,['sylvanPay',src.id,it.g,k],`${sn}: ${card(h).n}`,['Put it on top of the library','Pay 4 life'],keep?1:0)===1)hurt(p,4,sn);
    else move(h,'top',{force:1});
  });
}
// spellScore keeps instants for later; a copy that is free right now is only worth what it does
const copyWorth=(p,i)=>{
  if(K(card(i),'C','S').length)return -1;
  const E=card(i).fx.filter(f=>f.tr==='S'&&f.op!=='?'),mod=E.filter(f=>f.m),s=f=>fxScore(p,f,{x:0,self:i});
  return pure(()=>E.filter(f=>!f.m).reduce((a,f)=>a+s(f),0)+(mod.length?Math.max(...mod.map(s)):0));
};
// cci (Isochron Scepter): cast a copy of the card exiled with ~ without paying its mana cost
function castImprinted(f,p,src,it,sn){
  const me={id:src.id,objectId:src.objectId};
  for(const i of imprinted(me)){
    if(K(card(i),'C','S').length)continue;
    if(rulePick(p,['imprintCopy',src.id,it.g,i.id],`${sn}: cast a copy of ${card(i).n}?`,['Cast the copy','No'],copyWorth(p,i)>0?0:1)===0)castCopy(p,i.k);
  }
}
