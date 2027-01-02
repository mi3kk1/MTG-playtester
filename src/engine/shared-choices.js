// Choices that involve another player: join forces, demonstrate, the player chosen as a permanent enters.
/* jf[,0] (request 375, join forces): starting with you, each player may pay any amount of mana. The total is the amount jf.
   A computer player pays all it can for its own spell or ability and nothing for somebody else's. */
function joinForces(f,p,src,X,it,sn){
  X.jf=0;
  const first=p.i,seats=[first,...apnapSeats(first).filter(k=>k!==first)];
  for(const k of seats){
    const q=G.players[k];
    if(q.dead)continue;
    const cost=n=>parseCost(String(n));
    let max=Math.min(40,avail(q));
    while(max>0&&!planPay(q,cost(max)))max--;
    if(!max)continue;
    const n=rulePick(q,['joinForces',src?.id,it?.g,k],`${sn}: how much mana do you pay? (${X.jf} so far)`,Array.from({length:max+1},(_,j)=>String(j)),q===p?max:0);
    if(!n)continue;
    doPay(q,planPay(q,cost(n)));
    X.jf+=n;
    log(q.i,`${sn}: ${q.name} pays {${n}}.`,'q');
  }
}
/* dm (request 376, demonstrate): when you cast this spell, you may copy it. If you do, choose an opponent to also copy it.
   Each of the two players may choose new targets for their copy. */
function demonstrate(f,p,src,X,it,sn){
  // dm,e: a permanent gives demonstrate to the spell of the event
  const y=f.a[0]==='e'?eventSpell(it):G.stack.find(s=>s.c.id===src.id&&!s.trig);
  if(f.a[0]==='e'&&y)sn=card(y.c).n;
  // a computer player would aim its copy at the same target: a second removal then does nothing
  const same=p.ai&&(y.fx||[]).some(e=>e.op==='K'&&e.tg!=null);
  if(!y||cantCopySpell(y)||rulePick(p,['demonstrate',src.id,it.g],`${sn}: demonstrate?`,['Copy it, and an opponent copies it too','Don’t copy it'],same?1:0))return;
  const o=chooseFoe(p,src,it,sn,'also copies it');
  for(let j=copyCount(p,1);j-->0;)copyFor(p,y,sn);
  if(o)copyFor(o,y,sn);
}
// a copy of the spell y on the stack that q controls
function copyFor(q,y,sn){
  const z={...y,p:q.i,spent:undefined,id:G.nid++,c:{...y.c,c:q.i,id:G.nid++},copy:1,sh:1,g:G.nid++};
  G.stack.push(z);
  if(q.i===y.p)announceCopy(q,z);
  else{
    // the old targets were chosen by somebody else: this player starts anew
    delete z.ann;delete z.fx;
    if(q.ai)finishCast(q,z);else announceCopy(q,z);
  }
  spellCopied(q,z);
  log(q.i,`${q.name} copies ${sn}.`,q.i!==HU?'bad':'q');
}
/* N:chp,WHO,HINT (request 377): as this permanent enters, choose a player (A) or an opponent (O); i.chp is the seat.
   HINT is what a computer player looks for: an amount cj.… of the player it might choose, with - the lowest.
   The chosen player: J as a player code, cj.WHAT as an amount, chp as a condition (the player of the event is the chosen one),
   and N:pr2,chosenPlayer is protection from that player. */
const chosenPlayer=s=>{const i=s&&(byId(s.id)||s);return i?.chp!=null?G.players[i.chp]:null};
// a trigger that resolves after its source has left still means that player
const lastChosen=it=>chosenPlayer(it)||G.players[G.chpL?.[it?.id]];
function choosePlayer(p,i,c){
  const f=c.fx.find(f=>f.tr==='N'&&f.op==='chp');
  if(!f||i.chp!=null)return;
  const L=f.a[0]==='O'?foes(p):alive();
  if(!L.length)return;
  const hint=f.a[1]||'',low=hint[0]==='-',v=q=>(low?-1:1)*playerAmount(hint.slice(low?4:3),q);
  const best=hint?L.reduce((b,q)=>v(q)>v(b)?q:b):foes(p).includes(top(p))?top(p):L[0];
  i.chp=L[rulePick(p,['choosePlayer',i.id,i.objectId],`${c.n}: choose ${f.a[0]==='O'?'an opponent':'a player'}`,L.map(q=>q.name),Math.max(0,L.indexOf(best)))].i;
  (G.chpL??={})[i.id]=i.chp;
  log(p.i,`${c.n}: ${vai(p)?p.name+' chooses':'you choose'} ${G.players[i.chp].name}.`);
}
/* cj.hand cards in the chosen player's hand, cj.gy[.FILTER] in their graveyard, cj.FILTER permanents they control */
function chosenAmount(s,it){
  const q=chosenPlayer(it);
  if(!q||q.dead)return 0;
  return playerAmount(s.slice(3),q);
}
function playerAmount(w,q){
  if(w==='hand')return q.hand.length;
  if(w==='gy')return q.gy.length;
  return w.startsWith('gy.')?q.gy.filter(i=>fit(i,w.slice(3),q)).length:q.bf.filter(i=>fit(i,w,q)).length;
}
// protection from a player: from everything that player controls (cp is that player's seat, from is the seat of the source)
const fromChosen=(i,from)=>i?.chp!=null&&from===i.chp&&card(i).fx.some(f=>f.tr==='N'&&f.op==='prp');
/* slf[,FILTER]: each creature deals damage to itself equal to its power (Wave of Reckoning). */
function selfDamage(f,p,src,it,sn){
  const L=all().filter(i=>card(i).cr&&(!f.a[0]||fit(i,f.a[0],p))).map(i=>[i,Math.max(0,pow(i))]);
  log(p.i,`${sn}: ${L.length} creatures deal damage to themselves.`,'bad');
  together(()=>{for(const [i,n] of L)if(n&&byId(i.id)===i){
    const q=G.players[i.c],d=schad(q,i,q,i,n,0);
    if(d>0)creatureHits(i,i,d);
  }});
  sba();
}
/* gyr: choose a card at random in your graveyard: a creature card goes onto the battlefield, any other into your hand. */
function randomReturn(f,p,sn){
  if(!p.gy.length)return;
  const i=pick(p.gy),cr=card(i).cr;
  log(p.i,`${sn}: ${card(i).n} ${cr?'enters the battlefield':'goes to hand'}.`,'q');
  const x=move(i,cr?'bf':'hand',cr?{c:p.i}:{});
  if(cr&&x)etb(x);
}
// N:wth: all damage is dealt as though its source had wither
const globalWither=()=>G.players.some(q=>q.bf.some(s=>card(s).aWth));
