/* maximum hand size: 7; N:M none (N:M,A for every player); N:mhs,+N/-N/=N yours; N:mhs,-N,O each opponent's */
function hsMax(p){let n=7,set=null;for(const q of G.players)for(const i of withEm(q))for(const f of card(i).fx){if(f.tr!=='N'||f.cnd&&(f.op==='M'||f.op==='mhs')&&!cond(f.cnd,q,i))continue;const me=q===p;if(f.op==='M'&&(me||f.a[0]==='A'))return Infinity;if(f.op==='mhs'&&(f.a[1]==='O'?!me:f.a[1]==='J'?i.chp===p.i:me)){const v=f.a[0];if(v[0]==='=')set=+v.slice(1);else n+=+v}}return Math.max(0,set??n)}
// Checkpoint real table steps only. AI simulations use advance() directly.
// A failed automatic step pauses the table. Reject a bad command without
// letting one player's input lock the other seats out of the game.
function tableStep(run, command = false, action = null) {
  if (G.fault) return 'paused';
  if(G.prompts[0]?.t==='rulePick')return command?'Decision pending.':'prompt';
  const before = structuredClone(G);
  const outer=decisionFrame;
  const tape=G.ruleReplay||{answers:[],random:[],action:action&&structuredClone(action)};
  delete G.ruleReplay;
  const frame=decisionFrame={tape,index:0,draw:0};
  try {
    return run();
  } catch (error) {
    const interruptedStep=G.step;
    G = before;
    if(error===pendingRule&&frame.pending){
      const {sig,...choice}=frame.pending;
      if(interruptedStep)choice.step=interruptedStep;
      G.ruleReplay={...tape,sig};
      G.ruleSeq=(G.ruleSeq||0)+1;
      G.prompts.unshift({t:'rulePick',seq:G.ruleSeq,...choice});
      return command?'':'prompt';
    }
    const id = 'E-' + Date.now().toString(36);
    console.error('Game step failed', id, error);
    if (command) return 'Action rejected. State restored (' + id + ').';
    G.fault = id;
    return 'paused';
  } finally {decisionFrame=outer}
}
// runs until it's your turn or you have to decide
function advance(max=1e5){
  while(max-->0){
    if(G.over)return'over';
    if(G.fault)return'paused';
    if(G.prompts.length&&!(G.prompts[0].t==='block'&&G.stack.length)){ // prompts that can't be fulfilled (e.g. a second sacrifice without a creature) are dropped
      const P=G.prompts[0],p=G.players[P.h??0],n=P.t==='sac'?p.bf.filter(i=>i.id!==P.no&&matches(i,P.ts)&&!unsacrificed(i)&&(!P.flt||fit(i,P.flt,p))).length:P.t==='keep'?p.bf.filter(i=>matches(i,P.ts)).length:'due shock'.includes(P.t)?(P.lose||byId(P.id)?1:0):'tax bra'.includes(P.t)?99:P.t==='disc'||P.t==='bottom'||P.t==='top'?p.hand.length:P.t==='block'&&!G.cb?.atks.some(a=>a.def===(P.h??0))?0:99;
      if(!n){G.prompts.shift();continue}if(P.n>n&&'disc sac bottom top keep'.includes(P.t))P.n=n;return'prompt'}
    prepareStack();
    if (G.prompts[0]?.t === 'trOrder') return 'prompt';
    const it = G.stack.at(-1);
    if (it) {
      if (!it.ok) {
        const result = stackRound(it);
        if (result === 'action') continue;
        if (result !== 'resolve') return result;
      }
      // "Unless its controller pays" is a choice during resolution,
      // not a response that can consume the counterspell early.
      const own = it.trig && it.fx?.[0]?.op === 'C' && !it.fx[0].m && it.it?.ctr != null ? it.fx[0] : null;
      const price = own ? own.a[1] && num(own.a[1], G.players[it.p], {...it.it, id:it.c.id}) : it.un;
      const target = price && G.stack.find(x => x.id === (own ? it.it.ctr : it.ctr));
      if (target && !it.paymentAsked && !G.players[target.p].ai && !G.players[target.p].dead) {
        it.paymentAsked = true;
        G.prompts.unshift({t:'counterPay', h:target.p, cost:price, entry:it.id});
        return 'prompt';
      }
      G.priority = null;
      delete G.priorityStart;
      if(forcedTokenLoop(it)){
        G.over={win:false,draw:true,w:-1,why:'Mandatory loop: Sporemound and Life and Limb.'};
        log(-1,G.over.why);return 'over';
      }
      const size = G.stack.length;
      resolve();
      // Budget only a growing/non-shrinking chain. Never erase pending objects.
      G.chainSteps = G.stack.length < size ? 0 : (G.chainSteps || 0) + 1;
      if (G.chainSteps >= 1000) {
        G.fault = 'chain-' + G.ev;
        return 'paused';
      }
      if (G.stack.length) G.priorityStart = G.active;
      else if (!G.over && G.tasks[0]?.t !== 'stp' && G.fullPriority) {
        const w = apnapSeats().filter(k => !G.players[k].ai && G.fullPriority[k]);
        if (w.length) G.tasks.unshift({t:'stp', p:w[0], w, afterStack:true});
      }
      continue;
    }
    G.priority = null;
    delete G.priorityStart;
    if (G.tasks[0]?.afterStack) {
      const t = G.tasks[0];
      if (settleWindow(t).length) return 'stop';
      G.tasks.shift();
    }
    if(G.mine)return'main';
    const t=G.tasks.shift();G.ev=(G.ev||0)+1;
    if(!t){G.tasks.push(nextTurn());continue}
    const p=G.players[t.p??G.active];
    if(p.dead&&t.t!=='next'){if(t.t==='turn'){if(!t.x)G.ord=t.p;G.tasks.unshift(nextTurn())}continue}
    switch(t.t){
      case'turn':startTurn(p,t.x);if(p.dead)break;G.tasks.unshift(...(p.ai?[{t:'upk',p:p.i,n:0}]:[]),{t:'stp',k:1,p:p.i},{t:'t2',p:p.i});break;
      case'upk':if(t.n<4&&aiUpkeep(p))G.tasks.unshift({t:'upk',p:p.i,n:t.n+1});break;
      case'stp':if(!t.bw&&!t.afterStack&&!G.inCleanup&&[3,5].includes(t.k))G.step=t.k===3?'precombatMain':'postcombatMain';if(settleWindow(t).length){G.tasks.unshift(t);return'stop'}break;
      case'mine':G.mine=p.i+1;break;
      case'decl':if(G.active===p.i&&!G.cb){const A=(t.A||[]).filter(a=>{const i=byId(a.id);return i&&i.c===p.i&&!i.tap&&G.players[a.def]&&!G.players[a.def].dead});if(A.length)declare(p,A);else G.mine=p.i+1}break;
      case't2':{
        const drawn=drawStep(p);
        G.tasks.unshift({t:'firstMain',p:p.i});
        if(drawn)G.tasks.unshift({t:'stp',k:2,p:p.i});
        break;
      }
      case'firstMain':firstMain(p);if(p.dead)break;if(p.ai)G.tasks.unshift({t:'main',p:p.i,n:0},{t:'stp',k:3,p:p.i},{t:'attack',p:p.i},{t:'main',p:p.i,n:0,m2:1},{t:'stp',k:5,p:p.i},{t:'end',p:p.i});else G.tasks.unshift({t:'mine',p:p.i},{t:'end',p:p.i});break;
      case'main':if(t.m2)main2(p);if(t.n<14&&aiAct(p))G.tasks.unshift({t:'main',p:p.i,n:t.n+1});break;
      case'attack':G.step='beginCombat';emptyMana();aiSaddle(p);combatBegins(p);G.tasks.unshift({t:'attack2',p:p.i});break;
      case'attack2':G.step='declareAttackers';aiAttack(p);break;
      case'atkwin':if(G.cb)aiInstants('atk');break;
      // 508-510: after blockers are declared (and after first-strike damage) every player gets priority before damage.
      // Computer opponents may use removal; each human who can answer gets a stop, in turn order from the attacker.
      case'bwin':{
        if(!G.cb)break;
        aiInstants('atk');
        if(!G.cb)break;
        G.tasks.unshift({t:'stp',k:4,p:G.cb.p,bw:t.fs?2:1,cs:2});
        break;
      }
      case'block':if(!G.cb)break;G.step='declareBlockers';emptyMana();for(const d of new Set(G.cb.atks.map(a=>a.def))){const q=G.players[d];if(q.ai)aiBlock(q);else if(!q.dead&&(G.fullPriority?.[d]||hasBlockChoice(q)))G.prompts.push({t:'block',h:d})}break;
      case'nj':blReq();if(G.cb)G.cb.blk=1;if(G.cb){const q=G.players[G.cb.p];if(q.ai){aiNinja(q);aiSneak(q)}else if(njOpts(q).length)G.prompts.push({t:'nj',h:q.i})}break;
      case'dmg':if(G.cb&&!t.b&&!t.u){const n=unbl();fixBlocks(G.cb);if(n){G.tasks.unshift({t:'dmg',u:1});break}}if(G.cb&&!t.b&&Object.values(G.cb.bl).some(b=>b.length)){blocked();G.tasks.unshift({t:'dmg',b:1});break}if(G.cb&&!t.w&&!t.f){G.tasks.unshift({t:'bwin'},{t:'dmg',b:1,u:1,w:1});break} // blocking triggers first, then the window
        if(!t.f&&G.cb&&[...G.cb.atks.map(a=>a.id),...Object.values(G.cb.bl).flat()].some(id=>{const i=byId(id);return i&&(has(i,'1')||has(i,'2'))})){emptyMana();combatDmg([1]);if(G.cb&&!G.over){G.tasks.unshift({t:'bwin',fs:1},{t:'dmg',b:1,u:1,w:1,f:1});break}}
        emptyMana();combatDmg([2],true);
        G.tasks.unshift({t:'combatEnd',p:p.i},{t:'combatDone',p:p.i});
        manualCombatStop(p,4);break;
      case'combatEnd':finishCombatStep();manualCombatStop(p);break;
      case'combatDone':
        delete G.cpass;delete G.cstop;
        if(!G.xc)main2(p);
        if(!p.ai&&!p.dead)G.mine=p.i+1;
        break;
      case'end':G.step='end';emptyMana();G.bc=0;if(p.ai&&p.bf.some(i=>i.eot&&val(i)>1.5))for(const i of[...p.bf]){const f=abils(i).find(f=>f.op==='et'),a=f&&abil(p,i,f);if(a){payAbil(p,i,a);apply(f,p,i);break}}
        if(G.ett){G.ett=0;G.tasks.unshift({t:'end2',p:p.i});break}
        for(const i of all())if(i.eot){if(i.eot==='s')sacr(i);else{const z=i.eot,id=i.id;i.eot=null;move(i,z==='h'?'hand':'ex',{force:1});if(z==='w'){const w=where(id);if(w?.z==='ex'){w.c.xp={p:w.c.o,t:null};log(w.c.o,`${card(w.c).n} goes to exile and can be cast from there (warp).`,'q')}}}}
        runEndStep();
        for(const z of(G.ez||[]).splice(0)){const q=G.players[z.p];if(!q.dead)apply(z.f,q,z.src,undefined,{g:G.nid++})}
        for(const b of(G.blk||[]).splice(0)){const w=where(b.id);if(w?.z==='ex'||w?.z==='gy'){const x=move(w.c,'bf',{c:b.c,...(b.tap?{tap:1}:{})});if(x)etb(x)}}
        phase('z',p);if(G.mon===p.i)draw(p,1);if(p.nec){draw(p,p.nec);p.nec=0}G.tasks.unshift({t:'stp',k:6,p:p.i},{t:'ei',n:0},{t:'end2',p:p.i});break;
      case'ei':if(!p.dead&&aiInstants('end')&&t.n<5)G.tasks.unshift({t:'ei',n:t.n+1});break;
      case'end2':{
        G.step='cleanup';
        emptyMana();
        cleanupSacrifices();
        const L=hsMax(p);
        if(p.hand.length>L){
          if(!p.ai){
            G.cleanupDiscard=p.i+1;
            G.prompts.push({t:'disc',h:p.i,n:p.hand.length-L,cleanup:true,s:'Hand size limit'});
            break;
          }
          while(p.hand.length>L)move(worst(p),'gy');
        }
        finishCleanup(p);break;
      }
    }
    sba();
  }
  return'limit';
}
