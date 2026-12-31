// Effects of abilities that trigger at the beginning of a step (requests 368 to 374).
// Modes of "choose one that hasn't been chosen": N:mxu forgets them at the end of the turn, N:mxu,e never does.
const modeKey=f=>f.op+':'+(f.a||[]).join();
const modesForever=i=>card(i).fx.some(f=>f.op==='mxu'&&f.a[0]==='e');
const modesUsed=i=>i?.mu&&(i.mu.t===G.turns||modesForever(i))?i.mu.L:[];
const muAdd=(i,f)=>{if(!i.mu||i.mu.t!==G.turns&&!modesForever(i))i.mu={t:G.turns,L:[]};i.mu.L.push(modeKey(f))};
// kin,EFFECTS[,FILTER]: look at the top card of your library; if it shares a creature type with this creature (or fits FILTER)
// you may reveal it, and then the effects happen (kinship, CR 702.- ability word). Whoever looks sees the card in any case.
function kinship(f,p,src,it,sn){
  const i=p.lib[0];
  if(!i)return;
  const L=eplFx(f.a[0]),I={...it,id:src.id,sid:src.id},fits=f.a[1]?fit(i,f.a[1],p):sharesType(card(i),[byId(src.id)||src]);
  log(p.i,`${sn}: ${vai(p)?p.name+' looks':'You look'} at the top card of ${vai(p)?'their':'your'} library.`,'q');
  if(!fits){rulePick(p,['kin',src.id,it.g],`${sn}: the top card of your library`,['Continue'],0,{seat:p.i,names:[card(i).n]});return}
  const good=L.reduce((s,e)=>s+eplWorth(p,e,I),0)>=0;
  if(rulePick(p,['kin',src.id,it.g],`${sn}: ${card(i).n}`,['Reveal it','Leave it unrevealed'],good?0:1,null,[cardChoice(i),cardChoice(i)],`${sn}: look at the top card`))return;
  log(p.i,`${sn}: ${vai(p)?p.name+' reveals':'You reveal'} ${card(i).n}.`);
  cxo(it).did=1;
  eplRun(L,p,src,I,sn,p);
}
// rop[,n]: this creature attacks an opponent chosen at random this combat if able (n: one it didn't attack in your last combat;
// if there is none, tap it). i.la is the player it attacked in that combat, set by declare.
function randomAttack(f,p,src,sn){
  const i=byId(src.id),last=i?.la;
  if(i)delete i.la;
  const L=foes(p).filter(q=>f.a[0]!=='n'||q.i!==last);
  if(!L.length){if(i&&f.a[0]==='n')tapAll([i]);return}
  const q=pick(L);
  log(p.i,`${sn}: ${q.name} is chosen at random.`);
  if(i)i.mst={t:G.turns,d:q.i};
}
// ctm,WHAT[,low]: the player with the most WHAT (life, hand or permanents of a filter) gains control of this permanent. A tie
// means that nobody has more than each other player; with low (the lowest) the controller of the ability picks one of the tied.
function controlByCount(f,p,src,it,sn){
  const [what,low]=f.a,v=q=>what==='life'?q.life:what==='hand'?q.hand.length:countOf(q,what);
  const i=byId(src.id);
  if(!i||src.objectId!=null&&i.objectId!==src.objectId)return;
  const A=alive(),m=Math[low?'min':'max'](...A.map(v)),T=A.filter(q=>v(q)===m);
  if(T.length>1&&!low)return;
  const q=T[rulePick(p,['ctm',src.id,it.g],`${sn}: who gains control of it?`,T.map(q=>q.name),Math.max(0,T.indexOf(p)))];
  if(q.i===i.c)return;
  cxo(it).tg=info(i);
  gainControl(i,q.i,'',src);
}
// lpw: destroy the creature with the least power; its controller chooses among tied ones
function weakest(p,src,it,sn){
  const L=all().filter(i=>card(i).cr),m=Math.min(...L.map(pow)),T=L.filter(i=>pow(i)===m);
  if(!T.length)return;
  const D=T.sort((x,y)=>(x.c===p.i)-(y.c===p.i)||(x.c===p.i?val(x)-val(y):val(y)-val(x)));
  const i=D[rulePick(p,['lpw',src.id,it.g],`${sn}: which creature is destroyed?`,D.map(x=>`${card(x).n} (${G.players[x.c].name})`),0,null,D.map(cardChoice))];
  strike(i,'d',p,it,sn);
}
// Payments an epl choice offers besides mana, life, a sacrifice and a discard:
//   mil,N           mill N cards (only with that many cards in the library)
//   ygy,N,FILTER,ZONE[,top]  cards from your graveyard: ex into exile, bot to the bottom of the library; top: the topmost one that fits
//   rct,KIND,N      remove N counters of a kind from this permanent
//   en,N            pay N energy
const gyPay=(q,e)=>{const L=q.gy.filter(i=>!e.a[1]||fit(i,e.a[1],q));return e.a[3]==='top'?L.slice(-1):L};
const DUTY={
  mil:{can:(q,e)=>q.lib.length>=+e.a[0],worth:(q,e)=>q.lib.length<=+e.a[0]+3?-20:-.1*e.a[0],text:e=>`mill ${e.a[0]==='1'?'a card':e.a[0]+' cards'}`,
    run:(q,e,src,it)=>apply0({tr:'S',op:'I',a:[e.a[0],'Y']},q,src,undefined,it)},
  ygy:{can:(q,e)=>gyPay(q,e).length>=+e.a[0],worth:(q,e)=>-.15*e.a[0],
    text:e=>`${e.a[2]==='ex'?'exile':'put'} ${e.a[3]==='top'?'the top':e.a[0]==='1'?'a':e.a[0]} ${e.a[1]?e.a[1].toLowerCase()+' ':''}card${e.a[0]==='1'?'':'s'} ${e.a[3]==='top'?'of':'from'} your graveyard${e.a[2]==='ex'?'':' on the bottom of your library'}`,
    run:(q,e,src,it,sn)=>{
      for(let k=+e.a[0];k-->0;){
        const L=gyPay(q,e).sort((x,y)=>hv(q,x)-hv(q,y));
        if(!L.length)break;
        const i=L[rulePick(q,['ygy',src.id,q.i,k],`${sn}: choose a card from your graveyard.`,L.map(x=>card(x).n),0,null,L.map(cardChoice))];
        log(q.i,`${sn}: ${card(i).n} goes ${e.a[2]==='ex'?'into exile':'to the bottom of the library'}.`,'q');
        move(i,e.a[2]==='ex'?'ex':'lib',{force:1});
      }
    }},
  rct:{can:(q,e,it)=>{const i=byId(it?.sid);return !!i&&(e.a[0]==='p1'?(i.p1||0):cnt(i,e.a[0]))>=+e.a[1]},worth:(q,e)=>-.5*e.a[1],
    text:e=>`remove ${e.a[1]==='1'?'a':e.a[1]} ${ctN(e.a[0])} counter${e.a[1]==='1'?'':'s'} from it`.replace(/counters? counter/,'counter'),
    run:(q,e,src,it,sn)=>{const i=byId(src.id);if(i){take(i,e.a[0],+e.a[1]);log(q.i,`${sn}: ${e.a[1]}× ${ctN(e.a[0])} removed.`,'q')}}},
  en:{can:(q,e)=>(marks(q).energy||0)>=+e.a[0],worth:(q,e)=>-.3*e.a[0],text:e=>`pay ${'{E}'.repeat(+e.a[0])}`,
    run:(q,e,src,it,sn)=>{marks(q).energy-=+e.a[0];log(q.i,`${sn}: ${q.name} pays ${e.a[0]} energy.`,'q')}},
};
// what happens to this permanent itself when nothing is paid, as a loss for its controller
const SELF_LOSS={ss:1,dss:1,i:.5,pho:.3,tps:.25,S:1};
const selfLoss=(q,e,it)=>{const i=byId(it?.sid??it?.id);return i?(i.c===q.i?-1:1)*SELF_LOSS[e.op]*val(i):0};
