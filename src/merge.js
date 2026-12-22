// Merges the Forge database (raw.txt) with the text understanding from learn.js → cards.txt/gz
const fs=require('fs'),vm=require('vm'),zlib=require('zlib');
const code=fs.readFileSync('engine.js','utf8').split("if(typeof module")[0]+fs.readFileSync('learn.js','utf8')+';globalThis.X={loadDB,DB,TOK,mkCard,learn,learnLine,find,norm};';
const ctx=vm.createContext({console});vm.runInContext(code,ctx);const X=ctx.X;
const raw=fs.readFileSync('raw.txt','utf8');X.loadDB(raw);const n0=X.TOK.length,ORA=JSON.parse(fs.readFileSync('ora.json','utf8')),[A,B]=raw.split('\n===\n');
const REG=require('./rules.js');
// ---------- Details that can be derived from the original text ----------
const TY={creature:'Creature',artifact:'Artifact',enchantment:'Enchantment',instant:'Instant',sorcery:'Sorcery',land:'Land',planeswalker:'Planeswalker',legendary:'Legendary',nonlegendary:'nonLegendary',permanent:'perm',aura:'Aura',equipment:'Equipment',white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green',colorless:'Colorless',noncreature:'nonCreature',nonland:'nonLand',basic:'Basic'};
function sflt(t){ // "basic Plains, Island, or Swamp" → filter, null if unclear, '' = any card
  t=t.trim().replace(/ cards?$/,'').replace(/ permanent$/,' perm');let tail='',m;if(m=t.match(/ cards? with mana value (\d+|X) or (less|greater)$/)||t.match(/ with mana value (\d+|X) or (less|greater)$/)){tail=m[1]==='X'?(m[2]==='less'?'.lt#x+1':null):m[2]==='less'?'.lt'+(+m[1]+1):'.mv'+m[1];if(tail===null)return null;t=t.slice(0,m.index)}
  else if(/ cards? | with | that | named | whose /.test(t+' '))return null;if(!t||t==='card')return tail.slice(1);
  const basic=/^basic /i.test(t);if(basic){t=t.slice(6);if(/^land$/i.test(t))return'Basic'}
  const A=t.split(/,? (?:and\/or|or|and) |, /).map(x=>x.trim()).filter(Boolean),last=A.at(-1).split(' ');const R=[];
  for(let a of A){const w=a.split(' ');if(A.length>1&&w.length<last.length&&/^(creature|perm)$/.test(last.at(-1)))w.push(last.at(-1));const q=w.map(x=>TY[x.toLowerCase()]||(x==='perm'?'perm':/^[A-Z][a-z'-]+$/.test(x)?x:null));if(q.includes(null))return null;R.push((basic?'Basic.':'')+q.join('.')+tail)}
  return R.join('/')}
// the text reader wins over the database for commands it reads exactly and the database only approximates
const PREF=(L,old)=>L.length&&L.every(x=>/^[^:]*:!{0,2}(Q,\d+,T,c,|dg,|rg|gd,|vt,|nbl,1$|[pbB],0,0,[0j]$|K(,[^,]*){6},[XU]$|fz$|F,C,,1$|pvn,|K,[^,]*,[^,]*,[^,]*,,[^,]*\.pl\d|dg,|N,[^,]*,[^,]*,[^,]*,,,O$)/.test(x)||/^N\?(rd|oll|die):e,/.test(x)||/^(bk|bb)=|:sj,|:b,[^,]*,[^,]*,[^,]*,[JZX]$|:us,[JZ]$|:B,[^,]*,[^,]*,[^,]*,atkr$|^bt:|^k\?na!|^k=[^:]*\?al:/.test(x))||L.length&&!!old&&old.every(x=>!/^[^:]*\?/.test(x))&&L.every(x=>/^[^:?]*\?\^?(rd|oll|die|gl|dw|h0|mon|ctl|lfe|del|na|my|ut|xo|al|sdl|gyc|gyn|hle)\b[^:]*:/.test(x))||L.length&&L.some(x=>/^(bk|bb)=|:sj,|:b,[^,]*,[^,]*,[^,]*,[JZX]$|:us,[JZ]$|:B,[^,]*,[^,]*,[^,]*,[A-Za-z][\w.]*(,o)?$|^bt:|^k\?na!|^k=[^:]*\?al:|:W,[^,]*,[^,]*,A,[^,]*mine$|:cp,[^,]*,[^,]*,[sx],H,/.test(x))||!!old&&L.length>old.length&&old.every(o=>{const n=y=>y.replace(/^[^:]*:/,'').replace(/,+$/,'').replace(/,[OY]$/,'').replace(/,+$/,'');return L.some(x=>n(x)===n(o))});
const NW={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7},gs={};
function fein(f,o,reg){
  const T=o.replace(/\\n/g,'\n').replace(/\([^)]*\)/g,''),name=f[0].replace(/^>/,''),me='(?:'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'|[Tt]his (?:land|artifact|creature|permanent|enchantment)|[Ii]t)';let m,un=0,hit=k=>gs[k]=(gs[k]||0)+1;
  if(f[6]){if(new RegExp('Add [^\\n]*\\. '+me+' deals 1 damage to you').test(T)){f[6]+='d';hit('pain land')}if(/any (?:color|type) that a land an opponent controls could produce/.test(T)){f[6]+='o';hit('Orchard')}}
  let fx=f[7]?f[7].split(';'):[];
  if((m=T.match(/you may pay (\d) life\. If you don't, [^.]* enters tapped/))&&!fx.some(x=>x.startsWith('N:t,'))){fx.push('N:t,$'+m[1]);un++;hit('life or tapped')}
  for(const l of T.split('\n')){if(/gains?|have|has|"/.test(l.split(/[Ww]ard/)[0]))continue;if(m=l.match(/(?:^|, )[Ww]ard(?: \{(\d+)\}|—Pay (\d+) life|—(Discard a card)|—Sacrifice (a|two|three) (\w+?)s?\b)/)){if(!fx.some(x=>x.startsWith('N:wd'))){fx.push('N:wd,'+(m[1]||(m[2]?'|p'+m[2]:m[3]?'|&D!1':`|&S!${TY[m[5].toLowerCase()]||cap1(m[5])}!${NW[m[4]]}`)));hit('Ward')}}}
  {const d=/deals? [^.]*damage[^.]*(?:to|and) (?:each|target|that|any|defending|its|the|an?|them)[^.]*(?:opponent|player|controller)|deals? [^.]*damage to (?:them|him)/i.test(T),v=/(?:loses?|lose) [^.]*life/i.test(T.replace(/you lose[^.]*/gi,''));if(d&&!v)fx=fx.map(x=>{if(!/:!{0,2}L,[^,]+,[^Y,]$/.test(x))return x;hit('damage instead of loss');return x+',d'})}
  // connive: the database writes draw + discard; cn,1 also puts the +1/+1 counter on the creature when a nonland card is discarded
  if(new RegExp('(?:^|[ .,])(?:'+me.slice(3,-1)+'|that creature) connives\\.').test(T)&&!/target [^.]*connives?|target[^\n]*\. It connives|connive [X\d]|you control connive/.test(T)){for(let i=0;i+1<fx.length;i++){const p=fx[i].match(/^(.*):D,1,Y$/);if(p&&fx[i+1]===p[1]+':Q,1,Y'){fx.splice(i,2,p[1]+':cn,1');hit('connive')}}}
  if(/[Ww]henever you cast or copy an instant or sorcery spell/.test(T))fx=fx.map(x=>{if(!/^c=Instant\/Sorcery/.test(x))return x;hit('Magecraft');return x.replace(/^c=Instant\/Sorcery/,'mg')});
  fx=fx.filter((x,i)=>!x.startsWith('mg:')||fx.indexOf(x)===i);
  if(/[Ww]henever an? [^.,]*you control(?: with(?:out)? [a-z ]+?)? deals combat damage to (?:a player|an opponent|one of your)/.test(T)&&!/one or more [^.,]*deal combat damage/.test(T))fx=fx.map(x=>{if(!/^H=/.test(x))return x;hit('per creature');return x.replace(/^H=/,'Hc=')});
  if(!fx.some(x=>/^N[^:]*:aw/.test(x))){let q=T.match(/(?:^|\n)(?:If (it's your turn|it's not your turn|you control an? \w+), )?[Yy]ou may ([^.\n]+?) rather than pay (?:this spell's|[^.\n]*?'s) mana cost\./),cd='';
    if(q){const c=altK(q[2]);if(q[1])cd=/not your/.test(q[1])?'?^my':/your turn/.test(q[1])?'?my':'?ctl!'+cap1(q[1].split(' ').at(-1))+'!1';if(c!=null){fx=fx.filter(x=>!(/:\?,/.test(x)&&/rather than pay/.test(x)));fx.push(`N${cd}:aw,${c}`);if(!reg)un++;hit('Alternativkosten')}}
    if(q=T.match(/(?:^|\n)Evoke(?:—([^\n]+)|\s+((?:\{[^}]+\})+))/)){const c=q[2]?altK('pay '+q[2]):altK(q[1].trim().replace(/\.$/,'').replace(/^./,x=>x.toLowerCase()));if(c!=null){fx.push(`N:aw,${c},ev`,'e?ev:ss');if(!reg)un++;hit('Evoke')}}}
  if(f[6]&&/:[^:]*-\d+:/.test(f[6])){const q=T.match(/(?:^|\n)\{T\}: Add \{([WUBRGC])\}\./);if(q&&!f[6].endsWith(q[1]))f[6]+=q[1]}
  if(!reg){
    if(/When [^.\n]* enters, sacrifice it\. When you do/.test(T)&&!fx.includes('e:ss')){fx.unshift('e:ss');hit('sacrifices itself')}
    if(/[Gg]ain control of[^.]*until end of turn/.test(T))fx=fx.map(x=>{const q=x.match(/^(.*:!{0,2}S,[a-z]+)$/);if(!q)return x;hit('threaten');return q[1]+',e'});
    if(/tokens? (?:that's|that are) (?:tapped and )?attacking|enters? tapped and attacking/.test(T))fx=fx.map(x=>{if(!/^(k|k2|k=)[^:]*:!{0,2}O,[^,]+,[^,]+,Y$/.test(x))return x;hit('attacks too');return x+',a'});
    {const KT=/^(stun|shield|finality|time)$/,q=T.match(new RegExp('[Aa]s long as '+me+' has (no|\\w+) (?:or more )?(\\+1\\/\\+1 |\\w+ )?counters? on it, ')),H=fx.filter(x=>/^N:[NB],/.test(x));if(q&&H.length===1){const k=(q[2]||'').trim(),no=q[1]==='no',c=NW[q[1]]||({eight:8,nine:9,ten:10})[q[1]]||1;const cd=(no?'^':'')+(!k?'cs!'+c:k==='+1/+1'?'c1!'+c:KT.test(k)?`cn!${k}!${c}`:'qc!'+c);fx=fx.map(x=>x===H[0]?x.replace('N:','N?'+cd+':'):x);hit('conditional counters')}
      const w=T.match(new RegExp('gets \\+(X|\\d)\\/\\+(X|\\d)(?: and has [\\w ,]+)?,? (?:where X is the number of|for each) (\\+1\\/\\+1|\\w+) counters? on '+me));if(w){const z=w[3]==='+1/+1'?'c1':KT.test(w[3])?'c:'+w[3]:'qc',b=fx.join(';');fx=fx.map(x=>/^N:[AB],/.test(x)&&x.includes('?')?x.replace(/\?/g,z):x);if(fx.join(';')!==b)hit('counters as number')}}
    // searching
    const SR=[...T.matchAll(/[Ss]earch (?:your|their) library(?: and\/or graveyard)? for (an?|up to (\w+)|X|(\w+)) (.*?)(?:,| and put|\.)(?= (?:reveal|put|and|then|exile|shuffle)|$|\n| )([^\n]*)/g)];
    const R=fx.filter(x=>/:!{0,2}R,/.test(x)),U=fx.filter(x=>/:!{0,2}U(,|$)/.test(x));
    if(SR.length===1||SR.length&&new Set(SR.map(x=>x[4])).size===1){let t=SR[0][4],k=SR[0][4]+(SR[0][5]||'');const full=T.slice(SR[0].index);let mm=full.match(/library(?: and\/or graveyard)? for (?:an?|up to \w+|X|\w+) ((?:[\w'-]+,? (?:or |and\/or )?)*?cards?(?: with mana value (?:\d+|X) or (?:less|greater))?)\b/);
      const F=mm?sflt(mm[1].replace(/(cards?)( with.*)?$/,(_,c,w)=>'card'+(w||'')).replace(/ card with/,' with').replace(/ card$/,'').replace(/^card$/,'')):null,st=full.split(/\n/)[0];
      if(F!=null){
        if(R.length&&F!=='Basic'||R.length)fx=fx.map(x=>{const q=x.match(/^(.*:!{0,2}R,[^,]*),([bh])$/);if(!q)return x;const u=q[2]==='b'&&/onto the battlefield(?! tapped)/.test(st)&&!/battlefield tapped|tapped and|onto the battlefield tapped/.test(st)?',u':'';if(F==='Basic'&&!u)return x;hit('land search');return`${q[1]},${q[2]},${F}${u}`});
        if(U.length)fx=fx.map(x=>{const q=x.match(/^(.*:!{0,2})U(?:,([a-z]?))?(?:,(.*))?$/);if(!q)return x;const d=/on top(?: of (?:your|their) library)?/.test(st)?'t':q[2]||(/into your graveyard/.test(st)?'g':/onto the battlefield/.test(st)?'b':'h'),n=SR[0][2]?NW[SR[0][2]]||1:SR[0][3]?NW[SR[0][3]]||1:1;hit('card search');const o0=q[3]?.split(',')[1],FF=o0&&F&&o0!==F&&o0.split('/').every(a=>a.split('.').includes(F))?o0:F;return`${q[1]}U,${d},${q[3]?.split(',')[0]||n},${FF}`})}}
    // scope of targets
    const K=fx.filter(x=>/:!{0,2}K,/.test(x));const tg=[...T.matchAll(/(up to (\w+) |(two|three) )?(?:other )?targets? ([^.]*?)(an opponent controls|you don't control|your opponents control|defending player controls|you control)?(?=[.,;\n]| and | gets| deals|$)/g)];
    if(K.length===1&&tg.length===1){fx=fx.map(x=>{if(!/:!{0,2}K,/.test(x))return x;const a=x.split(',');while(a.length<6)a.push('');const s=tg[0][5];if(!a[6]&&s&&K[0]===x)a[6]=s==='you control'?'Y':'O';const n=NW[tg[0][2]||tg[0][3]];if(n>1&&a[3]==='1')a[3]=String(n);if(a[6]||n>1)hit('target choice');return a.join(',').replace(/,+$/,y=>a.length>5&&a[6]?'':y)})}
    // what exactly comes back
    const G1=fx.filter(x=>/:!{0,2}[Jh],/.test(x));if(G1.length===1&&!G1[0].split(',')[G1[0].includes(':h,')||/:!+h,/.test(G1[0])?2:3]){const q=T.match(/[Rr]eturn (?:up to \w+ |any number of )?(?:other )?(?:another target|target|all|an?|each|X target|two target) ([^.]*?cards?(?: with mana value (?:\d+|X) or (?:less|greater))?) from (?:your|a|their) graveyards?/),F=q&&sflt(q[1].replace(/cards/,'card').replace(/ card with/,' with').replace(/ card$/,''));if(F){fx=fx.map(x=>{if(x!==G1[0])return x;const a=x.split(','),k=/:!{0,2}h,/.test(x)?2:3;while(a.length<=k)a.push('');a[k]=F;return a.join(',')});hit('return filter')}}
    // only attacking or blocking creatures
    {const q=T.match(/(?:all|each|target|of) (attacking or blocking|attacking|blocking) creatures?/),H=fx.filter(x=>/:!{0,2}[WK],/.test(x));if(q&&H.length===1&&!/non-?attacking/.test(T)){const w=q[1]==='attacking'?['atkr']:q[1]==='blocking'?['blkr']:['atkr','blkr'];fx=fx.map(x=>{if(x!==H[0])return x;const a=x.split(','),k=/:!{0,2}W,/.test(x)?4:5;while(a.length<=k)a.push('');a[k]=w.map(y=>(a[k]?a[k].split('/').map(z=>z+'.'+y).join('/'):'Creature.'+y)).join('/');return a.join(',')});hit('attackers')}}
    // reanimation: tapped, finality, −1/−1
    const J=fx.filter(x=>/:!{0,2}J,/.test(x));if(J.length===1){let z='';if(/graveyard[^.]*to the battlefield tapped|battlefield tapped/.test(T))z+='t';if(/with a finality counter/.test(T))z+='f';if(/with a -1\/-1 counter on/.test(T))z+='-';if(z){fx=fx.map(x=>{if(!/:!{0,2}J,/.test(x))return x;const a=x.split(',');while(a.length<4)a.push('');a[4]=z;hit('return');return a.join(',')})}}
    if(/You lose life equal to (?:its|that [\w ]+'s) mana value/.test(T)){fx=fx.map(x=>{const y=x.replace(/:L,(\?|tm),Y$/,':L,Tm,Y');if(x!==y)hit('mana value');return y})}
    if(/[Ii]ts controller gains life equal to its power/.test(T)){if(!fx.some(x=>/:H,Tp,Z/.test(x))){fx=fx.filter(x=>!/^S:H,(\?|tp)/.test(x));fx.push('S:H,Tp,Z');hit('controller')}}
    // how many modes?
    if(fx.some(x=>/:!/.test(x))&&!fx.some(x=>x.startsWith('N:mx'))){const x=!/[Cc]hoose one\. If/.test(T)&&/[Cc]hoose (one or both|one or more|two|three|up to two|up to three|up to four|any number)/.exec(T);if(x){fx.push('N:mx,'+({'one or both':2,'one or more':9,two:2,three:3,'up to two':2,'up to three':3,'up to four':4,'any number':9})[x[1]]);hit('mode')}}
  }
  f[7]=fx.join(';');return un}
function altK(t){ // "pay 1 life and exile a blue card from your hand" → MANA|FLAGS
  let mana='',fl='',ex='';const CO={white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green'};
  for(const s of t.trim().replace(/,$/,'').split(/ and (?=pay|exile|return|sacrifice|discard|tap)/)){let q;
    if(q=s.match(/^pay ((?:\{[^}]+\})+)$/))mana+=[...q[1].matchAll(/\{([^}]+)\}/g)].map(x=>x[1].replace('/','')).map(x=>x.length>1?`(${x})`:x==='0'?'':x).join('');
    else if(q=s.match(/^pay (\d+) life$/))fl+='p'+q[1];
    else if(q=s.match(/^exile (an?|two|three) (\w+) cards? from your hand$/)){if(!CO[q[2]])return null;ex+=`&H!${CO[q[2]]}!${NW[q[1]]}`}
    else if(q=s.match(/^return (an?|two|three) (Plains|Island|Swamp|Mountain|Forest|basic land)s? you control to (?:its|their) owner's hand$/))ex+=`&R!${q[2]==='basic land'?'Basic':q[2]}!${NW[q[1]]}`;
    else if(q=s.match(/^sacrifice (an?|two|three|four) (.+)$/)){const f=q[2].split(' ').map(w=>w.replace(/s$/,'')).map(w=>w==='Plain'?'Plains':CO[w]||({creature:'Creature',artifact:'Artifact',nontoken:'nontoken'})[w]||(/^[A-Z]/.test(w)?w:null));if(f.includes(null))return null;ex+=`&S!${f.join('.')}!${NW[q[1]]}`}
    else if(q=s.match(/^discard an? (Plains|Island|Swamp|Mountain|Forest) card$/))ex+=`&D!1!${q[1]}`;
    else if(q=s.match(/^tap an untapped (creature|artifact) you control$/))ex+=`&T!${cap1(q[1])}!1`;
    else return null}
  return mana+'|'+fl+ex}
const cap1=s=>s[0].toUpperCase()+s.slice(1);
const out=[],st={voll:0,hinweis:0,teil:0,nichts:0,ohne:0},agree={ja:0,nein:0},mis={},unT={};let added=0,addQ=0;
for(const l of A.split('\n')){
  const f=l.split('\t');while(f.length<10)f.push('');const name=f[0].replace(/^>/,''),o=ORA[name];
  if(!o){const R=REG[name];if(R){const q=typeof R==='string'?{fx:R}:R;f[7]=q.fx;if(q.kw!=null)f[5]=q.kw}out.push(f.join('\t').replace(/\t+$/,''));continue}
  const r=X.learn({n:name,cost:f[1],t:f[2],pt:f[3],o:o[0]});
  {const R=REG[name];if(R!=null){const q=typeof R==='string'?{fx:R}:R;f[7]=q.fx;if(/(^|\\n)As [^.]*? enters[^.]*?, choose a creature type\./.test(o[0]||'')&&!/(^|;)N:cct(;|$)/.test(f[7]))f[7]+=(f[7]?';':'')+'N:cct';if(q.kw!=null)f[5]=q.kw+(f[5].includes('!')?'!':'');if(q.mana!=null)f[6]=q.mana;fein(f,o[0],1);f[9]=q.un||'';if(q.un)st.teil++;else st.voll++;out.push(f.join('\t').replace(/\t+$/,''));continue}}
  // a grant of nothing (+0/+0, no keyword) stands for a keyword the database could not convert: drop it so the line counts as missing
  const fx=f[7]?f[7].split(';').filter(x=>!/^N:N,[^,]*,0,0,,o?$/.test(x)):[],base=s=>{const t=s.slice(0,s.indexOf(':'));return/^[aLoqG]/.test(t)||/^y./.test(t)?t.replace(/\?[^~]*/,''):t.replace(/[=?~].*$/,'')},have=new Map();for(const x of fx){const b=base(x);have.set(b,(have.get(b)||[]).concat(x))}
  // "if it was kicked, it deals M damage instead": the text's kM/N amount replaces the database's unknown amount
  {const KL=r.fx.filter(x=>/(#|^S:L,)k\d+\/\d+/.test(x)),nz=x=>x.replace(/#k\d+\/\d+|#\?/,'#').replace(/^S:L,(?:k\d+\/\d+|\?)/,'S:L,').replace(/,d$/,'').replace(/,+$/,'').replace(/^(S:W,c,[^,]*,A),Creature$/,'$1');
   if(KL.length)for(let k=0;k<fx.length;k++){if(!/#\?|^S:L,\?/.test(fx[k]))continue;const y=KL.find(y=>nz(y)===nz(fx[k]));if(!y)continue;const kk=y.match(/k\d+\/\d+/)[0];fx[k]=fx[k].replace('#?','#'+kk).replace(/^S:L,\?/,'S:L,'+kk);gs['kicked damage']=(gs['kicked damage']||0)+1}}
  // an amount the database left open (?) is taken from the text when the text names a count (greatest power, that creature's toughness, times kicked …);
  // never a plain number (often only the unkicked or default case), never when the text has "instead", "other" counts or counters a spell
  {const T=(o[0]||'').replace(/\\n/g,'\n');if(!/\binstead\b/.test(T))for(let k=0;k<fx.length;k++){const z=fx[k].split(','),j=z.indexOf('?');if(j<1||/:\?$/.test(z[0]))continue;
    const y=r.fx.find(y=>{const w=y.split(',');if(w.length<j+1)return false;for(let q=0;q<Math.max(z.length,w.length);q++)if(q!==j&&(w[q]||'')!==(z[q]||''))return false;return true});if(!y)continue;const v=y.split(',')[j];
    if(!v||v==='?'||/^\d+$/.test(v)||['@','x'].includes(v)||/qc|^c:/.test(v)||/^t[ptm]$/.test(v)&&/[Ss]acrifice/.test(T)||/^n/.test(v)&&/\bother\b/.test(T)||v==='tm'&&/[Cc]ounter target/.test(T))continue;z[j]=v;fx[k]=z.join(',');if(process.env.AMT)console.log('AMT',name,fx[k]);gs['amount from text']=(gs['amount from text']||0)+1}}
  // "for each opponent, exile up to one target … that player controls": one target per opponent (count eo)
  {const q=(o[0]||'').match(/[Ff]or each opponent, (?:exile|destroy|return|tap) up to one target [^.]*? (?:that player|they) controls?([^.]*)\./);const L=q&&!/ and /.test(q[1])?fx.filter(x=>/^[^:]*:K,[^,]*,[^,]*,\?,/.test(x)):[];if(L.length===1){const k=fx.indexOf(L[0]);fx[k]=fx[k].replace(/^([^:]*:K,[^,]*,[^,]*,)\?,/,'$1eo,');
    if(/until [^.]*leaves the battlefield/.test(q[1])&&!fx.some(x=>/^lv:rx/.test(x))){const z=fx[k].split(',');while(z.length<8)z.push('');if(!z[7])z[7]='U';fx[k]=z.join(',')}gs['one per opponent']=(gs['one per opponent']||0)+1}}
  // an attack or block tax on an Aura replaces the database's plain "can't attack/block"
  if(r.fx.some(x=>/^N:atxe,/.test(x))){const z=x=>/^N:A,0,0,,[ab]+$/.test(x);for(let k=fx.length;k--;)if(z(fx[k]))fx.splice(k,1);if(have.has('N'))have.set('N',have.get('N').filter(x=>!z(x)))}
  // "as ~ enters, choose a creature type": the choice is asked even when the database already handles what the type does
  if(r.fx.includes('N:cct')&&!fx.includes('N:cct')){fx.push('N:cct');have.set('N',[...(have.get('N')||[]),'N:cct']);gs['chosen type']=(gs['chosen type']||0)+1}
  const nA=[...have.keys()].filter(k=>/^[aL]/.test(k)).length,lA=r.ab.filter(a=>/^[aL]/.test(a.tr[0])).length;let un=0,hint=0,cov=0;const seen=new Set(),N=(have.get('N')||[]);let nUsed=0;
  {const L=r.ab.filter(a=>a.ok&&a.tr[0]==='N').flatMap(a=>a.fx).filter(x=>/^N\?[^:]*:e,/.test(x));if(L.length&&!r.ab.some(a=>a.fx?.some(x=>/^N:e,/.test(x)))){for(let k=fx.length;k--;)if(/^N:e,/.test(fx[k]))fx.splice(k,1);const N2=have.get('N');if(N2)for(let k=N2.length;k--;)if(/^N:e,/.test(N2[k]))N2.splice(k,1)}}
  const CO=/:!{0,2}(ct,|dbc|bol|adp|mons|ren|spm|pr\b|qc|rmc|P,-|P,)/;
  // several lines with the same trigger: take the text's version when it only adds conditions the database lacks
  for(const t of new Set(r.ab.filter(z=>z.tr.length===1).map(z=>z.tr[0]))){const L=r.ab.filter(z=>z.tr.length===1&&z.tr[0]===t);if(L.length<2||!L.every(z=>z.ok)||!have.has(t))continue;const Lf=L.flatMap(z=>z.fx),O=have.get(t);if(!Lf.some(x=>/^[^:]*\?/.test(x))||O.some(x=>/^[^:]*\?/.test(x)))continue;const n=L2=>L2.map(x=>x.replace(/^[^:]*:/,'').replace(/,Creature$/,'').replace(/,+$/,'')).sort().join(';');if(n(Lf)!==n(O))continue;const k=fx.indexOf(O[0]);for(const x of O)fx.splice(fx.indexOf(x),1);fx.splice(k,0,...Lf);have.set(t,Lf);gs['conditions added']=(gs['conditions added']||0)+1}
  for(const a of r.ab){ // add counters missing from the database based on the text
    if(!a.ok||a.tr.length!==1||!a.fx.length||r.ab.filter(z=>z.tr[0]===a.tr[0]).length>1)continue;const t=a.tr[0],cn=a.fx.some(x=>CO.test(x)),ck=/^a.*(Q\d|&[CcE]!)/.test(t);if(!cn&&!ck)continue;
    let old=null;if(ck){const mn=t.slice(0,t.indexOf('|')+1);old=[...have.keys()].find(k=>k.startsWith(mn)&&/x/.test(k.split('|')[1]?.split('&')[0]||''))}else if(have.has(t)&&!a.fx.every(x=>have.get(t).some(y=>(y.match(/:!{0,2}(\w+)/)||[])[1]===(x.match(/:!{0,2}(\w+)/)||[])[1])))old=t;
    if(old==null)continue;const O=have.get(old);const k=fx.indexOf(O[0]);for(const x of O)fx.splice(fx.indexOf(x),1);fx.splice(k,0,...a.fx);have.delete(old);have.set(t,a.fx);gs['counters added']=(gs['counters added']||0)+1}
  for(const a of r.ab){
    if(a.tr[0]==='mana'){if(!f[6]&&!fx.some(x=>x.includes(':M,'))){un++}else cov++;continue}
    if(a.tr[0]==='N'){if(a.ok&&a.fx.length){const op=a.fx[0].split(',')[0];if(N.some(x=>x.split(',')[0]===op)){nUsed++;cov++;for(const g of a.fx)if(!/^N[:?]/.test(g)&&!fx.includes(g))fx.push(g);/* a granted trigger next to a bonus the database has (Curious Obsession) */for(const g of a.fx)if(/^N:A,[^,]*,[^,]*,[^,]*,[^,]*g$/.test(g)){const k=fx.findIndex(x=>/^N:A,/.test(x)&&!(x.split(',')[4]||'').includes('g'));if(k>=0){const z=fx[k].split(',');while(z.length<5)z.push('');z[4]+='g';fx[k]=z.join(',');gs.goad=(gs.goad||0)+1}}}else{fx.push(...a.fx);added++;cov++}}else if(a.ok)cov++;else if(N.length+(/[0jUzZt]/.test(f[5])?1:0)>nUsed){nUsed++;cov++}else un++;continue}
    const tr=a.tr.filter(t=>!(have.has(t)||/^[aL]/.test(t)&&nA>=lA||t==='S'&&[...have.keys()].some(k=>k[0]==='o')&&have.has('S')));
    if(tr.length<a.tr.length){cov++;tr.length<a.tr.length&&a.tr.filter(t=>have.has(t)).forEach(t=>seen.add(t));
      if(a.ok&&a.tr.length===1&&have.has(a.tr[0])&&r.ab.filter(z=>z.tr[0]===a.tr[0]).length===1){const h=have.get(a.tr[0]),z=a.fx.map(x=>x.replace(/O,(\w+),\{([^~}]*)[^,]*/,(_,n,t)=>'O,'+n+','+t));const g=h.map(x=>x.replace(/:O,([^,]+),(\d+)/,(_,n,k)=>':O,'+n+','+X.TOK[+k].n));const nrm=L=>L.map(x=>x.replace(/,+$/,'').replace(/\?o1/,'').replace(/,Y$/,'')).sort().join(' ; ');if(nrm(z)===nrm(g))agree.ja++;else if(PREF(a.fx,h)){const k=fx.indexOf(h[0]);for(const x of h)fx.splice(fx.indexOf(x),1);fx.splice(k,0,...a.fx);have.set(a.tr[0],a.fx);gs['text reader preferred']=(gs['text reader preferred']||0)+1}else{agree.nein++;const k=nrm(z).replace(/\d+/g,'#').slice(0,70)+'  ≠ DB  '+nrm(g).replace(/\d+/g,'#').slice(0,70);(mis[k]??=[]).push(name)}}
      if(!tr.length)continue}
    const add=a.fx.filter(x=>tr.includes(base(x)));fx.push(...add);added++;if(a.ok)cov++;else{un++;hint++;addQ++}}
  // lines without a recognized trigger
  const ab=new Set(r.ab.map(a=>a.txt));let loose=r.un.filter(u=>!ab.has(u)).length;const extra=[...have.keys()].filter(k=>k!=='N'&&!r.ab.some(a=>a.tr.includes(k))).length;/* a database trigger the text reader didn't find no longer cancels an open sentence: spot checks showed most such pairs miss part of the sentence (Kitt Kanto, Hand That Feeds, Quark's Bar) */if(loose&&extra)gs['open sentence next to a database trigger']=(gs['open sentence next to a database trigger']||0)+1;un+=loose;
  for(const u of r.un)if(!ab.has(u)){const k=u.replace(/~/g,'~').split(/[,.:]/)[0].replace(/\d+/g,'#').slice(0,60);unT[k]=(unT[k]||0)+1}
  {const q=r.fx.find(x=>x.startsWith('N:qn'));if(q)fx.push(q);for(const k of'nowsKQPAEeOhLYkJN356j7')if(r.kw.includes(k)&&!f[5].includes(k))f[5]+=k}
  // "as long as …, ~ gets/has …": the database sometimes made the bonus unconditional; keep only the text's conditional version
  for(const y of r.fx){const q=y.match(/^N\?[^:]+:((B|N|A),.*)$/);if(!q||r.fx.includes('N:'+q[1]))continue;if(fx.some(x=>x!==y&&!r.fx.includes(x)&&x.startsWith('N?')&&x.endsWith(':'+q[1]))){const j=fx.indexOf(y);if(j>=0)fx.splice(j,1);continue}if(q[2]!=='B'&&!fx.includes('N:'+q[1]))continue;let k=fx.indexOf('N:'+q[1]);if(k<0&&!r.fx.some(x=>/^N:B,/.test(x)))k=fx.findIndex(x=>/^N:B,-?\d+,-?\d+,/.test(x));if(k<0)continue;if(fx.includes(y))fx.splice(k,1);else fx[k]=y;gs['condition from text']=(gs['condition from text']||0)+1}
  // Aura and Equipment bonuses that depend on the creature ("as long as enchanted creature is blue"): when the text reader understood every line, drop the database's unconditional bonuses it doesn't have
  if(!r.un.length&&r.fx.some(x=>/^N\?hst!/.test(x)))for(let k=fx.length;k--;)if(/^N:A,/.test(fx[k])&&!r.fx.includes(fx[k])&&fx[k]!=='N:A,0,0,,'){fx.splice(k,1);gs['host condition from text']=(gs['host condition from text']||0)+1}
  // "~ costs {1} less to cast for each …": the text's count wins over the database's (Wall Off counts only the opponents' creatures)
  {const y=r.fx.filter(x=>/^N:r,/.test(x));if(y.length===1){const k=fx.findIndex(x=>/^N:r,/.test(x));if(k>=0&&fx[k]!==y[0]&&fx.filter(x=>/^N:r,/.test(x)).length===1){fx[k]=y[0];gs['cost reduction from text']=(gs['cost reduction from text']||0)+1}}}
  // "target creature gets -N/-0": the database wrote the power change without its minus sign
  for(const y of r.fx){const q=y.match(/^([^:]*):(!*)p,-(\d+),(-?\d+),/);if(!q)continue;const k=fx.findIndex(x=>x.startsWith(q[1]+':'+q[2]+'p,'+q[3]+','+q[4]+','));if(k>=0&&!fx.includes(y)){fx[k]=y;gs['minus sign from text']=(gs['minus sign from text']||0)+1}}
  // the same for "~ gets -1/-1" and "target creature gets -1/+1" ({0}: shrink abilities and the like)
  {const t=(o[0]||'').replace(/−/g,'-').split(f[0]).join('~');for(const m of t.matchAll(/(?:~|this creature|(?:up to one |another )?target [a-z ]*?creature(?: an opponent controls| you don't control)?) gets ([+-])(\d+)\/([+-])(\d+)(?=(?: and [^.]*?)? until end of turn|[^.]*\.)/gi)){if(m[1]==='+'&&m[3]==='+')continue;if(t.includes('+'+m[2]+'/+'+m[4]))continue;const sg=(s,n)=>(s==='-'&&n!=='0'?'-':'')+n;
    for(let k=0;k<fx.length;k++){const z=fx[k].match(new RegExp('^([^:]*:!*)([pb]),'+m[2]+','+m[4]+'(,|$)'));if(z){fx[k]=z[1]+z[2]+','+sg(m[1],m[2])+','+sg(m[3],m[4])+fx[k].slice(z[0].length-z[3].length);gs['minus sign from text']=(gs['minus sign from text']||0)+1}}}}
  // "destroy target Equipment/Aura/Vehicle": the database kept the creature type letter, so nothing could be targeted
  for(let k=0;k<fx.length;k++){const z=fx[k].match(/^([^:]*:!*[KEW],)c(,[^,]*,[^,]*,[^,]*,)(Equipment|Artifact|Vehicle|Aura|Enchantment|Land|Planeswalker)$/);if(z){fx[k]=z[1]+{Equipment:'a',Artifact:'a',Vehicle:'a',Aura:'e',Enchantment:'e',Land:'l',Planeswalker:'p'}[z[3]]+z[2]+z[3];gs['target type from filter']=(gs['target type from filter']||0)+1}}
  // "+1/+1 counter on each other Human you control", "on target attacking creature": the database dropped the filter
  for(const y of r.fx){const q=y.match(/^([^:]*):P,([^,]+),([AOT]),([^,]+)$/);if(!q)continue;const k=fx.findIndex(x=>new RegExp('^'+q[1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+':P,'+q[2].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+','+(q[3]==='T'?'T':'[AO]')+'$').test(x));if(k>=0&&!fx.includes(y)){fx[k]=y;gs['counter filter from text']=(gs['counter filter from text']||0)+1}}
  // "target creature or Vehicle": add the type letters the filter's alternatives need
  for(let k=0;k<fx.length;k++){const z=fx[k].match(/^([^:]*:!*K,)([a-z]+)(,[^,]*,[^,]*,[^,]*,)([A-Za-z\/.]+)$/);if(!z)continue;let L=z[2];for(const alt of z[4].split('/')){if(/Creature/.test(alt))continue;const t=alt.split('.')[0],c={Vehicle:'a',Equipment:'a',Artifact:'a',Aura:'e',Enchantment:'e',Land:'l',Planeswalker:'p'}[t];if(c&&!L.includes(c))L+=c}if(L!==z[2]){fx[k]=z[1]+L+z[3]+z[4];gs['target type from filter']=(gs['target type from filter']||0)+1}}
  // "each other creature", "each creature that player controls": the database hit every creature, the source's controller's included
  for(const y of r.fx){const q=y.match(/^([^:]*):(!*)W,([a-z]+),([^,]+),([AO]),([^,]*)(,o)?$/);if(!q||!(q[5]==='O'||q[7]))continue;const k=fx.findIndex(x=>{const z=x.match(/^([^:]*):(!*)W,([a-z]+),([^,]+),A,([^,]*)$/);return z&&z[1]===q[1]&&z[2]===q[2]&&z[3]===q[3]&&z[4]===q[4]&&(!q[6]||z[5].replace(/^Creature$/,'')===q[6])});if(k>=0&&!fx.includes(y)){const fl=fx[k].split(',')[4];fx[k]=y.replace(/,([^,]*)(,o)?$/,(m0,f0,o)=>','+(fl||f0)+(o||''));const T=o[0]||'';if(q[5]==='O'&&/^h/.test(q[1])&&/each creature that player controls/.test(T))fx[k]=fx[k].replace(/,O,/,',X,');else if(q[5]==='O'&&/^k/.test(q[1])&&/defending player controls/.test(T))fx[k]=fx[k].replace(/,O,/,',F,');gs['sweeper scope from text']=(gs['sweeper scope from text']||0)+1}}
  // "target … an opponent controls" and "on top of its owner's library": the database dropped the scope or put the card at the bottom
  for(const y of r.fx){const q=y.match(/^([^:]*:!*K,[a-z]+,)([a-z])(,[^,]*,[^,]*,[^,]*)(,O)?(,.*)?$/);if(!q||!(q[4]||q[2]==='t'))continue;const k=fx.findIndex(x=>{const z=x.match(/^([^:]*:!*K,[a-z]+,)([a-z])(,[^,]*,[^,]*,[^,]*)(,[^,]*)?(,.*)?$/);return z&&z[1]===q[1]&&(z[2]===q[2]||q[2]==='t'&&z[2]==='s')&&z[3]===q[3]&&!(z[4]||'').replace(',','')&&(z[5]||'')===(q[5]||'')});
    if(k>=0&&!fx.includes(y)){fx[k]=y;gs['target scope or library top from text']=(gs['target scope or library top from text']||0)+1}}
  // "Destroy … It can't be regenerated.": regeneration shields don't save what this card destroys (N:nrg)
  if(/\b(?:It|They|it|they|that creature|those creatures) can't be regenerated\b/.test(o[0]||'')&&!fx.includes('N:nrg')){fx.push('N:nrg');gs['no regeneration']=(gs['no regeneration']||0)+1}
  // "Activate only as a sorcery / once each turn / if …": the database dropped the restriction; take it from the text reader
  {const C={};for(const y of r.fx){const q=y.match(/^([ag][^?:~]*)(?:\?([^:~]*))?[^:]*:/);if(q)(C[q[1]]??=new Set()).add(q[2]||'')}
    for(const b in C){if(C[b].size!==1)continue;const c=[...C[b]][0];if(!c)continue;let hit=0;for(let k=0;k<fx.length;k++){if(fx[k].startsWith(b+'?'+c+':')){hit=1;continue}if(fx[k].startsWith(b+':')){fx[k]=b+'?'+c+fx[k].slice(b.length);hit=1}}
      if(!hit){const B=r.fx.filter(y=>y.startsWith(b+'?')).map(y=>y.slice(y.indexOf(':')));const K=fx.map((x,k)=>/^[ag][^?:~]*:/.test(x)&&B.includes(x.slice(x.indexOf(':')))?k:-1).filter(k=>k>=0);const bs=new Set(K.map(k=>fx[k].slice(0,fx[k].indexOf(':'))));if(K.length&&K.length===B.length&&bs.size===1){for(const k of K)fx[k]=fx[k].replace(':','?'+c+':');hit=1}}
      if(hit)gs['activation restriction from text']=(gs['activation restriction from text']||0)+1;else if(!r.fx.some(y=>fx.includes(y))){un=Math.max(un,1);gs['activation restriction not placed']=(gs['activation restriction not placed']||0)+1}}}
  // "for as long as ~ remains tapped": the database made it last until end of turn or forever; take the text's tie (wt)
  {for(const y of r.fx){const i=y.indexOf(':');if(!/^!*wt,/.test(y.slice(i+1))||fx.includes(y))continue;const b=y.slice(0,i),k=fx.findIndex(x=>x.slice(0,x.indexOf(':'))===b);if(k>=0){fx[k]=y;for(let j=fx.length;j--;)if(j!==k&&fx[j].slice(0,fx[j].indexOf(':'))===b)fx.splice(j,1)}else fx.push(y);gs['remains tapped from text']=(gs['remains tapped from text']||0)+1}
   const need=(o[0]||'').split(/\\n|\n/).filter(l=>/remains tapped/.test(l)||/becomes untapped/.test(l)&&!/^(Inspired|Whenever)\b/.test(l)).length;if(need>fx.filter(x=>/^[^:]*:!*wt,/.test(x)).length)un=Math.max(un,1)}
  // Entwine: every mode must be there, or casting it with entwine drops one silently
  if(/Entwine[ —{]/.test(o[0]||'')){const nb=((o[0]||'').match(/•/g)||[]).length,M=x=>/^S:!/.test(x),one=x=>/^S:!(?!!)/.test(x),key=x=>{const z=x.replace(/^S:!+/,'').split(',');return z[0]==='L'&&z[2]==='T'?'K':z[0]},ks=L=>L.filter(one).map(key).join(' ');
    const D=fx.filter(M),Lr=r.fx.filter(M);if(!nb||/Choose two/.test(o[0]||'')||Lr.some(x=>/^S:!+\?/.test(x))||Lr.filter(one).length!==nb)un=Math.max(un,1);else if(D.filter(one).length!==nb||ks(D)!==ks(Lr)){const k=fx.findIndex(M);for(let j=fx.length;j--;)if(M(fx[j]))fx.splice(j,1);fx.splice(Math.max(0,k),0,...Lr);gs['entwine modes from text']=(gs['entwine modes from text']||0)+1}}
  // Modal spells ("Choose one —" with • modes): the database often split one mode into two ("You draw two cards and you
  // lose 2 life" became two modes) or dropped modes. If its number of modes differs from the text, take the text reader's
  // modes when they match the text; otherwise the card is not automatic, so the player gets a prompt instead of wrong modes.
  if(!/Entwine[ —{]|Spree|Tiered/.test(o[0]||'')&&/(^|\\n|\n)Choose (one|two|three|one or more|one or both|up to [a-z]+|any number)[^•]*—/.test(o[0]||'')&&!/(^|\\n|\n)[^•\n]*(When|Whenever|At the beginning)[^•\n]*choose (one|two|three)/i.test(o[0]||'')){
    const nb=((o[0]||'').match(/•/g)||[]).length,M=x=>/^S:!/.test(x),one=x=>/^S:!(?!!)/.test(x);
    const D=fx.filter(M),Lr=r.fx.filter(M);
    if(nb&&D.length&&D.filter(one).length!==nb){
      const op=x=>x.replace(/^S:!+/,'').split(',')[0];
      // same effects, only grouped wrongly: keep the database's details and group them like the text reader
      if(Lr.filter(one).length===nb&&D.length===Lr.length&&D.every((x,j)=>op(x)===op(Lr[j]))){let j=0;for(let k=0;k<fx.length;k++)if(M(fx[k])){fx[k]=Lr[j].match(/^S:!+/)[0]+fx[k].replace(/^S:!+/,'');j++}gs['modes grouped like the text']=(gs['modes grouped like the text']||0)+1}
      else if(Lr.filter(one).length===nb&&!Lr.some(x=>/^S:!+\?/.test(x))){const k=fx.findIndex(M);for(let j=fx.length;j--;)if(M(fx[j]))fx.splice(j,1);fx.splice(Math.max(0,k),0,...Lr);gs['modes from text']=(gs['modes from text']||0)+1}
      else{un=Math.max(un,1);gs['modes differ from text']=(gs['modes differ from text']||0)+1}}}
  // "tap target creature without flying / an opponent controls": the database dropped the filter
  for(const y of r.fx){const q=y.match(/^([^:]*:!*t,[a-z]+),[^,]+$/);if(!q)continue;const k=fx.indexOf(q[1]);if(k>=0&&!fx.includes(y)){fx[k]=y;gs['tap filter from text']=(gs['tap filter from text']||0)+1}}
  // "target creature you control / with flying gets …": the database dropped the filter
  for(const y of r.fx){const q=y.match(/^([^:]*:!*p,[^,]*,[^,]*,[^,]*),,([^,]+)$/);if(!q)continue;const k=fx.findIndex(x=>x===q[1]||x===q[1]+','||x===q[1]+',,');if(k>=0&&!fx.includes(y)){fx[k]=y;gs['pump filter from text']=(gs['pump filter from text']||0)+1}}
  // "gain control of target creature with power 2 or less / for as long as you control ~": the database made it unconditional and forever
  for(const y of r.fx){const q=y.match(/^([^:]*:!*S,[a-z]+),.+$/);if(!q)continue;const k=fx.indexOf(q[1]);if(k>=0&&!fx.includes(y)){fx[k]=y;gs['control filter or duration from text']=(gs['control filter or duration from text']||0)+1}}
  // "search your library for a creature card with power 2 or less": the database dropped the qualifier
  for(const y of r.fx){const q=y.match(/^([^:]*:!*U,[a-z],[^,]+),([^,]+)$/);if(!q)continue;const k=fx.findIndex(x=>{if(x===q[1].replace(/,[a-z],[^,]+$/,''))return true;const z=x.match(/^([^:]*:!*U,[a-z],[^,]+),?([^,]*)$/);return z&&z[1]===q[1]&&(!z[2]||q[2].split('/').every(a=>a.startsWith(z[2]+'.')||a.split('.').includes(z[2])))&&z[2]!==q[2]});if(k>=0&&!fx.includes(y)){fx[k]=y;gs['search filter from text']=(gs['search filter from text']||0)+1}}
  // "can't attack or block unless …", "as long as …, ~ can't be blocked": the database sometimes made the keyword unconditional
  for(const y of r.fx){const q=y.match(/^N\?\^?[^:]*:B,-?\d+,-?\d+,([^,]+)$/);if(q)for(const k of q[1])if(!r.kw.includes(k)&&f[5].includes(k)){f[5]=f[5].split(k).join('');gs['conditional keyword from text']=(gs['conditional keyword from text']||0)+1}}
  // "~ can't be blocked as long as / if / unless …" that the text reader didn't understand: the database made it unconditional; keep a prompt instead
  {const T=(o[0]||'').replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),'~');if(/(^|\\n|\. )(?:~|This creature) can't be blocked (?:as long as|if|unless) /.test(T)&&!r.kw.includes('0')&&!r.fx.some(y=>/^N\?[^:]*:B,-?\d+,-?\d+,[^,]*0/.test(y))&&f[5].includes('0')){f[5]=f[5].split('0').join('');un=Math.max(un,1);gs['conditional unblockable left to a prompt']=(gs['conditional unblockable left to a prompt']||0)+1}}
  // "whenever one or more creatures you control with flying attack": the database dropped the filter
  for(const y of r.fx){const q=y.match(/^k2=[^:?]+(\?[^:]*)?:(.+)$/);if(!q)continue;const k=fx.indexOf('k2'+(q[1]||'')+':'+q[2]);if(k>=0&&!fx.includes(y)){fx[k]=y;gs['attack trigger filter from text']=(gs['attack trigger filter from text']||0)+1}}
  // "whenever one or more … enter / die": once per event; the database triggered for each of them
  for(const y of r.fx){if(!/^[^:]*\?ob:/.test(y))continue;const k=fx.indexOf(y.replace('?ob:',':'));if(k>=0&&!fx.includes(y)){fx[k]=y;gs['one or more: once per event']=(gs['one or more: once per event']||0)+1}}
  // "Whenever another … dies" must not trigger on its own death
  if(/Whenever another [^,.]*? (?:dies|is put into (?:a|your) graveyard)/.test(o[0]||'')&&!/Whenever [^,.]*? (?:dies|is put into (?:a|your) graveyard)/.test((o[0]||'').replace(/Whenever another [^,.]*?,/g,'')))for(let k=0;k<fx.length;k++)if(/^d[AYO]=[^:]*:/.test(fx[k])&&!/^[^:]*oth/.test(fx[k]))fx[k]=fx[k].replace(/^([^:?]*)(\?([^:]*))?:/,(_,t,q,c)=>t+'?'+(c?c+'&':'')+'oth:');
  // corrections from the text, after all lines are in place
  // "look at the top N cards, put one into your hand": the database often simplified it to drawing; take the text's version
  for(const y of r.fx){const z=y.match(/^([^:]*):(!*)dg,[^,]+,(\d+),hand,/);if(!z)continue;const L=fx.filter(x=>x===`${z[1]}:${z[2]}D,${z[3]},Y`);if(L.length===1&&!fx.includes(y)&&!r.fx.includes(L[0])){fx[fx.indexOf(L[0])]=y;gs['dig instead of draw']=(gs['dig instead of draw']||0)+1}}
  // an effect the database left out although the text reader understands the whole card: a delayed draw (nu), flicker (e), regeneration (rg), the spell exiling itself (xs),
  // damage prevention (pvn), sacrificing itself (ss), exile-and-play (im), "can't block" (nbl), losing life or taking damage yourself (L … Y)
  if(!r.un.length&&!un){const fx0=[...fx],ADD=/^(nu|e|rg|xs|pvn|ss|im|nbl|pc|mb)$/;const opOf=x=>x.slice(x.indexOf(':')+1).split(',')[0].replace(/^!+/,'');
    for(const y of r.fx){const i=y.indexOf(':');if(i<1||y[i+1]==='!'||/^a/.test(y)&&r.ab.filter(a=>a.tr.includes(y.slice(0,i))).length>1)continue; // not for modes, nor two abilities with the same cost
     const tr=y.slice(0,i).replace(/[?~].*$/,''),op=opOf(y),same=fx0.filter(x=>x.slice(0,x.indexOf(':')).replace(/[?~].*$/,'')===tr);
      if(!same.length&&fx.length)continue;const ok=ADD.test(op)&&!same.some(x=>opOf(x)===op)||op==='L'&&/^[^:]*:!*L,[^,]+,Y(,d)?$/.test(y)&&!same.some(x=>opOf(x)==='L');
      if(ok&&!fx.includes(y)){const ph=fx.indexOf(y.slice(0,i)+':p,0,0,');if(ph>=0&&op==='nbl')fx.splice(ph,1);fx.push(y);gs['effect added from text']=(gs['effect added from text']||0)+1}}}
  // lure ("all creatures able to block it do so", kw Y) and "must be blocked if able" (kw k): the database leaves an empty pump or Aura bonus in their place
  for(const y of r.fx){const q=y.match(/^([^:]*):(p|N:A|A),0,0,([^,]*[Yk][^,]*)(,?)$/)||y.match(/^(N):A,0,0,([^,]*[Yk][^,]*),$/);if(!q)continue;const ph=y.startsWith('N:A')?'N:A,0,0,,':y.slice(0,y.indexOf(':'))+':p,0,0,';const k=fx.indexOf(ph);if(k>=0&&!fx.includes(y)){fx[k]=y;gs['lure from text']=(gs['lure from text']||0)+1}}
  // "You control enchanted permanent" (N:cta): the database leaves an empty Aura bonus in its place
  {const Y=r.fx.filter(x=>/^N:xp,[A-Za-z]+$/.test(x));if(Y.length&&!r.fx.includes('N:A,0,0,,')){const k=fx.indexOf('N:A,0,0,,');if(k>=0&&fx.filter(x=>/^N:A,/.test(x)).length===1){fx.splice(k,1);for(const y of Y)if(!fx.includes(y))fx.push(y);gs['Aura protection from text']=(gs['Aura protection from text']||0)+1}}}
  {const y=r.fx.find(x=>/^N:isw,/.test(x));if(y){const k=fx.indexOf('N:A,0,0,,');if(k>=0&&fx.filter(x=>/^N:A,/.test(x)).length===1){fx[k]=y;gs['basic land type Aura from text']=(gs['basic land type Aura from text']||0)+1}}}
  {const y=r.fx.find(x=>/^N:lm,/.test(x));if(y){const k=fx.indexOf('N:A,0,0,,');if(k>=0&&fx.filter(x=>/^N:A,/.test(x)).length===1){if(fx.includes(y))fx.splice(k,1);else fx[k]=y;gs['land mana Aura from text']=(gs['land mana Aura from text']||0)+1}else if(!fx.includes(y))fx.push(y)}}
  {const Y=r.fx.filter(x=>/^N:lza,/.test(x));if(Y.length){for(let k;(k=fx.indexOf('N:A,0,0,,'))>=0;)fx.splice(k,1);for(const y of r.fx.filter(x=>/^N:(lza|A),/.test(x)))if(!fx.includes(y))fx.push(y);gs['loses all abilities from text']=(gs['loses all abilities from text']||0)+1}}
  if(r.fx.includes('N:cta')){const k=fx.indexOf('N:A,0,0,,');if(k>=0&&fx.filter(y=>/^N:A,/.test(y)).length===1){if(fx.includes('N:cta'))fx.splice(k,1);else fx[k]='N:cta';gs['control Aura from text']=(gs['control Aura from text']||0)+1}else if(!fx.includes('N:cta'))fx.push('N:cta')}
  // granted flashback (zg …,fb / fba) and switched power and toughness (swp): the database leaves an empty pump in its place
  for(const y of r.fx){const q=y.match(/^([^:]*):!?(zg,[^,]*,fb|fba,.*|swp,[ST]|fz,[mn]|nbl,[2-5])$/);if(!q||fx.includes(y))continue;const k=fx.findIndex(x=>new RegExp('^'+q[1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+':!?[pbB],0,0,$').test(x));if(k>=0){fx[k]=fx[k].includes(':!')?q[1]+':!'+q[2]:y;gs['granted flashback from text']=(gs['granted flashback from text']||0)+1}}
  // "reveals their hand, you choose a … card, that player discards it": the database often lets the player choose (Q,1,T); take the text's choice by you (c) and its filter
  for(let k=0;k<fx.length;k++){const z=fx[k].match(/^([^:]*):Q,([^,]+),([TO])$/);if(!z)continue;const y=r.fx.find(y=>y.startsWith(`${z[1]}:Q,${z[2]},${z[3]},c,`));if(y){fx[k]=y;gs['you choose the discard']=(gs['you choose the discard']||0)+1}}
  // a removal or damage line without the target's filter (Abrupt Decay hitting lands, Royal Assassin any creature): take the text's filter when all else agrees
  for(let k=0;k<fx.length;k++){const i=fx[k].indexOf(':');if(i<0)continue;const tr=fx[k].slice(0,i),a=fx[k].slice(i+1).split(',');if(!/^!?K$/.test(a[0])||a[5])continue;
    const y=r.fx.find(y=>{const j=y.indexOf(':');if(y.slice(0,j)!==tr)return false;const b=y.slice(j+1).split(',');if(b[0]!==a[0]||!b[5]||/atkr|blkr/.test(b[5]))return false;for(let q=0;q<Math.max(a.length,b.length);q++)if(q!==5&&(a[q]||'')!==(b[q]||''))return false;return true});
    if(y){fx[k]=y;gs['target filter from text']=(gs['target filter from text']||0)+1}}
  // more arguments the database left empty while the text reader fills them and agrees on all else: counters on a target of a type (P), "other" creatures (B),
  // all players' creatures for lords (N … A), "up to N targets", which land a karoo returns (k), wipes of a kind (W), "until ~ leaves" exile (K … U)
  // "+1/-1": the database often lost the minus sign of the toughness (Breathstealer, Cavern Crawler)
  for(let k=0;k<fx.length;k++){const i=fx[k].indexOf(':');if(i<0)continue;const tr=fx[k].slice(0,i),a=fx[k].slice(i+1).split(',');if(a[0]!=='b'||!/^\d+$/.test(a[2]||''))continue;const w=[...a];w[2]='-'+a[2];const y=tr+':'+w.join(',');if(r.fx.includes(y)){fx[k]=y;gs['minus toughness']=(gs['minus toughness']||0)+1}}
  // "its controller" / "that player": the database has a chosen target player (T); the text names the target's controller (Z) or the damaged player (X, combat damage triggers)
  for(let k=0;k<fx.length;k++){const z=fx[k].match(/^([^:]*):(L|D|Q),([^,]+),T$/);if(!z)continue;for(const w of['Z','X']){if(w==='X'&&!/^x?h$/.test(z[1]))continue;const y=`${z[1]}:${z[2]},${z[3]},${w}`;if(r.fx.includes(y)){fx[k]=y;gs['its controller']=(gs['its controller']||0)+1;break}}}
  // "each other creature you control": counters for all but the source (P … O instead of A)
  for(let k=0;k<fx.length;k++){const z=fx[k].match(/^([^:]*):P,([^,]+),A(,.*)?$/);if(!z)continue;const y=`${z[1]}:P,${z[2]},O${z[3]||''}`;if(r.fx.includes(y)){fx[k]=y;gs['other counters']=(gs['other counters']||0)+1}}
  {const OK={P:[3,4],'!P':[3],B:[4,5],N:[6],k:[2],W:[4],'!W':[4],E:[4],K:[5,6,7],'!K':[5,6,7]};
  for(let k=0;k<fx.length;k++){const i=fx[k].indexOf(':');if(i<0)continue;const tr=fx[k].slice(0,i),a=fx[k].slice(i+1).split(','),J=OK[a[0]];if(!J)continue;
    const y=r.fx.find(y=>{const j=y.indexOf(':');if(y.slice(0,j)!==tr)return false;const b=y.slice(j+1).split(',');if(b[0]!==a[0])return false;const D=[];for(let q=0;q<Math.max(a.length,b.length);q++)if((a[q]||'')!==(b[q]||''))D.push(q);
      return D.length>=1&&D.length<=2&&D.every(q=>J.includes(q)&&!a[q]&&!!b[q]&&!/atkr|blkr/.test(b[q]))});
    if(y){fx[k]=y;gs['empty argument from text']=(gs['empty argument from text']||0)+1}}}
  // the text reader understood the whole Aura or Equipment and found its grant (N:ga,X …): the database's empty Aura bonus goes
  if(!r.un.length&&!un&&r.fx.some(x=>/^N:ga,X,/.test(x))&&!r.fx.includes('N:A,0,0,,')){for(let k;(k=fx.indexOf('N:A,0,0,,'))>=0;)fx.splice(k,1);for(const y of r.fx)if(/^N:ga,X,/.test(y)&&!fx.includes(y))fx.push(y);gs['granted ability from text']=(gs['granted ability from text']||0)+1}
  /* "Enchanted/Equipped creature doesn't untap …" (N:A,0,0,e,): the keyword joins the database's bonus for the host, or stands alone */if(r.fx.includes('N:A,0,0,e,')){const A=fx.map((x,k)=>[x,k]).filter(([x])=>/^N:A,-?\d+,-?\d+,[^,]*,$/.test(x));if(A.length===1){const[x,k]=A[0],a=x.split(',');if(!a[3].includes('e')){a[3]+='e';fx[k]=a.join(',')}}else if(!A.length)fx.push('N:A,0,0,e,');gs['does not untap from text']=(gs['does not untap from text']||0)+1}
  /* a counterspell with a mana value filter ("counter target spell with mana value 2"): the text reader's filtered counter replaces the database's unfiltered one */for(const y of r.fx){const m=y.match(/^([^:]*):C,[Acnis],[^,]*,[^,]+$/);if(!m)continue;const k=fx.findIndex(x=>x.startsWith(m[1]+':C,')&&x.split(',').length<4);if(k>=0){fx[k]=y;gs['counter filter from text']=(gs['counter filter from text']||0)+1;if([].concat(r.un||[]).some(u=>/counter target/i.test(String(u))))un=Math.max(un||0,1)}}
  // an empty pump or Aura bonus that the database left where it could not express an effect: the card is not automatic; the text reader's prompt takes its place when it has one
  if(!un&&r){const PH=x=>/^[^:]*:!*[pbB],0,0,$/.test(x)||x==='N:A,0,0,,'&&fx.filter(y=>/^N:A,/.test(y)).length===1,L=fx.filter(PH);
    if(L.length){un=L.length;gs['empty effect is not automatic']=(gs['empty effect is not automatic']||0)+1;for(const x of L){const t=x.slice(0,x.indexOf(':')),q=r.fx.find(y=>y.startsWith(t.replace(/!+$/,'')+':?,'));if(q&&!t.includes('!')&&t!=='N')fx[fx.indexOf(x)]=q}}}
  // a condition ("as long as …") the text reader could not read, while the database has no condition at all: not automatic
  if(!un&&[].concat(r.un||[]).some(u=>/^(?:(?:Threshold|Metalcraft|Delirium|Hellbent|Ferocious|Spell mastery|Coven|Corrupted|Formidable|Raid|Domain|Max speed) — )?(?:As long as [^,]+, |(?:(?!for as long as).)* as long as )/.test(String(u))&&!/for as long as/.test(String(u)))){un=1;gs['conditional bonus not read']=(gs['conditional bonus not read']||0)+1}
  /* mana flag z from the text ("~ doesn't untap during your next untap step" after colored mana): joins the database's mana */if(r&&/:[^:]*z[^:]*$/.test(r.mana||'')&&f[6]&&!(f[6].split(':')[2]||'').includes('z')){f[6]=f[6].replace(/:([^:]*)$/,(x,g)=>':'+g+'z');gs['mana rider from text']=(gs['mana rider from text']||0)+1}
  f[7]=[...new Set(fx)].join(';');un=Math.max(0,un-fein(f,o[0]));
  // a target restriction the database cannot express ("destroy target creature that was dealt damage this turn", "with mana value X"), while the text reader left the sentence open: not automatic
  if(!un&&r){const fx=f[7].split(';'),U=[].concat(r.un||[]).map(String),RX=/\btarget (?:[\w'-]+ ){0,4}?(that was dealt damage|that dealt damage|with mana value X|with power X|with toughness X|with the (greatest|lowest|highest)|with total power|with power or toughness|that blocked or was blocked|that isn't enchanted|with an? [a-z]+ counter on it|power less than|greater than or equal to|less than or equal to)/;
    let bad=U.some(u=>RX.test(u))&&!fx.some(x=>/#x|\.(lt|mv|eq|pw|pl|tg|tq)/.test(x));if(!bad)for(const u of U){const m=u.match(/\btarget (?:[\w'-]+ ){0,4}?with mana value (\d+)( or (less|greater))?\b/);if(m){const tk=m[3]==='less'?'lt'+(+m[1]+1):m[3]==='greater'?'mv'+m[1]:'eq'+m[1];if(!fx.some(x=>new RegExp('\\b'+tk+'\\b').test(x)))bad=true}}
    if(bad){un=1;gs['target restriction the database lacks']=(gs['target restriction the database lacks']||0)+1}}
  // backup: the abilities it hands on are the card's final ones (after fein fills the database's filters)
  {const fx=f[7]?f[7].split(';'):[];for(let k=0;k<fx.length;k++){const z=fx[k].match(/^e:bku,(\d+),([^,]*),(.*)$/);if(!z)continue;const own=fx.filter((x,j)=>j!==k),G=[];let bad=0;
    for(const g0 of z[3].split('^').filter(Boolean)){const g=g0.replace(/@/g,',');if(own.includes(g)){G.push(g0);continue}const t=g.slice(0,g.indexOf(':')),c=own.filter(x=>x.slice(0,x.indexOf(':'))===t);if(c.length===1&&!/[@^]/.test(c[0]))G.push(c[0].replace(/,/g,'@'));else bad=1}
    if(bad){fx.splice(k,1);un++;k--}else fx[k]=`e:bku,${z[1]},${z[2]},${G.join('^')}`}f[7]=fx.join(';')}
  f[9]=un||'';if(!f[0].startsWith('>')){if(!o[0])st.ohne++;else if(!un)st.voll++;else if(hint&&hint>=un)st.hinweis++;else if(cov||fx.length)st.teil++;else st.nichts++}
  out.push(f.join('\t').replace(/\t+$/,''))}
// append new tokens and resolve references
// token specs follow a comma and contain no closing brace; prompt texts with {X} and ~ are left alone
let lines=out.map(l=>l.replace(/(?<=[,@])\{[^,;@§\t}]*~[^,;@§\t}]*/g,s=>String(vm.runInContext('tokIx',ctx)(s))));
const tk=[...B.split('\n'),...X.TOK.slice(n0).map(c=>[c.n,c.col,c.t,c.p!=null?c.p+'/'+c.q:'',c.kw,c.mana?c.mana.c+':'+c.mana.n+':'+c.mana.f:''].join('\t'))];
// g[9]=3: gzip header says Unix on every platform, so cards.gz is byte-identical wherever it is built
const txt=lines.join('\n')+'\n===\n'+tk.join('\n');fs.writeFileSync('cards.txt',txt);const g=zlib.gzipSync(txt,{level:9});g[9]=3;fs.writeFileSync('cards.gz',g);
{const N=new Set(out.map(l=>l.split('\t')[0].replace(/^>/,'')));for(const k in REG)if(!N.has(k))console.log('Rule without card:',k)}console.log(gs);console.log(st,{added,addQ,agree,tok:tk.length-n0},txt.length,g.length);
if(process.argv[2]){console.log(Object.entries(mis).sort((a,b)=>b[1].length-a[1].length).slice(0,+process.argv[2]).map(([k,v])=>v.length+' '+k+'   ['+v.slice(0,2)+']').join('\n'));console.log(Object.entries(unT).sort((a,b)=>b[1]-a[1]).slice(0,+process.argv[2]).map(x=>x[1]+' '+x[0]).join('\n'))}
