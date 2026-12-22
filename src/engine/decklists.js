// ---------- Decklists ----------
function suggest(n){
  const a=norm(n),A=new Set(),bi=s=>{const r=[];for(let i=0;i<s.length-1;i++)r.push(s.slice(i,i+2));return r};
  bi(a).forEach(x=>A.add(x));let best=null,bs=.55;
  for(const m of NAMES){const b=norm(m);if(Math.abs(b.length-a.length)>6)continue;const B=bi(b);let h=0;for(const x of B)if(A.has(x))h++;const s=2*h/(A.size+B.length);if(s>bs){bs=s;best=m}}
  return best;
}
function parseDeck(txt){
  const d={cards:[],unknown:[],cmd:[],n:0};let sec='main';
  for(let l of txt.split(/\r?\n/)){
    l=l.trim();if(!l)continue;
    const h=l.replace(/^[\/#\s]+/,'').replace(/[:\s]*(\(\d+\))?[:\s]*$/,'').toLowerCase();
    if(/^(commander|kommandeur|commanders)$/.test(h)){sec='cmd';continue}
    if(/^(sideboard|maybeboard|considering|tokens?)$/.test(h)){sec='skip';continue}
    if(/^(deck|main|mainboard|creatures?|lands?|instants?|sorcer(y|ies)|artifacts?|enchantments?|planeswalkers?|kreaturen|länder|about|name .*|spontanzauber|hexereien|artefakte|verzauberungen|battles?|ramp|draw|removal)$/.test(h)){sec='main';continue}
    if(/^(\/\/|#)/.test(l))continue;
    if(/^SB:/i.test(l)||sec==='skip')continue;
    const m=l.match(/^(?:(\d+)\s*x?\s+)?(.+)$/i);let q=+(m[1]||1),n=m[2],isC=sec==='cmd'||/\*CMDR\*|\[Commander/i.test(n);
    n=n.replace(/\*[^*]*\*/g,'').replace(/\^.*$/,'').replace(/\[[^\]]*\]/g,'').replace(/\s+#.*$/,'').trim();
    let c=find(n);
    if(!c){n=n.replace(/\s+\([^)]*\).*$/,'').trim();c=find(n)}
    if(!c){d.unknown.push({n,q});continue}
    if(isC){d.cmd.push(c.n);d.n+=q;continue}
    d.cards.push([c.n,q]);d.n+=q;
  }
  const can=c=>c&&((c.leg&&c.cr)||c.kw.includes('!'));
  d.can=[...new Set([...d.cmd,...d.cards.map(x=>x[0])])].filter(n=>can(find(n)));
  if(!d.cmd.length&&d.can.length){
    const ci=new Set(d.cards.flatMap(([n])=>[...find(n).ci])),first=d.cards[0]?.[0],lastC=d.cards.at(-1)?.[0];
    const fit=d.can.filter(n=>[...ci].every(x=>find(n).ci.includes(x)));
    const pick=fit.includes(first)?first:fit.includes(lastC)?lastC:fit[0]||d.can[0];
    setCmd(d,pick);
  }
  return d;
}
function setCmd(d,n){
  for(const c of d.cmd)d.cards.unshift([c,1]);
  d.cmd=n?[n]:[];
  const i=d.cards.findIndex(x=>x[0]===n);
  if(i>=0){if(d.cards[i][1]>1)d.cards[i][1]--;else d.cards.splice(i,1)}
}

