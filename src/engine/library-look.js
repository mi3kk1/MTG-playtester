// Looking at the top cards of a library (request 197). Only the player who looks sees the names: the options of the
// prompt go to that seat, everyone else gets the public title.

/* ltk,WHO,N,HOW: look at the top N cards of WHO's library. HOW, several in a row with + :
   see        nothing more
   gK xK bK   exactly K of them go to the graveyard, into exile, to the bottom; g* x* b* any number of them; g? x? b? one or none
   o          put the cards that are left back on top in any order (always done when a choice was made and two are left)
   kg kb      at most one stays on top, the others go to the graveyard (kg) or to the bottom in a random order (kb)
   s          then you may have that player shuffle */
function lookTop(f,p,src,X,it,N,sn){
  const [who='Y',count='1',how='see']=f.a,want=N(count);
  if(!(want>0))return;
  for(const q of whoP(who,p,f,it)){
    if(!q||q.dead)continue;
    let left=q.lib.slice(0,want);
    if(!left.length)continue;
    const own=q===p,seen=vai(p)?p.name+' looks':'You look',of=own?(vai(p)?'their':'your')+' library':q.i===HU?'your library':`the library of ${q.name}`;
    log(p.i,`${sn}: ${seen} at the top ${left.length===1?'card':left.length+' cards'} of ${of}.`,'q');
    // the computer: good cards of its own on top, good cards of others away
    const worth=i=>own?hv(p,i):-hv(q,i),keep=own?i=>hv(p,i)>1.5:i=>hv(q,i)<=1.5;
    const ask=(step,title,L,none,fallback)=>rulePick(p,['lookTop',src?.id,it?.g,q.i,f.ax??0,step],`${sn}: ${title}`,[...L.map(i=>card(i).n),...(none?[none]:[])],fallback,null,[...L.map(cardChoice),...(none?[null]:[])],`${sn}: choose a card`);
    if(how.startsWith('see'))rulePick(p,['lookTop',src?.id,it?.g,q.i,f.ax??0,'see'],`${sn}: the top of the library`,['Continue'],0,{seat:q.i,names:left.map(i=>card(i).n)});
    let chose=0;
    for(const step of how.split('+')){
      const where1={g:'graveyard',x:'exile',b:'bottom of the library'}[step[0]];
      if(where1){
        const most=step[1]==='*'?left.length:step[1]==='?'?1:Math.min(+step[1],left.length),free=/[*?]/.test(step[1]),got=[];
        chose=1;
        while(got.length<most){
          const L=left.filter(i=>!got.includes(i)),worst=L.reduce((b,i,k)=>worth(i)<worth(L[b])?k:b,0);
          const k=ask(step+got.length,`which card goes to the ${where1}?`,L,free?'None':'',free&&keep(L[worst])?L.length:worst);
          if(k>=L.length)break;
          got.push(L[k]);
        }
        left=left.filter(i=>!got.includes(i));
        if(step[0]==='b')q.lib=[...q.lib.filter(i=>!got.includes(i)),...got];
        else for(const i of got){
          const n=card(i).n;move(i,step[0]==='g'?'gy':'ex',{force:1});
          log(p.i,`${sn}: ${n} goes ${step[0]==='g'?'to the graveyard':'into exile'}.`,q.i===HU&&!own?'bad':'q');
        }
        if(step[0]==='b'&&got.length)log(p.i,`${sn}: ${got.length} card${got.length===1?' goes':'s go'} to the bottom.`,'q');
      }
      if(step[0]==='k'){
        const best=left.reduce((b,i,k)=>worth(i)>worth(left[b])?k:b,0),k=ask(step,'which card stays on top?',left,'None',keep(left[best])?best:left.length);
        const rest=left.filter((_,j)=>j!==k);left=left.filter((_,j)=>j===k);
        if(step==='kg')for(const i of rest)move(i,'gy',{force:1});
        else q.lib=[...left,...q.lib.filter(i=>!left.includes(i)&&!rest.includes(i)),...shuffle(rest)];
        log(p.i,`${sn}: ${rest.length} card${rest.length===1?' goes':'s go'} to the ${step==='kg'?'graveyard':'bottom'}.`,'q');
      }
      if(step==='o')chose=1;
      if(step==='s'){
        order();
        const bad=own?left.every(i=>!keep(i)):left.every(i=>!keep(i))&&left.length>1;
        if(rulePick(p,['lookShuffle',src?.id,it?.g,q.i],`${sn}: shuffle ${own?'your library':'the library of '+q.name}?`,['Shuffle','Keep the order'],bad?0:1)===0){
          q.lib=shuffle([...q.lib]);log(q.i,`${vai(q)?q.name+' shuffles':'You shuffle'}.`,'q');
        }
        chose=0;
      }
    }
    order();
    function order(){
      if(!chose||left.length<2)return;
      const top=[],rest=[...left];
      while(rest.length>1){
        const best=rest.reduce((b,i,k)=>worth(i)>worth(rest[b])?k:b,0);
        top.push(...rest.splice(ask('o'+top.length,`which card is ${top.length?'next':'on top'}?`,rest,'',best),1));
      }
      top.push(...rest);
      q.lib=[...top,...q.lib.filter(i=>!top.includes(i))];chose=0;
    }
  }
}
/* lt1,FILTER,DO,ELSE: look at the top card of your library. If it fits FILTER you may DO: h reveal it and put it into your
   hand, b onto the battlefield, t the same tapped, c cast it without paying, r reveal it and transform the source.
   ELSE, when you don't: h it goes to your hand, g you may put it into your graveyard, b you may put it on the bottom. */
