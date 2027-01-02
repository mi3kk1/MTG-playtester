// Rules about searching a library (request 231).
//   N:sno,WHO[,COST]  players (A), opponents (O) can't search libraries; with COST a player may pay it and ignores the rule this turn
//   N:sft,O,N         an opponent searches the top N cards instead
//   N:sag             Opposition Agent: you choose for a searching opponent, the found card is exiled and you may play it
//   srO               "whenever an opponent searches their library"
// S:sno: nobody can search a library this turn (G.sno)
const searchRules=(p,ops)=>all().filter(s=>card(s).srule).flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&ops.includes(f.op)&&(f.op!=='sno'||f.a[0]!=='A'?s.c!==p.i:true)&&(!f.cnd||cond(f.cnd,G.players[s.c],s))).map(f=>({s,f})));
// a person's own search window is enough as long as no such rule is around
const searchRule=p=>G.sno===G.turns||searchRules(p,['sno','sft','sag']).length>0;
const searchBarred=p=>G.sno===G.turns||searchRules(p,['sno']).some(({s,f})=>!f.a[1]||p.snp?.t!==G.turns||!p.snp.L.includes(s.id)&&!planPay(p,parseCost(f.a[1])));
function searched(p){
  for(const q of alive())if(q!==p)for(const s of [...q.bf]){
    const L=fl(s,'srO');
    if(L.length)queue(q,s,L,{xc:p.i});
  }
}
// Starts a search by p in the own library. null: p can't search. Otherwise by: who decides instead of p, look(): the cards p gets to see.
function startSearch(p,sn,own=true){
  const no=s=>{log(p.i,`${sn}: ${vai(p)?p.name+' can’t':'you can’t'} search a library${s?` (${card(s).n})`:''}.`,'q');return null};
  if(G.sno===G.turns)return no();
  for(const{s,f}of searchRules(p,['sno'])){
    const paid=p.snp?.t===G.turns?p.snp.L:[];
    if(paid.includes(s.id))continue;
    const pl=f.a[1]&&planPay(p,parseCost(f.a[1]));
    if(!pl||rulePick(p,['searchPay',s.id],`${card(s).n}: pay {${f.a[1]}} to search your library?`,['Pay','Don’t search'],0)!==0)return no(s);
    doPay(p,pl);
    p.snp={t:G.turns,L:[...paid,s.id]};
    log(p.i,`${vai(p)?p.name+' pays':'You pay'} {${f.a[1]}} for ${card(s).n}.`,'q');
  }
  const most=Math.min(Infinity,...searchRules(p,['sft']).map(({f})=>+f.a[1]||4));
  const seen=most<Infinity?new Set(p.lib.slice(0,most).map(i=>i.id)):null;
  const agent=searchRules(p,['sag'])[0];
  if(own)searched(p); // "searches their library" is about the own one
  return {by:agent?G.players[agent.s.c]:null,src:agent?.s,look:()=>seen?p.lib.filter(i=>seen.has(i.id)):[...p.lib],lookIn:q=>q.lib.slice(0,most)}; // lookIn: another player's library, before anything left it
}
// One card is found among L. must: the text names no quality, so a card has to be found. auto(L): the computer's pick for its own search.
function findCard(p,V,L,sn,key,must,auto){
  if(!L.length)return null;
  const q=V.by||p;
  let i;
  if(q.ai)i=V.by?[...L].sort((x,y)=>(card(y).land?1:2+hv(q,y))-(card(x).land?1:2+hv(q,x)))[0]:auto(L);
  else{
    const D=[...new Map(L.map(x=>[card(x).n,x])).values()].sort((x,y)=>card(x).n<card(y).n?-1:1);
    const names=D.map(x=>card(x).n),shown=D.map(cardChoice);
    if(!must){names.push('No card');shown.push(null)}
    i=D[rulePick(q,['search',...key],V.by?`${sn}: which card does ${p.name} find?`:`${sn}: choose a card from your library.`,names,0,null,shown)];
  }
  if(!i||!V.by)return i||null;
  move(i,'ex',{force:1});
  const w=where(i.id);
  if(w?.z==='ex')w.c.xp={p:q.i,s:V.src.id,any:1};
  log(q.i,`${card(V.src).n}: ${card(i).n} is exiled from the library of ${p.i===HU&&!G.net?'you':p.name}; ${vai(q)?q.name:'you'} may play it.`,p.i===HU?'bad':'q');
  return 'exiled';
}
