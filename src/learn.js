// ---------- Translate card text into rules ----------
// Uses the same shorthand as the database. Whatever isn't understood appears at the right moment as a prompt with the original text.
const LK={flying:'F',reach:'R',trample:'T',haste:'H',vigilance:'V',deathtouch:'D',lifelink:'L','first strike':'1','double strike':'2',indestructible:'I',hexproof:'X',shroud:'X',menace:'M',flash:'f',defender:'d',ward:'W',undying:'u',persist:'p',myriad:'&',fear:'i',infect:'n',wither:'o',intimidate:'i',delve:'v',improvise:'%',convoke:'$',swampwalk:'s',islandwalk:'w',forestwalk:'K',mountainwalk:'Q',plainswalk:'P',shadow:'0',horsemanship:'0',flanking:'h'};
const LNULL=/^(partner( with .+)?|partner—.+|choose a background|changeling|devoid|companion.*|friends forever|doctor's companion|split second|ascend|devoid|banding|start your engines!|read ahead|protection from .+)$/i;
const LN={a:'1',an:'1',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9',ten:'10',twelve:'12',thirteen:'13',twenty:'20',x:'x','that many':'@','that much':'@'};
const LNR='(a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|thirteen|twenty|x|\\d+|that many|that much)';
const ln=s=>{s=s.toLowerCase();return/^\d+$/.test(s)?s:LN[s]??null};
let LTY=null;const ltypes=()=>{if(LTY)return LTY;LTY=new Map();for(const c of new Set(DB.values()))for(const x of[c,c.back])if(x&&!/^Plane\b(?!swalker)|Scheme/.test(x.t))for(const t of x.t.split(' '))if(/^[A-Z][a-z'-]+$/.test(t)&&t.length>2)LTY.set(t.toLowerCase(),t);for(const c of TOK)for(const t of c.t.split(' '))if(/^[A-Z][a-z]+$/.test(t))LTY.set(t.toLowerCase(),t);return LTY};
const lcol={white:'White',blue:'Blue',black:'Black',red:'Red',green:'Green',colorless:'Colorless'};
const sing=w=>{const T=ltypes();if(T.has(w))return T.get(w);for(const[a,b]of[[/ves$/,'f'],[/ies$/,'y'],[/es$/,''],[/s$/,''],[/men$/,'man'],[/ves$/,'fe']]){const x=w.replace(a,b);if(x!==w&&T.has(x))return T.get(x)}return null};
// description of a card → {flt, ts, who, other}
// kinds of counters: +1/+1 → p1, −1/−1 → m1, keyword counters → letter, otherwise the name
const lck=k=>{k=k.toLowerCase().replace(/−/g,'-').trim();return k==='+1/+1'?'p1':k==='-1/-1'?'m1':k==='loyalty'?'loy':LK[k]&&/^[FRTHVDL12IXM]$/.test(LK[k])?LK[k]:/^[a-z]+$/.test(k)?k:null};
const LKI="(\\+1\\/\\+1|[−-]1\\/[−-]1|[a-z]+(?: strike)?)",CTG=/^(fade|stun|shield|finality|time|.|p1|m1|loy)$/;
function lput(n,k,w,X){ // "put N K counters on W"
  k=lck(k);if(!k||!n)return null;w=w.toLowerCase().trim();let W=null,flt='',mx='',q;
  if(/^(~|it|this \w+|itself|him|her|them)$/.test(w))W=w==='them'?null:w==='it'?'I':'S';else if(/^that (creature|permanent|token|artifact)$/.test(w))W='J';else if(/^(equipped|enchanted) creature$/.test(w))W='X';
  else if(/^each other creature you control$/.test(w))W='O';else if(q=w.match(/^each (?:of up to|of) (\w+)(?: other)? (target .+)$/)){mx=ln(q[1]);if(!mx)return null;const z=lnp(q[2]);if(!z)return null;W='T';flt=z.flt==='Creature'?'':z.flt}
  else if(q=lnp(w)){if(!/c/.test(q.ts))return k!=='p1'&&/target/.test(w)?null:null;flt=q.flt==='Creature'?'':q.flt;if(/target/.test(w))W='T';else if(/^each /.test(w))W=q.who==='Y'?q.other?'O':'A':q.who==='O'?'Q':null;if(W==='T'&&/^up to (two|three)/.test(w))mx=ln(w.match(/^up to (two|three)/)[1])}
  if(!W)return null;const neg=k==='m1';if(k==='p1'||neg){if(neg&&!/^\d+$|^x$/.test(n))return null;return['P,'+(neg?'-':'')+n+','+W+(flt||mx?','+flt:'')+(mx?','+mx:'')]}
  if(k==='loy')return null;if((W==='S'||W==='I')&&!CTG.test(k)){X&&(X.qn=k);return['qc,'+n]}if(mx)return null;return[`ct,${k},${n},${W}${flt?','+flt:''}`]}
function lnp(s){
  let c0=s.match(/^(.*?) with (?:a|one or more) (?:(\+1\/\+1|[−-]1\/[−-]1) )?counters? on (?:it|them)$/i);if(c0){const q=lnp(c0[1]);if(!q)return null;const f=c0[2]?c0[2][0]==='+'?'p1c':'m1c':'ctr';return{...q,flt:q.flt.split('/').map(x=>(x?x+'.':'')+f).join('/')}}
  let t=s.toLowerCase().trim().replace(/^(target|a|an|each|all|up to (?:one|two|three|x)(?: other)?(?: target)?|any number of|one or more|any|the) /,'').replace(/^target /,''),who='A',other=0,m,ad=[];
  t=t.replace(/\b(non-?\w+), (?=non-?\w+)/g,'$1 ');
  if(/^(other|another) /.test(t)){other=1;t=t.replace(/^(other|another) (target )?/,'')}
  t=t.replace(/ (?:that )?(you control|you own|an opponent controls|your opponents control|you don't control|you don’t control|defending player controls|that player controls|on the battlefield)$/,(_,w)=>{who=/^you (control|own)/.test(w)?'Y':/on the/.test(w)?'A':'O';return''});
  if(m=t.match(/ with (power|mana value|toughness) (\d+) or (less|greater)$/)){if(m[1]==='toughness')return null;if(m[1]==='power')ad.push(m[3]==='less'?'pl'+(+m[2]+1):'pw'+m[2]);else ad.push(m[3]==='less'?'lt'+(+m[2]+1):'mv'+m[2]);t=t.slice(0,m.index)}
  if(m=t.match(/ with(out)? flying$/)){ad.push(m[1]?'nofly':'fly');t=t.slice(0,m.index)}
  if(/ (with|that|from|named|of|if|whose|among|other than) /.test(' '+t+' '))return null;
  t=t.replace(/ (cards?|spells?)$/,'').replace(/^(cards?|spells?)$/,'permanent').replace(/^nonbasic land$/,'land');
  const parts=t.split(/,? (?:and\/or|or|and) |, /),out=[],ts=new Set();let pre=[];
  for(let i=0;i<parts.length;i++){const ws=parts[i].trim().split(' ');let mods=[],noun=0,tk=null;
    for(const w0 of ws){const w=w0.replace(/^non-/,'non');let x;
      if(/^permanents?$/.test(w)){noun=1;tk='caepl'}
      else if(w==='tokens'||w==='token'){mods.push('token');noun=1}
      else if(w==='nontoken')mods.push('nontoken');
      else if(/^(attacking|tapped|untapped|blocking|chosen|enchanted|equipped|modified|historic)$/.test(w)){if(w==='attacking')mods.push('atkr');else if(w==='blocking')mods.push('blkr');else if(w==='tapped')mods.push('tapped');else if(w==='modified')mods.push('mod');else if(w==='historic')mods.push('hist');else return null}
      else if(w==='multicolored')mods.push('multi');else if(w==='monocolored')mods.push('mono');
      else if(lcol[w])mods.push(lcol[w]);
      else if(/^non/.test(w)&&(x=lcol[w.slice(3)]||sing(w.slice(3))))mods.push('non'+x);
      else if(w==='legendary')mods.push('Legendary');else if(w==='basic')mods.push('Basic');
      else if(x=sing(w)){mods.push(x);noun=1;tk={Creature:'c',Artifact:'a',Enchantment:'e',Planeswalker:'p',Land:'l'}[x]||(/^(Plains|Island|Swamp|Mountain|Forest)$/.test(x)?'l':/^(Equipment|Vehicle|Treasure|Food|Clue|Blood)$/.test(x)?'a':/^Aura$/.test(x)?'e':'c')}
      else return null}
    if(!noun&&i<parts.length-1&&mods.length){pre.push(mods);continue}
    if(!noun&&!mods.length)return null;
    let k=tk||'caepl';if(mods.includes('nonLand'))k=k.replace('l','');if(mods.includes('nonCreature'))k=k.replace('c','');
    for(const p of[...pre,mods]){const q=p===mods?mods:[...p,...mods.filter(x=>!lcol[x.toLowerCase()]&&!/^(atkr|blkr|tapped)$/.test(x))];out.push([...q,...ad].join('.'))}pre=[];for(const x of k)ts.add(x)}
  if(!out.length)return null;
  return{flt:out.includes('')?'':[...new Set(out)].join('/'),ts:[...ts].join(''),who,other}}
const lkw=s=>{let o='';for(const k of s.toLowerCase().split(/,? and |, /)){const c=LK[k.trim().replace(/ until end of turn$/,'')];if(!c)return null;o+=c}return o};
// amount: "X, where X is …", "for each …", "equal to …"
function lcount(s){s=s.toLowerCase().trim().replace(/[.]$/,'');let m;
  if(m=s.match(/^(?:the number of )?(.+?) in your graveyard$/)){const q=lnp(m[1]);return q&&'g'+q.flt}
  if(/^(the number of )?cards in your hand$/.test(s))return'hn';if(/^creatures? in your party$/.test(s))return'pty';if(m=s.match(/^your devotion to (white|blue|black|red|green)$/))return'v'+({white:'W',blue:'U',black:'B',red:'R',green:'G'})[m[1]];if(/^(the number of )?(your )?opponents?( you have)?$/.test(s))return'fo';
  if(/^creatures? that died this turn$|^the number of creatures that died this turn$/.test(s))return'dn';
  if(/^(its|that creature's) power$/.test(s))return'tp';if(/^(its|that creature's) toughness$/.test(s))return'tt';if(/^~'s power$/.test(s))return'op';if(/^(its|that (?:card|spell|creature)'s) mana value$/.test(s))return'tm';if(/^the sacrificed creature's power$/.test(s))return'sp';if(/^the sacrificed creature's toughness$/.test(s))return'st';
  {const q=s.match(/^(?:the number of )?(\+1\/\+1|[a-z]+)? ?counters? on (~|it|this \w+)$/);if(q){const k=q[1]&&lck(q[1]);return!q[1]?'cs':k==='p1'?'c1':k&&CTG.test(k)?'c:'+k:k?'qc':null}}
  if(/^(the )?(life lost|damage dealt|life gained) this way$/.test(s))return'@';if(/^the greatest power among creatures you control$/.test(s))return'gp';if(/^(?:the number of )?attacking creatures?$/.test(s))return'aCreature.atkr';if(/^(?:the number of )?cards? you've drawn this turn$/.test(s))return'dwn';
  if(m=s.match(/^(?:the number of )?(?:other )?(.+?) (you control|on the battlefield)$/)){const q=lnp(m[1]+' '+m[2]);return q&&(m[2]==='you control'?'n':'a')+q.flt}
  return null}
const P2=(a,b)=>{const f=x=>x.replace('−','-').replace('+','').toLowerCase();return[f(a),f(b)]};
const tokSpec=(n,pt,col,kw,t)=>'{'+[n,pt||'',col||'',kw||'',t].join('~');
const lcols=s=>[...'WUBRG'].filter((_,i)=>['white','blue','black','red','green'][i]&&s.includes(['white','blue','black','red','green'][i])).join('');
const NT={treasure:1,food:1,clue:1,blood:1,map:1,powerstone:1};
// a clause → list of effects, null = not understood, [] = no effect
// vote: will of the council (w) or council's dilemma (d) → 'vt,MODE,A,B,COMMANDS A,COMMANDS B' (commands joined with §, commas as @)
function lvote(wa,wb,rest){const q=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),E=x=>{const r=leff(x);return r.ok&&!r.pay&&!r.cnd&&r.fx.length&&r.fx.every(f=>!/^!|[@§;:]|(^|,)T(,|$)/.test(f))?r.fx:null},J=L=>L.map(x=>x.replace(/,/g,'@')).join('§');let m;
  rest=rest.trim().replace(/\.$/,'');
  if(m=rest.match(new RegExp(`^if ${q(wa)} gets more votes, (.+?)\\. if ${q(wb)} gets more votes or the vote is tied, (.+)$`,'is'))){const A=E(m[1]),B=E(m[2]);return A&&B?`vt,w,${wa},${wb},${J(A)},${J(B)}`:null}
  const P={[wa]:[],[wb]:[]},W=`(${q(wa)}|${q(wb)})`;
  for(const s0 of rest.split(/(?<=\.)\s+/)){const s=s0.replace(/\.$/,'');let k;
    if(k=s.match(new RegExp(`^for each ${W} vote, (.+)$`,'i'))){const f=E(k[2]);if(!f)return null;P[k[1].toLowerCase()].push(...f);continue}
    const re=new RegExp(`(.+?) for each ${W} vote(?:,? and |$)`,'giy');let at=0,subj=null,y;re.lastIndex=0;
    while(at<s.length&&(y=re.exec(s))){at=re.lastIndex;let c=y[1].trim(),f=E(c);if(!subj)subj=(c.match(/^(each opponent|each player|target opponent|you) /i)||[])[1];if(!f&&subj)f=E(subj+' '+c);if(!f)return null;P[y[2].toLowerCase()].push(...f)}
    if(at<s.length)return null}
  return P[wa].length||P[wb].length?`vt,d,${wa},${wb},${J(P[wa])},${J(P[wb])}`:null}
function lcl(s,X){
  s=s.trim().replace(/\s*[.]$/,'').replace(/^(then|and|also) /i,'').replace(/^you may /i,'');let m,q,n;const L=s.toLowerCase();
  const tail=(re)=>{const r=s.match(re);return r};
  if(m=s.match(/^~ deals (\d+) damage to that creature$/i))return['sj,#'+m[1]];
  if(m=s.match(/^(create .+? tokens?(?: with .+?)? that(?:'s| are) tapped and attacking)\. (sacrifice|exile) (?:them|it|that token|those tokens) at the beginning of the next end step$/i)){const r=lcl(m[1],X);if(!r||r.length!==1||!/^O,.*,a$/.test(r[0]))return null;return[r[0]+(/sac/i.test(m[2])?'s':'x')]}
  if(/^~ can attack this turn as though it didn't have defender$/i.test(s))return['adf'];
  if(m=s.match(/^that player draws (an|two) additional cards?$/i))return['D,'+ln(m[1])+',P'];
  if(m=s.match(/^(.+? each creature you control)\. (?:those creatures|they) (?:each )?gain (.+?) until end of turn$/i)){const r=lcl(m[1],X),k=lkw(m[2]);return r&&k?[...r,`B,0,0,${k}`]:null}
  if((m=s.match(/^until end of turn, ((?:target|each|all|other|~|creatures|it)\b[^",]*? (?:gets?|gains?|has|have) [^",]+)$/i))&&!/ until end of turn$/i.test(m[1]))return lcl(m[1]+' until end of turn',X);
  if(/^(shuffle|shuffle your library|then shuffle|that player shuffles|reveal (?:it|that card|them|those cards)|activate (?:this ability )?only (?:as a sorcery|once each turn|during your turn)|do this only once each turn|this ability triggers only once each turn|it can't be regenerated|they can't be regenerated|choose new targets for the copy|you may choose new targets for the copy)$/i.test(s))return[];
  // look at the top N, take K (dg,N,K,hand,bot|gy,FILTER)
  if(m=s.match(/^look at the top (\w+) cards of your library\. (?:then )?put (\w+) of (?:them|those cards) into your hand and the (?:rest|other|others) (on the bottom of your library in (?:any|a random) order|into your graveyard)$/i)){const n=ln(m[1]),k=ln(m[2]);return n&&k&&/^\d+$/.test(n+k)?[`dg,${n},${k},hand,${/graveyard/i.test(m[3])?'gy':'bot'}`]:null}
  // general dig: look at the top N, put K (matching cards) into hand or onto the battlefield, the rest to the bottom/graveyard/top
  if(m=s.match(/^look at the top (\w+) cards of your library\. (?:then )?(?:you may )?(?:reveal|put) (up to )?(\w+) (?:of (?:them|those cards)|(.+?) cards? (?:with mana value (\d+) or less )?from among (?:them|those cards))(?: and put (?:it|them|that card|those cards|the revealed cards))? (into your hand|onto the battlefield(?: tapped)?)(?:,? and|\.) (?:then )?(?:put )?(?:the )?(?:rest|other|others) (on the bottom of your library(?: in (?:any|a random) order)?|into your graveyard|(?:back )?on top of your library in any order)(?:\. (.+))?$/i)){
    const n=ln(m[1]),k=ln(m[3]);if(!n||!k||!/^\d+$/.test(n)||!/^(\d+|x)$/.test(k))return null;let F='';if(m[4]){q=lnp(m[4].replace(/^(?:a|an|any number of) /i,'')+' card');if(!q||/[!:;,]/.test(q.flt))return null;F=/^(?:a |an )?permanent$/i.test(m[4])?'perm':q.flt==='caepl'?'':q.flt;if(m[5])F=(F||'Card')+'.lt'+(+m[5]+1)}
    const bf=/battlefield/i.test(m[6]),rest=/graveyard/i.test(m[7])?'gy':/top/i.test(m[7])?'top':'bot';if(bf&&!F)return null;const D=`dg,${n},${k},${bf?'bf':'hand'},${rest}${F||bf?','+F:''}${bf&&/tapped/i.test(m[6])?',t':''}`;
    if(!m[8])return[D];const r=lcl(m[8],X);return r&&[D,...r]}
  if(m=s.match(/^look at the top (\w+) cards of your library\. you may reveal (?:a|an) (.+?) card from among them and put (?:it|that card) into your hand\. (?:then )?put the rest (on the bottom of your library in (?:any|a random) order|into your graveyard)$/i)){const n=ln(m[1]);q=lnp(m[2]+' card');return n&&/^\d+$/.test(n)&&q?[`dg,${n},1,hand,${/graveyard/i.test(m[3])?'gy':'bot'},${q.flt==='caepl'?'':q.flt}`]:null}
  // reveal the top N and put all matching cards somewhere (dg with no upper limit)
  if(m=s.match(/^reveal the top (\w+) cards of your library\. put all (.+?) cards?(?: with mana value (\d+) or less)? (?:revealed this way|from among them) (into your hand|onto the battlefield(?: tapped)?) and the rest (on the bottom of your library in (?:any|a random) order|into your graveyard)$/i)){const n=ln(m[1]);q=lnp(m[2]+' card');if(!n||!/^\d+$/.test(n)||!q||/[!:;,]/.test(q.flt)||q.flt==='caepl')return null;let F=q.flt;if(m[3])F+='.lt'+(+m[3]+1);const bf=/battlefield/i.test(m[4]);return[`dg,${n},99,${bf?'bf':'hand'},${/graveyard/i.test(m[5])?'gy':'bot'},${F}${bf&&/tapped/i.test(m[4])?',t':''}`]}
  // damage, then "if that creature would die this turn, exile it instead" (K flag X)
  if(m=s.match(/^(.+? deals \S+ damage to [^.]+?)\. if (?:that creature(?: or planeswalker)?|a creature dealt damage this way|that permanent) would die this turn, exile it instead$/is)){const r=lcl(m[1],X);if(!r||r.length!==1||!/^K,[^,]*c/.test(r[0]))return null;const z=r[0].split(',');while(z.length<8)z.push('');if(z[7])return null;z[7]='X';return[z.join(',')]}
  // threaten: gain control until end of turn, untap, haste
  if(m=s.match(/^gain control of target (creature|artifact or creature|creature or artifact) until end of turn\. untap (?:that creature|it|that permanent)\. (?:it|that creature|that permanent) gains haste until end of turn(?:\. (.+))?$/i)){const S0=`S,${/artifact/i.test(m[1])?'ca':'c'},e`;if(!m[2])return[S0];const r=lcl(m[2],X);return r&&[S0,...r]}
  // voting (will of the council, council's dilemma)
  if(m=s.match(/^(?:(?:will of the council|council's dilemma) — )?starting with you, each player votes for ([a-z][a-z' ]*?) or ([a-z][a-z' ]*?)\. (.+)$/is)){const r=lvote(m[1].toLowerCase(),m[2].toLowerCase(),m[3]);return r&&[r]}
  // Eldrazi Spawn (0/1) and Scion (1/1) tokens with "Sacrifice this: Add {C}"
  if(m=s.match(/^create (a|an|one|two|three|four|five|x) (0\/1|1\/1) colorless eldrazi (spawn|scion) creature tokens?(?: with "sacrifice (?:~|this (?:token|creature)): add \{c\}\.")?(?:\. (?:it has|they have) "sacrifice (?:~|this (?:token|creature)): add \{c\}\.")?"?(?:\.? (.+))?$/i)){if((m[2]==='0/1')!==(m[3].toLowerCase()==='spawn'))return null;const n=ln(m[1]);if(!n)return null;const O=`O,${n},${m[3].toLowerCase()==='spawn'?9:16},Y`;if(!m[4])return[O];const r=lcl(m[4],X);return r&&[O,...r]}
  // "Add an amount of {G} equal to …" (Marwyn, Karametra's Acolyte)
  if(m=s.match(/^add an amount of \{([wubrgc])\} equal to (.+)$/i)){const k=lcount(m[2]);return k?[`M,${m[1].toUpperCase()},${k}`]:null}
  // bite: one creature deals damage equal to its power to another
  if(/^target creature you control deals damage equal to its power to (?:target|up to one target) creature(?: or planeswalker)?(?: you don't control| an opponent controls)$/i.test(s))return['F,C,,1'];
  // amount suffix
  let cnt=null;if(m=s.match(/^(.*?),? (?:where x is|for each) (.+)$/i)){cnt=lcount(m[2]);if(!cnt)return null;s=m[1]}
  else if(m=s.match(/^(.*?) (?:cards |life |damage )?equal to (.+?)( to .+)?$/i)){cnt=lcount(m[2]);if(!cnt)return null;const h=m[1],w=m[3]||'';
    if(m=h.match(/^(?:you )?(gain|lose|draw|mill)$/i))return[({gain:'H,',lose:'L,',draw:'D,',mill:'I,'})[m[1].toLowerCase()]+cnt+(/gain/i.test(m[1])?'':',Y')];
    if(m=h.match(/^(each opponent|target (?:player|opponent)|each player|that player|its controller) (loses|mills|gains|draws)$/i)){const a=lwho(m[1]);return a&&m[2]!=='gains'?[({loses:'L,',mills:'I,',draws:'D,'})[m[2].toLowerCase()]+cnt+','+a]:null}
    if(/^(~|it|that creature|this creature) deals$/i.test(h)&&w)return ldmg(cnt,w.slice(4));return null}
  const N=v=>{const k=ln(v);if(k==null)return null;if(!cnt)return k;return k==='1'||k==='x'?cnt:cnt+'*'+k};
  const R=re=>m=s.match(new RegExp('^(?:'+re.replace(/#/g,LNR)+')$','i'));
  if(R("~ deals # damage to (.+)")||R('it deals # damage to (.+)')||R('this creature deals # damage to (.+)'))return(n=N(m[1]))&&ldmg(n,m[2]);
  if(R('prevent the next # damage that would be dealt to (any target|target creature or player|target creature|target player|you|~) this turn')){n=N(m[1]);const w=m[2].toLowerCase();return n&&[`pvn,${/any|or player/.test(w)?'cpf':w==='target creature'?'c':w==='target player'?'f':w==='you'?'Y':'S'},${n}`]}
  if(/^your opponents can't cast spells this turn$/i.test(s))return['ncO'];if(/^target player can't cast spells this turn$/i.test(s))return['ncO,T'];
  if(R("(?:you )?draw # cards? at the beginning of the next turn's upkeep"))return(n=N(m[1]))&&[`nu,D,${n},Y`];
  if(R('draw # (?:additional )?cards?')||R('you draw # cards?'))return(n=N(m[1]))&&[`D,${n},Y`];
  if(R('draw # cards?,? (?:and|then) discard # cards?'))return[`D,${N(m[1])},Y`,`Q,${ln(m[2])},Y`];
  if(R('discard # cards?,? then draw # cards?'))return[`Q,${ln(m[1])},Y`,`D,${N(m[2])},Y`];
  if(R('draw # cards? and (?:you )?lose # life'))return[`D,${N(m[1])},Y`,`L,${ln(m[2])},Y`];
  if(R('(.+?) (draws|discards|loses|mills|gains) # (?:cards?|life)(?: and (you) gain # life)?')){const w=lwho(m[1]);n=N(m[3]);if(!w||!n)return null;const a=({draws:'D',discards:'Q',loses:'L',mills:'I',gains:'H'})[m[2].toLowerCase()];if(!a||a==='H'&&(w==='Y'||/opponent/i.test(m[1])&&w==='T'))return null;return[`${a},${n},${w}`,...(m[4]?[`H,${N(m[5])}`]:[])]}
  if(R('(.+?) (?:discards|discard) (?:their|your|his or her) hands?')){const w=lwho(m[1]);return w&&[`Q,9,${w}`]}if(R('discard your hand'))return['Q,9,Y'];
  if(R('discard # cards?'))return[`Q,${N(m[1])},Y`];
  if(R('(?:you )?gain # life')||R('you gain # life'))return(n=N(m[1]))&&['H,'+n];
  if(R('(?:you )?gain # life and draw # cards?'))return['H,'+N(m[1]),`D,${N(m[2])},Y`];
  if(R('you draw # cards? and you lose # life')||R('you draw # cards? and lose # life'))return[`D,${N(m[1])},Y`,`L,${ln(m[2])},Y`];
  if(R('(?:you )?lose # life'))return(n=N(m[1]))&&[`L,${n},Y`];
  if(R('(?:you )?mill # cards?')||R('put the top # cards? of your library into your graveyard')||R('(?:you )?mill a card'))return[`I,${N(m[1]||'1')},Y`];
  if(R('surveil (\\d+|x)'))return['v,'+N(m[1])];if(R('scry (\\d+|x)'))return['w,'+N(m[1])];
  if(R('exile the top (?:card|# cards) of your library')&&X.imp)return[`im,${m[1]?N(m[1]):1}`];
  if(R('investigate(?: (twice))?'))return[`O,${m[1]?2:1},${tokSpec('Clue')},Y`];if(R('populate'))return['cp,T,Creature.token,,,,'];if(R('proliferate'))return['pr'];
  if(R('(?:~|it|this creature) (?:explores|connives)')||R('(?:it|that creature|~) connives'))return/expl/i.test(s)?['ep']:['D,1,Y','Q,1,Y'];
  // can't be blocked / can't block this turn: keyword 0 or j until end of turn
  if(R("(.+?) can't (be blocked|block) this turn")){const k=m[2]==='block'?'j':'0',w=m[1].toLowerCase();if(/^(~|this creature)$/.test(w))return[`b,0,0,${k}`];q=lnp(w);if(!q||!/^c$/.test(q.ts))return null;if(/^target /.test(w)&&q.flt==='Creature')return k==='0'?[`p,0,0,0`]:q.who!=='Y'?['nbl,1']:null;if(/^target /.test(w)&&k==='0'&&q.who!=='O'&&!/[!:;,]/.test(q.flt))return[`p,0,0,0,${q.flt}`];if(/^creatures you control$/.test(w)&&k==='0')return['B,0,0,0'];return null}
  // "Target opponent reveals their hand. You choose a … card from it. That player discards that card." → Q,1,T,c,FILTER
  // the same, but the chosen card is exiled (Castigate, Tidehollow Sculler) → Q,1,T,c,FILTER,x
  if(m=s.match(/^target (?:opponent|player) reveals their hand(?:\.| and) you choose (a|an) (nonland card|card|nonland, noncreature card|noncreature, nonland card|creature card) from it(?: and exile that card|\. exile that card)(?:\. (.+))?$/i)){const w=m[2].replace(/^(non\w+), (non\w+)/,'$1 $2');const F=/^card$/i.test(w)?'':lnp(w)?.flt;if(F==null)return null;const D=`Q,1,T,c,${F==='caepl'?'':F},x`;if(!m[3])return[D];const r=lcl(m[3],X);return r&&[D,...r]}
  if(m=s.match(/^target (opponent|player) reveals their hand\. you choose (a|an|two) (.+?) from it\. (?:that player|they) discards? (?:that card|those cards)$/i)){const n=ln(m[2]);let w=m[3].trim();if(/^cards?$/.test(w))return[`Q,${n},T,c,`];w=w.replace(/^(non\w+), (non\w+)/,'$1 $2');q=lnp(w);return q?[`Q,${n},T,c,${q.flt==='caepl'?'':q.flt}`]:null}
  // regeneration and goad
  if(R('regenerate (?:~|this \\w+)'))return['rg'];if(R('regenerate (?:it|that creature)'))return['rg,Z'];if(R('regenerate (?:enchanted|equipped) creature'))return['rg,X'];
  if(R('regenerate (another )?(target .+)')){q=lnp(m[2]);return q&&!/[a-z]{3,}\d|#/.test(q.flt)?[`rg,T,${q.flt==='Creature'?'':q.flt}${m[1]?',o':''}`]:null}
  if(R('regenerate (?:each|all) (.+? you control)')){q=lnp(m[1]);return q&&q.who==='Y'?[`rg,A,${q.flt==='Creature'?'':q.flt}`]:null}
  if(R('goad (?:it|that creature|them|those creatures)'))return['gd,Z'];
  if(R('goad (target .+)')){q=lnp(m[1]);return q&&/^(Creature|[A-Z][a-z]+(\.[A-Za-z]+)*)$/.test(q.flt)&&q.who!=='Y'?[`gd,T,${q.flt==='Creature'?'':q.flt}`]:null}
  if(R("goad (?:each|all) creatures? (?:your opponents control|you don't control)"))return['gd,O'];
  if(R('destroy that creature at end of combat'))return['sj,d,e'];if(R('destroy that creature'))return['sj,d'];
  if(R('you become the monarch'))return['m'];if(R('take an extra turn after this one'))return['Z'];if(R('prevent all combat damage that would be dealt this turn(?:.*)'))return['V'];
  if(R('discover (\\d+|x)'))return['dc,'+N(m[1])];
  if(R('amass (?:\\w+ )?(\\d+|x)'))return['O,1,'+tokSpec('Army','0/0','B','','Token Creature Army')+',Y'].map(x=>N(m[1])==='1'?x.replace('0/0','1/1'):x.replace('0/0',N(m[1])+'/'+N(m[1])));
  // destroy, exile, return
  if(R('(destroy|exile) (?:up to (one|two|three|x) )?(?:other |another )?(target .+)')){const upN=m[2]?N(m[2].toLowerCase()):1;if(upN==null)return null;m[2]=m[3];if(/graveyard/.test(L)){if(/^exile target (?:player|opponent)'s graveyard$/.test(L))return['G,P'];if(/^exile (?:up to one )?target card from (?:a|an opponent's|target player's) graveyard$/.test(L))return['G,1'];return null}
    if(/you control, then return/.test(L)){q=lnp(m[2].replace(/, then return.*/,''));return q&&['e,1']}
    let un='';if(/ until (?:~|this (?:creature|enchantment|artifact|permanent)) leaves the battlefield$/i.test(L)){if(/^des/i.test(m[1]))return null;m[2]=m[2].replace(/ until (?:~|this \w+) leaves the battlefield$/i,'');un=',,U'}
    q=lnp(m[2]);return q&&q.who!=='Y'?[`K,${q.ts},${/des/i.test(m[1])?'d':'x'},${upN},,${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}${un}`]:null}
  if(R("return the exiled (?:card|cards|permanent|creature) to (the battlefield under (?:its|their) owners?'s? control|(?:its|their) owners?'s? hands?)"))return[/hand/i.test(m[1])?'rx,h':'rx'];
  if(R('(destroy|exile) (?:all|each) (.+)')){if(/^exile all (?:cards from all )?graveyards$/.test(L))return['G,A'];if(/graveyard/.test(L))return null;q=lnp(m[2]);return q&&q.who!=='Y'&&!q.other?[`W,${q.ts},${/des/i.test(m[1])?'d':'x'},${q.who==='O'?'O':'A'},${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}`]:null}
  if(R("return (?:up to one )?(?:other )?(target .+?) to (?:its|their) owner's hand")&&!/graveyard/.test(L)){q=lnp(m[1]);return q&&(q.who==='Y'?[`k,1,${q.flt}`]:[`K,${q.ts},h,1,,${/^(Creature|Artifact|Enchantment|Planeswalker|\/)*$/.test(q.flt)?'':q.flt}`])}
  if(R("return (?:all|each) (.+?) to (?:its|their) owners?'s? hands?")&&!/graveyard/.test(L)){q=lnp(m[1]);return q&&!q.other?[`W,${q.ts},h,${q.who==='O'?'O':'A'},${/^(Creature|Artifact|Enchantment|Planeswalker|\/)*$/.test(q.flt)?'':q.flt}`]:null}
  if(R("return (?:a|another) (.+? you control) to (?:its|their) owner's hand")){q=lnp(m[1]);return q&&[`k,1,${q.flt}`]}
  if(R('(?:put|shuffle) (target .+?) (?:on (?:the )?(?:top|bottom) of|into) (?:its|their) owner\'s library')){q=lnp(m[1]);return q&&q.who!=='Y'?[`K,${q.ts},s,1,,${q.flt}`]:null}
  if(R('sacrifice (?:~|it|this \\w+)'))return['ss'];if(R('exile ~'))return['xs'];
  if(R('counter target (.+?)(?: unless its controller pays \\{(\\d+|x)\\})?')){const k={spell:'A','creature spell':'c','noncreature spell':'n','instant or sorcery spell':'i','activated or triggered ability':0}[m[1].toLowerCase()];return k?[`C,${k},${m[2]?.toLowerCase()||''}`]:null}
  if(R('gain control of (target .+?)(?: until end of turn| for as long as .+)?')){q=lnp(m[1]);return q&&!/until end/.test(L)?['S,'+q.ts]:null}
  // stats and counters
  const G1='([+−-](?:\\d+|x))\\/([+−-](?:\\d+|x))';
  if(R(`(.+?) (?:gets?|get) ${G1}(?: and (?:gains?|have|has) (.+?))?(?: until end of turn)?`)){if(!/until end of turn/i.test(s))return null;const[a,b]=P2(m[2],m[3]),k=m[4]?lkw(m[4]):'';if(k==null)return null;const w=m[1].toLowerCase(),c=x=>cnt&&/^-?(1|x)$/.test(x)?(x[0]==='-'?'-':'')+cnt:x;
    if(/^(~|it|this creature|that creature)$/.test(w))return a[0]==='-'?null:[`b,${c(a)},${b[0]==='-'?0:c(b)},${k}${w==='it'?',I':w==='that creature'?',C':''}`];
    if(/^(?:enchanted|equipped) creature$/.test(w))return a[0]==='-'||b[0]==='-'?null:[`b,${c(a)},${c(b)},${k},X`];
    q=lnp(w);if(!q)return null;const all=/^(all|each|other|creatures|\w+s you control)/.test(w)&&!/target/.test(w);
    if((b[0]==='-'||a[0]==='-')&&a!==b)return null;
    if(b[0]==='-'||(a[0]==='-'&&!all))return all?[`W,c,${c(b)},${q.who==='O'?'O':'A'},${q.flt==='Creature'?'':q.flt}`]:b[0]==='-'?[`K,c,${c(b)},1,,${q.flt==='Creature'?'':q.flt}`]:null;
    if(/^attacking creatures(?: you control)?$/.test(w))return[`B,${c(a)},${c(b)},${k},atkr`];
    if(!/target/.test(w)&&!/[!:;]/.test(q.flt)&&(q.who==='Y'||/^(attacking|blocking) /.test(w))&&/creature|s$/.test(w)&&!/^(other|each other|all other)/.test(w)){const F=q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/'),z=/^attacking /.test(w)?'atkr':/^blocking /.test(w)?'blkr':'';const G2=[...new Set([z,...F.split('.')].filter(Boolean))].join('.');if(!/\//.test(F)||!z)return[`B,${c(a)},${c(b)},${k}${G2?','+G2:''}`]}
    return all?(q.who==='Y'&&q.flt==='Creature'?[`B,${c(a)},${c(b)},${k}${/^other /.test(w)?',,o':''}`]:null):/target/.test(w)?[`p,${c(a)},${c(b)},${k}`]:null}
  if(R('(.+?) gains? (.+?) until end of turn')){const k=lkw(m[2]);if(!k)return null;const w=m[1].toLowerCase();if(/^(~|it|this creature|that creature)$/.test(w))return[`b,0,0,${k}${w==='it'?',I':w==='that creature'?',C':''}`];q=lnp(w);return!q?null:/target/.test(w)?[`p,0,0,${k}`]:q.who==='Y'&&q.flt==='Creature'?[`B,0,0,${k}`]:null}
  if(m=s.match(new RegExp('^put '+LNR+' '+LKI+' counters? on (.+)$','i'))){const r=lput(N(m[1]),m[2],m[3],X);if(r)return r;return null}
  if(m=s.match(/^distribute (two|three|four|five) \+1\/\+1 counters among (?:one, two, or three|one or two|any number of) target (.+)$/i)){q=lnp(m[2]);return q?[`P,${ln(m[1])},T,${q.flt==='Creature'?'':q.flt},${/one or two/i.test(s)?2:ln(m[1])},d`]:null}
  if(m=s.match(/^double the number of \+1\/\+1 counters on (.+)$/i)){const w=m[1].toLowerCase();if(/^(~|this creature)$/.test(w))return['dbc,S'];if(w==='it')return['dbc,I'];if(/^that creature$/.test(w))return['dbc,J'];q=lnp(w);return q?[`dbc,${/target/.test(w)?'T':/^each/.test(w)?'A':'S'}${q.flt!=='Creature'?','+q.flt:''}`]:null}
  if(m=s.match(/^proliferate (twice|three times|x times)$/i))return['pr,'+({twice:2,'three times':3,'x times':cnt||'x'})[m[1].toLowerCase()]];
  if(m=s.match(/^(bolster|adapt|monstrosity) (\d+|x)$/i))return[({bolster:'bol',adapt:'adp',monstrosity:'mons'})[m[1].toLowerCase()]+','+N(m[2])];
  if(m=s.match(/^support (\d+)$/i))return[`P,1,T,,${m[1]}`];if(m=s.match(/^(?:~|it|this creature) endures (\d+|x)$/i))return null;
  if(m=s.match(new RegExp('^remove '+LNR+' '+LKI+' counters? from (~|it|this \\w+)$','i'))){const k=lck(m[2]);return k&&!/^loy$/.test(k)?['rmc,'+(CTG.test(k)?k:'qc')+','+N(m[1])]:null}
  if(m=s.match(/^(?:you )?get ((?:\{E\})+)$/i))return['spm,energy,'+m[1].length/3+',Y'];if(/^(?:you )?get an experience counter$/i.test(s))return['spm,experience,1,Y'];
  if(m=s.match(new RegExp('^(.+?) gets? '+LNR+' poison counters?$','i'))){const w=lwho(m[1]);return w?['spm,poison,'+N(m[2])+','+w]:null}
  if(R('tap enchanted (?:creature|permanent|artifact|land)'))return['tpx'];
  if(R("tap target creature(?: an opponent controls)?\\. (?:it|that creature) doesn't untap during its controller's next untap step"))return['fz'];
  if(R('venture into the dungeon'))return['vd'];if(R('you take the initiative'))return['ini'];
  if(R('attach (?:it|~) to target creature you control'))return['at'];
  if(R('untap (.+)')){const w=m[1].toLowerCase();if(/^(~|it|this \w+|that creature)$/.test(w))return['us'+(w==='it'?',I':w==='that creature'?',C':'')];q=lnp(w);return!q?null:/target/.test(w)?[`ut,${q.flt}`]:q.who==='Y'?[`n,${q.flt}`]:null}
  if(m=s.match(/^tap (?:up to one )?(target .+?) and put (a|two|three) stun counters? on (?:it|that creature)$/i)){q=lnp(m[1]);return q&&q.who!=='Y'?[`t,${q.ts}`,`ct,stun,${ln(m[2])},Z`]:null}
  if(R('tap (up to (?:one|two) )?(target .+)')){q=lnp(m[2]);return q&&q.who!=='Y'?[`t,${q.ts}`]:null}
  if(R('(?:you may )?tap or untap (target (?:creature|permanent|artifact|land|artifact or creature|artifact, creature, or land))')){q=lnp(m[1]);return q&&q.who==='A'?[`tou,${q.ts}`]:null}
  if(R('add (.+)')){const a=[...m[1].matchAll(/\{(.)\}/g)].map(x=>x[1]);if(a.length&&!/ or |any/.test(m[1])&&new Set(a).size===1)return[`M,${a[0]},${a.length}`];if(/^one mana of any color$/i.test(m[1]))return['M,WUBRG,1'];if(/^(two|three) mana (?:of any one color|in any combination of colors)$/i.test(m[1]))return[`M,WUBRG,${/two/i.test(m[1])?2:3}`];return null}
  if(R('(?:~|it|this creature) fights (?:up to one )?(?:other |another )?target creature(?: you don\'t control| an opponent controls)?'))return['F,S'];if(R("target creature you control fights (?:another )?target creature(?: you don't control| an opponent controls)?"))return['F,C'];
  // make someone sacrifice
  if(R('sacrifice (a|an|two|three) (.+?)( other than ~)?')){q=lnp(m[2]);return q&&q.who!=='O'&&!/[!:;]/.test(q.flt)&&!/target/.test(m[2])?[`E,${q.ts},${ln(m[1])},Y,${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}${m[3]?',o':''}`]:null}
  if(R('(.+?) sacrifices? # (.+)')){const w=lwho(m[1]);q=lnp(m[3].replace(/ of (?:their|his or her) choice$/,''));return w&&q?[`E,${q.ts},${N(m[2])},${w},${/^(Creature|Artifact|Enchantment|Planeswalker|Land|\/)*$/.test(q.flt)?'':q.flt}`]:null}
  // search the library
  if(R('search your library for (?:up to )?# (.+?) cards?,(?: reveal (?:it|that card|them|those cards),)? (?:and )?put (?:it|that card|them|those cards|one|that permanent) (onto the battlefield|into your hand|into your graveyard|on top)( tapped)?(?:.*)')){n=ln(m[1]);const k=m[2].toLowerCase(),h=/hand/i.test(m[3]),b=/battlefield/i.test(m[3]);if(/land|plains|island|swamp|mountain|forest/.test(k))return b||h?[`R,${n},${b?'b':'h'}`]:null;const z=b?'b':h?'h':/graveyard/i.test(m[3])?'g':'t';if(m[4]&&b)return null;let F='';if(!/^cards?$/.test(k)){const q2=lnp(k+' card');if(!q2||/[!:;,]/.test(q2.flt))return null;F=q2.flt==='caepl'?'':q2.flt.replace(/\.Card\b/g,'')}return[`U,${z},${n},${F}`]}
  if(R('search your library for (?:a|an) (.+?) card,(?: reveal it,)? then shuffle and put that card on top')){const q2=m[1]==='card'?{flt:''}:lnp(m[1]+' card');if(!q2||/[!:;,]/.test(q2.flt))return null;return[`U,t,1,${q2.flt==='caepl'?'':q2.flt}`]}
  if(R('search your library for a card, put (?:it|that card) into your hand')||R('search your library for a card and put that card into your hand'))return['U'];
  // graveyard
  if(R('return target card from your graveyard to your hand'))return['h,1,,h'];
  if(R('return (?:up to (?:one|two|three) )?(?:# )?(?:other )?(target )?(.+?) cards?(?: with .+?)? from your graveyard to (the battlefield|your hand|the top of your library)(?: tapped)?')){if(/ with (?!mana value)/.test(L))return null;const mv=L.match(/with mana value (\d+) or less/);q=lnp(m[3].replace(/^(a|an) /i,''));if(!q)return null;const f=(q.flt||'')+(mv?'.lt'+(+mv[1]+1):''),k=L.match(/up to (two|three)|^return (two|three)/);n=k?ln(k[1]||k[2]):'1';return/battlefield/.test(m[4])?[`J,${n},Y,${f}`]:[`h,${n},${f},${/hand/.test(m[4])?'h':'t'}`]}
  if(R('put target (.+?) card from (?:a|any) graveyard onto the battlefield under your control')){q=lnp(m[1]);return q&&[`J,1,A,${q.flt}`]}
  if(R('return (?:~|it|this card) (?:from your graveyard )?to (?:your|its owner\'s) hand'))return['i'];
  // from hand onto the battlefield
  if(R('put (?:a|an) (.+?) card from your hand onto the battlefield(?: tapped)?')){q=lnp(m[1]);return q&&[/^land$/i.test(m[1])?'pl,1':`pa,1,${q.flt},`]}
  // tokens
  if(R('(?:you )?create # (tapped )?(.+?) (?:artifact )?tokens?(?: with (.+?))?( that\'s tapped and attacking| that are tapped and attacking)?')){n=N(m[1]);let d=m[3].toLowerCase();if(!n)return null;const tf=m[5]?',a':m[2]?',t':'';
    if(NT[d])return[`O,${n},${tokSpec(cap1(d))},Y${tf}`];
    const p=d.match(/^(?:legendary )?(\d+|x)\/(\d+|x) (.+?) (artifact |enchantment )?creature$/);if(!p||/x/.test(p[1]+p[2]))return null;const c=lcols(p[3]);const ty=p[3].replace(/\b(white|blue|black|red|green|colorless|and|multicolored)\b,?/g,' ').trim().split(/\s+/).map(w=>w==='artifact'||w==='enchantment'?null:sing(w)||cap1(w)).filter(Boolean).join(' ');const k=m[4]?lkw(m[4].replace(/"[^"]*"/g,'').trim()):'';if(k==null||/"/.test(s)||!ty)return null;
    return[`O,${n},${tokSpec(ty,p[1]+'/'+p[2],c,k,'Token '+(/artifact/.test(d)?'Artifact ':'')+(/enchantment creature$/.test(d)?'Enchantment ':'')+'Creature '+ty)},Y${tf}`]}
  if(m=s.match(/^create a token that's a copy of (target .+?), except it has haste and "at the beginning of the end step, (sacrifice|exile) ~\.?"$/i)){q=lnp(m[1].toLowerCase());return q&&!/[!:;]/.test(q.flt)?[`cp,${q.who==='Y'?'T':'A'},${q.flt},${/sac/i.test(m[2])?'s':'x'},H,,`]:null}
  if(R("create a token that's a copy of (.+)")){const w=m[1].toLowerCase();if(/^(~|it|this creature)$/.test(w))return['cp,S,,,,,'];q=/except|,/.test(w)?null:lnp(w);return q?[`cp,${q.who==='Y'?'T':'A'},${q.flt},,,,`]:null}
  if(R('exile (?:another )?(target .+? you control), then return (?:it|that card|that permanent) to the battlefield(?:.*)'))return['e,1'];
  if(R('transform ~')||R('transform it'))return['tf'];
  return null}
const cap1=s=>s.replace(/(^|\s)\w/g,x=>x.toUpperCase());
const lwho=s=>({'each opponent':'O','your opponents':'O','each player':'A','target player':'T','target opponent':'T','you':'Y','that player':'X','defending player':'F','its controller':'X','each other player':'O','that creature\'s controller':'X'})[s.toLowerCase().trim()]||null;
function ldmg(n,w){w=w.toLowerCase().trim();let q;{const d=w.match(/^(.+?) and (\d+) damage to (.+)$/);if(d){if(/other/.test(d[3]))return null;const x=ldmg(n,d[1]),y=ldmg(d[2],d[3]);return x&&y?[...x,...y]:null}}if(/ and /.test(w)){const a=w.split(/ and /).map(x=>ldmg(n,x));return a.every(Boolean)?a.flat():null}
  if(/^any target$|^any other target$/.test(w))return[`K,cpf,#${n},1,,`];const p=lwho(w.replace(/ or planeswalker$/,''));if(p)return[`L,${n},${p}`];
  if(/^target /.test(w)||/^up to one target/.test(w)){if(/player|opponent/.test(w))return[`K,cpf,#${n},1,,`];q=lnp(w);return q&&[`K,${q.ts},#${n},1,,${/^(Creature|Planeswalker|\/)*$/.test(q.flt)?'':q.flt}`]}
  if(/^each /.test(w)){q=lnp(w);if(!q||q.other||!/c/.test(q.ts))return null;const F=q.who==='Y'?[q.flt==='Creature'?'':q.flt,'mine'].filter(Boolean).join('.'):q.flt==='Creature'?'':q.flt;if(q.who==='Y'&&/\//.test(q.flt))return null;return[`W,${q.ts.replace(/[^cp]/g,'')},#${n},${q.who==='O'?'O':'A'},${F}`]}return null}
const QT=s=>'?,'+s.replace(/,/g,'‚').replace(/;/g,';').replace(/[\t\n]/g,' ').slice(0,260);
// whole effect text → {fx, ok}
function leff(t){
  t=t.trim();let m,pay='',cnd='';t=t.replace(/\s*(Activate (?:this ability )?only [^.]*\.|This ability triggers only once each turn\.|Do this only once each turn\.)/gi,x=>{if(/once each turn/i.test(x)&&/trigger|Do this/i.test(x))cnd='?o1';return''}).trim();
  if(m=t.match(/^you may exert ~\. (?:If|When) you do, (.+)$/is)){const r=leff(m[1]);return r.ok&&!r.pay&&!r.cnd?{...r,fx:['exr',...r.fx],pay:'~|'}:{fx:[QT(t)],ok:0}}
  if(m=t.match(/^you may pay ((?:\{[^}]+\})+|\d+ life)\. (?:If|When) you do, (.+)$/is)){pay='~'+(/^(\{E\})+$/.test(m[1])?'|&E!'+m[1].length/3:/life/.test(m[1])?'|p'+parseInt(m[1]):lcost(m[1])+'|');t=m[2]}
  else if(m=t.match(/^you may (sacrifice (?:a|an|another) [^.]+|discard a card)\. (?:If|When) you do, (.+)$/is)){const c=lac(m[1]);if(!c)return{fx:[QT(t)],ok:0,cnd};pay='~'+c.slice(1);t=m[2]}
  if(!cnd&&!pay&&(m=t.match(/^if (?:it|~) was kicked, (.+)$/is))){cnd='?kik';t=m[1]}
  if(!cnd&&!pay&&(m=t.match(/^if ([^,]+), ([^.]+\.?)$/is))&&!/^(?:it|~|that|they|you do|you don't)\b/i.test(m[1])){const c=lasl(m[1]);if(c){cnd='?'+c;t=m[2]}}
  t=t.replace(/^you may /i,'');const X={imp:/you may (?:play|cast) (?:it|that card|those cards|them)(?: this turn| until| for)/i.test(t)||/until (?:the )?end of (?:turn|your next turn),? you may (?:play|cast)/i.test(t)};
  const t0=t;  if(X.imp)t=t.replace(/\s*(?:You may (?:play|cast) (?:it|that card|those cards|them)[^.]*\.|Until (?:the )?end of (?:turn|your next turn),? you may (?:play|cast)[^.]*\.)/gi,'');if(X.imp&&!t.trim())return{fx:[QT(t0)],ok:0,pay,cnd};
  const out=[];let whole=lcl(t,X);if(whole)return{fx:whole,ok:1,pay,cnd};
  for(const s of t.split(/(?<=\.)\s+/)){if(!s.trim())continue;if(/^(if|unless|otherwise|for each|choose|each time|until|whenever|when|at the)\b/i.test(s))return{fx:[...out,QT(t)],ok:0,part:out.length,pay,cnd};
    let r=lcl(s,X);if(!r){const ps=s.split(/, then |,? and then | and (?=(?:you |each |target |draw|gain|lose|create|put|mill|discard|scry|surveil|untap|tap|goad|~|it ))|, (?=(?:draw|create|then|scry|surveil))/i);if(ps.length>1){const a=ps.map(x=>lcl(x,X));if(a.every(Boolean))r=a.flat()}}
    if(!r)return{fx:[QT(t)],ok:0,pay,cnd};out.push(...r)}
  return{fx:out,ok:1,pay,cnd}}
const lcost=s=>[...s.matchAll(/\{([^}]+)\}/g)].map(x=>x[1].replace(/\//g,'').toUpperCase()).map(x=>x.length===1?x:'('+x+')').join('');
// activation cost → 'aCOST|FLAGS'
function lac(c){let m='',fl='',ex=[];for(const p0 of c.split(/, (?:and )?/)){const p=p0.trim();let q,r;
    if(/^(\{[^}]+\})+$/.test(p)){for(const x of p.match(/\{[^}]+\}/g)){if(x==='{T}')fl+='T';else if(/^\{(Q|E)\}$/.test(x))return null;else m+=lcost(x)}}
    else if(/^sacrifice (~|this \w+)$/i.test(p))fl+='s';else if(r=p.match(/^pay (\d+) life$/i))fl+='p'+r[1];
    else if(r=p.match(/^sacrifice (a|an|another|two|three|four|five) (.+)$/i)){q=lnp(r[2]);if(!q)return null;ex.push(`&S!${q.flt||'Permanent'}!${ln(r[1])||1}${/another/i.test(r[1])?'!o':''}`)}
    else if(r=p.match(/^discard (a|an|two) (?:(\w+) )?cards?$/i)){let F='';if(r[2]){q=lnp(r[2]+' card');if(!q||/[!:;&]/.test(q.flt))return null;F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'')}ex.push('&D!'+ln(r[1])+(F?'!'+F:''))}
    else if(r=p.match(/^exile (a|an|one|two|three|four|five|six|seven) (?:(.+?) )?cards? from your graveyard$/i)){let F='';if(r[2]){q=lnp(r[2]+' card');if(!q||/[!:;&]/.test(q.flt))return null;F=q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'')}ex.push(`&G!${F}!${ln(r[1])}`)}
    else if(r=p.match(/^return (a|an|two) (.+?) you control to (?:its|their) owner's hand$/i)){q=lnp(r[2]);if(!q||/[!:;&]/.test(q.flt))return null;ex.push(`&R!${q.flt||'Permanent'}!${ln(r[1])}`)}
    else if(r=p.match(/^tap (a|an|two|three|four|five) untapped (.+?) you control$/i)){q=lnp(r[2]);if(!q||/[!:;&]/.test(q.flt))return null;ex.push(`&T!${q.flt||'Permanent'}!${ln(r[1])}`)}
    else if((r=p.match(new RegExp('^remove '+LNR+' '+LKI+' counters? from (~|this \\w+)$','i')))&&ln(r[1])&&/^\d+$/.test(ln(r[1]))&&lck(r[2])){const k=lck(r[2]);if(CTG.test(k))ex.push(`&C!${ln(r[1])}!${k}`);else fl+='Q'+ln(r[1])}
    else if(/^remove a counter from a permanent you control$/i.test(p))ex.push('&c!1');else if(/^pay (\{E\})+$/i.test(p))ex.push('&E!'+p.match(/\{E\}/gi).length);
    else if(/^(exile|remove|tap|put|return|reveal|discard|sacrifice|pay|exert|mill|collect|waterbend|forage|behold)/i.test(p))fl+='x';else return null}
  return'a'+m+'|'+fl+ex.join('')}
// trigger → list of codes
// "… during your turn" becomes the condition my; a trigger that already has a condition is left to a prompt
function ltrig(s){const r=ltrig0(s);if(!r||!/ during your turn$/.test(s.trim()))return r;return r.some(t=>t.includes('?'))?null:r.map(t=>t+'?my')}
function ltrig0(s){const t=s.trim().replace(/ (?:the|onto the) battlefield( under your control)?/g,'$1').replace(/ for the first time each turn| during your turn$/,'');let m,q;const o=/first time each turn/.test(s)?'?o1':'';
  const R=re=>m=t.match(new RegExp('^(?:'+re+')$','i')),f=(k,n,d)=>{const q=lnp(n);return q&&(!d||q.who===d||q.who==='A'&&d==='A')?[k+'='+(q.flt||'')+o]:null};
  const me='(?:~|this \\w+)';if(R('(?:a|an|another) (.+?) you control with (power|toughness) (\\d+) or (less|greater) enters')){q=lnp(m[1]+' with '+m[2]+' '+m[3]+' or '+m[4]);return q&&q.who!=='O'&&!/[!:;]/.test(q.flt)?['n='+q.flt+o]:null}
  if(R(`${me} enters`))return['e'];if(R(`${me} enters or attacks`)||R(`${me} enters and whenever it attacks`))return['e','k'];if(R(`${me} enters or dies`))return['e','dS'];if(R(`${me} dies`)||R(`${me} is put into a graveyard from`))return['dS'];
  if(R(`you cast ${me}`))return['cs'];if(R(`you cast a spell that targets ${me}`))return['hr'];if(R(`${me} enters, if (?:it|~) was kicked`))return['e?kik'];if(R(`${me} blocks or becomes blocked by (?:a|an) (.+?)`)){q=lnp(m[1]);return q&&q.who==='A'&&/Creature/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bk='+(q.flt==='Creature'?'':q.flt),'bb='+(q.flt==='Creature'?'':q.flt)]:null}if(R(`${me} blocks (?:a|an) (.+?)`)){q=lnp(m[1]);return q&&q.who==='A'&&/Creature/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bk='+(q.flt==='Creature'?'':q.flt)]:null}if(R(`${me} becomes blocked by (?:a|an) (.+?)`)){q=lnp(m[1]);return q&&q.who==='A'&&/Creature/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bb='+(q.flt==='Creature'?'':q.flt)]:null}if(R(`${me} blocks or becomes blocked`))return['bk','bl'];if(R(`${me} becomes tapped`))return['bt'];if(R(`${me} attacks while saddled`))return['k?sdl'];if(R(`${me} becomes the target of a spell`))return['zs'+o];if(R(`${me} becomes untapped`))return['bu'+o];if(R('you\'re dealt damage'))return['pdd'];if(R('enchanted creature becomes tapped'))return['xbt'];if(R('(?:a|an) (.+?) you control becomes blocked')){q=lnp(m[1]);return q&&q.who!=='O'&&/Creature|^[A-Z][a-z]+$/.test(q.flt)&&!/[!:;]/.test(q.flt)?['bl='+q.flt+o]:null}if(R('one or more cards leave your graveyard'))return['gl'];if(R('one or more (creature|artifact|land|enchantment) cards leave your graveyard'))return['gl='+cap1(m[1])];if(R(`a creature dealt damage by ${me} this turn dies`))return['dbd'+o];if(R(`${me} becomes the target of a spell or ability`))return['zsa'+o];if(R(`${me} becomes the target of a spell or ability an opponent controls`))return['zsa?xo'];if(R(`${me} becomes the target of a spell an opponent controls`))return['zs?xo'];if(R(`${me} deals combat damage to a creature`))return['hcr'];if(R("the beginning of each player's draw step"))return['uA'];if(R(`${me} and at least (one|two|three|four) other creatures? attack`))return['k?na!'+(+ln(m[1])+1)];if(R(`${me} blocks`))return['bk'];if(R(`${me} becomes blocked`))return['bl'];if(R(`you cycle ${me}`)||R(`you cycle or discard ${me}`))return['y'];if(R(`${me} leaves`))return['lv'];if(R('you cast or copy an instant or sorcery spell'))return['mg'];if(R('the beginning of each combat'))return['bc'];
  if(R(`${me} attacks(?: or blocks| and isn't blocked)?`))return['k'+o];if(R(`${me} deals (?:combat )?damage to (?:a player|an opponent|one or more players)(?: or planeswalker)?`))return['h'];if(R(`${me} is dealt damage`))return['dd'];if(R(`${me} is turned face up`))return['tu'];if(R(`${me} enters or transforms into ~`))return['e','tfi'];
  if(R(`${me} or another (.+?) you control enters`)){q=lnp(m[1]);return q&&['e','n='+q.flt]}if(R(`${me} or another (.+?) you control dies`)){q=lnp(m[1]);return q&&['dS','dY='+(q.flt||'Creature')]}if(R(`${me} or another creature dies`))return['dS','dA=Creature'];
  if(R('(?:a|an|another|one or more|one or more other) (.+?) (?:enters? under your control|you control enters?)'))return f('n',m[1]);
  if(R('(?:a|an|another|one or more) (.+?) (?:an opponent controls|your opponents control) enters?')||R('(?:a|an) (.+?) enters under an opponent\'s control'))return f('m',m[1]);
  if(R('(?:a|an|another) (.+?) enters'))return f('nA',m[1]);
  if(R('(?:a|an|another|one or more|one or more other) (.+?) you control (?:dies?|(?:is|are) put into (?:a|your) graveyards? from)')){q=lnp(m[1]);return q&&['dY='+(q.flt||'Creature')+o]}
  if(R('(?:a|an|another) (.+?) an opponent controls dies')){q=lnp(m[1]);return q&&['dO='+(q.flt||'Creature')+o]}
  if(R('(?:a|an|another|one or more|one or more other) (.+?) (?:dies?)')){q=lnp(m[1]);return q&&['dA='+(q.flt||'Creature')+o]}
  if(R('you cast (?:a|an|your) (.+?) spells?')){const w=m[1].toLowerCase();if(/^second$/.test(w)&&/each turn/.test(s))return['c2='];if(/first|second|third|from|with x/.test(w))return null;return f('c',m[1]+' card')}if(R('you cast a spell with mana value (\\d+) or greater'))return['c=mv'+m[1]];if(R('you cast a spell'))return['c='+o];if(R('you cast your second spell each turn'))return['c2='];
  if(R('an opponent casts (?:a|an) (.+?) spell'))return f('C',m[1]+' card');if(R('an opponent casts a spell'))return['C='];if(R('a player casts a spell'))return['cA='];if(R('a player casts (?:a|an) (.+?) spell'))return f('cA',m[1]+' card');
  if(R('you attack(?: with one or more creatures)?'))return['k2'];if(R('you attack with (two|three|four|five) or more creatures'))return['k2?na!'+ln(m[1])];if(R('(?:a|an) (.+?) you control attacks alone')){q=lnp(m[1]);return q&&q.who!=='O'&&!/[!:;?]/.test(q.flt)?['k='+q.flt+'?al']:null}if(R('(?:a|an|another|one or more|one or more other) (.+?) you control attacks?')){q=lnp(m[1]);return q&&[/one or more/i.test(t)&&q.flt==='Creature'?'k2':'k='+q.flt+o]}
  if(R('(?:a|one or more) (.+?) you control deals? combat damage to a player')){q=lnp(m[1]);return q&&['H='+q.flt]}
  if(R(`${me} becomes monstrous`))return['mo'];if(R('(?:you put )?one or more \\+1\\/\\+1 counters(?: are put)? on (.+)')){const w=m[1];if(/^(~|it)$/.test(w))return null;const o2=/^another/i.test(w);q=lnp(w);return q&&[(o2?'pco=':'pc=')+(q.flt==='caepl'?'':q.flt)+o]}
  if(R('you gain life'))return['lg'+o];if(R('you lose life'))return['ll'+o];if(R('you sacrifice (?:a|an|another|one or more) (.+)')){q=lnp(m[1]);return q&&['X='+q.flt+o]}
  if(R('you draw a card'))return['wd'+o];if(R('you draw your second card each turn'))return['w2'];if(R('an opponent draws a card(?: except.*)?'))return['wO'];if(R('you discard (?:a|one or more) cards?'))return['wx'+o];if(R('an opponent discards a card'))return['wxO'+o];if(R('you cast a spell during an opponent\'s turn'))return['c=?^my'];if(R(`${me} enters or leaves`))return['e','lv'];
  if(R('(equipped|enchanted) creature attacks'))return['xk'];if(R('(equipped|enchanted) creature dies'))return['xd'];if(R('(equipped|enchanted) creature deals combat damage to a player'))return['xh'];
  if(R("the beginning of (?:your|each of your) upkeeps?")||R("the beginning of your (?:draw step|precombat main phase|first main phase)"))return['u'];if(R('the beginning of each (?:player\'s )?upkeep'))return['uA'];if(R("the beginning of each opponent's upkeep"))return['uO'];
  if(R('the beginning of your end step'))return['z'];if(R('the beginning of (?:the upkeep of enchanted creature\'s controller|enchanted player\'s upkeep)'))return['xu'];if(R('you cycle (?:a|another) card'))return['cy'];if(R('a player cycles a card'))return['cyA'];if(R('you cycle or discard (?:a|another) card'))return['wx'];if(R('the beginning of (?:each|the) (?:player\'s )?end step'))return['zA'];if(R("the beginning of each opponent's end step"))return['zO'];if(R('the beginning of combat on your turn'))return['bc'];if(R('the beginning of your (?:postcombat|second) main phase'))return['M'];
  return null}
const SPL=/\b(Instant|Sorcery)\b/;
// learn a card. d: {n, cost, t, pt, o}. Returns {kw, fx, mana, un, ab}
function learn(d){
  const sh=d.n.split(',')[0].replace(/ (?:of|the) .*/,m=>d.t.includes('Legendary')&&d.n.includes(',')?m:m),esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');let o=(d.o||'').replace(/\r/g,'').replace(/\\n/g,'\n');
  o=o.split(d.n).join('~');if(d.n.includes(',')&&sh.length>3)o=o.replace(new RegExp('\\b'+esc(sh)+'\\b','g'),'~');else if(d.t.includes('Legendary')){const f=d.n.split(' ')[0];if(f.length>3&&!/^(The|When|Each|This)$/.test(f))o=o.replace(new RegExp('\\b'+esc(f)+'\\b','g'),'~')}
  o=o.replace(/\([^)]*\)/g,'').replace(/[’]/g,"'").replace(/CARDNAME|NICKNAME/g,'~').replace(/this (creature|artifact|enchantment|land|spell|card|permanent|Equipment|Aura|Vehicle|token|planeswalker|Saga)\b/gi,'~');
  const lines=o.split('\n').map(x=>x.trim()).filter(Boolean),fx=[],ab=[];let kw='',un=[],mana='';const spell=SPL.test(d.t);
  const add=(trs,e0,txt)=>{{const isB=x=>/^!{0,2}(?:b,[^,]*,[^,]*,[^,]*|us),[IC]$/.test(x);if(e0.fx.some(isB)){const itJ=trs.every(tr=>/^(n|nA|m|k|H|dd|pc|pco|tc|bl)=/.test(tr));const modal=e0.fx.some(x=>x[0]==='!'),body=(/^(When|Whenever|At) /.test(txt)?txt.replace(/^[^,]*, /,''):txt.replace(/^[^:"]*: /,'')).replace(/\b(?:it|that creature)\b[\s\S]*$/i,'');let hasT=!modal&&/\btarget\b/i.test(body),bad=false;const F=e0.fx.map(x=>{if(x[0]==='!'&&x[1]!=='!')hasT=false;if(isB(x)){if(hasT)return x.replace(/,[IC]$/,',Z');if(!itJ&&/,C$/.test(x))bad=true;return x}if(/(^|,)T(,|$)|^!{0,2}p,/.test(x))hasT=true;return x});e0=bad?{...e0,fx:[QT(txt.replace(/^.*?, /,''))],ok:0}:{...e0,fx:F}}}const k=trs.map(tr=>{const itW=/^x/.test(tr)?'X':/^(n|nA|m|k|H|dd|pc|pco|tc|bl)=/.test(tr)?'J':'S',e={...e0,fx:e0.fx.map(x=>/^!{0,2}(P,|ct,|dbc)/.test(x)?x.replace(/^(!{0,2}(?:P,[^,]+|ct,[^,]+,[^,]+|dbc)),I(?=,|$)/,'$1,'+itW):/^!{0,2}(?:b,[^,]*,[^,]*,[^,]*|us),[IC]$/.test(x)?x.replace(/,[IC]$/,itW==='J'?',J':''):x)};const base=tr.replace(/\?.*$/,''),c=(tr.match(/\?.*$/)||[''])[0]||(e.cnd&&!/^[aL]/.test(tr)?e.cnd:'');return e.fx.map(x=>(/^[aL]/.test(tr)?tr:base+c+(e.pay||''))+':'+x)}).flat();fx.push(...k);ab.push({tr:trs.map(t=>t.replace(/[=?~].*$/,'')),fx:k,ok:e0.ok,txt});if(!e0.ok)un.push(txt)};
  for(let i=0;i<lines.length;i++){let l=lines[i],m;
    l=l.replace(/^(?:[A-Z][\w',!’ -]{2,40}) — (?=When|At the|Whenever|\{|Sacrifice|Discard|~|Creatures|Each|As long|If )/,'').replace(/^You may exert ~ as it attacks\. When you do,/,'Whenever ~ attacks, you may exert ~. When you do,');
    // choice with bullet points
    if(/(?:Choose (?:one|two|up to|any|one or)|Choose one)[^•]*—?$/i.test(l)&&/^•/.test(lines[i+1]||'')){const B=[];while(/^•/.test(lines[i+1]||''))B.push(lines[++i].replace(/^•\s*(?:[A-Z][\w' ]+ — )?/,''));
      const E=B.map(b=>leff(b)),e={fx:E.flatMap((x,j)=>x.ok?x.fx.map((y,k)=>(k?'!!':'!')+y):['!'+QT(B[j])]),ok:E.every(x=>x.ok)?1:0};
      const h=l.replace(/,? ?Choose .*$/i,'').replace(/ —$/,'');let tr=spell?['S']:null;if(m=h.match(/^(?:When|Whenever|At) (.+)$/i))tr=ltrig(m[1]);else if(m=h.match(/^([^"]+):$/)){const c=lac(m[1]);tr=c&&[c]}if(tr){add(tr,e,l+' '+B.join(' '));if(/If you control a commander(?: as you cast ~)?, you may choose both/.test(l))fx.push('N:mx,c')}else un.push(l);continue}
    // "{cost}: Return ~ from your graveyard to the battlefield" is activated from the graveyard
    if(m=l.match(/^([^":]+): Return ~ from your graveyard to the battlefield( tapped)?( with a finality counter on it)?\.(?: Activate only as a sorcery\.)?$/)){const c=lac(m[1]);if(c&&c[0]==='a'){const f='g'+c.slice(1)+':bre,0,'+(m[2]?'t':'')+(m[3]?',f':'');fx.push(f);ab.push({tr:[f.split(':')[0]],fx:[f],ok:1,txt:l});continue}}
    // keywords
    if(m=l.match(/^Flashback\s*[—-]\s*((?:\{[0-9WUBRGC]\})+), ([^.]+)\.?$/)){const c=lac(m[2]);if(c){const ex=c.split('|')[1];fx.push(`N:f,Fl,${lcost(m[1])}|${ex}`);ab.push({tr:['N'],fx:[`N:f,Fl,${lcost(m[1])}|${ex}`],ok:1,txt:l});continue}}
    if(/^[A-Z][^.]*$/.test(l)&&!/^(When|At|Sacrifice|Discard|Pay|Choose)/.test(l)&&!/: /.test(l)){let ok=1,k2='',f2=[],bad=0;
      for(const w0 of l.split(/[,;] (?=[a-zA-Z])/)){const w=w0.trim().toLowerCase();let q;if(LK[w])k2+=LK[w];else if(q=w.match(/^ward[ —]*((?:\{[0-9wubrgc]\})+)$/)){k2+='W';f2.push('N:wd,'+lcost(q[1].toUpperCase()))}else if(/^ward[ —]/.test(w))k2+='W';else if(/^hexproof from/.test(w))k2+='X';else if(LNULL.test(w));
        else if(q=w.match(/^(equip|cycling|basic landcycling|\w+cycling|flashback|unearth|embalm|eternalize|crew|reconfigure|disturb)[ —]*((?:\{[^}]+\})+|\d+)$/)){const c=lcost(q[2].toUpperCase()),a=q[1];if(a==='equip')f2.push(`q${c}|:at`);else if(a==='crew')f2.push('a|:cw,'+q[2]);else if(a==='cycling')f2.push(`y${c}|:D,1,Y`);else if(/cycling$/.test(a))f2.push(`y${c}|:`+(/basic|plains|island|swamp|mountain|forest|land/.test(a)?'R,1,h':'U'));else if(a==='reconfigure')f2.push(`q${c}|:at`);else f2.push(`N:f,${cap1(a).slice(0,2)},${c}|`)}
        else if(w==='storm')f2.push('cs:cq,sa+-1');else if(w==='mentor')f2.push('k:P,1,T,atkr.pl#op');else if(w==='training')f2.push('k?trn:P,1,S');else if(w==='ravenous')f2.push('N:e,x','e?x!5:D,1,Y');else if(q=w.match(/^toxic (\d+)$/))f2.push('N:tox,'+q[1]);else if(q=w.match(/^renown (\d+)$/))f2.push('h:ren,'+q[1]);else if(q=w.match(/^saddle (\d+)$/))f2.push('a|:sdl,'+q[1]);else if(q=w.match(/^modular (\d+)$/))f2.push('N:e,'+q[1],'dS?hp1~|:P,tc,T,Artifact');else if(q=w.match(/^vanishing (\d+)$/))f2.push(`N:e,${q[1]},time`,'u:van');else if(q=w.match(/^fading (\d+)$/))f2.push(`N:e,${q[1]},fade`,'u:van,f');else if(q=w.match(/^(outlast|offspring)[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase());f2.push(...q[1]==='outlast'?[`a${c}|T:P,1,S`]:[`N:kk,${c},o`,'e?kik:cp,S,,,,1/1'])}
        else if(q=w.match(/^(madness|plot|foretell|blitz|warp|spectacle|surge)[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase()),k=q[1];if(/X/.test(c)){ok=0;break}f2.push(k==='madness'?'N:mad,'+c:k==='plot'?`y${c}|:plt`:k==='foretell'?'y2|:fts,'+c:k==='spectacle'?`N?oll:aw,${c}|,off`:k==='surge'?`N?csp:aw,${c}|,off`:`N:aw,${c}|,${k}`)}
        else if(q=w.match(/^mobilize (\d+)$/))f2.push(`k:O,${q[1]},${tokSpec('Warrior','1/1','R','','Token Creature Warrior')},Y,as`);else if(w==='jump-start')f2.push(`N:f,Js,${d.cost||'0'}|&D!1`);else if(q=w.match(/^(harmonize|transmute|scavenge)[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[2].toUpperCase());if(/X/.test(c)){ok=0;break}const pw=(d.pt||'').split('/')[0];if(q[1]==='harmonize')f2.push(`N:f,Ha,${c}|`);else if(q[1]==='transmute')f2.push(`y${c}|:U,h,1,eq${parseCost(d.cost||'').cmc}`);else if(/^\d+$/.test(pw))f2.push(`g${c}|X:P,${pw},T`);else{ok=0;break}}else if(q=w.match(/^firebending (\d+)$/))f2.push(`k:M,R,${q[1]}`);else if(q=w.match(/^miracle[ —]*((?:\{[^}]+\})+)$/)){const c=lcost(q[1].toUpperCase());if(/X/.test(c)){ok=0;break}f2.push('N:mir,'+c)}else if(w==='unleash')f2.push('N:unl');else if(q=w.match(/^dredge (\d+)$/))f2.push('N:drg,'+q[1]);else if(w==='ingest')f2.push('h:I,1,X,x');else if(w==='retrace')f2.push(`N:f,Rt,${d.cost||'0'}|&D!1!Land`);else if(q=w.match(/^rampage (\d+)$/))f2.push(`bl:b,nbx*${q[1]},nbx*${q[1]},`);else if(w==='umbra armor'||w==='totem armor')f2.push('N:umb');
        else if(w==='prowess')f2.push('c=nonCreature:b,1,1,');else if(q=w.match(/^(multi)?kicker[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:kk,${lcost(q[2].toUpperCase())},${q[1]?'m':''}`);else if(w==='exalted')f2.push('k=Creature?al:p,1,1,,J');else if(w==='skulk')f2.push('N:ub,>');else if(q=w.match(/^suspend (\d+)\s*[—-]\s*((?:\{[0-9wubrgc]\})+)$/))f2.push(`y${lcost(q[2].toUpperCase())}|:sus,${q[1]}`);else if(w==='rebound')f2.push('N:rbd');else if(q=w.match(/^evoke ((?:\{[^}]+\})+)$/))f2.push(`N:aw,${lcost(q[1].toUpperCase())}|,ev`,'e?ev:ss');else if(q=w.match(/^soulshift (\d+)$/))f2.push(`dS:h,1,Spirit.lt${+q[1]+1},h`);else if(q=w.match(/^bloodthirst (\d+)$/))f2.push(`N?odd:e,${q[1]}`);else if(w==='living weapon')f2.push('e:lw');else if(q=w.match(/^buyback[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:kk,${lcost(q[1].toUpperCase())},b`);else if(q=w.match(/^dash[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:aw,${lcost(q[1].toUpperCase())}|,dash`);else if(w==='daybound')f2.push('N:dbd');else if(w==='nightbound')f2.push('N:nbd');else if(q=w.match(/^(morph|megamorph|disguise)[ —]*((?:\{[^}]+\})+)$/))f2.push(`N:mph,${lcost(q[2].toUpperCase())},${q[1]==='megamorph'?'m':q[1]==='disguise'?'d':''}`);else if(q=w.match(/^cumulative upkeep \{(\d+)\}$/))f2.push('N:cu,'+q[1]);else if(q=w.match(/^bushido (\d+)$/))f2.push(`bk:b,${q[1]},${q[1]},`,`bl:b,${q[1]},${q[1]},`);else if(q=w.match(/^echo[ —]*((?:\{[^}]+\})+)$/))f2.push('N:ec,'+lcost(q[1].toUpperCase()));else if(w==='extort')f2.push('c=~(WB)|:L,1,O','c=~(WB)|:H,fo');else if(w==='evolve')f2.push('n=Creature?evo:P,1,S');else if(w==='exploit')f2.push('e~|&S!Creature!1:?');
        else if(w==='cascade')f2.push('cs:dc,'+Math.max(0,parseCost(d.cost||'').cmc-1));else if(q=w.match(/^affinity for (.+)$/)){const n=lnp(q[1]);n?f2.push('N:r,n'+n.flt):bad=1}
        else if(q=w.match(/^annihilator (\d+)$/))f2.push(`k:E,caepl,${q[1]},F`);else if(q=w.match(/^afterlife (\d+)$/))f2.push(`dS:O,${q[1]},${tokSpec('Spirit','1/1','WB','F','Token Creature Spirit')},Y`);else if(q=w.match(/^fabricate (\d+)$/))f2.push(`e:O,${q[1]},${tokSpec('Servo','1/1','','','Token Artifact Creature Servo')},Y`);
        else if(q=w.match(/^afflict (\d+)$/))f2.push(`k:L,${q[1]},F`);else if(w==='battle cry')f2.push('k:B,1,0,');else if(w==='riot')f2.push('e:P,1,S');else if(/^enchant (creature|permanent)/.test(w))f2.push('N:K,+');else if(/^enchant land/.test(w))f2.push('N:K,l');else if(/^enchant (player|opponent)/.test(w))f2.push('N:K,P');else{ok=0;break}}
      if(ok){kw+=k2;if(f2.length){fx.push(...f2);ab.push({tr:f2.map(x=>x.split(':')[0].replace(/[=?~].*$/,'')),fx:f2,ok:1,txt:l})}if(bad)un.push(l);continue}
      if(l.split(' ').length<6&&!/\.$/.test(l)){un.push(l);continue}}
    // chapters and loyalty
    if(m=l.match(/^((?:I|II|III|IV|V|VI)(?:, (?:I|II|III|IV|V|VI))*) — (.+)$/)){const e=leff(m[2]);add(m[1].split(', ').map(x=>'C'+({I:1,II:2,III:3,IV:4,V:5,VI:6})[x]),e,l);continue}
    if(m=l.match(/^\[?([+−-]?)(\d+|X)\]?: (.+)$/)){const e=leff(m[3]);add(['L'+(m[1]==='−'||m[1]==='-'?'-':'+')+m[2]],e,l);continue}
    if(/^At the beginning of your upkeep, sacrifice ~ unless you pay /.test(l)||/^Whenever ~ deals damage, you gain that much life.$/.test(l)||/^When you control no (Plains|Islands|Swamps|Mountains|Forests), sacrifice ~\.$/.test(l)){const st=lstat(l,d);if(st){if(st.kw)kw+=st.kw;fx.push(...st.fx||[]);ab.push({tr:['N'],fx:st.fx||[],ok:1,txt:l,kw:st.kw});continue}}
    // clones: "You may have ~ enter as a copy of any creature on the battlefield[, except …]." The exception stays a prompt.
    if(m=l.match(/^You may have ~ enter as a copy of (any (?:artifact or creature|nonland permanent|permanent|artifact|enchantment|land|artifact or enchantment) on the battlefield|a creature or planeswalker you control|any creature on the battlefield|(?:a|any) creature you control|(?:a|any) creature an opponent controls|any ([A-Z][a-z]+) creature on the battlefield|a creature you control with power (\d+) or greater)(?:,? except (.+?))?\."?$/)){const AF={'artifact or creature':'Artifact/Creature','nonland permanent':'nonLand','permanent':'perm','artifact':'Artifact','enchantment':'Enchantment','land':'Land','artifact or enchantment':'Artifact/Enchantment'}[(m[1].match(/^any (.+) on the battlefield$/)||[])[1]];const F=AF||(/creature or planeswalker/.test(m[1])?'Creature.mine/Planeswalker.mine':'Creature'+(m[2]?'.'+m[2]:/you control/.test(m[1])?'.mine':/opponent/.test(m[1])?'.opp':'')+(m[3]?'.pw'+m[3]:'')),L=['e:cln,'+F];if(m[4])L.push('e:?,Except '+m[4].replace(/,/g,'‚')+(/"$/.test(l)?'."':'.'));fx.push(...L);ab.push({tr:['e'],fx:L,ok:m[4]?0:1,txt:l});if(m[4])un.push(l);continue}
    // triggers
    if(m=l.match(/^(?:When|Whenever|At) (.+?), (.+)$/)){let cut=m[1],rest=m[2],tr=ltrig(cut);if(!tr){const k=l.replace(/^(When|Whenever|At) /,'');for(let p=k.indexOf(', ',cut.length+2);p>0&&p<160&&!tr;p=k.indexOf(', ',p+1)){tr=ltrig(k.slice(0,p));if(tr)rest=k.slice(p+2)}}
      if(tr)add(tr,leff(rest),l);else un.push(l);continue}
    // activated abilities
    // "{cost}, Discard ~: …" (channel and similar) is activated from the hand: trigger y…
    if((m=l.match(/^((?:\{[^}]+\})+), Discard ~: (.+)$/))){const c=lac(m[1]);if(c&&c[0]==='a'&&!/x/.test(c.split('|')[1]||'')){add(['y'+c.slice(1)],leff(m[2]),l);continue}}
    if((m=l.match(/^([^".]+?): (.+)$/))){const c=lac(m[1]);if(c){const ma=m[2].match(/^Add (.+?)\.?$/);if(ma&&/T/.test(c.split('|')[1])&&!/[&xQ]/.test(c)){const s=ma[1],a=[...s.matchAll(/\{(.)\}/g)].map(x=>x[1]),or=/ or |any (one )?color|any combination|commander's color|chosen color/i.test(s);let n=or||!a.length?(/^(two|three)/i.test(s)?ln(s.split(' ')[0]):1):a.length;const cl=/any|commander's|chosen/i.test(s)?'WUBRG':[...new Set(a)].join('');n-=parseCost(c.slice(1).split('|')[0]).cmc;if(cl&&n>0&&!/for each|equal/.test(s)){const b=mana?mana.split(':'):['','0',''];mana=[...new Set(b[0]+cl)].join('')+':'+Math.max(+b[1],n)+':'+(b[2]||(/s/.test(c.split('|')[1])?'s':''));ab.push({tr:['mana'],fx:[],ok:1,txt:l});continue}if(cl&&n<=0){ab.push({tr:['mana'],fx:[],ok:1,txt:l});continue}}
        {const g=m[2].match(/^Return ~ from your graveyard to the battlefield( tapped)?\.(?: Activate only as a sorcery\.)?$/);if(g&&c[0]==='a'){add(['g'+c.slice(1)],{fx:['bre,0'+(g[1]?',t':'')],ok:1},l);continue}}
        add([c],leff(m[2]),l)}else un.push(l);continue}
    if(!spell&&!/\bLand\b/.test(d.t)){const ac=l.match(/^As an additional cost to cast ~, (.+?)\.$/i);if(ac){const c=lac(ac[1]);if(c&&!/x/.test(c.split('|')[1].split('&')[0])&&c.startsWith('a|')){fx.push('N:ac,'+c.slice(1));ab.push({tr:['N'],fx:['N:ac,'+c.slice(1)],ok:1,txt:l});continue}un.push(l);continue}}
    if(spell){const ac=l.match(/^As an additional cost to cast ~, (.+?)\.$/i);if(ac){const c=lac(ac[1]);if(c&&!/x/.test(c.split('|')[1].split('&')[0])&&c.startsWith('a|')){fx.push('N:ac,'+c.slice(1));ab.push({tr:['N'],fx:['N:ac,'+c.slice(1)],ok:1,txt:l});continue}un.push(l);continue}if(/^(~ costs|If |Cast )/i.test(l)){const st=lstat(l,d);if(st?.fx){fx.push(...st.fx);ab.push({tr:['N'],fx:st.fx,ok:1,txt:l})}else{const e=/^If /.test(l)?leff(l):null;if(e?.ok&&e.cnd||e&&!e.ok)add(['S'],e,l);else un.push(l)}continue}if(/^~ can't be countered/.test(l)){kw+='U';continue}const e=leff(l);add(['S'],e,l);continue}
    const st=lstat(l,d);if(st){if(st.kw)kw+=st.kw;if(st.fx?.length)fx.push(...st.fx);ab.push({tr:['N'],fx:st.fx||[],ok:1,txt:l,kw:st.kw})}else{un.push(l);ab.push({tr:['N'],fx:[],ok:0,txt:l})}
  }
  for(const[a,b]of[['Plains','W'],['Island','U'],['Swamp','B'],['Mountain','R'],['Forest','G']])if(/\bLand\b/.test(d.t)&&d.t.split(' ').includes(a)){const q=mana?mana.split(':'):['','1',''];if(!q[0].includes(b))mana=q[0]+b+':'+q[1]+':'+q[2]}
  if(fx.some(x=>/:!{0,2}qc|^N[^:]*:e,[^,]+,qc|^a[^:]*Q\d/.test(x))){const K=[...new Set([...o.matchAll(/\b([a-z]+) counters?\b/g)].map(x=>x[1]).filter(x=>!/^(a|one|two|three|four|five|six|more|of|x|those|the|these|additional|all|that|many|no|any|another|loyalty|each|poison)$/.test(x)&&!CTG.test(lck(x)||'x')))];if(K[0]&&!fx.some(x=>x.startsWith('N:qn')))fx.push('N:qn,'+K[0])}
  return{kw:[...new Set(kw)].join(''),fx:[...new Set(fx)],mana,un,ab}}
// static effects
// "as long as …" → condition code, or null
function lasl(w){w=w.toLowerCase().trim();let m,q;if(/^it's your turn$/.test(w))return'my';if(/^(?:it's|~ is) attacking$/.test(w))return'iatk';if(/^it's not your turn$/.test(w))return'^my';if(/^a creature died this turn$/.test(w))return'die';if(/^you attacked (?:with a creature )?this turn$/.test(w))return'rd';if(/^an opponent lost life this turn$/.test(w))return'oll';if(m=w.match(/^you have (\d+) or more life$/))return'lfe!'+m[1];if(/^(?:there are )?seven or more cards (?:are )?in your graveyard$/.test(w))return'gy7';if(/^there are four or more card types among cards in your graveyard$/.test(w))return'del';if(m=w.match(/^an opponent has (\w+) or more cards in their graveyard$/)){const n=ln(m[1]);return/^\d+$/.test(n)?'ogy!'+n:null}if(m=w.match(/^you have (\d+) or less life$/))return'^lfe!'+(+m[1]+1);
  if(/^you've cast another spell this turn$/.test(w))return'csp';  if(/^you gained life this turn$/.test(w))return'gl';if(m=w.match(/^you gained (\d+) or more life this turn$/))return'gl!'+m[1];if(m=w.match(/^you(?:'ve)? drew (two|three|\d+) or more cards this turn$/))return'dw!'+ln(m[1]);if(/^you have no cards in hand$/.test(w))return'h0';if(m=w.match(/^there are (two|three|four|five|six|seven|eight|nine|ten|\d+) or more (.*?)cards in your graveyard$/)){const n=ln(m[1]);if(!/^\d+$/.test(n))return null;if(!m[2].trim())return'gyn!'+n;if(/^permanent $/.test(m[2]))return'gyc!perm!'+n;q=lnp(m[2].trim().replace(/ and\/or /,' or ')+' card');return q&&!/[!:;&]/.test(q.flt)?`gyc!${q.flt.replace(/\.?Card$/,'').replace(/^Card\.?/,'')}!${n}`:null}if(m=w.match(/^you have (one|two|three|four|\d+) or fewer cards in hand$/))return'hle!'+ln(m[1]);if(/^(?:it's|~ is) untapped$/.test(w))return'ut';if(/^(?:it's|~ is) tapped$/.test(w))return'^ut';if(/^(?:it's|~ is) attacking alone$/.test(w))return'iatk&al';if(m=w.match(/^you've drawn (two|three|\d+) or more cards this turn$/))return'dw!'+ln(m[1]);if(m=w.match(/^an opponent controls (?:a|an) (.+)$/)){q=lnp(m[1]);return q&&q.who==='A'&&!/[!:;&]/.test(q.flt)?'octl!'+q.flt:null}if(m=w.match(/^(?:it|~) has (?:a|an) (.+?) counter on it$/)){const k=lck(m[1]);return!k||k==='loy'?null:k==='p1'?'c1!1':'cn!'+k+'!1'}if(/^you're the monarch$/.test(w))return'mon';
  if(m=w.match(/^you control (another|no) (.+)$/)){q=lnp(m[2]);if(!q||q.who!=='A'||/[!:;]/.test(q.flt))return null;const f=q.flt||'Permanent';return m[1]==='no'?`^ctl!${f}!1`:`ctl!${f}!1!o`}
  if(m=w.match(/^you control (a|an|two|three|four|five|seven|\d+)(?: or more)? (.+)$/)){if(/^another|other /.test(m[2]))return null;const n=ln(m[1]);q=lnp(m[2]);return n&&/^\d+$/.test(n)&&q&&q.who==='A'&&!/[!:;]/.test(q.flt)?`ctl!${q.flt||'Permanent'}!${n}`:null}
  return null}
function lstat(l,d){let m,q,k;let s=l.replace(/\.$/,'');if(m=s.match(/^As long as ([^,]+), (~ (?:gets|has) .+)$/))s=m[2]+' as long as '+m[1];
  if(m=s.match(/^Untap all (.+?) you control during each other player's untap step$/i)){q=lnp(m[1].replace(/ and /,' and/or '));return q&&!/[!:;]/.test(q.flt)?{fx:['N:sdu,'+(q.flt==='Permanent'?'':q.flt)]}:null}
  if(m=s.match(/^Prevent all (combat )?damage that would be dealt to ~$/i))return{fx:['N:npd'+(m[1]?',c':'')]};
  if(m=s.match(/^If ~ was kicked, (?:it|~) enters with (\w+) \+1\/\+1 counters? on it$/i)){const n=ln(m[1]);return n?{fx:[`N?kik:e,${n}`]}:null}
  if(m=s.match(/^~ costs \{(\d+)\} less to cast if (.+)$/i)){const c=lasl(m[2]);return c?{fx:[`N?${c}:r,${m[1]}`]}:null}
  if(m=s.match(/^~'s power (?:and toughness are each|is) equal to (.+)$/i)){if(d&&!/\*/.test(d.pt||''))return null;const c=lcount(m[1]);return c&&!/[;:]/.test(c)?{fx:['N:p,'+c]}:null}
  if(/^~ attacks each combat if able$/i.test(s))return{kw:'A'};if(/^~ can block only creatures with flying$/i.test(s))return{kw:'E'};if(/^~ doesn't untap during your untap step$/i.test(s))return{kw:'e'};
  if(/^While voting, you (?:get an additional vote|may vote an additional time)$/i.test(s))return{fx:['N:vx']};
  // "~ gets +N/+N (and has K) as long as you control …" / "~ has K as long as …" → conditional static on itself
  if(m=s.match(/^~ can't be blocked as long as (.+)$/i)){const c=lasl(m[1]);return c?{fx:[`N?${c}:B,0,0,0`]}:null}
  if(m=s.match(/^~ (?:gets ([+−-]\d+)\/([+−-]\d+)(?:,? and has ([a-z ,]+?))?|has ([a-z ,]+?)) as long as (.+)$/i)){const kw=m[3]||m[4]?lkw(m[3]||m[4]):'';if(kw==null)return null;const c=lasl(m[5]);if(!c)return null;const[a,b]=m[1]?[m[1],m[2]].map(x=>x.replace('−','-').replace('+','')):['0','0'];return{fx:[`N?${c}:B,${a},${b},${kw}`]}}
  // goad from an Aura or Equipment: flag g on the attached creature
  if(m=s.match(/^(Enchanted|Equipped) creature is goaded$/i))return{fx:['N:A,0,0,,g']};
  if(m=s.match(/^(Enchanted|Equipped) creature (gets [+−-]\d+\/[+−-]\d+|has [^,]+?)(?:, (has [^,]+?))?,? and is goaded$/i)){const r=lstat(`${m[1]} creature ${m[2]}${m[3]?' and '+m[3]:''}`,d);const f=r?.fx;return f?.length===1&&/^N:A,[^,]*,[^,]*,[^,]*,[^,]*$/.test(f[0])&&!r.kw?{fx:[f[0]+'g']}:null}
  if(/^~ enters tapped$/.test(s))return{kw:'t'};if(/^~ enters tapped unless a player has 13 or less life$/.test(s))return{fx:['N:t,l13']};if(/^~ enters tapped unless your opponents control eight or more lands$/.test(s))return{fx:['N:t,ol8']};
  if(/^You may cast ~ from your graveyard$/.test(s)&&/Creature|Artifact|Enchantment/.test(d.t)&&!/Instant|Sorcery/.test(d.t))return{fx:[`N:f,gc,${d.cost||'0'}|`]};if(m=s.match(/^~ can't attack unless defending player controls an? (Plains|Island|Swamp|Mountain|Forest)$/))return{fx:['N:atu,'+m[1]]};if(/^Whenever ~ deals damage, you gain that much life$/.test(s))return{kw:'L'};if(m=s.match(/^When you control no (Plains|Islands|Swamps|Mountains|Forests), sacrifice ~$/))return{fx:['N:nos,'+(m[1]==='Plains'?'Plains':m[1].slice(0,-1))]};if(m=s.match(/^~ enters tapped unless you control (?:a|an) (\w+)(?: or (?:a|an) (\w+))?$/))return{fx:['N:t,'+[m[1],m[2]].filter(Boolean).join('/')]};
  if(/^~ enters tapped unless you control two or more other lands$/.test(s))return{fx:['N:t,s2']};if(/^~ enters tapped unless you control two or fewer other lands$/.test(s))return{fx:['N:t,f2']};if(/^As ~ enters, you may pay 2 life\. If you don't, it enters tapped$/.test(s))return{fx:['N:t,$']};
  if(/^~ can't be blocked by more than one creature$/i.test(s))return{kw:'O'};
  if(/^You may look at the top (?:card )?of your library any time$/i.test(s))return{fx:['N:ltop']};
  if(/^You have hexproof$/i.test(s))return{fx:['N:phx']};
  if(m=s.match(/^All (.+?) (?:get ([+−-]\d+)\/([+−-]\d+)(?: and have (.+))?|have (.+))$/i)){q=lnp(m[1]);if(!q||q.who!=='A'||!/Creature/.test(q.flt)&&(!/^[A-Z][a-z]+$/.test(q.flt)||/^(Land|Artifact|Enchantment|Planeswalker|Permanent|Battle)$/.test(q.flt))||/[!:;]/.test(q.flt))return null;const F=q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/');k=m[4]||m[5]?lkw(m[4]||m[5]):'';if(!k&&k!=='')return null;if(k==null)return null;const[a,b]=m[2]?[m[2],m[3]].map(x=>x.replace('−','-').replace('+','')):['0','0'];return{fx:[`N:N,${F},${a},${b},${k},,A`]}}
  if(m=s.match(/^(?:other )?creatures your opponents control get ([+−-]\d+)\/([+−-]\d+)$/i)){const[a,b]=[m[1],m[2]].map(x=>x.replace('−','-').replace('+',''));return{fx:[`N:N,Creature,${a},${b},,,O`]}}
  if(/^If you would draw a card while your library has no cards in it, you win the game instead$/i.test(s))return{fx:['N:lmw']};
  if(/^If you control a commander, you may cast (?:this spell|~) without paying its mana cost$/.test(s))return{fx:['N?cmd:aw,0|']};
  if(m=s.match(/^If you would gain life, you gain (twice that much life|that much life plus (\d+)) instead$/))return{fx:['N:lgm,'+(m[2]?'+'+m[2]:'x2')]};
  if(/^Ward—Discard a card$/i.test(s))return{kw:'W',fx:['N:wd,|&D!1']};if(m=s.match(/^Ward—Pay (\d+) life$/i))return{kw:'W',fx:['N:wd,|p'+m[1]]};
  if(m=s.match(/^If ([^,]+), you may (?:pay ((?:\{[0-9WUBRGC]\})+) rather than pay ~'s mana cost|cast (?:this spell|~) without paying its mana cost)$/i)){const c=lasl(m[1]);return c?{fx:[`N?${c}:aw,${m[2]?lcost(m[2].toUpperCase()):'0'}|`]}:null}
  if(m=s.match(/^You may pay ((?:\{[0-9WUBRGCX]\})+) rather than pay ~'s mana cost$/i))return{fx:[`N:aw,${lcost(m[1].toUpperCase())}|`]};
  if(m=s.match(/^At the beginning of your upkeep, sacrifice ~ unless you pay ((?:\{[0-9WUBRGC]\})+)$/i))return{fx:['N:up,'+lcost(m[1].toUpperCase())]};
  if(m=s.match(/^You may play (an|two|three) additional lands? on each of your turns$/i))return{fx:['N:xl,'+ln(m[1])]};
  if(/^Each player may play an additional land on each of their turns$/i.test(s))return{fx:['N:xl,1,A']};
  if(/^Enchanted (?:creature|permanent|artifact|land) doesn't untap during its controller's untap step$/i.test(s))return{fx:['N:A,0,0,e']};
  if(/^Whenever ~ deals damage, you gain that much life$/i.test(s))return{kw:'L'};
  if(/^If it's neither day nor night, it becomes day as ~ enters$/i.test(s))return{fx:['N:mkd']};
  if(/^Creatures with power less than ~'s power can't block it$/i.test(s))return{fx:['N:ub,<']};
  if(/^~ enters tapped unless you control two or more basic lands$/i.test(s))return{fx:['N:t,b2']};if(/^~ enters tapped unless you have two or more opponents$/i.test(s))return{fx:['N:t,o2']};if(/^~ enters tapped unless you control a legendary creature$/i.test(s))return{fx:['N:t,lc']};
  if(m=s.match(/^During your turn, ~ (?:gets ([+−-]\d+)\/([+−-]\d+)(?: and has ([a-z ,]+?))?|has ([a-z ,]+?))$/i)){const kw=m[3]||m[4]?lkw(m[3]||m[4]):'';if(kw==null)return null;const[a,b]=m[1]?[m[1],m[2]].map(x=>x.replace('−','-').replace('+','')):['0','0'];return{fx:[`N?my:B,${a},${b},${kw}`]}}
  if(m=s.match(/^~ can't be blocked by (.+)$/i)){if(/^creatures with greater power$/i.test(m[1]))return{fx:['N:ub,>']};const pl=m[1].match(/^creatures with power (\d+) or less$/i);if(pl)return{fx:['N:ub,Creature.pl'+(+pl[1]+1)]};q=lnp(m[1]);return q&&q.flt&&q.who==='A'&&!q.other&&/^[cC]/.test(q.ts)?{fx:['N:ub,'+q.flt]}:null}
  if(/^~ can't be blocked$/.test(s))return{kw:'0'};if(/^~ can't block$/.test(s))return{kw:'j'};if(/^~ can't be countered$/.test(s))return{kw:'U'};if(/^~ can be your commander$/.test(s))return{kw:'!'};if(/^You have no maximum hand size$/.test(s))return{fx:['N:M']};
  if(m=s.match(new RegExp('^(If ~ was kicked, )?(?:~|it) enters(?: tapped(?: and)?)? with '+LNR+' (additional )?'+LKI+' counters? on it(?: (for each .+|if .+|equal to .+))?$','i'))){k=ln(m[2]);const c=lck(m[4]);if(!k||!c||c==='loy')return null;let cd=m[1]?'?kik':'';if(m[5]){if(/^if you cast it from your hand/i.test(m[5]))cd='?fh';else if(/^if /i.test(m[5])){if(m[1])return null;const z=lasl(m[5].slice(3));if(!z)return null;cd='?'+z}else{const z=/time it was kicked$/.test(m[5])?'kk':lcount(m[5].replace(/^for each /i,''));if(!z||/^equal/.test(m[5]))return null;k=k==='1'?z:z+'*'+k}}const g=CTG.test(c)?c:'qc';return{fx:[`N${cd}:e,${k}${g==='p1'?'':','+g}`],kw:/enters tapped/.test(s)?'t':''}}
  if(m=s.match(/^Each other (.+?) you control enters with (an|two) additional \+1\/\+1 counters? on it$/i)){q=lnp(m[1]);return q?{fx:[`N:xe,${q.flt},${ln(m[2])}`]}:null}
  if(m=s.match(/^If one or more (?:(\+1\/\+1) )?counters would be put on (.+? you control), (that many plus one|twice that many) (?:of each of those kinds of |\+1\/\+1 |of those )?counters are put on (?:it|that creature|that permanent|them) instead$/i)){q=lnp(m[2]);return q?{fx:[`N:cm,${q.flt},${/plus/.test(m[3])?1:'x2'}${m[1]?'':',*'}`]}:null}
  if(m=s.match(/^As long as ~ has (\w+|an?) (?:or more )?(\+1\/\+1|[a-z]+)? ?counters? on it, (?:it|~) (?:has (.+?)|gets ([+]\d+)\/([+]\d+)(?: and has (.+?))?)$/i)){const n=m[1]==='no'?null:ln(m[1])||1,c=m[2]?lck(m[2]):null;k=m[3]||m[6]?lkw(m[3]||m[6]):'';if(!n||k==null)return null;return{fx:[`N?${!c?'cs!'+n:c==='p1'?'c1!'+n:CTG.test(c)?`cn!${c}!${n}`:'qc!'+n}:B,${(m[4]||'0').replace('+','')},${(m[5]||'0').replace('+','')},${k}`]}}
  if(m=s.match(/^(?:Each )?(?:other )?(?:creatures?|permanents?) you control with (?:a )?(\+1\/\+1 )?counters? on (?:it|them) (?:has|have) (.+)$/i)){k=lkw(m[2]);return k?{fx:[`N:N,Creature.${m[1]?'p1c':'ctr'},0,0,${k}${/other/i.test(s.slice(0,12))?',o':''}`]}:null}
  if(m=s.match(/^(Other )?(.+?) (?:you control )?(?:gets?|have|has) (.+)$/i)){const G=m[3].match(/^([+−-]\d+)\/([+−-]\d+)(?: and (?:have|has) (.+?))?(?: for each (.+))?$/i),w=(m[1]||'')+m[2];
    if(/^(equipped|enchanted) creature$/i.test(m[2])){if(G){const c4=G[4]?lcount(G[4]):null;if(G[4]&&!c4)return null;k=G[3]?lkw(G[3].replace(/ and can't .*/,'')):'';if(k==null)return null;let[a,b]=P2(G[1],G[2]);if(c4){a=a==='0'?a:c4;b=b==='0'?b:c4}return{fx:[`N:A,${a},${b},${k},`]}}k=lkw(m[3]);return k?{fx:[`N:A,0,0,${k},`]}:null}
    if(/^~$/.test(m[2])){if(G&&G[4]){const c=lcount(G[4]);if(!c||G[3])return null;const[a,b]=P2(G[1],G[2]);return{fx:[`N:B,${a==='0'?0:c},${b==='0'?0:c},`]}}k=lkw(m[3]);return k?{kw:k}:null}
    if(!/ you control /.test(s))return null;q=lnp(m[2]);if(!q)return null;const F=q.flt.split('/').map(x=>x==='Creature'?'':x.replace('Creature.','').replace('.Creature','')).join('/');if(G){if(G[4])return null;k=G[3]?lkw(G[3]):'';if(k==null)return null;const[a,b]=P2(G[1],G[2]);return{fx:[`N:N,${F},${a},${b},${k},${m[1]?'o':''}`]}}k=lkw(m[3]);return k?{fx:[`N:N,${F},0,0,${k},${m[1]?'o':''}`]}:null}
  if(m=s.match(/^(.+?) spells (you cast|your opponents cast) cost \{(\d)\} (less|more) to cast$/i)){q=lnp(m[1]+' card');return q?{fx:[`N:c,${q.flt},${m[4]==='less'?'-':''}${m[3]},${/opp/.test(m[2])?'O':'Y'}`]}:null}
  if(m=s.match(/^Spells your opponents cast cost \{(\d)\} more to cast$/i))return{fx:[`N:c,,${m[1]},O`]};
  if(m=s.match(/^~ costs \{1\} less to cast for each (.+)$/i)){k=lcount(m[1]);return k?{fx:['N:r,'+k]}:null}if(m=s.match(/^~ costs \{X\} less to cast, where X is (.+)$/i)){k=lcount(m[1]);return k?{fx:['N:r,'+k]}:null}
  if(m=s.match(/^(?:Enchanted|Equipped) creature can't (attack or block|attack|block)(?:, and its activated abilities can't be activated)?$/))return{fx:[`N:A,0,0,,${/attack/.test(m[1])?'a':''}${/block/.test(m[1])?'b':''}`]};
  return null}
// translate a card from Scryfall into a database line
function learnLine(j,f){const t=f.type_line||j.type_line||'',T=t.replace(/—/g,'').replace(/\s+/g,' ').trim(),cost=lcost(f.mana_cost||''),pt=f.loyalty||(f.power!=null?f.power+'/'+f.toughness:''),r=learn({n:f.name,cost,t:T,pt,o:f.oracle_text||''});
  return{l:[f.name,cost,T,pt,(j.color_identity||[]).join(''),r.kw,r.mana,r.fx.join(';'),'',r.un.length||''].join('\t'),un:r.un}}