function lookOne(f,p,src,X,it,N,sn){
  const [flt0='',act='h',other='']=f.a,flt=dynF(flt0,p,it),i=p.lib[0];
  if(!i)return;
  const c=card(i),fits=!flt||fit(i,flt,p),self=byId(src.id);
  const good=act==='r'?!self?.f:act==='c'?!c.land&&!K(c,'C','S').length&&pure(()=>spellScore(p,i))>0:true;
  const can=fits&&(act!=='c'||!c.land)&&((act!=='b'&&act!=='t')||c.perm);
  log(p.i,`${sn}: ${vai(p)?p.name+' looks':'You look'} at the top card of ${vai(p)?'their':'your'} library.`,'q');
  const opts=[],codes=[];
  if(can){opts.push({h:'Reveal it, into your hand',b:'Onto the battlefield',t:'Onto the battlefield tapped',c:'Cast it without paying',r:'Reveal it and transform'}[act]);codes.push(act)}
  if(other==='h'){opts.push('Into your hand');codes.push('H')}
  if(other==='g'){opts.push('Into your graveyard');codes.push('g')}
  if(other==='b'){opts.push('On the bottom');codes.push('B')}
  if(other!=='h'){opts.push('Leave it on top');codes.push('')}
  const away=hv(p,i)<=1.5,fallback=can&&good?0:other==='h'?codes.indexOf('H'):away&&(other==='g'||other==='b')?codes.indexOf(other==='g'?'g':'B'):codes.length-1;
  // one option is still shown to a person: they get to see the card
  const k=opts.length===1?(rulePick(p,['lookOne',src?.id,it?.g],`${sn}: the top card of your library`,['Continue'],0,{seat:p.i,names:[c.n]}),0)
    :rulePick(p,['lookOne',src?.id,it?.g],`${sn}: ${c.n}`,opts,fallback,null,opts.map(()=>cardChoice(i)),`${sn}: look at the top card`);
  const to=codes[k];
  if(to==='h'||to==='H'){move(i,'hand');log(p.i,`${sn}: ${to==='h'?c.n:'the card'} goes to ${vai(p)?'the hand of '+p.name:'your hand'}.`,'q')}
  if(to==='g'){move(i,'gy',{force:1});log(p.i,`${sn}: ${c.n} goes to the graveyard.`,'q')}
  if(to==='B'){p.lib=[...p.lib.filter(x=>x!==i),i];log(p.i,`${sn}: the card goes to the bottom.`,'q')}
  if(to==='c')freeCast(p,i);
  if(to==='b'||to==='t'){const r=move(i,'bf',{c:p.i,tap:to==='t'?1:0});log(p.i,`${sn}: ${c.n} enters the battlefield.`,'q');if(r)etb(r)}
  if(to==='r'){log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${c.n}.`,'q');apply({tr:f.tr,op:'tf',a:[]},p,src,undefined,it)}
}
