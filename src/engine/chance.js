// Coin flips, clashes and dice. The outcome is kept for the rest of the ability: X.won is 1 or 0, X.fw and X.fl count the
// flips that were won and lost. Later effects of the same ability read it with the conditions won, lost (?>won:…) and
// fwn!N, or with the counts fwn and fln.

/* One flip. call: somebody calls it, so it can be won or lost; without a call only heads (true) and tails count.
   Krark's Thumb (N:thumb): two coins for one, one of them is ignored. Edgar (N:flh): the first coins of a turn are won. */
function flipCoin(p,src,it,sn,n,sure){
  if(sure)return true;
  const thumbs=Math.min(4,stat(p,'thumb').length),coins=Array.from({length:2**thumbs},()=>rnd()>=.5);
  if(coins.every(x=>x===coins[0]))return coins[0];
  return rulePick(p,['coin',src?.id,it?.g,n],`${sn}: which coin counts?`,['Won (heads)','Lost (tails)'],0)===0;
}
/* coin,N,MODE: flip N coins (default 1; u: until you lose a flip). MODE h: nobody calls it. */
function flipCoins(f,p,src,X,it,N,sn){
  const [count='',mode='']=f.a,until=count==='u',n=until?99:Math.max(0,Math.min(99,count===''?1:N(count)??0));
  const sure=p.flT!==G.turns&&stat(p,'flh').length>0;
  let won=0,lost=0;
  for(let k=0;k<n;k++){
    if(flipCoin(p,src,it,sn,k,sure&&(!until||k===0)))won++;
    else{lost++;if(until)break}
  }
  if(!won&&!lost)return;
  p.flT=G.turns;
  // several coins without a call: all heads or all tails, anything else is neither
  Object.assign(X,{fw:won,fl:lost,won:lost?mode==='h'&&won?null:0:1});
  const who=vai(p)?`${p.name} flips`:'You flip',words=mode==='h'?['heads','tails']:['won','lost'];
  log(p.i,`${sn}: ${who} ${won+lost===1?`a coin: ${words[won?0:1]}`:`${won+lost} coins: ${won} ${words[0]}, ${lost} ${words[1]}`}.`,'q');
  if(mode==='h')return;
  for(const [tr,k] of [['fw',won],['fl',lost]])for(let j=0;j<k;j++){
    evp(tr,p,{xc:p.i});
    for(const q of alive())evp(tr+'A',q,{xc:p.i});
  }
}
// The conditions flip and clash stand for "flip a coin (clash with an opponent). If you win, …" on an effect with a target:
// the target is chosen first, the coin falls when that effect resolves. After that they read like won.
const FLIP1=/(?:^>?|&)(?:flip|clash)(?:&|$)/;
function flipBefore(f,p,src,it){
  const X=cxo(it);
  if(X.won!==undefined)return;
  const sn=src?card(src).n:'Coin flip',g={...f,cnd:null,a:/clash/.test(f.cnd)?['O']:[]};
  const t=f.tg!=null?byId(f.tg):null;if(t)X.tg=info(t); // "if you lose, it …" means the target, too
  if(/clash/.test(f.cnd))clash(g,p,src,X,it,sn);else flipCoins(g,p,src,X,it,x=>+x,sn);
}
/* cla[,O]: clash with the defending player, or with an opponent you choose. Both reveal the top card of their library and put
   it back on top or on the bottom; the higher mana value wins. Triggers: clh (you clashed), cw (you won). */
function clash(f,p,src,X,it,sn){
  let d=f.a[0]==='O'?null:G.players[it.def??-1];
  if(!d||d.dead){
    const F=foes(p);if(!F.length)return;
    const best=F.reduce((b,q,k)=>q.lib.length&&!F[b].lib.length?k:b,0);
    d=F[rulePick(p,['clashWith',src?.id,it?.g],`${sn}: clash with whom?`,F.map(q=>q.name),best)];
  }
  const seats=[p,d].map(q=>({q,i:q.lib[0]})),mv=s=>s.i?card(s.i).cmc:-1,[a,b]=seats.map(mv);
  const show=s=>`${vai(s.q)?s.q.name:'you'}: ${s.i?`${card(s.i).n} (${card(s.i).cmc})`:'no card'}`;
  log(p.i,`${sn}: clash, ${seats.map(show).join(', ')}. ${a===b?'Nobody wins':(()=>{const w=a>b?p:d;return vai(w)?w.name+' wins':'You win'})()}.`,'q');
  for(const {q,i} of seats){
    if(!i)continue;
    const c=card(i),down=c.land?lands(q)>5:c.cmc>lands(q)+3;
    if(rulePick(q,['clashPut',src?.id,it?.g,i.id],`${sn}: where does ${c.n} go?`,['Top of the library','Bottom of the library'],down?1:0,null,[cardChoice(i),cardChoice(i)])===1)
      q.lib=[...q.lib.filter(x=>x!==i),i];
  }
  X.won=a>b?1:0;X.tp??=d.i;X.clw=d.i;
  for(const [q,w,o] of [[p,a>b,d],[d,b>a,p]]){
    evp('clh',q,{clw:w?1:0,xc:o.i});
    if(w)evp('cw',q,{clw:1,xc:o.i});
  }
}

/* die,FACES,N,MODE,ADD: roll N dice (default 1). MODE: empty = the total, h/l = keep the highest/lowest, c = you choose one of two.
   ADD: an amount that is added ("roll a d20 and add …"), -AMOUNT subtracts. X.roll is the result; X.roll2 the other die of a choice,
   X.rollDiff the difference between two. Later effects of the ability read them as amounts and with roll!A!B.
   N:rlx: "roll that many dice plus one and ignore the lowest roll". Triggers: rl (you rolled one or more dice), rle (each die). */
function rollDice(f,p,src,X,it,N,sn){
  const faces=+f.a[0]||6,mode=f.a[2]||'',n=Math.max(0,Math.min(99,f.a[1]?N(f.a[1])??0:1));
  if(!n)return void(X.roll=0);
  const spare=stat(p,'rlx').length,all=Array.from({length:n+spare},()=>1+Math.floor(rnd()*faces));
  const kept=[...all];
  for(let k=0;k<spare;k++)kept.splice(kept.indexOf(Math.min(...kept)),1);
  const total=kept.reduce((a,b)=>a+b,0),hi=Math.max(...kept),lo=Math.min(...kept);
  let v=mode==='h'?hi:mode==='l'?lo:total;
  if(mode==='c'){
    v=hi;
    if(hi!==lo&&rulePick(p,['die',src?.id,it?.g],`${sn}: which result do you choose?`,[`${hi} (the other is ${lo})`,`${lo} (the other is ${hi})`],0)===1)v=lo;
    X.roll2=v===hi?lo:hi;
  }
  X.rollDiff=hi-lo;X.rolls=kept;
  const add=f.a[3]||'',by=add?num(add.replace(/^-/,''),p,it)||0:0;
  X.roll=v+(add[0]==='-'?-by:by);
  log(p.i,`${sn}: ${vai(p)?p.name+' rolls':'You roll'} ${n===1?`${[8,11,18].includes(v)?'an':'a'} ${v} on a d${faces}`:`${kept.join(' and ')} on ${n} d${faces}`}${spare?` (${all.join(', ')})`:''}${by?`, with the bonus ${X.roll}`:''}.`,'q');
  evp('rl',p,{xc:p.i,amt:hi,roll:v});
  for(const x of kept)evp('rle',p,{xc:p.i,amt:x,roll:x});
}
