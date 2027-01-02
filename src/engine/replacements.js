// CR 616.1. Suspend the current atomic step before committing its event.
// Only serializable inputs and random draws survive a retry, never closures.
// The host excludes the replay record and other seats' choices from views.
let decisionFrame=null;
const pendingRule=Symbol('waiting for an affected player');
function stepRandom(){
  const f=decisionFrame;
  if(!f)return RND();
  if(f.draw===f.tape.random.length)f.tape.random.push(RND());
  return f.tape.random[f.draw++];
}
// privateHand {seat,names}: shown to this player only while the prompt is open (a single Continue will do then).
// Keep the names out of key and options: those are recorded in the replay signature.
// Match only a public instance, never a printed name or a hidden card.
function cardChoice(i){
  return i?.id==null?null:{cardId:i.id,objectId:i.objectId??null};
}
function rulePick(player,key,title,options,fallback=0,privateHand=null,optionTargets=null,pub=null){
  const f=decisionFrame;
  if(!f||G.sim||player.dead||options.length<(privateHand?1:2))return fallback;
  const previous=f.tape.answers[f.index];
  if(optionTargets&&optionTargets.length!==options.length)throw Error('Rule choices and targets differ');
  const sig=JSON.stringify(optionTargets?[player.i,key,options,optionTargets]:[player.i,key,options]);
  if(previous?.sig===sig){f.index++;return previous.pick}
  if(player.ai)return fallback;
  f.tape.answers.length=f.index;
  f.pending={h:player.i,title,options,fallback,sig,...(optionTargets&&{optionTargets}),...(privateHand&&{privateHand}),...(pub&&{pub})};
  throw pendingRule;
}
function ruleAnswerOK(seat,a){
  const P=G.prompts[0];
  return P?.t==='rulePick'&&seat===P.h&&P.seq===a?.seq&&(Number.isInteger(a.pick)&&a.pick>=0&&a.pick<P.options.length||P.names!=null&&typeof a.pick==='string'&&nameFits(a.pick,P.names))&&!!G.ruleReplay;
}
function answerRule(seat,a){
  if(!ruleAnswerOK(seat,a))return 'Decision closed or invalid.';
  const tape=G.ruleReplay;
  G.prompts.shift();
  tape.answers.push({sig:tape.sig,pick:a.pick});
  delete tape.sig;
  // An automatic step is still first in the queue. A command was consumed
  // by the transport, so resume it explicitly under its original seat.
  if(!tape.action)return '';
  const {name,args,actor}=tape.action,old=HU;
  try{
    HU=actor;
    return tableStep(()=>{CM[name](structuredClone(args));sba();return ''},true,tape.action);
  }finally{HU=old}
}
function commanderDestination(i,z){
  const owner=G.players[i.o];
  if(!i.cmd||!owner||owner.dead||!['hand','lib','top'].includes(z))return z;
  if(!decisionFrame&&!owner.ai)return z; // standalone imports retain the existing deferred choice
  const to=z==='hand'?'hand':z==='top'?'top of library':'library';
  return rulePick(owner,['commander',i.id,i.objectId,z],card(i).n+' would enter your '+to,
    ['Command zone','Keep destination'])===0?'cmd':z;
}
function replaceAmount(p,kind,n,effects,preview=false){
  // Independent, commuting operations require no prompt. A choice is
  // meaningful when different orders can change the result.
  const remaining=effects.slice();
  while(n>0&&remaining.length){
    const group=remaining[0].op[0];
    const index=!preview&&remaining.some(e=>e.op[0]!==group)
      ?rulePick(p,[kind,n,remaining.map(e=>e.id)],kind+' ('+n+'): apply first',
        remaining.map(e=>e.name+' '+(e.op==='h'?'÷2':e.op)),0,null,
        remaining.map(e=>cardChoice(byId(e.id)))):0;
    const {op,use,held}=remaining.splice(index,1)[0],before=n;
    if(op==='prevent'){n=use(n);continue}
    if(op==='m1'){if(!preview&&n>1)held?.(n-1);n=Math.min(n,1);continue}
    if('c=^'.includes(op[0])){const k=Number(op.slice(1));n=op[0]==='c'?Math.min(n,k):op[0]==='='?k:Math.max(n,k);continue} // at most, exactly, at least
    n=op==='h'?Math.floor(n/2):op[0]==='x'?n*Number(op.slice(1)):Math.max(0,n+Number(op));
    if(!Number.isFinite(n))throw new Error('Invalid replacement amount');
    if(!preview&&n<before)held?.(before-n);
  }
  return n;
}
// an amount that is no number ('+pow') is counted now, for the permanent the rule is on
function modifierOp(s,op){
  if(/^\d+$/.test(op))return '+'+op;
  if(op[0]==='l')return '-'+op.slice(1); // that much less, which is no prevention
  return /^[+^]/.test(op)&&!/^[+^]-?\d+$/.test(op)?op[0]+(num(op.slice(1),G.players[s.c],s)||0):op;
}
const modifier=(s,op)=>({id:s.id,name:card(s).n,op:modifierOp(s,op)});
